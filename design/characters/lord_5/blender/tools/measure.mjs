import {V} from './source.mjs'
import {release} from './wield.mjs'
import {role} from './role.mjs'
import * as T from '../../../../../dist/vendor/three.js'
const {abs,min,max,hypot}=Math
const verts=new WeakMap()
function probe(mesh){
 const pick=(r,n=9)=>mesh.select(r,n)
 return {sole:mesh.feet.flat(),blade:pick(/^Weapon_/,3),zones:{
   Body:pick(/Thigh|Knee|^Body_|^Skirt_|Gorget|Foot|Hailongji_Face|Face_Neck|_11[789]$|_12[456]$/,10),
   Cloth:pick(/Train|Cloak/,7),Hair:pick(/_Hair_|^Face_Ear|^Ornament_(Ear|Pearls|Coral)|^Ornament_.*_05[01234]$/,10),
   Arm:pick(/Arm_|Elbow_/,7),Tail:pick(/^Tail_/,4),Trim:pick(/^Ornament_.*_(06[2-8]|08[1-7]|09\d|10[0-2]|13[1-3])$/,7)
 }}
}
const p=V(),m=new T.Matrix4()
// Signed distances to envelopes in the blade frame, in metres. Both faces use the larger thickness.
export function boundary({x,y,z}){
 const u=abs(x),w=abs(z),r=hypot(x,z)
 return min(
   max(y-role.tip[1],.72-y,u-.038,w-.027),
   max(abs(y-.856)-.174,u-.224,w-.073),
   max(y-.753,-y+role.bottom[1],r-(y<-.755?.036:.0176)))
}
export function observe({add,records,gait,name,t}){
 for(const {mesh,b} of records){
   if(!verts.has(mesh))verts.set(mesh,probe(mesh))
   const {sole,blade,zones}=verts.get(mesh)
   const low=(group,k)=>{
     let h=Infinity
     for(const a of group)h=min(h,mesh.point(a,p).y)
     if(group.length)add(k,1000*h,'min')
     if(k==='minBladeGroundMm')add('minFloorMarginMm',1000*h,'min')
   }
   low(sole,'minSoleMm');low(zones.Tail,'minTailGroundMm');low(zones.Cloth,'minHemMm');low(blade,'minBladeGroundMm')
   m.copy(b[role.grip[0]].matrixWorld).invert()
   let free=.085
   for(const [name,list] of Object.entries(zones)){
     let d=.085
     for(const v of list){
       const {x,y,z}=mesh.point(v,p).applyMatrix4(m)
       if(abs(z)>.122||y<-.961||y>1.309||abs(x)>.302)continue
       d=min(d,boundary(p))
     }
     free=min(d,free)
     add('minBlade'+name+'Mm',1000*d,'min')
   }
   add('minBladeMm',1000*free,'min')
   for(const [i,limb] of role.limbs.entries()){
     const side=limb[5]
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
