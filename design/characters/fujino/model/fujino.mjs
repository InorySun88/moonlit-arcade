// Model coordinates follow the game's convention: centimetres, +Z forward, right arm at −X.
// Consolidate by finish and part, then convert the bind pose to metres once for glTF.
import * as T from '../../../../dist/vendor/three.js'
import {V,cos,sin,PI,tau,sqrt,exp,pow,max,min,abs,clamp,lerp,fade,sample,random,grid,rings,tube,ellipsoid,join,solidKit} from '../../../../dist/geometry.js'
import {createYinling,portraitMaps,fingers} from '../../../../dist/yinling.js'
import {cast,polygon,lathe,loft,armour,saveSculta} from './sculta.mjs'
import kit from '../../../../dist/sculta.json' with {type:'json'}

const sq=x=>x*x, two=[-1,1], rand=random(20612)
const series=(n,f,loop=false)=>Array.from({length:n+(loop?0:1)},(_,i)=>f(i/n,i))
const ring=(n,f)=>series(n,t=>f(t*tau),true)
const normal=(x,y,z)=>V(x,y,z).normalize()
const sn=(x,k)=>Math.sign(x)*pow(abs(x),k)
const paint=new Map()
function material(name,color,roughness=.61,metalness=0,map=null,opts={}){
  const m=new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide,...opts})
  if(map)paint.set(m,map)
  return m
}
const gold=material('Sun gold',0xf6bd76,.29,.54), rose=material('Burnished recess',0xaa613c,.45,.39),
  light=material('Chased highlight',0xffdda1,.26,.44),ink=material('Aubergine enamel',0x301b33,.4,.19),
  steel=material('Violet steel',0x452b45,.29,.42),jet=material('Obsidian',0x201521,.59,.12),
  gem=material('Cut amethyst',0xb456d6,.19,.34,null,{flatShading:true,emissive:0x30113c}),
  amber=material('Amber',0xffce51,.24,.19,null,{emissive:0xfe6605}),
  skin=material('Porcelain',0xfcd3ca,.82,0,null,{vertexColors:true}),
  petal=material('Wisteria',0xfffaff,.56,0,null,{vertexColors:true}),
  glass=material('Lens',0xfad3de,.09,.06,null,{opacity:.068,transparent:true,depthWrite:false}),
  red=material('Garnet lacquer',0xa1132c,.22,.35),
  plum=material('Dark silk',0x3c1c40,.72),iris=material('Iris silk',0x65275c,.57),
  lining=material('Lilac lining',0xc28dcf,.68,0,null,{vertexColors:true}),
  ivory=material('Pearl piping',0xffeadc,.54),
  hairMat=material('Black wisteria',0xf0e7ff,.57,.03,'hair',{vertexColors:true}),
  silk=material('Crossed silk',0xfffafa,.6,0,'c01-bodice'),
  corset=material('Gilded stays',0xffffff,.48,.1,'c01-bodice'),
  plate=material('Etched plate',0xfff8ff,.43,.23,'c02-sleeves'),
  sleeve=material('Plum blossom',0xffffff,.58,0,'c02-sleeves'),
  skirt=material('Kimono brocade',0xffffff,.65,.025,'c03-skirt'),
  belt=material('Obi brocade',0xfff7ff,.58,0,'a05-obi'),
  boot=material('Sabatons',0xfffaff,.43,.21,'c04-boots')
const groups=new Map(), scene=new T.Scene()
scene.name='Fujino'
// Take the joint hierarchy, sculpted face, ear and lid topology directly from the player.
// Keep the original game modules and the heroine's materials untouched.
function template(){
  const textures=Object.fromEntries(portraitMaps.map(k=>[k.split('-').pop(),new T.Texture()]))
  const pieces=solidKit(kit)
  const {root}=createYinling(textures,pieces)
  const meshes=root.children[0].children.filter(m=>m.isSkinnedMesh)
  const face=meshes.filter(m=>m.material.map===textures.anime).map(m=>m.geometry)
  const lashes=meshes.find(m=>m.geometry.hasAttribute('blinkOffset')).geometry
  // Yinling enters an idle pose during construction. Read back her bind pose, not frame zero.
  meshes[0].skeleton.pose()
  return {bones:meshes[0].skeleton.bones,face,lashes,stone:pieces.jewel,triangles:meshes.reduce((s,m)=>s+m.geometry.index.count/3,0)}
}
const {bones,face,lashes,stone,triangles}=template()
const byName=Object.fromEntries(bones.map(b=>[b.name,b]))
const {pelvis:hips,spine,ribs,neck,head,nape,hair,ends}=byName
const side=s=>s<0?'right':'left'
const limbs=two.map(s=>Object.fromEntries(['arm','elbow','hand','thigh','shin','foot','tail','tip','sidelock','ribbon','curls'].map(k=>[k,byName[side(s)+' '+k]])))
const limb=s=>limbs[+(s>0)]
scene.add(hips)
for(const b of bones)b.position.multiplyScalar(.01)
function pivot(b,x,y,z=0){
  b.position.set(x,y,z).multiplyScalar(.01)
  if(b.parent.isBone)b.position.sub(b.parent.getWorldPosition(V()))
}
pivot(nape,0,174,-10.4);pivot(hair,0,147,-17);pivot(ends,0,119,-20)
for(const s of two){
  const {arm,elbow,hand,thigh,shin,foot,tail,tip,ribbon,curls,sidelock}=limb(s)
  pivot(arm,14.15*s,145.2);pivot(elbow,21.25*s,118.9,-2.1);pivot(hand,28.2*s,96.5,2.9)
  pivot(thigh,s*8.29,96,-.72);pivot(shin,s*9.15,56,1.58);pivot(foot,10.1*s,11,-1)
  pivot(tail,14*s,108,-3.8);pivot(tip,22*s,64,-9)
  pivot(sidelock,s*7.3,152,4.8);pivot(curls,s*6,126,-20);pivot(ribbon,s*6.91,159.35,.4)
}
const extra=(name,parent,...p)=>{
  const b=new T.Bone()
  b.name=name;b.i=bones.length;bones.push(b);parent.add(b);pivot(b,...p);return b
}
const flowers=extra('Wisteria fall',head,-10.1,170,-4.1)
const cord=extra('Gold tassels',hips,10,113,10)
const train=extra('Train',hips,0,105,-12)
const kimono=extra('Hanging sleeve',limb(1).elbow,27,101,-2)
scene.updateMatrixWorld(true)
const skeleton=new T.Skeleton(bones)
const torso=y=>y>144?[ribs,neck,fade(y,145,152)]:y>122?[spine,ribs,fade(y,122,135)]:[hips,spine,fade(y,105,119)]
const armRig=s=>{const {elbow,hand,arm}=limb(s);return y=>y>138?[arm,ribs,.7*fade(y,143,150)]:y>106?[elbow,arm,fade(y,113,124)]:[hand,elbow,fade(y,94,99)]}
const legRig=s=>{const {thigh,shin,foot}=limb(s);return y=>y>83?[thigh,hips,fade(y,88,102)]:y>24?[shin,thigh,fade(y,50,61)]:[foot,shin,fade(y,8.8,16)]}
let section='Portrait'
function add(g,m,b){
  const {position:p,uv,normal:n}=g.attributes,N=p.count
  const ids=new Uint16Array(4*N),w=new Float32Array(4*N)
  if(!paint.has(m))g.deleteAttribute('uv')
  if(m.vertexColors&&!g.attributes.color)g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(N*3).fill(1),3))
  if(!m.vertexColors)g.deleteAttribute('color')
  for(let i=0;i<N;i++){
    const idx=i*4
    if(paint.has(m))uv.setY(i,1-uv.getY(i))
    if(n.getX(i)**2+n.getY(i)**2+n.getZ(i)**2<1e-8)n.setXYZ(i,0,1,0)
    if(m===skin&&p.getY(i)>139&&abs(p.getX(i))>5.51){
      // Match the deltoid and collarbone shading across the moving shoulder seam.
      const x=p.getX(i),y=p.getY(i),u=fade(y,139,145)*fade(abs(x),5.51,11.22)
      p.setY(i,y+u*.87)
      const dir=normal(Math.sign(x)*(abs(x)-12.73)*.61,(y-143.96)*.64,p.getZ(i)+.29)
      const v=V().fromBufferAttribute(n,i).lerp(dir,u).normalize()
      n.setXYZ(i,v.x,v.y,v.z)
    }
    if(!b)continue
    const q=b.isBone?b:b(p.getY(i),p.getX(i),p.getZ(i))
    if(q.isBone){ids[idx]=q.i;w[idx]=1}
    else {
      const [a,c,t,d,k=0]=q
      ids[idx]=a.i;ids[idx+1]=c.i;w[idx]=(1-t)*(1-k);w[idx+1]=t
      if(d){ids[idx+2]=d.i;w[idx+2]=k*(1-t)}
      for(let j=idx;j<idx+3;j++)if(!w[j])ids[j]=0
    }
  }
  if(b){
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4))
  }
  g.scale(.01,.01,.01)
  const name=section+' · '+m.name
  if(!groups.has(name))groups.set(name,{m,skin:!!b,parts:[]})
  groups.get(name).parts.push(g)
  return g
}
function line(path,r,m,b,n=6,k=path.length*2,loop=false){return add(tube(path.map(p=>p.slice(0,3)),r,n,k,loop),m,b)}
function trim(f,r,m,b,k=56){line(ring(k,f),r,m,b,6,k,true)}
function bead(p,r,m,b,d=r,h=r,n=10){return add(ellipsoid(...p,r,h,d,n),m,b)}
function jewel(p,r,h,b,m=gem,yaw=0){
  for(const [f,mat] of [[1.22,gold],[1,m]]){
    const g=stone.clone().scale(f*r/.78,f*h/1.209,f*r*1.09).translate(0,0,f===1?r*.31:0)
    add(g.rotateY(yaw).translate(...p),mat,b)
  }
}
function shade(g,f){
  const p=g.attributes.position,c=[]
  for(let i=0;i<p.count;i++){
    const v=f(p.getX(i),p.getY(i),p.getZ(i),i)
    if(typeof v==='number')c.push(v,v,v)
    else c.push(...v)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g
}
const sqUV=(p,x,y,w=1254,h=w)=>[...p.slice(0,3),x/w,1-y/h]
const amethyst=material('Velvet ribbon',0x62265d,.64,.047)
// Fold the painted eye into the lid on the portrait's own vertical grid lines.
// Keep the shape in the exported mesh so the same blink works outside the viewer.
function eyelids(g){
  const {position:p,uv,normal:n}=g.attributes,blink=p.clone()
  blink.name='Blink'
  const border=[[101,657,659],[137,609,654],[174,577,659],[215,555,663],[260,547,667],
    [306,545,663],[338,544,658],[375,550,646],[401,558,614],[434,560,578],[456,559,566]]
  const stride=127
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i)
    if(z<2)continue
    const q=V().fromBufferAttribute(n,i)
    q.lerp(normal(p.getX(i)*.079,(p.getY(i)-161.8)*.033,1),.62*fade(z,2.4,5.1)).normalize()
    n.setXYZ(i,q.x,q.y,q.z)
    const dx=abs(1254*uv.getX(i)-627),py=(1-uv.getY(i))*1254
    if(dx<101||dx>456||py<496||py>671)continue
    const [top,low]=sample(border,dx)
    const k=clamp((py-492)/(top-492))*clamp((low-py)/(low-top))
    const to=py+(low-top)*.986*k*fade(dx,113,166)*fade(dx,438,363)
    if(to<=py)continue
    let j=i
    const row=j=>1254*(1-uv.getY(j))
    while(j>=stride&&row(j-stride)<to)j-=stride
    const f=clamp((to-row(j))/(row(j-stride)-row(j)))
    const v=V().fromBufferAttribute(p,j).lerp(V().fromBufferAttribute(p,j-stride),f)
    blink.setXYZ(i,v.x,v.y,v.z)
  }
  g.morphAttributes.position=[blink]
}
// Adapt the portrait UVs to Fujino's lid inclination, face width, fine smile and fringe.
function portrait(){
  const [mask,ears]=face
  for(const g of [mask,ears,lashes]){
    const {position:p,uv}=g.attributes
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),dx=abs(uv.getX(i)*1254-627)
      p.setXYZ(i,x*(g===ears?1.052:1.043+.022*fade(y,159,156)),y-.32*fade(y,159,155),z-.233*exp(-sq(x/.53)-sq((y-160)/.76)))
      if(g!==mask)continue
      let py=1254*(1-uv.getY(i))
      py+=(dx-230)*.052*fade(abs(py-614),225,130)
      py-=(py-614)*.135*fade(dx,71,158)*fade(abs(py-614),174,78)
      py-=21*exp(-sq((py-1014)/68))+22*exp(-sq((py-836)/73)-sq(dx/61))
      let u=uv.getX(i)
      const temple=fade(y,159,161)*fade(y,169,166)
      u+=Math.sign(x)*fade(z,5,2.3)*temple*.043
      if(z<1.9&&y<169){
        const mask=fade(z,1.9,.18)
        u=lerp(u,.5+.334*Math.sign(x),mask*temple)
        py=lerp(py,806,fade(z,1.75,-.35))
        if(z<-.35)u=lerp(.502,u,fade(z,-2,-.35))
      }
      uv.setXY(i,u,1-py/1254)
    }
    g.computeVertexNormals()
    if(g===lashes){
      const off=g.attributes.blinkOffset
      const blink=p.clone();blink.name='Blink'
      for(let i=0;i<p.count;i++)blink.setXYZ(i,p.getX(i)+off.getX(i),p.getY(i)+off.getY(i),p.getZ(i)+off.getZ(i))
      g.morphAttributes.position=[blink]
      g.deleteAttribute('blinkOffset')
      add(g,material('Eyelashes',0x220e19,.68),head)
    }else{
      const skinMap=material(g===mask?'Amber eyes':'Ears',0xfffcfa,.79,0,'face',{vertexColors:true})
      shade(g,(x,y,z)=>{
        const shadow=.25*fade(y,164,169)+.26*fade(5-z+(156-y)*.57,0,3)*fade(y,161,156)+.074*fade(abs(x),4.8,7)
        return [1-shadow*.78,1-shadow,1-shadow*.83]
      })
      if(g===mask)eyelids(g)
      add(g,skinMap,head)
    }
  }
}
function spectacles(){
  section='Spectacles'
  const rim=(s,t,f=1)=>{
    const q=sn(cos(t),.91),x=3.62+2.985*f*q
    const y=161.93+f*1.555*sn(sin(t),.95)+.184*q*f
    return [s*x,y,8.23-.036*x*x+.11*(y-162)]
  }
  for(const s of two){
    trim(t=>rim(s,t),.091,red,head,88)
    add(grid(64,9,(u,v)=>{const p=rim(s,tau*u,v);p[2]+=.085*(1-v*v);return p},true),glass,head)
    line([[s*6.52,162.25,6.65],[s*7.05,162.65,6.25],[s*7.38,162.77,3.8],[s*7.61,162.91,-.32],[s*7.33,161.76,-1.85]],.109,red,head,8,32)
    const hinge=[s*6.84,162.35,6.66]
    jewel(hinge,.256,.394,head,light,.46*s)
    for(const i of [-1,1])bead([hinge[0]+.285*i,hinge[1]+i*s*.074,hinge[2]-.132*s*i],.121,gold,head)
    line([[s*.67,161.87,8.18],[s*.74,161.81,7.81],[s*.81,161.73,7.31]],.059,rose,head)
    bead([s*.81,161.73,7.24],.108,gold,head,.16,.206)
  }
  line([[-.677,161.81,8.22],[-.52,162.05,8.42],[0,162.15,8.49],[.52,162.05,8.42],[.677,161.81,8.22]],.127,red,head,10,24)
  section='Pendulum'
  for(const s of two){
    const {ribbon}=limb(s),x=s*6.84,z=1.32
    line([[x,160.87,.03],[x,159.45,1.04],[x,156.34,z],[x,153.74,z]],.052,gold,ribbon)
    jewel([x,159.63,1.08],.22,.34,head)
    for(const y of [158.88,158.39,157.97,155.66,155.22])bead([x,y,z],.139,gold,ribbon)
    jewel([x,156.88,z],.506,.81,ribbon)
    for(const a of two)line([[x,158.16,z],[x+.37*a,157.32,z],[x+.926*a,156.88,z],[x+.37*a,156.39,z],[x,155.79,z]],.073,light,ribbon)
    const drop=[[152.24,.02],[152.87,.453],[153.47,.431],[154.92,.065]]
    add(rings(drop,8,8,(a,y,w)=>[x+sin(a)*w,y,z+w*cos(a)]),gem,ribbon)
    for(const a of two)line(drop.map(([y,w])=>[x+w*a,y,z]),.039,gold,ribbon,5,12)
  }
}

