import {Matrix4} from './vendor/three.js'
import {V,clamp,lerp,fade,sample,sqrt,exp,cos,sin,max,min,PI} from './geometry.js'
import {worldPoint} from './workshop-ruins-paths.js'

// Yinling's one-way leaps in the Outer Wall: down through a broken workshop floor by way of
// its hanging ledge, and from the gatehouse to the observatory roof. leapRide() times the
// whole move from the real heights; hero.leap(pose) puts it on her body.
const G=17,wrap=a=>Math.atan2(sin(a),cos(a))
const flight=(rise,drop)=>(rise+sqrt(rise*rise+2*G*drop))/G
const way=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)

// Seconds from the phase mark, pelvis height and reach (cm), pelvis pitch, back, head, then
// swing, spread and bend of the right and the left arm.
const rest=[0,0,0,0,0,.07,.06,-.33,.07,.06,-.33]
const body={
  gather:[[-.24,...rest],[-.14,-19,-5,.24,.19,.12,.62,.14,-.46,.56,.17,-.52]],
  // One knee leads. The arms throw up, open for balance, then float as she drops.
  leap:[[-.01,2,5,.10,.02,.08,-.80,.22,-.74,-.58,.30,-.64],[.17,1,1,.02,-.02,.20,-.68,.62,-.66,.12,.86,-.42]],
  spring:[[-.01,2,6,.14,.04,.04,.66,.26,-.62,-1.02,.20,-.86],[.17,1,1,.04,-.02,.18,.22,.84,-.42,-.74,.60,-.70]],
  fall:[[-.34,0,0,.08,.07,.34,-.42,.74,-.74,.04,1.06,-.52],[-.05,-5,0,.15,.13,.30,-.46,.66,-.70,-.22,.86,-.60]],
  ledge:[[.065,-33,-2,.40,.24,-.02,.20,.56,-.46,.28,.52,-.50],[.15,-35,0,.45,.25,-.18,.44,.34,-.62,.12,.36,-.62],[.32,-20,3,.33,.15,-.14,.10,.26,-.80,.42,.28,-.60]],
  land:[[.07,-43,-4,.46,.27,.02,.34,.74,-.36,-.42,.40,-.34],[.17,-46,-3,.52,.30,-.16,.52,.66,-.38,-.50,.26,-.30],[.35,-17,-1,.21,.13,-.10,.30,.27,-.42,-.10,.17,-.40],[.52,...rest]]
}
// Right and left boot against her root in the air: sideways, height, reach (cm) and heel lift.
const steps={
  leap:[[[.16,-8,33,25,.22]],[[.16,8,9,-27,1.12]]],
  fall:[[[-.34,-9,6,21,.46],[-.10,-9.5,-3,19,.46]],[[-.34,9,-9,-19,1.02],[-.10,9.5,-7,-3,.74]]]
}
// On the solid side of the hole, just off its two near corners. The player may stand across a
// corner from the lip; she walks round it, never over the gap.
const corners=[[.3,-.15],[.3,-3]]
const still=.52,pace=2.6,sprint=4.15

