import {cut,thrust} from '../kata.js'
import {tuck,dive,split,shot} from '../routine-parts.js'

// A slab of steel. She never waves it: she throws herself in behind it, is dragged round by it,
// plants it, swings on it, kicks it up off the floor and lets it fall home on her shoulder.
//   狮誓  a knight. Upright, square, behind the flat of the blade. Every card ends at attention.
//   天坠  an aerialist. The weight is what lifts her: flips, turns and a long way down.
//   真蓄  the charge. The blade drinks embers while she leans back under it, then one release.
const PI=Math.PI,tau=2*PI,family='greatsword'
// Poses. shoulder: at rest. low: the edge drags behind her. high: all the way back over the head.
const shoulder={ax:-15,ay:35,az:22,ap:2.5,aw:-.2,ar:0,solo:0}
const low={y:25,z:-6,turn:-.85,coil:-.5,lean:.24,bow:.1,ax:-25,ay:4,az:2,ap:-.32,aw:-2.35,ar:-.6}
const high={y:14,z:-15,turn:-.42,coil:-.3,lean:-.2,bow:-.24,nod:.1,ax:-13,ay:55,az:0,ap:3.15,aw:-.2,ar:0}
const planted={x:0,y:3,z:0,turn:0,coil:0,lean:-.03,bow:-.05,tilt:0,bend:0,nod:.06,ax:-4,ay:54,az:33,ap:-1.5,aw:0,ar:0,rx:-13,rz:6,ry:0,rp:0,rw:-.3,lx:13,lz:2,ly:0,lp:0,lw:.3}
const salute={y:1,z:-4,turn:-.05,coil:0,lean:-.04,bow:-.05,nod:.05,ax:-5,ay:36,az:30,ap:1.54,aw:0,ar:PI/2,rx:-9,rz:6,rp:0,lx:9,lz:-7,lp:.05}
const kneel={y:44,z:8,turn:0,coil:0,lean:.16,bow:.18,nod:.16,rx:-13,rz:30,ry:0,rp:0,rw:-.1,lx:12,lz:-34,ly:0,lp:1.18,lw:.1}
const wall={y:31,z:6,turn:-.35,coil:-.1,lean:.2,ax:-15,ay:44,az:36,ap:1.1,aw:.95,ar:0,rx:-14,rz:-36,rp:.4,lx:14,lz:34,lp:0}
// The lens of an ordinary blow: close on the wind-up, wide open as the edge arrives, then let go.
// y0 and y1 are its angles, p0 and p1 its heights.
const eye=(lead,y0,y1,{p0=.02,p1=.06,roll=.07,d0=3.3,d1=2.95,at0=.36,at1=.56,fov=56,rest=.4,far=3.5,up=.3,y2=y1}={})=>shot(
  [-lead,{w:0,yaw:.7,pitch:.14,dist:3.5,fov:42,at:.35,roll:0,up:0}],[-.19,{w:.92,yaw:y0,pitch:p0,dist:d0,fov:47,at:at0,roll,up}],
  [0,{yaw:y1,pitch:p1,dist:d1,fov,at:at1,roll:-roll,up:up*.4},'in'],[rest,{yaw:y2,dist:far,fov:46,roll:0,w:.8,up:up*.5}])
// The blade goes round the grip on its way from one pose to the next. A whole turn later it is as it was.
const twirl=(a,b,turns,p,q,base)=>[[a,p,base],[b,{...q,spin:turns*tau},base],[b+.014,q,base]]
// Embers fall into the edge and it answers, brighter with every stage.
const fire=[0xff5a2c,0xff9340,0xffe2a0]
const charge=(t,k)=>[[t-.24,'scatter',{on:'tip',n:10+7*k,from:.75+.2*k,speed:-2.4-k,life:.42,drag:.6,fall:0,color:fire[k],size:.06}],
  [t,'burst',{on:'tip',size:.5+.38*k,life:.26,color:fire[k]}],[t,'ring',{on:'tip',size:.45+.32*k,life:.3,color:fire[k]}],[t,'sound',{play:'swish'}]]
const steps3=[.35,.95,1.6].map((y,i)=>[.04+.07*i,'ring',{on:'floor',y,flat:true,size:1.05-.14*i,life:.62}])
const quake=(size,t=0)=>[[t,'crack',{on:'floor',size,life:.9+.3*size}],[t,'dust',{on:'floor',size:size*1.35,life:.8}]]
const meteor=t=>[[t-.2,'scatter',{on:'all',y:2.1,n:9,shape:'spark',along:[.35,-1,0],cone:.1,speed:11,size:.1,long:6,drag:.2,life:.34}],[t,'burst',{on:'all',size:.8}],[t+.02,'dust',{on:'all',floor:true,size:1.5}]]
// A bonus hit is answered with another cut, never with the same one again.
const more=(s,gap,o={})=>({extra:true,gap,s,wait:.05,strike:.13,stop:.08,...o,cam:shot([-.15,{w:.9,yaw:1.35,pitch:.04,dist:3.5,fov:50,at:.42,roll:.05,up:.15}],[0,{yaw:1.15,dist:3.1,fov:56,at:.55,roll:-.05},'in'],[.4,{dist:3.6,fov:46,roll:0}])})
const back=gap=>more('kaeshi',gap),round=gap=>more('harai',gap,{go:{turn:[[-.42,0],[-.07,tau,'in']]},arc:{size:2.4,wide:1.1}}),up=gap=>more('maiage',gap,{go:{lift:[[-.02,0],[.16,.6,'out'],[.38,0,'in']]},knock:{push:.1,pop:.35,tilt:.3}})
// Round a point r metres ahead of her, always facing it.
const orbit=(a,b,r)=>{
  const side=[],z=[]
  for(let i=0;i<=10;i++){const t=a+(b-a)*i/10,q=tau*(i/10)**1.25;side.push([t,-r*Math.sin(q),'lin']);z.push([t,r*(1-Math.cos(q)),'lin'])}
  return {side,z,turn:side.map(([t],i)=>[t,tau*(i/10)**1.25,'lin'])}
}

// Judgement. The crown is lit over the mark's head, she waits, and it comes down.
const crown={mute:true,gap:.52,body:[[-.2,{...salute,z:-12,y:9}],[0,{...planted,y:-3,bow:-.16,nod:-.12,solo:1,ax:-12,ay:78,az:12,ap:1.52,ar:PI/2,bx:27,by:14,bz:4,bp:-.6,bw:1.2}]],go:{z:[[-.45,0],[-.1,-.35,'out']]},
  cam:shot([-.1,{w:1,yaw:1.05,pitch:-.24,dist:3.3,fov:54,at:.3,roll:.05,up:.5}]),fx:[[-.04,'burst',{on:'tip',size:1.4,life:.4}],[-.02,'ring',{y:.95,flat:true,size:.75,life:1.1}],[.06,'ring',{y:1.15,flat:true,size:.55,life:1}],[0,'scatter',{on:'tip',n:22,speed:3.4,life:1.3}],[0,'sound',{play:'seal'}]]}
const judgement={gap:.78,s:cut(-.04,-1.25,{lead:'l',wind:{...high,y:-1,z:-14,turn:-.1,coil:-.1,ay:62,ap:2.6},hit:{y:36},out:{...kneel,ay:20,az:42,ap:-.55}}),wait:.22,strike:.11,stop:.2,shake:.085,knock:{push:.6,tilt:.6,hold:.25,span:1.1},arc:{size:3.2,life:.75,tilt:.1},
  go:{z:[[-.2,-.35],[-.02,.1,'in']]},slow:[[-.42,-.14,.42]],
  cam:shot([-.3,{yaw:.8,pitch:-.2,dist:3.3,fov:56,at:.3,roll:.1,up:.45}],[-.12,{yaw:.88,pitch:-.18,at:.35}],[0,{yaw:1.1,pitch:.12,dist:3.2,fov:66,at:.66,roll:-.06,up:0},'in'],[.45,{yaw:1.2,dist:3.9,fov:46,pitch:.12,roll:0,at:.45}]),
  fx:[...quake(2.9),[0,'pillar',{on:'floor',size:.85,high:5,life:.95,power:.7}],...[1,-1].map(k=>[.12,'pillar',{on:'floor',x:1.6*k,z:.5,size:.3,high:3.8,life:.8,power:.8}]),[0,'rush',{life:.45}],[.03,'ring',{on:'floor',flat:true,size:3.3,life:.6}],[.3,'scatter',{on:'floor',y:2.6,n:26,speed:1.6,life:1.6,fall:.7}]]}

