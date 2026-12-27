// A bay is 7.6 m. Save the hidden target along with progress; reading the
// indicator, loading, or walking in a safe area must never reroll it.
import {span} from './area.js'
export function riskBand(risk){
  const ratio=risk?risk.distance/risk.target:0
  return ratio>=.78?'high':ratio>=.45?'rising':'low'
}
export function advanceRisk(log,metres,roll){
  if(!(metres>0&&Number.isFinite(metres)))return false
  const risk=log.fieldRisk??={distance:0,target:span*(12+Math.floor(roll()*10))}
  risk.distance=Math.min(risk.target,risk.distance+metres)
  return risk.distance>=risk.target
}

// Only marked cells on the required workshop loops get a first-pass allowance.
// Keep the remaining real metres in the room record, which already survives
// v7 Continue and prayer checkpoints. Never refill it on re-entry or combat.
export function prepareWorkshopPacing(state,tile,room,fresh){
  const pace=tile.zone.workshopPace
  if(!pace||room.workshopFirstPass||pace.complete(state))return
  const remaining=room.workshopFirstPass={}
  for(const t of tile.zone.cells)if(t.workshopPace&&(fresh||!room.visited[t.cell]))
    remaining[t.cell]=span
}
export function workshopRiskMetres(state,tile,metres){
  const pace=tile.workshopPace
  if(!pace||!(metres>0&&Number.isFinite(metres))||pace.complete(state))return metres
  const remaining=state.roomExploration.rooms[state.zone+':'+tile.id]?.workshopFirstPass
  const left=remaining?.[tile.cell]
  // A visited legacy cell, or an exhausted allowance, keeps ordinary risk.
  if(!(left>0&&left<=span))return metres
  const used=Math.min(left,metres)
  if(used===left)delete remaining[tile.cell]
  else remaining[tile.cell]=left-used
  return metres-used+used*pace.scale
}