function assemble(){
  for(const [name,{parts,m,skin}] of groups){
    const g=join(parts)
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    for(const a of g.morphAttributes.position||[])for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)*.01,a.getY(i)*.01,a.getZ(i)*.01)
    const mesh=skin?new T.SkinnedMesh(g,m):new T.Mesh(g,m)
    mesh.name=name.replaceAll(' · ','_').replaceAll(' ','_')
    if(skin){scene.add(mesh);mesh.bind(skeleton,new T.Matrix4())}
    else sword.add(mesh)
  }
}
const sword=new T.Group()
sword.name='Lionheart'
export function build({writeMetal=true}={}){
  portrait();spectacles();coiffure();wisteria();body();choker();arms();sleeveLeft();vambrace();legs();dress();obi()
  greatsword()
  if(writeMetal)saveSculta()
  assemble()
  scene.updateMatrixWorld(true)
  return {scene,paint,bones,baseline:triangles,animations:motion()}
}

// A continuous cross section follows each lock. Keep the broad face stable around bends.
function lock(path,axis,joint,depth=.38,twist=0,value=1,N=34){
  const spine=new T.CatmullRomCurve3(path.map(p=>V(...p)),false,'catmullrom',.45)
  const widths=path.map((p,i)=>[i/(path.length-1),p[3]])
  const W=max(...path.map(p=>p[3])),small=W<.26
  const start=.043+rand()*.78,len=.68+rand()*.29
  let prev
  const frames=series(N,t=>{
    const n=spine.getTangent(t)
    let across=V(...axis).projectOnPlane(n)
    if(across.lengthSq()<.08&&prev)across=prev.clone().projectOnPlane(n)
    if(prev&&across.dot(prev)<0)across.negate()
    prev=across.normalize().clone()
    across.applyAxisAngle(n,twist*t)
    return {p:spine.getPoint(t),w:max(.009,sample(widths,t)[0]),across,up:V().crossVectors(n,across)}
  })
  add(grid(small?5:W<1?8:13,N,(u,v)=>{
    const {p,w,across,up}=frames[Math.round(v*N)],f=sin(tau*u),r=cos(tau*u)
    const q=p.clone().addScaledVector(across,w*f).addScaledVector(up,w*depth*r)
    const tone=value*(1-.28*pow(abs(f),4))*(.72+.28*fade(v,0,.25))*(1+.49*exp(-sq((v-.29)/.049)))
    return [q.x,q.y,q.z,start+f*min(.134,W*.054),.957-len*v,min(1,tone),min(1,tone*.99),min(1,tone)]
  },true,true),hairMat,joint)
}
function coiffure(){
  section='Crown'
  // The occipital arc rises from the nape to the tie. Hair clears the front rim of each ear.
  const rows=[[155.2,3.36,2.32,-1.6],[156.6,4.6,4.92,-2.64],[158.7,6.73,7.62,-3.25],
    [161,7.69,9.53,-3.18],[164,8.31,10.88,-3.1],[167.7,8.62,11.17,-2.81],
    [170.52,8.24,10.92,-2.53],[173.04,7.12,9.47,-2.04],[175.37,5.07,7.17,-1.81],
    [176.69,3.29,4.64,-1.79],[177.38,1.46,2.17,-1.66],[177.52,.12,.16,-1.59]]
  const cap=(a,t,r=0)=>{
    const c=cos(a),h=155.24+8.06*fade(c,-.91,.15)+5.44*fade(c,.17,.94)+.22*sin(a*2)
    const y=lerp(h,177.52,t)
    const [w,d,z]=sample(rows,y)
    const start=fade(t,0,.144)*.135+.865
    return [(w+r)*sin(a)*start,y,z+(d+r)*c*start]
  }
  add(grid(106,46,(u,v)=>{
    const a=tau*(u-.5),ao=.67+.26*v
    return [...cap(a,v),u,v,ao,ao,ao]
  },true),hairMat,head)
  const underside=[[154.6,1.99,.91,-3.57],[155.54,3.38,2.89,-4.27],[157.48,4.63,4.28,-5.45],
    [159.35,5.73,5.16,-6.14],[162.75,6.97,6.17,-6.37],[166.51,6.74,5.88,-6.18],[170.15,3.92,3.84,-6.91]]
  add(rings(underside,54,30,(a,y,w,d,z,x,v)=>[w*sin(a),y,z+d*cos(a),.5+.48*sin(a),v,.69,.65,.7]),hairMat,head)
  for(const s of two){
    for(let j=0;j<17;j++){
      const k=(j+.35)/17
      const curve=series(15,t=>{
        const a=s*lerp(.43+2.69*k,PI,.82*t*t+.12*t)
        const h=lerp(.007+.127*(1-k),.932-.124*k,t)
        const [x,y,z]=cap(a,h,.073+.25*sin(t*PI))
        const end=fade(t,.78,1)
        return [lerp(x,s*1.72,end),lerp(y,175.04-1.49*k,end),lerp(z,-10.39,end),
          .065+(1.53+.32*cos(j*1.21))*pow(sin(t*PI),.53)]
      })
      lock(curve,[s,.36,-.42],head,.23,.18,.99+.17*rand(),33)
    }
    const temples=[
      [[s*3.4,174.4,5.76,1.61],[s*6.79,171.6,5.61,1.72],[s*8.01,168.4,3.41,1.41],[s*8.69,166.6,.04,1.38],[s*8.72,167.16,-4.24,1.22],[s*7.14,169.61,-8.45,1.19],[s*3.4,173.83,-10.31,.43]],
      [[s*5.94,171.5,4.14,.77],[s*7.52,167.07,3.61,.87],[s*7.98,164.78,1.42,.63],[s*8.72,164.02,-1.96,.88],[s*8.49,164.63,-5.38,1.04],[s*6.56,168.17,-9.75,1.13],[s*3.04,173.25,-10.39,.39]],
      [[s*5.43,172.9,4.7,.53],[s*8.17,168.09,4.21,.52],[s*8.53,165.56,1.41,.4],[s*8.94,164.84,-1.69,.48],[s*8.28,166.05,-5.77,.32],[s*6.23,169.04,-9.62,.069]]
    ]
    for(const p of temples)lock(p,[s*.47,1,0],head,.48,.21,1,34)
  }
  // Sweep the short hair above the forehead into the same tie as the ear and nape strands.
  for(const s of two){
    for(let k=0;k<4;k++){
      const u=k/3
      lock([[s*(2.69+3.91*u),170.94-2.42*u,6.09-.37*u,.72],
        [s*(2.42+4.61*u),174.59-3.2*u,5.69-1.16*u,1.34],
        [s*(1.37+6.46*u),176.64-5.28*u,2.17-.91*u,1.58],
        [s*(.94+7.11*u),177.06-6.26*u,-2.34,1.51],
        [s*(.88+5.54*u),176.33-5.19*u,-7.08,.89],
        [s*(.32+2.08*u),174.14-1.5*u,-10.72,.15]],[1,.57*s,0],head,.4,-.24*s,.98,29)
    }
    for(let i=0;i<4;i++){
      const x=(i+1)/4
      lock([[s*2.87*x,154.82+.21*i,-4.23,.085],[s*4.58*x,156.8,-7.48+1.61*x,.67],
        [s*6.74*x,159.9,-12.03+4.37*x,1.23],[s*7.69*x,163.53,-14.18+4.71*x,1.23],
        [s*6.81*x,168.71,-14.28+2.78*x,1.18],[s*2*x,174.16,-10.68,.48]],[1,.11,-.47*s],head,.49,.11,1,31)
    }
  }
  // Side part, sweeping fringe and fine silhouettes.
  section='Fringe'
  const bangs=[
    [[2.95,170.43,6,.58],[2.14,174.51,6.8,2.24],[-.64,174.07,7.46,2.37],[-2.13,170.98,8.86,1.99],[-2.81,167.28,9.44,1.44],[-4.28,164.57,8.63,.79],[-5.95,163.48,7.14,.03]],
    [[2.65,171.4,6.84,.98],[1.13,174.28,7.9,1.52],[.09,172.27,9.16,1.57],[-.33,168.74,9.76,1.27],[-1.14,165.45,9.57,.78],[-2.4,163.54,9.14,.019]],
    [[2.33,170.89,6.46,.44],[2.05,172.64,8.1,.96],[1.31,171.39,9.28,.89],[1.09,168.39,9.76,.62],[.68,165.64,9.38,.39],[-.49,163.07,8.85,.018]],
    [[2.42,170.56,6.41,.83],[3.73,173.83,6.54,2.13],[5.66,172.04,7.42,1.85],[6.46,168.81,7.57,1.38],[7.37,165.07,6.82,.88],[8.63,162.47,5.67,.39],[10.68,162.42,4.68,.021]],
    [[2.52,170.73,6.71,.51],[3.16,172.2,7.52,.82],[4.08,170.18,8.17,.97],[5.05,166.3,7.67,.71],[6.01,163.96,6.86,.13],[6.6,163.16,6.61,.025]],
    [[1.2,174.48,5.52,1.1],[-1.7,175.09,6.23,2.24],[-4.16,172.75,7.24,2.25],[-5.69,168.93,7.86,1.57],[-6.55,165.69,7.31,1.08],[-7.58,162.56,5.49,.58],[-9.41,159.62,4.24,.019]],
    [[1.76,173,8.55,.26],[1.93,170.44,9.29,.31],[1.96,167.2,9.22,.21],[1.55,164.38,8.82,.018]],
    [[2.75,171,7.13,.27],[3.59,170,8.71,.29],[3.92,166.95,8.83,.17],[3.6,164.45,8.18,.014]]
  ]
  for(const [i,path] of bangs.entries()){
    lock(path,[1,.11,.15],head,.33,.17,1,40)
    for(let j=0;j<(i<6?3:1);j++){
      const f=(j-1)*.73
      lock(path.map(([x,y,z,w],k)=>[x+f*w+.21*sin(k*1.3+j),y+rand()*.45-.32,z+.31*w+.13+rand()*.11,k===path.length-1?.011:.052+rand()*.068]),[1,0,0],head,.65,.07,1,32)
    }
  }

  for(const s of two){
    const front=y=>[limb(s).sidelock,head,fade(y,146,160)]
    const paths=[
      [[s*5.3,170,6.6,1.03],[s*7.4,165.5,4.52,.83],[s*7.93,159,2.86,.58],[s*8.07,153,3.42,.62],[s*8.64,147.4,5.07,.54],[s*11.43,143.93,7.73,.38],[s*14.11,139.32,10.73,.11],[s*13.26,135.88,12,.016]],
      [[s*6.34,166,4.89,.45],[s*7.022,162.8,3.04,.39],[s*6.61,160.8,3.64,.31],[s*6.25,159.92,4.22,.09],[s*5.84,159.32,4.65,.014]],
      [[s*7.18,167,3,.72],[s*7.97,161,2.33,.41],[s*8.81,155,2.04,.3],[s*10.41,149.44,2.91,.19],[s*10.83,147.47,3.21,.018]],
      [[s*6.66,169.7,-4.15,1],[s*7.81,162.9,-4.29,1.23],[s*7.13,156.33,-3.31,1.16],[s*8.74,149.33,-3.45,1.03],[s*9.38,144,-6.1,.53],[s*7.21,138.1,-8.56,.021]]
    ]
    for(const [i,p] of paths.entries()){
      lock(p,[1,0,.31*s],front,.56,.52,1,37)
      for(let j=0;j<3;j++)lock(p.map(([x,y,z,w],k)=>[x+s*(.26*(j-1)+.63*sin(k*1.69+j)*w),y-.42*rand(),z+(.45+.28*j)*w,k===p.length-1?.01:.11]),[1,0,.08],front,.67,.53,1,31)
    }
  }
  section='High ponytail'
  const tail=(y,x)=>y>152?[nape,head,fade(y,152,174)]:y>133?[hair,nape,fade(y,134,152)]:[ends,hair,fade(y,109,135),limb(x<0?-1:1).curls,fade(abs(x),3,8)]
  lock([[0,169.51,-8.71,3.43],[0,172.23,-11.34,3.16],[0,173.54,-13.14,3.59],
    [0,174.03,-15.73,4.21],[0,171.41,-17.9,4.73],[0,165.39,-18.72,3.92]],
    [1,0,0],tail,1.03,0,.8,38)
  // Sections are normal to the curved centre line, including the bend over the tie.
  const profile=[[0,0,171.01,-8.31,2.43,2.53],[.033,0,173.9,-10.3,2.72,2.65],
    [.068,.06,176.75,-12.94,4.58,3.49],[.10,.1,177.85,-15.48,5.78,3.74],
    [.144,.13,176.18,-18.93,6.51,4.52],[.19,.26,172.26,-20.39,6.27,5.41],
    [.253,.51,165.84,-20.32,5.76,5.37],[.343,.6,157.96,-18.87,4.94,4.91],
    [.475,-1.56,143.52,-18.52,5.79,5.06],[.618,-2.95,128.36,-20.13,6.61,5.71],
    [.787,1.59,113.26,-21.26,5.79,4.97],[.906,-1.31,102.31,-23.11,4.28,3.81],[1,-3.92,94.47,-22.34,2.92,2.53]]
  for(let j=0;j<39;j++){
    const a=j*2.39996,edge=j>=13,float=j>=32,r=(edge?1:.48)*(.82+rand()*.2)+(float?.33:0),variance=rand(),len=.799+.201*rand()
    const path=series(40,u=>{
      const t=u*(.415+.585*u)*len,[X,Y,Z,W,D]=sample(profile,t)
      const [,y0,z0]=sample(profile,t-.007),[,y1,z1]=sample(profile,t+.007)
      const q=a+3.45*t+.79*sin(t*12+variance)+4.31*t*t
      const fall=fade(t,.16,.53),ripple=sin(17*t+a)
      const f=lerp(.76,1,fade(t,.033,.083))
      const x=X+(W*cos(q)+ripple*1.55*fall)*r*f
      const n=D*sin(q)*r*f/Math.hypot(z1-z0,y1-y0)
      const y=Y-n*(z1-z0)
      const z=Z+n*(y1-y0)+sin(t*15+a)*fall*3.62
      const w=(float?.26:edge?1.17+variance*.73:2+variance*.5)*(.62+.52*fade(t,.041,.198))*fade(t/len,1,.71)+.014
      return [x,y,z,w]
    })
    lock(path,[1,.11,.39*sin(a)],tail,edge?.55:.89,1.59*sin(a),edge?1.09:.79,78)
    if(edge)for(let k=0;k<2;k++){
      const q=path.map(([x,y,z,w],i)=>[x+(k?-.66:.58)*w+.38*sin(i*.51+a),y-.37*k,z+.51*cos(i*.52+k)+.51*w,i===40?.011:.068+rand()*.081])
      lock(q,[1,0,0],tail,.63,.31,1.11,65)
    }
  }
  // Loose locks trace the two outside curves and separate from the main fall below the tie.
  for(const s of two){
    const flyaway=[
      [[s*2.1,176.13,-12.58,.26],[s*4.23,180.61,-15.36,.31],[s*6.61,175.18,-20.72,.42],
        [s*7.83,166.76,-20.28,.37],[s*5.21,158.19,-19.12,.28],[s*7.82,149.27,-23.61,.38],
        [s*10.23,143.81,-19.57,.36],[s*8.83,137.57,-15.91,.25],[s*4.21,134.42,-16.77,.014]],
      [[s*1.87,174.52,-12.48,.27],[s*5.24,178.24,-15.22,.69],[s*6.64,171.53,-16.18,.92],
        [s*7.51,163.74,-14.13,.88],[s*8.2,155.54,-10.93,.67],[s*6.57,148.72,-10.02,.82],
        [s*6.12,142.51,-12.25,.49],[s*7.81,137.42,-16.83,.19],[s*8.66,130.3,-19.14,.018]],
      [[s*2.32,177.46,-15.27,.23],[s*4.46,176.32,-21.53,.36],[s*6.74,168.81,-22.4,.44],
        [s*7.12,161.32,-25.51,.4],[s*3.49,153.73,-25.11,.52],[s*5.79,147.27,-26.33,.48],
        [s*8.41,140.18,-24.47,.38],[s*6.22,132.04,-22.32,.27],[s*3.21,129.83,-23.8,.023]]
    ]
    for(const path of flyaway){
      lock(path,[.7,0,.69*s],tail,.58,.68*s,1.21,59)
      lock(path.map(([x,y,z,w],k)=>[x+.58*s+.56*sin(k*1.92),y+.49*sin(k+.9),z-.74*cos(k),w*.19]),[1,0,0],tail,.63,.24,1.09,55)
    }
  }
  section='Hair comb'
  const comb=(x,y,r=0)=>{
    const z=-27.16+.586*max(y-174,0)+.046*x*x+.14*x-1.17*exp(-sq((x+3.3)/1.81))+2.56*fade(abs(x),5,7.21)
    return [x,y,z-r]
  }
  const arch=(t,v,r=0)=>{
    const x=6.74*t,y=172.52-3.86*sq(t)+v*(1.31+.31*cos(t*PI*6)+.89*exp(-sq(t/.25)))
    return comb(x,y,r)
  }
  add(grid(65,6,(u,v)=>arch(2*u-1,v)),ink,tail)
  for(const v of [0,1])line(series(59,u=>arch(2*u-1,v,.09)),.144,gold,tail,7,67)
  for(const s of two){
    const bend=[[0,177.51],[1.04,175.82],[2.23,174.65],[1.91,173.82],[1.18,174.22],[1.56,175.06],[3.81,173.4],[4.94,171.29],[6.51,170.68]]
    line(bend.map(([x,y])=>comb(s*x,y,.14)),.157,gold,tail,7,42)
    line([[0,172.31],[.91,172.96],[1.53,174.19],[.36,176.18],[0,176.96]].map(([x,y])=>comb(s*x,y,.32)),.093,light,tail,7,27)
    for(const t of [.4,.61,.85])jewel(arch(s*t,.5,.14),.3,.43,tail,light,PI-.51*s)
    line([comb(s*6.44,169.52),[s*4.73,169.36,-22.71],[s*3.68,169.11,-20.4]],.126,gold,tail)
  }
  jewel(comb(0,174.29,.28),.963,1.41,tail,gem,PI)
}

