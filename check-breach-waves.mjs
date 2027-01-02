import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'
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
// Every hit of an actual Vortex must finish on the selected wave-one actor,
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
 assert.deepEqual(hits.map(e=>[e.target,e.hp,!!e.overkill]),[[standing[1],1,false],[standing[1],0,true]])
 assert(b.enemies.every(e=>e.hp===e.maxhp))
 assert(b.events.indexOf(hits.at(-1))<b.events.indexOf(waves(b)[0]))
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
// strong build clears one formation only; all three contacts still play.
{
 const s=fight(),b=s.battle
 stageHand(s,['katana_swallow','katana_retreat'])
 b.heat=65;const before=s.metrics.kills,cut=b.events.length
 const result=play(s,'katana_swallow')
 const strikes=b.events.slice(cut).filter(e=>e.type==='skill-impact')
 assert.deepEqual(Array.from(strikes,h=>h.targets.length),[2,2,2])
 assert.equal(new Set(strikes.flatMap(h=>h.targets)).size,2)
 assert.deepEqual(Array.from(waves(b),e=>[e.wave,e.turn]),[[2,1]])
 assert.equal(result.reinforcements,true);assert.equal(s.metrics.kills-before,0)
 assert.equal(b.allDefeated.length,2);assert.equal(new Set(b.resolvedDeaths).size,2)
 assert(b.enemies.every(e=>e.hp===e.maxhp))
 assert.equal(b.events.slice(cut).filter(e=>e.type==='card-start'&&!e.pursuit).length,1)
 // The next two independent actions pay once each and finish the remaining waves.
 for(let w=2;w<=3;w++){G.effect(s,{op:'damage',targetMode:'all',mult:1e5},{source:'player',guaranteedHit:true});if(w===2)assert.equal(b.wave,3);else assert(G.afterAction(s).victory)}
 assert.equal(s.battle,null);assert(!G.victory(s).ok);assert.equal(s.metrics.kills-before,9)
 assert.equal(b.allDefeated.length,9);assert.equal(new Set(b.resolvedDeaths).size,9);assert.equal(s.lastBattle.gold,108)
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
// A marked lash can strike its distinct original victim, but additional
// contacts do not transfer. The previous target here was index 1.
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
 assert.deepEqual(Array.from(hits,e=>e.target),[selected.instanceId,side.instanceId,selected.instanceId])
 assert.equal(b.wave,2);assert.equal(b.enemyIndex,0)
 assert(b.enemies.every(e=>e.hp===e.maxhp&&!e.states.length))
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
 assert.deepEqual(Array.from(hits,e=>e.target),[last.instanceId,last.instanceId])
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
  other.waves=[]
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
// In both campaigns a queued (or already spent) reinforcement is not a licence
// for the next paid hit to switch enemies. Use real physical cards/playCard;
// HP and piles are fixed only to put the kill and payment at known boundaries.
function checkWaveLock(mode){
 const world=JSON.parse(read('rules/world-map.json')),map=buildMap(JSON.parse(read('area.json')))
 const trip=(store=null)=>createJourney(world,map,store,221,mode)
 const journey=trip();journey.begin()
 const body=journey.state,link='katana_lotus_link',one='mob_0_0',two='mob_0_1'
 const ready=(family,style,monsters,waves,s=structuredClone(body))=>{
  if(mode==='challenge'){
   // A post-chapter save with the corresponding weapon and deck available.
   s.chapterOneCleared=true;s.friendships??={};s.friendships.fujino={rank:20,version:2,found:{}}
   for(const id of G.arsenal.presets[style])assert(G.grantCard(s,id).ok,id)
  }
  const preset=G.dispatch(s,{type:'katanaPreset',family,key:style});assert(preset.ok,preset.reason)
  const equip=G.dispatch(s,{type:'armWeapon',family});assert(equip.ok,equip.reason)
  assert(G.startBattle(s,{zone:0,node:8,type:'战斗',monsters,waves}).ok)
  return s
 }
 function pay(s,card,n=2){
  const b=s.battle;stageHand(s,[card])
  if(card==='arts_coil_8'){b.heat=70;b.heatUsed=0}
  if(card!==link)return []
  b.heat=n===2?40:15*n;b.heatUsed=0
  const grave=b.draw.splice(-5);b.discard.push(...grave);b.spent.push(...grave)
  return grave
 }
 const book=[['katana','lotus',link],['katana','oboro','katana_combo'],
  ['greatsword','zenith','arts_zenith_2'],['greatsword','lastlight','arts_lastlight_5'],
  ['hammer','forge','arts_forge_5'],['bow','falcon','arts_falcon_3'],['spear','gale','arts_gale_7'],
  ['daggers','twilight','arts_twilight_6'],['whip','coil','arts_coil_8'],['special','prism','arts_prism_5']]
 for(const [family,style,card] of book)for(const phase of ['single','pending','final']){
  const final=phase==='final',s=ready(family,style,final?[one]:[one,two],final?[[one,two]]:phase==='pending'?[[one]]:[]),b=s.battle
  if(final){
   G.effect(s,{op:'damage',mult:1e5},{source:'player',guaranteedHit:true})
   assert.equal(b.wave,2);assert.equal(b.waves.length,0)
  }
  const grave=pay(s,card),[peer,foe]=b.enemies
  foe.hp=1;G.loadEnemy(s,1)
  // Identical physical snapshot with no reinforcement metadata: same result,
  // damage rolls, costs and card returns, including when the selected ID is not first.
  const control=structuredClone(s),c=control.battle;c.wave=1;c.waves=[]
  const cut=b.events.length,peerHp=peer.hp;play(control,card);play(s,card)
  const ev=b.events.slice(cut),hits=ev.filter(e=>e.type==='skill-impact'&&e.skillOrigin===card)
  assert(hits.length&&hits.every(h=>h.targets.length===1&&h.targets[0]===foe.instanceId),mode+' '+phase+' '+card)
  const contacts=damage(b,cut);assert(contacts.length>1)
  assert.deepEqual(Array.from(contacts,h=>[h.target,h.hp,!!h.overkill]),[[foe.instanceId,1,false],...contacts.slice(1).map(()=>[foe.instanceId,0,true])])
  assert.equal(peer.hp,peerHp);assert.equal(s.rng,control.rng)
  for(const k of ['heat','heatUsed','cardsPlayed','comboHits','turn','playerATB'])assert.equal(b[k],c[k],k)
  for(const k of ['draw','discard','hand','spent'])assert.deepEqual(Array.from(b[k]),Array.from(c[k]),k)
  assert.equal(b.wave,final?2:1);assert.equal(b.waves.length,Number(phase==='pending'))
  assert(!ev.some(e=>['breach-wave','turn-start','cooling','enemy-windup'].includes(e.type)))
  assert.equal(s.metrics.kills,0);assert(!s.lastBattle)
  if(card===link){
   assert.deepEqual(Array.from(ev.filter(e=>e.type==='book-link'),p=>[p.returned,p.vent]),[[2,30]])
   assert.equal(grave.filter(id=>b.discard.includes(id)).length,3)
  }
 }
 // All eight weapon families and a same-card linked pay sequence must finish
 // the selected zero-HP victim before any actual incoming actor exists.
 for(const [family,style,card] of book){
   const s=ready(family,style,[one],[[two]]),b=s.battle,foe=b.enemies[0],old=foe.instanceId
   pay(s,card);foe.hp=b.hp=1;G.loadEnemy(s,0)
   const before=b.events.length,played=play(s,card),events=b.events.slice(before)
   const hits=damage(b,before),death=events.findIndex(e=>e.type==='enemy-death'),wave=events.findIndex(e=>e.type==='breach-wave')
   assert(hits.length>1&&hits.every((h,i)=>h.target===old&&(i?h.overkill&&!h.hp&&!h.final&&!h.shield:h.hp===1)),mode+' '+family+' '+card)
   assert(death>events.indexOf(hits.at(-1))&&wave>death,mode+' '+family+' death/arrival order')
   assert(played.reinforcements&&b.enemies.every(e=>e.hp===e.maxhp)&&b.turn===1&&b.cardsPlayed===1)
   assert.equal(b.resolvedDeaths.filter(id=>id===old).length,1)
   // Next independently paid attack actually owns the new unit, not the corpse.
   if(card!==link){pay(s,card);const next=b.enemies[0].instanceId,n=b.events.length;play(s,card);assert(damage(b,n).every(h=>h.target===next))}
 }
 // The entire paid five-hit 莲华 is locked to the first formation regardless
 // of how many reinforcements are queued. Cold Continue preserves the new roster.
 for(const intermediate of [0,1,2]){
  const slots=new Map(),memory={getItem:k=>slots.get(k)??null,setItem:(k,v)=>slots.set(k,v)}
  const active=trip(memory);active.begin({newGame:true})
  const s=ready('katana','lotus',[one],[...Array.from({length:intermediate},()=>[one]),[one,one],[two]],active.state),b=s.battle
  const old=b.enemies[0].instanceId;s.atk=1e5
  pay(s,link,5);const cut=b.events.length;play(s,link)
  const ev=b.events.slice(cut),arrivals=ev.filter(e=>e.type==='breach-wave')
  assert.equal(arrivals.length,1)
  const hits=damage(b,cut);assert.equal(hits.length,5);assert(hits.every((h,i)=>h.target===old&&(i?!h.hp&&h.overkill:!h.overkill&&h.hp>0)))
  assert(b.enemies.every(e=>e.hp===e.maxhp))
  assert.deepEqual([b.waves.length,b.turn,b.heatUsed,s.metrics.kills],[intermediate+1,1,75,0])
  assert.deepEqual(Array.from(ev.filter(e=>e.type==='book-link'),e=>[e.returned,e.vent]),[[5,75]])
  const [slot,pre]=[...slots][0];assert(active.save());assert.equal(slots.get(slot),pre)
  assert(!JSON.parse(pre).state.battle)
  // Previously released v8 saves may contain this exact post-wave roster.
  slots.set(slot,legacyBattleFixture(pre,s));const resumed=trip(memory);assert(resumed.saved);resumed.begin();assert(resumed.legacyBattle)
  const next=resumed.state.battle
  assert.deepEqual([next.wave,next.enemyIndex,next.heatUsed,...next.hand],[b.wave,b.enemyIndex,b.heatUsed,...b.hand])
  assert.deepEqual(Array.from(next.enemies,e=>e.instanceId),Array.from(b.enemies,e=>e.instanceId))
 }
 // A missing target cannot spawn the next wave on its own; ordinary victory
 // still handles the empty formation. The bound target never follows its slot.
 {
  const s=ready('spear','gale',[one],[[one,one]]),b=s.battle,old=b.enemies[0].instanceId
  const bound=structuredClone(s),z=bound.battle,cut=z.events.length
  z.enemies[0].hp=z.hp=1
  G.effect(bound,{op:'damage',mult:10,hits:3,boundTarget:old},{source:'player'})
  assert.deepEqual(Array.from(damage(z,cut),h=>h.target),[old,old,old]);assert.equal(z.wave,2)
  assert(z.enemies.every(e=>e.hp===e.maxhp&&!e.spearMarks))
  b.enemies[0].hp=b.hp=0
  const at=b.events.length,rng=s.rng
  G.effect(s,{op:'damage',mult:1,hits:3},{source:'player'})
  assert.deepEqual([b.events.length,b.wave,s.rng],[at,1,rng])
  assert(G.afterAction(s).reinforcements);assert.equal(b.wave,2)
 }
 // Explicit random-each targets remain distinct same-wave recipients,
 // whereas the falcon paid attack's own arrows continue on the old target.
 {
  const s=ready('bow','falcon',[one,two],[[one]]),b=s.battle
  const random=structuredClone(s),z=random.battle,ids=Array.from(z.enemies,e=>e.instanceId)
  for(const e of z.enemies)e.hp=1
  G.loadEnemy(random,0);const from=z.events.length
  G.effect(random,{op:'damage',mult:1e3,targetMode:'random_each',hits:4},{source:'player'})
  const randomHits=damage(z,from);assert.deepEqual(Array.from(randomHits.slice(0,2),h=>h.target).sort(),ids.sort());assert(randomHits.slice(2).every(h=>h.overkill&&h.target===randomHits[1].target&&!h.hp));assert.equal(z.wave,2);assert(z.enemies.every(e=>e.hp===e.maxhp))
  const [foe,peer]=b.enemies;foe.hp=1;peer.hp=peer.maxhp=1e5;G.loadEnemy(s,0)
  b.arrows=Array(3).fill({id:'arts_falcon_2',power:84});b.heat=20
  stageHand(s,['arts_falcon_4']);const cut=b.events.length;play(s,'arts_falcon_4')
  assert.deepEqual(Array.from(damage(b,cut),h=>h.target),[foe.instanceId,foe.instanceId,foe.instanceId])
  assert.equal(b.wave,1)
 }
}
for(const mode of ['challenge','all-cards'])checkWaveLock(mode)
 // A lethal death reaction is deliberately injected as a content rule:
 // it happens exactly once after all eight contacts, defers the wave, and
 // settles defeat through the actual journey persistence path.
 for(const mode of ['challenge','all-cards']){
   const memory=new Map(),storage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}
   const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,221,mode)
   trip.begin({newGame:true});const s=trip.state
   s.chapterOneCleared=true;s.friendships??={};s.friendships.fujino={rank:20,version:2,found:{}}
   for(const id of G.arsenal.presets.oboro)if(mode==='challenge')assert(G.grantCard(s,id).ok,id)
   assert(G.dispatch(s,{type:'katanaPreset',key:'oboro',family:'katana'}).ok)
   assert(G.startBattle(s,{zone:0,node:8,type:'战斗',monsters:['mob_0_0'],waves:[['mob_0_1']]}).ok)
   const b=s.battle,e=b.enemies[0];e.hp=1;e.deathEffects=[{op:'damage_player',amount:10000000}]
   G.loadEnemy(s,0);stageHand(s,['katana_combo'])
   const r=trip.dispatch({type:'play',index:0}),ev=r.events;assert(r.ok)
   const hits=ev.filter(h=>h.type==='damage'&&h.target===e.instanceId)
   assert.equal(hits.length,2);assert.equal(hits[0].hp,1);assert(hits[1].overkill&&!hits[1].hp)
   assert.equal(ev.filter(h=>h.type==='enemy-death').length,1)
   assert.equal(ev.filter(h=>h.skillId==='death-effect').length,1)
   assert(ev.findIndex(h=>h.type==='enemy-death')>ev.indexOf(hits.at(-1)))
   assert(!ev.some(h=>h.type==='breach-wave'));assert(s.gameOver);assert.equal(trip.receipt.outcome,'lose')
   assert(!JSON.parse([...memory.values()][0]).state.battle,'no mid-combat persistent payload')
 }

console.log('Full-card target locks, deferred reinforcement handoff, weapon heat/gauges/piles, one payout, actual end-turn and save/Continue passed.')

// The same CI gate also checks the 3D arrival, including contacts after a multi-wave AoE.
await import('./check-wave-entry.mjs')
await import('./check-burial-wave.mjs')
await import('./check-shadow-impact.mjs')
