// Walk the shipped Yinling model over every kind of flight in the castle, plus stops,
// reversals and corners on real maps. Stairs may change her footwork, never her speed.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {readSkeleton,measureBoot} from './dist/locomotion.js'
import {playableYinling} from './dist/yinling-model.js'
import {buildMap} from './dist/area.js'
import {cellarFloor} from './dist/cellar-floor.js'
import {regions} from './dist/regions.js'
import {rooms,doors} from './dist/avenue-plan.js'

globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}})
const glb=await readFile(new URL('./dist/art/yinling/Yinling-Field.glb',import.meta.url))
const asset=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
const hero=playableYinling(asset,()=>new Promise(()=>{})),p=hero.root.position,V=()=>new T.Vector3()
const names=['pelvis','right foot','left foot'],dt=1/60
const model=hero.root.getObjectByName('Yinling playable model'),{bones,bind}=readSkeleton(model)
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const reach=(h,x,z,tread)=>tread==='raw'||Math.abs(h)<Math.max(.8,1.25*Math.hypot(x,z))?h*100:0
// Include both outside edges. A pointed boot can bear on a corner while the
// centre of its sole is still clear of the next step.
const sole={}
for(const name of names.slice(1)){
  const {tread}=measureBoot(model,bones[name],bind[name],0,true)
  sole[name]=tread.map(([z,h,x])=>V().set(x,-h,z).multiplyScalar(.01))
}
let time=0
function sample(floor){
  hero.root.updateMatrixWorld(true)
  const r={};for(const n of names)r[n]=bones[n].getWorldPosition(V())
  // Judge the place, never the depth. However deep a sole sinks into a tread, it counts.
  r.wall=r.over=0
  r.low=['right foot','left foot'].map(n=>Math.min(...sole[n].map(s=>{
    const q=s.clone().applyMatrix4(bones[n].matrixWorld),{far,top}=beyond(floor,q)
    if(!far)return q.y-floor(q.x,q.z)
    // Clear of all the stone out there, the boot only hangs over an edge. Below its top
    // it is inside, by the shortest way back out.
    if(q.y>=top)r.over=Math.max(r.over,far)
    else r.wall=Math.max(r.wall,Math.min(far,top-q.y))
    return Infinity
  })))
  r.sunk=Math.max(0,...r.low.map(h=>-h))
  return r
}
// Between her and the sole the floor jumps by more than a riser (16 cm): a wall or the
// edge of a raised deck, which her body cannot cross either. Returns how far past it q is
// and the highest stone from there to q, so that a thin wall in between counts as well.
function beyond(floor,q){
  const away=Math.hypot(q.x-p.x,q.z-p.z),n=Math.ceil(away/.01)
  let far=0,top=-Infinity
  for(let i=1,last=floor(p.x,p.z);i<=n;i++){
    const h=floor(p.x+(q.x-p.x)*i/n,p.z+(q.z-p.z)*i/n)
    if(!far&&Math.abs(h-last)>.25)far=away*(1-(i-1)/n)
    if(far)top=Math.max(top,h)
    last=h
  }
  return {far,top}
}
const jolt=(a,b,c)=>100*Math.abs(c.pelvis.y-2*b.pelvis.y+a.pelvis.y)

