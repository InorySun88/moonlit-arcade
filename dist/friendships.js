import {G,cards,catalog} from './rules/katana-schools.js'

// Each source is the completed receipt of one hand-placed castle chest, never a
// map visit or a random drop. The ledger survives NG+ even when the castle resets.
export const covenants={
  fujino:{npc:['Fujino','藤乃'],name:['Oath of the Lion','狮纹之誓'],token:['Lion seal','狮纹徽片'],
    sources:[
      {event:'gear_chest_solo_armor_01',where:['armour chest in the Arms Reserve','藏兵侧室的护甲箱']},
      {event:'gear_chest_solo_offhand_01',where:['off-hand chest in the West Stores','西翼藏室的副手箱']},
      {event:'gear_chest_corridor_stillwater_blade',where:['blade chest in the Stillwater Armoury','止水军械库的佩刀箱']}
    ],
    ranks:[
      {name:['Acquaintance','相识'],card:'arts_oath_8',gift:['Sky Steps','天阶']},
      {name:['Sworn companion','守誓'],family:'greatsword',weapon:'relic_greatsword_1',gift:['Moon-Gate Lionheart','月门狮心']},
      {name:['Confidante','托付'],card:'arts_oath_9',gift:['Lion Oath: Royal Advent','狮誓·王临']}
    ]}
}
const familyGates={},cardGates={}
for(const [npc,def] of Object.entries(covenants))def.ranks.forEach((r,i)=>{
  if(r.family)familyGates[r.family]={npc,rank:i+1}
  if(r.card)cardGates[r.card]={npc,rank:i+1}
})
const bond=(s,npc)=>s.friendships?.[npc]
function book(s,npc){return (s.friendships??={})[npc]??={rank:0,found:{}}}
export const rankOf=(s,npc)=>bond(s,npc)?.rank||0
const passed=(s,gate)=>!gate||s.campaignMode!=='challenge'||rankOf(s,gate.npc)>=gate.rank
export const familyAllowed=(s,family)=>passed(s,familyGates[family])||!!bond(s,familyGates[family]?.npc)?.veteran
export const typeAllowed=(s,type)=>familyAllowed(s,Object.keys(familyGates).find(k=>catalog.arsenal.groups[k][0]===type))
const lockText='回外墙找藤乃，奉上两枚狮纹徽片结誓后，才能使用大剑。'
export function cardLock(s,d){
  if(!d||s.campaignMode!=='challenge')return ''
  const id=d.origin||d.id,gate=cardGates[id]
  // Rank I teaches a real card before the weapon can be wielded. Never revoke
  // an already earned technique on an existing campaign.
  if(gate)return passed(s,gate)||s.souls.red[id]?'':'先向藤乃交还第 '+gate.rank+' 枚狮纹徽片。'
  return familyAllowed(s,d.link?.family||d.family)?'':lockText
}
export const cardAllowed=(s,d)=>!cardLock(s,d)
export function collectSeals(s){
  const found=[]
  for(const [npc,def] of Object.entries(covenants))for(const {event} of def.sources){
    if(s.worldState?.receipts?.[event]?.status!=='done'||bond(s,npc)?.found[event])continue
    book(s,npc).found[event]=true
    found.push(npc)
  }
  return found
}
export function restoreFriendships(s){
  // Only older progression saves can have legitimately earned the weapon
  // without this ledger. Preserve their equipped items, mastery and custom decks.
  if(s.campaignMode==='challenge'&&!s.friendships){
    s.friendships={}
    for(const [family,{npc}] of Object.entries(familyGates)){
      const type=catalog.arsenal.groups[family][0]
      if(s.weaponTypesOwned.includes(type)||s.items.some(g=>g.slot==='weapon'&&!g.loan&&g.weaponType===type))book(s,npc).veteran=true
    }
  }
  collectSeals(s)
}
export function status(s,npc){
  const def=covenants[npc],record=bond(s,npc),rank=rankOf(s,npc),next=def.ranks[rank]
  const found=def.sources.filter(({event})=>record?.found[event]),held=found.length-rank
  const weapon=next?.weapon&&catalog.equipment[next.weapon]
  const needsGear=!!weapon&&!s.items.some(g=>!g.loan&&g.templateId===weapon.id)
  const reason=!next?'complete':held<1?'empty':next.weapon&&G.chapterOne.active(s)?'chapter':
    needsGear&&s.items.length>=G.gearCapacity?'full':''
  return {rank,held,next,reason,needsGear,found,remaining:def.sources.filter(x=>!found.includes(x)),veteran:!!record?.veteran}
}
// The only non-katana given at the outer wall is the NPC's own earned gift.
function homeGift(s,g){
  return !!g?.covenantGift&&covenants[g.covenantGift]?.ranks.some((r,i)=>r.weapon===g.templateId&&rankOf(s,g.covenantGift)>i)&&!G.chapterOne.active(s)
}
export function offerSeal(s,npc,expectedRank){
  const info=status(s,npc)
  if(info.reason||expectedRank!==info.rank)return {ok:false,reason:info.reason||'changed'}
  const {next}=info
  const d=next.card&&cards[next.card],t=next.weapon&&catalog.equipment[next.weapon]
  if(next.card&&!d||next.weapon&&!t)throw Error('未配置的誓约回礼')
  const alreadyKnown=d?!!s.souls.red[d.id]:!info.needsGear
  const entry=book(s,npc)
  entry.rank++
  if(info.needsGear){
    const g=G.makeGear(s,t.minTier,'weapon','common',t.weaponType,t.id)
    g.covenantGift=npc;g.levelRequired=1
    G.giveGear(s,g)
    if(!s.items.some(item=>item.uid===g.uid)){entry.rank--;return {ok:false,reason:'changed'}}
  }
  if(d&&!alreadyKnown){
    const grant=G.grantCard(s,d.id,1,{type:'npc_friendship',label:covenants[npc].npc[1]+' · '+next.name[1]})
    if(!grant.ok){entry.rank--;return {ok:false,reason:'changed'}}
  }
  return {ok:true,rank:entry.rank,alreadyKnown}
}
export function lessonSource(id){
  const gate=cardGates[id]
  if(!gate)return ''
  const def=covenants[gate.npc]
  return def.npc[1]+' · '+def.name[1]+' · '+def.ranks[gate.rank-1].name[1]+'（第 '+gate.rank+' 阶）'
}
G.friendships={familyAllowed,typeAllowed,homeGift,lockText,cardLock}
Object.assign(G._hooks,{friendshipHomeGift:homeGift,friendshipLock:(s,type)=>typeAllowed(s,type)?'':lockText})
