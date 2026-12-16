import * as T from './vendor/three.js'
import {V,PI,tau,cos,sin,min,max,abs,clamp,fade,lerp} from './geometry.js'
import {placeLimb,elbowPole} from './footwork.js'
import {performanceFor} from './performances.js'

const rad=PI/180
// Wrist marks are relative to the centre of the shoulder line, in centimetres.
// X is outwards. The last three angles turn the palm, independent of the elbow.
const hands={
  relax:[25,-47,12, -16,31,9], trail:[48,-28,-16, -34,61,17],
  fist:[29,-34,23, -37,19,14], cross:[-12,-14,25, -36,18,-86],
  heart:[2,-6,18, -29,-47,-113], collar:[-3,5,15, -57,17,-105],
  temple:[19,18,12, -32,-27,-142], brow:[10,24,19, -43,-14,-112],
  brim:[19,26,16, -34,17,-120], mask:[15,8,23, -82,5,-71],
  chin:[5,7,15, -54,-29,-103], ear:[23,15,3, -85,23,119],
  prayer:[6,3,22, -161,11,-18], palm:[27,11,35, -122,34,18],
  cup:[18,-16,34, -116,4,-35], high:[29,45,13, -155,15,24],
  halo:[14,48,-8, -152,-26,-87], wave:[55,24,12, -127,41,67],
  wing:[62,9,-12, -61,45,75], open:[57,-16,12, -79,37,34],
  reach:[16,-3,52, -93,7,13], point:[32,12,42, -98,18,-17],
  pull:[35,-9,6, -71,9,29], seal:[4,-8,39, -132,-32,-67],
  drop:[29,-41,23, -15,11,3], rake:[41,-23,38, -58,28,11],
  slash:[-19,-14,34, -72,-31,-71], hook:[-9,11,33, -96,-28,-52],
  clutch:[-7,-22,17, -36,11,-70], hip:[20,-28,7, -15,23,16],
  fold:[6,-20,17, -46,2,-58], recoil:[47,16,-14, -62,41,42],
  lead:[11,2,49, -126,11,6], crown:[31,35,28, -139,28,66]
}
// Chest angles, pelvis travel, grip centre, weapon bearing and elevation, then both hands.
// A two-handed weapon constrains both palms, a single grip only its own hand.
function mark(yaw,pitch,roll,sink,x,z,gx,gy,gz,bearing,elevation,main,off){
  return [yaw,pitch,roll,sink,x,z,gx,gy,gz,bearing,elevation,...hands[main],...hands[off]]
}
const marks={
  // Standing guards and flourishes
  offering:   mark( 12,  7,  8, 5, 6, 0,  24,30,27,  82, 41,'wave','cup'),
  sickle:     mark(-38, 14,-12,12,-6, 7,  17,19,18, 132, 14,'pull','reach'),
  sickleHigh: mark(-18, -6,  9, 6, 4, 2,  23,39,21, 103, 32,'high','wing'),
  pincer:     mark( 22, 21,-13,15,-6, 7,  18,32,29,  76, 15,'rake','trail'),
  fanGuard:   mark(-16, 11, -6, 8, 4,-1,   9,31,26,  57, 32,'open','chin'),
  fanCall:    mark( 21,  6,  8, 6,-5, 1,   9,31,26,  75, 52,'wave','cup'),
  veil:       mark(-25,  8, -7, 6, 5,-2,  14,24,31,  68, 45,'mask','open'),
  beckon:     mark( 26,  3,  9, 4,-5, 0,  19,15,21, 120, 34,'cup','chin'),
  brand:      mark(-29, 12,  9, 9, 6, 3,  21,37,24, 108, 34,'recoil','rake'),
  marionette: mark( 22, 15,-10, 7,-6, 4,  13,36,32,  61, 52,'palm','wave'),
  twin:       mark( -9, 10,  5, 9, 0, 6,   0,29,34,  92, 13,'rake','point'),
  tide:       mark( 32, -4,  8, 4, 4,-2,  11,19,29,  72, 20,'wave','cup'),
  crown:      mark( -9,-12,  2, 2, 1,-4,   9,65,22,  82, 72,'halo','open'),
  edge:       mark( 42, 10, -5, 8,-4, 5,   7,28,36,  32, 12,'point','trail'),
  prayer:     mark(  5, 14,  2, 7, 1,-1,   4,36,24,  51, 74,'prayer','prayer'),
  wing:       mark(-14, 17, 11, 9, 4, 5,  22,35,26, 116,  8,'wing','recoil'),
  sight:      mark( 36, 13,  6, 8,-6, 4,  -2,42,34,  46, 19,'temple','lead'),
  fold:       mark(-11, 19,  9,12, 5,-3,  -4,23,20, -69, 43,'heart','clutch'),
  brace:      mark(-25, 17, -6,14,-3, 5,  12,18,32,  66, 15,'fist','palm'),
  roar:       mark(-12,-17,  5, 8, 0,-5,  11,49,29, 112, 50,'open','open'),
  lock:       mark( 19,  7,-10, 9, 4, 0,  -5,32,33,  97, -6,'seal','fist'),
  orbit:      mark(-43, -6, 13, 6, 6,-2,  21,45,21, 127, 21,'wave','cup'),
  spire:      mark(-32, -2, -3, 4,-3, 1,  25,36,23, 103, 78,'high','heart'),
  bloom:      mark( 18,-10, -8, 3,-4, 1,   7,55,27,  74, 39,'crown','wave'),
  talon:      mark( 39, 27,  9,15, 4,10,  18,15,24, 102,-14,'rake','pull'),
  draw:       mark(-46, 16, -9,12, 7,-3,  22,13,15, 141,  6,'hip','cross'),
  brim:       mark(-34, 14,  6, 8, 5,-5,  12,21,21, 114, 14,'relax','brim'),
  sentinel:   mark( 29,  2,  4, 5, 2, 1,  15,30,26,  57, 62,'pull','collar'),
  stalk:      mark(-35, 30, 14,19,-7,11,   9,14,28,  83, -4,'trail','rake'),
  hook:       mark(-38, 11, -7,10, 7, 1,  24,26,14, 121, 15,'pull','point'),
  fort:       mark( 15, 11, -3,14,-2, 6,   3,34,35,  72, 32,'seal','cross'),
  mirror:     mark( 26, -4,  8, 5, 6, 0,  15,38,30,  66, 47,'palm','heart'),
  edict:      mark(-31,  1,-12, 6,-4,-2,  23,51,19, 100, 63,'temple','seal'),
  bell:       mark(-17,  7, 11, 8,-6, 1,  11,42,29,  92, 41,'ear','relax'),
  coil:       mark( 38, 19,-14,12,-6, 1, -10,22,29, -63, 22,'hook','fold'),
  waltz:      mark( 46, -5, -9, 5, 6,-3,  15,52,24, 111, 17,'halo','wing'),
  dance:      mark(-48,  6, 15, 7,-5, 6,   9,39,32,  53, 13,'open','ear'),
  cross:      mark(  6, 17, -5,11, 3, 4,   2,30,24,  84, 27,'cross','hook'),
  lance:      mark( 31, 18,  4,11,-5, 7,   6,27,28,   8,  9,'point','pull'),
  balance:    mark( 17, -8, 13, 4,-6,-2,  13,49,31,  61, 26,'wing','high'),
  fencer:     mark( 48,  8,  5, 6,-6, 4,  12,29,35,  15, 23,'cup','hip'),
  salute:     mark( 14,  5, -3, 4,-2, 1,   6,42,24,  43, 66,'collar','hip'),
  heart:      mark( 18, 11,  3, 7,-2,-3,   8,30,21,  61, 39,'heart','fold'),
  lure:       mark(-24, -3, 15, 6, 6,-4,  12,47,21, 109, 29,'chin','palm'),
  point:      mark( 29, 13, -5, 9,-3, 6,   5,42,40,  22, 12,'point','open'),
  wave:       mark( 12, 17,  7,11, 0, 8,  12,32,37,  36, 21,'open','reach'),
  halo:       mark(-22,-13, 12, 6, 1,-3,   3,68,21, 112, 38,'halo','crown'),
  high:       mark( 23, -7,  4, 4, 1,-2,  14,71,19,  87, 70,'high','temple'),
  pull:       mark(-28, 14, 12,12, 7,-7,  12,33,16,  15, 13,'pull','seal'),
  // Uneven weight and dropped guards once the final charge is broken.
  wfan:       mark(-21, 32, 11,21, 8,-1,   9,19,24,  33, 19,'rake','heart'),
  wmask:      mark(-27, 34, -9,20,-6, 2,   8,16,26,  77,  7,'mask','drop'),
  wdrag:      mark( 35, 28, 14,22, 7,-2,  18, 6,19, 116,-31,'drop','clutch'),
  wsteel:     mark(-34, 36, -8,18,-4, 2,   3,11,29,  41,-33,'relax','heart'),
  wpillar:    mark( 20, 36, -6,21,-4, 0,  11,27,27,  71, 79,'palm','fold'),
  wclutch:    mark(-13, 39, 12,17, 7,-2,  16,12,22,  87,-17,'clutch','relax'),
  wknee:      mark( 19, 46, -6,27,-5,-4,  22, 6,19,  54, -9,'drop','clutch'),
  wwing:      mark(-39, 38, 13,19, 8, 1,  18, 8,16, 142,-14,'trail','collar'),
  wdroop:     mark(-22, 33,-15,21,-8, 6,  16, 8,31, 121, -8,'relax','cross'),
  wbrim:      mark(-27, 32, 10,22, 7, 1,  23, 5,21, 109,-32,'drop','brim'),
  wstagger:   mark( 28, 42,-13,19,-6, 5,  16, 8,19,  75,-12,'open','clutch'),
  wsalute:    mark( 32, 29, 12,20, 6, 0,   5,19,29,  76, 39,'drop','heart'),
  wcrown:     mark(-12, 29,  8,17, 3, 5,   9,13,17, 101,-12,'temple','fold'),
  // Impact compression and recovery
  flinch:     mark( 48,-10,-17,11,11,-9,  19,40,19, 129, 46,'recoil','brow'),
  reel:       mark(-58,-13, 21,10,-9,-8,  10,45,30, 125,  7,'wing','collar'),
  buck:       mark( 13,-26, 12,16, 5,-9,   9,25,27,  88, 21,'trail','palm'),
  bow:        mark( 13, 33, -9,17, 2, 6,   0,16,24,  78, 12,'clutch','relax'),
  twist:      mark( 62,  5, 19,14,-8,-7, -11,32,24, -95,  9,'slash','trail'),
  dip:        mark(-32, 31,-22,20,-9, 1,  14,15,25,  71,  5,'drop','mask'),
  sink:       mark(-12, 21,  7,23, 2,-5,   1,17,18,  84,  8,'clutch','prayer'),
  curl:       mark( 33, 26, 15,15, 7, 1,   4,18,22, 105, -4,'clutch','temple'),
  arch:       mark( 29,-22,-14, 7, 8,-7,  15,47,22, 106, 38,'recoil','wing'),
  // Extremes of a stroke
  lift:       mark(-39,-14,  6, 9, 6,-5,  11,74,12, 128, 47,'halo','high'),
  coilBack:   mark(-66, 21,-14,18,10,-6,  20,21,10, 155,  5,'trail','pull'),
  wide:       mark(-22, -6, -7, 8, 1,-3,  25,47,19, 117, 14,'wing','wing'),
  release:    mark( 24, 19, -4,12, 0,11,   4,36,42,   6,  8,'reach','lead'),
  pierce:     mark( 49, 25,  8,17,-8,15,   8,36,44,  -4, -8,'reach','trail'),
  cleave:     mark(  7, 38,-11,21, 4,13,  -3,15,41,  -9,-20,'rake','drop'),
  cut:        mark( 46, 16,  3,14,-5,10,  -4,31,44, -30,  3,'slash','wing'),
  carry:      mark( 68, 24, 15,17,-7, 4, -17,14,24,-112,-14,'slash','trail'),
  backhand:   mark(-24, 23,-14,13, 4, 8,  15,30,36,  49,  1,'open','hook'),
  toss:       mark( 34,-12, -9, 6, 2,11,   2,64,34,  17, 55,'high','point'),
  crush:      mark( 18, 41,  4,25,-2,10,   5,11,27,  49,-21,'drop','rake'),
  split:      mark(  0,  8,  1,15, 0,10,   0,34,42,  14,  0,'slash','slash')
}

