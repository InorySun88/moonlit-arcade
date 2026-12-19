import * as T from './vendor/three.js'
import {PI,cos,sin,V,fade,grid} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {skyline} from './avenue-skyline.js'
import {buildHall} from './foundry-hall.js'
import {buildMachines} from './foundry-machines.js'
import {buildWater} from './foundry-water.js'

const q=PI/2,sides=[-1,1],iron=0x3a3644,blue=0x77859d,silver=0xc5ccda,copper=0xc27545,gold=0xfcc572
const fire=new T.Color(3.8,.81,.095),ice=new T.Color(.23,1.52,1.7)
const roofs=new Set([26,27,28,30,31,33,34,35,37,38,39,41,42,44])
// Low vaults fit under the sloping undersides of the two return stairs.
const heights={54:8,95:8,20:22,45:21,61:19,87:21,2:21,83:21,105:21,108:21}
const height=t=>t?(roofs.has(t.id)?0:heights[t.id]||(t.b>=12?12:13)):0
const inHall=t=>t&&!t.step&&t.zone.kind==='hall'

function city(parts){
  // Reuse the avenue's physical skyline, cutting its buried slabs at the tower precinct.
  const put=(g,m,x,y,z,...rest)=>{
    if(x>90&&z< -800&&y<100)return
    parts.put(g,m,x,y,z,...rest)
  }
  skyline({...parts,layout:parts.layout.avenue,underground:true,put,
    box:(x,y,z,w,h,d,m,c,r,far)=>put(parts.cube,m,x,y,z,w,h,d,c,r,0,0,far)})
  const {box,m,put:stamp,kit,cap}=parts
  box(380,92,-979.2,47,60,47,m.stone,blue,0,680)
  for(const s of sides)for(const d of sides){
    const x=380+s*23,z=-979.2+d*23
    stamp(kit.clusteredPier,m.edge,x,47,z,3.4,77,3.4,silver,0,0,0,600)
    stamp(cap,m.bronze,x,136,z,4.8,26,4.8,0x457570,0,0,0,530)
  }
}

