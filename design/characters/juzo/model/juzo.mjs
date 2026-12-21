// As in Yinling and Fujino, measurements are in cm, +Z is forward and –X is his right.
// V01/V02/V03 define the bind silhouette. The exported rig and rigid nodes use metres.
import * as T from '../../../../dist/vendor/three.js'
import {V,PI,tau,sin,cos,abs,sqrt,max,min,exp,clamp,lerp,fade,sample,grid,rings,tube,ellipsoid,join,random} from '../../../../dist/geometry.js'
import {cast,polygon,lathe,loft,armour,saveSculta} from './sculta.mjs'
import assert from 'node:assert/strict'

const two=[-1,1],rand=random(7848),sq=x=>x*x
const span=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const ring=(n,f)=>Array.from({length:n},(_,i)=>f(i/n*tau,i))
const unit=(...p)=>V(...p).normalize()
const signPow=(a,p)=>Math.sign(a)*abs(a)**p
const rot=(x,y,z,order='XYZ')=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,order))
const paint=new Map()
function mat(name,color,roughness=.62,metalness=0,map,opts={}){
  const material=new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide,...opts})
  if(map)paint.set(material,map)
  return material
}
const white=0xffffff
const fabric=(name,i,color=white)=>Object.assign(mat(name,color,.78,0,'textiles',{vertexColors:true}),{swatch:i})
const coal=fabric('Coal wool',0), teal=fabric('Peacock twill',1,0xecfcff),trouser=fabric('Drill',2,0xdce3ef),rust=fabric('Persimmon',3)
const velvet=mat('Wool shadows',0x241f28), turnup=mat('Turned lining',0xf2e1d2,.75,0,'c01-coat')
const swatch=(name,i,color,r,m,opts)=>Object.assign(mat(name,color,r,m,'materials',opts),{swatch:i})
const tawny=swatch('Forearm',0,0xfff3fd,.8,0,{vertexColors:true})
const brass=swatch('Chased brass',2,0xedd4dc,.37,.44),steel=swatch('Burnished iron',3,white,.46,.41)
const leather=swatch('Saddle leather',1,0xe0e2f8,.58,.02),edge=mat('Dark edge',0x392428,.54),welt=mat('Burnished edge',0x94553b,.6)
const boot=mat('Oiled hide',0xeee9f8,.51,.04,'c04-boots'),sole=mat('Worn sole',0x281e21,.77)
const stitch=mat('Flax thread',0xd49d65,.68),trim=mat('Gold braid',0xdfac61,.53,.26)
const gold=mat('Antique brass',0xd6964d,.32,.58),light=mat('Gilded bevel',0xffcf82,.28,.51)
const old=mat('Oxidised bronze',0x80482e,.45,.48),iron=mat('Blued steel',0x524753,.39,.53),dark=mat('Recess',0x21151a,.78)
const skin=mat('Sun tan',0xe69969,.79,0,null,{vertexColors:true}),nail=mat('Nail',0xe6a480,.6)
const faceMat=mat('Portrait',0xeddff0,.87,0,'face',{vertexColors:true})
const hairMat=mat('Iron grey',0xe3e0eb,.63,.02,'hair',{vertexColors:true})
const scene=new T.Scene(), prop=new T.Group(),arrow=new T.Group(), cord=new T.Group()
scene.name='Juzo';prop.name='Ballista';arrow.name='Quarrel';cord.name='String'
scene.add(prop);prop.add(arrow,cord)
const bones=[],base=new Map()
function bone(name,parent,x,y,z=0){
  const b=new T.Bone()
  b.name=name;b.i=bones.length;bones.push(b)
  base.set(b,V(x,y,z))
  b.position.copy(base.get(b))
  if(parent)b.position.sub(base.get(parent))
  b.position.multiplyScalar(.01)
  ;(parent||scene).add(b)
  return b
}
const hips=bone('pelvis',null,0,101),spine=bone('spine',hips,0,117),ribs=bone('ribs',spine,0,138,-1)
const neck=bone('neck',ribs,0,154,-1),head=bone('head',neck,0,166,1)
const limb=two.map(s=>{
  const side=s<0?'right ':'left ',joint=(name,b,x,y,z)=>bone(side+name,b,s*x,y,z)
  const thigh=joint('thigh',hips,12,99,0),shin=joint('shin',thigh,16,55,2.7),foot=joint('foot',shin,19,10,-1.3)
  const arm=joint('arm',ribs,25,148,-.6),elbow=joint('elbow',arm,34,120,-3.1),radius=joint('radius',elbow,34,120,-3.1),hand=joint('hand',radius,38,94.5,3.4)
  const tail=joint('coat',hips,16,107,-8),tip=joint('hem',tail,22,76,-13)
  return {s,arm,elbow,radius,hand,thigh,shin,foot,tail,tip}
})
const [R,L]=limb
const cape=bone('mantle',ribs,-17,150,-11),trainTop=bone('mantle back',ribs,-22,143,-13),capeEnd=bone('cape end',ribs,-31,111,-18)
const knot=bone('cravat',ribs,0,155,11),curl=bone('forelock',head,-2,181,8)
const sling=bone('sling',ribs,-5.2,129,16)
const loop=bone('hanger',hips,16,113,13.5)
const tabs=span(3,(u,i)=>bone('tally '+i,loop,14.5+3.6*u,102.3,15.7+i*.64))
scene.updateMatrixWorld(true)
const skeleton=new T.Skeleton(bones),groups=new Map()
const torso=y=>y>126?[spine,ribs,fade(y,126,141)]:[hips,spine,fade(y,107,119)]
const armRig=({arm,elbow,radius,hand})=>(y,x)=>y>136?[arm,ribs,fade(abs(x),28,17)*fade(y,136,150)]:
  y>114?[elbow,arm,fade(y,114,125)]:y>102?[radius,elbow,fade(y,103,114)]:[hand,radius,fade(y,92,99)]
const legRig=({thigh,shin,foot})=>y=>y>84?[thigh,hips,fade(y,88,103)]:y>23?[shin,thigh,fade(y,48,61)]:[foot,shin,fade(y,7,16)]
let section='Head'
function add(g,m,b){
  const {position:p,normal:n,uv}=g.attributes,N=p.count,rig=typeof b==='function'||b.isBone
  const ids=rig&&new Uint16Array(N*4),weights=rig&&new Float32Array(N*4)
  const tex=paint.has(m)
  if(!tex)g.deleteAttribute('uv')
  if(!m.vertexColors)g.deleteAttribute('color')
  else if(!g.attributes.color)g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(N*3).fill(1),3))
  for(let i=0;i<N;i++){
    if(tex){
      if(m.swatch!==undefined)uv.setXY(i,.5*(m.swatch%2)+.014+.472*uv.getX(i),.5*(m.swatch>>1)+.014+.472*(1-uv.getY(i)))
      else uv.setY(i,1-uv.getY(i))
    }
    if(sq(n.getX(i))+sq(n.getY(i))+sq(n.getZ(i))<1e-8)n.setXYZ(i,0,1,0)
    if(!rig)continue
    const q=b.isBone?b:b(p.getY(i),p.getX(i),p.getZ(i)),j=i*4
    if(q.isBone){ids[j]=q.i;weights[j]=1;continue}
    const [a,c,t,d,k=0]=q
    weights[j]=(1-t)*(1-k);weights[j+1]=t*(1-k);weights[j+2]=k
    if(weights[j])ids[j]=a.i
    if(weights[j+1])ids[j+1]=c.i
    if(weights[j+2])ids[j+2]=d.i
  }
  if(rig){
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  }
  if(!rig)g.scale(...bowSize.toArray())
  g.scale(.01,.01,.01)
  for(const target of g.morphAttributes.position||[])for(let i=0;i<target.count;i++)target.setXYZ(i,target.getX(i)*.01,target.getY(i)*.01,target.getZ(i)*.01)
  const name=[section,m.name,g.morphAttributes.position?.[0].name].filter(Boolean).join('_').replaceAll(' ','_')
  if(!groups.has(name))groups.set(name,{parts:[],m,parent:rig?null:b})
  groups.get(name).parts.push(g)
  return g
}
function assemble(){
  for(const [name,{m,parts,parent}] of groups){
    const g=join(parts)
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    const mesh=parent?new T.Mesh(g,m):new T.SkinnedMesh(g,m)
    mesh.name=name
    ;(parent||scene).add(mesh)
    if(!parent)mesh.bind(skeleton,new T.Matrix4())
  }
}
function line(path,r,m,b,n=6,steps=path.length*2,closed=false){
  return add(tube(path.map(p=>p.slice(0,3)),r,n,steps,closed),m,b)
}
function piping(f,r,m,b,k=56){return line(ring(k,f),r,m,b,6,k,true)}
function bead(p,r,h,d,m,b,n=12){return add(ellipsoid(...p.slice(0,3),r,h,d,n),m,b)}
function panel(g,f){
  const {position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++)uv.setXY(i,...f(uv.getX(i),uv.getY(i),p.getX(i),p.getY(i),p.getZ(i)))
  return g
}
function tint(g,f){
  const p=g.attributes.position,c=[]
  for(let i=0;i<p.count;i++)c.push(...f(p.getX(i),p.getY(i),p.getZ(i)))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  return g
}
const loopRect=(x,y,w,h,r=.25)=>{
  const p=[]
  for(const [u,v,a] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]]){
    for(let i=0;i<=4;i++){
      const t=(a+i/4)*PI/2
      p.push([x+u*(w/2-r)+r*cos(t),y+v*(h/2-r)+r*sin(t)])
    }
  }
  return p
}

// Height, half breadth, front, occiput, portrait row and temple offset in the 1254 px portrait.
// Square gonial angle, a long wedge-shaped nose and a full mass behind the ear.
const skull=[
  [164.15,.13,9.64,9.45,1217,5],[164.36,2.25,10.24,6.05,1194,128],
  [165,4.13,10.84,2.5,1155,219],[165.86,5.64,10.93,-2.18,1093,327],
  [166.94,6.83,10.64,-4.72,1017,405],[167.99,7.18,10.51,-5.81,957,415],
  [169.32,7.47,10.85,-6.9,878,420],[170.55,7.44,10.99,-7.73,800,426],
  [171.65,7.59,10.72,-8.68,730,429],[173.3,7.98,10.72,-9.52,614,441],
  [175.05,7.98,10.1,-10.12,499,442],[176.37,7.84,10.54,-10.14,414,432],
  [178.64,7.86,10.28,-9.62,275,421],[180.61,7.75,9.66,-8.75,166,399],
  [182.46,7.37,8.36,-7.88,102,392],[184.44,6.14,6.55,-6.21,78,335],
  [185.45,4.36,4.8,-4.65,64,240],[186.3,.05,.35,.2,48,2]]
