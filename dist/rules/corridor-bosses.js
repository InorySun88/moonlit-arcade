import {phaseSkills,charge,rise,exposed,shieldSize,shieldFactor,vulnerability,answerPower,answerCost,shieldRule} from './boss-phases.js'
import {bellwarden} from './bellwarden.js'
import {castellans} from './castellans.js'
import {rimepyreId,registerRimepyre} from './rimepyre.js'
import {isPracticeRaid} from './practice-raids.js'
import {tidemaw} from './tidemaw.js'
// Corridor bosses use the same combat phases as the lord. The original room
// and reward tier stay separate so clearing a patrol never unlocks a trial.
const G=globalThis.SoulGame,book=G.getContent(),monsters=book.monsters
const bleed={op:'bleed',amount:.22,duration:2},slow={op:'slow',amount:.22,duration:2}
const ward={op:'shield',amount:1.35},mend={op:'heal',amount:1.05}
const fury={op:'attack_up',amount:.32,duration:2}
function move(name,power,hits=1,effect){
  const impact=power?Math.round(power*100)+'%攻击力'+(hits>1?' × '+hits:''):''
  const detail=effect&&({bleed:'流血2回合',slow:'减速22%持续2回合',shield:'获得135%攻击力的护盾',heal:'回复105%攻击力的生命',attack_up:'攻击提升32%持续2次行动'})[effect.op]
  return {name,power,hits,targetMode:power?'single':'self',description:[impact,detail].filter(Boolean).join('，'),effects:effect?[effect]:[]}
}
// Opening, alternate, charge and burst attacks supply the phase choreography.
const court=[
  ['ember','焰心火妖',186,12,3,102,
    move('燎火',1),move('流焰',.68,2),move('焚环',1.44,1,bleed),move('炽阳坠',.84,3)],
  ['thread','缝影人偶姬',204,13,4,108,
    move('穿针',.67,2),move('引线',.88,1,slow),move('剪影',.64,3,bleed),move('千丝戏',.63,4)],
  ['tide','深海人鱼女帝',231,13,5,98,
    move('破潮',1.12),move('潮生',.8,1,mend),move('沉渊歌',1.48,1,slow),move('鲸落',2.08,1,mend)],
  ['frost','白霜雪女',205,13,5,106,
    move('雪刃',1.08),move('冰棺',0,1,ward),move('霜结',1.61,1,slow),move('千层雪',.72,3,slow)],
  ['raven','雷羽鸦天狗',210,12,4,121,
    move('疾羽',.67,2),move('风眼',.93,1,fury),move('裂空',.94,2),move('夜雷阵',.81,3)],
  ['moth','月粉蛾后',196,12,4,116,
    move('鳞光',.89,1,slow),move('朔月',1.28),move('月茧',1.32,1,ward),move('满月幻舞',.87,3)],
  ['bull','玄角牛魔女',258,16,7,86,
    move('震地',1.31),move('踏阵',0,1,fury),move('破城',2.06),move('山崩',2.48)],
  ['gear','齿轮魔姬',220,13,6,105,
    move('刻针',.64,2),move('咬合',.84,1,ward),move('百轮转',.76,3),move('零时逆转',1.13,2,slow)],
  ['grove','古木树妖女王',238,14,5,95,
    move('棘刺',.85,1,bleed),move('汲露',.89,1,mend),move('根缚',1.56,1,mend),move('万木葬',1.14,2,bleed)],
  ['drake','逆鳞龙姬',248,15,6,108,
    move('紫电',1.17),move('龙鳞',0,1,ward),move('逆鳞',1.68,1,fury),move('天陨龙息',.94,3)]
]
const roster=[]
const base=monsters.lord_0
for(const [i,[key,name,hp,atk,def,speed,attack,skill,special,ultimate]] of court.entries()){
  const id='court_'+key,art='art/'+id+'.webp'
  const original=monsters[G.CORRIDOR_ENCOUNTERS[i][0]]
  const d={
    id,name,art,hp,atk,def,speed,zone:0,kind:'monster',classification:'boss',fieldBoss:true,
    ...Object.fromEntries(['drops','victoryRewards','stealRewards','graySteal','drop','dropChance','normalCard','rareCard','rareChance','specialCapture'].map(k=>[k,original[k]])),
    phases:{normal:{name:'通常',art}},pattern:['attack','heavy'],levelScaling:.12,
    bossRules:{...base.bossRules,ragePerTurn:35,rageFromDamage:78,burstTurns:2},
    imbalance:{...base.imbalance,max:Math.round(hp*.21),hpRatio:.19,decay:5},
    randomSkills:[{...attack,id:key+'_strike'},{...skill,id:key+'_skill'}],
    thresholds:phaseSkills(key,[attack,special,ultimate]),
    burstSkill:{...ultimate,id:key+'_burst',enabled:true}
  }
  monsters[id]=d
  G.MONSTERS[id]={...d,demoStats:d}
  roster.push(id)
}
const slots=G.CORRIDOR_ENCOUNTERS.map(([id])=>id)
const pick=n=>roster[n%roster.length]
function formation(list,index,elite,level=G.ZONE_LEVELS[0]){
  return list.map((raw,i)=>{
    const v=typeof raw==='string'?{id:raw}:raw
    if(monsters[v.id]?.bossRules&&!monsters[v.id].fieldBoss)return raw
    const slot=slots.indexOf(v.id)
    const id=monsters[v.id]?.fieldBoss?v.id:pick(slot<0?index+i:slot)
    const rank=v.rewardKind||((v.kind==='elite'||elite&&!i)?'elite':'normal')
    return {...v,id,kind:'boss',rewardKind:rank,level:v.level||(v.escort?level:undefined)}
  })
}
function patrolId(zone,node,cell,extra=0){
  if(!zone)return pick(node*3+cell*7+extra)
  const index=G.world.room(zone,node)?.patrol??node+cell*2
  return 'mob_'+G.areaTier(zone)+'_'+((index+extra)%10)
}
function encounter(s,c){
  const zone=c.zone??s.zone,level=areaLevel(s,zone)
  // The breach uses the original outer-wall common enemies, not patrol bosses.
  if(c.type==='主Boss'||c.type==='隐藏Boss'||zone===0&&c.fieldPostAmbush)return {...c,areaLevel:level}
  const node=c.node??s.node,index=Math.max(0,c.encounterIndex??node)
  const elite=c.type==='精英',key=zone+':'+node,waves=c.waves??book.encounters?.[key]?.waves??[]
  const cell=c.fieldCell??s.roomExploration?.rooms[key]?.position??1
  const list=c.monsters?.length?c.monsters:[{id:patrolId(zone,node,cell)}]
  if(!c.monsters?.length&&!c.worldEventId&&!waves.length&&(elite||index%3!==0)){
    list.push({id:patrolId(zone,node,cell,1+node%(zone?9:7)),escort:true})
  }
  const escortLevel=c.fieldLevel??level
  return {...c,areaLevel:level,monsters:formation(list,index,elite,escortLevel),waves:waves.map((wave,n)=>formation(wave,index+n+1,false,escortLevel))}
}
// The outer wall in Challenge is a first expedition, not the All Cards sandbox.
// Scale the *encounter snapshot*, never the shared catalogue. All later summons,
// waves and parts in this fight read the same saved definitions after a reload.
function prepareChapterFoes(s,b,ctx){
  const foe=G.MONSTERS[b.monsterId]
  if(ctx.practiceFamily&&isPracticeRaid(b.monsterId))b.monsterData[b.monsterId]=structuredClone(foe)
  if(b.zone!==0||ctx.practiceFamily)return
  const firstExpedition=G.chapterOne?.active(s),isLord=b.roomBossId==='lord_0',hidden=b.roomKind==='hidden'
  const fieldLord=isLord&&ctx.fieldLevel!==undefined
  if(!firstExpedition&&!fieldLord)return
  // Scale only the live crown encounter. The catalogue, practice and later areas
  // are unchanged; persisted fights already own their baked stat snapshots.
  if(fieldLord){
    const d=b.monsterData.lord_0.demoStats
    d.hp=Math.round(d.hp*1.5)
  }
  if(firstExpedition)for(const data of Object.values(b.monsterData)){
    const d=data.demoStats
    if(!d?.bossRules)continue
    // No phase is removed: the same threshold scripts, shields and specials fire.
    d.hpFactor=isLord?4:hidden?2:1
    d.atk=Math.max(1,Math.round(d.atk*(isLord?(fieldLord?.88:.62):hidden?.85:.52)))
    d.def=Math.max(1,Math.round(d.def*(isLord?1:.65)))
  }
  // The original first target is already baked; later targets use makeEnemy.
  const e=b.enemies[0],d=b.monsterData[e.monsterId]?.demoStats
  if(d)Object.assign(e,G._internals.monsterStats(d,e.level,e.kind))
  if(isLord&&firstExpedition)e.speed=Math.round(e.speed*4.3)
  if(fieldLord&&firstExpedition)e.pursuitPower=.66
  G._internals.loadEnemy(s,0)
}
function areaLevel(s,z){
  return Math.min(G.ZONE_LEVELS[G.areaTier(z)],s.lv)
}
function convertPatrols(s){
  const b=s.battle
  if(!b||b.zone!==0||b.roomBossId||!b.enemies.some(e=>slots.includes(e.monsterId)))return
  // Convert in place so hand, heat, ATB, target and defeated wave members survive.
  for(const id of roster)b.monsterData[id]=structuredClone(G.MONSTERS[id])
  for(const e of b.enemies){
    const index=slots.indexOf(e.monsterId)
    if(index<0)continue
    const id=pick(index),d=monsters[id],ratio=e.hp/e.maxhp
    const stats=G._internals.monsterStats(d,e.level,'boss')
    Object.assign(e,stats,{monsterId:id,name:d.name,speed:d.speed,kind:'boss',rewardKind:e.kind,
      hp:ratio>0?Math.max(1,Math.round(stats.hp*ratio)):0,bossMode:'normal',bossMechanicVersion:2,rage:0,armorBroken:false,
      burstRemaining:0,downRemaining:0,burstCount:0,breakCount:0,downActions:0})
    delete e.plannedIntent
    if(e.hp>0)(s.bestiary[id]??={seen:0,kills:0,misses:0}).seen++
  }
  b.waves=b.waves.map((list,i)=>formation(list,i,false))
  G._internals.loadEnemy(s,b.enemyIndex)
  G.intent(s)
}
function migrate(s){
  const b=s.battle
  if(!b||b.phaseVersion>=2)return
  if(!b.phaseVersion)convertPatrols(s)
  // Earlier saves may be mid-cast. Preserve the remaining life ratio and never bill
  // a shield for a threshold crossed before this update.
  for(const [id,d] of Object.entries(b.monsterData)){
    const current=monsters[id]
    if(!current?.bossRules)continue
    for(const cfg of [d,d.demoStats].filter(Boolean)){
      cfg.hpFactor=current.hpFactor
      cfg.thresholds=structuredClone(current.thresholds)
    }
  }
  for(const e of b.enemies){
    const d=b.monsterData[e.monsterId]
    if(!d?.bossRules)continue
    const cfg=d.demoStats||d,ratio=e.hp/e.maxhp
    if(b.phaseVersion===1){
      const current=t=>cfg.thresholds.find(v=>v.id===t.id)||t
      e.thresholdQueue=(e.thresholdQueue||[]).map(current)
      if(!e.stage)continue
      charge(e,current(e.stage))
      if(!exposed(e))continue
      delete e.plannedIntent
      if(!e.violet&&!e.shattered){
        const broken=b.events?.some(v=>v.type==='shield-break'&&v.actor===e.instanceId&&v.skill===e.stage.id)
        rise(e,broken)
      }
      continue
    }
    e.maxhp=G._internals.monsterStats(cfg,e.level,e.kind).maxhp
    e.hp=ratio>0?Math.max(1,Math.round(e.maxhp*ratio)):0
    const spent=cfg.thresholds.filter(t=>e.hp<=Math.round(t.hp*e.maxhp))
    e.thresholdDone=spent.map(t=>t.id)
    e.thresholdQueue=[]
    e.stage=spent.at(-1)||null
    if(exposed(e))rise(e,false)
    delete e.lockCast
    delete e.lockHp
    delete e.plannedIntent
  }
  delete b.cancelHits
  b.phaseVersion=2
  G._internals.loadEnemy(s,b.enemyIndex)
}
function limit(b,e){
  const d=b.monsterData[e.monsterId]?.demoStats
  return d?.bossRules&&d.thresholds?.find(t=>!e.thresholdDone.includes(t.id))
}
// Connected attacks share one action on the timeline. Only the first chain can reheat per enemy and turn.
const pursuits={
  raid_vesperlich:['追星',10,.72],
  court_ember:['回燃',16,.66],court_thread:['牵丝',8,.76],court_tide:['回潮',10,.78],
  court_frost:['冰裂',8,.74],court_raven:['追雷',10,.68],court_moth:['磷光',12,.66],
  court_bull:['踏碎',8,.84],court_gear:['连齿',10,.74],court_grove:['缠枝',8,.76],
  court_drake:['余烬',14,.78],lord_0:['逐猎',15,.72]
}
// Use the area's existing ids for quests, contracts, collection cards and saved kills.
const effects={bleed,slow,fury,ward,mend}
const summonStrikes=[
  '棘针 藤刺 蔷薇剪 花雨 回棘 夜葬',
  '踏影 冲锋 斩旗 断桥 亡骑突阵 碎誓',
  '鸣铃 寒星 冰棱 静默 圣钟回响 霜冠',
  '飞页 裂字 星轨 断章 群星逆行 禁典',
  '起拍 回旋 舞刃 交错 断弦急奏 终幕',
  '浮沫 潮涌 水牙 暗流 海鸣三叠 龙卷',
  '摘叶 荆刺 破土 飞花 蔷薇乱刃 荒春',
  '刻针 跳秒 逆摆 碎轮 齿轮绞合 时停',
  '绯刺 影刃 赤斩 弑月 血色加冕 无月'
].map(line=>line.split(' '))
function technique(id,[name,power,hits=1,effect]){
  return {id,enabled:true,...move(name,power,hits,effects[effect])}
}
function appoint(id,design,cards,trial=-1){
  const {name,zone,slot,hp,atk,def,speed,opening,skill,charge,burst,pursuit}=design
  const fieldBoss=id.startsWith('mob_')
  if(!monsters[id]){
    const template=monsters['mob_'+zone+'_'+slot%3]
    const {kind,weakness,resist,pattern,drops,victoryRewards}=template
    monsters[id]={id,zone,kind,weakness,resist,pattern,drops,victoryRewards,stealRewards:[]}
    G.MONSTERS[id]={family:G.MONSTERS[template.id].family}
  }
  const d=monsters[id],prior=d.name
  const art='art/'+(trial<0?id:'secret_'+zone+'_0')+'.webp'
  const title=(trial<0?'':['秘王·','镜影·','遗忘者·'][trial])+name
  const guardian=trial<=0?design:castellans['mob_'+zone+'_'+(trial+5)]
  const thresholds=phaseSkills(design.key,[{name:opening[0],hits:opening[2]},
    {name:guardian.charge[0],hits:guardian.charge[2]},{name:burst[0],hits:burst[2]}],trial)
  Object.assign(d,{name:title,art,fieldBoss,classification:'boss',hp:trial<0?hp:Math.round(hp*(1.24+trial*.08)),
    atk:atk+(trial<0?0:2),def:def+(trial<0?0:1),speed,levelScaling:.12,
    phases:{normal:{name:'通常',art}},
    bossRules:fieldBoss?{...base.bossRules,ragePerTurn:35,rageFromDamage:78,burstTurns:2}:d.bossRules,
    imbalance:fieldBoss?{...base.imbalance,max:Math.round(hp*.21),hpRatio:.19,decay:5}:d.imbalance,
    randomSkills:[technique(id+'_strike',opening),technique(id+'_skill',guardian.skill)],
    thresholds,burstSkill:technique(id+'_burst',burst)})
  Object.assign(G.MONSTERS[id],d,{demoStats:{...d}})
  pursuits[id]=pursuit
  if(!prior)return
  for(const [key,c] of cards){
    if(!key.includes('_'+id)||!c.name?.includes(prior))continue
    c.name=c.name.replaceAll(prior,title)
    if(c.description)c.description=c.description.replaceAll(prior,title)
    if(c.desc)c.desc=c.desc.replaceAll(prior,title)
    if(G.RED[key])Object.assign(G.RED[key],c)
  }
}
{
  // Appointments rename existing cards but never add or replace card entries.
  const cards=Object.entries(book.cards)
  for(const [id,d] of Object.entries(castellans)){
    if(d.slot!==10)appoint(id,d,cards)
    else for(let i=0;i<3;i++)appoint('secret_'+d.zone+'_'+i,d,cards,i)
  }
}
// The optional Peony Court has its own win, challenge targets and respawn. The rose trials stay independent.
const peony='secret_0_3',portrait='art/'+peony+'.webp'
const {kind,weakness,resist,pattern,bossRules,levelScaling,imbalance,stealRewards,victoryRewards,
  shop,baseFragments,respawnSeconds,challengePool,coreTargets}=base
