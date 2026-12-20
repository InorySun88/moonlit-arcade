import * as T from './vendor/three.js'
import {PI,sin,cos,fade,V,join} from './geometry.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {buildVotives} from './votive.js'
import {chapelCraft} from './chapel-craft.js'
import {bronzeDoor,libraryDoor} from './chapel-porch.js'
import {buildNave} from './chapel-nave.js'
import {buildWings} from './chapel-wings.js'
import {furnishHalls} from './chapel-furnish.js'

export function buildChapel(parts){
  parts.craft=chapelCraft(parts)
  const bell=buildNave(parts)
  buildWings(parts)
  bronzeDoor(parts)
  libraryDoor(parts)
  buildVotives(parts)
  furnishHalls(parts)
  const wheel=wellWheel(parts)
  return finishSurvey(parts,(dt,pos)=>{bell(dt,pos);wheel(dt,pos)})
}

// The wheel turns in the existing opening between the font and the
// overflow gallery. Its bearings, axle and feed trough remain fixed.
function wellWheel({scene,layout,craft,stage,m,cube,drum,kit}){
  const well=layout.zones.get(87)
  const x=well.x+7.6,z=well.z-10.96,h=well.h
  const p=craft.at(x,h,z)
  const brass=0xd9a156,lead=0x4f4c59
  const wood=[],iron=[]
  for(let i=0;i<24;i++){
    const a=i*PI/12
    wood.push(new T.BoxGeometry(.262,1.039,1.953).translate(4.917,0,0).rotateZ(a))
    for(const s of [-1,1]){
      wood.push(new T.BoxGeometry(.467,1.329,.227).translate(4.852,0,s*.906).rotateZ(a))
      iron.push(new T.BoxGeometry(.197,1.38,.095).translate(5.027,0,s*1.029).rotateZ(a))
      if(i%3===0){
        wood.push(new T.BoxGeometry(4.899,.379,.19).translate(2.517,0,s*.723).rotateZ(a))
        iron.push(new T.OctahedronGeometry(.18).translate(4.81,0,s*1.027).rotateZ(a))
      }
    }
  }
  const spokes=moving(scene,join(wood),m.bronze,0x558075,'Overflow paddles')
  const bands=moving(scene,join(iron),m.bronze,brass,'Overflow rims')
  for(const s of [-1,1]){
    p(kit.clusteredPier,m.edge,s*5.988,-1.11,0,.522,9.159,.557,lead)
    for(const y of [.161,4.274,7.612])p(kit.abacus,m.bronze,s*5.988,y,0,.762,.379,.774,brass)
    p(kit.pinnacle,m.edge,s*5.988,7.892,0,.691,2.767,.709,lead)
    p(cube,m.bronze,3.151*s,2.013,1.427,.282,8.019,.436,brass,0,0,s*.879)
    p(kit.ratchet,m.bronze,0,4.688,1.64*s,4.212,4.212,3.054,brass)
    craft.standard(p,7.386*s,.456,1.013,6.826,3,2.029)
    p(cube,m.bronze,s*7.386,3.382,.796,.152,8.097,.15,brass)
    p(cube,m.bronze,s*6.74,7.281,.8,1.472,.143,.154,brass)
  }
  p(drum,m.bronze,0,4.688,0,.651,4.157,.651,lead,0,PI/2)
  craft.medallion(p,13,0,4.688,2.132,.763)
  p(cube,m.edge,-5.898,8.286,0,3.907,.412,2.067,lead)
  p(cube,m.tide,-4.029,7.656,0,.541,1.633,1.338,0x34758c)
  p.light(0,4.9,3.386)
  const matrix=new T.Matrix4()
  let angle=0
  return (dt,pos)=>{
    angle=(angle+dt*.284)%(2*PI)
    spokes.visible=bands.visible=!stage.value&&Math.hypot(pos.x-x,pos.z-z)<77
    if(!spokes.visible)return
    matrix.makeRotationZ(angle).setPosition(x,h+4.688,z)
    place(spokes,matrix)
    place(bands,matrix)
  }
}

