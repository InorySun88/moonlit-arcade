import * as T from './vendor/three.js'
import {V,PI,fade,join,grid} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {skyline} from './avenue-skyline.js'
import {buildStage} from './ballroom-stage.js'
import {buildHall} from './ballroom-hall.js'
import {furnish} from './ballroom-furnish.js'

const silver=0xcfdbf7,stone=0x8688a4,lead=0x393553,ebony=0x272534,brass=0xdaa369,velvet=0x8a1542
const rose=new T.Color(3.6,.27,.96),ice=new T.Color(.41,1.6,2.5)
const sides=[-1,1],q=PI/2
const sky=z=>z.kind==='sky'||[67,73,102].includes(z.id)
const palette={
  foyer:[17,0xb3b7cc,0x692049],silk:[14,0xb69ca8,0x9d1938],back:[13,0xa09ebc,0x69416b],
  rig:[11,0x878caa,0x28526a],loge:[15,0xcac1cd,0x9a2246],music:[18,0xadb7cb,0x342660],
  opera:[21,0xafa8bc,0x91143e],crown:[20,0xbabfd6,0x782150],sky:[0,0xb5c7ea,0x48446a],
  mirror:[26,0xbac8e4,0x881742]
}

function galleries({layout,kit,m,cube,plane,box,put,lanterns}){
  const heights=new Map(),columns=new Map()
  for(const t of layout.tiles.values()){
    const key=t.i+256*t.j
    if(!columns.has(key))columns.set(key,[])
    columns.get(key).push(t)
  }
  for(const z of layout.zones.values()){
    let h=sky(z)?0:palette[z.kind][0]
    for(const t of z.cells)if(!t.step)for(const above of columns.get(t.i+256*t.j))
      if(above.h>t.h)h=Math.min(h,above.h-t.h-(above.step?3.7:1.08))
    heights.set(z,h)
  }
  const railing=join(Array.from({length:13},(_,i)=>new T.BoxGeometry(.065,.89,.09).translate((i-6)*.58,.55,0)))
  const crown=grid(8,1,(u,v)=>[(u-.5)*7.6,2.13*Math.sin(u*PI)-v*.21,0])
  for(const z of layout.zones.values()){
    if(z.kind==='mirror')continue
    const H=heights.get(z),[,floor,accent]=palette[z.kind]
    for(const [i,j,I,J] of z.footprint){
      const x=z.x+((i+I)/2-z.i)*7.6,b=z.z-((j+J)/2-z.j)*7.6,w=(I-i+1)*7.6,d=(J-j+1)*7.6
      box(x,z.h-.58,b,w,1.11,d,m.stone,lead,0,260)
      if(H)box(x,z.h+H+.24,b,w,.53,d,m.stone,lead,0,216)
    }
    for(const t of z.cells){
      if(t.step)continue
      const {x,h,i,j,z:b}=t
      put(plane,m.floor,x,h,b,7.606,7.606,1,floor,0,-q,0,194)
      if(!H){
        if((i+j)%3===0)put(kit.star,m.bronze,x,h+.012,b,.92,1.21,.06,brass,0,-q,0,78)
        continue
      }
      for(const r of [0,q]){
        put(cube,m.edge,x+Math.sin(r)*3.8,h+H-.24,b+Math.cos(r)*3.8,7.61,.52,.32,stone,r,0,0,103)
        if(z.kind==='rig')continue
        put(crown,m.bronze,x,h+H-2.56,b,1,1,1,brass,r,0,0,71)
      }
      if((i+2*j)%5===0){
        put(kit.abacus,m.bronze,x,h+H-.94,b,.56,.88,.56,brass,0,0,0,56)
        put(kit.garnet,m.glow,x,h+H-1,b,.31,1.19,.31,z.kind==='rig'?ice:rose,0,0,0,79)
      }
    }
    if(!H)continue
    // Two long runners leave the spindle and every stair landing free.
    for(const t of z.cells)if(!t.step&&(t.i===z.i||t.j===z.j)){
      const r=t.i===z.i?0:q
      put(plane,m.carpet,t.x,t.h+.011,t.z,3.6,7.602,1,accent,r,-q,0,103)
      for(const s of sides)put(plane,m.bronze,t.x+1.68*s*Math.cos(r),t.h+.015,t.z-1.68*s*Math.sin(r),.042,7.6,1,brass,r,-q,0,66)
    }
  }
  for(const e of [...layout.walls,...layout.arches]){
    const {x,h,z,angle:r,cell:a,other:b,nz,nx}=e
    const p=front(put,x,h,z,r)
    const H=Math.max(heights.get(a.zone),heights.get(b?.zone)||0)
    if(e.stair){
      if(!e.door){e.open='rail';continue}
      const landing=a.step?b:a
      const lintel=heights.get(landing.zone)
      if(lintel>9&&a.id!==7&&b.id!==7){
        p(cube,m.stone,0,(lintel+9)/2,0,7.61,lintel-9,.48,stone,0,0,0,157)
        p(kit.archivolt,m.edge,0,4.55,0,3.55,4.69,.96,silver,0,0,0,124)
        for(const s of sides){
          p(kit.clusteredPier,m.edge,s*3.58,0,0,.38,9,.41,silver)
          p(kit.garnet,m.glow,s*3.44,3.45,0,.18,2.11,.71,rose)
        }
      }
      continue
    }
    if(!b&&!e.port&&(!H||a.b===-39&&a.i>=-14&&a.i<=16&&
      (a.j===3&&nz===-1||a.j===13&&nz===1||a.j>=4&&a.j<=12&&a.i<0&&nx===1))){
      e.open='rail'
      if(a.zone.kind==='loge'&&a.i>=-10&&a.i<=10&&(a.j===3||a.j===13))continue
      p(railing,m.bronze,0,0,0,1,1,1,brass,0,0,0,57)
      for(const y of [.11,1.06])p(cube,m.edge,0,y,0,7.62,.17,.32,silver,0,0,0,140)
      p(kit.abacus,m.edge,3.6,0,0,.3,1.3,.3,stone)
      if(!H){
        p(cube,m.edge,0,-.84,0,7.62,.54,.82,silver,0,0,0,192)
        p(cube,m.bronze,0,-.52,0,7.62,.14,.85,brass,0,0,0,164)
        p(kit.spandrel,m.stone,0,-6.99,.31,3.24,5.96,.62,stone,0,0,0,152)
        p(kit.archivolt,m.edge,0,-7.01,0,3.05,5.96,.8,lead,0,0,0,154)
      }
      if((a.i+a.j)%3===0){
        p(kit.pinnacle,m.edge,3.6,1.3,0,.62,3.24,.62,silver,0,0,0,167)
        p(kit.garnet,m.glow,3.6,2.62,-.5,.25,.96,.25,rose)
      }
      continue
    }
    if(e.door||e.port){
      const rise=Math.min(8,H||8)
      if(!H&&!e.gate&&!e.port){
        p(cube,m.edge,0,8.06,0,7.71,.52,.92,silver,0,0,0,142)
        for(const s of sides){
          p(kit.pinnacle,m.edge,s*3.29,8.23,0,.84,4.41,.84,lead,0,0,0,183)
          p(kit.lancetHood,m.edge,0,8.29,s*.51,3.15,2.43,.24,silver,s<0?PI:0,0,0,112)
        }
      }
      if(!H&&e.gate){
        p(cube,m.stone,0,10.83,0,7.63,5.92,.73,lead)
        for(const s of sides){
          p(kit.clusteredPier,m.edge,3.28*s,0,0,.43,14.41,.46,silver)
          p(kit.pinnacle,m.edge,3.28*s,14.3,0,.84,6.2,.84,stone)
          p(kit.sun,m.bronze,0,10.72,.43*s,2.15,2.46,.18,brass,s<0?PI:0)
        }
      }
      if(H>rise)p(cube,m.stone,0,(rise+H)*.5,0,7.64,H-rise,.55,stone,0,0,0,183)
      p(kit.spandrel,m.stone,0,0,.32,3.21,rise,.66,lead,0,0,0,139)
      p(kit.archivolt,m.edge,0,0,0,2.76,rise,.98,silver,0,0,0,153)
      for(const s of sides){
        p(kit.clusteredPier,m.edge,3.16*s,0,0,.6,rise*.64,.6,silver)
        p(kit.abacus,m.bronze,3.16*s,rise*.56,0,.69,.32,.71,brass)
        p(kit.giltRib,m.bronze,0,0,s*.55,2.71,rise,.07,brass,s<0?PI:0)
        p(kit.garnet,m.glow,s*3.14,2.32,0,.24,1.47,1.12,e.gate?ice:rose)
      }
      lanterns.push(V(x,h+2.9,z))
      continue
    }
    p(cube,m.stone,0,H/2,0,7.63,H+.12,.46,stone,0,0,0,180)
    for(const t of [a,b]){
      if(!t||sky(t.zone))continue
      const face=front(put,x,h,z,t===a?r+PI:r)
      const high=heights.get(t.zone),[,tint,accent]=palette[t.zone.kind]
      const mirror=t.zone.kind==='mirror',rig=t.zone.kind==='rig'
      face(cube,m.edge,0,.78,.28,7.62,1.56,.16,lead)
      face(cube,m.bronze,0,1.54,.37,7.62,.099,.15,brass)
      face(kit.clusteredPier,m.edge,3.47,0,.24,.35,high,.38,tint,0,0,0,mirror?192:83)
      const raised=high*.73
      const window=!rig&&(!b||(t.i+t.j)%3===0)
      face(kit.ogive,window?m.glass:m.plain,0,1.8,.31,2.45,raised,.08,window?silver:accent,0,0,0,mirror?173:79)
      face(kit.archivolt,m.edge,0,1.8,.4,2.47,raised,.27,silver,0,0,0,mirror?152:68)
      if(window)face(kit.tracery,m.edge,0,1.8,.45,2.47,raised,.09,lead,0,0,0,mirror?110:43)
      else {
        face(kit.sun,m.bronze,0,high*.45,.47,1.01,1.31,.14,brass,0,0,0,46)
        face(kit.escutcheon,m.edge,0,1.99,.48,.79,2.06,.14,silver,0,0,0,39)
        face(kit.vineCrest,m.bronze,0,1.99,.51,.81,2.08,.14,brass,0,0,0,35)
        for(const s of sides)face(cube,m.bronze,s*1.92,high*.33+.82,.45,.055,high*.59-2,.11,brass,0,0,0,60)
      }
      if((t.i+t.j)%3===0){
        face(kit.lampBell,m.bronze,3.47,2.32,.77,1.55,1.49,1.55,brass,0,0,0,45)
        face(kit.garnet,m.glow,3.47,2.9,.81,.29,1.32,.29,rig?ice:rose)
        lanterns.push(V(x,h+3,z))
      }
    }
  }
}

