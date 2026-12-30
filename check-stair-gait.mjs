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

// The underlying conventional walking/downhill solver above is unchanged.
// Campaign movement now owns rapid ascent, with real multi-tread hops. Drive
// the actual move() block and render it with the shipped GLB, not a scripted
// teleport or a pose manufactured independently of the movement controller.
const {stairAscent,climbableFlights,onStair}=await import('./dist/stair-ascent.js')
const geo=await import('./dist/geometry.js'),army=maps[0]
const game=await readFile(new URL('./dist/game.js',import.meta.url),'utf8')
const body=(start,end)=>{const a=game.indexOf(start),b=game.indexOf(end,a+1);assert(a>=0&&b>a,start);return game.slice(a,b)}
const movement=body('  const stairContext=','  const stairLead=')+body('  function move(dt){', '  // Neither the boots nor the camera')
const controls=new Function('G','map','hero','climbStairs','player','initialYaw','gate',`
 const {V,min,max,cos,sin,PI,clamp,lerp,fade}=G,wrap=a=>Math.atan2(sin(a),cos(a)),response=(dt,n)=>1-Math.exp(-dt*n)
 const currentRoom=map.at(player.x,player.z,player.y)?.id,camera={fov:45}
 const view='walk',standModel=false,demo=null,tour=false,ride=null,duel={active:false},trip={active:true},sprint=false,
 story={open:false},regionLoading={active:false},atPost=()=>false,paused=()=>gate.paused,stopAtPrayerExit=()=>{}
 const velocity=V(),stick={x:0,z:0},blocksStep=gate.blocks,upperPitch=()=>1.51,leaveLookout=()=>{}
 let walkSpeed=0,intent=0,turn=0,vista=null,entrance=null,portrait=false,pitch=0,yaw=initialYaw,heading=PI-yaw,held=new Set
 const active=key=>held.has(key)?1:0,forward=()=>V(sin(yaw),0,-cos(yaw)),right=()=>V(cos(yaw),0,sin(yaw))
 ${body('  function flightAt(s,margin)','  // Ease in over the lip')}${movement}${body('  function groundOffset(dx,dz','  let altarTurn=')}
 return (dt,time,inputs)=>{
   held=inputs;if(gate.cameraClose){portrait='figure';yaw=-heading;gate.cameraClose=false}
   const travelled=move(dt)||0
   hero.root.position.copy(player);hero.root.rotation.y=heading
   const hop=climbStairs.pose
   if(hop){hero.root.position.y+=hop.lift;hero.pose(time,dt,0,0,0,0,null,0);hero.leap(hop)}
   else hero.pose(time,dt,walkSpeed,turn,0,0,support,walkSpeed?intent:0)
   return {travelled,yaw,heading,hop,portrait}
 }`)