function headAt(a,y){
  const [w,f,b,py,pw]=sample(skull,y),s=sin(a),c=cos(a),x=s*w,q=abs(x)
  let z=(f+b)/2+(f-b)/2*(c>0?c**.71:c)
  const bump=(h,k,r,d)=>exp(-sq((y-h)/r)-sq((q-k)/d))
  if(c>0){
    const bridge=1.27*bump(173.27,0,2.58,1.02)+1.43*bump(171.75,0,.96,1.09)
    const tip=.64*bump(171.54,1.18,.61,.65)-.36*bump(171.07,1.06,.2,.44)
    const brow=.61*bump(176.24,2.18,.55,2.25)+.32*bump(176.73,4.39,.62,1.5)
    const eye=-.92*bump(175.09,3.22,1.05,2.35)+.49*bump(174.98,3.18,.64,1.42)
    const cheek=.6*bump(173.35,4.7,1.25,1.86)-.45*bump(170.31,5.74,1.25,1.11)
    const lips=.45*bump(169.59,.66,.4,1.93)+.34*bump(168.93,.21,.34,1.79)-.19*bump(169.29,0,.105,2.99)
    z+=fade(c,0,.6)*(bridge+tip+brow+eye+cheek+lips-.25*bump(169.32,3.13,.41,.55))
  }
  const rise=4.9*fade(z,7,-5)*fade(y,174,165)
  const u=s*pw*(1+.106*c*c)
  const side=fade(c,.18,-.19)
  const px=lerp(627+u,627+Math.sign(x)*414*fade(c,-.94,-.41),side)
  return [x,y+rise,z,px/1254,1-lerp(py,728,side)/1254]
}
function portrait(){
  section='Face'
  const rows=184,cols=192
  const mask=grid(cols,rows,(u,v)=>{
    const [x,y,z,U,W]=headAt((u-.5)*tau,164.15+22.15*v)
    const shade=.19*fade(y,179,182)+.39*fade(z,6,-1)+.11*fade(abs(x),5.3,8.1)
    return [x,y,z,U,W,1-shade*.76,1-shade*.91,1-shade]
  },true)
  // Pack two independent eyelids into glTF. The open eye compresses into a single line.
  const {position:p,uv}=mask.attributes
  mask.morphAttributes.position=two.map(s=>{
    const blink=p.clone();blink.name=s<0?'Blink_R':'Blink_L'
    for(let i=0;i<p.count;i++){
      if(p.getZ(i)<4)continue
      const px=s*(uv.getX(i)*1254-627),py=(1-uv.getY(i))*1254
      if(px<73||px>303||py<447||py>542)continue
      const [upper,lower]=sample([[73,511,514],[105,487,517],[149,477,521],[190,474,522],[230,477,522],[270,487,514],[303,499,502]],px)
      const push=fade(px,73,116)*fade(px,303,258)*clamp((py-450)/(upper-450))*clamp((lower-py)/(lower-upper))
      const to=py+(lower-upper)*.99*push
      let j=i
      const at=k=>1254*(1-uv.getY(k))
      while(at(j-cols-1)<to)j-=cols+1
      const t=clamp((to-at(j))/(at(j-cols-1)-at(j)))
      const point=V().fromBufferAttribute(p,j).lerp(V().fromBufferAttribute(p,j-cols-1),t)
      blink.setXYZ(i,...point.toArray())
    }
    return blink
  })
  add(mask,faceMat,head)
  for(const s of two){
    // Recessed concha and rolled helix. Ear long axis slopes back at the top.
    const ear=(a,r,back=false)=>{
      const v=cos(a)*r,u=sin(a)*r
      const x=s*(8.43+1.18*u*(1+.1*v)+.25*v),y=172.65+2.94*v
      const lobe=.39*exp(-sq((v+.68)/.32)),rim=.5*exp(-sq((r-.8)/.17))
      const z=.67-1.48*u-.5*v+(back?-1.05*sqrt(1-r*r):rim+lobe-.46*exp(-sq(r/.45))+.4*sqrt(1-r*r))
      return [x,y,z,(627+s*(499+47*u+11*v))/1254,1-(664-143*v)/1254]
    }
    const earMat=mat('Pinna '+s,0xf3dee2,.84,0,'face')
    for(const b of [0,1])add(grid(48,21,(u,v)=>ear(u*tau,.005+.995*v,b),true,!!b),b?skin:earMat,head)
    line(span(36,t=>ear(-1.91+4.54*t,.82)),.094,skin,head,8,46)
    line(span(28,t=>ear(-.83+2.93*t,.53)),.087,skin,head,8,32)
    bead([s*7.84,172.22,1.59],.36,.51,.23,skin,head,12)
  }
}
// Tapered locks with individual ridges. Parallel transport keeps the highlights
// running lengthwise along the curve rather than wrapping around the silhouette.
function lock(nodes,axis,silver=false,value=1,b=head,n=22,k=10,depth=.5){
  const curve=new T.CatmullRomCurve3(nodes.map(p=>V(...p)),false,'catmullrom',.46)
  const widths=nodes.map((p,i)=>[i/(nodes.length-1),p[3]])
  let side=unit(...axis)
  const frames=span(n,t=>{
    const aim=curve.getTangent(t)
    side=side.clone().projectOnPlane(aim).normalize()
    return [curve.getPoint(t),side,side.clone().cross(aim),max(.003,sample(widths,t)[0])]
  })
  const angle=.12+rand()*.16,textureX=(silver?.54:.04)+rand()*.2
  const g=grid(k,n,(u,t)=>{
    const [c,a,d,w]=frames[Math.round(t*n)],p=u*tau+angle+.31*t
    const q=c.clone().addScaledVector(a,w*cos(p)).addScaledVector(d,w*depth*sin(p)*(1+.08*cos(5*p)))
    const shade=clamp((.69+.3*sin(PI*(t*.77+.05))+.063*sin(5*p))*value)
    return [...q.toArray(),textureX+.077*(1+cos(p)),.97-.9*t,shade,shade,shade]
  },true,true)
  add(g,hairMat,b)
}
function coiffure(){
  section='Crown'
  const cap=(a,t)=>{
    const c=cos(a),s=sin(a)
    const bottom=168.2+7.3*fade(c,-.54,-.08)+5.69*fade(c,.08,.78)-.84*exp(-sq(s/.18))*max(0,c)+.23*sin(27*a)
    const y=lerp(bottom,186.28,t),[w,f,b]=sample(skull,y)
    const r=(.46+1.11*sin(t*PI)+.62*max(0,-c)+.17*cos(21*a-1.5*t))*sqrt(1-t*t)
    const z=(f+b)/2+c*((f-b)/2+r)+.43*max(0,c)-1.63*fade(y,174,168)
    return [(w+r)*s,y+1.02*t,z,.05+.37*(.5+.5*cos(7*a)),t,.69,.66,.65]
  }
  add(grid(112,48,(u,v)=>cap((u-.5)*tau,v),true),hairMat,head)
  // Brush the front ridges up and back and leave the silver fan above the exposed ears.
  for(const s of two){
    for(let i=0;i<15;i++){
      const t=i/14,x=.1+7.1*t,y=180.38+1.04*sin(PI*t)-1.69*t*t+rand()*.51,z=9.86-4.31*t*t
      const sweep=s*(1.68+rand()*2.12),high=186.51+rand()*1.55-6.33*t*t
      const nodes=[[s*x,y,z-.64,.09],[s*x+s*(.18+rand()*.6),y+1.43,z+.23,.78],
        [s*x+sweep*.41,high-1.41,z-.24,1.22],[s*x+sweep*.68,high,z-3.51,1.28],
        [s*x+sweep,high-2.05,z-7.71,.94],[s*x+sweep*1.14,high-1.33+rand()*1.54,z-10.3,.007]]
      lock(nodes,[1,-s*t*.61,0],false,.74+rand()*.46,head,30,12,.72)
      if(i%2)lock(nodes.map(([x,y,z,w],j)=>[x+s*.22,y+(j===4?2.6:.81),z+.35,w*.218]),[1,-s*t*.46,0],false,1.39,head,21,8)
      const h=y-rand()*.64
      lock([[s*x,h,z-.07,.01],[s*x+s*.28,y+.71,z+.47,.33],[s*x+s*.97,y+1.54,z+.29,.42],
        [s*x+sweep*.72,high-.88,z-.51,.12],[s*x+sweep*.89,high+.59,z-2.7,.01]],[1,0,0],i===11,.88,head,22,7)
    }
    for(let i=0;i<16;i++){
      const t=i/15,y=180.41-5.38*t,z=6.01-2.53*t,grey=i%6!==0
      const nodes=[[s*(5.13+t*1.57),y-.51,z+1.12,.12],[s*(6.85+t),y+.38,z+.65,.64],
        [s*(8.29+.5*t),y+.26,z-1.52,1.02],[s*(9.34+.91*rand()),y-.85+rand()*.69,z-3.61,.78],
        [s*(10.71+rand()),y-.67+rand()*1.21,z-4.76,.38],[s*(11.1+rand()),y+.51+1.91*rand(),z-5.98-rand(),.011]]
      lock(nodes,[0,1,0],grey,.75+rand()*.53,head,24,10,.75)
    }
    for(let j=0;j<8;j++){
      const y=174.21+j*.48
      lock([[s*7.34,y,4.37,.38],[s*7.85,y-1.69,3.56,.54],[s*7.72,y-3.83,3.03,.41],[s*7.24,y-5.77,4.35,.009]],[0,0,1],true,.65+rand()*.36)
    }
  }
  for(let j=0;j<3;j++)for(let i=0;i<21;i++){
    const a=1.88+(tau-3.76)*i/20+.03*j,s=sin(a),c=cos(a)
    const h=167.7+4.63*j+2.79*s*s+rand()*1.38
    const path=span(5,(t,k)=>{
      const v=a-.099*sin(a)*t+.062*sin(i)*t
      const y=h+9.62-10.22*t+3.39*fade(t,.77,1)*rand()
      const [w,f,b]=sample(skull,min(186.11,y)),r=[.26,1.44,2.32,2.2,2.77,3.42+rand()*1.57][k]
      const tuck=fade(y,175,168)
      return [(w+r)*sin(v),min(187.54,y)+.48*cos(i*.51)*t*t,(f+b)/2+((f-b)/2+r+.6)*cos(v)-1.03-2.31*tuck,[.26,1.28,1.56,1.19,.68,.014][k]]
    })
    lock(path,[c,0,-s],false,.71+rand()*.52,head,22,10,.74)
  }
  lock([[-.1,181.9,8.6,.33],[-1.71,183.48,10.6,.95],[-3.11,181.55,11.21,.71],
    [-2.96,178.79,11.26,.52],[-2.27,175.8,11.3,.19],[-2.04,173.46,11.74,.016]],[1,0,0],false,1.14,curl,40,14)
  lock([[.1,182,8,.15],[-2.13,183.44,10.9,.31],[-3.48,181.81,11.6,.24],[-3.44,178.3,11.35,.11],[-3.08,177,11.5,.02]],[1,0,0],false,1.48,curl)
  for(let i=0;i<8;i++){
    const s=i%2?1:-1,x=(rand()-.5)*12
    lock([[x,183.2,5,.74],[x+s*1.5,186.6,4,.68],[x+s*2.1,187+rand()*.91,1.6,.29],[x+s*1.57,187.68+rand()*.71,-2.85,.021]],[0,0,1],false,1.13)
  }
}
function whiskers(){
  section='Beard'
  // Independent tapered tufts follow the surface from the sideburns round the mandible.
  for(const s of two){
    for(let i=0;i<159;i++){
      const u=rand(),a=s*(.009+u*1.51)
      const top=166.41+.52*fade(u,.35,.71)+4.29*fade(u,.66,.99)+rand()*1.09
      const end=164.01+.83*rand()+2.21*u*u
      const bias=rand()*.08,curve=rand()*.085
      const pts=span(4,(t,k)=>{
        const y=lerp(top,end,t),w=a+curve*t+.032*sin(i)*t
        const [x,h,z]=headAt(w,max(165.34,y))
        const off=[-.19,-.07,.067,.136,.19][k]+bias
        return [x+off*sin(a),h+min(0,y-165.34)+u*.21,z+off*cos(a)-.51*fade(t,.68,1),[.026,.081,.098,.066,.005][k]*(.33+.91*rand())]
      })
      const grey=rand()<(u<.36?.98:.81)
      lock(pts,[cos(a),0,-sin(a)],grey,(grey?.55:.66)+rand()*.4,head,9,6,.67)
    }
    for(let i=0;i<51;i++){
      const t=rand(),x=.05+3.04*t,z=11.58-.85*t*t,y=170.72-.2*t
      lock([[s*x,y,z-.67,.021],[s*(x+.22),y-.32,z-.43,.052],
        [s*(x+.4),169.92-.22*t,z-.44,.032],[s*(x+.47+rand()*.21),169.78-.74*t*t+.23*rand(),z-.39,.005]],
        [1,.31*s,0],rand()<.61,.48+.35*rand(),head,9,6)
    }
  }
}

export function build(){
  portrait();coiffure();whiskers();jacket();tails();legs();boots();arms();hands();harness();mantle();ballista();saveSculta()
  assemble()
  scene.updateMatrixWorld(true)
  const animations=motion()
  return {scene,paint,bones,animations,prop,arrow,limb,holdPoint,handles,gripDepth,bowSize,drawTime,settleTime,palmSeat,cradleFrame}
}

// Soft goods. Offsets run normal to the garment, with an actual turn at each visible edge.
function shell(point,w,h,outer,inside,b,depth,ends='lrbt'){
  add(grid(w,h,(u,v)=>point(u,v,0),!ends.includes('l')),outer,b)
  add(grid(w,h,(u,v)=>point(u,v,-depth),!ends.includes('l'),true),inside,b)
  for(const e of ends){
    const side='lr'.includes(e),f='rt'.includes(e)?1:0
    add(grid(side?h:w,1,(u,v)=>side?point(f,u,-depth*v):point(u,f,-depth*v)),outer,b)
  }
}
const shade=(q,t=q)=>[q,q,t]
const chest=[
  [108,20.8,14.38,-.62],[113,20.21,14.36,-.48],[118.3,20.14,14.32,-.36],
  [122.4,21.83,15.42,-.4],[126,21.52,15,-.51],[131,23.41,15.72,-.19],
  [137,25.81,16.53,.06],[143.5,27.82,16.61,-.37],[148,28.35,15.37,-.92],
  [151,27.93,13.88,-1.36],[154,25.02,11.91,-1.61],[156,19.71,10.51,-1.82],
  [158.3,12.09,8.83,-1.57],[159.2,8,6.12,-1.04],[160.1,3,3,-.88]]
function coat(a,y,o=0){
  const [w,d,z]=sample(chest,y),s=sin(a),c=cos(a)
  const back=fade(c,.06,-.53),side=fade(abs(s),.28,1)
  const ribs=fade(y,152,143)*fade(y,116,121)
  const fold=(.34*sin(1.26*y-5*s)+.21*sin(1.71*y+8.33*a)+.3*cos(.71*y+6.2*abs(s)))*ribs
  const diag=(.81*sin(.93*y+7.16*s+2.7*sin(3*a))+.34*cos(y*1.78+4.6*a))*fade(y,141,124)*fade(y,116,122)
  const ripple=(fold+diag)*(.36+.46*side)+.21*sin(a*21)*fade(y,142,157)
  const flat=lerp(.83,.99,fade(y,148,157))
  const x=(w+o+ripple*.61)*signPow(s,flat)
  const pectoral=.92*exp(-sq((y-140)/6.47)-sq((abs(x)-10.1)/7.42))*max(c,0)
  const trench=1.06*exp(-sq(x/2.44))*back
  const q=clamp(.973+.09*ripple-.27*side-.29*fade(y,151,158)-.17*trench)
  return [x,y,z+(d+ripple+o-trench)*signPow(c,flat)+pectoral,Math.min(.9999,1-abs(a/PI)),(y-107)/54,...shade(q)]
}
function jacketAt(x,y,o=0,back=false){
  const [w]=sample(chest,y),a=Math.asin(signPow(clamp(x/w,-1,1),1/lerp(.83,.99,fade(y,148,157))))
  const p=coat(back?PI-a:a,y)
  return [x,y,p[2]+(back?-o:o)]
}
const lapel=mat('Worsted lapels',0xfffcf9,.73,0,'c01-coat')
function jacket(){
  section='Tunic'
  const throat=[[147,12.7,11,.4],[154,10.2,9.3,-.3],[159,8.24,8.77,-.37],[164,7.37,8.2,-.29],[167.2,7.14,8.33,-.12],[171,6.9,8.2,-.39],[174.51,6.13,7.6,-.73]]
  add(rings(throat,72,47,(a,y,w,d,z)=>{
    const s=sin(a),c=cos(a),v=fade(y,154,168)
    const muscle=.61*exp(-sq((abs(s)-.19-.64*v)/.12))*max(0,c)+.37*exp(-sq((y-161.13)/1.12)-sq(a/.22))
    const q=clamp(.6+.24*c+.19*muscle-.26*fade(y,161,168))
    return [(w+muscle)*s,y,z+(d+muscle)*c,.5+a/tau,(y-147)/28,q,q*.95,q*.91]
  }),tawny,(y)=>y>164?[neck,head,.66*fade(y,164,173)]:[ribs,neck,fade(y,152,164)])
  add(grid(128,88,(u,v)=>coat((u-.5)*tau,108+52.1*v),true),coal,torso)
  for(const s of two){
    line(span(46,t=>coat(s*(.85+.3*t),116+36*t,.04)),.092,edge,torso)
    line(span(44,t=>coat(s*(2.38-.31*t),116+37*t,.06)),.099,edge,torso)
    line(span(19,t=>jacketAt(s*(9.91+t*18),157.34-6.76*t,.29)),.18,edge,torso)
  }
  line(span(40,t=>coat(PI,111+46*t,.05)),.106,welt,torso)
  // The lapel that fastens at his right ribs overlaps the inner facing.
  function facing(side,u,v,o=0){
    const path=side>0?[[0,-7,-7.16,134.42],[.23,-3.04,1.37,138],[.72,4.1,14.27,148.83],[.78,4.91,13.91,149.52],[1,7.33,7.78,155.64]]:
      [[0,1.2,1.04,141],[.31,-1,-6.1,144],[.61,-3.68,-13.16,149],[.68,-4.31,-12.63,149.38],[1,-7.41,-7.72,155.64]]
    const [a,b,y]=sample(path,v),x=lerp(a,b,u)
    return [...jacketAt(x,y,.45+o+(side>0?.54:0)+.29*sin(PI*u)),.549+x*.00271,.646+(y-146)*.00331]
  }
  for(const s of two){
    const f=(u,v,o)=>facing(s,u,v,o)
    shell(f,18,38,lapel,velvet,torso,1.38)
    line(span(46,t=>f(1,t,.13)),.29,trim,torso,7,59)
    line(span(37,t=>f(.88,t,.11)),.078,edge,torso)
    line(span(32,t=>f(0,t,.12)),.162,velvet,torso)
  }
  line(span(35,t=>jacketAt(-7.61+.65*t,112+22.46*t,.38)),.192,trim,torso)
  for(const y of [131.21,123.13])button(jacketAt(-5.84,y,.41),1.08,torso)
  collar()
  neckcloth()
}
function button(p,r,b){
  const [x,y,z]=p
  bead([x,y,z],r*1.15,r*1.15,r*.53,edge,b)
  bead([x,y,z+.32*r],r,r,r*.67,gold,b,16)
  piping(a=>[x+.83*r*cos(a),y+.83*r*sin(a),z+.68*r],r*.079,light,b,18)
}
function collar(){
  function up(u,v,o=0){
    const a=lerp(.62,tau-.62,u),c=cos(a),s=sin(a)
    const y=152.8+v*(11.24-2.03*c)+.57*cos(2*a)
    const q=(1-v)**2*.88+v*.23+o
    return [(9.32+q)*s,y,-.38+(10.76+q)*c+1.21*c*c,.03+.94*u,.09+.8*v]
  }
  shell(up,74,14,coal,velvet,ribs,.61)
  line(span(88,u=>up(u,1,-.21)),.341,trim,ribs,8,95)
  line(span(88,u=>up(u,.09,0)),.163,edge,ribs)
  for(const u of [0,1])line(span(14,v=>up(u,v,-.14)),.351,trim,ribs,8)
}

