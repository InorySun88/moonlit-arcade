// Walk the shipped Yinling model over every kind of flight in the castle, plus stops,
// reversals and corners on real maps. Stairs may change her footwork, never her speed.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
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
const bones={},names=['pelvis','right foot','left foot'],dt=1/60
hero.root.getObjectByName('Yinling playable model').children[0].traverse(o=>{if(o.isBone)bones[o.userData.name||o.name]=o})
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const reach=(h,x,z)=>Math.abs(h)<Math.max(.8,1.25*Math.hypot(x,z))?h*100:0
// Contact points of the approved boot in the ankle's frame.
const sole=[[-.017,.11],[.06,.108],[.11,.107],[.165,.1065],[.218,.106]].map(([z,y])=>V().set(0,-y,z))
let time=0
function sample(floor){
  hero.root.updateMatrixWorld(true)
  const r={};for(const n of names)r[n]=bones[n].getWorldPosition(V())
  r.low=['right foot','left foot'].map(n=>Math.min(...sole.map(s=>{
    const q=s.clone().applyMatrix4(bones[n].matrixWorld),gap=q.y-floor(q.x,q.z)
    return gap<-.4?0:gap // the raised deck beside a stairwell is a wall, not a tread
  })))
  return r
}
const jolt=(a,b,c)=>100*Math.abs(c.pelvis.y-2*b.pelvis.y+a.pelvis.y)

// The depths of tread in the two outer maps, the stage flights and the survey districts.
let flights=0
for(const tread of [.157,.196,.226,.234,.271])for(const speed of [1.69,4.15])for(const dir of [1,-1]){
  const n=36,L=tread*n,H=n*.16,label=[tread,speed,dir>0?'up':'down'].join(' ')
  const ramp=z=>clamp(z/L,0,1)*H,top=(x,z)=>z<=0?0:z>=L?H:Math.min(n,Math.ceil(z/tread-1e-9))*.16
  let z=dir>0?-2.2:L+2.2,v=0,steps=0,sum=0,count=0,landed=0
  const rows=[]
  const ground=(x,d,tr=true)=>{const a=z+dir*d*.01;return reach((tr?top(0,a):ramp(a))-ramp(z),x*.01,d*.01)}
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
    if(speed<2)assert(low<.045,label+': both boots off the stone '+low.toFixed(3))
    if(low<.02)landed++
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
let seed=7,rests=0,frames=0
const random=()=>(seed=seed*16807%2147483647)/2147483647
for(const map of maps)for(let run=0;run<9;run++){
  const s=map.steps[Math.floor(random()*map.steps.length)],k=.2+.6*random(),h=s.h-(s.h-s.base)*k
  p.set(s.x-s.dx*s.length*k,0,s.z-s.dz*s.length*k);p.y=map.floor(p.x,p.z,false,h)
  if(Math.abs(p.y-h)>.3)continue
  let heading=Math.atan2(s.dx,s.dz)+(random()<.5?0:Math.PI),aim=heading,turn=0,want=0,still=0,last,before
  const velocity=V(),goal=V()
  const ground=(x,z,tread=true)=>{
    const c=Math.cos(heading),q=Math.sin(heading),dx=(x*c+z*q)*.01,dz=(z*c-x*q)*.01
    return reach(map.floor(p.x+dx,p.z+dz,tread,p.y)-p.y,dx,dz)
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
      assert(jolt(before,last,now)<10,'body jolt on a turn '+jolt(before,last,now).toFixed(1))
    }
    before=last;last=now
    still=speed<.01?still+1:0
    if(still===60){rests++;assert(now.low.every(h=>h>-.02&&h<.012),'boots off the tread at rest '+now.low)}
  }
}
assert(rests>=10,rests+' stops tested')
console.log(`Stairs: ${flights} straight flights and ${frames} frames of stops, corners and reversals. Boots meet their treads, the body rides level, travel is untouched.`)
