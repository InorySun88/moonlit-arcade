import {pose,shot as shape} from '../kata.js'
import {tuck,dive,split,shot} from '../routine-parts.js'

const PI=Math.PI,family='bow'
// ---------------------------------------------------------------- bodies
// The follow-through: the string hand flies back, the bow tips forward out of a loose grip.
const open={turn:-1,coil:-.6,ax:-50,ay:50,az:-26,ap:.3,aw:-1.2,ar:1.4}
const aim=(d={},l={})=>()=>{
  const draw=pose(shape(family,'level').draw,d)
  return {dir:[1,0],draw,wind:draw,hit:pose(draw,nocked(d)),loose:pose(draw,open,l),out:pose(draw,open,l)}
}
const level={bx:7,by:49,bz:49,ax:-15,ay:48,az:-7}
// Both hands on the string, a third of the way back.
const nocked=d=>{
  const p={...level,...d},near=(a,b)=>b+(a-b)*.3
  return {ax:near(p.ax,p.bx)-2,ay:near(p.ay,p.by),az:near(p.az,p.bz)}
}
const sky={y:3,z:-2,lean:-.17,bow:-.3,nod:-.42,bx:5,by:91,bz:20,bp:1.22,ax:-14,ay:50,az:-4,ap:1.1}
const kneel={y:43,z:-2,rx:-13,rz:-34,rp:1.15,lx:11,lz:31,lp:0,by:50,ay:49}
const low={y:33,z:-6,lean:.06,rx:-22,rz:-37,rp:.5,rw:-.9,lx:16,lz:37,lp:0} // a deep, wide stance
const flat={br:-1.45,by:44,bz:50,ay:46,ax:-17}
const down={lean:.16,bow:.2,nod:.1,by:27,bz:48,bp:-.62,ay:60,az:-4,ap:-.5} // from above
// ---------------------------------------------------------------- one shot
// d: the pose at full draw. travel: seconds in the air. hold: how long she stands at full draw.
const fire=(gap,travel,d,o={})=>{
  const {hold=.1,pull=.2,kick=.8,loose,body=[],fx=[],...rest}=o
  // The string follows the hand: it starts back with it and is home when the pose is.
  return {gap,travel,draw:hold+min(pull,.12),wait:hold,s:aim(d,loose),
    body:[[-travel-hold-min(pull,.12),nocked(d),'wind'],...body],
    fx:[...(kick?[[-travel,'ring',{on:'hilt',size:kick*.75,life:.24,face:0,away:4}],[-travel,'burst',{on:'hilt',size:kick*.8,life:.2,power:.7}]]:[]),...fx],...rest}
}
const {min}=Math
// Light that leaves through the far side of the mark.
const pierce=(o={})=>[[0,'scatter',{along:[0,.08,1],cone:.28,speed:6.5,n:12,life:.5,...o}],[.01,'ring',{size:1.1,face:0,life:.32}]]
// A figure drawn in the air: stars at the points, light between them.
const figure=(t,points,life=.7,size=.8,fx=[],self=false)=>({
  more:points.slice(1).map((p,i)=>[t+i*.05,.05,{self,from:points[i],to:p,line:life,loft:0,size}]),
  fx:[...fx,...points.map(([x,y,z],i)=>[t-.05+i*.05,'burst',{on:self?'hero':'foe',x,y,z,size:.42,life,power:.9}])]})

// Cameras. t: seconds from contact, r: the release.
const close=(t,r,o={})=>[[t-.24,{w:0,yaw:1.25,pitch:.04,dist:2.9,fov:40,at:.2,roll:0,up:0,shift:0}],[t,{w:1,yaw:1.8,pitch:-.05,dist:1.9,fov:38,at:.03,up:.16,roll:.05,...o}],[r,{yaw:(o.yaw??1.8)-.1}]]
const race=(o={},rest={})=>[[0,{yaw:1.2,pitch:.02,dist:3.2,fov:56,at:.5,up:0,roll:-.04,...o},'in'],[.32,{dist:3.7,fov:46,at:.48,roll:0,...rest}]]
// Wings of light at her shoulders. They stay with her.
const wing=(t,life,span=1,size=1)=>({more:[-1,1].flatMap(k=>[0,1,2,3].map(i=>
  [t+i*.03,.1,{self:true,from:[k*.1,1.36,-.12],to:[k*span*(1.5-.24*i),1.36+span*(.85-.46*i),-.45],loft:span*(.26-.05*i),line:life,size}]))})
const still={y:6,z:0,lean:-.02,bow:-.03,lx:9,lz:20,rx:-9,rz:-19,rp:.02,lp:0} // drawn up tall, both soles down
const stand={y:1,z:0,turn:-.3,coil:0,lean:0,bow:0,rx:-8,rz:-4,rp:0,lx:9,lz:9,bx:30,by:16,bz:12,bp:0,bw:.3,br:0,ax:-18,ay:10,az:14,ap:-.7,aw:-.2}
const release={ax:-40,ay:49,az:-26,ap:.2,aw:-1.1,coil:-.45} // the hand that let go stays where it was
// Her hand calls the hanging arrows down: once up, once at the mark.
const volley=(arrow,up,strike)=>({family,tail:.46,beats:[{gap:.42,travel:.18,arrow,stop:.06,knock:{push:.2,tilt:.22},
  body:[[-.26,up],[-.02,{...up,...strike}],[.2,{...up,...strike,az:strike.az-2}]],
  cam:shot([-.42,{w:0,yaw:1.2,pitch:.04,dist:3,fov:44,at:.25,roll:0,up:0}],[-.26,{w:1,yaw:1.35,pitch:-.06,dist:3.2,fov:54,at:.34,up:.3,roll:.04}],...race({up:.2,at:.47})),
  fx:[[-.26,'ring',{on:'hero',y:1.9,flat:true,size:1.2,life:.4}],[-.24,'scatter',{on:'hero',y:1.9,n:10,speed:1.8}],[0,'burst',{size:1.1,life:.3}],...pierce({n:16})]}]})
// A support card: into the pose, a beat of stillness, out of it.
const sign=(to,fx,cam={})=>({family,gesture:true,tail:.44,beats:[{gap:.4,body:[[-.06,to],[.16,{...to,y:to.y+1}]],fx,
  cam:shot([-.4,{w:0,yaw:1.3,pitch:.02,dist:2.9,fov:42,at:.12,roll:0,up:.1}],[-.05,{w:.9,yaw:1.6,pitch:-.08,dist:2.6,...cam}],[.24,{yaw:(cam.yaw??1.6)+.12}])}]})

