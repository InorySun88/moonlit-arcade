import {Color} from './vendor/three.js'
import {PI,sin,cos,V,join} from './geometry.js'
import {front} from './outer-gate.js'
import {arrangements} from './foundry-arrangements.js'
import {buildCentres} from './foundry-centres.js'
import {buildStock} from './foundry-stock.js'

const gold=0xffc573,iron=0x393345,oak=0x743f2c,steel=0xced5e3,q=PI/2
const fire=new Color(4.2,1.37,.17),aqua=new Color(.24,1.85,2.45)
const sides=[-1,1]
const shrines='钟灯星针帆'
// Recesses opposite the apparatus or on the long return of the gallery.
// Columns give local bay, face and the emblem let into the stonework.
const niches={
  9:[[-7,14,3,'wheel']],13:[[-19,10,1,'lock'],[-20,11,1,'wheel']],
  48:[[-12,20,3,'chime']],49:[[-4,20,3,'hearth']],51:[[17,32,3,'wheel'],[17,33,3,'chime']],
  54:[[25,0,3,'hearth'],[25,-3,3,'hearth']],58:[[32,7,0,'hearth']],
  67:[[-18,46,0,'shell']],73:[[4,17,2,'lock'],[5,17,2,'shell']],
  84:[[-9,56,0,'wheel'],[-10,56,0,'shell']],95:[[-16,34,1,'lock']]
}

