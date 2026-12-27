// Physical first-chapter areas, not player level, time spent, or room-number order.
// sectionOf is also the atlas classification: observatory floors are entered top-down.
import {sectionOf} from './outer-wall-plan.js'
export const outerLordLevel=9
const barracks=[1,1,2],earlyWorks=[2,2,3],upperWorks=[2,3,4],late=[4,5,6]
// Common, seasoned, rare. Ordinary rolls never alter encounter rate or monster identity.
const bands=[barracks,barracks,late,late,earlyWorks,earlyWorks,upperWorks,upperWorks,
  late,late,late,late,late,late,late,late]
export function fieldFoeLevel(tile,{roamingRoll,opening,hidden,champion,lord}={}){
  if(opening||hidden)return // preserve the tutorial and optional secret trials
  if(lord)return outerLordLevel
  if(champion)return 5
  const [normal,seasoned,strong]=bands[sectionOf(tile.zone)]||barracks
  if(roamingRoll===undefined)return tile.id===8?2:normal
  // A physical 1/8 strong roll; no extra RNG draw or saved counter. Re-entering
  // with a rejected battle/Continue reuses the exact same original roll.
  return roamingRoll>=.875?strong:roamingRoll>=.5?seasoned:normal
}
