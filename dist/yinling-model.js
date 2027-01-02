import * as T from './vendor/three.js'
import {wear,gaits} from './locomotion.js'
import {createYinling,weaponArms} from './yinling.js'
import {loadFieldModel} from './character-assets.js'
import {at} from './staging.js'

// The playable build serves only dist/. Load field once, and near only on explicit close-ups.
const urls={field:new URL('./art/yinling/Yinling-Field.glb',import.meta.url),
  near:new URL('./art/yinling/Yinling.glb',import.meta.url)}
const fieldClips=['Idle','Walk','Run','Glimpse']
const fieldBones=['Head','Hips','Spine','Chest','Neck','Root_Hair','WaveLock2','BowKnot','HemR6','HemL6',...['Right','Left'].flatMap(side=>['UpLeg','Leg','Foot','Shoulder','Arm','ForeArm','Hand'].map(name=>side+name))]
const fieldModel=(GLTFLoader,load)=>loadFieldModel(GLTFLoader,load,fieldClips,fieldBones)
// Try the smaller lossless gzip before falling back to the field GLB.
async function readPacked(GLTFLoader){
  if(typeof DecompressionStream==='undefined')return
  try{
    const res=await fetch(new URL('./art/yinling/Yinling-Field.glb.gz.1',import.meta.url))
    if(res.ok){
      const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      return await fieldModel(GLTFLoader,loader=>loader.parseAsync(data,''))
    }
  }catch{}
}
export async function readYinling(detail='field'){
  const {GLTFLoader}=await import('./vendor/GLTFLoader.js')
  const packed=detail==='field'&&await readPacked(GLTFLoader)
  // The roster keeps the field asset. Keep its rig and clips, not the parser and its source buffers.
  const {scene,animations}=packed||await(detail==='field'?fieldModel(GLTFLoader,loader=>loader.loadAsync(urls[detail].href)):new GLTFLoader().loadAsync(urls[detail].href))
  return {scene,animations}
}
const nameOf=o=>o.userData.name||o.name
const {clamp,lerp}=T.MathUtils, smooth=T.MathUtils.smoothstep
const armName=/^(Left|Right)(Arm|ForeArm|Hand)$/
// Original shared gait export, still used by the rest of the cast.
export const hairName=/^(nape|hair|ends|lock\.\d|(left|right) (curls|lock\.\d|wisp|ribbon|fringe|sidelock))$/

// The export batches skin and clothing by material, not by arm. An index-only
// first-person pass retains both moving arms without putting the face in front
// of the camera. Skin, morphs and GPU vertex buffers remain shared.
function armSection(mesh){
  const geo=mesh.geometry,idx=geo.index
  const joints=geo.attributes.skinIndex,weights=geo.attributes.skinWeight
  const enabled=mesh.skeleton.bones.map(b=>armName.test(nameOf(b)))
  const arms=new Uint8Array(joints.count)
  for(let i=0;i<arms.length;i++){
    let w=0
    for(let j=0;j<4;j++)if(enabled[joints.getComponent(i,j)])w+=weights.getComponent(i,j)
    arms[i]=w>=.62
  }
  const tris=[]
  for(let i=0;i<idx.count;i+=3){
    const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2)
    if(arms[a]&&arms[b]&&arms[c])tris.push(a,b,c)
  }
  if(!tris.length)return
  const part=new T.BufferGeometry()
  for(const [key,attr] of Object.entries(geo.attributes))part.setAttribute(key,attr)
  part.morphAttributes=geo.morphAttributes;part.morphTargetsRelative=geo.morphTargetsRelative
  part.setIndex(tris)
  const hands=new T.SkinnedMesh(part,mesh.material)
  hands.name='View arms '+nameOf(mesh);hands.userData.firstPersonOnly=true
  hands.bind(mesh.skeleton,mesh.bindMatrix)
  hands.morphTargetInfluences=mesh.morphTargetInfluences
  hands.receiveShadow=true;hands.frustumCulled=false;hands.visible=false
  return hands
}

