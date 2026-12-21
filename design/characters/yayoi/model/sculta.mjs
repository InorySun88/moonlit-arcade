// Same strict Sculta → binary STL path as Fujino. Model coordinates are cm, +Y up, +Z forward.
import {loadSculta} from 'sculta-3d'
import * as T from '../../../../dist/vendor/three.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const engine=await loadSculta(),definitions=new Map()
const tuple=p=>'('+p.map(x=>+x.toFixed(5)).join()+')'
const list=ps=>'['+ps.map(tuple).join()+']'
export const move=(x,y,z=0)=>' | move'+tuple([x,-z,y])
export const turn=(x,y=0,z=0)=>' | rot'+tuple([x,-z,y])
export const lathe=(pairs,n=32)=>'revolve('+list(pairs.map(([y,r])=>[r,y]))+',segs='+n+')'
export function plate(outline,depth,holes=[]){
  return 'extrude2d('+list(outline)+',z0='+(-depth/2)+',z1='+(depth/2)+
    (holes.length?',holes=['+holes.map(list).join()+']':'')+')'+turn(90)
}
function verify(result,key){
  const a=result.parts?.[key]
  assert(result.ok&&a?.watertight&&a.consistent_winding&&!a.degenerate_faces&&!a.non_manifold_edges&&!a.nan_verts&&a.volume>0,key+' '+result.text.slice(-640))
  return a.tris
}
export function cast(name,form,mat,at='',flat=false){
  assert(!definitions.has(name),name)
  const session=engine.createSession()
  let stl
  try{
    const count=verify(session.eval('units("cm")\n'+name+' = '+form,{strict:true}),name)
    stl=Buffer.from(session.exportBytes('stl'))
    assert.equal(stl.readUInt32LE(80),count)
  }finally{session.free()}
  const finish=' | mat("'+mat.name+'",color='+tuple(mat.color.clone().convertLinearToSRGB().toArray())+
    ',metallic='+mat.metalness+',roughness='+mat.roughness+')'
  definitions.set(name,name+' = '+form+at+finish+(flat?'':' | smooth(angle=52)'))
  const points=[],indices=[],seen=new Map()
  for(let k=96;k<stl.length;k+=50)for(let i=k;i<k+36;i+=12){
    const p=[stl.readFloatLE(i),stl.readFloatLE(i+8),-stl.readFloatLE(i+4)]
    const key=p.join()
    if(flat||!seen.has(key)){seen.set(key,points.length/3);points.push(...p)}
    indices.push(seen.get(key))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export function saveSculta(){
  const program=['# Yayoi / brass and enamel, in cm. Front -Y, up Z. Staff grip at (-32,-20,100).',
    'units("cm")',...definitions.values()].join('\n')+'\n'
  const s=engine.createSession()
  try{
    const result=s.eval(program,{strict:true})
    for(const name of definitions.keys())verify(result,name)
    assert.equal(Object.keys(result.parts).length,definitions.size)
    writeFileSync(new URL('Yayoi.sculta',import.meta.url),program)
    console.log('Sculta closed solids:',definitions.size)
  }finally{s.free()}
}
