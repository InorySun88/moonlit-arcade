import {PI,tau,clamp,fade,lerp,max,min,sin,abs} from './geometry.js'
import {footwork} from './strikes.js'
import {travel} from './staging.js'

// Yinling's own battle motion. Guests keep the shared pose in yinling.js; only a clip
// composed here carries a track. Hit times and clip lengths still come from strikes.js.
//
// A pose is one flat row. Lengths are centimetres, angles radians, x is her left.
// Pelvis: x y(drop) z, turn lean tilt. Torso: coil bow bend. Head: gaze nod.
// Hands, from the pelvis: a = right, b = left (position, then pitch yaw roll of the weapon).
// slide: where the left hand holds a haft. Feet: r and l (x z, lift, pitch, yaw). shift: a side step.
// spin: a twirl of the weapon about the grip. solo: the left hand lets go of a haft. w: how far a
// thrown weapon is from the hand. twirl and vx vy vz do the same for the blade in her left hand.
// choke: how far the haft has slid back through the right hand, so a staff twirls about its middle
// (51 on the spear) and the butt can reach.
const names='x y z turn lean tilt coil bow bend gaze nod ax ay az ap aw ar bx by bz bp bw br slide rx rz ry rp rw lx lz ly lp lw shift spin solo wx wy wz twirl vx vy vz choke'.split(' ')
export const K=Object.fromEntries(names.map((k,i)=>[k,i]))
const size=names.length
export function pose(base,...over){
  const v=base?Float64Array.from(base):new Float64Array(size)
  for(const o of over)for(const k in o)v[K[k]]=o[k]
  return v
}
const flipped=['x','turn','tilt','coil','bend','gaze','shift']
const pairs=[['ax','bx',-1],['ay','by',1],['az','bz',1],['ap','bp',1],['aw','bw',-1],['ar','br',-1],
  ['rx','lx',-1],['rz','lz',1],['ry','ly',1],['rp','lp',1],['rw','lw',-1],
  ['spin','twirl',1],['wx','vx',-1],['wy','vy',1],['wz','vz',1]].map(([a,b,s])=>[K[a],K[b],s])
// The same cut from the other hand, with the other foot leading.
export function mirror(v){
  const out=Float64Array.from(v)
  for(const k of flipped)out[K[k]]*=-1
  for(const [a,b,s] of pairs){out[a]=s*v[b];out[b]=s*v[a]}
  return out
}
export function mix(out,to,w){
  if(w)for(let i=0;i<size;i++)out[i]+=(to[i]-out[i])*w
  return out
}
// Feet for a stance. The trailing heel comes up, both boots open away from the lead.
export function feet(lead,front,back,wide=10,heel=.3){
  return lead==='r'?{rx:-wide,rz:front,ry:0,rp:0,rw:-.12,lx:wide*1.1,lz:-back,ly:0,lp:heel,lw:.58}:
    {lx:wide,lz:front,ly:0,lp:0,lw:.12,rx:-wide*1.1,rz:-back,ry:0,rp:heel,rw:-.58}
}

