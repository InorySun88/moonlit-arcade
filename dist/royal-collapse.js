import * as T from './vendor/three.js'
import {V,PI,join,random} from './geometry.js'
import {stairEdge,forgeCartSlide} from './royal-breach.js'
import {moving,place} from './outer-east.js'

const iron=0x383544,ash=0xa3a5af,gold=0xe9b864,oak=0x895035,wine=0xac2430
const amber=new T.Color(3.6,1.38,.28),sides=[-1,1]

// One casting at two scales. Both faces are normal to X, towards the ladder.
function sunWheel(){
  const parts=[new T.TorusGeometry(.91,.071,6,32),new T.CylinderGeometry(.17,.17,.14,12).rotateX(PI/2)]
  for(let i=0;i<4;i++)parts.push(new T.BoxGeometry(1.84,.049,.09).rotateZ(i*PI/4))
  return join(parts).rotateY(PI/2)
}

function oreCart({scene,stage,m,cube,box},cart,wheel){
  const {x,z}=cart,frame=[],matrix=new T.Matrix4()
  const plank=(u,v,d,w,h,l,tint,rot=0,g=cube)=>{
    const p=g.clone().scale(w,h,l).rotateX(rot).translate(u,v,d)
    const c=new T.Color(tint),a=new T.BufferAttribute(new Float32Array(p.attributes.position.count*3),3)
    for(let i=0;i<a.count;i++)a.setXYZ(i,c.r,c.g,c.b)
    frame.push(p.setAttribute('color',a))
  }
  plank(0,.38,0,1.35,.23,2.43,iron)
  plank(0,1.29,0,1.15,1.6,2.29,0x5c321e)
  const rim=new T.TorusGeometry(.193,.071,6,14).rotateY(PI/2)
  for(const s of sides){
    for(let i=0;i<6;i++)plank(s*.58,.64+i*.25,0,.088,.229,2.26,i%2?oak:0xb47149)
    for(const y of [.54,1.74,2.06])plank(s*.62,y,0,.115,.107,2.38,iron)
    for(const a of sides){
      plank(s*.61,1.28,a*1.11,.13,1.66,.13,iron)
      plank(s*.598,.282,a*.81,1,1,1,iron,0,rim)
      plank(s*.598,.282,a*.81,.15,.13,.13,gold)
      plank(s*.69,1.29,a*.67,.099,1.53,.102,0x553425,a*.55)
    }
    box(x+.52+s*.598,.009,z-1.31,.109,.018,5.44,m.bronze,0x89664a)
  }
  for(let i=0;i<7;i++)plank(-.54+.18*i,2.11,0,.17,.09,2.22,oak)
  plank(.75,1.31,0,.046,1.51,.96,wine)
  for(const a of sides)plank(.78,1.31,.43*a,.022,1.49,.032,gold)
  const body=moving(scene,join(frame),m.enamel,0xffffff,'Royal ore cart')
  const seal=moving(scene,wheel,m.glow,0xe5aa53,'Royal cart wheel')
  let slide,placed
  return (dt,p)=>{
    slide=forgeCartSlide(cart,slide,dt)
    body.visible=seal.visible=!stage.value&&Math.hypot(x-p.x,z-p.z)<39
    if(!body.visible||placed===slide)return
    placed=slide
    const d=z-2.58*slide*slide*(3-2*slide)
    place(body,matrix.makeTranslation(x+.52,0,d))
    place(seal,matrix.makeScale(.378,.378,.378).setPosition(x+1.34,1.39,d))
  }
}

