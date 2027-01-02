// Real journey, encounter receipts, original combat and save/restore. No DOM,
// screenshots, fixture attacks or invented damage numbers.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {touchingGuard,patrolLane,patrolPose,inGuardZone} from './dist/field-patrol.js'
const unitMap={at:()=>post,clear:()=>true,floor:()=>0},post={id:8,cell:1,x:0,z:0,h:0}
const player={x:0,y:0,z:0},guard=z=>({x:0,y:0,z})
const lane=patrolLane(unitMap,post),pose=t=>patrolPose(unitMap,post,lane,t)
assert.deepEqual(pose(0),pose(120)) // same feet and facing, independent of the field clock
assert(!touchingGuard(unitMap,player,guard(-1.2)))
assert(touchingGuard(unitMap,player,guard(-.45))&&touchingGuard(unitMap,player,guard(.45)))
assert(!touchingGuard(unitMap,player,{...guard(-.4),y:3}))
for(const [method,closed] of [['at',null],['clear',false],['floor',-3]]){
 const map={...unitMap,[method]:(x,z,...args)=>Math.abs(z+.30)<.125?closed:unitMap[method](x,z,...args)}
 assert(!touchingGuard(map,player,guard(-.55)))
 assert(!inGuardZone(map,post,player,guard(-.55)))
}
const read=f=>fs.readFileSync('dist/'+f,'utf8')
loadTestRules(read)
const {createJourney,G,slot}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),map=buildMap(JSON.parse(read('area.json')))
const make=(store,mode)=>createJourney(world,map,store,221,mode)
const newMemory=()=>({getItem(k){return this[k]},setItem(k,v){this[k]=v}})
const pos=t=>({x:t.x,y:t.h,z:t.z})
function arrive(id,mem=newMemory(),mode){
 const j=make(mem,mode);j.begin()
 const zone=map.zones.get(id),p=j.patrol(0,zone)||zone.cells[0],r=j.enter(pos(p),0)
 return {j,p,r,mem}
}
// A previously visible lookout and its own armed post must both remain empty.
// Do not even read a foe texture before battle. Chest scenery is independent.
{
 const T=await import('./dist/vendor/three.js'),{solidKit}=await import('./dist/geometry.js')
 const {fieldEvents}=await import('./dist/field.js'),kit=solidKit(JSON.parse(read('sculta.json')))
 for(const mode of ['all-cards','challenge'])for(const [id,near,cell] of [[8,3,1],[4,4,4]]){
  const j=make(newMemory(),mode);j.begin()
  const post=j.patrol(0,map.zones.get(id)),tile=map.zones.get(near).cells.find(t=>t.cell===cell)
  const scene=new T.Scene(),tex={brocade:new T.Texture()}
  const field=fieldEvents(scene,j,kit,new Proxy(tex,{get(o,k){assert(k in o,'unexpected field foe texture: '+k);return o[k]}}))
  const children=[...scene.children]
  for(const t of [tile,post]){
   j.enter(pos(t),0)
   for(const time of [0,1,91])field.update('walk',time,pos(t),0)
   assert.deepEqual(scene.children,children)
  }
  assert.equal(j.guardPost,post)
 }
}
const scripted=arrive(1)
assert(scripted.j.state.battle);assert.equal(scripted.j.state.battle.fieldInitiative,undefined)
const boss=arrive(26)
assert(!boss.j.state.battle&&boss.j.prompt().startsWith('挑战'));boss.j.interact()
assert(boss.j.state.battle);assert.equal(boss.j.state.battle.fieldInitiative,undefined)
for(const mode of ['all-cards','challenge']){
 const {j,p,r,mem}=arrive(8,newMemory(),mode);assert.equal(r.fieldPost,p);assert.equal(j.guardPost,p)
 assert(!j.state.battle&&!j.prompt());assert.equal(j.interact().ok,false)
 const g=j.guardPose(p),far={...g,z:g.z+1.15}
 assert(j.fieldContact(far,0,0)?.alert&&!j.state.battle)
 assert(!j.fieldContact(far,0,.2)&&!j.state.battle,'former sword reach alone cannot open a fight')
 const resumed=make(mem,mode),place=resumed.begin();resumed.enter(place,0)
 assert(!resumed.state.battle&&resumed.guardPost?.cell===p.cell)
 const before=resumed.state.hp,contact={...g,z:g.z+.2}
 assert(resumed.fieldContact(contact,0,0)?.alert&&resumed.guardAlerted)
 assert(resumed.fieldContact(contact,0,.2)?.ok)
 assert(!resumed.guardAlerted,'battle takes over the warning')
 const s=resumed.state,b=s.battle,decisions=b=>b.events.filter(e=>e.type==='enemy-decision').length
 assert.equal(b.fieldInitiative,'enemy');assert.equal(b.turn,1);assert.equal(b.hand.length,5)
 assert.equal(b.events.filter(e=>e.type==='field-initiative').length,1)
 assert.equal(decisions(b),1);assert(s.hp<before)
 assert(!resumed.fieldContact(g,0,1));G.fieldOpening(s,'enemy');assert.equal(decisions(b),1)
 const retry=make(mem,mode);retry.begin();assert(retry.encounterReady&&!retry.state.battle);assert.equal(retry.state.hp,before)
 assert(retry.interact().ok);const saved=retry.state;assert.equal(saved.hp,s.hp);assert.equal(saved.battle.fieldInitiative,'enemy')
 assert.equal(decisions(saved.battle),1)
 const i=b.hand.findIndex((_,i)=>!G.cardReason(s,i));assert(i>=0)
 assert(resumed.dispatch({type:'play',index:i}).ok);assert.equal(decisions(b),1)
}
console.log('Invisible fixed guards: no model on approach/arrival, wall/gap/layer, real turn-one cards and no replay in either save mode.')

