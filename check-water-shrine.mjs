// Accept the actual campaign flow, saved receipt, collision and map pin together.
import assert from 'node:assert/strict'
import {buildMap} from './dist/area.js'
import {workshopScenes} from './dist/workshop-story-scenes.js'
import {outerChestSpot} from './dist/outer-chests.js'

export function checkWaterShrine({createJourney,saveSlot,world,data,mode,emit=()=>{}}){
 const slot=saveSlot(mode)
 const db=new Map(),store={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
 const boot=former=>createJourney(world,buildMap({...data,formerShrine:former}),store,704,mode,undefined,undefined,
   p=>buildMap({...data,workshopPhase:p,formerShrine:former}))
 let j,p
 const tile=(id,n=1)=>j.map.zones.get(id).cells.find(t=>t.cell===n)
 const feet=t=>({x:t.x,y:j.map.floor(t.x,t.z,false,t.h),z:t.z})
 const go=(t,required=true)=>{
   for(let i=0;i<520;i++){
     const dx=t.x-p.x,dz=t.z-p.z,l=Math.hypot(dx,dz)
     if(l<.025){j.enter(p,0);return true}
     const f=Math.min(1,.11/l),x=p.x,z=p.z;j.map.walk(p,dx*f,dz*f,.29,j.guardBoundary)
     if(Math.hypot(p.x-x,p.z-z)<.000001)break
     j.enter(p,0)
   }
   assert(!required,'blocked path to '+JSON.stringify([t.id,t.cell,t.x,t.z]));return false
 }
 const place=t=>{p=feet(t);j.enter(p,0)}
 const save=()=>{assert(j.save(p,0));return JSON.parse(db.get(slot))}
 const grants=()=>[j.state.gold,j.state.potions,j.state.materials,j.state.items.length]
 const oldFormat=s=>{s=structuredClone(s);delete s.shrineRevision;return s}
 function fresh(former){
   db.clear();j=boot(former);p=j.begin({newGame:true})
   assert.equal(j.map.workshopPhase,0)
   assert.deepEqual(tile(776,2).zone.caches.map(t=>t.cell),[2])
   assert.equal(j.map.at(-38,-433.2,0),tile(776,2))
   assert(!j.map.curtain.ruins?.shrineFall)
   j.state.worldState.flags.field_post_juzo_departed=true;j.state.roomExploration.wallDoors={breach:true,barracks:true}
   j.map.curtain.breach.open=j.map.curtain.winch.open=true
   place(tile(773));emit('intact-switch',save())
   // Enter from the already-open wall, as in the workshop story admission test.
   place(tile(38));go(tile(754));assert.equal(j.workshopPending,'royal-fall')
   const id='royal-fall',rows=workshopScenes[id]
   for(const [i,row] of rows.entries()){
     if(row[3]==='royal-tremor')assert(j.workshopImpact(id,p,0))
     if(row[3])assert(j.workshopCueDone(id,i))
     if(i+1<rows.length)assert(j.workshopPage(id,i,i+1))
   }
   assert(j.workshopContinue(id,p,0));j.enter(p,0)
   assert.equal(j.map.workshopPhase,1)
   place(tile(763));assert.equal(tile(763),j.map.curtain.ruins.forge.ladder.low)
 }
 const receipt=()=>j.state.roomExploration.rooms['0:776']
 function restore(s){
   db.clear();db.set(slot,JSON.stringify(s));j=boot(false);assert(j.saved&&!j.incompatible,'old shrine save refused')
   p=j.begin();j.enter(p,0);return {...p}
 }
 fresh(true);go(tile(765,1));go(tile(765,3));go(tile(773,1));assert.equal(j.prompt(),'扳动机关')
 const switchApproach=oldFormat(save());emit('switch',switchApproach)
 // A genuine shoulder position immediately inside the former threshold
 // becomes invalid even though the rest of the curb (including the crank) stays.
 go({x:tile(773,1).x,z:-429.23});assert.equal(j.current().id,773)
 const shoulder=oldFormat(save());emit('old-mouth',shoulder)
 go(tile(776,1));go(tile(776,2));assert.equal(j.prompt(),'开启宝箱')
 const prior=oldFormat(save()),oldFoot={...p},original=grants()
 emit('old-unopened',prior)
 assert(j.interact().ok);const expected=grants();assert(expected[0]>original[0]);assert(j.state.cleared['0:776'])
 const paid=oldFormat(save());emit('old-claimed',paid)
 fresh(false);const m=j.map
 assert.equal(m.at(oldFoot.x,oldFoot.z,oldFoot.y),undefined)
 assert.equal(m.at(-45.6,-433.2,0),undefined)
 assert.deepEqual(tile(776,2).zone.caches.map(t=>[t.id,t.cell]),[[776,2]])
 assert.deepEqual(tile(776,2).zone.cells.map(t=>[t.cell,t.u,t.v]),[[1,57,39],[2,58,39]])
 assert.equal(j.room(776,0).endCell,2)
 assert(outerChestSpot(m,tile(776,2)),'the actual lid, feet and approach now fit')
 go(tile(765,1));go(tile(765,3));go(tile(773,1));assert.equal(j.prompt(),'扳动机关')
 const before=grants();emit('new-switch',save())
 for(const [cell,x] of [[1,-45.6],[2,-38]]){
   place(tile(773,cell))
   assert(!go({x,z:-433.2},false));const at=m.at(p.x,p.z,p.y);assert.equal(at.id,773)
   j.enter(p,0);assert.notEqual(j.prompt(),'开启宝箱')
 }
 assert.deepEqual(grants(),before);assert(!j.state.cleared['0:776'])
 // Same ledge height, including irregular points away from the centre:
 // no valid nearby save may be invalidated by the new side opening.
 const old=buildMap({...data,workshopPhase:1,formerShrine:true})
 for(const t of old.zones.get(773).cells)for(let i=0;i<16;i++)for(let k=0;k<16;k++){
   const x=t.x+(i-7.5)*.46,z=t.z+(k-7.5)*.46,y=old.floor(x,z,false,t.h)
   if(!old.clear(x,z,.29,0,y))continue
   assert(Math.abs(m.floor(x,z,false,t.h)-y)<.001)
   if(t.v!==40||Math.abs(z+429.4)>=1)assert(m.clear(x,z,.29,0,y),'unrelated standing spot lost beside the crank')
 }
 place(tile(763));go(tile(765,1));go(tile(765,3));go(tile(773,1));go(tile(776,1));go(tile(776,2));assert.equal(j.prompt(),'开启宝箱')
 emit('new-chest',save())
 const beforeLoot=grants();assert(j.interact().ok);const gained=grants().map((n,i)=>n-beforeLoot[i])
 assert.deepEqual(gained,expected.map((n,i)=>n-original[i]))
 assert(receipt().rewardClaimed&&j.state.cleared['0:776']);assert.notEqual(j.prompt(),'开启宝箱')
 restore(prior);assert(Math.hypot(p.x-oldFoot.x,p.z-oldFoot.z)>10);assert.equal(j.current().id,776);assert.equal(j.record().position,2)
 assert.equal(j.map.at(p.x,p.z,p.y),tile(776,2));assert.deepEqual(grants(),original);assert.equal(j.prompt(),'开启宝箱')
 assert(j.interact().ok);assert.deepEqual(grants(),expected)
 restore(paid);assert.deepEqual(grants(),expected);assert(receipt().rewardClaimed);assert.notEqual(j.prompt(),'开启宝箱')
 restore(switchApproach);assert(Math.hypot(p.x-switchApproach.place.x,p.z-switchApproach.place.z)<.001);assert.equal(j.prompt(),'扳动机关')
 assert(j.interact().ok);assert(j.map.curtain.ruins.forge.open,'the real switch still drives the ore cart')
 restore(shoulder);assert.equal(j.current().id,773);assert.equal(j.record().position,1)
 assert(Math.hypot(p.x-shoulder.place.x,p.z-shoulder.place.z)>1);assert.equal(j.prompt(),'扳动机关')
 // The last global floor arrangement also keeps the exact two old bays absent.
 const late=buildMap({...data,workshopPhase:7})
 assert(late.curtain.ruins.shrineFall&&late.zones.get(776).cells.length===2)
 for(const x of [-45.6,-38])assert.equal(late.at(x,-433.2,0),undefined)
 const corrupt=structuredClone(prior);corrupt.place.y+=.75
 db.clear();db.set(slot,JSON.stringify(corrupt));j=boot(false);assert(!j.saved,'corrupt old height silently healed')
 console.log(mode+': shrine collapse / immutable 776:2 reward / 2 blocked approaches / legacy paid and unpaid / intact and switch PASS')
}
