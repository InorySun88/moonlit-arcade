import * as T from './vendor/three.js'
import {PI,V,fade,grid,join,sin,cos} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {skyline} from './avenue-skyline.js'
import {bookPanels} from './archive-panels.js'
import {buildOrrery} from './archive-orrery.js'
import {furnishArchive} from './archive-furnish.js'

const gold=0xefbc70,silver=0xbfcde3,stone=0x777a94,slate=0x38354e,oak=0x602f37
const iris=new T.Color(1.65,.45,4.1),ice=new T.Color(.35,1.71,3.4),ember=new T.Color(3.2,1.32,.29)
const sides=[-1,1],bay=7.6,half=3.8
const finishes={
  entry:[0xb4abc7,0x512772,32],script:[0xbfa9a4,0x721e3f,14],ink:[0x849cb7,0x193f6c,11],
  index:[0xa0adc9,0x474578,17],well:[0xd0c4e3,0x542d73,30.56],sky:[0x96afce,0x2e4763,0],
  score:[0xcbb4b4,0x89234f,16],ban:[0x9888a8,0x591b45,23]
}
function shell(parts){
  const {layout,kit,m,cube,box,plane,put,lanterns,ring,drum}=parts
  const panel=bookPanels(parts),gem=new T.OctahedronGeometry()
  const fence=join(Array.from({length:15},(_,i)=>new T.BoxGeometry(.064,.96,.074).translate(.5*(i-7),.54,0)))
  const rib=grid(8,2,(u,v)=>{
    const t=u*u
    return [(t-.5)*bay+(v-.5)*.29,Math.sqrt(t*(1.52-.52*t))-.057*Math.sin(PI*v),(t-.5)*bay-(v-.5)*.29]
  })
  const columns=new Map()
  for(const t of layout.tiles.values()){
    const key=t.j*256+t.i
    if(!columns.has(key))columns.set(key,[])
    columns.get(key).push(t)
  }
  const heights=new Map()
  for(const col of columns.values())for(const t of col){
    if(t.step)continue
    const k=t.zone.kind
    let h=heights.get(t.id)??(k==='well'&&t.b===-33?25.16:finishes[k][2])
    for(const q of col)if(q.h>t.h)h=Math.min(h,q.h-t.h-(q.step?3.98:.80))
    heights.set(t.id,h)
  }
  const roof=t=>t&&!t.step?heights.get(t.id):0
  function pier(x,h,z,H,banner){
    layout.block(x,z,.94,.94,H).layer=h
    put(kit.clusteredPier,m.edge,x,h,z,.754,H,.754,silver,0,0,0,113)
    for(const u of [0,H-1.15]){
      put(kit.abacus,m.edge,x,h+u,z,.934,1.16,.934,silver,PI/8,0,0,62)
      put(kit.abacus,m.bronze,x,h+u+.43,z,.96,.185,.96,gold,PI/8,0,0,48)
    }
    if(banner){
      put(kit.pennon,m.plain,x,h+4,z+.82,1.17,9,.84,banner,0,0,0,115)
      put(kit.star,m.bronze,x,h+8,z+1,1,2.2,.33,gold,0,0,0,87)
      put(gem,m.glow,x,h+8,z+1.06,.24,.56,.16,iris,0,0,0,107)
    }
    put(kit.lampBell,m.bronze,x,h+3,z+.91,1,.85,1,gold)
    put(gem,m.glow,x,h+2.63,z+.94,.216,.46,.216,banner?iris:ember,0,0,0,62)
    lanterns.push(V(x,h+2.59,z+1.12))
  }
  for(const t of layout.tiles.values()){
    const {i,j,x,h,z,id,step:s}=t,k=t.zone.kind
    if(s){
      const r=s.angle,slope=Math.atan2(s.h-s.base,s.length)
      put(cube,m.stone,x,h+10,z,bay+.06,.5,bay/cos(slope)+.03,stone,r,-slope,0,116)
      for(const d of sides){
        const a=x+d*s.dz*half,b=z-d*s.dx*half
        box(a,h+4.75,b,.34,15.1,bay+.023,m.stone,stone,r,188)
        put(cube,m.bronze,a,h+4.4,b,.58,.236,bay/cos(slope)+.03,gold,r,-slope,0,54)
        put(gem,m.glow,a-d*s.dz*.42,h+3.2,b+d*s.dx*.42,.17,.43,.17,iris,r)
      }
      put(kit.archivolt,m.edge,x,h+4.4,z,3.55,5.25,.61,silver,r,0,0,67)
      continue
    }
    const [floor,trim]=finishes[k],H=roof(t)
    box(x,h-.409,z,bay+.006,.802,bay+.006,m.stone,slate,0,213)
    put(plane,m.floor,x,h,z,bay,bay,1,floor,0,-PI/2,0,139)
    if(H&&id!==46){
      const top=h+H
      box(x,top+.16,z,bay+.01,.32,bay+.01,m.stone,stone,0,138)
      const rise=Math.min(4,H*.23),angle=i%2?j%2?0:PI/2:j%2?-PI/2:PI
      put(rib,m.edge,x,top-rise,z,1,rise,1,silver,angle,0,0,79)
      if(i%2&&j%2)put(kit.abacus,m.bronze,x+half,top-.48,z-half,.51,.48,.51,gold,PI/8,0,0,65)
      const special=k==='entry'||id===37
      const support=special?Math.abs(i+.5)===2.5&&j%3===1:i%2===0&&j%2===0
      if(support&&k!=='well'&&t.links.some(l=>!l.to.step&&l.to.i>i)&&t.links.some(l=>!l.to.step&&l.to.j>j)){
        pier(x+half,h,z-half,H,special?trim:null)
        if(special&&i>0){
          put(kit.archivolt,m.edge,0,top-15,z-half,18.8,15,1.46,silver,0,0,0,149)
          put(kit.giltRib,m.bronze,0,top-15,z-half,18.56,14.9,1.62,gold,0,0,0,145)
        }
      }
    }
    if(i===t.zone.i&&k!=='sky'&&id!==46){
      put(plane,m.carpet,x,h+.014,z,3.55,bay,1,trim,0,-PI/2,0,111)
      for(const d of sides)box(x+d*1.69,h+.021,z,.052,.015,bay,m.bronze,gold,0,59)
      if(!(j%3))put(kit.star,m.bronze,x,h+.031,z,.71,1.04,.066,gold,0,-PI/2,0,62)
    }
  }
  function face(e,t,r){
    const {x,h,z}=e,H=roof(t),k=t.zone.kind
    if(!H){
      if(!e.other)return
      const p=front(put,x,h,z,r+PI)
      p(kit.ogive,m.glass,0,1.4,.35,2.1,11,.087,silver,0,0,0,160)
      p(kit.tracery,m.edge,0,1.4,.57,2.1,11,.19,slate,0,0,0,129)
      p(kit.archivolt,m.edge,0,1.4,.74,2.1,11,.45,silver,0,0,0,144)
      p(kit.pinnacle,m.edge,3.2,16,0,.99,9,.99,silver,0,0,0,213)
      return
    }
    const p=front(put,x,h,z,r+PI),n=Math.abs(t.i*17+t.j*13+t.id*5)
    const great=k==='well'||k==='entry'
    const books=t.id===37&&t.j===59?Math.abs(t.i)>1:great?n%4!==0:k==='index'||k==='ban'?n%4<3:n%5===1
    if(books){
      const high=Math.min(H-.37,12.4)
      panel(x,h,z,r,high,n)
      Object.assign(layout.block(x-.77*sin(r),z-.77*cos(r),3.22,.48,high),{angle:r,layer:h})
      if(n%7===0){
        const u=n%2?-1.5:1.5
        Object.assign(layout.block(x+cos(r)*u-1.55*sin(r),z-sin(r)*u-1.55*cos(r),.65,.41,5.3),{angle:r,layer:h})
      }
      if(H>24)panel(x,h+high,z,r,high,n+3)
    }else{
      const l=H*.75
      p(kit.ogive,k==='ban'?m.ruby:m.glass,0,1.48,.33,2.49,l,.06,silver,0,0,0,112)
      p(kit.tracery,m.edge,0,1.48,.411,2.49,l,.16,slate,0,0,0,63)
      p(kit.archivolt,m.edge,0,1.48,.52,2.51,l,.42,silver,0,0,0,68)
      p(kit.giltRib,m.bronze,0,1.48,.65,2.51,l,.28,gold,0,0,0,34)
      p(cube,m.trim,0,1.36,.35,5.89,.245,.73,silver)
    }
    p(kit.clusteredPier,m.edge,-3.49,0,.34,.386,H,.38,silver,0,0,0,76)
    p(cube,m.bronze,0,H-.47,.5,7.62,.194,.55,gold,0,0,0,80)
  }
  for(const e of layout.walls){
    const {x,h,z,angle:r,cell:t,other:q,nx,nz}=e
    if(t.step||e.port)continue
    const rim=t.zone.kind==='well'&&Math.abs(t.i+nx)<=4&&Math.abs(t.j-nz-33)<=4
    if(!q&&(rim||!roof(t))){
      e.open='sky'
      put(fence,m.bronze,x,h,z,1,1,1,gold,r,0,0,85)
      for(const v of [.084,1.034])box(x,h+v,z,7.61,.178,.335,m.edge,silver,r,149)
      put(kit.abacus,m.edge,x+3.61*nz,h,z-3.61*nx,.33,1.19,.33,silver,PI/8,0,0,118)
      if(rim){
        box(x,h-.86,z,7.61,1.56,.66,m.edge,slate,r,162)
        box(x,h-.49,z,7.64,.184,.79,m.bronze,gold,r,152)
        const H=roof(t),u=nx?t.j-33:t.i
        // A single three-bay opening frames the rotating rings at eye level.
        if(!u){
          put(kit.archivolt,m.edge,x,h+H-10,z,11.28,9.72,1.04,silver,r,0,0,168)
          put(kit.giltRib,m.bronze,x,h+H-10,z,11.16,9.61,1.28,gold,r,0,0,168)
        }
        if(Math.abs(u)<=1){
          if(Math.abs(u+(nx?nx:nz)*.5)>1)put(kit.clusteredPier,m.edge,x+3.8*nz,h,z-3.8*nx,.44,H,.44,silver,0,0,0,146)
          continue
        }
        put(kit.clusteredPier,m.edge,x+3.8*nz,h,z-3.8*nx,.44,H,.44,silver,0,0,0,146)
        put(kit.archivolt,m.edge,x,h+H-7,z,3.65,6.49,.61,silver,r,0,0,134)
        put(gem,m.glow,x,h+H-2.2,z,.32,.91,.32,iris,0,0,0,131)
      }
      continue
    }
    const H=Math.max(roof(t),roof(q))
    box(x,h+H/2,z,7.615,H+.04,.61,m.stone,stone,r,258)
    face(e,t,r)
    if(q)face(e,q,r+PI)
    if(!q&&columns.get(t.i+t.j*256).length===1){
      box(x,h/2-9,z,7.613,h+18,.61,m.stone,slate,r,230)
      put(kit.pinnacle,m.edge,x+3.5*nz,h+H,z-3.5*nx,.72,6,.72,silver,r,0,0,209)
    }
  }
  for(const e of [...layout.arches,...layout.walls.filter(e=>e.port)]){
    const {x,h,z,angle:r,cell:t,other:q,gate,port}=e,H=Math.max(roof(t),roof(q),9)
    const p=front(put,x,h,z,r)
    if(e.stair)continue
    for(const d of sides){
      p(cube,m.stone,d*3.18,3,0,1.38,6,.68,stone)
      p(kit.clusteredPier,m.edge,d*3.13,0,0,.568,6.2,.78,silver)
      for(const v of [-1,1])p(gem,m.glow,d*3.13,3,v*.83,.19,.567,.19,port||gate?ice:iris)
    }
    p(cube,m.stone,0,(H+6)/2,0,7.64,H-6,.61,stone,0,0,0,246)
    p(kit.archivolt,m.edge,0,3.77,0,2.736,4.36,1.01,silver)
    p(kit.giltRib,m.bronze,0,3.77,0,2.71,4.33,1.29,gold)
    if(port){
      p(cube,m.plain,0,3,.22,5.42,6,.4,oak)
      p(ring,m.glow,0,3,-.12,1.73,1.73,.86,ice)
      p(kit.moon,m.bronze,0,3,-.22,1.28,1.28,.38,gold)
    }
  }
  // Fill the triangular view over the first tread, including the high nave.
  for(const t of layout.tiles.values())if(!t.step)for(const {to:q} of t.links){
    if(!q.step)continue
    const r=Math.atan2(q.x-t.x,q.z-t.z),H=roof(t),x=(q.x+t.x)/2,z=(q.z+t.z)/2
    if(H>8)box(x,t.h+(H+8)/2,z,7.62,H-8,.36,m.stone,stone,r,185)
    put(kit.archivolt,m.edge,x,t.h+4.28,z,3.41,4.78,.94,silver,r,0,0,156)
    put(kit.giltRib,m.bronze,x,t.h+4.28,z,3.4,4.77,1.07,gold,r,0,0,143)
    if(H>15){
      put(kit.star,m.bronze,x,t.h+12,z,1.82,2.75,1.25,gold,r,0,0,158)
      put(gem,m.glow,x,t.h+12,z,.43,.92,.77,iris,r,0,0,149)
    }
  }
  // Pendant lanterns at the readers’ tables and along the ceremonial aisle.
  for(const id of [0,2,3,11,37,73,14,54,29,105,106,25,42,38,39,40]){
    const t=layout.zones.get(id).center,H=roof(t),D=id===14?13.5:id===37?10.5:9.5
    for(const d of sides){
      const x=t.x+d*D,h=t.h+Math.min(H-4.3,id===14?9.6:6.96),z=t.z-2
      const p=front(put,x,h,z)
      const drop=t.h+H-h
      p(drum,m.bronze,0,drop*.5,0,.053,drop,.053,gold)
      p(gem,m.glow,0,0,0,.633,1.68,.633,iris)
      for(const s of sides){
        p(kit.lampBell,m.bronze,0,s*1.06,0,1.87,1.48,1.87,gold,0,s===1?0:PI)
        p(ring,m.bronze,0,s*.88,0,.81,.81,2.84,gold,0,PI/2)
      }
      for(let n=0;n<6;n++)p(drum,m.bronze,.72*sin(n*PI/3),0,.72*cos(n*PI/3),.045,1.76,.045,gold)
      p(gem,m.glow,0,-2.06,0,.144,.46,.144,ember)
      lanterns.push(V(x,h-1.3,z))
    }
  }
  // The chained frontispiece hangs in the line of the ascending reader.
  for(const d of sides){
    const r=-d*.25,z=-848
    box(d*4.03,105,z,8.65,11,.56,m.plain,oak,r,179)
    box(d*4.03,105,z+.46,8.17,10.46,.375,m.plain,0xffedba,r,173)
    for(let j=0;j<10;j++)box(d*4.03,101.1+j*.57,z+.66,5.83,.108,.079,m.bronze,oak,r,104)
    put(kit.star,m.bronze,d*4.03,108,z+.71,1.34,1.44,.17,gold,r,0,0,150)
    const leaf=front(put,d*4.03,105,z,r)
    for(const u of sides){
      leaf(cube,m.bronze,u*3.78,0,.68,.135,10,.08,gold,0,0,0,153)
      leaf(cube,m.bronze,0,u*4.83,.68,7.64,.135,.08,gold,0,0,0,153)
      leaf(kit.trefoil,m.bronze,u*3.15,3.28,.76,.42,.96,.2,gold,0,0,0,119)
    }
    leaf(ring,m.glow,0,3,.79,1.36,1.36,1,ember,0,0,0,132)
    put(drum,m.bronze,d*6.98,113.6,z+1,.12,7.2,.082,gold,0,0,0,150)
  }
  put(ring,m.bronze,0,105,-848,11.04,11.04,6,gold,0,0,0,154)
  put(gem,m.glow,0,98,-846,.87,2.41,.87,iris,0,0,0,145)
  put(drum,m.bronze,0,103,-846,.136,9.71,.136,gold,0,0,0,145)
  for(let i=0;i<32;i++){
    const a=i*PI/16
    put(kit.star,m.bronze,11.1*sin(a),105+11.1*cos(a),-847.8,.32,i%4?.59:1.41,.73,gold,0,0,-a,163)
  }
  // Torn gilt leaves spiral out of the censored volume above the throne.
  const throne=layout.zones.get(37)
  const pages=front(put,0,throne.h,throne.z-40)
  for(let i=0;i<44;i++){
    const a=i*.43,r=3+i*.32,h=9+i*.25
    pages(cube,m.plain,r*cos(a),h,r*sin(a),1.41,1.97,.069,i%4===0?0x612044:0xecc99b,a+.4,.58,-a,123)
    pages(kit.star,m.bronze,r*cos(a),h,r*sin(a),.55,.83,2.7,gold,a+.4,.58,-a,117)
  }
  for(const d of sides){
    pages(kit.pennon,m.plain,d*11.4,3,-15.69,2.24,17,1.4,0x6f1336)
    pages(kit.sun,m.bronze,d*11.4,11,-15.26,1.8,2.74,.67,gold)
  }
  pages(ring,m.bronze,0,11,-14.67,8.89,8.89,3,gold)
  pages(kit.crownMark,m.bronze,0,13,-13.83,4.9,6.12,.57,gold)
  pages(gem,m.glow,0,14,-13.08,.89,2.24,.81,iris)
  for(const id of [68,93,104,37,46,14,73]){
    const {x,h,z}=layout.zones.get(id)
    for(const r of [4.78,5.11,8.34])put(ring,m.bronze,x,h+.057,z,r,r,.35,gold,0,-PI/2,0,94)
    for(let i=0;i<16;i++){
      const a=i*PI/8
      put(kit.star,m.bronze,x+6.77*sin(a),h+.064,z+6.77*cos(a),.57,i%4?.81:1.81,.125,gold,a,-PI/2,0,67)
    }
  }
  for(const id of [0,4,5,15,21,27,31,34,35,43,44,48,49,55,56,60,61,67,68]){
    const {x,h,z}=layout.zones.get(id)
    put(kit.star,m.bronze,x,h+.055,z,1.23,1.23,.1,gold,0,-PI/2)
    put(ring,m.glow,x,h+.04,z,1.44,1.44,.45,[4,34,48,60].includes(id)?iris:ember,0,-PI/2)
  }
  const dome=layout.zones.get(68)
  for(let i=0;i<8;i++){
    const a=i*PI/4,u=Math.round(4.5*sin(a)-.5)+.5,v=Math.round(4.5*cos(a)-.5)+.5
    const x=dome.x+u*bay,z=dome.z+v*bay,h=dome.h
    pier(x,h,z,17,0x302d6c)
    put(kit.pinnacle,m.edge,x,h+17,z,1.11,7.41,1.11,silver,0,0,0,209)
    const len=Math.hypot(u,v)*bay,r=Math.atan2(-v,u)
    put(kit.flyer,m.edge,x,h+16,z,len,19,1.19,silver,r+PI,0,0,152)
    put(kit.flyerCap,m.bronze,x,h+16,z,len,19,1.28,gold,r+PI,0,0,154)
    put(ring,m.bronze,dome.x,h+33,dome.z,7.65,7.65,2.6,gold,a,PI/4,0,184)
  }
  put(gem,m.glow,dome.x,dome.h+33,dome.z,1.69,5.18,1.69,iris,0,0,0,179)
}

