import {V} from './source.mjs'
import {release} from './wield.mjs'
import {role} from './role.mjs'
import * as T from '../../../../../dist/vendor/three.js'
const {abs,min,max,hypot}=Math
const verts=new WeakMap()
function probe(mesh){
 const pick=(r,n=9)=>mesh.select(r,n)
 return {near:pick(/Foot|^Root_|^Body_|Bloom|Sepal_|Hair_|Ornament_|Qiangwei_Face|Arm_|Elbow_/,41),sole:mesh.feet.flat(),blade:pick(/^Weapon_/,3),whip:pick(/^Whip_/,2),zones:{
   Body:pick(/^Root_|Foot_|^Body_|Qiangwei_Face|Face_Neck/,11),
   Cloth:pick(/^Bloom|Sepal_/,9),Hair:pick(/_Hair_|^Face_Ear|^Ornament_(Cream|Garden|Tea)|^Ornament_.*_10[6-9]$/,11),
   Arm:pick(/Arm_|Elbow_|^Ornament_.*_(11[789]|12[012]|13[56789]|140|141)$/,8),
   Trim:pick(/^Ornament_.*_(14[6-9]|15[012345]|17[1-6])$/,9)
 }}
}
const p=V(),m=new T.Matrix4()
// Signed distances to envelopes in the blade frame, in metres. Both faces use the larger thickness.
export function boundary({x,y,z}){
 const u=abs(x),w=abs(z),r=hypot(x,z)
 return min(
   hypot(x,y-.723,z-.033)-.151,
   max(abs(y-.508)-.121,u-.095,w-.047),
   max(y-.753,-y+role.bottom[1],r-(y<-.383?.04:y>.365?.078:.019)))
}
export function observe({add,records,gait,name,t}){
 for(const {mesh,b} of records){
   if(!verts.has(mesh))verts.set(mesh,probe(mesh))
   const {sole,blade,zones,whip}=verts.get(mesh)
   const alt=name.startsWith('Kata_'),handheld=alt?b.Thorn:b.Stem
   const low=(group,k)=>{
     let h=Infinity
     for(const a of group)h=min(h,mesh.point(a,p).y)
     if(group.length)add(k,1000*h,'min')
     if(k==='minBladeGroundMm')add('minFloorMarginMm',1000*h,'min')
   }
   low(sole,'minSoleMm');low(zones.Cloth,'minHemMm');low(alt?whip:blade,'minBladeGroundMm')
   if(alt){
      const v=V(),a=V(),d=V(),q=V()
      const knots=Array.from({length:41},(_,j)=>V().setFromMatrixPosition(b['Vine'+j].matrixWorld))
      const samples=verts.get(mesh).near
      for(const x of samples)mesh.point(x,x.scan??=V())
      let closest=1,pair=1
      for(let j=0;j<40;j++){
        a.copy(knots[j])
        const z=knots[j+1],r=.018-.00017*j
        d.subVectors(z,a)
        const u=d.lengthSq()||1,lx=min(a.x,z.x)-.047,hx=max(a.x,z.x)+.047,ly=min(a.y,z.y)-.047,hy=max(a.y,z.y)+.047
        for(const k of samples){
          const p=k.scan
          if(p.x<lx||p.x>hx||p.y<ly||p.y>hy)continue
          q.subVectors(p,a)
          const f=min(1,max(0,q.dot(d)/u))
          closest=min(closest,q.addScaledVector(d,-f).length()-r)
        }
        for(let k=j+5;k<=40;k++)pair=min(pair,a.distanceTo(knots[k])-.033+.00019*(j+k))
      }
      add('minVineSurfaceMm',1000*min(.027,closest),'min')
      add('minVineSpacingMm',1000*pair,'min')
      add('minJoinMarginMm',1-v.set(0,.22,0).applyMatrix4(handheld.matrixWorld).distanceTo(knots[0])*1000,'min')
   }
   m.copy(handheld.matrixWorld).invert()
   let free=.085
   for(const [name,list] of Object.entries(zones)){
     let d=.085
     for(const v of list){
       const {x,y,z}=mesh.point(v,p).applyMatrix4(m)
       if(alt){
         if(abs(z)<.133&&abs(x)<.163&&abs(y)<.369)d=min(d,max(hypot(x,z)-(y>.095?.054:.018),y-.221,-.124-y))
       }else{
         if(abs(z)>.232||y<-.961||y>1.113||abs(x)>.253)continue
         d=min(d,boundary(p))
       }
     }
     free=min(d,free)
     add('minBlade'+name+'Mm',1000*d,'min')
   }
   add('minBladeMm',1000*free,'min')
   for(const [i,limb] of role.limbs.entries()){
     const side=limb[5]
     if((gait||alt||name==='Display')&&i===1||release(name,t)>0&&!i)continue
     const hand=b[side]
     const {x,y,z}=p.fromArray(role.anchors[i]).applyMatrix4(hand.matrixWorld).applyMatrix4(m)
     const dist=1000*hypot(x,z)
     add('axisMm',dist)
     add('minGripMarginMm',alt?1000*min(y+.099,.106-y):min(y-role.shaft[0],role.shaft[1]-y)*1000,'min')
     add('minAxisMarginMm',role.radius*1000-dist,'min')
   }
 }
}