export function furnish(parts,height){
  const {layout,kit:k,put,m,cube,plane,drum,ring,disc,lanterns}=parts
  const metal=m.bronze,centre=buildCentres(parts),stock=buildStock(parts)
  const slots=join(Array.from({length:13},(_,i)=>plane.clone().scale(.291,.24,1).translate((i-6)*.364,0,0)))
  for(const room of layout.zones.values()){
    const {id,h,kind}=room,cold=id===2||id===39||id>=58
    const copper=cold?0x489d93:0xc67741
    const cloth=kind==='roof'?0x472153:cold?0x174a65:kind==='mould'?0x913420:0x941d34
    const glow=cold?aqua:fire
    aisles(parts,room,cloth,copper)
    elevations(parts,room,height,cloth,copper,glow)
    for(const entry of room.stations){
      const {workshop:item,x,z,angle:r,rx,rz}=entry
      const stamp=front(put,x,h,z,r)
      // Mortise the feet into a stone or bronze bed below the aisle inlay.
      // A recess spans the width of its bay. Freestanding stock has a smaller shoe.
      if(entry!==room.stations[0]){
        const w=rx+(entry.stock?.39:.48),d=rz+(entry.stock?.34:.53)
        stamp(plane,metal,0,.003,0,2*w,2*d,1,copper,0,-q,0,49)
        stamp(plane,m.edge,0,.005,0,2*w-.19,2*d-.19,1,cold?0x42657b:0x695569,0,-q,0,50)
        for(const s of sides)stamp(k.star,metal,s*(w-.29),.012,d-.27,.147,.172,.071,gold,0,-q,0,27)
        if(!entry.stock){
          stamp(plane,metal,0,.005,1.7,4.78,.28,1,copper,0,-q,0,43)
          stamp(slots,m.edge,0,.006,1.7,1,1,1,iron,0,-q,0,36)
        }
      }
      if(entry.stock){
        stock(stamp,entry,room,cloth,copper,glow)
        continue
      }
      if(entry===room.stations[0]){
        centre(id,stamp,glow,copper,cloth)
        for(const s of sides)lanterns.push(V(x+sin(r)*2+s*cos(r)*1.58,h+2.13,z+cos(r)*2-s*sin(r)*1.58))
        continue
      }
      const p=(g,mat,u,y,v,w,a,d,c,ry=0,rx=0,rz=0)=>
        stamp(g,mat,u,y,v,w,a,d,c,ry,rx,rz,Math.max(w,a,d)<.47?27:51)
      const bar=(u,y,v,w,a,d,c=gold,rz=0)=>p(cube,metal,u,y,v,w,a,d,c,0,0,rz)
      const hoop=(u,y,v,r,c=gold)=>p(ring,metal,u,y,v,r,r,2,c)
      const rod=(u,y,v,r,a,c)=>p(drum,metal,u,y,v,r,a,r,c)
      const gem=(u,y,v,w,a)=>p(k.garnet,m.glow,u,y,v,w,a,w,glow)
      const lamp=(u,y)=>{
        rod(u,y,.42,.23,.14,iron)
        gem(u,y+.06,.42,.16,.59)
        rod(u,y+.65,.42,.19,.12,gold)
        for(const s of sides)rod(u+s*.14,y+.3,.42,.023,.62,copper)
      }
      if('帷灯炉阀钟'.includes(item))lanterns.push(V(x+sin(r)*1.17,h+2.66,z+cos(r)*1.17))
      if(item==='帷'){
        const w=1.48
        for(const s of sides){
          p(k.abacus,m.edge,s*1.85,0,0,.37,.54,.41,iron)
          rod(s*1.85,3.1,0,.086,5.94,copper)
          p(k.pinnacle,metal,s*1.85,5.73,0,.17,.87,.18,gold)
          rod(s*1.85,.88,.42,.087,1.32,copper)
          bar(s*1.85,.55,.26,.159,.148,.54,gold)
          lamp(s*1.85,1.54)
        }
        bar(0,5.86,0,4.32,.11,.14)
        p(k.pennon,metal,0,.76,0,w,5.13,.5,gold)
        p(k.pennon,m.plain,0,.91,.034,w-.065,4.98,.5,cloth)
        p(k.escutcheon,metal,0,2.72,.09,.89,1.96,.1,copper)
        p(k.escutcheon,m.plain,0,2.86,.13,.8,1.74,.07,iron)
        p(cold?k.moon:k.sun,metal,0,3.79,.18,.63,.71,.26,gold)
        for(const u of [-.96,0,.96])p(k.star,metal,u,5.25,.058,.132,.22,.29,gold)
        continue
      }
      const canopy='钟帆星针索衡灯'.includes(item)
      const top=canopy?4.63:3.6
      const hearth=item==='炉'||item==='砂'
      const machine='轮索阀管'.includes(item)
      const shrine=shrines.includes(item)
      const shelves='陶锭钳尺柜'.includes(item)
      if(shrine){
        p(k.plinth,m.edge,0,0,0,2.17,.29,.89,iron)
        p(k.plinth,metal,0,.29,0,1.94,.13,.77,copper)
        p(k.pennon,m.plain,0,1.15,-.68,1.63,3.5,.48,cloth)
        p(k.giltRib,metal,0,3.91,-.52,1.84,2.33,.16,gold)
        p(k.star,metal,0,5.04,-.41,.41,.78,.32,gold)
        for(const s of sides){
          p(k.clusteredPier,m.edge,s*1.87,0,-.5,.27,4.32,.28,steel)
          p(k.pinnacle,metal,s*1.87,4.24,-.5,.24,1.3,.24,gold)
          rod(s*1.86,.7,.42,.17,1.4,copper)
        }
        bar(0,top,-.47,3.92,.16,.49,copper)
        bar(0,5.02,-.46,.073,.83,.138,gold)
        if(item==='帆')bar(0,top,-.18,3.62,.12,.24)
        for(let j=-2;j<=2;j++){
          const a=.3+.13*Math.abs(j)
          rod(.43*j,.42+a/2,.46,.094,a,steel)
          gem(.43*j,.42+a,.46,.064,.19)
        }
      }else if(machine){
        bar(0,.14,0,4.31,.28,1.79,iron)
        for(const s of sides){
          const u=s*1.81
          rod(u,.77,0,.31,1.28,copper)
          for(const y of [.31,1.28])rod(u,y,0,.38,.16,gold)
          if(item==='索'||item==='管')bar(u,top/2,-.44,.22,top,.22,iron)
        }
        if(item==='索'||item==='管')bar(0,top,-.25,4.1,.19,.65,copper)
        p(drum,metal,0,.84,0,.42,3.56,.42,copper,0,0,q)
        for(const u of [-1.25,-.96,.96,1.25])p(drum,metal,u,.84,0,.5,.12,.5,gold,0,0,q)
        rod(0,1.46,0,.19,1.7,iron)
      }else if(hearth){
        p(k.plinth,m.edge,0,0,0,2.18,1.28,.91,iron)
        for(const y of [.15,1.28])bar(0,y,0,4.4,.14,1.85,copper)
        for(let j=-5;j<=5;j++){
          bar(j*.32,.73,.903,.21,.67,.048,oak)
          if(item==='炉')gem(j*.32,.46,.93,.063,.53)
        }
        for(const s of sides)rod(1.86*s,1.35,.42,.21,.17,gold)
      }else{
        for(const s of sides){
          const u=s*1.94
          bar(u,top/2,-.54,.23,top,.28,iron)
          for(const y of [.42,1.16,top-.14])bar(u,y,-.54,.32,.16,.37,copper)
          bar(u,.63,.62,.19,1.3,.19,oak)
        }
        bar(0,1.22,0,4.37,.22,1.73,oak)
        bar(0,1.29,.86,4.34,.05,.06)
        bar(0,top,-.54,4.21,.19,.34,copper)
        if(item==='钳'||item==='尺')bar(0,3.55,-.24,3.44,.13,.63,copper)
        for(let j=-1;j<=1;j++){
          bar(1.19*j,.65,0,1.14,.91,1.37,oak)
          for(const y of [.29,.97])bar(1.19*j,y,0,1.15,.083,1.42,copper)
          hoop(1.19*j,.65,.73,.12)
        }
        if(shelves)for(let j=-3;j<=3;j++)bar(j*.48,2.45,-.68,.46,2.3,.12,oak)
      }
      if(!machine)lamp(-1.86,1.42)
      if(item==='稿'){
        // Chalk plan on a sloping oak easel and a pair of rolled mould drawings.
        for(const s of sides)bar(s*1.43,2.45,-.23,.12,2.3,.49,copper)
        bar(0,2.52,-.18,2.98,1.72,.13,oak)
        p(cube,m.plain,0,2.52,-.097,2.76,1.54,.046,0xeac991)
        hoop(-.42,2.52,-.036,.57,iron)
        for(let n=0;n<4;n++)bar(-.42,2.52,-.02,.034,1.25,.025,iron,n*PI/4)
        for(let n=0;n<6;n++)bar(.75,3.02-n*.19,-.034,n===5?.53:.82,.032,.021,iron)
        for(const s of sides){
          p(drum,m.plain,.81*s,1.47,.37,.125,1.36,.125,0xedd4a7,0,0,q)
          p(drum,metal,.81*s,1.47,.37,.132,.157,.132,copper,0,0,q)
        }
      }else if(item==='柜'){
        for(const y of [1.69,2.4,3.11])for(const u of [-1.13,0,1.13]){
          bar(u,y,-.12,1.08,.65,1.13,oak)
          bar(u,y,.46,.94,.51,.04,iron)
          bar(u,y,.51,.39,.19,.06,gold)
          hoop(u,y-.12,.59,.104,copper)
        }
      }else if(item==='钟'||item==='灯'){
        for(const i of [-1,0,1]){
          const y=i?2.83:1.97,u=i*1.21,size=i?.59:1
          bar(u,top,-.23,.16,.15,.59)
          rod(u,(y+top)/2,0,.048,top-y,gold)
          if(item==='钟'){
            p(k.lampBell,metal,u,y,0,2.25*size,5.6*size,2.25*size,copper)
            p(ring,metal,u,y+.13,0,.79*size,.79*size,2,gold,0,q)
            gem(u,y-.29,0,.13,.4)
          }else{
            rod(u,y,0,.46,.18,copper)
            gem(u,y+.1,0,.39,.92)
            p(k.lampBell,metal,u,y+.94,0,1.39,1.21,1.39,gold)
            for(const s of sides)rod(u+s*.36,y+.47,0,.04,.97,gold)
          }
        }
      }else if('轮星针阀'.includes(item)){
        const y=top/2+.57,radius=canopy?1.34:.95
        hoop(0,y,0,radius)
        if(item==='星'||item==='针'){
          rod(0,.99,0,.117,1.16,copper)
          p(ring,metal,0,y,.09,.68,1.32,1.5,copper,0,.21,.67)
          p(k.moon,metal,0,y,.2,.59,.59,.9,gold)
          if(item==='针')bar(0,y,.32,.13,3.47,.15,steel,-.91)
          else for(let j=0;j<7;j++)gem(1.33*sin(j*PI*2/7),y+1.33*cos(j*PI*2/7),.14,.116,.2)
        }else{
          if(item==='轮')p(k.ratchet,metal,0,y,0,2.27,2.27,2.4,gold)
          for(let j=0;j<4;j++)bar(0,y,.08,.094,1.93,.11,copper,j*PI/4)
          p(drum,metal,0,y,0,.26,1.23,.26,gold,0,q)
          gem(0,y-.16,.64,.15,.32)
          for(const s of sides)rod(s*1.45,2.37,0,.18,2.1,copper)
        }
      }else if(item==='衡'){
        rod(0,2.84,0,.091,3,gold)
        bar(0,top-.13,-.31,.23,.32,.71,copper)
        rod(0,top-.28,0,.13,.4,copper)
        bar(0,3.73,0,3.25,.13,.16,gold,.12)
        for(const s of sides){
          for(const d of sides)bar(s*1.32+d*.26,3+s*.16,0,.047,1.53,.06,steel,d*.35)
          p(k.basin,metal,s*1.32,2+s*.16,0,.59,.34,.59,copper)
        }
      }else if(item==='索'){
        for(const s of sides){
          bar(1.46*s,2,0,.23,1.44,.44,iron)
          p(drum,metal,s*1.3,2.6,0,.89,.15,.89,gold,0,0,q)
          rod(1.49*s,3.6,0,.068,2.01,iron)
          for(let j=0;j<5;j++)p(k.link,metal,1.49*s,2.85+j*.39,0,.29,.34,.29,gold,j*q)
        }
        for(let i=-6;i<=6;i++)p(drum,m.plain,i*.18,2.6,0,.71,.16,.71,0xc39362,0,0,q)
      }else if(item==='帆'){
        for(const s of sides){
          p(k.pennon,m.plain,s*.91,1.67,-.13,.74,2.98,.6,copper)
          p(k.moon,metal,s*.91,3.14,0,.5,.56,1,gold,0,0,s*.75)
          rod(s*1.18,.92,.42,.14,1,gold)
          lamp(s*1.18,1.42)
        }
      }else if('钳管尺'.includes(item)){
        for(let i=-3;i<=3;i++){
          const u=i*.47,a=1.34+.22*(item==='管'?3-Math.abs(i):i+3)/1.5
          rod(u,3.53-a/2,0,item==='管'?.18:.056,a,item==='管'?copper:steel)
          if(item==='管'){
            for(const y of [3.31,3.68-a])rod(u,y,0,.21,.11,gold)
          }else if(item==='钳')bar(u,3.59-a,0,.39,.2,.34,i%2?steel:iron)
          else for(let j=0;j<4;j++)bar(u,3.33-j*.29,.08,j?.19:.34,.051,.09)
        }
        bar(.36,1.42,.5,1.65,.13,.14,oak)
        bar(1.15,1.51,.5,.32,.35,.63,steel)
      }else if(item==='炉'||item==='砂'){
        for(const s of sides){
          p(k.basin,metal,s*.8,1.33,0,.75,.91,.75,iron)
          p(disc,item==='炉'?m.glow:m.plain,s*.8,2.16,0,.72,.72,1,item==='炉'?fire:0xc49c73,0,-q)
          for(const y of [1.49,2.14])p(ring,metal,s*.8,y,0,.78,.78,1.87,gold,0,q)
          bar(s*.8,2.63,0,.11,1.11,.11,steel,s*.41)
        }
      }else{
        bar(0,2.41,-.13,3.71,.14,1.32,oak)
        for(const y of [1.34,2.49])for(let i=-1;i<=1;i++){
          if(item==='陶'){
            p(k.urn,m.plain,i,y,0,1.53,1.62,1.53,y>2?0xe4a671:0xa35338)
            rod(i,y+.84,0,.27,.07,gold)
          }else for(let j=0;j<3-Math.abs(i);j++)
            bar(i,y+.14+j*.28,0,.91,.26,.75,j%2?gold:steel)
        }
      }
      if(!machine)lamp(1.86,1.42)
      else for(const s of sides)gem(s*1.81,.48,.32,.089,.52)
    }
  }
}
// Trace from each threshold along level cells to the room's actual centre.
// Never paint a stair tread or cross a sealed wall. The existing grates,
// encounter seals and animated channels sit above the inlay.
function aisles({layout,kit:k,put,m,plane,cube},room,cloth,copper){
  if(room.kind==='hall')return
  const {id,center,h,kind}=room
  const paths=new Map(),from=new Map([[center,null]])
  const mark=(t,to)=>{
    if(!paths.has(t))paths.set(t,new Set())
    paths.get(t).add(to)
  }
  for(const [t] of from){
    for(const {to} of t.links){
      if(to.id===id&&!to.step){
        if(!from.has(to))from.set(to,t)
        continue
      }
      mark(t,to)
      for(let b=t,a=from.get(t);a;b=a,a=from.get(a)){
        mark(b,a);mark(a,b)
      }
    }
  }
  const clothRoad=['counter','mould','hammer'].includes(kind)||room.type==='祭坛'||room.type==='休息'
  const velvet=clothRoad&&kind!=='flume'&&kind!=='sluice'&&kind!=='roof'
  const edge=clothRoad?gold:copper
  const mat=velvet?m.carpet:clothRoad?m.plain:m.floor
  const tint=velvet?(kind==='mould'?0xffb07a:0xed8899):clothRoad?cloth:kind==='roof'?0x81769c:0x507780
  for(const [t,to] of paths){
    const {x,z}=t
    const disc=(id===27||id===38)&&Math.hypot(center.x-x,center.z-z)<11
    if(disc)continue
    const exits=[...to]
    const branch=(u,v)=>exits.some(a=>Math.sign(a.x-x)===u&&Math.sign(a.z-z)===v)
    const flat=(a,b,w,d)=>put(plane,mat,a,h+.007,b,w,d,1,tint,0,-q,0,69)
    const trim=(a,b,w,d)=>put(cube,m.bronze,a,h+.013,b,w,.009,d,edge,0,0,0,57)
    const seal=t===center&&['休息','宝箱','祭坛'].includes(room.type)||
      t.sides.some(e=>e.port)||layout.survey.devices.some(g=>g.trigger===t)
    if(!seal)flat(x,z,3.5,3.5)
    const end=seal?2.14:1.75,half=(3.8+end)/2,len=3.8-end
    for(const s of sides){
      if(branch(s,0)){
        flat(x+s*half,z,len,3.5)
        for(const d of sides){
          trim(x+s*half,z+d*1.7,len,.073)
          trim(x+s*half,z+d*1.54,len,.032)
        }
      }else if(!seal)trim(x+s*1.7,z,.087,3.5)
      if(branch(0,s)){
        flat(x,z+s*half,3.5,len)
        for(const d of sides){
          trim(x+d*1.7,z+s*half,.073,len)
          trim(x+d*1.54,z+s*half,.032,len)
        }
      }else if(!seal)trim(x,z+s*1.7,3.5,.087)
    }
    if(t===center||seal)continue
    const crossroads=to.size!==2||exits[0].i!==exits[1].i&&exits[0].j!==exits[1].j
    if(crossroads||t.sides.some(e=>e.door)){
      put(plane,m.bronze,x,h+.013,z,1.44,1.44,1,edge,PI/4,-q,0,42)
      put(plane,mat,x,h+.017,z,1.24,1.24,1,tint,PI/4,-q,0,42)
      put(k.star,m.bronze,x,h+.02,z,.57,.58,.1,gold,0,-q,0,41)
    }
  }
}

