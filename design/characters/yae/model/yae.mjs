// Sculpt in cm, right side at -X, view from +Z. glTF nodes are in metres.
import * as T from '../../../../dist/vendor/three.js'
import {V,PI,tau,sin,cos,abs,sqrt,exp,pow,min,max,fade,lerp,clamp,sample,random,grid,rings,tube,join,ellipsoid} from '../../../../dist/geometry.js'
import {eveningBell,cast,loft,polygon,saveSculta} from './sculta.mjs'
import {clips} from './motion.mjs'

const scene=new T.Scene(),bones=[],base=new Map(),groups=new Map(),paint=new Map()
scene.name='Yae'
const both=[-1,1],side=s=>s<0?'right':'left',sq=x=>x*x,rnd=random(16210)
const steps=(n,fn,loop=false)=>Array.from({length:n+(loop?0:1)},(_,i)=>fn(i/n,i))
const circle=(n,fn)=>steps(n,t=>fn(t*tau),true)
const curve=(pts,loop=false)=>new T.CatmullRomCurve3(pts.map(p=>V(...p)),loop)
const region=(a,b,t)=>lerp(a,b,clamp(t))
function finish(name,color,roughness=.6,metalness=0,map=null,tint=false){
  const m=new T.MeshStandardMaterial({name,color,metalness,roughness,side:T.DoubleSide,vertexColors:tint})
  if(map)paint.set(m,map)
  return m
}
const skin=finish('Peach',0xffcfc1,.79,0,null,true),blush=finish('Blush',0xf39e94,.54),
  portrait=finish('Freckles',0xfffdfc,.8,0,'face',true),lash=finish('Lash',0x2f1519),
  honey=finish('Honey',0xf2eeef,.47,.02,'hair',true),glint=finish('SilkLight',0xffc387,.42,.12),
  chestnut=finish('Chestnut',0x773a27,.62),plum=finish('Damask',0xfff7ff,.61,.025,'brocade',true),
  ivory=finish('Ivory',0xffeddb,.55,.025),red=finish('Lining',0xa41f27,.6),ribbon=finish('Satin',0x311c2d,.57),
  laces=finish('Cinnabar',0xcf362b,.51),thread=finish('Thread',0x89202a,.59),
  stays=finish('Stays',0xfffafa,.53,.075,'c01-bodice'),silk=finish('Sateen',0xfffafa,.52,0,'c01-bodice'),
  hose=finish('Smoke',0x88545c,.65,.035,null,true),leather=finish('Leather',0x402534,.36,.135),
  boot=finish('Kid',0xfceffd,.47,.155,'c04-boots'),dark=finish('Ink',0x1d101c,.84),
  gold=finish('Ginkgo',0xffbf6a,.31,.52),copper=finish('Bronze',0xde8953,.31,.56),
  light=finish('Gilt',0xffde96,.27,.45),iron=finish('BlackIron',0x443846,.39,.48),
  silver=finish('Steel',0xc9babc,.32,.64),wood=finish('Walnut',0xf5dece,.66,0,'w01-evening-bell'),
  ruby=finish('Garnet',0xda2437,.18,.25)
ruby.flatShading=true
ruby.emissive.setHex(0x3c0310)

function joint(name,parent,x,y,z=0){
  const b=new T.Bone(),v=V(x,y,z)
  b.name=name;b.i=bones.length;bones.push(b)
  base.set(b,v)
  b.position.copy(v).sub(base.get(parent)||V()).multiplyScalar(.01)
  parent.add(b)
  return b
}
const pelvis=joint('pelvis',scene,0,96),spine=joint('spine',pelvis,0,111),
  ribs=joint('ribs',spine,0,128),neck=joint('neck',ribs,0,144,-.65),head=joint('head',neck,0,152,-.6)
const limbs=both.map(s=>{
  const j=(k,p,x,y,z)=>joint(side(s)+'_'+k,p,x*s,y,z)
  const thigh=j('thigh',pelvis,8.2,93.8,-.6),shin=j('shin',thigh,8.78,53.6,1.45),foot=j('foot',shin,9.8,12,-.82)
  const arm=j('arm',ribs,14.64,141.64,-.5),elbow=j('elbow',arm,20.1,114.8,-1.6),hand=j('hand',elbow,24.6,89.4,1.1)
  const ear=j('drop',head,7.25,155.39,.29),wisp=j('wisp',head,7.3,159,4.59)
  return {s,thigh,shin,foot,arm,elbow,hand,ear,wisp}
})
const limb=s=>limbs[+(s>0)]
const fringe=joint('fringe',head,8.33,165,3.77),braid=joint('braid',ribs,11.6,146,2.5),
  plait=joint('plait',braid,19.1,133,11.7),bow=joint('bow',plait,25,108,13.1),
  tassels=joint('tassels',pelvis,10.1,106,9.8),skirt=joint('skirt',pelvis,0,108,7.5),
  train=joint('train',pelvis,14.2,103,-5.9),trainEnd=joint('train_end',train,24,61,-9.3),
  sleeve=joint('sleeve',limb(1).elbow,20.1,114.8,-1.6),cuff=joint('cuff',sleeve,24.9,95,-4.7)
scene.updateMatrixWorld(true)
const skeleton=new T.Skeleton(bones)
const torso=y=>y<118?[pelvis,spine,fade(y,102,118)]:y<139?[spine,ribs,fade(y,118,131)]:[ribs,neck,fade(y,142,148)]
const legRig=s=>{const {thigh,shin,foot}=limb(s);return y=>y>77?[thigh,pelvis,fade(y,88,100)]:y>30?[shin,thigh,fade(y,49.5,58.1)]:[foot,shin,fade(y,11.1,17.4)]}
const armRig=s=>{const {arm,elbow,hand}=limb(s);return y=>y>128?[arm,ribs,.62*fade(y,139.5,146.4)]:y>100?[elbow,arm,fade(y,111,119)]:[elbow,hand,.34*fade(y,92,88.6)]}

function add(g,m,rig,part='Yae'){
  const {position:p,normal:n,uv}=g.attributes,count=p.count
  if(!paint.has(m))g.deleteAttribute('uv')
  if(!m.vertexColors)g.deleteAttribute('color')
  else if(!g.attributes.color)g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(3*count).fill(1),3))
  if(g.attributes.color)g.attributes.color.array=g.attributes.color.array.map(n=>clamp(n))
  const idx=new Uint16Array(count*4),weight=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    if(paint.has(m))uv.setY(i,1-uv.getY(i))
    if(n.getX(i)**2+n.getY(i)**2+n.getZ(i)**2<1e-8)n.setXYZ(i,0,1,0)
    const skin=rig.isBone?rig:rig(p.getY(i),p.getX(i),p.getZ(i),i)
    if(skin.isBone){idx[4*i]=skin.i;weight[4*i]=1}
    else{
      const [a,b,t]=skin
      if(t<1){idx[4*i]=a.i;weight[4*i]=1-t}
      if(t>0){idx[4*i+1]=b.i;weight[4*i+1]=t}
    }
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
  g.scale(.01,.01,.01)
  const name=part+'_'+m.name
  if(!groups.has(name))groups.set(name,{m,parts:[]})
  groups.get(name).parts.push(g)
  return g
}
function rigid(name,g,m,parent){
  const mesh=new T.Mesh(g.scale(.01,.01,.01),m)
  mesh.name=name
  if(paint.has(m)){
    const {uv}=mesh.geometry.attributes
    for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i))
  }else g.deleteAttribute('uv')
  parent.add(mesh)
  return mesh
}
function line(pts,r,m,b,n=6,k=pts.length*2,loop=false){
  return add(tube(pts.map(p=>p.slice(0,3)),r,n,k,loop),m,b)
}
const trim=(fn,r,m,b,n=48)=>line(circle(n,fn),r,m,b,6,n,true)
const bead=(p,w,m,b,h=w,d=w,n=12)=>add(ellipsoid(...p,w,h,d,n),m,b)
const brocade=(p,u,v,i=0,l=1)=>[...p.slice(0,3),[.005,.507,.758][i]+u*[.488,.236,.234][i],1-v,l,l,l]
const uv=(p,x,y)=>[...p.slice(0,3),x/1254,1-y/1254]
function relief(p,r,h,b,m=gold){
  const g=new T.OctahedronGeometry(1).scale(r,h,.62*r).translate(...p)
  add(g,m,b)
}
function toggle(g,name,fn){
  const p=g.attributes.position,a=p.clone()
  a.name=name
  for(let i=0;i<p.count;i++)a.setXYZ(i,...fn(p.getX(i),p.getY(i),p.getZ(i),i))
  ;(g.morphAttributes.position??=[]).push(a)
}