export function royalCollapse(parts,rocks){
  const {put,box,m,cube,layout,lanterns,kit}=parts
  const {spall,bond,timber,scantling,course}=rocks
  const ruins=layout.curtain.ruins,c=ruins.forge,wheel=sunWheel(),rand=random(751)
  const {x,z}=c.trigger,H=c.watch.h
  const beam=(g,mat,a,b,w,d,tint,range=135)=>{
    const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y
    put(g,mat,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,Math.hypot(dx,dy,dz),w,d,tint,
      Math.atan2(-dz,dx),0,Math.atan2(dy,Math.hypot(dx,dz)),range)
  }
  const lamp=(x,y,z,s=1)=>{
    box(x,y,z,.32*s,.74*s,.32*s,m.glow,amber,0,100)
    for(const a of sides){
      box(x,y+a*.41*s,z,.47*s,.102*s,.47*s,m.bronze,iron,0,74)
      for(const b of sides)box(x+.16*s*a,y,z+.16*s*b,.049*s,.8*s,.049*s,m.bronze,iron,0,59)
    }
    lanterns.push(V(x,y,z))
  }

  // A broad return hides the only low door until the player comes back
  // from the east. The rails continue into a pocket in front of the wall.
  for(const a of sides){
    box(c.x-.32,4.21,z+a*2.56,1.02,8.42,2.54,m.stone,ash)
    box(c.x-.17,1.14,z+a*1.28,1.04,2.28,.19,m.bronze,iron)
  }
  box(c.x-.32,5.34,z,1.02,6.18,2.72,m.stone,ash)
  box(c.x-.16,2.26,z,1.12,.28,3.02,m.edge,iron)
  box(c.x+1.73,4.21,z+2.59,1.77,8.42,2.65,m.stone,ash)
  box(c.x+1.73,2.37,z+2.59,1.83,.31,2.76,m.trim,iron)
  box(c.x-3.54,4.24,z-3.8,7.66,8.48,.86,m.stone,ash)
  lamp(x-1.32,2,z-2.91,.84)
  lamp(x-10.56,2.31,z+2.51)
  for(const offset of [4.48,9.91,16.3])for(const a of sides)lamp(x+a*3.13,2.36,z+offset,.92)
  for(const offset of [5.18,10.14])for(const a of sides)lamp(x+offset,2.16,z+a*3.14,.87)
  const low=c.ladder.low
  for(const a of sides){
    const u=low.x+1.12+a*1.19
    put(kit.clusteredPier,m.edge,u,0,low.z+1.47,.354,H,.354,ash)
    for(const h of [2.71,6.16,H+1.73])lamp(u,h,low.z+1.9,.84)
    box(u,H+.56,low.z+1.81,.12,1.13,2.52,m.bronze,iron)
    box(u,H+1.18,low.z+1.81,.16,.13,2.55,m.bronze,gold)
  }
  box(low.x+1.12,H+.58,low.z+3.02,2.55,1.16,.18,m.edge,iron)

  // Top flight crushed against its end wall. The lower ladder is sheltered.
  const t=c.watch
  // The stair survives on the east side. Its torn western cheek gives a
  // downward sightline through the *slab*, not just an eye-level wall hole.
  const lipZ=t.z-.74
  for(let i=0;i<10;i++){
    const b=.07*Math.sin(i*2.82)
    box(t.x+1.56+b,H+.09+.06*i,t.z-.79-i*.32,3.01-2*b,.18+i*.12,.36,m.stone,ash)
  }
  for(let i=0;i<23;i++){
    const u=.77+rand()*1.91,h=i<12?.6+rand():1.74+rand()*2.2
    put(spall,m.fracture,t.x+u,H+h,t.z-3.31,.69+rand()*.65,1+rand()*1.94,1.51,ash,rand(),rand()*.81,rand()-.5,86)
  }
  for(const [y,a,d] of [[1.18,.24,3.59],[3.1,-.53,2.92],[4.77,.94,3.08]]){
    put(cube,m.stone,t.x+1.74,H+y,t.z-d,3.62,1.03,1.57,0x72788b,0,.16,a,108)
    put(timber,m.fracture,t.x+1.74,H+y-.44,t.z-d+.69,3.69,.42,.51,oak,0,0,a,92)
  }
  // Structural shoulder and the remains of the upper lintel. Do not draw a
  // wall or skirt across the aperture. A low bent loading rail, not an
  // invisible full-height wall, tells the player where the safe walk stops.
  const wallZ=t.z-3.8
  for(const [cx,width,top] of [[1.82,3.96,7.92],[-3.60,.48,4.63]]){
    box(t.x+cx,H+(top-.65)/2,wallZ,width,top+.65,.81,m.stone,ash,0,110)
    box(t.x+cx,H-.73,wallZ,width,.29,.93,m.edge,iron,0,84)
  }
  for(let i=0;i<7;i++){
    const k=(i+.5)/7,u=-3.34+3.22*k,h=.55+1.30*k
    put(bond,m.fracture,t.x+u,H+5.88+h/2,wallZ,.58,h,.87,ash,0,0,.12*Math.sin(i*4),104)
  }
  put(timber,m.fracture,t.x-1.77,H+5.94,wallZ-.11,3.22,.35,.53,oak,0,0,.13,105)
  for(const [u,h] of [[-3.21,.72],[-.28,.88]]){
    box(t.x+u,H+h*.48,lipZ+.04,.17,h,.21,m.bronze,iron,0,72)
    box(t.x+u,H+.065,lipZ+.04,.31,.13,.33,m.edge,ash,0,72)
  }
  put(scantling,m.fracture,t.x-1.76,H+.72,lipZ+.04,3.11,.13,.16,oak,0,0,.052,78)
  for(let i=0;i<8;i++){
    const u=-3.19+i*.407
    put(spall,m.fracture,t.x+u,H-.29,lipZ+.06,.48,.38+.04*Math.sin(i),.33,ash,.08*i,0,.12*Math.sin(i*3),85)
  }
  // Replace the hidden back-of-jamb plate, don't add a dummy switch for
  // the camera. One press in 773 operates the same saved gate as before.
  const mount=c.releaseMount,angle=c.releaseAngle,cs=Math.cos(angle),sn=Math.sin(angle)
  const fit=(g,material,u,y,d,w,h,l,color,roll=0)=>put(g,material,
    mount.x+u*cs+d*sn,mount.y+y,mount.z-u*sn+d*cs,w,h,l,color,angle,0,roll,75)
  const plate=cube.clone();plate.name='Rain Curb · release body'
  const socket=cube.clone();socket.name='Rain Curb · release socket'
  const shoe=cube.clone();shoe.name='Rain Curb · jamb shoe'
  const hardware=kit.garnet.clone();hardware.name='Rain Curb · release hardware'
  // Seat the diagonal casting on a square iron shoe rooted in the actual jamb.
  // Only this backing may enter masonry; all rotating parts sit clear of it.
  put(shoe,m.edge,mount.x+.24,mount.y+1.40,mount.z+.26,.40,.82,.49,iron,0,0,0,75)
  fit(socket,m.edge,0,1.40,-.06,.53,.82,.29,iron)
  fit(plate,m.edge,0,1.40,.03,.82,.97,.24,iron)
  for(const u of [-.31,.31])for(const h of [1.04,1.76])
    fit(hardware,m.bronze,u,h,.176,.06,.065,.045,gold)
  const crank=new T.TorusGeometry(.31,.055,8,24);crank.name='Rain Curb · release crank'
  const pin=new T.CylinderGeometry(.078,.078,.22,10).rotateX(PI/2);pin.name='Rain Curb · release axle'
  const ratchet=kit.ratchet.clone();ratchet.name='Rain Curb · release ratchet'
  const spoke=cube.clone();spoke.name='Rain Curb · release spoke'
  fit(ratchet,m.bronze,0,1.49,.20,.56,.56,.12,0x8e7756)
  fit(crank,m.bronze,0,1.49,.32,1,1,1,gold)
  for(const a of [0,PI/3,PI*2/3])fit(spoke,m.bronze,0,1.49,.32,.58,.045,.048,gold,a)
  fit(pin,m.bronze,0,1.49,.34,1,1,1,iron)
  fit(hardware,m.glow,0,1.49,.46,.071,.096,.06,amber)
  fit(pin,m.bronze,.228,1.68,.434,.87,.87,1.58,gold)

  // The banner and the stair belong to the walkable west landing.
  const p=c.wheel
  put(kit.clusteredPier,m.edge,p.x-.42,-14,p.z-.89,.78,p.y+7.86,.76,ash,0,0,0,164)
  box(p.x-.41,p.y-6.22,p.z,.92,.57,6.32,m.edge,ash,0,164)
  beam(timber,m.fracture,V(p.x-.42,p.y-8.85,p.z-.89),V(p.x-.42,p.y-6.43,p.z+2.83),.48,.42,oak)
  wheel.name='Royal sun wheel'
  put(wheel,m.glow,p.x,p.y,p.z,2.45,2.45,2.45,new T.Color(3.56,1.69,.28),0,0,0,175)
  for(const a of sides){
    const v=p.z+a*2.89
    box(p.x-.41,p.y-1.58,v,.43,8.82,.45,m.edge,iron,0,165)
    put(kit.pinnacle,m.bronze,p.x-.41,p.y+2.74,v,.52,1.68,.52,gold,0,0,0,150)
    box(p.x-.32,p.y-.38,p.z+a*1.34,.106,6.68,2.62,m.plain,wine,0,162)
    box(p.x-.23,p.y-.38,p.z+a*2.51,.105,6.68,.081,m.glow,0xe99742,0,169)
    lamp(p.x-.26,p.y-4.22,v,.98)
  }
  box(p.x-.41,p.y+2.95,p.z,.48,.36,6.51,m.bronze,gold,0,164)
  for(const e of layout.arches)if(e.stair?.sunStair){
    const s=e.stair
    const edge=(j,y)=>stairEdge(s,j,y)
    beam(cube,m.edge,edge(0,-.2),edge(1,-.2),.62,.38,ash)
    beam(cube,m.glow,edge(0,.21),edge(1,.21),.108,.113,0xe59438)
    for(const i of [.09,.5,.92]){
      const a=edge(i,.84)
      box(a.x,a.y-.18,a.z,.15,1.46,.15,m.bronze,iron,0,102)
      lamp(a.x,a.y+.58,a.z,.75)
    }
  }

  // Extrude the actual cut line. Group the broken plates so each torn
  // edge need not allocate a masonry batch of its own.
  const plates=[]
  for(const t of layout.tiles.values())if(t.fracture){
    const {nx,nz,rim}=t.fracture
    const xy=(u,v)=>new T.Vector2(nx*v-nz*u,-nz*v-nx*u)
    const path=rim.map((v,i)=>xy(.95*i-3.8,v))
    // The low smithy roof looks flush with these two blocked corners. Keep
    // the rest of each fracture exposed, including its views and legal drops.
    const corner=t.id===785&&t.v===38&&nz===-1?7:t.id===788&&t.v===40&&nx===-1?1:null
    if(corner!==null){
      const at=path[corner],tangent=path[corner+1].clone().sub(path[corner-1]).normalize()
      const angle=Math.atan2(tangent.y,tangent.x),cx=t.x+at.x,cz=t.z-at.y
      put(course,m.fracture,cx,t.h+.19,cz,.89,.48,.51,0x797681,angle,0,.034,100)
      put(bond,m.fracture,cx-.045*tangent.x,t.h+.48,cz+.045*tangent.y,.73,.32,.43,ash,angle,0,-.13,100)
    }
    const shape=new T.Shape([...path,xy(3.8,-3.8),xy(-3.8,-3.8)])
    const slab=new T.ExtrudeGeometry(shape,{depth:.56,bevelEnabled:false}).rotateX(-PI/2)
    plates.push(slab.translate(t.x-x,t.h-.56,t.z-z))
    for(let i=1;i<path.length;i++){
      const a=path[i],b=path[i-1]
      put(spall,m.fracture,t.x+(a.x+b.x)/2,t.h-.33,t.z-(a.y+b.y)/2,
        a.distanceTo(b)*1.21,.58+rand()*.37,.33+rand()*.44,ash,Math.atan2(a.y-b.y,a.x-b.x),.22*rand(),.21*rand()-.1,101)
    }
  }
  const deck=join(plates)
  deck.name='Royal fractured decks'
  put(deck,m.floor,x,0,z,1,1,1,0xbecee1,0,0,0,221)
  for(const e of ruins.exterior)if(e.forgeEdge&&!e.storyMissingCap&&!e.shrineFall){
    const {cell:t,nx,nz}=e
    if(t.fracture?.nx===nx&&t.fracture.nz===nz)continue
    const view=t===c.watch||t.ruinGlimpse||t.ruinBalcony
    if(t.id===87||t.id===827&&t.v===33||t.id===805&&t.v===33)continue
    box(e.x,t.h+.28,e.z,7.62,.57,.49,m.stone,0x767582,e.angle,125)
    for(let i=0;i<9;i++){
      const u=(i-4)*.85
      put(bond,m.fracture,e.x+u*nz,t.h+.61,e.z-u*nx,.91,view?.37:.28+rand()*.74,.55,ash,e.angle,0,.17*rand()-.08,84)
    }
    if(!view)continue
    for(const a of sides){
      const px=e.x+a*nz*3.46,pz=e.z-a*nx*3.46
      put(kit.clusteredPier,m.edge,px,t.h,pz,.45,5.84,.43,ash,e.angle,0,0,114)
      put(course,m.fracture,px,t.h+5.86,pz,.92,.5,.93,ash,e.angle,0,a*.18,115)
    }
  }
  if(ruins.shrineFall)fallenWaterShrine(parts,rocks,ruins.shrineFall,beam)
  wreckage(parts,rocks,beam,rand)
  return oreCart(parts,c,wheel)
}