const flight=army.steps.find(s=>s.count===28&&Math.abs(s.x+38.52)<.001&&Math.abs(s.z+364.8)<.001)
assert(flight,'army-camp 28-tread flight')
const upper=flight.h,forwardYaw=Math.atan2(flight.dx,-flight.dz),start=()=>V().set(flight.x-.92*flight.length*flight.dx,flight.base+.08*(flight.h-flight.base),flight.z-.92*flight.length*flight.dz)
async function ascentRun(hz,period,flip,pattern='alternating'){
 const a=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
 const actor=playableYinling(a,()=>new Promise(()=>{})),model=actor.root.getObjectByName('Yinling playable model'),sk=readSkeleton(model)
 const boots=['left foot','right foot'].map(n=>({bone:sk.bones[n],tread:measureBoot(model,sk.bones[n],sk.bind[n],0,true).tread.map(([z,h,x])=>V().set(x,-h,z).multiplyScalar(.01))}))
 const pos=start(),controller=stairAscent(),gate={blocks:()=>false,paused:false},tick=controls(geo,army,actor,controller,pos,forwardYaw,gate),step=1/hz,ids=new Set(),contacts=new Set(),air=new Set()
 let time=0,depth=0,cross=0,locked=false,landed=false,progress=0,distance=0,frames=0,last=pos.clone(),cameraTurn=0,priorYaw=forwardYaw
 actor.root.rotation.y=Math.PI-forwardYaw
 for(let i=0;i<Math.round(.8*hz);i++)tick(step,time+=step,new Set())
 for(let i=0;i<Math.round(3.4*hz);i++){
   const elapsed=i/hz,keys=new Set
   if(pattern==='alternating'||elapsed<.22){keys.add('KeyW');keys.add((Math.floor(elapsed/period+1e-7)%2?1:0)^Number(flip)?'KeyD':'KeyA')}
   if(pattern==='interruption'&&elapsed>=.22&&elapsed<.42)keys.clear()
   if(pattern==='interruption'&&elapsed>=.42){keys.add('KeyS');keys.add('KeyA');keys.add('ArrowRight')}
   if(pattern==='interruption'&&i===Math.round(.27*hz)){
      assert(controller.active,'interruption fixture starts on flight')
      const same=pos.clone();gate.paused=true;tick(step,time,new Set);tick(0,time,new Set);gate.paused=false
      assert(controller.active&&pos.equals(same),'input release/pause must preserve active flight')
   }
   const dt=pattern==='jitter'?(i%2?.65:1.35)*step:step
   if(pattern==='interruption'&&i===Math.round(.65*hz))gate.cameraClose=true
   const active=controller.active,state=tick(dt,time+=dt,keys);distance+=state.travelled
   if(pattern==='interruption'&&i===Math.round(.65*hz))assert.equal(state.portrait,'figure','ignored movement key reset independent camera')
   if(active){assert(pos.y>=last.y-1e-6,'locked flight moved downhill');assert(Math.abs((pos.x-last.x)*flight.dz-(pos.z-last.z)*flight.dx)<.035,'lateral input breaks flight')}
   cameraTurn+=Math.abs(wrap(state.yaw-priorYaw));priorYaw=state.yaw;last.copy(pos)
   if(controller.active)locked=true
   if(state.hop){
     const h=state.hop;ids.add(h.sequence);frames++;progress=Math.max(progress,pos.y);actor.root.updateMatrixWorld(true)
     const positions=boots.map(b=>b.bone.getWorldPosition(V())),sep=(positions[0].x-positions[1].x)*Math.cos(state.heading)-(positions[0].z-positions[1].z)*Math.sin(state.heading)
     cross+=sep<0
     const feet=boots.map(b=>Math.min(...b.tread.map(v=>{const w=v.clone().applyMatrix4(b.bone.matrixWorld);return w.y-army.floor(w.x,w.z,true,pos.y)})))
     depth=Math.max(depth,-Math.min(...feet))
     if(h.u>.9995&&Math.min(...feet)<.023)contacts.add(h.sequence)
     if(h.u>.2&&h.u<.8&&h.lift>.055&&Math.min(...feet)>.03)air.add(h.sequence)
   }
   if(locked&&!controller.active){landed=true;assert(Math.abs(pos.y-upper)<.012,'flight released before real upper platform');assert(distance>=flight.length*.9,'traversal skipped distance');assert(!state.hop,'air pose left on landing');break}
 }
 assert(locked&&landed&&frames>30&&ids.size>=6&&time-.8<2.8,'did not complete fast authored multi-step climb')
 assert(cross===0&&depth<.015,`GLB ankle crossing ${cross}, sole penetration ${depth}`)
 assert(contacts.size===ids.size&&air.size===ids.size,`hop contact/true flight ${contacts.size}/${air.size}/${ids.size}`)
 if(pattern==='interruption')assert(cameraTurn>1.6,'camera was locked with movement')
 // After the landing, a deliberate descent immediately uses conventional input.
 // Align the camera in the interruption case only through actual Arrow input;
 // the remaining normal ascents already face uphill.
 if(pattern!=='interruption'){
   const x=pos.clone(),keys=new Set(['KeyS'])
   for(let i=0;i<hz*.65;i++)tick(step,time+=step,keys)
   assert(!controller.active&&pos.y<x.y-.20,'controls failed to return on upper landing')
 }
}
for(const hz of [30,60])for(const period of [1/6,.2,.3])for(const flip of [false,true])await ascentRun(hz,period,flip)
await ascentRun(60,.2,false,'interruption')
await ascentRun(30,.2,true,'jitter')

