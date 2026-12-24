import * as T from './vendor/three.js'
import {PI,V,grid,join,tube,fade} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {buildThrone} from './crown-throne.js'
import {buildVista} from './crown-vista.js'
import {height} from './crown-suites.js'
import {furnishCrown} from './crown-furnish.js'

const q=PI/2,sides=[-1,1],slate=0x626584,pearl=0xc9cee2,gold=0xe9b26c,ink=0x343149,wine=0x851534
const ruby=new T.Color(3.5,.036,.114),honey=new T.Color(5,2,.46),ice=new T.Color(.26,1.3,2.6)
function masonry({layout,put,kit,m,ground,box,cube,plane,ring,lanterns}){
  const rail=join(Array.from({length:13},(_,i)=>new T.BoxGeometry(.071,.96,.08).translate((i-6)*.57,.52,0)))
  const profile=u=>Math.sqrt(u*(2-u))
  const vault=grid(5,5,(u,v)=>[(u-.5)*7.61,profile(Math.max(u,v)),(v-.5)*7.61])
  const rib=grid(7,2,(u,v)=>[(u*u-.5)*7.6+v*.19,profile(u*u)-.052,(u*u-.5)*7.6-v*.19])
  // Keep alternate bays clear on the long axis of each room. Each
  // spring point shared by four bays gets a pier unless a furnishing owns it.
  const piers=new Map()
  const occupied=new Set(layout.blocks.map(b=>[Math.round(b.x*10),Math.round(b.z*10),b.layer].join()))
  for(const t of layout.tiles.values()){
    const {x,h,z,i,j,id,zone}=t
    if(t.step)continue
    const aisle=[2,12,26].includes(id),H=height(t)
    box(x,h-.62,z,7.61,1.22,7.61,m.stone,ink,0,225)
    const across=aisle||zone.across
    const along=across?i-zone.i:j-zone.j,cross=across?j-(aisle?0:zone.j):i-zone.i
    const axis=across?q:0,flagstone=(i+j)&1
    const tone=id===42?0x65658d:H?flagstone?0x9596b2:0x7b7f9f:flagstone?0xb2c4e0:0x92a6c5
    put(plane,m.floor,x,h,z,7.6,7.6,1,tone,0,-q,0,165)
    if(id!==42){
      const runner=cross===0,branch=!runner&&!along&&zone.transept
      const p=front(put,x,h,z,branch?axis+q:axis)
      if(runner||branch){
        const w=runner?(aisle?2.187:zone.transept?1.918:1.697):1.167
        // A woven crimson field with each household's colour on the selvedge.
        const trim=zone.cloth
        p(plane,m.plain,0,.012,0,w*2,7.6,1,trim,0,-q,0,84)
        p(plane,m.carpet,0,.017,0,w*2-.457,7.604,1,runner?0xffede5:0xe9ccde,0,-q,0,91)
        for(const s of sides){
          p(cube,ground.bronze,s*(w-.083),.021,0,.064,.012,7.6,gold,0,0,0,61)
          if(runner)p(cube,ground.bronze,s*(w-.192),.021,0,.027,.012,7.6,gold,0,0,0,42)
        }
        if(runner){
          if(!along&&zone.transept){
            p(plane,m.plain,0,.006,0,7.6,2.334,1,trim,0,-q,0,61)
            p(plane,m.carpet,0,.009,0,7.6,1.877,1,0xe9ccde,0,-q,0,61)
            for(const s of sides)for(const t of sides)
              p(cube,ground.bronze,(w+3.79)*.5*s,.021,t*1.084,3.8-w,.012,.064,gold,0,0,0,49)
          }
          if(along){
            const crest=zone.crest
            if(crest==='银翼'||crest==='鸦羽'){
              for(const s of sides)p(s>0?kit.pinion:kit.leftPinion,ground.bronze,0,.032,.484,.675,.981,.034,gold,0,-q,0,42)
            }else if(crest==='冠纹'||crest==='王权'||crest==='御阶'){
              p(kit.crownMark,ground.bronze,0,.046,.498,.713,1.04,.033,gold,0,-q,0,42)
            }else p(kit.star,ground.bronze,0,.035,0,.363,.751,.042,gold,0,-q,0,42)
            for(const s of sides){
              p(cube,ground.bronze,0,.032,1.964*s,.064,.016,.486,0xc6975b,PI/4,0,0,31)
              p(cube,ground.bronze,0,.032,1.964*s,.064,.016,.486,0xc6975b,-PI/4,0,0,31)
            }
          }
        }
      }else if(Math.abs(cross)<=2&&!zone.transept){
        p(cube,ground.bronze,0,.009,0,.044,.011,7.605,0x9f7c55,0,0,0,45)
        p(kit.star,ground.bronze,0,.027,0,.217,.683,.034,gold,0,-q,0,38)
      }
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
        piers.set([id,i,j].join(),{u,v,t,spring})
        put(kit.clusteredPier,m.edge,u,h,v,.58,spring,.58,pearl,0,0,0,99)
        for(const d of [0,1.18,spring-.62]){
          put(kit.abacus,m.bronze,u,h+d,v,.75,.39,.75,gold,0,0,0,48)
        }
        if(H>20){
          for(const sign of sides){
            put(kit.pennon,m.plain,u,h+4,v+sign*.67,.81,8.5,.86,zone.cloth,sign>0?0:PI,0,0,75)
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
  // A bay can lose a pier to the banquet, a bed or a stair. Spring the
  // arcade only between supports that survived this room's floor layout.
  for(const {u,v,t,spring} of piers.values()){
    const {id,i,j,h,zone}=t
    for(const a of [0,q]){
      const b=piers.get([id,i+(a?0:2),j+(a?2:0)].join())
      if(!b)continue
      const p=front(put,(u+b.u)*.5,h,(v+b.v)*.5,a)
      const y=spring>14?10.2:6.1
      p(kit.archivolt,m.edge,0,y,.335,7.31,spring-y,.67,slate,0,0,0,87)
      for(const d of sides)p(kit.giltRib,m.bronze,0,y,.39*d,7.19,spring-y,.089,gold,d<0?PI:0,0,0,61)
      p(kit.garnet,m.glow,0,spring-.83,0,.29,1.12,.32,honey,0,0,0,58)
      for(const s of sides){
        p(kit.abacus,m.bronze,7.6*s,y-.31,0,.709,.365,.692,gold,0,0,0,56)
      }
    }
  }
  for(const e of [...layout.walls,...layout.arches]){
    const {cell:t,other:b,angle:r,x,h,z}=e
    if(t.step||e.stair||e.port||e.gate||t.id===42&&e.nz===1)continue
    const p=front(put,x,h,z,r)
    const H=Math.max(height(t),height(b))
    const n=Math.abs(5*t.i+7*t.j+t.id)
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
        const moon=t.id===17&&e.nz===1
        if((moon?Math.abs(t.i+5)%2===1:n%3===0)&&![63,118,119].includes(t.id)){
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
      const face=front(put,x,h,z,s<0?r+PI:r)
      const tall=height(a)>20,k=tall?21:10,red=a.id===42||a.id===71||a.id===44&&n%3===0
      face(cube,m.trim,0,1,.32,7.61,.19,.22,gold)
      face(kit.giltRib,m.bronze,0,1.4,.58,2.316,k,.087,red?gold:0xc69555,0,0,0,66)
      face(kit.clusteredPier,m.edge,3.44,0,.26,.39,H,.39,pearl,0,0,0,71)
      face(kit.abacus,m.bronze,3.44,1.8,.26,.42,.35,.42,gold,0,0,0,36)
      face(kit.ogive,!b?(red?m.ruby:m.glass):m.plain,0,1.4,.3,2.31,k,.048,!b?pearl:ink)
      face(kit.archivolt,m.edge,0,1.4,.53,2.31,k,.21,pearl,0,0,0,65)
      if(!b)face(red?kit.regalLight:kit.tracery,m.bronze,0,1.4,.4,2.3,k,.1,red?gold:ink,0,0,0,52)
      else{
        const fabric=a.zone.cloth
        face(cube,m.bronze,0,3+k*.52,.52,3.106,.133,.138,gold,0,0,0,57)
        face(kit.pennon,m.bronze,0,2.93,.49,1.177,k*.52+.077,.48,gold,0,0,0,57)
        face(kit.pennon,m.plain,0,3.119,.537,1.109,k*.52-.121,.48,fabric,0,0,0,57)
        const crest=a.zone.crest
        if(crest==='鸦羽'||crest==='银翼'){
          for(const d of sides)face(d>0?kit.pinion:kit.leftPinion,m.bronze,0,3+k*.31,.606,.691,1.32,.13,pearl,0,0,0,51)
        }else if(crest==='星轨'||crest==='风标'||crest==='望星'){
          face(kit.star,m.bronze,0,3.4+k*.31,.606,.84,1.042,.084,pearl,0,0,0,51)
        }else if(crest==='断剑'||crest==='卸剑'){
          face(kit.brokenBlade,m.bronze,0,2.58+k*.31,.606,1.73,2.423,.095,pearl,0,0,0,51)
          face(kit.bladeTip,m.bronze,.09,2.68+k*.31,.606,1.73,2.423,.095,gold,0,0,.09,51)
        }else face(kit.crownMark,m.bronze,0,3+k*.31,.606,.653,1,.12,gold,0,0,0,51)
        face(kit.star,m.bronze,0,3+k*.21,.603,.196,.394,.074,pearl,0,0,0,37)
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

// Each bay climbs 28 stone steps. Fold the textile over every nosing
// and bed the stone soffit below the risers so it cannot pierce the velvet.
function stairways({layout,flight,put,cube,kit,m,ground,lanterns}){
  const length=7.6,rise=4.48,run=Math.hypot(length,rise),slope=Math.atan2(rise,length)
  const cloth=grid(1,56,(u,v)=>{
    const k=Math.round(v*56)
    return [u-.5,.16*Math.ceil(k/2)+.011,Math.floor(k/2)*length/28-.017]
  })
  // The western service stairs are covered. The other two flights
  // stay open to the clock and the red moon across the central shaft.
  const section=(u,v)=>[3.78*Math.cos(u*PI),3.17+rise*v+4.93*Math.sin(u*PI),length*v]
  const hood=grid(20,1,section)
  const archBand=tube(Array.from({length:21},(_,k)=>section(k/20,0)),.187,6,22)
  const swag=(y,h)=>grid(36,1,(u,v)=>[(u-.5)*6.7,y+h*v-1.76*Math.sin(Math.PI*u),.1*Math.cos(24*Math.PI*u)])
  const valance=swag(6.39,.77),hem=swag(6.31,.08)
  for(const stair of layout.steps){
    const {x,z,base,h,angle,dx,dz}=stair
    const a=x-dx*stair.length,b=z-dz*stair.length
    const p=front(put,a,base,b,angle)
    const room=layout.at(a+dx*length/2,b+dz*length/2,base+rise/2).zone
    // The three flights share a profile. Each stair takes the landing's
    // livery and has its own well, west gallery or east gallery lights.
    const west=room.i<-12,east=room.i>5,well=!west&&!east
    const trim=west?0xffb153:east?0xe7efff:gold
    const gem=west?honey:east?ice:ruby
    flight({...stair,large:false})
    for(let i=0;i<stair.count/28;i++){
      const start=i*length,y=i*rise,mid=y+rise/2
      p(cube,m.stone,0,mid-.247,start+length/2,7.63,.367,run+.018,slate,0,-slope,0,146)
      if(west){
        p(hood,m.stone,0,y,start,1,1,1,slate,0,0,0,102)
        p(cube,m.bronze,0,mid+7.96,start+length/2,.189,.225,run+.018,trim,0,-slope,0,82)
        for(const s of sides)
          p(cube,m.edge,3.7*s,mid+3.21,start+length/2,.37,.241,run+.013,pearl,0,-slope,0,82)
      }
      p(cloth,ground.carpet,0,y,start,well?3.21:2.41,1,1,0xffe6da,0,0,0,103)
      for(let k=1;k<28;k+=7)
        p(cube,ground.bronze,0,y+k*.16+.004,start+k*length/28-.025,well?3.78:2.98,.034,.05,trim,0,0,0,34)
      for(const s of sides){
        const u=s*3.781
        p(cloth,ground.plain,s*(well?1.71:1.31),y,start,.21,1,1,room.cloth,0,0,0,74)
        p(cloth,ground.bronze,s*(well?1.85:1.45),y,start,.07,1,1,trim,0,0,0,74)
        for(const lift of [.142,1.121])
          p(cube,m.edge,u,mid+lift,start+length/2,.213,.148,run+.009,pearl,0,-slope,0,91)
        p(cube,m.bronze,u,mid+1.213,start+length/2,.152,.053,run+.009,gold,0,-slope,0,64)
        for(let n=1;n<12;n++)p(cube,m.bronze,u,y+rise*n/12+.647,start+length*n/12,.064,1.071,.067,gold,0,0,0,46)
      }
    }
    for(let i=0;i<=stair.count/28;i++){
      const y=i*rise,v=i*length,end=!i||i===stair.count/28
      const arch=end||(west?i%2===0:east?i===5:i===3||i===7)
      if(arch){
        if(west){
          p(archBand,m.edge,0,y-.1,v,.977,1,1.78,pearl,0,0,0,93)
          p(archBand,m.bronze,0,y-.157,v,.959,1,.39,gold,0,0,0,82)
        }else{
          p(kit.archivolt,m.edge,0,y+3.076,v+.3,3.584,4.787,.6,pearl,0,0,0,96)
          for(const s of sides)p(kit.giltRib,m.bronze,0,y+3.076,v+.373*s,3.588,4.792,.092,gold,s<0?PI:0,0,0,82)
        }
        p(kit.garnet,m.glow,0,y+6.811,v,.249,.925,.585,gem,0,0,0,73)
        if(!end){
          if(west){
            p(cube,m.bronze,0,y+6.36,v,.047,1.32,.058,gold,0,0,0,54)
            p(kit.lampBell,m.bronze,0,y+5.96,v,1.12,.86,1.12,trim,0,PI,0,62)
            p(kit.garnet,m.glow,0,y+4.86,v,.325,1.106,.411,gem,0,0,0,78)
            p(kit.lampBell,m.bronze,0,y+4.83,v,.925,.776,.925,trim,0,0,0,47)
          }else if(well){
            p(valance,m.plain,0,y,v,1,1,1,room.cloth,0,0,0,72)
            p(hem,m.bronze,0,y,v,1,1,1,gold,0,0,0,51)
            p(kit.garnet,m.glow,0,y+4.074,v,.194,.606,.196,gem,0,0,0,66)
          }
        }
        for(const s of sides){
          if(west&&!end)continue
          const u=2.48*s
          if(west)p(cube,m.bronze,u,y+6.36,v,.051,1.19,.052,trim,0,0,0,62)
          p(cube,m.bronze,u,y+5.78,v,1.32,.096,.092,trim,0,0,0,67)
          p(kit.pennon,m.plain,u,y+3.38,v,.549,2.413,.72,room.cloth,0,0,0,72)
          for(const d of sides){
            const z=v+(d>0?.067:-.163)
            if(well)p(kit.crownMark,m.bronze,u,y+4.41,z,.36,.62,.04,trim,d>0?0:PI,0,0,58)
            else p(east?kit.star:kit.sun,m.bronze,u,y+4.72,z,.375,.506,.052,trim,0,0,0,58)
          }
        }
      }
      for(const s of sides){
        const u=3.781*s,H=arch?3.27:1.51
        p(kit.clusteredPier,m.edge,u,y-.152,v,.187,H+.167,.194,pearl,0,0,0,78)
        for(const d of [.231,1.12,H-.186])p(kit.abacus,m.bronze,u,y+d,v,.218,.176,.231,gold,0,0,0,61)
        p(kit.garnet,m.glow,u,y+H,v,.175,.657,.216,i%2?gem:honey,0,0,0,82)
        if(!arch){
          p(kit.abacus,m.bronze,u,y+H+.462,v,.178,.097,.178,trim,0,0,0,42)
          p(kit.pinnacle,m.edge,u,y+H+.552,v,.118,east?.892:.438,.118,pearl,0,0,0,43)
        }
        if(!(i%2))lanterns.push(V(a+dx*v+dz*u,base+y+H+.25,b+dz*v-dx*u))
      }
    }
  }
}

function doors({layout,scene,kit,put,m,ground,cube,ring,stage,lanterns}){
  const {actor,finish}=mechanisms({scene,moving,place})
  // Share only identical door assemblies within this mount. Controls,
  // instance transforms and release remain independent of each pattern.
  const grillePattern=new Map(),leverPattern=new Map()
  const lift={get open(){return layout.survey.liftOpen}}
  const seal=({x,h,z},c)=>{
    put(ring,ground.glow,x,h+.038,z,1.57,1.57,.54,c,0,-q)
    put(kit.crownMark,ground.bronze,x,h+.046,z,1.26,1.26,.045,gold,0,-q)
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
    const grille=actor(gate?.name||'王宫升降井',x,h,z,r,gate||lift,117,1.4,(a,t)=>a.makeTranslation(0,6.82*fade(t,0,1),0),grillePattern)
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
    const lever=actor(gate.name,a,y+1.42,b+.6,0,gate,65,.8,(a,t)=>a.makeRotationZ(1.82*fade(t,0,1)-.91),leverPattern)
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
  // The chase camera cuts through foreground masonry above the carpet.
  // Raised filigree shares the room lighting, but stays flush with the floor.
  const ground={}
  for(const key of ['bronze','plain','glow','carpet']){
    const {defines,vertexShader,fragmentShader,side,uniforms}=parts.m[key]
    ground[key]=new T.ShaderMaterial({defines,vertexShader,fragmentShader,side,
      uniforms:{...uniforms,cutaway:{value:V()}}})
  }
  parts={...parts,ground}
  furnishCrown(parts)
  masonry(parts)
  colonnade(parts)
  buildThrone(parts)
  buildVista(parts)
  stairways(parts)
  const gates=doors(parts),moon=bloodMoon(parts)
  return (dt,pos)=>{gates(dt,pos);moon(dt,pos)}
}
