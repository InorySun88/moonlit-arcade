import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,max,min,abs,lerp,exp,clamp,fade,grid,random} from './geometry.js'
import {comb} from './hizuki-hair.js'
const bell=t=>exp(-t*t),point3=V()
const rgb=h=>new T.Color(h).toArray()
const mix=(a,b,t,k=1)=>[lerp(a[0],b[0],t)*k,lerp(a[1],b[1],t)*k,lerp(a[2],b[2],t)*k]
const [wine,scarlet,petal,ruby,garnet,dusk,amber,honey,lemon,pearl,cream]=[
  0x260312,0xf30624,0xff4451,0xc40418,0x830516,0x762a12,0xdf7527,0xffbb4a,0xffed9c,0xffefe3,0xffda9a].map(rgb)
function surface(name,metalness,roughness){
  const m=new T.MeshStandardMaterial({vertexColors:true,metalness,roughness,side:T.DoubleSide})
  m.name='Hizuki · '+name
  return m
}
function dyed(g,c){
  const a=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<a.length;i+=3)a.set(c,i)
  g.setAttribute('color',new T.BufferAttribute(a,3))
  return g
}
// Sample the embroidery on its surface, preserving the corners of fan
// pleats and gold piping. Transport the cross-section along each seam.
export function filigree(path,r,n,sides){
  const points=Array.from({length:n+1},(_,i)=>V(...path(i/n)))
  const normal=V(),binormal=V(),tangent=V()
  const ring=Array.from({length:sides+1},(_,i)=>[cos(tau*i/sides),sin(tau*i/sides)])
  return grid(sides,n,(u,t)=>{
    const j=Math.round(n*t),p=points[j]
    if(!u){
      tangent.subVectors(points[min(n,j+1)],points[max(0,j-1)]).normalize()
      if(!j||abs(normal.dot(tangent))>.999)normal.set(0,abs(tangent.y)>.95?0:1,abs(tangent.y)>.95?1:0)
      binormal.crossVectors(tangent,normal).normalize()
      normal.crossVectors(binormal,tangent)
    }
    const [a,b]=ring[Math.round(sides*u)],h=r*a,w=r*b
    return [p.x+h*normal.x+w*binormal.x,p.y+h*normal.y+w*binormal.y,p.z+h*normal.z+w*binormal.z]
  },true)
}

