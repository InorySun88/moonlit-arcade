// Same motion source and combat timing as the game and Fujino's assist.
// Yinling's skeleton is sampled in centimetres. Yae's bind offsets stay in metres.
import * as T from '../../../dist/vendor/three.js'
import {V,PI,clamp,fade,lerp,min,max,abs,sin,cos} from '../../../dist/geometry.js'
import {arcAt,footwork,gesture} from '../../../dist/strikes.js'
import {rig} from './model/motion.mjs'

const Q=()=>new T.Quaternion()
const axis=V(0,1,0),down=V(0,-1,0),side=V(1,0,0)
const rot=(angle,v=axis)=>Q().setFromAxisAngle(v,angle)

export function beat(c,t){
  if(!c)return {stance:0,feet:{},wind:0,drive:0,follow:0,cast:0}
  const stance=fade(t,0,min(.24,c.impact*.79))*fade(t,c.span,c.last+min(.09,.2*(c.span-c.last)))
  if(c.magic)return {stance,feet:{},wind:0,drive:0,follow:0,cast:sin(PI*clamp(t/c.span))**2}
  const arc=arcAt(c,t),g=gesture(c,t),feet=footwork(c,t,g),wind=feet.wind
  const drive=feet.forward*max(arc.weight,feet.sink)
  const follow=fade(t,c.last-.021,c.last+.11)*fade(t,c.span,c.last+.148)
  Object.assign(g,{x:arc.x,y:arc.y,reach:arc.reach,aim:clamp(-.14-(feet.lift||0)*.69,-.89,.22)})
  return {arc,g,feet,stance,wind,follow,drive,cast:0}
}

