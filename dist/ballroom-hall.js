import * as T from './vendor/three.js'
import {V,PI,sin,cos,grid,tube,join} from './geometry.js'
import {front} from './outer-gate.js'

const sides=[-1,1],bay=7.6,half=bay/2,quarter=PI/2
const blue=0x525c7b,ink=0x252c48,pearl=0xcad2e3,silver=0x98aac5
const gilt=0xffc980,bronze=0x986138,velvet=0xc82754,damson=0x760f30
const rose=new T.Color(4.5,.18,.72),heart=new T.Color(6.1,1.49,2.39),ice=new T.Color(.34,.78,1.67)

function parquet({layout,m,box,put,plane,kit,cube},x,y,z){
  // Floor texture coordinates are world-space. Keep one slab per room
  // and split the silver finish only where the two side aisles meet the pool.
  for(const zone of layout.zones.values())if(zone.kind==='mirror'){
    for(const [i,j,I,J] of zone.footprint){
      const a=zone.x+((i+I)/2-zone.i)*bay,w=(I-i+1)*bay
      box(a,y-.435,zone.z-((j+J)/2-zone.j)*bay,w,.86,(J-j+1)*bay,m.stone,ink,0,268)
      for(const [lo,hi] of [[j,Math.min(J,3)],[Math.max(j,4),Math.min(J,12)],[Math.max(13,j),J]]){
        if(lo>hi)continue
        put(plane,m.floor,a,y,zone.z-((lo+hi)/2-zone.j)*bay,w,(hi-lo+1)*bay,1,lo>=4&&hi<=12?0x94aace:0xb8beda,0,-quarter,0,268)
      }
    }
  }
  // The silver threads skirt the turntable. Its mobile inlay sits inside r=16.
  for(const s of sides){
    for(const off of [23.1,23.5,31.8]){
      box(x-2*bay,y+.012,z+s*off,25*bay,.015,.072,m.bronze,gilt,0,145)
    }
    for(let i=-13;i<11;i+=2){
      put(kit.star,m.bronze,x+i*bay,y+.025,z+s*23.3,1.78,.83,.1,gilt,0,-quarter,0,118)
      put(kit.sun,m.bronze,x+i*bay,y+.035,z+s*23.3,.44,.47,.14,bronze,0,-quarter,0,70)
    }
    const end=(s<0?14.5:10.5)*bay,len=end-18.7
    for(const d of sides){
      const depth=z+3.68*d
      box(x+s*(end-len*.5),y+.012,depth,len,.016,.092,m.bronze,gilt,0,124)
      for(let i=3;i*bay<end;i+=2)
        put(kit.star,m.bronze,x+i*s*bay,y+.028,depth,.89,.29,.11,gilt,0,-quarter,0,92)
    }
  }
  const bands=join([18.7,18.93,21.1].map(r=>new T.RingGeometry(r-.039,r+.039,80)))
  put(bands,m.bronze,x,y+.021,z,1,1,1,gilt,0,-quarter,0,151)
  for(let i=0;i<24;i++){
    const a=i*PI/12
    put(kit.star,m.bronze,x+20*sin(a),y+.03,z+20*cos(a),.45,i%3?1.07:2.14,.11,gilt,a,-quarter,0,93)
  }
  // Each riser is vertical, so the carpet agrees with the actual feet on the stairs.
  const stair=layout.zones.get(7).cells.find(t=>t.step).step
  const tread=stair.length/stair.count
  for(let i=0;i<stair.count;i++){
    const a=stair.x-stair.length+i*tread,b=stair.base+i*.16
    box(a+tread*.5,b+.16,z,tread+.01,.012,5.18,m.carpet,0xffcbde,0,236)
    box(a-.014,b+.081,z,.013,.164,5.18,m.carpet,0xffcbde,0,236)
    put(cube,m.bronze,a-.019,b+.152,z,.021,.024,5.27,gilt,0,0,0,124)
  }
}

