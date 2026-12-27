import * as T from './vendor/three.js'
import {PI,cos,sin,random,solidKit,V} from './geometry.js'
import {front} from './outer-gate.js'
import {fragments} from './workshop-fragments.js'

// The launch gallery lost its south-east corner directly over the blocked hearth arch.
// Anchor both halves to the existing cuts and collision, never add a walk blocker here.
export function headwindBreak({layout,put,kit,m,drum,proxies,lanterns}){
  const {fractures,exterior,broken}=layout.curtain.ruins
  const cut=fractures.find(f=>f.t.id===987)
  if(!cut)return
  const {t,rect:[x,z,right,end]}=cut,wall=exterior.find(e=>e.cell===t)
  const fall=broken.find(q=>q.edge.other.above===t)
  if(!wall||!fall)return
  const top=front(put,wall.x,t.h,wall.z),base=front(put,fall.x,fall.h,fall.z)
  const pieces=solidKit(fragments),rand=random(987),weather=random(955)
  for(const [name,g] of Object.entries(pieces))g.name='Fracture · '+name
  const {course,spall,scree,timber,splint,rib,bead,sleeve,stud}=pieces
  spall.userData.detailRange=19
  proxies.set(spall,scree)
  const brass=0xca9054,slate=0xadaaaa,ash=0xe5dfd4,blue=0x898c96
  const stone=[0xc7beb5,0xddd5c9,0xb5b3b8,0x98949d,0xd1c9c2]
  const tone=()=>stone[Math.floor(rand()*stone.length)]
  // In the joinery shader negative U selects wood grain. Lighten cleavage
  // planes and darken bed joints in the same slate texture as the rest of the bay.
  for(const g of [course,spall,scree,timber,splint,rib,sleeve]){
    const {position:p,normal:n,uv}=g.attributes,colors=[],wood=g===timber||g===splint
    for(let i=0;i<p.count;i++){
      const dry=wood&&(g===splint||p.getX(i)<-.33)
      const edge=Math.abs(n.getY(i)),bed=Math.min(1,.68+p.getY(i))
      const c=wood?(dry?4.9:1.55)*(.64+.68*weather()):
        (.28+bed*1.74+1.86*edge)*(.68+.62*weather())
      colors.push(c,c*(dry?.77:1),c*(dry?.56:1))
      // Stay inside one tile, so the floor's grout never runs across rubble.
      const size=g===rib?.117:.215
      uv.setXY(i,(wood?-.875:g===spall?.625:.375)+uv.getX(i)*size,
        (g===rib?.51:g===spall?.625:.125)+uv.getY(i)*size)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  }
  function rafter(place,u,y,d,len,tilt,binding){
    const part=(g,mat,a,b,k,w,h,s,color,roll=0,range=95)=>place(g,mat,
      u+cos(tilt)*a-sin(tilt)*b,y+sin(tilt)*a+cos(tilt)*b,d+k,w,h,s,color,0,0,roll+tilt,range)
    part(timber,m.fracture,0,0,0,len,.46,.39,0xb69479)
    for(let i=0;i<6;i++){
      part(splint,m.fracture,-len*.46,(i%3-1)*.15,i<3?-.114:.111,.40+rand()*.61,.045+rand()*.104,.142,0x9e7653,(rand()-.5)*.21,46)
    }
    part(sleeve,m.fracture,binding,0,0,.519,.63,.478,0x4fc9c2,-PI/2)
    for(const sign of [-1,1]){
      for(const gap of [.259,.335])part(sleeve,m.bronze,binding+sign*gap,0,0,.532,.042,.50,brass,-PI/2,54)
      part(kit.star,m.bronze,binding,0,sign*.242,.16,.18,.19,0xffcc80,0,28)
    }
    const face=place===top?-1:1
    place(kit.star,m.bronze,u+cos(tilt)*binding-sin(tilt)*.262*face,y+sin(tilt)*binding+cos(tilt)*.262*face,
      d,.156,.16,.18,0xffcf76,-PI/2,tilt-PI/2,PI/2,28)
    for(let j=0;j<7;j++){
      const h=(j-3)*.054
      part(splint,m.fracture,rand()*.41-.195,h,-.188+.017*Math.abs(h*5),len*(.41+.34*rand()),.009+.025*rand(),.028,j%2?0x564345:0xa28066,(rand()-.5)*.03,28)
    }
    part(sleeve,m.bronze,len*.39,0,0,.483,.085,.452,0x875834,-PI/2)
  }
  function arc(p,u,y,d,k,r){
    p(rib,m.fracture,u,y,d,k,k,k,ash,0,0,r)
    p(bead,m.bronze,u,y,d,k,k,k,brass,0,0,r,58)
  }
  // All sizeable debris bears on the old stonework. Only low chips spread onto the path.
  function chips(p,u,d,width,depth,count){
    for(let i=0;i<count;i++){
      const s=.038+.31*rand()**2,h=s*(.11+.22*rand())
      p(scree,m.fracture,u+width*(rand()-.5),h*.36,d-depth*rand()**1.8,s,h,s*(.39+rand()*.51),tone(),rand()*PI,0,0,s>.17?25:13)
    }
  }
  // Paired masonry jambs support the remaining wall feet. The bell roundels
  // still hang from the old lintel, clear of the sightline through the floor.
  const height=t.h-fall.h
  for(const sign of [-1,1]){
    const u=3.17*sign
    base(kit.clusteredPier,m.stone,u,0,0,.61,height-.24,.50,blue)
    for(const y of [.29,5.75,height-.25]){
      base(kit.slab,m.stone,u,y,0,1.26,.62,1.03,slate)
      base(sleeve,m.bronze,u,y+.03,0,1.27,.048,1.04,0x734d3e)
    }
  }
  base(kit.slab,m.edge,0,6.57,0,6.62,.39,.80,0x706975)
  base(drum,m.edge,0,6.56,0,.682,1.02,.682,0x8c8082,0,PI/2)
  lanterns.push(V(fall.x,fall.h+6.56,fall.z-.78))
  // A tilted floor plate, the missing window moulding and its rafter have
  // settled against the old 4.72 m obstruction, readable from both approaches.
  for(const [u,y,w,h,r] of [
    [-2.38,.37,1.19,.80,-.04],[-1.44,.36,1.08,.84,.21],[-.51,.48,1.34,1.04,-.31],
    [.48,.42,1.09,.94,.07],[1.59,.48,1.48,1.09,.32],[2.49,.43,1.12,.98,-.22],
    [-2.15,1.09,1.10,1.12,.28],[-1.23,.95,1.33,.80,-.25],[-.22,1.09,1.23,.97,.19],
    [.78,1.13,1.13,.85,-.38],[1.62,1.24,1.10,1.19,.46],[2.29,1.18,.91,.92,-.09]
  ])base(spall,m.fracture,u,y,0,w,h,.82,tone(),0,.02,r)
  for(const sign of [-1,1]){
    base(course,m.fracture,1.41,.66,.32*sign,1.86,1.18,.47,ash,.05*sign,.20*sign,.47)
    base(spall,m.fracture,-2.05,1.52,.11*sign,1.04,1.26,.51,slate,0,0,-.46)
    arc(base,-1.87,.035,.433*sign,.85,-.13)
    base(spall,m.fracture,1.87,1.52,.13*sign,.72,.83,.54,blue,0,0,-.37)
    base(spall,m.fracture,.12,.36,.38*sign,1.0,.88,.47,slate,0,0,-.46)
    base(spall,m.fracture,2.36,.26,.38*sign,.79,.75,.47,ash,0,0,.51)
    base(spall,m.fracture,-.83,.26,.28*sign,.86,.66,.49,tone(),0,0,-.13)
    for(let i=0;i<13;i++){
      const w=.18+rand()**2*.54
      base(scree,m.fracture,rand()*5.4-2.7,w*.33,sign*(.45+rand()*.074),w,w*.68,.32,tone(),0,0,rand()-.5,28)
    }
  }
  rafter(base,.37,1.66,-.065,4.26,.224,.26)
  // Low flakes spread along the impact line and taper to the walking surface.
  for(const sign of [-1,1])for(const u of [-1.93,-.26,1.18,2.21]){
    base(scree,m.fracture,u,.02,.61*sign,.87,.128,.59,slate,.11*u,0,0,37)
    base(spall,m.fracture,u,.095,.54*sign,.56,.27,.36,tone(),0,0,.19*u,35)
  }
  chips(base,0,-.55,5.85,1.04,46)
  chips(front(put,fall.x,fall.h,fall.z,PI),0,-.55,5.85,.98,28)
  // Damaged sill and stepped remains of the observatory's window.
  top(kit.slab,m.stone,-1.21,-.35,0,5.17,.66,.76,blue)
  for(const [u,y,w,h,r] of [
    [-3.1,.26,1.53,.54,-.05],[-3.28,.75,1.1,.50,.04],[-2.63,.65,.65,.40,-.11],
    [-3.23,1.24,1.12,.54,-.04],[-3.32,1.72,.96,.45,.026],[-3.45,2.06,.65,.33,-.13],
    [3.34,.36,.98,.8,-.01],[3.42,.95,.92,.52,.04],[3.31,1.43,1.0,.53,-.18],[3.51,1.83,.64,.42,-.13]
  ])top(course,m.fracture,u,y,0,w,h,.79,tone(),.1*rand()-.05,0,r)
  for(const [u,y,w,h,r] of [[-3.54,2.41,.55,.47,.15],[-3.17,2.21,.66,.52,-.32],
    [-2.36,.37,.84,.82,.41],[-2,.24,.63,.53,.23],[2.95,.68,.57,1.28,.23],[3.3,1.97,.78,.41,.12]])
    top(spall,m.fracture,u,y,0,w,h,.77,tone(),0,0,r)
  arc(top,-3.02,1.63,-.24,1.11,-.18)
  top(spall,m.fracture,-2.66,2.49,-.11,.52,.61,.49,ash,.19,0,-.39)
  top(course,m.fracture,-2.44,2.81,-.09,.56,.40,.59,slate,.11,0,-.61)
  rafter(top,2.37,1.37,-.19,2.11,.167,-.14)
  const edge=z-end
  // A jagged soffit and a chipped wearing course share each surviving guard.
  function parapet(p,length,count,outer=false,sharedEnds=false){
    const n=Math.ceil(length/.62),w=length/n
    for(let i=0;i<n;i++){
      const u=w*(i+.5),h=.14+.15*rand()
      if(!outer)p(spall,m.fracture,u,-.30,.019,w*1.32,.53+rand()*.18,.31+rand()*.34,tone(),rand()*.21,0,rand()*.34-.17)
      p(course,m.fracture,u,h*.37,0,w*1.055,h,outer?.72:.24+rand()*.15,tone(),.06-rand()*.12,0,.2*rand()-.10)
    }
    let last=0
    for(let i=0;i<=count;i++){
      const u=i*length/count,y=i&&i<count?.88+rand()*.14:1.05
      if(!sharedEnds||i>0&&i<count){
        p(sleeve,m.fracture,u,y*.5,0,.074,y,.079,0x625653,.25)
        p(stud,m.bronze,u,y+.021,0,.123,.142,.125,0xbe8f5c,.4,0,0,39)
        p(stud,m.bronze,u,.218,0,.156,.116,.156,0x976f44,.4,0,0,28)
      }
      if(i){
        const dx=length/count,dy=y-last
        p(sleeve,m.fracture,u-dx/2,(y+last)/2,0,.069,Math.hypot(dx,dy),.068,0x6e655e,0,0,Math.atan2(dy,dx)-PI/2)
      }
      last=y
    }
    chips(p,length*.5,outer?-.36:-.18,length,.59,n*4)
  }
  parapet(front(put,wall.x-2.74,t.h,wall.z),2.74+x,4,true)
  parapet(front(put,wall.x+x,t.h,wall.z+edge),right-x,2)
  parapet(front(put,wall.x+x,t.h,wall.z,PI/2),-edge,2,false,true)
  // The neighbouring bay has a short exposed cross-section on the third side.
  for(let i=0;i<5;i++){
    const u=right-.056,d=edge+(i+.5)*-edge/5
    top(i%2?course:spall,m.fracture,u,-.28,d,.19+rand()*.32,.51+.14*rand(),.39+rand()*.14,tone(),i*.71,0,.22*rand())
    top(scree,m.fracture,u+.047,-.020,d,.14+rand()*.27,.095,.44,tone(),rand()*PI)
  }
  return {t,wall,fall,depth:-edge}
}