// A sweep with varying elliptical cross-section. The wide axis is transported along the path.
function sweep(points,axis,n=12,k=22,uv=(u,t)=>[u,t]){
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'catmullrom',.47)
  const sizes=points.map(([,,,w,d=w],i)=>[i/(points.length-1),w,d])
  let x=unit(...axis)
  const rows=span(k,t=>{
    const y=curve.getTangent(t)
    x=x.clone().projectOnPlane(y).normalize()
    return [curve.getPoint(t),x,x.clone().cross(y),...sample(sizes,t)]
  })
  return grid(n,k,(u,t)=>{
    const [c,x,z,w,d]=rows[Math.round(t*k)]
    const p=c.clone().addScaledVector(x,max(.005,w)*sin(u*tau)).addScaledVector(z,max(.005,d)*cos(u*tau))
    return [...p.toArray(),...uv(u,t)]
  },true)
}
function neckcloth(){
  section='Cravat'
  const cloth=mat('Scarf folds',0xf4dfdc,.85,0,'a05-scarf')
  const scarf=[[148,5,3,10],[150,7.19,4.41,9],[153,8.01,6.21,6.44],[156,9.64,10.71,.06],[159,9.3,10.02,-.28],[161.1,8.48,9.2,-.42],[161.67,7.55,7.21,-.31]]
  add(rings(scarf,48,34,(a,y,w,d,z,x,t)=>{
    const c=cos(a),s=sin(a),o=.31*sin(y*2.82+s*7.1)
    return [s*(w+o),y-2.35*max(0,c)*fade(y,156,161),max(-9.34,z+c*(d+o)),.04+.91*t,.5+.39*s]
  }),rust,ribs)
  for(const s of two){
    add(sweep([[s*8.51,159.7,1.9,.64],[s*7,158.91,6.64,2.1,1.12],[s*4.53,156.62,10.46,2.42,1.69],[s*2.43,153.91,12.72,1.72],[0,153,13.3,.8]],[0,1,0],21,26,(u,v)=>[s>0?.72+.13*v:.09+.17*v,.69+.092*cos(u*tau)]),cloth,ribs)
    add(sweep([[s*5.96,158,7.1,.83],[s*5.31,157.14,9.17,1.6,.83],[s*3.79,156.25,11.53,1.13,.82],[s*.62,153.62,12.81,.75]],[0,1,0]),rust,ribs)
  }
  add(sweep([[-3.12,154.63,10.4,.35],[-1.12,154.44,12.42,3.13,2.4],[1,153.33,13.17,2.76,2.24],[3.26,152.51,12.12,.86]],[0,1,0],24,28,(u,v)=>[.37+.26*v,.54+.076*cos(tau*u)]),cloth,knot)
  for(const [s,offset] of [[1,.3],[-1,1.15]]){
    const q=(u,v,o=0)=>{
      const x=lerp(s*1.39-2.33,s*1.39+2.21,u)*(.12+sin(.3+v*2.83)*.93)-s*1.9*v
      const y=145.09+9.24*v+(s===1?.6:0),z=jacketAt(x,y)[2]
      return [x,y,z+.59+offset+o+.53*sin(tau*u+v*2.33),.321+.133*u,.135+.386*v]
    }
    shell(q,17,20,cloth,rust,knot,.31)
  }
}

// The border is sewn to the curved cloth on both the mantle and the coat.
function frieze(f,b,n){
  for(const v of [.04,.87,.995])line(span(n*4,u=>f(u,v)),v===.87?.094:.21,trim,b)
  for(let i=0;i<n;i++){
    const arrow=(u,v)=>{
      const d=v<.46?v*.369:.058
      return f((i+.5+(u*2-1)*d*2.03)/n,.146+.712*v)
    }
    add(grid(4,11,arrow),trim,b)
  }
}
function stitchPath(f,n,b,w=.045){
  for(let i=0;i<n;i++)line([f((i+.07)/n),f((i+.72)/n)],w,stitch,b,4,2)
}
function tails(){
  section='Coattails'
  for(const {s,tail,tip,thigh} of limb){
    const drape=(u,v,o=0)=>{
      const front=fade(u,.65,0),back=fade(u,.38,1)
      const left=s>0
      const h=64+front*(left?9:13)-back*18-2*sin(PI*u*4)
      const y=lerp(h,115.23,v)
      const p=clamp((115-y)/44),q=fade(y,110,77)
      const top=lerp(-6.53,left?1.81:-1.73,q)
      const gap=fade(y,94,46)*.116
      const a=lerp(s*Math.asin(top/(20.71+11*p)),PI-gap,u)
      const ripple=(.82*cos(13*a+.51*p)+.6*sin(8*a+1.21*p)+.47*sin(5*a+2.7*s*p))*p
      const w=20.71+12*p+1.18*q+ripple+o
      const z=14.35+5.12*p+.75*q+ripple+o
      const k=.823+.055*q
      const x=s*w*signPow(sin(a),k)
      const depth=-.71+z*signPow(cos(a),k)-max(0,90-y)*.174*back
      const lit=clamp(.87-.34*fade(y,105,115)+ripple*.087-.13*back)
      return [x,y,depth,u,v,...shade(lit)]
    }
    const rig=(y,x,z)=>{
      const step=fade(z,-11,9)*fade(y,109,90)
      return y<89?[tip,tail,fade(y,58,89),thigh,step]:[tail,hips,fade(y,89,111),thigh,step]
    }
    shell(drape,84,48,coal,teal,rig,.71)
    line(span(82,u=>drape(u,.002,-.18)),.377,trim,rig)
    line(span(82,u=>drape(u,.033,.12)),.106,welt,rig)
    for(const u of [0,1]){
      line(span(39,v=>drape(u,v,-.14)),.31,trim,rig)
      line(span(39,v=>drape(lerp(.011,.989,u),v,.03)),.119,edge,rig)
    }
    if(s<0){
      frieze((u,v)=>drape(.006+.555*u,.018+v*.13,.134),rig,12)
      const hip=(u,v,o)=>drape(.018+u*.432,.691+v*.251+.073*cos(PI*u),o+.88)
      shell(hip,27,10,teal,velvet,rig,.49)
      line(span(26,u=>hip(u,.041,.08)),.29,trim,rig)
      line(span(17,v=>hip(.017,v,.05)),.194,trim,rig)
      const seam=(u,v,o=0)=>drape(.103+.125*u,.394+.173*v-.033*u,.119+o)
      add(grid(14,16,seam),trouser,rig)
      for(const k of [0,1]){
        stitchPath(t=>seam(t,k,.044),8,rig,.065)
        stitchPath(t=>seam(k,t,.044),7,rig,.065)
      }
    }else{
      button(drape(.058,.859,.42),1.12,rig)
      button(drape(.051,.645,.41),1.06,rig)
      stitchPath(t=>drape(.784,.56+.42*t,.14),15,rig,.061)
    }
  }
}

const pants=mat('Trouser seams',0xe4dcdc,.75,0,'c03-trousers',{vertexColors:true})
function legs(){
  section='Trousers'
  for(const l of limb){
    const {s,thigh}=l,b=legRig(l)
    const outline=[[35,6.1,6.5,0,17.54],[41.5,7.46,7.95,.3,17.39],
      [44,8.7,9.52,.87,17.21],[46.5,9.1,10.12,1.51,16.69],[48,8.69,10.78,2.16,16.52],
      [51.6,10.82,11.83,2.39,16.24],[54.38,9.61,11.01,2.6,16.12],[57.11,10.71,11.59,2.28,15.89],
      [60.8,10.35,10.82,2.19,15.63],[66,10.65,11.42,1.87,15],[78,11.8,12.25,1.4,13.98],
      [88,12.28,12.58,.74,12.38],[94.49,12.21,12.74,.19,11.41],[102,11.52,12.48,0,10.1],[110.61,10,11.86,-.56,9.94]]
    function breeches(a,y,o=0){
      const [w,d,z,x]=sample(outline,y),c=cos(a),i=sin(a)
      const atKnee=fade(y,72,58)*fade(y,40,44)
      const wrinkle=atKnee*(1.01*sin(y*1.013+i*3.1+2.29*c*s)+.63*cos(y*.694-4*i*s)+.33*sin(6*a+1.6*y))
      const longFold=fade(y,47,74)*(.53*sin(7*a-.11*y)+.52*cos(4*a+1.43*s))
      const q=o+wrinkle+longFold
      const xpos=s*x+(w+q)*i,ypos=y+.89*sin(a*3+y*.27)*atKnee,depth=z+(d+q)*c
      const u=(s<0?.307:.693)+(.043+.025*fade(y,41,56))*i,v=.134+.729*((y-35)/75)
      const dark=clamp(.88+.109*(wrinkle+longFold)-.36*fade(y,65,84)-.18*fade(y,45,40))
      return [xpos,ypos,depth,u,v,...shade(dark)]
    }
    add(grid(64,80,(u,v)=>breeches((u-.5)*tau,35+75.61*v),true),pants,b)
    line(span(60,t=>breeches(.12*s,41.6+47*t,.051)),.082,edge,b)
    stitchPath(t=>breeches(1.51*s,42.3+45.3*t,.07),34,b)
    if(s<0){
      const patch=(u,v)=>[...breeches(-.75+.802*u,61.59+v*8.13+1.5*u,.22).slice(0,3),.1+.8*u,.1+.8*v]
      add(grid(18,16,patch),trouser,b)
      for(const t of [0,1]){
        stitchPath(u=>patch(u,t),9,b,.079)
        stitchPath(v=>patch(t,v),9,b,.084)
      }
    }
  }
}

