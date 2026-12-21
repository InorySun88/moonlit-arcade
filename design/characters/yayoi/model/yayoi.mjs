// V01–03 give the front, sagittal and back landmarks. Author skin in centimetres,
// face +Z, anatomical right at -X. Bind and animate in metres.
import * as T from '../../../../dist/vendor/three.js'
import {V,PI,tau,sin,cos,sqrt,exp,pow,abs,max,min,random,lerp,clamp,fade,sample,rings,grid,ellipsoid,join,tube} from '../../../../dist/geometry.js'
import {cast,move,turn,plate,lathe,saveSculta} from './sculta.mjs'
import {astrolabe,facet} from './astrolabe.mjs'
import {animate,grip,indexTip} from './motion.js'

const scene=new T.Scene(),bones=[],paint=new Map(),batch=new Map()
scene.name='Yayoi'
const sides=[-1,1],rand=random(15224),sq=x=>x*x
const series=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const loop=(n,f)=>Array.from({length:n},(_,i)=>f(i*tau/n,i))
const normal=(...p)=>V(...p).normalize()
function finish(name,color,r=.62,m=0,map,colors=false){
  const material=new T.MeshStandardMaterial({name,color,metalness:m,roughness:r,side:T.DoubleSide,vertexColors:colors})
  if(map)paint.set(material,map)
  return material
}
const porcelain=finish('Milk',0xffd7ca,.79,0,null,true),palm=finish('Blush',0xfbd4c8,.78,0,null,true)
const complexion=finish('Plum_iris',0xfffbfa,.82,0,'face',true)
const hair=finish('Mist_mint',0xeffbf5,.67,.012,'hair',true)
const lash=finish('Kohl',0x321728,.92),warm=finish('Rose',0xce827a,.76)
const jacket=finish('Jacquard',0xc3daf5,.76,0,'damask',true),skirt=finish('Indigo',0xaec8dc,.72,0,'damask',true)
jacket.emissive.setHex(0x13131c)
skirt.emissive.setHex(0x13131d)
const hem=finish('Selvage',0x746285,.52),lining=finish('Ink_lining',0x272039,.73)
const satin=finish('Iris',0x503e76,.51,.037,null,true),waist=finish('Grosgrain',0x332947,.57)
const cream=finish('Ivory',0xffe7d6,.69,0,null,true)
const hosiery=finish('Heather',0x43364d,.88,0,null,true),calf=finish('Calfskin',0x402d43,.45,.105)
const sole=finish('Stacked_heel',0x201827,.71),lace=finish('Laces',0x694859,.62)
const gold=finish('Antique_brass',0xe3aa63,.35,.48),dim=finish('Umber',0x86522c,.44,.28)
const thread=finish('Star_thread',0xffce88,.4,.26),light=finish('Champagne',0xffe4ae,.32,.4)
function bone(name,parent,x,y,z=0){
  const b=new T.Bone()
  b.name=name;b.i=bones.length;bones.push(b)
  b.position.set(x,y,z).multiplyScalar(.01)
  if(parent)b.position.sub(parent.getWorldPosition(V()))
  ;(parent||scene).add(b)
  return b
}
const hips=bone('pelvis',null,0,84),spine=bone('spine',hips,0,98),chest=bone('ribs',spine,0,110)
const neck=bone('neck',chest,0,122.6),head=bone('head',neck,0,130.5,.4)
const nape=bone('Bob',head,0,139,-5),bow=bone('Bow',chest,0,121.4,7)
const key=bone('Winder',hips,10.6,91,10.5)
const train=bone('Skirt',hips,0,96)
const limbs=sides.map(s=>{
  const prefix=s<0?'R_':'L_'
  const thigh=bone(prefix+'thigh',hips,s*6.67,83,-.78),shin=bone(prefix+'shin',thigh,s*7.45,46,1.85)
  const foot=bone(prefix+'foot',shin,s*7.8,8.8,-.87)
  const arm=bone(prefix+'arm',chest,s*12.32,119.55),elbow=bone(prefix+'elbow',arm,s*18.1,97.46,-1.62)
  const hand=bone(prefix+'hand',elbow,s*23.12,78.5,1.14)
  const lock=bone(prefix+'lock',head,s*6.7,139,3.45),panel=bone(prefix+'pleat',train,s*8,89)
  const flap=bone(prefix+'cape',chest,s*9.8,121.85)
  return {s,prefix,arm,elbow,hand,thigh,shin,foot,lock,panel,flap}
})
scene.updateMatrixWorld(true)
const skeleton=new T.Skeleton(bones)
const trunk=y=>y>116?[chest,neck,fade(y,120,127)]:y>101?[spine,chest,fade(y,102,115)]:[hips,spine,fade(y,93,102)]
const armRig=({arm,elbow,hand})=>y=>y>109?[arm,chest,.64*fade(y,118,124)]:y>88?[elbow,arm,fade(y,93,101)]:[hand,elbow,fade(y,77,81)]
const legRig=({thigh,shin,foot})=>y=>y>72?[thigh,hips,fade(y,75,88)]:y>26?[shin,thigh,fade(y,42,51)]:[foot,shin,fade(y,7,18)]
let part='Head'
function add(g,m,rig){
  const {position:p}=g.attributes,N=p.count
  const weights=new Float32Array(N*4),ids=new Uint16Array(N*4)
  if(!paint.has(m))g.deleteAttribute('uv')
  if(g.attributes.color&&m.vertexColors){
    const color=g.attributes.color.array
    for(let i=0;i<color.length;i++)color[i]=clamp(color[i])
  }
  if(!m.vertexColors)g.deleteAttribute('color')
  else if(!g.attributes.color)g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(3*N).fill(1),3))
  for(let i=0;i<N;i++){
    const [b,d,t]=rig.isBone?[rig]:rig(p.getY(i),p.getX(i),p.getZ(i))
    if(d&&t===1){ids[4*i]=d.i;weights[4*i]=1;continue}
    ids[4*i]=b.i;weights[4*i]=d?1-t:1
    if(d&&t>0){ids[4*i+1]=d.i;weights[4*i+1]=t}
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.scale(.01,.01,.01)
  for(const a of g.morphAttributes.position||[])for(let i=0;i<N;i++)a.setXYZ(i,a.getX(i)*.01,a.getY(i)*.01,a.getZ(i)*.01)
  const name=part+'_'+m.name
  if(!batch.has(name))batch.set(name,{m,gs:[]})
  batch.get(name).gs.push(g)
}
function seam(points,r,m,b,closed=false,n=6,k=points.length*2){
  add(tube(points.map(p=>p.slice(0,3)),r,n,k,closed),m,b)
}
const piping=(fn,r,m,b,count=80)=>seam(loop(count,fn),r,m,b,true,6,count)
const bead=(p,r,m,b,h=r,d=r,n=10)=>add(ellipsoid(...p.slice(0,3),r,h,d,n),m,b)
function star([x,y,z],r,m,b,n=8,yaw=0,ratio=1){
  const points=loop(2*n,(a,i)=>{
    const w=r*(i%2?.269:i%4?.66:1)
    return [w*sin(a),ratio*w*cos(a)]
  }).reverse()
  add(facet(points,r*.156).rotateY(yaw).translate(x,y,z),m,b)
}
function stud(x,y,z,r,b,s=1){
  bead([x,y,z],r*1.08,dim,b,r*1.08,.21,18)
  bead([x,y,z+s*.11],r,gold,b,r,r*.322,18)
  add(new T.TorusGeometry(.82*r,.05,6,24).translate(x,y,z+s*.226),light,b)
}
function shape(g,key,fn){
  const {position:p,uv}=g.attributes,target=p.clone()
  target.name=key
  for(let i=0;i<p.count;i++){
    const q=fn(p.getX(i),p.getY(i),p.getZ(i),uv.getX(i),uv.getY(i),i)
    if(q)target.setXYZ(i,...q)
  }
  ;(g.morphAttributes.position??=[]).push(target)
}
export function build(){
  portrait();coiffure();body();cloak();skirtAndKey()
  for(const limb of limbs){armAndHand(limb);boots(limb)}
  const staff=astrolabe()
  limbs[0].hand.add(staff)
  saveSculta()
  for(const [name,{m,gs}] of batch){
    if(gs.length>1&&gs.some(g=>g.morphAttributes.position))throw Error('Keep morph targets separate: '+name)
    const g=join(gs)
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    const mesh=new T.SkinnedMesh(g,m)
    mesh.name=name;mesh.frustumCulled=false
    scene.add(mesh);mesh.bind(skeleton,new T.Matrix4())
  }
  scene.updateMatrixWorld(true)
  const animations=animate(scene)
  return {scene,bones,paint,animations}
}