// The flanking loges and banquet screens share a gathered velvet valance.
function proscenia({layout,kit,put,m,cube,ring}){
  const swag=grid(40,5,(u,v)=>[(u-.5)*15.2,-v*2.6-(1+v)*Math.sin(PI*u),.28*Math.cos(PI*u*18)+.56*v])
  const curtain=grid(24,8,(u,v)=>[(u-.5)*(1.74+6.5*(v-.29)**2),v*14,.48*Math.cos(PI*u*10)+v*.24])
  for(const id of [21,29,34,40]){
    const {x,h,z}=layout.zones.get(id)
    const royal=id===40
    const back=z-(royal?4.5:id===21?2.5:3.5)*7.6
    const p=front(put,x+3.8,h,back)
    for(const i of [-1,0,1]){
      if(i&&id===29)continue
      p(swag,m.carpet,15.2*i,15,0,1,1,1,velvet,0,0,0,118)
      p(cube,m.bronze,15.2*i,15.02,0,15.22,.19,.77,brass)
      p(kit.garnet,m.glow,15.2*i,10.9,1,.34,2.17,.42,rose)
      for(const s of sides)if(i===0||s===i){
        const u=15.2*i+7.6*s
        p(curtain,m.carpet,u,1,0,1,1,1,velvet,0,0,0,119)
        p(kit.clusteredPier,m.edge,u,0,-.52,.74,15.67,.87,lead)
        p(kit.abacus,m.bronze,u,4.8,0,1.19,.32,.89,brass)
        p(kit.pinnacle,m.bronze,u,15,0,.93,2.47,.81,brass)
        p(kit.escutcheon,m.edge,u,10.41,1,.71,2.56,.26,silver)
        p(kit.vineCrest,m.bronze,u,10.41,1.14,.71,2.56,.21,brass)
        layout.block(x+3.8+u,back,1.36,1.44,15).layer=h
      }
    }
    if(royal){
      for(const r of [4.57,4.86])p(ring,m.bronze,0,7.3,-1,r,r,1.36,brass)
      for(let i=0;i<24;i++)p(kit.star,m.glow,4.71*Math.sin(i*PI/12),7.3+4.71*Math.cos(i*PI/12),-.78,.13,.48,.11,rose,0,0,-i*PI/12)
    }
  }
}

