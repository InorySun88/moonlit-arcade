import * as T from './vendor/three.js'
import {join,PI,tau,sin,cos} from './geometry.js'
import {moving,place} from './outer-east.js'

const gold=0xffc172,brass=0xbd7839,iron=0x38283a,amber=new T.Color(4.7,1.52,.21)
const shaft=-1037.4,face=-958.14,axis=380,sides=[-1,1]
const hoop=new T.TorusGeometry(1,.016,5,64)
const point=new T.OctahedronGeometry()

// Components in a rotor share both a pivot and a rigid transform.
export function rotor(scene,name,x,y,z,yaw,range,angle){
  const pivot=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)
  const matrix=new T.Matrix4(),meshes=[]
  function turn(t,swing,pos,stage){
    const visible=!stage&&(!pos||(pos.x-x)**2+(pos.y-y)**2+(pos.z-z)**2<range*range)
    if(visible)matrix.makeRotationZ(angle(t,swing)).premultiply(pivot)
    for(const mesh of meshes){
      mesh.visible=visible
      if(visible)place(mesh,matrix)
    }
  }
  turn.add=(shapes,material,tint)=>meshes.push(moving(scene,join(shapes),material,tint,name))
  return turn
}

function pendulum({scene,kit,m,put,cube,drum}){
  const swing=rotor(scene,'日蚀摆锤',axis,305,shaft,0,205,(_,a)=>a)
  const link=new T.TorusGeometry(1,.18,5,12)
  const chain=[kit.dialRim.clone().scale(7.6,7.6,12)]
  const gilding=[hoop.clone().scale(7.52,7.52,12),hoop.clone().scale(6.7,6.7,10)]
  for(let i=0;i<16;i++){
    const a=i*tau/16,r=i%4?7.78:8.31
    chain.push(point.clone().scale(i%4?.33:.74,i%4?1.17:3.54,.52)
      .translate(0,r,0).rotateZ(a))
    gilding.push(kit.star.clone().scale(.48,1.24,6).translate(0,7.04,.72).rotateZ(a))
    if(i%4===0)for(const s of sides)
      gilding.push(kit.moonLeaf.clone().scale(s*1.47,1.67,.36).translate(0,7.42,.24).rotateZ(a))
  }
  for(let i=0;i<18;i++)chain.push(link.clone().scale(.57,1.12,.76)
    .rotateY(i*PI/2+.28).translate(0,36.72-i*1.63,0))
  swing.add([join(chain).translate(0,-37,0)],m.bronze,brass)
  swing.add([join(gilding).translate(0,-37,0)],m.bronze,gold)
  swing.add([new T.SphereGeometry(6.16,40,16).scale(1,1,.21).translate(-.34,-37,0)],m.plain,0x140e1a)
  swing.add([new T.CylinderGeometry(6.77,6.77,.22,48).rotateX(PI/2).translate(0,-37,0)],m.glow,amber)
  put(cube,m.bronze,axis,305,shaft,42,1.7,1.93,iron,0,0,0,177)
  put(cube,m.bronze,axis,305,shaft,42,.21,2,gold,0,0,0,177)
  put(kit.ratchet,m.bronze,axis,305,shaft,7,7,24,brass,0,0,0,177)
  const turns=[swing]
  for(const s of sides){
    const x=axis+s*14.7,z=shaft+12.45,yaw=-s*1.23
    const wheel=rotor(scene,'黄铜行轮',x,270.5,z,yaw,190,t=>s*t*.145)
    const body=[kit.dialRim.clone().scale(11,11,11),kit.ratchet.clone().scale(8,8,21)]
    const inlay=[hoop.clone().scale(10.67,10.67,62),hoop.clone().scale(9.74,9.74,56)]
    for(let i=0;i<36;i++){
      const a=i*tau/36
      body.push(cube.clone().scale(.92,1.48,1.16).translate(0,11.46,0).rotateZ(a))
      inlay.push(point.clone().scale(.28,.34,.19).translate(0,10.19,.73).rotateZ(a))
      if(i%4)continue
      body.push(cube.clone().scale(.79,8.22,.87).translate(0,6.03,0).rotateZ(a))
      inlay.push(cube.clone().scale(.23,7.51,.32).translate(0,6.24,.44).rotateZ(a))
      inlay.push(kit.giltRib.clone().scale(1.8,2,.28).translate(0,7.89,.48).rotateZ(a))
    }
    wheel.add([join(body).scale(.85,.85,1)],m.bronze,brass)
    wheel.add([join(inlay).scale(.85,.85,1)],m.bronze,gold)
    put(drum,m.bronze,x-1.1*sin(yaw),270.5,z-1.1*cos(yaw),1.47,7.3,1.47,iron,yaw,PI/2,0,158)
    put(kit.star,m.bronze,x+2.58*sin(yaw),270.5,z+2.58*cos(yaw),1.39,1.39,4,gold,yaw,0,0,158)
    put(kit.clusteredPier,m.edge,axis+s*18.2,240,z-1.25,.73,34,.98,0x79768c,0,0,0,158)
    turns.push(wheel)
  }
  return turns
}

