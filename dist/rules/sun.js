import {G} from './katana-schools.js'
import {venting} from './lotus.js'

export const finishTypes={
  lanterns:{name:'绯蝶·万灯',cost:'清空满槽',badge:'清槽'},
  fixed:{name:'升温终结',cost:'升温100%',badge:'+100'},
  shatter:{name:'终结技',cost:'排热50%',badge:'排50'},
  limit:{name:'连续升温',cost:'每击升温15%至上限',badge:'满热',step:15},
  use:{name:'连续排热',cost:'每击排热20%至用尽',badge:'排尽',step:20}
}

// 祭晨 / 祭暮 change one physical card's direction before either full gauge applies.
export function fee(b,d){
  const m=d.move
  const used=venting(b,d)?m.heat:m.finish==='use'?finishTypes.use.step:m.obsidian&&b.sun===100?50:m.use
  const amount=(used||finishTypes[m.finish]?.step||m.heat)/(m.school==='swarm'&&b.moon===100?2:1)
  const change=b.dawnFees?.[d.id],changed=!!change,reserve=changed?change==='vent':!!used
  const mode=!amount?'none':reserve?b.sun===100?'solar':'vent':b.moon===100?'cool':'heat'
  return {amount,mode,reserve,changed}
}

export function sunChoice(s,source,left,discard,choices,automatic){
  const b=s.battle,edict=source.move.edict,dusk=source.move.school==='sleight'
  const n=discard.length
  // A copied support can fail after 照影 discards it. Never pay a second card for a failed effect.
  const fail=reason=>n&&(automatic||choices.length===n)?{source,discard,fizzle:true}:{reason}
  if(edict&&(!G.combos.overheated(b)||b.sun))return fail('需过热且日影槽为空')
  const options=left.filter(id=>{
    const other=G.definition(s,id)
    if(!other.move||other.mantle)return false
    const price=fee(b,other)
    return edict?price.reserve:other.family==='daggers'&&price.amount>0
  })
  if(!options.length)return fail(edict?'需要1张排热牌':'需要1张升温或排热的双刀牌')
  let id=choices[n]
  if(id==null&&automatic){
    const cold=!dusk&&b.moon===100&&b.heat===b.heatUsed&&b.sun<100
    if(cold)id=options.find(k=>G.definition(s,k).move.chilian)
    id??=options.find(k=>fee(b,G.definition(s,k)).reserve===(cold?false:!dusk))||options[0]
  }
  if(id==null)return {options,source,discard}
  if(!options.includes(id)||!automatic&&choices.length!==n+1)return {reason:'请选择符合条件的手牌'}
  const price=fee(b,G.definition(s,id))
  if(!edict&&price.reserve!==dusk)return {source,discard,change:id,direction:dusk?'vent':'heat',amount:price.amount}
  return {source,discard:[...discard,id],amount:price.amount}
}

function pay(state,mode,amount,cap){
  if(mode==='vent')state.heatUsed=Math.min(state.heat,state.heatUsed+amount)
  if(mode==='solar'||mode==='heat')state.heat=Math.min(Math.max(state.heat,mode==='solar'?500:cap),state.heat+amount)
  if(mode==='cool')state.heat=Math.max(state.heatUsed,state.heat-amount)
}

// The preview, combat loop and HUD all consume the same per-hit balances.
function sequence(b,m,price,amount){
  const state={heat:b.heat,heatUsed:b.heatUsed,sun:b.sun,moon:b.moon}
  const frames=[{...state}]
  if(m.chilian){
    for(let left=b.sun;left>0;left-=10){
      const mode=price.reserve?state.sun===100?'solar':'vent':state.moon===100?'cool':'heat'
      pay(state,mode,mode==='heat'?amount:price.amount,b.heatCap)
      const take=Math.min(10,left),overflow=Math.max(0,state.moon+take-100)
      state.sun-=take
      state.moon=Math.min(100,state.moon+take)
      state.heatUsed=Math.max(0,state.heatUsed-overflow)
      state.heat=Math.max(0,state.heat-overflow)
      frames.push({...state})
    }
  }else{
    let mode=price.mode
    const room=()=>mode==='solar'?500-state.heat:mode==='heat'?b.heatCap-state.heat:state.heat-state.heatUsed
    // 日海 can fill the sun on hit one, after paying that hit's original cost.
    pay(state,mode,amount,b.heatCap)
    if(m.sea){
      state.sun=Math.min(100,state.sun+price.amount)
      if(state.sun===100&&mode==='vent')mode='solar'
    }
    frames.push({...state})
    const remaining=Math.ceil(room()/amount)
    for(let i=0;i<remaining;i++){
      pay(state,mode,amount,b.heatCap)
      frames.push({...state})
    }
  }
  return {frames,full:!!m.chilian}
}