monsters[peony]={
  id:peony,name:'绯月·九尾花魁',zone:0,classification:'boss',kind,weakness,resist,pattern,
  bossRules,levelScaling,imbalance,stealRewards,victoryRewards,shop,baseFragments,respawnSeconds,challengePool,coreTargets,
  hp:292,atk:16,def:5,speed:117,art:portrait,phases:{normal:{name:'花魁',art:portrait}},
  randomSkills:[technique('peony_fan',['花扇双返',.62,2]),technique('peony_kiss',['狐火留香',.92,1,'slow'])],
  thresholds:phaseSkills('peony',[{name:'落英三叠',hits:3},{name:'绯扇回雪',hits:5},{name:'九尾葬花',hits:9}]),
  burstSkill:technique('peony_burst',['月下花宴',.59,4])
}
G.MONSTERS[peony]={...monsters[peony],family:G.MONSTERS.lord_0.family}
pursuits[peony]=['香魂追月',18,.71]
// The third cup below the broken bridge. No contract, card or lord key.
const keeper='secret_9_0',cupArt='art/secret_9_0.webp'
monsters[keeper]={
  ...monsters[peony],id:keeper,name:'失名的守杯人',zone:9,hp:254,atk:14,def:5,speed:103,
  art:cupArt,phases:{normal:{name:'守杯',art:cupArt}},
  randomSkills:[technique('cup_spill',['泼酒',.6,2]),technique('cup_sip',['饮尽',.78,1,'mend'])],
  thresholds:phaseSkills('keeper',[{name:'分杯',hits:2},{name:'逆流灌骨',hits:3},{name:'无名者的宴席',hits:5}]),
  burstSkill:technique('cup_burst',['摔盏',.75,3,'bleed'])
}
G.MONSTERS[keeper]={...monsters[keeper],family:G.MONSTERS.lord_0.family}
pursuits[keeper]=['劝酒',14,.71]
// Direct lookup only: keep this exhibition out of the campaign's save/loot catalogues.
const bell=bellwarden(base,technique)
Object.defineProperty(monsters,bell.id,{value:bell})
Object.defineProperty(G.MONSTERS,bell.id,{value:{...bell,family:G.MONSTERS.lord_0.family,demoStats:bell}})
pursuits[bell.id]=['震肩',13,.78]
// Keep the character's contract id/upgrade inventory intact. It belongs to
// the hidden Feiyue, not the chapter objective or the keeper derived above.
monsters[peony].bossCard=base.bossCard
monsters[peony].growthCap=base.growthCap
Object.assign(G.MONSTERS[peony],{bossCard:base.bossCard,growthCap:base.growthCap})
const contract=book.cards[base.bossCard]
contract.desc='击败绯月别殿的隐藏绯月获得。'+contract.desc
Object.assign(G.BLUE[base.bossCard],{desc:contract.desc})
delete base.bossCard
delete G.MONSTERS.lord_0.bossCard
// The courtyard keeps its own chapter rewards, room id and cooldown.
Object.assign(base,{
  name:'裂城兽',art:'art/moonbreaker.webp',
  notes:'它挣断了锁在双角上的铁链，一爪踏碎瓮城的双月石环。如今两座工坊之间只剩地裂，爪印一直延伸到中庭的老树下。',
  randomSkills:base.randomSkills.map((m,i)=>({...m,name:['裂爪横扫','交错双撕','伏角固守'][i]})),
  burstSkill:{...base.burstSkill,name:'碎月崩城'},
  thresholds:phaseSkills('moonbreaker',[{name:'破门挑角'},{name:'双爪裂阵',hits:2},{name:'碎月崩城'}])
})
for(const [key,p] of Object.entries(base.phases))
  p.art=key==='normal'?base.art:'art/moonbreaker_'+key+'.webp'
