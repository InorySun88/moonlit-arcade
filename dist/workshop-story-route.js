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
  // A foot approaching a diagonal bend can enter an adjoining cell that the
  // centre-line never crosses. Give such cells the same physical route, not
  // the ordinary room-centre arrow. No centre connector is assumed safe.
  route={map,points,lengths,entries,byCell,blocks:map.blocks.length,last:map.blocks.at(-1),plans:new WeakMap(),
    safe(a,b){
      // Other 85 cells may guide to the known detour via an actual safe
      // centre connector. No false centre link is offered through the pit.
      const key=a.u+','+a.v+'>'+b.u+','+b.v
      if(!edges.has(key))edges.set(key,straight(map,point(map,a.x,a.z),point(map,b.x,b.z),.29))
      return edges.get(key)
    }}
  for(const t of map.zones.get(85).cells){
    if(byCell.has(t))continue
    const best=projection(route,t)
    if(best.gap>7.6)continue
    const e=entries.find(e=>e.end>=best.s)||entries.at(-1)
    const alias={tile:t,start:e.start,end:e.end,index:e.index,next:e.tile}
    route.byCell.set(t,alias)
  }
  route.aliases=[...byCell.values()].filter(e=>!entries.includes(e))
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
function projection(route,p){
  let best
  for(let i=1;i<route.points.length;i++){
    const a=route.points[i-1],b=route.points[i],base=route.lengths[i-1],d=route.lengths[i]-base
    const u=clamp(((p.x-a.x)*(b.x-a.x)+(p.z-a.z)*(b.z-a.z))/(d*d),0,1)
    const s=base+d*u,q=atProgress(route,s),gap=distance(p,q)
    if(!best||gap<best.gap-1e-6||Math.abs(gap-best.gap)<1e-6&&s>best.s)best={s,q,gap}
  }
  return best
}
const gapFrom=(p,a,b)=>{
  const d=distance(a,b),u=d?clamp(((p.x-a.x)*(b.x-a.x)+(p.z-a.z)*(b.z-a.z))/(d*d),0,1):0
  return Math.hypot(p.x-a.x-(b.x-a.x)*u,p.z-a.z-(b.z-a.z)*u)
}
function remaining(route,s){return route.points.filter((q,i)=>route.lengths[i]>s+.025)}
function connect(route,p){
  const best=projection(route,p),end=route.lengths.at(-1),high=Math.min(end,best.s+3.2),low=Math.max(0,best.s-3.2)
  // On the measured route, keep every actual bend rather than cut corners.
  if(best.gap<.10){const out=remaining(route,best.s);if(!out.length||straight(route.map,p,out[0]))return out}
  const options=[best.s,high,low,...route.lengths.filter(s=>s>=low&&s<=high)]
  for(let s=high;s>=low;s-=.20)options.push(s)
  const check=(from,s)=>{const q=atProgress(route,s),tail=remaining(route,s);return straight(route.map,from,q)&&(!tail.length||straight(route.map,q,tail[0]))}
  options.sort((a,b)=>b-a)
  for(const s of options)if(check(p,s))return [atProgress(route,s),...remaining(route,s)]
  // A player may already be on the far side of a jutting fragment. Find a
  // short, physically walked connector to the measured line. Search only
  // nearby standing positions, never teleport, modify terrain or write state.
  const pitch=.32,limit=15,queue=[{x:p.x,y:p.y,z:p.z,u:0,v:0,prev:null}],seen=new Set(['0,0'])
  for(let i=0;i<queue.length&&i<650;i++){
    const from=queue[i],b=projection(route,from)
    if(i&&b.gap<1.1&&check(from,b.s)){
      const join=[];for(let n=from;n.prev;n=n.prev)join.push(n)
      return [...join.reverse().map(({x,y,z})=>({x,y,z})),atProgress(route,b.s),...remaining(route,b.s)]
    }
    for(const [du,dv] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
      const u=from.u+du,v=from.v+dv,key=u+','+v
      if(Math.abs(u)>limit||Math.abs(v)>limit||seen.has(key))continue
      const q=point(route.map,p.x+u*pitch,p.z+v*pitch)
      if(!straight(route.map,from,q))continue
      seen.add(key);queue.push({...q,u,v,prev:from})
    }
  }
  return []
}
export function storyCourtPoints(path,p){
  const route=path?.storyDetour,e=path?.storyInterval
  if(!route||!e||!p)return null
  let plan=route.plans.get(p)
  // Keep a connector as the actor walks it. Recomputing nearest curve on
  // each frame can flip across a convex turn, walking in a loop. Replan only
  // after a real deviation, or on a new actor/map loaded from Continue.
  if(!plan||plan.points.length&&gapFrom(p,plan.start,plan.points[0])>.32||!plan.points.length&&distance(p,plan.start)>.32){
    plan={start:{...p},points:connect(route,p)};route.plans.set(p,plan)
  }
  while(plan.points.length&&distance(p,plan.points[0])<.045){plan.start=plan.points.shift()}
  return plan.points
}
