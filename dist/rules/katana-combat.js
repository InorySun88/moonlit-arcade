(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else root.installKatanaCombat=factory;})(globalThis,function(G){
'use strict'
const H=G._hooks,prior={...H},ok=()=>({ok:true}),no=reason=>({ok:false,reason})
const def=(s,id)=>G.definition(s,id),origin=(s,id)=>def(s,id)?.origin||id
H.newGame=(seed,mode)=>{
  const s=prior.newGame(seed),a=G.arsenal
  if(mode===a.chapter.mode)a.chapter.start(s,Object.keys(a.mixed))
  else a.migrate(s)
  return s
}
H.migrate=old=>{
  const s=prior.migrate(old);G.arsenal.migrate(s);G.court.migrate(s)
  const b=s.battle
  // In old saves made after a manual opening, the preceding stance could be
  // left in the willing-to-yield slot even though the player already had control.
  if(b?.isshin&&!b.shieldCarry&&b.shieldTurn===b.turn&&!b.resolving){
    const armed=b.events?.findLast(e=>e.type==='stance-start')
    if(armed?armed.turn<b.turn:b.cardsPlayed===0)holdStance(b)
  }
  return s
}
H.loadCheckpoint=s=>{
  const decks=s.loadouts,recipes=s.weaponDecks
  const result=prior.loadCheckpoint(s)
  if(result.ok){
    if(decks&&s.campaignMode!==G.arsenal.chapter.mode)s.loadouts=decks
    if(recipes)s.weaponDecks=recipes
    G.arsenal.migrate(s)
  }
  return result
}
H.victory=s=>{
  const result=prior.victory(s)
  if(!s.battle){G.arsenal.chapter.win(s);G.arsenal.unlock(s);G.arsenal.refresh(s)}
  return result
}
H.recycle=s=>G.arsenal.recycle(s)
H.gearSpace=s=>G.arsenal.regionGift(s)
H.startBattle=(s,context)=>{
  if(s.battle)return no('已在战斗中')
  if(G.chapterOne?.blocksZone(s,context.zone??s.zone))return no('先击败外墙的绯月')
  const k=context.practiceFamily||G.arsenal.equipped(s)
  const error=G.arsenal.legal(s,s.loadouts?.[k],k)
  if(error)return no(error)
  s.deck=s.loadouts[k].slice()
  const result=prior.startBattle(s,G.court.encounter(s,context))
  if(result.ok&&s.battle)G.arsenal.setup(s,k)
  return result
}
H.cardReason=(s,i)=>{
  if(G.partyAssists?.pending(s))return G.partyAssists.prompt
  const b=s.battle
  if(!b||b.summon)return prior.cardReason(s,i)
  return b.resolving?'正在结算':G.combos.reason(s,def(s,b.hand[i]))
}
H.cardCost=(s,id)=>s.battle?.summon?prior.cardCost(s,id):0
H.playCard=(s,i,choice)=>{
  if(G.partyAssists?.pending(s))return no(G.partyAssists.prompt)
  const b=s.battle,turn=b?.turn,previous=b?.isshin
  const result=prior.playCard(s,i,choice)
  if(!result.ok||!b||s.battle!==b||b.turn!==turn||b.summon)return result
  if(b.isshin&&b.isshin!==previous){
    const next=G.endTurn(s)
    return {...result,...next,forcedTurn:true}
  }
  return result
}
const potion=G.potion
G.potion=s=>G.combos.overheated(s.battle)?no(G.combos.heatLock):potion(s)
// Auto keeps its conservative phase boundary; manually played chains can continue.
H.autoTurn=s=>{
  if(G.partyAssists?.pending(s))return no(G.partyAssists.prompt)
  const b=s.battle
  if(!b)return runAutoTurn(s)
  b.autoPhaseBoundary=true
  try{return runAutoTurn(s)}finally{delete b.autoPhaseBoundary}
}
function runAutoTurn(s){
  const b=s.battle
  if(!b)return no('尚未开战')
  if(b.summon)return prior.autoTurn(s)
  const turn=b.turn
  if(s.hp<s.maxhp*.38&&s.potions&&!b.potionUsed)G.potion(s)
  let finishing=false,swordSteps=0
  while(s.battle===b&&b.turn===turn){
    // Different manual plays may legally retrieve the same crest. Auto must yield even on an immortal practice target.
    if(b.arm==='greatsword'&&++swordSteps>64)return G.endTurn(s)
    const target=b.enemies.findIndex(e=>e.hp>0&&e.violet)
    if(target>=0&&!b.enemies[b.enemyIndex].violet)G.selectEnemy(s,target)
    const i=G.combos.hint(s,true)
    const move=i>=0&&def(s,b.hand[i]).move
    // Auto protects the recovery window after a finisher. Manual chains stay unrestricted.
    if(i<0||finishing&&!move?.use&&!move?.fence&&move?.metric!=='over'&&!G.combos.venting(b,def(s,b.hand[i]))&&target<0&&b.shieldTurn!==turn)return G.endTurn(s)
    if(finishing&&target<0&&b.enemies.some(e=>e.hp>0&&e.thresholdQueue.length))return G.endTurn(s)
    if(move?.finish)finishing=true
    const result=G.playCard(s,i)
    if(!result.ok)return result
  }
  return ok()
}
H.setDeck=(s,id,delta)=>{
  const next=s.deck.slice()
  if(delta===1)next.push(id)
  else if(delta===-1&&next.includes(id))next.splice(next.indexOf(id),1)
  else return no('无效数量')
  return G.arsenal.edit(s,{cards:next})
}
H.dispatch=(s,a)=>{
  if(G.partyAssists?.pending(s)&&!['partyAssist','selectEnemy','loadCheckpoint'].includes(a.type))return no(G.partyAssists.prompt)
  if(a.type==='play'&&a.choice!=null&&!s.gameOver)return G.playCard(s,a.index,a.choice)
  // Overheat limits the protagonist's actions, not an independently earned
  // ally call/loadout. Their own tutorial, entitlement and summon guards still run.
  if(G.combos.overheated(s.battle)&&!['play','endTurn','selectEnemy','auto','loadCheckpoint','partyAssist','assistConfig'].includes(a.type))return no(G.combos.heatLock)
  if(a.type==='weaponDeck'||a.type==='katanaPreset')return G.arsenal.edit(s,a)
  if(a.type==='armWeapon')return G.arsenal.arm(s,a.family)
  if(['salvage','upgrade'].includes(a.type)&&s.items.find(g=>g.uid===a.uid)?.loan)return no('演武武器为借用装备')
  const result=prior.dispatch(s,a)
  if(result.ok&&['equip','unequip','autoBuild','newCycle'].includes(a.type)){
    s.items=s.items.filter(g=>!g.loan||g.uid===s.equipment.weapon)
    const a=G.arsenal
    a.chapter.equipFamily(s,a.equipped(s))
    a.refresh(s)
  }
  return result
}
function slamDamage(e,marks=e.oboroMarks||0){
  const percent=e.kind==='boss'||e.kind==='hidden'?5:25
  return Math.round(e.maxhp*percent*(10+marks)/1000)
}
function onDamage(s,e,ctx,event){
  if(ctx.dot||!ctx.card||!event.final)return
  e.damagedOnTurn=s.battle.turn
  if(!ctx.weaponHit&&!ctx.counter)return
  const b=s.battle
  G.combos.spirit.gain(b,e,ctx,event)
  b.comboHits++
  if(!ctx.shadow&&b.lastHits)b.lastHits[e.instanceId]=(b.lastHits[e.instanceId]||0)+1
  if(ctx.lift&&!event.slam){
    e.airborne=event.launch=true

  }
  if(e.airborne)event.airborne=true
  if(e.oboroMarks)event.oboroMarks=e.oboroMarks
  b.maxCombo=Math.max(b.maxCombo||0,b.comboHits)
  return b.comboHits
}
function endStance(s){
  const b=s.battle,stance=b.isshin
  if(!stance)return
  if(stance.book){stance.firstAction=false;return}
  b.isshin=null
  // A non-attack releases the timeline. 薄翼 still guards the next attack.
  if(!stance.reacted&&stance.card.move.metric==='dodge')b.wingGuard=stance
  else b.events.push({type:'stance-ended',turn:b.turn,reason:stance.reacted?'counter':'enemy-action'})
}
// No enemy action occurred at the manual shield handoff. Only 一闪 has a
// player-turn expiry; a pending one-action guard does not freeze the new hand.
function holdStance(b){
  const st=b.isshin
  if(!st)return
  b.isshin=null
  if(!st.book&&!st.reacted){
    if(st.card.move.metric==='dodge')b.wingGuard=st
    else b.awaitingCounter=st
  }
}
function enemyAction(s,fn){
  const b=s.battle
  if(!b.summon&&!b.isshin&&b.awaitingCounter){
    b.isshin=b.awaitingCounter;delete b.awaitingCounter
  }
  try{return fn()}finally{endStance(s)}
}
const physical=element=>!element||element==='physical'
// An earned legacy guard can stop an entire attack. Random evasion is not
// eligible for charged attacks, and Book 一闪 handles segments separately.
function wholeGuard(b,element){
  if(b.isshin&&!b.isshin.book)return 'isshin'
  if(b.summon)return ''
  if(b.wingGuard)return 'wingGuard'
  if(b.physicalBlocks&&physical(element))return 'physicalBlocks'
  if(b.phantomEvades>0)return 'phantomEvades'
  return b.evades>0?'evades':''
}
function enemyAttack(s,source,hit,element){
  const b=s.battle
  let st=b.isshin?.book?null:b.isshin
  if(!b.summon&&b.wingGuard){
    st??=b.wingGuard
    // A carried legacy stance can react without replacing a live Book stance.
    b.isshin??=st
    delete b.wingGuard
    // A delayed counter can interrupt cooling partway through a heat point.
    b.heat=Math.ceil(b.heat)
    b.heatUsed=Math.min(b.heatUsed,b.heat)
  }
  if(!st&&!b.summon&&b.physicalBlocks&&physical(element)){
    b.physicalBlocks--
    b.events.push({type:'parry',target:'player',turn:b.turn,source,physical:true})
    G.trigger(s,'block',{})
    return true
  }
  const phantom=!st&&!b.summon&&b.phantomEvades>0
  if(phantom)b.phantomEvades--
  else if(!st&&b.evades&&!b.summon)b.evades--
  else if(!st&&G.rng(s)>=s.dodge){hit();return false}
  if(st?.reacted)return true
  const parry=st&&st.card.move.metric!=='heat'&&st.card.move.metric!=='dodge'
  b.events.push({type:parry?'parry':'evade',target:'player',turn:b.turn,source})
  G.trigger(s,parry?'block':'evade',{})
  if(phantom)G.mirror.summon(s)
  if(!st)return true
  st.reacted=true
  const d=st.card,id=d.origin||d.id
  if(d.move.sword==='bastion'){
    if(!parry||b.block<=0)return true
    const bonus=Math.min(200,200*b.block/Math.max(1,G.actorMax(s)))
    st.mult=st.mult*(1+bonus/100)/(1+st.bonus/100);st.bonus=bonus
  }
  const targetMode=d.move.all?'all':'single'
  if(!d.move.all)G.selectEnemy(s,b.enemies.findIndex(e=>e.instanceId===source))
  b.events.push({type:'card-start',id,instanceId:d.id,name:d.name+'反击',presentation:true,bonus:st.bonus,heat:b.heat,
    artId:st.sheathed?'katana_sheathe_isshin':id,targetSide:'enemy',targetMode,targets:d.move.all?b.enemies.filter(e=>e.hp>0).map(e=>e.instanceId):[source],forced:true,turn:b.turn})
  b.comboHits=0
  b.lastHits={}
  G.effect(s,{op:'damage',targetMode,mult:st.mult,hits:st.hits},{source:'player',card:d,counter:true,swordOverflow:st.swordOverflow,guaranteedHit:true,forceCrit:st.forceCrit,blade:st.blade,syncIds:st.syncIds,record:st.syncIds?.length?{}:null})
  b.counterReady={boost:st.boost,hits:b.comboHits,id:d.id,style:d.schoolId||d.move.school,power:d.move.counter,target:source}
  G.log(s,st.hits?d.name+' · 闪避反击'+st.hits+'击，抢回合':d.name+'反击增伤+'+st.bonus+'% · '+(st.boost?'保留热量'+b.heat+'%抢回合，整段伤害+'+st.boost+'%':'格挡后抢回合'))
  return true
}
G.katana={origin,slamDamage,onDamage,endStance,holdStance,enemyAction,enemyAttack,wholeGuard,physical}
return G
})