export function performer(model,hero){
  const target=rig(model),{b,limbs}=target,hammer=b.EveningBell
  const source=name=>hero.root.getObjectByName(name)
  const hips=source('pelvis'),body=['pelvis','spine','ribs','neck','head'].map(k=>[b[k],source(k)])
  const boots=[source('right foot'),source('left foot')]
  const local=new T.Matrix4(),inverse=Q()
  const pos=o=>o.getWorldPosition(V()).applyMatrix4(local)
  const turn=o=>o.getWorldQuaternion(Q()).premultiply(inverse)
  function placeLegs(blend,attack){
    const goals=boots.map((boot,i)=>{
      const s=limbs[i].s,p=pos(boot),r=new T.Euler().setFromQuaternion(turn(boot),'YXZ')
      // Separate ground lift from Yinling's heel roll. Reapply the contact point
      // of Yae's shorter box toe and wider stacked heel at the new pitch.
      const x=sin(r.x),y=cos(r.x)
      const sole=max(.11*y-.017*x,.1073*y+.1912*x,.1061*y+.2173*x,.0993*y+.235*x)
      const pitch=clamp(r.x*blend,-.66,1.19)
      const a=sin(pitch),h=cos(pitch)
      // Remove sub-millimetre IK roundoff but preserve descending steps.
      const lift=(p.y-sole)*blend
      const ground=attack||lift>-.0001?max(0,lift):lift
      p.y=ground+max(.12*h-.0476*a,.12*h+.153*a,.1182*h+.1628*a,.1167*h+.1661*a,.1085*h+.1694*a)
      p.x=lerp(s*.098,p.x*1.049,blend)
      p.z=lerp(-.0082,p.z*.972,blend)
      if(attack){p.z=lerp(p.z,b.pelvis.position.z,.155);p.x*=.949}
      const q=Q().setFromEuler(new T.Euler(pitch,lerp(.067*s,r.y,blend),0,'YXZ'))
      return {p,q}
    })
    // Keep both ankle goals reachable on the support phase of a long stride.
    for(const [i,l] of limbs.entries()){
      const hip=target.point(l.thigh),d=hip.sub(goals[i].p)
      const reach=l.shin.position.length()+l.foot.position.length()-.001
      const maxRise=Math.sqrt(max(0,reach*reach-d.x*d.x-d.z*d.z))
      b.pelvis.position.y-=max(0,d.y-maxRise)
    }
    for(const [i,l] of limbs.entries())target.footAt(l,goals[i].p,goals[i].q)
  }

  function carry(frame,step,clip){
    const {stance,cast,wind,drive,follow,g}=frame
    const base=target.point(b.ribs)
    let yaw=-.742,pitch=-.46+.085*step,roll=-.94
    const centre=V(-.123,.997+.031*step,.318).add(V(base.x,.69*(base.y-1.28),base.z))
    if(clip){
      const src=turn(hero.grip)
      const goal=V(.0167,-.0652,.0147).applyQuaternion(src).add(pos(hero.grip))
      const steep=/^(crush|plunge|quake|rise|cleave)$/.test(clip.move)
      // Blend azimuth and elevation separately. Direct quaternion blending can
      // flip the hammer by half a turn when the wrist goes over the shoulder.
      const d=V(0,0,1).applyQuaternion(src)
      if(clip.magic){
        pitch=lerp(pitch,.53+.31*cast,stance)
        goal.set(-.152,1.093+.17*cast,.321)
      }else{
        yaw=lerp(yaw,Math.atan2(.77*d.x,max(.59,d.z)),stance)
        pitch=lerp(pitch,clamp(Math.asin(clamp(d.y,-1,1)),-.85,1.019),stance)
        roll=lerp(roll,steep?-1.47:.07,stance)
      }
      centre.lerp(goal,stance)
      centre.y+=.022*wind-.026*follow
      centre.z+=.033*drive
    }
    const shoulders=limbs.map(l=>target.point(l.arm))
    const mid=shoulders[0].clone().lerp(shoulders[1],.5)
    const q=rot(yaw).multiply(rot(-PI/2-pitch,side)).multiply(rot(roll))
    const right=.944-.01*wind*stance+.022*drive+.009*follow,left=1.064
    hammer.quaternion.copy(q)
    const dir=down.clone().applyQuaternion(q)
    // Reserve room for the cap in front of the advancing ribs, chin and pelvis.
    const chin=target.point(b.head)
    const capY=centre.y-dir.y*(1.19-right)
    const forward=V(sin(yaw),0,cos(yaw)),across=V(cos(yaw),0,-sin(yaw))
    const near=max(.211+target.point(b.braid).dot(forward)-.18*fade(abs(capY-chin.y+.03),.07,.21),.178+shoulders[1].dot(forward)-.26*fade(pitch,.76,.18),.166+b.pelvis.position.dot(forward),.226+base.dot(forward),
      .185+chin.dot(forward)-.13*fade(abs(capY-chin.y-.085),.096,.242))+(1.19-right)*cos(pitch)
    const low=(right-.124)*dir.y-.207*abs(V(1,0,0).applyQuaternion(q).y)-
      .124*(abs(dir.y)+abs(V(0,0,1).applyQuaternion(q).y))
    function setOrigin(){
      centre.y=max(centre.y,.014-low)
      const side=centre.dot(across)-mid.dot(across)
      centre.addScaledVector(across,clamp(side,-.021,.021)-side)
      centre.addScaledVector(forward,max(0,near-centre.dot(forward)))
      hammer.position.copy(centre).addScaledVector(dir,right)
    }
    const inverse=q.clone().invert()
    const elbows=limbs.map(l=>V(.41*l.s,-1,-.28).normalize())
    const bend=[]
    // Align the outer palm with the forearm projected into the grip plane.
    // The pommel then stays on the inside of the two bent elbows.
    function grip(i){
      const a=shoulders[i].clone().sub(centre).addScaledVector(elbows[i],.102).projectOnPlane(dir).normalize()
      bend[i]=a.clone().addScaledVector(elbows[i],.82)
      a.applyQuaternion(inverse)
      const palm=Math.atan2(a.x,a.z)-Math.atan2(limbs[i].s*.0385,-.0605)
      return target.wrist(limbs[i],i?left:right,palm)
    }
    // Move the whole rigid tool into the intersection of the two reach spheres.
    for(let n=0;n<4;n++)for(let i=1;i>=0;i--){
      setOrigin()
      const l=limbs[i],delta=grip(i).p.sub(shoulders[i])
      const reach=l.elbow.position.length()+l.hand.position.length()-.036
      if(delta.length()>reach)centre.addScaledVector(delta,reach/delta.length()-1)
    }
    setOrigin()
    for(let i=0;i<2;i++)target.hold(limbs[i],grip(i),1,0,0,bend[i])
    b.Clapper.rotation.z=.089*step+(g?.offset>0?.279*sin(13*g.offset)*Math.exp(-5*g.offset):.076*wind)
  }
  function pose(clock,dt,speed,turning,ground,clip=null,t=0){
    const f=beat(clip,t),{arc,g,feet,stance,wind,drive,follow,cast}=f
    if(clip)hero.combat(clock,{family:'hammer',motionPose:g,arc,feet,wind,follow,cast,
      guard:clip.magic?cast:0,swing:arc?.reach||0,hop:feet.air||0,charge:.26+.74*drive})
    else hero.pose(clock,dt,speed,turning,0,0,ground,speed)
    hero.root.updateWorldMatrix(true,true)
    inverse.copy(hero.root.getWorldQuaternion(Q())).invert()
    local.copy(hero.root.matrixWorld).invert()
    target.reset()
    const blend=clip?stance:1
    for(const [a,s] of body)a.quaternion.slerp(s.quaternion,blend*(clip?.69:1))
    b.pelvis.position.set(0,.952,0).lerp(V(hips.position.x*.01,clip?.942+(hips.position.y-97)*.00547:hips.position.y*.00965,hips.position.z*.01),blend)
    placeLegs(blend,clip)
    const step=clip?0:clamp((pos(boots[0]).z-pos(boots[1]).z)*1.38,-1,1)
    carry(f,step,clip)
    const crouch=clamp((.955-b.pelvis.position.y)*4.1)
    target.drape(clock,crouch,.56*step+.39*follow)
    b.skirt.rotation.x-=.29*abs(step)+.195*drive
    b.train.rotation.x+=.096*speed+.22*follow+.47*crouch
    b.train.rotation.z+=.046+.303*crouch+.057*stance
    b.train_end.rotation.x+=.462*crouch+.036*speed
    // Sweep the loose right temple lock clear of the crown on vertical strikes.
    b.right_wisp.rotation.z-=.416*stance
    b.right_wisp.rotation.x+=.049*stance
    b.braid.rotation.y-=new T.Euler().setFromQuaternion(target.orientation(b.ribs),'YXZ').y*.93
    b.braid.rotation.z+=.46*stance+.052*speed
    b.braid.rotation.x+=.55*stance+.036*speed
    b.plait.rotation.x+=.36*stance+.088*speed
    b.plait.rotation.z+=.081*step-.106*wind
    target.express(clamp(1-abs(clock%4.16-2.63)/.109),.24*follow)
    return f
  }
  return {pose,hammer}
}
