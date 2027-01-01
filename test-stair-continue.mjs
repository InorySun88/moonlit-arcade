// Called by the existing stair gate. Use its keyboard/touch movement driver,
// the real pagehide/Continue handlers, independent v8 slots, restored maps,
// and the same collision/risk code as the game. No writes to a real profile.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMap} from './dist/area.js'
import {loadTestRules} from './load-test-rules.mjs'
import {stairAscent,onStair,climbableFlights} from './dist/stair-ascent.js'
import {Object3D,Vector3} from './dist/vendor/three.js'
import * as geo from './dist/geometry.js'
const read=n=>readFileSync(new URL('./dist/'+n,import.meta.url),'utf8')
const data=JSON.parse(read('area.json')),world=JSON.parse(read('rules/world-map.json'))
const src=read('game.js'),part=(a,b)=>{const i=src.indexOf(a),n=src.indexOf(b,i+1);assert(i>=0&&n>i);return src.slice(i,n)}
const lifecycle=new Function('trip','map','player','climbStairs','yaw','window','ride',`
 const addEventListener=window.addEventListener.bind(window),duel={active:false},view='walk',tour=null
 const failedWorkshopMount=false,workshopLoading=false,workshopCinematic=null
 const reset=p=>{climbStairs.cancel();player.copy(p)},stairAllowed=()=>true
 const play={fieldUI(){},settleDeck(){},begin(){throw Error('unexpected battle')}},conversation={altar(){}}
 let heading=0
 ${part('  const persist=','  const reset=')}${part('  function resumeWalk(','  const active=k=>')}
 return resumeWalk
`)
const keys=new Set(),forward=new Set(['KeyW']),reverse=new Set(['KeyS']),left=new Set(['KeyA']),right=new Set(['KeyD'])
const point=t=>({x:t.x,y:t.h,z:t.z}),foot=(s,f)=>new Vector3(s.x-(1-f)*s.length*s.dx,s.base+f*(s.h-s.base),s.z-(1-f)*s.length*s.dz)
export async function checkStairContinue(controls){
 checkElbow()
 loadTestRules(read)
 const {createJourney,saveSlot}=await import('./dist/rpg.js')
 for(const mode of ['challenge','all-cards'])for(const zone of [0,1]){
  const key=saveSlot(mode),other=saveSlot(mode==='challenge'?'all-cards':'challenge')
  const memory=new Map([[other,'untouched other mode'],[key+'.backup','untouched backup']])
  let deny=false
  const store={getItem:k=>memory.get(k)??null,setItem(k,v){assert.equal(k,key);if(deny)throw new Error('test write refused');memory.set(k,v)}}
  const load=(ctrl=stairAscent())=>createJourney(world,buildMap(data),store,321,mode,undefined,undefined,undefined,ctrl.snapshot)
  const seed=load();seed.begin({newGame:true})
  if(zone){
   const hatch=seed.map.curtain.postern;assert(seed.enter(point(hatch.trigger),0).ok);assert(seed.interact().ok)
   const port=seed.passage(),landing=seed.area(1).ports.find(p=>p.room===port.dest&&p.to===0&&p.dest===port.room)
   assert(seed.travel(1,point(landing.cell),landing.yaw+Math.PI).ok)
  }
  const map=seed.map,flight=zone?map.zones.get(200).cells[0].steps.find(s=>s.h===0):
   map.steps.find(s=>Math.abs(s.x+98.8)<1e-6&&Math.abs(s.z+426.12)<1e-6)
  const p=foot(flight,.07),yaw=Math.atan2(flight.dx,-flight.dz)
  assert(seed.enter(p,yaw).ok);assert(!seed.state.battle);assert(seed.save(p,yaw));seed.suspend()
  const start=memory.get(key)
  function cold(bytes,ride=null){
   memory.set(key,bytes)
   const ctrl=stairAscent(),j=load(ctrl),m=j.map,win=new EventTarget(),p=new Vector3()
   assert(j.saved&&!j.incompatible&&!j.blocked&&j.checkArrival(()=>{}),'normal cold Continue')
   lifecycle(j,m,p,ctrl,yaw,win,ride)()
   const gate={blocks:(x,z,from)=>gate.deny||j.guardBoundary(x,z,from)},actor={root:new Object3D(),stride:{stairs:0},pose(){},leap(){}}
   const step=controls(geo,m,actor,ctrl,p,yaw,gate)
   let time=0
   const tick=(dt,input)=>{
    const before=ctrl.active||onStair(m,p),{travelled}=step(dt,time+=dt,input)
    const protectedStep=before||ctrl.active||onStair(m,p)
    j.enter(p,yaw);assert(!j.state.battle);j.walkRisk(p,yaw,protectedStep?0:travelled);j.fieldContact(p,yaw,time)
    assert(!j.state.battle);return travelled
   }
   return {ctrl,j,m,p,tick,gate,hide(){win.dispatchEvent(new Event('pagehide'));return memory.get(key)}}
  }
  // Genuine pre-change v1 coordinates and marker times, sampled on each
  // shipped map after 35 ticks at 60Hz. A prior Continue may never move the
  // character onto another stair or require the player to delete the slot.
  const v1=zone?{p:[-15.2,-2.8800000000000043,-81.12285714285714],room:200,u:12,v:44,run:'-15.2:-77.6:0:1:5.48:-4.48:0:28:3.62:0.28',from:-4.305714285714288,time:.2952062158564}:
    {p:[-98.8,10.560000000000008,-430.33714285714285],room:805,u:58,v:33,run:'-98.8:-426.12:0:1:6.56:8.96:13.440000000000001:28:3.62:0.28',from:-5.15428571428572,time:.29342859334254545}
  const {p:oldFeet,...oldRun}=v1,sv=JSON.parse(start)
  Object.assign(sv.place,{x:oldFeet[0],y:oldFeet[1],z:oldFeet[2]})
  sv.stairAscent={version:1,area:zone,planted:true,sequence:1,heading:0,turning:0,lane:0,side:0,...oldRun}
  const old=cold(JSON.stringify(sv))
  assert(old.ctrl.active&&old.p.distanceTo(new Vector3(...oldFeet))<1e-7,'v1 saved mid-flight must recover in place')
  old.tick(1/60,reverse);assert(old.p.y>oldFeet[1],'legacy ascent was reversed by the held input')
  const upgraded=JSON.parse(old.hide()).stairAscent;assert(upgraded.version===2&&upgraded.dir===1);old.j.suspend()
  for(const change of [{time:-1},{time:3},{turning:.1},{sequence:-1},{from:-1e5},{planted:'yes'},{side:.4}]){
    const bad=cold(JSON.stringify({...sv,stairAscent:{...sv.stairAscent,...change}}))
    assert(!bad.ctrl.active&&bad.p.distanceTo(new Vector3(...oldFeet))<1e-7,'invalid v1 marker moved/constrained the player');bad.j.suspend()
  }
  const same=(a,b,msg)=>assert(a.distanceTo(b)<1e-7,msg)
  const safe=Math.max(0,Math.min(flight.width*.22,flight.width/2-.5))
  const lateral=p=>(p.x-flight.x)*flight.dz-(p.z-flight.z)*flight.dx
  function offsetStart(side){
   const r=cold(start)
   r.m.walk(r.p,flight.dz*side,-flight.dx*side,.29)
   assert(Math.abs(lateral(r.p)-side)<1e-7,'fixture offset must be walkable')
   assert(r.j.enter(r.p,yaw).ok&&!r.j.state.battle)
   const bytes=r.hide();r.j.suspend();return bytes
  }
  const offset=offsetStart(.6),edge=offsetStart(flight.width/2-.4),otherEdge=offsetStart(-flight.width/2+.4)
  function compareLaneSaves(dt,hz,record,offsetRecord){
   // Both markers were captured using the real pagehide after the same input
   // elapsed on the same flight; swap them, retaining the actual saved feet.
   const a=[record,offsetRecord],crossed=a.map((rec,i)=>({...rec,stairAscent:a[1-i].stairAscent}))
   assert(Math.abs(record.stairAscent.lane-offsetRecord.stairAscent.lane)>.5)
   assert(Math.abs(record.stairAscent.at-offsetRecord.stairAscent.at)<1e-7&&record.stairAscent.dir===offsetRecord.stairAscent.dir)
   for(const rec of [...crossed,{...record,stairAscent:{...record.stairAscent,lane:offsetRecord.stairAscent.lane}},
     {...record,stairAscent:{...record.stairAscent,side:offsetRecord.stairAscent.side}}]){
    const r=cold(JSON.stringify(rec)),original=new Vector3(rec.place.x,rec.place.y,rec.place.z)
    assert(!r.ctrl.active,'inconsistent lateral stair record locked ordinary feet')
    same(r.p,original,'invalid marker changed original saved coordinate')
    for(let i=0;i<.3*hz;i++)r.tick(dt,keys)
    same(r.p,original,'inconsistent lane led to autonomous drift')
    assert(!JSON.parse(r.hide()).stairAscent)
    for(let i=0;i<.3*hz;i++)r.tick(dt,reverse)
    assert(r.p.y<original.y-.03,'invalid marker prevented an intentionally started downhill run')
    r.j.suspend()
   }
  }
  function legalLaneSave(bytes,dt,hz,side,recordAt){
   const r=cold(bytes),lane=Math.max(-safe,Math.min(safe,side))
   let record
   for(let i=0;i<4*hz;i++){
    r.tick(dt,i<.6*hz?forward:keys)
    if(r.ctrl.active){
     const mark=r.ctrl.snapshot(r.m,r.p),copy=stairAscent(),q=r.p.clone()
     assert(Math.abs(mark.lane-lane)<1e-7,'actual lane changed')
     assert(copy.restore(r.m,q,mark),'valid off-centre or clamped-edge pose rejected')
     assert.deepEqual(copy.snapshot(r.m,q),mark)
    }
    if(i===recordAt){
     assert(r.ctrl.active);const saved=r.hide();record=JSON.parse(saved)
     const restored=cold(saved)
     assert(restored.ctrl.active);same(restored.p,r.p,'offset cold position changed')
     for(let f=i+1;r.ctrl.active&&f<4*hz;f++){
      r.tick(dt,keys);restored.tick(dt,[reverse,left,right][f%3]);same(r.p,restored.p,'offset input lock diverged')
      assert.deepEqual(r.ctrl.snapshot(r.m,r.p),restored.ctrl.snapshot(restored.m,restored.p))
     }
     assert(!r.ctrl.active&&!restored.ctrl.active&&Math.abs(r.p.y-flight.h)<.001)
     restored.j.suspend();break
    }
   }
   r.j.suspend();return record
  }
  for(const hz of [30,60]){
   const dt=1/hz,initial=cold(start)
   for(let i=0;i<.6*hz;i++)initial.tick(dt,forward)
   assert(initial.ctrl.active&&onStair(initial.m,initial.p))
   const active=initial.hide(),record=JSON.parse(active),st=record.stairAscent
   assert(st&&record.state.zone===zone&&st.area===zone)
   const offsetRecord=legalLaneSave(offset,dt,hz,.6,.6*hz-1)
   compareLaneSaves(dt,hz,record,offsetRecord)
   // Include the genuine first-frame lateral convergence, which may still
   // be outside the clamped target lane rather than lined up on it.
   for(const [bytes,side] of [[edge,flight.width/2-.4],[otherEdge,-flight.width/2+.4]]){
    const clipped=legalLaneSave(bytes,dt,hz,side,0).stairAscent
    assert(Math.abs(clipped.side-clipped.lane)>.03,'expected genuine unsettled edge lane')
   }
   const risk=JSON.stringify(initial.j.state.roomExploration.fieldRisk),rng=initial.j.state.rng
   const trace=[]
   for(let i=0;initial.ctrl.active&&i<4*hz;i++){initial.tick(dt,keys);trace.push({feet:initial.p.clone(),marker:initial.ctrl.snapshot(initial.m,initial.p)})}
   assert(!initial.ctrl.active&&Math.abs(initial.p.y-flight.h)<.001&&trace.length>4)
   assert(!JSON.parse(initial.hide()).stairAscent,'landing must clear previous lock')
   const topSave=memory.get(key),descending=cold(topSave)
   assert(!descending.ctrl.active,'cold landing must be ordinary walking')
   for(let f=0;f<.60*hz;f++)descending.tick(dt,reverse)
   assert(descending.ctrl.active&&descending.ctrl.snapshot(descending.m,descending.p).dir===-1,'deliberate downhill entry did not lock')
   const downSave=descending.hide(),again=cold(downSave)
   const beforeRisk=JSON.stringify(descending.j.state.roomExploration.fieldRisk),beforeRng=descending.j.state.rng
   same(again.p,descending.p,'downward cold start changed legal feet');assert(again.ctrl.active)
   for(let f=0;descending.ctrl.active&&f<4*hz;f++){
     descending.tick(dt,keys);again.tick(dt,[forward,right,left][f%3])
     same(again.p,descending.p,'opposite steering changed a resumed downward flight')
     assert.equal(again.ctrl.active,descending.ctrl.active)
   }
   assert(!again.ctrl.active&&Math.abs(again.p.y-flight.base)<.001,'failed to reach the true bottom platform')
   assert(!JSON.parse(again.hide()).stairAscent);assert.equal(JSON.stringify(again.j.state.roomExploration.fieldRisk),beforeRisk);assert.equal(again.j.state.rng,beforeRng)
   again.j.suspend();descending.j.suspend()
   for(const pattern of ['reverse','rapid','none']){
    const r=cold(active);assert(r.ctrl.active)
    assert.deepEqual(r.ctrl.snapshot(r.m,r.p),st,'resume without changing direction, lane or turn')
    for(let i=0;i<trace.length;i++){
     r.tick(dt,pattern==='reverse'?reverse:pattern==='rapid'?[left,right,reverse][i%3]:keys)
     same(trace[i].feet,r.p,pattern+' diverged before the real landing')
     assert.deepEqual(r.ctrl.snapshot(r.m,r.p),trace[i].marker,'resumed direction/landing changed')
     assert.equal(r.ctrl.active,i!==trace.length-1)
    }
    assert.equal(JSON.stringify(r.j.state.roomExploration.fieldRisk),risk);assert.equal(r.j.state.rng,rng)
    r.j.suspend()
   }
   // The combinations above each used a cold journey. Cheap malformed-input
   // cases can share one real reconstructed map; avoid rebuilding the castle
   // for every invalid number in every input/frequency combination.
   const unmarked=JSON.stringify({...record,stairAscent:undefined}),legacy=cold(unmarked)
   assert(!legacy.ctrl.active);const standing=legacy.p.clone()
   legacy.tick(dt,keys);same(standing,legacy.p,'old mid-stair save should remain ordinary')
   const bad=[undefined,null,{...st,side:undefined},{...st,side:Infinity},{...st,area:9},{...st,run:st.run+'!'},{...st,room:-1},
     {...st,at:1e3},{...st,at:st.at-.8},{...st,at:null},{...st,dir:0},{...st,dir:-st.dir},{...st,lane:80},{...st,heading:st.heading+1},{...st,turning:1},{...st,turning:.1}]
   for(const marker of bad){
    assert(!legacy.ctrl.restore(legacy.m,legacy.p,marker),'invalid marker started motion')
    same(legacy.p,standing,'invalid marker moved the player')
   }
   const unsupported=Object.create(legacy.m),landingX=flight.x+.28*flight.dx+flight.dz*st.lane,landingZ=flight.z+.28*flight.dz-flight.dx*st.lane
   unsupported.floor=(x,z,t,y)=>legacy.m.floor(x,z,t,y)+(Math.hypot(x-landingX,z-landingZ)<.01?1:0)
   assert(!legacy.ctrl.restore(unsupported,legacy.p,st),'lost upper landing still acquired a lock')
   for(let i=0;i<Math.ceil(.3*hz);i++)legacy.tick(dt,reverse)
   assert(legacy.p.y<standing.y-.03,'old position must only start running when the player asks to descend');legacy.j.suspend()
   const malformed=cold(JSON.stringify({...record,stairAscent:{...st,dir:null}}));assert(!malformed.ctrl.active)
   assert(!JSON.parse(malformed.hide()).stairAscent);malformed.j.suspend()
   const r=cold(active);r.gate.deny=true;const here=r.p.clone()
   // The guard is consulted by the production controller. A support dwell
   // may finish before the first blocked forward substep tries to move.
   for(let i=0;i<hz&&r.ctrl.active;i++)r.tick(dt,keys)
   assert(!r.ctrl.active);same(here,r.p,'closed gate bypass');assert(!JSON.parse(r.hide()).stairAscent)
   r.j.suspend()
   const failed=cold(active),prior=memory.get(key);deny=true;try{failed.tick(dt,keys);assert.equal(failed.hide(),prior)}finally{deny=false}
   assert.deepEqual(JSON.parse(prior).stairAscent,st,'failed save replaced older marker')
   failed.j.suspend()
   // A ladder/drop ride is not a staircase. Its pagehide deliberately keeps
   // the persisted departure point; it must not turn into an ascent halfway.
   for(const ride of [{landing:{}},{drop:{}}]){
    const r=cold(start,ride),before=memory.get(key);r.p.y+=2
    assert(!r.ctrl.active);assert.equal(r.hide(),before);r.j.suspend()
   }
   assert.equal(memory.get(other),'untouched other mode');assert.equal(memory.get(key+'.backup'),'untouched backup')
   initial.j.suspend()
  }
  console.log(mode,'chapter',zone+1,'cold Continue: locked uphill/downhill, countersteering, failed write, invalid/old saves, closed guard, crossed/offset lanes, ladder and drop exclusions')
 }
}


