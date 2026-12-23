import {V,Q,pos,ori,rot} from './source.mjs'
import {role} from './role.mjs'
import {fade,clamp} from '../../../../../dist/geometry.js'
import {placeLimb,elbowPole} from '../../../../../dist/footwork.js'
import * as T from '../../../../../dist/vendor/three.js'
const {PI,min,max,abs,sin,cos,hypot}=Math
export const shaft=rot(PI*.5)
export function standard(ref){
 const r=ref['right hand'],l=ref['left hand']
 const right=r.localToWorld(V(.0167,-.0652,.0147))
 const left=l.localToWorld(V(-.0167,-.0652,.0147))
 const center=right.clone().lerp(left,.5)
 const q=ori(r).multiply(shaft)
 return {center,q,span:right.distanceTo(left)}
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
 const normal=guide(down(v,axis,l.s).multiply(rot(0,0,-l.s*.196)),axis,history?.hands[l.i],step*(combat?29:24))
 const socket=V(...role.anchors[l.i])
 const hand=mark.sub(socket.applyQuaternion(normal))
 return {hand,normal,shoulder}
}
// The character sheet and card both place the sceptre in her anatomical right hand.
// Reflect authored stage motion in the actor's sagittal plane. Preserve the silver gait and combat takes.
export function rightLead(b){
 const reflect=j=>{
   j.position.x*=-1
   j.quaternion.y*=-1;j.quaternion.z*=-1
 }
 for(const k of ['Pelvis','Spine','Ribs','Neck','Head','Cloak','Skirt','Staff','Seal'])if(b[k])reflect(b[k])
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
 const prop=ref?b.Bell:b.Staff
 b.Bell.scale.setScalar(ref?1:.00001)
 b.Staff.scale.setScalar(ref?.00001:1)
 const active=ref?legs:[legs[0]]
 combat=!!ref
 if(!t)history=null
 step=history?min(1/60,t-history.t):1
 if(d.form==='gait'){
    const h=b.RightHand
    b.RightTrain.rotateY(-.34).rotateZ(.132)
    const axis=V(.306,.738,.748).normalize()
    const q=down(V(.7,.45,-.43),axis,-1)
    h.quaternion.copy(ori(h.parent).invert().multiply(q))
    const at=h.localToWorld(V(...role.anchors[0])).addScaledVector(axis,.242)
    put(prop,at,q.multiply(shaft))
    return
 }
 let {center,q,span}=ref?standard(ref):{center:pos(prop),q:ori(prop),span:0}
 if(ref)span=-span
 if(d.name==='Display'){
   center.set(-.399,.876,.273)
   q=rot(.016,0,.058)
   span=-.832
 }
 const axis=V(0,1,0).applyQuaternion(q)
 const originalAxis=axis.clone()
 const hands=[]
 const fixed=d.beats?.some(x=>abs(x-t)<.019)
 const end=ref?role.auxTip[1]:role.tip[1],low=ref?-.178:role.bottom[1]
 const mid=pos(b.Ribs),side=ori(b.Ribs)
 const face=pos(b.Head).add(V(0,.087,0).applyQuaternion(ori(b.Head)))
 const bodies=[[mid,.173],[mid.clone().add(V(0,.104,.025).applyQuaternion(side)),.168],
   [pos(b.Pelvis),.173],[pos(b.Spine),.169],[face,.197], [pos(b.Head),.161]]
 for(const l of legs){
   const n=pos(l.thigh),k=pos(l.shin)
   bodies.push([n.lerp(k,.39),.144],[k,.104],[pos(l.arm),.11],
      [mid.clone().add(V(.214*l.s,.106,.037).applyQuaternion(side)),.106])
 }
 const tip=center.clone().addScaledVector(axis,end)
 if(ref)center.addScaledVector(axis,(.14+.044*fade(mid.z,.14,.194)+.012*fade(mid.z,.221,.254))*fade(axis.z,.12,.932))
 if(ref)center.z+=.042*fade(abs(axis.x),.32,.69)*fade(center.y,1.32,1.072)
 if(ref&&d.move==='burst')center.z+=.086*fade(axis.y,.842,.944)+.049*fade(center.y,1.01,.92)*fade(axis.z,.79,.93)
 if(ref&&(d.move==='wheel'||d.move==='spin'))center.z+=.071*fade(axis.x,.548,.831)
 const reach=legs.map(l=>l.elbow.rest.length()+l.hand.rest.length()-.001)
 if(!ref&&d.name!=='Display'){
   const right=legs[0]
   axis.copy(sight(tip,axis,q,pos(right.arm),!t))
   center.copy(tip).addScaledVector(axis,-end)
   const slide=clamp(axis.dot(pos(right.arm).sub(center)),-.404,.404)
   span=-1.91*slide*fade(pos(right.arm).distanceTo(center),.365,.59)
 }
 // Clip the centre against the two reach spheres. Never stretch the forearms.
 for(let i=0;i<24;i++){
   if(ref&&!fixed&&i<12){
    for(const [o,r] of bodies){
     const rel=o.clone().sub(center)
     const along=clamp(axis.dot(rel),low,end)
     const away=axis.clone().multiplyScalar(along).sub(rel)
     const length=away.length()
     const border=r+(ref?(along<.549?.034:.198):(along<.55?.037:.142))
     if(length<border){
       if(away.z<.043&&abs(away.x)<length*.943)away.z=.113
       center.add(away.setLength(border-length))
     }
    }
   }
   const drop=ref?min(1.004*axis.y,low*axis.y,.762*axis.y-.302*hypot(axis.x,axis.z)-.16):min(end*axis.y,low*axis.y,.81*axis.y-.187*hypot(axis.x,axis.z))
   const reserve=ref?.017:.012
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
   const pole=elbowPole(V(),l.s,local.clone().normalize()).addScaledVector(radial,2.34)
   placeLimb(l.arm,l.elbow,l.hand,local.add(l.arm.position),pole,parent.multiply(normal))
 }
 q=guide(q.premultiply(Q().setFromUnitVectors(originalAxis,axis)),axis,history,step*17)
 history={axis,q,hands,t}
 put(prop,center,q)
}
// For a crossed cut search the roll around the hilt, keeping both shaft targets fixed.
// Penalise contact first, then minimise joint travel along the whole take.
export function seating(b,legs,order,poses,clock){
 const count=order.length,bell=legs.length>1,prop=bell?b.Bell:b.Staff
 const offset=(i,j)=>(count*i+j)*10
 const cost=(a,z)=>1-min(1,abs(a.dot(z)))
 const spin=Array.from({length:32},(_,i)=>rot(-PI/2).multiply(rot(0,0,i*PI/16)))
 const pt=V()
 function margin(v,w,r){
    let best=.2
    for(let i=0;i<=12;i++){
       const {x,y,z}=pt.lerpVectors(v,w,i/12)
       const radius=r*(1-.35*(i/12)**3)
       const base=max(hypot(x,z)-(y<-.127&&bell?.022:.019),(bell?-.179:-.868)-y,y-.78)
       const head=bell?max(abs(x)-.164,abs(z)-.291,abs(y-.762)-.162):max(abs(x)-.179,abs(z)-.069,abs(y-.746)-.22)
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
       const stance=.16*cost(a,original[0])+.16*cost(e,original[1])+.09*cost(h,original[2])
       let parent=null,travel=Infinity
       for(const v of stack){
         const jump=cost(a,v.a)+cost(e,v.e)+1.3*cost(h,v.h)
         const total=v.score+rate*jump*(3+6*jump)
         if(total<travel){travel=total;parent=v}
       }
       variants.push({a,e,h,parent,score:bias+stance+penalty+(parent?travel:0)})
     }
     offer(0)
     for(const orientation of spin){
        const delta=anchor.clone().applyQuaternion(orientation).negate()
        const hand=mark.clone().add(delta)
        const goal=hand.sub(s).applyQuaternion(to)
        const d=goal.length()
        if(d<.058||d>l.elbow.rest.length()+l.hand.rest.length()-.0001)continue
        const pole=rawPole.clone().normalize().addScaledVector(delta.normalize().applyQuaternion(to),2.33)
        placeLimb(l.arm,l.elbow,l.hand,goal.add(l.arm.position),pole,to.clone().multiply(orientation))
        offer(.022+.096*cost(orientation,standard))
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
