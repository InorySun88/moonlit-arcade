import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,join,grid} from './geometry.js'
import {front} from './outer-gate.js'
import {wallFittings} from './outer-fittings.js'

const Z=u=>(1-u)*7.6, sides=[-1,1], quarter=PI/2
const pearl=0xd1d7df,stone=0x909ab8,night=0x343147,gold=0xf6c276,brass=0xb28054
const amber=new T.Color(3.8,1.44,.31),ice=new T.Color(.52,1.27,2.44),red=new T.Color(.96,.02,.055)
const crimson=new T.Color(3.65,1.63,1.54)

// The two castings share a mould. On the fallen bell the moulding and
// the raised lips follow the same fracture all the way down to the skirt.
function casting({put,kit:k,m,ring,drum},broken){
  const rows=[ // height, radius, break angle, opening
    [0,2.34,.57,.104],[.11,2.45,.59,.093],[.22,2.43,.61,.094],[.37,2.23,.65,.091],
    [.6,2.06,.74,.083],[.87,1.91,.63,.075],[1.1,1.81,.74,.067],[1.25,1.76,.66,.065],
    [1.8,1.61,.49,.052],[2.06,1.56,.67,.045],[2.46,1.51,.46,.033],[2.65,1.49,.57,.029],
    [3.26,1.44,.32,.009],[3.41,1.45,.32,0],[3.52,1.49,.32,0],[3.65,1.42,.32,0],
    [3.91,1.24,.32,0],[4.02,.63,.32,0],[4.12,.52,.32,0],[4.13,0,.32,0]
  ]
  const point=(i,u,lift=0,gap=false)=>{
    const [y,r,a,b]=rows[i],cut=broken?b*.46:0
    const t=a+(gap?(2*u-1)*cut:cut+u*(tau-2*cut))
    return [(r+lift)*sin(t),y,(r+lift)*cos(t)]
  }
  const panels=(lo,hi,pad)=>grid(48,hi-lo,(u,v)=>point(lo+Math.round(v*(hi-lo)),u,pad))
  const shell=[panels(0,rows.length-1,0)]
  const ornament=[[0,2],[6,7],[13,14],[16,17]].map(([i,j])=>panels(i,j,.025))
  for(let i=0;i<14;i++){
    const a=tau*i/14
    if(broken&&(i===1||i===2))continue
    ornament.push(k.giltRib.clone().scale(.3,1.69,.052).rotateX(-.143).translate(0,1.53,1.68).rotateY(a),
      k.crownMark.clone().scale(.235,.412,.083).rotateX(-.511).translate(0,.457,2.228).rotateY(a),
      k.star.clone().scale(.17,.38,.87).rotateX(-.13).translate(0,2.19,1.574).rotateY(a))
  }
  for(const s of sides)ornament.push(new T.TorusGeometry(.48,.117,7,24).translate(.24*s,4.41,0))
  const x=broken?-4.85:0,z=broken?Z(30.61):Z(51),scale=broken?.92:1
  const y=broken?-.22:7.75,tilt=new T.Euler(broken?-.1:0,0,broken?.32:0,'YXZ')
  const place=(g,mat,c)=>put(g,mat,x,y,z,scale,scale,scale,c,0,tilt.x,tilt.z,46)
  shell.push(panels(0,14,-.17),grid(48,1,(u,v)=>point(0,u,-v*.17)))
  if(broken){
    // The molten seam recedes between the two torn edges.
    for(const side of [0,1])shell.push(grid(1,13,(u,v)=>point(Math.round(v*13),side,-u*.136)))
    place(grid(4,13,(u,v)=>point(Math.round(v*13),u,-.071,true)),m.glow,amber)
    const lip=V(...point(0,.5,-.071,true)).multiplyScalar(scale).applyEuler(tilt).add(V(x,y,z))
    put(drum,m.glow,lip.x,lip.y/2,lip.z,.028,lip.y,.028,amber)
    const cracks=[],shards=[]
    for(let i=0;i<9;i++){
      const a=i*tau/9,l=.43+.27*sin(i*4)
      cracks.push(grid(1,8,(u,v)=>[(u-.5)*.044*(1-v)+.041*sin(31*v+i)*v,0,v*l]).rotateY(a))
      shards.push(k.plinth.clone().scale(.113,.043+.038*sin(a),.07).rotateX(.31).rotateY(i)
        .translate(.58*sin(a),0,.42*cos(a)))
    }
    put(join(cracks),m.glow,lip.x,.016,lip.z,1,1,1,amber)
    put(join(shards),m.edge,lip.x,0,lip.z,1,1,1,stone)
  }else{
    shell.push(drum.clone().scale(.093,4,.093).translate(0,1.55,0))
    ornament.push(k.abacus.clone().scale(.43,.44,.43).translate(0,-.69,0))
    put(k.garnet,m.glow,0,6.39,Z(51),.33,1.01,.33,red)
  }
  place(join(shell),m.bronze,broken?0x406263:0x995337)
  place(join(ornament),m.bronze,gold)
  const links=broken?15:6
  for(let i=0;i<links;i++)put(k.link,m.bronze,x,14.44-.392*i,z,.345,.38,.47,brass,i%2*quarter)
  put(ring,m.bronze,x,14.32,z,1.17,1.17,2.72,gold,0,quarter)
}

