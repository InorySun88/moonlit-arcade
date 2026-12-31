import * as T from './vendor/three.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {fade,V} from './geometry.js'
import {readCharacterModel,modelTier,discard} from './character-model.js'
import {backdrop,lens} from './tempest-stage.js'
import {flares,bytes} from './tempest-fx.js'

function play(asset,name){
  const mixer=new T.AnimationMixer(asset.scene),action=mixer.clipAction(asset.animations.find(a=>a.name===name))
  action.play();action.paused=true
  return t=>{action.time=t;mixer.update(0)}
}

function replica(source){
  const copy=source.clone(),bones={},skins=new Map()
  copy.traverse(o=>{if(o.isBone)bones[o.name]=o})
  copy.traverse(o=>{
    if(!o.isSkinnedMesh)return
    const old=o.skeleton
    if(!skins.has(old))skins.set(old,new T.Skeleton(old.bones.map(b=>bones[b.name]),old.boneInverses))
    o.bind(skins.get(old),o.bindMatrix)
  })
  return copy
}

// All five doubles share the same geometry. Each has its own skeleton and timed entrances.
function shadows(scene,source,tracks){
  const mats=new Map(),indigo=new T.Color(0x613dda)
  const figures=tracks.map(({rows,cuts,keys})=>{
    const copy=replica(source),bones={}
    copy.traverse(o=>{
      if(o.isBone)bones[o.name]=o
      if(!o.isMesh)return
      const m=o.material
      if(!mats.has(m)){
        const haze=new T.MeshLambertMaterial({color:m.color.clone().lerp(indigo,.37),map:m.map,
          emissive:0x3e2289,side:m.side,transparent:true,forceSinglePass:true})
        mats.set(m,haze)
      }
      o.material=mats.get(m)
    })
    scene.add(copy)
    const raw=new Int16Array(bytes(keys).buffer),frames=189
    const take=[],hidden=[]
    let at=0
    for(const [name,size] of rows){
      const v=Float32Array.from(raw.subarray(at,at+frames*size),x=>x/(size===4?32767:1000))
      at+=frames*size
      if(name==='Pelvis'&&size===3)for(let i=0;i<frames;i++)hidden.push(v[3*i+1]<.18)
      take.push([bones[name],size,v])
    }
    const q=new T.Quaternion(),p=V()
    return f=>{
      const t=f-86,i=Math.floor(t)
      copy.visible=t>=0&&t<188&&!hidden[i]
      if(!copy.visible)return
      const u=cuts.includes(i)?0:t-i
      for(const [bone,size,v] of take){
        const k=size*i
        if(size===4)bone.quaternion.fromArray(v,k).slerp(q.fromArray(v,k+4),u).normalize()
        else bone.position.fromArray(v,k).lerp(p.fromArray(v,k+3),u)
      }
    }
  })
  return f=>{
    for(const m of mats.values())m.opacity=.69*fade(f,86,92)*fade(f,274,267)
    for(const figure of figures)figure(f)
  }
}

function target(scene,asset,[position,rotation]){
  const root=new T.Group(),object=asset.scene,materials=[]
  root.position.fromArray(position);root.add(object);scene.add(root)
  const mixer=new T.AnimationMixer(object)
  const [idle,damage]=asset.animations.map(c=>{
    const a=mixer.clipAction(c);a.play();a.paused=true;return a
  })
  damage.weight=0;mixer.update(0)
  object.traverse(o=>{if(o.isMesh){materials.push(o.material);o.frustumCulled=false}})
  const box=new T.Box3().setFromObject(object,true),scale=1.95/(box.max.y-box.min.y)
  object.scale.multiplyScalar(scale);object.position.y-=box.min.y*scale
  const near=root.position.clone(),far=V(100,0,100)
  return (f,h,air)=>{
    root.visible=air?f>=108&&f<454:f>=360
    if(!root.visible)return far
    if(air){
      const {height,recoil,flash}=air
      root.position.set(0,height,5)
      const hold=Math.min(f,332)
      root.rotation.set(.16*recoil,.25*Math.sin(.06*hold)+.78*fade(f,116,138)-.77*fade(f,285,331),-.21*recoil)
      root.scale.setScalar(1-.5*fade(f,450,454))
      idle.time=hold/30%idle.getClip().duration;idle.weight=1-recoil
      damage.time=.09+.19*recoil;damage.weight=recoil
      mixer.update(0)
      for(const m of materials){
        m.emissive.set(f<441?0xff774e:0xffeace)
        m.emissiveIntensity=.095*h+flash*1.65
      }
      return root.position
    }
    const age=f-([370,380,392].findLast(at=>at<=f)??0)
    const hit=fade(age,0,2)*fade(age,22,7)
    root.quaternion.fromArray(rotation);root.rotateX(-.29*hit);root.rotateZ(.12*hit)
    idle.time=f/30%idle.getClip().duration;idle.weight=1-hit
    damage.time=Math.min(damage.getClip().duration*.95,age*.027);damage.weight=hit
    mixer.update(0)
    for(const m of materials){m.emissive.set(0xb28aff);m.emissiveIntensity=h*.46}
    return near
  }
}

