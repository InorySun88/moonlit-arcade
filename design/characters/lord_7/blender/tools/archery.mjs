import {V,Q,pos,ori,rot} from './source.mjs'
import {role} from './role.mjs'
import {fade} from '../../../../../dist/geometry.js'
export function payload(d,i){
 const row=d.silver[i].slice(-58),at=k=>V().fromArray(row,k),turn=k=>Q().fromArray(row,k).normalize()
 const arrows=Array.from({length:5},(_,i)=>({point:at(18+i*8),q:turn(21+i*8),on:!!row[25+i*8]}))
 return {pull:row[3],flight:row[4],point:at(8),q:turn(11),string:at(15),arrows}
}
export function bow(b,d,i,src,solve){
 const on=d.form==='kata',h=b.Bow
 h.position.fromArray(role.anchors[1]);h.quaternion.copy(rot(Math.PI/2))
 h.scale.setScalar(on?1:.00001)
 if(on)b.Sundial.scale.setScalar(.00001)
 const input=on?payload(d,i):null
 const inverse=on?src.facing.clone().invert():null
 const undo=p=>p.clone().sub(src.at).applyQuaternion(inverse)
 const n=b.Nock
 n.scale.setScalar(on?1:.00001)
 if(!on)n.position.copy(pos(h))
 else{
   const q=inverse.clone().multiply(input.q)
   const k=fade(input.point.clone().sub(src.at).applyQuaternion(inverse).y,1.334,1.035)
   q.premultiply(rot(-.374*k,0,-.109*k))
   const relative=q.clone().multiply(rot(-Math.PI/2))
   const goal=undo(input.point).sub(V(...role.anchors[1]).applyQuaternion(relative))
   const pole=pos(b.LeftElbow).sub(pos(b.LeftArm))
   solve(b.LeftArm,b.LeftElbow,b.LeftHand,goal,pole,relative)
   n.position.copy(undo(input.string))
   if(!input.flight&&input.pull>.06){
     const r=ori(b.RightHand)
     const point=n.position.clone().sub(V(...role.anchors[0]).applyQuaternion(r))
     const w=pos(b.RightHand).lerp(point,fade(input.pull,.43,.91))
     solve(b.RightArm,b.RightElbow,b.RightHand,w,pos(b.RightElbow).sub(pos(b.RightArm)),r)
   }
 }
 for(let j=0;j<5;j++){
    const v=b['Bolt'+j],shot=input?.arrows[j]
    v.scale.setScalar(shot?.on?1:.00001)
    if(shot?.on){
       v.position.copy(undo(shot.point));v.quaternion.copy(inverse).multiply(shot.q)
    }else{
       const preview=(k)=>k<0||k>=d.clock.length?null:payload(d,k).arrows[j]
       const take=on&&(preview(i+1)?.on?preview(i+1):preview(i-1)?.on?preview(i-1):null)
       if(take){v.position.copy(undo(take.point));v.quaternion.copy(inverse).multiply(take.q)}
       else{v.position.set(0,1,0);v.quaternion.identity()}
    }
 }
 return on?1-fade(input.pull,.11,.82):0
}