// Cupped petals and gold leaves. Local X points across the leaf and Y down its midrib.
function leaf(p,ang,L,W,m,b,tilt=0,rz=0){
  const z=sin(tilt),c=cos(tilt),q=cos(ang),s=sin(ang)
  const g=grid(4,6,(u,v)=>{
    const k=2*u-1,vv=sin(v*PI),floral=m===petal
    const x=W*k*pow(max(0,vv),floral?.47:.79)*(.67+.6*v)
    const y=L*v*c,zp=v*L*z+W*(.42*vv*(1-k*k)+.29*k*k+.19*sin(v*5.7+k))
    const X=q*x+s*y,Z=zp
    const f=.53+.46*v-.14*abs(k)
    return [p[0]+X*cos(rz)+Z*sin(rz),p[1]+s*x-q*y,p[2]-X*sin(rz)+Z*cos(rz),u,v,.23+.58*f,.098+.39*f,.45+.48*f]
  })
  add(g,m,b)
}
function blossom(p,size,b,seed=0,angle=0){
  const x=p[0],y=p[1],z=p[2]
  for(let i=0;i<5;i++)leaf(p,seed+tau*i/5,size*(.81+.24*rand()),size*.47,petal,b,.23+.38*rand(),angle)
  bead([x+sin(angle)*size*.32,y,z+cos(angle)*size*.32],.21*size,light,b,.18*size,.226*size,7)
}
function wisteria(){
  section='Kanzashi'
  const band=(a,v)=>{
    const u=1.28*(2*v-1),r=3.33+.21*sin(v*PI)
    return [sin(a)*r,173.76+.772*u+.636*r*cos(a),-10.46-.636*u+.772*r*cos(a)]
  }
  add(grid(48,8,(u,v)=>band(tau*u,v),true),ink,head)
  for(const v of [0,1])trim(a=>band(a,v),.187,gold,head)
  const origin=[-8.56,171.56,-3.32]
  for(let j=0;j<5;j++){
    const a=-1.72-.21*j
    leaf(origin,a,4.12+.47*j,.644,gold,head,.013*j,-.7)
    line([origin,[-8.76+1.84*sin(a),171.56-2.4*cos(a),-3.1+1.54*sin(a)],[-8.76+3.11*sin(a),171.56-4.1*cos(a),-3.1+2.62*sin(a)]],.045,light,head,5,10)
  }
  trim(a=>[-8.22+1.45*sin(a),175.46+1.47*cos(a)+.17*sin(4*a),-3.84+.64*sin(a)],.165,gold,head,40)
  for(const s of two)jewel([-8.22+s*1.56,175.49,-3.74+s*.64],.31,.47,head,light)
  const branch=[[-3.42,175.86,.24],[-6.2,174.6,-1.33],[-9.43,171.8,-3.56],[-10.56,169.31,-4.26]]
  line(branch,.18,gold,head)
  for(let j=0;j<10;j++){
    const u=j/9,p=[-4.06-6.47*u+(j%2?-.58:.58),175.81-5.42*u,.73+.49*sin(j)-5.19*u]
    blossom(p,1.28+.41*rand(),head,j*1.41,-.69)
  }
  for(let j=0;j<3;j++){
    const stem=series(16,u=>[-9.57-1.07*j-1.09*sin(u*4.61+j*.53)-1.08*j*u,170.63-[11.42,16.47,13.17][j]*u,-3.62-j*2.12+sin(j+u*5.22)*.86-1.46*sin(PI*u)])
    line(stem,.081,gold,flowers,6,24)
    for(let i=0;i<13;i++){
      const [x,y,z]=stem[i],s=i%2?-1:1,t=i/13
      const p=[x+s*(.5+.24*t),y-.31,z+.78*s+.36*sin(j+i)],size=(1.68-.95*t)*(.91+.115*sin(i*3.74+j))
      line([[x,y,z],p],.041,gold,flowers,5,4)
      if(i<6&&(i+j)%3!==1)blossom(p,size,flowers,3*i,-.94+.35*s)
      else leaf(p,.4*s,size*1.33,size*.61,petal,flowers,.32,-.96)
    }
    for(const i of [13,15,16]){
      const [x,y,z]=stem[i]
      bead([x,y,z],.127,light,flowers)
      const p=[x+(i===16?0:i===15?.41:-.54),y-.44,z+.16]
      line([[x,y,z],p],.043,gold,flowers,5,4)
      leaf(p,.06,1.22,.39,petal,flowers,.16)
      leaf(p,-.03,1.21,.34,petal,flowers,-.16,-1.22)
    }
  }
}

