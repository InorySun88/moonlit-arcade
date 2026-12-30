import {G,cards,catalog} from './rules/katana-schools.js'
import {fujinoPost} from './outer-wall-plan.js'

// Only the level pattern is shared. Each character supplies their own offerings,
// sources, weapon family, two weapons and the rest of their rewards.
function covenant(spec){
  const ranks=Array.from({length:20},(_,i)=>i===4?{kind:'starter',family:spec.family,...spec.starter}:
    i===19?{kind:'signature',...spec.signature}:spec.rewards[i+1])
  if(ranks.some((r,i)=>!r||i<4&&r.kind!=='supply'))throw Error('誓约必须配置 20 级回礼，前四级只赠送补给')
  return {...spec,ranks}
}
const supply=(resource,amount)=>({kind:'supply',resource,amount})
const art=(card,en,zh)=>({kind:'art',card,gift:[en,zh]})
const openedChest=(s,event)=>{
  const r=s.worldState?.receipts?.[event]
  return r?.status==='done'&&(!r.type||r.type==='chest') // older receipts omitted type
}
const sources=(zone,where,...events)=>events.map(event=>({zone,event,where}))
export const covenants=Object.create(null)
const familyGates=Object.create(null),cardGates=Object.create(null),signatures=Object.create(null)
// Ordinary cold transfers can only select unlocked weapons; no hot switch,
// reset, advanced technique, finisher or generated card belongs in an intro.
function introCard(family,id){
  const d=cards[id]
  return !!d&&!d.generatedOnly&&(d.link?d.rarity==='R'&&!d.link.keep&&!d.link.reset&&(!d.link.family||d.link.family==='katana'):
    d.family===family&&d.rarity==='C'&&['basic','skill'].includes(d.role)&&!d.move?.finish)
}
export function registerCovenant(npc,spec){
  if(covenants[npc]||!spec.family||typeof spec.at!=='function'||typeof spec.earned!=='function'||
    !Array.isArray(spec.starter?.deck)||spec.starter.deck.length<20||spec.starter.deck.length>30||
    !spec.starter.deck.every(id=>introCard(spec.family,id)))
    throw Error('无效的角色誓约配置：'+npc)
  const def=covenant(spec)
  if(def.ranks.some(r=>r.card&&cardGates[r.card]||r.kind==='signature'&&signatures[r.weapon]))throw Error('誓约专属回礼重复：'+npc)
  def.ranks.forEach((r,i)=>{
    const gate={npc,rank:i+1}
    if(r.family)(familyGates[r.family]??=[]).push(gate)
    if(r.card)cardGates[r.card]=gate
    if(r.kind==='signature')signatures[r.weapon]=gate
  })
  return covenants[npc]=def
}
registerCovenant('fujino',{npc:['Fujino','藤乃'],name:['Oath of the Lion','狮纹之誓'],token:['Lion seal','狮纹徽片'],
    at:(map,s)=>s.zone===0&&s.node===fujinoPost(map,s)?.id,
    family:'greatsword',familyName:['greatsword','大剑'],
    starter:{weapon:'weapon_greatsword',gift:['The Bowed Stone Lion','石狮垂首'],deck:[
      ...Array(6).fill('weapon_greatsword'),...Array(3).fill('arts_oath_4'),
      ...Array(3).fill('arts_zenith_4'),...Array(3).fill('arts_lastlight_4'),
      ...Array(3).fill('link_weapon_katana'),...Array(2).fill('link_random_cold')
    ]},
    signature:{weapon:'relic_greatsword_1',gift:['Moon-Gate Lionheart','月门狮心']},
    earned:openedChest,sources:[
      ...sources(0,['armour chest in the Arms Reserve','外墙·藏兵侧室的护甲箱'],'gear_chest_solo_armor_01'),
      ...sources(0,['off-hand chest in the West Stores','外墙·西翼藏室的副手箱'],'gear_chest_solo_offhand_01'),
      ...sources(0,['blade chest in the Stillwater Armoury','外墙·止水军械库的佩刀箱'],'gear_chest_corridor_stillwater_blade'),
      ...sources(0,['helm chest in the Arms Reserve','外墙·藏兵侧室的头盔箱'],'gear_chest_solo_head_01'),
      ...sources(0,['blade chest at Mist Beacon','外墙·雾隐烽台的佩刀箱'],'gear_chest_corridor_mist_blade'),
      ...sources(1,['chests at Three Empty Suits on the Avenue','凯旋大道·三副空甲的装备箱'],'gear_chest_solo_armor_02','gear_chest_solo_head_02','gear_chest_solo_offhand_02'),
      ...sources(1,['Silver Strings on the Avenue','凯旋大道·银丝库'],'wing_1_50'),
      ...sources(1,['the Paymaster on the Avenue','凯旋大道·军饷房'],'wing_1_51'),
      ...sources(1,['the Surgeon’s Case on the Avenue','凯旋大道·伤兵药箱'],'wing_1_55'),
      ...sources(1,['Gold Thread on the Avenue','凯旋大道·绣金箱'],'wing_1_57'),
      ...sources(2,['the votive alcove in the Chapel','礼拜堂·永明烛龛'],'gear_chest_solo_offhand_04'),
      ...sources(2,['the sacristy chests in the Chapel','礼拜堂·圣器库的装备箱'],'gear_chest_solo_armor_03','gear_chest_solo_head_03','gear_chest_solo_offhand_03'),
      ...sources(2,['the silver coffer in the Chapel','礼拜堂·沉银柜的装备箱'],'gear_chest_solo_armor_04','gear_chest_solo_head_04'),
      ...sources(2,['the candle stand in the Chapel','礼拜堂·献烛台'],'wing_2_48'),
      ...sources(2,['the vesting room in the Chapel','礼拜堂·司祭更衣室'],'wing_2_53')
    ],rewards:{
      1:supply('potion',1),2:supply('material',2),3:supply('potion',2),4:supply('material',3),
      6:supply('gold',20),7:supply('potion',2),8:supply('material',4),9:supply('gold',30),
      10:art('arts_oath_8','Sky Steps','天阶'),
      11:supply('material',4),12:supply('potion',3),13:supply('gold',40),14:supply('material',5),
      15:art('arts_oath_9','Lion Oath: Royal Advent','狮誓·王临'),
      16:supply('potion',3),17:supply('material',6),18:supply('gold',50),19:supply('material',7)
    }})
