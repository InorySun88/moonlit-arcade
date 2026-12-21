// Run with the model directory from #112 (or no argument after both PRs land).
// Use the authored mesh, hand morphs and wrist attachments, never a flattened render.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {gzipSync} from 'node:zlib'
import * as T from '../../../../dist/vendor/three.js'
import {join} from '../../../../dist/geometry.js'

const src=resolve(process.argv[2]||import.meta.dirname),output=resolve(import.meta.dirname,'../../../../dist/art')
const from=createRequire(src+'/package.json'),sharp=from('sharp')
const {MeshoptSimplifier:reduce}=await import(from.resolve('three/addons/libs/meshopt_simplifier.module.js'))
const {build}=await import(src+'/akari.mjs')
await reduce.ready
// The authoring build also writes a Sculta file. Keep that copy out of the game.
const temp=resolve(import.meta.dirname,'../.qa')
mkdirSync(temp,{recursive:true})
process.chdir(temp)
const {scene,paint,R,animations}=build()
// Declare correspondences once. Extra clavicle, elbow-fold and fringe bones stay local.
for(const [b,key] of [[R.pelvis,'pelvis'],[R.spine,'spine'],[R.ribs,'ribs'],[R.neck,'neck'],[R.head,'head'],
  [R.nape,'nape'],[R.waves,'hair'],[R.ends,'ends']])b.userData.motion=key
for(const l of R.limbs)for(const [b,key] of [[l.hip,'thigh'],[l.knee,'shin'],[l.ankle,'foot'],
  [l.arm,'arm'],[l.elbow,'elbow'],[l.hand,'hand'],[l.tail,'tail'],[l.tip,'tip'],[l.strand,'sidelock']])
  b.userData.motion=(l.s<0?'right ':'left ')+key
const batches=new Map()
let triangles=0,draws=0
scene.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,{position,normal}=g.attributes,flex=o.morphTargetInfluences
  const fraction=flex?.41:o.isSkinnedMesh?.13:.24
  const count=Math.min(g.index.count,3*Math.max(30,Math.round(g.index.count*fraction/3)))
  const [index]=reduce.simplifyWithAttributes(g.index.array,position.array,3,normal.array,3,
    [.006,.006,.006],null,count,.009,['Permissive'])
  const [map,n]=reduce.compactMesh(index)
  const compact=a=>{
    const k=a.itemSize,out=new a.array.constructor(n*k)
    for(let i=0;i<map.length;i++)if(map[i]<n){
      for(let j=0;j<k;j++)out[map[i]*k+j]=a.array[i*k+j]
    }
    const attr=new T.BufferAttribute(out,k)
    attr.name=a.name
    return attr
  }
  g.setIndex(Array.from(index))
  for(const [key,a] of Object.entries(g.attributes))g.setAttribute(key,compact(a))
  for(const key in g.morphAttributes)g.morphAttributes[key]=g.morphAttributes[key].map(compact)
  // Parametric primitives would otherwise reload without the applied transforms.
  if(g.parameters)o.geometry=new T.BufferGeometry().copy(g)
  triangles+=index.length/3
  if(/(Palm|Sleeve)_/.test(o.name)||!o.isSkinnedMesh)o.userData.viewArms=true
  if(flex)return
  // Keep first-person arms separate. Never merge the weapons across their two parents.
  const key=[o.parent.name,o.material.name,o.userData.viewArms].join('/')
  if(!batches.has(key))batches.set(key,[])
  batches.get(key).push(o)
})
for(const parts of batches.values()){
  parts[0].geometry=join(parts.map(p=>p.geometry))
  for(const p of parts.slice(1))p.removeFromParent()
}
const maps=new Map()
for(const [mat,name] of paint){
  if(!maps.has(name)){
    const map=new T.Texture()
    map.colorSpace=T.SRGBColorSpace
    map.flipY=false
    maps.set(name,map)
  }
  mat.map=maps.get(name)
}
// Only the authored flourish needs baked keys. Field and combat are driven by the live player.
scene.animations=[animations.find(a=>a.name==='Butterfly').optimize()]
scene.traverse(o=>{if(o.isMesh)draws++})
const json=scene.toJSON()
assert(json.skeletons.length===1&&json.skeletons[0].bones.length===R.bones.length)
for(const {data} of json.geometries){
  const {attributes,morphAttributes}=data
  for(const [k,a] of Object.entries(attributes)){
    if(k==='skinIndex')continue
    const scale=k==='normal'||k==='color'?1000:10000
    a.array=a.array.map(x=>Math.round(x*scale)/scale)
  }
  for(const a of Object.values(morphAttributes||{}).flat())a.array=a.array.map(x=>Math.round(x*10000)/10000)
}
for(const [name,map] of maps){
  const path=src+'/'+(name.includes('-')?'../studies/':'')+name+'.png'
  const w=name==='face'?1024:640
  const jpg=await sharp(path).resize(w,w,{fit:'inside'}).jpeg({quality:87}).toBuffer()
  json.images.find(i=>i.uuid===map.source.uuid).url='data:image/jpeg;base64,'+jpg.toString('base64')
}
await sharp(src+'/../studies/e02-calm.png').resize(160,160).webp({quality:90}).toFile(output+'/akari.webp')
// ObjectLoader uses IDs only for references within this asset. Keep rebuilds deterministic.
const ids=new Map()
const data=JSON.stringify(json,(_,v)=>{
  if(typeof v!=='string'||v.length!==36||!/^[a-f0-9-]{36}$/.test(v))return v
  if(!ids.has(v))ids.set(v,'akari-'+ids.size)
  return ids.get(v)
})
const bytes=gzipSync(data,{level:9})
writeFileSync(output+'/akari.bin',bytes)
console.log({triangles,draws,textures:maps.size,bytes:bytes.length})