// Reproduce walking 03 -> 08 from the review. Moving inside one cell must
// not overwrite the entrance save until contact actually starts a battle.
function approach(){
 const mem=newMemory(),j=make(mem)
 const checkpoint={...j.begin()},walkYaw=.41
 const player=pos(map.zones.get(3).cells[0])
 j.enter(player,walkYaw);assert.equal(j.state.node,3)
 const forwardTo=z=>{
  while(player.z>z+.00001){
   const prev=player.z
   map.walk(player,0,-Math.min(.055,player.z-z));j.enter(player,walkYaw)
   assert(player.z<prev,'test route unexpectedly blocked')
  }
 }
 forwardTo(map.zones.get(8).cells[0].z+3.745);assert.equal(j.state.node,8);assert(!j.state.battle&&j.guardPost)
 const entry={...j.place},before=mem[slot]
 assert(j.fieldContact(player,-.62,0)?.alert&&!j.state.battle,'warning on entering the zone')
 assert.equal(mem[slot],before,'a warning never saves over the current place or the checkpoint')
 const cameraYaw=-.72
 forwardTo(map.zones.get(8).cells[0].z+.665)
 assert.equal(j.guardPost,map.at(player.x,player.z,player.y))
 assert.deepEqual(j.place,entry)
 const contact={...player,yaw:cameraYaw}
 assert(Math.abs(contact.z-entry.z)>2.5)
 return {mem,j,checkpoint,contact,engage:()=>j.fieldContact(player,cameraYaw,3.315)}
}
function settleVictory(j){
 // These tests require victory to examine cleared posts and stored position,
 // not an automatic policy winning every seed. Follow legal hints as real
 // individually committed player actions, distinct from the Auto policy.
 for(let n=0;j.state.battle&&n<200;n++){
  const i=G.combos.hint(j.state)
  if(i>=0)assert.equal(G.cardReason(j.state,i),'')
  assert(j.dispatch(i<0?{type:'endTurn'}:{type:'play',index:i}).ok)
 }
 assert.equal(j.receipt?.outcome,'win')
 return j.leave() // The production depart passes this directly to reset(saved).
}
// A cleared post stays empty across a reload and a respawn. Only the
// interaction on its marked tile can start another fight.
{
 const T=await import('./dist/vendor/three.js'),{solidKit}=await import('./dist/geometry.js')
 const {fieldEvents}=await import('./dist/field.js'),kit=solidKit(JSON.parse(read('sculta.json')))
 const texture=new T.Texture(),tex=new Proxy({},{get:()=>texture})
 // Keep completed journeys and scenes out of the module's later awaits.
 function checkClearedBoss(id){
  const {j,mem}=arrive(id),z=map.zones.get(id),p=z.bossTile
  const other=z.cells.find(t=>t!==p)
  j.enter(pos(p),0)
  assert(map.bossSites.includes(p)&&!j.clearedBoss(p))
  const before=new T.Scene(),first=fieldEvents(before,j,kit,tex),base=before.children.length
  first.update('walk',0,pos(p),0)
  assert.equal(before.children.length,base+1,'designated boss remains visible')
  const live=before.children.at(-1),feet=j.guardPose(p)
  assert(live.visible&&Math.hypot(live.position.x-feet.x,live.position.z-feet.z)<.001)
  first.update('duel',1,pos(p),0);assert(!live.visible)
  assert(j.guardPost===p&&j.guardBoundary(other.x,other.z,pos(p)))
  assert(j.fieldContact(pos(p),0,1).ok)
  const enemy=j.state.battle.enemies[0].monsterId
  if(id===5){
   const old=newMemory(),save=JSON.parse(mem[slot])
   save.state.checkpoint.storySaveVersion=11
   old[slot]=JSON.stringify(save)
   const rejected=make(old)
   rejected.begin()
   assert(rejected.incompatible&&!rejected.active&&!rejected.state.battle)
   assert.equal(old[slot],JSON.stringify(save))
  }
  settleVictory(j)
  const run=make(mem)
  run.begin()
  run.enter(pos(other),0)
  assert(!run.guardPost&&!run.state.battle)
  if(id===840){
    const g=map.curtain.seals.find(g=>g.key==='840-843')
    assert.equal(other,g.trigger);assert.equal(other.cell,2)
    // The old intra-workshop return is permanently filled with debris in the
    // approved replacement. Its visible obstruction is not an operable lock.
    assert(g.ruinBlocked&&g.edge.ruinBarrier&&!g.open)
    assert.doesNotMatch(run.prompt(),/解开花房回门/)
    const crosses=(a,b)=>{
      const q=pos(a)
      for(let n=0;n<100;n++)map.walk(q,(b.x-a.x)/100,(b.z-a.z)/100)
      assert.equal(map.at(q.x,q.z,q.y),a)
    }
    crosses(g.trigger,g.back);crosses(g.back,g.trigger)
    assert(!run.interact().cut&&!g.open)
    assert(!JSON.parse(mem[slot]).state.roomExploration.wallDoors?.[g.key])
    const replacement=map.curtain.ruins.lifts[0]
    run.enter(pos(replacement.trigger),0)
    assert(run.interact().cut&&replacement.open)
    assert(run.clearedBoss(p)&&!run.guardPost&&!run.state.battle,'real back ladder does not resurrect the guard')
    assert(JSON.parse(mem[slot]).state.roomExploration.wallDoors[replacement.key])
    crosses(g.trigger,g.back);crosses(g.back,g.trigger)
  }else assert.equal(run.prompt(),'')
  run.enter(pos(p),0)
  assert(run.clearedBoss(p)&&!run.guardPost&&!run.state.battle)
  assert(!run.fieldContact(pos(p),0,12))
  const scene=new T.Scene(),actors=fieldEvents(scene,run,kit,tex)
  actors.update('walk',3,pos(p),0)
  assert(!scene.children.some(o=>o.visible))
  assert.match(run.prompt(),/^再次挑战/)
  // Stay inside this same cleared Boss trigger, walk a little and turn before
  // pressing the real field action. Its entrance-centre save is NOT the feet.
  const liveFeet=pos(p),entered={...run.place},yaw=.84271
  map.walk(liveFeet,.17,-.12,.29);assert.equal(map.at(liveFeet.x,liveFeet.z,liveFeet.y),p)
  assert(Math.hypot(entered.x-liveFeet.x,entered.z-liveFeet.z)>.05)
  run.enter(liveFeet,yaw);assert(run.interact(liveFeet,yaw).ok)
  assert.deepEqual(JSON.parse(mem[slot]).place,{...liveFeet,yaw})
  assert.equal(run.state.battle.enemies[0].monsterId,enemy)
  assert(!run.state.battle.fieldInitiative)
  const exact=make(mem);assert.deepEqual(exact.begin(),{...liveFeet,yaw});assert(exact.encounterReady&&exact.interact().ok)
  assert.equal(exact.state.battle.enemies[0].monsterId,enemy);assert.deepEqual(exact.state.battle.hand,run.state.battle.hand)
 }
 for(const id of [5,840,37])checkClearedBoss(id)
}
for(const reload of [false,true]){
 const {mem,j,checkpoint,contact,engage}=approach()
 assert(engage()?.ok);assert.equal(j.state.battle.fieldInitiative,'enemy')
 assert.deepEqual(j.place,contact)
 assert.deepEqual(JSON.parse(mem[slot]).place,contact)
 assert.deepEqual(JSON.parse(mem[slot]).checkpoint,checkpoint)
 const run=reload?make(mem):j
 if(reload){
  assert.deepEqual(run.begin(),contact,'a mid-fight reload preserves the encounter point and camera yaw')
  assert(run.encounterReady&&!run.state.battle);assert(run.interact().ok);assert.equal(run.state.battle.fieldInitiative,'enemy')
 }
 assert.deepEqual(settleVictory(run),contact)
 assert.deepEqual(JSON.parse(mem[slot]).place,contact)
 assert.deepEqual(JSON.parse(mem[slot]).checkpoint,checkpoint)
 console.log('contact victory'+(reload?' after reload':''),contact)
}
{
 const {mem,j,checkpoint,contact,engage}=approach()
 assert(engage()?.ok)
 // A zero-heat pass does not give the enemy a turn. For a deliberate
 // legal defeat in this same encounter, build heat with the least damaging
 // available ordinary cards and pass instead of pursuing. No health edits
 // and no claim that the automatic policy must win or lose.
 for(let n=0;j.state.battle&&n<240;n++){
  const s=j.state,b=s.battle
  const hot=b.hand.map((id,i)=>({i,d:G.definition(s,id)})).filter(({i,d})=>!G.cardReason(s,i)&&d.move?.heat>0&&!d.move.finish&&!d.move.counter)
  hot.sort((a,z)=>Number(!!a.d.move.power)-Number(!!z.d.move.power)||(a.d.move.power||0)-(z.d.move.power||0)||z.d.move.heat-a.d.move.heat)
  const card=b.heat<98&&hot[0]
  assert(j.dispatch(card?{type:'play',index:card.i}:{type:'endTurn'}).ok)
 }
 assert.equal(j.receipt?.outcome,'lose')
 assert.deepEqual(j.place,contact)
 const resumed=make(mem);assert.deepEqual(resumed.begin(),contact)
 assert.deepEqual(resumed.receipt,j.receipt)
 assert.deepEqual(resumed.leave(),checkpoint)
 assert.deepEqual(JSON.parse(mem[slot]).place,checkpoint)
}
{
 const {mem,j,checkpoint,contact,engage}=approach()
 j.state.hp=1
 assert(engage()?.ok)
 assert.equal(j.receipt?.outcome,'lose','a lethal enemy opener is a normal defeat')
 assert.deepEqual(j.place,contact)
 const run=make(mem)
 assert.deepEqual(run.begin(),contact)
 assert.equal(run.receipt?.outcome,'lose')
 assert.deepEqual(run.leave(),checkpoint)
 assert.deepEqual(JSON.parse(mem[slot]).place,checkpoint)
 console.log('defeat after reload returns to checkpoint',checkpoint)
}