export function buildNave(parts){
  const {put,layout,kit:k,m,plane,cube,drum,ring,disc,candles,roses,lanterns}=parts
  const fit=wallFittings(parts)
  function block(x,z,w,d,h){
    layout.block(x,z,w,d,h).layer=0
  }
  function furnish(key,x,z,r=0,w=1,h=w,d=w){
    const {size,meshes,light}=fit(key)
    for(const {g,mat,tint} of meshes)put(g,mat,x,0,z,w,h,d,tint,r)
    if(light)lanterns.push(V(x+sin(r)*light.z*d,light.y*h,z+cos(r)*light.z*d))
    const a=Math.abs(cos(r)),b=Math.abs(sin(r))
    block(x,z,(a*size.x*w+b*size.z*d)/2,(b*size.x*w+a*size.z*d)/2,size.y*h)
  }

  // The sword tips turn with the route, including the west return loop.
  const sword=new T.Shape()
  sword.moveTo(0,2.26)
  for(const [x,y] of [[.132,.99],[.104,-.62],[.643,-.37],[.445,-.72],[.071,-.88],
    [.054,-1.39],[.161,-1.54],[0,-1.83],[-.161,-1.54],[-.054,-1.39],[-.071,-.88],
    [-.445,-.72],[-.643,-.37],[-.104,-.62],[-.132,.99]])sword.lineTo(x,y)
  const fuller=new T.Path()
  fuller.moveTo(0,1.63)
  fuller.lineTo(.044,-.41)
  fuller.lineTo(0,-.59)
  fuller.lineTo(-.044,-.41)
  sword.holes.push(fuller)
  const blade=new T.ShapeGeometry(sword)
  const pattern=[blade]
  for(const s of sides){
    for(const a of [.983,1.119])pattern.push(plane.clone().scale(a<1?.046:.014,7.6,1).translate(s*a,0,0))
    for(let i=-3;i<=3;i++)pattern.push(k.star.clone().scale(.076,.159,.022).translate(1.05*s,i*1.068,0))
    pattern.push(k.star.clone().scale(.17,.397,.02).translate(0,s*3.03,0))
  }
  const inlay=join(pattern)
  function runner(e,u,r=0){
    const x=e*7.6,z=Z(u)
    put(plane,m.carpet,x,.014,z,2.36,7.6,1,0xffb2b0,r,-quarter,0,64)
    put(inlay,m.bronze,x,.022,z,1,1,1,gold,r,-quarter,0,48)
    put(k.star,m.glow,x-sin(r)*1.56,.026,z-cos(r)*1.56,.054,.39,.014,amber,r,-quarter)
  }
  for(let u=30;u<=51;u++)runner(0,u,u===37?quarter:u===47?-quarter:0)
  runner(-1,37,quarter)
  for(let u=37;u<40;u++)runner(-2,u)
  runner(-2,40,-quarter)
  runner(-1,40,-quarter)
  runner(1,47)
  runner(1,48,quarter)
  // Link the sides of a turned panel to the runner in the next bay.
  const hem=join(sides.map(s=>plane.clone().scale(.046,2.62,1).translate(s*.983,0,0)))
  for(const [e,u,r] of [[0,37,0],[0,37,PI],[-2,37,-quarter],[-2,40,PI],[0,40,quarter],
    [0,47,PI],[1,47,quarter],[1,48,PI],[0,48,-quarter]]){
    const x=e*7.6-sin(r)*2.49,z=Z(u)-cos(r)*2.49
    put(plane,m.carpet,x,.014,z,2.36,2.62,1,0xffb2b0,r,-quarter,0,64)
    put(hem,m.bronze,x,.022,z,1,1,1,gold,r,-quarter,0,48)
  }
  const velvet=grid(32,12,(u,v)=>{
    const hem=.17*Math.abs(2*u-1)+.047*sin(14*u)
    return [u-.5+.05*sin(v*4)*(1-v),v+(1-v)*hem,.065*sin(26*u+v)+.025*sin(45*u-3*v)]
  })
  function hanging(x,z,r,y,w,h){
    put(velvet,m.cloth,x,y,z,w,h,w,crimson,r)
    put(cube,m.bronze,x,y+h,z,w+.29,.092,.11,gold,r)
  }
  function pier(x,z,h,w=.44){
    put(k.plinth,m.edge,x,0,z,w*1.33,.36,w*1.33,stone)
    put(k.clusteredPier,m.edge,x,.34,z,w,h-.87,w,pearl)
    put(k.abacus,m.edge,x,h-.56,z,w*1.4,.56,w*1.4,pearl)
    for(const y of [.4,h-.63])put(drum,m.bronze,x,y,z,w*1.06,.116,w*1.06,gold)
    block(x,z,w*1.33,w*1.33,h)
  }
  function rib(x,z,y,w,h,r=0){
    put(k.archivolt,m.edge,x+sin(r)*.29,y,z+cos(r)*.29,w,h,.58,pearl,r)
    put(k.giltRib,m.bronze,x+sin(r)*.32,y,z+cos(r)*.32,w*1.046,h*1.014,.064,gold,r)
  }
  // The seal is on the approach side only. The vertical rubies bring
  // its colour down to eye level when the lintel leaves the frame.
  const rays=join(Array.from({length:24},(_,i)=>k.sunRay.clone()
    .scale(i%3?.21:.47,.52,.473).translate(.921,0,0).rotateZ(i*PI/12)))
  for(const u of [31,34,38,41,44,47,49,51]){
    const z=Z(u+.5)+.82,bay=u===47?7.6:0
    rib(bay,z,0,2.89,8.46)
    put(disc,m.plain,bay,6.83,z+.37,.959,.959,1,night)
    put(rays,m.bronze,bay,6.83,z+.384,1,1,1,gold)
    put(ring,m.bronze,bay,6.83,z+.413,.93,.93,1.9,gold)
    put(k.moon,m.glow,bay,6.83,z+.46,.743,.743,.51,red,0,0,.87)
    put(k.star,m.bronze,bay,6.946,z+.525,.328,.656,.3,gold)
    for(const s of sides){
      const x=bay+s*2.96
      put(k.plinth,m.edge,x,0,z,.457,.63,.463,stone)
      put(k.garnet,m.bronze,x,1.46,z+.303,.254,1.56,.217,brass)
      put(k.garnet,m.glow,x,1.65,z+.423,.138,1.23,.145,red)
      block(x,z,.46,.48,5.4)
      if(u===31||u===49||u===51)hanging(x,z+.54,0,3.49,1.08,u===49?5.56:9.12)
    }
  }
  const glass=k.ogive.clone()
  const {position,uv}=glass.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+.5*position.getX(i),position.getY(i))
  function window(x,z,r,h=7.51,w=2.19,ruby=false){
    const p=front(put,x,1.06,z,r)
    p(glass,ruby?m.ruby:m.glass,0,0,0,w,h,.056,pearl)
    p(ruby?k.regalLight:k.tracery,m.edge,0,0,.135,w,h,.12,stone)
    p(k.archivolt,m.edge,0,0,.218,w,h,.31,pearl)
    p(k.giltRib,m.bronze,0,0,.241,w*1.036,h*1.01,.043,gold)
    p(k.slab,m.edge,0,-.15,.041,w*2.35,.311,.731,stone)
  }
  const wheel=join(Array.from({length:12},(_,i)=>k.archivolt.clone()
    .scale(.119,.57,.043).translate(0,.412,0).rotateZ(i*PI/6)))
  function rose(x,y,z,r,w,ruby=false){
    const p=front(put,x,y,z,r)
    p(disc,ruby?m.ruby:m.glass,0,0,0,w,w,1,pearl)
    p(wheel,m.bronze,0,0,.147,w,w,1,brass)
    for(const f of [.411,.978,1.06])p(ring,m.bronze,0,0,.124,w*f,w*f,1.67,gold)
    p(disc,m.plain,0,0,.173,.396*w,.396*w,1,night)
    p(k.moon,m.glow,0,0,.238,.339*w,.339*w,.481,ruby?red:ice,0,0,.863)
    p(k.star,m.bronze,0,.057*w,.31,.123*w,.316*w,.432,gold)
  }

  // Sunken bell chapel. A collapsed western bay leaves the altar off
  // axis, and an uninterrupted view through the north door.
  casting(parts,true)
  block(-4.85,Z(30.61),2.31,2.27,4.49)
  rose(-6.8,6.98,Z(31.5)+.66,0,3.04)
  for(const u of [30,31]){
    window(3.15,Z(u),-quarter,11.74,2.35)
    window(-10.75,Z(u),quarter,10.15,2.46)
  }
  for(const x of [-10.48,2.98])pier(x,Z(30.5),6.61,.491)
  rib(-3.75,Z(30.5),6.49,6.73,7.39)
  for(const x of [-10.24,-3.89])hanging(x,Z(31.5)+1,0,.58,1.43,12.28)
  hanging(-7.1,Z(29.5)-.78,PI,.92,3.77,11.53)
  furnish('urn',-9.38,Z(30)-1.07)
  furnish('candelabrum',2.66,Z(30.84),-quarter,1.09)
  furnish('candelabrum',-9.67,Z(30.72),quarter,.82)
  for(const [x,z] of [[-4.31,Z(30.25)],[-5.65,Z(30.26)],[2.68,Z(30.38)]]){
    candles(x,0,z,6,.33,true)
    roses(x,0,z,.86,11)
  }
  lanterns.push(V(-3.49,1.12,Z(30.26)))

  // Candle altar. Leave the west recess open to the arms reserve.
  for(const s of sides){
    const r=-s*quarter
    for(const u of [32,34]){
      window(3.16*s,Z(u),r,7.49,2.28)
      furnish('votive',2.71*s,Z(u),r,1.39,.78,.95)
    }
    for(const u of [32.5,33.5])pier(3.01*s,Z(u),4.46)
  }
  for(const u of [32.5,33.5])rib(0,Z(u),4.46,3,4.9)
  rose(3.17,5.13,Z(33),-quarter,2.52)
  put(k.altar,m.edge,2.65,0,Z(33),.91,1.05,2.24,pearl)
  block(2.65,Z(33),.71,1.75,1.3)
  for(const j of [-1,0,1])candles(2.64,1.204,Z(33)+j*1.12,7,.455,true)

  // A single transverse arch survives the collapse of the colonnade.
  rib(0,Z(36.5),4.58,3.01,4.71)
  for(const s of sides){
    const x=3.01*s
    pier(x,Z(36.5),4.59,.491)
    for(const u of [35,35.74,37.25,38]){
      if(s<0&&u===37.25)continue // west crossing into the Hall of Shields
      const intact=(u===35&&s===1)||(u===38&&s===-1)
      if(intact){
        pier(x,Z(u),6.19)
        put(k.pinnacle,m.edge,x,6.19,Z(u),.54,2.86,.54,pearl)
      }else furnish('ruin',x,Z(u),-s*quarter,1.14,.77+.47*sin(u*11+s),.93)
      candles(x-.48*s,0,Z(u)+1.56,3,.17)
    }
    hanging(x,Z(36.5)+.63,0,2.85,1.26,3.42)
  }

  // Leave the western bay at 40 clear for the concealed rookery door.
  furnish('hearth',2.81,Z(40),-quarter,2.02,1.65,1.18)
  rose(3.17,7.13,Z(40),-quarter,1.4,true)
  window(3.16,Z(39),-quarter)
  window(-3.16,Z(41),quarter)
  furnish('pew',-2.65,Z(41),quarter,1.69,.77,1.13)
  for(const s of sides){
    furnish('candelabrum',s*2.74,Z(39.5),-s*quarter,.8)
    hanging(s*2.93,Z(40.5),-s*quarter,.45,1.84,8.54)
  }
  parts.chandelier(0,5.31,Z(40),1.12)

  // Guardhouse. The shield and crossed swords hang over the armoury,
  // facing the pilgrim on entry from the south.
  const shield=front(put,7.28,4.91,Z(44.5)+.77)
  shield(k.escutcheon,m.bronze,0,-2.42,0,2.23,5.74,.23,gold)
  shield(k.escutcheon,m.edge,0,-2.13,.093,2.07,5.32,.103,night)
  shield(k.crownMark,m.bronze,0,1.55,.24,1.25,1.18,.169,gold)
  for(const s of sides){
    shield(blade,m.bronze,0,-.274,.27+s*.024,1.29,1.22,1,pearl,0,0,s*.663)
    furnish('armor',7.28+1.92*s,Z(44.5)+1.73,0,1.23)
    furnish('salute',10.27,Z(43)+s*6.84,-quarter,1.26,1.25,1)
    candles(7.28+s*.643,0,Z(44.5)+1.75,5,.21,true)
  }
  for(const u of [42,43,44]){
    hanging(-3.04,Z(u),quarter,.31,3.29,8.67)
    furnish('armor',-2.68,Z(u),quarter,1.2)
  }
  for(const u of [42.5,43.5]){
    for(const x of [-3.05,3.79,10.62])pier(x,Z(u),4.38)
    for(const x of [.37,7.2])rib(x,Z(u),4.38,3.42,5)
    furnish('candelabrum',3.81,Z(u)+1.32,0,.81)
  }
  window(10.74,Z(43),-quarter)
  rose(7.6,4.87,Z(41.5)-.65,PI,2.94)

  // Moon basins frame the open court. The paired horns turn inward,
  // clear of the east and west crossing at the far end.
  for(const s of sides){
    const x=4.64*s,z=Z(45.52)
    put(k.plinth,m.edge,x,0,z,2.53,.27,2.53,stone)
    put(k.basin,m.edge,x,.23,z,2,.93,2,pearl)
    put(disc,m.tide,x,1.032,z,2.061,2.061,1,0x67ced9,0,-quarter)
    put(ring,m.bronze,x,1.088,z,2.354,2.354,1.963,gold,0,quarter)
    block(x,z,2.53,2.53,6.67)
    put(k.moon,m.bronze,x,3.97,z,2.77,2.77,4.54,gold,0,0,.87+s*.46)
    put(k.star,m.glow,x-s*.71,4.11,z,.64,1.43,.972,ice)
    for(const r of [2.64,2.81])put(ring,m.bronze,x,3.97,z,r,r,1.19,brass,s*.49,.74)
    for(const j of sides){
      const a=x+j*1.94
      candles(a,.27,z+2.14,5,.254,true)
      pier(a,Z(45.15),4.12,.44)
      put(k.pinnacle,m.bronze,a,4.12,Z(45.15),.489,2.45,.489,brass)
    }
    rib(x,Z(45.15),4.12,1.94,3.72)
  }

  // The rose marks the turn towards the red arch on the east.
  rose(0,4.07,Z(47.5)+.68,0,2.74,true)
  candles(0,0,Z(47.5)+1.02,9,.29,true)

  // Choir and portraits. Keep the whole northern row free for both doors.
  for(const x of [0,15.2]){
    window(x,Z(47.5)-.673,PI,7.64,2.38,true)
    furnish('organ',x,Z(47.5)-1.63,PI,1.48,1.32,1.24)
  }
  for(const x of [7.6,15.2]){
    const z=Z(49.5)+.694
    put(k.slab,m.bronze,x,4.64,z,4.03,6.61,.18,brass)
    put(plane,m.artworks[x===7.6?1:3],x,4.64,z+.11,3.85,6.43,1,pearl)
    for(const s of sides)hanging(x+s*2.84,z+.16,0,.5,1.17,8.88)
  }
  for(const x of [3.8,11.4,18.18])pier(x,Z(48.5),4.18)
  for(const x of [7.6,15.2])rib(x,Z(48.5),4.18,3.57,5.12)
  for(const x of [3.8,11.4])furnish('candelabrum',x,Z(48.5)+1.41,0,.93)
  window(18.34,Z(48),-quarter)
  window(-3.18,Z(48),quarter,7.64,2.25,true)

  // The bell hangs high enough to see the north exit from the south arch.
  casting(parts,false)
  const z=Z(51),seat=z+8.52
  // Seat the court in the south-west bay. The west pier is engaged in
  // the wall so the aisle clears the living lord and the north arch.
  window(3.17,Z(50),-quarter,11.82,2.33,true)
  window(-3.34,z,quarter,11.82,2.33,true)
  pier(3,Z(50.5),7.13,.505)
  pier(-3.4,Z(50.5),7.13,.235)
  rib(-.2,Z(50.5),7.13,3.2,6.66)
  furnish('candelabrum',2.62,Z(50.14),-quarter,1.14)
  furnish('candelabrum',-3,z-1.28,quarter,.83,.97,.55)
  for(const s of sides){
    hanging(-2.99,seat+s*2.27,quarter,.1,1.15,12.71)
    candles(-2.71,0,seat+s*2.08,7,.29,true)
    roses(-2.47,0,seat+s*1.87,.81,19)
  }
  furnish('throne',-2.63,seat,quarter,.98,1.17,.84)
  rose(-3.19,8.45,seat,quarter,2.58,true)
  rose(3.19,9.97,z,-quarter,2.66,true)

  // The side inlay leaves the carpet before the boss and rejoins it at the exit.
  put(plane,m.bronze,-2.34,.02,z+2.87,.064,5,1,gold,0,-quarter)
  for(const s of sides){
    put(plane,m.bronze,-1.73,.02,z+2.87+s*3.11,.064,1.74,1,gold,s*PI/4,-quarter)
    put(k.star,m.glow,-2.34,.024,z+2.87+s*2.5,.15,.28,.012,amber,0,-quarter)
  }
}
