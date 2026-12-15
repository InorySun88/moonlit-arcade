(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else root.installKatanaCombat=factory;})(typeof globalThis!=='undefined'?globalThis:this,function(G){
'use strict';
const H=G._hooks,I=G._internals,clone=x=>JSON.parse(JSON.stringify(x)),yes=x=>({ok:true,...x}),no=reason=>({ok:false,reason});
const isNode=typeof module==='object'&&module.exports;
const schools=(isNode?require('./katana-schools.js'):globalThis.installKatanaSchools)(G,isNode?require('./combat-rules.js'):globalThis.EclipseCombat);
const arsenal=(isNode?require('./arsenal.js'):globalThis.EclipseArsenal).install(G,isNode?require('./combat-rules.js'):globalThis.EclipseCombat);
const SHEATHE_FLASH_ART='assets/cards/katana-sheathe-isshin-v1.webp';
const prior={start:H.startBattle,play:H.playCard,cost:H.cardCost,reason:H.cardReason,newGame:H.newGame,migrate:H.migrate,load:H.loadCheckpoint,dispatch:H.dispatch,auto:H.autoTurn,victory:H.victory,defeat:H.defeat};
const def=(s,id)=>G.definition(s,id),origin=(s,id)=>def(s,id)?.origin||id,isKatana=(s,id)=>G.effectiveTypes(s,def(s,id)).includes('刀');
function migrateDeck(s){
 arsenal.migrate(s);
 const c=G.getContent();if(!c.katanaSetVersion||s.katanaSetVersion===c.katanaSetVersion||s.battle)return;
 const retired=new Set(c.retiredKatanaIds||[]);const hadOld=(s.deck||[]).some(id=>retired.has(id));
 for(const id of retired)delete s.souls.red[id];
 for(const d of Object.values(c.cards))if(d.katanaSet&&(!s.katanaSetVersion||d.schoolId))s.souls.red[d.id]=Math.max(s.souls.red[d.id]||0,d.copies??3);
 if(hadOld||!(s.deck||[]).length)s.deck=[...c.starterDeck];
 s.katanaSetVersion=c.katanaSetVersion;
 if(s.checkpoint)migrateDeck(s.checkpoint);
 if(hadOld)G.log(s,'旧刀卡已退役，已换装新版'+s.deck.length+'张刀卡组；地图、等级与装备保留。');
}
H.gearSpace=arsenal.regionGift;
H.newGame=seed=>{const s=prior.newGame(seed);migrateDeck(s);return s;};
H.migrate=s=>{s=prior.migrate(s);migrateDeck(s);return s;};
for(const key of ['victory','defeat'])H[key]=s=>{const r=prior[key](s);if(!s.battle)migrateDeck(s);return r;};
H.loadCheckpoint=s=>{const saved=s.weaponDecks;const r=prior.load(s);if(r.ok){migrateDeck(s);if(Array.isArray(saved))s.weaponDecks=saved;}return r;};
function endChain(b){
 b.comboHits=b.formIndex=0;b.chainCard=null;
 if(b.previousCard==='katana_basic')b.nextDiscount=null;
}
function flow(s){
 const previous=s.battle?.chainCard;
 return {triple:!!previous,draw:!!previous&&isKatana(s,previous)};
}
function turnStart(s){const b=s.battle;endChain(b);b.katanaPlayed=false;b.katanaRelay=false;b.turnKatanaDiscount=0;if(b.isshin)b.playerATB=0;}
function onDamage(s,e,ctx,damage){
 if(ctx.dot)return;
 if(damage>0)e.damagedOnTurn=s.battle.turn;
 if(!ctx.card?.tags?.includes('attack'))return;
 const b=s.battle;
 const hits=ctx.card.effect==='katana_basic'&&b.formIndex===5?3:1;
 b.comboHits=(b.comboHits||0)+hits;
 b.maxCombo=Math.max(b.maxCombo||0,b.comboHits);
 return b.comboHits;
}
function moveToHand(s,id,source){const b=s.battle;b.hand.push(id);(b.cardAcquisition??={})[id]=source;}
function search(s,cardId,zones=['draw']){const b=s.battle;for(const name of zones){if(name==='draw'&&!b.draw.length&&b.discard.length)G.effect(s,{op:'shuffle_discard'});const at=b[name].findIndex(id=>origin(s,id)===cardId);if(at>=0){const id=b[name].splice(at,1)[0];moveToHand(s,id,'search');return id;}}return null;}
function damage(s,d,mult,hits=1,range,options={}){const b=s.battle,ctx={card:d,source:'player',damage:0,...options};G.effect(s,{op:'damage',mult,hits,range},ctx);return ctx.damage;}
function stanceText(s){const b=s.battle,st=b?.isshin;if(!st)return '';return ['一闪蓄力','反击 '+Math.round(st.mult*100)+'% 全体伤害',...(st.mult>(st.card.counterMult||2.25)?['攻击力+100%']:[]),st.sureDodge?'必闪':'闪避+50%',...(st.forceCrit?['反击必暴击']:[]),'下个敌方行动结算后结束'].join(' · ');}
function stance(s,d,bonus={}){const b=s.battle;b.isshin={card:clone(bonus.attackEffect?{...d,attackEffect:bonus.attackEffect}:d),art:bonus.art||d.art||null,source:bonus.source||'katana_isshin',mult:(d.counterMult||2.25)*(bonus.power||1),forceCrit:!!bonus.forceCrit,sureDodge:!!bonus.sureDodge};b.playerATB=0;b.sureDodgeUntil=0;(b.events??=[]).push({type:'stance-start',text:stanceText(s),turn:b.turn});G.log(s,stanceText(s));}
function finishReaction(s,st,reason){const b=s.battle;if(!b||!st)return;b.playerATB=0;if(b.isshin!==st)return;b.isshin=null;b.sureDodgeUntil=0;const text=reason==='counter'?'一闪反击完成':reason==='interrupted'?'一闪被命中打断':'敌方行动结束 · 一闪未触发反击';(b.events??=[]).push({type:'stance-ended',reason,text,turn:b.turn});G.log(s,text);}
// A reaction is not a player turn. Consume it once, even for guard/charge/skip.
function enemyAction(s,fn){const st=s.battle.isshin;if(st)st.actionActive=true;try{return fn();}finally{finishReaction(s,st,st?.outcome||'enemy-action');}}
function enemyAttack(s,source,fn){const b=s.battle,st=b.isshin&&!b.isshin.reacted?b.isshin:null;const chance=st?.sureDodge?1:Math.min(1,s.dodge+(st?st.card.evasionBonus??.5:0));
 if(st)st.reacted=true;
 const evaded=G.rng(s)<chance;
 try{if(evaded){(b.events??=[]).push({type:'evade',target:'player',turn:b.turn,source});G.trigger?.(s,'evade',{});if(st){(b.events??=[]).push({type:'card-start',id:st.card.origin||st.card.id,instanceId:st.card.id,name:'一闪反击',presentation:true,targetSide:'enemy',targetMode:'all',targets:b.enemies.filter(e=>e.hp>0).map(e=>e.instanceId),art:st.art||st.card.art||null,forced:true,activation:'闪避成功 · 一闪反击',turn:b.turn});const attack={...st.card,mult:st.mult,tags:['attack','physical']};damage(s,attack,st.mult,1,'all',{forceCrit:st.forceCrit,counter:true});G.log(s,'闪避成功 · 一闪全体反击');}}
 else fn();return evaded;
 }finally{const outcome=evaded?'counter':'interrupted';if(st?.actionActive)st.outcome=outcome;else finishReaction(s,st,outcome);}
}
H.cardCost=(s,id)=>{const b=s.battle,d=def(s,id);if(!d?.katanaSet&&!d?.link)return prior.cost(s,id);
 const reductions=[0];if(b?.nextDiscount&&G.effectiveTypes(s,d).some(t=>b.nextDiscount.types.includes(t)))reductions.push(1);
 if(isKatana(s,id))reductions.push(b?.turnKatanaDiscount||0);
 if(d.effect==='katana_leap')reductions.push(b?.comboHits||0);
 // Spec: reductions do not stack unless a card explicitly says so.
 const original=prior.cost(s,id);return Math.max(d.minCost||0,Math.min(original,d.cost-Math.max(...reductions)));
};
H.cardReason=(s,index,options={})=>{const b=s.battle,id=b?.hand[index],d=def(s,id);if(d?.style||d?.link)return prior.reason(s,index)||arsenal.reason(s,d);
 if(!d?.katanaSet)return prior.reason(s,index);
 if(d.schoolId)return prior.reason(s,index)||schools.reason(b,d,options.anyTarget);
 if(d.effect==='katana_leap'&&!b.katanaPlayed)return '本回合尚未使用刀卡';
 if(d.effect==='katana_zanshin'&&b.cardAcquisition?.[id]!=='search'&&b.cardAcquisition?.[id]!=='effect'&&!b.hand.some((key,i)=>i!==index&&isKatana(s,key)))return '需要弃置另一张刀卡';
 if(d.randomTarget){const selected=b.enemyIndex;const front=b.enemies.findIndex((e,i)=>G.canSelectEnemy(s,i));if(front>=0)G.selectEnemy(s,front);const why=prior.reason(s,index);if(b.enemies[selected]?.hp>0)G.selectEnemy(s,selected);return why;}
 return prior.reason(s,index);
};
H.playCard=(s,index,options={})=>{
 const b=s.battle,turn=b?.turn,id=b?.hand[index],d=def(s,id);
 const result=d?.katanaSet?playKatana(s,index,options,d,id):prior.play(s,index);
 if(result.ok&&s.battle===b&&b.turn===turn&&!b.usingOpeningThunder)b.chainCard=d.effect==='katana_zanshin'?null:id;
 return result;
};
function playKatana(s,index,options,d,id){
 const b=s.battle;
 const why=G.cardReason(s,index);if(why)return no(why);
 let discardIndex=-1;
 if(d.effect==='katana_zanshin'&&!['search','effect'].includes(b.cardAcquisition?.[id])){
  discardIndex=options.discardIndex??b.hand.findIndex((key,i)=>i!==index&&isKatana(s,key));
  if(discardIndex===index||!b.hand[discardIndex]||!isKatana(s,b.hand[discardIndex]))return no('弃牌代价必须选择另一张刀卡');
 }
 const cost=G.cardCost(s,id),relay=b.katanaRelay,selected=b.enemyIndex;
 b.hand.splice(index,1);b.energy-=cost;b.resolving=true;b.resolvingCard=id;b.cancelHits=false;b.nextDiscount=null;b.katanaRelay=false;
 const opening=b.usingOpeningThunder?b.openingThunderCount:0;
 const mode=d.schoolId?schools.targetMode(b,d):null;
 const water=d.effect==='katana_combo'?flow(s):null;
 const form=d.effect==='katana_basic'?(b.formIndex=(b.formIndex||0)%5+1):undefined;
 (b.events??=[]).push({type:'card-start',id:d.origin||id,instanceId:id,name:d.name,form,triple:water?.triple,art:d.art||null,presentation:true,targetSide:mode?(mode==='self'?'self':'enemy'):G.skillEffects.side(d),targetMode:mode==='self'?'single':mode||G.targeting.mode(d),targets:mode==='all'?b.enemies.filter(e=>e.hp>0).map(e=>e.instanceId):mode==='self'?[]:[b.enemies[b.enemyIndex]?.instanceId].filter(Boolean),cost,automatic:!!opening,...(opening?{openingCount:opening,consumedInstances:[id,...b.openingThunderDiscards],activation:'迅雷 · 起手'+opening+'张 · '+(opening===3?'本回合刀卡−1费':opening===2?'两次刀卡连携减费':'下一张刀卡−1费')} :{}),turn:b.turn});
 let dealt=0,variant=d.name;
 try{
  // Other opening copies go straight to the graveyard: no activation, cost, hit or mastery.
  if(opening)for(const extra of b.openingThunderDiscards){const at=b.hand.indexOf(extra);if(at<0)continue;b.hand.splice(at,1);b.discard.push(extra);b.events.push({type:'card-discarded',id:origin(s,extra),instanceId:extra,reason:'opening-thunder',turn:b.turn});G.trigger?.(s,'discard',{card:def(s,extra)});}
  if(discardIndex>=0){const at=discardIndex-(discardIndex>index?1:0);const discarded=b.hand.splice(at,1)[0];b.discard.push(discarded);G.trigger?.(s,'discard',{card:def(s,discarded)});}
  if(d.effect==='katana_basic'||d.effect==='katana_thunder')dealt=damage(s,d,d.mult);
  else if(d.effect==='katana_combo'){dealt=damage(s,d,water.triple?d.zeroCostMult:d.mult,water.triple?d.zeroCostHits:d.hits);if(water.draw)G.effect(s,{op:'draw',amount:d.zeroCostDraw||1},{card:d});}
  else if(d.effect==='katana_leap'){dealt=damage(s,d,d.mult);if(cost===0)search(s,'katana_zanshin');}
  else if(d.effect==='katana_zanshin'){b.energy+=2;endChain(b);}
  else if(d.effect==='katana_sheathe'){
   const sent=b.hand.splice(0);b.discard.push(...sent);for(const key of sent)G.trigger?.(s,'discard',{card:def(s,key)});
   const found=search(s,'katana_isshin',['draw','discard']);if(found){b.hand.splice(b.hand.indexOf(found),1);const flash=def(s,found),flashArt=b.cardData?.katana_sheathe_isshin?.art||SHEATHE_FLASH_ART;(b.events??=[]).push({type:'card-start',id:flash.origin||found,instanceId:found,name:flash.name,art:flashArt,cost:0,forced:true,activation:'归刃发动 · 一闪',turn:b.turn});stance(s,flash,{source:'katana_sheathe',art:flashArt,attackEffect:b.cardData?.katana_sheathe_isshin?.attackEffect,power:sent.length>=1?2:1,sureDodge:sent.length>=2,forceCrit:sent.length>=3});b.excluded.push(found);b.cardsPlayed=(b.cardsPlayed||0)+1;b.challengeStats.cards++;G.mastery?.(s,'刀');G.trigger?.(s,'card_played',{card:flash,damage:0});(b.events??=[]).push({type:'card-played',id:'katana_isshin',variant:'一闪',cost:0,forced:true,turn:b.turn});b.forcedKatanaLast='katana_isshin';G.log(s,'归刃送墓'+sent.length+'张 · 一闪无视费用使用并除外');}
  }
  else if(d.effect==='katana_isshin')stance(s,d);
  else if(d.effect==='katana_swallow'){
   const living=b.enemies.map((e,i)=>e.hp>0?i:-1).filter(i=>i>=0),target=b.focusId===b.enemies[selected].instanceId?selected:living[Math.floor(G.rng(s)*living.length)];G.selectEnemy(s,target);
   const upgraded=b.enemies[target].damagedOnTurn===b.turn;dealt=damage(s,d,d.mult,d.hits,undefined,{guaranteedHit:true});
   if(upgraded&&!b.cancelHits){variant='大燕反';dealt+=damage(s,{...d,guaranteedHit:false},d.aoeMult,1,'all');}
  }
  else if(d.effect==='katana_retreat'){
   const hits=b.comboHits||0;dealt=damage(s,d,d.mult);
   if((b.comboHits||0)>hits){search(s,'katana_sheathe');G.effect(s,{op:'draw',amount:(b.comboHits||0)>=d.comboDrawThreshold?2:1},{card:d});}
  }
  else if(d.schoolId){dealt=schools.resolve(s,d,damage);if(b.arts)b.arts.last=d.schoolId;}
  for(const effect of d.effects||[])G.effect(s,effect,{card:d,source:'player',damage:dealt});
  if(b.enemies[selected]?.hp>0)G.selectEnemy(s,selected);
  b.discard.push(id);b.previousCard=b.forcedKatanaLast||d.origin||id;delete b.forcedKatanaLast;b.katanaPlayed=true;
  if(d.nextDiscountAny||relay)b.nextDiscount={types:G.effectiveTypes(s,d),anyRole:true};
  if(d.effect==='katana_thunder'&&b.openingThunderCount===2&&b.usingOpeningThunder)b.katanaRelay=true;
  if(d.effect==='katana_thunder'&&b.openingThunderCount===3&&b.usingOpeningThunder)b.turnKatanaDiscount=1;
  b.cardsPlayed=(b.cardsPlayed||0)+1;b.challengeStats.cards++;b.typesPlayed=[...new Set([...(b.typesPlayed||[]),...G.effectiveTypes(s,d)])];
  G.mastery?.(s,'刀');G.trigger?.(s,'card_played',{card:d,damage:dealt});
  (b.events??=[]).push({type:'card-played',id:d.origin||id,variant,cost,combo:b.comboHits||0,turn:b.turn});G.log(s,variant+' · '+cost+'费'+(dealt?' · '+dealt+'伤害':''));
 }finally{b.resolving=false;}
 return {...G.afterAction(s),damage:dealt};
};
H.startBattle=(s,context)=>{
 migrateDeck(s);const result=prior.start(s,context);if(!result.ok||!s.battle)return result;const b=s.battle;
 b.cardAcquisition={};b.comboHits=0;b.katanaPlayed=false;b.katanaRelay=false;b.turnKatanaDiscount=0;
 // Give physical cards distinct IDs. Hand position and search provenance are per copy.
 for(const zone of ['hand','draw'])b[zone]=b[zone].map(id=>{if(!def(s,id)?.katanaSet&&!def(s,id)?.style&&!def(s,id)?.link)return id;const uid=(!def(s,id)?.katanaSet?'art_instance_':'katana_instance_')+(++b.nextTemporary);b.cardData[uid]={...clone(def(s,id)),id:uid,origin:id};b.cardAcquisition[uid]=zone==='hand'?'draw':'deck';return uid;});
 schools.ensureOpener(s);
 const opening=b.hand.filter(id=>origin(s,id)==='katana_thunder');b.openingThunderCount=opening.length;
 b.openingVisual={eventCount:b.events?.length||0,units:b.enemies.map(e=>{const m=b.monsterData[e.monsterId]||{};return {id:e.instanceId,name:e.name,hp:e.hp,maxhp:e.maxhp,art:m.phases?.normal?.art||m.art};})};
 // Mount the normal battlefield before automatic cards resolve. Headless callers need no UI hook.
 if(opening.length)context.onOpeningReady?.(b);
 if(opening.length){b.openingThunderDiscards=opening.slice(1);b.usingOpeningThunder=true;try{const r=G.playCard(s,b.hand.indexOf(opening[0]));if(!r.ok)G.log(s,'迅雷自动发动失败：'+r.reason);}finally{b.usingOpeningThunder=false;delete b.openingThunderDiscards;}}
 return result;
};
function discardChoice(s,index){const b=s.battle;return b.hand.map((id,i)=>({id,index:i})).filter(c=>c.index!==index&&isKatana(s,c.id)).sort((a,z)=>value(s,a.id)-value(s,z.id))[0]?.index;}
function value(s,id,index=s.battle.hand.indexOf(id)){const b=s.battle,d=def(s,id),cost=G.cardCost(s,id),living=b.enemies.filter(e=>e.hp>0).length;
 if(d?.style||d?.link)return arsenal.value(s,id,index);
 if(d?.schoolId)return schools.value(s,d);
 if(d?.effect==='katana_basic'&&b.hand.some(key=>def(s,key)?.schoolId))return 4.8;
 const options={katana_basic:2.5,katana_thunder:2.3,katana_combo:flow(s).triple?5:1.2,katana_leap:cost===0?6:1,katana_retreat:4.5,katana_zanshin:b.energy<=1?5:1.6,katana_sheathe:b.hand.length>=3?(living>1?2.8:1):.1,katana_isshin:.05,katana_swallow:b.enemies.some(e=>e.damagedOnTurn===b.turn)?(living>1?4:2):.6};
 return options[d?.effect]??(d?.mult||0);
}
H.autoTurn=(s)=>{if(!s.deck.some(id=>def(s,id)?.katanaSet||def(s,id)?.style||def(s,id)?.link))return prior.auto(s);const b=s.battle;if(!b)return no('尚未开战');const turn=b.turn;
 if(G.actorHP(s)<G.actorMax(s)*.38&&s.potions&&!b.summon)G.potion(s);
 // Bound automated play even with a custom deck that repeatedly recycles free draws.
 let actions=0;
 while(s.battle===b&&b.turn===turn&&!b.isshin&&actions++<100){
  const targets=b.enemies.map((e,i)=>({e,i})).filter(x=>G.canSelectEnemy(s,x.i)).sort((a,z)=>a.e.hp-z.e.hp);if(targets.length)G.selectEnemy(s,targets[0].i);
  const checkMarks=b.hand.some(id=>def(s,id)?.schoolId==='lotus'||['relay','briar','falcon'].includes(def(s,id)?.style));
  let best;
  for(const {i} of checkMarks?targets:targets.slice(0,1)){
   G.selectEnemy(s,i);
   for(const [index,id] of b.hand.entries()){
    if(G.cardReason(s,index))continue;
    const score=value(s,id,index);
    if(score>0&&(!best||score>best.score))best={score,index,target:i};
   }
  }
  if(!best)break;
  G.selectEnemy(s,best.target);
  const r=G.playCard(s,best.index,{discardIndex:discardChoice(s,best.index)});if(!r.ok)break;
 }
 if(s.battle===b&&b.turn===turn)return G.endTurn(s);return yes();
};
H.dispatch=(s,a)=>{
 if(a.type==='play')return G.playCard(s,a.index,{discardIndex:a.discardIndex});
 if(a.type==='weaponDeck')return arsenal.edit(s,a);
 if(a.type==='katanaPreset')return schools.equip(s,a.key);
 if(a.type==='autoBuild'&&!s.battle&&s.deck.some(id=>def(s,id)?.schoolId||def(s,id)?.style||def(s,id)?.link)){
  const deck=s.deck.slice(),result=prior.dispatch(s,a);
  s.deck=deck;
  return result;
 }
 return prior.dispatch(s,a);
};
G.katana={schools,endChain,flow,stanceText,turnStart,onDamage,enemyAction,enemyAttack,migrateDeck,origin,search,value,discardChoice};
return G;
});
