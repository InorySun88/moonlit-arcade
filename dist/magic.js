import {armory,flightTrail} from './armory.js'
import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,max,min,clamp,fade,lerp,grid,ellipsoid,tube,join,random} from './geometry.js'

const luminous={transparent:true,depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true,side:T.DoubleSide}
const up=V(0,1,0)

export function regalia(grip,offhand,scene){
  const root=new T.Group()
  grip.add(root)
  root.position.set(1.67,-6.52,1.47)
  const gold=new T.MeshStandardMaterial({color:0xffcd7d,metalness:.66,roughness:.23,emissive:0x341b09})
  const wrap=new T.MeshStandardMaterial({color:0x39162b,metalness:.21})
  const garnet=new T.MeshStandardMaterial({color:0xc00932,emissive:0x660117,roughness:.174,metalness:.41})
  const steel=new T.MeshStandardMaterial({color:0x94b7ce,metalness:.48,roughness:.26,side:T.DoubleSide,emissive:0x142637})
  const fire=new T.MeshBasicMaterial({color:0xd5ffff,side:T.DoubleSide})
  const tint=new T.MeshBasicMaterial({color:0xff8b4e,side:T.DoubleSide})
  const gears=armory(grip,offhand,scene,{gold,wrap,steel,fire})
  const halo=new T.MeshBasicMaterial({...luminous,color:0x91daff,opacity:.26})
  const katana=grip.getObjectByName('CrimsonKatana')
  const scabbard=katana?crimsonBlade(root,katana,gold,wrap):gildedBlade(root,gold,wrap,garnet,steel,fire,tint,halo)
  const start=V(),end=V(),joint=V(),held=root.position.clone()
  let family='katana',worn=0
  function equip(next,color){
    family=next;root.visible=next==='katana'
    gears.select(next,color)
  }
  root.visible=false
  return {root,start,end,second:gears.second,joint,equip,get family(){return family},
  hide(){gears.select('katana',worn);root.visible=false},
  apply(color){
    worn=color
    tint.color.set(color).multiplyScalar(1.49)
    halo.color.set(color)
    steel.emissive.set(0xb4d7ff).multiplyScalar(.219)
    equip('katana',color)
  },pose(t,drive,fall,sheath,pivot,g,mark,trick,offTrick,flow){
    if(family!=='katana'){gears.pose(t,g,mark,start,end,trick,offTrick,flow);return}
    const cut=katana&&trick?.cover!==undefined
    if(katana){
      const cover=cut?trick.cover:fade(pivot,.77,1)*(1-(sheath||0))
      const drawn=1-cover
      scabbard.visible=cover>.035
      if(scabbard.visible){
        const width=1-.97*fade(drawn,.56,1)
        scabbard.position.set(0,14.4*drawn**2.65,89*drawn)
        scabbard.scale.set(width,width,cover)
      }
      end.set(0,14.639,96.108)
      joint.set(0,14.4*drawn**2.65,9+80*drawn)
    }else{
      scabbard.visible=pivot>.77
      if(scabbard.visible){
        scabbard.position.z=9.03+42.8*sheath
        scabbard.scale.setScalar(fade(pivot,.77,1))
      }
      halo.opacity=.006+.009*sin(t*3.4)**2+drive*.12
      end.set(0,-3.71,99)
      joint.set(0,0,9.03+42.8*sheath)
    }
    if(cut)root.rotation.set(0,0,0)
    else root.rotation.set((-.024-.032*sin(t*2)+.28*fall)*(1-pivot),-.004*(1-pivot),lerp(.016+.34*drive,1.554,pivot))
    gears.loosen(root,held,cut?null:trick)
    root.updateWorldMatrix(true,false)
    start.set(0,0,9).applyMatrix4(root.matrixWorld)
    end.applyMatrix4(root.matrixWorld)
    joint.applyMatrix4(root.matrixWorld)
  }}
}

