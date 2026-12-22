// The game uses centimetre design coordinates and +Z forward. All glTF positions use metres.
import * as T from '../../../../dist/vendor/three.js'
import {V,tau,grid,fade,tube,join,ellipsoid} from '../../../../dist/geometry.js'
export const sides=[-1,1], sq=x=>x*x
export const series=(n,f,loop=false)=>Array.from({length:n+!loop},(_,i)=>f(i/n,i))
export const ring=(n,f)=>series(n,t=>f(t*tau),true)
const side=s=>s<0?'right':'left'
export const scene=new T.Scene(),bones=[],j={},paint=new Map()
scene.name='Mifuyu'
export function node(parent,name,x=0,y=0,z=0){
  const o=new T.Group()
  o.name=name;o.position.set(x,y,z).multiplyScalar(.01)
  parent.add(o)
  return o
}
function bone(name,parent,x,y,z=0){
  const b=j[name]=new T.Bone()
  b.name=name;b.i=bones.length;bones.push(b)
  b.bind=V(x,y,z)
  b.position.copy(b.bind)
  if(parent)b.position.sub(parent.bind)
  b.position.multiplyScalar(.01)
  ;(parent||scene).add(b)
  return b
}
bone('pelvis',null,0,94);bone('spine',j.pelvis,0,110)
bone('ribs',j.spine,0,126);bone('neck',j.ribs,0,143,-.45);bone('head',j.neck,0,149,0)
bone('nape',j.head,0,147,-9.7);bone('braid',j.nape,0,131,-12.8)
bone('braidEnd',j.braid,0,112,-13.1);bone('tuft',j.braidEnd,0,100,-14.5)
bone('jade',j.head,-10.942,157.858,-3.985)
export const limbs=sides.map(s=>{
  const k=side(s)+'_', limb={s}
  function part(key,parent,...p){return limb[key]=bone(k+key,parent,...p)}
  part('arm',j.ribs,14.15*s,139.25,0)
  part('elbow',limb.arm,20.1*s,112.8,-2)
  part('hand',limb.elbow,25*s,91.8,1.8)
  part('thigh',j.pelvis,8*s,91.5,-.61)
  part('shin',limb.thigh,8.9*s,50.5,1.64)
  part('foot',limb.shin,9.8*s,9.3,-.84)
  part('hem',limb.shin,11.8*s,33,0)
  part('flap',j.pelvis,13*s,109,-1)
  part('lock',j.head,7.21*s,156,1.51)
  return limb
})
scene.updateMatrixWorld(true)
const skeleton=new T.Skeleton(bones)
export const torso=y=>y>144?[j.neck,j.head,fade(y,145,151)]:y>135?[j.ribs,j.neck,fade(y,138,145)]:
  y>119?[j.spine,j.ribs,fade(y,119,131)]:[j.pelvis,j.spine,fade(y,98,113)]
export const armRig=({hand,elbow,arm})=>y=>y>132?[arm,j.ribs,.72*fade(y,135.5,142)]:
  y>102?[elbow,arm,fade(y,108,118)]:[hand,elbow,fade(y,89,95)]
export const legRig=({foot,shin,thigh})=>y=>y>80?[thigh,j.pelvis,fade(y,83,98)]:y>22?[shin,thigh,fade(y,45,57)]:[foot,shin,fade(y,8,15)]
export function mat(name,color,roughness=.55,metalness=0,map=null,vertexColors=false){
  const m=new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide,vertexColors})
  if(map)paint.set(m,map)
  return m
}
export const skin=mat('Rose ivory',0xffe1df,.78,0,null,true), leather=mat('Chestnut hide',0x412f36,.48,.1),
  silver=mat('Brushed silver',0xf4dfd6,.31,.64), steel=mat('Burnished pewter',0x83737a,.37,.59),
  ink=mat('Ink lacquer',0x281f2c,.32,.18), dark=mat('Smoked lining',0x241b27,.74),
  ivory=mat('Frost bone',0xffefdc,.4,.09),jade=mat('Black jade',0x125449,.17,.26),
  green=mat('Pine silk',0x2c544e,.55,.07,'brocade',true),lining=mat('Pearl satin',0xffede6,.56,.05,'brocade'),
  thread=mat('Champagne thread',0xe4bc89,.5,.31), cord=mat('Pine braid',0x396458,.63),
  hair=mat('Pale flax',0xeaefff,.58,.025,'hair',true),nails=mat('Nails',0xffccc6,.39)