// Only the chipped crest survives at the rain curb. A snapped spring arch
// and roof slabs sit *below* the old tile level, leaning into a broken pier.
// The seam shared with the aisle is the physical low sill, not an invisible
// full-height panel. Small angular slides spill out from the two big falls.
function fallenWaterShrine({put,m,kit},{spall,bond,course,timber},fall,beam){
  const {x,z,profile}=fall,rnd=random(776643),pts=[],uv=[],color=[]
  const bands=[[-.11,-.84],[.04,.02],[.28,.42],[1,1],[2.3,.44],[4.10,-.42]]
  function point(i,j){
    const [u,h,d]=profile[i],[depth,height]=bands[j]
    return [x+u,height<=0?height:h*height,z-depth*d]
  }
  const tri=(a,b,c,s)=>{
    for(const p of [a,b,c]){pts.push(...p);uv.push(p[0]*.28,p[1]*.31+p[2]*.13);color.push(s,s*.94,s*.87)}
  }
  for(let i=0;i+1<profile.length;i++)for(let j=0;j+1<bands.length;j++){
    const a=point(i,j),b=point(i+1,j),c=point(i,j+1),d=point(i+1,j+1)
    tri(a,b,c,.71+rnd()*.30);tri(b,d,c,.71+rnd()*.30)
  }
  const shell=new T.BufferGeometry()
  for(const [key,data,n]of [['position',pts,3],['uv',uv,2],['color',color,3]])shell.setAttribute(key,new T.Float32BufferAttribute(data,n))
  shell.computeVertexNormals();shell.translate(-x,0,-z);shell.name='Rain curb · exposed broken water-shrine wall'
  put(shell,m.fracture,x,0,z,1,1,1,0x99897a,0,0,0,145)
  const rock=(g,u,y,v,w,h,d,c,ry,rx,rz,far=110)=>put(g,m.fracture,x+u,y,z+v,w,h,d,c,ry,rx,rz,far)
  for(const [u,y,v,w,h,d,r] of [
    [-5.2,.54,-3.2,4.62,1.74,2.95,-.32],[-4.5,1.60,-3.0,3.25,1.98,2.58,.31],
    [-6.52,1.04,-4.52,2.38,3.26,1.92,-.38],[-1.68,.14,-2.73,4.16,1.66,1.97,-.46],
    [2.52,-.26,-3.67,3.73,1.80,2.98,.63],[5.13,.79,-2.91,3.61,2.58,1.98,.37],
    [6.65,2.08,-3.48,1.95,3.77,1.74,-.49],[.51,-.49,-5.36,3.32,1.49,2.83,.15]
  ])rock(course,u,y,v,w,h,d,0x928476,.25+rnd(),r*.58,r)
  beam(timber,m.fracture,V(x-7.24,2.34,z-3.14),V(x-1.48,-.58,z-5.53),.49,.64,0x513f39)
  beam(timber,m.fracture,V(x+3.75,-.41,z-4.67),V(x+6.88,2.97,z-3.30),.35,.43,0x665145)
  const tones=[0x756b67,0xa3988b,0x847972,0xb6a794,0x615c5a]
  for(let i=0;i<36;i++){
    const anchor=i%3===0?5.5:-4.5,spread=i%3===0?3.4:4.4,u=Math.max(-7.35,Math.min(7.35,anchor+(rnd()-rnd())*spread))
    const v=-.20-rnd()**1.6*5.57,s=.22+rnd()**1.46*1.03,near=Math.abs(v)<1.2
    rock(i%4?spall:bond,u,(near?.06:-.25)+s*.29,v,s*(1.13+rnd()),s*(.48+rnd()*.56),s*(.84+rnd()*.51),tones[i%5],rnd()*3.14,rnd()*.66-.33,rnd()*.88-.44,74)
  }
  put(kit.clusteredPier,m.edge,x-6.87,-.87,z-5.29,.43,3.69,.43,0x858078,.36,.55,.25,105)
}

