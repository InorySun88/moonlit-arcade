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

// Reproduce walking 110 -> 08 from the review. Moving inside one cell must
// not overwrite the entrance save until contact actually starts a battle.
function approach(opening){
 const mem=newMemory(),j=make(mem)
 const checkpoint={...j.begin()},walkYaw=.41
 const player=pos(map.zones.get(110).cells.find(c=>c.x===0&&c.z< -390))
 j.enter(player,walkYaw);assert.equal(j.state.node,110)
 const forwardTo=z=>{
  while(player.z>z+.00001){
   const prev=player.z
   map.walk(player,0,-Math.min(.055,player.z-z));j.enter(player,walkYaw)
   assert(player.z<prev,'test route unexpectedly blocked')
  }
 }
 forwardTo(-399.055);assert.equal(j.state.node,8);assert(!j.state.battle&&j.guardPost)
 const entry={...j.place},before=mem[slot]
 assert(!j.fieldContact(player,0,-.62,0,true),'a swing out of range does not start combat')
 assert.equal(mem[slot],before,'a miss never saves over the current place or the checkpoint')
 const strike=opening==='player',attackYaw=strike?0:-.23,cameraYaw=strike?-.72:0
 forwardTo(strike?-401.640:-402.135)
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
