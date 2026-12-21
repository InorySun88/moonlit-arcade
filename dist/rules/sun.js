import {G,shadow} from './katana-schools.js'
import {venting} from './lotus.js'

export const finishTypes={
  lanterns:{name:'绯蝶·万灯',cost:'清空满槽',badge:'清槽'},
  fixed:{name:'升温终结',cost:'升温100%',badge:'+100'},
  shatter:{name:'终结技',cost:'排热50%',badge:'排50'},
  limit:{name:'连续升温',cost:'每击升温15%至上限',badge:'满热',step:15},
  use:{name:'连续排热',cost:'每击排热20%至用尽',badge:'排尽',step:20}
}

// The balances belong to the equipped weapon; the turn stamps belong to the player.
export const hasShadowGauges=b=>b?.arm==='daggers'
export const sunlit=b=>b?.sunTurn!=null&&b.sunTurn===b.turn
export const moonlit=b=>b?.moonTurn!=null&&b.moonTurn===b.turn
const payable=(b,key)=>hasShadowGauges(b)&&b[key]===100&&b[key+'Turn']===b.turn
export function gaugeLock(b,m){
  if(!m)return ''
  const equipped=hasShadowGauges(b)
  // Counters can use existing heat instead of a slot. A copy fee is not an entry resource.
  if(m.metric==='over'&&!b.heat&&(!equipped||!b.sun))return '需要热量或日影'
  if(m.metric==='moon'&&!b.heat&&(!equipped||!b.moon))return '需要热量或月影'
  if(!equipped&&(m.fence||m.shadowDouble))return '需要装备双刀的武器槽'
  if((m.sunStrike||m.chilian)&&(!equipped||!b.sun))return '日影槽为空'
  if(m.drop&&(!equipped||!b.moon))return '月影槽为空'
  if(m.finish==='lanterns'&&!payable(b,'sun')&&!payable(b,'moon'))return '需要烈日或寒月及对应的满槽'
  return ''
}
export const sunAttack=b=>b?.sunAttack?.until>=b?.turn?b.sunAttack.percent:0
const gauges=b=>({sun:b.sun,moon:b.moon,sunTurn:b.sunTurn,moonTurn:b.moonTurn})
function setGauge(p,key,value){
  if(!hasShadowGauges(p))return
  if(p[key]<100&&value>=100)p[key+'Turn']=p.turn
  else if(p[key]===100&&value<100)p[key+'Turn']=null
  p[key]=Math.min(100,value)
}
function chargeGauge(p,key,amount,bonus=true){
  if(!hasShadowGauges(p))return
  const doubled=bonus&&p.doubleKey===key&&amount>0
  if(doubled)p.consumeDouble=true
  // After expiry, an actual native charge action can relight a stored full gauge.
  // Cross-gauge transfers and a no-gain support cannot refresh it at 100.
  if(bonus&&amount>0&&p[key]===100)p[key+'Turn']=p.turn
  setGauge(p,key,p[key]+amount*(doubled?2:1))
}

// 祭晨 / 祭暮 change one physical card's direction before either full gauge applies.
export function fee(b,d){
  const m=d.move
  const used=venting(b,d)?m.heat:m.finish==='use'?finishTypes.use.step:m.obsidian&&sunlit(b)?50:m.use
  const amount=(used||finishTypes[m.finish]?.step||m.heat)/(m.school==='swarm'&&moonlit(b)?2:1)
  const change=b.dawnFees?.[d.id],changed=!!change,reserve=changed?change==='vent':!!used
  const native=shadow(m)
  const mode=!amount?'none':reserve?native&&sunlit(b)?'solar':'vent':native&&moonlit(b)?'cool':'heat'
  return {amount,mode,reserve,changed}
}

export function sunChoice(s,source,left,discard,choices,automatic){
  const b=s.battle,dusk=source.move.school==='sleight'
  const n=discard.length
  // A copied support can fail after 照影 discards it. Never pay a second card for a failed effect.
  const fail=reason=>n&&(automatic||choices.length===n)?{source,discard,fizzle:true}:{reason}
  const options=left.filter(id=>{
    const other=G.definition(s,id)
    if(!other.move||other.mantle)return false
    const price=fee(b,other)
    return other.family==='daggers'&&price.amount>0
  })
  if(!options.length)return fail('需要1张升温或排热的双刀牌')
  let id=choices[n]
  if(id==null&&automatic){
    const cold=!dusk&&moonlit(b)&&b.heat===b.heatUsed&&b.sun<100
    if(cold)id=options.find(k=>G.definition(s,k).move.chilian)
    id??=options.find(k=>fee(b,G.definition(s,k)).reserve===(cold?false:!dusk))||options[0]
  }
  if(id==null)return {options,source,discard}
  if(!options.includes(id)||!automatic&&choices.length!==n+1)return {reason:'请选择符合条件的手牌'}
  const price=fee(b,G.definition(s,id))
  if(price.reserve!==dusk)return {source,discard,change:id,direction:dusk?'vent':'heat',amount:price.amount}
  return {source,discard:[...discard,id],amount:price.amount}
}

