import {V,pos} from './source.mjs'
import {role} from './role.mjs'
import * as T from '../../../../../dist/vendor/three.js'
const {abs,min,max,hypot,cos,sin,atan2}=Math
const verts=new WeakMap()
function probe(mesh){
 const sole=mesh.feet.flat()
 const pick=(r,n=9)=>mesh.select(r,n)
 const silk=pick(/^Silk_|_InnerSilk|Sleeve/,9)
 const tails=pick(/^Tail_/,31)
 const train=pick(/Train/,6)
 const blade=pick(/^Fan_|^FanPin|^FanCord/,9)
 const grip=pick(/Grip_Nails/,1)
 const shell=pick(/Thigh|Knee|Porcelain|^Body_|^Palm_|^Peony/,13).filter(v=>!v.piece.startsWith('Grip_'))
 const hair=pick(/_Hair_|^Ornament_\w+_0[12]|^Ear_/,23)
 return {sole,silk,tails,train,blade,grip,shell,hair}
}
const p=V(),m=new T.Matrix4()
function sector(x,y,z,angle){
 const u=abs(x),radius=hypot(u,y),outside=u*angle.c-y*angle.s
 return max(-y,abs(z-.002)-.011,.012-radius,radius-.301,outside-.005)
}
export function observe({add,records}){
 for(const {mesh,b} of records){
   if(!verts.has(mesh))verts.set(mesh,probe(mesh))
   const {sole,silk,tails,train,blade,grip,shell,hair}=verts.get(mesh)
   const low=(group,k)=>{
     let h=Infinity
     for(const a of group)h=min(h,mesh.point(a,p).y)
     if(group.length)add(k,1000*h,'min')
   }
   low(sole,'minSoleMm');low(train,'minHemMm');low(silk,'minSilkMm');low(tails,'minPlumeMm');low(blade,'minFanGroundMm')
   const fan=b.Fan
   if(!fan)continue
   m.copy(fan.matrixWorld).invert()
   const end=1.23-(b.Leaf_18?b.Leaf_18.rotation.z:0),angle={c:cos(end),s:sin(end)}
   add('minOpeningDeg',2*end*180/Math.PI,'min')
   let hub=.1
   for(const [k,list] of [['minFanMm',shell],['minFanSilkMm',silk],['minFanHairMm',hair],['minFanTrainMm',train],['minFanPlumeMm',tails]]){
     let d=Infinity
     for(const v of list){
       mesh.point(v,p).applyMatrix4(m)
       if(abs(p.z)>.095||p.y<-.036||p.y>.395||abs(p.x)>.392)continue
       if(abs(p.x)<.065&&abs(p.y)<.065)hub=min(hub,p.length())
       d=min(d,sector(p.x,p.y,p.z,angle))
     }
     add(k,1000*min(d,.074),'min')
   }
   add('minHubMm',1000*(hub-.018),'min')
   m.copy(b.FanCord.matrixWorld).invert()
   let room=.074
   for(const list of [shell,silk,hair,train,tails])for(const v of list){
     const {x,y,z}=mesh.point(v,p).applyMatrix4(m)
     if(y>.027||y<-.266||abs(x)>.078||abs(z)>.09)continue
     const h=min(1,max(0,(-y-.104)/.104))
     const r=h>0?.012+.009*h:y<-.027&&y>-.069?.022:.012
     room=min(room,max(y,-y-.217,hypot(x-.013*sin(3*h)*h,z-.017*h)-r))
   }
   add('minCordMm',room*1000,'min')
   const c=pos(fan)
   add('axisMm',1000*fan.position.distanceTo(V(...role.socket)))
   let contact=1
   for(const h of grip)contact=min(contact,mesh.point(h,p).distanceToSquared(c))
   add('fingerGapMm',max(0,1000*Math.sqrt(contact)-14))
 }
}
