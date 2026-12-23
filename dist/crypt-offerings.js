import {Color} from './vendor/three.js'
import {PI,V,cos,sin,join} from './geometry.js'
import {front} from './outer-gate.js'

// In clockwise order starting north. Open sides stay clear. The nave and quay share their long walls.
export const orders=[
  'crown spear spear urn','oar fish lamp seal','tomb crown book tomb','spear shield spear shield',
  'urn crown lamp book','spear crown shield lamp','chain crown chain tomb','chain gear spear gear',
  'banner book banner lamp','tomb lamp urn tomb','spear shield spear urn','urn fish lamp urn',
  'shield tomb shield banner','urn urn fish lamp','urn crown book urn','spear tomb spear chain',
  'banner book tomb banner','shield spear shield spear','chain spear seal chain','shield oar spear tomb',
  'chain gear chain shield','gear chain lamp gear','gear spear chain gear','fish gear urn fish',
  'seal gear chain seal','crown gear spear lamp','seal crown book gear','spear banner shield gear',
  'lamp banner lamp fish','fish lamp fish urn','chain fish gear lamp','seal fish book gear',
  'lamp banner fish banner','lamp urn lamp gear','tomb chain gear lamp','lamp crown book lamp',
  'crown spear gear seal','pipes book pipes banner','gear pipes gear chain','pipes urn pipes pipes',
  'banner book lamp banner','shield crown spear banner','crown banner lamp crown','book pipes book urn',
  'pipes chain seal pipes','urn tomb lamp book','book seal banner book','pipes lamp gear pipes',
  'seal pipes seal banner','lamp book urn banner','gear chain gear seal','chain shield seal gear',
  'gear shield chain gear','tomb urn fish tomb','seal chain spear gear','gear banner book chain',
  'urn gear seal lamp','gear lamp gear urn','chain gear shield chain','lamp chain banner gear',
  'spear gear chain spear','spear seal gear spear','shield tomb gear banner','gear spear shield tomb',
  'chain oar gear chain','fish shield fish lamp','fish urn lamp fish','banner urn fish banner',
  'lamp chain fish seal','chain gear oar gear','fish lamp oar fish','urn lamp seal urn',
  'gear fish chain shield','fish tomb urn fish','oar lamp fish oar','oar gear oar chain',
  'banner lamp banner urn','chain gear oar lamp','oar crown lamp fish','lamp oar banner oar',
  'chain tomb gear spear','book tomb seal tomb','tomb fish tomb urn','fish gear fish seal',
  'gear urn gear tomb','tomb lamp crown tomb','crown spear seal urn','fish seal lamp fish',
  'lamp urn lamp urn','lamp tomb urn lamp','book seal tomb book','seal tomb book seal',
  'seal crown gear book','fish gear seal fish','tomb chain tomb crown','lamp fish shield oar',
  'gear lamp chain fish','oar tomb fish book','lamp fish lamp oar','fish gear fish chain',
  'urn fish tomb oar','oar shield chain oar','oar spear gear oar','lamp oar lamp banner',
  'chain oar lamp chain','gear oar chain gear','crown shield seal crown','banner tomb book urn',
  'book seal chain book','crown shield banner crown','fish lamp tomb fish','tomb crown lamp tomb'
].map(row=>row.split(' '))
const gold=0xffcb7c,bronze=0xc08048,stone=0x939ab2,night=0x292944,bone=0xf3e4c5
const mint=new Color(.19,2.84,1.77),fire=new Color(5.2,1.66,.28)
export const dyes={crown:0xb92446,ferry:0x22688b,burial:0xa1385d,hoist:0xb8542c,well:0x138283,choir:0x803aa5,root:0xb73832,silt:0x286579}
const thread={crown:0xffdabc,ferry:0x24517a,burial:0xffc2ce,hoist:0xffb86c,well:0x146675,choir:0xffcefb,root:0xffc1a4,silt:0x23587c}
export const channels=new Set([29,30,31,32,65,66,67,68,70,72,73,83,87,93,95,96,97,98,99,110])
// Flush basins sit beneath the stone paths. First two numbers are offsets
// from the event cell. Radii are in metres. Troughs have straight sides.
export const pools={
  11:[[0,-.5,32,1.13,true],[0,.5,32,1.13,true]],
  13:[[0,0,8.46,8.46,true]],
  23:[[.5,-1.5,10.25,2.46,true],[0,1.5,6.72,2.33,true]],
  29:[[0,1.5,13.62,7.85]],
  32:[[0,0,8.74,7.29]],
  65:[[-.5,0,1.47,29.3,true],[1.5,1,1.47,24.1,true]],
  66:[[-1.5,-.5,4.26,4.26],[-1.5,1.5,4.26,4.26],[1.5,-.5,3.64,3.64],[1.5,.5,3.64,3.64]],
  67:[[1.5,-.5,3.94,11.863,true],[3.5,-.5,3.94,11.863,true]],
  70:[[1.5,.5,3.09,11.14,true],[6.5,1.5,4.11,4.11]],
  73:[[1.5,.5,3.84,3.84],[-1.5,-1.5,11,2.22,true]],
  83:[[2.5,-.5,11.26,2.831,true],[1.5,.5,3.64,3.64]],
  87:[[0,1.5,8.41,5.47],[-1.5,-2.5,4.47,4.47],[1.5,.5,3.61,3.61]],
  93:[[1.5,-.5,3.71,3.71],[.5,-1.5,3.71,3.71],[1.5,1.5,3.71,3.71],[.5,1.5,3.71,3.71]],
  99:[[-.5,1.5,3.5,3.5],[.5,1.5,3.5,3.5],[.5,-1.5,3.5,3.5]]
}
const sides=[-1,1],q=PI/2

