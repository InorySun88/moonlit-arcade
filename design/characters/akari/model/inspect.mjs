import assert from 'node:assert/strict'
import * as T from '../../../../dist/vendor/three.js'
import {V} from '../../../../dist/geometry.js'
import {side,target,meeting,pose} from './rig.mjs'
import {guardAt,bladeTip,wingOffset} from './sculta.mjs'

const cm=(o,y=0)=>o.localToWorld(V(0,y*.01,0)).multiplyScalar(100)
const rounded=v=>+v.toFixed(5)
function checkHand(scene,{s,digits},weapon){
  // The recorded bind is rigid between the palm, the five digits and the hilt.
  // Evaluate each finger in the weapon frame, including the actual pinky edge.
  const hand=scene.getObjectByName(side(s)+'Palm_Blush_Flex')
  const rel=weapon.matrixWorld.clone().invert(),p=V()
  assert.equal(hand.morphTargetDictionary.Relaxed,0)
  const pads=[]
  let pinky=-Infinity
  for(const [j,range] of digits.entries()){
    let gap=Infinity,reach=0
    for(let i=range[0];i<range[1];i++){
      hand.getVertexPosition(i,p).applyMatrix4(rel).multiplyScalar(100)
      const rest=hand.geometry.morphAttributes.position[0]
      const neutral=hand.geometry.attributes.position
      const d=100*(neutral.getY(i)-rest.getY(i))
      reach=Math.max(reach,d)
      const radius=1.17+.085*Math.abs(p.y)/4.5
      gap=Math.min(gap,Math.hypot(p.x,p.z)-radius)
      if(j===3)pinky=Math.max(pinky,p.y)
    }
    if(j<4)assert(reach>5,'Relaxed finger '+j+' has not opened')
    pads.push(rounded(gap))
  }
  const stop=weapon.children.find(o=>o.name.includes('_Guard_')).geometry
  stop.computeBoundingBox()
  const toGuard=stop.boundingBox.min.y*100-pinky
  assert(pads.length===5&&pads.every(d=>d>=-.05&&d<.1)&&toGuard>.1&&toGuard<.72,'Reverse grip contact')
  return {minGapToGripCm:pads,pinkyToGuardCm:rounded(toGuard)}
}