// Horizontal sections measured independently on V01 and V02: height, half width,
// nose-side and occipital planes, ordinate and usable half span on the 1254px face map.
const skull=[
  [128.92,.06,5.95,5.84,1226,4],[129.28,1.32,6.27,3.31,1193,70],
  [130.06,2.76,6.51,.61,1126,159],[130.92,4.03,6.67,-1.8,1056,234],
  [131.62,4.8,6.868,-3.82,1014,285],[132.71,5.79,7.157,-5.89,926,350],
  [133.47,6.24,7.346,-7.16,837,387],[134.56,6.7,7.604,-8.37,762,421],
  [135.55,7.06,7.797,-9.42,675,453],[136.36,7.29,7.939,-10.11,611,468],
  [137.66,7.5,8.256,-10.74,498,461],[139.36,7.65,8.6,-11.12,345,423],
  [141.17,7.89,8.24,-11.18,257,396],[143.36,7.8,7.52,-10.87,188,339],
  [145.69,7.14,6.38,-9.89,154,181],[147.68,5.8,4.71,-8.37,144,152],
  [149.56,3.22,1.45,-5.48,141,71],[150.34,.015,-1.41,-1.47,141,1]
]
function facePoint(a,y){
  const [w,f,b,py,pw]=sample(skull,y),s=sin(a),c=cos(a),x=s*w
  const bump=(cx,h,w,d)=>exp(-sq((abs(x)-cx)/w)-sq((y-h)/d))
  let z=lerp((f+b)*.5,f,c>0?c**.692:c)
  const nose=.87*bump(0,134.11,.72,1.15)+.82*bump(0,133.63,.51,.44)+.27*bump(.48,133.44,.31,.32)
  const eyes=-.48*bump(3.67,136.43,2.74,1.24)+.397*bump(3.72,136.39,1.93,.85)
  const cheeks=.208*bump(4.37,134.68,2.54,1.47)+.16*bump(3.6,137.8,2.29,.6)
  const lips=.145*bump(0,131.78,1.34,.183)+.134*bump(.1,131.39,1.29,.231)-.06*bump(0,131.6,1.13,.08)
  z+=fade(c,0,.64)*(nose+eyes+cheeks+lips)
  // Raise the mandibular angle to the ear. Keep the cheeks pale around the sides and nape.
  const h=y+4.03*fade(z,5.52,-6.7)*fade(y,137,131.3)
  const side=fade(c,.41,-.52)
  let dx=s*pw*(1-.23*fade(y,132.35,129))*fade(c,-.6,-.24)
  dx*=1-.139*side
  const brow=fade(abs(py-610),199,87)
  const ty=lerp(py+(-.182*(abs(dx)-243)-.105*(py-610))*brow*fade(abs(dx),38,155),789,side)
  const shade=1-.32*fade(y,136.98,141.25)-.2*side-.25*fade(y,133,129)*fade(z,6,2)
  return [x,h,z,(627+dx)/1254,ty/1254,shade,shade*.987,shade*.99]
}
const lidEdges=[[94,654,654],[118,625,655],[171,583,660],[205,561,665],[265,546,665],[319,544,658],[367,548,629],[401,551,596],[436,558,574],[466,556,557]]
function portrait(){
  const face=grid(152,156,(u,v)=>facePoint((u-.5)*tau,lerp(128.92,150.34,v)),true)
  // Remap the deformed vertex to the same meridian. The eyelashes fold down with the iris.
  shape(face,'Blink',(x,y,z,u,v,i)=>{
    const px=abs(1254*u-627),py=v*1254
    if(z<2.9||px<95||px>462||py<469||py>700)return
    const [top,bottom]=sample(lidEdges,px)
    const t=clamp((py-456)/(top-456))*clamp((bottom+8-py)/(bottom+8-top))*fade(px,97,157)*fade(px,454,373)
    if(t<=0)return
    const target=py+(bottom+6-top)*t*.99
    let j=i
    const {position:p,uv}=face.attributes
    while(j>=153&&1254*uv.getY(j-153)<target)j-=153
    const mix=clamp((target/1254-uv.getY(j))/(uv.getY(j-153)-uv.getY(j)))
    return V().fromBufferAttribute(p,j).lerp(V().fromBufferAttribute(p,j-153),mix).toArray()
  })
  shape(face,'Crease',(x,y,z,u,v)=>{
    if(z<3)return
    const d=abs(u-.5)*1254,k=exp(-sq((v*1254-502)/37))
    return [x-Math.sign(x)*.094*k,y-.392*k*clamp((318-d)/152)+.102*k,z]
  })
  shape(face,'Smile',(x,y,z,u,v)=>{
    if(z<4)return
    const k=exp(-sq((abs(x)-1.36)/.91)-sq((v*1254-1013)/54))
    return [x*(1+.07*k),y+.347*k,z+.041*k]
  })
  shape(face,'Read',(x,y,z,u,v)=>{
    if(z<3)return
    const k=exp(-sq((abs(u*1254-627)-239)/86)-sq((v*1254-611)/57))
    return [x-.32*k,y-.238*k,z+.012*k]
  })
  add(face,complexion,head)
  part='Ears'
  for(const s of sides){
    // Separate helix, concha and antihelix with a recessed ear canal.
    const ear=(a,t)=>{
      const h=sin(a),w=cos(a),x=6.82+t*(.53+1.14*w+.18*h)
      return [s*x,135.47+t*(2.13*h+.25*w),1.44-t*w*1.14+.62*exp(-sq((t-.78)/.18))-.25*t,
        .5+s*(.427+.043*w*t),.543-.122*h*t,1,.931,.911]
    }
    add(grid(38,14,(u,v)=>ear(tau*u,.011+.989*v),true),complexion,head)
    bead([s*6.81,135.42,.48],1.23,porcelain,head,1.96,1.09,21)
    seam(series(18,t=>ear(-.98+t*4.14,.56)),.127,porcelain,head)
    bead([s*7.29,135.18,1.49],.279,warm,head,.55,.216)
  }
  // Long strips of lash geometry with the eyelid's morph. The outer tips lift in profile.
  const lashes=[],shut=[]
  for(const s of sides)for(const closed of [false,true]){
    const g=grid(38,3,(u,v)=>{
      const x=1.73+4.85*u
      const raised=136.322+.832*sin(u*2.837)-.247*u*u
      const y=lerp(raised,136.349-.757*sin(PI*u)+.421*u**3,+closed)+.144*v*(.001+sin(PI*u))
      const w=sample(skull,y)[0],a=Math.asin(clamp(x/w))
      const q=facePoint(a,y)
      return [s*x,y,q[2]+.05+v*.24*(.001+sin(PI*u))]
    },false,s<0)
    ;(closed?shut:lashes).push(g)
  }
  const fringe=join(lashes),blink=join(shut).attributes.position
  blink.name='Blink';fringe.morphAttributes.position=[blink]
  part='Head'
  add(fringe,lash,head)
  add(rings([[118,6.2,5],[121.91,4.12,4.01],[124.1,3.04,3.42],[128,2.78,3.54],[131.45,3.17,4.12],[134.32,3.57,4.39]],46,25),
    porcelain,y=>y>126?[neck,head,fade(y,127.62,132.6)]:trunk(y))
}

