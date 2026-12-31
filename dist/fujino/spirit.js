import * as T from '../vendor/three.js'
import {V,random,fade,tau,clamp} from '../geometry.js'
const {sin,cos,PI,max,abs,pow,sqrt}=Math
const gate=(f,a,b,c,d)=>fade(f,a,b)*fade(f,d,c)
const add={transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true}
const noise=`
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
float fire(vec2 p){return .56*noise(p)+.28*noise(p*2.21+12.37)+.16*noise(p*5.24+27.71);}
`
function put(root,g,mat,priority){
 const m=new T.Mesh(g,mat);m.renderOrder=priority;m.frustumCulled=false;root.add(m);return m
}
export function flares(parent,n){
 const g=new T.PlaneGeometry(1,1)
 const m=new T.ShaderMaterial({...add,uniforms:{light:{value:0}},
  vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float light;void main(){
   float d=length(p*vec2(1.,.68)),s=exp(-abs(p.y)*31.)*pow(max(0.,1.-abs(p.x)),3.);
   vec3 c=vec3(1.,.41,.057)*exp(-d*5.)+vec3(1.,.84,.29)*s;
   gl_FragColor=vec4(c,light*(1.-smoothstep(.6,1.,d)));
  }`})
 return Array.from({length:n},()=>put(parent,g,m,12))
}
function eyes(root,nodes,touch){
 const energy={value:0}
 const surface=nodes.Portrait.material
 surface.onBeforeCompile=s=>{
  s.uniforms.iris=energy
  s.fragmentShader='uniform float iris;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 ep=(vMapUv-vec2(vMapUv.x<.5?.309:.695,.4875))/vec2(.048,.039);
   float r=length(ep);
   float irisMask=(1.-smoothstep(.86,1.08,r))*smoothstep(-.97,-.39,ep.y)*(1.-smoothstep(.79,1.,ep.y));
   float pupil=smoothstep(.235,.355,length(ep-vec2(0.,-.045)));
   float fiber=.88+.12*sin(atan(ep.y,ep.x)*42.+r*8.);
   vec3 glow=vec3(1.62,.61,.024)*(.75+.48*ep.y)*fiber;
   glow+=vec3(1.07,.72,.13)*exp(-abs(r-.68)*11.);
   glow*=1.-.8*smoothstep(.71,.96,r);
   glow+=vec3(1.,1.,.4)*smoothstep(.18,.62,diffuseColor.g);
   glow*=.004+.996*pupil;
   glow+=1.7*(1.-smoothstep(.058,.156,length(ep-vec2(-.24,-.17))));
   outgoingLight=mix(outgoingLight,glow,.972*iris*irisMask);
   #include <opaque_fragment>
  `)
 }
 surface.needsUpdate=true
 const sparks=flares(root,2),v=V()
 return (f,cam,on)=>{
  const heat=on?(gate(f,269,287,337,351)+.79*gate(f,touch-9,touch,touch+42,touch+52))*(1-.97*Math.exp(-(((f-309)/1.58)**2))):0
  energy.value=heat
  for(let i=0;i<2;i++){
   const spark=sparks[i];spark.visible=heat>.003
   if(!spark.visible)continue
   spark.position.set((2*i-1)*.0379,.0547,.077).applyMatrix4(nodes.head.matrixWorld)
   const face=V(0,0,1).transformDirection(nodes.head.matrixWorld)
   const front=fade(v.subVectors(cam.position,spark.position).normalize().dot(face),.45,.92)
   spark.position.addScaledVector(v,.006)
   spark.quaternion.copy(cam.quaternion)
   const flare=gate(f,310,312,315,320)
   spark.scale.set(.094+.089*flare,.037,1)
   spark.material.uniforms.light.value=heat*(.06+.121*flare)*front
  }
 }
}
export function lion(parent,texture,u,relief){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(relief.p.flat(),3))
 g.setAttribute('uv',new T.Float32BufferAttribute(relief.uv.flat(),2))
 g.setIndex(relief.f);g.computeVertexNormals()
 const m=new T.ShaderMaterial({...add,side:T.FrontSide,depthWrite:false,blending:T.NormalBlending,uniforms:{drive:{value:0},ink:{value:0},...u,atlas:{value:texture}},
  vertexShader:`
  varying vec2 v; varying vec3 shape,N;uniform float jaw,drive;
  void main(){
   v=uv;shape=position;N=normalMatrix*normal;
   vec3 a=position;
   float lower=smoothstep(.184,.441,-a.y)*(1.-smoothstep(.16,.39,abs(a.x)));
   a.y-=jaw*lower*.216;
   a.z+=jaw*(.09*lower+.036);
   a.x*=1.+jaw*.072;
   vec4 view=modelViewMatrix*vec4(a,1.);
   // Sweep the trailing cheek behind the wielder while the jaws cross the foe.
   view.z-=2.7*drive*smoothstep(.08,.43,-position.x);
   gl_Position=projectionMatrix*view;
  }`,
  fragmentShader:noise+`
  varying vec2 v;varying vec3 shape,N;uniform sampler2D atlas;uniform float moment,life,flare,release,ink,jaw;
  void main(){
   vec3 tex=texture2D(atlas,v).rgb;
   float gold=dot(tex,vec3(.61,.34,.05));
   float r=length(shape.xy*vec2(1.13,1.06)),outer=smoothstep(.47,.91,r);
   float flux=fire(shape.xy*vec2(14.,6.)+vec2(moment*.47,-moment*1.4));
   float fur=fire(shape.xy*vec2(36.,12.)+vec2(0.,-moment*3.));
   float light=pow(max(gold,0.),.52);
   float jet=.44*flux+.234*fur+.27*gold;
   float rim=1.-abs(normalize(N).z);
   float heat=.74*light+(.06+.53*outer)*jet+.13*rim;
   vec3 c=mix(vec3(.12,.021,.004),vec3(1.,.419,.025),smoothstep(.03,.71,heat));
   c+=vec3(.51,.56,.43)*smoothstep(.59,1.01,heat);
   c+=vec3(.28,.16,.05)*(fur-.51+flare*.54)*(.37+.63*outer);
   vec2 ep=(v-vec2(v.x<.5?.4798:.5249,.2842))/vec2(.0072,.0046);
   ep.y+=sign(v.x-.5)*ep.x*.48;
   float d=length(ep);
   c+=vec3(1.7,1.53,.83)*(1.-smoothstep(.28,1.16,d))+vec3(1.,.45,.03)*exp(-d*1.44);
   if(ink<.5&&jaw>0.){
    // Keep the two pairs of teeth bright as the mouth opens.
    vec2 fang=vec2(abs(v.x-.5)-.012,v.y-.313);
    float gap=1.-smoothstep(.011,.018,abs(v.x-.5));
    gap*=smoothstep(.310,.314,v.y)*(1.-smoothstep(.321,.326,v.y))*smoothstep(0.,.35,jaw);
    float ivory=(1.-smoothstep(.0013,.0031,abs(fang.x)))*smoothstep(.15,.65,gold);
    c*=1.-.74*gap;
    c+=vec3(1.63,1.25,.67)*ivory*gap*min(1.,jaw*1.24);
   }
   float burn=smoothstep(.02,.24,1.-outer+.54*flux-.25);
   float hair=smoothstep(.004,.119,tex.r-tex.b*.84);
   float ember=1.-smoothstep(.66,.94,r+.4*(.48-flux)+.19*(.46-fur));
   float a=(.51+.41*light+.12*jet)*burn*ember*mix(1.,hair,smoothstep(.49,.79,r));
   float wave=shape.x*.44+1.12-1.65*release+.62*(flux-.48);
   float dissolve=smoothstep(-.16,.25,wave);
   c+=vec3(.55,.28,.049)*release*(1.24+.49*gold)+vec3(1.,.67,.23)*exp(-abs(wave)*8.);
   a*=dissolve*(1.-release*.39);
   a*=smoothstep(-.83,-.53,shape.y+.22*(flux-.5));
   a*=1.-.87*smoothstep(.03,.28,release)*(1.-smoothstep(-.52,.095,shape.y));
   c.g=mix(c.g,min(c.g,.72),.77*smoothstep(.04,.33,release)*outer);
   if(ink>.5){
    // Pressure propagates from the mouth up to the brow. Edges cool to a split gold bevel.
    vec2 z=shape.xy;
    float dist=length((z+vec2(0.,.47))*vec2(.97,.88));
    float grit=fire(z*62.);
    float edge=release*1.59-dist+.139*(grit-.48);
    float etched=smoothstep(-.06,.06,edge);
    float wavefront=exp(-abs(edge)*19.);
    float level=.79*light+.039*(grit-.49);
    float theta=atan(z.y+.48,z.x);
    float facet=floor((theta+3.14159)*33.);
    float radial=hash(vec2(facet,1.4));
    float ray=fract((theta+3.14159)*33.);
    float lengthRay=.185+.203*radial+.046*(grit-.49);
    float chisel=1.-smoothstep(lengthRay-.058,lengthRay+.04,dist+.049*ray);
    float focus=chisel*(.10+.47*radial+.24*(1.-ray))+.64*exp(-dist*dist*14.);

    float facetGlow=hash(floor(z*17.+noise(31.*z)*1.03));
    float chip=smoothstep(.147,.245,level);
    float line=exp(-abs(level-.237)*61.)+.77*exp(-abs(level-.48)*56.);
    float deep=1.-smoothstep(.08,.206,level);
    float strata=.48*noise(z*52.)+.52*noise(z*114.);
    vec3 slate=mix(vec3(.045,.018,.06),vec3(.16,.058,.025),strata);
    vec3 redGold=vec3(.61,.18,.023);
    vec3 lit=mix(redGold,vec3(1.05,.65,.138),smoothstep(.33,.49,level));
    lit=mix(lit,vec3(1.,.86,.55),smoothstep(.59,.67,level));
    c=mix(slate,lit,chip);
    c*=.74+.27*strata+.19*facetGlow+.09*flare;
    c+=vec3(1.,.76,.26)*(line+.038*flare+.86*wavefront);
    c+=vec3(1.,.83,.48)*focus*(.61+.42*flare);
    c+=vec3(1.,.84,.56)*1.32*(1.-smoothstep(.3,1.12,d));
    float edgeNoise=.23*(fire(z*19.)-.49)+.064*(grit-.49);
    float border=1.-smoothstep(.76,.79,r+edgeNoise);
    float bevel=exp(-abs(r+edgeNoise-.76)*104.);
    c+=vec3(1.,.75,.24)*.91*bevel;
    a=etched*border*(.48+.264*deep+.21*line+.12*flare+.32*bevel+.5*wavefront+.19*focus);
    a*=mix(1.,hair,smoothstep(.61,.91,r));
   }
   gl_FragColor=vec4(c,life*min(.98,a));
  }`})
 put(parent,g,m,4)
 const glowing=flares(parent,2)
 for(let i=0;i<2;i++){
  const p=glowing[i]
  p.position.set(i?.283:-.222,.231,.277)
  p.rotation.z=i?.215:-.215
  p.scale.set(1.06,.28,1)
 }
 return glowing[0].material.uniforms.light
}