export function inspect({scene,R,animations}){
  const info={triangles:0,vertices:0,skinned:0,meshes:0,bones:R.bones.length,animations:animations.map(a=>a.name)}
  const contact=[],surfaces=[]
  let weightError=0
  scene.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry,n=g.attributes.position.count
    info.triangles+=g.index.count/3;info.meshes++;info.vertices+=n
    assert(g.index.array.every(i=>i<n),o.name+' invalid index')
    for(const a of [...Object.values(g.attributes),...Object.values(g.morphAttributes).flat()])
      assert(a.count===n&&a.array.every(Number.isFinite),o.name+' invalid attribute')
    if(g.attributes.color)assert(g.attributes.color.array.every(v=>v>=0&&v<=1),o.name+' colour outside 0–1')
    if(!o.isSkinnedMesh)return
    const {skinWeight:w,skinIndex:b,position:p}=g.attributes
    info.skinned+=n
    for(let i=0;i<n;i++){
      let sum=0
      for(let k=4*i;k<4*i+4;k++){
        assert(b.array[k]<info.bones&&w.array[k]>=0,o.name+' joint')
        sum+=w.array[k]
      }
      weightError=Math.max(weightError,Math.abs(sum-1))
    }
    if(o.name.endsWith('Boot_Ink')){
      for(let i=0;i<n;i++)if(Math.abs(p.getY(i))<1e-7)contact.push({o,i})
    }
    if(/Leg_|Tail_|Sleeve_|Palm_|^Shorts_|^Jacket_|^Harness_/.test(o.name))surfaces.push(o)
  })
  assert(weightError<.000001)
  info.maxWeightError=+weightError.toPrecision(4)
  info.soleVertices=contact.length
  assert(contact.length>8)
  const weapons=['Asanagi','Yunagi'].map(name=>scene.getObjectByName(name))
  info.grip=weapons.map((o,i)=>checkHand(scene,R.limbs[i],o))
  const mixer=new T.AnimationMixer(scene),p=V(),q=V()
  for(const clip of animations){
    const perform=clip.name==='Butterfly'
    const stats={frames:clip.tracks[0].times.length,loopDelta:0,maxJointStepDeg:0,maxSoleDriftCm:0,
      maxGripErrorCm:0,minWristSpacingCm:Infinity,minGripSpacingCm:Infinity,
      tipToLegCm:Infinity,tipToTailCm:Infinity,bladeAxisToSurfaceCm:Infinity,guardBoxClearanceCm:Infinity}
    for(const track of clip.tracks){
      const a=track.values,len=track.getValueSize()
      for(let i=0;i<len;i++)stats.loopDelta=Math.max(stats.loopDelta,Math.abs(a[i]-a[a.length-len+i]))
      if(track.name.endsWith('.quaternion')){
        const q=new T.Quaternion(),r=new T.Quaternion()
        for(let i=4;i<a.length;i+=4){
          q.fromArray(a,i-4).normalize();r.fromArray(a,i).normalize()
          stats.maxJointStepDeg=Math.max(stats.maxJointStepDeg,q.angleTo(r)*180/Math.PI)
        }
      }
    }
    mixer.clipAction(clip).reset().play()
    for(let frame=0;frame<stats.frames;frame++){
      const t=frame/60
      mixer.setTime(t);scene.updateMatrixWorld(true)
      for(const v of contact){
        v.o.getVertexPosition(v.i,p).multiplyScalar(100)
        if(frame===0)v.ref=p.clone()
        stats.maxSoleDriftCm=Math.max(stats.maxSoleDriftCm,Math.abs(p.y),p.distanceTo(v.ref))
      }
      const wrists=R.limbs.map(l=>cm(l.hand)),grips=weapons.map(o=>cm(o))
      const tips=weapons.map(o=>cm(o,bladeTip)),inv=weapons.map(o=>o.matrixWorld.clone().invert())
      stats.minWristSpacingCm=Math.min(stats.minWristSpacingCm,wrists[0].distanceTo(wrists[1]))
      stats.minGripSpacingCm=Math.min(stats.minGripSpacingCm,grips[0].distanceTo(grips[1]))
      for(const [j,l] of R.limbs.entries()){
        const goal=target(l.s,t,perform)
        stats.maxGripErrorCm=Math.max(stats.maxGripErrorCm,goal.grip.distanceTo(grips[j]),goal.wrist.distanceTo(wrists[j]))
      }
      if(perform&&t===meeting){
        const [a,b]=weapons.map(o=>cm(o,guardAt))
        info.meet={time:t,rootsCm:[a,b].map(v=>v.toArray().map(rounded)),depthCm:rounded(a.z-b.z)}
        assert(Math.abs(a.x+b.x)<.001&&Math.abs(a.y-b.y)<.001&&a.z-b.z>16)
        assert(tips[0].x<-30&&tips[1].x>30)
      }
      for(const o of surfaces){
        const leg=o.name.includes('Leg_')||o.name.startsWith('Shorts_'),tail=o.name.includes('Tail_')
        const own=o.name.startsWith('Right')?0:1,palm=o.name.includes('Palm_')
        for(let i=0;i<o.geometry.attributes.position.count;i++){
          o.getVertexPosition(i,p)
          for(let j=0;j<2;j++){
            if(palm&&own===j)continue
            if(leg||tail){
              const k=leg?'tipToLegCm':'tipToTailCm'
              const x=p.x*100-tips[j].x,y=p.y*100-tips[j].y,z=p.z*100-tips[j].z
              stats[k]=Math.min(stats[k],Math.sqrt(x*x+y*y+z*z))
            }
            q.copy(p).applyMatrix4(inv[j]).multiplyScalar(100)
            if(q.y>=5.15&&q.y<=bladeTip)
              stats.bladeAxisToSurfaceCm=Math.min(stats.bladeAxisToSurfaceCm,Math.sqrt(q.x*q.x+q.z*q.z))
            const gap=Math.min(Math.max(4.02-q.y,q.y-5.27,Math.abs(q.z)-2.08,Math.abs(q.x)-4.04),
              Math.max(4.18-q.y,q.y-11.36,Math.abs(q.z-wingOffset(R.limbs[j].s))-.28,-3.69-q.x,q.x-8.22))
            stats.guardBoxClearanceCm=Math.min(stats.guardBoxClearanceCm,gap)
          }
        }
      }
    }
    mixer.stopAllAction()
    for(const [k,v] of Object.entries(stats))stats[k]=rounded(v)
    info[clip.name]=stats
    console.log(clip.name,stats)
    assert(stats.minWristSpacingCm>9&&stats.minGripSpacingCm>10&&stats.tipToLegCm>12&&stats.tipToTailCm>12)
    assert(stats.bladeAxisToSurfaceCm>1.74&&stats.guardBoxClearanceCm>.25)
    assert(stats.loopDelta<.0001&&stats.maxJointStepDeg<12&&stats.maxSoleDriftCm<.002&&stats.maxGripErrorCm<.002)
  }
  // The arm hangs close to the sheath only in the unarmed stance.
  // Enclose the forearm and cuff in a 4 cm radius tube, including both ends.
  pose(R,0,false,true)
  scene.updateMatrixWorld(true)
  let clearance=Infinity
  for(const l of R.limbs){
    const axis=new T.Line3(cm(l.elbow),cm(l.hand))
    for(const o of scene.children.filter(m=>m.name.startsWith(side(l.s)+'Scabbard_'))){
      for(let i=0;i<o.geometry.attributes.position.count;i++){
        o.getVertexPosition(i,p).multiplyScalar(100)
        clearance=Math.min(clearance,axis.closestPointToPoint(p,true,q).distanceTo(p)-4)
      }
    }
  }
  assert(clearance>.5)
  info.unarmedSheathToForearmCm=rounded(clearance)
  for(const v of contact)assert(Math.abs(v.o.getVertexPosition(v.i,p).y)<.00002)
  pose(R,0)
  scene.updateMatrixWorld(true)
  console.log(info.grip,info.meet)
  return info
}