// Defeat names the move that landed and lists exactly what the checkpoint
// takes back. Both survive closing the page on the results.
{
 const {gains}=await import('./dist/satchel.js')
 const fall=(collect,prepare)=>{
  const {j,mem}=arrive(8),s=j.state,start={lv:s.lv,gold:s.gold,items:s.items.length}
  collect?.(s)
  assert(G.startBattle(s,{zone:0,node:8,type:'战斗',monsters:[{id:'court_bull',kind:'boss'}]}).ok)
  for(let n=0;s.battle&&n<9;n++){s.hp=20;prepare(s,s.battle);assert(j.dispatch({type:'endTurn'}).ok)}
  assert.equal(j.receipt.outcome,'lose')
  const run=make(mem);run.begin()
  assert(j.receipt.blow);assert.deepEqual(run.receipt,j.receipt);assert.deepEqual(gains(run.setback().loot),gains(j.setback().loot))
  const {blow}=run.receipt,back=run.setback()
  assert.equal(back.zone.name,'沉钟葬堂');assert.equal(back.region,null)
  run.leave()
  assert.deepEqual({lv:run.state.lv,gold:run.state.gold,items:run.state.items.length},start)
  assert.deepEqual(gains(run.setback().loot),[])
  return {blow,back}
 }
 const hot=fall(s=>{
  for(let i=0;i<2;i++)G.giveGear(s,G.makeGear(s,0,'boots','common',undefined,'solo_boots_01'))
  s.cardRewards=[];s.gold+=40;s.potions++;s.xp+=9;s.worldState.inventory.probe=1
 },(s,b)=>{b.heat=100})
 assert.deepEqual([hot.blow.foe,hot.blow.name,hot.blow.charged,hot.blow.damage],['玄角牛魔女','震地',false,20])
 assert(hot.blow.heat>0&&hot.blow.heat<=100)
 assert.equal(hot.back.xp,9)
 const boots=G.getContent().equipment.solo_boots_01.name
 assert.deepEqual(gains(hot.back.loot),['40 G',boots+' × 2','1 × probe','1 × '+G.getContent().items.healing_potion.name])
 const shield=fall(null,(s,b)=>{
  const e=b.enemies[0],t=G.getContent().monsters.court_bull.thresholds[0]
  e.hp=b.hp=Math.round(e.maxhp*.6);e.thresholdDone=[t.id];e.thresholdQueue=[structuredClone(t)]
  G.afterAction(s,true);b.heat=0;assert(e.violet)
 })
 assert(shield.blow.charged&&!shield.blow.heat)
 assert.deepEqual(gains(shield.back.loot),[])
 console.log('defeat explains',hot.blow,'and takes back',gains(hot.back.loot))
}

