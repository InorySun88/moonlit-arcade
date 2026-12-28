import {shot} from '../routine-parts.js'

// The orrery never touches the mark. She conducts: the whole body draws the figure, the spell answers.
//   时轮 keeps time. Upright and exact, she moves in ticks, holds between them, and stops the clock.
//   炼星 juggles. Vials leave either hand, a hip or a heel, and three colours boil over.
//   万象 dances. Every weapon she borrows is a flash of coloured light round a turning body.
const PI=Math.PI,tau=PI*2,family='special'
const amber=0xffb851,ivory=0xfff0c4,dusk=0x6f9dff,red=0xff2f4f,gold=0xffbe3a,blue=0x3f8bff
const seven=[0xff4b55,0xff9440,0xffe14e,0x5af08a,0x46d9ff,0x5a7bff,0xc06bff]

// ---- Her figures. x is her left, so the hand with the orrery lives at negative x.
const right={rx:-8,rz:31,rp:0,rw:-.1,lx:11,lz:-31,lp:.62,lw:.5},left={lx:8,lz:29,lp:0,lw:.1,rx:-12,rz:-27,rp:.5,rw:-.55}
const toes={rx:-5,rz:5,rp:.75,lx:7,lz:-5,lp:.95,lw:.2},hang={rx:-6,rz:7,ry:11,rp:1,lx:7,lz:-11,ly:15,lp:1.35}
const wide={rx:-21,rz:6,rp:0,rw:-.5,lx:21,lz:4,lp:0,lw:.5}
const cock={...left,y:11,z:-9,turn:-.72,coil:-.5,lean:-.05,bow:-.12,ax:-37,ay:62,az:-15,ap:1.7,aw:-.7,ar:.3,bx:4,by:46,bz:46,bp:.7,bw:-.3,br:-.4}
const point={...right,y:15,z:11,turn:.42,coil:.4,lean:.2,bow:-.04,ax:-10,ay:43,az:53,ap:.22,aw:.02,bx:41,by:51,bz:-19,bp:1,bw:1.3,br:-.2}
const lift={...toes,y:-6,bow:-.28,nod:-.22,ax:-21,ay:84,az:13,ap:1.55,aw:-.1,bx:25,by:78,bz:15,bp:1.7,bw:.2}
const open={...toes,y:-4,bow:-.24,nod:-.12,ax:-57,ay:55,az:4,ap:.75,aw:-1.25,bx:57,by:57,bz:4,bp:.8,bw:1.2,br:-.3}
const press={...wide,y:27,z:4,lean:.3,bow:.28,nod:-.2,ax:-17,ay:17,az:43,ap:-.25,aw:.1,bx:17,by:15,bz:43,bp:-.4,bw:-.1}
const hug={y:9,bow:.2,nod:.16,lean:.05,ax:11,ay:46,az:29,ap:1.35,aw:.9,bx:-11,by:43,bz:33,bp:1.3,bw:-.95,...toes}
const snap={...toes,y:-1,turn:-.35,coil:-.12,bow:-.12,tilt:.05,ax:-39,ay:7,az:-9,ap:-.45,aw:-.7,bx:9,by:65,bz:35,bp:1.35,bw:-.4,br:-.3}
const kneel={y:42,z:2,lean:.16,bow:.12,rx:-13,rz:-33,rp:1.15,rw:-.1,lx:12,lz:30,lp:0,lw:.15}
const haul={...left,lz:35,rz:-32,y:20,z:-14,turn:-.95,coil:-.45,lean:-.13,bow:-.05,ax:-33,ay:24,az:-20,ap:.5,aw:-1,bx:-6,by:31,bz:7,bp:.5,bw:-1.2,br:-.4}

// ---- Effects that belong together.
const dial=(t,o)=>[t,'sigil',{z:.55,y:.1,size:1.35,life:1.1,color:amber,...o}]
const pop=(t,color,o={})=>[[t,'burst',{color,size:1.15,life:.34,...o}],[t,'ring',{color,size:1.1,life:.38,...o}]]

// A vial leaves her hand (or a hip, or a heel) and bursts where it lands.
const vial=(t,color,o={})=>[t-(o.fly||.3),'orb',{on:'tip',to:[0,0,0],color,fly:.3,high:.5,life:(o.fly||.3)+.02,vial:true,...o,size:1.45*(o.size||.3)}]
const splash=(t,color,o={})=>[[t,'burst',{color,size:1.75,life:.4}],[t,'ring',{color,size:1.35,life:.4}],[t,'scatter',{color,second:color,shape:'drop',n:16,speed:3.8,rise:1.6,fall:6,life:.85,...o,size:1.6*(o.size||.09)}],[t,'scatter',{color,second:color,shape:'ember',n:10,speed:1.6,rise:1,fall:-1.2,life:1.1,size:.17,...o}]]
const flask=tint=>({plain:true,comet:false,tint})
// Lights that climb round the mark like a snake, a storm or a flame.
const coil=(t,color,o={})=>[0,1,2,3].map(i=>[t+.03*i,'orb',{on:'floor',y:.1,color,orbit:.55+.06*i,phase:i/4,rate:2.4,hold:.6,rise:2.4,bob:0,size:.36,life:.62,trail:.8,...o}])
const tongue=(t,color,o={})=>[-.42,-.14,.16,.44].map((x,i)=>[t+.025*i,'beam',{on:'floor',x,z:.12*(i%2?1:-1),color,dir:[x*.3,1,0],long:1.7+.5*(i%3),size:1.15,life:.55+.06*i,flame:1,...o}])

