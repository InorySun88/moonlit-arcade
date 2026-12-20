import {decorate} from './skybridge-craft.js'
import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,grid,tube,rings,join,fade} from './geometry.js'
import {moving,place} from './outer-east.js'
import {front} from './outer-gate.js'
import {mechanisms} from './outer-cellar.js'
import {skyline} from './avenue-skyline.js'
import {buildMasonry} from './skybridge-masonry.js'
import {plantGardens,gardenShapes} from './skybridge-gardens.js'
import {furnishBridge} from './skybridge-furnish.js'

const gold=0xf5c780,teal=0x237273,slate=0x36415b,pearl=0xdce0dd
const mint=new T.Color(.29,2.73,1.86),ice=new T.Color(.64,1.52,2.95)
const sides=[-1,1]

// Keep the avenue's actual tower models, chapel and valley. Remove only
// the distant representation of this bridge between the two bastions.
function valley(parts){
  const put=(g,mat,x,y,z,w,h,d,c,r,rx,rz,far)=>{
    if(z< -935&&y>273&&y<417&&x> -446&&x<359)return
    // At 70F the west face of the distant clock tower otherwise cuts
    // through the playable portal at x=361. Recess this one tier and its trim.
    if(x>=359&&x<=402&&z< -935&&z> -1010&&y>276&&y<356)x+=3.8
    parts.put(g,mat,x,y,z,w,h,d,c,r,rx,rz,far)
  }
  const box=(x,y,z,w,h,d,mat,c,r,far)=>put(parts.cube,mat,x,y,z,w,h,d,c,r,0,0,far)
  skyline({...parts,layout:parts.layout.avenue,put,box})
}

// Carry the playable doorway up into the recessed west face of the clock
// tower. The actual clock at 452 m and the connecting route stay exposed.
function westFace({layout,put,m,kit,cube,cap,lanterns}){
  const {x,h,z}=layout.ports[0].cell
  const p=front(put,x+5.58,h,z,-PI/2)
  for(const u of [4.5,-4.5,-13.5,-22.5,-31.5]){
    p(kit.clusteredPier,m.edge,u,-26,.29,.71,68,.79,0x8296a6,0,0,0,247)
    for(const v of [-.77,11.43,35.52,41.17])p(cube,m.bronze,u,v,.27,1.83,.47,1.54,gold,0,0,0,193)
    p(cap,m.edge,u,43,.37,.92,3.68,.86,slate,0,0,0,207)
  }
  for(const u of [0,-9,-18,-27]){
    for(const bottom of [1.25,15.7]){
      if(!u&&bottom<2)continue
      const height=bottom<2?10.7:18.61
      p(kit.ogive,m.glass,u,bottom,.13,3.34,height,.14,pearl,0,0,0,235)
      p(kit.archivolt,m.edge,u,bottom,.54,3.31,height,.56,0x94a3b7,0,0,0,173)
      p(kit.regalLight,m.bronze,u,bottom,.25,3.22,height,.09,gold,0,0,0,136)
      p(kit.star,m.glow,u,bottom+.63*height,.29,.47,1.06,.13,ice,0,0,0,141)
    }
  }
  for(const s of sides){
    p(kit.garnet,m.glow,s*4.49,4.33,1.11,.33,1.49,.19,mint)
    lanterns.push(V(x+3.39,h+4.18,z+s*4.49))
  }
  const door=front(put,x+3.37,h,z,-PI/2)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    door(kit.star,m.bronze,1.27*sin(a),2.9+1.27*cos(a),.02,.078,.19,.09,gold,0,0,-a)
  }
  for(const a of [-.86,1.24])door(cube,m.bronze,.56*sin(a),2.9+.56*cos(a),.07,.084,1.28,.1,gold,0,0,-a)
  door(kit.garnet,m.glow,0,2.9,.11,.163,.23,.15,mint)
}

