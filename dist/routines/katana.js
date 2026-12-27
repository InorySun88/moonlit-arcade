import {cut,thrust,feet} from '../kata.js'
import {tuck,split,shot} from '../routine-parts.js'

// 胧月 (oboro): stillness. The blade sleeps in its scabbard, she is past the mark before anyone
//   moves, and the cut shows late. Few long lines, moon rings, a level lens.
// 红莲 (lotus): a dance. Every cut comes out of a whirl, from a deep crouch or a leap. The lens leans.
// 镜华 (mirror): every cut is answered from the other side. Side steps, splinters, a held breath
//   before the picture breaks.
// H is half a turn, a hair short of it, so the next beat still counts from the same whole turn.
const T=2*Math.PI,H=.499*T,family='katana'
const act=(tail,beats,o)=>({family,tail,beats,...o})
const grand=(tail,beats)=>act(tail,beats,{ground:true}) // a floating mark comes down to her first
const cast=(tail,beats)=>({family,gesture:true,tail,beats})
// Four views of one swing: the approach, the wind-up, the contact and the breath after it.
const start={w:0,yaw:.7,pitch:.12,dist:3.5,fov:42,at:.35,roll:0,up:0}
const view=(gap,wind,hit,rest={})=>shot([-gap,start],[-Math.min(.18,gap*.45),{w:.9,...wind}],[0,{w:1,...hit},'in'],[.32,{w:.75,roll:0,...rest}])
const arc=(t,dir,o={})=>[t,'arc',{dir,...o}]
// Whirls leave their petals, or whatever the school scatters, on the path of the point.
const shed=(...times)=>times.map(t=>[t,'scatter',{on:'tip',n:8,speed:1.3,size:.1,life:1}])
// One twirl of the hilt between two moments, wound back at the start so nothing is left to unwind.
const twirl=(a,b,over={},base='wind')=>[[a,over,base],[a+.013,{...over,spin:-.99*T},base],[b,{...over,spin:0},base]]
// A step too quick to follow, marked where it leaves the floor.
const blink=(t,o={})=>[[t,'dust',{on:'feet',size:1.3,life:.4}],[t,'scatter',{on:'hero',y:.7,n:9,speed:1.4,life:.5,...o}]]

const iaiHands={ax:14,ay:9,az:27,aw:1.95,ap:.1,ar:-1.3,bx:19,by:8,bz:15}
const crouched={y:24,z:-3,turn:.28,coil:.42,lean:.24,bow:.12,...iaiHands,...feet('r',30,33,11,.5)}
const upright={x:0,y:2,z:0,turn:.05,coil:.05,lean:-.01,bow:.03,nod:.2,...iaiHands,...feet('l',9,9,9,.05)}
const seated={...tuck,ry:0,ly:0,y:44,z:2,turn:.1,coil:.1,lean:.1,bow:.1,nod:.1,...iaiHands,rx:-12,rz:24,rp:0,lx:12,lz:-32,lp:1.15}
// The blade goes home at a and leaves again at b.
const home=(a,b)=>({sheath:[[a-.2,0],[a,1],[b-.07,1],[b,0,'lin']],drawn:[[a-.14,1],[a+.02,.07,'io'],[b-.08,.07],[b,1,'lin']]})
const nuki=cut(1.14,.3,{lead:'r',wind:crouched,hit:{y:28,z:15,lean:.32,rz:52,lz:-50},out:{y:25,ax:-50,ay:46,az:4,aw:-2,ap:.36,bx:24,by:9,bz:-9,bw:.5,rz:54,lz:-52,lean:.36}})
const low=(dx,o)=>cut(dx,-.05,{wind:{y:31,lean:.2,...o},hit:{y:39,ay:26,az:50,lean:.34,rz:50,lz:-42,lp:1},out:{y:37,ay:24,rz:50,lz:-42,lp:1}})
const heaven=cut(-.1,-1.25,{wind:{...tuck,y:-3,bow:-.24},hit:{y:30,rz:46,lz:-46,lp:1},out:{y:41,bow:.33,rz:34,lz:-42,lp:1.15,lean:.36}})

// The point goes straight down, and she kneels on it.
const plant=cut(-.05,-1.25,{wind:{...tuck,y:-2,turn:0,coil:0,bow:-.2,ax:-6,ay:80,az:26,ap:-.9,aw:0,bx:6,by:84,bz:24,bp:-.6,bw:0},hit:{y:26,turn:0,coil:0,lean:.3,ax:-4,ay:46,az:50,ap:-.78,aw:0,bx:4,by:56,bz:44,bp:.4,bw:-.4,rz:46,lz:-46,lp:1},
  out:{y:46,turn:0,coil:0,lean:.26,bow:.22,ax:-3,ay:34,az:50,ap:-1.1,aw:0,bx:3,by:46,bz:46,bp:.4,bw:-.4,rz:32,lz:-36,lp:1.18}})