const clock={
  // The hour strikes: she whips the orrery over her shoulder and both hands of a small dial snap to twelve.
  weapon_special:{family,travel:.15,draw:.3,tail:.5,beats:[{gap:.5,stop:.05,comet:{loft:.12},
    body:[[-.3,{...cock,spin:-2.4}],[-.17,{...cock,spin:-2.7,y:13}],[-.09,point],[.1,{...point,z:14,ax:-15,ay:47}]],
    go:{z:[[-.4,0],[-.26,-.1],[-.08,.55,'out'],[.2,.55],[.46,0]]},
    cam:shot([-.5,{w:0,yaw:.75,pitch:.1,dist:3.6,fov:44,at:.4,roll:0}],[-.18,{w:.8,yaw:.95,pitch:.03,dist:3.3,fov:44,at:.42,roll:.04}],[0,{dist:3.2,fov:50,at:.56,roll:-.03},'in'],[.3,{dist:3.5,fov:45,roll:0}]),
    fx:[dial(-.34,{size:.85,life:.95,hands:[-.3,0,-.75,0],z:.35}),[-.14,'ring',{on:'tip',size:.5,life:.25}],[0,'scatter',{n:9,speed:2.6}]]}]},
  // Time runs backwards: the spell comes home through the mark's back and drags it towards her.
  tech_special:{family,travel:.2,draw:.4,tail:.55,beats:[{gap:.68,stop:.13,shake:.045,comet:false,knock:{push:-.4,tilt:.3,pop:.08,span:.7},
    body:[[-.42,{...point,ay:49,spin:-1}],[-.3,{...point,ay:51,z:14,bx:22,by:45,bz:46,bp:.8,bw:-.2}],[-.02,haul],[.16,{...haul,z:-17,y:23,ay:19}]],
    go:{z:[[-.6,0],[-.38,.75,'out'],[-.2,.75],[0,.2,'out'],[.22,.2],[.5,0]]},
    cam:shot([-.68,{w:0,yaw:.9,pitch:.08,dist:4,fov:46,at:.5,roll:0}],[-.3,{w:1,yaw:.82,pitch:.02,dist:4.1,fov:47,at:.52,roll:-.05}],[0,{yaw:.95,dist:3.8,fov:52,roll:.06},'in'],[.4,{dist:4,fov:47,roll:0}]),
    fx:[dial(-.5,{size:1.55,life:1.15,hands:[0,-.6,0,-3],turn:-3}),...[[-1.1,.5],[1.1,.8],[0,1.25]].map(([x,y],i)=>[-.46+i*.03,'orb',{x,y,z:1.7,to:[0,0,0],hold:.24-i*.03,fly:.2,size:.52,life:.46,color:i?amber:ivory}]),
      ...pop(0,amber,{size:1.6}),[0,'scatter',{n:16,along:[0,.25,-1],cone:.5,speed:5,size:.11}],[.02,'dust',{on:'floor',size:2}]]}]},
  // One, two, and a line through them: a score cut into the hour.
  arts_clock_3:{family,travel:.1,draw:.2,tail:.5,beats:[
    {gap:.34,mute:true,body:[[-.12,{...toes,turn:-.3,coil:-.3,ax:-34,ay:70,az:18,ap:1.7,bx:20,by:24,bz:20}],[0,{...toes,y:4,turn:.05,ax:-24,ay:28,az:44,ap:-.1,bx:20,by:26,bz:22}]],
      cam:shot([-.34,{w:0,yaw:.7,pitch:.04,dist:4,fov:46,at:.5,roll:.0}],[-.05,{w:1,yaw:.85,dist:3.8,roll:.06},'out']),
      fx:[[-.02,'beam',{x:-.34,y:.85,dir:[.08,-1,0],long:1.8,size:.5,life:.85}],dial(-.24,{size:1.15,life:.92,hands:[-.05,0,-.4,0],ticks:3}),[0,'tap',{dx:.4}]]},
    {gap:.13,mute:true,body:[[0,{...toes,y:5,turn:.12,ax:-24,ay:32,az:40,ap:.2,bx:17,by:27,bz:46,bp:-.1}]],cam:shot([0,{roll:-.05},'out']),
      fx:[[-.02,'beam',{x:.12,y:.85,dir:[.08,-1,0],long:1.8,size:.5,life:.7}],[0,'tap',{dx:-.4}]]},
    {gap:.27,stop:.07,comet:false,body:[[-.13,{...cock,...left,ay:70,ap:1.9}],[-.01,{...point,y:20,ax:22,ay:20,az:42,ap:-.5,aw:.9}],[.12,{...point,y:22,ax:31,ay:14,az:27,ap:-.7,aw:1.4}]],
      go:{z:[[-.15,0],[0,.6,'out'],[.2,.6],[.47,0]]},cam:shot([-.12,{yaw:.8,dist:3.9}],[0,{yaw:.98,dist:3.5,fov:54,at:.54,roll:.08},'in'],[.4,{dist:3.9,fov:46,roll:0}]),
      fx:[[-.05,'beam',{x:-1.15,y:.75,dir:[1,-.6,0],long:2.9,size:.85,life:.6,color:ivory}],...pop(0,amber,{size:1.7}),[0,'scatter',{shape:'shard',n:26,speed:4.4,size:.2,along:[.7,.2,.4],cone:.7,fall:3}],[0,'ring',{size:1.3,life:.4}]]}]},
  // Two dials that disagree: she turns between them while the spell hangs still, then the hours meet.
  arts_clock_6:{family,travel:.12,draw:.3,tail:.5,beats:[{gap:.82,stop:.09,comet:false,
    body:[[-.62,{...cock,y:7}],[-.5,point],[-.36,{...hug,y:2}],[-.2,open],[-.06,{...open,y:2,ax:-50,az:22}],[.02,{...point,...toes,y:4,ax:-7,ay:44,az:46,bx:9,by:44,bz:46,bp:.3,bw:0}],[.2,{...toes,y:6,ax:-6,ay:42,az:40,ap:.6,bx:8,by:42,bz:40}]],
    go:{turn:[[-.48,0],[-.08,tau,'io']],side:[[-.48,0],[-.12,.45],[.12,.45],[.42,0]],z:[[-.6,0],[-.48,.25,'out'],[-.1,.8],[.12,.8],[.46,0]],lift:[[-.46,0],[-.26,.2,'out'],[-.1,.2],[.04,0,'in']]},
    slow:[[-.36,-.14,.45]],
    cam:shot([-.82,{w:0,yaw:.8,pitch:.05,dist:3.6,fov:44,at:.45,roll:0}],[-.42,{w:1,yaw:1.05,pitch:-.03,dist:4,fov:46,at:.5,roll:.05}],[-.1,{yaw:1.2,dist:3.9,roll:-.03}],[.02,{yaw:1.12,dist:3.6,fov:54,at:.52,roll:.05},'in'],[.4,{dist:4,fov:47,roll:0}]),
    fx:[[-.5,'ring',{on:'tip',size:.6,life:.3}],[-.5,'orb',{on:'tip',to:[0,0,-1.35],fly:.12,size:.34,life:.47,color:ivory}],
      [-.36,'sigil',{z:-1.3,size:.62,life:.6,color:dusk,hands:[.25,.25,.5,.5]}],
      dial(-.5,{x:-.5,size:1,life:1,hands:[.5,0,1.4,0],color:amber}),dial(-.4,{x:.5,size:1,life:.9,hands:[-.4,0,-1,0],color:dusk}),
      [-.07,'beam',{z:-1.35,dir:[0,0,1],long:1.4,size:.5,life:.22,color:ivory}],...pop(0,amber,{size:1.5}),[.05,'ring',{size:1.9,color:dusk,life:.45}]]}]},
  // The second hand: two needles off the face of a great dial, one for each side of the beat.
  arts_clock_7:{family,travel:.11,draw:.2,tail:.5,beats:[
    {gap:.52,stop:.04,comet:false,body:[[-.2,{...toes,turn:.5,coil:.4,ax:14,ay:66,az:24,ap:1.7,aw:.9,bx:31,by:28,bz:10}],[-.11,{...toes,turn:.55,coil:.45,ax:16,ay:68,az:23,ap:1.8,aw:1,bx:31,by:28,bz:10}],[-.01,{...right,y:9,turn:-.3,coil:-.35,ax:-52,ay:36,az:24,ap:.15,aw:-1.1,bx:23,by:36,bz:25}]],
      cam:shot([-.52,{w:0,yaw:.8,pitch:.02,dist:3.6,fov:44,at:.5,roll:0}],[-.12,{w:1,yaw:.72,pitch:-.05,dist:4,fov:45,at:.5,roll:.05}],[0,{dist:3.8,fov:49,roll:-.06},'in']),
      fx:[dial(-.46,{size:1.6,life:1.3,hands:[-.12,.12,-.38,.12],ticks:3}),[-.1,'beam',{x:1.5,y:1.35,dir:[-1.4,-1.3,0],long:2.7,size:1,life:.32,dart:1,color:ivory}],[-.01,'beam',{x:.95,y:.85,dir:[-1.4,-1.3,0],long:2.7,size:.42,life:.75,color:ivory}],[0,'ring',{size:1.2,life:.3}]]},
    {gap:.3,stop:.08,comet:false,body:[[-.14,{...left,y:6,turn:-.5,coil:-.45,ax:-46,ay:30,az:-2,ap:.7,aw:-1.4,bx:26,by:72,bz:16,bp:1.6}],[-.01,{...left,lz:36,y:17,z:9,turn:-.5,coil:-.5,lean:.16,ax:-45,ay:43,az:-22,ap:.9,aw:-2,bx:5,by:44,bz:54,bp:.1,bw:0}],[.14,{...left,lz:36,y:18,z:11,turn:-.55,coil:-.5,lean:.17,ax:-46,ay:46,az:-24,ap:1,aw:-2,bx:5,by:45,bz:55,bp:.1}]],
      go:{z:[[-.12,0],[0,.7,'out'],[.2,.7],[.47,0]]},cam:shot([-.1,{yaw:.85}],[0,{yaw:1,dist:3.6,fov:53,roll:.08},'in'],[.4,{dist:4,fov:46,roll:0}]),
      fx:[[-.1,'beam',{x:-1.5,y:1.35,dir:[1.4,-1.3,0],long:2.7,size:1.1,life:.32,dart:1,color:ivory}],[-.01,'beam',{x:-.95,y:.85,dir:[1.4,-1.3,0],long:2.8,size:.5,life:.6,color:ivory}],[0,'burst',{size:1.6,life:.4}],[0,'ring',{size:1.8}],[0,'scatter',{n:10,speed:4,size:.1}]]}]},
  // The glass is turned over: she whirls up inside a storm of sand and sets it down on everyone.
  arts_clock_8:{family,travel:.14,draw:.5,tail:.62,beats:[{gap:.78,stop:.12,shake:.06,comet:false,knock:{push:.3,pop:.2,tilt:.35},
    body:[[-.56,{...hug,y:14}],[-.34,{...open,...hang,spin:-PI}],[-.16,{...lift,...hang,spin:-PI}],[-.02,press],[.16,{...press,y:31,ay:12,by:10}]],
    go:{z:[[-.5,0],[-.2,.55],[.2,.55],[.56,0]],lift:[[-.52,0],[-.2,.62,'out'],[-.12,.62],[-.01,0,'in']],turn:[[-.54,0],[-.12,-tau*2,'io']]},
    cam:shot([-.78,{w:0,yaw:.7,pitch:.1,dist:3.6,fov:46,at:.35,roll:0}],[-.2,{w:1,yaw:.85,pitch:-.12,dist:3.5,fov:50,at:.35,roll:.08}],[0,{yaw:.95,pitch:.16,dist:3.7,fov:58,at:.6,roll:-.05},'in'],[.5,{dist:4.1,fov:48,roll:0}]),
    fx:[[-.5,'scatter',{on:'feet',shape:'spark',n:26,from:.7,flat:true,speed:1.2,swirl:-7,rise:1.6,fall:-1,life:.7,size:.05}],[-.45,'dust',{on:'feet',size:1.8}],[-.4,'sigil',{on:'floor',flat:true,size:1.7,life:1.2,hands:[0,.5,0,1.5],turn:4}],
      [0,'scatter',{on:'all',floor:true,shape:'ember',n:56,from:.7,speed:1.7,flat:true,swirl:9,rise:3.6,fall:.2,drag:1.6,life:1.2,size:.17}],...tongue(0,amber,{on:'all',floor:true,long:2.5,size:1.7,life:.7}),...tongue(.08,ivory,{long:1.7,size:1}),...coil(0,amber,{rate:1.7,rise:1.6,orbit:.8}),...coil(.05,ivory,{rate:2.2,rise:2.6,orbit:.45,size:.2}),[-.02,'beam',{on:'all',y:2.4,dir:[0,-1,0],long:3.4,size:.5,life:.6}],
      [0,'dust',{on:'floor',size:3.4,life:.9}],[0,'crack',{on:'floor',size:1.7,life:.9}],[.02,'ring',{on:'floor',flat:true,size:2.8,life:.5}],[0,'rush',{life:.35}]]}]},
  // The day that will not end. Every hour of a dial taller than the hall strikes once, the world stops,
  // and the sun comes up behind the hands.
  arts_clock_9:{family,travel:.12,draw:.2,tail:1.05,after:[],most:1.25,beats:[
    {gap:.8,mute:true,body:[[-.5,{...hug,y:12}],[-.2,{...lift,...hang,wy:22,spin:tau}],[0,{...open,...hang,wx:30,wy:26,wz:4,spin:tau}]],
      go:{lift:[[-.46,0],[0,.34,'out']],z:[[-.46,0],[0,.9]]},
      cam:shot([-.8,{w:0,yaw:.5,pitch:.0,dist:3.4,fov:44,at:.3,roll:0,up:0}],[-.4,{w:1,yaw:.5,pitch:-.12,dist:3.3,fov:50,at:.25,up:.15}],[0,{yaw:.62,pitch:-.12,dist:3.9,fov:54,at:.48,up:.3}]),
      fx:[[-.5,'dust',{on:'feet',size:1.6}],[-.4,'sigil',{on:'feet',flat:true,size:1.1,life:1.3,turn:3}],[-.34,'sigil',{z:1.3,y:.75,size:2.2,life:4,hands:[-.5,.42,-1,3.5],ticks:14,turn:2,power:.8}],[-.3,'sound',{play:'seal'}]]},
    ...[[0,1,'r'],[1,.55,'l'],[-1,-.15,'r'],[.75,-.5,'l'],[-.8,.95,'r']].map(([x,y,hand],i)=>({gap:i?.2:.34,stop:i?.02:.05,shake:.02,comet:false,knock:{push:.1,pop:.05,tilt:.16},
      body:[[-.1,{...hang,...(hand==='r'?{turn:.3,coil:.3,ax:9,ay:62,az:27,ap:1.5,bx:46,by:40,bz:-3}:{turn:-.35,coil:-.35,ax:-47,ay:44,az:-5,ap:1,aw:-1,bx:-6,by:66,bz:28,bp:1.5}),wx:18,wy:20,wz:6,spin:tau}],
        [-.01,{...hang,...(hand==='r'?{turn:-.25,coil:-.3,ax:-46,ay:30+20*y,az:33,ap:.3,aw:-.7,bx:44,by:46,bz:-8}:{turn:.35,coil:.35,ax:-44,ay:48,az:-10,ap:1,aw:-1.2,bx:42,by:30+20*y,bz:36,bp:.2,bw:.6}),wx:30,wy:24,wz:6,spin:tau}]],
      go:{lift:[[-.1,.34],[0,.38]]},cam:shot([0,{roll:i%2?-.08:.07,yaw:[.6,.95,.7,1.1,.8][i],dist:[3.7,3.4,3.6,3.3,3.5][i],at:.52},'out']),
      fx:[[-.09,'beam',{x:x*1.7,y:y*1.7+.2,z:.6,dir:[-x,-y-.02,-.35],long:2.5,size:.95,life:.3,dart:1,color:ivory}],[0,'beam',{x:x*1.1,y:y*1.1,z:.2,dir:[-x,-y,-.15],long:2.3,size:.36,life:.6,color:i%2?amber:ivory}],[0,'ring',{x:x*.2,y:y*.2,size:.9+.12*i,life:.3}]]})),
    {gap:.62,mute:true,body:[[-.34,{...hug,...hang,wx:-20,wy:46,wz:-6,spin:tau}],[0,{...snap,...hang,wx:-24,wy:74,wz:-14,spin:tau}]],
      go:{lift:[[-.4,.34],[0,.42]],turn:[[-.4,0],[0,tau]]},
      cam:shot([-.55,{w:1,yaw:.9,pitch:-.05,dist:3.6,fov:48,at:.4,roll:0,up:.1}],[0,{yaw:2.2,pitch:-.05,dist:1.9,fov:44,at:.05,roll:.06,up:.25}]),
      fx:[[-.02,'burst',{on:'hand',size:1.1,life:.4,color:ivory}],[-.02,'scatter',{on:'hand',n:14,speed:2,color:ivory,shape:'star',size:.06,fall:0}],[0,'ring',{on:'hand',size:1.8,life:.6,color:dusk}],[0,'sound',{play:'cut'}],[.02,'sigil',{z:1.1,y:.6,size:2.2,life:2,hands:[0,0,0,0],color:ivory}],[.05,'orb',{z:1.2,y:-1.1,size:2.6,life:1.4,grow:.9,bob:0,color:gold}]]},
    {gap:.8,stop:.2,shake:.08,comet:false,knock:{push:.7,pop:.3,tilt:.5,hold:.2,span:1.1},slow:[[-.76,-.56,.5]],
      body:[[-.5,{...lift,...hang,wy:30,spin:tau}],[-.2,{...lift,...hang,ay:88,by:86,spin:tau}],[-.02,{...press,spin:tau}],[.3,{...press,y:33,ay:10,by:8,spin:tau}],[.62,{...toes,y:0,turn:.5,coil:.15,tilt:.04,nod:.12,ax:-46,ay:36,az:14,ap:1.2,aw:-.9,bx:3,by:46,bz:24,bp:1.2,bw:-1.2,spin:tau}],[.84,{...toes,y:0,turn:.45,coil:.12,nod:.12,ax:-44,ay:36,az:15,ap:1.2,aw:-.9,bx:3,by:45,bz:24,bp:1.2,bw:-1.2,spin:tau}]],
      go:{lift:[[-.76,.42],[-.3,.85,'out'],[-.16,.85],[-.01,0,'in']],z:[[-.7,.9],[.35,.9],[.8,0]]},
      cam:shot([-.6,{yaw:1.95,dist:2.1,at:.1}],[-.5,{yaw:.55,pitch:-.18,dist:3.9,fov:58,at:.45,roll:0,up:.45},'cut'],[-.12,{yaw:.56,pitch:-.22,dist:3.7}],[0,{yaw:.8,pitch:.1,dist:3.9,fov:64,at:.62,roll:-.05,up:.1},'in'],[.6,{yaw:.95,dist:4.3,fov:50,roll:0}]),
      fx:[[-.12,'beam',{y:3.2,z:.2,dir:[0,-1,0],long:4.2,size:.9,life:.4,dart:1,color:ivory}],[-.02,'beam',{y:3,dir:[0,-1,0],long:4.1,size:.7,life:.8,color:gold}],[0,'crack',{on:'floor',size:2.7,life:1.7}],[0,'dust',{on:'floor',size:3.4,life:.9}],[.02,'pillar',{on:'floor',size:.8,high:4.6,life:.8,power:.6}],
        [0,'rush',{life:.45}],[.03,'ring',{on:'floor',flat:true,size:3.2,life:.55}],[.1,'scatter',{n:26,speed:4.6,size:.17,rise:1.4,life:1.5}]]}]}
}

