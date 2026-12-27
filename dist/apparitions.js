import * as T from './vendor/three.js'
import {PI,tau,sin,cos,max,min,abs,clamp,fade,grid} from './geometry.js'

// The large things a blow can call up: a bank of crystal, a bell of light, a dragon of fire.
// They are pools of stagecraft.js and are played like any other effect.
const lit=`varying vec2 st;varying vec3 n,eye;void main(){st=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;gl_Position=projectionMatrix*p;}`
const noise=`float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}`
// Six-sided splinters leaning out of one root. uv: the facet and how far along it, then the height.
function cluster(){
  const p=[],uv=[],n=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler()
  for(const [i,[x,z,h,r,lean,to]] of [[0,0,1,.17,.05,.4],[.17,.05,.66,.12,.42,1.5],[-.15,.09,.74,.125,.36,-1.2],[.03,-.17,.52,.11,.5,3],[-.08,.2,.44,.1,.55,-.25],[.2,-.14,.36,.09,.72,2.2]].entries()){
    q.setFromEuler(e.set(lean,to,0,'YXZ'))
    const at=(k,y,w)=>new T.Vector3(sin(k*tau/6)*r*w,y*h,cos(k*tau/6)*r*w).applyQuaternion(q).add(a.set(x,0,z))
    for(let k=0;k<6;k++)for(const face of [[[k,0,.72],[k+1,0,.72],[k+1,.7,1]],[[k,0,.72],[k+1,.7,1],[k,.7,1]],[[k,.7,1],[k+1,.7,1],[k,1,0]]]){
      const v=face.map(([k,y,w])=>at(k,y,w))
      c.crossVectors(b.copy(v[1]).sub(v[0]),a.copy(v[2]).sub(v[0])).normalize()
      for(const [j,[m,y]] of face.entries()){p.push(...v[j]);n.push(...c);uv.push(i*6+k+(m-k||0),y)}
    }
  }
  const g=new T.BufferGeometry()
  for(const [name,list,size] of [['position',p,3],['normal',n,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(list,size))
  return g
}
export function apparitions(pool){
  // size: metres tall. It is driven out of the floor, stands, and goes out from the root up.
  pool('crystal',14,cluster(),{vertexShader:lit,blending:T.NormalBlending,side:T.FrontSide,depthWrite:true,fragmentShader:`varying vec2 st;varying vec3 n,eye;uniform vec3 tint;uniform float age,seed,power;${noise}
    void main(){
      if(power<.01)discard;
      vec3 N=normalize(n),E=normalize(eye);float f=1.-abs(dot(N,E)),edge=min(fract(st.x),1.-fract(st.x));
      float key=pow(max(0.,dot(N,normalize(vec3(-.4,.8,.5)))),2.),streak=noise(vec2(st.x*2.3+st.y*5.,seed+floor(st.x)*3.));
      float gone=smoothstep(.72,1.,age);if(noise(st*vec2(5.,9.)+seed)*.7+.3*st.y<gone*1.05)discard;
      vec3 c=tint*(.03+.3*key+.34*f*f+.3*st.y*st.y*st.y+.5*pow(streak,4.))+vec3(.75)*(pow(key,5.)*.8+smoothstep(.05,.0,edge)*(.15+.6*st.y));
      c+=(tint+.35)*(exp(-age*16.)*1.3+exp(-9.*st.y)*.32);
      gl_FragColor=vec4(c,.9);}`},5,(s,k)=>{
    const {o,mesh}=s,t=k*s.life,rise=1-(1-clamp(t/.11))**3,over=1+.22*sin(clamp(t/.2)*PI)*(1-clamp(t/.2))
    const h=(o.size||1)*max(.001,rise*over)
    mesh.scale.set((o.size||1)*(o.wide||1)*(.45+.55*rise),h,(o.size||1)*(o.wide||1)*(.45+.55*rise))
    if(!k)mesh.rotation.set(o.lean||0,(o.face||0)+(o.turn||0),0,'YXZ')
  })
  // A great bell hung over the spot. swing: how far it tolls. drop: it comes down from that high.
  // firm: it stays whole to the end of its life, for a blow that breaks it. Six, because the last
  // stroke needs one for each of four enemies while the one before is still ringing.
  const wall=[[.5,0],[.475,.035],[.425,.1],[.36,.22],[.315,.38],[.29,.56],[.272,.7],[.235,.8],[.15,.875],[.055,.9],[.055,.955],[0,.965]]
  pool('bell',6,grid(40,33,(u,v)=>{
    const k=v*11,i=min(10,Math.floor(k)),[a,b]=wall[i],[c,d]=wall[i+1],r=a+(c-a)*(k-i)
    return [sin(u*tau)*r,b+(d-b)*(k-i)-1,cos(u*tau)*r]
  },true),{vertexShader:lit,fragmentShader:`varying vec2 st;varying vec3 n,eye;uniform vec3 tint;uniform float age,seed,power,toll,firm;${noise}
    void main(){
      float f=pow(1.-abs(dot(normalize(n),normalize(eye))),2.6),v=st.y;
      float band=exp(-260.*abs(v-.1))+exp(-260.*abs(v-.2))+.8*exp(-260.*abs(v-.56))+.8*exp(-260.*abs(v-.61))+1.4*exp(-120.*v);
      float rib=smoothstep(.9,1.,cos(st.x*50.27))*step(.22,v)*step(v,.55)*.35;
      float glyph=step(.52,noise(vec2(st.x*72.,v*90.)))*step(.115,v)*step(v,.185)*.8;
      float hum=.5+.5*sin(v*46.-age*60.),flash=toll*exp(-age*9.);
      float gone=smoothstep(mix(.45,.96,firm),1.,age),left=smoothstep(gone*1.2-.2,gone*1.2,noise(vec2(st.x*14.+seed,v*9.))*.8+.2*(1.-v));
      vec3 bronze=tint*vec3(1.,.72,.42),c=bronze*(.05+.95*f+rib)+tint*(.85*band+glyph)+(bronze+.25)*flash*(.2+.7*hum*f+band);
      gl_FragColor=vec4(c,power*left*min(1.,age*14.+toll));}`,uniforms:{toll:{value:0},firm:{value:0}}},6,(s,k)=>{
    const {o,mesh}=s,t=k*s.life,size=o.size||2.4
    s.u.toll.value=o.swing?1:0;s.u.firm.value=o.firm?1:0
    if(!k)s.foot=mesh.position.y
    mesh.scale.setScalar(size)
    mesh.position.y=s.foot+size+(o.drop||0)*(1-clamp(t/(o.fall||.3)))**2
    mesh.rotation.set(0,o.face||0,(o.swing||0)*sin(t*9)*Math.exp(-2.2*t),'YXZ')
  })
  // A dragon that runs along a coil around the spot. from/to: heights, wide/tight: radii, laps: turns.
  pool('dragon',2,grid(150,14,(u,v)=>{const s=u<.72?u/.72*.88:.88+(u-.72)/.28*.12;return [s,v,0,s,v]}),{uniforms:{path:{value:new T.Vector4()},laps:{value:1.5},girth:{value:.2}},vertexShader:`varying vec2 st;varying float rim;uniform vec4 path;uniform float age,laps,girth;
    vec3 way(float p){float q=clamp(p,-.3,1.25),a=q*laps*6.2832,r=mix(path.x,path.y,q);return vec3(sin(a)*r,mix(path.z,path.w,q)+.07*sin(q*21.),cos(a)*r);}
    void main(){
      st=uv;float s=uv.x,a=uv.y*6.2832,p=mix(-.62,1.,1.-pow(1.-min(1.,age*1.75),1.7))-.6*(1.-s)+.2*age;
      vec3 c=way(p),f=normalize(way(p+.01)-c),side=normalize(cross(f,vec3(0.,1.,0.))),up=cross(side,f);
      // h runs from the nape to the nose. The brow, the muzzle and a jaw that hangs open.
      float h=clamp((s-.88)/.12,0.,1.),face=step(.0001,h),body=smoothstep(0.,.5,s)*(1.-.34*smoothstep(.62,.88,s));
      float r=girth*(h>0.?mix(.66,1.12,smoothstep(0.,.36,h))*(1.-.5*smoothstep(.45,.7,h))*(1.-.6*smoothstep(.86,1.,h)):body),b=abs(a>3.1416?a-6.2832:a);
      float fin=pow(max(0.,cos(a)),12.)*(.35+1.5*fract(s*30.))*(.55+.45*sin(s*61.-age*16.))*(1.-smoothstep(.3,.45,h))*smoothstep(.1,.3,s);
      float horn=exp(-pow((h-.3)*11.,2.))*exp(-pow((b-.75)*3.4,2.))*face,beard=exp(-pow((h-.2)*9.,2.))*exp(-pow((b-1.9)*4.,2.))*face;
      vec3 q=c+(side*sin(a)+up*cos(a)*mix(1.,.8,h))*r*(1.+fin)-f*girth*(3.1*horn+1.7*beard+.6*fin)+up*girth*(1.3*horn-.3*beard)+side*sign(sin(a))*girth*(.5*horn+.8*beard);
      q+=(up*smoothstep(-.1,.3,cos(a))*.28-up*step(cos(a),0.)*1.15)*smoothstep(.45,1.,h)*girth;
      vec4 e=modelViewMatrix*vec4(q,1.);vec3 N=normalize(normalMatrix*(side*sin(a)+up*cos(a)));rim=1.-abs(dot(N,normalize(-e.xyz)));
      gl_Position=projectionMatrix*e;}`,fragmentShader:`varying vec2 st;varying float rim;uniform vec3 tint;uniform float age,seed,power;${noise}
    void main(){
      float s=st.x,a=st.y*6.2832,flow=noise(vec2(s*46.-age*26.,st.y*7.+seed)),fine=noise(vec2(s*120.-age*50.,st.y*19.));
      float scale=abs(fract(s*52.+.5*step(.5,fract(st.y*9.)))-.5)*2.*abs(fract(st.y*18.)-.5)*2.;
      float gone=smoothstep(.62,1.,age),left=smoothstep(gone*1.3-.25,gone*1.3,flow*.7+.3*s)*smoothstep(0.,.16,s);
      float spine=pow(max(0.,cos(a)),6.),h=(s-.88)/.12,b=abs(a>3.1416?a-6.2832:a),eye=exp(-pow((h-.5)*16.,2.)-pow((b-.95)*6.,2.)),maw=smoothstep(.5,.8,h)*exp(-pow((b-1.6)*3.,2.));
      vec3 hot=tint*vec3(1.,.55,.4),c=hot*(.1+.75*rim*rim+.5*scale*flow)+tint*(pow(flow,4.)*1.5+1.1*spine*fine+.25*smoothstep(0.,.3,h)+1.8*maw)+vec3(4.)*eye;
      gl_FragColor=vec4(c,power*left*(.34+.4*rim+.5*flow*flow));}`},7,(s,k)=>{
    const {o,mesh}=s
    if(k)return
    s.u.path.value.set(o.wide??1.3,o.tight??.8,o.from??.1,o.to??3);s.u.laps.value=o.laps??1.6;s.u.girth.value=o.girth??.2
    mesh.rotation.y=(o.face||0)+(o.turn||0)
  })
}