export const groups=new Map() // Unbatched design surfaces for the Blender master.
export function shade(g,f){
  const p=g.attributes.position,c=[]
  for(let i=0;i<p.count;i++){
    const q=f(p.getX(i),p.getY(i),p.getZ(i),i)
    if(typeof q==='number')c.push(q,q,q)
    else c.push(...q)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  return g
}
export function morph(g,h,name){
  for(const key of ['position','normal']){
    const a=h.attributes[key]
    a.name=name
    ;(g.morphAttributes[key]??=[]).push(a)
  }
  return g
}
// A bone or a weight function denotes a surface in the common bind space.
// Rigid attachments (e.g. the quiver, strings, arrow) are in their own node's frame.
export function add(section,g,m,at){
  const skinned=at.isBone||typeof at==='function'
  const parent=skinned?scene:at
  if(!paint.has(m))g.deleteAttribute('uv')
  if(m.vertexColors&&!g.hasAttribute('color'))shade(g,()=>1)
  if(!m.vertexColors)g.deleteAttribute('color')
  const {position:p}=g.attributes,N=p.count
  if(skinned){
    const ids=new Uint16Array(4*N),weights=new Float32Array(4*N)
    for(let i=0;i<N;i++){
      const v=at.isBone?at:at(p.getY(i),p.getX(i),p.getZ(i))
      const k=i*4
      if(v.isBone){ids[k]=v.i;weights[k]=1;continue}
      const [a,b,t,c,d=0]=v
      const ws=[(1-t)*(1-d),t,(1-t)*d]
      for(let l=0;l<3;l++)if(ws[l]){ids[k+l]=[a,b,c][l].i;weights[k+l]=ws[l]}
    }
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  }
  for(const n of [g.attributes.normal,...(g.morphAttributes.normal||[])]){
    for(let i=0;i<N;i++)if(n.getX(i)**2+n.getY(i)**2+n.getZ(i)**2<1e-8)n.setXYZ(i,0,1,0)
  }
  const name=section+'_'+m.name.replaceAll(' ','_')
  const key=parent.uuid+name
  if(!groups.has(key))groups.set(key,{parent,skinned,m,name,parts:[]})
  groups.get(key).parts.push(g)
  return g
}
export const line=(k,p,r,m,joint,n=6,d=p.length*2,loop=false)=>add(k,tube(p.map(a=>a.slice(0,3)),r,n,d,loop),m,joint)
export const trim=(k,fn,r,m,joint,n=48)=>line(k,ring(n,fn),r,m,joint,6,n,true)
export const bead=(k,p,r,m,joint,h=r,d=r,n=12)=>add(k,ellipsoid(...p.slice(0,3),r,h,d,n),m,joint)
// Give the embroidery and the edge binding the same fold as the silk below.
export function drape(section,build){
  build(false,false);build(true,false);build(false,true)
  for(const {name,parts} of groups.values())if(name.startsWith(section+'_')){
    const n=parts.length/3,targets=parts.splice(n)
    parts.forEach((g,i)=>{
      morph(g,targets[i],'Tension')
      morph(g,targets[i+n],'ReachBack')
    })
  }
}
export function assemble(){
  for(const {name,parent,skinned,m,parts} of groups.values()){
    const g=join(parts).scale(.01,.01,.01)
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    if(parts[0].morphAttributes.position){
      for(const key of ['position','normal']){
        g.morphAttributes[key]=parts[0].morphAttributes[key].map((shape,i)=>{
          const a=new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
          a.name=shape.name
          let p=0
          for(const part of parts){
            const src=part.morphAttributes[key][i]
            a.array.set(src.array,p);p+=src.array.length
          }
          if(key==='position')for(let i=0;i<a.array.length;i++)a.array[i]*=.01
          return a
        })
      }
    }
    const color=g.attributes.color
    if(color)g.setAttribute('color',new T.Uint8BufferAttribute(
      Uint8Array.from(color.array,x=>Math.round(Math.min(1,Math.max(0,x))*255)),3,true))
    const mesh=skinned?new T.SkinnedMesh(g,m):new T.Mesh(g,m)
    mesh.name=name;parent.add(mesh)
    if(skinned)mesh.bind(skeleton,new T.Matrix4())
  }
  groups.clear()
  scene.updateMatrixWorld(true)
}
// A guided cross-section preserves volume even at a hard bend in a lock or a finger.
export function sweep(points,axis,section,cols=10,rows=24){
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'catmullrom',.43)
  let prev
  const frames=series(rows,t=>{
    const d=path.getTangent(t),a=typeof axis==='function'?axis(t):axis
    const x=V(...a).projectOnPlane(d)
    if(x.lengthSq()<.025&&prev)x.copy(prev).projectOnPlane(d)
    if(prev&&x.dot(prev)<0)x.negate()
    x.normalize();prev=x
    return {p:path.getPoint(t),x,z:V().crossVectors(x,d)}
  })
  return grid(cols,rows,(u,v)=>{
    const {p,x,z}=frames[Math.round(v*rows)],a=(u-.5)*tau
    const [w,h,...attr]=section(a,v,u)
    return [...p.clone().addScaledVector(x,w).addScaledVector(z,h).toArray(),...attr]
  },true)
}
