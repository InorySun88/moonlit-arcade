import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,join,tube,clamp,fade} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'

const iron=0x41414f,steel=0x9dabc6,green=0x498884,copper=0xb36339,brass=0xe7a95c,gilt=0xffda8a
const coal=new T.Color(3.7,.385,.054),liquid=new T.Color(11,2.21,.14),ice=new T.Color(.14,1.86,2.51)
const sides=[-1,1],q=PI/2,bay=7.6

export function buildMachines({scene,layout,stage,put,kit,m,cube,disc,drum,flame,lanterns}){
  const metal=m.bronze
  const center=id=>layout.zones.get(id).center
  function station(id,u,v,w,d,h,r=0){
    const t=center(id),x=t.x+u,z=t.z+v
    if(h)Object.assign(layout.block(x,z,w,d,h),{layer:t.h,angle:r})
    return front(put,x,t.h,z,r)
  }
  function light(id,u,h,v){
    const t=center(id)
    lanterns.push(V(t.x+u,t.h+h,t.z+v))
  }
  function foot(p,w,d,y=.35){
    p(kit.plinth,metal,0,0,0,w,y,d,iron)
    p(kit.plinth,metal,0,y,0,w*.95,.092,d*.95,brass)
  }
  function vat(p,y,r,depth,water=false){
    const tint=water?ice:liquid
    p(kit.basin,metal,0,y,0,r,depth,r,water?green:copper)
    p(disc,m.tide,0,y+depth*.841,0,r*1.05,r*1.05,1,tint,0,-q)
    p(kit.dialRim,metal,0,y+depth*.9,0,r*1.16,r*1.16,r,brass,0,-q)
    for(let i=0;i<8;i++){
      const a=i*PI/4,x=sin(a),z=cos(a)
      p(kit.grilleSpike,metal,x*r,y,z*r,r*.64,depth*1.67,r*.64,brass,a,-.16,0,37)
      if(!water)p(flame,m.flame,x*r*.71,y+depth*.93,z*r*.71,.16,.38+.21*sin(i*3.73),.17,coal,a,0,0,41)
    }
  }

  // The channel projects past the shell and discharges into the receiver below.
  const pot=station(20,3.8,-18.44)
  const shell=new T.LatheGeometry([[0,0],[2.8,0],[3.16,.22],[3.5,1.1],[3.92,4.05],[4.16,4.23],
    [4.16,4.76],[3.74,4.76],[3.25,1.18],[2.7,.55],[0,.55]].map(a=>new T.Vector2(...a)),32)
  pot(shell,metal,0,6.1,0,1,1,1,iron)
  pot(disc,m.tide,0,10.79,0,3.75,3.75,1,liquid,0,-q)
  for(const [y,r] of [[6.44,3.26],[7.29,3.56],[10.24,4.06],[10.87,4.11]])
    pot(kit.dialRim,metal,0,y,0,r,r,2.32,brass,0,q)
  for(let i=0;i<16;i++){
    const a=i*PI/8,x=sin(a),z=cos(a)
    pot(kit.archivolt,metal,x*3.95,7.16,z*3.95,.736,2.82,.24,brass,a,-.144,0,64)
    pot(kit.sun,metal,x*3.89,8.5,z*3.89,.41,.835,.57,gilt,a,.03,0,49)
    pot(kit.grilleSpike,metal,x*4.11,10.5,z*4.11,.74,1.04,.74,gilt,a,q,0,46)
    pot(flame,m.flame,x*3.23,10.87,z*3.23,.27,.42+.35*cos(i*3.5),.28,coal,a)
  }
  // The split ribs of the support cradle curl into three claws at each foot.
  for(let i=0;i<4;i++){
    const a=i*q+PI/4
    const leg=front(pot,3.51*sin(a),5.19,3.51*cos(a),a)
    leg(kit.volute,metal,0,.19,.4,1.54,3.77,.82,brass,-q)
    leg(kit.abacus,metal,0,.74,.45,.57,.64,.67,copper,0,PI)
    for(const d of [-1,0,1])leg(kit.grilleSpike,metal,d*.29,-.14,.92,.91,1.85,.99,gilt,0,-.59)
  }
  for(const r of [1.52,2.63])pot(kit.dialRim,m.glow,0,6.07,0,r,r,.87,coal,0,q)
  for(const s of sides){
    pot(drum,metal,s*4.77,9.53,0,.65,3.35,.65,copper,0,0,q)
    pot(kit.dialRim,metal,s*5.42,10.09,0,1.24,1.55,4.61,brass)
    pot(kit.clusteredPier,metal,s*5.42,11.37,0,.31,10.59,.31,iron)
    for(let i=0;i<7;i++)pot(kit.link,metal,s*5.42,12.06+1.37*i,0,1.25,1.22,1.84,brass,i%2*q,0,0,58)
    pot(kit.plinth,metal,s*.67,10.45,4.52,.163,.63,1.21,brass)
    light(20,3.8+2.7*s,10.99,-14.78)
  }
  pot(kit.plinth,metal,0,10.47,4.46,.71,.28,1.21,iron)
  const pour=tube([[0,10.85,3.36],[0,10.85,5.4],[0,10.39,5.95],[0,8.7,6.54],[0,1.1,7.04]],.32,10,24)
  pot(pour,m.tide,0,0,0,1.48,1,1,liquid)
  const catchpot=station(20,3.8,-11.4,2.27,2.27,2.1)
  foot(catchpot,2.23,2.23)
  vat(catchpot,.44,1.83,1.73)
  light(20,3.8,2.74,-11.4)
  for(const s of sides)for(const u of [-11.4,11.4]){
    const p=station(20,u,11.4*s,1.63,1.63,22)
    foot(p,1.63,1.63)
    p(kit.clusteredPier,metal,0,.44,0,.87,21.56,.87,green)
    for(const y of [1.17,5.62,18.71,21.12])p(drum,metal,0,y,0,1.23,.53,1.23,brass)
    p(kit.archivolt,metal,0,4.53,1.19,.82,2.77,.74,gilt)
    p(kit.ogive,m.glow,0,4.54,1.04,.75,2.65,.14,coal)
  }
  for(const u of [-11.4,11.4])pot(cube,metal,u-3.8,20.51,18.44,1.47,1.86,39,iron)
  pot(cube,metal,-3.8,20.54,0,24,1.67,1.46,copper)

  // A pin fixed off the axis of each driver runs in a slot in the rocker.
  // Both pairs share rigid batches. The return pair works half a turn later.
  const hammers=center(45),pawl=center(46),lock=layout.survey.devices[0]
  function rigid(parts,tint,name,n=4){
    return moving(scene,join(parts),metal,tint,name,n)
  }
  const piece=(g,x,y,z,w,h,d,a=0)=>g.clone().scale(w,h,d).rotateZ(a).translate(x,y,z)
  const crank=rigid([piece(kit.ratchet,0,0,0,8.3,8.3,6),
    piece(kit.dialRim,0,0,.42,2.63,2.63,2.2),piece(drum.clone().rotateX(q),0,1.58,1.12,.32,.32,2.48),
    ...sides.map(s=>piece(cube,s*1.34,0,.44,2.4,.25,.21))],copper,'偏心齿轮')
  const arm=rigid([piece(kit.slab,8.26,0,0,2.17,3.62,2.21),
    piece(cube,7.19,0,0,1.19,.76,.86),...sides.map(s=>piece(cube,3.31,s*.51,0,6.61,.29,.82))],steel,'双槽锤臂')
  const gilding=rigid([piece(kit.dialRim,0,0,.02,.84,.84,8.6),
    ...sides.flatMap(s=>[piece(kit.slab,8.26,1.3*s,0,2.32,.27,2.36),
      piece(kit.crownMark,8.26,-.57,1.17*s,.87,1.23,.1),
      piece(kit.sun,8.26,-.66,1.2*s,.49,.66,.1),
      piece(cube,3.31,s*.51,.427,6.53,.089,.039)])],brass,'鎏金锤箍')
  for(const s of sides)for(const k of sides){
    const p=station(45,s*11.4,k*11.4,2.07,2.33,13.9)
    foot(p,2.07,2.33,.63)
    for(const v of [-1.72,1.72]){
      p(kit.clusteredPier,metal,0,.72,v,.98,9.41,.46,iron)
      p(kit.plinth,metal,0,9.86,v,1.18,.39,.62,brass)
      p(kit.dialRim,metal,0,9.76,v,.87,.87,7.4,brass)
      p(kit.sun,m.glow,0,9.76,1.39*v,.51,.57,.42,coal)
    }
    for(const side of sides)for(let n=0;n<6;n++){
      const a=.18+.193*n
      p(side<0?kit.leftPinion:kit.pinion,metal,0,10.14,0,1.43,4.71-.23*n,1.37,n%2?brass:steel,0,0,-side*a)
    }
    p(kit.pinnacle,metal,0,10.03,0,.88,4.19,.88,brass)
    p(drum,metal,0,9.76,0,.47,4.92,.47,iron,0,q)
    p(cube,metal,-s*1.91,9.76,0,3.88,1.09,.61,iron)
    const a=station(45,s*3.8,k*11.4,1.92,1.72,4.32)
    foot(a,1.92,1.72,.64)
    a(kit.abacus,metal,0,.72,0,1.29,2.71,1.18,green)
    a(kit.plinth,metal,0,3.36,0,1.83,.68,1.68,iron)
    a(cube,m.glow,0,4.13,0,3.06,.187,2.52,coal)
    light(45,s*3.8,4.58,k*11.4)
  }
  const paw=rigid([piece(kit.slab,1.94,0,0,4.39,.61,.71),
    piece(kit.grilleSpike,3.83,-1.43,0,4.39,3.23,4.39),
    piece(kit.dialRim,0,0,0,.67,.67,6.62)],brass,'止锤棘爪',1)
  const p=station(46,-3.8,-11.4,2.14,1.79,9.66)
  foot(p,2.14,1.79)
  p(kit.clusteredPier,metal,0,.44,0,1,6.39,.88,iron)
  p(kit.ratchet,metal,0,6.66,1,7.08,7.08,6,copper)
  p(kit.dialRim,metal,0,6.66,1.37,1.99,1.99,1.58,brass)
  p(kit.sun,m.glow,0,6.66,1.55,1.48,1.48,.42,coal)
  p(cube,metal,-2,9.94,0,4.54,.83,.88,iron)
  p(drum,metal,-3.8,9.94,.76,.32,2.57,.32,copper,0,q)
  p(kit.clusteredPier,metal,-3.8,9.58,0,.274,3.42,.274,brass)

  const spout=tube([[0,0,0],[0,4.4,0],[0,5.17,.42],[0,5.25,1.05],[0,4.83,1.51]],.23)
  function sluice(p,height){
    foot(p,2.33,2.29)
    vat(p,.44,1.83,1.3,true)
    for(const s of sides){
      p(spout,metal,s*1.04,.39,-1.53,1,1,1,green)
      p(kit.lampBell,metal,s*1.04,5.05,0,1.1,1.82,1.1,brass)
      p(drum,m.tide,s*1.04,3.3,0,.143,3.49,.143,ice)
      p(kit.dialRim,m.glow,s*1.04,1.54,0,.32,.32,.39,ice,0,q)
      for(const y of [1.53,2.83,4.59])p(drum,metal,s*1.04,y,-1.53,.37,.14,.37,brass)
    }
    p(kit.ratchet,metal,0,3.37,-1.53,2.43,2.43,2.41,brass)
    p(drum,metal,0,(height+4.2)/2,-1.53,.22,height-4.2,.22,green)
    p(cube,metal,0,3.39,-1.53,2.09,.24,.33,iron)
  }
  for(const u of [-11.4,11.4]){
    for(const v of [-11.4,3.8,19])sluice(station(61,u,v,2.32,2.29,19),19)
    const run=station(61,u,2.27)
    for(const y of [7.63,13.75]){
      run(drum,metal,0,y,0,.56,31.79,.56,green,0,q)
      for(let k=-2;k<=2;k++)run(drum,metal,0,y,k*bay,.73,.44,.73,brass,0,q)
    }
  }
  for(const u of [-3.8,3.8]){
    const p=station(61,u,-11.4,2.44,2.44,19)
    foot(p,2.44,2.44)
    vat(p,.44,2,1.26,true)
    const y=u<0?1.41:4.22
    p(kit.lampBell,metal,0,y,0,5.12,11.53,5.12,u<0?green:copper)
    for(const [h,r] of [[.29,1.84],[.53,1.72],[2.41,1.07],[3.15,.82]])
      p(kit.dialRim,h===.29?m.glow:metal,0,y+h,0,r,r,1.15,h===.29?(u<0?ice:coal):brass,0,q)
    p(kit.link,metal,0,y+4.1,0,1.84,1.14,1.79,brass)
    p(drum,metal,0,(y+23.12)*.5,0,.127,14.88-y,.127,iron)
    for(let i=0;i<10;i++){
      const a=i*tau/10
      p(kit.sun,metal,1.34*sin(a),y+1.49,1.34*cos(a),.32,.67,.49,gilt,a,-.3)
    }
  }

  // The beds sit at the junction of four walkable tiles. Wide shafts, yokes
  // and overhead carriers can span the aisles, but their feet stop short.
  function rows(id,us,vs,w,d,h,build,r=0){
    let k=0
    for(const u of us)for(const v of vs){
      const a=u*3.8,b=v*3.8
      build(station(id,a,b,w,d,h,r),k++,a,b)
    }
  }
  const pair=[-3,3],long=[-5,-1,3],both=[-3,1]
  rows(7,[-5,-3,3,5],both,1.71,1.55,3.52,(p,k)=>{
    foot(p,1.71,1.55)
    const h=1.16+.47*(k%3)
    p(kit.abacus,metal,0,h+.44,0,1.38,h,1.38,copper,0,PI)
    p(kit.dialRim,metal,0,h+.85,0,.57,.69,2.37,brass)
    p(kit.sun,metal,0,.98,1.29,.43,.44,.43,gilt)
  })
  function spindle(p,k){
    foot(p,2.17,1.46)
    for(const s of sides){
      p(kit.clusteredPier,metal,1.59*s,.44,0,.37,2.27,.48,iron)
      p(kit.dialRim,metal,1.27*s,1.91,0,1.31,1.31,2.51,brass,q)
    }
    p(drum,metal,0,1.91,0,.29,4.14,.29,steel,0,0,q)
    for(let i=-5;i<=5;i++)p(drum,metal,.213*i,1.91,0,.93,.196,.93,k%2?copper:green,0,0,q,44)
  }
  rows(8,pair,both,2.17,1.46,3.24,spindle)
  for(const u of pair){
    const p=station(8,u*3.8,0)
    for(const x of [-.7,0,.7])p(drum,metal,x,2.82,-3.8,.058,15.2,.058,brass,0,q)
  }
  rows(9,pair,[-5,1,5],2.19,1.49,3.68,(p,k)=>{
    spindle(p,k)
    p(kit.ratchet,metal,2,1.91,0,3.63,3.63,1.91,brass,q)
    p(cube,metal,2.07,2.61,-.4,.16,1.66,.16,steel,0,-.51)
    if(k!==1)p(drum,metal,1.81,3.29,-.77,.14,.73,.14,copper,0,0,q)
  },q)
  function stock(p,k){
    foot(p,2.18,1.57)
    for(let i=0;i<3+k%4;i++)for(const s of sides)
      p(kit.plinth,metal,0,.45+i*.51,.71*s,1.89,.5,.68,k%3?steel:iron)
    for(const s of sides)p(cube,metal,s*1.23,.45+(3+k%4)*.254,0,.16,(3+k%4)*.509,2.94,brass)
  }
  rows(10,[-7,-3,3,5,9],[-3,3],2.18,1.57,3.57,stock)
  for(const v of [-19,11.4]){
    const p=station(11,0,v)
    p(kit.clusteredPier,metal,0,8.32,0,.27,4.68,.27,green)
    p(kit.dialRim,metal,0,8.36,0,.68,.68,1.29,brass)
    p(cube,metal,0,8.31,0,9.18,.32,.38,brass,0,0,.17)
    for(const s of sides){
      const pan=station(11,s*3.8,v,1.79,1.79,9.4)
      pan(kit.basin,metal,0,2.43+.65*s,0,1.45,1.27,1.45,copper)
      for(const u of sides)pan(drum,metal,.78*u,5.84+.65*s,0,.052,5.01,.052,brass,0,0,.303*u)
    }
  }
  rows(12,[-7,-3,3,7],[-5,-1,5],1.79,1.71,13,(p,k)=>{
    const y=1.27+k%4*.77
    p(kit.plinth,metal,0,y,0,1.71,3.47,1.64,iron)
    for(const h of [y+.35,y+2.84])p(kit.plinth,metal,0,h,0,1.79,.22,1.71,brass)
    for(const s of sides)p(drum,metal,s,8.17+y*.5,0,.144,9.66-y,.144,green)
    p(kit.sun,m.glow,0,y+1.74,1.67,.47,1,.34,ice)
  })
  rows(13,[-1,1],[-3,3],2.17,1.46,3.24,spindle,q)
  rows(14,[-9,-5,3,7],[-3,1],2.23,2.23,1.98,(p,k)=>{
    foot(p,2.23,2.23)
    p(kit.basin,metal,0,.44,0,1.81,1.43,1.81,iron)
    for(let n=0;n<8;n++)p(kit.slab,metal,sin(n*2.4),1.47+.21*cos(n*k),cos(n*2.4),1,.63,.81,steel,n,.34,.29)
  })
  rows(15,[-7,1,7],[3],2.39,1.73,4.53,(p,k)=>{
    for(const s of sides)for(const t of sides)p(kit.ratchet,metal,s*1.46,.81,t*1.45,2,2,2.11,brass)
    p(kit.plinth,metal,0,1.07,0,2.39,.5,1.71,iron)
    if(k!==1)p(kit.lampBell,metal,0,1.57,0,4.29,8.89,4.29,green)
  })
  for(const s of sides)station(15,0,11.4)(cube,metal,0,.012,s*1.45,65.32,.023,.185,brass)

  function bin(p,k){
    foot(p,2.36,1.69)
    p(kit.plinth,metal,0,.44,0,2.15,.86,1.5,k%2?0xb89777:0x907463)
    for(const s of sides){
      p(cube,metal,0,.91,s*1.52,4.56,1.14,.139,green)
      p(cube,metal,s*2.21,.91,0,.14,1.14,3,green)
    }
  }
  rows(16,pair,[-5,3],2.36,1.69,1.51,bin)
  rows(17,[-7,-3,3,7],pair,2.36,1.69,3.34,(p,k)=>{
    bin(p,k)
    p(kit.lampBell,metal,0,1.27,0,3.74,5.89,3.74,k%2?iron:green)
  })
  function casting(p,k,tint){
    foot(p,2.15,2.15)
    const h=6.94+2*(k%3)
    p(kit.lampBell,metal,0,.44,0,5.37,h,5.37,tint)
    p(kit.dialRim,metal,0,.74,0,1.91,1.91,1.32,brass,0,q)
    p(kit.dialRim,metal,0,.78+h*.31,0,.62,.67,2.29,brass)
  }
  rows(18,[-5,-3,3,5],[-5,-1,3],2.15,2.15,4.89,(p,k)=>casting(p,k,0xb97d62))
  rows(19,pair,[-5,1,5],2.03,1.72,4.52,(p,k)=>{
    foot(p,2.03,1.72,.78)
    for(const s of sides){
      p(kit.dialRim,metal,.74*s,2.29,0,.94,1.51,4.1,k%2?green:copper)
      p(kit.pinion,metal,-.42*s,1.02,0,1.09,1.49,.83,gilt,s===1?0:PI)
    }
    p(kit.pinnacle,metal,0,.86,0,.62,3.6,.62,brass)
  })
  rows(21,[-7,-3,1,5,9],both,2.15,2.15,4.91,(p,k)=>casting(p,k,0xe7caa6))
  rows(22,[-5,5],pair,1.89,1.89,4.11,(p,k,a,b)=>{
    foot(p,1.89,1.89)
    for(let j=0;j<5;j++){
      const angle=j*tau/5
      p(kit.grilleSpike,metal,1.07*sin(angle),.41,1.07*cos(angle),3.31,6.64,3.31,iron,angle,-.23)
    }
    p(flame,m.flame,0,1.26,0,.51,1.26,.54,coal)
    light(22,a,2,b)
  })
  function hearth(id,us,vs,cold=false){
    rows(id,us,vs,2.31,2.31,13,(p,k,a,b)=>{
      foot(p,2.31,2.31)
      p(drum,metal,0,2.91,0,2.02,4.94,2.02,k%2?green:iron)
      p(kit.lampBell,metal,0,5.21,0,6.11,8.31,6.11,copper)
      p(drum,metal,0,10.31,0,.74,5.38,.74,iron)
      for(const y of [5.1,7.89,10.62])p(drum,metal,0,y,0,y<6?2.16:.94,.28,y<6?2.16:.94,brass)
      for(const s of sides){
        const r=s>0?0:PI
        p(kit.ogive,m.glow,0,.61,s*2.07,1.17,3.95,.13,cold?ice:coal,r)
        p(kit.archivolt,metal,0,.61,s*2.21,1.21,4.06,.46,brass,r)
        for(let i=-2;i<=2;i++)p(cube,metal,i*.41,2.44,s*2.17,.124,3.82-Math.abs(i)*.63,.17,iron)
        if(!cold)light(id,a,2.63,b+s*2.57)
      }
    })
  }
  hearth(23,[-5,5],[-5,1,5])
  rows(24,[-5,5],[-5,-1,3],1.45,1.45,13,p=>{
    p(drum,metal,0,6.5,0,1.26,13,1.26,iron)
    for(let y=1;y<13;y+=.9)p(kit.plinth,metal,0,y,0,1.45,.19,1.45,brass)
  })
  rows(25,[-7,3,7],pair,2.36,1.69,2.11,(p,k)=>{
    bin(p,k)
    for(let j=0;j<11;j++)p(kit.slab,metal,1.61*sin(j),1.44+.11*cos(j*k),cos(j*1.71),.68,.16,.79,k%2?copper:0xcc8b6a,j,.55,j)
  })
  rows(46,[-7,5],[3],2.17,1.46,3.27,spindle)
  for(const v of [-11.4,11.4]){
    const p=station(47,0,v)
    p(drum,metal,0,6,0,.73,41.7,.73,iron,0,0,q)
    for(let i=0;i<10;i++)p(cube,metal,0,6+.73*sin(i*tau/10),.73*cos(i*tau/10),40.37,.16,.15,brass,0,-i*tau/10)
    for(const x of [-19,-11.4,11.4,19]){
      const column=station(47,x,v,1.58,1.58,7.02)
      foot(column,1.58,1.58)
      column(kit.clusteredPier,metal,0,.44,0,.87,5.32,.87,green)
      p(kit.ratchet,metal,x,6,0,7.51,7.51,6.61,copper,q)
    }
  }
  rows(48,[-3,5],[-5,1,5],1.97,1.51,6.3,(p,k)=>{
    foot(p,1.97,1.51)
    for(const s of sides)p(kit.clusteredPier,metal,0,.44,s*.96,.59,5.42,.43,green)
    p(drum,metal,0,5.51,0,.46,2.95,.46,brass,0,q)
    p(cube,metal,0,5.51,0,9.4,.43,.83,iron,0,0,k%2?.28:-.28)
    p(kit.abacus,metal,4.19,4.58+(k%2?1.19:-1.19),0,.61,1.46,.62,brass)
  })
  rows(49,[-5,-3,3,5],pair,1.97,1.42,2.14,p=>{
    foot(p,1.97,1.42)
    p(kit.abacus,metal,0,.45,0,1.16,1.17,.96,copper)
    p(kit.plinth,metal,0,1.61,0,1.91,.5,1.31,steel)
  })
  rows(45,[-7,7],[-7,-3,3,7],1.75,1.75,21,(p,k)=>{
    foot(p,1.75,1.75)
    p(kit.clusteredPier,metal,0,.44,0,.91,20.56,.91,iron)
    for(const y of [1.71,8.7,15.29,19.72])p(drum,metal,0,y,0,1.24,.44,1.24,k%2?copper:brass)
    for(const y of [5.81,12.69])p(kit.ratchet,metal,0,y,1.09,6.19,6.19,3.34,brass)
  })
  rows(20,[-5,7],[-5,1,5],2.15,2.15,4.94,(p,k)=>casting(p,k,k%2?green:copper))
  const spring=tube(Array.from({length:61},(_,i)=>[1.12*sin(i*q/2),i*.113,1.12*cos(i*q/2)]),.15,5,90)
  rows(50,[-5,3,7],[-5,1],1.77,1.77,13,(p,k)=>{
    foot(p,1.77,1.77)
    p(drum,metal,0,6.71,0,.36,12.57,.36,iron)
    p(spring,metal,0,1.22,0,1,1,1,k%2?copper:steel,0,0,0,51)
    for(const y of [.93,8.06])p(kit.ratchet,metal,0,y,0,4.17,4.17,4.29,brass,0,q)
  })
  rows(51,pair,[-5,-1,3],1.89,1.45,6.37,(p,k)=>{
    foot(p,1.89,1.45)
    p(kit.clusteredPier,metal,0,.44,0,.47,4.38,.54,green)
    p(kit.ratchet,metal,0,4.3,.67,4.97,4.97,4.1,copper)
    p(kit.dialRim,metal,0,4.3,.97,1.43,1.43,1.22,brass)
    p(drum,metal,sin(k)*.95,4.3+cos(k)*.95,1.16,.29,.51,.29,steel,0,q)
    p(kit.sun,m.glow,sin(k)*.95,4.3+cos(k)*.95,1.46,.23,.23,.39,ice)
  },q)
  rows(52,[-5,-1,3,7],[-5,3],2.32,1.74,1.64,p=>{
    foot(p,2.32,1.74)
    for(let i=-2;i<=2;i++)p(drum,metal,i*.81,1,0,.39,3.18,.39,steel,0,q)
    for(const s of sides)p(cube,metal,0,1,s*1.54,4.52,.41,.22,copper)
  })
  for(const u of pair){
    const p=station(53,u*3.8,0)
    p(kit.plinth,metal,0,6.84,0,.8,.29,12.43,iron)
    for(const s of sides)p(cube,metal,.69*s,7.26,0,.22,.67,24.92,brass)
    p(cube,m.glow,0,7.43,0,1.18,.26,24.78,coal)
    for(const v of pair){
      const b=station(53,u*3.8,v*3.8,2.13,2.14,7.57)
      foot(b,2.13,2.14)
      vat(b,.44,1.67,1.64)
      b(drum,m.tide,0,4.3,0,.28,5.17,.28,liquid)
      light(53,u*3.8,2.63,v*3.8)
    }
    for(const v of [-5,5]){
      const b=station(53,u*3.8,v*3.8,1.07,1.11,7.32)
      b(kit.clusteredPier,metal,0,0,0,.93,6.86,.93,green)
    }
  }
  rows(54,[-5,-1,3,7],pair,2.24,2.24,2.43,(p,k,a,b)=>{
    foot(p,2.24,2.24)
    vat(p,.44,1.79,1.62)
    light(54,a,2.51,b)
  })
  hearth(55,pair,[-7,-1,5])
  rows(56,[-5,-3,3,5],pair,2.07,1.89,5.7,(p,k)=>{
    foot(p,2.07,1.89)
    for(let i=0;i<6;i++){
      p(kit.abacus,metal,0,.44+i*.65,0,1.74,.37,1.6,k%2?copper:green)
      p(kit.abacus,metal,0,1.09+i*.65,0,1.74,.31,1.6,iron,0,PI)
    }
    p(kit.ratchet,metal,0,4.44,1.51,2.97,2.97,2.1,brass)
    p(drum,metal,0,4.23,0,1.82,.19,1.82,brass)
  })
  rows(57,[-7,-3,3,7],[-5,-1,3],2.36,1.69,1.56,bin,q)
  hearth(58,[-7,-3,3,7],[-5,5],true)
  rows(59,pair,[-5,3],2.33,2.29,13,p=>sluice(p,13))
  rows(60,pair,[-7,-3,3,7],2.15,2.15,4.91,(p,k)=>casting(p,k,k%2?green:copper))
  rows(62,pair,[-9,-5,-1,3,7],1.46,1.46,13,(p,k)=>{
    const h=2.29+k%3
    p(drum,metal,0,6.5+h*.5,0,.104,13-h,.104,iron)
    p(kit.ratchet,metal,0,11.49,0,2.92,2.92,3.42,brass,q)
    p(kit.link,metal,0,h,0,1.54,1.63,1.78,copper)
    p(kit.volute,metal,0,h-2.13,.28,1.49,1.77,.45,brass)
  })
  rows(63,[-7,-3,3,7],[-7,3,7],1.56,1.56,13,(p,k)=>{
    foot(p,1.56,1.56)
    p(kit.clusteredPier,metal,0,.44,0,1.26,12.56,1.26,k%2?green:iron)
    for(const y of [1.84,6.11,10.51])p(drum,metal,0,y,0,1.43,.39,1.43,brass)
    p(kit.dialRim,metal,0,3.5,1.27,.94,.94,2.42,copper)
    p(disc,m.glow,0,3.5,1.32,.87,.87,1,ice)
    p(cube,metal,0,3.5,1.37,.092,1.54,.082,iron,0,0,k*.79)
  })
  rows(64,[-7,-3,3,7],[-5,1,5],2.18,1.57,3.57,(p,k)=>{
    stock(p,k)
    for(let i=0;i<6;i++)p(kit.link,metal,0,1.43+(k%4)*.51+i*1.05,0,1.11,1.01,1.39,brass,i*q,0,0,42)
    p(drum,metal,0,10,0,.087,6,.087,iron)
  })

  const base=new T.Matrix4(),local=new T.Matrix4()
  const phases=[0,PI,0,PI]
  let brake=+lock.open
  function animate(dt,pos){
    const near=!stage.value&&(!pos||Math.hypot(pos.x-hammers.x,pos.y-hammers.h,pos.z-hammers.z)<90)
    const atPawl=!stage.value&&(!pos||Math.hypot(pos.x-pawl.x,pos.y-pawl.h,pos.z-pawl.z)<73)
    const last=brake
    brake=clamp(brake+(lock.open?1:-1)*dt*2)
    const eased=fade(brake,0,1)
    paw.visible=atPawl
    if(!dt||last!==brake)place(paw,base.makeRotationZ(.43-.54*eased).setPosition(pawl.x-7.6,pawl.h+9.94,pawl.z-11.4))
    crank.visible=arm.visible=gilding.visible=near
    if(dt&&last===brake&&(!near||brake===1))return
    let index=0
    for(const s of sides)for(const k of sides){
      // Continue forward to the top of the stroke while the pawl seats.
      const current=phases[index]
      const phase=phases[index]=lock.open
        ?current+((tau+.43-current)%tau)*(brake===1?1:dt*2/(1-last))
        :(current+dt*1.91*(1-eased))%tau
      const tilt=Math.atan2(1.58*cos(phase),3.8-1.58*sin(phase))
      const x=hammers.x+s*11.4,y=hammers.h+9.76,z=hammers.z+11.4*k
      base.makeRotationY(s<0?0:PI).setPosition(x-3.8*s,y,z+.64*s)
      crank.setMatrixAt(index,base.multiply(local.makeRotationZ(phase)))
      base.makeRotationY(s<0?0:PI).setPosition(x,y,z-.69*s).multiply(local.makeRotationZ(tilt))
      arm.setMatrixAt(index,base)
      gilding.setMatrixAt(index++,base)
    }
    for(const mesh of [arm,gilding,crank]){
      mesh.instanceMatrix.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
  animate(0)
  return animate
}