// Walk through the actual doorways, including lateral approaches that never
// touch the model, both save modes, waiting, and trying to cross the boundary.
{
 const T=await import('./dist/vendor/three.js'),{solidKit}=await import('./dist/geometry.js')
 const {lighting}=await import('./dist/light.js'),{buildCastle}=await import('./dist/castle.js')
 const hall=buildMap(JSON.parse(read('area.json'))),scene=new T.Scene()
 buildCastle(scene,hall,solidKit(JSON.parse(read('sculta.json'))),lighting(scene,{}))
 for(const mode of ['all-cards','challenge']){
  for(const [id,dx,dz,edge] of [[8,0,-1,1.55],[8,0,1,-1.55],[4,0,1,2.7],[4,1,0,-1.6],[4,-1,0,-2.8]]){
   const mem=newMemory(),j=createJourney(world,hall,mem,221,mode);j.begin()
   const post=j.patrol(0,hall.zones.get(id)),g=j.guardPose(post)
   const p={x:post.x-dx*4.15+dz*edge,y:post.h,z:post.z-dz*4.15-dx*edge},yaw=.34
   assert(hall.clear(p.x,p.z,.29,0,p.y));j.enter(p,yaw)
   assert(!j.guardPost&&!j.state.battle)
   const step=d=>{hall.walk(p,d*dx,d*dz,.29,j.guardBoundary);j.enter(p,yaw)}
   step(.65);assert.equal(j.guardPost,post)
   assert(Math.hypot(p.x-g.x,p.z-g.z)>3)
   assert(!j.fieldContact({...p,y:p.y+4.48},yaw,0),'wrong elevation')
   assert(j.fieldContact(p,yaw,10)?.alert)
   assert(!j.fieldContact(p,yaw,11),'the zone warning is not an instant attack')
   if(id===4){
    step(-.65)
    assert.equal(hall.at(p.x,p.z,p.y),post,'finish in the guarded cell, not behind it')
   }
   assert(j.fieldContact(p,yaw,id===4?11.05:12.51)?.ok)
   assert.equal(j.state.battle.fieldInitiative,'enemy')
   assert.equal(j.state.battle.worldEventId,'wall_guard_'+id)
   assert.deepEqual(j.place,{...p,yaw})
   if(id===8&&dz===-1){
    settleVictory(j);j.enter(p,yaw)
    assert(!j.guardPost&&!j.patrol(0,post.zone)&&!j.fieldContact(p,yaw,20))
    const restored=createJourney(world,hall,mem,221,mode);restored.enter(restored.begin(),yaw)
    assert(!restored.guardPost&&!restored.fieldContact(p,yaw,40))
   }
  }
 }
 // A full-speed runner could traverse a 7.6m tile before the warning
 // expires. Fight on the inside edge, not in the next tile or on its floor.
 const shield=hall.zones.get(8).cells[0]
 for(const mode of ['all-cards','challenge'])for(const x of [-1.55,1.55]){
  const j=createJourney(world,hall,newMemory(),221,mode),p={x:shield.x+x,y:shield.h,z:shield.z+3.98}
  j.begin();j.enter(p,0)
  let warned
  for(let i=1;i<=51&&!j.state.battle;i++){
   const t=i*.05
   hall.walk(p,0,-4.15*.05,.29,j.guardBoundary);j.enter(p,0)
   const event=j.fieldContact(p,0,t)
   if(event?.alert){assert.equal(warned,undefined);warned=t}
   if(event?.ok)assert(t-warned<2,'edge cannot wait for the 2.5s timeout')
  }
  assert.equal(j.state.battle?.worldEventId,'wall_guard_8')
  assert.equal(j.state.battle.fieldInitiative,'enemy')
  assert.equal(hall.at(p.x,p.z,p.y).cell,1)
  assert(p.z>=shield.z-3.8&&p.z<shield.z-3.55,'never cross into cell 2')
 }
 // Actual atlas travel (unlike a step across an alerted edge) cancels the
 // warning. It must not follow the player to another room or a new session.
 {
  const j=createJourney(world,hall,newMemory(),221),start=pos(hall.zones.get(3).cells[0])
  const p={x:shield.x+1.55,y:shield.h,z:shield.z+3.5}
  j.begin();j.enter(start,0);j.enter(p,0)
  assert(j.guardPost&&!j.guardAlerted,'arming alone is not a visible warning')
  assert(j.fieldContact(p,0,0)?.alert&&j.guardAlerted)
  assert(j.travel(0,start,0)?.ok);assert(!j.guardAlerted&&!j.guardPost&&!j.fieldContact(start,0,20))
  j.enter(p,0);assert(j.fieldContact(p,0,21)?.alert&&j.guardAlerted)
  j.begin();assert(!j.guardAlerted&&!j.guardPost&&!j.guardBoundary(start.x,start.z,p))
 }
 // The wall between 03 and 04 is not an entry. The same x,z on a lower
 // Chapel gallery does not see or arm the guard directly overhead.
 const j=createJourney(world,hall,newMemory(),221);j.begin()
 const post=j.patrol(0,hall.zones.get(4)),g=j.guardPose(post)
 const outside={x:post.x,y:post.h,z:post.z+4.2}
 assert(!inGuardZone(hall,post,outside,g))
 const chapel=j.area(2),above=j.patrol(2,chapel.zones.get(7)),below=chapel.zones.get(46)
 const lower=below.cells.find(t=>t.x===above.x&&t.z===above.z)
 assert(lower&&lower.h<above.h)
 assert(!inGuardZone(chapel,above,pos(lower),patrolPose(chapel,above,patrolLane(chapel,above))))
}
console.log('Fixed posts: left/right door edges, north/south and lateral entries, timeout/retreat, both modes, wrong floor and cleared reload passed.')