// A shot has a single clock for the performer, five doubles, target, lens and recorded particles.
export async function tempest(canvas,signal,tier=modelTier,evolved=false){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,16/9,.021,450)
  const release=[]
  let renderer
  const dispose=()=>{
    for(const o of release)o.dispose()
    discard({scene})
    renderer?.dispose();renderer?.forceContextLoss()
  }
  try{
    const response=await fetch(new URL('./art/akari-tempest.bin',import.meta.url),{signal})
    if(!response.ok)throw Error('Tempest '+response.status)
    const d=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
    const prop=data=>new GLTFLoader().parseAsync(bytes(data).buffer,'')
    const actor=await readCharacterModel('akari',tier,signal)
    scene.add(actor.scene)
    const sample=evolved?null:play(actor,'Tempest')
    const hips=actor.scene.getObjectByName('Pelvis'),head=actor.scene.getObjectByName('Head')
    actor.scene.traverse(o=>{if(o.isMesh)o.frustumCulled=false})
    const doubles=evolved?null:shadows(scene,actor.scene,d.echo)
    const act=evolved?await (await import('./tempest-six.js')).crescent(scene,actor,d.six,replica,release):null
    const light=backdrop(scene,(await prop(d.arcade)).scene,act)
    const enemy=target(scene,await prop(d.stone),d.target)
    // Colour effects use display values. Keep this conversion local to the shot.
    scene.traverse(o=>{
      if(o.material&&!o.material.isShaderMaterial)o.material.onBeforeCompile=shader=>{
        act?.finish(o,shader)
        shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor=sRGBTransferOETF(gl_FragColor);')
      }
    })
    const fx=await flares(scene,d,release)
    signal.throwIfAborted()
    renderer=new T.WebGLRenderer({canvas,alpha:false,preserveDrawingBuffer:true})
    const expose=lens(renderer,scene,camera,release)
    const p=V(),q=new T.Quaternion(),eye=V(),center=V()
    signal.addEventListener('abort',dispose,{once:true})
    return t=>{
      const f=T.MathUtils.clamp(t*30,0,evolved?630:420),at=d.breaks.includes(Math.ceil(f))?Math.floor(f):f
      if(act&&f>=80){
        const cue=act.draw(f,camera)
        fx(f<92?f:421)
        light(camera,t,hips.getWorldPosition(center),enemy(f,cue.hit,cue),cue.hit)
        expose(f,[],cue.focus,cue)
        return
      }
      act?.reset(at)
      camera.fov=34;camera.updateProjectionMatrix()
      const i=Math.floor(f*2),a=d.view[i],b=d.view[i+1]||a,u=d.breaks.includes(Math.ceil(f))?0:f*2-i
      camera.position.fromArray(a).lerp(p.fromArray(b),u)
      camera.quaternion.fromArray(a,3).slerp(q.fromArray(b,3),u).normalize()
      sample?.(at/30);doubles?.(f)
      actor.scene.visible=!d.hidden.some(([start,end])=>f>=start&&f<end)
      const hit=Math.max(...[370,380,392].map(n=>Math.exp(-(((f-n)/3)**2))))
      light(camera,t,hips.getWorldPosition(center),enemy(f,hit),hit)
      fx(f)
      expose(f,d.blur,head.getWorldPosition(eye))
    }
  }catch(error){dispose();throw error}
}

export async function perform(panel,signal,txt,evolved=false){
  const duration=evolved?21:14
  const status=panel.querySelector('[role=status]'),seek=panel.querySelector('input'),toggle=panel.querySelector('[type=button]')
  const canvas=document.createElement('canvas')
  canvas.width=modelTier==='full'?1600:960;canvas.height=canvas.width*9/16
  panel.querySelector('section').replaceChildren(canvas)
  let time=0,last,playing=false,frame
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(frame)
    seek.oninput=toggle.onclick=null;seek.disabled=toggle.disabled=true
    canvas.remove()
  },{once:true})
  seek.max=duration
  const draw=await tempest(canvas,signal,modelTier,evolved)
  signal.throwIfAborted()
  draw(0)
  status.textContent=''
  seek.value=0;seek.disabled=toggle.disabled=false
  seek.setAttribute('aria-label',txt('Scene time','演出进度'))
  function tick(now){
    if(last!=null)time=Math.min(duration,time+Math.min(.1,(now-last)/1000))
    last=now;seek.value=time;draw(time)
    if(time<duration)frame=requestAnimationFrame(tick)
    else pause()
  }
  function pause(){
    cancelAnimationFrame(frame);playing=false
    toggle.textContent=time>=duration?txt('Replay','重播'):txt('Play','播放')
  }
  seek.oninput=()=>{time=seek.valueAsNumber;pause();draw(time)}
  toggle.onclick=()=>{
    if(playing)return pause()
    if(time>=duration)time=0
    last=null;playing=true;toggle.textContent=txt('Pause','暂停')
    frame=requestAnimationFrame(tick)
  }
  toggle.click()
}