function modelView(asset,driver){
  const obj=asset.scene,body=[],eyes=[],arms=[]
  const suit=wear(driver,obj,gaits.yinling,{clips:true}),{head}=suit.bones
  const find=name=>obj.getObjectByName(name),right=find('Skin'),left=find('Grip_L')
  // Only the field rig carries equipment. The same hilt follows the active glove in both views.
  const katana=find('CrimsonKatana')?.removeFromParent()
  obj.traverse(o=>{
    if(!o.isMesh)return
    o.frustumCulled=false;o.castShadow=!o.material.transparent;o.receiveShadow=true;o.layers.enable(2)
    body.push(o)
    if(o.morphTargetInfluences)eyes.push(o)
  })
  for(const mesh of body){
    const hand=armSection(mesh)
    if(hand){mesh.parent.add(hand);arms.push(hand)}
  }
  // Local tracks keep the original T bind pose. Start each sample from that pose:
  // card IK and shared locomotion also write these same joints between samples.
  const rest=new Map(),takes=new Map(),q=new T.Quaternion(),v=new T.Vector3()
  for(const clip of asset.animations){
    const attack=obj.userData.attacks?.[clip.name]
    let travel
    const tracks=[]
    for(const track of clip.tracks){
      const {nodeName,propertyName}=T.PropertyBinding.parseTrackName(track.name)
      if(attack&&nodeName==='YinlingRig'&&propertyName==='position'){
        travel=track.createInterpolant()
        continue
      }
      const to=find(nodeName)[propertyName]
      if(!Array.isArray(to)&&!rest.has(to))rest.set(to,to.clone())
      tracks.push({to,sampler:track.createInterpolant(),
        shared:/^(Hips|Spine|Chest|Neck|Head|(Left|Right)(UpLeg|Leg|Foot))$/.test(nodeName)})
    }
    takes.set(clip.name,{id:clip.name.split('#')[0],tracks,duration:clip.duration,attack,travel})
  }
  for(const name of fieldClips)if(!takes.has(name))throw Error('Missing Yinling clip '+name)
  function reset(){
    for(const [to,value] of rest)to.copy(value)
    for(const mesh of eyes)mesh.morphTargetInfluences.fill(0)
    for(const {arm,start} of sockets)arm.position.copy(start)
  }
  function sample(name,time,weight=1,walking=false){
    if(!weight)return
    for(const {to,sampler,shared} of takes.get(name).tracks){
      if(walking&&shared)continue
      const value=sampler.evaluate(time)
      if(Array.isArray(to)){
        for(let i=0;i<to.length;i++)to[i]=lerp(to[i],value[i],weight)
      }else if(weight===1)to.fromArray(value)
      else if(to.isQuaternion)to.slerp(q.fromArray(value),weight)
      else to.lerp(v.fromArray(value),weight)
    }
  }
  // The equipment API works in centimetres. Align each item's hilt to the
  // native WeaponPos socket, including the half turn on the left glove.
  const sockets=suit.legs.map((limb,i)=>{
    const {arm,s}=limb,weapon=find(i?'LeftWeapon':'RightWeapon'),grip=new T.Group()
    grip.rotation.z=-Math.PI/2
    grip.scale.setScalar(.01)
    grip.position.set(s*.0167,.0652,-.0147).applyQuaternion(grip.quaternion)
    weapon.add(grip)
    if(!i&&katana){katana.visible=false;grip.add(katana)}
    const rotation=weapon.parent.quaternion.clone().multiply(grip.quaternion).invert()
    const shift=grip.position.clone().applyQuaternion(weapon.parent.quaternion).add(weapon.parent.position)
    return {limb,arm,start:arm.position.clone(),grip,rotation,shift,from:i?driver.offhand:driver.grip}
  })
  const {wrist,wristAt,reachHand}=weaponArms(obj,suit.pelvis,suit.legs,1)
  const inverse=new T.Quaternion(),wristWorld=new T.Quaternion(),shoulder=new T.Vector3()
  function fromSolver(weight=1,brace=0){
    suit.fight(weight)
    obj.getWorldQuaternion(wristWorld)
    inverse.copy(wristWorld).invert()
    for(const {limb,arm,from,rotation,shift} of sockets){
      from.getWorldQuaternion(wrist).premultiply(inverse).multiply(rotation)
      obj.worldToLocal(from.getWorldPosition(wristAt)).sub(v.copy(shift).applyQuaternion(wrist))
      // Brace behind the curved blade without putting the palm through its edge.
      if(from===driver.offhand)wristAt.z-=.11*brace
      // Let the shoulder follow the far hand when a two-handed card extends
      // past this model's shorter arm. Both grips stay on the same shaft.
      obj.worldToLocal(arm.getWorldPosition(shoulder))
      v.subVectors(wristAt,shoulder)
      const reach=limb.elbow.position.length()+limb.hand.position.length()-.002
      if(v.length()>reach){
        v.setLength(Math.min(.117,v.length()-reach)*weight)
        arm.position.add(v.applyQuaternion(arm.parent.getWorldQuaternion(q).invert().multiply(wristWorld))).clampLength(.086,.166)
      }
      reachHand(limb,weight)
    }
  }
  function morph(mesh,key,value){
    const i=mesh.morphTargetDictionary?.[key]
    if(i!==undefined)mesh.morphTargetInfluences[i]=value
  }
  function expression(){
    const {gaze,expression}=driver.faceState
    for(const mesh of eyes){
      morph(mesh,'Blink',clamp(driver.blink,0,1))
      morph(mesh,'Smile',clamp(expression.x,0,1));morph(mesh,'Resolve',clamp(expression.z,0,1))
      morph(mesh,'Breath',clamp(expression.y,0,1))
      morph(mesh,'Look.L',clamp(-gaze.x/12,0,1));morph(mesh,'Look.R',clamp(gaze.x/12,0,1))
      morph(mesh,'Up',clamp(-gaze.y/10,0,1));morph(mesh,'Down',clamp(gaze.y/10,0,1))
    }
  }
  function gait(t,glimpse){
    reset()
    const at=t%takes.get('Idle').duration
    sample('Idle',at)
    const {look,turn,tilt,stairs}=driver.stride
    head.rotateY(clamp(look*.3+turn*.14,-.48,.48)).rotateX(clamp(tilt*.52,-.45,.45))
    suit.walk(null)
    const {phase,move,run}=suit.clock
    // Keep arms, silver locks and skirt panels in step with the footprints.
    // The shared gait owns the torso and boots, including turns and stair contacts.
    sample('Idle',at,1,true)
    sample('Glimpse',t%14-2,glimpse*(1-move),true)
    sample('Walk',phase*takes.get('Walk').duration,move,true)
    sample('Run',phase*takes.get('Run').duration,move*run*(1-.4*stairs),true)
    if(glimpse)expression()
  }
  // Use the authored strike for staging offsets. The approach, hit clock,
  // camera and effects stay on the card.
  function strikeSteps(c,t,feet){
    const id=c.effect||c.id
    const marks=c.form===5&&c.hits?[...new Set(c.hits.filter(h=>!h.follow).map(h=>h.at))]:c.track?.beats
    if(c.magic||!marks?.length)return feet
    let key=id
    if(c.form>1)key+='#'+c.form
    else if(c.air&&(id==='katana_combo'||id==='arts_sleight_8'))key+='#air'
    else if(id==='katana_lotus_rain'&&marks.length>1)key+='#multi'
    else if(id==='arts_sleight_1'&&marks.length===1)key+='#single'
    else if(id==='arts_sleight_3'&&marks.length>1||id==='arts_sleight_4'&&marks.length>3)key+='#extra'
    const take=takes.get(key)
    if(!take?.travel||c.family!==(take.attack.family??(id.startsWith('katana_')?'katana':'daggers')))return feet
    // Extra hits can share one sweep. Retime only the rig and its travel, never the card.
    const {beats,span=take.duration,warp}=take.attack.variants?.[marks.length]??take.attack
    if(marks.length!==beats.length||Math.abs(span-c.span)>.001||beats.some((h,i)=>Math.abs(h-marks[i])>.001))return feet
    if(warp)t=at(warp,t)
    const [x,y,z]=take.travel.evaluate(t)
    feet.ahead=z;feet.side=-x
    // Keep the pursuit arc across all five hits. The clip only jumps on the last cut.
    if(key!=='katana_combo#air'){
      feet.lift=y;feet.air=feet.vault=clamp(y/.8,0,1)
    }
    feet.turn=feet.flip=feet.roll=0
    if(c.form===5){
      feet.pivot=smooth(t,beats.at(-1),take.duration)
      feet.strikeDraw=take.attack.draw
    }
    feet.strikeClip=key;feet.strikeTime=t
    return feet
  }
  // The field/scene root is owned by arena movement, never by this carry.
  // A new manual cue can briefly consume the last *shown* local skeleton pose.
  // No animation assets, frame timings, or IK target evaluation are changed.
  const bones=[...new Set(body.flatMap(m=>m.skeleton?.bones||[]))]
  const carry=bones.map(b=>({b,p:b.position.clone(),q:b.quaternion.clone(),last:b.quaternion.clone()}))
  let carrySpan=0,carryKey,carryAge=-1
  function clearCarry(){carrySpan=0;carryKey=undefined;carryAge=-1}
  function beginCarry(span){
    clearCarry()
    if(!(span>0))return
    carrySpan=Math.min(span,.125)
    for(const {b,p,q,last} of carry){p.copy(b.position);q.copy(b.quaternion).normalize();last.copy(q)}
  }
  function blendCarry(pose){
    if(!carrySpan)return
    const {key,age}=pose.kata||{}
    // A skipped/replaced cue never applies the old pose to a later action.
    if(key==null||!Number.isFinite(age)||age<0||carryAge>=0&&(carryKey!==key||age<carryAge)||age>=carrySpan)return clearCarry()
    carryKey=key;carryAge=age
    const w=1-smooth(age,0,carrySpan)
    for(const {b,p,q,last} of carry){
      b.position.lerp(p,w)
      const to=b.quaternion.normalize()
      // Choose the short arc on the first sample, then keep its hemisphere
      // continuous. A moving authored target crossing 180° must not reverse
      // the direction of the remaining blend in one frame.
      if(to.dot(last)<0)to.set(-to.x,-to.y,-to.z,-to.w)
      last.copy(to)
      const angle=Math.acos(clamp(q.dot(to),-1,1)),den=Math.sin(angle)
      const a=den>1e-5?Math.sin(w*angle)/den:w,z=den>1e-5?Math.sin((1-w)*angle)/den:1-w
      to.set(a*q.x+z*to.x,a*q.y+z*to.y,a*q.z+z*to.z,a*q.w+z*to.w).normalize()
    }
  }
  function combat(pose){
    reset()
    const {family='katana',feet,kata}=pose
    const key=feet?.strikeClip,take=takes.get(key)
    if(take&&(kata?.clip?.effect||kata?.clip?.id)===take.id){
      const t=feet.strikeTime
      sample(key,t)
      const draw=take.attack.draw
      const cover=draw?1-smooth(t,draw[0],draw[1])+smooth(t,draw[2],draw[3]??take.duration):0
      // The wrist keys include both the grip change and the edge angle.
      pose.trick=family==='katana'?{cover}:null
      pose.offTrick=null
      const gap=sockets[0].grip.parent.getWorldPosition(wristAt).distanceTo(sockets[1].grip.parent.getWorldPosition(shoulder))
      morph(left,'Grip',family==='daggers'?1:1-smooth(gap,.18,.31))
    }else{
      fromSolver(1,family==='katana'&&!feet?.pivot?pose.guard:0)
      morph(left,'Grip',['katana','whip','special'].includes(family)?0:1)
      morph(left,'Sheath',feet?.pivot||0)
    }
    morph(right,'Grip',1)
    expression()
    blendCarry(pose)
  }
  function first(on){
    for(const mesh of body){on?mesh.layers.disable(0):mesh.layers.enable(0);mesh.layers.enable(2)}
    for(const hand of arms){hand.visible=on;hand.layers.set(0)} // reflected pass uses the intact body
  }
  // Play only a real exported one-shot by exact name. A missing clip is not
  // replaced with Idle, Glimpse or a different person's animation.
  function storyClip(name){
    const clip=asset.animations.find(clip=>clip.name===name)
    if(!clip||!(clip.duration>0))return null
    const player=new T.AnimationMixer(obj),once=player.clipAction(clip)
    let finished=false
    player.addEventListener('finished',()=>{finished=true})
    once.setLoop(T.LoopOnce,1);once.clampWhenFinished=true;once.play()
    return {tick(dt,progress){player.update(dt);if(!finished)progress?.(once.time);return finished},stop(){player.stopAllAction();player.uncacheRoot(obj)}}
  }
  return {obj,head,gait,combat,strikeSteps,first,fromSolver,storyClip,beginCarry,clearCarry,grip:sockets[0].grip,offhand:sockets[1].grip}
}

