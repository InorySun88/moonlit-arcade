(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else factory(root.SoulGame,root.EclipseCombat);})(typeof globalThis!=='undefined'?globalThis:this,function(G,R){
'use strict';
if(G.completeVersion)return G;
const base=G._base,H=G._hooks,I=G._internals,copy=x=>JSON.parse(JSON.stringify(x));
const yes=(extra={})=>({ok:true,...extra}),no=reason=>({ok:false,reason});
const VERSION=2;
const T=typeof module==='object'&&module.exports?require('./unit-targets.js'):globalThis.EclipseTargets;
const K=typeof module==='object'&&module.exports?require('./katana-ids.js'):globalThis.EclipseKatanaIds;
const FX=typeof module==='object'&&module.exports?require('./skill-effects.js'):globalThis.EclipseSkillEffects;
G.skillEffects=FX;G.targeting=T;G.deckRules=R;
function content(){return G.getContent();}
function profile(s){
 delete s.mp;delete s.maxmp;for(const item of s.items||[]){delete item.stats?.mp;delete item.stats?.maxmp;}if(s.souls?.yellow)delete s.souls.yellow.passive_3;if(s.souls?.gray)delete s.souls.gray.flow;s.yellowSlots=(s.yellowSlots||[]).filter(id=>id!=='passive_3');s.graySlots=(s.graySlots||[]).filter(id=>id!=='flow');
 s.cardRewards??=[];s.nextCardRewardId??=1;
 s.completeVersion=VERSION;s.graySlots??=[];s.grayUnlockedSlots??=0;s.souls??={red:{},blue:{},yellow:{},gray:{}};
 s.regionMarks??={};for(const id of G.REGION_KEYS)if(s.souls.gray[id]){s.regionMarks[id]=true;delete s.souls.gray[id];}s.graySlots=s.graySlots.filter(id=>!G.REGION_MARKS[id]);
 s.souls.green??={};s.souls.gold??={};s.extraDeck??=[];s.bossCopies??={};s.summonDecks??={};s.summonOwned??={};s.bossGrowth??={};
 s.resourceCardsSeen??={};for(const book of [s.souls.green,s.souls.gold])for(const [id,n]of Object.entries(book))if(Number.isFinite(n)&&n>=0)s.resourceCardsSeen[id]=true;for(const r of s.cardRewards)if(r.kind==='material'||r.kind==='gold')s.resourceCardsSeen[r.id]=true;
 s.skillGrowth??={};s.skillGrowth.steal??={level:1,xp:0};s.weaponMastery??={};s.equipmentMastery??={};s.weaponTypesOwned??=['刀'];s.permanent??={};s.fragments??={};s.trials??={};s.realWorld??={bossCycles:{}};s.grayKnowledge??=copy(s.realWorld.grayKnowledge||{});delete s.realWorld.grayKnowledge;s.questProgress??={};s.eventsSeen??={};s.ngPlus??=1;
 for(const type of s.weaponTypesOwned)s.weaponMastery[type]??={xp:0,stage:0};
 for(const [id,d]of Object.entries(content().cards)){if(d.kind==='gray')G.GRAY[id]={...d,max:d.maxLevel};if(d.kind!=='combat')delete G.RED[id];G.SOULS[id]={...d};if(d.kind==='boss')G.BLUE[id]={...d};}
 return s;
}
// These two resource cards have never been legal in decks. Leave valid
// deck/pile order, all earned equipment and all other progression untouched.
const retiredMaterial=id=>id==='green_common'||id==='green_charm';
function cleanRewardReceipt(r){
 if(!r)return r;
 for(const key of ['cards','drops'])if(Array.isArray(r[key]))r[key]=r[key].filter(x=>!retiredMaterial(x.id));
 if(Array.isArray(r.unlocks))r.unlocks=r.unlocks.filter(x=>x!=='技能 · 魅惑');
 return r;
}
function retireLegacy(s){
 if(!s)return;
 delete s.skillGrowth?.charm;delete s.permanent?.charmUnlocked;delete s.charmUnlockVersion;
 for(const id of ['green_common','green_charm']){
  delete s.souls?.green?.[id];delete s.resourceCardsSeen?.[id];delete s.battle?.cardData?.[id];
 }
 if(s.cardRewards)s.cardRewards=s.cardRewards.filter(r=>!retiredMaterial(r.id));
 cleanRewardReceipt(s.lastBattle);
 delete s.battle?.charmCooldown;delete s.battle?.aux?.charm;delete s.battle?.rulesData?.skills?.charm;
 delete s.battle?.challengeStats?.charmKills;
}
function grayDefinitions(s){return (s.graySlots||[]).map(id=>definition(s,id)).filter(d=>d?.kind==='gray'&&!T.pending(d)&&s.souls.gray[d.id]);}
function activeGray(s,d){return (!d.when?.hpBelow||s.hp/s.maxhp<=d.when.hpBelow)&&(d.when?.zone===undefined||d.when.zone===s.zone);}
function grayRules(s){const out={openingDraw:5,turnDraw:5,energy:3,deckMax:30,retain:0,speedFactor:1,discount:0,ignoreProtection:false,types:[]};for(const d of grayDefinitions(s).filter(d=>activeGray(s,d))){const level=s.souls.gray[d.id],r=d.rules||{};out.openingDraw+=r.openingDraw||0;out.turnDraw+=r.turnDraw||0;out.energy+=r.energy||0;out.deckMax+=r.deckMax||0;out.discount=Math.max(out.discount,r.discount||0);out.speedFactor*=1+(r.speedPerLevel||0)*level;if(r.retain==='all')out.retain='all';else if(out.retain!=='all')out.retain=Math.max(out.retain,r.retain||0);out.ignoreProtection ||=!!r.ignoreProtection;out.types.push(...(r.addWeaponTypes||[]));}return out;}
H.newGame=seed=>{const s=base.newGame(seed);profile(s);G.partyAssists?.migrateReserve(s);return s;};
H.migrate=old=>{const s=base.migrate(K.normalize(old));retireLegacy(s);profile(s);if(s.checkpoint){retireLegacy(s.checkpoint);profile(s.checkpoint);}G.hydrateRealWorld?.(s);resumeExpanded(s);G.partyAssists?.migrateReserve(s);G.partyAssists?.migrateReserve(s.checkpoint);return s;};
H.syncStats=s=>{base.syncStats(s);if(!s.souls)return;let fixed=0,pct=0;for(const d of grayDefinitions(s).filter(d=>activeGray(s,d))){const l=s.souls.gray[d.id];fixed+=(d.stats?.atkFlat||0)*l;pct+=(d.stats?.atkPct||0)*l;}s.atk=Math.round((s.atk+fixed)*(1+pct));const r=grayRules(s);s.deckMax=r.deckMax;s.handSize=r.openingDraw;s.energyMax=r.energy;return s;};
H.applyContent=data=>{
 const revision=base.applyContent(T.normalizeCatalog(K.normalize(data)));
 // The base owns the mana-free catalog. BLUE and GRAY retain independent definitions.
 for(const [id,d]of Object.entries(content().cards)){
  if(d.kind==='gray'){const gray=copy(d);gray.max=gray.maxLevel;G.GRAY[id]=gray;delete G.RED[id];}
  if(d.kind==='boss'){G.BLUE[id]=copy(d);delete G.RED[id];}
  if(d.kind==='material'||d.kind==='gold')delete G.RED[id];
 }
 return revision;
};
function definition(s,id){
 if(retiredMaterial(id))return;
 const b=s.battle,d=b?.cardData?.[id]||content().cards[id]||G.SOULS[id];
 if(d&&b?.mirrorFaces?.[id])return {...d,mirrorFaceName:content().cards[b.mirrorFaces[id]]?.name}
 return d&&b?.kept?.[id]&&b.hand.includes(id)?{...d,name:'留影',heldName:d.name}:d;
}
function actorHP(s){return s.battle?.summon?s.battle.summon.hp:s.hp;}
function setActorHP(s,hp){if(s.battle?.summon)s.battle.summon.hp=hp;else s.hp=s.battle?.sparring&&s.battle.sparring!=='raid'?Math.max(1,hp):hp;}
function actorMax(s){return s.battle?.summon?s.battle.summon.maxhp:s.maxhp;}
// Only a manually played attack by Silverling gets the equipped card-damage stat.
// Never install it on actorAtk/damageEnemy: guests, statuses and fixed echoes share those paths.
function equipmentCardScale(s,source='player'){const b=s.battle;return source==='player'&&!b?.summon&&!b?.morph?1+(s.card||0):1;}
function actorAtk(s){const b=s.battle;return b?.summon?.atk??Math.round(s.atk*(b?.morph?1.25:1)*(1+((b?.obsidian||0)+(b?.lotusAttack||0)+(G.combos?.sunAttack(b)||0))/100));}
// A cost never counts as taking damage. Quote it before committing either resource.
function lifePayment(s,amount,clone){
 const shield=Math.min((clone||s.battle).block,amount),hp=amount-shield;
 return {amount,shield,hp,ok:Number.isSafeInteger(amount)&&amount>=0&&(clone?.hp??actorHP(s))>hp};
}
G.lifePayment=lifePayment;
function record(s,type,data={}){const b=s.battle;if(b)(b.events??=[]).push({type,turn:b.turn,...copy(data)});}
const E=typeof module==='object'&&module.exports?require('./equipment-designs.js'):globalThis.EclipseEquipment;
function acquisitionRules(s){return (s.battle?.rulesData||content().progression)?.acquisition||{};}
function resourceDropChance(s,id,fallback=1){const kind=definition(s,id)?.kind,key=kind==='material'?'materialCardDropChance':kind==='gold'?'goldCardDropChance':null;return key?(acquisitionRules(s)[key]??.2):fallback;}
function rewardRoll(s,chance){return chance>=1||chance>0&&G.rng(s)<chance;}
function victoryCardReward(s,reward){if(canAcquireCardDrop(s,reward.id)&&rewardRoll(s,resourceDropChance(s,reward.id)))grantCard(s,reward.id,reward.amount||1);}
function canAcquireCardDrop(s,id){const d=definition(s,id),policy=acquisitionRules(s);if(!d||d.generatedOnly||d.mantle||G.chapterOne?.cardAllowed(s,d)===false||id.startsWith('monster_'))return false;
 // Enemy drop tables only restrict ordinary combat cards. Reading all entries here
 // would unpack the whole battle bestiary even for a gold or material reward.
 if(d.kind!=='combat'||d.summonOwner)return true;
 const monsters=s.battle?.monsterData||content().monsters;const monster=Object.values(monsters).some(m=>{const c=m.demoStats||m;return [c.normalCard,c.rareCard,c.drop].includes(id);});if(monster)return false;if(policy.weaponCards==='equipment_mastery'&&d.weaponTypes?.length)return false;return true;}
function killMasteryRules(s){const a=acquisitionRules(s);return {enabled:a.weaponCards==='equipment_mastery'&&a.masteryMode!=='card_use'&&(!s.battle||s.battle.killMasteryPolicyVersion===2||a.masteryMode==='victory_kills'),thresholds:a.masteryThresholds||[100,150,250],xp:a.masteryXP||{normal:12,elite:30,boss:75,hidden:90},experience:a.experienceMultipliers||(s.battle&&!s.battle.killMasteryPolicyVersion?{normal:1,elite:1,boss:1,hidden:1}:{normal:.5,elite:.7,boss:1,hidden:1})};}
function masteryCard(t,stage){return t.mastery.shifts?.[Math.min(stage,2)]||t.mastery.cardId;}
function masteryProgress(s,t){const old=s.equipmentMastery?.[t.mastery.key||t.id];if(old?.version===2)return {...old};const stage=old?.claimed?Math.min(3,t.mastery.amount??1):0;return {version:2,stage,xp:old?.claimed?0:Math.max(0,old?.xp||0),claimed:stage===3};}
// Only Challenge can earn these additional cards. The All Cards collection
// already has them, and its original mastery rewards remain unchanged.
function sunMasteryEligible(s){return s.campaignMode==='challenge'&&!G.chapterOne.active(s)&&s.weaponTypesOwned.includes('双匕首')&&!!s.loadouts?.daggers?.length;}
function sunMasteryBonus(s,id){const m=G.relics?.sunMastery;return sunMasteryEligible(s)&&m?.weapons.includes(id)?m.id:null;}
function earnedSunMastery(s){
 const m=G.relics?.sunMastery;if(!m||!sunMasteryEligible(s))return [];
 return m.weapons.filter(id=>{const p=s.equipmentMastery[id];return p?.version===2&&p.stage===3&&p.claimed===true&&p.xp===0;});
}
function grantSunMastery(s,weaponId){
 const id=sunMasteryBonus(s,weaponId),earned=earnedSunMastery(s);
 if(!id||!earned.includes(weaponId)||(s.souls.red[id]||0)>=earned.length)return false;
 const name=content().equipment[weaponId].name;
 return grantCard(s,id,1,{type:'equipment_mastery',equipmentId:weaponId,stage:3,label:name+'熟练度第3段额外奖励'}).ok;
}
// A version-2, completed third stage is the permanent receipt, including
// weapons subsequently salvaged. A partial/legacy track is not such evidence.
// Top up to the number of earned copies; never replace an owned copy or deck.
function restoreSunMastery(s){
 const earned=earnedSunMastery(s);if(!earned.length)return;
 const id=G.relics.sunMastery.id,old=s.souls.red[id]||0,b=s.battle,sources=b?.rewardSources,sourceCount=sources?.length||0;
 for(const weaponId of earned.slice(old))grantSunMastery(s,weaponId);
 // Continue during combat must not report a migrated inventory as that fight's loot.
 const gain=(s.souls.red[id]||0)-old;
 if(gain&&s.battle?.rewardStart?.counts){
  const counts=s.battle.rewardStart.counts,key='red:'+id;
  counts[key]=(counts[key]||0)+gain;
 }
 if(gain&&b){if(sources)sources.length=sourceCount;else delete b.rewardSources;}
}
function equipmentMasteryInfo(s,g){if(g?.loan)return null;const t=E.masteryTemplate(content(),g);if(!t?.mastery)return null;const rules=killMasteryRules(s);if(rules.enabled){const p=masteryProgress(s,t),done=p.stage>=3,cardId=masteryCard(t,p.stage);return {id:t.id,name:t.name,cardId,shifts:t.mastery.shifts,...(sunMasteryBonus(s,t.id)&&{bonusCard:sunMasteryBonus(s,t.id)}),amount:1,stage:p.stage,thresholds:[...rules.thresholds],xp:done?rules.thresholds[2]:p.xp,xpRequired:rules.thresholds[Math.min(2,p.stage)],claimed:done,mode:'victory_kills',cardName:content().cards[cardId]?.name||cardId};}const p=s.equipmentMastery?.[t.id]||{xp:0,claimed:false};return {id:t.id,name:t.name,...t.mastery,amount:t.mastery.amount??1,xp:p.claimed?t.mastery.xpRequired:Math.min(p.xp,t.mastery.xpRequired),claimed:!!p.claimed,cardName:content().cards[t.mastery.cardId]?.name||t.mastery.cardId};}
function masteryFull(s,id){return (s.souls.red[id]||0)>=R.deckCopyLimit(definition(s,id));}
// Read-only: the next prize can change while this victory's other rewards settle.
function nextMasteryPrize(s,next){return {nextFull:masteryFull(s,next),locked:G.chapterOne?.cardAllowed(s,definition(s,next))===false&&(G.chapterOne.active(s)?'lord':'bond')};}
function awardKillMastery(s,defeated){const b=s.battle,r=killMasteryRules(s),t=b?.masteryWeapon;if(!r.enabled||!t?.mastery||t.weaponType!=='刀'&&!t.mastery.shifts)return null;const gain=defeated.filter(e=>!e.part&&!e.escort).reduce((sum,e)=>sum+(r.xp[e.rewardKind||e.kind]??r.xp.normal),0);if(!gain)return null;const p=masteryProgress(s,t);if(p.stage>=3)return null;const before=p.stage,steps=[];p.xp+=gain;while(p.stage<3&&p.xp>=r.thresholds[p.stage]){const id=masteryCard(t,p.stage);
 if(G.chapterOne?.cardAllowed(s,definition(s,id))===false){p.xp=r.thresholds[p.stage];break;}
 p.xp-=r.thresholds[p.stage++];const full=masteryFull(s,id);steps.push({id,full});
 if(!full)grantCard(s,id,1,{type:'equipment_mastery',equipmentId:t.id,stage:p.stage,label:t.name+'熟练度第'+p.stage+'段奖励'});
 else {s.materials++;G.log(s,t.name+' · '+definition(s,id).name+'已满，魂晶 +1');}}p.claimed=p.stage>=3;if(p.claimed)p.xp=0;(s.equipmentMastery??={})[t.mastery.key||t.id]=p;if(p.claimed&&grantSunMastery(s,t.id))steps.at(-1).bonus=G.relics.sunMastery.id;G.log(s,t.name+' · 战斗熟练度 +'+gain+'（'+p.stage+'/3段）');const next=p.claimed?null:masteryCard(t,p.stage);return {equipmentId:t.id,name:t.name,xp:gain,stageBefore:before,stageAfter:p.stage,steps,...(next&&{next,...nextMasteryPrize(s,next),...(p.stage===2&&sunMasteryBonus(s,t.id)&&{nextBonus:sunMasteryBonus(s,t.id)}),progress:p.xp,need:r.thresholds[p.stage]})};}
function monsterXP(s,e){
 if(e.part)return 0;
 const rank=e.rewardKind||e.kind, factor=killMasteryRules(s).experience[rank]??1;
 const weight=e.escort ? .25 : rank==='boss'?4:rank==='hidden'?8:rank==='elite'?1.65:1;
 return Math.max(0,Math.round((18+12*e.level+.65*e.level*e.level)*weight*factor));
}
function equippedWeapon(s){const gear=s.items.find(i=>i.uid===s.equipment.weapon);return gear?.weaponType||'刀';}
// Reward receipt is captured from real inventory changes; viewing it never grants rewards.
function rewardSnapshot(s){const counts={};for(const [kind,entries]of Object.entries(s.souls||{}))for(const [id,n]of Object.entries(entries))counts[kind+':'+id]=n;for(const [id,n]of Object.entries(s.bossCopies||{}))counts['boss:'+id]=n;for(const [owner,entries]of Object.entries(s.summonOwned||{}))for(const [id,n]of Object.entries(entries))counts['summon:'+owner+':'+id]=n;for(const [id,n]of Object.entries(s.fragments||{}))counts['fragment:'+id]=n;for(const [id,n]of Object.entries(s.worldState?.inventory||{}))counts['item:'+id]=n;return {gold:s.gold,potions:s.potions,materials:s.materials,counts,items:s.items.map(i=>i.uid),lv:s.lv,marks:Object.keys(s.regionMarks||{}),relics:[...s.relics],skills:{steal:!!s.permanent.stealUnlocked},graySlots:s.grayUnlockedSlots};}
function rewardReceipt(s,b,before){const after=rewardSnapshot(s),drops=[];for(const [key,n]of Object.entries(after.counts)){const amount=n-(before.counts[key]||0);if(amount<=0)continue;const bits=key.split(':'),id=bits.at(-1),d=b.cardData[id]||content().cards[id]||b.itemData?.[id]||content().items?.[id],fragment=bits[0]==='fragment';drops.push({id,kind:fragment?'fragment':d?.kind||bits[0],name:fragment?(b.monsterData[id]?.name||id)+'专属碎片':d?.name||id,amount,art:d?.art||null,sources:copy((b.rewardSources||[]).filter(r=>r.id===id))});}for(const gear of s.items)if(!before.items.includes(gear.uid))drops.push({id:gear.uid,kind:'equipment',name:gear.name,amount:1,quality:gear.quality,slot:G.SLOT_NAMES[gear.slot],weaponType:gear.weaponType});for(const [id,label]of [['potions','治疗药剂'],['materials','魂晶']])if(before[id]!==undefined&&s[id]>before[id])drops.push({id,kind:'resource',name:label,amount:s[id]-before[id]});const unlocks=[];for(const id of after.marks)if(!before.marks.includes(id))unlocks.push('区域印记 · '+(G.REGION_MARKS[id]?.name||id));for(const id of after.relics)if(!before.relics.includes(id))unlocks.push(id);if(after.skills.steal&&!before.skills.steal)unlocks.push('技能 · 偷盗');if(after.graySlots>before.graySlots)unlocks.push('灰卡槽位 '+before.graySlots+' → '+after.graySlots);return {drops,unlocks,...(before.gold!==undefined?{gold:s.gold-before.gold}:{}),levelBefore:before.lv,levelAfter:s.lv};}
// Durable display receipts are recorded only after real inventory changes.
function cardAcquired(s,d,amount,old,levelAfter){
 if(!amount)return;s.cardRewards??=[];s.nextCardRewardId??=1;
 const resource=d.kind==='material'||d.kind==='gold',first=old===0&&(!resource||!s.resourceCardsSeen?.[d.id]);if(resource){(s.resourceCardsSeen??={})[d.id]=true;if(!first)return;}
 const receipt={receiptId:s.nextCardRewardId++,id:d.id,name:d.name,kind:d.kind||d.type||'combat',rarity:d.rarity||'',art:d.art||null,desc:d.desc||'',cost:d.cost,amount,first,owned:levelAfter??old+amount,levelBefore:levelAfter===undefined?null:old,levelAfter:levelAfter??null};s.cardRewards.push(receipt);return receipt;
}
H.cardAcquired=cardAcquired;
H.gearAcquired=(s,g,receipt)=>{
 if(g.weaponType&&!s.weaponTypesOwned.includes(g.weaponType)&&unlockWeapon(s,g.weaponType).ok)receipt.family=g.weaponType;
 G.chapterOne?.awardFamily(s,g);
};
function grantCard(s,id,n=1,source=null){const d=definition(s,id);if(!d)return no('未定义卡牌：'+id);if(d.generatedOnly)return no('仅由战斗效果生成');// A genuine first-clear lord soul remains an owned collectible even before its weapon is licensed.
 const lordSoul=source?.type==='lord_soul'&&G.forms.winSource(s.battle,s.battle?.roomBossId)?.id===id;
 if(!lordSoul&&G.chapterOne?.cardAllowed(s,d)===false)return no('对应武器或誓约招式尚未解锁');if(!Number.isInteger(n)||n<1)return no('无效卡牌数量');if(d.kind==='gray')return grantGray(s,id);
 let book;if(d.kind==='boss')book=s.bossCopies;else if(d.summonOwner)book=s.summonOwned[d.summonOwner]??={};else book=s.souls[d.kind==='material'?'green':d.kind==='gold'?'gold':'red'];
 const old=book[id]||0;book[id]=old+n;const receipt=cardAcquired(s,d,n,old);if(source){if(receipt)receipt.source=copy(source);if(s.battle)(s.battle.rewardSources??=[]).push({id,amount:n,...copy(source)});}G.log(s,'获得卡牌「'+d.name+'」×'+n+(source?'（'+source.label+'）':''));return yes();}
function grantGray(s,id){const d=definition(s,id);if(!d||d.kind!=='gray')return no('未定义灰卡');const old=s.souls.gray[id]||0;if(old>=d.maxLevel)return yes({awarded:false});s.souls.gray[id]=old+1;cardAcquired(s,d,1,old,old+1);G.log(s,d.name+' · Lv.'+(old+1));return yes({awarded:true});}
function equipGray(s,id){profile(s);if(s.battle||!s.safe)return no('只能在安全房间更换灰卡');const at=s.graySlots.indexOf(id);if(at>=0){
 const extra=content().cards[id]?.rules?.deckMax||0;
 if(extra>0&&s.deck.length>grayRules(s).deckMax-extra)return no('请先将当前牌组调整到'+(grayRules(s).deckMax-extra)+'张以内再卸下「归卷之印」。已保存的牌组会保留。');
 s.graySlots.splice(at,1);
}else{if(content().cards[id]?.kind!=='gray')return no('不是可装备灰卡');if(content().cards[id]?.pendingRedesign)return no('旧空间效果待重设');if(!s.souls.gray[id])return no('尚未获得');if(s.graySlots.length>=s.grayUnlockedSlots)return no('没有可用灰卡槽位');s.graySlots.push(id);}G.syncStats(s);return yes();}
function familyShop(s){
 if(!G.shopAvailable(s))return [];
 const tier=G.areaTier(s.zone);
 return G.weaponPool(s).filter(type=>type!=='刀'&&Object.hasOwn(E.weapons,type)).map(type=>({
  ...G.gearTemplate(tier,'weapon',type),price:55*(tier+1),levelRequired:E.weaponLevel(tier)
 }));
}
function unlockWeapon(s,type){const data=content().progression?.weapons?.[type];if(G.chapterOne?.active(s)&&type!=='刀')return no('外墙仅限太刀');if(!data)return no('未配置此武器');if(G.friendships?.typeAllowed(s,type)===false)return no(G.friendships.lockText);if(!s.weaponTypesOwned.includes(type)){
 if(type!=='刀'&&!s.items.some(g=>g.weaponType===type&&g.slot==='weapon'&&(s.zone||G.friendships?.homeGift(s,g))))return no('请先找到这类武器');
 s.weaponTypesOwned.push(type);
 if(type!=='刀'){
  G.log(s,'解锁'+type+'系 · 三套预组、转式与换武已加入牌组库');
 }
 s.weaponMastery[type]={xp:0,stage:0};if(acquisitionRules(s).weaponCards!=='equipment_mastery')grantCard(s,data.basic);}return yes();}
function mastery(s,type){if(killMasteryRules(s).enabled)return;if(acquisitionRules(s).weaponCards==='equipment_mastery'){const b=s.battle,t=b?.masteryWeapon;if(!b||b.summon||!t?.mastery||type!==t.weaponType)return;const p=(s.equipmentMastery??={})[t.id]??={xp:0,claimed:false};if(p.claimed)return;p.xp=Math.min(t.mastery.xpRequired,p.xp+1);if(p.xp===t.mastery.xpRequired){const result=grantCard(s,t.mastery.cardId,t.mastery.amount??1,{type:'equipment_mastery',equipmentId:t.id,label:t.name+'熟练完成'});if(result.ok){p.claimed=true;G.log(s,t.name+'熟练度已满，永久获得对应卡牌。');}}return;}const d=(s.battle?.rulesData||content().progression)?.weapons?.[type];if(!d)return;const p=s.weaponMastery[type]??={xp:0,stage:0};p.xp++;while(p.stage<3&&p.xp>=d.thresholds[p.stage]){p.xp-=d.thresholds[p.stage];p.stage++;grantCard(s,d.advanced,1,{type:'mastery',weapon:type,stage:p.stage,label:type+'熟练度第'+p.stage+'段奖励'});G.log(s,type+'熟练度第'+p.stage+'段完成，永久获得进阶卡。');}}
function statusList(unit){return unit.states??=[];}
function addStatus(s,unit,st){const same=statusList(unit).find(x=>x.id===st.id&&x.source===st.source);if(same){same.stacks=(same.stacks||1)+(st.stacks||1);same.remaining=Math.max(same.remaining||0,st.remaining||0);}else unit.states.push({...copy(st),stacks:st.stacks||1});record(s,'state',{target:unit.monsterId||'player',state:st.id});}
function turnStart(s,opening=false){
 const b=s.battle,r=grayRules(s),counter=!!b.counterReady;
 if(!opening)cool(s);
 G.combos.startRound(s,opening);b.energy=b.summon?r.energy:0;b.previousCard=null;b.nextDiscount=null;b.cardsPlayed=0;b.typesPlayed=[];b.turnDamage=0;if(!counter)b.turnEffects=[];b.potionUsed=false;const missing=(opening?r.openingDraw:r.turnDraw)-b.hand.length;if(missing>0){const before=b.discard.length;I.draw(s,missing);if(b.discard.length<before)trigger(s,'shuffle',{});}trigger(s,'turn_start',{});if(b.arm&&!b.summon)G.arsenal.fill(s);}
// Land before enemy actions and counters. Losing a summon can also force a new turn.
function landEnemies(b){
 for(const e of b.enemies){delete e.airborne;delete e.zenithVulnerability;delete e.oathChastise;}
}
function finishHand(s){
 const b=s.battle;
 landEnemies(b);
 G.forms.leave(b);b.energy=0;b.nextDiscount=null;b.previousCard=null;if(!b.isshin)b.turnEffects=[];
}
function effectiveTypes(s,d){const types=new Set([...(d?.weaponTypes||[]),...grayRules(s).types]);for(const e of s.battle?.turnEffects||[])if(e.op==='types'){if(e.replace)types.clear();for(const t of e.types||[])types.add(t);}return [...types];}
function condition(s,rule={},ctx={}){const b=s.battle;if(rule.previous&&b.previousCard!==rule.previous)return false;if(rule.cardInterval&&(b.cardsPlayed||0)%rule.cardInterval!==0)return false;if(rule.minCards&&(b.cardsPlayed||0)<rule.minCards)return false;if(rule.weapon&&!effectiveTypes(s,ctx.card).includes(rule.weapon))return false;if(rule.rarity&&ctx.card?.rarity!==rule.rarity)return false;if(rule.emptyHand&&b.hand.length)return false;if(rule.minHand&&b.hand.length<rule.minHand)return false;if(rule.hpBelow&&actorHP(s)/actorMax(s)>rule.hpBelow)return false;return true;}
function trigger(s,on,ctx){const b=s.battle;if(!b)return;b.triggerQueue??=[];for(const g of grayDefinitions(s).filter(d=>activeGray(s,d)))for(const t of [...(g.triggers||[]),...(g.levelTriggers||[]).filter(t=>s.souls.gray[g.id]>=t.level)])if(t.on===on&&condition(s,t.when,ctx))for(const action of t.effects||[])b.triggerQueue.push({action,ctx:{...ctx,source:g.id}});if(b.drainingTriggers)return;b.drainingTriggers=true;try{while(b.triggerQueue.length){const event=b.triggerQueue.shift();effect(s,event.action,event.ctx);}}finally{b.drainingTriggers=false;}}
function temporary(s,id,opts={}){const b=s.battle,src=definition(s,id);if(!src||G.chapterOne?.cardAllowed(s,src)===false||src.generatedOnly&&!opts.mirrorReward||opts.copy&&src.copied)return null;const key='temp_'+(b.nextTemporary=(b.nextTemporary||0)+1);b.cardData[key]={...copy(src),id:key,origin:src.origin||id,temporary:true,...(opts.copy?{copied:true}:{}),...(opts.overrides||{})};return key;}
// A paid action owns its original live opponents until its last contact. The
// lease is runtime-only: zero HP remains zero and is never targetable by the
// next action, a UI selection, a status tick, or a saved/continued battle.
const attackScopes=new WeakMap();
function attackable(b,e){return !!e&&(e.hp>0||attackScopes.get(b)?.has(e));}
function attackSequence(s,run){
 const b=s.battle;if(attackScopes.has(b))return run();
 attackScopes.set(b,new Set(b.enemies.filter(e=>e.hp>0)));
 try{return run();}finally{attackScopes.delete(b);}
}
function selectAttackTarget(s,index){
 const b=s.battle;if(!attackable(b,b.enemies[index]))return false;
 I.saveEnemy(s);I.loadEnemy(s,index);return true;
}
function damageTargets(s,e,ctx){
 const b=s.battle,owned=attackScopes.has(b);
 attackSequence(s,()=>damageSequence(s,e,ctx));
 // An isolated damage effect (counter/status/script) still owns its own
 // settlement window, but never swaps units between its own impacts.
 if(!owned&&ctx.impactWave===b.wave&&actorHP(s)>0)advanceWave(s);
}
function damageSequence(s,e,ctx){const b=s.battle,selected=enemy(s);
 // Physical follow-up cards (e.g. 迅雷 or a card's actual grave activation) are
 // attacks too. Attaching the companions once does not duplicate their payload.
 if(ctx.fromBook&&ctx.weaponHit&&ctx.card)G.mirror?.arm(s,ctx,ctx.card);
 const mode=T.mode(e),eligible=t=>attackable(b,t);
 const choose=(filter=eligible)=>e.boundTarget?b.enemies.filter(t=>t.instanceId===e.boundTarget&&filter(t)):T.choose(b.enemies,e,selected,()=>G.rng(s),filter);
 // Random-each is explicitly multi-target: roll among living units while
 // any remain; if all have fallen, finish on the last actual recipient.
 let lastRandom=eligible(selected)?[selected]:[];
 const fixed=mode==='random_each'?[]:choose();
 const selectedAir=!!selected.airborne;
 const m=ctx.weaponHit&&ctx.card?.move,school=G.combos?.swordAttack?.(b,ctx);
 const oath=school==='oath'||m?.sword==='rise'?{hp:0}:null;
 let streak=0,previous,broken=false;
 for(let hit=1;hit<=(e.hits||1);hit++){
  const finalCut=e.finalPower&&hit===e.hits;
  if(finalCut&&!fixed.some(t=>eligible(t)&&t.airborne))break;
  if(e.boundTarget&&!fixed.some(eligible))break;
  if(e.channel&&!e.channel.free)Object.assign(b,e.channel.frames[hit]);
  const targets=mode==='random_each'?(b.enemies.some(t=>t.hp>0)?choose(t=>t.hp>0):lastRandom||[]):fixed;
  if(mode==='random_each'&&targets.length)lastRandom=targets;
  const visible=targets.filter(eligible);
  if(visible.length)ctx.impactWave=b.wave;
  if(visible.length&&ctx.card&&!ctx.dot&&(!ctx.source||ctx.source==='player'||ctx.source===ctx.card.id||ctx.source===ctx.card.origin))record(s,'skill-impact',{skillId:ctx.card.id,skillOrigin:ctx.card.origin||ctx.card.effect||ctx.card.id,targetMode:T.mode(e),targets:visible.map(t=>t.instanceId),hit:e.cast||hit,attackEffect:FX.resolve(ctx.card)});
  for(const unit of targets){
   if(!selectAttackTarget(s,b.enemies.indexOf(unit)))continue;
   let mult=finalCut?e.finalPower/100:e.mult??1;
   if(e.ramp)mult+=streak*e.ramp/100;
   if(m?.burial&&unit.hp*10<=unit.maxhp*3)mult*=2;
   const forceCrit=ctx.forceCrit||broken||!!ctx.prey&&ctx.prey===unit.instanceId||m?.scatter&&previous&&previous!==unit;
   const violet=m?.breaker&&unit.violet,before=b.comboHits;
   if(e.airBonus&&!!unit.airborne!==(e.airBase??selectedAir))mult+=(unit.airborne?1:-1)*e.airBonus/100;
   const share=e.channel?.powers?e.channel.powers[hit-1]/ctx.card.move.power:e.channel&&!e.channel.full&&hit>1?.25:hit>1?(e.nextRoundRatio??1):1;
   ctx.damage=(ctx.damage||0)+G.damageEnemy(s,actorAtk(s)*mult*share,e.element||'physical',
    {...ctx,forceCrit,oath,hit:e.cast||hit,hits:e.hits,targetId:unit.instanceId,
     lift:m?.sword==='twin'?hit===1:m?.sword==='dawn'?hit===1:ctx.lift,
     slam:ctx.slam||m?.sword==='dawn'||m?.sword==='twin'&&ctx.swordAir});
   if(e.ramp)streak=b.comboHits>before?streak+1:0;
   if(violet&&!unit.violet)broken=true;
   previous=unit;
  }
  if(!actorHP(s))break;
 }
 if(oath?.hp){
  const shield=(school==='oath'?Math.round(oath.hp*.05):0)+(m?.sword==='rise'?Math.round(oath.hp*.35):0);
  b.block+=shield;record(s,'oath-ward',{source:ctx.card.id,hp:oath.hp,shield});
 }
 restoreTarget(s,selected);
}
function effect(s,e,ctx={}){const b=s.battle;if(!b)return;const amount=Math.max(e.min||0,Math.round((e.amount??1)+(e.perLevel||0)*Math.max(0,(s.souls.gray[ctx.source]||1)-1)));
 if(e.op==='damage_player')receiveDamage(s,amount,ctx.source||'effect',{skillId:ctx.source||'effect'});
 else if(e.op==='draw'){const before=b.discard.length;I.draw(s,amount);if(b.discard.length<before)trigger(s,'shuffle',{});trigger(s,'draw',{amount});}
 else if(e.op==='energy'&&b.summon)b.energy+=amount;
 else if(ctx.clone&&e.op==='heal'){const c=ctx.clone;c.hp=Math.min(c.maxhp,c.hp+Math.round(e.ratio?c.maxhp*e.ratio:amount));}
 else if(ctx.clone&&e.op==='shield')ctx.clone.block+=Math.round(e.ratio?actorAtk(s)*e.ratio:amount);
 else if(e.op==='heal'){const before=actorHP(s);setActorHP(s,Math.min(actorMax(s),before+Math.round(e.ratio?actorMax(s)*e.ratio:amount)));record(s,'heal',{amount:actorHP(s)-before});}
 else if(e.op==='shield')b.block+=Math.round(e.ratio?actorAtk(s)*e.ratio:amount);
 else if(e.op==='life_cost'){
  const payment=lifePayment(s,amount,ctx.clone);
  if(!payment.ok)return false;
  (ctx.clone||b).block-=payment.shield;
  if(ctx.clone)ctx.clone.hp-=payment.hp;
  else setActorHP(s,actorHP(s)-payment.hp);
  record(s,'life-cost',{source:ctx.clone?.id||ctx.card?.id||ctx.source,amount,hp:payment.hp,shield:payment.shield});
  if(ctx.clone)return true;
  G.log(s,'支付生命值 '+amount+(payment.shield?' · 护盾抵扣 '+payment.shield:''));
  return true;
 }
 else if(e.op==='search'||e.op==='recover'){for(let n=0;n<amount;n++){if(e.op==='search'&&!b.draw.length&&b.discard.length)effect(s,{op:'shuffle_discard'});const zone=e.op==='search'?b.draw:b.discard;const at=zone.findIndex(id=>(!e.id||definition(s,id)?.origin===e.id||id===e.id)&&(!e.weapon||effectiveTypes(s,definition(s,id)).includes(e.weapon)));if(at<0)break;const id=zone.splice(at,1)[0];b.hand.push(id);(b.cardAcquisition??={})[id]='search';}}
 else if(e.op==='discard'){const chosen=b.hand.splice(e.index||0,amount);for(const id of chosen){G.mirror.put(s,id,'discard');G.book?.onSent(s,id,'hand',ctx.card,ctx);trigger(s,'discard',{card:definition(s,id)});}}
 else if(e.op==='shuffle_discard'){if(b.arm&&!b.summon){if(G.arsenal.recycle(s))trigger(s,'shuffle',{});}else{b.draw=I.shuffle(s,[...b.draw,...b.discard]);b.discard=[];trigger(s,'shuffle',{});}}
 else if(e.op==='hand_to_deck'){
  const keep=id=>G.mirror.held(b,id);
  const returned=b.hand.filter(id=>!keep(id));
  for(const id of returned)G.mirror.clearFace(b,id);
  b.draw=I.shuffle(s,[...b.draw,...returned]);b.hand=b.hand.filter(keep);
 }
 else if(e.op==='exile'){const zone=b[e.zone||'hand'];const cards=zone.splice(e.index||0,amount);for(const id of cards)G.mirror.put(s,id,'excluded');trigger(s,'exile',{cards});}
 else if(e.op==='recover_excluded'){const at=b.excluded.findIndex(id=>!e.id||id===e.id);if(at>=0){const id=b.excluded.splice(at,1)[0];b.hand.push(id);(b.cardAcquisition??={})[id]='effect';}}
 else if(e.op==='generate'||e.op==='copy'){const source=e.id||(e.source==='played'?ctx.card?.id:b.hand[e.index||0]);for(let n=0;n<amount;n++){const id=temporary(s,source,{copy:e.op==='copy',mirrorReward:e.mirrorReward,overrides:e.overrides});if(id){b[e.destination||'hand'].push(id);if(!e.destination||e.destination==='hand')(b.cardAcquisition??={})[id]='effect';}}}
 else if(e.op==='transform'){const at=e.index||0;if(b.hand[at]){const id=temporary(s,e.id);if(id){G.mirror.put(s,b.hand[at],'excluded');b.hand[at]=id;(b.cardAcquisition??={})[id]='effect';}}}
 else if(e.op==='discount')b.turnEffects.push({op:'discount',amount,weapon:e.weapon,stack:!!e.stack,min:e.min||0});
 else if(e.op==='types')b.turnEffects.push({op:'types',types:e.types,replace:!!e.replace});
 else if((e.op==='state'||e.op==='atb')&&e.target!=='player'&&(enemy(s)?.hp<=0||ctx.impactWave!=null&&ctx.impactWave!==b.wave))return; // A post-hit debuff belongs only to its surviving recipient.
 else if(e.op==='state'){const unit=e.target==='player'?b:b.enemies[b.enemyIndex];addStatus(s,unit,{id:e.id,source:ctx.source||ctx.card?.id||'card',stacks:amount,remaining:e.duration,clock:e.clock||(e.target==='player'?'player-turn':'enemy-action'),...(e.data||{})});}
 else if(e.op==='atb') {if(e.target==='player')b.playerATB=Math.max(0,b.playerATB+amount);else b.enemies[b.enemyIndex].atb=Math.max(0,b.enemies[b.enemyIndex].atb+amount);}
 else if(e.op==='extra_turn')b.extraTurns=(b.extraTurns||0)+amount;
 else if(e.op==='move_enemy'||e.op==='swap_enemies')throw Error('旧空间效果待重设');
 else if(e.op==='damage')damageTargets(s,e,ctx);
 else if(e.op==='shield_to_damage'){const shield=b.block;b.block=0;G.damageEnemy(s,shield*(e.ratio||1),'physical',ctx);}
 else if(e.op==='damage_to_shield'){b.turnEffects.push({op:'damage_shield',ratio:e.ratio||1});}
 else if(e.op==='revive_guard')b.reviveGuard={hp:e.hp||1};
 else if(e.op==='counter')b.counter={mult:e.mult||1,lifesteal:e.lifesteal||0};
}
function enemy(s){return s.battle.enemies[s.battle.enemyIndex];}
function restoreTarget(s,unit){const i=s.battle.enemies.indexOf(unit);if(i>=0)selectAttackTarget(s,i);}
function monster(s,e=enemy(s)){return s.battle.monsterData[e.monsterId]||G.MONSTERS[e.monsterId];}
function imbalanceLimit(s,e){
 const foe=monster(s,e),d=foe.demoStats||foe,rule=d.imbalance;
 return rule?Math.max(rule.max,Math.round(e.maxhp*(d.fieldBoss ? .62 : rule.hpRatio||0))):0;
}
function now(s){return Date.now()+(s.serverClockOffset||0);}
function cycleFor(s,id){profile(s);const m=content().monsters[id];if(!m?.bossRules||m.fieldBoss)return null;let cycle=s.realWorld.bossCycles[id];if(!cycle){cycle={number:1,targets:[],readyAt:0,defeated:false};s.realWorld.bossCycles[id]=cycle;}
 if(cycle.defeated&&now(s)>=cycle.readyAt){cycle={number:cycle.number+1,targets:[],readyAt:0,defeated:false};s.realWorld.bossCycles[id]=cycle;}
 // 冷却中的上一轮已经结算。读重生提示不能改旧目标，也不能消耗下一次随机数。
 if(cycle.defeated)return cycle;
 // 偷盗要第二位首领倒下后才学会，之前不抽这项；已开打的战斗不换目标。
 const able=t=>t.metric!=='moves'&&(t.metric!=='steals'||s.permanent.stealUnlocked||s.battle);
 cycle.targets=cycle.targets.filter(able);
 if(!s.battle||!cycle.targets.length){const pool=(m.challengePool||[]).filter(t=>able(t)&&!cycle.targets.some(q=>q.id===t.id));while(cycle.targets.length<3&&pool.length)cycle.targets.push(pool.splice(Math.floor(G.rng(s)*pool.length),1)[0]);}
 G.onRealWorldChange?.(s);return cycle;
}
function expectedId(s,context){const z=context.zone??s.zone;if(context.type==='主Boss')return 'lord_'+z;if(context.type==='隐藏Boss')return 'secret_'+z+'_'+(context.secretIndex||0);return null;}
H.startBattle=(s,context)=>{profile(s);G.syncStats(s);const bossId=expectedId(s,context),trial=content().monsters[bossId]?.trial;if(trial&&trial.stage>(s.trials[trial.id]?.stage||0)+1)return no('请先完成前一阶段进化试炼');const cycle=bossId?cycleFor(s,bossId):null;if(cycle?.defeated)return no('Boss重生中：还需'+Math.ceil((cycle.readyAt-now(s))/1000)+'秒');const extraErrors=R.validateDeck(s.extraDeck,s.bossCopies,content().cards,{mode:'extra'});if(extraErrors.length)return no(extraErrors.join('；'));
 // The real chapter-one crown is scaled after the base encounter is baked.
 const fieldCrown=bossId==='lord_0'&&context.fieldLevel!==undefined&&!context.practiceFamily;
 const result=base.startBattle(s,context,content().cards,{deferEncounterLog:fieldCrown});if(!result.ok)return result;
 const b=s.battle;b.phaseVersion=2;b.killMasteryPolicyVersion=2;b.worldEventId=context.worldEventId;b.equipmentData=copy(content().equipment);const masteryGear=s.items.find(i=>i.uid===s.equipment.weapon&&!i.loan),masteryTemplate=E.masteryTemplate({equipment:b.equipmentData},masteryGear);b.masteryWeapon=masteryTemplate?copy(masteryTemplate):null;b.itemData=copy(content().items||globalThis.EclipseItemDefaults||{});b.rewardStart=rewardSnapshot(s);b.roomKind=b.kind;b.roomBossId=bossId;b.encounterContext=copy(context);for(const d of Object.values(b.cardData))if(d.attackEffect===undefined)d.attackEffect=FX.resolve(d);b.rulesData=copy(content().progression);for(const [id,level]of Object.entries(s.rareGrowth||{}))if(b.cardData[id]?.upgrade)b.cardData[id].mult*=1+(b.cardData[id].upgrade.attackPerLevel||.08)*level;b.excluded=[];b.states=[];b.rewardCards=[];b.deathQueue=[];b.allDefeated=[];b.resolvedDeaths=[];b.nextTemporary=0;b.extraTurns=0;b.wave=1;b.waves=copy(context.waves||content().encounters?.[b.zone+':'+b.node]?.waves||[]);b.challengeStats={cards:0,moves:0,steals:0,damage:0,breaks:0,turns:0};b.challengeTargets=bossId?[...(content().monsters[bossId]?.coreTargets||[]),...(cycle?.targets||[])]:[];
 G.court?.prepareChapterFoes(s,b,context);
 if(context.worldEventId==='encounter_early_flow_guard')b.enemyInitialATB=0;
 if(context.monsters?.length){
  b.enemies=context.monsters.map(v=>makeEnemy(s,v));
  I.loadEnemy(s,0);
 }else initEnemy(s,b.enemies[0]);
 if(fieldCrown)I.logEncounter(s,b.enemies[0]);
 if(b.zone!==0&&!context.monsters?.length&&!context.worldEventId&&!b.waves.length&&['normal','elite'].includes(b.kind)){
  // Stable per cell. Leave scripted encounters, multi-wave rooms and boss parts alone.
  const index=Math.max(0,Math.floor(context.encounterIndex??context.node??0));
  if(b.kind==='elite'||index%3!==0){
   const family=b.monsterData[b.monsterId].family;
   const id='mob_'+b.zone+'_'+((family+1+index%2)%3);
   const escort=makeEnemy(s,{id,level:G.ZONE_LEVELS[b.zone]});
   escort.escort=true;
   b.enemies.push(escort);
  }
 }
 for(const e of b.enemies.slice(1))markSeen(s,e);
 for(const part of context.parts||content().monsters[bossId]?.parts||[])b.enemies.push(makeEnemy(s,{...part,part:true,parentId:bossId}));
 b.rulesVersion=T.VERSION;delete b.playerCell;const saved=b.enemyIndex;for(let i=0;i<b.enemies.length;i++){G.selectEnemy(s,i);G.intent(s);}G.selectEnemy(s,saved);
 // Rebuild exactly once on crossing a room boundary; gray opening draw overrides only this opening.
 b.draw=I.shuffle(s,[...b.hand,...b.draw]);b.hand=[];b.discard=[];b.energy=0;I.draw(s,grayRules(s).openingDraw);b.graySpeedBase=grayRules(s).speedFactor;b.playerSpeed=Math.round((content().settings.playerSpeed||100)*b.graySpeedBase);b.turnEffects=[];G.partyAssists?.beginBattle(s);trigger(s,'battle_start',{});trigger(s,'turn_start',{});return afterAction(s).defeat?yes({defeat:true}):result;
};
function resumeExpanded(s){const b=s.battle;if(!b)return;b.cardData=R.stripMana(b.cardData||{});b.rewardStart??=rewardSnapshot(s);b.rulesData??=copy(content().progression);b.roomKind??=b.kind;b.roomBossId??=['boss','hidden'].includes(b.roomKind)?b.monsterId:null;b.excluded??=[];b.states??=[];b.rewardCards??=[];b.deathQueue??=[];b.allDefeated??=[];b.resolvedDeaths??=[];b.nextTemporary??=0;b.extraTurns??=0;b.wave??=1;b.waves??=[];b.turnEffects??=[];b.challengeStats??={cards:0,moves:0,steals:0,damage:0,breaks:0,turns:0};b.challengeTargets??=[];for(const e of b.enemies)initEnemy(s,e);b.rulesVersion=T.VERSION;delete b.playerCell;}
function markSeen(s,e){(s.bestiary[e.monsterId]??={seen:0,kills:0,misses:0}).seen++;}
function initEnemy(s,e){const b=s.battle;if(!e.instanceId){e.instanceOrder=b.nextUnitOrder||0;b.nextUnitOrder=e.instanceOrder+1;e.instanceId='unit_'+e.instanceOrder;}delete e.cells;const d=monster(s,e),cfg=d.demoStats||d;e.states??=[];e.thresholdDone??=[];e.thresholdQueue??=[];e.imbalance??=0;e.imbalanceResistance??=1;e.stolen??=false;e.deathResolved??=false;e.parentId??=cfg.parentId;e.part??=!!cfg.part;}
function shieldTarget(b,e,skill){
 return skill?.effects?.some(a=>a.op==='shield'&&a.target==='ally')
  ? b.enemies.find(other=>other!==e&&other.hp>0&&!other.part&&!other.reflectionOf&&!G.court.exposed(other))??e : e;
}
function deniedEffect(b,e,skill,effect){
 return effect.op==='shield'&&G.court.exposed(shieldTarget(b,e,skill))||
  effect.op==='attack_up'&&e.stage?.form==='dying';
}
function moveset(d,e){
 const cfg=d.demoStats||d;
 return cfg.winged&&G.court.exposed(e)?cfg.winged:cfg;
}
H.intent=s=>{const b=s.battle;if(!b)return null;const e=enemy(s),d=monster(s,e),cfg=moveset(d,e);let value;
 if(e.reflectionOf)return null;
 if(e.violet)value={type:'charged',name:e.stage.name,description:e.stage.description,mult:e.stage.power,phase:'charge',phaseAttack:1,customSkill:e.stage};
 else if(b.bossMode==='burst'&&cfg.burstSkill?.enabled!==false&&cfg.burstSkill&&e.burstUltimateCycle!==(b.burstCount||1)){
  const skill=cfg.burstSkill;value={type:'burst_ultimate',name:skill.name,description:skill.description,mult:skill.power,targetMode:skill.targetMode,phase:'burst',phaseAttack:(b.armorBroken?d.bossRules?.brokenAttack||1:1)*(d.bossRules?.burstAttack||1),customSkill:copy(skill),burstUltimate:true};
 }
 else if(cfg.randomSkills&&b.bossMode!=='down'){
  const key=(b.actionCount||0)+':'+G.bossPhase(s)+':'+b.armorBroken,available=cfg.randomSkills.filter(v=>v.enabled!==false&&
   (v.power||!v.effects?.length||v.effects.some(a=>!deniedEffect(b,e,v,a))));
  if(b.plannedIntent?.key===key&&available.some(v=>v.id===b.plannedIntent.customSkill?.id))value=b.plannedIntent;
  else if(available.length){const skill=available[Math.min(available.length-1,Math.floor(G.rng(s)*available.length))];value={key,type:skill.id,name:skill.name,description:skill.description,mult:skill.power,targetMode:skill.targetMode,phase:G.bossPhase(s),phaseAttack:(b.armorBroken?d.bossRules?.brokenAttack||1:1)*(b.bossMode==='burst'?d.bossRules?.burstAttack||1:1),customSkill:copy(skill)};b.plannedIntent=value;}
 }
 value??=base.intent(s);
 const move=cfg.skills?.[value.type],skill=value.customSkill||(move?.id?move:null);
 const cc=e.states?.some(st=>st.id==='stun'&&st.remaining>0);
 const evade=e.states?.find(st=>st.id==='evasion'&&st.remaining>0);
 const target=skill&&!skill.power?shieldTarget(b,e,skill):!value.mult?e:null;
 const out={...value,targetMode:move?.targetMode||value.targetMode||'single',targetId:target?.instanceId||b.summon?.id||'player',evasion:evade?.chance||0};
 if(skill){
  out.name=skill.name;
  out.customSkill=skill;
  if(skill.effects?.some(a=>deniedEffect(b,e,skill,a))){
   out.description=skill.description.split('，')[0];
   out.customSkill={...skill,description:out.description,effects:skill.effects.filter(a=>!deniedEffect(b,e,skill,a))};
  }
  if(target)out.targetName=target.name;
  if(skill.interruptHits)out.interruptLeft=skill.interruptHits-(e.castHits||0);
 }
 if(cc&&!e.violet){out.controlled=true;out.name=e.castHits?'已打断':'眩晕';}
 delete out.cells;delete out.targetCell;delete out.range;return out;
};

H.movePlayer=()=>no('无棋盘战斗没有移动操作');
H.cardCost=(s,id)=>{const b=s.battle,d=definition(s,id);if(!d)return Infinity;const effects=b?.turnEffects||[],r=grayRules(s),types=new Set(effectiveTypes(s,d));const discounts=effects.filter(e=>e.op==='discount'&&(!e.weapon||types.has(e.weapon)));const reductions=[r.discount,...discounts.map(e=>e.amount)];const c={...d,weaponTypes:[...types]};return R.cardCost({cards:{[id]:c},nextDiscount:b?.nextDiscount},{id,reductions});};
H.cardReason=(s,index)=>{if(G.partyAssists?.pending(s))return G.partyAssists.prompt;const b=s.battle;if(!b)return '尚未开战';if(b.resolving)return '正在结算';const d=definition(s,b.hand[index]);if(d?.designStatus)return '招式效果待定或为派生档案，不能使用';if(T.pending(d||{}))return '旧空间效果待重设';if(!d||d.kind!=='combat')return '这张牌不在可用战斗手牌中';if(b.energy<G.cardCost(s,b.hand[index]))return '费用不足';if(d.condition&&!condition(s,d.condition,{card:d}))return '发动条件未满足';if(d.effect==='cycle_left'&&b.hand.length<2)return '需要另一张手牌';if(d.effect==='recover_katana'&&!b.discard.some(id=>effectiveTypes(s,definition(s,id)).includes('刀')))return '弃牌堆没有刀卡';return '';};
// Queue crossings in descending order. An attack always finishes all its hits.
function crossings(e,cfg,oldHp,hp){
 for(const t of cfg.thresholds||[]){
  const line=Math.round(e.maxhp*t.hp);
  if(t.enabled===false||oldHp<=line||hp>line||e.thresholdDone.includes(t.id))continue;
  e.thresholdDone.push(t.id);
  // A single combo that reaches the wing must not wait behind an unplayed opener.
  if(cfg.winged&&t.id==='phase_2')e.thresholdQueue.length=0;
  e.thresholdQueue.push(t);
 }
}
H.damageEnemy=(s,raw,element='physical',ctx={})=>{const b=s.battle;if(!b)return 0;const e=enemy(s);
 if(b.hp<=0){
  if(!attackScopes.get(b)?.has(e)||ctx.dot||ctx.refund)return 0;
  // Play the committed contact without rolling damage, gaining combo/heat
  // benefits, applying status, or firing a second lethal/kill side effect.
  record(s,'damage',{source:ctx.source||'player',skillId:ctx.card?.id||b.resolvingCard||'effect',
   skillOrigin:ctx.card?.origin||ctx.card?.effect||ctx.card?.id||'effect',target:e.instanceId,templateId:e.monsterId,
   hit:ctx.hit||1,raw:0,final:0,hp:0,shield:0,overkill:true,
   ...(ctx.lift?{launch:true}:{}),...(ctx.slam&&ctx.hit===ctx.hits?{slam:true,slamDamage:0}:{}),
   ...(ctx.shadow?{shadow:ctx.shadow}:{}),...(ctx.follow?{follow:true}:{})});
  if(ctx.record)G.mirror.hit(s,ctx,b.events.at(-1));
  return 0;
 }
 const d=monster(s,e);const fixed=ctx.fixed!=null;const evade=!fixed&&e.states.find(st=>st.id==='evasion'&&st.remaining>0);const partner=ctx.partner,w=partner?.window;
 if(w&&!w.roll){
  const evaded=!!evade&&G.rng(s)<evade.chance;
  w.roll=evaded?{evaded:true}:{evaded:false,crit:G.rng(s)<s.crit,spread:.9+G.rng(s)*.2};
 }
 if(w?w.roll.evaded:evade&&!ctx.guaranteedHit&&!ctx.card?.guaranteedHit&&G.rng(s)<evade.chance){record(s,'evade',{target:e.instanceId,templateId:e.monsterId,...(ctx.follow?{follow:true}:{}),hit:ctx.hit||1});if(!ctx.assist)trigger(s,'enemy_evade',{enemy:e});return 0;}
 // Ignition belongs to this landed hit. It cannot roll a second evade or advance the combo.
 if(!fixed&&ctx.weaponHit&&ctx.card?.move?.school==='lotus'&&!ctx.card.move.book&&e.lotusLayers){
  ctx.ignition=actorAtk(s)*e.lotusLayers*G.combos.ignition/100;
  raw+=ctx.ignition;
 }
 if(!fixed&&ctx.weaponHit&&e.exposed)raw*=1+e.exposed/100;
 const cfg=d.demoStats||d;
 const affinity=element===d.weakness?1.22:element===d.resist?(b.kind==='boss'||b.kind==='hidden'?.92:.82):1;
 const crit=w?!!w.roll.crit:!fixed&&(ctx.forceCrit||G.rng(s)<s.crit+(b.morph?.10:0));
 const hits=ctx.assist?ctx.hits||1:ctx.card?.move?.school==='swarm'?ctx.hits||1:ctx.weaponHit&&(ctx.card?.move?.school==='oboro'?ctx.hits:ctx.card?.move?.hits)||1;
 // The shared bonus uses heat before activation; only direct hits from the equipped greatsword get it.
 const school=!fixed&&G.combos?.swordAttack?.(b,ctx);
 const over=school?(ctx.swordOverflow??G.combos.swordOverflow(b)):0;
 if(over)raw*=1+over/100;
 if(school==='zenith'&&e.airborne)raw*=1.5;
 if(school&&e.oathChastise===b.turn)raw*=1.5;
 const vulnerable=fixed?0:(e.shattered?G.court.vulnerability:0)+(e.zenithVulnerability||0);
 let damage;
 if(partner){
  // The same three-beat defence budget over the entire ultimate, not one
  // armour subtraction (and not a minimum 1) for every flash or projectile.
  const v=partner.budget;
  v.sum+=Math.max(0,raw-1.5*G.bossDefense(s)*partner.weight/v.total)*affinity*w.roll.spread*
   (crit?1.5:1)*(b.bossMode==='down'?2:1)*(e.reflectionOf?3:1)*(1+vulnerable/100);
  damage=Math.round(v.sum)-v.paid;v.paid+=damage;
 }else{
  damage=fixed?ctx.fixed:Math.max(1,Math.round((raw-G.bossDefense(s)*.5/hits)*affinity*(.9+G.rng(s)*.2)));
  if(crit)damage=Math.round(damage*1.5);
  if(!fixed&&b.bossMode==='down')damage*=2;
  if(!fixed&&e.reflectionOf)damage*=3;
  if(vulnerable)damage=Math.round(damage*(100+vulnerable)/100);
 }
 // One landed hit. Only the weapon part can crit, gain vulnerability or triple shield damage.
 const slam=(e.airborne||ctx.card?.move?.sword==='dawn'&&ctx.hit===1)&&ctx.slam&&ctx.hit===ctx.hits;

 const marks=e.oboroMarks||0,bookBonus=!fixed&&ctx.bookMaxHp?Math.round(e.maxhp*ctx.bookMaxHp*((e.kind==='boss'||e.kind==='hidden')?.5:1)):0,slamAmount=slam?(ctx.card?.move?.sword?G.combos.great.slamDamage(b,e,d):G.katana.slamDamage(e,marks)):0,bonus=bookBonus+slamAmount+(ctx.swordFlat||0);
 if(slam){delete e.airborne;delete e.oboroMarks;}
 const full=damage+bonus,oldHp=b.hp;
 // Extra shield damage never multiplies the overflow to ordinary guard or HP.
 const factor=fixed?1:G.court.shieldFactor(ctx.card);
 const weaponShield=Math.min(e.violet||0,damage*factor);
 const slamShield=Math.min((e.violet||0)-weaponShield,bonus),violet=weaponShield+slamShield;
 if(violet)e.violet-=violet;
 damage+=bonus-slamShield-Math.ceil(weaponShield/factor);
 const shield=Math.min(b.enemyBlock||0,damage);
 b.enemyBlock-=shield;
 // An endless target stays in the selected phase. Count the full hit, including overkill.
 damage-=shield;
 if(e.reflectionOf||b.sparring!=='infinite'){
  // Finish the current combo on the half-health line, even on a lethal finisher.
  const floor=cfg.winged&&!e.reflectionOf&&!G.court.exposed(e)?Math.round(e.maxhp*cfg.thresholds[1].hp):0;
  damage=Math.min(Math.max(0,oldHp-floor),damage);b.hp-=damage;
 }
 if(e.reflectionOf)e.loss+=damage;
 if(ctx.oath&&!fixed)ctx.oath.hp+=damage;
 b.damageDealt+=damage;b.turnDamage=(b.turnDamage||0)+damage;
 record(s,'damage',{source:ctx.source||'player',skillId:ctx.card?.id||b.resolvingCard||'effect',skillOrigin:ctx.card?.origin||ctx.card?.effect||ctx.card?.id||'effect',target:e.instanceId,templateId:e.monsterId,hit:ctx.hit||1,raw,postDefense:full,final:damage+shield+violet,hp:damage,shield,critical:crit,weakness:!fixed&&affinity>1,
  ...(over?{greatOverflow:over}:{}),...(ctx.shadow?{shadow:ctx.shadow}:{}),...(ctx.refund?{refund:ctx.refund}:{}),...(ctx.follow?{follow:true}:{}),
  ...(violet?{violet,violetLeft:e.violet}:{}),...(vulnerable?{vulnerable}:{})});
 const damageEvent=b.events.at(-1);
 if(bookBonus)damageEvent.bookMaxHp=bookBonus;
 if(ctx.ignition)damageEvent.ignition=ctx.ignition;
 if(slam)Object.assign(damageEvent,{slam:true,slamDamage:slamAmount,detonated:marks});
 G.log(s,d.name+(violet?' · 紫盾 −'+violet:'')+(damage?' · HP −'+damage:'')+(shield?' · 护盾 −'+shield:'')+(crit?' · 暴击':'')+(vulnerable?' · 易伤':'')+(affinity>1?' · 弱点':'')+(slam?' · 砸落 '+bonus+(marks?'（胧标记×'+marks+'）':''):''));
 if(violet&&!e.violet){
  e.shattered=true;delete e.answer;
  b.challengeStats.breaks++;b.breakCount=(b.breakCount||0)+1;
  record(s,'shield-break',{actor:e.instanceId,skill:e.stage.id,bonus:G.court.vulnerability});
  G.log(s,e.name+' · 蓄力打断，本回合易伤 +'+G.court.vulnerability+'%，可继续追击。');
 }
 if(!e.reflectionOf&&b.hp>0&&damage)crossings(e,cfg,oldHp,b.hp);
 if(!e.reflectionOf&&b.hp>0&&damage&&!e.shattered&&!e.thresholdQueue.length){
  I.bossAfterDamage(s,damage);
  if(cfg.imbalance&&b.bossMode!=='down'){
   const factor=Math.max(cfg.imbalance.minHitFactor||.2,Math.pow(cfg.imbalance.hitDecay||.75,w?w.group:(ctx.hit||1)-1));
   e.imbalance+=(ctx.imbalance??ctx.card?.imbalance??damage*.25)*factor/e.imbalanceResistance;
   if(e.imbalance>=imbalanceLimit(s,e))knockDown(s,e,cfg.imbalance.downActions||2,false);
  }
 }
 // Only direct hits on the charging unit count. A cancelled cast spends one action.
 if((!w||w.first)&&!e.reflectionOf&&b.hp>0&&!ctx.dot&&!ctx.counter&&!d.bossRules&&b.bossMode!=='down'&&cfg.skills?.crush){
  const intent=G.intent(s);
  if(intent.interruptLeft>0&&!intent.controlled){
   e.castHits=(e.castHits||0)+1;
   if(intent.interruptLeft===1){
    addStatus(s,e,{id:'stun',remaining:1,clock:'enemy-action',source:e.instanceId});
    record(s,'cast-interrupted',{actor:e.instanceId,name:intent.name});
    G.log(s,e.name+' · '+intent.name+'被打断，跳过一次行动。');
   }
  }
 }
 for(const eff of b.turnEffects||[])if(!ctx.shadow&&!ctx.assist&&eff.op==='damage_shield')b.block+=Math.round(damage*eff.ratio);
 if(damage>0&&!ctx.shadow&&!ctx.assist){
  trigger(s,'damage',{card:ctx.card,damage,enemy:e});
  if(ctx.lifesteal){
   const before=actorHP(s);
   setActorHP(s,Math.min(actorMax(s),before+Math.round(damage*ctx.lifesteal)));
   if(actorHP(s)>before)record(s,'heal',{amount:actorHP(s)-before,hit:ctx.hit});
  }
 }
 damageEvent.comboScale=ctx.counter?100:b.scale;
 damageEvent.combo=ctx.assist?b.comboHits:G.katana?.onDamage(s,e,ctx,damageEvent);
 I.saveEnemy(s);
 if(b.hp<=0&&!e.reflectionOf)queueDeath(s,e,ctx);
 return damage+(ctx.record?G.mirror.hit(s,ctx,damageEvent):0);
};
function knockDown(s,e,actions,armor){const b=s.battle;if(armor)I.breakBossArmor(s);else{b.bossMode='down';if(b.kind==='elite')b.armorBroken=true;b.downRemaining=actions;e.imbalance=0;e.imbalanceResistance*=((monster(s,e).demoStats||monster(s,e)).imbalance?.recoveryResistance||1.25);delete b.plannedIntent;}
 b.challengeStats.breaks++;record(s,'down',{actor:e.monsterId,armor,actions});I.saveEnemy(s);
}
function queueDeath(s,e,ctx={}){const b=s.battle;if(e.deathResolved||b.deathQueue.some(q=>q.enemy===e))return;b.deathQueue.push({enemy:e,ctx});}
function receiveDamage(s,amount,source,opts={}){const b=s.battle;if(!b)return;
 const heat=opts.attack&&!b.summon?Math.ceil(b.heat||0):0;
 let damage=Math.max(0,Math.round(amount*(100+heat)/100));
 if(opts.attack||b.enemies.some(e=>e.instanceId===source))G.mirror.hurt(b,damage,source);
 const absorbed=opts.bypassShield?0:Math.min(b.block,damage);b.block-=absorbed;damage-=absorbed;const before=actorHP(s);setActorHP(s,Math.max(0,before-damage));b.damageTaken+=Math.min(before,damage);b.challengeStats.damage+=Math.min(before,damage);record(s,'damage',{source,skillId:opts.skillId||source,target:b.summon?.id||'player',raw:amount,shield:absorbed,hp:Math.min(before,damage),vulnerability:heat,enemyCombo:opts.combo});G.log(s,(heat?'余热易伤 +'+heat+'% · ':'')+'我方 HP −'+Math.min(before,damage)+(absorbed?' · 护盾 −'+absorbed:''));trigger(s,'receive_damage',{damage});if(b.counter&&damage>0&&!opts.counter){const counter=b.counter;b.counter=null;G.damageEnemy(s,actorAtk(s)*counter.mult,'physical',{source:'counter',lifesteal:counter.lifesteal,counter:true});}
 if(actorHP(s)<=0&&b.reviveGuard){setActorHP(s,b.reviveGuard.hp);b.reviveGuard=null;record(s,'revive');}
}
function resolveDeaths(s){const b=s.battle;while(b?.deathQueue.length){const {enemy:e,ctx}=b.deathQueue.shift();if(e.deathResolved)continue;e.deathResolved=true;record(s,'enemy-death',{target:e.instanceId,templateId:e.monsterId});b.resolvedDeaths.push(e.instanceId);b.allDefeated.push(copy(e));const cfg=monster(s,e).demoStats||monster(s,e);if(!ctx.assist)trigger(s,'kill',{enemy:e,card:ctx.card});for(const a of e.deathEffects||cfg.deathEffects||[]){if(a.op==='damage_player')receiveDamage(s,a.amount,e.instanceId,{skillId:'death-effect'});else effect(s,a,{source:e.instanceId});}if(e.part&&(e.parentDamage||cfg.parentDamage)){const parent=b.enemies.find(p=>p.monsterId===e.parentId);if(parent){parent.hp=Math.max(0,parent.hp-(e.parentDamage||cfg.parentDamage));if(parent.hp<=0)queueDeath(s,parent,{source:e.monsterId});}}}
}
function beginPhases(s,continueTurn=false){
 const b=s.battle;
 // A partially broken shield and the follow-up after a break both own the rest
 // of this turn. Later crossings wait in order, one per living enemy per turn.
 if(b.shieldTurn===b.turn)return false;
 const pending=b.enemies.filter(e=>e.hp>0&&e.thresholdQueue?.length);
 if(!pending.length)return false;
 // An actual riposte can itself cross a second boss's threshold. The player
 // wins the next hand first; the new phase gets that same full shield window.
 const claimed=!continueTurn&&!!b.counterReady;
 if(claimed){b.turn++;b.challengeStats.turns++;turnStart(s);}
 // Changing stance is a boss action, but not an attack a parry can catch.
 if(b.awaitingCounter){delete b.awaitingCounter;record(s,'stance-ended',{reason:'enemy-action'});}
 if(b.isshin&&!continueTurn&&!b.isshin.book)G.katana.endStance(s);
 I.saveEnemy(s);
 for(const e of pending){
  G.court.charge(e,e.thresholdQueue.shift());
  const t=e.stage;
  e.violet=G.court.shieldSize(e)-(e.answered===e.stage.id?G.court.answerCost(e):0);
  e.answer=continueTurn&&e.answered!==e.stage.id;
  e.atb=0;e.imbalance=0;e.bossMode='normal';e.rage=e.burstRemaining=e.downRemaining=0;
  e.actionCount=(e.actionCount||0)+1;delete e.plannedIntent;
  const artPhase=G.bossArtPhase(s,e);if(!t.artPhase)rememberArt(s,e,'special');rememberArt(s,e,artPhase);
  record(s,'boss-phase',{actor:e.instanceId,artPhase,id:t.id,hp:t.hp,name:t.name,title:t.title,bonus:t.bonus,violet:e.violet,continuesTurn:continueTurn,...(e.answer?{answer:answerSkill(s,e).name}:{})});
  record(s,'enemy-decision',{actor:e.instanceId,templateId:e.monsterId,intent:'phase',target:e.instanceId});
  G.log(s,e.name+' · '+Math.round(100*t.hp)+'% '+t.title+' · '+t.bonus+'。紫盾 '+e.violet+'，蓄力「'+t.name+'」。'+(e.answer?'本回合不破盾，会先以「'+answerSkill(s,e).name+'」抢攻；':'')+'下回合结束前不破盾，会放出蓄力连段。');
  s.metrics.turns++;
 }
 I.loadEnemy(s,b.enemyIndex);
 if(!b.enemies[b.enemyIndex].violet){
  G.selectEnemy(s,b.enemies.indexOf(pending[0]));
  b.focusId=pending[0].instanceId;
 }
 if(!continueTurn&&!claimed)b.turn++;
 b.shieldTurn=b.turn;
 if(continueTurn)b.shieldCarry=true;
 if(!continueTurn&&!claimed){b.challengeStats.turns++;turnStart(s);}
 I.saveEnemy(s);
 return true;
}
function startReturnedTurn(s){const b=s.battle;if(!b.pendingSummonTurn)return false;const why=b.pendingSummonTurn;delete b.pendingSummonTurn;b.turn++;b.challengeStats.turns++;turnStart(s);record(s,'summon-return-turn',{why,energy:b.energy,restoredBodyATB:b.playerATB});return true;}
function afterAction(s,ended=false){
 const b=s.battle;
 if(!b)return yes();
 G.mirror.settle(s);
 resolveDeaths(s);
 if(actorHP(s)<=0){
  if(b.summon)leaveSummon(s,'death');
  if(actorHP(s)<=0)return G.defeat(s);
 }
 if(!b.enemies.some(e=>e.hp>0))return b.sparring?yes():G.victory(s);
 if(b.enemies[b.enemyIndex]?.hp<=0)G.selectEnemy(s,b.enemies.findIndex(e=>e.hp>0));
 const phases=b.shieldTurn!==b.turn?b.enemies.filter(e=>e.hp>0&&e.thresholdQueue?.length):[];
 if(phases.length){
  if(!ended&&!b.pendingSummonTurn){
   // 开盾不打断玩家：手牌、热量和连段照旧。
   beginPhases(s,true);
   return yes();
  }
  delete b.pendingSummonTurn;
  if(beginPhases(s))return yes({forcedTurn:true});
 }
 if(b.pendingSummonTurn&&b.shieldTurn===b.turn){
  settleShields(s);
  return afterAction(s,true);
 }
 const returned=startReturnedTurn(s);
 if(actorHP(s)<=0)return G.defeat(s);
 I.saveEnemy(s);
 return yes(returned?{forcedTurn:true,summonReturned:true}:{});
}
function startCard(s,d,planned,cost){
 const b=s.battle,id=d.id,skill=planned?.as||d;
 record(s,'card-start',{id:d.origin||id,instanceId:id,name:d.name,art:d.art||null,presentation:true,form:planned?.form,scale:b.scale,heat:b.heat,air:!!b.enemies[b.enemyIndex].airborne,launch:!planned?.slam&&!!(skill.move?.lift||planned?.bond?.air),slam:planned?.slam,effectId:planned?.copyId,targetSide:planned?skill.targetSide:FX.side(d),targetMode:planned?planned.targetMode||skill.targetMode:T.mode(d),targets:planned&&skill.targetSide==='self'?[]:planned&&(planned.targetMode||skill.targetMode)==='all'?b.enemies.filter(t=>attackable(b,t)).map(t=>t.instanceId):[b.enemies[b.enemyIndex]?.instanceId].filter(Boolean),cost});
}
function finishCard(s,ctx,cost,returnIndex){
 const b=s.battle,d=ctx.card,id=d.id,types=effectiveTypes(s,d);
 if(returnIndex!=null&&b.carried?.[id])G.mirror.put(s,id,'hand');
 else if(returnIndex!=null)b.hand.splice(returnIndex,0,id);
 else if(!ctx.fromSleeve&&!ctx.borrowed)G.mirror.put(s,id,d.excludeAfterUse||d.link?.reset?'excluded':'discard');
 b.previousCard=d.origin||id;b.nextDiscount=null;
 b.cardsPlayed=(b.cardsPlayed||0)+1;b.challengeStats.cards++;
 b.typesPlayed=[...new Set([...(b.typesPlayed||[]),...types])];
 for(const type of types)mastery(s,type);
 if(!ctx.fromSleeve&&!ctx.borrowed&&(d.move||d.link)&&returnIndex==null)b.spent.push(id);
 trigger(s,'card_played',ctx);
 if(d.move||d.link)record(s,'card-played',{id:d.origin||id,instanceId:id,cost,combo:b.comboHits||0,
  variant:ctx.pursuit?d.name+'追击':d.name,pursuit:ctx.pursuit});
}
H.playCard=(s,index,choice)=>resolveCard(s,index,choice);
// A guest owns its hand, heat and costs. Only the campaign owns enemy deaths,
// phases and rewards. The resolution itself is the ordinary card pipeline.
function resolveCard(s,index,choice,settle=afterAction,source='player'){const reason=G.cardReason(s,index);if(reason)return no(reason);const b=s.battle,id=b.hand[index],d=definition(s,id),previous=b.previousCard;const cost=G.cardCost(s,id);
 const eventStart=b.events.length,planned=d.move||d.link?G.combos.plan(s,d,index,choice,source):null;
 if(planned?.invalid)return no(planned.invalid);
 // All gates and choices passed: commit once, never while inspecting a card.
 if(source==='player')G.combos.commitShadow(b,d);
 b.hand.splice(index,1);b.energy-=cost;b.resolving=true;b.resolvingCard=id;const ctx={card:d,source,damage:0};
 startCard(s,d,planned,cost);
 if(source!=='player')b.events.at(-1).source=source;
 try{
  attackSequence(s,()=>{
  if(planned)G.combos.resolve(s,d,ctx,planned);
  else {
  let mult=d.mult||0;if(d.effect==='counter'&&previous==='guard')mult=d.comboMult??1.45;if(d.effect==='finisher'&&definition(s,previous)?.tags?.includes('attack'))mult=d.comboMult??2;
  if(mult)effect(s,{op:'damage',mult:mult*equipmentCardScale(s,source),targetMode:d.targetMode,targetCount:d.targetCount,range:d.range,hits:d.hits||1,element:d.element},ctx);
  if(d.effect==='draw')effect(s,{op:'draw',amount:d.drawCount??1},ctx);
  if(d.effect==='katana_guard')effect(s,{op:'shield',ratio:d.shieldMult??.8},ctx);
  if(d.effect==='guard'||d.effect==='heal')effect(s,{op:'shield',amount:Math.round(8+s.def*1.1)},ctx);
  if(d.effect==='heal')effect(s,{op:'heal',ratio:.07},ctx);
  if(d.effect==='search_wind')effect(s,{op:'search',id:d.searchId||'wind'},ctx);
  if(d.effect==='recover_katana'){for(let n=b.discard.length-1;n>=0;n--)if(definition(s,b.discard[n])?.weaponTypes?.includes('刀')){b.hand.push(b.discard.splice(n,1)[0]);break;}}
  if(d.effect==='cycle_left'){effect(s,{op:'discard'},ctx);effect(s,{op:'draw'},ctx);}
  if(d.effect==='bleed')effect(s,{op:'state',id:'bleed',duration:2,clock:'enemy-action',data:{damage:Math.round(actorAtk(s)*.2)}},ctx);
  if(d.effect==='slow')effect(s,{op:'state',id:'slow',duration:1,clock:'enemy-action',data:{speedFactor:.8}},ctx);
  for(const a of d.effects||[])effect(s,a,ctx);
  }
  finishCard(s,ctx,cost,planned?.returns?index:null);
  if(planned){G.combos.after(s,d,planned,ctx);G.mirror.finish(s,ctx);}
  G.partyAssists?.charge(s,d,source,b.events,eventStart);
  if(!d.link)G.log(s,d.name+(planned?.returns?' · 回手':planned?.vent?' · 排热发动':'')+(planned?' · 热量 '+b.heat+'% / '+b.heatCap+'% · 已排热 '+b.heatUsed+'%':'')+(ctx.damage?' · '+ctx.damage+'伤害':''));
  });b.resolving=false;const result=settle(s);return {...result,damage:ctx.damage};
 }finally{b.resolving=false;}
}
function finishPlayerEffects(s,b){
 // Resolve effects on the player's last action window before removing its temporary states.
 trigger(s,'turn_end',{});clockStates(s,b,'player-turn');G.combos.endRound(b);
}
function clockStates(s,unit,clock){for(const st of [...statusList(unit)])if(st.clock===clock&&st.remaining>0){if(st.damage){if(unit===s.battle)receiveDamage(s,st.damage*(st.stacks||1),st.source,{skillId:st.id,bypassShield:!!st.bypassShield});else{const b=s.battle,old=enemy(s),index=b.enemies.indexOf(unit);if(index>=0&&unit.hp>0){G.selectEnemy(s,index);G.damageEnemy(s,st.damage*(st.stacks||1),'status',{source:st.source,card:{id:st.id},dot:true});restoreTarget(s,old);}}}st.remaining--;}
 unit.states=statusList(unit).filter(st=>st.remaining===undefined||st.remaining>0);
}
function enemySpeed(s,e){const d=monster(s,e),r=d.bossRules;return Math.max(0,e.speed*(1+(e.stage?.buff.speed||0)/100)*(e.bossMode==='burst'?(r?.burstSpeed||1):1)*e.states.reduce((f,st)=>f*(st.speedFactor||1),1));}
// Read-only presentation snapshot: never advances time or rolls an intent.
function actionGauges(s,active=null){const b=s.battle;if(!b)return [];
 const row=(id,name,atb,side,frozen=false)=>({id,name,atb:Math.max(0,atb||0),side,frozen,active:id===active});
 return [row('player',b.summon?.name||'银绫',b.arm&&!b.summon?1000*(1-b.heat/b.heatCap):b.playerATB,'player',!!b.isshin),...b.enemies.filter(e=>e.hp>0&&!e.reflectionOf).map(e=>row(e.instanceId,e.name,e.atb,'enemy'))];
}
function recordATB(s,phase,active=null){record(s,'atb-progress',{phase,rows:actionGauges(s,active)});}
// One battle second advances five ATB units per point of speed. No time
// passes inside an attack. The same intervals drive the replay and the HUD.
function cool(s,seconds=Infinity){
 const b=s.battle;
 if(!b.arm||b.summon||b.isshin&&!b.isshin.book||b.counterReady||!b.heat||seconds<=0)return;
 const rate=G.combos.coolingRate(s),from=b.heat,span=Math.min(seconds,from/rate);
 b.heat=span>=from/rate?0:from-rate*span;
 record(s,'cooling',{from,to:b.heat,rate,span,used:b.heatUsed,cap:b.heatCap});
}
function nextATB(s,idle=false){
 const b=s.battle,body=b.arm&&!b.summon;
 const actors=b.enemies.flatMap((e,index)=>e.hp>0&&!e.reflectionOf?[{index,speed:enemySpeed(s,e),atb:e.atb,order:e.instanceOrder}]:[]);
 if(!idle&&(!b.isshin||b.isshin.book&&!b.isshin.firstAction))actors.push({player:true,atb:b.playerATB,speed:body?0:b.playerSpeed*grayRules(s).speedFactor/(b.graySpeedBase||1)*b.states.reduce((f,st)=>f*(st.speedFactor||1),1)});
 for(const a of actors){
  a.wait=a.player&&body?b.heat/G.combos.coolingRate(s):a.atb>=1000?0:a.speed>0?(1000-a.atb)/(5*a.speed):Infinity;
 }
 const next=actors.sort((a,z)=>a.wait-z.wait||(body&&a.player?-1:body&&z.player?1:z.speed-a.speed||a.order-z.order))[0];
 if(!next||!Number.isFinite(next.wait))return null;
 if(next.wait>0){
  cool(s,next.wait);
  for(const a of actors){
   if(body&&a.player)continue;
   const value=a.atb+5*a.speed*next.wait;
   const atb=Math.abs(value-1000)<1e-7?1000:value;
   if(a.player)b.playerATB=atb;
   else b.enemies[a.index].atb=atb;
  }
  recordATB(s,'advance');
 }
 return next;
}
// Resolve an ordinary field opening once, after battle and weapon initialization.
function fieldOpening(s,who){
 const b=s.battle;if(!b||b.fieldInitiative||!['player','enemy'].includes(who))return;
 b.fieldInitiative=who;record(s,'field-initiative',{first:who});G.log(s,who==='enemy'?'敌人先攻！':'先制成功！');
 if(who==='enemy'){
  const index=b.enemies.findIndex(e=>e.hp>0&&!e.part);if(index<0)return;
  enemyAction(s,index);afterAction(s,true);
 }
}
function enemyAction(s,index){const b=s.battle;G.selectEnemy(s,index);const e=enemy(s),wasStunned=e.states.some(st=>st.id==='stun'&&st.remaining>0);clockStates(s,e,'enemy-action');resolveDeaths(s);if(e.hp<=0)return;rememberArt(s,e,G.bossArtPhase(s,e,G.intent(s)));const act=()=>performEnemyAction(s,index,wasStunned);return G.katana?G.katana.enemyAction(s,act):act();}
function rememberArt(s,e,phase){const r=s.bestiary[e.monsterId];if(r){r.phasesSeen??=['normal'];if(!r.phasesSeen.includes(phase))r.phasesSeen.push(phase);}}
function monsterSkillEffects(s,e,skill){
 const b=s.battle;
 for(const a of skill.effects||[]){
  if(deniedEffect(b,e,skill,a))continue;
  let amount=Math.round(e.atk*a.amount),target=e;
  if(a.op==='shield'){
   target=shieldTarget(b,e,skill);
   if(target===e)b.enemyBlock+=amount;
   else target.enemyBlock+=amount;
   G.log(s,target.name+' · 护盾 +'+amount);
  }else if(a.op==='heal'){
   amount=b.sparring==='infinite'?0:Math.min(amount,b.maxhp-b.hp);b.hp+=amount;
   if(amount)G.log(s,e.name+' · 生命 +'+amount);
  }else if(a.op==='attack_up'){
   e.states.push({id:'attack_up',attackFactor:1+a.amount,remaining:a.duration+1,clock:'enemy-action',source:e.instanceId});
  }else if(a.op==='bleed'||a.op==='slow'){
   target=null;
   const st={id:a.op,remaining:a.duration,clock:'player-turn',source:e.instanceId,...(a.op==='bleed'?{damage:amount}:{speedFactor:1-a.amount})};
   b.states=b.states.filter(v=>!(v.id===st.id&&v.source===st.source));b.states.push(st);
   G.log(s,(b.summon?.name||'银绫')+(a.op==='bleed'?' · 流血 每回合 '+amount:' · 减速 '+Math.round(a.amount*100)+'%')+'，持续 '+a.duration+' 回合。');
  }
  record(s,'monster-skill-effect',{actor:e.instanceId,skillId:skill.id,...a,target:target?.instanceId||b.summon?.id||'player',applied:amount});
 }
}
function ordinaryEnemyDamage(s,raw){
 let damage=Math.max(1,Math.round(raw*(.88+G.rng(s)*.24)));
 if(G.rng(s)<s.block){damage=Math.round(damage*.55);trigger(s,'block',{});}
 return damage;
}
function enemyAttackStat(e){
 const boost=e.states.reduce((f,st)=>Math.max(f,st.attackFactor||1),1);
 return e.atk*boost*(1+(e.stage?.buff.atk||0)/100);
}
function effectiveDefense(s,e){return s.def*.75*(1-(e.stage?.buff.pierce||0)/100);}
function chargePower(s,e){
 if(e.stage.onRise)e={...e,stage:{...e.stage,buff:e.stage.onRise}};
 const armor=e.armorBroken?monster(s,e).bossRules.brokenAttack:1;
 return Math.max(e.stage.hits,Math.round(enemyAttackStat(e)*armor*e.stage.power-effectiveDefense(s,e)));
}
function chargeHit(total,hits,i){
 return Math.round(total*(i+1)/hits)-Math.round(total*i/hits);
}
// 抢攻和蓄力都是一套：总威力只算一次防御，平分给招式的每一击和收尾的追击。
// 没有余热或由召唤兽承受时没有追击，全部算在招式里。
function setPlan(s,e,answer,heat=s.battle.heat){
 const b=s.battle,skill=answer?answerSkill(s,e):e.stage,hits=skill.hits||1,parts=hits+(b.arm&&!b.summon&&heat>0?1:0);
 // 除了刚开盾的抢攻，其余出手都在起身换阶之后。
 if(answer&&e.stage?.onRise&&!e.violet)e={...e,stage:{...e.stage,buff:e.stage.onRise}};
 const total=answer?Math.max(parts,Math.round(enemyAttackStat(e)*G.court.answerPower-effectiveDefense(s,e))):chargePower(s,e);
 return {skill,hits,parts,total};
}
function setThreat(s,e,answer,heat=s.battle.heat,skip=0){
 const {parts,total}=setPlan(s,e,answer,heat);
 if(s.battle.summon)heat=0;
 let loss=0;
 for(let i=skip;i<parts;i++)loss+=Math.round(chargeHit(total,parts,i)*(100+Math.ceil(heat||0))/100);
 return loss;
}
// Earned legacy guard has first refusal. A charged move is never randomly
// dodged, and armed Book 一闪 must see each surviving segment rather than
// losing its guaranteed reactions to a passive evade.
function stopWholeAttack(s,e,element,hit,charged=false){
 const b=s.battle,k=G.katana,bookStance=!b.summon&&b.isshin?.book;
 if(k&&(k.wholeGuard(b,element)||!charged&&!bookStance))return k.enemyAttack(s,e.instanceId,hit,element);
 hit();return false;
}
function monsterSkill(s,e,skill,phaseAttack=1,chain=0,set=null){
 const b=s.battle,charged=skill===e.stage,hits=skill.hits||1;
 G.log(s,e.name+' · '+skill.name+(skill.description?'：'+skill.description:''));
 if(skill.power>0){
  const before=actorHP(s);
  const hit=()=>{
   for(let i=0;i<hits&&actorHP(s)>0&&e.hp>0;i++){
    if(G.book?.guard(s,e.instanceId))continue;
    const raw=enemyAttackStat(e)*skill.power*phaseAttack-effectiveDefense(s,e);
    const damage=set?chargeHit(set.total,set.parts,chain+i):
     monster(s,e).bossRules?Math.max(1,Math.round(raw)):ordinaryEnemyDamage(s,raw);
    receiveDamage(s,damage,e.instanceId,{skillId:skill.id,attack:true,combo:chain+i+1});
   }
  };
  if(stopWholeAttack(s,e,skill.element,hit,charged))return;
  const buff=e.stage?.buff;
  if(buff&&b.hp>0&&actorHP(s)>0){
   const drain=b.sparring==='infinite'?0:Math.min(b.maxhp-b.hp,Math.round(Math.max(0,before-actorHP(s))*(buff.drain||0)/100));
   const ward=Math.round(e.atk*(buff.ward||0)/100);
   if(drain){b.hp+=drain;record(s,'monster-skill-effect',{actor:e.instanceId,op:'heal',target:e.instanceId,applied:drain});}
   if(ward){b.enemyBlock+=ward;record(s,'monster-skill-effect',{actor:e.instanceId,op:'shield',target:e.instanceId,applied:ward});}
  }
 }
 if(e.hp>0&&actorHP(s)>0)monsterSkillEffects(s,e,skill);
 if(!chain&&skill.power>0)pursue(s,e,hits,phaseAttack,set);
}
// 抢攻：首领每被打过一条转阶线，就在那个回合结束时还手一次，用自己的常规起手式接追击。
// 当回合打破刚开的紫盾可以取消。破盾之后又跨过下一线的，同样会还手，然后才开下一面盾。
// 紫盾到期未破时只放蓄力，不另外抢攻。
function answerSkill(s,e){return moveset(monster(s,e),e).randomSkills[0];}
function willAnswer(b,e){
 if(e.hp<=0||b.shieldTurn!==b.turn)return false;
 return e.violet?!!e.answer&&G.chargeHeld(b):!!e.thresholdQueue?.length&&e.answered!==e.thresholdQueue[0].id;
}
// 给界面看的下一步：抢攻和蓄力都排在平常的招式前面。
function nextBlow(s,e){
 const b=s.battle,follow=b.arm&&!b.summon&&b.heat>0?'未被打断时可追加追击':'本次不附带追击';
 if(willAnswer(s.battle,e))return {name:'抢攻 · '+answerSkill(s,e).name,description:'本回合结束时出手，'+follow+'，整套威力共 '+Math.round(G.court.answerPower*100)+'%攻击力。'};
 if(e.violet)return {name:'蓄力 · '+e.stage.name,description:'蓄力 '+Math.round(e.stage.power*100)+'%攻击力，招式 '+(e.stage.hits||1)+' 击，'+follow+'；各段平分，受余热易伤影响。'};
 // 转阶后破盾起身会重新选招，不能预告旧意图；不改变选招或消耗随机数。
 return e.shattered&&G.court.exposed(e)?{name:'起身后重新选招',description:'紫盾已破，具体招式要等首领起身后才确定。'}:null;
}
function answerShields(s,actors){
 const b=s.battle,selected=enemy(s);
 I.saveEnemy(s);
 for(const e of actors){
  if(e.hp<=0||actorHP(s)<=0||b.counterReady)continue;
  delete e.answer;e.answered=(e.violet?e.stage:e.thresholdQueue[0]).id;
  G.selectEnemy(s,b.enemies.indexOf(e));
  const skill=answerSkill(s,e);
  record(s,'enemy-windup',{actor:e.instanceId,target:b.summon?.id||'player',artPhase:G.bossArtPhase(s,e),answer:true,
   name:skill.name,skillId:skill.id,hits:skill.hits||1,heat:b.summon?0:Math.ceil(b.heat||0),cap:b.heatCap,combo:1});
  G.log(s,e.name+' · 以「'+skill.name+'」抢攻。');
  G.katana.enemyAction(s,()=>monsterSkill(s,e,skill,1,0,setPlan(s,e,true)));
  // 出手就露空当：抢攻耗掉一部分紫盾。盾还没开的，开出来时就少这一份。
  if(e.violet)e.violet=Math.max(1,e.violet-G.court.answerCost(e));
  I.saveEnemy(s);
  record(s,'enemy-decision',{actor:e.instanceId,templateId:e.monsterId,intent:'answer',target:b.summon?.id||'player'});
  s.metrics.turns++;
  if(b.summon&&actorHP(s)<=0)leaveSummon(s,'death');
 }
 restoreTarget(s,selected);
}
// 抢攻和蓄力后的追击（set）不加热：散热变长会让首领多一次没有预告的行动。
function pursue(s,e,hits,phase,set){
 const b=s.battle;
 if(!b.arm||b.summon||!b.heat||b.counterReady||e.hp<=0||actorHP(s)<=0)return;
 const next=G.court.pursuit(e,b.turn),before=b.heat;
 if(set)next.heat=0;else e.heatedTurn=b.turn;
 b.heat=Math.max(before,Math.min(b.heatCap,b.heat+next.heat));
 const added=Math.ceil(b.heat)-Math.ceil(before);
 if(added)G.log(s,e.name+' · 追加热量 +'+added+'%');
 record(s,'enemy-windup',{actor:e.instanceId,target:'player',artPhase:G.bossArtPhase(s,e,G.intent(s)),name:next.name,
  skillId:next.id,hits:1,combo:hits+1,heat:Math.ceil(b.heat),added,cap:b.heatCap});
 monsterSkill(s,e,next,phase,hits,set);
}
function performEnemyAction(s,index,stunned){
 const b=s.battle;G.selectEnemy(s,index);
 const e=enemy(s),intent=G.intent(s),skill=intent.customSkill;
 delete e.castHits;
 if(!stunned&&b.bossMode!=='down'){
  const artPhase=skill?.releaseArt||(e.armorBroken?'broken':intent.burstUltimate?'burst_ultimate':G.bossArtPhase(s,e,intent));
  if(intent.burstUltimate)rememberArt(s,e,artPhase);
  record(s,intent.mult?'enemy-windup':'enemy-support',{actor:e.instanceId,target:intent.targetId,artPhase,
   name:intent.name,skillId:skill?.id||intent.type,hits:skill?.hits||1,effect:skill?.effects?.[0]?.op,
   heat:b.summon?0:Math.ceil(b.heat||0),cap:b.heatCap,combo:intent.mult?1:0});
 }
 if(stunned)G.log(s,e.name+'眩晕，消耗本次行动。');else if(b.bossMode==='down'){G.log(s,e.name+'倒地，跳过一次行动。');if(monster(s,e).bossRules)I.finishBossAction(s);else{b.downRemaining--;if(b.downRemaining<=0){b.bossMode='normal';delete b.plannedIntent;}}}else if(intent.burstUltimate){e.burstUltimateCycle=b.burstCount||1;monsterSkill(s,e,intent.customSkill,intent.phaseAttack||1);record(s,'burst-ultimate-used',{actor:e.instanceId,id:intent.customSkill.id,cycle:e.burstUltimateCycle});}else if(intent.customSkill)monsterSkill(s,e,intent.customSkill,intent.phaseAttack||1);else if(intent.type==='guard'&&!G.court.exposed(e))b.enemyBlock=Math.round(b.maxhp*.06);else if(intent.type==='charge')G.log(s,e.name+'正在蓄力。');else{
  const hit=()=>{if(!G.book?.guard(s,e.instanceId))receiveDamage(s,ordinaryEnemyDamage(s,b.atk*intent.mult*(intent.phaseAttack||1)-s.def*.75),e.instanceId,{skillId:intent.type,attack:true,combo:1});};
  if(G.katana){if(!stopWholeAttack(s,e,intent.element,hit))pursue(s,e,1,intent.phaseAttack||1);}else if(G.rng(s)>=s.dodge)hit();
 }
 if(e.hp<=0){record(s,'enemy-decision',{actor:e.instanceId,templateId:e.monsterId,intent:intent.type,target:intent.targetId});return;}if(b.hp>0&&b.bossMode!=='down'&&intent.type!=='down'&&!stunned)I.finishBossAction(s);const cfg=monster(s,e).demoStats||monster(s,e);if(cfg.imbalance&&b.bossMode!=='down')e.imbalance=Math.max(0,e.imbalance-(cfg.imbalance.decay||0));b.actionCount=(b.actionCount||0)+1;delete b.plannedIntent;I.saveEnemy(s);G.intent(s);s.metrics.turns++;record(s,'enemy-decision',{actor:e.instanceId,templateId:e.monsterId,intent:intent.type,target:intent.targetId});
}
function settleShields(s){
 const b=s.battle,selected=enemy(s);
 let remaining=false;
 I.saveEnemy(s);
 for(const [i,e] of b.enemies.entries()){
  const broken=e.shattered;
  delete e.shattered;
  if((broken||e.violet)&&e.hp>0&&actorHP(s)>0&&G.court.exposed(e)){
   G.court.rise(e,broken);
   if(e===enemy(s))I.loadEnemy(s,b.enemyIndex);
   const {id,form,title,bonus}=e.stage;
   record(s,'boss-rise',{actor:e.instanceId,id,form,title,bonus});
   G.log(s,e.name+' · '+title+' · '+bonus);
  }
  if(!e.violet||e.hp<=0||actorHP(s)<=0)continue;
  G.selectEnemy(s,b.enemies.indexOf(e));
  const t=e.stage;
  const expected=setThreat(s,e);
  e.violet=0;e.atb=0;
  const artPhase=t.releaseArt||'ultimate';
  rememberArt(s,e,artPhase);
  record(s,'enemy-windup',{actor:e.instanceId,target:b.summon?.id||'player',artPhase,charged:true,
   name:t.name,skillId:t.id,hits:t.hits,heat:b.summon?0:Math.ceil(b.heat||0),cap:b.heatCap,combo:1,expected});
  G.log(s,e.name+' · 紫盾未破，发动「'+t.name+'」。');
  G.katana.enemyAction(s,()=>monsterSkill(s,e,t,1,0,setPlan(s,e)));
  b.actionCount++;delete b.plannedIntent;I.saveEnemy(s);
  record(s,'enemy-decision',{actor:e.instanceId,templateId:e.monsterId,intent:'charged',target:b.summon?.id||'player'});
  s.metrics.turns++;
  if(b.summon&&actorHP(s)<=0)leaveSummon(s,'death');
  if(b.counterReady){
   // The next boss has not acted. Keep its charge (or its freshly broken
   // shield) live for the returned player hand; do not consume it off-screen.
   remaining=b.enemies.slice(i+1).some(foe=>foe.hp>0&&(foe.violet||foe.shattered));break;
  }
 }
 restoreTarget(s,selected);
 if(!remaining)delete b.shieldTurn;
 delete b.shieldCarry;
 return remaining;
}
H.endTurn=s=>{
 if(G.partyAssists?.pending(s))return no(G.partyAssists.prompt);
 const b=s.battle;
 if(!b)return no('尚未开战');
 if(b.resolving)return no('正在结算');
 const answers=b.enemies.filter(e=>willAnswer(b,e));
 // 0 热量交回合总是我方先动。手牌、牌库、墓地都没有能出的牌时，得让敌人行动，否则谁都动不了。
 // 流派试战（含无限血量）用真实牌堆；只有固定手牌的自由试招例外。
 const idle=b.arm&&!b.summon&&!b.freePractice&&!b.heat&&!b.cardsPlayed&&[...b.hand,...b.draw,...b.discard].every(id=>G.combos.reason(s,definition(s,id)));
 finishPlayerEffects(s,b);
 if(actorHP(s)<=0)return afterAction(s,true);
 finishHand(s);
 const selected=enemy(s),extraTurn=b.extraTurns>0&&!b.isshin;
 const spar=b.freePractice&&b.sparring&&(b.enemies[0].stage?.form||b.mirrorPractice||b.sunPractice);
 let enemyActions=0,remainingShields=false;
 if(G.chargeHeld(b)){
  // Keep the original full shield window after allowing the triggering hand to finish.
  answerShields(s,answers);
  G.katana.holdStance(b);delete b.shieldCarry;
  if(b.summon&&--b.summon.remaining<=0)leaveSummon(s,'expired');
  delete b.pendingSummonTurn;
  const window=b.enemies.some(e=>e.hp>0&&(e.violet||e.shattered));
  if(!window)delete b.shieldTurn;
  const answered=afterAction(s,true);
  if(s.battle!==b||answered.nextWave||answered.forcedTurn||actorHP(s)<=0)return answered;
  b.turn++;if(window)b.shieldTurn=b.turn;
  b.challengeStats.turns++;turnStart(s);
  I.saveEnemy(s);return {...afterAction(s),forcedTurn:true};
 }
 if(b.shieldTurn===b.turn){
  enemyActions=b.enemies.filter(e=>e.violet&&e.hp>0).length;
  remainingShields=settleShields(s);
  if(actorHP(s)<=0)return afterAction(s,true);
  answerShields(s,answers);
  if(actorHP(s)<=0)return afterAction(s,true);
 }else if(spar){
  // The free practice "opponent move" button takes one action, even at zero heat.
  enemyAction(s,0);
  enemyActions++;
 }
 if(b.summon&&--b.summon.remaining<=0)leaveSummon(s,'expired');
 const result=afterAction(s,true);
 if(s.battle!==b||result.nextWave||result.forcedTurn)return result;
 if(b.counterReady){b.playerATB=0;b.turn++;if(remainingShields)b.shieldTurn=b.turn;b.challengeStats.turns++;turnStart(s);return afterAction(s);}
 if(extraTurn)b.extraTurns--;
 else if(spar&&!b.isshin)cool(s);
 else while(s.battle===b){
  I.saveEnemy(s);
  const actor=nextATB(s,idle&&!enemyActions);
  if(!actor)return no('时间轴无法推进');
  recordATB(s,'ready',actor.player?'player':b.enemies[actor.index].instanceId);
  if(actor.player){b.playerATB=b.arm&&!b.summon?0:b.playerATB-1000;break;}
  b.enemies[actor.index].atb-=1000;
  enemyAction(s,actor.index);
  recordATB(s,'spent');
  enemyActions++;
  const action=afterAction(s,true);
  if(s.battle!==b||action.nextWave||action.forcedTurn)return action;
  if(b.counterReady){b.playerATB=0;break;}
 }
 restoreTarget(s,selected);
 if(!enemyActions&&!extraTurn){
  record(s,'player-ready',{reason:b.summon?'atb':'cooled'});
  G.log(s,b.summon?'召唤行动条先到':'热量归零 · 抢先行动');
 }
 b.turn++;b.challengeStats.turns++;turnStart(s);return afterAction(s);
};
function skillConfig(name,s){return (s?.battle?.rulesData||content().progression)?.skills?.[name];}
function skillReason(s,name){if(name!=='steal')return '未知技能';if(!s.battle)return '尚未开战';if(!s.permanent[name+'Unlocked'])return '击败第二个Boss后解锁';if(G.combos.overheated(s.battle))return G.combos.heatLock;const cfg=skillConfig(name,s);if(!cfg)return '技能配置尚未定义';if(s.battle.resolving)return '正在结算';const e=enemy(s);if(e.reflectionOf)return '倒影无法被偷盗';if(name==='steal'&&e.stolen)return '此目标本场已被成功偷盗';if(name==='steal'&&!e.shattered&&(e.kind==='boss'||e.kind==='hidden'||e.kind==='elite')&&(s.battle.bossMode!=='down'||!s.battle.armorBroken))return '精英/Boss需要在破盾虚弱或破甲倒地时偷盗';if(s.battle.aux?.[name])return '本回合已使用';return '';}
function useSkill(s,name){const reason=skillReason(s,name);if(reason)return no(reason);const b=s.battle,e=enemy(s),cfg=skillConfig(name,s),growth=s.skillGrowth[name],level=growth.level;(b.aux??={})[name]=true;const m=monster(s,e).demoStats||monster(s,e);
 if(name==='steal'){const rate=e.kind==='normal'?(cfg.successRates[level-1]??.3):1;const success=G.rng(s)<rate;if(success){e.stolen=true;growth.xp++;b.challengeStats.steals++;for(const reward of m.stealRewards||[])if(canAcquireCardDrop(s,reward.id))grantCard(s,reward.id,reward.amount||1);if(m.graySteal){const d=content().cards[m.graySteal];if(d&&(!s.souls.gray[d.id]||s.souls.gray[d.id]<d.maxLevel)){grantGray(s,d.id);s.grayKnowledge[e.monsterId]=true;}}G.log(s,'偷盗成功。');trigger(s,'steal',{enemy:e});}else G.log(s,'偷盗失败；熟练度不增加。');record(s,'steal',{target:e.monsterId,success});}
 I.saveEnemy(s);return afterAction(s);
}
function upgradeSkill(s,name){if(name!=='steal')return no('未知技能');if(s.battle||!s.safe)return no('需在安全状态升级');const cfg=skillConfig(name,s),p=s.skillGrowth[name];if(!cfg||p.level>=cfg.maxLevel)return no('已满级');const need=cfg.requirements[p.level-1];if(p.xp<need.xp|| (s.souls.green[need.material]||0)<need.amount)return no('熟练度或突破专属绿卡不足');p.xp-=need.xp;s.souls.green[need.material]-=need.amount;p.level++;return yes();}
function bossDefinition(id,s){return s?.battle?.cardData?.[id]||content().cards[id];}
H.summonReason=(s,id)=>extraReason(s,id);H.summon=(s,id)=>useBoss(s,id);
function extraReason(s,id){const b=s.battle,d=bossDefinition(id,s);if(b?.morph)return '化身中不能召唤或使用契约';if(!b)return '尚未开战';if(b.resolving)return '正在结算';if(!b.enemies.some(e=>e.hp>0))return '没有目标';if(G.combos.overheated(b))return G.combos.heatLock;if(!d||d.kind!=='boss'||!s.extraDeck.includes(id))return 'Boss卡未编入额外牌组';if(b.summon)return '召唤兽存在时不能再次替换角色';if((b.bossUsed?.[id]||0)>=s.extraDeck.filter(k=>k===id).length)return '本场可用副本均已进入除外区';if(!condition(s,d.condition||{}))return '出场条件未满足';if(d.form==='summon'){const cfg=d.summon;if(!cfg||!Number.isFinite(cfg.energy)||!cfg.duration||(!cfg.returnPolicy||cfg.returnPolicy.turn!=='new_turn'||cfg.returnPolicy.draw!==5))return '召唤能量、持续时间或退场继承规则尚未确认';if(cfg.atbPolicy!=='independent_frozen'||cfg.initialATB!==0)return '召唤ATB配置须从0开始并冻结本体原ATB';const deck=s.summonDecks[id]||[],owned=s.summonOwned[id]||{};const errors=R.validateDeck(deck,owned,b.cardData,{mode:'summon',owner:id});if(errors.length)return errors.join('；');}return '';}
function useBoss(s,id){const reason=extraReason(s,id);if(reason)return no(reason);const b=s.battle,d=bossDefinition(id,s);
 // Extra-deck contracts and summons are physical player cards, but bypass the
 // ordinary hand pipeline. Commit the same school break once, only after all
 // eligibility/deck checks succeed, before damage, freezing or card receipt.
 G.combos.commitShadow(b,d);
 record(s,'card-start',{id:d.origin||id,instanceId:id,name:d.name,art:d.art||null,presentation:true,targetSide:d.form==='summon'?'self':FX.side(d),targetMode:T.mode(d),targets:[b.enemies[b.enemyIndex]?.instanceId].filter(Boolean)});(b.bossUsed??={})[id]=(b.bossUsed[id]||0)+1;b.excluded.push(id);if(d.form==='summon')enterSummon(s,d);else attackSequence(s,()=>{for(const a of d.effects||[])effect(s,a,{source:id,card:d});});return afterAction(s);}
function enterSummon(s,d){G.combos.clearChain(s.battle);const b=s.battle,cfg=d.summon,level=s.bossGrowth[d.id]?.level||1;const freeze={hand:b.hand,draw:b.draw,discard:b.discard,excluded:b.excluded,energy:b.energy,playerSpeed:b.playerSpeed,playerATB:b.playerATB,states:b.states,previousCard:b.previousCard,nextDiscount:b.nextDiscount,turnEffects:b.turnEffects};b.summon={id:d.id,name:d.name,hp:cfg.hp+level*cfg.hpPerLevel,maxhp:cfg.hp+level*cfg.hpPerLevel,atk:cfg.atk+level*cfg.atkPerLevel,remaining:cfg.duration,returnPolicy:copy(cfg.returnPolicy),manualReturnPolicy:copy(cfg.manualReturnPolicy||null),dismissCost:cfg.dismissCost,atbPolicy:cfg.atbPolicy,frozen:freeze};b.hand=[];b.draw=I.shuffle(s,s.summonDecks[d.id]);b.discard=[];b.excluded=[];b.energy=cfg.energy;b.playerSpeed=cfg.speed;b.playerATB=0;b.states=[];b.previousCard=null;b.nextDiscount=null;b.turnEffects=[];I.draw(s,5);record(s,'summon',{id:d.id,atbPolicy:cfg.atbPolicy,atb:b.playerATB,frozenBodyATB:freeze.playerATB});}
function leaveSummon(s,why){const b=s.battle;if(!b.summon)return;const summon=b.summon,remainingEnergy=b.energy;Object.assign(b,summon.frozen);b.summon=null;record(s,'summon-left',{id:summon.id,why,restoredBodyATB:b.playerATB});const policy=why==='manual'?summon.manualReturnPolicy:summon.returnPolicy;
 if(b.arm){
  b.energy=0;
  if(why==='manual'&&b.hand.length<5)G.arsenal.fill(s,true);
 }else if(policy.energy==='inherit')b.energy=remainingEnergy;
 else if(policy.energy==='zero')b.energy=0;
 if(policy.turn==='new_turn'&&['expired','death'].includes(why)){
  landEnemies(b);
  b.pendingSummonTurn=why;
 }
}
function dismissReason(s){const b=s.battle,cfg=b?.summon;if(!cfg)return '当前没有召唤兽';if(b.resolving)return '正在结算';if(cfg.manualReturnPolicy?.turn!=='continue'||cfg.manualReturnPolicy?.draw!==0)return '主动解除后的行动规则尚未确认';if(!Number.isFinite(cfg.dismissCost)||cfg.dismissCost<0)return '主动解除费用尚未确认';if(b.energy<cfg.dismissCost)return '费用不足';return '';}
G.dismissReason=dismissReason;
function buildExtra(s,id,delta){if(s.battle)return no('战斗中不能构筑');const d=bossDefinition(id);if(!d||d.kind!=='boss')return no('不是Boss卡');const count=s.extraDeck.filter(k=>k===id).length;if(delta>0){if(s.extraDeck.length>=10||s.extraDeck.filter(k=>bossDefinition(k)?.name===d.name).length>=3||count>=(s.bossCopies[id]||0))return no('额外牌组容量、同名数量或持有副本不足');s.extraDeck.push(id);}else{const i=s.extraDeck.indexOf(id);if(i<0)return no('未编入');s.extraDeck.splice(i,1);}return yes();}
// Respect player choices. Validate the whole proposed deck before committing a single change.
function fillSummon(s,bossId){
 if(s.battle)return no('战斗中不能构筑');
 const cards=content().cards,owned=s.summonOwned[bossId],deck=[...(s.summonDecks[bossId]||[])];
 if(!s.bossCopies[bossId]||cards[bossId]?.form!=='summon'||!owned)return no('尚未获得召唤契约');
 if(deck.length>=15)return no('专属牌组已满');
 const draft={...s,summonDecks:{...s.summonDecks,[bossId]:deck}};
 const ids=Object.keys(owned).filter(id=>cards[id]?.summonOwner===bossId).sort((a,b)=>cards[b].mult-cards[a].mult);
 for(const id of ids)while(deck.length<15&&buildSummon(draft,bossId,id,1).ok){}
 if(deck.length<15)return no('可编入的专属卡不足15张');
 const errors=R.validateDeck(deck,owned,cards,{mode:'summon',owner:bossId});
 if(errors.length)return no(errors.join('；'));
 s.summonDecks[bossId]=deck;return yes();
}
function buildSummon(s,bossId,id,delta){if(s.battle)return no('战斗中不能构筑');const d=content().cards[id];if(d?.summonOwner!==bossId)return no('不是该Boss的专属卡');if((d.unlockLevel||1)>(s.bossGrowth[bossId]?.level||1))return no('Boss等级未解锁此候选卡');const list=s.summonDecks[bossId]??=[],owned=s.summonOwned[bossId]||{},count=list.filter(k=>k===id).length;if(delta>0){if(list.length>=15||count>=3||count>=(owned[id]||0))return no('专属牌组容量或持有副本不足');list.push(id);}else{const at=list.indexOf(id);if(at<0)return no('未编入');list.splice(at,1);}return yes();}
function targetMet(target,b){const v=b.challengeStats;switch(target.metric){case'turns':return b.turn<=(target.max??Infinity);case'damageTaken':return v.damage<=(target.max??0);case'cards':return v.cards>=(target.min||0);case'moves':return v.moves>=(target.min||0);case'steals':return v.steals>=(target.min||1);case'breaks':return (b.breakCount||v.breaks)>=(target.min||1);case'noPotion':return !b.potionsUsed;default:return false;}}
function settleBoss(s,b,e,form){const snapshot=b.monsterData[e.monsterId],cfg=snapshot?.demoStats||snapshot||{};
 // A resumed battle can carry the old drop table. The real victory source,
 // never a stale snapshot or discovery, owns this one farmable contract.
 const id=form?.owner==='lord_0'?'boss_lord_0':cfg.bossCard==='boss_lord_0'?null:cfg.bossCard;
 if(id){grantCard(s,id);s.bossGrowth[id]??={level:1,cap:cfg.growthCap||3,evolution:0};const owned=s.summonOwned[id]??={};for(const [cardId,n]of Object.entries(bossDefinition(id,s)?.startingOwned||{})){const old=owned[cardId]||0;if(n>old){owned[cardId]=n;const d=definition(s,cardId);if(d)cardAcquired(s,d,n-old,old);}}}
 const cycle=cycleFor(s,e.monsterId),goals=b.challengeTargets||[];let fragments=cfg.baseFragments||0;const completed=[];for(const target of goals)if(targetMet(target,b)){fragments+=target.fragments||0;completed.push(target.id);}s.fragments[e.monsterId]=(s.fragments[e.monsterId]||0)+fragments;b.completedTargets=completed;if(cycle){cycle.defeated=true;cycle.readyAt=now(s)+(cfg.respawnSeconds||0)*1000;cycle.lastCompleted=completed;G.onRealWorldChange?.(s);}
 G.log(s,'Boss专属碎片 +'+fragments+'；完成目标 '+completed.length+'项。');if(!s.permanent['first_'+e.monsterId]){s.permanent['first_'+e.monsterId]=true;for(const reward of cfg.firstRewards||[])victoryCardReward(s,reward);}
 if(cfg.trial){const trial=s.trials[cfg.trial.id]??={stage:0};if(trial.stage===cfg.trial.stage-1){trial.stage=cfg.trial.stage;const grow=s.bossGrowth[cfg.trial.bossCard]??={level:1,cap:3,evolution:0};grow.cap=Math.max(grow.cap,cfg.trial.unlockCap);grow.evolution=Math.max(grow.evolution||0,cfg.trial.stage);}}
}
// Reinforcements belong to this battle and this action window. Swapping only
// opponents keeps the hand, heat, gauges, queued cards, combo and actual ATB.
function advanceWave(s){
 const b=s.battle;
 if(!b?.waves?.length||b.arriving||attackScopes.has(b)||b.enemies.some(e=>e.hp>0&&!e.reflectionOf))return false;
 b.arriving=true;
 try{
  G.mirror.settle(s); // remove defeated owners’ enemy images, never player companions
  resolveDeaths(s);
  if(actorHP(s)<=0||b.enemies.some(e=>e.hp>0))return false;
  // Shield response windows belong to the outgoing enemies, not the new formation.
  delete b.shieldTurn;delete b.shieldCarry;
  b.wave++;b.enemies=b.waves.shift().map(v=>makeEnemy(s,v));
  for(const e of b.enemies)markSeen(s,e);
  I.loadEnemy(s,0);
  // Keep the shipped arrival cue so queued strikes and old replays use the same animation.
  record(s,'breach-wave',{wave:b.wave,units:b.enemies.map(({instanceId,monsterId,hp,maxhp})=>({instanceId,monsterId,hp,maxhp}))});
  G.log(s,'第'+b.wave+'波赶到，战斗继续。');return true;
 }finally{delete b.arriving;}
}
H.victory=s=>{const b=s.battle;if(!b)return no('没有进行中的战斗');resolveDeaths(s);if(actorHP(s)<=0){if(b.summon){leaveSummon(s,'death');if(actorHP(s)<=0)return G.defeat(s);}else return G.defeat(s);}if(b.enemies.some(e=>e.hp>0))return yes();
 // Do not return nextWave: an explicitly ended turn must still run enemy ATB
 // and the real turn start exactly once, even if a counter killed the last foe.
 if(advanceWave(s))return yes({reinforcements:true});
 const rewardBefore=b.rewardStart||rewardSnapshot(s);if(b.summon)leaveSummon(s,'victory');const defeated=b.allDefeated.length?b.allDefeated:b.enemies,xp=defeated.reduce((sum,e)=>sum+monsterXP(s,e),0),masteryReward=awardKillMastery(s,defeated);let gold=0;
 for(const e of defeated){if(e.part)continue;const snapshot=b.monsterData[e.monsterId],cfg=snapshot?.demoStats||snapshot||{},record=s.bestiary[e.monsterId]??={seen:1,kills:0,misses:0};record.kills++;s.metrics.kills++;
 // Generated escorts count for the journal, with partial XP and no second loot roll.
 if(e.escort)continue;
 const rank=e.rewardKind||e.kind;
 const form=G.forms.winSource(b,e.monsterId);
 gold+=Math.round((9+e.level*3)*(rank==='boss'?5:rank==='hidden'?6:1));if(rank==='boss'||rank==='hidden')settleBoss(s,b,e,form);
 if(form&&!s.souls.red[form.id])
  grantCard(s,form.id,1,{type:'lord_soul',label:form.lord});
 for(const drop of cfg.drops||[])if((drop.kind!=='card'||canAcquireCardDrop(s,drop.id))&&(drop.kind!=='equipment'||E.canDrop(drop.id))&&rewardRoll(s,drop.kind==='card'?resourceDropChance(s,drop.id,drop.chance):drop.chance))G.world.grant(s,drop);
 for(const reward of cfg.victoryRewards||[])victoryCardReward(s,reward);
 }
 s.gold+=gold;
 // Roaming kills pay ordinary XP and loot without resolving a room objective.
 if(!b.encounterContext?.roaming){s.cleared[b.zone+':'+b.node]=true;s.roomWins[b.zone+':'+b.node]=(s.roomWins[b.zone+':'+b.node]||0)+1;}
 if(b.roomKind==='boss'){s.bosses[b.zone+':'+b.node]=true;G.grantRegionMark(s,G.REGION_KEYS[b.zone]);if(b.zone===0){s.demoComplete=true;if(!s.relics.includes('月影钥匙'))s.relics.push('月影钥匙');s.grayUnlockedSlots=Math.max(s.grayUnlockedSlots,1);}}
 if(b.roomKind==='hidden'){s.grayUnlockedSlots=Math.max(s.grayUnlockedSlots,2);if(!s.relics.includes('深渊刻印'))s.relics.push('深渊刻印');}
 if(Object.keys(s.bosses).length>=2){s.permanent.stealUnlocked=true;s.grayUnlockedSlots=Math.max(s.grayUnlockedSlots,4);}
 const slots=Object.keys(G.SLOT_NAMES).filter(slot=>E.candidates({equipment:b.equipmentData||content().equipment},G.areaTier(b.zone),slot).length);if(slots.length&&(G.rng(s)<.3||b.roomKind==='boss'))G.giveGear(s,G.makeGear(s,b.zone,slots[Math.floor(G.rng(s)*slots.length)],b.roomKind==='boss'?'rare':undefined));
 const names=b.enemies.some(e=>e.escort)?b.enemies.map(e=>e.name).join('、'):b.name;
 G.partyAssists?.bankVictory(s);
 s.lastBattle={outcome:'win',mastery:masteryReward,monster:names,kind:b.roomKind,turns:b.turn,xp,gold,damageDealt:b.damageDealt,damageTaken:b.damageTaken,potions:b.potionsUsed,bursts:b.burstCount||0,armorBreaks:b.breakCount||0,downActions:b.downActions||0,targets:b.challengeTargets,completedTargets:b.completedTargets};s.battle=null;s.safe=false;G.awardXP(s,xp);Object.assign(s.lastBattle,rewardReceipt(s,b,rewardBefore),{pendingConfirmation:true,aftermath:{units:b.enemies.map(e=>({id:e.instanceId,name:e.name,maxhp:e.maxhp,hp:e.hp,art:b.monsterData[e.monsterId]?.phases?.[e.armorBroken?'broken':'normal']?.art||b.monsterData[e.monsterId]?.art})),events:copy((b.events||[]).slice(-64))}});G.log(s,'胜利！+'+xp+' XP，+'+gold+' G。');return yes({victory:true,result:s.lastBattle});
};
function makeEnemy(s,input){const b=s.battle,id=typeof input==='string'?input:input.id,d=b.monsterData[id]||G.MONSTERS[id];if(!d)throw Error('未定义波次魔物：'+id);const cfg=d.demoStats||d,level=input.level||b.level,kind=input.kind||(cfg.bossRules?'boss':'normal');const e={monsterId:id,name:d.name,kind,level,rewardKind:input.rewardKind,escort:!!input.escort,burstCount:0,breakCount:0,downActions:0,...I.monsterStats(cfg,level,kind),speed:cfg.speed??85,atb:input.atb??b.enemyInitialATB??0,enemyBlock:0,bleed:0,slow:0,actionCount:0,bossMode:'normal',rage:0,burstRemaining:0,downRemaining:0,bossMechanicVersion:2,armorBroken:false,states:[],thresholdDone:[],thresholdQueue:[],imbalance:0,imbalanceResistance:1,stolen:false,part:!!input.part,parentId:input.parentId,parentDamage:input.parentDamage||0,deathEffects:input.deathEffects||[]};initEnemy(s,e);return e;}
H.defeat=s=>{const b=s.battle;if(b?.summon){leaveSummon(s,'death');return {...afterAction(s),summonDefeated:true};}
 // Practice owns its terminal receipt and final frame, not a campaign death.
 if(b?.sparring==='raid')return yes();
 return base.defeat(s);};
H.saveCheckpoint=s=>{const real=s.realWorld;delete s.realWorld;try{return base.saveCheckpoint(s);}finally{s.realWorld=real;}};
H.loadCheckpoint=s=>{const real={bossCycles:copy(s.realWorld?.bossCycles||{})};const result=base.loadCheckpoint(s);if(result.ok){retireLegacy(s);profile(s);G.partyAssists?.migrateReserve(s);s.realWorld=real;}return result;};
function shop(s,bossId,itemId){if(s.battle||!s.safe)return no('需在安全状态兑换');const item=content().monsters[bossId]?.shop?.find(v=>v.id===itemId);if(!item)return no('未定义兑换商品');if((s.fragments[bossId]||0)<item.cost)return no('对应Boss专属碎片不足');const card=content().cards[item.card];if(G.chapterOne?.cardAllowed(s,card)===false)return no('外墙尚未解锁换武');if(card?.kind==='gray'&&(s.souls.gray[item.card]||0)>=card.maxLevel)return no('该灰卡已满级，不再发放重复奖励');s.fragments[bossId]-=item.cost;grantCard(s,item.card,item.amount||1);return yes();}
function strengthenBoss(s,id){if(s.battle||!s.safe)return no('需在安全状态强化');const growth=s.bossGrowth[id],data=bossDefinition(id)?.growth;if(!growth||!data)return no('未持有此Boss卡');if(growth.level>=growth.cap)return no('达到当前上限，请完成进化试炼');const cost=data[growth.level-1];if(!cost)return no('未配置此等级');if((s.bossCopies[id]||0)-cost.copies<Math.max(1,s.extraDeck.filter(k=>k===id).length)||s.gold<cost.gold||(s.souls.green[cost.material]||0)<cost.amount)return no('同名Boss卡、金币或指定稀有素材不足');s.bossCopies[id]-=cost.copies;s.gold-=cost.gold;s.souls.green[cost.material]-=cost.amount;growth.level++;for(const reward of bossDefinition(id).unlockRewards?.[growth.level]||[])grantCard(s,reward.id,reward.amount||1);return yes();}
function strengthenRare(s,id){if(s.battle||!s.safe)return no('需在安全状态强化');const d=content().cards[id],cost=d?.upgrade;if(!cost)return no('此卡没有强化配方');if(!s.souls.red[id])return no('尚未持有此稀有卡');if((s.rareGrowth?.[id]||0)>=(cost.maxLevel||9))return no('已满级');if(s.gold<cost.gold||(s.souls.red[cost.normal]||0)-s.deck.filter(k=>k===cost.normal).length<cost.amount)return no('金币或对应魔物普通卡不足');s.gold-=cost.gold;s.souls.red[cost.normal]-=cost.amount;(s.rareGrowth??={})[id]=(s.rareGrowth[id]||0)+1;return yes();}
function newCycle(s){if(s.battle||!s.safe)return no('需在安全状态开始新周目');if(!s.demoComplete)return no('先完成当前进度');s.ngPlus++;s.visited={'0:0':true};s.cleared={};s.bosses={};s.roomWins={};s.relics=[];s.zone=0;s.node=0;s.demoComplete=false;s.safe=true;s.hp=s.maxhp;s.explorationForm='human';delete s.lastBattle;
  // The handover belongs to this save. Only the castle's story resets.
  const awakened=s.worldState?.flags?.awakening_read===true
  delete s.worldState;delete s.roomExploration;G.exploration.store(s);G.world.beginGame(s)
  if(awakened)G.world.data(s).flags.awakening_read=true
  G.saveCheckpoint(s);return yes()
}
function roomEvent(s,room){profile(s);if(!s.battle&&room.type==='休息')s.questProgress.sanctuary=true;}
H.setDeck=(s,id,delta)=>{if(s.battle)return no('战斗中不能构筑');const d=definition(s,id);if(!d||d.kind!=='combat'||d.summonOwner||d.designStatus)return no('不能加入普通牌组');const count=s.deck.filter(k=>definition(s,k)?.name===d.name).length;if(delta>0){if(s.deck.length>=(s.deckMax||30)||count>=R.deckCopyLimit(d)||s.deck.filter(k=>k===id).length>=(s.souls.red[id]||0))return no('牌组容量、同名上限或持有副本不足');s.deck.push(id);}else{if(s.deck.length<=20)return no('普通牌组至少20张');const at=s.deck.indexOf(id);if(at<0)return no('未编入');s.deck.splice(at,1);}return yes();};
H.autoTurn=(s,policy='smart')=>{const b=s.battle;if(!b)return no('尚未开战');const turn=b.turn;if(actorHP(s)<actorMax(s)*.38&&s.potions&&!b.summon)G.potion(s);while(s.battle===b&&b.turn===turn){const options=b.hand.map((id,index)=>({id,index,d:definition(s,id)})).filter(c=>!G.cardReason(s,c.index));if(!options.length)break;const score=c=>((c.d.effect==='counter'&&b.previousCard==='guard'?(c.d.comboMult||1.45):c.d.mult||0)+(c.d.effect==='draw'?.65:0)+(c.d.effect==='katana_guard'&&b.hand.includes('counter')?.8:0)+(c.d.effects?.length?.5:0))/Math.max(.25,G.cardCost(s,c.id));options.sort((a,z)=>score(z)-score(a));if(score(options[0])<=0)break;G.playCard(s,options[0].index);}if(s.battle===b&&b.turn===turn)return G.endTurn(s);return yes();};
H.dispatch=(s,a)=>{profile(s);if(s.gameOver&&a.type!=='loadCheckpoint')return no('Game Over · 请读取存档');if(G.partyAssists?.pending(s)&&!['partyAssist','selectEnemy','loadCheckpoint'].includes(a.type))return no(G.partyAssists.prompt);if(a.type==='assistConfig')return G.partyAssists.configure(s,a.id,a.cards);if(a.type==='partyAssist')return G.partyAssists.use(s,a.id,a.permit);if(a.type==='move')return no('无棋盘战斗没有移动操作');if(a.type==='dismissSummon'){const reason=dismissReason(s);if(reason)return no(reason);s.battle.energy-=s.battle.summon.dismissCost;leaveSummon(s,'manual');return yes();}if(a.type==='gray')return equipGray(s,a.id);if(a.type==='steal')return useSkill(s,a.type);if(a.type==='upgradeSkill')return upgradeSkill(s,a.id);if(a.type==='bossCard')return useBoss(s,a.id);if(a.type==='extraDeck')return buildExtra(s,a.id,a.delta);if(a.type==='fillSummon')return fillSummon(s,a.bossId);if(a.type==='summonDeck')return buildSummon(s,a.bossId,a.id,a.delta);if(a.type==='bossUpgrade')return strengthenBoss(s,a.id);if(a.type==='rareUpgrade')return strengthenRare(s,a.id);if(a.type==='exchange')return shop(s,a.bossId,a.id);if(a.type==='newCycle')return newCycle(s);if(a.type==='sellGold'){const n=s.souls.gold[a.id]||0,d=content().cards[a.id];if(!n||d?.kind!=='gold')return no('没有金卡');s.gold+=n*d.price;s.souls.gold[a.id]=0;return yes();}if(a.type==='buyEquipment'){if(!G.shopAvailable(s))return no('月下回廊没有商店');if(s.battle||!s.safe)return no('请在安全状态购买');const item=content().equipment[a.id];if(!item||item.collection!=='independent')return no('未定义独立装备');if(G.friendships?.ordinaryGear(s,item)===false)return no('此专属武器仅由誓约授予');if(G.friendships?.typeAllowed(s,item.weaponType)===false)return no(G.friendships.lockText);if(s.lv<item.levelRequired)return no('需达到 Lv.'+item.levelRequired);if(s.gold<item.price)return no('金币不足');if(s.items.length>=G.gearCapacity)return no('装备仓库已满');s.gold-=item.price;G.giveGear(s,{...copy(item),uid:'gear_'+s.nextItemId++,quality:'common',tier:item.minTier,templateId:item.id,upgrade:0});return yes();}if(a.type==='buyWeapon'){if(!G.shopAvailable(s))return no('月下回廊没有商店');if(s.battle||!s.safe)return no('请在安全房间购买');const item=familyShop(s).find(g=>g.id===a.id);
 if(!item)return no('本区工坊没有这件武器');
 if(s.items.length>=G.gearCapacity)return no('装备仓库已满');
 if(s.lv<item.levelRequired)return no('需达到 Lv.'+item.levelRequired);
 if(s.gold<item.price)return no('金币不足');
 s.gold-=item.price;
 G.giveGear(s,G.makeGear(s,s.zone,'weapon','common',item.weaponType,item.id));
 return yes();}if(a.type==='equip'){const result=base.dispatch(s,a);if(result.ok){const gear=s.items.find(i=>i.uid===a.uid);if(gear?.weaponType&&!gear.loan)unlockWeapon(s,gear.weaponType);}return result;}if(a.type==='unlockWeapon')return unlockWeapon(s,a.id);return base.dispatch(s,a);};
// Guests can trigger the same phase, shield and reward checks as normal cards,
// but the owner's hand and turn must not restart in the middle of a demonstration.
const settleGuestCard=s=>afterAction(s);
Object.assign(G,{attackable,attackSequence,selectAttackTarget,equipmentCardScale,completeVersion:VERSION,retiredMaterial,cleanRewardReceipt,settleGuestCard,fieldOpening,enemyAttackStat,setThreat,answerSkill,willAnswer,nextBlow,actionGauges,canAcquireCardDrop,equipmentMasteryInfo,nextMasteryPrize,restoreSunMastery,familyShop,monsterXP,imbalanceLimit,profile,grayRules,grantCard,grantGray,equipGray,unlockWeapon,skillReason,useSkill,extraReason,useBoss,buildExtra,buildSummon,roomEvent,cycleFor,effectiveTypes,enemySpeed,strengthenBoss,strengthenRare,newCycle,mastery,trigger,actorHP,actorMax,actorAtk,definition,effect,startCard,finishCard,resolveCard,receiveDamage,afterAction,makeEnemy,loadEnemy:I.loadEnemy});
if(typeof module==='object'&&module.exports)require('./katana-combat.js')(G);else globalThis.installKatanaCombat(G);
G.applyContent(G.getContent());
if(typeof module==='object'&&module.exports)require('./room-exploration.js')(G);else if(globalThis.installRoomExploration)globalThis.installRoomExploration(G);
if(typeof module==='object'&&module.exports)require('./world-runtime.js')(G);
return G;
});
