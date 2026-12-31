// Three permanent stances per boss. A later stance replaces the previous one.
// Percent modifiers are relative to the base statistic. Heat is in gauge points.
const swift={speed:20,chase:25}, shell={def:45,ward:35}, kindle={atk:12,heat:6}
const hunt={atk:15,pierce:35}, sip={speed:15,drain:25}, tide={def:30,drain:30}
const edge={speed:15,pierce:45}, coil={def:35,heat:8}, watch={speed:12,ward:40}
const fury={atk:35,speed:30,def:-60}, rush={atk:25,speed:45,def:-45,chase:60}
const scorch={atk:30,speed:25,def:-45,heat:14}, thirst={atk:25,speed:20,drain:50,def:-50}
const crush={atk:30,speed:20,def:-55,pierce:75}, dance={atk:25,speed:35,def:-50,heat:12}
const rupture={atk:40,speed:22,def:-65,pierce:20}, feast={atk:28,speed:25,def:-60,drain:60,chase:45}
const blaze={atk:45,heat:16,def:-75}, fang={atk:45,pierce:100,def:-70}
const last={atk:55,speed:25,def:-80}, flood={atk:35,drain:75,def:-60}
const storm={speed:55,chase:90,def:-50}, eclipse={atk:32,speed:30,heat:15}
const winter={atk:38,pierce:70,heat:8}, thorn={atk:40,drain:50,pierce:55}
const clock={speed:50,heat:16,chase:50}
const styles={
  vesperlich:['启卷 星轨逆流 星墓',{speed:14,ward:24},{...fury,chase:20},eclipse],
  bellwarden:['铜壁 炉怒 终钟',coil,crush,blaze],
  moonbreaker:['断枷 狂角 碎月',swift,fury,eclipse],
  rimepyre:['凝霜 熔角 交蚀',{def:25,ward:20},dance,winter],
  tidemaw:['挂锚 回汐 沉渊',watch,crush,{atk:42,speed:27,heat:8}],
  makotoDuel:['拔刀 单翼降临 黑日临界',edge,dance,eclipse],
  keeper:['封杯 倾樽 祭无名者',{def:24,drain:18},feast,flood],
  peony:['倾心 花魁乱舞 百花缭乱',{speed:16,heat:5},{...dance,chase:26},thorn],
  briar:['饮露 荆棘盛宴 血蔷薇加冕',sip,feast,thorn],
  ember:['引燃 怒焰 余烬复燃',kindle,scorch,blaze],
  thread:['牵线 连针 血丝收结',edge,rush,thorn],
  tide:['潮衣 深海虹吸 逆流',tide,thirst,flood],
  frost:['冰甲 凝霜 极夜',shell,rupture,winter],
  raven:['疾风 雷羽乱舞 黑雷',swift,dance,storm],
  moth:['振翅 蛾粉迷舞 朔月',watch,dance,eclipse],
  bull:['铁角 蛮力狂暴 山崩',shell,fury,fang],
  gear:['咬合 齿轮超载 零时暴走',coil,rush,clock],
  grove:['汲根 缠枝 万木回春',tide,rupture,thorn],
  drake:['鳞焰 逆鳞狂暴 天陨',coil,fury,blaze],
  knight:['铸甲 负咒 断月',shell,crush,last],
  wolf:['逐猎 血嚎 孤狼',hunt,thirst,last],
  cat:['猫步 双尾追月 七命',edge,rush,storm],
  rider:['空盔 狂奔 行刑',watch,fury,fang],
  shrine:['结界 神降 焚灵',watch,scorch,blaze],
  bone:['白骨衣 渡魂 黄泉还生',tide,feast,flood],
  harpy:['风切 振羽 裂空',swift,rush,fang],
  bishop:['静默 圣壁 终祷',shell,rupture,eclipse],
  dream:['织梦 梦魇 吞梦',sip,dance,flood],
  gorgon:['石鳞 蛇瞳 蛇发乱舞',coil,crush,storm],
  seal:['咒印 禁术 万符',kindle,dance,clock],
  oracle:['逆读 星图展开 禁典解放',edge,scorch,eclipse],
  maid:['整装 急令 最后侍奉',watch,rush,last],
  china:['釉甲 瓷裂 碎玉',shell,crush,fang],
  imp:['魅影 魂宴 噬心',sip,thirst,thorn],
  dancer:['踏拍 回旋 断弦狂舞',swift,rush,clock],
  lotus:['莲心 血池 墨莲',tide,thirst,thorn],
  kelpie:['水行 狂潮 破浪',swift,fury,storm],
  python:['蟒鳞 绞缠 蜕皮',shell,feast,flood],
  coral:['潮甲 沉钟 海啸',coil,rupture,winter],
  butterfly:['金粉 振翅 暮光',swift,dance,eclipse],
  mantis:['伏击 弃甲 断首',hunt,crush,fang],
  spore:['寄生 蔓延 碧棘',sip,feast,winter],
  rose:['花苞 花墙 千瓣绽放',tide,rupture,flood],
  volt:['感电 雷涌 天罚',kindle,dance,blaze],
  sand:['漏刻 流沙逆转 砂葬',edge,dance,clock],
  beetle:['鞘甲 甲胄展开 霜蓝壁垒',shell,fury,winter],
  horologe:['上弦 加速擒纵 午夜超频',watch,dance,clock],
  oni:['鬼力 鬼神狂暴 焚城',hunt,fury,blaze],
  ash:['残火 燃魂 灰烬新生',kindle,thirst,flood],
  weaver:['结网 捕食 赤丝绞杀',edge,feast,thorn],
  queen:['血杯 王怒 无月加冕',sip,fury,last],
  kestrel:['哨羽 逆风回折 坠城之翼',swift,rush,last],
  tabby:['伏踪 狩猎本能 啸林',hunt,fury,storm],
  garnet:['炉心初醒 门神怒 朱城焦土',kindle,crush,blaze],
  telson:['潜沙 积毒 碎壳蜕生',edge,thirst,thorn],
  bridle:['听蹄 决堤 失缰奔流',tide,dance,flood],
  lapis:['层岩 蓄势落槌 万斤城基',shell,rupture,fang],
  aegis:['迎日 照骨 日蚀石肤',coil,crush,winter],
  rook:['黑旗立 霹雳令 夜幕总攻',swift,dance,eclipse],
  damask:['赐花 带刺誓言 盛放葬礼',tide,crush,thorn],
  amnesty:['垂怜 天平倾斜 无罪之身',watch,feast,winter],
  chorister:['齐声 复调 最后的合唱',swift,dance,clock],
  vesper:['点灯 烛泪沸腾 长明',kindle,thirst,blaze],
  chime:['蓄雷 钟腔共鸣 震天霆',coil,dance,storm],
  automata:['发条心脏 急转 终钟倒数',watch,crush,clock],
  reliquary:['冷藏 冻结圣油 水晶安葬',shell,dance,winter],
  lunette:['微光祝福 满月神谕 白昼降临',watch,feast,eclipse],
  parchment:['松页 笔走龙蛇 未完之书',edge,dance,storm],
  herbarium:['休眠 向光破土 万蕾争春',tide,rush,thorn],
  origami:['净纸 折翼重生 神符敕令',watch,dance,fang],
  kaolin:['素胎 釉火 金缮重塑',shell,crush,clock],
  mycelia:['萌芽 菌网共生 群星寄宿',sip,feast,thorn],
  cinder:['纸灰飞扬 背风纵火 死灰复燃',kindle,scorch,fang],
  folio:['牵引 红丝定身 合订',hunt,thirst,thorn],
  palimpsest:['隐名 篡改记忆 万物归白',edge,feast,eclipse],
  kagura:['初妆 醉舞 流火花魁',kindle,rush,blaze],
  stella:['聚光 星座连线 独占舞台',swift,scorch,clock],
  claret:['微醺 血宴正酣 不醉不归',sip,thirst,last],
  sirocco:['扬尘 转舞不息 无尽沙暴',edge,dance,{...storm,heat:9}],
  nocturne:['弱奏 移调 月下终曲',sip,dance,eclipse],
  sakura:['静步 替身 双影同舞',hunt,rush,fang],
  seamstress:['起针 收紧 斩断命线',shell,rush,last],
  brimstone:['破茧 双人舞 返场',swift,feast,thorn],
  nerissa:['潮起 月满 溯海',tide,fury,flood],
  hoarfrost:['凝露 封江 冰川垂落',watch,crush,winter],
  prism:['透明屏障 多重折光 七色洪流',watch,rush,flood],
  sluice:['热流 沸点 岩浆倒灌',coil,scorch,blaze],
  calyx:['离岸 魂船满载 无归之河',edge,crush,fang],
  ruby:['血泉涌动 脉搏加速 赤潮',sip,rupture,flood],
  rime:['嗅迹 锁喉猎杀 群狼之主',hunt,rush,winter],
  tempest:['带电 水脉连通 雷池失控',coil,dance,clock],
  myrtle:['扎根 迎风生长 森罗',shell,rush,thorn],
  hyacinth:['散香 沉眠 梦中花园',sip,dance,thorn],
  amber:['侦察 集群剧毒 女王诏令',swift,thirst,fang],
  viper:['镜甲 换鳞 毒眼全开',coil,thirst,winter],
  basilisk:['潜伏 缠身 蛇王换皮',tide,crush,flood],
  nymphaea:['清池 绽莲 覆水',tide,dance,thorn],
  forsythia:['试药 灵草相生 药王秘方',watch,feast,flood],
  laurel:['含苞 借风 满庭竞放',swift,rush,thorn],
  pendulum:['观测 星轨偏移 极夜天文台',watch,rush,clock],
  minuet:['待命 钟声催促 超时执勤',edge,rush,clock],
  escapement:['上锁 全轮冻固 永停',shell,crush,winter],
  foundry:['开炉 加压 锻造极限',coil,fury,fang],
  pincer:['量距 对刃 刻度归零',hunt,crush,clock],
  solstice:['晨星 日中 全蚀',watch,dance,blaze],
  auger:['低速起转 电弧加压 过载穿心',kindle,rush,storm],
  midnight:['禁夜 凝时 零时永驻',shell,rupture,clock],
  bison:['守阶 金角裂甲 死战不退',shell,fury,last],
  breaker:['潮音 龙行 洪峰压境',tide,fury,storm],
  umbra:['听审 影刑 最终裁决',edge,fury,fang],
  wyrm:['初鳞 逆电 龙魂觉醒',swift,{...rush,heat:11},eclipse],
  solar:['朝辉 烈阳 西沉灼海',kindle,fury,last],
  regent:['御前 逐王 独霸山河',hunt,rush,last],
  edict:['口谕 王印 烙魂敕令',sip,scorch,thorn],
  horizon:['星移 引力倒转 终夜奇点',watch,scorch,eclipse],
}
const labels={atk:'攻击',def:'防御',speed:'速度',heat:'追击加热',chase:'追击伤害',ward:'命中生盾',drain:'伤害吸血',pierce:'无视防御'}
const describe=buff=>Object.entries(buff).map(([key,v])=>labels[key]+(v>0?'+':'')+v+'%').join(' · ')

