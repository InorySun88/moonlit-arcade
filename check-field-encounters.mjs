// Real journey, encounter receipts, original combat and save/restore. No DOM,
// screenshots, fixture attacks or invented damage numbers.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {buildMap} from './dist/area.js'
import {fieldInitiative,patrolLane,patrolPose} from './dist/field-patrol.js'
const unitMap={at:()=>post,clear:()=>true,floor:()=>0},post={id:8,cell:1,x:0,z:0,h:0}
const player={x:0,y:0,z:0},guard=z=>({x:0,y:0,z})
const lane=patrolLane(unitMap,post),pose=t=>patrolPose(unitMap,post,lane,t)
assert(Math.hypot(pose(0).x-pose(1).x,pose(0).z-pose(1).z)>.5)
assert.deepEqual(pose(7),pose(7)) // revisiting an adjacent tile does not respawn a guard at its centre.
assert.equal(fieldInitiative(unitMap,player,guard(-2),0,true),undefined)
assert.equal(fieldInitiative(unitMap,player,guard(-1.2),0,false),undefined)
assert.equal(fieldInitiative(unitMap,player,guard(-1.2),0,true),'player')
assert.equal(fieldInitiative(unitMap,player,guard(1.2),0,true),undefined)
assert.equal(fieldInitiative(unitMap,player,guard(.45),0,true),'enemy') // missed rear target
assert.equal(fieldInitiative(unitMap,player,guard(-.45),0,true),'player') // hit wins the tie
assert.equal(fieldInitiative(unitMap,player,{...guard(-.4),y:3},0,true),undefined)
for(const [method,closed] of [['at',null],['clear',false],['floor',-3]]){
 const map={...unitMap,[method]:(x,z,...args)=>Math.abs(z+.30)<.125?closed:unitMap[method](x,z,...args)}
 assert.equal(fieldInitiative(map,player,guard(-.55),0,true),undefined)
 assert.equal(fieldInitiative(map,player,guard(-.55),0,false),undefined)
}
const read=f=>fs.readFileSync('dist/'+f,'utf8'),box=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(src),box,{filename:src})
globalThis.SoulGame=box.SoulGame
const {createJourney,G,slot}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),map=buildMap(JSON.parse(read('area.json')))
const make=store=>createJourney(world,map,store,221)
const newMemory=()=>({getItem(k){return this[k]},setItem(k,v){this[k]=v}})
const pos=t=>({x:t.x,y:t.h,z:t.z})
function arrive(id,mem=newMemory()){
 const j=make(mem);j.begin()
 const zone=map.zones.get(id),p=j.patrol(0,zone)||zone.cells[0],r=j.enter(pos(p),0)
 return {j,p,r,mem}
}
// Use the actual Three scene and field actor with empty in-memory materials
// (no WebGL renderer or game art needed); collision and sprite must agree.
{
 const T=await import('./dist/vendor/three.js'),{solidKit}=await import('./dist/geometry.js')
 const {fieldEvents}=await import('./dist/field.js')
 const {j,p}=arrive(8),scene=new T.Scene(),tex=Object.fromEntries(['hide','wing','brocade','pearl','carving','glass'].map(k=>[k,new T.Texture()]))
 const actors=fieldEvents(scene,j,solidKit(JSON.parse(read('sculta.json'))),tex)
 actors.update('walk',0,pos(p),0)
 const actor=scene.children.at(-1),g=j.guardPose(p,0)
 assert(actor.visible&&Math.hypot(actor.position.x-g.x,actor.position.z-g.z)<.001)
 actors.update('walk',1,pos(p),0)
 const moved=j.guardPose(p,1);assert(actor.visible&&Math.hypot(actor.position.x-g.x,actor.position.z-g.z)>.5)
 assert(Math.hypot(actor.position.x-moved.x,actor.position.z-moved.z)<.001)
 actors.update('duel',1,pos(p),0);assert(!actor.visible)
}
const scripted=arrive(1)
assert(scripted.j.state.battle);assert.equal(scripted.j.state.battle.fieldInitiative,undefined)
const boss=arrive(43)
assert(!boss.j.state.battle&&boss.j.prompt().startsWith('挑战'));boss.j.interact()
assert(boss.j.state.battle);assert.equal(boss.j.state.battle.fieldInitiative,undefined)
for(const opening of ['player','enemy']){
 const {j,p,r,mem}=arrive(8);assert.equal(r.fieldPost,p);assert.equal(j.guardPost,p)
 assert(!j.state.battle&&!j.prompt());assert.equal(j.interact().ok,false)
 const g=j.guardPose(p,0)
 assert(!j.fieldContact({...g,x:g.x+2.2},0,0,0,true)&&!j.state.battle)
 assert(!j.fieldContact({...g,z:g.z-1.15},0,0,0,true)&&!j.state.battle)
 // A save on the armed cell re-enters exploration, not combat.
 const resumed=make(mem);const place=resumed.begin();resumed.enter(place,0)
 assert(!resumed.state.battle&&resumed.guardPost?.cell===p.cell)
 const before=resumed.state.hp,a=opening==='player'
 assert(resumed.fieldContact({...g,z:g.z+(a?1.12:.2)},0,0,0,a)?.ok)
 const s=resumed.state,b=s.battle,openingActions=b.events.filter(e=>e.type==='enemy-decision').length
 assert.equal(b.fieldInitiative,opening);assert.equal(b.turn,1);assert.equal(b.hand.length,5)
 assert.equal(b.events.filter(e=>e.type==='field-initiative').length,1)
 assert.equal(openingActions,a?0:1)
 if(a)assert.equal(s.hp,before)
 else assert(s.hp<before,'room 8 guard resolves real damage before control returns')
 assert(!resumed.fieldContact(g,0,0,0,true));G.fieldOpening(s,opening)
 assert.equal(b.events.filter(e=>e.type==='enemy-decision').length,openingActions)
 const s2=make(mem).state;assert.equal(s2.hp,s.hp);assert.equal(s2.battle.fieldInitiative,opening)
 assert.equal(s2.battle.events.filter(e=>e.type==='enemy-decision').length,openingActions)
 // Both openings permit a real turn-one card, without another enemy action first.
 const i=b.hand.findIndex((_,i)=>!G.cardReason(s,i));assert(i>=0)
 assert(resumed.dispatch({type:'play',index:i}).ok)
 assert.equal(b.events.filter(e=>e.type==='enemy-decision').length,openingActions)
}
console.log('Field patrols: geometry, contact vs active hit, wall/gap/layer, hit priority, real turn one, no replay, prologue and Boss passed.')