const {advanceRisk,riskBand}=await import('./dist/encounter-risk.js')
const {span}=await import('./dist/area.js')
for(const [roll,cells] of [[0,12],[.99999,21]]){
  const log={}
  assert(!advanceRisk(log,0,()=>{throw Error('idle RNG')}));assert(!log.fieldRisk)
  const bands=new Set()
  for(let n=1;n<=cells*10;n++){
    const triggered=advanceRisk(log,span/10,()=>roll)
    bands.add(riskBand(log.fieldRisk))
    if(n<cells*10)assert(!triggered)
  }
  assert(advanceRisk(log,1e-10,()=>roll))
  assert.equal(log.fieldRisk.target,span*cells)
  assert.deepEqual([...bands],['low','rising','high'])
}
{
  const {j,mem}=arrive(488)
  const tile=map.zones.get(488).cells.find(c=>c.cell===5),player=pos(tile),yaw=-.71
  j.enter(player,yaw)
  assert.equal(j.risk,'low');assert(!j.patrol(0,tile.zone)&&!j.guardPost)
  assert(!j.fieldContact(player,yaw,0))
  const T=await import('./dist/vendor/three.js'),{solidKit}=await import('./dist/geometry.js')
  const {fieldEvents}=await import('./dist/field.js'),scene=new T.Scene()
  const actors=fieldEvents(scene,j,solidKit(JSON.parse(read('sculta.json'))),{brocade:new T.Texture()})
  const initial=scene.children.length;actors.update('walk',0,player,yaw)
  assert.equal(scene.children.length,initial,'former ordinary post did not mount a field actor')
  assert(!actors.blocks(player.x,player.z,{x:player.x+1,z:player.z}))
  const state=JSON.stringify(j.state)
  for(let n=0;n<20;n++){j.enter(player,n);j.walkRisk(player,n,0);j.patrol(0,tile.zone)}
  assert.equal(JSON.stringify(j.state),state,'standing, looking and reading markers are free')
  // Real walk resolver over a legal segment, independent of the frame size.
  function stride(run,p,n){
    for(let i=0;i<n&&!run.state.battle;i++){
      const x=p.x,z=p.z,dx=p.x>=tile.x+.8?-.125:p.x<=tile.x-.8?.125:((i>>4)%2?-.125:.125)
      map.walk(p,dx,0);run.enter(p,yaw);run.walkRisk(p,yaw,Math.hypot(p.x-x,p.z-z))
    }
  }
  stride(j,player,80)
  j.save(player,yaw)
  const before=JSON.stringify(j.state.roomExploration.fieldRisk),rest=map.zones.get(18).cells[0]
  for(const id of [439,447]){
    const stair=pos(map.zones.get(id).cells[0])
    j.enter(stair,0);assert.equal(j.risk,'safe');j.walkRisk(stair,0,300)
    assert.equal(JSON.stringify(j.state.roomExploration.fieldRisk),before)
  }
  j.enter(pos(rest),0);assert.equal(j.risk,'safe');j.walkRisk(pos(rest),0,300)
  assert.equal(JSON.stringify(j.state.roomExploration.fieldRisk),before)
  j.travel(0,player,yaw);assert.equal(JSON.stringify(j.state.roomExploration.fieldRisk),before)
  const run=make(mem),loc=run.begin();run.enter(loc,yaw)
  assert.equal(JSON.stringify(run.state.roomExploration.fieldRisk),before)
  const originalCleared={...run.state.cleared},flags=JSON.stringify(run.state.worldState.flags)
  const checkpoint={...JSON.parse(mem[slot]).checkpoint}
  stride(run,loc,2500)
  const b=run.state.battle;assert(b?.encounterContext.roaming)
  assert(!b.worldEventId&&!b.fieldInitiative&&!b.explorationPoint&&!b.waves.length)
  assert(G.court.roster.includes(b.enemies[0].monsterId));assert(!run.state.roomExploration.fieldRisk)
  const encounter={...loc,yaw};assert.deepEqual(run.place,encounter)
  const reload=make(mem);assert.deepEqual(reload.begin(),encounter);assert(reload.encounterReady&&!reload.state.battle)
  assert.equal(JSON.parse(mem[slot]).encounterStart.kind,'roaming');assert(reload.interact().ok);const fight=reload.state.battle
  assert.deepEqual(JSON.parse(JSON.stringify(fight)),JSON.parse(JSON.stringify(b)),'identical rolled team, hand, ids and RNG-dependent start')
  reload.enter(encounter,0);reload.walkRisk(encounter,0,11);assert.equal(reload.state.battle,fight)
  const lost=make({...mem});lost.begin();assert(lost.encounterReady&&lost.interact().ok);lost.state.hp=1
  for(let i=0;lost.state.battle&&i<30;i++){
    lost.state.battle.heat=100;assert(lost.dispatch({type:'endTurn'}).ok)
  }
  assert(lost.state.gameOver);assert.deepEqual(lost.leave(),checkpoint)
  assert.deepEqual(settleVictory(reload),encounter)
  assert.deepEqual({...reload.state.cleared},originalCleared);assert.equal(JSON.stringify(reload.state.worldState.flags),flags)
  reload.enter(encounter,yaw);assert.equal(reload.risk,'low');assert(!reload.state.battle)
  assert(reload.state.bestiary[fight.enemies[0].monsterId].kills>0)
  const later=make(mem);later.begin();later.enter(encounter,yaw)
  assert(!later.state.battle&&!later.state.roomExploration.fieldRisk)
  // Old version: an ordinary armed post without a fight/reward must be retired cleanly.
  later.enter(player,yaw)
  later.record().events[5]={position:5,status:'pending',kind:'encounter',worldEventId:'wall_guard_488'}
  later.state.worldState.receipts.wall_guard_488={status:'pending'}
  later.save(player,yaw)
  const legacy=make(mem);legacy.begin();legacy.enter(player,yaw)
  assert(!legacy.state.battle&&!legacy.guardPost&&!legacy.state.worldState.receipts.wall_guard_488)
  assert.equal(legacy.record().events[5].kind,'quiet')
}
console.log('Roaming: bounded risk and warning, movement only, invisible ordinary guards, travel, old saves, real win/loss and reload passed.')

