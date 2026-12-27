import {cut,thrust} from '../kata.js'
import {tuck,split,shot} from '../routine-parts.js'

// The head leads and she follows. 熔心 works an anvil: high, short, hot. 暮钟 swings a great bell:
// level, wide, in threes. 晶脉 is down a mine: low, crooked, and the floor answers.
const PI=Math.PI,tau=2*PI,family='hammer',steam=0xbfe4ff,frost=0x9ae6ff,gold=0xffc65c
// Wind-up, contact, aftermath: the three places the camera has to be.
const film=(from,[t,wind],hit,after={})=>shot([-from,{yaw:.7,pitch:.14,dist:3.5,fov:42,at:.35,roll:0,up:0,shift:0}],
  [t,{w:1,up:.22,...wind,dist:wind.dist+.3}],[-.03,{up:.12}],[0,{up:0,...hit},'in'],[.4,{roll:0,fov:44,...after}])
const quake=(size,o={})=>[[0,'dust',{on:'floor',size:size*1.35,life:.7,...o}],[0,'crack',{on:'floor',size,life:1.1,...o}]]
const spray=(n,o={})=>[0,'scatter',{n,cone:.5,speed:4.4,...o}]
const look=(at=.22,o={})=>shot([-.18,{w:.9,yaw:.85,pitch:.02,dist:3.8,fov:46,at,up:.22,roll:.03,...o}],[.12,{yaw:.95,roll:-.02}])
const ting={play:'deflect'}
// A splinter of crystal driven out of the floor beside the mark.
const spike=(t,x,z,size,o={})=>[t,'crystal',{on:'floor',x,z,size,life:.95,turn:x*3+z,...o}]
const toll=(t,o={})=>[t,'bell',{on:'floor',size:2.75,life:.95,swing:.13,...o}]
// For the last stroke a bell comes down over everyone it is meant for. It breaks on whoever is hit:
// gone with the blow, its gold flies out from there. Over whoever dodges it stays whole and fades.
const shatter=[[0,'burst',{on:'all',landed:true,size:2.6,life:.4,color:0xffc861}],...[.35,1.1,1.9].map((y,i)=>[.01*i,'scatter',{on:'all',floor:true,landed:true,y,n:22,from:.55-.12*i,speed:6.5,size:.13,shape:'shard',color:i%2?0xfff0b8:0xffb648,spin:6,fall:3.2,life:1.3}])]
// Points in a ring round the mark. Those between her and the lens stay low, or they would hide the blow.
const ring=(n,r,size,o={})=>Array.from({length:n},(_,i)=>{
  const a=i*tau/n+.4,x=Math.sin(a)*r,z=Math.cos(a)*r
  return spike(.02+i*(o.step||0),x,z,size*(i%2?1.3:1)*(z-x*.7<-.1?.5:1),{...o,turn:a})
})
// ---- poses
const high={y:0,z:-7,turn:-.3,coil:-.25,lean:-.08,bow:-.24,ax:-10,ay:61,az:0,ap:2.72,aw:-.3,ar:0}
const flung={y:9,z:-9,turn:0,coil:0,lean:-.2,bow:-.06,ax:-5,ay:32,az:41,ap:-.02,aw:0,ar:-1,rx:-15,rz:6,lx:15,lz:-6,lp:.1,rp:.1}
const planted={y:4,z:0,turn:-.05,coil:0,lean:.04,bow:.03,ax:-5,ay:36,az:33,ap:-1.25,aw:0,ar:0}
const low={y:26,z:-8,turn:-1,coil:-.65,lean:.24,bow:.12,ax:-30,ay:6,az:-6,ap:-.5,aw:-2.2,ar:-.7} // the head hangs behind her
const slam={y:47,ay:7,az:43,ap:-.42,bow:.42}
// ---- strokes
const tap=cut(.08,-1.25,{wind:{...high},hit:{y:20},out:{y:12,ay:52,az:32,ap:1.05,bow:-.08,lean:.12}}) // it rings and springs back
const level=(dx,o={})=>cut(dx,.06,{wind:{y:10,...o.wind},hit:{y:16,...o.hit},out:{y:9,lean:.12,...o.out}})