function metalwork(c){
  const full=c.full
  const gold=surface('chased gold',.607,.288),enamel=surface('rose enamel',.13,.213)
  gold.emissive.set(0x472406)
  const add=c.add,beads=new Map(),bloom=surface('velvet rose',.056,.438)
  function bead(parent,x,y,z,r,color=honey,h=r,w=r,n=12,m=gold){
    const size=max(4,Math.round(n*(full?.436:.321)))
    if(!beads.has(size))beads.set(size,new T.SphereGeometry(1,size,max(2,Math.round(size*.49))))
    const gem=new T.BufferGeometry().copy(beads.get(size)).scale(r,h,w).translate(x,y,z)
    add(parent,m,dyed(gem,color))
  }
  function wire(parent,line,r,color=honey,n=18){
    const steps=max(4,Math.round(n*(full?.403:.204)))
    add(parent,gold,dyed(filigree(line,r,steps,full&&r>.034?4:3),color))
  }
  function drop(parent,x,y,z,size,lean=0){
    const form=(a,v,rim=0)=>{
      const w=(.571+rim)*max(0,sin(PI*v))**.631*(1.213-.993*v)
      return [x+size*(w*sin(a)+(1-v)*lean),y-(1-v)*1.982*size,z+w*size*cos(a)*.865]
    }
    add(parent,enamel,grid(full?16:8,full?14:7,(u,v)=>{
      const a=tau*(u-.5),glow=bell((v-.167)/.168)
      const k=.432*bell((abs(sin(a))-.779)/.181)
      const color=mix(mix(garnet,ruby,.211+.471*glow+.234*k),petal,glow*.592+k*.27)
      const glint=bell((a+.531)/.259)*bell((v-.357)/.14)+.932*bell((a-.763)/.126)*bell((v-.218)/.078)
      return [...form(a,v),u,v,...mix(color,pearl,glint)]
    },true))
    for(const side of [-1,1])wire(parent,t=>form(side*1.489,t,.017),.0237*size,cream,22)
    bead(parent,x,y,z,size*.115,lemon,size*.208,size*.118)
    bead(parent,x,y-.123*size,z,size*.176,honey,size*.08,size*.178)
    bead(parent,x+lean*.967*size,y-1.923*size,z,size*.079,honey,size*.096,size*.077)
    const shine=form(-.61,.39)
    bead(parent,...shine,.076*size,pearl,.138*size,.044*size,10,enamel)
  }
  function rose(parent,x,y,z,r,turn=0){
    bead(parent,x,y,z,.716*r,wine,.711*r,.388*r,23,bloom)
    for(let k=0;k<18;k++){
      const layer=k<6?0:k<11?1:k<15?2:3
      const angle=k*2.397+.539+turn
      const ring=[.926,.715,.492,.269][layer]
      const cup=[.501,.621,.766,.908][layer]
      const lift=.048*sin(k*1.792)
      const petalPoint=(u,v)=>{
        const q=2*u-1,w=max(0,sin(PI*u)),a=angle+q*(.842+.107*layer+.174*v)-.34*(1-v)
        const edge=(.044*sin(3.3*PI*u+k*1.523)+.077*bell((u-.416)/.173)-.023*bell((u-.57)/.082))*v*v
        const radius=ring*(.391+.653*v-.181*q*q*v)+edge+.062*sin(v*PI)
        const d=cup*(.236+.991*sin(v*PI*.702))+(w-.84)*.232+.076*cos(PI*2.32*u+k)*v+lift-.092*edge
        const val=clamp((v-.167)*.739+.441*w+.051*layer-.086)
        const rim=fade(v,.677,.997)*(.638+.312*cos(5.899*u+1.46*k))
        const paint=mix(mix(wine,scarlet,val*val),petal,rim)
        return [x+r*sin(a)*radius,y+r*cos(a)*radius,z+r*d,u,v,...paint]
      }
      add(parent,bloom,grid(full?11:6,full?6:3,petalPoint))
      if(k%5===1)wire(parent,t=>petalPoint(.189+.561*t,.993).slice(0,3),.011*r,amber,18)
    }
    for(let i=0;i<7;i++){
      const a=2.4*i,p=.076+.017*i
      bead(parent,x+sin(a)*r*p,y+cos(a)*r*p,z+r*(1.015-.029*i),r*.06,i%3?honey:lemon)
    }
  }
  return {bead,wire,drop,rose,enamel,gold}
}