// Section heights, half widths, sternum and back planes, anterior fullness.
// Widths and the open neckline follow V01, projection and shoulder slope follow V02.
const bodyRows=[
 [96,14.67,9.42,-11.31,0],[104,13.68,9.65,-10.84,0],[111,11.44,8.5,-9.54,0],
 [117,9.44,7.63,-8.14,0],[120.94,8.86,7.55,-7.61,0],[124.35,9.73,7.99,-7.99,0],
 [126.65,11.19,9.44,-8.14,.95],[128.24,13.24,11.73,-8.39,2.48],[130.47,14.14,12.93,-8.5,3.59],
 [133.42,14.39,13.69,-8.51,4.65],[136.27,13.81,13.72,-8.46,5.08],[139.35,12.83,12.02,-8.12,4.51],
 [142.18,12.38,9.55,-7.31,2.7],[144.41,13.6,6.64,-6.56,.62],[146.27,14.61,5.13,-5.84,0],
 [147.15,13.31,4.34,-5.11,0],[147.68,11.08,3.87,-4.74,0],[148.53,6.77,3.42,-4.37,0],
 [149.54,4.13,3.1,-4.08,0],[151.96,3.57,3,-3.83,0],[155,3.49,3.2,-3.8,0],[158.32,3.93,3.59,-4.31,0],[161.54,4.33,3.46,-4.1,0]]
function form(a,y,h=0,wrap=0){
  const [w,f,b,full]=sample(bodyRows,y),s=sin(a),c=cos(a),q=abs(s),x=(w+h)*s
  const peak=exp(-sq((q-.561)/.431)),seam=exp(-sq(q/.083))
  let z=(f+b)/2+((f-b)/2+h)*(c>0?pow(c,.725):c)
  z+=fade(c,0,.63)*(full*(peak-(.29-.27*wrap)*seam)+.173*exp(-sq((y-145.92-.101*abs(x))/.415)))
  return [x,y,z]
}
function body(){
  section='Neckline'
  const chest=rings(bodyRows,120,122,(a,y)=>form(a,y,-.61*fade(y,117,111)))
  shade(chest,(x,y,z)=>{
    const underChin=.34*fade(y,150,156)
    const cleavage=fade(z,5,11)*exp(-sq(x/(.43+.028*sq(y-135)))-sq((y-135)/5.3))
    const clavicle=exp(-sq((y-145.45-.13*abs(x))/.49))*fade(abs(x),1,5)*fade(abs(x),10,7)
    const light=.06*exp(-sq((abs(x)-6.91)/3.11)-sq((y-138.63)/2.8))*fade(z,10,14)
    const round=fade(z,8,15)*(.059*exp(-sq((y-142+.032*sq(abs(x)-6))/1.84))+.082*exp(-sq((y-132.37-.5*abs(x))/1.64)))
    const t=.044+round+underChin+.176*cleavage+.145*clavicle+.08*fade(y,138,129)+.071*fade(abs(x),9,15)-light
    return [clamp(1-.59*t),clamp(1-1.49*t),clamp(1-1.24*t)]
  })
  add(chest,skin,y=>y>151.7?[neck,head,fade(y,151.7,159)]:torso(y))
  // Lay both continuous crossed silk panels down over the same section stack.
  function bodice(a,v,d=0){
    const q=abs(sin(a)),c=cos(a)
    const lo=126.26-.82*sin(PI*q)+.69*pow(q,5)
    const hi=130.38+9.16*pow(q,1.16)
    const y=lerp(lo,hi,v)
    const lift=.71+.63*sin(PI*v)+.174*cos(v*PI*4+sin(a)*3)*sin(PI*v)
    const p=form(a,y,lift+d,1-.93*fade(v,.82,1))
    const R=lerp(390,418,v)+50*sin(v*PI)
    const upper=392-243*q-33*q**6
    return sqUV(p,627+R*sin(a),lerp(523+24*sin(PI*q),upper,v))
  }
  const angle=1.512
  add(grid(118,57,(u,v)=>bodice((u*2-1)*angle,v)),silk,torso)
  for(const v of [.01,.997]){
    line(series(98,t=>bodice((t*2-1)*angle,v,.036)),v>.9?.118:.098,ivory,torso,6,120)
  }
  for(const s of two){
    const end=(u,v)=>{
      const a=s*lerp(angle,2.16,u),p=bodice(s*angle,v)
      const y=lerp(p[1],lerp(126.7,128.09,v),u)
      return sqUV(form(a,y,.72-.197*u),lerp(p[3]*1254,627+s*292,u),lerp(1254*(1-p[4]),506-85*v,u))
    }
    add(grid(18,23,end),silk,torso)
    line(series(20,t=>end(t,1)),.093,ivory,torso)
  }
  // Scalloped dark lace, individually picked loops and a fine satin return.
  const laceMat=material('Damson lace',0xffeeed,.7,0,'c01-bodice')
  const lace=(a,v)=>{
    const q=abs(sin(a)),[,y,,u,VV]=bodice(a,1)
    const top=.96+.37*cos(a*48)+.12*cos(96*a)
    return sqUV(form(a,y+v*top,.57-.26*v,.09),1254*u,1254*(1-VV)-13-v*(34+6*cos(48*a)))
  }
  add(grid(226,7,(u,v)=>lace((u*2-1)*1.43,v)),laceMat,torso)
  for(const v of [.48,.97])line(series(226,t=>lace((t*2-1)*1.43,v)),.058,ink,torso,5,228)
  for(let i=-10;i<=10;i++)bead(lace(i*PI/24,.57).slice(0,3),.09,rose,torso,.084,.121,7)
  section='Waist'
  const corsetRows=[[109,12.59,10.1,351],[114,11.12,9.54,339],[118.68,9.58,8.74,303],[121.21,9.58,8.45,295],[125,10.83,8.88,334],[126.86,12.58,9.02,376],[129.54,14.09,9.21,393]]
  const stays=(a,v,r=0)=>{
    const q=abs(sin(a)),c=cos(a)
    const y=lerp(108.85+2.19*q,127.77-.8*q+1.62*fade(c,0,-.8)*cos(a*4),v)
    const [w,d,ww]=sample(corsetRows,y)
    const p=[sin(a)*(w+r),y,c*(d+r)-.14+1.85*fade(y,124,128)*fade(c,.15,1)]
    return sqUV(p,627+sin(a)*min(ww,sample([[560,399],[630,367],[700,322],[780,292],[850,299],[970,378],[1000,374]],lerp(1141-142*q,560+16*q,v))[0]),lerp(1141-142*q,560+16*q,v))
  }
  add(grid(96,40,(u,v)=>stays((u-.5)*tau,v),true),corset,torso)
  for(const v of [0,.94,1])trim(a=>stays(a,v,.032),.135,gold,torso,88)
  for(const s of two){
    for(const k of [0,.421,.861,1.37]){
      if(!k&&s<0)continue
      const rib=t=>stays(s*(k+sin(k*5)*.056*sin(t*PI)),t,.077)
      line(series(23,rib),k?.084:.15,gold,torso,6,25)
      if(k)jewel(rib(k>.7?.64:.51).slice(0,3),.23,.54,torso,light,s*k)
    }
    const point=(i,d)=>stays(PI+d*(.304+.048*cos(i*PI/6)),.4+i*.088,.17).slice(0,3)
    for(let i=0;i<7;i++){
      bead(point(i,s),.205,gold,torso,.189,.204,8)
      if(i<6)line([point(i,s),stays(PI,.444+i*.088,.26+s*.087).slice(0,3),point(i+1,-s)],.092,light,torso,5,12)
    }
  }
  jewel([0,124.87,9.46],.68,1.19,torso,light)
}

function choker(){
  section='Choker'
  const velvet=material('Figured velvet',0xfff9ff,.56,.087,'a03-collar')
  const band=(a,v)=>{
    const s=sin(a),q=abs(s),fr=fade(cos(a),-.2,.72)
    const top=153.11-3.27*fr*exp(-q*4.6)
    const hem=149.08-fr*(.39+3.27*pow(q,.77))
    const y=lerp(hem,top,v)
    const r=4.22+(.81+4.2*pow(q,1.24)*fr)*pow(1-v,2.08)
    const p=[r*s,y,(r+.14)*cos(a)-.32+.35*(1-v)]
    const ty=lerp(661+223*q,309+239*exp(-q*3.04),v)
    return sqUV(p,627+s*lerp(332,341,v),ty)
  }
  add(grid(96,18,(u,v)=>band((u-.5)*tau,v),true),velvet,torso)
  for(const v of [0,.954,1])trim(a=>band(a,v),v===0?.123:.097,gold,torso,96)
  jewel([0,149.16,5.14],.57,.86,torso,light)
  for(const s of two){
    line([[0,149.13,5.32],[s*1.08,149.53,5.16],[s*1.83,150.73,4.54],[s*1.66,151.52,4.31],[s*1.26,151.23,4.47]],.087,gold,torso,5,19)
    line([[0,149.03,5.47],[s*1.11,149.11,5.42],[s*2.22,148.22,5.29],[s*2.97,148.06,5.19],[s*2.61,148.61,5.11]],.112,gold,torso,6,19)
  }
  line([[0,149.31,5.17],[0,148.29,5.28],[0,146.99,6.18]],.113,light,torso)
  jewel([0,146.46,6.59],.87,1.24,torso)
}

