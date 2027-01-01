import {clamp,min,max,lerp,sin,cos,PI,fade} from './geometry.js'
import {worldPoint} from './workshop-ruins-paths.js'

// Uphill traversal is a sequence of bounded, multi-tread hops. The player's
// gameplay point always follows the existing supported floor/collision solver;
// only the visible avatar leaves the treads. No animated displacement, gate
// state, saved height or camera direction gets substituted into navigation.
const radius=.29, landing=.28
const along=(s,p)=>(p.x-s.x)*s.dx+(p.z-s.z)*s.dz
const across=(s,p)=>(p.x-s.x)*s.dz-(p.z-s.z)*s.dx
const angle=s=>Math.atan2(s.dx,s.dz),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),exit=s=>s.next?0:landing
const longFlight=s=>s.length>=80&&s.count>=300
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
      for(let i=0;i<legs.length-1;i++)legs[i].next=legs[i+1]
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
function uphill(map,p,from,request){
  const moved=Math.hypot(p.x-from.x,p.z-from.z)
  if(moved<.00001||p.y-from.y<.035*moved||Math.hypot(request.x,request.z)<.12)return null
  const tile=map.at(p.x,p.z,p.y),flights=climbableFlights(tile)
  return flights.find(s=>{
    if(!eligible(s))return false
    const a=along(s,p),b=across(s,p),rise=s.h-s.base
    return a>=-s.length-.015&&a<-.045&&Math.abs(b)<=s.width/2-radius+.03&&
      Math.abs(p.y-(s.h+rise*a/s.length))<.22&&
      (p.x-from.x)*s.dx+(p.z-from.z)*s.dz>.5*moved&&
      request.x*s.dx+request.z*s.dz>.5*Math.hypot(request.x,request.z)
  })||null
}

// Derive the number of treads from this particular staircase, not a global
// steps-per-jump value. A short/steep tread caps elevation; an unusually broad
// tread caps horizontal reach. Fit the last hop to the actual landing.
function hop(s,from){
  if(s.flat){const length=exit(s)-from,flightTime=max(.05,length/3.8);return {from,target:exit(s),length,flightTime,duration:flightTime,time:0,arc:0}}
  const tread=s.length/s.count,riser=(s.h-s.base)/s.count
  const count=max(1,Math.floor(min(1.48/tread,.72/riser)+.0001))
  const next=s.length+from,nominal=(Math.floor(next/tread+1e-5)+count)*tread-s.length
  const target=nominal>=-.07||-nominal<tread*.7?exit(s):min(0,nominal)
  const length=target-from,height=(min(0,target)-min(0,from))*riser/tread
  const long=longFlight(s)
  const flightTime=clamp(max(length/(long?4.8:4.45),height/(long?2.9:2.65),.17),.17,.52),duration=flightTime+(long?.046:.055)
  return {from,target,length,flightTime,duration,arc:clamp(length*.25,.065,.24),time:0}
}