// The candle trees open out at the edge of the turning circle.
function processionalLights({put,m,kit,layout,lanterns},x,y,z){
  const arms=join(sides.map(s=>tube([[0,1.22,0],[.25*s,1.54,0],[.66*s,1.5,0],[.77*s,1.86,0]],.065,5,9)))
  const petal=new T.OctahedronGeometry()
  const rosebud=join(Array.from({length:6},(_,i)=>petal.clone().scale(.126,.246,.117)
    .rotateZ(-.57).translate(.157,.18,0).rotateY(i*PI/3)))
  for(const s of sides){
    for(const i of [-12.5,-9.5,-6.5,-3.5,3.5,6.5,9.5]){
      const a=x+bay*i,b=z+s*half*(Math.abs(i)===3.5?3:1)
      const p=front(put,a,y,b,quarter)
      layout.block(a,b,.63,.92,2.76).layer=y
      p(kit.abacus,m.edge,0,0,0,.62,.48,.62,ink,0,0,0,132)
      p(kit.clusteredPier,m.bronze,0,.42,0,.214,1.75,.214,gilt,0,0,0,163)
      p(arms,m.bronze,0,0,0,1,1,1,gilt,0,0,0,109)
      for(const k of [-1,0,1]){
        const h=k?1.87:2.18
        p(kit.lampBell,m.bronze,.77*k,h-.12,0,.76,.63,.76,gilt,0,0,0,63)
        p(rosebud,m.glow,.77*k,h,0,1,1,1,rose,0,0,0,129)
        p(petal,m.glow,.77*k,h+.34,0,.109,.28,.109,heart,0,0,0,165)
      }
      lanterns.push(V(a,y+2.4,b))
    }
  }
}

// One scallop between each pair of tied curtains. The curved rail wraps the
// outside of the slab; its straight inner lip stays on the collision boundary.
function upholstery(){
  const bow=u=>1.57*sin(u*PI)
  const fascia=grid(24,4,(u,v)=>[(u-.5)*22.8,2.88*v,bow(u)+.31*sin(PI*v),u*8,v])
  const molding=grid(24,1,(u,v)=>[(u-.5)*22.8,0,(bow(u)+.13)*v])
  const garland=(u,v)=>[(u-.5)*22.8,v*2.3-(1.34+1.03*(1-v))*Math.abs(sin(2*PI*u)),.62+.31*cos(PI*v*6)+.65*sin(u*PI)]
  const swag=grid(36,8,garland)
  const braid=tube(Array.from({length:37},(_,i)=>garland(i/36,0)),.095,4,36)
  const drape=grid(20,8,(u,v)=>{
    const fan=1.34+3.19*(v-.37)**2*3.8
    return [(u-.5)*fan-.27*fan,v*8.5-.34*sin(u*PI),.52*cos(u*PI*8)+.54*sin(PI*v)]
  })
  const wire=join(Array.from({length:8},(_,i)=>tube(Array.from({length:13},(_,k)=>{
    const a=k*PI/6,u=(i+.5+.49*sin(a))/8
    return [(u-.5)*22.8,1.36+.87*cos(a),bow(u)+.39]
  }),.078,4,12)))
  const grille=join(sides.map(s=>grid(120,1,(u,v)=>[
    (u-.5)*22.8,.448+s*.471*cos(u*24*PI)+.091*v,.047*s
  ])))
  return {fascia,molding,swag,braid,drape,wire,grille}
}