// V01 gives the cheek width. V02 locates the chin, nasal ridge and occiput.
// The last column is the corresponding row in the face painting.
function sculpt(){
  const sections=[
    [150.65,.17,5.37,5.26,1226],[150.98,1.40,5.78,2.28,1179],
    [151.88,3.13,5.87,-1.22,1106],[153.03,4.46,6.12,-4.04,1004],
    [154.21,5.37,6.47,-6.6,930],[155.12,5.95,6.92,-7.68,874],
    [156.76,6.63,7.29,-8.81,731],[158.39,6.95,7.43,-9.29,611],
    [160.2,7.09,7.74,-9.9,478],[162.4,7.11,7.82,-9.98,315],
    [164.76,6.78,7.43,-9.91,143],[167.32,5.92,6.52,-8.67,81],
    [169.35,4.06,4.12,-6.61,40],[170.42,1.9,1.54,-3.95,20],[170.72,.09,-1.1,-1.4,10]]
  const at=(a,y)=>{
    const [w,f,k,pixel]=sample(sections,y),S=sin(a),C=cos(a),x=w*S,r=abs(x),front=fade(C,.06,.54)
    const hill=(mx,my,sx,sy)=>exp(-sq((r-mx)/sx)-sq((y-my)/sy))
    let z=(k+f)/2+(f-k)/2*(C>0?pow(C,.7):C)
    z+=front*(.87*hill(0,155.85,.59,1.24)+.44*hill(0,155.32,.57,.48)+.25*hill(0,157.75,.8,1.31)
      +.22*hill(3.69,156.72,2.4,1.46)-.47*hill(3.51,158.4,2.85,1.3)+.31*hill(3.5,158.39,1.87,.93)
      +.13*hill(3.41,159.84,2.72,.65)+.19*hill(0,153.24,1.58,.17)+.24*hill(0,152.86,1.26,.2)-.1*hill(0,153.07,1.18,.09))
    const h=y+2.73*fade(z,4.93,-6.6)*fade(y,159,151)
    const dx=x*66.25*(1-.16*fade(y,155,150))
    const py=pixel-.05*(abs(dx)-217)*fade(abs(pixel-610),163,83)
    const shadow=1-.13*fade(y,160,166)-.19*fade(y,155,151)*fade(z,5.1,1)-.06*fade(r,4.4,7.1)
    const t=fade(C,.29,.02)
    return [...uv([x,h,z],lerp(627+dx,627+Math.sign(x)*315,t),lerp(py,804,t)),shadow,shadow,shadow]
  }
  const cols=156,rows=153
  const face=add(grid(cols,rows,(u,v)=>at((u-.5)*tau,lerp(150.65,170.72,v)),true),portrait,head,'Face')
  const {position:p,uv:map,normal:n}=face.attributes
  const aperture=[[100,657,659],[143,615,661],[181,579,661],[221,558,667],[260,551,669],[304,550,666],[345,552,653],[380,561,634],[405,562,595],[435,559,565],[458,553,556]]
  // Compress iris and upper lid along the same meridians. Keep the lash at the closing line.
  toggle(face,'Blink',(x,y,z,i)=>{
    if(z<.028)return [x,y,z]
    const N=V().fromBufferAttribute(n,i).lerp(V(x*7.1,(y-1.58)*4,1).normalize(),.65*fade(z,.024,.048)).normalize()
    n.setXYZ(i,...N.toArray())
    const dx=abs(map.getX(i)*1254-627),pixel=map.getY(i)*1254
    if(dx<100||dx>458||pixel<494||pixel>672)return [x,y,z]
    const [top,low]=sample(aperture,dx)
    const q=clamp((pixel-495)/(top-495))*clamp((low-pixel)/(low-top))
    const goal=pixel+(low-top)*.994*q*fade(dx,108,148)*fade(dx,440,363)
    let j=i
    const step=cols+1
    while(j>=step&&map.getY(j-step)*1254<goal)j-=step
    const a=V().fromBufferAttribute(p,j),b=V().fromBufferAttribute(p,j-step)
    return a.lerp(b,clamp((goal/1254-map.getY(j))/(map.getY(j-step)-map.getY(j)))).toArray()
  })
  toggle(face,'Smile',(x,y,z)=>{
    const t=exp(-sq((y*100-153.1)/.73))*fade(abs(x)*100,.15,1.73)*fade(abs(x)*100,3.4,1.91)*fade(z,.03,.06)
    return [x+x*.2*t,y+.00485*t,z+.001*t]
  })
  // Small sculpted lashes at the temples follow the lid, including at full closure.
  for(const s of both){
    for(let j=0;j<7;j++){
      const x=4.42+.214*j
      const a=Math.asin(x/6.96)*s
      const [X,Y,Z]=at(a,159.18-.038*j)
      const g=add(grid(5,7,(u,t)=>{
        const h=.051*(1-t*.94)
        return [X+s*(.25+.045*j)*t+h*cos(u*tau),Y+.25*t*t+.18*t+h*sin(u*tau),Z+.37*t+.042]
      },true),lash,head,'Lash'+s+'_'+j)
      toggle(g,'Blink',(x,y,z)=>[x,y-.0106+.00088*j,z])
    }
    add(grid(36,28,(u,v)=>{
      const a=tau*u,b=PI*(v-.5),S=sin(a)*cos(b),C=cos(a)*cos(b)
      const x=6.94+S*1.17+.46*sin(b),y=157.14+2.4*sin(b),z=-.21+C*.97+.43*S
      return uv([s*x,y,z],627+s*(528+81*S+22*sin(b)),672-166*sin(b))
    },true,s<0),portrait,head)
    line(steps(17,t=>[s*(6.96+1.03*sin(3.81*t)+.34*t),155.28+3.86*t,.57+.29*sin(PI*t)]),.12,skin,head)
    const e=limb(s).ear,X=8.1*s,Y=153.66
    line([[s*7.17,155.56,.38],[X,155.34,1.82],[X,155.06,2.86]],.125,gold,e)
    bead([X,155.34,1.82],.35,gold,e,.49,.28)
    for(const dir of both){
      line([[X,155.06,2.86],[X+dir*.46,154.34,2.92],[X+dir*1.06,Y,2.92],[X+dir*.45,153,2.92],[X,152.3,2.94]],.077,gold,e)
      relief([X+.35*dir,Y,2.94],.37,.17,e)
      relief([X,Y+.43*dir,2.94],.18,.39,e)
    }
    bead([X,Y,3.01],.21,light,e)
    bead([X,152.12,2.94],.2,gold,e)
    add(rings([[150.08,.06,.06,2.94,X],[150.4,.47,.36,2.94,X],[150.95,.48,.42,2.94,X],[151.62,.24,.21,2.94,X],[151.97,.04,.04,2.94,X]],9,8),ruby,e)
  }
}