// The two arm chains have the same pivots. Only the right hand wears the articulated gauntlet.
const jacquard=material('Woven wisteria',0xfaf0ff,.64,.038,'brocade',{vertexColors:true})
const armX=y=>y>118.9?14.15+(145.2-y)*7.1/26.3:21.25+(118.9-y)*6.95/22.4
const armZ=y=>y>118.9?(y-145.2)*2.1/26.3:-2.1+(118.9-y)*5/22.4
const wrist=s=>[28.2*s,96.5,2.9]
function arms(){
  const armRows=[[96.7,1.765,1.94],[98.45,2.04,2.26],[101,2.46,2.71],[111,3.37,3.46],[118.9,3.18,3.23],
    [128,3.69,3.9],[138,3.96,4.27],[143,4.1,4.44],[145.62,3.79,3.99],[146.93,2.93,3.45],[147.32,1.82,2.15],[147.66,.14,.15]]
  for(const s of two){
    const {hand}=limb(s),right=s<0
    section=right?'Sword arm':'Left arm'
    const [wx,wy,wz]=wrist(s)
    const palm=[[86.77,.49,1.74,2.94,.26],[87.68,1.07,3.11,2.94,.21],[88.92,1.27,3.23,2.85,.14],[90.5,1.45,3.19,2.84,0],[93.67,1.58,2.59,2.33,0],[95.46,1.82,2.21,1.88,-.04],[97.35,2.04,2.27,1.46,-.39]]
    // Join the bare palm and forearm in the same surface across the moving wrist.
    const outline=armRows.map(([y,w,d])=>[y,w,d,s*(armX(y)-.98*fade(y,145.24,147.62)),armZ(y)])
    if(!right)outline.unshift(...palm.slice(0,5).map(([y,w,d,z,x])=>[y+wy-95.3,w,d,wx+x,z+wz-1.81]))
    const arm=grid(44,right?81:105,(u,v)=>{
      const y=lerp(outline[0][0],outline.at(-1)[0],.5-.5*cos(PI*v))
      const [w,d,x,z]=sample(outline,y)
      return [x+w*sin(tau*u),y,z+d*cos(tau*u)]
    },true)
    shade(arm,(x,y,z)=>{
      const q=.09*fade(y,146,138)*fade(y,90,118)+.21*fade(abs(x),14.4,11.8)+.092*fade(z,1,-3)+.09*fade(y,91,88)
      return [1-q*.55,1-q*1.46,1-q*1.21]
    })
    add(arm,skin,armRig(s))
    const palmAt=(a,y,d=0)=>{
      const [w,h,z,x]=sample(palm,y)
      return [wx+s*x+(w+d)*sin(a),y+wy-95.3,z+wz-1.81+(h+d)*cos(a)]
    }
    if(right)add(grid(32,22,(u,v)=>palmAt(tau*u,86.77+10.58*v),true),ink,hand)
    const fingersAt=closed=>{
      const g=fingers(s,19.51*s,closed).translate(wx-19.51*s,wy-95.3,wz-1.81)
      if(!right){
        const p=g.attributes.position
        for(let i=0;i<4*25*19;i++){
          const j=Math.floor(i/(25*19)),f=fade(p.getY(i),89,82)
          p.setX(i,p.getX(i)+f*(.27*j-.33))
          p.setZ(i,p.getZ(i)+f*(j-1.21)*.22)
        }
        g.computeVertexNormals()
        return g
      }
      const p=g.attributes.position
      const pieces=[g]
      // Sample the same surface for each knuckle in both hand poses.
      for(let j=0;j<4;j++){
        for(const row of [23,14,7]){
          const contact=Array.from({length:18},(_,k)=>V().fromBufferAttribute(p,(j*25+row)*19+k))
          const ring=contact.map(q=>q.toArray())
          pieces.push(tube(ring,.092,5,19,true))
          const q=contact[14]
          const enamel=new T.OctahedronGeometry().scale(.183,.45,.383)
          if(closed)enamel.rotateZ((24-row)*.126)
          pieces.push(enamel.translate(q.x,q.y,q.z))
        }
      }
      return pieces
    }
    if(right){
      const metal=material('Phalanges',0x513551,.31,.5,null,{vertexColors:true})
      const [open,...plates]=fingersAt(false),[closed,...bent]=fingersAt(true)
      for(const [g,h,m] of [[open,closed,metal],[join(plates),join(bent),material('Knuckles',0xffcc76,.28,.54)]]){
        for(const key of ['position','normal']){
          h.attributes[key].name='Grip'
          g.morphAttributes[key]=[h.attributes[key]]
        }
        add(g,m,hand)
      }
      const dorsal=(a,t)=>{
        const y=87.85+8.04*t+.59*cos(a*4)*(1-t)
        return sqUV(palmAt(a,y,.227),376+41*cos(a),1041-101*t)
      }
      add(armour('handguard',(u,v)=>dorsal(-u*PI,v),26,15,plate,.108),plate,hand)
      line(series(33,t=>dorsal(-PI*t,0)),.125,gold,hand)
      for(const a of [-.49,-2.66])line(series(15,t=>dorsal(a,t)),.103,gold,hand,5,16)
    }else add(fingersAt(false),material('Nails',0xffd7ce,.58,0,null,{vertexColors:true}),hand)
  }
}
function sleeveLeft(){
  section='Hanging sleeve'
  const rig=armRig(1),upper=limb(1).arm
  const cuff=(a,t)=>{
    const y=132.01+4.51*t-.78*sin(a),w=4.14+t*.53+.145*sin(PI*t)
    return sqUV([armX(y)+w*sin(a),y,armZ(y)+(w+.28)*cos(a)],812+49*sin(a),200-t*46)
  }
  add(grid(48,8,(u,v)=>cuff(tau*u,v),true),sleeve,upper)
  for(const v of [.05,.16,.97])trim(a=>cuff(a,v),v===.16?.075:.173,gold,upper)
  jewel(cuff(.32,.26).slice(0,3),.64,1.15,upper,light,.32)
  const cloth=(a,t,d=0)=>{
    const s=sin(a),c=cos(a),back=(1-c)/2
    const drop=30.08+30.52*pow(back,1.73)+4.13*s*sin(back*PI)
    const y=132.31-.72*s-drop*t
    const k=fade(t,.43,1)*back
    const w=4.17+3.13*t**1.59+(.27+.22*t)*cos(9*a+.64*t)+.21*sin(13*a)+d
    const x=armX(max(y,98.71))+w*s+5.7*k+.63*t
    const z=armZ(max(y,100.17))+c*(w+1.32*t+1)-7.06*k
    const u=811+38*t+(40+66*t)*s
    return sqUV([x,y,z],u,211+(390+52*s*s)*t)
  }
  const drape=y=>y>108?rig(y):[kimono,limb(1).elbow,fade(y,83,108)]
  add(grid(84,54,(u,v)=>cloth((u-.5)*tau,1-v),true),sleeve,drape)
  const embroideredBack=(u,v)=>{
    const a=PI+(u-.5)*3.28,[x,y,z]=cloth(a,1-v,.081)
    return sqUV([x,y,z],137+470*u,31+1181*(1-v))
  }
  add(grid(42,34,embroideredBack),jacquard,drape)
  const inner=grid(84,46,(u,v)=>{
    const a=tau*(u-.5),p=cloth(a,1-v,-.16)
    const q=.63+.18*cos(8*a)+.17*cos(v*5)
    return [...p,q,q,q]
  },true,true)
  add(inner,lining,drape)
  for(const t of [.988,1])trim(a=>cloth(a,t,.042),.108,light,drape,107)
  add(grid(112,2,(u,v)=>cloth(u*tau,1,.03-.21*v),true),gold,drape)
}

// Metal relief of the lion from A07. Sculpt both directions of the guard and the
// outward facing shoulder mount from one set of landmarks, at different scales.
const lionGold=material('Lion relief',0xfff4df,.39,.27,'a07-greatsword')
const bladePrint=material('Knight engraving',0xfffbff,.33,.36,'a07-greatsword')
function lion(origin,yaw,scale,b){
  const q=new T.Quaternion().setFromEuler(new T.Euler(-.046,yaw,0,'YXZ'))
  const orient=new T.Matrix4().compose(V(...origin),q,V(scale,scale,scale))
  const place=(g,m)=>add(g.applyMatrix4(orient),m,b)
  const sections=[[-8.93,.18],[-7.15,2.07],[-6.69,3.91],[-5.89,5.76],[-4.7,6.46],[-2.93,7.44],[-1.24,8.16],[1.2,7.68],[3.28,7.27],[5.11,7.85],[6.51,6.51],[7.3,3.42],[8.1,2.68],[8.64,.11]]
  function relief(x,y){
    const X=abs(x),g=(a,h,w,d)=>exp(-sq((X-a)/w)-sq((y-h)/d))
    return 1.8+1.05*g(0,.1,5.81,6.9)+1.62*g(0,.4,1.61,2.36)+.72*g(0,3.92,3.86,2.63)
      +1.36*g(1.26,-1.37,1.47,1.55)+1.58*g(0,-.82,2.56,1.08)-1.09*g(2.33,1.85,.99,.61)
      +1.48*g(2.12,2.43+.27*X,2.17,.58)+1.09*g(3.49,.04,1.19,1.46)
      -1.57*g(.1,-3.6,1.67,1.37)+1.38*g(0,-5.31,1.41,.81)+.49*g(4.35,-2.76,1.5,2.54)
  }
  place(grid(84,62,(u,v)=>{
    const a=tau*(u-.5),y=lerp(-8.93,8.64,v),w=sample(sections,y)[0],x=w*sin(a),c=cos(a)
    const z=c>0?relief(x,y)*pow(c,.53)*fade(abs(y),9,6.9):1.05*c
    return sqUV([x,y,z],512+9.96*x,455-9.97*y,1024,1536)
  },true),lionGold)
  function carved(coords,r,mat){
    const p=coords.map(([x,y,z])=>V(x,y,z)),c=new T.CatmullRomCurve3(p),f=c.computeFrenetFrames(22,false)
    place(grid(7,22,(u,t)=>{
      const i=Math.round(t*22),a=u*tau,w=r*(.05+.95*pow(sin(t*PI),.63))
      return c.getPointAt(t).addScaledVector(f.normals[i],w*sin(a)).addScaledVector(f.binormals[i],w*cos(a)*.73).toArray()
    },true),mat)
  }
  const curls=[
    [[.71,4.19,3.04],[1.67,6.29,2.78],[3.9,7.49,1.92],[6.53,7.58,.91],[8.11,8.19,.08]],
    [[3.83,3.38,2.43],[5.82,4.78,2.29],[7.49,4.99,1.54],[8.97,6.38,.61]],
    [[4.28,1.01,2.37],[5.89,2.01,2.51],[7.57,1.66,1.42],[9.86,.2,.58]],
    [[4.49,.66,2.92],[6.13,-.89,2.46],[6.71,-3.4,1.71],[7.88,-5.07,.58],[9.06,-5.21,.12]],
    [[3.66,-.24,2.83],[4.9,-1.88,2.91],[4.78,-4.06,2.61],[4.53,-6.13,1.92],[5.98,-7.24,.48]],
    [[2.81,-1.27,3.19],[3.48,-3.32,2.91],[2.61,-5.81,2.48],[2.26,-7.64,1.42],[3.07,-8.67,.59]],
    [[1.49,-5.08,2.64],[1.4,-6.8,2.38],[.84,-8.04,1.21],[.13,-9.64,.52]]
  ]
  for(const s of two){
    for(const [j,p] of curls.entries()){
      carved(p.map(([x,y,z])=>[s*x,y,z]),j<4?.74:.57,gold)
      carved(p.map(([x,y,z])=>[s*(x+.09),y-.12,z+.55]),.095,light)
    }
    place(ellipsoid(0,0,0,.48,.134,.15,10).rotateZ(s*.41).translate(s*2.41,1.85,2.99),amber)
    place(new T.ConeGeometry(.201,1.19,9).rotateX(PI).translate(s*1.07,-3.14,3.6),ivory)
    carved([[s*.57,2.12,4.11],[s*1.77,2.73,4.33],[s*3.09,3.27,3.84],[s*4.13,3.39,2.67]],.213,light)
  }
  carved([[0,6.13,2.93],[0,7.75,2.21],[-.34,8.72,1.35],[0,9.63,.36]],.42,gold)
}

