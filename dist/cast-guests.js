import * as T from './vendor/three.js'
import {characterModel} from './character-model.js'
import {cardMotion,motions} from './card-motions.js'

// Guests without a historical game-body use the existing player's movement, weapon, camera
// and card engine. The imported skin supplies only the third-person performance.
export const newGuests={
  sosuke:{name:'宗介',english:'Sosuke',weapon:'长枪 · 裁风',family:'spear',style:'gale'},
  yayoi:{name:'弥生',english:'Yayoi',weapon:'秘械 · 逆砂',family:'special',style:'clock'},
  yae:{name:'八重',english:'Yae',weapon:'战锤 · 晚钟',family:'hammer'}
}
export function castGuest(hero,id){
  const meta=newGuests[id],holder=new T.Group()
  let live=false,unclaimed=true,stride,newStride
  const skin=characterModel(id,holder,on=>{if(live)hero.rig.visible=!on})
  const actor={...meta,freeOnly:true,portrait:'./art/card_weapon_'+meta.family+'.webp',
    show(){unclaimed=false;live=true;hero.root.add(holder);skin.visible(true);hero.rig.visible=!skin.scene;skin.start()},
    hide(){live=false;skin.stop();stride.stop();holder.removeFromParent();hero.rig.visible=true},
    walk(t,dt,speed){skin.visible(true);stride.walk(t,dt,speed)},
    drawCast(t,p){
      skin.visible(!p.eyeView)
      const c=p.castAction
      skin.play(t,c?cardMotion(id,c,skin.has):null,motions[id].grip)
    }}
  if(id==='yayoi'){
    // The mixer can skip an unchanged key. Restore the authored pose before
    // each blend or fitted walk, and release it when the tier is retired.
    const {drawCast,walk,hide}=actor,poses=new WeakMap()
    // Local -Y follows the knuckles. Leave the smaller authored bends alone.
    const pointingLimit=1.14,gripLimit=1.2
    function restore(){
      const pose=poses.get(skin.scene)
      if(!pose?.applied)return
      pose.joints.forEach((bone,i)=>bone.quaternion.copy(pose.saved[i]))
      pose.applied=false
    }
    actor.walk=(...args)=>{restore();walk(...args)}
    actor.hide=()=>{restore();hide()}
    actor.drawCast=(t,p)=>{
      restore();drawCast(t,p)
      const scene=skin.scene
      if(!scene||p.eyeView)return
      if(!poses.has(scene)){
        const joints=['R_arm','R_elbow','R_hand','ReverseSand','L_hand'].map(name=>scene.getObjectByName(name))
        poses.set(scene,{ring:scene.getObjectByName('Outer'),joints,saved:joints.map(b=>b.quaternion.clone())})
      }
      const pose=poses.get(scene),[arm,elbow,right,staff,left]=pose.joints
      pose.joints.forEach((bone,i)=>pose.saved[i].copy(bone.quaternion));pose.applied=true
      holdStaff(arm,elbow,right,staff)
      // Unfold the pointing hand, fading out as the fingers reach the dial.
      const palm=new T.Vector3(0,-1,0).applyQuaternion(left.quaternion),fore=left.position.clone().normalize()
      const bend=fore.angleTo(palm)
      if(bend<=pointingLimit)return
      const gap=left.getWorldPosition(new T.Vector3()).distanceTo(pose.ring.getWorldPosition(new T.Vector3()))
      const amount=(1-pointingLimit/bend)*T.MathUtils.smoothstep(gap,.18,.24)
      left.quaternion.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(palm,fore),amount))
    }
    // Work in upper-arm space. Roll the closed palm about the cylindrical grip
    // and counter-rotate the staff so the rings and pointer keep their path.
    function holdStaff(arm,elbow,hand,staff){
      const fore=hand.position.clone().normalize().applyQuaternion(hand.quaternion.clone().invert())
      const excess=Math.acos(T.MathUtils.clamp(-fore.y,-1,1))-gripLimit
      if(excess<=0)return
      // Blend the direction of the roll as the forearm crosses the grip.
      const roll=T.MathUtils.clamp(3*fore.x+.5,-1,1)*Math.min(excess*1.4,.87)
      const lower=hand.position.clone().applyQuaternion(elbow.quaternion)
      const wrist=elbow.position.clone().add(lower)
      const palm=elbow.quaternion.clone().multiply(hand.quaternion)
      const axis=new T.Vector3(0,1,0).applyQuaternion(staff.quaternion).applyQuaternion(palm).normalize()
      const turn=new T.Quaternion().setFromAxisAngle(axis,roll)
      const grip=staff.position.clone().applyQuaternion(palm)
      const target=wrist.clone().add(grip).sub(grip.applyQuaternion(turn))

      // Preserve both bone lengths and the original side of the elbow bend.
      const length=target.length(),upper=elbow.position.length()
      const along=(upper*upper-lower.lengthSq()+length*length)/(2*length)
      if(Math.abs(along)>=upper)return
      const line=target.clone().normalize()
      const pole=elbow.position.clone().projectOnPlane(wrist).projectOnPlane(line).normalize()
      pole.applyAxisAngle(line,-.22*Math.max(0,roll))
      const joint=pole.multiplyScalar(Math.sqrt(upper*upper-along*along)).addScaledVector(line,along)
      const swing=new T.Quaternion().setFromUnitVectors(elbow.position.clone().normalize(),joint.clone().normalize())
      const follow=new T.Quaternion().setFromUnitVectors(lower.normalize(),target.sub(joint).normalize())
      arm.quaternion.multiply(swing)
      const forearm=elbow.quaternion.clone().premultiply(follow)
      elbow.quaternion.copy(forearm).premultiply(swing.invert())
      hand.quaternion.copy(palm).premultiply(turn).premultiply(forearm.invert())
      staff.rotateY(-roll)
    }
    const rewind=skin.enablePracticeRetry()
    actor.retryPracticeVisual=()=>{
      if(!live||holder.parent!==hero.root||skin.scene?.parent!==holder||!rewind())return false
      poses.delete(skin.scene)
      stride.stop();stride=newStride() // a fitted walk also remembers the old step
      skin.visible(true);hero.rig.visible=false
      return true
    }
  }
  // Before show(), the picker alone owns this off-scene preview. On cancel,
  // unsubscribe immediately; characterModel also disposes a late GLTF parse.
  const ready=Promise.all([skin.start(),import('./locomotion.js')]).then(([ok,{dress,gaits}])=>{
    newStride=()=>dress(skin,hero,gaits[id]);stride=newStride()
    if(!ok){if(unclaimed)skin.stop();throw Error('Guest model unavailable: '+id)}
    return {id,avatar:hero,actor}
  })
  return {ready,discard(){
    if(!unclaimed)return false
    unclaimed=false;skin.stop();return true
  }}
}
