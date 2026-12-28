import {cut,thrust,mirror,pose,feet,K,stances} from '../kata.js'
import {tuck,dive,shot} from '../routine-parts.js'

// Twin daggers. Three ways to be the fastest one in the room:
//   日影 twilight: a burning sun. Both blades work as one: wheels, crossings, wide gold arcs, always forward.
//   绯蝶 swarm: a cloud of butterflies. She is never in front of the mark: she circles, floats, darts across.
//   月影 sleight: cold moonlight. She waits, is suddenly somewhere else, and one line says it all.
const family='daggers',PI=Math.PI,turn=2*PI,guard=stances.guard.daggers,rows=['wind','hit','out']
// ---------------------------------------------------------------- strokes for two hands
const reshape=(s,fix)=>f=>{const made=s(f);for(const k of rows)made[k]=fix(made[k]);return made}
const left=s=>f=>{const made=reshape(s,mirror)(f);made.dir=[-made.dir[0],made.dir[1]];return made}
// Both blades on one beat, mirrored. dx -1 closes them over the mark, 1 throws them open.
const both=(dx,dy,o)=>reshape(cut(dx,dy,o),v=>{
  for(const k of ['x','turn','coil','bend'])v[K[k]]=0
  for(const [a,b,s] of [['ax','bx',-1],['ay','by',1],['az','bz',1],['ap','bp',1],['aw','bw',-1],['ar','br',-1]])v[K[b]]=s*v[K[a]]
  v[K.by]+=3;v[K.bz]-=4
  return v
})
// Both blades side by side, one broad stroke.
const pair=(dx,dy,o)=>reshape(cut(dx,dy,o),v=>{
  const x=v[K.ax]-(dx>0?9:0)
  v[K.ax]=x;v[K.bx]=x+21;v[K.by]=v[K.ay]-7;v[K.bz]=v[K.az]-3
  for(const [a,b] of [['ap','bp'],['aw','bw'],['ar','br']])v[K[b]]=v[K[a]]
  return v
})
const jab=(high=40,o={})=>thrust({wind:{ap:.05,ax:-26,ay:high-14,az:-4,y:22},hit:{ay:high,az:53,aw:.05,ar:.6,y:26},flags:{dir:[-.8,.12]},...o})
const lunge=thrust({wind:{turn:0,coil:0,y:31,z:-15,ax:-24,ay:20,az:-9,ap:.05,aw:.1,bx:24,by:20,bz:-9,bp:.05,bw:-.1,br:-.85},
  hit:{turn:0,coil:0,y:33,z:20,lean:.42,ax:-8,ay:38,az:54,bx:8,by:36,bz:54,bp:.02,bw:-.03,br:-.85},out:{turn:0,coil:0,z:23,az:56,bz:56},flags:{dir:[1,0]}})
// She does not move: the cut was made earlier and only opens now.
const still=(body,dir)=>()=>{const v=pose(guard,body);return {dir,wind:v,hit:v,out:v}}
const over={turn:0,coil:0,lean:0,ax:-12,ay:78,az:12,ap:1.45,aw:.1,ar:0,bx:12,by:78,bz:9,bp:1.45,bw:-.1,br:0} // both points overhead
const red=0xff5a34,low={y:42,lean:.36,ay:22,by:20},leap={rx:-9,rz:18,ry:22,rp:.5,lx:10,lz:-24,ly:26,lp:1.2}
// ---------------------------------------------------------------- ways through the space
const D=1.09,merge=(...parts)=>{const go={};for(const p of parts)for(const k in p)(go[k]??=[]).push(...p[k]);return go}
const near=a=>a-turn*Math.round(a/turn)
// A walk around the mark, always facing it. 0 is her own side, PI/2 its flank to her right, PI its back.
const orbit=(a,b,t0,t1=0,r=1,far=r)=>{
  const go={side:[],z:[],turn:[]},n=Math.max(1,Math.ceil(Math.abs(b-a)/.45)),from=near(a)
  for(let i=0;i<=n;i++){
    const u=i/n,t=t0+(t1-t0)*u,q=from+(b-a)*u,d=r+(far-r)*u
    go.side.push([t,d*Math.sin(q),'lin']);go.z.push([t,D-d*Math.cos(q),'lin']);go.turn.push([t,q,'lin'])
  }
  return go
}
const home=(z,side,t0,t1,ease='io')=>({z:[[t0,z],[t1,0,ease]],side:[[t0,side],[t1,0,ease]]})
const hop=(t0,t1,high)=>({lift:[[t0,0],[(t0+t1)/2,high,'out'],[t1,0,'in']]})
// The light of the left blade when both cut at once: closing over the mark, or thrown open.
const X=(dy,o)=>[-.05,'arc',{size:1.5,dir:[1,dy],...o}],O=(dy,o)=>X(dy,{...o,dir:[-1,dy]})
// A gesture: one held picture seen from the front, in under a second.
const gesture=(gap,tail,body,o={})=>({family,gesture:true,tail,beats:[{gap,body,
  cam:shot([-gap,{w:0,yaw:.7,pitch:.1,dist:3.4,fov:42,at:0}],[-gap*.3,{w:.8,yaw:o.yaw??.95,pitch:o.pitch??.03,dist:2.9,fov:44,at:.12}],[tail*.6,{dist:3.1,w:.75}]),...o}]})

