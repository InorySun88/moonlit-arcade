// Use the actual flat-ground locomotion clips loaded by dist/yinling-model.js.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {AnimationMixer,Texture,Quaternion,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

export function loadRig(bytes){
 return new GLTFLoader().register(()=>({
  name:'geometryOnly',loadTexture:()=>Promise.resolve(new Texture())
 })).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
}

export async function yinling(){
 const file=new URL('../../../../../../dist/art/yinling/Yinling-Field.glb',import.meta.url)
 const {scene,animations}=await loadRig(fs.readFileSync(file))
 const mixer=new AnimationMixer(scene),bones={}
 scene.traverse(o=>{if(o.isBone)bones[o.userData.name||o.name]=o})
 // Contact profile from #153's field.html, in centimetres from the ankle.
 const pads=[[-10.989,-1.972],[-11.012,13.751],[-11.002,15.085],[-10.962,18.546],
  [-10.936,19.543],[-10.896,20.467],[-10.835,21.323],[-10.753,22.111],
  [-10.66,22.775],[-10.584,23.133],[-10.507,23.338],[-10.259,23.58]]
 const result={}
 for(const [name,count,speed,support] of [['Walk',56,1.69,[17,50]],['Run',40,4.15,[10,22]]]){
  const clip=animations.find(c=>c.name===name)
  assert(Math.abs(clip.duration-count/60)<1e-6&&clip.tracks.every(t=>t.times.length===count+1))
  mixer.stopAllAction()
  mixer.clipAction(clip).play()
  // Also sample between keys to keep the planted boot stable through heel/toe roll.
  const frames=Array.from({length:count*2},(_,i)=>{
   mixer.setTime(i/120)
   scene.updateMatrixWorld(true)
   const pose={}
   for(const [key,bone] of Object.entries(bones)){
    const p=bone.getWorldPosition(new Vector3()),q=bone.getWorldQuaternion(new Quaternion())
    pose[key]={p:p.toArray(),q:q.toArray(),local:bone.quaternion.toArray()}
    if(key.endsWith(' foot')){
     const m=bone.matrixWorld.elements
     pose[key].low=p.y+.01*Math.min(...pads.map(([y,z])=>m[5]*y+m[9]*z))
    }
   }
   return pose
  })
  for(const side of ['left foot','right foot']){
   // Use original 60 Hz contact keys as zero. Interpolation can briefly dip below them.
   const ground=Math.min(...frames.filter((_,i)=>i%2===0).map(row=>row[side].low))
   for(const row of frames)row[side].lift=Math.max(0,row[side].low-ground)
  }
  result[name]={frames,travel:speed*count/60,support,fps:60}
 }
 return result
}
