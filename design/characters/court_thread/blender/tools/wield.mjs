import {V,ori,rot} from './source.mjs'
import {role} from './role.mjs'
import {fade} from '../../../../../dist/geometry.js'
const {min,max,sin,cos,PI}=Math
export function wield(b,legs,d,t){
 const study=d.form==='study',gait=d.form==='gait'
 for(const l of legs){
    const s=l.s,n=l.i?'Left':'Right',bar=b[n+'Loom'],doll=b[n+'Doll']
    const clock=2*PI*t*(gait||study?1:1.5)/d.seconds+s
    if(study){
       const target=l.hand.localToWorld(V(...role.anchors[l.i])).add(V(.042*s,-.058,.135))
       bar.position.copy(bar.parent.worldToLocal(target))
       bar.quaternion.copy(ori(bar.parent).invert()).multiply(rot(.019*cos(clock),.235*s,.086*s+.042*sin(clock)))
    }
    const z=bar.quaternion.z
    doll.position.copy(doll.rest).add(V(.047*s+.012*sin(clock),.022*sin(clock-.34*s),.041+.019*cos(clock)))
    doll.quaternion.copy(rot(.139*sin(clock+.31),s*.384,.183*s-.412*z+.148*sin(clock)))
    b[n+'Doll_Head'].quaternion.copy(rot(-.12*cos(clock),.14*s,.094*sin(clock)))
    for(const side of [-1,1]){
       const tag=side<0?'R':'L'
       b[n+'Doll_Arm_'+tag].quaternion.copy(rot(.237*sin(clock+side),s*.33,side*(.834+.436*sin(clock+1.46*side))))
       b[n+'Doll_Leg_'+tag].quaternion.copy(rot(.293*sin(clock+side),0,side*(.157+.142*cos(clock+side))))
    }
    for(const j of [0,1,2,3,4]){
       const pin=b[n+'Pin'+j]
       pin.position.copy(pin.rest)
       if(study)pin.position.x+=.148*s
    }
 }
}

import * as T from '../../../../../dist/vendor/three.js'
const {abs}=Math
// Skin the garment, hair and limbs in the same bind frame as the ten tips.
// Deflect out and forward only where a needle or a suspended figure sweeps through the surface.
export function surface(parts,bones,record,b){
 const points=[]
 const matrices=bones.map(()=>new T.Matrix4())
 const inverses=bones.map(o=>new T.Matrix4().makeTranslation(...o.head.map(x=>-x)))
 for(const p of parts){
    if(p.group.startsWith('08'))continue
    const step=p.group.startsWith('02')?18:p.group.startsWith('04')?5:12
    for(let i=0;i<p.xyz.length/3;i+=step){
      const w=p.weights[4*i+1]
      points.push({v:V().fromArray(p.xyz,i*3),m:matrices[p.joints[4*i]],w,h:matrices[p.joints[4*i+1]],out:V()})
    }
 }
 const order=bones.map(o=>b[o.name]),p=V()
 function adjust(poses,d){
  const angle=d.form!=='enemy'?.024:d.name==='phase_2'?.218:1.113
  const cx=cos(angle),cz=sin(angle)
  const offset=(j,i)=>(bones.length*i+j)*10
  const lanes=[]
  for(const [i,t] of d.clock.entries()){
    for(const [j,o] of order.entries()){
       const k=offset(j,i)
       o.position.fromArray(poses,k);o.quaternion.fromArray(poses,k+3);o.scale.fromArray(poses,k+7)
    }
    b.Origin.updateMatrixWorld(true)
    order.forEach((o,k)=>matrices[k].multiplyMatrices(o.matrixWorld,inverses[k]))
    for(const {v,m,w,h,out} of points){
       out.copy(v).applyMatrix4(m)
       if(w)out.lerp(p.copy(v).applyMatrix4(h),w)
    }
    const list=lanes[i]=[]
    for(const [h,n] of ['Right','Left'].entries()){
       const s=h?1:-1,o=b[n+'Loom'],inv=o.matrixWorld.clone().invert()
       const guides=[0,1,2,3,4].map(k=>b[n+'Pin'+k]).concat(b[n+'Doll'])
       const row=guides.map((g,j)=>({id:record[g.name],s,j,x:g.position.x*s*cx+g.position.z*cz,y:g.position.y,z:g.position.z*cx-g.position.x*s*cz,dx:0}))
       for(const {out} of points){
          p.copy(out).applyMatrix4(inv)
          const x=s*p.x*cx+p.z*cz,y=p.y,z=p.z*cx-s*p.x*cz
          if(x<-.648||y>.12||abs(z)>.635||y< -1.405)continue
          for(const r of row){
             if(x<r.x-.22)continue
             const dz=abs(z-r.z),dy=y-r.y,puppet=r.j===5
             if(puppet){
                if(dz>.175||dy<-.295||dy>.123)continue
             }else if(dz>.092||dy<-.362||dy>.078)continue
             const radius=puppet?.188:abs(dy)<.079?.092:.069
             r.dx=max(r.dx,x-r.x+radius)
          }
       }
       list.push(...row)
    }
  }
  for(const [i,row] of lanes.entries())for(const [j,g] of row.entries()){
    let dx=g.dx
    for(let k=max(0,i-8);k<=min(lanes.length-1,i+8);k++){
       const dt=60*abs(d.clock[k]-d.clock[i])
       dx=max(dx,lanes[k][j].dx*fade(dt,8,.25))
    }
    const near=min(...d.beats.map(t=>60*abs(t-d.clock[i])))
    dx*=fade(near,.01,3.84)
    poses[offset(g.id,i)]+=g.s*dx*cx
    poses[offset(g.id,i)+2]+=dx*cz
  }
 }
 return adjust
}
