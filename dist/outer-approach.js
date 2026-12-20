import * as T from './vendor/three.js'
import {PI,sin,cos,random,tube,join,clamp} from './geometry.js'
import {moving,place} from './outer-east.js'
import {front} from './outer-gate.js'

const slate=0x515568,limestone=0xa4a6ad,gold=0xe7b86d,red=0x9d2632
const sides=[-1,1]

export function buildApproach(parts){
  const {layout,box,put,m,kit:k,cube,rock,cap,drum,plane}=parts
  const {outer,jump,tree}=layout.curtain
  const rand=random(43),wall=outer.trigger.z,top=jump.from.h
  // The old throne line is now a continuous curtain. Leave two openings
  // at grade and lower the coping beneath the terraces on either side.
  for(let i=-27;i<=27;i++){
    const x=i*7.6,roof=i>=-7&&i<=-5||i>=5&&i<=8
    const h=(roof?jump.to.h:top)-.55,base=i===0?5.62:i===-8?5.36:0
    box(x,(h+base)/2,wall,7.61,h-base,7.49,m.stone,slate,0,420)
    for(const s of sides){
      const p=front(put,x,0,wall+s*3.74,s===1?0:PI)
      for(const y of [h-1.34,h-5.41,8.2])p(cube,m.trim,0,y,0,7.62,.47,.65,limestone,0,0,0,210)
      p(k.clusteredPier,m.edge,3.39,0,.06,.53,h,.53,limestone,0,0,0,195)
      if(i%3===0){
        p(k.pennon,m.cloth,0,h-14.68,.53,1.57,12.7,.46,red,0,0,0,205)
        p(k.crownMark,m.bronze,0,h-9.17,.89,1.13,1.64,.16,gold,0,0,0,184)
      }else p(k.slit,m.glow,0,h-4.92,.07,.31,2.65,.12,gold,0,0,0,163)
    }
    if(i< -7||i>14){
      box(x,h+.36,wall,7.69,.9,7.93,m.edge,limestone,0,330)
      for(const dx of [-2.61,0,2.61])box(x+dx,h+1.59,wall+3,1.61,1.62,1.36,m.stone,slate,0,330)
    }
  }
  for(const s of sides){
    const p=front(put,0,0,wall+s*3.8,s===1?0:PI)
    p(k.archivolt,m.edge,0,0,.45,2.99,7.19,.59,limestone)
    p(k.giltRib,m.bronze,0,0,.53,3.09,7.32,.12,gold)
    for(const d of sides){
      p(k.plinth,m.stone,d*6.3,0,.52,2.58,top+2,2.13,slate,0,0,0,261)
      p(k.pinnacle,m.edge,d*6.3,top+2,.52,2.42,8.19,2.11,limestone,0,0,0,285)
      for(const y of [1.18,7.84,18.6,top+1.44])p(k.abacus,m.trim,d*6.3,y,.52,2.73,.61,2.36,limestone)
      const t=layout.zones.get(38).cells[0]
      for(let i=0;i<9;i++){
        const y=i*.67
        put(rock,m.stone,t.x+d*(3.42-.86*rand()),y,t.z+s*3.51,.91+y*.031,.83,.96,
          i%2?limestone:slate,i,.3*rand(),.25,58)
      }
      put(rock,m.edge,t.x+d*1.3,5.24,t.z+s*3.58,2.23,1.05,1.14,slate,.25,.2,d*.18)
    }
  }
  // Beyond the last playable paving stones the road continues into the valley.
  box(97,-1.14,wall+119,216,2.17,231,m.stone,0x625c59,0,408)
  box(-108,-1.14,wall+180,196,2.17,108,m.stone,0x625c59,0,408)
  put(plane,m.floor,0,-.021,wall+76,9.43,143,1,0xb0a1a0,0,-PI/2,0,290)
  for(let i=0;i<50;i++){
    const x=rand()*480-240,z=wall+144+rand()*152
    put(rock,m.stone,x,-14,z,34+rand()*65,33+rand()*92,54,0x55526a,rand(),.26,.14,610)
  }
  for(let i=0;i<94;i++){
    const x=(i%2?1:-1)*(15+rand()*139),z=wall+33+rand()*118,h=3+rand()*12
    put(drum,m.plain,x,h*.31,z,.27,h*.67,.27,0x542e25,0,0,0,182)
    for(let j=0;j<3;j++)put(cap,m.plain,x,h*(.41+j*.2),z,h*(.24-j*.044),h*.61,h*(.24-j*.044),0x37434d,i,0,0,214)
  }
  for(const s of sides)for(let i=0;i<5;i++){
    const z=wall+25+i*11
    put(k.clusteredPier,m.stone,6.82*s,0,z,.51,5.22,.51,slate)
    put(k.pennon,m.cloth,6.82*s,1.57,z+.34,.8,3.54,.37,red)
    put(k.pinnacle,m.edge,6.82*s,5.11,z,.58,1.56,.58,limestone)
  }
  // Fractured scarps span the courtyard. The log has its own walk surface.
  const north=tree.edge.z,south=north+3*7.6
  for(const sign of sides){
    const bank=sign===1?north:south
    for(let i=-20;i<=6;i++){
      const x=i*2.42,z=bank-sign*(.5+rand())
      put(rock,m.stone,x,-15,z,3.62,15.63,3.26,slate,rand(),sign*.11,rand()*.13,147)
      put(rock,m.edge,x,-.84,z,2.01,1.15,1.67,i%3?0x817978:limestone,rand(),.27*sign,rand()*.41,102)
      for(let j=0;j<4;j++)put(rock,m.stone,x+rand(),-1-rand()*7,z+sign*rand()*4,
        rand(),rand()*1.21,rand(),slate,rand(),rand(),rand(),80)
    }
    for(let i=1;i<8;i++){
      const z=wall-i*7.6
      put(plane,m.bronze,sign*2.55,.023,z,.092,7.43,1,gold,0,-PI/2)
      if(i%2){
        put(k.basin,m.bronze,sign*3.8,0,z-3.8,.77,.94,.77,gold)
        parts.candles(sign*3.8,.76,z-3.8,6,.34,true)
        layout.block(sign*3.8,z-3.8,.78,.78,1.37).layer=0
      }
    }
    const {x,z}=jump.edge
    for(let i=0;i<5;i++)put(rock,m.edge,x-.62-rand(),top+.11,z+sign*(2.18+rand()),
      .61,.39,.52,limestone,i,.21,.12)
    put(k.pennon,m.cloth,x+.08,top-3.8,z+sign*2.98,.7,3.72,.25,red,PI/2)
  }
  return oldTree(parts,tree)
}

