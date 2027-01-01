// Foot travel in the authored bouts, not the travel of the weapon, an arrow or a shadow.
// Unlisted moves retain their authored in-place / out-and-back performance. "cross"
// is a change of side relative to the actual start, never relative to the screen.
import {V} from './geometry.js'
const groups={
  cross:'katana_swallow katana_great_swallow katana_mirror_reflect katana_mirror_shatter katana_mirror_thousand arts_twilight_6 arts_swarm_1 arts_swarm_5 arts_swarm_7 arts_swarm_10 arts_sleight_1 arts_sleight_8 arts_sleight_9 arts_lastlight_3 tech_spear arts_gale_6 arts_relay_3 arts_relay_9 arts_storm_7 arts_storm_9',
  advance:'arts_twilight_9 arts_oath_7 arts_zenith_7 arts_geode_5 arts_relay_1 arts_banner_7 arts_falcon_1 arts_falcon_7 arts_storm_5',
  left:'katana_mirror_split katana_mirror_dodge arts_swarm_3 arts_bells_3 arts_relay_6 arts_falcon_5 arts_briar_7 arts_prism_8',
  back:'katana_retreat arts_sleight_2 arts_falcon_2 arts_stars_9'
}
const motion=new Map(Object.entries(groups).flatMap(([kind,ids])=>ids.split(' ').map(id=>[id,kind])))
// Guard/evade cards can own a real movement despite having no damage. A copied
// attack with no effective hit is not automatically a movement just because
// its borrowed face names a travel attack (e.g. an unaffordable 留影 payload).
const gestures=new Set(['katana_retreat','katana_mirror_dodge'])
export function traversal(c){
  if(c.kind!=='strike'||c.source!=='player'||c.aspect||c.ally||c.assistant||c.pursuit)return
  const actual=c.effect||c.id
  if(c.magic&&(!gestures.has(actual)||actual!==c.id))return
  return motion.get(actual)||(!c.effect||c.effect===c.id?motion.get(c.artId):undefined)
}
export function pendingTravel(events,from=0){
  for(let i=from;i<events.length;i++){
    const e=events[i],id=e.effectId||e.id
    if(e.type==='weapon-swap'&&e.to==='bow'||e.type==='card-start'&&!e.assist&&
        (id==='katana_thunder'||motion.has(id)||motion.has(e.artId)))return true
  }
  return false
}
export const bodyMargin=(a,padding=.21)=>Math.max(.10,a.surface??(a.id==='lord_0'?2.45:Math.max(.38,(a.shade||.6)*(a.root.scale.x||1))))+padding
const bd=home=>[home-(home===460?4.38:3.43),home+(home===460?4.38:3.43),home===460?-10:-4.38,5.85]
const within=(p,box)=>p.x>=box[0]&&p.x<=box[1]&&p.z>=box[2]&&p.z<=box[3]
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const bodies=(actors,padding=.21,includeImages=false)=>[...actors.values()].filter(a=>!a.gone&&(includeImages||!a.image)).map(a=>({p:a.home,r:bodyMargin(a,padding)}))
function clear(a,b,obstacles){
  const x=b.x-a.x,z=b.z-a.z,len=x*x+z*z
  if(!len)return true
  for(const {p,r} of obstacles){
    const u=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.z-a.z)*z)/len))
    // If a wave has spawned around the current boot, allow travel out, never through.
    if(Math.hypot(a.x+x*u-p.x,a.z+z*u-p.z)<Math.min(r,gap(a,p))-.00001)return false
  }
  return true
}
// Visibility graph is built only on a real transfer, and only when the straight route
// is blocked. Circumscribed edges stay *outside* the actor footprints between vertices.
function route(a,b,box,obstacles){
  const start=a.clone(),end=b.clone()
  start.y=end.y=0
  if(!within(end,box)||!obstacles.every(o=>gap(end,o.p)>=o.r-.00001))return null
  const points=[start,end]
  if(clear(start,end,obstacles))return path(points)
  const n=16
  for(const {p,r} of obstacles)for(let i=0;i<n;i++){
    const angle=2*Math.PI*i/n,l=r/Math.cos(Math.PI/n)+.018,q=V(p.x+l*Math.sin(angle),0,p.z+l*Math.cos(angle))
    if(within(q,box)&&obstacles.every(o=>gap(q,o.p)>=o.r))points.push(q)
  }
  for(const x of box.slice(0,2))for(const z of box.slice(2)){const q=V(x,0,z);if(obstacles.every(o=>gap(q,o.p)>=o.r))points.push(q)}
  const D=points.map(()=>Infinity),prev=points.map(()=>-1),visited=new Set()
  D[0]=0
  for(let iter=0;iter<points.length;iter++){
    let j=-1
    for(let i=0;i<points.length;i++)if(!visited.has(i)&&D[i]<Infinity&&(j<0||D[i]<D[j]))j=i
    if(j<0)return null
    if(j===1){
      const list=[]
      for(let k=j;k>=0;k=prev[k])list.unshift(points[k])
      return path(list)
    }
    visited.add(j)
    for(let k=1;k<points.length;k++){
      if(visited.has(k))continue
      const len=D[j]+gap(points[j],points[k])
      if(len+.000001<D[k]&&clear(points[j],points[k],obstacles)){D[k]=len;prev[k]=j}
    }
  }
  return null
}
function path(points){
  let length=0
  const at=points.map((p,i)=>length+=i?gap(p,points[i-1]):0)
  return {points,at,length,end:points[points.length-1]}
}
export function groundSample(p,u,out){
  if(u<=0)return out.copy(p.points[0])
  if(u>=1||p.length<.000001)return out.copy(p.end)
  const d=p.length*u
  let i=1
  while(i<p.at.length-1&&d>p.at[i])i++
  return out.lerpVectors(p.points[i-1],p.points[i],(d-p.at[i-1])/(p.at[i]-p.at[i-1]||1))
}
export const returnPath=(start,home,center,actors,padding=.21,includeImages=false)=>route(start,center,bd(home),bodies(actors,padding,includeImages))
export function travelPath(kind,start,foe,home,actors,reach){
  const box=bd(home),obs=bodies(actors),p=foe.home
  const d=gap(start,p),angle=d>.001?Math.atan2(start.x-p.x,start.z-p.z):0,body=bodyMargin(foe)
  const r=Math.max(body+.23,reach??1.32)
  const delta=kind==='cross'?Math.PI:kind==='left'?-.95:0
  let dist=kind==='back'?Math.min(d+1.02,body+4.05):kind==='advance'?Math.max(r,Math.min(d-.75,r+.18)):r
  if(kind==='advance'&&d<r+.06)return path([start.clone(),start.clone()])
  if(kind==='back'&&d>=body+4.05)return path([start.clone(),start.clone()])
  for(const turn of [0,.14,-.14,.34,-.34,.59,-.59,.84,-.84,1.06,-1.06]){
    const a=angle+delta+turn
    const dest=V(p.x+Math.sin(a)*dist,0,p.z+Math.cos(a)*dist)
    // Reach the near shoulder by the first contact of a multi-hit transit.
    // Merely interpolating for the whole clip can leave the first blow metres short.
    if(kind==='cross'&&d>r+.08){
      const entry=V(p.x+r*Math.sin(angle),0,p.z+r*Math.cos(angle))
      const early=route(start,entry,box,obs),late=early&&route(entry,dest,box,obs)
      if(late){
        const plan=path([...early.points,...late.points.slice(1)])
        plan.entry=early.length/plan.length
        return plan
      }
    }
    const plan=route(start,dest,box,obs)
    if(plan)return plan
  }
  // An enclosed flank isn't permission to clip a wall or a second actor.
  return path([start.clone(),start.clone()])
}