export function stairAscent(){
  let state=null,blocked=null,pose=null
  function cancel(){state=pose=null;blocked=null}
  function matches(map,p){return !!state&&state.map===map&&state.last.distanceToSquared(p)<.000008}
  // Store the authored run, not a direction inferred from the feet. A player
  // walking DOWN exactly the same treads has no active ascent to restore.
  const shape=s=>[s.x,s.z,s.dx,s.dz,s.length,s.base,s.h,s.count,s.width,exit(s)].join(':')
  function snapshot(map,p){
    if(!matches(map,p))return
    const {tile,flight,hop,sequence,heading,turning,lane}=state
    return {version:1,area:map.area.id,room:tile.id,u:tile.u,v:tile.v,run:shape(flight),
      from:hop.from,time:hop.time,planted:!!hop.presented,sequence,heading,turning,lane,side:across(flight,p)}
  }
  function restore(map,p,rec){
    if(!rec||rec.version!==1||rec.area!==map.area.id||state)return false
    const {room,u,v,run,from,time,planted,sequence,heading,turning,lane,side:savedSide}=rec
    if(![room,u,v,sequence].every(Number.isSafeInteger)||sequence<0||sequence>100000||
       ![from,time,heading,turning,lane,savedSide].every(Number.isFinite)||Math.abs(heading)>2*PI||
       time<0||turning<0||turning>.13||typeof planted!=='boolean')return false
    const tile=map.zones.get(room)?.cells.find(t=>t.u===u&&t.v===v)
    const parts=stairParts(tile),flight=parts.find(s=>shape(s)===run)
    if(!flight||from< -flight.length-.015||from>=exit(flight)||
       Math.abs(lane)>safeLane(flight)+.00001||
       (turning<=1e-7&&Math.abs(wrap(heading-angle(flight)))>.00001))return false
    if(turning>1e-7){
      // Only a real elbow between linked survey legs may preserve a turn.
      const previous=parts.find(s=>s.next===flight)
      if(!previous||time!==0||planted||Math.abs(wrap(heading-angle(previous)-wrap(angle(flight)-angle(previous))*(1-turning/.13)))>.00001)return false
    }
    const step=hop(flight,from)
    if(time>step.duration+1e-7||(planted&&time<step.flightTime-1e-7))return false
    const at=lerp(from,step.target,clamp(time/step.flightTime)),side=across(flight,p)
    // A hop's progress alone does not identify its path: two legitimate
    // saves at the same height/time on different lanes must not be mixed.
    // For ordinary flights begin() clamps the starting lateral coordinate,
    // then advance() only drifts toward that target, so even an off-centre
    // start beyond the safe lane still clamps to the same boundary. Metal
    // stairs always target centre and can carry a lateral offset round an
    // elbow; bind the actual side in that leg's coordinate frame as well.
    const expectedLane=flight.ruinMetal?0:clamp(side,-safeLane(flight),safeLane(flight))
    if(Math.abs(side-savedSide)>.00001||Math.abs(lane-expectedLane)>(flight.ruinMetal?1e-5:.0031))return false
    const lx=flight.x+flight.dx*exit(flight)+flight.dz*lane,lz=flight.z+flight.dz*exit(flight)-flight.dx*lane
    const supported=(x,y,z,epsilon)=>map.at(x,z,y)&&Math.abs(map.floor(x,z,false,y)-y)<=epsilon
    // Reject a changed floor, moved feet, or a stale record from another flight.
    // Never snap to a guessed platform or replay time spent away from the game.
    if(!supported(p.x,p.y,p.z,.001)||!supported(lx,flight.h,lz,.22)||Math.abs(along(flight,p)-at)>.0031||
       Math.abs(side)>flight.width/2-radius+.035||
       Math.abs(p.y-lerp(flight.base,flight.h,clamp(1+at/flight.length)))>.22)return false
    step.time=time;step.presented=planted
    state={map,tile,flight,last:p.clone(),lane,hop:step,sequence,heading,turning}
    pose=!flight.flat&&!turning&&(sequence!==0||time>0)?hopPose(state,map,p):null
    return true
  }
  function begin(map,p,from,request){
    if(state)return false
    if(blocked&&(blocked.map!==map||Math.hypot(request.x,request.z)<.12))blocked=null
    const flight=uphill(map,p,from,request)
    if(!flight||blocked?.flight===flight)return false
    const a=along(flight,p),b=across(flight,p),safe=safeLane(flight)
    state={map,tile:map.at(p.x,p.z,p.y),flight,last:p.clone(),lane:flight.ruinMetal?0:clamp(b,-safe,safe),hop:hop(flight,a),sequence:0,heading:angle(flight),turning:0}
    return true
  }
  function observe(map,p,request){
    if(blocked&&(blocked.map!==map||Math.hypot(request.x,request.z)<.12||along(blocked.flight,p)>landing+.15||along(blocked.flight,p)<-blocked.flight.length-.3))blocked=null
  }
  function end(failed=false){if(failed&&state)blocked={map:state.map,flight:state.flight};state=pose=null}
  function advance(dt,map,p,guard){
    pose=null
    if(!matches(map,p)){end();return null}
    let s=state.flight,heading=state.heading,metres=0
    // The renderer can receive irregular frame times; take a small bounded
    // segment each time, still calling the original collision/quest gate.
    let remaining=min(dt,.07),done=false
    while(remaining>1e-7&&state){
      s=state.flight
      if(state.turning>1e-7){
        const part=min(remaining,state.turning)
        state.heading+=wrap(angle(s)-state.heading)*part/state.turning;state.turning-=part;remaining-=part;heading=state.heading
        continue
      }
      heading=state.heading=angle(s)
      const current=state.hop,part=min(remaining,current.duration-current.time,1/60)
      const next=current.time+part,desired=lerp(current.from,current.target,clamp(next/current.flightTime))
      const distance=max(0,desired-along(s,p)),drift=clamp(state.lane-across(s,p),-.70*distance,.70*distance)
      const goalX=p.x+s.dx*distance+s.dz*drift,goalZ=p.z+s.dz*distance-s.dx*drift
      const expectedY=lerp(s.base,s.h,clamp(1+desired/s.length)),last=p.clone()
      if(distance>1e-7)map.walk(p,goalX-p.x,goalZ-p.z,radius,guard)
      metres+=Math.hypot(p.x-last.x,p.z-last.z)
      // Never advance a timer through a wall/gate/unsupported floor. A locked
      // stair releases at the last real reachable point, not an artificial snap.
      if(Math.hypot(p.x-goalX,p.z-goalZ)>.003||Math.abs(p.y-expectedY)>.22||p.y<last.y-.035){end(true);done=true;break}
      state.last.copy(p);current.time=next;remaining-=part
      if(current.time>=current.duration-1e-7){
        // A slow render can consume the complete 46ms support dwell within one
        // call. Present an actual planted frame before allowing the next bound.
        // Ordinary flights keep their previous timing, including low FPS.
        if(longFlight(s)&&!current.presented){remaining=0;break}
        if(current.target>=exit(s)-.002){
          if(!s.next){end();done=true;break}
          // This is the same authored U-stair, with no navigable mid-level exit.
          // Follow its real elbow and flat landing before the second uphill arm.
          const following=state.flight=s.next
          state.hop=hop(following,along(following,p));state.sequence++;state.turning=.13
        }else{state.hop=hop(s,along(s,p));state.sequence++}
      }
    }
    if(state&&!state.flight.flat&&!state.turning){
      pose=hopPose(state,map,p)
      if(pose.u>=1)state.hop.presented=true
    }
    return {metres,heading,pose,done,speed:dt?metres/dt:0}
  }
  return {begin,advance,observe,cancel,snapshot,restore,get flight(){return state?.flight},get active(){return !!state},get pose(){return pose},matches}
}