function shutters({scene,kit,layout,m,cube,ring,put,lanterns}){
  const {actor,finish}=mechanisms({scene,moving,place})
  for(const g of layout.survey.devices){
    const {x,h,z,angle}=g.edge
    const grid=actor(g.name,x,h,z,angle,g,108,1.4,(mat,t)=>mat.makeTranslation(0,6.5*fade(t,0,1),0))
    for(let i=-6;i<=6;i++){
      const y=8-.052*i*i
      grid(cube,m.bronze,i*.4,y*.5,0,.087,y,.12,brass)
      grid(kit.grilleSpike,m.bronze,i*.4,.07,0,1.4,1.36,1.22,silver)
    }
    for(const y of [1,3,4.8])grid(cube,m.bronze,0,y,0,5.31,.115,.18,brass)
    for(const s of sides){
      grid(ring,m.bronze,0,3,s*.18,1.16,1.16,1.1,brass)
      grid(kit.garnet,m.glow,0,3,s*.19,.48,1.6,.18,rose)
    }
    const t=g.trigger,a=t.x+2.31,b=t.z+2.31,y=t.h
    layout.block(a,b,.78,.78,2.61).layer=y
    const p=front(put,a,y,b,-3*q/2)
    p(kit.clusteredPier,m.edge,0,0,0,.59,1.33,.59,lead)
    p(kit.abacus,m.bronze,0,1.23,0,.64,.28,.64,brass)
    p(kit.escutcheon,m.edge,0,1.37,0,.64,1.06,.19,silver)
    p(kit.vineCrest,m.bronze,0,1.37,.09,.64,1.06,.18,brass)
    const lever=actor(g.name,a,y+1.57,b,-3*q/2,g,74,.8,(mat,t)=>mat.makeRotationZ(.86-1.72*fade(t,0,1)))
    lever(cube,m.bronze,0,.51,.23,.09,1.14,.1,brass)
    lever(kit.garnet,m.glow,0,1,.23,.19,.56,.21,ice)
    lanterns.push(V(a,y+2,b))
  }
  for(const {cell:t,nx,nz} of layout.ports){
    const p=front(put,t.x+nx*3.8,t.h,t.z+nz*3.8,Math.atan2(-nx,-nz))
    p(cube,m.plain,0,3.96,-.36,6.16,8,.37,ebony)
    for(const s of sides){
      p(cube,m.bronze,1.2*s,3,.11,.083,6,.08,brass)
      p(kit.pinnacle,m.edge,3.22*s,4.9,0,.93,7.11,.93,silver,0,0,0,197)
      p(kit.garnet,m.glow,2.18*s,3,.14,.18,2,.17,ice)
    }
    p(ring,m.glow,0,3,0,1.67,1.67,1,ice)
    p(kit.moon,m.bronze,0,3,.21,1.42,1.42,.22,brass)
  }
  for(const z of layout.zones.values()){
    const device=layout.survey.devices.some(g=>g.id===z.id)
    if(!device&&!['入口','宝箱','祭坛','休息'].includes(z.type))continue
    put(ring,m.glow,z.x,z.h+.034,z.z,1.56,1.56,.6,device?ice:rose,0,-q)
  }
  return finish()
}

export function buildDistrict(parts){
  const {layout,flight,stage}=parts
  skyline({...parts,layout:layout.avenue,underground:true})
  galleries(parts)
  proscenia(parts)
  buildHall(parts)
  furnish(parts)
  for(const s of layout.steps)flight(s)
  const dance=buildStage(parts),move=shutters(parts)
  return (dt,pos)=>{dance(dt,pos);move(dt,pos,stage.value)}
}