// Cross sections normal to each lock, with highlights running along the fiber.
// The back flows into a left nape gathering, then a three-strand cross plait.
function lock(rows,rig=head,depth=.52,normal=null,N=30,vary=1){
  const path=curve(rows.map(p=>p.slice(0,3)))
  const widths=rows.map((p,i)=>[i,p[3]])
  const frames=steps(N,t=>{
    const c=path.getPoint(t),dir=path.getTangent(t)
    const outward=normal?V(...normal):c.clone().sub(V(0,161,-1))
    const w=V().crossVectors(dir,outward).normalize(),h=V().crossVectors(w,dir)
    const taper=fade(t,0,.053)*fade(t,1,.947)
    return {c,w,h,r:max(.004,taper*sample(widths,t*(widths.length-1))[0])}
  })
  const offset=.015+rnd()*.7
  add(grid(12,N,(u,t)=>{
    const {c,w,h,r}=frames[Math.round(t*N)],a=(u-.5)*tau
    const point=c.clone().addScaledVector(w,r*sin(a)).addScaledVector(h,r*depth*cos(a))
    const l=vary*(.7+.3*fade(cos(a),-.61,.98))*(.83+.17*sin(t*PI))
    return [...point.toArray(),offset+u*.265,1-t,l,l,l]
  },true,true),honey,rig,'Hair')
}
function comb(){
  // A closed hair cap under separated surface locks. The nape covers the back of the skull.
  add(grid(88,40,(u,v)=>{
    const a=tau*(u-.5),b=(1-v)*(1.1+1.4*fade(cos(a),.92,-.42))
    const y=161.15+11.27*cos(b),swell=sin(b)*(1+.032*cos(a*15+b))
    const l=.68+.19*sin(b)
    return [8.45*swell*sin(a),y,-1.07+10.53*swell*cos(a),u,v,l,l,l]
  },true),honey,head,'Hair')
  for(let i=0;i<15;i++){
    const a=(i-7)*.286+PI
    const path=steps(8,t=>{
      const b=.135+2.2*t,alpha=a-.079*sin(PI*t),draw=fade(t,.715,1)
      const x=sin(b)*8.61*sin(alpha),z=-1.09+10.58*sin(b)*cos(alpha)
      return [lerp(x,7.9+1.84*sin(a),draw),lerp(161+11.34*cos(b),149+1.98*cos(a),draw),
        lerp(z,-3.1+2.1*cos(a),draw),.47+1.76*sin(PI*(t*.83))**.72]
    })
    lock(path,head,.59,null,38,.83+rnd()*.29)
  }
  for(let j=0;j<4;j++){
    const a=j*.57
    lock([[-5,160.9+a,-6.02,.06],[-7.6,158.16+a,-5.62,.62],[-6.92-.39*a,155+a,-4.94,.82],
      [-5.19-.44*a,153.08+.32*a,-4.42,.52],[-4.7-.81*a,151.22-a,-3.51,.36],
      [-5.21-.61*a,149.92-a,-2.18,.043]],head,.49,[-1,.04,-.31],29,1+j*.097)
  }
  // The airy swept fringe splits just above her left brow.
  const bangs=[
    [[1.63,169.9,4.2,.12],[-1.64,170.75,5.37,1.3],[-5.55,168.53,6.16,2.4],[-8.78,164.01,4.43,1.8],[-9.64,160,1.86,1.13],[-8.36,156,1.14,.02]],
    [[1,169.53,4.97,.21],[-2.6,169.32,7.74,2.04],[-4.45,164.06,8.01,2.12],[-7.49,160.24,6.44,1.02],[-10.02,158.43,5.17,.04]],
    [[1.14,168.82,5.3,.16],[-1.71,166.94,8.3,1.77],[-2.85,163.75,8.79,1.27],[-4.38,161.17,7.92,.7],[-6.1,159.61,6.8,.017]],
    [[.91,167.9,6.76,.07],[-.79,165.74,8.66,1.16],[-.83,162.81,8.83,.86],[.28,160.6,8.51,.57],[1.73,159.18,8.01,.022]],
    [[1.04,169.01,5,.12],[2.97,170.93,5.28,1.54],[6.21,169.51,5.6,2.08],[8.17,165.89,4.02,1.76],[8.68,161.18,1.19,.58],[7.81,158.5,-1,.02]],
    [[.97,168.59,6,.12],[2.78,168.95,7.59,1.55],[4.61,165.45,7.79,1.57],[6.44,162.4,6.66,.98],[8.38,160.91,4.01,.04]],
    [[1.06,167.8,6.55,.04],[1.56,166.37,8.21,.63],[2.05,163.28,8.53,.48],[2.78,161.62,7.75,.021]]
  ]
  for(const path of bangs){
    lock(path,head,.48,[0,.4,1],40)
    const fine=path.map(([x,y,z,w],j)=>[x+w*.64,y+.48*(j?1:0),z+.389*w,w*.095])
    lock(fine,head,.54,[0,.32,1],33,1.31)
  }
  for(const s of both){
    const b=limb(s).wisp
    for(let j=0;j<3;j++){
      const k=j*.41
      const rows=[[7.32,165,3,.47],[7.71+k,161,4.31,1.16-k],[6.68+k,157.6,5.68,.56],[7.26+k,153.38,5.88,.67-k*.58],[9.67+k,148.6-j,5.61,.38],[8.98-k,145.2-j*2,7.31,.28],[7.01-k,144.6-j,8.54,.02]]
      lock(rows.map(([x,y,z,w])=>[s*x,y,z+k*1.73,j===0?w:w*.28]),y=>[b,head,fade(y,156,162)],.56,[s*.31,0,1],37,1.1)
    }
    for(let j=0;j<8;j++){
      const n=(j-3.5)*.2
      line([[1,169.2,6],[4*s,171.62+n,5.56],[s*(7.8+n),168.38,5.94],[s*(10.2+n),163.15+n,4],[s*(9.13+2*n),160-j*.56,5.43],[s*(8.24+1.2*n),158.45-j*.61,6.2]],.018+rnd()*.028,j%3?chestnut:glint,head,4,26)
    }
  }
  const hairRig=y=>y>144?[braid,head,fade(y,145,153)]:y>114?[plait,braid,fade(y,128,137)]:[bow,plait,fade(y,106,113)]
  for(let j=0;j<5;j++){
    const k=(j-2)*1.12
    lock([[1.54+k,157.1,-9,1.39],[5.22+k,152,-7.09,2.39],[8.77+k,149.92,-2.07,2.3],[11.41+k,148.8,3.5,2.19],[13.91+k,144.05,9.35,1.84],[15.87+k,140,12.67,.81]],hairRig,.75,[1,.36,.08],39)
  }
  for(let j=0;j<5;j++){
    const k=j-2
    lock([[-2+k*1.61,161,-9,.2],[.6+k*1.9,156.4,-10.14+.44*k,.71],[5.1+k*1.6,152.7,-8.88+.47*k,1.02],
      [9.73+k*1.23,150.53,-4.6+.27*k,1.26],[12.65+k,149.18,.83,.96],[14.1+k,146.31,6.25,.92],
      [15.23+k,143.71,10.46,.38],[17.81+k,140,11.87,.023]],hairRig,.72,[.64,.35,-.63],42,1+j*.048)
  }
  const braidCenter=[[0,11.71,147.94,4.64],[.23,16.29,139.22,13.8],[.55,21.27,126.27,13.1],[.86,24.05,113.5,13.54],[1,25.67,107.3,13.92]]
  for(let j=0;j<3;j++){
    const p=steps(38,t=>{
      const [x,y,z]=sample(braidCenter,t),a=t*tau*1.91+j*tau/3,k=1-.45*t
      const spread=fade(t,0,.125)*.83+.17
      return [x+sin(a)*3.92*k*spread,y+.68*cos(2*a),z+sin(a*2+.23)*2.04*k*spread,3.04*k+.5*sin(t*PI)]
    })
    lock(p,hairRig,.86,[0,0,1],122,.97+j*.055)
    for(const s of both)line(p.map(([x,y,z,r])=>[x+s*(r+.24),y,z+.64*r]),.042,s<0?glint:chestnut,hairRig,5,105)
  }
  for(let j=0;j<6;j++){
    const d=(j-2.5)*.72
    lock([[25.6+d*.43,108,13.8,1.08],[26.4+d,105,13.71,1.42],[27.84+d*1.48,101.8,14+d,1.08],[28.17+d*1.5,97+d*.23,13.54+d,.71],[26.16+d*1.32,94.41+1.32*sin(j),13.1+d,.48],[25.98+d*1.17,92.61+1.63*sin(j),14.21+d,.26],[27.67+d*1.07,91.29+2.24*sin(j),15+d,.015]],bow,.67,[0,0,1],37)
  }
  bead([25.8,107.7,15.43],1.53,ribbon,bow,1.53,1.3)
  for(const s of both){
    const wing=(u,v)=>[25.8+s*(.24+5.87*sin(PI*u)),107.9+(v-.5)*(1.53+3.31*sin(PI*u))+1.6*sin(PI*u),15.17+.73*cos(PI*u)+.46*sin(v*PI)]
    const tie=(u,v)=>[25.7+s*(3.71*sin(1.97*u)+(v-.5)*(1+1.13*u)),107.89-u*9.1+v*.63,15.38+1.28*sin(4.94*u)+.28*v]
    for(const f of [wing,tie]){
      add(grid(26,10,f),ribbon,bow)
      line(steps(27,t=>f(t,0)),.047,copper,bow)
    }
  }
}

