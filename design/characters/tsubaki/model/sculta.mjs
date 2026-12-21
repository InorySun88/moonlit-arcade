// Adapted from ../../fujino/model/sculta.mjs. Sculta → STL → Y-up hardware.
import {loadSculta} from 'sculta-3d'
import * as T from '../../../../dist/vendor/three.js'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'

const engine=await loadSculta()
const decimals=x=>+x.toFixed(5)
const tuple=p=>'('+p.map(decimals).join()+')'
const list=ps=>'['+ps.map(tuple).join()+']'
const parts=new Map()
export const lathe=(rows,n=32)=>'revolve('+list([[0,rows[0][0]],...rows.map(([y,r])=>[r,y]),[0,rows.at(-1)[0]]])+',segs='+n+')'
export const loft=rows=>'loft(['+rows.map(([y,pts])=>'('+decimals(y)+','+list(pts.map(([x,z])=>[x,-z]))+')').join()+'],segs='+Math.max(8,rows[0][1].length)+')'
const verified=(key,r)=>{
  const a=r.parts?.[key]
  assert(r.ok&&a?.watertight&&a.consistent_winding&&!a.degenerate_faces&&!a.non_manifold_edges&&!a.nan_verts&&a.volume>0,key+' '+r.text.slice(-470))
  return a
}
export function cast(name,cmd,mat,{at=''}={}){
  assert(!parts.has(name),name)
  const c=mat.color.clone().convertLinearToSRGB()
  const finish=' | mat("'+name+'",color='+tuple(c.toArray())+',metallic='+mat.metalness+',roughness='+mat.roughness+')'
  const s=engine.createSession()
  let stl
  try{
    const a=verified(name,s.eval('units("cm")\n'+name+' = '+cmd,{strict:true}))
    stl=Buffer.from(s.exportBytes('stl'))
    assert.equal(a.tris,stl.readUInt32LE(80))
  }finally{s.free()}
  parts.set(name,name+' = '+cmd+at+finish+' | smooth(angle=57)')
  const pos=[],idx=[],lookup=new Map()
  for(let i=0;i<stl.readUInt32LE(80);i++)for(let j=0;j<3;j++){
    const k=96+i*50+12*j
    const x=stl.readFloatLE(k),y=stl.readFloatLE(k+8),z=-stl.readFloatLE(k+4)
    const key=x+','+y+','+z
    if(!lookup.has(key)){
      lookup.set(key,pos.length/3);pos.push(x,y,z)
    }
    idx.push(lookup.get(key))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export function saveSculta(){
  const script=['# Tsubaki / centimetres. Hardware in an assembly jig.',
    '# Z up, front -Y. Handle and ferrules share one axis.',
    'units("cm")',...parts.values()].join('\n')+'\n'
  const s=engine.createSession()
  try{
    const r=s.eval(script,{strict:true})
    let faces=0
    for(const k of parts.keys())faces+=verified(k,r).tris
    assert.equal(Object.keys(r.parts).length,parts.size)
    writeFileSync('Tsubaki.sculta',script)
    console.log('Sculta strict:',parts.size,'closed solids,',faces,'triangles.')
  }finally{s.free()}
}
