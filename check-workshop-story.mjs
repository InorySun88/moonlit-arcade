import './check-workshop-fitting-handoff.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {buildMap,span} from './dist/area.js'
import {minimap,floorAt} from './dist/atlas.js'
import {mainRoad} from './dist/avenue-map.js'
import {wallDirections,wallGuide,wallTarget,wallAim} from './dist/outer-wall-plan.js'
import {drive} from './check-workshop-ruins.mjs'
import {clearChartCart} from './check-wall.mjs'
import {sightForge} from './test-royal-forge.mjs'
import {fujinoAdvice} from './dist/awakening.js'
import {storyCourtPoints} from './dist/workshop-story-route.js'
import {workshopScenes,workshopBeforeCue} from './dist/workshop-story-scenes.js'
import {workshopBeastLocked,readWorkshopStory,plazaMeet,nearPlazaMeet} from './dist/workshop-story-state.js'
import {dodge} from './dist/workshop-story-terrain.js'
import {approachBank,endBankX,checkClosedBank,checkOpenTree} from './test-court-rift-bank.mjs'
import * as T from './dist/vendor/three.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {buildCastle} from './dist/castle.js'
if(!process.argv[2]){for(const mode of ['challenge','all-cards']){const res=spawnSync(process.execPath,['--expose-gc',fileURLToPath(import.meta.url),mode],{stdio:'inherit'});assert.equal(res.status,0)}process.exit(0)}
const read=n=>fs.readFileSync('./dist/'+n,'utf8')
const {createJourney,restoreCell,saveSlot}=await import('./dist/rpg.js')
const data=JSON.parse(read('area.json')),world=JSON.parse(read('rules/world-map.json')),kit=solidKit(JSON.parse(read('sculta.json')))
assert.deepEqual([...workshopBeforeCue],['royal-tremor','distant-warning','diverge','front-gate-impact'])
for(const [id,i,speaker]of [['royal-fall',0,'fujino'],['party-strike',0,'sosuke'],['party-strike',1,'fujino'],['astrology-front-strike',0,'fujino']]){
 const row=workshopScenes[id][i];assert.equal(row[0],speaker);assert(workshopBeforeCue.has(row[3]))
}
const mode=process.argv[2]||'challenge',db=new Map(),store={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
const boot=()=>createJourney(world,buildMap(data),store,321,mode,undefined,undefined,p=>buildMap({...data,workshopPhase:p}))
let j=boot(),p,phase=0
function tile(id,n=1){const t=j.map.zones.get(id).cells.find(t=>t.cell===n);assert(t);return t}
const mounts=new WeakSet()
function mountMap(m){
 if(mounts.has(m))return
 const scene=new T.Scene();m.baseBlocks=m.blocks.length;const world=buildCastle(scene,m,kit,lighting(scene,{carving:new T.Texture()}));mounts.add(m)
 if(m.workshopPhase===1){
  const r=m.curtain.storyRescue,c=new T.PerspectiveCamera(48,850/478,.12,2620)
  c.position.set(r.x,4,r.z+3.8);c.lookAt(r.x,-1,r.z);c.updateProjectionMatrix();c.updateMatrixWorld()
  world.update(c.position,0,c,0);scene.updateMatrixWorld(true)
  for(const [p,name]of [[r.bottom,'lower floor'],[r.climbBase,'lower floor'],[r.fujino,'broken tile rim']]){
   const ray=new T.Raycaster(new T.Vector3(p.x,3,p.z),new T.Vector3(0,-1,0))
   const hit=ray.intersectObjects(scene.children,true)[0]
   assert(hit?.object.geometry?.name.includes(name),'the actual visible pit cannot be covered by the former foundation')
   assert(Math.abs(hit.point.y-p.y)<.01,'render/collision pit floor mismatch')
   assert(Array.from(hit.object.geometry.attributes.position.array).every(Number.isFinite),'rescue mesh finite')
  }
 }
 scene.clear();global.gc?.()
}
const mount=()=>mountMap(j.map)
function at(x,z,y=0){return {x,y:j.map.floor(x,z,false,y),z}}
function approach(id,n=1){const t=tile(id,n);p=at(t.x,t.z,t.h);assert(restoreCell(j.map,p),id+':'+n+' fixture cell must truly support feet');return j.enter(p,0)}
function walkTo(x,z,{max=5000}={}){
 for(let i=0;i<max;i++){const dx=x-p.x,dz=z-p.z,dist=Math.hypot(dx,dz);if(dist<.08)return true;const f=Math.min(1,.11/dist);j.map.walk(p,dx*f,dz*f,.29)}
 return false
}
function continueAt(){
 const a={...p},s=j.workshopStory
 j=boot();assert(j.saved,'saved story was rejected');assert.equal(j.workshopPending,s.pending)
 assert.equal(j.workshopStory.applied,s.applied);assert.equal(j.workshopStory.juzoArrived,s.juzoArrived)
 assert(Math.hypot(j.place.x-a.x,j.place.y-a.y,j.place.z-a.z)<.001,'story Continue moved feet')
 mount();assert(j.checkArrival(mountMap),'furnished story Continue failed')
 p=j.begin();return p
}
function pageCue(id,i){
 const cue=workshopScenes[id][i][3]
 if(cue==='royal-tremor'||cue==='show-first-impact'||cue==='front-gate-impact'){
   const next=cue==='royal-tremor'?1:cue==='show-first-impact'?5:7
   assert(j.workshopImpact(id,p,0))
   assert.equal(j.map.workshopPhase,next)
   mount()
   continueAt()
   assert(j.workshopImpact(id,p,0),'already applied cue must be idempotent')
 }else if(cue==='diverge'){
   assert(j.map.workshopPhase===5)
   assert(walkTo(...dodge.yinling),'dodge is a real supported trajectory')
   assert(j.workshopImpact(id,p,0));assert(j.map.workshopPhase===6);mount();continueAt()
 }else if(cue==='eastward-departure'){
   assert(!j.workshopJuzoArrival(at(7.6,-456),0),'must cross the true sill')
   // The actual NPC route driver is independently checked by the cinematic
   // smoke. This test exercises the true physical entrance and receipt, not
   // a simulated NPC authorization/room visit.
   const v=at(7.6,-456)
   for(let n=0;n<100;n++)j.map.walk(v,.076,0,.29)
   assert(Math.abs(v.x-15.2)<.05)
   assert(j.workshopJuzoArrival(v,0));assert(!j.workshopJuzoArrival(v,0))
   continueAt()
 }
 if(cue)assert(j.workshopCueDone(id,i))
}
function finish(id){
 assert.equal(j.workshopPending,id)
 const rows=workshopScenes[id]
 for(let i=j.workshopStory.page||0;i<rows.length;i++){
   pageCue(id,i)
   if(i<rows.length-1)assert(j.workshopPage(id,i,i+1))
 }
 assert(j.workshopContinue(id,p,0),'complete '+id)
 if(!j.workshopPending)j.enter(p,0)
}
mount();p=j.begin({newGame:true})
assert.equal(j.map.workshopPhase,0)
// This fixture starts after the original outside-wall/tutorial sequence;
// the project's existing full campaign route tests cover that sequence.
j.state.worldState.flags.field_post_juzo_departed=true
j.state.roomExploration.wallDoors={breach:true,barracks:true}
for(const g of [j.map.curtain.breach,j.map.curtain.winch])g.open=true
const early=tile(38);p=at(early.x,early.z);j.enter(p,0);j.save(p,0)
continueAt();j.enter(p,0)
assert.equal(j.map.workshopPhase,0)
assert(j.map.arches.some(e=>e.openHall)&&!j.map.curtain.storyHallPieces,'before damage has a true open hall')
assert(!j.map.curtain.storyRescue&&j.map.zones.get(843).cells.some(t=>t.v===41),'intact version retains the upper bays and solid ground')
const fork=tile(754);assert(walkTo(fork.x,fork.z),'actual 38→754 first fork');assert.equal(j.enter(p,0).workshop,'royal-fall');finish('royal-fall')
const hall=j.map.curtain.storyHallPieces
assert.equal(hall.filter(e=>e.kind==='wall').length,25);assert.equal(hall.filter(e=>e.kind==='portal').length,25)
for(const {edge:e,kind}of hall){
 assert(e.storyHallRubble&&!e.seal)
 if(kind==='wall'){assert(e.block.top===3.25);assert(!j.map.clear(e.x,e.z,.29,0,e.base),'collapsed divider must really block feet')}
 else assert(e.storyHallJambs.every(b=>b.top===2.75),'collapsed portal jambs should not retain an invisible full-height wall')
}

// The first quake alone produces the actual rescue hole, not an overlay.
{
 const m=j.map,r=m.curtain.storyRescue
 assert.equal(r.tile.id,752);assert.equal(r.tile.cell,1)
 for(const q of [r.bottom,r.climbBase,r.fujino,r.landing,r.observer]){
  assert(Math.abs(m.floor(q.x,q.z,false,q.y)-q.y)<.01,'rescue anchor supported by actual height')
  assert(m.clear(q.x,q.z,.29,0,q.y),'rescue actor stands on true footing')
 }
 assert.equal(m.floor(r.bottom.x,r.bottom.z,false,0),-2.60)
 assert(r.rx>=1.9&&r.rz>=2&&r.depth>=2.6,'enlarged crater is real, not a camera effect')
 assert(r.brace.y< -1.35&&r.brace.y> -1.65,'real inside grip support is reachable by both characters')
 const q={...r.fujino};for(let i=0;i<30;i++)m.walk(q,0,-.09,.29)
 assert(q.y>-.24,'walking cannot fall or glide down the unsupported rescue side')
 assert(m.walls.some(e=>e.storyFacade==='lower-corner'&&e.cell.fracture))
 assert(m.walls.filter(e=>e.storyFacade).length>=7)
 assert(!m.zones.get(843).cells.some(t=>t.v===41),'outermost two crown cells are actually absent from the ruined upper deck')
 assert(m.zones.get(843).cells.filter(t=>t.v===40).every(t=>t.fracture?.nx===1),'irregular floor fracture shared by collision and rendering')
}
assert(!approach(752)?.workshop&&!j.workshopPending,'the old pit is terrain only')
assert.equal(j.workshopStory.phase,1)
assert(!Object.hasOwn(workshopScenes,'juzo-rescue'))
assert.match(fujinoAdvice((_,zh)=>zh,j)[1],/广场和重藏会合/)
assert.equal(wallTarget(j.map,j.state,tile(752)),j.map.curtain.ruins.forge.watch)
// #590's actual 773 switch must remain available with both story routes.
// Only the first alternative uses the optional gallery view.
assert(j.save(p,0));const afterQuake=db.get(saveSlot(mode))
function releaseForge(withGallery){
 const d=drive(j,p),c=j.map.curtain.ruins.forge
 assert(!c.open&&!c.release.open&&!c.seen)
 if(withGallery){d.reach(c.watch);sightForge(j);assert(c.seen)}
 d.reach(c.release.trigger);assert.equal(j.prompt(),'扳动机关')
 const r=j.interact();assert(r.ok&&c.open&&c.release.open&&r.event.text.includes('运料车'))
 assert.equal(j.state.roomExploration.wallDoors[c.key],true);assert.equal(j.state.roomExploration.wallDoors[c.release.key],true)
 assert.equal(c.seen,withGallery);assert(j.map.clear(c.x,c.z,.29,0,0))
 assert.notEqual(j.prompt(),'扳动机关');assert(j.save(p,0));continueAt()
 const ret=j.map.curtain.ruins.forge;assert(ret.open&&ret.release.open&&ret.seen===withGallery&&!ret.rolling)
 assert.equal(j.workshopStory.phase,1)
}
releaseForge(true);db.set(saveSlot(mode),afterQuake);j=boot();mount();assert(j.checkArrival(mountMap));p=j.begin();j.enter(p,0)
releaseForge(false)
// Early 773 exploration is legal. The actual south-to-north climb reaches
// 840 without declaring its guard, and the real fallen beam stops the
// ascent. No pending/won receipt, no remote fight and no fake clear flag.
let premature=drive(j,p),preMap=j.map;premature.reach(tile(840));assert.equal(premature.at().id,840)
assert(!j.guardPost&&!j.state.battle&&!j.state.worldState.receipts.wall_guard_840)
assert.equal(j.prompt(),'');assert(!j.interact().ok);j.fieldContact(p,0,100)
assert(!j.state.battle&&!j.state.worldState.receipts.wall_guard_840)
assert(!tile(840).zone.champion&&preMap.curtain.storyAscentDebris)
const ascent=preMap.curtain.storyAscentDebris.edge
premature.reach(ascent.cell);assert(!wallDirections(preMap,ascent.other).has(ascent.cell))
const v={...p};preMap.walk(v,ascent.other.x-v.x,ascent.other.z-v.z,.29,j.guardBoundary)
assert.notEqual(preMap.at(v.x,v.z,v.y),ascent.other,'visible fallen beam must actually stop early ascent')
assert(j.save(p,0));continueAt();assert.equal(j.workshopStory.phase,1)
assert(!j.state.worldState.receipts.wall_guard_840&&j.map.curtain.storyAscentDebris)
premature=drive(j,p);premature.reach(j.map.curtain.royal.doorway)
assert.equal(j.workshopStory.phase,1)
const w=j.map.curtain
p=at(w.royal.edge.x-1.8,w.royal.edge.z+1.6);j.enter(p,0);if(!j.workshopPending)j.enter(p,0)
assert.equal(j.workshopPending,'royal-exit');finish('royal-exit')
approach(85,14);j.enter(p,0)
assert(!j.workshopPending,'stepping outside does not trigger the sighting at a distance')
assert.equal(wallTarget(j.map,j.state,tile(85,14)),tile(85,plazaMeet.cell))
const beforeMeeting=db.get(saveSlot(mode))
// The unfinished forecourt is still freely explorable. Even from its far
// side, E and the common battle entry must not start a premature lord fight.
approach(26,5);j.enter(p,0)
assert.match(j.prompt(),/屋顶/);assert.match(j.bossReason(),/屋顶/)
assert(!j.interact().ok&&!j.state.battle&&!j.state.bosses['0:26']&&!j.state.relics.includes('月影钥匙'))
assert(j.save(p,0));continueAt();j.enter(p,0);assert(!j.interact().ok&&!j.state.battle)
db.set(saveSlot(mode),beforeMeeting);j=boot();mount();p=j.begin();j.enter(p,0)
// The old undamaged road can be traversed before the first shot, but doing so
// never opens the permanent oak or permits an early Moonbreaker challenge.
{
 const q=at(approachBank.x,approachBank.z)
 j.map.walk(q,-5.85,0,.29,j.guardBoundary);assert(Math.abs(q.x-endBankX)<.01)
 assert(!j.map.curtain.tree.open&&!j.state.bosses['0:26'])
}
approach(85,plazaMeet.cell);assert(!j.workshopPending)
assert(walkTo(plazaMeet.approachX,plazaMeet.approachZ));j.enter(p,0)
assert(nearPlazaMeet(j.map.at(p.x,p.z,p.y).id,p))
assert.equal(j.workshopPending,'plaza-sighting');continueAt();finish('plaza-sighting')
finish('direct-road-strike');assert.equal(j.map.workshopPhase,5)
assert.equal(j.workshopPending,'party-strike');finish('party-strike')
assert.equal(j.workshopStory.juzoArrived,true)
// Follow the SAME route and exact waypoint API used by the shipping
// arrow and minimap; no centre-to-centre walk into the crater, no teleport.
assert.equal(j.map.at(p.x,p.z,p.y).cell,34)
// Independent reviewer reproduced three reachable lateral deviations from the
// canonical path. Walk into each from its actual projection; use the shipping
// arrows through real collision, not a teleport or a re-created route.
for(const [ax,az,bx,bz] of [[-10.29,-422.9836,-9.911295,-422.657130],[-.8584,-433.3196,-.5480485,-432.927577],[2.06,-435.63,2.370351,-435.237977]]){
 const m=j.map,q=at(ax,az),target=m.curtain.storyEntrance.cell,tree=wallDirections(m,target)
 const reach=(x,z)=>{
  const d=Math.hypot(x-q.x,z-q.z),f=Math.min(1,.08/d)
  if(d>.001)m.walk(q,(x-q.x)*f,(z-q.z)*f,.29)
 }
 for(let k=0;k<12&&Math.hypot(q.x-bx,q.z-bz)>.01;k++)reach(bx,bz)
 assert(Math.hypot(q.x-bx,q.z-bz)<.026,'half-metre deviation genuinely reachable')
 let steps=0
 for(;steps<1500&&(m.at(q.x,q.z,q.y).id!==85||Math.hypot(q.x-m.curtain.storyEntrance.x,q.z-m.curtain.storyEntrance.z)>=4.05);steps++){
  const t=m.at(q.x,q.z,q.y),path=tree.get(t),points=storyCourtPoints(path,q)
  assert(points?.length,'off-centre guidance lost at '+JSON.stringify(q))
  const aim=wallAim(q,t,path.to,path);assert.deepEqual(aim,points[0]);const old={...q};reach(aim.x,aim.z)
  assert(Math.hypot(q.x-old.x,q.z-old.z)>.0001,'off-centre guidance hit stone at '+JSON.stringify(old))
 }
 assert(steps<1500,'off-centre guide must reach actual front-door vicinity')
}
let walked=0,reloaded=false,course=new Set(),way
function assertRadar(m,t,tree,points){
 const strokes=[],noop=()=>{};let lines=[]
 const surface=back=>({width:360,height:360,addEventListener:noop,getContext:()=>new Proxy({
  beginPath(){lines=[]},moveTo(){},lineTo(x,y){if(!back)lines.push([x,y])},stroke(){if(!back&&this.strokeStyle==='#ffe094')strokes.push(...lines)}
 },{get:(o,k)=>k in o?o[k]:noop})})
 const button={firstElementChild:surface(false),lastElementChild:{},classList:{toggle:noop}}
 globalThis.document={getElementById:()=>button,createElement:()=>surface(true)}
 try{const radar=minimap(j);radar(m,p,t.id,floorAt(m,t,p.x,p.z,p.y),p,Math.PI,0,tree,m.curtain.revision)}finally{delete globalThis.document}
 const scale=16/span*240/128,expected=[]
 for(const q of points){const dx=(q.x-p.x)*scale,dz=(q.z-p.z)*scale;expected.push([dx,dz]);if(Math.hypot(dx,dz)>90)break}
 assert.deepEqual(strokes,expected,'actual minimap must draw the same remaining bent path, not grid centres')
}
let radarAfterSave=false,steppedOntoBank=false
for(let k=0;k<1000&&!j.workshopPending;k++){
 const m=j.map,t=m.at(p.x,p.z,p.y),target=wallTarget(m,j.state,t)
 assert.equal(target.cell,56,'must guide to real outer entrance')
 if(!way||way.storyMap!==m){way=wallDirections(m,target);way.storyMap=m;assert.equal(m.routeTarget(),target);assert.deepEqual([...mainRoad(m)],[85])}
 if(t.cell===54&&!steppedOntoBank){
   steppedOntoBank=true
   const centreline={...p},doors=structuredClone(j.state.roomExploration.wallDoors)
   assert(walkTo(approachBank.x,approachBank.z));j.enter(p,0)
   checkClosedBank(m,j.guardBoundary)
   assert(walkTo(endBankX,approachBank.z));j.enter(p,0)
   assert.equal(m.at(p.x,p.z,p.y).cell,51)
   // A manually steered step onto the rock is a legal save, not blanket
   // permission to warp to the centre of the tree tile or the opposite shore.
   assert(restoreCell(m,p));assert(!restoreCell(m,{x:0,y:0,z:-448.4}))
   assert.match(j.travelReason(0,{x:0,y:0,z:-440.8}),/放倒老树/)
   assert(j.save(p,0));continueAt()
   assert.equal(j.map.at(p.x,p.z,p.y).cell,51)
   assert.equal(j.workshopStory.phase,6);assert(!j.workshopPending&&!j.state.battle)
   assert.deepEqual({...j.state.roomExploration.wallDoors},doors)
   const pass=wallDirections(j.map,j.map.curtain.storyEntrance.cell).get(j.map.at(p.x,p.z,p.y))
   assert(storyCourtPoints(pass,p)?.length,'standing on the stone must retain physical minimap guidance')
   assert(walkTo(approachBank.x,approachBank.z));j.enter(p,0)
   assert(walkTo(centreline.x,centreline.z));j.enter(p,0)
   continue
 }
 const path=way.get(t),points=storyCourtPoints(path,p)
 assert(points?.length,'guide cannot drop from the real supported path '+t.cell)
 const aim=wallAim(p,t,path.to,path);assert.deepEqual(aim,points[0])
 if(k===0||reloaded&&!radarAfterSave){assertRadar(m,t,way,points);if(reloaded)radarAfterSave=true}
 const dx=aim.x-p.x,dz=aim.z-p.z,len=Math.hypot(dx,dz),f=Math.min(1,.11/len),old={...p}
 m.walk(p,dx*f,dz*f,.29,j.guardBoundary)
 const step=Math.hypot(p.x-old.x,p.z-old.z);assert(step>.0001,'actual guidance walk blocked at '+JSON.stringify(old)+' toward '+JSON.stringify(aim))
 walked+=step;course.add(t.cell)
 j.enter(p,0);j.fieldContact(p,0,k*.05)
 if(!reloaded&&walked>19&&!j.workshopPending){
  assert(j.save(p,0));continueAt();assert.equal(j.workshopStory.phase,6);assert(j.workshopStory.juzoArrived);reloaded=true
 }
}
assert(steppedOntoBank&&reloaded&&radarAfterSave&&walked>38&&walked<55,'curved guided route must be physically meaningful '+walked)
assert(course.size>=6,'the displayed route must bend around real cells')
assert.equal(j.workshopPending,'astrology-front-strike');console.log(mode,'real arrow + minimap path from 85:34 to 85:56:',walked.toFixed(3),'m via',Array.from(course).join('→'),', Continue passed')
finish('astrology-front-strike')
assert.equal(j.map.workshopPhase,7)
assert.equal(j.workshopStory.phase,7);assert(!j.map.curtain.storyAscentDebris);assert(tile(840).zone.champion)
assert(!wallDirections(j.map,tile(92)).has(j.map.curtain.storyEntrance.cell))
assert(!j.map.curtain.clock.open&&!j.state.roomExploration.wallDoors['92-26'])
assert.equal(j.map.curtain.clock.trigger.cell,3);assert.equal(j.map.curtain.clock.back.cell,7)
assert.equal(j.map.curtain.clock.name,'占星工坊中庭侧门');assert.equal(tile(92).zone.name,'占星工坊门厅')
assert.match(wallGuide(j.map.curtain,92,true,false),/中庭侧门/)
assert.doesNotMatch(wallGuide(j.map.curtain,92,true,false),/正门/)
continueAt();assert(!j.map.curtain.clock.open&&j.map.curtain.storyEntrance.storyRubble)

approach(840);if(!j.workshopPending)j.enter(p,0)
assert.equal(j.workshopPending,'wall-guard-before');finish('wall-guard-before')
assert.equal(j.workshopStory.phase,8)
j.enter(p,0)
assert.equal(j.guardPost?.id,840,'original fixed guard must arm after dialogue')
const g=j.guardPose(j.guardPost);p=at(g.x,g.z,tile(840).h);j.enter(p,0)
j.fieldContact(p,0,12);j.fieldContact(p,0,15)
assert.equal(j.state.battle?.worldEventId,'wall_guard_840','the original real fixed encounter')
assert.equal(j.state.battle.enemies[0].monsterId,'court_gear')
// Balance belongs to the existing combat tests. Keep this authored fixture
// short while defeating the real guard through the normal battle resolver.
j.state.hp=j.state.maxhp=10000
for(const foe of j.state.battle.enemies){foe.hp=1;foe.shield=0}
for(let i=0;i<80&&j.state.battle;i++)assert(j.dispatch({type:'auto'}).ok)
assert.equal(j.receipt?.outcome,'win')
assert.equal(j.state.worldState.receipts.wall_guard_840.status,'done')
j.leave()
j.enter(p,0);j.enter(p,0)
assert.equal(j.workshopPending,'wall-guard-dialogue');finish('wall-guard-dialogue')
const look=tile(491,2),route=wallDirections(j.map,look)
assert(route.has(j.map.at(p.x,p.z,p.y)),'must be able to reach the actual upper battlement after victory')
for(let t=j.map.at(p.x,p.z,p.y);t!==look;t=j.map.at(p.x,p.z,p.y)){
 const n=route.get(t)?.to;assert(n,'stale roof path')
 assert(walkTo(n.x,n.z),t.id+'→'+n.id+' genuine rooftop movement')
 assert.equal(j.map.at(p.x,p.z,p.y),n)
 j.enter(p,0)
}
assert.equal(j.workshopStory.phase,9)
assert.equal(j.prompt(),'观察战况')
assert(!workshopBeastLocked(j.state),'the rooftop victory, not watching this optional insert, opens the battle')
const untilGuard=db.get(saveSlot(mode))
approach(26,5);j.enter(p,0);assert.equal(j.bossReason(),'');assert(j.interact().ok&&j.state.battle)
j.state.hp=j.state.maxhp=10000
for(const e of j.state.battle.enemies){e.hp=1;e.shield=0}
for(let i=0;i<120&&j.state.battle;i++)assert(j.dispatch({type:'auto'}).ok)
assert.equal(j.receipt?.outcome,'win');j.leave()
assert(j.state.bosses['0:26']);assert.equal(j.state.relics.filter(r=>r==='月影钥匙').length,1)
approach(491,2);j.enter(p,0);assert.notEqual(j.prompt(),'观察战况')
assert.notEqual(j.interact()?.workshop,'wall-duel');assert(!j.workshopStory.watch)
assert(j.save(p,0));continueAt();j.enter(p,0);assert.notEqual(j.prompt(),'观察战况')
db.set(saveSlot(mode),untilGuard);j=boot();mount();p=j.begin();j.enter(p,0)
assert.equal(j.prompt(),'观察战况')
const before=JSON.stringify({bosses:j.state.bosses,items:j.state.items,souls:j.state.souls,hp:j.state.hp,xp:j.state.xp,rng:j.state.rng})
assert.equal(j.interact()?.workshop,'wall-duel');finish('wall-duel')
assert.equal(j.workshopStory.watch,true)
assert.equal(JSON.stringify({bosses:j.state.bosses,items:j.state.items,souls:j.state.souls,hp:j.state.hp,xp:j.state.xp,rng:j.state.rng}),before)
assert.notEqual(j.interact().workshop,'wall-duel')
// The complete directed traversal from the real wall lookout, through the
// existing one-way roof drop and chart mechanism to the ORIGINAL 92:3 lock.
// The new exterior entrance remains physically closed and never earns it.
let d=drive(j,p),w2=j.map.curtain
assert.equal(wallTarget(j.map,j.state,d.at()),w2.jump.to)
d.reach(w2.jump.to);assert.equal(d.at(),w2.jump.to)
assert(!w2.clock.open&&!w2.tree.open)
clearChartCart(j,d.reach)
assert(w2.ruins.cart.open&&j.state.roomExploration.starBridgeSeen)
assert.equal(wallTarget(j.map,j.state,d.at()),w2.clock.trigger)
assert.match(fujinoAdvice((_,zh)=>zh,j)[1],/中庭的侧门/)
d.reach(w2.clock.trigger);assert.equal(d.at().cell,3);assert.equal(j.prompt(),'从内侧打开占星工坊中庭侧门')
const opened=j.interact();assert(opened.ok&&w2.clock.open);assert.match(opened.event.text,/中庭侧门/)
assert(!w2.tree.open&&w2.storyEntrance.storyRubble)
d.reach(w2.clock.back);assert.equal(d.at().id,26);assert.equal(d.at().cell,7)
assert(j.save(p,0));continueAt();w2=j.map.curtain;assert(w2.clock.open&&w2.storyEntrance.storyRubble&&!w2.tree.open)
assert.equal(j.map.at(p.x,p.z,p.y).id,26)
d=drive(j,p);d.reach(w2.tree.trigger);assert(j.interact().ok&&w2.tree.open)
checkOpenTree(j.map,j.guardBoundary)
console.log(mode,'actual first fork, no rescue, central reunion, first boss and optional sighting, normal/early 773 switch, staged impacts and Continue, Juzo arrival, original fixed guard, wall drop, optional lookout, chart cart and rear gate to 26:7 passed')

// Migration must not infer a reunion, undo a projectile, discard real loot,
// or replay the wall guard. These are actual serialized v1 cursor shapes.
for(const [old,phase,pending]of [
 [{phase:1,pending:'juzo-rescue',page:1,cueDone:1},1,undefined],
 [{phase:2},1,undefined],[{phase:2,pending:'royal-exit',page:1},1,'royal-exit'],
 [{phase:0,pending:'royal-fall',page:0,applied:true},0,'royal-fall'],
 [{phase:3,pending:'plaza-sighting',page:0,cueDone:0},3,undefined],
 [{phase:3,pending:'plaza-sighting',page:1},3,undefined],
 [{phase:4,pending:'direct-road-strike',page:0,applied:true},4,'direct-road-strike'],
 [{phase:6,juzoArrived:true},6,undefined],[{phase:8,juzoArrived:true},8,undefined],
 [{phase:9,juzoArrived:true,watch:true},9,undefined]
]){
 const s=readWorkshopStory({outerWorkshopStory:{version:1,...old}})
 assert.equal(s.version,2);assert.equal(s.phase,phase);assert.equal(s.pending,pending)
 if(old.applied)assert(s.applied);if(old.watch)assert(s.watch)
 if(old.juzoArrived)assert(s.juzoArrived)
}
assert(!workshopBeastLocked({roomExploration:{}}),'legacy no-story saves must keep their route')
assert(!workshopBeastLocked({roomExploration:{outerWorkshopStory:{phase:1}},bosses:{'0:26':true}}),'no prior earned win is clawed back')
assert.throws(()=>readWorkshopStory({outerWorkshopStory:{version:1,phase:1,pending:'juzo-rescue',page:7}}))

const {checkWorkshopLegacyBoss}=await import('./test-workshop-legacy-boss.mjs')
checkWorkshopLegacyBoss(mode,mountMap)