// The depths of tread in the two outer maps, the stage flights and the survey districts.
let flights=0
for(const tread of [.157,.196,.226,.234,.271])for(const speed of [1.69,4.15])for(const dir of [1,-1]){
  const n=36,L=tread*n,H=n*.16,label=[tread,speed,dir>0?'up':'down'].join(' ')
  const ramp=z=>clamp(z/L,0,1)*H,top=(x,z)=>z<=0?0:z>=L?H:Math.min(n,Math.ceil(z/tread-1e-9))*.16
  let z=dir>0?-2.2:L+2.2,v=0,steps=0,sum=0,count=0,landed=0
  const rows=[]
  const ground=(x,d,tr=true)=>{const a=z+dir*d*.01;return reach((tr?top(0,a):ramp(a))-ramp(z),x*.01,d*.01,tr)}
  hero.root.rotation.y=dir>0?0:Math.PI;p.set(0,ramp(z),z);hero.pose(time+=5,1,0,0,0,0,ground,0)
  while(z>-2.2-1e-6&&z<L+2.2+1e-6){
    v+=(speed-v)*(1-Math.exp(-13*dt));z+=dir*v*dt;p.set(0,ramp(z),z)
    if(hero.pose(time+=dt,dt,v,0,0,0,ground,speed))steps++
    assert(p.x===0&&p.y===ramp(z)&&p.z===z,label+': the pose moved her')
    rows.push(sample(top));const k=rows.length-1
    if(k<20)continue
    const j=jolt(rows[k-2],rows[k-1],rows[k]);sum+=j*j;count++
    assert(j<(speed>2?6.4:2.6),label+': body jolt '+j.toFixed(1)+' cm')
    // A planted boot bears on its tread. A sprint also has an airborne beat.
    const low=Math.min(...rows[k].low)
    assert(rows[k].sunk<(speed>2?.03:.02),label+': boot '+(100*rows[k].sunk).toFixed(1)+' cm into the tread')
    if(speed<2)assert(low<.045,label+': both boots off the stone '+low.toFixed(3))
    if(Math.abs(low)<.02)landed++
    for(const f of names.slice(1)){
      const d=100*rows[k][f].distanceTo(rows[k-1][f])
      assert(d<(speed>2?31:22),label+': boot jumped '+d.toFixed(1)+' cm')
    }
  }
  const rms=Math.sqrt(sum/count)
  assert(rms<(speed>2?1.7:.75),label+': unsteady body '+rms.toFixed(2))
  assert(landed>count*.55,label+': floating '+landed/count)
  assert(steps/(rows.length*dt)<7.5,label+': frantic steps')
  flights++
}

// Drive the real walk() with a player's stops, corners and reversals.
const entry=JSON.parse(await readFile(new URL('./dist/area.json',import.meta.url),'utf8'))
const maps=[buildMap(entry),buildMap({region:1,rooms,doors}),...[4,8,12].map(id=>cellarFloor({...regions[id],floors:[]}))]
let seed=7,rests=0,frames=0,deepest=0,sunken=0,inside=0,past=0,over=0
const random=()=>(seed=seed*16807%2147483647)/2147483647
// Sharp corners and reversals that once drove a boot 16 to 34 cm into a tread: map, seed.
// A foot left behind above the hip, a heel set inside the next riser, a corner seen too late.
const sharp=[[1,1585445498],[1,859221610],[1,1655360034],[1,15882635],[1,2024915898],[1,1512761141],
  [1,137000608],[1,1573818088],[1,1627178017],[1,2123499781],[1,2087978060],[1,1319692405],[1,530519334],
  [1,320383927],[1,157327713],[1,557510166],[1,1294630332],[0,955375624]]