// An elliptical section travels down each hand-shaped guide. Transport the transverse
// axis through the under-curl so the ribbon of highlights never reverses at a bend.
function lock(points,axis,rig,value=1,ratio=.36,twist=0){
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'catmullrom',.45)
  const widths=points.map((p,i)=>[i/(points.length-1),p[3]])
  const r=max(...points.map(p=>p[3])),small=r<.26,n=small?18:32
  const start=.118+rand()*.76,range=.71+.217*rand()
  let previous
  const frames=series(n,t=>{
    const tangent=curve.getTangent(t),across=V(...axis).projectOnPlane(tangent)
    if(previous){
      if(across.lengthSq()<.137)across.copy(previous).projectOnPlane(tangent)
      if(across.dot(previous)<0)across.negate()
    }
    previous=across.normalize().clone()
    across.applyAxisAngle(tangent,t*twist)
    return {p:curve.getPoint(t),w:max(.006,sample(widths,t)[0]),across,up:V().crossVectors(tangent,across).normalize()}
  })
  add(grid(small?5:r<.72?8:14,n,(u,t)=>{
    const {p,w,across,up}=frames[Math.round(t*n)],f=sin(tau*u)
    const q=p.clone().addScaledVector(across,w*f).addScaledVector(up,w*ratio*cos(tau*u))
    const shine=value*(1-.237*pow(abs(f),5))*(.73+.27*fade(t,0,.18))*(.98+.22*exp(-sq((t-.41)/.084)))
    return [q.x,q.y,q.z,start+f*min(.108,r*.047),.03+range*t,shine,shine,shine]
  },true,true),hair,rig)
}
function coiffure(){
  part='Crop'
  // A continuous nape under the individual locks carries the silhouette from behind.
  const rows=[[128.4,6.8,5.6,-4.69],[130.3,9.49,7.63,-4.11],[134.33,11.22,10.42,-2.85],
    [137.1,10.61,10.98,-1.63],[141.4,9.24,10.43,-1.13],[145.41,8.61,9.72,-.95],
    [148.27,7.47,7.47,-.64],[150.15,5.34,5.85,-.87],[151.51,2.41,3.29,-.92],[151.85,.08,.08,-.63]]
  function cap(a,y,h=0){
    const [w,d,z]=sample(rows,y),r=.126*sin(26*a+.195*y)+h
    return [(w+r)*sin(a),y,z+(d+r)*cos(a)]
  }
  const bobRig=(y,x,z)=>[head,nape,.88*fade(y,142,129)*fade(z,5.21,-2)]
  add(grid(104,45,(u,v)=>{
    const a=(u-.5)*tau,lo=129.18+12.22*fade(cos(a),.42,.821),y=lerp(lo,151.76,v)
    const value=.62+.19*v+.054*sin(26*a+y*.195)
    return [...cap(a,y),u,1-v,value,value,value]
  },true),hair,bobRig)
  for(const s of sides){
    const side=limbs[+(s>0)].lock
    // Two offset layers tuck under at the jaw and lift at the ear.
    for(let i=0;i<17;i++){
      const a=s*(.795+i*.148),c=cos(a),d=sin(a),v=rand(),swing=(rand()-.43)*.21
      const y=129.92+1.83*rand(),at=(h,r,w,t=0)=>[...cap(a+s*t,h,r),w]
      const p=[at(151.34,.02,.59,-.09),at(149.51,.13,1.11,-.062),at(146,.17,1.31,.019),
        at(140.31,.33+v*.32,1.49,.02+swing),at(135.12,.52+.63*v,1.44,-.061+swing),at(y,.61+.72*v,.89,.135*swing),
        at(y-1.31,-.19,.41,.059),at(y-.74,-1.68,.009,.11)]
      lock(p,[c,0,-d],bobRig,.746+v*.22,.46,-s*.23)
      const thin=p.map(([x,h,z,w],k)=>[x+c*.72+d*.64,h-(k>4?.48:0),z-d*.72+c*.69,w*.19])
      lock(thin,[c,0,-d],bobRig,1.02,.48,-.45*s)
    }
    for(let i=0;i<8;i++){
      const a=s*(.926+i*.295),c=cos(a),d=sin(a),low=128.4+rand()*3
      const positions=[[150.36,-.08],[145.44,.36],[140.26,1],[135.21,1.8+rand()*.72],[low+1,2.07],[low,.985],[low+.75,-.491]]
      lock(positions.map(([h,r],j)=>[...cap(a+.104*s*sin(j*1.63),h,r),[.26,.51,.56,.41,.31,.13,.01][j]]),
        [c,0,-d],bobRig,1.15,.37,s*.687)
    }
    const frame=(data,v=1,d=.34)=>lock(data.map(([x,y,z,w])=>[s*x,y,z,w]),[.71,0,-s*.71],side,v,d,.36*s)
    frame([[.03,151.76,1.5,.27],[4.67,149.58,5.14,1.47],[7.59,145.47,6.96,1.61],[7.54,139.68,6.99,1.37],[7.17,135.18,5.32,1.031],[5.9,133.44,5.88,.41],[4.92,133.61,6.31,.014]])
    frame([[1,151.38,1.53,.31],[5.61,148.73,5.18,.82],[8.31,144.4,5.49,1.29],[8.83,138.61,4.35,1.14],[7.53,133.58,4.68,.88],[6.83,131.71,5.104,.49],[5.47,131.49,5.19,.007]],.9,.53)
    frame([[3.13,150.84,1.32,.25],[7.2,146.47,4.14,1.49],[10,140.25,2.42,1.28],[11.67,135.14,3.64,1.34],[10.78,130.52,5,.86],[8.97,129.12,5.25,.49],[7.41,129.97,5.21,.009]],1.06,.44)
    frame([[6.2,147.5,5.58,.072],[9.37,142.1,5.64,.17],[10.28,137.66,4.92,.24],[9.01,133.24,5.26,.15],[6.7,132.84,6.39,.01]],1.18)
    frame([[5.1,149.45,6.04,.09],[8.47,144.77,6.62,.21],[8.53,140.67,6.82,.19],[7.54,136.97,6.89,.096],[5.31,135.27,6.11,.008]],.96)
    frame([[5.7,148.74,5.54,.08],[7.68,144.88,7.56,.093],[7.26,140.14,7.72,.14],[6.29,136.71,7.07,.13],[6.3,134.6,6.7,.008]],1.11)
    frame([[4.2,149.58,6,.034],[7.43,145.55,7.18,.066],[8.86,139.76,6.45,.061],[8.08,135.18,5.96,.027],[7.36,134.5,6,.006]],1.27)
  }
  // Short overlapping roots cover the crown around the part.
  for(const s of sides)for(let i=0;i<4;i++){
    const z=-1.57+i*.89
    lock([[.04,151.646,z,.1],[s*.826,151.887,z+.316,.58],[s*2.135,151.76,z+.649,.684],
      [s*4.411,150.866,z+1.02,.419],[s*6.091,149.237,z+1.386,.008]],[0,0,1],head,.884,.301,s*.149)
  }
  // A broken fringe. The clip sweeps the wearer's left edge away from her brow.
  const bangs=[[-6.4,135.43,-.65],[-5.12,137.06,.12],[-3.95,137.43,.43],[-2.91,137.47,.51],[-1.7,137.19,.51],
    [-.67,136.52,.51],[.36,136.05,.6],[1.35,136.19,.26],[2.12,137.24,-.34],[3.02,138.39,-.68],[4.74,139.7,.6],[5.5,139.04,.71],[6.39,136.21,.51]]
  for(const [i,[x,low,k]] of bangs.entries()){
    const d=x/7,slide=x>3.8?1.23:0
    const p=[[.68+.23*d,151.12,2.66,.296],[x*.44+.09,149.58,6.24-1.36*d*d,.868],
      [x*.9+slide*.23,146.64,9.277-1.96*d*d,1.08],[x+slide,143.22,9.947-2.07*d*d,1.022],
      [x+.7*slide,lerp(143,low,.68),9.76-2.18*d*d,.74],[x+k*.45,low+.69,9.447-2.24*d*d,.359],
      [x+k,low,9.21-2.47*d*d,.009]]
    lock(p,[1,0,-.39*d],head,.9+.077*sin(i*2.87),.407,-.25*d)
    for(const s of sides)lock(p.map(([a,y,z,w],j)=>[a+s*(.31+.38*w),y-.386*fade(j,2,6),z+.333*fade(j,0,3),w*(s>0?.117:.076)]),
      [1,0,-.39*d],head,s<0?.92:1.17,.34)
  }
  // Machined scale, spring clip and pin on the left temple.
  part='Vernier'
  const pitch=-.202,yaw=.427,roll=.476
  const e=new T.Euler(pitch,yaw,roll,'YXZ'),center=V(6.49,143.2,9.512)
  const orient=g=>g.applyQuaternion(new T.Quaternion().setFromEuler(e)).translate(...center.toArray())
  const at=turn(0,0,roll*180/PI)+turn(pitch*180/PI)+turn(0,yaw*180/PI)+move(...center.toArray())
  const fixed=(g,m)=>add(orient(g),m,head)
  const plateShape=[[-2.575,-.49],[2.18,-.49],[2.48,-.23],[2.48,.23],[2.18,.49],[-2.575,.49]]
  fixed(cast('Vernier',plate(plateShape,.25),gold,at,true),gold)
  fixed(new T.BoxGeometry(4.47,.59,.17).translate(.081,0,-.34),dim)
  for(let i=0;i<16;i++){
    const h=i%4?.286:.635
    fixed(new T.BoxGeometry(.038,h,.03).translate(-2.32+i*.268,-.343+h/2,.134),dim)
  }
  for(const s of sides)fixed(new T.BoxGeometry(4.82,.038,.041).translate(-.11,.443*s,.135),light)
  fixed(new T.CylinderGeometry(.61,.61,.38,32).rotateX(PI/2).translate(2.17,0,.06),gold)
  fixed(new T.TorusGeometry(.478,.063,6,28).translate(2.17,0,.284),light)
  fixed(facet(loop(16,(a,i)=>[cos(a)*(i%2?.1:.46),sin(a)*(i%2?.1:.46)]),.093).translate(2.17,0,.275),dim)
}

