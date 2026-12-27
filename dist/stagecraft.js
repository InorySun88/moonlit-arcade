import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,max,min,clamp,fade,grid,random} from './geometry.js'
import {apparitions} from './apparitions.js'

// The effects of staged attacks. Every pool is built once and draws nothing while it rests.
const glow={transparent:true,depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true,side:T.DoubleSide}
const plain=`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const noise=`float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}`
// What drifts off a hit. The number picks the outline in the particle shader.
export const shapes={spark:0,petal:1,feather:2,star:3,shard:4,flake:5,drop:6,leaf:7,ember:8,gear:9}

export function stagecraft(parent){
  const root=new T.Group(),pools={},rng=random(7741),q=new T.Quaternion(),e=new T.Euler()
  const along=V(),ahead=V(),across=V(),ax=V(1,0,0),az=V(0,0,1),basis=new T.Matrix4()
  parent.add(root)
  function pool(name,count,geometry,shader,order,move){
    const material=new T.ShaderMaterial({...glow,vertexShader:plain,...shader,
      uniforms:{tint:{value:new T.Color()},age:{value:1},seed:{value:0},power:{value:1},...shader.uniforms}})
    const list=Array.from({length:count},(_,i)=>{
      const mesh=new T.Mesh(geometry,i?material.clone():material)
      mesh.name=name;mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=order
      root.add(mesh)
      return {mesh,u:mesh.material.uniforms,t:0,life:0,o:null}
    })
    pools[name]={list,next:0,move}
  }
  function play(name,p,color,o={}){
    const set=pools[name]
    if(!set)return
    const s=set.list[set.next++%set.list.length]
    s.t=-(o.delay||0);s.life=o.life||.4;s.o=o
    s.mesh.position.copy(p);s.mesh.rotation.set(0,0,0)
    s.u.tint.value.set(color);s.u.seed.value=rng()*40;s.u.power.value=o.power??1
    s.mesh.visible=true;s.u.age.value=0
    set.move(s,0,null)
  }
  // ---- The cut itself: a blade of light that hangs where the edge passed, then burns away.
  const crescent=grid(44,3,(u,v)=>{
    const a=(u-.5)*PI*1.22,r=.52+.48*v
    return [sin(a)*r,cos(a)*r-.62,.13*cos(a*1.6)*(1-v)]
  })
  pool('arc',10,crescent,{uniforms:{bite:{value:.5}},fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power,bite;${noise}
    void main(){
      float u=st.x,v=st.y,head=min(1.12,age*7.),gone=clamp((age-.16)/.84,0.,1.);
      float body=(1.-smoothstep(head-.12,head,u))*smoothstep(0.,.1,u)*(1.-smoothstep(.9,1.,u));
      float thin=mix(bite,.97,smoothstep(0.,1.,abs(u-.5)*1.7)+gone*.32);
      float veil=smoothstep(thin,1.,v);
      float torn=noise(vec2(u*15.+seed,v*5.-age*3.))*.66+noise(vec2(u*41.-seed,v*13.))*.34;
      float left=smoothstep(gone*1.12-.16,gone*1.12+.05,torn+.24*v);
      float rim=exp(-24.*abs(v-.94)),line=exp(-58.*abs(v-.955));
      float comb=.6+.4*sin(v*96.+u*7.);
      vec3 c=tint*(veil*(.62+.5*comb)+1.9*rim)+vec3(3.1*line*(1.-.7*gone)+.5*rim);
      gl_FragColor=vec4(c,body*left*power*(1.-gone*gone));}`},7,(s,k)=>{
    const {o,mesh}=s,size=(o.size||1.5)*(1+.16*k),[dx,dy]=o.dir||[1,0]
    mesh.scale.set(size*(o.wide||1),size,size)
    if(!k){
      // The light lies in the plane the edge moves through: across her front for a level cut, upright
      // for a falling one. tilt lays it over towards the lens, face turns the whole cut.
      along.set(-dx,dy,0).normalize();ahead.set(0,0,1);across.crossVectors(along,ahead)
      s.rest=(s.rest||new T.Quaternion()).setFromEuler(e.set(0,o.face||0,0)).multiply(q.setFromRotationMatrix(basis.makeBasis(along,ahead,across)))
        .multiply(q.setFromAxisAngle(ax,o.tilt??.3))
    }
    mesh.quaternion.copy(s.rest).multiply(q.setFromAxisAngle(az,(o.turn||0)*k))
    if(o.fly)mesh.position.addScaledVector(o.fly,s.step||0)
    s.u.bite.value=o.bite??.5
  })
  // ---- Contact: a hard star, a ring that outruns it and a few broken rays.
  const card=new T.PlaneGeometry(2,2)
  pool('burst',7,card,{fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power;${noise}
    void main(){
      vec2 p=st*2.-1.;float r=length(p),k=1.-age;vec2 n=p/max(r,.01);
      float ray=pow(noise(n*5.1+seed),3.)*1.9+pow(noise(n*13.-seed),5.);
      float spike=exp(-r*(7.-4.6*min(1.,ray))/(.34+age*.8))*(.24+ray);
      vec2 d=mat2(.92,-.39,.39,.92)*p;d=abs(d);
      float star=exp(-22.*d.x-3.4*d.y)+exp(-22.*d.y-4.6*d.x);
      float ring=exp(-46.*abs(r-.2-.72*sqrt(age)))*smoothstep(.2,.7,noise(n*4.+seed*2.));
      float core=exp(-r*(9.+30.*age));
      vec3 c=tint*(1.5*spike+1.2*ring+.7*core)+vec3(2.2*star*k*k+1.3*core*k*k+.25*spike);
      gl_FragColor=vec4(c,k*k*power*.82*(1.-smoothstep(.8,1.,r)));}`},9,(s,k,camera)=>{
    if(camera)s.mesh.quaternion.copy(camera.quaternion)
    s.mesh.scale.setScalar((s.o.size||1)*(.62+.5*(1-(1-k)**3)))
  })
  // ---- The floor gives way: glowing cracks that cool, under a ring of dust.
  const floor=new T.PlaneGeometry(2,2).rotateX(-PI/2)
  pool('crack',3,floor,{fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power;${noise}
    void main(){
      vec2 p=st*2.-1.;float r=length(p),a=atan(p.y,p.x);
      float bend=a+.5*noise(vec2(r*5.,seed))-.25,n=7.;
      float cell=abs(fract(bend*n/6.2832+noise(vec2(floor(bend*n/6.2832),seed))*.4)-.5);
      float reach=.45+.5*noise(vec2(floor(bend*n/6.2832)*3.1,seed+3.));
      float vein=exp(-cell*r*(30.+50.*r))*(1.-smoothstep(reach-.18,reach,r));
      float web=exp(-34.*abs(r-.36-.07*noise(vec2(a*6.,seed))))*step(.42,noise(vec2(a*7.+seed,1.)));
      float grow=1.-smoothstep(age*14.-.1,age*14.+.1,r),cool=pow(1.-age,1.7);
      float heat=exp(-3.6*r)*cool;
      vec3 c=mix(tint*.7,tint*2.+vec3(.9),cool*cool)*(1.7*vein+.7*web)+tint*heat*.8;
      gl_FragColor=vec4(c,grow*cool*power);}`},5,s=>{
    s.mesh.position.y=.026;s.mesh.scale.setScalar(s.o.size||1.6);s.mesh.rotation.y=s.u.seed.value
  })
  pool('dust',5,floor,{fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power;${noise}
    void main(){
      vec2 p=st*2.-1.;float r=length(p),a=atan(p.y,p.x),edge=.24+.62*(1.-pow(1.-age,2.6));
      float puff=noise(vec2(a*4.4+seed,r*4.-age*2.))*.6+noise(p*9.+seed)*.4;
      float ring=exp(-pow((r-edge+.12*puff)*(9.-4.*age),2.));
      gl_FragColor=vec4(mix(vec3(.42,.42,.5),tint,.35)*ring*puff,power*.85*(1.-age)*(1.-smoothstep(.86,1.,r)));}`},4,(s,k)=>{
    s.mesh.position.y=max(.03,s.o.y||0);s.mesh.scale.setScalar((s.o.size||1.5)*(.7+.4*k))
  })
  // ---- A shock ring in the air, square to the blow.
  pool('ring',5,card,{fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power;${noise}
    void main(){
      vec2 p=st*2.-1.;float r=length(p),a=atan(p.y,p.x),k=1.-age,edge=.88-.05*noise(p/max(r,.01)*2.6+seed);
      float ring=exp(-(60.-34.*k)*abs(r-edge))+.5*exp(-90.*abs(r-edge+.13));
      float haze=smoothstep(.35,.95,r)*(1.-smoothstep(.95,1.,r))*.35*noise(p/max(r,.01)*(4.+3.*r)-age*6.);
      gl_FragColor=vec4(tint*(1.8*ring+haze)+vec3(ring*k),k*k*power*(1.-smoothstep(.9,1.,r)));}`},6,(s,k,camera)=>{
    const {o,mesh}=s
    if(o.flat)mesh.rotation.set(-PI/2,0,0)
    else if(o.face===undefined){if(camera)mesh.quaternion.copy(camera.quaternion)}
    else mesh.rotation.set(o.tilt||0,o.face,0,'YXZ')
    mesh.scale.setScalar((o.size||1.4)*(1-(1-k)**3*.86))
    if(o.fly)mesh.position.addScaledVector(o.fly,s.step||0)
  })
  // ---- A thrust: a needle of light that shoots along a line and burns away from its tail.
  // line: its direction (x to her right, y up, z to the mark; left out, the weapon's own), back: metres it starts behind the point,
  // bend: metres its end curls aside, for tails and ribbons.
  const needle=new T.PlaneGeometry(2,1,1,14).translate(0,.5,0),view=V()
  pool('lance',14,needle,{uniforms:{bend:{value:0}},vertexShader:`varying vec2 st;uniform float bend;void main(){st=uv;vec3 p=position;p.x+=bend*p.y*p.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power;${noise}
    void main(){
      float x=abs(st.x*2.-1.),y=st.y,head=min(1.12,age*9.),gone=clamp((age-.12)/.88,0.,1.);
      float body=(1.-smoothstep(head-.1,head,y))*smoothstep(gone*1.2-.3,gone*1.2,y+.02)*(1.-smoothstep(.93,1.,y));
      float w=(.2+.8*smoothstep(0.,.8,y))*(1.-.65*gone)*(1.-.8*smoothstep(.8,1.,y));
      float hair=pow(noise(vec2(st.x*34.+seed,y*2.5-age*8.)),3.)*(1.-smoothstep(.5*w,w,x));
      float core=exp(-19.*x/w),halo=exp(-5.5*x/w);
      gl_FragColor=vec4(tint*(1.15*halo+1.9*hair)+vec3(2.6*core*(1.-.6*gone)+.5*hair),body*power*(1.-gone*gone));}`},7,(s,k,camera)=>{
    const {o,mesh}=s,line=o.line||az
    if(!k){s.from=(s.from||V()).copy(mesh.position).addScaledVector(line,-(o.back??1.6))}
    mesh.position.copy(s.from)
    if(camera)view.subVectors(camera.position,s.from)
    across.crossVectors(line,view).normalize();ahead.crossVectors(across,line)
    mesh.quaternion.setFromRotationMatrix(basis.makeBasis(across,line,ahead))
    mesh.scale.set(o.size||.2,o.long||3.4,1);s.u.bend.value=(o.bend||0)/(o.size||.2)
  })
  // ---- A column of light, for the end of a finisher.
  const column=grid(28,8,(u,v)=>[sin(u*tau)*(1-.18*v),v,cos(u*tau)*(1-.18*v)])
  pool('pillar',3,column,{fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power;${noise}
    void main(){
      float u=st.x,v=st.y,rise=smoothstep(v-.1,v+.02,age*6.),out0=1.-smoothstep(.45,1.,age);
      float strand=noise(vec2(u*26.+seed,v*2.2-age*7.)),fine=noise(vec2(u*74.,v*5.-age*13.));
      float body=pow(strand,2.)*1.5+pow(fine,4.)*1.7;
      float foot=exp(-5.*v)*1.3;
      float hollow=.3+.7*smoothstep(.15,.95,abs(fract(u*2.)-.5)*2.);
      gl_FragColor=vec4(tint*(body+foot)*1.05*hollow+vec3(pow(strand,6.)*2.2+.16*foot),rise*out0*power*.8*(1.-smoothstep(.5,1.,v)));}`},6,(s,k)=>{
    const w=(s.o.size||.8)*(k<.12?fade(k,0,.12):1-.42*fade(k,.4,1))
    s.mesh.position.y=s.o.y||0
    s.mesh.scale.set(w,(s.o.high||4.2),w);s.mesh.rotation.y=k*2.6
  })
  // ---- Lightning: one jagged stroke down to the point, with a fork that dies half way.
  pool('bolt',6,new T.PlaneGeometry(2,1).translate(0,.5,0),{fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power;${noise}
    float jag(float y,float s){float i=floor(y),f=fract(y);return mix(hash(vec2(i,s)),hash(vec2(i+1.,s)),f)-.5;}
    void main(){
      float y=st.y,x=st.x*2.-1.,s=seed+floor(age*4.)*3.1,foot=smoothstep(0.,.16,y);
      float line=(1.1*jag(y*6.,s)+.45*jag(y*17.,s+4.))*foot*.62,d=abs(x-line);
      float fork=line+(.62-y)*1.1*sign(jag(3.5,s))+.3*jag(y*15.,s+9.),e=abs(x-fork)+step(.62,y)*9.;
      float beat=.45+.55*step(.35,fract(age*4.));
      float core=exp(-70.*d)+.5*exp(-90.*e)*smoothstep(.1,.6,y),halo=exp(-9.*d)+.35*exp(-14.*e);
      gl_FragColor=vec4(tint*(1.2*halo+.8*core)+vec3(3.*core),beat*power*(1.-age*age)*smoothstep(0.,.07,y+.05*exp(-40.*abs(x)))*(1.-smoothstep(.8,1.,y))*(1.-smoothstep(.55,1.,abs(x))));}`},9,(s,k,camera)=>{
    if(camera)s.mesh.rotation.y=Math.atan2(camera.position.x-s.mesh.position.x,camera.position.z-s.mesh.position.z)
    s.mesh.scale.set(s.o.size||.8,s.o.high||4.6,1)
  })
  // ---- A whirlpool on the floor: arms of light that wind into the middle.
  pool('vortex',2,floor,{fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power;${noise}
    void main(){
      vec2 p=st*2.-1.;float r=length(p),a=atan(p.y,p.x),w=a+3.4*log(r+.06)+age*13.;
      float arm=pow(.5+.5*sin(3.*w),5.)+.6*pow(.5+.5*sin(5.*w+2.),9.);
      float foam=noise(vec2(w*2.2,r*9.+age*7.)),rim=exp(-30.*abs(r-.84+.05*sin(3.*w)));
      float open=smoothstep(0.,.16,age)*(1.-smoothstep(.6,1.,age)),edge=1.-smoothstep(.72,1.,r);
      gl_FragColor=vec4(tint*(arm*(.35+.9*foam)+.6*rim)+vec3(arm*foam*foam*1.1),open*power*edge*smoothstep(.02,.2,r));}`},5,(s,k)=>{
    s.mesh.position.y=max(.028,s.o.y||0);s.mesh.scale.setScalar((s.o.size||1.8)*(.75+.25*min(1,k*5)))
  })
  // ---- A rose that opens petal by petal, on the floor or towards the lens.
  pool('bloom',4,card,{fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power;
    void main(){
      vec2 p=st*2.-1.;float r=length(p),a=atan(p.y,p.x)+.4*age,edge=0.,fill=0.;
      for(int i=0;i<5;i++){
        float k=float(i),size=(.2+.17*k)*smoothstep(k*.045,.2+k*.075,age),n=3.+k;
        float lip=size*(.8+.2*abs(cos(a*n*.5+k*1.9)))+.0001;
        float seen=step(.01,size);
        edge+=seen*exp(-62.*abs(r-lip));fill+=seen*(1.-smoothstep(lip-.02,lip,r))*pow(r/lip,3.);
      }
      gl_FragColor=vec4(tint*(edge*1.1+fill*.42)+vec3(edge*edge*.38),power*(1.-smoothstep(.55,1.,age)));}`},5,(s,k,camera)=>{
    const {o,mesh}=s
    if(o.flat){mesh.rotation.set(-PI/2,0,s.u.seed.value);mesh.position.y=max(.03,o.y||0)}
    else if(camera)mesh.quaternion.copy(camera.quaternion)
    mesh.scale.setScalar(o.size||1.2)
  })
  // ---- A magic circle that draws itself. kind 0: a clock dial with two hands, 1: an alchemist's
  // star, 2: a seven-pointed prism. hands:[hour from, to, minute from, to] in turns, ticks: how many jumps.
  pool('sigil',6,card,{uniforms:{kind:{value:0},hands:{value:new T.Vector2()},wheel:{value:0}},fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power,kind,wheel;uniform vec2 hands;${noise}
    float ring(float r,float at,float w){return exp(-w*abs(r-at));}
    float band(float r,float a,float b){return smoothstep(a-.008,a+.008,r)*(1.-smoothstep(b-.008,b+.008,r));}
    float tick(float a,float r,float n,float w){return exp(-w*r*abs(fract(a*n/6.2832+.5)-.5)*6.2832/n);}
    float side(vec2 p,float a,float c){return abs(p.x*sin(a)+p.y*cos(a)-c);}
    float hand(vec2 p,float turn,float reach,float w){
      vec2 u=vec2(sin(turn*6.2832),cos(turn*6.2832));float y=dot(p,u),x=abs(p.x*u.y-p.y*u.x);
      return exp(-w*x/(.12+.88*(1.-smoothstep(-.1,reach,y))))*band(y,-.13,reach);}
    void main(){
      vec2 p=st*2.-1.;float r=length(p),a=atan(p.x,p.y),b=a+wheel,f,hot=0.;vec3 hue=tint;
      f=ring(r,.95,70.)+.7*ring(r,.885,90.);
      if(kind<.5){
        float teeth=.44+.028*smoothstep(-.3,.3,sin(b*18.));
        f+=tick(a,r,60.,130.)*band(r,.83,.885)*.8+tick(a,r,12.,46.)*band(r,.7,.885)*1.3+ring(r,teeth,80.)+.5*ring(r,.3,90.)+tick(b,r,6.,60.)*band(r,.1,.3)*.6;
        hot=hand(p,hands.x,.52,34.)+hand(p,hands.y,.86,46.)+exp(-22.*r);
      }else if(kind<1.5){
        vec2 q=vec2(sin(b),cos(b))*r;
        for(int i=0;i<3;i++){float t=float(i)*2.0944,o=t+3.1416;f+=(exp(-85.*side(q,t,-.44))+exp(-85.*side(q,o,-.44)))*step(r,.885);
          float d=length(q-.66*vec2(sin(o),cos(o)));f+=ring(d,.16,70.);hot+=exp(-20.*d)*.8;}
        f+=ring(r,.44,80.)+.8*step(.5,hash(vec2(floor(a*7.64),floor(seed))))*band(r,.905,.935)+.35*exp(-7.*r);
      }else{
        for(int i=0;i<7;i++)f+=exp(-90.*side(p,float(i)*.8976+wheel,.2))*step(r,.885);
        f+=tick(b,r,7.,60.)*band(r,.885,.95)+ring(r,.22,80.);hot=.5*exp(-9.*r);
        hue=mix(tint,.55+.65*cos(6.2832*(b/6.2832+vec3(0.,.67,.33))),.85);
      }
      float drawn=step(fract(a/6.2832+1.),min(1.,age*6.)),gone=smoothstep(.7,1.,age);
      float left=smoothstep(gone*1.2-.12,gone*1.2,noise(p*7.+seed)+.02);
      gl_FragColor=vec4(hue*(1.7*f+.16*(1.-r))+vec3(1.9*hot+.5*f*f)*(1.-.4*gone),drawn*left*power*min(1.,f+hot+.12)*(1.-smoothstep(.97,1.,r)));}`},5,(s,k,camera)=>{
    const {o,mesh,u}=s,h=o.hands||[0,0,0,0],n=o.ticks||0,x=min(1,k*1.25)*n,j=n?(Math.floor(x)+fade(x%1,.0,.35))/n:1-(1-min(1,k*1.6))**3
    u.kind.value=o.kind||0;u.wheel.value=(o.turn||0)*k;u.hands.value.set(h[0]+(h[1]-h[0])*j,h[2]+(h[3]-h[2])*j)
    if(o.flat)mesh.rotation.set(-PI/2,0,0)
    else if(o.face===undefined){if(camera)mesh.quaternion.copy(camera.quaternion)}
    else mesh.rotation.set(o.tilt||0,o.face,0,'YXZ')
    mesh.scale.setScalar((o.size||1.2)*(1-.3*(1-min(1,k*7))**3)*(1+(o.grow||0)*k))
  })
  // ---- A straight line of light: a clock hand, a ray, a needle. dir points along it, long is its length.
  // dart: 0 it grows out of its foot and stays, 1 only a splinter runs along the line. flame:1 makes it burn.
  const line=new T.PlaneGeometry(2,1).translate(0,.5,0)
  pool('beam',14,line,{uniforms:{dart:{value:0},flame:{value:0}},fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power,dart,flame;${noise}
    void main(){
      float y=st.y,x=abs(st.x*2.-1.+flame*(noise(vec2(seed,y*3.2-age*9.))-.5)*1.5*y+flame*(noise(vec2(st.x*4.+seed,y*8.-age*16.))-.5)*.4),head=min(1.,age*(dart>.5?1.9:8.)),k=1.-age;
      float body=mix(1.-smoothstep(head-.04,head,y),smoothstep(head-.45,head-.03,y)*(1.-smoothstep(head-.02,head,y)),dart);
      float w=mix(.2+.8*k,.6+.4*k,flame)*(.06+.94*smoothstep(0.,.3,y+.3*dart)*(1.-smoothstep(head-.62,head,y)))*mix(1.,.7,dart),glow=exp(-3.2*x/w)*(1.-smoothstep(.7,1.,x)),core=exp(-mix(15.,5.5,flame)*x/w);
      float grain=.72+.5*noise(vec2(st.x*7.+seed,y*6.-age*9.));
      gl_FragColor=vec4(tint*(1.1*glow*grain+.8*core)*(1.+.7*flame)+vec3(2.*core*core*(1.-.7*flame)),(glow+core)*body*power*(1.-smoothstep(.45,1.,age)));}`},7,(s,k,camera)=>{
    const {o,mesh}=s
    along.set(...o.dir||[0,1,0]).normalize()
    if(camera)across.copy(camera.position).sub(mesh.position).cross(along).normalize();else across.set(1,0,0)
    mesh.quaternion.setFromRotationMatrix(basis.makeBasis(across,along,ahead.crossVectors(across,along)))
    mesh.scale.set(o.size||.16,o.long||2,1);s.u.dart.value=o.dart||0;s.u.flame.value=o.flame||0
  })
  // ---- A ball of light or a glass vial (vial:true). It waits for hold seconds, circling with orbit:radius,
  // rate and phase in turns and climbing by rise, then flies to its goal on an arc of height high. heat:0 is a sun with a boiling face
  // instead of a white spark. The rest of its life is spent there.
  const here=V(),was=V()
  pool('orb',10,card,{uniforms:{stretch:{value:1},glass:{value:0},heat:{value:1}},fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power,stretch,glass,heat;${noise}
    void main(){
      vec2 p=st*2.-1.;p.y=(p.y+1.)*stretch-2.*stretch+1.;
      float r=length(p),in0=1.-smoothstep(.4,.44,r),rim=exp(-26.*abs(r-.42)),halo=exp(-4.6*r);
      float boil=noise(p*7.+vec2(seed,-age*26.)),fill=smoothstep(.03,-.03,p.y-.08+.05*sin(p.x*9.+age*40.));
      float ball=mix(exp(-7.*r)*1.8+(1.-heat)*(1.-smoothstep(.3,.5,r))*(.35+1.1*boil*boil),in0*(.25+fill*(.5+.9*boil))+rim,glass),spot=exp(-60.*length(p-vec2(-.15,.17)));
      float back=max(0.,-p.y),tail=exp(-abs(p.x)*(7.+3.*back))*smoothstep(0.,.4,back)*(1.-smoothstep(0.,2.*stretch-2.+.001,back))*step(1.02,stretch);
      gl_FragColor=vec4(tint*(ball+.55*halo+tail)+vec3(mix(exp(-12.*r)*2.4*heat,1.6*spot+.3*rim,glass)+.5*tail*tail),power*min(1.,ball+halo+tail)*(1.-smoothstep(.86,1.,max(abs(p.x),p.y))));}`},8,(s,k,camera)=>{
    const {o,mesh}=s,t=max(0,s.t),hold=o.hold||0,at=(t,out)=>{
      const w=((o.phase||0)+(o.rate||0)*min(t,hold))*tau,q=o.orbit||0
      out.copy(o.hub||s.home);if(o.hub)out.add(s.home)
      out.x+=cos(w)*q;out.z+=sin(w)*q;out.y+=(o.bob??.05)*sin(t*5+w)+(o.rise||0)*t
      const u=clamp((t-hold)/(o.fly||.25))
      if(o.goal&&u>0){const f=u*u*(1.6-.6*u);out.lerp(o.goal,f);out.y+=(o.high||0)*4*f*(1-f)}
      return out
    }
    if(!k){s.home=(s.home||V()).copy(mesh.position);if(o.hub)s.home.sub(o.hub)}
    at(t,here);at(max(0,t-.02),was)
    mesh.position.copy(here)
    const speed=here.distanceTo(was)/.02,long=1+min(2.2,speed*.16)*(o.trail??1),size=(o.size||.3)*(fade(t,0,.12)*.8+.2)*(1+(o.grow||0)*k)*(1-fade(k,.9,1))
    if(camera){
      along.copy(here).sub(was).transformDirection(camera.matrixWorldInverse)
      mesh.quaternion.copy(camera.quaternion)
      if(long>1.05)mesh.quaternion.multiply(q.setFromAxisAngle(az,Math.atan2(along.y,along.x)-PI/2))
      if(long>1.02)mesh.translateY(-(long-1)*size)
    }
    s.u.stretch.value=long;s.u.glass.value=o.vial?1:0;s.u.heat.value=o.heat??1;mesh.scale.set(size,size*long,1)
  })
  // ---- Speed lines around the frame. One flat card held in front of the lens.
  const veil=new T.PlaneGeometry(2,2)
  pool('rush',1,veil,{vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float age,seed,power;${noise}
    void main(){
      vec2 p=st*2.-1.;float r=length(p*vec2(1.,.82)),a=atan(p.y,p.x);
      float line=pow(noise(vec2(a*34.+seed,floor(age*14.)*3.7)),5.)*1.7;
      gl_FragColor=vec4(mix(tint,vec3(1.),.45)*line,power*.62*smoothstep(.62,1.3,r)*sin(3.1416*min(1.,age)));}`},10,()=>{})

  apparitions(pool)
  // ---- Everything small that flies: one draw for petals, feathers, embers, stars and splinters.
  const most=150,flake=new T.InstancedBufferGeometry()
  flake.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));flake.setIndex([0,1,2,0,2,3])
  const where=new T.InstancedBufferAttribute(new Float32Array(most*4),4),tint=new T.InstancedBufferAttribute(new Float32Array(most*4),4)
  const spin=new T.InstancedBufferAttribute(new Float32Array(most*4),4)
  for(const a of [where,tint,spin])a.setUsage(T.DynamicDrawUsage)
  flake.setAttribute('where',where);flake.setAttribute('tint',tint);flake.setAttribute('spin',spin)
  const drift=new T.Mesh(flake,new T.ShaderMaterial({...glow,
    // spin: the angle, how edge-on it is, the outline and the stretch along its flight.
    vertexShader:`attribute vec4 where,tint,spin;varying vec2 st;varying vec4 hue;varying float kind;
      void main(){
        st=position.xy;hue=tint;kind=spin.z;
        vec4 p=modelViewMatrix*vec4(where.xyz,1.);
        vec2 d=position.xy*vec2(max(.12,abs(cos(spin.y))),spin.w)*where.w;
        float c=cos(spin.x),s=sin(spin.x);
        p.xy+=mat2(c,s,-s,c)*d;
        gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 st;varying vec4 hue;varying float kind;
      void main(){
        vec2 p=st;float r=length(p),a=atan(p.y,p.x),f=0.,hot=0.;
        if(kind<.5){f=exp(-5.*abs(p.x)-1.6*abs(p.y));hot=f*f;}
        else if(kind<1.5){float w=.62*sqrt(max(0.,1.-p.y*p.y))*(.62+.38*p.y);f=1.-smoothstep(w-.1,w+.04,abs(p.x));hot=exp(-16.*abs(p.x))*.4;}
        else if(kind<2.5){float w=.34*(1.-p.y*p.y)*(1.1+.3*p.y);float barb=.8+.2*sin(p.y*26.+abs(p.x)*22.);f=(1.-smoothstep(w-.08,w+.02,abs(p.x)))*barb;hot=exp(-34.*abs(p.x))*.9;}
        else if(kind<3.5){float w=exp(-9.*abs(p.x)-2.6*abs(p.y))+exp(-9.*abs(p.y)-2.6*abs(p.x));f=min(1.,w*1.5);hot=w*w;}
        else if(kind<4.5){float d=abs(p.x)*1.9+abs(p.y+.2*p.x);f=1.-smoothstep(.84,.94,d);hot=f*step(0.,p.x)*.7;}
        else if(kind<5.5){float s=abs(sin(a*3.));f=exp(-9.*s*r)*(1.-smoothstep(.72,.96,r))+exp(-26.*abs(r-.46))*.5*step(.55,s);hot=f*.5;}
        else if(kind<6.5){float w=.44*sqrt(max(0.,1.-p.y*p.y))*(1.-.72*p.y);f=1.-smoothstep(w-.12,w+.02,abs(p.x));hot=exp(-20.*length(p+vec2(.1,.38)));}
        else if(kind<7.5){float w=.5*(1.-p.y*p.y);f=(1.-smoothstep(w-.07,w+.03,abs(p.x)))*(.72+.28*step(.05,abs(p.x)));hot=0.;}
        else if(kind<8.5){f=exp(-4.6*r);hot=exp(-13.*r)*1.6;}
        else{float t=.74+.12*step(0.,sin(a*9.));f=(1.-smoothstep(t,t+.06,r))*smoothstep(.34,.4,r);hot=.3*f;}
        gl_FragColor=vec4(hue.rgb*(1.1*f)+vec3(hot),hue.a*min(1.,f+hot));}`}))
  drift.frustumCulled=false;drift.renderOrder=8;drift.visible=false;root.add(drift)
  const live=[],spare=[],hue=new T.Color(),tone=new T.Color(),d=V()
  // cone: around `along` instead of every way. swirl: circle the origin while flying out.
  function scatter(p,color,o={}){
    const n=min(o.n||10,most),over=live.length+n-most
    if(over>0)spare.push(...live.splice(0,over))
    const kind=shapes[o.shape]??0
    for(let i=0;i<n;i++){
      const v=spare.pop()||{p:V(),v:V(),c:new T.Color()},speed=(o.speed||2.4)*(.35+rng()*.9)
      const a=rng()*tau,h=rng()*2-1,k=Math.sqrt(1-h*h)
      d.set(cos(a)*k,h,sin(a)*k)
      if(o.along)d.multiplyScalar(o.cone??.45).add(o.along).normalize()
      if(o.flat)d.y*=.16
      v.p.copy(p).addScaledVector(d,(o.from||.05)*(.4+rng()))
      v.v.copy(d).multiplyScalar(speed);v.v.y+=o.rise||0
      v.t=-(o.spread||0)*rng();v.life=(o.life||.7)*(.55+rng()*.6);v.size=(o.size||.055)*(.55+rng()*.8)
      v.kind=kind;v.fall=o.fall??1.2;v.drag=o.drag??2.4;v.swirl=o.swirl||0;v.x=p.x;v.z=p.z
      v.turn=rng()*tau;v.rate=(rng()-.5)*(kind?9:0);v.long=kind?1:o.long||3.4;v.edge=rng()*tau
      v.c.set(color).lerp(tone.set(o.second??0xffffff),rng()*(o.second?1:.35)).multiplyScalar(o.bright||1.5)
      live.push(v)
    }
  }
  function drawDrift(dt,camera){
    let n=0,i=0
    for(const v of live){
      v.t+=dt
      if(v.t>v.life){spare.push(v);continue}
      live[i++]=v
      if(v.t<0)continue
      const slow=Math.exp(-dt*v.drag),k=v.t/v.life
      v.v.multiplyScalar(slow);v.v.y-=v.fall*dt
      if(v.swirl){
        const c=cos(v.swirl*dt),s=sin(v.swirl*dt),x=v.p.x-v.x,z=v.p.z-v.z
        v.p.x=v.x+x*c-z*s;v.p.z=v.z+x*s+z*c
      }
      v.p.addScaledVector(v.v,dt)
      if(v.p.y<.02){v.p.y=.02;v.v.multiplyScalar(.4)}
      let angle=v.turn+v.rate*v.t
      if(!v.kind){d.copy(v.v).transformDirection(camera.matrixWorldInverse);angle=Math.atan2(d.y,d.x)-PI/2}
      const fadeOut=1-k*k
      where.setXYZW(n,v.p.x,v.p.y,v.p.z,v.size*(v.kind?min(1,v.t*14):1)*(.5+.5*fadeOut))
      tint.setXYZW(n,v.c.r,v.c.g,v.c.b,fadeOut*(v.kind===8?.7+.3*sin(v.t*31+v.edge):1))
      spin.setXYZW(n++,angle,v.kind&&v.kind!==3&&v.kind!==8?v.edge+v.t*v.rate*.8:0,v.kind,v.kind?1:v.long*fadeOut)
    }
    live.length=i
    flake.instanceCount=n;drift.visible=n>0
    if(n)for(const a of [where,tint,spin]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true}
  }
  function update(dt,camera){
    for(const name in pools)for(const s of pools[name].list){
      if(!s.mesh.visible)continue
      s.t+=dt;s.step=dt
      const k=clamp(s.t/s.life)
      if(k>=1){s.mesh.visible=false;continue}
      s.u.age.value=max(0,k)
      pools[name].move(s,k,camera)
      // A delayed effect keeps its place but stays dark until its moment.
      s.u.power.value=s.t<0?0:s.o.power??1
    }
    drawDrift(dt,camera)
  }
  function clear(){
    for(const name in pools)for(const s of pools[name].list)s.mesh.visible=false
    spare.push(...live);live.length=0;drift.visible=false
  }
  // Compile every program behind the curtain, not on the first heavy blow.
  function prime(){
    for(const name in pools){play(name,V(0,-20,0),0,{life:.05,power:0});pools[name].next=0}
    scatter(V(0,-20,0),0,{n:1,life:.05,bright:0})
  }
  return {root,play,scatter,update,clear,prime}
}