// A shrine occupies only one wall bay. The lateral test rejects any
// obstruction more than 6 m away, so a 16 m column and its two neighbours
// contain every possible blocker. Only the painter owns this index: the
// scene's collision list stays in its original order. Footprints are fixed
// in X; fitted shrines append new ones while the remaining bays are chosen.
export function cryptShrineClearance(feet){
  const columns=new Map()
  let indexed=0
  return (e,dir)=>{
    while(indexed<feet.length){
      const b=feet[indexed++],column=Math.floor(b.x/16)
      let list=columns.get(column)
      if(!list)columns.set(column,list=[])
      list.push(b)
    }
    const x=e.x-sin(dir*q)*1.248,z=e.z+cos(dir*q)*1.248
    const center=Math.floor(x/16)
    for(let d=-1;d<=1;d++){
      const list=columns.get(center+d)
      if(!list)continue
      for(const b of list){
        if(Math.abs(b.layer-e.h)>.01||Math.abs(b.x-x)>6||Math.abs(b.z-z)>6)continue
        const turned=Math.abs(sin(b.angle||0))>.5
        if(Math.abs(b.x-x)<(turned?b.rz:b.rx)+(dir%2?.9:2.86)&&
           Math.abs(b.z-z)<(turned?b.rx:b.rz)+(dir%2?2.86:.9))return false
      }
    }
    return true
  }
}

