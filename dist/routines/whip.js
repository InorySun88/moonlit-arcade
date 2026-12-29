import {cut} from '../kata.js'
import {tuck,shot} from '../routine-parts.js'

// 荆棘 dances at court: circles, curtsies, a lash that closes like a stem of thorns.
// 回环 is the tide: she sinks back, the wave rolls out slowly, takes hold and gives back.
// 惊雷 stands still, and then is somewhere else.
const PI=Math.PI,tau=2*PI,family='whip'
// ---- arms
const high={ax:-17,ay:80,az:6,ap:1.2,aw:-.2,ar:.2},open={bx:46,by:45,bz:10,bp:.2,bw:1.2,br:.5}
const curtsy={y:27,x:-3,z:-6,turn:.1,coil:.1,lean:.2,bow:.24,nod:.34,ax:-52,ay:34,az:4,ap:-.5,aw:-1,bx:48,by:36,bz:-6,bp:-.3,bw:1.3,rx:-9,rz:15,rp:0,lx:12,lz:-34,lp:1.1}
const still={x:0,y:-1,z:0,turn:-.12,coil:0,lean:0,tilt:0,bow:-.04,bend:0,ax:-31,ay:8,az:8,ap:-1.1,aw:-.2,ar:0,bx:25,by:4,bz:-4,bp:-1.2,bw:.4,rx:-7,rz:4,rp:0,lx:8,lz:-3,lp:0}
const over={ax:-6,ay:44,az:30,ap:2.5,aw:.1,ar:0,bx:12,by:30,bz:34,bp:1.8,bw:-.4} // the line drawn over her own shoulder
const low={y:33,z:-13,lean:.1,bow:.1,ax:-36,ay:12,az:-12,ap:-.2,aw:-2.3,bx:30,by:40,bz:30,rz:30,lz:-42}
// ---- the line. A circle from a to b, in turns: overhead, or with plane PI/2 upright.
// curl: how far round the line itself lies, in turns.
const circle=(a,b,turns,{curl=.55,...o}={})=>({ring:[[a,0],[a+.12,1],[b-.02,1],[b,0]],whirl:[[a,0],[b,turns*tau,'lin']],
  lag:[[a,.17],[a+.05,curl/turns*(b-a)/1.5],[b-.02,curl/turns*(b-a)/1.5],[b,.17]],
  ...Object.fromEntries(Object.entries({plane:0,yaw:0,cone:.5,...o}).map(([k,v])=>[k,[[a,v]]]))})
const wind=(a,b,turns,off)=>[[a,0],[b,turns,'out'],[off,turns],[off+.07,0]]
// ---- the lens: it settles on the wind-up, closes in on the blow, then lets go.
const film=(gap,ready,hit={},after={},hold=.34)=>shot([-gap,{w:0,yaw:1.2,pitch:.06,dist:3.5,fov:44,at:.5,roll:0,up:.12,shift:0,...ready}],
  [-gap*.62,{w:1},'out'],[-.12,{dist:ready.dist||3.5,roll:-(hit.roll||0)*.6}],[0,{dist:3.1,...hit},'in'],[hold,{dist:3.5,roll:0,...after}])
const petals=(on,o)=>['scatter',{on,flat:true,n:16,speed:3.4,swirl:2.2,life:1,...o}]
const rain=(t,xs,o)=>xs.map((x,i)=>[t+i*.035,'bolt',{on:'floor',x,z:(i%2-.5)*.7,size:.7,life:.34,...o}])
const drop={along:[0,1,0],cone:.35,speed:5.4,n:22,life:.9} // water thrown up