// ---------------------------------------------------------------- stances
const guards={
  // 隐月: side-on, the edge hidden behind her hip. Nothing moves until it cuts.
  katana:pose(null,{y:7,z:1,turn:-.52,lean:.12,coil:-.2,bow:.04,ax:-27,ay:3,az:2,ap:-.5,aw:-1.62,ar:-.2,
    bx:14,by:24,bz:24,bp:.9,bw:-.5,br:.5},feet('l',30,31,11,.24)),
  // 绯蝶: low and square on the balls of both feet, points up in front of the face.
  daggers:pose(null,{y:14,z:6,turn:-.24,lean:.27,coil:-.08,bow:.17,ax:-20,ay:34,az:26,ap:.55,aw:.45,ar:-.35,
    bx:17,by:27,bz:35,bp:.35,bw:-.5,br:.4},feet('l',25,29,15,.42),{lp:.16}),
  // 狮誓: the blade rests on her shoulder and she stands under its weight.
  greatsword:pose(null,{y:5,z:1,turn:-.36,lean:.05,tilt:.03,coil:-.12,bow:-.02,ax:-15,ay:35,az:22,ap:2.5,aw:-.2,ar:0,slide:-.15},
    feet('l',26,27,14,.08)),
  // 沉钟: the head hangs low behind her, already half way into a swing.
  hammer:pose(null,{y:12,x:2,z:5,turn:-.62,lean:.25,coil:-.42,bow:.14,bend:-.06,ax:-22,ay:3,az:6,ap:-.42,aw:-2.05,ar:-.7,slide:-.21},
    feet('l',33,33,16,.12)),
  // 长风: a long, low line from the back heel to the point.
  spear:pose(null,{y:20,z:-6,turn:-.74,lean:.08,coil:-.12,bow:.05,ax:-23,ay:14,az:-12,ap:.03,aw:.13,ar:.35,slide:.46},
    feet('l',42,37,12,.05)),
  // 望星: tall and side-on, the bow lowered, string hand resting on the nock.
  bow:pose(null,{y:3,z:0,turn:-.82,lean:-.02,coil:-.14,bow:.02,ax:-3,ay:15,az:22,ap:.2,aw:.3,ar:.9,
    bx:9,by:14,bz:36,bp:-.42,bw:-.1,br:-.42},feet('l',19,17,8,.04)),
  // 荆舞: weight on the back hip, a hand at her waist, the lash idling from a loose wrist.
  whip:pose(null,{y:5,x:-4,z:-4,turn:-.3,lean:-.05,tilt:-.09,coil:.2,bow:-.05,bend:.12,ax:-33,ay:35,az:17,ap:.62,aw:-.55,ar:.5,
    bx:23,by:10,bz:3,bp:-.7,bw:1.6,br:.7},feet('l',21,13,8,.06),{lp:.34}),
  // 司辰: heels together, drawn up tall. One hand carries the orrery, the other conducts.
  special:pose(null,{y:0,z:0,turn:.16,lean:-.03,coil:.06,bow:-.03,ax:-21,ay:33,az:24,ap:1.12,aw:-.25,ar:.2,
    bx:19,by:36,bz:33,bp:1.25,bw:-.3,br:-.5},feet('r',8,10,7,.5),{rp:.12})
}
// A block meets the blow with the strongest part of each weapon.
const blocks={
  katana:{y:15,turn:-.16,coil:.1,lean:.02,ax:-15,ay:47,az:33,ap:.12,aw:1.42,ar:-.2,bx:24,by:45,bz:36,bp:.7,bw:-1.2,br:.2},
  daggers:{y:22,turn:0,coil:0,lean:.12,ax:-8,ay:43,az:38,ap:1.02,aw:.95,ar:-.4,bx:8,by:43,bz:35,bp:1.02,bw:-.95,br:.4},
  greatsword:{y:17,turn:-.3,coil:-.1,lean:.16,ax:-17,ay:52,az:33,ap:-1.05,aw:.3,ar:0},
  hammer:{y:16,turn:-.1,coil:0,lean:.13,ax:-17,ay:32,az:36,ap:.5,aw:1.25,ar:-.4,slide:-.27},
  spear:{y:15,turn:-.3,coil:-.05,lean:.1,ax:-20,ay:18,az:27,ap:1.16,aw:.55,ar:.3,slide:.4},
  bow:{y:18,turn:-.75,lean:.02,ax:-22,ay:26,az:10,bx:6,by:36,bz:42,bp:.1,bw:.5,br:-1.05},
  whip:{y:12,turn:-.1,coil:.12,lean:-.06,ax:-14,ay:52,az:33,ap:1.35,aw:.9,ar:.2,bx:15,by:30,bz:34,bp:1.1,bw:-1,br:-.3},
  special:{y:6,turn:0,coil:0,lean:-.06,ax:-22,ay:43,az:32,ap:1.4,aw:.35,ar:0,bx:22,by:43,bz:35,bp:1.5,bw:-.35,br:0}
}
// Buffs, stances and swaps. Each weapon is shown, never swung.
const casts={
  katana:{y:4,turn:-.12,coil:0,lean:-.03,nod:.1,ax:-9,ay:33,az:31,ap:1.5,aw:.1,ar:0,bx:3,by:52,bz:35,bp:1.3,bw:-1.1,br:-.2},
  daggers:{y:9,turn:.1,coil:.12,bow:-.14,lean:-.04,ax:-37,ay:37,az:15,ap:.95,aw:-.8,ar:-.4,bx:37,by:43,bz:13,bp:1.05,bw:.8,br:.4},
  greatsword:{y:5,turn:-.05,coil:0,lean:-.02,nod:.14,ax:-3,ay:27,az:33,ap:1.54,aw:0,ar:0},
  hammer:{y:7,turn:-.1,coil:0,lean:-.05,bow:-.08,ax:-5,ay:43,az:31,ap:1.5,aw:.1,ar:0},
  spear:{y:3,turn:-.2,coil:0,lean:-.03,ax:-21,ay:27,az:25,ap:1.5,aw:.05,ar:0,slide:.24},
  bow:{y:1,turn:-.5,coil:.05,bow:-.12,ax:-12,ay:48,az:20,ap:1.2,aw:.2,ar:.6,bx:14,by:62,bz:29,bp:.95,bw:-.1,br:-.2},
  whip:{y:3,x:4,turn:.2,tilt:.08,coil:-.1,bow:-.13,ax:-25,ay:66,az:10,ap:1.5,aw:-.35,ar:.4,bx:29,by:24,bz:16,bp:.4,bw:.6,br:.5},
  special:{y:-3,turn:0,coil:0,bow:-.15,nod:-.12,ax:-24,ay:61,az:22,ap:1.5,aw:-.2,ar:.1,bx:24,by:61,bz:22,bp:1.6,bw:.2,br:-.1}
}
const wins={
  katana:{y:1,turn:.3,lean:-.03,coil:.12,ax:-25,ay:-3,az:10,ap:-.95,aw:-.72,ar:.1,bx:6,by:44,bz:20,bp:1.4,bw:-1.2,br:0},
  daggers:{y:2,turn:.25,coil:.1,bow:-.06,ax:-24,ay:4,az:3,ap:-.5,aw:-.6,ar:0,bx:15,by:49,bz:23,bp:1.35,bw:-.5,br:.2},
  greatsword:{y:1,turn:.24,coil:.05,ax:-4,ay:23,az:30,ap:-1.36,aw:0,ar:0},
  hammer:{y:1,turn:.3,coil:.1,ax:-14,ay:38,az:19,ap:2.42,aw:-.3,ar:0},
  spear:{y:0,turn:.26,coil:0,ax:-24,ay:15,az:17,ap:1.53,aw:-.05,ar:0,slide:.22},
  bow:{y:0,turn:.2,coil:.1,ax:-21,ay:5,az:6,ap:-.4,aw:-.2,ar:.3,bx:22,by:9,bz:16,bp:-.2,bw:.1,br:.15},
  whip:{y:2,x:-5,turn:.3,tilt:-.11,coil:.1,ax:-19,ay:46,az:21,ap:1.1,aw:.2,ar:.3,bx:23,by:10,bz:2,bp:-.7,bw:1.6,br:.7},
  special:{y:-2,turn:.2,coil:.08,bow:-.08,ax:-23,ay:47,az:23,ap:1.35,aw:-.2,ar:.1,bx:21,by:20,bz:23,bp:1.2,bw:-.2,br:-.4}
}
// The first second of a battle: the weapon is brought in from here to the stance.
const entries={
  katana:{y:14,turn:.32,coil:.36,lean:.13,ax:20,ay:14,az:24,ap:-.18,aw:2.02,ar:-1.2,bx:20,by:10,bz:14,bp:-.1,bw:.4,br:.3},
  daggers:{y:9,turn:.4,coil:.44,ax:15,ay:21,az:21,ap:-.7,aw:1.5,ar:-.6,bx:-13,by:18,bz:25,bp:-.7,bw:-1.5,br:.6},
  greatsword:{y:20,turn:-.7,coil:-.36,lean:.23,ax:-19,ay:6,az:8,ap:-.5,aw:-1.95,ar:-.5},
  hammer:{y:4,turn:-.1,coil:0,ax:-7,ay:55,az:25,ap:2.05,aw:0,ar:0},
  spear:{y:4,turn:-.05,coil:.2,ax:-7,ay:39,az:29,ap:1.38,aw:.2,ar:.2,slide:.28},
  bow:{y:9,turn:-.2,coil:.2,ax:-9,ay:4,az:19,ap:-.4,aw:0,ar:.4,bx:19,by:3,bz:23,bp:-1.05,bw:.2,br:-.1},
  whip:{y:9,x:4,turn:.35,coil:.42,ax:7,ay:9,az:27,ap:-.4,aw:1.2,ar:.2,bx:23,by:27,bz:19,bp:.4,bw:.2,br:.4},
  special:{y:12,turn:-.1,bow:.25,nod:.18,ax:-9,ay:19,az:27,ap:.7,aw:.2,ar:0,bx:9,by:17,bz:29,bp:1.4,bw:-.2,br:0}
}
const rest=set=>Object.fromEntries(Object.entries(set).map(([k,o])=>[k,pose(guards[k],o)]))
// The seal: back turned, feet drawn in, all the attention on the mouth of the scabbard.
const seal=pose(guards.katana,{x:0,y:2,z:0,turn:.05,coil:.05,lean:-.01,bow:.03,nod:.2},feet('l',8,9,9,.05))
const iai=pose(guards.katana,{y:22,z:-2,turn:.28,coil:.42,lean:.21,bow:.1,ax:14,ay:9,az:27,aw:1.95,ap:.1,ar:-1.3,bx:19,by:8,bz:15},
  feet('r',28,31,11,.5))
