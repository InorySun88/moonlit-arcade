import * as T from './vendor/three.js'
import {PI,V,grid,join,cos,sin} from './geometry.js'

const bay=7.6,half=3.8,sides=[-1,1]
const bronze=0xbf8c49,pewter=0xc2d5df,lead=0x393a4d,basalt=0x343649
const honey=new T.Color(3.19,1.43,.291),frost=new T.Color(.23,1.05,1.74)
const styles={
  west:{spring:8.7,stone:0x9996a6,floor:0xa69db1,rib:0xe5d9cd,accent:0x84253c},
  court:{stone:0x9296ad,floor:0xa2bbca,rib:0xd9e0ec,accent:0x505976},
  bell:{spring:17.8,stone:0x727088,floor:0x827487,rib:0xccbba7,accent:0x5c3035},
  east:{spring:12.6,stone:0x9aaebf,floor:0xc1d4df,rib:0xe1efff,accent:0x36658b},
  water:{spring:6.6,stone:0x617688,floor:0x729095,rib:0x9ebec2,accent:0x267183},
  sacristy:{spring:7.8,stone:0x947e81,floor:0xbda9a4,rib:0xcab89f,accent:0x561f33},
  apse:{spring:15.6,stone:0xa198ae,floor:0xb9b1c5,rib:0xe1dbd7,accent:0x842339},
  roof:{stone:0x626179,floor:0x7a8599,rib:0xc1cbde,accent:0x443c60},
  gallery:{stone:0x91869a,floor:0xaeafc3,rib:0xbdbdd2,accent:0x653552}
}
const ours=t=>styles[t.zone.kind]

// A quarter of a pointed groin. The diagonal from the clustered pier
// to the vault boss carries a lower, V-shaped stone rib.
function groin(){
  const profile=u=>Math.sqrt(u*(1.48-.48*u))
  const skin=grid(5,5,(u,v)=>[bay*(u-.5),profile(Math.max(u,v)),bay*(v-.5)])
  const rib=grid(9,2,(u,v)=>{
    const t=u*u,d=(v-.5)*.44,a=bay*(t-.5)
    return [a+d,profile(t)-.093+Math.abs(d)*.56,a-d]
  })
  return {skin,rib}
}

