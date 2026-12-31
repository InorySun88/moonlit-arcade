// Phase-six courtyard navigation only: the authored two-bank geometry has
// an eight-metre core that must never be treated as a walkable room centre.
// These real waypoints were measured against the furnished #610 R2 map at
// radius .44 (the player walks with .29), without moving any terrain.
const bends=[[-12,-421],[-2.5,-432.02],[6.62,-439.24],[7,-439.62],
  [6.24,-446.08],[7,-449.5],[7.76,-450.64],[7.6,-456]]
const cached=new WeakMap(),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const point=(map,x,z)=>({x,z,y:map.floor(x,z,false,0)})
// Query only; never move the game actor, call enter(), advance risk or write a
// story receipt. A failed connector cannot advertise a shortcut through stone.
function straight(map,a,b,r=.29){
  const p={x:a.x,y:a.y,z:a.z},limit=Math.ceil(distance(a,b)/.11)+3
  if(!map.clear(b.x,b.z,r,0,b.y))return false
  for(let i=0;i<limit;i++){
    const d=distance(p,b);if(d<.012)return true
    const f=Math.min(1,.11/d),dx=(b.x-p.x)*f,dz=(b.z-p.z)*f,x=p.x+dx,z=p.z+dz
    map.walk(p,dx,dz,r)
    if(Math.hypot(p.x-x,p.z-z)>.025)return false
  }
  return false
}
export function storyCourtDetour(map,destination){
  const c=map.curtain
  if(!c?.story?.split||c.story.astrology||destination!==c.storyEntrance?.cell)return null
  let route=cached.get(map)
  if(route&&route.blocks===map.blocks.length&&route.last===map.blocks.at(-1))return route
  const points=bends.map(([x,z])=>point(map,x,z)),lengths=[0],entries=[],byCell=new Map(),edges=new Map()
  for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+distance(points[i-1],points[i]))
  // The route may turn several times inside a single room cell. Preserve its
  // progress interval, not a fake series of cell-centre straight lines.
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],d=distance(a,b),n=Math.ceil(d/.04)
    for(let k=0;k<=n;k++){
      const u=k/n,z=a.z+(b.z-a.z)*u,x=a.x+(b.x-a.x)*u,p=point(map,x,z),t=map.at(x,z,p.y),at=lengths[i-1]+d*u
      if(t?.id!==85)continue
      const last=entries.at(-1)
      if(last?.tile===t){last.end=at;continue}
      if(byCell.has(t))continue // this authored route never loops through a prior cell
      const e={tile:t,start:at,end:at,index:entries.length};entries.push(e);byCell.set(t,e)
    }
  }
  for(let i=0;i<entries.length-1;i++)entries[i].next=entries[i+1].tile
  route={map,points,lengths,entries,byCell,blocks:map.blocks.length,last:map.blocks.at(-1),joins:new Map(),
    safe(a,b){
      // Other 85 cells may guide to the known detour via an actual safe
      // centre connector. No false centre link is offered through the pit.
      const key=a.u+','+a.v+'>'+b.u+','+b.v
      if(!edges.has(key))edges.set(key,straight(map,point(map,a.x,a.z),point(map,b.x,b.z),.29))
      return edges.get(key)
    }}
  cached.set(map,route)
  return route
}
function segmentAt(route,s){
  let i=1;while(i<route.lengths.length-1&&route.lengths[i]<s)i++
  return i
}
function atProgress(route,s){
  const i=segmentAt(route,s),a=route.points[i-1],b=route.points[i],u=clamp((s-route.lengths[i-1])/(route.lengths[i]-route.lengths[i-1]),0,1)
  return point(route.map,a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u)
}
export function storyCourtPoints(path,p){
  const route=path?.storyDetour,e=path?.storyInterval
  if(!route||!e||!p)return null
  const low=Math.max(0,e.start-.15),high=Math.min(route.lengths.at(-1),e.end+.15)
  let best
  for(let i=1;i<route.points.length;i++){
    const a=route.points[i-1],b=route.points[i],base=route.lengths[i-1],d=route.lengths[i]-base
    if(route.lengths[i]<low||base>high)continue
    const u=clamp(((p.x-a.x)*(b.x-a.x)+(p.z-a.z)*(b.z-a.z))/(d*d),Math.max(0,(low-base)/d),Math.min(1,(high-base)/d))
    const s=base+d*u,q=atProgress(route,s),gap=distance(p,q)
    if(!best||gap<best.gap-1e-6||Math.abs(gap-best.gap)<1e-6&&s>best.s)best={s,q,gap}
  }
  if(!best)return []
  const out=[]
  if(best.gap>.10){
    // A saved player can be off the guidance line yet in the same cell.
    // Find a real local connector once per small location bin; if rubble
    // blocks every candidate no arrow is drawn through it.
    const id=e.index+':'+Math.round(p.x*8)+','+Math.round(p.z*8)
    let join=route.joins.get(id)
    if(join===undefined){
      const candidates=[best.s]
      for(let s=low;s<=high;s+=.28)candidates.push(s)
      candidates.sort((a,b)=>distance(p,atProgress(route,a))-distance(p,atProgress(route,b)))
      join=candidates.find(s=>straight(route.map,p,atProgress(route,s)))??false
      // Bound memory under repeated exploration of this temporary phase.
      if(route.joins.size>512)route.joins.clear()
      route.joins.set(id,join)
    }
    if(join===false)return []
    best.s=join;out.push(atProgress(route,join))
  }
  for(let i=1;i<route.points.length;i++)if(route.lengths[i]>best.s+.06)out.push(route.points[i])
  return out
}