// Every ordinary stone flight in the actual first two maps and three cellar
// surveys, including different directions, steepnesses, and long multi-cell
// flights, has to reach its OWN landing by legal `map.walk()` substeps.
let autoFlights=0
for(const map of maps){
 const routes=[...new Set([...map.tiles.values()].flatMap(t=>climbableFlights(t)))].filter(s=>s.ruinMetal||map.steps.includes(s))
 for(const s of routes){
   const p=V().set(s.x-.93*s.length*s.dx,s.base+.07*(s.h-s.base),s.z-.93*s.length*s.dz),before=p.clone(),request=V().set(s.dx,0,s.dz)
   map.walk(p,.035*s.dx,.035*s.dz);const c=stairAscent()
   assert(onStair(map,p)&&c.begin(map,p,before,request),'actual flight did not start')
   let n=0,metres=0
   while(c.active&&n++<Math.ceil(s.length*100+300)){
     const previous=p.clone(),v=c.advance(1/60,map,p,()=>false)
     assert(v&&p.y>=previous.y-.04,'unexpected reversal/flight');metres+=v.metres
   }
   let top=s;while(top.next)top=top.next
   assert(!c.active&&Math.abs(p.y-top.h)<.03&&(p.x-top.x)*top.dx+(p.z-top.z)*top.dz>=-.01,'flight ended away from own platform')
   assert(metres>=s.length*.9,'skipped authored stair movement');assert(!onStair(map,p)||map.at(p.x,p.z,p.y)?.step,'ordinary stair footprint leaked onto an upper landing');autoFlights++
 }
}
assert(autoFlights>=170,'not enough actual flights')
// Uphill blocked by the real move resolver: no bypass and no stale compulsory
// state. Downhill, sideways, flat ground and non-stair ramps may not acquire it.
const c=stairAscent(),p0=start(),p1=p0.clone(),up=V().set(flight.dx,0,flight.dz)
army.walk(p1,.035*flight.dx,.035*flight.dz)
assert(c.begin(army,p1,p0,up));const wall=p1.x+.12*flight.dx
for(let i=0;i<90&&c.active;i++)c.advance(1/60,army,p1,(x,z)=>flight.dx*(x-wall)>.000001)
assert(!c.active&&flight.dx*(p1.x-wall)<=.003,'crossed closed traversal guard or stayed locked')
const atStop=p1.clone();assert(!c.begin(army,p1,p0,up),'immediately retried rejected flight');c.observe(army,p1,V());c.cancel();assert(!c.matches(army,atStop))
const down=start(),old=down.clone();army.walk(down,-.035*flight.dx,-.035*flight.dz);assert(!c.begin(army,down,old,V().set(-flight.dx,0,-flight.dz)),'downhill acquired uphill lock')
const lateral=start(),ls=lateral.clone();army.walk(lateral,.035*flight.dz,-.035*flight.dx);assert(!c.begin(army,lateral,ls,V().set(flight.dz,0,-flight.dx)),'sideways acquired uphill lock')
// User input has two front doors (keyboard and touch); both share this guard.
const play=await readFile(new URL('./dist/play.js',import.meta.url),'utf8'),a=play.indexOf('  function fieldAction(name){'),b=play.indexOf('  field.onclick=',a)
assert(a>=0&&b>a)
const calls=[],guard=new Function('calls',`const duel={active:false},fieldLocked=()=>true,release=()=>calls.push('release'),trip={},campaign=trip,partyTalk=()=>calls.push('party'),open=n=>calls.push(n),pickFloor=()=>calls.push('lift'),crossBridge=()=>calls.push('bridge'),pass=()=>calls.push('pass'),interact=()=>calls.push('interact');${play.slice(a,b)};return fieldAction`)(calls)
for(const k of ['party','lift','bridge','pass','interact'])guard(k)
assert.deepEqual(calls,[],'interaction side effects during compulsory ascent');guard('gear');guard('deck');assert.deepEqual(calls,['release','gear','release','deck'])
console.log(`Automatic stairs: ${autoFlights} real stair runs; mirrored 30/60Hz rapid input, air/contacts, camera, interruption, guard, downhill, and two-way interaction controls.`)

const riskStart=game.indexOf("      let footDistance=0,stairFrame=false"),riskEnd=game.indexOf('      hero.root.position.copy(player)',riskStart)
const riskCode=game.slice(riskStart,riskEnd)
assert(riskStart>=0&&riskCode.includes('stairFrame||=')&&riskCode.includes('play.walk(player,yaw,!stairFrame&&!vista&&!paused()?footDistance:0)'),'stairborne distance risk gate')
assert(riskCode.includes('trip.fieldContact(player,yaw,fieldTime+=dt)'),'visible scripted guard must remain evaluated')
// Roof/ordinary flat and ramps do not count as a stair, even when sharing a tile.
assert(!onStair(army,V().set(flight.x+.29*flight.dx,flight.h,flight.z+.29*flight.dz)))

