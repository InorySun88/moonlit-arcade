import * as T from '../../../../dist/vendor/three.js'
import {V,sin,cos,tau,PI,lerp,fade,clamp} from '../../../../dist/geometry.js'
import {Q,Y,Z,grip,hook,bowInHand,seated,brace,draw,nock,bend} from './archery.mjs'
const clips=[['Idle',7],['Feather',14]]
export const pos=o=>o.getWorldPosition(V()).multiplyScalar(100)
const world=o=>o.getWorldQuaternion(new T.Quaternion())
const orient=(o,q)=>o.quaternion.copy(world(o.parent).invert().multiply(q))
const unit=(a,b)=>new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize())
const cm=(object,v)=>object.localToWorld(v.clone().multiplyScalar(.01)).multiplyScalar(100)
const mix=(a,b,t)=>a.clone().lerp(b,t)
const turn=(a,b,t)=>a.clone().slerp(b,t)
const rot=(q,v)=>v.clone().applyQuaternion(q)
const wrist=(p,q,offset)=>p.clone().sub(rot(q,offset))
export const archerHand=q=>q.clone().multiply(bowInHand.clone().invert())
export const shaftPose=(n,q,pull)=>({
  p:n.clone(),q:q.clone().multiply(Q(0,-Math.atan2(2.28,lerp(brace,draw,pull))))
})

// Closed-form two-link IK. Axes are derived from the actual, asymmetric bind
// vectors. Pole vectors keep the elbow on its anatomical side of the string.
function solve(a,b,c,goal,pole,rotation){
  const start=pos(a),dir=goal.clone().sub(start),length=dir.length()
  const l1=b.position.length()*100,l2=c.position.length()*100
  const r=clamp(length,Math.abs(l1-l2)+.012,l1+l2-.013)
  dir.normalize()
  const x=(l1*l1-l2*l2+r*r)/(2*r)
  const up=pole.clone().projectOnPlane(dir).normalize()
  const segment=dir.clone().multiplyScalar(x).addScaledVector(up,Math.sqrt(Math.max(0,l1*l1-x*x)))
  orient(a,unit(b.position,segment))
  const forearm=dir.multiplyScalar(r).sub(segment)
  const q=unit(c.position,forearm)
  if(c.name.endsWith('_hand')){
    const pronation=unit(rot(rotation,c.position),forearm).multiply(rotation)
    q.slerp(pronation,.69)
  }
  orient(b,q)
  orient(c,rotation)
  return length-r
}
export function rig(root){
  const ref={},morphs={}
  root.traverse(o=>{
    ref[o.name]=o
    if(o.morphTargetDictionary)for(const [name,i] of Object.entries(o.morphTargetDictionary)){
      ;(morphs[name]??=[]).push([o.morphTargetInfluences,i])
    }
  })
  const shape=(name,f)=>{for(const [a,i] of morphs[name])a[i]=f}
  const arms=(s,p,q,pole,hold)=>{
    const k=s>0?'left_':'right_'
    const target=wrist(p,q,hold),clavicle=ref[k+'clavicle']
    if(clavicle){
      const relative=target.clone().sub(pos(ref.ribs)).applyQuaternion(world(ref.ribs).invert())
      const raise=fade(relative.y,-22,18)
      clavicle.rotation.set(0,-s*.088*fade(relative.z,3,36)*raise,s*.139*raise)
    }
    const miss=solve(ref[k+'arm'],ref[k+'elbow'],ref[k+'hand'],target,pole,q)
    if(clavicle){
      ref[k+'cap'].quaternion.identity().slerp(ref[k+'arm'].quaternion,.46)
      ref[k+'bend'].quaternion.identity().slerp(ref[k+'elbow'].quaternion,.5)
    }
    if(s<0){
      const direction=ref.right_elbow.position.clone().normalize().applyQuaternion(ref.right_arm.quaternion)
      const raised=Math.max(fade(direction.z,-.35,.67),fade(direction.y,-.5,.04))
      shape('Tension',raised)
      shape('ReachBack',fade(direction.z,-.08,-.59)*(1-raised))
    }
    return miss
  }
  const legs=(s,p,q,pole=V(s*.124,0,1))=>{
    const k=s>0?'left_':'right_'
    const miss=solve(ref[k+'thigh'],ref[k+'shin'],ref[k+'foot'],p,pole,q)
    if(ref[k+'knee']){
      const shin=ref[k+'shin'].quaternion
      ref[k+'knee'].quaternion.identity().slerp(shin,.48)
      if(ref.Hakama)shape(s>0?'Bend.L':'Bend.R',fade(2*Math.acos(Math.min(1,Math.abs(shin.w))),.45,1.95))
    }
    return miss
  }
  const socket=i=>{
    const {base,rotation}=seated(i)
    return {p:cm(ref.Quiver,base),q:world(ref.Quiver).multiply(rotation)}
  }
  const seat=(i=2,travel=0)=>{
    const {p,q}=socket(i)
    p.addScaledVector(rot(q,Z),-travel)
    return {p,q}
  }
  const arrow=({p,q})=>{
    ref.GreyArrow.position.copy(p).multiplyScalar(.01)
    ref.GreyArrow.quaternion.copy(q)
  }
  const bow=(p,q,pull,raise=0,combat=false)=>{
    // Pivot about the cylindrical handle. The wrist follows the forearm even
    // when the bow turns broadside; the grip stays at the same palm contact.
    const angle=combat?-.98+.71*pull:lerp(-.44,-1.34,raise)*(1-pull)-.053*pull
    const hand=archerHand(q.clone().multiply(Q(0,angle)))
    ref.Qixue.quaternion.copy(hand).invert().multiply(q)
    const pole=mix(V(-.22,-1,-1.26),V(1.13,-1.51,-.17),raise)
    pole.lerp(V(.24,-.39,-1),pull)
    if(combat)pole.set(1.63,-.92,-.27)
    const miss=arms(1,p,hand,pole,grip)
    const n=cm(ref.Qixue,bend(ref,shape,pull))
    return {n,miss}
  }
  return {ref,shape,arms,legs,seat,arrow,bow}
}

