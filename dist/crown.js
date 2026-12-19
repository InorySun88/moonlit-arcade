import * as T from './vendor/three.js'
import {PI,V,grid,join,fade} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {buildThrone} from './crown-throne.js'
import {buildVista} from './crown-vista.js'
import {furnishCrown} from './crown-furnish.js'

const q=PI/2,sides=[-1,1],slate=0x626584,pearl=0xc9cee2,gold=0xe9b26c,ink=0x343149,wine=0x851534
const ruby=new T.Color(3.5,.036,.114),honey=new T.Color(5,2,.46),ice=new T.Color(.26,1.3,2.6)
const terrace=new Set([13,14,15,17,18,27,28,29,30,33,38,46,48,50,58,62,63,71,74,80,86,89,95,97,98,101,107,110,113,114,118,119,120])
const high=new Set([2,12,26,43,44,45,49,79,85,93,105])
const height=t=>!t||terrace.has(t.id)?0:t.id===42?12:high.has(t.id)?29:16
function masonry({layout,put,kit,m,box,cube,plane,ring,lanterns}){
  const rail=join(Array.from({length:13},(_,i)=>new T.BoxGeometry(.071,.96,.08).translate((i-6)*.57,.52,0)))
  const profile=u=>Math.sqrt(u*(2-u))
  const vault=grid(5,5,(u,v)=>[(u-.5)*7.61,profile(Math.max(u,v)),(v-.5)*7.61])
  const rib=grid(7,2,(u,v)=>[(u*u-.5)*7.6+v*.19,profile(u*u)-.052,(u*u-.5)*7.6-v*.19])
  // Keep alternate bays clear on the long axis of each room. Each
  // spring point shared by four bays gets a pier unless a furnishing owns it.
  const occupied=new Set(layout.blocks.map(b=>[Math.round(b.x*10),Math.round(b.z*10),b.layer].join()))
  for(const t of layout.tiles.values()){
    const {x,h,z,i,j,id,zone}=t
    if(t.step)continue
    const aisle=[2,12,26].includes(id),H=height(t)
    box(x,h-.62,z,7.61,1.22,7.61,m.stone,ink,0,225)
    put(plane,m.floor,x,h,z,7.6,7.6,1,id===42?0x65658d:H?0x9898b6:0xb2c4e0,0,-q,0,165)
    if(id!==42&&((aisle&&j===0)||(!aisle&&H&&i===zone.i)||(!H&&j===zone.j))){
      const a=aisle||!H?q:0
      put(plane,H?m.carpet:m.edge,x,h+.014,z,3.65,7.6,1,H?0xbe3452:ink,a,-q,0,96)
      for(const d of [-1.74,1.74])box(x+(a?0:d),h+.022,z+(a?d:0),.077,.012,7.6,m.bronze,gold,a,67)
      if((a?i:j)%3===0)put(kit.crownMark,m.bronze,x,h+.036,z,.83,.98,.04,gold,a,-q,0,34)
    }
    if(!H||id===42)continue
    const r=i%2?(j%2?q:0):(j%2?PI:-q),spring=H-4
    if(i%2===0&&j%2===0){
      const u=x+3.8,v=z-3.8
      const full=[[1,0],[0,1],[1,1]].every(([a,b])=>{
        const near=layout.at(x+a*7.6,z-b*7.6,h)
        return near?.zone===zone&&!near.step
      })
      if(full&&!occupied.has([Math.round(u*10),Math.round(v*10),h].join())&&
          (aisle?j!==0:Math.abs(i-zone.i)>.5&&Math.abs(j-zone.j)>.5)){
        layout.block(u,v,.8,.8,spring).layer=h
        put(kit.clusteredPier,m.edge,u,h,v,.58,spring,.58,pearl,0,0,0,99)
        for(const d of [0,1.18,spring-.62]){
          put(kit.abacus,m.bronze,u,h+d,v,.75,.39,.75,gold,0,0,0,48)
        }
        if(high.has(id)){
          for(const sign of sides){
            put(kit.pennon,m.plain,u,h+4,v+sign*.67,.81,8.5,.86,wine,sign>0?0:PI,0,0,75)
            put(kit.crownMark,m.bronze,u,h+9.1,v+sign*.79,.55,1,.1,gold,sign>0?0:PI,0,0,66)
          }
        }
      }
    }
    put(vault,m.stone,x,h+spring,z,1,4,1,slate,r,0,0,126)
    put(rib,m.edge,x,h+spring,z,1,4,1,pearl,r,0,0,69)
    if(Math.abs((i-zone.i)%4)===1&&(j-zone.j)%4===1){
      put(kit.lampBell,m.bronze,x,h+spring-2.3,z,1.7,1.7,1.7,gold,0,0,0,56)
      put(kit.garnet,m.glow,x,h+spring-3.8,z,.48,2,.48,honey,0,0,0,78)
      box(x,h+spring-.1,z,.081,3.8,.081,m.bronze,gold)
    }
  }
  for(const e of [...layout.walls,...layout.arches]){
    const {cell:t,other:b,angle:r,x,h,z}=e
    if(t.step||e.stair||e.port||e.gate||t.id===42&&e.nz===1)continue
    const p=front(put,x,h,z,r)
    const H=Math.max(height(t),height(b))
    const n=Math.abs(3*t.i+7*t.j)
    if(!H&&!e.door){
      e.open='sky'
      const lip=(t.id===119||t.id===63)&&e.nx===1?.76:1
      p(cube,m.edge,0,.12,0,7.62,.24,.4,slate)
      if(t.id===63&&e.nx===1&&t.j===0){
        // A sighting ring in the rail leaves the clock clear from shoulder height.
        for(const [u,w] of [[-3,1.6],[1.9,3.8]]){
          p(cube,m.edge,u,1,0,w,.16,.29,pearl)
          p(rail,m.bronze,u,0,0,w/7.6,1,1,gold,0,0,0,45)
        }
        for(const u of [-2.2,0]){
          p(kit.clusteredPier,m.edge,u,0,0,.116,1.48,.116,pearl)
          p(kit.pinnacle,m.bronze,u,1.46,0,.16,.61,.16,gold)
        }
        for(const w of [.98,1.072])p(ring,m.bronze,-1.1,1.23,0,w,1,.94,gold)
      }else{
        p(cube,m.edge,0,1.03*lip,0,7.62,.151,.3,pearl)
        p(rail,m.bronze,0,0,0,1,lip,1,gold,0,0,0,45)
      }
      p(kit.abacus,m.edge,3.59,0,0,.25,1.17,.25,pearl)
      if(!b){
        p(cube,m.edge,0,-.79,0,7.62,.26,1.08,slate,0,0,0,186)
        p(kit.archivolt,m.edge,0,-7.86,0,3.61,6.9,.96,slate,0,0,0,131)
        p(kit.clusteredPier,m.edge,3.58,-8,0,.48,7.9,.48,pearl,0,0,0,131)
        if(n%3===0&&![63,118,119].includes(t.id)){
          p(kit.clusteredPier,m.stone,3.58,0,0,.49,9.24,.49,slate,0,0,0,178)
          p(kit.abacus,m.bronze,3.58,8.91,0,.57,.74,.57,gold)
          p(kit.pinnacle,m.edge,3.58,9.6,0,.81,6.32,.81,ink,0,0,0,168)
          p(kit.pennon,m.plain,3.58,2.4,-.53,.84,5.93,.64,wine,PI)
          p(kit.crownMark,m.bronze,3.58,5.9,-.61,.52,.84,.12,gold,PI)
        }
      }
      if(n%3===1){
        p(kit.lampBell,m.bronze,3.59,1.08,0,.77,.56,.77,gold,0,PI)
        p(kit.garnet,m.glow,3.59,1.56,0,.15,.55,.15,honey)
      }
      continue
    }
    if(e.door){
      const peak=8.4
      p(kit.spandrel,m.stone,0,0,.35,3.18,peak,.7,slate)
      p(kit.archivolt,m.edge,0,0,.59,2.72,peak,1.18,pearl)
      if(H>9)p(cube,m.stone,0,(H+8.8)/2,0,7.63,H-8.8,.58,slate)
      for(const s of sides){
        p(kit.giltRib,m.bronze,0,0,s*.61,2.7,peak,.08,gold,s<0?PI:0)
        p(kit.clusteredPier,m.edge,3.29*s,0,0,.58,9.2,.58,pearl)
        p(kit.garnet,m.glow,s*2.92,2.14,-.56,.19,.88,.15,ice)
        p(kit.garnet,m.glow,s*2.92,2.14,.56,.19,.88,.15,ice)
      }
      continue
    }
    box(x,h+H/2,z,7.617,H,.5,m.stone,slate,r,171)
    if(!b&&t.id!==42){
      // Across the well, the backs of the galleries are full elevations.
      p(kit.ogive,m.glass,0,2,.36,2.22,H*.68,.08,slate,0,0,0,167)
      p(kit.tracery,m.edge,0,2,.48,2.22,H*.68,.14,ink,0,0,0,97)
      p(kit.archivolt,m.edge,0,2,.65,2.22,H*.68,.38,pearl,0,0,0,156)
      p(kit.clusteredPier,m.edge,-3.46,0,.29,.43,H,.43,slate,0,0,0,164)
      p(cube,m.edge,0,H-.53,0,7.62,.66,1.2,pearl,0,0,0,173)
      p(kit.pinnacle,m.edge,-3.46,H-.61,.29,.57,4.45,.57,slate,0,0,0,168)
      p(kit.archivolt,m.edge,0,-9.32,0,3.51,8.3,1.17,slate,0,0,0,139)
    }
    for(const s of b?sides:[-1]){
      const a=s<0?t:b
      if(a.id===42)continue
      const face=front(put,x,h,z,s<0?r+PI:r)
      const tall=height(a)>20,k=tall?21:10,red=tall||a.id===71
      face(cube,m.trim,0,1,.32,7.61,.19,.22,gold)
      face(kit.clusteredPier,m.edge,3.44,0,.26,.39,H,.39,pearl,0,0,0,71)
      face(kit.abacus,m.bronze,3.44,1.8,.26,.42,.35,.42,gold,0,0,0,36)
      face(kit.ogive,!b?(red?m.ruby:m.glass):m.plain,0,1.4,.3,2.31,k,.048,!b?pearl:red?wine:ink)
      face(kit.archivolt,m.edge,0,1.4,.53,2.31,k,.21,pearl,0,0,0,65)
      if(!b||n%3===0)face(red?kit.regalLight:kit.tracery,m.bronze,0,1.4,.4,2.3,k,.1,red?gold:ink,0,0,0,45)
      else{
        face(kit.pennon,m.plain,0,3,.49,1.12,k*.52,.48,red?wine:0x433465,0,0,0,51)
        face(kit.crownMark,m.bronze,0,3+k*.31,.59,.72,1,.12,gold,0,0,0,37)
      }
      if(n%3===0){
        face(cube,m.bronze,3.41,2.17,.58,.16,.16,.84,gold)
        face(kit.lampBell,m.bronze,3.41,2.21,.88,.73,.8,.73,gold,0,PI,0,32)
        face(kit.garnet,m.glow,3.41,2.86,.88,.16,.64,.17,honey)
        lanterns.push(V(x+s*e.nx,h+2.97,z+s*e.nz))
      }
    }
  }
}

