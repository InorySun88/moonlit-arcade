import {V} from './source.mjs'
import {role} from './role.mjs'
import * as T from '../../../../../dist/vendor/three.js'
const {min,max,hypot,abs,sqrt}=Math
const probes=new WeakMap()
function scan(mesh){
 const pick=(r,n)=>mesh.select(r,n)
 return {weapon:pick(/^Weapon_|^Book_/,6),hem:pick(/Train|_Veil|^Skirt_/,6),zones:{
   Body:pick(/Thigh|Knee|Foot|^Body_|^Ziwei_Face|^Face_Neck/,19),Train:pick(/Train|^Skirt_|_11[345]$|_12[123]$/,9),
   Veil:pick(/_Veil/,9),Hair:pick(/_Hair_/,25),Arm:pick(/Elbow_|Arm_/,13),Digits:pick(/Hand_Grip/,11)
 }}
}
export function volume(b){
 const P=n=>V().setFromMatrixPosition(b[n].matrixWorld)
 const a=P('Orrery'),u=P('Signet')
 const r=.197*b.Orrery.scale.x,s=.103*b.Signet.scale.x
 const list=['Codex','Cover','Leaf'].map(n=>new T.Matrix4().copy(b[n].matrixWorld).invert())
 const open=b.Cover.quaternion.angleTo(b.Cover.quaternion.clone().identity())>.01
 const w=V()
 function book(p){
   let {x,y,z}=w.copy(p).applyMatrix4(list[0])
   let d=max(abs(x)-.102,abs(y+.193)-.129,-.036-z,z-(open?.021:.048))
   if(open&&d<.36){
      for(let j=1;j<=2;j++){
         w.copy(p).applyMatrix4(list[j])
         d=min(d,max(abs(w.x-.091)-.095,abs(w.y+.124)-.128,abs(w.z)-(j===1?.017:.014)))
      }
   }
   return d
 }
 return {a,u,r,s,book}
}
const p=V()
export function observe({add,records,gait,name,t}){
 for(const {mesh,b} of records){
   if(!probes.has(mesh))probes.set(mesh,scan(mesh))
   const {weapon,hem,zones}=probes.get(mesh)
   const low=(list,k)=>{
      let h=Infinity
      for(const i of list)h=min(h,mesh.point(i,p).y)
      if(list.length)add(k,h*1e3,'min')
   }
   low(mesh.feet.flat(),'minSoleMm');low(hem,'minHemMm');low(weapon,'minBladeGroundMm')
   const {a,u,r,s,book}=volume(b)
   let m=.075
   const show=(k,v)=>{m=min(m,v);add('min'+k+'Mm',v*1000,'min')}
   let B=.09,O=.09,H=.09
   for(const [zone,list] of Object.entries(zones)){
      let D=.09
      for(const item of list){
         mesh.point(item,p)
         const bGap=book(p),oGap=a.distanceToSquared(p),hGap=u.distanceToSquared(p)
         const d=oGap<(r+.09)**2?sqrt(oGap)-r:.09,e=hGap<(s+.09)**2?sqrt(hGap)-s:.09
         B=min(bGap,B);O=min(d,O);H=min(e,H);D=min(D,bGap,d,e)
      }
      show('Blade'+zone,D)
   }
   show('Book',B);show('Orb',O);show('Signet',H)
   show('Pair',min(a.distanceTo(u)-r-s,book(a)-r))
   add('minBladeMm',m*1e3,'min')
   const grip=b.Handle.worldToLocal(b.RightHand.localToWorld(V(...role.anchors[0])))
   const d=hypot(grip.x,grip.y)
   add('axisMm',d*1000)
   add('minGripMarginMm',(.06-abs(grip.z))*1000,'min')
   add('minAxisMarginMm',(role.radius-d)*1000,'min')
 }
}
