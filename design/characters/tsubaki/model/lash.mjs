import {V,PI,tau,sin,cos,min,abs,exp,lerp,sample,fade,clamp,grid,join} from '../../../../dist/geometry.js'
import {T,scene,material,Q,series} from './rig.mjs'
import {rest as support} from './motion.mjs'

// Positions of the loose turns during the flight. When supported, the entire
// guide follows the left palm. Units are cm, even for the arc length solve.
const launch=[
 [0,0,0,0],[.25,0,0,0],[.44,8,11,16],[.77,17,15,44],[1.15,17,7,69],
 [1.43,-37,-11,87],[1.88,-82,-5,76],[2.19,-95,-11,81],[2.53,-81,-20,87],[2.84,-39,-19,91],
 [3.35,-3,1,60],[3.74,8,7,29],[3.98,5,7,11],[4.22,0,0,0],[7.2,0,0,0]]
function turns({L,left},t){
  const P=L.clone()
  if(t>.25&&t<4.22)P.add(V(...sample(launch,t)).multiplyScalar(fade(t,.25,.33)*fade(t,4.22,4.12)))
  const q=left.clone().slerp(support.left,fade(t,.23,.52)*fade(t,4.17,3.78))
  const free=fade(t,.29,.745)*fade(t,4.14,3.51)
  const cross=(k,a,h)=>{
    const relaxed=a*(1+(.46+.115*sin(4*t+k*.56))*free)
    const x=(k-1)*1.84-.81*relaxed,y=8.72+(k-1)*1.21+.681*relaxed
    const z=h??(2.65-.57*fade(y,5,9.7)+1.38*fade(y,11.4,14.1)-.33*fade(abs(x),3.2,6.6)-.31*fade(abs(x),4.7,7.1)
      -(k===1?.266:0)-.141*fade(t,6.14,4.22)*fade(t,4,4.22))
    const natural=h??(4.41-.105*a*a)
    const p=V(x,y,lerp(z,natural,free)).applyQuaternion(q).add(P)
    // Hanging spans are vertical even though the palm is slightly supinated.
    if(h<0)p.addScaledVector(V(0,0,1).applyQuaternion(q).sub(V(0,1,0)),-h*fade(-h,1,17))
    return p
  }
  const points=[]
  for(let k=0;k<=2;k++){
    points.push(cross(k,-10.62,-5.35),cross(k,-8),cross(k,-4),cross(k,0),cross(k,4),cross(k,8))
    if(k<2){
      const h=-24.91-4.77*k
      points.push(cross(k,11.06,-4.57),cross(k,11.36,h*.61),cross(k,8.6,h*.889),
        cross(k+.22,3.95,h),cross(k+.56,-1.71,h-.08),cross(k+1,-7,h*.895),
        cross(k+1,-10.81,h*.629))
    }else points.push(cross(k,13.7,-5.8),cross(k,16.4,-17.6),cross(k,16.56,-25.5),
      cross(k,15.65,-31.57),cross(k,17.25,-35.58))
  }
  return points
}
// The first wave grows into one broad low arc on her right. Paying out length
// into the lead reduces the number of turns left at the tip, in order.
const guides=[
 [0,-27,64,38,-12,53.2,43,5,57,44,17.3,77,43,24,102,39],
 [.27,-27,66,39,-12,56,44,6,59,45,18.2,80,43,25,105,39],
 [.68,-33,59,46,-15,40,59,10,47,65,25,75,68,33,107,66],
 [1.03,-68,60,54,-52,25,76,-13,19,90,15,53,92,24,94,87],
 [1.44,-110,96,51,-129,50,63,-95,12,76,-32,22,92,-12,64,98],
 [1.78,-119,104,48,-159,66,56,-135,20,70,-66,12,78,-25,48,86],
 [2.08,-113,90,45,-163,60,61,-139,16,75,-74,12,86,-30,47,87],
 [2.39,-85,70,46,-145,53,59,-136,17,74,-76,11,94,-33,46,103],
 [2.85,-46,54,56,-83,23,72,-58,10,92,-21,28,109,-2,70,116],
 [3.34,-28,55,47,-47,22,61,-16,14,74,11,48,83,17,90,85],
 [3.77,-24,59,47,-28,20,53,-4,11,63,16,42,69,25,86,65],
 [4.22,-25,57,48,-23,18,56,0,11,65,19,37,56,24,86,42],
 [4.64,-28,48,46,-21,20,53,1,17,58,19,44,52,24,94,41],
 [5.08,-20,59,55,-15,27,62,5,27,67,19,58,56,22,101,41],
 [5.52,-25,56,44,-16,35,53,6,34,53,20,65,51,22.3,95,41],
 [6,-22,64,43,-14,46,51,5,47,51,19,72,48,21.9,99,40],
 [6.49,-28,63,38,-13,53,43,4,56,44,17,76,43,24,102,39],
 [6.89,-27,64,38,-12,53.2,43,5,57,44,17.3,77,43,24,102,39],
 [7.2,-27,64,38,-12,53.2,43,5,57,44,17.3,77,43,24,102,39]]