// Chest through pelvis. Cross sections are half width, depth, centre offset and bust relief.
const trunk=[[87,5.8,6.2,-.7,0],[90,13,9,-1.2,0],[96,16.19,11.42,-.53,0],[100.2,16.09,11.13,-.21,0],
 [105,14.7,10.06,0,0],[110,12.58,8.71,0,0],[115,10.27,7.78,0,0],[119,9.52,7.31,.04,0],
 [123.6,10.27,8.02,.04,.12],[126.11,11.45,8.37,.11,1.13],[128.7,12.92,8.86,.53,4.78],
 [131.6,13.39,9.31,.71,6.34],[134.3,13.09,9.03,.39,5.45],[137.1,12.92,8.46,-.08,2.69],
 [140.35,14.12,7.24,-.54,.46],[142.63,15.22,6.06,-.53,.11],[143.81,14.29,5.43,-.71,0],
 [144.82,10.84,4.92,-.87,0],[146.53,4.87,4.52,-.89,0],[149.9,3.76,4.27,-.87,0],[154.87,4.02,4.38,-.97,0],[157.1,3.52,4,-1,0]]
function section(a,y,off=0){
  const [w,d,z,b]=sample(trunk,y),S=sin(a),C=cos(a),u=abs(S)
  const swell=b*(1.01*exp(-sq((u-.48)/.51))-.245*exp(-sq(u/.112)))*fade(C,0,.33)
  const blade=.38*exp(-sq((y-140.3)/2.62)-sq((u-.67)/.26))*fade(C,.1,-.45)
  const seat=1.22*exp(-sq((y-94)/6.17)-sq((u-.5)/.45))*fade(C,0,-.5)
  return [(w+off)*S,y,z+(d+off)*C+swell-blade-seat]
}
function bust(){
  add(grid(114,178,(u,v)=>{
    const a=(u-.5)*tau,y=87+v*70.1
    const q=section(a,y,y>126.8?0:-.36)
    const f=fade(y,125,130)
    q[0]*=1-.04*fade(y,130,119)*(1-f)
    const line=exp(-sq((y-143.17+.73*abs(sin(a)))/.42))*fade(cos(a),.4,.85)*fade(abs(sin(a)),.12,.4)
    q[2]-=.24*line
    const l=1-.315*line-.31*fade(y,131.5,124)-.32*fade(y,146.3,152)-.41*exp(-sq(sin(a)/.143)-sq((y-133)/4.2))*fade(cos(a),.3,.85)-.14*exp(-sq((y-137.5)/3.21))*sq(sin(a))
    return [...q,u,v,l+.29*(1-l),l,l]
  },true),skin,torso,'Torso')
  // Gold piping follows the top of the crossed ivory lining on front and back.
  const edge=(a,v,h=0)=>{
    const C=cos(a),S=sin(a),t=abs(S)
    const top=130.96+6.42*pow(t,.84)+.41*sin(2*a)-1.11*fade(C,.18,-.7)
    const y=lerp(124.31+.36*cos(2*a),top,v)
    const fold=.37*exp(-sq((v-.86)/.114))-.125*exp(-sq((v-.7)/.07))+.09*sin(v*31+S*3)
    return section(a,y,.45+fold+.28*v+h)
  }
  add(grid(104,31,(u,v)=>brocade(edge(tau*(u-.5),v),u*.47,1-v,1)),plum,torso)
  for(const sign of both){
    const flap=(u,t,h=0)=>{
      const a=sign*lerp(-.395,PI+.45,u),S=sin(a),edgeV=fade(u,.022,.142)*fade(u,.99,.83)
      const v=lerp(.04+.47*edgeV,.167+.858*edgeV,t)
      const p=edge(a,v,h+.12+(sign>0?.14:0)+.135*sin(t*PI))
      return p
    }
    add(grid(72,13,(u,t)=>{
      const a=lerp(-.395,PI+.45,u)
      return uv(flap(u,t),627+sign*(112+222*sin(a)+34*t),lerp(348,240,t)-92*sin(a))
    }),silk,torso)
    line(steps(81,t=>flap(t,1)),.105,gold,torso)
    line(steps(81,t=>flap(t,0)),.069,ivory,torso)
  }
  trim(a=>edge(a,1,.01),.134,gold,torso,105)
  trim(a=>edge(a,.982,-.18),.208,ribbon,torso,103)
  const stay=(a,v,d=0)=>{
    const S=sin(a),C=cos(a)
    const y=lerp(105.73+5.32*abs(S),126.13-.83*S*S,v)
    return section(a,y,.42+.21*sq(cos(PI*v))+.061*cos(13*a)+.24*fade(y,126,127)+d)
  }
  add(grid(96,37,(u,v)=>{
    const a=(u-.5)*tau,S=sin(a),C=cos(a)
    const h=fade(C,.24,-.54),l=abs(S)
    const w=sample([[0,344],[.32,295],[.52,267],[.82,304],[1,326]],v)[0]
    return uv(stay(a,v),627+S*w*(1-h*.81),lerp(1138-l*198,455+l*47,v)+h*34)
  },true),stays,torso)
  for(const t of [0,.883,1])trim(a=>stay(a,t,.05),.111,gold,torso,80)
  for(const s of both){
    line(steps(29,t=>stay(.73*s,t,.04)),.091,copper,torso)
    for(let j=0;j<7;j++){
      const p=stay(PI+s*.238,.161+j*.113,.08)
      add(new T.TorusGeometry(.26,.074,5,12).translate(...p),gold,torso)
      if(j<6)line([p,stay(PI,.217+j*.113,.28),stay(PI-s*.238,.274+j*.113,.07)],.122,ribbon,torso)
    }
    line(steps(26,t=>stay(PI+s*.317,t,.032)),.092,leather,torso)
    line(steps(11,t=>stay(s*(.231*sin(t*PI)),.644+.336*t,.1)),.111,gold,torso)
  }
  relief(stay(0,.826,.16),.74,1.61,torso,light)
  // Dark tailored shorts close the inner edge of the skirt.
  add(rings([[88.6,10.6,7.5,0],[89.4,14.5,9.1,-.56],[93.1,16.85,12.1,-1.18],[98.2,16.9,12.09,-.52],[101.7,15.9,11.23,-.17]],58,22),ribbon,pelvis)
}

