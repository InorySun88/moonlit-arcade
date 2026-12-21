// Follows Fujino's Sculta → in-memory STL → indexed Y-up mesh path.
// Jig coordinates are cm, Z up. At runtime +Y runs from the grip to the tip.
import {loadSculta} from 'sculta-3d'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from '../../../../dist/vendor/three.js'
import {V,tau,sin,cos} from '../../../../dist/geometry.js'

const engine=await loadSculta()
const num=n=>+n.toFixed(5), tuple=a=>'('+a.map(num)+')', list=a=>'['+a.map(tuple).join()+']'
const lathe=(r,n=36)=>'revolve('+list([[0,r[0][0]],...r.map(([y,w])=>[w,y]),[0,r.at(-1)[0]]])+',segs='+n+')'
const loft=(r,n)=>'loft(['+r.map(([y,points])=>'('+y+','+list(points)+')').join()+'],segs='+n+')'
const oval=(rows,n=40)=>loft(rows.map(([y,w,d])=>[y,Array.from({length:n},(_,i)=>[w*cos(i*tau/n),d*sin(i*tau/n)])]),n)
const records=[]
function check(name,result){
  const p=result.parts?.[name]
  assert(result.ok && p?.watertight && p.consistent_winding && !p.degenerate_faces &&
    !p.non_manifold_edges && !p.nan_verts && p.volume>0,name+' '+result.text.slice(-720))
  return p.tris
}

