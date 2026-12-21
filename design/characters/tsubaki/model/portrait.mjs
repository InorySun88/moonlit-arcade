import {V,sin,cos,PI,tau,exp,sqrt,abs,lerp,fade,clamp,random,sample,grid,ellipsoid,join} from '../../../../dist/geometry.js'
import {material,part,bead,line,trim,sweep,morph,head,limbs,drop,series,sq,sides,unit,skin,gold,brass,edge,pearl} from './rig.mjs'
import {cast,lathe} from './sculta.mjs'

const face=material('Wine_eyes',0xfffbff,.87,0,'face'),
  ink=material('Lashes',0x37131f,.6), blush=material('Helix',0xebacaa,.81),
  hair=material('Black_plum',0xb7cfff,.49,.025,'hair',true),
  root=material('Underlayer',0x29172a,.58), silk=material('Flyaway',0x4a2940,.53)
const rand=random(30817)

// V01 / V02 landmarks. The chin tucks up into the mandible behind the profile.
// y, half width, front, occiput, texel row, half UV span
const skull=[
 [158.05,.025,5.86,5.79,1224,1],[158.32,.96,6.15,3.5,1198,63],
 [159.1,2.39,6.19,.35,1124,158],[160.2,3.97,6.34,-3.04,1024,262],
 [161.12,4.91,6.57,-5.3,944,327],[162.31,5.68,6.76,-7.1,846,381],
 [163.22,6.11,7,-8.11,773,414],[164.83,6.68,7.39,-9.36,646,451],
 [166.25,6.92,7.43,-9.97,534,491],[167.4,7.03,7.65,-10.14,439,493],
 [168.93,6.99,7.95,-10.19,315,478],[170.53,6.81,7.95,-9.91,189,467],
 [172.09,6.49,7.36,-9.21,128,439],[173.84,5.95,6.08,-8.24,96,367],
 [175.84,4.4,3.65,-6.35,65,316],[177.38,1.72,.61,-3.33,46,129],
 [177.67,.018,-1.33,-1.38,41,2]]
const lid=[[100,563,564],[123,547,565],[161,524,570],[205,506,575],
  [256,499,579],[309,500,577],[358,507,565],[401,511,542],[429,511,516],[464,501,502]]
