import {random,grid} from './geometry.js'

// All phases refer to the same campaign geography. The temporary exterior
// approach occupies the east side of the broken forecourt, not Boss room 26.
export function storyTerrain(phase){
  if(!Number.isInteger(phase)||phase<0||phase>9)throw Error('Invalid outer workshop phase '+phase)
  return Object.freeze({phase,royal:phase>=1,plaza:phase>=1,road:phase>=5,split:phase>=6,astrology:phase>=7})
}
export const storyFront=[[59,47],[60,47],[61,47]]
export const dodge={centre:[2,-420.5],yinling:[-12,-421],fujino:[-12,-419],juzo:[11,-419]}
export function storyHall(a,b){
  const hall=t=>t&&t.h===0&&t.id>=750&&t.id<=779
  return hall(a)&&hall(b)
}
export function storyCourt(curtain,zones,walls,arches,block){
  const s=curtain.story,tree=curtain.tree
  // This original gate opens west into the boss courtyard, not into the
  // new outer approach. Keep its old saved key and physical lock intact.
  Object.assign(curtain.clock,{name:'占星工坊中庭侧门',en:'Observatory court-side gate'})
  Object.assign(zones.get(92),{name:'占星工坊门厅',en:'Observatory Vestibule'})
  if(!s.road){
    // The stone road exists before the first projectile. The oak stays upright,
    // and its genuine later crossing receipt is neither opened nor fabricated.
    for(const t of zones.get(85).cells)if(t.log===tree)delete t.log
    tree.edge.block.gate={open:true}
  }
  if(s.royal){
    const e=curtain.royal.edge
    // The original royal gate has lost its central arch and north panel.
    // Keep an actual traversable side gap after the existing release opens,
    // rather than moving the player across an impassable decorative door.
    const k={x:e.x,z:e.z-1.28,rx:.84,rz:2.15,top:3.35}
    curtain.storyRoyalGate={x:e.x,y:0,z:e.z};curtain.storyRoyalExit={x:e.x,y:0,z:e.z+1.6}
    curtain.storyRoyalBlock=k
    block(k.x,k.z,k.rx,k.rz,k.top).layer=0
  }
  const gate=arches.find(e=>e.storyDoor)
  if(!gate)throw Error('Missing story workshop entrance')
  curtain.storyEntrance=gate
  // The new exterior apron does not silently cross the boss court, the
  // old locked eastern vault, or its underground stair.
  if(s.split){
    // Fallen masonry from the party strike breaks the newly exposed east
    // approach into three short staggered bends. The retaining edges stay
    // supported by the same real slab cells. The west bank's older rooms
    // and the late oak/clock exits are not narrowed.
    curtain.storyDebris=[
      {x:5.1,z:-440.6,rx:1.32,rz:.87,top:1.88},
      {x:8.95,z:-446.0,rx:2.1,rz:1.11,top:1.42},
      {x:5.45,z:-451.25,rx:1.6,rz:.79,top:1.62},
      {x:-6.6,z:-435.95,rx:.98,rz:.77,top:1.48}
    ]
    for(const b of curtain.storyDebris)block(b.x,b.z,b.rx,b.rz,b.top).layer=0
  }
  if(!gate.storyRubble)for(const side of [-1,1])
    block(gate.x+side*gate.nz*2.98,gate.z+side*gate.nx*2.98,gate.nx?.54:.84,gate.nx?.84:.54,8.0).layer=0
}
// The centre's eight-metre crater is not a walking valley. Its visible
// exposed cliff sides are too steep to descend on foot; low flagstones and
// the original hop points outside this bowl stay governed by normal movement.
export function storyCrater(x,z,height){
  const radius=Math.hypot((x-2)/13.2,(z+420.5)/9.8)
  return radius<1.18&&height(x,z,true)<-2.15
}
// Open hall before the quake; ruined interior dividers after it. Preserve
// the same horizontal collision footprints / directed routes as #584, but
// replace intact wall height and portal lintels with real collapsed stone.
export function storyHallMasonry(curtain,walls,arches){
 const pieces=curtain.storyHallPieces=[]
 for(const e of walls){
  if(!storyHall(e.cell,e.other)||e.seal||!e.block||e.ruinWindow||e.starArcade||e.starScar||e.forgeReleaseView||e.ruinBarrier)continue
  e.storyHallRubble=true;e.block.top=3.25;pieces.push({edge:e,kind:'wall'})
 }
 for(const e of arches){
  if(!storyHall(e.cell,e.other)||e.seal||e.gate||e.ruinDrop||e.ruinBarrier||e.stair||e===curtain.ruins?.forge.edge||!e.storyHallJambs?.length)continue
  e.storyHallRubble=true
  for(const b of e.storyHallJambs)b.top=2.75
  pieces.push({edge:e,kind:'portal'})
 }
}
// After the first collapse, the ascent is choked by a genuine fallen
// lintel. The third blast exposes the already sloping wreckage, without
// giving early 773 explorers a route past the required story sequence.
export function storyAscentMasonry(curtain,arches,block){
 if(curtain.story.astrology)return
 const edge=arches.find(e=>e.stair?.rubble&&e.other.id===489)
 if(!edge)throw Error('Missing royal story ascent')
 const s=edge.stair,x=s.x-s.dx*(s.length-.65),z=s.z-s.dz*(s.length-.65)
 const b=block(x,z,s.dx?.67:2.03,s.dx?2.03:.67,3.08);b.layer=s.base
 edge.ruinBarrier={kind:'fallen lintel before third blast',edge}
 curtain.storyAscentDebris={edge,x,z,h:s.base+(s.h-s.base)*.65/s.length}
}
function hallScenery({layout,put,rock,m,cube}){
 const fragments=rock.clone();fragments.name='Royal story · collapsed hall masonry'
 for(const {edge:e,kind}of layout.curtain.storyHallPieces||[]){
  const rng=random(7417+e.cell.u*313+e.cell.v*171+e.other.u*41+e.other.v*71),a=Math.cos(e.angle),b=Math.sin(e.angle)
  const at=(g,mat,u,y,v,w,h,d,c,r=0,rx=0,rz=0)=>put(g,mat,e.x+u*a+v*b,e.base+y,e.z+v*a-u*b,w,h,d,c,e.angle+r,rx,rz,118)
  const colors=[0x8d8994,0x76717b,0xa59a8e,0x615f6a]
  const pile=(lo,hi,H)=>{
   // Broad, overlapping masonry base keeps the full real footprint blocked.
   // The upper chunks lean, taper and break, exposing the former hall above.
   const n=Math.ceil((hi-lo)/.83),step=(hi-lo)/n
   for(let k=0;k<n;k++){
    const u=lo+(k+.5)*step,crest=H*(.53+.47*rng()),t=colors[k%colors.length]
    const root=.68+rng()*.62,lean=(rng()-.5)*.46,offset=(rng()-.5)*.22
    at(k%3===1?cube:fragments,m.stone,u+offset,root*.43,(rng()-.5)*.23,step*(1.13+rng()*.21),root,.88,t,(rng()-.5)*.27,lean,(rng()-.5)*.33)
    at(k%2?fragments:cube,m.stone,u+(rng()-.5)*.51,root*.65+(crest-.81)*.26,(rng()-.5)*.25,step*(.65+.43*rng()),(crest-.39)*.67,.63+.15*rng(),colors[(k+2)%colors.length],(rng()-.5)*1.2,(rng()-.5)*.51,(rng()-.5)*.87)
    if(rng()>.34)at(fragments,m.stone,u+(rng()-.5)*.48,crest-.35,(rng()-.5)*.25,step*(.34+.42*rng()),.37+rng()*.53,.42+rng()*.25,t,rng()*3,(rng()-.5)*.48,(rng()-.5)*.79)
    for(const sign of [-1,1])for(let j=0;j<2;j++)if(rng()>.23)at(j%2?fragments:cube,m.edge,u+(rng()-.5)*step,.06+rng()*.06,sign*(.43+rng()*.25),.13+rng()*.43,.08+rng()*.10,.18+rng()*.31,colors[(k+3)%colors.length],rng()*3,rng()*.18,rng()*.24)
   }
  }
  if(kind==='wall')pile(-3.79,3.79,3.03)
  else{pile(-3.77,-2.20,2.43);pile(2.20,3.77,2.43)}
 }
}
export function storyFrontScenery({layout,put,rock,m,cube}){
  const gate=layout.curtain.storyEntrance
  if(layout.curtain.story.royal)hallScenery({layout,put,rock,m,cube})
  const rand=random(6103)
  if(layout.curtain.story.royal){
    const s=layout.arches.find(e=>e.stair?.rubble&&e.other.id===489)?.stair
    if(!s)throw Error('Missing true rubble ascent')
    const start=s.x-s.dx*s.length
    // A torn flank of the *existing* stair is exposed on the courtyard
    // side. Its rising ridge reads from ground level without pretending the
    // camera is on the roof. The centreline and tread sampler are unchanged.
    const apron=grid(18,4,(u,v)=>{
      const X=start+s.length*u,Y=s.base+(s.h-s.base)*u
      const z=-376.05-v*(1.97+.24*Math.sin(u*11))
      return [X,Y-.19-v*(.84+Math.sin(u*17)*.21)-.07*Math.sin(v*17+u*31),z]
    },false,true)
    apron.name='Royal story · exposed rubble ascent'
    put(apron,m.stone,0,0,0,1,1,1,0x978b7e,0,0,0,180)
    const flankRock=rock.clone();flankRock.name='Royal story · ascent rubble'
    for(let i=0;i<24;i++){
      const u=(i+.35)/24,x=start+s.length*u,y=s.base+(s.h-s.base)*u
      put(flankRock,m.stone,x+.11*(rand()-.5),y-.62-rand()*.62,-376.84-rand()*.91,
        .31+rand()*.68,.49+rand()*.63,.42+rand()*.49,i%3?0x897e76:0xada08e,rand()*4,(rand()-.5)*.5,(rand()-.5)*.55,170)
    }
  }
  if(layout.curtain.storyAscentDebris){
    const {edge,x,z,h}=layout.curtain.storyAscentDebris,cut=rock.clone();cut.name='Royal story · temporary fallen lintel'
    for(let i=0;i<5;i++){
      const v=(i-2)*.83,X=x+edge.nz*v,Z=z+edge.nx*v
      put(cut,m.stone,X,h+.63+rand()*.27,Z,.68+rand()*.36,.79+rand()*.43,.60+rand()*.29,0x817986,rand()*3,(rand()-.5)*.4,(rand()-.5)*.6,138)
      put(cut,m.stone,X+(rand()-.5)*.29,h+1.37+rand()*.37,Z,.60+rand()*.37,.65+rand()*.59,.63+rand()*.29,0x8d8580,rand()*3,(rand()-.5)*.37,(rand()-.5)*.5,138)
    }
    put(cube,m.trim,x+.16,h+1.88,z,3.91,.51,.67,0x8c8382,Math.PI/2,.21,-.26,145)
  }
  const royal=layout.curtain.storyRoyalBlock
  if(royal){
    for(let n=0;n<4;n++)for(let j=0;j<4;j++){
      const z=royal.z+(n-1.5)*.91+(rand()-.5)*.15
      put(rock,m.stone,royal.x+(rand()-.5)*.49,.50+j*.69+rand()*.28,z,
        .8+rand()*.33,.52+rand()*.31,.55+rand()*.17,n%2?0x857b7b:0x6c6268,rand()*6,rand()*.43,(rand()-.5)*.65,125)
    }
    put(cube,m.trim,royal.x+.06,1.84,royal.z-.11,1.13,.49,4.09,0x9b9185,0,.32,-.19,115)
  }
  for(const b of layout.curtain.storyDebris||[]){
    // Seeded angular fragments fill a measured contact footprint. Uneven
    // overlapping pieces and sloped broken faces, not a row of cubes.
    const base=layout.floor(b.x,b.z,false,0)
    for(let i=0;i<6;i++){
      const along=(i%3-1)*b.rx*.56,above=i<3?.48:1.08
      put(rock,m.stone,b.x+along+(rand()-.5)*.18,base+b.top*above*.73,b.z+(rand()-.5)*b.rz*.58,
        b.rx*(.45+.12*rand()),b.top*(.42+.10*rand()),b.rz*(.74+.14*rand()),i%2?0x817985:0x625866,rand()*3,(rand()-.5)*.55,(rand()-.5)*.71,95)
    }
    for(let i=0;i<8;i++){
      const x=b.x+(rand()-.5)*2.16*b.rx,z=b.z+(rand()-.5)*2.65*b.rz
      put(rock,m.edge,x,layout.floor(x,z,false,0)+.12,z,.16+rand()*.32,.13+rand()*.19,.18+rand()*.25,0x98918c,rand()*6,rand(),rand(),48)
    }
  }
  if(!gate?.storyRubble)return
  // A collapsed actual entrance and packed debris, not a painted warning.
  // The large pieces occupy the same three collision bins as the blocked arch.
  for(let n=0;n<3;n++){
    const offset=(n-1)*2.42
    const x=gate.x+gate.nz*offset,z=gate.z+gate.nx*offset
    for(let i=0;i<5;i++){
      const top=.84+i*.56,dx=(rand()-.5)*.38,dz=(rand()-.5)*.42
      put(rock,m.stone,x+dx,top,z+dz,(gate.nx?.97:1.40)*(1-i*.08),.66+rand()*.33,(gate.nx?1.40:.97)*(1-i*.08),i%2?0x858394:0x6c6370,rand()*6.28,(rand()-.5)*.38,(rand()-.5)*.56,110)
    }
    put(cube,m.trim,x-.16,2.4,z,2.35,.98,1.12,0x726c68,n*.38,.19,n*.32-.24,110)
    for(let i=0;i<8;i++){
      const x0=x+(rand()-.5)*2.8,z0=z+(rand()-.5)*2.8
      put(rock,m.edge,x0,.28+rand()*.41,z0,.19+rand()*.56,.18+rand()*.46,.29+rand()*.42,0x928880,rand()*5,rand(),rand(),75)
    }
  }
}
