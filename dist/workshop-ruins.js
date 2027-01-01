import {installForge} from './royal-breach.js'
import {installPassages,ruinLinks,fallPose,fallProx} from './workshop-ruins-paths.js'
import {V} from './geometry.js'
import {offsetShutter} from './return-shutters.js'
import {starFrame} from './star-frame.js'
// Chapter 01 ruined workshop layout. Keep the real room/cell IDs, original actors, events and guards.
// This file is map data and geometry only: no story, encounters, save or battle mutation.
export const ruinsVersion='02'
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const spot=(z,id,u,v)=>z.get(id)?.cells.find(t=>t.u===u&&t.v===v)
export const ruinEdges=ruinLinks
// Slabs and guard collision are made from the same cut; centre lines remain ordinary walk space.
// Offset from the centre so existing cell-centre checkpoints and authored scene marks stay legal.
export const opening={lo:.55,hi:3.48}
export const openings=[[-3.48,-.55],[.55,3.48]]
export function cutPanels(x,z,half=3.8){
  const {lo:a,hi:b}=opening, xs=[-half,-b,-a,a,b,half],zs=[-half,a,b,half],s=[]
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)if((i!==1&&i!==3)||j!==1)s.push([x+(xs[i]+xs[i+1])/2,z+(zs[j]+zs[j+1])/2,xs[i+1]-xs[i],zs[j+1]-zs[j]])
  return s
}
export function installRuins(zones,arches,w,block,walls,old=false,cacheReturns=true,astrology=true){
  const {flights,drops,broken,region,locate,exterior,fractures}=installPassages(zones,w,arches,walls,block,old,cacheReturns,astrology),shafts=[],lifts=[]
  for(const {name,u,v,ids,low,high,reverse,color,material,bu,bv} of [
    old?{u:54,v:37,ids:[751,789,820,851]}:
    {name:'运料井回梯',u:51,v:35,ids:[756,783,811,845],low:756,high:783,bu:51,bv:35,reverse:false,color:0xf7b567,material:'forge'},
    {name:'星图厅检修梯',u:53,v:55,ids:[881,905,940,973],low:940,high:973,bu:53,bv:55,reverse:true,color:0x83dbe7,material:'clock'}
  ]){
    if(!astrology&&material==='clock')continue
    const cells=ids.map(id=>spot(zones,id,u,v));if(cells.some(t=>!t))throw Error('Unaligned ruin shaft '+name)
    const {x,z}=cells[0],s={cells,u,v,x,z,color,material}
    cells.forEach((t,n)=>{
      t.ruinShaft=s;t.ruinHole=n>0
      if(!n)return
      const {lo,hi}=opening,center=(hi+lo)/2,extent=(hi-lo)/2
      // Restored saves already inside the old solid floor can escape to either bank; a fresh
      // approach hits the guard, never drops to a deeper scene, even at the lowest LOD.
      for(const side of [-1,1])Object.assign(block(x+side*center,z+center,extent,extent,1.10),{layer:t.h,late:true})
    });shafts.push(s)
    if(old)continue
    const a=locate(low,bu,bv),b=locate(high,bu,bv)
    const lift={key:material==='forge'?'forge:hoist':'ruins:v2:star-gallery',
      name,en:material==='forge'?'Forge service ladder':'Bell-frame return ladder',trigger:reverse?a:b,foot:reverse?b:a,
      low:a,high:b,ruin:s,open:false}
    lifts.push(lift);w.ladders.push(lift);w.devices.push(lift)
  }
  if(old)return w.ruins={flights,drops,shafts,region}
  // The old statue stood on the new upper switchback. Keep the same shrine
  // room and blessing; put its actual model, prompt and pin on the neighbouring
  // supported bay of the same courtyard, not on either broken flight.
  zones.get(858).shrine=locate(858,56,32)
  // Keep the east resting place clear of the landing from the broken deck.
  if(astrology){zones.get(910).shrine=locate(910,55,53)
  zones.get(924).shrine=locate(924,59,54)}
  const lookout=locate(843,53,40),galleryGlimpse=locate(827,56,33);lookout.ruinBalcony=true;galleryGlimpse.ruinGlimpse=true
  const starView=locate(967,52,51);if(astrology)starView.ruinExteriorLook=true;
  // The eastern parapet overlooks the far half of the lost skywalk.
  // Both its gap and the way in through the chart store are real apertures.
  const watch=locate(493,50,55),trigger=w.jump.to,edge=arches.find(e=>e.cell===trigger&&e.other.id===967)
  const crest={x:76,z:-399,h:trigger.h,run:2.64,rise:1.68,half:1.54}
  const cart={key:'ruins:star-cart',name:'星图车',trigger,portal:edge,watch,open:false,
    x:edge.x,z:edge.z+1.07,shift:2.29,mark:V(crest.x+1.93,crest.h+4.92,crest.z+.48)}
  if(astrology){edge.gate=cart
  w.devices.push(cart)
  const close=(x,z,rx,rz,top,gate)=>Object.assign(block(x,z,rx,rz,top),{layer:trigger.h,gate})
  for(const s of [-1,1])close(edge.x+s*1.69,edge.z,.68,.61,4.8)
  close(edge.x,edge.z,1.04,.6,4.8,cart)
  // The wheels stay in the same two collision bins for the whole stroke.
  const body=close(cart.x,cart.z,1.05,.5,2.04)
  Object.defineProperty(body,'x',{get:()=>cart.open?cart.rollingX??cart.x+cart.shift:cart.x})
  Object.assign(block(75.63,-375.59,2.84,.96,2.41),{layer:watch.h})
  for(const s of [-1,1])Object.assign(block(72.2,watch.z+s*2.43,.91,1.37,4.74),{layer:watch.h})
  for(const e of walls)if((e.cell===watch||e.cell.id===493&&e.cell.v===56)&&e.nz===-1||
    e.cell.id===973&&e.cell.u===53&&e.nz===1){
    e.starArcade=true
    e.block.top=.72
  }
  for(const u of [53,54]){
    const t=locate(973,u,56),a=u===53?-3.8:3.8,b=a-Math.sign(a)*crest.run
    t.ruinCrest=crest
    t.ruinCuts=[[-3.8,Math.min(a,b),3.8,Math.max(a,b)]]
  }
  for(const s of [-1,1])close(crest.x+s*(3.8+crest.half)/2,crest.z,(3.8-crest.half)/2,crest.run,1.02)
  }
  const far=[489,491,495].map(id=>zones.get(id).cells[0]);w.ruins={astrology,shafts,drops,flights,lifts,broken,region,lookout,galleryGlimpse,starView,landmarks:far,exterior,fractures,cart,crest}
  if(cacheReturns&&astrology){
    if(!old){
      const gate=offsetShutter(walls,block,locate(878,52,60),locate(877,53,60),
        {key:'lensBoxReturn',name:'镜匣回程小门',offset:-2.2,half:.76,oneWay:true})
      w.lensReturn=gate;w.devices.push(gate);w.seals.push(gate)
      // Keep an old, already-open valve doorway for its saved occupants. A new
      // pull relieves the dining hatch, not the dead-end shortcut next to 917.
      const oldValve=w.seals.find(g=>g.key==='913-907')
      const valve=w.diningValve={key:'diningValve',name:'回流阀',trigger:oldValve.trigger,open:false}
      const hatch=w.diningReturn=offsetShutter(walls,block,locate(910,54,55),locate(907,54,56),
        {key:'diningReturn',name:'凝珠堂检修闸',offset:2.52,half:.75})
      w.oldDiningValve=oldValve
      w.devices.push(valve,hatch);w.seals.push(hatch)
      hatch.flight=flights.find(f=>f.low.id===906&&f.high.id===936)
      hatch.drop=drops.find(d=>d.from.id===940&&d.to===hatch.trigger)
    }
    const frame=starFrame(locate(930,51,52),locate(910,54,52),walls,block)
    w.ruins.clockFrame=frame;drops.push(frame.drop)
  }
  installForge(w,arches,walls,block,locate)
  return w.ruins
}
// The run-up ramps start flush from any side. A continuous bevel prevents one-step spikes;
// the centre crest stops under the real portal spring. The landing keeps the original floor.
export const reachableLip=fallProx
export const ruinArrival=d=>fallPose(d,1)
export function ruinLookout(t){
  if(t?.ruinBalcony)return {en:'Look across the broken outer wall',zh:'眺望断垣、城门楼与对岸工坊',target:{ruin:true,eye:{x:t.x-2.5,y:t.h+1.68,z:t.z-1.5},x:-16,focus:35.2,z:-372.4}}
  if(t?.ruinExteriorLook)return {en:'Look back over the outer gate and fallen wall',zh:'透过占星工坊断墙回望外城',target:{ruin:true,eye:{x:t.x-3.08,y:t.h+1.68,z:t.z-1.25},x:-36.2,focus:34.56,z:-372.4}}
  if(t?.ruinGlimpse)return {en:'Sight the opposite gable through the fallen gallery',zh:'从三层断廊再看对面的占星工坊',target:{ruin:true,eye:{x:t.x+.1,y:t.h+1.68,z:t.z+.08},x:38.65,focus:33.78,z:-372.3}}
  const s=t?.ruinShaft;if(!s)return
  const {x,z,cells,material}=s,clock=material==='clock'
  const far=t===(clock?cells.at(-1):cells[0]),near=t===(clock?cells[0]:cells.at(-1))
  if(!far&&!near)return
  if(near)return {en:clock?'Examine the armillary':'Examine the broken hoist',zh:clock?'近看井底星仪':'近看断裂的运料设施',
    target:{ruin:true,eye:{x:x-2.49,y:t.h+1.66,z:z-.94},x:x+(clock?1.025:2.022),focus:clock?cells[0].h+2.617:cells.at(-1).h+1.046,z:z+(clock?1.951:1.811)}}
  const eye={x:x+(clock?2.83:2.84),y:t.h+1.68,z:z+1.36}
  return {en:clock?'Look down the open shaft':'Follow the broken hoist',zh:clock?'俯看井底星仪':'仰看断裂的运料设施',
    target:{ruin:true,eye,x:x+(clock?1.12:3.12),focus:clock?cells[0].h+2.58:cells.at(-1).h+1.23,z:z+(clock?1.87:2.06)}}
}
export function ladderAxis(g){
  const side=g.fixed?1.12:g.ruin.material==='clock'?-2.20:2.20;return {x:g.low.x+side,z:g.low.z+1.40,nearX:g.low.x+side,nearZ:g.low.z+.27}
}