const oboro={
  // 壹: out of the crouch in one stride.
  'katana_basic#1':act(.42,[{gap:.42,s:'kesa',wait:.09,strike:.07,stop:.05,arc:{size:1.8},
    body:[[-.3,{y:22,z:-4,lean:.26,ax:-32,ay:12,az:-12,ap:-.2,aw:-1.9}]],
    go:{f:[[-.26,0],[-.02,1,'in']],z:[[-.02,0],[.14,.4,'out']]},
    cam:view(.42,{yaw:1.0,pitch:.0,dist:2.9,fov:44,at:.4,roll:.05},{yaw:1.14,pitch:.05,dist:2.9,fov:52,at:.62,roll:-.05}),
    fx:[[-.2,'dust',{on:'feet',size:1.5}]]}],{rest:.4}),
  // 贰: the blade is already low on the left. She lets the hips take it back across.
  'katana_basic#2':act(.4,[{gap:.36,strike:.07,wait:.08,stop:.05,arc:{size:1.9,wide:1.15,bite:.62},
    s:cut(1.14,.06,{wind:{y:26,ay:24,lean:.16},hit:{y:27,ay:33,rz:50},out:{y:24,ay:36,rz:52,lz:-49}}),
    go:{side:[[-.3,0],[-.04,-.32,'out'],[.2,-.2]],z:[[-.05,0],[.14,.42,'out']]},
    cam:view(.36,{yaw:1.25,pitch:-.04,dist:2.8,fov:46,at:.5,roll:-.05},{yaw:1.0,pitch:.02,dist:2.9,fov:52,at:.62,roll:.05}),
    fx:[[-.1,'dust',{on:'feet',size:1.4}]]}],{rest:.4}),
  // 叁: from the right hip to the sky, and she goes up with it.
  'katana_basic#3':act(.46,[{gap:.4,s:cut(-.7,1.15,{out:{...split,y:-3,bow:-.2}}),strike:.07,wait:.09,stop:.055,arc:{size:2},knock:{push:.1,pop:.14,tilt:.18},
    go:{lift:[[-.03,0],[.15,.62,'out'],[.36,0,'in']],turn:[[.02,0],[.34,T,'out']]},
    cam:view(.4,{yaw:1.15,pitch:-.08,dist:2.8,fov:46,at:.45,roll:.06},{yaw:1.1,pitch:-.13,dist:3,fov:54,at:.58,roll:-.05},{pitch:.04}),
    fx:[[0,'dust',{on:'feet',size:1.5}],[.36,'dust',{on:'feet',size:1.2}]]}],{rest:.4}),
  // 肆: a hop back while the hilt turns over in her palm. The point finds its line and she is behind it.
  'katana_basic#4':act(.5,[{gap:.54,s:thrust({hit:{rz:58,lz:-52,y:29},out:{rz:58,lz:-52,y:28}}),strike:.06,wait:.12,stop:.06,shake:.03,knock:{push:.3,tilt:.2},
    body:twirl(-.5,-.24),
    go:{z:[[-.46,0],[-.22,-1,'out'],[-.07,-1.05],[0,.1,'in'],[.1,.5,'out']]},
    cam:view(.54,{yaw:1.25,pitch:.0,dist:3,fov:46,at:.42,roll:0},{yaw:1.2,pitch:.03,dist:3,fov:58,at:.75}),
    fx:[[-.14,'burst',{on:'tip',size:.7,life:.2}],[-.02,'rush',{life:.26,power:.7}],[0,'ring',{face:0,size:1,away:3.4,life:.3}],
      [0,'scatter',{along:[0,.05,1],cone:.25,speed:6,n:12}],[-.06,'dust',{on:'feet',size:1.6}]]}],{rest:.4}),
  // 漩涡: the same current, first along the floor, then climbing.
  katana_combo:act(.46,[
    {gap:.44,s:low(1.14),strike:.07,wait:.04,stop:.03,arc:{size:2,wide:1.15},go:{turn:[[-.38,0],[-.03,-T,'io']],z:[[-.04,0],[.1,.2]]},
      cam:view(.44,{yaw:.95,pitch:.04,dist:3,fov:46,at:.5,roll:-.06},{yaw:1.1,pitch:.02,dist:3,fov:52,at:.6,roll:.04}),
      fx:[[-.2,'ring',{on:'feet',flat:true,size:1.7,life:.5}],[-.1,'dust',{on:'feet',size:2}],[-.2,'scatter',{on:'feet',n:12,flat:true,from:.7,swirl:-7,speed:1.2,rise:1.2}]]},
    {gap:.3,s:cut(1,-.75),strike:.07,extra:true,stop:.02,go:{turn:[[-.26,0],[-.03,-T,'io']]}},
    {gap:.26,s:cut(-1.1,.3),strike:.07,extra:true,stop:.02,go:{side:[[-.2,0],[0,.4]]}},
    {gap:.38,s:cut(.75,1.05,{out:{...split,y:-2,bow:-.16}}),strike:.07,stop:.07,shake:.03,arc:{size:2.3,life:.5},knock:{push:.12,pop:.2,tilt:.24},
      go:{turn:[[-.33,0],[-.03,-T,'io'],[.02,-T],[.36,-2*T,'out']],lift:[[-.03,0],[.16,.8,'out'],[.38,0,'in']],side:[[0,0]]},
      cam:shot([-.1,{yaw:1.25,pitch:-.1,roll:-.05}],[0,{dist:3.1,fov:56,at:.55,roll:.06},'in'],[.36,{pitch:.06,roll:0,w:.75}]),
      fx:[[-.1,'scatter',{on:'hero',n:16,flat:true,from:.6,swirl:-8,speed:1.5,rise:2.4}],[.02,'ring',{on:'hero',flat:true,size:1.6,life:.4}]]}]),
  // 升月: the point draws a moon up from the floor and she leans back over it.
  katana_leap:act(.74,[{gap:.52,s:cut(-.15,1.25,{wind:{y:31,ay:4,lean:.3},out:{...split,y:-3,bow:-.3}}),strike:.08,wait:.14,stop:.08,shake:.035,
    arc:{size:2.5,life:.62,bite:.66},knock:{push:.1,pop:.5,tilt:.3},
    body:[[.2,{...tuck,ax:-20,ay:58,az:10,ap:1.7,aw:0,bow:-.1}],[.42,{...tuck,ax:-30,ay:30,az:4,ap:.6,aw:-1.2}],[.6,{y:26,ax:-34,ay:8,az:0,ap:-.4,aw:-1.7,...feet('l',34,34,12,.4)}]],
    go:{lift:[[0,0],[.26,1.25,'out'],[.33,1.24],[.58,0,'in']],flip:[[.05,0],[.52,-T,'io']],z:[[0,0],[.56,-.55,'lin']]},
    cam:view(.52,{yaw:1.2,pitch:-.12,dist:2.8,fov:46,at:.4,roll:.05},{yaw:1.3,pitch:-.18,dist:3.2,fov:58,at:.5,roll:-.04},{pitch:-.12,dist:3.6}),
    fx:[[-.22,'burst',{on:'tip',size:.6,life:.25}],[0,'dust',{on:'feet',size:2}],[.14,'ring',{on:'hero',y:1,size:1.7,life:.75,color:0xdff6ff}],[.16,'scatter',{on:'hero',n:14,speed:1.6}],[.58,'dust',{on:'feet',size:1.6}]]}]),
  // 迅雷: a breath with the hand on the hilt. Then she is behind the mark and the line is still white.
  katana_thunder:act(.42,[
    {gap:.4,mute:true,s:nuki,strike:.05,wait:.2,arc:null,trace:[[-.05,.16]],
      go:{...home(-.2,-.01),f:[[-.07,0],[0,1,'in']],z:[[-.01,0],[.07,2.9,'out']]},
      cam:shot([-.4,start],[-.02,{w:1,yaw:1.32,pitch:-.02,dist:2.9,fov:42,at:.35}],[.05,{at:.95,dist:3.7,fov:52,yaw:1.45,pitch:.02},'out']),
      fx:[[-.16,'burst',{on:'hilt',size:.8,life:.2}],...blink(-.03),[-.02,'rush',{life:.3}]]},
    {gap:.13,dir:[1.1,.3],stop:.07,shake:.035,knock:{push:.16,tilt:.24},body:[[.1,{...crouched,y:30,ax:-50,ay:46,az:4,aw:-2,ap:.36,ar:-.4,bx:24,by:9,bz:-9,rz:54,lz:-52,rx:-11,lx:12}]],
      go:{z:[[.17,2.9],[.32,0,'io']],side:[[.17,0],[.24,-.9,'out'],[.32,0,'in']]},
      cam:shot([.14,{w:1,at:1}],[.36,{w:.5,at:.5}]),
      fx:[arc(-.02,[1.1,.25],{size:1.6,wide:1.7,face:1.5,tilt:.25,bite:.86,life:.46}),[0,'scatter',{along:[1,.2,.2],cone:.3,speed:6,n:16,life:.5}],...blink(.17),[.3,'dust',{on:'feet',size:1.4}]]}]),
  // 燕返: through the mark, back up over it, and down out of the moon. The blade is home before the swallow shows.
  katana_swallow:grand(1.35,[
    {gap:.95,s:nuki,strike:.05,wait:.3,stop:.06,shake:.035,arc:{size:1.8,wide:1.7,face:1.5,tilt:.25,bite:.8,life:.55},
      body:[[-.62,crouched]],go:{...home(-.62,-.01),f:[[-.08,0],[-.01,1,'in']],z:[[-.02,0],[.09,3.15,'out']]},slow:[[-.46,-.12,.6]],
      cam:shot([-.95,start],[-.55,{w:1,yaw:2.2,pitch:-.12,dist:2.4,fov:38,at:.08,roll:.05}],[-.03,{yaw:1.75,dist:2.2,pitch:-.08,fov:38,at:.12,roll:.03}],[.05,{yaw:1.45,pitch:.0,dist:3.8,fov:54,at:.95,roll:0},'out']),
      fx:[[-.55,'ring',{on:'hero',size:1.5,life:.8}],[-.5,'scatter',{on:'feet',n:22,flat:true,from:1,rise:1.4,speed:.5,life:1}],[-.16,'burst',{on:'hilt',size:1,life:.24}],...blink(-.03),[-.02,'rush',{life:.34}]]},
    {gap:.46,s:cut(-.55,1.2,{out:{...split,y:-3,bow:-.2}}),strike:.07,wait:.07,stop:.06,arc:{size:2.4,life:.5},knock:{push:.05,pop:.4,tilt:.26},
      go:{turn:[[-.34,0],[-.1,H,'io']],lift:[[-.02,0],[.24,1.25,'out']]},
      cam:shot([-.12,{at:.8,yaw:1.3,pitch:-.08,dist:3.4,fov:50,roll:-.05}],[0,{pitch:-.16,fov:58,roll:.05},'in']),
      fx:[[0,'dust',{on:'feet',size:1.8}],[.02,'scatter',{along:[0,1,0],cone:.5,speed:4,n:14}]]},
    {gap:.28,s:cut(1.1,.1),strike:.08,extra:true,stop:.05,go:{lift:[[-.2,1.3],[0,1.4]],turn:[[-.26,H],[-.03,H-T]]}},
    {gap:1.02,s:heaven,strike:.09,wait:.16,stop:.17,shake:.07,knock:{push:.4,pop:0,tilt:.4,hold:.3,span:1},arc:{size:3.1,life:.75,bite:.62},
      body:[[-.72,{...tuck,ax:-24,ay:34,az:6,ap:.4,aw:-1.3}],[.24,{},'out'],[.5,{...seated,y:42}],[.78,seated],[.86,{...seated,y:42,nod:.24}],[1.08,{...seated,y:41}]],
      go:{turn:[[-.9,H],[-.4,T,'io']],flip:[[-.86,0],[-.4,-T,'io']],z:[[-.9,3.15],[-.32,.2,'io'],[0,0]],lift:[[-.92,1.3],[-.42,2.35,'out'],[-.24,2.35],[0,0,'in']],
        sheath:[[.34,0],[.52,1],[1.12,1],[1.31,0]],drawn:[[.46,1],[.8,.03,'io'],[1.16,.03],[1.27,1]]},
      cam:shot([-.8,{yaw:1.2,pitch:-.16,dist:3.4,fov:52,at:.4,roll:0}],[-.38,{yaw:1.0,pitch:-.3,dist:3.4,fov:58,at:.22,roll:.08}],[-.12,{yaw:1.05,pitch:-.26,dist:3.2,at:.26,roll:.06}],
        [0,{yaw:1.25,pitch:.04,dist:3.2,fov:62,at:.65,roll:-.05},'in'],[.45,{yaw:1.55,dist:3,fov:42,at:.4,roll:0,pitch:-.02}],[.8,{dist:2.8}],[1.1,{yaw:1.4,dist:3.3,fov:46,at:.55}]),
      slow:[[-.42,-.15,.4]],
      fx:[[-.46,'ring',{on:'hero',y:1.1,size:2.1,life:.7,color:0xe6f8ff}],[-.44,'scatter',{on:'hero',n:18,speed:1.2}],[-.3,'burst',{on:'tip',size:1.2,life:.3}],
        [0,'crack',{on:'floor',size:1.9,life:1.3}],[0,'dust',{on:'floor',size:2.8,life:.8}],[.02,'pillar',{on:'floor',size:.6,high:4.4,life:.7}],[0,'rush',{life:.4}],
        [.5,'sound',{play:'slide'}],[.81,'sound',{play:'sheathe'}],[.81,'burst',{on:'hilt',size:.9,life:.3}],[.84,'tap'],
        arc(.83,[-.75,1],{size:1.9,face:1.35,life:.6,bite:.75}),arc(.83,[.75,1],{size:1.9,face:1.35,life:.6,bite:.75}),[.84,'ring',{size:2.1,life:.5}],[.84,'scatter',{n:34,speed:4.4,life:1}]]}]),
  // 胧步: a long step back into the haze, and the haze is all that is left.
  katana_retreat:cast(.46,[{gap:.36,body:[[-.18,{y:24,lean:.3,turn:-.6,ax:-34,ay:8,az:-10,aw:-2}],[.06,{y:27,lean:.1,turn:-.7,ax:-36,ay:8,az:-12,aw:-2.1,bx:20,by:46,bz:34,bp:1.2}]],
    go:{z:[[-.26,0],[0,-1.2,'out'],[.18,-1.2],[.42,0,'io']],side:[[-.26,0],[-.1,.5],[.04,.15],[.42,0]]},
    cam:shot([-.36,start],[-.02,{w:.9,yaw:1.1,pitch:-.02,dist:3.2,fov:44,at:.2}]),
    fx:[...blink(-.26,{n:20,rise:.4}),[-.2,'ring',{on:'feet',flat:true,size:1.6,life:.6}],[.02,'dust',{on:'feet',size:1.7}]]}]),
  // 残心: she flicks the blade clean and puts the moon away.
  katana_zanshin:cast(.42,[{gap:.6,body:[[-.5,{y:4,coil:.2,ax:-8,ay:52,az:26,ap:1.3,aw:.7}],[-.38,{y:9,turn:-.2,coil:-.3,ax:-42,ay:14,az:14,ap:-.5,aw:-1}],[-.14,upright],[0,{...upright,y:4,nod:.3}],[.14,upright]],
    go:{sheath:[[-.32,0],[-.18,1],[.14,1],[.32,0]],drawn:[[-.2,1],[-.02,0,'io'],[.12,0],[.28,1]]},trace:[[-.46,-.32]],
    cam:shot([-.6,start],[-.1,{w:1,yaw:2.25,pitch:.02,dist:2.7,fov:37,at:.02,up:.1}],[.2,{yaw:2.1}]),
    fx:[[-.38,'scatter',{on:'tip',n:12,along:[1,-.4,.2],cone:.3,speed:3}],[0,'sound',{play:'sheathe'}],[0,'burst',{on:'hilt',size:.8,life:.26}],[0,'ring',{on:'feet',flat:true,size:1.9,life:.6}]]}]),
  // Their sheathing stance belongs to the rules of the draw. No gesture may lie over it.
  katana_sheathe:{},katana_isshin:{},katana_sheathe_isshin:{}
}

