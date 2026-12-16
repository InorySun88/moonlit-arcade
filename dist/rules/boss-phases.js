// Three permanent stances per boss. A later stance replaces the previous one.
// Percent modifiers are relative to the base statistic. Heat is in gauge points.
const swift={speed:20,chase:25}, shell={def:45,ward:35}, kindle={atk:12,heat:6}
const hunt={atk:15,pierce:35}, sip={speed:15,drain:25}, tide={def:30,drain:30}
const edge={speed:15,pierce:45}, coil={def:35,heat:8}, watch={speed:12,ward:40}
const fury={atk:35,speed:30,def:-60}, rush={speed:45,def:-45,chase:60}
const scorch={atk:25,def:-45,heat:14}, thirst={atk:25,speed:20,drain:50,def:-50}
const crush={atk:30,def:-55,pierce:75}, dance={speed:35,def:-50,heat:12}
const bastion={atk:20,speed:-15,def:65,ward:85}, feast={speed:25,drain:60,chase:45}
const blaze={atk:45,heat:16,def:-75}, fang={atk:45,pierce:100,def:-70}
const last={atk:55,speed:25,def:-80}, flood={atk:35,drain:75,def:-60}
const storm={speed:55,chase:90,def:-50}, eclipse={atk:32,speed:30,heat:15}
const winter={def:55,pierce:70,ward:100}, thorn={atk:40,drain:50,pierce:55}
const clock={speed:50,heat:16,chase:50}
const styles={
  fox:['狐步 血月狂暴 九尾归一',swift,fury,eclipse],
  briar:['饮露 荆棘盛宴 血蔷薇加冕',sip,feast,thorn],
  ember:['引燃 怒焰 余烬复燃',kindle,scorch,blaze],
  thread:['牵线 连针 血丝收结',edge,rush,thorn],
  tide:['潮衣 深海虹吸 逆流',tide,thirst,flood],
  frost:['冰甲 凝霜 极夜',shell,bastion,winter],
  raven:['疾风 雷羽乱舞 黑雷',swift,dance,storm],
  moth:['振翅 蛾粉迷舞 朔月',watch,dance,eclipse],
  bull:['铁角 蛮力狂暴 山崩',shell,fury,fang],
  gear:['咬合 齿轮超载 零时暴走',coil,rush,clock],
  grove:['汲根 缠枝 万木回春',tide,bastion,thorn],
  drake:['鳞焰 逆鳞狂暴 天陨',coil,fury,blaze],
  knight:['铸甲 负咒 断月',shell,crush,last],
  wolf:['逐猎 血嚎 孤狼',hunt,thirst,last],
  cat:['猫步 双尾追月 七命',edge,rush,storm],
  rider:['空盔 狂奔 行刑',watch,fury,fang],
  shrine:['结界 神降 焚灵',watch,scorch,blaze],
  bone:['白骨衣 渡魂 黄泉还生',tide,feast,flood],
  harpy:['风切 振羽 裂空',swift,rush,fang],
  bishop:['静默 圣壁 终祷',shell,bastion,eclipse],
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
  coral:['潮甲 沉钟 海啸',coil,bastion,winter],
  butterfly:['金粉 振翅 暮光',swift,dance,eclipse],
  mantis:['伏击 弃甲 断首',hunt,crush,fang],
  spore:['寄生 蔓延 碧棘',sip,feast,winter],
  rose:['花苞 花墙 千瓣绽放',tide,bastion,flood],
  volt:['感电 雷涌 天罚',kindle,dance,blaze],
  sand:['漏刻 流沙逆转 砂葬',edge,dance,clock],
  beetle:['鞘甲 甲胄展开 霜蓝壁垒',shell,fury,winter],
  horologe:['上弦 加速擒纵 午夜超频',watch,dance,clock],
  oni:['鬼力 鬼神狂暴 焚城',hunt,fury,blaze],
  ash:['残火 燃魂 灰烬新生',kindle,thirst,flood],
  weaver:['结网 捕食 赤丝绞杀',edge,feast,thorn],
  queen:['血杯 王怒 无月加冕',sip,fury,last]
}
const labels={atk:'攻击',def:'防御',speed:'速度',heat:'追击加热',chase:'追击伤害',ward:'命中生盾',drain:'伤害吸血',pierce:'无视防御'}
const describe=buff=>Object.entries(buff).map(([key,v])=>labels[key]+(v>0?'+':'')+v+'%').join(' · ')

export function phaseSkills(style,skills,trial=-1){
  const [names,...buffs]=styles[style]
  return [.9,.4,.1].map((hp,i)=>{
    const skill=skills[i],hits=skill.hits||1
    const buff={...buffs[i]}
    let title=names.split(' ')[i]
    if(trial>=0){
      const [prefix,k,v]=[['秘王','atk',10],['镜影','speed',12],['遗忘者','heat',6]][trial]
      title=prefix+'·'+title
      buff[k]=(buff[k]||0)+v
    }
    const power=[2.6,3.1,3.6][i]
    return {id:'phase_'+(i+1),hp,enabled:true,name:skill.name,title,buff,bonus:describe(buff),
      power,hits,targetMode:'all',targetSide:'player',
      description:'蓄力 '+Math.round(power*100)+'%攻击力'+(hits>1?'（共'+hits+'击）':'')+'，受余热易伤影响。'}
  })
}
export const shieldSize=e=>Math.ceil(e.maxhp/2)
export const vulnerability=50
export const shieldFactor=card=>card?.move?.finish?3:1
export const shieldRule='紫盾值为首领最大生命的 50%。终结技对紫盾造成 3 倍伤害。破盾打断蓄力，本回合可继续连击，后续伤害提高 '+vulnerability+'%。交回合时紫盾仍在，首领立即释放蓄力技。'