const twilight={
  // Two suns come up: one blade lifts the light, then both throw it open.
  weapon_daggers:{family,tail:.42,beats:[
    {gap:.36,s:left(cut(-.75,1.05,{wind:{y:36}})),stop:.02,arc:{size:1.45},
      cam:shot([-.36,{w:0,yaw:.7,pitch:.08,dist:3.3,fov:44,at:.4,roll:0}],[-.05,{w:.95,yaw:1.05,pitch:-.08,dist:2.5,at:.5,roll:.07}],[.1,{fov:50}])},
    {gap:.2,s:both(1,1.1,{wind:{y:30},out:{y:1,bow:-.2,nod:-.15}}),stop:.035,arc:{size:1.6},knock:{push:.12,tilt:.16},go:{lift:[[-.08,0],[.06,.16,'out'],[.2,0,'in']]},
      fx:[O(1.1,{size:1.6}),[.01,'scatter',{n:14,along:[0,1,0],speed:3.4}]],cam:shot([.02,{yaw:.9,dist:2.6,fov:55,roll:-.06},'in'],[.3,{fov:46,roll:0,w:.8}])}]},
  // Low, then the whole body rips upward and goes over backwards. Under a full sun the light comes down again.
  arts_twilight_3:{family,tail:.62,beats:[
    {gap:.46,solo:true,s:both(1,1.25,{wind:{y:44,lean:.4,bow:.2},hit:{y:12,lean:.05},out:{y:-2,bow:-.3,...leap}}),wait:.09,stop:.04,knock:{push:.1,pop:.45,tilt:.25},arc:{size:1.8},
      go:{lift:[[-.03,0],[.2,1.05,'out'],[.45,0,'in']],flip:[[.05,0],[.41,-turn,'io']],z:[[0,0],[.42,-.5]]},
      fx:[O(1.25,{size:1.8}),[-.02,'dust',{on:'feet',size:1.5}],[.02,'scatter',{on:'floor',n:20,along:[0,1,0],speed:4.6}],[.44,'dust',{on:'feet',size:1.2}]],
      cam:shot([-.46,{w:0,yaw:.8,pitch:.08,dist:3.2,fov:44,at:.4,roll:0}],[-.09,{w:.9,yaw:1.2,pitch:-.14,dist:2.7,fov:48,roll:.06}],[.05,{pitch:-.2,dist:3.2,fov:58,roll:-.05,up:.2},'in'],[.5,{pitch:.02,dist:3.4,fov:48,roll:0,up:0,w:.7}])},
    {gap:.38,s:both(-1,-1.1,{wind:{...tuck,y:4},hit:{...dive,y:16},out:{y:30}}),stop:.05,knock:{push:.2,tilt:.3},arc:{size:1.8},
      go:{lift:[[-.16,1.05],[0,.7,'in'],[.13,0,'in']],flip:[[-.33,0],[-.02,-turn]],z:[[-.1,-.1],[0,.05],[.3,0]]},fx:[X(-1.1,{size:1.8}),[.12,'dust',{on:'feet',size:1.6}]]}]},
  // The sun is lifted, set spinning across the field, and dropped.
  arts_twilight_4:{family,tail:.85,most:1.75,aerial:true,beats:[
    {mute:true,gap:.78,body:[[-.6,{...feet('l',12,14),y:30,lean:.3,ax:-34,ay:14,az:10,bx:34,by:14,bz:10,ap:-.4,bp:-.4}],
        [-.12,{...feet('l',9,12),y:-1,bow:-.2,nod:-.25,turn:0,coil:0,ax:-9,ay:78,az:14,ap:1.35,aw:.5,ar:0,bx:9,by:78,bz:12,bp:1.35,bw:-.5,br:0}],[.03,{...feet('l',9,12),y:2,bow:-.2,nod:-.25,turn:0,coil:0,ax:-11,ay:76,az:14,ap:1.3,aw:.6,bx:11,by:76,bz:12,bp:1.3,bw:-.6}]],
      go:{f:[[0,0],[.29,1,'in']]},slow:[[-.2,.02,.55]],trace:[[-.4,.02]],
      fx:[[-.3,'burst',{on:'tip',size:1.1,life:.55}],[-.2,'ring',{on:'tip',size:1.3,life:.5}],[-.25,'scatter',{on:'hero',y:1.9,n:26,speed:2.4,life:1}],[-.1,'dust',{on:'feet',size:2}]],
      cam:shot([-.78,{w:0,yaw:.8,pitch:.1,dist:3.2,fov:44,at:.1,roll:0}],[-.3,{w:1,yaw:2.2,pitch:-.2,dist:2.4,fov:50,at:0,up:.25}],[.02,{dist:2.2,pitch:-.24}])},
    {gap:.32,s:both(-1,-.95),stop:.05,arc:{size:1.9},fx:[X(-.95,{size:1.9})],knock:{push:.15,tilt:.25,pop:.2},go:{lift:[[0,0]],side:[[0,0]]},
      cam:shot([-.12,{yaw:1.7,at:.3}],[.03,{yaw:1.15,pitch:.1,dist:3.1,fov:58,at:.5,up:0},'in'],[.3,{pitch:.04,dist:3.3,fov:54,up:.25}])},
    {gap:.2,plain:true,s:pair(-1.14,.04),arc:{size:1.9,turn:.5},go:{turn:[[-.18,0],[-.01,turn,'lin']],lift:[[0,.7,'out']],side:[[0,.3]]}},
    {gap:.19,s:pair(1.14,.1),arc:{size:1.75,turn:-.5},go:{turn:[[-.17,0],[-.01,-turn,'lin']],lift:[[0,.9]],side:[[0,-.3]]},cam:shot([0,{roll:.06}])},
    {gap:.22,plain:true,s:both(-.3,-1.2),arc:{size:1.7},go:{roll:[[-.21,0],[-.01,turn,'lin']],lift:[[-.1,1.2,'out'],[0,1,'in']],side:[[0,.1]]},cam:shot([0,{roll:-.05}])},
    {gap:.18,s:both(1,.5),arc:{size:1.7},fx:[O(.5,{size:1.7})],go:{lift:[[0,.85]],side:[[0,0]]},knock:{push:.05,pop:.1,tilt:.15}},
    {mute:true,gap:.5,body:[[-.3,{...tuck,y:10,ax:-14,ay:56,az:10,bx:14,by:56,bz:10,ap:1.3,bp:1.3}],[0,{...leap,y:-4,bow:-.34,nod:-.1,turn:0,coil:0,ax:-30,ay:76,az:-4,ap:1.7,aw:-.4,bx:30,by:76,bz:-4,bp:1.7,bw:.4}]],
      go:{lift:[[-.04,2.1,'out'],[.1,2.15,'lin']],turn:[[-.42,0],[-.06,turn,'out']],z:[[-.42,0],[0,-.35]]},slow:[[-.12,.12,.35]],trace:[[-.36,.1]],
      fx:[[-.08,'ring',{on:'hero',y:1.4,size:1.7,life:.6}],[-.06,'burst',{on:'hero',y:1.7,size:2,life:.5}],[0,'ring',{on:'hero',y:1.4,size:1.1,life:.5}]],
      cam:shot([-.4,{yaw:1.1,pitch:-.1,dist:3.2,fov:54,at:.3,up:.1}],[0,{yaw:.75,pitch:-.36,dist:2.9,fov:58,at:.05,up:.1,roll:.1}],[.1,{yaw:.8}])},
    {gap:.42,s:both(-.35,-1.25,{wind:{...tuck,y:6},hit:{y:34},out:{y:46,bow:.4,ax:-22,ay:4,az:34,bx:22,by:4,bz:34,aw:-.7,bw:.7}}),wait:.03,strike:.09,stop:.1,shake:.06,knock:{push:.55,tilt:.5,hold:.15,span:.9},arc:{size:2.5,life:.6},
      go:{lift:[[-.3,2.15],[0,0,'in']],flip:[[-.4,0],[-.03,turn,'lin']],z:[[0,.05]]},
      fx:[[-.05,'arc',{dir:[.35,-1.25],size:2.5,life:.6}],[0,'burst',{size:1.9,life:.45}],[0,'crack',{on:'floor',size:2.1,life:1.4}],[0,'dust',{on:'floor',size:3}],[.02,'pillar',{on:'floor',size:.8,high:4,life:.75}],
        [.02,'ring',{on:'floor',flat:true,size:2.4,life:.5}],[.12,'ring',{on:'floor',flat:true,size:3.6,life:.6}],[.02,'scatter',{on:'all',n:18,speed:4}],[0,'rush',{life:.35}]],
      cam:shot([-.06,{yaw:.9,pitch:-.2,at:.3}],[0,{yaw:1.05,pitch:.1,dist:3.2,fov:64,at:.65,roll:-.06,up:0},'in'],[.5,{dist:3.9,fov:46,pitch:.18,roll:0,at:.5}])}]},
  // She becomes the wheel: over and over, blades out, and off the far side of the mark.
  arts_twilight_6:{family,tail:.68,most:1.1,aerial:true,beats:[
    {gap:.4,s:both(.3,1.2,{wind:{y:36},out:leap}),arc:{size:1.5},stop:.02,go:{lift:[[-.04,0],[.12,.7,'out']]},
      cam:shot([-.4,{w:0,yaw:.9,pitch:.08,dist:3.3,fov:44,at:.4,roll:0}],[-.05,{w:.95,yaw:1.45,pitch:.02,dist:3,fov:50,at:.5}])},
    {gap:.12,s:still({...tuck,...over},[-.2,-1.25]),arc:{size:1.5,turn:.4},stop:0,go:{flip:[[-.11,0],[0,PI/2,'lin']],lift:[[0,.8]]},cam:shot([0,{yaw:1.5}])},
    {gap:.27,plain:true,s:both(.25,-1.25,{wind:tuck,hit:tuck,out:tuck}),stop:0,arc:{size:1.7,turn:.4},go:{flip:[[0,turn,'lin']],lift:[[-.1,.95],[0,.8]]}},
    {gap:.4,s:pair(-1.1,-.5,{wind:{y:34},out:{y:34}}),stop:.05,knock:{push:-.18,tilt:.28},arc:{size:1.8,face:PI},
      go:{flip:[[-.14,turn,'lin']],lift:[[-.3,1.25,'out'],[-.13,0,'in']],z:[[-.38,0],[-.13,2.15,'lin'],[.24,2.15],[.56,0]],turn:[[-.16,0],[-.05,PI,'lin'],[.24,PI],[.5,turn]],side:[[.24,0],[.4,.8],[.56,0]]},
      fx:[[-.13,'dust',{on:'feet',size:1.5}],[0,'scatter',{n:16,speed:4}]],
      cam:shot([-.1,{yaw:1.6,dist:3.2,at:.6}],[.02,{yaw:1.75,fov:56,at:.8,roll:.05},'in'],[.5,{yaw:1.2,fov:46,roll:0,at:.5}])}]},
  // Up, over, and straight down behind two points.
  arts_twilight_8:{family,tail:.52,aerial:true,beats:[
    {gap:.62,solo:true,s:both(-.12,-1.25,{wind:{...tuck,ay:62,by:62,az:14,ap:-.9,bp:-.9},hit:{...dive,y:8,lean:.55,ax:-9,ay:36,az:46,ap:-.75,aw:.05,bx:9},out:{y:34,lean:.4,ax:-10,ay:24,az:42,ap:-.8}}),wait:.1,strike:.09,stop:.07,shake:.03,knock:{push:.2,tilt:.4,hold:.1},arc:{size:1.5,bite:.7},
      go:{f:[[-.52,0],[-.12,1]],lift:[[-.5,0],[-.2,1.7,'out'],[-.1,1.7,'lin'],[0,.62,'in'],[.12,0,'in']],flip:[[-.46,0],[-.16,turn]]},slow:[[-.2,-.09,.45]],
      fx:[[-.5,'dust',{on:'feet',size:1.4}],[-.16,'burst',{on:'tip',size:.8}],[0,'burst',{size:1.3,life:.35}],[.01,'scatter',{shape:'shard',n:22,speed:4.4,fall:3}],[.1,'crack',{on:'floor',size:1.2,life:.8}],[.1,'dust',{on:'floor',size:1.8}]],
      cam:shot([-.62,{w:0,yaw:.8,pitch:.05,dist:3.3,fov:46,at:.3,roll:0}],[-.2,{w:1,yaw:1.1,pitch:-.28,dist:2.7,fov:56,at:.15,up:.1,roll:.08}],[0,{yaw:1.25,pitch:.06,dist:2.7,fov:56,at:.6,roll:-.06,up:0},'in'],[.35,{dist:3.2,fov:44,roll:0}])},
    {gap:.24,s:both(1,.35,{wind:{y:36},out:{y:26}}),stop:.03,knock:{push:.25,tilt:.25},arc:{size:1.6},fx:[O(.35,{size:1.6}),[0,'scatter',{shape:'shard',n:16,flat:true,speed:4,fall:3}]],go:{lift:[[-.1,0],[0,0]]}}]},
  // One long red ribbon of cuts that never crosses the same air twice.
  arts_twilight_9:{family,tail:.56,most:1.77,beats:[
    {gap:.3,s:both(-1,-.8),arc:{size:1.5},fx:[X(-.8)],stop:.03,
      cam:shot([-.3,{w:0,yaw:.75,pitch:.06,dist:3.1,fov:46,at:.4,roll:0}],[0,{w:.95,yaw:1.05,pitch:.02,dist:2.7,fov:52,at:.5}])},
    // Two quick ones and a wide one: from the floor, off the floor, out of the air.
    ...[
      {plain:true,s:'nagi',go:{side:[[0,.3]]}},
      {gap:.105,plain:true,s:'age',left:true,go:{side:[[0,.42]]}},
      {gap:.19,s:pair(-1.14,.02,{wind:low,hit:low,out:low}),arc:{size:1.75,color:red},go:{side:[[-.17,.42],[0,-.4]],turn:[[-.15,0],[-.01,turn,'lin']]},fx:[[-.02,'dust',{on:'feet',size:1.2}]],cam:shot([0,{yaw:.9,roll:-.05,pitch:.06}])},
      {plain:true,s:cut(.95,-.4,{wind:{y:34,ay:28}}),go:{side:[[0,-.45]]}},
      {plain:true,s:left(jab(34)),go:{side:[[0,-.2]]}},
      {gap:.19,s:both(1,1.15,{wind:{y:40},hit:{y:10},out:leap}),arc:{size:1.6,color:red},go:{side:[[0,0]],lift:[[-.03,0],[.07,.55,'out']]},fx:[O(1.15,{size:1.6,color:red})],cam:shot([0,{yaw:1.2,roll:.05,pitch:-.06}])},
      {plain:true,s:cut(-1.14,-.1,{wind:tuck,hit:leap}),go:{lift:[[0,.62]],side:[[0,.15]]}},
      {gap:.1,plain:true,s:left(cut(-1,.5,{wind:tuck,hit:leap})),go:{lift:[[0,.6]],side:[[0,.05]]}},
      {gap:.2,s:both(-.4,-1.2,{wind:tuck,hit:{...dive,y:20}}),arc:{size:1.6,color:red},go:{side:[[0,0]],turn:[[-.13,0],[-.03,-turn,'lin']],lift:[[-.1,.85,'out'],[0,.25,'in'],[.05,0,'in']]},fx:[[-.05,'arc',{dir:[.4,-1.2],size:1.6,color:red}]],cam:shot([0,{yaw:1.05,roll:-.04,pitch:.04}])}
    ].map(b=>({gap:.085,wait:0,stop:0,shake:b.plain?0:.012,...b})),
    {mute:true,gap:.3,body:[[-.12,{...feet('l',20,24),y:36,lean:.3,turn:0,coil:0,ax:26,ay:34,az:20,aw:1.7,ap:.3,bx:-26,by:28,bz:24,bw:-1.7,bp:.3}],[0,{...feet('l',24,30),y:42,lean:.36,turn:0,coil:0,ax:28,ay:32,az:16,aw:1.8,ap:.3,bx:-28,by:26,bz:20,bw:-1.8,bp:.3}]],
      go:{z:[[-.26,0],[-.06,-.95,'out']],side:[[-.2,0]],lift:[[-.26,0],[-.16,.22,'out'],[-.07,0,'in']]},slow:[[-.08,.06,.5]],fx:[[-.06,'dust',{on:'feet',size:1.5}],[0,'burst',{on:'hilt',size:1,life:.35}]],
      cam:shot([-.05,{yaw:1.25,pitch:-.12,dist:2.6,fov:50,at:.35,roll:.08}])},
    {gap:.24,s:both(1,.12,{hit:{z:18},out:{y:30}}),strike:.07,stop:.08,shake:.045,knock:{push:.4,tilt:.4,hold:.1,span:.7},arc:{size:2.2,life:.55,color:red},
      go:{z:[[-.1,-.95],[0,.1,'in'],[.14,.3,'out'],[.42,.2],[.54,0]]},
      fx:[O(.12,{size:2.2,life:.55,tilt:.6}),[0,'burst',{size:1.7,life:.4}],[.01,'scatter',{n:34,speed:5,flat:true}],[0,'rush',{life:.3}],[.02,'ring',{size:1.6}]],
      cam:shot([.02,{yaw:.95,pitch:.05,dist:3,fov:64,at:.6,roll:-.06},'in'],[.4,{dist:3.4,fov:46,roll:0}])}]},
  // 祭晨: crossed blades are offered to the first light.
  tech_daggers:gesture(.5,.4,[[-.26,{...feet('l',14,30),y:40,lean:.3,ax:-10,ay:18,az:30,bx:10,by:18,bz:30,ap:.2,bp:.2,aw:.9,bw:-.9}],[0,{...feet('l',9,12),y:-1,bow:-.18,nod:-.2,turn:0,coil:0,ax:-6,ay:70,az:24,ap:1.2,aw:.75,bx:6,by:70,bz:21,bp:1.2,bw:-.75}],[.14,{...feet('l',9,12),y:1,bow:-.16,nod:-.2,turn:0,coil:0,ax:-7,ay:68,az:24,ap:1.2,aw:.8,bx:7,by:68,bz:21,bp:1.2,bw:-.8}]],
    {trace:[[-.22,.02]],fx:[[0,'burst',{on:'tip',size:.9,life:.45}],[0,'ring',{on:'tip',size:.9}],[0,'scatter',{on:'hero',y:1.9,n:18,speed:2}]]}),
  // 金篱: planted, blades crossed, a fence of light in front.
  arts_twilight_5:gesture(.42,.42,[[-.18,{...feet('l',12,20),y:12,turn:0,coil:0,ax:-40,ay:52,az:8,ap:1.2,aw:-.9,bx:40,by:52,bz:8,bp:1.2,bw:.9}],[0,{...feet('l',26,30,18),y:28,lean:.14,turn:0,coil:0,ax:-6,ay:40,az:42,ap:1,aw:.95,bx:6,by:40,bz:38,bp:1,bw:-.95}],[.2,{...feet('l',26,30,18),y:27,lean:.12,turn:0,coil:0,ax:-6,ay:41,az:41,ap:1,aw:.95,bx:6,by:41,bz:37,bp:1,bw:-.95}]],
    {yaw:1.2,fx:[[0,'ring',{on:'hero',z:.5,face:0,size:1.1,life:.5}],[0,'dust',{on:'feet',size:1.6}],[.02,'scatter',{on:'hero',z:.5,n:16,flat:true,speed:2.6}]]}),
  // 反刃: the grips turn over in her fingers. Whoever comes now is met by both edges.
  arts_twilight_7:gesture(.4,.44,[[-.3,{y:18,ax:-24,ay:40,az:26,bx:24,by:36,bz:28}],[-.02,{y:30,turn:-.5,ax:-24,ay:40,az:26,ap:.4,aw:-.2,spin:turn,bx:22,by:30,bz:30,bp:.4,bw:.2,twirl:turn}],[.012,{y:31,turn:-.5,ax:-24,ay:42,az:26,ap:.4,aw:-1.4,bx:22,by:28,bz:30,bp:.4,bw:1.4}],[.2,{...feet('l',30,34),y:35,lean:.3,turn:-.6,ax:-26,ay:44,az:22,ap:.3,aw:-1.7,bx:20,by:26,bz:32,bp:.3,bw:1.7}]],
    {trace:[[-.3,.03]],fx:[[0,'burst',{on:'tip',size:.6}],[0,'burst',{on:'off',size:.6}],[.04,'dust',{on:'feet',size:1.2}]]}),
  'arts_twilight_7.answer':{family,tail:.5,beats:[{gap:.4,s:pair(1.14,.15),stop:.05,knock:{push:.3,tilt:.3},arc:{size:1.9},go:{turn:[[-.3,0],[-.03,-turn,'in']],lift:[[-.26,0],[-.12,.25,'out'],[0,0,'in']]},
    fx:[[-.02,'arc',{size:1.5,dir:[1.14,-.4]}],[0,'scatter',{n:18,speed:4}]],cam:shot([-.4,{w:0,yaw:.8,pitch:.1,dist:3.3,fov:46,at:.4}],[-.02,{w:.85,yaw:1.05,pitch:.05,dist:2.8,fov:54,at:.5,roll:.06}],[.3,{roll:0,fov:46}])}]},
  // 蓄阳: a full circle drawn with both arms, and the fire pulled in to her chest.
  arts_twilight_10:gesture(.48,.4,[[-.32,{...feet('l',12,14),y:4,turn:0,coil:0,bow:-.15,ax:-22,ay:76,az:8,ap:1.4,aw:-.5,bx:22,by:76,bz:8,bp:1.4,bw:.5}],[-.15,{...feet('l',18,20),y:20,turn:0,coil:0,ax:-52,ay:36,az:10,ap:.1,aw:-1.4,bx:52,by:36,bz:10,bp:.1,bw:1.4}],[0,{...feet('l',24,26),y:34,lean:.24,turn:0,coil:0,nod:.15,ax:-9,ay:22,az:30,ap:1.1,aw:.5,bx:9,by:22,bz:27,bp:1.1,bw:-.5}]],
    {trace:[[-.4,.02]],fx:[[0,'burst',{on:'hero',y:1,size:1.2,life:.5}],[.02,'ring',{on:'hero',y:1,size:1.1}],[.02,'scatter',{on:'hero',n:20,speed:2.4}]]})
}


