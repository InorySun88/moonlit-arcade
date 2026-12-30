import * as T from './vendor/three.js'
import {V,fade,lerp,clamp,tau,random} from './geometry.js'

const gold=[1,.45,.086],ice=[.065,.55,1],lilac=[.52,.29,1],rose=[1,.164,.48],pearl=[.73,.9,1]
const steel=[gold,ice]
const palette=[steel,[[1,.31,.22],lilac],[[.97,.57,.14],[.05,.94,1]],[rose,[.34,.58,1]],[rose,lilac],[gold,[.22,.4,1]]]
const vertexShader=`
attribute vec4 paint;
varying vec4 tone;
varying vec2 st;
void main(){
 tone=paint;st=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`
const fragmentShader=`
varying vec4 tone;
varying vec2 st;
void main(){
 float x=abs(st.x),type=st.y;
 float core=exp(-x*20.),hot=exp(-x*5.3),skirt=(1.-x)*(1.-x);
 float ink=.08*hot;
 vec3 c=tone.rgb;
 if(type<.5){
   float thread=exp(-abs(st.x-.47)*64.);
   c*=1.23*hot+.26*skirt+.36*thread;
   c+=vec3(1.,.96,.99)*(.96*core+.09*thread);
 }else if(type<1.5){
   float z=.5+.5*st.x;
   float tip=exp(-abs(z-.948)*44.);
   c*=.31*z*z+.93*tip+.35*exp(-abs(z-.78)*72.)+.085*z*(1.+cos(z*61.));
   c+=vec3(.69,.75,.79)*tip;
   c*=1.-smoothstep(.95,1.,z);
   ink=.16*z*z;
 }else if(type<2.5){
   float filament=exp(-abs(x-.43)*55.);
   float beam=exp(-x*x*12.);
   c*=.56*skirt+1.21*beam+.33*filament;
   c+=vec3(.98,.96,.9)*exp(-x*x*210.);
   ink=.86*beam+.14*skirt;
 }else if(type<3.5){
   c=(c+.32)*skirt;
 }else if(type>4.5){
   c=mix(c,vec3(1.,.84,.62),pow(x,3.))*(.64+.24*st.x);
   ink=.98;
 }else{
   c*=.42*skirt;
   ink=.0;
 }
 gl_FragColor=vec4(c*tone.a,min(.965,ink*tone.a));
}`

