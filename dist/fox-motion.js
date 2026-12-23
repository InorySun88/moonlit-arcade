import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,abs,max,min,clamp,fade,lerp} from './geometry.js'
import {placeLimb,elbowPole} from './footwork.js'

// Attack choreography for the two fox bosses, before their armour breaks. After the
// break, afterbreak.js takes over with the strokes named in performances.js.
//
// A pose holds targets, not joint angles, so it does not depend on the mesh. A rebuilt
// fox needs the same joints (torso, breast, neck, arms, legs), a fan and a list of tails.
//
// Metres and radians, in her own frame: +x is her left, +z is towards the player.
//   chest  yaw pitch roll        head   look nod (absolute, not relative to the chest)
//   hips   x sink z twist        front foot  step lift (forward, up)
//   r l    right and left hand, from the base of the chest. The right hand holds the fan.
//   fan    pitch yaw roll of the open face; open: 1 spread, 0 shut
//   tails  gather (up behind her), splay (out and down), lash (sideways), fire at the tips
//   root   turn jump, for the whole figure
const groups={chest:3,head:2,hips:4,foot:2,r:3,l:3,fan:3,open:1,tails:3,fire:1,turn:1,jump:1,cry:1}
const at={};let size=0
for(const [k,n] of Object.entries(groups)){at[k]=size;size+=n}
const rest={chest:[-.16,.05,0],head:[0,.02],hips:[0,.02,0,0],foot:[0,0],r:[-.34,.2,.26],l:[.28,.1,.2],
  fan:[.15,-.1,.55],open:1,tails:[0,0,0],fire:0,turn:0,jump:0,cry:0}
function pose(over,base=rest){
  const out={...base,...over}
  out.row=new Float64Array(size)
  for(const k in groups)out.row.set([].concat(out[k]),at[k])
  return out
}

