import {V,Q,pos,ori,rot} from './source.mjs'
import {role} from './role.mjs'
import {fade,clamp} from '../../../../../dist/geometry.js'
import {placeLimb,elbowPole} from '../../../../../dist/footwork.js'
import * as T from '../../../../../dist/vendor/three.js'
const {PI,min,max,abs,sin,cos,hypot}=Math
export const shaft=rot(PI*.5)
// Transport roll between keys. A change of bearing must not flip the cutting faces.
function guide(q,axis,prior,rate){
 if(!prior)return q
 const start=Q().setFromUnitVectors(prior.axis,axis).multiply(prior.q)
 const r=start.angleTo(q)
 return r<=rate?q:start.slerp(q,rate/r)
}
let history,step,combat,slide
function down(arm,axis,sign){
 const v=arm.clone().normalize()
 const y=v.clone().projectOnPlane(axis),length=y.length()
 const fallback=V(.58*sign,-1,-.24).projectOnPlane(axis)
 if(length<.21)y.addScaledVector(fallback,.22-length)
 y.normalize()
 const x=V().crossVectors(y,axis).normalize()
 return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,axis))
}
function put(j,p,q){
 const basis=ori(j.parent).invert()
 j.position.copy(p).sub(pos(j.parent)).applyQuaternion(basis)
 j.quaternion.copy(basis).multiply(q).normalize()
}
function palm(l,base,axis,span){
 const mark=base.clone().addScaledVector(axis,slide+span*.5*l.s)
 const shoulder=pos(l.arm)
 const relative=shoulder.clone().sub(mark)
 const v=relative.clone().projectOnPlane(axis)
 const local=ori(l.arm.parent)
 const pointer=relative.clone().normalize().negate().applyQuaternion(local.clone().invert())
 const pole=elbowPole(V(),l.s,pointer).normalize().applyQuaternion(local)
 v.addScaledVector(pole,.146*fade(v.length(),.51,.051))
 if(combat&&l.i===1){
    const advance=fade(axis.z,.05,.82)
    v.y-=advance*.274
    v.x+=advance*.134
 }
 const normal=guide(down(v,axis,l.s).multiply(rot(0,0,-l.s*.196)),axis,history?.hands[l.i],step*(combat?29:24))
 const socket=V(...role.anchors[l.i])
 const hand=mark.sub(socket.applyQuaternion(normal))
 return {hand,normal,shoulder}
}
export const release=(name,t)=>name==='Recover'?fade(t,.19,.431)*fade(t,1.931,1.627):0
export function wield(b,legs,d,t,ref,path){
 const prop=b[role.grip[0]]
 combat=!!ref
 if(!t)history=null
 step=history?min(1/60,t-history.t):1
 if(d.form==='gait'||d.name==='Display'){
    const view=d.name==='Display',h=b.RightHand
    const arm=b.RightArm
    if(!view)arm.quaternion.copy(ori(arm.parent).invert().multiply(rot(0,0,-.209)).multiply(ori(arm)))
    const axis=V(view?-.054:.033,1,view?-.067:.058).normalize()
    const q=down(V(1,.434,-.084),axis,-1)
    if(view){
      const goal=V(-.506,1.137,.279)
      const local=ori(arm.parent).invert()
      const hand=goal.clone().sub(V(...role.anchors[0]).applyQuaternion(q))
      placeLimb(arm,b.RightElbow,h,hand.sub(pos(arm)).applyQuaternion(local).add(arm.position),V(-.047,-1,-.7),local.multiply(q))
      b.LeftArm.quaternion.copy(rot(-.042,.18,.512))
      b.LeftElbow.quaternion.copy(rot(-.236,.019,.054))
      b.LeftHand.quaternion.copy(rot(.062,-.12,.23))
    }
    h.quaternion.copy(ori(h.parent).invert().multiply(q))
    const at=h.localToWorld(V(...role.anchors[0])).addScaledVector(axis,view?-.256:.104)
    put(prop,at,q.multiply(shaft).multiply(rot(0,1.15)))
    return
 }
 let center=pos(prop),q=ori(prop),span=.262
 slide=0
 if(path){
   center=path.center.clone();q=path.q.clone();slide=path.grip

 }
 if(d.name==='Recover')center.z+=.283*fade(t,.108,.31)*fade(t,2.218,1.818)
 const axis=V(0,1,0).applyQuaternion(q)
 if(d.name==='Recover')center.x+=.071*fade(t,.491,.584)*fade(t,1.886,1.726)
 const rest=release(d.name,t)
 if(rest)span*=1-rest
 q=guide(q,axis,history,step*16)
 const hands=[]
 const fixed=d.beats?.some(x=>abs(x-t)<.019)
 const mid=pos(b.Ribs),side=ori(b.Ribs)
 const face=pos(b.Head).add(V(0,.087,0).applyQuaternion(ori(b.Head)))
 const bodies=[[mid,.173],[mid.clone().add(V(0,.104,.025).applyQuaternion(side)),.168],
   [pos(b.Pelvis),.173],[pos(b.Spine),.169],[face,.197], [pos(b.Head),.161]]
 for(const l of legs){
   const n=pos(l.thigh),k=pos(l.shin)
   bodies.push([n.lerp(k,.39),.144],[k,.104],[pos(l.arm),.11],
      [mid.clone().add(V(.214*l.s,.106,.037).applyQuaternion(side)),.106])
 }
 const reach=legs.map(l=>l.elbow.rest.length()+l.hand.rest.length()-.001)
 // Clip the centre against the two reach spheres. Never stretch the forearms.
 for(let i=0;i<24;i++){
   if(!path&&!fixed&&i<12&&d.name!=='Display'){
    for(const [o,r] of bodies){
     const rel=o.clone().sub(center)
     const along=clamp(axis.dot(rel),role.bottom[1],role.tip[1])
     const away=axis.clone().multiplyScalar(along).sub(rel)
     const length=away.length()
     const border=r+(along<.625?.021:.113)
     if(length<border){
       if(away.z<.043&&abs(away.x)<length*.943)away.z=.113
       center.add(away.setLength(border-length))
     }
    }
   }
   const drop=min(role.tip[1]*axis.y,role.bottom[1]*axis.y)-.005
   const dy=min(0,center.y+drop)
   center.y-=dy
   let peak=-dy
   for(const l of legs){
     if(rest>.25&&l.i===0)continue
     const {hand,shoulder}=palm(l,center,axis,span)
     const offset=hand.sub(shoulder),r=offset.length()
     const k=clamp(r,.058,reach[l.i])-r
     if(abs(k)>1e-6)center.addScaledVector(offset,k/r)
     peak=max(peak,abs(k))
   }
   if(peak<.00001&&i>=3)break
 }
 for(const l of legs){
   const {hand,normal,shoulder}=palm(l,center,axis,span)
   hands.push({q:normal.clone(),axis})
   const parent=ori(l.arm.parent).invert(),local=hand.sub(shoulder).applyQuaternion(parent)
   const radial=V(...role.anchors[l.i]).negate().normalize().applyQuaternion(normal).applyQuaternion(parent)
   const pole=elbowPole(V(),l.s,local.clone().normalize()).addScaledVector(radial,2.34)
   const prior=rest&&l.i===0?[l.arm,l.elbow,l.hand].map(o=>o.quaternion.clone()):null
   placeLimb(l.arm,l.elbow,l.hand,local.add(l.arm.position),pole,parent.multiply(normal))
   if(prior)[l.arm,l.elbow,l.hand].forEach((o,k)=>o.quaternion.slerp(prior[k],rest))
 }
 history={axis,q,hands,t}
 put(prop,center,q)
}
