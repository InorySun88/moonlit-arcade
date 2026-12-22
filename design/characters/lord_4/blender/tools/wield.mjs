import {V,Q,ori,pos,rot} from './source.mjs'
import {role} from './role.mjs'
import {fade,clamp} from '../../../../../dist/geometry.js'
const {PI,sin,cos,min,max,sqrt,abs,hypot}=Math
const sides=['Right','Left']
export function standard(ref,i=0){
  const j=ref[(i?'left':'right')+' hand']
  return {center:j.localToWorld(V(i?-.0167:.0167,-.0652,.0147)),q:ori(j)}
}
const tangent=rot(-PI/2)
// At a grip, the ring's Y tangent and the two dagger stems share the palm's Z axis.
export function wield(b,d,t,src,solve){
 const gait=d.form==='gait',show=d.form==='study',kata=!!src
 const frame=ori(b.Origin),inv=frame.clone().invert(),origin=pos(b.Origin)
 const cx=v=>v.sub(origin).applyQuaternion(inv)
 const at=v=>v.applyQuaternion(frame).add(origin)
 const turn=t/d.seconds*PI*2
 for(const [i,n] of sides.entries()){
   const arm=b[n+'Arm'],elbow=b[n+'Elbow'],hand=b[n+'Hand'],s=i?1:-1
   const ring=b[n+'Ring'],dagger=b[n+'Dagger'],anchor=V(...role.anchors[i])
   let q=ori(ring),target=pos(ring)
   if(kata){
      const source=standard(src.b,i)
      q=frame.clone().multiply(source.q)
      target=at(source.center.add(V(0,0,-.0127).applyQuaternion(source.q)))
   }
   const beat=min(...d.beats.map(x=>abs(x-t)*60))
   const free=fade(beat,0,2.583)
   if(kata){
      const v=cx(target.clone()),r=cx(pos(b.Ribs))
      const inner=fade(abs(v.x),.37,.172)
      const front=fade(v.z,-.202,.132)
      const dz=front*max(0,r.z+.207*inner+.089-v.z)
      v.z+=free*min(.284,dz)*fade(t,.0,.115)
      v.x+=free*s*.046*(1-.753*front)
      // Widen the two crossing pickups just before the first cut.
      if(t<.108)v.x+=s*.024*sin(t*PI/.108)**2
      target=at(v)
   }
   if(show){
      q=frame.clone().multiply(i?rot(.023,-.35,-1.243):rot(1.27,-.12,.513))
      target=at(i?V(.535,1.113,.231):V(-.103,1.987,.173))
   }
   if(gait){
      const wrist=ori(hand)
      const tilt=Q().setFromAxisAngle(V(0,0,1).applyQuaternion(frame),s*.029)
      arm.quaternion.copy(ori(arm.parent).invert().multiply(tilt).multiply(ori(arm)))
      hand.quaternion.copy(ori(elbow).invert().multiply(wrist))
   }else{
      if(d.name==='Recover'){
        const low=fade(t,.124,.83)*(1-fade(t,1.255,2.041))
        target.add(V(i?.038:0,i?.101:.057,i?.232:0).applyQuaternion(frame).multiplyScalar(low))
      }
      if(d.name==='phase_2'||d.name==='phase_3'){
        const factor=fade(t,0,.09)*(1-fade(t,d.seconds-.1,d.seconds))
        const tip=V(.2975*s,0,.009)
        target.add(tip.clone().applyQuaternion(q))
        q.multiply(Q().setFromAxisAngle(tip.clone().normalize(),(i?-.653:1.237)*factor))
        target.sub(tip.applyQuaternion(q))
        target.add((i?V(.063,.034,.154):V(-.126,.025,.249)).applyQuaternion(frame).multiplyScalar(fade(beat,.204,4.323)*factor))
      }
      const wrist=kata?q.clone():q.clone().multiply(tangent.clone().invert())
      const goal=target.clone().sub(anchor.clone().applyQuaternion(wrist))
      const pole=show?at(i?V(.28,1.162,-.13):V(-.63,1.708,.038)).sub(pos(arm)):pos(elbow).sub(pos(arm))
      if(kata){
        const rise=fade(beat,.276,3.322)
        // Keep the left elbow outside the short pommel when recoiling into the third thrust.
        const load=i&&d.beats.length>=3&&abs(d.beats[2]*60-39.6)<.1?fade(t*60,26,29)*fade(t*60,46,40):0
        pole.add(V(s*.216*rise-.207*load,.04+.216*rise+.279*load,-.025).applyQuaternion(wrist))
      }
      if(d.name==='phase_2'||d.name==='phase_3')pole.addScaledVector(V(0,1,0).applyQuaternion(wrist),.223)
      solve(arm,elbow,hand,goal,pole,wrist)
   }
   dagger.position.copy(anchor);dagger.quaternion.identity()
   ring.position.copy(anchor);ring.quaternion.copy(tangent)
   dagger.scale.setScalar(kata?1:.00001)
   ring.scale.setScalar(kata?.00001:1)
   if(kata){
      for(let j=0;j<=role.segments;j++){
        const h=b[n+'Silk'+j]
        h.position.copy(h.rest);h.quaternion.identity();h.scale.setScalar(1)
      }
      continue
   }
   const grip=cx(pos(ring)),q0=inv.clone().multiply(ori(ring))
   const delta=V(s*.302,0,.003).applyQuaternion(q0)
   const start=grip.clone().add(delta)
   const phase=sin(turn*2+i*PI+.33)
   const direction=V(s*.711,0,.143+.28*delta.z)
   direction.z+=.823*fade(start.z,.115,.352)-.571*fade(start.z,.083,-.13)
   if(show)direction.set(s,.0,.196)
   if(gait)direction.set(.59*s,0,-.717)
   direction.normalize()
   const swing=V(direction.z,0,-direction.x)
   const h=start.y+origin.y
   const cursor=start.clone()
   for(let j=0;j<=role.segments;j++){
      const bone=b[n+'Silk'+j],u=j/role.segments
      const bend=10*u+2*phase+.87*i
      const low=fade(cursor.y+origin.y,.29,.068)
      const wave=.537*cos(bend)
      const run=show&&i===0?.612:gait?.64:.457
      const tangent=direction.clone().multiplyScalar(run+.351*sin(7*u+phase)+low*.93).addScaledVector(swing,wave)
      tangent.y=-.84+.21*cos(bend*.74)+1.27*low
      if(h<.245)tangent.y+=.264
      if(d.name==='Recover'&&!i)tangent.x-=.923*fade(t,.422,.553)*(1-fade(t,.737,.88))*fade(u,.38,0)
      tangent.normalize()
      const q1=Q().setFromUnitVectors(V(0,-1,0),tangent).multiply(rot(0,.397+u*4.52+.413*phase))
      bone.position.copy(cursor).sub(grip).applyQuaternion(q0.clone().invert())
      bone.quaternion.copy(q0.clone().invert().multiply(q1))
      bone.scale.setScalar(1)
      cursor.addScaledVector(tangent,.079)
   }
 }
}
