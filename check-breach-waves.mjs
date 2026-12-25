import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js')
const j=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221,'all-cards')
j.begin()
const raw=j.state,ctx={zone:0,node:637,type:'战斗',roaming:true,fieldPostAmbush:true,
 monsters:[{id:'mob_0_0'},{id:'mob_0_1'}],waves:[['mob_0_2','mob_0_1','mob_0_0'],['mob_0_0','mob_0_1','mob_0_2','mob_0_0']]}
const id=(s,i)=>G.katana.origin(s,i)
function fight(other=ctx){
 const s=structuredClone(raw);G.awardXP(s,1e7)
 // A legal, equipped Oboro deck and its ordinary physical cards. Increasing
 // XP represents a powerful returning build; opponents keep level scaling.
 assert(G.dispatch(s,{type:'katanaPreset',key:'oboro',family:'katana'}).ok)
 assert(G.startBattle(s,other).ok);return s
}
function stageHand(s,names){
 const b=s.battle
 b.draw.push(...b.hand.splice(0));
 for(const name of names){
  const i=b.draw.findIndex(card=>id(s,card)===name)
  assert(i>=0,'legal physical copy missing: '+name)
  b.hand.push(b.draw.splice(i,1)[0])
 }
}
function play(s,n){
 const b=s.battle,i=b.hand.findIndex(k=>id(s,k)===n)
 assert(i>=0,n);const reason=G.cardReason(s,i);assert(!reason,n+': '+reason)
 const result=G.playCard(s,i);assert(result.ok,result.reason);return result
}
const damage=(b,from=0)=>b.events.slice(from).filter(e=>e.type==='damage'&&e.target!=='player')
const waves=b=>b.events.filter(e=>e.type==='breach-wave')
// The second hit of an actual Vortex must find a new instance on wave two,
// without losing unplayed cards, state, heat or the genuine recovery window.
{
 const s=fight(),b=s.battle
 stageHand(s,['katana_basic','katana_combo','katana_retreat'])
 const standing=b.enemies.map(e=>e.instanceId)
 const before=s.metrics.kills
 // Near-death first wave. Do not drain a wave by calling victory directly.
 for(const e of b.enemies)e.hp=1
 G.loadEnemy(s,0)
 play(s,'katana_basic');assert.equal(b.wave,1)
 const control=structuredClone(s),other=control.battle
 other.enemies[other.enemyIndex].hp=other.hp=999999;play(control,'katana_combo')
 const start=b.events.length
 const heat=b.heat,count=b.comboHits
 play(s,'katana_combo')
 assert.equal(b.wave,2);assert.equal(b.turn,1);assert.equal(b.challengeStats.turns,0)
 const hits=damage(b,start)
 assert(hits.some(e=>standing.includes(e.target)))
 assert(hits.some(e=>waves(b)[0].units.some(u=>u.instanceId===e.target)),'remaining hit must land on a new wave')
 assert.deepEqual([waves(b).length,b.enemies.length,s.metrics.kills-before],[1,3,0]);assert(!s.lastBattle)
 for(const pile of ['hand','draw','discard','excluded'])assert.deepEqual(Array.from(b[pile]),Array.from(other[pile]),pile+' also pays the normal card effects, never a free refresh')
 assert(b.heat>heat&&b.comboHits>count);assert.equal(b.cardsPlayed,2)
 assert(!b.events.slice(start).some(e=>e.type==='turn-start'||e.type==='enemy-windup'||e.type==='cooling'))
 const next=G.migrate(structuredClone(s));assert.equal(next.battle.turn,1)
 assert.deepEqual(Array.from(next.battle.enemies,e=>[e.instanceId,e.hp,e.kind]),Array.from(b.enemies,e=>[e.instanceId,e.hp,e.kind]))
 assert.deepEqual(Array.from(next.battle.hand),Array.from(b.hand));assert.equal(next.battle.comboHits,b.comboHits)
 const k=next.battle;for(const e of k.enemies)e.atb=999
 const from=k.events.length;assert(G.endTurn(next).ok)
 assert.equal(k.turn,2);assert(k.events.slice(from).some(e=>e.type==='enemy-windup'),'survivors get ordinary enemy ATB when the player ends')
}
// Swallow is one ordinary card with three ALL-enemy impacts. A sufficiently
// strong build may clear 2 -> 3 -> 4 on its three separate hits in turn one.
{
 const s=fight(),b=s.battle
 stageHand(s,['katana_swallow','katana_retreat'])
 b.heat=65;const before=s.metrics.kills,cut=b.events.length
 const result=play(s,'katana_swallow')
 const strikes=b.events.slice(cut).filter(e=>e.type==='skill-impact')
 assert.deepEqual(Array.from(strikes,h=>h.targets.length),[2,3,4])
 assert.equal(new Set(strikes.flatMap(h=>h.targets)).size,9)
 assert.deepEqual(Array.from(waves(b),e=>[e.wave,e.turn]),[[2,1],[3,1]])
 assert.equal(result.victory,true);assert.equal(s.lastBattle.turns,1);assert.equal(s.metrics.kills-before,9)
 assert.equal(b.allDefeated.length,9);assert.equal(new Set(b.resolvedDeaths).size,9)
 assert.equal(b.events.slice(cut).filter(e=>e.type==='card-start'&&!e.pursuit).length,1)
 assert.equal(s.battle,null);assert(!G.victory(s).ok);assert.equal(s.metrics.kills-before,9)
}
// The player's actual end-turn cannot be swallowed by a reinforcement arriving
// on a counterattack: the real enemy phase and a single real turn start finish.
{
 const s=fight(),b=s.battle;stageHand(s,['katana_basic','katana_combo']);play(s,'katana_basic')
 for(const e of b.enemies)if(e.hp>0){e.hp=1;e.atb=1000}
 G.loadEnemy(s,b.enemies.findIndex(e=>e.hp>0));b.heat=70;b.counter={mult:50}
 const from=b.events.length;assert(G.endTurn(s).ok)
 const events=b.events.slice(from),hit=events.findIndex(e=>e.type==='damage'&&e.source==='counter')
 assert(hit>=0&&events.findIndex(e=>e.type==='breach-wave')>hit)
 assert.deepEqual([b.wave,b.turn,b.challengeStats.turns],[2,2,1])
}
// Other multi-wave encounters retain their original turn rotation. Single
// encounters still settle immediately; this is not a global rules change.
for(const chained of [true,false]){
 const c={zone:0,node:637,type:'战斗',monsters:[{id:'court_ember'}],waves:chained?[[{id:'court_thread'}]]:[]}
 const s=fight(c),b=s.battle;for(const e of b.enemies)e.hp=1;G.loadEnemy(s,0)
 G.effect(s,{op:'damage',mult:400,targetMode:'all'},{source:'player',guaranteedHit:true})
 const res=G.afterAction(s)
 if(chained){assert(res.nextWave);assert.equal(b.turn,2);assert.equal(b.wave,2);assert.equal(waves(b).length,0)}
 else {assert(res.victory);assert.equal(s.battle,null)}
}
console.log('Breach ambush: mid-card retarget, one card across 2/3/4, single payout, enemy ATB, save resume and ordinary encounters passed.')
