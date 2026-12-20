import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,grid,join,ellipsoid,random} from './geometry.js'
import {front} from './outer-gate.js'
import {moving} from './outer-east.js'

const sides=[-1,1],X=-26*7.6,Y=-29*4.48,Z=-177*7.6
const ivory=new T.Color(.93,.601,.315),mint=new T.Color(.24,2.29,1.63)
const silt=0x485368,brass=0xbf995d,silver=0xb2bfcd

// Curved, tapered bone. The second radius lets a jaw flatten into a plate.
function bone(points,n=12){
  const line=new T.CatmullRomCurve3(points.map(([x,y,z])=>V(x,y,z)))
  const frame=line.computeFrenetFrames(n,false)
  const radii=new T.CatmullRomCurve3(points.map(([,,,r,w=r],i)=>V(r,w,i)),false,'catmullrom')
  return grid(8,n,(u,v)=>{
    const i=Math.round(v*n),a=u*tau,{x,y}=radii.getPoint(v)
    return line.getPointAt(v).addScaledVector(frame.normals[i],x*cos(a))
      .addScaledVector(frame.binormals[i],y*sin(a)).toArray()
  },true)
}

function whale(p,m,drum,kit){
  // Baleen whale facing south. The split rostrum and free lower jaws
  // frame the first crossing. A broad empty orbit separates the two roots.
  const head=[ellipsoid(0,20,35,6.8,4.2,6.1,14)]
  for(const s of sides){
    const add=(...pts)=>head.push(bone(pts.map(([x,...r])=>[s*x,...r]),18))
    add([1,21,33,.3],[3.7,21,38,3.3,4],[5.6,18,44,2.7,3.7],[4.9,15,52,2.1,2.8],[2.7,12,61,1.5],[.67,10,68,.8],[.41,9.6,68.7,.04])
    add([2,19,36,.5],[8,18.2,38,2.7],[12.7,16,40,1.5],[14,12,42,1.4],[13.3,10.3,43,.24])
    add([3,19,34,1],[7.5,13,37,2.6],[12.4,10.7,40,1],[13.5,11.5,42,.23])
    add([5,17,46,.7],[8.5,19,43,1.7],[13,18,41,1.25],[14.7,15,41,.24])
    add([1.1,22,38,1.8],[2.3,22.5,43,1],[1.5,18.5,52,.83],[.3,12,64,.1])
    add([13.9,12.4,40,.01],[13.8,10,41,1.85],[14.6,5.1,47,1.53],[13.5,6.5,56,1.15],[8.2,6.88,64,1],[1.5,6.6,68,.87],[.31,6.7,68,.04])
    // Scapula and articulated foreflipper fan out into the river.
    add([14,17,31,.1],[19,14,28,4,1.3],[23.5,8,25,1.67],[24,7,24,.26])
    add([23,9,26,.22],[24,8,25,1.75],[29,4,18,1.1],[30,4,17,.2])
    for(const q of sides)add([29,4,18,.1],[30+q,4,17,.84],[33+q,2.7,11,.68],[33,2.5,10,.2])
    for(let i=0;i<4;i++)add([33,2.5,11,.01],[33+i,2.2,8+i,.49],[31+i*3,1,-2+i,.29],[29+i*3,-3,-11+i*2,.04])
  }
  p(join(head),m.plain,0,.48,0,1,.824,1,ivory,0,0,0,211)

  // Broad comb plates follow the underside of the split upper jaw.
  const plates=join(sides.flatMap(s=>Array.from({length:28},(_,i)=>{
    const t=i/27,x=5.94-4.25*t*t,z=43+22*t,h=17.61-7*t
    return grid(8,4,(u,v)=>{
      const w=1-.58*v*v
      return [s*(x-.92*v)+.43*w*cos(u*tau),h-(4.71-3.45*t)*v,z-.67*v+.21*w*sin(u*tau)]
    },true)
  })))
  p(plates,m.plain,0,.48,0,1,.824,1,0xc8a67e,0,0,0,133)
  const vertebra=join([
    new T.CylinderGeometry(1.68,1.68,2.86,9).rotateX(PI/2),
    bone([[0,1,0,.87],[0,2.6,-.81,.66],[0,4,-1.2,.21],[0,4.1,-1.2,.01]],5),
    ...sides.map(s=>bone([[0,0,0,1],[s*2.4,-.5,0,.66],[s*4,-.7,.41,.4],[s*4.3,-.7,.41,.01]],5))
  ])
  const spine=t=>[6*t**3,17.3+1.5*sin(t*PI)-7*t**4,31-100*t]
  for(let i=0;i<34;i++){
    const t=i/33,k=1.12-.84*t**3
    p(vertebra,m.plain,...spine(t),k,k,1,ivory,-.18*t*t,.1-.48*t**4,0,211)
  }
  // The suspension bands hang clear of the boarding walk.
  const band=new T.TorusGeometry(1,.089,6,18)
  for(const i of [1,7,14,22,31]){
    const t=i/33,[x,y,z]=spine(t),w=1.12-.84*t**3
    p(band,m.bronze,x,y,z,1.76*w,1.79*w,2.76,brass,0,0,0,126)
    p(drum,m.bronze,x,(y+25.6)/2,z,.16,25.6-y,.16,brass,0,0,0,128)
    p(kit.abacus,m.bronze,x,y-1.84*w,z,.63,.23,.62,brass,0,0,0,129)
    p(kit.garnet,m.glow,x,y-3.11*w,z,.52*w,1.36*w,.52*w,mint,0,0,0,123)
    for(const s of sides)p(kit.moonLeaf,m.bronze,x+.29*s*w,y-2.84*w,z,.68*w,1.29*w,.63*w,brass,0,0,-s*.41,109)
  }
  // Ribs become shorter and rake backwards towards the last floating pair.
  const ribs=join(sides.map(s=>bone([
    [s*.91,0,0,.48],[s*3,-.6,0,1.23],[s*11,-2,-.2,.87,1.3],
    [s*17.5,-7,-1.1,.79,1.14],[s*19.6,-15,-2.4,.68,1.04],
    [s*17.6,-21,-3,.54],[s*15.92,-25,-4,.04]
  ],19)))
  for(let i=0;i<14;i++){
    const t=i/13,scale=.85+.2*sin(t*PI)-.084*t**4
    p(ribs,m.plain,...spine(.04+t*.68),scale,.91-.52*t**5,.9+t,ivory,0,0,.055*sin(i*.8),211)
  }
}

