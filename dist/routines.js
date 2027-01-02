import {clamp,lerp,max,min,abs,PI} from './geometry.js'
import {K,pose,mix,slopes,stances,make,stroke,shot,cut,thrust,rowSize} from './kata.js'
import katana from './routines/katana.js'
import daggers from './routines/daggers.js'
import greatsword from './routines/greatsword.js'
import hammer from './routines/hammer.js'
import spear from './routines/spear.js'
import bow from './routines/bow.js'
import whip from './routines/whip.js'
import special from './routines/special.js'

// Yinling's staged attacks. A routine is written per card, as beats counted from their contact:
//
//   {tail:.5, beats:[{gap:.62, s:cut(-1,-.4), body:[[-.5,{y:20}]], go:{lift:[[-.3,0],[-.1,.9,'out'],[0,0,'in']]},
//     cam:{w:[[-.5,0],[-.2,1]],yaw:[[-.5,.8]]}, fx:[[0,'arc',{size:2}]], slow:[[-.1,.05,.3]], stop:.1, knock:{push:.4}}]}
//
//   gap    seconds from the previous contact (or the start) to this one
//   s      a stroke: a name from kata.js, or cut()/thrust() for one of its own
//   wait   how long she holds the wind-up. strike: how long the cut takes
//   body   extra poses [seconds from contact, {fields}, base]. base: guard, wind, hit or out
//   go     travel channels, see staging.js. f is written for her when it is left out
//   cam    camera channels. Left out: the routine's own cam, in seconds of the whole clip
//   fx     [seconds from contact, effect, options], see stagecraft.js
//   lash   how a whip's line flies, see lashing() in staging.js. A routine's own lash holds plain numbers
//   mute   a flourish or a feint: it carries no damage and shows no number
//   dir    where the cut runs, for a hit that shows after the blade has passed and has no stroke
//   whole  (on the routine) while she is high in the air the lens keeps the mark on the floor in frame too
//   solo   the beat for a card that lands only once. extra: only used when the card lands more
//          hits than it usually does, so a one-hit card can answer a bonus hit with another cut.
//          Both together: the version for a single hit of a card that usually lands many
//   left   the same cut from the other hand
//
// A bow beat may also choose its shot. A mute beat can loose an arrow too:
//   travel, draw   seconds in the air and on the string
//   arrow  null: nothing flies. {n, loft, bend, size, spread, wide, stay, line, hang, from, to, self, hues}: how many, how high
//          they arch (metres) and curve apart, how far the strays land from the mark (wide), how long they
//          stick (stay) or leave their path drawn (line), how long they wait in the air first (hang)
//          and where they start and end ([x,y,z] from the mark, or from her own feet with self)
//   more   arrows nobody draws: [[seconds from contact, travel, arrow], ...]
//
// A card that deals no damage takes {gesture:true}: its last beat is the moment the effect appears.
// aid.<weapon> is the gesture of every support card without its own, swap.<weapon> the way that
// weapon arrives when another one is put away. A card that is sometimes a gesture and sometimes a blow
// (a counter that is answered) keeps the other half under `<id>.answer`.
// volley.<style> plays when only hits that follow are left to land (hanging arrows), flock.<style>
// lists the arrows for them.
//
// A card may land more hits than were written. The first and last beats keep their place and the
// ones between repeat. The rules decide the hits: a routine only decides when they are seen.
const book={...katana,...daggers,...greatsword,...hammer,...spear,...bow,...whip,...special}
export const routineOf=c=>{
  // A clip in which nothing but hanging arrows lands is not the card that hung them.
  const v=c.hits?.length&&c.hits.every(h=>h.follow)&&book['volley.'+c.style]
  if(v?.family===c.family)return v
  const id=(c.effect||c.id)+(c.form?'#'+c.form:'')
  return [c.counter&&book[id+'.counter'],book[id],book[id+'.answer'],c.kit&&!c.stance?book[c.kit+'.'+c.family]:null].find(r=>r?.family===c.family&&!!r.gesture===!!c.magic)||null
}
const channels=['f','z','side','lift','turn','flip','roll','sheath','drawn'],shotKeys=['w','yaw','pitch','dist','fov','roll','at','up','shift']
const heavy=/greatsword|hammer/,haft=/greatsword|hammer|spear/
export const weights={ // how the mark takes a hit from each weapon: metres back and up, radians of tilt
  katana:{push:.13,pop:0,tilt:.13},daggers:{push:.06,pop:0,tilt:.08},greatsword:{push:.3,pop:.05,tilt:.24},hammer:{push:.34,pop:.1,tilt:.28},
  spear:{push:.22,pop:0,tilt:.15},bow:{push:.14,pop:0,tilt:.14},whip:{push:.1,pop:.03,tilt:.16},special:{push:.12,pop:.04,tilt:.12}}