export default {
  // ================================================================ 熔心
  // The head knocks the floor behind her, bounces, and the bounce is the blow.
  weapon_hammer:{family,tail:.46,beats:[
    {mute:true,gap:.25,body:[[0,{y:23,z:-5,turn:-.8,coil:-.5,lean:.22,ax:-33,ay:-6,az:-4,ap:-.75,aw:-2.2}]],
      fx:[[0,'dust',{on:'tip',size:.9}],[0,'scatter',{on:'tip',n:9,along:[0,1,.3],speed:3.4}],[0,'sound',ting]]},
    {gap:.4,s:tap,wait:.06,strike:.12,stop:.13,shake:.05,knock:{push:0.54,tilt:.4},arc:{size:2,life:.42},
      cam:film(.6,[-.16,{yaw:1.15,pitch:-.05,dist:2.8,fov:44,at:.35,roll:.07}],{yaw:1.02,pitch:.05,dist:2.7,fov:54,at:.62,roll:-.05},{dist:3.1}),
      fx:[...quake(1.1),spray(16,{along:[0,1,-.3],shape:'spark',speed:6,size:.06,life:.5})]}]},
  // Both feet leave the floor for it. The shock goes on through the mark and out the other side.
  tech_hammer:{family,tail:.58,beats:[
    {gap:.74,s:cut(-.05,-1.25,{wind:{...high,...tuck,y:2,ap:2.85},hit:{y:36,ay:27},out:slam}),wait:.12,strike:.12,stop:.19,shake:.09,
      knock:{push:0.3,pop:0.75,tilt:.4,span:.75},arc:{size:2.5,life:.5},go:{lift:[[-.42,0],[-.2,1.05,'out'],[-.13,1.05,'lin'],[0,0,'in']]},
      body:[[-.46,{y:30,lean:.4,bow:.2,ax:-20,ay:-4,az:16,ap:-.6,aw:-1.2}]],
      cam:film(.7,[-.2,{yaw:.95,pitch:-.26,dist:3,fov:52,at:.3,roll:.09}],{yaw:1.15,pitch:.03,dist:3.2,fov:62,at:.62,roll:-.05},{dist:3.7,pitch:.16}),
      fx:[[-.42,'dust',{on:'feet',size:1.5}],...quake(2.3),[.03,'ring',{on:'floor',flat:true,size:2.7,life:.5}],[.12,'dust',{on:'floor',z:1,size:1.7}],[.2,'dust',{on:'floor',z:1.9,size:2.1}],
        spray(24,{on:'floor',along:[0,1,0],speed:5.4})]}]},
  // A ladle of molten gold: scooped from the floor, poured across the mark and over her shoulder.
  arts_forge_3:{family,tail:.54,beats:[
    {gap:.62,s:cut(-.75,1.05,{wind:{y:36,ay:2,az:6,lean:.3,bow:.2,ap:-.7},hit:{y:14},out:{y:-1,bow:-.25,ax:26,ay:62,az:8,ap:1.75,aw:1.1,lean:-.08}}),wait:.16,strike:.13,stop:.12,shake:.035,
      knock:{push:0.34,pop:0.33,tilt:.3},arc:{size:2.2,life:.6,wide:1.1,color:gold},
      cam:film(.6,[-.18,{yaw:1.3,pitch:-.12,dist:2.6,fov:44,at:.3,roll:-.07}],{yaw:1.1,pitch:-.08,dist:2.9,fov:54,at:.55,roll:.06},{pitch:-.02}),
      fx:[[-.3,'scatter',{on:'tip',n:8,shape:'drop',color:gold,speed:1.6,rise:.6}],[-.14,'dust',{on:'tip',size:.8}],[0,'scatter',{on:'tip',n:26,shape:'drop',color:gold,second:0xff7a2c,along:[.5,1,.1],cone:.35,speed:5.4,size:.1,fall:7,life:1.1}],
        [.1,'scatter',{on:'tip',n:12,shape:'drop',color:gold,speed:2.4,size:.09,fall:7,life:.9}],[.2,'scatter',{on:'tip',n:8,shape:'drop',color:gold,speed:1.4,size:.08,fall:7,life:.8}]]}]},
  // Belly to the floor: a snap at the ankles, then the tail comes round.
  arts_forge_5:{family,tail:.5,beats:[
    {gap:.5,s:cut(-1.15,-.12,{wind:{y:38,lean:.42,ay:14,ap:-.45},hit:{y:40,lean:.46,ay:26,ap:-.2},out:{y:40,lean:.42,ay:16,ap:-.35}}),wait:.1,strike:.11,stop:.07,knock:{push:0.12,tilt:.2},arc:{size:1.9},
      cam:film(.5,[-.14,{yaw:1.25,pitch:-.12,dist:2.7,fov:46,at:.4,roll:.06}],{yaw:1.1,dist:2.7,fov:54,at:.55,pitch:-.04}),
      fx:[[0,'dust',{on:'feet',size:1.3}],[-.1,'dragon',{on:'floor',from:.12,to:.5,wide:1.25,tight:.85,laps:1.3,girth:.085,life:1.15,turn:2.6}]]},
    {gap:.45,s:cut(-1,.7,{wind:{y:42,lean:.4,ay:10,ap:-.5},hit:{y:26},out:{y:4,bow:-.16,ay:54,ap:1}}),wait:.02,strike:.12,stop:.14,shake:.05,knock:{push:0.54,pop:0.3,tilt:.4},arc:{size:2.3,life:.5},
      go:{turn:[[-.42,0],[-.08,tau,'io']],z:[[-.42,0],[-.2,-.35],[0,.12,'in']]},trace:[[-.36,.1]],
      cam:shot([-.2,{yaw:1.4,pitch:-.18,roll:-.07,dist:2.9}],[0,{yaw:1.15,pitch:-.1,dist:3.1,fov:58,at:.6,roll:.05},'in'],[.4,{roll:0,fov:46}]),
      fx:[...quake(1.2),spray(18,{along:[-.4,1,.4]})]}]},
  // The bellows: everything drawn back into her hips, then the whole furnace breathes out.
  arts_forge_7:{family,tail:.56,beats:[
    {gap:.66,s:thrust({lead:'l',wind:{y:34,z:-24,lean:.1,turn:-.95,ax:-27,ay:22,az:-20,ap:.04,ar:0,slide:-.2},hit:{y:27,z:20,turn:.5,ax:-6,ay:34,az:47,ar:0,slide:-.2},out:{z:24,slide:-.2}}),
      wait:.2,strike:.1,stop:.12,shake:.06,knock:{push:0.81,tilt:.42,span:.6},arc:null,go:{z:[[-.5,0],[-.12,-.35],[0,.16,'in'],[.3,.16]]},
      cam:film(.62,[-.12,{yaw:1.42,pitch:-.02,dist:2.7,fov:42,at:.25,roll:-.05}],{yaw:.82,pitch:.08,dist:3.1,fov:62,at:.7,roll:.03},{dist:3.4}),
      fx:[[-.42,'scatter',{on:'tip',n:12,speed:1.4,life:.4}],[0,'rush',{life:.35}],[.05,'burst',{z:.9,size:1.5,life:.4}],[.1,'burst',{z:1.9,size:2.3,life:.5}],[.04,'dust',{on:'floor',z:1,size:2}],[.1,'dust',{on:'floor',z:2.2,size:2.8}],[0,'ring',{size:1.3,face:0,away:3.4,life:.42}],[.06,'ring',{size:1.9,face:0,away:4.6,life:.45}],[.12,'ring',{size:2.6,face:0,away:5.6,life:.5}],
        [0,'scatter',{on:'all',n:46,along:[0,.12,1],cone:.42,speed:8.5,size:.2,life:1}],[.08,'scatter',{on:'tip',n:34,along:[0,.2,1],cone:.5,speed:7,size:.17,life:1}],[0,'dust',{on:'feet',size:1.6}]]}]},
  // She drags the head through the floor and tears the furnace door upward.
  arts_forge_8:{family,tail:.68,beats:[
    {gap:.66,s:cut(-.2,1.25,{wind:{y:38,lean:.42,bow:.2,ax:-20,ay:-3,az:0,ap:-.72,aw:-1.7},hit:{y:2,lean:0},out:{...split,y:-5,bow:-.3,ay:78,az:14,ap:1.7}}),wait:.05,strike:.12,stop:.14,shake:.05,
      knock:{push:0.1,pop:0.93,tilt:.42,span:.8},arc:{size:2.6,life:.55},go:{f:[[-.52,0],[-.02,1,'io']],lift:[[-.03,0],[.24,1.05,'out'],[.56,0,'in']],turn:[[.05,0],[.5,tau]]},
      cam:film(.6,[-.2,{yaw:1.2,pitch:.02,dist:2.8,fov:46,at:.25,roll:-.06,up:0}],{yaw:1.1,pitch:-.12,dist:3.5,fov:60,at:.5,roll:.07},{up:.3,dist:4.7,fov:50}),
      fx:[...[-.42,-.34,-.26,-.18,-.1].map(t=>[t,'scatter',{on:'tip',n:7,shape:'spark',along:[0,1,-1],speed:4,size:.055,life:.45}]),[-.3,'dust',{on:'tip',size:.8}],...quake(1.5),
        [.02,'pillar',{on:'floor',size:.55,high:3.6,life:.75}],spray(26,{on:'floor',along:[0,1,0],speed:6.5})]}]},
  // The anvil is rung, the hammer goes up white-hot, and what comes down with it is a dragon.
  arts_forge_9:{family,tail:.95,most:1.6,beats:[
    {mute:true,gap:.62,slow:[[-.42,-.12,.6]],body:[[-.4,{...high,ay:56,ap:1.75}],[-.16,{...high,ay:60,ap:1.95}],[0,{...planted,y:30,ay:22,az:40,ap:-.7,bow:.3,lean:.2}]],
      cam:shot([-.62,{w:0,yaw:1,pitch:.1,dist:3.2,fov:40,at:.2,roll:0,up:0}],[-.3,{w:1,yaw:1.4,pitch:-.12,dist:3.5,fov:46,at:.2,roll:.05,up:.5}],[0,{yaw:1.35,pitch:-.05,dist:2.9,fov:52,at:.25,roll:-.04,up:0},'in']),
      fx:[[-.5,'scatter',{on:'hero',n:18,speed:1.6,swirl:4,life:.7}],[-.24,'burst',{on:'tip',size:1.1,life:.4}],[0,'dust',{on:'tip',size:1.6}],[0,'crack',{on:'tip',size:1.1}],[0,'scatter',{on:'tip',n:16,shape:'spark',along:[0,1,0],speed:5,life:.5}],[0,'sound',ting]]},
    {gap:.42,s:tap,strike:.11,stop:.1,shake:.03,knock:{push:0.15,tilt:.3},cam:shot([-.12,{yaw:1.2,pitch:-.08,dist:2.8,at:.4}],[0,{yaw:1.1,dist:2.8,fov:56,at:.6,pitch:.02,roll:-.04},'in']),fx:[...quake(1.1),spray(12,{shape:'spark',along:[0,1,0]})]},
    {gap:.24,s:cut(.75,-1,{out:{y:22,ay:30,ap:.3}}),strike:.1,stop:.035,knock:{push:0.08,tilt:.2},cam:shot([0,{yaw:1.35,pitch:-.05,roll:.06,dist:2.9}])},
    {gap:.24,s:cut(-.8,-1,{out:{y:24,ay:26,ap:.1}}),strike:.1,stop:.035,knock:{push:0.08,tilt:.2},cam:shot([0,{yaw:1.1,pitch:.02,roll:-.06}]),fx:[spray(8,{shape:'spark',along:[0,1,0]})]},
    {gap:.36,s:tap,strike:.12,stop:.1,shake:.04,knock:{push:0.14,pop:0.24,tilt:.32},go:{turn:[[-.24,0],[-.06,tau]],lift:[[-.22,0],[-.11,.5,'out'],[0,0,'in']]},cam:shot([-.12,{yaw:1.3,pitch:-.14,dist:3}],[0,{yaw:1.15,pitch:.03,fov:60},'in']),fx:quake(1.4)},
    {gap:.26,s:cut(-1.15,.1),strike:.1,stop:.04,knock:{push:0.1,tilt:.2},cam:shot([0,{yaw:1.4,pitch:-.06,fov:54,roll:.05}])},
    {mute:true,gap:.56,s:cut(-.1,1.25,{wind:{y:40,bow:.3,lean:.4},hit:{y:0,lean:-.05,az:30,ay:46,ap:.7},out:{y:-4,bow:-.3,ay:84,az:12,ap:1.55}}),wait:.1,strike:.13,go:{lift:[[.1,0],[.44,2.45,'out']],turn:[[.08,0],[.42,-tau]]},
      body:[[.1,{...split,y:-2,ay:80,az:14,ap:1.5,bow:-.2,wy:70,spin:-tau*.7}],[.28,{...split,ay:78,az:14,ap:1.5,bow:-.25,wy:125,spin:-tau*2.2}],[.45,{...tuck,ay:80,az:8,ap:1.6,bow:-.2,wy:0,spin:-tau*3}],[.463,{...tuck,ay:80,az:8,ap:1.6,bow:-.2}]],
      cam:shot([-.15,{yaw:1.2,pitch:-.1,dist:2.7,fov:46,at:.3,roll:-.05}],[.12,{yaw:1.05,pitch:-.3,dist:3.2,fov:62,at:.25,up:.6,roll:.06},'out'],[.44,{yaw:.85,pitch:-.3,dist:3.7,fov:60,at:.2,up:.3,roll:.1}]),
      fx:[[0,'tap'],[0,'burst',{size:1.3}],[.02,'dust',{on:'feet',size:2}],[0,'scatter',{n:20,along:[0,1,0],speed:6}],[.1,'dragon',{on:'floor',z:-1.2,from:.2,to:3.7,wide:.95,tight:.45,laps:1.6,girth:.15,life:1.05}],[.45,'burst',{on:'tip',size:1.8,life:.45}],[.46,'ring',{on:'tip',size:1.4}]]},
    {gap:.98,s:cut(0,-1.25,{wind:{...high,...tuck,y:0,ay:64,ap:2.85,bow:-.34},hit:{y:36},out:slam}),wait:.12,strike:.12,stop:.2,shake:.12,knock:{push:1.01,pop:0.15,tilt:.6,hold:.25,span:1.1},arc:{size:3.2,life:.75,wide:.9},
      go:{lift:[[-.54,2.45],[-.2,2.6,'lin'],[0,0,'in']],flip:[[-.52,0],[-.16,tau]]},slow:[[-.3,-.13,.38],[.06,.3,.5]],
      cam:shot([-.36,{yaw:.8,pitch:-.26,dist:3.6,fov:58,at:.25,roll:.12,up:.15}],[-.13,{yaw:.95,pitch:-.2,at:.38,roll:.09}],[0,{yaw:1.1,pitch:.08,dist:3.4,fov:68,at:.65,roll:-.07,up:0},'in'],[.55,{dist:4.4,fov:52,pitch:.06,roll:0,at:.6,up:.5}]),
      fx:[[-.13,'scatter',{on:'tip',n:22,speed:2,life:.5}],...quake(3),[0,'rush',{life:.45}],[.02,'pillar',{on:'floor',size:.6,high:4.2,life:.6}],[.03,'ring',{on:'floor',flat:true,size:3.4,life:.6}],
        [.05,'dragon',{on:'floor',from:.15,to:3.2,wide:1.55,tight:.95,laps:1.75,girth:.22,life:1.8}],[.3,'scatter',{on:'floor',n:30,along:[0,1,0],cone:.8,speed:3,life:1.4}]]}]},
  // The glowing head goes into the trough and the whole room is steam.
  arts_forge_4:{family,gesture:true,tail:.46,beats:[{gap:.44,body:[[-.2,{...high,ay:58,ap:1.7}],[0,{...planted,y:38,ax:-16,ay:18,az:36,ap:-.7,bow:.25,lean:.25}]],cam:look(),
    fx:[[0,'dust',{on:'tip',size:1.8,color:steam,life:.8}],[0,'scatter',{on:'tip',n:22,shape:'drop',color:steam,along:[0,1,0],speed:3.4,fall:4}],[.08,'dust',{on:'feet',y:.4,size:2.2,color:steam,life:.7}],[.14,'dust',{on:'feet',y:.9,size:2,color:steam,life:.7}]]}]},
  arts_forge_6:{family,gesture:true,tail:.44,beats:[{gap:.44,body:[[-.22,{...high,turn:-.5,ap:1.9,solo:1,ax:-24,by:30,bx:24}],[0,{...planted,y:20,ay:26,az:38,ap:-.8,bow:.2}]],cam:look(.45),
    fx:[[0,'ring',{on:'floor',flat:true,size:1.9,color:frost,life:.6}],[0,'scatter',{on:'floor',n:26,shape:'flake',color:frost,along:[0,1,0],cone:.9,speed:2.6,size:.11,life:1}],[0,'dust',{on:'tip',size:1.1,color:frost}],[0,'sound',ting]]}]},

  // ================================================================ 暮钟
  // One clear note at arm's length. It pulls her all the way round and she lets it.
  arts_bells_1:{family,tail:.5,beats:[
    {gap:.54,s:level(-1.15,{wind:{y:3,lean:-.02,solo:1,ax:-46,ay:28,bx:22,by:44,bz:20},hit:{y:6,lean:.14,solo:1,az:50,bx:32,by:34,bz:-14},out:{y:2,lean:.04,solo:1,bx:38,by:44,bz:-10,ay:40}}),wait:.1,strike:.13,stop:.11,shake:.03,
      knock:{push:0.57,tilt:.3},arc:{size:1.35,life:.42},go:{turn:[[.05,0],[.44,tau,'out']]},trace:[[0,.3]],
      cam:film(.52,[-.14,{yaw:1.05,pitch:.02,dist:3,fov:42,at:.38,roll:.05}],{yaw:.95,pitch:.05,dist:2.9,fov:52,at:.55,roll:-.05},{dist:3.3}),
      fx:[[0,'ring',{size:1.2,face:0,away:2.6,life:.5}],[.09,'ring',{size:1.7,face:0,away:2.6,life:.5}],[0,'dust',{on:'feet',size:1}]]},
    {extra:true,gap:.52,s:level(1.15,{wind:{y:14}}),strike:.13,stop:.12,shake:.04,knock:{push:.6,tilt:.34},arc:{size:1.4,life:.42},go:{turn:[[-.46,0],[-.12,-tau]]},trace:[[-.36,-.1]],
      cam:shot([-.12,{yaw:1.25,pitch:-.03,dist:3.2,roll:-.05}],[0,{yaw:1.1,fov:56,dist:3,roll:.05},'in'],[.4,{roll:0,fov:46}]),fx:[[0,'ring',{size:1.6,face:0,away:3,life:.5}],[.09,'ring',{size:2.2,face:0,away:3,life:.5}]]}]},
  // A thrower's circle: two turns with the head flying, and a ripple from every pass.
  arts_bells_2:{family,tail:.52,beats:[
    {gap:.76,s:cut(-1.1,.02,{wind:flung,hit:{...flung,y:15,z:4,lean:-.02,az:46},out:{y:11,lean:.06,ax:18,ay:36,az:34,aw:.95,ap:.05}}),wait:.4,strike:.03,stop:.12,shake:.045,knock:{push:0.74,pop:0.12,tilt:.4},arc:{size:1.35,life:.45},
      go:{f:[[-.7,0],[-.05,1,'io']],turn:[[-.62,-1.7],[0,2*tau,'in'],[.4,2*tau+.5,'out']]},trace:[[-.5,.12]],
      cam:film(.7,[-.3,{yaw:1.1,pitch:.2,dist:3.3,fov:46,at:.35,roll:.05}],{yaw:1.2,pitch:.12,dist:3.2,fov:56,at:.5,roll:-.05},{dist:3.6,pitch:.2}),
      fx:[[-.3,'ring',{on:'feet',y:.7,flat:true,size:1.3,life:.4}],[-.12,'ring',{on:'feet',y:.8,flat:true,size:1.7,life:.45}],[0,'ring',{flat:true,size:2,life:.5}],[.1,'ring',{flat:true,size:2.9,life:.55}],[.2,'ring',{flat:true,size:3.7,life:.6}],[-.3,'dust',{on:'feet',size:1.5}],spray(14,{on:'all',flat:true,speed:5})]},
    {extra:true,gap:.58,s:cut(-.1,-1.25,{wind:high,hit:{y:32},out:slam}),wait:.06,strike:.13,stop:.16,shake:.07,knock:{push:.3,pop:.5,tilt:.4,span:.7},arc:{size:2.4,life:.5},go:{turn:[[-.48,0],[-.16,tau]],lift:[[-.34,0],[-.16,.5,'out'],[0,0,'in']]},trace:[[-.42,-.2]],
      cam:shot([-.16,{yaw:1.05,pitch:-.12,dist:3.4,fov:50,at:.4,up:.3,roll:-.06}],[0,{yaw:1.15,pitch:.06,fov:60,at:.6,up:0,roll:.05},'in'],[.4,{roll:0,fov:46,dist:3.8}]),
      fx:[...quake(1.8),[0,'ring',{on:'floor',flat:true,size:2,life:.5}],[.08,'ring',{on:'floor',flat:true,size:3,life:.55}],[.16,'ring',{on:'floor',flat:true,size:4,life:.6}]]}]},
  // She walks round the mark and closes the circle from the far shoulder.
  arts_bells_3:{family,tail:.5,beats:[
    {gap:.66,s:level(1.15,{wind:{y:18,bow:.05},out:{y:14,ay:44}}),wait:.1,strike:.13,stop:.12,shake:.04,knock:{push:0.47,tilt:.34},arc:{size:1.35,life:.42},
      go:{side:[[-.5,0],[-.1,-.95,'out'],[.18,-.95],[.46,0]],z:[[-.5,0],[-.1,.62,'out'],[.18,.62],[.46,0]],turn:[[-.5,0],[-.12,-.78],[.16,-.78],[.46,0]]},
      cam:film(.6,[-.14,{yaw:.75,pitch:.03,dist:3,fov:44,at:.45,roll:-.06}],{yaw:.55,pitch:.06,dist:3,fov:54,at:.6,roll:.05}),
      fx:[[-.4,'dust',{on:'feet',size:1.2}],[-.12,'ring',{z:-1.1,face:0,away:4.4,size:1.15,life:.42}],[-.12,'ring',{z:1.1,face:0,away:-4.4,size:1.15,life:.42}],[.08,'ring',{size:1.6,life:.4}],[.06,'burst',{size:1.1}]]},
    {extra:true,gap:.62,s:level(-1.15,{wind:{y:18},out:{y:14,ay:44}}),strike:.13,stop:.13,shake:.05,knock:{push:.5,tilt:.36},arc:{size:1.4,life:.42},
      go:{side:[[-.48,-.95],[-.1,.95,'io'],[.18,.95],[.46,0]],z:[[-.48,.62],[-.3,.1],[-.1,.62,'out'],[.18,.62],[.46,0]],turn:[[-.48,-.78],[-.12,.78],[.16,.78],[.46,0]]},
      cam:shot([-.14,{yaw:1.05,pitch:0,dist:3.2,at:.5,roll:.06}],[0,{yaw:1.2,fov:56,roll:-.05},'in'],[.4,{roll:0,yaw:1.05}]),
      fx:[[-.12,'ring',{z:-1.1,face:0,away:4.4,size:1.35,life:.42}],[-.12,'ring',{z:1.1,face:0,away:-4.4,size:1.35,life:.42}],[.08,'ring',{size:2.1,life:.45}],[.06,'burst',{size:1.3}]]}]},
  // Two hands on the keys. The second chord stands up behind the mark in pipes of light.
  arts_bells_5:{family,tail:.56,beats:[
    {gap:.54,s:cut(1.05,.3,{wind:{y:22}}),wait:.1,strike:.13,stop:.08,knock:{push:0.14,tilt:.24},arc:{size:1.6},
      cam:film(.52,[-.14,{yaw:1.2,pitch:-.02,dist:2.9,fov:44,at:.4,roll:-.05}],{yaw:1.1,dist:2.9,fov:52,at:.55,pitch:0}),fx:[[0,'ring',{size:1.2,face:0,away:2,life:.4}]]},
    {gap:.46,s:cut(-.55,1.2,{wind:{y:34,lean:.3},out:{y:-3,ay:72,ap:1.5,bow:-.26,ry:0}}),wait:.06,strike:.14,stop:.14,shake:.05,knock:{push:0.41,pop:0.45,tilt:.36},arc:{size:2.5,life:.55},
      cam:shot([-.16,{yaw:1.05,pitch:-.16,dist:2.8,roll:.06}],[0,{yaw:.8,pitch:-.12,dist:3.2,fov:60,at:.6,roll:-.04,up:.25},'in'],[.42,{roll:0,fov:50,dist:3.6}]),
      fx:[[0,'pillar',{on:'floor',x:-.75,z:.7,size:.17,high:2.9,life:.8}],[.05,'pillar',{on:'floor',x:0,z:.9,size:.2,high:4.2,life:.8}],[.1,'pillar',{on:'floor',x:.75,z:.7,size:.17,high:3.5,life:.8}],...quake(1),[.02,'ring',{size:1.8,life:.45}]]},
    {extra:true,gap:.42,s:level(-1.15),strike:.13,stop:.07,knock:{push:.12,tilt:.24},arc:{size:1.35},cam:shot([0,{yaw:1.25,roll:.05}]),fx:[[0,'ring',{size:1.5,face:0,away:2,life:.4}]]},
    {extra:true,gap:.44,s:tap,strike:.13,stop:.1,shake:.04,knock:{push:.1,pop:.2,tilt:.3},arc:{size:2.1},cam:shot([-.12,{up:.25,yaw:1.15}],[0,{up:0,roll:-.05,pitch:.03},'in']),fx:[...quake(1.1),[0,'ring',{on:'floor',flat:true,size:2}]]}]},
  // A waltz with a mountain: aside, across, and down on three.
  arts_bells_6:{family,tail:.6,most:1.35,beats:[
    {gap:.54,s:level(-1.15),wait:.1,strike:.13,stop:.07,knock:{push:0.12,tilt:.22},arc:{size:1.3},go:{side:[[-.4,0],[0,-.32],[.3,-.32]]},
      cam:film(.5,[-.14,{yaw:1.15,pitch:.03,dist:3.1,fov:44,at:.4,roll:.05}],{yaw:1.05,dist:3,fov:50,at:.5,roll:-.04}),fx:[[0,'ring',{size:1.1,face:0,away:2,life:.4}],[0,'dust',{on:'feet',size:1}]]},
    {gap:.42,s:level(1.15,{wind:{y:14}}),strike:.14,stop:.08,knock:{push:0.12,tilt:.24},arc:{size:1.35},go:{side:[[-.36,-.32],[0,.32],[.25,.32]]},
      cam:shot([0,{yaw:1.3,roll:.05,dist:3}]),fx:[[0,'ring',{size:1.4,face:0,away:2,life:.4}],[0,'dust',{on:'feet',size:1}]]},
    {gap:.64,s:cut(-.1,-1.25,{wind:{...high,y:-3},hit:{y:36,ay:27},out:slam}),wait:.12,strike:.13,stop:.18,shake:.085,knock:{push:0.41,pop:0.52,tilt:.42,span:.7},arc:{size:2.6,life:.55},
      go:{side:[[-.6,.32],[-.2,0]],turn:[[-.58,0],[-.2,tau]],lift:[[-.34,0],[-.17,.55,'out'],[0,0,'in']]},trace:[[-.5,-.2]],
      cam:shot([-.18,{yaw:1,pitch:-.16,dist:3.4,fov:52,at:.35,roll:-.08,up:.35}],[0,{yaw:1.15,pitch:.06,dist:3.3,fov:62,at:.6,roll:.05,up:0},'in'],[.45,{roll:0,fov:46,dist:3.7}]),
      fx:[...quake(2),[0,'ring',{on:'floor',flat:true,size:1.9,life:.5}],[.08,'ring',{on:'floor',flat:true,size:2.8,life:.55}],[.16,'ring',{on:'floor',flat:true,size:3.6,life:.6}],toll(0,{size:2.5,life:.8})]},
    {extra:true,gap:.5,s:tap,strike:.13,stop:.1,shake:.04,knock:{push:.1,pop:.2,tilt:.3},arc:{size:2.1},cam:shot([-.12,{up:.25,yaw:1.1}],[0,{up:0,roll:-.05,pitch:.03},'in']),fx:[...quake(1.2),[0,'ring',{on:'floor',flat:true,size:2}]]},
    {extra:true,gap:.46,s:level(-1.15,{wind:{y:18}}),strike:.13,stop:.06,knock:{push:.12,tilt:.22},arc:{size:1.35},go:{turn:[[-.3,0],[-.08,tau]]},trace:[[-.24,-.1]],cam:shot([0,{yaw:1.3,roll:.05}]),fx:[[0,'ring',{size:1.4,face:0,away:2,life:.4}]]},
    {extra:true,gap:.42,s:cut(.9,.8,{out:{y:8}}),strike:.13,stop:.07,knock:{push:.1,pop:.15,tilt:.24},arc:{size:1.8},cam:shot([0,{yaw:1.1,roll:-.05}]),fx:[[0,'ring',{size:1.7,face:0,away:2,life:.4}]]}]},
  // Drawn back until her back is all the mark can see, then one swing for the whole choir.
  arts_bells_8:{family,tail:.6,beats:[
    {gap:.78,s:cut(-.6,1.2,{wind:{y:30,lean:.26,ax:-26,ay:6,ap:-.6,aw:-1.5},hit:{y:15},out:{y:-3,turn:1.25,coil:.75,bow:-.24,lean:-.12,ax:22,ay:66,az:-2,ap:1.9,aw:1.5,rp:.9,rz:-14,lz:20,lp:0}}),wait:.01,strike:.1,stop:.18,shake:.07,
      knock:{push:1.28,pop:0.83,tilt:.6,span:.95},arc:{size:2.9,life:.65,wide:1.1},go:{z:[[-.6,0],[-.24,-.25],[0,.1,'in'],[.4,.1]]},trace:[[-.2,.16]],
      body:[[-.44,{...high,y:8,turn:-1.15,coil:-.7,ax:-26,ay:58,az:-8,ap:2.1,aw:-.95}],[-.17,{...high,y:12,turn:-1.3,coil:-.8,ax:-28,ay:61,az:-10,ap:2.25,aw:-1.05}]],slow:[[-.36,-.18,.6]],
      cam:film(.74,[-.22,{yaw:1.55,pitch:-.12,dist:2.7,fov:40,at:.18,roll:-.07}],{yaw:.95,pitch:-.08,dist:3.2,fov:62,at:.6,roll:.07},{dist:3.9,up:.15}),
      fx:[[-.4,'ring',{on:'tip',size:.8,life:.4}],[-.2,'burst',{on:'tip',size:.9}],toll(0,{size:3.1,swing:.24,life:.76,z:.3}),...quake(1.4),[0,'ring',{size:1.8,face:0,away:3,life:.5}],[.1,'ring',{size:2.7,face:0,away:4,life:.55}],spray(24,{along:[-.2,.8,1],speed:7})]},
    {extra:true,gap:.6,s:level(1.15,{wind:{y:20,turn:.95}}),wait:.1,strike:.13,stop:.18,shake:.07,knock:{push:1.1,pop:.4,tilt:.5,span:.9},arc:{size:1.7,life:.5},go:{turn:[[-.5,0],[-.18,-tau]]},trace:[[-.5,-.2]],
      cam:shot([-.2,{yaw:1.3,pitch:-.06,dist:3.6,fov:48,at:.45,roll:-.05}],[0,{yaw:1.15,dist:3.6,fov:62,at:.6,roll:.05},'in'],[.4,{roll:0,fov:48,dist:4}]),
      fx:[toll(0,{size:3.1,swing:-.26,life:.9,z:.3}),[0,'ring',{size:2.2,face:0,away:3.4,life:.5}],[.1,'ring',{size:3,face:0,away:4,life:.55}],[0,'ring',{on:'floor',flat:true,size:3.4,life:.6}]]}]},
  // A bell comes down over the mark. It is rung once, twice, and the third time there is only silence.
  arts_bells_9:{family,tail:1.05,most:1.6,beats:[
    {mute:true,gap:.66,body:[[-.3,{...planted,ay:47,az:26,ap:1.45,nod:-.12}],[0,{...planted,ay:56,az:24,ap:1.5,bow:-.12,nod:-.2}]],slow:[[-.3,-.05,.65]],
      cam:shot([-.66,{w:0,yaw:.6,pitch:.1,dist:3.6,fov:42,at:.3,roll:0,up:0}],[-.2,{w:1,yaw:.5,pitch:-.16,dist:4.1,fov:54,at:.45,up:.7}],[0,{yaw:.55,pitch:-.14}]),
      fx:[[-.5,'bell',{on:'floor',size:3,drop:2.6,fall:.42,life:1.5}],[-.08,'dust',{on:'floor',size:2.6}],[-.08,'ring',{on:'floor',flat:true,size:2}]]},
    {gap:.5,s:level(-1.15,{wind:{y:14}}),wait:.1,strike:.14,stop:.12,shake:.05,knock:{push:0.1,tilt:.26},arc:{size:1.5,life:.45},go:{f:[[-.44,0],[-.02,1,'io']]},
      cam:shot([-.14,{yaw:1.1,pitch:-.04,dist:3.1,fov:46,at:.4,up:.1,roll:.05}],[0,{yaw:1,pitch:0,dist:3.3,fov:56,at:.55,up:.2,roll:-.05},'in']),fx:[toll(0,{size:3,swing:.12,life:1}),[0,'ring',{size:1.6,face:0,away:2.4}],[.05,'ring',{on:'floor',flat:true,size:2.6,life:.55}]]},
    {gap:.64,s:level(1.15,{wind:{y:18}}),wait:.06,strike:.14,stop:.13,shake:.06,knock:{push:0.1,tilt:.28},arc:{size:1.5,life:.45},go:{turn:[[-.44,0],[-.16,-tau]]},trace:[[-.36,-.18]],
      cam:shot([-.2,{yaw:1.35,dist:3.2,roll:-.05}],[0,{yaw:1.2,pitch:-.03,fov:58,roll:.05},'in']),fx:[toll(0,{size:3,swing:-.16,life:1.05}),[0,'ring',{size:2,face:0,away:2.4}],[.05,'ring',{on:'floor',flat:true,size:3,life:.6}]]},
    {gap:1.32,s:cut(-1.15,.03,{wind:{...flung,ax:-40,aw:-1.2,ay:36,y:16},hit:{...flung,y:20,lean:.02,az:46},out:{y:13,turn:.9,coil:.6,ax:30,ay:38,az:16,aw:1.9,lean:.1,rz:30,lz:-30}}),wait:.4,strike:.05,stop:.2,shake:.12,
      body:[[-.82,{...low,z:-12}],[-.56,{...low,z:-15,turn:-1.2,ay:4}]],
      knock:{push:1.55,pop:0.38,tilt:.6,hold:.2,span:1.1},arc:{size:1.8,life:.6},slow:[[-.72,-.5,.55],[-.13,-.03,.35],[.05,.4,.45]],
      go:{z:[[-1.18,0],[-.78,-1.15,'out'],[-.5,-1.15],[-.02,.05,'io'],[.7,.05]],turn:[[-.52,0],[0,2*tau,'in']]},trace:[[-.46,.2]],
      cam:shot([-.7,{yaw:.85,pitch:-.14,dist:3.3,fov:46,at:.3,up:.2,roll:.06}],[-.12,{yaw:1.25,pitch:-.04,dist:3.4,fov:54,at:.45,up:.2,roll:.03}],[0,{yaw:1.05,pitch:.02,dist:3.8,fov:68,at:.55,roll:-.07},'in'],[.7,{yaw:.9,pitch:.16,dist:4.3,fov:46,roll:0,up:.1}]),
      fx:[[-1.12,'dust',{on:'feet',size:1.5}],[-.74,'bell',{on:'all',floor:true,size:3,life:.78,swing:.03,firm:true}],[-.3,'dust',{on:'feet',size:1.8}],...shatter,[0,'rush',{life:.5}],...quake(2.4),
        [0,'ring',{size:2,face:0,away:3}],[.05,'ring',{on:'floor',flat:true,size:3,life:.7}],[.16,'ring',{on:'floor',flat:true,size:4.4,life:.8}],[.27,'ring',{on:'floor',flat:true,size:6,life:.9}],[.12,'ring',{flat:true,size:3.6,life:.7}],[0,'scatter',{on:'all',landed:true,n:40,speed:7,life:1.2,size:.08}]]},
    {extra:true,gap:.5,s:tap,strike:.13,stop:.1,shake:.05,knock:{push:.05,pop:.2,tilt:.28},arc:{size:2.2},cam:shot([-.12,{up:.4,yaw:1.1}],[0,{up:.2,roll:-.05,pitch:.03},'in']),fx:[toll(0,{size:3,swing:.1,life:1}),...quake(1.3)]},
    {extra:true,gap:.46,s:level(-1.15,{wind:{y:18}}),strike:.13,stop:.07,knock:{push:.08,tilt:.24},arc:{size:1.5},go:{turn:[[-.3,0],[-.08,tau]]},trace:[[-.24,-.1]],cam:shot([0,{yaw:1.35,roll:.05}]),fx:[toll(0,{size:3,swing:.18,life:1}),[0,'ring',{size:1.8,face:0,away:2.4}]]},
    {extra:true,gap:.44,s:cut(.9,.8,{out:{y:8}}),strike:.13,stop:.07,knock:{push:.08,pop:.15,tilt:.24},arc:{size:1.8},cam:shot([0,{yaw:1.1,roll:-.05}]),fx:[toll(0,{size:3,swing:-.18,life:1.4}),[0,'ring',{size:2,face:0,away:2.4}]]}]},
  // The palm laid on the head. The note stops, and stands round her like a wall.
  arts_bells_4:{family,gesture:true,tail:.46,beats:[{gap:.4,body:[[-.14,{...planted,ay:30,az:24,ap:1.25,solo:1,bx:34,by:40,bz:16}],[0,{...planted,y:9,ay:26,az:22,ap:1.4,solo:1,bx:4,by:62,bz:30,bp:1.2,bw:-1.2,bow:.06}]],cam:look(.15,{dist:4.4,up:.3}),
    fx:[[0,'bell',{on:'feet',size:2.5,life:1,swing:.05}],[0,'ring',{on:'feet',flat:true,size:1.6}]]}]},
  arts_bells_7:{family,gesture:true,tail:.46,beats:[{gap:.46,body:[[-.3,{...high,y:6,solo:1,ax:-26,ay:46,az:28,ap:1.2,spin:0}],[-.08,{y:8,turn:-.2,solo:1,ax:-24,ay:44,az:30,ap:1.2,aw:0,spin:tau}],[-.066,{y:8,turn:-.2,solo:1,ax:-24,ay:44,az:30,ap:1.2,aw:0}],[0,{...planted,y:14,ax:-14,ay:22,ap:-.85,bow:.16}]],cam:look(.5),
    fx:[[0,'ring',{on:'tip',size:1.1,face:0,away:6,life:.4}],[.14,'ring',{size:1.5,life:.5}],[.14,'crack',{on:'floor',size:1.3}],[.14,'burst',{size:.9}],[0,'dust',{on:'tip',size:1}],[0,'sound',ting]]}]},

  // ================================================================ 晶脉
  // On one knee, hooking the first green point out of the rock.
  arts_geode_1:{family,tail:.48,beats:[
    {gap:.54,s:cut(.85,.8,{lead:'l',wind:{y:42,lean:.34,bow:.18,ay:4,ax:20,ap:-.6},hit:{y:34,lean:.26,ay:32},out:{y:22,ay:48,ap:.7,lean:.08}}),wait:.12,strike:.13,stop:.12,shake:.04,knock:{push:0.18,pop:0.27,tilt:.32},arc:{size:1.9,life:.42},
      cam:film(.52,[-.15,{yaw:1.05,pitch:-.13,dist:2.5,fov:42,at:.32,roll:-.06}],{yaw:1.1,pitch:-.03,dist:3.1,fov:54,at:.55,roll:.05,up:.15}),
      fx:[[-.16,'dust',{on:'tip',size:.7}],spike(0,.1,.25,1.15),spike(.05,-.35,.1,.65),[0,'dust',{on:'floor',size:1.3}]]}]},
  // A furrow through the floor, and two crystals clap shut on whoever stands at its end.
  arts_geode_2:{family,tail:.52,beats:[
    {gap:.6,s:cut(.2,1.25,{lead:'l',wind:{y:40,z:-14,lean:.44,bow:.24,ax:-8,ay:-4,az:4,ap:-.75,aw:-.9},hit:{y:16,lean:.12},out:{y:2,ay:72,az:12,ap:1.75,bow:-.22,lean:-.1}}),wait:.1,strike:.14,stop:.13,shake:.045,knock:{push:0.08,pop:0.45,tilt:.3},arc:{size:2.3,life:.45},
      cam:film(.58,[-.16,{yaw:.95,pitch:-.08,dist:2.8,fov:44,at:.4,roll:.05}],{yaw:.7,pitch:-.05,dist:3,fov:56,at:.6,roll:-.04},{pitch:.05}),
      fx:[[-.16,'scatter',{on:'tip',n:8,along:[0,1,0]}],spike(-.1,0,-1,.35),spike(-.06,.08,-.72,.5),spike(-.02,-.05,-.44,.65),spike(.02,-.75,.05,1.55,{lean:.5,turn:PI/2}),spike(.02,.75,.05,1.55,{lean:.5,turn:-PI/2}),...quake(1.2)]}]},
  // Found the grain, one blow along it. The halves fall open; the head has to be kicked free.
  arts_geode_3:{family,tail:.6,beats:[
    {gap:.6,s:cut(.7,-1.1,{wind:{y:-2,bow:-.2,ax:12,ay:60,ap:2.65,aw:.9},hit:{y:28},out:{y:36,ay:8,az:40,ap:-.5,bow:.32,lean:.4}}),wait:.17,strike:.12,stop:.15,shake:.055,knock:{push:0.41,tilt:.42},arc:{size:2.4,life:.5},
      cam:film(.58,[-.18,{yaw:1.35,pitch:-.18,dist:2.7,fov:44,at:.3,roll:-.08}],{yaw:1.05,pitch:.05,dist:2.9,fov:58,at:.6,roll:.06}),
      body:[[.3,{y:34,lean:.12,bow:.1,ay:12,az:38,ap:-.45,z:-6,rz:26,ry:8,rp:-.3},'out']],
      fx:[...quake(1.5),spike(0,-.1,.42,1.7,{lean:.5,turn:0}),spike(0,.05,-.3,1.15,{lean:.62,turn:PI}),spray(18,{along:[0,1,.2]})]}]},
  // Struck far short of the mark. The vein runs, and she vaults after it on the haft.
  arts_geode_5:{family,tail:.52,beats:[
    {mute:true,gap:.36,s:cut(0,-1.25,{wind:{...high},hit:{y:34,ay:20,az:44,ap:-.35},out:{y:36,ay:14,az:44,ap:-.55}}),wait:.06,strike:.12,arc:null,go:{f:[[0,0],[.05,0]],z:[[-.34,0],[-.12,-.75,'out'],[.05,-.75]]},
      cam:shot([-.34,{yaw:.8,pitch:.05,dist:3.2,fov:44,at:.3,roll:0,up:0}],[0,{w:1,yaw:1.05,pitch:-.08,dist:3.1,fov:52,at:.3,roll:.05},'in']),
      fx:[[0,'crack',{on:'tip',size:1.2}],[0,'dust',{on:'tip',size:1.3}],[0,'shake',{size:.04}],spike(.08,.06,-1.5,.45),spike(.14,-.1,-1.15,.6),spike(.2,.1,-.8,.75),spike(.26,-.08,-.45,.95)]},
    {gap:.5,s:cut(-.05,-1.25,{wind:{...high,...split,y:0,ap:2.2},hit:{y:33},out:slam}),wait:.04,strike:.12,stop:.17,shake:.08,knock:{push:0.41,pop:0.63,tilt:.4,span:.7},arc:{size:2.5,life:.5},
      go:{f:[[-.42,0],[-.05,1,'io']],lift:[[-.44,0],[-.2,1.25,'out'],[-.13,1.2,'lin'],[0,0,'in']],z:[[-.44,-.75],[-.04,0]]},
      body:[[-.32,{...split,y:-4,lean:.5,bow:.1,ax:-4,ay:22,az:38,ap:-1.2,aw:0}]],
      cam:shot([-.16,{yaw:1.1,pitch:-.2,dist:3.1,fov:54,at:.4,roll:-.08}],[0,{yaw:1.15,pitch:.05,dist:3.2,fov:62,at:.6,roll:.05},'in'],[.42,{roll:0,fov:46,dist:3.6}]),
      fx:[...quake(1.9),spike(0,.05,.1,1.9,{life:1.05}),spike(.05,-.5,.35,1.2),spike(.07,.5,.3,1.3),spray(20,{along:[0,1,0]})]}]},
  // High enough to look down on them, once round, and the ceiling comes with her.
  arts_geode_7:{family,tail:.56,beats:[
    {gap:.72,s:cut(-.95,-.85,{wind:{...tuck,y:4,ay:60,lean:.1},hit:{y:34},out:{y:40,ay:12,ap:-.4,lean:.36}}),wait:.02,strike:.13,stop:.14,shake:.06,knock:{push:0.47,tilt:.42},arc:{size:2.6,life:.5,wide:1.1},
      go:{lift:[[-.52,0],[-.26,1.3,'out'],[-.12,1.15,'in'],[0,0,'in']],turn:[[-.5,0],[-.08,tau]],roll:[[-.5,0],[-.26,.4],[-.05,0]]},trace:[[-.36,.1]],
      cam:film(.66,[-.26,{yaw:1.05,pitch:-.24,dist:3.1,fov:54,at:.35,roll:-.07}],{yaw:.9,pitch:.1,dist:3.3,fov:60,at:.55,roll:.05},{dist:3.8}),
      fx:[[-.52,'dust',{on:'feet',size:1.4}],[-.2,'scatter',{on:'all',y:1.9,n:26,from:.8,along:[0,-1,0],cone:.35,speed:6,size:.15,fall:9,life:.8}],...quake(1.6),[0,'crystal',{on:'all',floor:true,size:1.1,life:.95}],spike(.04,-.55,.2,.8),spike(.06,.5,.3,.9)]}]},
  // Heels over head, and the mountain is thrown back up at them.
  arts_geode_8:{family,tail:.64,beats:[
    {gap:.76,s:cut(.05,-1.25,{wind:{...high,...tuck,y:0,ap:2.85},hit:{y:36},out:slam}),wait:.05,strike:.12,stop:.19,shake:.1,knock:{push:0.15,pop:1.08,tilt:.5,span:.85},arc:{size:2.8,life:.55},
      go:{lift:[[-.52,0],[-.24,1.45,'out'],[-.12,1.35,'lin'],[0,0,'in']],flip:[[-.5,0],[-.1,tau]]},
      cam:film(.7,[-.24,{yaw:1.2,pitch:-.24,dist:3.1,fov:54,at:.3,roll:.08}],{yaw:1.1,pitch:.02,dist:3.7,fov:64,at:.5,roll:-.06},{dist:5.4,up:.75,fov:52}),
      fx:[[-.52,'dust',{on:'feet',size:1.6}],...quake(2.4),spike(0,0,.05,2.1,{life:1.1,wide:1.3}),spike(.03,-.6,.1,1.6),spike(.03,.6,.3,1.15),spike(.07,-1.1,.35,1.1),spike(.07,1.1,.5,.9),[0,'ring',{on:'floor',flat:true,size:2.6}],spray(30,{on:'floor',along:[0,1,0],speed:7})]}]},
  // Every blow raises a point. When the ring is whole she brings the last one down in the middle of it.
  arts_geode_9:{family,tail:1,most:1.5,beats:[
    {gap:.62,s:cut(.85,.8,{wind:{y:42,lean:.36,ay:4,ap:-.6},hit:{y:32}}),wait:.16,strike:.13,stop:.1,shake:.04,knock:{push:0.08,tilt:.26},arc:{size:2.2},
      cam:film(.6,[-.18,{yaw:1.35,pitch:-.14,dist:2.6,fov:44,at:.3,roll:-.06}],{yaw:1.15,pitch:-.05,dist:2.9,fov:54,at:.55,roll:.05}),fx:[spike(0,.4,.35,1),[0,'dust',{on:'floor',size:1.4}]]},
    {gap:.26,s:cut(-1.1,-.3,{wind:{y:26},hit:{y:30}}),strike:.1,stop:.04,knock:{push:0.06,tilt:.2},cam:shot([0,{yaw:1.3,roll:-.05,dist:2.9}]),fx:[spike(0,-.5,.2,.9)]},
    {gap:.26,s:cut(.9,-.9,{out:{y:26}}),strike:.1,stop:.04,knock:{push:0.06,tilt:.2},cam:shot([0,{yaw:1.1,roll:.05,pitch:-.08}]),fx:[spike(0,.55,-.1,.8)]},
    {gap:.38,s:cut(-.05,-1.25,{wind:{...high},out:{y:36,ay:18}}),strike:.12,stop:.1,shake:.04,knock:{push:0.05,pop:0.3,tilt:.3},go:{turn:[[-.26,0],[-.07,-tau]]},cam:shot([-.12,{yaw:1.25,pitch:-.12}],[0,{yaw:1.05,pitch:.03,fov:58},'in']),fx:[...quake(1.4),spike(0,-.2,.5,1.3)]},
    {gap:.28,s:cut(-.35,1.2,{wind:{y:36},out:{y:8,ay:60}}),strike:.11,stop:.05,knock:{push:0.05,pop:0.3,tilt:.24},cam:shot([0,{yaw:1.3,pitch:-.12,roll:.06}]),fx:[spike(0,.15,.3,1.1)]},
    {mute:true,gap:.66,s:cut(-.05,-1.25,{wind:{...high,y:-2},hit:{y:34,ay:20,az:42,ap:-.3},out:slam}),wait:.18,strike:.12,stop:.1,go:{z:[[-.5,0],[-.16,-.45,'out'],[.2,-.45]]},
      cam:shot([-.16,{w:1,yaw:1.25,pitch:-.14,dist:3.5,fov:48,at:.3,roll:.06,up:.3}],[0,{up:0,yaw:.85,pitch:.12,dist:3.6,fov:60,at:.6,roll:-.04},'in'],[.3,{yaw:.6,pitch:.2}]),
      fx:[[0,'tap'],[0,'crack',{on:'floor',size:2.4,life:1.6}],[0,'dust',{on:'floor',size:2.4}],[0,'shake',{size:.06}],...ring(8,1.02,1.2,{step:.035,life:1.9,lean:-.16})]},
    {gap:1.14,s:cut(.02,-1.25,{wind:{...high,...tuck,y:0,ay:64,ap:2.85,bow:-.34},hit:{y:36},out:slam}),wait:.2,strike:.12,stop:.2,shake:.13,knock:{push:0.61,pop:0.83,tilt:.6,hold:.2,span:1.1},arc:{size:3.2,life:.75,wide:.9},
      go:{z:[[-.8,-.45],[-.5,-.2],[0,0]],lift:[[-.78,0],[-.4,2.3,'out'],[-.16,2.35,'lin'],[0,0,'in']],flip:[[-.74,0],[-.36,-tau]]},slow:[[-.36,-.13,.4],[.05,.3,.5]],
      body:[[-.82,{y:42,lean:.3,bow:.3,ax:-8,ay:4,az:36,ap:-.7,aw:-.2}],[-.62,{...split,ay:50,az:30,ap:.4,aw:-.3}]],
      cam:shot([-.4,{yaw:.8,pitch:-.2,dist:3.9,fov:58,at:.3,roll:.11,up:.2}],[-.13,{yaw:.9,pitch:-.16,at:.4,roll:.08}],[0,{yaw:1,pitch:.12,dist:3.5,fov:68,at:.65,roll:-.07,up:0},'in'],[.6,{dist:4.2,fov:48,pitch:.18,roll:0,at:.55}]),
      fx:[[-.8,'dust',{on:'feet',size:1.8}],[-.3,'burst',{on:'tip',size:1.6,life:.4}],...quake(3),[0,'rush',{life:.45}],[.02,'pillar',{on:'floor',size:.75,high:4.4,life:.8}],[.03,'ring',{on:'floor',flat:true,size:3.4,life:.6}],
        ...ring(5,.55,1.65,{life:1.35,lean:.42}),[0,'scatter',{on:'floor',y:.6,n:60,along:[0,1,0],cone:1.1,speed:8,size:.16,life:1.4}]]}]},
  // Three slabs stand up where the head comes down.
  arts_geode_4:{family,gesture:true,tail:.46,beats:[{gap:.42,body:[[-.18,{...high,ap:1.9}],[0,{...planted,y:32,ay:20,az:40,ap:-.6,bow:.28,lean:.22}]],cam:look(.3),
    fx:[[0,'dust',{on:'feet',z:.9,size:1.7}],[0,'crack',{on:'feet',z:.9,size:1.3}],...[[-.75,.75,1.2],[-.25,1.05,1.55],[.3,1.05,1.45],[.8,.75,1.15]].map(([x,z,size],i)=>[i*.03,'crystal',{on:'feet',x,z,size,life:1,turn:i*2}])]}]},
  arts_geode_6:{family,gesture:true,tail:.46,beats:[{gap:.42,body:[[-.18,{y:30,lean:.3,bow:.2,ax:-20,ay:6,az:26,ap:-.6,aw:-.5}],[0,{...planted,y:3,ay:40,az:22,ap:2.2,aw:-.3,solo:1,bx:14,by:54,bz:40,bp:1.4,bw:-.4,nod:-.05}]],cam:look(),
    fx:[[-.12,'crystal',{on:'feet',x:-.5,z:.5,size:.95,life:.9,color:0xd6fff0}],[-.06,'crystal',{on:'feet',x:.55,z:.45,size:.8,life:.9,color:0xd6fff0}],[0,'scatter',{on:'hero',y:1.4,z:.4,n:16,shape:'star',color:0xd6fff0,speed:1.4,life:.8}]]}]},

  // ================================================================ every other hammer
  // A hammer made of light is thrown first and caught on the way back down.
  arts_prism_6:{family,tail:.5,beats:[
    {mute:true,gap:.42,s:cut(-.3,-1.2,{wind:{...high,solo:1,bx:18,by:44,bz:36},hit:{y:16,ay:44,az:40,ap:.4,solo:1,wz:50,wy:-4,spin:-tau},out:{y:14,ay:48,az:36,ap:.6,solo:1,wz:30,wy:105,spin:-tau*1.8}}),wait:.08,strike:.13,arc:null,go:{f:[[0,0],[0,0]]},
      cam:shot([-.4,{w:0,yaw:.7,pitch:.1,dist:3.5,fov:44,at:.4,roll:0,up:0}],[0,{w:1,yaw:1.2,pitch:-.04,dist:3.4,fov:54,at:.5,roll:.04},'in']),fx:[[0,'burst',{on:'tip',size:.8}],[-.13,'ring',{on:'tip',size:.8,life:.3}]]},
    {gap:.5,s:cut(-.25,-1.2,{wind:{...high,...tuck,y:2},hit:{y:32},out:{y:40,ay:12,ap:-.4,bow:.35}}),wait:.03,strike:.12,stop:.15,shake:.06,knock:{push:0.54,tilt:.45},arc:{size:2.5,life:.5},
      go:{f:[[-.46,0],[-.1,1,'io']],lift:[[-.4,0],[-.18,1.05,'out'],[-.13,1,'lin'],[0,0,'in']]},
      body:[[-.2,{...split,ay:76,az:14,ap:1.5,bow:-.2,wy:0,wz:0,spin:-tau*3}],[-.187,{...split,ay:76,az:14,ap:1.5,bow:-.2}]],
      cam:shot([-.17,{yaw:1.05,pitch:-.2,dist:3,fov:54,at:.35,up:.2,roll:-.06}],[0,{yaw:1.1,pitch:.04,dist:3.1,fov:60,at:.6,up:0,roll:.05},'in'],[.4,{roll:0,fov:46}]),
      fx:[[-.18,'burst',{on:'tip',size:1}],...quake(1.5),spray(22,{along:[0,1,0],speed:5.5})]}]},
  // The head swings up, over, and rings the floor once.
  'aid.hammer':{family,gesture:true,tail:.42,beats:[{gap:.42,body:[[-.2,{...high,y:3,solo:1,ax:-20,ay:58,ap:1.5,bx:24,by:30,bz:18}],[0,{...planted,y:16,ay:26,az:38,ap:-.85,bow:.16}]],cam:look(),
    fx:[[0,'ring',{on:'feet',flat:true,size:1.7,life:.5}],[0,'dust',{on:'tip',size:1.1}],[0,'scatter',{on:'hero',n:14,along:[0,1,0],cone:.8,speed:2}]]}]},
  // It drops out of the dark. She takes it one-handed and it takes her to the floor.
  'swap.hammer':{family,gesture:true,tail:.46,beats:[{gap:.5,body:[[-.485,{y:-2,solo:1,ax:-16,ay:80,az:12,ap:1.5,bow:-.2,nod:-.3,bx:26,by:20,bz:10,wy:190,spin:-tau}],[-.2,{y:-2,solo:1,ax:-16,ay:82,az:12,ap:1.6,bow:-.2,nod:-.3,bx:26,by:20,bz:10}],[0,{...planted,y:36,ax:-14,ay:14,az:40,ap:-.55,bow:.3,lean:.28}]],cam:look(.1,{up:.4,dist:3.9}),
    fx:[[-.2,'burst',{on:'tip',size:.9}],[0,'crack',{on:'tip',size:1.2}],[0,'dust',{on:'tip',size:1.8}],[0,'shake',{size:.04}],[0,'sound',ting]]}]}
}