// Beside a flight, the moving boot swings 23 cm out over the edge, half a metre above the floor.
const edges=[[1,398259338],[1,2096261857]]
const routes=[...maps.flatMap(map=>Array.from({length:9},()=>[map])),...[...sharp,...edges].map(([m,from])=>[maps[m],from])]
let worst='',buried=''
for(const [map,start] of routes){
  if(start)seed=start
  const where=i=>` on map ${maps.indexOf(map)}, seed ${start||7}, frame ${i}`
  const s=map.steps[Math.floor(random()*map.steps.length)],k=.2+.6*random(),h=s.h-(s.h-s.base)*k
  p.set(s.x-s.dx*s.length*k,0,s.z-s.dz*s.length*k);p.y=map.floor(p.x,p.z,false,h)
  if(Math.abs(p.y-h)>.3)continue
  let heading=Math.atan2(s.dx,s.dz)+(random()<.5?0:Math.PI),aim=heading,turn=0,want=0,still=0,last,before
  const velocity=V(),goal=V()
  const ground=(x,z,tread=true)=>{
    const c=Math.cos(heading),q=Math.sin(heading),dx=(x*c+z*q)*.01,dz=(z*c-x*q)*.01
    return reach(map.floor(p.x+dx,p.z+dz,tread,p.y)-p.y,dx,dz,tread)
  }
  hero.root.rotation.y=heading;hero.pose(time+=5,1,0,0,0,0,ground,0)
  for(let i=0;i<350;i++){
    if(i%70===0){
      want=i===280?0:random()<.6?1.69:4.15
      aim+=[0,0,.5,-.5,Math.PI/2,-Math.PI/2,Math.PI][Math.floor(random()*7)]
    }
    goal.set(Math.sin(aim),0,Math.cos(aim)).multiplyScalar(want*(1-.81*clamp((Math.abs(wrap(aim-heading))-.73)/1.85,0,1)))
    velocity.lerp(goal,1-Math.exp(-13*dt));if(velocity.lengthSq()<1e-4)velocity.set(0,0,0)
    const from=p.clone();map.walk(p,velocity.x*dt,velocity.z*dt,.29)
    const speed=Math.hypot(p.x-from.x,p.z-from.z)/dt
    const pivot=want&&speed>.021?clamp((1-Math.exp(-16*dt))*wrap(aim-heading),-13.2*dt,13.2*dt):0
    heading+=pivot;turn+=(clamp(pivot/(dt*7.7),-1,1)-turn)*(1-Math.exp(-12.5*dt))
    if(from.distanceToSquared(p)<2e-7)velocity.set(0,0,0)
    hero.root.rotation.y=heading;hero.pose(time+=dt,dt,speed,turn,0,0,ground,speed?goal.length():0)
    const now=sample((x,z)=>map.floor(x,z,true,p.y));frames++
    assert(names.every(n=>Number.isFinite(now[n].y)),'finite pose')
    if(i>8){
      for(const f of names.slice(1))assert(now[f].distanceTo(last[f])<.31,'boot jumped on a turn')
      // Sharp corners and reversals still clip a nosing for a moment.
      if(now.sunk>deepest){deepest=now.sunk;worst=where(i)}
      if(now.sunk>.03)sunken++
      if(now.wall>inside){inside=now.wall;buried=where(i)}
      if(now.wall>.02)past++
      over=Math.max(over,now.over)
      assert(jolt(before,last,now)<10,'body jolt on a turn '+jolt(before,last,now).toFixed(1))
    }
    before=last;last=now
    still=speed<.01?still+1:0
    if(still===60){rests++;assert(now.low.every(h=>h>-.02&&h<.012),'boots off the tread at rest '+now.low)}
  }
}
assert(rests>=10,rests+' stops tested')
// Never a whole riser. Before stairs had a gait of their own it was usually 17 cm or more.
assert(deepest<.16,'boot '+(100*deepest).toFixed(1)+' cm into a tread'+worst)
assert(sunken<frames*.02,'boots inside the treads in '+(100*sunken/frames).toFixed(1)+'% of frames')
assert(past===0,'a boot '+(100*inside).toFixed(1)+' cm inside a wall'+buried+', '+past+' frames in all')
// Harmless in the air, but a boot that far out would no longer look like a step.
assert(over<.3,'a boot '+(100*over).toFixed(1)+' cm out over an edge')
console.log(`Turns: boots at most ${(100*deepest).toFixed(1)} cm into a tread, over 3 cm in ${(100*sunken/frames).toFixed(1)}% of frames; ${(100*inside).toFixed(1)} cm into a wall, ${(100*over).toFixed(1)} cm out over an edge.`)
console.log(`Stairs: ${flights} straight flights and ${frames} frames of stops, corners and reversals. Boots meet their treads, the body rides level, travel is untouched.`)