// Get-up beats. First bear weight on a support, then lift the pelvis, take
// the second foot, and catch the momentum with a gesture before standing.
function rise(gather,peak,start,stand,step,lift,turn=0){
  return {gather,peak,start,stand,step,lift,turn}
}
const rises={
  thorn:     rise('bow','brim',.19,.73,.18,.046),
  veil:      rise('fold','dance',.16,.72,.13,.055),
  spring:    rise('stalk','wide',.12,.55,.22,.115),
  puppet:    rise('marionette','cross',.09,.78,.07,.04),
  surge:     rise('coil','toss',.15,.64,.09,.104),
  wheel:     rise('coilBack','backhand',.13,.65,.23,.108),
  soar:      rise('cross','wing',.16,.57,.13,.24),
  bloom:     rise('prayer','bloom',.18,.79,.08,.068),
  heave:     rise('brace','roar',.26,.72,.19,.066),
  ratchet:   rise('curl','lock',.11,.68,.12,.078),
  root:      rise('sink','spire',.21,.86,.04,.022),
  flare:     rise('fold','brand',.14,.6,.21,.17),
  vow:       rise('prayer','salute',.22,.81,.08,.034),
  salute:    rise('bell','sentinel',.18,.71,.14,.043),
  pounce:    rise('talon','stalk',.08,.57,.26,.082),
  snap:      rise('dip','draw',.12,.61,.21,.079),
  scuttle:   rise('hook','fort',.11,.69,.05,.045),
  whip:      rise('tide','wide',.09,.71,.16,.098),
  standard:  rise('brand','spire',.21,.72,.13,.068),
  reap:      rise('hook','orbit',.08,.66,.18,.072),
  hymn:      rise('heart','crown',.24,.74,.06,.039),
  relic:     rise('fold','edict',.22,.8,.13,.049),
  coil:      rise('coil','mirror',.13,.69,.09,.067),
  pirouette: rise('cross','waltz',.08,.57,.14,.148,1),
  spiral:    rise('lure','orbit',.12,.71,.07,.11,-1),
  brace:     rise('fort','brace',.19,.67,.18,.056)
}