export function playableYinling(field,loadNear=()=>readYinling('near')){
  const driver=createYinling(null),slot=new T.Group()
  slot.name='Yinling playable model';slot.scale.setScalar(100)
  const fieldView=modelView(field,driver)
  driver.rig.add(slot)
  let visit=0,tried=-1
  let current=fieldView,near,request,wantNear=false,first=false,revision=0,idle=0
  slot.add(current.obj)
  function select(v){
    if(current===v)return
    slot.remove(current.obj);current=v;slot.add(v.obj);current.first(first);revision++
    idle=0
  }
  // Free the close-up sheets once she has been out of close-up for
  // three seconds. Their decoded images stay, so the next portrait only uploads them again.
  function restNear(dt){
    if(!near||current===near||idle>=3)return
    idle+=dt
    if(idle<3)return
    const sheets=new Set()
    near.obj.traverse(o=>{if(o.isMesh)for(const map of Object.values(o.material))if(map?.isTexture)sheets.add(map)})
    for(const map of sheets)map.dispose()
  }
  function fetchNear(){
    if(near||request||tried===visit)return
    tried=visit
    request=Promise.resolve().then(loadNear).then(asset=>{
      near=modelView(asset,driver)
      if(wantNear)select(near)
    }).catch(e=>console.warn('银绫近景模型读取失败，保留战斗模型。',e)).finally(()=>{
      request=null
      // A later explicit visit may have started during a failed request.
      if(wantNear&&!near&&tried!==visit)fetchNear()
    })
  }
  function detail(on,explicit=true){
    // A visibility/occlusion edge in draw is not a new player request.
    if(on&&!wantNear&&(explicit||visit===0))visit++
    wantNear=!!on
    if(!wantNear){select(fieldView);return}
    if(near){select(near);return}
    fetchNear() // one in flight and at most one attempt per visit, never one per frame
  }
  return {
    ...driver,strikeSteps:fieldView.strikeSteps,grip:fieldView.grip,offhand:fieldView.offhand,get head(){return current.head},get bob(){return driver.bob},get blink(){return driver.blink},get stride(){return driver.stride},
    get modelRevision(){return revision},get modelLOD(){return current===fieldView?'field':'near'},detail,
    storyClip(name){
      if(!driver.rig.visible)return null
      // Always use the shipped field rig. A portrait-tier download finishing
      // during a scene must not replace the animated model part way through.
      const prior=wantNear,clip=fieldView.storyClip(name)
      if(!clip)return null
      detail(false,false);current.first(false)
      return {tick:clip.tick,stop(){clip.stop();current.first(first);detail(prior,false)}}
    },
    firstPerson(on){if(first!==!!on){first=!!on;current.first(first)}},
    pose(t,dt,speed,turn=0,look=0,tilt=0,ground=null,wish=speed,runReach=1){
      fieldView.clearCarry()
      const step=driver.pose(t,dt,speed,turn,look,tilt,ground,wish,runReach)
      restNear(dt)
      if(!driver.rig.visible)return step // e.g. Akari is borrowing the motion driver
      const glimpse=wantNear&&!wish?smooth(t%14,8,8.4)*(1-smooth(t%14,11.6,12)):0
      current.gait(t,glimpse)
      return step
    },
    // The caller supplies a budget ending before the first actual contact.
    // Capture only if the same field model is live; never blend across actors/tier switches.
    carryCombatPose(span){
      if(current!==fieldView||!driver.rig.visible||!(span>0))return false
      fieldView.beginCarry(span);return true
    },
    clearCombatPose(){fieldView.clearCarry()},
    combat(t,pose){detail(false);restNear(3);driver.combat(t,pose);if(driver.rig.visible)current.combat(pose);else fieldView.clearCarry()},
    pray(t){driver.pray(t);current.fromSolver()},
    climb(t,g){driver.climb(t,g);current.fromSolver()},
    leap(pose){driver.leap(pose);current.fromSolver(pose.weight)}
  }
}
