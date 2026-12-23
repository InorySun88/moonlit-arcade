import {role} from './role.mjs'
import {V,pos,ori} from './source.mjs'
const {abs,min,max,hypot}=Math
const groups=new WeakMap(),p=V()
function probe(mesh){
 const pick=(pattern,n)=>mesh.select(pattern,n)
 return {
   rings:['Right','Left'].map(n=>pick(new RegExp('^'+n+'Hand_Thimble'),1)),sole:mesh.feet.flat(),gear:pick(/^Weapon_|Cross_|Doll_/,4),
   zones:{Body:pick(/Thigh|Knee|^Body_|^Skirt_|Gorget|Foot|Thread_Face/,21),
   Cloth:pick(/Train|^Trim_|Cloak/,9),Hair:pick(/_Hair_|^Face_Ear/,29),
   Arm:pick(/^(?:Right|Left)(?:Arm_|Elbow_|Hand_Grip)/,13)}
 }
}
const sides=['Right','Left']
export function objects(b,n){
 const loom=b[n+'Loom'],from=ori(loom).invert(),base=pos(loom)
 const local=j=>pos(j).sub(base).applyQuaternion(from)
 const pins=role.pins.map((_,i)=>local(b[n+'Pin'+i]))
 const doll=local(b[n+'Doll'])
 return {from,base,pins,doll}
}
export function probePoint(x,y,z,kit){
 const {pins,doll}=kit
 let d=.1,id='None'
 function test(g,n){if(g<d){d=g;id=n}}
 if(abs(y)<.119)test(max(abs(y)-.026,abs(x)-.264,abs(abs(z)-abs(x)*.482)-.032),'Rod')
 if(abs(y-doll.y)<.344)test(max(abs(x-doll.x)-.125,doll.y-y-.263,y-doll.y-.091,abs(z-doll.z)-.071),'Doll')
 for(let j=0;j<5;j++){
   const a=pins[j],dy=y-a.y
   if(dy<-.422||dy>.137)continue
   const dx=x-a.x,dz=z-a.z
   if(abs(dx)>.139||abs(dz)>.139)continue
   const r=Math.sqrt(dx*dx+dz*dz)
   test(min(max(r-.023,dy,-dy-.32),max(abs(dy),r)-.043),j)
 }
 return [d,id]
}
export function observe({records,add}){
 for(const {mesh,b} of records){
   if(!groups.has(mesh))groups.set(mesh,probe(mesh))
   const {sole,gear,zones,rings}=groups.get(mesh)
   for(const [list,k] of [[sole,'Sole'],[gear,'BladeGround'],[zones.Cloth,'Hem']]){
     let h=1e3
     for(const v of list)h=min(h,mesh.point(v,p).y*1000)
     if(list.length)add('min'+k+'Mm',h,'min')
   }
   const pair=sides.map(n=>objects(b,n))
   let free=.085
   for(const [k,list] of Object.entries(zones)){
     let gap=.085
     for(const v of list){
       mesh.point(v,p)
       for(const a of pair){
         const x=p.x-a.base.x,y=p.y-a.base.y,z=p.z-a.base.z
         if(x*x+y*y+z*z>2.12)continue
         const r=temp.set(x,y,z).applyQuaternion(a.from)
         if(abs(r.x)>.508||abs(r.z)>.328||r.y>.139||r.y< -1.39)continue
         gap=min(gap,probePoint(r.x,r.y,r.z,a)[0])
       }
     }
     add('minBlade'+k+'Mm',1000*gap,'min');free=min(free,gap)
   }
   add('minBladeMm',1000*free,'min')
   for(const [i,n] of sides.entries()){
     const a=b[n+'Hand'].localToWorld(V(...role.anchors[i]))
     const bar=pair[i].base
     add('tetherMm',1000*bar.distanceTo(a))
     const center=V(),axis=V(i?.32:-.32,1,-.211).normalize().applyQuaternion(ori(b[n+'Hand']))
     for(const v of rings[i])center.add(mesh.point(v,temp))
     const dist=1000*center.multiplyScalar(1/rings[i].length).sub(a).addScaledVector(axis,-.0025).length()
     add('axisMm',dist)
   }
 }
}
const temp=V()
