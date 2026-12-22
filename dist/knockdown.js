import * as T from './vendor/three.js'
import {V,PI,sin,cos,fade,clamp,lerp,min,max} from './geometry.js'
import {reachHand} from './footwork.js'

// A beaten boss goes down and stays down: knees together, weight on the floor, head
// low and weapon lowered. There are only a few ways to land, all solved from the
// actor's own joints, so a new model needs the joint names but no pose of its own:
//   side   sunk onto one hip, legs folded to the other, propped on a straight arm
//   kneel  both knees down, resting back on the heels
//   stake  on one knee, leaning on a planted staff or a blade driven into the floor
// The other bases belong to bodies without legs. They slump over their own support.
// The rose is painted: secret_0_0 drops into her own illustration, posed in briar.js.
// Lead is the knee raised by a stake, and the foot that steps out first on rising
// (+1 is the character's left). Angles are in degrees. Then the right and left hands,
// the gaze and the turn of the whole figure, which keep two bosses from matching.
const rad=PI/180
function fall(base,lead,pitch,twist,roll,right,left,gaze,turn=0){
  return {base,lead,pitch:pitch*rad,twist:twist*rad,roll:roll*rad,right,left,gaze:gaze*rad,turn:turn*rad,
    // The hip she sits on, beside the arm that holds her up.
    lean:base==='side'?(right==='floor'?-1:1):0}
}
const landings={
  // 月下回廊
  moonfox:     fall('side', -1, 21, -15,  29, 'lap',   'floor',  -12,   5),
  moonfox3:    fall('side', -1, 24,  12,  27, 'lap',   'floor',  -15,   6),
  ember:       fall('side',  1, 28,  -8,  30, 'floor', 'rest',     8,   8),
  thread:      fall('kneel',-1, 46,   8,  -3, 'brow',  'lap',    -15, -15),
  tide:        fall('tide', -1, 40,  13,  -5, 'heart', 'stake',   13,   6),
  frost:       fall('side',  1, 21,  16,  29, 'floor', 'rest',    -9,  -4),
  raven:       fall('side',  1, 29, -11,  29, 'floor', 'rest',    -7,   4),
  moth:        fall('kneel', 1, 41,  -3,  -7, 'lap',   'lap',     10, -14),
  bull:        fall('stake',-1, 42,  11,  -2, 'lap',   'stake',   12,  15),
  gear:        fall('stake',-1, 41, -12,  -3, 'lap',   'stake',  -13,   3),
  grove:       fall('stake',-1, 39,   6,  -7, 'heart', 'stake',   -5,  -4),
  drake:       fall('side',  1, 27,  -5,  29, 'floor', 'rest',     6,  -9),
  briar:       fall('rose',  1, 71,  -4,  20, 'floor', 'thorn',    7),
  briar1:      fall('side',  1, 26,  14,  28, 'floor', 'lap',    -13,   6),
  briar2:      fall('kneel', 1, 38, -10,  -3, 'lap',   'lap',     10,   1),
  // 荒废回廊
  rider:       fall('stake',-1, 36,   7,  -4, 'lap',   'stake',   -5,   0),
  knight:      fall('stake',-1, 42,  -5,  -4, 'heart', 'stake',   -3,  11),
  wolf:        fall('side',  1, 30,  -9,  28, 'floor', 'floor',   -6,  12),
  cat:         fall('side',  1, 25, -16,  28, 'floor', 'rest',     9,   1),
  kestrel:     fall('side',  1, 29,  14,  29, 'floor', 'floor',   13,  -3),
  tabby:       fall('side',  1, 26,  10,  30, 'floor', 'lap',    -14,  11),
  garnet:      fall('side',  1, 24,  10,  26, 'floor', 'rest',   -10,  10),
  telson:      fall('shell', 1, 41, -15,   5, 'brow',  'stake',   15,  16),
  bridle:      fall('side',  1, 21,   7,  32, 'floor', 'rest',   -11,   3),
  lapis:       fall('kneel',-1, 48,  -6,   5, 'lap',   'lap',    -11,  13),
  aegis:       fall('kneel', 1, 44, -16,   3, 'heart', 'lap',     -9,  -5),
  rook:        fall('side',  1, 28,  11,  29, 'floor', 'lap',    -16,   3),
  rook1:       fall('kneel', 1, 44,  -8,   4, 'lap',   'lap',      5,  -8),
  rook2:       fall('side',  1, 26, -18,  26, 'floor', 'lap',     16,  -4),
  // 礼拜堂
  bishop:      fall('stake',-1, 37,  -4,  -2, 'lap',   'stake',  -14, -24),
  shrine:      fall('stake',-1, 39,  10,  -2, 'lap',   'stake',   12, -16),
  keeper:      fall('side',  1, 24, -10,  27, 'floor', 'rest',   -16,   5),
  bone:        fall('side',  1, 26, -13,  28, 'floor', 'rest',   -13,   9),
  harpy:       fall('side',  1, 31,   7,  26, 'floor', 'floor',    7,  10),
  damask:      fall('side',  1, 25, -11,  27, 'floor', 'rest',    10,   0),
  amnesty:     fall('kneel',-1, 43,   7,  -4, 'heart', 'lap',    -11,   0),
  chorister:   fall('kneel',-1, 46,  14,   5, 'lap',   'heart',    9,   1),
  vesper:      fall('side',  1, 22,  -6,  34, 'floor', 'rest',   -15,   1),
  chime:       fall('stake',-1, 38,   8,  -3, 'lap',   'stake',   -6,   2),
  automata:    fall('stake',-1, 39, -11,  -4, 'lap',   'stake',    7,   3),
  reliquary:   fall('stake',-1, 35,  19,  -3, 'heart', 'stake',    7,  -4),
  lunette:     fall('side',  1, 20,  -5,  29, 'floor', 'lap',    -10,  -4),
  lunette1:    fall('kneel',-1, 47,  16,  -7, 'lap',   'lap',    -11,   5),
  lunette2:    fall('kneel', 1, 49,  -3,   5, 'brow',  'lap',     -5,   9),
  // 藏书库
  oracle:      fall('kneel',-1, 39,  13,  -6, 'lap',   'lap',     -8,   6),
  dream:       fall('stake',-1, 41,  -8,  -4, 'lap',   'stake',  -12,   6),
  gorgon:      fall('side',  1, 27,  15,  31, 'floor', 'heart',   12,  12),
  seal:        fall('kneel',-1, 44, -11,  -6, 'lap',   'lap',     10,   8),
  parchment:   fall('side',  1, 20, -17,  26, 'floor', 'lap',     15,   8),
  herbarium:   fall('roots',-1, 42,   8,   7, 'heart', 'stake',   14,  -8),
  origami:     fall('side',  1, 24,  -7,  28, 'floor', 'rest',   -14, -12),
  kaolin:      fall('stake',-1, 37,   6,  -4, 'lap',   'stake',   10,  -6),
  mycelia:     fall('stake',-1, 40,  15,  -6, 'heart', 'stake',   -4,  -7),
  cinder:      fall('side',  1, 26, -17,  28, 'floor', 'rest',    -4,   9),
  folio:       fall('shell',-1, 40,  11,  -6, 'lap',   'heart',  -12,   4),
  palimpsest:  fall('kneel', 1, 44,  -9,   7, 'heart', 'lap',     12,   5),
  palimpsest1: fall('side',  1, 18,  13,  26, 'floor', 'lap',    -10,   4),
  palimpsest2: fall('side',  1, 27, -12,  28, 'floor', 'brow',     8,  -1),
  // 舞踏馆
  dancer:      fall('side',  1, 19,  18,  30, 'floor', 'lap',    -17,   5),
  maid:        fall('side',  1, 21,   7,  28, 'floor', 'rest',    -8,  -2),
  china:       fall('side',  1, 18, -12,  28, 'floor', 'rest',     7,  -1),
  imp:         fall('stake',-1, 42, -10,  -5, 'heart', 'stake',   11,  -1),
  kagura:      fall('kneel', 1, 43, -12,   2, 'lap',   'lap',    -10, -10),
  stella:      fall('side',  1, 20,  16,  31, 'floor', 'lap',     12,   5),
  claret:      fall('stake',-1, 38, -16,  -7, 'heart', 'stake',   12,   0),
  sirocco:     fall('whirl', 1, 38, -15,  11, 'lap',   'lap',    -11,  10),
  nocturne:    fall('kneel',-1, 45,  10,  -4, 'lap',   'heart',   14,   5),
  sakura:      fall('side',  1, 27, -16,  28, 'floor', 'rest',    13,   6),
  seamstress:  fall('side',  1, 24,  12,  26, 'floor', 'floor',  -11,  -4),
  brimstone:   fall('side',  1, 22,   8,  26, 'floor', 'heart',   -6,   5),
  brimstone1:  fall('side',  1, 27, -13,  28, 'floor', 'lap',    -14,  12),
  brimstone2:  fall('kneel',-1, 40,   6,  -6, 'lap',   'heart',   11,  -1),
  // 地下水脉
  coral:       fall('stake',-1, 40,  15,  -2, 'lap',   'stake',   11,  12),
  lotus:       fall('bloom', 1, 35, -11,   6, 'lap',   'stake',   13, -12),
  kelpie:      fall('side',  1, 24, -10,  29, 'floor', 'rest',    -8,   6),
  python:      fall('coil', -1, 43,  12,  -3, 'lap',   'stake',  -10,  12),
  nerissa:     fall('tide',  1, 43, -14,   8, 'lap',   'heart',  -12,  -3),
  hoarfrost:   fall('side',  1, 24,  12,  27, 'floor', 'rest',   -14,  13),
  prism:       fall('side',  1, 25,   9,  28, 'floor', 'lap',     10,  -6),
  sluice:      fall('stake',-1, 42,   4,  -2, 'heart', 'stake',   -4,  12),
  calyx:       fall('side',  1, 22, -13,  29, 'floor', 'rest',    -8,   1),
  ruby:        fall('side',  1, 23, -15,  28, 'floor', 'rest',    15,  -9),
  rime:        fall('side',  1, 30,  10,  31, 'floor', 'floor',   10,   9),
  tempest:     fall('side',  1, 28,  -6,  29, 'floor', 'floor',   -6,  -6),
  tempest1:    fall('side',  1, 24,  11,  26, 'floor', 'heart',  -17,   7),
  tempest2:    fall('kneel', 1, 44, -10,  -5, 'heart', 'lap',     10,   5),
  // 浮游庭园
  rose:        fall('roots', 1, 39, -13,  -8, 'lap',   'stake',   12,   4),
  butterfly:   fall('side',  1, 18,   7,  31, 'floor', 'brow',    11,   8),
  mantis:      fall('side',  1, 32,  22,  30, 'floor', 'lap',        8,  10),
  spore:       fall('stake',-1, 40,  -3,  -6, 'lap',   'stake',   -7, -13),
  myrtle:      fall('roots',-1, 37,  14,   6, 'lap',   'stake',  -14,   3),
  hyacinth:    fall('side',  1, 22, -15,  29, 'floor', 'lap',    -12,  -2),
  amber:       fall('stake',-1, 42,  12,  -3, 'lap',   'stake',   17,  11),
  viper:       fall('side',  1, 24,   9,  26, 'floor', 'lap',     -6,   9),
  basilisk:    fall('coil',  1, 39, -17,   8, 'heart', 'stake',    8, -16),
  nymphaea:    fall('bloom',-1, 42,   7,  -7, 'lap',   'lap',    -15,   9),
  forsythia:   fall('kneel',-1, 44,   8,  -6, 'lap',   'heart',  -10,   7),
  laurel:      fall('side',  1, 23, -13,  29, 'floor', 'brow',   -12,  -7),
  laurel1:     fall('kneel',-1, 41,  15,  -3, 'brow',  'lap',     17, -11),
  laurel2:     fall('side',  1, 26, -12,  27, 'floor', 'heart',   13,   3),
  // 时计塔
  horologe:    fall('stake',-1, 39, -14,  -5, 'heart', 'stake',    7,  12),
  volt:        fall('side',  1, 28,   9,  29, 'floor', 'lap',     11,  -1),
  sand:        fall('whirl',-1, 42,  14,  -4, 'lap',   'heart',   -9,  -9),
  beetle:      fall('side',  1, 26,   6,  28, 'floor', 'lap',     -6,   8),
  pendulum:    fall('side',  1, 20, -11,  29, 'floor', 'heart',  -12,  -1),
  minuet:      fall('side',  1, 21,   8,  27, 'floor', 'lap',     11,  -5),
  escapement:  fall('side',  1, 25,  15,  29, 'floor', 'rest',   -13,  11),
  foundry:     fall('stake',-1, 41,   3,  -5, 'lap',   'stake',   13,   8),
  pincer:      fall('shell', 1, 39, -10,   6, 'lap',   'heart',   10,  -4),
  solstice:    fall('kneel',-1, 42,  12,   4, 'lap',   'lap',    -11,  -6),
  auger:       fall('side',  1, 22, -15,  28, 'floor', 'lap',      6,  -5),
  midnight:    fall('stake',-1, 38, -10,  -2, 'lap',   'stake',    7,  14),
  midnight1:   fall('side',  1, 28,   7,  29, 'floor', 'rest',    -8,   4),
  midnight2:   fall('stake',-1, 36,  -4,  -5, 'lap',   'stake',   10,  -5),
  // 恶魔城最上层
  queen:       fall('stake',-1, 40, -14,  -5, 'lap',   'stake',    8,  -2),
  oni:         fall('side',  1, 24, -11,  30, 'floor', 'rest',   -11,  14),
  ash:         fall('side',  1, 22,  11,  30, 'floor', 'lap',     12,  -5),
  weaver:      fall('shell', 1, 43,  -7,  -4, 'lap',   'lap',     15,   8),
  bison:       fall('stake',-1, 39,   8,  -6, 'heart', 'stake',   -6,   8),
  breaker:     fall('side',  1, 26, -11,  29, 'floor', 'rest',   -14,  12),
  umbra:       fall('side',  1, 22,  15,  27, 'floor', 'rest',    -8,   1),
  wyrm:        fall('side',  1, 30, -12,  29, 'floor', 'floor',  -12,  13),
  solar:       fall('stake',-1, 41,   9,  -5, 'lap',   'stake',   13,   6),
  regent:      fall('side',  1, 25,  17,  27, 'floor', 'lap',    -17,  10),
  edict:       fall('kneel',-1, 40, -15,   3, 'lap',   'lap',    -13,   1),
  horizon:     fall('kneel', 1, 40,   7,   5, 'heart', 'lap',     -8,   1),
  horizon1:    fall('side',  1, 24,  11,  29, 'floor', 'lap',     14,   2),
  horizon2:    fall('kneel', 1, 44, -17,   4, 'lap',   'lap',    -13,  -2)
}
// Anyone new gets a fall that suits what she carries until she is given her own.
const newcomer=fall('side',1,24,-8,28,'floor','lap',-8)
export const landingFor=(key,trial)=>landings[key+(trial>0?trial:'')]||newcomer