function oldTree({scene,layout,stage,rock,m},tree){
  const {x,z}=tree.edge
  const trunk=new T.CylinderGeometry(1.86,2.17,24.6,16,12).translate(0,12.3,0)
  const vertices=trunk.attributes.position
  // After a quarter turn the split face lies exactly on the walking plane.
  for(let i=0;i<vertices.count;i++)vertices.setZ(i,Math.max(-1.09,vertices.getZ(i)))
  trunk.computeVertexNormals()
  const bark=[trunk],leaves=[]
  for(const s of sides){
    for(let i=0;i<7;i++){
      const y=8+i*2.17,h=3+cos(i),d=(i%3)*1.47
      bark.push(tube([[s,y,0],[s*2.79,y+1.17,d],[s*4.23,y+h,d+.74],[s*6.5,y+h+1,d+.37]],.48-i*.034))
      if(i>2)leaves.push(rock.clone().scale(2.73,2.46,1.98).translate(s*5.71,y+h+1,d+.31))
    }
    for(let i=0;i<4;i++)bark.push(tube([[s*.81,6,i*.27],[s*1.83,2,i*.4],[s*(3+i*.37),.94,i*.58]],.43))
  }
  const wood=moving(scene,join(bark),m.edge,0x684332,tree.name)
  const crown=moving(scene,join(leaves),m.plain,0xb46637,tree.name)
  const stop=layout.block(x,z-.51,1.92,1.39,26)
  stop.gate=tree;stop.layer=0
  const matrix=new T.Matrix4()
  let t
  return (dt,pos)=>{
    wood.visible=crown.visible=!stage.value&&Math.hypot(pos.x-x,pos.y,pos.z-z)<161
    const next=t==null||!dt||!wood.visible?+tree.open:clamp(t+(tree.open?1:-1)*dt/.94)
    if(t===next)return
    t=next
    matrix.makeRotationX(PI*.5*t*t).setPosition(x,-1.09,z-.61)
    place(wood,matrix);place(crown,matrix)
  }
}
