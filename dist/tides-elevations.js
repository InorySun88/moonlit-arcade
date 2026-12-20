import {PI,cos,sin,V,join,tube,grid} from './geometry.js'
import {front} from './outer-gate.js'
import {displays} from './tides-displays.js'

// Wall order in displays is north, east, south, west.
// Choose from structural bays before fitting the wall, keeping all open piers clear.
export function elevations({layout,kit:k,m,put,cube,drum,ring,cap,disc,plane,lanterns},pool,height){
  const walls=new Map(),bays=[],occupied=new Set()
  for(const edge of layout.walls){
    const {cell,other,nx,nz}=edge
    if(edge.open||edge.port||edge.stair||edge.door||!other&&pool(cell.zone.kind,cell.i+nx,cell.j-nz))continue
    for(const t of [cell,other]){
      if(!t||t.step)continue
      const s=t===cell?1:-1,side=nx?2-s*nx:1+s*nz
      const key=t.id*4+side
      if(!walls.has(key))walls.set(key,[])
      walls.get(key).push({edge,t,side,s,dist:Math.hypot(t.zone.center.x-edge.x,t.zone.center.z-edge.z)})
    }
  }
  for(const list of walls.values()){
    list.sort((a,b)=>a.dist-b.dist)
    const selected=[]
    for(const bay of list){
      if(occupied.has(bay.t))continue
      if(selected.some(({edge:e})=>Math.hypot(bay.edge.x-e.x,bay.edge.z-e.z)<15.19))continue
      if(selected.length>=Math.ceil(list.length/4))break
      bays.push({...bay,ordinal:selected.length})
      selected.push(bay)
      occupied.add(bay.t)
    }
  }
  const brass=m.bronze,gold=0xde9a46,copper=0xa5592f,dark=0x361e23,oak=0x864222,
    navy=0x152438,iron=0x253341,ash=0x8c9eb5,pearl=0xe7d6b1,oxide=0x31776c
  const rack=join([-1,1].flatMap(s=>[
    cube.clone().scale(.17,3.12,.29).translate(s*2.01,1.56,0),
    cube.clone().scale(4.17,.21,.24).translate(0,1.54+s*1.45,0)
  ]))
  const teeth=join(Array.from({length:12},(_,i)=>cube.clone().scale(.14,.23,.08).translate(0,1.01,0).rotateZ(i*PI/6)))
  const spokes=join(Array.from({length:4},(_,i)=>cube.clone().scale(.062,1.9,.07).rotateZ(i*PI/4)))
  const slats=join(Array.from({length:8},(_,i)=>cube.clone().scale(.084,2.64,.081).translate((i-3.5)*.46,0,0)))
  const blades=join(Array.from({length:7},(_,i)=>cap.clone().scale(.135,.91,.09).translate((i-3)*.54,0,0)))
  const fluting=join(Array.from({length:9},(_,i)=>cube.clone().scale(.26,.084,.055).translate(0,i*.22,0)))
  const fluke=grid(11,4,(u,v)=>[u,.81*u+(.97*v-.5)*sin(PI*u)**.69,.041*sin(PI*v)])
  const crook=tube([[0,0,0],[.56,.11,0],[.83,.51,0],[.67,.982,0],[.299,1.2,0]],.072,5,11)
  const adjacent={falls:'pipes',jet:'valve',valve:'pump',pump:'gear',filter:'jet',gear:'winch',pipes:'filter',sluice:'gear',
    ledger:'archive',archive:'chart',chart:'ledger',hull:'mast',mast:'net',net:'store',winch:'tools',ribs:'fins',store:'tools',
    tomb:'urn',urn:'pall',pall:'candles',bell:'shrine',candles:'altar',altar:'seal',seal:'shrine',shrine:'candles',lamps:'hearth',
    keys:'weapons',armor:'weapons',weapons:'armor',tools:'gear',crystal:'mirror',mirror:'pearl',boots:'store',bottles:'archive'}
  const fitted=new Map()
  for(const {edge,t,side,s,ordinal} of bays){
    const {x,h,z,angle,nx,nz}=edge
    const {id,kind}=t.zone
    const motif=displays[id][0].split(' ')[side]
    const type=ordinal%2&&adjacent[motif]||motif
    const r=angle+(s>0?PI:0),p=front(put,x,h,z,r)
    const panel=(a,b,c,w,H,d,color=gold,mat=brass,rz=0,range=45)=>p(cube,mat,a,b,c,w,H,d,color,0,0,rz,range)
    const pole=(a,b,c,w,H,color)=>p(drum,brass,a,b,c,w,H,w,color,0,0,0,47)
    const gilt=(g,a,b,c,w,H,d,color=gold,range=44)=>p(g,brass,a,b,c,w,H,d,color,0,0,0,range)
    const wheel=(a,b,w)=>{
      gilt(ring,a,b,.93,w,w,1.9)
      gilt(teeth,a,b,.95,w,w,1,copper,34)
      gilt(spokes,a,b,.93,w,w,1)
      p(drum,brass,a,b,.99,.18,.28,.18,oxide,0,PI/2,0,47)
      gilt(k.star,a,b,1.16,.15,.15,.36,pearl,26)
    }
    const aquatic=['falls','jet','pump','filter','sluice','valve','pipes'].includes(type)
    const hue=kind==='funeral'||kind==='vesper'||kind==='ferry'?0x662143:kind==='drain'||kind==='canal'?0x174e65:0x76192f
    const low=kind==='silt'
    const high=low?7.12:9.22
    p(k.ogive,m.plain,0,.36,.44,2.62,high-.46,.11,aquatic?navy:dark,0,0,0,86)
    p(k.archivolt,m.edge,0,.36,.61,2.75,high-.43,.33,ash,0,0,0,81)
    gilt(k.giltRib,0,.36,.66,2.72,high-.46,.075,gold,68)
    panel(0,.54,.57,4.81,1.08,.61,iron,m.edge)
    panel(0,1.08,.81,4.93,.17,.83,copper)
    panel(0,1.19,.81,4.81,.061,.9,gold)
    // A rose light fills the tall strip between the shelves and the vault.
    if(height[id]>13&&kind!=='wheel'&&kind!=='river'&&kind!=='ferry'){
      const b=high+1.27
      p(disc,id%4?m.glass:m.ruby,0,b,.35,1.09,1.09,1,ash,0,0,0,85)
      gilt(ring,0,b,.41,1.147,1.147,2.49,gold,76)
      gilt(spokes,0,b,.48,1.19,1.19,1,oxide,60)
      gilt(k.moon,0,b,.53,.397,.398,.24,pearl,56)
      for(const j of [-1,1]){
        panel(j*2.19,b,.42,1.93,.106,.149,copper)
        gilt(k.star,j*2.21,b,.543,.363,.491,.43,gold,59)
      }
    }
    const shelf=1.22
    panel(0,.17,.934,5.35,.34,.518,ash,m.edge)
    panel(0,.71,.91,4.95,.078,.173,gold)
    for(const j of [-1,1])panel(j*1.91,.68,.967,.139,.71,.231,copper)
    for(const side of [-1,1]){
      const a=side*2.533
      p(k.clusteredPier,m.edge,a,0,.53,.34,high*.68,.37,ash,0,0,0,72)
      for(const b of [.15,high*.68-.32])gilt(k.abacus,a,b,.58,.41,.3,.42)
      panel(a,2.43,.89,.11,.12,.74,copper)
      panel(a,2.19,.838,.092,.804,.09,gold,brass,0,45)
      gilt(k.moonLeaf,a-.15,2.02,1.06,.296,.411,.104,gold)
      gilt(k.urn,a,2.43,1.12,.85,.87,.86)
      p(k.garnet,m.glow,a,2.91,1.12,.165,.62,.16,0xffbc57,0,0,0,73)
      p(cap,brass,a,3.69,1.12,.33,.48,.33,gold,0,0,0,49)
      lanterns.push(V(x+cos(r)*a+sin(r)*1.48,h+3.22,z-sin(r)*a+cos(r)*1.48))
    }
    const level=low?5.43:6.18
    if(!['windows','mirror','fins','crystal'].includes(type)){
      p(k.pennon,m.plain,0,level-.82,.57,.91,1.91,.39,hue,0,0,0,59)
      panel(0,level+1.05,.63,2.13,.079,.15,gold)
      gilt(k.moon,0,level+.36,.64,.39,.39,.16)
      for(const s of [-1,1])gilt(k.star,s*.56,level-.04,.65,.096,.149,.21,pearl,35)
    }
    if(aquatic){
      if(type==='falls'||type==='jet'||type==='filter'){
        const n=type==='falls'?3:type==='jet'?1:2
        for(let i=0;i<n;i++){
          const a=(i-(n-1)/2)*1.42,b=4.27-.21*Math.abs(a)
          p(drum,brass,a,b,.73,.56,.57,.56,oxide,0,PI/2,0,62)
          gilt(ring,a,b,1.024,.55,.55,2.21)
          p(plane,m.tide,a,(b+shelf)/2,1.041,.77,b-shelf,1,0x48bfbe,0,0,0,66)
        }
        panel(0,shelf,.96,4.51,.09,.65,oxide,m.tide)
        if(type==='filter')gilt(slats,0,2.61,1.16,1,1,1)
      }else{
        for(const s of [-1,1]){
          pole(s*1.58,2.95,.75,.29,3.48,oxide)
          for(const b of [1.49,3.42,4.52])pole(s*1.58,b,.75,.36,.142,gold)
        }
        if(type==='sluice'){
          gilt(slats,0,2.79,.75,.79,1.15,1.33,ash)
          for(const b of [1.71,3.89])panel(0,b,.84,3.04,.13,.17)
        }
        if(type==='pipes')for(let i=-2;i<=2;i++)pole(.41*i,2.81,.69,.17,3.19,gold)
        wheel(0,2.99,type==='pump'?.98:1.21)
      }
    }else if(['weapons','armor','tools','scales','keys'].includes(type)){
      p(rack,m.plain,0,shelf,.68,1,1,1,oak,0,0,0,52)
      panel(0,2.37,.73,4.12,.14,.19,copper)
      for(let i=-3;i<=3;i++){
        const a=i*.54
        pole(a,2.62,.91,.048,2.61,gold)
        if(type==='tools')panel(a,3.86,.97,.49,.14,.14,ash,brass,.32)
        if(type==='keys'){
          gilt(ring,a,3.93,.91,.217,.217,1.67)
          panel(a+.083,1.61,.94,.23,.26,.12,gold)
        }
      }
      if(type!=='tools'&&type!=='keys')gilt(blades,0,4.06,.91,1,1,1,pearl)
      if(type==='armor'||type==='scales')for(const a of [-1.23,0,1.23]){
        gilt(k.escutcheon,a,1.66,1.12,.55,1.56,.12)
        p(k.escutcheon,m.plain,a,1.74,1.14,.49,1.4,.08,type==='armor'?hue:oxide,0,0,0,39)
        gilt(k.moon,a,2.62,1.18,.267,.274,.18)
      }
    }else if(type==='chart'||type==='ledger'){
      panel(0,3.18,.62,3.94,2.67,.13,pearl,m.plain)
      for(const b of [1.86,4.54])panel(0,b,.77,4.28,.16,.23)
      if(type==='chart'){
        wheel(-.55,3.2,.98)
        for(let i=0;i<5;i++)panel(1.07,2.5+i*.31,.73,1-.113*(i%3),.047,.04,copper)
      }else{
        for(let i=0;i<8;i++)panel(0,2.19+i*.29,.73,3.58,.038,.041,copper)
        for(const s of [-1,1])panel(s*.8,3.21,.73,.034,2.27,.047,copper)
      }
      for(let i=-2;i<=2;i++)p(drum,m.plain,i*.64,1.31,.87,.106,.62,.106,pearl,0,PI/2,0,31)
    }else if(type==='gear'||type==='winch'||type==='net'){
      if(type==='gear'){
        wheel(0,3.18,1.34)
        for(const s of [-1,1])wheel(s*1.59,2.04,.55)
      }else{
        p(rack,m.plain,0,shelf,.68,1,1,1,oak,0,0,0,54)
        if(type==='net')for(const s of [-1,1])p(slats,m.plain,0,2.92,.95,.94,.88,.67,pearl,0,0,.44*s,46)
        else{
          for(const b of [1.99,3.56]){
            p(drum,brass,0,b,.82,.41,3.89,.41,copper,0,0,PI/2,48)
            for(const s of [-1,1])p(drum,brass,s*1.04,b,.82,.45,.36,.45,pearl,0,0,PI/2,39)
          }
        }
      }
    }else if(['windows','mirror','fins','crystal'].includes(type)){
      for(const s of [-1,1]){
        const a=s*1.04
        p(k.ogive,m.glass,a,shelf,.61,.89,high-2.94,.06,ash,0,0,0,86)
        gilt(k.tracery,a,shelf,.75,.89,high-2.94,.11,gold,52)
        if(type!=='windows')gilt(k.garnet,a,1.21,.91,.35,type==='crystal'?2.76:1.49,.31)
      }
      if(type==='mirror'){
        p(drum,m.tide,0,3.31,.93,1.51,.096,1.51,ash,0,PI/2,0,63)
        gilt(ring,0,3.31,1.041,1.57,1.57,1.8)
        gilt(k.moon,0,3.44,1.101,.99,1.01,.66,pearl)
      }
      if(type==='fins')for(const s of [-1,1]){
        p(fluke,brass,0,2.67,1.05,1.95,2.14,1.31,oxide,s>0?0:PI,0,0,63)
        p(crook,brass,0,1.78,1.13,1.43,1.33,.81,pearl,s>0?0:PI,0,0,54)
      }
      if(type==='crystal')for(let i=-2;i<=2;i++)
        p(k.garnet,m.glow,.681*i,1.31,1.06,.306,3.78-.66*Math.abs(i),.31,0x36968e,0,0,-i*.13,53)
    }else if(['archive','store','boots','bottles'].includes(type)){
      p(rack,m.plain,0,shelf,.63,1,1,1,oak,0,0,0,53)
      for(let j=0;j<3;j++){
        const b=shelf+.13+j*.98
        panel(0,b,.82,4.02,.124,.67,oak,m.plain)
        if(type==='store')for(let i=-1;i<=1;i++){
          panel(i*1.24,b+.45,.84,1.16,.78,.56,oak,m.plain)
          panel(i*1.24,b+.45,1.15,.12,.77,.088,copper)
        }
        else if(type==='archive')for(let i=-5;i<=5;i++){
          const H=.77-.06*((i*i+j)%4)
          panel(i*.347,b+.06+H/2,.84,.29,H,.51,[oxide,hue,oak][(i+j+6)%3],m.plain,0,32)
        }
        else for(let i=-3;i<=3;i++){
          if(type==='boots'){
            panel(i*.48,b+.38,.81,.25,.64,.32,dark,m.plain)
            panel(i*.48,b+.19,1,.27,.23,.47,copper)
          }else gilt(k.urn,i*.49,b+.07,.86,.79,1.21,.82,i%2?oxide:gold,36)
        }
        panel(0,b+.28,1.125,3.92,.055,.055,gold)
      }
    }else if(['mast','hull','ribs'].includes(type)){
      for(let j=-1;j<=1;j++){
        const a=1.36*j
        if(type==='ribs'){
          for(const r of [0,PI])p(crook,brass,a,1.81,.92,.694,1.973,.61,pearl,r,0,0,56)
          gilt(k.garnet,a,3.24,.91,.196,1.34,.294,pearl)
        }
        else p(k.pennon,m.plain,a,1.78,.79,.56,2.42,.52,j?hue:oxide,0,0,0,57)
        panel(a,3,.63,.098,3.48,.11,gold)
      }
      panel(0,4.24,.87,4.25,.13,.14,copper)
      if(type==='hull')gilt(k.basin,0,1.18,.93,1.47,.98,.26)
    }else if(['hearth','altar','shrine','seal','urn','tomb','pall','candles','pearl','lamps','bell','stone'].includes(type)){
      p(k.ogive,m.plain,0,shelf,.55,1.99,3.77,.061,hue,0,0,0,66)
      gilt(k.giltRib,0,shelf,.61,2.03,3.81,.12)
      if(type==='seal')wheel(0,3.21,1.23)
      else if(type==='bell'){
        for(const i of [-1,0,1]){
          const a=i*1.19,b=3.54-.53*Math.abs(i)
          pole(a,b+.5,.93,.039,1.31,gold)
          p(k.basin,brass,a,b+.37,.96,.46,.76,.231,gold,0,PI,0,54)
          gilt(k.garnet,a,b-.568,1.06,.089,.42,.136,pearl)
        }
      }
      else if(type==='hearth'){
        p(plane,m.glow,0,2.18,.72,2.13,1.77,1,0xff8934,0,0,0,64)
        gilt(slats,0,2.18,.82,.63,.71,1.44,iron)
      }else if(type==='tomb'||type==='stone')gilt(fluting,0,2.32,.86,8.31,1,1,ash)
      else{
        gilt(k.moon,0,3.31,.74,.96,.96,.71)
        if(type==='pearl')p(k.garnet,m.glow,.31,2.92,.83,.36,.74,.21,0xffedd4,0,0,0,46)
      }
      if(type==='urn'||type==='tomb')for(let i=-2;i<=2;i++)gilt(k.urn,i*.81,shelf,.89,1.35,1.91,1.35,i%2?oxide:gold)
      else for(let i=-3;i<=3;i++){
        const H=.28+(i*i%3)*.14
        pole(i*.58,shelf+H/2,.97,.092,H,pearl)
        p(k.garnet,m.glow,i*.58,shelf+H,.97,.058,.19,.056,0xffb352,0,0,0,36)
      }
    }else throw Error('Unknown elevation '+type)
    layout.block(x-.68*s*nx,z-.68*s*nz,nx?.68:3.04,nz?.68:3.04,high).layer=h
    if(!fitted.has(edge))fitted.set(edge,new Set())
    fitted.get(edge).add(t)
  }
  return fitted
}
