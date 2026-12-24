import {Color} from './vendor/three.js'
import {PI,tau,sin,cos,tube,fade,V,join} from './geometry.js'
import {front} from './outer-gate.js'
import {commissions,enamel} from './clock-details.js'
import {instrument} from './clock-instruments.js'
import {rotor} from './clock-engine.js'

const sides=[-1,1],q=PI/2,gold=0xffd58c,brass=0xcf8540,iron=0x3f3746,oak=0x652e2a
const amethyst=new Color(1.57,.81,3.59)
const silver=0xcbd7e7,wine=0xa0213e,azure=new Color(.22,1.1,2.2),amber=new Color(3.7,1.43,.22)

// Each reversal releases one tooth. Both amber pallets sit on the same fork.
function escapement({scene,m,kit,cube,put,drum},x,y,z){
  const wheel=rotor(scene,'擒纵轮',x,y+8.68,z,0,108,t=>{
    const step=t*1.5
    return -(Math.floor(step)+fade(step%1,.32,.61))*tau/18
  })
  const fork=rotor(scene,'琥珀擒纵叉',x,y+4,z+.57,0,108,t=>cos(t*PI*1.5)*.13)
  const rim=[kit.dialRim.clone().scale(3.41,3.41,9),kit.ratchet.clone().scale(3,3,11)]
  const spokes=[],arms=[],pallets=[]
  for(let i=0;i<18;i++){
    const a=tau*i/18
    rim.push(kit.grilleSpike.clone().scale(1.7,1.57,3.5).rotateZ(-.39).translate(0,3.27,0).rotateZ(a))
    if(i%2)continue
    spokes.push(cube.clone().scale(.21,2.83,.38).translate(0,1.85,0).rotateZ(a))
    spokes.push(kit.giltRib.clone().scale(1.06,1.46,.24).translate(0,1.72,.28).rotateZ(a+PI/9))
  }
  for(const s of sides){
    arms.push(tube([[0,0,0],[1.5*s,.5,0],[3*s,1.07,0],[3.64*s,2.47,0],[3.08*s,2.81,0]],.154,7,20))
    pallets.push(kit.garnet.clone().scale(.24,.77,.38).rotateZ(s*.81).translate(3.11*s,2.5,-.32))
  }
  wheel.add(rim,m.bronze,brass)
  wheel.add(spokes,m.bronze,gold)
  fork.add(arms,m.bronze,silver)
  fork.add(pallets,m.glow,amber)
  const p=front(put,x,y,z)
  for(const h of [4,8.68]){
    p(drum,m.bronze,0,h,0,.46,2.31,.46,iron,0,q)
    p(kit.sun,m.bronze,0,h,1.19,.61,.61,1.32,gold)
    p(kit.garnet,m.glow,0,h-.33,1.35,.19,.67,.29,amber)
    p(cube,m.bronze,0,h,-.86,8,.33,.48,iron)
  }
  for(const s of sides){
    p(kit.clusteredPier,m.bronze,3.8*s,0,-.86,.43,10.05,.4,iron)
    for(const h of [0,3.74,8.53,9.91])p(kit.abacus,m.bronze,3.8*s,h,-.86,.61,.37,.61,brass)
    p(kit.pinnacle,m.bronze,3.8*s,10.25,-.86,.42,1.76,.42,gold)
    const u=3.8*s
    p(kit.plinth,m.edge,u,.02,-.38,1.02,.31,1.19,iron)
    p(kit.plinth,m.bronze,u,.33,-.38,.961,.108,1.14,gold)
    p(kit.clusteredPier,m.edge,u,.44,.19,.619,1.326,.61,iron)
    p(kit.basin,m.bronze,u,1.716,.186,.671,.529,.624,brass)
    p(kit.garnet,m.glow,u,2.098,.213,.223,1.67,.258,amethyst)
    for(const d of sides)p(kit.garnet,m.glow,u+d*.278,2.13,.23,.154,1.104,.165,azure,0,0,-d*.29)
  }
  return [wheel,fork]
}

