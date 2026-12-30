import {clamp,fade,lerp,max,min,abs,sin,cos,PI} from './geometry.js'

// Stairs are walked by placing feet, not by correcting a level stride. Each step
// picks its tread before the boot leaves the ground, the stride is a whole number
// of treads, and the body follows a smoothed line over the lips. Travel speed is an
// input: only the cadence adapts to the flight. Lengths are centimetres.
const riser=16,reachLimit=84.55,searchStep=1.5
const wrap=a=>Math.atan2(sin(a),cos(a))
const smoother=u=>u*u*u*(u*(6*u-15)+10)
// A hump over the unit interval, level at both ends, highest at m.
const bump=(u,m=.5)=>u<=0||u>=1?0:(u/m)**2*((1-u)/(1-m))**(2*(1-m)/m)
const crest=up=>.5+(up>0?-.08:-.05)*up
// Where the outsole may bear: heel, waist, ball and toe, ahead of the ankle and to its sides.
const soleAt=[[-4.6,3.1],[-4.6,-3.1],[6,4.2],[6,-4.2],[16.5,4.7],[16.5,-4.7],[23.4,1],[23.4,-1]]

// A jump in the floor of more than a riser is a wall. The sole's outline is tested against it.
// Check both sides of the raised heel and leave toe room for the uphill offset.
const wall=25,outline=[[-4.6,3.8],[-4.6,-3.8],[16.5,4.7],[16.5,-4.7],[27,0]]

// Same contact test for the lead boot and measured soles. Each row is
// forward, down and optionally sideways from the ankle, in centimetres.
const outlineUnder=[[-1.7,11],[6,10.8],[11,10.7],[16.5,10.65],[21.8,10.6]]
export function treadDepth(pitch,yaw,x,y,z,at,points=outlineUnder){
  const s=sin(yaw),c=cos(yaw),sp=sin(pitch),cp=cos(pitch)
  let deep=0
  for(const [d,h,w=0] of points){
    const a=d*cp-h*sp
    deep=max(deep,at(x+a*s+w*c,z+a*c-w*s)-(y-h*cp-d*sp))
  }
  return deep
}

// The movement heading still drives collision, pivots and the minimap. Only the
// posed body follows this facing: two quick opposing side inputs on an uphill
// forward step are lane corrections, not alternating 45 degree turns.
export function ascentFacing(){
  let side=0,age=0,neutral=0,hold=0,bias=0,last=0
  return (dt,heading,forward,lateral,walking=true)=>{
    if(!walking||dt>.25){side=age=neutral=hold=bias=0;last=heading;return heading}
    if(!dt)return heading+bias
    age+=dt;hold=max(0,hold-dt)
    const sign=lateral!==null&&abs(lateral)>.28?Math.sign(lateral):0
    if(lateral===null||abs(wrap(heading-forward))>1.18){
      // Lost the tread, reversed or stopped: release, never impose uphill yaw.
      side=0;hold=0
    }else if(sign){
      if(sign!==side){
        if(sign===-side&&age<=.34)hold=.34
        side=sign;age=0
      }
      neutral=0
    }else if((neutral+=dt)>.08)side=hold=0
    if(hold>0){
      // Give the planted foot about one support interval to finish its step.
      const aim=forward+.06*wrap(heading-forward),prev=last+bias
      bias=wrap(prev+(1-Math.exp(-3*dt))*wrap(aim-prev)-heading)
    }else if(bias){
      // Release only the visual offset; a genuine turn retains its own speed.
      bias*=Math.exp(-6*dt)
      if(abs(bias)<.001)bias=0
    }
    last=heading
    return heading+bias
  }
}