export function scarletComb(c,s){
  const full=c.full
  const {joint,head,add}=c,k=c.hizukiGold??=metalwork(c)
  const {bead,wire,rose,drop,gold,enamel}=k
  const crest=joint(head,s*9.594+.167,168.529,2.796)
  crest.rotation.y=.397*s
  const point=(q,y,z)=>[q*s,y,z]
  for(let j=0;j<4;j++){
    const d=.078+.449*j,len=[5.728,5.811,5.972,6.035][j]
    const surface=(u,v)=>{
      const a=(u-.5)*tau,r=.693*max(.0001,sin(PI*v))**.849
      const f=r*sin(a),b=r*cos(a),edge=bell(f/.072)
      const h=lerp(.17,len,v)
      const z=b*.68+.243*sin(v*PI)-.779*v+.166*edge*sin(PI*v)
      const shine=clamp(.187+.679*max(0,cos(a))+.139*edge-.176*abs(sin(a)))
      const paint=mix(mix(dusk,honey,shine),lemon,.711*bell((sin(a)-.357)/.466)*fade(cos(a),-.2,.45)+.251*edge)
      return [...point(h*sin(d)+f*cos(d),h*cos(d)-f*sin(d),z),u,v,...paint]
    }
    add(crest,gold,grid(full?15:7,full?14:6,surface,true,s<0))
    wire(crest,t=>surface(.5,.204+.795*t).slice(0,3),.047,cream,25)
    wire(crest,t=>surface(.722,.114+.884*t).slice(0,3),.039,amber,19)
    // A chased rim and two curling veins on each side of the centre rib.
    if(full)for(const sign of [-1,1]){
      const face=(a,t)=>surface(.5+sign*a,t).slice(0,3)
      wire(crest,t=>face(.191-.042*t,.18+.808*t),.024,cream,32)
      wire(crest,t=>face(.118+.013*sin(5.2*t),.193+.774*t),.019,dusk,29)
      const stroke=(t,rise)=>face(.009+.111*sin(t*2.328)+rise,.172+.389*t)
      wire(crest,t=>stroke(t,.005),.017,amber,17)
      wire(crest,t=>stroke(t,-.005),.013,lemon,17)
      bead(crest,...face(.08,.406),.058,lemon,.062,.051,8)
    }
  }
  rose(crest,0,.062,.533,2.091,.24*s)
  for(let i=0;i<9;i++){
    const a=1.367+i*.209
    bead(crest,s*2.028*sin(a),1.883*cos(a),.431,.131,i%2?honey:pearl)
  }
  for(let j=0;j<3;j++){
    const x=s*(1.541+.611*j),y=-.991-.531*sin(j*2.64),z=.441-.267*j
    for(let i=0;i<5;i++){
      const t=i*tau/5
      bead(crest,x+.338*sin(t),y+.338*cos(t),z,.23,i%2?amber:cream,.25,.216)
    }
    bead(crest,x,y,z+.211,.294,ruby,.288,.245,12,enamel)
  }
  // The pose controller rotates this same hanging joint. Four wires have
  // separate lengths and separate sockets for the garnets.
  const stem=joint(crest,1.035*s,-1.256,.712)
  const chains=s===1?4:2
  for(let j=0;j<chains;j++){
    const [xEnd,len,zEnd]=(s>0?[[-1.351,6.459,-1.564],[.603,6.811,-1.681],[-.874,8.873,-2.006],[1.234,12.166,-2.279]]:
      [[-.505,8.176,-.243],[-2.127,11.633,-1.163]])[j]
    const line=t=>[lerp(s*(-.603+.579*(s<0?j:[0,2,1,3][j])),xEnd,t)+.097*sin(PI*t)*sin(5.91*t+j),
      .193-len*t,lerp(s>0?.349-.368*[0,2,1,3][j]:.45-.52*j,zEnd,t)+.118*sin(PI*t)]
    wire(stem,line,.078,cream,24)
    for(let i=0;i<5+j;i++){
      const a=(.18+.77*i/(4+j)),r=i%3===0?.214:.137
      bead(stem,...line(a),r,i%3===0?ruby:i%3===1?pearl:honey,r*1.348,r,10,i%3===0?enamel:gold)
      if(i%3===0)for(const k of [-1,1])bead(stem,...line(a+k*.277/len),.106,honey,.051,.103,9)
    }
    const [x,y,z]=line(1)
    wire(stem,t=>[x+.168*sin(t*tau),y-.184+.27*cos(t*tau),z],.032,honey,16)
    drop(stem,x,y-.48,z,1.111+.126*cos(j*2.697),s<0?-.68:-.542+.026*j)
  }
  // Twin flat streamers emerge from the flower over her left ear.
  if(s===1)for(let j=0;j<2;j++){
    const coords=j?[[0,0,-.771,.21,.058],[3.416,.29,-1.87,.461,.224],[6.886,-2.313,-3.651,.516,.038],
      [8.405,-8.139,-5.419,.461,.165],[7.914,-15.34,-6.331,.323,.121],[10.974,-23.224,-7.769,.487,.117],
      [13.124,-28.741,-8.631,.516,.137],[13.912,-33.713,-9.836,.013,.008]]:
      [[0,.218,-1.118,.291,.137],[3.502,1.272,-2.101,.548,.162],[7.721,-.691,-4.945,.542,.183],
      [9.991,-5.711,-7.591,.449,.211],[9.189,-12.191,-10.338,.362,.131],[6.181,-17.871,-12.541,.461,.139],
      [4.016,-24.103,-13.713,.423,.152],[5.511,-29.917,-15.491,.015,.014]]
    const steps=full?39:19,rows=comb(coords,steps,V(.12,1,.131))
    add(stem,enamel,grid(full?6:4,steps,(u,t)=>{
      const f=rows[Math.round(t*steps)],a=tau*(u-.5)+.51*sin(t*8+j)
      const p=point3.copy(f.p).addScaledVector(f.side,f.w*sin(a)).addScaledVector(f.out,f.h*cos(a))
      const shade=mix(garnet,scarlet,.49+.311*cos(a)+.177*sin(t*8+j))
      return [p.x,p.y,p.z,u,t,...mix(shade,petal,.486*abs(sin(a))**4)]
    },true,true))
  }
  return stem
}