// Reproduce walking 03 -> 08 from the review. Moving inside one cell must
// not overwrite the entrance save until contact actually starts a battle.
function approach(opening){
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
 assert(!j.fieldContact(player,0,-.62,0,true),'a swing out of range does not start combat')
 assert.equal(mem[slot],before,'a miss never saves over the current place or the checkpoint')
 const strike=opening==='player',attackYaw=strike?0:-.23,cameraYaw=strike?-.72:0
 forwardTo(map.zones.get(8).cells[0].z+(strike?1.16:.665))
 assert.equal(j.guardPost,map.at(player.x,player.z,player.y))
 assert.deepEqual(j.place,entry)
 const contact={...player,yaw:cameraYaw}
 assert.notEqual(contact.yaw,attackYaw)
 assert(Math.abs(contact.z-entry.z)>2.5)
 return {mem,j,checkpoint,contact,player,attackYaw,cameraYaw,engage:()=>j.fieldContact(player,attackYaw,cameraYaw,strike?0:3.315,strike)}
}
function settleVictory(j){
 for(let n=0;j.state.battle&&n<60;n++)assert(j.dispatch({type:'auto'}).ok)
 assert.equal(j.receipt?.outcome,'win')
 return j.leave() // The production depart passes this directly to reset(saved).
}
for(const opening of ['player','enemy'])for(const reload of [false,true]){
 const {mem,j,checkpoint,contact,engage}=approach(opening)
 assert(engage()?.ok);assert.equal(j.state.battle.fieldInitiative,opening)
 assert.deepEqual(j.place,contact)
 assert.deepEqual(JSON.parse(mem[slot]).place,contact)
 assert.deepEqual(JSON.parse(mem[slot]).checkpoint,checkpoint)
 const run=reload?make(mem):j
 if(reload){
  assert.deepEqual(run.begin(),contact,'a mid-fight reload preserves the encounter point and camera yaw')
  assert.equal(run.state.battle.fieldInitiative,opening)
 }
 assert.deepEqual(settleVictory(run),contact)
 assert.deepEqual(JSON.parse(mem[slot]).place,contact)
 assert.deepEqual(JSON.parse(mem[slot]).checkpoint,checkpoint)
 console.log(opening,'victory'+(reload?' after reload':''),contact)
}
{
 const {mem,j,checkpoint,contact,engage}=approach('enemy')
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
  const {j,mem}=arrive(26)
  const tile=map.zones.get(26).cells.find(c=>c.cell===5),player=pos(tile),yaw=-.71
  j.enter(player,yaw)
  assert.equal(j.risk,'low');assert(!j.patrol(0,tile.zone)&&!j.guardPost)
  assert(!j.fieldContact(player,yaw,yaw,0,true))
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
  const reload=make(mem);assert.deepEqual(reload.begin(),encounter);const fight=reload.state.battle
  reload.enter(encounter,0);reload.walkRisk(encounter,0,11);assert.equal(reload.state.battle,fight)
  const lost=make({...mem});lost.begin();lost.state.hp=1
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
  later.record().events[5]={position:5,status:'pending',kind:'encounter',worldEventId:'wall_guard_26'}
  later.state.worldState.receipts.wall_guard_26={status:'pending'}
  later.save(player,yaw)
  const legacy=make(mem);legacy.begin();legacy.enter(player,yaw)
  assert(!legacy.state.battle&&!legacy.guardPost&&!legacy.state.worldState.receipts.wall_guard_26)
  assert.equal(legacy.record().events[5].kind,'quiet')
}
console.log('Roaming: bounded risk and warning, movement only, invisible ordinary guards, travel, old saves, real win/loss and reload passed.')

