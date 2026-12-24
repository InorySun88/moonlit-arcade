import {elevations} from './tides-elevations.js'
import {workshops} from './tides-workshops.js'
import * as T from './vendor/three.js'
import {V,PI,sin,cos,join,grid,fade} from './geometry.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {skyline} from './avenue-skyline.js'
import {buildWheel} from './tides-wheel.js'
import {buildRiver} from './tides-river.js'
import {buildFerry} from './tides-ferry.js'

const silver=0xc1d4e3,gold=0xd8aa63,ink=0x222f43,oxide=0x327c7c
const mint=new T.Color(.25,2.38,1.58),honey=new T.Color(3.2,1.28,.37)
const sides=[-1,1],half=3.8
const halls={wheel:48,river:24,ferry:42}
const stone={wheel:0x74869b,river:0x576d81,ferry:0x8286a1,silt:0x627586,drain:0x8994a9,
  canal:0x9eb9c7,sluice:0x718399,funeral:0x878098,vesper:0x888ba1}
const paving={wheel:0x9aa9ad,river:0x7e9f99,ferry:0xada4b0,silt:0xb9a793,drain:0x789995,
  canal:0x90afb4,sluice:0x98a4b8,funeral:0xaa94a6,vesper:0xab9ab5}
const well=id=>id===86||id===98
const aqueducts=new Set([5,12,50,68,70,71,72,75,76,77,81,83,87,88,93,94,99])
const bay=(i,j)=>256*j+i
function pool(kind,i,j){
  if(kind==='canal')return i>=35&&i<=39&&j>=55&&j<=57
  if(kind==='wheel')return Math.abs(i)<=5&&j>=9&&j<=19
  if(kind==='river')return Math.abs(i+23)>=2&&Math.abs(i+23)<=5&&j>=28&&j<=46
  return kind==='ferry'&&Math.abs(i)>=2&&Math.abs(i)<=6&&j>=44&&j<=56
}

// Lower each chamber crown to clear every overhead landing in its column.
export function crownHeights(layout){
  let low=Infinity,high=-Infinity,integral=true
  for(const t of layout.tiles.values()){
    const k=bay(t.i,t.j)
    if(!Number.isSafeInteger(k))integral=false
    low=Math.min(low,k);high=Math.max(high,k)
  }
  const span=high-low+1,n=layout.tiles.size
  // Dense for this survey, bounded by occupancy even on sparse edited maps.
  const heads=integral&&span>0&&span<=4*n?new Int32Array(span):null
  const last=heads?null:new Map(),prior=new Int32Array(n+1),ordered=[null],height=[]
  for(const t of layout.tiles.values()){
    if(!t.step){
      const H=halls[t.zone.kind]||(well(t.id)?27:t.zone.kind==='canal'?20:t.zone.kind==='silt'?10.6:15.6)
      height[t.id]=Math.min(height[t.id]??H,H)
    }
    // Compare each vertical pair just once. Indices name visits, not tile objects:
    // edited maps may repeat references, use sparse keys, or move cells between columns.
    const k=bay(t.i,t.j),top=heads?heads[k-low]:last.get(k)||0
    for(let i=top;i;i=prior[i]){
      const q=ordered[i]
      if(t.h<q.h&&!t.step)height[t.id]=Math.min(height[t.id],q.h-t.h-(q.step?4:1.75))
      else if(q.h<t.h&&!q.step)height[q.id]=Math.min(height[q.id],t.h-q.h-(t.step?4:1.75))
    }
    const i=ordered.push(t)-1
    prior[i]=top
    if(heads)heads[k-low]=i
    else last.set(k,i)
  }
  return height
}