const collapse={y:47,x:-3,z:-2,turn:-.12,lean:.2,coil:-.1,bow:.52,bend:.1,nod:.42,gaze:0,ax:-25,ay:9,az:26,ap:-.62,aw:-.35,ar:0,
  bx:21,by:-12,bz:27,bp:-.6,bw:.3,br:.2,slide:-.13,rx:-12,rz:24,rp:0,rw:-.1,lx:12,lz:-37,lp:1.18,lw:.1}
export const stances={guard:guards,block:rest(blocks),cast:rest(casts),win:rest(wins),entry:rest(entries),seal,iai,
  fall:Object.fromEntries(Object.entries(guards).map(([k,v])=>[k,pose(v,collapse,k==='spear'?{slide:.3}:{})]))}

// ---------------------------------------------------------------- strokes
// strike: seconds from the end of the wind-up to contact. hold: how long she waits, coiled.
export const make={
  katana:{strike:.092,hold:.075,cy:37,wx:29,wy:27,wz:14,ox:41,oy:33,oz:18,hz:49,wa:2.15,wp:2.2,oa:2.05,op:.92,low:.8,turn:.52,coil:.62,dip:16,front:47,back:45},
  daggers:{strike:.066,hold:.035,cy:35,wx:27,wy:22,wz:12,ox:32,oy:27,oz:15,hz:50,wa:1.7,wp:1.9,oa:1.8,op:1.1,low:.9,turn:.62,coil:.72,dip:19,front:36,back:36},
  greatsword:{strike:.165,hold:.06,cy:35,wx:27,wy:29,wz:14,ox:34,oy:29,oz:18,hz:43,wa:2.2,wp:2.5,oa:2.1,op:.86,low:.62,turn:.74,coil:.66,dip:24,front:51,back:48},
  hammer:{strike:.188,hold:.045,cy:33,wx:29,wy:31,wz:13,ox:33,oy:31,oz:19,hz:42,wa:2.4,wp:2.55,oa:2.2,op:.78,low:.6,turn:.84,coil:.7,dip:27,front:47,back:44},
  spear:{strike:.13,hold:.05,cy:28,wx:24,wy:21,wz:11,ox:27,oy:20,oz:15,hz:35,wa:1.75,wp:1.55,oa:1.75,op:.6,low:.45,turn:.72,coil:.58,dip:21,front:50,back:48},
  whip:{strike:.158,hold:.03,cy:40,wx:31,wy:25,wz:5,ox:39,oy:29,oz:17,hz:49,wa:1.8,wp:2.3,oa:1.8,op:1.0,low:.7,turn:.6,coil:.74,dip:13,front:38,back:35}
}
const haft=/greatsword|hammer|spear/
export const cut=(dx,dy,o={})=>family=>{
  const f=make[family],n=Math.hypot(dx,dy),u=dx/n,v=dy/n,g=guards[family]
  // Lead with the edge: its plane stays on the line of the cut from wind-up to follow-through.
  const edge=clamp(Math.atan2(-u,-v),-2,2)*(haft.test(family)?.55:.8)
  const up=max(0,v),down=max(0,-v),flat=abs(u),lead=o.lead||(u<=0?'r':'l')
  const hand=haft.test(family)?-3:-7
  const wind=pose(g,feet(lead,f.front*.42,f.back*.72,11,.12),{
    x:-3*u,z:-9,y:f.dip*(.42+.82*up)-6*down,turn:u*f.turn*.62,coil:u*f.coil,lean:.11*up-.09*down,bow:.17*up-.15*down+.03,bend:-.07*u,
    ax:hand+u*f.wx,ay:f.cy-v*f.wy,az:f.wz,aw:u*f.wa,ap:down*f.wp-up*f.low,ar:edge,
    bx:15-6*u,by:32+8*down,bz:33,bp:.8,bw:-.6,br:.4},o.wind)
  const hit=pose(g,feet(lead,f.front,f.back,11,.34),{
    x:2*u,z:11,y:f.dip*(.8+.14*down-.3*up),turn:-u*f.turn*.52,coil:u*f.coil*.12,lean:.3-.17*up,bow:.13*down+.04,bend:.02*u,
    ax:hand+3*u,ay:f.cy+3,az:f.hz,aw:u*.2,ap:.1*down-.1*up,ar:edge,
    bx:27,by:28,bz:5,bp:.2,bw:.6,br:.7},o.hit)
  const out=pose(hit,{
    x:4*u,z:14,y:f.dip*(.72+.6*down-.5*up),turn:-u*f.turn,coil:-u*f.coil,lean:.33+.1*down-.38*up,bow:.25*down-.17*up+.05,bend:.11*u,
    ax:hand-u*f.ox,ay:f.cy+v*f.oy,az:f.oz+7*(1-flat),aw:-u*f.oa,ap:-down*f.op+up*f.wp*.7,ar:edge,
    bx:36,by:27+8*down,bz:-19,bp:-.1,bw:1.15,br:.95},o.out)
  return {dir:[dx,dy],wind,hit,out,...o.flags}
}
// The point travels in a straight line. Hips and back leg give the reach.
export const thrust=(o={})=>family=>{
  const g=guards[family],spear=family==='spear',lead=o.lead||'r'
  const wind=pose(g,feet(lead,17,33,11,.1),{y:21,z:-13,x:-3,turn:-.72,coil:-.5,lean:.14,bow:.05,
    ax:spear?-25:-28,ay:spear?27:31,az:spear?-26:-15,ap:.02,aw:.12,ar:spear?.4:.85,slide:.56,bx:11,by:39,bz:44,bp:.5,bw:-.4,br:.5},o.wind)
  const hit=pose(g,feet(lead,51,46,10,.62),{y:25,z:15,turn:.44,coil:.42,lean:.34,bow:.07,
    ax:-7,ay:spear?35:38,az:spear?39:51,ap:.02,aw:.03,ar:spear?.4:.85,slide:spear?.13:.2,bx:33,by:35,bz:-26,bp:.1,bw:1.5,br:.9},o.hit)
  const out=pose(hit,{z:18,turn:.52,coil:.5,az:spear?42:52},o.out)
  return {dir:[1,0],wind,hit,out,...o.flags}
}
const whipCrack=options=>cut(-.45,-1.15,{wind:{x:-6,tilt:-.12,bow:-.2,az:-7},...options})
const strokes={
  katana:{
    kesa:cut(-.9,-1),gyaku:cut(.92,-1),nagi:cut(1.14,.06),kaeshi:cut(-1.1,.05),age:cut(-.42,1.2),kiri:cut(.9,1),kara:cut(-.12,-1.24),
    tsuki:thrust(),
    // Step off the line and leave the edge where she was.
    ura:cut(1.1,-.35,{out:{shift:-.24,lean:.05},hit:{shift:-.13}}),
    // The draw: everything folded over the hip, then one open line.
    iai:cut(1.12,.42,{lead:'r',wind:{y:25,z:-5,turn:.36,coil:.52,lean:.27,bow:.12,ax:13,ay:10,az:27,aw:2.05,ap:-.1,bx:19,by:8,bz:15},
      hit:{y:24,z:13,lean:.27},out:{y:19,ax:-49,ay:52,az:7,aw:-2.0,ap:.52,bx:24,by:9,bz:-9,bw:.5}}),
    maiage:cut(-.3,1.25,{flags:{leap:.78},hit:{y:4,lean:.02,rz:11,rp:.5,lz:-26,lp:.9,ly:8},out:{y:-3,bow:-.24,rz:21,ry:17,rp:.55,lz:-31,ly:9,lp:1.1}}),
    otoshi:cut(-.1,-1.25,{flags:{leap:1.08,land:true},wind:{ry:26,rz:23,rp:.4,ly:31,lz:-25,lp:1.15,bow:-.22,y:-3},hit:{y:26},out:{y:39,bow:.33}}),
    mai:cut(1.14,.02,{flags:{spin:-1}}),maimodori:cut(-1.14,.1,{flags:{spin:1}})
  },
  daggers:{
    kiri:cut(-1,-.78),nagi:cut(-1.14,.08),age:cut(-.62,1.05),back:cut(1.1,.2),ura:cut(.95,-.8),
    sashi:thrust({wind:{ap:.05,ax:-26,ay:25,az:-4,y:24},hit:{ay:40,az:52,aw:.03,ar:.6,y:26},flags:{dir:[-.8,.12]}}),
    kagami:cut(-1.08,-.4,{out:{shift:-.31},hit:{shift:-.18}}),
    mai:cut(-1.14,.06,{flags:{spin:1}}),
    chou:cut(-.55,1.15,{flags:{leap:.55},out:{ry:17,rp:.7,ly:21,lp:1.0,lz:-24}}),
    // Both blades cross on one beat.
    hasami:cut(-1,-.9,{wind:{turn:0,coil:0,y:25,lean:.16,ax:-39,ay:52,az:8,ap:1.3,aw:-.9,bx:39,by:52,bz:8,bp:1.3,bw:.9,br:.5},
      hit:{turn:0,coil:0,lean:.26,ax:-9,ay:38,az:49,ap:.15,aw:.35,bx:9,by:36,bz:49,bp:.15,bw:-.35,br:.5},
      out:{turn:0,coil:0,lean:.31,y:27,ax:25,ay:11,az:27,ap:-.75,aw:1.35,bx:-25,by:8,bz:32,bp:-.75,bw:-1.35,br:.5}}),
    hira:cut(-.35,-1.2,{flags:{leap:1.2,land:true,flip:1},wind:{turn:0,coil:0,bow:.3,ax:-26,ay:55,az:20,bx:26,by:55,bz:20,bp:1.7,bw:.2,ry:31,rz:13,rp:.8,ly:35,lz:-3,lp:.9},
      hit:{turn:0,coil:0,y:32,ax:-10,ay:33,az:48,bx:10,by:33,bz:48,bp:0,bw:-.1},
      out:{turn:0,coil:0,y:41,ax:-14,ay:7,az:41,ap:-.8,aw:.1,bx:14,by:7,bz:41,bp:-.8,bw:-.1}})
  },
  greatsword:{
    kudaki:cut(-.35,-1.2),gyaku:cut(.8,-1),harai:cut(-1.15,.05,{out:{y:20}}),kaeshi:cut(1.15,.08),age:cut(.4,1.2),
    // Too heavy to stop, so she lets it carry her round into the next one.
    mawari:cut(-1.15,-.12,{flags:{spin:1}}),
    // Shoulder in behind the flat before the cut opens.
    tai:cut(-1.0,-.5,{wind:{y:27,lean:.32,coil:-.8,ax:-17,ay:14,az:7,ap:-.3,aw:-1.95},hit:{shift:.12}}),
    otoshi:cut(-.05,-1.25,{flags:{leap:1.02,land:true},wind:{ry:21,rz:27,rp:.3,ly:33,lz:-27,lp:1.2,bow:-.28,y:-2},hit:{y:33},out:{y:46,bow:.42}}),
    maiage:cut(.25,1.25,{flags:{leap:.6},out:{ry:14,rp:.5,ly:20,lp:1.0}})
  },
  hammer:{
    // It lands and stops dead. The shaft jumps and the shoulders take the rebound.
    uchi:cut(.1,-1.25,{out:{ay:15,az:41,ap:-.36,y:35,bow:.3}}),
    furi:cut(-1.15,.08),kaeshi:cut(1.15,.02),age:cut(-.4,1.2),
    naname:cut(-.85,-1,{out:{y:32}}),
    mawari:cut(-1.15,.0,{flags:{spin:1},wind:{lean:-.07,bow:-.05}}),
    jinari:cut(-.05,-1.25,{wind:{y:-3,bow:-.26,ay:68},hit:{y:36,ay:27},out:{y:47,ay:6,az:43,ap:-.42,bow:.42}}),
    otoshi:cut(0,-1.25,{flags:{leap:1.04,land:true},wind:{ry:27,rz:19,rp:.5,ly:33,lz:-19,lp:1.2,bow:-.32,y:-3},hit:{y:36},out:{y:48,ay:7,az:43,ap:-.42,bow:.42}}),
    // The butt end first, hooking up under the guard.
    kake:cut(.7,.9,{wind:{y:28}})
  },
  spear:{
    tsuki:thrust(),low:thrust({hit:{ay:21,ap:.1,y:31},wind:{ay:12}}),high:thrust({hit:{ay:45,ap:.05,y:17},wind:{ay:39,ap:-.05}}),
    sen:thrust({hit:{y:30,z:19,rz:59,lz:-52},wind:{y:27,z:-17}}),
    harai:cut(-1.15,.05,{wind:{slide:.3},hit:{slide:.24},out:{slide:.3}}),kaeshi:cut(1.15,.02,{wind:{slide:.3},hit:{slide:.24},out:{slide:.34}}),
    age:cut(.25,1.2,{hit:{z:15,az:44,slide:.18}}),uchi:cut(-.2,-1.2,{out:{y:29}}),
    mawari:cut(-1.15,.06,{flags:{spin:1},wind:{slide:.24},hit:{slide:.2}}),
    // Leaves the ground on the push, comes down behind the point.
    tobi:thrust({flags:{leap:.82},wind:{ry:19,ly:26,lp:1.1,ay:47,ap:-.12},hit:{ry:12,ly:27,lp:1.2,ay:41,ap:-.24}}),
    otoshi:thrust({flags:{leap:1.2,land:true,dir:[-.1,-1.2]},wind:{turn:-.4,coil:-.3,ry:27,ly:35,lp:1.2,ax:-15,ay:63,az:11,ap:-.52,slide:.4,bow:-.17},
      hit:{turn:.1,coil:.1,ax:-9,ay:31,az:35,ap:-.24,y:34,slide:.3},out:{y:40,ay:25,ap:-.33}})
  },
  whip:{
    // First-person 电花 settles the forearm on the second pulse, before the lash recoils.
    spark:whipCrack({out:{ax:-4,ay:3,az:28,ap:.85,aw:1.1,ar:-.7},flags:{follow:.12}}),
    crack:whipCrack(),side:cut(-1.14,.05),back:cut(1.12,-.1),lift:cut(-.3,1.2),snap:cut(.75,-.95),
    turn:cut(-1.14,.12,{flags:{spin:1},wind:{bow:-.1,by:47,bx:32}}),
    curl:cut(1.1,.35,{out:{shift:-.22,bow:-.12}}),
    otoshi:cut(-.1,-1.25,{flags:{leap:.94,land:true},wind:{ry:23,rz:17,rp:.5,ly:33,lz:-23,lp:1.2,bow:-.33},hit:{y:23},out:{y:33}})
  }
}
// One row per card move. Longer attacks keep walking the row. Daggers swap hands every beat.
const moves={
  katana:{cleave:'kesa gyaku',sweep:'nagi kaeshi',hook:'kiri kesa',thrust:'tsuki',rise:'maiage kara',vault:'maiage otoshi',plunge:'otoshi',
    spin:'mai kaeshi gyaku age mai kesa',wheel:'maimodori nagi',draw:'iai gyaku',swallow:'kesa kiri maimodori otoshi',slip:'ura kesa nagi',
    cross:'kesa gyaku kiri',spring:'maiage kesa',flurry:'gyaku kaeshi kiri kesa nagi age',pierce:'tsuki gyaku'},
  daggers:{cleave:'kiri nagi',cross:'kiri ura age nagi',flurry:'nagi kiri sashi age back kiri mai sashi',wheel:'mai nagi age',spin:'mai kiri age nagi mai back sashi',
    slip:'kagami sashi',guard:'kiri sashi',ward:'nagi age kiri',rise:'chou kiri',hook:'age ura',plunge:'hira',pierce:'sashi',scissor:'hasami'},
  greatsword:{cleave:'kudaki kaeshi',crush:'kudaki age',rise:'maiage otoshi',sweep:'harai kaeshi',ward:'tai',guard:'tai harai',cross:'gyaku harai',
    spin:'mawari harai',wheel:'mawari kaeshi',plunge:'otoshi',dive:'otoshi age',vault:'maiage otoshi',slip:'tai kaeshi',hook:'age kudaki',flurry:'gyaku harai age kudaki'},
  hammer:{cleave:'naname kaeshi',crush:'uchi age',quake:'jinari furi uchi',hook:'kake uchi',cross:'furi naname',ward:'uchi',guard:'uchi',
    spin:'mawari furi',wheel:'mawari kaeshi',rise:'age uchi',sweep:'furi kaeshi',plunge:'otoshi furi mawari uchi',flurry:'furi kaeshi uchi'},
  spear:{pierce:'tsuki high',sweep:'harai kaeshi',rise:'age uchi',spring:'tobi tsuki',flurry:'low high tsuki sen',spin:'mawari kaeshi',wheel:'mawari uchi',
    vault:'tobi low high harai low high sen',slip:'kaeshi tsuki',hook:'kaeshi sen',dive:'otoshi harai',plunge:'otoshi',cross:'uchi kaeshi',ward:'harai',guard:'low'},
  whip:{lash:'crack side',sweep:'side back',hook:'back crack',rise:'lift crack',wheel:'turn back',slip:'curl crack',cross:'crack snap',spin:'turn side turn crack',
    crush:'snap crack',dive:'otoshi side back lift turn snap crack',plunge:'otoshi',ward:'side',guard:'back',flurry:'side back crack snap'}
}
const fallback={katana:'kesa kaeshi kiri',daggers:'kiri nagi age',greatsword:'kudaki harai',hammer:'uchi furi',spear:'tsuki harai',whip:'crack side back'}
const byCard={katana_combo:'mai kaeshi nagi age kesa',katana_thunder:'iai',katana_retreat:'ura',katana_lotus_rain:'mai',katana_lotus_link:'ura kesa kiri',
  arts_storm_1:'spark side'}