export function stairGait(){
  const feet=[-1,1].map(s=>({s,swinging:false,x:0,y:0,z:0,yaw:0,edge:21.73,land:0,touch:0,late:0,
    from:{x:0,y:0,z:0,pitch:0,yaw:0},to:null,goal:null,arc:0,p:0,p0:0,p1:1,clock:-1,time:0,up:0,rise:0,
    slip:{x:0,y:0,z:0},out:{x:0,y:0,z:0,pitch:0,yaw:0,swing:0}}))
  const state={bellSkirt:false,weight:0,slope:0,rise:0,body:0,step:79,duty:.56,feet,drop:0,correction:0}
  let on=0,quiet=0,treads=0,wasMoving=false
  // Rolling onto the toe lifts the ankle and carries it over the bearing edge.
  const lift=(a,edge)=>max(11*cos(a)-1.7*sin(a),10.61*cos(a)+edge*sin(a))
  const roll=(a,edge)=>(a<0?-1.7:edge)*(1-cos(a))+10.61*sin(a)
  function planted(f,pitch,out){
    const r=roll(pitch,f.edge)
    out.x=f.x+r*sin(f.yaw);out.z=f.z+r*cos(f.yaw)
    out.y=f.y+lift(pitch,f.edge);out.pitch=pitch;out.yaw=f.yaw
    // Ease out whatever the last frame of the swing left over.
    if(out===f.out){out.x+=f.slip.x;out.y+=f.slip.y;out.z+=f.slip.z}
    return out
  }

  // Look for a tread near the ideal spot. Climbing needs the ball of the foot on
  // stone and room for the toe; descending needs the heel clear of the last riser.
  function choose(at,x,z,yaw,up,range){
    const s=sin(yaw),c=cos(yaw)
    let best=null
    const scan=(across,range)=>{
      const u=across?c:s,v=across?-s:c,X=best&&across?best.x:x,Z=best&&across?best.z:z,moved=best&&across?abs(best.offset):0
      for(let i=0;i<=2*Math.ceil(range/searchStep);i++){
        const d=(i&1?1:-1)*Math.ceil(i/2)*searchStep
        const cost=weigh(at,X+d*u,Z+d*v,s,c,up)
        cost.total=cost.fault+abs(d)+moved
        if(!best||cost.total<best.total)best={...cost,x:X+d*u,z:Z+d*v,yaw,offset:across?best.offset:d}
        if(best.total<=abs(d)+moved+searchStep)break
      }
    }
    scan(false,range)
    // Side-on to the flight, a small step across finds the tread instead.
    if(best.fault>=40)scan(true,10)
    best.edge=bearing(at,best)
    return best
  }
  function weigh(at,x,z,s,c,up){
    const anchor=up>=0?16.5:6,y=at(x+anchor*s,z+anchor*c)
    let fault=0,high=0
    for(const [d,w] of soleAt){
      const h=at(x+d*s+w*c,z+d*c-w*s)-y
      high=max(high,h)
      if(h>1)fault+=70
      else if(h<-1)fault+=.5*(up>=0?(d<0?2:d<10?9:30):(d<0?34:d<10?30:d<20?7:1.5))
    }
    // Toe and heel cannot share a point with the riser in front or behind.
    if(at(x+24.8*s,z+24.8*c)-y>1)fault+=26
    if(at(x-5*s,z-5*c)-y>1)fault+=26
    // Where no spot is clean, stand on the highest tread under the sole, never inside it.
    return {y:y+(high>riser/2?min(high,1.6*riser):0),fault,total:0}
  }
  // The last point of the outsole with stone under it is where the boot rolls off.
  function bearing(at,{x,y,z,yaw}){
    for(let d=21.73;d>7;d-=2.4)if(at(x+d*sin(yaw),z+d*cos(yaw))>y-1)return d
    return 7
  }
  // Raise the arc just enough that heel, ball and toe pass over every nosing.
  function clearance(at,f,end,up,run){
    let arc=2.6+3*run*(1-abs(up)*.6)
    const pose={}
    for(let i=1;i<=12;i++){
      const u=.08+i*.062
      along(f,end,u,up,0,run,pose)
      const s=sin(pose.yaw),c=cos(pose.yaw),sp=sin(pose.pitch),cp=cos(pose.pitch)
      for(const [d,h] of [[-2.1,11],[8,9.4],[17,10.7],[23.4,10]]){
        const o=d*cp-h*sp,bottom=pose.y-h*cp-d*sp
        arc=max(arc,(at(pose.x+o*s,pose.z+o*c)+.9-bottom)/bump(u,crest(up)))
      }
    }
    return min(arc,17)
  }
  function along(f,end,u,up,arc,run,out){
    const a=f.from,climb=max(0,up),fall=max(0,-up)
    // Up: the knee lifts first and draws the toe back off the riser.
    // Down: the shin reaches out a little ahead of the drop.
    // The boot itself needs about a riser and a half of headroom, however tall the step.
    const early=(state.bellSkirt ? .15 : 1)*.33*climb*clamp(62/max(1,end.y-a.y),.4,1.45)
    const h=smoother(clamp(u/(1-early))),g=smoother(clamp((u-.03*climb)/(1-.03*climb-.1*fall)))
    const back=4.5*climb*bump(clamp(u*2)),s=sin(a.yaw),c=cos(a.yaw)
    out.x=lerp(a.x,end.x,g)-back*s;out.z=lerp(a.z,end.z,g)-back*c
    out.pitch=lerp(a.pitch,end.pitch,smoother(clamp(u/(.8-.14*fall))))+bump(clamp(u*1.4))*(.34*climb+.2*run*(1-fall)-.1*fall)
    // Carry the sole, not the ankle, so that pointing the toe never dips it.
    out.y=lerp(a.y-lift(a.pitch,21.73),end.y-lift(end.pitch,21.73),h)+arc*bump(u,crest(up))+lift(out.pitch,21.73)
    out.yaw=a.yaw+wrap(end.yaw-a.yaw)*smoother(u)
    return out
  }
  const landing={}
  function depart(f,p){
    Object.assign(f.from,{x:f.out.x,y:f.out.y,z:f.out.z,pitch:f.out.pitch,yaw:f.out.yaw})
    f.swinging=true;f.to=null;f.p0=p;f.p1=p<.25?p+.42:1;f.arc=0
  }
  function settle(f,at,keep=true){
    f.swinging=false;f.clock=-1
    if(f.to){
      for(const key of ['x','z','yaw'])f[key]=f.goal[key]
      // Read the tread again underfoot. It was chosen most of a stride away.
      f.y=weigh(at,f.x,f.z,sin(f.yaw),cos(f.yaw),f.up).y;f.edge=bearing(at,f)
    }
    f.land=f.touch||0
    const {x,y,z,pitch}=f.out
    f.slip.x=f.slip.y=f.slip.z=0
    if(keep){
      planted(f,f.land,landing)
      f.slip.x=x-landing.x;f.slip.z=z-landing.z
      f.slip.y=y-lift(pitch,21.73)-f.y
    }
  }

  // A cheap look at the floor ahead, behind and beside the boots.
  function survey(c){
    const {ground,heading}=c,reach=[0,20,40,60,80,100+14*c.speed],front=reach.map(z=>ground(0,z,false))
    const back=[0,-20,-42].map(z=>ground(0,z,false))
    let steep=0
    for(const line of [front,back])for(let i=1;i<line.length;i++){
      const d=line===front?reach[i]-reach[i-1]:i===2?-22:-20
      const g=(line[i]-line[i-1])/d
      // Past a void the support falls back to her own level. That is no slope.
      if(abs(g)<1.3&&abs(g)>abs(steep))steep=g
    }
    const side=max(abs(ground(17,0,true)),abs(ground(-17,0,true)),abs(ground(17,24,true)),abs(ground(-17,24,true)))
    const near=side>1.2||abs(steep)>.02||[[0,30],[0,55],[15,32],[-15,32]].some(([x,z])=>abs(ground(x,z,true))>1.2)
    // Average the walking line over a pace, so the pelvis rounds off both lips.
    let sum=0,n=0
    for(let z=-48;z<=48;z+=12){const w=1-abs(z)/60;sum+=w*ground(0,z,false);n+=w}
    const slope=(ground(0,36,false)-ground(0,-36,false))/72
    return {near,steep,rise:sum/n,slope:abs(slope)<1.3?slope:0,heading}
  }

  function update(c){
    const {dt,ground,moving,warp,heading,speed,pace,run,limbs,lean=0}=c
    if(!ground){on=state.weight=0;for(const f of feet)f.at=null;return state}
    const look=survey(c),X=c.x,Y=c.y,Z=c.z,s=sin(heading),k=cos(heading)
    quiet=look.near?0:quiet+dt
    const settled=quiet>.12&&feet.every(f=>!f.swinging||moving)
    const seed=on===0
    if(!look.near&&on===0){state.weight=0;for(const f of feet)f.at=null;wasMoving=moving;return state}
    on=look.near?(warp?1:min(1,on+dt/.13)):settled?max(0,on-dt/.24):on
    state.weight=fade(on,0,1)
    const smooth=warp||seed?1:1-Math.exp(-dt*11)
    const q=fade(abs(look.slope),0,.34),steep=fade(abs(look.steep),0,.34)
    state.slope=lerp(state.slope,clamp(look.slope/.5,-1,1),smooth)
    state.rise=lerp(state.rise,look.rise,warp||seed?1:1-Math.exp(-dt*24))
    state.body=lerp(state.body,q,smooth)
    // World height under a world point. A deck beside the stairwell, or a drop, is
    // nowhere to put a boot: heights beyond what this flight can reach are capped, and so rejected.
    const at=(x,z)=>{
      const u=x-X,v=z-Z,h=ground(u*k-v*s,u*s+v*k,true)
      const most=25+1.15*abs(look.steep)*Math.hypot(u,v)
      return Y+clamp(h,-most,most)
    }
    // Her body cannot cross a wall or the edge of a deck, so neither may a boot. This needs
    // the raw height: past her reach, ground() reads as her own level.
    const raw=(x,z)=>{const u=x-X,v=z-Z;return ground(u*k-v*s,u*s+v*k,'raw')}
    const crosses=(x,z)=>{
      const n=Math.ceil(Math.hypot(x-X,z-Z)/6)
      for(let i=1,last=raw(X,Z);i<=n;i++){
        const h=raw(lerp(X,x,i/n),lerp(Z,z,i/n))
        if(abs(h-last)>wall)return true
        last=h
      }
      return false
    }
    const walled=(x,z,yaw)=>outline.some(([d,w])=>crosses(x+d*sin(yaw)+w*cos(yaw),z+d*cos(yaw)-w*sin(yaw)))
    // Shorten the step until the whole sole stays on her side.
    const place=(x,z,yaw,up,range)=>{
      for(let m=1;m>-.01;m-=.1){
        const a=lerp(X,x,m),b=lerp(Z,z,m)
        if(walled(a,b,yaw))continue
        const plan=choose(at,a,b,yaw,up,m<1?min(range,9):range)
        if(!walled(plan.x,plan.z,yaw))return plan
      }
      return choose(at,x,z,yaw,up,range)
    }
    state.at=at
    // A stride spans whole treads. Broad treads take two at a walk and three at a run.
    const want=lerp(lerp(27,53,pace),80,run),spacing=abs(look.steep)>.05?riser/abs(look.steep):0
    let step=lerp(79.2*max(.3,pace),104,run)
    if(spacing){
      let whole=want
      if(spacing<want*1.45){
        if(!treads||abs(want/spacing-treads)>.72)treads=clamp(Math.round(want/spacing),1,4)
        whole=treads*spacing
      }
      step=lerp(step,whole,steep)
    }else treads=0
    state.step=lerp(state.step,step,warp||seed?1:1-Math.exp(-dt*14))
    const stride=2*state.step,travel=(state.bellSkirt ? .78 : 1)*min(lerp(.6,.42,run)*stride,lerp(88,66,steep))
    const duty=state.duty=clamp(travel/stride,.24,.62),climb=state.slope
    // A wide hem needs the uphill tread nearer the body. Keep the same cadence.
    const tuck=state.bellSkirt?lerp(12,19,run)*fade(look.steep,0,.34):0
    const lead=travel*lerp(.355,climb>0?.43:.33,abs(climb))-tuck
    const width=lerp(4.6,6.6,state.body),out=.09+.03*state.body+.1*max(0,-climb)
    // The first boot down sets the rhythm for this flight; ease the phase onto it.
    state.correction*=Math.exp(-dt*3)

    for(const [i,f] of feet.entries()){
      const leg=limbs[i],side=f.s
      f.p=(c.phase+(side>0?.5:0))%1
      if(seed||warp){
        // Take over whatever the level gait is doing, mid-step or not.
        const g=leg.goal,pitch=leg.pitch||0,yaw=leg.yaw||0,r=pitch>0?roll(pitch,21.73):0
        f.out.x=X+g.x*k+g.z*s;f.out.z=Z+g.z*k-g.x*s
        f.out.y=Y+g.y+lift(pitch,21.73);f.out.pitch=pitch;f.out.yaw=heading+yaw
        f.edge=21.73;f.land=0;f.swinging=false;f.clock=-1;f.to=null
        f.slip.x=f.slip.y=f.slip.z=0
        f.x=f.out.x-r*sin(f.out.yaw);f.z=f.out.z-r*cos(f.out.yaw);f.yaw=f.out.yaw
        f.y=at(f.x+8*sin(f.yaw),f.z+8*cos(f.yaw))
        if(!warp&&moving&&(g.y>1.2||f.p>duty))depart(f,f.p)
      }
    }
    if(moving){
      for(const f of feet){
        if(f.swinging&&f.clock>=0)depart(f,f.p)
        f.clock=-1
        const u=X-f.x,v=Z-f.z,behind=u*s+v*k,aside=abs(u*k-v*s),twist=abs(wrap(f.yaw-heading))
        if(!f.swinging){
          const other=feet[f.s<0?1:0]
          // Left out of reach by a turn, it has to go even with the other foot in the air.
          if(f.far>4||f.p>=duty&&f.p<.93||(twist>1||aside>24||behind>travel-lead+18||behind<-62)&&!other.swinging)depart(f,f.p)
        }else if(f.p<f.p0-.02||f.p>=f.p1){
          // After a reversal the boot may still be on its way. Give it a short extra step.
          if(f.late>5){depart(f,f.p);f.p1=min(1,f.p+.24)}else settle(f,at)
        }
      }
    }else{
      // Come to rest one foot at a time, each on the nearest sound tread.
      if(wasMoving||warp||seed)for(const f of feet)if(f.swinging){depart(f,0);f.clock=0;f.time=.24}
      for(const f of feet){
        const leg=limbs[f.s<0?0:1],hx=f.s*9.33+c.stand*.72,hz=c.stand*10.63*f.s+.41-3*max(0,-climb)
        const x=X+hx*k+hz*s,z=Z+hz*k-hx*s,yaw=heading+f.s*(.164+.056*c.stand*f.s)
        if(warp){
          f.to=f.goal=place(x,z,yaw,climb,15);f.touch=0;f.up=climb;settle(f,at,false)
          continue
        }
        if(f.swinging)f.home={x,z,yaw}
        else if(feet.every(o=>!o.swinging)&&(Math.hypot(f.x-x,f.z-z)>17||abs(wrap(f.yaw-yaw))>.42||walled(f.x,f.z,f.yaw))){
          const plan=place(x,z,yaw,climb,15)
          if(Math.hypot(f.x-plan.x,f.z-plan.z)>7||walled(f.x,f.z,f.yaw)||abs(wrap(f.yaw-yaw))>.42){
            depart(f,0);f.clock=0;f.time=.3;f.home={x,z,yaw}
          }
        }
        if(f.swinging&&(f.clock+=dt)>=f.time&&(f.late<=5||f.clock>.8))settle(f,at)
      }
    }
    for(const f of feet){
      const o=f.out
      if(!f.swinging){
        for(const key of ['x','y','z'])f.slip[key]*=Math.exp(-dt*26)
        const load=moving?clamp(f.p/duty):0
        const push=climb>=0?lerp(.7,.86,climb)+.1*run:lerp(.7,.62,-climb)
        const pitch=moving?max(f.land*(1-fade(load,0,.24)),push*min(1,.35+pace)*fade(load,.42,1)):
          o.pitch*Math.exp(-dt*14)
        planted(f,moving?pitch:abs(pitch)<.002?0:pitch,o)
        o.swing=0
        continue
      }
      const timed=f.clock>=0,u=timed?clamp(f.clock/f.time):clamp((f.p-f.p0)/(f.p1-f.p0))
      let x,z,yaw
      if(timed)({x,z,yaw}=f.home)
      else{
        const ahead=(f.p1-f.p)*stride+lead-(f.p1%1)*stride
        const across=f.s*width+lean*2.4
        x=X+across*k+ahead*s;z=Z+ahead*k-across*s;yaw=heading+f.s*out
      }
      // Keep the chosen tread unless she changes course or pace enough to need another.
      if(!f.to||u<.8&&Math.hypot(x-f.askX,z-f.askZ)>4||abs(wrap(yaw-f.to.yaw))>.12&&u<.8){
        // Judge the flight where the boot lands: the hips may still be on the landing.
        if(!f.to)f.up=clamp((at(x+34*s,z+34*k)-at(x-18*s,z-18*k))/26,-1,1)
        const plan=place(x,z,yaw,f.up,timed?15:clamp(spacing*.62||0,9,17))
        const old=f.to&&weigh(at,f.to.x,f.to.z,sin(yaw),cos(yaw),f.up)
        const off=f.to?Math.hypot(f.to.x-x,f.to.z-z):0
        if(!f.to||walled(f.goal.x,f.goal.z,yaw)||old.fault+off>plan.total+9||abs(wrap(yaw-f.to.yaw))>.12)f.goal=plan
        f.askX=x;f.askZ=z
        if(!f.to){
          f.to={...f.goal}
          if(!timed&&spacing)state.correction=clamp(((f.to.x-x)*s+(f.to.z-z)*k)/stride,-.12,.12)
        }
        f.touch=f.up>=0?.05*(1-f.up)-.02:-f.up*(f.goal.edge>15?.3:.1)
        f.high=0
      }
      // A changed target is approached, never jumped to; it is exact at touchdown.
      const near=1-(1-fade(u,.45,.84))*Math.exp(-dt*20)
      for(const key of ['x','y','z','edge'])f.to[key]=lerp(f.to[key],f.goal[key],near)
      f.to.yaw+=wrap(f.goal.yaw-f.to.yaw)*near
      planted(f.to,f.touch,landing)
      if(!f.high)f.rise=clamp((f.goal.y-f.y)/max(24,.3*Math.hypot(f.goal.x-f.from.x,f.goal.z-f.from.z)),-1,1)
      if(!f.high)f.high=clearance(at,f,landing,f.rise,run)
      f.arc=f.arc?lerp(f.arc,f.high,1-Math.exp(-dt*24)):f.high
      const {x:px,y:py,z:pz}=o
      along(f,landing,u,f.rise,f.arc,run,o)
      // A turning toe can sweep outside both safe landing spots. Tuck
      // the swinging boot back toward the body before limiting its speed.
      for(let i=0;i<8&&walled(o.x,o.z,o.yaw);i++){
        o.x=lerp(o.x,X,.1);o.z=lerp(o.z,Z,.1)
      }
      // No leg swings faster than a sprint, however sharply she turns.
      const far=Math.hypot(o.x-px,o.y-py,o.z-pz),top=dt*(720+215*speed)
      if(far>top){const m=top/far;o.x=lerp(px,o.x,m);o.y=lerp(py,o.y,m);o.z=lerp(pz,o.z,m)}
      f.late=max(0,far-top)
      o.swing=u
    }
    wasMoving=moving
    return state
  }

  // Reach first by rolling onto the toe, as a real push-off does, then by the pelvis.
  // hipAt gives a hip in world centimetres before the drop is applied.
  function balance(dt,hipAt,warp){
    let need=0
    for(const f of feet){
      const o=f.out,h=hipAt(f.s)
      const share=f.swinging?max(fade(o.swing,.62,1),1-fade(o.swing,0,.2)):1
      const spare=f.swinging?0:.55*fade(f.p/state.duty,.2,.75)
      const far=()=>Math.hypot(o.x-h.x,o.y-h.y+state.drop,o.z-h.z)-reachLimit
      if(spare&&far()>0){
        const base=o.pitch
        let low=0,high=min(spare,max(0,1.2-base))
        for(let i=0;i<7;i++){
          const mid=(low+high)/2
          planted(f,base+mid,o)
          if(far()>0)low=mid;else high=mid
        }
        planted(f,base+high,o)
      }
      const flat=Math.hypot(o.x-h.x,o.z-h.z)
      f.far=f.swinging?0:max(Math.hypot(o.x-h.x,o.y-h.y+state.drop,o.z-h.z)-reachLimit,o.y-h.y+state.drop+20)
      const gap=h.y-o.y-Math.sqrt(max(0,reachLimit**2-flat*flat))
      need=max(need,min(17,gap)*share)
    }
    state.drop=warp?need:lerp(state.drop,need,1-Math.exp(-dt*(need>state.drop?26:8)))
    for(const f of feet)rescue(f,hipAt(f.s),dt,warp)
    return state.drop
  }
  // The leg may still not get there. Bring the boot in under the hip until it does, and
  // over any nosing on the way, rather than let the shin drag it through the stone.
  function buried(o,x,y,z){
    return treadDepth(o.pitch,o.yaw,x,y,z,state.at)
  }
  function rescue(f,h,dt,warp){
    const o=f.out,hipY=h.y-state.drop
    let {x,y,z}=o,over=0
    const miss=()=>max(Math.hypot(x-h.x,y+over-hipY,z-h.z)-reachLimit,y+over-hipY+4)
    // The knee absorbs a few centimetres. Beyond that she would drag the boot.
    if(miss()>8)for(let t=.04;t<1.01;t+=.04){
      x=lerp(o.x,h.x,t);z=lerp(o.z,h.z,t);y=lerp(o.y,min(o.y,hipY-60),t)
      over=max(0,buried(o,x,y,z))
      if(miss()<=0)break
    }
    if(!over){const deep=buried(o,x,y,z);if(deep>2)over=deep}
    y+=over
    if(f.at&&!warp){
      // No boot moves faster than this, not even to get out of the way.
      const far=Math.hypot(x-f.at.x,y-f.at.y,z-f.at.z),top=1650*dt
      if(far>top){const m=top/far;x=lerp(f.at.x,x,m);y=lerp(f.at.y,y,m);z=lerp(f.at.z,z,m)}
    }
    o.x=x;o.y=y;o.z=z;f.at={x,y,z}
  }
  function rear(){
    // On a restart the lower or trailing boot leaves first.
    return feet[0].out.y<feet[1].out.y-4?feet[0].s:feet[1].out.y<feet[0].out.y-4?feet[1].s:0
  }
  return {state,update,balance,rear}
}
