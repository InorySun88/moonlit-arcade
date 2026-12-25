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
export const release=(name,t)=>name==='Recover'?fade(t,.19,.431)*fade(t,1.931,1.627):0
export const stake=(name,t)=>name==='Recover'?fade(t,.525,.581)*fade(t,1.56,1.483):0
export function wield(b,legs,d,t,ref){
 const prop=b[role.grip[0]]
 combat=!!ref
 if(!t)history=null
 step=history?min(1/60,t-history.t):1
 if(d.form==='gait'){
    b.LeftTrain.rotateY(.47);b.LeftTrain.scale.x*=.827
    // On the march the upper hand carries the sword clear of the mantle. Both arms keep their swing.
    const h=b.LeftHand
    const angle=-5*PI/19
    const axis=V(cos(angle),-.591+.012*cos(2*PI*t/d.seconds),sin(angle)).normalize()
    const q=down(V(0,1,0),axis,1)
    const hold=q.clone().multiply(rot(0,PI)).multiply(rot(0,0,5*PI/12))
    h.quaternion.copy(ori(h.parent).invert().multiply(hold))
    const at=h.localToWorld(V(...role.anchors[1])).addScaledVector(axis,.110)
    put(prop,at,q.multiply(shaft).multiply(rot(0,.76)))
    return
 }
 let {center,q,span}=ref?standard(ref):{center:pos(prop),q:ori(prop),span:.14}
 if(d.name==='Display'){
   center.set(-.296,1.327,.309)
   q=rot(0,.014,-1.341)
   span=.139
 }
 if(!ref&&['Idle','Invitation'].includes(d.name))span=.158
 const axis=V(0,1,0).applyQuaternion(q)
 const rt=60*t
 const arc=(a,b,c,d)=>fade(rt,a,b)*fade(rt,d,c)
 const local=ori(prop.parent)
 function steer(v,w=1,lock=true){
   const n=axis.clone().lerp(v.applyQuaternion(local),w).normalize()
   if(lock)center.addScaledVector(axis,role.tip[1]).addScaledVector(n,-role.tip[1])
   q.premultiply(Q().setFromUnitVectors(axis,n));axis.copy(n)
 }
 if(d.name==='phase_2'){
   const k=arc(4,10,17,25.66),p=arc(25.72,31,42,49)
   const from=pos(prop.parent)
   const target=V(.356,-.072,.143).applyQuaternion(local).add(from)
   center.lerp(target,k)
   center.add(V(.089,0,.162).applyQuaternion(local).multiplyScalar(arc(-5,0,6,10)+arc(17,20,22,25.67)))
   steer(V(-.275,-.224,-.934),k*.714,false)
   center.add(V(.048,0,.136).multiplyScalar(p).applyQuaternion(local))
 }
 if(d.name==='phase_3'){
   const h=arc(19,24,29.5,34)+arc(45,49,56,62)
   center.add(V(0,.028,.069).applyQuaternion(ori(b.Origin)).multiplyScalar(arc(23,26,27,29.1)+arc(29.14,30,33.8,36.5)+arc(47,49,50,52.1)+arc(52.13,53.6,56,59)))
   if(h){
     const n=axis.clone().applyQuaternion(local.clone().invert())
     n.x-=.102*h;n.z-=.084*h;n.y+=.04*h
     steer(n.normalize().applyQuaternion(local).applyQuaternion(rot(.098*h,.104*h)).applyQuaternion(local.clone().invert()))
   }
 }
 if(d.name==='Invitation')center.add(V(0,0,.066*arc(73,79,86,92)).applyQuaternion(local))
 if(d.name==='Recover')span*=1-.36*arc(9,19,106,119)
 if(d.name==='Recover')center.add(V(.023,0,.101).multiplyScalar(arc(13,21,111,122)).applyQuaternion(local))
 const rest=release(d.name,t),sunk=stake(d.name,t)
 if(rest)span*=1-rest
 q=guide(q,axis,history,step*16)
 const hands=[]
 const fixed=d.beats?.some(x=>abs(x-t)<.019)
 const pan=(a,b,c,d)=>fade(t,a,b)*fade(t,d,c)
 const mid=pos(b.Ribs),side=ori(b.Ribs)
 const face=pos(b.Head).add(V(0,.087,0).applyQuaternion(ori(b.Head)))
 const bodies=[[mid,.173],[mid.clone().add(V(0,.104,.025).applyQuaternion(side)),.168],
   [pos(b.Pelvis),.173],[pos(b.Spine),.169],[face,.197], [pos(b.Head),.161]]
 for(const l of legs){
   const n=pos(l.thigh),k=pos(l.shin)
   bodies.push([n.lerp(k,.39),.144],[k,.104],[pos(l.arm),.11],
      [mid.clone().add(V(.214*l.s,.106,.037).applyQuaternion(side)),.106])
 }
 // Take a shorter travel grip for the long thrusts. Keep the original reach reference in the audit.
 if(ref){
   const contact=Math.min(...d.beats.map(x=>abs(x-t)))
   center.addScaledVector(axis,(.071+.078*fade(contact,.107,.019))*fade(axis.z,.41,.935))
 }
 const reach=legs.map(l=>l.elbow.rest.length()+l.hand.rest.length()-.001)
 // Clip the centre against the two reach spheres. Never stretch the forearms.
 for(let i=0;i<24;i++){
   if(!fixed&&i<12&&d.name!=='Display'&&!(d.name==='phase_2'&&rt<25)&&!(d.name==='phase_3'&&rt>22&&rt<36)){
    for(const [o,r] of bodies){
     const rel=o.clone().sub(center)
     const along=clamp(axis.dot(rel),role.bottom[1],role.tip[1])
     const away=axis.clone().multiplyScalar(along).sub(rel)
     const length=away.length()
     const border=r+(along<.116?.037:along<.298?.116:.054)
     if(length<border){
       if(away.z<.043&&abs(away.x)<length*.943)away.z=.113
       center.add(away.setLength(border-length))
     }
    }
   }
   const drop=min(role.tip[1]*axis.y,role.bottom[1]*axis.y)-.006+.45*sunk
   const dy=min(0,center.y+drop)
   center.y-=dy
   let peak=-dy
   for(const l of legs){
     if(rest>.25&&l.i===0||d.form==='study'&&l.i)continue
     const {hand,shoulder}=palm(l,center,axis,span)
     const offset=hand.sub(shoulder),r=offset.length()
     const k=clamp(r,.058,reach[l.i])-r
     if(abs(k)>1e-6)center.addScaledVector(offset,k/r)
     peak=max(peak,abs(k))
   }
   if(peak<.00001&&i>=3)break
 }
 for(const l of legs){
   if(d.form==='study'&&l.i)continue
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
       const base=max(hypot(x,z)-(y<-.127?.029:.018),role.bottom[1]-y,y-.203)
       const head=max(abs(x)-.129,abs(z)-.036,abs(y-.21)-.064)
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
