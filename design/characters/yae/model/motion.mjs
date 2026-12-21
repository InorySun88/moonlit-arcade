// Shared by the glTF baker and the in-game rehearsal. All targets are in actor metres.
import * as T from '../../../../dist/vendor/three.js'
import {V,PI,tau,sin,cos,exp,abs,clamp,fade,lerp,max,min,sqrt} from '../../../../dist/geometry.js'

const Q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
const up=V(0,1,0),tapAxis=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(up,V(0,0,-1),V(-1,0,0)))
const pulse=(t,a,b,c,d)=>fade(t,a,b)*fade(t,d,c)
export const duration=5

export function rig(root){
  const b={},bones=[],lids=[]
  root.traverse(o=>{
    b[o.name]=o
    if(o.isBone)bones.push(o)
    if(o.name.startsWith('Lash'))lids.push(o)
  })
  const {pelvis,spine,ribs,neck,head,EveningBell:bell,Clapper:tongue}=b
  const limbs=['right','left'].map((prefix,i)=>{
    const [arm,elbow,hand,fingers,thigh,shin,foot,wisp,drop]=
      ['arm','elbow','hand','fingers','thigh','shin','foot','wisp','drop'].map(n=>b[prefix+'_'+n])
    return {s:i*2-1,arm,elbow,hand,fingers,thigh,shin,foot,wisp,drop,start:arm.position.clone()}
  })
  const origin=new T.Matrix4(),inverse=Q()
  function space(){
    root.updateWorldMatrix(true,false)
    origin.copy(root.matrixWorld).invert()
    inverse.copy(root.getWorldQuaternion(Q())).invert()
  }
  const point=node=>node.getWorldPosition(V()).applyMatrix4(origin)
  const orientation=node=>node.getWorldQuaternion(Q()).premultiply(inverse)
  function turn(node,q){node.quaternion.copy(orientation(node.parent).invert().multiply(q))}
  function aim(bone,child,delta){
    turn(bone,Q().setFromUnitVectors(child.position.clone().normalize(),delta.normalize()))
  }
  // Analytic two-link solve. A small clavicle glide supplies the final centimetres
  // of reach without elongating the forearm or opening a gap at the wrist.
  function solve(a,b,c,goal,pole,q){
    const start=point(a),dir=goal.clone().sub(start),A=b.position.length(),B=c.position.length()
    const reach=dir.length(),len=min(reach,A+B-.0001)
    dir.normalize()
    if(a.parent===ribs&&reach>len){
      const offset=dir.clone().multiplyScalar(reach-len)
      start.add(offset)
      a.position.add(offset.applyQuaternion(orientation(ribs).invert()))
    }
    const along=(A*A+len*len-B*B)/(2*len)
    const joint=pole.projectOnPlane(dir).setLength(sqrt(max(0,A*A-along*along))).addScaledVector(dir,along)
    aim(a,b,joint.clone())
    aim(b,c,goal.clone().sub(start).sub(joint))
    turn(c,q)
  }
  function reset(){
    space()
    for(const bone of bones)bone.quaternion.identity()
    for(const {arm,start} of limbs)arm.position.copy(start)
  }
  function footAt({s,thigh,shin,foot},p=V(.098*s,.12,-.0082),q=Q(0,.067*s)){
    solve(thigh,shin,foot,p,V(.118*s,0,1),q)
  }
  function wrist(limb,h,yaw,extra=0){
    const q=bell.quaternion.clone().multiply(Q(0,yaw))
    const p=V(0,h,0).applyQuaternion(bell.quaternion).add(bell.position)
    return {p:p.sub(V(-limb.s*.0385,0,.0605+extra).applyQuaternion(q)),q}
  }
  function hold({s,arm,elbow,hand,fingers},{p,q},grip=1,rest=0,tap=0,pole=V(s*.71,-1,-.53)){
    solve(arm,elbow,hand,p,pole,q)
    const m=fingers.morphTargetInfluences
    m[0]=grip
    if(s>0){m[1]=rest;m[2]=tap;m[3]=0}
  }
  function express(blink,smile){
    for(const m of lids)m.morphTargetInfluences[0]=blink
    const f=b.Face_Freckles.morphTargetInfluences
    f[0]=blink;f[1]=smile
  }
  function drape(t,press=0,impact=0,free=false){
    const w=sin(t*tau/5),s=sin(t*tau/5-.78)
    for(const a of limbs){
      a.wisp.rotation.set(-.031*w-.11*press,.043*s,.037*a.s*s)
      a.drop.rotation.z=-.081+.031*sin(t*tau/5-1.2)-.18*impact
    }
    b.fringe.rotation.z=.058*s+.071*impact
    b.braid.rotation.set(-.04*w-.088*press,-.053*s,.058+.071*press+.032*s)
    b.plait.rotation.set(.034*s,-.024*w,-.052*sin(t*tau/5-1.32)-.137*impact)
    b.bow.rotation.z=.056*sin(t*tau/5-1.68)+.165*impact
    b.skirt.rotation.x=-.063-.69*press-.046*impact
    b.tassels.rotation.set(-.13-.64*press,.031*w,.048*s+.142*impact)
    b.train.rotation.set(.034*s+.16*press+(free?.1:0),-.038*w,.033+.031*s+.107*press-(free?.065:0))
    b.train_end.rotation.z=.052*sin(t*tau/5-1.4)+.103*impact
    turn(b.sleeve,free?Q(-.039,.084,.069):Q(-.025-.042*press,-1.085,.421+.046*s))
    b.cuff.rotation.set(.052*s,.053*w,.065*s+.169*impact)
  }
  function at(t,knock=false,free=false){
    reset()
    const phase=t*tau/5,w=sin(phase),s=sin(phase-.78)
    const active=knock?pulse(t,.99,1.55,2.64,3.52):0
    const change=knock?pulse(t,1.1,1.49,2.82,3.38):0
    const tap=knock?pulse(t,.27,.4,.45,.61)+pulse(t,.72,.85,.9,1.06):0
    const crouch=knock?pulse(t,1.03,1.72,1.76,2.04)+.83*pulse(t,2.06,2.24,2.33,3.09):0
    const lift=knock?.061*pulse(t,1.75,2.033333,2.066667,2.2):0
    const drop=knock?max(0,t-2.2):0
    const impact=sin(drop*16)*exp(-3.8*drop)
    const smile=knock?pulse(t,3.215,3.57,4.24,4.95):0
    const blink=pulse(t,3.2,3.27,3.32,3.46)+(knock?pulse(t,2.09,2.18,2.21,2.31):0)
    const reach=active*.54+crouch*.46
    pelvis.position.set(-.005-.012*s-.059*reach,.954-.002*w-.112*crouch,-.003-.034*crouch)
    pelvis.rotation.set(.021*crouch,-.035*reach,.019*s)
    spine.rotation.set(.025-.014*w+.155*reach,-.037-.126*active,.019+.099*reach)
    ribs.rotation.set(-.019*w+.085*reach,-.173-.116*active,.012+.069*reach)
    neck.rotation.set(.027-.112*reach,.037+.146*active,.021-.086*reach)
    head.rotation.set(-.025+.017*s+.128*knock*pulse(t,.09,.57,2.64,3.26)-.084*smile+.062*impact,
      .154+.035*s+.067*active,.065+.017*s-.051*reach+.046*smile)
    for(const a of limbs)footAt(a)
    bell.visible=!free
    bell.position.set(-.371,lift,.206);bell.quaternion.identity()
    tongue.rotation.z=knock?-.075*pulse(t,1.75,2,2.02,2.18)+.329*sin(8.97*drop)*exp(-1.96*drop)*fade(drop,1.01,.64):0
    if(free){
      for(const {s,arm,elbow,hand,fingers} of limbs){
        arm.rotation.set(-.031*s,.04*s,s*((s>0?.27:.156)+.016*w))
        elbow.rotation.x=-.192+.026*s*w
        turn(hand,Q(PI/2-.073,-.075*s,.051*s))
        fingers.morphTargetInfluences.fill(0)
      }
    }else{
      const [right,left]=limbs
      hold(right,wrist(right,1.018-.147*active,-.291-.09*active))
      const hand=wrist(left,1.054,-.92)
      const slide=fade(change,.06,.705),arc=sin(PI*slide)
      hand.p.lerp(V(-.237,1.2241,.206),1-slide)
      // Withdraw on the open side of the C-shaped hand. The wood enters
      // between thumb and fingers before the tips are allowed to close.
      const away=.082*fade(change,.18,.56)*fade(change,.909,.69)
      hand.p.add(V(away,0,0).applyQuaternion(hand.q))
      hand.p.x+=.081*arc
      hand.p.y+=.057*arc
      hand.p.z+=.029*arc
      hand.q.slerp(tapAxis,1-slide)
      const grip=fade(change,.89,1)
      hold(left,hand,grip,fade(change,.49,.04)-tap,tap,V(1,-.99,.57))
      left.fingers.morphTargetInfluences[3]=fade(change,.463,.685)-grip
    }
    express(blink,smile)
    drape(t,crouch,impact,free)
    root.updateMatrixWorld(true)
  }
  return {at,b,bones,limbs,point,reset,footAt,turn,hold,wrist,express,drape,orientation}
}