function pay(state,mode,amount,cap){
  if(mode==='vent')state.heatUsed=Math.min(state.heat,state.heatUsed+amount)
  if(mode==='solar'||mode==='heat')state.heat=Math.min(Math.max(state.heat,mode==='solar'?500:cap),state.heat+amount)
  if(mode==='cool')state.heat=Math.max(state.heatUsed,state.heat-amount)
}

// The preview, combat loop and HUD all consume the same per-hit balances.
function sequence(b,m,price,amount,state){
  const frame=()=>({heat:state.heat,heatUsed:state.heatUsed,...gauges(state)})
  const frames=[frame()]
  if(m.chilian){
    for(let left=state.sun;left>0;left-=10){
      const mode=price.reserve?sunlit(state)?'solar':'vent':moonlit(state)?'cool':'heat'
      pay(state,mode,mode==='heat'?amount:price.amount,b.heatCap)
      const take=Math.min(10,left),overflow=Math.max(0,state.moon+take-100)
      setGauge(state,'sun',state.sun-take)
      chargeGauge(state,'moon',take,false)
      state.heatUsed=Math.max(0,state.heatUsed-overflow)
      state.heat=Math.max(0,state.heat-overflow)
      frames.push(frame())
    }
  }else{
    let mode=price.mode
    const room=()=>mode==='solar'?500-state.heat:mode==='heat'?b.heatCap-state.heat:state.heat-state.heatUsed
    // 日海 can fill the sun on hit one, after paying that hit's original cost.
    pay(state,mode,amount,b.heatCap)
    if(m.sea){
      chargeGauge(state,'sun',price.amount)
      if(sunlit(state)&&mode==='vent')mode='solar'
    }
    frames.push(frame())
    const remaining=Math.ceil(room()/amount)
    for(let i=0;i<remaining;i++){
      pay(state,mode,amount,b.heatCap)
      frames.push(frame())
    }
  }
  return {frames,full:!!m.chilian}
}

function planMoon(b,m,p,amount,pick){
  const {price}=p
  const frame=()=>({heat:p.heat,heatUsed:p.heatUsed,...gauges(p)})
  const frames=[frame()],powers=[]
  const hit=power=>{frames.push(frame());powers.push(power)}
  const cap=price.sleeve?500:b.heatCap
  const charge=n=>chargeGauge(p,'moon',n)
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
      p.moonCap=p.moon
      p.heat=p.heatUsed=0
      setGauge(p,'moon',0)
      p.heatCap=Math.min(500,b.heatCap-(b.lotusCap||0)-(b.moonCap||0)+p.moonCap)
    }
    return p
  }
  if(!m.drop)charge(price.amount)
  const cold=moonlit(p)
  if(m.sleeve){
    p.note='送墓并抽取等量牌 · 自选发动顺序'
    return p
  }
  if(m.crescent&&hasShadowGauges(b)&&!b.moon){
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
    setGauge(p,'sun',total)
    setGauge(p,'moon',0)
    p.slam=true
  }
  // A deficit becomes heat after the sequence. It cannot fund another hit in that sequence.
  let free=p.heat-p.heatUsed
  function vent(n){
    const used=sunlit(p)?0:Math.min(n,free)
    free-=used
    p.heatUsed+=used
    pay(p,'solar',n-used)
  }
  if(m.drop){
    while(p.moon>0){
      if(!price.sleeve){
        if(price.reserve)vent(price.amount)
        else pay(p,moonlit(p)?'cool':'heat',price.amount,cap)
      }
      const take=Math.min(10,p.moon),total=p.sun+take
      setGauge(p,'moon',p.moon-take)
      setGauge(p,'sun',total)
      hit(m.power*(10+Math.max(0,total-100))/10)
    }
  }else if(m.surge){
    hit(m.power)
    while(hasShadowGauges(b)&&p.moon<100&&p.heatUsed>=20){
      p.heatUsed-=20
      charge(10)
      hit(40)
    }
  }else if(m.tide&&cold){
    hit(m.power)
    for(let i=0;i<5;i++){vent(5);hit(25)}
  }else if(m.flood&&cold){
    hit(m.power)
    const mode=price.sleeve?sunlit(p)?'solar':'vent':price.mode
    const room=mode==='solar'?500-p.heat:mode==='heat'?cap-p.heat:free
    for(let left=room;left>0;left-=m.use){
      pay(p,mode,m.use,cap)
      hit(m.power/4)
    }
  }
  if(powers.length)p.channel={frames,powers,full:true}
  return p
}

