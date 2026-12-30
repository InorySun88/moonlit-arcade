import * as T from '../vendor/three.js'
import {V,random,fade,tau} from '../geometry.js'
import {lion,flares} from './spirit.js'

const brokenGlass=`
varying vec2 p;
uniform float f,hit,roar;
float hash(float x){return fract(sin(x*135.3+7.)*4478.12);}
vec3 rift(vec2 st,float n,float turn,float time){
 float r=length(st);
 float a=atan(st.y,st.x)/6.283185*n+turn;
 float k=floor(a),id=hash(k),path=(fract(a)-.5)*r*6.283185/n;
 float d=(id-.5)*.16*r;
 for(int j=0;j<3;j++){
  float q=r*(1.86+id)*exp2(float(j)*1.21),b=floor(q);
  float v=mix(hash(b+k*11.),hash(b+k*11.+1.),fract(q));
  d+=(v-.5)*(.12+.016*r)*exp2(-float(j))*(1.-exp(-r*5.));
 }
 float g=path-d;
 float j=abs(g+.28*(r-.41-id*1.61)+d*.48);
 float width=.0025+.007*id;
 float front=smoothstep(.0,.39,time*(.53+.37*id)-r);
 float life=front*(1.-smoothstep(2.45+1.29*id,4.+3.5*id,r));
 float m=abs(g);
 float core=1.-smoothstep(width,width+.012,m);
 float light=exp(-m*40.)+.28*exp(-m*7.);
 float branch=exp(-j*117.)+.17*exp(-j*21.);
 return vec3(core+.44*branch,light+.38*branch,step(.0,g)*(.2+.8*id))*life;
}
void main(){
 vec3 straw=vec3(1.,.845,.53),gold=vec3(1.,.536,.071);
 float r=length(p),a=atan(p.y,p.x);
 float b=f-hit,cut=f-roar;
 float appear=smoothstep(-15.,-6.,b);
 float ignite=smoothstep(-.25,1.74,cut);
 float r1=abs(r-max(0.,b)*.59),r2=abs(r-max(0.,cut)*.81);
 float ripple=(exp(-r1*27.)+.41*exp(-r1*8.)+.11*exp(-r1*2.))*step(.0,b);
 float glass=exp(-abs(p.x*.72-p.y-1.77*sin(.15*f))*2.3)+.45*exp(-abs(p.x*.72-p.y-1.77*sin(.15*f)-.52)*17.);
 vec3 splits=rift(p,11.,72.245,b+1.)+.41*rift(p.yx,14.,36.12,b-1.2);
 splits+=.44*rift(p,17.,34.62,cut+.6);
 vec2 brow=p-vec2(-.07,2.17);
 float matte=smoothstep(2.39,4.1,length(brow*vec2(.82,1.)));
 splits+=matte*rift(brow,21.,21.27,cut-1.7);
 // Chords between radial cracks catch the light when the hit ripples across the wall.
 float facet=cos(mod(a+.1745,.5712)-.2856)*r;
 float net=facet+.073*sin(a*5.)+.023*sin(a*18.+1.3);
 float hair=exp(-abs(net-1.61)*112.)+.61*exp(-abs(net-2.58)*92.);
 float link=hair*smoothstep(.0,.57,b*.66-r)*smoothstep(-.51,.58,sin(a*8.)+.41*sin(a*23.));
 float line=splits.x+.66*link,halo=splits.y+.27*link,face=splits.z;
 float sheen=(.51+.49*sin((p.x*.72-p.y)*22.))*.036;
 float edge=smoothstep(-2.36,-2.24,p.y)*(1.-smoothstep(6.8,8.8,abs(p.x)));
 float border=exp(-abs(p.y+2.29)*25.)+.39*exp(-abs(abs(p.x)-7.67)*68.);
 border*=smoothstep(-2.35,-2.27,p.y);
 float flare=exp(-abs(b)*.66);
 float base=.19+.26*glass+sheen+.18*face+.27*flare;
 vec3 c=mix(gold,vec3(1.,.932,.73),.68+.32*glass);
 float alpha=edge*base+.86*border+.56*ripple+.89*line+.2*halo;
 c+=straw*(ripple+.31*line+.7*flare);
 // Keep the glass clear between the fractures and pressure fronts.
 float roarPulse=exp(-abs(cut-2.)*.25);
 float ring=exp(-r2*19.)+.26*exp(-r2*4.);
 float wave=step(.0,cut)*(.29+.26*sin(a*8.))*(ring+.31*exp(-abs(r-.46*cut)*35.))*(1.-smoothstep(2.,6.,cut));
 float beam=(a+3.14159)*27.;
 float pick=hash(floor(beam));
 float hairline=(1.-smoothstep(.0,.04,abs(fract(beam)-.42)));
 float tail=mod(9.+r*1.51-cut*(.031+.054*pick)+pick*6.,7.);
 float ray=hairline*smoothstep(2.,4.,r)*pick*smoothstep(3.,6.6,tail);
 float dim=.078+.93*matte;
 line*=dim;halo*=dim;
 vec3 air=mix(vec3(.123,.077,.171),gold,smoothstep(.02,.88,.16*halo+line+wave));
 air+=straw*(.116*glass+.57*halo+.64*line+.83*wave+1.21*ray);
 c=mix(c,air,ignite)+roarPulse*vec3(.31,.19,.06)*(.23+line);
 alpha=mix(alpha,.34+.067*face+.06*glass+.16*halo+.65*line+.82*wave+.55*ray,ignite);
 // Split glass and the pale contact scar remain exclusively on the plane.
 float scar=exp(-r*r*.47)*ignite;
 c+=vec3(1.2,.75,.25)*scar;
 alpha+=scar*.46;
 gl_FragColor=vec4(c,appear*clamp(alpha,0.,.94)*smoothstep(-2.22,-1.73,p.y));
}`