// Profile through the thigh, knee, calf and ankle. Same curve for the garter edges.
function legs(){
  const leg=[[11,3.14,3.21,-.7,9.8],[20,3.45,3.68,-1,9.56],[31,4.94,5.6,-1.06,9.43],[39,5.71,6.13,-.78,9.17],
    [48,4.71,5.44,.67,8.87],[52,4.63,5.01,1.24,8.76],[54.7,4.87,5.14,1.39,8.71],[58,4.94,5.87,.79,8.59],
    [65,5.97,6.89,.18,8.53],[73,6.89,7.97,.1,8.52],[79,7.74,8.53,.3,8.45],[85,8.38,9.17,.71,8.39],
    [91,8.64,9.87,.08,8.03],[95.71,8.67,9.7,-.31,7.71],[98.6,7.12,8.68,-.66,7.5]]
  for(const s of both){
    const rig=legRig(s),{foot,shin,thigh}=limb(s),X=9.8*s
    const point=(a,y,d=0)=>{
      const [w,r,z,x]=sample(leg,y)
      return [x*s+(w+d)*sin(a),y,z+(r+d)*cos(a)]
    }
    add(grid(40,30,(u,v)=>{
      const y=79.1+18*v,l=.92-.39*fade(y,83,88)
      return [...point(u*tau,y),u,v,l,l,l]
    },true),skin,rig)
    add(grid(44,52,(u,v)=>{
      const a=tau*u,y=40.1+42.6*v,l=.83+.29*cos(a*2+.97)*cos(a*2+.97)-.32*fade(y,78,83)
      return [...point(a,y,.034),u,v,l,l,l]
    },true),hose,rig)
    add(grid(40,12,(u,v)=>point(u*tau,79+3.54*v,.16),true),ribbon,rig)
    for(const y of [79.05,82.51])trim(a=>point(a,y,.14),.072,copper,rig)
    for(const a of [0,PI]){
      add(grid(7,16,(u,v)=>point(a+(u-.5)*.184,81.6+9.8*v,.21)),leather,rig)
      const pointAt=(x,y)=>point(a+x*.122,y,.33)
      for(const dir of both)line([[0,84.1],[2.36*dir,81.1],[.87*dir,79.2],[0,76.3]].map(([x,y])=>pointAt(x,y)),.142,gold,rig)
      relief(pointAt(0,80.65),.85,2.19,rig,light)
    }
    // The shaft is hollow above the calf. Its top rim has a lifted outer wing.
    const shaft=(a,t,h=0)=>{
      const y=11.1+vheight(a)*t
      const [w,r,z,x]=sample(leg,y)
      const d=.51+h+.17*sin(2*a+1.88*y)*exp(-sq((y-20)/4.3))+.19*t**3
      return [s*x+(w+d)*sin(a),y,z+(r+d)*cos(a)]
    }
    const vheight=a=>34.96+3.01*(abs(sin(a))**.84)-1.71*cos(a)
    add(grid(54,51,(u,v)=>{
      const a=(u-.5)*tau
      return uv(shaft(a,v),376+sin(a)*(49+49*v),lerp(821,142-57*abs(sin(a)),v))
    },true),boot,rig)
    for(const t of [1,.974,.894])trim(a=>shaft(a,t,.07),t===1?.189:.103,gold,rig)
    add(grid(54,4,(u,v)=>shaft(u*tau,1,-v*.61),true),leather,rig)
    for(const a of [0,PI]){
      line(steps(44,t=>shaft(a,t*.926,.078)),.101,gold,rig)
      for(const dir of both){
        line(steps(22,t=>shaft(a+dir*.484*sin(PI*t),.762+t*.182,.118)),.134,gold,rig)
      }
      relief(shaft(a,.857,.14),.7,1.59,rig,light)
    }
    const footName=side(s)+'_boot'
    // Longitudinal sections describe the outsole, the bridge of the arch and the box toe.
    const last=[[-6.29,.25,10.04,12.87],[-5.92,2.08,9.81,14.31],[-4.41,3.64,9.44,16.58],[-1,3.98,8.38,16.71],
      [1.82,3.66,6.36,15.34],[5.03,3.53,2.39,11.71],[7.4,4.31,.1,8.22],[10.15,4.53,0,6.82],
      [13.66,4.29,0,5.95],[15.2,3.73,.11,5.68],[15.91,2.77,.45,5.21],[16.12,.031,1.15,4.72]]
    const footAt=(a,z,off=0)=>{
      const [w,lo,top]=sample(last,z),f=x=>Math.sign(x)*abs(x)**.58
      return [X+(w+off)*f(sin(a)),lerp(lo,top,(1+f(cos(a)))/2),z]
    }
    const outsole=(a,t)=>{
      const z=lerp(-6.29,16.12,t),p=footAt(a,z)
      p[1]=max(0,p[1]);return p
    }
    add(grid(44,68,(u,v)=>outsole(u*tau,v),true,true),leather,foot,footName)
    for(const s0 of both){
      for(const h of [.4,1.18]){
        line(steps(66,t=>{
          const z=lerp(-6.21,16.05,t),[w,lo,top]=sample(last,z),q=clamp(2*h/(top-lo)-1,-1,1)
          return [X+s0*w*pow(max(0,1-pow(abs(q),2/.58)),.29),max(.19,lo)+h,z]
        }),h<1?.135:.093,h<1?gold:copper,foot)
      }
    }
    const heel=(a,y)=>{
      const w=1.94+.75*fade(y,6,10),l=x=>Math.sign(x)*abs(x)**.49
      return [X+w*l(sin(a)),y,-3.64+.47*fade(y,5,10)+w*l(cos(a))]
    }
    const h=cast(side(s)+'Heel',loft([0,.31,1,5,7,9.04,10.85].map(y=>[y,circle(20,a=>{const [x,,z]=heel(a,y);return [x,z]})])),leather)
    add(h,leather,foot,footName)
    trim(a=>heel(a,.62),.132,gold,foot)
    trim(a=>{const p=footAt(a,9.42,.064);p[1]=max(.21,p[1]);return p},.124,gold,foot)
    line(steps(33,t=>footAt(0,3.4+12.57*t)),.079,copper,foot)
    add(grid(37,9,(u,t)=>shaft(u*tau,.212+t*.08,.29),true),leather,rig)
    for(const t of [.212,.292])trim(a=>shaft(a,t,.31),.094,gold,rig)
    for(const dir of both){
      const x=X+dir*4.12,y=20.02
      const loop=polygon([[-1.87,-1.98],[1.87,-1.98],[1.87,1.98],[-1.87,1.98]],-.22,.22,[[-1.46,-1.57],[-1.46,1.57],[1.46,1.57],[1.46,-1.57]])
      add(cast(side(s)+(dir<0?'A':'B')+'Clasp',loop+' | rot(90,0,0) | rot(0,0,90) | move('+[x,.92,y]+')',gold,null,{flat:true}),gold,shin)
      line([[x+dir*.19,y,-2.21],[x+dir*.24,y,-.28]],.114,gold,shin)
    }
  }
}