function vambrace(){
  section='Lion armour'
  const {arm,elbow}=limb(-1)
  const armature=armRig(-1)
  const hose=[[95.22,2.41],[101,2.83],[110,3.72],[115.9,3.89],[118.9,3.88],[124,4.03],[136.2,4.67],[140,4.57]]
  add(rings(hose,44,52,(a,y,r)=>{
    const fold=.196*cos(y*2.84+1.58*sin(a))*fade(y,111,116)*fade(y,126,122)
    return sqUV([-armX(y)+(r+fold)*sin(a),y,armZ(y)+(r+.16+fold)*cos(a)],405+34*sin(a),539+16*cos(.92*y))
  }),plate,armature)
  // Overlapping lames stop on opposite sides of the elbow. The soft gusset bends between them.
  function stack(lo,hi,r,d,u0,u1,y0,y1,r0,r1,b,point=0){
    const layer=(a,t,delta=0)=>{
      const c=cos(a),s=sin(a),f=cos(a+.41),v=lerp(lo,hi,t)
      const y=v+(1-t)*(.76*cos(2*a+1.64)-point*pow(max(0,f),7))+t*.38*sin(a)
      const w=lerp(r,d,t)+.21*cos(tau*t)+.21*(1-cos(a+.47))+delta
      const x=-armX(y)+s*w,z=armZ(y)+(w+.33)*c
      return sqUV([x,y,z],lerp(u0,u1,t)+lerp(r0,r1,t)*sin(a+.51),lerp(y0,y1,t))
    }
    add(armour('lame_'+Math.round(lo),(u,t)=>layer(tau*(u-.5)*.995,t),44,15,plate,.14),plate,b)
    for(const t of [0,1])trim(a=>layer(a,t),t?.114:.183,gold,b,54)
    add(grid(44,2,(u,t)=>layer(tau*u,0,-.78*t),true),ink,b)
    for(const s of two){
      line(series(15,t=>layer(-.49+s*(.26+.69*t),t,.03)),.087,gold,b,5,18)
    }
    jewel(layer(-.47,.09,.086).slice(0,3),.42,.62,b,light,-.47)
  }
  stack(95.06,100.63,2.94,2.74,390,396,909,866,33,33,elbow)
  stack(99.17,111.04,2.71,4.84,389,397,840,696,34,51,elbow,1.08)
  stack(109.92,116.53,5.19,4.47,395,401,691,591,57,61,elbow,2.28)
  stack(122.81,129.85,4.43,4.17,427,431,494,448,47,53,arm,.72)
  stack(126.77,135.77,5.08,4.47,431,429,425,377,65,66,arm,.8)
  stack(132.04,142.74,6.26,5.54,415,421,351,300,76,74,arm,1.44)
  const shellRows=[[134.1,6.19,6.53],[135.16,6.25,6.67],[138,6.36,7.01],[142.25,6.94,7.74],[145.16,6.57,7.32],[147.82,5.44,6.32],[149.36,3.86,4.6],[150.62,1.35,1.68],[150.79,.16,.24]]
  const pauldron=(a,v)=>{
    const y=lerp(134.29,150.79,v),[r,d]=sample(shellRows,y)
    const wave=.47*cos(a*4)-1.34*cos(2*a)
    return sqUV([-17.44+1.29*v+r*sin(a),y+wave*(1-v)+.73*v,-1.34+d*cos(a)],423+55*sin(a-.35),355-60*v)
  }
  add(armour('pauldron',(u,v)=>pauldron(tau*(u-.5)*.995,v),64,27,plate,.16),plate,arm)
  for(const v of [0,.076,.54])trim(a=>pauldron(a,v),v===0?.241:.144,gold,arm,72)
  const yaw=-1.276
  const shield=(a,t)=>{
    const x=7.19*t*sin(a),y=8.97*t*cos(a),z=7.61-3.04*t*t+.31*cos(7*a)*t**3
    return sqUV([-17.03+x*cos(yaw)+z*sin(yaw),142.22+y,-1.51-x*sin(yaw)+z*cos(yaw)],414+x*8,331-y*3)
  }
  add(armour('lionMount',(u,v)=>shield(u*tau*.99,.136+.965*v),72,19,plate,.154),plate,arm)
  for(const r of [.994,.942])trim(a=>shield(a,r),r>.97?.233:.077,light,arm,77)
  for(let i=0;i<12;i++)bead(shield(i*tau/12,.907).slice(0,3),.18,gold,arm)
  const ornament=(x,y,depth=.1)=>{
    const p=shield(Math.atan2(x,y),Math.hypot(x,y))
    return [p[0]+sin(yaw)*depth,p[1],p[2]+cos(yaw)*depth]
  }
  for(const s of two){
    const scroll=[[.01,.98],[.163,.84],[.313,.793],[.412,.87],[.569,.786],[.484,.694],[.411,.74]]
    line(scroll.map(([x,y])=>ornament(s*x,y,.111)),.116,gold,arm,7,32)
    line([[.26,.901],[.446,.72],[.689,.695],[.84,.46],[.9,.129]].map(([x,y])=>ornament(s*x,y,.077)),.089,light,arm,6,32)
  }
  jewel(ornament(0,.917,.106),.474,.741,arm,gem,yaw)
  lion([-17.03+6.22*sin(yaw),142.03,-1.51+6.22*cos(yaw)],yaw,.747,arm)
}

function legs(){
  const hosiery=material('Silk stockings',0xffffff,.48,.06,null,{vertexColors:true})
  const rows=[[10,3.12,3.46,10.1,-1],[19,3.29,3.97,10.12,-1.62],[30,4.14,5.07,10.02,-1.9],
    [39,4.95,5.81,9.88,-1.32],[47.2,4.53,5.24,9.43,.31],[53.81,4.26,4.68,9.27,1.33],[56.79,4.59,5.04,9.1,1.52],
    [62,5.14,5.9,8.74,1.07],[72,6.15,7.19,8.53,.45],[78.9,6.94,7.81,8.29,.03],[87,7.73,8.59,8.05,-.08],
    [92,7.86,8.94,7.97,-.42],[99,7.78,8.86,7.54,-.97],[102,6.28,7.21,7.33,-.93]]
  for(const s of two){
    section='Hosiery'
    const rig=legRig(s)
    const tubeAt=(a,y,d=0)=>{
      const [w,r,x,z]=sample(rows,y)
      return [s*x+(w+d)*sin(a),y,z+(r+d)*cos(a)]
    }
    const band=(a,t,d=.19)=>tubeAt(a,79.12+3.08*t+.31*cos(2*a),d)
    const thigh=grid(52,35,(u,v)=>tubeAt(tau*u,lerp(77,101,v)))
    add(shade(thigh,(x,y,z)=>{const t=.24*fade(y,83,90)+.09*fade(abs(x),3.4,0);return [1-t*.71,1-t,1-t]}),skin,rig)
    const sock=grid(56,79,(u,v)=>{
      const a=tau*u,y=lerp(25,79.89,v),[x,h,z]=tubeAt(a,y,.056)
      const q=fade(y,24,80),C=cos(a),f=abs(C),toe=fade(y,41,29)
      const shine=.126*pow(f,12)+.14*exp(-sq((y-56.41)/2.89))*max(0,C)+.096*pow(max(0,cos(a+.44)),57)
      const k=(.47+.72*q+.4*shine)*(.29+.71*pow(f,.56))*(1-.36*toe-.29*fade(y,73,79))+.007*cos(2.17*y)
      return [x,h,z,u,v,.216*k+.17*shine,.082*k+.094*shine,.116*k+.13*shine]
    },true)
    add(sock,hosiery,rig)
    add(grid(52,8,(u,v)=>band(tau*u,v-.5),true),ink,rig)
    for(const t of [-.47,.47])trim(a=>band(a,t,.23),.062,jet,rig,53)
    const ax=.076*s
    add(grid(6,23,(u,v)=>tubeAt(ax+(u-.5)*.124,80+v*15,.134)),ink,rig)
    const front=(x,y,z=0)=>{const p=tubeAt(ax+x/7.52,79.54+y,.37+z);return p}
    const pos=front(0,0,.11)
    jewel(pos,1.03,1.79,rig,ink)
    for(const d of two){
      const arc=[[0,3.1],[.75,1.84],[1.64,.51],[3.06,0],[1.48,-.37],[.74,-1.42],[0,-2.51]]
      line(arc.map(([x,y])=>front(d*x,y,.06)),.15,gold,rig,7,24)
      line([[0,1.9],[1.37,1.16],[1.57,.38],[1.23,-.81],[0,-1.96]].map(([x,y])=>front(d*x,y,.18)),.113,light,rig,6,16)
      jewel(front(1.62*d,0,.2),.39,.65,rig,light)
    }
    jewel(front(0,-2.47,.14),.39,.94,rig,light)
    add(new T.ConeGeometry(.26,2.9,8).rotateX(PI).translate(...front(0,-3.62,.34)),gold,rig)
    const {foot}=limb(s)
    section='Heeled boots'
    const bx=s*10.1
    const shaftRows=[[9.41,3.56,4.23,-.35,694,89],[12.67,3.76,4.72,-.53,623,91],[15,3.53,4.59,-.86,579,84],
      [18.21,3.68,4.44,-1.41,498,77],[23.5,4.11,4.95,-1.72,365,73],[27,4.34,5.41,-1.81,289,71],[31,4.83,5.62,-1.76,211,84],[34,5.29,5.91,-1.66,172,92]]
    function shaft(a,v,h=0){
      const top=32.24-4.29*max(cos(a),0)**3+.69*sq(sin(a))
      const y=lerp(9.78,top,v)
      const [w,d,z,py,k]=sample(shaftRows,y)
      return sqUV([bx+(w+h)*sin(a),y,z+(d+h)*cos(a)],271+k*sin(a),py)
    }
    add(armour(side(s)+'Greave',(u,v)=>shaft(tau*(u-.5)*.995,v),52,32,boot,.137),boot,rig)
    add(grid(52,4,(u,v)=>shaft(tau*u,1-.024*v,-.7*v),true),ink,rig)
    for(const t of [1,.738,.287])trim(a=>shaft(a,t,.036),.164,gold,rig,59)
    for(const dir of two){
      line(series(26,t=>shaft(dir*(.11+.97*t),.928-.32*t,.048)),.113,gold,rig,6,27)
      line(series(26,t=>shaft(dir*(.12+1.09*t),.432-.22*t,.048)),.102,gold,rig,6,27)
    }
    for(const t of [.739,.264])jewel(shaft(0,t,.091).slice(0,3),.735,1.28,rig,light)
    // A swept instep, sculpted heel cup, dark welt, metallic toe cap and separate stiletto.
    const lastRows=[[-5.79,.11,.12,11.28],[-4.4,2.69,3.19,11.31],[-1.47,3.69,4.21,11.67],[2.4,3.86,4.56,9.73],
      [5.97,3.82,3.92,6.19],[8.8,3.96,2.95,3.61],[11.23,3.91,2.36,2.75],[14.58,2.93,1.78,2.29],[17.71,1.3,.947,1.68],[19.24,.092,.21,1.06]]
    function last(a,z,r=0){
      const [w,d,y]=sample(lastRows,z)
      return sqUV([bx+(w+r)*sin(a),y+(d+r)*cos(a),z],271+min(87,26*w)*sin(a),lerp(654,1053,clamp((z+3)/22)))
    }
    add(grid(46,56,(u,v)=>last(u*tau,-5.79+25.03*v),true,true),boot,foot)
    const sole=(a,z,t)=>{
      const p=last(a,z,.031)
      p[1]=max(0,p[1]-t*.446*fade(z,18.6,12.44)*fade(z,7.32,11.34))
      return p
    }
    add(grid(19,48,(u,v)=>sole(PI*(.605+.79*u),-5.79+25.03*v,1)),jet,foot)
    for(const d of two){
      line(series(43,t=>sole(PI*(1+.394*d),-5.6+t*24.74,0)),.126,gold,foot,6,51)
      line(series(27,t=>last(d*(1-t)*1.59,10.3+3.18*t,.088)),.144,gold,foot,6,31)
      line(series(23,t=>last(d*.78*(1-t),13.2+5.96*t,.05)),.083,gold,foot,5,24)
      jewel(last(d*1.21,11.53,.136).slice(0,3),.37,.68,foot,light,d*1.21)
    }
    const heel=[[0,.51,.61,-3.21],[.49,.59,.71,-3.21],[1.51,.512,.61,-3.18],[5.47,.74,.91,-3.19],[7.16,1.23,1.51,-3.05],[8.45,2.44,2.58,-2.64],[9.04,2.76,2.65,-2.56]]
    const pin=(a,y,r=0)=>{const [w,d,z]=sample(heel,y);return [bx+sin(a)*(w+r),y,z+cos(a)*(d+r)]}
    add(cast(side(s)+'Heel',loft(series(19,t=>[t*9.04,ring(24,a=>{const [x,,z]=pin(a,t*9.04);return [x,z]})])),steel),steel,foot)
    for(const a of [0,PI,.5*PI,1.5*PI])line(series(16,t=>pin(a,.51+t*7.61)),.069,gold,foot,5,17)
    trim(a=>pin(a,.62),.084,gold,foot,23)
    add(new T.CylinderGeometry(.64,.58,.51,20).translate(bx,.255,-3.22),jet,foot)
  }
}