const go=game.indexOf("    function go(area,pos,facing,name,method='atlas'){")
assert(go>=0&&game.slice(go,go+170).includes('if(climbStairs.active)'),'atlas bypasses compulsory ascent')

// Extremely long, continuous wine-cellar flights use a different tread depth.
// A real boot was formerly held 16 cm above nearly every landing because the
// broad airborne toe guard sampled one extra riser. Require real contact at
// EVERY bound, including slow rendering that otherwise skips a 46ms dwell.
const wine=cellarFloor(regions[9]),long=wine.steps.filter(s=>s.length>=80&&s.count>=300).sort((a,b)=>b.count-a.count)
assert.deepEqual(long.map(s=>s.count),[336,308],'exceptional geometry fixtures')
async function longFlight(s,hz,irregular=false,offset=0,f=.07){
 const loaded=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
 const actor=playableYinling(loaded,()=>new Promise(()=>{})),model=actor.root.getObjectByName('Yinling playable model'),sk=readSkeleton(model)
 const feet=['left foot','right foot'].map(n=>({bone:sk.bones[n],tread:measureBoot(model,sk.bones[n],sk.bind[n],0,true).tread.map(([z,h,x])=>V().set(x,-h,z).multiplyScalar(.01))}))
 const p=V().set(s.x-(1-f)*s.length*s.dx+s.dz*offset,s.base+f*(s.h-s.base),s.z-(1-f)*s.length*s.dz-s.dx*offset),yaw=Math.atan2(s.dx,-s.dz)
 const ascent=stairAscent(),gate={blocks:()=>false,paused:false},tick=controls(geo,wine,actor,ascent,p,yaw,gate),dt=1/hz,contact=new Set,air=new Set,hops=new Set
 let t=0,elapsed=0,deep=0,cross=0,entered=false,done=false,previous=p.clone(),distance=0
 actor.root.rotation.y=Math.PI-yaw
 for(let i=0;i<Math.round(.8*hz);i++)tick(dt,t+=dt,new Set)
 for(let i=0;i<Math.ceil((s.length+5)*hz/.8);i++){
   const d=irregular?(i%2?.066:.018):dt,keys=new Set
   if(!entered||elapsed<.22)keys.add('KeyW');else{keys.add('KeyS');keys.add(i%2?'KeyA':'KeyD')}
   const was=ascent.active||onStair(wine,p),state=tick(d,t+=d,keys);elapsed+=d;distance+=state.travelled
   assert(!was||p.y>=previous.y-.035,'long auto flight reversed after input changed');previous.copy(p)
   entered||=ascent.active
   if(state.hop){
     const h=state.hop;hops.add(h.sequence);actor.root.updateMatrixWorld(true)
     const xyz=feet.map(a=>a.bone.getWorldPosition(V())),sep=(xyz[0].x-xyz[1].x)*Math.cos(state.heading)-(xyz[0].z-xyz[1].z)*Math.sin(state.heading)
     cross+=sep<0
     const low=feet.map(a=>Math.min(...a.tread.map(v=>{const q=v.clone().applyMatrix4(a.bone.matrixWorld);return q.y-wine.floor(q.x,q.z,true,p.y)}))),gap=Math.min(...low)
     deep=Math.max(deep,-gap)
     if(h.u>=.9995&&gap<.005)contact.add(h.sequence)
     if(h.u>.2&&h.u<.8&&h.lift>.055&&gap>.03)air.add(h.sequence)
   }
   if(entered&&!ascent.active){done=true;break}
 }
 assert(entered&&done&&Math.abs(p.y-s.h)<.02,'long flight failed its own upper platform')
 assert(hops.size>20&&contact.size===hops.size,`long ${s.count} ${hz}Hz: ${contact.size}/${hops.size} truly planted hops (no floating above a nosing)`)
 assert(air.size===hops.size&&deep<.005&&cross===0,'long stair airborne pose, crossing or sole penetration')
 assert(distance>=(1-f)*s.length&&elapsed<((1-f)*s.length+.28)/4.15+1.2,'long flight failed retained movement/fast timing')
}
for(const s of long){await longFlight(s,30);await longFlight(s,60);await longFlight(s,30,true,s.count===336?2.6:-2.6,.37)}
console.log('Wine-cellar extreme flights: real boot contact on every multi-tread bound, slow-frame support, unchanged ordinary stair behavior.')

