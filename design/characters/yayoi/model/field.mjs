// Same field format as Fujino. The demo drives the bones live from Yinling.
// The game already ships Three's ObjectLoader. Only this offline build needs the mesh simplifier.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js'
import * as T from '../../../../dist/vendor/three.js'
import {join} from '../../../../dist/geometry.js'
import {build} from './yayoi.mjs'
import {checkField} from './check.mjs'

process.chdir(import.meta.dirname)
await reduce.ready
const {scene,paint}=build()
const batches=new Map()
let triangles=0,draws=0
scene.traverse(mesh=>{
  if(!mesh.isMesh)return
  // A transformed Three primitive otherwise serializes only its original constructor parameters.
  if(mesh.geometry.parameters)mesh.geometry=new T.BufferGeometry().copy(mesh.geometry)
  const g=mesh.geometry,{position,normal}=g.attributes
  const fraction=mesh.morphTargetInfluences?.52:mesh.isSkinnedMesh?.154:.25
  const target=Math.min(g.index.count,3*Math.max(24,Math.round(g.index.count*fraction/3)))
  const [indices]=reduce.simplifyWithAttributes(g.index.array,position.array,3,normal.array,3,
    [.006,.006,.006],null,target,.012,['Permissive'])
  const [remap,count]=reduce.compactMesh(indices)
  const compact=a=>{
    const n=a.itemSize,values=new a.array.constructor(count*n)
    for(let i=0;i<remap.length;i++)if(remap[i]<count){
      const j=remap[i]*n
      for(let c=0;c<n;c++)values[j+c]=a.array[i*n+c]
    }
    const out=new T.BufferAttribute(values,n)
    out.name=a.name
    return out
  }
  g.setIndex(Array.from(indices))
  for(const [key,a] of Object.entries(g.attributes))g.setAttribute(key,compact(a))
  for(const key in g.morphAttributes)g.morphAttributes[key]=g.morphAttributes[key].map(compact)
  // Keep animated eyelids, fingers and the astrolabe's moving parts distinct.
  if(!mesh.morphTargetInfluences){
    const key=mesh.name.startsWith('Skirt_')?mesh.name:mesh.parent.name+'_'+mesh.material.name
    if(!batches.has(key))batches.set(key,[])
    batches.get(key).push(mesh)
  }
  triangles+=indices.length/3
})
for(const parts of batches.values()){
  parts[0].geometry=join(parts.map(p=>p.geometry))
  for(const p of parts.slice(1))p.removeFromParent()
}
scene.traverse(mesh=>{
  if(!mesh.isMesh)return
  draws++
  const g=mesh.geometry
  for(const a of Object.values(g.attributes))assert.equal(a.count,g.attributes.position.count)
  for(const a of g.morphAttributes.position||[])assert.equal(a.count,g.attributes.position.count)
  mesh.frustumCulled=false
})
const images=new Map()
for(const [material,name] of paint){
  if(!images.has(name)){
    const map=new T.Texture()
    map.colorSpace=T.SRGBColorSpace
    map.flipY=false
    map.wrapS=map.wrapT=T.RepeatWrapping
    images.set(name,map)
  }
  material.map=images.get(name)
}
const json=scene.toJSON()
for(const geo of json.geometries){
  const {attributes,morphAttributes}=geo.data
  for(const [key,a] of Object.entries(attributes)){
    const scale=key==='normal'||key==='color'?1000:10000
    a.array=a.array.map(x=>Math.round(x*scale)/scale)
  }
  for(const a of morphAttributes?.position||[])a.array=a.array.map(x=>Math.round(x*10000)/10000)
}
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'yayoi-field-'))
for(const [name,map] of images){
  const input=name+'.png'
  const jpg=path.join(temp,name+'.jpg')
  execFileSync('/usr/bin/sips',['-Z',name==='face'?'896':'512','-s','format','jpeg','-s','formatOptions','86',input,'--out',jpg])
  json.images.find(i=>i.uuid===map.source.uuid).url='data:image/jpeg;base64,'+fs.readFileSync(jpg,'base64')
  fs.unlinkSync(jpg)
}
fs.rmdirSync(temp)
// ObjectLoader only needs matching IDs. Stable references keep a second build byte-identical.
const ids=new Map()
const data=JSON.stringify(json).replace(/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/gi,key=>{
  if(!ids.has(key))ids.set(key,'00000000-0000-4000-8000-'+ids.size.toString(16).padStart(12,'0'))
  return ids.get(key)
})
const bytes=gzipSync(data,{level:9})
await checkField(scene)
fs.writeFileSync('yayoi.bin',bytes)
console.log({triangles,draws,textures:images.size,bytes:bytes.length})