// Two tiers of open arches carry the queen’s apartments over the guard ring.
// The western flight passes just outside these piers, the east rail inside.
function colonnade({layout,put,kit,m,cube}){
  for(const i of [-9.5,.5]){
    const x=(i-62)*7.6
    const p=front(put,x,533.12,-1227.4,q)
    for(const u of [-38,0,38]){
      const z=-1227.4-u
      for(const L of [119,129])layout.block(x,z,1.37,1.37,44.8).layer=L*4.48
      p(kit.clusteredPier,m.edge,u,0,0,1.1,89.6,1.1,slate,0,0,0,191)
      for(const h of [0,15,43,46,60,88])p(kit.abacus,m.bronze,u,h,0,1.33,.74,1.33,gold,0,0,0,165)
    }
    for(const h of [0,44.8]){
      for(const u of [-19,19]){
        p(kit.archivolt,m.edge,u,h+14.5,0,17.91,27.5,1.48,pearl,0,0,0,200)
        for(const side of sides)p(kit.giltRib,m.bronze,u,h+14.5,side*.81,17.8,27.5,.16,gold,side<0?PI:0,0,0,158)
        p(kit.garnet,m.glow,u,h+39.88,0,.71,3.2,.71,ruby,0,0,0,149)
      }
      p(cube,m.edge,0,h+43.78,0,77,1.3,2.3,slate,0,0,0,190)
      p(cube,m.bronze,0,h+43.39,0,77,.19,2.4,gold,0,0,0,165)
    }
  }
}

