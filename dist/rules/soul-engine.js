(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=require('./complete-combat.js')(api,require('./combat-rules.js'));else root.SoulGame=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION=2;
const hooks={};
// Battle definitions are independent JSON snapshots of the catalogue. A monster
// the rules never read can stay in its original JSON; once exposed to gameplay,
// its object and any nested references are live and must be serialized afresh.
const snapshotGetters=new WeakMap(),snapshotBooks=new WeakMap();
function snapshotMonsters(source){
 const book={},counts={cold:0};snapshotBooks.set(book,counts);
 for(const id of Object.keys(source)){
  const text=JSON.stringify(source[id]);if(text===undefined)continue;
  const set=value=>{Object.defineProperty(book,id,{value,writable:true,configurable:true,enumerable:true});counts.cold--;};
  const get=()=>{const value=JSON.parse(text);set(value);return value;};
  snapshotGetters.set(get,text);counts.cold++;
  Object.defineProperty(book,id,{get,set,configurable:true,enumerable:true});
 }
 return book;
}
function coldMonsters(book){return snapshotBooks.get(book)?.cold>0;}
function monsterSnapshotText(book){
 if(!coldMonsters(book))return JSON.stringify(book);
 const parts=[];
 for(const id of Object.keys(book)){
  const get=Object.getOwnPropertyDescriptor(book,id).get,raw=get&&snapshotGetters.get(get);
  if(raw!==undefined)parts.push(JSON.stringify(id)+':'+raw);
  else{
   // Native key context also preserves omissions and any custom toJSON(key).
   const field=JSON.stringify({[id]:book[id]}).slice(1,-1);
   if(field)parts.push(field);
  }
 }
 return '{'+parts.join(',')+'}';
}
hooks.stringifyColdMonsters=book=>coldMonsters(book)?monsterSnapshotText(book):undefined;
const Rules=typeof module==='object'&&module.exports?require('./combat-rules.js'):globalThis.EclipseCombat;
const EquipmentDesigns=typeof module==='object'&&module.exports?require('./equipment-designs.js'):globalThis.EclipseEquipment;
if(typeof module==='object'&&module.exports)require('./demo-content.js');
let CONTENT=globalThis.EclipseDemoContent;

const gearCapacity=480;
const BALANCE={normalHP:1,eliteHP:1.65,bossHP:4.7,hiddenHP:6.7,enemyDamage:1,bossDamage:1.56,hiddenDamage:1.85,soulNew:.30,soulRepeat:.18,gearDrop:.22,openingHand:5,maxRed:30};
const BOSS_RULES={rageMax:100,ragePerTurn:25,rageFromDamage:50,burstTurns:3,downTurns:2,breakHP:.20,burstAttack:1.25,brokenAttack:.85,brokenDefense:.5};
const ZONE_LEVELS=[1,7,13,19,25,31,37,43,49];
const SLOT_NAMES={weapon:'武器',offhand:'副手',head:'头饰',armor:'护甲',boots:'靴子',accessory:'饰品'};
const REGION_KEYS=['key_moon','key_leap','key_archive','key_dance','key_dive','key_wing','key_time','key_crown','key_eclipse'];
const REGION_NAMES=['月影通行','凌空踏步','古书辨识','共鸣舞步','水下呼吸','浮游之翼','时轮校准','王冠烙印','月蚀终印'];
const gray={mind:{id:'mind',name:'灵识扩张',type:'gray',max:9,desc:'旧版收藏记录；当前Demo不应用手牌上限效果。'}};
const REGION_MARKS=Object.fromEntries(REGION_KEYS.map((id,z)=>[id,{id,name:REGION_NAMES[z],desc:z<8?'永久解锁对应区域，不占灰卡槽。':'终层领主的永久通关印记。'}]));
function grantRegionMark(s,id){const mark=REGION_MARKS[id];if(!mark)return fail('未知区域印记');s.regionMarks??={};const added=!s.regionMarks[id];s.regionMarks[id]=true;if(added)log(s,'获得区域印记「'+mark.name+'」');return ok({awarded:added});}
function hasRegionMark(s,id){return !!s.regionMarks?.[id];}
const THEMES=[
 ['灰棺食尸鬼','缎翼蝠','石甲亡骸','荆棺守门人','绯牙','骨盾','缎翼使魔'],
 ['锈刃流刑者','幽蓝游魂','铁链侍卫','断桥刽子手','回廊穿刺','幽影架势','灯灵'],
 ['烛火信徒','圣烛飞蛾','钟鸣石像','无声主教','烛焰','祷告护盾','圣烛使魔'],
 ['噬页魔','墨羽鸦','书铠魔像','禁典司书','墨刃','回响页','墨鸦'],
 ['血舞人偶','魅影蝶','绸甲骑士','断弦舞后','双月连斩','绯幕','月蝶'],
 ['沉水猎手','水母灯灵','渊壳巨螯','沉钟之王','潮刃','冰壁','渊灯'],
 ['荆藤猎手','风铃精灵','木铠守望','失翼园丁','风切','根脉复苏','风铃'],
 ['发条剑士','秒针蜂','齿轮卫士','逆时钟匠','时轮斩','凝时','秒针蜂王'],
 ['蚀月近卫','白夜剑灵','王冠铁卫','无月君王','蚀月拔刀','银绫结界','白夜剑灵']
];
const RED={basic:{id:'basic',name:'普通攻击',type:'red',cost:1,mult:1,tags:['attack'],desc:'造成100%攻击伤害。初始牌组全部是此牌。'}};
const BLUE={},YELLOW={};
for(let z=0;z<9;z++){
 const element=['dark','physical','fire','dark','physical','ice','wind','physical','light'][z];
 RED['strike_'+z]={id:'strike_'+z,name:THEMES[z][4],type:'red',cost:z===4?2:1,mult:z===4?2.65:1.42+z*.015,tags:['attack',element],effect:z===0?'bleed':z===3?'draw':z===7?'slow':'',element,desc:z===0?'造成142%攻击伤害，并施加2回合流血。':z===3?'攻击后抽1张牌。':z===7?'攻击并削弱敌方下次攻击。':'以怪物的魂力发动强化攻击。'};
 RED['ward_'+z]={id:'ward_'+z,name:THEMES[z][5],type:'red',cost:1,mult:z===6?0:.65,tags:['defense',element],effect:z===6?'heal':'guard',element,desc:z===6?'恢复少量生命，并获得护盾。':'造成65%攻击伤害并获得护盾。'};
 BLUE['familiar_'+z]={id:'familiar_'+z,name:THEMES[z][6],type:'blue',max:9,cost:1,condition:z%3===0?'twoAttack':z%3===1?'attackDefense':'threeAttack',desc:z%3===0?'手中至少2张攻击牌即可召唤。':z%3===1?'手中同时有攻击牌和防御牌即可召唤。':'手中至少3张攻击牌即可召唤。',mult:.32+z*.008,element};
 const stat=['def','atk','maxhp',null,'crit','def','luck','summon','atk'][z];
 if(stat)YELLOW['passive_'+z]={id:'passive_'+z,name:['骸骨坚韧','锈刃之力','烛心生命',null,'舞者直觉','深渊硬壳','园林幸运','机巧共鸣','王卫武艺'][z],type:'yellow',max:9,stat,value:{def:.5,atk:.7,maxhp:9,crit:.006,luck:.007,summon:.025}[stat],desc:'同名最多叠加9层；装备后按拥有层数生效。'};
}
const SOULS={...RED,...BLUE,...YELLOW,...gray};
const MONSTERS={};
for(let z=0;z<9;z++){
 for(let i=0;i<3;i++)MONSTERS[`mob_${z}_${i}`]={id:`mob_${z}_${i}`,name:THEMES[z][i],zone:z,family:i,drop:i===0?'strike_'+z:i===1?'familiar_'+z:'passive_'+z,weakness:['light','fire','ice'][i],resist:['dark','wind','physical'][i],pattern:i===2?['attack','guard','attack']:i===1?['attack','charge','heavy']:['attack','attack','charge','heavy']};
 MONSTERS['lord_'+z]={id:'lord_'+z,name:THEMES[z][3],zone:z,bossRules:{...BOSS_RULES},family:0,drop:'ward_'+z,weakness:['light','ice','dark'][z%3],resist:['dark','fire','physical'][z%3],pattern:['attack','charge','heavy','attack','sweep']};
 for(let j=0;j<3;j++)MONSTERS[`secret_${z}_${j}`]={id:`secret_${z}_${j}`,name:['秘王·','镜影·','遗忘者·'][j]+THEMES[z][3],zone:z,bossRules:{...BOSS_RULES},family:j,drop:j===0?'ward_'+z:j===1?'familiar_'+z:'passive_'+z,weakness:['light','fire','ice'][j],resist:['dark','wind','physical'][j],pattern:['attack','charge','heavy','sweep','guard']};
}
// First-area art identities reuse the existing three combat archetypes.
const CORRIDOR_ENCOUNTERS=[["mob_0_0","CC-002","烬灯蛇妖",0],["corridor_cc003","CC-003","裂瓷迎宾偶",2],["corridor_cc004","CC-004","壁毯织蛛妖",0],["corridor_cc005","CC-005","镜面魅魇",2],["mob_0_1","CC-006","墓铃夜鸦",1],["corridor_cc007","CC-007","门缝夜蛾",1],["mob_0_2","CC-008","残翼石像鬼",2],["corridor_cc009","CC-009","铁颚巡犬",0],["corridor_cc010","CC-010","月棘妖精弓手·莉薇亚",0],["corridor_ch3007","CH3-007","唱骨共鸣姬",1]];
for(const [id,artId,name,family] of CORRIDOR_ENCOUNTERS){const base=MONSTERS[`mob_0_${family}`];MONSTERS[id]={...base,id,name,family,artId,art:`assets/monsters/castle-corridor/${artId}.webp`};}
Object.assign(MONSTERS.lord_0,{name:'血棺魔铠·缄月夫人',artId:'CC-B01',art:'assets/monsters/castle-corridor/CC-B01-normal.webp',phases:{normal:{name:'常态',art:'assets/monsters/castle-corridor/CC-B01-normal.webp',desc:'普通行动逐步积蓄爆气；气槽涨满后进入限时爆发。'},burst:{name:'爆发',art:'assets/monsters/castle-corridor/CC-B01-burst.webp',desc:'限时爆发；对Boss造成生命伤害可削减爆气槽，打空即可爆甲倒地。'},broken:{name:'爆甲',art:'assets/monsters/castle-corridor/CC-B01-broken.webp',desc:'爆甲后永久保留此图；本场攻击降低15%、防御降低50%，倒地结束后恢复普通行动。'}}});
BLUE.familiar_0.name="墓铃夜鸦";
// complete-combat.js installs the catalogue once, after the rule hooks are in place.
function rng(s){s.rng=(Math.imul(s.rng>>>0,1664525)+1013904223)>>>0;return s.rng/4294967296;}
function log(s,message){s.logs.unshift(message);s.logs=s.logs.slice(0,90);}
function fail(reason){return {ok:false,reason};}
function ok(extra={}){return {ok:true,...extra};}
function xpStep(l){return Math.round(45+18*l+6*l*l);}
function xpThreshold(l){let sum=0;for(let n=1;n<l;n++)sum+=xpStep(n);return sum;}
function addSoul(s,id,amount=1){if(!Number.isInteger(amount)||amount<1)return fail('无效魂数量');if(REGION_MARKS[id])return grantRegionMark(s,id);const d=SOULS[id];if(!d)return fail('未知的魂');if(hooks.chapterCardAllowed?.(s,d)===false)return fail('外墙尚未解锁换武');const book=s.souls[d.type],old=book[id]||0;const cap=d.max??99;book[id]=Math.min(cap,old+amount);const overflow=Math.max(0,old+amount-cap);if(overflow&&d.type!=='gray'){s.materials+=overflow;log(s,`${d.name}溢出${overflow}份，转为魂晶。`);}if(old<cap)log(s,`✦ 获得${{red:'红',blue:'蓝',yellow:'黄',gray:'灰'}[d.type]}魂「${d.name}」×${Math.min(amount,cap-old)}`);if(old<cap)hooks.cardAcquired?.(s,d,Math.min(amount,cap-old),old,d.type==='gray'?book[id]:undefined);syncStats(s);return ok();}
// Keep campaign IDs. Only enemy and loot tiers are shared between districts.
function areaTier(zone){return zone===12?5:zone===11||zone===10?2:zone===9?1:zone;}
function gearTemplate(zone,slot,type='刀'){return EquipmentDesigns.template(CONTENT,areaTier(zone),slot,type);}
function gearAppearance(g){return EquipmentDesigns.appearance(CONTENT,g);}
function weaponPool(s){
 if(!s.zone)return ['刀'];
 const owned=s.weaponTypesOwned||['刀'],data=CONTENT.arsenal;
 if(!data?.route)return owned;
 // Earlier journeys can already own the cards without ever finding the equipment.
 const prior=data.route.filter((type,i)=>i&&!owned.includes(type)&&s.souls.red[data.bases[EquipmentDesigns.weapons[type]]]&&
  Object.keys(s.visited).some(k=>k.startsWith(i+':')&&s.visited[k]));
 return owned.concat(prior).filter(type=>!hooks.friendshipLock?.(s,type));
}
function makeGear(s,zone,slot,quality,weaponType,designId){
 zone=areaTier(zone);
 if(zone===0&&slot==='weapon'&&(CONTENT.equipment[designId]?.weaponType||weaponType||'刀')!=='刀')return null;
 if(slot==='weapon'&&zone>0&&!designId&&!weaponType){
  const types=weaponPool(s);
  if(types.length>1)weaponType=types[Math.floor(rng(s)*types.length)];
 }
 if(!designId&&!EquipmentDesigns.candidates(CONTENT,Math.max(0,Math.min(8,zone)),slot,weaponType||'刀').length)return null;const q=quality|| (rng(s)<.08?'epic':rng(s)<.28?'rare':rng(s)<.55?'uncommon':'common');const f={common:1,uncommon:1.14,rare:1.28,epic:1.42}[q];const tier=Math.max(0,Math.min(8,zone));const stats={};
 if(slot==='weapon'){stats.atk=Math.round((5+tier*3.8)*f);stats.crit=q==='epic'?.025:0;}
 if(slot==='offhand'){stats.def=Math.round((2+tier*1.2)*f);stats.block=.06+tier*.002;}
 if(slot==='head'){stats.maxhp=Math.round((10+tier*5)*f);}
 if(slot==='armor'){stats.def=Math.round((3+tier*2)*f);stats.maxhp=Math.round((20+tier*10)*f);}
 if(slot==='boots'){stats.def=Math.round((1+tier*.5)*f);stats.dodge=.025+tier*.002;}
 if(slot==='accessory'){const kind=Math.floor(rng(s)*3);stats[kind===0?'card':kind===1?'summon':'luck']=kind===0?.035+tier*.005:kind===1?.08+tier*.01:.02+tier*.002;stats.maxhp=8+tier*5;}
 if(q==='rare'||q==='epic')stats.maxhp=(stats.maxhp||0)+10+tier*4;
 const type=slot==='weapon'?(weaponType||'刀'):null;
 let template=designId&&CONTENT.equipment[designId];
 // A registered design is selected directly, including fixed rewards outside the drop pool.
 if(!template||template.id!==designId){
  let pool=EquipmentDesigns.candidates(CONTENT,tier,slot,type||'刀');
  if(slot==='weapon'&&s.campaignMode==='challenge'&&hooks.friendshipDrop)pool=pool.filter(t=>hooks.friendshipDrop(s,t));
  if(!designId)template=pool.length>1?pool[Math.floor(rng(s)*pool.length)]:pool[0];
 }
 if(tier===0&&template){for(const k of Object.keys(stats))delete stats[k];for(const [k,v]of Object.entries(template.stats))stats[k]=['crit','block','dodge','card','summon','luck'].includes(k)?v:Math.round(v*f);}
 if(template?.collection==='independent'){for(const k of Object.keys(stats))delete stats[k];for(const [k,v]of Object.entries(template.stats))stats[k]=['crit','block','dodge','card','summon','luck'].includes(k)?v:Math.round(v*f*(1+Math.max(0,tier-template.minTier)*.08));if(q==='rare'||q==='epic')stats.maxhp=(stats.maxhp||0)+10+tier*4;}
 const g={uid:'gear_'+s.nextItemId++,slot,quality:q,tier,levelRequired:Math.max(1,ZONE_LEVELS[tier]-3),upgrade:0,stats,name:['旧城','锈银','圣烛','秘典','绯舞','沉渊','风铃','时轮','白夜'][tier]+{weapon:'长刃',offhand:'圆盾',head:'冠饰',armor:'战衣',boots:'长靴',accessory:'护符'}[slot]};if(template){g.name=template.name;g.weaponType=template.weaponType;g.templateId=template.id;g.art=template.art;g.setId=template.setId;g.setName=template.setName;g.collection=template.collection;if(tier===0||template.collection==='independent')g.levelRequired=template.levelRequired;}
 if(g.weaponType&&g.weaponType!=='刀')g.levelRequired=EquipmentDesigns.weaponLevel(tier);
 return g;}
function gearStats(g){return Object.fromEntries(Object.entries(g.stats).filter(([key])=>key!=='mp'&&key!=='maxmp').map(([k,v])=>[k,['crit','dodge','block','card','summon','luck'].includes(k)?v:Math.round(v*(1+g.upgrade*.08)+(['atk','def'].includes(k)?g.upgrade*.5:0))]));}
function base_syncStats(s){const previous=s.maxhp;delete s.mp;delete s.maxmp;for(const item of s.items||[]){delete item.stats?.mp;delete item.stats?.maxmp;}if(s.souls?.yellow)delete s.souls.yellow.passive_3;if(s.souls?.gray)delete s.souls.gray.flow;s.yellowSlots=(s.yellowSlots||[]).filter(id=>id!=='passive_3');const st={maxhp:200+(s.lv-1)*28,atk:14+(s.lv-1)*2.4,def:4+(s.lv-1)*.8,crit:.04,dodge:.02,block:0,card:0,summon:0,luck:0};
 for(const uid of Object.values(s.equipment||{})){const g=s.items?.find(g=>g.uid===uid);if(!g)continue;for(const [k,v]of Object.entries(gearStats(g))){st[k]=(st[k]||0)+v;}}
 for(const id of s.yellowSlots||[]){const d=YELLOW[id];if(d)st[d.stat]=(st[d.stat]||0)+d.value*Math.min(9,s.souls.yellow[id]||0);}
 for(const k of ['maxhp','atk','def'])st[k]=Math.round(st[k]);st.crit=Math.min(.35,st.crit);st.dodge=Math.min(.3,st.dodge);st.block=Math.min(.35,st.block);
 Object.assign(s,st);s.handSize=5;s.energyMax=3;
 if(Number.isFinite(s.hp))s.hp=Math.min(s.hp,s.maxhp);return st;}
function base_newGame(seed=782347){const s={mapVersion:5,combatVersion:VERSION,zone:0,node:0,lv:1,xp:0,hp:200,atk:14,def:4,maxhp:200,gold:30,potions:3,materials:0,relics:[],cleared:{},visited:{'0:0':true},bosses:{},battle:null,logs:['攻击升温，排热保留当前热量。换武延续连段，交出回合后散热。'],rng:seed>>>0,nextItemId:1,souls:{red:{},blue:{},yellow:{},gray:{}},deck:[...CONTENT.starterDeck],blueSlots:[],yellowSlots:[],items:[],equipment:{},bestiary:{},metrics:{kills:0,deaths:0,turns:0,souls:0,gear:0},pity:{soul:0,gear:0},roomWins:{},safe:true};
 for(const id of CONTENT.starterDeck)s.souls.red[id]=(s.souls.red[id]||0)+1;
 s.graySlots=[];s.grayUnlockedSlots=0;
 for(const slot of ['armor']){const g=makeGear(s,0,slot,'common',undefined,'corridor_'+slot);s.items.push(g);s.equipment[slot]=g.uid;}syncStats(s);s.hp=s.maxhp;return s;}
function base_migrate(old){if(old?.combatVersion===VERSION){
 // The outer migration has normalized the saved JSON into a private tree. Wrap
 // it here, before fixes or combat can retain a reference to any definition.
 const b=old.battle,m=b?.monsterData;
 if(old.campaignMode!=='challenge'&&m&&typeof m==='object'&&!Array.isArray(m))b.monsterData=snapshotMonsters(m);
 syncStats(old);ensureBossState(old);return old;}const s=newGame(old?.rng??782347);if(!old)return s;
 const source=old.battle&&old.checkpoint?old.checkpoint:old;
 for(const k of ['zone','node','lv','xp','hp','visited','cleared','bosses','relics','logs','gold','potions','mapVersion','items','equipment','bestiary','metrics','materials','roomWins','regionMarks'])if(source[k]!==undefined)s[k]=JSON.parse(JSON.stringify(source[k]));
 s.legacyDeck=source.deck||[];s.legacyCombatVersion=source.combatVersion||1;
 for(const type of ['red','blue','yellow','gray'])Object.assign(s.souls[type],source.souls?.[type]||{});
 for(const [id,c]of Object.entries(CONTENT.cards))s.souls.red[id]=Math.max(s.souls.red[id]||0,CONTENT.starterDeck.filter(k=>k===id).length);
 s.deck=[...CONTENT.starterDeck];s.battle=null;s.combatVersion=VERSION;syncStats(s);
 if(source.checkpoint){const cp=migrate(source.checkpoint);delete cp.checkpoint;s.checkpoint=cp;}
 log(s,'已迁移为20张纯刀Demo牌组；旧牌组记录保留，地图、装备与资源保留。');return s;}
function shuffle(s,cards){const a=[...cards];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng(s)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function draw(s,n){const b=s.battle;for(let i=0;i<n;i++){if(!b.draw.length){if(!b.discard.length)break;if(b.arm&&!b.summon){if(!hooks.recycle(s))break;}else{b.draw=shuffle(s,b.discard);b.discard=[];}}const id=b.draw.pop();b.hand.push(id);(b.cardAcquisition??={})[id]='draw';}}
function card(s,id){return s.battle?.cardData?.[id]||RED[id];}
function base_cardCost(s,id){const b=s.battle,d=card(s,id);if(!d)return Infinity;return Rules.cardCost({cards:{[id]:d},nextDiscount:b?.nextDiscount||null},{id});}
function base_applyContent(data){if(!data?.cards||!data?.monsters||!data?.equipment)throw Error('图鉴数据不完整');for(const id of data.retiredKatanaIds||[]){delete RED[id];delete SOULS[id];}CONTENT=Rules.withoutMana(data);for(const [id,c]of Object.entries(CONTENT.cards)){if(c.designStatus){delete RED[id];delete SOULS[id];continue;}RED[id]={...c};SOULS[id]=RED[id];}for(const [id,m]of Object.entries(CONTENT.monsters))Object.assign(MONSTERS[id]??={},{...m,pattern:[...m.pattern],demoStats:{...m},...(m.bossRules?{bossRules:{...m.bossRules}}:{})});return CONTENT.revision;}
function ensureBossState(s){const b=s.battle,d=b&&(b.monsterData?.[b.monsterId]||MONSTERS[b.monsterId]);if(!d?.bossRules)return null;
 if(b.bossMechanicVersion!==2){const oldPhase=b.phase;b.bossMechanicVersion=2;b.armorBroken=oldPhase==='broken';b.bossMode=oldPhase==='burst'?'burst':'normal';b.rage=b.bossMode==='burst'?d.bossRules.rageMax:0;b.burstRemaining=b.bossMode==='burst'?d.bossRules.burstTurns:0;b.downRemaining=0;b.modeStartTurn=b.turn;b.burstCount=b.bossMode==='burst'?1:0;b.breakCount=b.armorBroken?1:0;b.downActions=0;delete b.plannedIntent;delete b.phase;const record=s.bestiary[b.monsterId];if(record){record.phasesSeen??=['normal'];const art=b.armorBroken?'broken':b.bossMode;if(!record.phasesSeen.includes(art))record.phasesSeen.push(art);}}
 return b;
}
function bossPhase(s){const b=s.battle;return b&&(b.monsterData?.[b.monsterId]||MONSTERS[b.monsterId])?.bossRules?(b.bossMode||'normal'):null;}
function bossArtPhase(s,unit,preview){const b=s.battle;if(!b)return 'normal';const e=unit||b,foe=unit||b.enemies?.[b.enemyIndex];
 if(foe?.stage?.artPhase)return foe.stage.artPhase;
 if(foe?.violet)return foe.stage?.id==='phase_2'&&foe.monsterId?.startsWith('secret_0_')?'broken':'charge';
 if(foe?.stage?.form||foe?.shattered&&foe.stage?.hp<=.4)return 'broken';
 return e.armorBroken?'broken':((preview||e.plannedIntent||b.plannedIntent)?.type==='charge')?'charge':e.bossMode==='burst'?'burst':'normal';}
function bossDefense(s){
 const b=s.battle;if(!b)return 0;
 const e=b.enemies?.[b.enemyIndex],rules=(b.monsterData?.[b.monsterId]||MONSTERS[b.monsterId]).bossRules;
 const defense=Math.round(b.def*(1+(e?.stage?.buff.def||0)/100)*(b.armorBroken&&rules?rules.brokenDefense:1));
 return e?.airborne?defense/2:defense;
}
function rememberBossArt(s,phase){const record=s.bestiary[s.battle.monsterId];if(record){record.phasesSeen??=['normal'];if(!record.phasesSeen.includes(phase))record.phasesSeen.push(phase);}}
function enterBossBurst(s){const b=s.battle,r=(b.monsterData?.[b.monsterId]||MONSTERS[b.monsterId]).bossRules;b.bossMode='burst';b.rage=r.rageMax;b.burstRemaining=r.burstTurns;b.downRemaining=0;b.modeStartTurn=b.turn+1;b.enemyBlock=0;b.burstCount++;delete b.plannedIntent;rememberBossArt(s,bossArtPhase(s));log(s,`◆ ${b.name}爆气槽已满，进入爆发！持续${r.burstTurns}回合；攻击削减爆气槽，打空可使其爆甲倒地。`);}
function breakBossArmor(s){const b=s.battle,r=(b.monsterData?.[b.monsterId]||MONSTERS[b.monsterId]).bossRules,first=!b.armorBroken;b.bossMode='down';b.rage=0;b.burstRemaining=0;b.downRemaining=r.downTurns;b.modeStartTurn=b.turn+1;b.armorBroken=true;b.enemyBlock=0;b.breakCount++;delete b.plannedIntent;rememberBossArt(s,'broken');log(s,`◆ ${b.name}${first?'爆甲':'再次失衡'}倒地！中断当前招式，并停止行动${r.downTurns}个完整回合。${first?'本场永久攻击−'+Math.round((1-r.brokenAttack)*100)+'%、防御−'+Math.round((1-r.brokenDefense)*100)+'%；爆甲图保留。':'永久削弱不重复叠加。'}`);}
function recoverBoss(s,reason){const b=s.battle;b.bossMode='normal';b.rage=0;b.burstRemaining=0;b.downRemaining=0;b.modeStartTurn=b.turn+1;delete b.plannedIntent;log(s,`◆ ${b.name}${reason}，恢复普通行动。${b.armorBroken?'爆甲外观及永久削弱继续保留。':'重新开始积蓄爆气。'}`);}
function bossAfterDamage(s,damage){const b=ensureBossState(s);if(!b||b.hp<=0||damage<=0||b.enemies?.[b.enemyIndex]?.stage?.form==='dying')return;const r=(b.monsterData?.[b.monsterId]||MONSTERS[b.monsterId]).bossRules;if(b.bossMode==='normal'){b.rage=Math.min(r.rageMax,b.rage+damage/b.maxhp*r.rageFromDamage);}else if(b.bossMode==='burst'){b.rage=Math.max(0,b.rage-damage/(b.maxhp*r.breakHP)*r.rageMax);if(b.rage<.000001)breakBossArmor(s);}}
function finishBossAction(s){const b=ensureBossState(s);if(!b||b.bossMode!=='down'&&b.enemies?.[b.enemyIndex]?.stage?.form==='dying')return;const r=(b.monsterData?.[b.monsterId]||MONSTERS[b.monsterId]).bossRules;if(b.bossMode==='down'){b.downActions++;b.downRemaining--;if(b.downRemaining<=0)recoverBoss(s,'倒地结束');}else if(b.bossMode==='burst'){b.burstRemaining--;if(b.burstRemaining<=0)recoverBoss(s,'爆发时间结束');}else{b.rage=Math.min(r.rageMax,b.rage+r.ragePerTurn);if(b.rage>=r.rageMax)enterBossBurst(s);}}
function base_intent(s){const b=s.battle;if(!b)return null;ensureBossState(s);saveEnemy(s);const d=b.monsterData?.[b.monsterId]||(b.monsterData?.[b.monsterId]||MONSTERS[b.monsterId]),phase=bossPhase(s),count=b.actionCount||0;const key=count+':'+phase+':'+b.armorBroken;if(b.plannedIntent?.key===key)return b.plannedIntent;
 const pattern=phase==='burst'?['charge','heavy','sweep']:phase==='down'?['down']:d.pattern,type=pattern[count%pattern.length];const phaseAttack=(b.armorBroken&&d.bossRules?d.bossRules.brokenAttack:1)*(phase==='burst'?d.bossRules.burstAttack:1);
 const skill=d.demoStats?.skills?.[type];const value={key,type,name:{attack:'普通攻击',charge:'蓄力',heavy:'重击',sweep:'连续横扫',guard:'防御姿态',down:'倒地 · 跳过行动'}[type],mult:skill?.power??(type==='heavy'?1.85:type==='sweep'?1.3:type==='charge'||type==='guard'||type==='down'?0:1),range:skill?.range||'unit',targetCell:b.playerCell??1,phase,phaseAttack,enrage:0};b.plannedIntent=value;return value;}
function logEncounter(s,foe){log(s,`⚔ 遭遇${foe.name} Lv.${foe.level}，${foe.maxhp} HP。`);}
function base_startBattle(s,context,cardOverrides,{deferEncounterLog=false}={}){if(s.gameOver)return fail('请先读取存档');if(s.battle)return fail('已在战斗中');const errors=Rules.validateDeck(s.deck,s.souls.red,RED,{max:s.deckMax||30});if(errors.length)return fail(errors.join('；'));const z=context.zone??s.zone,tier=areaTier(z);
 // Store the actual district for credit and checkpoints. Only content scales by tier.
 if(!Number.isInteger(z)||!ZONE_LEVELS[tier])return fail('战斗区域无效');
 syncStats(s);const kind=context.type==='主Boss'?'boss':context.type==='隐藏Boss'?'hidden':context.type==='精英'?'elite':'normal';const index=Math.max(0,Math.floor(context.encounterIndex??context.node??0));const id=context.monsters?.[0]?.id||(kind==='boss'?'lord_'+z:kind==='hidden'?`secret_${z}_${context.secretIndex??0}`:z===0?CORRIDOR_ENCOUNTERS[index%CORRIDOR_ENCOUNTERS.length][0]:`mob_${tier}_${(context.node||0)%3}`);const d=MONSTERS[id],family=d.family;const level=(z===0?context.fieldLevel:undefined)??((context.areaLevel??ZONE_LEVELS[tier])+(kind==='boss'?6:kind==='hidden'?9:kind==='elite'?4:Math.floor((context.depth||0)*3)));const hp=Math.round((90+16*level+.20*level*level)*(kind==='boss'?BALANCE.bossHP:kind==='hidden'?BALANCE.hiddenHP:kind==='elite'?BALANCE.eliteHP:BALANCE.normalHP));
 s.battle={monsterId:id,name:d.name,kind,type:context.type||'战斗',zone:z,node:context.node??s.node,level,hp,maxhp:hp,atk:Math.round((14+3*level)*(kind==='boss'?BALANCE.bossDamage:kind==='hidden'?BALANCE.hiddenDamage:kind==='elite'?1.18:1)*BALANCE.enemyDamage),def:Math.round(2+level*.42+(family===2?level*.15:0)),turn:1,energy:s.energyMax,block:0,hand:[],draw:shuffle(s,s.deck),discard:[],familiar:null,summoned:[],bleed:0,slow:0,enemyBlock:0,potionUsed:false,turns:0,damageDealt:0,damageTaken:0,potionsUsed:0};s.safe=false;bakeBattle(s,d,cardOverrides);draw(s,5);const entry=s.bestiary[id]??={seen:0,kills:0,misses:0};entry.seen++;if(d.bossRules){ensureBossState(s);entry.phasesSeen??=['normal'];intent(s);saveEnemy(s);}if(!deferEncounterLog)logEncounter(s,s.battle);return ok({enemy:s.battle});}

const ENEMY_FIELDS=['monsterId','name','kind','level','hp','maxhp','atk','def','bleed','slow','enemyBlock','bossMechanicVersion','armorBroken','bossMode','rage','burstRemaining','downRemaining','modeStartTurn','burstCount','breakCount','downActions','plannedIntent','actionCount'];
function saveEnemy(s){const b=s.battle;if(!b?.enemies)return;const e=b.enemies[b.enemyIndex];for(const k of ENEMY_FIELDS){if(b[k]===undefined)delete e[k];else e[k]=b[k];}}
function canSelectEnemy(s,index){return !!s.battle?.enemies?.[index]&&s.battle.enemies[index].hp>0;}
function loadEnemy(s,index){const b=s.battle;b.enemyIndex=index;const e=b.enemies[index];for(const k of ENEMY_FIELDS){if(e[k]===undefined)delete b[k];else b[k]=e[k];}}
function selectEnemy(s,index){if(!canSelectEnemy(s,index))return fail('目标已死亡');saveEnemy(s);loadEnemy(s,index);return ok();}
function base_movePlayer(s,cell){const b=s.battle;if(!b)return fail('尚未开战');if(!Number.isInteger(cell)||cell<0||cell>5)return fail('位置越界');if(b.energy<1)return fail('移动需要1费');if(b.playerCell===cell)return fail('已在该位置');if(b.movementBlocked)return fail(b.movementBlocked);b.playerCell=cell;b.energy--;log(s,'银绫移动至'+(Math.floor(cell/3)+1)+'排'+(cell%3+1)+'列 · 1费。');return ok();}


function monsterStats(data,level,kind){
 const scale=1+Math.max(0,level-1)*(data.levelScaling??.12);
 const elite=kind==='elite'?data.elite:null;
 const hp=Math.round(data.hp*scale*(elite?.hp??1))*(data.hpFactor||1);
 return {hp,maxhp:hp,atk:Math.round(data.atk*scale*(elite?.atk??1)),def:Math.round(data.def*scale*(elite?.def??1))};
}
function bakeBattle(s,d,cardOverrides){
 const b=s.battle,m=d.demoStats;
 if(m)Object.assign(b,monsterStats(m,b.level,b.kind));
 // Keep a private battle snapshot, but copy overridden definitions only once.
 // Challenge scales encounter definitions in place. Keep its native eager copy and save path.
 b.cardData=JSON.parse(JSON.stringify(cardOverrides?{...RED,...cardOverrides}:RED));b.monsterData=s.campaignMode==='challenge'?JSON.parse(JSON.stringify(MONSTERS)):snapshotMonsters(MONSTERS);b.catalogRevision=CONTENT.revision;b.enemyIndex=0;b.playerCell=1;b.playerATB=0;b.playerSpeed=CONTENT.settings.playerSpeed;b.previousCard=null;b.nextDiscount=null;
 b.enemyInitialATB=CONTENT.settings.enemyInitialATB??0;
 const base={};for(const k of ENEMY_FIELDS)if(b[k]!==undefined)base[k]=b[k];
 base.speed=m?.speed??85;base.atb=b.enemyInitialATB;base.actionCount=0;b.enemies=[base];
}

function awardXP(s,amount){s.xp+=amount;let levels=0;while(s.lv<99&&s.xp>=xpThreshold(s.lv+1)){s.lv++;levels++;}if(levels){syncStats(s);log(s,`★ 升至 Lv.${s.lv}。`);}return levels;}
function giveGear(s,g){if(!g||s.zone===0&&g.weaponType&&g.weaponType!=='刀'&&!hooks.friendshipHomeGift?.(s,g)||hooks.chapterGearAllowed?.(s,g)===false)return;g=hooks.chapterGear?.(s,g)??g;if(s.items.length>=gearCapacity){s.materials+=2;log(s,'装备仓库已满，掉落转为2份魂晶。');return;}s.items.push(g);s.metrics.gear++;
 // Only a successfully stored instance produces a durable display receipt.
 s.cardRewards??=[];s.nextCardRewardId??=1;
 s.cardRewards.push({receiptId:s.nextCardRewardId++,id:g.uid,kind:'equipment',name:g.name,amount:1,quality:g.quality,slot:g.slot,art:g.art||null,gear:JSON.parse(JSON.stringify(g)),gearStats:gearStats(g)});
 log(s,`获得装备「${g.name}」· ${{common:'普通',uncommon:'精良',rare:'稀有',epic:'史诗'}[g.quality]}`);hooks.gearAcquired?.(s,g,s.cardRewards.at(-1));}
function base_victory(s){const b=s.battle,d=b.monsterData?.[b.monsterId]||(b.monsterData?.[b.monsterId]||MONSTERS[b.monsterId]),first=!s.cleared[`${b.zone}:${b.node}`];const book=s.bestiary[d.id];book.kills++;s.metrics.kills++;s.cleared[`${b.zone}:${b.node}`]=true;s.roomWins[`${b.zone}:${b.node}`]=(s.roomWins[`${b.zone}:${b.node}`]||0)+1;
 for(const other of b.enemies||[]){if(other.monsterId===b.monsterId&&other===b.enemies[b.enemyIndex])continue;const od=MONSTERS[other.monsterId],record=s.bestiary[other.monsterId]??={seen:1,kills:0,misses:0};record.kills++;s.metrics.kills++;s.gold+=5+other.level;if(rng(s)<.3&&SOULS[od.drop])addSoul(s,od.drop);}
 const baseXP=Math.round(18+12*b.level+.65*b.level*b.level);const xp=Math.round(baseXP*(b.kind==='boss'?4:b.kind==='hidden'?8:b.kind==='elite'?1.65:1)*((b.kind==='boss'||b.kind==='hidden')&&!first?.5:1));const gold=Math.round((9+b.level*3)*(b.kind==='boss'?5:b.kind==='hidden'?6:b.kind==='elite'?1.5:1));s.gold+=gold;log(s,`胜利！+${xp} XP，+${gold} G。`);
 const owned=s.souls[SOULS[d.drop].type][d.drop]||0;const chance=Math.min(.65,(owned?BALANCE.soulRepeat:BALANCE.soulNew)+s.luck);const roll=rng(s);const forced=(!owned&&book.misses>=5)||(s.metrics.kills>=4&&s.metrics.souls===0);
 if(roll<chance||forced||b.kind==='boss'&&first){addSoul(s,d.drop);book.misses=0;s.metrics.souls++;}else book.misses++;
 if(b.kind==='boss'){s.bosses[`${b.zone}:${b.node}`]=true;grantRegionMark(s,REGION_KEYS[b.zone]);if(b.zone===0&&!s.relics.includes('月影钥匙'))s.relics.push('月影钥匙');}
 if(b.kind==='hidden'){if(!s.relics.includes('深渊刻印'))s.relics.push('深渊刻印');}

 s.pity.gear++;if(rng(s)<(b.kind==='normal'?BALANCE.gearDrop:.38)||s.pity.gear>=6||b.kind==='boss'||b.kind==='hidden'){const slots=Object.keys(SLOT_NAMES);giveGear(s,makeGear(s,b.zone,b.kind==='boss'&&first?'armor':slots[Math.floor(rng(s)*slots.length)],b.kind==='boss'&&first?'rare':undefined));s.pity.gear=0;}
 if(rng(s)<.20||b.kind!=='normal')s.materials++;if(rng(s)<.10)s.potions++;
 if(b.kind==='boss'&&b.zone===0){s.demoComplete=true;log(s,'☾ 纯刀Demo通关：缄月夫人已击败。可继续探索或去图鉴查看本次使用的数据。');}
 s.lastBattle={outcome:'win',monster:d.name,kind:b.kind,level:b.level,turns:b.turn,damageDealt:b.damageDealt,damageTaken:b.damageTaken,potions:b.potionsUsed,bursts:b.burstCount||0,armorBreaks:b.breakCount||0,downActions:b.downActions||0,hpBeforeLevelUp:s.hp,maxhpBeforeLevelUp:s.maxhp,xp,gold};s.battle=null;s.safe=false;awardXP(s,xp);return ok({victory:true,result:s.lastBattle});}
function base_saveCheckpoint(s){if(s.battle||s.gameOver)return fail('战斗或战败时不能建立存档');if(!s.safe)return fail('请到入口或休息室存档');const {checkpoint,...snapshot}=s;s.checkpoint=JSON.parse(JSON.stringify(snapshot));return ok();}
function base_loadCheckpoint(s){if(!s.checkpoint)return fail('没有可读取的存档');const checkpoint=JSON.parse(JSON.stringify(s.checkpoint));for(const key of Object.keys(s))delete s[key];Object.assign(s,checkpoint,{checkpoint:JSON.parse(JSON.stringify(checkpoint))});s.gameOver=false;log(s,'已读取存档，回到此前的存档状态。');return ok();}
function base_defeat(s){const b=s.battle;s.metrics.deaths++;s.lastBattle={outcome:'loss',monster:b.name,kind:b.kind,level:b.level,turns:b.turn,damageDealt:b.damageDealt,damageTaken:b.damageTaken,potions:b.potionsUsed,xp:0,gold:0};s.battle=null;s.gameOver=true;s.hp=0;log(s,'Game Over · 请读取此前存档。');return ok({defeat:true,result:s.lastBattle});}
function base_damageEnemy(s,raw,element='physical'){const b=s.battle;if(!b)return 0;const d=(b.monsterData?.[b.monsterId]||MONSTERS[b.monsterId]);const affinity=element===d.weakness?1.22:element===d.resist?(b.kind==='boss'||b.kind==='hidden'?.92:.82):1;let damage=Math.max(1,Math.round((raw-bossDefense(s)*.5)*affinity*(.90+rng(s)*.20)));if(rng(s)<s.crit)damage=Math.round(damage*1.5);if(b.bossMode==='down')damage*=2;const blocked=Math.min(b.enemyBlock,damage);b.enemyBlock-=blocked;damage-=blocked;b.hp-=damage;b.damageDealt+=damage;(b.events??=[]).push({type:'damage',source:'player',skillId:b.resolvingCard||'effect',target:b.monsterId,raw,shield:blocked,hp:damage});bossAfterDamage(s,damage);return damage;}
function base_cardReason(s,index){const b=s.battle;if(!b)return '尚未开战';const d=card(s,b.hand[index]);if(!d)return '这张牌不在手中';if(b.energy<cardCost(s,b.hand[index]))return '能量不足';if(d.effect==='cycle_left'&&b.hand.length<2)return '需要另一张手牌用于弃置';if(d.effect==='recover_katana'&&!b.discard.some(id=>card(s,id)?.weaponTypes?.includes('刀')))return '弃牌堆没有可回收的刀卡';if(d.mult&&b.enemies&&!canSelectEnemy(s,b.enemyIndex))return '同列前方单位保护，先选择前排目标';return '';}
function base_playCard(s,index){const reason=cardReason(s,index);if(reason)return fail(reason);const b=s.battle,id=b.hand[index],d=card(s,id),previous=b.previousCard,paid=cardCost(s,id);b.hand.splice(index,1);b.energy-=paid;let dealt=0;
 b.resolvingCard=id;let mult=d.mult;if(d.effect==='counter'&&previous==='guard')mult=d.comboMult??1.45;if(d.effect==='finisher'&&card(s,previous)?.tags?.includes('attack'))mult=d.comboMult??2;
 if(mult)dealt=damageEnemy(s,s.atk*mult*(1+s.card),d.element||'physical');
 if(d.effect==='guard'||d.effect==='heal')b.block+=Math.round(8+s.def*1.1);if(d.effect==='katana_guard')b.block+=Math.round(s.atk*(d.shieldMult??.8));if(d.effect==='heal')s.hp=Math.min(s.maxhp,s.hp+Math.round(s.maxhp*.07));if(d.effect==='bleed')b.bleed=2;if(d.effect==='slow')b.slow=1;if(d.effect==='draw')draw(s,d.drawCount??1);
 if(d.effect==='search_wind'){const i=b.draw.lastIndexOf(d.searchId||'wind');if(i>=0){b.hand.push(b.draw.splice(i,1)[0]);log(s,'探锋：检索《回风斩》加入手牌。');}}
 if(d.effect==='recover_katana'){for(let i=b.discard.length-1;i>=0;i--)if(card(s,b.discard[i])?.weaponTypes?.includes('刀')){b.hand.push(b.discard.splice(i,1)[0]);break;}}
 if(d.effect==='cycle_left'){b.discard.push(b.hand.shift());draw(s,1);}
 b.discard.push(id);b.previousCard=id;b.nextDiscount=d.role==='basic'&&d.rarity==='C'?{types:d.weaponTypes||[]}:null;
 log(s,d.name+' · '+paid+'费'+(dealt?' · '+dealt+'伤害':'')+(b.block?' · 护盾'+b.block:''));
 saveEnemy(s);if(b.hp<=0){const next=b.enemies.findIndex(e=>e.hp>0);if(next>=0){selectEnemy(s,next);log(s,'目标倒下，选择剩余敌人继续行动。');}else return victory(s);}return ok({damage:dealt});}
function base_summonReason(s,id){return '旧版协战蓝魂已停用；Boss角色替换召唤尚未开放。';}
function base_summon(s,id){const reason=summonReason(s,id);if(reason)return fail(reason);const b=s.battle,d=BLUE[id];b.energy-=d.cost;b.familiar=id;b.summoned.push(id);log(s,`蓝魂「${d.name}」被召唤；检查所需手牌但不消耗它们。`);return ok();}
function potion(s){const b=s.battle;if(!s.potions)return fail('治疗药剂不足');if(b?.potionUsed)return fail('本回合已用药');s.potions--;const cfg=(b?.itemData||CONTENT.items||globalThis.EclipseItemDefaults||{}).healing_potion||{ratio:.45};const heal=Math.round(s.maxhp*(cfg.ratio||0)+(cfg.amount||0));s.hp=Math.min(s.maxhp,s.hp+heal);if(b){b.potionUsed=true;b.potionsUsed++;}log(s,`治疗药剂恢复${heal} HP。`);return ok();}
function base_endTurn(s){const b=s.battle;if(!b)return fail('尚未开战');b.discard.push(...b.hand);b.hand=[];b.energy=0;b.nextDiscount=null;b.previousCard=null;saveEnemy(s);const selected=b.enemyIndex;
 while(s.battle){const actors=[{player:true,speed:b.playerSpeed||100,atb:b.playerATB},...b.enemies.map((e,index)=>({index,speed:e.speed*((e.bossMode==='burst')?(MONSTERS[e.monsterId].bossRules?.burstSpeed||1):1),atb:e.atb,cells:e.cells})).filter(a=>b.enemies[a.index].hp>0)];
  let ready=actors.filter(a=>a.atb>=1000);if(!ready.length){const dt=Math.min(...actors.filter(a=>a.speed>0).map(a=>(1000-a.atb)/a.speed));if(!Number.isFinite(dt))return fail('没有可继续的行动');b.playerATB+=(b.playerSpeed||100)*dt;for(const a of actors.filter(a=>!a.player))b.enemies[a.index].atb+=a.speed*dt;for(const a of actors){const val=a.player?b.playerATB:b.enemies[a.index].atb;if(Math.abs(val-1000)<1e-7){if(a.player)b.playerATB=1000;else b.enemies[a.index].atb=1000;}}continue;}
  ready.sort((a,c)=>c.speed-a.speed||(a.player?-1:c.player?1:Math.min(...a.cells)-Math.min(...c.cells)));const actor=ready[0];if(actor.player){b.playerATB-=1000;break;}
  const e=b.enemies[actor.index];e.atb-=1000;selectEnemy(s,actor.index);const next=intent(s);log(s,'[意图] '+b.name+' · '+next.name+' · 行动值'+Math.round(e.atb));
  if(b.bleed){const damage=Math.round(s.atk*.2);b.hp-=damage;b.damageDealt+=damage;b.bleed--;bossAfterDamage(s,damage);if(b.hp<=0){saveEnemy(s);if(!b.enemies.some(e=>e.hp>0))return victory(s);continue;}}
  if(next.type==='down')log(s,b.name+'倒地，本次行动跳过。');else if(next.type==='guard'){b.enemyBlock=Math.round(b.maxhp*.06);log(s,b.name+'进入防御姿态。');}else if(next.type==='charge')log(s,b.name+'正在蓄力。');else{
   const inRange=next.range==='unit'||next.range==='column'&&b.playerCell%3===next.targetCell%3||next.range==='row'&&Math.floor(b.playerCell/3)===Math.floor(next.targetCell/3);
   let damage=inRange?Math.max(1,Math.round((b.atk*next.mult*(next.phaseAttack||1)*(b.slow?.8:1)-s.def*.75)*(.88+rng(s)*.24))):0;
   if(inRange&&rng(s)<s.dodge){damage=0;log(s,'银绫闪避了攻击。');}else if(inRange&&rng(s)<s.block){damage=Math.round(damage*.55);log(s,'格挡成功。');}
   const absorbed=Math.min(b.block,damage);b.block-=absorbed;damage-=absorbed;s.hp-=damage;b.damageTaken+=damage;log(s,b.name+' · '+next.name+'：'+(inRange?damage+'伤害'+(absorbed?'，护盾吸收'+absorbed:''):'范围落空'));
  }
  b.actionCount=(b.actionCount||0)+1;b.slow=0;delete b.plannedIntent;s.metrics.turns++;if(s.hp<=0)return defeat(s);finishBossAction(s);intent(s);saveEnemy(s);
 }
 if(!s.battle)return ok();const alive=b.enemies[selected]?.hp>0?selected:b.enemies.findIndex(e=>e.hp>0);selectEnemy(s,alive);b.turn++;b.energy=3;b.block=0;b.potionUsed=false;draw(s,5);return ok();}
function rest(s){if(s.battle)return fail('战斗中不能休息');if(!s.safe)return fail('需在入口或休息室休息');syncStats(s);s.hp=s.maxhp;log(s,'营地休息，生命恢复。');return ok();}
function base_setDeck(s,id,delta){if(s.battle)return fail('战斗中不可修改牌组');const d=RED[id];if(!d)return fail('未知战斗卡');if(![-1,1].includes(delta))return fail('无效数量');const count=s.deck.filter(c=>c===id).length;const sameName=s.deck.filter(c=>RED[c]?.name===d.name).length;if(delta>0){if(s.deck.length>=30)return fail('普通牌组最多30张');if(sameName>=Rules.deckCopyLimit(d))return fail('同名卡跨稀有度合计最多'+Rules.deckCopyLimit(d)+'张');if(count>=(s.souls.red[id]||0))return fail('拥有副本不足');s.deck.push(id);}else{if(s.deck.length<=20)return fail('牌组至少保留20张');const i=s.deck.indexOf(id);if(i<0)return fail('牌组中没有这张牌');s.deck.splice(i,1);}return ok();}
function toggleSoul(s,id){if(s.battle)return fail('战斗中不可调整魂槽');const d=SOULS[id];if(!d||!s.souls[d.type][id])return fail('尚未获得');const slots=d.type==='blue'?s.blueSlots:d.type==='yellow'?s.yellowSlots:null;if(!slots)return fail('该魂不使用此槽位');const i=slots.indexOf(id);if(i>=0)slots.splice(i,1);else{if(slots.length>=(d.type==='blue'?2:3))return fail('魂槽已满，请先卸下其他魂');slots.push(id);}syncStats(s);return ok();}
function equip(s,uid){if(s.battle)return fail('战斗中不可更换装备');const g=s.items.find(g=>g.uid===uid);if(!g)return fail('装备不存在');if(hooks.chapterGearAllowed?.(s,g)===false)return fail(hooks.friendshipLock?.(s,g.weaponType)||'外墙仅限太刀');if(s.lv<g.levelRequired)return fail('等级不足');s.equipment[g.slot]=uid;syncStats(s);return ok();}
function unequip(s,slot){if(s.battle)return fail('战斗中不可更换装备');if(!SLOT_NAMES[slot])return fail('未知装备位置');if(slot==='weapon'&&hooks.chapterGearAllowed?.(s,{slot})===false)return fail('外墙必须装备太刀');delete s.equipment[slot];syncStats(s);return ok();}
function upgrade(s,uid){if(s.battle||!s.safe)return fail('需在入口或休息室强化');const g=s.items.find(g=>g.uid===uid);if(!g)return fail('装备不存在');if(g.upgrade>=5)return fail('强化已达+5');const gold=30*(g.tier+1)*(g.upgrade+1),materials=1+Math.floor(g.upgrade/2);if(s.gold<gold||s.materials<materials)return fail(`需要${gold} G与${materials}份魂晶`);s.gold-=gold;s.materials-=materials;g.upgrade++;syncStats(s);log(s,`${g.name}强化至+${g.upgrade}。`);return ok();}
function salvage(s,uid){if(s.battle)return fail('战斗中不可分解');if(Object.values(s.equipment).includes(uid))return fail('请先卸下或更换正在穿戴的装备');const i=s.items.findIndex(g=>g.uid===uid);if(i<0)return fail('装备不存在');const g=s.items.splice(i,1)[0];const gain={common:1,uncommon:2,rare:3,epic:5}[g.quality];s.materials+=gain;s.gold+=5*(g.tier+1);log(s,`分解${g.name}，获得${gain}份魂晶。`);if(s.items.length===gearCapacity-1)hooks.gearSpace?.(s);return ok();}
function shopAvailable(s){return Number.isInteger(s.zone)&&s.zone>0;}
function buy(s,what,zone=s.zone){zone=areaTier(zone);if(!shopAvailable(s))return fail('月下回廊没有商店');if(s.battle||!s.safe)return fail('需在入口或休息室购买');if(what==='potion'){const price=(CONTENT.items?.healing_potion?.price??16)+zone*5;if(s.gold<price)return fail('金币不足');s.gold-=price;s.potions++;return ok();}if(!SLOT_NAMES[what])return fail('未知商品');const price=(what==='weapon'||what==='armor'?55:40)*(zone+1);if(s.gold<price)return fail('金币不足');s.gold-=price;giveGear(s,makeGear(s,zone,what,'common',undefined,gearTemplate(zone,what).id));return ok();}
function autoBuild(s){if(s.battle)return fail('战斗中不可调整构筑');if(!Rules.validateDeck(CONTENT.starterDeck,s.souls.red,RED,{max:s.deckMax||30}).length)s.deck=[...CONTENT.starterDeck];for(const slot of Object.keys(SLOT_NAMES)){const choices=s.items.filter(g=>g.slot===slot&&g.levelRequired<=s.lv&&hooks.chapterGearAllowed?.(s,g)!==false).sort((a,b)=>gearScore(b)-gearScore(a));if(choices.length)s.equipment[slot]=choices[0].uid;}syncStats(s);return ok();}
function gearScore(g){return Object.entries(g.stats).reduce((n,[k,v])=>n+v*({atk:4,def:3,maxhp:.12,crit:120,dodge:150,block:100,card:140,summon:60,luck:40}[k]||1)*(1+g.upgrade*.08),0);}
function base_autoTurn(s,policy='smart'){if(!s.battle)return fail('尚未开战');const b=s.battle,turn=b.turn;if(policy==='smart'&&s.hp<s.maxhp*.38&&s.potions)potion(s);
 while(s.battle&&s.battle.turn===turn){const options=s.battle.hand.map((id,index)=>({id,index,d:card(s,id)})).filter(c=>!cardReason(s,c.index));if(!options.length)break;const score=c=>{const base=(c.d.effect==='counter'&&b.previousCard==='guard'?1.45:c.d.effect==='finisher'&&card(s,b.previousCard)?.tags?.includes('attack')?2:c.d.mult)+(c.d.effect==='draw'?.65:0)+(c.d.effect==='search_wind'&&b.draw.includes('wind')?.6:0)+(c.d.effect==='katana_guard'&&b.hand.includes('counter')?.8:0);return base/Math.max(.25,cardCost(s,c.id));};options.sort((a,c)=>score(c)-score(a));if(score(options[0])<=0)break;playCard(s,options[0].index);}
 if(s.battle&&s.battle.turn===turn)endTurn(s);return ok({active:!!s.battle});}
function base_dispatch(s,action){if(action.type==='loadCheckpoint')return loadCheckpoint(s);if(s.gameOver)return fail('Game Over · 请先读取存档');switch(action.type){case'selectEnemy':return selectEnemy(s,action.index);case'move':return movePlayer(s,action.cell);case'play':return playCard(s,action.index);case'endTurn':return endTurn(s);case'summon':return summon(s,action.id);case'potion':return potion(s);case'rest':return rest(s);case'equip':return equip(s,action.uid);case'unequip':return unequip(s,action.slot);case'upgrade':return upgrade(s,action.uid);case'salvage':return salvage(s,action.uid);case'buy':return buy(s,action.what);case'deck':return setDeck(s,action.id,action.delta);case'toggleSoul':return toggleSoul(s,action.id);case'autoBuild':return autoBuild(s);case'autoTurn':return autoTurn(s,action.policy);default:return fail('未知指令');}}
function newGame(...args){return (hooks.newGame||base_newGame)(...args);}
function migrate(...args){return (hooks.migrate||base_migrate)(...args);}
function syncStats(...args){return (hooks.syncStats||base_syncStats)(...args);}
function applyContent(...args){return (hooks.applyContent||base_applyContent)(...args);}
function startBattle(...args){return (hooks.startBattle||base_startBattle)(...args);}
function playCard(...args){return (hooks.playCard||base_playCard)(...args);}
function endTurn(...args){return (hooks.endTurn||base_endTurn)(...args);}
function victory(...args){return (hooks.victory||base_victory)(...args);}
function defeat(...args){return (hooks.defeat||base_defeat)(...args);}
function cardCost(...args){return (hooks.cardCost||base_cardCost)(...args);}
function cardReason(...args){return (hooks.cardReason||base_cardReason)(...args);}
function summonReason(...args){return (hooks.summonReason||base_summonReason)(...args);}
function summon(...args){return (hooks.summon||base_summon)(...args);}
function setDeck(...args){return (hooks.setDeck||base_setDeck)(...args);}
function saveCheckpoint(...args){return (hooks.saveCheckpoint||base_saveCheckpoint)(...args);}
function loadCheckpoint(...args){return (hooks.loadCheckpoint||base_loadCheckpoint)(...args);}
function dispatch(...args){return (hooks.dispatch||base_dispatch)(...args);}
function intent(...args){return (hooks.intent||base_intent)(...args);}
function movePlayer(...args){return (hooks.movePlayer||base_movePlayer)(...args);}
function damageEnemy(...args){return (hooks.damageEnemy||base_damageEnemy)(...args);}
function autoTurn(...args){return (hooks.autoTurn||base_autoTurn)(...args);}

return {areaTier,gearCapacity,_hooks:hooks,_base:{newGame:base_newGame,migrate:base_migrate,syncStats:base_syncStats,applyContent:base_applyContent,startBattle:base_startBattle,playCard:base_playCard,endTurn:base_endTurn,victory:base_victory,defeat:base_defeat,cardCost:base_cardCost,cardReason:base_cardReason,summonReason:base_summonReason,summon:base_summon,setDeck:base_setDeck,saveCheckpoint:base_saveCheckpoint,loadCheckpoint:base_loadCheckpoint,dispatch:base_dispatch,intent:base_intent,movePlayer:base_movePlayer,damageEnemy:base_damageEnemy,autoTurn:base_autoTurn},_internals:{draw,shuffle,logEncounter,monsterStats,saveEnemy,loadEnemy,selectEnemy,bossAfterDamage,breakBossArmor,finishBossAction,enterBossBurst,recoverBoss},getContent:()=>CONTENT,deckCopyLimit:Rules.deckCopyLimit,damageEnemy,victory,defeat,card,cardCost,applyContent,selectEnemy,canSelectEnemy,movePlayer,saveCheckpoint,loadCheckpoint,VERSION,BALANCE,BOSS_RULES,ZONE_LEVELS,SLOT_NAMES,REGION_KEYS,REGION_NAMES,REGION_MARKS,grantRegionMark,hasRegionMark,RED,BLUE,YELLOW,GRAY:gray,SOULS,MONSTERS,CORRIDOR_ENCOUNTERS,rng,log,newGame,migrate,syncStats,gearStats,xpStep,xpThreshold,addSoul,makeGear,weaponPool,gearTemplate,gearAppearance,giveGear,startBattle,awardXP,bossPhase,bossArtPhase,bossDefense,intent,cardReason,summonReason,playCard,summon,potion,endTurn,rest,setDeck,toggleSoul,equip,unequip,upgrade,salvage,buy,shopAvailable,autoBuild,gearScore,autoTurn,dispatch};
});