// Treat each side independently. A shared wall can carry the kiln's tool
// rail on the hot side and a set of standpipes on the water side.
function elevations({layout,kit:k,put,m,cube,drum,ring,disc,lanterns},room,height,cloth,copper,glow){
  const {id,kind,h,center}=room
  const metal=m.bronze,H=height(center),wet=kind==='flume'||kind==='sluice'
  const stations=arrangements[id]
  const shop=kind==='counter'||kind==='hammer'
  const painted=kind==='mould'||kind==='kiln'
  const border=wet?0x63b9b9:gold
  for(const t of room.cells){
    if(t.step)continue
    for(const e of t.sides){
      if(e.stair||e.open==='well')continue
      const r=e.angle+(e.cell===t?PI:0),p=front(put,e.x,h,e.z,r)
      const cadence=Math.abs(t.i+t.j+id)
      if(e.door||e.port){
        if(e.port)continue
        // Flank the existing moving grate without touching its swept volume.
        for(const s of sides){
          p(cube,metal,3.18*s,3.54,.734,.29,3.64,.16,copper,0,0,0,73)
          p(k.escutcheon,metal,3.18*s,3.42,.921,.43,1.27,.28,iron,0,0,0,53)
          p(k.star,m.glow,3.18*s,4.13,.952,.197,.36,.23,e.gate?fire:glow,0,0,0,61)
          p(cube,metal,3.18*s,3.12,.81,.75,.17,.58,gold,0,0,0,51)
          if(!H)p(k.pinnacle,m.edge,3.19*s,11.84,.02,.73,3.44,.71,steel,0,0,0,91)
        }
        if(H&&H<11)continue
        p(k.escutcheon,metal,0,8.36,.41,1.09,2.21,.13,iron,0,0,0,78)
        p(e.gate?k.ratchet:wet?k.moon:k.sun,metal,0,9.67,.48,e.gate?2.76:.61,e.gate?2.76:.72,.72,gold,0,0,0,65)
        for(const s of sides)p(s>0?k.pinion:k.leftPinion,metal,.38*s,8.76,.46,1.47,1.38,.28,copper,0,0,0,64)
        continue
      }
      p(cube,metal,0,.013,1.07,7.59,.019,.07,border,0,0,0,39)
      if(e.open==='roof'){
        // Run open tracery between parapet finials. Walks 27 and 38 retain
        // their west and north outlooks to the keep and the needle.
        if(Math.abs(t.i)===7&&t.j>=0&&t.j<=16&&t.i*e.nx<0)continue
        if((id===27&&e.nx<0)||(id===38&&e.nz<0)||cadence%3===1)continue
        for(const s of sides){
          p(k.clusteredPier,m.edge,s*3.36,1.08,0,.273,5.23,.272,steel,0,0,0,104)
          p(k.pinnacle,m.edge,s*3.36,6.25,0,.42,2.21,.42,steel,0,0,0,105)
          p(k.abacus,metal,s*3.36,5.89,0,.4,.43,.423,copper,0,0,0,69)
          p(k.garnet,m.glow,s*3.36,2.76,.26,.144,1.01,.19,glow,0,0,0,78)
        }
        p(k.archivolt,m.edge,0,2.13,.137,3.36,6.13,.35,steel,0,0,0,104)
        p(k.giltRib,metal,0,2.14,.21,3.34,6.12,.169,gold,0,0,0,85)
        p(k.pinnacle,metal,0,8.27,0,.19,1.56,.23,gold,0,0,0,85)
        if(cadence%2===0){
          p(cube,metal,0,6.96,0,.095,2.39,.093,copper,0,0,0,85)
          p(k.lampBell,metal,0,5.46,0,1.82,2.63,1.81,gold,0,0,0,77)
          p(k.garnet,m.glow,0,4.65,0,.347,1.32,.38,glow,0,0,0,68)
        }
        continue
      }
      // Sconces belong to the piers, not the painted glass. Keep the stem
      // and the cap visible for at least as long as the luminous glass.
      if(cadence%3!==1||kind==='hall'){
        const u=2.85,y=kind==='hall'?4.13:3.06
        p(cube,metal,u,y,.598,.26,1.79,.64,iron,0,0,0,71)
        p(cube,metal,u,y-.38,.82,.19,.18,.89,copper,0,0,0,71)
        p(k.lampBell,metal,u,y-.53,1.02,1.17,1.11,1.17,copper,0,0,0,71)
        p(k.garnet,m.glow,u,y-.32,1.02,.194,.879,.244,glow,0,0,0,63)
        p(drum,metal,u,y+.574,1.02,.293,.129,.293,gold,0,0,0,68)
        p(k.pinnacle,metal,u,y+.61,1.03,.213,.65,.21,gold,0,0,0,58)
        lanterns.push(V(e.x+u*cos(r)+1.34*sin(r),h+y,e.z+1.34*cos(r)-u*sin(r)))
      }
      if(!H)continue
      if(H>10&&kind!=='hall'){
        const y=H*.742
        p(cube,metal,0,y,.591,7.612,.26,.37,copper,0,0,0,71)
        p(cube,metal,0,y-.21,.739,7.608,.108,.166,gold,0,0,0,61)
        if(cadence%2===1){
          p(k.giltRib,metal,0,1.43,.575,2.96,H-2.01,.16,copper,0,0,0,66)
          p(k.star,metal,0,y-.31,.832,.321,.598,.23,gold,0,0,0,63)
        }
      }
      const station=stations.find(([,i,j,a])=>Math.round(i)===t.i&&Math.round(j)===t.j&&
        Number.isInteger(i)!==Number.isInteger(j)&&Math.abs(cos(r-a*q)-1)<.01)
      const stained=kind==='hall'||(e.cell.i+e.cell.j+e.cell.id)%3===0
      if(station){
        if(H<10)continue
        const mark=station[0]
        const y=kind==='hall'?8.64:shrines.includes(mark)?8.16:7.54
        const clock='轮阀索衡尺星针'.includes(mark)
        // The upper frame remains readable over the furniture from across a bay.
        p(cube,metal,0,y-1.16,.86,4.49,.15,.37,copper,0,0,0,55)
        for(const s of sides){
          p(cube,metal,1.28*s,y-.42,.83,.155,2.87,.19,gold,0,0,s*.99,50)
          p(k.pennon,m.plain,s*2.41,y-3.97,.78,.39,3.18,.49,cloth,0,0,0,51)
          p(k.sun,metal,s*2.41,y-2.14,.85,.23,.43,.31,gold,0,0,0,42)
          p(cube,metal,2.41*s,y-.78,.68,1.16,.099,.38,gold,0,0,0,49)
        }
        p(k.escutcheon,metal,0,y-1.57,.98,.86,1.97,.23,iron,0,0,0,59)
        p(clock?k.ratchet:wet?k.moon:k.sun,metal,0,y-.48,1,clock?1.48:.59,clock?1.48:.68,.32,gold,0,0,0,44)
        p(k.garnet,m.glow,0,y-1.61,1.09,.108,.4,.14,glow,0,0,0,52)
        continue
      }
      const niche=niches[id]?.find(([i,j,face])=>i===t.i&&j===t.j&&cos(r-face*q)>.99)?.[3]
      if(niche){
        // The iron back and the lower sill have no legs on the walkable floor.
        const y=H<10?3.13:4.33
        p(k.ogive,m.plain,0,1.33,.513,2.49,1.37*y,.167,iron,0,0,0,72)
        p(k.giltRib,metal,0,1.33,.544,2.51,1.38*y,.162,copper,0,0,0,75)
        p(cube,metal,0,1.46,.48,5.37,.29,.52,gold,0,0,0,61)
        for(const s of sides){
          const x=s*1.88
          p(cube,metal,x,1.97,.55,.33,.91,.27,copper,0,0,0,55)
          p(k.garnet,m.glow,x,2.4,.63,.166,.85,.164,glow,0,0,0,61)
          p(k.lampBell,metal,x,3.21,.58,.84,1.41,.86,gold,0,0,0,62)
          p(cube,metal,x,3.83,.5,.079,.81,.45,copper,0,0,0,47)
        }
        if(niche==='hearth'){
          p(k.ogive,m.glow,0,1.53,.56,1.23,y-.67,.093,glow,0,0,0,60)
          for(let j=-3;j<=3;j++){
            const h=y-.74-.24*Math.abs(j)
            p(cube,metal,.332*j,1.52+h/2,.613,.136,h,.143,iron,0,0,0,64)
          }
          p(cube,metal,0,2.18,.68,2.51,.22,.121,copper,0,0,0,57)
        }else if(niche==='chime'){
          for(let j=-1;j<=1;j++){
            const h=y-.86+Math.abs(j)*.61
            p(cube,metal,j*1.16,h+.89,.631,.147,1.86,.137,gold,0,0,0,61)
            p(cube,metal,j*1.16,h+1.82,.49,.47,.17,.52,copper,0,0,0,61)
            p(k.lampBell,metal,j*1.16,h,.66,1.54,3.68,.76,copper,0,0,0,57)
            p(k.star,m.glow,j*1.16,h-.22,.679,.137,.27,.147,glow,0,0,0,53)
          }
        }else{
          p(k.dialRim,metal,0,y,.598,1.49,1.49,.67,gold,0,0,0,77)
          p(k.dialRim,m.glow,0,y,.574,1.29,1.29,.58,glow,0,0,0,64)
          if(niche==='wheel')p(k.ratchet,metal,0,y,.686,2.66,2.66,1.05,copper,0,0,0,76)
          else if(niche==='shell')p(k.moon,metal,0,y,.594,.91,.964,.76,steel,0,0,0,63)
          else{
            p(k.escutcheon,metal,0,y-1,.64,.78,1.99,.22,gold,0,0,0,66)
            p(disc,m.plain,0,y+.241,.693,.294,.294,1,iron,0,0,0,61)
            p(cube,m.plain,0,y-.131,.69,.25,.687,.072,iron,0,0,0,63)
          }
        }
        lanterns.push(V(e.x+1.51*sin(r),h+2.84,e.z+1.51*cos(r)))
        continue
      }
      if(stained||Math.abs(t.i+t.j)%2||H<10)continue
      if(wet){
        for(const s of sides){
          p(drum,metal,1.87*s,4.83,.43,.164,7.18,.164,copper,0,0,0,52)
          for(const y of [1.41,5.3,8.33])p(drum,metal,1.87*s,y,.43,.216,.168,.216,gold,0,0,0,36)
          p(k.garnet,m.glow,1.87*s,2.23,.61,.095,1.26,.103,glow,0,0,0,41)
        }
        p(drum,metal,0,8.38,.43,.164,3.84,.164,copper,0,0,q,51)
        p(k.giltRib,metal,0,1.39,.38,1.71,6.57,.162,gold,0,0,0,60)
      }else{
        p(k.pennon,m.plain,0,2.29,.44,1.37,5.92,.71,cloth,0,0,0,52)
        p(cube,metal,0,8.21,.46,3.17,.118,.24,gold,0,0,0,56)
        p(ring,metal,0,5.77,.49,1.01,1.01,.82,gold,0,0,0,45)
        p(shop?k.ratchet:painted?k.sun:k.moon,metal,0,5.77,.54,shop?2.06:.78,shop?2.06:.84,.73,gold,0,0,0,41)
        for(const s of sides)p(k.star,metal,s*.36,3.97,.53,.149,.302,.34,gold,0,0,0,31)
      }
    }
  }
  // A wheel of lights marks the work floor. Skip bridge decks, low ceilings,
  // great machines and the raised water crossings that already have rigging.
  if(H<11||H>14||kind==='hall'||kind==='roof'||[47,53,88].includes(id))return
  const y=H-3.06,x=center.x,z=center.z
  put(drum,metal,x,h+H-1.48,z,.082,3.2,.082,iron,0,0,0,58)
  put(ring,metal,x,h+y,z,1.98,1.98,3.36,copper,0,q,0,63)
  put(k.lampBell,metal,x,h+y-.11,z,1.64,2.16,1.64,gold,0,0,0,48)
  for(let i=0;i<6;i++){
    const a=i*PI/3,u=sin(a),v=cos(a)
    put(cube,metal,x+.98*u,h+y+.48,z+.98*v,.073,.097,2.26,iron,a,.46,0,51)
    put(k.lampBell,metal,x+1.98*u,h+y-.12,z+1.98*v,1.09,1.42,1.09,gold,0,0,0,44)
    put(k.garnet,m.glow,x+1.98*u,h+y-.78,z+1.98*v,.21,.78,.21,glow,0,0,0,62)
  }
  lanterns.push(V(x,h+y-.88,z))
}