// Both hands are drawn in wrist space, +Z from wrist to fingertips.
// Grip is centred at (-s*3.85, 0, 6.05). Curl and Tap use matching topology.
function fingers(s,mode){
  const hook=mode==='Hook',grasp=mode==='Grip'||hook,touch=mode==='Rest'||mode==='Tap',pieces=[]
  const palm=grid(32,23,(u,t)=>{
    const a=tau*u
    const [x,z,d,w]=sample(grasp?
      [[0,0,-1.41,1.42,1.82],[.16,0,1.52,1.69,2.24],[.59,.02,4.64,1.66,3.02],[.86,-.55,7.11,1.39,3.26],[1,-1.16,8.24,.54,2.92]]:
      [[0,0,-1.41,1.52,1.76],[.16,0,.42,1.66,2.22],[.59,0,4.21,1.59,3.04],[.86,-.11,6.76,1.37,3.27],[1,-.14,8.3,.64,2.81]],t)
    const y=w*sin(a),f=d*cos(a)
    let X=x+f,Z=z+(grasp?f*.48*t:.03)+.14*t*y-.066*t*y*y
    if(grasp){
      const fit=max(1,2.059/Math.hypot(X+3.85,Z-6.05))
      X=(X+3.85)*fit-3.85;Z=(Z-6.05)*fit+6.05
    }
    return [s*X,y,Z,u,t,.99,.98,.97]
  },true,s<0)
  pieces.push(palm)
  function digit(points,r,rank){
    const c=curve(points),K=23,frames=c.computeFrenetFrames(K,false)
    pieces.push(grid(14,K,(u,t)=>{
      const i=Math.round(t*K),a=u*tau,mid=c.getPointAt(t),d=r*sqrt(max(.0004,1-sq(max(0,t-.883)/.117)))*
        (1.085-.207*t+.061*cos(17*t))*(rank===4?1+.53*fade(t,.49,0):1)
      const dir=frames.normals[i].clone().multiplyScalar(cos(a)).addScaledVector(frames.binormals[i],sin(a))
      const nail=fade(t,.713,.79)*fade(t,.99,.928)*fade(dir.x,.46,.79)
      const col=1-.16*exp(-sq((t-.53)*25))-.046*t-.09*sq(dir.y)
      mid.addScaledVector(dir,d)
      return [s*mid.x,mid.y,mid.z,u,t,col,col-.128*nail-.073*t,col-.085*nail-.055*t]
    },true,s<0))
  }
  for(let j=0;j<4;j++){
    const y=(j-1.5)*1.413,z0=7.91+.099*y-.105*y*y
    const len=[5.59,6.91,7.5,6.89][j],r=[.658,.724,.761,.711][j]
    let path
    if(hook)path=[[-.54,y,z0-.81],[-1.65,y,8.74],[-4.4,y,9.63],[-7.17,y*1.024,9.94],[-len-1.37,y*1.09,9.69]]
    else if(grasp){
      path=steps(10,t=>{
        const a=.45+len/2.66*t,dist=2.11+r*(1.04-.186*t+.095*sin(PI*t)**2)
        return [-3.85+dist*cos(a),y+.09*t*(j-1.52)-.52*t+.231*sin(t*PI)+.25*t*(j===0),6.05+dist*sin(a)]
      })
    }else if(touch){
      const up=j===3?(mode==='Rest'?1.89:-.025):0
      path=[[-.11,y,z0-.86],[-.38,y,z0+1.26],[-1.03+up*.61,y+.072*y,z0+len*.55],[-2.33+up,y+.128*y,z0+len*.79],[-3.31+up,y+.177*y,z0+len*.94]]
    }else path=steps(7,t=>[-.098-1.9*t*t+.2*t*(j-2),y+.183*y*t,z0-.86+t*(len+.84)-.42*t*t])
    digit(path,r,j)
  }
  digit(hook?[[0,1.21,1.27],[-1.8,2.73,1.51],[-3.22,3.57,1.99],[-5.41,3.89,2.61],[-6.24,3.85,2.77]]:grasp?[[0,1.21,1.27],[-1.91,2.19,2.42],[-3.8,2.96,3.08],[-5.49,3.39,3.66],[-6.47,3.35,4.8],[-6.76,3.07,5.99]]:
    [[-.32,1.26,1.04],[-1.18,2.14,2.61],[-1.87,3.72,4.61],[-2.27,4.08,6.23],[-2.61,3.87,7.72]],.849,4)
  return join(pieces)
}
function arms(){
  for(const {s,hand,arm,elbow} of limbs){
    const rig=armRig(s)
    const rows=[[88.6,1.53,1.6,1.1,24.6],[91.4,1.86,2.06,.93,24.4],[98.8,2.56,2.7,.24,23.14],[106.36,3.22,3.31,-.63,21.6],
      [112.18,2.94,3.16,-1.39,20.41],[114.61,2.78,2.89,-1.41,20.11],[118.09,3.13,3.27,-1.27,19.37],
      [124.06,3.58,3.81,-1.07,18.2],[132.99,3.97,4.39,-.51,16.84],[138.61,4.25,4.57,-.13,15.18],
      [141.37,4.43,4.56,-.11,14.61],[143.34,3.64,3.74,-.42,14.16],[144.09,2.49,2.41,-.47,13.05],[144.43,.06,.08,-.64,11.53]]
    const at=(a,y,d=0)=>{
      const [w,r,z,x]=sample(rows,y)
      return [s*x+(w+d)*sin(a),y,z+(r+d)*cos(a)]
    }
    add(grid(52,122,(u,t)=>{
      const y=lerp(88.6,145.32,t),a=tau*u
      const l=1-.084*exp(-sq((y-114.66)/2.17))*sq(cos(a))-.255*fade(y,143,134)*fade(y,129,136)
      return [...at(a,y),u,t,l,l,l]
    },true),skin,rig,'Arms')
    bead(base.get(hand).toArray(),1.75,skin,elbow,1.71,1.72,23)
    const palm=rigid(side(s)+'_fingers',fingers(s,'Open'),skin,hand)
    for(const mode of (s<0?['Grip']:['Grip','Rest','Tap','Hook'])){
      const pose=fingers(s,mode).scale(.01,.01,.01).attributes,a=pose.position
      ;(palm.geometry.morphAttributes.normal??=[]).push(pose.normal)
      a.name=pose.normal.name=mode
      ;(palm.geometry.morphAttributes.position??=[]).push(a)
    }
    palm.updateMorphTargets()
    if(s<0){
      add(grid(36,8,(u,t)=>at(tau*u,129.24+t*4.67,.24),true),leather,arm)
      for(const y of [129.22,129.55,133.47,133.9])trim(a=>at(a,y,.27),.114,gold,arm)
      trim(a=>at(a,131.65+1.06*sin(6*a),.29),.084,gold,arm,80)
      for(let i=0;i<6;i++)relief(at(i*PI/3,131.59,.31),.53,1.35,arm)
    }else{
      // Close the shoulder tube around the upper arm. At the elbow the split sleeve
      // has its own hinge, so the trailing cloth can hang below the raised forearm.
      const kimono=(a,v,d=0)=>at(a,lerp(111.62,135.63-.76*cos(a),v),.79+1.08*(1-v)**2+.38*sin(23*v+2*a)+d)
      add(grid(50,31,(u,t)=>brocade(kimono(u*tau,t),u,t)),plum,rig)
      trim(a=>kimono(a,1),.154,gold,rig)
      trim(a=>kimono(a,.985),.131,ribbon,rig)
      const cloth=(a,t,d=0)=>{
        const c=cos(a),q=sin(a),r=4.42+3.59*t+1.34*t*sin(6*a+1.43*t)+d
        const length=21.07-14.47*c+3.81*q
        return [20.05+4.1*t+q*r,115.81-t*length,-1.65-4.7*t+c*(r+1.67*t)]
      }
      const hang=y=>[sleeve,cuff,fade(y,108,90)]
      for(const i of [0,2])add(grid(64,28,(u,v)=>brocade(cloth(tau*u,v,i?-.24:0),u,v,i),true,!i),plum,hang)
      for(const v of [1,.952,.922])trim(a=>cloth(a,v,.043),v===1?.18:.084,gold,hang,72)
      add(grid(62,3,(u,v)=>cloth(u*tau,1,-v*.24),true),red,hang)
      for(const [a,k,sz] of [[.39,.81,3],[1.01,.86,2.7],[1.53,.72,2.32],[2.1,.7,3.06],[2.51,.85,3.72]]){
        weaveLeaf((dx,dy,h)=>cloth(a+dx/8,k-dy/(21.07-14.47*cos(a)+3.81*sin(a)),h),sz,.3*sin(a*4),hang)
      }
    }
  }
}