// ---------------------------------------------------------------- releases
// Bow and orrery let go before the hit. The follow-through belongs to the release.
const shots={
  bow:{
    level:{},
    high:{draw:{y:4,lean:-.12,bow:-.16,by:66,bz:38,bp:.62,ay:58,az:-3,ap:.62},loose:{bow:-.22,by:67,bp:.66}},
    kneel:{draw:{y:41,lean:.02,rx:-13,rz:-33,rp:1.15,lz:31,by:50,ay:47},loose:{y:40}},
    fan:{draw:{y:15,br:-1.28,by:42,ay:41},loose:{br:-1.4,bx:15}},
    snap:{draw:{y:9,turn:-.6,az:4,ax:-17}},
    leap:{flags:{leap:.86},draw:{ry:17,rp:.7,ly:27,lp:.9,bp:-.12,ap:-.12,bow:.1},loose:{ry:21,ly:23,lp:.8}}
  },
  special:{
    push:{},
    raise:{draw:{y:9,ax:-13,ay:37,az:23},loose:{y:-5,bow:-.22,nod:-.14,ax:-19,ay:74,az:21,ap:1.6,aw:-.1,bx:27,by:64,bz:21,bp:1.7,bw:.3}},
    orbit:{draw:{turn:.5,coil:.5,ax:12,ay:33,az:28,aw:1.2,bx:31,by:47,bz:7},loose:{turn:-.42,coil:-.4,ax:-46,ay:42,az:18,aw:-1.1,bx:9,by:35,bz:44}},
    flick:{draw:{y:5,ax:-29,ay:42,az:7},loose:{y:3,ax:-14,ay:43,az:46}},
    leap:{flags:{leap:.8},draw:{ry:12,rp:.9,ly:19,lp:1.1},loose:{ry:14,rp:1,ly:9,lp:1.2,bow:-.2}}
  }
}
const drawn={
  bow:pose(guards.bow,feet('l',30,28,10,.08),{y:9,z:-3,turn:-1.02,coil:-.3,lean:-.03,bow:-.04,gaze:.04,
    bx:7,by:49,bz:49,bp:.03,bw:-.04,br:-.13,ax:-15,ay:48,az:-7,ap:.16,aw:.02,ar:1.35}),
  special:pose(guards.special,feet('l',14,20,9,.34),{y:15,z:-5,turn:-.42,coil:-.42,lean:.09,bow:.13,nod:.06,
    ax:-29,ay:27,az:-1,ap:1.3,aw:-.9,ar:.5,bx:-3,by:37,bz:33,bp:1.1,bw:-1.1,br:-.7})
}
const nock={bow:pose(guards.bow,{y:7,turn:-.9,bx:9,by:41,bz:45,bp:-.05,bw:-.05,br:-.2,ax:2,ay:40,az:31,ap:.2,aw:.2,ar:1}),
  special:pose(guards.special,{y:8,bow:.08,ax:-13,ay:30,az:27,bx:13,by:29,bz:30})}
