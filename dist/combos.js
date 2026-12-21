import {G,cards,disciplines,keys,families,triggers,category,shadow} from './rules/katana-schools.js'
import {arsenal} from './rules/arsenal.js'
import {resonance,accent} from './rules/resonance.js'
import {ignition,venting,planLotus,castLotus,finishLotus} from './rules/lotus.js'
import {mirror} from './rules/mirror.js'
import {fee,planHeat,finishTypes,sunlit,moonlit,sunAttack} from './rules/sun.js'
export {disciplines,keys,families,category,finishTypes,shadow}
// A source check, not a hand/deck flag: borrowed cards, copies wielded by
// other weapons, summons and incarnations receive no greatsword privileges.
const swordBody=b=>b?.arm==='greatsword'&&!b.morph&&!b.summon
const trueCharge=(b,m)=>swordBody(b)&&m?.school==='lastlight'
const trueChargeLimit=(b,m)=>trueCharge(b,m)?2*b.heatCap:0
const trueChargeLock=(b,price,limit)=>limit&&b.heat>=limit&&(price?.mode==='heat'||price?.mode==='solar')?
  '真蓄已满（'+limit+'%），无法继续升温':''
const swordAttack=(b,ctx)=>swordBody(b)&&!ctx.dot&&!ctx.shadow&&!ctx.borrowed&&!ctx.clone&&
  (ctx.weaponHit||ctx.counter)&&ctx.card?.family==='greatsword'&&ctx.card.move?.school
