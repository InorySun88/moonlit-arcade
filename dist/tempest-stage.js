import * as T from './vendor/three.js'
import {V,fade,random,tau,join} from './geometry.js'

// Moonlit terrace. Both contact shadows stay in world space through camera cuts.
const glsl=`
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
float cloud(vec2 p){
 float f=0.;float a=.53;
 for(int i=0;i<5;i++){f+=a*noise(p);a*=.49;p=mat2(1.77,1.11,-1.11,1.77)*p+41.3;}
 return f;
}
float glint(float d,float k){return exp(-k*abs(d));}
uniform float moment,hit;
uniform vec3 hero,other,tint;
varying vec3 W;
`
export function backdrop(scene,hall,act){
 const u={moment:{value:0},hit:{value:0},hero:{value:V()},other:{value:V()},tint:{value:new T.Color(0xb28aff)}}
 const defines=act?{MOON:1}:{}
 if(act)Object.assign(u,{altitude:act.air,at:act.clock,mare:{value:act.mare},crew:{value:act.feet}})
 scene.background=new T.Color(0x141d38)
 scene.fog=new T.FogExp2(0x273a62,.015)
 const sky=new T.Mesh(new T.SphereGeometry(350,36,20),new T.ShaderMaterial({
  defines,uniforms:u,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 W;void main(){ W=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:glsl+`
  #ifdef MOON
  uniform sampler2D mare;
  uniform float altitude,at;
  vec3 nightSky(vec3 v,vec2 uv){
   float theta=mix(.225,.124,smoothstep(452.,463.,at));
   vec3 axis=vec3(0.,sin(theta),-cos(theta));
   float radius=.134+.102*smoothstep(281.,333.,at)+.036*smoothstep(445.,480.,at)
                +.106*smoothstep(546.,589.,at);
   vec2 p=vec2(v.x,v.y*axis.z-v.z*axis.y)*vec2(1.,-1.)/sin(radius);
   float r=length(p)+2.*(1.-step(0.,dot(v,axis)));
   float angle=atan(p.y,p.x);
   float halo=glint(r-1.,2.64);
   float haze=glint(v.y+.112,4.7);
   vec2 plane=vec2(uv.x*3.2,v.y*6.1)+vec2(-moment*.037,1.36*altitude);
   float wisp=cloud(plane+vec2(0.,.65*noise(plane*1.14)));
   float billow=cloud(plane*vec2(2.1,3.8)+wisp*.68);
   vec3 sky=vec3(.016,.027,.098)+vec3(.15,.12,.31)*haze;
   sky+=vec3(.21,.096,.26)*smoothstep(.35,.72,wisp)*(.47+.58*billow);
   sky+=vec3(.072,.186,.42)*halo+vec3(.1,.23,.29)*glint(r-1.,12.);
   vec2 tile=uv*125.;float a=hash(floor(tile));
   vec2 ds=fract(tile)-.5;
   float star=exp(-dot(ds,ds)*325.)+.22*exp(-105.*min(abs(ds.x),abs(ds.y))-length(ds)*8.);
   sky+=mix(vec3(.5,.69,1.),vec3(1.,.73,.41),fract(a*547.))*star*smoothstep(.846,1.,a)
        *(.77+.36*sin(a*2563.+1.9*moment));
   vec3 gold=vec3(.71,.51,.29);
   float marks=smoothstep(.40,.99,cos(18.*angle+.5));
   float rings=glint(r-1.045,310.)+.63*glint(r-1.059,425.)+.38*glint(r-1.238,470.);
   rings+=.54*marks*glint(r-1.165,282.)+.26*glint(r-1.11,50.)*pow(.5+.5*cos(360.*angle),10.);
   sky+=gold*rings*(.82-.47*smoothstep(500.,583.,at));
   vec2 coord=p*.495+.5;
   float rock=texture2D(mare,coord).r;
   vec3 lunar=mix(vec3(.32,.55,.85),vec3(1.084,1.034,1.),rock);
   lunar+=.075*vec3(.61,.74,1.)*(1.-smoothstep(.03,.89,r));
   lunar+=vec3(.43,.37,.31)*glint(r-1.,67.);
   float veil=smoothstep(386.,408.,at)*(1.-smoothstep(450.,464.,at));
   lunar*=1.-.32*veil;
   sky=mix(sky,lunar,1.-smoothstep(.994,1.003,r));
   float cirrus=smoothstep(.49,.77,wisp*.62+billow*.38)*smoothstep(.73,1.37,r);
   sky=mix(sky,vec3(.059,.092,.215)+vec3(.21,.23,.35)*halo+.19*billow,cirrus*.79);
   sky+=vec3(.09,.115,.25)*pow(1.-clamp(abs(v.y+.095),0.,1.),7.)*smoothstep(.33,.86,billow);
   return sky;
  }
  #endif
  void main(){
   vec3 v=normalize(W);
   vec2 uv=vec2(atan(v.z,v.x),asin(v.y));
   #ifdef MOON
   if(altitude>=1.){gl_FragColor=vec4(nightSky(v,uv),1.);return;}
   #endif
   vec3 M=normalize(vec3(-.58,.35,-1.));float d=length(v-M);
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
   #ifdef MOON
   if(altitude>0.)base=mix(base,nightSky(v,uv),altitude);
   #endif
   gl_FragColor=vec4(base+hit*.065*tint,1.);
  }`
 }))
 sky.renderOrder=-50;sky.frustumCulled=false;scene.add(sky)
 const floor=new T.Mesh(new T.PlaneGeometry(215,255).rotateX(-Math.PI/2),new T.ShaderMaterial({
  defines,uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`varying vec3 W;void main(){W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,
  fragmentShader:glsl+`
  #ifdef MOON
  uniform vec3 crew[5];
  #endif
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
   #ifdef MOON
   for(int j=0;j<5;j++){
    vec2 offset=p-crew[j].xz;
    col*=1.-.69*exp(-dot(offset,offset*vec2(3.9,5.8))-max(0.,crew[j].y-.9)*2.);
   }
   #endif
   col=mix(col,vec3(.235,.314,.45),fog);
   gl_FragColor=vec4(col,(1.-smoothstep(53.,90.,d))*smoothstep(.02,.24,cameraPosition.y));
  }`
 }))
 floor.renderOrder=-25;floor.position.y=-.012;scene.add(floor)
 hall.rotation.y=-Math.PI/2
 hall.scale.set(3.42,2.28,3.49);hall.position.set(15.705,-3.65,33)
 scene.add(hall)
 const skyline=new T.Group()
 scene.add(skyline)
 const rand=random(4182),towers=[],caps=[],windows=[]
 for(let i=0;i<88;i++){
  const a=i*tau/88,r=55+rand()*11,w=.67+rand()*1.25,h=rand()*15+(i%4===0?11:1)
  const x=Math.sin(a)*r,z=Math.cos(a)*r+7
  towers.push(new T.CylinderGeometry(.85*w,w,h+6,8).translate(x,h/2-3,z))
  caps.push(new T.ConeGeometry(w,w*4,8).translate(x,h+w*2,z))
  windows.push(new T.CylinderGeometry(.95*w,.95*w,.15,8).translate(x,h-.28,z))
 }
 for(let i=0;i<52;i++){
  const arc=(r,y,w,h)=>new T.BoxGeometry(w,h,.7).translate(0,y,r).rotateY(i*tau/52).translate(0,0,7)
  towers.push(arc(51,-1,6.28,8.9))
  windows.push(arc(50.9,3.32,6.28,.11))
  for(const x of [-2,-.66,.66,2]){
   caps.push(new T.BoxGeometry(1,2.47,.2).translate(x,1.35,50.47).rotateY(i*tau/52).translate(0,0,7))
   towers.push(new T.BoxGeometry(.55,.82,.79).translate(x,3.73,51).rotateY(i*tau/52).translate(0,0,7))
  }
 }
 for(const [parts,color] of [[towers,0x151d32],[caps,0x0c1225],[windows,0x88755f]])
  skyline.add(new T.Mesh(join(parts),new T.MeshBasicMaterial({color})))
 const hemi=new T.HemisphereLight(0xe6ecff,0xa6a2bd,1.25),key=new T.DirectionalLight(0xffefe6,1.91),rim=new T.DirectionalLight(0x96c6ff,2.56),kick=new T.DirectionalLight(0xff87a7,.54)
 const spark=new T.PointLight(0xfcc373,0,6,1.8)
 scene.add(hemi,key,rim,kick,spark)
 return (cam,t,hero,enemy,hit)=>{
  const back=V(0,0,1).applyQuaternion(cam.quaternion),right=V(1,0,0).applyQuaternion(cam.quaternion)
  key.position.copy(back).addScaledVector(right,-.42).y+=.9
  rim.position.copy(back).negate().addScaledVector(right,.55).y+=.6
  kick.position.copy(right).negate().y+=.14
  sky.position.copy(cam.position);floor.visible=cam.position.y>.02
  if(act){
   skyline.visible=act.clock.value<299
   hall.visible=floor.visible=act.clock.value<267&&cam.position.y>.02
   rim.intensity=2.56+1.45*act.air.value
   scene.fog.density=.015+.012*act.air.value
  }
  u.moment.value=t;u.hit.value=hit;u.hero.value.copy(hero);u.other.value.copy(enemy)
  spark.position.copy(enemy).addScaledVector(back,.5);spark.color.copy(u.tint.value);spark.intensity=hit*3
 }
}

const vertexShader=`
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
const frag=`
varying vec2 st;
uniform sampler2D frame,light,zbuffer;
uniform vec2 stepUV,depth;
uniform float focus,rush,veil,cut;
const vec2 axis=vec2(.5625,1.);
vec3 gather(vec2 at){return texture2D(frame,at).rgb;}
void main(){
 #ifdef LOW
  vec2 d=stepUV*1.3;
  vec3 bright=.25*(gather(st+d)+gather(st-d)+gather(st+vec2(-d.x,d.y))+gather(st+vec2(d.x,-d.y)));
  float power=max(bright.r,max(bright.g,bright.b));
  gl_FragColor=vec4(bright*smoothstep(.53,.96,power),1.);
 #else
  float z=texture2D(zbuffer,st).r;
  float distance=depth.x*depth.y/(depth.y-z*(depth.y-depth.x));
  float circle=abs(1.-focus/max(.02,distance));
  vec2 radius=axis*smoothstep(.1,.95,circle)*mix(.00065,.0037,1.-smoothstep(.6,4.3,focus));
  vec3 col=2.*gather(st);
  vec3 lightSum=texture2D(light,st).rgb;
  vec2 radial=st-.5;
  vec2 dir=vec2(.92388,.38268);
  for(int i=0;i<8;i++){
   float r=.4+.6*fract(float(i)*.382);
   col+=gather(st+dir*radius*r-radial*rush*.023*float(i));
   lightSum+=texture2D(light,st+dir*axis*(.0045+.02*r*r)).rgb;
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  col*=.1;
  col+=lightSum*.045*(1.-col);
  col=mix(vec3(dot(col,vec3(.299,.587,.114))),col,1.055);
  col=col*vec3(1.035,1.018,1.023)-vec3(.006,.008,.002);
  float falloff=dot(radial,radial);
  col*=1.-.34*falloff;
  col=mix(col,vec3(.9,.94,1.),veil);
  gl_FragColor=vec4(mix(col,vec3(.019,.021,.051),cut),1.);
 #endif
}`
export function lens(renderer,scene,camera,release){
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const rt=new T.WebGLRenderTarget(1,1,{samples:renderer.domElement.width>=1152?4:0,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const glow=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const uniforms={frame:{value:rt.texture},light:{value:glow.texture},zbuffer:{value:rt.depthTexture},
  stepUV:{value:new T.Vector2()},depth:{value:new T.Vector2(camera.near,camera.far)},focus:{value:1},veil:{value:0},rush:{value:0},cut:{value:0}}
 const screen=new T.PlaneGeometry(2,2)
 const pass=defines=>new T.Mesh(screen,new T.ShaderMaterial({defines,uniforms,vertexShader,fragmentShader:frag,depthTest:false,depthWrite:false}))
 const down=pass({LOW:1}),grade=pass({})
 release.push(screen,down.material,grade.material,rt,glow)
 return function frame(f,blurCues,head,cue){
  const {width,height}=renderer.domElement
  if(rt.width!==width||rt.height!==height){
   rt.setSize(width,height);glow.setSize(Math.ceil(width/4),Math.ceil(height/4))
   uniforms.stepUV.value.set(1/width,1/height)
  }
  const near=camera.position.distanceTo(head)
  uniforms.focus.value=near
  let blur=0
  for(const [a,b,intensity]of blurCues)if(f>=a&&f<b)blur=Math.max(blur,intensity*Math.sin((f-a)*Math.PI/(b-a)))
  if(cue)for(const [a,b,k] of [[82,91,.33],[104,111,.28],[116,126,.151],[294,309,.15],[386,392,.2],[440,448,.25],[451,459,.82],[553,569,.142]]){
   if(f>=a&&f<b)blur=k*Math.sin((f-a)*Math.PI/(b-a))
  }
  uniforms.rush.value=blur
  uniforms.veil.value=cue?.flash??.57*fade(f,347,355)*fade(f,366,360)
  uniforms.cut.value=cue?0:.84*fade(f,412,420)
  renderer.setRenderTarget(rt);renderer.render(scene,camera)
  renderer.setRenderTarget(glow);renderer.render(down,ortho)
  renderer.setRenderTarget(null);renderer.render(grade,ortho)
 }
}
