import {V} from './source.mjs'
import {role} from './role.mjs'
import * as T from '../../../../../dist/vendor/three.js'
const {abs,min,max,hypot}=Math
const verts=new WeakMap()
function probe(mesh){
 const pick=(r,n=9)=>mesh.select(r,n)
 return {sole:mesh.feet.flat(),blade:pick(/^Weapon_/,3),zones:{
   Body:pick(/Thigh|Knee|^Body_|^Skirt_|Gorget|Foot|Chifei_Face/,7),
   Cloth:pick(/Train|Cloak/,7),Trim:pick(/^Ornament_/,11),Hair:pick(/_Hair_|^Face_Ear/,26),
   Arm:pick(/Arm_|Elbow_/,11)
 }}
}
const p=V(),m=new T.Matrix4()
// Envelope for blade, quillons, cage guard, grip and pommel.
export function boundary({x,y,z}){
 const u=abs(x),w=abs(z),r=hypot(x,z)
 return min(max(.182-y,y-1.216,u-.023,w-.027),
   max(.14-y,y-.27,u-.114,w-.054),
   max(.124-y,y-.273,u-.104,w-.092),
   max(.105-y,y-.195,abs(x-.036)-.045,w-.012),
   max(y-.19,-.083-y,r-(y<-.053?.021:.018)))
}
export function observe({add,records,gait,name,t}){
 for(const {mesh,b} of records){
   if(!verts.has(mesh))verts.set(mesh,probe(mesh))
   const {sole,blade,zones}=verts.get(mesh)
   const low=(group,k)=>{
     let h=Infinity
     for(const a of group)h=min(h,mesh.point(a,p).y)
     if(group.length)add(k,1000*h,'min')

   }
   low(sole,'minSoleMm');low(zones.Cloth,'minHemMm');low(blade,'minBladeGroundMm')
   m.copy(b[role.grip[0]].matrixWorld).invert()
   let free=.085
   for(const [name,list] of Object.entries(zones)){
     let d=.085
     for(const v of list){
       const {x,y,z}=mesh.point(v,p).applyMatrix4(m)
       if(abs(z)> .181||y<-.386||y>1.25||abs(x)>.304)continue
       d=min(d,boundary(p))
     }
     free=min(d,free)
     add('minBlade'+name+'Mm',1000*d,'min')
   }
   add('minBladeMm',1000*free,'min')
   for(const [i,limb] of role.limbs.entries()){
     const side=limb[5]
     if(side!==role.lead+'Hand')continue
     const hand=b[side]
     const {x,y,z}=p.fromArray(role.anchors[i]).applyMatrix4(hand.matrixWorld).applyMatrix4(m)
     const dist=1000*hypot(x,z)
     add('axisMm',dist)
     const range=role.shaft
     add('minGripMarginMm',min(y-range[0],range[1]-y)*1000,'min')
     add('minAxisMarginMm',role.radius*1000-dist,'min')
   }
 }
}