const oath={
  // Off the shoulder, one diagonal, and home to the shoulder with a flourish.
  weapon_greatsword:{family,tail:.56,beats:[
    {gap:.56,s:cut(-.8,-1,{wind:{y:9,z:-12,lean:-.06,ap:2.75},out:{y:26}}),wait:.1,strike:.125,stop:.11,shake:.035,knock:{push:.38,tilt:.28},arc:{size:2.2},
      cam:eye(.56,.95,1.1),fx:[[0,'dust',{on:'floor',size:1.5}]]},
    back(.5)],
    after:twirl(.19,.45,1,{},{...shoulder,y:9,turn:-.2,coil:-.1,lean:.04,bow:0},'out')},
  // A salute, all that is left of the shield drawn into the edge, and the mountain opens.
  tech_greatsword:{family,tail:.56,beats:[
    {gap:.76,s:cut(-.04,-1.25,{lead:'l',wind:{...high,y:4,z:-10,turn:-.1,coil:-.1},hit:{y:27},out:{y:40,ap:-.62,bow:.34}}),wait:.07,strike:.12,stop:.17,shake:.07,knock:{push:.55,tilt:.42,hold:.12},arc:{size:2.7,life:.6,tilt:.1},
      body:[[-.6,salute],[-.36,{...salute,ay:39,y:-1}]],go:{f:[[-.34,0],[-.03,1,'io']]},
      cam:shot([-.76,{w:0,yaw:.5,pitch:.1,dist:3.3,fov:42,at:.2,roll:0}],[-.42,{w:1,yaw:1.75,pitch:-.1,dist:2.9,fov:46,at:.12,roll:.03,up:.38}],[-.12,{yaw:1.2,pitch:-.1,dist:3.2,at:.35,roll:.08,up:.2}],[0,{yaw:1.18,pitch:.12,dist:3,fov:62,at:.6,roll:-.06,up:0},'in'],[.45,{dist:3.6,fov:46,roll:0,w:.8}]),
      fx:[[-.5,'ring',{on:'hero',size:1.5,life:.32}],[-.42,'burst',{on:'tip',size:.8,life:.3}],...[0,1,2].map(i=>[.05*i,'crack',{on:'floor',z:-.2+.95*i,size:1.7-.2*i,life:1.3}]),[0,'dust',{on:'floor',size:2.6}],[.02,'rush',{life:.3}]]},
    up(.62)]},
  // The heart: straight in, behind the point, with the whole body on the pommel.
  arts_oath_3:{family,tail:.5,beats:[
    {gap:.62,s:thrust({lead:'r',wind:{y:27,z:-17,turn:-.95,coil:-.5,lean:.02,ax:-25,ay:43,az:-14,ap:.02,aw:.18,ar:1.3,slide:-.15},
      hit:{y:27,z:17,ax:-6,ay:37,az:52,ar:1.3,slide:-.15},out:{z:21,az:53,slide:-.15},flags:{dir:[.5,.05]}}),wait:.17,strike:.09,stop:.14,shake:.04,arc:null,knock:{push:.75,tilt:.34,hold:.1},
      go:{f:[[-.12,0],[-.01,1,'in']],z:[[-.02,0],[.09,.3,'out']]},
      cam:shot([-.62,{w:0,yaw:.7,pitch:.1,dist:3.3,fov:42,at:.3,roll:0}],[-.16,{w:1,yaw:1.5,pitch:-.02,dist:2.9,fov:44,at:.3,roll:.05}],[0,{yaw:1.05,pitch:.03,dist:2.8,fov:62,at:.62,roll:-.05},'in'],[.4,{dist:3.5,fov:45,roll:0,w:.8}]),
      fx:[[-.3,'burst',{on:'tip',size:.6}],[-.1,'dust',{on:'feet',size:1.7}],[0,'rush',{life:.32}],[.01,'ring',{face:0,size:1,life:.4}],[.05,'ring',{face:0,size:1.6,life:.45,away:4}],[0,'scatter',{along:[0,.1,1],cone:.3,n:20,speed:6}]]},
    back(.52)],
    after:[[.2,{y:17,z:2,az:28,ay:34,ap:.2,turn:.1,coil:.1}]]},
  // Nobody passes: the shoulder, the flat, and a full sweep that ends with the way barred.
  arts_oath_5:{family,tail:.66,beats:[
    {gap:.52,s:cut(-1,.1,{lead:'l',wind:{y:26,z:-12,turn:.5,coil:.35,lean:.3,ax:-9,ay:30,az:27,ap:1.3,aw:-.1,ar:PI/2},hit:{y:25,z:14,turn:.85,coil:.4,lean:.34,ax:-9,ay:32,az:32,ap:1.12,aw:-.35,ar:PI/2},
      out:{y:18,z:16,turn:.95,coil:.5,ax:-9,ay:34,az:36,ap:1.15,aw:-.35}}),wait:.1,strike:.1,stop:.1,shake:.045,arc:null,knock:{push:.6,tilt:.3},
      go:{f:[[-.2,0],[-.02,1,'in']],z:[[-.12,0],[0,1.0,'in'],[.1,1.1]]},cam:eye(.52,1.35,1.2,{d1:2.8}),fx:[[-.18,'dust',{on:'feet',size:1.6}],[0,'ring',{face:0,size:1.2,life:.4}]]},
    {gap:.42,s:cut(1.15,.3,{hit:{ar:PI/2}}),strike:.12,stop:.08,knock:{push:.25,tilt:.3},go:{z:[[-.3,1.1],[-.06,.1]]},cam:shot([0,{yaw:1,roll:.06,dist:3}])},
    {gap:.62,s:cut(-1.15,-.1,{wind:{y:26,lean:.1}}),wait:.06,strike:.13,stop:.14,shake:.05,arc:{size:2.5,wide:1.1,life:.55},knock:{push:.55,tilt:.36},go:{z:[[-.5,.1],[-.1,0]],turn:[[-.5,0],[-.07,tau,'in']]},
      cam:shot([-.3,{yaw:1.1,pitch:.2,dist:3.5,at:.45,roll:.05}],[0,{yaw:1.25,pitch:.08,dist:3,fov:60,roll:-.07},'in'],[.45,{dist:3.4,fov:44,roll:0,at:.4}]),
      fx:[[-.3,'dust',{on:'feet',size:1.8}],[.02,'ring',{on:'feet',flat:true,size:2.4,life:.45}],[.34,'ring',{on:'feet',flat:true,size:1.1,life:.4}],[.34,'sound',{play:'guard'}]]}],
    after:[[.36,planted,'guard'],[.5,{...planted,y:4},'guard']]},
  // The crest is three claws. A pounce, and all of them at once.
  arts_oath_7:{family,tail:.46,beats:[
    {gap:.56,s:cut(.85,-1,{lead:'r',wind:{...dive,y:2,bow:-.2,lean:-.06},hit:{y:30},out:{y:39}}),wait:.1,strike:.1,stop:.1,shake:.04,knock:{push:.4,tilt:.36},arc:{size:2.1,life:.55},
      go:{f:[[-.4,0],[-.02,1,'io']],lift:[[-.38,0],[-.19,.62,'out'],[0,0,'in']]},cam:eye(.56,1,1.15,{p0:-.1,d0:3.5,at0:.4,up:.5}),
      fx:[[-.38,'dust',{on:'feet',size:1.4}],...[.42,-.42].map(y=>[-.04,'arc',{y,x:-y*.75,size:1.85,dir:[.85,-1],life:.5,bite:.72}]),[0,'dust',{on:'floor',size:1.8}]]},
    back(.5)]},
  // Round once with the edge in the floor, then up, and the steps of light come up under everyone.
  arts_oath_8:{family,tail:.62,beats:[
    {gap:.74,s:cut(-.2,1.25,{wind:low,out:{...split,y:-3,bow:-.2,ax:-3,ay:66,az:10,ap:1.62,aw:0,bx:30}}),wait:.03,strike:.14,stop:.14,shake:.06,knock:{push:.05,pop:.4,tilt:.3},arc:{size:2.7,life:.6},trace:[[-.6,-.14]],
      go:{turn:[[-.6,0],[-.16,tau,'io']],lift:[[0,0],[.22,.95,'out'],[.34,.98,'lin'],[.56,0,'in']]},
      cam:shot([-.74,{w:0,yaw:.7,pitch:.2,dist:3.6,fov:42,at:.3,roll:0}],[-.22,{w:1,yaw:1.05,pitch:.12,dist:3.5,fov:48,at:.3,roll:.06}],[0,{yaw:1.15,pitch:-.12,dist:3.2,fov:60,at:.52,roll:-.05,up:.1},'in'],[.26,{pitch:-.18,dist:3.7,fov:58,roll:0,at:.5,up:.45}]),
      slow:[[.16,.34,.55]],fx:[[-.4,'dust',{on:'feet',size:1.9}],[-.3,'scatter',{on:'tip',n:8,shape:'spark',speed:3,rise:1}],...steps3,[0,'pillar',{on:'all',floor:true,size:.62,high:3.6,life:.7}],[0,'crack',{on:'floor',size:1.8}],[.05,'scatter',{on:'all',floor:true,along:[0,1,0],n:14,speed:5}]]},
    round(.95)]},
  // A coronation: the blows are the procession, the last one is the crown.
  arts_oath_9:{family,ground:true,tail:.98,most:1.85,beats:[
    {mute:true,gap:.5,body:[[-.12,salute],[0,{...salute,ay:42,y:-2}]],cam:shot([-.5,{w:0,yaw:.6,pitch:.05,dist:3,fov:42,at:.1,roll:0}],[-.05,{w:1,yaw:1.75,pitch:-.08,dist:3.3,fov:48,at:.24,roll:.03,up:.42}]),
      fx:[[-.08,'ring',{on:'hero',size:1.7,life:.4}],[-.05,'burst',{on:'tip',size:1}],[-.05,'scatter',{on:'hero',n:18,speed:3}],[-.05,'sound',{play:'guard'}]]},
    {gap:.42,s:'kudaki',wait:.06,strike:.12,stop:.12,shake:.045,knock:{push:.35,tilt:.3},go:{f:[[-.38,0],[-.02,1,'io']]},cam:shot([-.1,{yaw:1.2,pitch:-.05,dist:3.1,at:.4,roll:.06,up:.25}],[0,{yaw:1.1,pitch:.05,dist:3.1,fov:54,at:.52,roll:-.05,up:.12},'in']),fx:quake(1.2)},
    {gap:.36,s:cut(-.12,1.25),wait:0,strike:.11,stop:.06,knock:{push:.1,pop:.24,tilt:.3},go:{lift:[[-.02,0],[.12,.3,'out'],[.26,0,'in']]},cam:shot([0,{yaw:1.3,pitch:-.12,roll:.05}])},
    {gap:.4,s:'harai',wait:0,strike:.11,stop:.07,arc:{size:2.3,wide:1.1},go:{turn:[[-.32,0],[-.06,tau,'io']]},cam:shot([0,{yaw:1,pitch:.2,roll:-.06}]),fx:[[0,'dust',{on:'feet',size:1.7}]]},
    {gap:.34,s:cut(1,.3,{hit:{ar:PI/2,y:24},wind:{y:27}}),wait:0,strike:.11,stop:.05,cam:shot([0,{yaw:1.4,pitch:.02,roll:.07}])},
    {gap:.38,s:thrust({lead:'r',wind:{slide:-.15,ay:40,ar:1.3},hit:{slide:-.15,ar:1.3},out:{slide:-.15},flags:{dir:[.5,.05]}}),strike:.1,stop:.07,arc:null,knock:{push:.4,tilt:.3},cam:shot([0,{yaw:1.15,pitch:.04,roll:-.04}]),fx:[[0,'ring',{face:0,size:1.1,away:3}]]},
    {gap:.36,s:'gyaku',wait:0,strike:.11,stop:.06,cam:shot([0,{yaw:1.3,pitch:-.03,roll:.05}]),fx:[[0,'dust',{on:'floor',size:1.4}]]},
    crown,judgement,
    {...crown,gap:.62,go:{...crown.go,f:[[-.56,0],[-.24,1,'out']]}},{...judgement,extra:true,solo:true}],
    after:[[.36,{...kneel,ay:20,az:42,ap:-.55}],[.66,planted,'guard'],[.86,{...planted,y:2},'guard']]}
}