// V01–03 alignment used by both the offline viewer and its measurements.
// Leave the normal idle and the castle's playable stance untouched.
export function studyPose({ref:b,legs},time){
  for(const [k,s] of [['left_',1],['right_',-1]]){
    legs(s,V(13.29*s,9.3,-.66),Q(0,.123*s))
    const theta=-.037+.015*sin(time*1.79+(s<0?1:0))
    b[k+'arm'].rotation.set(theta,-.024*s,.031*s)
    b[k+'elbow'].rotation.set(-.071,.079*s,-.049*s)
    b[k+'hand'].rotation.set(.104,.41*s,-.016*s)
    b[k+'clavicle']?.quaternion.identity()
    b[k+'cap']?.quaternion.identity().slerp(b[k+'arm'].quaternion,.46)
    b[k+'bend']?.quaternion.identity().slerp(b[k+'elbow'].quaternion,.5)
  }
  for(const o of Object.values(b))if(o.morphTargetDictionary){
    for(const [name,i] of Object.entries(o.morphTargetDictionary))if(name!=='Blink')o.morphTargetInfluences[i]=0
  }
}

function reach(phase,p,q,pick,ready,anchor){
  // Let the head clear the quiver before turning the shaft. Keep the broadhead
  // in front of the body and approach the shelf from its open side.
  const a=fade(phase,4.29,4.96),b=fade(phase,4.87,5.51),c=fade(phase,5.28,5.98)
  const mid=unit(Z,V(-.35,-.73,.59)),ahead=unit(Z,V(.38,-.29,.876))
  const point=mix(mix(mix(p,V(-36,144,31),a),V(-28,128.6,40.3),b),ready.p,c)
  const orient=turn(turn(turn(q,mid,a),ahead,b),ready.q,c)
  const hand=turn(turn(pick,archerHand(Q(.23,-.16)),a),anchor,fade(phase,4.91,5.89))
  return {p:point,q:orient,hand}
}
// The low tie rolls around the nape so the plait trails down her back
// while her face turns towards the bow. Also used by the live combat rig.
export function settleBraid(b,turnBody){
  // From the upright V02 profile she tucks her chin back as the string comes up.
  b.head.position.set(0,.0515,.0375-.0275*turnBody)
  // Set the tie close to the nape. Leave the plait free above the shoulder blades.
  const gather=1-turnBody
  b.nape.position.set(0,-.02+.011*gather,-.097+.014*gather).applyAxisAngle(Y,-.68*turnBody)
  b.braid.position.set(0,-.16-.011*gather,-.031-.014*gather)
  const headInRibs=b.neck.quaternion.clone().multiply(b.head.quaternion)
  b.nape.quaternion.slerp(headInRibs.invert().multiply(Q(.279,.265,.421)),turnBody)
  b.braid.quaternion.slerp(Q(-.272,-.22,-.349),turnBody)
}
export function act(r,t,signature=false){
  const {ref:b,shape,legs,arms,seat,bow,arrow}=r
  if(b.right_knee){
    b.Quiver.position.set(-.2243,-.052,.0461)
    b.Quiver.rotation.set(.464,.027,-.064)
  }
  const phase=signature?(t<=6.04?t:t<=9.98?6.04:6.04*(14-t)/4.02):0
  const hold=signature?fade(t,6.08,7.47)*fade(t,9.96,8.23):0
  const set=fade(phase,3.86,5.93),lift=fade(phase,2.97,4.26)
  const turnBody=.18*set+.82*hold,hush=1-.96*hold
  const a=t*tau/7,breath=sin(2*a)*hush,weight=sin(a)*hush
  const closed=fade(phase,.22,.62)*fade(phase,4.52,3.95)
  const blink=(a,c)=>fade(a,c-.107,c)*fade(a,c+.15,c+.027)
  shape('Blink',Math.max(closed,blink(t%7,1.49)*hush,blink(t%7,5.48)*hush))
  shape('Grip',1)
  if(b.Hakama)shape('Stride',0)
  b.pelvis.position.set(-.63+.58*weight+2.48*turnBody,92.55+.122*breath-.82*turnBody,-1.24+.25*cos(a)).multiplyScalar(.01)
  b.pelvis.rotation.set(-.006,-.064-.227*turnBody,.034-.014*weight-.043*turnBody)
  b.spine.rotation.set(-.018-.014*breath,.046-.25*turnBody,.005*weight-.049-.016*turnBody)
  b.ribs.rotation.set(.014-.013*breath,.018-.162*turnBody+.048*lift,.014-.015*breath+.056*turnBody)
  b.neck.rotation.set(.026+.014*breath,.46*turnBody,.012-.021*turnBody)
  b.head.rotation.set(.041+.063*closed-.074*turnBody+.017*breath,.081*set+1.09*turnBody-.031+.016*weight,-.037+.03*turnBody+.008*sin(2*a))
  b.nape.rotation.set(.025+.119*turnBody-.055*closed,-.86*turnBody,.23*turnBody-.018*sin(a))
  b.braid.rotation.set(.01+.015*sin(a-.39),-.39*turnBody,.056*turnBody+.023*sin(a-.44))
  b.braidEnd.rotation.set(.012+.014*cos(a),-.19*turnBody,.026*weight-.023*turnBody)
  settleBraid(b,turnBody)
  b.tuft.rotation.set(.04*sin(a-.87),.046*cos(a),.044*sin(a-1.21))
  b.jade.rotation.set(.034*sin(2*a-.51),0,.026*cos(a)+.121*turnBody)
  const misses=[]
  for(const s of [-1,1]){
    const k=s>0?'left_':'right_'
    b[k+'lock'].rotation.set(-.044*closed-.052*turnBody-.016*cos(a),.017*weight,.025*sin(a-.31*s))
    b[k+'hem'].rotation.set(.018*sin(a-.19*s)+s*.036*turnBody,.022*weight,s*.011*sin(a-.5))
    b[k+'flap'].rotation.x=.037*sin(a-.38*s)
    misses.push(legs(s,V(s*13.17,9.3,-s*4.57-.62),Q(0,s>0?.39:-.091)))
  }
  const raised=fade(phase,2.89,5.85)
  const q=Q(.013*weight*(1-set),lerp(1.294+.018*weight,1.271+.141*hold,set),-.009*(1-set))
  const start=V(41.29+.39*weight,100.7+.62*breath,18.23+.74*weight)
  const target=mix(V(9.1,126.9,34.32),V(1.4,150.13,13.31),hold)
  const gripPoint=mix(start,target.sub(rot(q,nock(hold))),raised)
  const {n,miss}=bow(gripPoint,q,hold,raised)
  misses.push(miss)
  const ready=shaftPose(n,q,hold),anchor=archerHand(q)
  const hookPose=turn(Q(-.403,.206,.027),archerHand(Q(-.33,.166)),lift)
  const retrieval=seat(2,54.64*lift)
  const grey=reach(phase,retrieval.p,retrieval.q,hookPose,ready,anchor)
  arrow(grey)
  const pinch=fade(phase,2.39,2.96)
  const carry=pinch*fade(phase,6.04,5.78)
  shape('Lift',carry)
  shape('Pinch',pinch-carry)
  // The bare index pad brushes the pale pair, then the worn vane. Its contact
  // reference changes to the space between thumb and index only during grasp.
  const touch=i=>{
    const {p,q}=seat(i)
    const [x,y]=[[-1.27,.226],[-1.34,.25],[-1.396,.329]][i]
    return p.add(rot(q,V(x,y,7.19+.51*breath)))
  }
  const pad=mix(mix(mix(touch(2),touch(0),fade(phase,.49,1.19)),touch(1),fade(phase,1.25,1.73)),touch(2),fade(phase,1.77,2.21))
  pad.z+=1.45*sin(PI*fade(phase,.49,1.19))
  const hand=turn(Q(-.368,.286,-.095),grey.hand,pinch)
  // Roll the arrow around the pinch, clear of the two free fingertips.
  hand.multiply(Q(0,.96*fade(phase,2.95,3.78)*fade(phase,5.3,4.68)))
  const node=mix(pad,grey.p,pinch)
  const pole=mix(V(-1.04,-1.12,-1.49),V(-1,.281,-.3),lift)
  pole.lerp(V(-1.45,-.88,-1.01),pinch*(1-lift))
  pole.lerp(V(-1,.043,-.64),set)
  misses.push(arms(-1,node,hand,pole,mix(V(1.45,-14.31,3.34),hook,pinch)))
  return {misses,n,hold,phase,pinch,grey}
}
export function bake(root){
  const r=rig(root)
  const targets=[]
  root.traverse(o=>{
    const channel=(name,Track,data)=>targets.push({id:o.uuid+'.'+name,Track,data})
    if(o.isBone||/^(Qixue|GreyArrow|(Upper|Lower)(Tip|String))$/.test(o.name)){
      channel('quaternion',T.QuaternionKeyframeTrack,()=>o.quaternion.toArray())
      if(o===r.ref.pelvis||o===r.ref.head||o===r.ref.nape||o===r.ref.braid||!o.isBone&&o!==r.ref.Qixue)channel('position',T.VectorKeyframeTrack,()=>o.position.toArray())
      if(o.name.endsWith('String'))channel('scale',T.VectorKeyframeTrack,()=>o.scale.toArray())
    }
    if(o.morphTargetInfluences)channel('morphTargetInfluences',T.NumberKeyframeTrack,()=>o.morphTargetInfluences)
  })
  const animations=clips.map(([name,duration],index)=>{
    const times=[],values=targets.map(()=>[])
    const rate=48
    let worst=0,stamp=0
    for(let tick=0;tick<=duration*rate;tick++){
      const t=tick/rate
      const {misses}=act(r,t,index===1)
      if(Math.max(...misses)>worst){worst=Math.max(...misses);stamp=t}
      times.push(t)
      targets.forEach(({data},i)=>values[i].push(...data()))
    }
    console.log(name,'max reach error',worst.toFixed(3),'cm at',stamp.toFixed(3))
    const tracks=targets.map(({id,Track},i)=>new Track(id,times,values[i]).optimize())
    return new T.AnimationClip(name,duration,tracks)
  })
  act(r,0)
  root.updateMatrixWorld(true)
  return animations
}
