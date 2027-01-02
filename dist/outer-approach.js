import {impactCourt} from './court-impact.js'
import * as T from './vendor/three.js'
import {PI,sin,cos,random,grid,tube,join,clamp,fade} from './geometry.js'
import {moving,place} from './outer-east.js'
import {front} from './outer-gate.js'
import {barbican} from './outer-curtain.js'
import {moonCourt,courtX} from './moon-court.js'
import {pineNeedles} from './skybridge-gardens.js'

const slate=0x515568,limestone=0xa4a6ad,gold=0xe7b86d,red=0x9d2632
const sides=[-1,1]

export function buildApproach(parts){
  const {layout,box,put,m,kit:k,rock,drum,plane}=parts
  const {outer,jump,tree,story}=layout.curtain
  const needles=pineNeedles()
  const rand=random(43),wall=outer.trigger.z,top=jump.from.h
  barbican(parts)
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
      // The forecourt basin's foot starts .01 above its origin. Seat it on the 1.147 m altar.
      if(s<0)p(k.altar,m.bronze,d*3.29,0,1,.52,(1.19+.01*.61)/1.147,.52,gold)
      p(k.basin,m.bronze,d*3.29,1.19,1,.65,.61,.65,gold)
      parts.candles(d*3.29,1.69,wall+s*4.8,8,.45,true)
      // The plinth mesh cuts each corner from (1,.68) to (.68,1).
      // A single bevelled footprint keeps those diagonal faces solid on both levels.
      const solid=(x,dz,rx,rz,layer,height)=>Object.assign(layout.block(d*x,wall+s*dz,rx,rz,height),{layer,late:true})
      for(const h of [0,top])solid(6.3,4.32,2.58,2.13,h,h?10:top).bevel=.32
      solid(3.29,4.8,.65,.65,0,2.3)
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
  // The barracks fill the ground west of the road. The nearest ridge bends
  // round their south wall, and no pine takes root in a room or reaches into one.
  const camp=[...layout.tiles.values()].filter(t=>t.h===0&&t.zone.inside)
  for(let i=0;i<3;i++){
    const ridge=grid(100,6,(u,v)=>{
      const a=u*31+i*7,bend=i?0:46*fade((.5-u)*650,0,30)
      const h=16+14*i+9*sin(a)+5*cos(4*a)+rand()*6
      return [(u-.5)*650,v*h-6,v*26+8*sin(2*a)+rand()*5+bend]
    },false,true)
    put(ridge,m.plain,0,0,wall+135+i*71,1,1,1,[0x35404b,0x45485a,0x55536b][i],0,0,0,710)
  }
  for(let i=0;i<124;i++){
    const x=(i%2?1:-1)*(10+rand()**2*132),z=wall+33+rand()*115,h=4+rand()*13,reach=3.8+h*.23
    if(camp.some(t=>Math.abs(t.x-x)<reach&&Math.abs(t.z-z)<reach))continue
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
  // Only the legacy map has exposed banks before the works collapse.
  const north=tree.edge.z,south=north+3*7.6
  // The fractured surface stones are separate dodecahedra: their gaps must
  // show the body of this bank, not the distant landscape. Set the masonry
  // back from their irregular faces and below the paving. Never add a walk
  // surface to the gulf; the fallen tree remains the only crossing.
  const rockBase=-32,lipTop=-.14,west=-20*2.42-3.62,east=6*2.42+3.62
  if(layout.curtain.ruins)impactCourt(parts)
  else if(!story)for(const sign of sides){
    const bank=sign===1?north:south
    const bays=Math.ceil((east-west)/7.6),width=(east-west)/bays
    for(let i=0;i<bays;i++)
      box(west+(i+.5)*width,(rockBase+lipTop)/2,bank-sign*2.72,
        width,lipTop-rockBase,4.8,m.stone,slate,0,178)
  }
  // Close the blind end under the workshop and return the far-side footing
  // into solid ground. These sit below street level; the rim, the skyline and
  // the eastern cellar remain open. No cap spans the gap between the banks.
  box(west,(rockBase+lipTop)/2,(north+south)/2,3.8,lipTop-rockBase,
    south-north+9.8,m.stone,slate,0,178)
  const terraceStart=layout.curtain.ruins?north:north-2.72-4.8/2
  const terraceEnd=Math.min(...layout.zones.get(26).cells.map(t=>t.z))-7.6/2
  box((west+east)/2,(rockBase+lipTop)/2,(terraceStart+terraceEnd)/2,
    east-west,lipTop-rockBase,terraceStart-terraceEnd,m.stone,slate,0,178)
  // Across the court, the exposed face of the west rampart ends just below
  // street level. Back its foot from the Royal Rampart Walk to the western
  // ladder; a recessed strip under the existing facade leaves the vault and
  // the entire rift open. The exposed brickwork above grade stays unchanged.
  const walk=layout.zones.get(488).cells,ladder=layout.zones.get(509).cells
  const faceX=Math.max(...walk.map(t=>t.x))+7.6/2
  const nearZ=Math.max(...walk.map(t=>t.z))+7.6/2,farZ=Math.min(...ladder.map(t=>t.z))-7.6/2
  box(faceX-.55,-2.6,(nearZ+farZ)/2,.9,4.4,nearZ-farZ,m.stone,slate,0,296)
  // The western end runs under the Royal Works. Its lowest occupied deck
  // steps up toward the back; only support those existing upper-floor bays.
  // Leave their cantilevered lips and the air above the roofs in silhouette.
  for(const t of layout.tiles.values()){
    if(t.id<750||t.id>=870||t.overpass||t.h<=0||
       t.x>west||t.x<west-4*7.6||t.z<north||t.z>south)continue
    const top=t.h-.34
    box(t.x,(rockBase+top)/2,t.z,7.6,top-rockBase,7.6,m.stone,slate,0,186)
  }
  // Flush stone borders carry the gate axis across the square to the oak.
  if(story&&!story.astrology){
    const {disc}=parts,brass=0xbe9a65,blue=0x758ca9
    const pave=(x,z,w,d)=>put(plane,m.floor,x,.009,z,w,d,1,blue,0,-PI/2,0,148)
    for(const s of sides){
      pave(s*23.6,-406.6,1.5,54.7)
      if(s>0||!story.split)pave(0,-406.6+s*26.6,47.2,1.5)
      else{
        // The third shot cuts through both the border and the gate axis.
        pave(-16.3,-433.2,14.6,1.5)
        pave(13.3,-433.2,20.6,1.5)
      }
      for(const end of sides)put(k.star,m.bronze,s*23.6,.023,-406.6+end*26.6,.97,.97,.09,brass,0,-PI/2,0,128)
      if(!story.road)pave(s*2.55,-445.8,.86,26.1)
      const length=story.split?23.4:27.12
      pave(s*2.55,-379.8-length/2,.86,length)
    }
    const door=layout.curtain.royal.edge
    for(const s of sides)pave((door.x-2.55)/2,door.z+s*2.55,-door.x-2.55,.86)
    if(!story.split){
      const z=-418,rim=new T.RingGeometry(.979,1,80)
      put(disc,m.floor,0,.013,z,11.2,11.2,1,blue,0,-PI/2,0,148)
      for(const r of [10.91,9.36,4.1])put(rim,m.bronze,0,.029,z,r,r,1,brass,0,-PI/2,0,140)
      for(let i=0;i<16;i++){
        const a=i*PI/8
        put(k.star,m.bronze,10.13*sin(a),.031,z+10.13*cos(a),.28,.61,.142,brass,a,-PI/2,0,114)
      }
      put(k.star,m.bronze,0,.031,z,8.94,8.94,.1,brass,0,-PI/2,0,141)
      put(k.star,m.floor,0,.043,z,6.22,6.22,.1,0xc0cee2,PI/4,-PI/2,0,141)
    }
  }
  for(const sign of sides){
    const bank=sign===1?north:south
    // Preserve the seeded stones at the unrelated one-way jump below.
    if(layout.curtain.ruins||story){
      for(let i=0;i<27*(5+4*9);i++)rand()
    }else for(let i=-20;i<=6;i++){
      const x=i*2.42,z=bank-sign*(.5+rand())
      put(rock,m.stone,x,-15,z,3.62,15.63,3.26,slate,rand(),sign*.11,rand()*.13,147)
      put(rock,m.edge,x,-.84,z,2.01,1.15,1.67,i%3?0x817978:limestone,rand(),.27*sign,rand()*.41,102)
      for(let j=0;j<4;j++)put(rock,m.stone,x+rand(),-1-rand()*7,z+sign*rand()*4,
        rand(),rand()*1.21,rand(),slate,rand(),rand(),rand(),80)
    }
    for(let i=1;i<=(layout.curtain.ruins?1:story?4:7);i++){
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
  const oak=oldTree(parts,tree),wallHit=barracks(parts)
  const court=layout.curtain.court=moonCourt(parts)
  return (dt,pos)=>{oak(dt,pos);wallHit(dt,pos);court.update(dt,pos)}
}

function barracks({scene,layout,stage,put,box,cube,drum,rock,kit:k,m}){
  const {winch,breach}=layout.curtain
  // The guardian stands under the last bay of the barracks. Beyond the
  // pillars the roof ends and the short stretch of open road begins.
  const post=winch.exit.other
  box(post.x,5.95,post.z,7.68,.68,7.61,m.stone,slate)
  for(const row of winch.piers){
    const z=row[0].z
    box(post.x,5.48,z,7.65,.34,1.12,m.trim,limestone)
    for(const {x} of row){
      put(k.clusteredPier,m.edge,x,0,z,.44,5.42,.44,limestone)
      for(const y of [.21,5.19])box(x,y,z,1.11,.42,1.11,m.bronze,gold)
    }
    put(k.pennon,m.cloth,post.x+3.8,1.94,z,.98,3.49,.14,red,PI/2)
  }
  // Brass spindle on the right jamb when approaching from the beacon walk.
  const {x:ax,z:az}=winch.base
  box(ax,.68,az,1.53,1.36,1.21,m.stone,slate)
  box(ax,.13,az,1.71,.26,1.41,m.trim,limestone)
  for(const s of sides)box(ax+s*.63,.78,az-.62,.073,1.14,.09,m.bronze,gold)
  put(k.crownMark,m.bronze,ax,.82,az-.63,.78,.72,.098,gold,PI)
  box(ax,1.36,az,1.62,.15,1.32,m.bronze,gold)
  put(drum,m.bronze,ax,1.86,az,.45,1.04,.45,0x6e4732,0,PI/2)
  put(k.ratchet,m.bronze,ax,1.86,az-.54,1.48,1.48,1.21,gold)
  put(drum,m.bronze,ax,1.86,az-.63,.31,.11,.31,0x672f25,0,PI/2)
  for(const s of sides)box(ax+s*.32,3.78,az,.058,4.15,.06,m.bronze,gold)
  const handle=moving(scene,join([cube.clone().scale(.115,1.21,.13).translate(0,.49,0),
    drum.clone().scale(.114,.62,.114).rotateX(PI/2).translate(0,1.06,.22)]),m.bronze,gold,'军营绞盘')
  const jewel=moving(scene,k.garnet,m.glow,new T.Color(4,1.63,.33),'绞盘手柄')
  // A sealed masonry panel fills the existing ragged stone frame, all the
  // way to the ground. The bolt sends the courses inward in staggered rows.
  const {x,z}=breach.edge,rnd=random(637),stones=[]
  for(let row=0;row<8;row++){
    const n=row%2?5:6
    for(let i=0;i<n;i++){
      const u=6.2*((i+.5)/n-.5),v=.35+row*.69
      stones.push({u,v,w:6.2/n,depth:rnd()*.049,kick:2.5+rnd()*3.1,spin:rnd()*5-2.5,delay:.057*Math.hypot(u,v-1.25)})
    }
  }
  const bricks=moving(scene,cube,m.stone,slate,'裂墙',stones.length)
  stones.forEach((s,i)=>bricks.setColorAt(i,new T.Color(0x9994a0).multiplyScalar(.64+rnd()*.55)))
  const rifts=[[[.75,5.6],[.15,4.85],[.43,4.32],[-.21,3.5],[.04,2.82],[-.4,2.45],[.12,1.4],[-.61,.89],[-.48,0]],
    [[-.21,3.5],[-1.1,3.31],[-1.52,2.69],[-2.87,2.35]],[[.04,2.82],[.89,2.5],[1.21,2.73],[2.84,1.86]],
    [[.12,1.4],[.69,1.63],[1.38,.92],[2.63,.75]],[[-1.1,3.31],[-1.5,4.1],[-2.66,4.61]]]
  const cracks=moving(scene,join(rifts.map((line,i)=>tube(line.flatMap(([a,b],j)=>{
    if(!j)return [[a,b,0]]
    const [u,v]=line[j-1]
    return [[(u+a)/2+(rnd()-.5)*.22,(v+b)/2+(rnd()-.5)*.18,0],[a,b,0]]
  }),i?.025:.051,5))),m.plain,0x160f19,'裂缝')
  const chips=moving(scene,rock,m.edge,limestone,'碎石',39)
  // Aiming mark and quarrel belong to the wall, so an unavailable actor
  // download cannot leave an empty cutscene or stop the opener.
  const sight=moving(scene,tube([[0,.34,0],[.24,0,0],[0,-.34,0],[-.24,0,0],[0,.34,0]],.017,5),m.glow,new T.Color(4,1.68,.29),'弩炮瞄点')
  const bolt=moving(scene,join([tube([[-1.12,.05,1.08],[-.09,0,.09]],.028,6),
    new T.ConeGeometry(.102,.34,6).rotateX(-PI/2).rotateY(-.8)]),m.glow,new T.Color(6,2.65,.48),'弩炮曳光')
  const splinters=Array.from({length:chips.count},()=>[rnd()*12-6,1+rnd()*6,rnd()*5,rnd()*.14+.035])
  const matrix=new T.Matrix4(),scale=new T.Vector3()
  place(cracks,matrix.makeTranslation(x,0,z+.417))
  let elapsed=breach.open?2:-1,lever=+winch.open
  return (dt,pos)=>{
    const near=!stage.value&&Math.hypot(pos.x-x,pos.y,pos.z-z)<78
    handle.visible=near;jewel.visible=near&&!winch.open
    if(near){
      lever=dt?clamp(lever+(winch.open?1:-1)*dt*2.6):+winch.open
      place(handle,matrix.makeRotationZ(-.47+lever*2.57).setPosition(ax,1.86,az-.71))
      if(jewel.visible)place(jewel,matrix.makeScale(.18,.32,.18).setPosition(ax+.48,2.8,az-1.28))
    }
    cracks.visible=near&&!breach.open
    const aim=breach.aim
    sight.visible=cracks.visible&&!!aim
    bolt.visible=sight.visible&&aim.flight>0
    if(sight.visible){
      const spread=1+1.6*clamp(1-aim.t/3.7)
      place(sight,matrix.makeScale(spread,spread,1).setPosition(x+.12,1.4,z+.46))
      const remaining=1-aim.flight
      if(bolt.visible)place(bolt,matrix.makeTranslation(x+.12-3.1*remaining,1.4+.14*remaining,z+.47+3*remaining))
    }
    const next=!breach.open?0:near&&dt?Math.min(2,elapsed+dt):2
    bricks.visible=near&&next<1.48
    chips.visible=bricks.visible&&next>0
    // Initialise the closed panel even when the first frame is in the chapel.
    if(next<1.48&&next!==elapsed){
      stones.forEach(({u,v,w,depth,kick,spin,delay},i)=>{
        const a=Math.max(0,next-delay)
        matrix.makeRotationX(spin*a).scale(scale.set(w+.003,.697,.73))
          .setPosition(x+u*(1+a*.9),v+kick*.46*a-8*a*a,z+depth-kick*a)
        bricks.setMatrixAt(i,matrix)
      })
      bricks.instanceMatrix.needsUpdate=true
      bricks.computeBoundingSphere()
      if(chips.visible){
        splinters.forEach(([dx,dy,dz,r],i)=>{
          matrix.makeRotationZ(dx*next*3).scale(scale.set(r,r*.69,r*1.22))
          chips.setMatrixAt(i,matrix.setPosition(x+dx*next,1.32+(dy-10*next)*next,z+.4-dz*next))
        })
        chips.instanceMatrix.needsUpdate=true
        chips.computeBoundingSphere()
      }
    }
    elapsed=next
  }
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
  const bark=[trunk],leaves=[],grain=[],rand=random(26),tips=[],edges=[]
  const leaf=new T.OctahedronGeometry(1)
  function bough(x,y,z,w){
    for(let i=0;i<6;i++){
      const a=rand()*2*PI,size=w*(.32+rand()*.35)
      const u=x+cos(a)*w*.64,v=y+rand()*.97,h=z+sin(a)*w*.37
      leaves.push(rock.clone().scale(size,.61*size,.86*size).rotateZ(rand()-.5).translate(u,v,h))
      for(let j=0;j<12;j++){
        const p=rand()*2*PI,d=size*(.64+rand()*.46),r=.19+rand()*.38
        const cluster=j<3?edges:tips
        cluster.push(leaf.clone().scale(r,.12*r,.64*r).rotateZ(rand()*1.5-1).rotateY(-p)
          .translate(u+cos(p)*d,v+size*(rand()-.24),h+sin(p)*d))
      }
    }
  }
  for(const s of sides){
    for(let i=0;i<7;i++){
      const y=7+i*2.17+rand()*2,h=2+rand()*4,d=(i%3)*1.47
      const b=s*(3.96+rand()),tip=s*(5.2+rand()*3)
      bark.push(tube([[s,y,0],[s*2.79,y+1.17,d],[b,y+h,d+.74],[tip,y+h+1,d+.37]],.48-i*.034))
      bark.push(tube([[b,y+h,d+.74],[b+s*.45,y+h+2,d+1],[b+s*1.3,y+h+3,d+.37]],.14))
      bough(tip,y+h+.63,d+.37,1.86+rand())
      if(i>1)bough(b+s*1.3,y+h+2.69,d+.37,1.53+rand())
    }
    for(let i=0;i<4;i++)bark.push(tube([[s*.81,6,i*.27],[s*1.83,2,i*.4],[s*(3+i*.37),.94,i*.58]],.43))
    for(let i=0;i<10;i++){
      const a=s*(i+.27)*.155
      grain.push(tube(Array.from({length:18},(_,j)=>[a+.06*sin(j*2+i),j*1.43,-1.06+rand()*.052]),.065,4))
    }
  }
  bough(0,24,.29,3.64)
  const layers=[[bark,m.plain,0x633d2e],[grain,m.plain,0xb37a48],[leaves,m.plain,0xc9481f],
    [tips,m.plain,0xff8623],[edges,m.glow,0xf69c34]].map(([g,mat,tint])=>moving(scene,join(g),mat,tint,tree.name))
  const stop=layout.block(x,z-.51,1.92,1.39,26)
  stop.gate=tree;stop.layer=0
  const matrix=new T.Matrix4(),scale=new T.Vector3(.55,.42,.55)
  let t,staged=false
  tree.unsettledStump=null // a newly mounted, already felled oak starts flat
  return (dt,pos)=>{
    const arena=!!stage.value&&Math.abs(pos.x-courtX)<30
    const visible=arena||!stage.value&&Math.hypot(pos.x-x,pos.y,pos.z-z)<161
    for(const obj of layers)obj.visible=visible
    const next=arena||staged||t==null||!dt||!visible?+tree.open:clamp(t+(tree.open?1:-1)*dt/.94)
    if(t===next&&staged===arena)return
    t=next;staged=arena
    tree.unsettledStump=t<1?stop:null
    if(arena)matrix.makeRotationZ(tree.open?PI*.5:.09).scale(scale).setPosition(courtX-10.6,-.51,-8.1)
    else matrix.makeRotationX(PI*.5*t*t).setPosition(x,-1.09,z-.61)
    for(const obj of layers)place(obj,matrix)
  }
}
