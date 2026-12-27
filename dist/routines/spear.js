import {cut,thrust} from '../kata.js'
import {tuck,dive,split,shot} from '../routine-parts.js'

// The spear: a line and a circle. 回风 never stops turning and lets the wind carry her, 逐狐 runs low
// and never comes from where she stood, 旌歌 stands upright and moves the whole field at once.
const PI=Math.PI,tau=PI*2,family='spear'
// One hand holds the haft by its middle and the other is free. Three planes for a twirl: beside her,
// as a shield before her, and over her head.
const free={bx:36,by:38,bz:2,bp:.3,bw:1.3,br:.6},one={solo:1,choke:51,...free}
const side={...one,ax:-40,ay:42,az:14,ap:0,aw:-.12,ar:-.3},shield={...one,ax:-7,ay:44,az:46,ap:0,aw:1.5,ar:0},
  over={...one,ax:-16,ay:92,az:14,ap:0,aw:0,ar:1.5}
const twirl=(from,to,plane,turns,o={})=>[[from,{...plane,spin:0,...o}],[to,{...plane,spin:turns*tau,...o}]]
// Butt on the floor, head to the sky.
const near={y:1,z:0,rx:-9,rz:8,lx:10,lz:-7,lp:.05,rp:0,rw:-.2,lw:.3},stand={turn:-.12,coil:0,lean:-.03,bow:-.05,...near}
const plant={...stand,...free,solo:1,choke:57,ax:-33,ay:27,az:20,ap:1.55,aw:0,ar:0}
const kneel={...plant,y:42,ay:50,choke:39,nod:.3,bow:.08,rx:-12,rz:-30,rp:1.1,lx:12,lz:26,lp:0}
const crouch={y:37,z:-7,lean:.42,bow:.16,turn:-.5,coil:-.2,rx:-17,rz:-30,rp:.5,lx:15,lz:30,lp:0}
// A thrust with one arm at full length.
const long={solo:1,ax:-7,ay:43,az:57,ap:.02,aw:.02,ar:.3,bx:31,by:42,bz:-34,bp:.1,bw:2.2,br:.6}

// The light of a thrust: a needle down the line and rings it leaves behind.
const needle=(t,o={})=>[t-.02,'lance',{on:'tip',size:.17,long:3.9,back:1.7,life:.42,...o}]
const pierce=(t=0,o={})=>[needle(t,o),[t,'ring',{size:.55,face:0,z:-.45,life:.26}],[t+.03,'ring',{size:.95,face:0,z:.35,life:.34}],
  [t,'scatter',{n:14,along:o.along||[0,0,1],cone:.3,speed:6,life:.6}]]
const gust=(t,o={})=>[t,'scatter',{on:'feet',n:14,from:.7,speed:1.3,rise:2.2,swirl:4,life:1,flat:true,...o}]
const loop=(t,o={})=>[t,'arc',{on:'hero',size:1.5,dir:[-1,0],tilt:0,wide:1,life:.34,turn:-1.6,...o}]
// Close on the wind-up, wide at the contact, back for the aftermath.
const eye=(from,a,b,c={})=>shot([-from,{w:0,roll:0,up:0,...a}],[-from*.45,{w:.9,...a}],[-.05,{w:1}],[.015,{roll:0,...b},'in'],[.4,{roll:0,fov:44,dist:3.5,...c}])

