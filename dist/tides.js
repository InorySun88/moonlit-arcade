import * as T from './vendor/three.js'
import {V,PI,sin,cos,join,grid,fade} from './geometry.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {skyline} from './avenue-skyline.js'
import {buildWheel} from './tides-wheel.js'
import {buildRiver} from './tides-river.js'
import {buildFerry} from './tides-ferry.js'

const silver=0xc1d4e3,gold=0xd8aa63,ink=0x222f43,oxide=0x327c7c,wood=0x704541
const mint=new T.Color(.25,2.38,1.58),honey=new T.Color(3.2,1.28,.37)
const sides=[-1,1],half=3.8
const halls={wheel:48,river:24,ferry:42}
const stone={wheel:0x74869b,river:0x576d81,ferry:0x8286a1,silt:0x627586,drain:0x8994a9,
  canal:0x9eb9c7,sluice:0x718399,funeral:0x878098,vesper:0x888ba1}
const well=id=>id===86||id===98
const bay=(i,j)=>256*j+i
function pool(kind,i,j){
  if(kind==='canal')return i>=35&&i<=39&&j>=55&&j<=57
  if(kind==='wheel')return Math.abs(i)<=5&&j>=9&&j<=19
  if(kind==='river')return Math.abs(i+23)>=2&&Math.abs(i+23)<=5&&j>=28&&j<=46
  return kind==='ferry'&&Math.abs(i)>=2&&Math.abs(i)<=6&&j>=44&&j<=56
}