// An outer train, a distinct inner pleated skirt and turned ruffles share the moving hip seam.
function dress(){
  section='Pleated skirt'
  const front=byName['front pleat']
  const short=(a,t,r=0)=>{
    const fold=cos(22*a+.57*sin(4*a)+t*.45)
    const q=1-pow(1-t,1.59)
    const pleat=(.16+1.08*q)*(fold-.31*cos(44*a+.9*t))
    const w=12.34+8.8*q+pleat+r,d=9.53+5.42*q+pleat+r
    return sqUV([w*sin(a),112.2-t*(22.75+.28*cos(6*a)+.44*fold),(d+.32)*cos(a)-.17],546+51*sin(8*a+.6*t),119+295*t,1024,1536)
  }
  const skirtRig=(y,x,z)=>[hips,front,.83*fade(109-y,0,18)*fade(z,1,9)]
  add(grid(187,26,(u,v)=>short(u*tau,1-v),true),skirt,skirtRig)
  add(grid(187,5,(u,v)=>short(u*tau,1-v*.1,-v*.82),true,true),plum,skirtRig)
  trim(a=>short(a,.958,.05),.066,light,skirtRig,214)
  trim(a=>short(a,1),.078,ink,skirtRig,214)
  add(rings([[90.44,17.07,11.58],[95.2,16.42,11.53],[105,14.61,10.89],[110,12.61,10.01]],48,14),plum,hips)
  add(ellipsoid(0,94.51,-.71,15.98,5.64,10.55,38),plum,hips)
  // The center back hangs higher than the two long points at the sides.
  const clothRig=(y,x,z)=>{
    const {tail,tip}=limb(x<0?-1:1)
    const center=fade(z,-7,-22)*fade(abs(x),23,8)
    return y>93?[tail,hips,fade(y,93,111),train,center]:[tip,tail,fade(y,54,89),train,center]
  }
  section='Train'
  // At the sword side the white ruffle falls behind the calf in V02.
  const cutaway=t=>(.612+.157*sin(PI*t))*fade(t,.026,.35)
  const sweep=(u,t)=>{
    const open=.98+.072*sin(t*12+.56)+.185*t+cutaway(t)*fade(u,.57,.94)
    const a=PI+(u*2-1)*(PI-open)
    const q=abs(sin(a)),c=cos(a)
    const w=12.93+10.4*(1-exp(-6.8*t))+5.3*t
    const d=10.12+7.81*(1-exp(-5.6*t))+6.79*t
    const wave=(.47+1.04*t+.41*sin(t*PI))*sin(a*18+.44*sin(5*t+3*a))
    const bottom=3.51+19.37*pow(max(0,-c),1.43)+.59*wave+2.07*sin(5*a)
    const p=[sin(a)*(w+wave),lerp(111.4,bottom,t),c*(d+wave)-8.4*t-.96]
    return sqUV(p,483+119*(u*2-1),449+757*t,1024,1536)
  }
  add(grid(152,60,(u,v)=>sweep(u,1-v)),skirt,clothRig)
  for(const u of [0,1])line(series(68,t=>sweep(u,t)),.099,gold,clothRig,5,73)
  line(series(153,u=>sweep(u,1)),.087,light,clothRig,5,172)
  for(const s of two){
    // Ruffles hang from the same waist, with a twist concentrated at each selvage.
    const panel=(u,t,kind)=>{
      const q=1-exp(-6.75*t),wave=t*20.31+.8*sin(9.55*t+s)+.41*s+kind*.38
      const white=kind===1,over=kind===2
      const k=white?u*.239:over?.192+.808*u:u
      const c=fade(t,.01,.24)*(white?.98:.64)
      const phi=wave-4.91*k
      const curl=(.142*cos(phi)+.061*sin(1.68*phi))*c
      const a=lerp(.818+.41*t+(s<0?cutaway(t):0),2.635,k)+curl+.053*sin(t*8.4+k*.62)
      const offset=white?.81:over?1.74:0
      const mid=sin(k*PI)
      const r=(1.19*q+offset)*fade(t,.0,.111)+c*(1.61*sin(phi)+.89*sin(12.8*k+3.71*t))+.46*cos(16*k)
      const w=12.52+11.22*q+5.31*t+r
      const d=9.88+9*q+8.6*t+r
      const x=s*w*sin(a)
      const z=d*cos(a)-9.1*t-1.49*k+.95*(1-k)
      const end=3.79+9.32*k+4.29*mid+(white?-1.12:over?1.11:0)
      const y=lerp(111.93,end,t)+3.56*c*cos(phi)+1.51*sin(7.63*k)*sin(PI*t)
      const shade=clamp(.83+.105*sin(phi)+.08*cos(k*13)+.09*mid,.46,1)
      const tx=white?636+u*292:over?8+u*609:949+u*296
      return [x,y,z,tx/1254,.989-.98*t,shade,shade,shade]
    }
    for(let j=0;j<3;j++){
      const curve=(u,t)=>panel(u,t,j)
      add(grid(j===1?13:43,78,(u,v)=>curve(u,1-v)),jacquard,clothRig)
      for(const u of [0,1])line(series(83,t=>curve(u,t)),j===1?.072:.115,light,clothRig,5,98)
      line(series(35,u=>curve(u,1)),.091,gold,clothRig,5,39)
    }
  }
  function stole(u,t,lower=false,extra=0){
    const q=lower?.44+t*.56:t*.669,wave=q*14.21+.18
    const x=lerp(7.74,13.88,fade(q,0,.223))+(lower?8.89:0)*fade(q,.46,.92)+u*(7.16+3.39*q)+1.11*sin(wave)+.29*sin(3.4*wave)*q
    const y=111.21-103.12*q-u*4.81+1.39*cos(4.2*u+1.84)*q
    const z=12.75+4.37*sin(q*PI)-12.08*q*q+.91*cos(3.6*u+wave)-3.82*u**1.67+extra-(lower?2.28:0)
    const ty=lower?1059+298*t+47*u:326+644*t+39*u
    const tx=lower?758+97*u+39*t:687-55*t+(69+70*t)*u
    return sqUV([x,y,z],tx,ty,1024,1536)
  }
  for(const lower of [true,false]){
    const curve=(u,t)=>stole(u,t,lower)
    add(grid(20,51,(u,v)=>curve(u,1-v)),skirt,clothRig)
    for(const u of [0,1])line(series(51,t=>curve(u,t)),.097,gold,clothRig,5,61)
    for(const t of [.979,1])line(series(23,u=>curve(u,t)),.093,light,clothRig,5,25)
    for(let j=0;j<(lower?7:14);j++){
      const t=lower?.427+j*.076:.32+j*.045
      const u=(lower?.54:.65)+.099*sin(j*2.86)
      blossom(stole(u,t,lower,.19),1.09-.36*t,clothRig,j*1.68,.12)
    }
  }
}

function obi(){
  section='Obi'
  const sash=(a,v,r=0)=>{
    const q=sin(a),c=cos(a),t=fade(c,-.12,.92)
    const y=lerp(108.42+1.72*q*t,117.53+.82*sin(a*2-1.1),v)
    const w=lerp(15.16,10.25,v)+.57*sin(PI*v)+r
    const d=lerp(12.23,9.33,v)+.42*cos(3*PI*v+.84*q)+r
    return sqUV([q*w,y,c*d],394+117*sin(a),317-77*v)
  }
  add(grid(105,19,(u,v)=>sash((u-.5)*tau,v),true),belt,torso)
  for(const v of [0,1])trim(a=>sash(a,v),.114,gold,torso,90)
  for(const s of two){
    const fold=(a,v)=>{
      const t=.46+.42*(v-.5)+.29*sin(a)*s
      const p=sash(a,clamp(t),.61+.31*sin(PI*v))
      return sqUV(p,433+142*sin(a),315-81*v)
    }
    add(grid(63,9,(u,v)=>fold((u-.5)*3.51,v)),belt,torso)
    line(series(72,t=>fold((t-.5)*3.51,1)),.068,light,torso,5,76)
  }
  // Twisted gold cord: two continuous filaments over a darker core.
  function braid(points,r,pitch,joint){
    const c=new T.CatmullRomCurve3(points.map(p=>V(...p))),n=points.length*3,F=c.computeFrenetFrames(n,false)
    line(points,r*.87,rose,joint,7,n)
    for(const side of two){
      const strand=series(n,(t,i)=>{
        const a=t*pitch*tau
        return c.getPointAt(t).addScaledVector(F.normals[i],r*.41*side*cos(a)).addScaledVector(F.binormals[i],r*.41*side*sin(a)).toArray()
      })
      line(strand,r*.66,gold,joint,6,n)
    }
  }
  const knot=([x,y,z])=>[9.19+x,112.96+y,13.36+z-.35*x-.11*y-.032*sq(x)]
  for(let j=0;j<4;j++){
    const a=[2.6,.95,.06,-2.77][j],R=[7.52,4.16,5.66,5.41][j],D=[2.29,1.74,1.89,1.73][j]
    braid(series(25,t=>{
      const x=R*sin(PI*t),y=sin(tau*t)*D
      return knot([x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),.43*cos(PI*j+tau*t)+.32*j])
    }),.44,9,torso)
  }
  for(const d of two)line(series(30,t=>knot([d*(1.51*cos(t*tau)+.45),.84*sin(tau*t),.78+1.02*sin(tau*t+.57*d)])),.465,gold,torso,8,34)
  jewel(knot([0,0,1.87]),.67,.91,torso,light,.44)
  for(const s of two){
    const flap=(u,t)=>{
      const x=s<0?lerp(-2.86,-13.67,t)+u*(7.14+1.46*t):lerp(7.87,15.49,t)+u*5.76
      const y=112.11-(s>0?14.67:11.46)*t+(s>0?2.46:1.18)*u+.74*sin(t*7+u*2)
      const z=11.47+2.28*t+.69*sin(u*tau+t)+(s>0?1.81*t-1.27*u:1.16*sin(t*PI)+t*(1.92-.017*x*x))
      if(s<0)return sqUV([x,y,z],652+237*u,182+318*t)
      return sqUV([x,y,z],707+113*u+83*t,391+53*t)
    }
    add(grid(21,26,flap),s<0?jacquard:belt,torso)
    for(const u of [0,1])line(series(26,t=>flap(u,t)),.079,gold,torso,6,28)
    line(series(29,t=>flap(t,1)),.126,light,torso,6,32)
  }
  section='Tassels'
  const goldThread=material('Spun gold',0xf3ba75,.55,.21)
  for(const s of two){
    const x=s<0?8.79:12.43,y=s<0?85.61:80.4,z=s<0?16.9:16
    const tether=t=>[lerp(9.44,x,t)+s*.46*sin(PI*t),lerp(111.84,y+11.92,t),lerp(13.79,z,fade(t,0,.74))]
    if(s<0)braid(series(19,tether),.254,11,cord)
    else{
      line(series(30,tether),.128,gold,cord)
      for(let i=0;i<14;i++)bead(tether(i/14),i%2?.261:.383,gold,cord)
      const [xx,yy,zz]=tether(.53)
      trim(a=>[xx+sin(a)*(1.32+.36*cos(5*a)),yy+cos(a)*(1.32+.36*cos(5*a)),zz],.166,light,cord,43)
      jewel([xx,yy,zz],.61,.86,cord,light)
    }
    for(const [h,r] of [[12.08,.54],[10.97,.94],[9.66,.76],[8.88,.68]])bead([x,y+h,z],r,gold,cord,r,1.12*r,14)
    const tassel=(a,t)=>{
      const r=.72+.94*pow(t,.74)+.088*cos(23*a)
      return [x+r*sin(a)+s*.28*t,y+8.81*(1-t)+.12*sin(a*13)*t,z+r*cos(a)+t*.49]
    }
    add(grid(76,10,(u,v)=>tassel(tau*u,1-v),true),goldThread,cord)
    for(let j=0;j<14;j++)line(series(6,t=>tassel(tau*j/14,t)),.053,light,cord,4,9)
    trim(a=>tassel(a,.011),.15,gold,cord)
    bead([x+s*.28,y+.094,z+.49],1.63,rose,cord,1.61,.17,16)
  }
}