Object.assign(G.MONSTERS.lord_0,base)
const tide=tidemaw(base,technique)
Object.defineProperty(monsters,tide.id,{value:tide})
Object.defineProperty(G.MONSTERS,tide.id,{value:{...tide,family:G.MONSTERS['lord_'+tide.zone].family,demoStats:tide}})
pursuits[tide.id]=tide.pursuit
registerRimepyre(G,technique)
pursuits[rimepyreId]=['霜牙追击',13,.73]
// One opponent and one reward. The second stance changes his moves, not his identity.
const makotoDuel='secret_8_3',bladeArt='art/'+makotoDuel
monsters[makotoDuel]={
  ...monsters[peony],id:makotoDuel,name:'月城真',zone:8,hp:308,atk:16,def:6,speed:112,
  notes:'月城真驻守羽冠执剑堂，右肩披着红色斗篷。首次降至半血时锁血，左肩银甲后展开黑翼。展翼后可继续造成伤害。留好破茧或终结技，打断最后的五连斩。',
  art:bladeArt+'.webp',phases:{normal:{name:'无翼',art:bladeArt+'.webp'},
    charge:{name:'落星',art:bladeArt+'_charge.webp'},special:{name:'单翼',art:bladeArt+'_special.webp'},ultimate:{name:'黑日',art:bladeArt+'_ultimate.webp'}},
  randomSkills:[technique('makoto_cut',['一闪',1.12]),technique('makoto_riposte',['燕返',.63,2])],
  burstSkill:{...technique('makoto_plunge_burst',['落星',1.04,2]),releaseArt:'charge'},
  winged:{
    randomSkills:[technique('makoto_wing_cut',['掠影',1.23]),technique('makoto_aerial',['空裂三连',.47,3])],
    burstSkill:{...technique('makoto_eclipse_burst',['黑日五连斩',.48,5]),releaseArt:'ultimate'}
  },
  thresholds:phaseSkills('makotoDuel',[{name:'落星',hits:2},{name:'断空',threshold:.5},{name:'黑日五连斩',hits:5}])
}
// Feiyue's inherited combat defaults must not transfer her summon contract.
delete monsters[makotoDuel].bossCard
delete monsters[makotoDuel].growthCap
for(const [i,t] of monsters[makotoDuel].thresholds.entries()){
  t.artPhase=i?'special':'normal'
  t.releaseArt=['charge','special','ultimate'][i]
}
G.MONSTERS[makotoDuel]={...monsters[makotoDuel],family:G.MONSTERS.lord_0.family}
pursuits[makotoDuel]=['追刃',14,.74]
for(const [id,d] of Object.entries(monsters)){
  if(!d.bossRules)continue
  if(/^secret_0_[012]$/.test(id))
    d.thresholds=phaseSkills('briar',[d.thresholds[0],d.thresholds[2],d.thresholds[4]],Number(id.at(-1)))
  d.hpFactor=d.fieldBoss?5:id.startsWith('secret_')?6:7
  Object.assign(G.MONSTERS[id],{hpFactor:d.hpFactor,thresholds:d.thresholds,demoStats:d})
}
for(const [key,c] of Object.entries(book.cards))if(c.summonOwner){
  const zone=Number(key.split('_')[2]),index=Number(key.at(-1))
  c.name=summonStrikes[zone][index]
  c.desc='单体 '+Math.round(c.mult*100)+'% 攻击力。消耗 '+c.cost+' 点召唤行动力。'
  if(G.RED[key])Object.assign(G.RED[key],c)
}
function pursuit(e,turn){
  const [name,heat,power]=pursuits[e.monsterId]||['追击',10,.72]
  const buff=e.stage?.buff
  return {name,heat:e.heatedTurn===turn?0:heat+(buff?.heat||0),power:(e.pursuitPower??power)*(1+(buff?.chase||0)/100),id:e.monsterId+'_pursuit'}
}
G.court={prepareChapterFoes,charge,rise,exposed,roster,encounter,patrolId,migrate,limit,pursuit,areaLevel,shieldSize,shieldFactor,vulnerability,answerPower,answerCost,shieldRule}