export function barrier(parent,nodes,d){
 const impact=d.blasts.at(-1),touch=d.touch
 const root=new T.Group(),center=V().fromArray(d.wall)
 root.position.copy(center);root.rotation.y=Math.PI;parent.add(root)
 const time={value:0}
 const panel=new T.Mesh(new T.PlaneGeometry(29,19),new T.ShaderMaterial({
  uniforms:{f:time,hit:{value:impact},roar:{value:touch}},side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:brokenGlass
 }))
 panel.name='Airwall';panel.renderOrder=-5;root.add(panel)
 const head=new T.Group()
 head.name='Roar';root.add(head)
 const u={moment:{value:0},life:{value:0},flare:{value:0},release:{value:0},jaw:{value:0},ink:{value:1}}
 const eyes=lion(head,nodes.Lion.material.map,u,d.relief)
 const ink=engrave(nodes)
 const flash=flares(parent,1)[0]
 const shards=shatter(root)
 return (f,cam,enabled)=>{
  ink(f-touch,enabled)
  root.visible=enabled&&f>=impact-15
  flash.visible=enabled&&f>=touch-1&&f<touch+10
  if(!root.visible)return
  time.value=f
  const t=f-touch,open=fade(t,-.1,5.2),punch=fade(t,0,7)*fade(t,21,7)
  head.visible=t>=0
  // The fracture is cut into the wall, fully behind the enemy and fixed in wall coordinates.
  head.position.set(-.07,2.17,-.016)
  head.scale.set(4.79,4.08,.02)
  u.life.value=fade(t,-.2,1.44);u.moment.value=f/30
  u.jaw.value=.94;u.flare.value=.15+.76*punch;u.release.value=fade(t,-.1,6.5)
  eyes.value=(.18+.29*punch)*fade(t,3.2,5.9)
  shards(f-impact,t)
  if(flash.visible){
   flash.position.set(.070,.048,.085).applyMatrix4(nodes.head.matrixWorld)
   flash.position.lerp(cam.position,.024)
   flash.quaternion.copy(cam.quaternion);flash.rotateZ(.135)
   flash.scale.set(.61+.37*open,.123,1)
   flash.material.uniforms.light.value=fade(t,-1,.55)*fade(t,9.1,1.5)*1.54
  }
 }
}

function shatter(root){
 const rng=random(70129),n=176,temp=new T.Object3D()
 const g=new T.OctahedronGeometry(1)
 const glass=new T.InstancedMesh(g,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.88}),n)
 const colors=[0xfcbe3f,0xffefd1,0xf7831e,0xf7d580,0xffefba]
 const data=Array.from({length:n},(_,i)=>{
  const a=tau*rng(),k=rng(),l=rng(),s=.038+rng()**3*.255
  glass.setColorAt(i,new T.Color(colors[i%5]))
  return {a,k,l,s,dx:Math.cos(a),dy:Math.sin(a)}
 })
 glass.renderOrder=8;glass.frustumCulled=false;root.add(glass)
 return (a,b)=>{
  glass.visible=a>=0
  if(!glass.visible)return
  for(const [i,{dx,dy,k,l,s}]of data.entries()){
   const impact=i<55
   const t=Math.max(0,(impact?a:b)-k*3)
   const q=impact?t:Math.min(t,7)+.067*Math.max(0,t-7)
   const r=(impact?.47:2.06)+(.13+.32*k)*q
   const size=s*fade(t,0,1.5)*fade(q,impact?18:21,impact?6:9)
   temp.position.set(r*dx,r*dy+(impact?0:1.87)-.0024*q*q,.014+l*q*.067)
   temp.scale.set(size*.35,size*(.63+l),size*.185)
   temp.rotation.set(l*5+q*.26,k*2.66+q*.096,l*6+q*.14)
   temp.updateMatrix();glass.setMatrixAt(i,temp.matrix)
  }
  glass.instanceMatrix.needsUpdate=true
 }
}

function engrave(nodes){
 const grade={value:0}
 nodes.Root.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,previous=m.onBeforeCompile
  const key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-ink'
  m.onBeforeCompile=function(s,r){
   previous.call(m,s,r)
   s.uniforms.finish=grade
   const effect=`
    if(finish>0.){
     vec3 c=gl_FragColor.rgb;
     float y=dot(c,vec3(.35,.52,.13));
     float rim=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
     float gate=smoothstep(.16,.205,y);
     float base=.51+.22*gate+.28*smoothstep(.41,.442,y)+.13*smoothstep(.63,.663,y);
     vec3 ink=c*base;
     ink=mix(vec3(.05,.013,.082),ink,.23+.77*gate);
     ink+=vec3(.112,.006,.102)*(1.-smoothstep(.25,.47,y))*gate;
     vec2 st=gl_FragCoord.xy*.164;
     float halftone=step(.26,length(fract(mat2(.8,.6,-.6,.8)*st)-.5));
     ink*=1.-.19*(1.-halftone)*smoothstep(.12,.22,y)*(1.-smoothstep(.36,.59,y));
     ink=mix(ink,vec3(.036,.009,.031),smoothstep(.62,.77,rim)*.74);
     ink+=vec3(.98,.67,.17)*smoothstep(.84,.96,rim);
     gl_FragColor.rgb=mix(c,ink,finish);
    }`
   s.fragmentShader='uniform float finish;\n'+s.fragmentShader.replace('#include <colorspace_fragment>','#include <colorspace_fragment>\n'+effect)
  }
  m.needsUpdate=true
 })
 return (t,on)=>{
  grade.value=on?fade(t,-.09,.86):0
 }
}