function bloodMoon({kit,m,put,cube,disc,ring,scene,stage}){
  const x=-505.4,z=-1231.2,y=503.5
  // The south arcade is wholly inside the shaft, between the screen
  // ceiling and the bottom of the treasury. It carries the moon chains.
  const p=front(put,x,427.72,-1204.6,PI)
  for(let i=-2;i<=2;i++){
    const u=i*12.16
    p(cube,m.stone,u,52,0,12.2,104,2.41,ink,0,0,0,195)
    for(const a of [1.2,53.2]){
      p(kit.ogive,m.glass,u,a,1.25,4.65,44,.18,pearl,0,0,0,175)
      p(kit.tracery,m.edge,u,a,1.63,4.65,44,.43,ink,0,0,0,151)
      p(kit.archivolt,m.edge,u,a,2.12,4.65,44,.84,slate,0,0,0,171)
      p(kit.giltRib,m.bronze,u,a,2.21,4.68,44,.24,gold,0,0,0,137)
    }
    for(const a of [0,51,103])p(cube,m.edge,u,a,1.1,12.19,1.28,4,slate,0,0,0,176)
  }
  for(let i=-3;i<=2;i++)p(kit.clusteredPier,m.edge,(i+.5)*12.16,0,2.8,1.12,104,1.12,pearl,0,0,0,196)
  for(const side of sides){
    p(kit.clusteredPier,m.edge,30.4*side,0,53.2,1.82,104,1.82,slate,0,0,0,185)
    p(kit.archivolt,m.edge,30.4*side,58,27.9,24.3,43,1.51,pearl,q,0,0,177)
    p(kit.archivolt,m.edge,30.4*side,12,27.9,24.3,43,1.51,pearl,q,0,0,177)
  }
  p(cube,m.edge,0,103.9,27.5,64,1.42,53,slate,0,0,0,173)
  const orb=new T.SphereGeometry(1,36,24)
  put(orb,m.ruby,x,y,z,10,10,10,wine,0,0,0,225)
  const orbit=new T.TorusGeometry(11.7,.131,6,64)
  for(const a of [-.63,.63])put(orbit,m.bronze,x,y,z,1,1,1,gold,0,a,0,192)
  put(ring,m.glow,x,y,z,10.3,10.3,.52,ruby,0,0,0,212)
  for(let i=0;i<8;i++){
    const a=i*PI/4,u=11*Math.sin(a),v=11*Math.cos(a)
    put(cube,m.bronze,x+u,y+13,z+v,.11,31,.11,gold,0,0,0,156)
    put(kit.garnet,m.glow,x+u,y-4,z+v,.56,2.9,.56,honey,0,0,0,155)
  }
  const eclipse=moving(scene,disc,m.plain,0x160f29,'赤月')
  const matrix=new T.Matrix4()
  let phase=0
  return (dt,pos)=>{
    eclipse.visible=!stage.value&&Math.hypot(pos.x-x,pos.z-z,pos.y-y)<176
    if(!eclipse.visible)return
    phase+=dt*.17
    matrix.makeRotationY(PI).scale(V(9.16,9.16,1)).setPosition(x+2.4*Math.sin(phase),y+2.18,z-10.15)
    place(eclipse,matrix)
  }
}

