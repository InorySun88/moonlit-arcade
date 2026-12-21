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
export const polygon=(pts,lo,hi,hole)=>"extrude2d("+list(pts)+",z0="+lo+",z1="+hi+(hole?",holes=["+list(hole)+"]":"")+")"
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
export function saveSculta(){
  const script=['# Yae / metalwork in centimetres. Each piece in its bind position.',
    '# Z up, front -Y. Grip stays vertical. The window faces forward, hammer in the right hand.',
    'units("cm")',...parts.values()].join('\n')+'\n'
  const s=engine.createSession()
  try{
    const r=s.eval(script,{strict:true})
    let faces=0
    for(const k of parts.keys())faces+=verified(k,r).tris
    assert.equal(Object.keys(r.parts).length,parts.size)
    writeFileSync('Yae.sculta',script)
    console.log('Sculta strict:',parts.size,'closed solids,',faces,'triangles.')
  }finally{s.free()}
}

// Model the bell as closed iron around a blind recess. The clapper hangs from
// a separate journal. All transforms here are in Sculta coordinates (Z up).
export function eveningBell(materials,add){
  const {iron,silver,copper,gold,wood,dark}=materials
  function piece(name,cmd,m,flat=false,uv){
    const g=cast(name,cmd,m,uv,{flat,at:' | move(-37.1,-20.6,0)'})
    add(name,g,m)
  }
  // Sample just the corresponding metal from W01. UVs follow each individual casting.
  const sample=(x,y)=>[x/1254,1-y/1254]
  const steel=(x,y,z)=>sample(626+z*5.61+(Math.abs(x)-18.95)*7.74,1059-(y-12.4)*7.18)
  const shell=(x,y)=>sample(931+.58*x,1054-(y-12.4)*9.26)
  const rim=(x,y)=>sample(259+x*6.38,60-(y-115.7)*6.64)
  const oct=r=>{const k=(Math.SQRT2-1)*r
    return [[r,k],[k,r],[-k,r],[-r,k],[-r,-k],[-k,-r],[k,-r],[r,-k]]}
  const band=(lo,hi,r,hole)=>polygon(oct(r),lo,hi,hole&&oct(hole))+' | rot(0,90,0) | move(0,0,12.4)'
  const arch=(r,floor)=>[[-r,floor],[r,floor],...Array.from({length:37},(_,i)=>[r*Math.cos(i*Math.PI/36),14+r*Math.sin(i*Math.PI/36)])]
  const opening=polygon(arch(5.98,4.45),-5,15)+' | rot(90,0,0)'
  piece('BellShell',band(-17.7,17.7,11.35)+' | cut('+opening+')',iron,true,shell)
  piece('BellWindow',polygon(arch(7.18,3.16),6.2,11.92,arch(5.95,4.48))+' | rot(90,0,0)',copper,true)
  piece('BellReveal',polygon(arch(6.13,4.31),11.9,12.06,arch(5.89,4.53))+' | rot(90,0,0)',gold,true)
  piece('BellBack',polygon(arch(5.91,4.51),-5.03,-4.92)+' | rot(90,0,0)',dark,true)
  for(const sign of [-1,1]){
    const label=sign<0?'Right':'Left'
    const span=(x,w,r,hole)=>band(sign*x-w/2,sign*x+w/2,r,hole)
    piece(label+'Anvil',span(18.95,3.5,12.4)+' | bevel(all,.38,2)',silver,true,steel)
    piece(label+'Collar',span(16.64,1.2,11.93,11.15),iron,true,shell)
    piece(label+'Frieze',span(10.22,3.14,11.62,11.16),copper,true,(x,y)=>sample(159+(x-sign*10.22)*8.58,1052-(y-12.4)*9.31))
    for(const s of [-1,1])piece(label+(s<0?'Inner':'Outer'),span(10.22+s*1.58,.25,11.81,11.17),gold,true)
  }
  piece('Socket',lathe([[23.1,4.28],[24.28,4.28],[24.9,3.52],[25.48,3.5],[25.6,3.7],[26,3.7],[26.28,3.16],[27,2.9],[30.8,2.7],[31.1,3.02],[31.83,3.02],[32,2.18]],48),copper,false,(x,y)=>sample(260+7.94*x,932-(y-23.1)*9.66))
  piece('Walnut',lathe([[31.9,2.05],[110.52,2.05]],44),wood,false,(x,y,z)=>[.205+(.0081*x),1-(132+(110.52-y)*9.03)/1254])
  piece('Crown',lathe([[110.3,2.36],[110.5,2.86],[111.05,2.86],[111.3,2.7],[112.7,2.78],[114.8,3.45],[115.28,3.94],[116.6,4.1]],48),iron,false,(x,y)=>sample(258+7.41*x,117-(y-110.3)*7.41))
  piece('TapCap',lathe([[115.7,3.96],[116.15,4.5],[116.36,5.02],[118.69,5.02],[119,4.74]],56),copper,false,rim)
  piece('Pivot','cyl(.42,11.6,segs=24) | rot(90,0,0) | move(0,-.72,18.84)',gold)
  piece('Clapper',lathe([[7.3,.27],[7.44,1.15],[7.87,1.89],[8.67,2.24],[9.25,2.31],[10.24,2],[11.77,1.15],[13.83,.53],[14.91,.47],[15.22,.71],[15.68,.71],[15.96,.35],[18.94,.35]],44)+' | move(0,-5.6,0)',copper)
}