export function buildDistrict(parts){
  const {layout,scene,stage,kit,m,put,box,cube,plane,drum,ring,lanterns,flight}=parts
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
  const height=crownHeights(layout)
  const vault=grid(6,6,(u,v)=>[7.6*(u-.5),Math.sqrt(1-Math.min((2*u-1)**2,(2*v-1)**2)),7.6*(v-.5)])
  const rib=grid(10,2,(u,v)=>[7.6*(u-.5),Math.sqrt(1-(2*u-1)**2)-.07*Math.abs(v-.5),.42*(v-.5)])
  const piers=new Set()
  function pave(t){
    const {i,j,id,x,z,h,zone:{kind}}=t,H=height[id]
    const track=(kind==='wheel'||kind==='ferry')&&!i||kind==='river'&&i===-23
    box(x,h-.46,z,7.6,.89,7.6,m.stone,ink,0,halls[kind]?241:127)
    put(plane,m.floor,x,h,z,7.6,7.6,1,paving[kind],0,-PI/2,0,halls[kind]?237:127)
    if(track){
      put(plane,kind==='ferry'?m.carpet:m.floor,x,h+.009,z,4.16,7.6,1,kind==='ferry'?new T.Color(3.22,2.13,6.17):0x547886,0,-PI/2,0,131)
      for(const s of sides){
        box(x+s*1.96,h+.027,z,.092,.029,7.6,m.bronze,gold,0,106)
        box(x+s*1.78,h+.022,z,.041,.019,7.6,m.bronze,oxide,0,63)
        if(j%2===0){
          box(x+3.8*s,h+.59,z+3.8,.58,1.18,.58,m.edge,ink)
          layout.block(x+3.8*s,z+3.8,.4,.4,1.99).layer=h
          for(const y of [.12,1.07])put(kit.abacus,m.bronze,x+3.8*s,h+y,z+3.8,.416,.13,.416,gold,0,0,0,55)
          lamp(x+3.8*s,h+1.68,z+3.8)
        }
      }
      if(t===t.zone.center){
        put(parts.disc,m.seal,x,h+.016,z,1.746,1.746,1,silver,0,-PI/2,0,69)
        put(ring,m.bronze,x,h+.021,z,1.76,1.76,.11,gold,0,-PI/2,0,59)
      }else if(j%3===1)put(kit.moon,m.bronze,x,h+.034,z,.76,.76,.13,gold,0,-PI/2,0,53)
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
    piers.add(t)
    layout.block(a,b,.92,.92,spring).layer=h
    put(kit.clusteredPier,m.edge,a,h,b,.74,spring,.74,silver,0,0,0,98)
    for(const y of [.05,spring-.74])put(kit.abacus,m.bronze,a,h+y,b,.92,.71,.92,gold,0,0,0,55)
    const {center}=t.zone
    const heading=Math.atan2(center.x-a,center.z-b)
    const r=Math.round(heading*2/PI)*PI/2,forward=face({x:a,h,z:b,angle:r})
    const dark=kind==='funeral'||kind==='vesper',water=kind==='drain'||kind==='canal'
    const offset=Math.abs(i/2-j+id)
    put(drum,m.bronze,a,h+.045,b,1.21,.079,1.21,oxide,0,0,0,51)
    put(ring,m.bronze,a,h+.088,b,1.19,1.19,.117,gold,0,PI/2,0,54)
    for(const y of [.86,3.52,spring-.94])
      put(kit.abacus,m.bronze,a,h+y,b,.774,.094,.774,offset%3?gold:oxide,0,0,0,55)
    if(offset%3===1||dark&&offset%5===0){
      const H=Math.min(spring-1.28,dark?9.11:8.17)
      const shade=dark?0x7d245e:water?0x146580:kind==='silt'?0x8d5736:0x931f37
      forward(cube,m.bronze,0,H,.78,2.41,.146,.2,gold,62)
      forward(kit.pennon,m.plain,0,3.83,.86,1.08,H-3.83,.27,shade,75)
      const badge=offset%5===0?kit.crownMark:offset%2?kit.moon:kit.ratchet
      const size=badge===kit.ratchet?1.67:.63
      forward(badge,m.bronze,0,(H+4.37)*.5,.91,size,size,.19,gold,59)
      for(const s of sides){
        forward(kit.garnet,m.bronze,1.2*s,H-.21,.78,.14,.42,.15,gold,53)
        forward(kit.star,m.bronze,.73*s,(H+3.2)*.5,.94,.122,.199,.12,silver,39)
      }
    }
    if(offset%4!==1){
      forward(cube,m.bronze,0,2.09,.81,.146,.12,.89,oxide,52)
      forward(kit.basin,m.bronze,0,1.874,1.09,.43,.31,.38,gold,57)
      for(const k of sides)forward(kit.moonLeaf,m.bronze,.08*k,1.93,1.21,.36,.68,.28,gold,48,k*.41)
      forward(kit.escutcheon,m.bronze,0,1.57,.77,.43,1.51,.092,gold,43)
      lamp(a+sin(r)*1.15,h+2.64,b+cos(r)*1.15,water&&offset%4===0?mint:honey)
    }
  }
  // Heraldry is shared by the rising grille, the release handle and the landings.
  const signs={
    wheel:[kit.ratchet,2.27,2.27,0],star:[kit.star,.93,.93,0],
    moon:[kit.moon,.89,.89,0],wave:[kit.vineCrest,.928,.96,.47],
    crown:[kit.crownMark,.89,1.07,.49],guard:[kit.escutcheon,.76,1.5,.69],
    sun:[kit.sun,.838,.838,0],quill:[kit.pinion,.97,1.02,.51,.53]
  }
  const landings={
    11:['wheel',0x0d686a],12:['sun',0x9e401f],24:['moon',0x9f2339],25:['guard',0x19615a],
    37:['star',0xca6827],22:['crown',0x956024],38:['wave',0x247a66],110:['guard',0x802750],
    81:['quill',0x0e5276],87:['wheel',0x2a65b3],93:['wave',0x4057a1],99:['moon',0x13567a],
    111:['quill',0x862234],114:['crown',0x701336],115:['star',0x60398c],116:['guard',0x482766],
    10:['guard',0xae3b17],97:['sun',0x171674],47:['moon',0x66306c]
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
    const {step:s,h,x,z,id}=t,slope=Math.atan2(s.h-s.base,s.length)
    const wet=t.zone.kind==='canal'||t.zone.kind==='drain'
    const [seal,hue]=landings[id]
    const [glyph,w,g,offset,cx=0]=signs[seal]
    const grade=(s.h-s.base)/s.length
    const length=7.6/cos(slope)
    put(cube,m.stone,x,h+7.3,z,7.68,.42,length+.06,stone.sluice,s.angle,-slope,0,95)
    put(cube,m.trim,x,h+7.05,z,1.83,.15,length+.025,0xdeac7b,s.angle,-slope,0,72)
    // Each rib and lamp pair sits on the high end of its run of 28 treads.
    const u=x+s.dx*half,v=z+s.dz*half,y=h+grade*half
    const rib=face({x:u,h:y,z:v,angle:s.angle})
    rib(kit.archivolt,m.edge,0,4.05,.23,3.36,2.83,.46,silver,72)
    for(const d of sides)rib(kit.giltRib,m.bronze,0,4.05,.255*d,3.32,2.83,.047,gold,67)
    for(const k of sides){
      const a=x+k*s.dz*half,b=z-k*s.dx*half
      box(a,h+3.6,b,.42,12.3,7.61,m.stone,stone.sluice,s.angle,97)
      // The rail follows the grade. The cluster projects further at each landing.
      layout.block(a,b,s.dx?half:.46,s.dz?half:.46,1.48).layer=h
      layout.block(u+k*s.dz*3.42,v-k*s.dx*3.42,s.dx?.39:.32,s.dz?.39:.32,4.27).layer=y
      for(const [inset,H,w,T,c] of [[.31,1.06,.28,.17,gold],[.23,1.36,.23,.071,hue],[.24,5.7,.37,.19,gold]]){
        put(cube,m.bronze,a-k*s.dz*inset,h+H,b+k*s.dx*inset,w,T,length+.018,c,s.angle,-slope,0,65)
      }
      rib(kit.clusteredPier,m.edge,3.42*k,-.15,0,.24,4.36,.34,silver,66)
      for(const H of [.07,1,3.97])rib(kit.abacus,m.bronze,3.42*k,H,0,.293,.19,.385,gold,55)
      rib(cube,m.bronze,k*3.13,2.13,0,.67,.19,.27,gold,57)
      lamp(u+k*s.dz*2.93,y+2.67,v-k*s.dx*2.93,wet?mint:honey)
      const A=a-s.dz*k*.36,B=b+s.dx*k*.36
      const flag=face({x:A,h,z:B,angle:Math.atan2(-k*s.dz,k*s.dx)})
      flag(cube,m.bronze,0,5.4,0,2.17,.123,.154,gold,55)
      flag(kit.pennon,m.plain,0,1.84,0,.94,3.61,.22,hue,55)
      flag(glyph,m.bronze,-.61*cx,4.07-.61*offset,.073,.61*w,.61*g,.096,gold,47)
      flag(ring,m.bronze,0,4.07,.065,.681,.681,1.44,gold,39)
      for(const j of [0,7,14,21]){
        const d=(j+.5)*7.6/28-half
        const X=x+s.dx*d+k*s.dz*2.71,Z=z+s.dz*d-k*s.dx*2.71
        box(X,h-grade*half+(j+1)*.16+.007,Z,.71,.019,.096,m.bronze,gold,s.angle,48)
        put(shard,m.glow,X,h-grade*half+(j+1)*.16+.024,Z,.123,.024,.059,wet?mint:honey,s.angle,0,0,41)
      }
    }
  }
  // Span pairs of interior piers, following links instead of coordinates
  // so an arch cannot cross a party wall or a stair to another level.
  for(const t of piers){
    const {id,i,j,h,zone:{center,kind}}=t,spring=height[id]-3.15
    if(spring<8.9)continue
    for(const east of [true,false]){
      const next=q=>q.links.find(({to})=>to.id===id&&!to.step&&(east?to.i>q.i:to.j>q.j))?.to
      const mid=next(t)
      if(!mid||!piers.has(next(mid)))continue
      const a=mid.x+half,b=mid.z-half
      if(east&&aqueducts.has(id)&&Math.abs(a-center.x)<9.6)continue
      const r=east?0:PI/2,p=face({x:a,h,z:b,angle:r})
      const n=Math.abs(i*3-j+id+(east?1:0)),base=6.61+.35*(n%3)
      const dy=spring-base+.46
      p(kit.archivolt,m.edge,0,base,.42,7.26,dy,.84,silver,89)
      p(kit.giltRib,m.bronze,0,base,.477,7.24,dy,.954,gold,70)
      for(const s of sides)p(kit.abacus,m.bronze,7.6*s,base-.27,0,.88,.31,.86,gold,66)
      if(n%3===1)continue
      const y=Math.max(7.05,spring-(kind==='canal'?6.37:3.74))
      p(cube,m.bronze,0,(y+spring)/2,0,.107,spring-y,.114,gold,63)
      p(ring,m.bronze,0,y,0,.91,.92,1.36,gold,63)
      lamp(a,h+y,b,kind==='drain'&&n%2?mint:honey)
      p(kit.garnet,m.glow,0,y-1.26,0,.126,.45,.14,honey,58)
    }
  }
  for(const s of layout.steps)flight(s)
  const locks={60:'wheel',2:'guard',64:'star',17:'wave',33:'crown',74:'sun',70:'moon'}
  function lever(gate){
    const {x,h,z}=gate.trigger,a=x+2.5,b=z-2.51
    layout.block(a,b,.88,.88,2.76).layer=h
    for(const r of [1.46,1.62])put(ring,m.glow,x,h+.039,z,r,r,.55,mint,0,-PI/2,0,67)
    put(kit.abacus,m.edge,a,h,b,.83,.37,.83,silver)
    put(kit.clusteredPier,m.edge,a,h+.36,b,.58,1.19,.58,oxide)
    put(kit.ratchet,m.bronze,a,h+1.46,b+.43,.81,.81,.41,gold)
    const [sign,w,d,o]=signs[locks[gate.id]]
    put(drum,m.bronze,a,h+.839,b,.614,.96,.614,ink)
    for(const k of sides){
      put(ring,m.bronze,a,h+.818,b+k*.629,.369,.369,1.43,gold)
      put(sign,m.bronze,a,h+.818-.307*o,b+k*.657,.307*w,.307*d,.068,gold,k===1?0:PI)
    }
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
      for(const f of sides){
        const a=s*3.14,b=.98*f
        p(cube,m.bronze,a,2.39,.73*f,.23,.143,.74,gold)
        lamp(x+cos(r)*a+sin(r)*b,h+2.92,z-sin(r)*a+cos(r)*b,gate||port?mint:honey)
        p(kit.pennon,m.plain,a,4.61,.71*f,.46,1.92,.21,gate?0x982538:0x216461)
        p(kit.moon,m.bronze,a,5.77,.77*f,.327,.37,.2,gold,52)
      }
    }
    p(kit.spandrel,m.stone,0,3.6,.34,2.96,3.76,.68,stone.sluice,127)
    p(kit.archivolt,m.edge,0,3.6,0,2.68,3.8,.91,silver,124)
    p(kit.giltRib,m.bronze,0,3.6,0,2.7,3.8,1.04,gold,61)
    if(port){
      const emblem=port.room===50?kit.ratchet:port.room===51?kit.crownMark:kit.moon
      const mark=port.cell
      for(const w of [1.4,1.56])put(ring,m.bronze,mark.x,h+.027,mark.z,w,w,.08,gold,r,-PI/2,0,58)
      put(parts.disc,m.seal,mark.x,h+.024,mark.z,1.386,1.386,.3,silver,r,-PI/2,0,58)
      put(emblem,m.bronze,mark.x,h+.037,mark.z,.84,.84,.052,gold,r,-PI/2,0,49)
      p(cube,m.plain,0,3.75,.1,5.1,7.52,.38,ink,112)
      for(let i=-5;i<=5;i++)p(cube,m.bronze,i*.46,3.7,-.17,.087,7.37,.16,oxide)
      for(const y of [.45,1.12,5.3])p(cube,m.bronze,0,y,-.24,5.14,.136,.22,gold)
      p(ring,m.glow,0,3.22,-.56,1.73,1.73,1,mint)
      p(emblem,m.bronze,0,3.22,-.6,1.37,1.37,.45,gold)
      return
    }
    if(!gate)return
    const grate=actor(gate.name,x,h,z,r,gate,105,1.38,(mat,t)=>mat.makeTranslation(0,6.1*fade(t,0,1),0))
    for(let j=-6;j<=6;j++){
      grate(cube,m.bronze,j*.4,3.53,0,.127,7.12,.19,oxide)
      grate(kit.grilleSpike,m.bronze,j*.4,0,0,1.25,1.36,1.34,gold)
    }
    for(const y of [.53,2.92,4.1])grate(cube,m.bronze,0,y,0,5.18,.17,.25,gold)
    const [sign,w,d,o]=signs[locks[gate.id]]
    for(const s of sides){
      const r=s===1?0:PI
      grate(parts.disc,m.plain,0,2.69,.225*s,.89,.89,.12,ink,80,r)
      grate(ring,m.bronze,0,2.69,.261*s,.94,.94,1.76,gold,80,r)
      grate(sign,m.bronze,0,2.69-.727*o,.288*s,.727*w,.727*d,.114,gold,80,r)
      for(const k of sides)grate(kit.garnet,m.glow,1.56*k,2.43,.188*s,.144,.67,.154,honey)
    }
    lever(gate)
  }
  const fitted=elevations(parts,pool,height)
  for(const e of [...layout.walls,...layout.arches]){
    const {cell:t,other:q,nx,nz}=e,kind=t.zone.kind,p=face(e)
    if(!q&&t.step)continue
    if(!q&&pool(kind,t.i+nx,t.j-nz)){
      e.open='water'
      p(cube,m.edge,0,.09,0,7.6,.18,.39,ink,161)
      p(grille,m.bronze,0,0,0,1,1,1,oxide,68)
      p(cube,m.bronze,0,1.05,0,7.6,.13,.19,gold,143)
      const line=kind==='river'?silver:kind==='ferry'?0xba87d2:gold
      for(const d of sides){
        p(kit.abacus,m.bronze,d*2.98,1.01,0,.21,.17,.195,gold,67)
        p(drum,m.bronze,d*2.98,.59,0,.112,1.17,.112,line,71)
        p(kit.garnet,m.glow,d*2.98,1.28,0,.095,.261,.104,kind==='ferry'?honey:mint,66)
        p(ring,m.bronze,d*1.52,.56,-.091,.33,.33,1.12,line,48)
      }
      p(kind==='river'?kit.moonLeaf:kind==='ferry'?kit.crownMark:kit.ratchet,m.bronze,0,.58,-.098,.51,.51,.14,gold,58)
      continue
    }
    const H=Math.max(t.step?7.4:height[t.id],q&&!q.step?height[q.id]:0)+.36
    if(e.door||e.port){entrance(e,H);continue}
    p(cube,m.stone,0,H/2,0,7.625,H,.55,stone[kind],250)
    for(const s of q?sides:[-1]){
      const v=s>0?q:t,top=Math.min(15,height[v.id]),n=Math.abs(7*v.i+3*v.j+v.id)
      if(fitted.get(e)?.has(v))continue
      p(cube,m.trim,0,.62,s*.32,7.61,1.21,.27,0x627182,92)
      p(cube,m.bronze,0,1.26,s*.42,7.61,.087,.13,gold,67)
      if(halls[v.zone.kind]){
        // Below the existing high rose windows the open halls have no
        // dividing walls. Continue the arcade only along solid masonry.
        const ferry=v.zone.kind==='ferry',river=v.zone.kind==='river'
        const finish=ferry?0x552650:river?0x104956:0x332537
        const bay=face({x:e.x,h:e.h,z:e.z,angle:e.angle+(s>0?0:PI)})
        bay(kit.ogive,m.plain,0,1.54,.36,2.93,7.49,.078,finish,95)
        bay(kit.archivolt,m.edge,0,1.54,.64,2.94,7.51,.31,silver,89)
        bay(kit.giltRib,m.bronze,0,1.54,.663,2.94,7.51,.032,gold,84)
        for(const side of sides){
          bay(kit.clusteredPier,m.edge,side*3.22,0,.42,.291,8.93,.293,silver,89)
          bay(kit.abacus,m.bronze,side*3.22,8.84,.42,.355,.39,.33,gold,76)
          bay(kit.abacus,m.bronze,side*3.22,1.24,.42,.345,.21,.33,gold,64)
        }
        if(n%3===1){
          bay(kit.tracery,m.bronze,0,1.64,.47,2.91,7.39,.097,oxide,69)
          bay(kit.pennon,m.plain,0,2.94,.575,1.24,4.57,.29,ferry?0x752d62:river?0x1a676d:0x9b293a,71)
          bay(kit.moon,m.bronze,0,5.69,.616,.79,.83,.28,gold,71)
          bay(kit.basin,m.bronze,0,1.51,.66,.41,.41,.44,gold,47)
          lamp(e.x+nx*s*.77,e.h+2.36,e.z+nz*s*.77,ferry?honey:mint)
        }else{
          for(const k of sides){
            bay(kit.ogive,m.glass,k*1.154,1.81,.45,1.043,k===1?4.61:4.29,.074,oxide,78)
            bay(kit.tracery,m.bronze,k*1.154,1.81,.519,1.04,k===1?4.61:4.29,.059,gold,49)
          }
          bay(ring,m.bronze,0,6.79,.57,.99,.99,1.51,gold,73)
          bay(kit.star,m.bronze,0,6.79,.52,.72,.74,.32,oxide,62)
        }
        layout.block(e.x+nx*s*.375,e.z+nz*s*.375,nx?.375:3.57,nz?.375:3.57,9.46).layer=e.h
        continue
      }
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
          p(cube,m.bronze,0,3.18,s*.64,2.78,.171,.38,oxide,61)
          p(cube,m.bronze,0,5.71,s*.61,2.97,.232,.427,gold,59)
          p(plane,m.tide,0,3.51,s*.472,2.36,4.18,1,oxide,61)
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
      if(n%3===0){
        p(kit.giltRib,m.bronze,0,1.86,s*.638,2.16,top-3,.047,gold,66)
        for(const k of sides)p(kit.urn,m.bronze,1.61*k,1.37,s*.59,.853,1.1,.836,oxide,52)
        p(cube,m.bronze,0,1.36,s*.56,4.49,.154,.55,gold,61)
      }
      p(kit.clusteredPier,m.edge,-3.42,0,s*.28,.37,top,.39,silver,63)
      if(n%4===0){
        p(cube,m.bronze,0,2.11,s*.62,.171,.15,.71,oxide,48)
        p(kit.basin,m.bronze,0,1.78,s*.83,.38,.37,.38,gold,44)
        lamp(e.x+nx*s*.86,e.h+2.64,e.z+nz*s*.86,honey)
      }
    }
  }
  overflow(parts,height[55])
  furnish(parts,lamp,height)
  workshops(parts,height)
  // Frame the trial opponents clear of the hero and the portrait challenge prompt.
  const seal=layout.zones.get(53),falls=layout.zones.get(55)
  seal.focus={x:seal.x-3.06,z:seal.z+1.18}
  falls.focus={x:falls.x-1.26,z:falls.z-2.12}
  if(!layout.survey.walk)installWalk(layout)
  const operate=finish()
  return (dt,pos)=>{operate(dt,pos,stage.value);wheel(dt,pos);river(dt,pos);ferry(dt,pos)}
}