const float={hold:.16,span:.5} // the water keeps him up between two waves
const quick=(s,lash,o)=>({family,arc:null,s,lash,...o})
const book={
  // ================================================================ 荆棘
  // One circle over her head and the crack that comes out of it.
  weapon_whip:{family,tail:.44,beats:[quick('crack',circle(-.56,-.1,1.15),{gap:.58,wait:.04,strike:.11,stop:.05,
    body:[[-.42,{...high,...open,y:0,turn:-.25,tilt:.06}]],
    cam:film(.58,{yaw:1.15,pitch:0,dist:3.9,up:.42},{yaw:1.25,dist:3.2,roll:-.05,up:.08})})]},
  // Low under everyone: the line runs a full round over the floor before it bites.
  tech_whip:{family,tail:.44,beats:[quick(cut(-1.14,-.12,{wind:{y:30,lean:.2},hit:{y:32,ay:26},out:{y:30,ay:40,...open}}),
    {...circle(-.62,-.04,1.5,{cone:-.55}),grow:[[-.62,.8],[-.1,1.35]]},{gap:.75,stop:.1,shake:.03,knock:{push:.3,tilt:.3},
    body:[[-.66,{y:8,turn:.5,coil:.5,ax:14,ay:22,az:26,aw:1.3,ap:0}],[-.36,{y:32,lean:.2,ax:-46,ay:12,az:16,aw:-1,ap:-.2,...open}]],
    go:{turn:[[-.66,0],[-.1,-tau,'io']]},
    cam:film(.82,{yaw:.95,pitch:.2,dist:4,fov:46},{yaw:1.1,pitch:.1,dist:3.5,fov:54,roll:.06}),
    fx:[[-.4,...petals('feet',{n:14})],[0,'ring',{on:'floor',flat:true,size:2.7,life:.5}],[0,...petals('all',{floor:true,speed:4})],[0,'dust',{on:'floor',size:2.2}]]})]},
  // The lash goes round and round, she turns away and draws it tight over her shoulder.
  arts_briar_3:{family,tail:.5,beats:[
    quick(cut(-1.1,.3),{wrap:wind(-.04,.34,2.4,.68)},{mute:true,gap:.34,fx:[[.02,'tap']],cam:film(.4,{yaw:1.3,dist:3.6},{dist:3.2})}),
    quick(cut(.4,.9,{wind:{...open,ax:-34,ay:40,az:36},hit:{...over,y:22,z:10,turn:0,coil:-.3,lean:.36,rz:34,lz:-34},out:{...over,ay:34,y:26,z:12,turn:0,lean:.42}}),null,{gap:.42,stop:.1,
      go:{turn:[[-.36,0],[-.06,PI*.94,'out'],[.2,PI*.94],[.46,tau]]},knock:{push:-.5,pop:.08,tilt:.24,hold:.2,span:.6},
      cam:shot([-.2,{yaw:1.05,pitch:.02,dist:3.4,at:.5,roll:.04}],[0,{yaw:.82,dist:2.9,at:.42,roll:-.04},'in'],[.4,{dist:3.4,roll:0}]),
      fx:[[0,'bloom',{size:.95,life:.7}],[0,...petals('mark',{n:20,swirl:4})],[.02,'ring',{size:.9,life:.3}]]})]},
  // Two pirouettes on one toe. The garden opens in the ring she draws.
  arts_briar_6:{family,tail:.44,beats:[quick(cut(-1.14,.12,{wind:{...open},hit:{y:6},out:{...open,y:2,ax:-50,ay:62,ap:.6}}),
    {...circle(-.74,-.02,2.6,{cone:.12,curl:.62}),grow:[[-.74,.9],[-.05,1.7]]},{gap:.75,stop:.06,
    body:[[-.62,{y:-3,lean:0,bow:-.12,ax:-20,ay:72,az:4,ap:.7,bx:22,by:74,bz:4,bp:1.4,bw:-.3,rx:-4,rz:3,lx:6,lz:-8,lp:1}],[-.26,{y:-4,lean:0,bow:-.16,ax:-46,ay:52,az:14,ap:.3,...open,rx:-4,rz:3,lx:6,lz:-14,lp:1.1}]],
    go:{f:[[-.84,0],[-.5,1,'out']],turn:[[-.7,0],[-.08,-2*tau,'io']]},
    cam:film(.84,{yaw:.75,pitch:.5,dist:4.1,fov:46,at:.42,up:-.1},{yaw:1,pitch:.36,dist:3.8,roll:.05},{pitch:.3,dist:4}),
    fx:[[-.46,'bloom',{on:'feet',flat:true,size:1.5,life:1}],[-.1,'bloom',{on:'floor',flat:true,size:2,life:1.1}],[-.4,...petals('feet',{n:18})],[0,...petals('all',{floor:true,n:20})]]})]},
  // A step aside, a flick from below, and the flower is in her hand.
  arts_briar_7:{family,tail:.7,rest:.75,beats:[quick(cut(-.3,1.2,{wind:{y:20,ay:14,...open},hit:{y:4}}),{wrap:[[0,0],[.1,1,'out'],[.2,1],[.3,0]]},{gap:.52,strike:.1,stop:.04,
    go:{side:[[-.44,0],[-.12,.5,'out'],[.4,.5],[.66,0]]},knock:{push:-.16,tilt:.12},
    cam:film(.52,{yaw:1.35,dist:3.5},{yaw:1.5,dist:3.1},{yaw:1.3,pitch:-.02,dist:2.7,at:.2,up:.16,fov:42},.6),
    fx:[[0,'bloom',{size:.5,life:.5}],[.14,'scatter',{n:22,along:[0,.25,-1],cone:.22,speed:7,life:.9,rise:.4,swirl:0}],[.46,'bloom',{on:'hero',y:1.5,x:.06,z:.36,size:.13,life:.4}]]})],
    after:[[.32,{y:0,turn:.1,coil:.1,bow:-.06,nod:.16,ax:-42,ay:24,az:-4,ap:-.9,aw:-.8,bx:9,by:51,bz:30,bp:1.6,bw:-.4,rx:-6,rz:8,lx:8,lz:-8}],[.5,{y:0,turn:.1,coil:.1,nod:.22,ax:-42,ay:24,az:-4,ap:-.9,aw:-.8,bx:7,by:54,bz:27,bp:1.7,bw:-.5,rx:-6,rz:8,lx:8,lz:-8}]]},
  // In with the heel, away over her own head, and the thorn comes back the way nobody looks.
  arts_briar_8:{family,tail:.52,beats:[
    {mute:true,gap:.42,body:[[-.2,{y:16,turn:-.6,coil:-.4,ry:20,ly:10}],[0,{y:0,z:0,turn:.5,coil:.3,lean:-.34,bow:-.1,...open,ax:-44,ay:40,az:-14,ap:.4,aw:-2.2,rx:-3,rz:66,ry:74,rp:-.7,lx:6,lz:-12,ly:8,lp:.9}]],
      go:{f:[[-.42,0],[-.04,1,'io']],z:[[-.24,0],[0,1.52,'in']],lift:[[-.2,0],[-.02,.42,'out'],[.06,.42]]},
      cam:film(.42,{yaw:1.4,pitch:-.04,dist:3.4},{dist:2.9}),fx:[[0,'tap',{knock:{push:.2,tilt:.24}}],[0,'ring',{size:.7,life:.22}]]},
    quick(cut(-.25,-1.2,{wind:{...tuck,...high,y:4},hit:{y:34,lean:.42},out:{y:36,...open}}),null,{gap:.56,strike:.12,stop:.13,shake:.05,knock:{push:.42,tilt:.28},
      body:[[-.36,{...tuck,y:6,lean:.3,ax:-30,ay:20,az:10,ap:-.4,aw:-1,bx:26,by:20,bz:16}]],
      go:{z:[[-.5,1.52],[0,0,'out']],lift:[[-.5,.42],[-.26,1.25,'out'],[0,0,'in']],flip:[[-.5,0],[-.08,-tau,'io']]},
      cam:shot([-.26,{yaw:1.25,pitch:-.08,dist:3.8,at:.4,up:.3,roll:.06}],[0,{yaw:1.15,pitch:.04,dist:3,at:.55,up:.05,roll:-.07,fov:52},'in'],[.36,{dist:3.6,fov:44,roll:0}]),
      fx:[[0,'dust',{on:'feet',size:1.6}],[0,'crack',{on:'floor',size:1.5}],[0,'bloom',{size:1,life:.5}],[0,...petals('mark',{n:24,flat:false,speed:5})]]})]},
  // A funeral. She bows, reads the dead their three lines, lays the wreath, turns away and pulls.
  arts_briar_9:{family,tail:1.05,rest:.7,beats:[
    {mute:true,gap:.86,body:[[-.5,curtsy],[-.18,{...curtsy,y:29,nod:.42}]],lash:{grow:[[-.86,1.2]],heat:[[-.8,.35],[-.1,.35],[.1,1]]},go:{f:[[.05,0],[.38,1,'out']]},
      cam:shot([-.86,{w:0,yaw:1.5,pitch:.1,dist:2.9,fov:40,at:.12,roll:0,up:0}],[-.56,{w:1,yaw:1.5,pitch:.05,dist:2.7},'out'],[-.1,{yaw:1.35,dist:2.6,at:.18}]),
      fx:[[-.62,'bloom',{on:'feet',flat:true,size:1.3,life:1.1}],[-.55,'scatter',{on:'feet',n:26,rise:1.6,speed:1.6,fall:-.4,life:1.3,flat:true}]]},
    quick('crack',circle(-.36,-.08,1),{mute:true,gap:.42,strike:.09,cam:shot([-.2,{yaw:1.2,pitch:.02,dist:3.5,at:.5}],[0,{dist:3.1,roll:-.05},'in']),fx:[[0,'tap'],[0,'scatter',{n:12}],[0,'burst',{size:.7,life:.24}]]}),
    quick('back',null,{mute:true,gap:.27,strike:.09,cam:shot([0,{yaw:1.38,roll:.06},'in']),fx:[[0,'tap',{dx:-1}],[0,'scatter',{n:12}],[0,'burst',{size:.7,life:.24}]]}),
    quick('side',{...circle(-.3,-.06,1,{cone:.1}),wrap:wind(.02,.46,3,1.5)},{mute:true,gap:.38,strike:.1,go:{turn:[[-.34,0],[-.08,-tau]]},
      cam:shot([0,{yaw:1.2,roll:-.04,dist:3.2},'in']),fx:[[.02,'tap',{knock:{push:-.1,pop:.62,tilt:-.12,hold:1.1,span:1.7}}],[.1,...petals('mark',{n:18,swirl:5})]]}),
    quick(cut(.3,-1,{wind:{...over,y:4,z:0,turn:0,coil:0,lean:.02,bow:.04,nod:.3,rx:-7,rz:10,lx:9,lz:-10},
      hit:{...over,ay:22,az:36,ap:2.2,y:46,z:8,turn:0,coil:-.2,lean:.3,bow:.3,nod:.3,rx:-11,rz:26,lx:12,lz:-36,lp:1.15},out:{...over,ay:18,az:36,ap:2.1,y:47,z:8,turn:0,lean:.3,bow:.34,nod:.36,rx:-11,rz:26,lx:12,lz:-36,lp:1.15}}),{taut:[[-.1,0],[-.02,1],[.66,1],[.84,0]]},
      {gap:1.24,wait:.4,strike:.1,stop:.2,shake:.06,go:{turn:[[-1,0],[-.55,PI,'io'],[.62,PI],[1,tau]]},knock:{push:-.15,pop:.5,tilt:.3,hold:.6,span:1.2},
      slow:[[-.5,-.1,.55]],
      cam:shot([-.95,{yaw:1,pitch:.02,dist:3.5,fov:46,at:.45,roll:0,up:.2}],[-.4,{yaw:.4,pitch:-.08,dist:2.9,fov:42,at:.16,up:.3}],[-.1,{dist:2.6}],[0,{yaw:.44,dist:3.1,fov:54,at:.3,roll:.05,up:.2},'in'],[.75,{yaw:.62,dist:3.8,fov:46,roll:0,pitch:.05}]),
      fx:[[-.8,'bloom',{on:'floor',flat:true,size:2.2,life:1.5}],[-.62,'bloom',{x:.62,y:.1,size:.4,life:1}],[-.5,'bloom',{x:-.6,y:.35,size:.46,life:.9}],[-.38,'bloom',{x:.4,y:.75,size:.36,life:.8}],[-.26,'bloom',{x:-.35,y:-.45,size:.42,life:.7}],
        [0,'bloom',{size:2.1,life:1.1}],[0,'bloom',{on:'floor',flat:true,size:3,life:1.5}],[0,'ring',{size:2.2,life:.4}],[0,'scatter',{n:54,speed:6,life:1.7,fall:.8}],[.1,...petals('floor',{n:30,life:1.6})]]})]},
  // A wall of roses between them: the circle stands upright in front of her.
  arts_briar_4:{family,gesture:true,tail:.46,beats:[{gap:.56,body:[[-.3,{...high,ay:56,az:28,ap:.6}],[0,{y:6,turn:.1,ax:-14,ay:56,az:38,ap:.7,aw:.1,...open}]],
    lash:{...circle(-.5,.36,3.2,{plane:PI/2,yaw:PI/2,cone:0,curl:.95}),grow:[[-.5,1.7]]},cam:film(.56,{yaw:1.05,pitch:.04,dist:3.2,at:.25},{dist:2.8},{},.3),
    fx:[[-.2,'bloom',{on:'hero',y:1.15,z:.8,size:.95,life:.85}],[0,...petals('hero',{flat:false,n:18})]]}]},
  // One knee on the floor. The stem creeps over and climbs.
  arts_briar_5:{family,gesture:true,tail:.5,beats:[{gap:.56,body:[[-.26,{...curtsy,ax:-24,ay:8,az:36,ap:-.3,aw:0}],[.12,{...curtsy,y:33,ax:-22,ay:6,az:40,ap:-.2,aw:0}]],
    lash:{taut:[[-.36,0],[-.06,1,'in'],[.34,1],[.42,0]],wrap:wind(-.04,.24,2.2,.36)},cam:film(.56,{yaw:1.35,pitch:-.02,dist:3.5,up:.05},{dist:3.2,at:.45}),
    fx:[[-.3,'bloom',{on:'floor',flat:true,z:-1.3,size:.5,life:.7}],[-.16,'bloom',{on:'floor',flat:true,z:-.6,size:.7,life:.8}],[0,'bloom',{on:'floor',flat:true,size:1.3,life:.9}],[0,...petals('floor',{n:16})]]}]},

  // ================================================================ 回环
  // Hauled up off the sand behind her and laid on top of him. He goes in to the knee.
  arts_coil_1:{family,tail:.44,lash:{wave:.35},beats:[quick(cut(.3,-1.2,{wind:{...high,y:-2,bow:-.24,z:-9},hit:{y:30,lean:.4},out:{y:40,bow:.36,ay:8,az:42}}),{lag:[[-.8,.26]],grow:[[-.8,1.25]]},{gap:.7,wait:.08,strike:.13,stop:.1,shake:.03,
    body:[[-.5,{...low}]],knock:{push:.04,pop:-.24,tilt:.1,hold:.3,span:.8},
    cam:film(.78,{yaw:1.35,pitch:-.06,dist:3.8,up:.2},{pitch:.1,dist:3.2,roll:.05,up:-.05},{pitch:.16}),
    fx:[[-.05,'arc',{size:2,dir:[-.2,-1],life:.42,tilt:.15}],[0,'dust',{on:'floor',size:2.4,life:.8,color:0xd8c08a}],[.04,'dust',{on:'floor',size:1.4,color:0xd8c08a}],[0,'vortex',{on:'floor',size:1.2,life:.7}],[0,'scatter',{on:'floor',...drop}]]})]},
  // She leans out with the ebb and comes in with the flood. The wave can be watched all the way.
  arts_coil_2:{family,tail:.44,beats:[quick(cut(-1.1,.18,{wind:{y:20,x:10,tilt:.12},hit:{y:20,x:-6},out:{y:14,x:-10,tilt:-.14,...open}}),
    {roll:[[-.7,.3]],wave:[[-.7,.3],[-.3,1.1],[0,.5],[.2,0]],grow:[[-.7,1.3]],lag:[[-.7,.3]]},{gap:.68,strike:.17,stop:.05,knock:{push:.24,tilt:.2},
    body:[[-.52,{x:-12,y:8,tilt:-.12,coil:-.3,ax:-44,ay:34,az:22,ap:0,aw:-1,...open}],[-.28,{...low,x:12,y:24,tilt:.1,coil:.6}]],
    go:{side:[[-.62,0],[-.3,-.42],[0,.2],[.4,0]]},
    cam:film(.74,{yaw:.8,pitch:.24,dist:3.7,fov:48},{yaw:1.05,pitch:.14,dist:3.3},{yaw:1.2}),
    fx:[[-.16,'scatter',{on:'floor',z:-1.3,...drop,n:9,speed:3}],[-.08,'scatter',{on:'floor',z:-.7,...drop,n:12,speed:4}],[0,'scatter',{on:'floor',...drop}],[0,'ring',{on:'floor',flat:true,size:1.9,life:.5}]]})]},
  // Down to the water, both hands low, and the moon comes up in the line.
  arts_coil_5:{family,tail:.52,beats:[quick(cut(-.12,1.25,{wind:{...low,y:38,ax:-24,ay:-4,az:-8,ap:-.9,aw:-.4},hit:{y:8},out:{y:-5,bow:-.26,ax:-14,ay:84,az:4,ap:1.7,...open}}),
    {ring:[[.02,0],[.12,1],[.42,1],[.54,0]],whirl:[[.02,.6],[.5,.6+1.5*tau]],plane:[[0,PI/2]],yaw:[[0,PI*.35]],lag:[[0,.3]],cone:[[0,.3]]},{gap:.62,wait:.1,strike:.13,stop:.05,
    knock:{push:.05,pop:.5,tilt:-.2,hold:.12,span:.62},go:{lift:[[0,0],[.18,.3,'out'],[.42,0,'in']],turn:[[.02,0],[.4,tau,'out']]},
    cam:film(.66,{yaw:1.3,pitch:.06,dist:3.6,up:-.1},{pitch:-.14,dist:3.4,up:.3},{pitch:-.16,dist:3.8,up:.34}),
    fx:[[-.3,'vortex',{on:'feet',size:.9,life:.6}],[0,'ring',{y:.35,size:1.35,life:.8,color:0xeaf6ff}],[.02,'ring',{y:.35,size:1.15,life:.7}],[0,'scatter',{on:'floor',...drop,n:28}]]})]},
  // It runs past him, as if she had missed. What goes out comes back.
  arts_coil_6:{family,tail:.44,beats:[
    quick(cut(-1.14,.2),{taut:[[-.16,0],[0,.62],[.3,.62],[.42,0]],grow:[[-.4,1.5],[.4,1.5],[.5,1]],lag:[[-.4,.26]]},{mute:true,gap:.38,strike:.16,go:{f:[[-.3,0],[0,1]]},cam:film(.44,{yaw:1.05,pitch:.14,dist:3.9},{dist:3.7})}),
    quick(cut(1.1,.1,{hit:{y:26,z:-8,lean:-.1,ax:14,ay:40,az:26},out:{y:30,z:-14,lean:-.2,coil:.7,ax:38,ay:34,az:-6,aw:1.9,bx:34,by:40,bz:20,rz:40,lz:-30}}),{wrap:[[-.1,0],[.04,1.2,'out'],[.3,1.2],[.38,0]]},
      {gap:.4,strike:.14,stop:.07,go:{side:[[-.2,0],[.12,-.5,'out'],[.42,0]]},knock:{push:-.75,tilt:.34,hold:.16,span:.66},
      cam:shot([-.1,{yaw:1.2}],[0,{yaw:1.45,pitch:.05,dist:3.1,at:.4,roll:-.06},'in'],[.34,{dist:3.5,roll:0}]),
      fx:[[0,'scatter',{n:24,along:[0,.3,-1],cone:.3,speed:6}],[0,'vortex',{on:'floor',size:1.1,life:.6}]]})]},
  // The breaker: up with it, over with it, and down on all of them.
  arts_coil_7:{family,tail:.5,beats:[quick('otoshi',{...circle(-.8,-.06,2.2,{plane:PI/2,cone:0}),grow:[[-.8,1.2]]},{gap:.9,wait:.1,strike:.12,stop:.14,shake:.055,knock:{push:.34,pop:.12,tilt:.28},
    body:[[-.72,{...low,y:34}],[-.42,{...tuck,...high,...open,y:4}]],
    go:{lift:[[-.62,0],[-.3,1.45,'out'],[-.2,1.45,'lin'],[0,0,'in']],flip:[[-.56,0],[-.14,tau,'io']],f:[[-.62,0],[-.04,1]]},
    cam:film(.96,{yaw:1.1,pitch:-.06,dist:4,fov:48,up:.35},{yaw:1.2,pitch:.14,dist:3.5,fov:56,roll:-.06,up:0},{pitch:.2,dist:4}),slow:[[-.32,-.16,.6]],
    fx:[[-.56,'dust',{on:'feet',size:1.5}],[0,'ring',{on:'floor',flat:true,size:3,life:.6}],[-.05,'arc',{size:2.7,dir:[.1,-1],life:.55,tilt:.1,bite:.3}],[.04,'arc',{on:'all',size:2.2,dir:[1,1],life:.5,tilt:.5}],[0,'pillar',{on:'all',floor:true,size:.8,high:2.2,life:.4,power:.5}],[0,'pillar',{on:'floor',size:.85,high:2.4,life:.42,power:.5}],
      [0,'scatter',{on:'floor',...drop,n:44,speed:7}],[0,'scatter',{on:'all',floor:true,...drop}],[0,'dust',{on:'floor',size:2.6}]]})]},
  // First it takes hold. Then he goes round once with the water, and out.
  arts_coil_8:{family,tail:.46,beats:[
    quick('side',{wrap:wind(0,.3,1.8,.9),wave:[[-.6,.9],[0,0]]},{gap:.58,stop:.05,knock:{push:-.35,tilt:.2,hold:.6,span:1.1},
      cam:film(.58,{yaw:1.15,pitch:.14,dist:3.7},{pitch:.16,dist:3.3}),fx:[[.1,'vortex',{on:'floor',size:2.1,life:1.5}]]}),
    {mute:true,gap:.42,body:[[-.12,{y:28,z:-14,lean:-.14,ax:-10,ay:36,az:30,ap:.1,aw:.1,bx:6,by:34,bz:36,bp:.1,rz:42,lz:-30}],[0,{y:30,z:-16,lean:-.2,ax:-6,ay:34,az:24,ap:.1,aw:.1,bx:8,by:32,bz:30,rz:44,lz:-28}]],
      cam:shot([0,{yaw:.8,pitch:.3,dist:3.7,at:.6}]),fx:[[-.14,'tap',{knock:{push:-.8,pop:.2,tilt:.3,hold:.5,span:1}}],[-.1,...petals('floor',{n:20,rise:1.5})]]},
    quick(cut(1.14,.3,{wind:{y:24}}),null,{gap:.5,strike:.14,stop:.12,shake:.03,go:{turn:[[-.46,0],[-.08,tau,'io']]},knock:{push:.6,pop:.28,tilt:.28,hold:.06,span:.8},
      cam:shot([-.12,{yaw:1.1,pitch:.12,dist:3.7,at:.5}],[0,{yaw:1.3,pitch:.02,dist:3.2,fov:54,roll:.07},'in'],[.36,{dist:3.7,fov:44,roll:0}]),
      fx:[[0,'scatter',{n:40,along:[0,.5,1],cone:.6,speed:6.5}],[0,'ring',{size:1.7,life:.36}],[0,'ring',{on:'floor',flat:true,size:2.8,life:.6}]]})]},
  // The floor turns to water under him. Wave on wave, then she goes up and takes him down with her.
  arts_coil_9:{family,tail:.8,most:1.75,lash:{lag:.2},beats:[
    {mute:true,gap:.62,body:[[-.32,{...low,y:38,ax:-20,ay:-6,az:26,ap:-.8,aw:0}]],go:{f:[[.02,0],[.28,1,'out']]},cam:film(.62,{yaw:1.7,pitch:.04,dist:3.2,at:.3,up:-.1},{yaw:1.3,pitch:.2,dist:3.7,at:.5},{yaw:1.2}),
      fx:[[-.3,'vortex',{on:'floor',size:2.5,life:2.6}],[-.3,'vortex',{on:'feet',size:1,life:.8}]]},
    quick('lift',{wave:[[-.3,.6],[0,0]]},{gap:.36,stop:.07,knock:{push:0,pop:.5,tilt:.2,...float},cam:shot([0,{yaw:1.25,pitch:-.12,dist:3.5,up:.2},'in']),fx:[[0,'scatter',{on:'floor',...drop}]]}),
    quick('side',null,{gap:.28,strike:.09,knock:{push:.1,pop:.4,...float},go:{side:[[-.24,0],[-.06,-.75,'out'],[.05,-.75]]},cam:shot([0,{yaw:.6,pitch:.3,dist:3.7,roll:.06,up:.05}])}),
    quick('back',null,{gap:.26,strike:.09,knock:{push:-.1,pop:.45,...float},go:{side:[[-.22,-.75],[-.04,.7,'out'],[.06,.7]]},cam:shot([0,{yaw:1.55,pitch:-.12,dist:3.5,roll:-.08,up:.2}])}),
    quick('turn',circle(-.34,-.04,1.3,{cone:.1}),{gap:.38,strike:.1,stop:.05,knock:{push:.1,pop:.35,...float},go:{side:[[-.3,.7],[-.04,0]],turn:[[-.34,0],[-.05,-tau]]},cam:shot([0,{yaw:.95,pitch:.46,dist:4,roll:.05,up:-.05}]),
      fx:[[0,'ring',{on:'floor',flat:true,size:2.4,life:.4}]]}),
    quick('crack',{...circle(-.34,-.05,1.2,{plane:PI/2,cone:0})},{gap:.36,strike:.09,knock:{push:.05,pop:.25,...float},go:{lift:[[-.33,0],[-.17,1.05,'out'],[.02,.95],[.2,0,'in']],turn:[[-.31,0],[-.05,tau]]},cam:shot([0,{yaw:1.35,pitch:-.14,dist:3.7,roll:-.06,up:.3}]),
      fx:[[0,'scatter',{on:'floor',...drop,n:12}]]}),
    quick('snap',{wrap:[[0,0],[.08,1.2],[.16,1.2],[.2,0]]},{gap:.3,strike:.09,knock:{push:-.45,pop:.2,...float},go:{z:[[0,0],[.12,-.3,'out'],[.26,0]]},cam:shot([0,{yaw:1.15,pitch:.08,dist:3.2,roll:.05,up:.08}])}),
    quick('curl',{wrap:wind(.02,.32,2.6,1.2)},{mute:true,gap:.42,strike:.12,cam:shot([0,{w:1,yaw:1.35,pitch:.1,dist:3.5,fov:46,at:.5,roll:0,up:.1}]),
      fx:[[.02,'tap',{knock:{push:-.3,pop:.5,tilt:.16,hold:.9,span:1.35}}],[.05,'vortex',{on:'floor',size:3,life:2.1}]]}),
    quick('otoshi',null,{gap:.94,wait:.2,strike:.12,stop:.2,shake:.075,knock:{push:.06,pop:-.5,tilt:.2,hold:.45,span:1.1},
      body:[[-.56,{...tuck,...high,...open,y:2,bow:-.3}],[-.34,{...tuck,y:6,lean:.3,ax:-8,ay:34,az:34,ap:.2,aw:0,...open}]],go:{lift:[[-.8,0],[-.42,2,'out'],[-.24,2.05,'lin'],[0,0,'in']],turn:[[-.8,0],[-.44,tau,'out']],flip:[[-.5,0],[-.12,tau,'io']],z:[[-.24,0],[0,.8,'in'],[.35,.8],[.78,0]]},
      slow:[[-.36,-.14,.55]],
      cam:shot([-.8,{yaw:1.2,pitch:-.1,dist:3.7,at:.35,up:.3}],[-.3,{yaw:.95,pitch:-.26,dist:3.5,fov:56,at:.2,up:.3,roll:.1}],[-.12,{at:.35}],[0,{yaw:1.15,pitch:.24,dist:3.6,fov:62,at:.7,up:0,roll:-.06},'in'],[.55,{dist:4.1,fov:50,pitch:.32,roll:0}]),
      fx:[[-.3,'burst',{on:'tip',size:1,life:.4}],[0,'pillar',{on:'floor',size:.85,high:4.6,life:.7,power:.55}],[0,'ring',{on:'floor',flat:true,size:3.6,life:.7}],[.1,'ring',{on:'floor',flat:true,size:2.6,life:.6}],[0,'crack',{on:'floor',size:2.2,life:1.2}],
        [0,'scatter',{on:'floor',...drop,n:60,speed:8,life:1.2}],[0,'dust',{on:'floor',size:3}],[0,'rush',{life:.4}]]})]},
  // The end of the line goes down like an anchor and holds him where he is.
  arts_coil_4:{family,gesture:true,tail:.5,beats:[{gap:.6,body:[[-.26,{...high,y:-2,bow:-.2}],[0,{y:32,lean:.34,bow:.2,ax:-12,ay:18,az:44,ap:-.3,aw:0,...open,rz:40,lz:-36}],[.22,{y:33,lean:.3,bow:.2,ax:-12,ay:16,az:44,ap:-.2,aw:0,...open,rz:40,lz:-36}]],
    lash:{taut:[[-.13,0],[0,1,'in'],[.34,1],[.44,0]],wrap:wind(0,.2,1.3,.34),wave:[[-.5,.6],[0,0]]},cam:film(.6,{yaw:1.3,pitch:.1,dist:3.7,up:.2},{pitch:.18,dist:3.5,up:0,at:.45}),
    fx:[[0,'tap',{knock:{push:0,pop:-.18,tilt:.05,hold:.2,span:.5}}],[0,'vortex',{on:'floor',size:1.5,life:.9}],[0,'ring',{on:'floor',flat:true,size:1.8,life:.45}],[0,'scatter',{on:'floor',...drop}]]}]},

  // ================================================================ 惊雷
  // Keep the planted stance; the forearm follows through low and forward as the grip unwinds.
  arts_storm_1:{family,tail:.5,rest:.7,lash:{jag:.7,roll:.06},beats:[quick(cut(.7,-.5,{wind:{...still,ax:-28,ay:24,az:10,ap:.9,aw:-.8},hit:{...still,ax:-16,ay:42,az:44,ap:.05,aw:0,turn:.14,coil:.2},out:{...still,ax:-10,ay:26,az:46,ap:.88,aw:.28,ar:.12,turn:.2,coil:.24}}),null,{gap:.44,wait:.03,strike:.055,stop:.05,
    body:[[-.26,still]],go:{f:[[-.44,0],[-.05,1,'in']]},
    cam:film(.44,{yaw:1.35,pitch:-.02,dist:3.5},{dist:2.95,at:.52,roll:.03},{dist:3.2}),
    fx:[[-.06,'burst',{on:'hilt',size:.5,life:.2}],[0,'bolt',{on:'floor',size:.5,high:2.6,life:.22}],[0,'scatter',{n:18,speed:6,life:.45}]]})]},
  // The line goes straight up and the sky comes down it.
  arts_storm_2:{family,tail:.48,lash:{jag:.8},beats:[quick(cut(-.1,-1.25,{wind:{...still,...high,ay:86,ap:1.5,y:-3},hit:{y:26,lean:.38},out:{y:34,bow:.3}}),{roll:[[-.7,.1]],taut:[[-.7,0]]},{gap:.74,wait:.22,strike:.09,stop:.15,shake:.06,knock:{push:.4,pop:.05,tilt:.28},
    body:[[-.52,{...still,...high,ay:86,ap:1.5,y:-3}]],
    cam:film(.78,{yaw:1.25,pitch:-.16,dist:3.9,up:.45,at:.3},{pitch:.04,dist:3,fov:54,at:.6,up:0,roll:-.07},{dist:3.7,fov:44}),
    fx:[[-.42,'bolt',{on:'hilt',size:.8,high:4,life:.36}],[-.4,'ring',{on:'hilt',size:.8,life:.3}],[-.4,'sound',{play:'rift'}],[0,'bolt',{on:'floor',size:1.2,life:.42}],[.05,'bolt',{on:'floor',x:.4,size:.8,life:.3}],[0,'crack',{on:'floor',size:2,life:1.1}],[0,'ring',{on:'floor',flat:true,size:2.4,life:.4}]]})]},
  // Left, right, and the crack is already behind the thunder.
  arts_storm_3:{family,tail:.52,lash:{jag:.6,roll:.07},beats:[quick(cut(-1.1,-.3,{wind:{y:26,lean:.3},hit:{y:26}}),null,{gap:.62,strike:.07,stop:.06,
    body:[[-.5,{y:26,lean:.36,ax:-30,ay:20,az:-8,ap:-.3,aw:-2.4}],[-.32,{y:28,lean:.36,tilt:-.14,ax:-30,ay:20,az:-8,ap:-.3,aw:-2.4}]],
    go:{f:[[-.5,0],[-.42,.45,'out'],[-.3,.45],[-.22,1,'out']],side:[[-.5,0],[-.42,.95,'out'],[-.3,.95],[-.22,-.95,'out'],[-.09,-.95],[-.02,-.5,'out'],[.3,-.5],[.44,0,'out']],z:[[-.09,0],[-.02,.5,'out'],[.3,.5],[.44,0,'out']]},
    cam:film(.62,{yaw:.5,pitch:.12,dist:3.7,fov:50},{yaw:.85,dist:3.2,roll:.07},{yaw:1}),
    fx:[[-.5,'bolt',{on:'feet',size:.5,high:2.2,life:.22}],[-.42,'burst',{on:'feet',y:.4,size:.6,life:.2}],[-.3,'bolt',{on:'feet',size:.5,high:2.2,life:.22}],[-.22,'burst',{on:'feet',y:.4,size:.6,life:.2}],[-.09,'bolt',{on:'feet',size:.5,high:2.2,life:.22}],[0,'bolt',{on:'floor',size:.7,life:.26}],[0,'scatter',{n:20,speed:6,life:.5}]]})]},
  // Gone. Then she is the bolt.
  arts_storm_5:{family,tail:.52,lash:{jag:.8,roll:.08},beats:[quick(cut(-.1,-1.25,{wind:{...tuck,...high,ap:1.7,y:0,bow:-.2},hit:{y:36,lean:.36,ay:28},out:{y:48,bow:.34,ay:0,az:40,...open,rx:-11,rz:24,lx:12,lz:-36,lp:1.15}}),null,{gap:.8,wait:.18,strike:.08,stop:.13,shake:.05,knock:{push:.24,tilt:.26},
    body:[[-.6,{y:36,lean:.24,bow:.2,ax:-28,ay:4,az:10,ap:-.6,aw:-.6}]],
    go:{f:[[-.6,0],[-.5,1,'out']],lift:[[-.56,0],[-.44,1.75,'out'],[-.09,1.85,'lin'],[0,0,'in']],z:[[-.56,0],[-.44,.7,'out'],[.3,.9],[.48,0]]},
    cam:film(.88,{yaw:1.25,pitch:-.1,dist:4.2,at:.4,up:.84},{yaw:1.1,pitch:.12,dist:3.1,fov:56,up:-.05,at:.55,roll:.07},{dist:3.7,fov:46}),slow:[[-.34,-.12,.5]],
    fx:[[-.54,'bolt',{on:'feet',size:.8,life:.34}],[-.54,'dust',{on:'feet',size:1.4}],[-.2,'burst',{on:'hilt',size:.8,life:.26}],[0,'bolt',{on:'floor',size:1.3,life:.45}],[0,'crack',{on:'floor',size:2.1,life:1.1}],[0,'dust',{on:'floor',size:2}],[0,'scatter',{on:'floor',n:26,speed:6,life:.6}]]})]},
  // One in front, one behind him. He hears them as one.
  arts_storm_7:{family,tail:.6,lash:{jag:.7,roll:.07},beats:[
    quick('snap',null,{gap:.46,strike:.07,stop:.04,body:[[-.3,still]],cam:film(.46,{yaw:1.3,dist:3.7},{dist:3.3}),fx:[[0,'bolt',{on:'floor',size:.6,life:.24}],[.1,'bolt',{on:'feet',size:.5,high:2.2,life:.22}]]}),
    quick(cut(-1.14,-.1,{hit:{y:22}}),null,{gap:.4,strike:.07,stop:.1,shake:.03,go:{z:[[-.28,0],[-.16,3.7,'out'],[.34,3.7],[.5,0,'out']],side:[[-.28,0],[-.22,.8],[-.16,0],[.34,0],[.42,.8],[.5,0]],turn:[[-.28,0],[-.14,PI,'out'],[.34,PI],[.5,tau,'out']]},
      knock:{push:-.3,tilt:-.3},cam:shot([-.12,{yaw:1.4,pitch:.04,dist:3.8,at:.8}],[0,{yaw:1.55,dist:3.3,at:1,roll:-.07},'in'],[.36,{dist:3.8,at:.7,roll:0}]),
      fx:[[-.14,'bolt',{on:'feet',size:.6,high:2.4,life:.26}],[0,...['bolt',{on:'floor',size:1,life:.36}]],[0,'ring',{size:1.3,life:.3}],[0,'crack',{on:'floor',size:1.4}],[.34,'bolt',{on:'feet',size:.5,high:2.2,life:.2}]]})]},
  // She winds the clouds up over her head and lets the whole curtain fall.
  arts_storm_8:{family,tail:.48,lash:{jag:.5},beats:[quick(cut(1.1,-.5,{wind:{...high,ax:-30,y:-2},hit:{y:20}}),{...circle(-.76,-.03,4,{cone:.35}),grow:[[-.76,.8],[-.1,1.5]]},{gap:.8,strike:.1,stop:.12,shake:.05,knock:{push:.3,tilt:.34},
    body:[[-.66,{...still,...high,...open}],[-.3,{...still,...high,...open,y:-4,bow:-.16}]],
    cam:film(.88,{yaw:.7,pitch:-.06,dist:4.1,fov:50,up:.5,at:.4},{yaw:.95,pitch:.04,dist:3.6,fov:58,up:.2,roll:.06},{dist:4}),
    fx:[...rain(-.14,[-1.5,1.5,-.8,.8,0],{size:.8,life:.4}),[0,'bolt',{on:'all',floor:true,size:.9,life:.4}],[0,'crack',{on:'floor',size:2.2,life:1}],[0,'ring',{on:'floor',flat:true,size:3,life:.5}],[0,'scatter',{on:'all',n:14,speed:6,life:.5}]]})]},
  // Stillness. Then she is on every side of him at once, and at the end the sky itself opens.
  arts_storm_9:{family,tail:.86,rest:.75,most:1.8,lash:{jag:.75},beats:[
    {mute:true,gap:.66,body:[[-.5,{...still,nod:.3}],[-.1,{...still,nod:.3}]],go:{f:[[.02,0],[.16,1,'out']]},lash:{heat:[[-.6,.3],[-.05,.3],[0,1]]},
      cam:shot([-.66,{w:0,yaw:1.6,pitch:0,dist:2.9,fov:42,at:.2,roll:0,up:.1}],[-.4,{w:1,yaw:1.5,dist:2.7},'out'],[-.04,{yaw:1.3,dist:2.6,at:.24}]),fx:[[-.36,'bolt',{on:'feet',x:.9,z:-.6,size:.6,life:.3}],[-.1,'bolt',{on:'feet',x:-.7,z:-.9,size:.6,life:.3}],[0,'bolt',{on:'feet',size:.8,life:.3}]]},
    quick('snap',null,{gap:.26,strike:.06,stop:.05,cam:shot([-.1,{yaw:1.25,dist:3.6,fov:48,at:.5}],[0,{dist:3.2,roll:.05},'in']),fx:[[0,'bolt',{on:'floor',size:.7,life:.24}]]}),
    ...[[1.25,.9,-.5,0,'side'],[-1.2,1.2,.5,0,'back'],[.2,.4,0,1.15,'crack'],[0,3.7,PI,0,'side'],[-.9,.3,.3,0,'lift']].map(([side,z,turn,lift,s],i)=>
      quick(s,null,{gap:.28,strike:.065,stop:i===3?.05:.02,knock:{push:i%2?-.12:.12,tilt:.24},
        go:{side:[[-.2,0],[-.12,side,'out'],[.05,side],[.12,0,'out']],z:[[-.2,0],[-.12,z,'out'],[.05,z],[.12,0,'out']],turn:[[-.2,0],[-.12,turn,'out'],[.05,turn],[.12,turn===PI?tau:0,'out']],lift:[[-.2,0],[-.12,lift,'out'],[.05,lift],[.12,0,'out']]},
        cam:shot([0,{yaw:[1,1.35,1.2,1.5,1.1][i],pitch:[.1,.04,-.1,.08,.04][i],dist:3.5,at:i===3?.8:.6,up:i===2?.4:.12,roll:i%2?-.06:.06},'out']),
        fx:[[-.12,'bolt',{on:'feet',size:.5,high:2.4,life:.2}],[0,'bolt',{on:'floor',size:.75,life:.24}]]})),
    quick(cut(-.05,-1.25,{wind:{...still,...high,ax:-10,ay:88,ap:1.55,y:-4,bow:-.2,nod:-.2,...open},hit:{y:20,lean:.3},out:{y:28,bow:.24,...open}}),{grow:[[-1.1,1],[-.7,1.9,'out']],roll:[[-1.1,.1]],jag:[[-1.1,1],[.2,.7]]},{gap:1.24,wait:.62,strike:.09,stop:.2,shake:.085,knock:{push:.5,pop:.1,tilt:.32,hold:.2,span:1},
      slow:[[-.42,-.12,.5]],
      cam:shot([-1,{w:1,yaw:1.35,pitch:-.08,dist:3.4,fov:46,at:.25,roll:0,up:.4}],[-.3,{yaw:1.1,pitch:-.26,dist:3.6,fov:54,at:.25,up:.7}],[-.11,{dist:3.4}],[0,{yaw:1.15,pitch:.06,dist:3.4,fov:64,at:.62,up:.1,roll:-.07},'in'],[.6,{dist:4.1,fov:48,roll:0,pitch:.12,at:.5}]),
      fx:[[-.92,'bolt',{on:'hilt',size:.7,high:4,life:.3}],[-.72,'bolt',{on:'hilt',size:.9,high:4,life:.3}],[-.52,'bolt',{on:'hilt',size:1.2,high:4,life:.4}],[-.5,'ring',{on:'hilt',size:1.1,life:.4}],[-.3,'sound',{play:'rift'}],
        [0,'bolt',{on:'floor',size:2,high:6,life:.6}],[.04,'bolt',{on:'floor',size:1.4,high:6,life:.5}],...rain(.06,[-1.4,1.4,-.7,.8],{life:.4}),[0,'pillar',{on:'floor',size:.6,high:5,life:.5,power:.55}],[0,'crack',{on:'floor',size:3,life:1.6}],
        [0,'ring',{on:'floor',flat:true,size:3.4,life:.5}],[0,'rush',{life:.4}],[0,'dust',{on:'floor',size:3.2}],[0,'scatter',{on:'all',n:30,speed:8,life:.7}]]})]},
  // The line stands on end and hums.
  arts_storm_4:{family,gesture:true,tail:.44,lash:{jag:1},beats:[{gap:.5,body:[[-.26,{...still,...high,ax:-6,az:24,ay:60,ap:1.5}],[.1,{...still,ax:-5,az:26,ay:62,ap:1.5,aw:0,bx:8,by:52,bz:28,bp:1.4,bw:-.6}]],lash:{grow:[[-.4,.5]]},
    cam:film(.5,{yaw:1.1,pitch:0,dist:3,at:.15,up:.25},{dist:2.7}),fx:[[0,'bolt',{on:'feet',x:.6,size:.5,high:2.4,life:.3}],[.05,'bolt',{on:'feet',x:-.6,size:.5,high:2.4,life:.3}],[0,'ring',{on:'feet',flat:true,size:1.5,life:.5}],[0,'scatter',{on:'hero',n:16,swirl:4,life:.7}]]}]},

  // ================================================================ 万象, 辅助, 换武
  // Off the floor in a spin, a figure of eight around her, and the back of the hand.
  arts_prism_7:{family,tail:.5,beats:[quick(cut(1.12,.1,{hit:{y:4,rx:-9,rz:24,ry:26,rp:.5,lx:11,lz:-32,ly:18,lp:1.2},out:{...open,by:62}}),{ring:[[-.5,0],[-.38,1],[-.08,1],[0,0]],whirl:[[-.5,0],[-.04,2*tau,'lin']],plane:[[-.5,-.7],[-.26,.7],[-.04,-.3]],cone:[[-.5,.1]]},{gap:.62,strike:.1,stop:.06,
    body:[[-.44,{y:20,...low}]],go:{lift:[[-.34,0],[-.1,.72,'out'],[.02,.7],[.26,0,'in']],turn:[[-.4,0],[-.06,tau,'io']]},
    cam:film(.62,{yaw:1.3,pitch:-.06,dist:3.7,up:.25},{dist:3.1,roll:.06}),fx:[[-.3,'ring',{on:'hero',size:1.1,life:.35}],[0,'scatter',{n:22,speed:5}],[0,'ring',{size:1.2,life:.3}]]})]},
  // One turn on her toes, wrapped in her own ribbon.
  'aid.whip':{family,gesture:true,tail:.42,beats:[{gap:.52,body:[[-.3,{y:-3,lean:0,bow:-.1,...high,bx:26,by:66,bz:8,bp:1.3,bw:-.2,rx:-4,rz:3,lx:6,lz:-10,lp:1}],[0,{y:-3,bow:-.16,...high,...open,rx:-4,rz:3,lx:6,lz:-10,lp:1}]],
    lash:{...circle(-.46,.34,2.4,{cone:-.5})},go:{turn:[[-.44,0],[.1,-tau,'io']]},cam:film(.52,{yaw:1.1,pitch:.08,dist:3.3,at:.18,up:.1},{dist:2.9}),fx:[[0,'ring',{on:'feet',flat:true,size:1.6,life:.5}],[0,'scatter',{on:'hero',flat:true,n:16,swirl:3}]]}]},
  // It falls open, goes once round and cracks at nothing: she has arrived.
  'swap.whip':{family,gesture:true,tail:.4,beats:[{gap:.46,body:[[-.26,{y:10,ax:10,ay:12,az:26,ap:-.4,aw:1.2}],[-.1,{...high,...open}],[.03,{y:6,ax:-44,ay:52,az:20,ap:.4,aw:-1,...open}]],
    lash:{...circle(-.36,-.02,1.4,{plane:PI/2,cone:0})},cam:film(.46,{yaw:1.1,pitch:0,dist:3.2,at:.18,up:.2},{dist:2.8}),fx:[[.03,'burst',{on:'tip',size:.7,life:.25}],[.03,'ring',{on:'tip',size:.6,life:.25}],[.03,'sound',{play:'swish'}]]}]}
}
// The line reaches a mark in the air: she stays where her own steps put her.
for(const r of Object.values(book))r.aerial=true
export default book
