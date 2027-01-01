import {G,cards} from './katana-schools.js'
import './incarnations.js'
import {covenants} from '../friendships.js'
import {partners,partnerUse} from './partner-ultimates.js'

// The assist is not a weapon deck. Only authored slots (in this order), with
// their own actor's art, can be equipped. Currency and hero inventory never
// get spent here. A missing or outdated custom build falls back to the legal
// default; entitlement is always checked against the active save.
const MAX=100,perAttack=5
const budget={core:.75,link:.95,finish:1.55}
const slot=(role,core,...options)=>({role,core,power:budget[role],options})
const option=(id,gate)=>({id,gate})
const oath=n=>'arts_oath_'+n
// Reuse the existing authored friendship lesson, not a second balance table.
const learnedFromOath=id=>p=>{const rank=covenants.fujino.ranks.findIndex(r=>r.card===id)+1
  return rank>0&&p.rank>=rank&&p.learned(id)}
const fujino={id:'fujino',name:'藤乃',style:'狮誓',family:'greatsword',
  unlock:s=>!!s.worldState?.flags?.fujino_assist_token,
  accepts:d=>d?.family==='greatsword'&&d.move?.school==='oath',
  slots:[slot('core','weapon_greatsword'),slot('link',oath(5),option(oath(8),learnedFromOath(oath(8)))),
    slot('finish','tech_greatsword',option(oath(9),learnedFromOath(oath(9))))]}
const profiles={[fujino.id]:fujino}
for(const f of Object.values(G.forms.byBoss)){
  const at=i=>f.deck[i]
  profiles[f.owner]={id:f.owner,name:f.lord,style:f.resource,family:f.family,
    unlock:s=>(s.souls?.red?.[f.id]||0)>0,accepts:d=>d?.aspect===f.owner,
    slots:[slot('core',at(0)),slot('link',at(f.n===0?6:7)),slot('finish',at(18))]}
}
// A one-time story demonstration, not an obtainable card or roster member.
const cover={id:'field_post_cover',name:'弩炮掩护攻击'}
const juzo={id:'juzo',name:'重藏',trial:true}
const trial=s=>s.battle?.encounterContext?.fieldPostAmbush&&['pending','used'].includes(s.battle.fieldPostAssist)
const pending=s=>trial(s)&&s.battle.fieldPostAssist==='pending'
const prompt='助战槽已满，请先点「助战」发动重藏的掩护攻击。'
const beginPost=s=>{
  const b=s.battle
  if(!b?.encounterContext?.fieldPostAmbush||b.fieldPostAssist)return false
  b.fieldPostAssist='pending';b.assistCharge=MAX;return true
}
const face=id=>cards[id]||G.forms.skills[id]
for(const p of Object.values(profiles)){
  const core=p.slots.filter(x=>x.role==='core')
  if(core.length!==1||core[0].options.length||core[0].when||p.slots[0]!==core[0]||
    !p.slots.every(x=>x.power>0&&[x.core,...x.options.map(o=>o.id)].every(id=>p.accepts(face(id)))))
    throw Error('Invalid assist loadout: '+p.id)
}
const progress=(s,p)=>({rank:s.friendships?.[p.id]?.rank||0,
  // Read progress only: no new drop, recipe, price or consumption of boss rewards.
  victories:s.bestiary?.[G.forms.byBoss[p.id]?.encounter||p.id]?.kills||0,copies:s.bossCopies?.['boss_'+p.id]||0,
  learned:id=>(s.souls?.red?.[id]||0)>0})
const roster=s=>Object.values(profiles).filter(p=>p.unlock(s))
const available=s=>[...Object.values(partners).filter(p=>p.unlock(s)),...roster(s)]
const active=s=>trial(s)?juzo:available(s).find(p=>p.id===s.assistChoice)||partners.partner_tsubaki
const openSlots=(s,p)=>p.slots.filter(x=>!x.when||x.when(progress(s,p)))
const choices=(s,p)=>openSlots(s,p).map(x=>[x.core,
  ...x.options.filter(v=>!v.gate||v.gate(progress(s,p))).map(v=>v.id)])
function valid(s,p,ids){
  if(!p?.unlock(s)||!Array.isArray(ids))return false
  const pool=choices(s,p)
  return ids.length===pool.length&&new Set(ids).size===ids.length&&
    ids.every((id,i)=>pool[i].includes(id)&&p.accepts(face(id)))
}
const build=(s,p)=>{const ids=s.assistBuilds?.[p.id];return valid(s,p,ids)?ids:choices(s,p).map(row=>row[0])}
function configure(s,id,ids){
  if(trial(s))return {ok:false,reason:'本场重藏仅临时助战'}
  const p=Object.hasOwn(partners,id)?partners[id]:Object.hasOwn(profiles,id)&&profiles[id]
  if(!p||!p.unlock(s)||s.gameOver||s.battle?.resolving||s.battle?.summon)return {ok:false,reason:'此助战尚未解锁或当前不能配置'}
  if(ids!==undefined){
    if(p.film||!valid(s,p,ids))return {ok:false,reason:'不能移除核心招式、改变顺序或装备未解锁的招式'}
    s.assistBuilds={...s.assistBuilds,[id]:[...ids]}
  }
  s.assistChoice=id
  return {ok:true}
}
const clamp=n=>Math.max(0,Math.min(MAX,Number.isFinite(n)?n:0))
const value=b=>clamp(b?.assistCharge)
// One balance, with an explicit ownership boundary: exploration owns the
// saved reserve, a regular battle owns the live meter and returns the unused
// balance on victory. No duplicate balance can be cashed by a second battle.
// The opening lesson, practice and Juzo's scripted meter never own it.
const campaignBattle=b=>!!b&&!b.sparring&&!b.freePractice&&!b.encounterContext?.practiceFamily&&
  !b.encounterContext?.fieldPostAmbush&&b.worldEventId!=='encounter_early_flow_guard'
