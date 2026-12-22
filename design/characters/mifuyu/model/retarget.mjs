// Sample the live game controller like Fujino's lionheart. All transforms below
// are in Mifuyu's anatomical frame, irrespective of castle or battle coordinates.
import * as T from '../../../../dist/vendor/three.js'
import {V,clamp,fade,cos,lerp} from '../../../../dist/geometry.js'
import {createYinling} from '../../../../dist/yinling.js'
import {rig,act,pos,archerHand,settleBraid,shaftPose} from './motion.mjs'
import {Q,hook,nock,draw} from './archery.mjs'

const world=o=>o.getWorldQuaternion(new T.Quaternion())
const step=(a,b,w)=>a.clone().lerp(b,w)
// Same support samples as Yinling's ankle controller, in centimetres.
const sourcePads=[]
for(const [z,h,w] of [[-1.7,11,0],[19.12,10.73,0],[21.73,10.61,0],[23.5,9.93,0],
  [-4.4,3.5,2.9],[-2.1,11,1],[3,6,3.7],[8,9,4],[11.8,10.2,4],[14,10.7,4],[19,10.7,3.5],[22,10.5,1.8],[23.6,9.93,.6]]){
  sourcePads.push(V(w,-h,z))
  if(w)sourcePads.push(V(-w,-h,z))
}
function support(pads,p,q,ground){
  const v=V()
  let y=-Infinity
  for(const pad of pads){
    v.copy(pad).applyQuaternion(q)
    y=Math.max(y,(ground?ground(p.x+v.x,p.z+v.z):0)-v.y)
  }
  return y
}
export function retarget(model,tex,kit){
  const source=createYinling(tex,kit),root=source.root
  root.children[0].visible=false
  const src={}
  root.traverse(o=>{if(o.isBone)src[o.name.replace(' ','_')]=o})
  const r=rig(model),b=r.ref
  // Measure both actual Sculta soles relative to the exported ankle pivots.
  const boots=b.Outsole||b.Boots_Oiled_welt,sole={right_:[],left_:[]}
  const {position,skinIndex}=boots.geometry.attributes
  for(let i=0;i<position.count;i++)if(position.getY(i)<.051){
    const pad=V().fromBufferAttribute(position,i).applyMatrix4(boots.skeleton.boneInverses[skinIndex.getX(i)])
    sole[position.getX(i)<0?'right_':'left_'].push(pad.multiplyScalar(100))
  }
  const hands=[new T.Group(),new T.Group()]
  for(const point of hands){point.scale.setScalar(.01);point.visible=false;root.add(point)}
  const local=o=>root.worldToLocal(o.getWorldPosition(V())).multiplyScalar(100)
  const rotation=o=>world(root).invert().multiply(world(o))
  let stride=0
  const flaps=b.right_knee?[b.right_flap,b.left_flap].map(bone=>[bone,bone.position.clone()]):[]
  function begin(){
    for(const [bone,rest] of flaps)bone.position.copy(rest)
    model.position.set(0,0,0)
    model.quaternion.identity()
  }
  function finish(){
    model.position.copy(root.position);model.quaternion.copy(root.quaternion)
    model.visible=root.visible
  }
  function body(w,battle=false,ground,grade=0){
    const legs=[],rise=11.9*Math.abs(grade)
    if(b.Hakama)r.shape('Stride',w)
    b.pelvis.position.lerp(src.pelvis.position.clone().multiplyScalar(.00945),w)
    b.pelvis.position.y+=rise*.01
    for(const k of ['pelvis','spine','ribs','neck','head'])b[k].quaternion.slerp(src[k].quaternion,w)
    if(battle){
      b.spine.rotation.z*=.64;b.ribs.rotation.y+=.047
      b.head.rotation.y+=.14
    }
    b.nape.rotation.x+=w*(.07+src.nape.rotation.x*.42)
    b.nape.rotation.z+=w*src.nape.rotation.z*.54
    b.braid.rotation.x+=w*src.hair.rotation.x*.65
    b.braidEnd.rotation.z+=w*src.ends.rotation.z*.68
    b.tuft.rotation.x+=w*src.ends.rotation.x*.52
    if(battle)settleBraid(b,clamp((b.neck.rotation.y+b.head.rotation.y)/1.62))
    let lower=ground?-Math.max(0,ground(0,0)):0
    for(const s of [-1,1]){
      const k=s<0?'right_':'left_',foot=src[k+'foot'],q=rotation(foot)
      const pitch=new T.Euler().setFromQuaternion(q,'YXZ').x
      const p=local(foot)
      let lift=Math.max(0,p.y-support(sourcePads,p,q,ground))
      // Shorten the transfer on steep treads before solving support.
      if(grade){
        const u=Math.abs(grade)
        p.z+=u*(clamp(p.z,-21,17)-p.z)
        lift=lerp(lift,Math.min(lift,8.8),u)
      }
      p.x+=s*(battle?1.25:2.83)
      p.z-=3.53*(1-cos(pitch))
      p.lerp(V(s*13.17,9.3,-s*4.57-.62),1-w)
      q.slerp(Q(0,s>0?.39:-.091),1-w)
      p.y=support(sole[k],p,q,ground)+w*lift
      const hip=pos(b[k+'thigh'])
      const span=b.right_knee?81.73:82.25
      const reach=Math.sqrt(Math.max(0,span**2-(p.x-hip.x)**2-(p.z-hip.z)**2))
      const excess=hip.y-p.y-reach
      // Round the approach to full extension on the new knee rig.
      lower=Math.max(lower,b.right_knee&&excess<3?Math.max(0,excess+3)**2/12:excess)
      legs.push({s,p,q,k,lift})
    }
    b.pelvis.position.y-=lower*.01
    for(const {s,p,q,k,lift} of legs){
      const pole=V(s*(battle?.46:.152-.13*Math.abs(grade)),0,1)
      r.legs(s,p,q,pole)
      if(ground&&b.right_knee){
        // Roll around the ball of the boot. Re-sample the sole after
        // limiting ankle flexion, then lift the lightly weighted apron.
        const pitch=clamp(-b[k+'foot'].rotation.x-.43,0,.85)
        if(pitch>0){
          const toe=V(0,-9.3,16.3),old=toe.clone().applyQuaternion(q)
          q.multiply(Q(pitch))
          p.add(old.sub(toe.applyQuaternion(q)))
          p.y=support(sole[k],p,q,ground)+w*lift
          r.legs(s,p,q,pole)
        }
        const high=fade(-b[k+'thigh'].rotation.x,1,1.58)
        b[k+'flap'].position.y+=.14*high
        b[k+'flap'].position.z+=.044*high
      }
      b[k+'flap'].rotation.x-=w*Math.max(0,-src[k+'thigh'].rotation.x)*.7
      b[k+'hem'].rotation.x-=w*src[k+'shin'].rotation.x*.124
      b[k+'lock'].rotation.x+=w*src[k+'sidelock'].rotation.x*.32
    }
    return rise-lower
  }
  function swivel(angle,slant=0){
    const at=V(.0555,.0439,-.0067),casework=b.Quiver
    casework.position.add(at.clone().applyQuaternion(casework.quaternion))
    casework.rotation.z-=angle
    casework.rotation.x+=slant
    casework.position.sub(at.applyQuaternion(casework.quaternion))
  }
  function clearKnee(p,q,incline){
    // Carry the lower limb outboard as the near knee comes up.
    const lift=Math.max(.78*incline,fade(-b.left_thigh.rotation.x,.22,.65)*Math.max(incline,fade(stride,.9,.5)))
    q.premultiply(Q(0,0,.18*lift))
    p.x+=2*lift
  }
  function pose(t,dt,speed,turn,look,tilt,ground,intent=speed){
    const footfall=source.pose(t,dt,speed,turn,look,tilt,ground,intent)
    stride=lerp(stride,clamp((speed+intent*.23)/1.34),1-Math.exp(-dt*13))
    begin();act(r,t)
    const slope=ground?ground(0,-68,false)-ground(0,68,false):0
    const lateral=ground?ground(-68,0,false)-ground(68,0,false):0
    const stairs=ground&&(Math.abs(ground(0,0))>.001||Math.abs(lateral)>.01||Math.abs(slope)>.01)?ground:null
    const incline=fade(Math.hypot(slope,lateral),0,32)
    if(stride>.001){
      const p=pos(b.Qixue),q=world(b.Qixue),right=pos(b.right_hand),fist=world(b.right_hand)
      const grade=stairs&&b.right_knee?clamp(slope/77,-1,1)*stride:0
      const shift=body(stride,false,stairs,grade)
      const run=fade(speed,1.64,3.87)
      if(b.right_knee){
        // Counter the forward neck pitch, retaining swing at the lower tie.
        b.nape.rotation.x+=.211*run*stride
        b.braid.rotation.x-=.089*run*stride
      }
      const leading=src.left_arm.rotation.x
      const hand=local(src.left_hand)
      p.lerp(V(40+run*1.53+hand.x*.096,102.19+run*6.04+hand.y*.013,18.57+hand.z*.33),stride)
      const active=!!b.right_knee
      q.slerp(Q(-.143-(active?.074:.29)*run+.096*leading,1.09-(active?.08:.29)*run,.08+.096*leading),stride)
      if(active){
        // Rotate the filled case around the suspension tab. Its top stays
        // on the ring while the foot clears the moving right thigh.
        const down=Math.max(0,grade),up=Math.max(0,-grade)
        swivel(stride*(.248+.082*run)+down*.127+up*.118,down*.05-up*.063)
        b.nape.rotation.x+=.069*incline*stride
        clearKnee(p,q,incline)
      }
      p.y+=shift;r.bow(p,q,0)
      const free=local(src.right_hand)
      const flow=src.right_arm.rotation.x
      free.x=Math.min(-34.81,free.x-10.4)
      free.y=clamp(free.y*.935+7,93,132)
      free.z=10.37+.63*free.z
      right.lerp(free,stride)
      fist.slerp(Q(-.453+flow*.58,.12,-.127),stride)
      right.y+=shift
      r.arms(-1,right,fist,V(-1,-1,-1.4),V())
      if(active){
        const wrist=b.right_hand,forearm=wrist.position.clone().normalize()
        const axis=V(0,-1,0).applyQuaternion(wrist.quaternion)
        const align=new T.Quaternion().setFromUnitVectors(axis,forearm)
        wrist.quaternion.premultiply(new T.Quaternion().slerp(align,.36*stride))
      }
      r.shape('Pinch',stride*(.23+.28*run))
      r.arrow(r.seat())
    }else if(stairs){
      body(0,false,stairs)
      if(b.right_knee){
        const p=pos(b.Qixue),q=world(b.Qixue)
        clearKnee(p,q,incline);r.bow(p,q,0)
      }
      r.arrow(r.seat())
    }
    finish()
    return footfall
  }
  // Use the shared guest motion. The new kata tracks belong to the lead.
  function combat(t,{kata,...pose}){
    source.combat(t,pose)
    stride=0;begin();act(r,t);body(1,true)
    if(b.right_knee)swivel(.174)
    const g=pose.motionPose||{},weight=g.weight||0,kick=g.recoil||0
    const pull=(g.pull||0)*(g.raised?.886:.945)
    // Banking, elevation, flurry beats and the recovery come from the actual
    // strike clock. Each hand is solved again at Mifuyu's reach.
    const bank=(g.move==='fan'?.419:g.move==='flurry'?(g.step%2?.313:-.256):0)*weight
    const tilt=(g.raised?.43:0)*pull+.18*(g.aim||0)+.127*kick
    const q=Q(-tilt,.128-.052*pull-.072*kick,-.244+.215*pull+.269*kick+bank)
    const shoulder=pos(b.left_arm),head=pos(b.head)
    const anchor=head.add(V(-17.21,1.42,3.51))
    const ready=V(-2.83,shoulder.y-11.15+weight*9.84,31.12)
    const aim=step(ready,anchor,g.pull||0).sub(nock(pull).applyQuaternion(q))
    aim.x+=kick*6.13;aim.z-=kick*5.12
    aim.sub(shoulder).clampLength(0,55.6).add(shoulder)
    const {n}=r.bow(aim,q,pull,0,true)
    const finger=step(n,local(src.right_hand).add(V(0,1.67,5.86)),kick*(1-pull))
    const right=archerHand(Q(-tilt*.12,1.173-1.15*pull,.099+.083*pull))
    r.arms(-1,finger,right,V(-1+.861*pull,-.42+.61*pull,-.47-.91*pull),hook)
    r.shape('Pinch',clamp(.31+.69*pull-.28*kick))
    r.arrow(r.seat())
    // Armory owns the projectile, multiple shots, targets and flight trails.
    // Feed its invisible centimetre sockets from the new grip and nock. Never
    // draw its stock bow over Qixue or throw the keepsake grey arrow.
    const shaft=shaftPose(n,q,pull).q
    for(let i=0;i<2;i++){
      const point=hands[i],offset=V(i?-1.67:1.67,-6.52,1.47)
      point.quaternion.copy(shaft)
      const contact=V(0,0,lerp(17,draw,g.pull||0)-(i?0:draw))
      point.position.copy(contact.sub(offset).applyQuaternion(shaft).add(n)).multiplyScalar(.01)
    }
    finish()
  }
  return {root,pose,combat,get bob(){return source.bob},head:b.head,grip:hands[0],offhand:hands[1],firstPerson:source.firstPerson}
}