// A07 in design pixels, origin at the right hand's grip. The weapon is an independent
// rigid child of the wrist. Its bevel, blade ridge and the flutes of the pommel are solid.
const gripToTip=129,gripZ=26.5
const px=gripToTip/(1526-216),Y=p=>(216-p)*px
function greatsword(){
  section='Greatsword'
  const blade=[[507,93,58,1.2],[526,96,58,1.12],[545,89,54,1.21],[566,88,54,1.24],[584,90,56,1.23],
    [602,86,54,1.23],[636,84,52,1.23],[850,76,45,1.11],[1111,65,35,.94],[1278,58,26,.82],[1360,49,21,.74],[1400,41,15,.62],[1464,21,4,.42],[1526,.16,.07,.023]]
  const point=(t,s,edge,z=0)=>{
    const py=lerp(510,1526,t),[width,inside,d]=sample(blade,py),k=abs(s)
    const x=Math.sign(s)*(k<.5?2*k*inside:lerp(inside,width,k*2-1))
    const h=d*(k<.5?1-.59*k:.71-1.36*(k-.5))
    return sqUV([px*x,Y(py),edge*(h+z)],512+x,py,1024,1536)
  }
  const at=` | rot(0,0,90) | move(-44.8,-${gripZ},${gripToTip})`
  const bladeProfile=Array.from({length:76},(_,i)=>{
    const t=1-i/75
    const row=[...[-1,-.5,0,.5,1].map(k=>point(t,k,1)),...[1,.5,0,-.5,-1].map(k=>point(t,k,-1))]
    return [row[0][1],row.map(([x,y,z])=>[x,z])]
  })
  const paintBlade=(x,y)=>[(512+x/px)/1024,1-(216-y/px)/1536]
  add(cast('blade',loft(bladeProfile),bladePrint,paintBlade,{flat:true,at}),bladePrint)
  for(const edge of two){
    for(const s of two)line(series(60,t=>point(t*.934,.5*s,edge,.007)),.057,gold,null,5,70)
    line(series(51,t=>point(t*.72,0,edge,.015)),.095,gold,null,6,57)
    for(const py of [684,812,1123,1349]){
      const p=point((py-510)/1016,0,edge,.09)
      jewel(p.slice(0,3),.385,.95,null,light,edge>0?0:PI)
    }
  }
  const wing=[[0,352],[19,352],[35,377],[54,387],[68,377],[82,376],[90,381],[85,393],[86,404],[92,413],[105,422],[124,423],[141,416],[150,402],[152,394],[169,416],[183,441],[197,468],[170,503],[163,486],[150,474],[134,468],[116,468],[100,473],[88,484],[83,499],[86,513],[98,524],[80,527],[52,535],[0,560]]
  const contour=wing.concat(wing.slice(1,-1).reverse().map(([x,y])=>[-x,y]))
  const face=polygon(contour.map(([x,y])=>[x*px,Y(y)]),3.24)+' | bevel(top_rim,0.167,segs=2) | bevel(bottom_rim,0.167,segs=2) | rot(90,0,0)'
  const guard=cast('quillons',face,gold,paintBlade,{flat:true,at})
  const g=guard.attributes,faces=[],bevel=[]
  for(let i=0;i<g.position.count;i+=3){
    const target=abs(g.normal.getZ(i))>.999?faces:bevel
    target.push(i,i+1,i+2)
  }
  for(const [indices,m] of [[faces,bladePrint],[bevel,gold]]){
    const part=new T.BufferGeometry()
    for(const [k,a] of Object.entries(g))part.setAttribute(k,new T.Float32BufferAttribute(indices.flatMap(i=>Array.from(a.array.subarray(i*a.itemSize,(i+1)*a.itemSize))),a.itemSize))
    add(part,m)
  }
  // The edge of each quillon is seen head-on in the guard stance.
  for(const s of two){
    const rim=[...wing.slice(14,18),[183.5,485.5],wing[18]].map(([x,y])=>[x*px,Y(y)])
    // Inlaid enamel follows the bend through the point, leaving a gold bevel on both sides.
    const outer=(j,z,r)=>[s*(rim[j][0]+r),rim[j][1],z]
    add(grid(4,5,(u,v)=>outer(Math.round(v*5),1.042*(u*2-1)*(.15+.85*sin(PI*v)**.5),.048)),ink)
    for(const d of two){
      const scroll=[.02,.54,.83,1.27,.77,.11]
      const q=j=>outer(j,d*scroll[j],.105)
      for(let j=0;j<5;j++)line([q(j),q(j+1)],.084,light,null,7,2)
      line([outer(1,.27*d,.09),outer(2,.42*d,.09),outer(3,.76*d,.088)],.062,gold,null,6,10)
    }
    jewel(outer(3,0,.135),.794,1.44,null,gem,s*PI/2)
    for(const j of [1,2,4])bead(outer(j,0,.12),j===2?.22:.145,light,null)
  }
  for(const side of two){
    lion([0,Y(455),1.64*side],side>0?0:PI,px*10,null)
    for(const s of two){
      const curve=[[71,459],[111,441],[142,445],[173,463],[183,483]]
      line(curve.map(([x,y])=>[x*s*px,Y(y),side*1.72]),.183,light,null,7,28)
      jewel([s*18.42,Y(467),side*1.72],.63,1.08,null,light,side>0?0:PI)
    }
  }
  const gripR=1.565
  const haft=[[-13.77,2.57],[-11.68,1.97],[-10.72,gripR],[10.43,gripR],[11.68,1.94],[13.26,2.42]]
  add(cast('grip',lathe(haft,36),bladePrint,(x,y)=>[(512+clamp(x*10,-17,17))/1024,1-clamp(216-y/px,110,322)/1536],{at}),bladePrint)
  for(const s of two){
    for(const offset of [0,PI])line(series(186,t=>{
      const a=s*tau*4.12*t+offset
      return [1.603*sin(a),-11.52+22.34*t,1.603*cos(a)]
    }),.068,steel,null,6,189)
    for(const y of [11.12,11.62,12.22])trim(a=>[(1.97+(y-11.12)*.21)*sin(a),s*y,(1.97+(y-11.12)*.21)*cos(a)],.236,gold,null,38)
  }
  const cap=[[11.93,1.9],[13.07,2.43],[14.95,3.21],[16.01,3.04],[18.03,1.74],[19.72,.54],[20.33,.045]]
  add(cast('pommel',lathe(cap,36),gold,(x,y)=>[(512+x*8.35)/1024,1-clamp(216-y/px,17,100)/1536],{at}),bladePrint)
  for(let j=0;j<8;j++)line(cap.map(([y,r])=>[r*sin(j*PI/4),y,r*cos(j*PI/4)]),.18,gold,null,7,20)
  for(const s of two){
    jewel([0,15.35,3.13*s],.71,1.54,null,light,s<0?PI:0)
    jewel([3.13*s,15.35,0],.78,1.64,null,gem,s*PI/2)
  }
}

// Rotate about the grip axis. The blade stays vertical, the forward quillon points at the player.
function motion(){
  const right=limb(-1),left=limb(1),grasp=[],lids=[]
  scene.traverse(m=>{
    if(m.morphTargetDictionary?.Grip!==undefined)grasp.push(m)
    if(m.morphTargetDictionary?.Blink!==undefined)lids.push(m)
  })
  // Keep the ear above the front half of the neck. The occiput stays over the spine.
  neck.position.z+=.005
  head.position.z+=.022
  const forward=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(.8,0,.6),V(.6,0,-.8),V(0,1,0)))
  const towardPlayer=new T.Quaternion().setFromAxisAngle(V(0,1,0),PI/2)
  const grip=V(.0167,-.0652,.0115)
  sword.position.copy(grip)
  sword.quaternion.copy(forward).invert().multiply(towardPlayer)
  right.hand.add(sword)
  const target=V(-.448,gripToTip*.01,gripZ*.01).sub(grip.clone().applyQuaternion(forward))
  const worldQuat=b=>b.getWorldQuaternion(new T.Quaternion())
  function aim(bone,axis,dir){
    const q=new T.Quaternion().setFromUnitVectors(axis.clone().normalize(),dir.normalize())
    bone.quaternion.copy(worldQuat(bone.parent).invert().multiply(q))
  }
  function hold(){
    const {arm,elbow,hand}=right
    const a=arm.getWorldPosition(V()),v=target.clone().sub(a),distance=v.length()
    v.normalize()
    const A=elbow.position.length(),B=hand.position.length()
    const along=(A*A+distance*distance-B*B)/(2*distance)
    const bend=V(-.15,-1,-.44).projectOnPlane(v).setLength(sqrt(A*A-along*along))
    const e=a.clone().addScaledVector(v,along).add(bend)
    aim(arm,elbow.position,e.clone().sub(a))
    aim(elbow,hand.position,target.clone().sub(e))
    hand.quaternion.copy(worldQuat(elbow).invert().multiply(forward))
  }
  function at(armed,t){
    const phase=t*tau/5,wave=sin(phase),sway=sin(phase-.73)
    for(const b of bones)b.quaternion.identity()
    spine.rotation.set(-.006*wave,.008*sway,armed?.016:.002)
    ribs.rotation.set(-.016*wave,armed?-.056:.006*sway,0)
    neck.rotation.set(.007*wave,armed?.034:0,armed?-.033:0)
    head.rotation.set(-.025+.016*wave,.026*sway,armed?.113+.011*wave:.009*wave)
    nape.rotation.set(.019*sway,-.028*sway,armed?-.16-.036*sway:.024*sway)
    hair.rotation.set(-.046*wave,.073*sway,.054*sin(phase-1.1))
    ends.rotation.set(.042*sway,.052*wave,.044*sin(phase-1.61))
    for(const s of two){
      const {sidelock,tail,tip,foot,ribbon,curls}=limb(s)
      sidelock.rotation.set(-.015*wave,.025*sway,s*.026*sway)
      ribbon.rotation.z=(armed?-.095:0)+.024*sway
      foot.rotation.y=.086*s
      tail.rotation.x=.017*sway
      tip.rotation.x=.036*sin(phase-.97)
      curls.rotation.z=s*.096*sin(phase-.67)
    }
    train.rotation.x=.02*wave
    kimono.rotation.set(.027*sway,-.063*wave,.024*sway)
    flowers.rotation.z=(armed?-.11:0)+.037*wave
    cord.rotation.z=.051*sway
    left.arm.rotation.set(-.028,.02,.061+.019*wave)
    left.elbow.rotation.x=-.063+.026*sway
    left.hand.rotation.set(.014,-.127,-.185+.028*wave)
    if(armed)hold()
    else right.hand.rotation.set(-.066,.12,.159)
    sword.scale.setScalar(armed?1:0)
    for(const m of grasp)m.morphTargetInfluences[0]=armed?1:0
    scene.updateMatrixWorld(true)
  }
  function track(armed){
    const times=series(60,t=>5*t),frames=new Map()
    for(const t of times){
      at(armed,t)
      for(const b of bones){
        if(!frames.has(b))frames.set(b,[])
        frames.get(b).push(...b.quaternion.toArray())
      }
    }
    const tracks=[]
    for(const [b,data] of frames){
      if(data.some((n,i)=>abs(n-(i%4===3?1:0))>1e-6)||[right.arm,right.elbow,right.hand,head,ribs,neck].includes(b))
        tracks.push(new T.QuaternionKeyframeTrack(b.uuid+'.quaternion',times,data))
    }
    const k=+armed
    for(const m of grasp)tracks.push(new T.NumberKeyframeTrack(m.uuid+'.morphTargetInfluences',[0,5],[k,k]))
    for(const m of lids)tracks.push(new T.NumberKeyframeTrack(m.uuid+'.morphTargetInfluences',
      [0,3.62,3.67,3.715,3.758,3.819,3.89,3.95,5],[0,0,.32,1,1,.62,.13,0,0]))
    tracks.push(new T.VectorKeyframeTrack(sword.uuid+'.scale',[0,5],Array(6).fill(k)))
    return new T.AnimationClip(armed?'Lion Oath':'Unarmed',5,tracks)
  }
  const clips=[track(true),track(false)]
  at(true,0)
  return clips
}
