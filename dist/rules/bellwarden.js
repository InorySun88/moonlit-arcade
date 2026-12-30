import {phaseSkills} from './boss-phases.js'

// Optional exhibition. No room, lord key, contract or campaign drops.
export function bellwarden(base,technique){
  const id='raid_bellwarden',art='art/'+id
  const phases=Object.fromEntries(Object.entries(base.phases).map(([key,p])=>
    [key,{...p,art:art+(key==='normal'?'':'_'+key)+'.webp'}]))
  const {kind,weakness,resist,pattern,bossRules,levelScaling,imbalance}=base
  return {id,name:'熔钟铁巨人',zone:1,classification:'boss',raid:true,kind,weakness,resist,pattern,
    hp:680,hpFactor:7,atk:14,def:6,speed:91,levelScaling,imbalance,
    bossRules:{...bossRules,ragePerTurn:52,rageFromDamage:95,burstSpeed:1.22},art:phases.normal.art,phases,
    notes:'凯旋大道上，守军曾熔掉最后一口城钟，铸了一把断桥剑。那夜之后，每逢钟响，石路便往下沉一寸。',
    randomSkills:[technique('bell_slash',['拖刃横斩',1.1]),technique('bell_ram',['盾肩冲撞',1.24]),
      technique('bell_echo',['撞钟回斩',.67,2]),technique('bell_guard',['铁壁横架',0,1,'ward'])],
    thresholds:phaseSkills('bellwarden',[{name:'震钟破阵'},{name:'撞钟回斩',hits:2},{name:'终钟断城',hits:2}]),
    burstSkill:technique('bell_burst',['终钟断城',1.16,2])}
}
