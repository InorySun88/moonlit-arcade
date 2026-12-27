import {PI,clamp,max,min,abs,fade,lerp} from './geometry.js'

// The clock of a staged attack: how the body travels, where the camera stands and when time
// thickens. A channel is a list of [seconds, value, ease]. The ease says how the value arrives.
const eases={
  io:u=>u*u*(3-2*u), // leaves and arrives softly
  in:u=>u*u*(.4+.6*u), // gathers speed and lands hard
  out:u=>1-(1-u)**2.4, // bursts away and settles
  lin:u=>u,
  cut:u=>u<1?0:1 // holds the old value, then jumps
}
export function at(rows,t,rest=0){
  if(!rows?.length)return rest
  if(t<=rows[0][0])return rows[0][1]
  for(let i=1;i<rows.length;i++){
    const [end,v,ease]=rows[i]
    if(t<end){
      const [from,a]=rows[i-1]
      return lerp(a,v,(eases[ease]||eases.io)((t-from)/(end-from)))
    }
  }
  return rows.at(-1)[1]
}
const bump=(t,a,b,c,d)=>fade(t,a,b)*(1-fade(t,c,d))

// The same fields as steps() in kata.js, so the duel's root and camera keep one contract.
// f: 0 at the start of the approach, 1 at striking distance. z: metres past that point.
// sheath: 1 when both hands are at the scabbard (katana), drawn: how much of the blade is out of it.
export function travel(c,t){
  const {go,marks}=c.stage,forward=at(go.f,t),lift=max(0,at(go.lift,t))
  let near=Infinity
  for(const m of marks)if(abs(t-m.at)<abs(near))near=t-m.at
  const next=marks.find(m=>m.at>t),last=marks.findLast(m=>m.at<=t)
  const room=next?next.at-(last?.at||0):0
  const wind=next?bump(t,next.at-room*.95,next.at-room*.4,next.at-min(.13,room*.3),next.at-.01):0
  return {forward,rush:(at(go.f,t+.008)-at(go.f,max(0,t-.008)))/.016,lift,vault:clamp(lift/.8),air:clamp(lift/.8),
    turn:at(go.turn,t),flip:at(go.flip,t),roll:at(go.roll,t),side:at(go.side,t),ahead:at(go.z,t),down:at(go.down,t),pivot:at(go.sheath,t),drawn:at(go.drawn,t,1),
    wind,step:0,brace:0,sink:0,bank:0,slip:0,strike:fade(near,-.093,-.012)*(1-fade(near,.016,.119)),staged:true}
}
// Blade light. Every contact draws a trail, and so does any flourish that asks for one.
export const tracing=(c,t)=>c.stage.trace.some(([a,b])=>t>=a&&t<=b)?1:0
// Slow motion. The rate eases in and out, so a held beat never looks like a dropped frame.
export function tempo(c,t){
  let rate=1
  for(const [a,b,r] of c.stage.slow){
    const edge=min(.05,(b-a)*.3)
    rate=min(rate,lerp(1,r,bump(t,a-edge,a+edge,b-edge,b+edge)))
  }
  return rate
}
// A shot is given around the two fighters: yaw 0 looks over her shoulder at the mark, PI/2 is a
// profile from the open side. at: 0 frames her, 1 frames the mark. w: how much of the normal
// battle camera it replaces.
export function lens(c,t){
  const {cam}=c.stage,w=at(cam.w,t)
  if(w<.001)return null
  return {w,yaw:at(cam.yaw,t,.8),pitch:at(cam.pitch,t,.12),dist:at(cam.dist,t,3.4),fov:at(cam.fov,t,42),
    roll:at(cam.roll,t),at:at(cam.at,t,.5),up:at(cam.up,t),shift:at(cam.shift,t)}
}
// How the lash flies, for lash.js. It rolls out over the last tenth of a second before a hit, holds,
// then peels off from the grip outwards. A routine adds the rest as channels: `ring` follows a circle
// drawn at angle `whirl` (plane 0 overhead, PI/2 upright, yaw turns it), `wrap` winds it round the mark, in turns,
// `taut` keeps it on the mark without a hit, and roll (seconds), wave, jag, grow, lag, cone, stay and heat shape it.
export function lashing(c,t){
  if(c.family!=='whip')return null
  const {lash:o,marks}=c.stage,span=c.span,wrap=at(o.wrap,t)
  let past=-9,next=Infinity,extra=0
  for(const h of c.stage.routine.gesture?[]:c.hits)if(h.at>t)next=min(next,h.at)
    else if(h.at>past){past=h.at;extra=marks.some(m=>m.at===h.at)?0:extra+1}
  const main=marks.find(m=>m.at===next),since=t-past,taut=max(at(o.taut,t),clamp(wrap*4))
  const roll=clamp(1-(next-t)/at(o.roll,t,main?.13:.07)),peel=clamp((since-at(o.stay,t,.04))/.2)
  const soft=x=>{x=clamp(x);return x*x*(3-2*x)}
  // Extra hits follow the last crack so closely that the line stays out and only shivers.
  const flick=next<Infinity&&!main?{at:clamp((t-past)/(next-past)),size:.3,side:extra%2?-.7:.7}:null
  const beat=main&&roll?main:marks.findLast(m=>m.at<=t+.01&&m.s)||marks.find(m=>m.s)
  return {live:fade(t,0,.16)*(1-fade(t,span-.22,span)),trail:fade(t,.18,.34),flick,wrap,lag:at(o.lag,t,.17),grow:at(o.grow,t,1),ring:at(o.ring,t),
    plane:at(o.plane,t),yaw:at(o.yaw,t),cone:at(o.cone,t,.5),wave:at(o.wave,t),jag:at(o.jag,t),
    heat:at(o.heat,t,.4+.6*max(soft(roll*3),1-fade(since,.08,.4))),front:roll||(since<.1?1:-1),
    dir:beat?.dir||[0,1],whirl:ago=>at(o.whirl,t-ago),
    hold:u=>flick?1:max(taut,soft(roll*3-2*u),past>0?1-soft(peel*3-2*u):0)}
}
