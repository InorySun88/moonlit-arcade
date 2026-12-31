import * as T from './vendor/three.js'
import {V,fade,lerp,clamp} from './geometry.js'
import {slashes} from './tempest-slashes.js'
import {bytes} from './tempest-fx.js'

// The blades are sampled on the same clock as the body, even after seeking across a cut.
export function performer(root,clips,names){
  const mixer=new T.AnimationMixer(root)
  const actions=names.map(name=>{
    const source=clips.find(a=>a.name===name)
    const tracks=source.tracks.filter(k=>k.name!=='Origin.position')
    const a=mixer.clipAction(new T.AnimationClip(name,source.duration,tracks))
    a.play();a.paused=true
    return a
  })
  return (x,y,z,yaw,a,at,b,bt,w,f)=>{
    const pitch=-.34*fade(f,119,135)*fade(f,333,311)
    root.position.set(x-.81*Math.sin(yaw)*pitch,y,z-.81*Math.cos(yaw)*pitch)
    root.rotation.set(pitch,yaw,0,'YXZ')
    for(const action of actions)action.weight=0
    actions[a].weight=1-w;actions[a].time=at
    actions[b].weight=w;actions[b].time=bt
    if(a===b){actions[a].weight=1;actions[a].time=lerp(at,bt,w)}
    mixer.update(0)
  }
}

export function moonClip({rows,data}){
  const v=new Int16Array(bytes(data).buffer)
  let at=0
  function read(n,scale){
    at+=n
    return Float32Array.from(v.subarray(at-n,at),x=>x/scale)
  }
  const tracks=rows.map(([name,type,width,n])=>{
    const property={t:'position',s:'scale',r:'quaternion',w:'morphTargetInfluences'}[type]
    const Track=type==='r'?T.QuaternionKeyframeTrack:type==='w'?T.NumberKeyframeTrack:T.VectorKeyframeTrack
    return new Track(name+'.'+property,read(n,120),read(n*width,type==='t'||type==='s'?10000:32767))
  })
  return new T.AnimationClip('Moon',21,tracks)
}

const colors=[0xffd88d,0xa592ff,0x75d9ff,0xe4acff,0xff83c1,0x848bff]
const big=V(100,0,100)
const pulse=(d,w)=>Math.exp(-((d/w)**2))
const words=s=>new Int16Array(bytes(s).buffer)

// One 120 Hz sample has the placement, two local takes, the two blade segments and the pelvis.
function bodyTrack(root,animations,data,i){
  const values=words(data.figures[i]),play=performer(root,animations,data.clips)
  const t=new Float32Array(10),floor=V(),hip=root.getObjectByName('Pelvis')
  function at(f){return clamp((f-80)*4,0,values.length/25-1)}
  function point(f,index,out){
    const r=at(f),j=Math.floor(r),base=25*j+index,next=Math.min(base+25,values.length-25+index)
    const u=r-j
    return out.set(lerp(values[base],values[next],u),lerp(values[base+1],values[next+1],u),
      lerp(values[base+2],values[next+2],u)).multiplyScalar(.002)
  }
  function draw(f){
    const r=at(f),j=Math.floor(r),a=25*j,b=Math.min(a+25,values.length-25)
    const cut=values[a+5]!==values[b+5]||values[a+7]!==values[b+7]
    for(let k=0;k<10;k++){
      const u=cut&&k>=5?0:r-j
      t[k]=lerp(values[a+k],values[b+k],u)/(k===5||k===7?1:k<3?500:1000)
    }
    if(Math.abs(values[b+3]-values[a+3])>3141)t[3]-=Math.sign(values[b+3]-values[a+3])*Math.PI*2*(r-j)
    root.visible=t[4]>.001
    if(root.visible){
      play(t[0],t[1],t[2],t[3],t[5],t[6],t[7],t[8],t[9],f)
      hip.getWorldPosition(floor)
    }else floor.copy(big)
    return t[4]
  }
  const first=i?80+(values.findIndex((value,k)=>k%50===4&&value>1)-4)/100:0
  return {point,draw,root,floor,play,first}
}

// The free steel follows the hilt transform at both release and return.
function flight(scene,actor,keys,k){
  const blade=actor.getObjectByName(k?'YunagiSteel':'AsanagiSteel'),cast=blade.clone()
  cast.material=blade.material.clone()
  cast.material.emissive.set(k?0x76dcff:0xffad38);cast.material.emissiveIntensity=.93
  scene.add(cast);cast.visible=false
  const raw=words(keys),rotation=new T.Quaternion(),p=V()
  const start=387+2.5*k,end=490+2.5*k
  function point(f,out){
    const r=clamp((f-start)*4,0,raw.length/7-1),j=Math.floor(r),n=j*7,m=Math.min(n+7,raw.length-7)
    return out.fromArray(raw,n).lerp(p.fromArray(raw,m),r-j).multiplyScalar(.002)
  }
  function draw(f){
    cast.visible=f>=start&&f<end;blade.visible=!cast.visible
    if(!cast.visible)return
    const r=(f-start)*4,j=Math.floor(r)
    point(f,cast.position)
    cast.quaternion.fromArray(raw,j*7+3).normalize().slerp(rotation.fromArray(raw,j*7+10).normalize(),r-j)
  }
  return {draw,point,start,end}
}