const whirl=(a,b,n=1)=>[[a,0],[b,n*T,'io']]
const lotus={
  // 点绯: one reckless turn towards the mark, first blood at the end of it.
  katana_lotus_spark:act(.42,[
    {gap:.5,s:cut(-1,-.85,{out:{y:34,rz:54,lz:-50,lp:1,lean:.5}}),strike:.08,wait:.03,stop:.06,arc:{size:1.9,tilt:.5},go:{turn:whirl(-.42,-.04),z:[[-.06,0],[.16,.5,'out']],side:[[-.4,0],[-.2,.35],[0,0]]},
      cam:view(.5,{yaw:.95,pitch:.12,dist:3,fov:48,at:.45,roll:.12},{yaw:1.1,pitch:.0,dist:2.7,fov:54,at:.65,roll:-.09}),fx:shed(-.32,-.24,-.16,-.08)},
    {gap:.32,s:cut(1,.8),strike:.08,extra:true,stop:.05,go:{turn:whirl(-.28,-.04,-1),lift:[[-.1,0],[.06,.3],[.24,0]]},fx:shed(-.2,-.1)}]),
  // 落英: she drops to one heel and the whole garden is cut at the knee.
  katana_lotus_rain:act(.44,[
    {gap:.56,s:low(-1.15),strike:.08,wait:.03,stop:.05,arc:{size:2.5,wide:1.2,tilt:.12},knock:{push:.14,pop:.1,tilt:.26},
      body:[[-.46,{y:-3,bow:-.16,ax:-30,ay:62,az:4,ap:1.3,bx:28,by:52,bz:6}],[-.3,{y:30,ax:-38,ay:26,az:10,ap:.1,aw:-1.6,bx:36,by:34,bz:4,rz:36,lz:-30,lp:1}]],
      go:{turn:whirl(-.48,-.03,2),z:[[-.05,0],[.14,.3,'out']]},
      cam:view(.56,{yaw:.9,pitch:.36,dist:3.5,fov:48,at:.45,roll:-.1},{yaw:1.05,pitch:.42,dist:3.4,fov:54,at:.5,roll:.07}),
      fx:[...shed(-.34,-.26,-.18,-.1),[-.08,'ring',{on:'feet',flat:true,size:2.7,life:.5}],[-.02,'dust',{on:'feet',size:2.3}],[0,'scatter',{y:1.4,n:30,flat:true,from:1.3,speed:2.6,life:1.4,fall:1.6}],arc(-.02,[-1.15,-.05],{on:'all',size:1.6,tilt:.1})]},
    {gap:.32,s:cut(-.7,1.1),strike:.08,extra:true,stop:.04,go:{turn:whirl(-.28,-.03),lift:[[-.08,0],[.08,.5],[.26,0]]},fx:shed(-.2,-.1)},
    {gap:.34,s:cut(1,-.8,{out:{y:36,lp:1}}),strike:.08,extra:true,stop:.04,go:{turn:whirl(-.3,-.03,-1)},fx:shed(-.2,-.1)},
    {gap:.32,s:low(1.15),strike:.08,extra:true,stop:.04,go:{turn:whirl(-.28,-.03,-1)},fx:shed(-.2,-.1)}]),
  // 接枝: a hook to open the bark, then the graft goes in and flowers on the other side.
  katana_lotus_graft:act(.46,[
    {gap:.32,mute:true,s:cut(.95,.85,{wind:{y:28}}),strike:.07,arc:{size:1.4,life:.3},go:{side:[[-.24,0],[0,-.42,'out']]},fx:[[0,'tap',{dx:1}],...shed(-.05)],
      cam:view(.32,{yaw:1.3,pitch:-.05,dist:2.8,fov:46,at:.5,roll:-.08},{yaw:1.2,pitch:-.08,roll:.06},{w:1})},
    {gap:.32,s:thrust({wind:{ay:44,ap:-.1,aw:.3},hit:{rz:56,lz:-50,y:30,ap:-.04},out:{y:32}}),strike:.06,wait:.08,stop:.09,shake:.03,knock:{push:.26,tilt:.26,hold:.12},
      go:{side:[[-.22,-.42],[-.04,.1],[.3,0]],z:[[-.12,-.25],[0,.1,'in'],[.1,.4,'out']],turn:[[-.28,0],[-.06,T,'io']]},
      cam:shot([-.08,{yaw:1.45,pitch:0,dist:2.7,fov:44,roll:.05}],[0,{dist:2.9,fov:56,at:.8,roll:-.05},'in'],[.36,{w:.75,roll:0}]),
      fx:[[0,'scatter',{along:[0,.25,1],cone:.45,speed:6,n:30,life:1}],[.06,'scatter',{along:[0,.4,1],cone:.7,speed:3,n:18,life:1.2}],[0,'ring',{face:0,size:.9,away:2.6,life:.34}]]},
    {gap:.34,s:cut(-.3,1.2),strike:.08,extra:true,stop:.05,go:{turn:whirl(-.28,-.04)},fx:shed(-.16,-.06)}]),
  // 莲华: over on her side in the air, the edge following her heels.
  katana_lotus_link:act(.42,[{gap:.46,s:cut(-1.1,-.3,{hit:{...split,y:4},out:{y:22}}),strike:.08,wait:.02,stop:.05,arc:{size:1.8,tilt:.6},
    go:{lift:[[-.34,0],[-.16,.85,'out'],[.05,.08,'in'],[.1,0]],roll:whirl(-.34,-.01,-1),turn:whirl(-.36,-.02),z:[[-.05,0],[.14,.35,'out']]},
    cam:view(.46,{yaw:1.2,pitch:-.12,dist:3.3,fov:50,at:.45,roll:.1,up:.12},{yaw:1.05,pitch:-.04,dist:3,fov:54,at:.6,roll:-.08,up:0}),fx:[...shed(-.26,-.18,-.1),[.08,'dust',{on:'feet',size:1.6}]]},
    {gap:.32,s:cut(1,.7),strike:.08,extra:true,stop:.04,go:{turn:whirl(-.28,-.04,-1)},fx:shed(-.18,-.08)}]),
  // 折花: one stem, taken with one upward line. Then she waits for the petals.
  katana_lotus_pluck:act(.5,[{gap:.44,s:cut(.3,1.25,{wind:{y:33,lean:.3},out:{y:-4,bow:-.24,rz:6,lz:-20,ly:26,lp:1.2,by:52,bx:26,bz:30,bp:.9,bw:-.2}}),strike:.07,wait:.1,stop:.07,arc:{size:2,life:.5},
    knock:{push:.08,pop:.24,tilt:.28},go:{z:[[-.1,-.1],[.08,.3,'out']],turn:[[-.36,0],[-.1,-T,'io']]},
    cam:view(.44,{yaw:1.0,pitch:-.06,dist:2.8,fov:46,at:.45,roll:.08},{yaw:1.25,pitch:-.16,dist:2.8,fov:54,at:.6,roll:-.08},{yaw:1.5,pitch:-.04,dist:2.8,at:.4}),
    fx:[...shed(-.28,-.18),[0,'scatter',{along:[0,1,0],cone:.35,speed:5,n:26,life:1.3,fall:2.2}]]}]),
  // 焚苑: she goes up spinning and brings the fire down in a ring.
  katana_lotus_blaze:act(.44,[{gap:.72,s:cut(-1.1,-.7,{wind:{...tuck,y:2,ay:60},hit:{y:36,rz:48,lz:-44,lp:1},out:{y:43,rz:44,lz:-42,lp:1.1,lean:.46}}),strike:.09,wait:.03,stop:.11,shake:.05,
    arc:{size:2.8,wide:1.15,tilt:.35,life:.55},knock:{push:.3,pop:.16,tilt:.34},body:[[-.52,{...tuck,y:-2,ax:-34,ay:58,az:6,ap:1.2,bx:34,by:58,bz:6}]],
    go:{lift:[[-.58,0],[-.3,1.55,'out'],[-.2,1.55],[0,0,'in']],turn:whirl(-.6,-.03,2),z:[[-.3,0],[0,.25]]},
    cam:view(.72,{yaw:1.0,pitch:-.2,dist:3.7,fov:57,at:.3,roll:.13,up:.25},{yaw:1.15,pitch:.14,dist:3.2,fov:60,at:.6,roll:-.09,up:0},{dist:3.6}),
    fx:[...shed(-.44,-.36,-.28,-.2,-.12),[0,'ring',{on:'feet',flat:true,size:3.2,life:.5}],[0,'dust',{on:'floor',size:3}],[0,'crack',{on:'all',floor:true,size:1.5,life:.9}],
      [.02,'scatter',{on:'floor',n:56,flat:true,from:1.1,swirl:4,speed:3,rise:2.6,life:1.1,size:.1,shape:'ember'}],[0,'scatter',{on:'floor',n:26,speed:3.4,rise:2,life:1.3}]]}]),
  // 天华: she calls the petals, dances through the mark and back, and comes down with the whole flower.
  katana_lotus_crown:grand(1,[
    {gap:.62,mute:true,body:[[-.4,{y:2,bow:-.14,nod:-.1,ax:-22,ay:66,az:16,ap:1.5,aw:0,bx:30,by:40,bz:14,bp:.6,bw:.9}],[-.05,{y:1,bow:-.18,nod:-.14,ax:-20,ay:70,az:16,ap:1.6,bx:34,by:46,bz:8,bp:.8,bw:1.1}]],
      go:{f:[[0,0]]},
      cam:shot([-.62,start],[-.3,{w:1,yaw:2.2,pitch:-.18,dist:2.5,fov:42,at:.06,roll:.1}],[0,{yaw:1.7,dist:2.7,roll:-.04}]),
      fx:[[-.42,'scatter',{on:'feet',n:34,flat:true,from:1,swirl:5,speed:.6,rise:2.2,life:1.3,fall:-.3}],[-.3,'ring',{on:'feet',flat:true,size:2,life:.7}],[-.2,'burst',{on:'tip',size:1.1,life:.35}]]},
    {gap:.44,mute:true,s:cut(-1,-.8),strike:.07,arc:{size:1.9,tilt:.5,life:.5},go:{f:[[-.36,0],[-.03,1,'io']],turn:whirl(-.36,-.03),z:[[-.03,0],[.16,3.1,'out']]},
      cam:shot([-.1,{yaw:1.3,pitch:.02,dist:3.3,fov:52,at:.7,roll:.08}],[.1,{at:.9,roll:-.06}]),fx:[...shed(-.24,-.12),[0,'tap',{dx:-1}],[.12,'dust',{on:'feet',size:1.8}]]},
    {gap:.42,mute:true,s:low(1.15),strike:.07,arc:{size:2.1,life:.5,tilt:.1},go:{turn:[[-.34,0],[-.03,-H,'io']]},fx:[...shed(-.2,-.1),[0,'tap',{dx:1}],[0,'ring',{on:'feet',flat:true,size:2,life:.4}]],
      cam:shot([-.05,{yaw:1.15,pitch:.08,roll:.08}])},
    {gap:.34,mute:true,s:cut(-.4,1.2,{out:{...split,y:-3,bow:-.2}}),strike:.07,arc:{size:2.2,life:.6},go:{turn:[[-.28,-H],[-.03,H,'io']],lift:[[-.03,0],[.2,1.2,'out']]},fx:[...shed(-.1),[0,'tap',{dx:-.3}],[0,'dust',{on:'feet',size:1.8}],
      [.04,'scatter',{along:[0,1,0],cone:.4,speed:4.6,n:24,life:1.4}]],cam:shot([0,{yaw:1.3,pitch:-.18,dist:3.4,fov:56,roll:-.06},'in'])},
    {gap:1.06,s:plant,strike:.09,wait:.16,stop:.2,shake:.08,knock:{push:.6,pop:0,tilt:.5,hold:.25,span:1},arc:{size:3.3,life:.75},
      body:[[-.74,{...tuck,ax:-34,ay:52,az:4,ap:1,bx:34,by:52,bz:4}],[.62,{},'out']],
      go:{turn:[[-.94,H],[-.34,3*T,'io']],lift:[[-.96,1.2],[-.4,2.6,'out'],[-.24,2.6],[0,0,'in']],z:[[-.9,3.1],[-.36,.5,'io'],[0,.6],[.6,.6],[.95,0,'io']]},slow:[[-.42,-.14,.4]],
      cam:shot([-.8,{yaw:1.1,pitch:-.2,dist:3.4,fov:54,at:.35,roll:.06}],[-.36,{yaw:.85,pitch:-.26,dist:3.7,fov:58,at:.3,up:.35,roll:.13}],[-.13,{at:.34,roll:.12,up:.3}],[0,{yaw:1.1,pitch:.1,dist:3.1,fov:64,at:.7,up:0,roll:-.08},'in'],[.55,{yaw:1.35,dist:3.9,fov:46,pitch:.16,roll:0,at:.5}]),
      fx:[...shed(-.7,-.6,-.5,-.4),[-.36,'burst',{on:'tip',size:1.5,life:.4}],[-.36,'scatter',{on:'hero',n:30,flat:true,from:.8,swirl:7,speed:1,life:1}],[0,'crack',{on:'floor',size:2.6,life:1.7}],[0,'dust',{on:'floor',size:3.4,life:.9}],
        [.02,'pillar',{on:'floor',size:.9,high:4.2,life:.8,power:.6}],[0,'rush',{life:.45}],[.03,'ring',{on:'floor',flat:true,size:3.4,life:.6}],[.06,'scatter',{on:'floor',y:.3,n:60,swirl:3,speed:4.6,rise:3,life:1.9}],[.4,'scatter',{on:'floor',y:2.6,n:36,flat:true,from:1.3,speed:2.4,life:1.8}]]},
    {gap:.3,dir:[-1,-.6],extra:true,stop:.06,fx:[arc(-.02,[-1,-.6],{size:2.2}),[0,'scatter',{n:34,speed:4.4,rise:1.6,life:1.4}]]}]),
  // 护蕊: the petals close round her.
  katana_lotus_veil:cast(.42,[{gap:.46,body:[[-.34,{y:16,ax:-42,ay:34,az:14,ap:.2,aw:-1.3,bx:40,by:34,bz:10}],[-.02,{y:40,lean:.12,turn:0,coil:0,ax:-6,ay:40,az:32,ap:1.35,aw:.3,bx:8,by:34,bz:32,bp:1.2,bw:-.8,rx:-12,rz:24,lx:12,lz:-32,lp:1.15}],[.12,{y:41,lean:.12,turn:0,coil:0,ax:-6,ay:40,az:32,ap:1.35,aw:.3,bx:8,by:34,bz:32,bp:1.2,bw:-.8,rx:-12,rz:24,lx:12,lz:-32,lp:1.15}]],
    go:{turn:whirl(-.42,-.06)},trace:[[-.36,-.06]],cam:shot([-.46,start],[-.04,{w:1,yaw:2.2,pitch:.12,dist:2.8,fov:42,at:.04,roll:-.08}]),
    fx:[[-.3,'scatter',{on:'feet',y:.3,n:36,flat:true,from:.9,swirl:8,speed:.4,rise:1,life:1}],[0,'ring',{on:'feet',flat:true,size:1.7,life:.6}]]}])
}

