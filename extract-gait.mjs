// The cast keeps the original shared performance across changes of the player's rig.
// node extract-gait.mjs --check                 verify the pinned shared take
// node extract-gait.mjs --from=Yinling-Field.glb [--check]   original solver-space export
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {createYinling} from './dist/yinling.js'
import {hairName} from './dist/yinling-model.js'

const root=new URL('./',import.meta.url),output=new URL('dist/locomotion-data.js',root)
// Speeds the two clips were authored for, in metres per second.
const takes={Walk:1.69,Run:4.15}
// Outsole of the approved boot about its ankle: forward and down, in metres.
export const outsole=[[-.0197,.10989],[.1375,.11012],[.1509,.11002],[.1855,.10962],[.1954,.10936],[.2047,.10896],
  [.2132,.10835],[.2211,.10753],[.2278,.1066],[.2313,.10584],[.2334,.10507],[.2358,.10259]]

export function checkGait(){
  const sha=createHash('sha256').update(readFileSync(output)).digest('hex')
  assert.equal(sha,'0c295ef139dda2af04ca1716c847df42d16c62af8aa1825d87eb32259bb1d540','Review the shared gait before updating its pin')
}

export async function extract(path){
  globalThis.self??=globalThis
  const images=globalThis.createImageBitmap
  globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}})
  const file=readFileSync(path)
  const {scene,animations}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
  globalThis.createImageBitmap=images
  const bones={},mixer=new T.AnimationMixer(scene)
  scene.traverse(o=>{if(o.isBone)bones[o.userData.name||o.name]=o})
  const joints=[]
  // Legs are solved again for every character. Hair belongs to each model and never streams.
  createYinling(null).rig.traverse(o=>{if(o.isBone&&!/ (thigh|shin|foot)$/.test(o.name)&&!hairName.test(o.name))joints.push(o.name)})
  assert(joints.every(name=>bones[name]),'The export and the solver name their bones alike')
  const clips={}
  for(const [name,speed] of Object.entries(takes)){
    const clip=animations.find(a=>a.name===name),frames=Math.round(clip.duration*60)
    assert(Math.abs(clip.duration-frames/60)<1e-5&&clip.tracks.every(t=>t.times.length===frames+1),name+' has a key on every frame')
    mixer.stopAllAction();mixer.clipAction(clip).play()
    const pelvis=[],turns=[],feet=[],p=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler()
    for(let i=0;i<frames;i++){
      mixer.setTime(i/60);scene.updateMatrixWorld(true)
      pelvis.push(...bones.pelvis.position.toArray())
      for(const joint of joints)turns.push(...bones[joint].quaternion.toArray())
      for(const side of ['right','left']){
        const foot=bones[side+' foot'];foot.getWorldPosition(p);e.setFromQuaternion(foot.getWorldQuaternion(q),'YXZ')
        assert(Math.abs(e.z)<.01,name+' boots do not roll sideways')
        const sole=Math.max(...outsole.map(([z,y])=>y*Math.cos(e.x)+z*Math.sin(e.x)))
        feet.push(p.x,p.z,p.y-sole,e.x,e.y)
      }
    }
    // The stage floor sits a millimetre under the boots.
    for(const side of [0,5]){
      const lifts=Array.from({length:frames},(_,i)=>feet[i*10+side+2]),floor=Math.min(...lifts)
      for(let i=0;i<frames;i++)feet[i*10+side+2]-=floor
    }
    clips[name]={frames,speed,pelvis,turns,feet}
  }
  return {joints,clips}
}
const base64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')
export function source({joints,clips}){
  let out='// Generated from Yinling-Field.glb by extract-gait.mjs. Do not edit.\n'
  out+='export const joints='+JSON.stringify(joints)+'\nexport const outsole='+JSON.stringify(outsole)+'\nexport const clips={\n'
  for(const [name,{frames,speed,pelvis,turns,feet}] of Object.entries(clips))
    out+=`  ${name}:{frames:${frames},speed:${speed},\n    pelvis:'${base64(Float32Array.from(pelvis))}',\n    feet:'${base64(Float32Array.from(feet))}',\n    turns:'${base64(Int16Array.from(turns,x=>Math.round(x*32767)))}'},\n`
  return out+'}\n'
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const file=process.argv.find(a=>a.startsWith('--from='))?.slice(7)
  if(!file){checkGait();console.log('Shared gait unchanged. Regeneration requires --from=<solver-space GLB>.');process.exit(0)}
  const text=source(await extract(file))
  if(process.argv.includes('--check'))assert.equal(readFileSync(output,'utf8'),text,'Yinling walks differently now. Run extract-gait.mjs')
  else{writeFileSync(output,text);console.log('dist/locomotion-data.js',(text.length/1024).toFixed(1)+' KB')}
}
