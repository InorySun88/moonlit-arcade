import {localBattleAllowed} from './chapter-two-route.js'
import {G, catalog, cards, disciplines} from './rules/katana-schools.js'

import {cardAllowed as oathCard,familyAllowed,typeAllowed,gearAllowed,covenants} from './friendships.js'

// Chapter 1 is the Outer Wall, ending at the main lord's battle, not the
// optional Peony Court. Never infer completion from floor travel or level.
export const mode='challenge',boss='0:26'
export const active=s=>s?.campaignMode===mode&&!s.chapterOneCleared&&!s.bosses?.[boss]
// A genuine arrival under Eagle Gate permits Avenue encounters, not chapter rewards.
export const blocksZone=(s,id)=>active(s)&&id!==0&&!(id===1&&s.zone===1&&s.visited?.['1:68'])
export const locked='先击败外墙的裂城兽，才能更换武器、进入北窖或从外墙推开内城正门。'
export const unavailable='闯关档需要先获得对应卡牌。'
export const starter=[
  ...Array(14).fill('katana_basic'),...Array(3).fill('katana_combo'),...Array(3).fill('katana_retreat')
]
export const switchCard=d=>!!(d?.link||d?.move?.pass||d?.tags?.includes('switch'))
export const cardAllowed=(s,d)=>(!active(s)||!switchCard(d))&&oathCard(s,d)
export const weaponAllowed=(s,g)=>g.slot!=='weapon'||(!active(s)||g.weaponType==='刀')&&typeAllowed(s,g.weaponType)&&gearAllowed(s,g)

// The first five are existing fixed chest event IDs/cells. The last two
// are existing standard room chests. Packs are awarded on successful opening,
// never walking into a room or rolling a random encounter.
export const caches={
  '2:1':{event:'gear_chest_solo_armor_01',cards:['katana_leap']},
  '2:2':{event:'gear_chest_solo_head_01',cards:['katana_thunder']},
  '12:1':{event:'gear_chest_solo_offhand_01',cards:['katana_sheathe','katana_isshin']},
  '50:7':{event:'gear_chest_corridor_stillwater_blade',cards:[
    'katana_swallow','katana_zanshin','katana_lotus_spark','katana_lotus_rain']},
  '55:1':{event:'gear_chest_corridor_mist_blade',cards:['katana_lotus_graft','katana_lotus_veil','katana_lotus_link']},
  13:{gear:'solo_boots_01',cards:['katana_mirror_copy','katana_mirror_reflect']},
  22:{gear:'solo_accessory_01',cards:['katana_mirror_split','katana_mirror_keep','katana_mirror_dodge']}
}
const chestGear={
  solo_armor_01:{def:5,maxhp:32},
  corridor_stillwater_blade:{atk:9},
  corridor_mist_blade:{atk:12}
}
function improveGear(s,g){
  const stats=active(s)&&chestGear[g.templateId]
  return stats?{...g,stats:{...g.stats,...stats}}:g
}
function claim(s,room,cell,event){
  if(!active(s)||s.zone!==0)return
  const authored=caches[room.id+':'+cell]
  // The authored receipt and the standard chest's completed result are
  // mutually exclusive. Neither can be manufactured by opening another cell.
  const cache=authored?.event&&event?.kind==='world-reward'&&G.world.data(s).receipts[authored.event]?.status==='done'?authored:
    event?.kind==='room-treasure'&&event.status==='done'?caches[room.id]:null
  if(!cache)return
  const key=cache.event||String(room.id)
  const claimed=s.chapterOneCaches??={}
  if(claimed[key])return
  claimed[key]=true
  const source={type:'chapter_one_chest',label:room.name}
  for(const id of cache.cards){
    if(!cards[id]||!cardAllowed(s,cards[id]))throw Error('外墙宝箱卡牌配置无效：'+id)
    G.grantCard(s,id,3,source)
  }
  return true
}
function fixedTreasure(s,room){
  const id=active(s)&&s.zone===0&&caches[room.id]?.gear
  if(!id)return false
  const g=catalog.equipment[id]
  G.giveGear(s,G.makeGear(s,s.zone,g.slot,'common',undefined,id))
  return true
}
function start(s,keys){
  s.campaignMode=mode
  s.friendships={}
  s.souls.red={}
  for(const id of starter)s.souls.red[id]=(s.souls.red[id]||0)+1
  s.loadouts=Object.fromEntries(keys.map(k=>[k,k==='katana'?starter.slice():[]]))
  s.deck=starter.slice()
}
function win(s){
  // Move the old throne victory, never count both halls for the second-lord unlock.
  if(s.bosses?.['0:43']){
    s.bosses[boss]=true
    s.cleared[boss]=true
    delete s.bosses['0:43']
  }
  // This is based on the real non-roaming main-boss victory marker. Retain
  // unlock through New Game+ without giving a second starter or chest set.
  if(s.campaignMode===mode&&s.bosses?.[boss])s.chapterOneCleared=true
}
// Later weapons retain the native model of an immediately usable starting deck,
// but only upon receiving that weapon family. No global All Cards import.
function equipFamily(s,k,recipe){
  if(s.campaignMode!==mode||active(s)||!familyAllowed(s,k)||k==='katana'||s.loadouts[k]?.length)return
  const styles=Object.values(disciplines).filter(d=>d.family===k)
  if(!styles.length)return
  // Include the first school's non-finishers, expanding to a second only
  // when necessary to reach the existing 20-card floor and copy limits.
  // A newly earned dagger must teach both builders, one release, and the always-playable support.
  // Existing owned decks return above unchanged. Do not grant the All Cards collection here.
  const ids=k==='daggers'?[disciplines.twilight.cards[0],disciplines.sleight.cards[0],disciplines.swarm.cards.at(-1),
    disciplines.twilight.cards[5],disciplines.sleight.cards[1],disciplines.swarm.cards[0],disciplines.twilight.cards[2]]:
    styles.flatMap(style=>style.cards.filter(id=>!cards[id].move.finish)).slice(0,7)
  // An NPC teaches their own configured introduction. Other equipment uses
  // the original campaign recipe; an existing custom deck is never replaced.
  const deck=recipe?recipe.slice():Array.from({length:20},(_,i)=>ids[i%ids.length])
  for(const id of new Set(deck)){
    const amount=deck.filter(k=>k===id).length-(s.souls.red[id]||0)
    if(amount>0)G.grantCard(s,id,amount,{type:'chapter_weapon',label:styles[0].name})
  }
  s.loadouts[k]=deck
  const source={type:'chapter_weapon',label:styles[0].name}
  for(const id of ['link_weapon_'+k,'link_weapon_katana'])
    if(!s.souls.red[id])G.grantCard(s,id,1,source)
}
function awardFamily(s,g){
  if(!g?.weaponType||g.weaponType==='刀'||g.loan)return
  const k=Object.keys(catalog.arsenal.groups).find(k=>catalog.arsenal.groups[k][0]===g.weaponType)
  const gift=covenants[g.covenantGift]?.starter
  equipFamily(s,k,gift?.weapon===g.templateId?gift.deck:undefined)
}
G.chapterOne={active,blocksZone,localBattleAllowed,cardAllowed,weaponAllowed,improveGear,fixedTreasure,equipFamily,awardFamily}
Object.assign(G._hooks,{chapterCardAllowed:cardAllowed,chapterGearAllowed:weaponAllowed,chapterGear:improveGear})
export {start,win,claim,equipFamily}