function facePoint(a,y,shut){
  const [w,front,back,py,pw]=sample(skull,y),r=sin(a),c=cos(a),dx=r*pw
  let h=y
  if(shut&&c>.25&&abs(dx)>98&&abs(dx)<466&&py>431&&py<611){
    const [top,low]=sample(lid,abs(dx))
    const close=(low-top)*fade(abs(dx),105,156)*fade(abs(dx),451,389)
    h-=close*.0121*clamp((py-431)/(top-431))*clamp((low-py)/(low-top))
  }
  const x=w*r,q=abs(x),center=(front+back)*.5
  let z=center+(front-center)*(c>0?c**.69:c)
  if(c>0){
    const bump=(x,y,w,d)=>exp(-sq((q-x)/w)-sq((h-y)/d))
    const nose=.87*bump(0,163,.65,1.23)+.65*bump(0,162.76,.55,.52)
      +.29*bump(0,164.69,.83,1.83)+.16*bump(.59,162.62,.32,.31)
    const mouth=.19*bump(0,161.29,1.17,.18)+.214*bump(0,160.96,1.16,.23)
      -.084*bump(0,161.14,1.24,.09)-.072*bump(0,160.52,1.17,.26)
    const cheek=.31*bump(4.06,164.29,2.36,1.85)-.57*bump(3.5,166.5,2.56,1.21)
      +.34*bump(3.51,166.23,1.85,.82)+.14*bump(3.1,167.84,2.65,.7)
    z+=(nose+mouth+cheek)*fade(c,.11,.53)
  }
  const lift=3.51*fade(z,5.26,-6.58)*fade(h,165,160)
  return [x,h+lift,z,(627+dx*fade(c,-.6,-.13))/1254,(py-32*fade(h,159.7,158.1))/1254]
}
const pY=t=>sample([[0,158.05],[.25,162],[.62,167.6],[.77,170.72],[1,177.67]],t)[0]
function visage(shut){
  const g=grid(160,151,(u,v)=>facePoint((u-.5)*tau,pY(v),shut),true)
  const {position:p,normal:n}=g.attributes
  for(let i=0;i<p.count;i++){
    const [x,y,z]=V().fromBufferAttribute(p,i).toArray()
    if(z<1)continue
    const q=V().fromBufferAttribute(n,i).lerp(unit(.087*x,.051*(y-166),1),.5*fade(z,1.5,5.5)).normalize()
    n.setXYZ(i,q.x,q.y,q.z)
  }
  return g
}
function lashes(shut){
  const pieces=[]
  for(const s of sides){
    const rim=t=>{
      const dx=lerp(132,458,t),py=sample(lid,dx)[0]+6
      const y=166.25+(534-py)/81
      const a=Math.asin(s*dx/sample(skull,y)[4])
      const [x,h,z]=facePoint(a,y,shut)
      return [x,h,z+.012+.09*t**3]
    }
    pieces.push(sweep(series(14,t=>[...rim(t),.006+.064*sin(PI*t)**.6,.01+.087*t*sin(PI*t)]),[0,1,0],6,28))
    for(let j=0;j<7;j++){
      const t=.54+j*.061,[x,h,z]=rim(t),k=.14+j*.033
      pieces.push(sweep([[x,h,z,.045],[x+s*k*.45,h+.062,z+.126,.028],[x+s*k,h+k*.67,z+.21,.004]],[0,1,0],5,6))
    }
  }
  return join(pieces)
}
function ears(){
  for(const s of sides){
    const ear=(a,t)=>{
      const y=164.2+t*(2.19*sin(a)+.31*sin(2*a))
      const x=6.9+t*(.85*cos(a)+.41*sin(a))
      const z=.34+t*(1.11*cos(a)-.26*sin(a))+.37*(1-t*t)
      return [s*x,y,z]
    }
    part('Ear',ellipsoid(s*6.85,164.16,.27,.97,2.05,1.06,22),skin,head)
    part('Ear',grid(32,9,(u,t)=>ear(tau*u,t),true),blush,head)
    trim('Ear',a=>ear(a,.94),.17,skin,head,40)
    line('Ear',series(15,t=>ear(lerp(-.66,2.47,t),.57)),.119,skin,head)
    bead('Ear',[s*6.94,162.4,.86],.43,skin,head,.52,.39)
  }
  const x=-7.04,z=1.3
  bead('Stud',[x,162.49,z],.305,gold,head)
  trim('Stud',a=>[x+.225*sin(a),162.02+.36*cos(a),z],.063,edge,drop,24)
  line('Stud',[[x,161.7,z],[x,160.46,z],[x,159,z]],.054,gold,drop)
  for(let i=0;i<=3;i++)bead('Stud',[x,161.67-i*.49,z],.101,edge,drop)
  const shape=[[156.17,.023],[156.24,.24],[156.53,.48],[156.82,.51],[157.54,.32],[158.56,.108],[158.94,.092]]
  part('Teardrop',cast('earDrop',lathe(shape,24),gold,{at:' | move(-7.04,-1.3,0)'}).translate(x,0,z),gold,drop)
  for(const s of sides)line('Stud',[[x,159.79,z],[x+s*.34,158.39,z],[x+s*.82,156.71,z],[x+s*.64,156.08,z],[x,155.8,z]],.075,edge,drop)
  bead('Stud',[x,159.76,z],.173,gold,drop)
  bead('Stud',[x,156.7,z+.438],.208,pearl,drop,.294,.098)
}

