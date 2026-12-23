// Search near the recorded pole, keeping the tip fixed where the two arms can still reach.
// The two hands may slide together, but retain their order and source separation.
import {V,Q,pos,ori} from './source.mjs'
import {role} from './role.mjs'
import {clamp,fade} from '../../../../../dist/geometry.js'
const {min,max,abs,hypot,sqrt,cos,sin,PI}=Math
const samples=[[0,0]]
for(let j=1;j<=14;j++)for(let k=0;k<j*6;k++){
 const a=2*PI*k/(6*j)
 samples.push([cos(a)*j*.045,sin(a)*j*.045])
}
function envelope(b,legs){
 const list=[]
 function ball(o,x,y,z,r){const p=o.localToWorld(V(x,y,z));list.push([p.x,p.y,p.z,r])}
 for(const s of [-1,1]){
   ball(b.Spine,s*.081,.044,.013,.127)
   ball(b.Ribs,s*.069,-.045,.026,.133)
   ball(b.Ribs,s*.082,.011,.095,.157)
   ball(b.Ribs,s*.095,.096,0,.119)
   ball(b.Pelvis,s*.092,.032,.006,.138)
   ball(b.Pelvis,s*.148,-.173,0,.128)
   ball(b.Pelvis,s*.09,-.192,.082,.125)
   ball(b.Pelvis,s*.083,-.161,-.089,.116)
   ball(b.Pelvis,s*.085,-.033,.059,.137)
 }
 for(const l of legs){
   ball(l.arm,0,0,0,.092)
   ball(l.thigh,0,-.139,0,.107)
   ball(l.thigh,0,-.296,0,.098)
   ball(l.shin,0,-.007,0,.081)
   ball(l.shin,0,-.209,0,.068)
 }
 ball(b.Pelvis,0,-.138,.132,.118)
 ball(b.Neck,0,.014,0,.093)
 ball(b.Head,0,.097,-.027,.155)
 ball(b.Head,0,.184,.052,.191)
 ball(b.Fringe,0,-.226,.059,.15)
 for(const z of [-.08,-.174,-.244])ball(b.Mane,0,.098+z*2.46,z,.159)
 for(const s of [-1,1]){
   ball(b.Bloom,s*.168,.002,.119,.153)
   ball(b.Bloom,s*.269,-.287,.074,.137)
   ball(b.Bloom,s*.343,-.415,.02,.153)
 }
 return list
}
export function options(b,legs,d,t,raw,combat){
 const {span,center,q}=raw
 const front=role.tip[1],end=role.bottom[1]
 const axis=V(0,1,0).applyQuaternion(q)
 const tip=center.clone().addScaledVector(axis,front)
 const forward=ori(b.Origin)
 const A=V(1,0,0).applyQuaternion(forward).projectOnPlane(axis)
 if(A.lengthSq()<.01)A.copy(V(0,0,1).applyQuaternion(forward).projectOnPlane(axis))
 A.normalize()
 const B=V().crossVectors(axis,A).normalize()
 const spheres=envelope(b,legs),shoulders=legs.map(l=>pos(l.arm))
 const h=span*.5,mark=0
 const beat=min(...d.beats.map(x=>abs(x-t)*60))
 const reach=legs[0].elbow.rest.length()+legs[0].hand.rest.length()+.018
 const candidates=[]
 const side=d.form==='enemy'||d.form==='soul'
 const mid=pos(b.Ribs),undo=forward.clone().invert()
 const p=V(),r=V(),posHead=b.Head.localToWorld(V(0,.09,0))
 const sweep=side
 for(const [a,z] of samples){
    if(!sweep&&a*a+z*z>.167)continue
    const n=axis.clone().addScaledVector(A,a).addScaledVector(B,z).normalize()
    const C=tip.clone().addScaledVector(n,-front)
    const drop=min(C.y+n.y*end,tip.y,C.y+n.y*.72-.161*sqrt(max(0,1-n.y*n.y)))
    let lo=role.shaft[0]+h,hi=role.shaft[1]-h
    for(const [i,p] of shoulders.entries()){
      const x=p.x-C.x,y=p.y-C.y,z=p.z-C.z
      const dot=n.x*x+n.y*y+n.z*z
      const k=sqrt(max(0,reach*reach-x*x-y*y-z*z+dot*dot))
      const u=dot+(i?-h:h)
      lo=max(lo,u-k);hi=min(hi,u+k)
    }
    const grip=clamp(lo>hi?(lo+hi)*.5:clamp(mark,lo,hi),role.shaft[0]+h+.046,role.shaft[1]-h-.046)
    let dead=0
    for(const [i,p] of shoulders.entries()){
       const u=grip+(i?h:-h)
       const dist=hypot(p.x-C.x-u*n.x,p.y-C.y-u*n.y,p.z-C.z-u*n.z)
       dead+=max(0,dist-reach)**2
    }
    let lost=max(0,.015-drop)**2
    for(const [x,y,z,r] of spheres){
       const dx=x-C.x,dy=y-C.y,dz=z-C.z
       const u=clamp(dx*n.x+dy*n.y+dz*n.z,end,front)
       const bound=r+(u<-.354?.057:u>.355?.162:.031)
       const m=(dx-u*n.x)**2+(dy-u*n.y)**2+(dz-u*n.z)**2
       if(m<bound*bound)lost+=(bound-sqrt(m))**2
    }
    const delta=C.clone().sub(center).applyQuaternion(forward.clone().invert())
    if(d.form==='enemy'&&n.y<-.53){
      const head=posHead
      const u=clamp((head.y-C.y)/n.y,end,front)
      const z=C.z+u*n.z-head.z,x=C.x+u*n.x-head.x
      lost+=3*max(0,.327-z-abs(x)*.427)**2
    }
    if(d.name==='phase_2'&&t>.47)lost+=13*max(0,.42-C.z+.44*n.z)**2*fade(t,.474,.551)
    if(side&&axis.z>.086){
      p.copy(C).sub(mid).applyQuaternion(undo)
      r.copy(n).applyQuaternion(undo)
      const sideGap=p.x*r.z-p.z*r.x
      lost+=16*max(0,.34+sideGap)**2*fade(axis.z,.11,.638)*(d.name==='phase_2'?fade(t,.585,.503):1)
    }
    const cost=delta.lengthSq()+.641*(grip-mark)**2+1285*lost+(beat<.8?680:10)*dead
    candidates.push({delta,grip,q:Q().setFromUnitVectors(axis,n).multiply(q),center:C,mark,cost})
 }
 candidates.sort((a,b)=>a.cost-b.cost)
 return candidates.slice(0,32)
}
export function route(frames,times){
 for(let i=1;i<frames.length;i++)for(const c of frames[i]){
    let best=Infinity
    for(const a of frames[i-1]){
       const d=(c.grip-c.mark)-(a.grip-a.mark)
       const k=a.cost+6.12*(c.delta.distanceToSquared(a.delta)+.41*d*d)/max(.174,60*(times[i]-times[i-1]))
       if(k<best){best=k;c.parent=a}
    }
    c.cost+=best
 }
 let k=frames.at(-1).reduce((a,b)=>a.cost<b.cost?a:b)
 const path=[]
 for(;k;k=k.parent)path.unshift(k)
 return path
}
