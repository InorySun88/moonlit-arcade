import {clamp,min,max,lerp} from './geometry.js'
import {worldPoint} from './workshop-ruins-paths.js'

// Stairs own the direction of travel, not the pose. The same field gait as a
// flat run places the feet against the measured treads in both directions.
const radius=.29, landing=.28
const along=(s,p)=>(p.x-s.x)*s.dx+(p.z-s.z)*s.dz
const across=(s,p)=>(p.x-s.x)*s.dz-(p.z-s.z)*s.dx
const backwards=new WeakMap()
const next=(s,dir)=>dir===1?s.next:backwards.get(s)
const angle=(s,dir)=>Math.atan2(dir*s.dx,dir*s.dz)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const endAt=(s,dir)=>dir===1?(s.next?0:landing):-s.length-(backwards.has(s)?0:landing)
const safeLane=s=>max(0,min(s.width*.22,s.width/2-.5))
const eligible=s=>s&&s.count>=2&&!s.rubble&&!s.ruinRamp&&s.length>0&&s.h>s.base&&Math.abs(Math.hypot(s.dx,s.dz)-1)<.01
// The ruined observatory has an explicitly authored two-flight metal stair.
// Its sloped bearing surface and 20 visible copper nosings are defined by
// workshop-ruins-paths/view. Each rising arm ends at a real turning platform.
// A beam or ordinary rubble ramp deliberately never enters this collection.
const ruinRuns=new WeakMap()
function stairParts(tile){
  const list=[...(tile?.steps||[tile?.step].filter(Boolean))]
  for(const route of tile?.ruinFlights||[]){
    if(route.kind!=='stair')continue
    if(!ruinRuns.has(route)){
      const legs=route.path.slice(1).flatMap((p,i)=>{
        const q=route.path[i],a=worldPoint(route,...q),b=worldPoint(route,...p),length=Math.hypot(b.x-a.x,b.z-a.z)
        if(length<=.05||b.y<a.y-.05)return []
        const flat=b.y<=a.y+.05
        return [{x:b.x,z:b.z,base:a.y,h:b.y,length,dx:(b.x-a.x)/length,dz:(b.z-a.z)/length,count:flat?0:20,width:1.76,ruinMetal:true,flat}]
      })
      for(let i=1;i<legs.length;i++){legs[i-1].next=legs[i];backwards.set(legs[i],legs[i-1])}
      ruinRuns.set(route,legs)
    }
    list.push(...ruinRuns.get(route))
  }
  return list.filter(s=>eligible(s)||s?.ruinMetal&&s.flat)
}
export const climbableFlights=tile=>stairParts(tile).filter(eligible)
// The risk exemption is a world-coordinate footprint at the current level, not
// a whole room flag. The flat portion of a stair tile still accrues normal risk.
export function onStair(map,p){
  return stairParts(map.at(p.x,p.z,p.y)).some(s=>{
    const a=along(s,p),b=across(s,p)
    return a>=-s.length-.006&&a<-.002&&Math.abs(b)<=s.width/2+.01&&Math.abs(p.y-s.h-(s.h-s.base)*a/s.length)<.22
  })
}
function entering(map,p,from,request){
  const moved=Math.hypot(p.x-from.x,p.z-from.z),asked=Math.hypot(request.x,request.z)
  if(moved<.00001||asked<.12||Math.abs(p.y-from.y)<.035*moved)return null
  const dir=p.y>from.y?1:-1,tile=map.at(p.x,p.z,p.y)
  for(const s of climbableFlights(tile)){
    const a=along(s,p),b=across(s,p)
    if(a< -s.length-.015||a>.015||(dir===1? -a:s.length+a)<.045||
       Math.abs(b)>s.width/2-radius+.03||Math.abs(p.y-s.h-(s.h-s.base)*a/s.length)>.22)continue
    if(dir*((p.x-from.x)*s.dx+(p.z-from.z)*s.dz)>.5*moved&&dir*(request.x*s.dx+request.z*s.dz)>.5*asked)return {s,dir,tile}
  }
  return null
}

