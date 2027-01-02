import {G,shadow} from './katana-schools.js'
import {venting} from './lotus.js'

export const finishTypes={
  lanterns:{name:'绯蝶·万灯',cost:'无费用',badge:'双满'},
  sunSea:{name:'日海',cost:'升温20%',badge:'+20'},
  fixed:{name:'升温终结',cost:'升温100%',badge:'+100'},
  shatter:{name:'终结技',cost:'排热50%',badge:'排50'},
  limit:{name:'连续升温',cost:'每击升温15%至上限',badge:'满热',step:15},
  use:{name:'连续排热',cost:'每击排热20%至用尽',badge:'排尽',step:20}
}
// A meter belongs to the current weapon; earned turn stamps belong to the character.
export const hasShadowGauges=b=>b?.arm==='daggers'
export const sunlit=b=>b?.sunTurn!=null&&b.sunTurn===b.turn
export const moonlit=b=>b?.moonTurn!=null&&b.moonTurn===b.turn
// Only a successfully played, physical butterfly starts or maintains a chain.
export const butterfly=m=>m?.school==='swarm'&&!m.shadowDouble
export const endsShadowBuffs=m=>!!(m?.finish||m?.counter)
const emptyChain={butterflyChain:false,sun:0,moon:0,sunTurn:null,moonTurn:null}
export function breakButterfly(b){if(b.butterflyChain)Object.assign(b,emptyChain)}
export function shadowView(b,d){return b?.butterflyChain&&!butterfly(d?.move)?{...b,...emptyChain}:b}
export function commitShadow(b,d){
  if(butterfly(d?.move))b.butterflyChain=true
  else breakButterfly(b)
}
export function gaugeLock(b,m){
  if(!m)return ''
  const equipped=hasShadowGauges(b)
  // Existing heat can arm a counter. Its own casting fee cannot satisfy entry.
  if(m.metric==='over'&&!b.heat&&(!equipped||!b.sun))return '需要热量或日影'
  if(m.metric==='moon'&&!b.heat&&(!equipped||!b.moon))return '需要热量或月影'
  if(!equipped&&(m.fence||m.shadowDouble||m.offering))return '需要装备双刀的武器槽'
  if((m.sunStrike||m.chilian)&&(!equipped||!b.sun))return '日影槽为空'
  if(m.drop&&(!equipped||!b.moon))return '月影槽为空'
  if(butterfly(m)){
    if(!sunlit(b)||!moonlit(b))return '需要日炎和月华同时生效'
    if(!equipped||b.sun!==100||b.moon!==100)return '双槽点数不足：需日影100、月影100'
  }
  return ''
}
export const sunAttack=b=>b?.sunAttack?.until>=b?.turn?b.sunAttack.percent:0
const gauges=b=>({sun:b.sun,moon:b.moon,sunTurn:b.sunTurn,moonTurn:b.moonTurn})
function setGauge(p,key,value,charge=false){
  if(!hasShadowGauges(p))return
  const next=Math.max(0,Math.min(100,value)),previous=p[key]
  // A carried stamp survives an ordinary weapon change or a partial recharge.
  if(next===100&&(previous<100||charge))p[key+'Turn']=p.turn
  p[key]=next
}
// Printed direction does not change when 月华 cools. Neither buff affects another weapon.
export function fee(b,d){
  const m=d.move,used=venting(b,d)?m.heat:m.finish==='use'?finishTypes.use.step:m.use
  const amount=used||finishTypes[m.finish]?.step||m.heat||0
  const mode=!amount?'none':used?m.school==='sleight'&&moonlit(b)?'cool':'vent':'heat'
  return {amount,mode,reserve:!!used}
}
export function sunChoice(s,source,left,discard,choices,automatic){
  const options=left.filter(id=>['twilight','sleight'].includes(G.definition(s,id).move?.school))
  const n=discard.length
  if(!options.length)return n&&(automatic||choices.length===n)?{source,discard,fizzle:true}:{reason:'需要另一张日影或月影手牌'}
  const id=choices[n]??(automatic?options[0]:null)
  if(id==null)return {options,source,discard}
  if(!options.includes(id)||!automatic&&choices.length!==n+1)return {reason:'请选择符合条件的手牌'}
  return {source,discard:[...discard,id]}
}
function pay(p,mode,n,cap){
  if(mode==='heat')p.heat=Math.min(Math.max(p.heat,cap),p.heat+n)
  else if(mode==='vent')p.heatUsed=Math.min(p.heat,p.heatUsed+n)
  else if(mode==='cool')p.heat=Math.max(p.heatUsed,p.heat-n)
}
const frame=p=>({heat:p.heat,heatUsed:p.heatUsed,...gauges(p)})
function shadowPlan(b,m,p,amount,pick,attack){
  const day=m.school==='twilight',key=day?'sun':'moon'
  const charge=n=>{
    if(!hasShadowGauges(p)||!(n>0))return
    if(b.shadowDouble)p.consumeDouble=true
    setGauge(p,key,p[key]+n*(b.shadowDouble?2:1),true)
  }
  pay(p,p.price.mode,amount,b.heatCap)
  if(pick?.fizzle)return p
  charge(p.price.amount)
  if((m.dawn||m.crescent)&&hasShadowGauges(b)&&!b[key]){charge(25);p.sunHits=2}
  const bright=day&&sunlit(p),cold=!day&&moonlit(p)
  if(m.offering&&pick){charge(25);p.note='送墓 · '+(day?'日影':'月影')+' '+b[key]+' → '+p[key]}
  if(m.moonGate){p.ward=cold?100:50;p.detail='护盾 +'+p.ward+'%'}
  if(m.fence){
    p.shieldSpend=b.block
    const n=Math.floor(b.block*100/Math.max(1,attack))
    p.healPercent=Math.max(0,p.sun+n-100)
    setGauge(p,'sun',p.sun+n,n>0)
    p.note='消耗护盾 '+p.shieldSpend+' · 日影 '+p.sun+' · 回复'+p.healPercent+'%生命'
  }
  if(m.sunStrike){p.storeAttack=p.sun;p.note='按当前日影 · 攻击力 +'+p.storeAttack+'%（3回合）'}
  if(m.obsidian){p.attackGain=Math.min(50,Math.max(0,p.heat-b.heat));p.detail='攻击力 +'+p.attackGain+'% 至回合结束'}
  if(m.eclipse&&bright)p.sunPower=150
  if(m.sunwheel&&bright)p.forceCrit=true
  if(m.counter){
    if(!day)p.moonCap=p.moon
    p.heat=p.heatUsed=0
    if(day){p.hits=bright?2:1;p.forceCrit=bright}
    else p.heatCap=Math.min(500+100*(b.greatCharges||0),b.heatCap-(b.lotusCap||0)-(b.bladeCap||0)-(b.moonCap||0)+p.moonCap)
  }
  if(m.lunarEclipse&&b.enemies[b.enemyIndex].airborne){
    const total=p.sun+p.moon
    p.sunPower=m.power+10*Math.max(0,total-100)
    p.slam=true
  }
  const powers=[],frames=[frame(p)]
  // Repeat damage, not fees or auxiliary effects; recorded frames contain only actual meter balances.
  const hit=n=>{for(let i=0;i<(bright?2:1);i++){powers.push(n);frames.push(frame(p))}}
  if(m.chilian||m.drop){
    // Snapshot the number of strikes and remaining opposite capacity. The old
    // overflow bonuses still scale identically; no strike transfers a point.
    let left=p[key],space=100-p[day?'moon':'sun']
    while(left>0){
      const take=Math.min(10,left),excess=Math.max(0,take-space)
      left-=take;space=Math.max(0,space-take)
      if(m.chilian){p.heatUsed=Math.max(0,p.heatUsed-excess);p.heat=Math.max(0,p.heat-excess)}
      hit(m.power*(m.drop?1+excess/10:1))
    }
  }else if(m.sea){
    const bank=bright&&sunAttack(b)===100,first=bank?280:bright?220:m.power
    for(let i=0;i<m.hits;i++)hit(!i||bank?first:first/4)
  }else if(m.surge){
    hit(m.power);for(let i=0;i<Math.floor(p.moon/10);i++)hit(40)
  }else if(m.tide&&cold){
    hit(m.power);for(let i=0;i<5;i++){pay(p,'cool',5);hit(25)}
  }else if(m.flood&&cold){
    hit(m.power);while(p.heat>p.heatUsed){pay(p,'cool',m.use);hit(m.power/4)}
  }
  if(powers.length){
    p.channel={frames,powers,full:true}
    // Paid 10-point slice repetition is explicit: unchanged gauge-frame values
    // can no longer distinguish an ordinary 赤练 from a doubled 日炎 strike.
    if(m.chilian||m.drop)p.channel.copies=bright?2:1
    p.hits=powers.length
  }
  else if(m.power&&bright)p.sunHits=2*(p.sunHits||m.hits||1)
  return p
}
export function planHeat(b,m,price,amount,pick,attack,heatLimit=b.heatCap){
  const p={arm:b.arm,turn:b.turn,heat:b.heat,heatUsed:b.heatUsed,heatCap:b.heatCap,...gauges(b),price}
  if(!hasShadowGauges(b))p.sun=p.moon=0
  if(shadow(m)&&gaugeLock(b,m))return p
  if(m.school==='twilight'||m.school==='sleight')return shadowPlan(b,m,p,amount,pick,attack)
  if(m.school==='swarm'){
    if(m.shadowDouble){
      for(const k of ['sun','moon'])setGauge(p,k,p[k]+25,true)
      p.armDouble=true;p.note='双槽各充25；本回合下张同系自然充能翻倍'
    }else{
      p.hits=m.chase?Math.min(12,b.lastHits?.[b.enemies[b.enemyIndex].instanceId]||0):m.hits||1
      if(m.drain)p.lifesteal=m.drain
      p.forceCrit=!!(m.drain||m.thinWing||m.counter)
      if(m.finish){p.lanterns=['hot','cold'];p.note='热切5张 · 冷切5张'}
    }
    return p
  }
  if(m.finish==='limit'||m.finish==='use'){
    const frames=[frame(p)]
    const room=price.mode==='heat'?heatLimit-p.heat:p.heat-p.heatUsed
    const hits=Math.max(1,Math.ceil(room/amount))
    for(let i=0;i<hits;i++){pay(p,price.mode,amount,heatLimit);frames.push(frame(p))}
    p.channel={frames,full:false}
  }else pay(p,price.mode,amount,heatLimit)
  return p
}