const mirror={
  // 叠影: one cut from each side of the glass.
  katana_mirror_split:act(.46,[
    {gap:.42,s:cut(-1,-.8),strike:.07,wait:.06,stop:.04,arc:{size:1.8,life:.7},go:{side:[[-.3,0],[-.17,.75,'out'],[.06,.75]],turn:[[-.3,0],[-.17,.42],[.1,.42]]},
      cam:view(.42,{yaw:.12,pitch:.32,dist:3.9,fov:46,at:.95,roll:.05},{yaw:.06,pitch:.3,dist:3.7,fov:52,at:1,roll:-.04},{w:1}),fx:blink(-.3)},
    {gap:.34,s:cut(1,-.8),strike:.07,wait:.06,stop:.09,shake:.03,arc:{size:2,life:.7},knock:{push:.24,tilt:.26},go:{side:[[-.26,.75],[-.13,-.75,'out'],[.14,-.75]],turn:[[-.26,.42],[-.13,-.42],[.14,-.42]],z:[[-.2,0],[0,.22,'in']]},
      cam:shot([-.1,{yaw:-.12,roll:-.05}],[0,{yaw:-.06,fov:54,roll:.04},'in'],[.36,{yaw:.3,w:.75,roll:0}]),fx:[...blink(-.26),[.02,'ring',{size:1.3,life:.35}],[.02,'scatter',{n:16,speed:4}]]}]),
  // 倒影: she cuts from the other side of the water, head down over the mark.
  katana_mirror_reflect:act(.56,[{gap:.5,s:cut(-1.1,.1,{wind:{...tuck,ay:60,ap:.8},hit:{...split,y:0,ay:66,az:22,ap:1.25,bow:-.1},out:{...tuck,ay:56,ap:.7}}),strike:.08,wait:.04,stop:.09,arc:{size:2,tilt:.1,life:.5},
    go:{f:[[-.4,0],[-.1,1,'io']],lift:[[-.34,0],[-.04,1.62,'out'],[.04,1.62],[.28,0,'in']],flip:[[-.34,0],[0,H,'io'],[.26,T,'io']],z:[[-.34,0],[0,1.65,'lin'],[.28,2.9,'lin'],[.34,2.9],[.48,0,'io']],side:[[.34,0],[.41,.95,'out'],[.48,0,'in']]},
    cam:view(.5,{yaw:1.3,pitch:-.1,dist:3.6,fov:52,at:.6,up:.15},{yaw:1.45,pitch:-.06,dist:3.8,fov:58,at:.75,up:.3},{at:.9,w:.9,up:0}),
    fx:[[-.34,'dust',{on:'feet',size:1.7}],[-.02,'ring',{on:'floor',flat:true,size:1.8,life:.6}],[0,'scatter',{along:[0,-1,0],cone:.6,n:18,speed:4}],[.28,'dust',{on:'feet',size:1.6}],...blink(.34)]}]),
  // 碎月: left, right, and then the point goes through the moon that stood behind the mark.
  katana_mirror_shatter:grand(1,[
    {gap:.6,s:cut(-1,-.8),strike:.07,wait:.08,stop:.06,arc:{size:2.3,life:1.1},go:{side:[[-.34,0],[-.2,.95,'out'],[.1,.95]],turn:[[-.34,0],[-.2,.5],[.1,.5]]},
      cam:view(.6,{yaw:.12,pitch:.3,dist:3.9,fov:48,at:.95,roll:.05},{yaw:.06,dist:3.7,fov:54,at:1,roll:-.04},{w:1}),fx:[...blink(-.34),[.02,'scatter',{n:14,speed:4}]]},
    {gap:.44,s:cut(1,-.8),strike:.07,wait:.08,stop:.06,arc:{size:2.3,life:1.1},go:{side:[[-.32,.95],[-.18,-.95,'out'],[.1,-.95]],turn:[[-.32,.5],[-.18,-.5],[.1,-.5]]},
      cam:shot([-.1,{yaw:-.12,roll:-.05}],[0,{yaw:-.06,roll:.04},'in']),fx:[...blink(-.32),[.02,'scatter',{n:14,speed:4}]]},
    {gap:.5,mute:true,s:cut(-1,.9),strike:.07,arc:{size:2.2,life:1.5},go:{side:[[-.3,-.95],[-.14,.8,'out'],[.06,.8]],turn:[[-.3,-.5],[-.14,.45],[.06,.45]]},
      cam:shot([-.5,start],[-.1,{w:1,yaw:.1,pitch:.28,dist:3.8,fov:50,at:.95}]),fx:[...blink(-.3),[0,'tap',{dx:-1}]]},
    {gap:.3,mute:true,s:cut(1,.9),strike:.07,arc:{size:2.2,life:1.3},go:{side:[[-.24,.8],[-.12,-.8,'out'],[.06,-.8]],turn:[[-.24,.45],[-.12,-.45],[.06,-.45]]},cam:shot([-.05,{yaw:-.08}]),fx:[...blink(-.24),[0,'tap',{dx:1}]]},
    {gap:1.16,s:thrust({wind:{ay:44,az:-18,ap:.02,aw:.1,y:24,bx:9,by:45,bz:46},hit:{rz:58,lz:-52,y:28},out:{rz:58,lz:-52,y:28,az:54}}),strike:.05,wait:.34,stop:.18,shake:.075,knock:{push:.5,tilt:.5,hold:.25,span:1},
      go:{side:[[-1,-.8],[-.78,0,'out']],turn:[[-1,-.45],[-.78,0,'out']],z:[[-1,0],[-.76,-1.2,'out'],[-.08,-1.3],[-.02,0,'in'],[.09,3,'out'],[.6,3],[.76,0,'io']],lift:[[-1,0],[-.88,.35],[-.76,0]]},slow:[[-.52,-.12,.5]],
      cam:shot([-.95,{at:.95,yaw:-.08}],[-.86,{yaw:.45,pitch:.12,dist:4.2,fov:54,at:.6,up:.2}],[-.72,{yaw:.75,pitch:.02,dist:4,fov:50,at:.6,roll:0,up:.05}],[-.05,{yaw:.55,pitch:-.04,dist:3.9,fov:48,at:.42,up:0}],[.02,{yaw:1.4,pitch:.02,dist:3.9,fov:58,at:.95,roll:.04},'out'],[.6,{yaw:1.55,dist:3.6,fov:46,roll:0}]),
      fx:[[-.92,'dust',{on:'feet',size:1.5}],[-.66,'ring',{y:.75,z:.9,size:2.2,life:.85,color:0xf0e6ff}],[-.6,'ring',{y:.75,z:.9,size:1.9,life:.8}],[-.4,'ring',{y:.75,z:.9,size:2.2,life:.6,color:0xf0e6ff}],[-.2,'burst',{on:'tip',size:1,life:.24}],
        ...blink(-.06),[0,'rush',{life:.4}],[0,'ring',{face:0,size:2.2,away:3,life:.45}],[.05,'ring',{face:0,size:1.4,away:5,life:.4}],[.03,'burst',{size:2.4,life:.45}],
        [0,'scatter',{y:.4,along:[0,.2,1],cone:.9,n:54,speed:7,size:.16,life:1.4}],[.05,'scatter',{on:'all',n:20,speed:5,size:.12}],[.02,'crack',{on:'floor',size:2.2,life:1.4}],[.12,'scatter',{on:'floor',y:2.8,n:34,flat:true,from:1.3,speed:2.4,life:1.6}],...blink(.6)]}]),
  // 千影: a cut from everywhere. She has already turned her back when the picture breaks.
  katana_mirror_thousand:grand(.95,[
    {gap:.6,mute:true,body:[[-.36,{y:3,turn:-.12,coil:0,nod:.1,ax:-7,ay:42,az:30,ap:1.55,aw:.1,bx:5,by:60,bz:33,bp:1.3,bw:-1.1}],[-.06,{y:8,turn:-.12,coil:0,nod:.1,ax:-7,ay:42,az:30,ap:1.55,aw:1.5,bx:5,by:60,bz:33,bp:1.3,bw:-1.1}]],
      cam:shot([-.6,start],[-.26,{w:1,yaw:2.2,pitch:-.02,dist:2.6,fov:38,at:.02,up:.08}],[-.02,{dist:2.8}]),fx:[[-.3,'ring',{on:'hero',y:1.2,size:1.3,life:.6}],[-.14,'burst',{on:'tip',size:1,life:.3}]]},
    ...[[.3,cut(-1,-.8),.9,0,.45,-1],[.19,cut(1,-.7),-.9,0,-.45,1],[.21,cut(-1.1,.1),.2,3.1,H,1],[.19,cut(1,.9),-.9,.3,-.6,1],[.17,cut(-1,.8),.9,.3,.6,-1],[.21,cut(1.1,-.1),0,3.1,H,-1],[.19,cut(-.6,-1.1),0,0,0,-1]].map(([gap,s,side,z,turn,dx],i)=>(
      {gap,mute:true,s,strike:.06,arc:{size:2+.12*(i%3),life:1.5-.12*i,bite:.76,tilt:.1+.17*(i%3)},go:{...(i?{}:{f:[[-.12,0],[-.02,1,'in']]}),side:[[-.13,0],[-.05,side,'out'],[.02,side]],z:[[-.13,0],[-.05,z,'out'],[.02,z]],turn:[[-.13,0],[-.05,turn],[.02,turn]],
        lift:i===3||i===4?[[-.12,.3],[0,.9]]:[[-.06,0]]},
        ...(i?{}:{cam:shot([-.15,{yaw:2.2,pitch:-.02,dist:2.8,fov:38,at:.02,up:.08}],[0,{yaw:1,pitch:.06,dist:3.9,fov:52,at:.6,up:0}],[.16,{at:.95}],[1.1,{yaw:1.35,dist:3.7,at:.9}])}),...(i===3?{cam:shot([-.18,{up:0}],[-.02,{up:.45}],[.2,{up:.45}],[.32,{up:0}])}:{}),fx:[...(i%2?[]:blink(-.12)),[0,'tap',{dx}]]})),
    {gap:.86,dir:[1,-.8],stop:.2,shake:.075,knock:{push:.5,tilt:.5,hold:.25,span:1},
      body:[[-.6,{y:3,turn:0,coil:0,lean:-.02,ax:-26,ay:16,az:18,ap:-.3,aw:-.4,...feet('l',10,10,9,.05)}],[-.1,{y:3,turn:0,coil:0,nod:.18,ax:-26,ay:18,az:20,ap:-.2,aw:-.3,...feet('l',10,10,9,.05)}],
        [0,{y:9,turn:-.1,coil:-.12,nod:.24,ax:-30,ay:8,az:14,ap:-.6,aw:-.8,ar:1.2,...feet('l',14,14,9,.1)}],[.5,{y:4,turn:0,nod:.2,ax:-30,ay:8,az:12,ap:-.6,aw:-.8,...feet('l',12,12,9,.05)}]],
      go:{turn:[[-.8,0],[-.56,H,'io'],[.62,H],[.9,T,'io']],z:[[-.8,0],[-.6,-.35],[.6,-.35]]},slow:[[-.24,-.03,.6]],
      cam:shot([-.5,{yaw:.62,pitch:-.02,dist:3.3,fov:44,at:.4}],[-.05,{yaw:.5,dist:3,at:.36}],[.02,{dist:3.2,fov:58,roll:.05,at:.45},'out'],[.5,{yaw:.56,dist:3.4,fov:48,roll:0}],[.72,{yaw:.95,at:.5}]),
      fx:[...[[1,-.8],[-1,-.7],[-1,.9],[.2,-1]].flatMap((d,i)=>[arc(-.5+.1*i,d,{size:1.7+.15*i,life:1.1,bite:.93,tilt:.15*i,face:2.6}),[-.48+.1*i,'scatter',{n:4,speed:1.6}]]),
        ...[[1,-.8],[-1,-.7],[1.1,.1],[-1,.9]].map((d,i)=>arc(-.02+.012*i,d,{size:2.5,life:.5,bite:.8,tilt:.15*i})),[0,'ring',{size:2.6,life:.45}],[.05,'ring',{size:1.7,life:.45}],[0,'rush',{life:.4}],
        [0,'scatter',{n:60,speed:6.5,size:.16,life:1.4}],[.04,'scatter',{on:'all',n:24,speed:5,size:.12}],[.04,'burst',{size:2.2,life:.4}],[.12,'scatter',{on:'floor',y:2.6,n:36,flat:true,from:1.3,speed:2.6,life:1.6}],[0,'crack',{on:'floor',size:2,life:1.4}]]},
    ...[[-1,-.8],[1,.7]].map(dir=>({gap:.26,dir,extra:true,stop:.05,fx:[arc(-.02,dir,{size:2.3,life:.5,bite:.8,face:.9}),[0,'ring',{size:1.8,life:.35}],[0,'scatter',{n:26,speed:5,size:.13}]]}))]),
  // 照影: the flat of the blade before her eyes, and someone looks back.
  katana_mirror_copy:cast(.42,[{gap:.42,body:[[-.12,{y:8,turn:-.1,coil:0,nod:.02,ax:-24,ay:50,az:31,ap:.05,aw:1.5,ar:1.2,bx:22,by:52,bz:35,bp:.6,bw:-1.2}],[.14,{y:9,turn:-.1,coil:0,ax:-24,ay:51,az:32,ap:.05,aw:1.5,ar:.4,bx:28,by:52,bz:31,bp:.6,bw:-1.2}]],
    cam:shot([-.42,start],[-.06,{w:1,yaw:2.2,pitch:.02,dist:2.5,fov:37,at:.02,up:.12}],[.14,{dist:2.6}]),fx:[[-.04,'burst',{on:'tip',size:.9,life:.3}],[0,'ring',{on:'hero',y:1.3,size:1.2,life:.5}],[0,'scatter',{on:'hero',y:1.3,n:14,speed:2}]]}]),
  // 留影: the point draws a door, and her shape stays in it.
  katana_mirror_keep:cast(.46,[{gap:.46,trace:[[-.4,.04]],body:[[-.38,{ax:-30,ay:10,az:34,ap:-.4,aw:-.5}],[-.26,{ax:-44,ay:42,az:30,ap:.4,aw:-1}],[-.15,{ax:-14,ay:74,az:28,ap:1.3,aw:0}],[-.05,{ax:16,ay:46,az:36,ap:.3,aw:.9,coil:.2}],[.04,{ax:-6,ay:24,az:42,ap:-.2,aw:.1}]],
    go:{side:[[-.02,0],[.12,.7,'out'],[.4,0]]},cam:shot([-.46,start],[-.06,{w:1,yaw:2.2,pitch:.02,dist:2.9,fov:42,at:.12}]),
    fx:[[-.06,'ring',{on:'hero',y:1.05,size:1.25,life:.75}],[0,'scatter',{on:'hero',n:20,speed:1.6,life:1}],...blink(.02)]}]),
  // 残影: she leaves to one side while her image is still looking at you.
  katana_mirror_dodge:cast(.44,[{gap:.34,body:[[-.2,{y:20,lean:.2,tilt:.2,ax:-34,ay:10,az:-8,aw:-1.9}],[.04,{y:26,lean:.12,tilt:-.1,ax:-36,ay:30,az:4,aw:-1.6,ap:.3,bx:24,by:40,bz:30}]],
    go:{side:[[-.26,0],[-.12,-1,'out'],[-.02,-1],[.1,.8,'out'],[.2,.8],[.4,0]],turn:[[-.12,0],[.06,T,'io']]},
    cam:shot([-.34,start],[-.05,{w:.9,yaw:.5,pitch:.06,dist:3.2,fov:46,at:.3}]),fx:[...blink(-.26,{n:16}),...blink(-.02,{n:16}),[.1,'dust',{on:'feet',size:1.5}]]}])
}