// The openwork cup is fixed to a suspended spindle. Three independent
// gimbals turn around the same drop of dew above the crossing.
function calyx({layout,scene,put,kit,m,ring,cap,drum,stage}){
  const {x,h,z}=layout.zones.get(22).cells.find(t=>t.i===0&&t.j===28)
  const y=h+10
  const outline=(u,t)=>{
    const w=sin(PI*t)**.69,k=2*u-1
    return [k*(.07+4.9*w),9*t*t+1.35*w*k*k,2.6+11*sin(t*1.93)-w*k*k*1.83]
  }
  const leaf=join([false,true].map(reverse=>grid(8,17,outline,false,reverse)))
  const veins=join([0,.5,1].map(u=>tube(Array.from({length:17},(_,i)=>outline(u,i/16)),.155)))
  for(let j=0;j<6;j++){
    const r=(j+.5)*tau/6
    for(const k of [1,.69]){
      const a=r+(k===1?0:PI/6)
      put(leaf,m.bronze,x,y,z,k,k,k,k===1?teal:0x44978f,a,0,0,590)
      put(veins,m.bronze,x,y,z,k,k,k,gold,a,0,0,212)
      put(kit.garnet,m.glow,x+sin(a)*12.9*k,y+8.8*k,z+cos(a)*12.9*k,.35,1.35,.43,mint,a,0,0,193)
    }
    put(kit.volute,m.bronze,x+sin(r)*3.66,y-2,z+cos(r)*3.66,2.55,3.2,.61,gold,r,0,0,98)
  }
  for(const [a,r] of [[-2,2.4],[-1.5,3.3],[-.8,3.65],[.07,4.2]]){
    put(drum,m.bronze,x,y+a,z,r,.69,r,teal,0,0,0,470)
    put(ring,m.bronze,x,y+a+.28,z,r,r,1,gold,0,PI/2,0,248)
  }
  put(cap,m.bronze,x,y-3.45,z,2.5,4,2.5,gold,0,PI,0,279)
  put(kit.garnet,m.glow,x,y-6.21,z,.53,1.61,.53,mint,0,0,0,115)
  const dew=rings([[-4,.05],[-2.4,2.3],[-.8,2.45],[1.72,1.32],[6,.04]])
  put(dew,m.glow,x,y+14,z,1,1,1,mint,0,0,0,590)
  for(const r of [5,5.27,10.6,11.12,14.5])put(ring,m.bronze,x,h+.045,z,r,r,.23,gold,0,-PI/2,0,105)
  for(let i=0;i<12;i++){
    const r=i*PI/6
    put(kit.star,m.glow,x+sin(r)*12.8,h+.06,z+cos(r)*12.8,.68,1.51,.08,mint,r,-PI/2,0,85)
  }
  // The inner coronet supports the nested gimbals.
  for(let i=0;i<12;i++){
    const r=i*PI/6
    put(kit.grilleSpike,m.bronze,x+sin(r)*4.8,y+5.5,z+cos(r)*4.8,2.9,3.1,2.9,gold,r,PI,0,117)
  }
  put(ring,m.bronze,x,y+5.55,z,4.85,4.85,1,gold,0,PI/2,0,242)
  const orbit=[6,7.1,8.5].map(r=>moving(scene,new T.TorusGeometry(r,.135,6,64),m.bronze,gold,'露珠仪'))
  const matrix=new T.Matrix4(),angles=new T.Euler(0,0,0,'YXZ')
  let angle=0
  return (dt,pos)=>{
    angle+=dt*.19
    for(const [i,o] of orbit.entries()){
      o.visible=!stage.value&&(!pos||Math.hypot(pos.x-x,pos.z-z)<477)
      if(o.visible)place(o,matrix.makeRotationFromEuler(angles.set(.38+i*.57,i*1.22+angle*(i===1?-1:1),0)).setPosition(x,y+14,z))
    }
  }
}

