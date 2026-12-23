import {V,Q,pos,ori,rot} from './source.mjs'
import {role} from './role.mjs'
import {fade,clamp} from '../../../../../dist/geometry.js'
import {placeLimb,elbowPole} from '../../../../../dist/footwork.js'
import * as T from '../../../../../dist/vendor/three.js'
const {PI,min,max,abs,sin,cos,hypot}=Math
export const shaft=rot(PI*.5)
// The character sheet and card both place the sun dial in her anatomical right hand.
// Reflect authored stage motion in the actor's sagittal plane. Preserve the silver gait and combat takes.
export function rightLead(b){
 const reflect=j=>{
   j.position.x*=-1
   j.quaternion.y*=-1;j.quaternion.z*=-1
 }
 for(const k of ['Pelvis','Spine','Ribs','Neck','Head','Cloak','Skirt','Sundial','Seal'])if(b[k])reflect(b[k])
 const q=Q(),p=V()
 for(const [a,z] of [...role.limbs[0].map((n,i)=>[n,role.limbs[1][i]]),...['Wing','Gear','Pinion','Train'].map(n=>['Right'+n,'Left'+n])]){
    const r=b[a],l=b[z]
    p.copy(r.position);q.copy(r.quaternion)
    r.position.copy(l.position);r.quaternion.copy(l.quaternion)
    l.position.copy(p);l.quaternion.copy(q)
    reflect(l);reflect(r)
 }
}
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
 if(d.form==='gait'){
    b.LeftTrain.rotateY(.239);b.LeftTrain.scale.x*=.71;b.LeftTrain.position.z-=.191;b.LeftTrain.position.x-=.123
    // On the march the upper hand carries the staff beyond the train. Both arms keep their swing.
    const h=b.LeftHand
    const angle=-.033
    const arm=b.LeftArm
    arm.quaternion.copy(ori(arm.parent).invert().multiply(rot(0,0,.204)).multiply(ori(arm)))
    const axis=V(sin(angle),.935+.012*cos(2*PI*t/d.seconds),.34).normalize()
    const q=down(V(-1,.434,-.084),axis,1)
    const hold=q.clone()
    h.quaternion.copy(ori(h.parent).invert().multiply(hold))
    const at=h.localToWorld(V(...role.anchors[1])).addScaledVector(axis,.162)
    put(prop,at,q.multiply(shaft).multiply(rot(0,1.496)))
    return
 }
 let center=pos(prop),q=ori(prop),span=.262
 if(d.name==='Display'){
   center.set(.027,1.006,.367)
   q=rot(.071,0,-1.513)
   span=.661
 }
 if(!ref&&['Idle','Invitation'].includes(d.name))span=.26
 slide=0
 if(path){
   center=path.center.clone();q=path.q.clone();slide=path.grip


 }
 if(d.name==='Recover')center.z+=.174*fade(t,.288,.398)*fade(t,1.977,1.744)
 const axis=V(0,1,0).applyQuaternion(q)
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
 if(d.name==='phase_3'&&axis.y>.57){
   // Tilt from the tip on high bells, rather than extending either arm beyond its reach.
   const top=center.clone().addScaledVector(axis,role.tip[1])
   const shift=axis.clone().addScaledVector(V(-.013,0,.009).applyQuaternion(ori(b.Origin)),fade(axis.y,.57,.75)).normalize()
   q.premultiply(Q().setFromUnitVectors(axis,shift))
   axis.copy(shift);center.copy(top).addScaledVector(axis,-role.tip[1])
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

// For a crossed cut search the roll around the hilt, keeping both shaft targets fixed.
// Penalise contact first, then minimise joint travel along the whole take.
export function seating(b,legs,order,poses,clock){
 const count=order.length,prop=b[role.grip[0]]
 const offset=(i,j)=>(count*i+j)*10
 const cost=(a,z)=>1-min(1,abs(a.dot(z)))
 const spin=Array.from({length:32},(_,i)=>rot(-PI/2).multiply(rot(0,0,i*PI/16)))
 const pt=V()
 function margin(v,w,r){
    let best=.2
    for(let i=0;i<=12;i++){
       const {x,y,z}=pt.lerpVectors(v,w,i/12)
       const radius=r*(1-.35*(i/12)**3)
       const base=max(hypot(x,z)-(y<-.75?.035:.016),role.bottom[1]-y,y-.741)
       const head=max(abs(x)-.28,abs(z)-.069,abs(y-.803)-.143)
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
       const room=min(margin(s,elbow,.067),margin(elbow,wrist,.067))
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