// The whole way up, over backwards, a breath, and the whole way down.
const starfall={gap:1.02,s:'otoshi',wait:.2,strike:.12,stop:.2,shake:.075,knock:{push:.7,pop:0,tilt:.55,hold:.2,span:1},arc:{size:3.1,life:.7,wide:.9,tilt:.1},
  body:[[-.74,{...tuck,y:8,lean:.2,ax:-20,ay:30,az:4,ap:.4,aw:-1.4}]],
  go:{lift:[[-.98,1.4],[-.42,2.5,'out'],[-.24,2.5,'lin'],[0,0,'in']],flip:[[-.86,0],[-.36,-tau,'io']]},
  cam:shot([-.9,{w:1,yaw:1.1,pitch:-.2,dist:3.4,fov:52,at:.3,roll:0,up:.25}],[-.36,{yaw:.8,pitch:-.2,dist:4.5,fov:62,at:.4,roll:.12,up:.62}],[-.13,{yaw:.88,pitch:-.16,dist:4.2,at:.45,roll:.09,up:.4}],
    [0,{yaw:1.05,pitch:.1,dist:3.2,fov:66,at:.66,roll:-.07,up:0},'in'],[.5,{dist:4,fov:46,pitch:.2,roll:0,at:.55}]),
  slow:[[-.4,-.13,.4]],
  fx:[[-.36,'burst',{on:'tip',size:1.5,life:.4}],[-.34,'ring',{on:'tip',size:1.2}],...quake(2.6),
    [.02,'pillar',{on:'floor',size:.95,high:4.6,life:.85}],[0,'rush',{life:.45}],[.03,'ring',{on:'floor',flat:true,size:3.2,life:.55}]]}