// The shared stair solver above is also used by locked campaign runs. Drive
// the actual move() block and render it with the shipped GLB, not a scripted
// teleport or a pose manufactured independently of the movement controller.
const {stairAscent,climbableFlights,onStair}=await import('./dist/stair-ascent.js')
const geo=await import('./dist/geometry.js'),{explorationRunSpeed,explorationRunReach}=await import('./dist/yinling.js'),army=maps[0]
const game=await readFile(new URL('./dist/game.js',import.meta.url),'utf8')
const body=(start,end)=>{const a=game.indexOf(start),b=game.indexOf(end,a+1);assert(a>=0&&b>a,start);return game.slice(a,b)}
const movement=body('  const stairContext=','  const stairLead=')+body('  const campaignFoot=', '  // Neither the boots nor the camera')
const compileControls=new Function('explorationRunSpeed','explorationRunReach','G','map','hero','climbStairs','player','initialYaw','gate',`
 const {V,min,max,cos,sin,PI,clamp,lerp,fade}=G,wrap=a=>Math.atan2(sin(a),cos(a)),response=(dt,n)=>1-Math.exp(-dt*n)
 const currentRoom=map.at(player.x,player.z,player.y)?.id,camera={fov:45}
 const view='walk',standModel=false,demo=null,tour=false,ride=null,duel={active:false},trip={active:true},sprint=!!gate.run,yinling=gate.guest?null:hero,
 story={open:false},regionLoading={active:false},atPost=()=>false,paused=()=>gate.paused,stopAtPrayerExit=()=>{}
 const velocity=V(),stick={x:0,z:0},blocksStep=gate.blocks,upperPitch=()=>1.51,leaveLookout=()=>{}
 let walkSpeed=0,intent=0,turn=0,vista=null,entrance=null,portrait=false,pitch=0,yaw=initialYaw,heading=PI-yaw,held=new Set
 const active=key=>held.has(key)?1:0,forward=()=>V(sin(yaw),0,-cos(yaw)),right=()=>V(cos(yaw),0,sin(yaw))
 ${body('  function flightAt(s,margin)','  // Ease in over the lip')}${movement}${body('  function groundOffset(dx,dz','  let altarTurn=')}
 return (dt,time,inputs)=>{
   held=inputs;if(gate.cameraClose){portrait='figure';yaw=-heading;gate.cameraClose=false}
   const travelled=move(dt)||0
   hero.root.position.copy(player);hero.root.rotation.y=heading
   const footfall=hero.pose(time,dt,walkSpeed,turn,0,0,support,walkSpeed?intent:0,campaignFoot()?explorationRunReach(walkSpeed):1)
   return {travelled,yaw,heading,footfall,portrait}
 }`)