function shortcuts({scene,layout,kit,put,cube,m,drum,ring,lanterns}){
  const {actor,finish}=mechanisms({scene,moving,place})
  for(const [k,g] of layout.survey.devices.entries()){
    const {x,z,h,angle:r}=g.edge,a=g.trigger
    const slide=k===0||k===1||k===6
    const grate=actor(g.name,x,h,z,r,g,97,1.37,(matrix,t)=>{
      const u=fade(t,0,1)
      return matrix.makeTranslation(slide?5.56*u:0,slide?0:6.61*u,0)
    })
    if(slide)put(cube,m.bronze,x+2.78*cos(r),h+5.94,z-2.78*sin(r),11,.143,.74,gold,r)
    for(const d of sides){
      grate(cube,m.plain,d*2.46,2.95,0,.21,5.9,.42,oak)
      for(const y of [.31,5.61])grate(drum,m.bronze,d*2.23,y,0,.312,.53,.312,gold,0,0,PI/2)
    }
    const count=[14,5,7,9,6,15,10][k]
    for(let n=0;n<count;n++){
      const u=(n+.5)/count
      if(!k){
        grate(cube,m.bronze,0,u*5.89,0,1.76,.083,.28,gold)
        if(n%3===1)for(const d of sides){
          grate(cube,m.plain,1.68*d,u*5.89,0,1.56,.126,.47,oak)
          for(let b=0;b<6;b++)grate(cube,m.plain,(1.09+b*.23)*d,u*5.89+.51,0,.213,.87-.051*b,.33,[0xab4259,0xac7d4b,0x655285][b%3])
        }
      }else if(k===4)grate(cube,m.bronze,(u-.5)*5,3,0,.117,6,.22,gold)
      else grate(cube,k===5?m.plain:m.bronze,0,u*5.89,0,4.97,k===5?.38:.104,.34,k===5?0x761e48:gold)
      if([1,3,6].includes(k))for(let j=0;j<12;j++){
        grate(cube,m.plain,(j-5.5)*.393,u*5.89+2.4/count,0,.36,4/count,.28,[oak,slate,0x813459][(j+n)%3])
      }
    }
    if(!k)for(const d of sides){
      grate(cube,m.bronze,.89*d,2.96,0,.139,5.92,.32,gold)
      for(const y of [.56,4.69])grate(kit.giltRib,m.bronze,1.68*d,y,0,.69,.98,.66,gold)
    }
    for(const d of sides)grate(kit.star,m.glow,0,3,d*.25,.81,1.08,.19,iris,0,d===1?0:PI)
    const X=a.x+2.35,Z=a.z-2.35
    layout.block(X,Z,.82,.82,2.64).layer=a.h
    put(kit.clusteredPier,m.edge,X,a.h,Z,.55,1.44,.55,silver)
    put(kit.abacus,m.bronze,X,a.h+1.21,Z,.76,.29,.76,gold)
    put(ring,m.bronze,X,a.h+1.63,Z,.72,.72,.83,gold)
    put(ring,m.glow,a.x,a.h+.042,a.z,1.54,1.54,.73,ice,0,-PI/2)
    lanterns.push(V(X,a.h+2,Z+.83))
    const lock=actor(g.name,X,a.h+1.62,Z+.21,0,g,59,.65,(mat,t)=>mat.makeRotationZ(.94-1.88*fade(t,0,1)))
    lock(cube,m.bronze,0,.48,0,.123,1.13,.12,gold)
    lock(kit.garnet,m.glow,0,.94,0,.21,.51,.23,ice)
  }
  return finish()
}

export function buildDistrict(parts){
  const {layout,flight,put,box,stage}=parts
  // Keep both real crowns and the stepped garden above the archive.
  const visible=(x,y,z)=>y>287||Math.abs(x)>346&&z< -830
  skyline({...parts,layout:layout.avenue,underground:true,
    put:(g,m,x,y,z,...args)=>visible(x,y,z)&&put(g,m,x,y,z,...args),
    box:(x,y,z,...args)=>visible(x,y,z)&&box(x,y,z,...args)})
  shell(parts)
  for(const s of layout.steps)flight(s)
  const orbit=buildOrrery(parts),move=shortcuts(parts)
  furnishArchive(parts)
  return (dt,pos)=>{move(dt,pos,stage.value);orbit(dt,pos)}
}
