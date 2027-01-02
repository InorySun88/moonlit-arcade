import './party-assists.js'
import {dealFlags} from './katana-book.js'
import './relics.js'
import {hasShadowGauges,butterfly,breakButterfly} from './sun.js'
import {arts} from './weapon-arts.js'
import * as chapter from '../chapter-one.js'
import {G,catalog,cards,keys,families,disciplines,stylesOf,retiredDew,seedLimit,mirrorReplacement,water,shadow,sunStrike,shadowDouble} from './katana-schools.js'

import {familyAllowed,restoreFriendships,typeAllowed} from '../friendships.js'

const R=G.deckRules
const own=(o,k)=>Object.hasOwn(o,k)
const keyFor=type=>keys.find(k=>catalog.arsenal.groups[k]?.[0]===type)||'katana'
const equipped=s=>keyFor(s.items.find(g=>g.uid===s.equipment.weapon)?.weaponType)
const fits=(id,k)=>cards[id]?.link?!cards[id].generatedOnly&&cards[id].link.family!==k:!!cards[id]?.move&&!cards[id].mantle&&cards[id].family===k
const base=Object.keys(cards).filter(id=>cards[id].move&&!cards[id].mantle||cards[id].link&&!cards[id].generatedOnly||id.startsWith('monster_')&&cards[id].kind==='combat'&&!cards[id].designStatus&&!cards[id].summonOwner&&!G.targeting.pending(cards[id]))
const resetId='link_reset'
const deckKeys=k=>stylesOf(k).flatMap(key=>disciplines[key].cards)
const switchSet=k=>{
  const i=keys.indexOf(k)
  return ['link_weapon_'+keys[(i+1)%8],'link_style_'+stylesOf(keys[(i+2)%8])[0],'link_random_cold','link_random_hot']
}
const presets={},mixed={}
for(const k of keys){
  const links=switchSet(k)
  const list=[]
  for(const style of stylesOf(k)){
    const ids=disciplines[style].cards
    if(style==='mirror'){
      const [split,,shatter,copy,keep,reflect,,thousand]=ids
      list.push(copy,reflect,split,keep,shatter,thousand)
      presets.mirror=[...ids,...ids,copy,reflect,split,keep,...links]
      continue
    }
    if(style==='twilight'){
      const [dawn,offering,eclipse,sea,,,,obsidian,chilian]=ids
      list.push(dawn,offering,eclipse,sea,obsidian,chilian)
      const legacy=ids.filter(id=>id!==sunStrike)
      presets[style]=[...legacy,...legacy,dawn,offering,...links]
      continue
    }
    if(style==='sleight'){
      const [crescent,,flood,surge,,tide,,eclipse,,drop]=ids
      list.push(crescent,flood,surge,tide,eclipse,drop)
      presets[style]=[...ids,...ids.slice(0,3),ids.at(-1),...Array(3).fill(disciplines.twilight.cards[0]),...Array(3).fill(shadowDouble),...links]
      continue
    }
    if(style==='swarm'){
      const [dawn,,,,,,,stone]=disciplines.twilight.cards
      const [tooth,,flood,surge]=disciplines.sleight.cards
      list.push(...[0,3,5,6,8,9].map(i=>ids[i]))
      presets[style]=[...ids,dawn,dawn,stone,tooth,tooth,flood,surge,shadowDouble,shadowDouble,...links]
      continue
    }
    const light=ids.filter(id=>cards[id].move.power&&!cards[id].gate&&!cards[id].move.finish)
    const strong=ids.find(id=>cards[id].gate&&!cards[id].move.finish)||(style==='lotus'?ids.find(id=>cards[id].move.book==='blaze'):undefined)
    const aid=ids.find(id=>cards[id].move.use)
    const end=ids.find(id=>cards[id].move.finish)
    // Keep the mixed deck's original physical cards when a changed face switches role.
    list.push(light[0],light[1],style==='lotus'?ids.find(id=>cards[id].move.book==='pluck'):light.at(-1),aid,strong,end)
    const recipe=arts.recipe(k,style)
    presets[style]=recipe?[...ids.flatMap((id,i)=>Array(recipe[i]).fill(id)),...links]:style==='oboro'?[...ids,...ids.slice(0,5),ids[7],...Array(3).fill(ids[0]),ids[3],ids[1],...links]:
      [...ids,...ids,...(style==='lotus'?ids.slice(0,4):light.slice(0,2)),...links]
  }
  const extras=deckKeys(k).filter(id=>!list.includes(id))
  list.push(extras.find(id=>cards[id].move.counter)||extras.find(id=>cards[id].move.use),
    extras.find(id=>cards[id].move.fence)||extras.find(id=>cards[id].move.power&&!cards[id].gate)||list[0])
  mixed[k]=[...list,...links]
}
catalog.katanaPresets.lotus=presets.lotus
catalog.katanaPresets.mirror=presets.mirror
catalog.arsenal.examples.reflections.cards=catalog.arsenal.examples.reflections.cards.map(id=>mirrorReplacement[id]||id)
export function legal(s,list,k=equipped(s)){
  if(!own(families,k))return '未知武器。'
  if(chapter.active(s)&&k!=='katana')return chapter.locked
  if(!familyAllowed(s,k))return G.friendships.lockText
  if(!Array.isArray(list)||list.length<20||list.length>30)return '每套武器牌组需要20至30张。'
  for(const id of list){
    if(typeof id!=='string'||!own(cards,id))return '无法识别的卡牌。'
    if(chapter.active(s)&&chapter.switchCard(cards[id]))return chapter.locked
    if(!chapter.cardAllowed(s,cards[id]))return G.friendships.cardLock(s,cards[id])||chapter.locked
    if(!fits(id,k))return cards[id].link?'不能切换到当前武器。':cards[id].mantle?'首胜魂卡在助战槽使用，不编入武器牌组。':'仅限同系招式与换武牌。'
  }
  return R.validateDeck(list,s.souls.red,cards,{max:30})[0]||''
}
function preset(s,k=equipped(s),list=s.loadouts[k]){
  if(list.join()===mixed[k].join())return 'mixed'
  return stylesOf(k).find(key=>presets[key].join()===list.join())||''
}
function refresh(s){
  s.deck=[...s.loadouts[equipped(s)]]
}
function firstDeck(s,k,old){
  const list=old.filter(id=>fits(id,k))
  if(list.length<1)return mixed[k].slice()
  const result=[]
  for(const id of list){
    if(result.length>=30)break
    if(result.filter(c=>c===id).length<Math.min(R.deckCopyLimit(cards[id]),s.souls.red[id]||0))result.push(id)
  }
  if(!result.some(id=>cards[id].link))result.push(...switchSet(k).slice(0,30-result.length))
  for(const id of mixed[k]){
    if(result.length>=20)break
    if(result.filter(c=>c===id).length<R.deckCopyLimit(cards[id]))result.push(id)
  }
  return legal(s,result,k)?mixed[k].slice():result
}
function unlock(s){
  const red=s.souls.red
  if(!chapter.active(s)&&s.lv>=5&&!red[resetId]){
    red[resetId]=1
    ;(s.newCards??=[]).push(resetId)
    G.log(s,'Lv.5 · 解锁「轮回换武」，可编入任意武器牌组。')
  }
}
function migrateLotus(s){
  const red=s.souls.red,deck=s.loadouts.katana,b=s.battle
  delete red[retiredDew]
  const replacements=[]
  if(Array.isArray(deck)&&deck.includes(retiredDew)){
    const options=['katana_lotus_veil','katana_lotus_graft',...disciplines.lotus.cards,...deckKeys('katana')]
    for(const [i,id] of deck.entries())if(id===retiredDew){
      const next=options.find(key=>deck.filter(v=>v===key).length<Math.min(red[key]||0,R.deckCopyLimit(cards[key])))
      if(next){deck[i]=next;replacements.push(next)}
    }
    if(deck.slice().sort().join()===presets.lotus.slice().sort().join())s.loadouts.katana=presets.lotus.slice()
  }
  if(!b?.arm)return
  b.lotusCap??=0
  if(b.lotusReturns&&!b.cardData[retiredDew])return
  b.lotusReturns??={}
  for(const e of b.enemies)if(e.lotusMarks!=null){
    if(!b.bookVersion)e.lotusSeeds=Math.min(seedLimit,e.lotusMarks)
    delete e.lotusMarks
  }
  // Every pile, including frozen and switched-out hands, refers to these same UIDs.
  delete b.cardData[retiredDew]
  delete b.rewardStart?.counts?.['red:'+retiredDew]
  for(const [uid,d] of Object.entries(b.cardData)){
    const origin=d.origin===retiredDew?(!d.temporary&&replacements.shift())||'katana_lotus_veil':d.origin
    const current=d.aspect?G.forms.skills[origin||uid]:cards[origin||uid]
    if(current?.move?.school==='lotus'){
      const {temporary,copied,excludeAfterUse}=d
      b.cardData[uid]={...current,id:uid,origin,temporary,copied,excludeAfterUse}
    }else if(current){
      if(d.aspect)d.image=current.image
      if(d.desc?.includes('利用')||current.id==='gray_blood'||d.move?.blood)d.desc=current.desc
    }
  }
  for(const t of [b.masteryWeapon,...Object.values(b.equipmentData||{})]){
    if(!t?.mastery?.shifts?.includes(retiredDew))continue
    const current=catalog.equipment[t.id||t.mastery.key]
    if(current)t.mastery=current.mastery
  }
}
function migrateMirror(s){
  const red=s.souls.red,b=s.battle,deck=s.loadouts.katana
  delete red[water]
  for(const [id,next] of Object.entries(mirrorReplacement)){
    if(red[id])red[next]=Math.max(red[next]||0,red[id])
    delete red[id]
  }
  // Nine old card types become eight. Reserve the one-to-one replacements first.
  const extra='katana_mirror_moon',fill=[]
  if(deck?.some(id=>mirrorReplacement[id])){
    const next=deck.map(id=>id===extra?null:mirrorReplacement[id]||id)
    const candidates=['katana_mirror_split','katana_mirror_keep',...disciplines.mirror.cards,...deckKeys('katana')]
    for(const [i,id] of next.entries())if(!id){
      const choice=candidates.find(k=>next.filter(v=>v===k).length<Math.min(red[k]||0,R.deckCopyLimit(cards[k])))
      if(choice){next[i]=choice;fill.push(choice)}
    }
    s.loadouts.katana=next.slice().sort().join()===presets.mirror.slice().sort().join()?presets.mirror.slice():next
  }
  if(!b?.arm||!Object.keys(mirrorReplacement).some(k=>b.cardData[k]))return
  for(const old of Object.keys(mirrorReplacement)){
    delete b.cardData[old]
    delete b.rewardStart?.counts?.['red:'+old]
  }
  for(const id of disciplines.mirror.cards){
    b.cardData[id]=cards[id]
    if(b.rewardStart?.counts)b.rewardStart.counts['red:'+id]=red[id]||0
  }
  for(const [uid,d] of Object.entries(b.cardData)){
    if(d.aspect)d.image=G.forms.skills[d.origin||uid]?.image||d.image
    if(!mirrorReplacement[d.origin])continue
    const origin=d.origin===extra&&!d.temporary&&fill.length?fill.shift():mirrorReplacement[d.origin]
    const {temporary,copied,excludeAfterUse}=d
    b.cardData[uid]={...cards[origin],id:uid,origin,temporary,copied,excludeAfterUse}
  }
  if(b.isshin?.card.move?.school==='mirror')delete b.isshin
  b.cadence=b.cadence?.filter(c=>c.k!=='mirror')
  for(const t of [b.masteryWeapon,...Object.values(b.equipmentData||{})]){
    if(t?.mastery?.shifts?.some(id=>mirrorReplacement[id]))t.mastery=catalog.equipment[t.id||t.mastery.key]?.mastery
  }
}
function migrateShadows(s){
  const b=s.battle
  const dusk='arts_sleight_10',burial='arts_swarm_10'
  // The old all-butterfly preset cannot charge either gauge. Keep custom lists intact.
  const old=disciplines.swarm.cards.filter(id=>id!==burial&&id!==shadowDouble)
  const preset=s.loadouts.daggers?.join()===[...old,...old,...old.slice(0,2),...switchSet('daggers')].join()
  if(preset)s.loadouts.daggers=presets.swarm.slice()
  for(const id of [dusk,burial,sunStrike,shadowDouble])s.souls.red[id]=Math.max(3,s.souls.red[id]||0)
  if(!b?.arm||b.sun!=null&&b.cardData[dusk]&&b.cardData[burial])return
  const oldSun=b.sun==null
  const oldMoon=!b.cardData[dusk],oldSwarm=!b.cardData[burial]
  if(oldSun){
    Object.assign(b,{sun:0,moon:0,obsidian:0,dawnFees:{}})
    delete b.phase
  }
  const retired=k=>oldMoon&&k==='sleight'||oldSun&&k==='twilight'||oldSwarm&&k==='swarm'
  b.cadence=b.cadence.filter(c=>!retired(c.k))
  if(retired(b.mirrorLast?.card.move?.school)||b.mirrorLast?.card.move?.finalCut)delete b.mirrorLast
  for(const id of [dusk,burial])if(!b.cardData[id]){
    b.cardData[id]={...cards[id]}
    if(b.rewardStart?.counts)b.rewardStart.counts['red:'+id]=s.souls.red[id]
  }
  const kept=new Set(),replacements=presets.swarm.filter(id=>!old.includes(id)&&!cards[id].link)
  // Piles, frozen hands and retained cards point at these same physical IDs.
  for(const [uid,d] of Object.entries(b.cardData)){
    if(preset&&!d.temporary&&old.includes(d.origin)){
      if(kept.has(d.origin))d.origin=replacements.shift()
      else kept.add(d.origin)
    }
    const current=cards[d.origin||uid]
    if(!retired(current?.move?.school)&&!retired(current?.link?.style)&&!current?.move?.finalCut&&!(preset&&d.move?.school==='swarm'))continue
    const {origin,temporary,copied,excludeAfterUse}=d
    b.cardData[uid]={...current,id:uid,origin,temporary,copied,excludeAfterUse}
  }
  if(b.arm==='daggers'&&!b.summon&&!b.morph&&!b.hand.some(id=>{
    const d=G.definition(s,id)
    return d.move&&!G.combos.reason(s,d)
  }))fill(s)
}
// Saves snapshot complete physical card faces; do not rebuild their hands,
// retained cards, copy overrides, or equipped deck when changing a school's rules.
function migrateGreatsword(b){
  if(!b?.cardData?.arts_lastlight_9||b.cardData.weapon_greatsword?.move?.sword==='rise'&&b.cardData.arts_lastlight_9.move?.trueRelease)return
  // An old turn may already have earned this target a launch vulnerability. Leave it
  // on the physical enemy until the ordinary landEnemies/end-turn boundary.
  for(const d of [...Object.values(b.cardData),b.isshin?.card,b.mirrorLast?.card]){
    if(!d||d.aspect)continue
    const current=cards[d.origin||d.id]
    if(current?.family==='greatsword'&&current.move){
      for(const key of ['name','move','school','desc','heat','gate','mult','targetMode','targetSide','tags'])d[key]=current[key]
    }else if(current?.link?.style==='lastlight'){
      d.name=current.name;d.desc=current.desc
    }
  }
}
// Existing physical IDs, piles, deck choices, old ownership and in-flight card instances survive.
function migrateDaggerCycle(b){
  // Refresh obsolete physical faces even in a v3 battle saved after the
  // common dual-gauge migration. Never reprice a legacy guard already paid.
  for(const d of Object.values(b?.cardData||{}))if(!d.aspect&&(d.origin||d.id)==='arts_swarm_3'&&
    (d.move?.counter||d.targetSide!=='enemy'||!d.move?.thinWing)){
    const next=cards.arts_swarm_3
    for(const key of ['name','move','desc','guaranteedHit','tags','targetMode','targetSide','mult'])d[key]=next[key]
  }
  if(!b?.arm||b.daggerCycle===3)return
  const legacyFees=b.daggerCycle!==2
  for(const d of Object.values(b.cardData)){
    const current=cards[d.origin||d.id]
    if(d.aspect||!current||!shadow(current.move))continue
    if(legacyFees)Object.assign(d,current,{id:d.id,origin:d.origin})
    else Object.assign(d,{move:current.move,desc:current.desc})
  }
  // Queued counters and recorded mirror damage were already paid. Keep their
  // snapshots as-is rather than cancelling the stance or pricing a past action again.
  if(legacyFees)b.dawnFees={}
  b.butterflyChain=false
  b.daggerCycle=3
}
// Saved battles snapshot card faces, including physical UIDs in frozen piles.
function migrateBlade(b){
  if(!b?.arm)return
  // Active fights snapshot printed faces. Refresh only this obsolete text;
  // never redeal a saved card, recompute an earlier cast, or reset its resources.
  const link=cards.katana_lotus_link,old=b.cardData?.[link.id]
  if(old&&old.desc!==link.desc)for(const d of Object.values(b.cardData)){
    if((d.origin||d.id)===link.id)d.desc=link.desc
  }
  // Imported saves may have a stale inactive bar, but never discard a same-
  // weapon save's progress or the shared heat limit already earned this turn.
  if(b.arm!=='katana')clearBladeGauge(b)
  if(b.bookVersion!==1){
    b.bookVersion=1
    dealFlags(b,Object.values(b.cardData||{}).filter(d=>d.origin&&!d.aspect).map(d=>d.origin),cards)
    const owned=b.arm==='katana'&&b.bookDeck&&(!b.mirrorDeck||['oboro','lotus'].includes(b.lastStyle))
    b.bookRank=owned?Math.min(3,b.bladeRank||0):0
    b.bookGauge=owned?Math.min(100,b.bladeGauge||0):0
    if(owned)b.bladeRank=b.bladeGauge=0
    b.oboroStacks=b.refined=b.bookEvades=b.lotusAttack=0
    for(const d of Object.values(b.cardData||{})){
      const next=cards[d.origin||d.id]
      if(!d.aspect&&next?.move?.book){
        for(const k of ['name','move','desc','school','heat','gate','mult','targetMode','targetSide','tags','guaranteedHit'])d[k]=next[k]
      }
    }
    // Already-paid queued stances keep their historical snapshot.
    for(const e of b.enemies||[]){delete e.lotusSeeds;delete e.lotusLayers}
  }
  if(b.bladeVersion===1)return
  Object.assign(b,{bladeVersion:1,bladeRank:0,bladeGauge:0,bladeCap:0})
  delete b.mirrorLast
  for(const foe of b.enemies)delete foe.oboroMarks
  for(const d of [...Object.values(b.cardData||{}),b.isshin?.card]){
    if(!d||d.aspect)continue
    const current=cards[d.origin||d.id]
    if(current?.family==='katana'&&current.move)
      for(const field of ['move','desc','school','heat','gate','mult','targetMode','targetSide'])d[field]=current[field]
  }
}
// Old saves stored two competing Katana gauges and snapshots of obsolete
// card rules. Convert once without deleting the save or rebuilding any piles.
function migrateMirrorBook(b){
  if(!b?.arm||b.mirrorBookVersion===1)return
  const oldActive=b.arm==='katana'&&(b.lastBladeBook===false||!b.bookDeck&&b.mirrorDeck)
  if(oldActive){
    b.bookRank=Math.min(3,b.bladeRank||0)
    b.bookGauge=Math.min([100,100,150,200][b.bookRank],b.bladeGauge||0)
  }
  b.bookRank??=0;b.bookGauge??=0
  b.bladeGauge=b.bladeRank=0;b.mirrorBookVersion=1
  for(const [uid,d] of Object.entries(b.cardData||{})){
    const next=cards[d.origin||uid]
    if(!d.aspect&&next?.move?.mirror){
      const {id,origin,temporary,copied,excludeAfterUse}=d
      b.cardData[uid]={...next,id,origin,temporary,copied,excludeAfterUse}
    }
  }
  b.clones=(b.clones||[]).slice(0,5).map(c=>({id:c.id,turn:b.turn}))
  delete b.mirrorLast;delete b.mirrorReward // A historical once-earned phantom guard may still be spent.
}
// Retire only the old mantle slots. Keep every unrelated card in order, and
// replace the vacated slot only with a legal copy the player already owns.
function migrateAssists(s){
  const b=s.battle,sub={}
  if(s.assistSchema===1&&!b?.morph)return
  s.assistSchema=1
  for(const [k,list] of Object.entries(s.loadouts||{})){
    if(!Array.isArray(list)||!list.some(id=>cards[id]?.mantle))continue
    const remaining=list.filter(id=>!cards[id]?.mantle)
    const candidates=[...new Set([...remaining,...deckKeys(k),...Object.keys(s.souls.red)])]
    const restored=list.flatMap(id=>{
      if(!cards[id]?.mantle)return [id]
      const available=candidates.find(x=>fits(x,k)&&chapter.cardAllowed(s,cards[x])&&
        (s.souls.red[x]||0)>remaining.filter(v=>v===x).length&&R.deckCopyLimit(cards[x])>remaining.filter(v=>v===x).length)
      if(!available)return [] // never mint a new copy to replace a legacy slot
      remaining.push(available);sub[id]=available;return [available]
    })
    s.loadouts[k]=restored
  }
  if(!b)return
  if(b.morph)G.forms.leave(b)
  const body=b.summon?.frozen||b,piles=[body,...Object.values(b.piles||{})]
  for(const [uid,d] of Object.entries(b.cardData||{})){
    if(!d.mantle||!d.origin)continue // leave catalogue definitions and ownership alone
    const next=sub[d.origin]
    if(next)b.cardData[uid]={...cards[next],origin:next,id:uid}
    else for(const p of piles)for(const z of ['hand','draw','discard','excluded','spent'])if(Array.isArray(p[z]))p[z]=p[z].filter(v=>v!==uid)
  }
}
function migrate(s){
  if(!s)return
  restoreFriendships(s)
  const red=s.souls.red
  // Old saves could bank shadows under other weapons. Never reset an active weapon on load.
  if(s.battle?.arm&&s.battle.sun!=null&&!hasShadowGauges(s.battle))clearShadowGauge(s.battle)
  G.forms.restore(s)
  migrateAssists(s)
  const faceBattle=s.battle
  if(faceBattle?.mirrorFaces){
    const hand=faceBattle.summon?.frozen?.hand||faceBattle.hand||[]
    for(const id of Object.keys(faceBattle.mirrorFaces))if(!hand.includes(id))G.mirror.clearFace(faceBattle,id)
  }
  migrateGreatsword(s.battle)
  migrateBlade(s.battle)
  arts.refresh(s.battle,cards)
  for(const g of s.items)if(g.name?.endsWith('·训练武器')&&catalog.equipment[g.templateId]?.family)g.name=catalog.equipment[g.templateId].name
  chapter.win(s)
  if(s.campaignMode===chapter.mode){
    migrateDaggerCycle(s.battle)
    G.restoreSunMastery(s)
    unlock(s)
    refresh(s)
    if(s.checkpoint)migrate(s.checkpoint)
    return
  }
  if(!s.loadouts){
    for(const id of base)if(id!==resetId)red[id]=Math.max(red[id]||0,cards[id].copies||0,3)
    const old=(s.deck||[]).map(id=>mirrorReplacement[id]||id)
    const custom=old.join()!==catalog.starterDeck.join()
    if(custom)s.preHeatDeck=old.slice()
    s.loadouts=Object.fromEntries(keys.map(k=>[k,firstDeck(s,k,custom&&old.some(id=>cards[id]?.family===k&&cards[id].move)?old:[])]))
    s.arsenalVersion=catalog.arsenal.version
    s.katanaSetVersion=catalog.katanaSetVersion
    s.arcadeCollection=true
    if(s.battle&&!s.battle.arm)convertBattle(s)
  }
  const b=s.battle
  if(b?.arm&&(b.coolingBuff==null||b.heatCap==null||!b.cadence||b.air!=null)){
    // Old battles snapshot every physical card. Keep the instance IDs and pile order.
    if(b.air>0)b.enemies[b.enemyIndex].airborne=true
    delete b.air
    b.heatCap??=Math.min(500,100*(1+(b.swaps||0)))
    b.heatUsed??=0
    b.cadence??=[]
    b.coolingBuff??=0
    b.lastUsed??=!!b.cooled
    delete b.cooled
    for(const d of Object.values(b.cardData)){
      const updated=cards[d.origin||d.id]
      if(updated?.move||updated?.link||updated?.kind==='gray')Object.assign(d,updated,{id:d.id})
    }
  }
  if(b)delete b.chainLeft
  migrateMirror(s)
  migrateMirrorBook(s.battle)
  migrateLotus(s)
  migrateShadows(s)
  if(b?.arm&&b.sunTurn===undefined){
    // Legacy saves had permanent full-slot buffs. Honor them for the loaded turn only.
    b.sunTurn=b.sun===100?b.turn:null
    b.moonTurn=b.moon===100?b.turn:null
    for(const d of Object.values(b.cardData)){
      const current=cards[d.origin||d.id]
      if(current&&shadow(current.move)&&!d.aspect)Object.assign(d,current,{
        id:d.id,origin:d.origin,temporary:d.temporary,copied:d.copied,excludeAfterUse:d.excludeAfterUse
      })
    }
    if(b.mirrorLast?.card.move?.edict)delete b.mirrorLast
    for(const id of [sunStrike,shadowDouble])if(b.rewardStart?.counts)b.rewardStart.counts['red:'+id]=s.souls.red[id]
  }
  migrateDaggerCycle(b)
  unlock(s)
  for(const k of keys)if(legal(s,s.loadouts[k],k))s.loadouts[k]=mixed[k].slice()
  refresh(s)
  if(s.checkpoint)migrate(s.checkpoint)
}
function edit(s,a){
  if(s.battle||s.gameOver)return {ok:false,reason:'只能在探索时编组。'}
  const k=a.family||equipped(s)
  if(!own(families,k))return {ok:false,reason:'未知武器。'}
  const list=a.type==='katanaPreset'?a.key==='mixed'?mixed[k]:presets[a.key]:a.cards
  const error=legal(s,list,k)
  if(error)return {ok:false,reason:error}
  s.loadouts[k]=list.slice()
  refresh(s)
  return {ok:true}
}
// A temporary training weapon makes all eight starting choices available in the first region.
// It cannot be sold or upgraded and is returned when normal equipment replaces it.
function arm(s,k){
  if(!own(families,k)||s.battle||s.gameOver)return {ok:false,reason:'当前不能更换起手武器。'}
  if(chapter.active(s)&&k!=='katana')return {ok:false,reason:chapter.locked}
  if(!familyAllowed(s,k))return {ok:false,reason:G.friendships.lockText}
  let gear=s.items.filter(g=>g.slot==='weapon'&&!g.loan&&keyFor(g.weaponType)===k&&g.levelRequired<=s.lv)
    .sort((a,b)=>G.gearStats(b).atk-G.gearStats(a).atk)[0]
  if(!gear){
    if(chapter.active(s)||s.campaignMode===chapter.mode&&!s.loadouts[k]?.length)return {ok:false,reason:'先取得对应武器。'}
    const loan=s.items.find(g=>g.loan)
    if(!loan&&s.items.length>=G.gearCapacity)return {ok:false,reason:'仓库已满。'}
    gear={uid:'armory_'+k,id:'armory_'+k,slot:'weapon',loan:true,quality:'common',levelRequired:1,tier:0,upgrade:0,
      name:'演武·'+families[k],weaponType:catalog.arsenal.groups[k]?.[0]||'刀',stats:{atk:5},notes:'演武场借用，换装后自动归还。'}
    if(loan)s.items[s.items.indexOf(loan)]=gear
    else s.items.push(gear)
  }
  return G.dispatch(s,{type:'equip',uid:gear.uid})
}
function regionGift(s){
  const type=catalog.arsenal.route[s.zone]
  if(type&&s.zone&&typeAllowed(s,type)&&!s.battle&&!s.gameOver&&s.items.length<G.gearCapacity&&!s.weaponTypesOwned.includes(type))
    G.giveGear(s,G.makeGear(s,s.zone,'weapon','common',type,G.gearTemplate(s.zone,'weapon',type).id))
}
const zones=['hand','draw','discard','excluded']
function physical(b,id){
  const uid='art_instance_'+(++b.nextTemporary)
  b.cardData[uid]={...cards[id],id:uid,origin:id}
  b.cardAcquisition[uid]='deck'
  return uid
}
function newPile(s,k,list=s.loadouts[k]){
  const draw=G._internals.shuffle(s,list).map(id=>physical(s.battle,id))
  return {draw,hand:[],discard:[],excluded:[]}
}
function setup(s,k=equipped(s)){
  const b=s.battle
  if(chapter.active(s))b.chapterOne=true
  else if(s.campaignMode===chapter.mode)b.unlockedArms=keys.filter(key=>s.loadouts[key]?.length&&familyAllowed(s,key))
  b.arm=k;dealFlags(b,s.loadouts.katana||[],cards);b.piles={};b.heat=0;b.spent=[];b.cardAcquisition={};b.entered=[];b.nextTemporary||=0
  for(const zone of ['hand','draw'])b[zone]=b[zone].map(id=>physical(b,id))
  G.combos.startRound(s,true)
  fill(s,true)
}
function convertBattle(s){
  const b=s.battle,body=b.summon?.frozen||b
  if(b.technique?.held)for(const id of b.technique.held){
    const i=body.draw.indexOf(id)
    if(i!==-1)body.hand.push(...body.draw.splice(i,1))
  }
  delete b.technique;delete b.arts
  const old=zones.flatMap(zone=>body[zone]).map(id=>b.cardData[id]?.origin||id)
  const k=keys.find(key=>old.some(id=>cards[id]?.family===key&&cards[id].move))||equipped(s)
  Object.assign(b.cardData,cards)
  b.arm=k;b.piles={};b.heat=0;b.spent=[];b.entered=[];b.cardAcquisition||={};b.nextTemporary||=0
  const pool=s.loadouts[k].slice()
  for(const zone of zones)body[zone]=body[zone].filter(uid=>{
    const id=b.cardData[uid]?.origin||uid,i=pool.indexOf(id)
    if(i<0)return cards[id]?.kind==='boss'
    pool.splice(i,1)
    b.cardData[uid]={...cards[id],id:uid,origin:id}
    return true
  })
  body.draw.push(...pool.map(id=>physical(b,id)))
  body.energy=0
  G.combos.startRound(s,true)
  b.spent=[...body.discard]
  if(!b.summon)fill(s,true)
}
function targets(b,link){
  if(b.chapterOne||link.reset&&(b.resetUsed||!b.entered.length))return []
  return (b.unlockedArms||keys).filter(k=>k!==b.arm&&(!link.family||link.family===k)&&(link.reset||!b.entered.includes(k)))
}
// Borrow from the configured decks, without moving their physical cards or changing weapons.
function borrow(s,side){
  const directed=new Set(s.loadouts.daggers.map(id=>cards[id].link)
    .filter(link=>link?.family&&!!link.keep===(side==='hot')).map(link=>link.family))
  const attack=id=>cards[id].move?.power&&!cards[id].mantle&&chapter.cardAllowed(s,cards[id])
  const eligible=keys.filter(k=>k!=='daggers'&&familyAllowed(s,k))
  const matched=eligible.filter(k=>directed.has(k))
  const choices=matched.length?matched:eligible
  const armed=choices.filter(k=>s.loadouts[k].some(attack))
  // All-support custom decks are legal. Keep the selected weapon and use its mixed preset.
  const pool=armed.length?armed:choices
  const family=pool[Math.floor(G.rng(s)*pool.length)]
  const deck=(armed.length?s.loadouts:mixed)[family].filter(attack)
  const result=[]
  while(result.length<5)result.push(...G._internals.shuffle(s,deck).slice(0,5-result.length))
  return result
}
function recycle(s){
  const b=s.battle
  const available=b.discard.filter(id=>!b.spent.includes(id))
  if(!available.length)return false
  b.discard=b.discard.filter(id=>b.spent.includes(id))
  b.draw=G._internals.shuffle(s,[...b.draw,...available])
  return true
}
function seek(s,match,{recover,excluded}={}){
  const b=s.battle
  for(const zone of excluded?[b.draw,b.discard,b.excluded]:[b.draw,b.discard]){
    const i=zone.findIndex(id=>(recover||!b.spent.includes(id))&&match(G.definition(s,id)))
    if(i<0)continue
    const id=zone.splice(i,1)[0]
    if(recover)b.spent=b.spent.filter(uid=>uid!==id)
    b.hand.push(id);b.cardAcquisition[id]='search'
    return id
  }
}
const ceiling=s=>s.graySlots.includes('gray_archive')?8:7
const starter=d=>d.move?.book==='crown'?false:shadow(d.move)?!!(d.move.dawn||d.move.crescent):!!(d.move?.power&&!d.gate&&!d.move.finish&&!d.mantle&&!(d.family==='katana'&&d.move.use)||d.move?.mirror==='copy')
function fill(s,opening=false,style){
  const b=s.battle
  if(!b||b.summon||b.freePractice)return
  const size=opening&&!b.swaps?Math.max(5,s.handSize):5,max=ceiling(s)
  // A seeded Lotus attack is still an attack when its vent can be paid.
  // Otherwise a pure native deck can be left with four transfers and no opener.
  const attack=d=>shadow(d.move)?d.move.power&&!d.move.finish&&!G.combos.reason(s,d):starter(d)&&(!G.combos.venting(b,d)||b.arm==='katana'&&!G.combos.reason(s,d))
  const change=d=>d.link&&targets(b,d.link).length
  const aid=d=>d.move?.use>0&&!d.mantle
  const finale=d=>(d.move?.finish||d.move?.drop)&&!G.combos.reason(s,d)
  const count=match=>b.hand.filter(id=>match(G.definition(s,id))).length
  // Draw from real piles. At a fresh deal exchange only redundant cards for missing roles.
  function ensure(match,n=1){
    while(count(match)<n){
      const keep=b.hand.slice()
      if(!seek(s,match))return
      if(keep.length>=(opening?size:max)){
        const at=keep.findLastIndex(id=>{
          const d=G.definition(s,id)
          return !d.mantle&&!d.link?.water&&!b.dawnFees[id]&&!G.mirror.held(b,id)&&!G.combos.venting(b,d)&&!match(d)&&(!attack(d)||count(attack)>2)&&(!change(d)||count(change)>1)&&(!aid(d)||count(aid)>1)&&(!finale(d)||count(finale)>1)
        })
        if(at>=0){
          const [id]=b.hand.splice(at,1)
          G.mirror.clearFace(b,id);b.draw.unshift(id)
        }else if(b.hand.length>max||opening&&!b.swaps&&b.turn===1){
          const id=b.hand.pop()
          G.mirror.clearFace(b,id);b.draw.push(id);return
        }
      }
    }
  }
  if(opening){
    ensure(attack,2)
    ensure(change)
    ensure(aid)
  }
  if(style)ensure(d=>d.move?.school===style&&!d.move.finish&&(!shadow(d.move)||attack(d)))
  const mirrors=b.arm==='katana'&&b.clones?.length>0&&b.heat>=40
  if(b.heat>=60||mirrors||b.arm==='daggers'&&(b.heat>b.heatUsed||G.combos.sunlit(b)||G.combos.moonlit(b)))ensure(finale)
  if(b.arm==='daggers'&&!b.morph){
    if(b.sun===100&&b.moon===100&&G.combos.sunlit(b)&&G.combos.moonlit(b))ensure(d=>butterfly(d.move)&&attack(d))
    else{
      if(!count(attack))ensure(d=>d.move?.shadowDouble)
      if((b.sun<100||!G.combos.sunlit(b))&&b.heat<b.heatCap)ensure(d=>d.move?.school==='twilight'&&attack(d))
      if((b.moon<100||!G.combos.moonlit(b))&&(b.heat>b.heatUsed||G.combos.moonlit(b)))ensure(d=>d.move?.school==='sleight'&&attack(d))
    }
    if(b.block>0&&b.sun<100)ensure(d=>d.move?.fence&&!G.combos.reason(s,d))
  }
  if(b.heat<b.heatCap){
    if(mirrors||b.localStrikes>=3||b.heatCap-b.heat<=24)ensure(change)
    ensure(attack)
    // A copy, four switches and a counter are not a playable attack chain.
    // Draw its payload from the existing pile; do not invent a card.
    if(b.arm==='katana'&&!b.morph&&count(d=>d.move?.copy)){
      const payload=d=>d.move?.power&&!d.move.finish&&!d.move.copy&&!G.combos.reason(s,d)
      if(!count(payload))ensure(payload)
    }
    // A hand of 照影 and weapon transfers needs an effect that can keep this weapon.
    if(count(d=>d.move?.copy)&&!count(d=>d.move&&!d.move.copy&&!d.move.pass)){
      ensure(d=>d.move?.reflect||d.move?.split||d.move?.phantom)
    }
  }else{
    if(b.heatUsed<b.heat||G.combos.sunlit(b))ensure(d=>aid(d)&&!G.combos.reason(s,d))
    if(b.arm==='daggers'&&!b.morph){
      if(b.heat>b.heatCap)ensure(d=>d.move?.metric==='over')
      ensure(d=>d.move?.fence&&!G.combos.reason(s,d))
    }
  }
  if(b.morph&&b.heat<b.heatCap)ensure(d=>G.forms.follows(b,d.move)&&!G.combos.reason(s,d))
  if(b.arm==='daggers'&&b.enemies[b.enemyIndex].violet&&b.sun===100&&b.moon===100&&G.combos.sunlit(b)&&G.combos.moonlit(b))ensure(d=>d.move?.breaker&&attack(d))
  const last=b.cadence?.at(-1)
  if(last&&!opening&&!b.morph&&b.hand.length<size){
    const follows=d=>d.move?.school===last.k&&(d.origin||d.id)!==last.name&&!d.move.counter&&!G.combos.reason(s,d)
    if(!count(follows))seek(s,follows)
  }
  const missing=size-b.hand.length
  if(missing>0)G.effect(s,{op:'draw',amount:missing})
  // 手牌跨回合保留，回合初热量又是 0：整手都出不了就再也出不了，敌人也永远轮不到，战斗停死。
  // 此时从牌库、墓地找一张出得了的，先找攻击牌；放在最左，超出上限时收回的是旧牌。
  const ready=d=>!G.combos.reason(s,d)
  if(!b.resolving&&b.heat<b.heatCap&&!count(ready)&&(seek(s,d=>starter(d)&&ready(d))||seek(s,ready)))b.hand.unshift(b.hand.pop())
  if(b.hand.length>max)G.mirror.trim(s)
}
// A real family change discards its native meter, never card tokens, earned buffs or shared heat.
// Keep new native meters here; the parked piles contain physical cards, not saved weapon gauges.
function clearShadowGauge(b){
  b.sun=b.moon=0
  b.shadowDouble=false
}
function clearBladeGauge(b){b.bladeRank=b.bladeGauge=b.bookRank=b.bookGauge=b.oboroStacks=0}
function clearWeaponGauge(b){
  clearShadowGauge(b)
  clearBladeGauge(b)
  arts.clear(b)
}
function swap(s,d,p){
  const b=s.battle,link=d.link,options=targets(b,link)
  if(b.chapterOne)return {ok:false,reason:chapter.locked}
  if(!options.length)return {ok:false,reason:'没有可换入的武器'}
  const from=b.arm,to=link.family||options[Math.floor(G.rng(s)*options.length)]
  if(link.reset){b.entered=[];b.resetUsed=true}
  // A real switch parks the old hand; even a grandfathered retained
  // physical card cannot carry a borrowed 留影 face across weapons.
  delete b.mirrorFaces
  const carry=G.mirror.moveHand(b,from)
  if(b.freePractice){
    // The fixed practice hand stands in for one copy of each technique. Keep
    // those IDs and deal only the rest of the preset when switching back.
    const rest=s.loadouts[from].slice()
    for(const id of [...carry,...b.hand,...b.discard]){
      const i=rest.indexOf(id)
      if(i>=0)rest.splice(i,1)
    }
    b.draw=newPile(s,from,rest).draw
    b.freePractice=false
  }
  b.piles[from]=Object.fromEntries(zones.map(z=>[z,b[z]]))
  const fresh=!b.piles[to]
  Object.assign(b,b.piles[to]||newPile(s,to))
  delete b.piles[to]
  breakButterfly(b)
  clearWeaponGauge(b)
  b.arm=to;b.entered.push(to);b.swaps++;b.localStrikes=0;b.entry=true
  b.weapons=[...new Set([...b.weapons,to])]
  if(link.pass)b.passSwaps=(b.passSwaps||0)+1
  else{
    // At 500%, a permanent weapon slot displaces the temporary 反弦 bonus first.
    if(b.moonCap)b.moonCap=Math.max(0,b.moonCap-(b.heatCap+100-p.heatCap))
    b.heatCap=p.heatCap;b.heatUsed=p.heatUsed
  }
  G.mirror.enterHand(s,carry)
  fill(s,fresh,link.style)
  const text=(link.pass?'度影 · ':link.reset?'重置 · ':'')+families[from]+' 换入 '+families[to]+' · 上限'+b.heatCap+'% · '+(link.keep||link.pass?'保留已排热量'+b.heatUsed+'%':'已排热量归零')
  b.events.push({type:'weapon-swap',turn:b.turn,from,to,text,heat:b.heat,heatCap:b.heatCap,heatUsed:b.heatUsed,combo:b.comboHits,scale:b.scale,reset:!!link.reset,pass:!!link.pass,hot:!!link.keep})
  G.log(s,text)
}
export const arsenal=G.arsenal={equipped,refresh,arm,unlock,regionGift,chapter,fits,legal,preset,migrate,edit,presets,mixed,
  setup,swap,targets,borrow,seek,fill,ceiling,recycle,base,deckKeys,starter,isLegal:d=>!!d&&base.includes(d.id)}
