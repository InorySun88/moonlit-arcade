import {phaseSkills} from './boss-phases.js'

export const rimepyreId='raid_rimepyre'

// These lookups serve the battle rules and the opponent picker. Only campaign
// creatures belong in the enumerated journal, encounter pools and save snapshots.
export function registerRimepyre(G,technique){
  const id=rimepyreId,monsters=G.getContent().monsters
  const {kind,weakness,resist,pattern,bossRules,levelScaling,imbalance}=monsters.lord_6
  const phases={}
  for(const [key,phase] of Object.entries(monsters.lord_0.phases))
    phases[key]={...phase,art:'art/'+id+(key==='normal'?'':'_'+key)+'.webp'}
  const dragon={
    id,name:'霜烬双首龙',zone:6,classification:'boss',practiceOnly:true,
    kind,weakness,resist,pattern,bossRules,levelScaling,imbalance,
    hp:630,hpFactor:7,atk:16,def:5,speed:101,phases,art:phases.normal.art,
    notes:'浮庭长桥一夜落了两场雪。霜冠落下的雪封住了桥面，熔角扬起的灰烬却把石栏烧成了琉璃。',
    randomSkills:[
      technique('rimepyre_fang',['霜牙突噬',1.05,1,'slow']),
      technique('rimepyre_bite',['交错撕咬',.68,2]),
      technique('rimepyre_sweep',['钩月尾扫',1.38]),
      technique('rimepyre_guard',['敛翼护心',0,1,'ward'])
    ],
    thresholds:phaseSkills('rimepyre',[{name:'交错撕咬',hits:2},{name:'双星俯冲',hits:2},{name:'寒焰交蚀',hits:2}]),
    burstSkill:technique('rimepyre_burst',['寒焰交蚀',1.15,2])
  }
  Object.defineProperty(monsters,id,{value:dragon})
  Object.defineProperty(G.MONSTERS,id,{value:{...dragon,family:G.MONSTERS.lord_6.family,demoStats:dragon}})
}
