import * as T from './vendor/three.js'
import {PI,sin,cos,random,grid,tube,join,clamp} from './geometry.js'
import {moving,place} from './outer-east.js'
import {front} from './outer-gate.js'
import {pineNeedles} from './skybridge-gardens.js'

const slate=0x515568,limestone=0xa4a6ad,gold=0xe7b86d,red=0x9d2632
const sides=[-1,1]

export function buildApproach(parts){
  const {layout,box,put,m,kit:k,cube,rock,drum,plane}=parts
  const {outer,jump,tree}=layout.curtain
  const needles=pineNeedles()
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
    p(k.crownMark,m.bronze,0,5.98,.59,.78,.91,.22,gold)
    for(const d of sides){
      p(k.plinth,m.stone,d*6.3,0,.52,2.58,top+2,2.13,slate,0,0,0,261)
      p(k.pinnacle,m.edge,d*6.3,top+2,.52,2.42,8.19,2.11,limestone,0,0,0,285)
      for(const y of [1.18,7.84,18.6,top+1.44])p(k.abacus,m.trim,d*6.3,y,.52,2.73,.61,2.36,limestone)
      p(k.pennon,m.cloth,d*6.3,2.16,2.85,1.33,5.42,.41,red)
      p(k.crownMark,m.bronze,d*6.3,4.63,3.21,.83,1.23,.12,gold)
      p(k.basin,m.bronze,d*3.29,1.19,1,.65,.61,.65,gold)
      parts.candles(d*3.29,1.69,wall+s*4.8,8,.45,true)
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
  for(let i=0;i<3;i++){
    const ridge=grid(100,6,(u,v)=>{
      const a=u*31+i*7
      const h=16+14*i+9*sin(a)+5*cos(4*a)+rand()*6
      return [(u-.5)*650,v*h-6,v*26+8*sin(2*a)+rand()*5]
    },false,true)
    put(ridge,m.plain,0,0,wall+135+i*71,1,1,1,[0x35404b,0x45485a,0x55536b][i],0,0,0,710)
  }
  for(let i=0;i<124;i++){
    const x=(i%2?1:-1)*(10+rand()**2*132),z=wall+33+rand()*115,h=4+rand()*13
    put(drum,m.plain,x,h*.31,z,.22,h*.67,.22,0x542e25,0,0,0,182)
    for(let j=0;j<5;j++){
      const r=h*(.23-j*.029)
      put(needles,m.plain,x,h*(.17+j*.13),z,r,h*.34,r,j%2?0x3a5f56:0x294344,i+j*.71,0,0,214)
    }
  }
  // The elevated inner walks sit over the vault. Stop their foundations
  // at ground level so the cellar ceiling underneath stays clear.
  for(const id of [50,488,490,44,55,509,494,39,510,501])for(const t of layout.zones.get(id).cells){
    const {x,z,h}=t
    box(x,h/2-.37,z,7.59,h+.2,7.59,m.stone,slate,0,296)
    box(x,h-1.31,z,7.98,.66,7.98,m.trim,limestone,0,217)
    if(t.u%2===0){
      const dx=x-Math.sign(x)*3.74
      put(k.clusteredPier,m.edge,dx,0,z,.9,h-1.42,.9,limestone,0,0,0,235)
      put(k.abacus,m.trim,dx,h-2.19,z,1.36,.62,1.33,limestone,0,0,0,195)
    }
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
  const trunk=new T.CylinderGeometry(1.86,2.17,24.6,64,24).translate(0,12.3,0)
  const vertices=trunk.attributes.position
  // After a quarter turn the split face lies exactly on the walking plane.
  for(let i=0;i<vertices.count;i++){
    const a=vertices.getX(i),b=vertices.getZ(i),y=vertices.getY(i)
    const angle=Math.atan2(a,b)+sin(y*.71)*.06
    const r=1+.06*sin(13*angle)+.038*cos(22*angle+y*.53)+.17*clamp(1-y/5)
    vertices.setXYZ(i,a*r,y,Math.max(-1.09,b*r))
  }
  trunk.computeVertexNormals()
  const bark=[trunk],leaves=[],grain=[],rand=random(26)
  for(const s of sides){
    for(let i=0;i<7;i++){
      const y=7+i*2.17+rand()*2,h=2+rand()*4,d=(i%3)*1.47
      const b=s*(3.96+rand()),tip=s*(5.2+rand()*3)
      bark.push(tube([[s,y,0],[s*2.79,y+1.17,d],[b,y+h,d+.74],[tip,y+h+1,d+.37]],.48-i*.034))
      bark.push(tube([[b,y+h,d+.74],[b+s*.45,y+h+2,d+1],[b+s*1.3,y+h+3,d+.37]],.14))
      if(i>2)for(let j=0;j<4;j++)leaves.push(rock.clone().scale(1+rand(),.87+rand(),1.12)
        .rotateZ(rand()).translate(tip+rand()*2-1,y+h+rand()*2,d+.42+rand()))
    }
    for(let i=0;i<4;i++)bark.push(tube([[s*.81,6,i*.27],[s*1.83,2,i*.4],[s*(3+i*.37),.94,i*.58]],.43))
    for(let i=0;i<10;i++){
      const a=s*(i+.27)*.155
      grain.push(tube(Array.from({length:18},(_,j)=>[a+.06*sin(j*2+i),j*1.43,-1.06+rand()*.052]),.065,4))
    }
  }
  const wood=moving(scene,join(bark),m.plain,0x633d2e,tree.name)
  const rings=moving(scene,join(grain),m.plain,0xb37a48,tree.name)
  const crown=moving(scene,join(leaves),m.plain,0xa54b27,tree.name)
  const stop=layout.block(x,z-.51,1.92,1.39,26)
  stop.gate=tree;stop.layer=0
  const matrix=new T.Matrix4()
  let t
  return (dt,pos)=>{
    wood.visible=crown.visible=rings.visible=!stage.value&&Math.hypot(pos.x-x,pos.y,pos.z-z)<161
    const next=t==null||!dt||!wood.visible?+tree.open:clamp(t+(tree.open?1:-1)*dt/.94)
    if(t===next)return
    t=next
    matrix.makeRotationX(PI*.5*t*t).setPosition(x,-1.09,z-.61)
    place(wood,matrix);place(crown,matrix);place(rings,matrix)
  }
}