const reserve=s=>campaignBattle(s.battle)?value(s.battle):clamp(s.assistReserve)
function beginBattle(s){
  const b=s.battle
  b.assistCharge=campaignBattle(b)?clamp(s.assistReserve):0
  if(campaignBattle(b))s.assistReserve=0
}
function bankVictory(s){
  if(campaignBattle(s.battle))s.assistReserve=value(s.battle)
}
function migrateReserve(s){
  if(!s)return
  s.assistReserve=clamp(s.assistReserve)
  const b=s.battle
  if(!b)return
  // Old active regular saves already contain their earned meter. Do not
  // re-rate historical charge; neither an old victory nor the trial's free
  // full gauge creates a reserve. A checkpoint uses its own saved balance.
  if(campaignBattle(b)){b.assistCharge=value(b);s.assistReserve=0}
  else if(trial(s))b.assistCharge=pending(s)?MAX:0
  else b.assistCharge=0
}
function reason(s,id){
  const b=s.battle,p=active(s)
  if(!b?.arm||s.gameOver||!p||p.id!==id||!p.trial&&!p.unlock(s))return '没有可用的助战'
  if(b.resolving||b.summon||b.morph||b.sparring||b.freePractice||b.encounterContext?.practiceFamily||b.worldEventId==='encounter_early_flow_guard')return '当前不能发动助战'
  if(trial(s)&&!pending(s))return '重藏的临时助战已使用'
  if(value(b)<MAX)return '助战槽未满'
  if(!b.enemies?.some(e=>e.hp>0))return '没有目标'
  return ''
}
function charge(s,d,source,events,from){
  const b=s.battle
  if(!campaignBattle(b)||source!=='player'||!b.arm||b.summon||b.morph||value(b)===MAX||!d.move||d.link||!active(s))return
  for(let i=from;i<events.length;i++){
    const e=events[i]
    if(e.type==='damage'&&e.source==='player'&&e.final>0){b.assistCharge=Math.min(MAX,value(b)+perAttack);break}
  }
}
// Each assist has a small, explicit support rendition of the chosen technique.
// Use the real card's choreography / owner / hits, never its player-hand,
// heat, draw or end-turn effects. Three distinct beats, with a capped budget
// per beat so a multi-hit finisher cannot multiply its total contribution.
function use(s,id,permit){
  const why=reason(s,id)
  if(why)return {ok:false,reason:why}
  if(Object.hasOwn(partners,id))return partnerUse(G,s,partners[id],permit)
  if(id==='juzo'&&pending(s)){
    const b=s.battle,target=b.enemies[b.enemyIndex],source='assist:juzo'
    // The demonstration uses the existing core support budget; never lend
    // a new card to the hero or spend her hand, heat, or turn.
    b.fieldPostAssist='used';b.assistCharge=0
    b.events.push({type:'card-start',turn:b.turn,id:cover.id,instanceId:source+':0',name:cover.name,
      assist:id,source,presentation:true,scale:100,heat:0,targetMode:'single',targetSide:'enemy',targets:[target.instanceId]})
    G.damageEnemy(s,s.atk*budget.core,'physical',{source,assist:true,card:cover,hit:1,hits:1})
    G.settleGuestCard(s);G.log(s,'重藏助战结束。')
    return {ok:true}
  }
  const p=profiles[id],b=s.battle,ids=build(s,p),slots=openSlots(s,p),turn=b.turn,source='assist:'+id
  b.assistCharge=0
  let guard=0,oathTarget=null
  for(const [i,key] of ids.entries()){
    const d=face(key),target=b.enemies[b.enemyIndex],wave=b.wave
    if(s.battle!==b||b.turn!==turn||!target||target.hp<=0)break
    const hits=Math.min(4,Math.max(1,d.move.hits||1)+(d.move.sword==='king'?i:0))
    const power=slots[i].power*(oathTarget===target?1.5:1)
    const cash=p===fujino&&d.move.sword==='ridge'?guard*.5:0
    b.events.push({type:'card-start',turn:b.turn,id:key,instanceId:source+':'+i,name:d.name,
      assist:p.id,source,presentation:true,scale:100,heat:0,targetMode:'single',targetSide:'enemy',targets:[target.instanceId]})
    const hp=target.hp
    for(let hit=1;hit<=hits&&target.hp>0;hit++)
      G.damageEnemy(s,(s.atk*power+cash)/hits,'physical',{source,assist:true,card:d,hit,hits})
    if(p===fujino){
      if(d.move.sword==='sentry'&&guard>0)oathTarget=target
      if(d.move.sword==='stair'&&target.hp>0)target.airborne=true
      guard=(cash?0:guard)+Math.round((hp-target.hp)*(d.move.sword==='rise'?.4:.05))
    }
    // A legacy wave opens a new turn: stop. A same-turn reinforcement handoff
    // explicitly keeps the action window: advance to the next distinct beat,
    // picking the new instance, never spilling a spent hit or a target's mark.
    const settled=G.settleGuestCard(s)
    if(!settled.ok||settled.victory||settled.nextWave||settled.forcedTurn||s.battle!==b||b.turn!==turn||b.wave!==wave&&!settled.reinforcements)break
  }
  G.log(s,p.name+'助战结束。')
  return {ok:true}
}
export const partyAssists=G.partyAssists={MAX,perAttack,profiles,trial,pending,prompt,beginPost,face,progress,roster,available,active,choices,valid,build,configure,value,reserve,beginBattle,bankVictory,migrateReserve,reason,charge,use}