// A closed under-form joins pelvis, rib cage, shoulder slope and back. Cloth
// and lining have their own sections, so the neck and armholes remain covered.
const bodice=[
  [96.84,7.49,6.97,0],[99.2,7.42,6.41,0],[102.61,7.65,6.71,.15],[105.69,8.94,7.56,.39],
  [109.01,9.68,8.17,.78],[111.53,10.14,8.57,.92],[114.11,10.36,8.77,.85],
  [117.46,10.61,8.24,.69],[119.16,12.37,7.15,.36],[121.16,12.37,6.09,0],
  [122.44,8.64,5.28,0],[123.69,4.04,4.18,0],[124.16,3.78,3.89,0]]
function shirt(a,y,d=0){
  const [w,r,z]=sample(bodice,y),q=sin(a),c=cos(a)
  const front=fade(c,.24,.84),fold=(.154*cos(a*34)+.076*sin(22*a-.22*y))*fade(y,122,116)
  const shape=exp(-sq((y-112.47)/4.1))*front
  return [(w+d+fold)*q,y,z+(r+d+fold)*c+shape*(1.576*exp(-sq((abs(q)-.416)/.48))- .256*exp(-sq(q/.154))),a/tau+.5,(124-y)/31,
    .86+.55*fold,.85+.551*fold,.94+.54*fold]
}
function body(){
  part='Bodice'
  const form=[[75.42,.36,2,0],[77.18,6.6,7.45,0],[80.66,10.59,8.71,-.63],[85.36,11.29,9.12,-.69],[89.41,10.49,8.31,-.45],[92.77,8.97,7.19,0],
    ...bodice.map(([y,x,r,z])=>[y,x-.46,r-.51,z])]
  add(rings(form,58,64),lining,trunk)
  add(grid(114,48,(u,v)=>shirt(tau*(u-.5),lerp(97,124.11,v)),true),jacket,trunk)
  for(const s of sides){
    for(const a of [.394,.531])seam(series(23,t=>shirt(a*s,lerp(104.7,121.45,t),.099)),.042,thread,trunk)
    for(let i=0;i<4;i++)seam(series(31,t=>shirt((i+.5)*s*.081,lerp(104.34,121.22,t),.059)),.053,waist,trunk)
  }
  for(const y of [107,109.8,112.6,115.4,118.2])bead(shirt(0,y,.082),.275,waist,trunk,.277,.23)
  const belt=[[97.62,8.68,7.89],[97.99,8.52,7.87],[100.7,7.94,7.21],[101.24,8.04,7.32],
    [101.69,8.14,7.39],[102,8.02,7.37],[104.21,8.665,7.92],[104.92,9.004,8.221]]
  const sash=(a,y,d=0)=>{
    const [w,l]=sample(belt,y)
    return [(w+d)*sin(a),y,(l+d)*cos(a)]
  }
  add(rings(belt,84,28),waist,trunk)
  for(const y of [97.66,101.4,104.91])piping(a=>sash(a,y,.003),.092,hem,trunk)
  for(const s of sides)for(const a of [.447,.482,PI-.462])seam(series(18,t=>sash(s*a,lerp(97.67,104.91,t),.052)),.034,gold,trunk)
  for(const y of [99.57,103.16])for(const s of sides){
    stud(0,y,sash(0,y)[2]*s,.793,trunk,s)
    seam([[.09,y,sash(0,y)[2]*s],[1.53,y,sash(.167,y,.034)[2]*s]],.048,dim,trunk)
  }
  const ruff=(a,v,k=0)=>{
    const r=3.63+.57*v+(.13+.126*v)*sin(28*a)+.103*cos(56*a)+k
    const light=.821+.136*sin(a*28-.81)
    return [r*sin(a),122.3+6.34*v+.583*v*sq(sin(a))+.222*cos(28*a)*v+.247*v*sin(a*7),(r+.27)*cos(a),a,v,light,light,light]
  }
  for(const d of [0,-.135])add(grid(196,15,(u,v)=>ruff(tau*u,v,d),true,d<0),cream,neck)
  piping(a=>ruff(a,1,-.07),.079,cream,neck,222)
  add(rings([[121.62,5.08,5.04],[123,4.75,4.85],[125.58,4.54,4.81]],67,10),waist,neck)
  piping(a=>[4.55*sin(a),125.57,4.81*cos(a)],.128,hem,neck)
}
function cloak(){
  part='Capelet'
  for(const {s,flap} of limbs){
    const shape=[[0,4.48,4.62,124.31],[.12,9.41,6.48,122.85],[.24,13.48,8.338,122.067],
      [.39,16.56,9.97,119.93],[.62,18.78,11.93,115.12],[1,22.09,13.85,107.25]]
    const cape=(a,t,d=0)=>{
      const [w,r,y]=sample(shape,t),c=cos(a),x=sin(a)
      const edge=pow(fade(c,.244,1),2.9)
      const crease=(.473*sin(a*9+t)+.199*sin(a*17))*(sin(PI*t)+.64*t)
      const h=d+crease+.43*exp(-sq((t-.297)/.144))*x
      const light=.93+.19*crease
      return [s*x*(w+h),y+(10.96*edge-1.71*max(0,-c)+.49*sin(a*9))*t**1.43,
        c*(r+h)-2.33*edge*t-.54*max(0,-c),a/PI,.8*t,light*.931,light*.912,light]
    }
    const rig=(y,x,z)=>[chest,flap,fade(abs(x),4.27,12.86)*fade(y,122.9,112.4)*(s>0?.53+.47*fade(z,-1.1,6):1)]
    for(const d of [0,-.24])add(grid(93,32,(u,v)=>cape(u*PI,1-v,d),false,(s<0)!==(d<0)),d?lining:jacket,rig)
    for(const v of [0,1])add(grid(93,2,(u,q)=>cape(u*PI,v,-.24*q)),waist,rig)
    for(const [t,r,m] of [[1,.127,thread],[.969,.051,thread],[.91,.042,gold],[.885,.047,light]]){
      seam(series(113,u=>cape(PI*u,t,.042)),r,m,rig)
    }
    for(let i=0;i<79;i++){
      const a=(i+.5)*PI/79
      seam([[...cape(a,.925,.066)],[...cape(a,i%5?.856:.806,.065)]],i%5?.028:.046,thread,rig,false,4,2)
    }
    const nodes=s<0?[[.22,.463],[.565,.334],[.792,.464],[.743,.587],[.976,.673],[1.325,.756],[1.645,.697]]:
      [[.261,.381],[.49,.284],[.658,.396],[.638,.562],[.993,.661],[1.189,.611],[1.442,.715],[1.744,.633]]
    nodes.push([2.06,.617],[2.36,.501],[2.68,.658],[2.96,.731],[PI,.757])
    for(let i=0;i<nodes.length;i++){
      const [a,v]=nodes[i],p=cape(a,v,.127)
      if(i%4===3||i===9)star(p,i===3?.952:.692,thread,rig,8,a*s,1.17)
      else bead(p,.143,light,rig)
      if(i){
        const [ap,vp]=nodes[i-1]
        seam(series(7,u=>cape(lerp(ap,a,u),lerp(vp,v,u),.105)),.032,thread,rig)
      }
    }
    // The two broad satin loops are open through the ends, with folded hanging tails.
    add(grid(42,22,(u,v)=>{
      const a=tau*u,k=sin(a),r=1.14+1.92*v,shine=.75+.23*cos(2*a+v)
      return [s*(.45+6.49*v+.673*k*v),121.54-.91*v*v+.43*sin(v*PI)+k*r*.68,
        10.25+1.141*v+cos(a)*(.81+.42*v)+.35*k,0,0,shine,shine,shine]
    },true),satin,bow)
    add(grid(18,27,(u,t)=>{
      const w=2*u-1,value=.88+.12*sin(6*u)
      return [s*(.55+t*4.95+w*(1.13+.31*t)),121.41-t*8.93+.462*w-.765*t*abs(w),
        10.75+2.29*t+1.056*sin(t*PI)+.32*sin(5.44*u),0,0,value,value,value]
    }),satin,bow)
    seam(series(24,t=>[s*(1.86+5.32*t),121.4-9*t,10.98+2.23*t+1.032*sin(t*PI)]),.048,hem,bow)
  }
  const cy=121.38
  bead([0,cy,11.416],1.85,waist,bow,1.86,.89,30)
  add(new T.TorusGeometry(1.813,.13,8,52).translate(0,cy,12.28),gold,bow)
  star([0,cy,12.382],1.79,light,bow)
  for(let i=0;i<8;i++)bead([1.91*sin(i*PI/4),cy+1.91*cos(i*PI/4),12.28],.186,gold,bow)
  seam([[0,119.7,12.23],[0,117.6,12.54],[0,116.19,12.76]],.116,gold,bow)
  bead([0,116.09,12.79],.56,gold,bow,.665,.56,18)
}