export function buildWings({layout,kit,m,put,box,cube,plane,lanterns}){
  const {skin,rib}=groin()
  const shard=new T.OctahedronGeometry()
  const fence=join(Array.from({length:13},(_,i)=>new T.BoxGeometry(.055,.88,.072).translate(.55*(i-6),.548,0)))
  const grate=join(Array.from({length:24},(_,i)=>new T.BoxGeometry(.88,.052,.059).translate(0,0,bay*(i-11.5)/24)))
  function face({x,h,z,angle},side=1){
    const r=side<0?angle+PI:angle,c=cos(r),s=sin(r)
    return (g,mat,u,y,v,w,H,d,tint,range=79,rot=0,rx=0,rz=0)=>
      put(g,mat,x+c*u+s*v,h+y,z-s*u+c*v,w,H,d,tint,r+rot,rx,rz,range)
  }

  function lamp(x,y,z,cold=false){
    put(shard,m.glow,x,y,z,.206,.372,.206,cold?frost:honey,0,0,0,91)
    put(kit.lampBell,m.bronze,x,y+.243,z,.842,.76,.842,bronze,0,0,0,32)
    put(kit.lampBell,m.bronze,x,y-.25,z,.701,.67,.701,bronze,0,PI,0,32)
    if(!cold)lanterns.push(V(x,y,z))
  }

  function pier(t,H){
    const {i,j,x,z,h,id}=t
    const adj=t.links.filter(e=>e.to.id===id&&!e.to.step)
    const east=adj.find(e=>e.to.i===i+1)
    if(!east||!adj.some(e=>e.to.j===j+1)||!east.to.links.some(e=>e.to.id===id&&e.to.j===j+1&&!e.to.step))return
    const {rib,accent}=ours(t),a=x+half,b=z-half
    layout.block(a,b,.739,.739,H).layer=h
    put(kit.clusteredPier,m.edge,a,h,b,.585,H,.585,rib,0,0,0,123)
    for(const level of [0,H-.87]){
      put(kit.abacus,m.edge,a,h+level,b,.736,.89,.736,rib,PI/8,0,0,66)
      put(kit.abacus,m.bronze,a,h+level+.26,b,.787,.159,.787,bronze,PI/8,0,0,48)
    }
    box(a,h+H-.056,b,1.67,.288,1.67,m.trim,rib,0,65)
    if(t.zone.kind==='bell'||t.zone.kind==='apse'){
      for(const d of sides){
        put(kit.cornerShaft,m.bronze,a+d*.482,h+.82,b,.117,H-1.6,.117,bronze,0,0,0,45)
        put(kit.pennon,m.plain,a,h+H*.477,b+d*.65,.665,H*.394,.73,accent,d===1?0:PI,0,0,89)
      }
    }
    box(a,h+2.18,b+.705,.145,.128,.65,m.bronze,bronze,0,52)
    lamp(a,h+2.49,b+.89,t.zone.kind==='water')
  }

  // The same pier grid continues around the reentrant corners of a room.
  const rows=new Map(),heights=new Map()
  for(const t of layout.tiles.values()){
    const k=t.j*256+t.i
    if(!rows.has(k))rows.set(k,[])
    rows.get(k).push(t)
  }
  for(const col of rows.values())for(const t of col){
    const s=ours(t)
    if(!s?.spring||t.step)continue
    // Under the wash apron there is a single high chamber with daylight
    // entering at the shaft. The bridge over the apse has no roof.
    if(t.id===98)continue
    let H=heights.get(t.id)??([87,22].includes(t.id)?21.16:s.spring+3.64)
    for(const q of col)if(q.h>t.h)H=Math.min(H,q.h-t.h-(q.step?3.98:1.25))
    heights.set(t.id,H)
  }
  const ceiling=t=>t&&!t.step?heights.get(t.id)||0:0
  function vault(t){
    const {x,h,z,i,j}=t,style=ours(t),H=ceiling(t)
    const rise=Math.min(H*.247,3.64),spring=H-rise
    const r=i%2===0?(j%2===0?-PI/2:PI):(j%2===0?0:PI/2)
    put(skin,m.stone,x,h+spring,z,1.001,rise,1.001,style.stone,r,0,0,78)
    put(rib,m.edge,x,h+spring,z,1,rise,1,style.rib,r,0,0,51)
    box(x,h+H+.185,z,bay,.366,bay,m.edge,lead,0,163)
    if(i%2===0&&j%2===0)pier(t,spring)
    if(i%2&&j%2){
      put(kit.sun,m.bronze,x+half,h+H-.336,z-half,.85,1,.72,bronze,0,PI/2,0,47)
      put(shard,m.glow,x+half,h+H-.43,z-half,.138,.265,.138,honey,0,0,0,48)
    }
  }

  // The statue terrace keeps its centre aisle, but its south arch is one
  // bay east. Shift the last two bays together, including both trim lines.
  const terraceStrip=width=>grid(1,1,(u,v)=>[(u-.5)*width+(1-v)*half,(v-.5)*bay,0])
  const terracePaving=terraceStrip(3.29),terraceTrim=terraceStrip(.073)

  function pavement(t){
    const {x,h,z}=t,style=ours(t)
    if(t.zone.kind==='water'&&t.i===t.zone.i){
      // A recessed runnel goes beneath iron gratings, flush with the paving.
      for(const s of sides){
        box(x+s*2.108,h-.413,z,3.384,.81,bay,m.stone,basalt,0,157)
        put(plane,m.floor,x+s*2.108,h,z,3.384,bay,1,style.floor,0,-PI/2,0,146)
        box(x+s*.49,h-.01,z,.187,.052,bay,m.bronze,bronze,0,62)
      }
      put(plane,m.tide,x,h-.127,z,.89,bay,1,0x1c7588,0,-PI/2,0,146)
      put(grate,m.bronze,x,h-.007,z,1,1,1,bronze,0,0,0,36)
    }else{
      box(x,h-.413,z,bay,.81,bay,m.stone,basalt,0,181)
      put(plane,m.floor,x,h,z,bay,bay,1,style.floor,0,-PI/2,0,167)
    }
    if(ceiling(t))vault(t)
    // The pilgrim's way runs along the axis, not along the paving joints.
    const {kind}=t.zone
    if(t.i===t.zone.i&&kind!=='water'&&kind!=='sacristy'){
      if(t.id===66&&(t.j===51||t.j===52)){
        const start=x+(52-t.j)*half
        put(terracePaving,m.edge,start,h+.011,z,1,1,1,lead,0,-PI/2,0,118)
        for(const s of sides)put(terraceTrim,m.bronze,start+s*1.594,h+.025,z,1,1,1,bronze,0,-PI/2,0,74)
        if(t.j%2===0)put(kit.sun,m.bronze,start+half*.5,h+.037,z,.79,1.524,.113,bronze,0,-PI/2,0,52)
        return
      }
      const crimson=kind==='apse'||kind==='bell'
      put(plane,crimson?m.carpet:m.edge,x,h+.011,z,crimson?3.83:3.29,bay,1,crimson?0xb83d4a:lead,0,-PI/2,0,118)
      for(const s of sides)box(x+s*1.594,h+.019,z,.073,.012,bay,m.bronze,bronze,0,74)
      if(t.j%2===0)put(kit.sun,m.bronze,x,h+.037,z,.79,1.524,.113,bronze,0,-PI/2,0,52)
    }
  }

  // The upper wash apron and the lower conduit share a single open shaft.
  const shaft=(i,j)=>i>=21&&i<=23&&j>=16&&j<=21
  const facingWell=({cell:t,nx,nz})=>shaft(t.i+nx,t.j-nz)
  function rail(e){
    const {cell:t,x,h,z,nx,nz}=e,p=face(e),style=ours(t)
    const cloister=t.zone.kind==='court',n=Math.abs(t.i+3*t.j)
    e.open='sky'
    p(cube,m.edge,0,.089,0,7.61,.176,.297,lead,174)
    p(cube,m.edge,0,1.006,0,7.61,.163,.277,style.rib,156)
    p(fence,m.bronze,0,0,0,1,1,1,bronze,84)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*3.65,0,0,.169,1.124,.171,style.rib)
      p(kit.pinnacle,m.bronze,s*3.65,1.115,0,.149,.38,.158,bronze,43)
    }
    p(kit.escutcheon,m.bronze,0,.207,.148,.351,.759,.29,bronze,54)
    p(kit.sun,m.glow,0,.625,-.15,.183,.299,.072,honey,52)
    if(n%4===0)lamp(x,h+1.39,z,t.zone.kind==='water')
    if(cloister){
      p(kit.spandrel,m.stone,0,4.56,.345,3.19,5.4,.69,style.stone,183)
      p(kit.archivolt,m.edge,0,4.56,.483,3.15,5.4,.964,style.rib,146)
      p(kit.giltRib,m.bronze,0,4.56,-.487,3.15,5.4,.019,bronze,54)
      for(const s of sides)p(kit.clusteredPier,m.edge,s*3.497,0,0,.434,8.01,.45,style.rib,148)
      p(cube,m.trim,0,10.41,0,7.63,.35,1.134,style.rib,172)
      p(cube,m.edge,0,10.75,0,7.64,.39,1.348,lead,173)
      p(kit.pinnacle,m.edge,3.49,10.93,0,.671,3.86,.67,style.rib,229)
    }
    if(!cloister&&!facingWell(e)&&!e.other){
      p(cube,m.edge,0,.029,-.69,bay,.064,1.12,lead,114)
      p(cube,m.bronze,0,.071,-1.194,bay,.052,.088,bronze,73)
      if(n%3===1){
        const height=t.zone.kind==='roof'?8.68:5.21
        p(kit.clusteredPier,m.edge,0,-.69,.337,.513,height+.69,.563,style.rib,195)
        p(kit.abacus,m.bronze,0,height-.57,.337,.656,.631,.656,bronze,67)
        p(kit.pinnacle,m.edge,0,height,.337,.749,height*.72,.749,lead,189)
        p(kit.pennon,m.plain,0,height*.25,-.329,.76,height*.59,.743,0x84253c,104,PI)
        p(kit.sun,m.bronze,0,height*.572,-.449,.422,.881,.381,bronze,62)
      }
    }
    if(facingWell(e)){
      p(cube,m.stone,0,-.79,-.295,7.618,1.582,.59,style.stone,146)
      if(t.id===87&&nz===-1&&t.j===15)p(plane,m.tide,0,-.79,3*bay,bay,bay*6,1,0x164874,152,0,-PI/2)
    }
    // The projecting ribs below the outdoor gallery return to its piers.
    if(!cloister&&!facingWell(e)&&n%3===0&&!rows.has((t.j-nz)*256+t.i+nx)){
      p(kit.counterfort,m.stone,0,-28,.07,.891,27.86,2.48,style.stone,254)
      p(kit.flyer,m.edge,.29,-7.81,1.48,6.23,6.95,.58,style.rib,169,PI/2)
      p(kit.flyerCap,m.edge,.31,-7.81,1.48,6.23,6.95,.62,lead,118,PI/2)
    }
  }

  // A carved blind bay on internal walls, leaded glass at the perimeter.
  function reveal(e,t,side,H){
    const p=face(e,side),style=ours(t),kind=t.zone.kind
    const n=Math.abs(t.i*7+t.j*3+11*t.id)
    const high=H>14,wet=kind==='water',red=kind==='sacristy'||kind==='apse'
    const double=kind==='west'||wet
    const glow=!e.other&&(n%4!==1||kind==='east')
    const y=wet?2.19:high?2.67:1.49,w=double?1.11:2.24,l=(H-y)*(high?.77:.71)
    p(cube,m.trim,0,.53,.292,7.623,.943,.191,style.accent)
    p(cube,m.edge,0,1.041,.384,7.631,.148,.182,style.rib)
    p(cube,m.trim,0,H*.788,.344,7.645,.459,.453,style.rib,104)
    for(const s of double?sides:[0]){
      const a=s*1.37
      p(kit.ogive,glow?(red?m.ruby:m.glass):m.plain,a,y,.331,w,l,.049,glow?pewter:style.accent,89)
      p(kit.archivolt,m.edge,a,y,.545,w,l,.261,style.rib,72)
      p(kit.giltRib,m.bronze,a,y,.566,w,l,.047,bronze,36)
      if(!wet)p(kind==='bell'||red?kit.regalLight:kit.tracery,m.edge,a,y,.426,w,l,.088,basalt,55)
      else for(const d of [-1,0,1])p(cube,m.bronze,a+.526*d,y+l*.304,.461,.054,l*.615,.091,bronze,42)
      if(!glow&&!wet)p(kit.sun,m.bronze,a,y+l*.355,.469,w*.349,l*.228,.179,bronze,61)
    }
    p(cube,m.edge,0,y-.046,.35,5.347,.185,.583,style.rib,87)
    p(kit.clusteredPier,m.edge,-3.429,0,.304,.34,H*.8,.354,style.rib,92)
    p(kit.abacus,m.bronze,-3.429,H*.778-.32,.304,.457,.336,.477,bronze,43)
    if(high&&n%3===0){
      for(const s of sides){
        p(kit.pennon,m.plain,s*2.66,H*.263,.684,.578,H*.513,.85,style.accent,88)
        p(kit.star,m.bronze,s*2.66,H*.482,.824,.448,.631,.78,bronze,54)
      }
    }
    if(n%3===0){
      const d=side*.74
      p(cube,m.bronze,-3.43,2.029,.578,.117,.138,.503,bronze,48)
      lamp(e.x+d*e.nx-side*3.43*e.nz,t.h+2.381,e.z+d*e.nz+side*3.43*e.nx,wet)
    }
  }

  function wall(e){
    const {x,z,angle:r,h,cell:t,other:q}=e
    if(t.step)return
    if(!q&&(!ceiling(t)||facingWell(e))){rail(e);return}
    if(!ceiling(t)&&!ceiling(q)){rail(e);return}
    const style=ours(t),H=Math.max(ceiling(t),ceiling(q))+.392
    box(x,h+H/2-.092,z,7.607,H+.182,.58,m.stone,style.stone,r,254)
    reveal(e,t,-1,ceiling(t)||H)
    if(q)reveal(e,q,1,ceiling(q)||H)
    if(!q&&h>25&&!rows.has((t.j-e.nz)*256+t.i+e.nx)){
      const p=face(e)
      p(cube,m.edge,0,H-.56,0,7.66,.663,1.04,style.rib,178)
      p(kit.clusteredPier,m.edge,-3.38,0,.31,.473,H,.493,style.rib,231)
      p(kit.ogive,m.glass,0,1.57,.33,2.08,H*.693,.047,pewter,125)
      p(kit.tracery,m.edge,0,1.57,.58,2.08,H*.693,.199,lead,87)
      p(kit.pinnacle,m.edge,-3.38,H-.46,.31,.69,5.416,.69,lead,228)
    }
  }

  function passage(e){
    const {cell:t,other:q,nx,nz,h,x,z}=e,p=face(e)
    const {stone,rib}=ours(t)
    const H=Math.max(ceiling(t),ceiling(q))+.386
    if(e.stair){
      if(H>7)p(cube,m.stone,0,(H+7)*.5,0,7.62,H-7,.48,stone,165)
      return
    }
    const peak=H>13?10.2:7.7,lintel=peak*1.058
    if(H>lintel)p(cube,m.stone,0,(H+lintel)*.5,0,7.63,H-lintel,.68,stone,196)
    p(kit.spandrel,m.stone,0,0,.352,3.17,peak,.704,stone,156)
    p(kit.archivolt,m.edge,0,0,.594,2.715,peak,1.19,rib,147)
    if(!ceiling(t)||!ceiling(q)){
      p(cube,m.trim,0,lintel+.27,0,7.67,.68,1.27,rib,180)
      for(const s of sides){
        p(kit.clusteredPier,m.edge,s*3.32,0,0,.665,peak+2.72,.678,rib,228)
        p(kit.pinnacle,m.edge,s*3.32,peak+2.48,0,.86,6.44,.86,lead,226)
        p(kit.lancetHood,m.edge,0,lintel+.61,.796*s,3.712,3.866,.49,rib,164,s>0?0:PI)
        p(kit.sun,m.glow,0,lintel+1.1,s*.87,.74,1.18,.51,honey,114)
      }
    }
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*3.146,0,0,.607,peak*.55,.593,rib,125)
      p(kit.abacus,m.edge,s*3.146,0,0,.63,.761,.634,basalt,74)
      p(kit.abacus,m.bronze,s*3.146,peak*.475,0,.651,.393,.667,bronze,65)
      p(kit.giltRib,m.bronze,0,0,.623*s,2.802,peak,.054,bronze,61,s>0?0:PI)
      for(const f of sides){
        p(cube,m.bronze,s*3.146,2.105,f*.68,.114,.125,.419,bronze,45)
        lamp(x+s*3.146*nz+f*.86*nx,h+2.481,z-s*3.146*nx+f*.86*nz)
      }
    }
  }

  // Dry landings turn under open ramps. Conduit stairs instead run in a
  // covered brick chase, with the soffit following the pitch of the treads.
  function stairBay(t){
    const {step:s,x,h,z}=t,r=s.angle
    if(s.base>10)return
    const slope=Math.atan2(s.h-s.base,s.length)
    put(cube,m.stone,x,h+7.4,z,7.69,.603,bay/cos(slope)+.05,styles.water.stone,r,-slope,0,166)
    for(const k of sides){
      const a=x+k*s.dz*half,b=z-k*s.dx*half
      box(a,h+3.6,b,.48,12.44,7.606,m.stone,styles.water.stone,r,159)
      put(cube,m.edge,a,h+5.39,b,.715,.423,bay/cos(slope)+.05,pewter,r,-slope,0,66)
    }
    if((t.i+t.j)%2===0){
      box(x,h+5.47,z,bay,.54,.604,m.trim,pewter,r,76)
      lamp(x+3.31*s.dz,h+2.97,z-3.31*s.dx)
    }
  }

  // Retaining masonry descends to the rock only on unoccupied columns.
  // Keep the full chasm between a bridge soffit and the walk beneath it.
  box(0,-9,-563,1100,12,780,m.stone,basalt,0,1100)
  const court=layout.zones.get(71)
  put(plane,m.tide,court.x+bay,court.h-1.146,court.z-6*bay,3.01*bay,9.01*bay,1,0x245581,0,-PI/2,0,176)
  // Both lookouts have an engraved setting-out circle. The western
  // buttresses end at the break, while the eastern pair carry tall needles.
  const dial=new T.RingGeometry(.973,1,72)
  for(const id of [24,66]){
    const {x,h,z}=layout.zones.get(id),east=id===66
    for(const r of [5.88,6.39,9.21])put(dial,m.bronze,x,h+.04,z,r,r,1,bronze,0,-PI/2,0,84)
    for(let j=0;j<16;j++){
      const a=j*PI/8,len=j%4?.68:2.79
      put(kit.sun,m.bronze,x+7.758*sin(a),h+.058,z+7.758*cos(a),.55,len,.036,bronze,a,-PI/2,0,79)
    }
    for(const s of sides){
      const a=x+1.5*bay*s,b=z-half,H=east?21.71:s>0?9.3:14.73
      layout.block(a,b,1.51,1.51,H).layer=h
      put(kit.clusteredPier,m.edge,a,h,b,1.21,H,1.21,pewter,0,0,0,286)
      for(const y of [h,h+H-1.239]){
        put(kit.abacus,m.edge,a,y,b,1.48,1.24,1.48,pewter,PI/8,0,0,135)
        put(kit.abacus,m.bronze,a,y+.61,b,1.51,.194,1.51,bronze,PI/8,0,0,91)
      }
      put(kit.flyer,m.edge,a,h+4.25,b+.53,5.88,H-4.61,1.06,pewter,s>0?PI:0,0,0,191)
      put(kit.pennon,m.plain,a,h+2.731,b+1.33,1.36,H*.48,1.71,east?0x3b507d:0x8a1c3d,0,0,0,149)
      put(kit.sun,m.bronze,a,h+2.731+H*.25,b+1.568,.73,1.61,.81,bronze,0,0,0,118)
      if(east)put(kit.pinnacle,m.edge,a,h+H,b,1.45,16.3,1.45,pewter,0,0,0,274)
    }
  }
  for(const t of layout.tiles.values()){
    if(!ours(t))continue
    if(t.step)stairBay(t)
    else{
      pavement(t)
      for(const {to:q} of t.links)if(q.step&&q.id===t.id&&ceiling(t)>7){
        const H=ceiling(t)+.38,r=Math.atan2(q.x-t.x,q.z-t.z)
        const x=(t.x+q.x)/2,z=(t.z+q.z)/2
        box(x,t.h+(H+7)/2,z,7.61,H-7,.52,m.stone,ours(t).stone,r,142)
        put(kit.archivolt,m.edge,x,t.h,z,3.58,7.89,.932,ours(t).rib,r,0,0,128)
        box(x,t.h+7.77,z,7.64,.389,1.114,m.trim,ours(t).rib,r,103)
        put(kit.sun,m.glow,x-sin(r)*.61,t.h+7.84,z-cos(r)*.61,.432,.781,.69,honey,r,0,0,93)
      }
    }
  }
  for(const e of layout.walls)if(!e.port&&ours(e.cell)&&(!e.other||ours(e.other))){
    wall(e)
    const t=e.cell
    const courtPool=t.i>=-21&&t.i<=-19&&t.j>=10&&t.j<=18
    if(!e.other&&!t.step&&!shaft(t.i,t.j)&&!courtPool&&!rows.get(t.j*256+t.i).some(q=>q.h<t.h)){
      const height=t.h+3
      face(e)(cube,m.stone,0,-height/2,-.315,bay,height,.56,ours(t).stone,266)
    }
  }
  for(const e of layout.arches)if(!e.gate&&ours(e.cell)&&ours(e.other))passage(e)
}