export function scarletEar(c,ear,s){
  const full=c.full
  const velvet=surface('ear coat',.017,.764)
  const rnd=random(s+5152),chestnut=rgb(0x502129),dark=rgb(0x270e16),red=rgb(0xa73924)
  const pink=rgb(0xffdeec),lilac=rgb(0xce8890),white=rgb(0xfff8ff)
  // Keep the conch and every tuft on the same outward-facing ear.
  const profile=(x,y,z)=>[x,y,z*1.486-s*x*.939+1.694*fade(y,0,10.6)]
  const shell=(a,t)=>{
    const q=sin(a),b=cos(a),v=max(.001,1-t),h=sin(t*PI)
    const w=4.433*v**.879*(.875+.296*h)*(.59+.41*fade(t,0,.201))
    const x=s*(1.826*t-1.277*h)+q*w,y=-3.292+13.898*t
    const z=-1.259*t+(b<0?2.115*b:.333+.328*b+.973*bell((abs(q)-.793)/.189))*v**.862
    return [x,y,z]
  }
  c.add(ear,velvet,grid(full?29:18,full?21:11,(u,t)=>{
    const a=tau*(u-.5),v=cos(a),w=sin(a)
    const edge=bell((abs(w)-.815)/.176)
    const g=clamp(.29+.258*v-.461*edge+.146*cos(a*71+t*4))
    const coat=mix(mix(chestnut,dark,g),red,.445*edge+.183*bell((t-.891)/.097))
    return [...profile(...shell(a,t)),u,t,...coat]
  },true))
  function fur(points,base,end,n=18){
    n=max(5,Math.round(n*(full?.481:.326)))
    const rows=comb(points,n)
    c.add(ear,velvet,grid(full?4:3,n,(u,t)=>{
      const f=rows[Math.round(t*n)],a=(u-.5)*tau
      const p=point3.copy(f.p).addScaledVector(f.side,f.w*sin(a)).addScaledVector(f.out,f.h*cos(a))
      const k=.917+.121*cos(3*a+t*2.2)+.056*sin(7*a+.734*t)
      return [...profile(p.x,p.y,p.z),u,t,...mix(base,end,fade(t,.073,.66),k)]
    },true,true))
  }
  for(const sign of [-1,1])for(let j=0;j<13;j++){
    const a=sign*(.723+.047*j),f=.428+.522*rnd(),o=.1+.212*rnd()
    const line=[.11,.36,.691,1].map((t,i)=>{
      const h=lerp(o,f,t)
      const [x,y,z]=shell(a+sign*(t*.156-.103),h)
      const w=.024+.054*rnd()
      return [x+sign*.131*t*t,y,z+.063+.081*sin(PI*t),i===3?.008:w,i===3?.003:w*.831]
    })
    if(j%(full?3:6)===0)fur(line,dark,j%4===1?red:j%3===1?chestnut:dark)
  }
  for(let j=0;j<46;j++){
    const k=j/45,q=2*k-1,f=abs(q),o=rnd()
    const a=1.947*q-.86*s,span=4.361+o*2.003-1.215*f+.486*cos(j*2.111)
    const w=(.121+.245*rnd())*(j%4===0?.324:1),drift=.477*s+.47*sin(j*.72)-.079*q
    const p=[a,-.964,.729,.071,.05]
    const line=[p,[a*.958+drift*.21,span*.333,1.138+.091*o,w, w*.663],
      [a*.888+drift*.439,span*.57,.974-.193*f,w*.613,w*.537],
      [a*.791+drift*.878,span*.755,.547-.13*f,w*.379,w*.327],
      [a*.526+drift*1.441,span-.713,.174+.125*o,.008,.007]]
    if(j%(full?2:3)===0){
      const rose=j%(full?3:9)===0
      fur(line,rose?pink:lilac,rose?pink:white,24)
    }
  }
  for(const sign of [-1,1])for(let j=0;j<34;j++){
    const height=.16+.733*(j/34),length=min(.996-height,.088+.081*rnd())
    const lean=rnd(),radius=.033+.052*rnd(),angle=sign*(1.189+.433*lean)
    const line=[0,.28,.653,1].map((t,i)=>{
      const [x,y,z]=shell(angle-sign*.273*t,height+t*length)
      const w=i===3?.003:radius*(1.31-t)
      return [x+sign*(.073+.163*lean)*t*t,y+.051*t,z+.027*t,w,w*.729]
    })
    if(j%(full?4:10)===0)fur(line,j%3?dark:chestnut,j%5?chestnut:red,12)
  }
}