const arcs={katana:1.5,daggers:1.05,greatsword:2.05,hammer:1.9,spear:2,whip:1.7}

// Which written beat plays each hit. A group is a hit with the flourishes that lead into it.
function lineup(beats,count){
  const groups=[[]]
  for(const b of beats){groups.at(-1).push(b);if(!b.mute)groups.push([])}
  groups.pop()
  const usual=groups.filter(g=>!g.at(-1).extra),spare=groups.filter(g=>g.at(-1).extra&&!g.at(-1).solo)
  if(count===1)return [groups.find(g=>g.at(-1).solo)||usual.at(-1)]
  if(count<=usual.length)return [...usual.slice(0,count-1),usual.at(-1)]
  const alone=usual.length<2,middle=[...usual.slice(1,-1),...spare],out=[usual[0]]
  if(!middle.length)middle.push(usual[0])
  while(out.length<count-!alone)out.push(middle[(out.length-1)%middle.length])
  return alone?out:[...out,usual.at(-1)]
}
export function direct(c,staged=true,r=routineOf(c)){
  if(!r||!staged&&!r.burial&&!r.thinWing&&!r.film)return false
  const {family}=c,base=stances.guard[family],form=make[family]
  const contacts=[]
  if(c.ranged&&r.travel)c.travel=r.travel
  // Healing is not a swing: it rides on the blow before it, so the last cut is always the last damage.
  const blows=[...new Set(c.hits.filter(h=>h.type!=='heal').map(h=>h.step))]
  if(!r.gesture&&blows.length)c.hits=c.hits.map(h=>{
    const step=blows.indexOf(h.step)
    return step<0?{...h,rides:true,step:max(0,blows.filter(s=>s<h.step).length-1)}:{...h,step}
  })
  if(!r.gesture)for(const h of c.hits)if(!h.rides)contacts[h.step]??=h.at
  if(!r.gesture&&!contacts.length)return false
  const groups=r.gesture?[r.beats]:lineup(r.beats,contacts.length)
  // A long volley keeps its rhythm but not its length.
  const middle=groups.slice(1,-1).flat().reduce((n,b)=>n+b.gap,0),squeeze=min(1,(r.most||1.5)/max(.01,middle))
  const marks=[],beats=[],list=[]
  let t=0
  for(const [g,group] of groups.entries())for(const b of group){
    const k=g&&g<groups.length-1?squeeze:1
    // Absolute frames stay put when an early kill omits intervening blows.
    t=b.frame==null?t+b.gap*k:b.frame/30
    const mark={b,at:t,k,hit:b.mute?-1:beats.length}
    marks.push(mark)
    if(!b.mute)beats.push(t)
  }
  const last=marks.at(-1).at,span=last+(r.tail||.5)
  // ---------------------------------------------------------------- body
  const rows=[[0,base,2]]
  const go={},cam={},lash={},fx=[],slow=[],trace=[]
  // A beat that starts before the last one has finished takes the channel over from there.
  // A squeezed beat keeps its shape: its travel and its lens run faster by as much.
  const push=(to,k,list,at,pace=1)=>{
    const rows=to[k]??=[],first=max(0,at+list[0][0]*pace)
    while(rows.length&&rows.at(-1)[0]>=first-.001)rows.pop()
    // Whole turns add up: a beat counts its spin from wherever the last one left her facing.
    const whole=(k==='whirl'||/turn|flip|roll/.test(k)&&to===go)&&rows.length?Math.round(rows.at(-1)[1]/(2*PI))*2*PI:0
    for(const [d,v,e] of list)rows.push([max(rows.at(-1)?.[0]??0,at+d*pace,0),v+whole,e])
  }
  for(const [i,mark] of marks.entries()){
    const {b,at}=mark,from=i?marks[i-1].at:0,room=at-from,next=(marks[i+1]?.at??Infinity)-at
    const s=mark.s=!b.s?null:typeof b.s==='string'?(c.ranged?shot(family,b.s):stroke(family,b.s,!!b.left)):own(b,family)
    mark.travel=b.travel??c.travel;mark.draw=b.draw??r.draw??min(.42,room*.6)
    mark.full=max(.037,min(b.wait??.16,room*.3))
    if(s&&c.ranged){
      const release=at-mark.travel
      rows.push([release-min(b.wait??.16,room*.3),s.draw],[release-.012,s.set,1],[release+.075,s.loose])
    }else if(s){
      const strike=min(b.strike||form.strike,room*.45),hold=min(b.wait??form.hold,room*.4)
      // Quick cuts take a shorter wind-up and follow-through, or the arm would have to teleport.
      const depth=q=>lerp(.42,1,clamp((q-.1)/.3)),size=i?depth(room):1,shown=(v,w)=>mix(pose(s.hit),v,w)
      rows.push([at-strike-hold,shown(s.wind,size)],[at-strike,shown(s.set,size)],[at,s.hit,2],
        [at+min(strike*1.25,next*.25),shown(s.out,min(1,depth(next)))])
      const lead=heavy.test(family)?.21:.15
      trace.push([at-min(lead,strike*1.2),at+min(.17,next*.5)])
    }
    for(const [d,over,from='guard'] of b.body||[])
      rows.push([max(.012,at+d),pose(from==='guard'||!s?base:s[from]||base,over),1])
    for(const k of channels)if(b.go?.[k])push(go,k,b.go[k],at,mark.k)
    // An opening shot fades in from the battle camera. Played again as a later hit, it goes on from the last lens.
    const fadeIn=i&&b.cam?.w?.[0][1]===0?b.cam.w[0][0]:null
    for(const k of shotKeys){
      const list=b.cam?.[k]?.filter(([d])=>d!==fadeIn)
      if(list?.length)push(cam,k,list,at,mark.k)
    }
    for(const k in b.lash)push(lash,k,b.lash[k],at,mark.k)
    for(const [d,name,o={}] of b.fx||[])fx.push({at:max(0,at+d),name,o,mark:i})
    for(const [a,z,rate] of b.slow||[])slow.push([at+a,at+z,rate])
    for(const [a,z] of b.trace||[])trace.push([at+a,at+z])
    mark.knock=b.knock===null?null:{...weights[family],...b.knock}
    mark.dir=s?.dir||b.dir||[1,0]
    // Every cut leaves its light behind, unless the beat draws its own.
    if(s&&!c.ranged&&b.arc!==null){
      const line=Math.hypot(...mark.dir)<.9||family==='spear'&&abs(mark.dir[1])<.2&&abs(mark.dir[0])<=1
      if(!line)fx.push({at:max(0,at-.05),name:'arc',o:{size:arcs[family],dir:mark.dir,...b.arc},mark:i})
    }
  }
  for(const k of shotKeys)if(r.cam?.[k])push(cam,k,r.cam[k],0)
  for(const k in r.lash)lash[k]??=[[0,r.lash[k]]]
  for(const [a,z,rate] of r.slow||[])slow.push([a,z,rate])
  // Let the last line breathe before the weapon comes home.
  const finish=r.gesture?base:marks.at(-1).s?.[c.ranged?'loose':'out']||rows.at(-1)[1],tail=span-last
  const ready=pose(finish)
  mix(ready,base,r.rest??(c.ranged?.8:.58))
  for(const k of ['ry','ly','shift','spin','solo','wx','wy','wz','twirl','vx','vy','vz','choke'])ready[K[k]]=0
  for(const k of ['rx','rz','rp','rw','lx','lz','lp','lw'])ready[K[k]]=lerp(ready[K[k]],base[K[k]],.6)
  for(const [d,over,from] of r.after||[])rows.push([last+d,pose(from==='guard'?base:finish,over),1])
  if(!r.after&&!r.gesture&&tail>.2){
    const held=pose(finish);mix(held,base,.16);held[K.shift]*=.5;held[K.spin]=finish[K.spin]
    rows.push([span-tail*.6,held])
  }
  rows.push([span,ready,2])
  // Sort, then drop poses that crowd a stronger one: a contact always survives.
  rows.sort((a,b)=>a[0]-b[0])
  const keys=[]
  for(const [t,v,rank=0] of rows){
    const prev=keys.at(-1)
    if(prev&&t-prev.t<.012){
      if(rank<prev.rank||rank===prev.rank&&rank===2)continue
      keys.pop()
      if(keys.length&&t-keys.at(-1).t<.012)continue
    }
    keys.push({t,v,rank})
  }
  // A twirl that has come full circle is not unwound: the next pose goes on from there.
  for(const k of [K.spin,K.twirl]){
    let whole=0,spun=0
    for(const key of keys){
      const now=key.v[k],turns=Math.round(spun/(2*PI))
      if(turns&&abs(spun-turns*2*PI)<.01&&abs(now)<abs(spun)-.01)whole+=turns*2*PI
      spun=now
      if(whole)(key.v=pose(key.v))[k]=now+whole
    }
  }
  // ---------------------------------------------------------------- travel
  // She has arrived by her first swing, even if it is only a feint.
  const reach=marks.find(m=>m.s)?.at??beats[0]
  if(!go.f)go.f=c.ranged||r.gesture?[[0,0]]:[[reach*(heavy.test(family)?.12:.3),0],[reach*.97,1,heavy.test(family)?'io':'out']]
  const melee=!c.ranged&&!r.gesture
  if(c.air&&!r.aerial&&melee){
    // The mark is in the air: go up to it before the first swing, feints included, stay there while
    // the cuts last, then come down.
    const top=.86,up=[[max(0,reach-.34),0],[max(.05,reach-.03),top,'out'],[last+.12,top*.94],[min(span-.04,last+.4),0,'in']]
    const own=go.lift
    go.lift=own?[...own,...up].sort((a,b)=>a[0]-b[0]).map(([t,,e])=>[t,max(at(own,t),at(up,t)),e]):up
  }
  // This descending beat can dip a floating target. Who actually takes it and when
  // are decided as the stage plays each contact, not from the list of would-be targets.
  marks.at(-1).drives=melee&&marks.at(-1).dir[1]<-.8&&at(go.lift,last-.3)-at(go.lift,last+.08)>.6
  for(const k in go){
    const rows=go[k].sort((a,b)=>a[0]-b[0])
    if(k==='f'||k==='drawn')continue
    // Whatever she did, she ends on her own mark, upright. A whole turn may stay a whole turn.
    const end=rows.at(-1)[1],whole=/turn|flip|roll/.test(k)?Math.round(end/(2*PI))*2*PI:0
    if(rows[0][0]>0)rows.unshift([0,0])
    if(abs(end-whole)>1e-6)rows.push([span-.02,whole])
  }
  // Off the floor her legs hang and fold. A pose that already lifts a boot is left alone.
  if(go.lift)for(const key of keys){
    const high=clamp((at(go.lift,key.t)-.12)/.4)
    if(!high||key.v[K.ry]>6||key.v[K.ly]>6)continue
    const v=key.v=pose(key.v),fore=v[K.rz]>v[K.lz]?'r':'l',hind=fore==='r'?'l':'r'
    for(const [k,to] of [[fore+'z',19],[fore+'y',23],[fore+'p',.5],[hind+'z',-23],[hind+'y',14],[hind+'p',1.15]])v[K[k]]=lerp(v[K[k]],to,high)
  }
  for(const k in cam)cam[k].sort((a,b)=>a[0]-b[0])
  if(cam.w){
    if(cam.w[0][0]>0)cam.w.unshift([0,0])
    if(cam.w.at(-1)[1])cam.w.push([max(cam.w.at(-1)[0]+.01,span-min(.16,tail*.4)),cam.w.at(-1)[1],'lin'],[span,0])
  }
  // ---------------------------------------------------------------- the shared record
  const moved=c.hits
  if(!r.gesture){
    // Eight hanging arrows come down as fast as three.
    const flood=family==='bow'?min(1,.5/max(.01,moved.at(-1).at-contacts.at(-1))):1
    c.hits=moved.map(h=>({...h,at:beats[h.step]+(h.rides?.06:(h.at-contacts[h.step])*flood),angle:c.ranged?h.angle:
      Math.atan2(marks.find(m=>m.hit===h.step).dir[1],marks.find(m=>m.hit===h.step).dir[0])}))
    if(!c.ranged)c.arcs=beats.map((_,i)=>marks.find(m=>m.hit===i).dir)
  }else c.hits=moved.map(h=>({...h,at:last+h.at-c.impact}))
  c.impact=beats[0]??last
  c.last=c.hits.at(-1)?.at??c.impact
  c.span=max(span,c.last+.2)
  c.track={keys:keys.map(({t,v})=>({t,v})),list:marks.filter(m=>m.hit>=0).map(m=>({...m.s,dir:m.dir,hit:keys.find(k=>k.t===m.at)?.v||m.s?.hit||base})),beats}
  c.track.slopes=slopes(c.track.keys)
  c.ready=r.gesture?null:{v:ready}
  for(const k in lash)lash[k].sort((a,b)=>a[0]-b[0])
  // Hanging arrows (hits that only follow) fall one by one after the last beat.
  const flock=book['flock.'+c.style]||[{from:[0,3,-1]}],late=c.hits.filter((h,i)=>i&&h.follow)
  const quiver=family==='bow'&&!r.gesture?[...marks.filter(({b})=>b.arrow!==null&&(b.arrow||b.s)),
    ...marks.flatMap(({b,at})=>(b.more||[]).map(([d,travel,arrow])=>({at:at+d,travel,b:{arrow}}))),
    ...late.map((h,i)=>({at:h.at,travel:.24,b:{arrow:flock[i%flock.length]}}))]:null
  c.stage={go,cam,lash,slow,trace,marks,quiver,draw:r.draw||.42,fx:fx.sort((a,b)=>a.at-b.at),routine:r,cursor:0}
  return true
}
import {at} from './staging.js'
// A stroke written in place. Its follow-through can be mirrored like any other.
const made=new WeakMap()
function own(b,family){
  if(!made.has(b)){
    const s=b.s(family)
    s.set=pose(s.wind)
    for(let i=0;i<rowSize;i++)s.set[i]+=(s.wind[i]-s.hit[i])*.055
    made.set(b,s)
  }
  return made.get(b)
}
export {cut,thrust}
