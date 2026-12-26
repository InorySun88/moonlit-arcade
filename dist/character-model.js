import * as T from './vendor/three.js'
import {boundSkin,joinSkins} from './skin-bounds.js'
import {plainCopy,shippedFiles,tierFor,loadFieldModel,standingGuests} from './character-assets.js'

let selected=null
const listeners=new Set()
// While the opening is being read, its pictures come before the models behind it.
export const behind={}
export {selected as modelTier}
export function watchModelQuality(refresh){
  listeners.add(refresh)
  return ()=>listeners.delete(refresh)
}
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
  const files=shippedFiles(id,tier),plain=plainCopy(id,tier)
  const required=Object.hasOwn(standingGuests,id)?standingGuests[id].clips:
    plain?[id==='fujino'?'Lion Oath':'Idle','Walk']:null
  try{return await readFiles(files,signal,required)}
  catch(error){
    // A lost or damaged packed copy gets one try at the plain export, unless the actor has moved on.
    if(!plain||files.includes(plain)||signal.aborted||error?.name==='AbortError')throw error
    return readFiles([plain],signal,required)
  }
}
async function readFiles(paths,signal,required){
  const base=new URL('./art/cast/',import.meta.url)
  async function part(i){
    const res=await fetch(new URL(paths[i],base),{signal,...behind})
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
  return required?loadFieldModel(GLTFLoader,loader=>loader.parseAsync(data,base.href),required,[],signal):new GLTFLoader().parseAsync(data,base.href)
}
// Bishop's field body remains alive throughout its duel. A resident same-tier
// neutral template may lend its immutable buffers to that second view; it is
// not a cache after both views leave. All other loaders retain their old path.
const bishopLive=new Map(),bishopLease=Symbol('Bishop active lease')
function forkBishop(entry){
  const nodes=new Map(),materials=new Map(),skins=new Map()
  let released=false
  entry.users++
  function release(){
    if(released)return
    released=true
    for(const material of materials.values())material.dispose()
    for(const skin of skins.values())skin.dispose()
    if(--entry.users===0){
      bishopLive.delete(entry.tier)
      discard(entry)
    }
  }
  try{
    // Preserve the loader's relative object/material creation order as well
    // as the hierarchy. WebGLRenderer uses those ids to break draw-order ties
    // for overlapping translucent surfaces.
    const parts=[],surfaces=new Set()
    entry.scene.traverse(node=>{
      parts.push(node)
      if(node.isMesh)for(const mat of [].concat(node.material))surfaces.add(mat)
    })
    for(const material of [...surfaces].sort((a,b)=>a.id-b.id))materials.set(material,material.clone())
    for(const node of parts.slice().sort((a,b)=>a.id-b.id)){
      const out=node.clone(false)
      nodes.set(node,out)
      if(node.isMesh)out.material=Array.isArray(node.material)?node.material.map(m=>materials.get(m)):materials.get(node.material)
    }
    for(const node of parts)for(const child of node.children)nodes.get(node).add(nodes.get(child))
    const scene=nodes.get(entry.scene)
    for(const [from,to] of nodes)if(from.isSkinnedMesh){
      const skin=from.skeleton
      if(!skins.has(skin)){
        const bones=skin.bones.map(bone=>nodes.get(bone))
        if(bones.some(b=>!b))throw Error('Bishop detached skeleton')
        skins.set(skin,new T.Skeleton(bones,skin.boneInverses.map(m=>m.clone())))
      }
      to.skeleton=skins.get(skin)
    }
    // Mixers and clip/track wrappers are per-view. The approved keyframe
    // time/value arrays are read-only in characterModel; keep their bytes.
    const animations=entry.animations.map(c=>new T.AnimationClip(c.name,c.duration,c.tracks.map(k=>
      Object.assign(Object.create(Object.getPrototypeOf(k)),k)),c.blendMode))
    return {scene,animations,[bishopLease]:release}
  }catch(error){release();throw error}
}
async function readActiveCharacter(id,tier,signal,read){
  if(id!=='lord_2'||read!==readCharacterModel)return read(id,tier,signal)
  if(signal.aborted)throw signal.reason
  const resident=bishopLive.get(tier)
  if(resident)return forkBishop(resident)
  const asset=await read(id,tier,signal)
  if(signal.aborted||!asset.scene||!asset.animations?.length)return asset
  // Do not let the shorter-lived actor cancel another actor's pending request.
  // If both finish, dispose the redundant decode and lease the completed one.
  const winner=bishopLive.get(tier)
  if(winner){discard(asset);return forkBishop(winner)}
  try{joinSkins(asset.scene)}catch(error){discard(asset);throw error}
  const entry={scene:asset.scene,animations:asset.animations,tier,users:0}
  bishopLive.set(tier,entry)
  return forkBishop(entry)
}
// Each actor has its own mutable mixer, meshes and skeleton. A Bishop lease
// owns only its material/skeleton copies and releases the shared resources
// when the last view retires.
function discard(asset){
  if(asset[bishopLease]){asset[bishopLease]();return}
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
// The outermost points of the boot on a foot, in the frame of its bone. Whichever way the
// foot turns, one of them is within a few millimetres of the lowest point of the real mesh.
function bootPoints(scene,foot){
  const at=[],v=new T.Vector3(),m=new T.Matrix4(),far=[],reach=160
  scene.traverse(o=>{
    const id=o.isSkinnedMesh?o.skeleton.bones.indexOf(foot):-1
    if(id<0)return
    const {position,skinIndex,skinWeight}=o.geometry.attributes
    m.multiplyMatrices(o.skeleton.boneInverses[id],o.bindMatrix)
    for(let i=0;i<position.count;i++){
      let w=0
      for(let k=0;k<4;k++)if(skinIndex.getComponent(i,k)===id)w+=skinWeight.getComponent(i,k)
      if(w>=.6){v.fromBufferAttribute(position,i).applyMatrix4(m);at.push(v.x,v.y,v.z)}
    }
  })
  for(let n=0;n<reach&&at.length;n++){
    const y=1-(2*n+1)/reach,r=Math.sqrt(1-y*y),a=n*2.39996,x=r*Math.cos(a),z=r*Math.sin(a)
    let best=0,most=-Infinity
    for(let i=0;i<at.length;i+=3){const d=at[i]*x+at[i+1]*y+at[i+2]*z;if(d>most){most=d;best=i}}
    if(!far.includes(best))far.push(best)
  }
  return far.length?far.map(i=>new T.Vector3(at[i],at[i+1],at[i+2])):[new T.Vector3()]
}
// The caller owns the gameplay skeleton, hit tests, camera, weapon contacts and the old visual.
// Only the active actor subscribes, and only one visual is mounted. Failed loads keep the fallback.
export function characterModel(id,host,changed=()=>{},material=()=>{},read=readCharacterModel){
  let request,attempt,tier,view,mixer,clips,action,shown=true,last=['Idle',0,null]
  let gait=null,under=[],covered=false // idle, walk and run beneath the shared gait
  let settle=null // between two clips of a card battle
  const turned=new T.Quaternion(),boots=new WeakMap()
  const standing=Object.hasOwn(standingGuests,id)
  const idle=id==='fujino'?'Lion Oath':'Idle'
  function sample(name,t,progress=null){
    last[0]=name;last[1]=t;last[2]=progress
    if(!view)return
    if(gait||settle){lift();unsettle();mixer.stopAllAction();gait=settle=action=null}
    const clip=clips.get(name)||clips.get(idle)||view.animations[0]
    if(!clip)return
    if(action?.getClip()!==clip){action?.stop();action=mixer.clipAction(clip);action.play();action.paused=true}
    const duration=clip.duration||1
    action.time=progress===null?(Math.max(0,t)%duration):Math.max(0,Math.min(1,progress))*duration
    mixer.update(0)
  }
  // The lower of the two feet: its ankle, or with `soles` the lowest point of the boot itself.
  function low(){
    let y=Infinity
    for(const {bone,points} of settle.feet){
      bone.updateWorldMatrix(true,false)
      const e=bone.matrixWorld.elements
      for(const p of points)y=Math.min(y,e[1]*p.x+e[5]*p.y+e[9]*p.z+e[13])
    }
    return y
  }
  function footing(bone,soles){
    if(!soles)return [new T.Vector3()]
    if(!boots.has(bone))boots.set(bone,bootPoints(view.scene,bone))
    return boots.get(bone)
  }
  // As in lift(): hand back what the mixer last wrote before it writes again.
  function unsettle(){
    if(settle?.covered)for(const {bone,p,q} of settle.joints){bone.position.copy(p);bone.quaternion.copy(q)}
    if(settle)settle.covered=false
  }
  // A weapon that hangs from the root instead of a hand, as it lies in that hand.
  function inHand(){
    const [weapon,hand]=settle.grip,p=new T.Vector3(),q=new T.Quaternion()
    weapon.updateWorldMatrix(true,false);hand.updateWorldMatrix(true,false)
    new T.Matrix4().copy(hand.matrixWorld).invert().multiply(weapon.matrixWorld).decompose(p,q,new T.Vector3())
    return {p,q}
  }
  // A practice character's card: [clip, seconds] from dist/card-motions.js, or null for the
  // idle. Each change of clip settles out of the pose on screen. The offset is fixed in each
  // joint, so an elbow half a turn away cannot flip on the way. `soles`: hold the boots and not
  // the ankles to the floor, for clips that land on a pointed or a flexed foot.
  function play(t,take,grip,soles=false){
    const name=take?.[0]??idle
    last[0]=idle;last[1]=t;last[2]=null
    if(!view)return
    const fresh=!settle
    if(fresh){
      lift();mixer.stopAllAction();gait=action=null;settle={joints:[],feet:[],from:-9,ease:1}
      view.scene.traverse(bone=>{if(bone.isBone){
        settle.joints.push({bone,p:bone.position.clone(),q:bone.quaternion.clone(),dp:new T.Vector3(),dq:new T.Quaternion()})
        if(/^(r|l|right|left)_?foot$/i.test(bone.name))settle.feet.push({bone,points:footing(bone,soles)})
      }})
      if(grip)settle.grip=grip.map(name=>view.scene.getObjectByName(name))
    }
    const {joints}=settle,clip=clips.get(name)||view.animations[0],turn=action?.getClip()!==clip
    const shown=turn&&!fresh?joints.map(({bone})=>[bone.position.clone(),bone.quaternion.clone()]):null,floor=shown?low():0
    const carried=shown&&settle.grip?inHand():null
    unsettle()
    if(turn){
      // The duel moves, turns and lifts the actor. The export repeats that on its first joint.
      clip.tracks=clip.tracks.filter(k=>!/^(Origin|Root)\./.test(k.name))
      action?.stop();action=mixer.clipAction(clip);action.play();action.paused=true
    }
    action.time=take?Math.min(take[1],clip.duration):t%clip.duration
    mixer.update(0)
    if(shown){
      settle.from=t;settle.ease=take?.12:.2;settle.drop=floor-low();settle.floor=floor-view.scene.matrixWorld.elements[13];settle.carried=carried
      for(const [i,{bone,dp,dq}] of joints.entries()){
        dp.subVectors(shown[i][0],bone.position);dq.copy(bone.quaternion).invert().multiply(shown[i][1])
      }
    }
    const u=(t-settle.from)/settle.ease
    if(u>=1||u<0)return
    const left=1-u*u*(3-2*u),now=low(),held=settle.grip&&inHand()
    // A foot can come down faster than a fixed offset fades. Soles pass from the height they
    // had on screen, above the actor's own root, to the new clip's, and never go below both.
    const ground=soles?now+(settle.floor+view.scene.matrixWorld.elements[13]-now)*left:now+settle.drop*left
    for(const {bone,p,q,dp,dq} of joints){
      p.copy(bone.position);q.copy(bone.quaternion)
      bone.position.addScaledVector(dp,left);bone.quaternion.multiply(turned.identity().slerp(dq,left))
    }
    settle.covered=true
    // Two bent legs meet halfway a little too long. Keep the lower foot on its line.
    if(settle.feet.length)joints[0].bone.position.y+=ground-low()
    if(held){
      const [weapon,hand]=settle.grip,{p,q}=settle.carried
      hand.updateWorldMatrix(true,false)
      const at=new T.Matrix4().compose(held.p.lerp(p,left),held.q.slerp(q,left),new T.Vector3(1,1,1)).premultiply(hand.matrixWorld)
      at.premultiply(weapon.parent.matrixWorld.clone().invert()).decompose(weapon.position,weapon.quaternion,held.p)
    }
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
      if(settle){unsettle();mixer.stopAllAction()}
      action?.stop();action=settle=null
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
    discard(view);view=mixer=clips=action=tier=gait=settle=null;under=[];covered=false;changed(false)
  }
  async function refresh(){
    const next=selected
    if(!next||!listeners.has(refresh))return false
    if(attempt===next)return request?.done||!!view
    if(tier===next&&view){request?.abort();request=null;attempt=next;return true}
    attempt=next
    request?.abort();const controller=request=new AbortController()
    // Standing guests have no fallback rig. Keep the current face until the replacement is decoded.
    if(!standing&&tier==='full'&&next==='lite')clear()
    controller.done=(async()=>{
      try{
        let loaded=next,asset
        try{asset=await readActiveCharacter(id,next,controller.signal,read)}
        catch(error){
          // An actor with no previous body can still enter the scene if just the full export is offline.
          if(controller.signal.aborted||next!=='full'||view)throw error
          loaded='lite';asset=await readActiveCharacter(id,loaded,controller.signal,read)
        }
        if(controller.signal.aborted||next!==selected){discard(asset);return false}
        if(!asset.scene||!asset.animations?.length)throw Error('No scene/animations: '+id)
        clear()
        // The active actor needs the original scene and clips, not GLTFLoader's parser/binary caches.
        view={scene:asset.scene,animations:asset.animations,[bishopLease]:asset[bishopLease]};tier=loaded;mixer=new T.AnimationMixer(asset.scene)
        clips=new Map(asset.animations.map(c=>[c.name,c]))
        asset.scene.name='Cast '+id+' '+tier;asset.scene.userData.cast={id,tier}
        const enemy=/^(lord|court)_/.test(id)
        if(enemy&&!asset[bishopLease])joinSkins(asset.scene)
        const materials=new Set()
        asset.scene.traverse(o=>{if(o.isMesh){
          o.layers.enable(2);o.frustumCulled=false
          if(enemy&&o.isSkinnedMesh&&!o.morphTargetInfluences)boundSkin(o)
          o.castShadow=!o.material.transparent;o.receiveShadow=true
          for(const mat of [].concat(o.material))materials.add(mat)
        }})
        for(const m of materials)material(m)
        host.add(asset.scene);asset.scene.visible=shown;sample(...last);changed(shown)
        return true
      }catch(e){if(!controller.signal.aborted)console.warn('Character model '+id+' ('+next+'):',e);return false}
      finally{
        if(request===controller){
          request=null
          if(standing)attempt=tier // A failed selection can be requested again.
        }
      }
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
    refresh,sample,play,stride,get tier(){return tier},get scene(){return view?.scene},has(name){return !!clips?.has(name)}
  }
}
export const gaitClip=speed=>speed>2.6?'Run':speed>.08?'Walk':'Idle'
// Fujino's assist. Practice characters: dist/card-motions.js.
export const assistClip=move=>move==='rise'?'Rise':/sweep|wheel|spin/.test(move)?'Sweep':'Cleave'
