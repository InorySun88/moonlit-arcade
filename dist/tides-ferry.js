import * as T from './vendor/three.js'
import {V,grid,join,tube,PI,tau,cos,sin} from './geometry.js'
import {moving,place} from './outer-east.js'

const y=-23*4.48,x=-3*7.6,Z=j=>-(140+j)*7.6,sides=[-1,1]
const gold=0xe6b474,ash=0x8898ad,pearl=0xc4d8df,ink=0x262c43,pall=0x64376e
const phosphor=new T.Color(.41,2.1,1.66),violet=new T.Color(1.52,.44,2.12)
const cloth=()=>grid(20,3,(u,v)=>[
  (u-.5)*(1-.5*sin(v*PI)),v-.15*(1-v)*(u+sin(17*u)**6),.25*sin(9*PI*u+v)
])

// A single rigid floating body. The three materials share its heave, pitch and roll.
function barge({scene,m,stage,kit,cube,cap}){
  const hull=[],trim=[],lights=[],jewel=new T.OctahedronGeometry()
  function set(group,g,a,b,c,w,h,d,r=0){
    group.push(g.clone().scale(w,h,d).rotateY(r).translate(a,b,c))
  }
  function rail(u,v){
    const t=2*u-1
    return [(5.5-2.1*v)*(1-t**4),2+4*t**6-4*v,t*(21-3*v)]
  }
  for(const s of sides){
    hull.push(grid(28,3,rail).scale(s,1,1))
    for(const v of [0,.23])trim.push(tube(Array.from({length:17},(_,i)=>rail(i/16,v)),.17,5,28).scale(s,1,1))
    trim.push(tube([[0,5.8,20*s],[0,8,22*s],[0,10.6,21*s],[0,11,19*s],[0,10,18*s]],.45))
    set(lights,jewel,0,8.6,s*19.2,.68,1.5,.68)
    for(let i=-2;i<=2;i++){
      const z=i*4
      set(trim,cube,s*3.45,5.25,z,.22,6.5,.22)
      set(lights,jewel,s*3.56,5.81,z,.29,.81,.4)
      if(i!==2)set(trim,kit.archivolt,s*3.6,5.8,z+2,1.92,2.56,.29,s*PI/2)
    }
    set(trim,kit.archivolt,0,4,s*8,3.42,4.54,.32)
    for(let i=-5;i<=5;i++){
      const t=i/8
      set(trim,cube,s*(5.5*(1-t**4)),3+4*t**6,t*21,.19,2,.19)
      set(lights,cap,s*(5.5*(1-t**4)),4.4+4*t**6,t*21,.29,1.06,.29)
    }
  }
  hull.push(grid(28,1,(u,v)=>{
    const [a,b,c]=rail(u,0)
    return [v?a:-a,b,c]
  }))
  hull.push(grid(14,10,(u,v)=>[9*(u-.5),8.27+3.47*(1-Math.abs(2*u-1))**2+(2*v-1)**6,18*v-9]))
  for(let i=-2;i<=2;i++){
    set(trim,kit.spire,0,11.2,i*4,1.2,i===0?3:1.71,1.2)
    set(trim,cube,i*2,8.45,0,.11,.21,18.36)
  }
  const body=[moving(scene,join(hull),m.plain,ink,'灵舟'),moving(scene,join(trim),m.bronze,gold,'缠枝船舷'),
    moving(scene,join(lights),m.glow,phosphor,'引魂火')]
  const matrix=new T.Matrix4(),euler=new T.Euler()
  let t=0
  return (dt,pos)=>{
    t+=dt
    const a=x-30.4,b=Z(49)
    const visible=!stage.value&&Math.hypot(pos.x-a,pos.z-b)<166
    matrix.makeRotationFromEuler(euler.set(.018*sin(t*.65),.21,.039*cos(.9*t)))
    matrix.setPosition(a,y-1.14+.21*sin(t*1.2),b)
    for(const mesh of body){
      mesh.visible=visible
      if(visible)place(mesh,matrix)
    }
  }
}