// A two-flight ruin stair contains two mandatory turns and a level elbow.
// Reconstruct using a separately built map, including during the turn dwell.
function checkElbow(){
 const src=buildMap(data),dst=buildMap(data)
 const first=[...src.zones.values()].flatMap(z=>z.cells).flatMap(climbableFlights).find(s=>s.ruinMetal&&s.next)
 assert(first)
 for(const dir of [1,-1])for(const hz of [30,60,100])for(const side of [0,.38,-.38]){
  let run=first;if(dir===-1)while(run.next)run=run.next
  const ctrl=stairAscent(),old=foot(run,dir===1?.08:.92),up=new Vector3(dir*run.dx,0,dir*run.dz)
  old.x+=side*run.dz;old.z-=side*run.dx;old.y=src.floor(old.x,old.z,false,old.y)
  const p=old.clone()
  src.walk(p,.035*up.x,.035*up.z,.29);assert(ctrl.begin(src,p,old,up))
  const turns=new Set();let flat=false,n=0
  for(;ctrl.active&&n<800;n++){
   const rec=ctrl.snapshot(src,p),copy=stairAscent(),q=p.clone()
   if(rec.turning)turns.add(rec.run)
   if(ctrl.flight.flat)flat=true
   assert(copy.restore(dst,q,rec),'lost the authored stair elbow')
   assert(!stairAscent().restore(dst,p,{...rec,lane:.2}),'metal stair cannot target an invented lane')
   assert(!stairAscent().restore(dst,p,{...rec,side:rec.side+.12}),'metal elbow lateral binding lost')
   assert.deepEqual(copy.snapshot(dst,q),rec,'instant of capture, including the crossover')
   ctrl.advance(1/hz,src,p);copy.advance(1/hz,dst,q)
   assert(p.distanceTo(q)<1e-7);assert.deepEqual(ctrl.snapshot(src,p),copy.snapshot(dst,q));assert.equal(copy.active,ctrl.active)
  }
  assert(!ctrl.active&&n<800&&turns.size===2&&flat,'traversed both turns and full level elbow '+[dir,hz,side])
 }
}

