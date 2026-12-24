import * as T from './vendor/three.js'
import {PI,join} from './geometry.js'
import {moving,place} from './outer-east.js'
import {buildVotives} from './votive.js'
import {chapelCraft} from './chapel-craft.js'
import {bronzeDoor,libraryDoor,naveFittings} from './chapel-porch.js'
import {furnishRooms} from './chapel-rooms.js'
import {buildNave} from './chapel-nave.js'
import {buildWings} from './chapel-wings.js'
import {finishSurvey,furnishHalls} from './chapel-furnish.js'
export {finishSurvey}

export function buildChapel(parts){
  parts.craft=chapelCraft(parts)
  const bell=buildNave(parts)
  buildWings(parts)
  bronzeDoor(parts)
  libraryDoor(parts)
  buildVotives(parts)
  furnishHalls(parts,null,{naveFittings,furnishRooms})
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
