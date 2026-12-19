import {Color} from './vendor/three.js'
import {PI,tau,sin,cos,tube,fade} from './geometry.js'
import {front} from './outer-gate.js'
import {rotor} from './clock-engine.js'

const sides=[-1,1],q=PI/2,gold=0xffd58c,brass=0xcf8540,iron=0x3f3746,oak=0x652e2a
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
  }
  return [wheel,fork]
}

export function furnishClock(parts){
  const {layout,put,m,kit,drum,cube,stage,disc}=parts
  const metal=m.bronze
  function base(p,w,d){
    p(kit.plinth,m.edge,0,0,0,w,.25,d,iron)
    p(kit.plinth,metal,0,.25,0,w*.96,.07,d*.96,brass)
  }
  function throne(p){
    base(p,2.14,1.87)
    p(kit.plinth,m.plain,0,.31,0,1.63,1.18,1.39,oak)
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
      for(let i=0;i<4;i++)p(s>0?kit.pinion:kit.leftPinion,metal,1.59*s,3.41-i*.35,-1.34,1.54+i*.45,5.78-i*.83,.86,i%2?gold:brass)
    }
    return [2.14,1.87,9.86]
  }
  function weight(p){
    base(p,1.58,1.58)
    p(kit.garnet,metal,0,.46,0,1.42,4.57,1.88,iron)
    p(kit.pinnacle,metal,0,3.41,0,1.51,2.64,1.51,brass)
    for(const h of [2.36,3.49])p(drum,metal,0,h,0,1.55,.19,1.55,gold)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      p(kit.giltRib,metal,1.37*sin(a),2.44,1.37*cos(a),.563,1.62,.14,gold,a)
      p(kit.garnet,m.glow,1.53*sin(a),2.06,1.53*cos(a),.094,.72,.14,amber,a)
      p(kit.link,metal,0,6.03+.83*i,0,.61,.78,.77,brass,i*q)
    }
    return [1.59,1.59,12.45]
  }
  function needle(p){
    base(p,1.7,1.24)
    p(kit.abacus,metal,0,.32,0,1.19,.97,.73,iron)
    p(kit.dialRim,metal,0,2.58,0,1.42,1.42,4.71,gold)
    p(kit.brokenBlade,metal,0,3.67,.21,4.74,9.66,.42,brass,0,0,-.52)
    p(kit.bladeTip,metal,.51,3.84,.46,4.74,9.66,.42,gold,0,0,-.64)
    for(const s of sides){
      p(kit.volute,metal,s*1.21,2.96,.28,1.24,1.53,.38,gold,s>0?0:PI)
      p(kit.thorn,metal,s*.45,3.91,.33,1.23,3.89,.28,gold,s>0?0:PI,0,-s*.52)
    }
    for(let i=0;i<6;i++)p(kit.star,m.glow,.51+i*.42,4.57+i*.74,.33,.16,.37,.22,amber,0,0,-.52)
    return [1.7,1.24,4]
  }
  function workbench(p){
    base(p,1.93,1.04)
    for(const s of sides)p(kit.clusteredPier,metal,1.37*s,.32,0,.25,.91,.81,brass)
    p(kit.plinth,m.plain,0,1.23,0,1.93,.21,.94,oak)
    for(let i=-1;i<=1;i++){
      const r=i===0?1.23:.82
      p(kit.ratchet,metal,i*1.04,1.52,i*.25,r,r,.72,i===0?brass:silver,0,-q)
      p(drum,metal,i*1.04,1.59,i*.25,.074,.32,.074,gold)
    }
    p(kit.windlass,metal,1.41,1.83,-.51,.87,.87,.71,brass)
    p(drum,metal,1.41,2.02,-.53,.058,1.27,.058,iron,0,0,.29)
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
    for(const h of [.32,3.69])p(drum,metal,0,h,0,1.37,.18,1.37,brass)
    p(kit.pinnacle,metal,0,3.76,0,1.38,2.26,1.38,brass)
    for(let i=0;i<16;i++){
      const a=i*tau/16
      p(drum,metal,1.28*sin(a),2,1.28*cos(a),.047,3.38,.047,gold)
    }
    p(kit.garnet,m.glow,0,1.34,0,.286,.98,.33,amber)
    for(const s of sides)p(s>0?kit.pinion:kit.leftPinion,metal,0,1.54,0,.76,1.38,.73,gold)
    return [1.42,1.42,6.04]
  }
  function orrery(p){
    base(p,1.46,1.46)
    p(kit.altar,m.edge,0,.32,0,1.67,1.35,1.67,silver)
    p(drum,metal,0,3.71,0,.06,4.1,.06,gold)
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
      p(kit.dialRim,metal,0,2.43,s*.62,1.6,1.6,1.76,gold)
      p(kit.sun,metal,0,2.43,s*1.31,.41,.41,.96,gold,s>0?0:PI)
    }
    p(drum,metal,0,2.43,0,.35,2.61,.35,iron,0,q)
    return [2.06,1.39,4.52]
  }

  function vane(p){
    base(p,1.06,1.06)
    p(kit.clusteredPier,metal,0,.32,0,.16,7.82,.16,iron)
    for(const h of [.33,1.03,4.94,6.41,7.99])p(drum,metal,0,h,0,.29,.19,.29,gold)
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
    p(drum,metal,0,1.86,0,.61,3.74,.61,iron,0,0,q)
    for(let i=-4;i<=4;i++)p(drum,metal,i*.193,1.86,0,.74,.18,.74,brass,0,0,q)
    for(let i=0;i<6;i++)p(kit.link,metal,.71,1.86-.251*i,.75,.18,.23,.27,gold,i*q)
    return [2.07,1.34,3.19]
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
      p(drum,metal,u*sin(a),2.87+u*cos(a),0,r,h,r,c,0,0,-a)
    p(disc,m.glow,-2.16*sin(a),2.87-2.16*cos(a),0,.36,.36,1,azure,-q,q-a)
    return [2.21,1.12,4.25]
  }

  const clocks=p=>cabinet(p,true)
  const items={
    6:[chime,workbench],8:[orrery,drip],9:[gear,cabinet,workbench],15:[cot,cot,cabinet],21:[chime,chime,gear],
    28:[orrery,clocks],32:[cage,cage],33:[chime,workbench],35:[chime],39:[cage,cabinet],41:[drip,cot],
    44:[throne,chime,chime,gear,gear],45:[gear,orrery],46:[orrery,orrery],47:[cage,orrery],
    49:[gear,gear,gear],50:[gear,workbench],51:[cage,cage,cage],52:[weight,gear,weight],53:[cot,cabinet,clocks],
    55:[drip,drip],56:[cabinet,cabinet],57:[clocks,clocks,cot],59:[workbench,clocks,workbench],60:[cot,cot],
    68:[gear,gear],73:[chime,orrery,chime],90:[drip],93:[clocks,workbench,orrery],97:[needle],
    100:[needle,gear,gear],101:[gear],103:[gear],104:[gear,cage],105:[],106:[orrery,clocks]
  }
  const hall=layout.zones.get(68)
  const turns=escapement(parts,hall.x,hall.h,hall.z-19)
  for(const s of sides)layout.block(hall.x+s*3.8,hall.z-19.86,.62,.62,12).layer=hall.h
  for(const zone of layout.zones.values()){
    const {kind,id,name,type}=zone
    if(kind==='dial'||kind==='nave'||id===37||id===0)continue
    const models=items[id]||(/藏兵|卫所|储柜/.test(name)||type==='宝箱'?[cabinet,gear]:
      kind==='water'?[drip,workbench]:/星|天文/.test(name)||type==='祭坛'?[orrery,workbench]:
      /轮|轴|链|簧|齿|卷/.test(name)?[gear,workbench]:type==='休息'?[cot,cage]:
      kind==='works'?[workbench,cabinet]:kind==='crown'?[chime,cage]:[id%2?orrery:chime])
    const outdoors=kind==='loft'||kind==='roof'
    if(zone.cells.length>=50){
      const group=/星|天文|观台|铜镜|昼夜|露台/.test(name)?[lens,lamp,vane,orrery]:
        /轮|簧|链|轴|卷|吊|针/.test(name)?[winch,lamp,gear,winch]:
        outdoors?[vane,lamp,lens,vane]:kind==='water'?[winch,lamp,drip]:
        kind==='crown'?[lamp,lamp,cage]:[lamp,winch,workbench]
      models.push(...group.slice(0,zone.cells.length>=130?4:zone.cells.length>=90?3:2))
    }
    const bays=new Set(zone.cells.filter(t=>!t.step&&t!==zone.center).map(t=>t.i+t.j*256))
    const corners=[]
    for(const t of zone.cells){
      const k=t.i+256*t.j
      if(t.step||!(t.i%2||t.j%2)||![0,1,256,257].every(d=>bays.has(k+d)))continue
      const a=t.i+.5-zone.i,b=t.j+.5-zone.j
      if(id===68&&Math.abs(a)<2&&b>0||id===105&&a<0||Math.abs(a)===.5&&b<0)continue
      corners.push({a,b,x:t.x+3.8,z:t.z-3.8})
    }
    const used=[]
    for(const model of models){
      if(!corners.length)break
      const score=({a,b})=>used.length?
        model===lamp&&used.at(-1).model!==lamp?
          -Math.hypot(a-used.at(-1).a,b-used.at(-1).b):
          Math.min(5,...used.map(t=>Math.hypot(t.a-a,t.b-b)))-Math.hypot(a,b)*.14:
        -Math.hypot(a+.13,b-2.5)
      const site=corners.reduce((best,t)=>score(t)>score(best)?t:best)
      corners.splice(corners.indexOf(site),1)
      used.push({...site,model})
      const {x,z,a,b}=site
      const angle=Math.abs(a)>Math.abs(b)?-Math.sign(a)*q:b>0?0:PI
      const emit=front(put,x,zone.h,z,angle)
      const [w,d,h]=model((g,m,u,v,k,W,H,D,c,r,rx,rz)=>emit(g,m,u,v,k,W,H,D,c,r,rx,rz,
        Math.max(W,H,D)<.68?24:model===needle||model===throne?84:47))
      Object.assign(layout.block(x,z,w,d,h),{angle,layer:zone.h})
    }
  }
  let time=0
  for(const turn of turns)turn(0,0)
  return (dt,pos)=>{
    if(!layout.survey.devices[5].open)time+=dt
    for(const turn of turns)turn(time,0,pos,stage.value)
  }
}