const skirtRows=[[0,8.05,7.35],[.043,10.11,8.76],[.171,14.22,12.68],[.54,22.12,19.62],[1,30.63,26.38]]
function cloth(a,t,d=0){
  const [x,z]=sample(skirtRows,t),q=sin(a),c=cos(a)
  const b=a*23+.64*sin(7*a)+.391*t*sin(13*a)+.25
  const fold=.838*cos(b)-.22*cos(b*2)+.161*sin(b*3)
  const pleat=(.48+1.312*t)*fold*fade(t,0,.054)+d
  const hem=(.94*sin(b+.41)+.41*cos(3*a)-1.36*abs(c)+.56*sq(q))*t*t
  const y=98.23-57.19*t+hem
  const value=.86+.23*fold+.056*sin(7*a)
  return [q*(x+pleat),y,c*(z+pleat)-.46*t,.5+2.5*a/PI,t,value,value,value]
}
function skirtAndKey(){
  part='Skirt'
  const rig=(y,x)=>y>91?[hips,train,fade(y,98,91)]:[train,limbs[+(x>0)].panel,fade(abs(x),0,11)*fade(y,91,52)]
  for(const d of [0,-.264]){
    add(grid(276,43,(u,v)=>cloth((u-.5)*tau,1-v,d),true,d<0),d?lining:skirt,rig)
  }
  add(grid(276,2,(u,v)=>cloth(u*tau,1,-.264*v),true),lining,rig)
  piping(a=>cloth(a,1,-.116),.153,hem,rig,340)
  const embroidery=(fn,r=.05,m=thread)=>piping(a=>cloth(a,fn(a),.116),r,m,rig,510)
  embroidery(()=>.927,.069);embroidery(()=>.94,.061,gold)
  for(const s of sides)embroidery(a=>.804+s*.073*cos(6*a)+.016*sin(12*a),.047)
  for(let j=0;j<228;j++){
    const a=tau*j/228
    seam([cloth(a,.944,.151),cloth(a,j%6?j%3?.914:.901:.888,.15)],j%6?.039:.069,thread,rig,false,5,3)
  }
  for(let j=0;j<48;j++){
    const a=tau*j/48,p=cloth(a,.804+.073*cos(6*a)+.016*sin(12*a),.222)
    if(j%4===0){
      star(p,j%8?.952:1.89,thread,rig,8,a,1.32)
      star(cloth(a,.693,.24),.672,thread,rig,4,a,1.37)
      star(cloth(a,.968,.277),.761,thread,rig,4,a)
    }else bead(p,.138,thread,rig)
    if(j%8===1||j%8===6){
      const angle=a-.051
      seam(series(20,t=>cloth(angle-.033*cos(5*(t-.5)),.858+.017*sin(5*(t-.5)),.159)),
        .163,gold,rig)
    }
  }
  // A folded under-hem remains inside the swinging pleats.
  add(grid(164,14,(u,v)=>{
    const [x,y,z]=cloth(u*tau,1-v*.38,-.913)
    return [x,y-.16*(1-v),z]
  },true,true),lining,rig)
  part='KeyChain'
  const anchor=(a,t)=>{
    const p=V(...cloth(a,t,.779))
    return p
  }
  for(const [a,t,x,z] of [[.73,.019,5.68,5.97],[1.662,.049,8.575,-.795]]){
    const pin=anchor(a,t)
    bead([x,98.48,z],.403,dim,hips)
    bead([x+.16,98.48,z+.159],.351,gold,hips)
    seam([[x,98.48,z],[x+.38,97.79,z+.31],pin.toArray()],.147,gold,hips)
    add(new T.TorusGeometry(.518,.116,7,20).rotateY(a).translate(...pin.toArray()),gold,hips)
  }
  let hook
  for(const d of [.061,.108]){
    const points=series(28,t=>anchor(.73+t*.932,.019+t*.03+d*sin(PI*t)))
    if(d===.108)hook=points[11]
    for(const [i,p] of points.entries()){
      const h=(points[i+1]||p).clone().sub(points[i-1]||p)
      const g=new T.TorusGeometry(.325,.071,6,11).scale(1,1.36,1).rotateY(i%2?.86:-.48)
      add(g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),h.normalize())).translate(...p.toArray()),gold,rig)
    }
  }
  const axis=anchor(1.033,.216).add(V(-.27,0,.58))
  const drop=hook.distanceTo(axis)
  const qDrop=new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.clone().sub(hook).normalize())
  for(let i=0;i<7;i++){
    const pt=hook.clone().lerp(axis,i/6)
    add(new T.TorusGeometry(.246,.069,6,15).scale(1,drop/2.25,1).rotateY(i%2?.963:-.376)
      .applyQuaternion(qDrop).translate(...pt.toArray()),gold,key)
  }
  const e=new T.Euler(-.34,.766,.278,'YXZ'),q=new T.Quaternion().setFromEuler(e)
  const at=turn(0,0,.278*180/PI)+turn(-.34*180/PI)+turn(0,.766*180/PI)+move(...axis.toArray())
  function metal(name,form){
    const g=cast(name,form,gold,at)
    add(g.applyQuaternion(q).translate(...axis.toArray()),gold,key)
  }
  for(const s of sides){
    const p=new T.TorusGeometry(.872,.242,9,32).translate(s*.992,-.37,0)
    add(p.applyQuaternion(q).translate(...axis.toArray()),gold,key)
  }
  metal('WindingKey',lathe([[-4.92,.287],[-4.78,.398],[-2.15,.368],[-2.084,.548],[-1.9,.548],[-1.78,.34],[-1.48,.366],[-1.417,.49],[-1.25,.49],[-1,.347],[-.475,.41],[.43,.276]]))
  add(new T.BoxGeometry(.385,.023,.385).translate(0,-4.927,0).applyQuaternion(q).translate(...axis.toArray()),dim,key)
}