const zenith={
  // The blade lies on the floor. A boot sends it up, the mark goes with it, and so does she.
  arts_zenith_1:{family,tail:.62,beats:[
    {gap:.6,s:cut(.15,1.25,{lead:'r',wind:{y:19,z:-7,turn:-.2,coil:-.1,lean:.16,ax:-6,ay:9,az:32,ap:-.6,aw:-.15,ar:0,rx:-7,rz:-30,rp:.7,lx:12,lz:14,lp:0},hit:{y:5,z:3,lean:-.1,bow:-.1,rz:52,ry:46,rp:-.5,lz:-4,lp:0},
      out:{...tuck,y:0,bow:-.3,ax:-2,ay:58,az:16,ap:1.9}}),wait:.1,strike:.11,stop:.09,knock:{push:.08,pop:.5,tilt:.3},arc:{size:2.4,life:.5},
      go:{f:[[-.5,0],[-.14,1,'io']],lift:[[.0,0],[.2,1.15,'out'],[.44,0,'in']],flip:[[.03,0],[.42,-tau,'io']],z:[[.02,0],[.42,-.55],[.6,0]]},
      cam:shot([-.6,{w:0,yaw:.8,pitch:.12,dist:3.3,fov:42,at:.35,roll:0}],[-.16,{w:1,yaw:1.2,pitch:-.02,dist:2.9,fov:46,at:.38,roll:.08}],[.02,{pitch:-.14,dist:3.1,fov:60,at:.5,roll:-.05,up:.15},'in'],[.3,{dist:3.8,fov:54,pitch:-.08,roll:0,w:.9,up:.4}]),
      fx:[[-.2,'scatter',{on:'tip',n:8,shape:'spark',speed:3,rise:1.5}],[-.05,'dust',{on:'feet',size:1.5}],[0,'scatter',{on:'feet',n:12,along:[0,1,0],speed:4.6}],[.42,'dust',{on:'feet',size:1.4}]]},
    round(.85)]},
  // Up with the mark, over once like a wheel, and down through it. Two stars, one after the other.
  arts_zenith_2:{family,tail:.5,aerial:true,beats:[
    {gap:.58,s:cut(-.3,1.25,{wind:low,out:{...dive,bow:-.2}}),wait:.07,strike:.13,stop:.07,knock:{push:.08,pop:.42,tilt:.3},arc:{size:2.3},go:{lift:[[-.03,0],[.24,1.5,'out']]},
      cam:eye(.58,1.05,1.2,{p0:.02,p1:-.14,rest:.26,far:3.9,fov:60,up:.1}),fx:[[-.02,'dust',{on:'feet',size:1.8}]]},
    more('harai',.34,{strike:.1,wait:0,go:{lift:[[-.1,1.5],[0,1.5]]}}),
    {gap:.66,s:cut(.02,-1.25,{wind:{...tuck,y:4,bow:.1,ax:-6,ay:60,az:12,ap:1.9,aw:0},hit:{y:20},out:{y:44,bow:.36}}),wait:.2,strike:.1,stop:.14,shake:.06,trace:[[-.42,0]],knock:{push:.5,pop:0,tilt:.5,hold:.12,span:.8},arc:{size:2.9,life:.6,tilt:.1},
      go:{lift:[[-.42,1.5],[-.26,1.95,'out'],[0,.75,'in'],[.07,0,'lin']],flip:[[-.45,0],[-.07,tau,'io']]},
      cam:shot([-.26,{yaw:1.4,pitch:-.12,dist:3.7,fov:58,at:.4,roll:.08,up:.4}],[0,{yaw:1.1,pitch:.06,dist:3.3,fov:64,at:.55,roll:-.06,up:0},'in'],[.35,{dist:3.7,fov:48,roll:0,at:.45,up:-.1}]),
      fx:[[-.2,'burst',{on:'tip',size:.9}],...quake(2,.06),[.06,'ring',{on:'floor',flat:true,size:2.2,life:.45}]]}]},
  // The sword is the pole: she swings round it boots first, then tears it out of the floor.
  // Against a mark already up there the same card is a climb, cut by cut, into the clouds.
  arts_zenith_4:{family,tail:.56,most:1.22,aerial:true,beats:[
    {mute:true,gap:.36,body:[[-.02,{...planted,y:14,ay:58,az:44}]],go:{f:[[-.34,0],[-.02,1,'io']]},fx:[[-.02,'dust',{on:'feet',size:1.1}],[-.02,'sound',{play:'guard'}]],
      cam:shot([-.36,{w:0,yaw:.8,pitch:.12,dist:3.4,fov:42,at:.35,roll:0}],[0,{w:1,yaw:1.1,pitch:-.02,dist:3,fov:48,at:.4,roll:.05}])},
    {solo:true,gap:.58,s:cut(-.15,1.25,{wind:{...low,turn:-.3,coil:-.3,ax:-12,az:16,aw:-1.2},out:{...split,bow:-.24,ay:62,ap:1.75}}),wait:.01,strike:.12,stop:.1,knock:{push:.08,pop:.5,tilt:.32},arc:{size:2.5,life:.55},
      body:[[-.5,{...planted,y:4,ay:44,az:42,tilt:.35,rx:-52,rz:-12,ry:42,rp:.3,lx:-22,lz:-26,ly:34,lp:.8},'guard'],[-.22,{...planted,y:6,ay:46,az:42,tilt:.3,rx:-54,rz:2,ry:44,rp:.2,lx:-26,lz:-20,ly:32,lp:.8},'guard']],
      go:{...orbit(-.52,-.16,.44),lift:[[-.54,0],[-.42,.42,'out'],[-.22,.36],[-.1,0,'in'],[.0,0],[.22,.9,'out'],[.5,0,'in']]},cam:shot([-.2,{yaw:1.3,pitch:-.02,dist:3,roll:.08}],[.02,{yaw:1.1,pitch:-.16,dist:3.2,fov:60,at:.52,roll:-.05,up:.1},'in'],[.3,{dist:3.8,fov:52,roll:0,up:.4}]),
      fx:[[-.34,'tap'],[-.34,'arc',{on:'hero',dir:[-1,0],size:1.1,tilt:0,life:.35}],...quake(1.3,-.04),[0,'scatter',{on:'feet',n:14,along:[0,1,0],speed:4.6}]]},
    ...[['harai',1.35],['kaeshi',1.5],[cut(-.4,1.2),1.6],['gyaku',1.7]].map(([s,y],i)=>({gap:.28,s,wait:0,strike:.1,stop:.04,knock:{push:.07,pop:.14,tilt:.2},go:{lift:[[-.2,y-.12],[0,y]],...(i===1&&{turn:[[-.24,0],[-.05,-tau]]})},cam:shot([0,{yaw:[1.35,1.1,1.45,1][i],pitch:-.12,dist:3.5,fov:52,at:.5,up:.25,roll:[.06,-.05,.07,-.06][i]}])})),
    {gap:.46,s:'maiage',strike:.12,wait:.05,stop:.12,arc:{size:2.7,life:.6},knock:{push:.15,pop:.4,tilt:.4},go:{lift:[[-.3,1.6],[.12,2.1,'out'],[.42,0,'in']],turn:[[-.42,0],[-.06,tau,'io']]},cam:shot([0,{yaw:1.15,pitch:-.16,dist:3.7,fov:60,roll:-.06,up:.4},'in'],[.4,{dist:3.9,fov:48,roll:0,pitch:.05,up:.1}]),fx:[[0,'ring',{size:1.8}],[.42,'dust',{on:'feet',size:1.6}]]}]},
  // Reap, let go, and catch it out of the air: the blade itself is the seed.
  arts_zenith_5:{family,tail:.72,beats:[
    {gap:.54,s:cut(-.75,1,{wind:{...low,y:29},hit:{y:16},out:{y:2,bow:-.16,ax:20,ay:64,az:16,ap:1.5,aw:.2}}),wait:.07,strike:.12,stop:.08,knock:{push:.12,pop:.44,tilt:.3},arc:{size:2.3,life:.5},trace:[[.1,.5]],
      go:{lift:[[.2,0],[.4,.6,'out'],[.58,0,'in']],turn:[[.08,0],[.42,tau,'io']]},
      cam:shot([-.54,{w:0,yaw:.7,pitch:.14,dist:3.5,fov:42,at:.35,roll:0,up:0}],[-.19,{w:.92,yaw:1.05,pitch:.04,dist:3.3,fov:47,at:.36,roll:.07}],[0,{yaw:1.2,pitch:-.06,dist:3.2,fov:58,at:.42,roll:-.06,up:.05},'in'],[.24,{yaw:1.4,dist:4.1,fov:56,at:.3,roll:0,up:.5}],[.6,{dist:3.8,fov:48,up:.2}]),
      fx:[[-.03,'dust',{on:'feet',size:1.5}],...[.14,.22,.3].map(t=>[t,'scatter',{on:'tip',n:5,speed:1.4}]),[.45,'burst',{on:'hilt',size:.8}],[.45,'sound',{play:'guard'}]]},
    up(.9)],
    after:[[.12,{y:4,turn:.2,coil:0,ax:-8,ay:62,az:20,ap:1.4,aw:0,ar:0,wy:12,spin:0}],[.29,{y:8,ax:-10,ay:58,az:18,ap:1.45,aw:0,ar:0,solo:1,wy:120,wz:14,spin:-1.4*tau}],[.45,{...split,y:-3,turn:0,ax:-14,ay:82,az:12,ap:1.5,aw:0,ar:0,solo:1,wy:0,spin:-2*tau,bx:28,by:20,bz:0}],[.464,{...split,y:-3,turn:0,ax:-14,ay:82,az:12,ap:1.5,aw:0,ar:0,solo:1,wy:0,spin:0,bx:28,by:20,bz:0}]]},
  // Only for a mark in the air: over it, round once, and the flat sends it through the floor.
  arts_zenith_6:{family,tail:.56,aerial:true,beats:[
    {gap:.68,s:cut(-.25,-1.25,{wind:{...split,y:0,bow:-.3,lean:-.12,ax:-12,ay:62,az:2,ap:2.7,aw:-.3},hit:{...dive,y:8,ar:PI/2},out:{...dive,y:10,bow:.45,ap:-1.2,ay:4,az:30}}),wait:.13,strike:.11,stop:.15,shake:.06,knock:{push:.35,pop:0,tilt:.6,hold:.15,span:.8},arc:{size:2.8,life:.6,tilt:.1},
      go:{f:[[-.6,0],[-.1,1,'io']],lift:[[-.52,0],[-.24,1.85,'out'],[-.12,1.85,'lin'],[0,1.3,'in'],[.16,1.2,'out'],[.4,0,'in']],turn:[[-.5,0],[-.2,tau,'io']]},
      cam:shot([-.68,{w:0,yaw:.8,pitch:.1,dist:3.5,fov:44,at:.4,roll:0}],[-.2,{w:1,yaw:1.15,pitch:-.14,dist:3.6,fov:58,at:.45,roll:.1,up:.35}],[0,{yaw:1.25,pitch:-.02,dist:3.4,fov:64,at:.5,roll:-.07,up:.1},'in'],[.3,{dist:3.8,fov:52,pitch:.1,roll:0,up:-.05}]),
      fx:[[-.52,'dust',{on:'feet',size:1.6}],...quake(2.3,.09),[.09,'pillar',{on:'floor',size:.3,high:5,life:.7}],[.09,'ring',{on:'floor',flat:true,size:2.3}],[.4,'dust',{on:'feet',size:1.4}]]},
    round(.82)]},
  // Out of sight, then a line of light with her at the end of it, point first.
  arts_zenith_7:{family,tail:.7,aerial:true,beats:[
    {gap:.92,s:cut(-.05,-1.25,{wind:{...tuck,y:-2,turn:0,coil:0,lean:.1,bow:-.1,ax:-6,ay:66,az:20,ap:-1.35,aw:0,ar:0},hit:{...tuck,y:14,turn:0,coil:0,lean:.2,bow:.12,ax:-5,ay:44,az:30,ap:-1.3,aw:0,ar:0},
      out:{...kneel,turn:0,coil:0,ax:-5,ay:34,az:42,ap:-1.1,aw:0,ar:0}}),wait:.24,strike:.14,stop:.18,shake:.075,arc:null,knock:{push:.15,pop:0,tilt:.6,hold:.2,span:.9},
      go:{f:[[-.86,0],[-.4,1,'io']],z:[[-.6,0],[-.2,1.5]],lift:[[-.76,0],[-.42,3.1,'out'],[-.17,3.3,'lin'],[0,1.0,'in'],[.05,0,'lin'],[.42,0],[.52,.3,'out'],[.64,0,'in']],turn:[[-.74,0],[-.3,-tau,'out']]},
      cam:shot([-.92,{w:0,yaw:.8,pitch:.12,dist:3.5,fov:44,at:.4,roll:0}],[-.42,{w:1,yaw:.95,pitch:-.2,dist:5,fov:66,at:.42,roll:.08,up:.75}],[-.14,{yaw:1.05,pitch:-.16,up:.6}],[0,{yaw:1.2,pitch:.08,dist:3.3,fov:66,at:.7,roll:-.07},'in'],[.45,{dist:3.9,fov:46,roll:0,at:.6,pitch:.16}]),
      slow:[[-.36,-.15,.5]],fx:[[-.76,'dust',{on:'feet',size:2}],[-.3,'burst',{on:'tip',size:1.6,life:.35}],[0,'pillar',{on:'floor',size:.42,high:6,life:.7}],[.04,'scatter',{on:'floor',n:26,along:[0,1,0],cone:.8,speed:5.5}],...quake(2.7,.04),[.04,'ring',{on:'floor',flat:true,size:2.8,life:.55}],[0,'rush',{life:.35}]]},
    up(.98)]},
  // She is the storm: two turns in the air, a meteor for everyone each time, then the last falls with her.
  arts_zenith_8:{family,tail:.62,aerial:true,beats:[
    {gap:.6,s:cut(-1.15,.1,{out:{...dive,y:4}}),wait:.05,strike:.12,stop:.06,arc:{size:2.4,wide:1.15,tilt:.3},trace:[[-.36,0]],go:{lift:[[-.44,0],[-.1,1.15,'out'],[.1,1.25,'lin']],turn:[[-.42,0],[-.05,tau,'in']]},
      cam:eye(.6,1,1.15,{p0:.1,p1:.2,d0:3.7,d1:3.6,rest:.3,fov:58,up:.3,far:3.8}),fx:[[-.44,'dust',{on:'feet',size:1.9}],...meteor(0)]},
    {gap:.44,s:cut(-1.1,-.35,{hit:{...split,y:6}}),strike:.12,stop:.06,arc:{size:2.5,wide:1.15,tilt:.3},trace:[[-.34,0]],go:{lift:[[-.3,1.25],[0,1.6]],turn:[[-.38,0],[-.05,tau,'io']]},cam:shot([0,{yaw:1.35,pitch:.16,roll:.06,up:.35}]),fx:meteor(0)},
    {gap:.66,s:cut(-.2,-1.25,{wind:{...tuck,y:2,bow:-.2,ay:60,az:6,ap:2.4},hit:{y:34},out:{y:46,bow:.4}}),wait:.18,strike:.11,stop:.17,shake:.07,trace:[[-.45,-.2]],arc:{size:3,life:.65,tilt:.1},knock:{push:.55,tilt:.5,hold:.12,span:.8},
      go:{lift:[[-.5,1.6],[-.3,2.05,'out'],[-.16,1.95,'lin'],[0,0,'in']],roll:[[-.52,0],[-.16,-tau,'io']]},
      cam:shot([-.2,{yaw:1.05,pitch:-.16,dist:3.7,fov:62,at:.42,roll:.1,up:.35}],[0,{yaw:1.15,pitch:.12,dist:3.4,fov:66,at:.6,roll:-.06,up:0},'in'],[.4,{dist:4,fov:46,roll:0,pitch:.16}]),
      fx:[...meteor(0),...quake(2.5),[.02,'ring',{on:'floor',flat:true,size:3,life:.5}],[0,'rush',{life:.3}]]}]},
  // She goes up with the mark, turns it over four times in the air and brings the whole sky down.
  arts_zenith_9:{family,tail:.8,most:1.9,aerial:true,beats:[
    {gap:.72,s:'maiage',wait:.12,strike:.13,stop:.09,knock:{push:.1,pop:.5,tilt:.3},arc:{size:2.4,life:.5},
      go:{f:[[-.5,0],[-.03,1,'io']],lift:[[-.04,0],[.26,1.25,'out']],turn:[[.01,0],[.27,-tau,'out']]},
      cam:shot([-.72,{w:0,yaw:.7,pitch:.1,dist:3.4,fov:44,at:.4,roll:0}],[-.2,{w:1,yaw:1.15,pitch:-.12,dist:2.8,fov:50,at:.4,roll:.08}],[.02,{pitch:-.2,dist:3.1,fov:60,at:.5,roll:-.06,up:.1},'in'],[.24,{dist:3.7,up:.35}]),
      fx:[[-.02,'dust',{on:'feet',size:2}],[0,'scatter',{on:'feet',n:16,along:[0,1,0],speed:4.4}]]},
    {gap:.3,s:'harai',strike:.1,stop:.045,go:{lift:[[-.25,1.25],[0,1.3]]},cam:shot([0,{yaw:1.42,pitch:-.08,dist:3.3,fov:52,at:.5,roll:-.04,up:.25},'out']),knock:{push:.1,pop:.12,tilt:.2}},
    {gap:.27,s:'age',strike:.1,stop:.045,go:{lift:[[-.22,1.3],[0,1.42]]},cam:shot([0,{yaw:1.2,pitch:-.14,roll:.05}]),knock:{push:.06,pop:.2,tilt:.2}},
    {gap:.27,s:'kaeshi',strike:.1,stop:.045,go:{lift:[[-.22,1.42],[0,1.36]]},cam:shot([0,{yaw:1.45,pitch:-.1,roll:-.08}]),knock:{push:.1,pop:.12,tilt:.2}},
    {gap:.3,s:'gyaku',strike:.1,stop:.06,go:{lift:[[-.25,1.36],[0,1.4]],turn:[[-.26,0],[-.04,tau]]},cam:shot([0,{yaw:1.05,pitch:-.02,dist:3.2,roll:.08}]),knock:{push:.12,pop:.1,tilt:.25}},
    starfall,
    {...starfall,gap:1.2,extra:true,solo:true,go:{...starfall.go,f:[[-1.14,0],[-.6,1,'io']],lift:[[-1.02,0],[-.42,2.5,'out'],[-.24,2.5,'lin'],[0,0,'in']]}}]}
}