export function planHeat(b,m,price,amount,pick,attack){
  const doubleKey=b.shadowDouble?(m.school==='twilight'?'sun':m.school==='sleight'?'moon':null):null
  const p={arm:b.arm,turn:b.turn,heat:b.heat,heatUsed:b.heatUsed,heatCap:b.heatCap,...gauges(b),price,doubleKey}
  if(!hasShadowGauges(b))p.sun=p.moon=0
  if(m.school==='sleight')return planMoon(b,m,p,amount,pick)
  if(m.finish==='use'||m.finish==='limit'||m.chilian){
    p.channel=sequence(b,m,price,amount,p)
    Object.assign(p,p.channel.frames.at(-1))
  }else pay(p,price.mode,amount,b.heatCap)
  if(m.school==='swarm'){
    if(m.shadowDouble){
      p.armDouble=hasShadowGauges(b)
      p.note='本回合下一张充能的日影／月影牌：新增槽值翻倍'
      return p
    }
    const sun=sunlit(b),moon=moonlit(b)
    if(m.finish){
      p.lanterns=[]
      if(payable(b,'sun')){setGauge(p,'sun',0);p.lanterns.push('hot')}
      if(payable(b,'moon')){setGauge(p,'moon',0);p.lanterns.push('cold')}
      p.note=p.lanterns.map(side=>side==='hot'?'热切5张':'冷切5张').join(' · ')
    }else{
      const hits=m.chase?b.lastHits?.[b.enemies[b.enemyIndex].instanceId]||0:m.hits||1
      p.hits=hits*(sun?2:1)
      if(m.wings){setGauge(p,'sun',b.sun*2);setGauge(p,'moon',b.moon*2)}
      if(m.drain&&moon)p.lifesteal=m.drain
      if(m.counter||m.drain&&sun)p.forceCrit=true
    }
    return p
  }
  if(m.school!=='twilight'||pick?.fizzle)return p
  if(m.dawn||m.eclipse||m.obsidian||m.sunwheel)chargeGauge(p,'sun',price.amount)
  if(m.dawn&&hasShadowGauges(b)&&!b.sun){
    chargeGauge(p,'sun',25)
    p.sunHits=2
  }
  if(m.eclipse&&sunlit(p))p.sunPower=150
  if(m.school==='twilight'&&m.sea&&sunlit(b)){
    // The only affected card is 日海. Lighting the sun on hit one is too late.
    const fullSunBank=sunAttack(b)===100
    p.sunPower=fullSunBank?280:220
    p.channel.full=fullSunBank
  }
  if(m.sunwheel&&sunlit(b)){
    p.sunHits=5
    p.forceCrit=true
    p.note='烈日 · 5击必暴'
  }
  if(m.obsidian&&price.mode==='solar'){
    p.attackGain=Math.max(0,p.heat-b.heatCap)-Math.max(0,b.heat-b.heatCap)
    if(p.attackGain)p.detail='攻击力 +'+p.attackGain+'% 至回合结束'
  }
  if(m.fence&&hasShadowGauges(b)){
    p.shieldSpend=b.block
    const points=Math.floor(b.block*100/Math.max(1,attack))
    const added=Math.max(0,Math.min(points,100-b.sun))
    if(added)chargeGauge(p,'sun',added)
    p.healPercent=points-added
    p.note='护盾 −'+p.shieldSpend+' · 日影 '+b.sun+' → '+p.sun+
      (p.healPercent?' · 恢复'+p.healPercent+'%最大生命值':'')
  }
  if(m.sunStrike){
    p.storeAttack=p.sun
    setGauge(p,'sun',0)
    p.note='耗尽日影 · 攻击力 +'+p.storeAttack+'%（3回合）'
  }
  if(m.counter){
    p.heat=p.heatUsed=0
    setGauge(p,'sun',0)
    p.forceCrit=sunlit(b)
  }
  if(m.offering&&pick){
    if(pick.change)p.note='本回合下次发动改为升温'+pick.amount+'%'
    else{
      chargeGauge(p,'sun',25)
      p.note='送入墓地 · 日影 '+b.sun+' → '+p.sun
    }
  }
  return p
}