// The save slot still accepts the former uphill lock. Only its stored position
// is decoded here; an old jump is never played or re-executed after Continue.
const shape=s=>[s.x,s.z,s.dx,s.dz,s.length,s.base,s.h,s.count,s.width,endAt(s,1)].join(':')
function legacyAt(s,r){
  const {from,time,sequence,planted,turning}=r
  if(!Number.isFinite(from)||from< -s.length-.015||from>=endAt(s,1)||!Number.isFinite(time)||time<0||
     !Number.isSafeInteger(sequence)||sequence<0||sequence>100000||typeof planted!=='boolean'||(turning>1e-7&&(time!==0||planted)))return NaN
  const upper=endAt(s,1),long=s.length>=80&&s.count>=300
  let target=upper,airtime
  if(s.flat)airtime=max(.05,(upper-from)/3.8)
  else{
    const tread=s.length/s.count,riser=(s.h-s.base)/s.count
    const n=max(1,Math.floor(min(1.48/tread,.72/riser)+.0001)),mark=(Math.floor((s.length+from)/tread+1e-5)+n)*tread-s.length
    target=mark>=-.07||-mark<tread*.7?upper:min(0,mark)
    const rise=(min(0,target)-min(0,from))*riser/tread
    airtime=clamp(max((target-from)/(long?4.8:4.45),rise/(long?2.9:2.65),.17),.17,.52)
  }
  if(time>airtime+(s.flat?0:long?.046:.055)+1e-7||planted&&time<airtime-1e-7)return NaN
  return lerp(from,target,clamp(time/airtime))
}