export default {
  ...oboro,...lotus,...mirror,
  // 刀影: borrowed light. One cut from high above, and the colours come apart.
  arts_prism_1:act(.44,[{gap:.56,s:cut(-.06,-1.25,{wind:{y:4,ay:70,az:8,ap:2.3,bow:-.2},hit:{y:28,rz:52},out:{y:34,rz:52}}),strike:.075,wait:.16,stop:.07,shake:.03,arc:{size:2.1,life:.5},
    go:{z:[[-.05,0],[.1,.35,'out']]},cam:view(.56,{yaw:1.15,pitch:-.12,dist:2.8,fov:44,at:.35,roll:.03},{yaw:1.05,pitch:.03,dist:2.9,fov:54,at:.65,roll:-.04}),
    fx:[[-.2,'burst',{on:'tip',size:.8,life:.25}],arc(.02,[-.3,-1.2],{size:2.3,color:0xff8adf,face:-.5,life:.5}),arc(.05,[.3,-1.2],{size:2.3,color:0xffe08a,face:.5,life:.5}),[0,'dust',{on:'feet',size:1.6}],[.02,'scatter',{n:16,speed:4}]]}]),
  'aid.katana':cast(.38,[{gap:.36,body:[[-.12,{y:4,turn:-.12,coil:0,lean:-.03,nod:.1,ax:-9,ay:36,az:31,ap:1.5,aw:.1,bx:3,by:46,bz:34,bp:1.3,bw:-1.1}],[.1,{y:3,turn:-.12,coil:0,nod:.02,ax:-9,ay:38,az:31,ap:1.52,aw:.1,bx:3,by:66,bz:32,bp:1.3,bw:-1.1}]],
    cam:shot([-.36,start],[-.04,{w:.9,yaw:2.2,pitch:.02,dist:2.5,fov:40,at:.08}]),fx:[[.04,'burst',{on:'tip',size:.9,life:.3}],[0,'ring',{on:'feet',flat:true,size:1.5,life:.5}],[0,'scatter',{on:'feet',n:16,flat:true,from:.7,rise:1.6,speed:.6}]]}]),
  // Drawn from the hip, one turn over the wrist, and she stands ready.
  'swap.katana':cast(.44,[{gap:.42,trace:[[-.1,.16]],body:[[-.4,crouched],[-.14,{...crouched,y:20}],[0,{y:14,turn:-.3,coil:-.3,ax:-50,ay:50,az:14,ap:.5,aw:-1.6,...feet('r',34,32,11,.4)}],...twirl(.1,.34,{ax:-34,ay:22,az:14},'guard')],
    go:{sheath:[[0,0],[-.34,1],[-.1,1],[-.02,0,'lin']],drawn:[[-.42,.04],[-.2,.12],[-.02,1,'in']]},
    cam:shot([-.42,start],[-.14,{w:1,yaw:1.9,pitch:-.04,dist:2.4,fov:38,at:.06}],[.04,{yaw:1.7,dist:2.9,fov:46,at:.15},'out']),
    fx:[[-.2,'burst',{on:'hilt',size:.7,life:.2}],[0,'ring',{on:'hero',size:1.3,life:.4}],[0,'scatter',{on:'tip',n:12,speed:2.6}]]}])
}