const loosed={
  bow:{z:-6,turn:-.9,coil:-.62,lean:-.08,bow:-.12,bx:11,by:46,bz:49,bp:.1,bw:.05,br:-.3,ax:-47,ay:46,az:-24,ap:.35,aw:-1.1,ar:1.4,lp:0,rp:.12},
  special:{y:6,z:9,turn:.3,coil:.42,lean:.15,bow:-.02,ax:-13,ay:41,az:49,ap:.5,aw:.05,ar:0,bx:36,by:41,bz:-9,bp:1.2,bw:1.1,br:-.2,rz:25,lz:-22,rp:0,lp:.5}
}
const volleys={
  bow:{loose:'level',quick:'snap level',star:'high',rain:'high high level',volley:'high level',flurry:'level snap fan',fan:'fan',eclipse:'high level fan snap kneel snap high',
    spring:'leap',vault:'leap',guard:'kneel',ward:'kneel',pierce:'kneel',sweep:'fan',rise:'high'},
  special:{pulse:'push flick',burst:'push raise',volley:'raise push',wheel:'orbit push',flurry:'flick orbit push',rain:'raise orbit',eclipse:'raise orbit push flick orbit push raise',
    fan:'orbit',quick:'flick',vault:'leap',spin:'orbit push',star:'raise',rise:'raise',spring:'leap'}
}

