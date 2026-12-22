import {V,Q,pos,ori,rot} from './source.mjs'
import {role} from './role.mjs'
import {fade} from '../../../../../dist/geometry.js'

export function twine(b,d,i,src){
 const swap=d.form==='kata'
 const h=b.Thorn
 h.position.fromArray(role.anchors[0])
 h.quaternion.copy(rot(Math.PI/2))
 h.scale.setScalar(swap?1:.00001)
 if(swap)b.Stem.scale.setScalar(.00001)
 const socket=h.localToWorld(V(0,.22,0))
 const points=[]
 if(swap){
   const row=d.silver[i],q=src.facing.clone().invert()
   for(let j=0;j<=40;j++)points.push(V().fromArray(row,row.length-123+j*3).sub(src.at).applyQuaternion(q))
   const delta=socket.clone().sub(points[0])
   for(let j=0;j<=40;j++)points[j].addScaledVector(delta,fade(j,14,0))
   const zones=[[pos(b.Ribs),.263],[pos(b.Pelvis),.26],[b.Head.localToWorld(V(0,.134,0)),.227]]

   // Clear the crown on the opening coil. Preserve the exact contact on every beat.
   if(d.move==='draw'){
     const u=fade(i,2,6)*fade(i,12,9)
     for(let j=2;j<=40;j++){
       const blend=fade(j,5,35)
       points[j].x-=u*.539*blend
       points[j].y+=.437*fade(i,5,8)*fade(i,12,9)*blend
     }
   }
   const f=d.clock[i]*60
   for(let j=1;j<40;j++){
     const env=fade(j,0,6)*fade(j,27,15)
     if(d.move==='draw')points[j].z+=.159*env*fade(f,21,25)*fade(f,40,36)
     if(['sweep','spin','wheel'].includes(d.move))points[j].z+=.332*env*fade(f,33,39)*fade(f,49,46)
     if(d.name.endsWith('_18'))points[j].z+=.241*env*fade(f,62,65)*fade(f,73,70)
   }
   const paths=points.map(p=>p.clone())
   for(let iter=0;iter<9;iter++){
     for(let j=1;j<40;j++){
       const p=points[j]
       const delta=points[j-1].clone().sub(paths[j-1]).add(points[j+1]).sub(paths[j+1]).multiplyScalar(.5)
       p.lerp(paths[j].clone().add(delta),.35)
       for(const [c,r] of zones){
          const a=p.clone().sub(c)
          if(a.length()<r)p.copy(c).add(a.setLength(r))
       }
       p.y=Math.max(.039,p.y)
     }
     for(let j=0;j<36;j++)for(let k=j+5;k<=40;k++){
       const a=points[k].clone().sub(points[j]),r=.047-(j+k)*.00018
       if(a.length()<r){
         a.setLength((r-a.length())*(j===0||k===40?1:.5))
         if(k!==40)points[k].add(a)
         if(j)points[j].sub(a)
       }
     }
   }
 }
 const tangent=V(0,1,0),q=Q()
 for(let j=0;j<=40;j++){
   const o=b['Vine'+j]
   o.scale.setScalar(swap?1:.00001)
   if(!swap){o.position.set(0,j?1:.22,0);o.quaternion.identity();continue}
   const z=points[Math.min(40,j+1)].clone().sub(points[Math.max(0,j-1)]).normalize()
   q.premultiply(Q().setFromUnitVectors(tangent,z)).normalize()
   if(j===0){o.position.set(0,.22,0);o.quaternion.copy(ori(h).invert().multiply(q))}
   else{o.position.copy(points[j]);o.quaternion.copy(q)}
   tangent.copy(z)
 }
}
