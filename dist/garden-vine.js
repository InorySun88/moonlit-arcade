import * as T from './vendor/three.js'

// The editor takes carry their own entrance across the stage. In a duel the
// combatant already follows those steps, so cancel just that local transform.
const bindings=new WeakMap()
export function gardenVine(scene){
  let pose=bindings.get(scene)
  if(pose)return pose
  const origin=scene.getObjectByName('Origin')
  const rings=Array.from({length:41},(_,i)=>scene.getObjectByName('Vine'+i))
  if(!origin||rings.some(o=>!o))return null
  const saved=rings.map(o=>({position:o.position.clone(),rotation:o.quaternion.clone()}))
  const target=new T.Vector3(),shift=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
  const turn=new T.Quaternion()
  let changed=false,fade=null,last='',clock=-1,lastPose=0
  const stem=scene.getObjectByName('Stem')
  // A rise ends with both palms closed on the shaft. A normal joint crossfade
  // separates those contacts. Interpolate the wrist roll in shaft space.
  const shaft=new T.Vector3(0,1,0)
  const grips=['Right','Left'].map((side,i)=>{
    const wrist=scene.getObjectByName(side+'Hand'),fore=wrist.parent,arm=fore.parent
    const palm=new T.Vector3(i?-.015:.015,-.067,.002)
    const hold=()=>{
      const q=arm.quaternion.clone().multiply(fore.quaternion)
      const p=fore.position.clone().applyQuaternion(arm.quaternion).add(arm.position)
      p.add(wrist.position.clone().applyQuaternion(q))
      q.multiply(wrist.quaternion)
      const inv=stem.quaternion.clone().invert()
      p.add(palm.clone().applyQuaternion(q)).sub(stem.position).applyQuaternion(inv)
      // The left glove winds from +30° to -156°. A shortest-path slerp
      // reverses mid-cast at 180°. Interpolate its signed roll about the shaft.
      q.premultiply(inv)
      const roll=Math.atan2(2*(q.w*q.y-q.x*q.z),1-2*(q.y*q.y+q.z*q.z))
      q.premultiply(turn.setFromAxisAngle(shaft,-roll))
      return {p,q,roll}
    }
    const align=(before,after,u)=>{
      const spin=turn.setFromAxisAngle(shaft,T.MathUtils.lerp(before.roll,after.roll,u))
      const aim=stem.quaternion.clone().multiply(spin).multiply(after.q.slerp(before.q,1-u))
      const goal=after.p.lerp(before.p,1-u).applyQuaternion(stem.quaternion).add(stem.position).sub(palm.clone().applyQuaternion(aim))
      // Reach the new wrist with rigid links in the recorded elbow plane.
      const upper=fore.position.clone().applyQuaternion(arm.quaternion)
      const q=arm.quaternion.clone().multiply(fore.quaternion)
      const lower=wrist.position.clone().applyQuaternion(q)
      const reach=goal.sub(arm.position),d=reach.length(),axis=reach.clone().normalize()
      const along=(d*d+upper.lengthSq()-lower.lengthSq())/(2*d)
      const normal=upper.clone().addScaledVector(axis,-upper.dot(axis)).normalize()
      const elbow=normal.multiplyScalar(Math.sqrt(Math.max(0,upper.lengthSq()-along*along))).addScaledVector(axis,along)
      q.premultiply(turn.setFromUnitVectors(lower.normalize(),reach.sub(elbow).normalize()))
      arm.quaternion.premultiply(turn.setFromUnitVectors(upper.normalize(),elbow.normalize()))
      fore.quaternion.copy(arm.quaternion).invert().multiply(q)
      wrist.quaternion.copy(q.invert()).multiply(aim)
    }
    return {hold,align}
  })
  let tips
  const roots=scene.getObjectByName('Qiangwei_Roots')
  function ground(){
    if(!roots)return
    if(!tips){
      tips=[]
      const p=roots.geometry.attributes.position
      for(let i=0;i<p.count;i++)if(p.getY(i)<.002)tips.push(i)
    }
    scene.updateWorldMatrix(true,false)
    origin.updateMatrixWorld(true);roots.updateMatrixWorld(true)
    let y=Infinity
    for(const i of tips)y=Math.min(y,roots.getVertexPosition(i,a).y)
    origin.position.y+=Math.max(0,.0006-y)
  }
  function bridge(t,duration){
    const parts=[]
    scene.traverse(o=>{
      if(o.isBone)parts.push({o,p:o.position.clone(),q:o.quaternion.clone(),base:o.position.clone(),turn:o.quaternion.clone()})
      else if(o.morphTargetInfluences)parts.push({values:o.morphTargetInfluences,from:o.morphTargetInfluences.slice(),base:o.morphTargetInfluences.slice()})
    })
    return {t,duration,from:last,parts,held:grips.map(g=>g.hold())}
  }
  function sample(skin,name,t,progress){
    const standing=k=>k==='Invitation'||k==='Idle'
    const attack=k=>k.startsWith('lord_6_')||k.startsWith('phase_')
    if(t<clock||t-clock>.12)fade=null
    else if(last!==name){
      const returning=standing(name)&&(last==='Recover'||attack(last))&&lastPose>.84
      const leaving=standing(last)&&progress!==null&&(attack(name)&&progress<.12||name==='Recover'&&progress<.08)
      fade=returning?bridge(t,.224):leaving?bridge(t,name==='Recover'?.098:.154):null
    }
    skin.sample(name,t,progress)
    last=name;lastPose=progress;clock=t
    if(!fade)return
    const u=T.MathUtils.smoothstep(t-fade.t,0,fade.duration)
    if(u===1){fade=null;return}
    const next=grips.map(g=>g.hold())
    for(const {o,p,q,base,turn,values,from} of fade.parts){
      if(o){
        base.copy(o.position);turn.copy(o.quaternion)
        o.position.lerp(p,1-u);o.quaternion.slerp(q,1-u)
      }else for(let i=0;i<values.length;i++){
        base[i]=values[i];values[i]=T.MathUtils.lerp(from[i],values[i],u)
      }
    }
    // Roll the staff forward between the crown sprays before it returns to guard.
    const casting=name==='Invitation'?fade.from:fade.from==='Invitation'?name:''
    const v=name==='Invitation'?1-u:u
    const arc=9.48*v*(1-v)**3
    if(casting.startsWith('lord_6_')||casting==='phase_1'){
      stem.position.z+=.014*arc
      stem.rotateOnWorldAxis(a.set(1,0,0),.114*arc)
    }else if(name==='phase_3'&&casting)stem.position.z+=.052*arc
    grips.forEach((g,i)=>g.align(fade.held[i],next[i],u))
    ground()
  }
  function reset(restart=false){
    if(fade)for(const {o,base,turn,values} of fade.parts){
      if(o){o.position.copy(base);o.quaternion.copy(turn)}
      else for(let i=0;i<values.length;i++)values[i]=base[i]
    }
    if(changed)for(let i=1;i<rings.length;i++){
      rings[i].position.copy(saved[i].position)
      rings[i].quaternion.copy(saved[i].rotation)
    }
    changed=false
    if(restart){fade=null;clock=-1;last='';lastPose=0}
    scene.position.set(0,0,0);scene.quaternion.identity()
  }
  function mount(){
    scene.quaternion.copy(origin.quaternion).invert()
    scene.position.copy(origin.position).negate().applyQuaternion(scene.quaternion)
  }
  function follow(mark,reach,start,end,points){
    rings[0].getWorldPosition(start)
    if(reach>0){
      origin.worldToLocal(target.copy(mark))
      shift.subVectors(target,rings[40].position).multiplyScalar(reach*reach)
      // The swivel is a child of the hand, all subsequent rings use Origin space.
      // Ease the correction in from the shaft, reorient the thorns with their tangent.
      changed=true
      for(let i=1;i<=40;i++){
        const u=Math.max(0,(i-3)/37),o=rings[i]
        saved[i].position.copy(o.position);saved[i].rotation.copy(o.quaternion)
        o.position.addScaledVector(shift,u*u*(3-2*u))
      }
      for(let i=3;i<=40;i++){
        const j=Math.min(40,i+1)
        a.subVectors(saved[j].position,saved[i-1].position).normalize()
        b.subVectors(rings[j].position,rings[i-1].position).normalize()
        rings[i].quaternion.premultiply(turn.setFromUnitVectors(a,b))
      }
    }
    const swivel=origin.worldToLocal(a.copy(start))
    for(let i=0;i<points.length;i++){
      const k=i*40/(points.length-1),j=Math.min(39,Math.floor(k))
      points[i].lerpVectors(j?rings[j].position:swivel,rings[j+1].position,k-j).applyMatrix4(origin.matrixWorld)
    }
    end.copy(points.at(-1))
  }
  pose={reset,mount,follow,sample}
  bindings.set(scene,pose)
  return pose
}

