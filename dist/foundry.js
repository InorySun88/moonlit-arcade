import {needleMarks} from './foundry-plan.js'
import {furnish} from './foundry-benches.js'
import * as T from './vendor/three.js'
import {PI,cos,sin,V,fade,grid} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {skyline} from './avenue-skyline.js'
import {buildHall,shellRange} from './foundry-hall.js'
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
  const {box,m,put:stamp,kit,cap,cube}=parts
  box(380,92,-979.2,47,60,47,m.stone,blue,0,680)
  // Four exterior dials are engraved at the real height of the belfry.
  // Keep the needle and the silhouette of the upper tower in their old positions.
  for(let j=0;j<4;j++){
    const p=front(stamp,380,0,-979.2,j*q)
    for(const y of [64,68,114,121]){
      p(cube,m.edge,0,y,23.76,47.28,1.72,1.3,silver,0,0,0,584)
      p(cube,m.bronze,0,y+.98,23.81,47.3,.343,1.6,copper,0,0,0,496)
    }
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*18.92,63,23.84,1.61,58,1.3,silver,0,0,0,520)
      p(kit.pinnacle,m.edge,s*18.92,120.91,23.66,1.72,7.6,1.78,silver,0,0,0,474)
      for(const k of [1,2]){
        const u=s*k*7.55
        p(kit.ogive,m.glass,u,70,23.63,3.44,41.74,.12,blue,0,0,0,473)
        p(kit.archivolt,m.edge,u,69.83,23.98,3.48,41.83,.44,silver,0,0,0,475)
      }
    }
    p(parts.disc,m.bronze,0,91,24.32,16.36,16.36,1,iron,0,0,0,534)
    for(const r of [16.42,12.87,4.38])p(kit.dialRim,m.bronze,0,91,24.64,r,r,6.48,gold,0,0,0,532)
    p(kit.ratchet,m.bronze,0,91,24.61,23.7,23.7,7.4,copper,0,0,0,371)
    for(let i=0;i<12;i++){
      const a=i*PI/6
      p(cube,m.glow,14.58*sin(a),91+14.58*cos(a),24.56,i%3?.54:1.14,2.45,.26,i%3?ice:fire,0,0,-a,531)
    }
    for(const [a,l] of [[-.98,8.8],[.74,12.93]]){
      p(cube,m.bronze,sin(a)*l*.41,91+cos(a)*l*.41,25,1.12,l*1.18,.47,gold,0,0,-a,483)
      p(kit.star,m.glow,sin(a)*l,91+cos(a)*l,25.28,.921,1.93,.72,fire,0,0,-a,449)
    }
    p(kit.sun,m.bronze,0,91,25.51,2.51,2.51,3.9,gold,0,0,0,438)
  }
  for(const s of sides)for(const d of sides){
    const x=380+s*23,z=-979.2+d*23
    stamp(kit.clusteredPier,m.edge,x,47,z,3.4,77,3.4,silver,0,0,0,600)
    stamp(cap,m.bronze,x,136,z,4.8,26,4.8,0x457570,0,0,0,530)
  }
}

