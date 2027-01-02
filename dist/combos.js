import * as great from './rules/greatsword-book.js'
import * as book from './rules/katana-book.js'
import * as spirit from './rules/katana-spirit.js'
import {G,cards,disciplines,keys,families,triggers,category,shadow} from './rules/katana-schools.js'
import {arsenal} from './rules/arsenal.js'
import {resonance,accent} from './rules/resonance.js'
import {ignition,venting,planLotus,castLotus,finishLotus} from './rules/lotus.js'
import {mirror} from './rules/mirror.js'
import {arts,weight} from './rules/weapon-arts.js'
import {fee,planHeat,finishTypes,sunlit,moonlit,sunAttack,hasShadowGauges,gaugeLock,butterfly,breakButterfly,shadowView,commitShadow,endsShadowBuffs} from './rules/sun.js'
export {disciplines,keys,families,category,finishTypes,shadow}
// A source check, not a hand/deck flag: borrowed cards, copies wielded by
// other weapons, summons and incarnations receive no greatsword privileges.
const swordBody=b=>b?.arm==='greatsword'&&!b.morph&&!b.summon
const trueCharge=(b,m)=>swordBody(b)&&m?.school==='lastlight'
const trueChargeLimit=(b,m)=>trueCharge(b,m)?2*b.heatCap:0
const swordAttack=(b,ctx)=>swordBody(b)&&!ctx.dot&&!ctx.shadow&&!ctx.borrowed&&!ctx.clone&&!ctx.card?.copiedName&&
  (ctx.weaponHit||ctx.counter)&&ctx.card?.family==='greatsword'&&ctx.card.move?.school
const swordOverflow=great.overflow
const original=d=>d.origin||d.id
const enemy=b=>b.enemies[b.enemyIndex]
const floating=e=>e.hp>0&&e.airborne
export const inCombo=b=>!!(b?.comboHits||b?.enemies.some(floating))
export const available=b=>b.heat-b.heatUsed
// 玩家回合内跨过任何一条转阶线开盾：这一手照常打完，紫盾再留一整个回合，此时交回合不会释放蓄力。
export const chargeHeld=G.chargeHeld=b=>!!(b.shieldCarry&&b.shieldTurn===b.turn&&b.enemies.some(e=>e.hp>0&&e.violet))
export const pendingAnswer=b=>b.enemies.some(e=>G.willAnswer(b,e))
// 结束回合时首领会打出的伤害：刚开盾是抢攻，紫盾到期是蓄力连段。
export function pendingCharge(s,heat=s.battle.heat,target=null){
  const b=s.battle,charging=chargeHeld(b)?[]:b.enemies.filter(e=>e.hp>0&&e.violet)
  // Use the same whole-guard priority and enemy order as shield settlement,
  // but advance local cursors only; the preview cannot spend buffs or RNG.
  const guards={summon:b.summon,isshin:b.isshin||(!b.summon&&b.awaitingCounter),wingGuard:b.wingGuard,
    physicalBlocks:b.physicalBlocks,phantomEvades:b.phantomEvades,evades:b.evades}
  let bookEvades=b.summon?0:b.bookEvades||0,sum=0,own=0,stolen=false
  const whole=element=>{
    const guard=G.katana.wholeGuard(guards,element)
    // A successful whole-attack riposte returns control before any later boss acts.
    if(guard==='isshin'||guard==='wingGuard'){
      const stance=guards[guard]
      if(!stance.reacted&&(stance.card.move.sword!=='bastion'||b.block>sum)){stolen=true;return true}
    }
    if(guard==='isshin'){
      guards.isshin=null
      if(!guards.summon)guards.wingGuard=null
    }else if(guard==='wingGuard')guards.wingGuard=null
    else if(guard)guards[guard]--
    return !!guard
  }
  // 到期的蓄力先放，抢攻随后，与结算顺序一致。
  for(const [e,answer] of [...charging.map(e=>[e]),...b.enemies.filter(e=>G.willAnswer(b,e)).map(e=>[e,true])]){
    if(whole((answer?G.answerSkill(s,e):e.stage).element)){if(stolen)break;continue}
    if(!guards.summon&&guards.isshin?.book)continue
    const skip=Math.min(bookEvades,(answer?G.answerSkill(s,e).hits||1:e.stage.hits)+(guards.summon||!heat?0:1))
    bookEvades-=skip
    const damage=G.setThreat(s,e,answer,heat,skip)
    sum+=damage
    if(e===target)own+=damage
  }
  // A selected enemy still shares the guard/interrupt order with all earlier enemies.
  return target?own:sum
}
export const useBonus=(m,used)=>Math.min(10,Math.floor(used/10))*(m.finish?8:m.gate||m.drain?4:0)
const has=(s,key)=>s.graySlots.includes(key)&&s.souls.gray[key]>0
const note=(b,type,text,data={})=>b.events.push({turn:b.turn,type,text,...data})
export const overheated=b=>!!(b?.arm&&!b.summon&&(!b.freePractice||b.mirrorPractice||b.sunPractice||swordBody(b))&&b.heat>=b.heatCap)
export const heatLock='过热中，可排热、降温、使用无热量费用的双刀辅助或绯蝶或结束回合'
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
const converted=p=>p?.price?.mode==='cool'
function costView(m,price){
  if(butterfly(m))return ['双满启动 · 无费用','无']
  if(!price.amount)return ['无费用','无']
  const {mode,amount}=price
  const name=mode==='vent'?'排热':mode==='cool'?'降温':'升温'
  const step=m.finish==='use'||m.finish==='limit'
  const until=step?mode==='heat'?'至上限':'至用尽':''
  return [(step?'每击':'')+name+amount+'%'+until,(mode==='vent'?'排':mode==='cool'?'降':'+')+amount]
}
const zhText=(_en,zh)=>zh
// Eligibility is tested on each incoming segment; a native Book activation
// itself supplies Spirit, so a pre-cast empty gauge is not a reliable veto.
const isshinNote=(b,p,t)=>!(b.refined>0||p.blade?.book&&p.blade.open)
  ?t('No Refined Qi: evade only.','没有炼气：只闪避，不反击')
  :!(b.bookGauge>0||p.blade?.book)
    ?t('No Spirit: evade only.','没有气刃：只闪避，不反击')
    :t('On each evade, spend 1 Refined Qi to counter all foes at '+Math.round(p.returnPower)+'% while Spirit and Refined Qi last.',
       '有气刃和炼气时，每闪避一段消耗1层炼气，反击全体'+Math.round(p.returnPower)+'%')