function control(body,t){
  const p=sample(guides,t),{root,tangent}=body
  const arc=Array.from({length:5},(_,i)=>V(...p.slice(3*i,3*i+3)))
  const coil=turns(body,t)
  const feeding=fade(t,.89,1.14)*fade(t,1.7,1.48)+fade(t,1.96,2.36)*fade(t,3.8,3.45)
  arc[4].lerp(coil[0].clone().add(V(-5.5,-26,-2.8)),feeding)
  const lead=arc[0].distanceTo(root)*.335
  const transition=root.clone().addScaledVector(tangent,lead).lerp(arc[0].clone().lerp(root,1-.335),.38)
  return [root,root.clone().addScaledVector(tangent,2.53),root.clone().addScaledVector(tangent,4.25),transition,...arc,...coil]
}
function sampleCurve(path,n=620){
  const spline=new T.CatmullRomCurve3(path)
  return spline.getPoints(n)
}
const length=p=>p.reduce((s,x,i)=>s+(i?x.distanceTo(p[i-1]):0),0)
export const lashLength=length(sampleCurve(control(support,0)))
export const pulseTime=f=>1.056+1.32*f
export function pathAt(body,t,amplitude=1){
  const knots=control(body,t)
  const held=1-fade(t,.25,.56)*fade(t,6.58,5.68)
  // Settle the U under gravity while the palm is holding both complete turns.
  // Move its low point to account for breathing without slipping the white end.
  if(held){
    const initial=length(sampleCurve(knots,460))
    const dy=held*(initial-lashLength)/1.61
    for(let j=4;j<=7;j++)knots[j].y+=dy*(j===4||j===7?.64:1)
  }
  const points=sampleCurve(knots)
  let distance=0,prev=points[0]
  for(const p of points){
    distance+=p.distanceTo(prev);prev=p.clone()
    const f=distance/lashLength,k=(t-pulseTime(f))/.164
    const wave=amplitude*exp(-k*k)*fade(f,.012,.16)*fade(f,1.1,1)
    p.z+=wave*18.25;p.y+=wave*5.4
  }
  const last=points.at(-1),gap=lashLength-length(points)
  if(gap>0)points.push(last.clone().addScaledVector(last.clone().sub(points.at(-2)).normalize(),gap+.001))
  return points
}
export const count=160
export function stations(points){
  let i=1,offset=0,h=points[1].distanceTo(points[0])
  return series(count,f=>{
    const d=f*lashLength
    while(d>offset+h&&i<points.length-1){
      offset+=h
      i++
      h=points[i].distanceTo(points[i-1])
    }
    return points[i-1].clone().lerp(points[i],(d-offset)/h)
  })
}

// Bake a rotation-minimising frame field. Separate stations avoid the drift
// of integrating 160 parent-space rotations after keyframe interpolation.
export const radius=s=>1.083-.593*s-.362*fade(s,.947,1)
export const tipStart=.954
const cord=material('Eight_plait',0xffffff,.418,.054,null,true)
export function strandRig(field=false){
  const base=new T.Bone()
  base.name='KaeritogeCurve'
  scene.add(base)
  const joints=series(count,(f,i)=>{
    const b=new T.Bone()
    b.name='Lash'+i
    b.position.y=f*lashLength*.01
    base.add(b)
    return b
  })
  base.updateMatrixWorld(true)
  const skeleton=new T.Skeleton([base,...joints])
  const strips=[]
  // Four spirals each way. At every crossing the two plaits take opposite
  // radial offsets. The last 17 cm narrow into a separate ivory fall.
  for(const side of [-1,1]){
    for(let j=0;j<4;j++)strips.push(grid(field?3:6,field?3*count:860,(u,v)=>{
      const s=tipStart*v,spin=lashLength*s*(.193+.052*s)
      const a=(j+side*spin+(u-.5)*.965)*PI*.5
      const crossing=cos(tau*spin)*side,k=sin(PI*u)**.62
      const r=radius(s)*(.883+.084*k+.078*crossing)
      const c=(.38+.56*k)*(.82+.18*crossing)
      return [r*sin(a),s*lashLength,r*cos(a),u,v,c*.332,c*.028,c*.059]
    },false,false))
  }
  strips.push(grid(field?12:18,field?2*count:420,(u,s)=>{
    const r=radius(s)*lerp(.869,1,fade(s,.946,tipStart)),ivory=fade(s,.951,.956)
    return [r*sin(tau*u),s*lashLength,r*cos(tau*u),u,s,lerp(.083,1,ivory),lerp(.007,.813,ivory),lerp(.019,.64,ivory)]
  },true))
  const g=join(strips),p=g.attributes.position
  const indices=[],weights=[]
  for(let i=0;i<p.count;i++){
    const s=clamp(p.getY(i)/lashLength)*count,j=min(count-1,Math.floor(s)),k=s-j
    indices.push(k===1?0:j+1,k===0?0:j+2,0,0)
    weights.push(1-k,k,0,0)
  }
  g.deleteAttribute('uv')
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.scale(.01,.01,.01)
  const mesh=new T.SkinnedMesh(g,cord)
  mesh.name='Kaeritoge_Lash'
  scene.add(mesh)
  mesh.bind(skeleton,new T.Matrix4())
  return joints
}
export function bend(joints,body,t){
  const p=stations(pathAt(body,t))
  let prev=body.tangent,x=V(-.798,-.167,0).normalize().applyQuaternion(body.right)
  const m=new T.Matrix4()
  for(let j=0;j<=count;j++){
    const y=j===0?body.tangent:p[min(count,j+1)].clone().sub(p[j-1]).normalize()
    x.applyQuaternion(Q().setFromUnitVectors(prev,y)).projectOnPlane(y).normalize()
    const z=V().crossVectors(x,y)
    joints[j].position.copy(p[j]).multiplyScalar(.01)
    joints[j].quaternion.setFromRotationMatrix(m.makeBasis(x,y,z)).normalize()
    prev=y
  }
}
