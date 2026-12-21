import {Color,OctahedronGeometry} from './vendor/three.js'
import {PI,tau,sin,cos,random,grid,join,tube} from './geometry.js'
import {front} from './outer-gate.js'

const gold=0xe4b86a,stone=0xc4d1d6,pine=0x196d5d,jade=0x5ccea1,cream=new Color(1.91,1.64,1.34),plum=0xcf8cde
const mint=new Color(.21,2.6,1.42)

export function gardenShapes(){
  const leaf=grid(2,3,(u,v)=>[(u-.5)*(.02+sin(v*PI)**.74),.7*v-.28*v*v+.16*Math.abs(2*u-1),v])
  const flower=join(Array.from({length:6},(_,i)=>
    leaf.clone().scale(.91,1,i%2?.88:1).rotateX(i%2?-.49:-.09).rotateY(i*PI/3)))
  // Alternating bracts spiral down the stem. The same cluster also hangs
  // beneath the trellis in the winter gardens.
  const raceme=join(Array.from({length:10},(_,i)=>{
    const r=1-i*.07
    return leaf.clone().scale(.36*r,.52*r,.55*r).rotateX(1.49).rotateY(i*2.4).translate(0,-.213*i,0)
  }))
  const rosette=join(Array.from({length:5},(_,i)=>
    leaf.clone().scale(1.16,1.25,1).rotateY(i*tau/5)))
  return {leaf,flower,raceme,rosette,needles:pineNeedles()}
}

export function pineNeedles(){
  return grid(16,2,(u,v)=>{
    const tip=cos(u*tau*8),a=tau*(u+.15*v),r=(1-v)**1.5*(.82+.18*tip)+.004
    return [sin(a)*r,v-(1-v)*(.107*tip+.032*sin(a*3)),cos(a)*r]
  },true)
}