function boxes({put,m,kit,cube,layout,lanterns,drum},x,y,z){
  const {fascia,molding,swag,braid,drape,wire,grille}=upholstery()
  const deck=layout.zones.get(51).h-y
  for(const s of sides){
    const depth=z-s*bay*4.5,r=s===1?0:PI
    for(let i=-10.5;i<=10.5;i+=3){
      const a=x+i*bay,p=front(put,a,y,depth,r)
      p(kit.clusteredPier,m.edge,0,0,0,1.33,38,1.33,pearl,0,0,0,249)
      for(const h of [0,deck])layout.block(a,depth,1.79,1.79,38-h).layer=y+h
      for(const h of [0,11.3,23.66,deck,36.45]){
        p(kit.abacus,m.edge,0,h,0,1.79,.87,1.79,silver,0,0,0,156)
        p(kit.abacus,m.bronze,0,h+.73,0,1.79,.21,1.79,gilt,0,0,0,128)
      }
      for(const h of [0,deck]){
        p(kit.escutcheon,m.plain,0,h+1,1.42,.83,3.25,.26,damson)
        p(kit.vineCrest,m.bronze,0,h+1,1.55,.84,3.24,.16,gilt)
        p(kit.lampBell,m.bronze,0,h+2.28,1.63,1.77,2.04,1.77,gilt)
        p(kit.garnet,m.glow,0,h+2.88,1.63,.42,1.24,.42,rose,0,0,0,165)
        for(const d of sides){
          p(kit.garnet,m.glow,d*.34,h+2.93,1.74,.19,.78,.19,heart,0,0,-d*.35,84)
          p(drum,m.bronze,d*.32,h+2.77,1.41,.064,1.03,.064,gilt,0,.93,0,74)
        }
        lanterns.push(V(a,y+h+3.27,depth+s*2.09))
      }
      if(i===10.5)continue
      const arch=front(put,a+1.5*bay,y,depth,r)
      arch(kit.spandrel,m.stone,0,0,.36,9.47,23.58,1.31,blue,0,0,0,229)
      arch(kit.archivolt,m.edge,0,0,1,9.47,23.58,1.94,pearl,0,0,0,217)
      arch(kit.giltRib,m.bronze,0,0,1.08,9.49,23.72,.17,gilt,0,0,0,177)
      // Room 58 spills past the south rail in the last bay. Leave i=10 open.
      const scale=s<0&&i===7.5?2/3:1
      const loge=front(put,a+1.5*bay*scale,y,depth,r)
      const q=(g,mat,u,v,k,w,...args)=>loge(g,mat,u*scale,v,k,w*scale,...args)
      q(cube,m.edge,0,deck-.88,0,22.8,1.88,.87,blue,0,0,0,219)
      q(grille,m.bronze,0,deck,0,1,1,1,gilt,0,0,0,156)
      q(cube,m.bronze,0,deck+1,0,22.8,.14,.37,gilt,0,0,0,186)
      q(fascia,m.trim,0,deck-2.91,.08,1,1,1,silver,0,0,0,208)
      for(const h of [deck-2.91,deck-.03])
        q(molding,m.bronze,0,h,0,1,1,1,gilt,0,0,0,178)
      q(wire,m.bronze,0,deck-2.91,.09,1,1,1,gilt,0,0,0,112)
      q(kit.sun,m.bronze,0,deck-1.51,2.12,1.8,1.54,.77,gilt,0,0,0,198)
      q(kit.garnet,m.glow,0,deck-2.31,2.23,.42,1.63,.3,rose,0,0,0,201)
      q(kit.archivolt,m.bronze,0,deck,.57,9.8,11.27,1.21,gilt,0,0,0,177)
      q(swag,m.carpet,0,36.34,.55,1,1,1,velvet,0,0,0,209)
      q(braid,m.bronze,0,36.34,.57,1,1,1,gilt,0,0,0,152)
      for(const d of sides){
        q(drape,m.carpet,d*9.69,deck+.67,.92,1,1,1,velvet,d>0?0:PI,0,0,209)
        q(kit.garnet,m.bronze,d*9.67,deck+3.01,1.48,.31,1.27,.38,gilt,0,0,0,97)
      }
      q(kit.garnet,m.glow,0,34.5,2.04,.4,2.32,.31,rose,0,0,0,213)
    }
  }
}