const elixir={
  // An underhand lob, a skip to see over the glass, and red dew comes down.
  arts_elixir_1:{family,travel:.34,draw:.2,tail:.5,beats:[{gap:.62,stop:.06,...flask(red),
    body:[[-.46,{...left,y:20,z:-5,turn:.4,coil:.3,lean:.12,ax:-34,ay:34,az:8,ap:1.2,aw:-.6,bx:24,by:4,bz:-16,bp:-.4}],[-.31,{...toes,y:-4,bow:-.2,nod:-.24,ax:-40,ay:34,az:4,ap:.9,aw:-1,bx:12,by:78,bz:38,bp:1.5}],[-.06,{...toes,y:-1,bow:-.14,nod:-.14,ax:-42,ay:40,az:2,ap:1,aw:-1.1,bx:20,by:72,bz:27,bp:1.5}],[.02,{...right,y:12,turn:.3,ax:-13,ay:36,az:44,ap:.1,bx:40,by:40,bz:-10}]],
    go:{lift:[[-.34,0],[-.2,.16,'out'],[-.04,0,'in']],z:[[-.5,0],[-.3,.5,'out'],[.15,.65],[.45,0]]},
    cam:shot([-.62,{w:0,yaw:.8,pitch:.08,dist:4,fov:46,at:.5,roll:0,up:0}],[-.28,{w:1,yaw:.9,pitch:-.06,dist:4,up:.2,roll:.05}],[0,{yaw:1,pitch:.02,dist:3.6,fov:52,at:.54,up:.05,roll:-.04},'in'],[.4,{dist:4,fov:46,roll:0}]),
    fx:[vial(0,red,{on:'hand',fly:.34,high:.62,size:.34}),...splash(0,red),[.03,'ring',{color:red,size:1.8,life:.45}],[.05,'scatter',{color:red,second:0xff9aa8,shape:'drop',y:1.1,n:20,from:.8,flat:true,speed:.8,fall:9,life:.7,size:.08,spread:.15}]]}]},
  // Bowled low along the stones: it skips once and goes off under the mark like a sheaf of gold.
  arts_elixir_2:{family,travel:.4,draw:.2,tail:.5,beats:[{gap:.66,stop:.06,...flask(gold),knock:{push:.08,pop:.22,tilt:.2},
    body:[[-.52,{...right,y:10,turn:-.6,coil:-.4,ax:-38,ay:44,az:-24,ap:1.6,aw:-1.2,bx:20,by:50,bz:26}],[-.38,{...kneel,y:40,turn:.25,coil:.3,lean:.3,ax:-16,ay:-8,az:46,ap:-.5,aw:.1,bx:42,by:30,bz:-20,bw:1.3}],[-.08,{...kneel,y:39,turn:.4,coil:.4,lean:.24,ax:2,ay:24,az:46,ap:.7,aw:.4,bx:43,by:34,bz:-20,bw:1.3}],[.04,{...kneel,y:36,turn:.3,coil:.2,lean:.02,bow:-.1,nod:-.1,ax:-10,ay:66,az:32,ap:1.5,bx:34,by:28,bz:2}]],
    go:{z:[[-.5,0],[-.34,.7,'out'],[.15,.7],[.46,0]]},
    cam:shot([-.66,{w:0,yaw:.8,pitch:.1,dist:4,fov:46,at:.5,roll:0}],[-.36,{w:1,yaw:1.08,pitch:-.04,dist:3.9,fov:46,at:.46,up:-.2,roll:-.05}],[0,{yaw:.95,pitch:.0,dist:3.6,fov:54,at:.54,up:0,roll:.06},'in'],[.4,{dist:4,fov:46,roll:0}]),
    fx:[[-.4,'orb',{on:'tip',to:[0,-1.05,-1],fly:.2,high:.02,size:.28,life:.22,vial:true,color:gold}],[-.2,'burst',{on:'floor',z:-1,y:.08,color:gold,size:.6,life:.25}],[-.2,'orb',{on:'floor',z:-1,y:.1,to:[0,-.2,0],fly:.2,high:.3,size:.3,life:.22,vial:true,color:gold}],
      ...splash(0,gold,{shape:'star'}),[0,'scatter',{color:gold,on:'floor',shape:'leaf',n:20,speed:5,along:[0,1,0],cone:.35,fall:1.6,life:1.2,size:.1,swirl:3}],...tongue(0,gold),[0,'dust',{on:'floor',size:1.7}]]}]},
  // She blows across the open flask and blue fire runs out along the floor in a fan.
  arts_elixir_3:{family,travel:.3,draw:.3,tail:.5,beats:[{gap:.64,stop:.06,...flask(blue),
    body:[[-.44,{...hug,y:6,nod:-.1,ax:6,ay:52,az:20,ap:1.1,aw:.9,bx:-2,by:58,bz:30,bp:1.2,bw:-.6}],[-.32,{...left,y:16,lean:.22,bow:.16,nod:-.22,turn:.5,coil:.5,ax:12,ay:40,az:34,ap:.4,aw:1.2,bx:4,by:62,bz:32,bp:.8}],[-.08,{...left,lz:37,y:26,z:8,lean:.24,turn:-.5,coil:-.6,ax:-57,ay:30,az:16,ap:.1,aw:-1.4,bx:30,by:48,bz:34,bp:.5}],[.08,{...left,lz:37,y:27,z:8,lean:.2,turn:-.6,coil:-.7,ax:-55,ay:40,az:-6,ap:.4,aw:-1.9,bx:26,by:44,bz:40,bp:.4}]],
    go:{z:[[-.4,0],[-.1,.6],[.18,.6],[.47,0]]},
    cam:shot([-.64,{w:0,yaw:.7,pitch:.1,dist:4,fov:46,at:.45,roll:0}],[-.3,{w:1,yaw:.55,pitch:.06,dist:4,fov:47,at:.46,roll:.05}],[0,{yaw:.8,pitch:.14,dist:3.9,fov:54,at:.54,roll:-.05},'in'],[.4,{dist:4.1,fov:47,roll:0}]),
    fx:[...[[-1,-.9],[-.3,-1.2],[.45,-.9],[1.1,-1.1]].map(([x,z],i)=>[-.26+i*.05,'orb',{on:'tip',to:[x*.75,-.95,z*.2],fly:.22,high:.1,size:.42,life:.27,color:blue}]),...[[-.55,-1.4],[.3,-.9],[-.1,-.45]].map(([x,z],i)=>[-.17+i*.05,'beam',{on:'floor',x,z,color:blue,dir:[0,1,.35],long:1.3,size:.95,life:.5,flame:1}]),
      ...tongue(-.02,blue,{on:'all',floor:true}),...tongue(.05,0x8fc6ff,{size:.7,long:1.3}),[0,'scatter',{on:'all',color:blue,second:0xbfe4ff,shape:'ember',n:20,speed:2.4,rise:2.6,fall:-1.5,life:1,size:.14}],[0,'burst',{color:blue,size:1.5,life:.36}],[0,'crack',{on:'floor',color:blue,size:1.4,life:.8}]]}]},
  // One over the top, one from behind her back, and a red serpent stands up out of the flames.
  arts_elixir_6:{family,travel:.26,draw:.2,tail:.52,beats:[
    {gap:.5,stop:.03,...flask(red),body:[[-.36,{...cock,bx:20,by:40,bz:34}],[-.24,{...point,ax:-12,ay:52,az:48,ap:.1,nod:-.05}],[-.1,{...right,y:13,z:6,turn:.8,coil:.6,ax:4,ay:20,az:40,ap:-.3,aw:.9,bx:30,by:10,bz:-22,bp:-.6}]],
      cam:shot([-.5,{w:0,yaw:.8,pitch:.06,dist:4,fov:46,at:.5,roll:0}],[-.2,{w:1,yaw:.98,pitch:0,dist:3.9,roll:.05}],[0,{dist:3.8,fov:50,roll:-.03},'in']),
      fx:[vial(0,red,{fly:.24,high:.18,size:.3}),...splash(0,red,{n:9,size:.09})]},
    {gap:.42,stop:.1,shake:.03,...flask(red),knock:{push:.26,pop:.2,tilt:.3},body:[[-.3,{...left,y:20,turn:.2,coil:.5,lean:.1,ax:-26,ay:34,az:12,ap:.8,bx:-6,by:16,bz:-26,bp:-.6,bw:1.8}],[-.17,{...toes,y:-2,bow:-.18,turn:.1,ax:-46,ay:44,az:6,ap:.8,aw:-1.2,bx:33,by:74,bz:24,bp:1.6}],[-.01,{...right,y:18,z:8,lean:.1,ax:-22,ay:62,az:38,ap:1.2,bx:22,by:62,bz:38,bp:1.2}],[.2,{...toes,y:-3,bow:-.2,nod:-.2,ax:-26,ay:80,az:22,ap:1.5,bx:25,by:78,bz:22,bp:1.5}]],
      go:{turn:[[-.32,0],[-.06,-tau,'io']],lift:[[-.3,0],[-.17,.2,'out'],[-.03,0,'in']],z:[[-.32,0],[-.05,.75],[.2,.75],[.5,0]]},cam:shot([-.16,{yaw:.85,dist:4}],[0,{yaw:1.06,dist:3.6,fov:54,pitch:-.05,up:.15,roll:.06},'in'],[.42,{dist:4.1,fov:47,roll:0,pitch:.04}]),
      fx:[vial(0,0xff6a30,{on:'hand',fly:.2,high:.45,size:.38}),...splash(0,red,{size:.13}),...coil(0,red,{size:.42}),...tongue(0,red,{long:2.9,size:1.5,life:.7}),...tongue(.06,0xff8a2a,{size:.9,long:1.9}),[.02,'scatter',{on:'floor',color:red,second:gold,shape:'ember',n:32,from:.5,flat:true,speed:.6,swirl:9,rise:4.6,fall:-1,drag:1.4,life:1,size:.15}],[0,'ring',{on:'floor',flat:true,color:red,size:2,life:.5}]]}]},
  // She upends the crucible in the air and a column of molten gold falls where she points.
  arts_elixir_8:{family,travel:.2,draw:.4,tail:.62,beats:[{gap:.8,stop:.13,shake:.06,...flask(gold),knock:{push:.2,pop:0,tilt:.4,hold:.12},
    body:[[-.5,{...press,...left,y:30}],[-.36,{...hang,y:-2,bow:-.2,ax:-24,ay:70,az:10,ap:1.8}],[-.2,{...hang,turn:.15,bow:.12,nod:.25,ax:-6,ay:72,az:40,ap:-1.2,aw:.1,ar:1.6,bx:46,by:56,bz:-6}],[-.04,{...hang,turn:.2,bow:.18,nod:.25,ax:-4,ay:68,az:42,ap:-1.35,aw:.1,ar:3,bx:50,by:60,bz:-10}],[.2,{...hang,bow:.05,ax:-5,ay:64,az:42,ap:-1.3,ar:3,bx:50,by:58,bz:-10}]],
    go:{lift:[[-.48,0],[-.26,.85,'out'],[.16,.85,'lin'],[.42,0,'io']],turn:[[-.46,0],[-.22,tau,'io']],z:[[-.46,0],[-.2,.8],[.2,.8],[.56,0]]},
    cam:shot([-.8,{w:0,yaw:.75,pitch:.08,dist:4,fov:46,at:.42,roll:0,up:0}],[-.22,{w:1,yaw:.95,pitch:-.14,dist:4,fov:52,at:.42,up:.45,roll:.06}],[0,{yaw:1,pitch:.02,dist:4,fov:60,at:.56,up:.3,roll:-.05},'in'],[.5,{dist:4.2,fov:50,up:.1,roll:0}]),
    fx:[[-.46,'dust',{on:'feet',size:1.6}],[-.3,'sigil',{y:1.9,flat:true,kind:1,color:gold,size:1.05,life:1.1,turn:3}],[-.12,'beam',{on:'all',y:2.2,dir:[0,-1,0],long:3.2,size:.8,life:.4,dart:1,color:gold}],[-.01,'beam',{on:'all',y:2,dir:[0,-1,0],long:3.2,size:2.2,life:.8,color:gold}],...tongue(.03,gold,{on:'all',floor:true,long:1.6,size:1.4,life:.7}),[-.01,'beam',{y:2,x:.12,dir:[-.03,-1,0],long:3.1,size:1.1,life:.65,color:0xff7a2e}],
      ...splash(0,gold,{on:'floor',n:26,speed:5,size:.12}),[0,'crack',{on:'all',floor:true,color:0xffa02e,size:2.1,life:1.5}],[.02,'ring',{on:'floor',flat:true,color:gold,size:2.6,life:.5}],[0,'dust',{on:'floor',size:2.8,life:.8}]]}]},
  // Red, gold and blue go up and come round like planets. She serves them from hand, back and heel,
  // then pours all three together over the mark, and what they make is a sun.
  arts_elixir_9:{family,travel:.2,draw:.2,tail:1.05,after:[],most:1.55,beats:[
    {gap:.8,mute:true,body:[[-.52,{...left,y:18,turn:.3,ax:-34,ay:14,az:12,ap:.3,bx:26,by:6,bz:12,bp:0}],[-.32,{...open,ay:66,by:68}],[0,{...toes,y:-2,turn:-.2,bow:-.12,nod:-.15,ax:-30,ay:52,az:26,ap:1.3,bx:28,by:66,bz:26,bp:1.5}]],
      go:{turn:[[-.34,0],[0,tau,'io']],z:[[-.34,0],[0,.8]]},
      cam:shot([-.8,{w:0,yaw:.8,pitch:.0,dist:3.6,fov:46,at:.3,roll:0,up:0}],[-.34,{w:1,yaw:.5,pitch:-.1,dist:2.9,fov:50,at:.08,roll:.04}],[0,{yaw:.85,pitch:-.03,dist:3.8,at:.42}]),
      fx:[[-.36,'burst',{on:'hero',y:1.3,color:gold,size:1.3,life:.35}],...[red,gold,blue].map((color,i)=>[-.36,'orb',{on:'hero',ride:true,y:1.35+.12*i,orbit:.82,rate:1.5,phase:i/3,hold:.46+.14*i,to:[0,.1*i,0],fly:.2,high:.25,vial:true,size:.34,life:.7+.14*i,trail:.6,color}])]},
    {gap:.32,stop:.04,...flask(red),s:'raise',body:[[-.28,{...cock}],[-.18,{...point,ay:54}]],cam:shot([0,{yaw:.95,dist:3.8,fov:50,at:.5,roll:.05},'out']),fx:[vial(0,red,{fly:.18,high:.2}),...splash(0,red,{n:9})]},
    {gap:.32,stop:.03,...flask(gold),go:{turn:[[-.28,0],[-.06,tau,'io']]},body:[[-.28,{...right,y:16,turn:.6,coil:.5,ax:2,ay:30,az:34,aw:1.1,ap:.5,bx:22,by:12,bz:-24,bp:-.5}],[-.14,{...toes,turn:-.2,ax:-54,ay:46,az:8,ap:.6,aw:-1.2,bx:44,by:64,bz:18,bp:1.3}],[.04,{...toes,turn:-.3,ax:-52,ay:44,az:2,ap:.6,aw:-1.3,bx:36,by:52,bz:36,bp:.8}]],
      cam:shot([0,{yaw:1.1,dist:3.7,roll:-.05},'out']),fx:[vial(0,gold,{on:'hand',fly:.16,high:.35}),...splash(0,gold,{n:9,shape:'star'})]},
    // The heel.
    {gap:.36,stop:.05,...flask(blue),knock:{push:.2,pop:.12,tilt:.3},go:{turn:[[-.3,0],[-.12,-tau,'io']],lift:[[-.3,0],[-.18,.2,'out'],[.0,.12],[.12,0,'in']]},
      body:[[-.3,{...hug,y:14}],[-.14,{y:4,turn:-.5,lean:-.32,coil:.3,bow:-.05,ax:-44,ay:40,az:-14,ap:.8,aw:-1.5,bx:40,by:38,bz:10,rx:-8,rz:66,ry:88,rp:-.5,rw:0,lx:8,lz:-6,lp:.5,ly:7}],[.03,{y:6,turn:-.4,lean:-.26,coil:.3,ax:-44,ay:38,az:-12,ap:.8,aw:-1.4,bx:40,by:40,bz:8,rx:-8,rz:50,ry:52,rp:-.2,rw:0,lx:8,lz:-6,lp:.4,ly:7}]],
      cam:shot([0,{yaw:1.25,dist:3.7,pitch:-.05,roll:.06},'out']),fx:[[-.3,'orb',{on:'hero',y:1,z:.7,hold:.14,to:[0,.1,0],fly:.15,high:.06,size:.34,life:.31,vial:true,color:blue}],[-.15,'burst',{on:'hero',y:1,z:.7,color:blue,size:.7,life:.2}],...splash(0,blue,{n:12})]},
    {gap:.32,stop:.04,...flask(red),body:[[-.2,{...hug,...toes,y:12}],[-.12,{...right,y:16,z:9,lean:.2,ax:-26,ay:48,az:46,ap:.2,bx:26,by:48,bz:46,bp:.2}]],
      cam:shot([0,{yaw:.9,dist:3.8,pitch:0,roll:-.05},'out']),fx:[[-.13,'orb',{on:'tip',to:[.1,.1,0],fly:.13,high:.1,size:.3,life:.14,color:gold}],[-.13,'orb',{on:'hand',to:[-.1,0,0],fly:.13,high:.12,size:.3,life:.14,color:red}],...splash(0,red,{n:8}),[0,'burst',{color:gold,y:.2,size:.9,life:.3}]]},
    {gap:.7,mute:true,body:[[-.4,{...press,y:24}],[-.16,{...lift,...hang}],[0,{...lift,...hang,ay:90,by:88}]],go:{lift:[[-.36,0],[-.04,.5,'out']]},
      cam:shot([-.35,{yaw:.8,dist:3.7,pitch:-.05,roll:0,fov:50}],[0,{yaw:.5,pitch:-.2,dist:3.9,fov:56,at:.5,up:.75}]),
      fx:[...[[red,-1.1,.1],[gold,1.2,.2],[blue,0,-1.2]].map(([color,x,z],i)=>[-.5+.05*i,'orb',{on:'hero',x:x*.6,z:z*.5,y:.9,to:[0,1.75,0],hold:.1,fly:.34,high:.35,size:.4,life:.5,vial:true,color}]),
        [-.02,'burst',{y:1.75,color:gold,size:2.2,life:.4}],[-.04,'orb',{y:1.75,size:1.7,grow:.8,life:.86,bob:.02,heat:0,color:0xff3a22}],[0,'sigil',{y:1.75,kind:1,size:1.35,life:1,turn:5,color:gold}],[0,'ring',{y:1.75,size:2,color:red,life:.5}]]},
    {gap:.72,stop:.2,shake:.08,...flask(red),knock:{push:.6,pop:0,tilt:.55,hold:.22,span:1.1},slow:[[-.36,-.2,.5]],
      body:[[-.46,{...lift,...hang,ay:92,by:90,bow:-.34}],[-.2,{...cock,...hang,y:-4,bow:-.3,ay:76,bx:4,by:56,bz:46}],[-.14,{...cock,...hang,y:-4,bow:-.33,ay:78,bx:4,by:56,bz:46}],[-.02,{...point,...hang,y:4,lean:.3,bow:.2,ay:26,az:50,ap:-.5}],[.2,{...right,y:32,z:8,lean:.3,bow:.2,ax:-4,ay:12,az:44,ap:-.6,bx:42,by:46,bz:-20,bp:1,bw:1.3}],[.36,{...right,y:32,z:8,lean:.28,bow:.18,ax:-4,ay:12,az:43,ap:-.6,bx:42,by:46,bz:-20,bp:1,bw:1.3}],[.64,{...right,rz:20,lz:-30,lx:3,y:17,turn:.35,lean:.16,bow:.1,nod:.2,ax:-50,ay:26,az:8,ap:.2,aw:-1.2,bx:47,by:30,bz:0,bp:.2,bw:1.3}],[.84,{...right,rz:20,lz:-30,lx:3,y:15,turn:.35,lean:.14,bow:.08,nod:.16,ax:-50,ay:27,az:8,ap:.2,aw:-1.2,bx:47,by:31,bz:0,bp:.2,bw:1.3}]],
      go:{lift:[[-.7,.5],[-.2,.8],[-.02,.62],[.16,0,'in']],turn:[[-.62,0],[-.24,tau,'io']],z:[[-.5,.8],[.35,.8],[.8,0]]},
      cam:shot([-.2,{yaw:.85,pitch:-.14,dist:3.5,fov:56,at:.46,up:.6,roll:.05}],[0,{yaw:1.05,pitch:.04,dist:3.8,fov:64,at:.55,roll:-.07,up:.2},'in'],[.6,{yaw:1,dist:4.3,fov:50,roll:0}]),
      fx:[[-.17,'orb',{y:1.75,to:[0,-.5,0],fly:.17,size:2.9,life:.19,heat:0,color:0xff3a22}],[.01,'orb',{size:2.6,grow:1.2,life:.5,bob:0,heat:0,color:0xff4a22}],[0,'burst',{color:gold,size:3,life:.5}],[0,'burst',{color:red,y:-.5,size:2.4,life:.6}],[0,'crack',{on:'floor',color:red,size:2.8,life:1.7}],[0,'pillar',{on:'floor',color:red,size:.7,high:4.6,life:.8,power:.35}],...tongue(.02,0xff6a1e,{long:3.3,size:2,life:.9}),...tongue(.08,gold,{long:2.1,size:1.2,life:.8,z:-.3}),...coil(.02,red,{size:.55,orbit:.8}),...coil(.08,blue,{size:.35,orbit:1.05,rate:1.8}),
        [0,'dust',{on:'floor',size:3.4,life:.9}],[.03,'ring',{on:'floor',flat:true,color:red,size:3.3,life:.55}],[0,'rush',{life:.45,color:red}],...[red,gold,blue].map((color,i)=>[.03*i,'scatter',{color,second:0xffffff,shape:i?'star':'ember',n:18,speed:5.4,rise:2,fall:.6,life:1.5,size:.24}])]}]}
}

