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
  if(id==='sosuke')actor.prepareBurst=async signal=>(await import('./sosuke-gale.js')).galeBurst(skin,signal)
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
        const joints=['R_arm','R_elbow','R_hand','ReverseSand','L_hand','L_arm','L_elbow'].map(name=>scene.getObjectByName(name))
        poses.set(scene,{ring:scene.getObjectByName('Outer'),joints,saved:joints.map(b=>b.quaternion.clone())})
      }
      const pose=poses.get(scene),[arm,elbow,right,staff,left,leftArm,leftElbow]=pose.joints
      pose.joints.forEach((bone,i)=>pose.saved[i].copy(bone.quaternion));pose.applied=true
      holdStaff(arm,elbow,right,staff)
      const c=p.castAction
      // Art-direct the two prism accents on the actual event clock. Fade out
      // before the next gesture, not at a sampled frame or camera boundary.
      const beat=c&&!c.magic?(c.id==='arts_prism_5'?c.hits?.[1]?.at:c.id==='arts_prism_1'?c.hits?.[0]?.at:undefined):undefined
      const phase=beat!=null?(c.age-beat)/c.span:-1
      const stroke=T.MathUtils.smoothstep(phase,-.10,0)*(1-T.MathUtils.smoothstep(phase,.06,.23))
      if(stroke&&c.id==='arts_prism_1')leadStaff(scene,arm,elbow,right,staff,stroke)
      // Unfold the pointing hand, fading out as the fingers reach the dial.
      const palm=new T.Vector3(0,-1,0).applyQuaternion(left.quaternion),fore=left.position.clone().normalize()
      const bend=fore.angleTo(palm)
      if(bend<=pointingLimit&&!(stroke&&c.id==='arts_prism_5'))return
      const gap=left.getWorldPosition(new T.Vector3()).distanceTo(pose.ring.getWorldPosition(new T.Vector3()))
      if(bend>pointingLimit){
        const amount=(1-pointingLimit/bend)*T.MathUtils.smoothstep(gap,.18,.24)
        left.quaternion.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(palm,fore),amount))
      }
      // The open hand can reach: lower and advance the elbow, then steer the
      // forearm toward the authored palm. Near the dial the fingers stay put.
      if(stroke&&c.id==='arts_prism_5'&&gap>.30)
        leadFree(scene,leftArm,leftElbow,left,stroke*T.MathUtils.smoothstep(gap,.30,.42))
    }
    // Work in upper-arm space. Roll the closed palm about the cylindrical grip
    // and counter-rotate the staff so the rings and pointer keep their path.
    function holdStaff(arm,elbow,hand,staff){
      const fore=hand.position.clone().normalize().applyQuaternion(hand.quaternion.clone().invert())
      const excess=Math.acos(T.MathUtils.clamp(-fore.y,-1,1))-gripLimit
      if(excess<=0)return
      // Blend the direction of the roll as the forearm crosses the grip.
      const roll=T.MathUtils.clamp(3*fore.x+.5,-1,1)*Math.min(excess*1.4,.87)
      fitGrip(arm,elbow,hand,staff,roll,0)
    }
    function leadFree(scene,arm,elbow,hand,stroke){
      const basis=scene.getWorldQuaternion(new T.Quaternion())
      const a=arm.getWorldQuaternion(new T.Quaternion()),e=elbow.getWorldQuaternion(new T.Quaternion()),h=hand.getWorldQuaternion(new T.Quaternion())
      const f=hand.position.clone().normalize().applyQuaternion(e),p=new T.Vector3(0,-1,0).applyQuaternion(h)
      const high=f.clone().sub(p).dot(new T.Vector3(0,1,0).applyQuaternion(basis))
      const weight=stroke*T.MathUtils.smoothstep(high,.18,.68)*T.MathUtils.smoothstep(f.angleTo(p),.45,.92)
      if(!weight)return
      const upper=elbow.position.clone().normalize().applyQuaternion(a)
      const goal=upper.clone().addScaledVector(new T.Vector3(0,-.09,.14).applyQuaternion(basis),weight).normalize()
      const shoulder=new T.Quaternion().setFromUnitVectors(upper,goal).multiply(a)
      const forearm=new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(f,p),.40*weight).multiply(e)
      arm.quaternion.copy(arm.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(shoulder))
      elbow.quaternion.copy(shoulder.invert().multiply(forearm))
      hand.quaternion.copy(forearm.invert().multiply(h))
    }
    function leadStaff(scene,arm,elbow,hand,staff,stroke){
      const f=hand.position.clone().normalize().applyQuaternion(elbow.quaternion)
      const h=elbow.quaternion.clone().multiply(hand.quaternion),p=new T.Vector3(0,-1,0).applyQuaternion(h)
      // Only help the high forearm. Once it sweeps down past the ribs its
      // authored elbow path already clears the torso.
      const up=new T.Vector3(0,1,0).applyQuaternion(scene.getWorldQuaternion(new T.Quaternion())).applyQuaternion(arm.getWorldQuaternion(new T.Quaternion()).invert())
      const weight=stroke*T.MathUtils.smoothstep(f.dot(up),.48,.60)*T.MathUtils.smoothstep(f.angleTo(p),.50,1.00)
      if(!weight)return
      const axis=new T.Vector3(0,1,0).applyQuaternion(staff.quaternion).applyQuaternion(h)
      // Only rotation about the cylindrical grip is free; keep the shaft,
      // rings and dial pointer fixed, including the actual contact frames.
      const roll=.81*weight*axis.dot(p.clone().cross(f))
      fitGrip(arm,elbow,hand,staff,roll,weight)
    }
    function fitGrip(arm,elbow,hand,staff,roll,lead){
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
      if(lead){
        // The wrist is fixed by the grip; swivel the elbow on its two-bone
        // circle toward a straight forearm without snapping its bend side.
        const p=new T.Vector3(0,-1,0).applyQuaternion(palm).applyQuaternion(turn)
        const straight=target.clone().addScaledVector(p,-lower.length()).projectOnPlane(line).normalize()
        pole.applyAxisAngle(line,.53*lead*line.dot(pole.clone().cross(straight)))
      }else pole.applyAxisAngle(line,-.22*Math.max(0,roll))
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