// Each cut is a wind-up, the moment the fire leaves the fan, and the follow-through.
// The next wind-up starts from the last follow-through, so cuts chain without a reset.
function cut(load,hit,carry){
  const a=pose(load),b=pose({cry:.7,...hit}),c=pose({...hit,...carry})
  return [a,b,c]
}
const cuts={
  // Fan raised behind the right shoulder, drawn down across the body.
  fall:cut(
    {chest:[-.66,-.08,.1],head:[.1,.02],hips:[-.05,.15,-.1,-.3],r:[-.4,.6,.04],l:[.1,.34,.42],fan:[-.3,-.35,.62],open:.45,tails:[.46,0,-.2]},
    {chest:[.46,.27,-.12],head:[-.05,-.04],hips:[.03,.11,.08,.2],foot:[.13,0],r:[-.06,.16,.52],l:[.4,.02,-.08],fan:[1.02,.2,-.35],tails:[-.05,.2,.2]},
    {chest:[.7,.31,-.16],hips:[.04,.12,.09,.28],r:[.2,-.06,.4],l:[.44,.06,-.16],fan:[1.12,.4,-1.25],tails:[0,.12,.3]}),
  // Backhand from the left hip, opening the whole front.
  open:cut(
    {chest:[.6,.14,-.06],head:[.06,.05],hips:[.05,.16,-.08,.3],r:[.2,.12,.34],l:[.3,-.02,.1],fan:[.7,.5,-1.45],open:.4,tails:[.22,0,.22]},
    {chest:[-.4,.1,.08],head:[-.05,.04],hips:[-.03,.09,.07,-.18],foot:[.1,0],r:[-.36,.26,.44],l:[.32,.24,.14],fan:[.86,-.35,.75],tails:[0,.2,-.18]},
    {chest:[-.68,.04,.12],hips:[-.05,.08,.05,-.28],r:[-.55,.36,.14],l:[.36,.3,.12],fan:[.45,-.6,1.4],tails:[.05,.12,-.3]}),
  // Level forehand, delivered on a step.
  level:cut(
    {chest:[-.7,.08,.1],head:[.1,.04],hips:[-.05,.13,-.05,-.28],r:[-.54,.34,-.02],l:[.24,.26,.36],fan:[.2,-.7,1.35],open:.55,tails:[.26,0,-.24]},
    {chest:[.44,.16,-.06],head:[-.05,-.03],hips:[.03,.12,.11,.2],foot:[.19,0],r:[-.02,.34,.52],l:[.42,.12,-.1],fan:[.95,.2,-.3],tails:[-.05,.24,.2]},
    {chest:[.74,.14,-.1],hips:[.05,.12,.12,.3],r:[.3,.33,.34],l:[.46,.14,-.18],fan:[.75,.6,-1.25],tails:[0,.14,.32]}),
  // Up from the floor, finishing tall with the fan over her head.
  rise:cut(
    {chest:[.5,.34,-.08],head:[.04,.02],hips:[.03,.17,.02,.2],r:[.06,-.1,.36],l:[.34,-.04,-.04],fan:[1.3,.3,-1.7],open:.4,tails:[-.05,.24,.2]},
    {chest:[-.28,-.02,.08],head:[-.04,.05],hips:[-.02,.05,.09,-.12],foot:[.12,0],r:[-.2,.46,.46],l:[.34,.1,.1],fan:[.62,-.15,.3],tails:[.24,.04,-.14]},
    {chest:[-.44,-.14,.12],hips:[-.03,0,.05,-.2],r:[-.32,.8,.12],l:[.4,.16,.02],fan:[-.1,-.2,.42],tails:[.36,0,-.22]}),
  // Shut fan drawn at the hip, thrust straight out and snapped open.
  snap:cut(
    {chest:[-.72,.2,.06],head:[.12,.06],hips:[-.06,.21,-.1,-.36],r:[-.3,.02,.06],l:[.06,.3,.4],fan:[1.35,-.15,.15],open:0,tails:[.4,0,-.1]},
    {chest:[.5,.17,-.05],head:[-.06,.05],hips:[.03,.15,.15,.24],foot:[.26,0],r:[-.12,.2,.54],l:[.4,.08,-.2],fan:[1.02,.05,.05],open:1,tails:[-.05,.2,.08]},
    {chest:[.58,.18,-.05],r:[-.09,.18,.53],fan:[.92,.1,-.12],tails:[0,.24,.1]}),
  // The fire is gathered over the head on both palms, then thrown.
  cast:cut(
    {chest:[-.08,-.24,0],head:[0,-.02],hips:[0,-.01,-.05,0],r:[-.27,.84,.06],l:[.27,.84,.06],fan:[-.22,0,.2],tails:[.14,.3,0],fire:1},
    {chest:[.1,.36,0],head:[0,-.07],hips:[0,.15,.1,.06],foot:[.2,0],r:[-.16,.26,.52],l:[.22,.24,.5],fan:[1.12,0,.06],tails:[.22,0,0],fire:.55,cry:1},
    {chest:[.14,.42,0],hips:[0,.17,.11,.08],r:[-.25,.04,.46],l:[.3,.03,.44],fan:[1.3,0,.24],tails:[.1,.1,0],fire:0}),
  // A kiss blown from the left palm while the fan covers a cheek.
  kiss:cut(
    {chest:[.22,-.02,-.07],head:[-.14,.03],hips:[.05,.02,-.02,.1],r:[-.34,.4,.24],l:[.04,.41,.27],fan:[.12,-.15,.5],tails:[.16,0,.12]},
    {chest:[-.24,.12,.07],head:[.08,.05],hips:[-.04,.05,.06,-.12],foot:[.08,0],r:[-.42,.3,.1],l:[.08,.38,.54],fan:[.1,-.3,.9],tails:[0,.12,-.14],cry:.3},
    {chest:[-.3,.12,.09],r:[-.46,.26,.04],l:[.18,.34,.5],fan:[.05,-.35,1.1],tails:[0,.16,-.2],cry:0})
}
const ward=[
  pose({chest:[.1,-.16,0],head:[0,-.02],hips:[0,-.01,-.02,0],r:[-.2,.82,.12],l:[.26,.7,.14],fan:[-.1,0,.12],tails:[-.1,.2,0],fire:.5}),
  pose({chest:[-.1,.18,0],head:[.02,.06],hips:[0,.14,-.02,-.05],r:[-.05,.3,.46],l:[.2,.18,.4],fan:[.3,0,0],tails:[.44,0,0],fire:.8}),
  pose({chest:[-.1,.2,0],head:[.02,.06],hips:[0,.15,-.02,-.05],r:[-.05,.27,.46],l:[.21,.16,.4],fan:[.34,0,0],tails:[.48,0,0],fire:.3})
]

