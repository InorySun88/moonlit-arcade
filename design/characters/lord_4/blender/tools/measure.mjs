import {V} from './source.mjs'
import {role} from './role.mjs'
import * as T from '../../../../../dist/vendor/three.js'
const {min,max,hypot,abs,sqrt}=Math
const probes=new WeakMap()
function scan(mesh){
 const pick=(r,n)=>mesh.select(r,n)
 return {
   core:['Right','Left'].map(n=>[pick(new RegExp('^Weapon_'+n+'(?!Silk0)'),5),pick(new RegExp('^'+n+'Dagger_'),7)]),
   silk:pick(/^Weapon_(Right|Left)Silk0/,4),hem:pick(/Train|_Veil|^Skirt_/,6),zones:{
     Body:pick(/Thigh|Knee|Foot|^Body_|^Huansha_Face|^Face_Neck/,19),Train:pick(/Train|^Skirt_|_10[789]$|_11[456]$/,9),
     Veil:pick(/_Veil/,9),Hair:pick(/_Hair_/,26),Arm:pick(/Elbow_|Arm_/,12)
   }
 }
}
export function bounds(b,kata){
 const pair=['Right','Left'].map((n,i)=>{
   const j=b[n+(kata?'Dagger':'Ring')]
   const matrix=new T.Matrix4().copy(j.matrixWorld).invert()
   const l=i?1:-1,u=V()
   return point=>{
      const {x,y,z}=u.copy(point).applyMatrix4(matrix)
      if(kata){
        if(z<-.24||z>.64||abs(x)>.139||abs(y)>.18)return .09
        const a=abs(x),h=abs(y)
        return min(
         max(a-.016,h-.056*min(1,(.558-z)/.204),z-.554,.079-z),
         max(a-.034,h-.035,abs(z-.126)-.066),
         max(hypot(x,y)-(z<-.08?.029:.015),-.08-z,z-.073))
      }
      if(abs(z)>.118||abs(x-l*.15)>.255||abs(y)>.258)return .09
      const r=hypot(x-l*.15,y)
      return min(max(.128-r,r-.185,abs(z)-.021),max(hypot(x,z)-.015,abs(y)-.057))
   }
 })
 return pair
}
const p=V()
export function observe({add,records,name}){
 for(const {mesh,b} of records){
   if(!probes.has(mesh))probes.set(mesh,scan(mesh))
   const {core,hem,silk,zones}=probes.get(mesh)
   const low=(list,k)=>{
     let h=Infinity
     for(const i of list)h=min(h,mesh.point(i,p).y)
     if(list.length)add(k,h*1e3,'min')
   }
   low(mesh.feet.flat(),'minSoleMm');low(hem,'minHemMm')
   const kata=name.startsWith('Kata_'),pair=bounds(b,kata)
   let m=.085
   const show=(k,d)=>{m=min(m,d);add('min'+k+'Mm',d*1e3,'min')}
   for(const [zone,list] of Object.entries(zones)){
      let D=.09
      for(const item of list){
         mesh.point(item,p)
         D=min(D,pair[0](p),pair[1](p))
      }
      show('Blade'+zone,D)
   }
   if(!kata){
     low(silk,'minSilkGroundMm')
     // Rounded torso, head and standing leg envelopes. The strips have their own skinned points.
     const joints=['Pelvis','Spine','Ribs','Neck','Head','RightThigh','RightKnee','RightFoot','LeftThigh','LeftKnee','LeftFoot']
     const pts=joints.map(n=>V().setFromMatrixPosition(b[n].matrixWorld))
     const body=[[0,1,.135],[1,2,.122],[2,3,.082],[3,4,.043],[4,4,.083],[5,6,.071],[6,7,.044],[8,9,.071],[9,10,.044]]
     pts[4].y+=.082
     const u=V(),diff=V()
     let margin=.5
     for(const [a,c,r] of body){
       u.subVectors(pts[c],pts[a])
       const inv=1/max(1e-9,u.lengthSq())
       for(let j=0;j<silk.length;j+=5){
         mesh.point(silk[j],p);diff.subVectors(p,pts[a])
         const t=min(1,max(0,diff.dot(u)*inv))
         margin=min(margin,diff.addScaledVector(u,-t).length()-r)
       }
     }
     add('minSilkBodyMm',margin*1000,'min')
   }
   for(const [i,n] of ['Right','Left'].entries()){
     const j=b[n+(kata?'Dagger':'Ring')],list=core[i][+kata]
     low(list,'minBladeGroundMm')
     let peer=.085
     for(const v of list)peer=min(peer,pair[1-i](mesh.point(v,p)))
     show('Pair',peer)
     const g=j.worldToLocal(b[n+'Hand'].localToWorld(V(...role.anchors[i])))
     const d=hypot(g.x,kata?g.y:g.z)
     add('axisMm',1e3*d)
     add('minGripMarginMm',1000*((kata?.071:.056)-abs(kata?g.z:g.y)),'min')
     add('minAxisMarginMm',(role.radius-d)*1000,'min')
   }
   add('minBladeMm',m*1e3,'min')
 }
}