// Bind hands hang down, thumbs toward +Z. The grip morph wraps around a 25.2mm
// cylinder. Left and right keep their own surfaces, nails and five distinct digits.
function fingersAt(s,active){
  const right=s<0,sg=-s,parts=[]
  for(let j=0;j<5;j++){
    const thumb=j===4,index=j===3,L=[5.21,6.174,6.62,6.38][j],r=[.58,.653,.678,.646,.835][j]
    const z=[-2.062,-.756,.63,2.018][j],base=-5.767+.137*sq(j-1.87)
    const path=thumb?(active&&right?
      [[.43,-.96,1.12],[1.036,-2.584,1.94],[1.761,-3.509,2.88],[2.95,-3.637,2.97],[4.119,-4.481,2.46],[4.876,-5.31,1.823],[5.084,-6.031,1.64]]:active?
      [[-.41,-1.22,1.06],[-.651,-2.667,2.01],[-1.225,-4.039,2.745],[-2.03,-5.39,2.11],[-2.16,-6.34,1.28],[-2.15,-6.69,.96]]:
      [[sg*.385,-.642,1.13],[sg*.783,-2.436,2.32],[sg*1.13,-3.86,3.19],[sg*1.117,-5.81,3.81],[sg*1.38,-7.63,3.95],[sg*1.56,-8.16,3.74]])
      :series(7,t=>{
        let x=.047+.24*t+1.633*t*t,y=base-L*t,w=z+(j-1.5)*.287*t
        if(active&&right){
          const a=-.162+(L*.479+.228)*t,R=1.337+r*(1.04-.17*t)
          x=grip.x*100-R*cos(a);y=grip.y*100-R*sin(a);w=z+.103*t
        }else if(active&&index){
          x=lerp(.04,-indexTip.x*100,t)-.183*sin(PI*t)
          y=lerp(base,indexTip.y*100,t);w=lerp(z,indexTip.z*100,t)
        }else if(active){
          const angle=t*(3.91-.133*j)
          x=1.741-1.726*cos(angle);y=base-(1.483+.17*j)*sin(angle)-.327*t;w=z+.107*t
        }
        return [sg*x,y,w]
      })
    const curve=new T.CatmullRomCurve3(path.map(p=>V(...p)),false,'catmullrom',.39)
    const frames=series(30,u=>{
      const t=u<.8?u*1.125:.9+.1*sin((u-.8)*PI*2.5)
      const axis=curve.getTangent(t),a=V(0,0,1).projectOnPlane(axis).normalize(),b=V().crossVectors(axis,a).normalize()
      return [curve.getPoint(t),a,b,t]
    })
    const g=grid(16,30,(u,v)=>{
      const [p,a,b,t]=frames[Math.round(v*30)],sn=sin(tau*u),cs=cos(tau*u)
      const radius=r*(1.085-.309*t+.056*cos(5*PI*t))*sqrt(max(.0002,1-sq(max(0,t-.9)/.1)))
      const point=p.clone().addScaledVector(a,radius*cs).addScaledVector(b,radius*sn)
      const shine=1-.085*cos(t*4*PI)**10-.069*t
      const bed=fade(sn*sg,.49,.83)*fade(t,.726,.817)*fade(t,.996,.94)
      return [...point.toArray(),u,t,shine+.09*bed,shine-.279*bed-.097*t,shine-.156*bed-.064*t]
    },true)
    parts.push(g)
  }
  return join(parts)
}
function armAndHand(l){
  const {hand,s,prefix}=l,rig=armRig(l)
  part=prefix+'Sleeve'
  const sleeve=[
    [78.5,1.84,1.99,1.14,23.12],[81,1.87,2.17,.737,22.51],[84.44,1.826,2.17,.134,21.69],[85,2.04,2.22,.055,21.6],
    [85.72,3.841,3.73,-.10,21.4],[88.32,4.88,4.95,-.425,20.7],[92.5,4.19,4.18,-1,19.41],
    [96.71,3.791,3.84,-1.61,18.29],[99.47,3.88,3.74,-1.55,17.63],[104,3.79,4.15,-1.13,16.39],
    [112,4.31,4.43,-.55,14.53],[118,4.097,4.58,0,12.6],[120,3.644,3.89,.22,12.08],
    [121.21,2.752,2.87,.014,12],[122.016,.183,.174,0,11.77]]
  add(rings(sleeve,54,64,(a,y,w,r,z,x,v)=>{
    const k=exp(-sq((y-86.8)/4.167))
    const fold=((.105+.38*k)*cos(10*a+.315*y)+.177*sin(7*a-.47*y)+.24*exp(-sq((y-97.51)/5.21))*sin(3*a+1.4*y))*fade(y,84,86.2)
    const value=.87+.243*fold
    return [s*x+(w+fold)*sin(a),y,z+(r+fold)*cos(a),a/tau+.5,1-v,value,value,value]
  }),jacket,rig)
  const cuff=(a,h,r=0)=>[s*(23.12-.252*h)+(2.225+.07*sin(h*.73)+r)*sin(a),78.51+h,1.14-.151*h+(2.55+.109*sin(h*.723)+r)*cos(a)]
  add(grid(42,16,(u,t)=>cuff(u*tau,6.4*t),true),waist,rig)
  add(grid(42,6,(u,t)=>cuff(u*tau,1.21*t-.313,-.183),true),cream,rig)
  add(grid(72,6,(u,t)=>cuff(u*tau,-.297+.82*t+.069*sin(18*tau*u),-.169-1.17*t),true),cream,rig)
  for(const h of [0,.27,5.95,6.4])piping(a=>cuff(a,h,.026),h===0||h===6.4?.124:.034,h===0||h===6.4?hem:dim,rig,42)
  for(const h of [2,4.27])stud(...cuff(0,h,.022),.522,rig)
  part=prefix+'Palm'
  const x=s*23.12
  add(rings([[-6.048,.39,1.997],[-5.74,.713,2.536],[-5.17,.948,2.775],[-4.16,1.063,2.793],[-2.38,1.316,2.605],[0,1.381,1.92],[.57,1.44,1.9],[1.37,1.223,1.67],[1.74,.068,.082]],30,24,
    (a,h,w,d)=>[x+sin(a)*w,78.5+h,1.14+d*cos(a)]),palm,rig)
  part=prefix+'Digits'
  const relaxed=fingersAt(s,false),closed=fingersAt(s,true)
  for(const name of ['position','normal']){
    const b=closed.attributes[name];b.name=s<0?'Grip':'Point'
    relaxed.morphAttributes[name]=[b]
  }
  add(relaxed.translate(x,78.5,1.14),palm,hand)
  closed.attributes.position.applyMatrix4(new T.Matrix4().makeTranslation(x*.01,.785,.0114))
}