function cast(key,command,finish,place,flat=false){
  const s=engine.createSession()
  let data
  try{
    const count=check(key,s.eval('units("cm")\n'+key+' = '+command,{strict:true}))
    data=Buffer.from(s.exportBytes('stl'))
    assert.equal(count,data.readUInt32LE(80))
  }finally{s.free()}
  const [color,metallic,roughness]=finish
  const colorRGB=new T.Color(color).convertLinearToSRGB().toArray()
  const surface=' | mat("'+key+'",color='+tuple(colorRGB)+',metallic='+metallic+',roughness='+roughness+')'
  records.push([key,command+place+surface+(flat?'':' | smooth(angle=54)')])
  const pts=[],index=[],seen=new Map()
  for(let i=0;i<data.readUInt32LE(80);i++)for(let j=0;j<3;j++){
    const k=96+50*i+12*j
    const v=[data.readFloatLE(k),data.readFloatLE(k+8),-data.readFloatLE(k+4)]
    const id=v.join()
    if(flat||!seen.has(id)){seen.set(id,pts.length/3);pts.push(...v)}
    index.push(seen.get(id))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// A05, left half on a 725px square. Keep the eight cells as through holes.
// Catmull-Rom outlines are sampled in the plane, then cast as a single solid.
const outline=[[306,329],[300,306],[262,233],[202,160],[127,101],[65,80],
 [25,95],[10,139],[18,176],[42,209],[14,239],[13,282],[30,313],
 [52,331],[37,360],[43,397],[63,420],[94,433],[81,467],[93,505],
 [124,519],[153,518],[152,545],[170,571],[191,575],[211,571],[218,600],
 [240,613],[264,606],[298,559],[307,528]]
const cells=[
 [[190,247],[139,224],[83,202],[53,171],[50,136],[72,118],[112,123],[165,162],[191,204]],
 [[197,334],[145,325],[88,314],[59,293],[52,259],[72,238],[116,240],[161,260],[194,290],[203,317]],
 [[230,402],[181,404],[117,408],[85,396],[76,374],[84,353],[112,344],[155,346],[198,362],[222,384]],
 [[250,450],[208,469],[155,489],[126,484],[119,464],[130,442],[160,426],[205,422],[238,432]],
 [[260,484],[244,512],[211,540],[188,544],[183,525],[198,502],[230,482]],
 [[276,523],[274,550],[260,573],[245,578],[239,560],[249,537]],
 [[274,334],[248,311],[222,281],[216,251],[221,230],[243,249],[266,291]],
 [[261,378],[242,369],[229,349],[229,329],[244,337],[258,355]]]
export const filigree=[outline,...cells].map(ps=>{
  const path=ps.map(([u,v])=>V((450-v)*.0216,(299-u)*.0225+4.54,0))
  return new T.CatmullRomCurve3(path,true).getPoints(ps.length*4).slice(0,-1).map(p=>[p.x,p.y])
})
export const wingOffset=s=>-s*.492
function wing(s){
  return 'extrude2d('+list(filigree[0])+',holes=['+filigree.slice(1).map(list).join()+'],z0=-0.17,z1=0.17) | rot(90,0,0) | move(0,'+(-wingOffset(s))+',0)'
}
const blade=loft([[4.82,1.36,.35],[5.5,1.39,.345],[13.4,1.22,.29],
  [25.5,.83,.22],[33.4,.35,.12],[36.2,.012,.009]].map(([y,w,d])=>[y,
  [[w,0],[w*.86,d*.39],[.12*w,d],[-w*.89,d*.18],[-w,0],[-w*.89,-d*.18],[.12*w,-d],[w*.86,-d*.39]]]),8)

export const bladeTip=36.2, guardAt=4.52, mouthDepth=32.6
export const metal={gold:[0xffc277,.72,.27],silver:[0xe3e0ee,.78,.26],
  steel:[0xe6d9d5,.69,.24],lacquer:[0x422231,.18,.38],vermilion:[0xaf2926,.18,.46],sole:[0x281925,.16,.53]}
export function metalwork(s){
  const right=s<0,finish=right?'gold':'silver',id=right?'Asanagi':'Yunagi'
  const work={},jig=(x,y=0,z=0)=>(right?'':' | rot(0,0,180)')+' | move('+s*x+','+y+','+z+')'
  function part(name,shape,m=finish,station=jig(12),flat=false){
    work[name]=cast(id+'_'+name,shape,metal[m],station,flat)
  }
  part('Blade',blade,'steel',jig(12),true)
  part('Wing',wing(s),finish,jig(12),true)
  part('Guard',lathe([[4.07,2],[4.14,3.59],[4.26,3.87],[4.45,3.98],[4.65,3.93],[4.84,3.73],[4.9,2.08]])+' | scale(1,0.51,1)')
  part('Collar',lathe([[4.85,1.65],[4.99,1.72],[5.15,1.62],[5.25,1.57]])+' | scale(1,0.54,1)')
  part('Grip',lathe([[-4.58,1.13],[-4.44,1.24],[.04,1.14],[4.02,1.24],[4.18,1.13]]),'vermilion')
  part('Pommel',lathe([[-6.38,.96],[-6.31,1.28],[-6.16,1.39],[-5.98,1.32],[-4.83,1.32],[-4.7,1.4],[-4.51,1.36],[-4.45,1.27]]))
  const rack=jig(27,0,32)
  const body=oval([[-32.6,1.18,.65],[-30,1.22,.72],[-14,1.9,1.04],[-1.4,2.31,1.19],[0,2.31,1.19]])
  const cavity=oval([[-31.96,.8,.47],[-30,.88,.5],[-14,1.49,.75],[-1.5,1.91,.92],[.95,1.91,.92]])
  part('Saya',body+' | cut('+cavity+')','lacquer',rack)
  part('Mouth','pipe(2.44,1.92,1.8,segs=48) | scale(1,0.507,1) | move(0,0,-0.68)',finish,rack)
  part('Chape',oval([[-33,1,.58],[-32.87,1.28,.72],[-32.65,1.33,.76],[-31.2,1.36,.82],[-31,1.38,.84]]),finish,rack)
  part('Swivel','torus(1.03,0.195,segs=24) | rot(90,0,0)',finish,jig(31,0,29))
  part('Buckle','extrude2d([(-1.36,-1),(1.36,-1),(1.36,1),(-1.36,1)],holes=[[(-1.08,-0.73),(-1.08,0.73),(1.08,0.73),(1.08,-0.73)]],z0=-0.14,z1=0.14) | bevel(vertical,0.12,segs=3) | rot(90,0,0)','gold',jig(31,0,24),true)
  part('Heel',oval([[0,2.37,2.74],[.25,2.48,2.87],[.65,2.41,2.76],[3.34,2.55,2.91],[4.65,2.8,3.02]]),'sole',jig(35))
  return work
}
export function saveSculta(){
  const script=['# Akari / Asanagi and Yunagi. Matched parts laid out on a bench.',
    '# Centimetres, Z up. One buckle pattern per arm is used twice.','units("cm")',
    ...records.map(([k,c])=>k+' = '+c)].join('\n')+'\n'
  const session=engine.createSession()
  try{
    const result=session.eval(script,{strict:true})
    const faces=records.reduce((total,[k])=>total+check(k,result),0)
    assert.equal(Object.keys(result.parts).length,records.length)
    writeFileSync('Akari.sculta',script)
    console.log('Sculta strict:',records.length,'watertight solids,',faces,'triangles')
  }finally{session.free();records.length=0}
}