export function clips(scene){
  const {at,b,bones,limbs}=rig(scene),morphs=[]
  scene.traverse(o=>{if(o.morphTargetInfluences)morphs.push(o)})
  function bake(name,knock,free,hz){
    const times=Array.from({length:duration*hz+1},(_,i)=>i/hz),tracks=[]
    const rotations=[...bones,b.EveningBell,b.Clapper],moves=[b.pelvis,b.EveningBell,...limbs.map(a=>a.arm)]
    const keys=[...rotations.map(o=>[o,'quaternion',T.QuaternionKeyframeTrack,[]]),
      ...moves.map(o=>[o,'position',T.VectorKeyframeTrack,[]]),
      ...morphs.map(o=>[o,'morphTargetInfluences',T.NumberKeyframeTrack,[]])]
    for(const t of times){
      at(t,knock,free)
      for(const [o,key,,data] of keys){
        const v=o[key]
        data.push(...(Array.isArray(v)?v:v.toArray()))
      }
    }
    for(const [o,key,Track,data] of keys)tracks.push(new Track(o.name+'.'+key,times,data).optimize())
    return new T.AnimationClip(name,duration,tracks)
  }
  const result=[bake('Idle',false,false,30),bake('TwoKnocks',true,false,120),bake('Relaxed',false,true,20)]
  at(0)
  return result
}
