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
function route(a,b,box,obstacles,depart=null,extras=[]){
  const start=a.clone(),end=b.clone()
  start.y=end.y=0
  if(!within(end,box)||!obstacles.every(o=>gap(end,o.p)>=o.r-.00001))return null
  const points=[start,end]
  if((!depart||depart(end))&&clear(start,end,obstacles))return path(points)
  for(const q of extras)if(within(q,box)&&obstacles.every(o=>gap(q,o.p)>=o.r))points.push(q)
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
      if(len+.000001<D[k]&&(j!==0||!depart||depart(points[k]))&&clear(points[j],points[k],obstacles)){D[k]=len;prev[k]=j}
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
// Turn exit is *not* an attack approach. It has its own generous visual
// clearance, and starts laterally/outward when it must cross an enemy flank.
// Quadratic paths keep the airborne direction continuous rather than running
// along a collision-circle edge. Both endpoints and every chord are checked.
export function turnExitPath(start,home,end,actors,selected){
  const box=bd(home),live=[...actors.values()].filter(a=>!a.gone&&!a.image),
    hard=live.flatMap(a=>[{p:a.home,r:bodyMargin(a),a},...(a.root.position&&gap(a.root.position,a.home)>.12?[{p:a.root.position,r:bodyMargin(a),a}]:[])])
  if(gap(start,end)<.019)return path([start.clone(),end.clone()])
  const direct=path([start.clone(),end.clone()])
  const comfort=(pad)=>hard.map(({p,r,a})=>({p,a,r:Math.max(r,Math.min(bodyMargin(a,pad),gap(start,p),gap(end,p)))}))
  const preferred=comfort(.86)
  const crossing=o=>{
    const sx=start.x-o.p.x,sz=start.z-o.p.z,ex=end.x-o.p.x,ez=end.z-o.p.z
    return sx*ex+sz*ez<0||!clear(start,end,[o])
  }
  const relevant=preferred.filter(crossing).sort((a,b)=>(b.a.key===selected)-(a.a.key===selected)||gap(start,a.p)-gap(start,b.p))
  if(!relevant.length&&clear(start,end,preferred)&&within(end,box))return direct
  // Bias the launch away from the selected crossing target, then avoid every
  // other live body. A safe straight leg on the same side need not detour.
  const primary=relevant[0]||preferred.slice().sort((a,b)=>gap(start,a.p)-gap(start,b.p))[0]
  if(!primary)return route(start,end,box,hard)
  const outward=q=>(q.x-start.x)*(start.x-primary.p.x)+(q.z-start.z)*(start.z-primary.p.z)>=-.00001
  const initial=gap(start,primary.p)
  const canLaunch=p=>{
    if(!p||p.length<.019)return false
    for(let i=1;i<=6;i++)if(gap(groundSample(p,.025*i,V()),primary.p)<initial-.002)return false
    return true
  }
  const extras=[]
  for(let ix=0;ix<=12;ix++)for(let iz=0;iz<=16;iz++){
    const q=V(box[0]+(box[1]-box[0])*ix/12,0,box[2]+(box[3]-box[2])*iz/16)
    if(outward(q))extras.push(q)
  }
  // Broad margins normally suffice. A cramped stage can reduce the extra
  // buffer, never the physical footprint. No blocked straight-line fallback.
  for(const pad of [.86,.66,.46,.30,.21]){
    const obs=comfort(pad)
    if(!obs.every(o=>gap(end,o.p)>=o.r-.00001)||!within(end,box))continue
    if(!relevant.length&&clear(start,end,obs))return direct
    let best=null
    for(const ctrl of extras){
      const list=[start.clone()];let safe=true
      for(let i=1;i<=40;i++){
        const t=i/40,u=1-t,q=V(u*u*start.x+2*u*t*ctrl.x+t*t*end.x,0,u*u*start.z+2*u*t*ctrl.z+t*t*end.z)
        if(!clear(list.at(-1),q,obs)){safe=false;break}
        list.push(q)
      }
      if(!safe)continue
      const plan=path(list)
      if(canLaunch(plan)&&(!best||plan.length<best.length))best=plan
    }
    if(best)return best
    // Close to the side wall, one quadratic can be too short to open its
    // tangent before bending toward the landing. A cubic keeps the side lane
    // for a little longer; it is still a single jump, never a step then turn.
    for(const x of box.slice(0,2))for(const z of [0,-.35,.35,-.75,.75,-1.15,1.15]){
      const a=V(x,0,Math.max(box[2],Math.min(box[3],start.z+z)))
      if(!outward(a))continue
      for(let j=0;j<=12;j++){
        const b=V(x,0,Math.max(box[2],Math.min(box[3],start.z+(end.z-start.z)*j/12)))
        const list=[start.clone()];let safe=true
        for(let i=1;i<=48;i++){
          const t=i/48,u=1-t,q=V(u*u*u*start.x+3*u*u*t*a.x+3*u*t*t*b.x+t*t*t*end.x,0,
            u*u*u*start.z+3*u*u*t*a.z+3*u*t*t*b.z+t*t*t*end.z)
          if(!clear(list.at(-1),q,obs)){safe=false;break}
          list.push(q)
        }
        if(!safe)continue
        const plan=path(list)
        if(canLaunch(plan)&&(!best||plan.length<best.length))best=plan
      }
    }
    if(best)return best
    // A packed court may require a bend around several bodies. Round each
    // visibility-graph corner only when the resulting chords remain safe.
    const plan=route(start,end,box,obs,outward,extras)
    if(canLaunch(plan)){
      for(const inset of [.28,.18,.08,.035]){
        const list=[plan.points[0]]
        for(let i=1;i<plan.points.length-1;i++){
          const prev=plan.points[i-1],at=plan.points[i],next=plan.points[i+1]
          const a=at.clone().lerp(prev,inset),b=at.clone().lerp(next,inset)
          for(let j=0;j<=10;j++){
            const t=j/10,u=1-t
            list.push(V(u*u*a.x+2*u*t*at.x+t*t*b.x,0,u*u*a.z+2*u*t*at.z+t*t*b.z))
          }
        }
        list.push(plan.end)
        const round=path(list)
        if(canLaunch(round)&&list.every((q,i)=>!i||clear(list[i-1],q,obs)))return round
      }
      return plan
    }
  }
  // At an already-overlapping spawn, a broad arc may be impossible: still
  // use only a proven nonpenetrating route. Never teleport or cross a body.
  return route(start,end,box,hard,outward,extras)
}
// Short combat retreat beats along an already-checked ground route. Each
// boot has fixed world-space prints; it changes places only during its own
// small swing. The opponent stays in view rather than turning into a run.
// This is an original procedural gait, not a borrowed animation asset.
const ease=t=>t*t*(3-2*t),unit=t=>Math.max(0,Math.min(1,t)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function retreatTrack(route,mark,startYaw,initial,guard,shoulder){
  const n=Math.max(1,Math.ceil(route.length/1.22)),yawAt=(at,u)=>{
    const target=Math.PI+Math.atan2(at.x-mark.x,at.z-mark.z)+(shoulder?.194:0)
    return startYaw+wrap(target-startYaw)*ease(unit(u*n/.68))
  }
  const frames=[]
  for(let i=0;i<=n;i++){
    const u=i/n,at=groundSample(route,u,V()),yaw=yawAt(at,u),c=Math.cos(yaw),s=Math.sin(yaw)
    const feet=guard.map((g,j)=>{
      const f=i===0&&Number.isFinite(initial[j]?.x)&&Number.isFinite(initial[j]?.z)?initial[j]:g,weight=i>0&&i<n?.72:1,x=f.x*.01,z=f.z*.01*weight
      return {x:at.x+c*x+s*z,z:at.z-s*x+c*z,yaw:yaw+(f.yaw||0),pitch:f.pitch||0}
    })
    frames.push({at,feet})
  }
  // The boot farther along the diagonal goes first; she never crosses the
  // lead boot through the other ankle to shuffle along the side of a foe.
  const leads=frames.slice(0,-1).map((f,i)=>{
    const dx=frames[i+1].at.x-f.at.x,dz=frames[i+1].at.z-f.at.z
    return (f.feet[0].x-f.feet[1].x)*dx+(f.feet[0].z-f.feet[1].z)*dz>0?0:1
  })
  return {n,frames,leads,yawAt}
}
export function retreatStance(track,u,at){
  const f=unit(u)*track.n,i=Math.min(track.n-1,Math.floor(f)),q=f-i,a=track.frames[i],b=track.frames[i+1],yaw=track.yawAt(at,u),c=Math.cos(yaw),s=Math.sin(yaw)
  const boots=a.feet.map((from,j)=>{
    const lead=j===track.leads[i],to=b.feet[j],t=unit((q-(lead?.025:.40))/(lead?.58:.575)),v=ease(t),air=Math.sin(Math.PI*t),dx=from.x+(to.x-from.x)*v-at.x,dz=from.z+(to.z-from.z)*v-at.z
    return {x:100*(c*dx-s*dz),z:100*(s*dx+c*dz),lift:7.5*air,pitch:from.pitch+wrap(to.pitch-from.pitch)*v+.18*air,yaw:wrap(from.yaw+wrap(to.yaw-from.yaw)*v-yaw),contact:t===0||t===1}
  })
  // Only the two-boot changeover may lift the root, by a few centimetres.
  // A support boot is never carried up by a floating root.
  const lift=Math.min(boots[0].lift,boots[1].lift)*.0035
  for(const boot of boots)boot.lift-=lift*100
  return {yaw,lift,boots,weight:Math.sin(Math.PI*unit(u)),bend:Math.cos(Math.PI*2*q)*.5+.5}
}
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