import {enterCity} from './check-castle.mjs'
// A map guard and the fight behind it must agree, including a mechanism
// which changes a scripted roster. Looking at it is a read, not an event.
for(const cut of [false,true]){
  const j=make(newMemory());enterCity(j)
  const m=j.area(2),post=j.patrol(2,m.zones.get(50))
  if(cut){
    const cable=m.survey.devices[0]
    assert(j.travel(2,pos(cable.trigger),0).ok)
    assert(j.interact().cut)
  }
  assert(j.travel(2,pos(post),0).ok)
  const before=JSON.stringify(j.state),saved={...j.place},rev=j.revision
  assert.equal(j.sentryId(post),'mob_2_8');assert.equal(j.sentryId(post),'mob_2_8')
  assert.equal(JSON.stringify(j.state),before);assert.equal(j.revision,rev);assert.deepEqual(j.place,saved)
  assert(j.interact().ok)
  assert.deepEqual(Array.from(j.state.battle.enemies,e=>e.monsterId),cut?['mob_2_8']:['mob_2_8','mob_2_1'])
}
// A normal encounter rolls a previous ordinary POST, not a single individual:
// the leader/escort, area scaling and reduced escort rewards all travel together.
{
  const testStore=newMemory(),j=make(testStore);enterCity(j)
  const m=j.map,hall=m.zones.get(7),p=pos(hall.cells.at(-1))
  assert(j.travel(1,p,0).ok);assert.equal(j.risk,'low')
  const original=[]
  for(const z of m.zones.values()){
    const r=j.room(z.id,1)
    if(r.type!=='战斗'||r.defaultEvents===false||j.patrol(1,z))continue
    const before=[...m.zones.values()].filter(v=>v.id<z.id&&['战斗','精英'].includes(v.type)).length
    const fieldCell=G.exploration.endCell(G.exploration.layout(r))
    original.push(G.court.encounter(j.state,{zone:1,node:r.id,type:'战斗',fieldCell,encounterIndex:r.encounterIndex??before}).monsters)
  }
  assert.equal(original.length,30)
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
console.log('Roaming restores regional solo/pair rosters; Chapel 50 map identity matches both cable states.')