export const cardNote=(b,d,p,t=zhText)=>d.move?.book==='isshin'&&!p?.as&&Number.isFinite(p?.returnPower)?isshinNote(b,p,t):p?.note
export function cardRule(d,p,t=zhText){
  if(d.mantle)return {label:'领主首胜 · 助战',text:'固定连段 · 不占用武器牌组'}
  if(d.link)return {label:(d.link.reset?'轮回':d.link.family?'定向':'随机')+' · 上限+100%（最高500%） · '+(d.link.keep?'保留已排热量':'重置已排热量'),text:''}
  const m=d.move
  if(!m)return
  if(shadow(m)||converted(p)&&!p.as){
    const price=p?.price||fee({},d)
    const [cost,badge]=costView(m,price)
    const source=[m.shadowDouble?'自由辅助':'',price.mode==='cool'?'月华':''].filter(Boolean)
    const label=[d.school,category(m),m.gate?'需'+m.gate+'%热量':'',...source,cost].filter(Boolean).join(' · ')
    return {label,badge,text:'',chain:accent(d)}
  }
  if(m.sword){
    const printed=fee({},d),[cost,badge]=costView(m,printed),power=m.counter?'全体反击 '+m.counter+'% ×1':m.power?(m.all?'全体':'单体')+' '+m.power+'% ×'+(m.sword==='dawn'?'连击':m.hits||1):'无攻击'
    return {label:[d.school,power,m.gate?'需'+m.gate+'%热量':'',m.counter?'无需热量':cost].filter(Boolean).join(' · '),badge,text:'',chain:accent(d)}
  }
  if(m.book==='link')return {label:d.school+' · 每击排热'+m.use+'%',badge:p?.linkVent?'排'+p.linkVent:'排'+m.use+'/击',text:'单体 · 每击'+m.power+'%',chain:accent(d)}
  if(m.book==='crown')return {label:'红莲流 · 焚苑送墓触发 · 未满热才升温100%',badge:'触发',text:'先洗回、加攻；已满热不追击',chain:accent(d)}
  if(m.book==='isshin')return {label:t('Oboro · Counter · No heat cost','胧月流 · 反击 · 无热量费用'),
    text:t('End turn and evade each incoming hit until your next turn. With Spirit, spend 1 Refined Qi per evaded hit to counter all foes.',
      '结束回合，至下个己方回合逐段必闪。有气刃时，每段可消耗1层炼气反击全体。'),chain:accent(d)}
  const fin=finishTypes[m.finish]
  const role=m.ignition||m.thousand?'终结技':fin?.name||category(m)
  const price=p?.vent&&!m.copy?'种子 · 排热'+m.heat+'%':m.ignition?'每次升温'+m.heat+'%':m.thousand?'升温100%':fin?.cost||(m.use?'排热'+m.use+'%':m.counter?'无需热量':'升温'+m.heat+'%')
  const required=m.gate&&!p?.vent?'需'+m.gate+'%热量 · ':''
  const gain=m.gate||m.finish?'每排热10%增伤'+useBonus(m,10)+'%，至多'+useBonus(m,100)+'%':''
  const loss=m.counter?'保热、保增益，重启连段':m.finish?'削盾×3 · 衰减'+m.loss+'%':m.power?
    '衰减 '+m.open+'%起手 / '+m.loss+'%接段':m.cooling?'保热 · 加速散热':m.heat?'':'保热'
  const basic=m.book==='basic',heat=p?.delta??m.heat
  const label=basic?t('Oboro · Attack · '+(p?'':'Opening ')+'heat +'+heat+'%',
    d.school+' · '+role+' · '+(p?'':'起手')+'升温'+heat+'%'):d.school+' · '+role+' · '+required+price
  return {label,
    text:[gain,fin?.step&&!m.thousand?(m.trueRelease?'满蓄每击全额，否则后续每击25%':'后续每击25%'):'',loss].filter(Boolean).join(' · '),chain:accent(d)}
}
export function forecast(b,d,p,t=zhText){
  if(p.invalid&&!p.choosing)return p.invalid
  if(d.move?.book==='crown')return '不能主动打出，须由焚苑从手中送墓'
  const before=shadowView(b,d),lock=gaugeLock(before,d.move)||swarmLock(before,d.move)
  if(lock)return lock
  if(p.chargeReset)return '真蓄 · 热量清零 · 蓄力 '+p.chargeStacks+'/5 · 本回合上限 '+p.heatCap+'%'
  const paid=p.linkVent!=null?'合计排热'+p.linkVent+'%　':''
  if(p.linkVent===0)return b.discard.length?'可排余热不足'+d.move.use+'%':'墓地没有可洗回的牌'
  if(p.blade?.open)return paid+'开刃 · '+spirit.ranks[p.blade.rank]+'　热量／已排热 → 0%　上限 '+b.heatCap+'% → '+p.heatCap+'%'
  if(d.move?.mirror==='keep'&&p.as)return '留影 · '+p.as.copiedName+'　热量 '+b.heat+'% → '+p.heat+'% / '+p.heatCap+'%'
  if(d.mantle)return '化身 · 热量 '+b.heat+'% → 0% · 补正回满'
  if(shadow(d.move)||converted(p)){
    const reset=b!==before?'结束绯蝶，先清双槽及双状态。':''
    if(p.choosing)return '选择1张手牌查看效果'
    const price=p.price
    if(price?.mode==='vent'&&available(b)<(d.move.finish==='use'?1:price.amount))return '可用热量不足'

    if(d.move.sleeve)return reset+'抽牌后自选顺序，月影保留'
    if(d.move.fence||d.move.sunStrike||d.move.shadowDouble)return reset+p.note
    return reset+([p.hits>1?p.hits+'击':'',p.forceCrit?'必暴击':'',p.moonCap?'上限 '+b.heatCap+'% → '+p.heatCap+'%':'',p.heat!==b.heat?'热量 '+b.heat+'% → '+p.heat+'%':'',
      p.heatUsed!==b.heatUsed?'已排热 '+b.heatUsed+'% → '+p.heatUsed+'%':'',
      p.sun!==b.sun?'日影 '+b.sun+' → '+p.sun:'',p.moon!==b.moon?'月影 '+b.moon+' → '+p.moon:'',
      p.consumeDouble?'新增槽值翻倍':'',p.overheat?'过热':''].filter(Boolean).join('　')||p.note||'热量不变')
  }
  if(d.move?.book==='isshin')return t('End your turn; evade each incoming hit until your next turn.','结束回合，至下个己方回合逐段必闪')+' · '+isshinNote(b,p,t)
  if(d.move?.counter)return '迎击 · 增伤+'+p.counterBonus+'% · 保留热量'+b.heat+'%'
  if(d.link)return (b!==before?'结束绯蝶，清除双槽及双状态。':'')+'热量 '+b.heat+'%　上限 '+b.heatCap+'% → '+p.heatCap+'%　已排热 '+b.heatUsed+'% → '+p.heatUsed+'%'
  const pay=p.payment
  if(pay&&!pay.ok)return '需支付 '+pay.amount+' 点生命值'
  const payment=pay?'支付 '+pay.amount+'（'+(pay.shield?'盾−'+pay.shield+' ':'')+'生命−'+pay.hp+'）　':''
  if(usesHeat(d.move)||p.vent){
    const free=available(b),cost=p.vent?d.move.heat:d.move.use||1
    return paid+payment+(p.channel?p.hits+'击　':'')+'热量 '+b.heat+'% 不变　可用 '+free+'%'+(free<cost?'':' → '+(b.heat-p.heatUsed)+'%')+
      (p.heatCap!==b.heatCap?'　上限 '+p.heatCap+'%':'')+(p.chargeFocus?'　'+p.note:'')
  }
  const heat=payment+(p.channel?p.hits+(d.move.thousand?'轮　':'击　'):'')+'热量 '+b.heat+'% → '+p.heat+'% / '+p.heatCap+'%'
  const quote=heat+(p.chargeLimit?'（大剑过热上限 '+p.chargeLimit+'%）':'')+(p.returns?'　'+(p.overheat?'过热 · ':'')+'回手排热'+d.move.heat+'%':p.overheat?'　过热 · 仍可排热':'　补正 '+b.scale+'% → '+p.scale+'%')
  if(d.move?.book==='blaze'&&(cards[original(d)]||d).move?.book==='blaze'&&!p.as){
    if(overheated(b))return heatLock
    // The quoted heat pays for 焚苑 itself. Its deferred hand reactions are not
    // part of that payment: a finishing hit can leave no live target for 天华.
    const copies=b.hand.filter(uid=>{
      const c=b.cardData?.[uid]||cards[uid],home=b.carried?.[uid]
      return uid!==d.id&&c?.move?.book==='crown'&&!c.aspect&&(!home||home===b.arm)
    }).length
    if(copies){
      const hits=Math.min(copies,Math.max(0,Math.ceil((p.heatCap-p.heat)/100)))
      const peak=Math.min(p.heatCap,p.heat+100*hits)
      return '焚苑本招：'+quote+'；若天华触发时仍有敌人，'+(hits
        ?'最多追击'+hits+'次，热量可至'+peak+'%'
        :'已满热，只洗回并加攻，不升温、不追击')
    }
  }
  if(d.move?.book==='basic'&&!p.as)return t('Heat '+b.heat+'% → '+p.heat+'% / '+p.heatCap+'% · '+(p.overheat?'Overheat; venting still available':'Scale '+b.scale+'% → '+p.scale+'%'),quote)
  return quote
}
export function guide(){
  return '每回合初始上限100%，换武每次增加100%，最高500%。开刃的回合额外上限另计。50%热量起攻击伤害+20%。过热和终结都不自动交回合。过热时仍可排热、降温或发动无热量费用的双刀牌。太刀满气刃后打出可发动的排热牌会开刃。大剑过热后仍可出牌；出牌前每多1%热量，伤害提高1%。真蓄在过热时清空热量，临时提高上限。'
}
function clearChain(b){
  Object.assign(b,{cadence:[],comboHits:0,strikes:0,localStrikes:0,scale:100,played:{},chainCard:null,formIndex:0,
    lastStyle:null,lastTarget:null,lastHits:{},lastBase:0,lastHeat:0,riposte:0,entry:false,focus:0,lastUsed:false})
}
function endRound(b){
  breakButterfly(b)
  mirror.endRound(b)
  if(b.greatCharges){b.heatCap-=100*b.greatCharges;b.greatCharges=0}
  b.sunTurn=b.moonTurn=null
  // A declared counter keeps its buffs through the reaction, not the next player turn.
  if(!b.isshin)b.obsidian=0
  b.shadowDouble=false
  if(b.sunAttack?.until<=b.turn)delete b.sunAttack
}
function startRound(s,opening=false){
  const b=s.battle
  for(const e of b.enemies)delete e.lotusLayers
  if(b.lotusCap)b.heatCap-=b.lotusCap
  if(b.bladeCap)b.heatCap-=b.bladeCap
  b.bladeCap=0;b.bookBladeCap=0;b.refined=0;b.lotusAttack=0
  if(b.isshin?.book)b.isshin=null
  if(opening){b.mirrorBookVersion=1;b.bookVersion=1;b.bookRank=b.bookGauge=b.oboroStacks=b.bookEvades=0}
  if(opening){b.bladeRank=0;b.bladeGauge=0;b.bladeVersion=1}
  b.lotusCap=0
  b.lotusReturns={}
  // Boss phases and summon returns can start a new player turn without endRound.
  if(!opening)breakButterfly(b)
  if(!b.arm||b.summon&&!opening)return
  b.events||=[]
  if(opening)Object.assign(b,{sun:0,moon:0,sunTurn:null,moonTurn:null,sunAttack:null,butterflyChain:false,daggerCycle:3})
  b.shadowDouble=false
  if(b.sunAttack?.until<b.turn)delete b.sunAttack
  const counter=b.counterReady
  b.heatCap-=(b.moonCap||0)
  b.moonCap=Math.min(b.nextMoonCap||0,500-(counter?b.heatCap:100))
  delete b.nextMoonCap
  Object.assign(b,{swaps:0,passSwaps:0,entered:[],spent:[],aux:{},dawnFees:{},obsidian:0})
  if(!counter){
    clearChain(b)
    arts.clear(b,!opening)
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
  const percent=d.move?.blood?4:0
  return percent?{...G.lifePayment(s,Math.ceil(G.actorMax(s)*percent/100)),percent}:null
}
function swarmLock(b,m){
  if(m?.school!=='swarm'||m.shadowDouble)return ''
  if(m.chase&&!b.lastHits?.[enemy(b).instanceId])return '本回合上一张攻击牌未命中该目标'
  return ''
}
function reason(s,d){
  const b=shadowView(s.battle,d)
  if(b!==s.battle)s={...s,battle:b}
  if(!b)return '尚未开战'
  if(d?.move&&!G.friendships.familyAllowed(s,d.family))return G.friendships.lockText
  if(G.chapterOne.cardAllowed(s,d)===false)return G.friendships.cardLock(s,d)||'外墙尚未解锁换武'
  if(d?.mantle)return '首胜魂卡改在助战槽使用'
  if(b.morph&&d?.aspect!==b.morph.owner||!b.morph&&d?.aspect)return '仅化身时可用'
  if(!d||!d.move&&!d.link)return '这张牌不在当前武器牌组中'
  const m=d.move
  if(m?.sword){const why=great.lock(s,d);if(why)return why}
  if(m?.fence&&!b.block)return '没有可转换的护盾'
  if(m?.book){const locked=book.lock(s,d);if(locked)return locked}
  const why=gaugeLock(b,m)||swarmLock(b,m)||mirror.reason(s,d)
  if(why)return why
  const vent=venting(b,d),pay=payment(s,d),price=m&&fee(b,d)
  if(overheated(b)&&!great.native(b,d)&&!price?.reserve&&price?.mode!=='cool'&&m?.school!=='swarm'&&m?.metric!=='over'&&m?.book!=='isshin')return heatLock
  if(d.link){
    if(d.link.family===b.arm)return '不能换入当前武器'
    if(d.link.reset&&b.resetUsed)return '轮回换武每场只能使用一次'
    if(d.link.reset&&!b.entered.length)return '先换武一次，才能重置'
    if(!arsenal.targets(b,d.link).length)return d.link.family?'本回合已换入'+families[d.link.family]:'本回合没有可换入的武器'
    return ''
  }
  if(d.family!==b.arm&&!mirror.held(b,d.id))return '当前武器不匹配'
  if(pay&&!pay.ok)return '无法足额支付'+pay.amount+'点生命值'
  if(practiceSkipsGates(b)&&!m.book&&!(spirit.full(b,d)&&spirit.native(b,d)&&price.mode==='vent')&&!vent&&!m.mend&&m.school!=='mirror'&&!shadow(m))return ''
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
export function plan(s,d,i,choice,source='player'){
  const uid=s.battle.hand[i]
  if(uid&&uid!==d.id&&G.katana.origin(s,uid)===d.id)d=G.definition(s,uid)
  const b=shadowView(s.battle,d),m=d.move
  if(b!==s.battle)s={...s,battle:b}
  let skill=d,pick
  if(mirror.needs(m)){
    pick=mirror.selection(s,d,choice,choice==null)
    if(pick.reason)return {invalid:pick.reason}
    if(pick.options){
      const p=calculate(s,d,i)
      mirror.preview(s,d,p,d)
      return {...p,invalid:pick.title||'请选择手牌',prompt:pick,choosing:true,note:pick.tip||p.note||'请选择'}
    }
    if(pick.source!==d){
      const target=pick.source
      skill={...target,id:d.id,origin:original(d),name:d.name,copiedName:target.name,schoolId:'mirror',school:d.school}
    }
  }
  // The physical card decides the price; a copied face or a later hit cannot open it.
  const blade=spirit.native(b,d)&&spirit.quote(s,d,fee(b,d))
  const view=blade?.open?{...s,battle:{...b,heat:0,heatUsed:0,heatCap:b.heatCap+blade.capacity,bladeVent:venting(b,d)}}:s
  // No equipment bonus for copied faces, grave replays or automatically borrowed cards.
  const gear=uid===d.id&&skill===d?G.equipmentCardScale(s,source):1
  const p=planMove(view,d,skill,pick,i,blade,b.heat,gear)
  if(great.native(b,d)&&!p.as){
    p.swordOverflow=great.overflow(b)
    if(m.school==='lastlight'&&b.heat>=b.heatCap){
      p.chargeReset=true;p.chargeStacks=Math.min(5,(b.greatCharges||0)+1)
      p.heatCap=b.heatCap+100*(p.chargeStacks-(b.greatCharges||0));p.heat=p.heatUsed=0
      if(p.channel)p.channel.frames=p.channel.frames.map(f=>({...f,heat:0,heatUsed:0}))
    }
  }
  if(skill.move?.sword&&!p.fizzle){
    const path=p.as?pick?.swordPick:choice
    great.prepare(s,skill,p,path)
  }
  // Read the completed native quote, including 王临's final count and 真蓄's
  // PRE-play overflow. Never feed display multipliers back into the hit plan.
  if(p.power&&p.swordOverflow!=null&&!p.choice?.borrowed&&!d.copiedName&&m.school!=='zenith'){
    const foe=enemy(b),mark=foe.oathChastise===b.turn||m.sword==='sentry'&&p.swordShield>0
    const raw=p.power*weakness(foe)*(1+p.swordOverflow/100)*(mark?1.5:1)
    const scope=p.targetMode==='all'?allScope(b):'单体'
    const qualifier=foe.shattered||foe.zenithVulnerability?'（含防后易伤的威力参考，非实际扣血）':'（防御前，假定命中）'
    p.note=scope+hitText(raw,p.hits,p.channel,n=>+n.toFixed(1))+qualifier
    if(m.sword==='ridge'&&p.swordShield)p.note+=' · 另加固定伤害 '+Math.round(p.swordShield/2)
  }
  if(m?.book==='link'){
    // Reserve the whole activation from the real pre-open pools, not the reset preview.
    p.hits=Math.min(b.discard.length,Math.floor(Math.max(0,available(b))/m.use))
    p.linkVent=p.hits*m.use
    if(!blade?.open)p.heatUsed=b.heatUsed+p.linkVent
    p.note='洗回'+p.hits+'张 · 单体'+p.hits+'击'
  }
  if(pick?.bookPick)p.bookPick=pick.bookPick
  if(book.chooses(m)&&choice!=null){
    const choiceView=book.selection(s,d,choice)
    if(choiceView.reason)return {invalid:choiceView.reason}
    if(choiceView.options)return {...p,choosing:true,invalid:'请选择一张手牌送墓'}
    p.bookPick=choiceView.discardId
  }
  if(m?.school==='mirror'||b.clones?.length)mirror.preview(s,d,p,skill)
  if(p.sync!=null)p.note='全体 '+p.hits+'轮（首轮100%，之后80%） · '+(p.sync?'本体＋'+p.sync+'具分身':'仅本体')+' · 每名敌人'+p.hits*(1+p.sync)+'击'
  if(skill.move?.shatter)p.note=p.hits?'全体 · 引爆'+p.hits+'具 · 基础'+p.hits*p.base+'%':'没有可引爆的分身'
  if(blade?.rank)p.detail=[blade.open?'开刃 · '+spirit.ranks[blade.rank]:spirit.ranks[blade.rank],blade.bonus?'本招增伤+'+blade.bonus+'%':'',blade.hpFee?'实扣生命 '+blade.hpFee:blade.drain?'吸血 '+Math.round(blade.drain*100)+'%':'',blade.images?'同步镜像 ×'+blade.images:'',p.detail].filter(Boolean).join(' · ')
  if(gear!==1&&p.power&&p.hits>0&&!p.fizzle)p.detail=[p.detail,'装备主击 +'+Number(((gear-1)*100).toFixed(2))+'%（防御前）'].filter(Boolean).join(' · ')
  if(skill.move?.sleeve&&choice!=null){
    // Check the entire order, including nested draws, before touching the live piles or RNG.
    const path=(Array.isArray(choice)?choice:[choice]).slice(pick?.discard.length||0)
    const view=structuredClone({...s,checkpoint:null,lastBattle:null})
    const batch={path,at:0}
    const at=view.battle.hand.indexOf(d.id)
    if(at<0)return {invalid:'盈袖已离开手牌'}
    view.battle.hand.splice(at,1)
    G.attackSequence(view,()=>resolve(view,d,{card:d,source:'player',damage:0},{...p,batch}))
    if(batch.prompt)return {...p,choosing:true,prompt:batch.prompt,invalid:'请完成盈袖的选择'}
    if(batch.invalid||batch.at!==path.length)return {invalid:'盈袖的发动顺序已改变'}
    p.batch={path,at:0}
  }
  if(endsShadowBuffs(m))p.sunTurn=p.moonTurn=null
  return p
}
function planMove(s,d,skill,pick,i,blade,activationHeat=s.battle.heat,gear=1){
  const b=s.battle,m=d.move,p=calculate(s,skill,i,pick,blade,gear)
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
    p.fizzle=pick.fizzle||G.chapterOne.cardAllowed(s,skill)===false||skill.move?.book==='crown'||
      skill.gate>activationHeat||skill.move?.fence&&!b.block||
      link&&(link.family===b.arm||link.reset&&(b.resetUsed||!b.entered.length)||!arsenal.targets(b,link).length||link.water&&b.waterTurn===b.turn)||
      skill.mantle&&b.soulSpent||
      !!gaugeLock(b,skill.move)||!!swarmLock(b,skill.move)||!!great.lock(s,skill)
    // 留影 only borrows the payload. Its physical 25% vent cost, own
    // gauge/opening, card name and UID neither become nor pay for the target.
    const price=fee(b,d),own=planHeat(b,m,price,price.amount,null,0)
    p.price=price;p.delta=0;p.heat=own.heat;p.heatUsed=own.heatUsed
    if(blade?.open)p.heat=p.heatUsed=0
    if(!skill.link||p.fizzle)p.heatCap=b.heatCap
    p.overheat=false;p.payment=null;p.returns=false;p.reduction=0
    if(p.channel)p.channel={...p.channel,free:true}
    if(p.fizzle)p.note='复制目标当前无法生效'
  }
  return p
}
function calculate(s,d,i,pick,blade,gear=1){
  const source=pick?.source||d
  const b=s.battle,foe=enemy(b),m=d.move,copied=source!==d
  if(d.link){
    const options=arsenal.targets(b,d.link)
    return {heat:b.heat,heatCap:Math.min(500+(b.lotusCap||0)+(b.bladeCap||0)+100*(b.greatCharges||0),b.heatCap+100),heatUsed:d.link.keep?b.heatUsed:0,scale:b.scale,
      note:options.length?'可换入 '+options.map(k=>families[k]).join('、'):'无可用目标'}
  }
  if(d.mantle)return {heat:0,heatUsed:0,heatCap:b.heatCap,scale:100,note:G.forms.byBoss[d.mantle].rule}
  const form=m.forms?(b.formIndex||0)%5+1:0
  // A discarded red card keeps its current face. 照影 keeps its own cost and identity.
  const vent=venting(b,source),price=fee(b,source)
  if(pick?.sleeve)price.sleeve=true
  if(form)price.amount=Math.max(3,m.heat/2**(form-1))
  const warmth=price.amount
  const discount=!price.sleeve&&price.mode==='heat'&&!m.finish&&m.school!=='mirror'&&!copied
  const raw=warmth>0&&discount&&has(s,'gray_blood')?Math.max(1,warmth-3):warmth
  const breath=raw>0&&discount&&has(s,'gray_breath')&&((b.cardsPlayed||0)+1)%3===0&&G.effectiveTypes(s,d).includes('刀')?Math.min(raw-1,s.souls.gray.gray_breath>=6?10:5):0
  const amount=form>1?Math.max(3,raw-breath):raw-breath
  const charge=pick?.borrowed||copied?0:trueChargeLimit(b,m)
  const limit=charge||(!copied&&!pick?.borrowed&&m.sword&&m.sword!=='dawn'&&great.native(b,d)?b.heatCap*2:b.heatCap)
  const p=planHeat(b,m,price,amount,pick,m.fence?G.actorAtk(s):0,limit)
  if(charge)p.chargeLimit=charge
  const release=charge&&m.trueRelease&&b.heat===charge&&price.mode==='vent'
  if(release)p.channel.full=true
  if(charge&&m.chargeFocus){
    p.chargeFocus=Math.max(0,Math.min(100,Math.floor(100*(b.heat-b.heatCap)/b.heatCap)))
    if(p.chargeFocus)p.note='蓄力下击 +'+p.chargeFocus+'%'
  }
  const {channel,heat,heatUsed,heatCap}=p
  const overheat=!!((!b.freePractice||b.mirrorPractice||b.sunPractice||swordBody(b))&&b.heat<heatCap&&heat>=heatCap)
  const mix=m.tint&&!pick&&arts.fuses(b,d)?'三重调和 · 护盾、抽牌与蓄力':chemistry(b.tint,m.tint)
  const bond=copied?null:resonance(b,d),targetMode=release||bond?.sweep||m.eclipse&&p.sunPower?'all':d.targetMode
  Object.assign(p,{delta:price.mode==='heat'&&!channel?amount:heat-b.heat,overheat,mix,scale:Math.min(100,b.scale+(bond?.restore||0)),
    note:p.note||mix,breath,bond,targetMode,vent,payment:payment(s,d),reduction:warmth-amount})
  if(m.book){p.bookAir=!!foe.airborne;if(m.school==='oboro')p.heldThunder=b.hand.filter(id=>G.definition(s,id).move?.book==='thunder')}
  if(!m.book&&d.schoolId==='oboro'&&!m.pursuit)p.pursuits=b.hand.filter(uid=>G.definition(s,uid).move?.pursuit)
  if(copied)p.as=d
  if(blade){p.blade=blade;p.openingBlade=blade.open}
  if(m.school==='lotus'&&!m.book)planLotus(s,d,p)
  if(blade?.open)p.heat=p.heatUsed=0
  if(m.counter){
    const shield=b.block+Math.round(G.actorAtk(s)*(m.shield||0)/100)+Math.round(G.actorAtk(s)*(bond?.ward||0)/100)
    p.counterBonus=m.metric==='moon'||m.metric==='dodge'?0:m.metric==='over'?Math.max(0,b.heat-b.heatCap):Math.min(200,m.metric==='heat'?b.heat:shield*2)
    if(p.moonCap)p.detail='下回合热量上限 +'+p.moonCap+'%'
    if(m.book==='isshin')p.counterBonus=0
    p.returnPower=m.counter*(1+(blade?.bonus||0)/100)*(1+p.counterBonus/100)*(1+b.focus/100)
    p.note=(m.metric==='shield'?'盾值'+shield+' · 防反全体':'反击全体')+Math.round(p.returnPower)+'%'+(p.forceCrit?' · 必暴击':'')+(b.focus?' · 蓄力+'+b.focus+'%':'')
    if(m.book==='isshin')p.note=isshinNote(b,p,zhText)
    if(m.metric==='dodge')p.note='闪避 · 反击攻击者'+Math.round(p.returnPower)+'%×'+p.hits+' · 必暴击'
  }
  const x=d.aspect&&b.morph?G.forms.preview(b,m):null
  if(x){p.aspect=x;p.detail=x.info}
  if(!m.power){
    const art=!pick&&!copied&&arted(s,d,p,{rate:b.scale/100*(b.heat>=50?1.2:1)*(1+b.riposte/100)*(1+b.focus/100)})
    // An overclock refund has already restored the support card's final heat budget.
    const detail=moveDetail(b,m,p,art?.refund?p.heatUsed:heatUsed)
    if(art||detail)p.detail=[detail,art?.note].filter(Boolean).join(' · ')
    return p
  }
  const vortex=m.vortex&&foe.airborne,burst=m.finalCut&&b.enemies.some(floating)
  const boosted=!!(p.sunHits||p.sunPower||p.attackGain||p.physicalBlock||channel?.powers?.length>1||vortex||burst||m.when&&(bond?.trigger||arts.trigger(b,d)||triggers[m.when][1](b,i,m)))
  if(vortex&&!m.book)p.draw=1
  const spent=m.spend?Math.floor(b.block*m.spend/100):0
  const base=(bond?.power||0)+(x?.power||0)+(form===5?70:vortex?(m.book?30:20):m.book==='blaze'?m.power*(1+.35*b.hand.filter(uid=>uid!==d.id&&!pick?.discard?.includes(uid)).length):p.sunPower||m.power)+(boosted&&m.plus||0)+
    (p.seedPower||0)+(m.perExtraMirror||0)*Math.max(0,(b.clones?.length||0)-1)+(m.pluck||0)*thornCount(foe)+
    (m.crush||0)*b.gems+(m.time||0)*b.sand+(m.spectrum||0)*Math.min(arts.cap(b,d,'spectrum',4),b.weapons.length+arts.forms(b,d)+(bond?.spectrum||0))+
    (b.flags&&b.flag==='gold'?35:0)+Math.min(200,Math.round(b.lastBase*(m.echo||0)/100))+
    Math.min(300,Math.round(100*spent/Math.max(1,s.atk)))
  const repeated=!!b.played[original(d)]
  const loss=b.strikes?m.loss:m.open
  const scale=Math.min(100,Math.max(30,Math.round(b.scale*(100-loss)/100*(repeated?.88:1)))+(x?.restore||0)+(bond?.restore||0))
  const bonus=useBonus(m,b.heatUsed)
  const factor=b.scale/100*(b.heat>=50?1.2:1)*(1+b.riposte/100)*(1+b.focus/100)*(1+bonus/100)
  const rate=factor*(1+(blade?.bonus||0)/100)*(x?.mult||1)*(1+(bond?.amp||0)/100)
  const swings=p.hits??p.casts??((p.seedHits||0)+(bond?.hits||0)+(channel?channel.frames.length-1:form===5?3:vortex?5:burst?4:p.sunHits||m.hits||1)+(x?.hits||0))
  const art=!pick&&!copied&&arted(s,d,p,{base,hits:swings,total:base*weight(channel,swings),channel,boosted,all:targetMode==='all',lift:!p.slam&&!!(m.lift||bond?.air),rate})
  // The card face and native attack use this same rate. Art follow-ups above,
  // ignition, fixed slam and delayed counters keep their own calculations.
  const primaryRate=rate*gear,power=base*primaryRate*(1+(art?.bonus||0)/100),hits=art?.hits||swings
  if(m.ignition&&hits>1&&b.heat<50&&price.mode!=='cool')p.hotPower=power*1.2
  if(m.ignition&&hits>1&&price.mode==='cool'&&b.heatUsed<50&&b.heat-(hits-1)*m.heat<50)p.coldPower=power/1.2
  if(burst)p.finalPower=m.finalCut*primaryRate
  if(targetMode==='all'&&m.when==='air'&&!bond?.trigger)p.airBonus=m.plus*primaryRate
  const target=m.scatter?'随机':p.targetMode==='all'?allScope(b):'单体'
  const defense=weakness(foe),sure=!!(bond?.crit||x?.crit||boosted&&m.crit)
  // Only a single-target move inherits its selected prey's guarantee. A sweep resolves it per enemy.
  const broad=p.targetMode==='all'||m.scatter
  const preyCrit=art?.prey&&(broad?b.enemies.some(e=>e.hp>0&&e.instanceId===art.prey):foe.instanceId===art.prey)
  const rawPreview=(power+(p.ignition||0))*defense,preview=Math.round(rawPreview)
  let text=target+hitText(rawPreview,hits,channel)+(sure?' · 必暴击':preyCrit?broad?' · 仅追踪目标必暴':' · 必暴击':'')
  if(m.ramp){
    p.ramp=m.ramp*primaryRate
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
  text+=volley(b,art,defense,{sure}).map(x=>'＋'+x).join('')
  // Dawn launches even a grounded target before its last hit. Twin only
  // slams if the target was already airborne; a normal first launch does not.
  const slamPreview=m.sword==='dawn'||foe.airborne&&(p.slam||m.slam||m.sword==='twin')
  const slamAmount=slamPreview?(m.sword?great.slamDamage(b,foe):G.katana.slamDamage(foe,foe.oboroMarks||0)):null
  return {...p,base,form,spent,hits,bonus,power,scale,boosted,repeated,note:text,
    detail:[art?.note,moveDetail(b,m,p,heatUsed),boosted&&m.when?triggers[m.when][0]:'',vortex?'浮空 · 抽1张':'',slamAmount!=null?'砸落 +'+slamAmount:'',b.heat>=50?'高热+20%':'',bonus?'排热增伤+'+bonus+'%':'',b.riposte?'反击+'+b.riposte+'%':'',b.focus?'蓄力+'+b.focus+'%':'',foe.exposed?'破绽+'+foe.exposed+'%':'',foe.shattered?'虚弱+'+G.court.vulnerability+'%':'',mix].filter(Boolean).join(' · ')}
}
function moveDetail(b,m,p,used){
  if(p.detail||!m.use||m.book==='link'||p.price.mode!=='vent'||p.price.amount>available(b))return p.detail
  return '排热后强攻+'+useBonus({gate:true},used)+'% · 终结+'+useBonus({finish:true},used)+'%'
}
// The number beside a sweep is based on the selected foe, not shared by its peers.
const allScope=(b,label='全体')=>b.enemies.filter(e=>e.hp>0).length>1?label+' · 当前目标':label
const hitText=(raw,n,channel,round=Math.round)=>round(raw)+'%'+(n>1?channel&&!channel.full?' + '+round(raw/4)+'%×'+(n-1):'×'+n:'')
const weakness=e=>(1+(e.exposed||0)/100)*(1+((e.shattered?G.court.vulnerability:0)+(e.zenithVulnerability||0))/100)
// A strike aimed at one enemy is quoted with that enemy's own openings, and one that reads its
// target is quoted for the selected enemy. Strikes share a certain critical unless they state their own.
const volley=(b,art,defense,{scope,sure}={})=>(art?.strikes||[]).filter(x=>x.n).map(x=>{
  const aim=x.target&&b.enemies.find(e=>e.instanceId===x.target),power=(x.expect||x.power)*(aim?weakness(aim):defense)
  const label=x.all?allScope(b,scope?'全体':'全体追击'):scope?'单体':''
  return label+Math.round(power)+'%'+(x.n<2?'':weight(x.channel,x.n)<x.n?' + '+Math.round(power/4)+'%×'+(x.n-1):'×'+x.n)+(x.sure||(x.crit??sure)?'必暴':'')
})
// Weapon arts read the finished quote once, so the card face and the strike cannot disagree.
function arted(s,d,p,q){
  const b=s.battle,art=arts.quote(s,d,{...q,cards})
  if(!art)return
  p.art=art
  if(art.all)p.targetMode='all'
  if(art.refund){
    p.heat=b.heat;p.heatUsed=b.heatUsed;p.overheat=false
    // A channelled finisher pays hit by hit. Its refund holds the gauge where it was.
    if(p.channel)p.channel={...p.channel,frames:p.channel.frames.map(f=>({...f,heat:b.heat,heatUsed:b.heatUsed}))}
  }
  if(!d.move.power){
    // A support card has no main hit to print, so its follow-up strikes are the whole attack.
    // Its own 破绽 is already open when they land.
    const foe=enemy(b),extra=volley(b,art,weakness({...foe,exposed:Math.max(foe.exposed||0,d.move.mark||0)}),{scope:true})
    if(extra.length)p.note=[p.note,'追击 '+extra.join('＋')].filter(Boolean).join(' · ')
  }
  return art
}
const thornCount=e=>e.states.find(x=>x.id==='荆棘')?.stacks||0
function stack(s,e,m,cap=4){
  if(!e?.hp)return
  if(m.thorn){
    const stacks=Math.min(Math.max(cap,thornCount(e)),thornCount(e)+m.thorn)
    e.states=e.states.filter(x=>x.id!=='荆棘')
    e.states.push({id:'荆棘',source:'player',stacks,clock:'enemy-action',remaining:2,damage:Math.round(s.atk*.2)})
  }
}
function resolve(s,d,ctx,p){
  const b=s.battle,skill=p.as||d
  delete b.dawnFees[d.id]
  if(p.linkVent)book.settleLink(s,d,p)
  spirit.applyQuote(s,p,ctx)
  if(!b.summon)mirror.begin(s,d,ctx,p)
  if(p.as&&(skill.link||skill.mantle||p.fizzle)){b.heat=p.heat;b.heatUsed=p.heatUsed}
  if(p.fizzle)return
  if(p.blade)b.lastBladeBook=!!p.blade.book
  if(d.link?.water)b.waterTurn=b.turn
  ctx.card=skill
  if(skill.family==='greatsword'){great.snapshot(s,skill,ctx,p);if(skill.move?.sword)great.before(s,skill,ctx,p)}
  if(skill.move?.book)book.beforeMove(s,skill,ctx,p)
  applyMove(s,skill,ctx,p)
  if(skill.move?.sword&&!ctx.echo)great.after(s,skill,ctx,p)
  if(skill.move?.book)book.afterMove(s,skill,p,ctx)
  ctx.card=d
  if(skill.move?.sleeve||p.lanterns){
    mirror.finish(s,ctx)
    delete ctx.record
    if(p.lanterns){
      lanterns(s,ctx,p.lanterns)
      Object.assign(b,{sun:p.sun,moon:p.moon,sunTurn:p.sunTurn,moonTurn:p.moonTurn})
    }
    else sleeve(s,ctx,p.batch)
  }
  // Nested borrowed attacks are payloads, not new player commitments.
  // Preserve the paid hit/counter snapshot; clear the two buffs after it.
  if(!ctx.borrowed&&endsShadowBuffs(d.move))b.sunTurn=b.moonTurn=null
}
function lanterns(s,parent,sides){
  const b=s.battle,order=sides.flatMap(side=>arsenal.borrow(s,side))
  note(b,'lanterns','万灯 · '+order.map(id=>cards[id].name).join('、'),{sides,order})
  for(const id of order){
    if(!G.attackable(b,enemy(b)))break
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
    book.onSent(s,id,'hand',parent.card,parent)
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

    let pick={source:d}
    const lock=gaugeLock(b,m)
    if(m.offering&&!lock){
      pick=mirror.selection(s,d,[],!batch)
      if(pick.options){
        const uid=choose(pick.options,true)
        if(!uid)return
        pick=mirror.selection(s,d,[uid])
      }
    }
    const quote=fee(b,d)
    const fizzle=!!(pick.reason||quote.mode==='vent'&&quote.amount>available(b)||lock||m.power&&!G.attackable(b,enemy(b)))
    const p=planMove(s,d,d,{...pick,source:d,sleeve:true,fizzle})
    p.batch=batch
    const ctx={card:d,source:'player',damage:0,fromSleeve:true}
    G.startCard(s,d,p,0)
    if(fizzle){
      note(b,'school-combo','无法发动，跳过',{source:original(d),heat:b.heat,sleeve:true,fizzle:true})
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
  b.resolvingCard=parent.card.id
  note(b,'sleeve-end','盈袖 · 连锁结束',{order})
}
function applyMove(s,d,ctx,p){
  if(d.link||d.mantle)return
  const b=s.battle,m=d.move,foe=enemy(b),echo=ctx.echo
  const effect=e=>G.effect(s,e,ctx)
  const shield=n=>effect({op:'shield',ratio:n/100})
  if(p.payment)effect({op:'life_cost',amount:p.payment.amount})
  if(p.aspect)G.forms.apply(s,m,p)
  // Always critical against this one enemy, whoever is selected.
  ctx.prey=p.art?.prey
  if(!echo&&p.linkVent==null&&(p.casts==null&&!p.channel||p.as)){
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
  // The common damage effect defaults a falsy hit count to one. An empty
  // Shatter is a paid card action, not an attack or a finisher animation.
  const emptyShatter=m.shatter&&!(p.hits>0)
  if((m.power||echo&&m.counter)&&!emptyShatter&&!(m.book==='link'&&!p.hits)){
    if(p.spent)b.block-=p.spent
    const from=b.events.length
    if(!echo)b.lastHits={}
    ctx.forceCrit=p.forceCrit||p.art?.crit||p.bond?.crit||p.aspect?.crit||p.boosted&&m.crit
    ctx.lifesteal=p.blade?.drain||p.lifesteal
    ctx.weaponHit=true
    if(m.sword)ctx.swordAir=p.swordAir
    ctx.lift=!p.slam&&!!(m.lift||p.bond?.air)
    ctx.slam=!!(p.slam||m.slam)
    const wasAirborne=!!foe.airborne
    const strike=(cast,power=p.power)=>effect({op:'damage',mult:power/100,hits:cast?1:p.hits,cast,channel:p.channel,targetMode:p.targetMode,
      airBonus:m.airPlus?m.airPlus*(p.power/p.base):p.airBonus,airBase:m.airPlus?false:undefined,finalPower:p.finalPower,ramp:p.ramp,nextRoundRatio:m.thousand?.8:undefined})
    if(m.school==='lotus'&&!m.book)castLotus(s,m,p,strike)
    else strike()
    // Who the card itself hit, before anything it throws. A blow that lands on nobody throws nothing
    // after it, unless the rule says its strikes fly on every attack.
    const main=arts.tally(b.events.slice(from),d.id),struck=p.art&&!echo?arts.strikes(s,d,p,ctx,main):[]
    const contacts=b.events.slice(from).filter(e=>e.type==='damage'&&e.skillId===d.id)
    const hits=contacts.filter(e=>!e.overkill)
    const landed=new Set(hits.map(e=>e.target))
    if(m.sword)ctx.swordSlam=hits.some(h=>h.slam)
    if(m.burial&&!echo&&!p.as&&foe.hp<=0&&landed.has(foe.instanceId)){
      p.returns=true
      p.note='蝶葬 · '+contacts.filter(e=>!e.shadow).length+'击 · 击杀回手'
    }
    if(p.finalPower&&!contacts.some(e=>e.hit===4)){
      p.boosted=false
      p.finalPower=0
      p.hits=m.hits
      p.note='全体3击'
    }
    for(const e of b.enemies)if(landed.has(e.instanceId)){
      delete e.exposed
      if(main.has(e.instanceId))stack(s,e,d.aspect==='lord_6'&&!m.pluck?{...m,thorn:(m.thorn||0)+1}:m,arts.cap(b,d,'thorn',4))
    }
    if(!m.book&&m.school==='oboro'&&m.lift&&wasAirborne&&landed.has(foe.instanceId))p.gain=true
    if(m.school==='lotus'&&!m.book)finishLotus(s,d,p,foe,landed,ctx)
    if(m.pluck&&main.has(foe.instanceId))foe.states=foe.states.filter(x=>x.id!=='荆棘')
    if(!echo)arts.settle(s,d,p,{main,struck},stack)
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
      b.lastTarget=foe.instanceId;b.lastStyle=d.schoolId||m.school;b.lastHeat=p.as?0:p.vent?0:m.heat
      b.lastBase=p.totalBase??(p.finalPower?p.base*m.hits+m.finalCut:p.base*(p.channel&&!p.channel.full?1+(p.hits-1)/4:p.hits))
    }
  }else{
    if(m.mend)finishLotus(s,d,p,foe,null,ctx)
    if(m.mark)foe.exposed=Math.max(foe.exposed||0,m.mark)
    if(m.slow)effect({op:'state',id:'slow',duration:1,data:{speedFactor:1-m.slow/100}})
    stack(s,foe,m,arts.cap(b,d,'thorn',4))
    if(!echo&&p.art){
      ctx.weaponHit=true
      const struck=arts.strikes(s,d,p,ctx)
      ctx.weaponHit=false
      arts.settle(s,d,p,{main:new Map,struck},stack)
    }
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
      if(!p.lanterns)Object.assign(b,{sun:p.sun,moon:p.moon,sunTurn:p.sunTurn,moonTurn:p.moonTurn})
      if(p.consumeDouble)b.shadowDouble=false
      if(p.armDouble)b.shadowDouble=true
      if(p.shieldSpend)b.block-=p.shieldSpend
      if(p.storeAttack)b.sunAttack={percent:p.storeAttack,until:b.turn+2}
    }
    if(p.ward)shield(p.ward)
    if(p.healPercent&&(!m.fence||!echo))effect({op:'heal',ratio:p.healPercent/100})
  }
  const twice=p.art?.over&&!m.power?2:1,gems=arts.cap(b,d,'gems',4),sand=arts.cap(b,d,'sand',3)
  if(m.gem)b.gems=Math.min(Math.max(gems,b.gems),b.gems+m.gem)
  if(m.sand)b.sand=Math.min(Math.max(sand,b.sand),b.sand+m.sand*twice)
  if(m.star)b.star=m.star
  if(m.flag){b.flags=2;b.flag=m.flag}
  if(!m.power&&(m.lift||p.bond?.air)){
    foe.airborne=true

  }
  if(m.focus||p.chargeFocus)b.focus=Math.max(b.focus,(m.focus||p.chargeFocus)*twice)
  if(m.shield)shield(m.shield*twice)
  if(m.heal)effect({op:'heal',ratio:m.heal/100})
  if(m.tint){
    const fused=p.mix.startsWith('三重')
    if(fused||p.mix.startsWith('赤蓝'))shield(100)
    if(p.mix.startsWith('同色'))shield(60)
    if(fused||p.mix.startsWith('赤金'))b.focus=Math.max(b.focus,45)
    b.tint=p.mix&&!p.bond?.tint?null:m.tint
  }
  const r=p.bond
  if(!echo&&disciplines[m.school]){
    b.cadence=[...(b.cadence||[]).slice(-1),{k:d.schoolId||m.school,name:original(d),uid:d.id,n:r?.n||0}]
  }
  if(r){
    if(r.thorn)stack(s,foe,r,arts.cap(b,d,'thorn',4))
    if(r.ward)shield(r.ward)
    if(r.focus)b.focus=Math.max(b.focus,r.focus)
    if(r.heal)effect({op:'heal',ratio:r.heal/100})
    if(r.expose)foe.exposed=Math.max(foe.exposed||0,r.expose)
    if(r.gems)b.gems=Math.min(Math.max(gems,b.gems),b.gems+r.gems)
    if(r.entry)b.entry=true
    if(r.stars)b.star=Math.max(0,(b.star??2)-r.stars)
    if(r.track)b.hunt=foe.instanceId
    if(r.restore)b.scale=echo?Math.min(100,b.scale+r.restore):p.scale
    if(r.sand)b.sand=Math.min(Math.max(sand,b.sand),b.sand+r.sand)
  }
  if(echo)return
  if(m.counter){
    delete b.awaitingCounter // Declaring a new stance replaces the previous declaration.
    const sheathed=original(d)==='katana_isshin'&&G.katana.origin(s,b.chainCard)==='katana_sheathe'
    b.isshin={card:d,swordOverflow:ctx.swordOverflow,...(m.book==='isshin'?{book:true,firstAction:true}:{}),mult:p.returnPower/100,bonus:p.counterBonus,boost:m.boost,sheathed,blade:p.blade,syncIds:ctx.syncIds,forceCrit:p.forceCrit,hits:p.hits}
    b.playerATB=0
    note(b,'stance-start',m.book==='isshin'?'一闪 · 本轮逐段必闪':'迎击 · 反击成功后立刻抢回合')
  }
  if(m.finish&&!emptyShatter)note(b,'technique-finish',p.as?'留影 · '+d.copiedName:m.shatter||m.thousand||p.lanterns?p.note:m.sea?'全体浮空 · '+p.hits+'击':p.vent?'排热终结 · 排热'+m.heat+'%':finishTypes[m.finish].name+' · '+(p.channel||p.casts?p.hits+'击':'升温100%'),{id:original(d),step:b.strikes,channel:p.channel})
  if(p.overheat){
    note(b,'overheat','过热 · 仍可排热',{heat:b.heat,limit:b.heatCap})
    G.log(s,'热量达到'+b.heat+'% · '+(swordBody(b)?'大剑仍可出牌':heatLock))
  }
  if(p.returns&&m.school==='lotus')note(b,'lotus-return','种子 · 排热'+m.heat+'%',{instanceId:d.id,amount:m.heat})
  note(b,'school-combo',p.note,{source:original(d),boosted:!!p.boosted,heat:b.heat,scale:b.scale,
    sleeve:!!ctx.fromSleeve,...(great.native(b,d)&&!p.as&&!ctx.borrowed&&b.heat>b.heatCap?{chargeLimit:2*b.heatCap}:{}),
    bond:r?(r.n===2?'极意 · ':'连携 · ')+r.name:p.aspect?.link,rank:r?.n,channel:m.chilian||p.channel?.powers?p.channel:undefined})
}
// Snapshot the hand before the main card. Retrieve extras before discarding any pursuit.
function pursue(s,held,ctx){
  const b=s.battle
  if(!held?.length)return
  const target=()=>{
    return enemy(b).hp>0?enemy(b):null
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
    const blade=spirit.native(b,card)&&spirit.quote(s,card,null)
    const mult=card.move.pursuit/100*(1+(blade?.bonus||0)/100)*b.scale/100*(b.heat>=50?1.2:1)*(1+b.riposte/100)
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
  if(d.mantle)return
  if(d.link)return arsenal.swap(s,d,p)

  if(!d.move?.book)pursue(s,p.pursuits,ctx)
  if(b.freePractice)return
  if(d.move.sleeve||p.recovered||d.move.burial&&p.returns){
    // A role-based search must not exchange the cards just drawn or returned to hand.
    if(b.hand.length<5)G.effect(s,{op:'draw',amount:5-b.hand.length})
    if(d.move.sword)extras(s,d,p)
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
  const bonus=(p.bond?.draw||0)+(m.draw||0)+(p.draw||0)+(/^(蓝金|三重)/.test(p.mix)?2:0)
  if(bonus&&b.hand.length<max)G.effect(s,{op:'draw',amount:Math.min(max-b.hand.length,bonus)})
}
// A recommendation never restricts which playable cards can continue a chain.
function hint(s,auto=false){
  const b=s.battle
  if(!b||b.summon||b.freePractice||!b.arm)return -1
  const nearLimit=b.heatCap-b.heat<=24,canExpand=b.heatCap<500
  let at=-1,best=0
  for(const [i,id] of b.hand.entries()){
    const d=G.definition(s,id)
    if(reason(s,d))continue
    const m=d.move
    if(m?.blood&&s.hp<=s.maxhp*.2)continue
    if(auto&&m?.school==='lotus'){
      const q=spirit.quote(s,d,fee(b,d))
      if(q?.hpFee&&s.hp-q.hpFee<=pendingCharge(s))continue
    }
    let score=0
    if(d.link){
      const go=!b.swaps&&b.localStrikes>=3
      score=(go?500:nearLimit&&canExpand?350:1)+(d.link.keep&&b.heatUsed?5:0)+(d.link.family?2:0)
      // Do not throw away a built blade while the current hand can keep fighting.
      if(auto&&b.arm==='katana'&&(b.bladeRank||b.bladeGauge>=50||b.bookRank||b.bookGauge>=50)&&!nearLimit)score=Math.min(score,8)
    }else if(spirit.native(b,d)&&spirit.full(b,d)&&fee(b,d).mode==='vent')score=575
    else if(m.wings&&b.enemies.filter(e=>e.hp>0).length>1)score=565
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
    // Shatter is a finisher; count the actual turn-long companions. Other
    // current mirror attacks use the same normal expected-hit ranking as cards
    // from other schools, not the retired opponent-decoy/copy heuristics.
    else if(m.shatter)score=overheated(b)||b.clones?.length>=3?440:8
    else if(m.finish)score=nearLimit||b.strikes>=4&&(!b.swaps||b.localStrikes>=2)?420+(m.finish==='use'?7:0):9
    else if(m.power){
      const p=plan(s,d,i)
      // Launch before switching so both weapons can attack at half defense.
      const setup=auto&&!b.swaps&&m.lift&&!enemy(b).airborne
      score=p.overheat?.25:95+(p.boosted||setup?22:0)+(p.bond?.n===2?36:p.bond?24:0)-(p.repeated?35:0)+
        (b.strikes<2?20-m.open:0)+Math.min(30,p.base*p.hits/8)+arts.weigh(p)
    }else if(m.counter)score=2
    else score=(!b.heatUsed&&b.strikes>=2&&b.localStrikes?190:7)+((m.cooling||0)>b.coolingBuff?4:0)+(m.mark||m.focus||0)/10+(b.arrows?.length>2?2*arts.weigh(plan(s,d,i)):0)
    if(b.morph&&G.forms.follows(b,m))score+=340
    if(m?.use&&resonance(b,d))score+=11
    if(score>best){best=score;at=i}
  }
  return at
}
function count(b){
  const foe=enemy(b)
  return [spirit.readout(b),arts.readout(b),b.bookEvades?'闪避 ×'+b.bookEvades:'',b.lotusAttack?'天华 · 攻击力 +'+b.lotusAttack+'%':'',G.forms.readout(b),b.coolingBuff?'散热 +'+b.coolingBuff+'%':'',b.physicalBlocks?'物理格挡 ×'+b.physicalBlocks:'',b.evades?'闪避 ×'+b.evades:'',b.phantomEvades?'完全闪避 ×'+b.phantomEvades:'',b.focus?'蓄力 +'+b.focus+'%':'',b.riposte?'反击 +'+b.riposte+'%':'',
    b.wingGuard?'薄翼待反击':'',b.awaitingCounter?b.awaitingCounter.card.name+'待迎击':'',b.entry?'换武首攻':'',sunlit(b)?'日炎':'',moonlit(b)?'月华':'',b.butterflyChain&&sunlit(b)&&moonlit(b)?'绯蝶连招':'',b.shadowDouble?'映轮：下张同系充能翻倍':'',b.obsidian||sunAttack(b)?'攻击力 +'+((b.obsidian||0)+sunAttack(b))+'%':'',b.gems?'晶石 '+b.gems:'',b.sand?'时砂 '+b.sand:'',
    b.tint?({gold:'金剂',red:'赤剂',blue:'蓝剂'})[b.tint]:'',b.flags?(b.flag==='blue'?'蓝旗 ':'金旗 ')+b.flags:'',
    b.star!=null?b.star?'星光 '+b.star:'星光就绪':'',b.hunt===foe.instanceId?'追踪':''].filter(Boolean).join(' · ')
}
export const combos=G.combos={spirit,great,swordBody,swordAttack,swordOverflow,startRound,endRound,clearChain,reason,plan,resolve,after,hint,count,resonance,overheated,heatLock,coolingRate,ignition,venting,sunlit,moonlit,sunAttack,hasShadowGauges,commitShadow}