// All effects are evaluated at the requested time, including the tails of earlier strikes.
// Each pair forms a slice of a ribbon. Unconnected strokes share one indexed draw.
export function slashes(scene,figures,blades,hits){
 const g=new T.BufferGeometry(),capacity=32768
 const attribute=(name,n,buf=new Float32Array(capacity*n))=>{
  const a=new T.BufferAttribute(buf,n).setUsage(T.DynamicDrawUsage)
  if(name)g.setAttribute(name,a);else g.setIndex(a)
  return a
 }
 const position=attribute('position',3),uv=attribute('uv',2),paint=attribute('paint',4)
 const index=attribute('',1,new Uint16Array(capacity*3))
 const mesh=new T.Mesh(g,new T.ShaderMaterial({
  vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor
 }))
 mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=12;scene.add(mesh)
 let n=0,m=0
 function pair(a,b,c,energy,type,first){
  if(!first){
   index.array[m++]=n-2;index.array[m++]=n-1;index.array[m++]=n
   index.array[m++]=n;index.array[m++]=n-1;index.array[m++]=n+1
  }
  position.setXYZ(n,a.x,a.y,a.z);position.setXYZ(n+1,b.x,b.y,b.z)
  uv.setXY(n,-1,type);uv.setXY(n+1,1,type)
  paint.setXYZW(n++,c[0],c[1],c[2],energy)
  paint.setXYZW(n++,c[0],c[1],c[2],energy)
 }
 const right=V(),up=V(),normal=V(),prev=V(),dir=V(),side=V(),a=V(),b=V()
 const path=Array.from({length:97},()=>V())
 function slice(p,v,w,c,power,type,first){
  pair(a.copy(p).addScaledVector(v,-w),b.copy(p).addScaledVector(v,w),c,power,type,first)
 }
 function sweep(steps,width,color,power,type,tail=false){
  for(let j=0;j<=steps;j++){
   const u=j/steps,p=path[j]
   dir.copy(path[Math.min(steps,j+1)]).sub(path[Math.max(0,j-1)])
   side.crossVectors(normal,dir).normalize()
   if(j&&prev.dot(side)<0)side.negate()
   if(side.lengthSq()<.5)side.copy(j?prev:up)
   prev.copy(side)
   const envelope=tail?1-u:4*u*(1-u)
   slice(p,side,width*(.08+.92*Math.sqrt(envelope)),color,power*envelope,type,!j)
  }
 }
 const start=V(),end=V()
 function streak(p,v,size,w,c,power,type=3){
  side.crossVectors(normal,v).normalize()
  slice(start.copy(p).addScaledVector(v,-size),side,w*.1,c,0,type,true)
  slice(p,side,w,c,power,type,false)
  slice(end.copy(p).addScaledVector(v,size),side,w*.1,c,0,type,false)
 }
 function star(p,r,c,power){
  streak(p,right,r,r*.089,c,power)
  streak(p,up,r*.58,r*.076,c,power)
  streak(p,right,r*.57,r*.54,c,power,4)
 }
 const point=V(),heel=V(),tip=V(),v=V(),axis=V(),bend=V()
 function edges(f){
  for(let i=0;i<figures.length;i++){
   const figure=figures[i],alpha=figure.opacity.value
   if(!alpha)continue
   for(let k=0;k<2;k++){
    const blade=blades[k]
    if(!i&&f>blade.start&&f<blade.end)continue
    const first=10+6*k,color=palette[i][k]
    const since=f>=blade.end?blade.end:80
    const span=Math.min(f-since,f<314?4.67:3.9)
    const period=fade(f,80,86)*fade(f,325,313)+fade(f,365,377)*fade(f,400,393)+fade(f,487,490)*fade(f,571,562)
    if(period<=0)continue
    figure.point(f,first+3,point)
    const length=figure.point(f-span,first+3,tip).distanceTo(point)
    const power=alpha*period*fade(length,.14,.95)
    if(power<.016)continue
    for(let j=0;j<=24;j++){
     const u=j/24,t=f-span*u
     figure.point(t,first,heel)
     figure.point(t,first+3,tip)
     tip.lerp(heel,-.18+.09*u)
     path[j].copy(tip).lerp(heel,.052)
     pair(heel,tip,color,power*(1-u)**1.52*.84,1,!j)
    }
    sweep(24,.073,color,power*.8,0,true)
   }
  }
 }
 const rng=random(771),spray=Array.from({length:239},()=>{
  const d=V(rng()-.5,rng()-.5,rng()-.5).normalize()
  return [d,.2+.8*rng(),.43+.57*rng(),rng()]
 })
 const pos=V(),flat=V(0,0,1),east=V(1,0,0)
 function sparks(center,count,offset,u,r,c,strength){
  for(let i=0;i<count;i++){
   const [d,w,l,z]=spray[(offset+i)%spray.length],t=u/l
   if(t<0||t>=1)continue
   pos.copy(center).addScaledVector(d,r*w*(1-(1-t)**2))
   pos.y-=.22*r*u*u
   const size=r*(.018+.135*z)*(1-t)
   streak(pos,d,size,.011*r*l,z<.38?pearl:c,strength*fade(t,1,.21))
  }
 }
 function ring(center,x,y,r,w,angle,c,k){
  for(let j=0;j<=96;j++){
   const u=tau*j/96+angle
   path[j].copy(center).addScaledVector(x,r*Math.cos(u)).addScaledVector(y,r*Math.sin(u))
  }
  sweep(96,w,c,k,0)
 }
 function speed(f){
  if(f>328&&f<521)return
  const split=fade(f,80,85)*fade(f,103,92)
  const rise=fade(f,107,122)*fade(f,331,310)
  const gather=fade(f,520,527)*fade(f,542,530)+fade(f,546,558)*fade(f,576,566)
  if(!(rise+split+gather))return
  for(let i=0;i<6;i++){
   const body=figures[i],c=palette[i][1]
   const power=rise+split+(i?gather:0)
   if(!power)continue
   const span=f<110?10:f>500?10:5.9
   const distance=body.point(f,22,point).distanceTo(body.point(f-span,22,tip))
   const gain=power*fade(distance,.14,1.4)
   if(gain<.01)continue
   for(let j=0;j<=32;j++){
    const u=j/32,t=f-span*u
    body.point(t,22,path[j])
    path[j].y+=.086
   }
   sweep(32,.42,c,gain*(gather?.89:.36),4,true)
   for(let k=0;k<2;k++){
    for(let j=0;j<=32;j++){
     const z=j/32
     path[j].addScaledVector(up,(k?-.57:.26)*Math.sin(z*3.14+.36))
    }
    sweep(32,gather?.083:.049,palette[i][k],gain*(gather?1.21:.53),0,true)
   }
   if(gather)star(path[0],.31,c,gain*1.57)
  }
 }
 function cut(f,h,id,height){
  const [at,i,k,x,y,z,dx,dy,dz]=h,age=f-at,launch=id===0
  const life=launch?14:9.5
  if(age<-.85||age>life)return
  const color=palette[i][k]
  const tail=clamp(age/life)
  const power=fade(age,-.85,.275)*fade(age,life,life*.12)
  const burst=fade(age,-.85,launch?6:2.42)
  point.set(x,y,z)
  axis.set(dx,dy,dz)
  if(launch){
   axis.set(-.024,1,.072).normalize()
   point.addScaledVector(normal,.74)
   point.y+=.54*height
  }else{
   // The cut carries through the stone to the far side as the next body arrives.
   const dot=axis.dot(normal)
   axis.addScaledVector(normal,-.82*dot)
   if(Math.abs(dot)>.8)axis.addScaledVector(right,k?.37:-.37)
   axis.normalize()
   point.addScaledVector(normal,.51*burst)
  }
  bend.crossVectors(normal,axis).normalize()
  const radius=launch?2.98:2.03+.26*Math.sin(1.34*id)+.64*tail
  for(let j=0;j<=24;j++){
   const u=j/24,t=lerp(-.96,1.19,u*(.38+.62*burst))
   path[j].copy(point).addScaledVector(axis,radius*(t+tail*.38)).addScaledVector(bend,(k?1:-1)*t*t*(launch?.49:.21))
   path[j].y+=launch?burst*.18:.122*Math.max(age,0)
  }
  const accent=launch||id%4===1
  sweep(24,accent?.28:.175,color,power*(accent?1.44:1.16),0)
  if(accent){
   sweep(24,.56,color,power*.62,4)
   for(let j=0;j<=24;j++)path[j].addScaledVector(bend,.21-.24*j/24)
   sweep(24,.042,pearl,power*.92,0)
  }
  star(point,launch?1.31:.61,color,power*1.48)
  sparks(point,launch?72:13,29*id,age/(life+1),launch?2.61:1.62,color,1.8)
  if(launch){
   point.set(0,.012,5)
   ring(point,east,flat,.27+3.65*(1-(1-tail)**2),.225,.32,ice,power)
   ring(point,east,flat,.15+2.56*(1-(1-tail)**2),.084,3.1,gold,power)
  }
 }
 const moon=V(0,48.61,5),hand=V()
 function comets(f){
  for(const [k,b] of blades.entries()){
   const t=f-2.5*k,c=steel[k]
   if(t<380||t>504)continue
   const power=fade(t,386,392)*fade(t,499,490)
   const span=12.8+8.9*fade(t,399,432)-12*fade(t,451,478)
   const radius=.087+.16*fade(t,393,407)+.095*fade(t,432,443)-.236*fade(t,455,486)
   for(let j=0;j<=64;j++)b.point(f-j*span/64,path[j])
   b.point(f,hand)
   sweep(64,radius*2.15,c,power*.86,4,true)
   sweep(64,radius,c,power,2,true)
   for(let j=0;j<=64;j++){
    const u=j/64,q=12.6*u+t*.24
    path[j].addScaledVector(up,Math.sin(q)*radius*u*2.6).addScaledVector(right,Math.cos(q)*radius*u*2.6)
   }
   sweep(64,radius*.28,c,power*1.4,0,true)
   star(hand,1.98*radius,c,power*2.2)
   for(let j=0;j<26;j++){
    const [d,w,l,z]=spray[33*k+j],u=(.064*t+z)%1
    b.point(f-span*u,pos).addScaledVector(d,radius*(.5+u*2)*w)
    streak(pos,d,radius*.33*l,radius*.086,c,power*fade(u,1,.27)*1.96)
   }
   if(t<394||t>484){
    const age=t-(t<394?387:490),shine=fade(age,-5,0)*fade(age,10,.25)
    star(hand,.42,c,shine*2.41)
    if(age>=0)sparks(hand,49,k*39,age/13,.67,c,1.8)
   }
   if(t>=440&&t<457){
    // A held crossing cut remains visible through both exits.
    const age=t-443,hit=fade(age,-2.6,.1)*fade(age,14,5)
    const reach=fade(age,-.9,3.45)
    const sign=k?-1:1
    for(let j=0;j<=16;j++){
     const u=lerp(-1.15,1.22*reach,j/16)
     path[j].copy(moon).addScaledVector(normal,.84).addScaledVector(right,-3.96*sign*u).addScaledVector(up,2.6*u)
    }
    sweep(16,.234,c,hit,2)
    sweep(16,.8,c,hit*.81,4)
    if(age>=0)sparks(moon,83,k*71,age/14,2.6,c,2.8)
   }
  }
 }
 function detonate(f){
  if(f<441||f>506)return
  const charge=fade(f,441,447)*fade(f,453,449)
  const age=f-450,t=clamp(age/24),expand=1-(1-t)**3
  const blast=fade(age,-2,3)*fade(age,23,5)
  point.copy(moon).addScaledVector(normal,1)
  star(point,.61+.42*charge,pearl,charge*2.51)
  if(charge){
   ring(point,right,up,lerp(2.08,.18,fade(f,443,450)),.062,.39,ice,charge*1.2)
   ring(point,right,up,lerp(2.47,.22,fade(f,443,450)),.09,2.96,gold,charge)
  }
  if(age<0)return
  if(t<1){
   ring(moon,right,up,4.46*expand,.38,.7,ice,blast*1.56)
   ring(moon,right,up,3.39*expand,.14,2.71,gold,blast*1.74)
   ring(moon,right,up,4.91*expand,.088,-2.05,pearl,blast)
   streak(moon,right,8.11,.53,gold,blast*1.61,4)
   streak(moon,right,8.86,.065,pearl,blast*2.25,3)
   streak(moon,up,4.17,.123,ice,blast*1.87,3)
   for(let i=0;i<56;i++){
    const [,w,l,z]=spray[i],a=i*2.4
    v.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
    point.copy(moon).addScaledVector(v,(.52+w*3)*expand)
    streak(point,v,(1.42+w*1.5)*l,.16*l,i%2?gold:ice,blast*(.57+z),0)
   }
  }
  sparks(moon,170,23,age/49,6.2,gold,2.87)
  sparks(moon,69,109,age/56,4.6,ice,3.04)
 }
 const vertical=V(0,1,0),petal=[.94,.32,.51],veil=[.43,.38,.88]
 function wind(f,height){
  // Passing sparks give height cues. At the top only cloth, hair and the drifting petals move.
  const climb=fade(f,116,133)*fade(f,335,310)
  const breeze=fade(f,305,331)*fade(f,400,389)+fade(f,476,520)
  if(!climb&&!breeze)return
  const close=f>=349&&f<405,span=close?2.9:5.4
  for(let i=0;i<spray.length;i++){
   const [d,w,l,z]=spray[i]
   if(climb){
    const y=(((z*61.7-height*.91+64)%12)-6)
    point.set(6.2*d.x,y+height+1.15,5+5.8*d.z)
    streak(point,vertical,.086+w*w*.54,.012*l,i%3?lilac:gold,climb*fade(Math.abs(y),6,4.5)*.92)
   }
   if(breeze){
    const t=close?f-349:f-520,r=(z+t*(.0017+.002*w)+2)%1
    const x=(2*r-1)*span,y=2.78*d.y+.37*Math.sin(.033*t+38*z)
    point.set(close?-x:x,(close?44.72:48.76)+y,(close?12.3:5)+d.z*1.66)
    const k=breeze*fade(Math.abs(x),span,span*.63)*fade(Math.abs(x)+Math.abs(y-.24),.34,.76)
    if(k<.02)continue
    if(i%5){
     streak(point,up,l*.033,.012*w,i%2?pearl:gold,k*(1.1+.89*Math.sin(t*.078+8*z)))
    }else{
     const angle=.34*Math.cos(.047*f+w*9)+.25*Math.sin(t*.061+l*21)
     axis.copy(right).multiplyScalar(Math.cos(angle)).addScaledVector(up,Math.sin(angle))
     const size=.054*w*(close?.68:1.12)
     const width=size*(.08+.28*Math.abs(Math.sin(12*l+t*.084)))
     for(let j=0;j<=6;j++){
      const u=j/3-1,h=1-u*u
      pos.copy(point).addScaledVector(axis,size*u).addScaledVector(up,size*h*.21)
      slice(pos,up,width*h,i%2?petal:veil,k*.92,5,!j)
     }
    }
   }
  }
 }
 function scatter(f){
  if(f>=392&&f<411){
   const t=fade(f,392,409)
   for(const [d,w,l,z] of spray){
    const a=clamp((t-.29*z)*1.45)
    point.set(d.x*(.39+.75*a)+.62*a,44.5+d.y*.81+a*l*1.7,12.3+d.z*.45-a*1.85)
    const c=z<.62?gold:ice
    streak(point,d,.042*w,.028*l,c,fade(a,0,.2)*fade(a,1,.41)*1.84)
   }
  }
  if(f>=552&&f<591){
   const t=fade(f,551,567),k=fade(f,552,560)*fade(f,578,567)
   ring(moon,right,up,3.28-3.14*t,.078,.43,ice,k*.82)
   ring(moon,right,up,3.61-3.36*t,.042,2.9,gold,k*.91)
   if(f>=565){
    sparks(moon,71,37,(f-565)/25,2.05,gold,1.23)
    for(let j=0;j<2;j++){
     figures[0].point(f,13+j*6,point)
     star(point,.212,steel[j],1.21*fade(f,565,571)*fade(f,591,571))
    }
   }
  }
 }
 return (f,camera,cue)=>{
  mesh.visible=f>=80
  if(!mesh.visible)return
  n=m=0
  right.set(1,0,0).applyQuaternion(camera.quaternion)
  up.set(0,1,0).applyQuaternion(camera.quaternion)
  normal.set(0,0,1).applyQuaternion(camera.quaternion)
  wind(f,cue.height)
  scatter(f)
  speed(f)
  edges(f)
  for(let i=0;i<hits.length;i++)cut(f,hits[i],i,cue.height)
  if(f>=380&&f<=506){
   comets(f)
   detonate(f)
  }
  if(n>capacity)throw RangeError('Blade trail capacity')
  g.setDrawRange(0,m)
  for(const a of [position,uv,paint,index]){
   a.clearUpdateRanges()
   a.addUpdateRange(0,(a===index?m:n)*a.itemSize)
   a.needsUpdate=true
  }
  mesh.visible=m>0
 }
}