export function stairAscent(){
  let state=null,blocked=null
  function cancel(){state=null;blocked=null}
  function matches(map,p){return !!state&&state.map===map&&state.last.distanceToSquared(p)<.000008}
  function snapshot(map,p){
    if(!matches(map,p))return
    const {tile,flight:s,dir,heading,turning,lane}=state
    return {version:2,area:map.area.id,room:tile.id,u:tile.u,v:tile.v,run:shape(s),dir,
      at:along(s,p),side:across(s,p),heading,turning,lane}
  }
  function restore(map,p,r){
    if(state||!r||(r.version!==1&&r.version!==2)||r.area!==map.area.id||![r.room,r.u,r.v].every(Number.isSafeInteger))return false
    const {heading,turning,lane,side}=r,dir=r.version===1?1:r.dir
    if(dir!==1&&dir!==-1||![heading,turning,lane,side].every(Number.isFinite)||Math.abs(heading)>2*Math.PI||turning<0||turning>.13)return false
    const tile=map.zones.get(r.room)?.cells.find(t=>t.u===r.u&&t.v===r.v),flight=stairParts(tile).find(s=>shape(s)===r.run)
    if(!flight)return false
    const at=r.version===1?legacyAt(flight,r):r.at
    if(!Number.isFinite(at)||at < -flight.length-(dir===-1?landing:.015)-1e-7||at > (dir===1?landing:.015)+1e-7||Math.abs(along(flight,p)-at)>.0031)return false
    const physicalSide=across(flight,p),expectedLane=flight.ruinMetal?0:clamp(physicalSide,-safeLane(flight),safeLane(flight))
    if(Math.abs(physicalSide-side)>.00001||Math.abs(physicalSide)>flight.width/2-radius+.035||Math.abs(lane)>safeLane(flight)+.00001||
       Math.abs(lane-expectedLane)>(flight.ruinMetal?.00001:.0031))return false
    const aim=angle(flight,dir),prior=next(flight,-dir)
    if(turning>1e-7){
      if(!prior||Math.abs(at-(dir===1?-flight.length:0))>.006||
         Math.abs(wrap(heading-angle(prior,dir)-wrap(aim-angle(prior,dir))*(1-turning/.13)))>.00001)return false
    }else if(Math.abs(wrap(heading-aim))>.00001)return false
    const end=endAt(flight,dir),lx=flight.x+flight.dx*end+flight.dz*lane,lz=flight.z+flight.dz*end-flight.dx*lane
    const supported=(x,y,z,tol)=>map.at(x,z,y)&&Math.abs(map.floor(x,z,false,y)-y)<=tol
    if(!supported(p.x,p.y,p.z,.001)||!supported(lx,dir===1?flight.h:flight.base,lz,.22)||
       Math.abs(p.y-lerp(flight.base,flight.h,clamp(1+at/flight.length)))>.22)return false
    state={map,tile,flight,dir,last:p.clone(),lane,heading,turning}
    return true
  }
  function begin(map,p,from,request){
    if(state)return false
    observe(map,p,request)
    const entry=entering(map,p,from,request)
    if(!entry||(blocked?.flight===entry.s&&blocked.dir===entry.dir))return false
    const {s,dir,tile}=entry
    state={map,tile,flight:s,dir,last:p.clone(),lane:s.ruinMetal?0:clamp(across(s,p),-safeLane(s),safeLane(s)),heading:angle(s,dir),turning:0}
    return true
  }
  function observe(map,p,request){
    if(blocked&&(blocked.map!==map||Math.hypot(request.x,request.z)<.12||along(blocked.flight,p)>landing+.15||along(blocked.flight,p)<-blocked.flight.length-.3))blocked=null
  }
  function end(failed=false){
    if(failed&&state)blocked={map:state.map,flight:state.flight,dir:state.dir}
    state=null
  }
  function advance(dt,map,p,guard){
    if(!matches(map,p)){end();return null}
    let remaining=min(dt,.07),metres=0,heading=state.heading
    while(remaining>1e-7&&state){
      const {flight:s,dir}=state,goal=endAt(s,dir),targetHeading=angle(s,dir)
      if(state.turning>1e-7){
        // An authored U-stair has a narrow, non-exitable crossover. Take its
        // real landing in either direction; never use the player's turn keys.
        const part=min(remaining,state.turning)
        heading=state.heading+=wrap(targetHeading-state.heading)*part/state.turning
        state.turning-=part;remaining-=part;continue
      }
      heading=state.heading=targetHeading
      const a=along(s,p),left=max(0,(goal-a)*dir)
      // The ordinary stair run covers the same distance along its slope
      // irrespective of frame rate. No timed takeoff, teleport, or landing dwell.
      const pace=4.15/Math.hypot(1,(s.h-s.base)/s.length)
      const part=min(remaining,1/60,left/pace),distance=pace*part
      const ax=s.dx*dir,az=s.dz*dir,drift=clamp(state.lane-across(s,p),-.70*distance,.70*distance)
      const goalX=p.x+ax*distance+s.dz*drift,goalZ=p.z+az*distance-s.dx*drift
      const last=state.last,expectedY=lerp(s.base,s.h,clamp(1+(a+dir*distance)/s.length))
      map.walk(p,goalX-p.x,goalZ-p.z,radius,guard)
      metres+=Math.hypot(p.x-last.x,p.z-last.z)
      if(Math.hypot(p.x-goalX,p.z-goalZ)>.003||Math.abs(p.y-expectedY)>.22||(p.y-last.y)*dir<-.035){end(true);break}
      last.copy(p);remaining-=part
      if(distance>=left-1e-7){
        const following=next(s,dir)
        if(!following){end();break}
        state.flight=following;state.turning=.13
      }
    }
    return {metres,heading,speed:dt?metres/dt:0,done:!state}
  }
  return {begin,advance,observe,cancel,snapshot,restore,get flight(){return state?.flight},get heading(){return state?.heading},get active(){return !!state},matches}
}