// Read each pair uphill. At the midpoint the fittings change to those of
// the next workshop. The same transition works on the return journey.
const landings={
  6:['ratchet','bell'],10:['weight','glass'],12:['weight','bell'],15:['ratchet','weight'],
  16:['vent','fan'],17:['pour','vent'],20:['crank','bell'],23:['pour','stack'],
  24:['hook','stack'],33:['weight','crank'],45:['vent','ratchet'],47:['channel','crank'],
  59:['bell','channel'],61:['float','valve'],64:['channel','hook'],65:['valve','vent'],
  67:['glass','channel'],69:['valve','bell'],77:['ratchet','float'],79:['eye','pour'],
  83:['float','glass']
}
const steam=new T.Color(.71,1.04,1.92),coal=new T.Color(3.4,.36,.117)
function stairWall({kit:k,m,cube,disc,ring,drum,put},t,p,a,mark,lit){
  const {x,h,z,step:s}=t
  const metal=m.bronze,brass=t.b>=12?0x4ba4a1:copper
  const l=7.6/cos(a)
  for(const side of sides){
    // The dado follows the rake. Stagger the reliefs on either side of
    // the sconces so each is clear of both the arch and the landing.
    p(cube,m.edge,side*3.54,.69,0,.071,1.09,l,t.b>=12?0x385570:0x644657,0,-a,0,51)
    p(cube,metal,side*3.5,1.24,0,.14,.12,l,gold,0,-a,0,47)
    p(cube,m.glow,side*3.49,.61,0,.045,.075,l,lit,0,-a,0,47)
    const v=side*1.86
    const wall=front(put,x+side*3.53*s.dz+v*s.dx,h+v*Math.tan(a),z-side*3.53*s.dx+v*s.dz,s.angle-side*q)
    if(mark==='glass'){
      wall(k.ogive,m.glass,0,2.24,0,1.03,2.98,.11,silver,0,0,0,48)
      wall(k.tracery,metal,0,2.24,.084,1.02,2.95,.12,gold,0,0,0,39)
      wall(k.archivolt,m.edge,0,2.21,.121,1.08,3.01,.175,silver,0,0,0,44)
      wall(k.trefoil,m.glow,0,2.24,.012,1.03,2.98,.05,lit,0,0,0,45)
    }else if(['stack','vent','pour','channel'].includes(mark)){
      const count=mark==='stack'?3:mark==='pour'?1:2
      for(let i=0;i<count;i++){
        const y=3.67+(i-(count-1)/2)*.56
        p(cube,metal,side*3.46,y,0,.24,.404,l,mark==='stack'?iron:brass,0,-a,0,52)
        p(cube,m.glow,side*3.33,y,0,.047,mark==='pour'?.24:.066,l,lit,0,-a,0,48)
        wall(cube,metal,0,y,.113,.31,.57,.3,gold,0,0,0,35)
      }
      if(mark==='vent')for(let i=-2;i<=2;i++)wall(cube,metal,i*.39,3.68+side*i*.23,.21,.19,1.38,.2,silver,0,0,0,37)
    }else if(['bell','weight','hook'].includes(mark)){
      wall(cube,metal,0,4.52,.226,.99,.22,.51,brass,0,0,0,43)
      wall(cube,metal,0,4.03,.38,.092,1.11,.12,gold,0,0,0,42)
      if(mark==='bell'){
        wall(k.lampBell,metal,0,2.93,.436,1.68,2.58,1.36,gold,0,0,0,46)
        wall(k.garnet,m.glow,0,2.61,.456,.149,.61,.15,lit,0,0,0,42)
      }else if(mark==='weight'){
        wall(cube,metal,0,3.16,.24,.97,1.34,.56,iron,0,0,0,42)
        for(const y of [2.6,3.71])wall(cube,metal,0,y,.24,1.11,.197,.67,gold,0,0,0,41)
        wall(k.star,m.glow,0,3.16,.55,.277,.324,.23,lit,0,0,0,38)
      }else wall(k.link,metal,0,3.19,.38,.92,1.04,1.58,gold,0,0,0,42)
    }else{
      wall(disc,metal,0,3.52,0,1.035,1.035,1,iron,0,0,0,43)
      wall(ring,metal,0,3.52,.026,1.02,1.02,1.26,brass,0,0,0,45)
      if(mark==='ratchet'||mark==='crank')wall(k.ratchet,metal,0,3.52,.16,2.16,2.16,2.57,gold,0,0,0,37)
      if(mark==='crank')wall(cube,metal,.38,3.52,.36,1.76,.252,.19,copper,0,0,0,43)
      if(mark==='fan'||mark==='valve'){
        for(let i=0;i<3;i++)wall(cube,metal,0,3.52,.12,.167,1.99,.145,gold,0,0,i*PI/3,43)
        if(mark==='fan')for(let i=0;i<6;i++){
          const r=i*PI/3
          wall(cube,metal,.595*sin(r),3.52+.595*cos(r),.18,.368,.69,.148,silver,0,0,.46-r,41)
        }
      }
      if(mark==='eye')wall(k.dialRim,metal,0,3.52,.11,.94,.52,1.71,gold,0,0,0,42)
      if(mark==='float')for(let j=0;j<2;j++)wall(cube,metal,0,3.52,.117,.32,1.95,.178,silver,0,0,j*q,42)
      const depth=mark==='crank'?.46:.32,ry=mark==='eye'?.426:.219
      wall(drum,metal,0,3.52,depth/2-.04,.247,depth+.07,ry+.029,brass,0,q,0,45)
      wall(disc,m.glow,0,3.52,depth,.219,ry,1,lit,0,0,0,44)
    }
  }
}

