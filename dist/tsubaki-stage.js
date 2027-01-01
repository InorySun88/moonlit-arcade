import * as T from './vendor/three.js'
import {V,fade,random,tau} from './geometry.js'

const glsl=`
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
float cloud(vec2 p){
 float f=0.;float a=.53;
 for(int i=0;i<5;i++){f+=a*noise(p);a*=.49;p=mat2(1.77,1.11,-1.11,1.77)*p+41.3;}
 return f;
}
float glint(float d,float k){return exp(-k*abs(d));}
uniform float moment,hit,dusk,disc;
uniform vec3 hero,other,tint;
varying vec3 W;
`
export function gallery(scene,shell,pit,impact){
 const u={descent:{value:false},charge:{value:0},pit:{value:V(...pit)},rise:{value:0},disc:{value:1},moment:{value:0},hit:{value:0},dusk:{value:1},hero:{value:V()},other:{value:V()},tint:{value:new T.Color(0xff334c)}}
 scene.background=new T.Color(0x141d38)
 scene.fog=new T.FogExp2(0x273a62,.015)
 const sky=new T.Mesh(new T.SphereGeometry(350,36,20),new T.ShaderMaterial({
  uniforms:u,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 W;void main(){ W=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:glsl+`
  uniform float rise,charge;
  float streaks(vec2 p,float lanes,float velocity){
    float x=p.x*lanes,cell=floor(x),r=hash(vec2(cell,lanes));
    float t=p.y+rise*velocity*(.64+.52*r);
    float y=t*(.98+2.05*r)+21.*r;
    float dx=abs(fract(x)-(.17+.66*hash(vec2(lanes,cell))));
    float w=.016+.027*r,aa=max(fwidth(x),.005);
    float shaft=1.-smoothstep(w*.3,w+aa,dx);
    float trail=1.-smoothstep(.01,.25,dx);
    float z=fract(y),a=1.-smoothstep(.06,.58,z);
    float dash=smoothstep(0.,.038,z)*a;
    float spark=pow(max(0.,1.-abs(z-.056)*13.),3.);
    float opacity=smoothstep(.26,.95,noise(vec2(cell,t*.62)));
    return (shaft*(dash+spark*.74)+trail*dash*.18)*opacity*(.39+.61*r);
  }
  vec3 flight(vec2 p){
    float second=smoothstep(1.04,1.33,rise);
    float accent=exp(-abs(rise-1.22)*17.)+.44*exp(-rise*9.);
    p.x*=1.+p.y*.066;
    float y=p.y+rise*1.37;
    float plum=cloud(vec2(p.x*3.6,y*.68));
    float mist=cloud(vec2(9.*p.x+plum*.48,y*.94+3.));
    float smoke=smoothstep(.24,.82,plum+.36*(mist-.5));
    vec3 shadow=mix(vec3(.014,.009,.065),vec3(.058,.004,.065),second);
    vec3 bright=mix(vec3(.215,.205,.62),vec3(.36,.037,.219),second);
    vec3 sky=mix(shadow,bright,.12+.88*smoke*smoke);
    float air=pow(max(0.,1.-.56*abs(p.x)-.48*abs(p.y-.51)),2.);
    sky+=mix(vec3(.15,.24,.38),vec3(.32,.158,.22),second)*air;
    float curtains=pow(noise(vec2(p.x*51.,y*.9)),5.);
    sky+=bright*(.46*curtains+.18*mist+.11*hit);
    vec3 cold=mix(vec3(.52,.68,1.),vec3(1.,.41,.45),second);
    float bands=.19*streaks(p,62.,1.16)+.52*streaks(p,34.,1.91)+.97*streaks(p,12.,3.15);
    sky+=mix(cold,vec3(1.),.31)*bands*(.48+smoothstep(.06,.56,abs(p.x)));
    return sky+vec3(.215,.18,.28)*accent+vec3(.094,.025,.021)*hit*hit;
  }
  void main(){
   if(rise>0.){
     vec3 d=mat3(viewMatrix)*W;
     gl_FragColor=vec4(flight(d.xy/(-d.z*vec2(.5435,.30573))),1.);
     return;
   }
   vec3 v=normalize(W);
   vec2 uv=vec2(atan(v.z,v.x),asin(v.y));
   vec3 M=normalize(vec3(.58,.35,1.));float d=length(v-M)+disc;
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
   base=mix(base,base*mix(vec3(.55,.65,.84),tint*1.5,.32),1.-dusk);
   if(cameraPosition.y>100.&&v.y<.12&&charge==0.){
     vec2 p=v.xz/max(.12,.2-v.y)*6.+cameraPosition.xz*.044;
     float bank=cloud(p+vec2(t,0.));
     float fine=cloud(3.8*p+bank);
     float edge=smoothstep(.34,.81,bank+.26*(fine-.5));
     vec3 mist=mix(vec3(.035,.038,.128),vec3(.28,.315,.57),edge);
     mist+=vec3(.16,.085,.138)*fine*edge+.091*haze;
     base=mix(base,mist,1.-smoothstep(-.42,.09,v.y));
   }
   if(charge>0.){
     vec3 dir=mat3(viewMatrix)*v;
     vec2 p=dir.xy/(-dir.z*.30573)-vec2(.29,.11);
     float r=length(p),angle=atan(p.y,p.x);
     float fuel=cloud(p*vec2(1.35,1.85)+vec2(-.4,.65)*moment);
     float light=glint(r-.57,2.4);
     vec3 ink=mix(vec3(.014,.012,.072),vec3(.145,.225,.53),fuel*fuel*1.68);
     ink+=(.28+.86*fuel)*vec3(.17,.275,.43)*light;
     float ring=.862+.031*sin(moment*6.);
     ink+=vec3(1.,.63,.37)*(.72*glint(r-ring,310.)+.29*glint(r-ring-.036,480.)+.17*glint(r-ring,8.))*(.5+.46*sin(angle*2.-moment*2.6));
     ink+=vec3(.87,.12,.20)*glint(p.x+.67+p.y*.64,3.)*fuel;
     base=mix(base,ink+lum,charge);
   }
   gl_FragColor=vec4(base+hit*.065*tint,1.);
  }`
 }))
 sky.renderOrder=-50;sky.frustumCulled=false;scene.add(sky)
 const floor=new T.Mesh(new T.PlaneGeometry(215,255).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`varying vec3 W;void main(){W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,
  fragmentShader:glsl+`
  uniform vec3 pit;
  uniform bool descent;
  float line(float x,float thick){float w=max(.0001,fwidth(x));return 1.-smoothstep(thick,thick+w,abs(x));}
  void main(){
   vec2 p=W.xz;
   if(pit.z>0.&&length(p-pit.xy)<pit.z)discard;
   float d=length(cameraPosition-W);
   vec3 V=normalize(cameraPosition-W);
   float fog=1.-exp(-pow(.020*d,2.));
   vec2 court=p-(hero.y>8.||pit.z>0.?vec2(-11.5,58.):vec2(0.,5.));
   float rad=length(court),angle=atan(court.x,court.y);
   float f=noise(p*1.6),ch=cloud(p*vec2(2.,.84)+f*.55);
   float vein=glint(ch-.42,90.);
   vec2 tile=vec2(rad,angle*12./3.1415926+step(.5,fract(rad*.5))*.5);
   vec2 sep=abs(fract(tile+.5)-.5);
   float gap=max(line(sep.x,.005),line(sep.y,.002)*smoothstep(1.,3.,rad));
   vec3 col=mix(vec3(.09,.106,.165),vec3(.201,.238,.315),f*.33+ch*.65);
   col+=.063*vein;col-=.082*gap;
   vec3 reflected=reflect(-V,vec3(0.,1.,0.));
   float shine=pow(max(0.,dot(reflected,normalize(vec3(.58,.35,1.)))),45.);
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
   float height=smoothstep(4.,12.,hero.y);
   col=mix(col*(.5+.5*dusk),vec3(.235,.314,.45),fog+(1.-fog)*height*(.21+.24*ch));
   float alpha=1.-smoothstep(53.,90.,d);
   if(descent&&hero.y>100.){
     vec2 delta=p-vec2(0.,34.);
     float radius=length(delta),a=atan(delta.y,delta.x);
     float rim=line(radius-37.,.21)+line(radius-39.,.13)+line(radius-48.,.34);
     float pave=abs(fract(radius/3.+.5)-.5);
     float sector=abs(fract(32.*a/3.14159+.5)-.5);
     float joints=line(pave,.012)+line(sector,.01)*smoothstep(8.,24.,radius);
     float petal=abs(sin(4.*a));
     float arms=line(radius-30.+14.*petal,.153)+line(radius-28.9+14.*petal,.08);
     arms+=line(radius-20.+10.*abs(cos(4.*a)),.122)+line(radius-7.,.108);
     arms+=line(abs(sin(16.*a))-.55,.027)*(1.-smoothstep(.65,1.11,abs(radius-38.)));
     float courts=line(abs(delta.x)-12.,.25)+line(abs(delta.y)-12.,.25);
     float border=1.-smoothstep(50.,53.,radius);
     vec3 rock=mix(vec3(.063,.081,.155),vec3(.244,.294,.406),cloud(p*.047));
     vec3 stone=rock*(.55+.65*border)-.035*joints;
     stone+=vec3(.58,.414,.218)*(.42*rim+.37*arms);
     stone+=.046*(1.-smoothstep(8.,46.,radius));
     stone+=.064*courts*(1.-border)*(1.-smoothstep(72.,127.,radius));
     float mist=smoothstep(30.,134.,radius)*(.41+.41*cloud(p*.024));
     stone=mix(stone,vec3(.133,.151,.281),mist);
     col=mix(col,stone,smoothstep(29.,96.,d));
     alpha=1.-smoothstep(93.,258.,radius);
   }
   gl_FragColor=vec4(col,alpha*smoothstep(.02,.24,cameraPosition.y));
  }`
 }))
 floor.renderOrder=-25;floor.position.y=-.012;scene.add(floor)
 const city=new T.Group(),rng=random(4182)
 scene.add(city)
 // The back wall follows the cut into the last courtyard.
 const batches=[],matrix=new T.Matrix4(),turn=new T.Matrix4()
 const stone=new T.MeshBasicMaterial({color:0x151d32}),trim=new T.MeshBasicMaterial({color:0x88755f})
 const slate=new T.MeshBasicMaterial({color:0x0c1225}),gold=new T.MeshBasicMaterial({color:0xab947b})
 function part(shape,mat){
   const batch={shape,mat,poses:[]}
   batches.push(batch)
   return (x,y,z,w,h,d,a=0,lateral=0)=>{
     matrix.makeScale(w,h,d).setPosition(lateral,y,z).premultiply(turn.makeRotationY(a))
     matrix.elements[12]+=x;matrix.elements[14]+=7
     batch.poses.push(matrix.clone())
   }
 }
 const box=m=>part(new T.BoxGeometry(),m)
 const block=box(stone),ledge=box(trim),alcove=box(slate),window=box(gold)
 const column=part(new T.CylinderGeometry(.85,1,1,8),stone)
 const ring=part(new T.CylinderGeometry(1,1,1,8),trim)
 const peak=part(new T.ConeGeometry(.9,1,8),slate)
 const finial=part(new T.ConeGeometry(.13,1,8),trim)
 for(let i=0;i<88;i++){
   const angle=i*tau/88,r=55+rng()*11,w=.67+rng()*1.25,h=rng()*15+(i%4===0?11:1)
   const x=Math.sin(angle)*r,z=Math.cos(angle)*r
   column(x,(h-6)/2,z,w,h+6,w)
   ring(x,h+.18,z,w,.34,w);ring(x,h-3.48,z,w*1.05,.1,1.05*w)
   peak(x,h+.3+2*w,z,w,4*w,w);finial(x,h+.4+4.42*w,z,w,w*1.3,w)
   for(let k=0;k<8;k++){
     const a=(k+.5)*tau/8
     for(let j=0;j<5;j++)if(rng()>=.35){
       const t=.85*w
       window(x+Math.sin(a)*t,h-1.55-j*2.65,z+Math.cos(a)*t,.125*w,1.25,.085)
     }
   }
 }
 for(let i=0;i<52;i++){
   const a=i*tau/52
   block(0,-1,51,6.27,8.9,.9,a)
   ledge(0,3.35,50.5,6.25,.11,.28,a)
   alcove(0,3.11,50.6,6.25,.25,.4,a)
   for(const x of [-2,-.66,.66,2]){
     alcove(0,1.35,50.47,1,2.47,.2,a,x)
     if((i*13+Math.round(x*3))%5)window(0,1.47,50.34,.104,1.57,.11,a,x)
     ledge(0,1.6,50.33,.53,.057,.14,a,x)
     block(0,3.73,51,.55,.82,.79,a,x)
   }
 }
 for(const {shape,mat,poses} of batches){
   const group=new T.InstancedMesh(shape,mat,poses.length)
   poses.forEach((m,i)=>group.setMatrixAt(i,m))
   city.add(group)
 }
 shell.rotation.y=-Math.PI/2
 shell.scale.set(3.42,2.28,3.49)
 shell.position.set(15.705,-3.65,33)
 city.add(shell)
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
 const spark=new T.PointLight(0xfcc373,0,6,1.8)
 scene.add(hemi,key,rim,kick,spark)
 const back=V(),right=V()
 return (cam,f,hero,enemy,hit,rising)=>{
   const surge=fade(f,130,135.4)*fade(f,157,151.6),dark=fade(f,233,342),endLight=fade(f,493,534)
   floor.material.depthWrite=f>=impact
   u.pit.value.z=f>=impact?pit[2]:0
   u.rise.value=rising?(f-276)/30:0
   const after=f-(impact+23),portrait=f>=498&&f<518,poise=after>=-14&&after<-2
   u.charge.value=portrait?1:0
   const descent=f>=560&&f<impact
   u.descent.value=descent
   const far=descent?1300:480
   if(cam.far!==far){cam.far=far;cam.updateProjectionMatrix()}
   floor.scale.setScalar(descent?3:1)
   city.visible=!rising&&!portrait&&!poise&&(cam.position.y<90||descent)
   sparks.visible=city.visible&&cam.position.y<90
   city.position.z=f>=178?27:0
   shell.visible=f<277
   back.set(0,0,1).applyQuaternion(cam.quaternion)
   right.set(1,0,0).applyQuaternion(cam.quaternion)
   hemi.intensity=1.25*(1-.21*surge-.436*dark)
   rim.intensity=2.56*(1+surge+endLight)
   rim.color.setRGB(.58+.40*surge+.42*endLight,.32-.18*surge+.04*endLight,.64-.52*endLight-.31*surge)
   if(rising){
     const flare=fade(f,306,316)
     rim.color.setRGB(.66+.63*flare,.59-.34*flare,1.5-.86*flare)
     rim.intensity=5.2+hit*1.64
   }
   if(f>=480&&f<539){
     const lift=fade(f,480,494)*fade(f,538,532)
     rim.color.setRGB(.63,.54,1.)
     rim.intensity+=lift*3.2
     kick.intensity=.54+.68*lift
   }else kick.intensity=.54
   key.position.copy(back).addScaledVector(right,-.42).y+=.9
   rim.position.copy(back).negate().addScaledVector(right,.55).y+=.6
   kick.position.copy(right).negate().y+=.14
   sky.position.copy(cam.position)
   floor.visible=!rising&&!portrait&&!poise&&cam.position.y>.02
   u.disc.value=f<178||f>=355?0:1
   u.moment.value=f/30;u.dusk.value=1-.23*surge-.41*dark
   u.hit.value=hit;u.hero.value.copy(hero);u.other.value.copy(enemy)
   spark.position.copy(enemy).addScaledVector(back,.5);spark.color.copy(u.tint.value);spark.intensity=hit*(rising?8:5)
   if(poise){
     rim.color.setRGB(.56,.68,1.)
     rim.intensity=5.4
     spark.position.copy(hero).addScaledVector(right,.52).addScaledVector(back,.24).y+=.82
     spark.intensity=.37+.54*fade(after,-14,-8)
   }
   if(after>=0){
     const flame=fade(after,-1,1)*fade(after,27,3)
     rim.color.setRGB(1,.34,.095)
     rim.intensity+=flame*5.1
     spark.position.set(pit[0],.86,pit[1])
     spark.color.setRGB(1,.17,.034)
     spark.intensity=28*flame
   }
   if(f>=484&&f<532){
     spark.position.copy(hero).addScaledVector(right,-.42).addScaledVector(back,.07).y+=1.08
     spark.color.setRGB(1,.168,.075)
     spark.intensity=fade(f,484,503)*(.52+1.4*fade(f,505,511)+.6*fade(f,518,530))
   }
 }
}

const vertexShader=`
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
const frag=`
varying vec2 st;
uniform sampler2D frame,light,zbuffer;
uniform vec2 stepUV,depth;
uniform float focus,rush;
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
  gl_FragColor=vec4(col,1.);
 #endif
}`
export function lens(scene,camera,lite){
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const rt=new T.WebGLRenderTarget(1,1,{samples:lite?0:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const glow=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const uniforms={frame:{value:rt.texture},light:{value:glow.texture},zbuffer:{value:rt.depthTexture},
  stepUV:{value:new T.Vector2()},depth:{value:new T.Vector2(camera.near,camera.far)},focus:{value:1},rush:{value:0}}
 const screen=new T.PlaneGeometry(2,2)
 const pass=defines=>new T.Mesh(screen,new T.ShaderMaterial({defines,uniforms,vertexShader,fragmentShader:frag,depthTest:false,depthWrite:false}))
 const down=pass({LOW:1}),grade=pass({})
 const size=new T.Vector2(),viewport=new T.Vector4(),clear=new T.Color()
 function render(renderer,focus,blur){
   renderer.getDrawingBufferSize(size)
   const w=Math.min(size.x,size.y*16/9),h=w*9/16
   const width=Math.round(Math.min(w,lite?1280:1920)),height=Math.round(width*9/16)
   if(rt.width!==width||rt.height!==height){
     rt.setSize(width,height)
     glow.setSize(Math.ceil(width/4),Math.ceil(height/4))
     uniforms.stepUV.value.set(1/width,1/height)
   }
   uniforms.depth.value.y=camera.far
   uniforms.focus.value=camera.position.distanceTo(focus)
   uniforms.rush.value=blur
   const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel()
   try{
     renderer.setRenderTarget(rt);renderer.render(scene,camera)
     renderer.setRenderTarget(glow);renderer.render(down,ortho)
   }finally{renderer.setRenderTarget(target,face,level)}
   renderer.getViewport(viewport)
   const dpr=renderer.getPixelRatio(),alpha=renderer.getClearAlpha()
   renderer.getClearColor(clear)
   renderer.setClearColor(0x050615)
   renderer.setViewport((size.x-w)/2/dpr,(size.y-h)/2/dpr,w/dpr,h/dpr)
   try{renderer.render(grade,ortho)}
   finally{renderer.setViewport(viewport);renderer.setClearColor(clear,alpha)}
 }
 function dispose(){
   rt.dispose();glow.dispose();screen.dispose();down.material.dispose();grade.material.dispose()
 }
 return {render,dispose}
}
