import {phaseSkills} from './boss-phases.js'

// Training opponent only. No map room, contract, loot table or campaign cooldown.
export function tidemaw(base,technique){
  const id='raid_tidemaw',art='art/'+id
  const phases=Object.fromEntries(Object.entries(base.phases).map(([key,p])=>
    [key,{...p,art:art+(key==='normal'?'':'_'+key)+'.webp'}]))
  return {
    id,name:'沉渊巨妖',zone:5,raid:true,arenaX:460,classification:'boss',kind:'monster',
    art:phases.normal.art,phases,weakness:'light',resist:'dark',pattern:base.pattern,
    hp:1170,hpFactor:7,atk:19,def:5,speed:112,levelScaling:.12,pursuit:['逆流抽击',11,.74],
    bossRules:{...base.bossRules,ragePerTurn:29,burstTurns:2},
    imbalance:{...base.imbalance,max:76},
    randomSkills:[technique('tidemaw_lash',['裂潮抽击',1.13]),
      technique('tidemaw_pair',['双腕绞潮',.72,2]),technique('tidemaw_guard',['合壳',0,1,'ward'])],
    thresholds:phaseSkills('tidemaw',[{name:'卷锚重摔'},{name:'双腕绞潮',hits:2},{name:'沉船涡眼'}]),
    burstSkill:technique('burst_ultimate',['沉船涡眼',2.08])
  }
}