// The blade and its grip are a single rigid mesh. The glove socket uses
// centimetres, with the cutting edge a quarter turn from the mesh's local X.
function crimsonBlade(root,blade,gold,wrap){
  blade.visible=blade.castShadow=blade.receiveShadow=true
  blade.layers.enable(2)
  blade.rotation.z=PI/2;blade.scale.setScalar(117)
  const scabbard=new T.Group()
  root.add(blade,scabbard)
  function band(z,length,r=1){
    return grid(20,length>12?44:3,(u,v)=>{
      const d=z+length*v,a=(d-8.8)/89,k=r*(1-.18*a)
      return [1.7*k*cos(u*tau),14.4*a**2.65+3.3*k*sin(u*tau),d]
    },true)
  }
  function add(g,m){
    const mesh=new T.Mesh(g,m)
    mesh.layers.enable(2);scabbard.add(mesh)
  }
  add(band(8.9,89.7),new T.MeshStandardMaterial({color:0x331124,metalness:.16,roughness:.35,side:T.DoubleSide}))
  add(join([[8.9,2.3],[12.2,.6],[16.1,.7],[27,.8],[93.2,.6],[95.5,3.3]].map(([z,n])=>band(z,n,1.066))),gold)
  add(join(Array.from({length:6},(_,i)=>band(17.8+1.4*i,1.1,1.08))),wrap)
  return scabbard
}
function gildedBlade(root,gold,wrap,garnet,steel,fire,tint,halo){
  const parts=new Map()
  function part(m,g){
    if(!parts.has(m))parts.set(m,[])
    parts.get(m).push(g)
  }
  function hub(m,r,h,z,r2=r){
    part(m,new T.CylinderGeometry(r,r2,h,16).rotateX(PI/2).translate(0,0,z))
  }
  hub(wrap,1.43,22,-3)
  for(let i=0;i<11;i++)for(const s of [-1,1]){
    part(gold,new T.TorusGeometry(1.43,.079,6,22).rotateX(s*.58).translate(0,0,-12+i*1.84))
    part(wrap,new T.TorusGeometry(1.46,.234,7,28).rotateX(s*.58).translate(0,0,-11.46+i*1.84))
  }
  hub(gold,1.78,1.29,-14)
  part(gold,new T.OctahedronGeometry(2.16).scale(1,1,1.73).translate(0,0,-16.5))
  hub(gold,4.32,1.03,6.93,3.77);hub(wrap,3.94,.79,7.8)
  hub(gold,1.86,3.73,9.22,2.34)
  for(const s of [-1,1]){
    part(gold,tube([[0,s*1.7,7],[0,s*4.9,7.38],[0,s*7.72,5.97],[0,s*8.14,4.38],[0,s*5.7,3.43]],.51,8))
    part(gold,tube([[0,s*3.26,7.53],[0,s*5.97,7.69],[0,s*5.69,9.48],[0,s*2.26,13.46]],.44,9))
    part(gold,ellipsoid(0,5.51*s,6.02,1.52,1.65,1.35))
    part(garnet,new T.IcosahedronGeometry(1.38,1).scale(.928,1,.96).translate(0,s*5.51,5.55))
    for(const k of [-1,1])part(gold,tube([[0,s*4.7,7.24],[k*1.04,s*6.8,6.8],[0,s*8.03,4.57],[0,s*6.42,4.16]],.203,7))
  }
  // Fine concentric inlay and a garnet crescent on the guard for the macro insert.
  for(const z of [6.29,7.25])for(const r of [2.28,3.72,4.24])
    part(gold,new T.TorusGeometry(r,.134,7,44).translate(0,0,z))
  for(let i=0;i<14;i++){
    const a=i*tau/14
    part(wrap,new T.OctahedronGeometry(.45).scale(.7,1.24,.8).rotateZ(a).translate(-3.16*sin(a),3.16*cos(a),6.33))
    part(gold,ellipsoid(-4.16*sin(a),4.16*cos(a),6.68,.33,.33,.33))
  }
  const arc=(v,k=0)=>{
    const w=1.89-.47*v-.085*sin(v*PI)-1.33*v**17
    return [-(3.71*v*v)+k*w,10.31+v*88.57]
  }
  for(const s of [-1,1]){
    part(steel,grid(6,50,(u,v)=>{
      const [y,z]=arc(v,2*u-1)
      return [s*(.048+.51*sin(u*PI))*(1-v**8),y,z]
    }))
  }
  for(const k of [-1,1]){
    part(k<0?fire:tint,grid(2,47,(u,v)=>[0,...arc(v,k*(.89+.21*u))]))
    part(halo,grid(6,48,(u,v)=>[0,...arc(v,k*(1+u*2.43))]))
  }
  for(let i=0;i<6;i++)for(const s of sides){
    part(tint,new T.OctahedronGeometry(.396).scale(.52,1,2.81).translate(.59*s,-.29,16+2.76*i))
  }
  for(const [m,list] of parts){
    const mesh=new T.Mesh(join(list),m)
    mesh.layers.enable(2);root.add(mesh)
  }
  parts.clear() // Only the joined meshes belong to the live rig.
  const scabbard=new T.Group()
  root.add(scabbard)
  // The mouth follows the off hand while the blade slides into the lacquered case.
  function band(z,length,r,m){
    const mesh=new T.Mesh(grid(24,12,(u,v)=>{
      const a=u*tau,d=z+length*v
      return [r*1.51*cos(a),r*3.12*sin(a)-.00029*d*d,d]
    },true),m)
    mesh.layers.enable(2);scabbard.add(mesh)
  }
  band(0,92,1,new T.MeshStandardMaterial({color:0x2b0a1f,roughness:.23,metalness:.42,side:T.DoubleSide}))
  for(const [z,n] of [[0,2.12],[3,.39],[4.24,.27],[9.8,.52],[10.82,.48],[81,.74],[89,4]])band(z,n,1.13,gold)
  for(let i=0;i<7;i++)band(14+i*1.22,.61,1.046,wrap)
  for(const x of [-1,1])for(const z of [6.95,25.41,32.49]){
    const jewel=new T.Mesh(new T.OctahedronGeometry(1.354).scale(.46,1,1.58),z<10?garnet:gold)
    jewel.position.set(x*1.56,-.00029*z*z,z)
    jewel.layers.enable(2);scabbard.add(jewel)
  }
  for(const s of sides){
    const filigree=new T.Mesh(join([1,-1].map(k=>tube([[1.45*s,k*.87,1.6],[s*1.62,k*1.6,4.7],[s*1.81,0,7.2],[s*1.55,k*1.94,9.8]],.134,7))),gold)
    scabbard.add(filigree)
  }
  return scabbard
}
const sides=[-1,1]
function haloMaterial(strength){
  return new T.ShaderMaterial({...luminous,uniforms:{tint:{value:new T.Color()},amount:{value:strength}},
    vertexShader:`varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform vec3 tint;uniform float amount;
      void main(){float d=dot(p,p);gl_FragColor=vec4(tint,(exp(-d*24.)+exp(-d*126.)*2.)*amount);}`})
}
export function contact(){
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;void main(){p=(uv-.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){gl_FragColor=vec4(.003,.002,.008,.71*exp(-dot(p,p)*21.));}`}))
  mesh.rotation.x=-PI/2;mesh.renderOrder=1
  return mesh
}
// Instanced particles only draw the live prefix. Reuse the range records even if multiple
// simulation ticks run before a render; Three clears the list after writing the buffer.
function particleUploads(mesh){
  const matrix={start:0,count:0},color={start:0,count:0}
  return ()=>{
    if(!mesh.count)return
    const m=mesh.instanceMatrix,c=mesh.instanceColor
    matrix.count=m.itemSize*mesh.count;color.count=c.itemSize*mesh.count
    m.updateRanges[0]=matrix;c.updateRanges[0]=color
    m.needsUpdate=c.needsUpdate=true
  }
}
export function magic(scene,blade){
  const count=82,rng=random(9514),spark=new T.OctahedronGeometry(1)
  const stars=new T.InstancedMesh(spark,new T.MeshBasicMaterial(luminous),count),tmp=new T.Object3D()
  stars.frustumCulled=false;stars.renderOrder=8
  // Active sparks keep emission order. Recycle only discarded slots within this effect instance.
  const particles=[],spare=[],hot=new T.Color(1,.963,.82)
  const glint=new T.Mesh(new T.PlaneGeometry(1,1),haloMaterial(.6))
  glint.renderOrder=9
  const rune=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    ...luminous,uniforms:{color:{value:new T.Color()},age:{value:0}},
    vertexShader:`varying vec2 st;void main(){st=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;uniform float age;uniform vec3 color;
    void main(){
      float a=atan(st.y,st.x),r=length(st),sn=cos(12.*a+age*2.);
      float cuts=step(.04,abs(sin(8.*a-age*1.3)));
      float sigil=exp(-350.*abs(r-.82))*.64+exp(-186.*abs(r-.878))*1.22;
      sigil+=exp(-310.*abs(r-.51-.116*sn))+.82*exp(-280.*abs(r-.51+.116*sn));
      sigil+=smoothstep(.973,.999,sn)*exp(-14.*abs(r-.742))*2.21;
      sigil+=step(.91,cos(72.*a-age))*step(.77,r)*step(r,.833);
      gl_FragColor=vec4(color,(sigil*cuts+.34*exp(-18.*abs(.628-r)))*sin(age*3.14159));}`}))
  rune.renderOrder=6
  // One gently turning sigil per actor. A fresh application or proc sends a wave over it.
  const sigils=[]
  function aura(i,where,t,color,pulse,front=false){
    if(!i)for(const m of sigils)m.visible=false
    if(!sigils[i]){
      const sigil=new T.Mesh(rune.geometry,rune.material.clone())
      sigil.renderOrder=5
      effects.add(sigil);sigils.push(sigil)
    }
    const m=sigils[i]
    m.visible=!!color
    if(!color)return
    m.position.copy(where)
    if(front){
      m.position.z-=.948
      m.position.y=.784
      m.rotation.set(-.354,0,t*.52)
    }else{
      m.position.y=.028+.036*pulse
      m.rotation.set(-PI/2,0,t*.38)
    }
    m.scale.setScalar((front?1.408:1.912)+.226*pulse+.021*sin(t*3.7))
    const u=m.material.uniforms
    u.age.value=.45+.034*sin(t*3.46)
    u.color.value.set(color).multiplyScalar(front?.24+.637*pulse:.915+1.726*pulse)
  }
  const rows=36
  const ribbon=new T.Mesh(grid(1,rows,()=>[0,0,0]),new T.ShaderMaterial({
    ...luminous,uniforms:{color:{value:new T.Color()},opacity:{value:1}},
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;uniform vec3 color;uniform float opacity;void main(){
      float s=st.x,t=st.y, rim=s-.852-.018*sin(t*5.4);
      float core=exp(-97.*abs(rim));
      float wake=exp(-142.*abs(s-.94+.031*sin(t*4.)))+.68*exp(-93.*abs(s-.63-.084*t));
      float comb=pow(.5+.5*sin(145.*s+6.*t),7.);
      float veil=smoothstep(.1,.883,s)*(1.-smoothstep(.82,.9,s));
      float stripe=exp(-11.*abs(rim))+.8*wake+veil*(.46+.26*comb);
      vec3 c=color*(1.86*stripe+veil*.52)+vec3(3.4*core+.42*wake);
      gl_FragColor=vec4(c,opacity*(1.-t*t)*smoothstep(0.,.145,1.-t));}`
  }))
  const path=[],inner=new T.CatmullRomCurve3(),outer=new T.CatmullRomCurve3(),a=V(),b=V()
  ribbon.frustumCulled=false;ribbon.renderOrder=6
  const leftRibbon=new T.Mesh(ribbon.geometry.clone(),ribbon.material.clone()),leftPath=[]
  leftRibbon.frustumCulled=false;leftRibbon.renderOrder=6
  const sparks=new T.PointLight(0xffddaa,0,3.5,1.71)
  const comet=new T.Group()
  const orb=new T.Group()
  const fire=new T.MeshBasicMaterial({...luminous,color:new T.Color(2,1.73,1.34)})
  orb.add(new T.Mesh(new T.SphereGeometry(.077,16,10),fire))
  const orbit=new T.TorusGeometry(.216,.006,5,48)
  for(const side of sides){
    const ring=new T.Mesh(orbit,fire)
    ring.rotation.y=side*.69
    orb.add(ring)
  }
  for(let i=0;i<8;i++){
    const m=new T.Mesh(new T.PlaneGeometry(1,1),haloMaterial(1.16-i*.122))
    m.renderOrder=7;comet.add(m)
  }
  const effects=new T.Group()
  const stream=flightTrail(effects)
  const blood=new T.Mesh(new T.SphereGeometry(1,72,48),new T.ShaderMaterial({
    ...luminous,side:T.FrontSide,uniforms:{pulse:{value:0},power:{value:0},time:{value:0},crack:{value:0}},
    vertexShader:`varying vec3 unit;varying float rim;
      void main(){
        unit=position;
        vec4 v=modelViewMatrix*vec4(position,1.);
        rim=1.-clamp(dot(normalize(normalMatrix*normal),normalize(-v.xyz)),0.,1.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec3 unit;varying float rim;uniform float pulse,power,time,crack;
      void main(){
        float a=atan(unit.x,unit.z)+time*.31,h=unit.y;
        float band=abs(h+.24+.094*sin(a*3.));
        float gem=abs(fract(a*2.54648)-.5);
        float braid=exp(-156.*abs(band-.043))+.71*exp(-224.*abs(band-.062));
        float jewels=exp(-34.*abs(gem+band*3.8-.314));
        float halo=pow(rim,2.6);
        float shards=abs(fract(a*1.90986+h*1.8)-.5)+abs(fract(h*4.)-.5);
        float lattice=exp(-58.*abs(shards-.5));
        vec3 violet=vec3(.68,.15,1.5),silver=vec3(1.06,.81,1.82);
        vec3 c=violet*(.043+.326*pulse+1.81*halo+.56*exp(-17.*band))+
          silver*(braid*.63+jewels*1.21+pow(rim,5.)+lattice*(.066+.736*pulse+.39*crack));
        gl_FragColor=vec4(c,power);
      }`
  }))
  blood.renderOrder=5;blood.visible=false;effects.add(blood)
  // Rising cinders and falling flakes share a single draw call for the whole encounter.
  const embers=new T.InstancedMesh(spark,new T.MeshBasicMaterial(luminous),3*24)
  embers.count=0;embers.frustumCulled=false;embers.renderOrder=6
  effects.add(embers)
  const markEmbers=particleUploads(embers),markStars=particleUploads(stars)
  const emberColor=new T.Color()
  function drift(a,t){
    const weak=a.condition==='dying',n=weak?13:24
    const scale=a.root.scale.y,weight=1-a.kneel
    for(let i=0;i<n;i++){
      const p=(i*.704+t*((weak?.44:.96)+.092*(i%4)))%1
      const angle=2.4*i+.62*sin(t*2+i)+p*(weak?-.57:1.46)
      const radius=(.22+.37*(i%5)/4+.09*sin(3*p+i))*scale
      const w=scale*sin(PI*p)*weight
      tmp.position.copy(a.root.position)
      tmp.position.x+=sin(angle)*radius
      tmp.position.y+=scale*(.104+1.64*(weak?1-p:p))
      tmp.position.z+=cos(angle)*radius
      tmp.rotation.set(weak?2*t+i:.19*cos(angle),t+i,weak?3*p:.27*sin(angle))
      tmp.scale.set(w*(weak?.011:.009),w*(weak?.022:.057+.023*(i%3)),w*.009)
      tmp.updateMatrix()
      if(weak)emberColor.setRGB(.46,.59,.71)
      else emberColor.setRGB(2.4,.069+.104*(i%4),.025)
      embers.setColorAt(embers.count,emberColor)
      embers.setMatrixAt(embers.count++,tmp.matrix)
    }
  }
  const barriers=[blood]
  function barrier(actors,t,hidden){
    let count=0
    embers.count=0
    for(const a of actors){
      if(a.root.visible&&a.condition&&!a.sealed&&a.kneel<.98)drift(a,t)
      if(!a.root.visible||a===hidden||!a.sealed&&t-a.releaseAt>=.43)continue
      if(!barriers[count]){
        const shell=blood.clone()
        shell.material=blood.material.clone()
        effects.add(shell);barriers.push(shell)
      }
      showBarrier(barriers[count++],a,t)
    }
    for(let i=count;i<barriers.length;i++)barriers[i].visible=false
    markEmbers()
  }
  function showBarrier(blood,actor,t){
    blood.visible=true
    const {sealed,sealAt,blockAt,releaseAt,root,height}=actor
    const low=actor.kneel||0,h=height*root.scale.x*.576
    const u=blood.material.uniforms
    const burst=sealed?Math.max(0,1-(t-blockAt)*2.8):0
    const open=sealed?min(1,(t-sealAt)*3.1):1
    const release=sealed?0:min(1,(t-releaseAt)*2.33)
    const r=h*(1-(1-open)**3+.043*burst+.51*release)
    blood.position.copy(root.position);blood.position.y+=h*(.856-.32*low)
    // A quadruped's head projects beyond the front feet. Centre the ward at the shoulders.
    if(actor.id==='lord_0'){
      blood.position.x+=sin(root.rotation.y)*h*.59
      blood.position.z+=cos(root.rotation.y)*h*.59
      blood.scale.set(r,r*(1.018-.36*low),r)
    }else blood.scale.set(r,r*(1.018-.36*low),r*(.683+.131*low))
    u.pulse.value=burst*burst+release*.48
    u.crack.value=1-(actor.integrity??1)
    u.power.value=(1-.794*low)*(1-release)*(.67+.094*sin(3*t)+.32*burst)
    u.time.value=t
  }
  // Petals, pieces of mirror and a curved light trace are all driven by real impact events.
  const petal=grid(7,9,(u,v)=>[(u-.5)*sin(v*PI)**.59,.19*sin(v*PI)+.14*Math.abs(u-.5),v-.5])
  const petals=new T.InstancedMesh(petal,new T.MeshStandardMaterial({color:0xff365e,emissive:0x880621,side:T.DoubleSide,roughness:.36}),32)
  const glass=new T.InstancedMesh(new T.OctahedronGeometry(.66).scale(.42,1,.184),new T.MeshStandardMaterial({color:0xe5caff,emissive:0x522196,metalness:.41,roughness:.19}),32)
  // The tip crosses the hit point at contact. A pair of fine lines follows the cutting edge.
  const surf=grid(56,1,(u,v)=>[(u-.5)*2.28,(v-.5)*.52*sin(u*PI)**.63,.29*sin(u*PI)])
  const streaks=Array.from({length:5},()=>{
    const mat=new T.ShaderMaterial({...luminous,uniforms:{tint:{value:new T.Color()},age:{value:1},bend:{value:0}},
      vertexShader:`varying vec2 st;uniform float bend,age;
        void main(){
          st=uv;
          vec3 p=position;
          p.y+=bend*(sin(uv.x*3.14159)-1.)*(1.+.72*age);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`uniform vec3 tint;uniform float age;varying vec2 st;
        void main(){
          float x=st.x,y=st.y-.5,d=abs(y);
          float head=.63+2.5*age;
          float sweep=(1.-smoothstep(head-.18,head,x))*smoothstep(age*.85-.39,age*.92+.05,x);
          float a=sweep*(1.-age)*smoothstep(0.,.21,min(x,1.-x));
          float edge=exp(-35.*d),flare=exp(-16.*abs(x-head+.1)-7.*d);
          float echo=exp(-64.*abs(y+.18+.14*x))+.62*exp(-81.*abs(y-.36+.18*x));
          float brush=smoothstep(-.4,0.,y)*(1.-smoothstep(.0,.083,y));
          float cuts=.48+.52*pow(.5+.5*cos(y*162.+x*10.),4.);
          vec3 c=tint*(2.1*exp(-7.*d)+1.31*echo+.62*brush*cuts)+vec3(3.7*edge+1.52*flare);
          gl_FragColor=vec4(c,a);
        }`})
    const mesh=new T.Mesh(surf,mat);mesh.visible=false;mesh.renderOrder=7
    effects.add(mesh);return mesh
  })
  let fall=1,origin=V(),pattern=null,swipe=0
  const scatter=Array.from({length:32},()=>[rng()*tau,rng()*1.7+.71,.047+.13*rng(),rng()*4.8+.3])
  petals.frustumCulled=glass.frustumCulled=false;petals.visible=glass.visible=false
  effects.add(petals,glass)
  function flourish(p,id,color,side=1,draw=true,direction,scale=1){
    const shade=/mirror|china|seal|horologe|gorgon/.test(id)?glass:/lotus|lord|secret|rose|spore|dancer|butterfly|shrine/.test(id)?petals:null
    if(shade){
      pattern=shade;origin.copy(p);fall=0
    }
    if(!draw)return
    const angle=direction??side*(swipe%2?-.747:.547)
    const counter=/isshin/.test(id),bolt=/thunder|volt/.test(id)
    const echo=shade===glass||counter||bolt||/^(katana_combo|wolf|cat|mantis|harpy)$/.test(id)
    for(let i=0;i<=(echo?1:0);i++){
      const line=streaks[swipe++%streaks.length],u=line.material.uniforms
      line.userData.straight=0
      line.userData.scale=scale*(i?.84:1)
      u.tint.value.set(i?bolt?0x8ddfff:counter?0xffcb75:0xb9c6ff:color)
      u.age.value=i?.082:0
      u.bend.value=bolt?.025:shade===glass&&i?-.49:i?.26:.41
      line.position.copy(p);line.position.z+=.083
      line.position.y+=bolt&&i?.13:0
      line.rotation.set(.11,side*.365,i?(counter||shade===glass?-angle:angle+.14):angle,'ZXY')
      line.visible=true
    }
  }
  // Reuse the slash strips edge-on, aligned to the thrust instead of the screen.
  function thrust(color){
    a.subVectors(blade.end,blade.start).normalize()
    for(const offset of [0,-.112,.096]){
      const line=streaks[swipe++%streaks.length]
      line.visible=true
      line.userData.straight=offset?.47:1
      line.material.uniforms.bend.value=0
      line.material.uniforms.tint.value.set(offset?color:0xffdf9a)
      line.material.uniforms.age.value=0
      line.position.copy(blade.start).addScaledVector(a,offset?-.314:.26)
      line.position.y+=offset
      line.rotation.set(0,-Math.atan2(a.z,a.x),Math.asin(a.y),'YXZ')
    }
  }
  effects.add(stars,glint,rune,ribbon,leftRibbon,sparks,comet,orb)
  effects.visible=false;scene.add(effects)
  const shockwave=new T.Mesh(rune.geometry,new T.ShaderMaterial({
    ...luminous,uniforms:{color:{value:new T.Color()},age:{value:0}},
    vertexShader:rune.material.vertexShader,
    fragmentShader:`varying vec2 st;uniform float age;uniform vec3 color;
      void main(){
        float r=length(st),a=atan(st.y,st.x);
        float pulse=1.-age,edge=.89-.048*cos(7.*a)*pulse;
        float ring=exp(-122.*abs(edge-r))+.24*exp(-17.*abs(edge-r));
        float ray=a*17.+.87*sin(a*23.)+.42*sin(29.*r+a*8.);
        float crack=1.-smoothstep(.0,.096,abs(sin(ray)));
        float limit=.46+.25*sin(14.*a)+.19*cos(23.*a);
        float flare=crack*(1.-smoothstep(.09,.84,r))+exp(-4.*r);
        float fan=pow(max(0.,cos(31.*a+.36*sin(11.*a))),9.)*smoothstep(.0,.21,limit-r);
        float wisps=exp(-197.*abs(r-.758-.064*age))*smoothstep(-.51,.04,cos(5.*a+4.*age));
        gl_FragColor=vec4(color*(ring+.78*wisps+1.64*flare+.57*fan)+vec3(.7*crack*fan),pulse*pulse);
      }`}))

  shockwave.rotation.x=-PI/2
  shockwave.renderOrder=6;shockwave.visible=false;effects.add(shockwave)
  let shockAge=1,shockWidth=0
  function shock(p,color,large){
    shockAge=0;shockWidth=large?6.87:4.93
    shockwave.position.copy(p);shockwave.position.y=.041
    shockwave.material.uniforms.color.value.set(color).multiplyScalar(2.36)
  }
  let flash=1,lifetime=1,ground=false,impact=false,click=false
  function bang(p,color,large=false,seal=false){
    const shade=new T.Color(color)
    flash=0;impact=large;click=seal==='click'
    sparks.position.copy(p);sparks.position.z+=.16
    sparks.color.copy(shade)
    glint.position.copy(p);glint.material.uniforms.tint.value.copy(shade)
    if(seal&&!click){
      lifetime=0;ground=seal==='floor'
      rune.position.copy(p)
      if(ground)rune.position.y=.023
      rune.material.uniforms.color.value.copy(shade).multiplyScalar(2.18)
    }
    const n=click?9:large?57:29
    // Retire the oldest sparks before adding this burst so active + spare never exceeds count.
    const overflow=particles.length+n-count
    if(overflow>0)spare.push(...particles.splice(0,overflow))
    for(let i=0;i<n;i++){
      const a=rng()*tau,len=(1.61+rng()*5.7)*(click?.23:large?1.37:1)
      const v=spare.pop()||{p:V(),dir:V(),color:new T.Color()}
      v.p.copy(p);v.len=len;v.t=0
      if(p.y<.12)v.dir.set(cos(a),rng()*1.29+.209,sin(a))
      else v.dir.set(cos(a),sin(a),rng()-.51)
      v.dir.normalize()
      v.life=.14+rng()*.44;v.scale=(rng()*.71+.5)*(click?.386:1)
      v.color.copy(shade).lerp(hot,rng()**3).multiplyScalar(3.492)
      particles.push(v)
    }
  }
  const edgeLight=new T.Mesh(glint.geometry,new T.ShaderMaterial({
    ...luminous,uniforms:{color:{value:new T.Color()},power:{value:0}},vertexShader:glint.material.vertexShader,
    fragmentShader:`varying vec2 p;uniform vec3 color;uniform float power;
      void main(){
        float d=length(p);
        vec2 ray=abs(p)*vec2(9.,6.);
        float lines=exp(-32.*ray.x-ray.y)+exp(-30.*ray.y-ray.x);
        float glow=exp(-d*13.);
        gl_FragColor=vec4(color*(glow+lines)*2.1+vec3(3.1*lines+.86*glow),power*(1.-smoothstep(.27,.49,d)));
      }`}))
  edgeLight.visible=false;edgeLight.renderOrder=8;effects.add(edgeLight)
  let previousBlade
  function update(dt,camera,bladeOn,color,g,staged=0,enemyBlade){
    flash+=dt;lifetime+=dt;fall+=dt;shockAge+=dt
    shockwave.visible=shockAge<.446
    if(shockwave.visible){
      const u=shockAge/.446
      shockwave.scale.setScalar(shockWidth*(1-.83*(1-u)**3))
      shockwave.material.uniforms.age.value=u
    }
    for(const line of streaks)if(line.visible){
      const u=line.material.uniforms.age
      const straight=line.userData.straight
      u.value+=dt/(straight?.274:.394)
      line.visible=u.value<1
      if(straight)line.scale.set(1.91+u.value,straight*(.91-.67*u.value),.021)
      else{
        const k=line.userData.scale
        line.scale.set(k*(1.27+u.value*.59),k*(1.28-u.value*.79),1)
      }
    }
    petals.visible=glass.visible=false
    if(pattern&&fall<.88){
      pattern.visible=true
      const age=fall/.88
      for(let i=0;i<scatter.length;i++){
        const [a,amp,w,drift]=scatter[i],turn=a+fall*drift
        const r=.138+(1-(1-age)**3)*amp*.611
        tmp.position.set(cos(turn)*r,(amp-1.16)*age*1.66+sin(PI*age)*.66-age*age*.36,sin(turn)*r).add(origin)
        tmp.rotation.set(a+fall*6,drift+fall*9,a+age*3)
        tmp.scale.setScalar(w*sin(PI*age)**.56)
        tmp.updateMatrix();pattern.setMatrixAt(i,tmp.matrix)
      }
      pattern.instanceMatrix.needsUpdate=true
    }
    glint.visible=flash<.34
    if(glint.visible){
      glint.quaternion.copy(camera.quaternion)
      glint.scale.setScalar((click?.346:impact?2.39:1.593)*(.88+flash*1.62)*(g?.eyeView?.62:1))
      glint.material.uniforms.amount.value=(g?.eyeView?.442:.705)*max(0,1-flash*3)**2
    }
    sparks.intensity=(click?.144:impact?3.21:1.24)*max(0,1-flash*4.18)**2*(g?.eyeView?.51:1)
    // A staged attack carries its own light: the blade picks her out of the dark before it lands.
    if(staged&&flash>.16){
      sparks.position.lerpVectors(blade.start,blade.end,.4);sparks.position.z+=.3;sparks.position.y+=.25
      sparks.color.set(color).lerp(hot,.45);sparks.intensity=1.5*staged
    }
    rune.visible=lifetime<.72
    if(rune.visible){
      rune.material.uniforms.age.value=lifetime/.72
      if(ground)rune.rotation.set(-PI/2,0,lifetime*1.56)
      else{rune.quaternion.copy(camera.quaternion);rune.rotateZ(lifetime*1.71)}
      rune.scale.setScalar((ground?3.21:1.66)*(1-.67*Math.exp(-lifetime*14)+lifetime*.19))
    }
    let live=0
    for(const v of particles){
      v.t+=dt
      if(v.t>v.life){spare.push(v);continue}
      particles[live]=v
      const q=1-v.t/v.life
      tmp.position.copy(v.p).addScaledVector(v.dir,v.len*v.t*(.243+.62*q))
      tmp.position.y-=v.t*v.t*(v.p.y<.12?4.91:1.89)
      tmp.quaternion.setFromUnitVectors(up,v.dir)
      const w=v.scale*q*.015
      tmp.scale.set(w,w*(1+v.len*(.46+2.39*q**4)),w)
      tmp.updateMatrix();stars.setMatrixAt(live,tmp.matrix);stars.setColorAt(live,v.color);live++
    }
    particles.length=stars.count=live
    markStars()
    const power=g&&!g.eyeView?max(g.pull,g.wind*.89):0
    edgeLight.visible=power>.032
    if(edgeLight.visible){
      edgeLight.position.copy(g.family==='bow'||g.family==='whip'?blade.start:blade.end)
      edgeLight.quaternion.copy(camera.quaternion)
      edgeLight.rotateZ(.24+power*.68)
      edgeLight.scale.setScalar((g.family==='whip'?.861:g.shots?.78:g.ultimate?1.75:1.24)*power)
      edgeLight.material.uniforms.color.value.set(color)
      edgeLight.material.uniforms.power.value=power*.74
    }
    const twin=g?.family==='daggers',paired=twin&&(bladeOn<1||g.single&&(g.move==='cross'||g.ultimate))
    const scale=(twin?1.84:blade.family==='hammer'?2.19:blade.family==='whip'?1.06:1.43)*(g?.eyeView?.795:g?.ultimate?1.17:1)*(staged?.72:1)
    if(g?.eyeView)bladeOn*=.72
    // Only reset when entering/leaving the duel sword; keep the other trails unchanged.
    const active=enemyBlade||blade
    if(previousBlade!==active&&(enemyBlade?.light!=null||previousBlade?.light!=null))path.length=0
    previousBlade=active
    if(enemyBlade?.light!=null)trail(ribbon,path,enemyBlade,dt,enemyBlade.light,enemyBlade.color,1)
    else if(enemyBlade)trail(ribbon,path,enemyBlade,dt,enemyBlade.power,0xff6419,1.1)
    else trail(ribbon,path,blade,dt,(!twin||paired||Math.abs(g.beat)<.125)?bladeOn:0,color,scale)
    if(blade.second)trail(leftRibbon,leftPath,blade.second,dt,twin&&(paired||Math.abs(g.offBeat)<.124)?bladeOn:0,0xffcf8c,scale)
  }
  function trail(ribbon,path,blade,dt,bladeOn,color,scale){
    // Resample the two moving edges so hit-stop frames don't replace the whole arc.
    for(const p of path)p.age+=dt
    const span=blade.family==='greatsword'||blade.family==='hammer'?.234:.158
    while(path.at(-1)?.age>span)path.pop()
    if(bladeOn&&(!path.length||path[0].tip.distanceToSquared(blade.end)>.002)){
      const tip=blade.end.clone()
      const base=blade.start.clone().lerp(tip,1-bladeOn)
      tip.lerp(base,(1-scale)*bladeOn)
      path.unshift({a:base,b:tip,tip:blade.end.clone(),age:0,power:bladeOn})
    }
    ribbon.visible=path.length>1
    if(ribbon.visible){
      const u=ribbon.material.uniforms
      u.color.value.set(color)
      u.opacity.value=path[0].power*(1-path[0].age/span)**1.41
      inner.points=path.map(p=>p.a)
      outer.points=path.map(p=>p.b)
      const attr=ribbon.geometry.attributes.position
      for(let j=0;j<=rows;j++){
        const v=j/rows
        inner.getPoint(v,a);outer.getPoint(v,b)
        a.lerp(b,.123+.82*v**1.6)
        attr.setXYZ(j*2,a.x,a.y,a.z)
        attr.setXYZ(j*2+1,b.x,b.y,b.z)
      }
      attr.needsUpdate=true
    }
  }
  function cast(camera,from,to,q,color,swirl=0,arc=.37){
    const u=stream.material.uniforms
    if(!comet.visible||q<u.travel.value)u.from.value.copy(from)
    stream.visible=comet.visible=q>0&&q<1
    orb.visible=comet.visible&&!!swirl
    if(!comet.visible)return
    u.to.value.copy(to);u.bend.value.set(0,arc);u.travel.value=q;u.tint.value.set(color)
    for(const [i,o] of comet.children.entries()){
      const f=clamp(q-.049*i)
      o.material.uniforms.tint.value.set(color)
      o.position.lerpVectors(u.from.value,to,f);o.position.y+=arc*4*f*(1-f)
      if(swirl&&i){
        const r=.324*sin(PI*f),a=swirl*(q*tau-i*1.82)
        o.position.x+=cos(a)*r;o.position.y+=sin(a)*r
      }
      o.quaternion.copy(camera.quaternion);o.scale.setScalar((.87-i*.071)*(swirl?1.19:1))
    }
    if(swirl){
      orb.position.copy(comet.children[0].position)
      orb.rotation.set(PI*q,swirl*q*tau,swirl*q*4)
      orb.scale.setScalar(.54+.78*sin(PI*q))
    }
  }
  function clear(){
    for(const m of [...sigils,...streaks,glint,edgeLight,rune,petals,glass,ribbon,leftRibbon,shockwave,...barriers,stream,comet,orb])m.visible=false
    spare.push(...particles)
    particles.length=stars.count=embers.count=path.length=leftPath.length=0
    shockAge=fall=flash=lifetime=1;sparks.intensity=0
  }
  return {effects,bang,shock,update,cast,clear,flourish,thrust,barrier,aura,useWeapon(next){blade=next}}
}