// A split fan with alternating beaten ridges, fitted to the surface below it.
function weaveLeaf(project,r,turn,b,metal=gold){
  const at=(u,t,h=0)=>{
    const d=u*2-1,a=d*1.133+turn
    const l=r*t*(.98-.337*exp(-sq(d/.069))+.028*cos(26*d))
    return project(sin(a)*l,l*cos(a),h+.089+.069*cos(36*d)*t)
  }
  add(grid(34,6,(u,v)=>at(u,.014+.986*v)),metal,b)
  line(steps(36,t=>at(t,1)),.044,light,b,4,38)
  for(let i=1;i<6;i++)line(steps(4,t=>at(i/6,t)),.032,light,b,4,6)
}
function tassel(x,y,z,r,len,b){
  bead([x,y+r,z],r*.66,gold,b)
  add(rings([[y-.31*r,.71*r],[y,.62*r],[y+.41*r,.45*r]].map(([h,w])=>[h,w,w,z,x]),18,6),gold,b)
  add(grid(32,13,(u,t)=>{
    const a=u*tau,k=r*(.48+.54*t**.61+.083*sin(14*a))
    return [x+k*sin(a)+.48*t,y-len*t+.11*sin(7*a),z+.74*k*cos(a)+.43*t]
  },true,true),laces,b)
  for(let i=0;i<16;i++){
    const a=i*.392699
    line(steps(8,t=>{const k=r*(.48+.56*t**.61);return [x+k*sin(a)+.48*t,y-len*t+.41*sin(5*a)*t,z+.74*k*cos(a)+.43*t]}),.059,thread,b,4,8)
  }
}
function pin(){
  line([[4.86,161.1,2.21],[8.79,164.96,4.24],[10.32,165.96,4.07]],.211,gold,head)
  for(const [x,y,z,a,r] of [[7.66,166,4.32,-.39,3.75],[8.44,165.27,4.23,.56,3.61],[10,161.89,4.12,.97,3.91],[8.39,162.8,6.17,-.19,3.81]]){
    weaveLeaf((dx,dy,h)=>[x+dx,y+dy,z+h-.294*dx+.061*dy],r,a,head)
    bead([x,y,z],.37,ruby,head)
    line([[x,y,z],[9.7,162.29,4.26]],.11,copper,head)
  }
  for(const d of [0,1]){
    const x=12.94+d*2.47,y=155.92-d*.66
    line([[8.43,163.1,5.97],[10.64+d,162.54,4.83],[11.11+d,159.31,4.31],[9.76,158.47,4.12],[9.31,160.2,4.5],[9.65,161.06,5.86],[x-1.73,y+3.28,5.44],[x,y,4.95]],.176,thread,fringe,7,35)
    tassel(x,y,4.95,.64,3.86,fringe)
  }
}
// All three layers are fitted to the same hip profile, including the reverse.
const sashEdge=a=>101+3.57*sin(a)+.5*cos(a)+1.54*sq(cos(a))
function hipAt(a,y,d=0){
  const f=fade(y,110,90),l=fade(y,99,81)
  return [(14.21+7.46*f+1.39*l+d)*sin(a),y,(10.14+5.82*f+1.19*l+d)*cos(a)-.38*f]
}
const sash=(a,y,d=0)=>hipAt(a,y,d+.26+1.58*fade(y,109,100)+1.84*fade(y,106,96))
function obi(){
  for(let i=0;i<3;i++){
    const rope=(a,k)=>{
      const y=109.69-i*1.69-(2.96-i*.68)*sin(a+.29)+.8*cos(a*2+i*.68)
      return sash(a,y+.27*sin(a*42+k),.57+.27*cos(a*42+k))
    }
    for(let j=0;j<3;j++)trim(a=>rope(a,j*tau/3),.359,j?laces:thread,torso,204)
  }
  const x=7.49,y=105.06,z=12.79
  for(const s of both){
    const ribbonAt=(t,a)=>{
      const d=sin(PI*t)
      return [x+s*(5.1*d+.21*sin(a)),y-1.52*d+2.32*sin(t*tau)+.19*cos(a),z+1.56*d+.24*sin(a)]
    }
    for(let i=0;i<3;i++)line(steps(67,t=>ribbonAt(t,i*tau/3+56*t)),.359,i?laces:thread,tassels,6,69)
    const X=x+1+s*1.75,Y=y-(s>0?17.06:9.71)
    line([[x,y,z],[X,y-4.1,z+2.66],[X,Y+1,z+4.19]],.32,thread,tassels)
    for(let j=3;j<=7;j++){
      const p=[X,Y+j,z+4.19-.15*(j-2)]
      bead(p,.39,gold,tassels,.58,.39)
    }
    tassel(X,Y,z+4.19,s>0?1.91:1.69,s>0?12.39:9.27,tassels)
  }
  bead([x,y,z+.27],1.42,laces,tassels,1.22,1.07)
  weaveLeaf((dx,dy,h)=>[x-2+dx,y+.29+dy,z+1.46+h-.41*dx-.061*dy],5.09,-.41,tassels)
  line([[x-1.81,y+.5,z+1.36],[x,y-.61,z+.96],[x+1.7,y-.37,z+1.23]],.19,gold,tassels)
}

