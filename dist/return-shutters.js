// Cut just the off-centre clear span. The wall, its fixtures and the solid
// piers stay put on either orientation; only the aperture has a moving leaf.
export function offsetShutter(walls,block,trigger,back,{offset,half,key,name,oneWay=false}){
  const face=walls.find(e=>e.cell===trigger&&e.other===back||e.other===trigger&&e.cell===back)
  if(!face||face.h!==face.base||face.seal||!face.block)throw Error('Invalid return shutter '+key)
  const slab=face.block,axis=face.nx?'z':'x',extent=face.nx?'rz':'rx',mid=face[axis]+offset
  const edge={...face,[axis]:mid},clearance=2.4
  const g={key,name,trigger,back,edge,clearance,oneWay,half,open:false,
    piers:[[face[axis]-slab[extent],mid-half],[mid+half,face[axis]+slab[extent]]]}
  face.seal=edge.seal=trigger.returnShutter=back.returnShutter=g
  for(const [l,r] of g.piers){
    const centre=(l+r)/2,radius=(r-l)/2
    const pier=face.nx?block(face.x,centre,slab.rx,radius,slab.top):block(centre,face.z,radius,slab.rz,slab.top)
    pier.layer=face.base
  }
  Object.assign(slab,{[axis]:mid,[extent]:half,top:clearance,gate:g})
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
// The console and jambs stay on their original footprints. While this leaf
// is down, leave room on BOTH sides for the fully skinned running body.
export const diningSetback=1.24
function inDiningShoulder(g,x,z,y){
  return !!g&&!g.open&&Math.abs(y-g.edge.base)<.54&&
    Math.abs(x-g.edge.x)<diningSetback&&Math.abs(z-g.edge.z)<g.half+1
}
export function diningApproachBlocked(g,x,z,y,from){
  if(!from||!inDiningShoulder(g,x,z,y))return false
  const a=from.x-g.edge.x,b=x-g.edge.x
  // A pre-hatch pose can walk out sideways or back into its own room.
  return !inDiningShoulder(g,from.x,from.z,from.y)||a*b<0||Math.abs(b)<Math.abs(a)-1e-6
}
export function retainDiningFeet(map,t,p){
  const g=map.curtain?.diningReturn
  if(!g||(t!==g.trigger&&t!==g.back)||!inDiningShoulder(g,p.x,p.z,p.y))return true
  const x=g.edge.x+(t===g.trigger?-1:1)*(diningSetback+.012)
  // Try the shortest straight retreat first. At a cabinet corner, slide on
  // the same floor before retreating; never sweep through a furnishing.
  for(let i=0;i<=26;i++)for(const sign of i?[-1,1]:[0]){
    const q={x:p.x,y:p.y,z:p.z},dz=sign*i*.08,toZ=p.z+dz
    if(i)map.walk(q,0,dz,.29)
    if(Math.abs(q.z-toZ)>.015||map.at(q.x,q.z,q.y)!==t)continue
    map.walk(q,x-q.x,0,.29)
    if(Math.abs(q.x-x)<.015&&Math.abs(q.y-p.y)<.015&&map.at(q.x,q.z,q.y)===t&&
       map.clear(q.x,q.z,.29,0,q.y)&&!inDiningShoulder(g,q.x,q.z,q.y)){
      p.x=q.x;p.z=q.z;return true
    }
  }
  return false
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