const controls=compileControls.bind(null,explorationRunSpeed,explorationRunReach)
// Same real move() and collision map as the stair cases below: a tap selecting
// the faster field pace must not speed up walking, a guest or a fully blended stair.
for(const hz of [30,60])for(const [run,guest,stairs,wanted] of [
 [true,false,0,5.4],[false,false,0,1.69],[true,true,0,4.15],[true,false,1,4.15]
]){
 const pos=V().set(0,0,-462),actor={root:new T.Object3D(),stride:{stairs},pose(){}},dt=1/hz
 const tick=controls(geo,army,actor,stairAscent(),pos,0,{run,guest,blocks:()=>false})
 const keys=new Set(['KeyW']);let last
 for(let i=0;i<2*hz;i++)last=tick(dt,i*dt,keys)
 assert(Math.abs(last.travelled*hz-wanted)<.001,'settled campaign pace on the real controller: '+[hz,run,guest,stairs,last.travelled*hz,wanted])
}
const flight=army.steps.find(s=>s.count===28&&Math.abs(s.x+38.52)<.001&&Math.abs(s.z+364.8)<.001)
assert(flight,'army-camp 28-tread flight')
const onFlight=(s,f,lane=0)=>V().set(s.x-(1-f)*s.length*s.dx+lane*s.dz,s.base+f*(s.h-s.base),s.z-(1-f)*s.length*s.dz-lane*s.dx)
const facing=(s,dir)=>Math.atan2(s.dx*dir,-s.dz*dir)
const gotHeading=(s,dir)=>Math.atan2(s.dx*dir,s.dz*dir)
assert(!game.includes('climbStairs.pose')&&game.includes('else if(hero.pose(time,dt,walkSpeed,turn,look,tilt,local?support:null'),'stair motion must actually reach the terrain-aware field pose')
async function stairRun(map,s,dir,hz,style='alternating',lane=0,start=dir>0?.07:.93){
 const a=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
 const actor=playableYinling(a,()=>new Promise(()=>{})),model=actor.root.getObjectByName('Yinling playable model'),sk=readSkeleton(model)
 const boots=['left foot','right foot'].map(n=>({bone:sk.bones[n],tread:measureBoot(model,sk.bones[n],sk.bind[n],0,true).tread.map(([z,h,x])=>V().set(x,-h,z).multiplyScalar(.01))}))
 const pos=onFlight(s,start,lane),controller=stairAscent(),gate={blocks:()=>false},tick=controls(geo,map,actor,controller,pos,facing(s,dir),gate)
 let time=0,locked=false,landed=false,frames=0,crossings=0,contact=0,depth=0,movingFoot=0,side=0,distance=0,yawTravel=0,prevYaw=facing(s,dir)
 actor.root.rotation.y=gotHeading(s,dir)
 for(let i=0;i<Math.round(.4*hz);i++)tick(1/hz,time+=1/hz,new Set)
 for(let i=0;i<Math.ceil((s.length+6)*hz);i++){
   const dt=style==='irregular'?(i%2?.018:.051):1/hz,keys=new Set()
   if(!locked)keys.add('KeyW')
   else if(style!=='none'){keys.add((i%6<3)?'KeyA':'KeyD');keys.add('KeyS');if(style==='camera')keys.add('ArrowRight')}
   if(style==='camera'&&i===Math.round(.4*hz)){
     assert(controller.active);const paused=pos.clone();gate.paused=true;tick(dt,time,new Set());tick(0,time,new Set());gate.paused=false
     assert(controller.active&&pos.equals(paused),'pause or no-input cancelled the flight')
     gate.cameraClose=true
   }
   const last=pos.clone(),was=controller.active,r=tick(dt,time+=dt,keys)
   distance+=r.travelled;yawTravel+=Math.abs(wrap(r.yaw-prevYaw));prevYaw=r.yaw
   if(was){
     assert((pos.y-last.y)*dir>=-.00001,'reversed elevation while locked')
     const lateral=(pos.x-last.x)*s.dz-(pos.z-last.z)*s.dx
     if(!lane)assert(Math.abs(lateral)<.003,'side key strayed from flight')
     assert(Math.abs(wrap(r.heading-gotHeading(s,dir)))<1e-7,'movement/camera input turned the actor')
   }
   if(controller.active)locked=true
   if(locked&&was){
     assert(actor.root.position.equals(pos),'a hop or render-only root lift was introduced')
     actor.root.updateMatrixWorld(true)
     const world=boots.map(b=>b.bone.getWorldPosition(V())),sep=(world[0].x-world[1].x)*dir*s.dx+(world[0].z-world[1].z)*dir*s.dz
     const low=boots.map(b=>Math.min(...b.tread.map(v=>{const q=v.clone().applyMatrix4(b.bone.matrixWorld);return q.y-map.floor(q.x,q.z,true,pos.y)})))
     const gap=Math.min(...low),now=sep>.09?1:sep<-.09?-1:0
     if(now){if(now!==side&&side)crossings++;side=now}
     if(r.footfall)movingFoot++
     if(Math.abs(gap)<.027)contact++
     depth=Math.max(depth,-gap);frames++
   }
   if(locked&&!controller.active){landed=true;break}
 }
 const name=[s.count,dir,hz,style].join('/')
 assert(locked&&landed&&Math.abs(pos.y-(dir===1?s.h:s.base))<.015,'own landing '+name)
 assert(distance>=Math.abs((dir===1?1:0)-start)*s.length-.005,'skipped distance '+name)
 if(style==='camera')assert(yawTravel>1,'camera stopped turning during flight')
 assert(crossings>=4&&movingFoot>=3&&contact>=.53*frames&&depth<.035,'alternating steps and real sole contact '+name)
 // A new side step on the actual flat landing must take effect immediately,
 // not leak into a continuing stair lock or start a downhill one.
 const before=pos.clone()
 for(let i=0;i<Math.ceil(.3*hz);i++)tick(1/hz,time+=1/hz,new Set(['KeyD']))
 assert(!controller.active&&pos.distanceTo(before)>.045,'flat landing failed to release movement')
}
for(const hz of [30,60])for(const dir of [1,-1])for(const style of ['alternating','camera','none'])await stairRun(army,flight,dir,hz,style)

