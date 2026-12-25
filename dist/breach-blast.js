import * as T from './vendor/three.js'
import {tau,sin,cos,random,fade} from './geometry.js'

// Seconds after the bolt lands. The last dust has gone before the shot ends.
export const blastSpan=2.1
// Firelight for the stone and the actor, brightest on the impact frame.
export const blastLight=t=>t<0?0:fade(t,.52,0)

// One draw for the whole burst. Every puff's path is a function of its age in
// the vertex shader, so the frames of the blast upload nothing but a clock.
const smoke=0,fire=1,flash=2,spark=3
function puffs(){
  const rand=random(637),spread=n=>(rand()-.5)*n,list=[]
  // Rolling out of the hole, then along the flagstones into the room.
  for(let i=0;i<11;i++){
    const a=i/11*tau+spread(.4),r=.5+rand()*1.3
    list.push([1.2*r*cos(a),.35+r*sin(a),.1,cos(a)*1.9,.75+.9*sin(a),1.1+rand()*1.5,.03+rand()*.11,1.35+rand()*.6,.85+rand()*.5,smoke])
  }
  for(let i=0;i<9;i++){
    const u=i/8*2-1
    list.push([u*2.1,-1.2,.2,u*2.7,.12+rand()*.2,1.7+rand()*1.4,.06+rand()*.1,1.25+rand()*.5,.6+rand()*.35,smoke])
  }
  for(let i=0;i<10;i++){
    const a=i*2.4,r=.13*i
    list.push([.5*r*cos(a),.5*r*sin(a),.15,cos(a)*(1.5+r),.8+sin(a)*(1.3+r),1.2+rand()*1.7,rand()*.055,.34+rand()*.3,.55+rand()*.5,fire])
  }
  list.push([0,.1,.35,0,0,0,0,.24,3.1,flash])
  for(let i=0;i<26;i++){
    const a=i*2.4,v=2.4+rand()*4.2
    list.push([0,0,.2,v*cos(a),1.3+v*.72*sin(a),1.2+rand()*3.4,rand()*.03,.4+rand()*.55,.011+rand()*.011,spark])
  }
  return list
}

const vertexShader=`
  attribute vec3 from,push;
  attribute vec4 life; // delay, duration, size, kind
  uniform float age,pace;
  varying vec2 st;
  varying vec3 state; // progress, kind, seed
  varying float veil;
  vec3 path(float t){
    if(life.w>2.5)return from+push*t-vec3(0.,4.9*t*t,0.);
    // Air drag stops the burst quickly; warm smoke keeps climbing a little.
    float drag=life.w>.5?5.:2.7;
    vec3 p=from+push*pace*(1.-exp(-drag*t))/drag;
    p.y+=.16*t*pace;
    return p;
  }
  void main(){
    float t=age-life.x,u=t/life.y;
    st=position.xy*2.;
    state=vec3(u,life.w,fract(dot(from,vec3(3.71,5.13,1.9))+life.z*7.3));
    vec4 mv=modelViewMatrix*vec4(path(t),1.);
    if(life.w>2.5){
      vec2 streak=mv.xy-(modelViewMatrix*vec4(path(max(0.,t-.034)),1.)).xy;
      float l=length(streak);
      vec2 along=l>.0001?streak/l:vec2(0.,1.);
      mv.xy+=along*position.y*(l+life.z)+vec2(along.y,-along.x)*position.x*life.z*2.;
    }else{
      float size=life.z*(life.w>1.5?1.:.42+.98*(1.-exp(-3.6*u)));
      float a=state.z*6.283+(life.w>.5?0.:(state.z-.5)*t*pace);
      mv.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*2.*size;
      // Bring each card in front of the masonry it billows from.
      mv.xyz*=1.-min(.09,.35*size/max(.1,-mv.z));
    }
    // Never smear a card over the lens or the caption when the room is tight.
    veil=smoothstep(1.3,3.2,-mv.z);
    gl_Position=t<0.||u>=1.?vec4(3.,3.,3.,1.):projectionMatrix*mv;
  }`
const fragmentShader=`
  uniform float age;
  varying vec2 st;
  varying vec3 state;
  varying float veil;
  float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise2(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
    float u=state.x,kind=state.y,d=dot(st,st);
    if(d>1.)discard;
    // Premultiplied: fire adds light, smoke covers it, in the same pass.
    if(kind>2.5){
      gl_FragColor=vec4(vec3(7.,2.6,.52)*(1.-d)*(1.-u*u)*veil,0.);
      return;
    }
    if(kind>1.5){
      float k=(exp(-d*22.)*3.4+exp(-d*5.)*.62*(1.-d))*(1.-u)*(1.-u);
      gl_FragColor=vec4(vec3(3.1,1.62,.6)*k*veil,0.);
      return;
    }
    vec2 q=st*1.9+state.z*61.;
    float n=.64*noise2(q-vec2(0.,age*.7))+.36*noise2(q*2.7+vec2(age*.9,0.));
    float body=1.-smoothstep(.12,1.,sqrt(d)+(n-.5)*1.25);
    if(kind>.5){
      float heat=body*(1.25-1.3*u)*(.55+.9*n);
      vec3 flame=mix(vec3(.72,.062,.012),vec3(3.3,.88,.11),smoothstep(.16,.62,heat));
      flame=mix(flame,vec3(6.4,3.7,1.35),smoothstep(.68,1.12,heat));
      float a=body*(1.-smoothstep(.55,1.,u));
      gl_FragColor=vec4(flame*smoothstep(.04,.4,heat),.72)*a*veil;
      return;
    }
    float a=.52*body*smoothstep(0.,.07,u)*(1.-smoothstep(.16,.94,u))*veil;
    vec3 dust=mix(vec3(.052,.046,.06),vec3(.2,.168,.16),clamp(n*1.15+.2*st.y,0.,1.));
    dust+=vec3(.95,.27,.05)*exp(-age*6.)*n;
    gl_FragColor=vec4(dust*a,a);
  }`

export function breachBlast(layer,wall,motion){
  const list=puffs(),g=new T.InstancedBufferGeometry()
  const quad=new T.PlaneGeometry()
  g.setIndex(quad.index)
  g.setAttribute('position',quad.attributes.position)
  const pack=(name,size,at)=>g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(list.flatMap(p=>p.slice(at,at+size))),size))
  pack('from',3,0);pack('push',3,3);pack('life',4,6)
  // Without camera motion there is no flash, fire or spark: only slow dust.
  g.instanceCount=motion?list.length:list.findIndex(p=>p[9]!==smoke)
  const uniforms={age:{value:-1},pace:{value:motion?1:.4}}
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,premultipliedAlpha:true})
  const mesh=new T.Mesh(g,material)
  mesh.name='重藏破墙火光与烟尘'
  mesh.position.set(wall.edge.x+.12,1.4,wall.edge.z+.47)
  // It is drawn, empty, from the first frame of the shot. The program is then
  // ready long before the impact, which must not stall.
  mesh.frustumCulled=false
  mesh.renderOrder=2
  layer.add(mesh)
  return {
    set age(t){uniforms.age.value=t;mesh.visible=t<blastSpan},
    dispose(){mesh.removeFromParent();g.dispose();material.dispose()}
  }
}