export async function crescent(scene,actor,d,replica,release){
  const mare=await new T.TextureLoader().loadAsync('data:image/webp;base64,'+d.mare)
  release.push(mare)
  const view=d.eyes,clips=[...actor.animations,moonClip(d.moon)]
  const owners=new Map(),night={value:0},aura={value:0}
  const figures=d.figures.map((_,i)=>{
    const root=i?replica(actor.scene):actor.scene,mats=new Map()
    const color=new T.Color(colors[i]),opacity={value:i?0:1}
    root.traverse(o=>{
      if(!o.isMesh)return
      const src=o.material
      if(i&&!mats.has(src)){
        const m=src.clone()
        m.color.lerp(color,.26)
        m.emissive.add(color.clone().multiplyScalar(.052))
        mats.set(src,m)
      }
      if(i)o.material=mats.get(src)
      const steel=o.name.endsWith('Steel')
      const tint=steel?new T.Color(o.name==='AsanagiSteel'?0xffad50:0x79deff):color
      o.material.customProgramCacheKey=()=>'moon-edge'
      owners.set(o.material,{tint:{value:tint},opacity,steel:{value:steel?1:0},shade:{value:i?1:0}})
    })
    if(i){scene.add(root);root.visible=false}
    return {...bodyTrack(root,clips,d,i),opacity}
  })
  // Seed translucent sash sorting at the first visible pose, after cloning the bind pose.
  for(const {root,draw,play,first} of figures){
    if(first)draw(first)
    else play(0,0,0,0,0,0,0,0,0,0)
    root.updateMatrixWorld(true)
    root.traverse(o=>{if(o.isSkinnedMesh&&o.material.transparent)o.computeBoundingSphere()})
  }
  const steel=d.flight.map((keys,k)=>flight(scene,actor.scene,keys,k))
  const trails=slashes(scene,figures,steel,d.hits)
  const head=actor.scene.getObjectByName('Head')
  const q=new T.Quaternion(),eye=V(),dest=V(),focus=V()
  const cue={focus,height:0,hit:0,flash:0,recoil:0}
  const air={value:0},clock={value:0}
  function finish(o,shader){
    const m=owners.get(o.material)
    if(!m||!o.material.isMeshStandardMaterial)return
    Object.assign(shader.uniforms,{moonTint:m.tint,showBody:m.opacity,isSteel:m.steel,isEcho:m.shade,night,aura})
    shader.fragmentShader='uniform vec3 moonTint; uniform float showBody,isSteel,isEcho,night,aura;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.36);
      float spark=1.-showBody;
      if(spark>.001){
        vec3 cell=floor(vViewPosition*73.);
        if(fract(sin(dot(cell,vec3(12.9898,78.233,32.729)))*43758.5453)>showBody)discard;
      }
      vec3 ink=vec3(.003,.002,.012)+moonTint*.006;
      outgoingLight=mix(outgoingLight,ink,night*(1.-isSteel*.34));
      outgoingLight+=moonTint*(edge*(.056+.57*isEcho+.17*night+.55*aura)+.86*spark+.29*isSteel+.025*aura);
      #include <opaque_fragment>`)
  }
  function reset(at){
    for(const [i,b] of figures.entries()){
      b.root.visible=!i;b.opacity.value=i?0:1
      b.root.position.setScalar(0);b.root.quaternion.identity();b.floor.copy(big)
    }
    figures[0].play(0,0,0,0,0,at/30,0,at/30,0,at)
    night.value=air.value=aura.value=clock.value=0
    trails(0)
    for(const blade of steel)blade.draw(0)
  }
  function draw(f,camera){
    const n=(f-80)*2,i=Math.floor(n),a=view[i],b=view[i+1]||a
    const u=d.cuts.includes(Math.ceil(f))?0:n-i
    camera.position.fromArray(a).lerp(eye.fromArray(b),u)
    camera.quaternion.fromArray(a,3).slerp(q.fromArray(b,3),u).normalize()
    camera.fov=lerp(a[7],b[7],u);camera.updateProjectionMatrix()
    cue.height=lerp(a[8],b[8],u)
    air.value=fade(cue.height,2,38)
    clock.value=f
    night.value=.72*fade(f,461,469)*fade(f,489,471)+fade(f,549,572)*(.998-.012*fade(f,611,628))
    aura.value=fade(f,79,86)*fade(f,110,95)+fade(f,372,386)*fade(f,404,392)+pulse(f-566,3)
    for(const b of figures)b.opacity.value=b.draw(f)
    for(const blade of steel)blade.draw(f)
    cue.hit=0;cue.recoil=0
    for(const [at] of d.hits){
      const age=f-at
      if(age<0||age>16)continue
      cue.hit=Math.max(cue.hit,pulse(age,2.2))
      cue.recoil=Math.max(cue.recoil,fade(age,0,2)*fade(age,15,4))
    }
    cue.flash=.723*pulse(f-452.7,1.78)+.137*pulse(f-457,4.5)+.096*pulse(f-117.5,1.09)+.077*pulse(f-566,2.01)
    cue.hit=Math.max(cue.hit,fade(f,441,446)*fade(f,462,452))
    const actorFocus=f<108||f>=349&&f<403||f>=463
    if(actorFocus)head.getWorldPosition(focus)
    else focus.set(0,cue.height+1,5)
    if(f>=405&&f<426)steel[0].point(f,focus).lerp(steel[1].point(f,dest),.5)
    trails(f,camera,cue)
    return cue
  }
  return {draw,finish,reset,clock,air,mare,feet:figures.slice(1).map(b=>b.floor)}
}
