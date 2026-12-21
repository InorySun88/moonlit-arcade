// The in-game LOD uses the approved model. Only the blink and breathing are baked.
// Walk, run and card timing belong to the game's shared motion code.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {gzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js'
import {T} from './rig.mjs'
import {join} from '../../../../dist/geometry.js'
import {build} from './tsubaki.mjs'
import {outlet,d} from './hands.mjs'
import {lashLength} from './lash.mjs'

process.chdir(import.meta.dirname)
await reduce.ready
const {scene,animations,paint}=build({field:true})
const model=new T.Group(),batches=new Map(),textures=new Map()
model.name=scene.name
model.add(...scene.children.slice())
const lash=model.getObjectByName('KaeritogeCurve')
const solved=new Set(lash.children.map(j=>j.uuid))
model.traverse(b=>{if(b.isBone&&/(Thigh|Knee|Foot)$/.test(b.name))solved.add(b.uuid)})
const [idle]=animations
idle.tracks=idle.tracks.filter(t=>!solved.has(t.name.split('.')[0]))
model.animations=[idle.optimize()]
model.updateMatrixWorld(true)
let triangles=0
for(const mesh of model.children.slice()){
  if(!mesh.isMesh)continue
  const g=mesh.geometry,{position,normal}=g.attributes
  // Simplifying the straight bind mesh creates long chords across the curled turns.
  if(mesh.name==='Kaeritoge_Lash'){triangles+=g.index.count/3;continue}
  const face=/^(Face|Lid)_/.test(mesh.name)
  const target=3*Math.max(32,Math.round(g.index.count*(face?.42:.16)/3))
  const [idx]=reduce.simplifyWithAttributes(g.index.array,position.array,3,normal.array,3,
    [.006,.006,.006],null,Math.min(g.index.count,target),.009,['Permissive'])
  const [remap,count]=reduce.compactMesh(idx)
  const compact=a=>{
    const n=a.itemSize,out=new a.array.constructor(n*count)
    for(let i=0;i<remap.length;i++)if(remap[i]<count)
      for(let j=0;j<n;j++)out[remap[i]*n+j]=a.array[i*n+j]
    return new T.BufferAttribute(out,n)
  }
  g.setIndex(Array.from(idx))
  for(const [key,a] of Object.entries(g.attributes))g.setAttribute(key,compact(a))
  for(const key in g.morphAttributes)g.morphAttributes[key]=g.morphAttributes[key].map(compact)
  triangles+=idx.length/3
  // Keep moving panels, fingers and first-person sleeves in separate draws.
  if(mesh.morphTargetInfluences)continue
  const group=/^(Skirt|Turnback|Fold)/.test(mesh.name)?'skirt':/^(Sleeve|Cuff|Kaeritoge)/.test(mesh.name)?'arms':'body'
  const key=group+'_'+mesh.material.name
  if(!batches.has(key))batches.set(key,[])
  batches.get(key).push(mesh)
}
for(const [key,meshes] of batches){
  meshes[0].name=key
  meshes[0].geometry=join(meshes.map(m=>m.geometry))
  for(const other of meshes.slice(1))other.removeFromParent()
}
for(const [material,name] of paint){
  if(!textures.has(name)){
    const map=new T.Texture()
    map.flipY=false
    map.colorSpace=T.SRGBColorSpace
    textures.set(name,map)
  }
  material.map=textures.get(name)
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tsubaki-field-'))
function jpeg(name,size){
  const src=(['face','hair','velvet'].includes(name)?'':'../studies/')+name+'.png'
  const jpg=path.join(tmp,name+'.jpg')
  execFileSync('/usr/bin/sips',['-Z',String(size),'-s','format','jpeg','-s','formatOptions','87',src,'--out',jpg])
  const data='data:image/jpeg;base64,'+fs.readFileSync(jpg,'base64')
  fs.unlinkSync(jpg)
  return data
}
model.userData={outlet:outlet.clone().multiplyScalar(.01).toArray(),axis:d.toArray(),length:lashLength*.01,portrait:jpeg('e01-calm',192)}
const json=model.toJSON()
for(const [name,map] of textures)json.images.find(i=>i.uuid===map.source.uuid).url=jpeg(name,name==='face'?896:512)
fs.rmdirSync(tmp)
for(const {data} of json.geometries){
  for(const [name,a] of Object.entries(data.attributes)){
    const scale=name==='normal'||name==='color'?1000:10000
    a.array=a.array.map(n=>Math.round(n*scale)/scale)
  }
  for(const a of Object.values(data.morphAttributes||{}).flat())a.array=a.array.map(n=>Math.round(n*10000)/10000)
}
// Stable ids keep the game package byte-identical on a repeat export.
const ids=new Map()
const bytes=gzipSync(JSON.stringify(json).replace(/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/gi,id=>{
  if(!ids.has(id))ids.set(id,'00000000-0000-4000-8000-'+String(ids.size+1).padStart(12,'0'))
  return ids.get(id)
}),{level:9})
fs.writeFileSync('../../../../dist/art/tsubaki.bin',bytes)
console.log({triangles,draws:json.geometries.length,textures:textures.size,bytes:bytes.length})
