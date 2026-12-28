import * as T from './vendor/three.js'
import {PI,cos,sin,random,solidKit,V} from './geometry.js'
import {front} from './outer-gate.js'
import {worldPoint,unsupported} from './workshop-ruins-paths.js'
import {fragments} from './workshop-fragments.js'

// Dress the V2 openings at their measured edges. These meshes never create map blocks.
export function workshopFractures({layout,put,kit,m,cube,drum,proxies,lanterns}){
  const {fractures,exterior,broken,drops}=layout.curtain.ruins
  const pieces=solidKit(fragments,true),rand=random(987),weather=random(955)
  for(const [name,g] of Object.entries(pieces))g.name='Fracture · '+name
  const {course,spall,scree,timber,splint,rib,bead,sleeve,stud,bond,scantling}=pieces
  spall.userData.detailRange=19
  course.userData.detailRange=22
  timber.userData.detailRange=24
  proxies.set(spall,bond)
  proxies.set(course,bond)
  proxies.set(timber,scantling)
  proxies.set(sleeve,scantling)
  const brass=0xca9054,slate=0xadaaaa,ash=0xe5dfd4,blue=0x898c96
  const stone=[0xc7beb5,0xddd5c9,0xb5b3b8,0x98949d,0xd1c9c2]
  const tone=()=>stone[Math.floor(rand()*stone.length)]
  // In the joinery shader negative U selects wood grain. Lighten cleavage
  // planes and darken bed joints in the same slate texture as the rest of the bay.
  for(const g of [course,spall,scree,timber,splint,rib,sleeve,bond,scantling]){
    const {position:p,normal:n,uv}=g.attributes,colors=[],wood=g===timber||g===splint||g===scantling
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
  function rafter(place,u,y,d,len,tilt,binding,forge=false){
    const part=(g,mat,a,b,k,w,h,s,color,roll=0,range=95)=>place(g,mat,
      u+cos(tilt)*a-sin(tilt)*b,y+sin(tilt)*a+cos(tilt)*b,d+k,w,h,s,color,0,0,roll+tilt,range)
    part(timber,m.fracture,0,0,0,len,.46,.39,forge?0xb57953:0xb69479)
    for(let i=0;i<6;i++){
      part(splint,m.fracture,-len*.46,(i%3-1)*.15,i<3?-.114:.111,.40+rand()*.61,.045+rand()*.104,.142,0x9e7653,(rand()-.5)*.21,46)
    }
    part(sleeve,m.fracture,binding,0,0,.519,.63,.478,forge?0xcc5736:0x4fc9c2,-PI/2)
    for(const sign of [-1,1]){
      for(const gap of [.259,.335])part(sleeve,m.bronze,binding+sign*gap,0,0,.532,.042,.50,brass,-PI/2,54)
      if(forge)part(kit.crownMark,m.bronze,binding,-.127,sign*.24+.022,.173,.268,.045,0xffc273,0,28)
      else part(kit.star,m.bronze,binding,0,sign*.242,.16,.18,.19,0xffcc80,0,28)
      const offset=(forge?.283:.262)*sign
      place(forge?kit.crownMark:kit.star,m.bronze,u+cos(tilt)*binding-sin(tilt)*offset,y+sin(tilt)*binding+cos(tilt)*offset,
        d+(forge?.13:0),.156,forge?.26:.16,forge?.045:.18,0xffcf76,-PI/2,tilt-(forge?sign:1)*PI/2,PI/2,28)
    }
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
  // The launch gallery lost its south-east corner directly over the blocked hearth arch.
  // Anchor both halves to the existing cuts and collision, never add a walk blocker here.
  function headwindBreak(){
    const cut=fractures.find(f=>f.t.id===987)
    const {t,rect:[x,z,right,end]}=cut,wall=exterior.find(e=>e.cell===t)
    const fall=broken.find(q=>q.edge.other.above===t)
    const top=front(put,wall.x,t.h,wall.z),base=front(put,fall.x,fall.h,fall.z)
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
    return {wall,fall}
  }
  const sample=headwindBreak()
  const iron=0x644b46,verdigris=0x58b4b5
  const firebrick=[0xb88971,0xd3a77e,0xb1917c,0x8c7674,0xe1c6a3,0xbcb4a9]
  const rubble=forge=>forge?firebrick[Math.floor(rand()*firebrick.length)]:tone()
  const sides=[-1,1]
  // The bar still spans the full blocked edge. Vary its sag, and key its
  // uprights into the coping, including both returns of an L-shaped break.
  function guard(p,a,b,forge,posts,detail){
    const w=(b-a)/posts,metal=forge?0x855545:0x657782
    let y=1.06
    for(let i=0;i<=posts;i++){
      const x=a+w*i,h=i&&i<posts?.84+.2*rand():1.06
      if(detail||i&&i<posts){
        p(scantling,m.fracture,x,h*.5,0,.079,h+.04,.079,metal,.11,0,0,detail?92:50)
        p(stud,m.bronze,x,h+.035,0,.146,.156,.146,forge?0xdc9459:0xc8ad81,.5,0,0,20)
      }
      if(i)p(scantling,m.fracture,x-w*.5,(y+h)*.5,0,Math.hypot(w,h-y)+.055,.071,.08,metal,0,0,Math.atan2(h-y,w),detail?89:47)
      y=h
    }
  }
  // Stagger joints along the slab face. Keep only shallow flakes above the tread.
  function lip(p,a,b,d,forge,guarded){
    const n=Math.ceil((b-a)/.69),step=(b-a)/n
    let start=a
    for(let i=0;i<n;i++){
      const end=i===n-1?b:a+(i+.76+.48*weather())*step,u=(start+end)/2,w=end-start
      p(spall,m.fracture,u,-.35,d,w*1.36,.46+.24*rand(),.19+rand()*.34,rubble(forge),.48*rand()-.24,0,.44*rand()-.22,43)
      const h=guarded?.10+.18*rand():.03+.068*rand()
      const cap=guarded?course:weather()<.32?scree:bond
      p(cap,m.fracture,u,h*.21,d,w*1.08,h,.17+.23*rand(),rubble(forge),.39*rand()-.19,0,.14*rand()-.07,29)
      start=end
    }
  }
  const cuts=new Map(fractures.map(f=>[f.t,f]))
  const below=new Map()
  for(const t of layout.tiles.values())if(t.above?.ruinBrokenDeck)below.set(t.above,t)
  // When the corners on both sides are lost, carry the post on a short tie
  // spanning the opening. Test just inside each bay, off the shared boundary.
  function bearing(p,e,u){
    if(cuts.has(e.cell)&&cuts.has(e.other)&&[e.cell,e.other].every(t=>
      unsupported(t,e.x+u*e.nz+.02*(t.x-e.x),e.z-u*e.nx+.02*(t.z-e.z),t.h)))
      p(scantling,m.fracture,u,-.19,0,.42,.43,5.51,0x90664d,0,0,0,103)
  }
  for(const e of layout.walls){
    if(!e.ruinWindow||e.forgeEdge||e===sample.wall)continue
    const {x,z,base:h,cell:t,nx,nz}=e,yaw=Math.atan2(nx,nz),forge=x<0
    const p=front(put,x,h,z,yaw),outside=!e.other,cut=outside&&cuts.get(t)
    const gallery=t.id===855&&outside,window=t.id===828&&e.other?.id===825
    const view=gallery||window||t.ruinExteriorLook&&outside
    let a=-3.8,b=3.8
    if(cut){
      const [x0,z0,x1,z1]=cut.rect
      const side=Math.sign((x0+x1)*nz-(z0+z1)*nx)
      // At a projecting corner, two exterior sills can share one missing slab.
      if((x0+x1)*nx+(z0+z1)*nz>0){
        if(side<0)a+=nx?z1-z0:x1-x0
        else b-=nx?z1-z0:x1-x0
      }
    }
    if(cut&&exterior.find(f=>f.cell===t)===e){
      for(const {x,z,rx,rz} of cut.rails){
        const r=front(put,x,h,z,rx>rz?0:PI/2),len=Math.max(rx,rz)
        lip(r,-len,len,0,forge,true)
        guard(r,-len,len,forge,1,true)
      }
      const low=below.get(t)
      if(low&&!low.cut&&!low.ruinCuts){
        const side=a>-3.8?-1:1,foot=front(put,x,low.h,z,yaw),u=side*2.43
        foot(spall,m.fracture,u,.031,-.91,1.21,.16,.68,rubble(forge),side*.37,0,-.04,36)
        foot(timber,m.fracture,u-.23*side,.022,-1.24,1.46,.102,.25,forge?0xa56648:0x896a52,-side*.52,0,0,32)
        foot(scree,m.fracture,u+.47*side,.036,-.73,.79,.15,.64,tone(),side*.26,0,0,33)
        // Stacked losses shed an extra broken end onto the first intact floor.
        if(t.above?.ruinBrokenDeck){
          foot(course,m.fracture,u-.91*side,.018,-1.03,1.09,.147,.58,ash,-side*.61,0,.08,34)
          foot(timber,m.fracture,u+.17*side,.041,-1.78,1.96,.134,.21,forge?0x8a573d:0x7f6960,side*.35,0,0,32)
        }
        chips(foot,u,-.57,2.14,1.43,13)
      }
    }
    if(outside){
      // Stop the skirt at the actual corner cut, letting the storey below see sky.
      const drop=t.overpass?.50:2.85
      p(bond,m.stone,(a+b)/2,-drop*.5-.13,0,b-a,drop,.79,blue,0,0,0,144)
    }
    const n=view?11:outside?7:3,w=(b-a)/n
    for(let i=0;i<n;i++){
      const dy=.095+rand()*(outside?.26:.12)
      p(view?course:bond,m.fracture,a+(i+.5)*w,dy*.34,0,w*1.10,dy,outside?.67:.46,rubble(forge),rand()*.09-.045,0,.08*rand()-.04,outside?68:32)
    }
    guard(p,a+(a===-3.8?.55:0),b-(b===3.8?.55:0),forge,outside||view?3:2,outside||view)
    for(const s of sides){
      if(s<0?a>-3.8:b<3.8)continue
      const u=s*3.28
      bearing(p,e,u)
      if(!outside&&!window){
        const dy=.98+.33*rand()
        p(bond,m.fracture,u,dy*.5,0,.44,dy+.12,.46,rubble(forge),0,0,0,55)
        p(spall,m.fracture,u,dy+.018,0,.48,.26+.18*rand(),.51,tone(),s*.16,0,s*.32,30)
        continue
      }
      const blocks=gallery&&t.ruinBalcony&&s<0?2:3+Math.floor(rand()*(h>24?2:4))
      let y=0
      for(let j=0;j<blocks;j++){
        const ht=blocks===1?1.21+rand()*.38:.39+.23*rand()
        p(course,m.fracture,u+.08*rand(),y+ht*.42,0,.97-j*.047,ht*1.08,.74,rubble(forge),rand()*.24-.12,0,rand()*.12-.06,108)
        y+=ht*.88
      }
      p(spall,m.fracture,u,y+.055,0,.63+rand()*.28,.32+.37*rand(),.67,rubble(forge),s*.38,0,s*(rand()-.5),68)
      p(spall,m.fracture,u-.54*s,.27,-.09,.82,.75,.72,tone(),s*.18,0,s*.48,67)
      if(!t.ruinCuts&&!t.ruinHole&&!t.cut)chips(p,u-.65*s,-.31,1.88,.95,view?17:4)
      if(view&&s===-1&&!t.ruinBalcony)arc(p,u,y-.26,-.2,gallery?.81:1.03,-.14)
      if(view&&s===1&&!t.ruinBalcony)rafter(p,2.52,Math.min(y-.12,1.57),-.16,1.92,.22,-.11,forge)
    }
  }
  // The original heraldry hangs on the jambs in the Forge and above the
  // lintel in the Observatory. Retain these bearings inside the old jamb blocks.
  for(const e of layout.arches){
    if(!e.ruinLintel||e===sample.fall.edge)continue
    const p=front(put,e.x,e.base,e.z,Math.atan2(e.nx,e.nz)),forge=e.x<0
    for(const s of sides){
      const u=2.985*s,h=forge?1.92+rand()*.21:6.66
      bearing(p,e,u)
      p(scantling,m.edge,u,h/2,0,forge?.31:.21,h,forge?.37:.25,forge?0x927569:blue,0,0,0,forge?50:62)
      p(bond,m.fracture,u,.14,0,.93,.37,.79,rubble(forge),0,0,0,34)
      if(forge){
        p(scantling,m.fracture,u,1.81,0,.167,.168,1.265,iron,0,0,0,38)
        p(spall,m.fracture,u,h-.09,0,.44,.36,.48,rubble(true),s*.39,0,s*.17,42)
      }
    }
    if(!forge){
      p(scantling,m.edge,0,6.56,0,6.46,.32,.53,blue,0,0,0,56)
      p(drum,m.edge,0,6.56,0,.678,1.01,.678,slate,0,PI/2,0,30)
    }
  }
  for(const q of broken){
    if(q===sample.fall)continue
    const e=q.edge,s=e.stair,forge=q.x<0,royal=e.other.id===823&&e.cell.id===820
    const yaw=s?Math.atan2(-s.dx,-s.dz):Math.atan2(e.nx,e.nz)
    const p=front(put,q.x,q.h,q.z,yaw),detail=royal||s||e.other.id===751||e.other.id===881||e.cell.id===855
    // A tilted floor plate rests across interlocked pieces. The tread-side
    // stones reach down to the slope. Never put a pile on the landing above.
    const pitch=royal?.18:(rand()-.5)*.55,span=s?3.78:4.88
    const slots=s?5:6,w=span/slots
    for(let i=0;i<slots;i++){
      const u=(i+.5-slots/2)*w,h=.74+.39*rand()
      p(spall,m.fracture,u,h*.37-(s?.18:0),0,w*1.58,h+(s?.51:0),.91,rubble(forge),.23*rand(),0,rand()*.47-.24,116)
      p(i%2?course:spall,m.fracture,u+.23*rand()-.13,.954+u*pitch*.8,0,w*1.38,.99,.91,rubble(forge),.2-rand()*.4,0,.72*rand()-.36,114)
    }
    for(const side of sides){
      const u=side*(s?1.15:1.68)
      p(course,m.fracture,u,.55+pitch*u*.62,side*.31,1.52,1.05,.58,rubble(forge),.09*side,0,side*(.38+.26*rand()),82)
      p(spall,m.fracture,-u,1.26-pitch*u,-.08,.93,1.18,.79,tone(),.19,0,-side*.44,83)
      if(s){
        const tread=s.length/s.count,at=(s.h-q.h)*s.length/(s.h-s.base)
        for(let j=0;j<15;j++){
          const k=Math.round(at/tread)+side*(2+j%4)
          const a=rand()*3.16-1.58,y=s.h-k*.16-q.h
          p(j<4?spall:scree,m.fracture,a,y+.008,(k+.423)*tread-at,.13+rand()*.25,.076,.14,tone(),rand()*.22,0,0,26)
        }
      }else{
        const floor=front(put,q.x,q.h,q.z,side>0?yaw:yaw+PI)
        for(let i=0;i<(detail?11:4);i++){
          const a=rand()*4.7-2.35,sz=.25+rand()*.46
          floor(spall,m.fracture,a,sz*.195,-.433,sz,sz*.67,.34,rubble(forge),0,0,rand()-.5,31)
          floor(scree,m.fracture,a,.027,-.66,sz*1.28,.13,.66,tone(),rand()*PI,0,0,26)
        }
        chips(floor,0,-.52,5.15,detail?1.37:.64,detail?27:6)
      }
    }
    if(detail){
      rafter(p,royal?.39:0,1.62,-.03,s?3.73:4.29,pitch,royal?.74:.15,forge)
      if(!forge)arc(p,-1.61,.07,-.411,.74,-.21)
    }else{
      p(timber,m.fracture,0,1.51,0,4.62,.51,.55,forge?0xbb794f:0x95857b,0,0,pitch,112)
      for(const u of [-1.44,1.5])p(sleeve,m.bronze,u*cos(pitch),1.51+u*sin(pitch),0,.596,.12,.60,forge?brass:verdigris,0,0,pitch-PI/2,45)
    }
  }
  // The canopy still meets both authored fall poses. Sling its outside edge
  // from the unbroken strip and keep the two openings and the middle aisle clear.
  for(const drop of drops){
    const {high,low,rot,delta,w}=drop
    const forge=w==='w',metal=forge?brass:verdigris
    const deck=front(put,high.x,high.h,high.z,-rot*PI/2)
    const shelf=front(put,low.x,low.h+delta/2,low.z,-rot*PI/2)
    const floor=front(put,low.x,low.h,low.z,-rot*PI/2)
    for(const d of [-2.55,-.65,.65,2.87])lip(deck,.65,3.2,d,forge,false)
    for(const x of [.65,3.2]){
      const edge=front(deck,x,0,0,-PI/2)
      // Leave the launch point clear of overhanging stones.
      if(x===.65){
        lip(edge,-2.55,-2,0,forge,false)
        lip(edge,-1.04,-.65,0,forge,false)
      }else lip(edge,-2.55,-.65,0,forge,false)
      lip(edge,.65,2.87,0,forge,false)
    }
    if(high.id===859||high.id===987)rafter(deck,1.98,-.49,-2.28,2.81,.092,.20,forge)
    else deck(timber,m.fracture,1.97,-.54,-2.46,2.95,.32,.31,0xab7955,0,0,.06,69)
    if(high.id===859){
      deck(sleeve,m.bronze,3.29,-.72,-2.64,.081,.58,.081,brass)
      deck(kit.lampBell,m.bronze,3.29,-1.14,-2.64,.40,.69,.40,brass)
      deck(kit.garnet,m.glow,3.29,-1.46,-2.64,.092,.44,.092,new T.Color(2.7,1.13,.26))
      const light=worldPoint(drop,3.29,-2.64,high.h-1.36)
      lanterns.push(V(light.x,light.y,light.z))
    }
    shelf(cube,m.trim,1.79,-.12,-.61,1.84,.24,1.73,0xc59b6e,0,0,0,132)
    const [takeoff,at]=drop.path[0]
    deck(scantling,m.bronze,takeoff,.022,at,.17,.062,1.35,metal,0,0,0,83)
    for(const s of sides)deck(stud,m.bronze,takeoff,.063,at+s*.60,.103,.083,.103,brass,0,0,0,22)
    for(const z of [-1.44,.16]){
      shelf(timber,m.fracture,1.88,-.28,z,2.17,.23,.22,forge?0xc08657:0x977865,0,0,0,135)
      const dx=.66,dy=delta/2+.13
      shelf(scantling,m.fracture,3.04,dy/2-.24,z,.122,Math.hypot(dx,dy),.15,iron,0,0,-Math.atan2(dx,dy),138)
      for(const y of [-.25,.66])shelf(sleeve,m.bronze,2.71+(y+.24)*dx/dy,y,z,.21,.081,.212,metal,0,0,0,47)
    }
    shelf(scantling,m.bronze,2.84,.66,-.65,.083,.09,1.82,metal,0,0,0,83)
    for(const side of [-1,1]){
      const end=front(shelf,1.79,0,-.61+side*.86)
      for(let j=0;j<4;j++)end(spall,m.fracture,(j-1.5)*.46,-.143,0,.58,.278,.21,rubble(forge),.21*j,0,.13*rand(),41)
    }
    floor(scantling,m.bronze,2.04,.021,1.92,1.72,.065,.24,metal,0,0,0,83)
    chips(floor,1.92,2.88,2.51,.69,14)
    floor(spall,m.fracture,2.84,.018,2.71,.74,.128,.46,tone(),.6,0,0,30)
    chips(deck,1.87,-2.77,2.31,.63,11)
    chips(deck,2.36,3.58,1.87,.48,7)
  }
  return {...pieces,lip,chips}
}