export function offerings({layout,kit:k,m,cube,drum,plane,ring,disc,put,lanterns}){
  const walls=new Map(),ports=new Map(),fitted=new Map()
  const strips=[]
  for(const s of sides){
    strips.push(plane.clone().scale(1.84,.069,1).translate(0,.529*s,0))
    for(const d of sides)strips.push(plane.clone().scale(.541,.047,1).rotateZ(s*d*.68).translate(s*.992,d*.33,0))
  }
  const braid=join(strips)
  const rods=drum.clone().scale(.125,1,.125)
  const clear=cryptShrineClearance(layout.blocks)
  for(const e of layout.walls){
    if(e.port)ports.set(e.cell.id,e)
    if(e.port||e.open||e.stair)continue
    for(const t of [e.cell,e.other]){
      if(!t||t.step||layout.survey.devices.some(g=>g.trigger===t))continue
      const dir=e.z<t.z?0:e.x>t.x?1:e.z>t.z?2:3
      if(!walls.has(t.id))walls.set(t.id,[[],[],[],[]])
      walls.get(t.id)[dir].push({e,t})
    }
  }
  for(const z of layout.zones.values()){
    const dye=dyes[z.kind],order=orders[z.id]
    const chosen=[]
    const place=(bay,dir,short)=>{
      const {e,t}=bay
      if(!fitted.has(e))fitted.set(e,new Set())
      fitted.get(e).add(t)
      chosen.push(bay)
      shrine(e,dir,order[dir],dye,short)
    }
    for(const [dir,bays] of (walls.get(z.id)||[]).entries()){
      const score=({t})=>Math.hypot(t.i-z.i,t.j-z.j)
      bays.sort((a,b)=>score(a)-score(b))
      for(const bay of bays){
        if(chosen.some(({e})=>Math.hypot(e.x-bay.e.x,e.z-bay.e.z)<14))continue
        if(!clear(bay.e,dir))continue
        place(bay,dir,false)
        break
      }
    }
    aisle(z,thread[z.kind],chosen)
    // At the ends of the longer arcades, add low shelves below the upper
    // lancets. Avoid placing another tall altar in front of a return wall.
    for(const [dir,bays] of (walls.get(z.id)||[]).entries()){
      let count=0
      for(const bay of bays){
        if(chosen.some(({e})=>Math.hypot(e.x-bay.e.x,e.z-bay.e.z)<27))continue
        if(!clear(bay.e,dir))continue
        place(bay,dir,true)
        if(++count===2)break
      }
    }
  }
  return fitted

  function shrine(e,dir,theme,dye,short){
    const yaw=-dir*q,x=e.x+sin(yaw)*1.248,z=e.z+cos(yaw)*1.248
    const emit=front(put,x,e.h,z,yaw)
    const p=(g,mat,a,y,b,w,h,d,c,r=0,rx=0,rz=0)=>{
      if(g===drum&&w<.16){g=rods;w*=8;d*=8}
      emit(g,mat,a,y,b,w,h,d,c,r,rx,rz,Math.max(w,h,d)>2?68:short?33:44)
    }
    const bar=(a,y,b,w,h,d,c=gold,rz=0)=>p(cube,m.bronze,a,y,b,w,h,d,c,0,0,rz)
    Object.assign(layout.block(x,z,2.77,.83,short?5.19:7.12),{angle:yaw,layer:e.h,theme,short})
    if(short){
      p(k.plinth,m.edge,0,0,0,2.764,.293,.811,stone)
      p(cube,m.plain,0,.853,0,5.13,1.136,1.279,theme==='gear'?bronze:night)
      for(const a of [-1,0,1]){
        bar(1.716*a,.898,.648,1.627,.923,.078,bronze)
        p(cube,m.plain,1.716*a,.899,.686,1.531,.811,.062,dye)
        p(k.star,m.bronze,1.716*a,.891,.732,.319,.348,.095,gold)
      }
      bar(0,1.449,0,5.457,.146,1.43)
      for(const s of sides){
        p(k.clusteredPier,m.edge,2.426*s,1.509,-.171,.218,2.166,.217,stone)
        p(k.lampBell,m.bronze,2.426*s,3.961,-.171,.766,.974,.839,gold,0,PI)
        p(k.garnet,m.glow,2.426*s,3.904,-.171,.146,.666,.17,fire)
      }
      if(['spear','oar','pipes'].includes(theme)){
        bar(0,2.287,0,4.876,.11,.254,bronze)
        for(let i=-3;i<=3;i++){
          const h=2.051-.244*Math.abs(i),a=i*.584
          p(drum,theme==='pipes'?m.plain:m.bronze,a,1.505+h/2,.183,.086,h,.086,theme==='pipes'?bone:gold)
          if(theme==='spear')p(k.grilleSpike,m.bronze,a,1.497+h,.183,1.27,1.25,1.341,gold)
          if(theme==='oar')p(k.escutcheon,m.bronze,a,1.216+h,.31,.251,1.071,.141,gold)
          if(theme==='pipes')bar(a,1.403+h,.269,.138,.117,.034,night)
        }
      }else if(theme==='chain'||theme==='gear'){
        bar(0,3.478,0,4.97,.242,.412,bronze)
        for(const s of sides){
          p(k.ratchet,m.bronze,1.063*s,2.716,.156,2.147,2.168,3.121,gold)
          p(drum,m.bronze,1.063*s,2.716,.36,.231,.66,.228,bronze,0,q)
          for(let i=0;i<4;i++)p(k.link,m.bronze,1.944*s,3.144-i*.429,.246,.361,.437,.54,bronze,i%2?.978:0)
        }
      }else if(theme==='book'){
        for(const h of [2.784,4.013]){
          bar(0,h,-.12,4.91,.092,1.013,bronze)
          for(let i=-5;i<=5;i++){
            const h2=.914+.127*cos(i*17+h)
            p(cube,m.plain,i*.369,h-1.216+h2/2,-.091,.331,h2,.784,[dye,night,0x803438][Math.abs(i)%3])
            bar(i*.369,h-.788,.301,.341,.075,.047)
          }
        }
      }else if(['urn','lamp','fish'].includes(theme)){
        for(let i=-2;i<=2;i++){
          const h=3.184-Math.abs(i)*.481,a=i*.831
          p(k.urn,m.bronze,a,1.524,0,1.464,h,1.537,theme==='fish'?0x51aab1:bronze)
          p(k.garnet,m.glow,a,1.509+.552*h,0,.129,.51,.147,theme==='lamp'?fire:mint)
        }
      }else{
        bar(0,3.662,-.21,4.961,.148,.211)
        for(let i=-1;i<=1;i++){
          const a=i*1.391
          p(k.escutcheon,m.bronze,a,1.713,-.039,.683,2.442,.27,gold)
          p(k.escutcheon,m.plain,a,1.837,.029,.599,2.231,.166,i?dye:night)
          if(i)p(k.star,m.bronze,a,3.104,.053,.364,.642,.09,gold)
          else p(k.crownMark,m.bronze,a,2.684,.114,.512,.658,.159,gold)
        }
      }
      lanterns.push(V(x+.631*sin(yaw),e.h+2.504,z+.631*cos(yaw)))
      return
    }
    p(k.plinth,m.edge,0,0,0,2.77,.34,.81,stone)
    p(cube,m.edge,0,.83,0,4.98,1.02,1.22,night)
    for(const y of [.39,1.29])bar(0,y,0,5.23,.11,1.39)
    p(cube,m.edge,0,1.41,0,5.42,.16,1.5,stone)
    const workshop=['gear','chain','spear','oar'].includes(theme)
    p(k.ogive,m.plain,0,1.49,-.49,1.81,5.28,.07,workshop?night:dye)
    p(k.archivolt,m.edge,0,1.49,-.29,1.85,5.38,.33,night)
    p(k.giltRib,m.bronze,0,1.49,-.23,1.85,5.38,.07,gold)
    for(const s of sides){
      bar(s*1.78,.85,.64,.08,.87,.07)
      p(k.star,m.bronze,s*2.09,.86,.66,.28,.44,.09,gold)
      p(k.clusteredPier,m.edge,s*1.95,1.49,-.14,.175,2.92,.18,stone)
      p(k.pinnacle,m.bronze,s*1.95,4.39,-.14,.256,1.88,.24,gold)
      if(workshop){
        bar(2.51*s,3.58,-.25,.23,4.24,.28,bronze)
        p(k.ratchet,m.bronze,2.51*s,5.69,-.09,.94,.94,1.34,gold)
        for(const y of [2.17,4.57])bar(2.51*s,y,-.19,.34,.16,.32)
      }else{
        bar(s*2.48,6.66,-.23,1.34,.084,.102)
        p(k.pennon,m.bronze,s*2.48,2.84,-.25,.561,3.82,.65,gold)
        p(k.pennon,m.plain,s*2.48,3.04,-.19,.51,3.62,.65,dye)
        p(k.star,m.bronze,s*2.48,4.94,-.05,.311,.68,.09,gold)
      }
      for(let j=0;j<3;j++){
        const a=s*(1.86+.27*j),h=[.38,.83,.55][j]
        p(drum,m.plain,a,1.49+h/2,.4,.092,h,.092,bone)
        p(k.garnet,m.glow,a,1.49+h,.4,.079,.26,.079,fire)
      }
    }
    for(const s of sides)lanterns.push(V(x+s*2*cos(yaw)+.66*sin(yaw),e.h+2.29,z-s*2*sin(yaw)+.66*cos(yaw)))
    p(k.crownMark,m.bronze,0,.55,.65,.83,.62,.08,gold)
    if(theme==='spear'||theme==='oar'||theme==='pipes'){
      for(let i=-3;i<=3;i++){
        const h=3.61-Math.abs(i)*.42,a=i*.437
        p(drum,m.bronze,a,1.49+h/2,0,theme==='pipes'?.18:.052,h,theme==='pipes'?.18:.052,theme==='pipes'?bone:bronze)
        if(theme==='oar')p(k.escutcheon,m.plain,a,h+.66,0,.34,1.16,.16,bronze)
        if(theme==='spear')p(k.grilleSpike,m.bronze,a,h+1.46,0,1,.85,1,gold)
        if(theme==='pipes')bar(a,h+1.21,.17,.18,.19,.04,night)
      }
      for(const y of [1.84,2.99])bar(0,y,.18,3.29,.12,.14)
    }else if(theme==='urn'||theme==='lamp'){
      for(const i of [-1,0,1]){
        const a=i*1.18,h=i?1.21:2.29
        p(k.urn,m.bronze,a,1.49,0,h*.77,h,h*.77,theme==='urn'?0x67bdba:bronze)
        p(k.garnet,m.glow,a,1.49+h*.55,0,.23,theme==='lamp'?h:.54,.23,mint)
      }
    }else if(theme==='book'||theme==='tomb'||theme==='banner'){
      bar(0,5.31,-.22,2.68,.09,.14)
      p(k.pennon,m.plain,0,1.59,-.18,1.27,3.71,.92,theme==='banner'?night:bronze)
      p(k.crownMark,m.bronze,0,3.61,-.04,1.04,1.1,.13,gold)
      if(theme==='book'){
        p(cube,m.plain,0,1.53,.12,2.35,.08,1.06,bone)
        for(const s of sides){
          p(drum,m.plain,s*1.12,1.66,.12,.16,1.23,.16,bone,0,q)
          for(let i=0;i<6;i++)bar(s*.51,1.58,i*.13-.19,.72,.012,.032,night)
        }
      }else if(theme==='tomb'){
        p(k.plinth,m.edge,0,1.49,.16,1.59,.84,.52,bone)
        bar(0,2.36,.16,3.31,.12,1.14)
        for(const s of sides)bar(s*.94,1.97,.16,.13,1.06,1.08,bronze)
      }
    }else if(theme==='chain'){
      bar(0,4.83,0,3.52,.22,.34,bronze)
      for(let i=-2;i<=2;i++)for(let j=0;j<6-Math.abs(i);j++)
        p(k.link,m.bronze,i*.65,4.51-j*.51,0,.41,.51,.6,j%2?gold:bronze,j%2?1.08:0)
    }else{
      p(ring,m.bronze,0,3.39,-.13,1.36,1.36,1,gold)
      for(const s of sides)bar(s*1.32,3.39,-.299,.113,.176,.43,bronze)
      if(theme==='gear'){
        for(let i=0;i<8;i++)bar(0,3.39,0,.147,3.18,.18,bronze,i*PI/8)
        p(drum,m.bronze,0,3.39,0,.43,.56,.43,gold,0,q)
      }else if(theme==='fish'){
        p(k.garnet,m.bronze,1.13,3.39,0,.63,2.32,.47,gold,0,0,q)
        p(k.basin,m.edge,0,1.49,.06,1.24,.72,.52,stone)
        p(drum,m.tide,1.05,2.62,.19,.06,1.51,.06,0x358e99)
        p(disc,m.tide,0,2.01,.06,1.29,.57,1,0x237686,0,-q)
        for(const s of sides)bar(-1.1,3.39+s*.27,0,.82,.26,.15,gold,-s*.73)
        p(k.garnet,m.glow,.64,3.36,.36,.09,.19,.09,mint)
      }else{
        if(theme==='shield')p(k.escutcheon,m.plain,0,1.62,0,2.41,3.21,.15,night)
        p(theme==='seal'?k.star:k.crownMark,m.bronze,0,2.68,.12,1.59,1.56,.21,gold)
        p(k.garnet,m.glow,0,2.14,.27,.21,.81,.18,mint)
        if(theme==='crown')for(let i=-2;i<=2;i++){
          p(k.garnet,m.bronze,i*.47,1.49,.38,.22,.58-.09*Math.abs(i),.23,gold)
          p(k.garnet,m.glow,i*.47,1.71,.53,.065,.18,.09,fire)
        }
      }
    }
  }

  // Trace actual walking links back to the event tile. Use a single central
  // entrance on broad open frontages, and stop at the lip of each flight.
  function aisle(room,dye,chosen){
    const root=room.center,prev=new Map([[root,null]]),queue=[root],ends=new Map()
    // Both rooms choose the same crossing even on a thirteen-bay open edge.
    const cost=(t,to)=>Math.hypot(t.i-room.i,t.j-room.j)+
      Math.hypot(to.i-to.zone.i,to.j-to.zone.j)+.00001*(t.i+to.i+t.j+to.j)
    for(const t of queue)for(const {to} of t.links){
      if(to.step||to.id!==room.id){
        const key=to.step||to.id
        if(!ends.has(key)||cost(t,to)<cost(...ends.get(key)))ends.set(key,[t,to])
      }else if(!prev.has(to)){
        prev.set(to,t)
        queue.push(to)
      }
    }
    for(const {e,t} of chosen)ends.set(e,[t,e])
    const portal=ports.get(room.id)
    if(portal)ends.set(portal,[portal.cell,portal])
    const routes=new Map()
    const cool=['well','silt','ferry'].includes(room.kind)
    const cloth=cool?m.floor:m.carpet
    const drain=channels.has(room.id)
    const axis=Math.abs(sin(layout.survey.views[room.id][0]))>.7
    function arm(t,to){
      if(!routes.has(t))routes.set(t,new Set())
      routes.get(t).add(Math.atan2(to.x-t.x,to.z-t.z))
    }
    // Extend the processional runner beyond an offset doorway, stopping
    // before the apron at the last solid bay. Keep separate wings distinct.
    for(const sign of sides){
      let t=root
      for(;;){
        const next=t.links.find(({to})=>!to.step&&to.id===room.id&&
          to.i===t.i+(axis?sign:0)&&to.j===t.j+(axis?0:sign))
        if(!next)break
        arm(t,next.to);arm(next.to,t)
        t=next.to
      }
    }
    for(let [t,to] of ends.values()){
      arm(t,to)
      while(prev.get(t)){
        const parent=prev.get(t)
        arm(t,parent)
        arm(parent,t)
        t=parent
      }
    }
    for(const [t,turns] of routes){
      const {x,z,h}=t
      const grating=drain&&t.i===room.i
      const w=room.kind==='crown'?2.36:1.77
      if(grating){
        for(const s of sides)put(plane,cloth,x+s*(w+.51)/2,h+.011,z,w-.51,7.6,1,dye,0,-q,0,82)
      }else put(plane,cloth,x,h+.011,z,2*w,2*w,1,dye,0,-q,0,82)
      for(const r of turns){
        const a=sin(r),b=cos(r),d=(3.8+w)/2
        if(!grating||Math.abs(a)>.5)put(plane,cloth,x+a*d,h+.011,z+b*d,2*w,3.8-w,1,dye,r,-q,0,82)
        for(const s of sides){
          const u=x+a*d+s*b*(w-.17),v=z+b*d-s*a*(w-.17)
          put(plane,m.bronze,u,h+.019,v,.089,3.8-w,1,gold,r,-q,0,57)
          put(plane,m.bronze,u-s*b*.19,h+.021,v+s*a*.19,.044,3.8-w,1,bronze,r,-q,0,37)
        }
      }
      for(const r of [0,q,PI,-q])if(!turns.has(r)&&(!grating||Math.abs(sin(r))>.5)){
        const a=sin(r),b=cos(r)
        put(plane,m.bronze,x+a*(w-.17),h+.019,z+b*(w-.17),2*w,.092,1,gold,r,-q,0,57)
        put(k.star,m.bronze,x+a*(w-.17),h+.025,z+b*(w-.17),.22,.14,.05,gold,r,-q,0,36)
      }
      if(!grating){
        if(t===root&&room.id===50){
          // The rivet pit cover is level with the path. The grid still
          // crosses this working floor, unlike the open well to the east.
          put(disc,m.plain,x,h+.026,z,3.187,3.187,1,0x0b1526,0,-q,0,72)
          for(const r of [2.813,3.217])put(ring,m.bronze,x,h+.029,z,r,r,.518,gold,0,-q,0,67)
          for(let i=-6;i<=6;i++){
            const a=.42*i
            put(cube,m.edge,x+a,h+.046,z,.188,.051,2*Math.sqrt(7.91-a*a),stone,0,0,0,52)
          }
          for(let i=0;i<24;i++){
            const r=i*PI/12
            put(drum,m.bronze,x+sin(r)*3.017,h+.061,z+cos(r)*3.017,.151,.092,.151,gold,r,0,0,46)
          }
          for(const s of sides)put(cube,m.bronze,x,h+.074,z+s*.946,5.434,.048,.148,bronze,0,0,0,56)
        }else if(t===root||turns.size>2){
          const size=t===root?3.16:1.62
          put(disc,m.seal,x,h+.023,z,size,size,1,0xffe1a1,0,-q,0,81)
          put(ring,m.bronze,x,h+.027,z,size,size,.33,gold,0,-q,0,64)
          if(t===root)for(const r of [0,q,PI,-q])
            put(k.star,m.bronze,x+sin(r)*2.466,h+.042,z+cos(r)*2.466,.266,.438,.061,gold,r,-q,0,54)
        }else if(turns.size===2){
          const dir=[...turns]
          const straight=cos(dir[0]-dir[1])<-.99
          if(straight)put(braid,m.bronze,x,h+.023,z,1,1,1,bronze,dir[0],-q,0,44)
          else put(disc,m.plain,x,h+.018,z,1.157,1.157,1,night,0,-q,0,44)
          put(k.star,m.bronze,x,h+.027,z,.517,.82,.056,gold,dir[0],-q,0,51)
        }
      }
    }
    for(const [a,b,rx,rz,trough] of pools[room.id]||[]){
      const x=room.x+7.6*a,z=room.z-7.6*b,h=room.h
      const tint=room.id===93?0xb6c4ce:room.id===13?0x409d87:0x125469
      put(trough?plane:disc,m.tide,x,h+.004,z,trough?2*rx:rx,trough?2*rz:rz,1,tint,0,-q,0,95)
      if(trough)for(const s of sides){
        put(plane,m.bronze,x+s*rx,h+.007,z,.184,2*rz+.175,1,gold,0,-q,0,91)
        put(plane,m.bronze,x,h+.007,z+s*rz,2*rx,.184,1,gold,0,-q,0,91)
      }else put(ring,m.bronze,x,h+.007,z,rx,rz,.069,gold,0,-q,0,87)
      for(const r of [0,q,PI,-q]){
        put(k.star,m.bronze,x+sin(r)*rx,h+.008,z+cos(r)*rz,.364,.683,.04,gold,r,-q,0,56)
      }
    }
  }
}