export default {
  // ================================================================ 逐星: she plays to the sky
  // The bow goes up over her head and opens on the way down.
  weapon_bow:{family,tail:.42,beats:[
    fire(.58,.12,{},{hold:.13,pull:.24,stop:.05,
      body:[[-.4,{y:2,lean:-.06,bow:-.14,nod:-.1,bx:4,by:74,bz:33,bp:.35,ax:-7,ay:71,az:22}]],
      cam:shot(...close(-.24,-.12),...race()),
      fx:[[-.28,'burst',{on:'tip',size:.6,life:.2}],...pierce(),[.06,'burst',{y:.75,x:.3,size:.5,life:.5}]]})]},
  // One arrow straight up. She has already turned the bow round her hand when the sky answers.
  tech_bow:{family,tail:.44,after:[],beats:[
    fire(.5,.14,sky,{mute:true,hold:.1,arrow:{to:[0,6,-1.9],loft:0,size:1.5},kick:1,
      cam:shot([-.5,{w:0,yaw:.9,pitch:.05,dist:3,fov:42,at:.2,roll:0,up:0}],[-.2,{w:1,yaw:1.3,pitch:-.2,dist:2.5,fov:50,at:.05,up:.3,roll:.06}],[0,{up:.7,pitch:-.3,fov:56}])}),
    {gap:.3,travel:.17,arrow:{from:[.7,5.4,-2.4],loft:0,size:3,stay:.3},stop:.1,shake:.045,knock:{push:.34,tilt:.3},
      body:[[-.33,{...sky,spin:-2*PI,ax:-34,ay:60,az:-10}],[-.17,{y:4,bow:-.2,nod:-.3,bx:18,by:70,bz:28,bp:.9,spin:-PI,ax:-30,ay:76,az:14,ap:1.2}],[-.02,{y:19,z:6,lean:.2,turn:-.2,coil:.3,bow:.06,lx:11,lz:36,rz:-32,rp:.4,bx:28,by:20,bz:-6,bp:-.5,ax:-9,ay:46,az:50,ap:.1,aw:0}],[.2,{y:21,z:7,lean:.22,turn:-.2,coil:.34,lx:11,lz:36,rz:-32,rp:.4,bx:30,by:18,bz:-9,bp:-.6,ax:-9,ay:43,az:51,ap:0,aw:0}]],
      cam:shot([-.12,{yaw:1.25,pitch:-.16,dist:3.1,at:.35,up:.5,fov:58}],[0,{yaw:1.1,pitch:.06,dist:3.3,fov:60,at:.5,up:.05,roll:-.06},'in'],[.34,{dist:3.8,fov:46,at:.48,roll:0}]),
      fx:[[0,'crack',{on:'floor',size:1.7,life:1}],[0,'dust',{on:'floor',size:2.2}],[.01,'ring',{on:'floor',flat:true,size:2,life:.4}],[.02,'scatter',{on:'floor',along:[0,1,0],cone:.6,speed:4.5,n:14}]]}]},
  // A full turn with the bow laid flat. The arrows leave in a ring and close it around the mark.
  arts_stars_3:{family,tail:.45,beats:[
    fire(.64,.2,{...flat,...low,y:24,rz:-30,lz:30},{hold:.06,pull:.16,arrow:{n:5,bend:1.15,loft:.12,size:1.2,spread:.2},stop:.05,
      body:[[-.5,{y:12,turn:-.6,coil:-.4,bx:34,by:40,bz:22,br:-1.45,bp:0,bw:.6,ax:-34,ay:44,az:4}]],
      go:{turn:[[-.54,0],[-.24,-2*PI,'io']]},trace:[[-.5,-.26]],
      cam:shot([-.6,{w:0,yaw:.9,pitch:.2,dist:3.1,fov:42,at:.15,roll:0,up:0}],[-.34,{w:1,yaw:.7,pitch:.34,dist:2.9,fov:46,at:.1,roll:.05}],[-.2,{yaw:.66}],[0,{yaw:.85,pitch:.3,dist:3.5,fov:54,at:.48,roll:-.03},'in'],[.35,{dist:3.7,fov:46}]),
      fx:[[-.48,'scatter',{on:'hero',y:1.2,flat:true,swirl:5,speed:2.2,n:22,life:.8}],[-.2,'ring',{on:'hero',flat:true,y:1.25,size:1.9,life:.4}],[0,'ring',{on:'all',flat:true,size:1.5,life:.42}],[.05,'ring',{flat:true,size:2,life:.4,y:.3}],[0,'scatter',{on:'all',flat:true,swirl:4,n:12,speed:3}]]})]},
  // Three heights, three stars, and the lines between them.
  arts_stars_6:{family,tail:.55,beats:[
    fire(.5,.1,{by:62,bz:43,bp:.32,ay:53,y:6,lean:-.08,bow:-.1},{hold:.08,stop:.03,go:{side:[[-.4,0],[-.12,-.5,'out']]},
      cam:shot([-.5,{w:0,yaw:1.2,pitch:.08,dist:3.1,fov:42,at:.3,roll:0,up:0}],[-.16,{w:1,yaw:1.35,pitch:-.05,dist:3,fov:50,at:.42,roll:.05}],[0,{at:.46,dist:3.3,fov:52}]),
      fx:[[.02,'burst',{y:1.25,x:-.15,size:.8,life:1.2}]]}),
    fire(.34,.1,kneel,{hold:.05,pull:.1,stop:.03,go:{side:[[-.3,-.5],[-.12,.35,'io']]},cam:shot([0,{yaw:1.2,pitch:-.1,roll:-.05,at:.5}]),
      fx:[[-.12,'dust',{on:'feet',size:1.3}],[.02,'burst',{y:-.55,x:-1.15,size:.8,life:.9}]]}),
    fire(.4,.11,{...flat,y:12},{hold:.08,pull:.14,stop:.09,kick:1.1,knock:{push:.3,tilt:.24},go:{side:[[-.36,.35],[-.14,0,'io']],z:[[-.3,0],[-.13,-.35,'out']]},
      cam:shot([-.12,{yaw:1.05,dist:3.2}],[0,{yaw:.72,pitch:.06,dist:3.4,fov:54,at:.52,roll:.05},'in'],[.4,{dist:3.7,at:.5,fov:48,roll:0}]),
      ...figure(.03,[[-.15,1.25,0],[-1.15,-.55,-.1],[1.1,-.35,-.1],[-.15,1.25,0]],.7,.8,pierce({n:18}))})]},
  // She takes a star out of the sky with her bare hand, and shoots it.
  arts_stars_7:{family,tail:.44,beats:[
    fire(.8,.11,{y:16,rz:-34,lz:32},{hold:.13,pull:.16,arrow:{size:3.2,loft:0,stay:.2},kick:1.4,stop:.11,shake:.04,knock:{push:.42,tilt:.32},
      more:[[-.5,.16,{self:true,from:[-.7,5.6,-.4],to:[.08,2.05,.1],loft:0,size:2}]],
      body:[[-.54,{y:-1,turn:-.3,coil:.1,lean:-.08,bow:-.16,nod:-.5,rx:-8,rz:-6,lx:8,lz:8,ax:-6,ay:95,az:8,ap:1.5,aw:0,ar:0,bx:24,by:14,bz:12,bp:-.6}],[-.46,{y:3,turn:-.35,coil:0,lean:-.06,bow:-.1,nod:-.4,rx:-8,rz:-6,lx:8,lz:8,ax:-8,ay:90,az:10,ap:1.4,aw:0,ar:0,bx:24,by:18,bz:16,bp:-.5}]],
      cam:shot([-.78,{w:0,yaw:1.3,pitch:0,dist:2.8,fov:42,at:.1,roll:0,up:.1}],[-.56,{w:1,yaw:1.55,pitch:-.26,dist:2.4,fov:46,at:.02,up:.42,roll:-.05}],[-.44,{up:.36}],[-.22,{yaw:1.8,pitch:-.03,dist:1.9,fov:38,up:.12,roll:.05}],[-.11,{yaw:1.72}],...race({dist:3,fov:62})),
      fx:[[-.5,'burst',{on:'hero',y:2.05,size:1.3,life:.4}],[-.5,'ring',{on:'hero',y:2.05,size:.9,life:.35}],[-.48,'scatter',{on:'hero',y:2.05,n:14,speed:1.6,life:.6}],[-.22,'burst',{on:'tip',size:1.1,life:.3}],[0,'pillar',{on:'floor',size:.5,high:3.6,life:.5,power:.6}],...pierce({n:22,speed:8}),[0,'rush',{life:.3}]]})]},
  // A handful of arrows for the heavens. She turns her back on what comes down.
  arts_stars_8:{family,tail:.55,after:[],beats:[
    fire(.5,.13,{...sky,...low,y:26},{mute:true,hold:.09,arrow:{n:5,spread:.24,to:[0,6,-1.8],loft:0,size:1.4,bend:.4},kick:1.2,
      cam:shot([-.5,{w:0,yaw:.8,pitch:.05,dist:3,fov:42,at:.2,roll:0,up:0}],[-.18,{w:1,yaw:1.05,pitch:-.22,dist:2.6,fov:52,at:.08,up:.25,roll:.06}],[0,{up:.6,pitch:-.3}]),fx:[[-.13,'dust',{on:'feet',size:1.6}]]}),
    {gap:.36,travel:.18,arrow:{n:5,wide:.5,from:[.2,5,-1.4],loft:0,bend:0,stay:.8,size:1.5},stop:.04,
      go:{turn:[[-.32,0],[-.05,-PI,'io']]},
      body:[[-.03,{y:1,turn:.12,coil:.1,lean:-.02,nod:.18,rx:-8,rz:-4,rp:0,lx:9,lz:9,bx:36,by:24,bz:8,bp:.1,bw:.7,br:0,ax:-20,ay:6,az:6,ap:-.6}]],
      cam:shot([-.1,{yaw:.5,pitch:.02,dist:3.1,fov:52,at:.42,up:.22,roll:0}],[0,{yaw:.42,dist:3.1}]),
      fx:[[0,'dust',{on:'all',floor:true,size:1.6}],[0,'ring',{on:'all',floor:true,flat:true,size:1.4,life:.35}]]},
    {gap:.26,travel:.18,arrow:{n:6,wide:.42,from:[-.3,5,-1.2],loft:0,bend:0,stay:.7,size:1.5},stop:.03,cam:shot([0,{yaw:.36,dist:3}]),fx:[[0,'ring',{on:'all',floor:true,flat:true,size:1.7,life:.35}]]},
    {gap:.3,travel:.2,arrow:{n:3,wide:.3,from:[0,5.6,-1.6],loft:0,bend:0,stay:.35,size:2.6},stop:.09,shake:.05,knock:{push:.24,tilt:.26},
      body:[[-.02,{y:1,turn:.12,coil:.1,lean:-.02,nod:.18,rx:-8,rz:-4,rp:0,lx:9,lz:9,bx:36,by:24,bz:8,bp:.1,bw:.7,br:0,ax:-20,ay:6,az:6,ap:-.6}],[.22,{y:2,turn:.1,coil:.1,nod:.2,rx:-8,rz:-4,rp:0,lx:9,lz:9,bx:36,by:23,bz:8,bp:.1,bw:.7,br:0,ax:-20,ay:6,az:6,ap:-.6}]],
      go:{turn:[[.24,-PI],[.5,-2*PI,'io']]},
      cam:shot([0,{yaw:.3,dist:3.2,fov:58,at:.45,roll:.03},'in'],[.35,{yaw:.7,dist:3.6,fov:46,up:0,roll:0}]),
      fx:[[0,'crack',{on:'all',floor:true,size:1.6,life:.9}],[0,'pillar',{on:'floor',size:.6,high:3.6,life:.5,power:.6}],[.02,'scatter',{on:'all',n:14,along:[0,1,0],cone:.7,speed:4}]]}]},
  // From star to star up into the night, until the whole river comes down with her.
  arts_stars_9:{family,whole:true,tail:1,after:[],most:1.45,beats:[
    fire(.56,.12,{y:12},{hold:.1,stop:.05,kick:1,go:{lift:[[.03,0]]},cam:shot(...close(-.24,-.12,{pitch:-.14}),[0,{yaw:1.2,pitch:0,dist:3.2,fov:54,at:.48,up:0,roll:-.04},'in']),fx:pierce()}),
    ...[[-.75,1,1.35,-.1,2.9,.4,{...down,...split}],[.75,1.55,.62,.1,2.9,.5,{...down,...dive,by:22,bp:-.72}],[-.35,1.15,1.7,-.2,2.7,.3,{...flat,...tuck,by:34,bp:-.3,ay:54}],[.6,1.7,1.05,.26,3.3,.45,{...down,...split}]].map(([side,lift,yaw,pitch,dist,up,d],i)=>
      fire(.27,.1,d,{hold:.03,pull:.09,stop:.02,arrow:{n:i===2?3:1,size:1.4,loft:0,bend:.5},go:{side:[[-.12,side,'io']],lift:[[-.13,lift,'out'],[.02,lift-.08]],z:[[-.12,-.2-.15*(i%2)]]},
        knock:{push:.05,tilt:.12},cam:shot([-.06,{yaw,pitch,dist,fov:58,at:.42,up,roll:i%2?.08:-.08}]),
        fx:[[-.13,'ring',{on:'feet',flat:true,size:.9,life:.4}],[-.13,'scatter',{on:'feet',n:5,speed:1.4,life:.6}]]})),
    {mute:true,gap:.6,arrow:null,go:{lift:[[-.12,2.35,'out'],[0,2.4]],side:[[-.2,0,'io']],z:[[-.1,-.9,'out']],turn:[[-.5,0],[-.1,-2*PI,'io']]},
      body:[[-.34,{...tuck,bx:16,by:30,bz:26,ax:-12,ay:32,az:24}],[0,{...dive,...nocked(sky),y:0,lean:-.2,bow:-.3,nod:-.4,bx:4,by:90,bz:20,bp:1.2}]],
      cam:shot([-.55,{w:.6}],[-.3,{w:1,yaw:1.2,pitch:-.1,dist:3.6,fov:56,at:.36,up:.1,roll:0}],[0,{yaw:.8,pitch:-.24,dist:3.6,fov:58,at:.3,up:.2,roll:.07}]),
      ...figure(-.04,[[-2.1,1.1],[-1.4,2.1],[-.55,1.75],[.35,2.5],[1.1,1.9],[1.9,2.35]].map(([s,y])=>[.73*s-1,y,.68*s+1.1]),1.6,1.1,[],true)},
    fire(1.06,.16,{...down,...dive,by:20,bz:48,bp:-.78,ay:66,az:-6,bow:.28},{hold:.34,pull:.34,kick:2.2,arrow:{size:5,loft:0},stop:.2,shake:.08,knock:{push:.7,pop:0,tilt:.5,hold:.2,span:1},
      go:{lift:[[-.16,2.5,'lin'],[.12,1.9],[.42,0,'in']],z:[[-.16,-.9],[.05,-1.15,'out']]},slow:[[-.62,-.2,.45]],
      more:Array.from({length:7},(_,i)=>[.03+i*.045,.2,{from:[(i%2?1:-1)*(.7+i*.24),4.4,-1.6],loft:0,size:1.6}]),
      body:[[.44,{...kneel,y:46,turn:-.6,coil:-.2,lean:.18,bow:.14,bx:26,by:16,bz:14,bp:-.5,ax:-30,ay:12,az:-6,ap:-.6}],[.66,{...kneel,y:46,turn:-.6,coil:-.2,lean:.14,bow:.08,bx:26,by:16,bz:14,bp:-.5,ax:-30,ay:14,az:-4,ap:-.6}]],
      cam:shot([-.86,{w:1,yaw:.95,up:.3,pitch:-.22,dist:3.4,at:.26}],[-.66,{yaw:1.4,up:.45,pitch:-.16,dist:2.8,at:.05}],[-.46,{yaw:1.75,pitch:-.1,dist:2.15,fov:46,at:.02,up:.34,roll:.08}],[-.18,{yaw:1.62,dist:1.85}],[0,{yaw:1,pitch:.02,dist:4,fov:64,at:.5,up:.5,roll:-.08},'in'],[.6,{yaw:1.15,dist:4,fov:48,at:.52,up:0,roll:0,pitch:.1}]),
      fx:[[-.95,'scatter',{on:'hero',y:1.05,n:46,from:1.25,flat:true,speed:3,swirl:3.4,life:1.6,size:.11,drag:1.5}],[-.9,'ring',{on:'hero',y:1.2,size:2.4,life:.8}],[-.6,'ring',{on:'hero',y:1.3,size:2,life:.7,flat:true}],[-.4,'burst',{on:'tip',size:1,life:.4}],
        [0,'crack',{on:'floor',size:2.8,life:1.8}],[0,'dust',{on:'floor',size:3.4,life:.9}],[.02,'pillar',{on:'floor',size:1.05,high:5,life:1}],[0,'rush',{life:.45}],[.03,'ring',{on:'floor',flat:true,size:3.4,life:.6}],[.16,'ring',{on:'floor',flat:true,size:2.4,life:.6}],
        [.1,'scatter',{on:'floor',n:50,speed:5,swirl:3,along:[0,1,0],cone:.9,life:1.7,size:.12}],[.45,'dust',{on:'feet',size:1.4}]]})]},
  // ================================================================ 霜隼: she is never where the arrow left from
  // A slide on one hip under the line, and a snap shot out of it.
  arts_falcon_1:{family,tail:.42,beats:[
    fire(.44,.1,{y:44,z:-4,lean:-.2,bow:.1,lx:12,lz:56,lp:-.2,rx:-17,rz:-26,rp:.95,by:52,ay:50},{hold:.05,pull:.12,stop:.04,arrow:{size:1.5},
      go:{z:[[-.4,-.25,'out'],[-.06,.95,'out'],[.12,1.02],[.4,0,'io']],lift:[[.13,0],[.26,.28,'out'],[.39,0,'in']]},
      cam:shot([-.4,{w:0,yaw:1.4,pitch:-.02,dist:3,fov:46,at:.3,roll:0,up:0}],[-.2,{w:1,yaw:1.5,pitch:-.12,dist:2.7,fov:50,at:.26,up:-.12,roll:-.08}],[0,{yaw:1.3,dist:3,fov:56,at:.5,roll:.05},'in'],[.3,{dist:3.6,fov:46,roll:0,up:0,pitch:.02}]),
      fx:[...[-.34,-.25,-.16,-.07].map(t=>[t,'scatter',{on:'feet',n:7,along:[0,.35,-1],speed:3.2,life:.5}]),[-.32,'dust',{on:'feet',size:1.6}],...pierce()]})]},
  // A hop back onto the perch. The whole hunt is in the eye behind the string.
  arts_falcon_2:{family,tail:.44,beats:[
    fire(.66,.09,{...low,...flat,br:-.75,y:36,lean:.2,nod:-.05,by:46,ay:47,az:-9},{hold:.2,pull:.14,stop:.06,arrow:{size:1.6},kick:.5,knock:{push:.26,tilt:.2},
      body:[[-.52,{...tuck,bx:20,by:34,bz:26,ax:-16,ay:30,az:18}]],
      go:{z:[[-.62,0],[-.36,-.75,'out']],lift:[[-.62,0],[-.5,.42,'out'],[-.37,0,'in']]},
      cam:shot([-.62,{w:0,yaw:1.5,pitch:.05,dist:3,fov:44,at:.12,roll:0,up:0}],[-.36,{w:1,yaw:1.85,pitch:-.04,dist:1.8,fov:36,at:.02,up:-.02,roll:-.06}],[-.09,{yaw:1.95,dist:1.45,fov:33,up:.02}],[0,{yaw:.95,pitch:.03,dist:3.5,fov:58,at:.5,up:0,roll:.05},'in'],[.32,{dist:3.9,fov:46,roll:0}]),
      fx:[[-.36,'dust',{on:'feet',size:1.6}],[-.36,'scatter',{on:'feet',flat:true,n:12,speed:3}],[-.2,'burst',{on:'tip',size:.7,life:.25}],...pierce({n:16})]})]},
  // In low with the bow as a blade, up through the mark, and a back-flip that looses on the way over.
  arts_falcon_3:{family,tail:.5,close:.8,beats:[
    {gap:.46,arrow:null,stop:.06,knock:{push:.08,pop:.35,tilt:.3},trace:[[-.14,.16]],
      go:{f:[[-.4,0],[-.03,1,'in']]},
      body:[[-.2,{...low,y:32,lean:.36,bow:.1,turn:.5,coil:.4,bx:36,by:4,bz:-12,bp:-.9,bw:.5,br:-.2,ax:-22,ay:34,az:14}],[-.06,{y:26,z:8,lean:.24,turn:.2,coil:.2,lx:12,lz:34,rz:-34,rp:.7,bx:26,by:16,bz:34,bp:-.4,bw:.2,br:0,ax:-26,ay:36,az:6}],
        [0,{y:12,z:12,lean:.02,turn:-.3,coil:-.2,bow:-.1,lx:11,lz:30,rz:-34,rp:.9,bx:10,by:52,bz:50,bp:.5,bw:0,br:.1,ax:-34,ay:38,az:-8}],[.1,{y:2,z:10,lean:-.12,turn:-.6,coil:-.5,bow:-.25,nod:-.2,lx:10,lz:24,rz:-26,rp:.9,bx:2,by:92,bz:20,bp:1.5,bw:0,br:.2,ax:-40,ay:26,az:-14}]],
      cam:shot([-.42,{w:0,yaw:1.3,pitch:.02,dist:3,fov:46,at:.4,roll:0,up:0}],[-.1,{w:1,yaw:1.5,pitch:-.12,dist:2.9,fov:50,at:.5,roll:.08}],[0,{yaw:1.4,dist:3,fov:56,roll:-.05},'in']),
      fx:[[-.3,'dust',{on:'feet',size:1.6}],[-.04,'arc',{dir:[-.15,1.2],size:1.75,life:.42,y:-.1}],[0,'scatter',{along:[0,1,0],cone:.5,speed:5,n:16}]]},
    fire(.6,.12,{...dive,by:42,bp:-.12,ay:52,bow:.12},{hold:.05,pull:.14,stop:.07,arrow:{size:1.8,loft:0},kick:1,knock:{push:.2,pop:.1,tilt:.28},
      go:{f:[[-.46,1],[-.08,0,'out']],z:[[-.46,0],[-.08,-.3,'out']],lift:[[-.46,0],[-.24,1.2,'out'],[-.1,1.02],[.16,0,'in']],flip:[[-.45,0],[-.17,-2*PI,'lin']]},
      cam:shot([-.26,{yaw:1.5,pitch:-.06,dist:3.7,fov:52,at:.36,up:.3}],[0,{yaw:1.15,pitch:.04,dist:3.5,fov:56,at:.5,up:.35,roll:.05}],[.34,{dist:3.8,fov:46,up:0,roll:0}]),
      fx:[[-.44,'dust',{on:'feet',size:1.8}],[-.3,'scatter',{on:'hero',n:12,swirl:3,speed:2}],[.17,'dust',{on:'feet',size:1.4}],...pierce()]})]},
  // One foot on the snow, the other behind her: a long glide, a turn, and the arrow leaves from the glide.
  arts_falcon_5:{family,tail:.52,beats:[
    fire(.74,.12,{y:5,z:4,lean:.34,bow:-.2,nod:-.05,turn:-.85,lx:4,lz:6,rx:-13,ry:52,rz:-50,rp:1.75,rw:-.2,by:44,bz:50,ay:50,az:-6},{hold:.12,pull:.18,stop:.05,arrow:{size:1.7},
      body:[[-.6,{y:22,lean:.1,turn:.2,coil:.3,bx:34,by:34,bz:4,bp:-.2,ax:-32,ay:36,az:8,lx:12,lz:18,rz:-24,rp:.6}]],
      go:{side:[[-.68,0],[-.52,-.4,'io'],[.02,.75,'io'],[.3,.5]],lift:[[-.62,0],[-.46,.15],[.26,.15],[.42,0]],turn:[[-.6,0],[-.26,-2*PI,'io']],z:[[-.5,0],[-.05,-.35]]},
      ...wing(-.2,.62,.8,1.3),
      cam:shot([-.7,{w:0,yaw:1.1,pitch:.05,dist:3.2,fov:44,at:.2,roll:0,up:0}],[-.4,{w:1,yaw:1.25,pitch:.02,dist:3,fov:46,at:.14,roll:.05}],[-.12,{yaw:1.55,pitch:-.05,dist:2.8,at:.22}],[0,{yaw:1.25,dist:3.4,fov:54,at:.48,roll:-.04},'in'],[.36,{dist:3.7,fov:46,roll:0}]),
      fx:[...[-.56,-.48,-.4,-.32,-.24,-.16,-.08].map(t=>[t,'scatter',{on:'feet',n:6,flat:true,speed:1.6,rise:.5,life:.8}]),[-.4,'ring',{on:'feet',flat:true,size:1.5,life:.6}],...pierce(),[.05,'ring',{on:'feet',flat:true,size:1.2,life:.5}]]})]},
  // A cartwheel with no hands. The first arrow leaves head down, the second on the way to the floor.
  arts_falcon_6:{family,tail:.5,beats:[
    fire(.6,.11,{...split,turn:-.9,lean:.05,by:54,bz:46,bp:.3,ay:44,az:-6,ap:.4},{hold:.05,pull:.14,stop:.05,arrow:{size:1.5,loft:0},
      go:{lift:[[-.5,0],[-.17,1.35,'out'],[-.02,1.35]],roll:[[-.5,0],[-.17,-PI,'out'],[-.02,-PI*.97,'lin']],side:[[-.5,0],[-.1,-.35]]},
      cam:shot([-.5,{w:0,yaw:1.2,pitch:.02,dist:3.1,fov:46,at:.3,roll:0,up:0}],[-.2,{w:1,yaw:1.3,pitch:-.08,dist:2.9,fov:52,at:.32,up:.3,roll:-.08}],[0,{yaw:1.2,dist:3.4,fov:54,at:.46,up:.3,roll:.04}]),
      fx:[[-.48,'dust',{on:'feet',size:1.7}],[-.3,'scatter',{on:'hero',n:12,swirl:4,speed:2}]]}),
    fire(.36,.1,{...kneel,y:46,lean:.04},{hold:.05,pull:.1,stop:.08,arrow:{size:1.8},kick:1,knock:{push:.26,tilt:.26},
      go:{roll:[[-.15,-2*PI,'io']],lift:[[-.36,1.35],[-.15,0,'in']],side:[[-.3,-.35],[-.1,.1]]},
      cam:shot([-.1,{yaw:1.35,pitch:-.12,dist:3.1,fov:52,at:.42,up:0,roll:.05}],[0,{at:.5,roll:-.04}],[.34,{yaw:1.15,dist:3.7,fov:46,roll:0,pitch:.04}]),
      fx:[[-.15,'dust',{on:'feet',size:2}],[-.15,'scatter',{on:'feet',flat:true,n:14,speed:3.4}],...pierce({n:18})]})]},
  // The stoop: over the top with wings spread, one arrow straight down, and she lands right behind it.
  arts_falcon_7:{family,tail:.54,after:[],beats:[
    fire(.78,.13,{...dive,lean:.5,bow:.36,nod:.1,by:10,bx:9,bz:48,bp:-.95,ax:-17,ay:60,az:6,ap:-.8},{hold:.14,pull:.16,stop:.13,shake:.045,arrow:{size:3,loft:0},kick:1.3,knock:{push:.3,tilt:.42},
      body:[[-.58,{...tuck}],[.08,{...low,y:47,turn:-.5,coil:-.1,lean:.36,bow:.2,nod:-.3,bx:34,by:18,bz:-14,bp:-.3,bw:.8,ax:-20,ay:-22,az:32,ap:-1,aw:0}],[.24,{...low,y:47,turn:-.5,coil:-.1,lean:.32,bow:.16,nod:-.3,bx:36,by:20,bz:-14,bp:-.3,bw:.8,ax:-20,ay:-21,az:32,ap:-1,aw:0}]],
      go:{lift:[[-.68,0],[-.34,2.1,'out'],[-.12,2.05],[.07,0,'in']],z:[[-.68,0],[-.3,.75,'out'],[-.12,.8],[.07,1.5,'in'],[.26,1.5],[.5,0,'io']],flip:[[-.64,0],[-.32,2*PI,'io']]},
      slow:[[-.3,-.13,.5]],...wing(-.3,.42,1,1.5),
      cam:shot([-.68,{w:0,yaw:1.2,pitch:0,dist:3.2,fov:48,at:.35,roll:0,up:0}],[-.32,{w:1,yaw:1.3,pitch:-.2,dist:3.6,fov:54,at:.4,up:.4,roll:.08}],[-.12,{yaw:1.22,pitch:-.18,dist:3.3,up:.38}],[0,{yaw:1.1,pitch:.04,dist:3.3,fov:62,at:.55,up:.2,roll:-.08},'in'],[.24,{at:.5,up:-.05,dist:3.3,fov:52}],[.45,{dist:3.7,fov:46,roll:0,up:0}]),
      fx:[[-.66,'dust',{on:'feet',size:1.8}],[-.3,'scatter',{on:'hero',n:16,speed:2.4,life:.8}],[0,'crack',{on:'floor',size:1.6,life:1}],[.07,'dust',{on:'feet',size:2.4}],[.07,'ring',{on:'feet',flat:true,size:2.2,life:.45}],[.07,'scatter',{on:'feet',shape:'shard',n:20,along:[0,1,0],cone:.9,speed:4.4,fall:5}]]})]},
  // She sweeps the frost off the floor with the bow and sends five arrows after it.
  arts_falcon_8:{family,tail:.52,beats:[
    fire(.76,.16,{...low,...flat,y:26,lean:.05},{hold:.06,pull:.15,arrow:{n:5,bend:.75,loft:.05,spread:.26,size:1.9},kick:1.3,stop:.1,shake:.045,knock:{push:.3,tilt:.3},trace:[[-.6,-.34]],
      body:[[-.64,{y:30,turn:.5,coil:.4,lean:.2,bx:40,by:4,bz:-4,bp:-.25,bw:1.1,br:-1.4,ax:-24,ay:36,az:10}],[-.45,{y:50,turn:-.2,coil:-.4,lean:.42,rx:-14,rz:-6,rp:.7,lx:44,lz:30,lp:-.1,lw:.9,bx:24,by:-26,bz:34,bp:-.2,bw:.6,br:-1.4,ax:-36,ay:30,az:-10}]],
      go:{turn:[[-.64,0],[-.3,-2*PI,'io']]},
      cam:shot([-.7,{w:0,yaw:1,pitch:.08,dist:3.2,fov:46,at:.2,roll:0,up:0}],[-.42,{w:1,yaw:.9,pitch:.2,dist:2.9,fov:50,at:.14,up:-.2,roll:.07}],[-.16,{yaw:.8,pitch:.1}],[0,{yaw:.75,pitch:.12,dist:3.6,fov:58,at:.5,up:0,roll:-.06},'in'],[.36,{dist:3.9,fov:47,roll:0}]),
      fx:[...[-.52,-.44,-.36,-.28].map(t=>[t,'scatter',{on:'feet',n:12,flat:true,speed:4.2,rise:.8,life:.7}]),[-.5,'dust',{on:'feet',size:2.4}],[-.3,'ring',{on:'feet',flat:true,size:2.4,life:.5}],
        [-.16,'scatter',{on:'feet',n:26,along:[0,.18,1],cone:.35,speed:9,life:.7,shape:'shard'}],[0,'crack',{on:'all',floor:true,size:1.7,life:1.1}],[0,'scatter',{on:'all',floor:true,shape:'shard',n:16,along:[0,1,0],cone:.6,speed:5,fall:5,size:.13}],[.02,'ring',{on:'all',floor:true,flat:true,size:1.8,life:.4}]]})]},
  // The hunt goes all the way round the mark, then up to the moon, and comes home as one white bird.
  arts_falcon_9:{family,tail:1.05,most:1.55,after:[],beats:[
    fire(.5,.1,{y:44,z:-4,lean:-.2,bow:.1,lx:12,lz:54,lp:-.2,rx:-17,rz:-26,rp:.95,by:52,ay:50},{hold:.05,pull:.12,stop:.05,arrow:{n:3,bend:.4,size:1.5},go:{z:[[-.42,-.3,'out'],[-.08,1,'out']],side:[[-.4,0]]},
      cam:shot([-.45,{w:0,yaw:1.4,pitch:0,dist:3.1,fov:46,at:.3,roll:0,up:0}],[-.16,{w:1,yaw:1.5,pitch:-.12,dist:2.9,fov:52,at:.3,up:-.1,roll:-.08}],[0,{yaw:1.3,at:.5,dist:3.2,fov:56,roll:.04}]),
      fx:[[-.4,'dust',{on:'feet',size:1.8}],[-.2,'scatter',{on:'feet',n:12,along:[0,.3,-1],speed:3.4}],...pierce()]}),
    // over the mark, head down
    fire(.5,.1,{...tuck,turn:-.9,by:22,bz:46,bp:-.7,ay:60,az:-2},{hold:.04,pull:.1,stop:.03,arrow:{n:3,bend:.3,size:1.5,loft:0},go:{z:[[-.36,1.2,'lin'],[-.1,2.5],[.04,3]],lift:[[-.4,0],[-.14,2,'out'],[0,2]],flip:[[-.38,0],[-.02,2*PI,'io']],turn:[[-.2,0]],side:[[-.2,0]]},
      cam:shot([-.1,{yaw:1.45,pitch:-.1,dist:3.6,fov:56,at:.5,up:.55,roll:.07}],[0,{yaw:1.5}]),fx:[[-.38,'dust',{on:'feet',size:1.6}],[-.2,'scatter',{on:'hero',n:10,swirl:3}]]}),
    // from behind it
    fire(.42,.1,{...low,y:30},{hold:.04,pull:.1,stop:.03,arrow:{n:3,bend:.5,size:1.5},go:{z:[[-.2,4.6,'out'],[.03,4.6]],lift:[[-.2,0,'in']],turn:[[-.36,0],[-.14,-PI,'out']]},knock:{push:-.12,tilt:.14},
      cam:shot([-.1,{yaw:1.75,pitch:-.04,dist:3.4,fov:54,at:.5,up:0,roll:-.05}],[0,{yaw:1.85}]),fx:[[-.2,'dust',{on:'feet',size:1.7}],[-.18,'scatter',{on:'feet',flat:true,n:10,speed:3.4}]]}),
    // and back round it, head over heels
    fire(.5,.1,{...split,turn:-.9,by:54,bz:46,bp:.3,ay:44,az:-6,ap:.4},{hold:.04,pull:.1,stop:.03,arrow:{n:3,bend:.4,size:1.5,loft:0},go:{side:[[-.3,1.35,'io'],[-.1,.7]],z:[[-.3,2.2,'lin'],[-.1,.1,'out']],lift:[[-.38,0],[-.14,1.3,'out'],[0,1.3],[.14,.2,'in']],turn:[[-.3,-2*PI+.001,'io']],roll:[[-.36,0],[-.14,-PI,'out'],[-.06,-PI*1.06,'lin'],[.14,-2*PI,'out']]},
      cam:shot([-.12,{yaw:1.2,pitch:-.06,dist:3.5,fov:54,at:.44,up:.4,roll:.06}],[0,{yaw:1.15}]),fx:[[-.36,'scatter',{on:'feet',n:10,speed:3}]]}),
    {mute:true,gap:.62,arrow:null,go:{lift:[[-.18,0],[.0,2.5,'out']],z:[[-.22,-.5],[0,-1.3,'out']],side:[[-.2,0,'io']],turn:[[-.3,0]],roll:[[-.3,0]]},
      body:[[-.2,{...low,y:24,lean:.3,turn:-.5,bx:22,by:12,bz:10,bp:-.7,ax:-26,ay:8,az:-10}],[-.04,{...dive,y:-4,lean:-.16,bow:-.26,nod:-.2,turn:-.3,coil:0,bx:44,by:58,bz:4,bp:.6,bw:1,ax:-44,ay:58,az:0,ap:.6,aw:-1}]],
      ...wing(.02,1.2,1.5,2.2),
      cam:shot([-.36,{w:1,yaw:1.35,pitch:-.05,dist:3.6,fov:50,at:.4,up:0,roll:0}],[0,{yaw:.5,pitch:-.36,dist:3.3,fov:56,at:.06,up:.4,roll:.05}]),
      fx:[[-.28,'dust',{on:'feet',size:2.4}],[-.28,'crack',{on:'feet',size:1.2,life:.7}],[.0,'ring',{on:'hero',y:1.3,size:2.6,life:1.2,color:0xffffff}],[.04,'ring',{on:'hero',y:1.3,size:2.1,life:1}],[.0,'burst',{on:'hero',y:1.3,size:1.8,life:.7,power:.6,color:0xdff4ff}],[0,'scatter',{on:'hero',y:1.3,shape:'feather',n:34,speed:3.4,life:1.6,size:.15}]]},
    fire(.96,.16,{...down,...dive,by:18,bz:48,bp:-.8,ay:66,az:-4,bow:.3,lean:.24},{hold:.26,pull:.3,kick:2,arrow:{size:5,loft:0},stop:.2,shake:.08,knock:{push:.6,pop:0,tilt:.55,hold:.2,span:1},
      go:{lift:[[-.16,2.5],[.14,0,'in']],z:[[-.16,-1.3],[.14,1.4,'in'],[.62,1.4],[.98,0,'io']]},slow:[[-.55,-.2,.5]],
      more:[-1,1].flatMap(k=>[0,1,2].map(i=>[0,.16,{from:[k*(1.5-.35*i),2.3-.5*i,-3.6],loft:.35,size:1.5}])),
      body:[[.15,{...low,y:41,turn:-.4,coil:-.1,lean:.4,bow:.22,nod:-.35,bx:46,by:30,bz:-22,bp:.2,bw:1.2,ax:-20,ay:-22,az:32,ap:-1,aw:0}],[.6,{...low,y:40,turn:-.4,coil:-.1,lean:.34,bow:.16,nod:-.3,bx:46,by:32,bz:-22,bp:.2,bw:1.2,ax:-20,ay:-20,az:32,ap:-1,aw:0}]],
      cam:shot([-.5,{yaw:1.55,pitch:-.14,dist:2.6,fov:48,at:.02,up:.3,roll:.08}],[-.18,{yaw:1.45,dist:2.4}],[0,{yaw:1.1,pitch:.03,dist:4,fov:64,at:.5,up:.45,roll:-.09},'in'],[.2,{at:.5,up:0,dist:3.5}],[.7,{yaw:1.3,dist:3.8,fov:48,roll:0,pitch:.08}]),
      fx:[[-.36,'burst',{on:'tip',size:1,life:.4}],[0,'crack',{on:'all',floor:true,size:2.6,life:1.8}],[0,'dust',{on:'floor',size:3.4,life:.9}],[.01,'pillar',{on:'floor',size:.9,high:4.6,life:.7,power:.7}],[0,'rush',{life:.45}],[.03,'ring',{on:'all',floor:true,flat:true,size:3.2,life:.55}],
        [.02,'scatter',{on:'all',floor:true,shape:'shard',n:34,along:[0,1,0],cone:.8,speed:6.5,fall:5,size:.16,life:1.1}],[.14,'dust',{on:'feet',size:2.2}],[.16,'scatter',{shape:'feather',n:34,speed:3,rise:1.2,fall:.5,life:2,size:.15,y:.8}]]})]},

  // ================================================================ 静水: nothing moves but the arrow
  // One drop falls off the point. The string answers.
  arts_focus_1:{family,tail:.42,beats:[
    fire(.7,.08,{...still},{hold:.26,pull:.26,kick:.5,stop:.05,arrow:{size:1.3,loft:0,line:.3},body:[[-.6,{...still,...nocked({}),y:3,by:46,bz:45,turn:-.9}]],
      cam:shot([-.64,{w:0,yaw:1.6,pitch:.02,dist:2.6,fov:38,at:.1,roll:0,up:.05}],[-.38,{w:1,yaw:1.95,pitch:-.02,dist:1.7,fov:32,at:.04,up:.16}],[-.08,{yaw:1.9,dist:1.6}],[0,{yaw:1.45,pitch:-.03,dist:3.5,fov:50,at:.5,up:-.05},'in'],[.34,{dist:3.6,fov:46}]),
      fx:[[-.32,'scatter',{on:'tip',n:1,speed:.05,size:.06,fall:9,life:.9,drag:0}],[-.1,'ring',{on:'feet',flat:true,size:1.1,life:.7}],[.0,'ring',{on:'floor',flat:true,size:1.6,life:.7}],[.12,'ring',{on:'floor',flat:true,size:1.1,life:.6}]]})]},
  // The bow laid level like a horizon. One breath splits into five straight rays.
  arts_focus_2:{family,tail:.42,beats:[
    fire(.66,.1,{...still,...flat,y:10},{hold:.2,pull:.2,stop:.05,kick:.9,arrow:{n:5,bend:0,loft:0,spread:.17,wide:.85,line:.42,size:1.3},
      cam:shot([-.6,{w:0,yaw:1,pitch:.1,dist:3,fov:42,at:.15,roll:0,up:0}],[-.32,{w:1,yaw:.62,pitch:.2,dist:2.3,fov:42,at:.08,up:.2}],[-.1,{yaw:.58,dist:2.2}],[0,{yaw:.5,pitch:.34,dist:3.6,fov:54,at:.5,up:0},'in'],[.34,{dist:3.7,fov:47}]),
      fx:[[-.28,'burst',{on:'tip',size:.8,life:.24}],[0,'ring',{on:'all',floor:true,flat:true,size:1.5,life:.6}],[.1,'ring',{on:'all',floor:true,flat:true,size:1,life:.6}],[-.1,'ring',{on:'feet',flat:true,size:1.6,life:.6}]]})]},
  // She shoots into a mirror. The arrow comes out of the other one, behind the mark.
  arts_focus_3:{family,tail:.42,beats:[
    fire(.42,.09,{...still,y:7},{mute:true,hold:.12,pull:.18,kick:0,arrow:{to:[0,.12,-1.85],loft:0,size:1.5},
      cam:shot([-.42,{w:0,yaw:1.3,pitch:.04,dist:3,fov:44,at:.3,roll:0,up:0}],[-.16,{w:1,yaw:1.4,pitch:0,dist:3.1,fov:46,at:.3}]),
      fx:[[-.2,'ring',{y:.12,z:-1.85,face:0,size:.75,life:.55}],[0,'burst',{y:.12,z:-1.85,size:.8,life:.25}],[-.02,'ring',{y:.2,z:1.9,face:0,size:1.05,life:.6}]]}),
    {gap:.2,travel:.09,arrow:{from:[0,.2,1.9],loft:0,size:2.2},stop:.07,knock:{push:-.24,tilt:.24},
      cam:shot([0,{yaw:1.25,dist:3.4,fov:52,at:.62,roll:-.04},'in'],[.32,{dist:3.7,fov:46,at:.52,roll:0}]),
      fx:[[-.09,'burst',{y:.2,z:1.9,size:.9,life:.3}],[.01,'scatter',{along:[0,.1,-1],cone:.35,speed:5,n:14}],[.05,'scatter',{y:.2,z:1.9,shape:'shard',n:14,speed:2.4,fall:4,size:.1}],[.05,'scatter',{y:.12,z:-1.85,shape:'shard',n:10,speed:1.8,fall:4,size:.09}]]}]},
  // Down on one knee. The ray turns three corners and arrives from where nobody looks.
  arts_focus_7:{family,tail:.46,beats:[
    fire(.6,.06,{...kneel,coil:-.35},{mute:true,hold:.24,pull:.22,kick:.7,arrow:{to:[-1.2,1.1,-1.3],loft:0,line:.42,size:1.6},
      cam:shot([-.56,{w:0,yaw:1.5,pitch:.02,dist:2.8,fov:42,at:.15,roll:0,up:0}],[-.3,{w:1,yaw:1.85,pitch:-.04,dist:1.9,fov:36,at:.04,up:-.12}],[-.06,{yaw:1.8,dist:1.8}],[.02,{yaw:.95,pitch:.12,dist:3.9,fov:54,at:.5,up:.2},'cut']),
      fx:[[0,'ring',{x:-1.2,y:1.1,z:-1.3,face:.7,size:.6,life:.5}],[0,'burst',{x:-1.2,y:1.1,z:-1.3,size:.7,life:.4}],[.06,'ring',{x:1.4,y:.3,z:-.5,face:-.9,size:.6,life:.5}],[.06,'burst',{x:1.4,y:.3,z:-.5,size:.7,life:.4}],[.12,'ring',{x:.3,y:2,z:.7,size:.6,life:.5}],[.12,'burst',{x:.3,y:2,z:.7,size:.7,life:.4}]]}),
    {gap:.2,travel:.07,arrow:{from:[.3,2,.7],loft:0,line:.36,size:2.8},stop:.12,shake:.035,knock:{push:.24,tilt:.34},
      more:[[-.13,.06,{from:[-1.2,1.1,-1.3],to:[1.4,.3,-.5],loft:0,line:.4,size:1.9}],[-.07,.06,{from:[1.4,.3,-.5],to:[.3,2,.7],loft:0,line:.4,size:2.2}]],
      cam:shot([.04,{yaw:.95,dist:3.6,fov:52}],[.4,{yaw:1.1,dist:3.8,fov:46,up:0,pitch:.06}]),
      fx:[[0,'ring',{on:'floor',flat:true,size:2,life:.7}],[.1,'ring',{on:'floor',flat:true,size:1.4,life:.7}],[0,'ring',{size:1.5,life:.35}],[0,'scatter',{n:22,speed:5}]]}]},
  // She looses into the water at her own feet. The ripple walks out to them and stands up.
  arts_focus_8:{family,tail:.56,after:[],beats:[
    fire(.58,.05,{...kneel,turn:-.7,lean:.22,bow:.3,nod:.3,by:20,bz:42,bx:6,bp:-1.12,ay:58,az:-2,ax:-12,ap:-.9},{mute:true,hold:.2,pull:.2,kick:0,arrow:{to:[0,-1.1,-2.15],loft:0,size:1.6},
      cam:shot([-.56,{w:0,yaw:1.3,pitch:.06,dist:2.9,fov:42,at:.2,roll:0,up:0}],[-.28,{w:1,yaw:1.6,pitch:.02,dist:2.2,fov:40,at:.08,up:-.3}],[0,{yaw:1.5,pitch:.12}]),
      fx:[[0,'burst',{y:-1.05,z:-2.1,size:1.1,life:.35}],[0,'ring',{y:-1.1,z:-2.1,flat:true,size:1.4,life:.6}],[.08,'ring',{y:-1.1,z:-2.1,flat:true,size:2.6,life:.6}],[.16,'ring',{y:-1.1,z:-2.1,flat:true,size:4,life:.7}],[0,'scatter',{y:-1.05,z:-2.1,along:[0,1,0],cone:.4,speed:3.6,n:14}]]}),
    {gap:.3,arrow:null,stop:.12,shake:.04,knock:{push:.06,pop:.34,tilt:.2},
      body:[[-.1,{...kneel,y:44,turn:-.5,coil:-.1,lean:.02,bow:0,nod:.1,bx:22,by:30,bz:26,bp:0,br:0,ax:-26,ay:16,az:12,ap:-.6}],[.24,{...kneel,y:44,turn:-.5,coil:-.1,lean:0,bow:0,nod:.06,bx:22,by:31,bz:26,bp:0,br:0,ax:-26,ay:17,az:12,ap:-.6}]],
      cam:shot([-.06,{yaw:1.05,pitch:.2,dist:3.7,fov:54,at:.5,up:0}],[0,{yaw:1,pitch:.1,dist:3.4,fov:58,up:.15},'in'],[.42,{dist:3.8,fov:47,up:0}]),
      fx:[...[0,1,2].map(i=>[i*.07,'ring',{on:'all',floor:true,flat:true,size:1.2+.6*i,life:.6}]),[0,'pillar',{on:'all',floor:true,size:.55,high:3.4,life:.6}],[0,'scatter',{on:'all',floor:true,along:[0,1,0],cone:.35,speed:7.5,n:26,fall:9,size:.1,life:1}]]}]},
  // One breath, one arrow. It has already gone through when the eye opens.
  arts_focus_9:{family,tail:1.15,after:[],beats:[
    {mute:true,gap:1.15,arrow:null,
      body:[[-.85,{...stand,nod:.22}],[-.3,{...stand,y:1,nod:.16,bow:-.03}],[0,{...still,y:3,...nocked({}),bx:4,by:78,bz:34,bp:.28,ax:-6,ay:75,az:24,nod:-.02,turn:-.9,bow:-.08}]],
      cam:shot([-1.15,{w:0,yaw:1.2,pitch:.05,dist:3.4,fov:44,at:.3,roll:0,up:0}],[-.8,{w:1,yaw:1.5,pitch:-.03,dist:4.3,fov:44,at:.48,up:0}],[-.2,{yaw:1.45,dist:3.9,at:.42}],[0,{dist:3.6}]),
      fx:[...[-1,-.86,-.38,-.24].map((t,i)=>[t,'ring',{on:'feet',flat:true,size:i%2?1.7:2.6,life:1.1}]),[-.5,'scatter',{on:'floor',n:26,from:2.4,speed:.15,rise:.5,fall:-.1,life:2.2,size:.06,drag:.4}]]},
    fire(1.28,.07,{...still},{mute:true,hold:.62,pull:.5,kick:0,arrow:{to:[0,.02,3.2],loft:0,line:1.05,size:1.5},
      cam:shot([-1.1,{yaw:1.75,pitch:-.02,dist:2.6,fov:38,at:.08,up:.14}],[-.7,{yaw:2.45,pitch:0,dist:1.6,fov:32,at:.02,up:.38}],[-.075,{yaw:2.6,dist:1.25,fov:28,up:.45}],[-.06,{yaw:1.57,pitch:-.02,dist:4.3,fov:44,at:.5,up:0},'cut']),
      fx:[[-.62,'ring',{on:'feet',flat:true,size:1.8,life:1}],[-.3,'burst',{on:'tip',size:.9,life:.3,power:.8}],[-.07,'burst',{on:'hilt',size:1.2,life:.16}]]}),
    {gap:.62,arrow:null,stop:.2,shake:.07,knock:{push:.55,pop:.06,tilt:.45,hold:.24,span:1},
      body:[[-.62,{...still,...release}],[-.12,{...still,...release,y:7}],[.1,{...stand,y:4}],[.55,{...stand,nod:.24}]],
      more:[[0,.05,{from:[-1.75,0,-.25],to:[1.75,0,-.25],loft:.95,line:.85,size:3.4}],[0,.05,{from:[1.75,0,-.25],to:[-1.75,0,-.25],loft:-.95,line:.85,size:3.4}],[.03,.07,{from:[-1.5,0,-.25],to:[1.5,0,-.25],loft:.55,line:.7,size:1.8}],[.03,.07,{from:[1.5,0,-.25],to:[-1.5,0,-.25],loft:-.55,line:.7,size:1.8}]],
      cam:shot([-.5,{yaw:1.57,dist:4.3,at:.5}],[-.06,{yaw:1.5,dist:4.1}],[-.03,{yaw:.5,pitch:.03,dist:3.7,fov:54,at:.58},'cut'],[.7,{yaw:.62,pitch:.06,dist:4,fov:46,at:.5}]),
      fx:[[-.5,'ring',{on:'floor',flat:true,size:1.5,life:.7}],[0,'ring',{z:-.25,size:.62,life:.9}],[.03,'ring',{z:-.25,size:1.15,life:.8}],[0,'burst',{z:-.25,size:2.6,life:.6}],[.02,'crack',{on:'floor',size:2.2,life:1.5}],...[0,1,2,3].map(i=>[.04+i*.1,'ring',{on:'floor',flat:true,size:2+i*.7,life:.9}]),
        [.02,'scatter',{on:'floor',n:44,along:[0,1,0],cone:.7,speed:7,fall:8,size:.11,life:1.3}],[0,'rush',{life:.4}],[.1,'pillar',{on:'floor',size:.55,high:5,life:.8,power:.6}]]}]},
  // ================================================================ 弓影: the bow of another school, seen through a prism
  arts_prism_2:{family,tail:.44,beats:[
    fire(.66,.15,{...flat,y:12},{hold:.07,pull:.16,stop:.05,kick:1,arrow:{n:5,bend:.62,loft:.1,spread:.2,size:1.5,hues:[0x70f0e9,0xff6d9e,0xffd36b,0x8f8bff,0x7dff9a]},
      body:[[-.63,{spin:-2*PI}],[-.52,{y:4,turn:-.3,coil:.2,bx:20,by:62,bz:36,bp:.3,br:0,spin:-2*PI,ax:-34,ay:24,az:4}]],trace:[[-.56,-.36]],
      cam:shot([-.6,{w:0,yaw:1.2,pitch:.05,dist:2.9,fov:42,at:.15,roll:0,up:0}],[-.36,{w:1,yaw:1.35,pitch:-.05,dist:2.4,fov:44,at:.08,up:.12,roll:.05}],...race({yaw:.62,pitch:.3})),
      fx:[[-.5,'scatter',{on:'hilt',n:14,swirl:5,speed:1.8}],[0,'ring',{on:'all',size:1.3,life:.34}],[0,'scatter',{on:'all',n:12,speed:4}]]})]},
  // ================================================================ hanging arrows come down on a support card
  // They hang around her until she calls: in a crown of stars, in the spread of two wings, or as one.
  'flock.stars':[-.45,.45,.85,-.85,0,1.2].map(x=>({self:true,from:[x,2.25-.35*x*x,.1],hang:.5,loft:.5,size:1.5})),
  'flock.falcon':[-1,1,-.7,.7,-1.3,1.3].map(k=>({self:true,from:[k*1.1,1.95-.4*Math.abs(k),-.1],hang:.45,bend:0,loft:.12,size:1.5})),
  'flock.focus':[{from:[-.5,.55,-3],to:[.4,-.1,2.4],hang:.5,loft:0,line:.4,size:2.4}],
  'volley.stars':volley({self:true,from:[0,2.35,.1],loft:.5,hang:.24,size:2},{...stand,ax:-14,ay:88,az:14,ap:1.5,aw:0,nod:-.3,bow:-.14},{ax:-10,ay:44,az:50,ap:0,aw:0,lean:.12}),
  'volley.falcon':volley({self:true,from:[-1.5,1.6,-.1],loft:.12,hang:.24,size:1.8},{...low,y:20,ax:-52,ay:52,az:-10,ap:.4,aw:-1.2},{ax:8,ay:40,az:46,ap:.1,aw:.6}),
  'volley.focus':volley({from:[-.5,.6,-3],loft:0,hang:.24,size:3,line:.35},{...stand,nod:.2,ax:-7,ay:50,az:26,ap:1.4,aw:0},{ax:-9,ay:44,az:48,ap:.4,aw:0,nod:.05}),
  // ================================================================ nothing is shot
  // The bow is raised to the sky and the string is plucked once.
  'aid.bow':sign({y:2,lean:-.06,bow:-.18,nod:-.24,bx:8,by:86,bz:18,bp:.5,br:-.1,ax:-8,ay:70,az:6,ap:.8},[[0,'ring',{on:'hilt',size:1.5,life:.45}],[0,'burst',{on:'hilt',size:1,life:.3}],[.02,'scatter',{on:'hilt',n:16,speed:2.6}]]),
  // It comes round her left hand in two whole turns and stops with the string under her fingers.
  'swap.bow':{family,gesture:true,tail:.4,trace:[],beats:[{gap:.46,trace:[[-.4,-.04]],
    body:[[-.445,{spin:-4*PI}],[-.36,{y:9,turn:.2,coil:.2,bx:36,by:30,bz:6,bp:-.4,spin:-3.4*PI,ax:-28,ay:20,az:8}],[-.2,{y:4,turn:-.3,coil:0,bx:20,by:62,bz:34,bp:.3,spin:-1.6*PI,ax:-30,ay:26,az:6}],[0,{...still,...nocked({}),y:6,bp:0,spin:0}],[.16,{...still,...nocked({}),y:5,ax:-9,bp:0,spin:0}]],
    cam:shot([-.44,{w:0,yaw:1.4,pitch:0,dist:2.8,fov:42,at:.1,roll:0,up:.1}],[-.2,{w:.9,yaw:1.6,pitch:-.08,dist:2.4,fov:42,at:.04,roll:.05}],[.05,{yaw:1.75,dist:2.2,roll:0}],[.3,{dist:2.5}]),
    fx:[[0,'ring',{on:'hilt',size:1.3,life:.4}],[0,'burst',{on:'hilt',size:1.1,life:.3}],[0,'scatter',{on:'hilt',n:12,speed:2.4}]]}]},
  arts_stars_4:sign({...stand,lean:-.05,bow:-.16,nod:-.34,bx:32,by:70,bz:12,bp:.4,bw:.5,ax:-34,ay:72,az:10,ap:1.3,aw:-.5},[[-.14,'scatter',{on:'hero',y:2.5,n:26,from:1.3,speed:.5,flat:true,swirl:1.6,fall:.7,life:1.2,size:.12}],[0,'ring',{on:'hero',y:2.2,flat:true,size:1.9,life:.6}],[.08,'ring',{on:'hero',y:1.2,flat:true,size:1.9,life:.5}],[.16,'ring',{on:'feet',flat:true,size:1.9,life:.5}]]),
  arts_stars_5:sign({...stand,turn:-.4,bx:26,by:18,bz:8,ax:-8,ay:48,az:50,ap:.1,aw:0},[[0,'ring',{size:1.5,life:.5}],[.1,'ring',{size:1,life:.45}],[0,'burst',{size:1.2,life:.5}],[-.1,'scatter',{on:'hero',y:1.3,z:.6,n:14,along:[0,0,1],cone:.12,speed:9,life:.5}]],{dist:3.2,at:.42,fov:50,yaw:1.1}),
  arts_falcon_4:sign({...low,y:42,lean:.1,nod:-.1,bx:14,by:34,bz:36,br:-1.3,bp:.1,ax:-10,ay:40,az:34,ap:.9},[[0,'crack',{on:'feet',size:1.5,life:.9}],[0,'scatter',{on:'feet',shape:'shard',n:24,from:1.2,along:[0,1,0],cone:.5,speed:3.4,fall:3.5,size:.14}],[.02,'ring',{on:'feet',flat:true,size:1.7,life:.5}]],{up:-.2}),
  arts_focus_4:sign({...stand,turn:-.7,bx:4,by:44,bz:46,bp:0,br:0,ax:-14,ay:44,az:40,ap:1.5},[[0,'ring',{on:'hero',z:.8,y:1.2,face:0,size:1.25,life:.7}],[.1,'ring',{on:'hero',z:.8,y:1.2,face:0,size:.8,life:.6}],[0,'ring',{on:'feet',flat:true,size:1.6,life:.7}]]),
  arts_focus_5:sign({...stand,nod:.24,bow:.08,bx:26,by:16,bz:10,ax:-12,ay:62,az:36,ap:-.4,aw:.3},[[-.12,'scatter',{on:'hero',y:1.7,z:.42,n:22,along:[0,-1,0],cone:.12,speed:1.6,fall:6,life:.8,size:.09,spread:.3}],[.1,'ring',{on:'feet',z:.4,flat:true,size:1.2,life:.6}],[.2,'ring',{on:'feet',z:.4,flat:true,size:1.8,life:.6}]]),
  arts_focus_6:sign({...kneel,turn:-.4,coil:0,lean:.1,nod:.16,bx:26,by:26,bz:16,ax:-10,ay:2,az:44,ap:-.6,aw:0},[[0,'ring',{on:'floor',flat:true,size:1.7,life:.7}],[.1,'ring',{on:'floor',flat:true,size:1.1,life:.7}],[0,'scatter',{on:'floor',shape:'petal',n:26,flat:true,from:.3,speed:2.4,rise:.8,fall:.5,life:1.2,size:.16}],[-.1,'ring',{on:'feet',flat:true,size:1.5,life:.6}]],{dist:3.4,at:.42,fov:48,yaw:1.05,up:-.1})
}
