import * as T from './vendor/three.js'
import {V,cos,sin,clamp,fade} from './geometry.js'

// Sample the active player's walk or combat pose once. An NPC can use the same
// joint names as Yinling or put a matching name in its bone's userData.motion.
// Source distances are centimetres. A guest rig and its boot profile use metres.
export function npcMotion(hero,model,standingHeight,sole){
  const links=[],bones={}
  model.traverse(b=>{
    if(!b.isBone)return
    const key=b.userData.motion||b.name,from=hero.rig.getObjectByName(key)
    if(!from)return
    bones[key]=b
    if(!/ (thigh|shin|foot)$/.test(key))links.push({b,from})
  })
  const pelvis=bones.pelvis,source=hero.rig.getObjectByName('pelvis')
  const legs=['right','left'].map((side,i)=>{
    const bone=k=>bones[side+' '+k],thigh=bone('thigh'),shin=bone('shin'),foot=bone('foot')
    const upper=shin.position.length(),lower=foot.position.length()
    return {mark:hero.footprints[i],thigh,shin,foot,upper,lower,reach:upper+lower-.0002,
      hip:V(),ankle:V(),a:shin.position.clone().normalize(),b:foot.position.clone().normalize()}
  })
  const axis=V(),pole=V(),knee=V(),goal=V(),q=new T.Quaternion(),e=new T.Euler()
  function pose(stride=1){
    model.position.setScalar(0);model.quaternion.identity()
    for(const {b,from} of links)b.quaternion.copy(from.quaternion)
    pelvis.position.copy(source.position).multiplyScalar(.01*stride)
    pelvis.position.y+=standingHeight-.99*stride
    // Lower the shared pelvis if either planted foot would otherwise float.
    let drop=0
    for(const {mark,hip,ankle,thigh,reach} of legs){
      const {x,z,lift,pitch}=mark
      hip.copy(thigh.position).applyQuaternion(pelvis.quaternion).add(pelvis.position)
      ankle.set(x*.01*stride,lift*.01+sole(pitch),z*.01*stride)
      const span=reach*reach-(ankle.x-hip.x)**2-(ankle.z-hip.z)**2
      if(lift<7)drop=Math.max(drop,(hip.y-ankle.y-Math.sqrt(Math.max(0,span)))*fade(lift,7,0))
    }
    drop=Math.min(drop,.12)
    pelvis.position.y-=drop
    for(const {mark,hip,ankle,a,b,thigh,shin,foot,upper,lower,reach} of legs){
      hip.y-=drop
      axis.subVectors(ankle,hip)
      const d=clamp(axis.length(),Math.abs(upper-lower)+.0001,reach)
      axis.normalize()
      const h=(upper*upper-lower*lower+d*d)/(2*d)
      pole.set(sin(mark.yaw),0,cos(mark.yaw))
      pole.addScaledVector(axis,-pole.dot(axis)).normalize()
      knee.copy(axis).multiplyScalar(h).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-h*h)))
      goal.copy(axis).multiplyScalar(d).sub(knee).normalize()
      thigh.quaternion.copy(pelvis.quaternion).invert().multiply(q.setFromUnitVectors(a,knee.normalize()))
      shin.quaternion.copy(q).invert().multiply(q.setFromUnitVectors(b,goal))
      foot.quaternion.copy(q).invert().multiply(q.setFromEuler(e.set(mark.pitch,mark.yaw,0,'YXZ')))
    }
  }
  // Weapon IK is local. Only then bank or somersault the solved figure about its own hips.
  function bank(){
    model.quaternion.copy(hero.rig.quaternion)
    model.position.copy(pelvis.position).sub(goal.copy(pelvis.position).applyQuaternion(model.quaternion))
  }
  return {bones,pose,bank}
}