const bond=(s,npc)=>s.friendships?.[npc]
function book(s,npc){return (s.friendships??={})[npc]??={rank:0,found:{},version:2}}
export const rankOf=(s,npc)=>bond(s,npc)?.rank||0
const passed=(s,gate)=>!gate||s.campaignMode!=='challenge'||rankOf(s,gate.npc)>=gate.rank
export const familyAllowed=(s,family)=>!familyGates[family]||familyGates[family].some(g=>passed(s,g)||bond(s,g.npc)?.veteran)
export const typeAllowed=(s,type)=>familyAllowed(s,Object.keys(familyGates).find(k=>catalog.arsenal.groups[k][0]===type))
const lockText='击败裂城兽后，与对应角色达到好感 5 级，即可领取基础武器与卡组。'
// Signature weapons have one source in Challenge. All Cards and existing
// legitimate equipment instances keep their normal access and equip behavior.
const signature=(g)=>signatures[g?.templateId||g?.id]
export const ordinaryGear=(s,g)=>s.campaignMode!=='challenge'||!signature(g)
export const gearAllowed=(s,g)=>ordinaryGear(s,g)||s.items.includes(g)||
  g.covenantGift===signature(g).npc&&passed(s,signature(g))
export function cardLock(s,d){
  if(!d||s.campaignMode!=='challenge')return ''
  const id=d.origin||d.id,gate=cardGates[id]
  // Visibility of a genuinely earned lesson (old three-rank files included)
  // does not license the weapon. Arming, legal decks and battle check the family.
  if(gate&&s.souls.red[id]>0)return ''
  if(gate&&!passed(s,gate))return '需与'+covenants[gate.npc].npc[1]+'达到好感 '+gate.rank+' 级。'
  return familyAllowed(s,d.link?.family||d.family)?'':lockText
}
export const cardAllowed=(s,d)=>!cardLock(s,d)
export function collectSeals(s,only){
  const found=[],entries=only==null?Object.entries(covenants):covenants[only]?[[only,covenants[only]]]:[]
  for(const [npc,def] of entries)for(const {event} of def.sources){
    if(bond(s,npc)?.found[event]||!def.earned(s,event))continue
    book(s,npc).found[event]=true
    found.push(npc)
  }
  return found
}
export function restoreFriendships(s){
  // Pre-oath saves can legitimately own the family. Three-rank saves keep
  // every paid level, physical item, deck and learned card without regranting.
  if(s.campaignMode==='challenge'&&!s.friendships){
    s.friendships={}
    for(const [family,gates] of Object.entries(familyGates)){
      const type=catalog.arsenal.groups[family][0]
      if(s.weaponTypesOwned.includes(type)||s.items.some(g=>g.slot==='weapon'&&!g.loan&&g.weaponType===type))for(const {npc} of gates)book(s,npc).veteran=true
    }
  }
  const old=bond(s,'fujino')
  if(old&&!old.version){
    if(old.rank>=2){old.veteran=true;old.signatureClaimed=true} // even a salvaged gift was already awarded
    old.version=2
  }
  collectSeals(s)
}
export function status(s,npc){
  const def=covenants[npc]
  if(!def)return null
  const record=bond(s,npc),rank=rankOf(s,npc),next=def.ranks[rank]
  const found=def.sources.filter(({event})=>record?.found[event]),held=found.length-rank
  const weapon=next?.weapon&&catalog.equipment[next.weapon]
  const needsGear=!!weapon&&!(next.kind==='signature'&&record?.signatureClaimed)&&!s.items.some(g=>!g.loan&&g.templateId===weapon.id)
  const reason=!next?'complete':held<1?'empty':next.weapon&&G.chapterOne.active(s)?'chapter':
    needsGear&&s.items.length>=G.gearCapacity?'full':''
  return {rank,held,next,reason,needsGear,found,remaining:def.sources.filter(x=>!found.includes(x)),veteran:!!record?.veteran}
}
function homeGift(s,g){
  return !!g?.covenantGift&&covenants[g.covenantGift]?.ranks.some((r,i)=>r.weapon===g.templateId&&rankOf(s,g.covenantGift)>i)&&!G.chapterOne.active(s)
}
export function offerSeal(s,npc,expectedRank){
  if(!covenants[npc])return {ok:false,reason:'away'}
  const info=status(s,npc)
  if(info.reason||expectedRank!==info.rank)return {ok:false,reason:info.reason||'changed'}
  const {next}=info,d=next.card&&cards[next.card],t=next.weapon&&catalog.equipment[next.weapon]
  if(next.card&&!d||next.weapon&&!t)throw Error('未配置的誓约回礼')
  const alreadyKnown=d?!!s.souls.red[d.id]:t?!info.needsGear:false
  const entry=book(s,npc)
  entry.rank++
  if(info.needsGear){
    const g=G.makeGear(s,t.minTier,'weapon','common',t.weaponType,t.id)
    g.covenantGift=npc;g.levelRequired=1
    G.giveGear(s,g)
    if(!s.items.some(item=>item.uid===g.uid)){entry.rank--;return {ok:false,reason:'changed'}}
  }
  if(next.kind==='starter')G.chapterOne.equipFamily(s,next.family,next.deck)
  if(d&&!alreadyKnown){
    const grant=G.grantCard(s,d.id,1,{type:'npc_friendship',label:covenants[npc].npc[1]+' · 好感 '+entry.rank})
    if(!grant.ok){entry.rank--;return {ok:false,reason:'changed'}}
  }
  if(next.kind==='signature')entry.signatureClaimed=true
  if(next.kind==='supply')G.world.grant(s,{kind:next.resource,amount:next.amount})
  return {ok:true,rank:entry.rank,alreadyKnown}
}
export function lessonSource(id){
  const gate=cardGates[id]
  if(!gate)return ''
  const def=covenants[gate.npc]
  return def.npc[1]+' · '+def.name[1]+' · 好感 '+gate.rank+' 级'
}
G.friendships={familyAllowed,typeAllowed,ordinaryGear,homeGift,lockText,cardLock}
Object.assign(G._hooks,{friendshipHomeGift:homeGift,friendshipDrop:ordinaryGear,friendshipLock:(s,type)=>typeAllowed(s,type)?'':lockText})