// Coil, gather, contact, follow-through, catch. The third mark is always
// sampled on the actual combat event, including every strike of a flurry.
// Last three values are lateral travel, apex height and complete turns.
const strokes={
  abyss:     ['tide','crown','crush','bow','prayer',-.19,.12],
  arc:       ['draw','brand','cut','carry','edge',.27],
  barrier:   ['fold','prayer','fort','wide','sentinel',-.08],
  bloom:     ['curl','prayer','bloom','wide','crown',.06,.13],
  bolt:      ['sight','brand','release','point','sight',.13],
  cascade:   ['orbit','lift','cleave','crush','coil',-.34,.286],
  chime:     ['bell','brace','backhand','wide','bell',.24],
  chorus:    ['edict','wide','toss','balance','prayer',.19,.19],
  circle:    ['cross','coilBack','wide','orbit','cross',.32,.047,1],
  claw:      ['talon','stalk','backhand','carry','talon',.32],
  cleave:    ['brand','lift','cleave','carry','draw',-.09],
  collapse:  ['sink','crown','crush','bow','fort',.07,.43],
  crescent:  ['hook','coilBack','toss','waltz','edge',-.28,.084],
  crush:     ['brace','lift','crush','dip','brace',.03],
  curtain:   ['twin','waltz','split','bow','crown',-.32,.178,1],
  dawn:      ['prayer','crown','release','bloom','spire',.02,.265],
  deluge:    ['coil','orbit','wave','wide','tide',-.41,.18],
  descend:   ['fold','spire','cleave','edict','prayer',.08,.16],
  dive:      ['wing','wide','pierce','dip','talon',.36,.495],
  drill:     ['coilBack','lance','pierce','release','stalk',-.28,.13,1],
  drive:     ['brace','draw','pierce','cut','edge',.16],
  dust:      ['wing','fold','wide','dance','bloom',.3,.117],
  eclipse:   ['veil','halo','split','carry','crown',-.26,.25,-1],
  ember:     ['brand','coilBack','toss','roar','bell',.29,.074],
  fan:       ['beckon','veil','backhand','dance','veil',.21],
  flurry:    ['draw','coilBack','cut','split','fencer',-.32,.052],
  fork:      ['spire','lance','pierce','backhand','bell',.32,.059],
  geyser:    ['hook','crush','toss','lift','sight',-.06,.315],
  gust:      ['wing','cross','wide','talon','balance',-.38,.132],
  hail:      ['fold','bloom','edict','wave','veil',.17,.214],
  hammer:    ['brand','lift','cleave','crush','brand',.11],
  hew:       ['hook','brand','cleave','dip','sentinel',.19],
  hook:      ['lance','pierce','hook','coil','sight',-.26],
  hymn:      ['prayer','fold','bloom','crown','tide',-.16,.067],
  iaido:     ['edge','draw','cut','carry','draw',-.235],
  judgment:  ['prayer','lift','release','cleave','crown',-.08,.39],
  lance:     ['sight','draw','pierce','lance','sentinel',.09],
  lash:      ['tide','orbit','cut','hook','coil',.39],
  leap:      ['stalk','talon','pierce','cleave','draw',-.28,.288],
  loom:      ['marionette','cross','wide','split','marionette',.14,.099],
  lure:      ['veil','beckon','point','fold','dance',.29],
  meteor:    ['brand','lift','crush','cleave','roar',-.09,.477],
  midnight:  ['sentinel','bell','cleave','fort','crown',.06,.222],
  mill:      ['hook','orbit','cut','carry','brand',.355,.07,1],
  openBook:  ['fold','prayer','wide','edict','marionette',.19,.136],
  orchard:   ['bow','tide','bloom','toss','wide',.23,.23],
  peal:      ['bell','brand','release','orbit','brace',-.2,.044],
  pendulum:  ['hook','orbit','backhand','carry','bell',-.44],
  pierce:    ['spire','sight','pierce','point','spire',-.12,.077],
  pluck:     ['twin','marionette','hook','fold','twin',.145],
  pounce:    ['talon','sink','split','crush','stalk',.25,.29],
  prism:     ['veil','mirror','point','twin','edict',.055],
  pulse:     ['fort','curl','release','wide','brace',.02,.04],
  quake:     ['roar','lift','crush','sink','brace',.01,.16],
  rain:      ['bell','high','point','cleave','twin',.34,.126],
  ram:       ['stalk','brace','fort','cleave','brand',-.055],
  reap:      ['spire','hook','cut','carry','tide',.34],
  rend:      ['draw','brand','cleave','hook','talon',-.23],
  requiem:   ['bow','prayer','crown','wide','fold',-.12,.243],
  reverse:   ['edge','carry','backhand','coilBack','lock',-.37,.047,-1],
  riposte:   ['sight','fort','pierce','backhand','fencer',-.18],
  root:      ['spire','lift','crush','prayer','toss',.04],
  roses:     ['brim','draw','pierce','wide','brim',.36,.26,1],
  scroll:    ['fold','dance','wide','orbit','veil',-.45,.07,1],
  seal:      ['edict','prayer','point','cross','veil',.095],
  shadow:    ['talon','coilBack','cut','backhand','draw',-.45,.106,-1],
  shear:     ['twin','wide','split','cross','fort',.18],
  shred:     ['stalk','wing','split','cleave','roar',-.32,.128],
  sigil:     ['fold','marionette','point','prayer','edict',.145],
  silence:   ['crown','fold','prayer','edict','veil',.04,.053],
  sleep:     ['orbit','beckon','veil','tide','fold',-.26,.095],
  snare:     ['twin','wide','hook','cross','marionette',.166],
  spiral:    ['orbit','coil','toss','waltz','sight',-.31,.17,1],
  sprout:    ['fold','bow','bloom','toss','tide',-.085],
  stampede:  ['brace','stalk','pierce','cleave','wide',.2,.2],
  stinger:   ['hook','coil','pierce','hook','twin',-.294,.105],
  storm:     ['wing','brand','release','toss','wide',.35,.288,1],
  surge:     ['tide','stalk','toss','fort','roar',-.26,.217],
  swarm:     ['cross','wing','point','wide','bloom',-.26,.217,-1],
  sweep:     ['brace','hook','cut','dip','edge',-.38],
  thrust:    ['fencer','pull','pierce','fencer','draw',.153],
  tick:      ['lock','bell','cut','lock','sight',-.124],
  twins:     ['cross','wide','cut','backhand','cross',.27,.084],
  waltz:     ['dance','draw','backhand','waltz','balance',.32,.112,1],
  wave:      ['tide','orbit','release','wide','tide',.26,.083]
}