function masonry({layout,kit,box,put,m,plane,cube,lanterns,flight}){
  // Every barrel vault meets its neighbours at the spring line.
  const vault=grid(8,1,(u,v)=>[7.61*u-3.805,Math.sqrt(1-(2*u-1)**2)*.22,(v-.5)*7.61])
  const rib=grid(8,2,(u,v)=>[7.6*u-3.8,Math.sqrt(1-(2*u-1)**2)*.219-.01+.01*Math.abs(v-.5),(v-.5)*.43])
  for(const s of layout.steps)flight(s)
  for(const t of layout.tiles.values()){
    if(inHall(t))continue
    const {x,h,z,i,j,id,step:s}=t
    const cold=t.b>=12,stone=cold?0x647e8f:t.b>0?0x897682:blue
    if(s){
      const r=s.angle,a=Math.atan2(s.h-s.base,s.length)
      put(cube,m.stone,x,h+7.09,z,7.65,.45,7.62/cos(a),stone,r,-a,0,97)
      for(const k of sides){
        box(x+k*s.dz*3.8,h+3.45,z-k*s.dx*3.8,.47,11.7,7.61,m.stone,stone,r,96)
        put(cube,m.bronze,x+k*s.dz*3.46,h+4.73,z-k*s.dx*3.46,.22,.32,7.62/cos(a),copper,r,-a,0,68)
      }
      if((i+j)%2===0){
        put(kit.archivolt,m.edge,x,h-1.65,z,3.35,8.23,.33,silver,r,0,0,51)
        put(kit.garnet,m.glow,x,h+5.48,z,.38,.91,.39,cold?ice:fire,r,0,0,65)
        lanterns.push(V(x,h+4.9,z))
      }
      continue
    }
    const H=height(t)
    box(x,h-.37,z,7.61,.71,7.61,m.stone,iron,0,H?114:250)
    put(plane,m.floor,x,h,z,7.6,7.6,1,cold?0x8eb2c4:t.b>0?0xb4a1a5:0xa2b3cd,0,-q,0,122)
    if(H){
      box(x,h+H+.21,z,7.62,.42,7.62,m.stone,stone,0,113)
      const a=id%2?q:0
      put(vault,m.stone,x,h+H*.78,z,1,H,1,stone,a,0,0,86)
      put(rib,m.edge,x+sin(a)*3.8,h+H*.78,z+cos(a)*3.8,1,H,1,silver,a,0,0,64)
      box(x+cos(a)*3.8,h+H*.779,z-sin(a)*3.8,.29,.26,7.62,m.bronze,copper,a,63)
      if(H>15&&(i+j)%4===0){
        const y=h+H-2.65
        box(x,y+1.26,z,.087,2.88,.087,m.bronze,iron,0,75)
        put(kit.lampBell,m.bronze,x,y-.6,z,2.4,2.3,2.4,copper,0,0,0,78)
        put(kit.garnet,m.glow,x,y-1.3,z,.32,1.84,.32,cold?ice:fire,0,0,0,95)
      }
    }
    for(const {to} of t.links)if(to.step&&to.id===t.id){
      const a=(x+to.x)/2,b=(z+to.z)/2,r=Math.atan2(to.x-x,to.z-z)
      if(H>7)box(a,h+(H+7)/2,b,7.62,H-7,.56,m.stone,stone,r,104)
      put(kit.archivolt,m.edge,a,h,b,3.56,7.73,.93,silver,r,0,0,80)
      box(a,h+7.07,b,7.72,.4,1.22,m.trim,silver,r,90)
    }
  }
  for(const e of layout.walls){
    const {cell:t,other:u,x,h,z,angle:r}=e
    if(e.port||t.step||inHall(t)||inHall(u))continue
    const H=Math.max(height(t),height(u)),cold=t.b>=12,p=front(put,x,h,z,r)
    if(!H&&!u){
      e.open='roof'
      for(const y of [.12,1.04])p(cube,m.edge,0,y,0,7.61,.16,.29,silver)
      for(let i=-5;i<=5;i++)p(cube,m.bronze,i*.72,.57,0,.075,.98,.15,gold,0,0,0,52)
      p(kit.pinnacle,m.edge,3.7,0,0,.36,2.45,.36,silver,0,0,0,85)
      continue
    }
    const top=H||(t.id===34||u?.id===34?12:8)
    p(cube,m.stone,0,top/2,0,7.61,top,.55,cold?0x697b96:0x868397,0,0,0,116)
    p(cube,m.edge,0,.57,0,7.62,1.14,.86,iron,0,0,0,69)
    p(cube,m.bronze,0,1.23,0,7.62,.16,.91,copper,0,0,0,48)
    p(kit.clusteredPier,m.edge,-3.62,0,0,.51,top,.54,silver,0,0,0,54)
    for(const d of u?sides:[-1]){
      const a=d<0?PI:0
      p(kit.archivolt,m.edge,0,1.4,.53*d,3,top-1.92,.38,silver,a,0,0,57)
      if((t.i+t.j+t.id)%3)continue
      p(kit.ogive,m.glass,0,1.34,.32*d,2.68,top-2.16,.13,cold?0x9ec1cf:0x9384a1,a,0,0,78)
      p(kit.trefoil,m.glow,0,1.34,.41*d,2.68,top-2.16,.08,cold?ice:fire,a,0,0,84)
      p(kit.tracery,m.bronze,0,1.34,.48*d,2.69,top-2.14,.14,copper,a,0,0,40)
      p(kit.garnet,m.glow,0,3.56,.64*d,.34,2.6,.19,cold?ice:fire,0,0,0,88)
      lanterns.push(V(x+sin(r)*1.18*d,h+3.25,z+cos(r)*1.18*d))
    }
  }
}