// Ascend AND descend each real stone stair (including unequal short/long
// treads); the observatory's authored narrow U shares a crossover, not a
// bypass. Never snap through a new wall even when diagonal inputs are held.
let autoFlights=0
for(const map of maps){
 const routes=[...new Set([...map.tiles.values()].flatMap(t=>climbableFlights(t)))].filter(s=>s.ruinMetal||map.steps.includes(s))
 for(const dir of [1,-1])for(const s of routes){
   const p=onFlight(s,dir===1?.07:.93),before=p.clone(),request=V().set(dir*s.dx,0,dir*s.dz)
   map.walk(p,.035*request.x,.035*request.z);const c=stairAscent()
   assert(onStair(map,p)&&c.begin(map,p,before,request),'actual flight did not start '+[map.area.id,s.x,s.z,dir])
   let n=0,metres=0
   while(c.active&&n++<Math.ceil(s.length*100+300)){
     const previous=p.clone(),v=c.advance(1/60,map,p,()=>false)
     assert(v&&(p.y-previous.y)*dir>=-.04,'unexpected reversal');metres+=v.metres
   }
   let last=s
   if(dir===1)while(last.next)last=last.next
   else for(let prev;prev=routes.find(r=>r.next===last||r.next?.flat&&r.next.next===last);)last=prev
   assert(!c.active&&Math.abs(p.y-(dir===1?last.h:last.base))<.03,'released away from landing '+[map.area.id,s.x,s.z,dir,p.y,last.base,last.h])
   assert(metres>=s.length*.88,'skipped authored staircase');autoFlights++
 }
}
assert(autoFlights>=340,'not enough real in-game flights tested both ways')
for(const dir of [1,-1]){
 const c=stairAscent(),p0=onFlight(flight,.5),p1=p0.clone(),request=V().set(dir*flight.dx,0,dir*flight.dz),progress=p=>(p.x-p0.x)*request.x+(p.z-p0.z)*request.z
 army.walk(p1,.035*request.x,.035*request.z)
 assert(c.begin(army,p1,p0,request))
 for(let i=0;i<90&&c.active;i++)c.advance(1/60,army,p1,(x,z)=>progress({x,z})>.12)
 assert(!c.active&&progress(p1)<=.120001,'guard was bypassed / locked after rejection')
 assert(!c.begin(army,p1,p0,request),'immediately retried a rejected flight')
 c.observe(army,p1,V());c.cancel();assert(!c.matches(army,p1))
}
const c=stairAscent(),lateral=onFlight(flight,.5),ls=lateral.clone();army.walk(lateral,.035*flight.dz,-.035*flight.dx);assert(!c.begin(army,lateral,ls,V().set(flight.dz,0,-flight.dx)),'sideways motion acquired stair lock')
// User input has two front doors (keyboard and touch); both share this guard.
const play=await readFile(new URL('./dist/play.js',import.meta.url),'utf8'),a=play.indexOf('  function fieldAction(name){'),b=play.indexOf('  field.onclick=',a)
assert(a>=0&&b>a)
const calls=[],guard=new Function('calls',`const duel={active:false},fieldLocked=()=>true,release=()=>calls.push('release'),trip={},campaign=trip,partyTalk=()=>calls.push('party'),open=n=>calls.push(n),pickFloor=()=>calls.push('lift'),crossBridge=()=>calls.push('bridge'),pass=()=>calls.push('pass'),interact=()=>calls.push('interact');${play.slice(a,b)};return fieldAction`)(calls)
for(const k of ['party','lift','bridge','pass','interact'])guard(k)
assert.deepEqual(calls,[],'interaction side effects during compulsory ascent');guard('gear');guard('deck');assert.deepEqual(calls,['release','gear','release','deck'])
console.log(`Automatic stairs: ${autoFlights} real stair runs; both ways, mirrored input at 30/60Hz, alternating feet, tread contacts, independent camera and active guard.`)

