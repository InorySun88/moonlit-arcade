import * as T from './vendor/three.js'
import {V,clamp,lerp,fade} from './geometry.js'
import {createYinling,weaponArms} from './yinling.js'

// One pose clock for the player and guests. Keep the target's bind lengths,
// face and attachments. Footprints are measured at ground level, in metres.
export function guestMotion(model,sole){
  const driver=createYinling(),{root,footprints}=driver
  const bones={}
  model.traverse(b=>{
    if(b.isBone)bones[b.name.toLowerCase().replaceAll(' ','').replace('shin','knee')]=b
    if(b.isMesh){
      b.frustumCulled=false
      b.castShadow=!b.material.transparent
      b.receiveShadow=true
    }
  })
  const {pelvis,head}=bones
  const torso=['pelvis','spine','ribs','neck','head'].map(name=>[bones[name],root.getObjectByName(name)])
  const source=torso[0][1]
  const legs=['right','left'].map((side,i)=>{
    const [thigh,knee,foot,arm,elbow,hand]=['thigh','knee','foot','arm','elbow','hand'].map(k=>bones[side+k])
    const rest=foot.getWorldPosition(V()),s=i?1:-1
    return {s,arm,elbow,hand,thigh,knee,foot,rest,goal:V(),hip:V(),boot:new T.Quaternion(),
      a:knee.position.length(),b:foot.position.length(),plant:footprints[i]}
  })
  const arms=weaponArms(root,pelvis,legs,1)
  const mixer=new T.AnimationMixer(model)
  mixer.clipAction(model.animations[0]).play()
  root.add(model)
  const axis=V(),bend=V(),upper=new T.Quaternion(),lower=new T.Quaternion(),v=V(),vDirection=V()
  function transfer(t,weight,fighting,ground){
    mixer.setTime(t)
    for(const [joint,from] of torso)joint.quaternion.slerp(from.quaternion,weight)
    pelvis.position.lerp(v.copy(source.position).multiplyScalar(.01),weight)
    let sink=0
    for(const leg of legs){
      const {s,thigh,hip,goal,boot,plant,rest,a,b}=leg
      sole(plant,s,goal,boot,fighting)
      goal.lerp(rest,1-weight)
      if(ground&&weight<1)goal.y+=ground(rest.x*100,rest.z*100)*.01*(1-weight)
      boot.slerp(lower.identity(),1-weight)
      hip.copy(thigh.position).applyQuaternion(pelvis.quaternion).add(pelvis.position)
      const height=Math.sqrt(Math.max(0,(a+b-.0002)**2-(goal.x-hip.x)**2-(goal.z-hip.z)**2))
      sink=Math.max(sink,hip.y-goal.y-height)
    }
    pelvis.position.y-=sink
    for(const {s,thigh,knee,foot,hip,goal,boot,a,b} of legs){
      hip.y-=sink
      axis.subVectors(goal,hip)
      const span=clamp(axis.length(),Math.abs(a-b)+.0001,a+b)
      axis.normalize()
      const along=(a*a-b*b+span*span)/(2*span)
      bend.set(s*.11,0,1).projectOnPlane(axis).normalize().multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(axis,along)
      upper.setFromUnitVectors(v.copy(knee.position).normalize(),vDirection.copy(bend).normalize())
      lower.setFromUnitVectors(v.copy(foot.position).normalize(),axis.multiplyScalar(span).sub(bend).normalize())
      thigh.quaternion.copy(pelvis.quaternion).invert().multiply(upper)
      knee.quaternion.copy(upper).invert().multiply(lower)
      foot.quaternion.copy(lower).invert().multiply(boot)
    }
  }
  let gait=0
  function pose(t,dt,speed,turn,look,tilt,ground,wish){
    const step=driver.pose(t,dt,speed,turn,look,tilt,ground,wish)
    gait=lerp(gait,fade(speed,.035,.55),1-Math.exp(-dt*(speed>.035?15:6)))
    transfer(t,gait,false,ground)
    return step
  }
  function combat(t,p){
    gait=0
    driver.combat(t,p)
    transfer(t,1,true)
  }
  return {root,pose,combat,head,driver,legs,arms,pelvis,get gait(){return gait},get bob(){return driver.bob}}
}