export function buildFerry(parts){
  const {put,m,kit,plane,cube,layout,ring,cap,drum,lanterns}=parts
  const p=(g,mat,u,h,z,w,H,d,c,range=203,r=0,rx=0,rz=0)=>put(g,mat,x+u,y+h,z,w,H,d,c,r,rx,rz,range)
  const fold=cloth()
  const gem=new T.OctahedronGeometry()
  for(const s of sides){
    const u=s*30.4,z=Z(50)
    p(plane,m.tide,u,-1.14,z,38,98.8,1,0x147e89,189,0,-PI/2)
    for(const a of sides){
      p(cube,m.stone,u+19.2*a,-2,z,.4,4,99,ash)
      p(cube,m.stone,u,-2,z+49.6*a,38,4,.4,ash)
    }
  }
  // The bell has fallen mouth first and lodged against the east quay.
  const bell=new T.LatheGeometry([[12,0],[12,.75],[9,3.7],[7.6,7.6],[6.6,15],[6.4,18],
    [6.8,18.4],[6.8,19.5],[6,20.7],[2,21.8],[.1,21.8]].map(q=>new T.Vector2(...q)),32)
  const tilt=.31,fall=new T.Matrix4().makeRotationZ(tilt)
  function casting(g,mat,u,h,v,w,H,d,c,r=0,rx=0){
    const rotation=new T.Euler().setFromRotationMatrix(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,r,0,'YXZ')).premultiply(fall),'YXZ')
    put(g,mat,x+30.4+u*cos(tilt)-h*sin(tilt),y-9+h*cos(tilt)+u*sin(tilt),Z(51)+v,w,H,d,c,rotation.y,rotation.x,rotation.z,149)
  }
  casting(bell,m.bronze,0,0,0,1,1,1,0x517b75)
  for(const [h,r] of [[8,7.62],[9,7.45],[16,6.56],[17,6.51],[19.3,6.81]])casting(ring,m.bronze,0,h,0,r,r,6,gold,0,PI/2)
  casting(ring,m.bronze,0,23,0,2.46,2.6,13,gold)
  for(let i=0;i<14;i++){
    const r=tau*i/14
    casting(kit.garnet,m.glow,7.11*sin(r),10,7.11*cos(r),.51,4.75,.51,phosphor,r,-.13)
    casting(kit.archivolt,m.bronze,7.48*sin(r),9,7.48*cos(r),1.41,6.45,.41,gold,r,-.122)
  }
  // Five aisles. The rib profiles meet the webs along both diagonals.
  const crown=a=>Math.sqrt(1-Math.abs(a))*(1+.12*Math.abs(a))
  const web=grid(10,10,(u,v)=>{
    const a=2*u-1,b=2*v-1
    return [a,12*crown(Math.min(Math.abs(a),Math.abs(b))),b]
  })
  const face=grid(20,1,(u,v)=>[2*u-1,12*crown(2*u-1)*v,0])
  const rib=tube(Array.from({length:23},(_,i)=>[i/11-1,11.84*crown(i/11-1),0]),.02,4,22)
  for(let j=39.5;j<=63.5;j+=4){
    const z=Z(j)
    for(const [a,w] of [[-60.8,11.4],[-30.4,19],[0,11.4],[30.4,19],[60.8,11.4]]){
      p(kit.archivolt,m.edge,a,27,z+.83,w-1.14,25.4,1.66,pearl,172)
      p(kit.giltRib,m.bronze,a,27,z+.9,w-1.14,25.4,.21,gold,131)
      if(j===39.5||j===63.5)p(face,m.stone,a,42,z,w,1,1,ash)
      if(j===63.5)continue
      p(web,m.stone,a,42,z-15.2,w,1,15.2,ash)
      const l=Math.hypot(w,15.2)
      for(const s of sides)p(rib,m.edge,a,42,z-15.2,l,1,l,pearl,140,s*Math.atan2(15.2,w))
    }
    for(const s of sides)for(const d of [11.4,49.4]){
      const a=s*d
      if(j>39.5&&j<63.5){
        layout.block(x+a,z,1.79,1.79,42).layer=y
        p(kit.clusteredPier,m.edge,a,0,z,1.29,42,1.29,ash)
        for(const h of [0,26,41]){
          p(kit.abacus,m.edge,a,h,z,1.78,1,1.78,pearl,106)
          p(kit.abacus,m.bronze,a,h+.75,z,1.81,.19,1.81,gold,91)
        }
        p(cube,m.bronze,a,3,z+1.5,.17,.14,1.75,gold,74)
        p(gem,m.glow,a,3.95,z+2.15,.49,.99,.49,phosphor,121)
        p(cap,m.bronze,a,4.99,z+2.15,.61,.83,.61,gold,82)
        lanterns.push(V(x+a,y+4,z+2.15))
        p(fold,m.plain,a,10,z+1.68,3.6,15.7,1,pall,153)
        p(kit.crownMark,m.bronze,a,16,z+2.01,1.12,1.83,.09,gold,98)
      }
      if(j===63.5)continue
      p(kit.archivolt,m.edge,a,20,z-15.2,14.03,21.5,1.49,pearl,160,PI/2)
      if(d===49.4){
        p(face,m.stone,s*72.2,42,z-15.2,15.2,1,1,ash,201,PI/2)
        for(const q of [-1,0,1]){
          const b=z-15.2+q*7.8
          p(kit.ogive,m.glass,s*71,10,b,3.4,q?22:28,.3,pearl,193,-s*PI/2)
          p(kit.tracery,m.bronze,s*70.8,10,b,3.4,q?22:28,.32,gold,118,-s*PI/2)
        }
      }
    }
  }
  // The field actor adds (+.43,+.64) to the encounter focus. Keep her out
  // of the entry camera and leave the red carpet open even during a challenge.
  const lake=layout.zones.get(52),seal=Z(60.5)
  lake.focus={x:x+3.8-.43,z:seal-.64}
  p(parts.disc,m.seal,3.8,.014,seal,1.71,1.71,1,pearl,65,0,-PI/2)
  for(const r of [1.29,1.73])p(ring,m.bronze,3.8,.018,seal,r,r,.092,gold,65,0,-PI/2)
  p(kit.crownMark,m.bronze,3.8,.024,seal+.47,.89,1.12,.039,gold,68,0,-PI/2)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    p(kit.star,m.bronze,3.8+1.49*sin(a),.021,seal+1.49*cos(a),.176,.23,.029,gold,53,a,-PI/2)
  }
  // The throne hangs above a navigable passage. Only the four canopy posts touch the floor.
  const end=Z(62.5)
  const tether=join(Array.from({length:18},(_,j)=>new T.TorusGeometry(.239,.052,5,10)
    .scale(.94,1.97,1).rotateY(j%2?1.31:.11).translate(0,.757*j,0)))
  for(const s of sides){
    for(const a of [3.8,11.4]){
      p(kit.clusteredPier,m.edge,s*a,0,end,.92,26,.92,pearl)
      layout.block(x+s*a,end,1.29,1.29,26).layer=y
      for(const h of [0,5,24])p(kit.abacus,m.bronze,s*a,h,end,1.29,.63,1.29,gold,172)
      p(kit.spire,m.bronze,s*a,25,end,3.24,6.6,3.24,gold)
      p(kit.garnet,m.glow,s*a,2,end+1,.36,2.3,.47,phosphor)
    }
    for(const side of sides){
      const a=s*3.53,b=end+side*2.38
      p(cube,m.bronze,a,19.38,end+side*1.37,.42,.62,2.94,gold)
      p(tether,m.bronze,a,6.4,b,1,1,1,gold,93)
      p(kit.abacus,m.bronze,a,6.37,b,.553,.29,.47,gold)
      p(kit.garnet,m.glow,a,5.07,b,.29,1.06,.29,phosphor)
    }
    p(fold,m.plain,s*7.6,6,end-1,7.2,18,2,pall)
    p(kit.archivolt,m.bronze,s*7.6,16,end+1,3.75,10,2,gold)
    p(kit.volute,m.bronze,s*2.45,6.8,end+s*2,1.37,2,4,gold,109,s<0?PI:0)
    p(cube,m.bronze,s*2.46,8.6,end,.58,.57,4.92,gold)
    for(let i=2;i<=6;i++){
      const u=s*i*7.6,h=23-(i%3)*4
      p(kit.ogive,m.glass,u,12,Z(63.33),3.2,h,.22,pearl)
      p(kit.tracery,m.bronze,u,12,Z(63.3),3.2,h,.34,gold)
    }
  }
  p(cube,m.bronze,0,5.8,end,8.4,1.32,5.8,gold)
  p(cube,m.plain,0,5.77,end,8.46,.93,5.87,pall)
  for(let j=-4;j<=4;j++){
    const u=j*.857
    p(kit.crownMark,m.bronze,u,5.71,end+2.964,.327,.44,.21,gold,83)
    p(kit.garnet,m.glow,u,5.89,end+3.03,.067,.186,.12,j%2?violet:phosphor,86)
  }
  for(const h of [7.21,8.89])p(cube,m.bronze,0,h,end-1.14,5.44,.193,1.03,gold)
  for(const s of sides){
    p(kit.volute,m.bronze,s*1.86,8.09,end-.89,.72,.86,.41,gold,102,s===1?0:PI)
    p(kit.pennon,m.plain,s*1.69,9.01,end-1.24,.81,4.46,.18,ink)
    p(kit.moon,m.bronze,s*1.69,11.24,end-1.09,.39,.39,.24,gold)
  }
  p(cube,m.plain,0,6.72,end,4.89,.75,4.75,pall)
  p(kit.ogive,m.plain,0,7,end-1.94,2.91,11,1,pall)
  p(kit.archivolt,m.bronze,0,7,end-1.31,2.91,11,1.61,gold)
  p(kit.crownMark,m.bronze,0,11,end-1,1.76,2.28,.24,gold)
  p(kit.archivolt,m.bronze,0,19,end+1,4,9.4,2,gold)
  p(kit.ogive,m.glass,0,8,Z(63.33),10.8,33,.22,pearl)
  p(kit.tracery,m.edge,0,8,Z(63.3),10.8,33,.32,ink)
  p(kit.moon,m.glow,0,21.4,end+1.54,2.26,2.26,.5,phosphor)
  // A violet rose above the central nave, suspended from its crossing boss.
  const z=Z(55.5)
  p(drum,m.bronze,0,36,z,.21,31,.21,gold)
  for(const r of [6.3,7.2])p(ring,m.bronze,0,20,z,r,r,5,gold,187,0,PI/2)
  for(let i=0;i<16;i++){
    const r=tau*i/16,u=6.8*sin(r),b=6.8*cos(r)
    p(gem,m.glow,u,19.4,z+b,.42,i%2?1.2:2.5,.42,i%2?violet:phosphor)
    p(kit.crownMark,m.bronze,u,20,z+b,1.36,i%2?1.6:3.7,.32,gold,179,r)
    if(i%4===0)p(cube,m.bronze,u/2,25,z+b/2,.16,12.11,.16,gold,175,r,-.597)
  }
  p(gem,m.glow,0,18,z,1.2,4.13,1.2,violet)
  return barge(parts)
}
