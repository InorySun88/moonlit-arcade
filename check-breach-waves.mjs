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
 assert.equal(result.victory,true);assert.equal(s.lastBattle.gold,108);assert.equal(s.lastBattle.turns,1);assert.equal(s.metrics.kills-before,9)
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
// A free, independently rolled lash can hit a fresh unit, but a marked
// victim's harvest does not transfer. The previous target here was index 1.
function artsFight(family,style){
 const s=structuredClone(raw)
 assert(G.dispatch(s,{type:'armWeapon',family}).ok)
 assert(G.dispatch(s,{type:'katanaPreset',family,key:style}).ok)
 assert(G.startBattle(s,ctx).ok);return s
}
{
 const s=artsFight('whip','briar'),b=s.battle,[side,selected]=b.enemies
 stageHand(s,['arts_briar_7']);side.hp=selected.hp=1
 side.states.push({id:'荆棘',source:'player',stacks:2,clock:'enemy-action',remaining:2,damage:4})
 G.loadEnemy(s,1)
 const from=b.events.length;play(s,'arts_briar_7')
 const hits=damage(b,from)
 assert.deepEqual(Array.from(hits,e=>e.target),[selected.instanceId,side.instanceId,b.enemies[0].instanceId])
 assert.equal(b.wave,2);assert.equal(b.enemyIndex,0)
 assert.equal(b.enemies[0].states.find(s=>s.id==='荆棘')?.stacks,1)
 assert(b.enemies.slice(1).every(e=>e.hp===e.maxhp&&!e.states.length))
}
// 莲华 buys the entire chain once; reinforcement cannot repay/reclaim or drop the last hit.
{
 const s=artsFight('katana','lotus'),b=s.battle,[first,last]=b.enemies
 const name='katana_lotus_link';stageHand(s,[name])
 const grave=b.draw.splice(-5);b.discard.push(...grave);b.spent.push(...grave)
 b.heat=40;b.heatUsed=0;first.hp=0;last.hp=1;G.loadEnemy(s,1)
 const from=b.events.length;play(s,name)
 const ev=b.events.slice(from),payments=ev.filter(e=>e.type==='book-link')
 assert.deepEqual(Array.from(payments,p=>[p.returned,p.vent]),[[2,30]])
 const hits=damage(b,from).filter(e=>e.skillOrigin===name)
 assert.deepEqual(Array.from(hits,e=>e.target),[last.instanceId,b.enemies[0].instanceId])
 assert.deepEqual([b.wave,b.turn,b.heat,b.heatUsed],[2,1,40,30])
 assert.equal(grave.filter(uid=>b.discard.includes(uid)).length,3)
}
// One lethal relay thrust is not an attack on the next formation. No
// collateral spear marks, status, or ATB loss may appear in its former slots.
{
 const s=artsFight('spear','relay'),b=s.battle
 stageHand(s,['arts_relay_1']);b.enemies[0].hp=0;b.enemies[1].hp=1;G.loadEnemy(s,1)
 play(s,'arts_relay_1');assert.equal(b.wave,2)
 assert(b.enemies.every(e=>e.hp===e.maxhp&&!e.spearMarks))
 const action={source:'player',guaranteedHit:true}
 G.effect(s,{op:'damage',targetMode:'all',mult:1e3},action)
 assert.equal(b.wave,3);const atb=b.enemies[0].atb
 G.effect(s,{op:'state',id:'slow',duration:1},action);G.effect(s,{op:'atb',amount:10},action)
 assert.equal(b.enemies[0].atb,atb);assert(b.enemies.every(e=>e.hp===e.maxhp&&!e.states.length))
}
// The same real card must settle identically with and without an incoming
// formation. Fresh enemies start clean; player-owned resources and physical
// card piles still include the card's ordinary costs, on-hit effects and draws.
for(const [family,style,card] of [['katana','oboro','katana_basic'],['greatsword','oath','weapon_greatsword'],['daggers','twilight','weapon_daggers']]){
 const c={zone:0,node:8,type:'战斗',monsters:[{id:'court_ember'}],waves:[['court_thread'],['court_bull']]}
 const s=structuredClone(raw)
 assert(G.dispatch(s,{type:'armWeapon',family}).ok)
 assert(G.dispatch(s,{type:'katanaPreset',family,key:style}).ok)
 assert(G.startBattle(s,c).ok)
 const b=s.battle
 stageHand(s,[card]);b.heat=55;b.heatUsed=17;b.block=13
 for(let to=2;to<=3;to++){
  if(to===3)stageHand(s,[card])
  const old=b.enemies[0];old.hp=b.hp=1
  const control=structuredClone(s),other=control.battle
  other.enemies[0].hp=other.hp=999999
  const start=b.events.length;play(control,card);play(s,card)
  assert.deepEqual([b.turn,b.wave],[1,to],family+' false end-turn')
  for(const k of ['heat','heatUsed','heatCap','cardsPlayed','comboHits','sun','moon','sunTurn','moonTurn','greatCharges','bladeGauge','playerATB'])
   assert.equal(b[k],other[k],family+' '+k)
  for(const k of ['hand','draw','discard','excluded'])assert.deepEqual(Array.from(b[k]),Array.from(other[k]),family+' '+k)
  const events=b.events.slice(start)
  assert.equal(events.filter(e=>e.type==='breach-wave').length,1)
  assert(!events.some(e=>['cooling','turn-start','enemy-windup'].includes(e.type)))
  assert(b.enemies.every(e=>e.instanceId!==old.instanceId&&!e.violet&&!e.shattered))
  assert(!s.lastBattle)
  const ready=G.migrate(structuredClone(s)).battle
  assert.deepEqual([ready.turn,ready.wave,ready.heat,ready.heatUsed,ready.comboHits,...ready.hand],[b.turn,b.wave,b.heat,b.heatUsed,b.comboHits,...b.hand])
 }
 assert(G.endTurn(s).ok)
 assert.deepEqual([b.turn,b.wave,b.heat,b.heatUsed],[2,3,0,0])
 // No pending reinforcement: finish and pay once, then a separate battle starts cold.
 G.effect(s,{op:'damage',mult:1e5,targetMode:'all'},{source:'player',guaranteedHit:true})
 assert(G.afterAction(s).victory);assert(!s.battle);assert(!G.victory(s).ok)
 assert(G.startBattle(s,{...c,waves:[]}).ok);assert.deepEqual([s.battle.turn,s.battle.wave,s.battle.heat],[1,1,0])
}
// True Charge deliberately vents an overheated weapon when played. A lethal
// card must not restore the old raw heat on top of the card's own rule.
{
 const s=structuredClone(raw)
 assert(G.dispatch(s,{type:'armWeapon',family:'greatsword'}).ok)
 assert(G.dispatch(s,{type:'katanaPreset',family:'greatsword',key:'lastlight'}).ok)
 assert(G.startBattle(s,{zone:0,node:8,type:'战斗',monsters:[{id:'court_ember'}],waves:[['court_thread']]}).ok)
 const b=s.battle,card='arts_lastlight_9'
 stageHand(s,[card]);b.enemies[0].hp=b.hp=1;b.heatCap=b.heat=200;b.heatUsed=35
 play(s,card)
 assert.deepEqual([b.wave,b.turn,b.heat,b.heatUsed,b.greatCharges,b.heatCap],[2,1,0,0,1,300])
 assert(b.events.some(e=>e.type==='great-charge'))
}
console.log('Breach and ordinary wave handoff, weapon heat/gauges/piles, one payout, actual end-turn and save resume passed.')
// The same CI gate also checks the 3D arrival, including contacts after a multi-wave AoE.
await import('./check-wave-entry.mjs')
