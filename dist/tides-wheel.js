import * as T from './vendor/three.js'
import {PI,tau,sin,cos,grid,join,tube,clamp} from './geometry.js'
import {moving,place} from './outer-east.js'

const X=-3*7.6,Y=-23*4.48,Z=-154*7.6
const sides=[-1,1],iron=0x253747,oak=0x975434,gold=0xf5bd61,bronze=0x997350
const silver=0xb7cfe0,slate=0x586878,sea=0x327974,mint=new T.Color(.138,1.96,1.51)
const arc=t=>14*Math.sqrt(t*(1.58-.58*t))

export function buildWheel({scene,layout,stage,kit,m,cube,plane,drum,put}){
  const p=(g,mat,x,y,z,w,h,d,c,r=0,rx=0,rz=0,range=249)=>
    put(g,mat,X+x,Y+y,Z+z,w,h,d,c,r,rx,rz,range)
  const metal=m.bronze
  p(plane,m.tide,0,-18,0,83.6,83.6,1,0x1e6774,0,-PI/2)
  // The axle bridges two freestanding bearing piers in the wet well.
  for(const s of sides){
    p(cube,m.stone,s*42.2,-10,0,1,20,85,slate)
    p(cube,m.stone,0,-10,s*42.2,85,20,1,slate)
    for(const r of [0,PI/2])for(let i=-2;i<=2;i++){
      const a=s*41,b=15.2*i
      p(kit.clusteredPier,m.edge,r?a:b,-19,r?b:a,1,19,1,silver)
      p(kit.abacus,metal,r?a:b,-2,r?b:a,1.4,.56,1.4,bronze)
    }
    p(kit.clusteredPier,m.edge,0,-19,10*s,2.3,26,2.3,slate)
    for(const y of [-16,-4.2,4.5,5.6])p(kit.abacus,metal,0,y,10*s,2.72,1,2.72,gold)
    p(drum,metal,0,8,10*s,2.83,3.98,2.83,sea,0,PI/2)
    p(kit.star,metal,0,8,12.1*s,2.25,2.25,4,gold,s<0?PI:0)
    p(kit.garnet,m.glow,0,6.66,12.3*s,.72,2.68,1,mint)
    for(const k of sides){
      p(cube,metal,k*4.43,-7,s*10,1.09,22,1.5,bronze,0,0,k*.334)
      p(kit.clusteredPier,m.edge,k*7.96,-19,s*10,1.48,3.1,1.48,silver)
    }
  }
  p(drum,metal,0,8,0,1.83,22,1.83,iron,0,PI/2)

  // Sixteen open buckets. A pair of tracery wheels holds the curved sails.
  const wood=[],band=[],gilt=[],lights=[]
  const hoop=(r,t,z,n=64)=>new T.TorusGeometry(r,t,5,n).translate(0,0,z)
  const pane=new T.OctahedronGeometry()
  for(const s of sides){
    band.push(kit.ratchet.clone().scale(19,19,12).translate(0,0,6.74*s))
    for(const r of [8.6,24.2,28.7])band.push(hoop(r,.71,4*s))
    for(const r of [6,9,23.7,24.8,28.9])gilt.push(hoop(r,.18,4.72*s))
    lights.push(hoop(26.5,.139,4.24*s),hoop(4.28,.22,7.54*s))
    // Keep a side's spokes in their local frame. Only the final turn differs
    // between buckets; merge once per material before making the 16 turns.
    const spokeWood=[],spokeBand=[],spokeGilt=[],spokeLights=[]
    const radial=(g,x,y,z,w,h,d,lean=0)=>g.clone().scale(w,h,d)
      .rotateZ(lean).translate(x,y,z*s)
    spokeWood.push(radial(cube,0,15,3.91,1.27,26,1.27))
    spokeBand.push(radial(cube,0,26.43,4.13,10.39,4.42,.54))
    spokeGilt.push(radial(cube,0,15,4.57,.264,24,.23),
      radial(kit.star,0,26.38,4.72,1.68,3.22,5),
      radial(kit.archivolt,0,14,4.02,3.25,9.83,.85))
    spokeLights.push(radial(pane,0,26.34,4.98,.72,1.53,.5))
    for(const sign of sides){
      spokeBand.push(radial(cube,sign*1.92,14,3.88,.52,19.3,.92,-sign*.208))
      spokeGilt.push(radial(pane,sign*3.8,25.21,4.46,.31,.31,.33),
        radial(pane,sign*3.8,27.6,4.46,.31,.31,.33))
    }
    if(s>0){
      for(let k=0;k<5;k++)
        spokeWood.push(radial(cube,-1.32+k*.683,30.26-k*1.24,0,.54,1.37,7.9,.506))
      spokeBand.push(radial(cube,-1.68,30.84,0,.89,.57,8.42,.506))
    }
    for(const [pieces,out] of [[spokeWood,wood],[spokeBand,band],[spokeGilt,gilt],[spokeLights,lights]]){
      const spoke=join(pieces)
      for(let j=0;j<16;j++){
        const turned=j===15?spoke:new T.BufferGeometry().copy(spoke)
        out.push(turned.rotateZ(j*tau/16))
      }
    }
  }
  const rotor=[[wood,m.plain,oak],[band,metal,bronze],[gilt,metal,gold],[lights,m.glow,mint]]
    .map(([bits,mat,tint])=>moving(scene,join(bits),mat,tint,'逆潮轮'))

  // Upper flume and the split fall spilling from the lip and the loaded rim.
  p(cube,m.stone,45,41,0,54,1.4,9,slate)
  p(cube,m.tide,45,42,0,54,.67,7,sea)
  for(const s of sides){
    p(cube,metal,45,42,s*4,54,2.8,.84,bronze)
    p(cube,metal,45,43.37,s*4,54,.22,1.18,gold)
    for(let i=0;i<7;i++){
      p(kit.ogive,m.glow,22+i*7.6,41.2,s*4.46,1.29,1.85,.1,mint,s<0?PI:0)
      const x=18.43+i*7.6,top=48+arc(Math.max(0,1-x/49.4))
      p(cube,metal,x,(top+40.5)/2,s*4,.32,top-40.5,.32,gold)
    }
  }
  const sheets=[]
  for(let i=0;i<11;i++){
    const depth=(i-5)*.605
    sheets.push(grid(2,10,(u,t)=>[-4.74*t+.67*t*t,.31-9.9*t*t,(u-.5)*.77+depth*(1+.26*t)]))
    sheets.push(grid(2,12,(u,t)=>[11.47+5.18*t+.4*sin(i+7*t),-23.2-37*t*t,depth*(1+1.21*t)+(u-.5)*.62]))
  }
  const cascade=moving(scene,join(sheets),m.tide,0x7adac8,'溢水')
  const matrix=new T.Matrix4(),gate=layout.survey.devices[0]
  let angle=0,speed=gate.open?0:1
  function update(dt,pos){
    speed=dt?clamp(speed+dt*(gate.open?-.31:.62)):+!gate.open
    angle=(angle-.112*speed*dt)%tau
    const show=!stage.value&&(!pos||(pos.x-X)**2+(pos.z-Z)**2+(pos.y-Y)**2<150**2)
    matrix.makeRotationZ(angle).setPosition(X,Y+8,Z)
    for(const mesh of rotor){
      mesh.visible=show
      if(show)place(mesh,matrix)
    }
    cascade.visible=show&&speed>.016
    if(cascade.visible)place(cascade,matrix.makeScale(1,1,speed).setPosition(X+18,Y+42,Z))
  }
  update(0)

  // The stone shell starts at the clustered piers; the gilt ridge runs north.
  const vault=grid(28,1,(u,v)=>[(u-.5)*98.8,arc(1-Math.abs(2*u-1)),190*v])
  const gable=grid(28,1,(u,v)=>[(u-.5)*98.8,v*arc(1-Math.abs(2*u-1)),0])
  for(const z of [-79.8,110.2])p(gable,m.stone,0,48,z,1,1,1,slate)
  p(vault,m.stone,0,48,-79.8,1,1,1,slate)
  for(const s of sides)p(cube,m.stone,s*60.8,48.55,15.2,22.8,1.1,190,iron)
  const rib=tube(Array.from({length:15},(_,i)=>[-49.4*(1-(i/14)**2),arc((i/14)**2)-.58,0]),.69,6,20)
  for(const s of sides){
    for(const z of [-57,-19,19,57,95]){
      const x=s*49.4
      layout.block(X+x,Z+z,1.89,1.89,48).layer=Y
      p(kit.clusteredPier,m.edge,x,0,z,1.56,48,1.56,silver)
      for(const y of [0,1,12,44,46])p(kit.abacus,metal,x,y,z,1.89,1,1.89,y===1||y===46?gold:bronze)
      p(rib,m.edge,0,48,z,1,1,1,silver,s>0?PI:0)
      p(rib,metal,0,47.33,z,1,.99,.58,gold,s>0?PI:0)
      if(z<95)p(kit.archivolt,m.edge,x,27,z+19,18.85,19,.93,silver,PI/2)
      if(z<95)p(kit.giltRib,metal,x-.93,27,z+19,18.85,19,.82,gold,PI/2)
      p(kit.ogive,m.glass,s*71.56,17,z-6,7.27,27,.31,silver,-s*PI/2)
      p(kit.tracery,metal,s*71.27,17,z-6,7.27,27,.53,gold,-s*PI/2)
    }
    for(const i of [-2,-1,0,1,2]){
      const x=i*20.2,z=s>0?-79.8:110.2,y=14-Math.abs(i)*1.47
      p(kit.ogive,m.glass,x,y,z+.69*s,7.41,31,.21,silver,s>0?0:PI)
      p(kit.archivolt,m.edge,x,y,z+1.24*s,7.41,31,.48,silver,s>0?0:PI)
      p(kit.tracery,metal,x,y,z+1.33*s,7.41,31,.42,gold,s>0?0:PI)
    }
  }
  return update
}
