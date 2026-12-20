import {abs} from './geometry.js'

export const rise=4.48

// The western lift docks outside the wall. Only its bridges share a footprint.
// Select by height as the player moves, including on saves made on a bridge.
export function spire(area,span){
  if(!area.id)return {stops:[],height:()=>undefined}
  const count=area.baseFloors,center=-Math.floor((count-1)/2)*area.pitch*span
  const stops=area.floors.map((name,i)=>({name,h:i*rise,level:i+1,x:center,z:21.34,exit:-i*area.pitch*span}))
  // The street-level gangway runs beside the south gate's sliding leaves.
  if(area.id===1)stops[0].exit=-span
  function height(x,z,y,tread=false){
    if(z<11.3999||z>23.56||!Number.isFinite(y))return
    const s=stops[Math.round(y/rise)]
    if(!s)return
    if(abs(x-s.exit)<=1.94&&z<=17.2 ||
      z>=13.32&&z<=17.2&&x>=Math.min(s.exit,center)-1.94&&x<=Math.max(s.exit,center)+1.94 ||
      abs(x-center)<=2.94&&z>=13.32)return s.h
  }
  return {x:center,z:25.57,stops,height}
}