// Produce disposable saves for the optional real-browser test, entirely from
// the repository. Capture the earned gallery and operate the actual postern;
// walk the furnished, collision-checked paths to the two staircase entrances.
export async function earnStairContinueSeeds(){
 loadTestRules(read)
 await import('./test-district-painters.mjs')
 const {createJourney,saveSlot}=await import('./dist/rpg.js'),{drive,testMode}=await import('./check-workshop-ruins.mjs')
 const {makeFujinoAssistCases}=await import('./test-fujino-guidance.mjs'),{Scene}=await import('./dist/vendor/three.js')
 const {buildCastle}=await import('./dist/castle.js'),{lighting}=await import('./dist/light.js')
 const kit=geo.solidKit(JSON.parse(read('sculta.json'))),seeds=new Map()
 const mount=m=>{if(m.baseBlocks!=null)return;m.baseBlocks=m.blocks.length;const scene=new Scene();buildCastle(scene,m,kit,lighting(scene,{}));scene.clear()}
 for(const {mode,assistReady} of makeFujinoAssistCases()){
  let gallery
  const stop=Symbol('earned gallery')
  try{testMode(mode,assistReady,(stage,raw)=>{if(stage==='gallery'){gallery=raw;throw stop}})}catch(e){if(e!==stop)throw e}
  assert(gallery)
  for(const area of [0,1]){
   const key=saveSlot(mode),db=new Map(area?[]:[[key,gallery]]),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
   const j=createJourney(world,buildMap(data),storage,2853172,mode,undefined,undefined,phase=>buildMap({...data,workshopPhase:phase}))
   let p
   if(!area){assert(j.saved&&j.checkArrival(mount));p=j.begin()}
   else{
    j.begin({newGame:true});const hatch=j.map.curtain.postern
    assert(j.enter(point(hatch.trigger),0).ok&&j.interact().ok)
    const link=j.passage(),m=j.area(1),port=m.ports.find(q=>q.room===link.dest&&q.to===0&&q.dest===link.room)
    assert(j.travel(1,point(port.cell),port.yaw+Math.PI).ok);p={...j.place};mount(j.map)
   }
   const m=j.map,d=drive(j,p),s=area?m.zones.get(200).cells[0].steps.find(s=>s.h===0):
    m.steps.find(s=>Math.abs(s.x+98.8)<1e-6&&Math.abs(s.z+426.12)<1e-6)
   const first=foot(s,.07);d.reach(m.at(first.x,first.z,first.y));d.move(first.x,first.z)
   assert(!j.state.battle&&j.save(p,Math.atan2(s.dx,-s.dz)))
   seeds.set(mode+'-'+area,{key,bytes:db.get(key),top:s.h});j.suspend()
  }
 }
 return seeds
}
