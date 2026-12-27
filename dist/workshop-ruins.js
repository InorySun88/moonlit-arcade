// Opt-in Chapter 01 greybox. Keep the real room/cell IDs, original actors, events and guards.
// This file is map data and geometry only: no story, encounters, save or battle mutation.
export const ruinsVersion='01'
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const spot=(z,id,u,v)=>z.get(id)?.cells.find(t=>t.u===u&&t.v===v)
export function ruinEdges(links,pair){
  // The cracked-wall entrance now opens into the trip-hammer hall before the first climb.
  links.delete(pair(754,755)); links.add(pair(754,751))
  // A collapsed mixing bay and a lateral gallery replace two long planar detours.
  links.add(pair(751,763));links.add(pair(789,792))
  links.add(pair(973,972));links.add(pair(940,946))
}
// Slabs and guard collision are made from the same cut; centre lines remain ordinary walk space.
// Offset from the centre so existing cell-centre checkpoints and authored scene marks stay legal.
export const opening={lo:.55,hi:3.48}
export const openings=[[-3.48,-.55],[.55,3.48]]
export function cutPanels(x,z,half=3.8){
  const {lo:a,hi:b}=opening, xs=[-half,-b,-a,a,b,half],zs=[-half,a,b,half],s=[]
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)if((i!==1&&i!==3)||j!==1)s.push([x+(xs[i]+xs[i+1])/2,z+(zs[j]+zs[j+1])/2,xs[i+1]-xs[i],zs[j+1]-zs[j]])
  return s
}
export function installRuins(zones,arches,w,block,walls){
  const shafts=[], drops=[], lifts=[]
  // An old save can walk out of the single decommissioned forge passage, not re-enter it.
  for(const e of walls)if(e.block&&[754,755].includes(e.cell.id)&&[754,755].includes(e.other?.id)&&e.cell.id!==e.other.id)e.block.late=true
  for(const {name,u,v,ids,from,to,reverse,low,high,color,material} of [
    {name:'锻厅检修梯',u:54,v:37,ids:[751,789,820,851],from:796,to:789,low:751,high:820,color:0xf7b567,material:'forge'},
    {name:'坠钟架回梯',u:53,v:55,ids:[881,905,940,973],from:902,to:905,reverse:true,low:905,high:940,color:0x83dbe7,material:'clock'}
  ]){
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
    const a=spot(zones,low,u,v),b=spot(zones,high,u,v)
    const lift={key:material==='forge'?'ruins:forge-service-ladder':'ruins:bell-return-latch',
      name,en:material==='forge'?'Forge service ladder':'Bell-frame return ladder',trigger:reverse?a:b,foot:reverse?b:a,
      low:a,high:b,ruin:s,open:false}
    lifts.push(lift);w.ladders.push(lift);w.devices.push(lift)
    const edge=arches.find(e=>(e.cell.id===from&&e.other.id===to)||(e.cell.id===to&&e.other.id===from))
    if(!edge)throw Error('Missing ruin lip '+from)
    const f=edge.cell.id===from?edge.cell:edge.other,t=edge.cell===f?edge.other:edge.cell
    const dx=Math.sign(t.x-f.x),dz=Math.sign(t.z-f.z),height=1.72
    const d={edge,from:f,to:t,dx,dz,height,material,name:material==='forge'?'落到检修阳台':'落入旧斜槽'}
    edge.ruinDrop=f.ruinDrop=d;f.drop=t;drops.push(d)
    // The final lip is traversed by interaction, not walking through a wall in reverse.
    Object.assign(block(edge.x,edge.z,dx?.13:2.19,dx?2.19:.13,height),{layer:f.h,late:true})
  }
  // Replace the old stairs with walkable, sloping debris/timber/roof sections.
  for(const e of arches)if(e.stair){
    const ids=[e.cell.id,e.other.id],west=ids.some(id=>id>=86&&id<=88),east=ids.some(id=>id>=89&&id<=91)
    if(west||east)e.stair.ruinRamp=west?'forge':'clock'
  }
  w.ruins={shafts,drops,lifts}
  return w.ruins
}
// The run-up ramps start flush from any side. A continuous bevel prevents one-step spikes;
// the centre crest stops under the real portal spring. The landing keeps the original floor.
export function lipLevel(d,x,z){
  const {edge,dx,dz}=d,back=(edge.x-x)*dx+(edge.z-z)*dz,side=Math.abs((x-edge.x)*dz-(z-edge.z)*dx)
  if(back<0||back>6||side>=2.0)return d.from.h
  return d.from.h+d.height*clamp(1-back/6)*clamp((2.0-side)/1.4)
}
export function reachableLip(d,x,z){
  const a=(d.edge.x-x)*d.dx+(d.edge.z-z)*d.dz,b=Math.abs((x-d.edge.x)*d.dz-(z-d.edge.z)*d.dx)
  return a>=0&&a<1.55&&b<.78
}
export function ruinArrival(d){
  return {x:d.edge.x+d.dx*1.83,y:d.to.h,z:d.edge.z+d.dz*1.83}
}
export function ruinLookout(t){
  const s=t?.ruinShaft;if(!s)return
  const {x,z,cells,material}=s,clock=material==='clock'
  const far=t===(clock?cells.at(-1):cells[0]),near=t===(clock?cells[0]:cells.at(-1))
  if(!far&&!near)return
  if(near)return {en:clock?'Examine the armillary':'Examine the broken hoist',zh:clock?'近看井底星仪':'近看断裂的运料设施',
    target:{ruin:true,eye:{x:x-2.49,y:t.h+1.66,z:z-.94},x:x+(clock?1.025:2.022),focus:clock?cells[0].h+2.617:cells.at(-1).h+1.046,z:z+(clock?1.951:1.811)}}
  const eye={x:x+(clock?2.83:3.18),y:t.h+1.68,z:z+1.36}
  return {en:clock?'Look down the open shaft':'Follow the broken hoist',zh:clock?'俯看井底星仪':'仰看断裂的运料设施',
    target:{ruin:true,eye,x:x+(clock?1.12:3.12),focus:clock?cells[0].h+2.58:cells.at(-1).h+1.23,z:z+(clock?1.87:2.06)}}
}
export function ladderAxis(g){
  return {x:g.low.x+2.20,z:g.low.z+1.40,nearX:g.low.x+2.20,nearZ:g.low.z+.27}
}


// Keep the existing first-visit risk rate but on the new mandatory cells, not the abandoned
// detour. These masks are verified against the closed, fresh per-storey route. Side trips
// and returns stay full rate; no enemy, damage, XP or encounter roll is changed.
const newSpine = [[778,[[751,3],[754,5],[755,0],[756,0],[759,0],[760,7]]],[807,[[781,0],[782,0],[783,0],[785,0],[786,0],[789,32]]],[960,[[961,0],[966,0],[969,0],[970,0],[972,3],[973,5],[974,0],[978,0],[980,0],[982,0],[983,0],[984,0],[985,0],[986,0],[988,0],[989,0]]],[953,[[934,1],[940,9],[941,0],[942,0],[946,5],[949,5],[950,0],[951,0]]],[929,[[910,30],[917,105]]]]
export function moveRuinPacing(zones){
  for(const [source,edits] of newSpine){const pace=zones.get(source).workshopPace
    for(const [id,mask] of edits){const z=zones.get(id);z.workshopPace=mask?pace:undefined
      z.cells.forEach((t,i)=>{t.workshopPace=mask&(1<<i)?pace:undefined})}
  }
}