// Coordinates in half bays. Positions snap to clear junctions so no foot
// crosses a door approach, even in the angled passages and on narrow stairs.
const settings={
  pair:[[-3,3],[3,3],[-5,1],[5,1],[-5,-5],[5,-5],[-5,7],[5,7]],
  opposed:[[-1,3],[1,-3],[-5,1],[5,1],[-5,-5],[5,-5],[-1,7],[1,-7],[-7,5]],
  aisle:[[-1,3],[-3,1],[3,1],[-3,-3],[3,-3],[-3,5],[3,5],[-5,-7],[5,-7]],
  altar:[[-1,3],[-3,3],[3,3],[-5,1],[5,1],[-5,-5],[5,-5],[1,-5],[-3,-9],[3,-9]],
  workroom:[[-1,3],[3,3],[-5,1],[5,-1],[-5,-5],[5,-5],[-5,7],[5,7]]
}

export function furnishClock(parts,baysByRoom){
  const {layout,put,m,kit,drum,cube,stage,disc,spindle,link}=parts
  const metal=m.bronze
  function base(p,w,d){
    p(kit.plinth,m.edge,0,0,0,w,.25,d,iron)
    p(kit.plinth,metal,0,.25,0,w*.96,.07,d*.96,brass)
  }
  function throne(p){
    // Recess the seat into a full-height reverse clock with two narrow flights of votives.
    base(p,2.56,2.53)
    for(const [i,r] of [2.48,2.25,2.07].entries()){
      p(kit.plinth,m.edge,0,.32+i*.182,-.045,r,.142,r,iron)
      p(kit.plinth,metal,0,.462+i*.182,-.045,r,.04,r,gold)
    }
    p(disc,m.plain,0,9.68,-1.96,4.87,4.87,1,0x1c1227)
    for(const r of [5.16,4.83,3.92,2.91])p(parts.ring,metal,0,9.68,-1.77,r,r,1.84,gold)
    for(let j=0;j<60;j++){
      const a=j*PI/30,x=4.38*sin(a),y=9.68+4.38*cos(a)
      p(j%5?cube:kit.star,metal,x,y,-1.67,j%5?.06:.247,j%5?.47:.53,.125,gold,0,0,-a)
    }
    p(kit.moon,metal,0,9.81,-1.62,2.43,2.43,1.44,gold,0,0,.58)
    // Reuse the reverse-turn brass shader. Its angular speed comes from
    // the first scale component, so each rigid hand gets its own period.
    const hand=join([cube.clone().scale(.038,.921,.025).translate(0,.326,0),
      kit.grilleSpike.clone().scale(.61,.36,.43).translate(0,.766,0)])
    p(hand,m.turn,0,9.68,-1.49,4.43,4.43,2.1,gold,0,0,-.81)
    p(hand.clone().scale(.53,.53,1),m.turn,0,9.68,-1.32,6.27,6.27,1.7,silver,0,0,.85)
    p(spindle,metal,0,9.68,-1.45,.284,1.12,.284,brass,0,q)
    p(kit.star,m.glow,.72,10.44,-1.44,.46,.78,.26,amber)
    for(const s of sides){
      p(kit.clusteredPier,metal,2.02*s,.25,-2.01,.27,15.46,.28,brass)
      p(kit.pinnacle,metal,2.02*s,15.71,-2.01,.41,2.14,.36,gold)
      for(const h of [3.8,6.57,12.65,15.56])p(kit.abacus,metal,2.02*s,h,-2.01,.34,.31,.34,gold)
      for(let j=0;j<5;j++){
        const x=s*(1.32+j*.208),y=.906-j*.076
        p(spindle,metal,x,y+.18,1.82,.091,.44,.091,gold)
        p(kit.garnet,m.glow,x,y+.39,1.82,.073,.36,.089,amber)
      }
    }
    p(kit.plinth,m.plain,0,.86,0,1.63,.63,1.39,oak)
    p(kit.plinth,m.plain,0,1.49,0,1.46,.33,1.34,wine)
    p(kit.ogive,m.plain,0,1.74,-1.08,1.61,6.71,.31,wine)
    p(kit.tracery,metal,0,1.78,-.992,1.59,6.63,.12,brass)
    p(kit.crownMark,metal,0,5.41,-.85,1.09,1.54,.14,gold)
    p(kit.garnet,m.glow,0,5.51,-.67,.15,.64,.19,amber)
    for(const s of sides){
      p(kit.clusteredPier,metal,s*1.62,.32,-1.28,.29,7.19,.29,iron)
      p(kit.pinnacle,metal,s*1.62,7.47,-1.28,.34,2.38,.34,gold)
      p(kit.plinth,metal,s*1.52,.32,0,.23,2.18,1.49,brass)
      p(kit.helm,metal,s*1.52,2.46,1.12,.26,.41,.31,gold)
      for(let i=0;i<6;i++){
        const a=-s*(.247+i*.197),H=5.74-i*.487
        p(s>0?kit.pinion:kit.leftPinion,metal,1.47*s,3.87-i*.192,-1.26+i*.088,.528,H,.31,i%2?gold:brass,0,0,a)
        p(s>0?kit.rachis:kit.leftRachis,metal,1.47*s,3.87-i*.192,-1.132+i*.088,.55,H,.193,silver,0,0,a)
      }
    }
    return [2.56,2.54,17.86]
  }
  function weight(p){
    base(p,1.58,1.58)
    p(kit.garnet,metal,0,.46,0,1.42,4.57,1.88,iron)
    p(kit.pinnacle,metal,0,3.41,0,1.51,2.64,1.51,brass)
    for(const h of [2.36,3.49])p(spindle,metal,0,h,0,1.55,.19,1.55,gold)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      p(kit.giltRib,metal,1.37*sin(a),2.44,1.37*cos(a),.563,1.62,.14,gold,a)
      p(kit.garnet,m.glow,1.53*sin(a),2.06,1.53*cos(a),.094,.72,.14,amber,a)
      if(i<5)p(link,metal,0,6.03+.73*i,0,.61,.78,.77,brass,i*q)
    }
    for(const s of sides)p(kit.clusteredPier,metal,1.61*s,.32,0,.163,8.86,.174,iron)
    p(cube,metal,0,9.08,0,3.61,.28,.45,brass)
    return [1.82,1.65,9.57]
  }
  function needle(p,tip=false){
    base(p,1.7,1.24)
    p(kit.abacus,metal,0,.32,0,1.19,.97,.73,iron)
    p(kit.dialRim,metal,0,2.58,0,1.42,1.42,4.71,gold)
    if(tip){
      p(kit.bladeTip,metal,1.54,-2.08,.23,5.42,9.73,.51,gold,0,0,.29)
      p(drum,metal,0,2.7,.19,.127,2.66,.127,brass)
      for(const s of sides)p(kit.giltRib,metal,0,1.25,.43,1.74,3.15,.21,brass,s>0?0:PI)
      return [1.74,1.28,7.7]
    }
    p(kit.brokenBlade,metal,0,3.67,.21,4.74,9.66,.42,brass,0,0,-.52)
    for(const s of sides){
      p(kit.volute,metal,s*1.21,2.96,.28,1.24,1.53,.38,gold,s>0?0:PI)
      p(kit.thorn,metal,s*.45,3.91,.33,1.23,3.89,.28,gold,s>0?0:PI,0,-s*.52)
    }
    for(let i=0;i<6;i++)p(kit.star,m.glow,.51+i*.42,4.57+i*.74,.33,.16,.37,.22,amber,0,0,-.52)
    return [1.7,1.24,9.33]
  }
  function workbench(p){
    base(p,1.93,1.04)
    for(const s of sides)p(kit.clusteredPier,metal,1.37*s,.32,0,.25,.91,.81,brass)
    p(kit.plinth,m.plain,0,1.23,0,1.93,.21,.94,oak)
    for(let i=-1;i<=1;i++){
      const r=i===0?1.23:.82
      p(kit.ratchet,metal,i*1.04,1.52,i*.25,r,r,.72,i===0?brass:silver,0,-q)
      p(spindle,metal,i*1.04,1.59,i*.25,.074,.32,.074,gold)
    }
    p(kit.windlass,metal,1.41,1.83,-.51,.87,.87,.71,brass)
    p(spindle,metal,1.41,2.02,-.53,.058,1.27,.058,iron,0,0,.29)
    return [1.93,1.04,2.68]
  }
  function drip(p){
    base(p,1.76,1.78)
    p(kit.basin,metal,0,.32,.19,1.31,1.57,1.31,brass)
    p(disc,m.tide,0,1.639,.19,1.37,1.37,1,azure,0,-q)
    p(kit.clusteredPier,m.edge,0,.32,-1.42,.29,4.24,.31,iron)
    p(kit.basin,metal,0,4.46,-.84,.72,.82,.72,gold)
    p(drum,m.tide,0,3.07,-.56,.055,2.86,.055,azure)
    p(kit.dialRim,m.glow,0,1.644,-.56,.39,.39,.14,azure,0,-q)
    for(let i=0;i<8;i++)p(cube,metal,.27,1.84+i*.31,-1.11,i%2?.27:.46,.043,.11,silver)
    return [1.76,1.78,5.31]
  }
  function chime(p){
    base(p,1.76,.99)
    for(const s of sides){
      p(kit.clusteredPier,metal,s*1.41,.32,0,.17,4.94,.29,iron)
      p(kit.pinnacle,metal,s*1.41,5.24,0,.32,1.44,.32,brass)
    }
    p(kit.archivolt,metal,0,3.96,0,1.41,2.32,.43,gold)
    p(cube,metal,0,4,0,3.18,.27,.39,brass)
    p(kit.lampBell,metal,0,1.24,0,3.11,7.47,3.11,brass)
    p(kit.garnet,m.glow,0,.68,0,.23,1.27,.27,amber)
    p(kit.dialRim,metal,0,1.49,0,1.05,1.05,.93,gold,0,q)
    p(kit.ratchet,metal,1.41,4,.41,1.43,1.43,1.88,gold)
    return [2.03,1.11,6.71]
  }
  function cabinet(p,clocks){
    base(p,1.98,.81)
    p(kit.plinth,m.plain,0,.31,-.47,1.84,4.17,.23,oak)
    for(let j=0;j<4;j++){
      const y=.31+1.37*j
      p(kit.plinth,metal,0,y,0,1.93,.15,.74,brass)
      if(j===3)break
      for(let i=-1;i<=1;i++){
        const x=1.18*i
        if(clocks){
          p(kit.dialRim,metal,x,y+.74,0,.53,.53,2.81,gold)
          p(disc,m.edge,x,y+.74,0,.51,.51,1,silver)
          p(cube,metal,x,y+.93,.08,.045,.412,.064,iron,0,0,.105)
          p(cube,metal,x+.14,y+.74,.08,.28,.071,.064,iron)
        }else{
          p(kit.plinth,m.plain,x,y+.16,.06,.534,1.19,.48,oak)
          p(kit.escutcheon,metal,x,y+.45,.62,.21,.49,.08,gold)
        }
      }
    }
    return [1.98,.81,4.59]
  }
  function cot(p){
    base(p,1.35,2.15)
    p(kit.plinth,m.plain,0,.31,0,1.17,.53,2.07,oak)
    p(kit.plinth,m.plain,0,.84,0,1.17,.18,2.07,silver)
    p(kit.plinth,m.plain,0,.85,.61,1.18,.26,1.47,wine)
    p(kit.plinth,m.plain,0,1.02,-1.46,.86,.21,.42,silver)
    for(const s of sides){
      p(kit.clusteredPier,metal,s*1.14,.31,-1.91,.12,2.14,.12,brass)
      p(kit.pinnacle,metal,s*1.14,2.45,-1.91,.17,.77,.17,gold)
    }
    return [1.35,2.15,3.23]
  }
  function cage(p){
    base(p,1.42,1.42)
    for(const h of [.32,3.69])p(spindle,metal,0,h,0,1.37,.18,1.37,brass)
    p(kit.pinnacle,metal,0,3.76,0,1.38,2.26,1.38,brass)
    for(let i=0;i<16;i++){
      const a=i*tau/16
      p(spindle,metal,1.28*sin(a),2,1.28*cos(a),.047,3.38,.047,gold)
    }
    p(kit.garnet,m.glow,0,1.34,0,.286,.98,.33,amber)
    for(const s of sides)p(s>0?kit.pinion:kit.leftPinion,metal,0,1.54,0,.76,1.38,.73,gold)
    return [1.42,1.42,6.04]
  }
  function orrery(p){
    base(p,1.46,1.46)
    p(kit.altar,m.edge,0,.32,0,1.67,1.35,1.67,silver)
    p(spindle,metal,0,3.71,0,.06,4.1,.06,gold)
    for(let i=0;i<3;i++)p(kit.dialRim,metal,0,3.87,0,1.92-i*.28,1.92-i*.28,1.13,i===1?silver:brass,.85*i,.66*i)
    p(kit.garnet,m.glow,0,3.21,0,.37,1.32,.56,azure)
    p(kit.sun,metal,0,5.81,0,.33,.47,.71,gold)
    return [1.92,1.92,6.33]
  }
  function gear(p){
    base(p,1.93,1.16)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,0,.31,s*.85,.29,1.98,.27,iron)
      p(kit.ratchet,metal,0,2.43,s*.48,4.82,4.82,2.47,brass)
      p(kit.dialRim,metal,0,2.43,s*.69,1.61,1.61,1.76,gold)
      p(disc,m.plain,0,2.43,s*.739,1.44,1.44,1,iron,s>0?0:PI)
      for(let i=0;i<4;i++)p(cube,metal,0,2.43,s*.772,.139,3.096,.123,brass,0,0,i*PI/4)
      p(kit.sun,metal,0,2.43,s*1.31,.41,.41,.96,gold,s>0?0:PI)
    }
    p(spindle,metal,0,2.43,0,.35,2.61,.35,iron,0,q)
    return [2.06,1.39,4.52]
  }

  function vane(p){
    base(p,1.06,1.06)
    p(kit.clusteredPier,metal,0,.32,0,.16,7.82,.16,iron)
    for(const h of [.33,1.03,4.94,6.41,7.99])p(spindle,metal,0,h,0,.29,.19,.29,gold)
    p(kit.pinnacle,metal,0,8.1,0,.38,1.64,.38,brass)
    p(cube,metal,0,7.23,.06,4.14,.1,.15,brass)
    p(kit.grilleSpike,metal,2.02,7.23,.06,2.14,2.09,2.14,gold,0,0,-q)
    for(const s of sides){
      p(kit.pennon,m.plain,-1.61,7.23,.06,.59,1,.72,wine,0,0,s*.54)
      p(kit.star,metal,-1.61,7.23,.18*s,.247,.29,.47,gold)
    }
    p(kit.dialRim,metal,0,4.17,.14,.83,.83,1.74,brass)
    p(kit.star,m.glow,0,4.17,.29,.36,.62,.68,azure)
    return [1.06,1.06,9.76]
  }
  function winch(p){
    base(p,2.1,1.26)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,1.21*s,.32,0,.32,2.34,.32,iron)
      p(kit.ratchet,metal,s*1.67,1.86,0,3.1,3.1,2.19,brass,q)
      p(kit.sun,metal,s*1.86,1.86,0,.42,.42,.91,gold,s*q)
    }
    p(spindle,metal,0,1.86,0,.61,3.74,.61,iron,0,0,q)
    for(let i=-4;i<=4;i++)p(spindle,metal,i*.193,1.86,0,.74,.18,.74,brass,0,0,q)
    for(let i=0;i<6;i++)p(link,metal,.71,1.86-.251*i,.75,.18,.23,.27,gold,i*q)
    return [2.1,1.34,3.19]
  }
  function lamp(p){
    base(p,.87,.87)
    p(kit.clusteredPier,metal,0,.32,0,.18,2.94,.18,brass)
    p(kit.abacus,metal,0,3.22,0,.72,.48,.72,iron)
    p(kit.garnet,m.glow,0,3.59,0,.49,1.58,.58,amber)
    for(const s of sides)p(kit.giltRib,metal,0,3.61,.08,.63,1.86,.16,gold,s*q)
    p(kit.pinnacle,metal,0,5.12,0,.61,1.42,.61,brass)
    return [.87,.87,6.56]
  }
  function lens(p){
    base(p,1.14,1.12)
    p(kit.clusteredPier,metal,0,.31,0,.25,2.72,.25,brass)
    p(kit.ratchet,metal,0,2.73,.28,1.45,1.45,2.38,gold)
    const a=1.04
    for(const [u,r,h,c] of [[0,.23,4.21,iron],[-1.04,.35,2.16,brass],[-1.96,.47,.37,gold],[.44,.32,.18,brass],[1.96,.32,.31,gold]])
      p(spindle,metal,u*sin(a),2.87+u*cos(a),0,r,h,r,c,0,0,-a)
    p(disc,m.glow,-2.16*sin(a),2.87-2.16*cos(a),0,.36,.36,1,azure,-q,q-a)
    return [2.21,1.12,4.25]
  }

  const clocks=p=>cabinet(p,true)
  const stock={winch,gear,vane,bench:workbench,clocks,orrery,lens,chime,
    locker:cabinet,chest:cabinet,tip:p=>needle(p,true),drip,cage,lamp,weight,needle,throne,cot}
  const hall=layout.zones.get(68)
  const turns=escapement(parts,hall.x,hall.h,hall.z-19)
  for(const s of sides)layout.block(hall.x+s*3.8,hall.z-19.38,1.03,1.2,12).layer=hall.h
  // Existing piers and scenic arches have priority over the new furniture.
  const occupied=new Set(layout.blocks.map(b=>[b.layer,b.x.toFixed(2),b.z.toFixed(2)].join()))
  const triggers=new Set(layout.survey.devices.map(g=>g.trigger))
  for(const zone of layout.zones.values()){
    const {id}=zone,[side,...models]=commissions[id][1].split(' ')
    if(!models.length)continue
    const bays=new Set(zone.cells.filter(t=>!t.step&&t!==zone.center&&!triggers.has(t))
      .map(t=>t.i+t.j*256))
    const corners=[]
    for(const t of zone.cells){
      const k=t.i+256*t.j
      if(t.step||![0,1,256,257].every(d=>bays.has(k+d)))continue
      const a=t.i+.5-zone.i,b=t.j+.5-zone.j,x=t.x+3.8,z=t.z-3.8
      if(occupied.has([zone.h,x.toFixed(2),z.toFixed(2)].join()))continue
      if(id===68&&Math.abs(a)<2&&b>0||id===48&&b<0)continue
      if(Math.abs(a)===.5&&b<0&&id!==0&&id!==58&&id!==85)continue
      corners.push({a,b,x,z,spacing:6})
    }
    // Group related apparatus into pairs and work rows. Keep a clear aisle
    // from the entrance through the middle of each setting.
    const yaw='NESW'.indexOf(side)*q
    let previous
    const pattern=commissions[id][2]
    const accessories=models.findIndex(n=>['crates','spares','ledger','shield','urns','blankets','prism','brazier'].includes(n))
    const targets=(settings[pattern]||settings.workroom).slice()
    if(id===5||id===1)targets.splice(0,4,[-3,5],[-3,-5],[-5,9],[-5,-9])
    if(id===44)targets[0]=[-1,5]
    if(id===87)targets.splice(0,4,[-3,1],[3,1],[1,5],[-1,-5])
    if(id===99)targets.splice(0,2,[-3,1],[3,1])
    // West telescope and ledger face the sky below the line of sight to the red window.
    if(id===105)targets.splice(0,8,[-1,3],[-5,-1],[3,3],[-3,5],[1,5],[-5,-3],[1,11],[-1,-7])
    const walls=baysByRoom.get(id).map(({e})=>e)
    // On deep side branches add a second working group. Leave the outer
    // edge of the observatory and the pendulum shaft open.
    const wing=commissions[id][3]?.split(' ')||[]
    for(const [i,name] of [...models,...wing].entries()){
      const extra=i>=models.length
      const near=!extra&&accessories>=0&&i>=accessories
      const [u,v]=near?[i===accessories?-3:3,pattern==='pair'||pattern==='altar'?1:3]:targets[i]||[0,0]
      const A=(u*cos(yaw)+v*sin(yaw))*.5,B=(v*cos(yaw)-u*sin(yaw))*.5
      // The chosen furniture only grows: each remaining corner needs the
      // distance to the last placement, not to every earlier one again.
      let site,lowest
      for(const t of corners){
        if(previous)t.spacing=Math.min(t.spacing,Math.hypot(previous.a-t.a,previous.b-t.b))
        let value
        if(extra){
          if(t.edgeSpace===undefined){
            t.edgeSpace=Math.hypot(t.a,t.b)-.93
            for(const e of walls)t.edgeSpace=Math.min(t.edgeSpace,Math.hypot(e.x-t.x,e.z-t.z)/7.6)
          }
          value=-Math.min(t.spacing,t.edgeSpace)
        }else value=Math.hypot(t.a-A,t.b-B)-Math.min(2.5,t.spacing)*.17
        // Strict comparison preserves the first corner in an exact tie.
        if(!site||value<lowest){site=t;lowest=value}
      }
      if(!site)throw Error('No clock station in '+zone.name)
      corners.splice(corners.indexOf(site),1)
      previous=site
      const {x,z,a,b}=site
      let angle=Math.abs(a)>Math.abs(b)?-Math.sign(a)*q:b>0?0:PI
      if(i===0||pattern==='pair'&&i===1)angle=-yaw
      if(pattern==='opposed'&&i===1)angle=PI-yaw
      if(id===87&&i<2||id===5||id===1||id===11||id===9&&i===0)angle=-Math.sign(a)*q
      if(id===85)angle=b>0?0:PI
      if(id===105&&name==='scope')angle=PI
      if(id===99&&i<2)angle=-Math.sign(a)*q
      const emit=front(put,x,zone.h,z,angle)
      const model=stock[name]
      const p=(g,m,u,v,k,W,H,D,c,r,rx,rz)=>emit(g,m,u,v,k,W,H,D,c,r,rx,rz,
        extra?32:near?34:model===needle||model===throne?84:Math.max(W,H,D)<.38?32:i<2?54:40)
      let [w,d,h]=model?model(p):instrument(parts,p,name,id)
      const focus=i===0||i===1&&['pair','opposed'].includes(pattern)
      if(focus&&name!=='throne'&&name!=='weight'){
        // Give each principal apparatus its own rear support and back-light.
        // The crown and the free-standing masses already have tall frames.
        const canopy=zone.kind==='water'?7.12:zone.kind==='crown'?11.43:zone.kind==='nave'?12.58:8.97
        const color=enamel(zone),back=-Math.min(2.25,Math.max(d,1.38))-.09
        const foot=Math.min(2.33,Math.max(w-.07,1.98))
        const panel=/卫|藏兵|祭台|冠|寝|营|卧|储柜|更衣|授时|钟室|验音|飞梭|哨|灯龛/.test(zone.name)
        const arc=panel||['roof','loft','well','crown','nave'].includes(zone.kind)
        const crest=zone.kind==='crown'?kit.crownMark:zone.kind==='roof'?kit.moon:kit.star
        const raised=canopy*.64
        for(const s of sides){
          p(kit.clusteredPier,m.edge,s*foot,0,back,.188,raised,.18,iron)
          for(const y of [.28,1.04,raised-.26])p(kit.abacus,metal,s*foot,y,back,.234,.19,.241,brass)
          if(arc)p(kit.pinnacle,metal,s*foot,raised,back,.254,1.78,.21,gold)
        }
        if(arc){
          if(panel)p(kit.ogive,m.plain,0,.12,back-.03,foot,canopy-.08,.155,color)
          p(kit.archivolt,m.edge,0,.09,back+.062,foot,canopy-.07,.26,silver)
          p(kit.giltRib,metal,0,.11,back+.12,foot,canopy-.06,.09,gold)
          p(crest,metal,0,canopy*.849,back+.19,.47,.628,.19,gold)
          if(panel)for(const s of sides)p(kit.giltRib,metal,s*foot*.49,.12,back+.074,foot*.46,canopy*.767,.108,brass)
        }else{
          p(cube,metal,0,raised,back,2*foot+.49,.198,.331,iron)
          const r=canopy*.181
          p(disc,m.plain,0,raised,back+.21,r,r,1,color)
          p(kit.dialRim,metal,0,raised,back+.23,r,r,.946,gold)
          p(kit.sun,metal,0,raised,back+.37,r*.77,r*.77,.214,brass)
        }
        w=Math.max(w,foot+.24);d=Math.max(d,.24-back);h=Math.max(h,arc?canopy*1.044:raised+1.73)
      }
      if(near&&(name==='prism'||name==='brazier'))parts.lanterns.push(V(x,zone.h+2.82,z))
      if(!near){
        if(i===0&&pattern==='altar'){
          const L=(zone.x-x)*sin(angle)+(zone.z-z)*cos(angle)
          const lateral=(zone.x-x)*cos(angle)-(zone.z-z)*sin(angle)
          // Run a carpet from the stair of the dais to the central inlay.
          // The strips and studs sit below the face of the compass.
          if(L>9&&Math.abs(lateral)<4){
            const start=Math.min(3.3,d+.72),span=L-start
            const w=id===44?2.19:1.52
            p(parts.plane,m.carpet,0,.018,start+span/2,w*2,span,1,enamel(zone),0,-q)
            for(const s of sides)for(const inset of [.066,.213])
              p(cube,metal,s*(w-inset),.025,start+span/2,inset<.1?.081:.032,.006,span,gold)
            for(let v=start+1.51;v<L;v+=3.8)p(kit.star,metal,0,.03,v,.52,.83,.012,gold,0,-q)
          }
        }
        // Brass-edged service pads, separate from the broad inter-room carpet.
        const u=extra?3.27:Math.min(3.3,w+.67),v=extra?3.27:Math.min(3.3,d+.72)
        p(parts.plane,focus||extra?m.carpet:m.edge,0,.009,0,2*u,2*v,1,focus||extra?enamel(zone):0x495271,0,-q)
        if(extra){
          p(parts.ring,metal,0,.012,0,3.01,3.01,.026,gold,0,-q)
          for(const a of [0,q,PI,-q])p(kit.star,metal,2.67*sin(a),.016,2.67*cos(a),.24,.33,.022,gold,a,-q)
        }
        for(const s of sides){
          p(cube,metal,0,.011,s*(v-.14),2*u-.24,.004,.067,gold)
          p(cube,metal,s*(u-.14),.011,0,.067,.004,2*v-.24,gold)
          if(focus)p(kit.star,metal,s*(u-.46),.014,v-.46,.26,.26,.036,gold,0,-q)
        }
      }
      Object.assign(layout.block(x,z,w,d,h),{angle,layer:zone.h,fixture:name,extra})
      if(focus){
        for(const s of sides){
          const u=s*(w-.337),v=d-.271
          emit(spindle,metal,u,.662,v,.123,1.315,.123,brass,0,0,0,42)
          const hue=zone.kind==='crown'||[45,47,71,83].includes(id)?amethyst:
            zone.kind==='water'||zone.kind==='roof'||zone.kind==='loft'||/卫|藏兵/.test(zone.name)?azure:amber
          emit(spindle,metal,u,.134,v,.232,.196,.232,iron,0,0,0,34)
          emit(kit.lampBell,metal,u,1.32,v,.71,.69,.71,gold,0,PI,0,42)
          emit(kit.garnet,m.glow,u,1.25,v,.132,.969,.162,hue,0,0,0,47)
          for(const n of sides)emit(kit.garnet,m.glow,u+n*.089,1.26,v+.074,.088,.566,.099,hue,0,0,-n*.376,32)
          parts.lanterns.push(V(x+cos(angle)*u+sin(angle)*v,zone.h+1.84,z+cos(angle)*v-sin(angle)*u))
        }
      }
    }
  }
  let time=0
  for(const turn of turns)turn(0,0)
  return (dt,pos)=>{
    if(!layout.survey.devices[5].open)time+=dt
    for(const turn of turns)turn(time,0,pos,stage.value)
  }
}
