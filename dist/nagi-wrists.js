import * as T from './vendor/three.js'

// 月下铃兰 has two branches below Arm. Hand carries both the blade and the
// palm while Swing carries the sleeve and forearm. The baked poses meet at
// the wrist, but independently easing their local rotations breaks that fit.
// Only the skin helpers move here. play() restores them with the other joints.
export function nagiWrists(scene){
  const arms=['Right','Left'].map(side=>{
    const get=n=>scene.getObjectByName(side+n)
    const swing=get('Swing'),radius=get('Radius'),flex=get('Flex'),hand=get('Hand')
    const carpal=get('Carpal'),mid=get('CarpalMid'),base=get('CarpalBase')
    return {swing,radius,flex,hand,carpal,mid,base,lastSwing:new T.Quaternion(),lastFore:new T.Quaternion()}
  })
  const wrist=new T.Vector3(),axis=new T.Vector3(),goal=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3()
  const fore=new T.Quaternion(),turn=new T.Quaternion(),palm=new T.Quaternion(),bend=new T.Quaternion(),part=new T.Quaternion()
  let last=0
  return (u,returning)=>{
    // During the return allow one revolution over the ease, independent of frame rate.
    const step=2*Math.PI*Math.max(0,u-last)
    last=u
    for(const {swing,radius,flex,hand,carpal,mid,base,lastSwing,lastFore} of arms){
      // Flex takes half the elbow bend. Lite parents Radius to Flex, Full does the reverse.
      const lite=radius.parent===flex,elbow=lite?flex.position:radius.position
      if(!u){
        lastSwing.copy(swing.quaternion)
        lastFore.copy(radius.quaternion)
        if(lite)lastFore.premultiply(flex.quaternion)
        continue
      }
      // Palm centre and orientation in the upper arm's frame, measured from the sleeve.
      wrist.setScalar(0);palm.identity()
      for(let n=carpal;n!==swing.parent;n=n.parent){
        wrist.applyQuaternion(n.quaternion).add(n.position)
        palm.premultiply(n.quaternion)
      }
      wrist.sub(swing.position)
      part.copy(flex.quaternion)
      if(!lite)part.invert()
      if(returning){
        // The hand crosses the shoulder on the way home. Keep the elbow's bend plane.
        fore.copy(part).multiply(part)
        goal.copy(hand.position).applyQuaternion(fore)
      }else{
        // For a cut use the palm's authored roll. Each carpal ring spans a third of it.
        fore.copy(swing.quaternion).invert().multiply(palm).multiply(mid.quaternion).multiply(base.quaternion).multiply(base.quaternion)
        goal.copy(wrist).applyQuaternion(turn.copy(swing.quaternion).invert())
      }
      // Fit the two lengths, then aim the whole arm at the unchanged wrist.
      const upper=elbow.length(),lower=hand.position.length()
      const along=(wrist.lengthSq()-lower*lower-upper*upper)/(2*upper)
      axis.copy(elbow).normalize()
      goal.addScaledVector(axis,-axis.dot(goal))
      goal.setLength(Math.sqrt(Math.max(0,lower*lower-along*along))).addScaledVector(axis,along)
      from.copy(hand.position).applyQuaternion(fore).normalize()
      fore.premultiply(turn.setFromUnitVectors(from,goal.normalize()))
      if(returning)fore.copy(lastFore.rotateTowards(fore,step))
      goal.copy(hand.position).applyQuaternion(fore).add(elbow).applyQuaternion(swing.quaternion)
      swing.quaternion.premultiply(turn.setFromUnitVectors(goal.normalize(),to.copy(wrist).normalize()))
      if(returning){
        // Let the sliding shoulder socket take up the difference while the bend catches up.
        swing.quaternion.copy(lastSwing.rotateTowards(swing.quaternion,step))
        goal.copy(hand.position).applyQuaternion(fore).add(elbow).applyQuaternion(swing.quaternion)
        swing.position.add(wrist).sub(goal)
      }
      bend.copy(palm).invert().multiply(swing.quaternion).multiply(fore)
      if(returning){
        // Carry the grip roll through the turn. Only align the ring centres, which
        // lie about (±18,46,-9) mm above the joint on both meshes.
        axis.set(.4*Math.sign(hand.position.x),-1,.2).normalize()
        from.copy(axis).applyQuaternion(base.quaternion).applyQuaternion(mid.quaternion)
        turn.setFromUnitVectors(from,to.copy(axis).applyQuaternion(bend))
        turn.slerp(bend.identity(),1-Math.min(1,u*10,(1-u)*10)/3)
        carpal.quaternion.multiply(turn)
        mid.quaternion.premultiply(turn)
        bend.copy(mid.quaternion).invert().multiply(turn).multiply(mid.quaternion)
        base.quaternion.premultiply(bend)
      }else{
        mid.quaternion.identity().slerp(bend,1/3)
        base.quaternion.copy(mid.quaternion)
      }
      // Share only the change in direction with Flex, avoiding a half-turn
      // of the elbow skin when a rolling forearm passes 180 degrees.
      from.copy(hand.position).applyQuaternion(part).applyQuaternion(part).normalize()
      to.copy(hand.position).applyQuaternion(fore).normalize()
      part.premultiply(turn.setFromUnitVectors(from,to).slerp(bend.identity(),.5))
      if(lite){
        flex.quaternion.copy(part)
        radius.quaternion.copy(part).invert().multiply(fore)
      }else{
        radius.quaternion.copy(fore)
        flex.quaternion.copy(fore).invert().multiply(part)
      }
    }
  }
}