function portals({scene,layout,kit,m,put,cube,ring,disc,lanterns,stage}){
  const {actor,finish}=mechanisms({scene,moving,place})
  function seal({x,h,z},c){
    put(disc,m.seal,x,h+.031,z,1.86,1.86,1,gold,0,-q,0,56)
    put(ring,m.glow,x,h+.044,z,1.93,1.93,.72,c,0,-q,0,58)
  }
  for(const z of layout.zones.values())if(['宝箱','祭坛','休息'].includes(z.type))seal(z.center,z.type==='祭坛'?fire:ice)
  for(const e of [...layout.arches,...layout.walls.filter(w=>w.port)]){
    const {cell:t,other:u,x,h,z,angle:r,port,gate}=e
    if(port?.room===1)continue
    const p=front(put,x,h,z,r),H=Math.max(12,height(t),height(u))
    const width=e.stair?3.54:2.62
    p(cube,m.stone,0,(7+H)/2,0,7.63,H-7,.68,blue)
    p(cube,m.edge,0,7.21,0,7.72,.5,1.3,silver)
    for(const d of sides){
      if(!e.stair){
        p(cube,m.stone,d*3.22,3.5,0,1.23,7,.75,iron)
        p(kit.clusteredPier,m.edge,d*3.19,0,0,.66,7,.66,silver)
        for(const y of [.19,1.34,5.45,6.81])p(kit.abacus,m.bronze,d*3.19,y,0,.79,.23,.79,copper,0,0,0,45)
      }
      p(kit.archivolt,m.edge,0,0,d*.69,width,7.65,.76,silver,d<0?PI:0)
      p(kit.giltRib,m.bronze,0,0,d*.76,width,7.64,.37,gold,d<0?PI:0,0,0,53)
      p(kit.garnet,m.glow,0,7.35,d*.89,.35,1.59,.22,gate?fire:ice,0,0,0,76)
    }
    if(port){
      p(cube,m.plain,0,3.51,0,5.28,7,.58,iron)
      for(const d of sides){
        p(cube,m.bronze,d*1.29,3.41,-.34,2.46,6.8,.08,copper)
        p(kit.pennon,m.plain,d*1.28,.12,-.47,1.08,6.01,.5,0x183b49,PI)
      }
      p(ring,m.glow,0,3.43,-.57,1.7,1.7,1.6,ice)
      p(kit.ratchet,m.bronze,0,3.43,-.64,3.08,3.08,2.8,gold,PI)
      seal(t,ice)
    }
    if(!gate)continue
    const grate=actor(gate.name,x,h,z,r,gate,105,1.5,(mat,t)=>mat.makeTranslation(0,6.55*fade(t,0,1),0))
    for(let i=-6;i<=6;i++){
      grate(cube,m.bronze,i*.41,3.5,0,.12,7,.16,iron)
      grate(kit.grilleSpike,m.bronze,i*.41,0,0,1.35,1.36,1.37,gold)
    }
    for(const y of [.75,2.85,5.35])grate(cube,m.bronze,0,y,0,5.22,.16,.3,copper)
    for(const d of sides)grate(kit.garnet,m.glow,0,2.8,d*.22,.54,2.43,.24,fire)
    const a=gate.trigger.x+2.5,b=gate.trigger.z+(gate.id===2?-2.5:2.5),y=gate.trigger.h
    if(!layout.ports.some(port=>port.cell===gate.trigger))seal(gate.trigger,ice)
    layout.block(a,b,.97,.98,2.68).layer=y
    put(kit.abacus,m.edge,a,y,b,.93,.32,.93,iron)
    put(kit.clusteredPier,m.bronze,a,y+.3,b,.54,1.29,.54,copper)
    put(kit.garnet,m.glow,a,y+1.64,b,.4,1.07,.46,ice)
    lanterns.push(V(a,y+2,b))
    const wheel=actor(gate.name,a,y+1.39,b+.5,0,gate,60,1.24,(mat,t)=>mat.makeRotationZ(4.2*fade(t,0,1)))
    wheel(ring,m.bronze,0,0,0,.79,.79,2.35,gold)
    for(let i=0;i<3;i++)wheel(cube,m.bronze,0,0,0,.09,1.6,.13,gold,0,0,0,i*PI/3)
    wheel(cube,m.glow,0,.74,.15,.14,.14,.47,ice)
  }
  const update=finish()
  return (dt,pos)=>update(dt,pos,stage.value)
}

export function buildDistrict(parts){
  city(parts)
  masonry(parts)
  galleries(parts)
  const motions=[buildHall(parts),buildMachines(parts),buildWater(parts),portals(parts)]
  return (dt,pos)=>{for(const move of motions)move(dt,pos)}
}