const lastlight={
  // A plain cut with all of her weight in it: a long look over the shoulder, one step, and it stops dead.
  arts_lastlight_1:{family,tail:.5,beats:[
    {gap:.68,s:cut(-.35,-1.2,{wind:high}),wait:.19,strike:.12,stop:.14,shake:.045,knock:{push:.42,tilt:.32},arc:{size:2.3,life:.5},go:{f:[[-.5,0],[-.02,1,'io']]},
      cam:eye(.68,1.05,.98,{p0:-.04}),fx:[...charge(-.24,0),...quake(1.4)]},
    round(.58)]},
  // Dragged up out of the floor in one burning line, and carried away on the shoulder without a look back.
  arts_lastlight_2:{family,tail:.66,beats:[
    {gap:.62,s:cut(-.55,1.15,{wind:{...low,y:31,z:-14,lean:.1},out:{y:6,ax:16,ay:58,az:4,ap:2.1,aw:.5}}),wait:.14,strike:.12,stop:.13,shake:.035,knock:{push:.3,pop:.22,tilt:.34},arc:{size:2.6,life:.75},
      go:{turn:[[.05,0],[.26,PI,'out'],[.48,PI],[.62,tau]],z:[[-.06,0],[.02,.15],[.3,-.1]]},cam:eye(.62,1.25,.95,{p0:0,p1:-.04,rest:.36,far:3.1,at0:.3,at1:.5,y2:.42,up:.2}),
      fx:[...charge(-.22,1),[-.1,'scatter',{on:'tip',n:12,shape:'spark',speed:4,rise:1}],[.03,'scatter',{along:[.4,1,.1],cone:.4,n:26,speed:5,life:1.1}],[.02,'dust',{on:'floor',size:1.7}]]},
    back(.95)],
    after:[[.24,{...shoulder,y:3,turn:-.1,coil:0,lean:-.02,bow:-.04,rx:-10,rz:12,lx:11,lz:-12,lp:.1},'guard'],[.46,{...shoulder,y:5,turn:-.1,coil:0,lean:0,bow:-.02,rx:-10,rz:12,lx:11,lz:-12,lp:.1},'guard']]},
  // She is past before the mark has turned. The lamp is lit behind her a moment later.
  arts_lastlight_3:{family,tail:.86,beats:[
    {gap:.54,s:cut(-1.15,.04,{wind:{...low,y:33,z:-10,lean:.34},hit:{y:32,lean:.36},out:{y:37,lean:.3,coil:.8,turn:.7}}),wait:.12,strike:.1,stop:.07,knock:{push:.05,tilt:.2},arc:{size:2.4,wide:1.15,tilt:.12},trace:[[-.1,.2]],
      go:{f:[[-.12,0],[-.02,1,'in']],z:[[-.03,0],[0,.4,'lin'],[.12,3,'out'],[.42,3.1,'lin'],[.8,0,'io']],side:[[-.03,0],[.02,-.35],[.45,-.3],[.7,0]],lift:[[.42,0],[.61,1.75,'out'],[.8,0,'in']],flip:[[.44,0],[.78,-tau,'io']]},
      cam:shot([-.54,{w:0,yaw:.8,pitch:.1,dist:3.4,fov:42,at:.35,roll:0}],[-.12,{w:1,yaw:1.2,pitch:-.04,dist:3,fov:46,at:.4,roll:.05}],[.1,{yaw:1.35,pitch:.02,dist:3.2,fov:58,at:.7,roll:-.05},'out'],[.4,{yaw:1.6,dist:3.4,fov:48,roll:0,at:.62,up:0}],[.62,{yaw:1.45,at:.5,dist:3.9,up:.5}],[.8,{yaw:1.3,at:.45,up:.1}]),
      fx:[...charge(-.18,0),[-.06,'rush',{life:.26}],[.02,'dust',{on:'feet',size:1.6}],[.34,'burst',{on:'floor',y:1,size:1.7,life:.45,color:fire[1]}],[.34,'ring',{on:'floor',y:1,size:1.5}],[.34,'pillar',{on:'floor',size:.45,high:2.8,life:.55}],[.34,'scatter',{on:'floor',y:1,n:26,speed:4.6}],[.34,'shake',{size:.04}],[.34,'sound',{play:'critical'}],[.8,'dust',{on:'feet',size:1.5}]]},
    round(1.2)],
    after:[[.36,{y:36}],[.6,{...tuck,y:4,turn:0,coil:0,ax:-15,ay:30,az:24,ap:1.4,aw:-.4},'guard']]},
  // Two wicks. The first is lit in passing, its weight carries her round into the second.
  arts_lastlight_5:{family,tail:.52,beats:[
    {gap:.52,s:cut(1.1,-.3,{wind:{y:22}}),wait:.1,strike:.12,stop:.07,cam:eye(.52,1.2,1.05,{rest:.3,far:3.2}),fx:charge(-.18,0)},
    round(.5),
    {gap:.68,s:cut(-.75,-1.1,{wind:{...high,turn:-.6,coil:-.5},out:{y:36}}),wait:.17,strike:.11,stop:.15,shake:.055,knock:{push:.5,tilt:.38,hold:.1},arc:{size:2.7,life:.6},
      go:{turn:[[-.56,0],[-.26,-tau,'io']]},cam:shot([-.2,{yaw:1.45,pitch:-.08,dist:3.2,at:.33,roll:.08,up:.25}],[0,{yaw:1,pitch:.08,dist:3,fov:60,at:.56,roll:-.06,up:.05},'in'],[.36,{dist:3.5,fov:45,roll:0}]),fx:[...charge(-.22,1),...quake(1.7),[0,'scatter',{n:16,speed:4.4}]]}]},
  // Thrown round twice at the end of her arms, faster each time, until the fire closes into a ring.
  arts_lastlight_6:{family,tail:.56,beats:[
    {gap:.86,s:cut(-1.2,.02,{wind:{y:20,z:-6,lean:-.16,bow:-.05,ax:-32,ay:22,az:18,ap:.02,aw:-1.75},hit:{y:20,lean:.02},out:{y:24,lean:.18}}),wait:.02,strike:.12,stop:.15,shake:.055,knock:{push:.55,tilt:.36},arc:{size:2.9,wide:1.15,life:.6,tilt:.1},trace:[[-.62,0]],
      body:[[-.68,{...low,y:24}],[-.44,{y:17,z:-7,turn:-.5,lean:-.18,bow:-.05,ax:-33,ay:14,az:22,ap:0,aw:-1.5,ar:-1}]],go:{f:[[-.72,0],[-.05,1,'io']],turn:[[-.7,0],[-.36,tau,'in'],[-.05,2*tau,'lin']]},
      cam:shot([-.86,{w:0,yaw:.7,pitch:.22,dist:3.7,fov:42,at:.3,roll:0}],[-.4,{w:1,yaw:.95,pitch:.26,dist:3.4,fov:48,at:.25,roll:.06}],[0,{yaw:1.2,pitch:.12,dist:3.2,fov:62,at:.5,roll:-.07},'in'],[.42,{dist:3.9,fov:46,roll:0,pitch:.2}]),
      fx:[...[-.5,-.27].map((t,i)=>[t,'arc',{on:'hero',dir:[-1,0],size:1.5+.4*i,wide:1.1,tilt:.05,life:.4,color:fire[i]}]),[-.42,'dust',{on:'feet',size:1.7}],[-.12,'burst',{on:'tip',size:1,color:fire[1]}],[0,'ring',{on:'feet',flat:true,y:.5,size:3.1,life:.55}],[.04,'ring',{on:'feet',flat:true,size:2.3,life:.6,color:fire[1]}],[0,'scatter',{on:'hero',flat:true,n:46,from:1.6,speed:4.6,swirl:2,life:.9}],[0,'burst',{on:'all',size:1}]]},
    back(.55)],
    after:[[.24,{y:33,z:10,coil:.8,ax:24,ay:12,az:16,ap:-.5,aw:1.9}]]},
  // Planted like a tree. The fire runs through the roots and flowers under everyone.
  arts_lastlight_8:{family,tail:.72,beats:[
    {gap:.84,s:cut(-.03,-1.25,{lead:'r',wind:{y:-3,z:-8,turn:0,coil:0,lean:-.1,bow:-.26,nod:.1,ax:-5,ay:80,az:18,ap:-1.32,aw:0,ar:0,rx:-10,rz:15,lx:10,lz:-16,lp:.4},hit:{...kneel,y:34,ax:-5,ay:46,az:40,ap:-1.1,aw:0,ar:0},out:{...kneel,ax:-5,ay:40,az:41,ap:-1.05,aw:0,ar:0}}),
      wait:.24,strike:.11,stop:.18,shake:.07,arc:null,knock:{push:.3,pop:.2,tilt:.5,hold:.12,span:.9},go:{z:[[-.13,0],[0,.75,'in'],[.4,.75],[.62,0]]},
      cam:shot([-.84,{w:0,yaw:.6,pitch:.08,dist:3.2,fov:42,at:.2,roll:0}],[-.24,{w:1,yaw:1.65,pitch:-.12,dist:2.9,fov:50,at:.2,roll:.07,up:.12}],[0,{yaw:1.2,pitch:.12,dist:3.2,fov:64,at:.55,roll:-.06},'in'],[.45,{dist:4.1,fov:46,roll:0,pitch:.18,at:.5}]),
      fx:[...charge(-.52,1),...charge(-.24,2),...quake(2.6),[.05,'pillar',{on:'all',floor:true,size:.6,high:3.6,life:.8}],[.1,'pillar',{on:'floor',x:.95,z:.5,size:.34,high:2.6,life:.7}],[.16,'pillar',{on:'floor',x:-.95,z:.4,size:.34,high:2.2,life:.7}],[.05,'scatter',{on:'all',floor:true,along:[0,1,0],cone:.9,n:26,speed:4.6,life:1.2}],[0,'rush',{life:.3}]]},
    up(.95)],
    after:[[.34,{...kneel,y:46,ax:-5,ay:40,az:41,ap:-1.05}]]},
  // Everything so far was kindling. She goes back as far as the weight will take her, and stays there.
  arts_lastlight_9:{family,ground:true,tail:1.02,most:1.55,beats:[
    {gap:.72,s:cut(-.5,-1.2,{wind:high}),wait:.16,strike:.12,stop:.11,shake:.04,cam:eye(.72,1.2,1,{p0:-.06,rest:.3,far:3.3}),fx:[...charge(-.24,0),...quake(1.2)]},
    {gap:.4,s:'kaeshi',wait:0,strike:.11,stop:.05,arc:{size:2.2},cam:shot([0,{yaw:1.3,roll:.06,pitch:.02}]),fx:[[-.1,'burst',{on:'tip',size:.6,color:fire[0]}]]},
    {gap:.46,s:'harai',wait:0,strike:.11,stop:.07,arc:{size:2.5,wide:1.1},trace:[[-.36,0]],go:{turn:[[-.4,0],[-.06,tau,'in']]},cam:shot([0,{yaw:1.05,pitch:.22,dist:3.2,roll:-.06}]),fx:[[-.1,'burst',{on:'tip',size:.8,color:fire[1]}],[0,'ring',{on:'feet',flat:true,size:2,life:.4}]]},
    {gap:.38,s:'gyaku',wait:0,strike:.11,stop:.06,cam:shot([0,{yaw:1.35,pitch:.02,dist:2.9,roll:.06}]),fx:[[0,'dust',{on:'floor',size:1.5}]]},
    {gap:.42,s:cut(-.4,1.2),wait:0,strike:.11,stop:.08,arc:{size:2.5},knock:{push:.15,pop:.32,tilt:.36},go:{lift:[[-.02,0],[.14,.35,'out'],[.3,0,'in']]},cam:shot([0,{yaw:1.1,pitch:-.12,roll:-.05}]),fx:[[-.1,'burst',{on:'tip',size:.9,color:fire[1]}]]},
    {mute:true,gap:.5,body:[[-.02,{...low,y:30,z:-12,lean:.05}]],go:{z:[[-.36,0],[-.06,-.75,'out']],lift:[[-.36,0],[-.22,.28,'out'],[-.08,0,'in']]},fx:[[-.06,'dust',{on:'feet',size:1.7}],...charge(.02,0)],cam:shot([0,{yaw:1.3,pitch:-.02,dist:3.1,fov:46,at:.12,roll:.04}])},
    {gap:1.12,s:cut(-.12,-1.25,{lead:'r',wind:{...high,y:22,z:-24,lean:-.36,bow:-.34,coil:-.42,turn:-.5,ay:57,az:-8,ap:3.55,rz:22,lz:-30,lp:.1},hit:{y:33,z:16},out:{y:47,z:18,bow:.46,ap:-.5}}),wait:.55,strike:.1,stop:.2,shake:.12,knock:{push:1.25,pop:.12,tilt:.75,hold:.28,span:1.2},arc:{size:3.7,life:.85,tilt:.1},
      go:{z:[[-.15,-.75],[-.01,.12,'in']]},slow:[[-.42,-.12,.36]],
      cam:shot([-.62,{yaw:1.65,pitch:-.12,dist:3,fov:50,at:.14,roll:.07,up:.2}],[-.13,{yaw:1.3,pitch:-.18,dist:2.8,fov:54,at:.16,roll:.12,up:.25}],[0,{yaw:1.12,pitch:.12,dist:3.5,fov:68,at:.62,roll:-.08,up:0},'in'],[.55,{yaw:1.25,dist:4.2,fov:48,pitch:.18,roll:0,at:.5}]),
      fx:[...charge(-.72,1),...charge(-.4,2),...[[1,1.75],[-1,1.75],[1,1.15],[-1,1.15]].map(([k,size])=>[-.36,'arc',{on:'hero',y:1.55,x:.35*k,z:-.95,face:PI,dir:[.5*k,1],size,life:.62,color:fire[size>1.5?1:2],bite:.5}]),[-.36,'scatter',{on:'hero',n:30,speed:3.4,life:1.2}],[-.36,'sound',{play:'seal'}],
        ...quake(3.4),[.06,'crack',{on:'floor',z:1.5,size:2.4,life:1.8}],[0,'burst',{size:3.2,life:.5,color:fire[2]}],[0,'pillar',{on:'floor',size:1.15,high:6.5,life:1,power:.68}],[0,'rush',{life:.55}],[.02,'ring',{on:'floor',flat:true,size:4,life:.6}],[.1,'ring',{on:'floor',flat:true,y:.6,size:3,life:.6,color:fire[1]}],[.06,'scatter',{on:'floor',along:[0,1,0],cone:1.1,n:60,speed:7,life:1.7}]]}],
    after:[[.55,{y:45,bow:.42}],[.78,{y:22,z:4,lean:.12,bow:.05,ax:-8,ay:24,az:32,ap:.3}]]}
}

