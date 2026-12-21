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