function doors({layout,scene,kit,put,m,cube,ring,stage,lanterns}){
  const {actor,finish}=mechanisms({scene,moving,place})
  const lift={get open(){return layout.survey.liftOpen}}
  const seal=({x,h,z},c)=>{
    put(ring,m.glow,x,h+.038,z,1.57,1.57,.54,c,0,-q)
    put(kit.crownMark,m.bronze,x,h+.046,z,1.26,1.26,.045,gold,0,-q)
  }
  for(const z of layout.zones.values())if(['休息','入口','祭坛','宝箱'].includes(z.type))seal(z.center,gold)
  for(const e of [...layout.walls,...layout.arches]){
    if(!e.port&&!e.gate)continue
    const {x,h,z,angle:r,cell:t,gate}=e,isLift=t.id===0
    const p=front(put,x,h,z,r)
    for(const s of sides){
      p(cube,m.stone,s*3.3,4,0,1.24,8,.68,ink)
      p(kit.clusteredPier,m.edge,s*3.2,0,0,.65,9,.79,pearl)
      for(const y of [1.3,6.8,8.5])p(kit.abacus,m.bronze,s*3.2,y,0,.71,.38,.88,gold)
      for(const d of sides)p(kit.garnet,m.glow,s*3.21,2.41,d*.87,.24,1.3,.13,ice)
    }
    const H=Math.max(12,height(t),height(e.other))
    p(cube,m.stone,0,(H+7)/2,0,7.63,H-7,.71,slate)
    p(kit.archivolt,m.bronze,0,3,.78,2.71,5,1.56,gold)
    if(!gate){
      p(cube,m.plain,0,3.5,.37,5.37,7,.28,ink)
      p(ring,m.glow,0,3,0,1.74,1.74,1,isLift?ice:ruby)
      p(kit.crownMark,m.bronze,0,3,-.16,1.4,1.4,.28,gold,PI)
      seal(t,ice)
      if(!isLift)continue
    }
    const grille=actor(gate?.name||'王宫升降井',x,h,z,r,gate||lift,117,1.4,(a,t)=>a.makeTranslation(0,6.82*fade(t,0,1),0))
    for(let i=-6;i<=6;i++){
      grille(cube,m.bronze,i*.4,3.35,0,.094,6.7,.15,ink)
      grille(kit.grilleSpike,m.bronze,i*.4,0,0,1.44,1.43,1.44,gold)
    }
    for(const y of [.83,3,5.3])grille(cube,m.bronze,0,y,0,5.22,.16,.25,gold)
    for(const s of sides)grille(kit.garnet,m.glow,0,2.4,s*.16,.42,1.73,.21,ruby)
    if(!gate)continue
    const a=gate.trigger.x+2.12,b=gate.trigger.z-2.23,y=gate.trigger.h
    seal(gate.trigger,ice)
    layout.block(a,b,.73,.88,2.91).layer=y
    put(kit.abacus,m.edge,a,y,b,.72,.32,.78,ink)
    put(kit.clusteredPier,m.bronze,a,y+.3,b,.49,1.61,.49,gold)
    put(kit.crownMark,m.bronze,a,y+1.97,b,.6,.72,.29,gold)
    lanterns.push(V(a,y+2,b+.77))
    const lever=actor(gate.name,a,y+1.42,b+.6,0,gate,65,.8,(a,t)=>a.makeRotationZ(1.82*fade(t,0,1)-.91))
    lever(cube,m.bronze,0,.5,0,.15,1.15,.15,gold)
    lever(kit.garnet,m.glow,0,1,0,.22,.68,.24,ice)
  }
  // Seven folded lights above the audience stair. With the writ withdrawn
  // the two wings slide apart, exposing the landing on the far side.
  for(let i=-3;i<=3;i++){
    const k=Math.abs(i),w=2.46,H=17-3.6*k
    const panel=actor('王权屏风',-539.6,403.9,-1185.6-i*4.51,q+(k%2?.33:-.33),layout.survey.devices[0],190,2,(a,t)=>a.makeTranslation(Math.sign(i)*4*fade(t,0,1),k?0:5*fade(t,0,1),0))
    panel(kit.ogive,m.ruby,0,0,0,w,H,.21,ruby)
    panel(kit.archivolt,m.bronze,0,0,.43,w,H,.64,gold)
    panel(kit.regalLight,m.bronze,0,0,.21,w,H,.099,ink)
    panel(cube,m.bronze,0,.03,0,w*2.03,.34,.52,gold)
    panel(kit.garnet,m.glow,0,-1,0,.24,1,.24,honey)
    panel(cube,m.bronze,0,H/2+12,0,.16,24-H,.16,gold)
  }
  const move=finish()
  return (dt,pos)=>move(dt,pos,stage.value)
}

export function buildDistrict(parts){
  furnishCrown(parts)
  masonry(parts)
  colonnade(parts)
  buildThrone(parts)
  buildVista(parts)
  for(const s of parts.layout.steps)parts.flight(s)
  const gates=doors(parts),moon=bloodMoon(parts)
  return (dt,pos)=>{gates(dt,pos);moon(dt,pos)}
}
