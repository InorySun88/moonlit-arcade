import {V,Q,pos,ori,rot} from './source.mjs'
import {role} from './role.mjs'
import {fade,clamp} from '../../../../../dist/geometry.js'
import {placeLimb,elbowPole} from '../../../../../dist/footwork.js'
import * as T from '../../../../../dist/vendor/three.js'
const {PI,min,max,abs,sin,cos,hypot}=Math
export const shaft=rot(PI*.5)
export function standard(ref){
 const r=ref['right hand']
 return {center:r.localToWorld(V(.0167,-.0652,.0147)),q:ori(r).multiply(r.blade).multiply(rot(PI/2+Math.atan2(.0371,.99))),span:0}
}
// Transport roll between keys. A change of bearing must not flip the cutting faces.
function guide(q,axis,prior,rate){
 if(!prior)return q
 const start=Q().setFromUnitVectors(prior.axis,axis).multiply(prior.q)
 const r=start.angleTo(q)
 return r<=rate?q:start.slerp(q,rate/r)
}
let history,step,combat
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
 const mark=base.clone().addScaledVector(axis,span*.5*l.s)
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
 const source=combat?ori(l.hand):null
 const normal=source?Q().setFromUnitVectors(V(0,0,1).applyQuaternion(source),axis).multiply(source)
   :guide(down(v,axis,l.s).multiply(rot(0,0,-l.s*.196)),axis,history?.hands[l.i],step*24)
 const socket=V(...role.anchors[l.i])
 const hand=mark.sub(socket.applyQuaternion(normal))
 return {hand,normal,shoulder}
}
// The character sheet and card both place the rapier in her anatomical right hand.
// Reflect authored stage motion in the actor's sagittal plane. Preserve the silver gait and combat takes.
export function rightLead(b){
 const reflect=j=>{
   j.position.x*=-1
   j.quaternion.y*=-1;j.quaternion.z*=-1
 }
 for(const k of ['Pelvis','Spine','Ribs','Neck','Head','Cloak','Skirt','Rapier','Seal'])if(b[k])reflect(b[k])
 const q=Q(),p=V()
 for(let k=0;k<6;k++){
    const r=b[role.limbs[0][k]],l=b[role.limbs[1][k]]
    p.copy(r.position);q.copy(r.quaternion)
    r.position.copy(l.position);r.quaternion.copy(l.quaternion)
    l.position.copy(p);l.quaternion.copy(q)
    reflect(l);reflect(r)
 }
}
export function wield(b,legs,d,t,ref,sight){
 const prop=b.Rapier,active=[legs[0]]
 combat=!!ref
 if(!t)history=null
 step=history?min(1/60,t-history.t):1
 if(d.form==='gait'){
    const h=b.RightHand
    b.RightTrain.rotateY(-.23).rotateZ(.127)
    b.RightArm.quaternion.copy(ori(b.RightArm.parent).invert().multiply(rot(0,0,-.211)).multiply(ori(b.RightArm)))
    const radial=pos(b.RightElbow).sub(pos(h)).normalize()
    const tilt=fade(radial.z,-.538,-.883)
    const axis=V(-.247-.405*tilt,.255-.166*tilt,.919-.221*tilt).normalize()
    const q=down(radial.add(V(.164,.32,-.043)),axis,-1)
    h.quaternion.copy(ori(h.parent).invert().multiply(q))
    const at=h.localToWorld(V(...role.anchors[0])).addScaledVector(axis,0)
    put(prop,at,q.multiply(shaft))
    return
 }
 let {center,q,span}=ref?standard(ref):{center:pos(prop),q:ori(prop),span:0}

 if(ref&&d.move==='draw'&&t<.083){
   // Ease the clearance arc during the first three pre-draw frames, before the strike.
   const f=t*60,k=fade(f,.42,2.02)*fade(f,4.37,2.15)
   const v=V(-.738+1.621*fade(f,1.525,3.44),-.797+.59*fade(f,2,3.26),.143+.306*fade(f,2,3)).normalize()
   q.slerp(Q().setFromUnitVectors(V(0,1,0),v),k)
   center.lerp(V(-.354,1.074,.376),k)
 }
 if(d.name==='Display'){
   center.set(-.371,.968,.22)
   q=rot(2.477,0,.251)
   span=.043
 }
 const axis=V(0,1,0).applyQuaternion(q)
 const originalAxis=axis.clone()
 const hands=[]

 const end=role.tip[1],low=role.bottom[1]
 const tip=center.clone().addScaledVector(axis,end)
 const reach=legs.map(l=>l.elbow.rest.length()+l.hand.rest.length()-.001)
 if(d.name!=='Display'){
   const right=legs[0]
   axis.copy(sight(tip,axis,q,pos(right.arm),!t))
   center.copy(tip).addScaledVector(axis,-end)
   const slide=clamp(axis.dot(pos(right.arm).sub(center)),-.017,.034)
   span=ref?.038:-1.91*slide*fade(pos(right.arm).distanceTo(center),.365,.59)
 }
 if(ref){
    const room=fade(min(...d.beats.map(a=>abs(t-a))),.021,.084)
    center.x-=max(0,center.x+.368)*fade(axis.x,-.36,-.68)*fade(center.x,-.112,-.211)*room
 }
 // Clip the centre against the two reach spheres. Never stretch the forearms.
 for(let i=0;i<24;i++){
   const drop=min(end*axis.y,low*axis.y,.204*axis.y-.148*hypot(axis.x,axis.z))
   const reserve=.016
   const dy=min(0,center.y+drop-reserve)
   center.y-=dy
   let peak=-dy
   for(const l of active){
     const {hand,shoulder}=palm(l,center,axis,span)
     const offset=hand.sub(shoulder),r=offset.length()
     const k=clamp(r,.058,reach[l.i])-r
     if(abs(k)>1e-6)center.addScaledVector(offset,k/r)
     peak=max(peak,abs(k))
   }
   if(peak<.00001&&i>=3)break
 }
 for(const l of active){
   const {hand,normal,shoulder}=palm(l,center,axis,span)
   hands.push({q:normal.clone(),axis})
   const parent=ori(l.arm.parent).invert(),local=hand.sub(shoulder).applyQuaternion(parent)
   const radial=V(...role.anchors[l.i]).negate().normalize().applyQuaternion(normal).applyQuaternion(parent)
   const pole=ref?pos(l.elbow).sub(shoulder).applyQuaternion(parent)
       :elbowPole(V(),l.s,local.clone().normalize()).addScaledVector(radial,2.34)
   placeLimb(l.arm,l.elbow,l.hand,local.add(l.arm.position),pole,parent.multiply(normal))
 }
 q=guide(q.premultiply(Q().setFromUnitVectors(originalAxis,axis)),axis,history,step*17)
 history={axis,q,hands,t}
 put(prop,center,q)
}
// Search the grip roll without changing the sword target.
// Penalise contact first, then minimise joint travel along the whole take.
export function seating(b,legs,order,poses,clock,trace){
 const count=order.length,prop=b.Rapier
 const offset=(i,j)=>(count*i+j)*10
 const cost=(a,z)=>1-min(1,abs(a.dot(z)))
 const spin=Array.from({length:32},(_,i)=>rot(-PI/2).multiply(rot(0,0,i*PI/16)))
 const pt=V()
 function margin(v,w,r){
    let best=.2
    for(let i=0;i<=12;i++){
       const {x,y,z}=pt.lerpVectors(v,w,i/12)
       const radius=r*(1-.35*(i/12)**3)
       const base=max(hypot(x,z)-(y<-.068?.022:.019),-.083-y,y-1.215)
       const head=max(abs(x)-.112,abs(z)-.085,abs(y-.202)-.084)
       best=min(best,min(base,head)-radius)
    }
    return best
 }
 for(const l of legs){
   const indices=[l.arm,l.elbow,l.hand].map(o=>order.indexOf(o))
   const anchor=V(...role.anchors[l.i])
   let stack=[]
   for(const [i,t] of clock.entries()){
     for(const [k,o] of order.entries()){
       const start=offset(i,k)
       o.position.fromArray(poses,start);o.quaternion.fromArray(poses,start+3)
       o.scale.fromArray(poses,start+7)
     }
     const local=ori(l.arm.parent).invert(),to=local.multiply(ori(prop)),from=to.clone().invert()
     const s=prop.worldToLocal(pos(l.arm))
     const mark=prop.worldToLocal(l.hand.localToWorld(anchor.clone()))
     const standard=from.clone().multiply(ori(l.arm.parent).invert()).multiply(ori(l.hand))
     const original=[l.arm,l.elbow,l.hand].map(o=>o.quaternion.clone())
     const rawPole=l.elbow.position.clone().applyQuaternion(l.arm.quaternion)
     const variants=[]
     const rate=i?1/max(.2,(t-clock[i-1])*60):1
     function offer(bias){
       const a=l.arm.quaternion.clone(),e=l.elbow.quaternion.clone(),h=l.hand.quaternion.clone()
       const elbow=l.elbow.position.clone().applyQuaternion(a).applyQuaternion(from).add(s)
       const wrist=l.hand.position.clone().applyQuaternion(e).applyQuaternion(a).applyQuaternion(from).add(elbow)
       const room=min(margin(s,elbow,.06),margin(elbow,wrist,.059))
       const penalty=2e5*max(0,.009-room)**2
       const line=V().copy(rawPole).applyQuaternion(from)
       const stance=(trace?7*line.distanceToSquared(elbow.clone().sub(s)):0)+.16*cost(a,original[0])+.16*cost(e,original[1])+.09*cost(h,original[2])
       let parent=null,travel=Infinity
       for(const v of stack){
         const jump=cost(a,v.a)+cost(e,v.e)+1.3*cost(h,v.h)
         const total=v.score+rate*jump*(3+(trace?15:6)*jump)
         if(total<travel){travel=total;parent=v}
       }
       variants.push({a,e,h,parent,score:bias+stance+penalty+(parent?travel:0)})
     }
     offer(0)
     for(const bias of trace?[0,.47,2.33]:[2.33])for(const orientation of spin){
        const delta=anchor.clone().applyQuaternion(orientation).negate()
        const hand=mark.clone().add(delta)
        const goal=hand.sub(s).applyQuaternion(to)
        const d=goal.length()
        if(d<.058||d>l.elbow.rest.length()+l.hand.rest.length()-.0001)continue
        const pole=rawPole.clone().normalize().addScaledVector(delta.normalize().applyQuaternion(to),bias)
        placeLimb(l.arm,l.elbow,l.hand,goal.add(l.arm.position),pole,to.clone().multiply(orientation))
        offer(.022+(trace?2.18:.096)*cost(orientation,standard))
     }
     stack=variants
   }
   let v=stack.reduce((a,z)=>a.score<z.score?a:z)
   for(let i=clock.length-1;i>=0;i--){
     for(const [j,x] of [v.a,v.e,v.h].entries())x.toArray(poses,offset(i,indices[j])+3)
     v=v.parent
   }
 }
}
