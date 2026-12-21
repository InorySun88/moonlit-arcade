import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,fade,join} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'

const q=PI/2,sides=[-1,1]
const slate=0x525f78,iron=0x353542,patina=0x408984,copper=0xb96c46,gold=0xffc371,silver=0xc5d6eb
const aqua=new T.Color(.19,1.62,1.72),ice=new T.Color(.47,1.27,2.5),ember=new T.Color(4.3,.85,.12)

export function buildWater({layout,scene,stage,kit,m,put,disc,drum,cube,lanterns}){
  const metal=m.bronze,{actor,finish}=mechanisms({scene,moving,place})
  const vent=layout.survey.devices[5],center=id=>layout.zones.get(id).center
  function at(id,u,v,w,d,h,yaw=0){
    const t=center(id),x=t.x+u,z=t.z+v
    if(h)Object.assign(layout.block(x,z,w,d,h),{angle:yaw,layer:t.h})
    return front(put,x,t.h,z,yaw)
  }
  function foot(p,w=1.86,d=w){
    p(kit.plinth,metal,0,0,0,w,.28,d,iron)
    p(kit.plinth,metal,0,.28,0,w*.94,.08,d*.94,gold)
  }
  function pool(p,r=1.93){
    foot(p,r)
    p(kit.basin,metal,0,.36,0,r*.82,1.18,r*.82,patina)
    p(disc,m.tide,0,1.34,0,r*.86,r*.86,1,aqua,0,-q)
    p(kit.dialRim,metal,0,1.405,0,r*.98,r*.98,1.09,gold,0,-q)
  }
  function pillar(p,H){
    foot(p,1.4)
    p(kit.clusteredPier,m.edge,0,.36,0,1.06,H-.4,1.06,slate)
    for(const h of [.4,H-1.42]){
      p(kit.abacus,metal,0,h,0,1.38,1.04,1.38,patina)
      p(drum,metal,0,h+.94,0,1.39,.16,1.39,gold)
    }
    for(const s of sides)p(drum,metal,s*.56,H/2,.71,.128,H-2.27,.128,copper)
    p(kit.garnet,m.glow,0,1.75,1.02,.24,1.66,.25,ember)
  }
  // Each gauge is readable from the lever side. The roots of both needles
  // are on the spindle, so the smaller dial reports the same pressure.
  function gauge(id,u,y,v,r){
    const t=center(id),p=at(id,u,v)
    p(drum,metal,0,y,-.25,r,.52,r,iron,0,q)
    p(disc,m.glow,0,y,.024,r*.92,r*.92,1,aqua)
    p(kit.dialRim,metal,0,y,.06,r,r,r*1.23,gold)
    for(let i=-10;i<=10;i++){
      const a=i*.23
      p(cube,metal,.772*r*sin(a),y+.772*r*cos(a),.055,r*.035,r*(i%5?.095:.21),.047,iron,0,0,-a,45)
    }
    p(drum,metal,0,y,.16,r*.13,.24,r*.13,gold,0,q)
    const needle=actor('泄压指针',t.x+u,t.h+y,t.z+v+.15,0,vent,72,1.75,
      (mat,t)=>mat.makeRotationZ(-1.82+3.87*fade(t,.18,1)))
    needle(cube,metal,0,.29*r,0,r*.08,r,.072,0x4e192b)
  }
  const dial=at(88,-3.8,-3.8,1.35,1.1,4.59)
  foot(dial,1.35,1.1)
  dial(drum,metal,0,1.7,0,.47,2.77,.47,patina)
  for(const y of [.58,1.71,2.24])dial(kit.ferrule,metal,0,y,0,.6,.27,.6,gold)
  gauge(88,-3.8,3.24,-3.46,1.25)

  // Two pressure lines share a single transverse manifold. The arch and
  // the lower rim clear the axial passage even at the end of the stroke.
  const {x,h,z}=center(87),p=at(87,0,-19)
  p(drum,metal,0,10.7,-2,1.52,24,1.52,patina,0,0,q)
  p(kit.archivolt,metal,0,9,-1.4,11.4,10.56,1.48,gold)
  p(drum,metal,0,10.7,-.56,1.91,3.69,1.91,iron,0,q)
  p(kit.ratchet,metal,0,10.7,-.34,8.68,8.68,5.92,copper)
  p(kit.dialRim,metal,0,10.7,-.73,6.83,6.83,7.4,iron)
  p(kit.dialRim,m.glow,0,10.7,-.29,6.48,6.48,1,aqua)
  const valve=actor('卸压轮',x,h+10.7,z-19,0,vent,95,1.52,
    (mat,t)=>mat.makeRotationZ(PI*1.6*fade(t,0,1)))
  valve(kit.dialRim,metal,0,0,.38,6.31,6.31,8.4,patina)
  for(const r of [5.62,6.25])valve(kit.dialRim,metal,0,0,.86,r,r,.66,gold)
  for(let i=0;i<12;i++){
    const a=tau*i/12,u=sin(a),v=cos(a)
    valve(drum,metal,5.904*u,5.904*v,1.02,.14,.37,.14,gold,0,0,q)
    if(i%2)continue
    valve(cube,metal,u*3.5,v*3.5,.35,.48,4.65,.52,patina,0,0,0,-a)
    valve(kit.thorn,metal,u*2.46,v*2.46,.72,1.56,3.23,.38,gold,0,0,0,-a)
  }
  valve(kit.garnet,metal,0,5.41,1.13,.28,1.04,.25,gold)
  gauge(87,0,10.7,-17.65,2.34)
  for(const s of sides){
    const u=s*11.4
    pillar(at(87,u,-19,1.42,1.42,21),21)
    p(kit.ferrule,metal,s*8,10.7,-2,1.87,.68,1.87,gold,0,0,q)
    p(kit.pinion,metal,u,12.4,1.2,4.7,4.22,1.28,gold,s<0?PI:0)
    p(drum,metal,3.8*s,15.51,-2,1.02,9.52,1.02,patina)
    p(drum,metal,3.8*s,19.24,2.8,.85,9.6,.85,patina,0,q)
    p(drum,metal,3.8*s,17.99,7.6,.91,3.71,.91,copper)
    for(const y of [16.29,17.16,19.4])p(kit.ferrule,metal,s*3.8,y,7.6,1.23,.43,1.23,gold)
    p(kit.lampBell,metal,3.8*s,14.87,7.6,4.95,6.49,4.95,patina)
    p(kit.dialRim,m.glow,3.8*s,14.85,7.6,1.54,1.54,1.29,ice,0,-q)
    pool(at(87,3.8*s,-11.4,2.34,2.34,1.5),2.34)
    const jet=actor('卸压水柱',x+3.8*s,h+1.34,z-11.4,0,vent,89,1.75,(mat,t)=>{
      const r=1-.91*fade(t,.26,.93)
      mat.makeScale(r,1,r)
    })
    jet(drum,m.tide,0,6.77,0,.92,13.55,.92,aqua)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      jet(drum,m.tide,sin(a),6.77,cos(a),.065+.13*(i%2),13.55,.12,aqua)
    }
    jet(kit.dialRim,m.tide,0,.052,0,1.82,1.82,.65,aqua,0,0,-q)
  }

  // The east seal is framed by falling water. Small castings hang from
  // its crown on progressively shorter stems as they approach the sides.
  const gate=at(2,0,3.8)
  for(const s of sides){
    pillar(at(2,3.8*s,3.8,1.42,1.42,9.7),9.7)
    pool(at(2,3.8*s,11.4,1.96,1.96,1.5))
    gate(drum,metal,s*3.8,12.38,0,.7,5.94,.7,patina)
    gate(drum,metal,s*3.8,15.14,3.8,.64,8.72,.64,copper,0,q)
    gate(kit.lampBell,metal,s*3.8,13.29,7.6,3.59,6.28,3.59,gold)
    gate(drum,m.tide,s*3.8,7.32,7.6,.58,12.02,.58,ice)
    for(const v of [.74,4.2,7.33])gate(kit.ferrule,metal,s*3.8,15.14,v,.86,.31,.86,gold,0,q)
  }
  for(const [width,height,tint] of [[3.8,6.74,gold],[4.21,7.46,patina],[4.62,8.1,gold]])
    gate(kit.archivolt,metal,0,9.13,0,width,height,.89,tint)
  for(let i=-2;i<=2;i++){
    const y=10.6-Math.abs(i)*1.23
    gate(drum,metal,1.42*i,y+2.7,0,.1,4.6,.1,copper)
    gate(kit.lampBell,metal,1.42*i,y,0,1.91,3.12,1.91,gold)
    gate(kit.garnet,m.glow,1.42*i,y-1.11,0,.29,1.39,.3,aqua)
  }
  gate(kit.dialRim,metal,0,12.73,.29,1.79,1.79,2.73,patina)
  gate(kit.sun,metal,0,12.73,.56,1.34,1.85,1.08,gold)
  // Return arch over the twin falls. Its pendant faces the arrival from
  // the waterways, well above the traversable middle of the aisle.
  gate(cube,metal,0,14.28,7.6,7.68,.59,.66,patina)
  gate(kit.giltRib,metal,0,10.53,7.44,3.8,4.47,.279,gold,PI)
  for(const s of sides){
    gate(cube,metal,2.52*s,13.39,7.48,3.24,.196,.244,gold,0,0,-s*.63)
    gate(kit.pennon,m.plain,2.57*s,7.74,7.59,.571,6.61,.581,0x143652,PI)
    gate(kit.star,metal,2.57*s,10.58,7.46,.36,.67,.31,gold,PI)
    gate(drum,metal,s*1.02,12.79,7.57,.086,3.03,.086,copper)
    gate(kit.dialRim,metal,s*1.02,11.29,7.56,.24,.29,1.81,gold)
    gate(kit.garnet,m.glow,s*1.02,10.31,7.55,.171,.82,.18,ice)
  }
  gate(drum,metal,0,12.31,7.6,.176,4.09,.176,patina)
  gate(drum,metal,0,9.27,7.6,1.78,.36,1.78,iron,0,q)
  gate(kit.dialRim,metal,0,9.27,7.37,1.78,1.78,2.41,gold)
  gate(kit.dialRim,m.glow,0,9.27,7.36,1.53,1.53,1.17,aqua)
  gate(kit.moon,metal,0,9.27,7.36,1.16,1.16,1.32,gold,PI)
  gate(kit.star,m.glow,-.491,9.32,7.34,.384,.514,.46,ice,PI)
  gate(kit.garnet,m.glow,0,6.29,7.6,.322,1.41,.333,aqua)

  const mask=at(83,0,-19)
  mask(kit.dialRim,metal,0,11.31,-3.31,7.54,7.54,7.25,gold)
  mask(kit.dialRim,m.glow,0,11.31,-2.88,6.74,6.74,.95,aqua)
  mask(kit.helm,metal,0,12.58,0,3.8,3.44,2.7,patina)
  mask(kit.cheek,metal,0,7.03,0,3.8,3.6,2.7,silver)
  mask(kit.ravenBill,metal,0,7.32,3.28,2.34,3.6,1.79,gold)
  mask(kit.crownMark,metal,0,13.26,4.12,3.65,5.69,.55,gold)
  mask(kit.crownMark,metal,0,13.48,4.21,3.37,5.02,.55,patina)
  mask(drum,metal,0,15.41,4.19,1.19,.52,1.19,iron,0,q)
  mask(kit.dialRim,metal,0,15.41,4.33,1.21,1.21,2.61,gold)
  mask(kit.moon,metal,0,15.41,4.52,.81,.89,1.25,silver)
  mask(kit.star,m.glow,.46,15.51,4.57,.27,.46,.56,aqua)
  for(let i=-9;i<=9;i++){
    const a=i*PI/12
    mask(cube,metal,7.48*sin(a),11.31+7.48*cos(a),-3.21,.14,i%3?.87:2.09,.25,gold,0,0,-a)
  }
  for(const s of sides){
    pillar(at(83,3.8*s,-19,1.42,1.42,13),13)
    pool(at(83,3.8*s,-11.4,2.34,2.34,1.5),2.34)
    mask(kit.pinion,metal,4.59*s,11.9,.43,6.74,5.47,3.3,patina,s<0?PI:0)
    mask(drum,metal,3.8*s,12.06,4.14,.48,6.92,.48,gold,0,q)
    mask(drum,m.tide,3.8*s,6.73,7.6,.31,10.87,.31,aqua)
    mask(kit.lampBell,metal,3.8*s,11.56,7.6,2.77,3.61,2.77,patina)
    mask(kit.dialRim,metal,3.8*s,11.57,7.6,1.01,1,2.21,gold,0,q)
    for(const v of [5.18,6.09,6.89])mask(kit.ferrule,metal,s*3.8,12.06,v,.63,.13,.63,copper,0,q)
    // The blindfold is sewn to the lip of each tear spout.
    for(let j=0;j<4;j++){
      mask(kit.star,metal,s*(.94+.78*j),12.2,4.726,.197,.31,.98,gold)
      mask(kit.dialRim,metal,s*(2.11+.33*j),11.16-.63*j,4.32,.279,.51,1.46,gold,0,0,s*.42)
    }
    mask(kit.wineDrop,metal,3.2*s,7.87,4.33,.42,1.06,.41,copper)
    mask(kit.garnet,m.glow,3.2*s,8.01,4.62,.224,.61,.221,aqua)
    for(let j=0;j<3;j++)
      mask(s>0?kit.pinion:kit.leftPinion,metal,s*4,10.84-.76*j,1.94,4.59,5.19-.57*j,1.62,j===1?gold:copper,0,0,-s*.31)
  }
  mask(cube,metal,0,12.21,4.52,9.1,1,.39,iron)
  for(const y of [11.69,12.73])mask(cube,metal,0,y,4.6,9.2,.117,.31,gold)
  mask(kit.sun,metal,0,12.21,4.81,1.64,1.39,1.92,gold)
  mask(kit.garnet,m.glow,0,11.69,5.03,.38,1.09,.45,aqua)

  // Bucket wheel, viewed along its shaft. The feed joins the upper lip
  // on the right and the cascade falls into a return basin below.
  const wheel=center(105),axle=at(105,0,-19),paddles=[]
  axle(drum,metal,0,11.71,0,1.3,5.6,1.3,patina,0,q)
  for(const s of sides){
    pillar(at(105,s*3.8,-19,1.42,1.42,9.4),9.4)
    axle(kit.dialRim,metal,0,11.71,s,7.22,7.22,4.56,patina)
    axle(kit.dialRim,m.glow,0,11.71,s*1.3,6.66,6.66,.63,ice)
  }
  axle(kit.ratchet,metal,0,11.71,2.16,4.68,4.68,5.21,copper)
  axle(kit.sun,metal,0,11.71,2.86,1.31,1.71,1.52,gold)
  for(let i=0;i<24;i++){
    const a=i*tau/24
    paddles.push(cube.clone().scale(.26,2.04,2.47).rotateZ(-.43).translate(0,7.05,0).rotateZ(a))
    if(i%3===0)paddles.push(cube.clone().scale(.52,6.69,.78).translate(0,3.53,0).rotateZ(a))
  }
  pool(at(105,11.4,-19,2.05,2.05,1.46),2.04)
  axle(drum,metal,8.7,20,0,.85,2,.85,copper)
  axle(drum,m.tide,8.7,13.15,0,.68,11.7,.68,ice)
  axle(drum,m.tide,10.05,5.65,0,.68,4.49,.68,ice,0,0,.68)
  axle(drum,m.tide,11.4,2.75,0,.68,2.88,.68,ice)
  const runner=moving(scene,join(paddles),metal,gold,'水轮叶片')
  const tomb=at(108,0,-19)
  // The player walks below this bell. Return the inner bronze wall to
  // the sound bow, leaving an open mouth and a visible suspended striker.
  const greatBell=new T.LatheGeometry([[6.47,0],[6.86,.13],[6.86,.79],[6.64,1.02],
    [5.59,2.17],[4.36,4.64],[3.02,6.19],[2.74,7.13],[2.53,7.52],[1.34,8.27],
    [.33,8.61],[.33,7.82],[1.79,7.34],[2.79,5.9],[3.9,4.47],[5.05,2.04],[6.47,0]
  ].map(([r,y])=>new T.Vector2(r,y)),48)
  tomb(greatBell,metal,0,6.43,0,1,1,1,patina,0,0,0,109)
  tomb(drum,metal,0,13,0,.56,16,.56,copper)
  tomb(kit.garnet,m.glow,0,3.67,0,.89,3.71,.89,aqua)
  for(const [y,r] of [[6.56,6.85],[7.4,6.8],[8.6,5.59],[10.95,4.51],[13.56,2.74],[14.09,2.46]])
    tomb(kit.dialRim,metal,0,y,0,r,r,3.09,gold,0,q)
  for(const y of [5.84,6.3,7.18,13.51,15.33])
    tomb(kit.ferrule,metal,0,y,0,.92,.271,.92,gold)
  for(let j=0;j<16;j++){
    const a=j*PI/8,u=sin(a),v=cos(a)
    tomb(kit.star,metal,6.861*u,6.92,6.861*v,.45,.319,.84,gold,a)
    tomb(j%2?kit.sun:kit.moon,metal,5.09*u,9.72,5.09*v,.68,.75,.82,gold,a,-.456)
    tomb(kit.garnet,m.glow,6.41*u,6.14,6.41*v,.154,.33,.164,aqua,a)
    if(j%4)continue
    tomb(kit.dialRim,metal,1.31*u,14.64,1.31*v,.58,.69,2.84,gold,a)
    for(let i=0;i<4;i++)tomb(kit.link,metal,1.31*u,15.39+i*.55,1.31*v,.56,.5,.59,copper,a+i*q)
  }
  for(const s of sides){
    pillar(at(108,s*11.4,-19,1.42,1.42,18),18)
    tomb(cube,metal,s*5.74,17.41,0,11.56,1.09,1.47,patina)
    tomb(kit.archivolt,metal,s*5.72,11.73,0,5.64,5.38,.79,gold)
  }

  // Smaller fittings face into their room from four-bay intersections.
  // Keep the side of the trigger, landing and the approach axes clear.
  function riser(p){
    foot(p)
    p(drum,metal,0,6.06,0,.86,11.46,.86,patina)
    for(const y of [.66,2.06,5.72,10.71])p(kit.ferrule,metal,0,y,0,1.14,.46,1.14,copper)
    p(kit.ratchet,metal,0,3.39,.98,3.09,3.09,3.34,gold)
    p(kit.garnet,m.glow,0,2.97,1.25,.16,.83,.16,ember)
  }
  function rotor(p){
    foot(p)
    for(const s of sides)p(kit.clusteredPier,m.edge,0,.32,1.08*s,.41,2.53,.49,slate)
    p(drum,metal,0,2.85,0,.3,3.56,.3,gold,0,q)
    p(kit.dialRim,metal,0,2.85,0,1.95,1.95,4.86,patina)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      p(cube,metal,.95*sin(a),2.85+.95*cos(a),0,.24,1.92,.33,copper,0,0,-a+.17)
      p(cube,metal,1.9*sin(a),2.85+1.9*cos(a),0,.19,.85,1.63,gold,0,0,-a+.61)
    }
  }
  function lamp(p){
    foot(p,1.1)
    p(kit.clusteredPier,m.edge,0,.33,0,.51,2.23,.51,slate)
    p(kit.lampBell,metal,0,2.89,0,3.21,3.37,3.21,copper,0,PI)
    p(kit.garnet,m.glow,0,2.79,0,.48,2.23,.48,aqua)
    p(kit.lampBell,metal,0,4.91,0,3.21,4.26,3.21,gold)
    for(const s of sides)p(drum,metal,.78*s,3.91,0,.08,2.13,.08,gold)
  }
  function bell(p){
    foot(p,2.14)
    p(kit.lampBell,metal,0,.38,0,5.79,12.2,5.79,copper)
    for(const [y,r] of [[.81,2.06],[2.32,1.4],[3.75,.82]])p(kit.dialRim,metal,0,y,0,r,r,1.22,gold,0,q)
    p(kit.dialRim,metal,0,4.37,0,.61,.61,2.64,patina)
  }
  function gaugeRod(p){
    pool(p)
    p(drum,metal,0,4.6,0,.25,7.8,.25,copper)
    for(let i=0;i<9;i++)p(cube,metal,0,2+.7*i,.27,i%2?1.01:1.72,.11,.11,i===4?silver:gold)
    p(kit.sun,metal,0,8.71,0,.88,1.29,1.47,gold)
  }
  function rain(p){
    pool(p)
    p(drum,metal,0,11.27,0,.55,1.46,.55,patina)
    p(kit.lampBell,metal,0,9.41,0,4.63,6.1,4.63,gold)
    for(const s of [-1,0,1])p(drum,m.tide,s*.72,5.42,0,s?.114:.42,8.18,s?.114:.42,aqua)
  }
  function pipes(p){
    foot(p,2.21,1.2)
    for(let i=-1;i<=1;i++){
      const y=6.43-i*1.34
      p(drum,metal,i*1.32,y/2,0,.48,y,.48,patina)
      p(kit.ferrule,metal,i*1.32,y,0,.64,.69,.64,gold)
      p(disc,m.tide,i*1.32,y+.35,0,.33,.33,1,aqua,0,-q)
    }
    for(const y of [1,4.46])p(cube,metal,0,y,0,4.3,.21,1.21,copper)
  }
  const inventory={
    65:[pipes,riser,pipes],66:[rotor,pipes,rotor,riser],67:[rain,gaugeRod,bell],68:[pipes,lamp,pipes,bell],
    69:[bell,rain,bell,pipes],70:[gaugeRod,lamp],71:[rotor,rain,rotor],72:[pipes,rotor,lamp],
    73:[rain,lamp,pipes],74:[lamp,gaugeRod,rain],75:[bell,bell,pipes,lamp],76:[gaugeRod,rain,rain,rain],
    77:[rain,riser,gaugeRod,rotor],78:[riser,bell,riser],79:[pipes,bell,bell],80:[riser,rotor,riser,rotor,riser],
    81:[bell,gaugeRod,rotor],82:[rain,pipes,pipes],84:[rotor,rotor,pipes,rotor],85:[lamp,lamp,lamp,bell],
    86:[gaugeRod,gaugeRod,lamp,pipes],88:[pipes,riser,lamp],89:[lamp,rain],90:[pipes,pipes,pipes,riser],
    91:[riser,lamp],92:[bell,rotor,bell,bell],93:[pipes,riser,rain,pipes],94:[gaugeRod,pipes,gaugeRod],
    95:[lamp,rotor],96:[bell,lamp,gaugeRod],97:[lamp,rain,lamp,rain],98:[rain,riser,riser],
    99:[rotor,rain,gaugeRod],100:[riser,rotor,lamp,bell],101:[pipes,rotor,pipes],102:[rain,gaugeRod,rain],
    103:[bell,lamp,bell,lamp],104:[rain,rain,gaugeRod,gaugeRod],106:[bell,bell,lamp,gaugeRod,bell],107:[gaugeRod,rotor,pipes]
  }
  for(const [key,items] of Object.entries(inventory)){
    const id=+key,room=layout.zones.get(id)
    const bays=new Set(room.cells.filter(t=>!t.step&&t!==room.center).map(t=>t.i+t.j*256))
    const corners=[]
    for(const t of room.cells){
      if(t.step||![0,1,256,257].every(d=>bays.has(t.i+t.j*256+d)))continue
      const u=t.x+3.8-room.x,v=t.z-3.8-room.z
      corners.push({u,v,yaw:Math.abs(u)>Math.abs(v)?-Math.sign(u)*q:v<0?0:PI})
    }
    const used=[]
    for(const item of items){
      const score=({u,v})=>used.length?
        Math.min(...used.map(c=>Math.hypot(c.u-u,c.v-v)),32)-.22*Math.hypot(u,v):
        -Math.hypot(u-(id%2?4:-4),v+13)
      const corner=corners.reduce((best,c)=>score(c)>score(best)?c:best)
      corners.splice(corners.indexOf(corner),1)
      used.push(corner)
      const {u,v,yaw}=corner
      const w=item===lamp?1.13:item===pipes?2.22:item===rotor||item===bell?2.19:1.94
      const h=item===rotor?5.24:item===lamp?6.31:item===bell?5.07:item===gaugeRod?10:12
      const base=at(id,u,v,w,item===pipes?1.22:w,h,yaw)
      item((g,mat,a,b,c,w,h,d,t,r,rx,rz)=>base(g,mat,a,b,c,w,h,d,t,r,rx,rz,Math.max(w,h,d)<.7?31:61))
      if(item===riser)lanterns.push(V(room.x+u+sin(yaw)*1.7,room.h+3.4,room.z+v+cos(yaw)*1.7))
      if(item===rain||item===gaugeRod)base(disc,m.tide,0,.028,0,3.41,5.5,1,0x426f7a,0,-q,0,54)
    }
  }
  // The open channels run on bay seams. Brass bars support the crossings
  // at every walkable centre line. At the dry works the lines run overhead.
  function run(id,east,offset,first,last,dry=false){
    const t=center(id),mid=(first+last)*3.8,length=(last-first+1)*7.6
    const x=east?mid-t.i*7.6:offset,z=east?offset:t.j*7.6-mid
    const emit=at(id,x,z,0,0,0,east?q:0)
    if(dry){
      const y=id===95?5.43:8.32
      emit(drum,metal,0,y,0,.68,length,.68,patina,0,q)
      emit(drum,metal,.94,y,0,.18,length,.18,copper,0,q)
      for(let n=first;n<last;n+=2){
        const v=(n+.5)*7.6-mid
        emit(kit.ferrule,metal,0,y,v,.86,.44,.86,gold,0,q,0,53)
        emit(drum,metal,0,y+2.09,v,.11,3.18,.11,copper,0,0,0,51)
      }
      return
    }
    emit(cube,m.tide,0,.012,0,2.56,.021,length,0x357b91)
    for(const sign of sides)emit(cube,metal,sign*1.32,.043,0,.14,.082,length,gold)
    for(let n=first;n<=last;n++){
      const v=n*7.6-mid
      for(let k=-3;k<=3;k++)emit(cube,metal,0,.04,v+k*.41,2.62,.068,.18,patina,0,0,0,47)
      for(const sign of sides)emit(cube,metal,0,.045,v+sign*1.51,2.74,.08,.19,copper,0,0,0,57)
    }
  }
  for(const id of [2,65,67,69,70,71,73,74,76,77,78,80,82,83,87,89,91,93,94,96,97,98,99,102,104,105,107,108]){
    const [i,j,I,J]=layout.zones.get(id).footprint[0],east=I-i>J-j&&![2,83,87,105,108].includes(id)
    const twin=[2,65,70,76,82,83,87,104,108].includes(id)
    for(const side of twin?sides:[id%2?1:-1])
      run(id,east,side*(id===105?11.4:3.8),east?i:j,east?I:J)
  }
  for(const id of [66,68,72,75,79,81,84,85,86,88,90,92,95,100,101,103,106]){
    const [i,j,I,J]=layout.zones.get(id).footprint[0],east=I-i>=J-j
    for(const side of sides)run(id,east,side*11.4,east?i:j,east?I:J,true)
  }
  const move=finish(),matrix=new T.Matrix4()
  let angle=0
  return (dt,pos)=>{
    move(dt,pos,stage.value)
    runner.visible=!stage.value&&(!pos||Math.hypot(pos.x-wheel.x,pos.z-wheel.z+19,pos.y-wheel.h)<91)
    if(!runner.visible)return
    angle-=dt*.33
    place(runner,matrix.makeRotationZ(angle).setPosition(wheel.x,wheel.h+11.71,wheel.z-19))
  }
}