const move=(x,y,z)=>' | move('+[x,-z,y].map(x=>+x.toFixed(5)).join()+')'
const round=r=>' | bevel(top_rim,'+r+',segs=2) | bevel(bottom_rim,'+r+',segs=2)'
const front=' | rot(90,0,0)'
function frame(name,w,h,d,e,center,b,yaw=0){
  const [x,y,z]=center
  const cmd=polygon(loopRect(0,0,w,h,e*1.16),d)+' | cut('+polygon(loopRect(0,0,w-2*e,h-2*e,e*.55),d*1.61)+')'+round(e*.13)+front+
    ' | rot(0,0,'+(yaw*180/PI).toFixed(4)+')'+move(x,y,z)
  add(cast(name,cmd,gold,null,{flat:true}),gold,b)
  const pt=(a,t=0)=>[x+a*cos(yaw)+t*sin(yaw),y,z-a*sin(yaw)+t*cos(yaw)]
  line([pt(-w*.47,d*.56),pt(-w*.22,d*.82),pt(w*.01,d*.71)],e*.36,light,b,8,8)
}
function boots(){
  section='Boots'
  for(const l of limb){
    const {s,foot,shin}=l,b=legRig(l),side=s<0?'right':'left',bx=s*19
    // Stacked heel and forefoot, swept instep and separate riveted scuff guard.
    const last=[[-10.4,.09,.24,7.44],[-9.2,3.97,4.25,8.1],[-5.8,6.16,5.92,8.53],[-1.43,6.54,6.86,8.41],
      [3.1,6.31,6.48,8.12],[6.8,6.45,5.07,7.04],[10,6.93,4.39,6.47],[15.4,7.34,3.99,6.09],
      [18.52,6.74,3.26,5.47],[21.24,4.46,2.41,5.15],[22.51,2.46,1.68,5.16],[23,.08,.1,5.1]]
    const upper=(a,z,o=0)=>{
      const [w,d,y]=sample(last,z)
      const flex=.26*exp(-sq((z-6)/4.8))*sin(3.1*z+1.92*sin(a))
      return [bx+(w+o)*signPow(sin(a),.79),y+(d+o+flex)*signPow(cos(a),.81),z,.207+.081*sin(a),.409-.223*clamp((z+5)/26)]
    }
    add(grid(48,51,(u,v)=>upper(u*tau,lerp(-10.4,23,v)),true,true),boot,foot)
    const tread=(a,y,o=0)=>{
      const z=6.41+17.3*signPow(cos(a),.836)
      const [w]=sample(last,clamp(z,-9.4,22.41))
      return [bx+(6.44+.2*w+.53*fade(z,6,16)+o)*signPow(sin(a),.41),y,z]
    }
    const outsole=[[.02,-.38],[.19,0],[2.77,.07],[3.22,.31],[3.65,.14],[3.87,-.38]]
    add(cast(side+'Outsole',loft(outsole.map(([y,o])=>[y,ring(44,a=>{
      const [x,,z]=tread(a,y,o)
      return [x,z]
    })])),sole),sole,foot)
    for(const y of [2.9,3.58])piping(a=>tread(a,y,.26),y===2.9?.14:.19,y===2.9?dark:welt,foot)
    const toe=(u,v)=>{
      const a=(u-.5)*2.39,z=20.01+3.37*cos(a)
      return [bx+6.46*sin(a)*(1-.21*v),3.44+3.34*v-.31*sq(a)*v,z-.44*v-.44*v*v,.209+.076*sin(a),.118+.036*v]
    }
    add(armour(side+'Toe',toe,22,8,gold,.21),gold,foot)
    line(span(23,t=>toe(t,1)),.12,light,foot)
    for(const t of [.08,.23,.77,.92])bead(toe(t,.56),.18,.18,.17,light,foot)
    const shaftRows=[[7,5.8,6.41,-1],[10,6.34,7.43,-.99],[13,6.63,7.58,-.6],[17.81,6.14,7.37,-.87],
      [22.66,6.73,7.84,-.61],[28.13,7.11,8.06,-.34],[34,7.84,8.36,-.43],[39,8.59,8.94,-.35],[42,9.21,9.51,-.45]]
    function shaft(a,y,o=0){
      const [w,d,z]=sample(shaftRows,y),i=sin(a),c=cos(a)
      const roll=(.44*sin(y*1.16+3.21*i*s)+.29*sin(.99*y-2.73*i*s)+.23*cos(3.21*a+y*1.54))*exp(-sq((y-20.1)/8.1))
      const h=y-2.48*fade(y,15,8)*c*c
      return [s*(19-1.65*fade(y,10,42))+(w+roll+o)*i,h,z+(d+roll+o)*c,.207+.083*i,y<35?.36+.364*(y-7)/28:.911+.024*(y-35)/7]
    }
    shell((u,v,o)=>shaft((u-.5)*tau,9.32+32.53*v,o),56,43,boot,edge,b,.65,'t')
    for(const y of [41.69,10.59])piping(a=>shaft(a,y,.03),.221,welt,b)
    for(const a of [0,PI]){
      line(span(34,t=>shaft(a,11+t*30,.06)),.145,edge,b)
      stitchPath(t=>shaft(a+.023,11+t*30,.098),22,b)
    }
    function strap(a,v,o=0){
      const [x,y,z]=shaft(a,32.5+4.12*v+.39*sin(a),.88+o)
      return [x,y,z,.5-.46*cos(4*a),.37+.28*v]
    }
    shell((u,v,o)=>strap((u-.5)*tau,v,o),54,6,leather,edge,shin,.91,'bt')
    for(const v of [.035,.965])piping(a=>strap(a,v,.02),.122,welt,shin)
    for(const a of [-.95,-.67,-.39,.98])bead(strap(a*s,.5),.21,.21,.16,dark,shin)
    frame(side+'BootBuckle',5.36,5.82,.67,.62,strap(s*.16,.5,.27),shin,s*.16)
  }
}

const handMat=mat('Weathered hands',0xe2d1c9,.81,0,'a06-grip',{vertexColors:true})
const guard=mat('Laced cuff',0xf5e9ed,.51,.023,'a03-bracer')
function arms(){
  section='Sleeves'
  for(const l of limb){
    const {s,arm,elbow}=l,b=armRig(l)
    const outline=[[94.61,1.31,1.69,3.26,37.97],[96,3.1,3.73,3.08,37.83],
      [102,3.81,4.48,1.5,36.91],[108,5.1,5.54,.04,36],[113,6.38,6.32,-1.18,35.42],
      [117.4,6.56,6.93,-2.41,34.49],[121,5.58,6.62,-3.13,33.61],[126,6.21,6.64,-2.41,31.76],
      [131,7.12,7.89,-1.74,30.74],[137,6.3,7.05,-1.18,29.03]]
    const fore=(a,y,o=0)=>{
      const [w,d,z,x]=sample(outline,y)
      const i=sin(a),c=cos(a)
      const muscle=.32*sin(3*a+2.5*s*fade(y,103,119))+.21*sin(5*a-1.35*s*fade(y,106,120))+.13*cos(8*a+y*.12)
      const q=clamp(.89+muscle*.12+.052*c-.21*fade(y,117,123)-.23*fade(y,111,105)-.16*fade(i*s,-.34,-1))
      return [s*x+(w+muscle+o)*i,y,z+(d+muscle+o)*c,a/tau,(y-94.6)/42.4,q,q*.95,q*.94]
    }
    add(grid(46,56,(u,v)=>fore(tau*u,94.61+42.39*v),true),tawny,b)
    for(const angle of [.22,1.03,1.87]){
      const path=span(13,t=>[...fore(s*(angle+.41*t+.1*sin(t*4.5)),105+13*t,-.162).slice(0,3),.05+.078*sin(PI*t)])
      add(sweep(path,[1,0,0],6,16),skin,b)
    }
    const sleeveRows=[[121.71,6.82,7.33,-2.84,33.21],[124.4,8.96,9.21,-2.31,32.51],[128,9.34,10.47,-2.02,32.14],
      [130.41,8.21,9.58,-1.78,31.12],[133.66,8.46,9.83,-1.47,30.15],[138,8.34,10.17,-1.09,28.82],
      [144,9.26,10.94,-1,26.91],[149,9.08,10.74,-1.24,25.1],[153,7.23,9.05,-1.19,24.17],
      [155,3.19,6.08,-1.5,22.13],[156,.36,.46,-1.5,21]]
    const sleeve=(a,y,o=0)=>{
      const [w,d,z,x]=sample(sleeveRows,y),i=sin(a),c=cos(a)
      const rolls=fade(y,145,127)*(.6*cos(y*1.17+4.8*i*s)+.34*sin(y*1.5+3.74*c)+.39*sin(6*a+.31*y))
      const fold=rolls+.53*sin(a*6+y*.13)*fade(y,131,140)
      const q=clamp(.92+fold*.12-.35*fade(s*i,-.39,-1))
      return [s*x+(w+fold+o)*i,y+(2.61*s*i+.81*c)*fade(y,145,126),z+(d+fold+o)*c,.5+a/tau,(y-120)/36,...shade(q)]
    }
    add(grid(54,48,(u,v)=>sleeve((u-.5)*tau,121.71+34.29*v),true),coal,b)
    const roll=(u,v,o)=>{
      const a=(u-.5)*tau
      const y=120.63+7.72*v+.63*sin(a*3+v*1.7)
      const [x,h,z]=sleeve(a,y,1.24+o+.55*sin(PI*v*3+.5*sin(a*3))+.46*sin(PI*v))
      return [x,h,z,.237+.021*sin(a*4+v),.647+.047*v]
    }
    shell(roll,54,17,turnup,coal,b,1.91,'bt')
    for(const t of [.02,.97])piping(a=>roll(a/tau,t,.03),.176,edge,b)
    const tab=(u,v,o)=>sleeve(s*(.48+.406*u),124.9+7.59*v,2.68+o-2.12*v)
    shell(tab,10,16,coal,edge,b,.52)
    button(tab(.5,.414,.56),.83,b)
    cuff(s,l.radius)
  }
}

function cuff(s,elbow){
  const profile=[[0,4.48,4.77],[.09,4.49,4.63],[.22,4.11,4.46],[.51,4.46,5.04],[.76,5.3,5.57],[.9,5.89,6.04],[1,6.05,6.2]]
  const shape=(a,v,o=0)=>{
    const [w,d]=sample(profile,v),phi=a+.41*s
    return [s*(37.97-v*1.91)+(w+o)*sin(phi),94.81+11.75*v+.65*s*sin(phi)+.93*cos(phi),
      3.28-v*2.87+(d+o)*cos(phi),.5+(.108+v*.083)*sin(a),.07+v*.796]
  }
  shell((u,v,o)=>shape((u-.5)*tau,v,o),48,24,guard,edge,elbow,.57,'bt')
  add(grid(48,3,(u,v)=>shape(u*tau,.014+.078*v,-.43-1.48*v),true),edge,elbow)
  for(const v of [.013,.124,.876,.99])piping(a=>shape(a,v,.064),.132,welt,elbow,38)
  for(const v of [.078,.931])for(const a of [0,-1.19,1.19,2.44,-2.44])bead(shape(a,v,.03),.4,.42,.33,gold,elbow)
  for(const h of [.177,.431,.683]){
    for(const k of two){
      const start=.211*k
      for(const v of [h,h+.142]){
        const hole=shape(start,v,.033)
        bead(hole,.31,.31,.26,dark,elbow)
        piping(a=>shape(start+.061*cos(a),v+.024*sin(a),.174),.074,gold,elbow,10)
      }
      line(span(6,t=>shape(lerp(start,-start,t),h+t*.142,.21+sin(PI*t)*(k<0?.38:.061))),.133,welt,elbow,6,9)
    }
  }
}

// All digits share poses with the nails. In the hand frame +Z runs along the
// cylindrical grip towards the thumb. The sling grip is flatter and wider.
const holdPoint=s=>V(-s*3.76,-7.53,-.14)
// The rear carry handle is only for drawing the weapon. When firing, his right
// arm wraps over the stock. Keep these coordinates in the assembled bow's frame.
const palmSeat=V(-4.17,-22.81,9.88)
function cradleFrame(turn=0){
  const a=.499+.504*turn,b=.437-.444*turn
  return basis(V(-sin(b)*cos(a),-sin(b)*sin(a),-cos(b)),
    V(-cos(b)*cos(a),-cos(b)*sin(a),sin(b)),V(-sin(a),cos(a),0))
}
function handSurface({s,hand},pose){
  const {x:wx,y:wy,z:wz}=base.get(hand),grip=pose===1,sling=pose===2
  const palm=[[ -9.82, .35,3.16,-.18,.32],[-9.03,1.33,4.42,.05,.12],[-7.8,1.99,4.86,0,.03],
    [-5.44,2.39,4.72,-.09,.18],[-3.38,2.68,4.23,.13,.12],[-.64,2.81,3.65,.05,.07],[1.25,3.02,3.68,-.21,.11],[3.78,3.28,4.01,-.99,.53],[5.33,2.71,3.69,-1.37,.71]]
  const cradle=pose===4,fromStock=cradleFrame().invert()
  const fingerPoint=(x,y,z,r)=>{
    const p=V(x,y,z).sub(palmSeat).applyQuaternion(fromStock)
    return [p.x,-p.y,p.z,r]
  }
  const fingers=[],body=[rings(palm,32,24,(a,h,w,d,z,x)=>{
    const k=fade(h,-2,-8),t=cos(a)
    // Raised knuckles on the back of the hand flatten into the curled fingers.
    const knuckle=cradle?fade(-sin(a),.05,.53)*fade(h,-4.7,-8.7):0
    const back=knuckle*(.34+.69*sq(t)+.23*t-.15*cos(2.82*(z+d*t)))
    return [wx-s*(x+.51*k*(pose?0:.35))+w*sin(a)-back,wy+h+.83*fade(t,-.31,-1)*k-.42*knuckle,wz+z+d*t,
      .458+.241*clamp((1.93-h)/11.76)+.009*t,.501+.152*t-.019*k]
  })],nails=[]
  function digit(points,index,r,thumb=false){
    const path=points.map(([x,y,z,radius])=>[wx-s*x,wy-y,wz+z,radius*r])
    const g=sweep(path,thumb?[0,1,0]:[0,0,1],16,24,(u,v)=>[.1+index*.2+.085*sin(tau*u),.48*v+.11*index])
    fingers.push(g)
    // Nail bed interpolated on the last phalanx, also in the closed hand shapes.
    const point=(i,j)=>V().fromBufferAttribute(g.attributes.position,j*17+(i+16)%16)
    const interpolate=(u,v)=>{
      const i=Math.floor(u),j=Math.floor(v)
      const row=t=>point(i,t).lerp(point(i+1,t),u-i)
      return row(j).lerp(row(j+1),v-j)
    }
    const center=s<0?8:0
    nails.push(grid(8,7,(u,v)=>{
      const a=(u-.5)*3.12*(1-.34*sq(2*v-1))
      const t=(cradle&&!thumb?19.12+3.31*v:17.78+4.87*v)-.17*a*a
      const p=interpolate(center+a,t)
      const normal=p.clone().sub(interpolate(center+8+a,t)).normalize()
      return p.addScaledVector(normal,cradle?.053:.033).toArray()
    }))
  }
  for(let i=0;i<4;i++){
    const z=[3.35,1.1,-1.17,-3.27][i],r=[1.12,1.15,1.07,.935][i]
    const k=[.965,1,.952,.821][i],h=i===3?7.18:7.99
    const p=grip?
      [[0,7,z,1.14],[.28,h+.51,z,1.21],[1.72,9.64,z,1.03],[3.71,10.34,z,1.04],[5.64,9.44,z,.91],[6.4,8.4,z,.93],[6.51,8.2-1.2*k,z,.76],[6.28,8.1-1.78*k,z,.017]]:
      sling?[[0,7,z,1.14],[.32,h+.43,z,1.19],[.71,10.12,z,1.12],[1.93,11.6,z,.99],[3.43,11.34,z,.972],[4.16,10.37,z,.85],[4.31,9.69,z,.71],[4.33,9.25,z,.009]]:
      [[0,7,z,1.14],[.22,h+.53,z,1.22],[.63,h+2.2*k,z*1.04,1.08],[1.21,h+4.17*k,z*1.1,1.05],[1.91,h+5.57*k,z*1.13,.9],[2.71,h+6.77*k,z*1.128,.954],[3.41,h+7.65*k,z*1.113,.68],[3.89,h+8.06*k,z*1.11,.008]]
    if(cradle){
      const off=z*1.064,depth=[2.31,1.25,1.78,2.74][i]
      const pad=[8.69,8.83,8.69,8.46][i]
      p.splice(1,7,fingerPoint(2.24-.396*z,-19.58+z,6.58,1.085),
        fingerPoint(3.49-.329*z,-19.32+off,6.65,.99),
        fingerPoint(5.36-.241*z,-19.19+off,6.44,1.026),
        fingerPoint(7.21-.13*z,-19.07+off,6.05+.029*z,.906),
        fingerPoint(8.41,-18.99+off,4.68+.033*z,.875),
        fingerPoint(pad,-19.12+off,depth+.89,.838),
        fingerPoint(pad-.16,-19.34+off,depth,.013))
    }
    digit(p,i,r)
  }
  const thumb=pose===3?[[.49,1.92,1.6,1.63],[1.23,2.25,2.71,1.68],[2.56,2.56,3.68,1.22],[3.93,2.86,3.97,1.09],[5.27,3.16,3.83,1.06],[6.45,3.51,3.52,.83],[7.16,3.66,3.27,.01]]:
    pose?[[.62,1.91,1.53,1.53],[1.38,2.61,2.59,1.71],[2.89,3.22,3.51,1.38],
    [4.16,4.08,3.63,1.13],[5.07,4.98,3.17,1.07],[5.81,5.64,2.63,.86],[6.16,6.12,2.21,.02]]:
    [[.51,1.92,1.6,1.63],[1.19,3.03,2.81,1.73],[2.24,4.51,4.19,1.38],[3.02,6.26,4.94,1.12],[3.48,7.75,5.01,1.02],[3.92,8.96,4.82,.79],[4.07,9.58,4.51,.014]]
  if(sling)thumb.splice(1,6,[1.46,2.72,2.78,1.64],[1.26,4.46,4.12,1.33],[.82,6.23,5.14,1.11],
    [.3,7.66,5.36,1.04],[-.32,8.77,5.02,.83],[-.52,9.43,4.77,.012])
  if(cradle)thumb.splice(1,6,[.68,2.84,2.71,1.69],fingerPoint(-5.85,-16.17,6.89,1.38),
    fingerPoint(-7.34,-15.04,6.26,1.18),fingerPoint(-8.11,-14.25,5.22,1.03),
    fingerPoint(-8.61,-13.66,4.17,.91),fingerPoint(-8.5,-13.51,3.35,.017))
  digit(thumb,0,1.26,true)
  const handGeo=tint(join(body),(x,y,z)=>{
    const k=clamp(.91+.06*(x-wx)*s-.16*fade(y,84,78)-.19*fade(y,93,96))
    return [k,.96*k,.93*k]
  })
  const digits=tint(join(fingers),(x,y,z)=>{
    const k=clamp(.94+.024*(x-wx)*s-.072*fade(y,84,78))
    return [k,.98*k,.97*k]
  })
  // Flatten the finger pads against the cylindrical leather wrap.
  if(grip||pose===3)for(const g of [handGeo,digits]){
    const p=g.attributes.position,c=base.get(hand).clone().add(holdPoint(s))
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)-c.x,v=p.getY(i)-c.y,d=Math.hypot(u,v)
      if(d<1.747)p.setXY(i,c.x+1.747*u/d,c.y+1.747*v/d)
    }
    g.computeVertexNormals()
  }
  return [handGeo,join(nails),digits]
}
function hands(){
  section='Hands'
  for(const l of limb){
    const free=handSurface(l,0),poses=[handSurface(l,1),handSurface(l,3)]
    if(l===R)poses.push(handSurface(l,2),handSurface(l,4))
    for(const [i,m] of [handMat,nail,tawny].entries()){
      const g=free[i]
      for(const key of ['position','normal'])g.morphAttributes[key]=poses.map((pose,j)=>{
        const a=pose[i].attributes[key]
        a.name=(['Grip','Spread','Sling','Cradle'][j])+(l===R?'_R':'_L')
        return a
      })
      add(g,m,i===0?armRig(l):l.hand)
    }
  }
}