// These are inclined timber walkways, not automatic stairs. Sample the shipped
// Field mesh against the plank face, never against map.floor (the bug itself).
const {worldPoint}=await import('./dist/workshop-ruins-paths.js')
const beams=army.curtain.ruins.flights.filter(p=>p.kind==='beam')
assert.deepEqual(beams.map(p=>[p.low.id,p.high.id]),[[786,815],[906,936]])
for(const route of beams)for(const up of [false,true])for(const [hz,reversal] of up?[[30,false]]:[[30,false],[30,true],[60,true]]){
 const [a,b]=route.path.slice(0,2).map(p=>worldPoint(route,...p)),dx=b.x-a.x,dz=b.z-a.z,
   len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,grade=(b.y-a.y)/len,sign=up?1:-1
 const begin=up?a:b,offset=reversal?1.10:.24,pos=V().set(begin.x+sign*ux*offset,begin.y+sign*grade*offset,begin.z+sign*uz*offset)
 const scene=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
 const h=playableYinling(scene,()=>new Promise(()=>{})),boots=h.root.getObjectByName('Boots')
 const p=boots.geometry.attributes.position,indices=[],seen=new Set
 for(let i=0;i<p.count;i++){
   const weights=boots.geometry.attributes.skinWeight,ids=boots.geometry.attributes.skinIndex
   const key=[p.getX(i),p.getY(i),p.getZ(i),...ids.array.subarray(i*4,i*4+4),...weights.array.subarray(i*4,i*4+4)].join(',')
   if(!seen.has(key)){seen.add(key);indices.push(i)}
 }
 const gate={blocks:()=>false,paused:false},climb=stairAscent(),tick=controls(geo,army,h,climb,pos,Math.atan2(sign*ux,-sign*uz),gate)
 const dt=1/hz,w=V();let t=0,n=0,deep=0,float=0,turns=0,buried=0,last=pos.clone()
 for(let i=0;i<Math.round((reversal?.42:16/30)*hz);i++)tick(dt,t+=dt,new Set())
 for(let i=0;i<(reversal?4*hz:140);i++){
   const elapsed=i/hz
   // Downhill, release, uphill, release, downhill again. Preserve the exact
   // input rhythm that exposed a pinned sole under the turning shin.
   const keys=reversal?new Set(elapsed<.35||elapsed>=2.81?['KeyW']:elapsed>=1.48&&elapsed<2.04?['KeyS']:[]):new Set(['KeyW'])
   tick(dt,t+=dt,keys)
   const u=(pos.x-a.x)*ux+(pos.z-a.z)*uz
   assert(!climb.active&&Math.abs(pos.y-(a.y+u*grade))<1e-6,'an inclined plank changed physical travel or entered stair lock')
   if(!reversal&&(up?u>=len-.56:u<=.56))break
   if(u<.48||u>len-.48)continue
   if(reversal&&elapsed>1.48&&elapsed<2.04&&pos.y>last.y+.001)turns++
   last.copy(pos)
   h.root.updateMatrixWorld(true)
   let contact=Infinity
   for(const j of indices){
     // Every real boot vertex, including leg-weighted cuffs and instep,
     // must clear the wearing face. Do not substitute the IK ankle marker.
     boots.getVertexPosition(j,w).applyMatrix4(boots.matrixWorld)
     const y=a.y+grade*((w.x-a.x)*ux+(w.z-a.z)*uz)-.012+.045*Math.hypot(1,grade)
     contact=Math.min(contact,w.y-y)
     if(w.y<y-.03)buried++
   }
   n++;float=Math.max(float,contact);deep=Math.max(deep,-contact)
 }
 assert(n>40&&float<.06&&deep<.025&&buried===0,`beam ${route.low.id} ${up?'up':reversal?'stop/reverse':'down'} ${hz}Hz: ${n} frames, float ${float} / penetration ${deep}m, ${buried} deeply buried vertices`)
 if(reversal)assert(turns>=3,'did not reverse up the wooden incline')
}
console.log('Workshop timber lower inclines: real walking Field boots supported in both directions and repeated 30/60Hz stops and reversals, no stair lock or physical movement change.')