function lock(path,axis=[1,0,0],twist=0,strength=1,b=head,n=27){
  const W=Math.max(...path.map(p=>p[3])),start=.16+rand()*.68,end=.7+.23*rand()
  const g=sweep(path.map(([x,y,z,w,d=w*.38])=>[x,y,z,w,d]),axis,W<.22?6:W<1?9:14,n,twist,(a,t)=>{
    const f=sin(a),tone=strength*(.69+.31*(1-f**4))*(.67+.33*fade(t,0,.245))*(1+.25*exp(-sq((t-.32)/.07)))
    return [start+f*Math.min(.148,W*.061),.028+t*end,clamp(tone),clamp(tone),clamp(tone)]
  })
  part('Coiffure',g,hair,b)
}
function coiffure(){
  // Polar axis ends at the tie. Flow lines fan across the skull and meet
  // again behind the left ear, including below the occipital ridge.
  const tie=unit(.266,-.35,-.91),side=unit(.91,0,.266),vertical=V().crossVectors(side,tie)
  function cap(a,t,r=0){
    const c=cos(a),start=1.065-.761*c+.22*fade(c,-.56,-1)
    const phi=lerp(start,PI,t)
    const b=a+.48*sin(t*PI*.93)+.21*sin(2*a)*sin(t*PI)
    const dir=tie.clone().multiplyScalar(-cos(phi)).addScaledVector(side,sin(b)*sin(phi)).addScaledVector(vertical,cos(b)*sin(phi))
    const d=r+.147*sin(17*a+.41*sin(5*a))*sin(t*PI)**.62
    return [dir.x*(8.43+d),167.81+dir.y*(10.97+d),-1.89+dir.z*(11.27+d),(a/tau+.5)*3,t]
  }
  part('Scalp',grid(140,52,(u,t)=>cap((u-.5)*tau,t),true,true),hair,head)
  for(let j=0;j<22;j++){
    const a=-PI+(j+.63)*tau/22
    const path=series(13,t=>{
      const [x,y,z]=cap(a,t,.04)
      const w=.17+1.57*sin(t*PI)**.64
      return [x,y,z,w,.12+.24*w]
    })
    const [x,y,z]=cap(a,.48),[x1,y1,z1]=cap(a+.01,.48)
    lock(path,[x1-x,y1-y,z1-z],.27,.84+rand()*.27,head,40)
  }
  for(const s of sides){
    part('Temples',sweep([[s*1.43,173.6,5.77,2.31,1.39],[s*4.38,173.1,5.88,2.62,1.91],
      [s*6.29,170.93,4.74,2.73,1.79],[s*7,167.47,2.33,3.4,1.01],[s*7.12,165.4,1.26,1.64,.58]],[0,0,1],14,28),root,head)
    lock([[s*1.8,175.23,5.69,1.84],[s*4.87,175.27,3.56,2.36],[s*7.93,171.59,.85,1.8],[s*8.4,167.83,-2.84,1.38],[s*6.49,164.38,-8.16,1.07],[3.8,163,-12.56,.25]],[0,1,0],.63*s,.96)
  }
  part('Temples',ellipsoid(1.04,173.73,6.11,2.59,1.92,1.84,18),root,head)
  // Sweep the sections above each ear towards the clasp, leaving the lobes clear.
  for(const s of sides){
    for(let j=0;j<4;j++){
      const d=j*.88,h=j*.54
      lock([[s*(5.3+.4*j),172.8-h,5.6-d,.66],[s*(7.44+.14*j),168.36-h,3.18-d,1.41],
        [s*(8.15-.09*j),166.12-h,.1-d,1.6],[s*(7.84-.12*j),165.17-h*1.44,-4.36-d,1.72],
        [s*5.84,164.63-h*1.49,-8.3-.48*d,1.37],[s*2.93,163-h,-10.82,.72],[3.71,162.28-h,-11.23,.09]],[0,1,0],-.53*s,1.16-j*.09)
    }
    lock([[s*6.05,165.35,4.03,.91],[s*6.11,162,3.11,.62],[s*4.71,157,1.91,.42],[s*4.62,154.67,2.84,.37],
      [s*5.26,152.67,5.24,.32],[s*5.93,150.13,8.32,.265],[s*5.48,147.98,10.23,.148],[s*4.69,146.55,11.39,.008]],[1,0,0],.49*s,1.28,limbs[s].curl)
    line('Fray',[[s*6.54,163.9,3.26],[s*5.1,157,2.23],[s*5.28,153.8,4.24],[s*6.53,150.14,8.45],[s*5.84,147.49,10.75]],.028,silk,limbs[s].curl,4,23)
    lock([[s*6.39,169.14,4.45,.58],[s*6.84,165.45,4.17,.65],[s*6.49,163.9,4.11,.301],[s*5.36,162.78,4.52,.006]])
  }
  // The long side of the fringe breaks above the right eye.
  const fringe=[
    [[1.55,175.99,5.46,1.42],[-.42,177.19,5.62,1.45],[-4.63,175.44,5.93,1.96],[-7.14,171.65,4.77,1.86],[-8.18,167.03,2.67,1.27],[-8.26,164.76,-1.31,.77],[-6.74,163.6,-5.22,.05]],
    [[1.44,175.51,6.02,.51],[-.25,175.93,7.35,1.46],[-3.3,174.12,8.49,1.81],[-5.83,170.36,7.73,1.57],[-7.35,166.94,5.59,1.06],[-8.61,165.13,2.63,.49],[-8.38,165.1,.7,.007]],
    [[1.69,174.22,6.94,.33],[-.21,174.93,8.19,1.09],[-2.43,173.22,9.15,1.5],[-4.31,170.16,8.77,1.1],[-5.9,167.42,6.9,.72],[-7.51,166.13,4.54,.23],[-8.03,166.4,3.23,.02]],
    [[1.43,173.26,7.31,.55],[.33,173.71,8.26,.79],[-.78,172.36,9.12,.81],[-1.32,170.33,9.14,.48],[-1.14,168.13,8.47,.24],[-.34,166.79,7.97,.01]],
    [[1.48,175.97,5.69,1.42],[3.36,176.15,5.59,1.55],[6.06,173.86,5.19,1.69],[7.71,169.39,4.84,1.52],[8.52,166.92,2.45,.91],[7.91,165.17,-1.76,.06]],
    [[1.32,174.8,6.32,.47],[2.71,175.2,7.46,1.07],[4.64,173.28,8.33,1.31],[5.85,170.27,7.36,.91],[6.97,166.1,4.82,.53],[6.83,164.32,3.35,.03]],
    [[1.51,173.14,7.12,.67],[2.62,174.24,7.87,.74],[3.9,172.73,8.83,.78],[4.43,170.88,8.8,.55],[4.31,168.86,8.12,.26],[3.84,167.09,7.4,.012]]
  ]
  fringe.forEach((p,i)=>{
    lock(p,[1,0,0],i<4?.29:-.31,1.44,head,40)
    for(let j=0;j<2;j++)lock(p.map(([x,y,z,w],k)=>[x+(j?-.63:.77)*w,y+.11,z+w*.29,k===p.length-1?.005:.064,.042]),[1,0,0],0,1.61,head,34)
  })
  for(const s of sides)for(let j=0;j<3;j++){
    const d=j*.28
    line('Fray',[[s*3.57,178.3-d,-1.33],[s*(7.7+d),174.03-d,-3.86],[s*(8.27+d),168.58-d,-4.65],[s*(8.42+d),165.47-d,-3.94],[s*5.84,162.18-d,-8.37]],.028+j*.006,j===2?root:silk,head,5,38)
  }
  chignon()
}
function chignon(){
  const center=V(8.03,160.36,-9.51),normal=unit(.67,-.18,-.74),axis=unit(.74,0,.67),up=V().crossVectors(axis,normal)
  part('Chignon',ellipsoid(...center.toArray(),4.62,4.89,4.8,32),root,head)
  for(let i=0;i<11;i++){
    const path=series(14,t=>{
      const a=tau*i/11+t*2.28,d=.21+t*3.05,w=.24+1.39*sin(t*PI)**.62
      const p=center.clone().addScaledVector(axis,5.14*sin(d)*cos(a)).addScaledVector(up,4.96*sin(d)*sin(a)).addScaledVector(normal,4.53*cos(d))
      return [...p.toArray(),w,w*.56]
    })
    lock(path,normal.toArray(),1.31,1.06+rand()*.4,head,38)
    if(i%2)line('Fray',path.map(([x,y,z])=>[x+.46,y-.56,z-.39]),.041,silk,head,5,36)
  }
  lock([[6.9,165.93,-4.04,1.34],[8.66,164.03,-5.44,1.57],[9.13,160.13,-4.97,1.91],[7.22,157.11,-6.48,1.26],[5,156.46,-9.21,.61]],[1,0,0],1.2,1.2)
  for(let i=0;i<4;i++)line('Fray',[[8.64,165.55,-8.43],[12.97+i*.18,162.81,-8.72],[12.24+i*.22,157.04,-10.23],[8.33,154.62-i*.12,-10.81],[4.98,155.92,-11.62]],.037,i%2?silk:root,head,5,36)
}