export function buildDistrict(parts){
  const {layout,scene,stage,kit,m,put,box,cube,plane,drum,cap,ring,lanterns,flight}=parts
  const {actor,finish}=mechanisms({scene,moving,place})
  if(layout.avenue)skyline({...parts,layout:layout.avenue,underground:true})
  const wheel=buildWheel(parts),river=buildRiver(parts),ferry=buildFerry(parts)
  const shard=new T.OctahedronGeometry()
  const grille=join(Array.from({length:15},(_,i)=>cube.clone().scale(.067,.91,.07).translate((i-7)*.504,.56,0)))
  const hood=join([new T.ConeGeometry(.38,.48,8).translate(0,.55,0),
    new T.CylinderGeometry(.33,.19,.24,8).translate(0,-.4,0),
    ...sides.map(s=>cube.clone().scale(.046,.79,.048).translate(.26*s,0,0))])
  function lamp(x,y,z,lit=mint){
    put(hood,m.bronze,x,y,z,1,1,1,gold,0,0,0,48)
    put(shard,m.glow,x,y,z,.29,.54,.29,lit,0,0,0,104)
    lanterns.push(V(x,y,z))
  }
  function face({x,h,z,angle:r}){
    return (g,mat,u,y,v,w,H,d,c,range=83,rz=0)=>
      put(g,mat,x+cos(r)*u+sin(r)*v,h+y,z-sin(r)*u+cos(r)*v,w,H,d,c,r,0,rz,range)
  }
  // Lower the crown of an entire chamber to clear the nearest overhead landing.
  const columns=new Map(),height=[]
  for(const t of layout.tiles.values()){
    const k=bay(t.i,t.j)
    if(!columns.has(k))columns.set(k,[])
    columns.get(k).push(t)
  }
  for(const col of columns.values())for(const t of col){
    if(t.step)continue
    let H=halls[t.zone.kind]||(well(t.id)?27:t.zone.kind==='canal'?20:t.zone.kind==='silt'?10.6:15.6)
    for(const q of col)if(q.h>t.h)H=Math.min(H,q.h-t.h-(q.step?4:1.75))
    height[t.id]=Math.min(height[t.id]??H,H)
  }
  const vault=grid(6,6,(u,v)=>[7.6*(u-.5),Math.sqrt(1-Math.min((2*u-1)**2,(2*v-1)**2)),7.6*(v-.5)])
  const rib=grid(10,2,(u,v)=>[7.6*(u-.5),Math.sqrt(1-(2*u-1)**2)-.07*Math.abs(v-.5),.42*(v-.5)])
  function pave(t){
    const {i,j,id,x,z,h,zone:{kind}}=t,H=height[id]
    const track=(kind==='wheel'||kind==='ferry')&&!i||kind==='river'&&i===-23
    const wet=kind==='silt'||kind==='drain'||kind==='canal'
    box(x,h-.46,z,7.6,.89,7.6,m.stone,ink,0,halls[kind]?241:127)
    put(plane,m.floor,x,h,z,7.6,7.6,1,wet?0x889faa:0xabb8c5,0,-PI/2,0,halls[kind]?237:127)
    if(track){
      put(plane,m.edge,x,h+.013,z,4.16,7.6,1,kind==='ferry'?0x563855:0x244956,0,-PI/2,0,131)
      for(const s of sides){
        box(x+s*1.96,h+.027,z,.092,.029,7.6,m.bronze,gold,0,106)
        if(j%2===0){
          box(x+3.8*s,h+.59,z+3.8,.58,1.18,.58,m.edge,ink)
          layout.block(x+3.8*s,z+3.8,.4,.4,1.99).layer=h
          for(const y of [.12,1.07])put(kit.abacus,m.bronze,x+3.8*s,h+y,z+3.8,.416,.13,.416,gold,0,0,0,55)
          lamp(x+3.8*s,h+1.68,z+3.8)
        }
      }
      if(j%3===1)put(kit.moon,m.bronze,x,h+.034,z,.76,.76,.13,gold,0,-PI/2,0,53)
    }else if(wet&&i%3===0){
      put(plane,m.tide,x+2.74,h+.016,z,1.19,7.6,1,0x238992,0,-PI/2,0,87)
      for(const s of sides)box(x+2.74+s*.62,h+.03,z,.063,.074,7.6,m.bronze,gold,0,54)
    }
    if(halls[kind]||well(id)||id===55&&pool('canal',i,j))return
    const spring=H-3.15
    put(vault,m.stone,x,h+spring,z,1,3.15,1,stone[kind],0,0,0,63)
    box(x,h+H+.17,z,7.61,.34,7.61,m.stone,ink,0,150)
    if(j%2===0)put(rib,m.edge,x,h+spring-.14,z-half,1,3.15,1,silver,0,0,0,64)
    if(i%2===0)put(rib,m.edge,x+half,h+spring-.14,z,1,3.15,1,silver,PI/2,0,0,64)
    if(i%2||j%2||!t.links.some(l=>!l.to.step&&l.to.id===id&&l.to.i>i)||
      !t.links.some(l=>!l.to.step&&l.to.id===id&&l.to.j>j))return
    const a=x+half,b=z-half
    layout.block(a,b,.92,.92,spring).layer=h
    put(kit.clusteredPier,m.edge,a,h,b,.74,spring,.74,silver,0,0,0,98)
    for(const y of [.05,spring-.74])put(kit.abacus,m.bronze,a,h+y,b,.92,.71,.92,gold,0,0,0,55)
    if((i+j)%4===0){
      box(a,h+1.99,b+.87,.18,.15,.94,m.bronze,gold)
      lamp(a,h+2.52,b+1.26,wet?mint:honey)
    }
  }
  for(const t of layout.tiles.values()){
    if(!t.step){
      pave(t)
      for(const {to:q} of t.links)if(q.step&&q.id===t.id){
        const H=height[t.id],r=Math.atan2(q.x-t.x,q.z-t.z)
        box((q.x+t.x)/2,t.h+(H+7)/2,(q.z+t.z)/2,7.62,H-7,.49,m.stone,stone[t.zone.kind],r,128)
      }
      continue
    }
    const {step:s,h,x,z}=t,slope=Math.atan2(s.h-s.base,s.length)
    put(cube,m.stone,x,h+7.3,z,7.68,.42,7.64/cos(slope),ink,s.angle,-slope,0,95)
    for(const k of sides){
      const a=x+k*s.dz*half,b=z-k*s.dx*half
      box(a,h+3.6,b,.42,12.3,7.61,m.stone,stone.sluice,s.angle,97)
      put(cube,m.edge,a,h+5.7,b,.71,.35,7.66/cos(slope),silver,s.angle,-slope,0,63)
      if((t.i+t.j)%2===0)lamp(a-k*s.dz*.55,h+2.45,b+k*s.dx*.55)
    }
  }
  for(const s of layout.steps)flight(s)
  function lever(gate){
    const {x,h,z}=gate.trigger,a=x+2.5,b=z-2.51
    layout.block(a,b,.88,.88,2.76).layer=h
    for(const r of [1.46,1.62])put(ring,m.glow,x,h+.039,z,r,r,.55,mint,0,-PI/2,0,67)
    put(kit.abacus,m.edge,a,h,b,.83,.37,.83,silver)
    put(kit.clusteredPier,m.edge,a,h+.36,b,.58,1.19,.58,oxide)
    put(kit.ratchet,m.bronze,a,h+1.46,b+.43,.81,.81,.41,gold)
    const arm=actor(gate.name,a,h+1.46,b+.62,0,gate,66,.68,(mat,t)=>mat.makeRotationZ(1.6*fade(t,0,1)-.8))
    arm(cube,m.bronze,0,.43,0,.16,1.2,.18,gold)
    arm(kit.garnet,m.glow,0,1,0,.28,.56,.28,mint)
    for(const s of sides)arm(kit.moonLeaf,m.bronze,.16*s,.91,0,.26,.53,.17,gold,0,0,0,-s*.72)
  }
  function entrance(e,H){
    const {x,h,z,angle:r,gate,port}=e,p=face(e)
    if(H>7.4)p(cube,m.stone,0,(H+7.4)/2,0,7.62,H-7.4,.59,stone.sluice,250)
    if(e.stair)return
    for(const s of sides){
      p(cube,m.stone,s*3.17,3.75,0,1.34,7.5,.61,ink)
      p(kit.clusteredPier,m.edge,s*3.16,0,0,.59,7.41,.64,silver)
      for(const y of [.14,4.42,6.93])p(kit.abacus,m.bronze,s*3.16,y,0,.68,.26,.72,gold,50)
      if(gate||port)for(const f of sides)p(kit.garnet,m.glow,s*3.1,2.83,.81*f,.21,1,.17,mint)
    }
    p(kit.spandrel,m.stone,0,3.6,.34,2.96,3.76,.68,stone.sluice,127)
    p(kit.archivolt,m.edge,0,3.6,0,2.68,3.8,.91,silver,124)
    p(kit.giltRib,m.bronze,0,3.6,0,2.7,3.8,1.04,gold,61)
    if(port){
      p(cube,m.plain,0,3.75,.1,5.1,7.52,.38,ink,112)
      for(let i=-5;i<=5;i++)p(cube,m.bronze,i*.46,3.7,-.17,.087,7.37,.16,oxide)
      for(const y of [.45,1.12,5.3])p(cube,m.bronze,0,y,-.24,5.14,.136,.22,gold)
      p(ring,m.glow,0,3.22,-.56,1.73,1.73,1,mint)
      p(port.room===50?kit.ratchet:port.room===51?kit.crownMark:kit.moon,m.bronze,0,3.22,-.6,1.37,1.37,.45,gold)
      return
    }
    if(!gate)return
    const grate=actor(gate.name,x,h,z,r,gate,105,1.38,(mat,t)=>mat.makeTranslation(0,6.1*fade(t,0,1),0))
    for(let j=-6;j<=6;j++){
      grate(cube,m.bronze,j*.4,3.53,0,.127,7.12,.19,oxide)
      grate(kit.grilleSpike,m.bronze,j*.4,0,0,1.25,1.36,1.34,gold)
    }
    for(const y of [.53,2.92,4.1])grate(cube,m.bronze,0,y,0,5.18,.17,.25,gold)
    for(const s of sides)grate(kit.garnet,m.glow,0,2.26,.19*s,.31,1.18,.22,honey)
    lever(gate)
  }
  for(const e of [...layout.walls,...layout.arches]){
    const {cell:t,other:q,nx,nz}=e,kind=t.zone.kind,p=face(e)
    if(!q&&t.step)continue
    if(!q&&pool(kind,t.i+nx,t.j-nz)){
      e.open='water'
      p(cube,m.edge,0,.09,0,7.6,.18,.39,ink,161)
      p(grille,m.bronze,0,0,0,1,1,1,oxide,68)
      p(cube,m.bronze,0,1.05,0,7.6,.13,.19,gold,143)
      continue
    }
    const H=Math.max(t.step?7.4:height[t.id],q&&!q.step?height[q.id]:0)+.36
    if(e.door||e.port){entrance(e,H);continue}
    p(cube,m.stone,0,H/2,0,7.625,H,.55,stone[kind],250)
    for(const s of q?sides:[-1]){
      const v=s>0?q:t,top=Math.min(15,height[v.id]),n=Math.abs(7*v.i+3*v.j+v.id)
      p(cube,m.trim,0,.62,s*.32,7.61,1.21,.27,ink,92)
      p(cube,m.bronze,0,1.26,s*.42,7.61,.087,.13,gold,67)
      if(halls[v.zone.kind])continue
      const depth=n%3===1?1.33:.72
      const r=depth/2
      layout.block(e.x+nx*s*r,e.z+nz*s*r,nx?r:3.46,nz?r:3.46,top).layer=e.h
      if(n%3===1){
        const chamber=v.zone.kind
        if(chamber==='drain'||chamber==='canal'||chamber==='sluice'){
          // Inlet, bronze inspection cover and return pipes.
          for(const k of sides){
            p(drum,m.bronze,k*1.34,top*.49,s*.59,.34,top*.95,.34,oxide)
            for(const y of [1.55,4.31,top-.95])p(drum,m.bronze,k*1.34,y,s*.59,.42,.25,.42,gold,55)
          }
          p(kit.ratchet,m.bronze,0,3.1,s*.9,1.6,1.6,.23,gold,52)
          p(kit.garnet,m.glow,0,3.1,s*1.1,.27,.83,.27,mint)
        }else if(chamber==='silt'){
          for(let k=-3;k<=3;k++){
            const H=1.58+(n+k*k*3)%5*.56
            p(shard,m.edge,k*.68,H/2,s*.58,.59,H,.51,0x8ebdc4,58,k*.095)
          }
        }else{
          p(kit.pennon,m.plain,0,top*.31,s*.57,2.7,top*.57,.41,0x653253)
          p(kit.crownMark,m.bronze,0,top*.61,s*.82,1.13,1.78,.27,gold)
          for(const k of sides)p(kit.urn,m.bronze,k*2.24,1.31,s*.53,.56,1.67,.55,oxide)
        }
        continue
      }
      p(kit.ogive,n%3?m.glass:m.plain,0,1.86,s*.31,2.18,top-3,.051,n%3?silver:ink,81)
      p(kit.archivolt,m.edge,0,1.86,s*.53,2.18,top-3,.32,silver,69)
      p(kit.tracery,m.bronze,0,1.86,s*.49,2.18,top-3,.2,oxide,43)
      p(kit.clusteredPier,m.edge,-3.42,0,s*.28,.37,top,.39,silver,63)
      if(n%4===0)lamp(e.x+nx*s*.86,e.h+2.64,e.z+nz*s*.86)
    }
  }
  overflow(parts,height[55])
  furnish(parts,lamp,shard,height)
  const operate=finish()
  return (dt,pos)=>{operate(dt,pos,stage.value);wheel(dt,pos);river(dt,pos);ferry(dt,pos)}
}

