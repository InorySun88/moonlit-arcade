import * as T from '../../../../../dist/vendor/three.js'
import {V,ori,pos} from './source.mjs'
import {clamp} from '../../../../../dist/geometry.js'
const {abs,min,max,sqrt,hypot,ceil,floor}=Math
// Rasterise blocked directions on a plane one metre behind the target.
// A row stores intervals, so even a wide obstacle only costs one addition and subtraction per row.
export function sight(b,bones,parts){
 const all=bones.map(o=>b[o.name])
 const inv=all.map(j=>new T.Matrix4().makeTranslation(-j.bind.x,-j.bind.y,-j.bind.z))
 const m=all.map(()=>new T.Matrix4())
 const samples=[]
 for(const p of parts){
   if(!/Thigh|Knee|Foot|^Body_|^Skirt|Train|Cloak|_Hair_|_Face|LeftArm_|LeftElbow_|LeftHand|^Face_Neck/.test(p.name))continue
   const cloth=/Train|Cloak|Skirt|Hair/.test(p.name)
   const step=cloth?17:12
   for(let j=0;j<p.xyz.length/3;j+=step){
      const w=p.weights[4*j+1]
      samples.push({v:V().fromArray(p.xyz,3*j),a:m[p.joints[j*4]],c:w?m[p.joints[j*4+1]]:null,w})
   }
 }
 const N=24,step=.0375,stride=2*N+2
 const rows=new Int32Array(stride*stride)
 const v=V(),u=V(),dir=V(),p=V()
 let prior
 return (target,axis,q,shoulder,initial)=>{
   b.Origin.updateMatrixWorld(true)
   for(let i=0;i<m.length;i++)m[i].multiplyMatrices(all[i].matrixWorld,inv[i])
   const x=V(1,0,0).applyQuaternion(q),z=V(0,0,1).applyQuaternion(q)
   rows.fill(0)
   if(initial)prior=null
   for(const s of samples){
     v.copy(s.v).applyMatrix4(s.a)
     if(s.w)v.lerp(u.copy(s.v).applyMatrix4(s.c),s.w)
     v.subVectors(target,v)
     const d=v.dot(axis)
     if(d<.055||d>1.954)continue
     const a=v.dot(x),c=v.dot(z)
     if(abs(a)>d+.273||abs(c)>d+.235)continue
     const crown=d<.565
     const scale=1/(d*step)
     const rx=(crown?.232:.063)*scale,ry=(crown?.108:.063)*scale
     const px=N+a*scale,py=N+c*scale
     if(px+rx<0||py+ry<0||px-rx>2*N||py-ry>2*N)continue
     const lo=max(0,ceil(py-ry)),hi=min(2*N,floor(py+ry))
     for(let k=lo;k<=hi;k++){
        const y=(k-py)/ry
        const r=rx*(crown?1:sqrt(max(0,1-y*y)))
        const first=max(0,ceil(px-r)),last=min(2*N,floor(px+r))
        if(last>=first){rows[k*stride+first]++;rows[k*stride+last+1]--}
     }
   }
   const aim=prior?axis.clone().addScaledVector(prior,.71).normalize():axis
   const u0=aim.dot(x),v0=aim.dot(z)
   const lead=V(-1,0,0).applyQuaternion(ori(b.Origin))
   const front=V(0,0,1).applyQuaternion(ori(b.Origin))
   const local=target.clone().sub(pos(b.Pelvis))
   const dx=local.dot(lead),dz=local.dot(front)
   const targetDelta=shoulder.clone().sub(target)
   let best=Infinity
   const result=V()
   for(let j=0;j<=2*N;j++){
     let n=0
     const t=(j-N)*step
     for(let i=0;i<=2*N;i++){
        n+=rows[j*stride+i]
        const s=(i-N)*step
        let score=4*n+(s-u0)**2+(t-v0)**2+.136*(s*s+t*t)
        if(score>best)continue
        dir.copy(axis).addScaledVector(x,s).addScaledVector(z,t).normalize()
        const floor=max(0,.013+1.874*dir.y-target.y)
        const a=clamp(-targetDelta.dot(dir),.652,1.384)
        p.copy(targetDelta).addScaledVector(dir,a);p.y-=floor
        score+=46*max(0,p.length()-.54)**2+13*floor*floor+.024*max(0,dir.dot(lead))
        const toeX=dx-1.874*dir.dot(lead),toeZ=dz-1.874*dir.dot(front)
        const hx=dx-dir.dot(lead),hz=dz-dir.dot(front)
        score+=46*max(0,.425-toeX)**2+13*max(0,min(.336-hx,.332-hz))**2+2.3*max(0,-.116-toeZ)**2
        if(score<best){best=score;result.copy(dir)}
     }
   }
   prior=result.clone().sub(axis)
   return result
 }
}
