import * as T from './vendor/three.js'
import {gardenFinish} from './garden-vine.js'
import {boundSkin,joinSkins} from './skin-bounds.js'
import {supply} from './film-files.js'
import {plainCopy,shippedFiles,tierFor,loadFieldModel,standingGuests} from './character-assets.js'

let selected=null
const displayQuality=()=>selected
const listeners=new Set()
// While the opening is being read, its pictures come before the models behind it.
export const behind={}
// The game links a body here before its first frame, while its stand-in is still seen. Bodies
// outside the world skip it.
export const debut={link:null}
const inWorld=o=>{while(o.parent)o=o.parent;return !!o.isScene}
export {selected as modelTier}
export function watchModelQuality(refresh){
  listeners.add(refresh)
  return ()=>listeners.delete(refresh)
}
export function setModelQuality(value,renderer){
  const next=tierFor(value)
  if(next===selected)return
  selected=next
  for(const refresh of [...listeners])refresh(renderer)
}
export function bindModelQuality(select,renderer){
  const sync=()=>setModelQuality(select.value,renderer)
  sync();select.addEventListener('input',sync)
}
// Exact reviewed GLB layouts; attestation covers the JSON (including every view, image and
// extension), not the large BIN. A re-export with a different layout keeps the stock parser.
const roseFull={jsonBytes:1093804,binBytes:20353184,metadataHash:'288681e822e4e17674e8f666ed1d22efaeddab19bcdd1daea9ef77ea829519d8'}
const yaeFull={jsonBytes:344412,binBytes:22069420,metadataHash:'78bcc3a00e56537cab1173c59c00bfc53e898f9076a2117b82978a1ea681794c'}
const fujinoFull={jsonBytes:327804,binBytes:4365564,metadataHash:'6269d51ad55163beb465174bebf9227d84917c381435bd97fcf8e8233a7f34a8'}
// The resident's reviewed Full metadata includes KHR_materials_specular. Three still parses materials.
const juzoFull={jsonBytes:264380,binBytes:21560988,metadataHash:'8fe646a32d47c30d3367f51eac053bd734cb64fd3f1f783eb8dc151be017b098'}
// The packed Tsubaki export has reviewed quantized and sparse accessors, still parsed by Three.
const tsubakiFull={jsonBytes:1803004,binBytes:15626324,metadataHash:'5f1c17b31f7c1375fca93c0d301bb534567d25500b88e53fdc85c204c8b861b4'}
const bishopFull={jsonBytes:775284,binBytes:15709168,metadataHash:'c140c992d9db4a8c1fe72a7c286d1ef19ff732d08b88f610ac1c9f477bc5d885'}
const ziweiFull={jsonBytes:856304,binBytes:15702576,metadataHash:'092c0a6a59c9e867762963a943d0abcafb0050617caedfbb98eeb40542666309'}
// Crescent Court can mount either direct export. The two fingerprints pin different layouts.
const moonbreakerFull={jsonBytes:136160,binBytes:6437736,metadataHash:'5813d361ad372e64838430e7d9f7b3ebc98bdc4d5f2df95fbb7da568d88dd226'}
const moonbreakerLite={jsonBytes:136100,binBytes:2374792,metadataHash:'93bda8faa4229a27356e2e9f9c19f8cfc9b12c5a84c769f40b190643a77e8a45'}
export async function readCharacterModel(id,tier,signal){
  const files=shippedFiles(id,tier),plain=plainCopy(id,tier)
  const required=id==='akari'?['Idle','Walk','Run','Draw','Sheathe','Butterfly','Expressions','Blink','Portrait','Tempest','E01','E02','E03','E04','E05','E06','E07','E08']:
    id==='juzo'?['Carry','Volley','Unarmed','Ready','Expressions','E01','E02','E03','E04','E05','E06','E07','E08']:
    id==='makoto_duel'?['Idle','Run','Cut','Hurt','Plunge','Guard','Fall','Riposte','Break','WingIdle','WingRun','WingCut','WingHurt',
      'Arc','WingGuard','WingFall','Aerial','Eclipse','WingBreak','Ascend']:
    id==='raid_vesperlich'?['Idle','Walk','Run','Rake','StarLance','Syzygy','Guard','Chant','Eclipse','Inversion','Hurt','Recover','Fall']:
    id==='raid_tidemaw'?['Idle','Walk','Run','LashR','LashL','Undertow','Keelhaul','Guard','Gather','Maelstrom','Hurt','Recover','Fall']:
    id==='raid_bellwarden'?['Idle','Walk','Run','DragSlash','Ram','Echo','Guard','Kindle','Tolling','LastBell','Hurt','Recover','Fall']:
    id==='moonbreaker'?['Idle','Walk','Run','Swipe','DoubleRake','Gore','Guard','Roar','Sunder','Hurt','Recover','Fall']:
    id==='raid_rimepyre'?['Idle','Walk','Run','Snap','TwinBite','TailSweep','Guard','Charge','Plunge','Crossfire','Hurt','Recover','Fall']:
    id==='lord_6'?['Idle','Invitation','Recover','Expressions','Kata_aspect_6_18']:
    Object.hasOwn(standingGuests,id)?standingGuests[id].clips:
    plain?['Idle','Walk']:null
  const bones=id==='akari'?['Pelvis','Neck','Head','RightHand','LeftHand','Asanagi','Yunagi','RightHanger','LeftHanger']:
    id==='fujino'?['pelvis','head','right hand','left hand','Lionheart']:
    id==='sakuya'?['Hips','Head','LeftHand','RightHand','RightFoot','LeftFoot']:
    id==='juzo'?['pelvis','head','right hand','left hand','right foot','left foot']:
    id==='makoto_duel'?['Hips','Head','LeftHand','RightHand','Mantle','LeftWing_00','LeftWing_05']:
    id==='raid_vesperlich'?['Waist','Head','Palm_L','Index2_L','Palm_R','Long2_R','Train_3','Meridian','Nova','Ray','Trace3']:
    id==='raid_tidemaw'?['Mantle','Ammonite','Head','Beak','Anchor','Lash_L_15','Lash_R_15','Grasp_L_13','Grasp_R_13','Brace_R_09','Keel_L_09']:
    id==='raid_bellwarden'?['Pelvis','Head','Star','Bell','Clapper','Toll','Blade','SwordTip','Foot_L','Foot_R']:
    id==='moonbreaker'?['Pelvis','Head','Jaw','Paw_R','Paw_L','HindPaw_R','HindPaw_L','Tail6']:
    id==='raid_rimepyre'?['Chest','FrostHead','AshHead','FrostJaw','AshJaw','FrostBreath','AshBreath','Wing_L','Wing_R','Paw_L','Paw_R','Tail13']:
    id==='lord_6'?['Origin','Stem','LeftHand','RightHand','Vine0','Vine40']:undefined
  let owned
  if(tier==='full'){
    if(id==='lord_6'&&files.length===2&&files[0]==='Qiangwei.glb.gz.1'&&files[1]==='Qiangwei.glb.gz.2')owned=roseFull
    else if(id==='yae'&&files.length===2&&files[0]==='Yae.glb.gz.1'&&files[1]==='Yae.glb.gz.2')owned=yaeFull
    else if(id==='fujino'&&files.length===1&&files[0]==='Fujino.glb')owned=fujinoFull
    else if(id==='juzo'&&files.length===1&&files[0]==='Juzo.glb')owned=juzoFull
    else if(id==='lord_2'&&files.length===1&&files[0]==='Bishop.glb')owned=bishopFull
    else if(id==='lord_3'&&files.length===1&&files[0]==='Ziwei.glb')owned=ziweiFull
    else if(id==='tsubaki'&&files.length===2&&files[0]==='Tsubaki.glb.gz.1'&&files[1]==='Tsubaki.glb.gz.2')owned=tsubakiFull
  }
  if(id==='moonbreaker'&&files.length===1){
    if(tier==='full'&&files[0]==='Moonbreaker.glb')owned=moonbreakerFull
    else if(tier==='lite'&&files[0]==='Moonbreaker-Field.glb')owned=moonbreakerLite
  }
  try{return await readFiles(files,signal,required,bones,owned,id)}
  catch(error){
    // A lost or damaged packed copy gets one try at the plain export, unless the actor has moved on.
    if(!plain||files.includes(plain)||signal.aborted||error?.name==='AbortError')throw error
    return readFiles([plain],signal,required,bones)
  }
}
// The Avenue Rider and Chapel Bishop can enter battle before their independent field copies finish loading.
// Only the immutable unfinished transport is shared. Each call gets its own GLTFLoader:
// r169 reads the source header and slices its own BIN, geometry and texture data.
const pendingActorReads=new Map()
function pendingActorBody(url,signal){
  if(signal.aborted)return Promise.reject(signal.reason)
  const key=url.href+'|'+(behind.priority||'auto'),existing=pendingActorReads.get(key)
  const entry=existing||{controller:new AbortController(),waiters:new Set()}
  const result=new Promise((resolve,reject)=>{
    const done=(ok,value)=>{signal.removeEventListener('abort',leave);if(ok)resolve(value);else reject(value)}
    const leave=()=>{
      entry.waiters.delete(done);reject(signal.reason)
      if(!entry.waiters.size&&pendingActorReads.get(key)===entry){pendingActorReads.delete(key);entry.controller.abort()}
    }
    entry.waiters.add(done);signal.addEventListener('abort',leave,{once:true})
  })
  if(!existing){
    pendingActorReads.set(key,entry)
    const finish=(ok,value)=>{
      if(pendingActorReads.get(key)===entry)pendingActorReads.delete(key) // also evict failures and never remove a newer read
      for(const done of entry.waiters)done(ok,value)
      entry.waiters.clear()
    }
    ;(async()=>{
      const res=await fetch(url,{...behind,signal:entry.controller.signal})
      if(!res.ok)throw Error(url.pathname+': '+res.status)
      return {data:await res.arrayBuffer(),direct:!res.redirected&&res.url===url.href}
    })().then(bytes=>finish(true,bytes),error=>finish(false,error))
  }
  return result
}
async function readFiles(paths,signal,required,bones,owned,id){
  const base=new URL('./art/cast/',import.meta.url)
  const shareable=id==='lord_1'&&(paths[0]==='Rider.glb'||paths[0]==='Rider-Field.glb')||
    id==='lord_2'&&(paths[0]==='Bishop.glb'||paths[0]==='Bishop-Field.glb')
  if(paths.length===1&&shareable&&Object.keys(behind).every(k=>k==='priority')){
    // Unknown fetch options (e.g. credentials, headers or integrity) keep the unshared path.
    const [{data,direct},{GLTFLoader}]=await Promise.all([pendingActorBody(new URL(paths[0],base),signal),import('./vendor/GLTFLoader.js')])
    if(signal.aborted)throw signal.reason
    const loader=new GLTFLoader()
    // A redirect or a missing response URL must not opt the Bishop into its reviewed BIN path.
    return direct&&owned===bishopFull?parseReviewedGLB(loader,data,base.href,signal,owned):loader.parseAsync(data,base.href)
  }
  async function part(i){
    const res=await supply(new URL(paths[i],base),{signal,...behind})
    // Each packed response for Yae or Tsubaki must come directly from the reviewed URL.
    if((owned===yaeFull||owned===tsubakiFull)&&(res.redirected||res.url!==new URL(paths[i],base).href))owned=null
    if(!res.ok)throw Error(paths[i]+': '+res.status)
    return res
  }
  const [first,{GLTFLoader}]=await Promise.all([part(0),import('./vendor/GLTFLoader.js')])
  // The reviewed single-file paths require their direct, original response URL.
  if((owned===ziweiFull||owned===bishopFull||id==='moonbreaker')&&(first.redirected||first.url!==new URL(paths[0],base).href))owned=null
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
  // A redirected single-file response is not the registered asset URL.
  if(owned&&paths.length===1&&((first.url&&first.url!==new URL(paths[0],base).href)||(owned===juzoFull&&first.redirected)))owned=null
  const parse=loader=>owned?parseReviewedGLB(loader,data,base.href,signal,owned):loader.parseAsync(data,base.href)
  return required?loadFieldModel(GLTFLoader,parse,required,bones,signal):parse(new GLTFLoader())
}
// r169 first copies the entire embedded BIN, then copies every buffer view out of it.
// Only the opted-in layouts reach this check; a digest failure keeps Three's stock semantics.
async function parseReviewedGLB(loader,data,base,signal,{jsonBytes,binBytes,metadataHash}){
  const start=28+jsonBytes
  const stock=()=>{if(signal.aborted)throw signal.reason;return loader.parseAsync(data,base)}
  if(!(data instanceof ArrayBuffer)||data.byteLength!==start+binBytes||!globalThis.crypto?.subtle)return stock()
  const h=new DataView(data)
  if(h.getUint32(0,true)!==0x46546c67||h.getUint32(4,true)!==2||h.getUint32(8,true)!==data.byteLength||
     h.getUint32(12,true)!==jsonBytes||h.getUint32(16,true)!==0x4e4f534a||
     h.getUint32(start-8,true)!==binBytes||h.getUint32(start-4,true)!==0x004e4942)return stock()
  const metadata=new Uint8Array(data,20,jsonBytes)
  let hash
  try{hash=new Uint8Array(await crypto.subtle.digest('SHA-256',metadata))}catch{return stock()}
  if(signal.aborted)throw signal.reason
  if(Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==metadataHash)return stock()
  const text=new TextDecoder().decode(metadata),json=JSON.parse(text)
  return parseOwnedViews(loader,json,text,base,data,start)
}
// No subarray escapes: a small persistent attribute must not keep the entire GLB alive.
// Each loader is owned by one request. Do not change Three, the loader class, or other actors.
async function parseOwnedViews(loader,json,text,base,source,start){
  let whole
  const plugin=parser=>{
    const binary={
      name:'KHR_binary_glTF',content:text,header:{magic:'glTF',version:2,length:source.byteLength},
      beforeRoot(){parser.extensions[binary.name]=binary},
      get body(){
        // A caller explicitly requesting buffer 0 gets the normal, independently owned BIN.
        if(source){whole=source.slice(start);source=null}
        return whole
      },
      loadBufferView(n){
        const view=json.bufferViews[n],at=view.byteOffset??0,end=at+view.byteLength
        return Promise.resolve(source?source.slice(start+at,start+end):whole.slice(at,end))
      }
    }
    return binary
  }
  loader.register(plugin)
  try{return await loader.parseAsync(json,base)}finally{loader.unregister(plugin)}
}
// Each actor has its own mutable mixer, meshes and skeleton. The HTTP cache can share immutable bytes.
export function discard(asset,district=false){
  const owned=new Set(),images=new Set()
  asset.scene.traverse(o=>{
    if(!district&&o.geometry)owned.add(o.geometry)
    if(o.skeleton)owned.add(o.skeleton)
    for(const mat of [].concat(o.material||[])){
      if(!district)owned.add(mat)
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
// Save the installed model's original local pose, not a second scene or a loader/parser.
// The battle mixer removes root tracks and the shared gait writes bones outside the mixer.
export function practicePose(scene,clips=[]){
  const nodes=[],tracks=clips.map(c=>c.tracks)
  let count=0
  scene.traverse(o=>{nodes.push(o);count+=10+(o.morphTargetInfluences?.length||0)})
  const local=new Float64Array(count)
  let i=0
  for(const o of nodes){
    o.position.toArray(local,i);o.quaternion.toArray(local,i+3);o.scale.toArray(local,i+7);i+=10
    for(const value of o.morphTargetInfluences||[])local[i++]=value
  }
  return ()=>{
    clips.forEach((clip,j)=>{clip.tracks=tracks[j]})
    let i=0
    for(const o of nodes){
      o.position.fromArray(local,i);o.quaternion.fromArray(local,i+3);o.scale.fromArray(local,i+7);i+=10
      const morph=o.morphTargetInfluences
      if(morph)for(let j=0;j<morph.length;j++)morph[j]=local[i++]
    }
  }
}
// The caller owns the gameplay skeleton, hit tests, camera, weapon contacts and the old visual.
// Only the active actor subscribes, and only one visual is mounted. Failed loads keep the fallback.
export function characterModel(id,host,changed=()=>{},material=()=>{},read=readCharacterModel,quality=displayQuality){
  let request,attempt,tier,view,mixer,clips,action,shown=true,last=['Idle',0,null]
  let gait=null,under=[],covered=false // idle, walk and run beneath the shared gait
  let settle=null // between two clips of a card battle
  let joints=null,reeled=[] // the bones that give way when she is struck
  const turned=new T.Quaternion(),boots=new WeakMap()
  let rememberPracticePose=false
  const keepUntilReady=id==='makoto_duel'||id==='moonbreaker'||/^raid_/.test(id)||id==='akari'||id==='lord_6'||id==='juzo'
    ||quality===displayQuality&&Object.hasOwn(standingGuests,id)
  const idle=id==='fujino'?'Lion Oath':'Idle'
  function sample(name,t,progress=null,from=null){
    last[0]=name;last[1]=t;last[2]=progress;last[3]=from
    if(!view)return
    upright()
    if(gait||settle){lift();unsettle();mixer.stopAllAction();gait=settle=action=null}
    const clip=clips.get(name)||clips.get(idle)||view.animations[0]
    if(!clip)return
    if(action?.getClip()!==clip){action?.stop();action=mixer.clipAction(clip);action.play();action.paused=true}
    const duration=clip.duration||1
    action.time=progress===null?(Math.max(0,t)%duration):Math.max(0,Math.min(1,progress))*duration
    // Optional overlap from the actual preceding sample. Keep the transfer local
    // to this pose, so a tier change can replay it and other takes retain full weight.
    const prior=from&&clips.get(from.name)
    if(prior&&prior!==clip&&from.weight>0){
      const layer=mixer.clipAction(prior)
      layer.play();layer.paused=true;layer.time=from.at*prior.duration;layer.weight=from.weight
      action.weight=1-from.weight
      mixer.update(0)
      layer.stop();action.weight=1
    }else mixer.update(0)
  }
  // A temporary mixer must not cancel an active gait, overwrite the last
  // gameplay sample, or leave recoil queued for the next gameplay frame.
  function filmSampler(name){
    const root=view.scene,film=new T.AnimationMixer(root)
    const clip=clips.get(name)||clips.get(idle)||view.animations[0]
    const pose=film.clipAction(clip)
    return {
      scene:root,tier,
      sample(_,time){
        pose.play();pose.paused=true;pose.time=time%clip.duration
        film.update(0)
      },
      reel(...args){
        const live=reeled,parts=joints
        reeled=[]
        try{reel(...args)}finally{reeled=live;joints=parts}
      },
      reset(){pose.stop()}
    }
  }
  // A blow travels up the body: hips and knees give, the back bends, the head comes last. Call it
  // after sample(), every frame it lasts. back, side and twist are radians for the whole trunk, in
  // the frame of the model. A hand that holds no weapon is thrown out.
  function upright(){
    for(const [bone,p,q] of reeled){bone.position.copy(p);bone.quaternion.copy(q)}
    reeled=[]
  }
  function reel(back,side,twist,late=1){
    if(!view)return
    if(!joints||joints.view!==view)joints=limbs()
    const {spine,ribs,neck,head,pelvis}=joints
    if(!spine||!head)return
    const root=view.scene,size=Math.min(1,Math.hypot(back,side)*2.2)
    root.updateWorldMatrix(true,true)
    const frame=root.getWorldQuaternion(new T.Quaternion()),undo=frame.clone().invert(),e=new T.Euler(),r=new T.Quaternion(),up=new T.Quaternion()
    // Turn a bone about the axes of the model, whatever its own axes are.
    const turn=(bone,x,y,z)=>{
      if(!bone)return
      reeled.push([bone,bone.position.clone(),bone.quaternion.clone()])
      bone.parent.getWorldQuaternion(up).premultiply(undo)
      r.setFromEuler(e.set(x,y,z)).premultiply(up.clone().invert()).multiply(up)
      bone.quaternion.premultiply(r);bone.updateWorldMatrix(false,true)
    }
    const bend=.3*size
    turn(pelvis,-.12*back,.2*twist,-.1*side)
    pelvis&&(pelvis.position.y-=.5*bend*bend*joints.leg)
    for(const [thigh,knee,foot] of joints.legs){turn(thigh,-bend+.12*back,-.2*twist,.1*side);turn(knee,2*bend,0,0);turn(foot,-bend,0,0)}
    turn(spine,-.42*back,.4*twist,-.42*side)
    turn(ribs,-.42*back,.4*twist,-.42*side)
    turn(neck,-.3*back*late,-.1*twist,-.2*side*late)
    turn(head,-.42*back*late,-.35*twist*late,-.3*side*late)
    for(const [arm,elbow,s] of joints.free){turn(arm,-.5*size,-.35*size*s,.75*size*s);turn(elbow,-.45*size,0,0)}
  }
  function limbs(){
    const by={},plain=o=>(o.userData.name||o.name).toLowerCase().replace(/[^a-z]/g,'')
    view.scene.traverse(o=>{if(o.isBone)by[plain(o)]??=o})
    const at=o=>o.getWorldPosition(new T.Vector3()),part=(side,...names)=>names.map(n=>by[side+n]||by[side[0]+n]||by[n+side[0]]).find(Boolean)
    view.scene.updateWorldMatrix(true,true)
    const weapon=by.blade||by.spear||by.staff||by.bow,legs=[],free=[]
    for(const [i,side] of ['right','left'].entries()){
      const leg=[part(side,'thigh'),part(side,'knee','shin'),part(side,'foot')],hand=part(side,'hand'),arm=part(side,'arm')
      if(leg.every(Boolean))legs.push(leg)
      if(arm&&hand&&weapon&&at(hand).distanceTo(at(weapon))>.3*view.scene.getWorldScale(new T.Vector3()).x)free.push([arm,part(side,'elbow'),i?1:-1])
    }
    const long=legs.length?at(legs[0][0]).distanceTo(at(legs[0][2])):0,pelvis=by.pelvis
    return {view,spine:by.spine,ribs:by.ribs,neck:by.neck,head:by.head,pelvis,legs,free,
      leg:pelvis?long/pelvis.parent.getWorldScale(new T.Vector3()).y:0}
  }
  // The lower of the two feet: its ankle, or with `soles` the lowest point of the boot itself.
  function low(){
    if(!settle.feet.length)return 0 // floating rig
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
  function stride(t,phase,walk,run,bones,fittings){
    last[0]=idle;last[1]=t;last[2]=null
    if(!view)return
    if(!gait){
      if(settle){unsettle();mixer.stopAllAction()}
      action?.stop();action=settle=null
      // A model may leave out Walk and Run. Its cloth and held arms then stay on the idle.
      under=bones.map(bone=>({bone,p:bone.position.clone(),q:bone.quaternion.clone()}))
      const carry=fittings?.(view.scene,clips,mixer,under)
      const actions=carry?.bodies||[idle,'Walk','Run'].map(name=>{
        if(!clips.has(name))return null
        const a=mixer.clipAction(clips.get(name))
        a.play();a.paused=true;return a
      })
      gait={actions,carry}
    }
    lift()
    gait.carry?.weight(t,walk,run,phase)
    const [still,walking,running]=gait.actions,at=(a,share,time)=>{a.weight=share;a.time=time*a.getClip().duration}
    if(walking)at(walking,walk,phase);else walk=0
    if(running)at(running,run,phase);else run=0
    if(still)at(still,1-walk-run,t/still.getClip().duration%1)
    mixer.update(0)
    for(const {bone,p,q} of under){p.copy(bone.position);q.copy(bone.quaternion)}
    covered=true
    return gait.carry
  }
  function endMotion(){
    mixer.stopAllAction();mixer.uncacheRoot(view.scene)
    action=gait=settle=joints=null;under=[];reeled=[];covered=false
  }
  function clear(district=false){
    if(!view)return
    view.scene.removeFromParent();endMotion()
    discard(view,district);view=mixer=clips=tier=null;changed(false)
  }
  // Only the roster opts in, before its first start(). A real exit or tier replacement
  // drops the snapshot with its view. Failed/fallback/in-flight tiers use normal hide/show.
  function enablePracticeRetry(){
    rememberPracticePose=true
    return ()=>{
      if(!view?.restorePracticePose||request||tier!==quality()||attempt!==tier||!listeners.has(refresh))return false
      endMotion();view.restorePracticePose()
      mixer=new T.AnimationMixer(view.scene);sample(idle,0)
      return true
    }
  }
  async function refresh(renderer){
    const next=quality()
    if(!next||!listeners.has(refresh))return false
    if(attempt===next)return request?.done||!!view
    if(tier===next&&view){request?.abort();request=null;attempt=next;return true}
    attempt=next
    request?.abort();const controller=request=new AbortController()
    // The playing insert needs its model's camera until the new tier takes over.
    const hold=keepUntilReady||id==='sosuke'&&action?.getClip().name==='GaleBurst'
    if(!hold&&tier==='full'&&next==='lite')clear()
    controller.done=(async()=>{
      try{
        let loaded=next,asset
        try{asset=await read(id,next,controller.signal)}
        catch(error){
          // An actor with no previous body can still enter the scene if just the full export is offline.
          if(controller.signal.aborted||next!=='full'||view)throw error
          loaded='lite';asset=await read(id,loaded,controller.signal)
        }
        const cancelled=()=>controller.signal.aborted||next!==quality()
        if(cancelled()){discard(asset);return false}
        if(!asset.scene||!asset.animations?.length)throw Error('No scene/animations: '+id)
        // Batch the large Full atlases while the Lite actor is still visible.
        if(id==='yayoi'&&view&&loaded==='full'&&renderer){
          const maps=new Set(),area=map=>map.image.width*map.image.height
          const pause=()=>new Promise(done=>setTimeout(done,14))
          try{
            asset.scene.traverse(o=>{if(o.material?.map)maps.add(o.material.map)})
            let pixels=0
            for(const map of [...maps].sort((a,b)=>area(b)-area(a))){
              if(pixels&&pixels+area(map)>3300000){
                await pause()
                if(cancelled()){discard(asset);return false}
                pixels=0
              }
              renderer.initTexture(map)
              pixels+=area(map)
            }
            await pause()
            if(cancelled()){discard(asset);return false}
          }catch(error){discard(asset);throw error}
        }
        const first=!view
        clear()
        asset.scene.name='Cast '+id+' '+loaded;asset.scene.userData.cast={id,tier:loaded}
        const enemy=id==='makoto_duel'||id==='moonbreaker'||/^(lord|court|raid)_/.test(id)
        if(enemy)joinSkins(asset.scene)
        const materials=new Set()
        asset.scene.traverse(o=>{if(o.isMesh){
          o.layers.enable(2);o.frustumCulled=false
          if(enemy&&o.isSkinnedMesh&&!o.morphTargetInfluences)boundSkin(o)
          // A shared shadow uniform retains the old petals' ImageBitmap across
          // battles. Keep textured casters' depth materials on the same lifetime.
          if(id==='lord_6'&&o.material.map&&!o.material.transparent){
            const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
            o.customDepthMaterial=depth
            o.material.addEventListener('dispose',()=>depth.dispose())
          }
          o.castShadow=!o.material.transparent;o.receiveShadow=true
          for(const mat of [].concat(o.material))materials.add(mat)
        }})
        for(const m of materials)material(m)
        if(first&&debut.link&&inWorld(host)){
          await debut.link(asset.scene).catch(()=>{})
          if(cancelled()){discard(asset);changed(false);return false}
        }
        // The active actor needs the original scene and clips, not GLTFLoader's parser/binary caches.
        view={scene:asset.scene,animations:asset.animations};tier=loaded;mixer=new T.AnimationMixer(asset.scene)
        const rest=rememberPracticePose?practicePose(view.scene,view.animations):null
        clips=new Map(asset.animations.map(c=>[c.name,c]))
        if(id==='lord_6')gardenFinish(clips)
        host.add(asset.scene);asset.scene.visible=shown
        if(id==='tsubaki')asset.scene.animations=asset.animations
        // The post owns the weapon mixer and its absolute shot clock.
        if(id==='juzo')asset.scene.animations=asset.animations
        else sample(...last)
        changed(shown)
        if(rest)view.restorePracticePose=rest
        return true
      }catch(e){if(!controller.signal.aborted)console.warn('Character model '+id+' ('+next+'):',e);return false}
      finally{
        if(request===controller){
          request=null
          if(hold||id==='fujino')attempt=tier // The field can retry a failed selection without toggling quality.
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
    stop(district=false){listeners.delete(refresh);request?.abort();request=null;attempt=null;clear(district===true)},
    visible(on){on=!!on;if(shown===on)return;shown=on;if(view){view.scene.visible=on;changed(on)}},
    get pending(){return request?.done},
    enablePracticeRetry,refresh,sample,reel,play,stride,filmSampler,
    partnerReactions(stage){
      const wing=stage>=2&&clips?.has('WingIdle')
      return {idle:clips?.get(wing?'WingIdle':idle),hurt:clips?.get(wing?'WingHurt':'Hurt')||clips?.get('Hit')||clips?.get('Stagger')}
    },get tier(){return tier},get scene(){return view?.scene},has(name){return !!clips?.has(name)}
  }
}
export const gaitClip=speed=>speed>2.6?'Run':speed>.08?'Walk':'Idle'
// Fujino's assist. Practice characters: dist/card-motions.js.
export const assistClip=move=>move==='rise'?'Rise':/sweep|wheel|spin/.test(move)?'Sweep':'Cleave'
