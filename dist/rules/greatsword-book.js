// Greatsword book. Reactions snapshot physical instances on card activation, not on refill.
export const common='过热也能出牌。发动时每超出热量上限1%，本招伤害提高1%。'
export const schools={
  oath:'本招造成的实际生命伤害，有5%转为自己的护盾。',
  zenith:'攻击浮空目标时，伤害提高50%。',
  lastlight:'若出牌前已过热，立刻清空热量并获得1层蓄力。每层让本回合热量上限+100%，最多5层。'
}
export const names={
  oath:['大剑·起势','大剑·断峰','狮心','圣所','守门誓','金垒','狮纹','天阶','狮誓·王临'],
  zenith:['晨星','双陨','愿砂','云城','星种','日隙','陨芒','流火雨','天坠·启明']
}
export const faces={
  rise:'额外将造成伤害的35%转为护盾。',
  ridge:'耗尽护盾，附加消耗量50%的伤害。',
  heart:'耗尽护盾，抽1张牌。消耗的护盾大于当前生命时，改为从牌组选1张狮誓牌加入手牌。',
  sanctuary:'获得相当于最大生命40%的护盾。',
  sentry:'出牌时有护盾，目标本回合受到的大剑伤害提高50%。',
  bastion:'获得攻击力80%的护盾并结束回合。格挡后仍有盾则反击全体并抢回合；护盾每相当于最大生命的1%，反击增伤2%，最多增伤200%。',
  crest:'在墓地时，发动其他狮誓牌会使这张牌回手，并追击目标120%。',
  stair:'挑空全部敌人。',
  king:'其余手牌全部送墓。每送墓1张狮誓牌，多打1击；墓地每有1张狮誓牌，本招伤害提高50%。',
  morning:'挑空目标。',twin:'挑空。对浮空目标每击额外+28%；出牌前目标已浮空，第二击改为击落。',
  sand:'将墓地最多3张大剑攻击牌洗回牌组，抽1张牌。',
  cloud:'挑空。出牌前目标已浮空时，继续攻击至热量排尽。',
  star:'挑空并抽1张。对浮空目标额外+47%。',
  seam:'仅对浮空目标发动，击落目标。',
  ray:'仅对浮空目标发动，击落后可取回墓地的晨星和云城各1张。',
  rain:'对浮空目标每击额外+22%。过热时发动狮誓牌，这张牌会从墓地发动，随后本场除外。',
  dawn:'连续攻击至热量上限。首击挑空，末击击落；对浮空目标每击额外+240%。'
}
export const body=b=>b?.arm==='greatsword'&&!b.morph&&!b.summon
export const native=(b,d)=>body(b)&&d?.family==='greatsword'&&!!schools[d.move?.school]&&!d.aspect
export const overflow=b=>Math.max(0,b.heat-b.heatCap)
const game=()=>globalThis.SoulGame
// Field encounters reuse boss templates but still take the book's ordinary 5% slam.
// The same fixed amount drives both quotation and the landed damage event.
export function slamDamage(b,e,d=b.monsterData?.[e.monsterId]||game().MONSTERS[e.monsterId]){
  const boss=(e.kind==='boss'||e.kind==='hidden')&&(!d.fieldBoss||b.roomKind==='boss'||b.roomKind==='hidden')
  return Math.round(e.maxhp*(boss?.01:.05))
}
const card=(s,id)=>game().definition(s,id)
const style=(s,id)=>card(s,id)?.move?.school
const key=(s,id)=>card(s,id)?.move?.sword
const note=(b,type,extra)=>b.events.push({type,turn:b.turn,...extra})
const remove=(arr,id)=>{const i=arr.indexOf(id);if(i<0)return false;arr.splice(i,1);return true}
const eligible=(s,id,zone)=>{const b=s.battle;return b[zone].includes(id)&&(!b.carried?.[id]||b.carried[id]===b.arm)}
function take(s,zone,id,to){
  const b=s.battle
  if(!id||!eligible(s,id,zone)||!remove(b[zone],id))return false
  b.spent=b.spent.filter(x=>x!==id);delete b.dawnFees[id]
  if(to==='hand'){b.hand.unshift(id);b.cardAcquisition[id]='search'}
  else game().mirror.put(s,id,to)
  return true
}
export function lock(s,d){
  return d.move?.airOnly&&!s.battle.enemies[s.battle.enemyIndex]?.airborne?'只能对浮空敌人发动':''
}
export const chooses=m=>m?.sword==='heart'||m?.sword==='ray'
const recoverables=(s,b)=>['morning','cloud'].map(k=>b.discard.find(id=>eligible(s,id,'discard')&&key(s,id)===k)).filter(Boolean)
// A null path is the bounded auto policy; an explicit path is validated against current pile UIDs.
export function selection(s,d,path=[]){
  const b=s.battle,k=d.move.sword,ids=k==='heart'&&b.block>s.hp?b.draw.filter(id=>eligible(s,id,'draw')&&style(s,id)==='oath'):
    k==='ray'&&recoverables(s,b).length?['recover','skip']:[]
  if(!Array.isArray(path)||path.length>1||path.length&&!ids.includes(path[0]))return {reason:'选择已改变，请重新选择'}
  if(!ids.length)return {source:d}
  if(!path.length)return {source:d,sword:true,options:ids,mode:k}
  return {source:d,pick:path[0]}
}
// Quote per-target pre-defense power without changing the resolution's base
// coefficient. This assumes a hit lands and the target lives through each
// segment; defense, evade, critical, final HP/guard and fixed slam are separate.
function zenithForecast(s,d,p){
  const b=s.battle,m=d.move,foe=b.enemies[b.enemyIndex],all=p.targetMode==='all'
  const targets=all?b.enemies.filter(e=>e.hp>0):foe?.hp>0?[foe]:[]
  if(!targets.length)return
  const owned=native(b,d)&&!p.as&&!p.choice?.borrowed&&!d.copiedName
  const heatBoost=owned?1+(p.swordOverflow??overflow(b))/100:1
  const airBonus=m.airPlus?m.airPlus*(p.power/p.base):0
  const rows=targets.map(e=>{
    let air=!!e.airborne
    const powers=Array.from({length:p.hits||1},(_,i)=>{
      // Same segment share as damageTargets: a Dawn channel is full.
      const share=p.channel?.powers?p.channel.powers[i]/m.power:p.channel&&!p.channel.full&&i>0?.25:1
      const damage=(p.power+(air?airBonus:0))*share*(1+(e.exposed||0)/100)*heatBoost*(owned&&air?1.5:1)*(owned&&e.oathChastise===b.turn?1.5:1)
      const lift=m.sword==='twin'||m.sword==='dawn'?i===0:!p.slam&&!!(m.lift||p.bond?.air)
      const slam=(air||m.sword==='dawn'&&i===0)&&(p.slam||m.slam||m.sword==='dawn'||m.sword==='twin'&&p.swordAir)&&i===(p.hits||1)-1
      if(slam)air=false
      else if(lift)air=true
      return Math.round(damage)
    })
    return {id:e.instanceId,powers}
  })
  p.zenithForecast=rows
  const text=a=>a.every(v=>v===a[0])?a[0]+'% × '+a.length:a.map(v=>v+'%').join(' → ')
  const same=rows.every(r=>JSON.stringify(r.powers)===JSON.stringify(rows[0].powers))
  p.note=(all?(same?'全体每名'+text(rows[0].powers):'全体 · '+rows.map((r,i)=>'目标'+(b.enemies.indexOf(targets[i])+1)+' '+text(r.powers)).join('；')):'单体'+text(rows[0].powers))+'（防御前，假定命中）'
}
export function prepare(s,d,p,pick){
  const b=s.battle,m=d.move,foe=b.enemies[b.enemyIndex]
  if(!m?.sword)return
  const k=m.sword
  p.swordAir=!!foe.airborne
  p.swordShield=b.block
  p.heartSearch=k==='heart'&&b.block>s.hp
  if(chooses(m)){
    const r=selection(s,d,pick==null?[]:Array.isArray(pick)?pick:[pick])
    if(r.reason)p.invalid=r.reason
    else if(r.options&&pick!=null){p.invalid='请选择'+(k==='heart'?'狮誓牌':'是否回收');p.choosing=true}
    else p.swordPick=r.pick||r.options?.[0]
  }
  if(k==='king'){
    const others=b.hand.filter(id=>id!==d.id),sent=others.filter(id=>style(s,id)==='oath'&&eligible(s,id,'hand')).length
    const count=b.discard.filter(id=>style(s,id)==='oath'&&eligible(s,id,'discard')).length+sent
    p.hits=1+sent;p.swordKing=1+count*.5;p.power*=p.swordKing
  }else if(k==='bastion'){
    const shield=b.block+Math.round(game().actorAtk(s)*(.8+(p.bond?.ward||0)/100))
    p.counterBonus=Math.min(200,200*shield/Math.max(1,game().actorMax(s)))
    p.returnPower=m.counter*(1+p.counterBonus/100)*(1+b.focus/100)
    p.note='反击全体 · '+Math.round(p.returnPower)+'%'
  }
  if(k==='cloud'&&p.swordAir){
    const n=Math.max(1,Math.ceil((b.heat-b.heatUsed)/m.use))
    const frames=Array.from({length:n+1},(_,i)=>({heat:b.heat,heatUsed:Math.min(b.heat,b.heatUsed+i*m.use)}))
    p.channel={frames,full:true,free:!!p.as};p.hits=n;if(!p.as)p.heatUsed=frames.at(-1).heatUsed
  }
  if(k==='dawn'){
    // The stop is the printed nominal cap, not the overflow buffer. A card already over cap has one impact, not a runaway channel.
    p.channel.full=true
  }
  if(p.power){
    if(m.school==='zenith')zenithForecast(s,d,p)
    else p.note=(p.targetMode==='all'?'全体':'单体')+Math.round(p.power)+'% × '+p.hits
  }
}
export function snapshot(s,d,ctx,p){
  const b=s.battle,m=d.move,owned=native(b,d)&&!p.as&&!ctx.echo&&!ctx.borrowed&&!ctx.shadow
  if(!owned)return
  ctx.swordOverflow=overflow(b)
  if(m.school==='oath'){
    p.crests=b.discard.filter(id=>eligible(s,id,'discard')&&key(s,id)==='crest'&&id!==d.id)
    p.rains=b.heat>=b.heatCap?b.discard.filter(id=>eligible(s,id,'discard')&&key(s,id)==='rain'):[]
  }
  if(p.chargeReset){
    b.greatCharges=p.chargeStacks;b.heatCap=p.heatCap;b.heat=b.heatUsed=0
    note(b,'great-charge',{stacks:b.greatCharges,heatCap:b.heatCap})
  }
}
export function before(s,d,ctx,p){
  const b=s.battle,k=d.move.sword
  if(k==='ridge'||k==='heart')b.block=0
  if(k==='ridge')ctx.swordFlat=Math.round(p.swordShield/2)
  if(k==='sentry'&&p.swordShield>0)b.enemies[b.enemyIndex].oathChastise=b.turn
  if(k==='king')for(const uid of [...b.hand]){
    const home=b.carried?.[uid];remove(b.hand,uid);game().mirror.put(s,uid,'discard');b.spent.push(uid);delete b.dawnFees[uid]
    if(!home||home===b.arm)game().book.onSent(s,uid,'hand',d,ctx)
  }
}
function returnHand(s,from,id,p){if(take(s,from,id,'hand')){game().mirror.trim(s);p.recovered=true}}
function direct(s,d,ctx,p,power,hits,mode,priorOverflow=overflow(s.battle)){
  const b=s.battle
  if(!b.enemies[b.enemyIndex]?.hp){
    const at=b.enemies.findIndex(e=>e.hp>0);if(at<0)return
    game().selectEnemy(s,at)
  }
  const child={card:d,source:ctx.source||'player',damage:0,weaponHit:true,swordReaction:true,swordOverflow:priorOverflow}
  game().startCard(s,d,{targetMode:mode},0)
  Object.assign(b.events.at(-1),{swordReaction:true})
  const rate=b.scale/100*(b.heat>=50?1.2:1)*(1+(b.riposte||0)/100)
  game().effect(s,{op:'damage',targetMode:mode,mult:power*rate/100,hits,airBonus:d.move.airPlus*rate||0,airBase:false},child)
  ctx.damage=(ctx.damage||0)+child.damage
}
export function after(s,d,ctx,p){
  const b=s.battle,k=d.move.sword,G=game()
  if(k==='sanctuary')b.block+=Math.round(G.actorMax(s)*.4)
  if(k==='heart'){
    if(p.heartSearch){if(p.swordPick)returnHand(s,'draw',p.swordPick,p)}
    else p.draw=1
  }
  if(k==='sand'){
    const ids=b.discard.filter(id=>eligible(s,id,'discard')&&card(s,id)?.family==='greatsword'&&card(s,id)?.move?.power).slice(-3)
    for(const id of ids)take(s,'discard',id,'draw')
    if(ids.length)b.draw=G._internals.shuffle(s,b.draw)
  }
  if(k==='ray'&&p.swordPick==='recover'&&ctx.swordSlam)for(const id of recoverables(s,b))returnHand(s,'discard',id,p)
  // React only to the initiating play. Capture before any discard/recovery; each physical card is removed before resolving.
  for(const id of p.crests||[])if(eligible(s,id,'discard')){
    const other=card(s,id);returnHand(s,'discard',id,p);direct(s,other,ctx,p,120,1,'single')
  }
  for(const id of p.rains||[])if(take(s,'discard',id,'excluded')){
    const other=card(s,id),prior=overflow(b);b.heat=Math.min(Math.max(b.heat,2*b.heatCap),b.heat+other.move.heat)
    direct(s,other,ctx,p,other.move.power,other.move.hits,'all',prior)
  }
}
