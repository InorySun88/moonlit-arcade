// Walk the shipped Yinling model over every kind of flight in the castle, plus stops,
// reversals and corners on real maps. Stairs may change her footwork, never her speed.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {readSkeleton,measureBoot} from './dist/locomotion.js'
import {ascentFacing} from './dist/stair-gait.js'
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

// Army camp #12→#84. Exercise production move(), render facing and floor support,
// not a hand-coded diagonal. No game test hooks or browser are needed in CI.
const game=await readFile(new URL('./dist/game.js',import.meta.url),'utf8')
const body=(start,end)=>{
  const a=game.indexOf(start),b=game.indexOf(end,a+1)
  assert(a>=0&&b>a,'campaign controller fixture: '+start)
  return game.slice(a,b)
}
const movement=body('  function move(dt){','  // Neither the boots nor the camera')
const footprint=body('  function flightAt(s,margin)','  // Ease in over the lip')
const support=body('  function groundOffset(dx,dz','  let altarTurn=')
const renderFacing=body('    const viewHeading=','    const tilt=onFoot?nod')
const controls=new Function('G','map','hero','faceAscent','player','initialYaw',`
  const {V,min,max,cos,sin,PI,clamp,lerp,fade}=G,wrap=a=>Math.atan2(sin(a),cos(a)),response=(dt,n)=>1-Math.exp(-dt*n)
  const view='walk',standModel=false,demo=null,tour=false,ride=null,staged=false,vista=null,trip={active:true},sprint=false
  const velocity=V(),stick={x:0,z:0},blocksStep=()=>false,upperPitch=()=>1.51,leaveLookout=()=>{}
  let walkSpeed=0,intent=0,turn=0,climbSide=null,entrance=null,portrait=false,pitch=0,yaw=initialYaw,heading=PI-yaw,held=new Set
  const active=key=>held.has(key)?1:0,forward=()=>V(sin(yaw),0,-cos(yaw)),right=()=>V(cos(yaw),0,sin(yaw))
  ${footprint}${movement}${support}
  return (dt,time,inputs)=>{
    held=inputs;climbSide=null;move(dt)
    ${renderFacing}
    hero.pose(time,dt,walkSpeed,turn,0,0,support,walkSpeed?intent:0)
    return {heading,yaw,speed:walkSpeed}
  }`)
const geo=await import('./dist/geometry.js'),army=maps[0]
const flight=army.steps.find(s=>s.count===28&&Math.abs(s.x+38.52)<.001&&Math.abs(s.z+364.8)<.001)
assert(flight,'army-camp 28-tread flight')
const fixed=1/30,forwardYaw=Math.atan2(flight.dx,-flight.dz)
async function traversal(kind,interval=6,raw=false){
  const gltf=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
  const actor=playableYinling(gltf,()=>new Promise(()=>{})),model=actor.root.getObjectByName('Yinling playable model')
  const sk=readSkeleton(model),labels=['left foot','right foot'],feet=labels.map(n=>sk.bones[n])
  const soles=feet.map((f,i)=>measureBoot(model,f,sk.bind[labels[i]],0,true).tread.map(([z,h,x])=>V().set(x,-h,z).multiplyScalar(.01)))
  const f=kind==='down'?.83:kind==='exit'?.83:.08,pos=actor.root.position
  pos.set(flight.x-(1-f)*flight.length*flight.dx,flight.base+f*(flight.h-flight.base),flight.z-(1-f)*flight.length*flight.dz)
  const yaw=forwardYaw+(kind==='down'?Math.PI:0),tick=controls(geo,army,actor,raw?(_,h)=>h:ascentFacing(),pos,yaw)
  actor.root.rotation.y=Math.PI-yaw
  for(let i=0;i<24;i++)tick(fixed,i*fixed,new Set)
  let cross=0,travel=0,advance=0,deep=0,grounded=0,last=[[],[]],maxSep=0
  const slips=[],track=[],h=V(),l=V(),r=V()
  for(let i=0;i<127;i++){
    const keys=new Set,side=(Math.floor(i/interval)%2?'KeyD':'KeyA')
    if(i<(kind==='exit'?110:78))keys.add('KeyW')
    if(kind==='alternate'||kind==='down'){if(i<78)keys.add(side)}
    if(kind==='exit'&&i>=7&&i<31)keys.add(side)
    if(kind==='diagonal'&&i<53)keys.add('KeyD')
    if(kind==='reverse'&&i>=27&&i<78){keys.delete('KeyW');keys.add('KeyS')}
    if(kind==='camera'&&i<78)keys.add(Math.floor(i/interval)%2?'ArrowRight':'ArrowLeft')
    const from=pos.clone(),state=tick(fixed,(i+24)*fixed,keys),angle=actor.root.rotation.y
    actor.root.updateMatrixWorld(true);feet[0].getWorldPosition(l);feet[1].getWorldPosition(r)
    track.push([pos.x,pos.y,pos.z,state.yaw,state.heading,angle,state.speed,l.y,r.y])
    if(i<12||i>=78)continue
    const sep=(l.x-r.x)*Math.cos(angle)-(l.z-r.z)*Math.sin(angle)
    cross+=sep<0;maxSep=Math.max(maxSep,sep);advance+=Math.hypot(pos.x-from.x,pos.z-from.z);travel+=pos.y-from.y
    let low=Infinity
    for(const [j,foot] of feet.entries()){
      const deltas=[],next=[]
      for(const [k,point] of soles[j].entries()){
        h.copy(point).applyMatrix4(foot.matrixWorld)
        const d=h.y-army.floor(h.x,h.z,true,pos.y)
        low=Math.min(low,d)
        if(Math.abs(d)<.015){next[k]=[h.x,h.z];if(last[j][k])deltas.push(Math.hypot(h.x-last[j][k][0],h.z-last[j][k][1]))}
      }
      if(deltas.length){deltas.sort((a,b)=>a-b);slips.push(deltas[Math.floor(deltas.length/2)])}
      last[j]=next
    }
    deep=Math.max(deep,-low);grounded+=low<.02
  }
  return {cross,maxSep,advance,travel,grounded,deep,slips,track}
}
for(const interval of [5,6,9]){
  const v=await traversal('alternate',interval)
  assert(v.advance>2&&v.travel>1.4&&v.maxSep>.08&&v.cross===0,`rapid ${interval}/30 s: ${v.cross}/66 frames with crossed ankles`)
  assert(v.grounded>=62&&v.deep<.015&&v.slips.length>45,'tread contact/penetration')
  const slip=v.slips.sort((a,b)=>a-b)[Math.floor(v.slips.length*.95)]
  assert(slip<.035,'same sole contacts slid '+(100*slip).toFixed(1)+' cm/frame')
}
for(const kind of ['straight','diagonal','reverse','down','camera','exit']){
  const v=await traversal(kind),unfiltered=await traversal(kind,6,true)
  if(kind==='exit'){
    for(const [i,row] of v.track.entries())assert.deepEqual(row.slice(0,5),unfiltered.track[i].slice(0,5),'exit movement or camera changed')
    assert(v.track[100][1]>=flight.h-.01,'never reached the landing')
    assert.equal(v.track[110][5],v.track[110][4],'stayed locked past the landing')
  }else assert.deepEqual(v.track,unfiltered.track,`${kind}: non-target movement, yaw or pose changed`)
}
console.log('Army-camp climb: 3 rapid W+A/D cadences on the actual walk controller/GLB; contacts, natural turns, descent, exit and stops retained.')