// Corner sites keep both crossing lanes and the event marker clear.
function furnish({layout,kit,m,put,box,ring,drum,cap},lamp,shard,height){
  for(const {id,center:t,kind,cells,type} of layout.zones.values()){
    const {x,z,h}=t
    if(halls[kind])continue
    const crypt=kind==='funeral'||kind==='vesper'
    // Hanging waterways use the same north axis as the grates in the floor.
    if([5,12,50,68,70,71,72,75,76,77,81,83,87,88,93,94,99].includes(id)){
      const y=h+height[id]-5.2
      for(const q of cells)if(!q.step&&q.i===t.i){
        box(x,y,q.z,3.84,.62,7.6,m.trim,oxide,0,94)
        for(const k of sides){
          box(x+k*1.77,y+.67,q.z,.4,1.14,7.6,m.bronze,gold,0,92)
          box(x+k*1.77,y+2.8,q.z,.18,4.93,.18,m.bronze,oxide,0,86)
        }
        put(kit.escutcheon,m.bronze,x,y-.34,q.z,1.29,1.84,.15,gold,0,PI/2,0,69)
        if(q.j%2===0){
          put(drum,m.bronze,x,y-1.35,q.z,.11,2.23,.11,gold)
          lamp(x,y-2.61,q.z)
        }
      }
    }
    const arms=[7,17,27,47,79,85,91,97,103].includes(id)
    const cargo=[7,8,10,42,43,44,45,47,57,61,62,63,64,65,73,112,114,115].includes(id)
    const altar=type==='祭坛'||[6,16,26,36,46,53,54,55,84,96].includes(id)
    const fire=type==='休息'||[3,13,23,33,39,43,74,80,92,98,104].includes(id)
    for(const s of sides){
      const row=t.j%2?1:-1
      const a=x+3.8*s,b=z-3.8*row
      if(!cells.some(c=>c.i===t.i+s&&c.j===t.j+row&&!c.step))continue
      layout.block(a,b,1.49,1.44,4).layer=h
      if([61,62,64].includes(id)){
        for(const k of sides)box(a+k*1.35,h+1.71,b,.14,3.42,.93,m.plain,wood)
        for(let l=0;l<4;l++){
          const y=h+.48+l*.84
          box(a,y,b,2.82,.103,.94,m.bronze,oxide)
          for(let j=-2;j<=2;j++){
            if(id===62)put(kit.carafe,m.glass,a+j*.45,y+.07,b,.25,.47,.25,0x347b88)
            else box(a+j*.45,y+.38,b,.36,.64,.61,m.plain,(j+l)%2?0x88403b:0x325565)
          }
        }
        lamp(a,h+3.86,b,honey)
      }else if(altar||fire){
        put(kit.plinth,m.edge,a,h,b,1.26,1.51,1.26,silver)
        put(kit.basin,m.bronze,a,h+1.23,b,1,1,1,gold)
        put(shard,m.glow,a,h+2.05,b,.51,1.04,.51,fire?honey:mint)
        for(let i=0;i<5;i++)put(cap,m.bronze,a+.77*sin(i*1.257),h+2,b+.77*cos(i*1.257),.14,1.63,.14,gold)
      }else if(arms||cargo){
        for(let i=0;i<2;i++){
          box(a,h+.61+i*1.21,b,2.54,1.15,1.93,m.plain,wood)
          for(const k of sides)box(a+k*.83,h+.61+i*1.21,b,.15,1.2,2.01,m.bronze,oxide)
        }
        if(arms)for(let k=-2;k<=2;k++)put(kit.brokenBlade,m.edge,a+k*.436,h+2.26,b,.4,2.47,.4,silver)
        else lamp(a,h+2.92,b)
      }else if(crypt){
        box(a,h+.56,b,1.83,1.03,2.74,m.edge,ink)
        box(a,h+1.16,b,1.98,.24,2.82,m.trim,silver)
        put(kit.crownMark,m.bronze,a,h+1.34,b,1.1,1.1,.14,gold,0,-PI/2)
        put(kit.urn,m.bronze,a,h+1.27,b-.89,.48,.74,.48,oxide)
      }else{
        put(drum,m.bronze,a,h+1.51,b,.96,3.02,.96,oxide)
        for(const y of [.29,2.45,3.13])put(drum,m.bronze,a,h+y,b,1.16,.18,1.16,gold)
        put(kit.ratchet,m.bronze,a,h+1.45,b-1.04,.9,.9,.18,gold)
        lamp(a,h+3.71,b)
      }
    }
    if(well(id)||altar||fire)for(const r of [1.64,1.82,well(id)?5.43:2.51])
      put(ring,m.bronze,x,h+.045,z,r,r,.42,gold,0,-PI/2,0,70)
    if(well(id))for(const s of sides)for(const k of sides){
      const a=x+s*(id===98?19:11.4),b=z+k*11.4
      layout.block(a,b,1.17,1.17,28).layer=h
      put(kit.clusteredPier,m.edge,a,h,b,1.12,28,1.12,silver,0,0,0,122)
      put(kit.pinnacle,m.edge,a,h+28,b,1.35,11,1.35,oxide,0,0,0,140)
      for(const y of [1,16,25,27.5])put(kit.abacus,m.bronze,a,h+y,b,1.32,.47,1.32,gold,0,0,0,95)
      put(kit.pennon,m.plain,a,h+7,b+1.23,2.8,9,1,0x216072)
      put(kit.moon,m.bronze,a,h+12,b+1.38,1.2,1.5,.2,gold)
      if(k>0)put(kit.archivolt,m.edge,a,h+17,z,10.73,13,.83,silver,Math.PI/2,0,0,112)
      if(k>0)put(kit.giltRib,m.bronze,a,h+17,z,10.72,13,.94,gold,Math.PI/2,0,0,112)
    }
  }
}

