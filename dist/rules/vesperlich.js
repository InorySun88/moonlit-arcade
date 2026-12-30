import {phaseSkills} from './boss-phases.js'
import {G,catalog} from '../rpg.js'

const id='raid_vesperlich',art='art/'+id
const {kind,weakness,resist,pattern,bossRules,imbalance}=catalog.monsters.lord_3
const phases=Object.fromEntries(['normal','charge','broken','special','burst','ultimate','burst_ultimate'].map((key,i)=>
  [key,{name:['守卷','咏唱','星晦','星矛','双曜','倒悬','星葬'][i],art:art+(i?'_'+key:'')+'.webp'}]))
function move(key,name,power,hits=1){
  return {id:id+'_'+key,enabled:true,name,power,hits,targetMode:'single',effects:[],
    description:Math.round(power*100)+'%攻击力'+(hits>1?' × '+hits:'')}
}
export const vesperlich={
  id,name:'葬星巫皇',zone:3,raid:true,classification:'boss',kind,weakness,resist,pattern,
  hp:224,hpFactor:20,atk:14,def:5,speed:107,levelScaling:.12,
  bossRules:{...bossRules,ragePerTurn:27},imbalance:{...imbalance,max:74},
  art:phases.normal.art,phases,notes:'每当一颗星熄灭，他便在藏书库里合上一本书。天球仪倒悬时，击破紫盾可阻止星核坠落。',
  randomSkills:[move('rake','指骨横掠',1.06),move('lance','星矛穿刺',1.28),move('twins','双曜交错',.61,2),
    {...move('guard','缄页',0),targetMode:'self',description:'获得135%攻击力的护盾',effects:[{op:'shield',amount:1.35}]}],
  thresholds:phaseSkills('vesperlich',[{name:'星衡封卷'},{name:'双曜交错',hits:2},{name:'星墓倒悬'}]),
  burstSkill:move('burst','星墓倒悬',1.92)
}
// Campaign encounters and saves enumerate the whole catalogue. Only an explicit match owns this entry.
Object.defineProperty(catalog.monsters,id,{value:vesperlich})
Object.defineProperty(G.MONSTERS,id,{value:{...vesperlich,family:G.MONSTERS.lord_3.family,demoStats:vesperlich}})