const built=new Map()
export function stroke(family,name,left=false){
  const key=family+name+left
  if(!built.has(key)){
    const s=strokes[family][name](family)
    if(left){
      for(const k of ['wind','hit','out'])s[k]=mirror(s[k])
      s.dir=[-s.dir[0],s.dir[1]]
      if(s.spin)s.spin*=-1
    }
    // A moving hold: she never freezes at the top of a wind-up.
    s.set=pose(s.wind);for(let i=0;i<size;i++)s.set[i]+=(s.wind[i]-s.hit[i])*.055
    built.set(key,s)
  }
  return built.get(key)
}
export function shot(family,name){
  const key=family+name
  if(!built.has(key)){
    const o=shots[family][name],draw=pose(drawn[family],o.draw)
    const loose=pose(draw,loosed[family],o.loose),set=pose(draw)
    for(let i=0;i<size;i++)set[i]+=(draw[i]-nock[family][i])*.045
    built.set(key,{dir:[1,0],draw,set,loose,...o.flags})
  }
  return built.get(key)
}

// Give a scored clip its performance. Called once, for Yinling's own attacks and her mirrors.
export function compose(c){
  if(!c.arcs||!c.hits.length||c.form===5)return c
  const {family}=c
  const beats=[]
  for(const h of c.hits)beats[h.step]??=h.at
  const list=[]
  if(c.ranged){
    const row=(volleys[family][c.move]||(family==='bow'?'level':'push')).split(' ')
    for(let i=0;i<beats.length;i++)list.push(shot(family,row[i%row.length]))
  }else{
    const twin=family==='daggers',paired=twin&&beats.length===1&&(c.move==='cross'||c.ultimate)&&!c.dive
    const row=(byCard[c.id]||(paired?'hasami':c.form===1?'kesa':c.form===2?'nagi':c.form===3?'kiri':moves[family][c.move]||fallback[family])).split(' ')
    for(let i=0;i<beats.length;i++)list.push(stroke(family,row[i%row.length],twin&&i%2===1))
    c.arcs=list.map(s=>s.dir)
    c.hits=c.hits.map(h=>({...h,angle:Math.atan2(list[h.step].dir[1],list[h.step].dir[0])}))
  }
  const keys=[{t:0,v:guards[family]}]
  const add=(t,v)=>{if(t>keys.at(-1).t+.011)keys.push({t,v})}
  if(c.ranged){
    for(const [i,at] of beats.entries()){
      const s=list[i],release=at-c.travel,from=i?beats[i-1]-c.travel+.09:0,room=release-from
      add(from+room*(i?.42:.3),i?mix(pose(nock[family]),s.draw,.35):nock[family])
      add(release-min(.13,room*.3),s.draw)
      add(release-.012,s.set)
      add(release+.075,s.loose)
    }
  }else{
    const f=make[family]
    // Quick beats take a shorter wind-up and follow-through, or the arm would have to teleport.
    const depth=room=>lerp(.42,1,clamp((room-.1)/.3)),from=(hit,v,w)=>mix(pose(hit),v,w)
    for(const [i,at] of beats.entries()){
      const s=list[i],begin=i?beats[i-1]:0,room=at-begin,next=beats[i+1]-at||Infinity
      const strike=min(f.strike,room*(i?.36:.45)),hold=i?min(f.hold*.5,room*.08):min(f.hold,room*.2),size=i?depth(room):1
      if(s.land&&room>.35)add(begin+room*.45,s.wind)
      else add(at-strike-hold,from(s.hit,s.wind,size))
      add(at-strike,from(s.hit,s.set,size))
      add(at,s.hit)
      add(at+min(s.follow??strike*1.25,next*.25),from(s.hit,s.out,min(1,depth(next))))
    }
  }
  const end=c.ranged?list.at(-1).loose:list.at(-1).out
  const tail=c.span-keys.at(-1).t
  // Zanshin: let the last line breathe before the weapon comes home.
  const held=pose(end);mix(held,guards[family],.16)
  held[K.shift]=end[K.shift]*.5
  if(!c.ranged||tail>.2)add(c.span-tail*.6,held)
  const ready=pose(end);mix(ready,guards[family],c.ranged?.8:.58)
  // Stand up out of a landing with both boots down, the weapon still on the outgoing side.
  for(const k of ['ry','ly','shift'])ready[K[k]]=0
  for(const k of ['rx','rz','rp','rw','lx','lz','lp','lw'])ready[K[k]]=lerp(ready[K[k]],guards[family][K[k]],.6)
  keys.push({t:max(c.span,keys.at(-1).t+.02),v:ready})
  c.track={keys,list,beats,slopes:slopes(keys)}
  c.ready={v:ready}
  return c
}
// Monotone cubic through every key: an arm arrives, waits and leaves without overshooting the pose,
// and passes through contact at full speed.
export function slopes(keys){
  const n=keys.length,out=keys.map(()=>new Float64Array(size))
  for(let k=1;k<n-1;k++){
    const h0=keys[k].t-keys[k-1].t,h1=keys[k+1].t-keys[k].t
    for(let i=0;i<size;i++){
      const a=(keys[k].v[i]-keys[k-1].v[i])/h0,b=(keys[k+1].v[i]-keys[k].v[i])/h1
      if(a*b>0){
        const w0=2*h1+h0,w1=h1+2*h0
        out[k][i]=(w0+w1)/(w0/a+w1/b)
      }
    }
  }
  return out
}
// `first` replaces the opening key, so a chained attack starts from where the last one ended.
export function sample(track,t,out=new Float64Array(size),first=null){
  const {keys,slopes:m}=track
  let k=1
  while(k<keys.length-1&&keys[k].t<t)k++
  const a=keys[k-1],b=keys[k],h=b.t-a.t,u=clamp((t-a.t)/h),u2=u*u,u3=u2*u
  const p=2*u3-3*u2+1,q=u3-2*u2+u,r=u3-u2,va=k===1&&first?first:a.v
  for(let i=0;i<size;i++)out[i]=p*va[i]+(1-p)*b.v[i]+h*(q*(k===1&&first?0:m[k-1][i])+r*m[k][i])
  return out
}

