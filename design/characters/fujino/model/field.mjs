// No arguments bakes Fujino. Pass the Juzo model directory to bake his three field clips.
// The game already ships Three's ObjectLoader. Only this offline build needs the mesh simplifier.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import * as T from '../../../../dist/vendor/three.js'
import {join} from '../../../../dist/geometry.js'

const juzo=!!process.argv[2],id=juzo?'juzo':'fujino'
const dir=juzo?path.resolve(process.argv[2]):import.meta.dirname
const model=path.join(dir,id+'.mjs')
const {build}=await import(model)
const {MeshoptSimplifier:reduce}=await import(createRequire(model).resolve('three/addons/libs/meshopt_simplifier.module.js'))
const temp=fs.mkdtempSync(path.join(os.tmpdir(),id+'-field-'))
process.chdir(juzo?temp:dir)
await reduce.ready
const {scene,animations,paint}=build({writeMetal:false})
scene.animations=juzo?[animations[0],animations[3],animations[1]]:[animations[0].optimize()]
if(juzo){
  assert.deepEqual(scene.animations.map(a=>a.name),['Carry','Volley','Unarmed'])
  fs.unlinkSync('Juzo.sculta')
  process.chdir(dir)
}
const batches=new Map()
let triangles=0,draws=0
scene.traverse(mesh=>{
  if(!mesh.isMesh)return
  const g=mesh.geometry,{position,normal}=g.attributes
  const fraction=mesh.name.startsWith('Portrait')?.38:juzo?(mesh.isSkinnedMesh?.108:.144):mesh.isSkinnedMesh?.135:.17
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
    return new T.BufferAttribute(values,n)
  }
  g.setIndex(Array.from(indices))
  for(const [key,a] of Object.entries(g.attributes))g.setAttribute(key,compact(a))
  for(const key in g.morphAttributes)g.morphAttributes[key]=g.morphAttributes[key].map(compact)
  // Keep animated eyelids, fingers and the sword's rigid attachment distinct.
  if(mesh.isSkinnedMesh&&!mesh.morphTargetInfluences){
    if(!batches.has(mesh.material))batches.set(mesh.material,[])
    batches.get(mesh.material).push(mesh)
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
  if(mesh.material.transparent)mesh.material.depthWrite=false
})
const images=new Map()
for(const [material,name] of paint){
  if(!images.has(name)){
    const map=new T.Texture()
    map.colorSpace=T.SRGBColorSpace
    map.flipY=false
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
for(const [name,map] of images){
  const study=juzo?/^[ac]\d\d-/.test(name):!['hair','face','brocade'].includes(name)
  const input=(study?'../studies/':'')+name+'.png'
  const jpg=path.join(temp,name+'.jpg')
  const size=name==='face'?'896':!juzo?'512':['materials','textiles','walnut'].includes(name)?'640':'384'
  execFileSync('/usr/bin/sips',['-Z',size,'-s','format','jpeg','-s','formatOptions','86',input,'--out',jpg])
  json.images.find(i=>i.uuid===map.source.uuid).url='data:image/jpeg;base64,'+fs.readFileSync(jpg,'base64')
  fs.unlinkSync(jpg)
}
fs.rmdirSync(temp)
const bytes=gzipSync(JSON.stringify(json),{level:9})
fs.writeFileSync(path.resolve(import.meta.dirname,'../../../../dist/art/awakening',id+'.bin'),bytes)
console.log({triangles,draws,textures:images.size,bytes:bytes.length})
