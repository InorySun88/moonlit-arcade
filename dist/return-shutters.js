// Both small return shutters occupy a single east–west wall. Preserve its
// centre furnishing, the uncut masonry and the original full wall thickness.
export function offsetShutter(walls,block,trigger,back,{offset,half,key,name,oneWay=false}){
  const face=walls.find(e=>e.cell===trigger&&e.other===back||e.other===trigger&&e.cell===back)
  if(!face||face.nx||face.h!==face.base||face.seal)throw Error('Invalid return shutter '+key)
  const slab=face.block,x=face.x+offset,edge={...face,x},clearance=2.4
  const g={key,name,trigger,back,edge,clearance,oneWay,open:false,
    piers:[[face.x-slab.rx,x-half],[x+half,face.x+slab.rx]]}
  face.seal=edge.seal=trigger.returnShutter=back.returnShutter=g
  for(const [l,r] of g.piers)block((l+r)/2,face.z,(r-l)/2,slab.rz,slab.top).layer=face.base
  Object.assign(slab,{x,rx:half,top:clearance,gate:g})
  return g
}
// Reserve enough room in front of the actual closed leaf for the campaign
// body's boots, sleeves and turn/run poses, not only its point-foot collider.
// The chest-to-porch passage stays raised while the avatar is in this throat.
export const lensPorchSetback=1.24
export const lensPorchHalf=1.48
function inLensPorch(g,x,z,y){
  return !!g?.oneWay&&z<=g.edge.z&&z>g.edge.z-lensPorchSetback&&
    Math.abs(x-g.edge.x)<lensPorchHalf&&Math.abs(y-g.edge.base)<.54
}
export function lensPorchThroat(g,p){
  return !!p&&inLensPorch(g,p.x,p.z,p.y)
}
export function lensReverseBlocked(g,x,z,y,from){
  if(!g?.oneWay||!from||from.z>g.edge.z)return false
  // Never enter this shoulder from the porch, including from either side.
  // A body already travelling through it may continue or step out, never reverse.
  return inLensPorch(g,x,z,y)&&(!lensPorchThroat(g,from)||z>from.z)
}
export const nearShutter=(g,p)=>!!p&&Math.hypot(p.x-g.edge.x,p.z-g.edge.z)<1.55

// A generic map/room visit is not proof of any of the three conditions.
// Read only the actual lever, the paid chest cell, and the original porch tile.
export function earnedLensReturn(state){
  const log=state.roomExploration,r=log?.rooms?.['0:878'],event=r?.events?.[2]
  const porch=log?.rooms?.['0:877']
  // Continue checks the saved feet *before* expanding quiet cells. Cell 1,
  // if packed, has to be the first inclusive range in the validated stream.
  const seen=porch?.visited?.[1]===true||porch?.quietRanges?.[0]===1||porch?.quiet?.includes(1)
  return !!(log?.wallDoors?.['899-895']&&r?.rewardClaimed&&event?.kind==='room-treasure'&&
    event.status==='done'&&seen)
}
