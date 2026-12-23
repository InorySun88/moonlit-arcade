import {V,Q} from './source.mjs'
const {min,max,abs,atan2,PI}=Math
// Limit twist in the bones and compensate in the children, keeping the weapon and wrists fixed.
export function unwind(bones,record,sides,poses,clock){
 const offset=(i,j)=>(bones.length*i+j)*10
 function capSpeed(turns,rate=22){
   const smooth=turns.slice()
   for(let r=0;r<24;r++)for(let i=1;i<smooth.length;i++){
     const v=smooth[i]-smooth[i-1],limit=rate*(clock[i]-clock[i-1])
     const over=.5*(v-max(-limit,min(v,limit)))
     smooth[i]-=over;smooth[i-1]+=over
   }
   return smooth
 }
 // A singular pole can also flip the actual elbow while the wrist keeps moving
 // smoothly. Limit the swivel around the shoulder-to-wrist line, not the stroke.
 const read=(i,j)=>Q().fromArray(poses,offset(i,j)+3).normalize()
 const write=(i,j,q)=>q.toArray(poses,offset(i,j)+3)
 for(const side of sides){
   const [a,e,h]=side.slice(3).map(n=>record[n])
   const p=V().fromArray(poses,offset(0,e)),w=V().fromArray(poses,offset(0,h))
   const data=[],swivel=[]
   for(let i=0;i<clock.length;i++){
     const upper=read(i,a),lower=upper.clone().multiply(read(i,e))
     const arm=p.clone().applyQuaternion(upper)
     const axis=w.clone().applyQuaternion(lower).add(arm).normalize()
     const pole=arm.projectOnPlane(axis).normalize()
     const last=data.at(-1)
     if(!last)swivel.push(0)
     else{
       const prev=last.pole.clone().applyQuaternion(Q().setFromUnitVectors(last.axis,axis))
       swivel.push(swivel.at(-1)+atan2(axis.dot(V().crossVectors(prev,pole)),prev.dot(pole)))
     }
     data.push({axis,pole,upper,lower,palm:lower.clone().multiply(read(i,h))})
   }
   const smooth=capSpeed(swivel,15)
   const target=data.map(x=>x.palm.clone())
   const layers=bones.flatMap((j,k)=>j.parent===side[3]&&k!==e?[k]:[])
   for(const [i,row] of data.entries()){
     const correction=Q().setFromAxisAngle(row.axis,smooth[i]-swivel[i])
     const top=correction.clone().multiply(row.upper)
     write(i,a,top)
     write(i,h,correction.clone().multiply(row.lower).invert().multiply(target[i]))
     for(const trim of layers)write(i,trim,top.clone().invert().multiply(row.upper).multiply(read(i,trim)))
   }
 }
 for(const side of sides)for(const parent of [3,4]){
   const j=record[side[parent]],end=record[side[parent+1]]
   const children=bones.flatMap((b,k)=>b.parent===side[parent]?[k]:[])
   const axis=V().fromArray(poses,offset(0,end)).normalize()
   let previous
   const turns=[]
   for(let i=0;i<clock.length;i++){
     const q=Q().fromArray(poses,offset(i,j)+3).normalize()
     if(!previous)turns.push(0)
     else{
       const from=axis.clone().applyQuaternion(previous),to=axis.clone().applyQuaternion(q)
       const d=Q().setFromUnitVectors(from,to).multiply(previous).invert().multiply(q)
       let a=2*atan2(d.x*axis.x+d.y*axis.y+d.z*axis.z,d.w)
       if(a>PI)a-=2*PI
       if(a< -PI)a+=2*PI
       turns.push(turns.at(-1)+a)
     }
     previous=q
   }
   const smooth=capSpeed(turns)
   for(const [i,value] of smooth.entries()){
     if(abs(value-turns[i])<1e-7)continue
     const c=Q().setFromAxisAngle(axis,value-turns[i]),k=offset(i,j)
     Q().fromArray(poses,k+3).multiply(c).toArray(poses,k+3)
     c.invert()
     for(const h of children){
       const l=offset(i,h)
       Q().fromArray(poses,l+3).premultiply(c).toArray(poses,l+3)
       if(h!==end)V().fromArray(poses,l).applyQuaternion(c).toArray(poses,l)
     }
   }
 }
}