// pace stretches the whole clip. spin: full turns, and the cut they lead into. hold: how long
// she then stands over the player before the throw. volley: the tail fires fly at the player.
// kiss: the fire leaves from the left palm, and only then does she show the burning heart.
const plays={
  minor_strike:{cuts:['fall'],pace:1.16},
  minor_combo:{cuts:['open','level'],pace:1.12},
  minor_guard:{ward:true},
  lord_0_pursuit:{cuts:['snap'],pace:1.08},
  phase_1:{cuts:['cast'],pace:1.45,volley:true},
  burst_ultimate:{cuts:['cast'],pace:2.3,spin:1,into:0,jump:.21,hold:.34,volley:true},
  peony_fan:{cuts:['rise','fall'],pace:1.15},
  peony_kiss:{cuts:['kiss'],pace:1.1,kiss:true},
  secret_0_3_pursuit:{cuts:['snap'],pace:1.08},
  'secret_0_3:phase_1':{cuts:['open','level','rise'],pace:1.2},
  peony_burst:{cuts:['open','level','rise','cast'],pace:1.4,spin:1,into:3,jump:.11,volley:true}
}
const playFor=(id,move)=>plays[id+':'+move]||plays[move]
export const foxPace=(id,move)=>playFor(id,move)?.pace||1
// Fire leaves the fan this long before it lands.
export const foxFlight=.2

