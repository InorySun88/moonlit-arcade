// Regression for #625: real saves made by the signed pre-change engine at
// 58473d0196067fcca6347feb4b100e77628ca583, before its early boss was gated.
// Walked both opening quests, opened the real chest/gear and prayer route
// (challenge), operated the real workshop cart, walked to 26:5 and saved
// before battle, in battle, and after a normal victory. Additional won
// fixtures later walked back to the old rescue and the actual old impact.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {buildMap} from './dist/area.js'
import {waitingJuzo,retiredWorkshopStory,workshopBeastLocked,workshopGuide} from './dist/workshop-story-state.js'
import {wallTarget,wallDirections,wallAim} from './dist/outer-wall-plan.js'
import {storyCourtPoints} from './dist/workshop-story-route.js'
import {fujinoAdvice} from './dist/awakening.js'
import {drive} from './check-workshop-ruins.mjs'
import {clearChartCart} from './check-wall.mjs'
import {approachBank,endBankX} from './test-court-rift-bank.mjs'
import {readPainter} from './dist/district-painters.js'
await readPainter(1)
const {G,createJourney,saveSlot}=await import('./dist/rpg.js')

const source='58473d0196067fcca6347feb4b100e77628ca583'
const fixtures=()=>gunzipSync(readFileSync(new URL('./design/qa/workshop-early-boss-v1.ndjson.gz',import.meta.url))).toString().trimEnd().split('\n').map(JSON.parse)
const read=name=>JSON.parse(readFileSync(new URL('./dist/'+name+'.json',import.meta.url)))
const point=t=>({x:t.x,y:t.h,z:t.z})
const json=x=>JSON.stringify(x)
export function checkWorkshopLegacyBoss(mode,mountMap){
 const area=read('area'),world=read('rules/world-map'),key=saveSlot(mode),db=new Map()
 const store={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
 const saved=Object.fromEntries(fixtures().filter(f=>f.mode===mode).map(f=>{assert.equal(f.signedMain,source);return [f.case,f.bytes]}))
 let j,p,metres=0,time=0
 function open(bytes){
  j?.suspend();db.set(key,bytes)
  j=createJourney(world,buildMap(area),store,321,mode,undefined,undefined,phase=>buildMap({...area,workshopPhase:phase}))
  assert(j.saved&&j.checkArrival(mountMap),'real old save failed Continue')
  mountMap(j.map)
  p=j.begin();assert(p)
  return j
 }
 function continueHere(){
  assert(j.save(p,0));const old={...p};open(db.get(key));assert(Math.hypot(p.x-old.x,p.y-old.y,p.z-old.z)<.01,'Continue moves old feet')
  return j
 }
 function discharge(type='auto'){
  for(let n=0;j.state.battle&&n<180;n++)assert(j.dispatch({type}).ok,'actual inherited fight input')
  assert(!j.state.battle,'old active boss did not settle')
 }
 function step(x,z,stop=false){
  const d=Math.hypot(x-p.x,z-p.z);if(d<.012)return true
  const prev={...p},f=Math.min(1,.105/d)
  j.map.walk(p,(x-p.x)*f,(z-p.z)*f,.29,j.guardBoundary)
  const moved=Math.hypot(p.x-prev.x,p.z-prev.z)
  assert(moved>.00001,'blocked real walking at '+json(p)+' → '+[x,z])
  metres+=moved;j.enter(p,0)
  if(j.workshopPending){assert(stop,'legacy victory started '+j.workshopPending);return false}
  if(!j.state.battle)j.walkRisk(p,0,moved)
  if(!j.state.battle)j.fieldContact(p,0,time+=.05)
  if(j.state.battle){discharge();assert.equal(j.receipt?.outcome,'win');j.leave();j.enter(p,0)}
  return true
 }
 function segment(x,z,stop=false){
  for(let i=0;i<1200;i++){if(Math.hypot(x-p.x,z-p.z)<.014)return true;if(!step(x,z,stop))return false}
  assert.fail('long segment')
 }
 // Plan only valid physical collision steps. Validate each grid edge using
 // map.walk, then execute it with individual real input-sized steps/enter().
 // This deliberately does not use fixture teleports or directly set a room.
 function plan(x,z,stop=false){
  const m=j.map,origin={...p},scale=.45,end=[Math.round((x-origin.x)/scale),Math.round((z-origin.z)/scale)]
  const key=(x,z)=>x+','+z,at=(i,k)=>({x:origin.x+i*scale,y:0,z:origin.z+k*scale})
  let q={i:0,k:0,g:0,f:Math.hypot(...end)},queue=[q],best=new Map([['0,0',0]]),n=0
  while(queue.length){
   queue.sort((a,b)=>b.f-a.f);q=queue.pop()
   if(q.i===end[0]&&q.k===end[1])break
   if(q.g!==best.get(key(q.i,q.k)))continue
   assert(++n<50000,'walk planner budget')
   const from=at(q.i,q.k);from.y=m.floor(from.x,from.z,false,0)
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    if(!a&&!b)continue
    const i=q.i+a,k=q.k+b,to=at(i,k)
    if(to.x< -46||to.x>25||to.z< -567||to.z> -376)continue
    to.y=m.floor(to.x,to.z,false,0)
    if(!Number.isFinite(to.y)||!m.clear(to.x,to.z,.29,0,to.y))continue
    const foot={...from};m.walk(foot,to.x-from.x,to.z-from.z,.29,j.guardBoundary)
    if(Math.hypot(foot.x-to.x,foot.z-to.z)>.02)continue
    const g=q.g+Math.hypot(a,b)
    if(g>=(best.get(key(i,k))??Infinity))continue
    best.set(key(i,k),g);queue.push({i,k,g,f:g+Math.hypot(i-end[0],k-end[1]),prev:q})
   }
  }
  assert(q.i===end[0]&&q.k===end[1],'no actual walk to '+[x,z])
  const path=[];for(let t=q;t.prev;t=t.prev)path.unshift(at(t.i,t.k))
  for(const t of path)if(!segment(t.x,t.z,stop))return false
  return segment(x,z,stop)
 }
 function paid(){
  assert(j.state.bosses['0:26']&&!j.state.battle)
  assert.equal(j.state.relics.filter(r=>r==='月影钥匙').length,1)
  assert(retiredWorkshopStory(j.state)&&!workshopBeastLocked(j.state))
  assert(!j.workshopPending&&!waitingJuzo(j.workshopStory,j.state)&&!workshopGuide(j.state))
  assert.doesNotMatch(fujinoAdvice((_,zh)=>zh,j).join(' '),/会合|找那头巨兽|赶快帮重藏/)
 }
 function noReceipts(story,phase){
  paid();assert.equal(json(j.workshopStory),story,'compatibility changed the honest old cue/phase')
  assert.equal(j.map.workshopPhase,phase,'compatibility fired or rewound real terrain')
  assert(!j.workshopStory.watch,'fabricated optional watch')
 }
 function noReplay(){
  assert(!j.workshopImpact('direct-road-strike',p,0))
  assert(!j.workshopContinue('direct-road-strike',p,0))
  assert(!j.workshopCueDone('direct-road-strike',0))
  assert(!j.workshopPage('direct-road-strike',0,1))
  assert(!j.workshopJuzoArrival(p,0))
  assert(!j.workshopImpact('party-strike',p,0)&&!j.workshopImpact('astrology-front-strike',p,0))
 }
 function innerGate(){
  const w=j.map.curtain
  const start=metres
  assert(wallDirections(j.map,w.gate.trigger).has(j.map.at(p.x,p.z,p.y)),'paid old save has no real exit')
  // The actual stairs/doors route driver, not a direct position assignment.
  drive(j,p).reach(w.gate.trigger)
  assert.equal(j.state.node,56);assert.equal(j.map.at(p.x,p.z,p.y).cell,7)
  assert.equal(j.prompt(),'推开内城大门');assert(j.interact().ok&&w.gate.open)
  const port=j.passage(),street=j.area(1),other=street.ports.find(a=>a.to===0&&a.room===port.dest&&a.dest===port.room)
  assert(port?.to===1&&other)
  assert(j.travel(1,point(other.cell),0,'paired').ok)
  assert.equal(j.state.zone,1);assert.equal(j.state.relics.filter(r=>r==='月影钥匙').length,1)
  p=j.place;assert(j.save(p,0));open(db.get(key));assert.equal(j.state.zone,1)
  return metres-start
 }
 // A loss of the carried old fight grants nothing and does not turn an
 // unearned old run into the compatibility branch.
 open(saved['early-active-boss']);assert(j.state.battle?.monsterId==='lord_0')
 for(let n=0;j.state.battle&&n<180;n++){
  // Play only one legal card per turn without using healing. This lets the
  // genuine inherited encounter defeat the player, not a written HP value.
  const i=j.state.battle.hand.findIndex((_,i)=>!G.cardReason(j.state,i))
  if(i>=0)assert(j.dispatch({type:'play',index:i}).ok)
  if(j.state.battle)assert(j.dispatch({type:'endTurn'}).ok)
 }
 assert(!j.state.battle&&!j.state.bosses['0:26']&&!j.state.relics.includes('月影钥匙')&&!retiredWorkshopStory(j.state))
 assert(j.state.gameOver||j.receipt?.outcome==='defeat')
 j.leave();assert(!retiredWorkshopStory(j.state))
 // Unstarted old saves still face the real prerequisite; physically walk to
 // the new reunion and check that its valid first cue can queue the normal shot.
 open(saved['early-boss-location']);assert(workshopBeastLocked(j.state));assert(!j.interact().ok&&!j.state.battle)
 plan(2,-420.5,true);assert.equal(j.workshopPending,'plaza-sighting')
 assert(j.workshopCueDone('plaza-sighting',0));assert(j.workshopPage('plaza-sighting',0,1))
 assert(j.workshopCueDone('plaza-sighting',1));assert(j.workshopContinue('plaza-sighting',p,0))
 assert.equal(j.workshopPending,'direct-road-strike')
 // Both a real carried active win and a real already-paid v1 save now have a
 // genuine walk out. They may return through 85:36 but cannot start the beast.
 for(const kind of ['early-earned-boss','early-active-boss']){
  open(saved[kind])
  if(kind==='early-active-boss'){assert(j.state.battle?.monsterId==='lord_0');discharge();assert.equal(j.receipt?.outcome,'win');j.leave();p=j.place;j.enter(p,0)}
  paid();const state=json(j.workshopStory),phase=j.map.workshopPhase,start=metres
  assert.equal(phase,1);plan(2,-420.5);noReceipts(state,phase);noReplay()
  assert(!j.state.worldState.receipts.wall_guard_840&&!j.workshopStory.juzoArrived)
  continueHere();noReceipts(state,phase);continueHere();noReceipts(state,phase)
  assert.equal(wallTarget(j.map,j.state,j.map.at(p.x,p.z,p.y)),j.map.curtain.gate.trigger)
  const distance=metres-start
  // Walk back through the actual courtyard and along the real gate halls.
  plan(0,-471.2);noReceipts(state,phase);innerGate()
  console.log(mode,'legacy',kind,'real return to reunion',distance.toFixed(2),'m; true inner gate and Continue passed')
 }
 // The old game was also able to enqueue a projectile after a previously
 // paid victory. Keep that historical cursor, hide it from both the UI and
 // the receiver, and retain damage only when it was actually committed.
 for(const kind of ['paid-first-shot-pending','paid-first-shot-applied']){
  open(saved[kind]);paid()
  const state=json(j.workshopStory),phase=j.map.workshopPhase,w=j.map.curtain
  assert.equal(phase,kind.endsWith('applied')?5:1);assert.equal(j.workshopStory.pending,'direct-road-strike')
  noReplay();continueHere();noReceipts(state,phase)
  if(phase===5){
   assert.equal(wallTarget(j.map,j.state,j.map.at(p.x,p.z,p.y)),j.map.curtain.clock.trigger)
   assert.match(fujinoAdvice((_,zh)=>zh,j)[1],/中庭侧门/)
   const c=j.map.curtain.clock
   plan(c.trigger.x,c.trigger.z);assert(j.interact().ok&&c.open)
  }
  plan(0,-471.2);noReceipts(state,phase);innerGate()
  console.log(mode,'legacy',kind,'kept actual terrain; no new projectile, real exit passed')
 }
 // Old in-progress second/third impact cursors are just historical pages.
 // A real slit path, and after a committed third impact the existing rooftop
 // guard and roof drop, must still get the old paid player to the gate.
 for(const kind of ['paid-second-shot-applied','paid-third-shot-pending','paid-third-shot-applied']){
  open(saved[kind]);paid();const state=json(j.workshopStory),phase=j.map.workshopPhase
  assert.equal(phase,kind.endsWith('third-shot-applied')?7:6)
  noReplay();continueHere();noReceipts(state,phase)
  let w=j.map.curtain
  if(phase===6){
   let entrance=w.storyEntrance.cell
   if(kind==='paid-second-shot-applied'){
    assert.equal(wallTarget(j.map,j.state,j.map.at(p.x,p.z,p.y)),entrance)
    let tree=wallDirections(j.map,entrance),bank=false
    let steps=0
    while(j.map.at(p.x,p.z,p.y)!==entrance&&steps++<900){
     const tile=j.map.at(p.x,p.z,p.y)
     if(!bank&&tile.cell===54){
      bank=true;const onRoute={...p}
      segment(approachBank.x,approachBank.z);segment(endBankX,approachBank.z)
      assert.equal(j.map.at(p.x,p.z,p.y).cell,51);continueHere()
      noReceipts(state,phase);w=j.map.curtain;entrance=w.storyEntrance.cell;tree=wallDirections(j.map,entrance)
      assert(!w.tree.open);segment(approachBank.x,approachBank.z);segment(onRoute.x,onRoute.z)
      continue
     }
     const path=tree.get(tile),points=storyCourtPoints(path,p)
     assert(points?.length,'legacy split needs real detour')
     const q=wallAim(p,tile,path.to,path);assert(q);step(q.x,q.z)
    }
    assert(bank&&steps>300&&steps<900,'legacy split did not take the actual winding route')
   }
   const c=w.clock;plan(c.trigger.x,c.trigger.z);assert(j.interact().ok&&c.open)
  }else{
   assert(!w.storyAscentDebris)
   // Return from the ruined east door on actual surviving ground, then use
   // the original Royal corridors. Rest normally before the real guard.
   plan(-30.4,-395.2);plan(-38,-395.2)
   let d=drive(j,p),target=id=>j.map.zones.get(id).cells[0]
   d.reach(target(814));assert(j.interact().rest)
   d.reach(target(840));assert.equal(d.at().id,840)
   if(j.state.worldState.receipts.wall_guard_840?.status!=='done'){
    assert.equal(j.guardPost?.id,840,'real guard must appear on committed terrain')
    const g=j.guardPose(j.guardPost)
    for(let n=0;n<120&&!j.state.battle;n++)step(g.x,g.z)
    j.fieldContact(p,0,time+=2.5)
    if(j.state.battle){assert.equal(j.state.battle.worldEventId,'wall_guard_840');discharge();assert.equal(j.receipt?.outcome,'win');j.leave();j.enter(p,0)}
   }
   assert.equal(j.state.worldState.receipts.wall_guard_840?.status,'done','guard never earned its real receipt')
   noReceipts(state,phase)
   d=drive(j,p);d.reach(w.jump.to);clearChartCart(j,d.reach)
   d.reach(w.clock.trigger);assert(j.interact().ok&&w.clock.open)
  }
  noReceipts(state,phase);innerGate()
  console.log(mode,'legacy',kind,'authentic late terrain and real exit passed')
 }
 j.suspend()
}