const hide=(u,t)=>[.5+.395*u,clamp((t-.41)/.331)]
const strapPath=[
  [0,-19.38,109.64,10.53,1.97,-1.87,1.89],[1,-16.1,115.46,12.56,2.32,-1.8,1.94],
  [2,-10.53,122.14,16.08,2.28,-1.88,.94],[3,-5.2,129,17.37,2.33,-1.91,.36],
  [4,1.27,136.67,19.04,2.31,-1.94,-.32],[5,8.02,144.37,18.51,2.4,-1.94,-.55],
  [6,13.75,151,13.61,2.52,-1.89,-.12],[7,17.99,155.91,8.16,2.81,-1.21,.56],
  [8,18.53,157.46,0,3.06,-.82,.13],[9,17.88,156.01,-8.45,2.82,-1.17,-.66],
  [10,14.91,148.34,-16.43,2.77,-1.33,.37],[11,8.77,137.84,-17.98,2.56,-1.56,.55],
  [12,1.66,129.32,-16.98,2.31,-1.92,-.174],[13,-6.78,120.57,-16.91,2.05,-2.15,.19],
  [14,-14.92,114.59,-12.96,1.92,-2.12,-1.52],[15,-19.79,109.16,-9.96,2.04,-1.78,-1.81]]
function shoulderBand(u,t,o=0){
  const [x,y,z,r,h,d]=sample(strapPath,t),a=clamp((t-6)/4)*PI
  const q=2*u-1
  return [x+q*r,y+h*q+o*sin(a),z+d*q+o*cos(a),...hide(q,.434+.275*(.5-.5*cos(PI*t*.51)))]
}
function bandRig(y,x,z){
  const amount=fade(y,113,126)*fade(y,147,132)*fade(z,11,16)
  return amount>0?[sling,y>126?ribs:spine,1-amount]:torso(y)
}
function belt(a,v,o=0){
  const c=cos(a),i=sin(a)
  return [(21.84+o)*signPow(i,.849),110.45+v*6.13+.36*sin(a*2),-.43+(15.7+o)*signPow(c,.849),
    .5-.47*cos(a*4),.18+.57*v]
}
function harness(){
  section='Harness'
  shell((u,v,o)=>belt((u-.5)*tau,v,o),92,9,leather,edge,hips,1.41,'bt')
  for(const t of [.042,.954]){
    piping(a=>belt(a,t),.151,welt,hips)
    stitchPath(u=>belt(u*tau,lerp(.064,.938,t),.076),97,hips)
  }
  for(let i=0;i<24;i++){
    const a=.22+i*tau/24
    bead(belt(a,.5,-.07),.34,.34,.33,dark,hips,9)
  }
  frame('waistBuckle',8.21,7.34,1.04,.87,[1.47,113.58,15.73],hips,.054)
  shell((u,v,o)=>shoulderBand(u,15*v,o),11,144,leather,edge,bandRig,1)
  for(const u of [0,1]){
    line(span(151,t=>shoulderBand(u,15*t,-.18)),.13,edge,bandRig,6,167)
    stitchPath(t=>shoulderBand(lerp(.082,.918,u),t*15,.105),124,bandRig,.066)
  }
  const origin=shoulderBand(.5,5,.33).slice(0,3)
  const at=' | rot(0,39,0) | rot(-12,0,0) | rot(0,0,12)'+move(...origin)
  const fit=g=>g.rotateZ(-.681).rotateX(-.209).rotateY(.21).translate(...origin)
  const cmd=polygon(loopRect(0,0,8.12,7.38,.63),.94)+round(.14)+front
  add(fit(cast('chestClasp',cmd,brass,(x,y)=>[.5+x/9,.5+y/8],{at,flat:true})),brass,ribs)
  const diamond=loft([[.44,[[-3,-2.47],[3,-2.47],[3,2.47],[-3,2.47]]],[1.81,[[-.1,-.08],[.1,-.08],[.1,.08],[-.1,.08]]]])
  const boss=cast('claspPyramid',diamond,light,null,{at:' | rot(90,0,0)'+at,flat:true})
  add(fit(boss.rotateX(PI/2)),light,ribs)
  for(const x of two)for(const y of two)add(fit(ellipsoid(x*3.39,y*2.94,.49,.242,.242,.17,8)),old,ribs)
  for(const t of [.24,4.33,13.11,14.69]){
    const tab=(u,v,o)=>shoulderBand(u*1.174-.087,t+.236*v,o+.64)
    shell(tab,10,5,t>4.1&&t<5?leather:gold,edge,bandRig,.74)
    for(const u of [.14,.86])bead(tab(u,.5,.043),.33,.33,.24,light,bandRig)
  }
  // Belt keepers take both ends of the diagonal around his right hip.
  for(const t of [0,15]){
    const f=(u,v,o=0)=>{
      const a=shoulderBand(u,t,o),p=belt(-1.57+(u-.5)*.254,.31+v*.26,o+.45)
      return [lerp(a[0],p[0],v)-1.18*sin(v*PI),lerp(a[1],p[1]+(u-.5)*3,v)-1.5*sin(PI*v),lerp(a[2],p[2],v),u,v]
    }
    shell(f,10,16,leather,edge,hips,.71)
  }
  tallies()
}

function tallies(){
  section='Tallies'
  const hanger=(u,v,o)=>{
    const y=106.81+10.46*v
    return [14.39+4.06*(u-.5),y,15.97-3.54*fade(v,.04,.61)-1.59*u+o,...hide(u*2-1,.64-v*.16)]
  }
  shell(hanger,9,14,leather,edge,loop,1.27)
  button(hanger(.5,.52,.06),.59,loop)
  piping(a=>[14.87+3.49*cos(a),105.36+3.71*sin(a),15.43-.76*sin(a)],.53,gold,loop,38)
  const blank=[[-3.14,-14.81],[-2.58,-15.53],[2.58,-15.53],[3.14,-14.81],[2.51,.27],[1.09,1.57],[-1.09,1.57],[-2.51,.27]]
  const cmd=polygon(blank,.47)+' | cut(cyl(0.621,1.23),at=[(0,0,0)])'+round(.077)+front
  const scratched=mat('Stamped iron',0xddd5d6,.51,.28,'a01-plates')
  const rubbed=mat('Polished plaque',white,.36,.41,'a01-plates')
  for(const [i,b] of tabs.entries()){
    const {x,y,z}=base.get(b)
    const a=[-.369,-.143,.071,.341][i],pitch=-.246
    const fit=g=>g.rotateZ(a).rotateX(pitch).translate(x,y,z)
    const at=' | rot(0,'+(-a*180/PI).toFixed(5)+',0) | rot('+(pitch*180/PI).toFixed(5)+',0,0)'+move(x,y,z)
    const shiny=i===3,m=shiny?rubbed:scratched
    const uv=(x,y)=>{
      const r=clamp(-y/15.5)
      return shiny?[.641+.194*r+x*.023,.585-.418*r+x*.009]:[.511+.051*r+x*.021,.56-.489*r+.002*x]
    }
    add(fit(cast('plate'+(i+1),cmd,m,uv,{at,flat:true})),m,b)
    const rim=shiny?light:old
    const rimPoints=blank.flatMap(([x,y],j)=>{
      const [a,c]=blank[(j+1)%blank.length]
      return [[x,y,.24],[lerp(x,a,.06),lerp(y,c,.06),.24],[lerp(x,a,.94),lerp(y,c,.94),.24]]
    })
    add(fit(tube(rimPoints,.067,5,65,true)),rim,b)
    for(const side of two)add(fit(ellipsoid(side*2.28,-14.47,.27,.27,.27,.158,10)),rim,b)
    piping(t=>[x+.13*sin(t),y+.95+1.51*cos(t),z+(1.13+i*.25)*sin(t)-i*.29*(1+cos(t))],.233,gold,b,18)
  }
}

// From the clasp, fullness spreads over the right deltoid into a long, lined fall.
// Four cross-sections keep the upper edge clear of the nape and the wrist.
function mantle(){
  section='Mantle'
  const garment=[
    [0, -11.32,136.91,18.81, -11.97,144.2,19.64, -11.3,152.93,13.91, -11.16,156.69,12.23],
    [.12, -24.52,131.91,16.63, -21.32,143.53,18.62, -16.05,151.6,15.5, -11.84,156.77,12.1],
    [.23, -32.7,135.21,12.31, -27.21,144.21,14.24, -18.36,152.08,15.74, -12.43,156.96,11.67],
    [.35, -41.05,130.08,8.86, -35.11,143.82,11.03, -23.19,153.26,14.27, -13.37,157.27,10.93],
    [.48, -45.1,127.89,-.11, -38.39,145.21,4, -26.56,154.95,10.56, -13.71,158.23,8.56],
    [.61, -40.93,129.61,-11.99, -38.5,145.96,-5.22, -28.12,155.91,4.81, -13.78,159.42,4.62],
    [.74, -31.89,133.16,-16.73, -31.52,145.64,-15.36, -25.54,157.32,-6.41, -14.71,159.8,-2.13],
    [.86, -20.33,136.21,-17.62, -21.99,146.56,-16.54, -20.31,154.65,-11.47, -12.76,159.52,-8.26],
    [1, -7.07,139.3,-19.55, -9.76,146.76,-17.89, -10.77,155.01,-14.49, -9.56,158.52,-11.11]]
  const f=(u,v,o=0)=>{
    const g=sample(garment,u)
    const [x,y,z]=sample([0,.335,.691,1].map((w,i)=>[w,...g.slice(i*3,i*3+3)]),v)
    const a=PI*fade(u,.16,.83),q=fade(v,.38,.97)*fade(u,.06,.48)
    const folds=1.09*sin(41.6*u+v*2.4)+.62*sin(62*u-1.28*v)+.29*cos(87*u)
    const r=o+folds*(.562+.49*sin(PI*v))+.64+1.73*exp(-sq((u-.71)/.17)-sq((v-.57)/.41))
    const value=clamp(.863+.109*folds-.13*v)
    return [x-r*sin(a)*(1-q),y+q*r+.51*sin(61*u+1.21)*v,z+r*cos(a)*(1-q),u,v,...shade(value)]
  }
  const rig=(y,x,z)=>[ribs,cape,fade(y,158,137)*fade(x,-11,-33)]
  shell(f,110,43,teal,rust,rig,.76)
  frieze((u,v)=>f(.009+.982*u,.014+.19*v,.13),rig,24)
  line(span(99,u=>f(u,0,-.23)),.36,trim,rig)
  for(const u of [0,1]){
    line(span(45,t=>f(u,t,-.16)),.343,trim,rig)
    line(span(42,t=>f(lerp(.009,.991,u),t,.031)),.128,trim,rig)
  }
  // A short, overlapping front leaf and rolled pleats held by the clasp.
  const leaf=(u,v,o)=>{
    const p=f(.002+.192*u+.033*v*(1-u),v*(1+.072*u)-.072*u,.89+o)
    p[1]-=3.61*u*fade(v,.6,0)
    p[2]+=.88*sin(u*PI)*sin(PI*v)
    return p
  }
  shell(leaf,25,29,teal,rust,rig,.72)
  frieze((u,v)=>leaf(.012+.974*u,.017+.19*v,.159),rig,5)
  for(const u of [0,1])line(span(31,t=>leaf(u,t,-.12)),.25,trim,rig)
  for(let i=0;i<4;i++){
    const u=.32+.086*i
    const path=span(9,t=>{
      const p=f(u*(1-t)+.041*t,.24+.72*t,.4)
      return [...p.slice(0,3),.23+sin(PI*t)*(.84+.11*i),.19+sin(PI*t)*1.06]
    })
    add(sweep(path,[0,1,0],12,26),teal,rig)
  }
  const train=(u,v,o=0)=>{
    const a=lerp(-1.27,3.46,u)
    const h=57.63+6.51*cos(a*1.91)+8.96*(1-u)+4.73*cos(12*u)
    const seam=f(.569+.236*u,.226,-1.28)
    const y=lerp(h,seam[1],v)
    const wrap=fade(y,76,133),back=fade(y,119,70)
    const curl=1.83*sin(19.8*u+2.31*v)+1.51*sin(27.12*u-3.13*v)+1.02*sin(10.2*u-2.61*v)
    const flare=sin(21*v+1.13)*(1-.6*v)*5.71
    const x=-32.24-(7.36+wrap*3.1+o+curl)*sin(a)+flare*fade(u,.44,.01)-2.74*back
    const z=-15.29+(9.93+o+curl)*cos(a)-7.43*back-3.77*fade(y,79,97)*fade(y,123,107)*fade(u,.62,.36)+1.18*flare*fade(u,.59,1)
    const q=clamp(.79+curl*.091-.24*fade(v,.69,1))
    const pinch=fade(v,.72,1)
    return [lerp(x,seam[0],pinch),y,lerp(z,seam[2],pinch),u,v,...shade(q)]
  }
  const trainRig=y=>y>=124?[trainTop,cape,fade(y,134,139.5)]:[capeEnd,trainTop,fade(y,86,114)]
  shell(train,69,86,teal,rust,trainRig,.71)
  for(const v of [0,.024])line(span(72,u=>train(u,v,.08)),v?.14:.35,trim,trainRig)
  for(const u of [0,1]){
    line(span(90,v=>train(u,v,-.09)),.31,trim,trainRig)
    line(span(78,v=>train(lerp(.016,.984,u),v,.041)),.104,trim,trainRig)
  }
  brooch()
}
function brooch(){
  const enamel=mat('Enamel',0xf0eeff,.32,.36,'a04-brooch')
  const at=[-11.49,156.28,14.15]
  const edge=[[-6.79,-1.56],[-5.62,-.52],[-3.82,.87],[-1.59,1.96],[-.2,2.31],[1.29,1.95],[2.07,1.1],[2.39,.02],
    [2.11,-1.04],[1.28,-1.91],[.09,-2.34],[-2.44,-1.91],[-4.42,-1.54]]
  const cmd=polygon(edge,.89)+round(.125)+front
  add(cast('mantlePin',cmd,enamel,(x,y)=>[.746+x*.1034,.51+y*.203],{at:move(...at),flat:true}).translate(...at),enamel,ribs)
  const [x,y,z]=at
  line(edge.map(([a,b])=>[x+a,y+b,z+.39]),.133,gold,ribs,7,40,true)
  piping(a=>[x+cos(a)*1.77,y+sin(a)*1.77,z+.51],.175,light,ribs,28)
  const crown=ellipsoid(x,y,z+.6,1.43,1.43,1.14,22)
  add(panel(crown,(u,v,a,b)=>[.742+(a-x)*.094,.521+(b-y)*.189]),enamel,ribs)
}

