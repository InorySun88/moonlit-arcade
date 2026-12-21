import * as T from '../../../../dist/vendor/three.js'
import {V,PI,tau,cos,sin,fade,clamp,lerp} from '../../../../dist/geometry.js'

export const gripHeight=1,axle=.287,ringRadii=[.1005,.077,.0585],home=[-.47,.585],starAngle=-.154

export const grip=V(.0226,-.0567,0),indexTip=V(-.0028,-.1248,.0213)
export const q=()=>new T.Quaternion()
const euler=(x,y,z)=>q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const up=V(0,1,0)
function palmFrame(y,z){
  y.normalize()
  const x=V().crossVectors(y,z).normalize()
  return q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y)))
}
const grasp=palmFrame(V(.65,0,-.76),up)
const gripOffset=grip.clone().applyQuaternion(grasp)
const planted=euler(.008,0,-.097)
const rest=V(-.285,gripHeight*Math.cos(.097)*Math.cos(.008)+.0012,.237)
export const duration=6.4
const windowAt=(t,a,b,c,d)=>fade(t,a,b)*(1-fade(t,c,d))

// Solve the actual two links in model space. The same solve is used by the game
// and the two exported clips. Parent transforms are never baked into limb lengths.
export function rigFor(model){
  const entries={}
  model.traverse(b=>{if(b.name)entries[b.name]=b})
  const {pelvis,spine,ribs,neck,head,Bob,Bow,Winder,Skirt,ReverseSand,Outer,Middle,Inner,IndexStar}=entries
  const limbs=['R_','L_'].map((s,i)=>{
    const link=k=>entries[s+k]
    return {s:i?1:-1,arm:link('arm'),elbow:link('elbow'),hand:link('hand'),thigh:link('thigh'),shin:link('shin'),foot:link('foot'),
      lock:link('lock'),panel:link('pleat'),cape:link('cape'),digits:link('Digits_Blush')}
  })
  const [right,left]=limbs
  const relative=b=>model.worldToLocal(b.getWorldPosition(V()))
  const orient=(b,rot)=>b.quaternion.copy(b.parent.getWorldQuaternion(q()).invert().multiply(model.getWorldQuaternion(q())).multiply(rot))
  function solve(a,b,c,end,pole,orientation){
    const origin=relative(a),line=end.clone().sub(origin)
    const A=b.position.length(),B=c.position.length()
    const d=clamp(line.length(),Math.abs(A-B)+1e-6,A+B-1e-6)
    line.normalize()
    const along=(A*A+d*d-B*B)/(2*d)
    const bend=pole.projectOnPlane(line).setLength(Math.sqrt(Math.max(0,A*A-along*along))).addScaledVector(line,along)
    const aim=(obj,axis,ray)=>orient(obj,q().setFromUnitVectors(axis.clone().normalize(),ray.normalize()))
    aim(a,b.position,bend.clone())
    aim(b,c.position,line.multiplyScalar(d).sub(bend))
    orient(c,orientation)
  }
  function leg(l,p,rot,yaw=0){
    solve(l.thigh,l.shin,l.foot,p,V(Math.sin(yaw),.01,Math.cos(yaw)),rot)
  }
  function carry(center,rot){
    const wrist=center.clone().sub(gripOffset.clone().applyQuaternion(rot))
    solve(right.arm,right.elbow,right.hand,wrist,V(-.46,-1,-.82),rot.clone().multiply(grasp))
    right.digits.morphTargetInfluences[0]=1
  }
  // Define the target at the distal pad, then solve back from the hand frame to the wrist.
  function point(target,angle=.55,depth=.199){
    const y=V(Math.cos(angle),-Math.sin(angle),-depth)
    const frame=palmFrame(y,V(.018,1,.061))
    solve(left.arm,left.elbow,left.hand,target.clone().sub(indexTip.clone().applyQuaternion(frame)),
      V(.71,-1,.19),frame)
    left.digits.morphTargetInfluences[0]=1
  }
  function rings(a,b,c,k=0){
    Outer.rotation.z=a;Middle.rotation.y=home[0]+b;Inner.rotation.x=home[1]+c
    IndexStar.rotation.z=starAngle+k
  }
  function expression(blink,crease=0,smile=0,read=0){
    const f=entries.Head_Plum_iris.morphTargetInfluences
    f[0]=blink;f[1]=crease;f[2]=smile;f[3]=read
    entries.Head_Kohl.morphTargetInfluences[0]=blink
  }
  function idle(t,action=false){
    const phase=t*tau/duration,breathe=sin(2*phase),shift=sin(phase),sway=sin(phase-.63)
    const act=action?t:-1,watch=windowAt(act,.1,.61,4.87,5.98),frown=windowAt(act,3.18,3.7,4.57,4.96)
    const nod=windowAt(act,5.08,5.35,5.371,5.78)
    const smile=windowAt(act,4.91,5.26,5.77,6.3)
    const release=windowAt(act,.88,1.2,3.66,4.25)
    pelvis.position.set(.0084*shift,.8379+.00106*breathe,-.0018+.0013*sway)
    pelvis.rotation.set(.008*shift,.014*sway,-.013*shift)
    spine.rotation.set(.009*shift-.013*breathe,-.043+.012*shift,.026*shift-.016)
    ribs.rotation.set(-.016*breathe+.022*watch,-.038-.024*watch,.028-.017*shift)
    neck.rotation.set(.023+.02*watch,-.062-.11*watch,.014+.005*breathe)
    head.rotation.set(.103+.019*breathe+.023*watch+.189*nod+.036*frown,-.227-.13*watch+.014*sway,.013*shift+.028*frown-.011*nod)
    Bob.rotation.set(.021*sway-.086*nod,-.034*shift,.021*breathe)
    Bow.rotation.set(-.016*sway,.051*sway,.026*shift)
    Winder.rotation.set(-.023*breathe,.046*shift,.05*sway)
    Skirt.rotation.set(-.007*shift,.012*sway,.011*shift)
    for(const l of limbs){
      l.panel.rotation.set(.006*sway,.006*breathe,l.s*.008*sway)
      l.lock.rotation.set(-.034*nod+.027*sway,.026*shift,.011*l.s*breathe)
      const raising=l.s>0?windowAt(act,.076,.484,.661,.93):0
      l.cape.rotation.set(l.s>0?-.359+.052*release-.117*raising:-.042,.03*shift,l.s*(l.s>0?.112:.166))
      l.cape.position.y=.1185+(l.s>0?.013+.018*raising:0)
      const r=euler(0,l.s*.08,0)
      leg(l,V(l.s*.078,.088,-.0087),r,l.s*.08)
    }
    carry(rest,planted)
    const first=windowAt(act,.06,.488,.636,.914),second=windowAt(act,3.68,4.16,4.755,5.196)
    const a=PI/6*fade(act,.943,1.158)+11*PI/6*fade(act,1.158,2.53)
    const b=-tau*fade(act,1.103,2.984),c=tau*fade(act,1.302,3.282)
    const offset=-PI/12*windowAt(act,2.18,2.54,4.307,4.692)
    rings(a,b,c,offset)
    const staffPoint=(x,y,z)=>V(x,axle+y,z).applyQuaternion(planted).add(rest)
    const orbit=(r,angle,z)=>staffPoint(r*cos(angle),r*sin(angle),z)
    const push=fade(act,.467,.628)
    const nudge=orbit(.10537+.00071*push,.287+.174*push,.0044)
    const reset=orbit(.12,starAngle+offset,.0137)
    const tip=orbit(.13+.0009*breathe,starAngle-.021+.009*shift,.0163)
    tip.add(V(.044,-.08,.026).multiplyScalar(release)).lerp(nudge,first).lerp(reset,second)
    point(tip,.617+.132*first-.268*release-.293*second)
    const blink=Math.max(windowAt(t,1.863,1.941,1.976,2.097),windowAt(t,5.228,5.29,5.36,5.489))
    expression(blink,frown,smile,.58+.42*watch)
    model.updateMatrixWorld(true)
  }
  return {idle,limbs,entries,relative,leg,carry,point,rings,expression,solve}
}

export function animate(scene){
  const rig=rigFor(scene),staff=rig.entries.ReverseSand
  staff.position.copy(grip);staff.quaternion.copy(grasp).invert()
  function sample(action){
    const times=Array.from({length:193},(_,i)=>i/30),curves=[]
    scene.traverse(b=>{
      if(b.isBone||['Outer','Middle','Inner','IndexStar'].includes(b.name))curves.push([b,'quaternion',[]])
      if(b.name==='pelvis'||b.name==='L_cape')curves.push([b,'position',[]])
      if(b.morphTargetInfluences)curves.push([b,'morphTargetInfluences',[]])
    })
    for(const t of times){
      rig.idle(t,action)
      for(const [b,k,v] of curves)v.push(...(b[k].toArray?.()||b[k]))
    }
    const tracks=curves.map(([b,k,v])=>{
      const Track=k==='quaternion'?T.QuaternionKeyframeTrack:k==='position'?T.VectorKeyframeTrack:T.NumberKeyframeTrack
      return new Track(b.uuid+'.'+k,times,v).optimize()
    })
    return new T.AnimationClip(action?'Set the Star':'Idle',duration,tracks)
  }
  const result=[sample(false),sample(true)]
  rig.idle(0);return result
}