const riskStart=game.indexOf("      let footDistance=0,stairFrame=false"),riskEnd=game.indexOf('      hero.root.position.copy(player)',riskStart)
const riskCode=game.slice(riskStart,riskEnd)
assert(riskStart>=0&&riskCode.includes('stairFrame||=')&&riskCode.includes('play.walk(player,yaw,!stairFrame&&!vista&&!paused()?footDistance:0)'),'stairborne distance risk gate')
assert(riskCode.includes('trip.fieldContact(player,yaw,fieldTime+=dt)'),'visible scripted guard must remain evaluated')
// Roof/ordinary flat and ramps do not count as a stair, even when sharing a tile.
assert(!onStair(army,V().set(flight.x+.29*flight.dx,flight.h,flight.z+.29*flight.dz)))

const go=game.indexOf("    function go(area,pos,facing,name,method='atlas'){")
assert(go>=0&&game.slice(go,go+170).includes('if(climbStairs.active)'),'atlas bypasses compulsory ascent')

// Use the actual exceptional cellar geometries, large lateral start and slow
// frames. Natural alternating feet, not staged bound contacts, now govern.
const wine=cellarFloor(regions[9]),long=wine.steps.filter(s=>s.length>=80&&s.count>=300).sort((a,b)=>b.count-a.count)
assert.deepEqual(long.map(s=>s.count),[336,308])
const lowerGate=wine.arches.find(e=>e.gate?.id===87&&e.stair)?.gate
assert(lowerGate&&!lowerGate.open,'real closed lower landing on the 336-tread wine flight')
{
 const s=long[0],before=onFlight(s,.15),p=before.clone(),c=stairAscent(),w=V().set(-s.dx,0,-s.dz)
 wine.walk(p,.035*w.x,.035*w.z);assert(c.begin(wine,p,before,w))
 for(let i=0;c.active&&i<2000;i++)c.advance(1/60,wine,p,()=>false)
 assert(!c.active&&p.y>s.base&&p.y<s.base+.5,'closed lower gate must release control at a real supported point before it')
 const old=p.clone(),back=V().set(s.dx,0,s.dz)
 wine.walk(p,.035*back.x,.035*back.z);assert(c.begin(wine,p,old,back),'blocked player cannot retreat uphill')
}
lowerGate.open=true // second case: the same physical door after it has been opened
for(const s of long)for(const dir of [1,-1])await stairRun(wine,s,dir,30,'irregular',s.count===336?2.6:-2.6,.49)
console.log('Actual 308/336-tread cellar runs: both directions, alternating soles, slow frames, shut lower door stops and permits retreat, open door reaches the landing.')

// Confirm actual pagehide/Continue wiring and both directions at 30/60 Hz.
await (await import('./test-stair-continue.mjs')).checkStairContinue(controls)