// Keys share one spline. Monotone tangents keep a held wind-up still, with no drift past it.
function track(keys){
  const n=keys.length,slopes=keys.map(()=>new Float64Array(size))
  for(let i=1;i<n-1;i++){
    const h0=keys[i].t-keys[i-1].t,h1=keys[i+1].t-keys[i].t
    for(let j=0;j<size;j++){
      const a=(keys[i].row[j]-keys[i-1].row[j])/h0,b=(keys[i+1].row[j]-keys[i].row[j])/h1
      if(a*b>0)slopes[i][j]=3*(h0+h1)/((2*h1+h0)/a+(h1+2*h0)/b)
    }
  }
  return {keys,slopes}
}
function read({keys,slopes},t,out,from,to){
  let i=1
  while(i<keys.length-1&&keys[i].t<t)i++
  const a=keys[i-1],b=keys[i],h=b.t-a.t,u=clamp((t-a.t)/h),v=1-u
  for(let j=from;j<to;j++)out[j]=a.row[j]*v*v*(1+2*u)+b.row[j]*u*u*(3-2*u)+
    h*u*v*(v*slopes[i-1][j]-u*slopes[i][j])
}
function compose(play,clip){
  const {impact,last}=clip,gap=clip.cadence||.206
  const keys=[]
  const key=(t,p)=>{if(!keys.length||t-keys.at(-1).t>.012)keys.push({t,row:p.row.slice()})}
  key(0,pose({}))
  if(play.ward){
    key(impact*.5,ward[0]);key(impact+.02,ward[1]);key(clip.span*.8,ward[2])
  }else{
    // Every hit keeps its own beat, so the count of cuts always matches the count of hits.
    const beats=max(1,Math.round((last-impact)/gap)+1),spun=play.spin?min(play.into,beats-1):-1
    for(let k=0;k<beats;k++){
      const release=impact+k*gap-foxFlight
      const last=play.cuts.length-1
      const [load,hit,carry]=cuts[play.cuts[k===beats-1?last:k%max(1,last)]]
      if(!k){
        // Never quite still: she keeps sinking into the wind-up until it breaks.
        const [hx,sink,hz,twist]=load.hips
        key(play.hold?release-play.hold:release*.5,load)
        key(release-.07,pose({hips:[hx,sink+.035,hz-.025,twist*1.12],
          tails:load.tails.map(v=>v*1.3),chest:load.chest.map(v=>v*1.12)},load))
      }else key(release-gap*.26,load)
      key(release+min(.05,gap*.22),hit)
      key(release+(k===beats-1?.16:gap*.45),carry)
    }
    if(spun>=0){
      // The turn ends on the wind-up of its cut, facing the player again.
      const end=impact+spun*gap-foxFlight-.03-(play.hold||0),start=spun?end-gap*1.9:end*.16
      play={...play,start,end}
    }
    // The follow-through eases on instead of stopping dead, and the fan drifts up to her face.
    const [,hit,carry]=cuts[play.cuts.at(-1)],on=pose({fire:0},carry)
    for(let j=at.chest;j<at.turn;j++)on.row[j]+=.3*(carry.row[j]-hit.row[j])
    key(last+.13,on)
    key(clip.span,pose({chest:[-.3,.1,.03],head:[.04,.05],hips:[-.02,.05,0,-.08],r:[-.2,.25,.34],l:[.3,.06,.2],fan:[.2,-.1,.3],tails:[.12,.08,-.06]}))
  }
  return {...track(keys),play}
}