// Extent of the weapon around its shaft, measured from the finished mesh.
function outline(polearm){
  const rows=new Map(),p=V(),inv=new T.Matrix4()
  polearm.updateWorldMatrix(true,true)
  inv.copy(polearm.matrixWorld).invert()
  polearm.traverse(o=>{
    const a=o.geometry?.attributes.position
    if(!a)return
    const m=inv.clone().multiply(o.matrixWorld)
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(m)
      const key=Math.round(p.y*16)*8+Math.floor((Math.atan2(p.x,p.z)/PI+1)*4)%8,old=rows.get(key)
      if(!old||p.x*p.x+p.z*p.z>old.x*old.x+old.z*old.z)rows.set(key,p.clone())
    }
  })
  return [...rows.values()]
}

export function knockdown(c,prop){
  const {torso,breast,neck,arms,eyes,hair,front,landing:l}=c
  const {base,lead,pitch,roll,twist,gaze,right,lean}=l
  // The left hand keeps a weapon if she has one, and is free if she does not.
  const armed=l.left==='stake'||l.left==='rest'
  const left=prop?(l.left==='stake'?'stake':'rest'):armed?'lap':l.left
  const point=V(),center=V(),head=V(),pole=V(),axis=V(),up=V(0,1,0)
  const chest=new T.Quaternion(),inv=new T.Quaternion(),q=new T.Quaternion(),angle=new T.Euler()
  const orient=(x,y=0,z=0)=>q.setFromEuler(angle.set(x,y,z,'YXZ'))
  const lateral=V(),normal=V(),basis=new T.Matrix4(),angleYaw=new T.Quaternion()
  const armLength=arms[0].elbow.position.length()-arms[0].palm.position.y
  let hull,dip
  // Fold far enough for the straight arm to reach the floor, whatever her build.
  function settle(){
    dip=pitch
    if(!lean)return
    const {arm}=arms.find(a=>a.s===lean),{position,quaternion}=c.seat
    for(;dip<1.35;dip+=.02){
      point.copy(arm.position).applyQuaternion(orient(dip,twist,roll*-lean)).add(breast.position).applyQuaternion(quaternion)
      if(point.y+position.y<armLength*.955+.023)break
    }
  }
  function lowest(position,rotation){
    let low=Infinity
    for(const v of hull){
      const y=pole.copy(v).applyQuaternion(rotation).add(position).applyQuaternion(chest).y+center.y
      if(y<low)low=y
    }
    return low
  }
  const turned=new T.Quaternion(),halfway=new T.Quaternion(),spot=V()
  function carry(low){
    const {polearm,reach,heel,two}=prop
    hull||=outline(polearm)
    const staff=heel>.5,planted=left==='stake'
    const hold=arms.find(a=>a.s===1)
    point.copy(hold.arm.position).applyQuaternion(chest).add(center)
    const shoulder=point.y
    let slide=0,sunk=0
    if(planted){
      // Set the shaft just outside the shoulder. A staff stands on its heel and the
      // hand slides to a comfortable height. A blade is driven in to that height.
      const height=max(.3,shoulder-.06)
      point.x+=.13;point.z+=.27
      axis.set(-.1,staff?1:-1,staff?-.09:.13).normalize()
      if(staff){point.y=.012+heel*axis.y;slide=clamp(height-point.y,-heel*.6,.5)}
      else point.y=height
      sunk=staff?0:2
    }else{
      // Let the head of the weapon fall to the floor in front of the resting hand.
      point.x+=.2;point.z+=.24;point.y=max(.17,shoulder-.42)
      axis.set(.82,0,.57)
    }
    // Swing through a lowered guard. The raised and grounded weapon can point in opposite
    // directions, where the shortest turn between them changes side from frame to frame.
    const aimed=axis.clone()
    axis.set(planted&&staff?.8:.34,planted&&staff?.8:.1,planted&&staff?.45:.86).normalize()
    lateral.set(axis.z,0,-axis.x).normalize()
    normal.crossVectors(lateral,axis)
    halfway.setFromRotationMatrix(basis.makeBasis(lateral,axis,normal)).premultiply(inv)
    axis.copy(aimed)
    lateral.set(axis.z,0,-axis.x).normalize()
    spot.copy(point).sub(center).applyQuaternion(inv)
    const face=d=>{
      if(!planted)axis.set(.82*cos(d),-sin(d),.57*cos(d)).normalize()
      normal.crossVectors(lateral,axis)
      return turned.setFromRotationMatrix(basis.makeBasis(lateral,axis,normal)).premultiply(inv)
    }
    // The grip never leaves the hand.
    face(0)
    const far=pole.copy(axis).applyQuaternion(inv).multiplyScalar(slide).add(spot).sub(hold.arm.position)
    const span=armLength*1.015
    if(far.length()>span)spot.addScaledVector(far,span/far.length()-1)
    if(!planted){
      let a=0,b=1.2
      for(let i=0;i<9;i++){const m=(a+b)/2;if(lowest(spot,face(m))>.008)a=m;else b=m}
      face(a)
    }
    polearm.position.lerp(spot,low)
    if(low<.5)polearm.quaternion.slerp(halfway,fade(low,0,.5))
    else polearm.quaternion.copy(halfway).slerp(turned,fade(low,.5,1))
    // Nothing passes through the floor on the way down, except a blade being driven in.
    const under=.006-sunk*fade(low,.2,.7)-lowest(polearm.position,polearm.quaternion)
    if(under>0)polearm.position.add(pole.set(0,under,0).applyQuaternion(inv))
    axis.copy(up).applyQuaternion(polearm.quaternion)
    reach(hold,point.copy(polearm.position).addScaledVector(axis,lerp(two?.131:0,slide,low)))
  }
  const flats=[-1,1].map(s=>new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(V(0,s,0),V(0,0,-1),V(-s,0,0))))
  function hand(arm,gesture,low,breath,post){
    const s=arm.s
    point.copy(arm.arm.position).applyQuaternion(chest).add(center)
    switch(gesture){
      case 'floor':{
        // Straighten the arm onto the circle its wrist can reach at floor height.
        const y=.023,span=(armLength-.004)**2-(point.y-y)**2
        const reach=Math.sqrt((span+Math.hypot(span,.215*(1-low)))*.5)
        const spread=s===lean?1.02:-.12
        point.x+=s*reach*sin(spread)
        point.z+=reach*cos(spread)
        point.y=y+.12*sin(PI*low)
        pole.set(s*.5,.2,-1)
        q.copy(flats[s===1?1:0]).premultiply(angleYaw.setFromAxisAngle(up,s*spread*.8))
        break
      }
      case 'lap':{
        // Rest on her own thigh. Without legs, on whatever carries her.
        const thigh=c.laps?.[s]
        if(thigh)point.copy(thigh)
        else point.set(s*.17,.93,.2).applyQuaternion(torso.quaternion).add(torso.position)
        pole.set(s,-.1,-.7);orient(-.95,-s*.42,s*.1);break
      }
      case 'brow':
        point.copy(head).add(pole.set(.1*s,.1,.15))
        pole.set(1.11*s,-.5,.33);orient(-.24,-.14*s,-1.73*s);break
      case 'heart':
        point.copy(head).add(pole.set(s*.03,-.17,.14))
        pole.set(.88*s,-1,.1);orient(-.42,.29*s,-1.92*s);break
      default:throw Error('Missing gesture '+gesture+' for '+c.look.key)
    }
    if(gesture!=='floor')point.y+=breath
    reachHand(c,arm,point,pole,q,low,post&&gesture)
  }
  return (t,low,h,death,post)=>{
    for(const {wing,s} of c.wings)wing.position.set(s*.092,1.28,-.177)
    if(!low)return
    // The knees give way first. The chest follows the hips down, then the head.
    const weight=fade(low,.1,1)
    const breath=.009*sin(t*2.39+twist*3)*(1-death)
    const recoil=sin(PI*low),wilt=fade(death,.26,.82)
    if(base==='rose'){
      neck.rotation.x+=.43*wilt+.068*recoil
      eyes.value.z=max(wilt,eyes.value.z)
      return
    }
    if(dip===undefined)settle()
    breast.quaternion.slerp(orient(dip+breath+.16*recoil-.054*h+(lean?0:.12*wilt),twist+recoil*lead*.17,lean?-lean*roll:roll),weight)
    for(const {wing,s} of c.wings){
      wing.position.lerp(point.set(s*.09,.275,-.103).applyQuaternion(breast.quaternion).add(breast.position),weight)
    }
    chest.copy(torso.quaternion).multiply(breast.quaternion)
    inv.copy(chest).invert()
    center.copy(breast.position).applyQuaternion(torso.quaternion).add(torso.position)
    head.copy(neck.position).applyQuaternion(chest).add(center)
    const nod=(lean?.36:.62)-(c.brimmed?.24:0)+.23*recoil+.4*wilt+.119*h
    neck.quaternion.slerp(orient(nod+breath+(torso.parent.scale.y>1.5?.1:0),
      gaze+l.turn*.5+.024*sin(t*1.12),(lean?lean*.16:roll*.8)).premultiply(inv),weight)
    eyes.value.set(lerp(eyes.value.x,-gaze*9,weight),lerp(eyes.value.y,-3.1,weight),max(wilt,eyes.value.z*.38,.34*weight))
    hair.rotation.x=lerp(hair.rotation.x,.3+dip*.3+recoil*.279+.041*sin(t*1.92),weight)
    hair.rotation.y=lerp(hair.rotation.y,twist*-.64+.05*cos(t*1.44),weight)
    hair.rotation.z=lerp(hair.rotation.z,(lean?lean*roll:-roll)*.5+.05*sin(t*2.02),weight)
    front.rotation.x-=.061*weight
    if(prop)carry(weight)
    hand(arms[0],right,weight,breath,post)
    if(!prop)hand(arms[1],left,weight,-breath,post)
  }
}