export function phaseSkills(style,skills,trial=-1){
  const [names,...buffs]=styles[style]
  return [.9,.4,.1].map((hp,i)=>{
    const skill=skills[i],hits=skill.hits||1
    // Final charges inherit the exposed defence. Only a failed break keeps the offensive bonuses.
    const {atk,speed,def}=buffs[1]
    const buff=i===2?{atk,speed,...buffs[i],def}:{...buffs[i]}
    let title=names.split(' ')[i]
    if(trial>=0){
      const [prefix,k,v]=[['秘王','atk',10],['镜影','speed',12],['遗忘者','heat',6]][trial]
      title=prefix+'·'+title
      buff[k]=(buff[k]||0)+v
    }
    const power=[2.6,3.1,3.6][i]
    return {id:'phase_'+(i+1),hp:skill.threshold??hp,enabled:true,name:skill.name,title,buff,bonus:describe(buff),
      power,hits,targetMode:'all',targetSide:'player',
      description:'蓄力 '+Math.round(power*100)+'%攻击力，'+(hits>1?hits+'击':'一击')+'；玩家本体有余热时可接追击，各段平分，受余热易伤影响。'}
  })
}
export const exposed=e=>e.stage?.id==='phase_2'||e.stage?.id==='phase_3'

// The shield window and the stance that follows it have different timing.
// Keep the definitions shared by repeat encounters immutable.
export function charge(e,t){
  e.stage=t.id==='phase_2'?{...t,buff:{},onRise:t.buff,bonus:'起身狂暴 · '+t.bonus}:t
  if(exposed(e))e.enemyBlock=0
}
export function rise(e,broken){
  const t=e.stage
  const form=t.id==='phase_2'?'fury':broken?'dying':'last'
  const buff=form==='dying'?{def:t.buff.def}:t.onRise||t.buff
  const title=form==='dying'?'垂死':form==='fury'?'狂暴':t.title
  e.stage={...t,form,buff,title,bonus:describe(buff)}
  delete e.stage.onRise
  delete e.plannedIntent
  e.enemyBlock=0
  if(form==='dying'){
    e.states=e.states.filter(st=>!(st.attackFactor>1||st.speedFactor>1))
    e.rage=e.burstRemaining=0
    if(e.bossMode==='burst')e.bossMode='normal'
  }
}
export const shieldSize=e=>Math.ceil(e.maxhp/2)
export const vulnerability=50
// 抢攻整套的威力，按首领攻击力的倍数算；出手后紫盾少一截。
export const answerPower=1.8
export const answerCost=e=>Math.floor(shieldSize(e)/4)
export const shieldFactor=card=>card?.move?.finish||card?.move?.breaker?3:1
export const shieldRule=boss=>'紫盾值为首领最大生命的 50%。破茧和终结技对紫盾造成 3 倍伤害。破盾打断蓄力，本回合可继续连击，后续伤害提高 '+vulnerability+'%。开盾不会中断你的回合。每次转阶，首领都会在那个回合结束时抢攻一次，整套威力为攻击力的 '+Math.round(answerPower*100)+'%，出手后紫盾少四分之一；当回合打破新开的紫盾可以取消。下回合结束时紫盾仍在，首领放出蓄力技。抢攻或蓄力只在玩家本体有余热且未被打断时接追击。'+Math.round(boss.thresholds[1].hp*100)+'% '+(boss.winged?'展翼，':'')+'起身后狂暴，不再获得普通护盾。10% 破盾后若存活，起身进入垂死，仅保留防御降低。'
