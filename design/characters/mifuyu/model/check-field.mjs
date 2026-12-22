// The practice model is decimated separately. Exercise that file, the live
// motion controller and the same terrain samples used by the castle renderer.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import * as T from '../../../../dist/vendor/three.js'
import {buildMap} from '../../../../dist/area.js'
import {V,solidKit} from '../../../../dist/geometry.js'
import {portraitMaps} from '../../../../dist/yinling.js'
import data from '../../../../dist/area.json' with {type:'json'}
import parts from '../../../../dist/sculta.json' with {type:'json'}
import {separate} from './tools/crossings.mjs'
import {retarget} from './retarget.mjs'
import {hook,nock} from './archery.mjs'
process.chdir(import.meta.dirname)
let model,surfaces
if(process.argv[2]){
  const {decode}=await import('./tools/measure.mjs')
  const {GLTFLoader}=await import('../../../../dist/vendor/GLTFLoader.js')
  const glb=await decode(process.argv[2],GLTFLoader)
  model=glb.scene;surfaces=glb.parts
}else{
  const json=JSON.parse(gunzipSync(readFileSync('field.bin')))
  json.textures=[];json.images=[]
  for(const m of json.materials)delete m.map
  model=new T.ObjectLoader().parse(json)
}
const maps=Object.fromEntries(portraitMaps.map(k=>[k.split('-').pop(),new T.Texture()]))
const hero=retarget(model,maps,solidKit(parts)),p=hero.root.position
const terrain=buildMap(data),soles=model.getObjectByName('Outsole')||model.getObjectByName('Boots_Oiled_welt'),points=soles.geometry.attributes.position
const probes=Array.from({length:points.count},(_,i)=>i).filter(i=>points.getY(i)<.051)
assert(probes.length>0)
let time=0
function gait(speed,dt,map){
  const a=hero.root.rotation.y,s=Math.sin(a),c=Math.cos(a)
  const ground=map?(x,z,tread=true)=>100*(map.floor(p.x+(x*c+z*s)*.01,p.z+(z*c-x*s)*.01,tread,p.y)-p.y):()=>0
  hero.pose(time+=dt,dt,speed,0,0,0,ground)
  model.updateMatrixWorld(true)
  const min=[Infinity,Infinity],v=V()
  for(const i of probes){
    soles.getVertexPosition(i,v).applyMatrix4(soles.matrixWorld)
    const side=+(points.getX(i)>0)
    min[side]=Math.min(min[side],v.y-(map?map.floor(v.x,v.z,true,p.y):0))
  }
  assert(Math.min(...min)>-.002,'sole through floor '+min)
  return min
}
const dt=1/60
for(const speed of [0,.41,1.69,4.15]){
  let peak=0
  for(let i=0;i<140;i++){
    p.z+=speed*dt
    const low=Math.min(...gait(speed,dt))
    if(surfaces&&i%5===0)separate(surfaces,'level '+speed,time)
    if(i>=40)peak=Math.max(peak,low)
  }
  assert(speed<2?peak<.002:peak>.015&&peak<.08,'walk / run contact '+peak)
}
const stair=terrain.steps.find(s=>s.large&&s.dz===-1)
for(const speed of [1.69,4.15])for(const sign of [1,-1]){
  p.set(stair.x,sign>0?stair.h:stair.base,stair.z+(sign>0?-1:stair.length+1))
  hero.root.rotation.y=sign>0?0:Math.PI
  gait(0,1,terrain)
  let peak=0
  for(let i=0;i<9/(speed*dt);i++){
    terrain.walk(p,0,sign*speed*dt)
    peak=Math.max(peak,Math.min(...gait(speed,dt,terrain)))
    if(surfaces)separate(surfaces,'stairs '+sign*speed,time)
  }
  assert(peak<(speed<2?.01:.14),'stair contact '+peak)
  console.log('Stairs',sign*speed,'m/s, peak flight',Math.round(peak*1000),'mm')
}
const west=terrain.steps.find(s=>s.dx===-1&&s.base===0)
for(let i=0;i<24;i++){
  p.set(west.x+west.length*14.5/west.count,0,west.z)
  p.y=terrain.floor(p.x,p.z,false,west.base)
  hero.root.rotation.y=i*Math.PI/12
  assert(Math.max(...gait(0,1,terrain))<.002,'stationary boot floats at '+i*15)
  if(surfaces)separate(surfaces,'static '+i*15,time)
}
p.setScalar(0);hero.root.rotation.y=0
const bow=model.getObjectByName('Qixue'),wrist=model.getObjectByName('right_hand')
for(const move of ['volley','fan','flurry'])for(const raised of [false,true])for(let i=0;i<=20;i++){
  const pull=i/20
  hero.combat(.25,{family:'bow',motionPose:{family:'bow',weight:1,pull,raised,move,x:0,y:0,aim:0,recoil:0,step:0}})
  if(surfaces){
    model.updateMatrixWorld(true)
    separate(surfaces,move+' raised='+raised+' pull='+pull,.25)
  }
  const limb=model.getObjectByName('Bow')||model.getObjectByName('LimbUpper_Ebony')
  const weight=limb.morphTargetInfluences[limb.morphTargetDictionary.Flex]
  const at=bow.localToWorld(nock(weight).multiplyScalar(.01))
  const pad=wrist.localToWorld(hook.clone().multiplyScalar(.01))
  assert(at.distanceTo(pad)<.002,'combat hand off string '+pull)
}
console.log('Field model passed walk, run, stairs, 24 standing angles, level and raised draws.')
