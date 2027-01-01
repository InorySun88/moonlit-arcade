import {guardian} from './spirit.js'
import {quake} from './quake.js'
import {scatter} from './scatter.js'
import * as T from '../vendor/three.js'
import {V,fade,clamp} from '../geometry.js'
const {max}=Math
const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}
function mesh(parent,g,m,order=4){
 const item=new T.Mesh(g,m)
 parent.add(item);item.frustumCulled=false;item.renderOrder=order
 return item
}
const planeVS=`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
function shader(source,params={},vertexShader=planeVS){
 return new T.ShaderMaterial({...add,uniforms:Object.fromEntries(Object.entries(params).map(([k,value])=>[k,{value}])),vertexShader,fragmentShader:source})
}
const show=(f,a,b,c,d)=>fade(f,a,b)*fade(f,d,c)
// Samples along the sword joint preserve the curve between rendered frames.
function bladeFX(parent,track,hits,contact){
 const path=track.map(p=>[V().fromArray(p),new T.Quaternion().fromArray(p,3)])
 const ori=new T.Quaternion(),h=V(),tip=V()
 function sample(f){
  const x=clamp(f*4,0,path.length-1.001),i=Math.floor(x)
  h.copy(path[i][0]).lerp(path[i+1][0],x-i)
  ori.copy(path[i][1]).slerp(path[i+1][1],x-i)
  tip.set(0,-1,0).applyQuaternion(ori)
 }
 const particles=scatter(parent,hits,contact,(f,r)=>{sample(f);return h.clone().addScaledVector(tip,r)})
 const N=196,g=new T.PlaneGeometry(1,1,1,N)
 const trail=mesh(parent,g,shader(`
 varying vec2 v;
 uniform float age,power,heat;
 void main(){
  float a=1.-v.y, r=v.x;
  float fine=pow(max(0.,sin(r*82.+sin(r*117.)*1.5-a*4.+age*.23)),6.);
  float w=mix(.16,.73,pow(a,.69));
  float m=smoothstep(w-.15,w+.23,r)*(1.-smoothstep(.80,.96,r));
  float outer=.92-.08*pow(a,1.32)+.004*sin(a*17.+age*.5);
  float line=exp(-abs(r-outer)*117.)+.55*exp(-abs(r-outer+.044)*310.);
  float shine=exp(-abs(r-outer+.023)*22.);
  float flicker=.64+.3*pow(.5+.5*cos(r*207.+a*6.2),2.);
  vec3 plum=vec3(.46,.095,.79), amber=vec3(1.13,.37,.048), silk=vec3(1.,.83,.46);
  vec3 c=mix(plum,amber,smoothstep(.45,.89,r));
  c=c*m*(.12+.34*(1.-a))*(flicker+fine*.5)+amber*.76*shine+silk*(2.05*line+.12*m*(1.-a));
  c+=plum*exp(-abs(r-.32-.22*a)*57.)*.37;
  gl_FragColor=vec4(c,power*pow(1.-a,.85)*smoothstep(.02,.24,r)*heat);
 }`,{age:0,power:0,heat:1}))
 const flare=mesh(parent,new T.PlaneGeometry(1,1),shader(`
 varying vec2 v; uniform float power;
 void main(){
  float x=abs(v.x-.5)*2.,y=v.y;
  float glow=exp(-x*5.)+.2*exp(-x*2.);
  float fil=exp(-abs(x-.19*(1.-y*y*y))*64.);
  float trim=smoothstep(.03,.13,y)*(1.-smoothstep(.9,1.,y));
  gl_FragColor=vec4((vec3(.93,.35,.068)*glow+vec3(1.,.89,.55)*fil)*trim,power);
 }`,{power:0}))
 const sweep=[[46,52,59,65],[88,91,97,102],[104,111,119,125],[121,125,132,135],[134,139,146,151],[151,160,171,178],[177,184,192,198],[194,198,206,213],[221,226,235,244],[246,251,259,264],[308,317,346,354],[351,355,361,369]]
 return (f,cam,withLion)=>{
  particles(f)
  // The final return arc is baked for the chase shot, not the wide recovery.
  const trailGain=withLion?1:fade(f,351,346)
  const u=trail.material.uniforms
  const power=trailGain*max(...sweep.map(([a,b,c,d])=>show(f,a,b,c,d)))
  u.age.value=f;u.power.value=power*(f<104?.56:f>308?1.27:1.13)*(1-.53*show(f,331,333,335,339))
  trail.visible=power>0
  const attr=g.attributes.position
  if(trail.visible){
   const span=f>310?5.3:4.82
   for(let i=0;i<=N;i++){
    sample(max(0,f-span*i/N))
    const r=1.462+.05*fade(f,315,320)
    attr.setXYZ(i*2,h.x+tip.x*.145,h.y+tip.y*.145,h.z+tip.z*.145)
    attr.setXYZ(i*2+1,h.x+tip.x*r,h.y+tip.y*r,h.z+tip.z*r)
   }
   attr.needsUpdate=true
  }
  sample(f)
  const heat=.46*show(f,47,58,99,110)+.36*power+.85*show(f,253,296,313,344)+.26*trailGain*show(f,337,342,354,367)
  flare.material.uniforms.power.value=heat;flare.visible=heat>.001
  flare.position.copy(h).addScaledVector(tip,.74)
  const view=cam.position.clone().sub(h),x=V().crossVectors(tip,view).normalize()
  flare.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,tip,V().crossVectors(x,tip)))
  flare.scale.set(.61,1.44,1)
 }
}

function halo(parent){
 const g=mesh(parent,new T.PlaneGeometry(1,1),shader(`
 varying vec2 v;uniform float power;uniform vec3 tint;
 void main(){
  vec2 p=2.*v-1.;float r=length(p);
  float d=max(0.,1.-r);
  vec3 c=tint*(.48*pow(d,2.)+1.8*pow(d,12.));
  gl_FragColor=vec4(c,power);
 }`,{power:0,tint:new T.Color(1,.38,.04)}),5)
 return (p,cam,s,power)=>{
  g.position.copy(p);g.scale.setScalar(s);g.quaternion.copy(cam.quaternion)
  g.material.uniforms.power.value=power;g.visible=power>.001
 }
}
export function oath(scene,nodes,data){
 const {path,impacts:hits,contact}=data
 const root=new T.Group();scene.add(root)
 const sweep=bladeFX(root,path,hits,contact)
 const impact=quake(root,hits,contact)
 const spirit=guardian(root,nodes,data)
 const emblem=halo(root)
 const shine=new T.PointLight(0xffbb53,0,3.1,1.65);root.add(shine)
 const a=V()
 return (f,cam,hip,foe,enabled,clock,seat,withLion=true)=>{
  root.visible=enabled
  spirit(clock,cam,hip,enabled&&withLion,foe)
  if(!enabled)return
  sweep(f,cam,withLion)
  impact(f,cam,foe,seat,nodes.Lionheart,withLion)
  const charge=withLion?show(f,255,282,305,318):0
  nodes.Lion_pauldron.getWorldPosition(a)
  a.lerp(cam.position,.093)
  emblem(a,cam,.51,.56*charge)
  shine.position.copy(a).addScaledVector(V().subVectors(cam.position,a).normalize(),.16)
  shine.intensity=.072*charge
 }
}