// The split skirt follows the pelvis at the waistband. A hinged front lifts clear
// of the thighs. The train has a second hinge, behind its two contrasting linings.
function skirts(){
  const front=(y,x,z)=>[pelvis,skirt,fade(y,106,91)*fade(z,-8,11)]
  const kilt=(a,t,d=0)=>{
    const f=cos(17*a+.41*t),q=.7*f+.32*sin(34*a+.88*t)
    const r=(.38+1.59*t)*q+d
    const y=106.84-18.97*t+t*(.81*sin(5*a)+.29*f+.59*cos(a))
    return hipAt(a,y,r)
  }
  for(const k of [0,1]){
    const pleats=(a,t,d=0)=>{
      const p=kilt(a+.141*k,t,-1.59*k+d)
      p[1]-=k*1.43
      return p
    }
    add(grid(158,23,(u,v)=>brocade(pleats(tau*u,v),u,v,0,.94+.17*cos(17*tau*u)),true,true),plum,front)
    for(const t of (k?[1]:[1,.967,.936]))trim(a=>pleats(a,t,.076),t===1?.135:.075,k?ribbon:gold,front,135)
    add(grid(148,3,(u,v)=>pleats(u*tau,1,-.36*v),true),ribbon,front)
  }
  const flounce=(u,v,d=0)=>{
    const a=lerp(.38,-3.64,u),t=v
    const f=sin(a*18-t*.54)*.84+cos(a*12+t)*.52
    const y=lerp(sashEdge(a)+1.47,103.86-20.51*fade(u,0,.46)-2.48*sin(u*4.1)-1.46*f,t)
    const spread=fade(y,103,91)
    return hipAt(a,y,.51+(.89*f+3.31)*spread+1.06*t*spread+.36*fade(y,102,99)+d)
  }
  for(const i of [1,2])add(grid(95,21,(u,v)=>brocade(flounce(u,v,i===1?0:-.24),v,u,i)),plum,front)
  line(steps(130,t=>flounce(t,1)),.112,ivory,front)
  add(grid(96,3,(u,v)=>flounce(u,1,-v*.24)),red,front)
  const belt=(u,v,h=0)=>{
    const a=u*tau
    return sash(a,lerp(111.64-.45*cos(a),sashEdge(a),v),h)
  }
  add(grid(118,18,(u,v)=>brocade(belt(u,v),u,v*.09),true),plum,front)
  for(const t of [1,.94,0])trim(a=>belt(a/tau,t,.03),t===1?.128:.084,gold,front,108)
  add(grid(115,3,(u,v)=>belt(u,1,-v*.52),true),red,front)
  const back=(u,t,h=0)=>{
    const a=-1.36-3.31*u,f=1.49*sin(18*a-2*t)*t
    const end=77.36-21.65*u+6*sin(4*u)+3.41*cos(a)+1.1*f
    const y=lerp(105.24,end,t)
    return hipAt(a,y,f+h-.52+2.94*fade(y,104,81)+1.31*t)
  }
  const rear=(y,x,z)=>[pelvis,train,.36*fade(y,101,72)*fade(x,-14,10)]
  for(const k of [0,2])add(grid(80,37,(u,v)=>brocade(back(u,v,k?-.24:0),u,v,k)),plum,rear)
  line(steps(88,t=>back(t,1)),.119,red,rear)
  const panel=(u,t,d=0)=>{
    const a=lerp(.451,2.62,u)+.18*sin(3.7*PI*t)
    const k=sin(t*PI),f=sin(10*a-1.72*t)*t
    // The turned-back edge passes over the outside of the advancing knee.
    const flare=fade(u,.39,0)*fade(t,.04,.265)*fade(t,.664,.44)
    const x=sin(a)*(13.69+12.21*k+6.2*t+d+f)+18.8*t+7.86*flare
    const y=107.41-t*(63.52+33.61*fade(u,0,.61)-7.33*sin(6.15*u)+1.92*f)+1.53*sin(a)
    const z=cos(a)*(10.43+10.34*t+d+f)-4.04*k+3.72*flare
    return [x,y,z]
  }
  const tail=(y,x,z)=>y>81?[pelvis,train,fade(y,103,82)]:[train,trainEnd,fade(y,69,41)]
  for(const k of [0,2])add(grid(74,90,(u,v)=>brocade(panel(u,v,k?-.27:0),u,v,k),false,!!k),plum,tail,'Train')
  const edge=(a,b,t,d=0)=>a?panel(t,b,d):panel(b,t,d)
  for(const a of [0,1])for(const b of (a?[1]:[0,1])){
    add(grid(80,2,(u,v)=>edge(a,b,u,-.27*v)),red,tail)
    for(const k of [0,.019,.028])line(steps(95,t=>edge(a,b?1-k:k,t,.04)),k===0?.16:.071,gold,tail)
  }
  add(grid(14,66,(u,v)=>{
    const w=.022+.091*v+.012*cos(39*v)
    return brocade(panel(-u*w,v,-.49),u,v,1)
  }),plum,tail)
  for(const [u,v,r,a] of [[.14,.27,3.4,.42],[.21,.39,2.3,-.54],[.14,.51,2.1,.59],[.16,.71,4,-.45],[.21,.76,2.26,.72],
    [.19,.83,3.73,-.76],[.26,.88,2.89,.82],[.31,.74,2.96,.61],[.37,.82,3.24,-.23],[.29,.93,3.54,-.68],[.77,.84,4,.2],[.83,.72,2.46,-.32],[.69,.66,3,.47]]){
    const project=(x,y,h)=>panel(u+x/49,v-y/85,h+.039)
    weaveLeaf(project,r,a,tail)
    line(steps(15,t=>panel(u-.045*sin(t*PI)+.05*t,v+.064*t,.12)),.076,gold,tail)
  }
}

function hammer(){
  const group=new T.Group()
  group.name='EveningBell'
  group.position.set(-.371,0,.206)
  scene.add(group)
  const chased=finish('Engraving',0xfff4e9,.38,.37,'w01-evening-bell')
  const worn=finish('Patina',0xfff8fa,.46,.24,'w01-evening-bell')
  eveningBell({iron,silver,copper,gold,wood,dark},(name,g,m)=>{
    if(g.attributes.uv&&m!==wood)m=m===copper||name==='Crown'?chased:worn
    if(name==='Clapper'){
      const clapper=rigid(name,g.translate(0,-18.84,-5.6),m,group)
      clapper.position.set(0,.1884,.056)
    }else rigid(name,g,m,group)
  })
  const inlay=[],wire=(p,r=.076)=>inlay.push(tube(p,r,5,2*p.length))
  for(const [h,r] of [[26,3.69],[30.81,2.82],[110.77,2.85],[115.2,3.87],[116.59,4.99],[118.64,4.98]])
    inlay.push(new T.TorusGeometry(r,.117,6,42).rotateX(PI/2).translate(0,h,0))
  for(let i=0;i<8;i++)for(const s of both){
    const path=(y,r,a)=>[sin(i*PI/4+a)*r,y,cos(i*PI/4+a)*r]
    wire(steps(14,t=>path(111.24+t*3.92,2.79+.93*t*t,.28*s*sin(PI*t))),.098)
    wire(steps(14,t=>path(26.6+t*4.27,3-.22*t,.26*s*sin(PI*t))),.093)
  }
  for(const s of both){
    for(const z of [-11.62,11.62])for(let i=0;i<2;i++){
      wire(steps(28,t=>[10.22*s+.91*sin(2*tau*t),8.1+t*4.24+i*4.3,z]),.052)
      inlay.push(ellipsoid(10.22*s,10.22+i*4.3,z,.279,.337,.19,9))
    }
    for(const h of [6.33,11.53,15.23])inlay.push(ellipsoid(s*6.55,h,11.95,.21,.21,.15,8))
  }
  // The reverse is closed and engraved. Only the front is recessed.
  inlay.push(grid(40,8,(u,v)=>{
    const a=(u-.5)*2.31,r=v*5.56*(1-.211*exp(-sq((u-.5)/.04)))
    return [r*sin(a),10.47+r*cos(a),-11.48-.078*sin(48*u)]
  }))
  wire([[0,9.02,-11.49],[.1,10.42,-11.48],[0,11.29,-11.47]],.116)
  rigid('Filigree',join(inlay),gold,group)
}

export function build(){
  sculpt();comb();pin();bust();legs();arms();skirts();obi();hammer()
  saveSculta()
  for(const [name,{m,parts}] of groups){
    const mesh=new T.SkinnedMesh(join(parts),m)
    mesh.name=name
    mesh.bind(skeleton,new T.Matrix4())
    mesh.frustumCulled=false
    scene.add(mesh)
  }
  scene.updateMatrixWorld(true)
  const animations=clips(scene)
  return {scene,bones,paint,animations}
}