// Read the numerals from outside. The gallery sees the actual reverse.
function dial({scene,put,cube,m,kit,drum}){
  function band(radius,z,tint,width){
    put(hoop,m.bronze,axis,452,face+z,radius,radius,width,tint,0,0,0,240)
  }
  for(const z of [-.39,.39]){
    band(15.5,z,gold,17)
    band(14.93,z,brass,26)
    band(11.16,z,gold,12)
  }
  // Carry the ring into the corner piers. Keep the lower panes clear to the avenue.
  const stone=0xa6acc2
  for(const s of sides){
    const x=axis+s*19.1
    put(kit.clusteredPier,m.edge,x,421,face-2.1,1.13,61,1.13,stone,0,0,0,240)
    for(const h of [431,451,468,476]){
      put(kit.abacus,m.bronze,x,h,face-1.2,3.64,1.35,3.35,brass,0,0,0,240)
      put(kit.abacus,m.edge,x,h+1,face-1.2,3.3,.73,3.19,stone,0,0,0,240)
    }
    put(kit.garnet,m.glow,x,452,face-4.7,.44,3.31,.51,amber,0,0,0,165)
    for(const k of sides){
      put(cube,m.bronze,axis+s*15.65,452+12*k,face,9.2,1.21,1.4,brass,0,0,s*k*.65,210)
      put(kit.giltRib,m.bronze,axis+s*15.2,452+11.3*k,face-1.4,2.87,6.24,.53,gold,0,0,-s*k*.7,210)
    }
    put(kit.pennon,m.plain,x,457,face-3.3,1.04,10,1,0x811835,PI,0,0,177)
  }
  put(kit.archivolt,m.edge,axis,452,face,18.7,28,2.21,stone,0,0,0,260)
  put(kit.giltRib,m.bronze,axis,452,face-1.63,18.7,28,.5,gold,0,0,0,260)
  band(10.8,0,iron,34)
  band(7.2,0,gold,14)
  put(kit.ratchet,m.bronze,axis,452,face-1.12,6,6,12,brass,0,0,0,228)
  put(drum,m.bronze,axis,452,face-.2,1.23,6.4,1.23,iron,0,PI/2,0,228)
  put(kit.star,m.bronze,axis,452,face-3.43,1.09,1.09,5,gold,0,0,0,198)
  const numerals=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  for(let i=0;i<60;i++){
    const a=i*tau/60
    function mark(g,mat,r,z,w,h,d,c,offset=0,turn=0){
      put(g,mat,axis+r*sin(a)+offset*cos(a),452+r*cos(a)-offset*sin(a),face+z,w,h,d,c,0,0,turn-a,189)
    }
    mark(point,m.glow,14.34,0,.117,i%5?.37:.63,.18,amber)
    if(i%5)continue
    mark(cube,m.bronze,6,0,.19,10.8,.49,gold)
    mark(point,m.bronze,7.2,0,.56,.89,.59,gold)
    mark(point,m.glow,7.2,-.5,.17,.36,.22,amber)
    mark(kit.giltRib,m.bronze,8.79,.12,2.36,2.43,.31,brass)
    const roman=numerals[i/5]
    let x=-[...roman].reduce((sum,ch)=>sum+(ch==='I'?.74:1.68),0)/2
    for(const ch of roman){
      const w=ch==='I'?.74:1.68
      if(ch==='I')mark(cube,m.bronze,12.95,0,.23,3.68,.46,gold,x+w/2)
      else for(const s of sides)mark(cube,m.bronze,12.95,0,.21,3.88,.44,gold,x+w/2+(ch==='V'?s*.32:0),-s*.33)
      x+=w
    }
  }
  return [0,1].map(i=>{
    const r=i?13.78:9.18
    const turn=rotor(scene,'报时针',axis,452,face+1.04+i*.96,0,217,t=>(i?-1.07:1.5)-t*(i?.075:.00625))
    turn.add([cube.clone().scale(.34,r,.36).translate(0,r/2-1.61,0),
      point.clone().scale(.73,2.33,.48).translate(0,r-1.83,0),
      kit.dialRim.clone().scale(1.18,1.18,4).translate(0,-2.23,0),
      kit.star.clone().scale(1.81,1.81,5)],m.bronze,gold)
    return turn
  })
}

function crown({put,m,kit,cube,cap}){
  const stone=0x9ca7bb,slate=0x284554,z=-979.2
  const roof=new T.CylinderGeometry(7,21,20,8).rotateY(PI/8)
  const p=(g,mat,x,y,v,w,h,d,c)=>put(g,mat,x,y,v,w,h,d,c,0,0,0,415)
  for(const s of sides)for(const b of sides){
    const x=axis+20*s,v=z+b*20,base=b>0?421:466
    p(kit.clusteredPier,m.edge,x,base,v,2.52,500-base,2.52,stone)
    for(const y of [477,482,497]){
      p(kit.abacus,m.edge,x,y,v,3.6,1.65,3.6,stone)
      p(kit.abacus,m.bronze,x,y+1.48,v,3.7,.34,3.7,brass)
    }
    p(kit.pinnacle,m.edge,x,500,v,3.94,20,3.94,slate)
    p(cap,m.bronze,x,521.5,v,.61,6,.61,gold)
  }
  p(cube,m.stone,axis,491,z,39,18,39,0x49526a)
  for(const y of [482,485,497,499])p(cube,m.edge,axis,y,z,42,1.32,42,stone)
  p(roof,m.edge,axis,510,z,1,1,1,slate)
  p(kit.clusteredPier,m.edge,axis,520,z,7.5,8,7.5,stone)
  p(kit.pinnacle,m.edge,axis,528,z,9,24,9,slate)
  p(cap,m.bronze,axis,553,z,.63,6,.63,gold)
}

export function buildEngine(parts){
  const turns=[...pendulum(parts),...dial(parts)]
  crown(parts)
  let phase=0,amplitude=parts.layout.survey.devices[0].open?0:1
  function update(dt,pos){
    const target=parts.layout.survey.devices[0].open?0:1
    amplitude=target+(amplitude-target)*Math.exp(-dt*2.5)
    if(Math.abs(target-amplitude)<1e-6)amplitude=target
    phase+=dt*amplitude
    for(const turn of turns)turn(phase,.17*amplitude*sin(phase*1.22),pos,parts.stage.value)
  }
  update(0)
  return update
}