// A07/A08/A09. Local Y runs from the shoe to the point, +Z is the bolt bed.
// In the Sculta jig the complete assembly stands beside the garment hardware.
const wood=mat('Walnut',0xfff9fc,.53,.08,'walnut')
const weaponArt=mat('Chisel work',white,.44,.22,'a07-ballista')
const wire=mat('Twisted cord',0xa77149,.57,.25)
const bowSize=V(1.042,1.098,1)
const mount=(x=0,y=0,z=0)=>move(123+x,97+y,z)+' | scale('+[bowSize.x,bowSize.z,bowSize.y].join()+')'
const bearing=V(-10.37,136.05,-34.91)
const carried=rot(0,PI,.712,'ZXY')
const handles=[-31.5,5.8],gripDepth=-12.45
const uvFront=(x,y)=>[(320+5*x)/640,1-(480-5*y)/960]
const brassUV=(x,y,z)=>[.5+.469*sin(x*.19+z*.12),.5+.431*sin(y*.17)]
const oct=(w,d,h=.81,z=0)=>[[-w+h,z-d],[w-h,z-d],[w,z-d+h],[w,z+d-h],[w-h,z+d],[-w+h,z+d],[-w,z+d-h],[-w,z-d+h]]
function forging(name,cmd,m=brass,p=[0,0,0],uv=brassUV,b=prop,flat=false){
  const g=cast(name,cmd,m,uv,{at:mount(...p),flat})
  add(g.translate(...p),m,b)
}
function block(p,w,h,d,m,b=prop){
  add(new T.BoxGeometry(w,h,d).translate(...p),m,b)
}
function disk(p,r,d,m,b=prop,n=16){
  add(new T.CylinderGeometry(r,r,d,n).rotateX(PI/2).translate(...p),m,b)
}
function pin(x,y,z,r=.44,b=prop){
  disk([x,y,z],r*1.22,.145,old,b,12)
  bead([x,y,z],r,r,.73*r,light,b,10)
}
const shaftRows=[[-92.29,8.94,6.33],[-90.75,11.03,7.07],[-87.68,11.27,7.13],[-75,8.56,5.4],
  [-68,7.73,5.03],[-52,7.36,4.61],[-11,7.3,4.61],[13,7.74,4.76],[28,7.92,4.88],[48.1,7.69,4.7],[69.38,7.18,4.22],[70.61,6.02,3.73]]
function ballista(){
  prop.position.copy(bearing).multiplyScalar(.01)
  prop.quaternion.copy(carried)
  bracket()
  section='Stock'
  forging('stock',loft(shaftRows.map(([y,w,d])=>[y,oct(w,d,1.35)])),wood,[0,0,0],
    (x,y,z)=>[.5+.027*x+.017*z,.548+y/172],prop,true)
  // The back has a continuous wooden spine, two cushions and two longitudinal grips.
  for(const s of two){
    const edge=(y,z)=>{
      const [w,d]=sample(shaftRows,y)
      return [s*(w-1.09),y,z*d]
    }
    line(span(49,t=>edge(lerp(-78,69.54,t),-1)),.62,brass,prop,8,56)
    line(span(39,t=>edge(lerp(-81,43,t),1)),.29,old,prop,8,50)
    line(span(34,t=>[s*2.94,lerp(-81,27,t),sample(shaftRows,lerp(-81,27,t))[1]]),.18,dark,prop)
    for(let i=0;i<16;i++){
      const [x,y,z]=edge(-70+9.14*i,-1)
      pin(x,y,z-.61,.36)
    }
    const [x,y,z]=edge(-64,-1)
    block([s*7.24,y,1.37],2.68,4.13,5.99,brass)
    piping(a=>[s*(8.5+1.83*cos(a)),-65.32+3.76*sin(a),2.17+2.11*cos(a)],.591,gold,prop,30)
    pin(s*7.52,-64,4.5,.52)
  }
  forging('noseBar',polygon(loopRect(0,0,14.4,2.18,.51),1.27)+round(.18)+front,brass,[0,69.08,-4.24])
  for(const x of [-5.4,0,5.4])pin(x,69.09,-4.88,.44)
  for(const [i,y] of handles.entries())paddedHandle(i,y)
  // Mounting shoe between the grips. It meets the harness at the binding.
  const shoe=-13.55/bowSize.y
  block([0,shoe,-5.54],11.85,4.39,1.99,leather)
  for(const s of two){
    block([s*5.83,shoe,-5.48],.91,4.39,2.03,brass)
    pin(s*5.83,shoe,-6.46,.328)
  }
  // The bindings follow all eight facets, including the beveled sides.
  for(const h of [-55.16,-10.05]){
    const [w,d]=sample(shaftRows,h)
    for(let i=0;i<5;i++){
      const path=loopRect(0,0,w*2+.85,d*2+.88,1.42).map(([x,z])=>[x,h+.945*i,z])
      line(path,.507,i%2?welt:wire,prop,9,46,true)
    }
    for(const s of two)line([[2.71*s,h,d+.63],[0,h+1.86,d+1.02],[-2.71*s,h+3.66,d+.73]],.219,trim,prop,7,8)
  }
  for(const [i,y,w,d,h] of [[0,-89.1,12.64,7.96,4.33],[1,-74.46,9.6,6.09,2.44],[2,-29.01,8.09,5.26,4.86]]){
    const m=i===2?leather:brass
    const band=loft([[-h/2,w-.26],[-h/2+.39,w],[h/2-.39,w],[h/2,w-.31]].map(([a,r])=>[a,oct(r,d,1.08)]))
    forging('stockBand'+i,band,m,[0,y,0],brassUV,prop,true)
    for(const s of two)for(const x of [-.689,0,.689])pin(w*x,y,d*s,i===2?.32:.56)
  }
  for(const s of two){
    for(let i=-2;i<=2;i++){
      const symbol=(u,v)=>{
        const y=lerp(-84.81,-76.16,v),[w,d]=sample(shaftRows,y)
        return [i*w*.32+(u-.5)*(v<.42?5.23*v:.74),y,s*(d+.25)]
      }
      add(grid(4,13,symbol),gold,prop)
    }
  }
  block([0,-29.07,5.68],7.7,7.31,1.02,brass)
  block([0,-29.07,6.35],6.01,5.87,.62,edge)
  add(new T.ConeGeometry(3.64,1.42,4).rotateY(PI/4).rotateX(PI/2).translate(0,-29.07,6.68),brass,prop)
  bow()
  mechanism()
  quarrel()
}

function paddedHandle(i,y){
  const name=i?'fore':'rear'
  const pad=(u,v,o=0)=>{
    const k=u*2-1,t=v*2-1,w=5.04-.5*t*t
    return [w*k,y+13.62*t,-5.29-1.03*(1-k*k)*(1-.58*t*t)-o,u,v]
  }
  shell(pad,17,24,leather,edge,prop,1.11)
  for(const s of [0,1]){
    stitchPath(t=>pad(.054+.891*s,.02+.96*t,.04),21,prop,.057)
    stitchPath(t=>pad(.046+.91*t,.029+.944*s,.04),9,prop,.052)
  }
  const handle=[[-7.23,1.11],[-6.84,1.61],[-5.89,1.62],[-5.57,1.54],[0,1.62],[5.57,1.54],[5.84,1.64],[6.84,1.59],[7.19,1.14]]
  forging(name+'Grip',lathe(handle,24),leather,[0,y,gripDepth],(x,h,z)=>[.5+.47*x/1.64,.5+.067*h])
  for(let j=-5;j<=5;j++)piping(a=>[1.556*sin(a),y+j*1.031+.12*sin(a),gripDepth+1.556*cos(a)],.079,edge,prop,19)
  for(const s of two){
    const bracket=polygon([[-2.94,-1.08],[-2.31,-1.47],[2.68,-1.47],[3.21,-.79],[3.21,.86],[2.73,1.49],[-2.47,1.49],[-2.94,.71]],3.08)
    forging(name+(s>0?'Top':'Foot'),bracket+round(.18)+front+' | rot(0,0,90)',brass,[0,y+s*7.82,-8.96])
    add(new T.CylinderGeometry(1.84,1.84,1.56,20).translate(0,y+s*7.13,gripDepth),brass,prop)
    block([0,y+s*7.81,gripDepth+.58],2.76,1.71,2.68,brass)
    pin(0,y+s*7.08,gripDepth-1.78,.39)
    for(const r of two)bead([1.59*r,y+s*7.72,-9.89],.22,.39,.39,light,prop)
  }
}
const arch=[[9,54.1,44.89],[16,54.7,45.19],[23,54.33,44.93],[30,52.89,43.81],
  [36,50.89,41.77],[42,47.99,39.23],[48,44.11,36.16],[53,40.29,33.21],[58,36.3,30.1]]
function bow(){
  section='Prod'
  for(const s of two){
    const name=s<0?'port':'starboard'
    const at=(t,k,o=0)=>{
      const x=lerp(9.14,57.94,t),[top,bottom]=sample(arch,x)
      return [s*x,lerp(bottom,top,k),o]
    }
    const outline=span(22,t=>at(t,0).slice(0,2)).concat(span(22,t=>at(1-t,1).slice(0,2)))
    if(s<0)outline.reverse()
    forging(name+'Limb',polygon(outline,4.71)+round(.27)+front,steel,[0,0,0],(x,y,z)=>[(abs(x)-9)/49,.32+(y-36+z)*.03],prop,true)
    // Only the +Z face has the engraved arrow band. The back stays plain.
    add(grid(39,7,(u,v)=>{
      const [x,y,z]=at(u,.11+.75*v,2.367)
      return [x,y,z,...uvFront(x,y)]
    }),weaponArt,prop)
    for(const z of [-2.22,2.22])for(const k of [.03,.971]){
      line(span(38,t=>at(t,k,z)),.264,gold,prop,7,45)
    }
    block([s*10.22,49.72,0],4.79,13.73,9.75,iron)
    forging(name+'Ferrule',polygon(loopRect(0,0,4.01,14.99,.69),11.16)+round(.31)+front,brass,[s*9.61,49.71,0])
    block([s*14.42,49.77,.09],4.64,10.82,6.8,brass)
    for(const side of two){
      for(const y of [45.13,49.74,54.42])pin(s*9.61,y,side*5.57,.48)
      for(const y of [46.64,52.94])pin(s*14.42,y,side*3.58,.49)
    }
    const ferrule=lathe([[0,1.49],[.49,1.91],[2.61,1.86],[2.9,1.44]],14)
    forging(name+'Lock',ferrule,brass,[s*9.61,57.12,0])
    const x=s*57.81
    forging(name+'Axle',lathe([[-3.65,2.14],[-3.38,3.66],[-2.77,4.55],[-1.51,4.53],[-1.14,3.74],[1.14,3.74],[1.51,4.56],[2.72,4.56],[3.44,3.52],[3.62,2.38]],20)+' | rot(90,0,0)',brass,[x,33.15,0])
    for(const z of two){
      disk([x,33.15,z*3.7],2.76,.39,iron)
      const shoe=polygon(loopRect(0,0,8.8,4.21,.76),.81)+round(.16)+front+' | rot(0,'+(s*23)+',0)'
      forging(name+'Shoe'+(z>0?'A':'B'),shoe,brass,[x-s*2.31,34.18,z*4.14])
      pin(x,33.15,z*4.62,1.18)
      pin(x-s*4.88,35.38,z*4.61,.44)
    }
  }
}