function boots(l){
  const {s,prefix,foot}=l,x=s*7.8,rig=legRig(l)
  part=prefix+'Stocking'
  const leg=[[7,2.26,2.71,-.87,7.8],[17,2.7,3.12,-.91,7.8],[22,2.76,3.19,-1.12,7.92],
    [27,3.53,3.92,-1,7.99],[33,4.26,4.351,-.167,8.18],[37,4.11,4.36,.338,8.1],
    [42,3.756,4.01,1.17,7.59],[46,4.09,4.67,1.85,7.45],[51,4.45,4.91,1.52,7.32],
    [61,5.561,6.066,.76,7.19],[71,6,6.96,.25,6.94],[78,5.911,7.23,-.28,6.79],[84,5.671,6.41,-.78,6.67]]
  add(rings(leg,32,48,(a,y,w,d,z,c)=>{
    const v=1-.41*fade(y,21,17)-.46*fade(y,33,41)+.037*cos(a*28)
    return [s*c+w*sin(a),y,z+d*cos(a),0,0,v,v,v]
  }),hosiery,rig)
  part=prefix+'Boot'
  const uppers=[[4.416,3.22,4.21,-.74],[6,3.44,4.92,-.42],[8.29,3.42,4.16,-.11],[11,3.08,3.62,-.47],
    [13,3.315,3.67,-.74],[16.7,3.495,3.833,-.931],[20.09,3.89,4.016,-.92]]
  function boot(a,y,h=0){
    const [w,d,z]=sample(uppers,y),fold=.139*sin(y*2.15+3*a)*exp(-sq((y-11.1)/2.24))
    return [x+(w+h+fold)*sin(a),y,z+(d+h+fold)*cos(a)]
  }
  add(grid(47,31,(u,v)=>boot(tau*u,4.416+15.67*v),true),calf,rig)
  add(grid(47,8,(u,v)=>boot(tau*u,17.46+2.62*v,-.3),true,true),lining,rig)
  piping(a=>boot(a,20.09,-.175),.224,lace,rig,45)
  piping(a=>boot(a,19.62,.053),.044,gold,rig,45)
  // The toe is a separate last. The shank bridges the stacked heel and tread.
  const last=[[-5.36,.06,3.34,5],[-4.72,2.53,3.41,7.4],[-2.44,3.35,3.45,9.71],[.73,3.37,3.31,10.62],
    [3.381,3.361,2.47,8.17],[6.73,3.995,1.96,6.35],[9.773,4.23,1.74,5.77],
    [12.36,3.84,1.73,5.4],[14.37,2.68,1.95,4.65],[14.91,1.79,2.076,4.07],[15.17,.924,2.216,3.71],[15.33,.017,2.36,2.56]]
  const vamp=(a,z,k=0)=>{
    const [w,y,h]=sample(last,z)
    return [x+(w+k)*sin(a),y+.156+max(0,cos(a))**.846*(h-y-.156+k)+min(0,cos(a))*.257,z]
  }
  add(grid(52,58,(u,v)=>vamp(tau*u,4.985-10.345*cos(PI*v)),true,true),calf,foot)
  for(const z of [9.11,9.38])seam(series(28,t=>vamp(lerp(-1.96,1.96,t),z-.57*cos(tau*t),.086)),z<9.2?.084:.034,z<9.2?lace:thread,foot)
  const bottom=(a,v,k=0)=>{
    const z=4.93+10.51*cos(a),[w,y]=sample(last,clamp(z,-5.36,15.33))
    const px=sqrt(w*w+max(0,1-sq(cos(a)))*.58)+.211*abs(sin(a))
    const r=fade(z,-5.58,-4.95)*fade(z,15.5,14.94)
    return [x+Math.sign(sin(a))*px*r+k*sin(a),lerp(.48+1.64*fade(z,5.51,1.15),y+.36,v),z+k*cos(a)]
  }
  add(grid(94,6,(u,v)=>bottom(tau*u,v),true),sole,foot)
  for(const [v,m,h] of [[1,lace,.113],[.76,dim,.052],[.11,lace,.066]])piping(a=>bottom(a,v,.025),h,m,foot,96)
  for(const v of [0,1])add(grid(1,45,(u,q)=>{
    const z=lerp(-5.436,15.429,q)
    const a=Math.acos(clamp((z-4.93)/10.51,-1,1))
    return bottom(u?a:-a,v)
  },false,!!v),sole,foot)
  const tread=(w,d,h,z)=>add(new T.BoxGeometry(w,h,d).translate(x,h*.5,z),sole,foot)
  for(let i=0;i<7;i++){
    const z=5.63+i*1.357
    tread(2*sample(last,z)[0]-.36,1.02,.61,z)
  }
  const heel=loop(20,a=>[x+3.23*Math.sign(sin(a))*abs(sin(a))**.75,2.06+3.12*Math.sign(cos(a))*abs(cos(a))**.71])
  add(cast(prefix+'Heel','extrude2d(['+heel.map(p=>'('+p.map(n=>n.toFixed(4)).join()+')').join()+'],z0=.37,z1=3.48)',sole,'',true),sole,foot)
  for(let i=0;i<4;i++)tread(i===0?4.69:5.96,1.18,.44,-4.1+i*1.42)
  for(const d of sides){
    seam(series(17,q=>boot(d*2.86,lerp(5.47,19.97,q),.071)),.103,lace,rig)
    seam(series(26,q=>boot(d*.526,lerp(6.49,20.09,q),.036)),.088,lace,rig)
  }
  const eyelet=(d,i)=>boot(.541*d,7.92+i*1.675,.208)
  for(let i=0;i<=6;i++)for(const d of sides){
    const p=eyelet(d,i)
    add(new T.TorusGeometry(.298,.082,6,14).rotateY(d*.49).translate(...p),gold,rig)
    if(i===6)continue
    const q=eyelet(-d,i+1),t=(p[1]+q[1])*.5
    seam([p,boot(.22*d,t-.32,.433),boot(0,t,.381+.143*d),boot(-.22*d,t+.32,.433),q],.124,lace,rig)
  }
  for(const d of sides){
    seam([eyelet(d,6),[x,17.95,3.87],[x+3.97*d,18.85,3.36],[x+5.16*d,17.12,3.15],[x+3.91*d,16.72,3.64],[x,17.95,4.18],[x+2.36*d,15.39,4.27],[x+3.27*d,13.46,3.41]],.156,lace,rig,false,8,42)
    seam([[x+3.27*d,13.46,3.41],[x+3.54*d,12.61,3.12]],.135,gold,rig)
  }
  bead([x,17.96,4.05],.56,lace,rig,.351,.34)
}
