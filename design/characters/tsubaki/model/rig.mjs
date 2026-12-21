// Same Y-up centimetre workspace and indexed surfaces as dist/geometry.js.
// Left/right belong to the wearer. Convert to metres only at mesh / bone boundaries.
import * as T from '../../../../dist/vendor/three.js'
import {V,fade,join,tube,ellipsoid,grid,sin,cos,tau,sample} from '../../../../dist/geometry.js'
export {T}
export const sides=[-1,1], sq=x=>x*x, series=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
export const circle=(n,f)=>Array.from({length:n},(_,i)=>f(i/n*tau))
export const unit=(...a)=>V(...a).normalize(), Q=()=>new T.Quaternion()
export const scene=new T.Scene(),paint=new Map(),bones=[]
scene.name='Tsubaki'
export function material(name,color,roughness=.61,metalness=0,map=null,vertexColors=false){
  const m=new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide,vertexColors})
  if(map)paint.set(m,map)
  return m
}
export const gold=material('Gilt',0xe6a860,.31,.58), edge=material('Light_gold',0xffd98a,.29,.46),
  brass=material('Antique_gold',0x99603b,.44,.51), leather=material('Umber',0x472932,.57,.06),
  skin=material('Skin',0xffd5cd,.82,0,null,true), nail=material('Nacre',0xf7b7b2,.4),
  velvet=material('Silk_velvet',0xffffff,.69,0,'velvet',true),
  lining=material('Lining',0x451125,.59,0,null,true),
  wine=material('Crimson',0x8a2142,.54,.05,null,true), dark=material('Cord_shadow',0x471221,.56),
  pearl=material('Ivory',0xfff0dc,.53,0,null,true)

export function bone(name,parent,x,y,z=0){
  const b=new T.Bone()
  b.i=bones.length;b.name=name;bones.push(b)
  b.position.set(x,y,z).multiplyScalar(.01)
  if(parent.isBone)b.position.sub(parent.getWorldPosition(V()))
  parent.add(b)
  return b
}
export const hips=bone('Pelvis',scene,0,99),spine=bone('Spine',hips,0,117),
  chest=bone('Ribs',spine,0,134),neck=bone('Neck',chest,0,150,-1.5),
  head=bone('Head',neck,0,159,-1),drop=bone('Pendant',head,-7.3,162,1),
  knot=bone('Obijime',spine,9,124,8),train=bone('Hem',hips,0,96,-10)
export const limbs={}
for(const s of sides){
  const f=s<0?'Right':'Left'
  const arm=bone(f+'Arm',chest,s*15.25,146.5,-.2),elbow=bone(f+'Elbow',arm,s*15.25,117.9,-.2),
    hand=bone(f+'Hand',elbow,s*15.25,92.2,-.2),thigh=bone(f+'Thigh',hips,s*8.2,96),
    knee=bone(f+'Knee',thigh,s<0?-15.2:5.7,55,s<0?8.5:.3),
    foot=bone(f+'Foot',knee,s<0?-24:3.6,13,s<0?8:-3),
    curl=bone(f+'Tendril',head,s*5.6,161,3)
  limbs[s]={arm,elbow,hand,thigh,knee,foot,curl}
}
// Index the weight field by bind height so adjacent materials bend together.
export const torso=y=>y>149?[chest,neck,fade(y,149,155)]:y>122?[spine,chest,fade(y,124,136)]:[hips,spine,fade(y,105,118)]
export const armSkin=s=>y=>{
  const {elbow,arm}=limbs[s]
  return [elbow,arm,fade(y,111.6,124.5)]
}
export const legSkin=s=>y=>{
  const {thigh,knee,foot}=limbs[s]
  return y>82?[thigh,hips,fade(y,88,102)]:y>30?[knee,thigh,fade(y,49,61)]:[foot,knee,fade(y,12,19)]
}

const groups=new Map()
export function part(label,g,m,b){
  const {position:p,normal:n}=g.attributes,N=p.count
  const ids=new Uint16Array(4*N),w=new Float32Array(4*N)
  if(!paint.has(m))g.deleteAttribute('uv')
  if(m.vertexColors&&!g.attributes.color)g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(N*3).fill(1),3))
  if(!m.vertexColors)g.deleteAttribute('color')
  for(let i=0;i<N;i++){
    const k=i*4
    if(n.getX(i)**2+n.getY(i)**2+n.getZ(i)**2<1e-9)n.setXYZ(i,0,1,0)
    const j=b.isBone?b:b(p.getY(i),p.getX(i),p.getZ(i),i)
    if(j.isBone){ids[k]=j.i;w[k]=1}
    else {
      const [a,c,t]=j
      if(t<1){ids[k]=a.i;w[k]=1-t}
      if(t>0){ids[k+1]=c.i;w[k+1]=t}
    }
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4))
  const name=label+'_'+m.name
  if(!groups.has(name))groups.set(name,{m,parts:[]})
  groups.get(name).parts.push(g)
}
export function morph(g,target,name){
  for(const channel of ['position','normal']){
    const a=target.attributes[channel]
    a.name=name
    g.morphAttributes[channel]=[a]
  }
  return g
}
export function assemble(){
  scene.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(bones)
  for(const [name,{m,parts}] of groups){
    const g=join(parts)
    if(parts.length>1&&parts.some(p=>p.morphAttributes.position))throw Error('unmerged morph '+name)
    g.scale(.01,.01,.01)
    for(const a of g.morphAttributes.position||[])for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)*.01,a.getY(i)*.01,a.getZ(i)*.01)
    const mesh=new T.SkinnedMesh(g,m)
    mesh.name=name
    scene.add(mesh)
    mesh.bind(skeleton,new T.Matrix4())
  }
}

export function line(label,path,r,m,b,n=6,k=path.length*2,loop=false){
  part(label,tube(path.map(p=>p.slice(0,3)),r,n,k,loop),m,b)
}
export function trim(label,f,r,m,b,n=64){line(label,circle(n,f),r,m,b,7,n,true)}
export function bead(label,p,r,m,b,h=r,d=r,n=12){part(label,ellipsoid(...p,r,h,d,n),m,b)}
// Elliptical sections normal to the centreline, with a projected width axis.
export function sweep(path,axis,cols=12,rows=24,twist=0,uv){
  const spline=new T.CatmullRomCurve3(path.map(p=>V(...p)),false,'catmullrom',.45)
  const widths=path.map((p,i)=>[i/(path.length-1),p[3],p[4]??p[3]])
  let last
  const frames=series(rows,t=>{
    const d=spline.getTangent(t),across=V(...axis).projectOnPlane(d)
    if(last&&across.lengthSq()<.045)across.copy(last).projectOnPlane(d)
    if(last&&last.dot(across)<0)across.negate()
    last=across.normalize().clone()
    across.applyAxisAngle(d,twist*t)
    return [spline.getPoint(t),across,V().crossVectors(d,across),...sample(widths,t)]
  })
  return grid(cols,rows,(u,v)=>{
    const [p,x,z,w,h]=frames[Math.round(v*rows)],a=tau*u
    const q=p.clone().addScaledVector(x,Math.max(.003,w)*sin(a)).addScaledVector(z,Math.max(.003,h)*cos(a))
    return [...q.toArray(),...(uv?uv(a,v):[u,v])]
  },true,true)
}
