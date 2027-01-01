import * as T from '../vendor/three.js'
import {V,fade,tau,random,clamp} from '../geometry.js'
const {sin,cos,pow,exp,max,min}=Math
const params={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}
const planeVS=`varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
function beam(root,fragmentShader,order=6){
 const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({...params,vertexShader:planeVS,fragmentShader,uniforms:{t:{value:0},power:{value:0}}}))
 m.frustumCulled=false;m.renderOrder=order;root.add(m)
 return m
}
const floorShader=`
varying vec2 st;uniform float t,power;
float h(float x){return fract(sin(x*77.75+7.32)*927.74);}
float split(vec2 p,float n){
 float r=length(p),a=atan(p.y,p.x)*n/6.283185+44.;
 float k=floor(a);
 float x=(fract(a)-.5)*r*6.283185/n;
 float q=r*26.,b=floor(q);
 float w=mix(h(b+31.*k),h(b+1.+31.*k),fract(q))-.5;
 float s=(h(k)-.5)*.14*r+.067*w*sqrt(r);
 float d=abs(x-s);
 float branch=abs(x+s*.35+.19*(r-.39));
 float va=exp(-d*640.)+.31*exp(-d*147.)+.13*exp(-d*44.);
 va+=.45*exp(-branch*790.)*smoothstep(.03,.38,r);
 return va*(1.-smoothstep(.23+.35*h(k),.6+.4*h(k),r));
}
void main(){
 float r=length(st);
 float a=atan(st.y,st.x);
 float edge=abs(r-t);
 float wave=(exp(-edge*180.)+.39*exp(-edge*51.)+.18*exp(-edge*15.))*(1.-t);
 float ripple=exp(-abs(r-t*.88)*230.)*(.5+.5*cos(12.*a))*(1.-t);
 float crack=split(st,13.)+.53*split(st.yx,8.);
 vec3 c=vec3(1.,.47,.052)*(crack+.86*wave)+vec3(1.,.9,.59)*ripple+.32*vec3(.8,.25,1.)*exp(-r*3.);
 c*=(1.-smoothstep(t-.02,t+.17,r));
 gl_FragColor=vec4(c,power*(1.-smoothstep(.91,1.,r)));
}`
const impactShader=`
varying vec2 st;uniform float t,power;
void main(){
 float r=length(st),a=atan(st.y,st.x);
 vec3 amber=vec3(1.,.39,.051),silk=vec3(1.,.86,.47);
 vec3 c=amber*(1.12*exp(-r*6.)+.28*exp(-r*2.))+silk*2.7*exp(-r*18.);
 float blade=pow(abs(cos(2.*a+.75)),81.)+pow(abs(cos(5.*a+.15)),120.);
 float rays=pow(abs(cos(11.*a+.7*sin(21.*a))),28.);
 c+=silk*3.8*exp(-abs(st.y+.069*st.x)*120.)*pow(max(0.,1.-r),3.);
 c+=silk*blade*exp(-r*5.2)+amber*rays*.8*exp(-r*3.2);
 gl_FragColor=vec4(c,power*(1.-smoothstep(.75,1.,r)));
}`
const burnShader=`
varying vec2 st;uniform float t,power;
void main(){
 float r=length(st),d=abs(st.y);
 float cut=exp(-d*95.)+3.*exp(-d*315.)+.33*exp(-d*29.);
 vec3 c=vec3(1.,.54,.118)*cut*(1.-smoothstep(.17,1.,r));
 c+=vec3(.77,.15,1.)*exp(-d*12.)*.23*(1.-smoothstep(.1,1.,r));
 gl_FragColor=vec4(c,power);
}`
function fracture(){
 const g=new T.BufferGeometry(),vert=[],attr=[],idx=[]
 function pt(x,y,z,u,v){vert.push(x,y,z);attr.push(u,v)}
 for(let i=0;i<5;i++){
  const a=i*tau/5
  pt(cos(a)*.19,-.017,sin(a)*.19,-.017,i)
  pt(cos(a),.43-.11*sin(a),sin(a),.43-.11*sin(a),i)
  pt(.48,1,.12,1.,i)
 }
 for(let i=0;i<5;i++){
  let a=i*3,b=(i+1)%5*3
  idx.push(a,b,b+1,a,b+1,a+1,a+1,b+1,a+2)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(vert,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(attr,2));g.setIndex(idx)
 g.computeVertexNormals()
 return g
}
export function quake(root,hits,contact){
 const ramp=beam(root,floorShader,0),star=beam(root,impactShader,12)
 ramp.rotation.x=-Math.PI/2
 const burns=[beam(root,burnShader,4),beam(root,burnShader,4)]
 const lattice=new T.Group();root.add(lattice)
 const rng=random(194),g=fracture(),lines=new T.EdgesGeometry(g,18)
 const rock=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{power:{value:0},fire:{value:0}},
  vertexShader:`varying float height;varying vec3 p; void main(){height=uv.x;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float height;varying vec3 p;uniform float power,fire;
  void main(){
   vec3 n=normalize(cross(dFdx(p),dFdy(p)));
   float s=.44+.52*dot(n,vec3(.23,.34,.89));
   float y=clamp(height,0.,1.);
   vec3 c=mix(vec3(.137,.036,.352),vec3(.97,.53,.079),smoothstep(.24,.81,y));
   c=c*(.76+.25*s)+vec3(.48,.36,.79)*s*s*.5+vec3(.91,.46,.15)*pow(y,6.);
   c+=vec3(.85,.32,.06)*fire*(1.-y)*.81;
   gl_FragColor=vec4(c,power*(.51+.28*y));
  }`
 })
 const edge=new T.LineBasicMaterial({...params,color:0xffc553})
 const shards=Array.from({length:18},(_,j)=>{
  const m=new T.Mesh(g,rock),wire=new T.LineSegments(lines,edge)
  m.renderOrder=2;wire.renderOrder=3;m.add(wire);lattice.add(m)
  const a=j*2.3999,r=.61+rng()*.64,x=cos(a),z=sin(a)
  const size=.12+.13*rng(),y=(x<-.28?.43:1)*(.88+rng()*2.26)
  const lean=(.27+rng()*.69)
  m.quaternion.setFromUnitVectors(V(0,1,0),V(x*lean,1,z*lean).normalize())
  m.rotateY(a)
  return {m,x,z,y,r,size,delay:rng()*2.9}
 })
 const c=V(),toCam=V()
 const glow=new T.PointLight(0xffb836,0,5.3,1.8);root.add(glow)
 return (f,cam,foe,seat,sword,withBurst=true)=>{
  const moment=hits.at(-1),age=f-moment,large=withBurst&&age>=-3&&age<19
  const idx=hits.findLastIndex(t=>t<=f)
  const since=f-(hits[idx]??-300)
  const burst=large&&age>=0
  c.copy(foe);c.y=1.18
  if(idx>=0)c.fromArray(contact[idx])
  toCam.subVectors(cam.position,c).normalize()
  const hot=burst?exp(-age/4.3):exp(-since/(idx===6?.91:1.86))
  star.visible=hot>.005
  if(star.visible){
   star.scale.setScalar(burst?1.84+.194*age:.84+since*.116)
   star.position.copy(c).addScaledVector(toCam,burst?1.06:.17)
   star.quaternion.copy(cam.quaternion);star.rotateZ(.41*sin(idx*3.14))
   star.material.uniforms.power.value=hot*(burst?1.67:.83)
  }
  const imprint=large?fade(age,-2.5,0)*fade(age,3,0):0
  for(let i=0;i<2;i++){
   const b=burns[i]
   b.visible=imprint>0
   if(!b.visible)continue
   b.position.copy(foe).addScaledVector(toCam,.92)
   b.position.y+=.084
   b.quaternion.copy(cam.quaternion);b.rotateZ(i===0?.71:-.67)
   b.scale.set(1.46+imprint*.49,1.1,1.1)
   b.material.uniforms.power.value=imprint*(.53+.28*sin(age*.6+i))*(i?fade(age,-15,-5):1)
  }
  const rtime=large?age:since-((idx===1||idx===3)?2:0)
  const warm=large?.71*fade(age,-3,0)*fade(age,3,0):0
  const shock=idx!==5&&idx!==6&&rtime>=0?fade(rtime,large?22:14,2):0
  ramp.visible=shock+warm>.001
  if(ramp.visible){
   ramp.position.copy(c);ramp.position.y=.022
   ramp.scale.setScalar(large?3.76:2.08)
   ramp.material.uniforms.t.value=rtime<0?.42*warm:.213+.787*fade(rtime,-1,large?19:15)
   ramp.material.uniforms.power.value=warm+shock*(large?2.2:.92)
  }
  if(seat>=0&&seat<24){
   const t=seat/24
   c.setFromMatrixPosition(sword.matrixWorld);c.y=.022
   ramp.visible=true;ramp.position.copy(c);ramp.scale.setScalar(1.23)
   ramp.material.uniforms.t.value=.13+.87*(1-(1-t)**3)
   ramp.material.uniforms.power.value=1.7*(1-t)**2
   star.visible=true;star.position.copy(c);star.quaternion.copy(cam.quaternion)
   star.scale.setScalar(.37+.04*seat);star.material.uniforms.power.value=1.48*exp(-.37*seat)
  }
  lattice.visible=burst&&age<21
  if(lattice.visible){
   lattice.position.copy(c);lattice.position.y=0
   const u=fade(age,14,6)
   rock.uniforms.power.value=u;rock.uniforms.fire.value=hot
   edge.opacity=.32*u
   for(const {m,x,z,r,y,size,delay} of shards){
    const t=max(0,age-delay+1.5)
    const rise=1-pow(1-clamp(t/6),3)
    m.visible=t>0
    m.scale.set(size*rise,rise*y*(.8+.2*u)*.57,size*.65*rise)
    const radius=.6*r+.057*t
    m.position.set(x*radius,.084*rise-.02,z*radius)
   }
  }
  glow.position.copy(c);glow.position.x-=.42;glow.position.y=.72
  glow.intensity=warm*.68+(burst?hot*4.7:.0)
 }
}