export function leapRide({player,heading,camera,to,ruin,edge,map}){
  const start=player.clone(),fov=camera.fov
  const points=ruin?ruin.path.map(p=>worldPoint(ruin,...p)):
    [{x:edge-.7,y:start.y,z:to.z},{x:to.x,y:to.h,z:to.z}]
  const [lip,first]=points,last=points.at(-1),yaw1=way(lip,first),yaw2=ruin?way(points[2],last):yaw1
  const path=walkway(),legs=path.slice(1).map((p,i)=>Math.hypot(p.x-path[i].x,p.z-path[i].z))
  const far=legs.reduce((a,b)=>a+b),running=!ruin&&far>1.2
  // A longer way round takes a quicker step, so that no legal start waits much longer.
  const approach=running?far/sprint:max(.14,far/min(sprint,max(pace,far/.5)))
  // Marks: leaves the lip, meets the ledge, springs off it, lands, stands.
  const rise=ruin?1.9:4.1,off=approach+(running?0:.26),touch=off+flight(rise,lip.y-first.y)
  const spring=ruin?touch+.48:0,down=ruin?spring+flight(rise,first.y-last.y):touch,end=down+still,landings=ruin?[touch,down]:[down]
  const carry=ruin?.24:.34
  const dir=a=>[sin(a),cos(a)],[ax,az]=dir(yaw1),[bx,bz]=dir(yaw2)
  const v1=Math.hypot(first.x-lip.x,first.z-lip.z)/(touch-off),lead=running?0:v1*.06
  const landing=ruin?first:{x:last.x-ax*carry,z:last.z-az*carry}
  const touchdown={x:last.x-bx*carry,z:last.z-bz*carry}
  const turnIn=yaw1+wrap(yaw2-yaw1)*.3
  const at=(mark,rows)=>rows.map(([t,...v])=>[mark+t,...v])
  const rows=[...running?[[off-.16,...rest]]:at(off,body.gather),...at(off,body.leap),...at(touch,body.fall)]
  if(ruin)rows.push(...at(touch,body.ledge),...at(spring,body.spring),...at(down,body.fall))
  rows.push(...at(down,body.land))
  // A boot on the ground keeps one print in the world while her body travels over it.
  const print=(p,yaw,x,z,out=0)=>({x:p.x+.01*(cos(yaw)*x+sin(yaw)*z),z:p.z+.01*(cos(yaw)*z-sin(yaw)*x),yaw:yaw+out})
  const ledge=ruin&&[print(first,turnIn,-9.5,15),print(first,turnIn,9.5,-9)],push=ruin&&print(points[2],yaw2,5,-7)
  // Her right boot lands where it stands at rest. The left lands behind it and steps up as she rises.
  const ground=[print(last,yaw2,-9.2,-10.3,-.1),print(last,yaw2,10,-35)],settled=print(last,yaw2,10.5,11,.21)
  const air=[0,1].map(i=>[...at(off,steps.leap[i]),...at(touch,steps.fall[i]),...ruin?[...at(spring,steps.leap[i]),...at(down,steps.fall[i])]:[]])
  function walkway(){
    const span=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
    const open=(a,b,brink)=>{
      const n=Math.ceil(span(a,b)/.06)
      for(let i=1;i<=n;i++){
        const x=lerp(a.x,b.x,i/n),z=lerp(a.z,b.z,i/n)
        if(!map.at(x,z,start.y)||!map.clear(x,z,.29,0,start.y)||Math.abs(map.floor(x,z,false,start.y)-start.y)>.17)return false
        // She may stand on the brink, but does not walk along it.
        if(i>(brink?5:1)&&[[.16,0],[-.16,0],[0,.16],[0,-.16]].some(([u,v])=>!map.clear(x+u,z+v,.1,0,start.y)))return false
      }
      return true
    }
    if(!ruin||open(start,lip,true))return [start,lip]
    const spot=(x,z)=>worldPoint(ruin,x,z,start.y),o=spot(0,0),e=spot(1,0)
    const side=(start.x-o.x)*(e.x-o.x)+(start.z-o.z)*(e.z-o.z),ways=[]
    // From the very brink her first step goes away from the hole.
    for(const [x,z] of corners)ways.push([spot(x,z)],[spot(side-.12,z),spot(x,z)])
    const length=w=>[...w,lip].reduce(([sum,a],b)=>[sum+span(a,b),b],[0,start])[0]
    const via=ways.filter(w=>open(start,w[0],true)&&(!w[1]||open(w[0],w[1]))&&open(w.at(-1),lip)).sort((a,b)=>length(a)-length(b))[0]
    return [start,...via||[],lip]
  }
  const root=V(),feet=[{},{}],pose={weight:0,body:null,feet,flow:0}
  let yaw=heading,t=0,sounded=0,focus=start.y
  function travel(t){
    if(t<approach){
      let gone=far*t/approach,i=0
      while(i<legs.length-1&&gone>legs[i])gone-=legs[i++]
      const f=legs[i]?gone/legs[i]:1
      return root.set(lerp(path[i].x,path[i+1].x,f),lip.y,lerp(path[i].z,path[i+1].z,f))
    }
    const fly=(a,b,from,till)=>{
      const f=(t-from)/(till-from),s=t-from
      return root.set(lerp(a.x,b.x,f),a.y+rise*s-G*s*s/2,lerp(a.z,b.z,f))
    }
    if(t<off){const s=clamp((t-off+.12)/.12);return root.set(lip.x+ax*lead*s*s,lip.y,lip.z+az*lead*s*s)}
    if(t<touch)return fly({x:lip.x+ax*lead,y:lip.y,z:lip.z+az*lead},landing,off,touch)
    if(ruin&&t<spring){
      // Bend the run through the landing into the second leap.
      const d=spring-touch,u=(t-touch)/d,v=Math.hypot(last.x-points[2].x,last.z-points[2].z)/(down-spring)
      const a=2*u**3-3*u*u+1,b=(u**3-2*u*u+u)*d*v1*.42,c=u*u*(3-2*u),e=(u**3-u*u)*d*v
      return root.set(first.x*a+ax*b+points[2].x*c+bx*e,first.y,first.z*a+az*b+points[2].z*c+bz*e)
    }
    if(ruin&&t<down)return fly(points[2],touchdown,spring,down)
    const f=1-exp(-(t-down)*13)*(1-fade(t,end-.2,end))
    return root.set(lerp(touchdown.x,last.x,f),last.y,lerp(touchdown.z,last.z,f))
  }
  // She faces the way she walks, then the leap. Turn at a limited rate, in fixed steps.
  const bearings=[heading],beat=1/120
  for(let i=1,a=heading;i<=Math.ceil(off/beat);i++){
    const s=i*beat;let gone=far*(s+.05)/approach,leg=0
    while(leg<legs.length-1&&gone>legs[leg])gone-=legs[leg++]
    const goal=far>.45&&s<approach-.06?way(path[leg],path[leg+1]):yaw1
    bearings.push(a+=clamp(wrap(goal-a)*18,-12,12)*beat)
  }
  const turned=t=>{
    const i=min(t/beat,bearings.length-1),n=min(Math.floor(i),bearings.length-2),lined=lerp(bearings[n],bearings[n+1],i-n)
    let a=lined+wrap(yaw1-lined)*fade(t,off,off+.3)
    if(ruin)a+=wrap(yaw2-yaw1)*(.3*fade(t,off+.3,touch)+.7*fade(t,touch+.02,spring-.08))
    return a
  }
  function plant(f,p,pitch=0,y=0){
    const x=(p.x-root.x)*100,z=(p.z-root.z)*100
    f.x=x*cos(yaw)-z*sin(yaw);f.z=x*sin(yaw)+z*cos(yaw);f.y=y;f.pitch=pitch;f.yaw=wrap(p.yaw-yaw);f.hold=1
  }
  // The last tenth of a fall aims the boot at its print.
  function reach(f,to,pitch,k){
    const a={...f}
    plant(f,to,pitch)
    for(const n of ['x','y','z','pitch','yaw'])f[n]=lerp(a[n],f[n],k)
  }
  function step(f,to,u,height){
    if(!u)return
    const {x,z,yaw:turn,pitch}=f,k=fade(u,0,1),arc=sin(PI*u)
    plant(f,to)
    f.x=lerp(x,f.x,k);f.z=lerp(z,f.z,k);f.yaw=lerp(turn,f.yaw,k)
    f.y=height*arc;f.pitch=pitch*(1-k)+.4*arc
  }
  const swing=(f,i,t,from,span)=>{
    const [x,y,z,pitch]=sample(air[i],t),k=fade(t,from,from+span)
    f.x=lerp(f.x,x,k);f.y=lerp(f.y,y,k);f.z=lerp(f.z,z,k);f.pitch=lerp(f.pitch,pitch,k);f.yaw*=1-k
  }
  function stepFeet(t){
    for(const [i,f] of feet.entries()){
      if(t<touch){
        // Her idle stance holds until the toes leave the lip.
        const [x,y,z,pitch]=sample(air[i],t),toe=.78*fade(t,off-.10,off),gone=t<off?t<approach?0:Math.hypot(root.x-lip.x,root.z-lip.z):lead
        f.hold=fade(t,off-.05,off+(running?.13:.17));f.shift=gone*100
        f.x=x;f.y=y;f.z=z;f.yaw=0;f.pitch=lerp(running?0:toe,pitch,f.hold)
        const goal=(ruin?ledge:ground)[i],k=fade(t,touch-.12,touch)
        if(k)reach(f,goal,i?.52:.30,k)
      }else if(ruin&&t<down){
        const s=t-touch
        if(i){
          plant(f,ledge[1],lerp(.52,.62,fade(s,0,.06)))
          step(f,push,clamp((s-.11)/.20),15)
          f.pitch+=.86*fade(t,spring-.13,spring)
          swing(f,i,t,spring-.02,.2)
        }else{
          plant(f,ledge[0],lerp(.30,0,fade(s,0,.055))+.8*fade(t,spring-.25,spring-.14))
          swing(f,i,t,spring-.17,.30)
        }
        const k=fade(t,down-.12,down)
        if(k)reach(f,ground[i],i?.52:.30,k)
      }else{
        const s=t-down
        plant(f,ground[i],i?lerp(.52,.80,fade(s,0,.08)):.30*(1-fade(s,0,.055)))
        if(i)step(f,settled,clamp((s-.21)/.20),7)
      }
    }
  }
  // Cloth and hair stream up against the fall, then swing back once.
  function stream(t){
    const speed=from=>fade(G*(t-from)-rise,1,13)
    const settle=s=>exp(-s*8)*cos(s*11)
    if(t<off)return 0
    if(t<touch)return speed(off)
    if(ruin&&t<down)return max(speed(spring)*(t>spring),settle(t-touch)*(1-fade(t,spring-.1,spring+.1)))
    return settle(t-down)*(1-fade(t,end-.15,end))
  }
  const place=(x,y,z)=>{const p=worldPoint(ruin,x,z,y);return V(p.x,p.y,p.z)}
  const above=ruin&&place(-2.35,lip.y+2.35,-2.5)
  const below=ruin&&[place(-2.3,first.y+1.5,.35),place(-2.0,last.y+1.55,.25)]
  const clockShots=ruin?.clockFrame&&[[4.2,15.4],[1.5,5.8],[6.9,9.7]]
  const clockExit=clockShots&&place(clockShots[2][0],0,clockShots[2][1])
  const cut=ruin?(ruin.clockFrame?off:off+.57):0,aim=V(),look=new Matrix4()
  // Swing over from the walking shot around her, at a steady distance, with her in frame.
  const near=camera.position.clone().sub(start),ahead=camera.getWorldDirection(V())
  const sight=camera.position.clone().addScaledVector(ahead,near.length()).sub(start)
  const glide=ruin?.5:.62
  function shoot(){
    if(ruin?.clockFrame){
      // A clockframe has a much longer vertical span than the old side ledges.
      // Use the open side of each bearing and follow the actor's *actual* height;
      // the selected lens is not a license to crop her boots out of the landing.
      const shot=clockShots[t<cut?0:t<spring?1:2]
      aim.copy(root)
      const towards=t<touch?touch:down,floor=t<touch?first.y:last.y
      const reveal=fade(t,towards-.22,towards-.12)*(1-fade(t,towards,towards+.035))
      camera.position.copy(place(shot[0],root.y+3.45,shot[1]))
      aim.y+=.82-.28*max(0,root.y-floor)*reveal
    }else if(ruin&&t>=cut){
      camera.position.copy(below[0]).lerp(below[1],fade(t,spring-.05,down+.1))
      aim.set(root.x,focus+.85,root.z)
    }else if(ruin){
      camera.position.copy(above)
      aim.set(root.x,focus+.75,root.z)
    }else{
      camera.position.set(root.x-2.9,focus+3,to.z+4.3)
      aim.set(root.x+.6,focus+.85,root.z)
    }
  }
  function pan(t){
    const k=fade(t,0,glide),x=camera.position.x-root.x,z=camera.position.z-root.z,from=Math.atan2(near.x,near.z)
    const turn=from+wrap(Math.atan2(x,z)-from)*k,reach=lerp(Math.hypot(near.x,near.z),Math.hypot(x,z),k)
    camera.position.set(root.x+sin(turn)*reach,lerp(root.y+near.y,camera.position.y,k),root.z+cos(turn)*reach)
    aim.sub(root).lerpVectors(sight,aim,k).add(root)
  }
  function frame(dt){
    // Follow her height a little late, so that the drop reads as a drop.
    focus=t<=0||ruin&&t>=cut&&t-dt<cut?root.y:lerp(focus,root.y,1-exp(-dt*(ruin?15:7)))
    shoot()
    for(const mark of landings)if(t>=mark)camera.position.y-=.05*exp(-(t-mark)*11)*sin((t-mark)*34)
    if(!direct&&t<glide)pan(t)
    camera.quaternion.setFromRotationMatrix(look.lookAt(camera.position,aim,camera.up))
    camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  // Masonry does not fade during a ride. Where any of it would come between her and the turning
  // camera, cut to the shot at once.
  // The old gallery pier is part of the rendered carcass, not a navigation
  // wall. Do not rotate the incoming camera through it at this exposed rim.
  const direct=!!ruin?.clockFrame||blocked()
  function blocked(){
    // The gate towers and the roof arch are not all in the collision map. Only a view from
    // behind her run can turn clear of them.
    if(!ruin&&Math.abs(wrap(Math.atan2(near.x,near.z)+1.83))>.42)return true
    const mark=t,p=V()
    let hit=false
    for(t=0;t<glide&&!hit;t+=1/30){
      travel(t);focus=root.y;shoot();pan(t)
      p.copy(root);p.y+=1.2
      const span=camera.position.distanceTo(p),n=Math.ceil(span/.12)
      for(let i=0;i<=n&&!hit;i++){
        const f=i/n,x=lerp(camera.position.x,p.x,f),y=lerp(camera.position.y,p.y,f),z=lerp(camera.position.z,p.z,f)
        hit=span*(1-f)>.35&&!map.clear(x,z,.2,y-start.y,start.y)
      }
    }
    t=mark;focus=start.y
    return hit
  }
  function ride(dt){
    t=min(end,t+dt)
    travel(t);yaw=turned(t);player.copy(root)
    ride.heading=yaw;ride.speed=t<approach?far/approach:0
    pose.weight=fade(t,running?off-.06:approach,running?off+.10:approach+.1)*(1-fade(t,end-.2,end))
    pose.body=sample(rows,t);pose.flow=stream(t);stepFeet(t)
    ride.landed=false
    for(const mark of landings)if(t>=mark&&sounded<mark){sounded=mark;ride.landed=true}
    frame(dt)
    return t>=end
  }
  ride.pose=pose;ride.direct=direct;ride.heading=heading;ride.speed=0;ride.marks={approach,off,touch,spring,down,end,cut}
  // Hand the walking camera the side of her that the last shot showed, or the way on from the roof.
  const exit=clockExit||below?.[1]
  ride.view=ruin?Math.atan2(last.x-exit.x,exit.z-last.z):1.25
  return ride
}