function planMoon(b,m,p,amount,pick){
  const {price}=p
  const frame=()=>({heat:p.heat,heatUsed:p.heatUsed,sun:p.sun,moon:p.moon})
  const frames=[frame()],powers=[]
  const hit=power=>{frames.push(frame());powers.push(power)}
  const cap=price.sleeve?500:b.heatCap
  const charge=n=>{p.moon=Math.min(100,p.moon+n)}
  if(!m.drop||price.sleeve)pay(p,price.mode,amount,cap)
  if(pick?.fizzle)return p
  if(m.offering){
    if(pick?.change)p.note='本回合下次发动改为排热'+pick.amount+'%'
    else if(pick){
      charge(25)
      p.note='送入墓地 · 月影 '+b.moon+' → '+p.moon
    }
    return p
  }
  if(m.counter){
    if(!price.sleeve){
      p.moonCap=b.moon
      p.moon=p.heat=p.heatUsed=0
      p.heatCap=Math.min(500,b.heatCap-(b.lotusCap||0)-(b.moonCap||0)+p.moonCap)
    }
    return p
  }
  if(!m.drop)charge(price.amount)
  const cold=p.moon===100
  if(m.sleeve){
    p.note='送墓并抽取等量牌 · 自选发动顺序'
    return p
  }
  if(m.crescent&&!b.moon){
    charge(25)
    p.sunHits=2
  }
  if(m.moonGate){
    if(cold)p.physicalBlock=1
    else p.ward=50
    p.detail=cold?'格挡物理攻击 ×1':'护盾 +50%'
  }
  if(m.lunarEclipse&&b.enemies[b.enemyIndex].airborne){
    const total=p.sun+p.moon
    p.sunPower=m.power+10*Math.max(0,total-100)
    p.sun=Math.min(100,total)
    p.moon=0
    p.slam=true
  }
  // A deficit becomes heat after the sequence. It cannot fund another hit in that sequence.
  let free=p.heat-p.heatUsed
  function vent(n){
    const used=p.sun===100?0:Math.min(n,free)
    free-=used
    p.heatUsed+=used
    pay(p,'solar',n-used)
  }
  if(m.drop){
    while(p.moon>0){
      if(!price.sleeve){
        if(price.reserve)vent(price.amount)
        else pay(p,p.moon===100?'cool':'heat',price.amount,cap)
      }
      const take=Math.min(10,p.moon),total=p.sun+take
      p.moon-=take
      p.sun=Math.min(100,total)
      hit(m.power*(10+Math.max(0,total-100))/10)
    }
  }else if(m.surge){
    hit(m.power)
    while(p.moon<100&&p.heatUsed>=20){
      p.heatUsed-=20
      charge(10)
      hit(40)
    }
  }else if(m.tide&&cold){
    hit(m.power)
    for(let i=0;i<5;i++){vent(5);hit(25)}
  }else if(m.flood&&cold){
    hit(m.power)
    const mode=price.sleeve?p.sun===100?'solar':'vent':price.mode
    const room=mode==='solar'?500-p.heat:mode==='heat'?cap-p.heat:free
    for(let left=room;left>0;left-=m.use){
      pay(p,mode,m.use,cap)
      hit(m.power/4)
    }
  }
  if(powers.length)p.channel={frames,powers,full:true}
  return p
}

export function planHeat(b,m,price,amount,pick){
  const p={heat:b.heat,heatUsed:b.heatUsed,heatCap:b.heatCap,sun:b.sun,moon:b.moon,price}
  if(m.school==='sleight')return planMoon(b,m,p,amount,pick)
  if(m.finish==='use'||m.finish==='limit'||m.chilian){
    p.channel=sequence(b,m,price,amount)
    Object.assign(p,p.channel.frames.at(-1))
  }else pay(p,price.mode,amount,b.heatCap)
  if(m.school==='swarm'){
    const sun=b.sun===100,moon=b.moon===100
    if(m.finish){
      p.lanterns=[]
      if(sun){p.sun=0;p.lanterns.push('hot')}
      if(moon){p.moon=0;p.lanterns.push('cold')}
      p.note=p.lanterns.map(side=>side==='hot'?'热切5张':'冷切5张').join(' · ')
    }else{
      const hits=m.chase?b.lastHits?.[b.enemies[b.enemyIndex].instanceId]||0:m.hits||1
      p.hits=hits*(sun?2:1)
      if(m.wings){p.sun=Math.min(100,b.sun*2);p.moon=Math.min(100,b.moon*2)}
      if(m.drain&&moon)p.lifesteal=m.drain
      if(m.counter||m.drain&&sun)p.forceCrit=true
    }
    return p
  }
  if(m.school!=='twilight'||pick?.fizzle)return p
  if(m.dawn||m.eclipse||m.obsidian)p.sun=Math.min(100,b.sun+price.amount)
  if(m.dawn&&!b.sun){
    p.sun+=25
    p.sunHits=2
  }
  if(m.eclipse&&p.sun===100){
    p.sunPower=150
    p.healPercent=p.moon
    p.moon=100
    p.sun=0
    p.detail='月影满槽'+(p.healPercent?' · 恢复'+p.healPercent+'%最大生命值':'')
  }
  if(m.sea){
    if(b.sun===100)p.sunPower=220
    if(p.sun===100)p.sun=0
  }
  if(m.obsidian&&price.mode==='solar'){
    p.attackGain=Math.max(0,b.heat+amount-500)
    if(p.attackGain)p.detail='攻击力 +'+p.attackGain+'% 至回合结束'
  }
  if(m.fence){
    p.ward=Math.floor(b.sun/25)*100
    if(b.sun===100)pay(p,'cool',100)
    p.sun=0
    p.note='护盾 +'+p.ward+'%'+(b.sun===100?' · 降温'+(b.heat-p.heat)+'%':'')
  }
  if(m.counter){
    p.sun=p.heat=p.heatUsed=0
    p.forceCrit=b.sun===100
  }
  if(m.offering&&pick){
    if(pick.change)p.note='本回合下次发动改为升温'+pick.amount+'%'
    else{
      p.sun=Math.min(100,b.sun+25)
      p.note='送入墓地 · 日影 '+b.sun+' → '+p.sun
    }
  }
  if(m.edict&&pick){
    pay(p,'cool',pick.amount*5)
    p.note='送入墓地 · 降温'+(b.heat-p.heat)+'% · 剩余可用'+(p.heat-p.heatUsed)+'%'
  }
  return p
}