const rad=PI/180
export function foxMotion(c,id){
  const {torso,breast,neck,arms,legs,hair,front,expression,fan,tails}=c
  const tracks=new WeakMap(),now=new Float64Array(size),lag=new Float64Array(size)
  const state={weight:0,jump:0,turn:0,aim:0,drag:0,spin:0,landed:false,kiss:false,hand:null}
  const g=(k,i=0)=>now[at[k]+i]
  const range=(from,upTo)=>[at[from],upTo?at[upTo]:size]
  const read1=(tr,t,k)=>read(tr,t,now,at[k],at[k]+groups[k])
  let current=null,time=0,twisted=false,release=0,arrive=0
  const target=V(),from=V(),world=new T.Matrix4()

  // Called once a frame. Null means that she is not attacking.
  function sample(clip,age,stage,mark){
    const play=clip&&stage<2&&playFor(id,clip.id)
    current=null;state.weight=0
    if(!play||clip.kind!=='enemy')return null
    if(!tracks.has(clip))tracks.set(clip,compose(play,clip))
    current=tracks.get(clip);time=age
    // Hips lead, then the chest, the hand, and last the fan.
    for(const [k,delay] of [['hips',-.022],['foot',-.022],['chest',0],['head',.012],['r',.014],['l',.02],['fan',.026],['open',.02],['fire',0],['cry',0]])
      read1(current,age-delay,k)
    read(current,age-.075,lag,at.chest,at.chest+1)
    state.drag=g('chest')-lag[at.chest]
    const {start,end,spin,jump}=current.play
    const whirl=end?clamp((age-start)/(end-start)):0
    state.turn=end?spin*tau*fade(whirl,0,1):0
    state.jump=end?jump*sin(PI*fade(whirl,.12,1)):0
    state.spin=sin(PI*whirl)
    state.weight=fade(age,0,min(.17,clip.impact*.3))*(1-fade(age,clip.last+.13,clip.span))
    state.kiss=!!current.play.kiss;state.hand=arms[state.kiss?1:0].palm
    state.landed=!!jump&&whirl>=.96
    release=clip.last-foxFlight;arrive=clip.last
    if(mark)target.copy(mark).setY(mark.y+1)
    state.aim=state.weight*fade(age,.03,(clip.impact-foxFlight)*.6)
    return state
  }

  const goal=V(),pole=V(),dir=V(),bent=V(),old=V()
  const turnTo=new T.Quaternion(),chest=new T.Quaternion(),inv=new T.Quaternion(),local=new T.Quaternion()
  const angle=new T.Euler(),yaw=new T.Quaternion()
  const euler=(x,y,z)=>turnTo.setFromEuler(angle.set(x,y,z,'YXZ'))
  const feet=[]
  // Runs after the resting pose. Every part blends from there, so a clip starts and ends on it.
  function apply(t,low){
    const w=state.weight*(1-low)
    if(!current||w<.0005)return
    twisted=true
    const giant=torso.parent.scale.y>1.5,whirl=state.spin||0
    // Remember where both boots stand before the hips move over them.
    torso.updateMatrix()
    for(const [i,{hip,knee,ankle}] of legs.entries()){
      const f=feet[i]??={at:V(),to:new T.Quaternion()}
      f.at.copy(ankle.position).applyQuaternion(knee.quaternion).add(knee.position)
        .applyQuaternion(hip.quaternion).add(hip.position).applyMatrix4(torso.matrix)
      f.to.copy(torso.quaternion).multiply(hip.quaternion).multiply(knee.quaternion).multiply(ankle.quaternion)
    }
    torso.position.x+=w*g('hips',0)
    torso.position.y-=w*g('hips',1)
    torso.position.z+=w*g('hips',2)
    torso.rotation.y=w*g('hips',3)
    const front1=legs.reduce((a,b,i)=>feet[i].at.z>feet[a].at.z?i:a,0)
    for(const [i,{hip,knee,ankle}] of legs.entries()){
      const f=feet[i],lead=i===front1
      if(lead){f.at.z+=w*g('foot',0);f.at.y+=w*g('foot',1)}
      // In the air the trailing knee folds and both toes point down.
      const air=w*clamp(state.jump*9)
      f.at.y+=air*(lead?.05:.17);f.at.x*=1-.45*air
      if(air)f.to.multiply(euler(air*(lead?.5:.8),0,0))
      // Lower the hips until both legs reach the floor.
      const reach=hip.position.y+torso.position.y-f.at.y
      const dx=f.at.x-torso.position.x-hip.position.x,dz=f.at.z-torso.position.z
      const leg=-knee.position.y-ankle.position.y-.003
      f.over=reach-Math.sqrt(max(.01,leg*leg-dx*dx-dz*dz))
    }
    torso.position.y-=max(0,...feet.map(f=>f.over))
    inv.copy(torso.quaternion).invert()
    for(const [i,{s,hip,knee,ankle,bendKnee}] of legs.entries()){
      const f=feet[i]
      goal.copy(f.at).sub(torso.position).applyQuaternion(inv)
      pole.set(s*.09,.04,1).applyQuaternion(yaw.copy(inv).slerp(local.identity(),.5))
      placeLimb(hip,knee,ankle,goal,pole,f.to.premultiply(inv))
      bendKnee()
    }
    breast.quaternion.slerp(euler(g('chest',1),g('chest',0),g('chest',2)),w)
    chest.copy(torso.quaternion).multiply(breast.quaternion)
    inv.copy(chest).invert()
    neck.quaternion.slerp(euler((giant?.3:.03)+g('head',1),g('head',0)-whirl*.2,-.3*g('chest',2)).premultiply(inv),w)
    for(const {s,arm,elbow,palm} of arms){
      const k=s<0?'r':'l'
      bent.copy(elbow.position).applyQuaternion(arm.quaternion)
      old.copy(palm.position).applyQuaternion(elbow.quaternion).add(elbow.position).applyQuaternion(arm.quaternion)
      goal.set(g(k,0),g(k,1),g(k,2))
      // Centrifugal: both arms fly out level through the turn.
      if(whirl)goal.lerp(dir.set(s*.6,.4,.12),.72*whirl)
      goal.sub(arm.position)
      dir.copy(goal).normalize()
      elbowPole(pole,s,dir,.16).normalize()
      bent.projectOnPlane(dir.copy(old).normalize()).normalize()
      goal.lerpVectors(old,goal,w).add(arm.position)
      pole.lerpVectors(bent,pole,w)
      local.copy(palm.quaternion)
      placeLimb(arm,elbow,palm,goal,pole,turnTo.identity())
      palm.quaternion.copy(local).slerp(euler(s<0?-.12:-.3,s*.2,s*.1),w)
    }
    hair.rotation.y-=w*(.55*state.drag+.5*whirl)
    hair.rotation.x+=w*.2*max(0,g('chest',1))
    front.rotation.y-=w*.18*state.drag
    expression.value.z=max(expression.value.z,w*g('cry')*.8)
    // Read each tail a little later than the one inside it, so a lash runs outwards.
    for(const {tail,f,flame,phase} of tails){
      read(current,time-.03-.075*abs(f),now,at.tails,at.tails+3)
      const [gather,splay,lash]=now.subarray(at.tails,at.tails+3)
      tail.rotation.z+=w*(f*(gather*1.15-splay*.62)-lash*(1-.35*abs(f))-.32*whirl)
      tail.rotation.x+=w*(.24*gather-.3*splay*(1-abs(f))+.16*whirl)
      tail.rotation.y+=w*(.5*lash+.4*whirl)
      let heat=w*g('fire')*clamp(1.6-abs(f)*.6)
      // The nine fires leave from the middle tail outwards and land on the same beat.
      const start=release+.09*abs(f),fly=current.play.volley&&time>start?clamp((time-start)/(arrive+.03+.05*abs(f)-start)):0
      flame.position.copy(flame.userData.rest)
      if(fly)heat=fly<1?w:0
      flame.visible=heat>.03
      if(flame.visible)flame.scale.set(heat,heat*(1.1+.22*sin(t*19+phase)),heat)
      if(flame.visible&&fly){
        torso.parent.updateMatrix();torso.updateMatrix();tail.updateMatrix()
        world.copy(torso.parent.matrix).multiply(torso.matrix).multiply(tail.matrix)
        const u=fly*fly*(1.6-.6*fly)
        from.copy(flame.position).applyMatrix4(world)
        dir.lerpVectors(from,target,u)
        dir.x+=f*1.1*sin(PI*u);dir.y+=(.5+.6*(1-abs(f)))*sin(PI*u)
        flame.position.copy(dir.applyMatrix4(world.invert()))
        flame.scale.multiplyScalar(1-.45*u)
      }
    }
  }
  // The fan and the sleeves are set last, against the finished arm.
  function hold(basis,right){
    const w=state.weight
    if(!current||!w)return false
    local.copy(basis).multiply(right.arm.quaternion).multiply(right.elbow.quaternion).multiply(right.palm.quaternion).invert()
    const whirl=state.spin||0
    fan.quaternion.slerp(local.multiply(euler(lerp(g('fan',0),.25,whirl),lerp(g('fan',1),0,whirl),lerp(g('fan',2),1.45,whirl))),w)
    fan.scale.x=lerp(1,lerp(.13,1,clamp(g('open'))),w)
    return true
  }
  // Undo last frame before the resting pose reads the hips again.
  function rest(){
    for(const {flame} of tails)if(flame.visible){
      flame.visible=false;flame.scale.setScalar(1);flame.position.copy(flame.userData.rest)
    }
    fan.scale.x=1
    if(twisted)torso.rotation.y=0
    twisted=false
  }
  return {sample,apply,hold,state,rest}
}