// The upper trough discharges through an opening above the trial chamber.
function overflow({layout,kit,m,put,box,cube,drum,ring,plane},ceiling){
  const {x,z:lip,h}=layout.zones.get(82).center
  const z=lip-15.2,low=layout.zones.get(55).h
  const gap=h-low-ceiling
  for(const s of sides){
    box(x+s*19.25,h-gap/2,z,.5,gap,22.8,m.stone,stone.canal,0,116)
    box(x,h-gap/2,z+s*11.65,38,gap,.5,m.stone,stone.sluice,0,116)
    for(const k of [-1,0,1]){
      const a=x+s*19,b=z+7.6*k
      put(kit.ogive,m.glass,a-s*.15,h-gap+1.5,b,2.54,gap-3,.21,silver,-s*PI/2)
      put(kit.tracery,m.bronze,a-s*.28,h-gap+1.5,b,2.54,gap-3,.28,gold,-s*PI/2)
    }
    for(const k of sides){
      const a=x+s*11.4,b=z+k*3.8
      layout.block(a,b,1.49,1.49,ceiling).layer=low
      put(kit.clusteredPier,m.edge,a,low,b,1.02,ceiling+1,1.02,oxide)
      put(kit.abacus,m.bronze,a,low+ceiling-1,b,1.41,1.4,1.41,gold)
    }
  }
  const fall=grid(5,17,(u,t)=>[(u-.5)*(1.7+1.04*t),-t*t*(h-low-2.85),5.24*t+.26*sin(6*u+7*t)])
  for(const k of [-2,-1,0,1,2]){
    const a=x+k*7.6,b=z-11.1
    put(kit.archivolt,m.edge,a,h-gap,b,3.48,gap-1,.73,silver)
    put(drum,m.bronze,a,h-2.8,b,1.43,1.02,1.43,oxide,0,PI/2)
    put(ring,m.bronze,a,h-2.8,b+.55,1.44,1.44,4,gold)
    put(fall,m.tide,a,h-2.8,b+.58,1,1,1,0x6ad9d4,0,0,0,108)
    put(plane,m.tide,a,low+.025,z-4.96,7.6,4,1,0x20798b,0,-PI/2,0,74)
    for(const r of [1.25,1.61])put(ring,m.glow,a,low+.046,z-5.28,r,.62*r,.29,0x60cfc5,0,-PI/2,0,46)
  }
  for(const r of [6,6.63,8.14]){
    put(ring,m.bronze,x,h-5,z,r,r,4,gold,0,PI/2,0,96)
    for(const s of sides)put(kit.garnet,m.glow,x+s*r,h-5,z,.5,2.73,.5,mint)
  }
  for(const s of sides)for(const k of sides)
    box(x+s*4.24,h+4.4,z+k*4.24,.15,18.8,.15,m.bronze,gold,0,80)
}