export function buildRiver({scene,stage,put,kit,m,plane,cube,drum}){
  const p=front(put,X,Y,Z),rand=random(117)
  whale(p,m,drum,kit)
  const vault=grid(36,54,(u,v)=>[129.2*(u-.5),23.7+sin(PI*u)*sin(PI*v)*(.7+1.01*rand()),205.2*(v-.5)])
  p(vault,m.stone,0,0,0,1,1,1,silt,0,0,0,231)
  const arch=join(sides.map(s=>bone([[s*64,10,0,1.57],[s*59,15,0,1.42],
    [s*49,19,0,1.28],[s*25,21.7,0,1.17],[0,24.2,0,1]],12)))
  for(let i=-3;i<=3;i++)p(arch,m.edge,0,0,30.4*i,1,1,1,silver,0,0,0,215)
  const jewel=new T.OctahedronGeometry()
  const cuff=new T.CylinderGeometry(.23,.83,.77,8)
  for(const s of sides){
    const x=s*26.6
    p(plane,m.tide,x,-1.25,0,30.4,144.4,1,0x177372,0,-PI/2,0,211)
    for(const a of sides){
      p(cube,m.stone,x+15.27*a,-1,0,.21,2,144.5,silt,0,0,0,211)
      p(cube,m.stone,x,-1,72.27*a,30.6,2,.21,silt,0,0,0,211)
    }
    for(let i=-3;i<=3;i++){
      const z=i*30.4,r=-s*PI/2
      p(kit.clusteredPier,m.edge,s*63.1,7,z,1.44,17,1.44,silver,0,0,0,201)
      p(kit.abacus,m.bronze,s*63.1,10,z,1.72,.5,1.72,brass,0,0,0,145)
      if(i===3)continue
      p(kit.archivolt,m.edge,s*62.4,10,z+15.2,15.2,13,1.5,silver,r,0,0,199)
      p(kit.giltRib,m.bronze,s*62.2,10,z+15.2,15.2,13,.65,brass,r,0,0,185)
      for(const q of sides){
        p(kit.ogive,m.glow,s*63.7,10.5,z+15.2+q*4,2.86,8,.3,0x388080,r,0,0,195)
        p(kit.tracery,m.bronze,s*63.45,10.5,z+15.2+q*4,2.86,8,.43,brass,r,0,0,125)
      }
    }
    for(let i=-4;i<=4;i++){
      const u=s*(i%2?13:24),v=i*15.2,h=i%2?4:10
      p(drum,m.bronze,u,(h+25.5)/2,v,.078,25.5-h,.078,brass,0,0,0,164)
      for(const q of sides)p(cuff,m.bronze,u,h+q*1.03,v,1,1,1,brass,0,q<0?PI:0,0,148)
      p(jewel,m.glow,u,h,v,.65,1.54,.65,mint,0,0,0,183)
      p(jewel,m.glow,u,h-1.91,v,.19,.57,.19,mint,0,0,0,142)
    }
  }
  // The tide shader carries the current. Broken rings spread at the ribs.
  const wake=moving(scene,new T.RingGeometry(.955,1,24,1,0,5.53).rotateX(-PI/2),
    m.glow,0x53b3ad,'鲸骨暗河',36)
  wake.name='鲸骨暗河 · 涟漪'
  const matrix=new T.Matrix4(),size=V(),foam=new T.Color()
  let time=0
  return (dt,pos)=>{
    wake.visible=!stage.value&&Math.abs(pos.x-X)<105&&Math.abs(pos.z-Z)<145&&Math.abs(pos.y-Y)<44
    if(!wake.visible)return
    time+=dt
    for(let i=0;i<36;i++){
      const t=(time*.37+i*.31)%1,r=.3+2.6*t
      matrix.makeRotationY(i*2.4+t).scale(size.set(r,1,r*.81))
        .setPosition(X+(i%2?1:-1)*(16.8+sin(i)),Y-1.23,Z+23-5.23*Math.floor(i/2))
      wake.setMatrixAt(i,matrix)
      wake.setColorAt(i,foam.setRGB(.04,.54,.44).multiplyScalar(1-t))
    }
    wake.instanceMatrix.needsUpdate=wake.instanceColor.needsUpdate=true
    wake.computeBoundingSphere()
  }
}