// An original compact bound: one knee leads, the next hop uses the opposite
// leg, with a low gather and a landing. Feet are positioned against the actual
// local tread, including the toe's footprint. A small crouch/torso lean keeps
// the height increase far below a full-height jump beneath stairwell ceilings.
function hopPose(state,map,p){
  const s=state.flight,step=state.hop,u=clamp(step.time/step.flightTime),air=sin(PI*u),peak=air*air
  const final=step.target>=landing-.002?1-fade(u,.79,1):1
  const weight=along(s,p)>.11&&step.target>=landing-.002?final:1,arc=step.arc*4*u*(1-u)*weight
  const phase=state.sequence%2?1:-1,run=step.length>1.15?1:.7,long=longFlight(s)
  // At takeoff and landing use planted-looking, slightly staggered boots;
  // during flight both soles lift with the body, with a raised leading knee.
  const feet=[-1,1].map((side,i)=>{
    const lead=side===phase,pitch=(lead?.20:.42)*peak,yaw=side*.075
    // In the huge cellar flights a .31m sample steps onto a *second* nosing
    // even though the 23.7cm rounded toe never does. Fit the contact stance
    // within its authored tread; the original short-flight poses stay intact.
    const tread=s.length/s.count,reserve=long?min(.038,max(.016,tread*.09))*(1-peak):0
    const reach=(lead?.14:-.13)*peak+side*.035-reserve
    const x=side*10.4,z=reach*100
    // Project the existing Yinling boot envelope (its measured heel, toe and
    // supporting roll) into the flight axis. No invented extra toe length.
    const roll=.2173*(1-cos(pitch))+.1061*sin(pitch)
    const footAt=(z,h,w)=>((z*cos(pitch)-h*sin(pitch))*cos(yaw)-w*sin(yaw))+roll
    const offsets=long?[
      footAt(-.047,.110,-.032),footAt(-.047,.110,.032),footAt(.06,.110,0),
      footAt(.165,.115,-.047),footAt(.165,.115,.047),footAt(.237,.108,-.006),footAt(.237,.108,.006)
    ]:[-.08,0,.1,.2,.27,.31]
    const sample=positions=>{
      let floor=-Infinity
      for(const offset of positions){
        const lateral=x*.01,forward=reach+offset,wx=p.x+s.dx*forward+s.dz*lateral,wz=p.z+s.dz*forward-s.dx*lateral
        const h=map.floor(wx,wz,true,p.y)
        if(Number.isFinite(h)&&Math.abs(h-p.y)<.45)floor=max(floor,h)
      }
      return Number.isFinite(floor)?floor:map.floor(p.x,p.z,true,p.y)
    }
    let floor=sample(offsets)
    if(long){
      // The old broad toe guard is useful while airborne, not while bearing
      // weight. Fade its extra clearance out before the true contact dwell.
      const margin=fade(u,.015,.19)*(1-fade(u,.80,.985))
      floor=lerp(floor,max(floor,sample([-.08,0,.1,.2,.27,.31])),margin)
    }
    const y=100*(floor-p.y)+(s.ruinMetal?4:0)+(lead?12:3)*peak
    return {x,y,z,pitch,yaw,hold:weight}
  })
  const gather=(1-air)*10,drop=-gather-arc*95-(s.ruinMetal?11:0),tilt=.11+.15*air
  return {lift:arc,weight,body:[drop,3*air,tilt,.05+.08*air,.02,phase*.48*run*air,.10+.12*peak,-.55-.35*air,-phase*.48*run*air,.10+.12*peak,-.55-.35*air],feet,flow:.3+.5*peak,u,sequence:state.sequence}
}