function mechanism(){
  section='Winch'
  for(const s of two){
    const name=s<0?'port':'starboard'
    const center=s*14.24
    forging(name+'Housing',polygon(loopRect(0,0,10.46,15.37,1.6),4.67)+round(.31)+front,brass,[s*12.69,32.36,-1.86])
    for(const h of [26.13,38.81])block([s*12.63,h,1.21],10.76,1.36,8.64,brass)
    const drumBase=[[-10.74,.91],[-10.49,1.57],[-8.9,1.57],[-8.34,3.79],[-6.43,5.77],[-6.29,7.03],[-4.1,7.03],[-3.78,4.39],
      [3.78,4.39],[4.1,6.98],[6.3,7.09],[6.63,5.78],[8.26,3.59],[8.76,1.42],[10.64,1.42]]
    forging(name+'Capstan',lathe(drumBase,28)+' | rot(0,'+(-s*90)+',0)',brass,[s*11.37,32.59,.79])
    for(let j=0;j<8;j++){
      const x=s*(8.09+j*.938)
      piping(a=>[x+.16*cos(a),32.59+4.69*sin(a),.79+4.69*cos(a)],.536,j%2?wire:old,prop,21)
    }
    for(let i=0;i<8;i++){
      const a=tau*i/8
      bead([s*18.18,32.59+4.63*sin(a),.79+4.63*cos(a)],.46,.48,.46,gold,prop)
    }
    for(const y of [26.29,38.53])pin(s*14.84,y,-4.19,.58)
    line(loopRect(s*12.83,32.36,9.32,14.26,1.36).map(([x,y])=>[x,y,-4.21]),.15,old,prop,6,40,true)
    forging(name+'Ratchet',lathe([[-7.29,.67],[-4.84,1.29],[-3.76,1.05],[.24,1.07],[.42,1.69],[2.84,1.71],[3.11,1.28],[6.18,1.39]]),brass,[s*7.94,15.06,2.83])
    line([[s*8.71,23.11,2.82],[s*8.31,19.21,2.82],[s*7.94,9.01,2.82]],.86,edge,prop,10,18)
    // Upper groove in the stock and shield around the sliding bolt.
    block([s*3.36,34.81,5.01],1.55,53.82,1.68,iron)
    block([s*2.16,13,5.31],1.02,31.01,1.84,brass)
    for(const h of [1.64,8.1,19.86,27.72])pin(s*2.17,h,6.29,.28)
    block([s*4.61,32.32,5.04],.78,49.02,1.41,brass)
  }
  // Sliding rail and nock stop. The bolt passes under the arched cover.
  forging('rail',polygon(loopRect(0,0,4.87,57.44,.51),1.17)+round(.11)+front,iron,[0,25.87,4.82],null)
  forging('nockStop',polygon(loopRect(0,0,5.1,2.06,.39),3.23)+round(.16)+front,brass,[0,-2.02,6.26])
  for(const s of two){
    line([[s*1.79,-3.02,5.06],[-s*1.79,-6.64,5.16]],.221,welt,prop,6,6)
    pin(s*1.79,-3.26,5.14,.25)
    pin(s*1.79,-6.48,5.14,.25)
    // Rings around each winch bearing are visible from the profile.
    for(const r of [3.22,4.47])piping(a=>[s*(r>4?18.44:19.76),32.59+r*cos(a),.79+r*sin(a)],.23,old,prop,28)
    for(let i=0;i<7;i++){
      const a=i*tau/7
      bead([s*19.35,32.59+3.71*cos(a),.79+3.71*sin(a)],.34,.37,.37,light,prop,9)
    }
  }
  const facade=(u,v,o=0)=>{
    const x=(u-.5)*14.72,y=24.61+20.64*v
    return [x,y,7.01+3.73*cos((u-.5)*PI)+o,...uvFront(x,y)]
  }
  shell((u,t,o)=>facade(u,.37+.6*t,o),32,16,weaponArt,iron,prop,.85)
  for(const t of [.388,.929]){
    const strap=(u,v)=>facade(u,t+.053*(v-.5),.16)
    line(span(23,u=>strap(u,.5)),.47,gold,prop,8,27)
    for(const a of [.128,.872])pin(...strap(a,.5).slice(0,3),.52)
  }
  section='String'
  for(const s of two)for(let i=0;i<3;i++){
    const cable=span(132,t=>{
      const a=tau*(24*t+i/3)
      return [s*lerp(18.71,56.91,t),30.44+.364*cos(a),.51+.364*sin(a)]
    })
    line(cable,.339,i===1?gold:wire,cord,5,152)
  }
}
function quarrel(){
  section='Quarrel'
  const depth=7.06
  const rod=[[-.92,.9],[-.47,1.64],[3.23,1.87],[5,1.61],[63.81,1.61],[64.21,2.12],[66.01,2.12],[66.53,2.44],[68.73,2.52],[71.26,3.44],[74.26,1.39]]
  forging('quarrel',lathe(rod,24),weaponArt,[0,0,depth],(x,y)=>uvFront(x*.79,lerp(48.2,53.05,clamp((y+1)/62))),arrow)
  const alloy=mat('Honed head',0xfffbf2,.38,.34,'a07-ballista')
  // A recessed barb and raised central ridge on both faces.
  const point=[[0,94.29],[-8.81,69.79],[-1.68,75.19],[0,69.91],[1.68,75.19],[8.81,69.79]]
  forging('broadhead',polygon(point,.89)+round(.126)+front,alloy,[0,0,depth],uvFront,arrow,true)
  const ridge=[[69.13,1.57,.96],[75.1,2.02,3.06],[93.91,.061,.094]]
  forging('ridge',loft(ridge.map(([y,w,d])=>[y,[[-w,0],[0,d],[w,0],[0,-d]]])),alloy,[0,0,depth],uvFront,arrow,true)
  for(const s of two){
    line([[0,94.32,depth],[s*8.82,69.74,depth],[s*1.68,75.61,depth]].slice(0,2),.105,light,arrow)
    line([[s*8.73,69.77,depth],[s*1.72,75.26,depth]],.126,iron,arrow)
  }
  for(const h of [64.37,65.46,66.49])piping(a=>[2.39*sin(a),h,depth+2.39*cos(a)],.21,iron,arrow,20)
  for(let i=0;i<11;i++)piping(a=>[2.12*sin(a),55.27+i*.78+.165*cos(a),depth+2.12*cos(a)],.461,i%3?welt:wire,arrow,19)
}

function bracket(){
  section='Harness'
  const at=V(0,-13.55,0).applyQuaternion(carried).add(bearing)
  function fix(g,z,m){
    add(g.rotateZ(.712).translate(at.x,at.y,z),m,ribs)
  }
  fix(new T.BoxGeometry(13,5.6,5.18),-17.77,leather)
  fix(new T.BoxGeometry(10.78,4.06,8.19),-23.26,old)
  fix(new T.BoxGeometry(11.06,4.28,3.69),-23.26,leather)
  fix(new T.BoxGeometry(13.36,4.22,1.79),-27.61,edge)
  for(const x of [-3.01,0,3.01]){
    fix(new T.BoxGeometry(1.41,1.41,.25).rotateZ(PI/4).translate(x,0,0),-28.56,brass)
  }
  for(const s of two){
    fix(new T.BoxGeometry(1.59,4.66,7.38).translate(s*7.23,0,0),-24.17,brass)
    fix(new T.CylinderGeometry(.82,.82,2.07,14).rotateX(PI/2).translate(s*7.17,0,0),-27.49,gold)
  }
}

// Bake the constraints to ordinary glTF transforms, including all prop and eyelid motion.
// No solver or app-specific bindings are required by a GLB player.
const position=b=>b.getWorldPosition(V()).multiplyScalar(100)
const orientation=b=>b.getWorldQuaternion(new T.Quaternion())
function basis(x,y,z){
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}
function xy(x,y){
  const z=x.clone().cross(y).normalize()
  return basis(x,z.clone().cross(x),z)
}
function yz(y,z){
  const x=y.clone().cross(z).normalize()
  return basis(x,z.clone().cross(x),z)
}
function aim(bone,axis,dir){
  const q=new T.Quaternion().setFromUnitVectors(axis.clone().normalize(),dir.normalize())
  bone.quaternion.copy(orientation(bone.parent).invert().multiply(q))
}
const lastTwist=new Map()
function reach({arm,elbow,radius,hand},target,q,pole){
  target=target.clone()
  const a=position(arm),v=target.clone().sub(a),dist=v.length()
  const A=elbow.position.length()*100,B=hand.position.length()*100
  assert(dist<=A+B+1e-3&&dist>=abs(A-B),arm.name+' out of reach '+dist.toFixed(2))
  v.normalize()
  const along=(dist*dist+A*A-B*B)/(2*dist)
  const bend=pole.clone().projectOnPlane(v).setLength(sqrt(max(0,A*A-along*along)))
  const e=a.clone().addScaledVector(v,along).add(bend)
  aim(arm,elbow.position,e.clone().sub(a))
  aim(elbow,hand.position,target.clone().sub(e))
  // Share forearm roll between the radius and wrist. Unwrap the angle so a
  // hand moving past the back of the body cannot flip at the +/- pi seam.
  const local=orientation(elbow).invert().multiply(q)
  const axis=hand.position.clone().normalize()
  let twist=2*Math.atan2(V(local.x,local.y,local.z).dot(axis),local.w)
  twist+=tau*Math.round(((lastTwist.get(hand)??0)-twist)/tau)
  lastTwist.set(hand,twist)
  radius.quaternion.setFromAxisAngle(axis,clamp(.68*twist,-2.03,2.03))
  hand.quaternion.copy(radius.quaternion).invert().multiply(local)
}
function mountWeapon(){
  const q=orientation(ribs)
  const mid=position(ribs).add(bearing.clone().sub(base.get(ribs)).applyQuaternion(q))
  return [mid,q.multiply(carried)]
}
function socket(i){return V(0,handles[i],gripDepth).multiply(bowSize)}
function propFrame(dir){
  const right=dir.clone().cross(V(0,1,0)).normalize()
  return basis(right,dir,right.clone().cross(dir))
}
function gripped(i,p,q,brace){
  const a=V(0,1,0).applyQuaternion(q)
  const below=V(0,0,-1).applyQuaternion(q)
  const wrist=yz(below,a).multiply(rot(0,0,i?.907+.326*brace:.858))
  const target=socket(i).applyQuaternion(q).add(p).sub(holdPoint(limb[i].s).applyQuaternion(wrist))
  const axis=target.clone().sub(position(limb[i].arm)).normalize()
  const pole=V(limb[i].s,-1,-.5).applyAxisAngle(axis,i?.172+.211*brace:.559)
  return [target,wrist,pole]
}
// Once the left hand has taken the front grip, release the rear grip and
// roll the right palm over the spine. The butt sits inside the elbow.
const drawTime=2.6,settleTime=3.31
function cradle(p,q,time){
  const pole=V(-1,-.33,.254)
  const w=q.clone().multiply(cradleFrame(fade(time,2.765,2.909)*fade(time,3.215,3.04)))
  if(time>=settleTime)return [palmSeat.clone().applyQuaternion(q).add(p),w,pole]
  const draw=gripped(0,p,q,0)
  const arc=[
    [drawTime,-8.17,-34.45,-14.52],
    [2.768,-15.78,-34.81,-17.21],
    [2.93,-25.2,-32,-7.2],
    [3.073,-24.6,-28,11.89],
    [3.17,-12.6,-24,15.1],
    [3.23,-4.17,-22.81,13.21],
    [3.271,-4.14,-22.81,10.51],
    [settleTime,...palmSeat.toArray()]]
  const offset=V(...sample(arc,time))
  const wrist=draw[1].clone().slerp(w,fade(time,2.759,2.988))
  const release=draw[0].clone().add(V(-3.13,7.99,0).applyQuaternion(wrist))
  const lift=offset.applyQuaternion(q).add(p)
  const target=draw[0].lerp(release,fade(time,2.655,2.767)).lerp(lift,fade(time,2.74,2.818))
  return [target,wrist,draw[2].lerp(pole,fade(time,2.7,3.128))]
}
function carrying(){
  const q=orientation(ribs)
  const offset=position(ribs).sub(base.get(ribs).clone().applyQuaternion(q))
  const grip=q.clone().multiply(xy(unit(.06,-.057,-1),unit(-1,-.153,-.124)))
  const center=V(-5.25,129.16,22.19).applyQuaternion(q).add(offset)
  const r=[center.sub(V(2.75,-7.51,-.31).applyQuaternion(grip)),grip,V(-1,-.78,-.1)]
  const l=[V(28.48,106.77,20.62),xy(unit(.399,-.014,.917),unit(.604,.742,-.245)),V(1,-.47,-.48)]
  return [r,l]
}
function motion(){
  const morphs=[]
  scene.traverse(m=>{if(m.morphTargetInfluences)morphs.push(m)})
  const pose=(mode,clock)=>{
    const during=mode===3&&clock<drawTime,t=mode===3?max(0,clock-drawTime):clock
    const phase=t*tau/5,wave=sin(phase),sway=sin(phase-.74),step=sin(phase-1.17)
    const fire=mode===3,hold=mode>=2,carry=mode===0
    const take=during?fade(clock,1.5,drawTime):+hold,slung=during?1-fade(clock,.36,.78):+carry
    const roll=during?fade(clock,.26,1.01)*fade(clock,1.96,1.32):0
    const open=fire?fade(clock,drawTime,2.684):+hold
    const shift=fire?fade(clock,2.73,settleTime):+hold
    const brace=fire?fade(t,.68,1.52)*fade(t,3.88,2.55):0
    const recoil=fire?fade(t,1.64,1.75)*fade(t,2.29,1.75):0
    const lift=fire?fade(t,1.65,1.84)*fade(t,2.61,1.87):0
    const listen=hold?0:fade(t,1.38,2.41)*fade(t,4.32,3.03)
    for(const b of bones)b.quaternion.identity()
    hips.position.set(0,1.01,0)
    spine.rotation.set(.009*wave+.051*brace-.044*recoil,lerp(.013*sway,-.121,take)+.109*roll,.003+.018*slung-.069*brace+.082*recoil)
    ribs.rotation.set(-.021*wave+.041*brace-.091*recoil,-.124*take+.086*brace-.064*slung+.16*roll,.017*sway)
    neck.rotation.set(-.021*wave+.047*brace,.27*take+.054*slung+.013*(1-take-slung),.046*listen)
    head.rotation.set(lerp(.02+.021*wave-.045*listen,.104-.132*brace+.049*recoil,take),
      lerp(.061*slung+.027*sway+.285*listen,.963-.098*brace,take)-.42*roll,(.014+.147*slung)+.013*wave+.192*listen-.07*brace)
    cape.rotation.set(.021*wave,.042*take+.012*step,-.082*slung+.021*sway)
    const raise=during?fade(clock,.34,.68)*fade(clock,1.26,1):0
    const sweepBack=during?fade(clock,.87,1.19)*fade(clock,2.19,1.68):0
    // Lead the elbow with the short shoulder panel, then let its edge settle.
    const swing=fire?.89*fade(clock,1.534,1.755)*fade(clock,2.47,1.971):0
    const elbowLift=.68*slung+swing+(fire?fade(clock,2.55,3.023):+hold)
    const flare=fire?fade(clock,2.571,2.986)*fade(clock,3.405,3.065):0
    cape.scale.z=1+.396*elbowLift-.011*flare
    cape.rotation.y-=.086*elbowLift
    cape.rotation.z-=.49*raise+.245*sweepBack+.059*elbowLift+.327*flare+.119*recoil
    cape.rotation.x+=.2*sweepBack-.355*elbowLift-.33*flare
    cape.position.set(-.17-.047*raise-.027*sweepBack-.012*take-.029*elbowLift-.021*flare,
      .12+.043*raise+.012*sweepBack+.041*elbowLift+.044*flare,
      -.1-.024*sweepBack-.033*take+.09*elbowLift-.032*flare-.022*recoil)
    // The lining gathers under his arm. Weight the hem separately to retain its width.
    const tuck=during?fade(clock,.309,.746)*fade(clock,1.985,1.613):0
    trainTop.position.set(lerp(-.22,-.142,tuck),.05+.016*sweepBack,
      lerp(-.12,-.011,tuck)-.127*take-.119*open*fade(shift,.62,.11)+.063*fade(shift,.41,.89))
    trainTop.scale.set(lerp(1,.19,tuck),1,lerp(1,.148,tuck))
    trainTop.rotation.set(.025*wave+.091*sweepBack,.018*step,-.073*raise+.088*sweepBack-.268*tuck)
    capeEnd.position.set(-.31+.026*tuck,-.27+.035*tuck,-.17-.057*tuck-.065*take+.046*shift)
    capeEnd.rotation.set(.042*step-.068*sweepBack,.046*wave,.014*step-.059*lift-.105*sweepBack)
    knot.rotation.set(.023*sway-.11*lift,.022*step,.05*wave)
    curl.rotation.set(.036*wave+.086*lift,.027*step,.049*sway)
    loop.rotation.set(-.024*sway,.026*slung,.043*step)
    for(const [j,b] of tabs.entries())b.rotation.set(-.011*sin(phase-j*.07)-.056*lift,0,.028*sin(phase-.49*j)+.08*recoil)
    for(const {s,tail,tip} of limb){
      tail.rotation.set(.012*sway,.013*wave,.011*s*step)
      tip.rotation.set(.022*step+.035*lift,.019*s*wave,.014*s*step)
    }
    sling.position.z=.17+.0511*slung
    prop.scale.setScalar(mode===1?0:1)
    arrow.position.y=fire?3.06*clamp((t-1.635)/.116):0
    arrow.scale.setScalar(fire&&t>1.75?0:1)
    cord.position.y=fire&&t>1.64?.012*exp(-9*(t-1.64))*sin(97*(t-1.64)):0
    let [p,q]=mountWeapon()
    const wrap=fire?fade(clock,2.865,3.035):+hold
    let gripL=+hold,gripR=+hold-open
    if(hold){
      // The rail stays at belt height. Cant the bow out so the limbs clear his stance.
      const az=.492+.042*brace
      const dir=unit(cos(az),.136-.105*brace+.089*lift+.008*wave,sin(az))
      q=propFrame(dir).multiply(rot(0,1.118-.169*shift-.08*brace,0))
      p=V(-9.23+8.31*shift+1.6*brace+.27*sway,114.74+1.09*brace+.44*wave+1.26*lift,44.8-6.5*shift+1.26*brace).addScaledVector(dir,-4.14*recoil)
      if(during){
        ;[p,q,gripL,gripR]=drawFromBack(clock,p,q)
      }else{
        reach(L,...gripped(1,p,q,brace))
        reach(R,...cradle(p,q,fire?clock:settleTime))
      }
    }else if(carry){
      const [r,l]=carrying()
      reach(R,...r);reach(L,...l)
    }else{
      for(const {s,arm,elbow,hand} of limb){
        arm.rotation.set(.009*wave,.035*s,s*(.039+.011*step))
        elbow.rotation.set(-.042+.023*wave,0,0)
        hand.rotation.set(-.053,.19*s,-.126*s)
      }
    }
    prop.position.copy(p).multiplyScalar(.01);prop.quaternion.copy(q)
    stance(hold,mode===2?drawTime:clock,brace,recoil,lift)
    const blink=max(fade(t,.81,.883)*fade(t,1.041,.926),.19*brace)
    const values={Blink_R:blink,Blink_L:blink,Cradle_R:wrap,
      Grip_L:gripL,Grip_R:gripR,Sling_R:slung,
      Spread_R:during?(1-gripR)*fade(clock,.87,1.07):open-wrap,
      Spread_L:during?(1-gripL)*(fade(clock,.33,.56)*fade(clock,1.67,1.38)+fade(clock,2.07,2.31)):0}
    for(const m of morphs)for(const [key,index] of Object.entries(m.morphTargetDictionary)){
      assert(key in values,key)
      m.morphTargetInfluences[index]=values[key]
    }
    scene.updateMatrixWorld(true)
  }
  const animations=['Carry','Unarmed','Ready','Volley'].map((name,mode)=>{
    lastTwist.clear()
    const duration=mode===3?drawTime+4:5
    const times=span(mode===3?Math.round(60*duration):90,t=>t*duration)
    const tracks=[]
    const record=(obj,key,Type=T.VectorKeyframeTrack)=>tracks.push({obj,key,Type,data:[]})
    for(const b of [...bones,prop])record(b,'quaternion',T.QuaternionKeyframeTrack)
    for(const b of [hips,cape,trainTop,capeEnd,sling,prop,arrow,cord])record(b,'position')
    for(const b of [cape,trainTop,prop,arrow])record(b,'scale')
    for(const m of morphs)record(m,'morphTargetInfluences',T.NumberKeyframeTrack)
    for(const t of times){
      pose(mode,t)
      for(const {obj,key,data} of tracks){
        const attr=obj[key]
        data.push(...(Array.isArray(attr)?attr:attr.toArray()))
      }
    }
    return new T.AnimationClip(name,duration,tracks.map(({obj,key,Type,data})=>new Type(obj.uuid+'.'+key,times,data,key==='scale'&&(obj===prop||obj===arrow)?T.InterpolateDiscrete:undefined).optimize()))
  })
  lastTwist.clear()
  pose(0,0)
  return animations
}