// Windward galleries: dial settings, counterweights and the soot stacks above the wax kilns.
function galleries({layout,kit,box,put,m,cube,disc,drum,cap,ring,lanterns}){
  for(let id=26;id<=44;id++){
    const room=layout.zones.get(id),{x,z,h}=room.center
    const watch=id===27||id===38
    if(watch||id===34){
      const r=id===34?3.21:8.98
      put(disc,m.seal,x,h+.026,z,r,r,1,0xa48558,0,-q,0,115)
      for(const d of [r,r*.86])put(ring,m.bronze,x,h+.04,z,d,d,.7,gold,0,q,0,106)
      for(let k=0;k<24;k++){
        const a=k*PI/12
        box(x+r*.93*sin(a),h+.05,z+r*.93*cos(a),.083,.04,r*.121,k%3?m.bronze:m.glow,k%3?gold:ice,a,82)
      }
      if(id===34){
        for(const s of sides){
          box(380,25.71,z-3.8+s*7.35,98.8,1.16,.72,m.bronze,iron,0,165)
          for(const i of [-5,-3,3,5])put(kit.spandrel,m.edge,380+i*7.6,15.9,z-3.8+s*7.35,7.6,9.3,1,silver,0,0,0,136)
        }
        continue
      }
    }
    const hot=[35,36,40,41,42,43,44].includes(id)
    const [i,j,I,J]=room.footprint[0]
    if(id===37||id===39){
      for(const d of sides){
        const axis=z+d*3.8
        box(x,h+.021,axis,(I-i)*7.6,.035,1.44,m.bronze,iron,0,96)
        for(const s of sides)box(x,h+.044,axis+.7*s,(I-i)*7.6,.036,.077,m.bronze,gold,0,103)
        for(let k=i+1;k<I;k++){
          const u=x+(k-room.i)*7.6
          put(kit.star,m.glow,u,h+.058,axis,.41,.64,.051,id===39?ice:fire,q,-q,0,70)
        }
      }
    }
    for(let u=i+1;u<I;u+=3)for(let v=j+1;v<J;v+=3){
      const a=(u+.5-room.i)*7.6,b=(room.j-v-.5)*7.6
      if(watch&&Math.hypot(a,b)<13||Math.abs(a)<6&&Math.abs(b)<6)continue
      if(Math.abs(a)<6&&id!==43||Math.abs(b)<6&&id!==37&&id!==39)continue
      const p=front(put,x+a,h,z+b),H=roofs.has(id)?8+Math.abs(3*u+v)%9:12.8
      layout.block(x+a,z+b,1.91,1.91,H).layer=h
      p(kit.abacus,m.edge,0,0,0,1.84,.77,1.84,blue)
      p(kit.clusteredPier,m.edge,0,.7,0,1.14,H-.7,1.14,hot?iron:blue)
      for(const y of [1.1,3.88,H-1.3,H-.42])p(kit.abacus,m.bronze,0,y,0,1.42,.29,1.42,copper)
      if(hot){
        p(drum,m.bronze,0,H-.14,0,1.62,.49,1.62,gold)
        p(drum,m.glow,0,H+.19,0,1.21,.36,1.21,fire)
        if(roofs.has(id))p(cap,m.bronze,0,H+2.14,0,1.94,3.53,1.94,0x35645d)
      }else if(roofs.has(id)){
        p(kit.pinnacle,m.edge,0,H,0,1.51,8.79,1.51,silver,0,0,0,160)
        p(kit.pennon,m.plain,0,H-5.57,1.16,1.26,4.6,.7,0x752744)
      }else{
        p(kit.ratchet,m.bronze,0,7.41,1.31,5.16,5.16,6.72,gold)
        p(kit.garnet,m.glow,0,7.41,1.57,.65,1.45,.6,ice)
      }
      for(const d of sides){
        p(cube,m.bronze,0,2.3,1.41*d,.31,.31,1.08,gold)
        p(kit.lampBell,m.bronze,0,2.28,1.76*d,1.39,1.46,1.39,iron)
        p(kit.garnet,m.glow,0,2.91,1.76*d,.29,1.25,.29,hot?fire:ice)
        lanterns.push(V(x+a,h+3,z+b+d*1.92))
      }
    }
  }
}