// The map outlives its scene. A closure in buildDistrict would retain the
// retired meshes, geometry and materials even after they were disposed.
function installWalk(layout){
  // Saved positions are checked before the castle builds its collision index.
  // Apply the same-cell fallback once more after mounting the new furniture.
  const walk=layout.survey.walk=layout.walk
  layout.walk=(pos,dx,dz,r=.29,blocked)=>{
    if(!layout.clear(pos.x,pos.z,r,0,pos.y)){
      const t=layout.at(pos.x,pos.z,pos.y)
      if(t?.step){
        const {dx:a,dz:b}=t.step
        const x=t.x+(pos.x-t.x)*Math.abs(a),z=t.z+(pos.z-t.z)*Math.abs(b)
        if(layout.clear(x,z,r,0,pos.y)&&!blocked?.(x,z,pos)){pos.x=x;pos.z=z}
      }else if(t)for(const [u,v] of [[0,0],[0,2.78],[0,-2.78],[2.78,0],[-2.78,0]]){
        const a=t.x+u,b=t.z+v
        if(!layout.clear(a,b,r,0,t.h)||blocked?.(a,b,pos))continue
        pos.x=a;pos.y=t.h;pos.z=b
        break
      }
    }
    return walk(pos,dx,dz,r,blocked)
  }
}

// Keep the ducts above the floor exhibits and both tower shafts open.
function furnish({layout,kit,m,put,box,ring,drum},lamp,height){
  for(const {id,center:t,kind,cells} of layout.zones.values()){
    const {x,z,h}=t
    if(halls[kind])continue
    // Hanging waterways use the same north axis as the grates in the floor.
    if(aqueducts.has(id)){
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
    if(well(id))put(ring,m.bronze,x,h+.01,z,5.43,5.43,.19,gold,0,-PI/2,0,70)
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
