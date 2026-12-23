import {V} from './source.mjs'
import {release,stake} from './wield.mjs'
import {role} from './role.mjs'
import * as T from '../../../../../dist/vendor/three.js'
const {abs,min,max,hypot}=Math
const verts=new WeakMap()
function probe(mesh){
 const pick=(r,n=9)=>mesh.select(r,n)
 return {legs:[pick(/^LeftThigh_/,1),pick(/^RightThigh_/,1)],palm:pick(/^LeftHand_Grip_/,1),sole:mesh.feet.flat(),blade:pick(/^Weapon_/,3),zones:{
   Body:pick(/Thigh|Knee|^Body_|^Skirt_|Gorget|Foot|Frost_Face|Face_Neck/,16),
   Wing:pick(/^Ice_/,2),Cloth:pick(/Train|Cloak|Sleeve|_11[678]$|_12[345]$/,8),Hair:pick(/_Hair_|^Face_Ear|^Ornament_Pin|^Ornament_Crystal/,11),
   Arm:pick(/Arm_|Elbow_/,11)
 }}
}
const p=V(),m=new T.Matrix4()
// Signed distances to envelopes in the blade frame, in metres. Both faces use the larger thickness.
export function boundary({x,y,z}){
 const u=abs(x),w=abs(z),r=clamp((y-.197)/1.018)
 return min(
   max(y-1.215,.197-y,abs(x-.109*r*r)-.026*(1-r**6)-.005,w-.016),
   max(abs(y-.208)-.055,u-.071,w-.046),
   max(y-.197,-y+role.bottom[1],hypot(x,z)-(y<-.197?.029:.017)))
}
function clamp(t){return min(1,max(0,t))}
export function observe({add,records,gait,name,t}){
 for(const {mesh,b} of records){
   if(!verts.has(mesh))verts.set(mesh,probe(mesh))
   const {legs,palm,sole,blade,zones}=verts.get(mesh)
   const low=(group,k)=>{
     let h=Infinity
     for(const a of group)h=min(h,mesh.point(a,p).y)
     if(group.length)add(k,1000*h,'min')
     if(k==='minBladeGroundMm')add('minFloorMarginMm',1000*h+450*stake(name,t),'min')
   }
   low(sole,'minSoleMm');low(zones.Cloth,'minHemMm');low(blade,'minBladeGroundMm')
   m.copy(b[role.grip[0]].matrixWorld).invert()
   let free=.085
   if(name==='Display'){
     if(t<.001){
       const hips=['Left','Right'].map(n=>[b[n+'Thigh'],b[n+'Knee']].map(j=>V().setFromMatrixPosition(j.matrixWorld)))
       const surface=legs.map(a=>a.map(v=>mesh.point(v,V())))
       for(let y=.602;y<.922;y+=.02){
          const [l,r]=hips.map(([p,q])=>p.clone().lerp(q,(p.y-y)/(p.y-q.y)))
          const dir=l.sub(r).normalize()
          const [a,z]=surface.map((vv,i)=>{
             const values=vv.filter(v=>abs(v.y-y)<.009).map(v=>v.dot(dir))
             return i?max(...values):min(...values)
          })
          if(Number.isFinite(a-z))add('minThighSectionMm',1000*(a-z),'min')
       }
     }
     let gap=.091
     for(const v of palm)gap=min(gap,boundary(mesh.point(v,p).applyMatrix4(m)))
     add('minGuidePalmMm',gap*1000,'min')
     free=min(free,gap)
   }
   for(const [name,list] of Object.entries(zones)){
     let d=.085
     for(const v of list){
       const {x,y,z}=mesh.point(v,p).applyMatrix4(m)
       if(abs(z)>.122||y<-.384||y>1.309||abs(x)>.226)continue
       d=min(d,boundary(p))
     }
     free=min(d,free)
     add('minBlade'+name+'Mm',1000*d,'min')
   }
   add('minBladeMm',1000*free,'min')
   for(const [i,limb] of role.limbs.entries()){
     const side=limb[5]
     if(name==='Display'&&i)continue
     if((gait||release(name,t)>0)&&side!==role.lead+'Hand')continue
     const hand=b[side]
     const {x,y,z}=p.fromArray(role.anchors[i]).applyMatrix4(hand.matrixWorld).applyMatrix4(m)
     const dist=1000*hypot(x,z)
     add('axisMm',dist)
     add('minGripMarginMm',min(y-role.shaft[0],role.shaft[1]-y)*1000,'min')
     add('minAxisMarginMm',role.radius*1000-dist,'min')
   }
 }
}
