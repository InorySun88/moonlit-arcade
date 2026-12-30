import * as T from '../vendor/three.js'
import {V,random,tau,join,fade} from '../geometry.js'
const color=h=>new T.Color(h)
const glsl=`
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
float cloud(vec2 p){
 float f=0.;float a=.53;
 for(int i=0;i<5;i++){f+=a*noise(p);a*=.49;p=mat2(1.77,1.11,-1.11,1.77)*p+41.3;}
 return f;
}
float glint(float d,float k){return exp(-k*abs(d));}
uniform float moment,hit,disc;
uniform vec3 hero,other,tint;
varying vec3 W;
`
export function arena(scene){
 const u={disc:{value:1},moment:{value:0},hit:{value:0},hero:{value:V()},other:{value:V()},tint:{value:color(0xffb464)}}
 scene.background=new T.Color(0x141d38)
 scene.fog=new T.FogExp2(0x273a62,.015)
 const sky=new T.Mesh(new T.SphereGeometry(350,36,20),new T.ShaderMaterial({
  uniforms:u,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 W;void main(){ W=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:glsl+`
  void main(){
   vec3 v=normalize(W);
   vec2 uv=vec2(atan(v.z,v.x),asin(v.y));
   vec3 M=normalize(vec3(-.58,.35,-1.));float d=length(v-M)+disc;
   float t=moment*.009;
   vec2 plane=v.xz/max(.024,v.y+.17);
   float cl=cloud(plane*vec2(1.2,2.4)+vec2(t,0.));
   float h=clamp(v.y+.06,0.,1.);
   float haze=exp(-abs(v.y-.025)*9.);
   vec3 base=mix(vec3(.18,.27,.45),vec3(.012,.015,.078),pow(h,.56));
   base+=vec3(.128,.1,.095)*haze;
   base+=vec3(.083,.037,.13)*smoothstep(.3,.72,cloud(uv*vec2(3.,5.)+23.));
   vec2 st=uv*180.;float z=hash(floor(st)),star=length(fract(st)-.5);
   float lum=max(0.,1.-star*12.)*smoothstep(.92,.999,z)*(.5+.5*sin(z*4762.+3.*moment));
   base+=lum*vec3(.74,.81,1.);
   base+=vec3(.39,.56,.6)*exp(-d*4.)+vec3(.47,.51,.5)*exp(-abs(d-.126)*48.);
   float crater=cloud(uv*39.)*.22+cloud(uv*12.)*.21;
   base=mix(base,vec3(1.,1.11,1.16)-crater,1.-smoothstep(.126,.127,d));
   base+=vec3(.58,.48,.27)*(.9*glint(d-.144,700.)+.56*glint(d-.154,1200.)+.24*glint(d-.232,920.));
   float shadow=smoothstep(.5,.84,cl)*smoothstep(-.06,.14,v.y);
   base=mix(base,vec3(.09,.11,.27)+cl*.09,shadow*.8);
   base+=vec3(.175,.158,.245)*smoothstep(.48,.73,cl)*(.5+haze);
   float a=uv.x;
   float rid=.024+.06*noise(vec2(a*14.,6.))+.023*noise(vec2(a*113.,4.));
   base=mix(vec3(.23,.30,.47),base,smoothstep(rid-.004,rid+.004,v.y));
   base=mix(vec3(.125,.155,.27),base,smoothstep(-.07,.04,v.y));
   base=mix(base,vec3(.022,.026,.085),smoothstep(.0,.45,-v.y));
   gl_FragColor=vec4(base+hit*.065*tint,1.);
  }`
 }))
 sky.renderOrder=-50;sky.frustumCulled=false;scene.add(sky)
 const floor=new T.Mesh(new T.PlaneGeometry(215,255).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`varying vec3 W;void main(){W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,
  fragmentShader:glsl+`
  float line(float x,float thick){float w=max(.0001,fwidth(x));return 1.-smoothstep(thick,thick+w,abs(x));}
  void main(){
   vec2 p=W.xz;float d=length(cameraPosition-W);
   vec3 V=normalize(cameraPosition-W);
   float fog=1.-exp(-pow(.020*d,2.));
   float rad=length(p-vec2(0.,5.)),angle=atan(p.x,p.y-5.);
   float f=noise(p*1.6),ch=cloud(p*vec2(2.,.84)+f*.55);
   float vein=glint(ch-.42,90.);
   vec2 tile=vec2(rad,angle*12./3.1415926+step(.5,fract(rad*.5))*.5);
   vec2 sep=abs(fract(tile+.5)-.5);
   float gap=max(line(sep.x,.005),line(sep.y,.002)*smoothstep(1.,3.,rad));
   vec3 col=mix(vec3(.09,.106,.165),vec3(.201,.238,.315),f*.33+ch*.65);
   col+=.063*vein;col-=.082*gap;
   vec3 reflected=reflect(-V,vec3(0.,1.,0.));
   float shine=pow(max(0.,dot(reflected,normalize(vec3(-.58,.35,-1.)))),45.);
   col+=vec3(.19,.32,.4)*pow(1.-V.y,3.)*(.3+ch)+shine*vec3(.18,.25,.32)*(.7+f*.6);
   float ring=line(rad-6.05,.023)+line(rad-6.27,.011)+line(rad-7.15,.03)+line(rad-4.82,.01)+line(rad-4.97,.02)+line(rad-2.18,.027);
   float crest=rad-4.8+1.77*abs(sin(angle*4.));
   float lotus=rad-2.35+1.955*abs(cos(angle*4.));
   ring+=line(crest,.013)+line(crest-.14,.008)+line(lotus,.018)+line(lotus-.16,.006);
   ring+=line(sin(angle*112.),.064)*(1.-smoothstep(.43,.48,abs(rad-6.71)));
   ring+=line(abs(sin(angle*12.))*.31+abs(rad-6.70)-.265,.023);
   col+=vec3(.62,.44,.22)*ring*.57*(.82+.26*f);
   for(int i=0;i<2;i++){
    vec3 o=i==0?hero:other;
    vec2 delta=(p-o.xz);
    float dy=max(0.,o.y-.92);
    float near=exp(-length(delta)*1.3-dy*.92);
    col+=(i==0?vec3(.16,.063,.045):vec3(.08,.086,.19))*near;
    col+=tint*(.4*hit+.043)*exp(-length(delta)*.68-dy*.32);
    col*=1.-.83*exp(-dot(delta,delta*vec2(3.8,5.2))-dy*1.9);
   }
   col=mix(col,vec3(.235,.314,.45),fog);
   gl_FragColor=vec4(col,(1.-smoothstep(53.,90.,d))*smoothstep(.02,.24,cameraPosition.y));
  }`
 }))
 floor.renderOrder=-25;floor.position.y=-.012;scene.add(floor)
 const rng=random(4182)
 // Paired lancet arches, spires and window lights sit outside the performance corridor.
 const parts=[[],[],[],[]],city=new T.Group();scene.add(city)
 const tower=(x,z,w,h,k)=>{
  const add=(g,y,m)=>{g.translate(x,y,z);parts[m].push(g)}
  const shaft=(a,b,l,y,m=0)=>add(new T.CylinderGeometry(a*w,b*w,l,8,1),y,m)
  shaft(.85,1,h+6,(h-6)/2)
  shaft(1.02,.88,.42,h);shaft(.91,.98,.24,h+.28,1)
  shaft(0,.9,w*4,h+.3+2*w,2)
  shaft(.025,.13,w*1.3,h+.4+4.42*w,1)
  shaft(.9,.9,.16,h-.3,1)
  shaft(1.04,1.09,.75,h-3.03,0)
  shaft(1.07,1.07,.1,h-3.48,1)
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2
   const rib=new T.CylinderGeometry(.085,.155,h+4,5).translate(w*.93,0,0).rotateY(a)
   add(rib,(h-4)*.5,0)
   add(new T.ConeGeometry(.19,w*1.7,5).translate(w*.92,0,0).rotateY(a),h+w*.8,1)
  }
  for(let i=0;i<8;i++){
   const a=(i+.5)*Math.PI*.25
   for(let j=0;j<k;j++){
    if(rng()<.35)continue
    const y=h-1.55-j*2.65
    const geo=new T.BoxGeometry(w*.125,1.25,.085).translate(0,0,.85*w).rotateY(a)
    add(geo,y,3)
   }
  }
 }
 for(let i=0;i<88;i++){
  const a=i*tau/88,r=55+rng()*11
  tower(Math.sin(a)*r,Math.cos(a)*r+7,.67+rng()*1.25,rng()*15+(i%4===0?11:1),5)
 }
 // The upper gallery conceals the feet of the remote spires on low-angle shots.
 for(let i=0;i<52;i++){
  const a=i*tau/52
  function wall(k,r,y,w,h,d,lateral=0){
   parts[k].push(new T.BoxGeometry(w,h,d).translate(lateral,y,r).rotateY(a).translate(0,0,7))
  }
  wall(0,51,-1,6.27,8.9,.9)
  wall(1,50.5,3.35,6.25,.11,.28)
  wall(2,50.6,3.11,6.25,.25,.4)
  for(const x of [-2,-.66,.66,2]){
   wall(2,50.47,1.35,1.,2.47,.2,x)
   if((i*13+Math.round(x*3))%5)wall(3,50.34,1.47,.104,1.57,.11,x)
   wall(1,50.33,1.6,.53,.057,.14,x)
   wall(0,51,3.73,.55,.82,.79,x)
  }
 }
 for(let i=0;i<4;i++){
  const mat=new T.MeshBasicMaterial({color:[0x151d32,0x88755f,0x0c1225,0xab947b][i]})
  city.add(new T.Mesh(join(parts[i]),mat))
 }
 const motes=[],scale=[]
 for(let i=0;i<3200;i++) {motes.push((rng()-.5)*37,rng()*20-1,rng()*90-20);scale.push(.003+rng()**5*.029)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(motes,3))
 g.setAttribute('radius',new T.Float32BufferAttribute(scale,1))
 const sparks=new T.Points(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`uniform float moment;attribute float radius;varying float br;void main(){
  vec3 q=position;q.y+=mod(.7*moment+q.x+100.,4.)-2.;q.x+=.6*sin(1.3*moment+q.z);
  vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(16.,2000.*radius/max(.5,-p.z));br=.72+.28*sin(moment*3.+q.x*7.);}`,
  fragmentShader:`varying float br;void main(){float a=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.65,.35,br*exp(-a*6.));}`}))
 sparks.renderOrder=3;scene.add(sparks)
 const hemi=new T.HemisphereLight(0xe6ecff,0xa6a2bd,1.25),key=new T.DirectionalLight(0xffefe6,1.91),rim=new T.DirectionalLight(0x96c6ff,2.56),kick=new T.DirectionalLight(0xff87a7,.54)
 const lamp=new T.PointLight(0xfcc373,0,6,1.8)
 scene.add(hemi,key,rim,kick,lamp)
 city.position.z=27
 const back=V(),right=V()
 return (cam,f,hero,enemy,frame)=>{
  back.set(0,0,1).applyQuaternion(cam.quaternion)
  right.set(1,0,0).applyQuaternion(cam.quaternion)
  key.position.copy(back).addScaledVector(right,-.42).y+=.9
  rim.position.copy(back).negate().addScaledVector(right,.55).y+=.6
  kick.position.copy(right).negate().y+=.14
  sky.position.copy(cam.position)
  floor.visible=cam.position.y>.02
  u.disc.value=.81*fade(f,251,263)*fade(f,323,307)+.9*fade(f,349,368)
  u.moment.value=f/30;u.hit.value=frame[14]
  u.hero.value.copy(hero);u.other.value.copy(enemy)
  lamp.position.fromArray(frame[11]);lamp.color.setHex(frame[12]);lamp.intensity=frame[13]
 }
}