// ---------------------------------------------------------------- 回风
const gale={
  // One turn of the wrist, a long rising thrust, and the draught sets her down a step back.
  weapon_spear:{family,tail:.42,beats:[
    {gap:.48,wait:.03,strike:.1,stop:.06,shake:.02,knock:{push:.12,pop:.24,tilt:.2},
      s:thrust({wind:{...free,solo:1,ax:-31,ay:14,az:-22,ap:.1,y:29},hit:{...long,ay:49,ap:.2,y:22,lean:.28},out:{...long,ay:53,ap:.3,y:16,lean:.16}}),
      body:twirl(-.4,-.19,side,1,{y:15}),trace:[[-.4,-.18]],
      go:{f:[[-.34,0],[-.02,1,'out']],z:[[.05,0],[.28,-.3,'out']],lift:[[.05,0],[.15,.16,'out'],[.28,0,'in']]},
      cam:eye(.46,{yaw:1.2,pitch:.02,dist:2.7,fov:44,at:.35,roll:-.04},{yaw:1.3,pitch:-.06,dist:3,fov:54,at:.6,roll:.05}),
      fx:[...pierce(),gust(-.4,{on:'hero',n:7,from:.4}),[.06,'dust',{on:'feet',size:1.1}]]}]},
  // She folds, the wind gathers behind her, and one line runs through the whole rank.
  tech_spear:{family,tail:.62,beats:[
    {gap:.6,wait:.14,strike:.09,stop:.11,shake:.045,knock:{push:.4,tilt:.3},
      s:thrust({wind:{...crouch,ax:-25,ay:22,az:-30,ap:.02,slide:.62},hit:{y:33,z:20,rz:60,lz:-54,az:42,lean:.42},out:{y:31}}),
      go:{f:[[-.12,0],[0,1,'in']],z:[[-.5,0],[-.16,-.45,'out'],[0,0,'in'],[.01,0],[.13,2.9,'out'],[.4,2.9],[.6,0,'io']],side:[[0,0],[.06,.5],[.13,.35],[.4,.35],[.5,1.35],[.6,0]],
        turn:[[.12,0],[.3,-PI,'out'],[.42,-PI],[.6,-tau]]},
      cam:eye(.56,{yaw:.95,pitch:-.05,dist:2.5,fov:42,at:.12,roll:.06},{yaw:1.35,pitch:.04,dist:3.6,fov:62,at:.8,roll:-.05},{yaw:1.75,at:.7,dist:3.9}),
      fx:[...pierce(0,{size:.36,long:6.4,back:2.6,life:.6}),needle(.02,{size:.1,long:6.6,back:2.4,x:.5,y:-.3}),needle(.02,{size:.1,long:6.6,back:2.4,x:-.5,y:.3}),
        gust(-.5,{n:20,from:1.2}),[-.14,'burst',{on:'tip',size:.8,life:.2}],[0,'rush',{life:.35}],[.06,'ring',{size:1.7,face:0,z:1.2,life:.4}],[.12,'dust',{on:'feet',size:1.7}],[0,'burst',{on:'all',size:.8}]]}]},
  // A crane on one leg, wings open. Then the beak.
  arts_gale_3:{family,tail:.66,rest:.9,beats:[
    {gap:.6,wait:.1,strike:.09,stop:.07,knock:{push:.16,tilt:.24},
      s:thrust({wind:{y:-3,z:-4,turn:-.5,coil:-.3,lean:-.1,bow:-.12,rx:-8,rz:20,ry:44,rp:1.1,lx:4,lz:-4,lp:.05,solo:1,choke:20,ax:-30,ay:88,az:-4,ap:-.18,aw:.05,ar:.3,bx:52,by:62,bz:2,bp:.6,bw:1.4,br:.3},
        hit:{...long,ay:47,ap:-.13,y:30,rz:54},out:{...long,ay:43,ap:-.2,y:33}}),
      go:{f:[[-.2,0],[-.02,1,'in']],lift:[[-.16,0],[-.08,.2,'out'],[-.01,0,'in']]},
      cam:eye(.55,{yaw:.5,pitch:-.1,dist:3.2,fov:44,at:.12,roll:-.05},{yaw:1.15,pitch:.1,dist:2.9,fov:56,at:.65,roll:.05}),
      fx:[...[1,-1].map(s=>[-.4,'arc',{on:'hero',y:1.75,z:-.3,x:.95*s,size:.85,wide:1.15,dir:[s,.55],tilt:1.35*s,life:.5,bite:.6,turn:.3*s}]),
        ...pierce(),[0,'scatter',{on:'hero',n:12,shape:'feather',color:0xeafff8,speed:2}]]}],
    after:[[.2,{y:4,z:-6,turn:-.6,coil:-.2,lean:-.04,ry:36,rz:16,rx:-9,rp:1,lz:-3,lx:4,lp:.05,solo:1,choke:30,ax:-46,ay:52,az:-16,ap:-.35,aw:-1.9,bx:46,by:58,bz:14,bp:.5,bw:1.3},'guard'],[.34,{y:2,z:-6,turn:-.6,coil:-.2,ry:30,rz:14,rx:-9,rp:1,lz:-3,lx:4,lp:.05,solo:1,choke:30,ax:-46,ay:52,az:-12,ap:-.2,aw:-1.7,bx:44,by:56,bz:14,bp:.5,bw:1.3},'guard'],[.52,{solo:1,...free},'guard']]},
  // The spear is the pier and she is the bridge: up, over, and the mark goes up with her.
  arts_gale_6:{family,tail:.72,aerial:true,beats:[
    {gap:.6,wait:.06,strike:.1,stop:.07,shake:.03,knock:{push:.05,pop:.42,tilt:.3},arc:null,
      s:thrust({wind:{...tuck,y:4,turn:0,coil:0,lean:.1,solo:0,ax:-12,ay:52,az:22,ap:1.25,aw:0,slide:.4},hit:{...split,y:0,turn:0,coil:0,lean:0,ax:-10,ay:78,az:18,ap:2.2,aw:0,slide:.3},out:{...split,y:0,turn:0,coil:0,lean:0,ax:-10,ay:80,az:16,ap:2,slide:.3}}),
      body:[[-.48,{y:26,lean:.3,bow:.1,ax:-14,ay:52,az:40,ap:-.75,aw:.05,slide:.4,rz:30,lz:-30}],[-.36,{...split,ax:-10,ay:50,az:44,ap:-1.2,aw:0,slide:.4,bow:-.2}]],
      go:{f:[[-.5,0],[-.1,1]],z:[[-.42,0],[0,2.05,'io'],[.2,3.7,'lin'],[.36,3.8],[.66,0,'io']],lift:[[-.42,0],[-.26,.75,'out'],[-.06,2.3,'io'],[.02,2.25],[.24,0,'in']],flip:[[-.34,0],[-.03,PI,'io'],[.03,PI],[.22,tau,'io']],
        side:[[-.4,0],[-.16,.45,'io'],[.04,.45],[.2,.8],[.49,1.35,'out'],[.66,0,'in']],turn:[[.24,0],[.36,PI*.4],[.66,tau,'io']]},
      cam:eye(.54,{yaw:1.3,pitch:-.04,dist:3.7,fov:50,at:.35,up:.2},{yaw:1.5,pitch:-.1,dist:4,fov:62,at:.55,roll:.06,up:.25},{yaw:1.62,at:.8,dist:4,pitch:.02}),
      fx:[[-.42,'dust',{on:'feet',size:1.6}],[-.42,'ring',{on:'feet',flat:true,size:1.2}],gust(-.4,{n:14}),needle(0,{size:.24,long:4}),[0,'ring',{on:'floor',flat:true,size:1.8,life:.45}],
        [.02,'scatter',{on:'floor',n:18,along:[0,1,0],speed:5}],[.24,'dust',{on:'feet',size:1.3}],loop(.42,{y:.9})]}],after:[[.25,{...crouch,ay:24,az:0,ap:.1,solo:1,...free}],[.4,{...side,y:16},'guard'],[.62,{...side,y:16,spin:tau},'guard']]},
  // Two wings: a beat to the left, a beat to the right, and she is off the ground.
  arts_gale_7:{family,tail:.5,beats:[
    {gap:.46,wait:.03,strike:.1,stop:.04,knock:{push:.08,tilt:.18},s:cut(-.95,1,{hit:{solo:1,az:54},out:{solo:1}}),arc:{size:1.8,life:.42,bite:.55,tilt:-.9},
      body:twirl(-.38,-.21,shield,1,{y:14}),trace:[[-.37,-.2]],go:{f:[[-.34,0],[-.02,1,'out']]},
      cam:eye(.44,{yaw:.75,pitch:-.03,dist:3,fov:46,at:.35,roll:.06},{yaw:.62,dist:3.1,fov:54,at:.6,roll:-.07}),fx:[gust(-.36,{on:'hero',n:8,from:.5})]},
    {gap:.39,wait:.03,strike:.1,stop:.07,shake:.03,knock:{push:.2,pop:.16,tilt:.15},s:cut(.95,1,{hit:{solo:1,az:52},out:{...tuck,ry:16,ly:22}}),arc:{size:2.1,life:.5,bite:.55,tilt:.9},
      go:{turn:[[-.27,0],[-.05,-tau,'io']],lift:[[-.12,0],[.1,.62,'out'],[.32,0,'in']],z:[[.02,0],[.3,-.35]]},
      cam:shot([-.2,{yaw:.5,pitch:-.12}],[0,{roll:.09,fov:58,at:.65},'in'],[.35,{roll:0,fov:46,dist:3.5}]),
      fx:[[0,'scatter',{n:16,shape:'feather',color:0xeafff8,speed:4,along:[0,1,0],cone:.8}],[.3,'dust',{on:'feet',size:1.2}]]}]},
  // Held by the last hand's breadth she winds the silk three times round, rising, and lets it go.
  arts_gale_8:{family,tail:.6,beats:[
    {gap:.74,wait:.02,strike:.1,stop:.1,shake:.04,knock:{push:.2,pop:.45,tilt:.3},arc:{size:2.2,life:.55,tilt:.2},
      s:cut(-1.15,.12,{wind:{...tuck,ry:10,ly:14,solo:1,ax:-44,ay:50,ap:.05},hit:{solo:1,az:54,ay:44},out:{solo:1,ay:58}}),
      body:[[-.66,{y:30,lean:.2,turn:.5,coil:.5,solo:1,ax:-34,ay:20,az:-20,ap:-.15,aw:-1.9,...free}],[-.4,{y:12,solo:1,ax:-46,ay:40,az:14,ap:0,aw:-1.4,ar:0,...free,bx:48}]],
      go:{f:[[-.6,0],[-.05,1,'io']],turn:[[-.62,0],[-.05,-3*tau,'in'],[.02,-3*tau],[.36,-4*tau,'out']],lift:[[-.4,0],[0,.75,'out'],[.14,.75],[.38,0,'in']]},
      cam:eye(.68,{yaw:.95,pitch:.24,dist:3.3,fov:46,at:.2},{yaw:1.05,pitch:.2,dist:4,fov:58,at:.45,roll:.05},{pitch:.12,dist:3.9}),
      fx:[loop(-.5,{y:.7}),loop(-.36,{y:.85,size:1.6}),loop(-.22,{y:.95,size:1.7}),gust(-.5,{n:24,from:1}),[-.1,'ring',{on:'feet',flat:true,size:2.2,life:.5}],
        [0,'scatter',{on:'all',n:18,along:[0,1,0],cone:.7,speed:4.4,swirl:3}],[0,'ring',{on:'floor',flat:true,size:3,life:.5}]]}]},
  // Up through the storm by its own steps, and down through its eye.
  arts_gale_9:{family,whole:true,tail:.95,most:1.7,aerial:true,beats:[
    {gap:.74,wait:.06,strike:.11,stop:.09,knock:{push:.08,pop:.5,tilt:.3},s:cut(.2,1.25,{wind:{y:36},hit:{solo:1,az:56},out:{...tuck,ry:14}}),arc:{size:2.5,life:.5},
      body:twirl(-.6,-.26,shield,2,{y:20}),trace:[[-.6,-.24]],go:{f:[[-.6,0],[-.04,1,'io']],lift:[[-.03,0],[.24,1.2,'out']],turn:[[.01,0],[.25,-tau,'out']]},
      cam:eye(.7,{yaw:1.05,pitch:-.05,dist:2.8,fov:46,at:.3,roll:.06},{yaw:1.2,pitch:-.2,dist:3.1,fov:60,at:.55,roll:-.07},{}),
      fx:[gust(-.6,{n:18,from:1}),loop(-.5,{size:1.2,y:.8}),[0,'dust',{on:'feet',size:2}],[0,'scatter',{on:'feet',n:16,along:[0,1,0],speed:5}]]},
    {gap:.28,s:cut(-1.15,.1,{wind:{solo:1},hit:{solo:1,az:52}}),strike:.09,stop:.03,arc:{size:2.1},go:{lift:[[-.2,1.2],[0,1.3]],turn:[[-.24,0],[-.03,-tau]]},
      cam:shot([0,{yaw:1.4,pitch:-.12,dist:3.7,fov:52,at:.42,up:.3,roll:.09}]),knock:{push:.06,pop:.16,tilt:.2}},
    {gap:.24,s:thrust({hit:{...long,...dive,ap:-.1}}),strike:.08,stop:.03,go:{lift:[[-.18,1.3],[0,1.45]],z:[[-.22,0],[-.12,-.4,'out'],[0,.1,'in'],[.14,0]]},fx:pierce(0,{size:.14}),
      cam:shot([0,{yaw:1.55,pitch:-.06,dist:3.4,roll:-.04}]),knock:{push:.12,pop:.1,tilt:.2}},
    {gap:.3,s:cut(.35,-1.2),strike:.09,stop:.05,arc:{size:2.2},go:{lift:[[-.24,1.45],[-.1,1.75],[0,1.3,'in']],flip:[[-.26,0],[-.03,tau]]},
      cam:shot([0,{yaw:1.2,pitch:-.16,dist:3.7,roll:.08}]),knock:{push:.08,pop:.14,tilt:.25}},
    {gap:.26,s:cut(1.15,.5,{hit:{solo:1,az:54}}),strike:.09,stop:.03,arc:{size:2.1},go:{lift:[[-.2,1.3],[0,1.4]],turn:[[-.24,0],[-.03,tau]]},
      cam:shot([0,{yaw:.95,pitch:-.12,roll:-.08}]),knock:{push:.06,pop:.18,tilt:.2}},
    // The whirlwind that lifts her. It opens the blow, so it also stands alone when only one lands.
    {mute:true,gap:1.05,body:[[-1,{...crouch,...side,ay:36}],...twirl(-.8,-.02,over,4,{...tuck,y:2,bow:-.1})],trace:[[-.8,0]],
      go:{lift:[[-.7,0],[-.5,.9,'out'],[0,2.5,'io']],turn:[[-.86,0],[0,-3*tau,'in']],z:[[-.9,0],[-.1,.5]]},
      cam:shot([-.95,{up:.1,yaw:.7,pitch:.05,dist:3.3,fov:46,at:.1,roll:0}],[-.55,{w:1,yaw:.95,pitch:-.2,dist:3.3,fov:54,at:.1,roll:.08}],[0,{yaw:1.3,pitch:-.16,dist:4.1,fov:60,at:.38,roll:-.06,up:.1}]),
      fx:[gust(-.9,{n:30,from:1.2,rise:3.5,life:1.3}),loop(-.8,{y:.5,size:1.4}),loop(-.62,{y:.8,size:1.7}),loop(-.46,{size:1.9}),loop(-.3,{size:2.1}),loop(-.14,{size:2.3}),
        [-.7,'dust',{on:'feet',size:2.4}],[-.45,'ring',{on:'feet',flat:true,size:2}],[-.2,'ring',{on:'hero',flat:true,size:2,life:.5}],gust(-.3,{on:'hero',n:24,from:1,rise:1})]},
    {gap:.5,wait:.18,strike:.12,stop:.2,shake:.075,knock:{push:.6,pop:0,tilt:.55,hold:.2,span:1},
      s:thrust({wind:{...dive,y:0,turn:-.3,coil:-.2,lean:.3,bow:-.2,ax:-27,ay:40,az:8,ap:-.62,slide:.5},hit:{y:40,turn:.1,coil:.1,ax:-9,ay:34,az:36,ap:-.3,slide:.3,rz:48,lz:-48,lp:1.1},out:{y:44,ax:-9,ay:30,az:36,ap:-.34,slide:.3,turn:.1,coil:.1}}),
      go:{lift:[[-.4,2.5],[-.16,2.7,'out'],[0,0,'in']],z:[[-.3,.5],[0,0]],turn:[[-.45,0],[-.2,-tau,'out']]},
      cam:shot([-.3,{yaw:.8,pitch:-.16,dist:4.1,fov:60,at:.42,roll:.1,up:.2}],[-.12,{yaw:.9,pitch:-.12,at:.5}],[.01,{up:0,yaw:1.1,pitch:.1,dist:3.3,fov:66,at:.75,roll:-.07},'in'],[.6,{dist:4,fov:46,pitch:.2,roll:0,at:.55}]),
      slow:[[-.34,-.12,.4]],
      fx:[[-.3,'burst',{on:'tip',size:1.4,life:.35}],needle(0,{on:'foe',size:.5,long:5.2,back:4.2,life:.6,line:[0,-.85,.5]}),[0,'pillar',{on:'floor',size:.95,high:4.6,life:.85}],[0,'crack',{on:'floor',size:2.4,life:1.5}],[0,'dust',{on:'floor',size:3.3,life:.9}],
        [.02,'ring',{on:'floor',flat:true,size:3.2,life:.55}],[.1,'ring',{on:'floor',flat:true,size:2.2,life:.6,y:.8}],[0,'rush',{life:.45}],[.05,'scatter',{on:'floor',n:40,from:.8,rise:4,speed:2.4,swirl:4,life:1.5,flat:true}]]}]}
}
// ---------------------------------------------------------------- 逐狐
const red=0xff4b6e
const fox={...crouch,y:34,lean:.5,ax:-24,ay:18,az:-20,ap:.68,aw:-2.85,ar:0,solo:1,choke:20,bx:22,by:-6,bz:34,bp:-.4,bw:.2} // the spear is her tail
const behind={solo:1,choke:51,ax:-14,ay:16,az:-26,ap:0,aw:1.5,ar:.35,...free,bx:24,by:16,bz:-22}
const dart=(t,x,o={})=>[t,'lance',{on:'hero',y:.7,size:.09,long:1.3,back:.65,life:.34,line:[x,.05,.35],color:red,...o}]
const relay={
  // Left, right, and out of nowhere: the pounce. She lands as a fox lands, tail high.
  arts_relay_1:{family,tail:.52,beats:[
    {gap:.6,wait:.02,strike:.09,stop:.06,shake:.025,knock:{push:.24,tilt:.24},
      s:thrust({wind:{...dive,lean:.35,ay:52,az:-16,ap:-.2},hit:{...long,...split,ry:10,ly:16,ay:40,ap:-.16,lean:.5}}),
      body:[[-.5,{...fox}],[-.36,{...fox,tilt:.15,x:6}],[-.22,{...fox,tilt:-.15,x:-6}]],
      go:{f:[[-.46,0],[-.04,1]],side:[[-.5,0],[-.36,.75,'out'],[-.2,-.7,'io'],[0,0,'in']],lift:[[-.16,0],[-.05,.6,'out'],[.1,.3],[.16,0,'in']],z:[[-.5,0],[-.2,-.45],[0,0],[.06,0],[.3,-.4,'out']]},
      cam:eye(.55,{yaw:.7,pitch:-.03,dist:2.9,fov:50,at:.3},{yaw:1.1,pitch:-.05,dist:2.9,fov:58,at:.6,roll:-.06}),
      fx:[dart(-.44,1),dart(-.26,-1),[-.36,'dust',{on:'feet',size:.9}],[-.2,'dust',{on:'feet',size:.9}],...pierce(0,{color:red})]}],
    after:[[.26,{...fox},'guard']]},
  // The spear leaves her hand on a red thread, and the thread brings it home.
  arts_relay_2:{family,tail:.68,beats:[
    {gap:.46,wait:.08,strike:.08,stop:.06,knock:{push:.2,tilt:.24},
      s:thrust({wind:{solo:1,choke:30,y:16,z:-12,turn:-.9,coil:-.6,lean:-.12,bow:-.1,ax:-34,ay:66,az:-22,ap:.04,aw:.1,ar:.3,bx:14,by:54,bz:44,bp:.2,bw:-.1},hit:{...long,ay:48},out:{...long,ay:48}}),
      body:[[.12,{...long,ay:47,wz:190,y:24,z:15,turn:.44,coil:.42,lean:.34}],[.26,{...long,ay:46,wz:200,y:24,z:12,turn:.4,coil:.4,lean:.3}],
        [.42,{solo:1,y:28,z:-10,turn:-.6,coil:-.5,lean:-.05,ax:-30,ay:44,az:2,ap:.05,aw:.05,ar:.3,...free}]],
      go:{f:[[-.3,0],[-.02,1,'out']]},
      cam:eye(.44,{yaw:1.25,pitch:.02,dist:2.9,fov:44,at:.3,roll:.04},{yaw:1.4,pitch:.02,dist:3.5,fov:54,at:.8,roll:-.04},{yaw:1.3,at:.6}),
      fx:[...pierce(0,{color:red}),[.02,'lance',{on:'tip',size:.07,long:3,back:.3,life:.6,line:[0,0,1],color:red}],[.28,'tap',{dx:-1}],[.27,'lance',{size:.13,long:3.2,back:1.2,life:.36,line:[0,0,-1],color:red}],[.42,'burst',{on:'hilt',size:.5,life:.2}]]}]},
  // One shadow goes past, the other was already behind.
  arts_relay_3:{family,tail:.52,beats:[
    {gap:.42,wait:.02,strike:.09,stop:.04,knock:{push:.05,tilt:.16},s:thrust({wind:{...crouch},hit:{y:32,rz:56}}),
      go:{f:[[-.3,0],[0,1,'in']],z:[[.01,0],[.14,4.1,'out']],side:[[-.02,0],[.05,.5],[.14,0]],turn:[[.08,0],[.2,PI,'out']]},
      cam:eye(.4,{yaw:1.2,pitch:-.02,dist:3,fov:46,at:.35,roll:.05},{yaw:1.5,pitch:.02,dist:3.4,fov:58,at:1},{yaw:1.6}),fx:[...pierce(0,{color:red,long:5}),[.14,'dust',{on:'feet',size:1.2}]]},
    {gap:.38,wait:.03,strike:.09,stop:.07,shake:.03,knock:{push:.02,pop:.06,tilt:.22},s:thrust({wind:{...crouch},hit:{...long,y:28}}),
      go:{z:[[-.16,4.1],[0,4.2],[.1,4.2],[.34,0,'io']],side:[[.1,0],[.2,-1.4],[.27,-1.2],[.34,0]],turn:[[-.1,PI],[.1,PI],[.34,tau,'io']]},
      cam:shot([0,{yaw:1.7,fov:56,at:1,roll:-.06},'in'],[.3,{yaw:1.3,roll:0,at:.6,fov:46}]),fx:[...pierce(0,{color:0xffa07a,along:[0,0,-1]}),dart(.16,-1),[.36,'dust',{on:'feet',size:1.1}]]}]},
  // Round her back and up from the other side, light as a thread on the wind.
  arts_relay_6:{family,tail:.48,beats:[
    {gap:.52,wait:.02,strike:.09,stop:.05,knock:{push:.08,pop:.14,tilt:.22},s:cut(.55,1.15,{wind:{solo:1,y:34,...free},hit:{solo:1,az:54,ay:42},out:{solo:1,ay:72,...free}}),arc:{size:2,wide:.7,bite:.75,life:.5},
      body:[[-.44,{...behind,y:22}],[-.26,{...behind,y:28,spin:tau/2}],[-.2,{...behind,y:30,spin:tau}]],
      go:{f:[[-.4,0],[-.03,1]],turn:[[-.44,0],[-.08,tau,'io']],side:[[-.4,0],[-.24,-.55],[0,0]],lift:[[0,0],[.1,.2,'out'],[.24,0,'in']]},
      cam:eye(.48,{yaw:1.4,pitch:-.02,dist:2.7,fov:46,at:.3},{yaw:1.1,pitch:-.1,dist:3,fov:54,at:.55,roll:.07}),
      fx:[loop(-.36,{y:.95,size:1.2,color:red}),[-.02,'lance',{size:.08,long:3.4,back:1.2,life:.6,line:[-.2,1,.1],color:red}],[.02,'lance',{size:.05,long:3.2,back:1.2,x:.3,life:.6,line:[-.35,1,.1],color:0xffc4a8}]]}]},
  // Butt first, a tap on the shield arm. The point was behind it all along.
  arts_relay_7:{family,tail:.5,beats:[
    {mute:true,gap:.36,wait:.03,strike:.08,s:thrust({wind:{y:24,ax:-20,ay:40,az:-8,ap:.1,spin:PI,choke:85,slide:.3},hit:{spin:PI,choke:85,slide:.3,ay:38,az:40,lead:'l'},out:{spin:PI,choke:85,slide:.3}}),
      go:{f:[[-.3,0],[0,1,'out']],side:[[-.3,0],[0,.3],[.3,0]]},
      cam:eye(.34,{yaw:1.1,pitch:.02,dist:2.8,fov:46,at:.4,roll:.05},{yaw:1.2,dist:2.8,fov:50,at:.6}),fx:[[0,'tap'],[0,'ring',{size:.5,face:0,life:.22}]]},
    {gap:.32,wait:.05,strike:.09,stop:.08,shake:.03,knock:{push:.32,tilt:.3},s:thrust({wind:{spin:tau,ay:62,az:-12,ap:-.1,y:12},hit:{spin:tau,ay:41,ap:-.06,y:30,rz:56},out:{spin:tau}}),
      go:{turn:[[-.28,0],[-.06,-tau]],z:[[-.2,0],[-.1,-.35,'out'],[0,0,'in']]},
      cam:shot([-.12,{yaw:1.3,dist:2.7,at:.4}],[.01,{yaw:1.25,dist:3.1,fov:58,at:.65,roll:-.06},'in'],[.35,{roll:0,fov:46}]),
      fx:[...pierce(0,{x:.22,color:red}),needle(.02,{x:-.22,y:.12,color:0xffc4a8}),[0,'burst',{size:.9}]]}]},
  // Three dashes draw the star round them. She is back before its lines catch fire.
  arts_relay_8:{family,tail:.52,beats:[
    {mute:true,gap:.26,body:[[-.18,{...fox}],[0,{...fox,tilt:.2}]],go:{f:[[-.24,0],[0,1]],side:[[-.2,0],[0,1.5,'io']],z:[[-.2,0],[0,1.4,'io']],turn:[[-.2,0],[0,PI*.6]]},
      cam:shot([-.3,{w:0,yaw:.7,pitch:.3,dist:3.6,fov:52,at:.7,roll:0}],[-.08,{w:1}],[0,{yaw:.9,pitch:.36}]),fx:[dart(-.12,1,{long:2.6,back:1.3}),[-.02,'dust',{on:'feet',size:1}]]},
    {mute:true,gap:.15,body:[[0,{...fox,tilt:-.2}]],go:{side:[[-.15,1.5],[0,-1.6,'io']],z:[[-.15,1.4],[0,2.9,'io']],turn:[[-.15,PI*.6],[0,PI*1.4]]},fx:[dart(-.09,-1,{long:3.4,back:1.7}),[-.02,'dust',{on:'feet',size:1}]]},
    {mute:true,gap:.15,body:[[0,{...fox}]],go:{side:[[-.15,-1.6],[0,.2,'io']],z:[[-.15,2.9],[0,-.3,'io']],turn:[[-.15,-PI*.6],[0,0]]},cam:shot([0,{yaw:1.1,pitch:.2,dist:3.4,fov:48,at:.5}]),fx:[dart(-.09,.6,{long:3.4,back:1.7}),[-.02,'dust',{on:'feet',size:1}]]},
    {gap:.32,wait:.07,strike:.1,stop:.11,shake:.045,knock:{push:.3,pop:.1,tilt:.32},s:cut(-1.15,.02,{wind:{y:34},hit:{solo:1,az:54},out:{solo:1,...free,y:26}}),arc:{size:2.1,life:.5,color:red,tilt:.2},
      go:{side:[[-.26,.2],[0,0]],z:[[-.26,-.3],[0,0,'in']],turn:[[-.26,0],[-.05,-tau,'io']]},
      cam:shot([-.1,{yaw:1.15,pitch:.1,dist:3}],[.01,{yaw:.95,pitch:.36,dist:4,fov:58,at:.65,roll:.04},'in'],[.4,{roll:0,fov:48}]),
      fx:[0,1,2,3,4].map(i=>[.02*i,'lance',{on:'floor',y:.12,x:Math.sin(i*tau/5)*.62,z:Math.cos(i*tau/5)*.62,size:.17,long:4.2,back:2.1,life:.85,line:[Math.cos(i*tau/5),0,-Math.sin(i*tau/5)],color:i%2?0xffc4a8:red}])
        .concat([[0,'ring',{on:'floor',flat:true,size:2,life:.6}],[.02,'burst',{on:'all',size:1}],[.03,'scatter',{on:'floor',n:26,flat:true,speed:5}]])}]},
  // A chase that has no front: past, behind, above. Then nine tails open and all of them point one way.
  arts_relay_9:{family,tail:1.05,most:1.9,beats:[
    {gap:.6,wait:.03,strike:.09,stop:.06,s:thrust({wind:{...dive,ay:50,ap:-.2},hit:{...long,...split,ry:10,ly:16,ay:40,ap:-.16,lean:.5}}),knock:{push:.16,tilt:.2},
      body:[[-.5,{...fox}],[-.36,{...fox,tilt:.1}],[-.22,{...fox,tilt:-.1}]],
      go:{f:[[-.46,0],[-.04,1]],side:[[-.5,0],[-.36,.75,'out'],[-.2,-.7,'io'],[0,0,'in']],lift:[[-.16,0],[-.05,.6,'out'],[.14,0,'in']]},
      cam:eye(.55,{yaw:.75,pitch:-.03,dist:2.9,fov:50,at:.3},{yaw:1.15,pitch:-.05,dist:3,fov:58,at:.6,roll:-.06},{}),fx:[dart(-.44,1),dart(-.26,-1),...pierce(0,{color:red})]},
    {gap:.32,wait:.02,strike:.08,stop:.03,s:thrust({wind:{...crouch},hit:{y:30}}),knock:{push:.02,tilt:.2},
      go:{z:[[-.26,0],[-.12,4.2,'io'],[.04,4.2],[.12,0]],side:[[-.26,0],[-.19,.7],[-.12,0],[.04,0],[.08,-1.3],[.12,0]],turn:[[-.24,0],[-.1,PI],[.04,PI],[.12,tau]]},
      cam:shot([0,{yaw:1.6,pitch:.04,dist:3.4,fov:54,at:.95,roll:.05}]),fx:[...pierce(0,{along:[0,0,-1],color:0xffa07a}),dart(-.2,.2,{long:3.4})]},
    {gap:.3,wait:.02,strike:.09,stop:.04,s:cut(1.15,-.1,{wind:{y:38,solo:1,...free},hit:{y:36,solo:1,az:52,ay:34},out:{y:36,solo:1}}),arc:{size:2,color:red},knock:{push:.1,tilt:.24},
      go:{z:[[-.2,0],[0,0]],turn:[[-.22,0],[-.04,tau]],side:[[-.2,0],[-.1,-.5],[0,0]]},cam:shot([0,{yaw:1.05,pitch:-.05,dist:3,at:.6,roll:-.07}]),fx:[[-.05,'dust',{on:'feet',size:1.2}]]},
    {gap:.34,wait:.03,strike:.09,stop:.05,s:thrust({wind:{...tuck,ay:62,az:4,ap:-.7,y:0},hit:{...split,ry:16,ly:20,ay:36,az:44,ap:-.62,y:8}}),knock:{push:.06,tilt:.15},
      go:{lift:[[-.28,0],[-.1,1.35,'out'],[0,.95,'in'],[.14,0,'in']],flip:[[-.28,0],[-.08,tau]],z:[[-.2,0],[0,.35],[.14,0]]},cam:shot([0,{yaw:1.3,pitch:-.14,dist:3.2,at:.6,roll:.06}]),
      fx:pierce(0,{color:red})},
    {gap:.28,wait:.02,strike:.08,stop:.03,s:cut(-.7,1.1,{hit:{solo:1,az:54},wind:{solo:1,y:34,...free},out:{solo:1,...free}}),arc:{size:2,color:0xffa07a},knock:{push:.08,pop:.1,tilt:.2},
      go:{side:[[-.2,.5],[0,0]],z:[[-.2,0],[0,0]]},cam:shot([0,{yaw:.8,pitch:-.05,dist:3,at:.6,roll:-.05}])},
    {mute:true,gap:.95,body:[[-.7,{...tuck,...side}],[-.42,{...fox}],[-.02,{...fox,y:38,lean:.56}]],
      go:{z:[[-.86,0],[-.46,-1.1,'out'],[0,-1.25]],lift:[[-.86,0],[-.66,1.05,'out'],[-.46,0,'in']],flip:[[-.86,0],[-.5,-tau]]},
      cam:shot([-.85,{yaw:.9,pitch:.02,dist:3.4,fov:48,at:.3,roll:0}],[-.45,{w:1,yaw:.55,pitch:-.08,dist:3.3,fov:46,at:.05}],[0,{yaw:.42,pitch:-.14,dist:2.9,fov:50,at:.05,up:.15}]),
      slow:[[-.3,-.05,.5]],
      fx:[[-.46,'dust',{on:'feet',size:1.8}],...Array.from({length:9},(_,i)=>[-.4+.035*Math.abs(i-4),'lance',{on:'feet',y:.7,z:-.2,size:.15,long:2.3,back:0,life:.95,bend:(i-4)*.17,line:[Math.sin((i-4)*.2),Math.cos((i-4)*.2)+.1,-.45],color:i%2?0xffa07a:red}]),
        [-.4,'scatter',{on:'hero',n:26,speed:2.6,rise:1.2}],[-.1,'burst',{on:'tip',size:.8,life:.2}]]},
    {gap:.3,wait:.12,strike:.08,stop:.2,shake:.07,knock:{push:.55,tilt:.5,hold:.2,span:.9},s:thrust({wind:{...crouch,y:42,ax:-25,ay:20,az:-30,slide:.62},hit:{y:34,z:20,rz:60,lz:-54,lean:.44},out:{y:33}}),
      go:{z:[[-.1,-1.25],[0,0,'in'],[.012,0],[.13,3.3,'out'],[.74,3.5],[1,0,'io']],side:[[.012,0],[.07,.55],[.13,.4],[.74,.4],[.85,1.5],[.93,1.2],[1,0]],turn:[[.74,0],[1,-tau]]},
      cam:shot([-.1,{yaw:.75,at:.2,up:0}],[.01,{yaw:1.3,pitch:.03,dist:3.7,fov:66,at:.85,roll:-.06},'in'],[.45,{yaw:1.85,pitch:-.02,dist:3.8,fov:46,at:.7,roll:0}]),
      fx:[...Array.from({length:9},(_,i)=>[-.03+.012*i,'lance',{size:.2,long:4.6,back:2.6,life:.65,line:[-Math.sin((i-4)*.3)*.8,-Math.max(0,Math.cos((i-4)*.3)-.1)*.55,1],color:i%2?0xffa07a:red}]),
        [0,'rush',{life:.4}],[.02,'ring',{size:2.4,face:0,life:.5}],[.08,'ring',{size:1.5,face:0,z:1,life:.5}],[.34,'burst',{size:2.2,life:.5}],[.34,'scatter',{n:50,speed:6,life:1.3}],[.34,'ring',{size:2.6,life:.5}],[.13,'dust',{on:'feet',size:2}]]}]}
}
// ---------------------------------------------------------------- 旌歌
const blue=0x79b8ff
const flag=(t,o={})=>[t,'arc',{on:'hero',y:1.9,size:2,dir:[-1,0],tilt:.42,wide:1.1,life:.55,bite:.25,turn:-1.4,...o}]
const raise={...stand,solo:0,ax:-12,ay:60,az:26,ap:1.5,aw:0,ar:0,slide:.3}
const stamp=(t,o={})=>[[t,'ring',{on:'feet',flat:true,size:1.7,life:.5,...o}],[t,'dust',{on:'feet',size:1.5}],[t,'shake',{size:.02}]]
const banner={
  // The colours go up: from the floor to the sky in one slow handful of cloth.
  arts_banner_1:{family,tail:.6,beats:[
    {gap:.58,wait:.12,strike:.13,stop:.08,knock:{push:.14,pop:.12,tilt:.24},arc:{size:2.7,life:.65,bite:.25,color:blue},
      s:cut(-.3,1.2,{wind:{y:26,lean:.16,ap:-.35,aw:-.9},hit:{y:8,lean:.05,az:56,solo:1},out:{...stand,ay:74,ax:-14,az:20,ap:1.3,aw:.1,slide:.3}}),go:{f:[[-.46,0],[-.03,1,'io']]},
      cam:eye(.55,{yaw:.95,pitch:-.12,dist:3,fov:42,at:.3,roll:.03},{yaw:1.05,pitch:-.16,dist:3.4,fov:52,at:.5,roll:-.04},{yaw:.8,pitch:-.1,dist:4,up:.25,at:.4}),
      fx:[[0,'scatter',{n:16,along:[0,1,0],cone:.6,speed:4,color:blue}],...stamp(.34,{color:blue})]}],after:[[.22,{...raise},'guard'],[.34,{...plant},'guard']]},
  // The gold one opens sideways, a full turn wide.
  arts_banner_2:{family,tail:.66,rest:.95,beats:[
    {gap:.6,wait:.1,strike:.13,stop:.08,knock:{push:.24,tilt:.15},arc:{size:2.5,life:.65,bite:.2,tilt:.5},
      s:cut(1.15,.18,{wind:{...stand,y:8,ay:46,ax:16,slide:.3},hit:{y:12,lean:.1,solo:1,az:54,ay:42},out:{y:6,lean:0,solo:1,ax:-52,ay:52,az:12,ap:.12,aw:-1.5,...free,bx:-6,by:44,bz:30}}),
      go:{f:[[-.5,0],[-.03,1,'io']],turn:[[-.5,0],[-.12,tau,'io']]},
      cam:eye(.56,{yaw:.5,pitch:-.08,dist:3.2,fov:44,at:.35,roll:-.03},{yaw:.72,pitch:.08,dist:3.6,fov:54,at:.5,roll:.04},{yaw:.75}),
      fx:[flag(-.34,{y:1.2,size:1.6,turn:1.4,dir:[1,0]}),[0,'scatter',{n:16,along:[1,.3,0],cone:.5,speed:4}],...stamp(.06)]}],
    after:[[.3,{...stand,y:4,solo:1,ax:-54,ay:54,az:10,ap:.1,aw:-1.55,bx:-8,by:46,bz:28,bp:1.2,bw:-.8},'guard'],[.52,{solo:1,...free},'guard']]},
  // A salute before the face. A lunge that needs no second.
  arts_banner_3:{family,tail:.56,beats:[
    {gap:.62,wait:.05,strike:.1,stop:.09,shake:.03,knock:{push:.34,tilt:.28},s:thrust({wind:{y:10,z:-10,lean:-.04},hit:{...long,y:24,lean:.18,rz:58,lz:-52},out:{...long,y:25,lean:.16}}),
      body:[[-.46,{...raise,ay:40,az:30,nod:.1}],[-.3,{...raise,ay:42,az:30,nod:.1}]],go:{f:[[-.18,0],[-.01,1,'in']]},
      cam:eye(.58,{yaw:1.5,pitch:-.06,dist:2.6,fov:40,at:.15},{yaw:1.45,pitch:-.03,dist:3.3,fov:54,at:.6,roll:-.03}),
      fx:[[-.42,'burst',{on:'tip',size:.8,life:.3}],...pierce(0,{size:.26,long:4.6}),[0,'scatter',{n:22,along:[0,.3,1],cone:.55,speed:4.4,life:1.3}],[-.42,'sound',{play:'swish'}]]}],after:[[.3,{...long,y:24,z:12,lean:.12,rz:56,lz:-50,turn:.44,coil:.42},'guard']]},
  // Twice round overhead, then the butt meets the stone and the note goes through everyone.
  arts_banner_7:{family,tail:.62,beats:[
    {gap:.74,wait:.07,strike:.12,stop:.1,shake:.05,knock:{push:.3,pop:.1,tilt:.3},s:cut(-.05,-1.2,{wind:{...stand,...free,solo:1,choke:30,ax:-15,ay:86,az:6,ap:1.75},hit:{y:27,solo:1,az:56,ay:36,...free},out:{y:32,solo:1,ay:14,...free}}),arc:{size:2.6,life:.5,bite:.3},
      body:twirl(-.64,-.31,over,2,{...stand}),trace:[[-.62,-.3]],go:{f:[[-.5,0],[-.04,1,'io']]},
      cam:eye(.76,{yaw:.7,pitch:-.18,dist:3.2,fov:44,at:.1},{yaw:.95,pitch:.12,dist:3.7,fov:58,at:.6,roll:.04},{pitch:.18,dist:3.9}),
      fx:[flag(-.64),flag(-.46,{size:2.3}),[0,'crack',{on:'floor',size:1.6,life:1}],[0,'ring',{on:'floor',flat:true,size:2.2,life:.4}],[.08,'ring',{on:'floor',flat:true,size:3.2,life:.55}],[.16,'ring',{on:'floor',flat:true,size:4.2,life:.7}],
        [0,'dust',{on:'floor',size:2.6}],[.05,'burst',{on:'all',size:.9}],[0,'scatter',{on:'floor',n:26,flat:true,speed:5,rise:1.5}]]}]},
  // One stamp and the rank behind her levels its spears. She only points.
  arts_banner_8:{family,tail:.62,beats:[
    {mute:true,gap:.34,body:[[-.2,{...raise,ay:66}],[0,{...plant}]],cam:shot([-.34,{w:0,yaw:.22,pitch:-.1,dist:3.2,fov:44,at:.2,roll:0}],[-.05,{w:1}],[.02,{pitch:-.12}]),
      fx:[...stamp(0),...[-2,-1,1,2].map(i=>[.03*Math.abs(i),'lance',{on:'feet',x:i*.55,z:-.25,size:.16,long:2.7,back:0,line:[0,1,0],life:.75,color:i%2?blue:undefined}])]},
    {gap:.4,wait:.12,strike:.1,stop:.12,shake:.05,knock:{push:.42,tilt:.34},s:thrust({wind:{...stand,y:4,ay:44,az:-12,ap:.05},hit:{...long,y:20,lean:.2,rz:54},out:{...long,y:20,lean:.18}}),go:{f:[[-.2,0],[0,1,'in']]},
      cam:shot([-.12,{yaw:.3,pitch:-.08}],[.01,{yaw:.75,pitch:.07,dist:3.4,fov:60,at:.55},'in'],[.45,{fov:48}]),
      fx:[...pierce(0,{size:.3,long:6,back:2.8}),...[-2,-1,1,2].map(i=>needle(.03*Math.abs(i),{x:i*.6,y:.12*Math.abs(i)-.1,size:.2,long:6,back:2.8,life:.55,color:i%2?blue:undefined})),
        // The rank keeps stabbing for as long as its flags do.
        ...Array.from({length:7},(_,i)=>[.11*(i+1),'lance',{x:(i%2?1:-1)*(.25+.07*i),y:.3*Math.sin(i*2),size:.13,long:4.4,back:2.6,life:.4,line:[(i%2?-1:1)*.12,0,1],color:i%2?blue:undefined}]),
        [0,'rush',{life:.35}],[.02,'burst',{on:'all',size:.9}],[.04,'scatter',{n:26,along:[0,.2,1],cone:.7,speed:5}]]}]},
  // Colours planted, colours raised, a wing on either side, and one charge.
  arts_banner_9:{family,tail:1.15,beats:[
    {mute:true,gap:.6,body:[[-.34,{...raise,ay:72,nod:-.15}],[-.16,{...raise,ay:74,nod:-.15}],[0,{...plant,nod:.1}]],
      cam:shot([-.55,{w:0,yaw:1.1,pitch:-.12,dist:2.9,fov:42,at:.05,roll:0,up:0}],[-.15,{w:1,yaw:1}],[0,{yaw:.9,pitch:-.16}]),
      fx:[...stamp(0,{size:2.4}),[0,'crack',{on:'feet',size:1.3,life:1}],[.02,'pillar',{on:'hilt',size:.13,high:4,life:.7}],[0,'sound',{play:'seal'}]]},
    {mute:true,gap:.95,body:[[-.72,{...plant}],...twirl(-.6,-.04,over,2,{...stand,nod:-.1})],trace:[[-.58,-.02]],
      cam:shot([-.6,{yaw:.6,pitch:-.22,dist:3.3,fov:48,at:.05,roll:.03}],[0,{yaw:.55,pitch:-.2,dist:3.6,fov:50,at:.1,roll:0}]),
      fx:[flag(-.56,{size:2}),flag(-.36,{size:2.4,color:blue}),flag(-.16,{size:2.8}),[-.5,'scatter',{on:'hero',y:2,n:26,from:1,speed:1.6,flat:true,swirl:3,life:1.5}]]},
    {mute:true,gap:.5,body:[[-.2,{y:30,z:-12,turn:-.74,coil:-.4,lean:.12,ax:-25,ay:32,az:-26,ap:.02,aw:.1,slide:.6,rx:-15,rz:-34,rp:.4,lx:12,lz:34}],[0,{y:34,z:-14,turn:-.78,coil:-.45,lean:.2,ax:-25,ay:32,az:-29,ap:.02,aw:.1,slide:.6,rx:-15,rz:-36,rp:.4,lx:12,lz:34}]],
      go:{z:[[-.4,0],[-.1,-1,'out'],[0,-1.05]]},cam:shot([0,{yaw:.7,pitch:-.12,dist:3.4,fov:46,at:.1,up:.2}]),slow:[[-.12,.1,.45]],
      fx:[// Two wings of light, five quills a side, that open a hand's breadth away from her head.
        ...[1,-1].flatMap(s=>[.4,.58,.76,.94,1.1].map((a,i)=>[-.3+.035*i,'lance',{on:'feet',x:.05*s,y:.92,z:-.42,size:.115-.006*i,long:1.7-.05*i,back:-.55,bend:.2*s,life:.95,line:[s*Math.cos(a),Math.sin(a),-.4],color:i%2?blue:undefined}])),
        [-.2,'scatter',{on:'hero',n:34,speed:3,life:1.4}],[-.02,'burst',{on:'tip',size:1.2,life:.3}],[-.1,'ring',{on:'feet',flat:true,size:2,life:.5}]]},
    {gap:.34,wait:.2,strike:.08,stop:.2,shake:.08,knock:{push:.8,pop:.12,tilt:.55,hold:.25,span:1.1},
      s:thrust({wind:{y:36,z:-15,lean:.24,az:-30,ay:32,slide:.6},hit:{...split,y:26,z:20,ry:14,lean:.5,ay:36},out:{y:31,ay:38}}),
      go:{z:[[-.14,-1.05],[0,0,'in'],[.012,0],[.15,3,'out'],[.86,3.2],[1.1,0,'io']],lift:[[-.13,0],[-.03,.42,'out'],[.05,.4],[.17,0,'in']],side:[[.012,0],[.07,.5],[.15,.35],[.86,.35],[.95,1.5],[1.03,1.2],[1.1,0]],turn:[[.86,0],[1.1,-tau]]},
      cam:shot([-.12,{yaw:.85,at:.2,up:0}],[.01,{yaw:1.25,pitch:.02,dist:3.8,fov:68,at:.85,roll:-.05},'in'],[.5,{yaw:1.9,pitch:-.06,dist:3.7,fov:46,at:.6,roll:0}]),
      fx:[...pierce(0,{on:'foe',line:[0,0,1],size:.6,long:7.5,back:3,life:.8}),...[.6,-.6].map(x=>needle(.02,{on:'foe',line:[0,0,1],size:.2,long:7,back:2.8,x,y:.25,color:blue})),
        [.01,'arc',{size:3,dir:[1,.7],x:1.1,y:.5,tilt:.2,life:.7,bite:.3,away:1.5}],[.01,'arc',{size:3,dir:[-1,.7],x:-1.1,y:.5,tilt:.2,life:.7,bite:.3,away:1.5}],
        [0,'rush',{life:.5}],[.02,'ring',{size:2.6,face:0,life:.5}],[.1,'ring',{size:2,face:0,z:1.4,life:.5}],[.02,'crack',{on:'floor',size:2.4,life:1.4}],
        [.42,'pillar',{on:'floor',size:.9,high:4.6,life:.7,power:.4}],[.42,'burst',{size:2.2,life:.5}],[.42,'ring',{on:'floor',flat:true,size:3.2,life:.6}],[.42,'scatter',{n:60,speed:4.6,rise:2,life:1.9}],[.42,'shake',{size:.05}],[.42,'sound',{play:'rift'}]]}],
    after:[[.52,{y:29,lean:.3}],[.82,{...plant},'guard'],[.98,{...plant},'guard']]}
}
// ---------------------------------------------------------------- what every school shares
// A gesture is shown from a step closer.
const shown={family,gesture:true,cam:shot([0,{w:0,yaw:.85,pitch:.04,dist:3.3,fov:44,at:.2,roll:0}],[.3,{w:.9}],[.6,{yaw:.7,dist:3}],[.62,{w:.9}])}
const others={
  // One spear and the light of all the others beside it.
  arts_prism_3:{family,tail:.5,beats:[
    {gap:.54,wait:.06,strike:.1,stop:.07,shake:.025,knock:{push:.14,pop:.24,tilt:.24},s:thrust({wind:{y:26},hit:{ay:42,ap:.12},out:{ay:46,ap:.2}}),body:twirl(-.42,-.22,shield,1,{y:14}),trace:[[-.42,-.2]],
      cam:eye(.5,{yaw:1,pitch:.02,dist:2.9,fov:44,at:.35,roll:.05},{yaw:1.15,pitch:-.05,dist:3.2,fov:56,at:.6,roll:-.05}),
      fx:[[-.3,'ring',{on:'hero',z:.6,y:1.2,size:1.2,face:0,life:.4}],...pierce(),needle(.03,{x:-.45,y:.35,line:[.12,0,1],color:0xff9ce6}),needle(.05,{x:.45,y:.35,line:[-.12,0,1],color:0xffd76a}),needle(.07,{y:-.5,line:[0,.3,1],color:0x9f8cff})]}]},
  'aid.spear':{...shown,tail:.42,beats:[{gap:.46,body:[...twirl(-.4,-.14,shield,1,{y:8}),[0,{...plant}],[.14,{...plant}]],fx:[...stamp(-.02),gust(0,{n:12})]}]},
  arts_gale_4:{...shown,tail:.46,beats:[{gap:.5,body:[...twirl(-.46,-.06,over,2,{...stand}),[.02,{...plant,bx:16,by:66,bz:26,bp:.2,bw:-1.2,nod:-.08}],[.2,{...plant,bx:16,by:66,bz:26,bp:.2,bw:-1.2,nod:-.08}]],
    fx:[loop(-.4,{y:1.8}),loop(-.2,{y:1.8,size:1.9}),...stamp(.02),gust(-.2,{n:18})]}]},
  arts_gale_5:{...shown,tail:.4,beats:[{gap:.5,body:twirl(-.44,.1,shield,2,{y:12}),fx:[[-.3,'ring',{on:'hero',z:.6,y:1.15,size:1.3,face:0,life:.4}],[-.06,'ring',{on:'hero',z:.8,y:1.15,size:1.7,face:0,life:.45}],gust(-.2,{on:'hero',n:16})]}]},
  arts_relay_4:{...shown,tail:.42,beats:[{gap:.48,body:[[-.4,{...behind,y:20}],[-.2,{...behind,y:22,spin:PI}],[-.12,{...behind,y:20,spin:tau}],[.02,{...fox}],[.16,{...fox}]],go:{turn:[[-.4,0],[-.04,tau,'io']]},
    fx:[loop(-.3,{y:.9,color:red}),...[0,1,2,3,4].map(i=>[-.04+.02*i,'lance',{on:'feet',y:.05,x:Math.sin(i*tau/5)*.4,z:Math.cos(i*tau/5)*.4,size:.07,long:2.4,back:1.2,life:.7,line:[Math.cos(i*tau/5),0,-Math.sin(i*tau/5)],color:red}])]}]},
  arts_relay_5:{...shown,tail:.36,beats:[{gap:.42,body:[[-.34,{...fox}],[-.04,{...fox,tilt:.2}]],go:{side:[[-.34,0],[-.2,.8,'out'],[0,-.6,'io'],[.26,0]]},fx:[dart(-.28,1),dart(-.08,-1),[-.18,'dust',{on:'feet',size:.9}],[0,'scatter',{on:'hero',n:14}]]}]},
  arts_banner_4:{...shown,tail:.46,beats:[{gap:.54,body:[...twirl(-.46,-.16,over,1,{...stand}),[.02,{...kneel}],[.22,{...kneel}]],fx:[flag(-.42,{color:blue}),flag(-.24,{size:2.4,color:blue}),...stamp(.02,{color:blue}),...Array.from({length:6},(_,i)=>[-.04+.015*i,'lance',{on:'hero',y:1.75,size:.2,long:2.1,back:0,life:.85,bend:.25*(i<3?1:-1),line:[Math.sin(i*tau/6+.5)*.62,-1,Math.cos(i*tau/6+.5)*.62],color:i%2?blue:undefined}])]}]},
  arts_banner_5:{...shown,tail:.42,beats:[{gap:.5,body:[[-.3,{...raise,ay:64}],[-.16,{...plant}],[.02,{...stand,solo:1,choke:20,ax:-14,ay:52,az:52,ap:.14,aw:0,ar:.2,...free}],[.18,{...stand,solo:1,choke:20,ax:-14,ay:52,az:52,ap:.14,aw:0,ar:.2,...free}]],
    fx:[...stamp(-.16),needle(.02,{on:'tip',size:.13,long:3,back:.6})]}]},
  // Out of the light, caught in passing, once round the hand.
  'swap.spear':{...shown,tail:.4,beats:[{gap:.5,body:[[-.46,{...stand,...over,ay:84,wy:120,spin:0}],[-.24,{...stand,...over,ay:88,wy:0,spin:tau}],...twirl(-.2,.06,side,1,{y:8})],
    fx:[[-.24,'burst',{on:'hilt',size:.7,life:.24}],loop(-.16,{y:1,size:1.2}),[.06,'ring',{on:'feet',flat:true,size:1.3}]]}]}
}
export default {...gale,...relay,...banner,...others}