// Cards that are not a swing. The last beat is the moment the effect appears.
const show=(gap,body,fx,o={})=>({family,gesture:true,tail:.46,beats:[{gap,body,fx,cam:shot([-gap,{w:0,yaw:.7,pitch:.1,dist:3.1,fov:42,at:.1,roll:0}],[0,{w:.9,yaw:1.15,pitch:-.03,dist:3.1,fov:46,at:.1,roll:.03,up:.32}]),...o}],after:o.after})
const gestures={
  // Once round the wrist and down in front of her: whatever comes next, she is standing here.
  'aid.greatsword':show(.42,twirl(-.3,-.06,1,{y:8,turn:-.1,coil:0,ax:-17,ay:44,az:30,ap:1.2,aw:-.1,ar:0,solo:1},{...planted}),[[-.04,'ring',{on:'feet',flat:true,size:1.3}],[-.04,'dust',{on:'feet',size:1.1}],[0,'scatter',{on:'hero',n:12,speed:2.4}]],{after:[[.16,planted,'guard']]}),
  // It comes down out of the dark. She does not look, only puts up a hand.
  'swap.greatsword':show(.46,[[-.448,{y:4,turn:0,coil:0,ax:-14,ay:40,az:20,ap:1.5,aw:0,ar:0,solo:1,wy:340}],...twirl(-.44,-.02,2,{y:4,turn:0,coil:0,ax:-14,ay:40,az:20,ap:1.5,aw:0,ar:0,solo:1,wy:340},{y:-3,turn:0,coil:0,bow:-.14,nod:-.1,ax:-14,ay:80,az:12,ap:1.5,aw:0,ar:0,solo:1,bx:26,by:12,bz:4}).slice(1),[.08,{y:15,turn:-.1,ax:-13,ay:62,az:16,ap:1.8,aw:0,solo:1,bx:26,by:14,bz:4}]],
    [[-.02,'burst',{on:'hilt',size:.9}],[-.02,'sound',{play:'guard'}],[.02,'dust',{on:'feet',size:1.5}],[0,'scatter',{on:'tip',n:12,speed:2.6}]]),
  // 圣所: one knee, the sword for a cross, and a roof of light.
  arts_oath_4:show(.46,[[-.26,salute],[-.02,{...kneel,ax:-5,ay:62,az:36,ap:-1.3,aw:0,ar:0}]],[[0,'pillar',{on:'feet',size:1.3,high:2.9,life:.8,power:.38}],[0,'ring',{on:'feet',flat:true,size:1.9,life:.55}],[.03,'crack',{on:'feet',size:1.2}],[.02,'scatter',{on:'hero',y:1.9,n:20,speed:1.6,life:1.3}]],{after:[[.24,{...kneel,ax:-5,ay:62,az:36,ap:-1.3,aw:0,ar:0},'guard']]}),
  // 金垒: the flat is the wall and her shoulder is what holds it up.
  arts_oath_6:show(.4,[[-.2,{y:4,turn:-.3,ax:-20,ay:40,az:14,ap:1.7,aw:-.5,ar:0}],[-.02,wall]],
    [[0,'ring',{on:'hero',z:.8,face:0,size:1.25,life:.6}],[.06,'ring',{on:'hero',z:.95,face:0,size:.8,life:.6}],[0,'dust',{on:'feet',size:1.8}],[0,'scatter',{on:'hero',z:.7,n:16,speed:2.6}],[0,'sound',{play:'guard'}]],{after:[[.22,{...wall,y:33},'guard']]}),
  // The blow breaks on the wall, and the wall swings open.
  'arts_oath_6.answer':{family,tail:.6,beats:[
    {gap:.6,s:cut(-1.15,.02,{wind:{...low,y:31,ap:.05,ar:PI/2},hit:{y:24},out:{y:26,lean:.2}}),wait:.02,strike:.13,stop:.16,shake:.06,knock:{push:.7,tilt:.42,hold:.12},arc:{size:2.8,wide:1.2,life:.6,tilt:.12},
      body:[[-.54,wall,'guard'],[-.36,{...wall,y:34,z:-6},'guard']],go:{f:[[-.3,0],[-.03,1,'io']],turn:[[-.3,0],[-.06,tau,'in']]},trace:[[-.26,0]],
      cam:shot([-.6,{w:0,yaw:.8,pitch:.1,dist:3.3,fov:44,at:.25,roll:0}],[-.34,{w:1,yaw:1.6,pitch:-.04,dist:3,fov:46,at:.2,roll:.05,up:.15}],[0,{yaw:1.15,pitch:.1,dist:3.3,fov:62,at:.52,roll:-.07,up:0},'in'],[.42,{dist:3.8,fov:46,roll:0}]),
      fx:[[-.5,'ring',{on:'hero',z:.8,face:0,size:1.3,life:.35}],[-.5,'burst',{on:'hero',z:.8,size:1.1,life:.3}],[-.5,'sound',{play:'guard'}],[-.3,'dust',{on:'feet',size:1.8}],[0,'ring',{on:'feet',flat:true,y:.5,size:3,life:.5}],[0,'rush',{life:.3}],[0,'burst',{on:'all',size:1}],[0,'scatter',{on:'all',n:18,speed:4.6}]]}],
    after:[[.34,planted,'guard'],[.46,{...planted,y:4},'guard']]},
  // 愿砂: one turn on her toes with the point overhead, and it rains stars.
  arts_zenith_3:show(.48,[[-.3,{y:12,ax:-20,ay:26,az:26,ap:.3,aw:-1,solo:0}],[0,{...split,y:-4,turn:0,coil:0,bow:-.18,nod:-.14,solo:1,ax:-13,ay:80,az:10,ap:1.52,aw:0,bx:30,by:30,bz:2,bp:.6}]],[[-.02,'burst',{on:'tip',size:.9}],[0,'scatter',{on:'tip',n:26,speed:2.4,fall:1.2,life:1.4}],[0,'ring',{on:'tip',flat:true,size:1.1}],[.3,'dust',{on:'feet',size:1.2}]],
    {go:{turn:[[-.34,0],[0,-tau,'io']],lift:[[-.24,0],[0,.55,'out'],[.12,.52],[.3,0,'in']]}}),
  // 温巢: the blade held close, both hands round the last warmth in it.
  arts_lastlight_4:show(.44,[[-.02,{y:14,z:-3,turn:.05,coil:0,lean:.04,bow:.12,nod:.22,ax:-7,ay:24,az:24,ap:1.62,aw:0,ar:PI/2,rx:-10,rz:6,lx:11,lz:-10,lp:.2}]],[[-.26,'scatter',{on:'hero',n:26,from:1.1,speed:-2.6,life:.5,drag:.5,fall:0}],[0,'burst',{on:'hero',y:1.2,size:1,life:.4,color:fire[1]}],[.02,'ring',{on:'hero',size:1.2,life:.5}],[.04,'scatter',{on:'feet',n:16,along:[0,1,0],speed:2,life:1.2}]]),
  // 烛烟: she snuffs it in the floor and lets the smoke walk over to them.
  arts_lastlight_7:show(.46,[[-.24,low],[0,{y:29,z:8,turn:.55,coil:.4,lean:.24,bow:.12,ax:10,ay:2,az:34,ap:-.5,aw:1,ar:0,rx:-12,rz:32,lx:12,lz:-26,lp:.5}]],[[-.12,'scatter',{on:'tip',n:14,shape:'spark',speed:3.4,rise:.8}],[-.06,'arc',{on:'hero',y:.35,dir:[-1,0],size:1.7,tilt:0,life:.6}],[0,'dust',{on:'feet',size:2.4,life:.8}],[.06,'dust',{on:'all',floor:true,size:1.8,life:.9}],[.06,'scatter',{on:'all',n:14,speed:1.4,life:1.3}]])
}
export default {...oath,...zenith,...lastlight,...gestures}