export function plantGardens({layout,kit,m,put,cube,drum,leaf,flower,raceme,rosette,needles}){
  const bud=new OctahedronGeometry()
  const crook=tube([[0,0,0],[0,1.8,0],[.37,2.9,0],[1.04,3.43,0],[1.46,3.26,0],[1.52,2.87,0]],.068,5,10)
  const rand=random(1289),metal=m.bronze
  function lily(p,u,v,k,r,color){
    p(flower,m.plain,u,v,k,r,r,r,color,u+v,0,0,33)
    p(bud,m.glow,u,v+.55*r,k,r*.16,r*.75,r*.16,mint,0,0,0,38)
    p(leaf,m.falling,u,v-.35,k,.1,.094,.19,color,0,0,0,21)
  }
  function pendant(p,u,v,k,len,color,reach=36){
    p(cube,m.plain,u,v-len*.46,k,.036,len*.96,.036,jade,0,0,0,reach)
    p(raceme,m.plain,u,v-len*.116,k,.91,len*.4,.91,color,len,0,0,reach)
    p(bud,m.glow,u,v-len*.966,k,.053,.14,.053,mint,0,0,0,reach)
  }
  function planter(p,w,d){
    p(kit.plinth,m.edge,0,0,0,w,.19,d,stone,0,0,0,70)
    p(kit.plinth,m.edge,0,.18,0,w*.89,.61,d*.89,0x779595,0,0,0,70)
    p(kit.plinth,metal,0,.23,0,w*.93,.054,d*.93,gold,0,0,0,41)
    p(kit.plinth,metal,0,.75,0,w,.12,d,gold,0,0,0,65)
    p(kit.plinth,m.plain,0,.85,0,w*.9,.18,d*.86,pine,0,0,0,65)
  }
  function spruce(p,h){
    planter(p,1.42,1.42)
    p(drum,m.plain,0,1.85,0,.25,1.87,.25,0x58312d,0,0,0,96)
    for(let i=0;i<6;i++){
      const r=1.61-i*.146
      p(needles,m.plain,0,2.16+i*h*.128,0,r,h*.36,r,i%2?0x439d77:pine,i*.67,0,0,96)
    }
    for(let i=0;i<8;i++){
      const a=i*tau/8
      p(leaf,m.plain,0,1,0,.98,1,1.54,jade,a,-.26,0,35)
      if(i%2)lily(p,sin(a)*.94,1.34,cos(a)*.94,.45,cream)
    }
  }
  function spring(p){
    p(kit.basin,m.edge,0,0,0,1.79,1.43,1.79,stone,0,0,0,48)
    p(drum,m.tide,0,1.19,0,1.87,.062,1.87,0x255a62,0,0,0,48)
    p(drum,metal,0,1.95,0,.26,1.51,.26,gold,0,0,0,48)
    p(flower,metal,0,2.35,0,1.32,.8,1.32,gold,0,0,0,48)
    lily(p,0,2.59,0,1.16,cream)
    for(let i=0;i<6;i++){
      const a=i*PI/3
      const r=i%2?.64:1.08
      p(drum,m.tide,r*sin(a),2.09,r*cos(a),.033,1.75,.032,mint,0,0,0,39)
    }
  }
  function bed(p,trellis,id){
    planter(p,2.1,1.04)
    for(const s of [-1,1]){
      if(trellis){
        const a=s>0?0:PI
        p(crook,metal,0,.97,0,1,1,1,gold,a,0,0,68)
        p(leaf,m.plain,0,2.4,0,.93,1.13,1.67,jade,a+PI/2,-.28,0,56)
        if(id===48){
          p(drum,metal,1.52*s,3.56,0,.037,.63,.037,gold,0,0,0,42)
          p(kit.lampBell,metal,1.52*s,2.55,0,1.17,2.46,1.17,gold,0,0,0,42)
          p(bud,m.glow,1.52*s,2.5,0,.082,.21,.082,mint,0,0,0,42)
        }else pendant(p,1.52*s,3.86,0,1.93,cream)
        pendant(p,1.06*s,4.38,0,1.24,plum)
      }
      for(let i=0;i<3;i++){
        const x=(i-1)*1.24,z=s*.41
        p(rosette,m.plain,x,.93,z,.92,.65,.83,i===1?jade:pine,s+i,0,0,42)
        if(id===53)p(rosette,m.plain,x,1.16,z,.67,.84,.52,0x95daa1,s-i,0,0,36)
        else lily(p,x,1.18,z,.41+rand()*.28,id===47||id===99||s*i>0?cream:plum)
      }
    }
    if(trellis){
      p(drum,metal,0,2.28,0,.12,2.74,.12,gold,0,0,0,61)
      lily(p,0,3.47,0,.88,cream)
    }
  }
  // Rows follow the longer side. Only the corners shared by four level
  // bays can take a bed, and the arrival bay and glass piers stay clear.
  for(const zone of layout.zones.values()){
    const {id,cells,kind,h}=zone
    if(!['garden','glass','heart'].includes(kind))continue
    const glass=kind==='glass',heart=kind==='heart'
    const bays=new Set(cells.filter(t=>!t.step&&t!==zone.center).map(t=>t.i+256*t.j))
    const wide=Math.max(...cells.map(t=>t.i))-Math.min(...cells.map(t=>t.i))>
      Math.max(...cells.map(t=>t.j))-Math.min(...cells.map(t=>t.j))
    for(const t of cells){
      const {i,j}=t,x=t.x+3.8,z=t.z-3.8
      if(![0,1,256,257].every(d=>bays.has(i+256*j+d)))continue
      if(heart&&Math.hypot(i+.5,j-27.5)<2.35)continue
      if(id===107&&i<7&&j<36)continue
      if(glass&&i%3===0&&j%3===0)continue
      const across=wide?j:i,along=wide?i:j
      if((across+id)%(glass?3:2)||(along+id)%2)continue
      const pool=[20,27,32,37,49,98].includes(id)&&(along+id)%4===0
      const trellis=[48,78,82,103].includes(id)||glass&&(along+id)%4===0
      const tree=id===56||heart||!glass&&!pool&&!trellis&&![53,46,97].includes(id)&&(along+id)%4===0
      const yaw=wide?0:PI/2,p=front(put,x,h,z,yaw)
      const H=tree?5+rand()*5:0
      if(pool)spring(p)
      else if(tree)spruce(p,H)
      else bed(p,trellis,id)
      const r=pool?2.17:tree?1.61:0
      Object.assign(layout.block(x,z,r||2.1,r||1.04,pool?3.63:tree?H+2.16:trellis?4.5:1.87),{layer:h,angle:yaw})
    }
  }
  function basket(p){
    p(crook,metal,0,.21,0,1.2,2.33,1.2,gold,-PI/2,0,0,66)
    p(drum,metal,0,1.12,0,.17,2.25,.17,gold,0,0,0,66)
    p(kit.plinth,m.edge,0,3.61,1.82,1.32,1.06,.91,stone,0,0,0,66)
    p(kit.plinth,metal,0,4.51,1.82,1.51,.23,1.07,gold,0,0,0,66)
    p(kit.plinth,metal,0,3.61,1.82,1.34,.085,.95,gold,0,0,0,54)
    p(bud,m.glow,0,3.24,1.82,.18,.54,.18,mint,0,0,0,68)
    for(const s of [-1,1]){
      p(drum,metal,.65*s,5.72,1.82,.034,2.63,.034,gold,0,0,s*.55,66)
      p(drum,metal,0,5.72,1.82+s*.39,.034,2.42,.034,gold,-s*PI/2,0,.35,66)
      for(let i=-1;i<=1;i++){
        const u=i*1.15
        p(rosette,m.plain,u,4.66,1.82+s*.46,.92,.92,1.11,jade,i,0,0,62)
        lily(p,u,5.22,1.82+s*.42,.83,plum)
        pendant(p,u,5.22,1.82+s*1.13,3.2+rand()*2.9,cream,46)
      }
      pendant(p,s*1.61,4.95,1.82,3.4+rand()*2.3,cream,46)
    }
  }
  for(const {cell,other,port,stair,x,z,h,nx,nz,angle} of layout.walls){
    if(port||other||stair||cell.id===34&&nz===1)continue
    const {kind}=cell.zone
    const curtain=kind==='heart'&&nz===1||[107,108].includes(cell.id)&&nz===1
    if(!['garden','span','heart'].includes(kind)||rand()>(kind==='span'?.16:.28)&&!curtain)continue
    const lower=layout.at(x+nx*2,z+nz*2,h)
    if(lower&&Math.abs(lower.h-h)<13)continue
    const p=front(put,x,h,z,angle)
    const roof=lower&&lower.h<h&&h-lower.h<29&&!['garden','span','heart'].includes(lower.zone.kind)
    // Above a low roof, lift the planter clear of the ridge. Leave the
    // taller halls and the alternating lamp posts on the bridge alone.
    const bay=cell.i+cell.j
    if(roof&&(!['glass','vault'].includes(lower.zone.kind)||kind==='span'&&bay%2===0))continue
    if(curtain&&!roof){
      p(cube,metal,0,-.46,1.26,7.62,.24,1.12,gold,0,0,0,128)
      for(let i=-3;i<=3;i++){
        const u=i*1.05
        p(rosette,m.plain,u,-.25,1.41,1.5,1.26,1.48,i%2?pine:jade,i,0,0,125)
        pendant(p,u,.1,2.38,4.7+3.3*cos(i*1.8+cell.i),i%3?cream:plum,128)
      }
      continue
    }
    if(roof||kind!=='span'&&bay%3===0){
      basket(p)
      continue
    }
    p(kit.plinth,m.edge,0,-.28,.92,2.41,.85,1.02,0x476677,0,0,0,79)
    p(kit.plinth,metal,0,.55,.92,2.49,.13,1.06,gold,0,0,0,75)
    for(const s of [-1,1])p(cube,metal,s*1.72,-.81,.8,.2,.19,2.68,gold,0,-.58,0,71)
    for(let i=-2;i<=2;i++){
      const u=i*.92
      p(rosette,m.plain,u,.61,1.14,.96,.76,1.42,i%2?pine:jade,i*.61,0,0,48)
      lily(p,u,.94,.89,.54,i%2?plum:cream)
      pendant(p,u,.84,2.08,3.16+rand()*4.3,i%2?0xc5b2f9:cream)
    }
  }
}
