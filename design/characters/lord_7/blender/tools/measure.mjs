import {V} from './source.mjs'
import {release} from './wield.mjs'
import {role} from './role.mjs'
import * as T from '../../../../../dist/vendor/three.js'
const {abs,min,max,hypot}=Math
const verts=new WeakMap()
function probe(mesh){
 const pick=(r,n=9)=>mesh.select(r,n)
 return {sole:mesh.feet.flat(),blade:pick(/^Weapon_/,3),bow:pick(/^Bow_/,2),zones:{
   Body:pick(/Thigh|Knee|Foot|^Body_|^Skirt_|Jinri_Face|Face_Neck/,11),
   Cloth:pick(/Train|^Ornament_.*_(09[234]|099|10[01])$/,9),Hair:pick(/_Hair_|^Face_Ear|^Ornament_(Diadem|Time|Hours)|^Ornament_.*_02[4-7]$/,11),
   Arm:pick(/Arm_|Elbow_|^Ornament_.*_(03[5-9]|05[2-6])$/,7),Wing:pick(/Wing_|Gear_|Pinion_|^Halo|Dawn|Dusk/,12),
   Trim:pick(/^Ornament_.*_(06[2-9]|07[01])$/,7)
 }}
}
const p=V(),m=new T.Matrix4()
// Signed distances to envelopes in the blade frame, in metres. Both faces use the larger thickness.
export function boundary({x,y,z}){
 const u=abs(x),w=abs(z),r=hypot(x,z)
 return min(
   max(y-role.tip[1],.72-y,u-.038,w-.027),
   max(abs(y-.803)-.143,u-.28,w-.069),
   max(y-.753,-y+role.bottom[1],r-(y<-.755?.036:.0176)))
}
export function observe({add,records,gait,name,t}){
 for(const {mesh,b} of records){
   if(!verts.has(mesh))verts.set(mesh,probe(mesh))
   const {sole,blade,zones,bow}=verts.get(mesh)
   const low=(group,k)=>{
     let h=Infinity
     for(const a of group)h=min(h,mesh.point(a,p).y)
     if(group.length)add(k,1000*h,'min')
     if(k==='minBladeGroundMm')add('minFloorMarginMm',1000*h,'min')
   }
   const alt=name.startsWith('Kata_')
   low(sole,'minSoleMm');low(zones.Wing,'minWingGroundMm');low(zones.Cloth,'minHemMm');low(alt?bow:blade,'minBladeGroundMm')
   m.copy(b[role.grip[+alt]].matrixWorld).invert()
   let free=.085
   for(const [name,list] of Object.entries(zones)){
     let d=.085
     for(const v of list){
       const {x,y,z}=mesh.point(v,p).applyMatrix4(m)
       if(alt){
         if(abs(x)>.11||abs(y)>.86||abs(z)>.24)continue
         const h=abs(y),r=h<.109?.017:h<.62?.036:.046
         const depth=h<.341?.176*h:h<.53?.06-.26*(h-.34):h<.7?.011-.69*(h-.53):-.109+.266*(h-.7)
         d=min(d,max(hypot(x,z-depth)-r,h-.834))
         continue
       }
       if(abs(z)>.122||y<-.961||y>1.309||abs(x)>.302)continue
       d=min(d,boundary(p))
     }
     free=min(d,free)
     add('minBlade'+name+'Mm',1000*d,'min')
   }
   add('minBladeMm',1000*free,'min')
   for(const [i,limb] of role.limbs.entries()){
     const side=limb[5]
     if((gait||alt)&&!i||release(name,t)>0&&i)continue
     const hand=b[side]
     const {x,y,z}=p.fromArray(role.anchors[i]).applyMatrix4(hand.matrixWorld).applyMatrix4(m)
     const dist=1000*hypot(x,z)
     add('axisMm',dist)
     add('minGripMarginMm',(alt?.105-abs(y):min(y-role.shaft[0],role.shaft[1]-y))*1000,'min')
     add('minAxisMarginMm',role.radius*1000-dist,'min')
   }
 }
}
