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
// Two combat techniques, a locked HP threshold and a burst ultimate.
const court=[
  ['ember','焰心火妖',186,12,3,102,.55,
    move('燎火',1),move('流焰',.68,2),move('焚环',1.44,1,bleed),move('炽阳坠',.84,3)],
  ['thread','缝影人偶姬',204,13,4,108,.60,
    move('穿针',.67,2),move('引线',.88,1,slow),move('剪影',.64,3,bleed),move('千丝戏',.63,4)],
  ['tide','深海人鱼女帝',231,13,5,98,.48,
    move('破潮',1.12),move('潮生',.8,1,mend),move('沉渊歌',1.48,1,slow),move('鲸落',2.08,1,mend)],
  ['frost','白霜雪女',205,13,5,106,.65,
    move('雪刃',1.08),move('冰棺',0,1,ward),move('霜结',1.61,1,slow),move('千层雪',.72,3,slow)],
  ['raven','雷羽鸦天狗',210,12,4,121,.52,
    move('疾羽',.67,2),move('风眼',.93,1,fury),move('裂空',.94,2),move('夜雷阵',.81,3)],
  ['moth','月粉蛾后',196,12,4,116,.58,
    move('鳞光',.89,1,slow),move('朔月',1.28),move('月茧',1.32,1,ward),move('满月幻舞',.87,3)],
  ['bull','玄角牛魔女',258,16,7,86,.45,
    move('震地',1.31),move('踏阵',0,1,fury),move('破城',2.06),move('山崩',2.48)],
  ['gear','齿轮魔姬',220,13,6,105,.60,
    move('刻针',.64,2),move('咬合',.84,1,ward),move('百轮转',.76,3),move('零时逆转',1.13,2,slow)],
  ['grove','古木树妖女王',238,14,5,95,.50,
    move('棘刺',.85,1,bleed),move('汲露',.89,1,mend),move('根缚',1.56,1,mend),move('万木葬',1.14,2,bleed)],
  ['drake','逆鳞龙姬',248,15,6,108,.54,
    move('紫电',1.17),move('龙鳞',0,1,ward),move('逆鳞',1.68,1,fury),move('天陨龙息',.94,3)]
]
const roster=[]
const base=monsters.lord_0
for(const [i,[key,name,hp,atk,def,speed,limit,attack,skill,special,ultimate]] of court.entries()){
  const id='court_'+key,art='art/'+id+'.webp'
  const original=monsters[G.CORRIDOR_ENCOUNTERS[i][0]]
  const d={
    id,name,art,hp,atk,def,speed,zone:0,kind:'monster',classification:'boss',fieldBoss:true,
    ...Object.fromEntries(['drops','victoryRewards','stealRewards','graySteal','drop','dropChance','normalCard','rareCard','rareChance','specialCapture'].map(k=>[k,original[k]])),
    phases:{normal:{name:'通常',art}},pattern:['attack','heavy'],levelScaling:.12,
    bossRules:{...base.bossRules,ragePerTurn:35,rageFromDamage:78,burstTurns:2},
    imbalance:{...base.imbalance,max:Math.round(hp*.21),hpRatio:.19,decay:5},
    randomSkills:[{...attack,id:key+'_strike'},{...skill,id:key+'_skill'}],
    thresholds:[{...special,id:key+'_limit',hp:limit,enabled:true,lock:true}],
    burstSkill:{...ultimate,id:key+'_burst',enabled:true}
  }
  monsters[id]=d
  G.MONSTERS[id]={...d,demoStats:d}
  roster.push(id)
}
const slots=G.CORRIDOR_ENCOUNTERS.map(([id])=>id)
const pick=n=>roster[n%roster.length]
function formation(list,index,elite){
  return list.map((raw,i)=>{
    const v=typeof raw==='string'?{id:raw}:raw
    if(monsters[v.id]?.bossRules&&!monsters[v.id].fieldBoss)return raw
    const slot=slots.indexOf(v.id)
    const id=monsters[v.id]?.fieldBoss?v.id:pick(slot<0?index+i:slot)
    const rank=v.rewardKind||((v.kind==='elite'||elite&&!i)?'elite':'normal')
    return {...v,id,kind:'boss',rewardKind:rank,level:v.level||(v.escort?G.ZONE_LEVELS[0]:undefined)}
  })
}
function encounter(s,c){
  const zone=c.zone??s.zone
  if(zone!==0||c.type==='主Boss'||c.type==='隐藏Boss')return c
  const node=c.node??s.node,index=Math.max(0,c.encounterIndex??node)
  const elite=c.type==='精英',waves=c.waves??book.encounters?.['0:'+node]?.waves??[]
  const cell=s.roomExploration?.rooms['0:'+node]?.position||1
  const offset=(node*3+cell*7)%roster.length
  const list=c.monsters?.length?c.monsters:[{id:pick(offset)}]
  if(!c.monsters?.length&&!c.worldEventId&&!waves.length&&(elite||index%3!==0)){
    list.push({id:pick(offset+1+node%7),escort:true})
  }
  return {...c,monsters:formation(list,index,elite),waves:waves.map((wave,n)=>formation(wave,index+n+1,false))}
}
function migrate(s){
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
    e.thresholdDone=d.thresholds.filter(t=>e.hp<=Math.round(t.hp*e.maxhp)).map(t=>t.id)
    if(e.hp>0)(s.bestiary[id]??={seen:0,kills:0,misses:0}).seen++
  }
  b.waves=b.waves.map((list,i)=>formation(list,i,false))
  G._internals.loadEnemy(s,b.enemyIndex)
  G.intent(s)
}
function limit(b,e){
  const d=b.monsterData[e.monsterId]?.demoStats
  return d?.fieldBoss&&d.thresholds.find(t=>!e.thresholdDone.includes(t.id))
}
// Connected attacks share one action on the timeline. Only the first chain can reheat per enemy and turn.
const pursuits={
  court_ember:['回燃',16,.66],court_thread:['牵丝',8,.76],court_tide:['回潮',10,.78],
  court_frost:['冰裂',8,.74],court_raven:['追雷',10,.68],court_moth:['磷光',12,.66],
  court_bull:['踏碎',8,.84],court_gear:['连齿',10,.74],court_grove:['缠枝',8,.76],
  court_drake:['余烬',14,.78],lord_0:['狐火追魂',15,.72]
}
function pursuit(e,turn){
  const [name,heat,power]=pursuits[e.monsterId]||['追击',10,.72]
  return {name,heat:e.heatedTurn===turn?0:heat,power,id:e.monsterId+'_pursuit'}
}
G.court={roster,encounter,migrate,limit,pursuit}