function mane(parent,u){
 const rng=random(1429),verts=[],uv=[],seeds=[],tri=[]
 const N=36
 for(let j=0;j<110;j++){
  const long=j>=72,sign=j%2===0?1:-1
  const a=j*2.39996323,seed=rng(),level=rng(),depth=rng()
  let angle=a
  const w=(.115+.186*level)*(long?1.08:1)
  const len=.48+.57*depth,base=verts.length/3
  for(let k=0;k<=N;k++){
   const t=k/N
   let x,y,z,dx,dy,dz
   if(!long){
    angle=a+(.27+.14*seed)*sin(4.84*t+1.4*seed)*t
    const radius=.48+len*t
    x=cos(angle)*radius*1.14;y=sin(angle)*radius+.09*t+.19*t*t;z=-.12-.23*seed+.11*sin(t*PI)+.12*cos(angle)
    dx=-sin(angle);dy=cos(angle);dz=.15*sin(8*t+seed)
   }else{
    angle=.05+.36*depth+t*(1.01+.95*depth)
    const r=.59+.62*sin(2.88*t)+.32*level*t
    x=sign*r*cos(angle*.77)
    y=.35*level+.15-(1.74+.36*seed)*t+.16*sin(t*6.+seed*4.2)
    z=-.26+sin(angle)*t*(1.21+depth*.74)
    dx=sign*cos(angle);dy=sin(angle)*.31;dz=sin(angle)
   }
   for(const m of [-1,1]){
    const width=w*(.1+.74*sin(.33+PI*t*.85))*(1.-.64*t)*m
    verts.push(x+width*dx,y+width*dy,z+width*dz)
    uv.push(t,m);seeds.push(seed,long?1:0,level)
   }
   const id=base+k*2
   if(k)tri.push(id-2,id-1,id,id,id-1,id+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));g.setIndex(tri)
 const mat=new T.ShaderMaterial({...add,uniforms:u,vertexShader:`
  varying vec2 p;varying vec3 s;
  attribute vec3 seed;uniform float moment,release,drive;
  void main(){
   p=uv;s=seed;
   vec3 a=position;
   float t=uv.x,twist=t*t*(.2+.42*release);
   float phi=(3.2+seed.x*1.4)*moment-t*9.+seed.z*11.;
   a.xy+=vec2(.13*sin(phi),.1*cos(phi*1.22))*t;
   a.z+=sin(phi*.87)*.137*t;
   a.x-=t*(.31+1.12*t+seed.x*.87)*(release+drive);
   a.z-=.94*drive+t*(.61*t*release+drive*(2.43+2.8*t));
   a.x+=.59*drive;
   a.y*=1.-.38*release*seed.y;
   a.y+=twist*sin(phi*.25)+release*t*.26;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(a,1.);
  }`,fragmentShader:noise+`
  varying vec2 p;varying vec3 s;uniform float moment,life,release,flare;
  void main(){
   float t=p.x;
   float a=fire(vec2(5.*t-moment*(1.8+s.x)-release*2.3,p.y*1.36+s.x*9.+moment*.29));
   float b=fire(vec2(12.*t-moment*3.7,p.y*6.3+s.x*37.));
   float arc=sin(15.*t+8.*s.z-4.*moment)*.14;
   float d=abs(p.y+arc+(a-.5)*.44);
   float smoke=pow(max(0.,1.-d),2.);
   float edge=exp(-16.*abs(d-.12))*smoothstep(.43,.79,b+.24*a);
   float tip=(1.-smoothstep(.58+.15*a,1.,t))*smoothstep(.0,.26,t);
   float strand=smoothstep(.29,.84,a*.73+b*.48);
   vec3 amber=vec3(1.,.36,.026),core=vec3(1.,.865,.39);
   vec3 c=amber*smoke*(.26+.93*strand)+core*edge*(.63+.64*flare);
   c+=vec3(.93,.14,.009)*.24*smoke*b;
   c+=vec3(1.,.75,.28)*smoke*release*.82;
   gl_FragColor=vec4(c,tip*life*(1.-.73*release)*(1.-.68*s.y*smoothstep(.035,.36,release))*(.21+.31*s.z+.12*flare)*(1.-.27*s.y));
  }`})
 put(parent,g,mat,3)
}
export function guardian(root,nodes,{touch,relief,impacts,contact,blasts,wall:[,,plane]}){
 const gaze=eyes(root,nodes,touch)
 const aura={value:0}
 nodes.Root.traverse(o=>{
  if(!o.isMesh||/Portrait|Lens|Garnet/.test(o.name))return
  const surface=o.material
  surface.onBeforeCompile=s=>{
   s.uniforms.aura=aura
   s.fragmentShader='uniform float aura;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float halo=pow(max(0.,1.-abs(dot(normalize(normal),normalize(vViewPosition)))),2.75);
    outgoingLight+=vec3(1.46,.508,.018)*aura*(halo+.014);
    #include <opaque_fragment>
   `)
  }
  surface.needsUpdate=true
 })
 const group=new T.Group();group.name='GoldenLion';root.add(group)
 const u={moment:{value:0},life:{value:0},flare:{value:0},release:{value:0},jaw:{value:0},drive:{value:0}}
 const light=lion(group,nodes.Lion.material.map,u,relief)
 mane(group,u)
 const shine=new T.PointLight(0xffa52e,0,4.4,1.74)
 const rim=new T.PointLight(0xffd657,0,3.8,1.32)
 root.add(shine,rim)
 const [first,second,final]=impacts.slice(-3),wall=blasts.at(-1)
 const turn=new T.Quaternion(),angles=new T.Euler()
 const aim=V(),blade=V(),mouth=V(),target=V().fromArray(contact.at(-1))
 return (f,cam,hip,on,foe)=>{
  gaze(f,cam,on)
  aura.value=on?gate(f,256,284,330,341)*(.64+.21*sin(f*.36)+.93*gate(f,317,325,331,336))*(1.-.63*gate(f,300,306,316,320)):0
  const flight=fade(f,final,final+2),age=f-wall,release=fade(age,11.5,16.75)
  const rear=fade(age,1.5,8.4),snap=fade(age,8.8,11.1)
  group.visible=on&&f>=254&&release<1
  if(!group.visible){shine.intensity=rim.intensity=0;return}
  // Keep the face readable through the chain of blasts.
  group.renderOrder=f>=final?1:0
  const charge=fade(f,255,294),jump=fade(f,307,first-2)
  const life=fade(f,254,278)*(1-release)
  const flash=gate(f,286,300,303,311)+gate(f,314,first,first+1,first+5)+gate(f,second-3,second,second+1,second+5)
  if(f<first-2){
   group.position.copy(hip)
   group.position.x-=.22+.73*charge-2.24*jump
   group.position.z-=.22+.42*charge+.27*jump
   group.position.y=1.08+.69*charge+.14*flash+.065*sin(f*.22)-.12*jump
   group.rotation.set(.035+.074*sin(f*.17)+.085*jump,1.01-.057*charge-1.90*jump,.061*sin(f*.09),'YXZ')
   group.scale.setScalar((.25+1.29*charge+.08*flash)*(1-.26*jump))
   u.jaw.value=0
  }else{
   // Carry the spirit on the spinning body. The blade leads the head.
   blade.set(0,-1,0).transformDirection(nodes.Lionheart.matrixWorld)
   const grow=fade(f,first-2,second),wind=fade(f,second,final-6)
   const leap=clamp((f-final+6)/6)**2
   const size=1.25+.38*grow+.09*wind-.16*leap+.08*flight+.42*rear+.32*release
   group.position.copy(hip).add(aim.set(1.24+.22*grow+.21*blade.x,
     .94+.12*grow+.29*blade.y,-.69-.26*grow+.38*blade.z))
   group.rotation.set(.11-.14*blade.y,-1.08+.35*blade.z,.1*blade.x,'YXZ')
   const facing=Math.atan2(cam.position.x-foe.x,cam.position.z-foe.z)+.78
   angles.set(.065-.14*flight-.14*rear+.41*snap,-1.06+(facing+1.06)*flight-.21*rear,
     -.131+.15*flight-.086*rear+.15*snap,'YXZ')
   group.quaternion.slerp(turn.setFromEuler(angles),leap)
   group.scale.set(size*(1+.2*flight),size*(1-.09*flight),size*(1-.09*leap))
   u.jaw.value=.12+.2*grow+1.18*fade(f,final-4.5,final)-1.58*fade(f,final,final+3)+.44*fade(f,wall-4,wall)+1.29*rear-2.25*snap
   // The teeth reach the blade on contact. Keep the mane trailing the
   // moving target until the head breaks against the wall.
   mouth.set(0,-.25-.076*u.jaw.value,.405).multiply(group.scale).applyQuaternion(group.quaternion)
   group.position.lerp(aim.copy(target).sub(mouth),leap)
   group.position.y+=.2*sin(PI*leap)
   group.position.x+=.28*leap
   group.position.z-=.22*leap
   if(flight){
     aim.set(-1.31+.92*release,.18+.23*release,-.06).applyQuaternion(cam.quaternion).add(foe)
     group.position.lerp(aim,flight)
     group.position.z+=(plane-group.position.z)*fade(f,wall-1.65,wall)
     if(age>0){
       // Draw back above the pinned foe, then close the muzzle over its chest.
       aim.set(-.7+.79*snap,.01-.18*snap,.18+.12*snap).applyQuaternion(cam.quaternion).add(foe)
       group.position.lerp(aim.sub(mouth),fade(age,1,7.5))
     }
   }
  }
  u.moment.value=f/30
  u.life.value=life
  u.flare.value=flash+.59*fade(f,final-5,final)+.66*gate(f,wall-3,wall,wall+.5,wall+4)+1.34*gate(age,9,11,11.6,14)
  u.release.value=release
  u.drive.value=(.16*fade(f,first-2,second)+.57*fade(f,final-6,final))*(1-.83*rear)
  light.value=u.life.value*(.49+.46*u.flare.value)
  shine.position.copy(hip).add(aim.set(.04,.32,-.56)).lerp(group.position,flight)
  shine.intensity=life*(.72+.19*flash)
  rim.position.copy(hip).add(aim.set(-.56,.51,.23)).lerp(foe,flight)
  rim.intensity=life*(.31+.28*flash)
 }
}