// Coordinates follow the smiths' aisle. D increases into the hollow.
// The displaced roof bears on the wrecked floors below, with joists still
// socketed into the surviving piers. The opposite stair stays above the pile.
function wreckage({layout,m,box,put,cube,kit,lanterns},{spall,timber,scantling,bond},beam,rand){
  const o=layout.zones.get(38).cells[0]
  const at=(x,d,y)=>V(o.x+x,y,o.z-d)
  const cast=(g,mat,x,d,y,w,h,l,tint,rot=0,rx=0,rz=0,far=155)=>
    put(g,mat,o.x+x,y,o.z-d,w,h,l,tint,rot,rx,rz,far)
  const stone=(x,d,y,w,h,l,tint=iron)=>cast(cube,m.stone,x,d,y,w,h,l,tint)
  const tie=(a,b,w,d)=>beam(timber,m.fracture,at(...a),at(...b),w,d,oak)
  stone(-13,49,-15,81,2,59,0x282b38)
  // Recess the three ground-level plinths beneath the playable floor planes.
  // Split the west footing at the broken deck (z -414.2). Keep 4 cm
  // below its lowest vertex (-1.48) without lowering the intact aisle.
  const plinthTop=-.04,bottom=-14
  const plinth=(x,d,w,l,top)=>stone(x,d,(bottom+top)/2,w,top-bottom,l,0x474458)
  for(const [x,d,w,l,top] of [[-12,18,88,19,plinthTop],[-49,43,14,47,plinthTop],[19,33.4,12,16.8,plinthTop],[19,53.4,12,23.2,-1.52],[-12,79,60,13,17]]){
    const pit=layout.curtain.storyRescue
    if(x!==-12||d!==18||!pit){plinth(x,d,w,l,top);continue}
    // The broad foundation used to cover the rescue actor like a solid lid.
    // Recess only the affected tile and leave the old foundation outside it.
    const a=pit.tile.x-o.x-3.8,b=a+7.6,c=o.z-pit.tile.z-3.8,e=c+7.6
    const L=x-w/2,R=x+w/2,F=d-l/2,B=d+l/2
    for(const [x0,x1,z0,z1]of [[L,a,F,B],[b,R,F,B],[a,b,F,c],[a,b,e,B]])plinth((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,top)
    plinth((a+b)/2,(c+e)/2,b-a,e-c,-pit.depth-.31)
  }
  for(const [x,d,y,r,h,n] of [[-10,50,-13,21,16,95],[-20,38,-10,12,17,63],[3,56,-11,9,18,38],[-29,56,-12,9,14,42]]){
    for(let i=0;i<n;i++){
      const a=i*2.4,u=Math.sqrt(rand()),k=1+rand()*2.4
      cast(spall,m.fracture,x+Math.cos(a)*u*r,d+Math.sin(a)*u*r,y+(1-u*u)*h,k*1.87,k*1.59,k*1.81,
        i%3?0x918e8c:0x686976,rand()*PI,rand(),rand()-.45,124)
    }
  }
  const shape=new T.Shape([[-.53,-.26],[-.38,-.52],[-.2,-.44],[-.09,-.56],[.2,-.49],[.4,-.55],
    [.51,-.32],[.46,-.01],[.51,.44],[.23,.54],[-.04,.45],[-.38,.49],[-.49,.2]].map(([x,y])=>new T.Vector2(x,y)))
  const slab=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).rotateX(-PI/2).translate(0,-.5,0)
  slab.name='Royal fallen vault'
  for(const [x,d,y,w,l,drop,twist,yaw,roof] of [
    [-16,44,-3.1,24,13,9,-1,.14],[-8,56,-.12,22,13,5,4,-.23],[-14,43,2.27,20,11,-7,2,-.21],
    [-21,37,5.26,17,11,-7.17,1.4,-.16],[-18,34,10.4,15,17,-12.58,-2.03,-.16,true],
    [3,58,3.42,15,14,7.12,3.12,.14],[3.1,61.92,9.55,16,17,13.41,1,.18,true],
    [7.1,66,16.74,12.8,15,15.93,3,.07,true],[-29,65,6.19,12,12,10.38,-1.64,-.31]
  ]){
    const a=Math.atan2(drop,l),b=Math.atan2(twist,w),rot=new T.Euler(a,yaw,b,'YXZ')
    const point=(i,j,h)=>V(w*i,h,l*j).applyEuler(rot).add(at(x,d,y))
    cast(slab,m.stone,x,d,y,w,1.09,l,roof?0x48536b:0x9d9ca4,yaw,a,b)
    for(let i=-2;i<=2;i++){
      const u=i*.18
      beam(timber,m.fracture,point(u,-.56,-.77),point(u,.55,-.77),.52,.46,oak)
      if(roof)beam(cube,m.edge,point(u,-.43,.57),point(u,.44,.57),.14,.19,iron)
    }
    for(const j of [-.38,.41])beam(timber,m.fracture,point(-.57,j,-.95),point(.54,j,-.95),.62,.83,oak)
  }
  for(const s of sides){
    tie([-25,29,13+s*2],[-9,48,1.7+s],.89,.71)
    tie([11,67,20+s*2.13],[-3,55+s*2,3.65],.74,.68)
    tie([-31+s,54,-5],[-28+s*2,66,11.24],.96,1.41)
  }
  // Rear foundry and its travelling crane. Leave the upper archive intact.
  for(const x of [-35,-28,-20,-13,-5,2,9]){
    stone(x,72,-2,1.38,40,1.4)
    tie([x,72,17.71],[x,67,13.66],.82,1.06)
    cast(kit.clusteredPier,m.edge,x,71.6,16.7,.76,10.22,.76,ash)
  }
  stone(-8,74,1.63,12.5,29.1,6.32)
  stone(-8,70.54,12.37,8.28,8.93,2.75)
  cast(kit.ogive,m.glow,-8,69.1,8.36,3.27,7.07,.15,new T.Color(5.2,1.04,.14))
  cast(kit.archivolt,m.bronze,-8,68.94,8.28,3.48,7.33,.43,0xb98756)
  for(let i=-3;i<=3;i++)cast(cube,m.bronze,-8+i*.83,68.84,11.49,.16,6.74,.29,iron)
  for(const a of sides){
    lanterns.push(at(-8+a*2,68.3,11.43))
    stone(-8+a*4.5,69,7.86,1.53,20,2.18,0x666477)
    cast(bond,m.fracture,-8+a*4.5,69,17.82,2.34,1.02,2.77,ash)
    tie([7+a*.44,69.9,20],[7+a*.44,69.9,34],.67,.68)
    tie([7+a*.44,69.9,25],[-3+a*.44,58.6,33],.52,.59)
    tie([7+a*.44,69.9,32.9],[-6+a*.44,54.7,32.9],.66,.58)
    cast(scantling,m.bronze,-5.53+a*.99,55.2,29.76,.07,6.07,.07,iron)
  }
  tie([-7.1,55,26.94],[-3.96,55,26.53],.66,.71)
}