// Only the actual closed, first-pass route receives its single local pacing allowance.
// Optional and revisited cells have full ordinary risk. Both real guard fights, all
// enemy tables, the RNG, the accumulated field distance and the Continue format are unchanged.
const firstSpines=[[[750,1],[751,3],[754,5],[755,28],[757,2],[759,3],[761,3],[763,1],[791,1],[793,1],[798,3],[799,1],[801,3],[805,7],[812,1],[813,30],[818,1],[827,3],[830,7],[840,3],[841,11],[842,1],[844,1],[845,12]],[[493,3],[874,6],[875,3],[876,14],[877,3],[881,14],[885,14],[886,1],[892,62],[898,3],[899,3],[906,2],[907,28],[908,1],[910,36],[915,4],[917,15],[922,12],[924,3],[926,29],[935,27],[936,5],[940,56],[941,13],[944,2],[948,7],[949,14],[950,3],[951,11],[956,3],[957,1],[965,2],[967,3],[968,7],[969,4],[970,14],[973,11],[974,7],[977,25],[978,28],[979,7],[980,3],[985,3],[987,13]]]
export function moveRuinPacing(zones){
  for(const z of zones.values())if(z.id>=750&&z.id<990){
    z.workshopPace=undefined
    for(const t of z.cells)t.workshopPace=undefined
  }
  firstSpines.forEach((list,n)=>{
    // East includes the broken bridge round trip and the longer gallery turns.
    const pace={scale:n?.23:.15,complete:s=>!!s.visited?.['0:'+(n?92:22)]}
    for(const [id,mask] of list){const z=zones.get(id);z.workshopPace=pace;z.cells.forEach((t,i)=>{if(mask&(1<<i))t.workshopPace=pace})}
  })
}