import {enterCity} from './test-city-entry.mjs'
// Step onto the actual Chapel post, not a fabricated battle or interaction.
// The already unlocked challenge fixture starts beyond its separately tested gate.
for(const mode of ['all-cards','challenge'])for(const cut of [false,true]){
  const mem=newMemory(),j=make(mem,mode)
  if(mode==='challenge')j.state.chapterOneCleared=true
  enterCity(j)
  // This encounter-only fixture models a previously admitted chapel save;
  // it tests the original sentry and cable, not the new chapter gate.
  j.state.roomExploration.chapterTwoSealRoute.legacyChapel=true
  const m=j.area(2),zone=m.zones.get(50),post=j.patrol(2,zone)
  if(cut){
    const cable=m.survey.devices[0]
    assert(j.travel(2,pos(cable.trigger),0).ok)
    assert(j.interact().cut)
  }
  const player=pos(zone.cells.find(t=>t.cell===7)),yaw=.53
  assert(j.travel(2,player,yaw).ok)
  assert(!j.state.battle&&!j.state.worldState.receipts.wing_2_50)
  const before=JSON.stringify(j.state),saved={...j.place},rev=j.revision
  assert.equal(j.sentryId(post),'mob_2_8');assert.equal(j.sentryId(post),'mob_2_8')
  assert.equal(JSON.stringify(j.state),before);assert.equal(j.revision,rev);assert.deepEqual(j.place,saved)
  const steps=Math.ceil((post.x-player.x)/.15),dx=(post.x-player.x)/steps
  for(let i=0;i<steps&&!j.state.battle;i++){
    m.walk(player,dx,0,.29,j.guardBoundary)
    const arrived=j.enter(player,yaw)
    assert(arrived?.ok!==false,arrived?.reason)
  }
  assert.equal(m.at(player.x,player.z,player.y),post)
  const battle=j.state.battle
  assert.equal(battle?.worldEventId,'wing_2_50');assert(!battle.fieldInitiative&&!j.guardPost)
  assert.deepEqual(Array.from(battle.enemies,e=>e.monsterId),cut?['mob_2_8']:['mob_2_8','mob_2_1'])
  const resumed=make(mem,mode),place=resumed.begin()
  assert.deepEqual(place,{...player,yaw})
  assert(resumed.encounterReady&&!resumed.state.battle);assert(resumed.interact().ok)
  assert.deepEqual(JSON.parse(JSON.stringify(resumed.state.battle)),JSON.parse(JSON.stringify(battle)))
  assert.equal(resumed.state.worldState.receipts.wing_2_50.status,'pending')
}
// A normal encounter rolls a previous ordinary POST, not a single individual:
// the leader/escort, area scaling and reduced escort rewards all travel together.
{
  const testStore=newMemory(),j=make(testStore);enterCity(j)
  const m=j.map,hall=m.zones.get(7),p=pos(hall.cells.at(-1))
  assert(j.enter(p,0).ok);assert.equal(j.risk,'low')
  const original=[]
  for(const z of m.zones.values()){
    const r=j.room(z.id,1)
    if(r.type!=='战斗'||r.defaultEvents===false||z.id!==158&&j.patrol(1,z))continue
    const before=[...m.zones.values()].filter(v=>v.id<z.id&&['战斗','精英'].includes(v.type)).length
    const fieldCell=G.exploration.endCell(G.exploration.layout(r))
    original.push(G.court.encounter(j.state,{zone:1,node:r.id,type:'战斗',fieldCell,encounterIndex:r.encounterIndex??before}).monsters)
  }
  assert.equal(original.length,45)
  j.save(p,0);const snapshot=testStore[slot],sizes=new Set(),pairs=new Set()
  for(const [n,formation] of original.entries()){
    const save=JSON.parse(snapshot)
    // Stratify only the template selection roll; every actual battle still
    // opens through the normal distance/party/scaling/loot pipeline.
    const desired=Math.floor((n+.5)/original.length*2**32)>>>0
    save.state.rng=Math.imul(desired-1013904223,-18851643)>>>0
    save.state.roomExploration.fieldRisk={distance:99.99,target:100}
    const probe=make({...testStore,[slot]:JSON.stringify(save)}),start=probe.begin()
    probe.enter(start,0);assert(probe.walkRisk(start,0,.02)?.ok)
    const b=probe.state.battle,units=Array.from(b.enemies)
    assert.equal(b.node,7);assert(b.encounterContext.roaming&&!b.fieldInitiative&&!b.worldEventId)
    assert(units.every(e=>/^mob_1_\d$/.test(e.monsterId)&&e.rewardKind==='normal'))
    assert.deepEqual(units.map(e=>[e.monsterId,!!e.escort]),Array.from(formation,e=>[e.id,!!e.escort]))
    assert(units.slice(1).every(e=>e.escort))
    sizes.add(units.length);pairs.add(units.map(e=>e.monsterId).join('+'))
  }
  assert.deepEqual([...sizes].sort(),[1,2])
  assert(pairs.has('mob_1_1+mob_1_9'),'Crown Banner Walk keeps its authored normal pair')
}
console.log('Roaming restores regional solo/pair rosters; Chapel 50 contact, neutral opening, cable roster and reload passed for both modes.')
await import('./check-save-pack.mjs')
await import('./check-battle-save.mjs')

const {checkCheckpointLoss}=await import('./test-checkpoint-loss.mjs')
checkCheckpointLoss({G,make,newMemory})

const {checkAvenueGuard}=await import("./test-avenue-guard.mjs")
checkAvenueGuard({G,make,newMemory,enterCity,pos})
