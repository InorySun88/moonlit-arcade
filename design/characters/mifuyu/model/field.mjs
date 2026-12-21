// Use the same compact ObjectLoader format as Fujino. The game already ships
// this reader. Neither the offline viewer nor this page fetches a second engine.
import fs from 'node:fs'
import sharp from 'sharp'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js'
import * as T from '../../../../dist/vendor/three.js'
import {join} from '../../../../dist/geometry.js'
export async function field(scene,paint){
  await reduce.ready
  const batches=new Map()
  let folds
  let triangles=0,draws=0
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return
    // Parametric Three geometries otherwise serialize their original dimensions,
    // dropping the authored centimetre transform and simplified index.
    if(mesh.geometry.parameters)mesh.geometry=new T.BufferGeometry().copy(mesh.geometry)
    const g=mesh.geometry,{position,normal}=g.attributes
    const fraction=mesh.name.startsWith('Face') ? .37 : g.morphAttributes.position?.length ? .31 : .144
    const target=Math.min(g.index.count,3*Math.max(24,Math.round(g.index.count*fraction/3)))
    // Both walls of a trouser leg need exactly the same collapse map. Two
    // independent simplifications expose the dark lining when a knee bends.
    const outer=mesh.name==='Umanori_Snow_at_dawn'
    const [indices]=mesh.name==='Umanori_Smoked_lining'?[folds]:reduce.simplifyWithAttributes(
      g.index.array,position.array,3,normal.array,3,[.006,.006,.006],null,
      outer?Math.floor(g.index.count*.144)*3:target,.012,['Permissive'])
    if(outer)folds=indices.slice()
    const [remap,count]=reduce.compactMesh(indices)
    const compact=a=>{
      const n=a.itemSize,values=new a.array.constructor(count*n)
      for(let i=0;i<remap.length;i++)if(remap[i]<count){
        const j=remap[i]*n
        for(let c=0;c<n;c++)values[j+c]=a.array[i*n+c]
      }
      return Object.assign(new T.BufferAttribute(values,n,a.normalized),{name:a.name})
    }
    g.setIndex(Array.from(indices))
    for(const [key,a] of Object.entries(g.attributes))g.setAttribute(key,compact(a))
    for(const key in g.morphAttributes)g.morphAttributes[key]=g.morphAttributes[key].map(compact)
    // Keep animated eyelids, fingers and bow limbs distinct.
    if(mesh.isSkinnedMesh&&!mesh.morphTargetInfluences){
      const key=mesh.material.name+!!g.attributes.uv
      if(!batches.has(key))batches.set(key,[])
      batches.get(key).push(mesh)
    }
    triangles+=indices.length/3
  })
  for(const parts of batches.values()){
    parts[0].geometry=join(parts.map(p=>p.geometry))
    if(parts[0].geometry.attributes.color)parts[0].geometry.attributes.color.normalized=true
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
    const input=(name.startsWith('c03-')?'../studies/':'')+name+'.png'
    const size=name==='face'?896:name.startsWith('c03-')?1024:512
    const jpg=await sharp(input).resize(size,size,{fit:'inside'}).jpeg({quality:89}).toBuffer()
    json.images.find(i=>i.uuid===map.source.uuid).url='data:image/jpeg;base64,'+jpg.toString('base64')
  }
  const ids=new Map()
  const serialized=JSON.stringify(json,(_,value)=>{
    if(typeof value!=='string'||!/^\w{8}-\w{4}-\w{4}-\w{4}-\w{12}$/.test(value))return value
    if(!ids.has(value))ids.set(value,'mifuyu-'+ids.size)
    return ids.get(value)
  })
  const bytes=gzipSync(serialized,{level:7})
  fs.writeFileSync('field.bin',bytes)
  console.log('Field',{triangles,draws,textures:images.size,bytes:bytes.length})
}
