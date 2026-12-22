import {V} from './source.mjs'
import {role} from './role.mjs'
import * as T from '../../../../../dist/vendor/three.js'
const {abs,min,max,hypot}=Math
const verts=new WeakMap()
function probe(mesh){
 const pick=(r,n=9)=>mesh.select(r,n)
 return {sole:mesh.feet.flat(),blade:pick(/^Weapon_/,3),alternate:pick(/^Bell_/,2),zones:{
   Body:pick(/Thigh|Knee|^Body_|^Skirt_|Gorget|Foot|Bishop_Face/,7),
   Cloth:pick(/Train|Cloak/,7),Veil:pick(/_Veil/,8),Hair:pick(/_Hair_|^Face_Ear/,26),
   Arm:pick(/Arm_|Elbow_/,11)
 }}
}
const p=V(),m=new T.Matrix4()
// Signed distances to the staff and bell envelopes, in metres. The visible crown tapers at the top.
export function boundary({x,y,z},bell=false){
 const u=abs(x),w=abs(z)
 if(bell)return min(
    max(hypot(x,y-.762)-.181,w-.3),
    max(y-.999,.611-y,u-.198,w-.213),
    max(y-.617,-.178-y,hypot(x,z)-(y<-.143?.022:.019)))
 return min(
   max(.466-y,y-.759,u-.154,w-.027),
   max(.577-y,y-.952,u-.18,w-.063),
   max(.633-y,y-1.006,u-.066,w-.097),
   max(y-.7,-.868-y,hypot(x,z)-(y<-.75?.027:.018)))
}
export function observe({add,records,gait,name,t}){
 for(const {mesh,b} of records){
   if(!verts.has(mesh))verts.set(mesh,probe(mesh))
   const {sole,blade,alternate,zones}=verts.get(mesh),bell=name.startsWith('Kata_')
   const low=(group,k)=>{
     let h=Infinity
     for(const a of group)h=min(h,mesh.point(a,p).y)
     if(group.length)add(k,1000*h,'min')

   }
   low(sole,'minSoleMm');low(zones.Cloth,'minHemMm');low(bell?alternate:blade,'minBladeGroundMm')
   m.copy(b[role.grip[+bell]].matrixWorld).invert()
   let free=.085
   for(const [name,list] of Object.entries(zones)){
     let d=.085
     for(const v of list){
       const {x,y,z}=mesh.point(v,p).applyMatrix4(m)
       if(abs(z)>(bell?.387:.181)||y<-.95||y>1.25||abs(x)>.304)continue
       d=min(d,boundary(p,bell))
     }
     free=min(d,free)
     add('minBlade'+name+'Mm',1000*d,'min')
   }
   add('minBladeMm',1000*free,'min')
   for(const [i,limb] of role.limbs.entries()){
     const side=limb[5]
     if(!bell&&side!==role.lead+'Hand')continue
     const hand=b[side]
     const {x,y,z}=p.fromArray(role.anchors[i]).applyMatrix4(hand.matrixWorld).applyMatrix4(m)
     const dist=1000*hypot(x,z)
     add('axisMm',dist)
     const range=bell?role.auxGrip:role.shaft
     add('minGripMarginMm',min(y-range[0],range[1]-y)*1000,'min')
     add('minAxisMarginMm',role.radius*1000-dist,'min')
   }
 }
}
