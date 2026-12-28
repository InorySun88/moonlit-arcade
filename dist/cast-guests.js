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
    const rewind=skin.enablePracticeRetry()
    actor.retryPracticeVisual=()=>{
      if(!live||holder.parent!==hero.root||skin.scene?.parent!==holder||!rewind())return false
      stride.stop();stride=newStride() // a fitted walk also remembers the old step
      skin.visible(true);hero.rig.visible=false
      return true
    }
  }
  if(id==='yae'){
    // Idle and carry blend the palm and the root-mounted hammer separately.
    // Pivot the shaft from its animated base through Yae's right grip.
    const {walk,drawCast,hide}=actor,grip=new T.Vector3(),axis=new T.Vector3(),turn=new T.Quaternion()
    // The mixer can skip an unchanged key. Restore every visual override first.
    // A tier can unload between two steps without another call to walk.
    const poses=new WeakMap()
    function restore(){
      const pose=poses.get(skin.scene)
      if(!pose)return
      for(const {weights,key,value} of pose.shapes)weights[key]=value
      for(const {joint,q,pos} of pose.joints){joint.quaternion.copy(q);if(pos)joint.position.copy(pos)}
      poses.delete(skin.scene)
    }
    actor.hide=()=>{restore();hide()}
    actor.drawCast=(t,p)=>{
      restore();drawCast(t,p)
      // The mixer carries the hammer with the right hand. Let the left
      // hand leave the cap late and let go early, before the head turns.
      const blend=skin.castWeight
      if(!blend&&!p.castAction)return
      const bones=stride.body?.bones
      if(bones)fitHands(bones,skin.scene.getObjectByName('EveningBell'),blend**2,false,p.castAction)
    }
    actor.walk=(t,dt,speed)=>{
      restore();walk(t,dt,speed)
      const bones=stride.body?.bones,hand=bones?.['right hand'],bell=skin.scene?.getObjectByName('EveningBell')
      if(!hand||!bell)return
      hand.localToWorld(grip.set(.0385,-.0605,0))
      bell.parent.worldToLocal(grip).sub(bell.position).normalize()
      axis.set(0,1,0).applyQuaternion(bell.quaternion)
      bell.quaternion.premultiply(turn.setFromUnitVectors(axis,grip))
      if(stride.gait>=1e-6)fitHands(bones,bell,stride.gait,true)
    }
    function fitHands(bones,bell,blend,walking,cast){
      const joints=[],shapes=[]
      poses.set(skin.scene,{joints,shapes})
      function shape(m,name,value){
        const weights=m.morphTargetInfluences,key=m.morphTargetDictionary[name]
        shapes.push({weights,key,value:weights[key]})
        weights[key]=value
      }
      const open=T.MathUtils.smoothstep(blend,0,.75)
      bell.updateWorldMatrix(true,false)
      // Between Sweep and Crush the mixer rotates the root-mounted shaft and the
      // supporting forearm through different arcs. Share that turn between both
      // hands about the right grip, never at a contact or on the walking track.
      if(cast?.move==='cross'&&cast.hits?.length>=2){
        const t=cast.age,first=cast.hits[0].at,next=cast.hits.find(h=>h.at>first)?.at
        if(t>first&&t<next){
          const near=Math.min(t-first,next-t),l=bones['left hand'],r=bones['right hand'],par=bell.parent
          const worldArm=l.getWorldQuaternion(new T.Quaternion()),worldBell=bell.getWorldQuaternion(new T.Quaternion())
          const axis=new T.Vector3(0,1,0).applyQuaternion(worldBell),aim=new T.Vector3(0,0,1).applyQuaternion(worldArm)
          // The baked grips already agree through the actual hits. Guide just the
          // in-between crossing of the two clips, weighted by their disagreement.
          const w=T.MathUtils.smoothstep(near,.04,.11)*T.MathUtils.smoothstep(axis.angleTo(aim),.08,.60)
          if(w>0){
            joints.push({joint:bell,q:bell.quaternion.clone(),pos:bell.position.clone()})
            const pivot=par.worldToLocal(r.localToWorld(new T.Vector3(.0385,-.0605,0)))
            const frame=par.getWorldQuaternion(new T.Quaternion()).invert().multiply(skin.scene.getWorldQuaternion(new T.Quaternion()))
            const lean=new T.Vector3(-.159,.172,.007),q=new T.Quaternion().setFromAxisAngle(lean.clone().normalize().applyQuaternion(frame),lean.length()*w)
            const pass=new T.Vector3(-.035,-.093,-.033).applyQuaternion(frame).multiplyScalar(w)
            bell.position.sub(pivot).applyQuaternion(q).add(pivot).add(pass);bell.quaternion.premultiply(q);bell.updateWorldMatrix(true,false)
          }
        }
      }
      if(blend)for(const side of ['right','left']){
        const arm=bones[side+' arm'],elbow=bones[side+' elbow'],palm=bones[side+' hand']
        for(const joint of [arm,elbow,palm])joints.push({joint,q:joint.quaternion.clone()})
        fitYaeHand(arm,elbow,palm,bell,side==='left',blend,open,walking)
      }
      // As in Lift, uncurl the fingertips before passing around the shaft.
      const close=T.MathUtils.smoothstep(blend,.76,.95)
      for(const name of ['Complexion',skin.tier==='full'?'Petal':'Satin']){
        const m=skin.scene.getObjectByName(name)
        shape(m,'Rest',1-open);shape(m,'Hook',open-close);shape(m,'Grip.L',close)
      }
      // A high step outpaces the baked skirt. Apply the same lift to all its finishes.
      if(!walking||!hero.stride?.stairs)return
      const knee=grip.copy(bones['right shin'].position).applyQuaternion(bones['right thigh'].quaternion)
      const lift=.6*T.MathUtils.smoothstep(knee.y,-.185,-.057)
      if(lift<=0)return
      skin.scene.traverse(m=>{
        const key=m.morphTargetDictionary?.['Step.R'],weights=m.morphTargetInfluences
        if(key===undefined||weights[key]>=lift)return
        const name=m.material.name
        // Only the full skirt has a separate pearl hem and ribbon.
        if(name!=='Brocatelle'&&name!=='Sateen'&&!(skin.tier==='full'&&(name==='Satin'||name==='Shadow silk')))return
        shape(m,'Step.R',lift)
      })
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

// The two hands close along their local Z axes. Fit each wrist in the original
// upper-arm frame so turning the fingers needn't stretch either arm or change its roll.
function fitYaeHand(arm,elbow,hand,bell,left,blend,open,walking){
  arm.updateWorldMatrix(true,false)
  const relative=new T.Matrix4().copy(arm.matrixWorld).invert().multiply(bell.matrixWorld)
  const shaft=new T.Vector3(0,1,0).transformDirection(relative)
  const palm=elbow.quaternion.clone().multiply(hand.quaternion)
  const offset=new T.Vector3(left?-.0385:.0385,-.0605,0)
  const fore=hand.position.clone().applyQuaternion(elbow.quaternion)
  const goal=offset.clone().applyQuaternion(palm).add(fore).add(elbow.position)
  const facing=new T.Vector3(0,0,1).applyQuaternion(palm)
  const turn=new T.Quaternion().setFromUnitVectors(facing,shaft)
  // Let the open palm turn freely above the cap. Align its bore with the
  // shaft on approach, before the fingers curl.
  const fit=walking?open:T.MathUtils.smoothstep(blend,.45,.78)
  palm.premultiply(left?new T.Quaternion().slerp(turn,fit):turn)
  const base=new T.Vector3().setFromMatrixPosition(relative)
  if(!left)goal.sub(base).projectOnVector(shaft).add(base)
  else{
    // Rest on the cap, swing clear of its 50 mm rim, then approach the
    // 1.041 m carry grip through the open side of the Hook finger shape.
    const side=new T.Vector3(1,0,0).applyQuaternion(palm).projectOnPlane(shaft).normalize()
    const smooth=T.MathUtils.smoothstep,u=Math.min(1,blend/.75),arc=4*u*(1-u)
    // Idle's grip marker is 1.170706 m up the handle and 0.110334 m off its axis.
    // The striking hand slides 15 mm along the handle during a swing.
    const hold=walking?1.041:T.MathUtils.clamp(goal.clone().sub(base).dot(shaft),1.041,1.056)
    // Raise the fingertips over the cap when the shaft sweeps back under them.
    const lift=walking ? .025*arc : Math.min(.10,.4*Math.sqrt(blend))
    const height=T.MathUtils.lerp(1.170706+lift,hold,smooth(blend,.07,.5))
    const reach=(T.MathUtils.lerp(.110334,.056,open)+.05*arc)*(1-smooth(blend,.6,.8))
    goal.sub(base).projectOnPlane(shaft).normalize().lerp(side,smooth(blend,.3,.75)).setLength(reach)
    goal.addScaledVector(shaft,height).add(base)
  }
  // On a high sweep the leading wrist hooks down over the handle. Roll
  // around the fixed grip and lower the elbow as the forearm reaches out.
  let settle=0
  if(!walking&&!left&&blend>.72){
    const height=elbow.position.clone().applyQuaternion(arm.quaternion).y
    const down=new T.Vector3(0,-1,0).applyQuaternion(palm)
    const drop=Math.max(0,-down.clone().applyQuaternion(arm.quaternion).y)
    const twist=fore.clone().normalize().cross(down).dot(shaft)
    const smooth=T.MathUtils.smoothstep
    settle=smooth(blend,.72,.96)*smooth(height,-.09,.06)*smooth(drop*twist,.13,.31)*twist
    if(settle)palm.premultiply(turn.setFromAxisAngle(shaft,-.8*settle))
  }
  goal.sub(offset.applyQuaternion(palm))
  // Turn the bend plane about the line from shoulder to wrist so the
  // elbow can settle without stretching either link or shifting the grip.
  const a=elbow.position.length(),b=fore.length(),d=goal.length()
  const axis=goal.clone().normalize(),along=(d*d+a*a-b*b)/(2*d)
  const joint=elbow.position.clone().projectOnPlane(axis).setLength(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(axis,along)
  if(settle)joint.applyAxisAngle(axis,.18*settle)
  const upper=new T.Quaternion().setFromUnitVectors(elbow.position.clone().normalize(),joint.clone().normalize())
  const lower=new T.Quaternion().setFromUnitVectors(fore.normalize(),goal.sub(joint).normalize())
  arm.quaternion.multiply(upper)
  elbow.quaternion.premultiply(lower).premultiply(upper.invert())
  hand.quaternion.copy(palm).premultiply(upper).premultiply(elbow.quaternion.clone().invert())
}