// Out of the back saddle. Drive the arc by the rear grip, so the long stock
// clears the side before the bow swings down and across the chest.
function transition(a,b,t){
  return [a[0].clone().lerp(b[0],t),a[1].clone().slerp(b[1],t),a[2].clone().lerp(b[2],t)]
}
function drawFromBack(t,endP,endQ){
  const [r,l]=carrying()
  let [p,q]=mountWeapon()
  const end=socket(0).applyQuaternion(endQ).add(endP)
  const finalAxis=V(0,1,0).applyQuaternion(endQ),finalBed=V(0,0,1).applyQuaternion(endQ)
  const keys=[
    [.72,9.5,111,-24, -.65,.76,0, 0,0,-1, -.64],
    [.93,3,117,-29, -.65,.76,.03, -.05,0,-1, -.64],
    [1.19,-14,127,-35, -.595,.81,.024, -.08,0,-1, -.63],
    [1.39,-24,131,-38, -.48,.88,.07, -.11,0,-1, -.57],
    [1.57,-39,128,-36, -.27,.96,.16, -.41,0,-.93, -.49],
    [1.79,-56,124,-20, .01,.96,.32, -.89,0,-.47, -.41],
    [1.96,-59,124,6, .16,.84,.51, -1,.19,.01, .017],
    [2.12,-52,120,23, .44,.57,.64, -.81,.23,.51, .32],
    [2.32,-41,114,26, .79,.26,.54, -.56,.367,.86, .73],
    [2.53,...end.toArray(),...finalAxis.toArray(),...finalBed.toArray(),.858]]
  const [x,y,z,a,b,c,d,e,f,twist]=sample(keys,t)
  let rear=socket(0).applyQuaternion(q).add(p)
  const slide=fade(t,.718,.958),settle=fade(t,2.3,2.57)
  const axis=unit(a,b,c),side=axis.clone().cross(unit(d,e,f)).normalize()
  q.slerp(basis(side,axis,side.clone().cross(axis)),slide).slerp(endQ,settle)
  rear.lerp(V(x,y,z),slide).lerp(end,settle)
  p=rear.clone().sub(socket(0).applyQuaternion(q))
  // Move the saddle clear of his coat before the right wrist passes behind him.
  const pull=fade(t,.95,1.129)*fade(t,1.413,1.169)
  const lift=V(-6.9*pull,0,-8*pull)
  p.add(lift);rear.add(lift)
  const dir=V(0,1,0).applyQuaternion(q)
  const sideIn=V(0,0,-1).applyQuaternion(q)
  const grip=(s,theta,shift,pole)=>{
    const palm=yz(sideIn,dir).multiply(rot(0,0,theta))
    return [rear.clone().addScaledVector(dir,shift).sub(holdPoint(s).applyQuaternion(palm)),palm,pole]
  }
  // Left hand passes the rear handle to the right, then catches the forward one.
  const guide=grip(1,1.72,-10.63*fade(t,0.965,1.218),V(.98,-.24,-.88))
  // Follow the brass end cap as the left palm slides past it.
  const rim=(.144+.213*fade(t,1.211,1.15))*fade(t,1.076,1.11)*fade(t,1.32,1.28)
  guide[0].addScaledVector(sideIn,rim)
  const frontHand=gripped(1,endP,endQ,0)
  const leftBack=[V(39.6,108.8,-14),xy(unit(.73,0,-.68),unit(.06,.987,-.02)),V(1,-.41,-.23)]
  const leftSide=[V(44.7,106,4.7),xy(unit(1,0,0),unit(.06,.97,.22)),V(1,-.38,-.24)]
  let left
  if(t<1){
    left=transition(l,leftSide,fade(t,.06,.338))
    left=transition(left,leftBack,fade(t,.28,.49))
    left=transition(left,guide,fade(t,.411,.677))
  }else{
    left=transition(guide,leftBack,fade(t,1.28,1.71))
    left=transition(left,leftSide,fade(t,1.645,1.899))
    left=transition(left,frontHand,fade(t,1.851,2.44))
    left[0].z+=8.9*fade(t,1.88,2.149)*fade(t,2.378,2.166)
    left=transition(left,gripped(1,p,q,0),fade(t,2.337,2.558))
  }
  const rightSide=[V(-46,108,8),xy(unit(.956,0,-.29),unit(-.16,.99,-.17)),V(-1,-.33,-.04)]
  const around=[V(-48,119,-20),yz(unit(-.16,.5,.85),unit(-.78,.47,-.431)),V(-1,-.84,.15)]
  let right=transition(r,rightSide,fade(t,.39,.81))
  right=transition(right,around,fade(t,.754,1.041))
  const bend=sample([[1,-.83,-.66,.4],[1.31,-.53,-.8,.4],[1.56,-.48,-.69,.61],
    [1.74,.06,-.64,.79],[1.89,.286,-.71,.53],[1.97,.148,-.76,.13],[2.08,.199,-.84,-.22],
    [2.24,.043,-.94,-.37],[2.44,-.27,-.77,-.49]],t)
  const load=grip(-1,twist,0,V(...bend))
  load[0].addScaledVector(V(-1,0,0).applyQuaternion(load[1]),7.3*fade(t,1.293,1.152))
  right=transition(right,load,fade(t,.94,1.2))
  right[0].addScaledVector(lift,1-fade(t,.94,1.2))
  right[2].z-=.53*fade(t,.91,1.105)*fade(t,1.56,1.29)
  right[0].z+=8.5*fade(t,.96,1.11)*fade(t,1.236,1.14)
  if(t>2.08){
    right=transition(right,gripped(0,p,q,0),fade(t,2.08,2.56))
    // Pivot the palm around the handle while he rolls the bow down to his hip.
    right[0]=rear.clone().sub(holdPoint(R.s).applyQuaternion(right[1]))
  }
  reach(R,...right);reach(L,...left)
  return [p,q,fade(t,.702,.789)*fade(t,1.031,.905)+fade(t,2.411,2.558),fade(t,1.249,1.354)]
}

// Foot targets remain in world space as weight crosses the hips. Only the left
// boot steps. Thigh and shin rotations are baked into the same clips as the hands.
function stance(holding,t,brace,recoil,kick){
  const step=holding?(t>=drawTime?1:fade(t,1.45,2.13)):0
  const shift=holding?fade(t,.33,1.34)*fade(t,2.31,1.66):0
  const delta=V(-3.09*shift+1.9*step+3.84*brace-4.45*recoil,-3.55*step-1.18*shift-3.89*brace-.76*kick,-.47*shift+2.24*brace-2.06*recoil)
  hips.position.addScaledVector(delta,.01);prop.position.addScaledVector(delta,.01)
  loop.rotation.x-=.197*step+.113*brace+.05*shift
  for(const {s,thigh,shin,foot} of limb){
    const aimFoot=base.get(foot).clone()
    if(s>0)aimFoot.add(V(13.36*step,5.22*sin(PI*step),9.68*step))
    const a=position(thigh),axis=aimFoot.clone().sub(a),h=axis.length()
    const A=shin.position.length()*100,B=foot.position.length()*100
    assert(h<=A+B+.0001,'stride')
    axis.normalize()
    const along=(h*h+A*A-B*B)/(2*h)
    const pole=V(s*(.146+.39*step),0,1)
    const knee=a.clone().addScaledVector(axis,along).add(pole.projectOnPlane(axis).setLength(sqrt(max(0,A*A-along*along))))
    aim(thigh,shin.position,knee.clone().sub(a))
    aim(shin,foot.position,aimFoot.sub(knee))
    foot.quaternion.copy(orientation(shin).invert().multiply(rot(0,s*.126+(s>0?.217*step:0),0)))
  }
}