function masonry(parts){
  const {layout,kit,box,put,m,plane,cube,lanterns,flight}=parts
  // Every barrel vault meets its neighbours at the spring line.
  const vault=grid(8,1,(u,v)=>[7.61*u-3.805,Math.sqrt(1-(2*u-1)**2)*.22,(v-.5)*7.61])
  const rib=grid(8,2,(u,v)=>[7.6*u-3.8,Math.sqrt(1-(2*u-1)**2)*.219-.01+.01*Math.abs(v-.5),(v-.5)*.43])
  for(const s of layout.steps){
    flight(s)
    // Keep a solid riser behind the treads when viewed through distant doors.
    const l=s.length/2,a=Math.atan2(s.h-s.base,s.length)
    put(plane,m.stone,s.x-l*s.dx,(s.base+s.h)/2-.17,s.z-l*s.dz,s.width,2*l/cos(a),1,iron,s.angle,q-a,0,shellRange)
  }
  for(const t of layout.tiles.values()){
    if(inHall(t))continue
    const {x,h,z,i,j,id,step:s}=t
    const cold=t.b>=12,stone=cold?0x647e8f:t.b>0?0x897682:blue
    if(s){
      const r=s.angle,a=Math.atan2(s.h-s.base,s.length)
      put(cube,m.stone,x,h+7.09,z,7.65,.45,7.62/cos(a),stone,r,-a,0,shellRange)
      const soffit=front(put,x,h,z,r)
      const mark=landings[id][h>(s.base+s.h)/2?1:0]
      const lit=mark==='glass'||mark==='fan'||mark==='eye'?steam:mark==='pour'||mark==='stack'?coal:
        cold||mark==='valve'||mark==='channel'?ice:fire
      stairWall(parts,t,soffit,a,mark,lit)
      // Match the rake of the soffit above a descending stair. Otherwise
      // the upper arch frames a completely unlit slab at head height.
      for(const side of sides){
        soffit(cube,m.bronze,1.76*side,6.78,0,.174,.19,7.62/cos(a),copper,0,-a,0,65)
        soffit(cube,m.glow,1.76*side,6.68,0,.062,.042,7.62/cos(a),lit,0,-a,0,59)
        soffit(cube,m.bronze,1.21*side,6.73+side*.72*Math.tan(a),side*.72,2.54,.166,.18,gold,0,-a,0,55)
      }
      soffit(cube,m.bronze,0,6.66,0,5.97,.24,.32,gold,0,-a,0,68)
      soffit(kit.abacus,m.bronze,0,6.31,0,.49,.35,.46,iron,0,-a,0,58)
      soffit(kit.dialRim,m.bronze,0,6.42,0,.91,.91,1.86,copper,0,q-a,0,59)
      soffit(kit.star,m.glow,0,6.29,0,.62,.72,.37,lit,0,q-a,0,51)
      for(const k of sides){
        box(x+k*s.dz*3.8,h+3.45,z-k*s.dx*3.8,.47,11.7,7.61,m.stone,stone,r,shellRange)
        put(cube,m.bronze,x+k*s.dz*3.46,h+5.79,z-k*s.dx*3.46,.22,.32,7.62/cos(a),copper,r,-a,0,68)
        // Light both approaches to a flight, including the first steps
        // hidden by the spring line when looking down from a landing.
        const u=x+k*s.dz*3.4,v=z-k*s.dx*3.4
        put(cube,m.bronze,u,h+3.18,v,.42,1.71,.31,copper,r,0,0,58)
        for(const y of [2.32,3.41])
          put(kit.abacus,m.bronze,u,h+y,v,.32,.157,.33,gold,r,0,0,59)
        put(kit.garnet,m.glow,x+k*s.dz*3.17,h+2.49,z-k*s.dx*3.17,.206,.94,.219,lit,r,0,0,52)
        lanterns.push(V(x+k*s.dz*2.87,h+2.89,z-k*s.dx*2.87))
      }
      if((i+j)%2===0){
        put(kit.archivolt,m.edge,x,h-1.65,z,3.35,8.23,.33,silver,r,0,0,51)
        put(kit.garnet,m.glow,x,h+5.48,z,.38,.91,.39,lit,r,0,0,65)
        lanterns.push(V(x,h+4.9,z))
      }
      continue
    }
    const H=height(t)
    // Run slabs from west to east along connected cells. Stone and floor
    // shaders use world coordinates. Gaps, stairs and room seams split a run.
    if(!t.links.some(({to})=>to.id===id&&!to.step&&to.i<i)){
      let end=t
      for(;;){
        const next=end.links.find(({to})=>to.id===id&&!to.step&&to.i>end.i)
        if(!next)break
        end=next.to
      }
      const w=end.x-x+7.6,cx=(x+end.x)/2
      box(cx,h-.37,z,w+.01,.71,7.61,m.stone,iron,0,H?132:286)
      put(plane,m.floor,cx,h,z,w,7.6,1,cold?0x8eb2c4:t.b>0?0xb4a1a5:0xa2b3cd,0,-q,0,shellRange)
      if(H)box(cx,h+H+.21,z,w+.02,.42,7.62,m.stone,stone,0,shellRange)
    }
    if(H){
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
      if(H>7)box(a,h+(H+7)/2,b,7.62,H-7,.56,m.stone,stone,r,shellRange)
      put(kit.archivolt,m.edge,a,h,b,3.56,7.73,.93,silver,r,0,0,80)
      box(a,h+7.07,b,7.72,.4,1.22,m.trim,silver,r,90)
      if(!H){
        // The hoist over the return to the weight store spans the arch.
        // Guide bars run from the drum flanges to the lintel.
        const head=front(put,a,h,b,r+PI)
        head(cube,m.bronze,0,7.34,0,7.96,.22,1.47,copper,0,0,0,112)
        head(parts.drum,m.bronze,0,9.01,0,.787,6.07,.787,iron,0,0,q,108)
        for(let j=-6;j<=6;j++)head(parts.drum,m.bronze,j*.31,9.01,0,.867,.213,.867,copper,0,0,q,84)
        for(const s of sides){
          head(kit.clusteredPier,m.edge,s*3.09,7.42,0,.481,3.53,.56,silver,0,0,0,118)
          head(kit.pinnacle,m.edge,s*3.09,10.85,0,.68,3.01,.78,silver,0,0,0,118)
          head(parts.drum,m.bronze,s*2.19,9.01,0,1.06,.241,1.06,gold,0,0,q,107)
          head(cube,m.bronze,s*2.48,8.04,.771,.13,1.99,.127,gold,0,0,0,86)
          head(kit.garnet,m.glow,s*3.09,8.47,.494,.27,1.14,.29,ice,0,0,0,92)
        }
      }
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
    p(cube,m.stone,0,top/2,0,7.61,top,.55,cold?0x697b96:0x868397,0,0,0,shellRange)
    if(roofs.has(t.id)||roofs.has(u?.id)){
      p(cube,m.edge,0,top-.08,0,7.63,.48,.93,silver,0,0,0,116)
      p(cube,m.bronze,0,top+.18,0,7.61,.123,1.04,copper,0,0,0,103)
      if((t.i+t.j)%3===0)p(kit.pinnacle,m.edge,-3.62,top+.17,0,.59,3.32,.6,silver,0,0,0,106)
    }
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

function portals({scene,layout,kit,m,put,cube,drum,ring,disc,lanterns,stage}){
  const {actor,finish}=mechanisms({scene,moving,place})
  function seal({x,h,z},c){
    // Follow-camera cutaway starts two centimetres above the pavement.
    put(disc,m.seal,x,h+.014,z,1.86,1.86,1,gold,0,-q,0,56)
    put(ring,m.glow,x,h+.016,z,1.93,1.93,.113,c,0,-q,0,58)
  }
  for(const z of layout.zones.values())if(['宝箱','祭坛','休息'].includes(z.type))seal(z.center,z.type==='祭坛'?fire:ice)
  for(const e of [...layout.arches,...layout.walls.filter(w=>w.port)]){
    const {cell:t,other:u,x,h,z,angle:r,port,gate}=e
    if(port?.room===1)continue
    const p=front(put,x,h,z,r),H=Math.max(12,height(t),height(u))
    const width=e.stair?3.54:2.62
    p(cube,m.stone,0,(7+H)/2,0,7.63,H-7,.68,blue,0,0,0,shellRange)
    p(cube,m.edge,0,7.21,0,7.72,.5,1.3,silver)
    // Exposed stair heads on the roof. The counterweight, bell, fan and
    // flues identify the four descents from the far side of each terrace.
    const terrace=t.step?u:t
    if(e.stair&&roofs.has(terrace.id)){
      const id=terrace.id,y=H-2.63,hot=id===37||id===42
      const face=front(put,x,h,z,r+(t.step?0:PI))
      face(cube,m.edge,0,H-.08,0,7.99,.52,1.27,silver,0,0,0,140)
      face(cube,m.bronze,0,H+.22,0,8.17,.157,1.36,gold,0,0,0,123)
      for(const s of sides){
        face(kit.clusteredPier,m.edge,s*3.4,7.37,.37,.46,H-7.4,.45,silver,0,0,0,116)
        face(kit.pinnacle,m.edge,s*3.4,H+.23,.02,.714,4.08,.81,silver,0,0,0,143)
        face(kit.garnet,m.glow,s*3.4,y-.61,.806,.2,1.26,.2,hot?fire:ice,0,0,0,98)
      }
      face(kit.ogive,m.edge,0,H+.18,.31,2.96,3.39,.64,blue,0,0,0,131)
      face(kit.archivolt,m.bronze,0,H+.23,.46,2.96,3.39,.92,gold,0,0,0,131)
      face(kit.pinnacle,m.edge,0,H+3.5,0,.47,2.79,.49,silver,0,0,0,143)
      face(kit.sun,m.glow,0,H+1.57,.38,.525,.59,.427,hot?fire:ice,0,0,0,102)
      face(disc,m.plain,0,y,.366,1.99,1.99,1,hot?0x792637:0x222b61,0,0,0,118)
      face(kit.dialRim,m.bronze,0,y,.452,2.02,2.02,1.82,gold,0,0,0,116)
      if(id===26){
        face(cube,m.bronze,0,y+.47,.59,2.68,.21,.27,gold,0,0,0,108)
        for(const s of sides){
          face(cube,m.bronze,s*.92,y+.18,.56,.14,1.08,.19,gold,0,0,0,101)
          face(kit.abacus,m.bronze,s*.92,y-.94,.57,.476,.66,.21,silver,0,0,0,108)
        }
      }else if(id===31){
        face(kit.lampBell,m.bronze,0,y-.6,.52,3.91,5.97,1.23,gold,0,0,0,112)
        face(kit.garnet,m.glow,0,y-1.13,.635,.26,.77,.32,ice,0,0,0,95)
      }else if(id===37){
        for(let i=0;i<6;i++){
          const b=i*PI/3
          face(cube,m.bronze,.906*sin(b),y+.906*cos(b),.53,.573,1.44,.227,gold,0,0,.49-b,109)
        }
        face(disc,m.glow,0,y,.72,.34,.34,1,fire,0,0,0,94)
      }else for(const k of [-1,0,1]){
        const d=2.46-.86*Math.abs(k)
        face(cube,m.bronze,k*.91,y-.918+d/2,.572,.52,d,.32,gold,0,0,0,106)
        face(cube,m.glow,k*.91,y-.92+d,.592,.68,.185,.37,fire,0,0,0,94)
      }
    }
    for(const d of sides){
      if(!e.stair){
        p(cube,m.stone,d*3.22,3.5,0,1.23,7,.75,iron,0,0,0,shellRange)
        p(kit.clusteredPier,m.edge,d*3.19,0,0,.66,7,.66,silver)
        for(const y of [.19,1.34,5.45,6.81])p(kit.abacus,m.bronze,d*3.19,y,0,.79,.23,.79,copper,0,0,0,45)
      }
      p(kit.archivolt,m.edge,0,0,d*.69,width,7.65,.76,silver,d<0?PI:0,0,0,124)
      p(kit.giltRib,m.bronze,0,0,d*.76,width,7.64,.37,gold,d<0?PI:0,0,0,72)
      p(kit.garnet,m.glow,0,7.35,d*.89,.35,1.59,.22,gate?fire:ice,0,0,0,122)
    }
    if(port){
      p(cube,m.plain,0,3.51,0,5.28,7,.58,iron,0,0,0,shellRange)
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
    const heading=Math.atan2(gate.trigger.x-a,gate.trigger.z-b)
    const control=front(put,a,y,b,heading)
    put(kit.abacus,m.edge,a,y,b,.93,.32,.93,iron)
    control(kit.clusteredPier,m.bronze,0,.29,0,.433,1.41,.433,y< -40?0x41817e:iron)
    for(const v of [.32,.57,1.53,1.69])
      control(kit.ferrule,m.bronze,0,v,0,.534,.096,.534,v===1.53?copper:gold)
    control(drum,m.bronze,0,1.32,0,.161,1.32,.161,copper,0,q)
    control(kit.garnet,m.glow,0,1.73,0,.223,.891,.247,ice)
    control(kit.lampBell,m.bronze,0,2.46,0,1.03,.651,1.03,gold)
    for(let i=0;i<4;i++){
      const a=i*q
      control(drum,m.bronze,.231*sin(a),2.087,.231*cos(a),.034,.844,.034,copper)
    }
    control(kit.ratchet,m.bronze,0,1.32,-.52,1.28,1.28,1.41,copper)
    control(kit.star,m.glow,0,1.32,-.672,.211,.32,.39,ice,PI)
    lanterns.push(V(a,y+2,b))
    const wheel=actor(gate.name,a+.54*sin(heading),y+1.32,b+.54*cos(heading),heading,gate,60,1.24,
      (mat,t)=>mat.makeRotationZ(4.2*fade(t,0,1)))
    wheel(ring,m.bronze,0,0,0,.683,.683,2.35,gold)
    wheel(kit.dialRim,m.bronze,0,0,0,.39,.39,1.62,gold)
    for(let i=0;i<3;i++)wheel(cube,m.bronze,0,0,0,.086,1.39,.13,gold,0,0,0,i*PI/3)
    wheel(cube,m.glow,0,.684,.09,.123,.138,.27,ice)
  }
  const update=finish()
  return (dt,pos)=>update(dt,pos,stage.value)
}

export function buildDistrict(parts){
  city(parts)
  masonry(parts)
  galleries(parts)
  // Use district ranges. The castle's candle and thin drum vanish at
  // 16/19 m, closer than the shoulder view of some furnaces and hoists.
  const works={...parts,drum:new T.CylinderGeometry(1,1,1,12),flame:parts.flame.clone()}
  const motions=[buildHall(works),buildMachines(works),buildWater(works),portals(works)]
  furnish(works,height)
  // Floor inlays identify the hall, bridge and the independent seal pad.
  // They do not add a collider or cover the altar; the winch has its own model.
  for(const [id,cell] of needleMarks.slice(1)){
    const {x,h,z}=parts.layout.zones.get(id).cells.find(t=>t.cell===cell)
    parts.put(parts.ring,parts.m.bronze,x,h+.092,z,1.23,1.23,.45,gold,0,q,0,64)
    parts.box(x,h+.112,z,.13,.03,1.86,parts.m.glow,fire,.33,61)
    parts.box(x+.69,h+.111,z-.36,.46,.03,.11,parts.m.bronze,gold,-.33,55)
  }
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