// The current assist lands once. Retain the complete two-hit kata and derive
// only its live single-hit edit. Join the two contacts over 84 ms.
export function gardenFinish(clips){
  const take=clips.get('Kata_aspect_6_18')
  if(!take||Math.abs(take.duration-1.208)>.001)return
  const cut=.519,skip=.302,edge=.042,name=take.name+'_single'
  const tracks=take.tracks.map(track=>{
    if(track.times.length<2)return track
    const curve=track.createInterpolant(),keys=[],values=[],n=track.getValueSize()
    for(const t of track.times)if(t<cut-edge)keys.push(t)
    for(let i=-5;i<=5;i++)keys.push(cut+edge*i/5)
    for(const t of track.times)if(t>cut+skip+edge)keys.push(t-skip)
    for(const t of keys){
      const w=T.MathUtils.smoothstep(t,cut-edge,cut+edge)
      if(w===0||w===1){values.push(...curve.evaluate(t+skip*w));continue}
      const a=curve.evaluate(t).slice(),b=curve.evaluate(t+skip)
      if(track.ValueTypeName==='quaternion')T.Quaternion.slerpFlat(a,0,a,0,b,0,w)
      else for(let i=0;i<n;i++)a[i]=T.MathUtils.lerp(a[i],b[i],w)
      values.push(...a)
    }
    return new track.constructor(track.name,keys,values,track.getInterpolation())
  })
  clips.set(name,new T.AnimationClip(name,take.duration-skip,tracks))
}
