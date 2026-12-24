import * as T from './vendor/three.js'
import {shippedFiles,tierFor} from './character-assets.js'

let selected=null
const listeners=new Set()
export function setModelQuality(value){
  const next=tierFor(value)
  if(next===selected)return
  selected=next
  for(const refresh of [...listeners])refresh()
}
export function bindModelQuality(select){
  const sync=()=>setModelQuality(select.value)
  sync();select.addEventListener('input',sync)
}
export async function readCharacterModel(id,tier,signal){
  const paths=shippedFiles(id,tier),base=new URL('./art/cast/',import.meta.url)
  async function part(i){
    const res=await fetch(new URL(paths[i],base),{signal})
    if(!res.ok)throw Error(paths[i]+': '+res.status)
    return res
  }
  const [first,{GLTFLoader}]=await Promise.all([part(0),import('./vendor/GLTFLoader.js')])
  let body=first
  if(paths.length>1){
    let i=0,reader=first.body.getReader()
    // Backpressure keeps at most one network stream active; never concatenate compressed
    // buffers or fetch a stale second part after this actor's quality/scene has changed.
    const joined=new ReadableStream({
      async pull(c){
        while(true){
          if(signal.aborted)throw signal.reason
          const chunk=await reader.read()
          if(!chunk.done){c.enqueue(chunk.value);return}
          reader.releaseLock();reader=null
          if(++i===paths.length){c.close();return}
          reader=(await part(i)).body.getReader()
        }
      },
      cancel(reason){return reader?.cancel(reason)}
    })
    body=new Response(joined.pipeThrough(new DecompressionStream('gzip')))
  }
  const data=await body.arrayBuffer()
  if(signal.aborted)throw signal.reason
  return new GLTFLoader().parseAsync(data,base.href)
}
// Each actor has its own mutable mixer, meshes and skeleton. The HTTP cache can share immutable bytes.
function discard(asset){
  const owned=new Set(),images=new Set()
  asset.scene.traverse(o=>{
    if(o.geometry)owned.add(o.geometry)
    if(o.skeleton)owned.add(o.skeleton)
    for(const mat of [].concat(o.material||[])){
      owned.add(mat)
      for(const tex of Object.values(mat))if(tex?.isTexture){owned.add(tex);if(tex.image?.close)images.add(tex.image)}
    }
  })
  for(const o of owned)o.dispose()
  for(const image of images)image.close()
}
// The caller owns the gameplay skeleton, hit tests, camera, weapon contacts and the old visual.
// Only the active actor subscribes, and only one visual is mounted. Failed loads keep the fallback.
export function characterModel(id,host,changed=()=>{},material=()=>{},read=readCharacterModel){
  let request,attempt,tier,view,mixer,clips,action,shown=true,last=['Idle',0,null]
  let gait=null,under=[],covered=false // idle, walk and run beneath the shared gait
  const idle=id==='fujino'?'Lion Oath':'Idle'
  function sample(name,t,progress=null){
    last[0]=name;last[1]=t;last[2]=progress
    if(!view)return
    if(gait){lift();mixer.stopAllAction();gait=action=null}
    const clip=clips.get(name)||clips.get(idle)||view.animations[0]
    if(!clip)return
    if(action?.getClip()!==clip){action?.stop();action=mixer.clipAction(clip);action.play();action.paused=true}
    const duration=clip.duration||1
    action.time=progress===null?(Math.max(0,t)%duration):Math.max(0,Math.min(1,progress))*duration
    mixer.update(0)
  }
  // The mixer skips a joint whose key has not changed. Put back what it last wrote.
  function lift(){
    if(covered)for(const {bone,p,q} of under){bone.position.copy(p);bone.quaternion.copy(q)}
    covered=false
  }
  // Cloth, hair and weapon for dist/locomotion.js, all on the one beat it supplies. It
  // writes the listed bones afterwards.
  function stride(t,phase,walk,run,bones){
    last[0]=idle;last[1]=t;last[2]=null
    if(!view)return
    if(!gait){
      action?.stop();action=null
      // A model may leave out Walk and Run. Its cloth and held arms then stay on the idle.
      gait=[idle,'Walk','Run'].map(name=>{if(!clips.has(name))return null;const a=mixer.clipAction(clips.get(name));a.play();a.paused=true;return a})
      under=bones.map(bone=>({bone,p:bone.position.clone(),q:bone.quaternion.clone()}))
    }
    lift()
    const [still,walking,running]=gait,at=(a,share,time)=>{a.weight=share;a.time=time*a.getClip().duration}
    if(walking)at(walking,walk,phase);else walk=0
    if(running)at(running,run,phase);else run=0
    if(still)at(still,1-walk-run,t/still.getClip().duration%1)
    mixer.update(0)
    for(const {bone,p,q} of under){p.copy(bone.position);q.copy(bone.quaternion)}
    covered=true
  }
  function clear(){
    if(!view)return
    view.scene.removeFromParent();mixer.stopAllAction();mixer.uncacheRoot(view.scene)
    discard(view);view=mixer=clips=action=tier=gait=null;under=[];covered=false;changed(false)
  }
  async function refresh(){
    const next=selected
    if(!next||!listeners.has(refresh))return false
    if(attempt===next)return request?.done||!!view
    if(tier===next&&view){request?.abort();request=null;attempt=next;return true}
    attempt=next
    request?.abort();const controller=request=new AbortController()
    if(tier==='full'&&next==='lite')clear() // never leave the heavy mesh resident in a lower preset
    controller.done=(async()=>{
      try{
        let loaded=next,asset
        try{asset=await read(id,next,controller.signal)}
        catch(error){
          // An actor with no previous body can still enter the scene if just the full export is offline.
          if(controller.signal.aborted||next!=='full'||view)throw error
          loaded='lite';asset=await read(id,loaded,controller.signal)
        }
        if(controller.signal.aborted||next!==selected){discard(asset);return false}
        if(!asset.scene||!asset.animations?.length)throw Error('No scene/animations: '+id)
        clear()
        // The active actor needs the original scene and clips, not GLTFLoader's parser/binary caches.
        view={scene:asset.scene,animations:asset.animations};tier=loaded;mixer=new T.AnimationMixer(asset.scene)
        clips=new Map(asset.animations.map(c=>[c.name,c]))
        asset.scene.name='Cast '+id+' '+tier;asset.scene.userData.cast={id,tier}
        const materials=new Set()
        asset.scene.traverse(o=>{if(o.isMesh){
          o.layers.enable(2);o.frustumCulled=false;o.castShadow=!o.material.transparent;o.receiveShadow=true
          for(const mat of [].concat(o.material))materials.add(mat)
        }})
        for(const m of materials)material(m)
        host.add(asset.scene);asset.scene.visible=shown;sample(...last);changed(shown)
        return true
      }catch(e){if(!controller.signal.aborted)console.warn('Character model '+id+' ('+next+'):',e);return false}
      finally{if(request===controller)request=null}
    })()
    return controller.done
  }
  return {
    async start(){
      listeners.add(refresh)
      // A guest entering the roster follows the newest preset, even if its first fetch was cancelled.
      let before,ok
      do{before=selected;ok=await refresh()}while(!ok&&listeners.has(refresh)&&before!==selected)
      return ok
    },
    stop(){listeners.delete(refresh);request?.abort();request=null;attempt=null;clear()},
    visible(on){on=!!on;if(shown===on)return;shown=on;if(view){view.scene.visible=on;changed(on)}},
    sample,stride,get tier(){return tier},get scene(){return view?.scene},has(name){return !!clips?.has(name)}
  }
}
export const gaitClip=speed=>speed>2.6?'Run':speed>.08?'Walk':'Idle'
export function cardClip(id,move,actor){
  if(actor==='fujino')return move==='rise'?'Rise':/sweep|wheel|spin/.test(move)?'Sweep':'Cleave'
  if(actor==='yae')return move==='rise'?'Rise':move==='plunge'?'Crush':/sweep|wheel|spin/.test(move)?'Sweep':'Crush'
  return (id||'').replace(/^arts_/,'').replace(/^(\w+)_(\d+)$/,(s,k,n)=>k+'_'+n.padStart(2,'0'))
}