const armorPierce=b=>Math.floor(Math.max(0,b.heat)/10)
const original=d=>d.origin||d.id
const enemy=b=>b.enemies[b.enemyIndex]
const floating=e=>e.hp>0&&e.airborne
export const inCombo=b=>!!(b?.comboHits||b?.enemies.some(floating))
export const available=b=>b.heat-b.heatUsed
export function pendingCharge(s,heat=s.battle.heat){
  const b=s.battle
  let counter=!b.summon&&b.wingGuard,blocks=b.summon?0:b.physicalBlocks||0,evades=b.summon?0:(b.evades||0)+(b.phantomEvades||0),sum=0
  for(const e of b.enemies)if(e.hp>0&&e.violet){
    if(counter)counter=false
    else if(blocks&&G.katana.physical(e.stage.element))blocks--
    else if(evades)evades--
    else sum+=G.chargeThreat(s,e,heat)
  }
  return sum
}
export const useBonus=(m,used)=>Math.min(10,Math.floor(used/10))*(m.finish?8:m.gate||m.drain?4:0)
const has=(s,key)=>s.graySlots.includes(key)&&s.souls.gray[key]>0
const note=(b,type,text,data={})=>b.events.push({turn:b.turn,type,text,...data})
export const overheated=b=>!!(b?.arm&&!b.summon&&(!b.freePractice||b.mirrorPractice||b.sunPractice||swordBody(b))&&b.heat>=b.heatCap)
export const heatLock='过热中，可排热、降温、以烈日升温、支付生命发动红莲或结束回合'
export const usesHeat=m=>!!m?.use||m?.finish==='use'
const practiceSkipsGates=b=>b.freePractice&&!swordBody(b)
export function practiceGateHint(b){
  if(!b.freePractice||b.mirrorPractice||b.sunPractice)return ''
  return practiceSkipsGates(b)?'自由试招，忽略起手门槛':'自由试招，仍需满足牌面热量门槛'
}
export function coolingRate(s){
  const b=s.battle
  const speed=b.playerSpeed*(b.states||[]).reduce((f,x)=>f*(x.speedFactor||1),1)/100
  return Math.max(1,Math.round(5*speed*(100+b.heatUsed+b.coolingBuff+(has(s,'gray_swift')?15:0)))/10)
}
const converted=p=>p?.price&&(p.price.changed||p.price.mode==='solar'||p.price.mode==='cool')
function costView(m,price,solarLimit=500){
  if(m.finish==='lanterns')return [finishTypes.lanterns.cost,finishTypes.lanterns.badge]
  if(m.fence)return ['消耗全部护盾','耗盾']
  if(m.sunStrike)return ['消耗全部日影','清日']
  if(m.metric==='moon')return ['消耗全部热量和月影','反']
  if(m.metric==='over')return ['消耗全部热量和日影','反']
  if(!price.amount)return ['无费用','无']
  const {mode,amount}=price
  const name=mode==='vent'?'排热':mode==='cool'?'降温':'升温'
  const step=m.chilian||m.drop||m.finish==='use'||m.finish==='limit'
  const until=step&&!m.chilian&&!m.drop?mode==='solar'?'至'+solarLimit+'%':mode==='heat'?'至上限':mode==='cool'?'至已排热量':'至用尽':''
  return [(step?'每击':'')+name+amount+'%'+until,(mode==='vent'?'排':mode==='cool'?'降':'+')+amount]
}
export function cardRule(d,p){
  if(d.mantle)return {label:families[d.family]+'魂卡 · 6击 · 热量70% · 已排热20%',text:'余热≥1% · 每场一次'}
  if(d.link)return {label:(d.link.reset?'轮回':d.link.family?'定向':'随机')+' · 上限+100%（最高500%） · '+(d.link.keep?'保留已排热量':'重置已排热量'),text:''}
  const m=d.move
  if(!m)return
  if(shadow(m)||converted(p)&&!p.as){
    const price=p?.price||fee({},d)
    const [cost,badge]=costView(m,price,p?.chargeLimit)
    const source=[price.changed?price.reserve?'祭暮':'祭晨':'',price.mode==='solar'?'烈日':price.mode==='cool'?'寒月':''].filter(Boolean)
    const label=[d.school,category(m),m.gate?'需'+m.gate+'%热量':'',...source,cost].filter(Boolean).join(' · ')
    return {label,badge,text:'',chain:accent(d)}
  }
  const fin=finishTypes[m.finish]
  const role=m.ignition||m.thousand?'终结技':fin?.name||category(m)
  const price=p?.vent&&!m.copy?'回手 · 排热'+m.heat+'%':m.ignition?'每次升温'+m.heat+'%':m.thousand?'每轮升温15%至上限':fin?.cost||(m.use?'排热'+m.use+'%':m.counter?'无需热量':'升温'+m.heat+'%')
  const required=m.gate&&!p?.vent?'需'+m.gate+'%热量 · ':''
  const gain=m.gate||m.finish?'每排热10%增伤'+useBonus(m,10)+'%，至多'+useBonus(m,100)+'%':''
  const loss=m.counter?'保热、保增益，重启连段':m.finish?'削盾×3 · 衰减'+m.loss+'%':m.power?
    '衰减 '+m.open+'%起手 / '+m.loss+'%接段':m.cooling?'保热 · 加速散热':m.heat?'':'保热'
  return {label:d.school+' · '+role+' · '+required+price,
    text:[gain,fin?.step&&!m.thousand?(m.trueRelease?'满蓄每击全额，否则后续每击25%':'后续每击25%'):'',loss].filter(Boolean).join(' · '),chain:accent(d)}
}
export function forecast(b,d,p){
  if(p.invalid&&!p.choosing)return p.invalid
  const lock=swarmLock(b,d.move)
  if(lock)return lock
  const full=trueChargeLock(b,p.price,p.chargeLimit)
  if(full)return full
  if(d.move?.copy&&p.as)return '照影 · '+p.as.copiedName+'　热量 '+b.heat+'% → '+p.heat+'% / '+p.heatCap+'%'
  if(d.mantle)return '化身 · 热量 '+b.heat+'% → 0% · 补正回满'
  if(shadow(d.move)||converted(p)){
    if(p.choosing)return '选择1张手牌查看效果'
    const price=p.price
    if(price?.mode==='vent'&&available(b)<(d.move.finish==='use'?1:price.amount))return '可用热量不足'
    if(price?.mode==='solar'&&!p.chargeLimit&&b.heat>=500&&!d.move.tide)return '热量已达500%'
    if(d.move.sleeve)return '抽牌后自选顺序　连锁结束清空月影'
    if(d.move.fence||d.move.sunStrike||d.move.shadowDouble)return p.note
    return [p.hits>1?p.hits+'击':'',p.forceCrit?'必暴击':'',p.moonCap?'上限 '+b.heatCap+'% → '+p.heatCap+'%':'',p.heat!==b.heat?'热量 '+b.heat+'% → '+p.heat+'%':'',
      p.chargeLimit&&price?.mode==='solar'?'真蓄极限 '+p.chargeLimit+'%':'',
      p.heatUsed!==b.heatUsed?'已排热 '+b.heatUsed+'% → '+p.heatUsed+'%':'',
      p.sun!==b.sun?'日影 '+b.sun+' → '+p.sun:'',p.moon!==b.moon?'月影 '+b.moon+' → '+p.moon:'',
      p.consumeDouble?'新增槽值翻倍':'',p.overheat?'过热':''].filter(Boolean).join('　')||p.note||'热量不变'
  }
  if(d.move?.counter)return '迎击 · 增伤+'+p.counterBonus+'% · 保留热量'+b.heat+'%'
  if(d.link)return '热量 '+b.heat+'%　上限 '+b.heatCap+'% → '+p.heatCap+'%　已排热 '+b.heatUsed+'% → '+p.heatUsed+'%'
  const pay=p.payment
  if(pay&&!pay.ok)return '需支付 '+pay.amount+' 点生命值'
  const payment=pay?'支付 '+pay.amount+'（'+(pay.shield?'盾−'+pay.shield+' ':'')+'生命−'+pay.hp+'）　':''
  if(usesHeat(d.move)||p.vent){
    const free=available(b),cost=p.vent?d.move.heat:d.move.use||1
    return payment+(p.channel?p.hits+'击　':'')+'热量 '+b.heat+'% 不变　可用 '+free+'%'+(free<cost?'':' → '+(b.heat-p.heatUsed)+'%')+
      (p.heatCap!==b.heatCap?'　上限 '+p.heatCap+'%':'')+(p.chargeFocus?'　'+p.note:'')
  }
  const heat=payment+(p.channel?p.hits+(d.move.thousand?'轮　':'击　'):'')+'热量 '+b.heat+'% → '+p.heat+'% / '+p.heatCap+'%'
  return heat+(p.chargeLimit?'（真蓄极限 '+p.chargeLimit+'%）':'')+(p.returns?'　'+(p.overheat?'过热 · ':'')+'回手排热'+d.move.heat+'%':p.overheat?'　过热 · 仍可排热':'　补正 '+b.scale+'% → '+p.scale+'%')
}
export function guide(){
  return '每回合初始上限100%，换武每次增加100%，最高500%。焚苑的额外上限另计。50%热量起攻击伤害+20%。过热和终结都不自动交回合。过热时仍可排热、降温或以烈日升温，红莲攻击可支付生命值发动；真蓄可以继续升温，最多至本回合名义上限的两倍。'
}
function clearChain(b){
  Object.assign(b,{cadence:[],comboHits:0,strikes:0,localStrikes:0,scale:100,played:{},chainCard:null,formIndex:0,
    lastStyle:null,lastTarget:null,lastHits:{},lastBase:0,lastHeat:0,riposte:0,entry:false,focus:0,lastUsed:false})
}
function endRound(b){
  b.sunTurn=b.moonTurn=null
  b.shadowDouble=false
  if(b.sunAttack?.until<=b.turn)delete b.sunAttack
}
function startRound(s,opening=false){
  const b=s.battle
  for(const e of b.enemies)delete e.lotusLayers
  if(b.lotusCap)b.heatCap-=b.lotusCap
  b.lotusCap=0
  b.lotusReturns={}
  if(!b.arm||b.summon&&!opening)return
  b.events||=[]
  if(opening)Object.assign(b,{sun:0,moon:0,sunTurn:null,moonTurn:null,sunAttack:null})
  b.shadowDouble=false
  if(b.sunAttack?.until<b.turn)delete b.sunAttack
  const counter=b.counterReady
  b.heatCap-=(b.moonCap||0)
  b.moonCap=Math.min(b.nextMoonCap||0,500-(counter?b.heatCap:100))
  delete b.nextMoonCap
  Object.assign(b,{swaps:0,passSwaps:0,entered:[],spent:[],aux:{},dawnFees:{},obsidian:0})
  if(!counter){
    clearChain(b)
    Object.assign(b,{weapons:[b.arm],flags:0,star:null,sand:0,gems:0,hunt:null,tint:null,
      heat:0,heatCap:100+b.moonCap,heatUsed:0,coolingBuff:0})
  }else{
    b.heatCap+=b.moonCap
    // The counter starts a fresh combo without losing the charged weapon or its buffs.
    Object.assign(b,{riposte:Math.max(b.riposte,counter.boost),comboHits:counter.hits,strikes:1,localStrikes:0,
      cadence:[{k:counter.style,name:G.katana.origin(s,counter.id),uid:counter.id,n:0}],chainCard:counter.id,lastStyle:counter.style,lastBase:counter.power,lastTarget:counter.target,
      scale:100,played:{},formIndex:0,lastHeat:0,lastUsed:false})
    b.maxCombo=Math.max(b.maxCombo||0,b.comboHits)
    delete b.counterReady
    note(b,'counter-turn','抢回合'+(b.riposte?' · 连段伤害+'+b.riposte+'%':''),{boost:b.riposte,combo:b.comboHits,heatCap:b.heatCap})
  }
  if(!b.summon)b.energy=0
}
function payment(s,d){
  const b=s.battle,m=d.move
  const percent=m?.blood?4:m?.school==='lotus'&&m.power&&b.heat>=b.heatCap&&!moonlit(b)&&!venting(b,d)?m.heat:0
  return percent?{...G.lifePayment(s,Math.ceil(G.actorMax(s)*percent/100)),percent}:null
}
function swarmLock(b,m){
  if(m?.school!=='swarm'||m.shadowDouble)return ''
  if(!sunlit(b)&&!moonlit(b))return '需要烈日或寒月'
  if(m.chase&&!b.lastHits?.[enemy(b).instanceId])return '本回合上一张攻击牌未命中该目标'
  return ''
}
function reason(s,d){
  const b=s.battle
  if(!b)return '尚未开战'
  if(G.chapterOne.cardAllowed(s,d)===false)return '外墙尚未解锁换武'
  if(d?.mantle)return G.forms.reason(b,d)
  if(b.morph&&d?.aspect!==b.morph.owner||!b.morph&&d?.aspect)return '仅化身时可用'
  if(!d||!d.move&&!d.link)return '这张牌不在当前武器牌组中'
  const m=d.move
  if(m?.fence&&!b.block)return '没有可转换的护盾'
  if((m?.sunStrike||m?.chilian)&&!b.sun)return '日影槽为空'
  if(m?.metric==='over'&&!b.sun&&!b.heat)return '需要热量或日影'
  if(m?.metric==='moon'&&!b.moon&&!b.heat)return '需要热量或月影'
  if(m?.drop&&!b.moon)return '月影槽为空'
  const why=swarmLock(b,m)||mirror.reason(s,d)
  if(why)return why
  const vent=venting(b,d),pay=payment(s,d),price=m&&fee(b,d)
  const charge=trueChargeLimit(b,m),full=trueChargeLock(b,price,charge)
  if(full)return full
  if(!charge&&price?.mode==='solar'&&b.heat>=500&&!m.tide)return '热量已达500%，无法以烈日升温'
  if(overheated(b)&&!charge&&!price?.reserve&&price?.mode!=='cool'&&m?.school!=='lotus'&&m?.finish!=='lanterns'&&!m?.fence&&m?.metric!=='over'&&m?.metric!=='moon')return heatLock
  if(d.link){
    if(d.link.family===b.arm)return '不能换入当前武器'
    if(d.link.reset&&b.resetUsed)return '轮回换武每场只能使用一次'
    if(d.link.reset&&!b.entered.length)return '先换武一次，才能重置'
    if(!arsenal.targets(b,d.link).length)return d.link.family?'本回合已换入'+families[d.link.family]:'本回合没有可换入的武器'
    return ''
  }
  if(d.family!==b.arm&&!mirror.held(b,d.id))return '当前武器不匹配'
  if(pay&&!pay.ok)return '无法足额支付'+pay.amount+'点生命值'
  if(practiceSkipsGates(b)&&!vent&&!m.mend&&m.school!=='mirror'&&!shadow(m))return ''
  if(!vent&&b.heat<d.gate)return '需'+d.gate+'%热量，差'+(d.gate-b.heat)+'%'
  if(price.mode==='vent'){
    if(m.finish==='use')return available(b)>0?'':'热量已用尽'
    if(price.amount>available(b))return '需排热'+price.amount+'%，差'+(price.amount-available(b))+'%'
  }
  return ''
}
function chemistry(tint,added){
  if(!tint||!added)return ''
  return ({'blue-red':'赤蓝 · 100%护盾','blue-gold':'蓝金 · 抽2张','gold-red':'赤金 · 下击+45%'})[[tint,added].sort().join('-')]||'同色 · 60%护盾'
}
// The same read-only preview drives the card, the recommendation and actual resolution.
// One loss per attacking card regardless of hit count or number of targets.
export function plan(s,d,i,choice){
  const b=s.battle,m=d.move
  const uid=b.hand[i]
  if(uid&&uid!==d.id&&G.katana.origin(s,uid)===d.id)d=G.definition(s,uid)
  let skill=d,pick
  if(mirror.needs(m)){
    pick=mirror.selection(s,d,choice,choice==null)
    if(pick.reason)return {invalid:pick.reason}
    if(pick.options){
      const p=calculate(s,d,i)
      mirror.preview(s,d,p,d)
      return {...p,invalid:'请选择另一张手牌',choosing:true,note:p.note||'选择1张手牌'}
    }
    if(pick.source!==d){
      const target=pick.source
      skill={...target,id:d.id,origin:original(d),name:d.name,copiedName:target.name,schoolId:'mirror',school:d.school}
    }
  }
  const view=skill.move?.school==='lotus'?lotusPreview(s):s
  const p=planMove(view,d,skill,pick,i)
  if(m?.school==='mirror'||b.clones?.length)mirror.preview(s,d,p,skill)
  if(p.sync!=null)p.note='全体 '+p.hits+'轮 · 本体＋'+p.sync+'具分身 · 每名敌人'+p.hits*(1+p.sync)+'击'
  if(skill.move?.shatter)p.note='全体 · 引爆'+p.hits+'具 · 基础'+p.hits*p.base+'%'
  if(p.echo)p.detail=[p.echo,p.detail].filter(Boolean).join(' · ')
  if(skill.move?.sleeve&&choice!=null){
    // Check the entire order, including nested draws, before touching the live piles or RNG.
    const path=(Array.isArray(choice)?choice:[choice]).slice(pick?.discard.length||0)
    const view=structuredClone({...s,checkpoint:null,lastBattle:null})
    const batch={path,at:0}
    const at=view.battle.hand.indexOf(d.id)
    if(at<0)return {invalid:'盈袖已离开手牌'}
    view.battle.hand.splice(at,1)
    resolve(view,d,{card:d,source:'player',damage:0},{...p,batch})
    if(batch.prompt)return {...p,choosing:true,prompt:batch.prompt,invalid:'请完成盈袖的选择'}
    if(batch.invalid||batch.at!==path.length)return {invalid:'盈袖的发动顺序已改变'}
    p.batch={path,at:0}
  }
  return p
}
function planMove(s,d,skill,pick,i){
  const b=s.battle,m=d.move,p=calculate(s,skill,i,pick)
  if(pick)p.choice=pick
  if(pick?.borrowed){
    // Keep each move's normal hit plan, but waive all activation payments.
    Object.assign(p,{heat:b.heat,heatUsed:b.heatUsed,heatCap:b.heatCap,delta:0,payment:null,returns:false,overheat:false})
    if(p.channel)p.channel.free=true
  }
  if(skill!==d){
    p.as=skill
    p.copyId=original(pick.source)
    const link=skill.link
    p.fizzle=pick.fizzle||link&&(!arsenal.targets(b,link).length||link.water&&b.waterTurn===b.turn)||
      skill.move?.pass&&!arsenal.targets(b,{}).length||skill.move?.reflect&&!!enemy(b).reflectionOf||skill.mantle&&b.soulSpent||
      skill.move?.chilian&&!b.sun||skill.move?.drop&&!b.moon||!!swarmLock(b,skill.move)
    p.price=fee(b,d)
    p.delta=p.price.mode==='cool'?-m.heat:m.heat
    p.heat=p.delta<0?Math.max(b.heatUsed,b.heat+p.delta):Math.min(b.heatCap,b.heat+p.delta)
    if(p.fizzle)p.heatCap=b.heatCap
    p.heatUsed=link&&!p.fizzle?p.heatUsed:b.heatUsed
    p.overheat=b.heat<b.heatCap&&p.heat>=p.heatCap
    p.payment=null;p.returns=false;p.reduction=0
    if(p.channel)p.channel={...p.channel,free:true}
    if(p.fizzle)p.note='复制目标当前无法生效'
  }
  return p
}
function calculate(s,d,i,pick){
  const source=pick?.source||d
  const b=s.battle,foe=enemy(b),m=d.move,copied=source!==d
  if(d.link){
    const options=arsenal.targets(b,d.link)
    return {heat:b.heat,heatCap:Math.min(500+(b.lotusCap||0),b.heatCap+100),heatUsed:d.link.keep?b.heatUsed:0,scale:b.scale,
      note:options.length?'可换入 '+options.map(k=>families[k]).join('、'):'无可用目标'}
  }
  if(d.mantle)return {heat:0,heatUsed:0,heatCap:b.heatCap,scale:100,note:G.forms.byBoss[d.mantle].rule}
  const form=m.forms?(b.formIndex||0)%5+1:0
  // A discarded red card keeps its current face. 照影 keeps its own cost and identity.
  const vent=venting(b,source),price=pick?.sleeve?{sleeve:true,mode:moonlit(b)?'cool':'heat',amount:15}:fee(b,source)
  if(form)price.amount=Math.max(3,m.heat/2**(form-1))
  const warmth=price.amount
  const discount=!price.sleeve&&price.mode==='heat'&&!m.finish&&m.school!=='mirror'&&!copied
  const raw=warmth>0&&discount&&has(s,'gray_blood')?Math.max(1,warmth-3):warmth
  const breath=raw>0&&discount&&has(s,'gray_breath')&&((b.cardsPlayed||0)+1)%3===0&&G.effectiveTypes(s,d).includes('刀')?Math.min(raw-1,s.souls.gray.gray_breath>=6?10:5):0
  const amount=form>1?Math.max(3,raw-breath):raw-breath
  const charge=pick?.borrowed||copied?0:trueChargeLimit(b,m)
  const p=planHeat(b,m,price,amount,pick,m.fence?G.actorAtk(s):0,charge||b.heatCap,charge||500)
  if(charge)p.chargeLimit=charge
  const release=charge&&m.trueRelease&&b.heat===charge&&price.mode==='vent'
  if(release)p.channel.full=true
  if(charge&&m.chargeFocus){
    p.chargeFocus=Math.max(0,Math.min(100,Math.floor(100*(b.heat-b.heatCap)/b.heatCap)))
    if(p.chargeFocus)p.note='蓄力下击 +'+p.chargeFocus+'%'
  }
  const {channel,heat,heatUsed,heatCap}=p
  const overheat=!!((!b.freePractice||b.mirrorPractice||b.sunPractice||swordBody(b))&&b.heat<heatCap&&heat>=heatCap)
  const mix=chemistry(b.tint,m.tint)
  const bond=copied?null:resonance(b,d),targetMode=release||bond?.sweep||m.eclipse&&p.sunPower?'all':d.targetMode
  Object.assign(p,{delta:price.mode==='heat'&&!channel?amount:heat-b.heat,overheat,mix,scale:Math.min(100,b.scale+(bond?.restore||0)),
    note:p.note||mix,breath,bond,targetMode,vent,payment:payment(s,d),reduction:warmth-amount})
  if(d.schoolId==='oboro'&&!m.pursuit)p.pursuits=b.hand.filter(uid=>G.definition(s,uid).move?.pursuit)
  if(m.use&&price.mode==='vent'&&price.amount<=available(b)&&!p.detail)p.detail='排热后强攻+'+useBonus({gate:true},heatUsed)+'% · 终结+'+useBonus({finish:true},heatUsed)+'%'
  if(copied)p.as=d
  if(m.school==='lotus')planLotus(s,d,p)
  if(m.counter){
    const shield=b.block+Math.round(G.actorAtk(s)*(m.shield||0)/100)+Math.round(G.actorAtk(s)*(bond?.ward||0)/100)
    p.counterBonus=m.metric==='moon'||m.metric==='dodge'?0:m.metric==='over'?Math.max(0,b.heat-b.heatCap):Math.min(200,m.metric==='heat'?b.heat:shield*2)
    if(p.moonCap)p.detail='下回合热量上限 +'+p.moonCap+'%'
    p.returnPower=m.counter*(1+p.counterBonus/100)*(1+b.focus/100)
    p.note=(m.metric==='shield'?'盾值'+shield+' · 防反全体':'反击全体')+Math.round(p.returnPower)+'%'+(p.forceCrit?' · 必暴击':'')+(b.focus?' · 蓄力+'+b.focus+'%':'')
    if(m.metric==='dodge')p.note='闪避 · 反击攻击者'+Math.round(p.returnPower)+'%×'+p.hits+' · 必暴击'
  }
  const x=d.aspect&&b.morph?G.forms.preview(b,m):null
  if(x){p.aspect=x;p.detail=x.info}
  if(!m.power)return p
  const vortex=m.vortex&&foe.airborne,burst=m.finalCut&&b.enemies.some(floating)
  const boosted=!!(p.sunHits||p.sunPower||p.attackGain||p.physicalBlock||channel?.powers?.length>1||vortex||burst||m.when&&(bond?.trigger||triggers[m.when][1](b,i,m)))
  if(vortex)p.draw=1
  const spent=m.spend?Math.floor(b.block*m.spend/100):0
  const base=(bond?.power||0)+(x?.power||0)+(form===5?70:vortex?20:p.sunPower||m.power)+(boosted&&m.plus||0)+
    (p.seedPower||0)+(m.perExtraMirror||0)*Math.max(0,(b.clones?.length||0)-1)+(m.pluck||0)*thornCount(foe)+
    (m.crush||0)*b.gems+(m.time||0)*b.sand+(m.spectrum||0)*Math.min(4,b.weapons.length+(bond?.spectrum||0))+
    (b.flags&&b.flag==='gold'?35:0)+Math.min(200,Math.round(b.lastBase*(m.echo||0)/100))+
    Math.min(300,Math.round(100*spent/Math.max(1,s.atk)))
  const repeated=!!b.played[original(d)]
  const loss=b.strikes?m.loss:m.open
  const scale=Math.min(100,Math.max(30,Math.round(b.scale*(100-loss)/100*(repeated?.88:1)))+(x?.restore||0)+(bond?.restore||0))
  const bonus=useBonus(m,b.heatUsed)
  const factor=b.scale/100*(b.heat>=50?1.2:1)*(1+b.riposte/100)*(1+b.focus/100)*(1+bonus/100)
  const rate=factor*(x?.mult||1)*(1+(bond?.amp||0)/100)
  const power=base*rate,hits=p.hits??p.casts??((p.seedHits||0)+(bond?.hits||0)+(channel?channel.frames.length-1:form===5?3:vortex?5:burst?4:p.sunHits||m.hits||1)+(x?.hits||0))
  if(m.ignition&&hits>1&&b.heat<50&&price.mode!=='cool')p.hotPower=power*1.2
  if(m.ignition&&hits>1&&price.mode==='cool'&&b.heatUsed<50&&b.heat-(hits-1)*m.heat<50)p.coldPower=power/1.2
  if(burst)p.finalPower=m.finalCut*rate
  if(targetMode==='all'&&m.when==='air'&&!bond?.trigger)p.airBonus=m.plus*rate
  const target=m.scatter?'随机':targetMode!=='all'?'单体':m.school==='lotus'&&b.enemies.length>1?'全体 · 当前目标':'全体'
  const marks=m.markBonus?foe.oboroMarks||0:0,perMark=(m.markBonus||0)/100
  const defense=(1+(foe.exposed||0)/100)*(1+((foe.shattered?G.court.vulnerability:0)+(foe.zenithVulnerability||0))/100)
  const preview=Math.round((power*(1+marks*perMark)+(p.ignition||0))*defense)
  let text=target+preview+'%'+(hits>1?channel&&!channel.full?' + '+Math.round(preview/4)+'%×'+(hits-1):'×'+hits:'')+(bond?.crit||x?.crit||boosted&&m.crit?' · 必暴击':'')
  if(m.ramp){
    p.ramp=m.ramp*rate
    text='单体'+hits+'击 · 连中 '+Array.from({length:hits},(_,i)=>Math.round((power+p.ramp*i)*defense)+'%').join(' → ')
  }
  if(m.drain)text+=(p.forceCrit?' · 必暴击':'')+(p.lifesteal?' · 吸血'+p.lifesteal*100+'%':'')
  if(m.burial)text+=' · 生命≤30%时翻倍'
  if(p.hotPower)text='单体'+preview+'% + '+Math.round((p.hotPower+(p.ignition||0))*defense)+'%'+(hits>2?'×'+(hits-1):'')
  if(p.coldPower)text='单体'+preview+'%'+(hits>2?'×'+(hits-1):'')+' + '+Math.round((p.coldPower+(p.ignition||0))*defense)+'%'
  if(channel?.powers){
    p.totalBase=channel.powers.reduce((sum,n)=>sum+n,0)
    text=target+hits+'击 · 合计'+Math.round(power*p.totalBase/m.power*defense)+'%'
  }
  if(burst)text='全体4击 · 末刀砸落'
  if(p.slam)text+=' · 蓄力砸落'
  else if(foe.airborne&&perMark&&hits>1){
    const total=power*hits*(1+(marks+(hits-1)/2)*perMark)
    text='单体'+hits+'击 · 合计'+Math.round(total*defense)+'%'
  }
  return {...p,base,form,spent,hits,bonus,power,scale,boosted,repeated,note:text,
    detail:[p.detail,boosted&&m.when?triggers[m.when][0]:'',marks?'胧标记+'+marks*m.markBonus+'%':'',vortex?'浮空 · 抽1张':'',foe.airborne&&(p.slam||m.slam)?'砸落 +'+G.katana.slamDamage(foe,(foe.oboroMarks||0)+(burst?4:0)):'',b.heat>=50?'高热+20%':'',bonus?'排热增伤+'+bonus+'%':'',b.riposte?'反击+'+b.riposte+'%':'',b.focus?'蓄力+'+b.focus+'%':'',foe.exposed?'破绽+'+foe.exposed+'%':'',foe.shattered?'虚弱+'+G.court.vulnerability+'%':'',mix].filter(Boolean).join(' · ')}
}
const thornCount=e=>e.states.find(x=>x.id==='荆棘')?.stacks||0
function stack(s,e,m){
  if(!e?.hp)return
  if(m.thorn){
    const stacks=Math.min(4,thornCount(e)+m.thorn)
    e.states=e.states.filter(x=>x.id!=='荆棘')
    e.states.push({id:'荆棘',source:'player',stacks,clock:'enemy-action',remaining:2,damage:Math.round(s.atk*.2)})
  }
}
function resolve(s,d,ctx,p){
  const b=s.battle,skill=p.as||d
  delete b.dawnFees[d.id]
  if(!b.summon)mirror.begin(s,d,ctx,p,replay)
  // A repeat can change both the seeds and the surviving target before the main attack.
  if(skill.move?.school==='lotus'&&b.mirrorLast&&b.clones?.length)Object.assign(p,planMove(s,d,skill,p.choice))
  if(p.as&&(skill.link||skill.mantle||p.fizzle))b.heat=p.heat
  if(p.fizzle)return
  if(d.link?.water)b.waterTurn=b.turn
  ctx.card=skill
  applyMove(s,skill,ctx,p)
  ctx.card=d
  if(ctx.record)Object.assign(ctx.record,{draw:p.draw,gain:p.gain,casts:p.casts,ward:p.ward,healPercent:p.healPercent})
  if(skill.move?.sleeve||p.lanterns){
    mirror.finish(s,ctx)
    delete ctx.record
    if(p.lanterns)lanterns(s,ctx,p.lanterns)
    else sleeve(s,ctx,p.batch)
  }
}
function lanterns(s,parent,sides){
  const b=s.battle,order=sides.flatMap(side=>arsenal.borrow(s,side))
  note(b,'lanterns','万灯 · '+order.map(id=>cards[id].name).join('、'),{sides,order})
  for(const id of order){
    if(!enemy(b).hp){
      const next=b.enemies.findIndex(e=>e.hp>0)
      if(next<0)break
      G.selectEnemy(s,next)
    }
    const d={...G.definition(s,id),origin:id},p=planMove(s,d,d,{source:d,borrowed:true},0)
    const ctx={card:d,source:'player',damage:0,borrowed:true}
    b.resolvingCard=id
    G.startCard(s,d,p,0)
    resolve(s,d,ctx,p)
    G.finishCard(s,ctx,0)
    mirror.finish(s,ctx)
    if(!b.freePractice)extras(s,d,p)
    parent.damage+=ctx.damage
    b.chainCard=id
  }
  b.resolvingCard=parent.card.id
}
// Each layer chooses its entire order after drawing. Only a nested 盈袖 sees the new hand.
function sleeve(s,parent,batch){
  const b=s.battle,sent=b.hand.filter(id=>G.definition(s,id).move?.school==='sleight')
  b.hand=b.hand.filter(id=>!sent.includes(id))
  for(const id of sent){
    mirror.put(s,id,'discard')
    b.spent.push(id)
    delete b.dawnFees[id]
  }
  const before=b.hand.length
  if(sent.length)G.effect(s,{op:'draw',amount:sent.length})
  const drawn=b.hand.slice(before)
  note(b,'sleeve-draw','盈袖 · 送墓'+sent.length+'张，抽'+drawn.length+'张',{sent,drawn})
  const order=[]
  function choose(options,target=false){
    if(!batch)return options[0]
    const id=batch.path[batch.at]
    if(id===undefined){
      batch.prompt={options,order,drawn,target,hand:b.hand,heat:b.heat,moon:b.moon,sun:b.sun}
      if(target)batch.prompt.prices=options.map(id=>fee(b,G.definition(s,id)))
      return
    }
    if(!options.includes(id)){batch.invalid=true;return}
    batch.at++
    return id
  }
  while(order.length<sent.length){
    const id=choose(sent.filter(uid=>!order.includes(uid)))
    if(!id)return
    order.push(id)
  }
  for(const id of order){
    const d=G.definition(s,id),m=d.move
    if(!enemy(b).hp){
      const next=b.enemies.findIndex(e=>e.hp>0)
      if(next>=0)G.selectEnemy(s,next)
    }
    let pick={source:d}
    if(m.offering){
      pick=mirror.selection(s,d,[],!batch)
      if(pick.options){
        const uid=choose(pick.options,true)
        if(!uid)return
        pick=mirror.selection(s,d,[uid])
      }
    }
    const fizzle=!!(pick.reason||m.drop&&!b.moon||m.power&&!enemy(b).hp)
    const p=planMove(s,d,d,{...pick,source:d,sleeve:true,fizzle})
    p.batch=batch
    const ctx={card:d,source:'player',damage:0,fromSleeve:true}
    G.startCard(s,d,p,0)
    if(fizzle){
      b.heat=p.heat
      note(b,'school-combo','仅支付费用',{source:original(d),heat:b.heat,sleeve:true,fizzle:true})
      continue
    }
    b.resolvingCard=id
    resolve(s,d,ctx,p)
    if(batch?.prompt||batch?.invalid)return
    G.finishCard(s,ctx,0)
    mirror.finish(s,ctx)
    parent.damage+=ctx.damage
    b.chainCard=id
  }
  b.moon=0
  b.moonTurn=null
  b.resolvingCard=parent.card.id
  note(b,'sleeve-end','盈袖 · 清空月影',{order})
}
// Preview fixed hits and seed changes on copies, without rolling damage or spending resources.
function lotusPreview(s){
  const b=s.battle,last=b.mirrorLast
  if(!b.clones?.length||!last)return s
  const active=mirror.participants(s,last)
  if(!active.length)return s
  const landed=new Map()
  for(const h of last.hits)landed.set(h.target,(landed.get(h.target)||0)+mirror.repeatDamage(h))
  const enemies=b.enemies.map(e=>({...e}))
  const index=enemies.findIndex(e=>e.instanceId===last.target&&e.hp>0)
  const view={...s,battle:{...b,enemies,enemyIndex:index<0?b.enemyIndex:index}}
  if(last.card.move?.school==='lotus')for(const clone of active){
    const p=repeatPlan(view,last,clone)
    finishLotus(view,last.card,p,enemy(view.battle),landed)
  }
  for(const e of enemies){
    if(b.sparring==='infinite'&&!e.reflectionOf)continue
    const damage=(landed.get(e.instanceId)||0)*active.length
    if(damage>=e.hp+(e.enemyBlock||0)+(e.violet||0))e.hp=0
  }
  const next=enemies[b.enemyIndex].hp>0?b.enemyIndex:enemies.findIndex(e=>e.hp>0)
  view.battle.enemyIndex=next<0?b.enemyIndex:next
  return view
}
function repeatPlan(s,last,clone){
  const b=s.battle
  const p={vent:last.vent,form:last.form,bond:last.bond,mix:last.mix||'',draw:last.draw,gain:last.gain,
    scale:b.scale,heat:b.heat,heatUsed:b.heatUsed,heatCap:b.heatCap,delta:0,repeat:last,ward:last.ward,healPercent:last.healPercent}
  if(last.card.move.school==='lotus'){
    planLotus(s,last.card,p,clone)
    p.returns=false
  }
  return p
}
function replay(s,last,ctx){
  const b=s.battle,d=last.card
  mirror.repeatUtility(s,last)
  if(!d.move||d.mantle)return
  const p=repeatPlan(s,last,ctx.clone)
  applyMove(s,d,ctx,p)
  if(!b.freePractice)extras(s,d,p)
}
function applyMove(s,d,ctx,p){
  if(d.link||d.mantle)return
  const b=s.battle,m=d.move,foe=enemy(b),echo=ctx.echo
  const effect=e=>G.effect(s,e,ctx)
  const shield=n=>effect({op:'shield',ratio:n/100})
  if(p.payment)effect({op:'life_cost',amount:p.payment.amount})
  if(p.aspect)G.forms.apply(s,m,p)
  if(!echo&&(p.casts==null&&!p.channel||p.as)){
    b.heat=p.heat
    b.heatUsed=p.heatUsed
  }
  if(!echo){
    b.lastUsed=!p.as&&p.price.mode==='vent'
    b.formIndex=p.form||0
    if(p.attackGain&&!p.as)b.obsidian=p.attackGain
  }
  if(m.evade)b.evades=(b.evades||0)+m.evade
  if(m.cooling)b.coolingBuff=Math.max(m.cooling,b.coolingBuff)
  if(m.power||echo&&m.counter){
    if(p.spent)b.block-=p.spent
    const from=b.events.length
    if(!echo)b.lastHits={}
    ctx.forceCrit=p.forceCrit||p.bond?.crit||p.aspect?.crit||p.boosted&&m.crit
    ctx.lifesteal=p.lifesteal
    ctx.weaponHit=true
    ctx.lift=!p.slam&&!!(m.lift||p.bond?.air)
    ctx.slam=!!(p.slam||m.slam)
    const wasAirborne=!!foe.airborne
    const strike=(cast,power=p.power)=>effect({op:'damage',mult:power/100,hits:cast?1:p.hits,cast,channel:p.channel,targetMode:p.targetMode,
      airBonus:p.airBonus,finalPower:p.finalPower,ramp:p.ramp})
    if(echo)mirror.damage(s,ctx)
    else if(m.school==='lotus')castLotus(s,m,p,strike)
    else strike()
    const hits=b.events.slice(from).filter(e=>e.type==='damage'&&e.skillId===d.id)
    const landed=new Set(hits.map(e=>e.target))
    if(m.burial&&!echo&&!p.as&&foe.hp<=0&&landed.has(foe.instanceId)){
      p.returns=true
      p.note='蝶葬 · '+hits.length+'击 · 击杀回手'
    }
    if(p.finalPower&&!hits.some(e=>e.hit===4)){
      p.boosted=false
      p.finalPower=0
      p.hits=m.hits
      p.note='全体3击'
    }
    for(const e of b.enemies)if(landed.has(e.instanceId)){
      delete e.exposed
      stack(s,e,d.aspect==='lord_6'&&!m.pluck?{...m,thorn:(m.thorn||0)+1}:m)
    }
    if(m.school==='oboro'&&m.lift&&wasAirborne&&landed.has(foe.instanceId))p.gain=true
    if(m.school==='lotus')finishLotus(s,d,p,foe,landed,ctx)
    if(m.pluck&&landed.has(foe.instanceId))foe.states=foe.states.filter(x=>x.id!=='荆棘')
    if(m.crush)b.gems=0
    if(m.time)b.sand=0
    if(m.track)b.hunt=foe.instanceId
    if(m.when==='star'&&p.boosted)b.star=null
    if(!echo&&b.star>0)b.star--
    if(!echo&&b.flags){
      if(b.flag==='blue')shield(45)
      b.flags--
    }
    if(!echo){
      b.entry=false;b.focus=0;b.strikes++;b.localStrikes++
      b.played[original(d)]=true;b.scale=p.scale
      b.lastTarget=foe.instanceId;b.lastStyle=d.schoolId||m.school;b.lastHeat=p.as?25:p.vent?0:m.heat
      b.lastBase=p.totalBase??(p.finalPower?p.base*m.hits+m.finalCut:p.base*(p.channel&&!p.channel.full?1+(p.hits-1)/4:p.hits))
    }
  }else{
    if(m.mend)finishLotus(s,d,p,foe,null,ctx)
    if(m.mark)foe.exposed=Math.max(foe.exposed||0,m.mark)
    if(m.slow)effect({op:'state',id:'slow',duration:1,data:{speedFactor:1-m.slow/100}})
    stack(s,foe,m)
  }
  if(shadow(m)){
    if(!echo){
      if(p.physicalBlock)b.physicalBlocks=(b.physicalBlocks||0)+1
      if(p.moonCap)b.nextMoonCap=p.moonCap
      if(m.retrieve){
        for(const school of [sunlit(b)&&'sleight',moonlit(b)&&'twilight']){
          if(!school)continue
          const pool=b.discard.filter(id=>G.definition(s,id).move?.school===school)
          if(!pool.length)continue
          const id=pool[Math.floor(G.rng(s)*pool.length)]
          b.discard.splice(b.discard.indexOf(id),1)
          b.spent=b.spent.filter(uid=>uid!==id)
          b.hand.unshift(id)
          b.cardAcquisition[id]='search'
          p.recovered=true
          note(b,'card-recovered','归蝶 · 取回「'+G.definition(s,id).name+'」',{id,school})
        }
        if(!b.freePractice)mirror.trim(s)
      }
      Object.assign(b,{sun:p.sun,moon:p.moon,sunTurn:p.sunTurn,moonTurn:p.moonTurn})
      if(p.consumeDouble)b.shadowDouble=false
      if(p.armDouble)b.shadowDouble=true
      if(p.shieldSpend)b.block-=p.shieldSpend
      if(p.storeAttack)b.sunAttack={percent:p.storeAttack,until:b.turn+2}
    }
    if(p.ward)shield(p.ward)
    if(p.healPercent&&(!m.fence||!echo))effect({op:'heal',ratio:p.healPercent/100})
  }
  if(m.gem)b.gems=Math.min(4,b.gems+m.gem)
  if(m.sand)b.sand=Math.min(3,b.sand+m.sand)
  if(m.star)b.star=m.star
  if(m.flag){b.flags=2;b.flag=m.flag}
  if(!m.power&&(m.lift||p.bond?.air)){
    foe.airborne=true
    if(!echo&&!ctx.borrowed&&swordBody(b)&&m.school==='zenith')G.katana.launchZenith(foe)
  }
  if(m.focus||p.chargeFocus)b.focus=Math.max(b.focus,m.focus||p.chargeFocus)
  if(m.shield)shield(m.shield)
  if(m.heal)effect({op:'heal',ratio:m.heal/100})
  if(m.tint){
    if(p.mix.startsWith('赤蓝'))shield(100)
    if(p.mix.startsWith('同色'))shield(60)
    if(p.mix.startsWith('赤金'))b.focus=Math.max(b.focus,45)
    b.tint=p.mix&&!p.bond?.tint?null:m.tint
  }
  const r=p.bond
  if(!echo&&disciplines[m.school]){
    b.cadence=[...(b.cadence||[]).slice(-1),{k:d.schoolId||m.school,name:original(d),uid:d.id,n:r?.n||0}]
  }
  if(r){
    if(r.thorn)stack(s,foe,r)
    if(r.ward)shield(r.ward)
    if(r.focus)b.focus=Math.max(b.focus,r.focus)
    if(r.heal)effect({op:'heal',ratio:r.heal/100})
    if(r.expose)foe.exposed=Math.max(foe.exposed||0,r.expose)
    if(r.gems)b.gems=Math.min(4,b.gems+r.gems)
    if(r.entry)b.entry=true
    if(r.stars)b.star=Math.max(0,(b.star??2)-r.stars)
    if(r.track)b.hunt=foe.instanceId
    if(r.restore)b.scale=echo?Math.min(100,b.scale+r.restore):p.scale
    if(r.sand)b.sand=Math.min(3,b.sand+r.sand)
  }
  if(echo)return
  if(m.counter){
    const sheathed=original(d)==='katana_isshin'&&G.katana.origin(s,b.chainCard)==='katana_sheathe'
    b.isshin={card:d,mult:p.returnPower/100,bonus:p.counterBonus,boost:m.boost,sheathed,forceCrit:p.forceCrit,hits:p.hits}
    b.playerATB=0
    note(b,'stance-start','迎击 · 反击成功后立刻抢回合')
  }
  if(m.finish)note(b,'technique-finish',p.as?'照影 · '+d.copiedName:m.shatter||m.thousand||p.lanterns?p.note:m.sea?'全体浮空 · '+p.hits+'击':p.vent?'排热终结 · 排热'+m.heat+'%':finishTypes[m.finish].name+' · '+(p.channel||p.casts?p.hits+'击':'升温100%'),{id:original(d),step:b.strikes,channel:p.channel})
  if(p.overheat){
    note(b,'overheat','过热 · 仍可排热',{heat:b.heat,limit:b.heatCap})
    G.log(s,'热量达到'+b.heat+'% · '+(swordBody(b)?'过热，真蓄仍可升温至'+(2*b.heatCap)+'%':heatLock))
  }
  if(p.returns&&m.school==='lotus')note(b,'lotus-return','回手 · 排热'+m.heat+'%',{instanceId:d.id,amount:m.heat})
  note(b,'school-combo',p.note,{source:original(d),boosted:!!p.boosted,heat:b.heat,scale:b.scale,
    sleeve:!!ctx.fromSleeve,...(trueCharge(b,m)&&!p.as&&!ctx.borrowed&&b.heat>b.heatCap?{chargeLimit:2*b.heatCap}:{}),
    solar:!p.as&&(p.price.mode==='solar'||m.sea&&p.price.mode==='vent'&&p.heat>p.channel.frames[0].heat),
    bond:r?(r.n===2?'极意 · ':'连携 · ')+r.name:p.aspect?.link,rank:r?.n,channel:m.chilian||p.channel?.powers?p.channel:undefined})
}
// Snapshot the hand before the main card. Retrieve extras before discarding any pursuit.
function pursue(s,held,ctx){
  const b=s.battle
  if(!held?.length)return
  const target=()=>{
    if(enemy(b).hp>0)return enemy(b)
    const next=b.enemies.findIndex(e=>e.hp>0)
    if(next<0)return
    G.selectEnemy(s,next)
    return enemy(b)
  }
  if(!target())return
  if(enemy(b).airborne){
    for(let i=0;i<2;i++){
      const id=arsenal.seek(s,c=>c.move?.pursuit,{recover:true,excluded:true})
      if(!id)break
      held.push(id)
    }
  }
  for(const id of held){
    const i=b.hand.indexOf(id),foe=target()
    if(!foe)break
    if(i<0)continue
    const card=G.definition(s,id),name=card.name+'追击'
    b.hand.splice(i,1)
    note(b,'card-start',name,{id:original(card),instanceId:id,name,pursuit:true,scale:b.scale,heat:b.heat,
      air:!!foe.airborne,targetSide:'enemy',targetMode:'single',targets:[foe.instanceId],cost:0})
    const before=b.comboHits,chase={card,source:'player',pursuit:true,weaponHit:true,damage:0}
    b.lastHits={}
    const mult=card.move.pursuit/100*b.scale/100*(b.heat>=50?1.2:1)*(1+b.riposte/100)
    G.effect(s,{op:'damage',mult,targetMode:'single'},chase)
    if(b.comboHits>before)delete foe.exposed
    ctx.damage+=chase.damage
    G.finishCard(s,chase,0)
  }
}
function after(s,d,p,ctx){
  const b=s.battle
  b.chainCard=d.id
  if(p.fizzle)return arsenal.fill(s)
  d=p.as||d
  if(d.mantle)return G.forms.enter(s,d)
  if(d.link)return arsenal.swap(s,d,p)
  if(p.passed)return arsenal.swap(s,{link:{pass:true}},p)
  pursue(s,p.pursuits,ctx)
  if(b.freePractice)return
  if(d.move.sleeve||p.recovered||d.move.burial&&p.returns){
    // A role-based search must not exchange the cards just drawn or returned to hand.
    if(b.hand.length<5)G.effect(s,{op:'draw',amount:5-b.hand.length})
    return
  }
  if(p.bond?.returnCard){
    const i=b.discard.indexOf(p.bond.prior)
    if(i>=0&&b.hand.length<arsenal.ceiling(s)){
      const uid=b.discard.splice(i,1)[0]
      b.spent=b.spent.filter(id=>id!==uid)
      b.hand.push(uid)
    }
  }
  arsenal.fill(s)
  extras(s,d,p)
}
function extras(s,d,p){
  const b=s.battle,m=d.move
  // Bonus draws happen on top of the normal refill, including the card from a search.
  const max=arsenal.ceiling(s)
  if(b.hand.length<max){
    if(m.seek==='katana_isshin')arsenal.seek(s,c=>original(c)===m.seek,{recover:true})
    else if(m.seek||p.bond?.seek)arsenal.seek(s,c=>c.link&&arsenal.targets(b,c.link).length)
    if(m.otherSchool||p.gain){
      const pool=(m.otherSchool?[...disciplines.lotus.cards,...disciplines.mirror.cards]:disciplines.oboro.cards)
        // In the opening campaign, 升月 recalls a technique from the equipped
        // 胧月 deck; it cannot teach an unseen secret or silently add 残心 to
        // a pure build. 残心 deliberately borrows from the two other schools.
        .filter(id=>G.chapterOne.cardAllowed(s,cards[id])&&(!G.chapterOne.active(s)||m.otherSchool||s.loadouts.katana.includes(id)))
      const id=pool[Math.floor(G.rng(s)*pool.length)]
      G.effect(s,{op:'generate',id,overrides:{excludeAfterUse:true}})
      note(b,'card-granted','获得「'+cards[id].name+'」',{id})
    }
  }
  const bonus=(p.bond?.draw||0)+(m.draw||0)+(p.draw||0)+(p.mix.startsWith('蓝金')?2:0)
  if(bonus&&b.hand.length<max)G.effect(s,{op:'draw',amount:Math.min(max-b.hand.length,bonus)})
}
// A recommendation never restricts which playable cards can continue a chain.
function hint(s,auto=false){
  const b=s.battle
  if(!b||b.summon||b.freePractice||!b.arm)return -1
  const soul=G.forms.pending(s)
  const nearLimit=b.heatCap-b.heat<=24,canExpand=b.heatCap<500
  let at=-1,best=0
  for(const [i,id] of b.hand.entries()){
    const d=G.definition(s,id)
    if(reason(s,d))continue
    const m=d.move
    if(d.mantle)return i
    // At the cooling floor two 回环 attacks can retrieve each other forever in a practice demo.
    if(moonlit(b)&&b.played[original(d)]&&resonance(b,d)?.returnCard)continue
    if(m?.blood&&s.hp<=s.maxhp*.2)continue
    if(m?.school==='lotus'){
      const pay=payment(s,d)
      // Reserve enough health to survive the charge if the attack misses.
      if(pay){
        const threat=auto?pendingCharge(s,plan(s,d,i).heat):0
        // A covered charge needs no life payment or extra overheat.
        if(auto&&(!enemy(b).violet||!threat))continue
        if(s.hp-pay.hp-Math.max(0,threat-(b.block-pay.shield))<=s.maxhp*.2)continue
      }
    }
    let score=0
    if(d.link){
      const go=!b.swaps&&b.localStrikes>=3
      score=(go?500:nearLimit&&canExpand?350:1)+(d.link.keep&&b.heatUsed?5:0)+(d.link.family?2:0)
    }else if(m.wings&&(b.sun>=50&&b.sun<100||b.moon>=50&&b.moon<100))score=565
    else if(m.breaker&&enemy(b).violet)score=560
    else if(m.finish==='lanterns')score=sunlit(b)&&moonlit(b)?555:445
    else if(m.sea&&sunlit(b))score=550
    else if(m.metric==='over'&&b.heat>b.heatCap)score=540
    else if(m.shadowDouble&&!b.shadowDouble&&(b.sun<100||b.moon<100))score=225
    else if(m.fence&&b.block>0&&b.sun<100)score=210
    else if(m.sunStrike&&b.sun===100&&!sunlit(b))score=220
    else if(m.lunarEclipse&&(enemy(b).airborne||moonlit(b)))score=470
    else if(m.dawn&&moonlit(b)&&b.sun<100)score=220
    else if(m.offering&&m.school==='twilight'&&moonlit(b)&&!available(b)&&b.sun<100)score=200
    else if(m.tide&&b.moon>=85)score=320
    else if(m.surge&&b.heatUsed>=20&&b.moon<80)score=210
    else if(m.crescent&&!b.moon)score=170
    else if(m.drop&&b.moon>=50)score=240
    else if(m.obsidian&&b.sun===75)score=220
    else if(m.dawn&&b.sun===50&&b.heat+25<b.heatCap)score=155
    else if(venting(b,d))score=450
    else if(m.reflect)score=b.clones?.length?40:152
    else if(m.copy)score=b.clones?.length?28:129
    else if(m.split)score=112
    else if(m.shatter)score=overheated(b)||b.clones.length===3?440:8
    else if(m.finish)score=nearLimit||b.strikes>=4&&(!b.swaps||b.localStrikes>=2)?420+(m.finish==='use'?7:0):9
    else if(m.power){
      const p=plan(s,d,i)
      // Launch before switching so both weapons can attack at half defense.
      const setup=auto&&!b.swaps&&m.lift&&!enemy(b).airborne
      score=p.overheat?.25:95+(p.boosted||setup?22:0)+(p.bond?.n===2?36:p.bond?24:0)-(p.repeated?35:0)+
        (b.strikes<2?20-m.open:0)+Math.min(30,p.base*p.hits/8)
      if(soul&&(!p.overheat||b.comboHits+p.hits>=6))score+=240+Math.min(Math.max(6-b.comboHits,0),p.hits)*14
    }else if(m.counter)score=2
    else score=(!b.heatUsed&&b.strikes>=2&&b.localStrikes?190:7)+((m.cooling||0)>b.coolingBuff?4:0)+(m.mark||m.focus||0)/10
    if(soul){
      if(m?.use&&b.heatUsed<20)score=400+m.use
      if(d.link||m?.finish&&!enemy(b).violet)score=Math.min(score,45)
    }
    if(b.morph&&G.forms.follows(b,m))score+=340
    if(m?.use&&resonance(b,d))score+=11
    if(score>best){best=score;at=i}
  }
  return at
}
function count(b){
  const foe=enemy(b)
  return [G.forms.readout(b),b.coolingBuff?'散热 +'+b.coolingBuff+'%':'',b.physicalBlocks?'物理格挡 ×'+b.physicalBlocks:'',b.evades?'闪避 ×'+b.evades:'',b.phantomEvades?'完全闪避 ×'+b.phantomEvades:'',b.focus?'蓄力 +'+b.focus+'%':'',b.riposte?'反击 +'+b.riposte+'%':'',
    b.wingGuard?'薄翼待反击':'',b.entry?'换武首攻':'',sunlit(b)?'烈日':'',moonlit(b)?'寒月':'',b.shadowDouble?'映轮：下张同系充能翻倍':'',b.obsidian||sunAttack(b)?'攻击力 +'+((b.obsidian||0)+sunAttack(b))+'%':'',b.gems?'晶石 '+b.gems:'',b.sand?'时砂 '+b.sand:'',
    b.tint?({gold:'金剂',red:'赤剂',blue:'蓝剂'})[b.tint]:'',b.flags?(b.flag==='blue'?'蓝旗 ':'金旗 ')+b.flags:'',
    b.star!=null?b.star?'星光 '+b.star:'星光就绪':'',b.hunt===foe.instanceId?'追踪':''].filter(Boolean).join(' · ')
}
export const combos=G.combos={swordBody,swordAttack,armorPierce,startRound,endRound,clearChain,reason,plan,resolve,after,hint,count,resonance,overheated,heatLock,coolingRate,ignition,venting,sunlit,moonlit,sunAttack}