// ---------------------------------------------------------------- 绯蝶
const above=(gap,o={})=>shot([-gap,{w:0,yaw:.7,pitch:.14,dist:3.3,fov:44,at:.45,roll:0}],[-.02,{w:.95,yaw:.8,pitch:.3,dist:2.8,fov:52,at:.6,...o}])
const petals=(n,o)=>['scatter',{n,speed:4,swirl:2.4,size:.115,life:1,...o}],spread={ax:-46,ay:46,az:-6,ap:.5,aw:-1.3,bx:46,by:46,bz:-6,bp:.5,bw:1.3}
// A dart through the mark: in at one angle, out at another, already turning for the next.
const dart=(q,high=0)=>{
  const a=near(q),b=a+PI-.45,p=(r,q)=>[r*Math.sin(q),D-r*Math.cos(q)],[x0,z0]=p(1.2,a),[x1,z1]=p(.86,a),[x2,z2]=p(1.2,b)
  return {side:[[-.07,x0],[0,x1,'lin'],[.055,x2,'lin']],z:[[-.07,z0],[0,z1,'lin'],[.055,z2,'lin']],turn:[[-.06,a],[.06,a]],lift:[[-.06,high],[.05,high]]}
}
const swarm={
  // Two wing beats from left and right, the wings close, then open in the air.
  arts_swarm_1:{family,tail:.44,beats:[
    {gap:.34,s:'nagi',go:orbit(0,.6,-.2),arc:{face:.6},cam:above(.34)},
    {gap:.15,s:'nagi',left:true,plain:true,go:orbit(.6,-.55,-.13),arc:{face:-.55}},
    {gap:.18,s:both(-1,-.7),go:orbit(-.55,0,-.14),fx:[X(-.7,{size:1.2})],arc:{size:1.2}},
    {gap:.33,s:both(1,.4,{wind:{...tuck,y:8,ax:16,bx:-16},hit:{...leap,y:4,lean:.1},out:{...leap,y:-2,bow:-.22}}),stop:.04,arc:{size:1.75,tilt:.85},knock:{push:.18,pop:.08,tilt:.2},go:{turn:[[-.31,0],[-.04,turn,'lin']],...hop(-.29,.2,.62)},
      fx:[O(.4,{size:1.75,tilt:.85}),[0,...petals(26)],[-.28,'scatter',{on:'feet',n:8,rise:1.4,swirl:3}]],cam:shot([-.1,{pitch:.02,dist:2.8,yaw:1}],[.02,{fov:58,roll:-.05,at:.5},'in'],[.35,{roll:0,fov:46}])}]},
  // Once all the way round the mark, a cut from every side, and in through the top.
  arts_swarm_2:{family,tail:.46,most:1.2,beats:['age',left(cut(-1.14,.08)),pair(-1.1,-.1,{wind:low,hit:low}),left(cut(-.9,-.8)),'nagi',jab(42),both(1,.3),both(-.5,-1.15,{wind:tuck,hit:dive})].map((s,i)=>{
    const q=turn/7*i,end=i===7
    return {gap:end?.3:i?.145:.38,s,plain:i%2===1,stop:end?.05:i?0:.02,arc:{face:near(q),size:end?1.6:1.2},knock:end?{push:.2,tilt:.3}:{push:.07,tilt:.12},
      go:{...(i?orbit(q-turn/7,q,end?-.27:-.145,0,1,end?.95:1):orbit(0,0,-.05)),...(end?hop(-.26,.12,.7):{lift:[[0,[0,0,.1,.5,.55,.2,0][i]]]})},
      fx:[[-.02,'scatter',{on:'hero',y:.7,n:9,size:.1,speed:1.2,swirl:2,life:1.1}],...(end?[[-.05,'arc',{dir:[.5,-1.15],size:1.6}],[0,...petals(34)],[.02,'ring',{on:'floor',flat:true,size:1.9}]]:[])],
      cam:i?shot([0,{yaw:.8+.09*i,pitch:end?.12:.42,dist:end?2.9:3.1,at:.8,fov:end?58:52,roll:end?-.05:0}]):above(.38,{pitch:.36,at:.75,dist:3})}})},
  // Coiled inside her own arms, needles from within, and the shell bursts.
  arts_swarm_4:{family,tail:.46,most:.5,beats:[
    {mute:true,gap:.36,body:[[-.02,{...feet('l',9,10),y:37,lean:.3,bow:.32,turn:0,coil:0,nod:.2,ax:13,ay:40,az:24,ap:.9,aw:1.1,bx:-13,by:34,bz:26,bp:.9,bw:-1.1}]],go:{f:[[-.3,0],[0,.97]],turn:[[-.3,0],[0,turn,'out']]},
      fx:[[-.22,'scatter',{on:'hero',n:22,from:.7,speed:.8,swirl:5,life:.8}]],cam:shot([-.36,{w:0,yaw:.75,pitch:.12,dist:3.1,fov:46,at:.3}],[-.02,{w:.95,yaw:1.35,pitch:.02,dist:2.5,fov:46,at:.35}])},
    {wait:0,gap:.13,s:jab(44),go:{side:[[0,.12]]}},{wait:0,gap:.13,s:left(jab(30)),plain:true,go:{side:[[0,-.12]]}},{wait:0,gap:.13,s:jab(26),go:{side:[[0,.1]]}},{wait:0,gap:.13,s:left(jab(46)),plain:true,go:{side:[[0,-.1]]}},
    {gap:.42,s:both(1,.12,{wind:{y:38,bow:.3},out:{...spread,bow:-.25,y:4}}),wait:.12,strike:.06,stop:.07,shake:.03,knock:{push:.36,pop:.08,tilt:.35},arc:{size:1.9},go:{side:[[-.2,0]],lift:[[-.05,0],[.08,.32,'out'],[.26,0,'in']]},slow:[[-.16,-.06,.5]],
      fx:[O(.12,{size:1.9,tilt:.7}),[0,'burst',{size:1.4,life:.35}],[0,'ring',{size:1.5}],[.05,'ring',{size:2.2,life:.5}],[0,...petals(46,{speed:5.5})]],
      cam:shot([-.1,{yaw:1.15,dist:2.4,at:.4}],[.02,{yaw:.95,dist:3,fov:62,at:.55},'in'],[.4,{fov:46,dist:3.2}])}]},
  // Up the mark, over it upside down, and she leaves by the horizon.
  arts_swarm_5:{family,tail:.72,aerial:true,beats:[
    {gap:.38,s:both(.4,1.2,{wind:{y:38},out:leap}),stop:.02,knock:{push:.05,pop:.12,tilt:.14},arc:{size:1.4},go:{lift:[[-.03,0],[.2,1.3,'out']]},fx:[[-.02,'scatter',{on:'feet',n:12,rise:2,swirl:3}]],
      cam:shot([-.38,{w:0,yaw:.8,pitch:.08,dist:3.3,fov:46,at:.4,roll:0}],[0,{w:.95,yaw:1.35,pitch:-.05,dist:3,fov:52,at:.5}])},
    {gap:.34,s:f=>{const s=both(-1,.05)(f);for(const [k,b] of [['wind',{ay:72,az:-6}],['hit',{ay:80,az:16}],['out',{ay:66,az:34}]])s[k]=pose(s[k],over,b,{ax:k==='wind'?-42:-8,bx:k==='wind'?42:8,aw:k==='wind'?-1:.3,bw:k==='wind'?1:-.3,...(k==='wind'?tuck:dive)});return s},stop:.045,knock:{push:.05,tilt:.4,hold:.1},arc:{size:1.5,y:.3},
      go:{lift:[[0,1.36,'out'],[.26,0,'in']],flip:[[-.26,0],[0,PI,'lin'],[.23,turn,'lin']],z:[[-.24,0],[0,1.02,'lin'],[.25,2.15,'lin'],[.4,2.15],[.68,0]],side:[[.4,0],[.54,.95],[.68,0]],turn:[[.36,0],[.66,-turn]]},
      fx:[[0,...petals(26,{y:.4})],[.26,'dust',{on:'feet',size:1.3}]],cam:shot([.02,{yaw:1.5,pitch:-.08,dist:3.2,fov:58,at:.7,up:.2,roll:.05},'in'],[.36,{yaw:1.7,pitch:.06,up:0,at:.6,fov:50,roll:0}],[.66,{yaw:1}])}]},
  // Never touches the ground: turning on the air like a leaf, wings out, over everyone at once.
  arts_swarm_6:{family,tail:.5,most:.75,aerial:true,beats:[
    {gap:.42,s:pair(-1.14,.1,{out:leap}),arc:{size:1.6},go:{lift:[[-.36,0],[-.17,.2,'out'],[0,.62]],turn:[[-.24,0],[-.02,turn,'lin']]},fx:[[-.16,'scatter',{on:'feet',n:12,rise:1.6,swirl:4}]],cam:above(.42,{pitch:.2,dist:3.3,yaw:.95})},
    {gap:.2,s:both(1,.15,{hit:leap}),plain:true,arc:{size:1.6},fx:[O(.15,{size:1.6,tilt:.8}),[0,...petals(12,{on:'all',flat:true})]],go:{turn:[[-.19,0],[-.03,turn,'lin']],lift:[[0,.8]],side:[[0,.4]],roll:[[0,.32]]}},
    {gap:.2,s:pair(1.14,-.1,{hit:leap}),arc:{size:1.7},fx:[[0,...petals(12,{on:'all',flat:true})]],go:{turn:[[-.19,0],[-.03,-turn,'lin']],lift:[[0,.72]],side:[[0,-.4]],roll:[[0,-.32]]}},
    {gap:.2,s:both(-1,.1,{hit:leap}),plain:true,arc:{size:1.6},fx:[X(.1,{size:1.6,tilt:.8}),[0,...petals(12,{on:'all',flat:true})]],go:{turn:[[-.19,0],[-.03,turn,'lin']],lift:[[0,.95]],side:[[0,0]],roll:[[0,0]]}},
    {gap:.34,s:both(1,-.4,{wind:{...tuck,y:4,ax:18,bx:-18},hit:{...dive,y:14},out:{...spread,y:36,lean:.3}}),stop:.05,knock:{push:.24,tilt:.3},arc:{size:2.1},go:{lift:[[-.18,1.2,'out'],[0,.35,'in'],[.1,0,'in']],turn:[[-.32,0],[-.05,turn,'lin']]},
      fx:[O(-.4,{size:2.1,life:.5}),[0,...petals(26)],[.08,'ring',{on:'feet',flat:true,size:2.4,life:.5}],[.04,...petals(20,{on:'all'})]],cam:shot([.02,{fov:62,pitch:.12,roll:-.05},'in'],[.4,{fov:47,roll:0}])}]},
  // Where the mark was looking, she has already been.
  arts_swarm_7:{family,tail:.62,beats:[
    {gap:.34,s:'nagi',go:merge(orbit(0,.5,-.18),{side:[[.08,-.5,'lin']],z:[[.08,2,'lin']]}),arc:{size:1.4},fx:[[0,...petals(14)]],cam:above(.34,{pitch:.14,yaw:1.2})},
    {gap:.3,s:left(cut(-1,-.6)),stop:.05,knock:{push:-.16,tilt:.24},go:merge(orbit(PI+.5,PI+.35,-.16),orbit(PI+.35,turn,.26,.56)),arc:{size:1.5,face:PI},fx:[[0,...petals(18)]]}]},
  // Both knives fly, circle behind the mark, come home through it, and she meets them half way.
  arts_swarm_8:{family,tail:.46,beats:[
    {gap:.38,s:jab(42,{hit:{ay:42,az:53,wz:98,spin:turn*1.5},out:{wz:215,wx:-60,wy:10,spin:turn*2.5}}),strike:.1,arc:null,stop:.02,go:{z:[[-.3,0],[-.12,-1.05,'out']],...hop(-.32,-.12,.3)},trace:[[-.1,.7]],
      fx:[[-.02,'arc',{size:.9,dir:[-1,.1],bite:.7}]],cam:above(.38,{yaw:1.2,pitch:.1,dist:3.5,fov:50,at:.55})},
    {gap:.23,wait:0,s:left(jab(40,{wind:{ap:.05,ax:-26,ay:26,az:-4,y:22,vz:225,vx:44,vy:12,twirl:turn*2.7},hit:{ay:40,az:53,wz:98,spin:turn*1.5,vz:235,vx:20,vy:14,twirl:turn*3},out:{wz:205,wx:-60,spin:turn*2.5,vz:225,vx:40,vy:16,twirl:turn*3.5}})),strike:.1,arc:null,go:{z:[[0,-1.05]]},fx:[[-.02,'arc',{size:.9,dir:[1,.1],bite:.7}]]},
    {gap:.32,s:still({...feet('l',16,20),y:16,turn:0,coil:0,bow:-.1,lean:0,ax:-44,ay:52,az:12,ap:.6,aw:-.3,bx:44,by:52,bz:12,bp:.6,bw:.3,wz:150,wx:40,spin:turn*4,vz:150,vx:-40,twirl:turn*4},[1,.1]),arc:{size:1.3,face:PI},stop:.03,knock:{push:-.14,tilt:.2},
      fx:[O(.1,{size:1.3,face:PI}),[0,...petals(16,{along:[0,.2,-1]})]]},
    {gap:.36,s:both(-1,-.75),body:[[-.21,{...feet('l',16,20),y:20,turn:0,coil:0,ax:-40,ay:50,az:18,bx:40,by:50,bz:18,spin:turn*6,twirl:turn*6}],[-.197,{...feet('l',16,20),y:21,turn:0,coil:0,ax:-40,ay:50,az:18,bx:40,by:50,bz:18}]],stop:.05,knock:{push:.24,tilt:.28},arc:{size:1.6},
      go:{z:[[-.19,-1.05],[-.02,0,'in']],...hop(-.17,.02,.3)},fx:[[-.21,'burst',{on:'tip',size:.5}],[-.21,'burst',{on:'off',size:.5}],X(-.75,{size:1.6}),[0,...petals(24)]],cam:shot([-.2,{dist:3.2}],[.02,{yaw:.95,dist:2.9,fov:58,roll:-.05},'in'],[.36,{fov:46,roll:0}])}]},
  // A star of straight lines through the mark, faster each time. Then it rains.
  arts_swarm_10:{family,tail:.6,most:1.22,aerial:true,beats:[
    ...Array.from({length:9},(_,i)=>({gap:i?.155:.36,s:i%3===2?both(1,.2):i%2?left(cut(-1.14,.1)):cut(-1,i%3?-.5:.6),plain:i%2===1,stop:0,wait:i?0:.035,shake:.01,knock:{push:.05,tilt:.14},go:dart(i*(PI-.45),i?[0,.4,.15][i%3]:0),
      arc:{size:1.45,face:near(i*(PI-.45)),bite:.65},fx:[[.03,'scatter',{on:'hero',n:8,size:.11,speed:1,swirl:2,life:1.1}]],cam:i?shot([0,{yaw:.85+.06*i,pitch:.38}]):above(.36,{pitch:.36,at:.9,dist:3.5,fov:54})})),
    {mute:true,gap:.4,body:[[-.04,{...tuck,y:2,bow:-.24,turn:0,coil:0,ax:-34,ay:66,az:-6,bx:34,by:66,bz:-6,ap:1.5,bp:1.5}]],go:{side:[[-.3,0]],z:[[-.3,0]],turn:[[-.3,0],[-.02,turn,'out']],lift:[[-.32,0],[-.02,1.9,'out'],[.06,1.92,'lin']]},slow:[[-.08,.08,.4]],
      fx:[[-.16,'scatter',{on:'hero',y:1.2,n:34,size:.12,from:.5,speed:1.4,swirl:5,life:1.1}],[-.04,'ring',{on:'hero',y:1.2,size:1.2,life:.5}]],cam:shot([0,{yaw:1,pitch:-.24,dist:3,fov:56,at:.2,roll:.07}])},
    {gap:.28,s:both(-.4,-1.25,{wind:tuck,hit:{y:32},out:{y:44,bow:.35}}),stop:.08,shake:.04,knock:{push:.3,tilt:.45,hold:.12},arc:{size:2},go:{lift:[[-.2,1.92],[0,0,'in']]},
      fx:[[-.05,'arc',{dir:[.4,-1.25],size:2}],[0,'burst',{size:1.5,life:.4}],[0,'dust',{on:'floor',size:2.2}],[.02,'pillar',{on:'floor',size:.6,high:3.2,life:.7}],[.02,...petals(50,{on:'floor',rise:2.6,speed:4.4,life:1.3})]],
      cam:shot([0,{yaw:1,pitch:.12,dist:3.1,fov:62,at:.65,roll:-.06},'in'],[.5,{dist:3.5,fov:46,roll:0}])}]},
  // 薄翼: a step on the air, sideways, wings half open.
  arts_swarm_3:gesture(.44,.4,[[-.24,{...tuck,y:8,ax:14,ay:30,az:22,bx:-14,by:34,bz:20}],[-.06,{...leap,...spread,y:0}],[.1,{...feet('l',16,26),...spread,y:20,bow:-.08,az:4,bz:4}]],
    {go:{turn:[[-.36,0],[-.04,turn,'out']],lift:[[-.34,0],[-.16,.5,'out'],[.06,0,'in']],side:[[-.34,0],[-.1,.3],[.1,.3],[.38,0]]},trace:[[-.3,.05]],fx:[[-.2,'scatter',{on:'hero',n:24,speed:1.8,swirl:4}]]}),
  'arts_swarm_3.answer':{family,tail:.52,beats:[{gap:.42,s:both(1,.2,{hit:leap}),stop:.04,arc:{size:1.8},go:{turn:[[-.32,0],[-.03,turn,'lin']],...hop(-.32,.16,.6)},fx:[O(.2,{size:1.8,tilt:.7}),[0,...petals(26,{flat:true})]],cam:above(.42)}]},
  // 绯蝶·万灯: both blades go up into the dark and ten thousand lights come down with them.
  arts_swarm_9:gesture(.86,.5,[[-.62,{...feet('l',18,20),y:34,lean:.2,turn:0,coil:0,ax:-20,ay:10,az:20,bx:20,by:10,bz:20,ap:.6,bp:.6}],[-.46,{...feet('l',9,10),y:-1,bow:-.2,nod:-.25,turn:0,coil:0,ax:-20,ay:74,az:18,bx:20,by:74,bz:18,ap:1.4,bp:1.4,wy:30,vy:30,spin:turn,twirl:turn}],
      [-.22,{...feet('l',9,10),y:2,bow:-.22,nod:-.3,turn:0,coil:0,ax:-38,ay:52,az:14,bx:38,by:52,bz:14,ap:.9,bp:.9,wy:120,vy:120,wx:12,vx:-12,spin:turn*3,twirl:turn*3}],[0,{...feet('l',12,12),y:6,bow:-.12,nod:-.1,turn:0,coil:0,ax:-34,ay:64,az:16,bx:34,by:64,bz:16,ap:1.2,bp:1.2,spin:turn*5,twirl:turn*5}],
      [.013,{...feet('l',12,12),y:7,bow:-.12,nod:-.1,turn:0,coil:0,ax:-34,ay:63,az:16,bx:34,by:63,bz:16,ap:1.2,bp:1.2}],[.24,{...feet('l',12,16),...spread,y:12,ay:30,by:30,ap:-.2,bp:-.2}]],
    {cam:shot([-.86,{w:0,yaw:.8,pitch:.1,dist:3.2,fov:46,at:0,up:0}],[-.42,{w:1,yaw:1.45,pitch:-.2,dist:2.5,fov:54,up:.35}],[0,{yaw:1.3,pitch:-.05,dist:2.6,up:.1}],[.3,{dist:2.8}]),trace:[[-.46,.02]],fx:[[-.44,'scatter',{on:'hero',y:1.7,n:40,speed:3.4,fall:.2,swirl:3,life:1.6}],[-.1,'ring',{on:'feet',flat:true,size:2.4,life:.6}],[0,'burst',{on:'tip',size:.8}],[0,'burst',{on:'off',size:.8}],[.02,'scatter',{on:'feet',n:40,rise:2.4,speed:2.6,swirl:3,life:1.4}]]}),
  // 映轮: two wheels turning against each other.
  arts_swarm_11:gesture(.5,.36,[[-.36,{y:14,turn:0,coil:0,ax:-26,ay:36,az:34,bx:26,by:36,bz:34,ap:.4,bp:.4,aw:0,bw:0}],[0,{y:8,turn:0,coil:0,bow:-.1,ax:-32,ay:46,az:34,bx:32,by:46,bz:34,ap:.6,bp:.6,aw:0,bw:0,spin:turn*3,twirl:-turn*3}],[.013,{y:8,turn:0,coil:0,bow:-.1,ax:-32,ay:46,az:34,bx:32,by:46,bz:34,ap:.6,bp:.6,aw:0,bw:0}]],
    {trace:[[-.34,.02]],fx:[[-.02,'ring',{on:'tip',size:.7}],[-.02,'ring',{on:'off',size:.7}],[0,'scatter',{on:'hero',z:.4,n:20,swirl:4}]]})
}
// ---------------------------------------------------------------- 月影
const cold=(gap,o={})=>shot([-gap,{w:0,yaw:.9,pitch:.06,dist:3.2,fov:44,at:.4,roll:0}],[-.05,{w:1,yaw:1.35,pitch:.01,dist:3,fov:38,at:.5,...o}])
const gone=t=>[t,'scatter',{on:'hero',n:14,speed:1.5,from:.3,life:.5}]
const calm={...feet('l',9,11),y:3,lean:0,bow:.02,turn:0,coil:0,nod:.12,ax:-27,ay:-2,az:4,ap:-.75,aw:-.25,ar:0,bx:27,by:-2,bz:4,bp:-.75,bw:.25,br:0}
const thin={size:1.7,bite:.84,life:.6}
const sleight={
  // One low step past the shoulder. The crescent is all there is to see.
  arts_sleight_1:{family,tail:.5,beats:[
    {gap:.4,solo:true,s:cut(-.55,1.15,{wind:{y:38,lean:.32},hit:{y:24},out:{y:12,bow:-.12}}),wait:.1,strike:.05,stop:.06,arc:thin,knock:{push:.1,tilt:.16},go:merge({f:[[-.14,0],[-.05,1]]},orbit(0,.95,-.09),orbit(.95,0,.3,.42)),slow:[[.02,.12,.5]],fx:[gone(-.13)],
      cam:cold(.4,{yaw:1.75,pitch:-.06,dist:2.7})},
    {gap:.3,s:left(cut(-.55,1.15,{wind:{y:38},out:{y:12}})),wait:.06,strike:.05,stop:.06,arc:thin,knock:{push:.12,tilt:.2},go:merge(orbit(.9,-.95,-.1),orbit(-.95,0,.26,.38)),slow:[[.02,.12,.4]],fx:[gone(-.11)]}]},
  // She lies back under the guard and draws the moon over herself, then rolls out of it.
  arts_sleight_2:{family,tail:.7,after:[[.46,{...feet('l',26,32),y:32,lean:.26,turn:-.5,coil:-.2,ax:-34,ay:26,az:4,ap:.1,aw:-1.2,bx:14,by:32,bz:34,bp:.2,bw:-1.1}]],beats:[
    {gap:.48,s:cut(.35,1.25,{lead:'l',wind:{y:46,z:4,lean:-.35,bow:-.3,nod:-.2,ax:8,ay:14,az:26},hit:{y:36,z:17,rz:-26,rp:.34,lean:-.42,bow:-.32,ay:44,az:52,ap:.3},out:{y:34,lean:-.5,bow:-.4,ax:-20,ay:78,az:-10}}),wait:.08,strike:.06,stop:.05,
      go:{f:[[-.34,0],[-.04,1.04,'out']],flip:[[.14,0],[.46,-turn,'io']],lift:[[.06,0],[.24,.85,'out'],[.47,0,'in']],z:[[.1,0],[.46,-.5]]},arc:{...thin,size:1.9,wide:1.1,turn:.3},knock:{push:.08,pop:.1,tilt:.24},
      fx:[[0,'ring',{face:0,size:1.25,life:.6}],[.04,'scatter',{n:14,along:[0,1,0],speed:3}],[.47,'dust',{on:'feet',size:1.2}]],cam:cold(.48,{yaw:1.5,pitch:-.08,dist:3.2,fov:44,up:.12})}]},
  // Every blow on the same bar of the gate. The last one opens it.
  arts_sleight_3:{family,tail:.5,most:.95,beats:[
    {gap:.34,s:jab(40),stop:0,go:{side:[[0,0]]},cam:cold(.34,{yaw:1.4,dist:3.1})},
    ...[left(jab(38)),jab(43),left(jab(33)),jab(36),left(jab(44))].map((s,i)=>({gap:.12,wait:0,s,plain:i%2===0,stop:0,go:{side:[[0,[0,0,.1,.14,-.08][i]]]}})),
    {mute:true,gap:.3,body:[[0,{...feet('r',14,36),y:34,z:-14,lean:.22,turn:0,coil:0,nod:.05,ax:-27,ay:22,az:-10,ap:.05,aw:.12,bx:27,by:22,bz:-10,bp:.05,bw:-.12}]],go:{side:[[-.2,0]],z:[[-.24,0],[0,-.35,'out']]},slow:[[-.06,.06,.5]],fx:[[-.04,'burst',{on:'tip',size:.7}]],
      cam:shot([-.3,{w:.6,yaw:1.35,pitch:.03,dist:2.8,fov:42,at:.4,roll:0}],[0,{w:1,yaw:1.2,pitch:-.05,dist:2.4,fov:40,at:.3}])},
    {gap:.2,s:lunge,wait:.05,strike:.05,stop:.08,shake:.035,knock:{push:.46,tilt:.3,hold:.08,span:.6},go:{z:[[-.08,-.35],[0,.1,'in'],[.3,.1]]},
      fx:[[0,'burst',{size:1.4,life:.35}],[0,'ring',{face:0,size:1.5,away:3}],[.03,'ring',{face:0,size:1,away:5}],[0,'scatter',{along:[0,.15,1],cone:.3,n:34,speed:7}],[0,'rush',{life:.3}]],
      cam:shot([.01,{yaw:1.3,pitch:.02,dist:3.1,fov:56,at:.65},'in'],[.36,{fov:42}])}]},
  // The tide: low and slow from side to side, each wave higher than the last, until it breaks.
  arts_sleight_4:{family,tail:.52,most:1.3,beats:[
    {gap:.4,s:pair(-1.14,.02,{wind:low,hit:low}),arc:{...thin,y:-.3},go:{side:[[-.2,0],[0,.4]]},cam:cold(.4,{yaw:.75,pitch:.1,dist:3.2,fov:44})},
    ...[[pair(1.14,.05,{wind:low,hit:low}),-.45],[cut(-1.1,.25,{wind:{y:36}}),.4],[left(cut(-1.1,.35,{wind:{y:34}})),-.4],[pair(-1,.6),.35],[left(cut(-.9,.8)),-.3],[both(.8,1.1),0,.35]].map(([s,x,up],i)=>
      ({gap:.15,s,plain:i%2===0,stop:0,arc:{...thin,size:1.3+.08*i},go:{side:[[0,x]],...(up?{lift:[[-.08,0],[.03,up,'out'],[.14,0,'in']]}:{})},fx:[[0,'scatter',{on:'feet',n:5,along:[x>0?1:-1,.6,0],speed:2.6}]],cam:shot([0,{roll:x*.12}])})),
    {gap:.4,s:pair(-.4,-1.2,{wind:{...tuck,y:2},hit:{y:32},out:{y:42}}),stop:.06,shake:.03,knock:{push:.3,tilt:.3},arc:{size:2,life:.5},go:{side:[[-.2,0]],lift:[[-.34,0],[-.14,.95,'out'],[0,0,'in']],turn:[[-.34,0],[-.06,turn]]},
      fx:[[0,'scatter',{on:'floor',n:44,rise:2.4,flat:true,speed:4.6}],[.02,'ring',{on:'floor',flat:true,size:2.3,life:.6}],[.12,'ring',{on:'floor',flat:true,size:3.3,life:.6}]],cam:shot([.02,{yaw:1.05,pitch:.14,fov:56,roll:0},'in'],[.4,{fov:42}])}]},
  // Ear to the ground. The ripple comes back, and she rises inside it.
  arts_sleight_6:{family,tail:.6,most:.8,aerial:true,beats:[
    {gap:.62,s:pair(-1.1,.3,{wind:{...low,y:46},hit:low}),arc:{...thin,size:1.5},body:[[-.42,{rx:-12,rz:20,rp:0,lx:12,lz:-34,lp:1.18,y:46,lean:.3,bow:.2,nod:.25,turn:0,coil:0,ax:-18,ay:-8,az:34,ap:-.7,bx:26,by:6,bz:-8}],[-.2,{rx:-12,rz:20,rp:0,lx:12,lz:-34,lp:1.18,y:47,lean:.31,bow:.2,nod:.27,turn:0,coil:0,ax:-18,ay:-9,az:34,ap:-.7,bx:26,by:6,bz:-8}]],
      go:{turn:[[-.16,0],[-.02,turn,'lin']]},fx:[[-.4,'ring',{on:'tip',y:0,flat:true,size:1.6,life:.6}],[-.26,'ring',{on:'tip',flat:true,size:2.4,life:.6}]],cam:cold(.62,{yaw:1.2,pitch:.04,dist:2.9,fov:44})},
    ...[.3,.55,.8,1.02].map((high,i)=>({gap:.17,wait:0,s:i%2?left(cut(-1.1,.45,{wind:tuck,hit:leap})):pair(-1.1,.45,{wind:tuck,hit:leap}),plain:i%2===0,stop:0,knock:{push:.03,pop:.16,tilt:.12},arc:{...thin,y:high*.5},go:{turn:[[-.15,0],[-.02,turn,'lin']],lift:[[0,high,'lin']]},
      fx:[[0,'scatter',{on:'feet',n:6,along:[0,1,0],speed:3}]],cam:shot([0,{pitch:.02-.04*i,yaw:1.2+.06*i,fov:46+i}])})),
    {gap:.34,s:both(.5,1.25,{wind:{...tuck,y:12},hit:leap,out:{...leap,bow:-.3}}),stop:.06,knock:{push:.08,pop:.4,tilt:.35},arc:{...thin,size:2},go:{lift:[[-.22,.7],[0,1.2,'out'],[.14,1.25],[.38,0,'in']]},slow:[[.02,.14,.4]],
      fx:[O(1.25,{...thin,size:2}),[0,'pillar',{on:'floor',size:.55,high:3.4,life:.7}],[.02,'scatter',{on:'all',n:20,along:[0,1,0],speed:4.4}],[.38,'ring',{on:'feet',flat:true,size:1.6}]],cam:shot([.02,{pitch:-.16,fov:54,up:.15},'in'],[.42,{pitch:.02,fov:44,up:0}])}]},
  // The moon goes dark. She is behind it, and the light comes from below.
  arts_sleight_8:{family,tail:.56,beats:[
    {gap:.56,s:cut(-.4,1.25,{wind:{y:44,lean:.34},hit:{y:14},out:{y:0,bow:-.2}}),wait:.13,strike:.055,stop:.08,knock:{push:-.12,pop:.5,tilt:.35},arc:{...thin,size:2.1,face:PI},go:merge({f:[[-.34,0],[-.29,1]]},orbit(0,PI-.06,-.29,-.23),orbit(PI-.06,turn,.36,.44)),
      slow:[[-.2,-.06,.5],[.02,.14,.45]],fx:[gone(-.33),gone(-.22),[-.18,'ring',{z:.5,size:1.5,life:.55}],[0,'ring',{size:1.2}],[.02,'scatter',{n:22,along:[0,1,0],speed:4.4}],gone(.36)],
      cam:shot([-.56,{w:0,yaw:.8,pitch:.05,dist:3.2,fov:44,at:.4,roll:0}],[-.24,{w:1,yaw:1.3,pitch:.02,dist:2.8,fov:42,at:.7}],[-.05,{yaw:1.75,pitch:-.16,at:.8}],[.02,{fov:50,dist:3,up:.1},'in'],[.36,{up:0,pitch:.02,yaw:1.4}])}]},
  // One drop falls. Before it lands she is already on the other side, and the cuts open one by one.
  arts_sleight_9:{family,tail:.78,most:.78,beats:[
    {mute:true,gap:.72,body:[[-.42,calm],[0,{...calm,nod:.16}]],slow:[[-.2,-.02,.55]],fx:[[-.58,'scatter',{on:'hero',z:.5,y:1.9,n:4,from:.01,speed:.01,size:.13,fall:4.4,drag:0,life:1,bright:2.4}],[-.03,'ring',{on:'feet',z:.5,flat:true,size:1,life:.6}],[.02,'ring',{on:'feet',z:.5,flat:true,size:2,life:.7}]],
      cam:shot([-.72,{w:0,yaw:.9,pitch:.05,dist:3,fov:42,at:.2,roll:0}],[-.34,{w:1,yaw:1.3,pitch:-.03,dist:3.1,fov:46,at:.42}],[0,{yaw:1.4,dist:2.9}])},
    {gap:.13,s:cut(-1.14,.06),strike:.04,wait:.03,stop:.05,go:{f:[[-.09,0],[-.02,1,'lin']],z:[[0,.1],[.05,2.12,'lin']],side:[[-.02,0],[0,.2],[.05,.12]]},arc:{...thin,size:2.4,wide:1.2},fx:[gone(-.1),[.05,'dust',{on:'feet',size:1.4}]],cam:shot([.1,{yaw:1.95,pitch:-.02,dist:2.7,fov:50,at:.5},'out'])},
    ...[[-1,-.7],[.9,.6],[-.5,1.1],[1.1,-.2],[-1,.4],[.3,-1.2],[-.9,-.9],[1,.8]].map((dir,i)=>({gap:i?.1:.16,wait:0,strike:.02,s:still({...calm,turn:.1},dir),plain:i%2===1,stop:0,shake:.006,knock:{push:.03*(i%2?-1:1),tilt:.13},arc:{...thin,size:1.1+.07*i,tilt:.3-.2*(i%3)}})),
    {gap:.44,s:still({...calm,y:6,nod:.3,ax:-7,ay:20,az:26,ap:.5,aw:1.1,bx:7,by:20,bz:23,bp:.5,bw:-1.1},[-.7,-1]),stop:.12,shake:.04,knock:{push:-.24,tilt:.45,hold:.2,span:.8},arc:{size:2.9,bite:.8,life:.8,tilt:.1},body:[[-.12,{...calm,ax:-34,ay:24,az:18,ap:.6,aw:-.6,bx:34,by:24,bz:18,bp:.6,bw:.6}]],
      slow:[[.03,.26,.4]],go:{z:[[.5,2.12],[.56,0,'lin']],side:[[.5,.12],[.53,.8,'lin'],[.56,0,'lin']]},
      fx:[[0,'burst',{size:1.8,life:.5}],[0,'ring',{size:1.8,life:.6}],[.02,'scatter',{n:50,speed:5,life:1.2}],[.04,'ring',{on:'floor',flat:true,size:2.8,life:.7}],[0,'sound',{play:'sheathe'}],gone(.49)],
      cam:shot([-.1,{yaw:1.9,dist:2.6,at:.4}],[.02,{fov:56,dist:2.6},'in'],[.48,{dist:2.8,fov:46}],[.7,{yaw:1.4,at:.4}])}]},
  // 反弦: one blade shown, the other kept.
  arts_sleight_5:gesture(.42,.44,[[-.2,{...feet('l',10,14),y:8,turn:-.2,ax:-20,ay:30,az:26}],[0,{...feet('r',26,30,8),y:26,lean:.05,turn:.75,coil:.2,gaze:-.7,ax:-22,ay:54,az:22,ap:.1,aw:1.3,bx:12,by:12,bz:-22,bp:.3,bw:2.4}],[.22,{...feet('r',26,30,8),y:27,lean:.05,turn:.78,coil:.2,gaze:-.72,ax:-21,ay:55,az:23,ap:.1,aw:1.35,bx:12,by:12,bz:-22,bp:.3,bw:2.4}]],
    {fx:[[0,'burst',{on:'tip',size:.7,life:.4}],[.02,'ring',{on:'feet',flat:true,size:1.5,life:.6}]]}),
  'arts_sleight_5.answer':{family,tail:.56,beats:[{gap:.44,s:left(cut(-1.14,.2,{wind:{y:30}})),wait:.12,strike:.05,stop:.08,arc:{...thin,size:2,face:PI},knock:{push:-.2,tilt:.3},go:merge({f:[[-.3,0],[-.25,1]]},orbit(0,-PI+.1,-.25,-.19),orbit(-PI+.1,0,.34,.42)),slow:[[.02,.14,.4]],
    fx:[gone(-.28),gone(-.18),[0,'scatter',{n:18,speed:3.6}],gone(.34)],cam:cold(.44,{yaw:1.7,at:.7,dist:2.8})}]},
  // 盈袖: the knives go up her sleeves and she bows a little.
  arts_sleight_7:gesture(.48,.38,[[-.26,{...feet('l',9,12),y:4,turn:.3,ax:-46,ay:44,az:12,ap:.3,aw:-1,bx:40,by:26,bz:16,bp:.2,bw:1}],[0,{...feet('r',12,16,6),y:14,lean:.16,bow:.1,nod:.16,turn:-.1,coil:0,ax:8,ay:30,az:28,ap:.1,aw:1.5,bx:-6,by:22,bz:30,bp:.1,bw:-1.5}]],
    {trace:[[-.26,0]],fx:[[-.1,'scatter',{on:'hero',n:18,speed:1.6,swirl:2}],[0,'ring',{on:'hero',y:.9,size:.9}]]}),
  // 祭暮: down on one knee, both points lowered, the light goes out of the floor.
  arts_sleight_10:gesture(.5,.42,[[-.3,{...feet('l',9,12),y:1,bow:-.1,turn:0,coil:0,ax:-12,ay:62,az:20,ap:1.4,bx:12,by:62,bz:18,bp:1.4}],[0,{rx:-12,rz:20,rp:0,rw:-.1,lx:12,lz:-34,lp:1.18,y:46,lean:.12,bow:.16,nod:.3,turn:0,coil:0,ax:-22,ay:6,az:26,ap:-.55,aw:-.5,bx:22,by:6,bz:26,bp:-.55,bw:.5}],[.2,{rx:-12,rz:20,rp:0,rw:-.1,lx:12,lz:-34,lp:1.18,y:47,lean:.13,bow:.17,nod:.32,turn:0,coil:0,ax:-22,ay:5,az:26,ap:-.55,aw:-.5,bx:22,by:5,bz:26,bp:-.55,bw:.5}]],
    {trace:[[-.26,0]],fx:[[0,'ring',{on:'feet',flat:true,size:1.5,life:.6}],[.12,'ring',{on:'feet',flat:true,size:2.4,life:.6}],[.02,'scatter',{on:'feet',n:16,rise:1.6,speed:1.4}]]})
}
export default {...twilight,...swarm,...sleight,
  // 双影星: one knife goes up as a star, the other works, and the first comes down into the last cut.
  arts_prism_5:{family,tail:.46,beats:[
    {gap:.36,s:cut(-.35,1.2,{wind:{y:36},out:{wy:70,spin:turn,ay:70,ap:1.2}}),go:{lift:[[-.03,0],[.05,.12,'out'],[.16,0,'in']]},trace:[[0,.6]],stop:.02,cam:cold(.36,{yaw:1.1,dist:2.9,fov:48})},
    {gap:.2,s:left(cut(-1.14,-.2,{hit:{vy:135,vz:10,twirl:turn*2.5},out:{vy:130,vz:12,twirl:turn*3}})),arc:{size:1.3},go:{turn:[[-.18,0],[-.03,-turn,'lin']]}},
    {gap:.4,s:both(-.9,-.9,{wind:{...tuck,y:4,ay:70,az:14},hit:{...dive,y:18}}),body:[[-.2,{...leap,y:0,bow:-.2,turn:0,coil:0,ax:-20,ay:76,az:16,ap:1.4,bx:22,by:62,bz:10,bp:1.4,spin:turn*4}],[-.187,{...leap,y:0,bow:-.2,turn:0,coil:0,ax:-20,ay:76,az:16,ap:1.4,bx:22,by:62,bz:10,bp:1.4}]],
      go:{...hop(-.34,.08,.95)},stop:.06,knock:{push:.24,tilt:.3},arc:{size:1.8},fx:[X(-.9,{size:1.8,color:0xff9ce6}),[-.2,'burst',{on:'tip',size:1}],[0,'scatter',{n:26,speed:4.4}],[.08,'dust',{on:'feet',size:1.5}]],
      cam:shot([-.2,{pitch:-.16,at:.3}],[.01,{pitch:.04,fov:58,at:.5,roll:-.05},'in'],[.36,{fov:46,roll:0}])}]},
  // Every other support card: a quick roll of both knives and a glint.
  'aid.daggers':gesture(.42,.34,[[-.3,{y:15,ax:-24,ay:30,az:26,bx:24,by:30,bz:26}],[-.01,{y:6,turn:.1,coil:.1,bow:-.12,ax:-34,ay:44,az:18,ap:.9,aw:-.5,bx:34,by:44,bz:16,bp:.9,bw:.5,spin:turn,twirl:turn}],[.012,{y:6,turn:.1,coil:.1,bow:-.12,ax:-34,ay:44,az:18,ap:.9,aw:-.5,bx:34,by:44,bz:16,bp:.9,bw:.5}]],
    {trace:[[-.28,.02]],fx:[[0,'burst',{on:'tip',size:.5}],[0,'burst',{on:'off',size:.5}],[.02,'scatter',{on:'hero',n:10,speed:1.8}]]}),
  // Drawn: both knives drop out of the air into her hands and she is moving already.
  'swap.daggers':gesture(.42,.4,[[-.34,{...feet('l',10,12),y:0,bow:-.16,nod:-.2,turn:0,coil:0,ax:-30,ay:70,az:20,ap:1.2,bx:30,by:70,bz:20,bp:1.2,wy:90,vy:90,spin:-turn*2,twirl:-turn*2}],[-.12,{...feet('l',12,14),y:4,bow:-.12,turn:0,coil:0,ax:-28,ay:66,az:20,ap:1.2,bx:28,by:66,bz:20,bp:1.2}],[0,{y:22,lean:.3,turn:0,coil:0,ax:22,ay:22,az:26,ap:-.2,aw:1.5,bx:-22,by:16,bz:30,bp:-.2,bw:-1.5}],[.12,{y:20,lean:.25,ax:-44,ay:32,az:12,ap:.2,aw:-1,bx:40,by:30,bz:16,bp:.2,bw:1}]],
    {trace:[[-.34,.14]],fx:[[-.12,'burst',{on:'tip',size:.6}],[-.12,'burst',{on:'off',size:.6}],[.02,'scatter',{on:'hero',n:12,flat:true,speed:2.6}]]})
}