const ray=(t,color,o={})=>[t,'beam',{color,size:.3,long:2.4,life:.5,...o}]
const prism={
  // Seven windows light up along the wall as she glides past them, and she claps the doors shut.
  arts_prism_8:{family,travel:.12,draw:.5,tail:.58,beats:[{gap:.8,stop:.12,shake:.05,comet:false,knock:{push:.3,pop:.12,tilt:.35},
    body:[[-.62,{...hug,...toes,y:9,turn:.5,coil:.4}],[-.5,{...toes,y:-2,tilt:.1,turn:.35,coil:.3,bow:-.12,ax:12,ay:58,az:33,ap:1.4,aw:.9,bx:42,by:22,bz:-6}],[-.36,{...toes,y:-5,bow:-.22,ax:-22,ay:86,az:20,ap:1.5,bx:46,by:30,bz:-4}],[-.2,{...toes,y:-1,tilt:-.1,turn:-.3,coil:-.3,bow:-.12,ax:-58,ay:52,az:8,ap:.7,aw:-1.3,bx:54,by:56,bz:6,bp:.8,bw:1.1}],[-.12,{...open,y:2}],[-.01,{...right,y:18,z:10,lean:.22,bow:.08,ax:-6,ay:44,az:50,ap:.9,bx:6,by:44,bz:50,bp:.9}],[.18,{...right,y:20,z:11,lean:.24,bow:.12,nod:-.1,ax:-5,ay:41,az:50,ap:.8,bx:5,by:41,bz:50,bp:.8}]],
    go:{side:[[-.66,0],[-.5,-.45,'out'],[-.16,.5,'io'],[0,0,'out']],lift:[[-.6,0],[-.45,.2,'out'],[-.16,.2],[-.01,0,'in']],z:[[-.16,.2],[0,.7,'out'],[.2,.7],[.5,0]]},
    cam:shot([-.8,{w:0,yaw:.6,pitch:.06,dist:4,fov:48,at:.5,roll:0,up:0}],[-.5,{w:1,yaw:.42,pitch:-.05,dist:4.1,fov:50,up:.25}],[-.14,{yaw:.55,dist:4}],[0,{yaw:.8,pitch:.03,dist:3.8,fov:58,at:.55,up:.05,roll:.05},'in'],[.45,{dist:4.1,fov:48,roll:0}]),
    fx:[...seven.map((color,i)=>ray(-.52+i*.055,color,{on:'floor',x:-1.65+.55*i,z:1.05,long:2.5+.9*Math.sin(PI*(i+.5)/7),size:.62,life:1.25-i*.055})),[-.3,'sigil',{kind:2,z:1.1,y:1.75,size:.75,life:1.3,turn:3}],
      ...seven.map((color,i)=>ray(-.09,color,{x:-1.65+.55*i,z:.95,y:.5,dir:[1.65-.55*i,-.5,-.95],long:1.95,size:.4,life:.2,dart:1})),
      [0,'burst',{color:0xffffff,size:1.7,life:.4}],...[1,3,6].map((n,i)=>[i*.05,'ring',{color:seven[n],size:1.3+.45*i,life:.45}]),...seven.map((color,i)=>[.01,'scatter',{on:i%3?undefined:'all',color,n:6,speed:4.4,size:.12}])]}]},
  // Sword, lance, bow and hammer, each for one breath and in its own colour. Then they all
  // turn out to be sides of the same stone.
  arts_prism_9:{family,travel:.12,draw:.3,tail:1.05,after:[],beats:[
    {gap:.5,mute:true,body:[[-.22,{...right,y:17,z:-6,turn:.5,coil:.5,ax:21,ay:26,az:24,ap:.1,aw:1.9,bx:20,by:12,bz:12}],[-.1,{...right,y:18,z:-7,turn:.55,coil:.55,ax:22,ay:26,az:22,ap:.1,aw:2,bx:20,by:12,bz:12}],[0,{...left,y:16,z:9,turn:-.3,coil:-.2,lean:.14,ax:-30,ay:44,az:44,ap:.2,aw:-.4,bx:40,by:34,bz:-14}],[.08,{...left,y:15,z:10,turn:-.5,coil:-.5,lean:.14,ax:-56,ay:58,az:4,ap:.7,aw:-1.7,bx:42,by:36,bz:-16}]],
      go:{z:[[-.2,0],[0,.9,'out']]},cam:shot([-.5,{w:0,yaw:.8,pitch:.05,dist:4,fov:46,at:.5,roll:0,up:0}],[-.12,{w:1,yaw:.95,pitch:-.05,dist:3.7,fov:46,roll:.07}],[0,{dist:3.5,fov:52,roll:-.06},'in']),
      fx:[[-.05,'arc',{size:2.6,dir:[-1,.5],life:.6,tilt:.35,color:0x9db4ff}],[0,'tap',{dx:-.5,knock:{push:.14,tilt:.22}}],[0,'burst',{color:0xb9cdff,size:1.7,life:.34}],[0,'scatter',{n:8,color:0xb9cdff}]]},
    {gap:.32,mute:true,body:[[-.14,{...left,lz:12,rz:-34,y:21,z:-10,turn:-.8,coil:-.5,ax:-28,ay:30,az:-22,ap:.05,bx:10,by:42,bz:44}],[0,{...right,rz:46,lz:-44,y:26,z:14,turn:.5,coil:.4,lean:.32,ax:-6,ay:37,az:54,ap:.02,aw:0,bx:34,by:36,bz:-28}]],
      go:{z:[[-.16,.6],[0,1.35,'out']]},cam:shot([0,{yaw:1.25,pitch:-.02,dist:3.5,fov:50,roll:.05},'out']),
      fx:[ray(-.03,seven[3],{on:'tip',dir:[0,-.05,1],at:true,long:3.2,size:.42,life:.45}),[0,'tap',{dx:.2,knock:{push:.15,tilt:.24}}],[0,'burst',{color:seven[3],size:1.7,life:.34}],[0,'ring',{color:seven[3],size:1.1,face:0,life:.35}]]},
    {gap:.42,mute:true,body:[[-.22,{...hang,y:0,turn:-.8,coil:-.3,bow:-.1,ax:-8,ay:50,az:28,ap:.4,bx:8,by:50,bz:44,bp:.3}],[-.12,{...hang,y:0,turn:-.95,coil:-.35,bow:-.14,ax:-26,ay:52,az:-6,ap:.3,bx:9,by:52,bz:50,bp:.2}],[0,{...hang,y:0,turn:-1,coil:-.6,bow:-.2,ax:-52,ay:52,az:-22,ap:.6,aw:-1.4,bx:10,by:50,bz:50,bp:.2}]],
      go:{z:[[-.3,1.35],[-.08,.35,'out']],lift:[[-.3,0],[-.14,.5,'out'],[.02,.5]],turn:[[-.32,0],[-.12,-tau,'io']]},
      cam:shot([-.1,{yaw:1,pitch:-.12,dist:3.8,at:.5,fov:54,up:.3,roll:-.05}]),
      fx:[...[0,2,4,5,6].map((n,i)=>[-.13+.02*i,'orb',{on:'hand',color:seven[n],to:[(i-2)*.16,(i%2)*.3,0],fly:.14,high:.12+.12*i,size:.46,life:.16}]),[0,'tap',{dx:.3,knock:{push:.15,tilt:.26}}],...[0,2,4].map((n,i)=>[.03*i,'burst',{x:.3*(i-1),y:.2*(i%2),color:seven[n],size:1.2,life:.34}])]},
    {gap:.42,mute:true,body:[[-.2,{...lift,...hang,ap:2.3,ay:78,az:2,bp:2.2}],[-.02,press]],go:{z:[[-.34,.35],[0,1.1,'in']],lift:[[-.34,.5],[-.2,.8,'out'],[-.01,0,'in']],turn:[[-.38,0],[-.1,tau,'io']]},
      cam:shot([-.2,{yaw:.85,pitch:-.14,up:.42,roll:.06}],[0,{yaw:.98,pitch:.08,dist:3.3,fov:56,at:.6,up:0,roll:-.05},'in']),
      fx:[[-.06,'beam',{y:1.6,dir:[0,-1,0],long:2.7,size:1.1,life:.4,color:seven[6]}],[0,'crack',{on:'floor',color:seven[6],size:1.6,life:.8}],[0,'dust',{on:'floor',size:2.2}],[0,'tap',{dx:0,knock:{push:.2,tilt:.35}}],[0,'burst',{color:seven[6],size:1.7,life:.36}],[0,'ring',{on:'floor',flat:true,color:seven[6],size:2.1,life:.45}],[0,'shake',{size:.045}]]},
    {gap:.86,mute:true,body:[[-.56,{...hug,...toes,y:12}],[-.2,{...open,...hang}],[0,{...lift,...hang,wy:34,spin:tau}]],
      go:{z:[[-.7,1.1],[-.3,.7]],lift:[[-.6,0],[0,.75,'out']],turn:[[-.6,0],[-.06,tau*2,'io']]},
      cam:shot([-.5,{yaw:.7,pitch:0,dist:3.2,fov:48,at:.22,roll:0,up:.1}],[0,{yaw:.45,pitch:-.2,dist:4.1,fov:58,at:.5,up:.75}]),
      fx:[...seven.map((color,i)=>[-.52+.03*i,'orb',{on:'hero',ride:true,y:1.1+.05*i,orbit:.75,rate:1.6,phase:i/7,hold:.34,to:[0,1.75,0],fly:.24,high:.3,size:.3,life:.6,trail:1.5,color}]),
        [0,'burst',{y:1.75,color:0xffffff,size:2,life:.4}],[0,'sigil',{y:1.75,kind:2,size:1.5,life:1.15,turn:5}],[.02,'sigil',{y:1.75,kind:2,size:.8,life:1.1,turn:-7}],[0,'orb',{y:1.75,size:1,grow:.6,life:.76,bob:0,color:0xe6f6ff}],[0,'sound',{play:'boon'}]]},
    {gap:.6,stop:.2,shake:.08,comet:false,knock:{push:.7,pop:.2,tilt:.55,hold:.22,span:1.1},slow:[[-.3,-.12,.45]],
      body:[[-.3,{...open,...hang,bow:-.34,ay:70,by:72,spin:tau}],[-.14,{...open,...hang,bow:-.38,ax:-58,ay:66,bx:58,by:68,spin:tau}],[-.02,{...hug,...hang,y:12,bow:.3,lean:.14,ay:40,by:38,spin:tau}],[.3,{...hug,...hang,y:10,bow:.26,lean:.1,ay:41,by:39,spin:tau}],[.62,{...toes,y:-1,turn:.2,bow:-.08,nod:.1,ax:-34,ay:70,az:18,ap:1.5,aw:-.3,bx:38,by:24,bz:10,bp:.2,bw:1,spin:tau}],[.84,{...toes,y:-1,turn:.2,bow:-.08,nod:.08,ax:-33,ay:69,az:18,ap:1.5,aw:-.3,bx:37,by:24,bz:11,bp:.2,bw:1,spin:tau}]],
      go:{lift:[[-.5,.75],[-.14,.95],[0,.62,'in'],[.3,.58],[.62,0]]},
      cam:shot([-.14,{yaw:.62,pitch:-.2,dist:3.6,fov:56,at:.5,up:.7}],[0,{yaw:.8,pitch:.02,dist:4,fov:66,at:.52,roll:-.06,up:.35},'in'],[.6,{yaw:.9,dist:4.3,fov:52,roll:0}]),
      fx:[...seven.map((color,i)=>ray(-.1+.012*i,color,{y:2,dir:[(i-3)*.27,-1,0],long:3.3,size:.5,life:.95})),[0,'burst',{color:0xffffff,size:2.6,life:.5}],[0,'pillar',{on:'floor',color:0x5a8cff,size:.62,high:4.4,life:.8,power:.45}],...coil(.02,seven[5],{size:.4}),...coil(.06,seven[1],{orbit:.9,rate:1.8}),[0,'crack',{on:'floor',color:0x9ff2ff,size:2.8,life:1.7}],[0,'dust',{on:'floor',size:3.4,life:.9}],
        [0,'rush',{life:.45}],...[0,3,5].map((n,i)=>[.03+.06*i,'ring',{on:'floor',flat:true,color:seven[n],size:2.4+.6*i,life:.6}]),...seven.map(color=>[.02,'scatter',{color,second:0xffffff,n:9,speed:5.4,rise:1.6,life:1.5,size:.15}])]}]},
  // A great sword made of light falls into her hand, and she stands behind it.
  arts_prism_4:{family:'greatsword',gesture:true,tail:.42,beats:[{gap:.5,
    body:[[-.34,{y:1,turn:.05,coil:0,bow:-.22,nod:-.2,ax:-14,ay:74,az:22,ap:-1.5,ar:0,solo:1,bx:40,by:42,bz:6,bp:.7,bw:1,wy:95}],[-.12,{y:2,turn:.05,coil:0,bow:-.16,nod:-.1,ax:-12,ay:66,az:30,ap:-1.5,solo:1,bx:32,by:46,bz:16,bp:.8,bw:.6,wy:0}],[0,{y:16,turn:0,coil:0,lean:.12,bow:.1,ax:-3,ay:30,az:35,ap:-1.5,solo:0}],[.16,{y:14,turn:0,coil:0,lean:.08,bow:.04,ax:-3,ay:32,az:35,ap:-1.5}]],
    cam:shot([-.5,{w:0,yaw:.9,pitch:.04,dist:3,fov:44,at:.1,roll:0}],[-.15,{w:.8,yaw:1.2,pitch:-.08,dist:2.7,up:.1}],[0,{pitch:.02,dist:2.8,fov:48,up:0},'in']),
    fx:[[-.4,'beam',{on:'hero',z:.4,y:3,dir:[0,-1,0],long:3,size:.9,life:.55,color:0xffd77a}],...[-1,-.5,0,.5,1].map((x,i)=>[-.02+.02*Math.abs(i-2),'beam',{on:'feet',x,z:.75-.2*Math.abs(x),long:1.7,size:.5,life:.55,color:i%2?0xffd77a:0xffa6e8}]),[0,'crack',{on:'feet',z:.4,size:.8,life:.6}],[0,'ring',{on:'hero',z:.6,color:0xffd77a,size:1.2}]]}]}
}
// ---- Support: she shows the orrery, she does not swing it.
const show=(o={})=>shot([-.5,{w:0,yaw:1.1,pitch:.04,dist:3,fov:44,at:.1,roll:0}],[-.12,{w:.85,yaw:1.6,pitch:-.04,dist:2.8,up:.05,...o}],[.1,{pitch:0}])
const support={
  // One turn on her toes. The orrery stays in the air above her and comes down when it is ready.
  'aid.special':{family,gesture:true,tail:.38,beats:[{gap:.5,go:{turn:[[-.44,0],[-.02,tau,'io']]},cam:show({up:.3,dist:3.2}),
    body:[[-.36,{...hug,...toes,y:5}],[-.2,{...lift,wy:26,spin:PI}],[0,{...lift,ax:-30,bx:38,by:64,wy:30,spin:tau}],[.17,{...toes,y:0,ax:-22,ay:52,az:26,ap:1.4,bx:30,by:46,bz:20,spin:tau}]],
    fx:[[-.3,'ring',{on:'feet',flat:true,size:.9,life:.4}],[0,'ring',{on:'tip',size:.9,life:.4}],[0,'scatter',{on:'hero',y:1.6,n:14,from:.4,flat:true,speed:1.2,swirl:6,life:.8}]]}]},
  // It drops out of a ring of light over her shoulder, and she catches it without looking.
  'swap.special':{family,gesture:true,tail:.4,beats:[{gap:.46,cam:show({yaw:1.2,up:.32,dist:3.3}),
    body:[[-.44,{...toes,turn:-.2,ax:-30,ay:8,az:4,wy:120,wz:-20,spin:-tau}],[-.22,{...toes,y:-3,turn:-.35,bow:-.12,ax:-36,ay:72,az:6,ap:1.5,aw:-.4,bx:33,by:14,bz:4,bp:-.6,bw:1.2,wy:46,spin:-PI}],[-.06,{...toes,y:0,turn:-.3,ax:-36,ay:68,az:8,ap:1.5,aw:-.4,bx:33,by:14,bz:4,bp:-.6,bw:1.2}],[0,{...left,y:13,turn:-.25,lean:.06,ax:-34,ay:46,az:14,ap:1.2,aw:-.4,bx:33,by:16,bz:4,bp:-.6,bw:1.2,spin:0}],[.16,{...right,y:7,turn:.25,ax:-15,ay:40,az:44,ap:.7,bx:36,by:44,bz:-8,bp:1,bw:1.1,spin:0}]],
    fx:[[-.44,'sigil',{on:'hero',y:2.35,flat:true,size:.55,life:.7,turn:4}],[0,'burst',{on:'hilt',size:.7,life:.3}],[.14,'ring',{on:'tip',size:.8,life:.35}]]}]},
  // The orrery swings under her hand, left, right, and stands still in front of a dial.
  arts_clock_4:{family,gesture:true,tail:.4,beats:[{gap:.56,cam:show({yaw:1}),
    body:[[-.4,{...toes,y:0,turn:0,coil:.1,ax:8,ay:58,az:33,ap:-1.1,aw:1.2,bx:30,by:30,bz:8}],[-.2,{...toes,y:3,turn:0,coil:-.1,ax:-12,ay:52,az:38,ap:-1.1,aw:-1.2,bx:32,by:30,bz:8}],[0,{...toes,y:0,turn:0,ax:-6,ay:54,az:40,ap:-1.35,aw:0,bx:20,by:46,bz:40,bp:1.4}],[.16,{...toes,y:0,turn:0,ax:-6,ay:54,az:40,ap:-1.35,aw:0,bx:20,by:46,bz:40,bp:1.4}]],
    fx:[[-.4,'sigil',{on:'hero',y:1.15,z:.75,face:.45,size:.95,life:1,hands:[-.12,0,.12,0],ticks:3,turn:2}],[0,'ring',{on:'hero',y:1.15,z:.7,size:1.3}],[0,'scatter',{on:'hero',y:1.1,z:.7,n:10,speed:1.8}]]}]},
  // A pocket watch: she lifts it to her ear, reads it, and shuts the lid.
  arts_clock_5:{family,gesture:true,tail:.36,beats:[{gap:.46,cam:show({yaw:1.7,dist:2.5}),
    body:[[-.3,{...toes,y:0,turn:.3,tilt:.08,nod:.16,gaze:-.3,ax:-14,ay:58,az:22,ap:1.5,aw:.3,bx:8,by:28,bz:22}],[-.12,{...toes,y:0,turn:.3,tilt:.08,nod:.18,gaze:-.3,ax:-13,ay:57,az:24,ap:1.4,aw:.3,bx:2,by:56,bz:33,bp:1.5,bw:-.9}],[0,{...toes,y:2,turn:.2,nod:0,ax:-12,ay:46,az:32,ap:1.1,aw:.3,bx:0,by:46,bz:35,bp:1,bw:-1.2}]],
    fx:[[-.36,'sigil',{on:'tip',size:.42,life:.62,hands:[0,.1,0,1.2],ticks:5}],[0,'burst',{on:'tip',size:.8,life:.3,color:ivory}],[0,'sound',{play:'sheathe'}],[0,'scatter',{on:'tip',n:8,speed:1.6}]]}]},
  // The still sea: a bubble blown from the neck of the bottle closes round her.
  arts_elixir_4:{family,gesture:true,tail:.42,beats:[{gap:.5,cam:show(),
    body:[[-.28,{...toes,y:6,bow:.14,nod:.1,ax:-4,ay:50,az:26,ap:1.2,aw:.6,bx:3,by:54,bz:34,bp:1.2}],[0,{...open,y:-1,ay:44,by:46}],[.18,{...open,y:-1,ay:40,by:42}]],
    fx:[[-.26,'orb',{on:'tip',size:.3,grow:1.5,life:.3,color:blue,vial:true}],[-.02,'orb',{on:'hero',y:1,size:2.1,grow:.15,life:.8,color:blue,vial:true,bob:.02}],[0,'ring',{on:'feet',flat:true,color:blue,size:1.7,life:.6}],[0,'scatter',{on:'feet',color:blue,shape:'drop',n:16,speed:2.6,along:[0,1,0],cone:.8,fall:5,life:.8}]]}]},
  // Gold leaf, blown off an open palm.
  arts_elixir_5:{family,gesture:true,tail:.34,beats:[{gap:.4,cam:show({yaw:1.5,dist:2.6}),
    body:[[-.24,{...toes,y:3,turn:.1,ax:-34,ay:22,az:6,ap:.8,aw:-.6,bx:8,by:54,bz:30,bp:.2,nod:-.1}],[0,{...toes,y:1,turn:-.2,lean:.08,ax:-38,ay:26,az:0,ap:.8,aw:-.8,bx:22,by:56,bz:44,bp:.3,bw:.3,nod:-.05}]],
    fx:[[-.06,'burst',{on:'hand',color:gold,size:.6,life:.3}],[-.05,'scatter',{on:'hand',color:gold,second:0xfff2b0,shape:'leaf',n:22,speed:3,along:[-.3,.35,1],cone:.4,fall:.5,swirl:2.2,life:1.1,size:.085}]]}]},
  // To your health: the cup goes up and the sea in it goes higher.
  arts_elixir_7:{family,gesture:true,tail:.4,beats:[{gap:.46,cam:show({yaw:1.4}),
    body:[[-.26,{...toes,y:8,turn:.2,ax:-14,ay:30,az:30,ap:1.4,bx:26,by:16,bz:6}],[0,{...toes,y:-4,turn:-.25,coil:-.1,bow:-.16,nod:-.18,ax:-22,ay:82,az:20,ap:1.55,bx:35,by:22,bz:-6,bp:-.4,bw:1.2}],[.18,{...toes,y:-3,turn:-.25,bow:-.14,nod:-.14,ax:-22,ay:78,az:22,ap:1.5,bx:35,by:22,bz:-6,bp:-.4,bw:1.2}]],
    fx:[[0,'scatter',{on:'tip',color:blue,second:0xffffff,shape:'drop',n:24,speed:3.4,along:[0,1,0],cone:.5,fall:6,life:.9,size:.085}],[0,'ring',{on:'tip',flat:true,color:gold,size:.7,life:.4}],[0,'burst',{on:'tip',color:blue,size:1,life:.35}]]}]}
}
export default {...clock,...elixir,...prism,...support}
