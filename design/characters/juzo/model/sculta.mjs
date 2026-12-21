// Same Sculta → STL → Y-up geometry path used in the game's model.mjs.
// Only the rigid parts enter the jig. The game deforms fabric and hair on the rig.
import {loadSculta} from 'sculta-3d'
import * as T from '../../../../dist/vendor/three.js'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'

const engine=await loadSculta()
const decimals=x=>+x.toFixed(5)
const tuple=p=>'('+p.map(decimals).join()+')'
const list=ps=>'['+ps.map(tuple).join()+']'
const parts=new Map()
export const polygon=(ps,d)=>'extrude2d('+list(ps)+',z0='+(-d/2)+',z1='+(d/2)+')'
export const lathe=(rows,n=32)=>'revolve('+list([[0,rows[0][0]],...rows.map(([y,r])=>[r,y]),[0,rows.at(-1)[0]]])+',segs='+n+')'
export const loft=rows=>'loft(['+rows.map(([y,pts])=>'('+decimals(y)+','+list(pts.map(([x,z])=>[x,-z]))+')').join()+'],segs='+Math.max(8,rows[0][1].length)+')'
const verified=(key,r)=>{
  const a=r.parts?.[key]
  assert(r.ok&&a?.watertight&&a.consistent_winding&&!a.degenerate_faces&&!a.non_manifold_edges&&!a.nan_verts&&a.volume>0,key+' '+r.text.slice(-470))
  return a
}
export function cast(name,cmd,mat,uv,{flat=false,at=''}={}){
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
  parts.set(name,name+' = '+cmd+at+finish+(flat?'':' | smooth(angle=57)'))
  const pos=[],idx=[],map=[],lookup=new Map()
  for(let i=0;i<stl.readUInt32LE(80);i++)for(let j=0;j<3;j++){
    const k=96+i*50+12*j
    const x=stl.readFloatLE(k),y=stl.readFloatLE(k+8),z=-stl.readFloatLE(k+4)
    const key=x+','+y+','+z
    if(flat||!lookup.has(key)){
      lookup.set(key,pos.length/3);pos.push(x,y,z)
      if(uv)map.push(...uv(x,y,z))
    }
    idx.push(lookup.get(key))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(map,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
// Follow the surface of the reference plate and let Sculta build both skins and the rim.
export function armour(name,fn,cols,rows,mat,thickness=.131){
  const pts=[],cells=new Map(),size=thickness*2
  const key=(x,y,z)=>Math.floor(x/size)*1e8+Math.floor(y/size)*1e4+Math.floor(z/size)
  for(let j=0;j<=rows;j++){
    const line=[]
    for(let i=0;i<=cols;i++){
      const p=fn(i/cols,j/rows),[x,y,z]=p,k=key(x,y,z)
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(p)
      line.push([x,-z,y])
    }
    pts.push(list(line))
  }
  const uv=(x,y,z)=>{
    let dist=Infinity,nearest
    const index=key(x,y,z)
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
      const bin=cells.get(index+dx*1e8+dy*1e4+dz)
      if(!bin)continue
      for(const p of bin){
        const d=(x-p[0])**2+(y-p[1])**2+(z-p[2])**2
        if(d<dist){dist=d;nearest=p}
      }
    }
    assert(dist<thickness**2,name+' UV')
    return nearest.slice(3,5)
  }
  return cast(name,'sheet(['+pts.join()+'],t='+thickness+')',mat,uv)
}

export function saveSculta(){
  const script=['# Juzo / metalwork in centimetres. Body in bind pose, ballista displayed to the right.',
    '# Z up, front -Y. Ballista front shows the bolt. Its padded back faces the wearer.',
    'units("cm")',...parts.values()].join('\n')+'\n'
  const s=engine.createSession()
  try{
    const r=s.eval(script,{strict:true})
    let faces=0
    for(const k of parts.keys())faces+=verified(k,r).tris
    assert.equal(Object.keys(r.parts).length,parts.size)
    writeFileSync('Juzo.sculta',script)
    console.log('Sculta strict:',parts.size,'closed solids,',faces,'triangles.')
  }finally{s.free()}
}
