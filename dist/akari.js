import * as T from './vendor/three.js'
import {V,PI,sin,cos,fade,lerp,clamp} from './geometry.js'
import {weaponArms,daggerBeat} from './yinling.js'
import {characterModel,modelTier} from './character-model.js'
import {cardMotion,motions} from './card-motions.js'
import {wear,dress,gaits} from './locomotion.js'
import {nagiTravel} from './nagi-travel.js'

export async function loadAkari(hero){
  const r=await fetch('./art/akari.bin')
  if(!r.ok)throw Error(r.status)
  const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
  return akari(hero,await new T.ObjectLoader().parseAsync(data))
}

const quat=()=>new T.Quaternion()
const frame=(x,y)=>quat().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y)))
// Only the cuts that depart from right/left alternation. B is a simultaneous cut.
// First-person wrists and both trails share these offsets. The duel still owns every hit.
const contacts={weapon_daggers:'LR',arts_twilight_3:'B',arts_sleight_3:'B',arts_sleight_4:'LRR',arts_swarm_1:'RLRB',arts_twilight_8:'B'}

export function akari(hero,model,gait=gaits.akari){
  const motion=wear(hero,model,gait),bones=motion.bones,hips=bones.pelvis
  const face=[],fingers=[],body=[]
  model.traverse(o=>{
    if(!o.isMesh)return
    o.frustumCulled=false;o.castShadow=o.receiveShadow=true
    o.layers.enable(2)
    if(!o.userData.viewArms)body.push(o)
    if(o.morphTargetDictionary?.Blink===0)face.push(o)
    if(o.morphTargetDictionary?.Relaxed===0)fingers.push(o)
  })
  model.updateMatrixWorld(true)
  const arms=['right','left'].map((side,i)=>{
    const s=i?1:-1,find=k=>bones[side+' '+k]
    const arm=find('arm'),elbow=find('elbow'),hand=find('hand'),blade=model.getObjectByName(i?'Yunagi':'Asanagi')
    const prefix=i?'Left':'Right',clav=model.getObjectByName(prefix+'Clavicle'),fold=model.getObjectByName(prefix+'Fold')
    // Mirror the actual scabbard axis, measured from the pelvis, not from the wrist.
    const mouth=V(s*.1746,.0669,-.0463),out=V(-s*.177,.731,.662).normalize()
    const normal=V(0,-out.z,out.y).normalize()
    const sheathed=frame(V().crossVectors(out,normal).multiplyScalar(s),out.clone().negate())
    const seat=mouth.addScaledVector(out,.054)
    const hold=blade.position.clone(),bind=blade.quaternion.clone()
    return {s,arm,elbow,hand,clav,fold,blade,hold,bind,seat,out,sheathed,
      guard:blade.getWorldPosition(V()),ready:hand.getWorldQuaternion(quat()),
      rest:frame(V(0,s,0),V(0,0,-1)),
      tail:find('tail'),wave:model.getObjectByName(prefix+'Wave'),tassel:model.getObjectByName(prefix+'Tassel')}
  })
  const {wrist,wristAt,reachHand}=weaponArms(hero.root,hips,arms,1)
  const offset=V(),pole=V(),aim=V(),euler=new T.Euler(),q=quat(),identity=quat()
  const mixer=new T.AnimationMixer(model),clip=model.animations[0]
  const flourish=mixer.clipAction(clip).setLoop(T.LoopOnce,1)
  let ready=0,gestureTime=null
  // The first-person rig uses the same rigid steel and grip dimensions as the visible tier.
  const skin=characterModel('akari',hero.root,on=>{
    model.visible=!on
    for(const a of arms){
      const socket=skin.scene?.getObjectByName(a.blade.name)
      if(socket===a.socket)continue
      a.steel?.removeFromParent()
      a.socket=socket
      a.steel=socket?.getObjectByName(a.blade.name+'Steel')?.clone()
      for(const part of a.blade.children)part.visible=!a.steel
      if(a.steel)a.blade.add(a.steel)
    }
  }),stride=dress(skin,hero,gait,motion,nagiTravel)
  const rewind=skin.enablePracticeRetry()
  function attach(a,held){
    const {blade,hand,hold,bind,seat,sheathed}=a
    const parent=held?hand:hips
    if(blade.parent===parent)return
    parent.add(blade)
    blade.position.copy(held?hold:seat)
    blade.quaternion.copy(held?bind:sheathed)
  }
  // The fingers close while the blades are still seated. Withdraw along the two
  // channels, then roll the wrists into the high / low reverse guard.
  function draw(a,t){
    const {s,clav}=a
    const close=fade(t,0,.21),pull=fade(t,.21,.57),raise=fade(t,.53,1)
    attach(a,t>=.21)
    if(!close)return
    const spread=sin(PI*raise)
    clav.rotation.y=-s*.14*raise
    wrist.copy(hips.quaternion).multiply(a.sheathed).multiply(q.copy(a.bind).invert()).slerp(a.ready,raise)
    wristAt.copy(a.seat).addScaledVector(a.out,.322*pull).applyQuaternion(hips.quaternion).add(hips.position)
    offset.copy(a.guard)
    offset.y+=hips.position.y-.882
    offset.z+=hips.position.z
    wristAt.lerp(offset,raise)
    wristAt.x+=s*.163*spread;wristAt.z+=.155*spread
    wristAt.sub(offset.copy(a.hold).applyQuaternion(wrist))
    pole.set(s,lerp(-.51,s<0?.19:-.18,raise),lerp(-1.1,-.38,raise))
    reachHand(a,close,pole)
  }
  // Select this wrist's nearest contact without modifying the shared gesture.
  function wristBeat(g,i,action){
    const order=contacts[action?.id]
    if(!g||!order||!skin.scene)return daggerBeat(g,i,.174)
    let beat=-1
    for(const {step,at} of action.hits){
      const hand=g.single?'B':order[step]??(step%2?'L':'R')
      if(hand==='B'||hand===(i?'L':'R')){
        const delta=action.age-at
        if(Math.abs(delta)<Math.abs(beat))beat=delta
      }
    }
    return daggerBeat({...g,beat},0,.174)
  }
  function strike(a,i,pose){
    const {s,clav}=a,g=pose.motionPose
    const {lead,cut,reach,paired}=wristBeat(g,i,pose.castAction),weight=g?.weight||0
    const power=pose.cast||0,guard=pose.guard||0,wind=pose.wind||0
    const level=g?.move==='wheel'||g?.move==='spin'
    const arc=g?.move==='plunge'?-1:g?.move==='rise'?1:i?-1:1
    const high=arc*(level?.08:.21)
    const up=clamp(aim.y-hips.position.y-.31,-.32,.48)
    const yaw=lerp(i?-.209:.297,-s*(1.78+.39*cut),reach)-s*(weight-reach)*.38
    const tilt=lerp(-.105+s*.46*power+s*.37*guard,s*(high*cut*2.65+up*1.58),lead)
    wrist.setFromEuler(euler.set(0,yaw,tilt,'YXZ')).multiply(a.rest)
    wristAt.copy(a.guard)
    wristAt.x+=s*(.226*weight+.155*power-.118*cut+.046*wind)
    wristAt.y+=hips.position.y-.882+.084*guard+.05*power+high*cut
    wristAt.z+=hips.position.z+.069*guard-.049*power+.047*weight
    // Use the real target in the actor's turning frame. Keep the other knife
    // clear of the striking forearm, including on a paired cross cut.
    offset.set(0,0,-(a.socket||a.blade).userData.tipCm*.01).applyQuaternion(wrist)
    wristAt.lerp(offset.subVectors(aim,offset),reach)
    wristAt.y-=s*weight*.048*(paired?1:1-reach)
    wristAt.sub(offset.copy(a.hold).applyQuaternion(wrist))
    clav.rotation.set(0,-s*(.14+.24*lead),i?0:-.035)
    pole.set(s,lerp(i?-.18:.19,-.32,lead),-.38+.32*lead)
    reachHand(a,1,pole)
  }
  function pose(t,combat,armed,input){
    model.position.setScalar(0);model.quaternion.identity()
    if(combat)motion.fight();else motion.walk(1,input)
    if(combat?.motionPose){
      const w=combat.motionPose.weight
      bones.spine.quaternion.slerp(identity,.34*w)
      bones.ribs.quaternion.slerp(identity,.29*w)
    }
    const closed=fade(ready,.12,.21)
    for(const o of fingers)o.morphTargetInfluences[0]=1-closed
    for(const o of face){
      o.morphTargetInfluences[0]=hero.blink
      o.morphTargetInfluences[1]=.18+.23*(combat?.wind||0)
    }
    for(const [i,a] of arms.entries()){
      const {s,arm,clav,elbow,hand,fold,tail,wave,tassel}=a
      clav.quaternion.identity()
      tail.rotation.z+=s*(.087+.094*ready)
      wave.rotation.z=s*.037*sin(t*3.7)+bones.hair.rotation.z*.43
      tassel.rotation.set(-.072-.42*arm.rotation.x,.067*sin(t*3),s*.064+.23*tail.rotation.z)
      if(armed){
        attach(a,true)
        strike(a,i,combat)
      }else{
        // A lower, open hand clears the belt when walking and reaching back.
        if(combat){
          arm.rotation.set(.06,0,.071*s);elbow.rotation.set(-.32,0,0);hand.rotation.set(.16,.29*s,0)
        }
        arm.rotation.z-=s*.048
        draw(a,ready)
      }
      fold.quaternion.copy(elbow.quaternion).invert().slerp(identity,.5)
    }
    motion.bank()
  }
  function stopFlourish(){
    if(gestureTime===null)return
    flourish.stop();gestureTime=null
  }
  function walk(t,dt,speed){
    if(speed>.02)stopFlourish()
    skin.visible(true)
    if(gestureTime!==null)skin.sample('Butterfly',gestureTime)
    ready=clamp(ready+(gestureTime===null?-1:1)*dt*1.25)
    const input={dt,speed,wish:speed>0?hero.stride.wish:0}
    if(gestureTime===null){pose(t,null,false,input);return stride.walk(t,dt,speed,input)}
    if(ready<1)return pose(t,null,false,input)
    // Start and end the authored flourish in the very same drawn guard.
    if(!gestureTime){pose(t,null,false,input);flourish.reset().play()}
    gestureTime+=dt
    const left=clip.duration-gestureTime
    if(left<=0){stopFlourish();return pose(t,null,false,input)}
    const blend=fade(Math.min(gestureTime,left),0,.32)
    flourish.setEffectiveWeight(blend)
    mixer.setTime(gestureTime)
    // Blending between the narrow and wide stance shortens the boot arc.
    model.position.y=0
    if(blend<1){
      const ankle=Math.min(bones['left foot'].getWorldPosition(offset).y,bones['right foot'].getWorldPosition(offset).y)
      model.position.y=hero.root.position.y+motion.ankle-ankle
    }
  }
  function combat(t,poseData,blade,point,progress){
    stopFlourish()
    ready=progress
    const c=poseData.castAction
    skin.visible(!poseData.eyeView);skin.play(t,c?cardMotion('akari',c,skin.has):null,null,motions.akari.soles)
    for(const mesh of body)mesh.layers[poseData.eyeView?'disable':'enable'](0)
    hero.root.worldToLocal(aim.copy(point))
    pose(t,poseData,ready===1)
    for(const [i,a] of arms.entries()){
      const edge=i?blade.second:blade,socket=a.socket||a.blade
      const knife=poseData.eyeView?a.blade:socket
      knife.updateWorldMatrix(true,false)
      edge.start.set(0,socket.userData.guardCm*.01,0).applyMatrix4(knife.matrixWorld)
      edge.end.set(0,socket.userData.tipCm*.01,0).applyMatrix4(knife.matrixWorld)
    }
  }
  return {model,walk,combat,head:bones.head,family:'daggers',name:'朱里',portrait:'./art/akari.webp',reach:.91,sideStep:.36,
    borrow(c){
      Object.assign(c,{family:'daggers',form:0,heavy:false,ranged:false,pierce:false})
    },
    prepare(){
      if(!modelTier)return true
      // Join a pending tier or retry a failed one. Only an unclaimed preview is hidden.
      if(!model.parent)skin.visible(false)
      return skin.start()
    },
    cancelPreview(){if(!model.parent)skin.stop()},
    show(){
      // Keep the original first-person hand driver available during a tier change.
      model.visible=!modelTier;hero.root.add(model)
      skin.visible(true)
      if(!skin.scene)skin.start()
      hero.rig.visible=false;ready=0
    },
    retryPracticeVisual(){
      if(!model.parent||!rewind())return false
      stopFlourish();stride.stop();ready=0
      skin.visible(true)
      return true
    },
    sheathe(){for(const mesh of body)mesh.layers.enable(0)},
    hide(){stopFlourish();skin.stop();stride.stop();hero.rig.visible=true;model.removeFromParent()},
    previewGesture(t,dt){if(gestureTime===null)return false;walk(t,dt,0);return true},
    flourish(){gestureTime??=0}}
}