const pulse=(x,a,b,c,d)=>fade(x,a,b)*(1-fade(x,c,d))
const winds={spring:.13,soar:.2,flare:.19,pounce:.12,snap:.08,pirouette:.11}
const sweep=(out,name,w)=>{
  const x=marks[name]
  for(let i=0;i<out.length;i++)out[i]+=w*(x[i]-out[i])
}

// Sample in actor space. The same performance is used by normal battles,
// two-opponent encounters, loaded saves and sparring.
export function afterBreak(c,prop){
  const {landing,look,trial,torso,breast,neck,arms,eyes,hair,front,wings}=c
  const score=performanceFor(look.key,trial)
  const {lead,rise,seconds,guard,gesture,period}=score
  const lift=rises[rise],stepSide=landing.lead
  const body=new Float64Array(marks[guard].length),previous=body.slice()
  const frame={body,lead,stepSide}
  let impactAt=-100,weight=0,side=lead
  function hit(t,power=1){
    if(t-impactAt>.72)side=lead
    else side=-side
    impactAt=t;weight=power
    previous.set(body)
  }
  function sample(t,stage,clip,age=0,dying=false){
    const lastStand=stage===3&&!dying
    const beat=t*(dying?.79:lastStand?1.36:1.18)*tau/period
    const cycle=.5-.5*cos(beat)
    const breath=sin(beat*1.98)
    const habit=fade(cycle,.18,.96)
    const b=body
    b.set(marks[guard])
    sweep(b,gesture,habit*.81)
    b[0]+=4.5*sin(beat+.41)
    b[1]+=1.85*breath+(lastStand?4:1)
    b[2]+=2.2*cos(beat*2-.23)
    b[3]+=.94*breath+(lastStand?2:0)
    b[4]+=1.76*sin(beat)
    b[7]+=1.9*cos(beat*2+.74)
    b[9]+=6.4*sin(beat+.18)
    b[10]+=4.1*breath
    b[12]+=2.2*sin(beat-.91)
    b[18]+=1.9*cos(beat*2.1)
    frame.sway=breath
    frame.look=sin(beat+.64)*.091+habit*.115
    frame.nod=.054*cos(beat*2)-habit*.071
    frame.low=frame.turn=frame.jump=frame.stride=frame.shift=frame.rush=frame.retreat=0
    frame.step=frame.trail=frame.push=frame.flinch=frame.cast=0
    frame.lean=lastStand?.035:0
    frame.dying=dying
    frame.recovering=false
    // In exhaustion the first breath catches. The second drops the head and the guard.
    const sag=dying?fade(cycle,.33,1):0
    if(dying){
      sweep(b,'w'+score.weary,.71+.23*sag)
      b[1]+=5*breath+6*sag
      b[3]+=2.2*breath+4*sag
      b[4]+=3.6*sin(beat+.42)
      b[7]+=1.8*sin(beat*3.1)+.49*sin(t*23)
      b[10]-=7*sag
      frame.nod+=.189+.218*sag+.111*breath
      frame.look+=.177*sin(beat-.42)
    }else{
      b[1]+=5
      b[5]+=2
      frame.nod-=.081
    }
    if(clip?.kind==='rise'){
      const u=clamp(age/(clip.span||seconds))
      let up=fade(u,lift.start,lift.stand)
      if(rise==='ratchet'||rise==='puppet')up=.38*fade(u,lift.start,.365)+.62*fade(u,.429,lift.stand)
      const buckle=dying?pulse(u,.215,.378,.431,.71):0
      if(dying)up=.34*fade(u,lift.start*.63,.311)-.21*fade(u,.329,.464)+.87*fade(u,.47,.91)
      const spring=sin(PI*up),open=pulse(u,lift.start,lift.stand-.117,lift.stand+.032,1)
      const plant=dying?fade(u,.13,.381):fade(u,lift.start*.35,lift.stand-.137)
      const liftOff=dying?fade(u,.514,.934):fade(u,lift.start+.108,lift.stand+.109)
      frame.recovering=true
      frame.low=1-up
      frame.frontFoot=dying?1-up-.051*spring:1-lerp(plant,up,.52)
      frame.backFoot=dying?1-up+.095*spring:1-liftOff
      frame.step=lift.lift*sin(PI*plant)
      frame.trail=lift.lift*sin(PI*liftOff)*.81
      frame.stride=lift.step*spring*.61
      frame.turn=dying?0:lead*tau*lift.turn*fade(u,.24,.844)
      frame.jump=dying?0:(winds[rise]||0)*pulse(u,.32,.54,.56,.81)
      frame.nod+=.26*pulse(u,0,.167,.243,.57)-.085*open
      frame.look+=lead*.44*pulse(u,.161,.39,.44,.768)
      frame.push=sin(PI*fade(u,lift.start*.42,lift.stand))
      sweep(b,lift.gather,1-fade(u,.298,lift.stand))
      if(dying){
        sweep(b,score.catchPose,.63*buckle)
        sweep(b,'w'+score.weary,.82*pulse(u,.48,.728,.82,1))
        frame.nod+=.39*buckle
        frame.step*=.55
        frame.trail*=.38
        frame.stride*=.56
        frame.push*=.42
      }else sweep(b,lift.peak,open)
      b[0]+=stepSide*spring*19
      b[1]+=spring*12
      b[3]+=5*pulse(u,.628,.757,.786,.94)
      b[4]+=stepSide*4.5*spring
    }else if(clip?.kind==='enemy'){
      const {impact:first,last,span}=clip
      const path=strokes[clip.stroke||score.open]
      const [wind,hold,contact,carry,finish,shift,jump=0,turn=0]=path
      const arm=clamp(age/first)
      const end=clamp((age-last)/(span-last))
      const load=fade(arm,0,dying?.62:.466)
      const punch=fade(arm,dying?.59:.508,1)
      const release=fade(end,.241,1)
      const gap=clip.cadence||.206
      const phase=clamp((age-first)/gap,0,max(0,Math.round((last-first)/gap)))
      const odd=Math.floor(phase)%2
      const bounce=sin(PI*phase)**2
      const reverse=contact==='cut'||contact==='split'||contact==='pierce'?'backhand':
        contact==='cleave'||contact==='crush'?'toss':contact==='wide'?'split':'cut'
      sweep(b,wind,load*(1-release))
      sweep(b,hold,fade(arm,.167,.592)*(1-release))
      sweep(b,odd?reverse:contact,punch*(1-release))
      if(phase>0){
        sweep(b,odd?contact:reverse,fade(phase%1,.042,1))
        sweep(b,score.catchPose,bounce*.33)
        b[0]+=13*sin(phase*PI*2)
        b[1]-=bounce*8
      }
      sweep(b,carry,pulse(end,.01,.387,.401,.844))
      sweep(b,dying?'w'+score.weary:finish,pulse(end,.284,.629,.68,1))
      const accent=load*(1-punch)+.56*sin(PI*end)
      b[2]+=marks[guard][2]*accent*.54
      b[0]+=marks[gesture][0]*accent*.22
      b[3]+=lift.lift*accent*21
      if(dying){
        b[1]+=12*accent+6*punch*(1-release)
        b[3]+=6*accent
        b[7]-=5*accent
      }
      frame.rush=fade(arm,.401,.987)*(1-fade(end,.206,1))*(1-.091*bounce)
      frame.shift=lead*shift*(sin(arm*PI)*load*(1-punch)-.6*sin(end*PI))
      frame.retreat=.19*load*(1-punch)
      frame.turn=dying?0:lead*tau*turn*fade(arm,.157,.998)
      frame.jump=dying?0:jump*pulse(arm,.15,.598,.644,.991)
      frame.step=.119*pulse(arm,.185,.542,.63,.989)+.075*pulse(end,.293,.622,.741,1)
      frame.trail=.061*frame.rush*(1-.51*bounce)*(1-clamp(frame.step/.049))
      frame.stride=.116*frame.rush
      frame.push=frame.rush*(1-bounce*.6)
      frame.cast=load*(1-punch)
      frame.nod+=.18*load*(1-punch)-.21*punch*(1-release)
      frame.look-=.283*load*(1-punch)
      frame.lean+=.095*sin(PI*arm)-.086*sin(PI*end)
      if(dying){
        frame.step*=.44
        frame.shift*=.46
        frame.trail*=.42
        frame.nod+=.18*sin(end*PI)
        frame.lean+=.11*lead*accent
      }
    }else if(clip?.kind==='warning'&&stage===3){
      const u=age/clip.span
      sweep(b,score.hit,pulse(u,0,.13,.16,.41))
      sweep(b,strokes[score.final][1],pulse(u,.16,.541,.681,1))
      frame.cast=sin(PI*clamp(u))
      frame.nod+=.18*sin(tau*u)
    }
    const since=t-impactAt,heavy=weight>1
    const recover=(heavy?.632:.467)*(dying?1.5:.9)
    if(since>=0&&since<recover){
      const u=since/recover,shock=pulse(u,0,.266,.281,.735)
      const guardUp=pulse(u,.243,.538,.622,1)
      const influence=clip?.kind==='enemy'?1-fade(age,0,.208):clip?.kind==='rise'?1-fade(age,0,.29):1
      const k=min(1,weight)*influence
      const carry=1-fade(u,0,.25)
      if(carry)for(let i=0;i<b.length;i++)b[i]=lerp(b[i],previous[i],carry)
      sweep(b,score.hit,shock*k*.88)
      sweep(b,score.catchPose,guardUp*k*.78)
      b[0]+=side*shock*9*weight
      b[2]-=side*guardUp*7*weight
      b[3]+=shock*(dying?9:4)*weight
      if(dying)sweep(b,'w'+score.weary,.51*guardUp)
      frame.flinch=shock*weight*influence
      frame.hitSide=side
      frame.nod+=.26*frame.flinch-.096*guardUp
      frame.retreat+=.067*frame.flinch
      frame.trail+=.068*guardUp*k
    }
    frame.exhausted=dying?.62+.38*sag:0
    frame.twist=lead*b[0]*rad
    frame.dip=b[1]*rad
    frame.roll=lead*b[2]*rad+frame.lean
    frame.sink=b[3]*.01
    frame.x=b[4]*.01*lead
    frame.z=b[5]*.01
    return frame
  }

  const point=V(),axis=V(),elbowAim=V(),lateral=V(),normal=V()
  const grip=V(),basis=new T.Matrix4(),chest=new T.Quaternion(),inv=new T.Quaternion()
  const angle=new T.Euler(),wrist=new T.Quaternion()
  // Keep the grip between both shoulders' reach spheres, then solve each elbow.
  function hold(b){
    const {polearm,reach,two,heel}=prop
    const bearing=lead*b[9]*rad
    grip.set(b[6]*.01*(two?lead*.63:1),b[7]*.01,b[8]*.01)
    if(!two)grip.x+=.077
    const height=torso.position.y+breast.position.y+point.copy(grip).applyQuaternion(chest).y
    const y=clamp(sin(b[10]*rad),max(-.96,-(height-.085)/1.242),min(.993,(height-.083)/heel))
    const f=Math.sqrt(max(0,1-y*y))
    axis.set(sin(bearing)*f,y,cos(bearing)*f).applyQuaternion(inv)
    lateral.set(cos(bearing),0,-sin(bearing)).applyQuaternion(inv)
    normal.crossVectors(lateral,axis)
    const spacing=two?.131:0
    for(let pass=0;pass<2;pass++)for(const {s,arm} of arms)if(two||s===1){
      point.copy(grip).addScaledVector(axis,s*spacing).sub(arm.position)
      const d=point.length()
      if(d>.563)grip.addScaledVector(point,.563/d-1)
    }
    polearm.position.copy(grip)
    polearm.quaternion.setFromRotationMatrix(basis.makeBasis(lateral,axis,normal))
    for(const arm of arms)if(two||arm.s===1)reach(arm,point.copy(grip).addScaledVector(axis,spacing*arm.s))
  }
  function pose(t,m,low){
    const {body:b,twist,dip,roll,flinch,push,sway,cast}=m
    const giant=torso.parent.scale.y>1.5
    breast.rotation.set(dip,twist,roll,'YXZ')
    chest.copy(torso.quaternion).multiply(breast.quaternion)
    inv.copy(chest).invert()
    const gaze=lead*m.look+.18*twist
    neck.quaternion.setFromEuler(angle.set((giant?.27:.016)+m.nod+.26*dip,gaze,.365*roll,'YXZ')).premultiply(inv)
    eyes.value.set(-gaze*11,-2.3+3.1*push+4*m.exhausted,max(eyes.value.z,min(.98,flinch*.9+.49*m.exhausted)))
    hair.rotation.x=.17+.34*dip+.223*push+.064*sway+.158*flinch
    hair.rotation.y=-.52*twist-.26*lead*m.shift+.094*cos(t*2.2)
    hair.rotation.z=-.57*roll+.137*lead*sway-.18*lead*push
    front.rotation.x-=.04*flinch+.033*push
    for(const {wing,s} of wings){
      wing.rotation.y+=s*(.34*cast-.273*push+.192*flinch)*(1-low)
      wing.rotation.z+=s*(.162+.18*m.jump+.138*push-.246*flinch-(s===lead?.94:.52)*m.exhausted)*(1-low)
    }
    if(prop)hold(b)
    for(const {s,arm,elbow,palm} of arms){
      if(prop&&(s===1||prop.two))continue
      const primary=look.key==='briar'?1:look.key==='moonfox'?-1:lead
      const i=s===primary?11:17
      point.set(b[i]*s*.01,.403+b[i+1]*.01,b[i+2]*.01)
      // Straightening the reach for contact lets a twisting chest still aim forward.
      if(push){
        const shoulder=arm.position
        const extent=point.z
        point.sub(shoulder).applyQuaternion(chest)
        point.z+=push*max(0,extent-point.z)
        point.x*=1-push*.34
        point.applyQuaternion(inv).add(shoulder)
      }
      const direction=axis.subVectors(point,arm.position)
      if(direction.lengthSq()<.028){
        point.z+=.11*(1-direction.lengthSq()/.028)
        direction.subVectors(point,arm.position)
      }
      elbowPole(elbowAim,s,direction.normalize(),.33*push)
      wrist.setFromEuler(angle.set(b[i+3]*rad,s*b[i+4]*rad,s*b[i+5]*rad,'YXZ'))
      placeLimb(arm,elbow,palm,point,elbowAim,wrist)
    }
  }
  return {score,sample,pose,hit,reset(){impactAt=-100}}
}