export function finishSurvey(parts,animate){
  const {scene,layout,kit,m,cube,ring,put,stage,lanterns,flight}=parts
  const {actor,finish}=mechanisms({scene,moving,place})
  for(const s of layout.steps)flight(s)
  const gold=0xe3ac65,iron=0x424456,blue=layout.keep?new T.Color(.075,2.97,2.18):new T.Color(.24,1.7,2.8),ruby=new T.Color(2.3,.08,.17)
  function sigil({x,h,z},color){
    // Keep the original interaction cue above the new inset floor discs.
    if(layout.chapel)h+=.063
    for(const r of [1.48,1.58])put(ring,m.glow,x,h+.035,z,r,r,.63,color,0,-PI/2)
    put(kit.star,m.bronze,x,h+.027,z,1.35,1.35,.086,gold,0,-PI/2)
  }
  for(const z of layout.zones.values()){
    if(['休息','入口','祭坛','宝箱'].includes(z.type))sigil(z.center,z.type==='祭坛'?ruby:gold)
  }
  for(const e of [...layout.walls,...layout.arches]){
    if(layout.chapel&&e.port){
      sigil(e.cell,blue)
      continue
    }
    if(!e.gate&&!e.port||layout.keep&&e.port?.room===1)continue
    const {x,z,h,angle:r,gate}=e
    const p=(g,mat,u,y,v,w,a,d,c)=>put(g,mat,x+cos(r)*u+sin(r)*v,h+y,z+cos(r)*v-sin(r)*u,w,a,d,c,r,0,0,105)
    for(const s of [-1,1]){
      p(cube,m.stone,s*3.25,3,0,1.31,6,.65,iron)
      p(kit.clusteredPier,m.edge,s*3.1,0,0,.64,6.5,.76,0xbcc5db)
      for(const y of [.2,1.4,4.4,5.8])p(kit.abacus,m.bronze,s*3.1,y,0,.76,.22,.85,gold)
      for(const v of [-.8,.8])p(kit.garnet,m.glow,s*3.11,2.6,v,.21,.77,.14,blue)
    }
    p(cube,m.stone,0,9,0,7.63,6.2,.65,iron)
    p(kit.archivolt,m.edge,0,3.9,0,2.71,3.9,.81,0xbabacf)
    p(kit.giltRib,m.bronze,0,3.9,0,2.7,3.88,.94,gold)
    if(!gate){
      p(cube,m.plain,0,3,.29,5.35,6,.28,iron)
      p(ring,m.glow,0,2.6,0,1.8,1.8,1,blue)
      p(kit.moon,m.bronze,0,2.6,-.1,1.4,1.4,1,gold)
      sigil(e.cell,blue)
      continue
    }
    if(gate.gap){
      const d=gate.gap
      for(const s of [-1,1]){
        const leaf=actor(gate.name,x+s*d*e.nx,h+.02,z+s*d*e.nz,r+(s===1?PI:0),gate,112,2.2,
          (mat,t)=>mat.makeRotationX(PI*.5*fade(t,0,1)))
        leaf(cube,m.edge,0,d/2,.17,5.12,d,.31,iron)
        for(let i=-3;i<=3;i++)leaf(cube,m.bronze,i*.79,d/2,.01,.086,d,.041,gold)
        for(const y of [.14,d-.14])leaf(cube,m.bronze,0,y,.027,5.11,.21,.071,gold)
        leaf(kit.crownMark,m.bronze,0,.54,-.06,1.13,1.23,.055,gold,0,PI)
        leaf(kit.garnet,m.glow,0,1.41,-.07,.19,.66,.061,ruby)
      }
    }else{
      const grate=actor(gate.name,x,h,z,r,gate,110,1.3,(mat,t)=>mat.makeTranslation(0,5.6*fade(t,0,1),0))
      for(let i=-6;i<=6;i++){
        grate(cube,m.bronze,i*.4,3,0,.098,6,.16,iron)
        grate(kit.grilleSpike,m.bronze,i*.4,0,0,1.42,1.43,1.4,gold)
      }
      for(const y of [.7,3,4.1])grate(cube,m.bronze,0,y,0,5.19,.16,.21,gold)
      for(const s of [-1,1])grate(kit.garnet,m.glow,0,2,s*.14,.38,1.7,.19,ruby)
    }
    sigil(gate.trigger,blue)
    const a=gate.trigger.x+2.04,b=gate.trigger.z-2.23,y=gate.trigger.h
    layout.block(a,b,.84,.8,2.7).layer=y
    put(kit.abacus,m.edge,a,y,b,.86,.32,.86,iron)
    put(kit.clusteredPier,m.bronze,a,y+.3,b,.5,1.26,.5,gold)
    put(kit.sun,m.bronze,a,y+1.41,b+.4,.73,.72,.29,gold)
    lanterns.push(V(a,y+2,b+.74))
    if(layout.chapel&&gate.trigger.id===82){
      const rope=actor('钟索',a,y+1.7,b+.66,0,gate,68,.72,
        (mat,t)=>mat.makeTranslation(0,10.6*fade(t,0,1),0))
      rope(cube,m.bronze,0,5.63,0,.143,11.26,.143,0x962739)
      for(let i=0;i<4;i++)rope(kit.link,m.bronze,0,.36+i*.56,0,.69,.81,.69,gold,68,i%2*PI/2)
      rope(kit.garnet,m.glow,0,0,0,.226,.49,.224,ruby)
      continue
    }
    const lever=actor(gate.name,a,y+1.45,b+.66,0,gate,66,.75,(mat,t)=>mat.makeRotationZ(1.62*fade(t,0,1)-.81))
    lever(cube,m.bronze,0,.52,0,.15,1.15,.15,gold)
    lever(kit.garnet,m.glow,0,1,0,.22,.65,.24,blue)
  }
  const move=finish()
  return (dt,pos)=>{move(dt,pos,stage.value);animate(dt,pos)}
}