function flower(){
  const base=V(8.48,170.26,6.25),n=unit(.49,.12,.89),x=unit(.89,0,-.49),up=V().crossVectors(n,x)
  const point=(a,r,t,h)=>base.clone().addScaledVector(x,r*cos(a)-t*sin(a)).addScaledVector(up,r*sin(a)+t*cos(a)).addScaledVector(n,h).toArray()
  part('Calyx',sweep([[...point(0,0,0,-3.67),.3],[...point(0,0,0,-.84),.82],[...point(0,0,0,.38),1.45],[...point(0,0,0,.88),.96]],x.toArray(),16,16),brass,head)
  bead('Sepals',point(0,0,0,.41),1.17,pearl,head,1.28,.756)
  for(let j=0;j<4;j++){
    const count=7-j
    for(let i=0;i<count;i++){
      const theta=(i*.98+.07*rand())*tau/count+j*1.58,L=3.57-j*.59+rand()*.16
      part('Winter_rose',grid(12,15,(u,v)=>{
        const f=2*u-1,r=.23+v*(L-.59*f*f-.12*cos(f*PI*3)*v**3)
        const t=f*(1.73-.23*j)*sin(PI*.739*v)**.88
        const h=.36+.38*j+v*(.39+j*.37)+.26*v**6+.27*f*f*v+.12*sin(theta*3+3*f)*v*v
        const c=(.4+.58*fade(v,.04,.96))*(.88+.12*f*f)
        return [...point(theta,r,t,h),u,v,c,c*(.52+.456*v),c*(.58+.39*v)]
      },false,true),pearl,head)
    }
  }
  bead('Winter_rose',point(0,0,0,2.05),.79,gold,head,.82,.87)
  for(let j=0;j<32;j++){
    const a=j*2.4,r=.95*sqrt(j/32),p=point(a,r,0,3.02-.56*r*r+.21*rand())
    line('Filaments',[point(a,r*.47,0,1.44),p],.043,gold,head,5,2)
    bead('Pollen',p,.096,j%3?edge:gold,head,.132,.103,8)
  }
  for(const [a,l] of [[1.57,4.43],[1.99,4.87],[2.24,4.21],[-1.39,4.64],[-1.07,4.46]]){
    const tip=point(a,l,0,.62)
    line('Pins',[point(a,-.3,0,-2.55),point(a,2.2,0,.07),tip],.093,brass,head)
    if(a>0)bead('Pins',tip,.401,gold,head,.587,.421,16)
    else part('Pins',sweep([[...point(a,2.2,0,.01),.124],[...point(a,3.4,0,.63),.59,.17],[...tip,.013]],[1,0,0],10,16),gold,head)
    if(a>0)bead('Pins',point(a,l+.56,0,.66),.137,edge,head)
  }
}
export function portrait(){
  part('Face',morph(visage(false),visage(true),'Blink'),face,head)
  part('Lid',morph(lashes(false),lashes(true),'Blink'),ink,head)
  ears()
  coiffure()
  flower()
}
