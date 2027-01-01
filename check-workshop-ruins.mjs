import {frameForge} from './dist/royal-breach.js'
import {pathToFileURL} from 'node:url'
import {clearChartCart} from './check-wall.mjs'
// Real game traversal, both modes. Can be run standalone. The old fixture is earned by
// walking, fighting and speaking to Juzo; do not fabricate a "post-wall" save or unlock bit.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {buildMap} from './dist/area.js'
import {checkLensReturn} from './test-lens-return.mjs'
import {checkDiningReturn} from './test-dining-return.mjs'
import {sightForge} from './test-royal-forge.mjs'
import {wallDirections,wallTarget} from './dist/outer-wall-plan.js'
import {mainRoad} from './dist/avenue-map.js'
import {loadTestRules} from './load-test-rules.mjs'
import {fallProx,fallPose,worldPoint} from './dist/workshop-ruins-paths.js'
import * as T from './dist/vendor/three.js'
import {buildCastle} from './dist/castle.js'
import {solidKit,V} from './dist/geometry.js'
import {courtHop} from './dist/court-impact.js'
import {stairAscent,onStair} from './dist/stair-ascent.js'
import {lighting} from './dist/light.js'
import {votiveAt} from './dist/votive.js'
import {leapRide} from './dist/leap.js'
// The risk suite imports drive; only the direct route suite owns the geometry regression.
const direct=process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href
if(direct)await import('./check-workshop-ruins-geometry.mjs')
const read=n=>fs.readFileSync(new URL('./dist/'+n,import.meta.url),'utf8')
loadTestRules(read)
const{createJourney,saveSlot,restoreCell}=await import('./dist/rpg.js')
const data=JSON.parse(read('area.json')),world=JSON.parse(read('rules/world-map.json'))
const pos=t=>({x:t.x,y:t.h,z:t.z}),code=t=>t.id+':'+t.cell
const kit=solidKit(JSON.parse(read('sculta.json')))
function mount(m){
 if(m.baseBlocks!=null)return
 const base=m.blocks.length,scene=new T.Scene()
 buildCastle(scene,m,kit,lighting(scene,{}))
 // As in game.mount, the checkpoint and live poses use the same furnished map.
 m.baseBlocks=base
 scene.clear()
}
export function lensReturnFixture(mode,raw,m=buildMap(data)){
 const key=saveSlot(mode),memory=new Map([[key,raw]])
 const store={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
 const j=createJourney(world,m,store,221,mode)
 mount(m);assert(j.saved&&j.checkArrival(mount))
 const p=j.begin(),d=drive(j,p);return {m,j,p,d,bytes:()=>memory.get(key)}
}
const plain=m=>id=>m.zones.get(id).cells[0]
const dirs=(m,a,b)=>wallDirections(m,b).get(a)?.steps
export function drive(j,p,sample){
 const m=j.map;let time=0,walked=0,exposure=0,roaming=0;const encounters=[]
 const at=()=>m.at(p.x,p.z,p.y)
 function settle(){
   if(!j.state.battle)j.fieldContact(p,0,time)
   if(j.state.battle){
     encounters.push(j.state.battle.worldEventId||j.state.battle.scenario||j.state.node)
     for(let n=0;j.state.battle&&n<180;n++)assert(j.dispatch({type:'auto'}).ok)
     assert.equal(j.receipt?.outcome,'win','actual battle '+j.state.node);j.leave();j.enter(p,0)
   }
 }
 function move(x,z){
   for(let k=0;k<260;k++){
     const dx=x-p.x,dz=z-p.z,len=Math.hypot(dx,dz);if(len<.012)return
     const old={...p},f=Math.min(1,.115/len);m.walk(p,dx*f,dz*f,.29,j.guardBoundary);j.enter(p,0)
     if(!j.state.battle){
       const log=j.state.roomExploration,dist=log.fieldRisk?.distance||0,target=log.fieldRisk?.target||0
       j.walkRisk(p,0,Math.hypot(p.x-old.x,p.z-old.z))
       exposure+=Math.max(0,(j.state.battle?target:log.fieldRisk?.distance||0)-dist)
       if(j.state.battle)roaming++
     }
     walked+=Math.hypot(p.x-old.x,p.z-old.z,p.y-old.y);settle();sample?.(j,p);time+=.05
     assert(k<259,'blocked '+code(at())+' @ '+[p.x,p.y,p.z]+' towards '+[x,z]+'; '+j.prompt())
   }
 }
 const close=(a,b)=>Math.abs(a-b)<.01
 function traverseCourt(from,to){
   const {tree,royal,outer}=m.curtain
   const entry=[tree.back,royal.back,outer.trigger]
   const a=entry.indexOf(from),b=entry.indexOf(to)
   if(!m.curtain.ruins||a<0||b<0||a===b)return false
   const ridge=[[0,-433.2],[-5.9,-432],[-6.15,-429],[-9.5,-425],[-9.5,-422.52],null,[-9.5,-421.08],[-9.5,-419.67],null,[-9.5,-418.23],
     [-9.5,-417],[-6.5,-413],[-10,-409],[-16.4,-411],[-21,-407],[-19,-401],[-23,-395.2]]
   const street=[[-23,-395.2],[-19,-393],[-17,-390],[-14,-391.4],[-13.07,-391.4],null,[-11.63,-391.4],
     [-10.22,-391.4],null,[-8.78,-391.4],[-8,-391.4],[-4.6,-387.7],[0,-385],[0,-380]]
   const path=[...Math.min(a,b)===0?ridge:[],...Math.max(a,b)===2?street:[]]
   if(a>b)path.reverse()
   for(const [i,q] of path.entries()){
     if(q){move(...q);continue}
     const [x,z]=path[i+1],input={x:x-p.x,z:z-p.z}
     const hop=courtHop(m,p,input,j.guardBoundary)
     assert(hop,'missing court jump '+[p.x,p.z])
     const y=p.y
     assert(!courtHop(m,p,input,()=>true),'blocked jump')
     const probe={...p}
     m.walk(probe,input.x,input.z,.29,j.guardBoundary)
     assert(Math.hypot(probe.x-x,probe.z-z)>.5,'walked through a broken slab')
     let top=y
     for(let f=0;f<40;f++){
       const done=hop(1/60)
       top=Math.max(top,p.y)
       assert(p.y>=m.floor(p.x,p.z,false,p.y)-.001,'clipped slab')
       if(done)break
     }
     assert(top>Math.max(y,p.y)+.25&&Math.abs(y-p.y)>.45)
     assert(Math.abs(p.y-m.floor(p.x,p.z,false,p.y))<.001)
     walked+=hop.courtMetres
     j.enter(p,0);j.walkRisk(p,0,hop.courtMetres);settle()
   }
   move(to.x,to.z)
   return true
 }
 function reach(goal){
   const from=at(),way=wallDirections(m,goal);assert(way.has(from),'no path '+code(from)+'→'+code(goal))
   for(let t=at();t!==goal;t=at()){
     const next=way.get(t)?.to;assert(next,'stale guide '+code(t))
     if(t.id===85&&next.id===85){
       let end=next
       while(end!==goal&&way.get(end)?.to.id===85)end=way.get(end).to
       if(traverseCourt(t,end))continue
     }
     const f=t.ruinFlights?.find(p=>next===p.low||next===p.high)
     if(f){
       const arr=t===f.low?f.path:f.path.slice().reverse(),A=arr[0],E=arr.at(-1)
       let q=worldPoint(f,-3.11,A[1]*.23);move(q.x,q.z)
       for(const [x,z,h]of arr){q=worldPoint(f,x,z,h);move(q.x,q.z);assert(Math.abs(p.y-h)<.22,'physical stair height on '+t.id)}
       q=worldPoint(f,-3.11,E[1]*.23);move(q.x,q.z);move(next.x,next.z)
     }else if(t.drop===next){
       const drop=t.ruinDrop
       if(drop){const q=fallPose(drop,0);move(q.x,q.z);assert(fallProx(drop,p.x,p.z))}
       const res=j.interact();assert.equal(res.drop,next,'actual drop interaction '+j.prompt())
       if(drop){let last={...p};for(let k=1;k<=90;k++){const q=fallPose(drop,k/90);walked+=Math.hypot(q.x-last.x,q.z-last.z,q.y-last.y);last=q}Object.assign(p,last)}
       else Object.assign(p,pos(next))
       j.enter(p,0);settle();move(next.x,next.z)
     }else if(t.h!==next.h&&close(t.x,next.x)&&close(t.z,next.z)){
       const l=m.curtain.ruins.lifts.find(l=>l.open&&[l.high,l.low].includes(t)&&[l.high,l.low].includes(next));assert(l)
       const res=j.interact();assert.equal(res.ladder,next,'only the earned ladder links these stacked cells')
       Object.assign(p,pos(next));j.enter(p,0);settle()
     }else if(t.returnShutter?.open&&(t.returnShutter.trigger===t?t.returnShutter.back:t.returnShutter.trigger)===next){
       const g=t.returnShutter,{x,z}=g.edge
       if(g.oneWay){assert.equal(t,g.trigger);move(x,z+1.24);move(x,z-1.24)}
       else if(g.edge.nx){move(t.x,z);move(next.x,z)}
       else{move(x,t.z);move(x,next.z)}
       move(next.x,next.z)
     }else move(next.x,next.z)
     assert.equal(at(),next,'unexpected physical endpoint')
   }
 }
 j.enter(p,0);settle();return {at,reach,move,encounters,get walked(){return walked},metrics(){return [walked,exposure,roaming]}}
}
// Walk from the earned roof arrival into a lost rest room on the complete
// plan. Both saved positions must retreat to actual prior visits.
function checkCollapsedRest(mode,roof){
 const key=saveSlot(mode),db=new Map([[key,roof]])
 const store={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}
 const load=ruinedWorkshops=>createJourney(world,buildMap({...data,ruinedWorkshops}),store,221,mode)
 const old=load(false),p=old.begin()
 drive(old,p).reach(plain(old.map)(983))
 assert(old.interact().rest)
 const bytes=db.get(key),before=JSON.parse(bytes)
 assert.equal(before.state.node,983);assert.equal(before.state.checkpoint.node,983)
 const next=load(true)
 assert(next.saved&&next.checkArrival(mount))
 assert.equal(db.get(key),bytes)
 const pos=next.begin(),after=JSON.parse(db.get(key))
 for(const [a,b] of [[before.state,after.state],[before.state.checkpoint,after.state.checkpoint]]){
   assert(a.visited['0:'+b.node]&&next.map.zones.has(b.node))
   assert.deepEqual(b.visited,a.visited)
   assert.deepEqual(b.roomExploration.wallDoors,a.roomExploration.wallDoors)
   assert.deepEqual(b.worldState.receipts,a.worldState.receipts)
 }
 assert.deepEqual(load(true).begin(),pos)
 for(const invalid of [{...before,observatoryRevision:1},{...before,place:{...before.place,y:0}}]){
   const bad=JSON.stringify(invalid);db.set(key,bad)
   assert(!load(true).saved);assert.equal(db.get(key),bad)
 }
}
// Walk to a room on the former floor plan and save there. A supported
// old pose can move to a visited room. A missing slab must stay rejected.
function previousRoom(mode,bytes){
 const key=saveSlot(mode),memory=new Map([[key,bytes]])
 const store={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
 const old=createJourney(world,buildMap({...data,ruinedWorkshops:false}),store,221,mode)
 const p=old.begin(),d=drive(old,p)
 d.reach(plain(old.map)(766))
 assert(old.save(p,0))
 const raw=JSON.parse(memory.get(key))
 delete raw.forgeRevision
 const resume=data0=>{
   const source=JSON.stringify(data0)
   return createJourney(world,buildMap(data),{getItem:k=>k===key?source:null,setItem:()=>assert.fail('unexpected migration write')},221,mode)
 }
 const next=resume(raw)
 assert(next.saved&&next.checkArrival(mount))
 assert(raw.state.visited['0:'+next.state.node]&&next.state.node!==766)
 assert.equal(next.state.checkpoint.node,raw.state.checkpoint.node)
 assert.equal(JSON.stringify(next.state.worldState.receipts),JSON.stringify(raw.state.worldState.receipts))
 assert(!next.map.curtain.ruins.forge.open)
 assert(!resume({...raw,forgeRevision:1}).saved)
 raw.place.y+=8.96
 assert(!resume(raw).saved)
}
// A legitimately earned gallery save reaches a real non-safe stair (not
// the army-camp flight whose rooms already disable roaming). Put only the
// existing RNG-distance target a millimetre away; test both modes/directions.
function verifyStairRisk(mode,bytes){
 const key=saveSlot(mode)
 for(const kind of ['up','down','flat']){
   const db=new Map([[key,bytes]]),store={getItem:n=>db.get(n)??null,setItem:(n,v)=>db.set(n,v)}
   const load=()=>createJourney(world,buildMap(data),store,221,mode),j=load();mount(j.map);assert(j.saved&&j.checkArrival(mount))
   const m=j.map,p=j.begin(),d=drive(j,p),s=m.steps.find(s=>Math.abs(s.x+98.8)<1e-6&&Math.abs(s.z+426.12)<1e-6)
   assert(s,'wing stair 805:3 to 87:1')
   const f=kind==='up'?.12:kind==='down'?.84:1.12,q=V(s.x-(1-f)*s.length*s.dx,s.base+Math.min(1,f)*(s.h-s.base),s.z-(1-f)*s.length*s.dz)
   d.reach(m.at(q.x,q.z,q.y));d.move(q.x,q.z)
   const point=V(p.x,p.y,p.z),yaw=Math.atan2(s.dx,-s.dz)+(kind==='down'?Math.PI:0),log=j.state.roomExploration
   assert(j.risk!=='safe'&&log.fieldRisk,'test requires a random-encounter-eligible location')
   const saved=log.fieldRisk; saved.distance=saved.target-.001; const risk=JSON.stringify(saved),rng=j.state.rng,c=stairAscent()
   let protectedFrames=0,protectedMetres=0,roaming=false
   for(let i=0;i<900&&!roaming;i++){
     const before=point.clone(),was=onStair(m,point)||c.active,up=kind!=='down'
     let travelled
     if(c.active){const v=c.advance(1/60,m,point,j.guardBoundary);travelled=v.metres}
     else{
       const dir=up?1:-1;m.walk(point,dir*s.dx*1.69/60,dir*s.dz*1.69/60,.29,j.guardBoundary)
       travelled=Math.hypot(point.x-before.x,point.z-before.z)
       if(up)c.begin(m,point,before,V(s.dx,0,s.dz))
     }
     const protectedStep=was||onStair(m,point)||c.active
     j.enter(point,yaw);if(!j.state.battle)j.walkRisk(point,yaw,protectedStep?0:travelled)
     j.fieldContact(point,yaw,(i+1)/60)
     if(protectedStep){
       assert(!j.state.battle&&JSON.stringify(log.fieldRisk)===risk&&j.state.rng===rng,'stair rolled, charged or reset roaming risk')
       protectedFrames++;protectedMetres+=travelled
       if(i===25){assert(j.save(point,yaw));const resumed=load();assert(resumed.saved&&resumed.checkArrival(mount));const at=resumed.begin();assert(Math.hypot(at.x-point.x,at.y-point.y,at.z-point.z)<.002);assert.equal(JSON.stringify(resumed.state.roomExploration.fieldRisk),risk)}
     }else if(j.state.battle){roaming=!!j.state.battle.encounterContext?.roaming;assert(roaming,'flat continuation must open ordinary roaming')}
   }
   assert(roaming,'normal ground stopped accruing its retained near-threshold risk')
   if(kind==='flat')assert.equal(protectedFrames,0,'ordinary same-room floor misclassified')
   else assert(protectedFrames>90&&protectedMetres>4.5,'did not traverse a real risky staircase')
 }
 console.log(mode,'real risky staircase up/down: original risk and RNG retained; ordinary floor resumes roaming')
}
// A real earned save at a supported centre can predate the new excavation.
// Test its old pose in the cut independently of the current run/slot.
function checkCacheDeletion(mode,raw,lip){
 const key=saveSlot(mode),other=saveSlot(mode==='challenge'?'all-cards':'challenge')
 const old=JSON.parse(raw)
 const [x,z]=lip.id===865?[-108.16,-431.275]:[89.275,-442.56]
 old.place={...old.place,x,z,y:lip.h}
 // All samples have the same earned gate state. Reuse only the furnished
 // prior collision map within this fixture, not in the game's title flow.
 let before,priorChecks=0
 const checkPrior=(prior,p,id)=>{
   priorChecks++
   if(!before){mount(prior);before=prior}
   return restoreCell(before,p)?.id===id
 }
 assert(old.state.node===lip.id)
 const bytes=JSON.stringify(old),kept={[key+'.backup']:raw,[other]:'other mode',[other+'.backup']:'other backup','eclipse.moonlit.camera.sway':'off','eclipse.moonlit.rpg.v7':'retired elsewhere'}
 function sample(kind){
   const mem=new Map(Object.entries({...kept,[key]:bytes})),removed=[]
   const store={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>{
     if(kind==='denied')throw Error('blocked')
     if(kind==='silent')return
     removed.push(k);mem.delete(k)
     if(kind==='uncertain')throw Error('verification failed')
   }}
   const j=createJourney(world,buildMap(data),store,221,mode,undefined,checkPrior)
   assert(j.cacheSaveDeletion&&j.incompatible&&!j.saved&&!j.blocked,'incompatible cut pose must require deletion')
   j.begin({newGame:true});j.save();assert(!j.active&&mem.get(key)===bytes&&!removed.length)
   if(kind==='changed')mem.set(key,raw)
   if(kind==='cancel')return assert.deepEqual(Object.fromEntries(mem),{...kept,[key]:bytes})
   const ok=j.deleteCacheSave()
   if(kind==='success'){
     assert(ok&&!j.cacheSaveDeletion&&!j.replacing&&j.awakening);assert.deepEqual(removed,[key]);assert.deepEqual(Object.fromEntries(mem),kept)
     j.begin({newGame:true});assert(j.active&&j.saved&&JSON.parse(mem.get(key)).state.node===0);mem.delete(key)
   }else{
     assert(!ok&&j.blocked&&j.error);j.begin({newGame:true});assert(!j.active)
     assert.equal(mem.get(key),kind==='changed'?raw:kind==='uncertain'?undefined:bytes)
     mem.delete(key)
   }
   assert.deepEqual(Object.fromEntries(mem),kept)
 }
 for(const kind of ['cancel','denied','silent','uncertain','changed','success'])sample(kind)
 assert.equal(restoreCell(before,old.place)?.id,lip.id,'old affected pose must have been genuinely playable')
 // Both outside-gap red points from R2 plus a second, deeper negative
 // inside each gap: an old post (865) or furnishing (927) already occupied it.
 const bad=lip.id===865?[[-110.09,-436.89],[-109.25,-430.18]]:[[87.51,-444.49],[88.5,-442]]
 for(const [i,[x,z]] of bad.entries()){
   const invalid=JSON.parse(raw);invalid.place={...invalid.place,x,z,y:lip.h}
   assert(!restoreCell(before,invalid.place),'pose was already blocked before the return')
   const p=invalid.place,inside=lip.ruinDrop.holes.some(([a,b,c,d])=>p.x-lip.x>a+.01&&p.x-lip.x<c-.01&&p.z-lip.z>b+.01&&p.z-lip.z<d-.01)
   assert.equal(inside,!!i)
   const original=JSON.stringify(invalid),mem=new Map([[key,original]]),oldCount=priorChecks
   const j=createJourney(world,buildMap(data),{getItem:k=>mem.get(k)??null,setItem:()=>assert.fail('invalid save changed'),removeItem:()=>assert.fail('old invalid save erased')},221,mode,undefined,checkPrior)
   if(j.saved)assert(!j.checkArrival(mount),'current pose must also be blocked')
   assert(!j.saved&&j.incompatible&&j.replacing&&!j.cacheSaveDeletion&&!j.deleteCacheSave())
   assert.equal(mem.get(key),original)
   if(!i)assert.equal(priorChecks,oldCount,'outside-gap save needs no previous geometry')
   else if(lip.id===927)assert(priorChecks>oldCount,'old furnishing must be checked, not just the new cut rectangle')
 }
 const valid=createJourney(world,buildMap(data),{getItem:k=>k===key?raw:null},221,mode)
 assert(valid.saved&&!valid.cacheSaveDeletion&&valid.checkArrival(mount))
 console.log(mode,lip.id,'incompatible active save: confirmed deletion, cancel, stale bytes, failure and unrelated save isolation passed')
}
// The one-way gate splits the tour; exercise the optional 930 branch from
// *before* the upper passage, using exactly the save earned at the star cart.
function checkClockFrame(mode,earned){
 const key=saveSlot(mode),db=new Map([[key,earned]]),store={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
 const load=()=>{const m=buildMap(data),j=createJourney(world,m,store,221,mode);mount(m)
   assert(j.saved&&j.checkArrival(mount));const p=j.begin();return {m,j,p,d:drive(j,p)}}
 const {m,j,p,d}=load(),f=m.curtain.ruins.clockFrame,hi=f.high,lo=f.low
 assert(wallDirections(m,hi).get(lo).steps>1,'not a reverse climb')
 const shelf=fallPose(f.drop,.48)
 assert.equal(m.floor(shelf.x,shelf.z,false,shelf.y),f.shelf.h,'real supported mid-flight contact')
 assert(!m.at(shelf.x,shelf.z,shelf.y)&&!restoreCell(m,shelf),'automatic transit is not a roof checkpoint')
 assert.equal(m.at(shelf.x,shelf.z,lo.h*3).id,968,'actual stacked rooftop unaltered')
 assert(!m.clear(lo.x-2.7,lo.z+2.95,.29,0,lo.h),'the rest of the sheared south slab still blocks entry')
 d.reach(hi);d.move(hi.x+.55,hi.z-6.1);assert(!j.prompt()&&!j.interact().ok&&j.unopened(hi),'no remote chest or early drop')
 d.move(hi.x,hi.z);assert.equal(j.prompt(),'开启宝箱')
 assert(j.unopened(hi)&&j.interact().ok&&!j.unopened(hi))
 const gates={...j.state.roomExploration.wallDoors},mark=d.walked,q=fallPose(f.drop,0)
 assert.equal(wallDirections(m,lo).get(hi).steps,1)
 d.move(q.x,q.z);assert(j.prompt().includes('残钟架'));assert.equal(j.interact().drop,lo)
 const camera=new T.PerspectiveCamera(48,16/9,.035,180),player=V().set(p.x,p.y,p.z)
 camera.position.copy(player).add(V().set(0,1.6,3.4));camera.lookAt(player);camera.updateMatrixWorld()
 const leap=leapRide({player,heading:Math.PI,camera,to:lo,ruin:f.drop,edge:m.curtain.jump.edge.x,map:m})
 let total=d.walked-mark,prev=player.clone(),done=false
 while(!done){done=leap(1/60);total+=player.distanceTo(prev);prev.copy(player)}
 Object.assign(p,{x:player.x,y:player.y,z:player.z});j.enter(p,0);assert.equal(d.at(),lo)
 // Continue at the foot of the frame, not just after walking back to a room centre.
 assert(j.save(p,0));const ret=load()
 assert.equal(ret.d.at().id,910);assert(Math.hypot(ret.p.x-p.x,ret.p.y-p.y,ret.p.z-p.z)<.01)
 assert(!ret.j.unopened(ret.m.zones.get(930).cells[0]))
 ret.d.move(lo.x,lo.z);total+=ret.d.walked
 assert(total>=25&&total<=32,'930:1 to 910:1 actual distance '+total)
 assert.deepEqual({...ret.j.state.roomExploration.wallDoors},gates)
 console.log(mode,'930 chest return, two physical contacts, '+total.toFixed(2)+' m, saved/restored on the old clockframe')
}
export function testMode(mode,earned,onSave=()=>{}){
 const key=saveSlot(mode),memory=new Map([[key,earned]]),store={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
 let sampled=false;
 const sample=(j,p)=>{const m=j.map,t=m.at(p.x,p.z,p.y);if(sampled||!t?.ruinFlights||Math.abs(p.y-t.h)<.65||j.state.battle)return
   assert(t.h>0||p.y>0);assert(j.save(p,0));const raw=memory.get(key),copy={getItem:n=>n===key?raw:null,setItem(){}};
   const resumed=createJourney(world,buildMap(data),copy,221,mode);assert(resumed.saved,'real on-foot mid-flight Continue rejected');const next=resumed.begin();assert(Math.hypot(p.x-next.x,p.y-next.y,p.z-next.z)<.001);
   resumed.suspend();sampled=true;console.log(mode,'real half-flight supported pose restored')
 };
 const load=()=>{const j=createJourney(world,buildMap(data),store,221,mode)
   mount(j.map);const furnished=j.map.blocks.length
   assert(j.checkArrival(mount),'actual furnished room rejects legitimate saved pose')
   assert.equal(j.map.blocks.length,furnished,'Continue appended the same scenery collisions twice')
   const p=j.begin();assert(j.saved&&!j.replacing&&!j.blocked,'not a playable legacy save');return {j,p,d:drive(j,p,sample)}}
 let {j,p,d}=load(),m=j.map,w=m.curtain
 const get=(id)=>plain(m)(id),reach=t=>d.reach(t)
 function reload(note){const tile=code(d.at()),doors={...j.state.roomExploration.wallDoors},receipts=JSON.stringify(j.state.worldState?.receipts)
   assert(j.save(p,0));onSave(note,memory.get(key));if(direct&&note==='gallery')verifyStairRisk(mode,memory.get(key));({j,p,d}=load());m=j.map;w=m.curtain
   assert.equal(code(d.at()),tile);assert.deepEqual({...j.state.roomExploration.wallDoors},doors)
   assert.equal(JSON.stringify(j.state.worldState?.receipts),receipts);assert.equal(j.state.campaignMode??'all-cards',mode)}
 for(const [n,b] of [22,92].entries()){
   const l=w.ruins.lifts[n],r=w.ruins.shafts[n],before=dirs(m,l.foot,l.trigger)
   assert(!l.open);assert(before>=10)
   assert(!j.clearedBoss(m.zones.get(n===0?840:37).bossTile),'first visit guard must be unearned');
   if(n===0){reach(get(38));reload('breach');const entry=memory.get(key);previousRoom(mode,entry)
     const cart=()=>w.ruins.forge,approach=()=>{reach(cart().trigger);d.move(cart().x+2,cart().z)}
     const expectTarget=t=>assert.equal(wallTarget(m,j.state,d.at()),t)
     const flags=()=>[!!j.state.roomExploration.wallDoors?.[w.royal.key],!!j.state.roomExploration.wallDoors?.[cart().key]]
     const atlasTo=id=>{
       const road=mainRoad(m)
       assert.equal([...road].at(-1),id)
       assert(road.has(id)&&!road.has(755),'closed atlas cannot route through the cart')
     }
     const afterOpen=()=>{
       assert(cart().open&&m.clear(cart().x,cart().z,.29,0,0),'the 751 portal must be free')
       assert.notEqual(wallTarget(m,j.state,d.at()),cart().trigger,'no second cart objective')
       assert(wallDirections(m,m.zones.get(22).cells[0]).has(cart().trigger))
       assert(mainRoad(m).has(755),'opened atlas must include the hall behind the actual cart')
     }
     const crossCart=()=>{approach();assert.notEqual(j.prompt(),'推开运料车');afterOpen();reach(cart().back)}
     function pull(){
       reach(w.royal.trigger);assert.equal(j.prompt(),'扳动机关')
       assert(!cart().open&&!m.clear(cart().x,cart().z,.29,0,0))
       const result=j.interact()
       assert(result.ok&&result.cut&&result.event.text.includes('运料车')&&w.royal.open&&cart().open&&cart().rolling)
       assert.deepEqual(flags(),[true,true])
       const persisted=JSON.parse(memory.get(key)).state.roomExploration.wallDoors
       assert.equal(persisted[w.royal.key],true);assert.equal(persisted[cart().key],true)
       assert.notEqual(j.prompt(),'扳动机关')
       assert(!j.interact().event?.text?.includes('运料车沿旧轨滑开'),'repeat E must not retrigger')
       assert.deepEqual(flags(),[true,true]);afterOpen()
     }
     // Directly find the actual downstairs release. One E moves the cart;
     // no prior gallery visit or second interaction is required.
     expectTarget(cart().watch);atlasTo(791);approach();assert.notEqual(j.prompt(),'推开运料车');assert(!j.interact().ok)
     d.move(cart().trigger.x,cart().trigger.z);pull()
     assert(!cart().seen);reload('early-switch');assert(!cart().seen&&w.royal.open&&cart().open&&!cart().rolling)
     const switched=memory.get(key);crossCart();reload('early-cart');assert(!cart().seen&&cart().open)
     // Restore both historically valid mismatched receipts from a real save
     // at the switch. No silent clue, relocking, reward, or second car movement.
     for(const releaseOnly of [true,false]){
       const old=JSON.parse(switched);const doors=old.state.roomExploration.wallDoors
       delete doors[releaseOnly?cart().key:w.royal.key]
       memory.set(key,JSON.stringify(old));({j,p,d}=load());m=j.map;w=m.curtain
       assert(!cart().seen&&cart().open&&!cart().rolling);afterOpen()
       assert.deepEqual(flags(),[releaseOnly,true])
       if(!releaseOnly){
         assert.equal(j.prompt(),'扳动机关')
         const r=j.interact();assert(r.ok&&w.royal.open&&cart().open&&!cart().rolling)
         assert(!r.event?.text?.includes('运料车'),'a parked old cart must not move again')
       }
       reload(releaseOnly?'legacy-release-only':'legacy-cart-only')
       assert(cart().open&&!cart().rolling&&!cart().seen)
     }
     memory.set(key,switched);({j,p,d}=load());m=j.map;w=m.curtain
     reach(cart().watch)
     const q=new T.PerspectiveCamera(48,16/9,.035,180),v=cart().watch
     frameForge(cart(),q,{eye:new T.Vector3(v.x,v.h+1.63,v.z),rotation:q.quaternion.clone(),fov:q.fov},1)
     assert(!j.canObserveForge(p)&&!j.observeForge(p,0,q)&&!cart().seen)
     crossCart();reload('early-cart-return');assert(!cart().seen&&cart().open)
     // Normal branch: optional truthful gallery view, real switch, automatic
     // cart roll, then walk through the freed hall.
     memory.set(key,entry);({j,p,d}=load());m=j.map;w=m.curtain
     reach(cart().watch);sightForge(j);atlasTo(773);reload('clue');assert(cart().seen&&!w.royal.open&&!cart().open);atlasTo(773)
     expectTarget(w.royal.trigger);approach();assert.notEqual(j.prompt(),'推开运料车');assert(!j.interact().ok)
     d.move(cart().trigger.x,cart().trigger.z);pull()
     reload('switch');afterOpen()
     assert(!w.outer.open&&!w.tree.open&&!w.clock.open);reach(w.outer.trigger);assert(j.interact().ok&&w.outer.open)
     crossCart();reload('cart');assert(cart().open&&cart().seen)
     console.log(mode,'real 773 switch atomically moved 751 cart; normal, early, legacy release/cart receipts, repeated E, Continue and route verified')
     reach(w.ruins.lookout);reload('vista')
   }else{assert(j.clearedBoss(m.zones.get(840).bossTile));reach(w.jump.from);assert.equal(j.interact().drop,w.jump.to);Object.assign(p,pos(w.jump.to));j.enter(p,0);reload('roof')}
   if(n===1){
     checkCollapsedRest(mode,memory.get(key))
     clearChartCart(j,t=>{
       if(t===w.ruins.cart.trigger&&j.state.roomExploration.starBridgeSeen){
         // Continue after sighting the moon, before moving the second cart.
         const raw=memory.get(key),data=JSON.parse(raw)
         assert.equal(data.forgeRevision,1);assert.equal(data.observatoryRevision,2)
         const resumed=load().j,{forge,cart}=resumed.map.curtain.ruins
         assert(forge.seen&&forge.open&&resumed.state.roomExploration.starBridgeSeen&&!cart.open)
         assert(resumed.map.clear(forge.x,forge.z,.29,0,0))
         assert(!resumed.map.clear(cart.x,cart.z,.29,0,cart.trigger.h))
       }
       reach(t)
     })
     reload('chart-cart');checkClockFrame(mode,memory.get(key))
     assert(w.ruins.cart.open&&j.state.roomExploration.starBridgeSeen&&w.ruins.forge.open&&w.ruins.forge.seen)
     assert(m.clear(w.ruins.cart.x,w.ruins.cart.z,.29,0,w.ruins.cart.trigger.h))
     reach(w.ruins.starView);reload('star-exterior');reach(w.ruins.shafts[1].cells.at(-1));reload('star');
     // Negative control uses an earned current-v8 save, changes only the live coordinates
     // into each actual hole, and proves the exact unchanged bytes cannot become Continue.
     function rejectedPose(bad){
       assert(j.save(p,0));const before=memory.get(key),data=JSON.parse(before);data.place={...data.place,...bad}
       assert(!m.clear(data.place.x,data.place.z,.29,0,data.place.y),'negative pose must be actually unsupported')
       const bytes=JSON.stringify(data),files=new Map([[key,bytes]]),badStore={getItem:n=>files.get(n)??null,setItem:()=>assert.fail('bad pose was written over')};
       const invalid=createJourney(world,buildMap(JSON.parse(read('area.json'))),badStore,221,mode);
       assert(!invalid.saved&&invalid.incompatible&&invalid.replacing,'invalid v8 stood on missing slab');invalid.begin();invalid.save();assert.equal(files.get(key),bytes)
     }
     let target=d.at();rejectedPose({x:target.x+2,z:target.z+2,y:target.h});
     const q=w.ruins.fractures.find(q=>q.t.id===973);assert(q);reach(q.t);
     const [a,c,b0,d0]=q.rect;rejectedPose({x:q.t.x+(a+b0)/2,z:q.t.z+(c+d0)/2,y:q.t.h});
     reload('damaged-deck-valid');
     // The surviving wind shutter shares 987 with the broken deck. Both
     // affordances remain distinct and the visible prompt updates on foot.
     const wind=w.seals.find(g=>g.key==='987-981'),ledge=wind.trigger.ruinDrop
     reach(wind.trigger);assert(!wind.open&&j.prompt()==='解开'+wind.name)
     const lip=fallPose(ledge,0);d.move(lip.x,lip.z);assert(j.prompt().includes('单向'))
     d.move(wind.trigger.x,wind.trigger.z);assert.equal(j.prompt(),'解开'+wind.name)
     assert(j.interact().cut&&wind.open);assert(j.state.roomExploration.wallDoors[wind.key]);
     reload('wind-shutter')
   }
   // Reload replaces the map; use affordances belonging to the new instance.
   const lift=w.ruins.lifts[n];reach(lift.foot)
   assert(!j.interact().ok,'cannot open from wrong side');assert(!lift.open)
   if(n===0)reload('gallery');else reload('bell')
   const gate=w.ruins.lifts[n],beforeM=d.walked;reach(gate.trigger);const via=d.walked-beforeM;assert(j.interact().cut&&gate.open,'from back');assert(j.state.roomExploration.wallDoors[gate.key]);assert(!w.clock.open&&!w.tree.open)
   assert.equal(dirs(m,gate.foot,gate.trigger),1);assert.equal(dirs(m,gate.trigger,gate.foot),1)
   reach(gate.foot);reach(gate.trigger);reload(n?'east-unlocked':'west-unlocked');assert(w.ruins.lifts[n].open)
   if(!n){reach(w.ruins.galleryGlimpse);reload('return-vista')}
   // A real off-spine cache remains optional and pays once after Continue. Do not
   // use a fabricated ledger or payout; the player follows the same directed route.
   const id=n?959:839,cache=m.zones.get(id).caches[0];
   reach(cache);assert(j.unopened(cache));const claimed=j.interact();assert(claimed.ok);assert(!j.unopened(cache),'reward not claimed');
   reload(n?'east-cache':'west-cache');assert(!j.unopened(m.zones.get(id).caches[0]),'reload repeated reward');
   // The moved statues must retain the real room receipt and the exact
   // furnished model position. Original centre may still be a through-aisle.
   const shrine=m.zones.get(n?910:858)
   reach(shrine.shrine);assert.equal(j.prompt(),'向圣像祈祷 · 存档')
   const prayed=j.interact();assert(prayed.ok&&prayed.rest);assert.deepEqual(prayed.prayer,votiveAt(shrine))
   assert(j.state.permanent.prayerShrines.includes('0:'+shrine.id))
   const received=j.state.materials,sites=j.state.permanent.prayerShrines.slice()
   assert(j.interact().ok);assert.equal(j.state.materials,received);assert.deepEqual(j.state.permanent.prayerShrines,sites)
   reload(n?'clock-prayer':'forge-prayer')
   assert(j.state.permanent.prayerShrines.includes('0:'+shrine.id))
   // Both optional treasure loops return to a lower hall visited on the way up.
   // Take the reward at the centre, not the drop; only the visible rim offers it.
   const cacheHall=n?927:865,oldHall=n?898:830,top=m.zones.get(cacheHall),box=top.caches[0];
   const lip=top.cells.find(t=>t.ruinDrop?.cacheReturn),landing=lip.ruinDrop.to;
   assert.equal(landing.id,oldHall);reach(box);assert(j.unopened(box));
   assert(j.interact().ok&&!j.unopened(box));assert(j.state.visited['0:'+oldHall]);
   reach(lip);assert(!j.prompt().includes('单向'),'centre must not steal normal interaction');
   assert(j.save(p,0));checkCacheDeletion(mode,memory.get(key),lip)
   assert.equal(dirs(m,lip,landing),1);assert(dirs(m,landing,lip)>1,'no reverse climb');
   const gatesBefore={...j.state.roomExploration.wallDoors},distance=d.walked;
   reach(landing);assert(d.walked-distance<17,'actual return should use the middle shelf, not the old circuit');
   assert.deepEqual({...j.state.roomExploration.wallDoors},gatesBefore,'return opened an unrelated gate');
   reload(n?'float-chest-return':'prayer-gallery-return');
   if(n&&direct)checkLensReturn(mode,memory.get(key),bytes=>lensReturnFixture(mode,bytes))
   assert.equal(d.at().id,oldHall);assert(!j.unopened(m.zones.get(cacheHall).caches[0]));
   reach(n?w.ruins.shafts[1].cells[0]:w.ruins.shafts[0].cells.at(-1));reload(n?'armillary':'hoist');
   if(n===1){
     const rest=m.zones.get(924)
     reach(rest.shrine)
     assert.deepEqual(j.interact().prayer,votiveAt(rest))
     reload('before-annealing-drop')
   }
   reach(get(b));if(n===0)assert(j.clearedBoss(m.zones.get(840).bossTile))
   else{assert(j.clearedBoss(m.zones.get(37).bossTile))
     // Detour at the guarded fork. Descend to the first press, come back
     // up on foot, then take the other branch through the workshop door.
     for(const id of [439,440,441,442,441,440,439,37]){reach(get(id));assert.equal(d.at().id,id)}
     assert(!w.clock.open&&!w.tree.open)
     reach(w.clock.trigger);assert(j.interact().ok&&w.clock.open);assert(!w.tree.open)
     const cross=(t,expected)=>{
       reach(t)
       assert.equal(code(d.at()),expected)
     }
     assert.equal(code(d.at()),'92:3')
     cross(w.clock.back,'26:7')
     cross(w.tree.trigger,'26:4')
     for(const [z,sign] of [[-463.6,1],[-433.2,-1]]){
       const feet={x:0,y:0,z}
       m.walk(feet,0,32*sign,.29,j.guardBoundary)
       assert(sign>0?feet.z<-459.8:feet.z>-437)
     }
     assert(j.interact().ok&&w.tree.open)
     cross(w.tree.back,'85:53')
     const start=d.walked
     cross(w.royal.back,'85:14')
     cross(w.royal.doorway,'750:2')
     const workshop=d.walked
     cross(w.royal.back,'85:14')
     cross(w.outer.trigger,'85:1')
     cross(w.outer.back,'5:9')
     console.log(mode,'oak → royal → outer gate (m)',(workshop-start).toFixed(2),(d.walked-workshop).toFixed(2))
     reload('camp')
     assert(w.tree.open&&w.royal.open&&w.clock.open&&w.outer.open)
     cross(w.outer.trigger,'85:1')
     cross(w.tree.back,'85:53')
     cross(w.tree.trigger,'26:4')
     cross(w.clock.back,'26:7')
     cross(w.clock.trigger,'92:3')
     cross(w.clock.back,'26:7')
     cross(w.tree.trigger,'26:4')
     cross(w.tree.back,'85:53')
     reload('fallen-oak')
     // A former flat-floor save and a new one in the same depression
     // must restore the identical cell, including its actual foot height.
     reach(m.at(-15.2,-433.2,0))
     d.move(-15.2,-428.7)
     assert(p.y<-.8)
     const standing={...p}
     reload('impact')
     const old=JSON.parse(memory.get(key))
     old.place.y=0
     memory.set(key,JSON.stringify(old))
     ;({j,p,d}=load())
     m=j.map;w=m.curtain
     assert(Math.hypot(p.x-standing.x,p.y-standing.y,p.z-standing.z)<.001)
     d.move(-7.6,-425.6);d.move(-7.15,-419.2);d.move(0,-418)
     assert(p.y<-7.5,'failed to descend into the plaza crater')
     reload('deep-impact')
     assert(Math.abs(p.y-m.floor(p.x,p.z,false,0))<.001&&p.y<-7.5)
     d.move(-7.15,-419.2);d.move(-7.6,-425.6);d.move(-15.2,-428.7)
     d.move(-15.2,-433.2);d.move(0,-433.2);reach(w.tree.back)
     cross(w.outer.back,'5:9')
     reach(get(33));assert.equal(d.at().id,33);reach(get(43));assert.equal(d.at().id,43)}
   assert(sampled,'actual mid-flight save must be exercised');console.log(mode,'loop',n+1,before,'→1; true guard receipt, reverse-side unlock and reload',r.material, 'walked over ground before shortcut',via.toFixed(1),'m including fall arc; ladder rise',Math.abs(l.high.h-l.low.h).toFixed(2),'m')
 }
}
if(direct){
 const storyCases=(await import('./test-fujino-guidance.mjs')).makeFujinoAssistCases()
 for(const c of storyCases){
   let beforeDining,fixtureMap
   testSaveNamespaces(c.mode,c.assistReady)
   testMode(c.mode,c.assistReady,(name,raw)=>{if(name==='chart-cart')beforeDining=raw})
   // Release the long chapter tour before the extra save permutations. Keep
   // fitted collision for sequential resumes; also test true cold door loads.
   checkDiningReturn(c.mode,beforeDining,(bytes,cold=false)=>{
     if(!fixtureMap||cold)fixtureMap=buildMap(data)
     return lensReturnFixture(c.mode,bytes,fixtureMap)
   })
 }
}


export function testSaveNamespaces(mode,earned,legacyBytes){
  const k=saveSlot(mode),legacy=k.replace('.v8','.v7'),preview='workshop-ruins-preview-v2:'+legacy,other=saveSlot(mode==='challenge'?'all-cards':'challenge');
  const archive=legacyBytes??JSON.stringify({...JSON.parse(earned),wallRevision:4}),db=new Map(),writes=[];
  const st={getItem:n=>db.get(n)??null,setItem(n,v){writes.push(n);db.set(n,v)},removeItem(n){writes.push(n);db.delete(n)}};
  const load=()=>createJourney(world,buildMap(data),st,115,mode);
  db.set(preview,archive);let j=load();assert(!j.incompatible&&!j.saved&&j.awakening);assert(!writes.length);
  db.set(legacy+'.backup',archive);db.set(other,'independent mode bytes');db.set('quality','1');const initial=new Map(db);
  j=load();assert(j.incompatible&&!j.replacing&&!j.blocked&&!j.saved);j.begin();j.save();assert(!j.dispatch({type:'loadCheckpoint'}).ok);assert.deepEqual(db,initial);
  j.begin({newGame:true});assert(JSON.parse(db.get(k)).wallRevision===5);for(const [n,v] of initial)assert.equal(db.get(n),v);
  assert(load().saved);j.suspend();
  db.set(k,archive);writes.length=0;j=load();assert(j.incompatible&&j.replacing&&!j.saved);j.begin();j.save();assert.deepEqual(writes,[]);assert.equal(db.get(k),archive);
  j.suspend();console.log(mode,'normal v8 vs old v7 and preview slots; no silent migration or erasure');
}
