import {enamel} from './clock-details.js'
import * as T from './vendor/three.js'
import {PI,V,grid,join,cos,sin} from './geometry.js'

const bay=7.6,half=3.8,pair=[-1,1],quarter=PI/2
const gold=0xdca15c,lead=0x42475d,ice=0xcdddeb,wine=0x9e1c3b
const amber=new T.Color(4.7,1.91,.35),blue=new T.Color(.23,1.26,2.55)
// Height, paving, wall, enamel. Open landings have no spring line.
const finish={
  nave:[24.8,0xa8bbcf,0x8692ac,wine],
  dial:[0,0x93acc4,0xa1b9d5,0x464470],
  roof:[0,0x8c9bb6,0x738194,0x394661],
  loft:[0,0xb0bbcd,0x7f8c9e,0x2b6079],
  well:[0,0x9299b0,0x757586,0x552c35],
  works:[12.6,0xa29ca8,0x8a8490,0x573947],
  water:[9.8,0x8fb1bf,0x7894a3,0x255d6a],
  escapement:[17.4,0xa89fa6,0x928895,0x3c4c68],
  crown:[22.6,0xcebac1,0xb2abbc,wine]
}
const style=t=>finish[t.zone.kind]||finish.works
const pit=(i,j)=>Math.abs(i)<=2&&j>=10&&j<=15
export function buildMasonry({layout,kit,m,put,box,cube,plane,lanterns,chandelier,drum,spindle},baysByRoom){
  const {tiles,walls,arches}=layout
  const prism=new T.OctahedronGeometry()
  const bars=join(Array.from({length:13},(_,n)=>new T.BoxGeometry(.068,.92,.074).translate((n-6)*.55,.56,0)))
  const key=t=>t.j*256+t.i,stack=new Map(),top=new Map()
  for(const t of tiles.values()){
    if(!stack.has(key(t)))stack.set(key(t),[])
    stack.get(key(t)).push(t)
  }
  // Keep a single spring line across each chamber, including beneath ramps.
  for(const col of stack.values())for(const t of col){
    if(t.step)continue
    let H=top.get(t.id)??style(t)[0]
    for(const q of col)if(q.h>t.h)H=Math.min(H,q.h-t.h-(q.step?3.64:1.46))
    top.set(t.id,Math.max(0,H))
  }
  const height=t=>t&&!t.step?top.get(t.id):0

  function lamp(x,y,z,wet=false){
    put(prism,m.glow,x,y,z,.171,.39,.171,wet?blue:amber,0,0,0,75)
    put(kit.lampBell,m.bronze,x,y+.226,z,.733,.73,.733,gold,0,0,0,20)
    put(kit.lampBell,m.bronze,x,y-.23,z,.707,.52,.707,gold,0,PI,0,20)
    if(!wet)lanterns.push(V(x,y,z))
  }

  function shaft(t,H,nave){
    const x=t.x+half,z=t.z-half,h=t.h,w=nave?1.01:.57
    // The central rose is one clear crossing. End its ribs at a pendant boss
    // instead of carrying a pier straight through the compass and landing.
    if(!nave&&Math.abs(x-t.zone.x)<4&&Math.abs(z-t.zone.z)<4){
      put(kit.abacus,m.bronze,x,h+H-.18,z,.91,.21,.91,gold,PI/8,0,0,51)
      put(kit.pinnacle,m.edge,x,h+H,z,.62,1.02,.62,ice,0,PI,0,51)
      return
    }
    layout.block(x,z,w*1.23,w*1.23,H).layer=h
    put(kit.clusteredPier,m.edge,x,h,z,w,H,w,ice,0,0,0,108)
    for(const y of [0,H-1.04]){
      put(kit.abacus,m.edge,x,h+y,z,w*1.32,1.08,w*1.32,lead,PI/8,0,0,44)
      put(kit.abacus,m.bronze,x,h+y+.66,z,w*1.36,.18,w*1.36,gold,PI/8,0,0,36)
    }
    box(x,h+2.07,z+w,.13,.18,.87,m.bronze,gold,0,45)
    lamp(x,h+2.52,z+w+.37,t.zone.kind==='water')
    if(!nave&&t.zone.kind!=='crown'&&Math.hypot(x-t.zone.x,z-t.zone.z)<31){
      const a=Math.abs(x-t.zone.x)>Math.abs(z-t.zone.z)?(t.zone.x>x?quarter:-quarter):t.zone.z>z?0:PI
      const u=sin(a),v=cos(a),l=Math.min(5.9,H-3.94)
      for(const s of pair){
        put(spindle,m.bronze,x+s*.46,h+H*.48,z,.061,H*.89,.061,gold,0,0,0,42)
        put(spindle,m.bronze,x,h+H*.48,z+s*.46,.061,H*.89,.061,gold,0,0,0,42)
      }
      if(l>2.7){
        put(kit.pennon,m.bronze,x+u*.63,h+H-l-.56,z+v*.63,.581,l,.32,gold,a,0,0,51)
        put(kit.pennon,m.plain,x+u*.66,h+H-l-.41,z+v*.66,.537,l-.22,.31,enamel(t.zone),a,0,0,51)
        put(kit.moon,m.bronze,x+u*.7,h+H-l*.43-.53,z+v*.7,.327,.394,.167,gold,a,0,.56,47)
        put(kit.star,m.bronze,x+u*.7,h+H-l*.7-.53,z+v*.7,.136,.246,.19,gold,a,0,0,43)
      }
    }
    if(nave||t.zone.kind==='crown'){
      for(const s of pair){
        put(kit.pennon,m.bronze,x,h+3.68,z+s*w,w*1.245,H-4.86,.67,gold,s>0?0:PI,0,0,108)
        put(kit.pennon,m.plain,x,h+3.92,z+s*(w+.059),w*1.18,H-5.16,.61,nave?wine:enamel(t.zone),s>0?0:PI,0,0,108)
        put(kit.sun,m.bronze,x,h+H*.627,z+s*(w+.12),w*.79,w*1.53,.65,gold,s>0?0:PI,0,0,80)
        put(kit.cornerShaft,m.bronze,x+s*w,h+1,z,.158,H-2,.158,gold,0,0,0,44)
      }
    }
  }
  // Each pair of shafts supports a full-width pointed transverse arch.
  // The transept widens around the sweep of the bob.
  function colonnade(t,H){
    const {i,j,x,h,z}=t
    if(j%3!==1||j>16)return
    const span=j>=9?3.5:1.5
    if(Math.abs(i+.5)!==span)return
    shaft(t,H-6.21,true)
    if(i>0||j===10)return
    const w=span*bay
    put(kit.archivolt,m.edge,x+half+w,h+H-6.82,z-half+.54,w,6.44,1.08,ice,0,0,0,151)
    for(const s of pair)put(kit.giltRib,m.bronze,x+half+w,h+H-6.82,z-half+s*.595,w,6.5,.085,gold,s>0?0:PI,0,0,109)
    put(kit.star,m.glow,x+half+w,h+H-1.24,z-half+.61,.59,.91,.5,amber,0,0,0,96)
  }
  const displays=new Set()
  // Trace the existing exits toward the centre. Inlays share a run where
  // two doors meet, and end at the foot of an ascending flight.
  for(const zone of layout.zones.values()){
    const {center,kind,id}=zone,H=height(center)
    for(const {e} of baysByRoom.get(zone.id))displays.add(e)
    if(H&&zone.cells.length>=42){
      const y=kind==='water'?5.87:kind==='nave'?13.91:kind==='crown'?10.68:7.23
      if(H>y+1){
        chandelier(zone.x,zone.h+y,zone.z,kind==='nave'||kind==='crown'?1.79:1.26)
        if(H>y+6)put(spindle,m.bronze,zone.x,zone.h+(H+y+5)/2,zone.z,.071,H-y-5,.071,lead,0,0,0,45)
      }
    }
    if(kind==='nave')continue
    const back=new Map([[center,null]]),queue=[center],paths=new Map()
    function mark(t,dx,dz){
      if(!paths.has(t))paths.set(t,new Set())
      paths.get(t).add(Math.atan2(dx||0,dz||0))
    }
    for(const t of queue){
      for(const {to} of t.links){
        if(to.id===id&&!to.step){
          if(!back.has(to)){back.set(to,t);queue.push(to)}
        }else mark(t,to.i-t.i,t.j-to.j)
      }
      for(const e of t.sides)if(e.port)mark(t,e.nx,e.nz)
    }
    for(const exit of [...paths.keys()])for(let t=exit;back.get(t);){
      const from=back.get(t),dx=t.i-from.i,dz=from.j-t.j
      mark(t,-dx,-dz)
      mark(from,dx,dz)
      t=from
    }
    const royal=kind==='crown'||/藏兵|卫|祭台|营房|卧室/.test(zone.name)
    const wet=kind==='water',open=!H,w=royal?1.87:wet?.93:1.24
    const mat=royal?m.carpet:wet?m.tide:m.edge
    const color=royal?(kind==='roof'?0x5854a2:0xb82d43):style(center)[3]
    for(const [t,dirs] of paths){
      const {x,h,z}=t
      put(plane,mat,x,h+.014,z,2*w,2*w,1,color,0,-quarter,0,70)
      for(const yaw of dirs){
        const a=sin(yaw),b=cos(yaw),u=x+a*(half+w)*.5,v=z+b*(half+w)*.5
        put(plane,mat,u,h+.014,v,w*2,half-w,1,color,yaw,-quarter,0,70)
        for(const s of pair){
          const edge=(w-.079)*s
          box(u+b*edge,h+.024,v-a*edge,.08,.012,half-w,m.bronze,gold,yaw,46)
        }
      }
      for(const r of [0,quarter,PI,-quarter])if(!dirs.has(r))
        box(x+sin(r)*(w-.079),h+.024,z+cos(r)*(w-.079),w*2,.012,.08,m.bronze,gold,r,46)
      if(t!==center&&!wet&&(dirs.size!==2||open))
        put(kit.star,m.bronze,x,h+.035,z,.51,.83,.056,gold,0,-quarter,0,37)
    }
  }
  const canopy=grid(18,1,(u,v)=>{
    const a=(1-Math.abs(u*2-1))*PI/3
    return [Math.sign(u-.5)*(2*cos(a)-1),.48+.52*sin(a)/sin(PI/3),v-.5]
  })
  const quarterVault=grid(4,4,(u,v)=>[(u-.5)*bay,Math.sqrt(Math.max(u,v)),(v-.5)*bay])
  const rib=w=>grid(7,1,(u,v)=>[(u*u-.5)*bay+(v-.5)*w,u-.057,(u*u-.5)*bay-(v-.5)*w])
  const groin=rib(.39),fillet=rib(.094)
  for(const t of tiles.values()){
    if(t.step)continue
    const {i,j,x,h,z,zone}=t,{kind}=zone,H=height(t)
    const [,floor,stone,accent]=style(t)
    box(x,h-.393,z,bay,.77,bay,m.stone,lead,0,kind==='crown'?212:166)
    // The underside of an exposed terrace is visible from a lower walk.
    // Frame these bays as hanging coffers, leaving space over every stair.
    const below=stack.get(key(t)).find(q=>!q.step&&q.h<h-10&&q.h>h-58&&!height(q))
    if(below){
      box(x,h-.887,z,bay,.233,bay,m.edge,0x786c82,0,92)
      for(const a of [0,quarter]){
        const X=x+3.59*sin(a),Z=z+3.59*cos(a)
        box(X,h-1.183,Z,bay,.466,.439,m.edge,ice,a,88)
        box(X,h-1.435,Z,bay,.067,.247,m.bronze,gold,a,76)
        box(x,h-1.071,z,10.34,.189,.084,m.bronze,gold,a+PI/4,73)
      }
      if((i+j)%3===0){
        put(kit.abacus,m.bronze,x,h-1.44,z,.76,.341,.76,gold,0,0,0,84)
        put(kit.pinnacle,m.edge,x,h-1.44,z,.703,1.84,.703,ice,0,PI,0,78)
        put(prism,m.glow,x,h-3.21,z,.116,.335,.116,blue,0,0,0,71)
      }
    }
    put(plane,m.floor,x,h,z,bay,bay,1,floor,0,-quarter,0,137)
    const nave=kind==='nave'
    // Set off the tiled field with an inset double fillet and a lozenge
    // under the windows. Both courses run below pads, route and compass.
    for(const e of t.sides){
      if(e.door||e.port||e.stair||e.gate)continue
      const dx=(e.x-x)/half,dz=(e.z-z)/half,r=Math.atan2(dx,dz)
      for(const a of [1.89,2.24])
        box(x+dx*a,h+.004,z+dz*a,bay,.006,.066,m.bronze,gold,r,57)
      put(prism,m.bronze,x+dx*2.061,h+.007,z+dz*2.061,.62,.005,.37,gold,r,0,0,57)
    }
    if(!nave&&(i+j)%2===0){
      for(const s of pair)box(x,h+.002,z,bay*1.414,.003,.056,m.bronze,0x975c33,s*PI/4,34)
    }
    if(nave&&i===0){
      put(plane,m.carpet,x,h+.017,z,4.21,bay,1,accent,0,-quarter,0,102)
      for(const s of pair)box(x+s*2,h+.031,z,.074,.022,bay,m.bronze,gold,0,53)
      if(j%3===0)put(kit.star,m.bronze,x,h+.051,z,.728,1.3,.082,gold,0,-quarter,0,42)
    }
    if(t.id===100&&i===-12&&j>=6&&j<=18&&j!==14&&j%4===2){
      for(const s of pair){
        const u=x+half+s*bay,v=z-half
        layout.block(u,v,.82,.82,26.1).layer=h
        put(kit.clusteredPier,m.edge,u,h,v,.8,26.1,.8,ice,0,0,0,174)
        for(const y of [.1,1.33,15.7,16.4,24.9])put(kit.abacus,m.bronze,u,h+y,v,1.05,.41,1.05,gold,0,0,0,89)
        put(kit.pennon,m.plain,u,h+5,v+.92,.73,9.7,1,wine,0,0,0,106)
        lamp(u,h+3.33,v+1.12)
      }
      put(kit.archivolt,m.edge,x+half,h+15.7,z-half,bay,10.4,.91,ice,0,0,0,167)
      put(kit.giltRib,m.bronze,x+half,h+15.7,z-half+.6,bay,10.4,.32,gold,0,0,0,105)
    }
    if(!H){
      // Carry the actual deck above on columns only where four bays meet.
      // Never extend a post through the well, a stair or the western vista.
      if(i%3||j%3||[0,24,37,48,100,105].includes(t.id)||Math.hypot(i+.5-zone.i,j+.5-zone.j)<2.4)continue
      const cols=[0,1,256,257].map(d=>stack.get(key(t)+d))
      if(!cols.every(c=>c?.some(q=>q.id===t.id&&!q.step)))continue
      const upper=stack.get(key(t)).find(q=>q.h>h+8&&q.h<h+28&&!q.step)
      if(!upper||cols.some(c=>c.some(q=>q.step&&q.h>h&&q.h<upper.h)))continue
      const a=x+half,b=z-half,y=upper.h-h-.76
      layout.block(a,b,.97,.97,y).layer=h
      // From the latch (91) these piers sit beyond 130 m. Keep their
      // silhouette until the supporting deck leaves the view.
      put(kit.clusteredPier,m.edge,a,h,b,.714,y,.714,ice,0,0,0,174)
      for(const r of [0,quarter,PI,-quarter]){
        const X=a+sin(r)*2.54,Z=b+cos(r)*2.54
        put(cube,m.edge,X,h+y-2.89,Z,.428,.675,5.78,ice,r,-.693,0,156)
        put(cube,m.bronze,X,h+y-3.26,Z,.275,.08,5.55,gold,r,-.693,0,89)
      }
      for(const u of [0,1.26,y-2.4,y-1.12]){
        put(kit.abacus,m.edge,a,h+u,b,.961,.98,.961,lead,0,0,0,95)
        put(kit.abacus,m.bronze,a,h+u+.61,b,.98,.197,.98,gold,0,0,0,79)
      }
      for(const r of [0,PI]){
        put(kit.pennon,m.plain,a,h+y-12.21,b+.76*cos(r),.86,9.8,.71,enamel(zone),r,0,0,96)
        put(kit.moon,m.bronze,a,h+y-6.92,b+.819*cos(r),.56,.61,.39,gold,r,0,.54,83)
      }
      lamp(a,h+3.27,b+.751)
      continue
    }
    box(x,h+H+.22,z,7.605,.45,7.605,m.stone,stone,0,nave?176:123)
    if(nave){
      if(Math.abs(i)===1&&j%2===0&&j<9){
        const a=x-Math.sign(i)*half,b=z-half
        layout.block(a,b,.74,.74,3.3).layer=h
        put(kit.clusteredPier,m.edge,a,h,b,.44,2.24,.44,lead,0,0,0,106)
        for(const y of [.11,1.7,2.2])put(kit.abacus,m.bronze,a,h+y,b,.62,.21,.62,gold,0,0,0,106)
        for(const k of [-1,0,1]){
          const u=a+k*.5
          put(kit.grilleSpike,m.bronze,u,h+1.91,b,.95,1.46,.94,gold,0,0,0,101)
          lamp(u,h+2.91-.38*Math.abs(k),b)
        }
      }
      // The open shaft begins beyond the third pair of piers.
      if(!i&&j<10){
        put(canopy,m.stone,x,h+H-6.82,z,1.5*bay,6.73,bay,stone,0,0,0,176)
        box(x,h+H-.39,z,.41,.42,bay,m.trim,ice,0,112)
      }
      colonnade(t,H)
      continue
    }
    const rise=Math.min(H*.24,3.46),r=i%2?(j%2?quarter:0):(j%2?PI:-quarter)
    put(quarterVault,m.stone,x,h+H-rise,z,1.001,rise,1.001,stone,r,0,0,55)
    put(groin,m.edge,x,h+H-rise,z,1,rise,1,ice,r,0,0,43)
    if(Math.hypot(t.i-zone.i,t.j-zone.j)<5)
      put(fillet,m.bronze,x,h+H-rise-.032,z,1,rise,1,gold,r,0,0,41)
    if(i%2||j%2)continue
    const east=t.links.find(l=>l.to.i===i+1&&l.to.id===t.id&&!l.to.step)
    const north=l=>l.to.j===j+1&&l.to.id===t.id&&!l.to.step
    if(east&&t.links.some(north)&&east.to.links.some(north))shaft(t,H-rise,false)
  }

  function face(e,sign=1){
    const a=e.angle+(sign<0?PI:0),c=cos(a),s=sin(a)
    // Retain the nave's frame across the shaft without extending sub-pixel
    // capitals, rods, candle brackets and other local fittings to 176 metres.
    const nave=e.cell.zone.kind==='nave'||e.other?.zone.kind==='nave'
    return (g,mat,u,y,v,w,H,d,color,far=53,r=0)=>
      put(g,mat,e.x+c*u+s*v,e.h+y,e.z-s*u+c*v,w,H,d,color,a+r,0,0,nave&&far>=70?Math.max(176,far):far)
  }
  function rail(e){
    const p=face(e),{cell:t,nx,nz}=e
    e.open='sky'
    p(cube,m.edge,0,.09,0,7.61,.18,.34,lead,165)
    p(cube,m.edge,0,1.043,0,7.61,.17,.28,ice,165)
    p(cube,m.bronze,0,1.14,0,7.61,.047,.17,gold,54)
    p(bars,m.bronze,0,0,0,1,1,1,gold,40)
    for(const s of pair){
      p(kit.clusteredPier,m.edge,s*3.61,0,0,.185,1.16,.185,ice,67)
      p(kit.pinnacle,m.bronze,s*3.61,1.13,0,.202,.48,.202,gold,36)
    }
    p(kit.sun,m.bronze,0,.597,-.14,.47,.49,.7,gold,42)
    if(t.zone.kind==='dial')return
    if(t.h>280&&!stack.get(key(t)).some(b=>b.h<t.h&&t.h-b.h<9)){
      // Give the high terraces a cornice and corbels visible from below.
      p(cube,m.trim,0,-.82,0,7.612,.394,.94,ice,142)
      p(cube,m.bronze,0,-1.098,0,7.618,.162,.917,gold,119)
      p(kit.archivolt,m.edge,0,-5.08,.37,3.68,3.82,.77,lead,136)
      p(kit.giltRib,m.bronze,0,-5.075,.396,3.66,3.79,.114,gold,88)
      for(const s of pair){
        p(kit.clusteredPier,m.edge,s*3.55,-5.17,0,.289,4.23,.394,ice,140)
        p(kit.abacus,m.bronze,s*3.55,-5.24,0,.351,.29,.478,gold,98)
      }
    }
    if((t.i+t.j)%3===0)lamp(e.x,e.h+1.47,e.z)
    if(e.other||pit(t.i+nx,t.j-nz))return
    const roof=t.zone.kind==='roof'
    const lookout=t.id===105&&nx<0&&Math.abs(t.j-10)<=1||t.id===48||t.id===100&&nz>0
    const gallery=!lookout&&!displays.has(e)&&(roof||t.zone.kind==='loft'||t.zone.kind==='well')&&
      !pit(t.i,t.j)&&Math.abs(t.i-t.j+t.id)%4!==1
    if(gallery){
      for(const s of pair){
        p(kit.clusteredPier,m.edge,3.59*s,0,.04,.279,6.88,.292,lead,91)
        p(kit.abacus,m.bronze,3.59*s,6.55,.04,.394,.36,.375,gold,74)
        p(kit.pinnacle,m.edge,3.59*s,6.83,.04,.39,3.45,.39,ice,85)
      }
      p(kit.archivolt,m.edge,0,6.83,.22,3.59,4.89,.42,lead,82)
      p(kit.giltRib,m.bronze,0,6.83,-.218,3.59,4.89,.068,gold,79,PI)
      p(cube,m.bronze,0,9.06,-.149,.089,4.5,.091,gold,79)
      p(kit.dialRim,m.bronze,0,10.31,-.153,1.03,1.03,.71,gold,77,PI)
      p(kit.star,m.bronze,0,10.31,-.207,.762,.928,.272,gold,77,PI)
      p(kit.garnet,m.glow,0,10.02,-.296,.175,.611,.217,blue,77)
      for(const s of pair){
        p(kit.giltRib,m.bronze,s*1.78,6.847,-.155,1.781,2.433,.082,gold,77,PI)
        p(cube,m.bronze,s*3.59,3.86,-.27,.071,5.32,.076,gold,52)
      }
      if((t.i+t.j)%2===0)for(const s of pair){
        p(kit.pennon,m.plain,s*2.99,2.29,-.08,.487,4.57,.39,enamel(t.zone),58,PI)
        p(kit.moon,m.bronze,s*2.99,4.97,-.18,.34,.38,.18,gold,51,PI)
      }
    }else if(roof&&!lookout&&!displays.has(e)&&(t.i+t.j)%3===1){
      p(kit.clusteredPier,m.edge,0,-.72,.29,.673,6.4,.657,ice,125)
      p(kit.pinnacle,m.edge,0,5.67,.29,.942,6.44,.942,lead,120)
      p(kit.pennon,m.plain,0,1.45,-.391,.78,3.37,1,wine,82,PI)
    }
    if(!stack.has(key(t)+nx-nz*256)){
      p(kit.counterfort,m.stone,-3.15,-27,.05,.766,27,1.67,lead,158)
      p(kit.flyer,m.edge,-3.15,-7.57,1.39,5.83,6.54,.45,ice,124,quarter)
    }
  }
  function moulding(e,t,sign,H){
    const p=face(e,sign),kind=t.zone.kind
    const cold=kind==='water',lit=!e.other,rich=kind==='nave'||kind==='crown'
    const y=rich?2.19:1.42,w=cold?1.56:2.19,a=(H-y)*.752
    p(cube,m.trim,0,.54,.348,7.608,.94,.162,style(t)[3],41)
    p(cube,m.edge,0,1.05,.392,7.609,.158,.205,ice,54)
    const red=lit&&kind==='crown'&&(t.i+t.j)%4===0
    p(kit.ogive,lit?red?m.ruby:m.glass:m.plain,0,y,.329,w,a,.059,lit?ice:enamel(t.zone),81)
    p(kit.archivolt,m.edge,0,y,.535,w,a,.229,ice,81)
    p(kit.giltRib,m.bronze,0,y,.563,w,a,.04,gold,62)
    if(lit)p(kit.tracery,m.edge,0,y,.454,w,a,.087,lead,54)
    else if(!displays.has(e)){
      const watch=/卫|哨|藏兵/.test(t.zone.name)
      const crest=rich?kit.crownMark:watch?kit.escutcheon:cold?kit.star:kit.moon
      const offset=rich||watch?.345:.455
      p(crest,m.bronze,0,y+a*offset,.418,w*.51,w*(watch?1.29:.56),.064,gold,62)
      if(watch)p(kit.moon,m.plain,0,y+a*offset+w*.766,.446,w*.318,w*.322,.088,enamel(t.zone),56)
      p(kit.star,m.bronze,0,y+a*.69,.427,.173,.339,.061,gold,52)
      for(const s of pair)p(cube,m.bronze,s*w*.831,y+a*.29,.385,.052,a*.515,.053,gold,44)
    }
    p(kit.clusteredPier,m.edge,-3.41,0,.367,.491,H,.495,ice,78)
    p(cube,m.trim,0,H-.876,.317,7.624,.517,.581,ice,73)
    if(!displays.has(e)&&(t.i+t.j)%3===0){
      for(const s of pair){
        p(cube,m.bronze,s*2.68,H*.49,.47,.091,H*.88,.12,gold,42)
        p(kit.abacus,m.bronze,s*2.68,1.21,.47,.241,.26,.24,gold,47)
        p(kit.grilleSpike,m.bronze,s*2.68,1.43,.47,1.48,1.86,1.37,gold,44)
      }
      if(!lit){
        p(kit.dialRim,m.bronze,0,y+a*.44,.47,w*.771,w*.771,.852,gold,57)
        p(kit.star,m.glow,0,y+a*.44,.59,.14,.238,.31,cold?blue:amber,45)
      }
    }
    if((t.i+t.j)%2===0){
      p(cube,m.bronze,-3.41,2.09,.847,.161,.149,.781,gold,32)
      lamp(e.x+sign*(-3.41*e.nz+1.101*e.nx),e.h+2.5,e.z+sign*(3.41*e.nx+1.101*e.nz),cold)
    }
  }
  for(const e of walls){
    const {cell:t,other:q,nx,nz}=e
    if(e.port||e.gate||t.step)continue
    const H=Math.max(height(t),height(q))
    if(!H||(!q&&pit(t.i+nx,t.j-nz)&&t.h<310)){
      rail(e)
      continue
    }
    const p=face(e)
    // The east balcony looks across both flights to the clock court.
    // Keep the windows and the wall in view together across the open void.
    const reach=t.zone.kind==='crown'?204:155
    p(cube,m.stone,0,H*.5,0,7.61,H+.92,.596,style(t)[2],reach)
    moulding(e,t,-1,height(t)||H)
    if(q)moulding(e,q,1,height(q)||H)
    else{
      // A bay can be exterior at this level even with an occupied deck below it.
      const eclipse=t.zone.kind==='crown'&&(t.i+t.j)%4===0
      p(kit.ogive,eclipse?m.ruby:m.glass,0,1.6,.319,1.73,H*.715,.051,ice,reach-1)
      p(kit.archivolt,m.edge,0,1.6,.565,1.74,H*.716,.242,ice,reach-8)
      p(kit.tracery,m.edge,0,1.6,.459,1.73,H*.715,.083,lead,79)
      p(cube,m.bronze,0,H-.611,.356,7.606,.239,.146,gold,reach-9)
      p(kit.clusteredPier,m.edge,-3.38,-.66,.37,.516,H+1.57,.516,ice,reach-6)
      if(!stack.get(key(t)).some(b=>b.h>t.h&&b.h<t.h+H+6.3))
        p(kit.pinnacle,m.edge,-3.38,H+.405,.225,.767,4.42,.767,lead,127)
      // Carry the outer gallery on the roof of the next enclosed storey.
      // Open decks and flights only receive a corbel, above head height.
      if(t.h>310){
        const under=[...stack.get(key(t)),...stack.get(key(t)+nx-nz*256)||[]]
        let span=Infinity,open=true
        for(const b of under)if(b.h<t.h-.1){
          const gap=t.h-b.h-(height(b)||16)
          if(gap<span){span=gap;open=!height(b)}
        }
        if(span>8.5){
          p(cube,m.edge,0,-.972,0,7.64,.84,1.1,ice,reach-4)
          p(cube,m.bronze,0,-1.446,0,7.63,.167,1.148,gold,reach-6)
          p(kit.spandrel,m.stone,0,-7.73,.417,3.19,6.168,.733,lead,139)
          p(kit.archivolt,m.edge,0,-7.71,.527,3.27,6.143,.775,ice,139)
          p(kit.giltRib,m.bronze,0,-7.733,.569,3.247,6.11,.087,gold,84)
          const dy=span>56?8.41:span
          p(kit.clusteredPier,m.edge,-3.56,-dy,.034,.483,dy-1.23,.52,lead,140)
          p(kit.abacus,m.bronze,-3.56,-7.77,.034,.633,.424,.679,gold,88)
          if(open||span>56){
            p(kit.abacus,m.bronze,-3.56,-dy,.034,.513,.23,.54,gold,139)
            p(prism,m.bronze,-3.56,-dy-.38,.034,.386,.83,.377,gold,138)
          }
        }
      }
    }
  }
  for(const {x,z,base,h,dx,dz,length,width,angle} of layout.steps){
    const rise=h-base,slope=Math.atan2(rise,length),span=Math.hypot(rise,length)
    const reach=base>310?183:102
    for(const side of pair){
      const d=side*(width*.5-.175)
      const u=x+dz*d,v=z-dx*d
      put(cube,m.edge,u-dx*length/2,base+rise/2-.36,v-dz*length/2,.392,.662,span,ice,angle,-slope,0,reach)
      put(cube,m.bronze,u-dx*length/2,base+rise/2-.714,v-dz*length/2,.257,.111,span,gold,angle,-slope,0,reach)
      put(cube,m.bronze,u-dx*length/2,base+rise/2+1.449,v-dz*length/2,.119,.137,span,gold,angle,-slope,0,reach)
      for(let j=1;j<12;j+=2){
        const f=j/12,X=u-dx*length*f,Y=h-rise*f,Z=v-dz*length*f
        put(kit.clusteredPier,m.edge,X,Y,Z,.165,1.61,.176,lead,0,0,0,reach)
        put(kit.abacus,m.bronze,X,Y+1.43,Z,.259,.164,.267,gold,0,0,0,55)
        lamp(X,Y+1.855,Z,j%4===3)
        if(side>0)box(x-dx*length*f,Y-.597,z-dz*length*f,width,.292,.375,m.edge,ice,angle,reach)
      }
    }
  }
  for(const e of arches){
    if(e.gate||e.port)continue
    const H=Math.max(height(e.cell),height(e.other)),p=face(e)
    const rise=H>14?10.31:7.48,peak=rise*1.064
    if(H>peak)p(cube,m.stone,0,(H+peak)*.5,0,7.62,H-peak+.8,.57,style(e.cell)[2],132)
    if(e.stair)continue
    p(kit.spandrel,m.stone,0,0,.34,3.17,rise,.68,style(e.cell)[2],91)
    p(kit.archivolt,m.edge,0,0,.538,2.74,rise,1.076,ice,88)
    p(cube,m.trim,0,peak+.121,0,7.632,.429,1.28,ice,84)
    for(const s of pair){
      p(kit.clusteredPier,m.edge,s*3.15,0,0,.604,rise*.573,.612,ice,81)
      p(kit.abacus,m.bronze,s*3.15,rise*.49,0,.697,.381,.697,gold,57)
      p(kit.giltRib,m.bronze,0,0,s*.572,2.74,rise,.053,gold,61,s>0?0:PI)
      p(kit.star,m.glow,0,peak-.233,s*.683,.514,.863,.61,amber,78)
    }
  }
}
