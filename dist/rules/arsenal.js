import './incarnations.js'
import './relics.js'
import {G,catalog,cards,keys,families,disciplines,stylesOf,retiredDew,seedLimit} from './katana-schools.js'

const R=G.deckRules
const own=(o,k)=>Object.hasOwn(o,k)
const keyFor=type=>keys.find(k=>catalog.arsenal.groups[k]?.[0]===type)||'katana'
const equipped=s=>keyFor(s.items.find(g=>g.uid===s.equipment.weapon)?.weaponType)
const fits=(id,k)=>cards[id]?.link?cards[id].link.family!==k:!!cards[id]?.move&&cards[id].family===k
const base=Object.keys(cards).filter(id=>cards[id].move&&!cards[id].mantle||cards[id].link||id.startsWith('monster_')&&cards[id].kind==='combat'&&!cards[id].designStatus&&!cards[id].summonOwner&&!G.targeting.pending(cards[id]))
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
    const light=ids.filter(id=>cards[id].move.power&&!cards[id].gate&&!cards[id].move.finish)
    const strong=ids.find(id=>cards[id].gate&&!cards[id].move.finish)
    const aid=ids.find(id=>cards[id].move.use)
    const end=ids.find(id=>cards[id].move.finish)
    list.push(light[0],light[1],light.at(-1),aid,strong,end)
    presets[style]=style==='oboro'?[...ids,...ids.slice(0,5),ids[7],...Array(3).fill(ids[0]),ids[3],ids[1],...links]:
      [...ids,...ids,...(style==='lotus'?ids.slice(0,4):light.slice(0,2)),...links]
  }
  const extras=deckKeys(k).filter(id=>!list.includes(id))
  list.push(extras.find(id=>cards[id].move.counter)||extras.find(id=>cards[id].move.use),
    extras.find(id=>cards[id].move.power&&!cards[id].gate)||list[0])
  mixed[k]=[...list,...links]
}
catalog.katanaPresets.lotus=presets.lotus
export function legal(s,list,k=equipped(s)){
  if(!own(families,k))return '未知武器。'
  if(!Array.isArray(list)||list.length<20||list.length>30)return '每套武器牌组需要20至30张。'
  for(const id of list){
    if(typeof id!=='string'||!own(cards,id))return '无法识别的卡牌。'
    if(!fits(id,k))return cards[id].link?'不能切换到当前武器。':cards[id].mantle?'限定'+families[cards[id].family]:'仅限同系招式、换武和限定魂卡。'
  }
  if(list.filter(id=>cards[id].mantle).length>1)return '每套牌组限一张首领魂卡。'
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
  if(s.lv>=5&&!red[resetId]){
    red[resetId]=1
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
    e.lotusSeeds=Math.min(seedLimit,e.lotusMarks)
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
function migrate(s){
  if(!s)return
  const red=s.souls.red
  G.forms.restore(s)
  for(const g of s.items)if(g.name?.endsWith('·训练武器')&&catalog.equipment[g.templateId]?.family)g.name=catalog.equipment[g.templateId].name
  if(!s.loadouts){
    for(const id of base)if(id!==resetId)red[id]=Math.max(red[id]||0,cards[id].copies||0,3)
    const old=s.deck||[]
    const custom=old.join()!==catalog.starterDeck.join()
    if(custom)s.preHeatDeck=old.slice()
    s.loadouts=Object.fromEntries(keys.map(k=>[k,firstDeck(s,k,custom&&old.some(id=>cards[id]?.family===k&&cards[id].move)?old:[])]))
    s.arsenalVersion=catalog.arsenal.version
    s.katanaSetVersion=catalog.katanaSetVersion
    s.arcadeCollection=true
    if(s.battle&&!s.battle.arm)convertBattle(s)
  }
  const b=s.battle
  if(b?.arm&&(b.coolingBuff==null||b.heatCap==null||!b.cadence||b.chainLeft==null)){
    // Old battles snapshot every physical card. Keep the instance IDs and pile order.
    if(b.air>0)b.enemies[b.enemyIndex].airborne=true
    b.chainLeft??=b.comboHits||b.air?G.combos.chainSeconds:0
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
  migrateLotus(s)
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
  let gear=s.items.filter(g=>g.slot==='weapon'&&!g.loan&&keyFor(g.weaponType)===k&&g.levelRequired<=s.lv)
    .sort((a,b)=>G.gearStats(b).atk-G.gearStats(a).atk)[0]
  if(!gear){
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
  if(type&&s.zone&&!s.battle&&!s.gameOver&&s.items.length<G.gearCapacity&&!s.weaponTypesOwned.includes(type))
    G.giveGear(s,G.makeGear(s,s.zone,'weapon','common',type,G.gearTemplate(s.zone,'weapon',type).id))
}
const zones=['hand','draw','discard','excluded']
function physical(b,id){
  const uid='art_instance_'+(++b.nextTemporary)
  b.cardData[uid]={...cards[id],id:uid,origin:id}
  b.cardAcquisition[uid]='deck'
  return uid
}
function newPile(s,k){
  const draw=G._internals.shuffle(s,s.loadouts[k]).map(id=>physical(s.battle,id))
  return {draw,hand:[],discard:[],excluded:[]}
}
function setup(s,k=equipped(s)){
  const b=s.battle
  b.arm=k;b.piles={};b.heat=0;b.spent=[];b.cardAcquisition={};b.entered=[];b.nextTemporary||=0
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
  if(link.reset&&(b.resetUsed||!b.entered.length))return []
  return keys.filter(k=>k!==b.arm&&(!link.family||link.family===k)&&(link.reset||!b.entered.includes(k)))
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
function fill(s,opening=false,style){
  const b=s.battle
  if(!b||b.summon||b.freePractice)return
  const size=opening&&!b.swaps?Math.max(5,s.handSize):5,max=ceiling(s)
  const attack=d=>d.move?.power&&!d.gate&&!d.move.finish&&!G.combos.venting(b,d)
  const change=d=>d.link&&targets(b,d.link).length
  const aid=d=>d.move?.use>0&&!d.mantle
  const finale=d=>d.move?.finish&&!G.combos.reason(s,d)
  const count=match=>b.hand.filter(id=>match(G.definition(s,id))).length
  // Draw from real piles. At a fresh deal exchange only redundant cards for missing roles.
  function ensure(match,n=1){
    while(count(match)<n){
      const keep=b.hand.slice()
      if(!seek(s,match))return
      if(keep.length>=(opening?size:max)){
        const at=keep.findLastIndex(id=>{
          const d=G.definition(s,id)
          return !d.mantle&&!G.combos.venting(b,d)&&!match(d)&&(!attack(d)||count(attack)>2)&&(!change(d)||count(change)>1)&&(!aid(d)||count(aid)>1)&&(!finale(d)||count(finale)>1)
        })
        if(at>=0)b.draw.unshift(...b.hand.splice(at,1))
        else if(b.hand.length>max){b.draw.push(b.hand.pop());return}
      }
    }
  }
  if(opening){
    ensure(attack,2)
    ensure(change)
    ensure(aid)
  }
  const soul=G.forms.pending(s)
  if(soul){
    if(!G.forms.reason(b,soul))ensure(d=>d.mantle)
    else if(b.heatUsed<20&&b.heat>b.heatUsed)ensure(d=>aid(d)&&!G.combos.reason(s,d))
  }
  if(style)ensure(d=>d.move?.school===style&&!d.move.finish)
  if(b.heat>=60)ensure(finale)
  if(b.heat<b.heatCap){
    if(b.localStrikes>=3||b.heatCap-b.heat<=24)ensure(change)
    ensure(attack)
  }else if(b.heatUsed<b.heat)ensure(d=>aid(d)&&!G.combos.reason(s,d))
  if(b.morph&&b.heat<b.heatCap)ensure(d=>G.forms.follows(b,d.move)&&!G.combos.reason(s,d))
  const last=b.cadence?.at(-1)
  if(last&&!opening&&!b.morph&&b.hand.length<size){
    const follows=d=>d.move?.school===last.k&&(d.origin||d.id)!==last.name&&!d.move.counter&&!G.combos.reason(s,d)
    if(!count(follows))seek(s,follows)
  }
  const missing=size-b.hand.length
  if(missing>0)G.effect(s,{op:'draw',amount:missing})
  while(b.hand.length>max)b.draw.push(b.hand.pop())
}
function swap(s,d,p){
  const b=s.battle,link=d.link,options=targets(b,link)
  const from=b.arm,to=link.family||options[Math.floor(G.rng(s)*options.length)]
  if(!to)throw Error('没有可换入的武器')
  if(link.reset){b.entered=[];b.resetUsed=true}
  b.piles[from]=Object.fromEntries(zones.map(z=>[z,b[z]]))
  const fresh=!b.piles[to]
  Object.assign(b,b.piles[to]||newPile(s,to))
  delete b.piles[to]
  b.arm=to;b.entered.push(to);b.swaps++;b.localStrikes=0;b.entry=true
  b.weapons=[...new Set([...b.weapons,to])]
  b.heatCap=p.heatCap;b.heatUsed=p.heatUsed
  fill(s,fresh,link.style)
  const text=(link.reset?'重置 · ':'')+families[from]+' 换入 '+families[to]+' · 上限'+b.heatCap+'% · '+(link.keep?'保留已排热量'+b.heatUsed+'%':'已排热量归零')
  b.events.push({type:'weapon-swap',turn:b.turn,from,to,text,heat:b.heat,heatCap:b.heatCap,heatUsed:b.heatUsed,combo:b.comboHits,scale:b.scale,reset:!!link.reset})
  G.log(s,text)
}
export const arsenal=G.arsenal={equipped,refresh,arm,unlock,regionGift,fits,legal,preset,migrate,edit,presets,mixed,
  setup,swap,targets,seek,fill,ceiling,recycle,base,deckKeys,isLegal:d=>!!d&&base.includes(d.id)}