// The ten crossing vaults share their ribs at the nave piers. Each quarter
// web is an intersection of two cylindrical arches, from 37 to 52 metres.
function vault({layout,put,cube,m,kit,ring,disc},x,y,z){
  const radius=4.5*bay,run=1.5*bay
  const web=grid(16,16,(u,v)=>{
    const a=2*u-1,b=2*v-1
    return [a*run,15*Math.sqrt(1-Math.min(a*a,b*b)),b*radius]
  })
  function rib(w,d,t){
    return tube(Array.from({length:21},(_,i)=>{
      const a=(i/20-.5)*PI
      return [w*sin(a),14.81*cos(a),d*sin(a)]
    }),t,5,20)
  }
  const transverse=rib(0,radius,.58)
  const diagonal=join(sides.map(s=>rib(s*run,radius,.31)))
  function pane(p,u,v,width,h,offset){
    p(kit.ogive,m.glass,u,v,offset,width,h,.16,pearl,0,0,0,258)
    p(kit.regalLight,m.edge,u,v,offset+.22,width,h,.26,blue,0,0,0,248)
    p(kit.archivolt,m.edge,u,v,offset+.52,width,h,.74,silver,0,0,0,227)
    p(kit.giltRib,m.bronze,u,v,offset+.62,width,h,.22,gilt,0,0,0,160)
  }
  for(let i=-13.5;i<=16.5;i+=3){
    const a=x+i*bay
    put(transverse,m.edge,a,y+37,z,1,1,1,silver,0,0,0,261)
    if(i===16.5)break
    put(web,m.stone,a+run,y+37,z,1,1,1,blue,0,0,0,262)
    put(diagonal,m.edge,a+run,y+37,z,1,1,1,pearl,0,0,0,250)
    put(kit.abacus,m.bronze,a+run,y+50.6,z,1.61,1.42,1.61,gilt,0,0,0,183)
    for(const s of sides){
      const p=front(put,a+run,y+37,z-s*radius,s>0?0:PI)
      p(cube,m.stone,0,7.31,-.6,2*run+.01,15.41,1.23,ink,0,0,0,263)
      p(cube,m.edge,0,0,0,2*run,.62,1.4,silver,0,0,0,221)
      pane(p,0,.76,4.32,12.63,.14)
      for(const d of sides)pane(p,d*7.17,.62,2.22,7.81,.14)
      if(i===-13.5||i>=10.5)p(kit.archivolt,m.edge,0,-11,.6,10.26,11.47,.96,pearl,0,0,0,225)
    }
  }
  for(const s of sides){
    const a=x+bay*(s>0?16.5:-13.5),r=-s*quarter
    const p=front(put,a,y+37,z,r)
    p(cube,m.stone,0,7.29,-.6,2*radius,15.49,1.26,ink,0,0,0,268)
    p(cube,m.edge,0,0,0,2*radius,.62,1.56,silver,0,0,0,261)
    for(let k=-1;k<=1;k++){
      p(kit.archivolt,m.edge,k*2*run,-11,.63,10.13,11.45,1.21,pearl,0,0,0,241)
      p(kit.giltRib,m.bronze,k*2*run,-11,.71,10.13,11.45,.26,gilt,0,0,0,229)
    }
    for(const d of sides){
      pane(p,10.82*d,.68,3.73,11.64,.09)
      pane(p,18.76*d,.68,3.46,9.66,.09)
      pane(p,25.45*d,.68,2.71,6.81,.09)
    }
    p(disc,m.glass,0,6.94,.19,6.76,6.76,1,pearl,0,0,0,267)
    for(const a of [2,6.3,6.8])p(ring,m.bronze,0,6.94,.59,a,a,2.4,gilt,0,0,0,265)
    for(let i=0;i<12;i++){
      const b=i*PI/6
      p(kit.lancetHood,m.edge,-sin(b)*1.43,6.94+cos(b)*1.43,.54,1.66,4.47,.31,pearl,0,0,b,245)
    }
    p(kit.star,m.glow,0,6.94,.68,1.79,1.79,.57,s===1?rose:ice,0,0,0,263)
  }
  // The loges step in by one tile above the stair. Dress the returns
  // individually so the two rows of windows follow that recess.
  for(const e of layout.walls){
    if(e.other||![58,59].includes(e.cell.id)||e.cell.j<4||e.cell.j>12)continue
    const p=front(put,e.x,e.h,e.z,e.angle)
    p(cube,m.edge,0,.35,.36,bay,.86,1.08,silver,0,0,0,221)
    p(kit.clusteredPier,m.edge,3.57,0,.35,.39,15,.48,pearl,0,0,0,219)
    p(kit.abacus,m.bronze,3.57,12.7,.35,.64,.85,.65,gilt,0,0,0,163)
    if(e.nx<0)pane(p,0,1.07,2.88,12.52,.39)
    else{
      p(kit.escutcheon,m.carpet,0,1.7,.42,2.96,12.3,.18,velvet,0,0,0,192)
      p(kit.vineCrest,m.bronze,0,2.74,.61,2.16,9.14,.18,gilt,0,0,0,157)
      p(kit.garnet,m.glow,0,5.72,.78,.52,2.08,.48,rose,0,0,0,169)
    }
  }
  // The stairwell windows face the mirror, not the backstage corridor.
  for(const s of sides){
    const p=front(put,x+10.5*bay,y,z+s*11.4,-quarter)
    pane(p,0,1.33,6.63,23.14,1.04)
    const q=front(put,x+13.5*bay,y,z-s*11.4,s>0?0:PI)
    q(cube,m.stone,0,13.15,-.32,6*bay,26.41,.68,blue,0,0,0,252)
    for(let i=-2;i<=2;i++)pane(q,8.96*i,1.29,3.87,23.18,.14)
    for(let i=0;i<=6;i++){
      const a=x+(10.5+i)*bay,b=y+i*4.48,d=z+s*half
      put(kit.clusteredPier,m.edge,a,b,d,.37,1.22,.37,pearl,0,0,0,213)
      put(kit.abacus,m.bronze,a,b+1.2,d,.43,.22,.43,gilt,0,0,0,191)
      put(kit.garnet,m.glow,a,b+1.41,d,.24,1.04,.24,rose,0,0,0,202)
    }
    put(cube,m.edge,x+13.5*bay,y+13.32,z+s*half,6*Math.hypot(bay,4.48),.42,.63,silver,0,0,Math.atan2(4.48,bay),228)
  }
}

export function buildHall(parts){
  const {x,h,z}=parts.layout.zones.get(3)
  parquet(parts,x,h,z)
  processionalLights(parts,x,h,z)
  boxes(parts,x,h,z)
  vault(parts,x,h,z)
}