export function buildDistrict(parts){
  parts={...parts,...gardenShapes()}
  const {scene,layout,kit,m,cube,ring,put,stage,lanterns,flight,cap}=parts
  const {actor,finish}=mechanisms({scene,moving,place})
  valley(parts)
  westFace(parts)
  const heights=buildMasonry(parts)
  const spin=calyx(parts)
  const wind=furnishBridge(parts)
  plantGardens(parts)
  for(const s of layout.steps){
    flight(s)
    // From the garden below, each long flight reads as a supported bridge.
    const {x,z,h,dx,dz,base,length,width}=s
    const yaw=Math.atan2(-dz,dx),tilt=Math.atan2(h-base,length)
    const p=front(put,x-dx*length/2,(base+h)/2-.41,z-dz*length/2,yaw)
    for(const side of sides){
      p(cube,m.edge,0,0,side*width*.46,Math.hypot(length,h-base),.43,.36,pearl,0,0,tilt,145)
      p(cube,m.bronze,0,-.21,side*width*.46,Math.hypot(length,h-base),.089,.39,gold,0,0,tilt,95)
    }
    for(let j=-5;j<=5;j++){
      const u=j/11
      p(cube,m.bronze,length*u,(h-base)*u-.14,0,.215,.17,width*.91,gold,0,0,tilt,92)
      p(kit.star,m.glow,length*u,(h-base)*u-.29,0,.29,.63,.17,mint,0,PI/2,0,70)
    }
  }
  function mark({x,h,z},color){
    put(ring,m.glow,x,h+.05,z,1.47,1.47,.53,color,0,-PI/2)
    put(kit.star,m.bronze,x,h+.04,z,1.38,1.38,.075,gold,0,-PI/2)
  }
  for(const z of layout.zones.values())if(['休息','入口','祭坛','宝箱'].includes(z.type))mark(z.center,gold)
  for(const e of [...layout.walls,...layout.arches]){
    const {x,z,h,angle:r,gate,port}=e
    if(!gate&&!port)continue
    const p=front(put,x,h,z,r)
    for(const s of sides){
      p(cube,m.stone,s*3.22,3.65,0,1.32,7.3,1.08,slate)
      p(kit.clusteredPier,m.edge,s*3.12,0,0,.62,8,.8,pearl)
      for(const t of [.28,1.5,5.86,7.48])p(kit.abacus,m.bronze,s*3.12,t,0,.75,.31,.9,gold)
      for(const v of sides)p(kit.garnet,m.glow,s*3.1,2.4,v,.247,1.26,.16,ice)
      p(cap,m.bronze,s*3.12,10,0,.61,5,.61,teal)
    }
    p(cube,m.edge,0,9.13,0,7.61,6.43,.74,slate)
    p(kit.archivolt,m.edge,0,3.31,0,2.7,4.6,.98,pearl)
    for(const s of sides){
      p(kit.giltRib,m.bronze,0,3.31,s*.52,2.7,4.6,.16,gold,s>0?0:PI)
      p(kit.sun,m.bronze,0,9.21,s*.49,1.27,1.27,.24,gold,s>0?0:PI)
    }
    if(port){
      p(cube,m.plain,0,3,.14,5.36,6,.39,teal)
      p(ring,m.glow,0,2.9,-.31,1.82,1.82,1,ice)
      p(port.room===1?kit.dialRim:kit.moon,m.bronze,0,2.9,-.36,1.6,1.6,.46,gold,PI)
      mark(port.cell,ice)
      continue
    }
    const grate=actor(gate.name,x,h,z,r,gate,133,1.36,(mat,t)=>mat.makeTranslation(0,5.95*fade(t,0,1),0))
    for(let i=-6;i<=6;i++){
      grate(cube,m.bronze,i*.4,3.25,0,.091,5.96,.18,teal)
      grate(kit.grilleSpike,m.bronze,i*.4,0,0,1.35,1.52,1.38,gold)
    }
    for(const y of [.77,3.67,5.26])grate(cube,m.bronze,0,y,0,5.21,.15,.19,gold)
    for(const s of sides)grate(kit.garnet,m.glow,0,2,s*.17,.47,1.96,.26,mint)
    mark(gate.trigger,mint)
    const a=gate.trigger.x+2.23,b=gate.trigger.z-2.23,y=gate.trigger.h
    layout.block(a,b,.83,.84,2.91).layer=y
    put(kit.abacus,m.edge,a,y,b,.83,.33,.84,slate)
    put(kit.clusteredPier,m.bronze,a,y+.31,b,.46,1.25,.46,teal)
    put(kit.sun,m.bronze,a,y+1.46,b+.37,.74,.74,.25,gold)
    lanterns.push(V(a,y+2,b+.75))
    const lever=actor(gate.name,a,y+1.47,b+.62,0,gate,71,.75,(mat,t)=>mat.makeRotationZ(1.6*fade(t,0,1)-.8))
    lever(cube,m.bronze,0,.52,0,.14,1.28,.15,gold)
    lever(kit.garnet,m.glow,0,1,0,.21,.63,.21,mint)
  }
  decorate({...parts,heights})
  const move=finish()
  return (dt,pos)=>{move(dt,pos,stage.value);spin(dt,pos);wind(dt,pos)}
}