// ---------------------------------------------------------------- the body in space
const arc=t=>4*t*(1-t)
const scratch=new Float64Array(size)
function advance(c,t){
  const {impact,family,ranged}=c
  if(ranged)return 0
  // Heavy weapons walk her in. Light ones leave late and arrive with the edge.
  const start=c.heavy?impact*.1:family==='whip'?impact*.14:c.dive||c.vault?impact*.18:impact*.3
  const u=clamp((t-start)/(impact*(c.heavy?.93:.985)-start))
  return c.heavy||family==='whip'?u*u*(3-2*u):1-(1-u*u)**1.7
}
// Same fields as footwork() in strikes.js, so the duel's camera and root keep one contract.
export function steps(c,t,g,actor){
  if(c.stage){
    const feet=travel(c,t)
    return actor?.strikeSteps?.(c,t,feet)??feet
  }
  const base=footwork(c,t,g)
  if(!c.track)return base
  const {list,beats}=c.track
  let lift=0,turn=0,flip=0,vault=0
  for(const [i,s] of list.entries()){
    const at=beats[i],from=i?beats[i-1]:0,room=at-from
    // The turn is finished before the edge arrives. She strikes facing the mark.
    if(s.spin)turn+=s.spin*tau*fade(t,from+room*(i?.16:.06),at-min(.045,room*.14))
    if(s.leap){
      const release=at-(c.travel||0),height=s.leap*(room<.3?.62:1)
      const rise=s.land?min(room*.94,.62):min(.27,room*.72),end=s.land?at+.012:release+.31
      const air=arc(clamp((t-(s.land?end:release)+rise)/(s.land?rise:end-release+rise)))
      lift=max(lift,height*air);vault=max(vault,air)
      if(s.flip)flip=tau*fade(t,at-rise*.96,at-rise*.12)
    }
  }
  const forward=advance(c,t)
  return {...base,forward,rush:(advance(c,t+.008)-advance(c,max(0,t-.008)))/.016,
    lift,vault,turn,flip,bank:0,side:sample(c.track,t,scratch)[K.shift],slip:0,air:max(vault,c.ranged?0:min(1,base.air))}
}
// A living stance. Each weapon breathes at its own weight and pace.
const pulse={katana:[1.7,.5],daggers:[4.6,1.5],greatsword:[1.75,1.15],hammer:[1.55,1.35],spear:[2.2,.7],bow:[1.8,.5],whip:[1.9,1.5],special:[1.45,1.6]}
export function breathe(v,family,t,w){
  const [rate,size]=pulse[family],s=sin(t*rate),q=sin(t*rate*.5+.8),k=size*w
  v[K.y]+=.75*k*s;v[K.ay]+=.42*k*s;v[K.by]+=.42*k*sin(t*rate-.5)
  v[K.bow]-=.011*k*s
  if(family==='daggers'){v[K.x]+=1.5*k*q;v[K.turn]+=.035*k*q;v[K.ap]+=.05*k*s;v[K.bp]-=.05*k*s}
  else if(family==='whip'){v[K.x]+=1.2*k*q;v[K.tilt]-=.02*k*q;v[K.coil]+=.05*k*q;v[K.ax]+=1.4*k*s;v[K.ap]+=.06*k*q}
  else if(family==='special'){v[K.ax]+=.8*k*q;v[K.az]+=1.1*k*s;v[K.bx]-=1.5*k*q;v[K.by]+=1.2*k*s;v[K.bp]+=.06*k*q}
  else if(family==='hammer')v[K.aw]+=.035*k*q
  return v
}
// What is not an attack: the same body, laid over whichever pose she was in.
export function react(v,family,{guard=0,cast=0,ward=false,win=0,draw=0,dodge=0,hit=0,fall=0,wind=0}){
  if(wind)mix(v,stances.block[family],.5*wind)
  mix(v,stances.entry[family],draw)
  mix(v,ward?stances.block[family]:stances.cast[family],cast)
  mix(v,stances.block[family],guard)
  mix(v,stances.win[family],win)
  if(dodge){
    // Away from the line: the back leg folds and the shoulders go last.
    const s=family==='greatsword'||family==='hammer'?.72:family==='daggers'||family==='whip'?1.22:1
    v[K.x]-=9*dodge*s;v[K.y]+=15*dodge*s;v[K.z]-=8*dodge;v[K.lean]-=.2*dodge*s;v[K.bend]-=.27*dodge*s;v[K.tilt]-=.1*dodge*s
    v[K.turn]-=.33*dodge*s;v[K.coil]-=.2*dodge*s;v[K.rz]-=13*dodge*s;v[K.rx]-=6*dodge*s
  }
  if(hit){
    // A light stance gives with the blow, a heavy one sinks under it.
    const heavy=family==='greatsword'||family==='hammer'
    v[K.y]+=(heavy?10:6)*hit;v[K.z]-=(heavy?4:9)*hit;v[K.lean]-=(heavy?.07:.17)*hit;v[K.bow]+=(heavy?.22:-.13)*hit
    v[K.coil]+=.3*hit;v[K.bend]+=.15*hit;v[K.nod]+=.21*hit;v[K.ax]-=5*hit;v[K.ay]-=6*hit;v[K.bx]+=6*hit;v[K.by]-=4*hit;v[K.rz]-=8*hit
  }
  return mix(v,stances.fall[family],fade(fall,.05,.84))
}
export const rowSize=size
