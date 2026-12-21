import * as T from './vendor/three.js'
import {V,PI,sin,cos,fade,clamp,lerp,min,max,abs} from './geometry.js'
import {reachHand} from './footwork.js'

// Lead is the planted foot (+1 is the character's left). Angles are in degrees.
// The hands are the character's right and left. "grip" keeps both on the prop.
// The last two offsets set the breadth of the landing and the direction of the slide.
const rad=PI/180
function pose(base,lead,pitch,twist,roll,right,left,gaze,spread=0,slide=0){
  return {base,lead,pitch:pitch*rad,twist:twist*rad,roll:roll*rad,right,left,gaze:gaze*rad,spread,slide}
}
const landings={
  // 月下回廊
  moonfox:   pose('fold',  1,32,-37,-16,'veil','reach',-13,.04,.06),
  moonfox3:  pose('slide',-1,46, 31, -9,'veil','floor',-17,.085,-.035),
  ember:     pose('lunge', 1,61,-21, 19,'floor','drag', 9,.04,.11),
  thread:    pose('knees',-1,42, 19, -8,'string','loose',-17,-.06,-.04),
  tide:      pose('tide', -1,44, 32,-12,'grip','oar',14,.04,.08),
  frost:     pose('slide',-1,29, 41,-18,'heart','parry',-10,.03,-.07),
  raven:     pose('perch', 1,66,-28, 16,'fist','sweep',-8,.02,.09),
  moth:      pose('pray',  1,23, -8,-19,'brow','wing',11,-.05,-.05),
  bull:      pose('bow',  -1,54, 27,  6,'grip','brace',13,.12,.04),
  gear:      pose('step',  1,47,-31, -9,'grip','bar',-14,.07,-.04),
  grove:     pose('fold', -1,39, 14, 22,'reach','post',-6,-.03,.08),
  drake:     pose('skid',  1,57,-12, 17,'floor','rise', 7,.01,-.11),
  briar:     pose('rose',  1,71, -4, 20,'floor','thorn',7),
  briar1:    pose('sweep',-1,51, 35, 13,'slide','thorn',-14,.04,.07),
  briar2:    pose('knees', 1,35,-26, -9,'brim','thorn',11,.07,-.08),
  // 荒废回廊
  rider:     pose('vow',  -1,26, 18,-12,'grip','stake',-6,.02,.03),
  knight:    pose('step',  1,52,-12, 12,'grip','parry',-3,.087,.05),
  wolf:      pose('pounce',1,70,-22, 14,'claw','rake',-7,.08,.09),
  cat:       pose('slide', 1,48,-39, 15,'slide','sweep',10,.045,-.02),
  kestrel:   pose('perch',-1,65, 35,-16,'wing','claw',14,-.02,.06),
  tabby:     pose('skid', -1,52, 24,-21,'reach','rake',-16,.093,.04),
  garnet:    pose('lunge',-1,43, 26, -7,'grip','trail',-11,.082,.04),
  telson:    pose('shell', 1,49,-37, 11,'grip','oar',17,.09,.12),
  bridle:    pose('sit',   1,29, 18, 27,'hip','trail',-12,.078,-.07),
  lapis:     pose('knees',-1,51,-14, 14,'rake','ward',-12,.087,.09),
  aegis:     pose('vow',   1,35,-41,  9,'heart','ward',-10,.026,-.07),
  rook:      pose('slide',-1,60, 28, 17,'floor','fan',-18,.014,.08),
  rook1:     pose('pray',  1,38,-21, 10,'throat','open',6,-.038,.02),
  rook2:     pose('lunge', 1,55,-44, -8,'wing','ward',18,.035,-.078),
  // 礼拜堂
  bishop:    pose('knees', 1,27, -9, -7,'oath','post',-15,-.13,-.02),
  shrine:    pose('fold', -1,39, 26, -8,'bow','flag',13,-.07,-.03),
  keeper:    pose('vow',   1,46,-25, 11,'heart','trail',-18,.038,.072),
  bone:      pose('vow',   1,53,-32, 14,'throat','trail',-14,.058,.08),
  harpy:     pose('pounce',-1,76, 17, -6,'claw','claw',8,.075,.065),
  damask:    pose('skid',  1,47,-28, 11,'brim','drag',11,.041,-.03),
  amnesty:   pose('pray', -1,33, 17,-12,'oath','ward',-12,.02,.027),
  chorister: pose('vow',  -1,42, 34, 13,'throat','fan',10,.02,.039),
  vesper:    pose('sweep', 1,34,-14, 33,'hip','trail',-17,.025,.021),
  chime:     pose('bow',   1,35, 21,  9,'grip','flag',-7,.017,.066),
  automata:  pose('perch', 1,41,-28,-13,'grip','bar',8,.08,-.074),
  reliquary: pose('sit',  -1,19, 34, 10,'heart','post',14,-.014,.029),
  lunette:   pose('fold',  1,26,-13, 18,'sky','oath',-11,.03,-.06),
  lunette1:  pose('step', -1,48, 39,-21,'wing','veil',-12,.039,.07),
  lunette2:  pose('knees', 1,56, -8, 13,'reach','sky',-6,.061,.07),
  // 藏书库
  oracle:    pose('pray', -1,15, 32,-17,'sky','open',-9,.08,-.02),
  dream:     pose('step',  1,49,-21, 15,'grip','oar',-13,.054,.044),
  gorgon:    pose('sit',  -1,42, 37, 22,'slide','veil',-16,.05,-.02),
  seal:      pose('vow',  -1,35,-28,-16,'reach','high',11,.051,.083),
  parchment: pose('sweep', 1,28,-43, -8,'string','wing',17,.063,.056),
  herbarium: pose('roots',-1,51, 21, 16,'heart','bar',16,-.05,.058),
  origami:   pose('pray',  1,42,-17,-14,'bow','lean',-16,-.09,.08),
  kaolin:    pose('knees',-1,28, 16, 15,'loose','honor',11,-.029,.043),
  mycelia:   pose('step', -1,46, 37, 19,'brim','post',-4,.012,-.077),
  cinder:    pose('skid',  1,55,-42, 13,'fist','oar',-4,.057,.08),
  folio:     pose('shell',-1,45, 27,-14,'string','reach',-13,.04,.04),
  palimpsest:pose('knees', 1,34,-23, 21,'ward','wing',13,.041,.055),
  palimpsest1:pose('sit', -1,17, 33, -7,'open','high',-11,.073,-.04),
  palimpsest2:pose('perch',1,56,-31, 13,'high','ward',9,.052,-.07),
  // 舞踏馆
  dancer:    pose('sweep',-1,22, 45, 19,'high','wing',-19,.049,.04),
  maid:      pose('vow',  -1,32, 17, 14,'ward','bar',-9,-.012,.07),
  china:     pose('fold',  1,15,-31,-14,'loose','parry',8,.048,-.051),
  imp:       pose('slide', 1,53,-26, 16,'fist','flag',12,.028,-.01),
  kagura:    pose('pray',  1,31,-29,  7,'veil','wing',-11,-.064,.055),
  stella:    pose('skid', -1,28, 41,-24,'wing','high',13,.041,.052),
  claret:    pose('sit',   1,34,-41, 23,'hip','honor',13,.036,-.017),
  sirocco:   pose('whirl', 1,37,-38, 24,'high','ward',-12,.063,.087),
  nocturne:  pose('knees',-1,41, 24,-10,'throat','open',15,.038,.063),
  sakura:    pose('pounce',1,57,-41, 14,'fist','sweep',14,.03,.105),
  seamstress:pose('fold',  1,43, 31,  8,'rake','high',-12,-.013,.027),
  brimstone: pose('sit',  -1,37, 21, -8,'wing','high',-7,.079,-.031),
  brimstone1:pose('lunge', 1,58,-32, 13,'high','reach',-16,.073,.093),
  brimstone2:pose('bow',  -1,20, 14,-18,'ward','wing',12,.032,-.023),
  // 地下水脉
  coral:     pose('step', -1,44, 37, -7,'grip','lean',12,.078,.094),
  lotus:     pose('bloom', 1,26,-27, 13,'brow','post',14,-.09,.083),
  kelpie:    pose('slide', 1,46,-24, 18,'grip','oar',-9,.052,.041),
  python:    pose('coil', -1,57, 31, -6,'reach','flag',-11,.085,.074),
  nerissa:   pose('tide',  1,57,-34, 17,'heart','ward',-13,-.04,.106),
  hoarfrost: pose('skid', -1,45, 31, -9,'grip','trail',-15,.086,.09),
  prism:     pose('fold', -1,47, 23, 15,'brow','high',11,.03,-.096),
  sluice:    pose('bow',   1,56,  9,  7,'grip','bar',-4,.095,.049),
  calyx:     pose('perch', 1,35,-33,-16,'heart','trail',-9,.012,.06),
  ruby:      pose('vow',   1,40,-37, 12,'throat','rise',17,-.06,.055),
  rime:      pose('lunge',-1,69, 26,-22,'rake','claw',11,.061,.082),
  tempest:   pose('pounce',1,61,-14, 18,'slide','ward',-7,.031,-.11),
  tempest1:  pose('skid', -1,43, 28,  6,'open','brow',-19,.047,.079),
  tempest2:  pose('vow',   1,37,-24,-13,'sky','oath',11,.074,-.025),
  // 浮游庭园
  rose:      pose('roots', 1,41,-33,-18,'grip','post',13,.083,-.06),
  butterfly: pose('fold', -1,18, 17, 23,'wing','reach',12,.065,.05),
  mantis:    pose('pounce',-1,63, 33,-21,'high','rake',-9,.052,-.04),
  spore:     pose('knees', 1,44, -8, 19,'brim','flag',-8,-.083,.051),
  myrtle:    pose('roots',-1,32, 36, 13,'grip','oar',-15,.01,.093),
  hyacinth:  pose('sit',   1,36,-38, 16,'throat','veil',-13,.044,-.062),
  amber:     pose('perch', 1,54, 31, -9,'rake','flag',19,.09,.051),
  viper:     pose('lunge',-1,46, 23,  8,'fist','ward',-7,.06,.088),
  basilisk:  pose('coil',  1,38,-42, 17,'grip','bar',9,-.064,-.043),
  nymphaea:  pose('bloom',-1,53, 18,-15,'throat','sky',-17,.08,.041),
  forsythia: pose('step', -1,37, 21,-18,'string','open',-11,.052,.073),
  laurel:    pose('sweep', 1,39,-32, 18,'reach','high',-13,.002,-.051),
  laurel1:   pose('knees',-1,25, 37, -8,'high','open',19,-.057,.018),
  laurel2:   pose('perch', 1,54,-30, -9,'wing','ward',14,.021,.075),
  // 时计塔
  horologe:  pose('bow',   1,41,-34, 16,'grip','flag',8,.061,.121),
  volt:      pose('step', -1,64, 22, 18,'floor','reach',12,-.018,.092),
  sand:      pose('whirl',-1,51, 35, -8,'open','high',-10,-.039,.013),
  beetle:    pose('perch',-1,53, 16,-12,'rake','reach',-7,.055,.076),
  pendulum:  pose('fold',  1,26,-28, 17,'string','high',-13,.008,.03),
  minuet:    pose('sit',  -1,32, 19,  9,'open','oath',12,.021,-.06),
  escapement:pose('skid', -1,47, 37,-17,'brow','drag',-14,.067,.093),
  foundry:   pose('knees', 1,51,  7, 18,'grip','trail',14,.105,-.04),
  pincer:    pose('shell', 1,39,-24, 13,'rake','ward',11,-.03,.073),
  solstice:  pose('bow',  -1,29, 29, 11,'bow','fan',-12,-.047,.074),
  auger:     pose('slide', 1,34,-38,-13,'wing','rake',7,.017,-.049),
  midnight:  pose('vow',   1,33,-26,  7,'grip','honor',8,.092,.081),
  midnight1: pose('lunge',-1,60, 17, 17,'fist','sweep',-9,.03,.068),
  midnight2: pose('pray',  1,26, -9,-17,'heart','stake',11,.022,-.058),
  // 恶魔城最上层
  queen:     pose('step',  1,46,-36, 16,'oath','stake',9,.033,-.043),
  oni:       pose('lunge', 1,46,-28, 21,'grip','bar',-12,.09,.096),
  ash:       pose('sweep',-1,33, 28,-20,'rake','open',13,.019,-.06),
  weaver:    pose('shell', 1,56,-17, -8,'loose','bow',17,.068,.051),
  bison:     pose('knees',-1,37, 19,-19,'grip','lean',-7,.115,-.065),
  breaker:   pose('skid',  1,52,-28, 18,'slide','trail',-16,.084,.072),
  umbra:     pose('fold', -1,35, 38, -9,'heart','brace',-9,.014,.062),
  wyrm:      pose('pounce',1,69,-29, 17,'floor','rake',-13,.075,.11),
  solar:     pose('bow',  -1,47, 23,-16,'grip','rise',14,.089,-.031),
  regent:    pose('slide',-1,48, 42, 11,'rake','ward',-19,.063,.093),
  edict:     pose('pray', -1,21,-37,  9,'oath','high',-14,.059,-.046),
  horizon:   pose('knees', 1,18, 17, 13,'high','high',-9,.016,.043),
  horizon1:  pose('sweep',-1,42, 28, 16,'ward','reach',15,.061,-.032),
  horizon2:  pose('vow',   1,38,-43, 12,'open','sky',-14,-.016,.076)
}
export const landingFor=(key,trial)=>landings[key+(trial>0?trial:'')]

// Each weapon direction is measured in the actor frame, before the bent torso.
// Height is relative to the chest joint. The tip/heel meets the floor on a brace.
const carries={
  stake: [.16,.344,.234,.42,-1,.75],
  honor: [.31,.301,.199,.27,.89,.19],
  sweep: [.38,.014,.274,.89,-.139,.35],
  parry: [.13,.201,.298,.93,.31,.18],
  drag:  [.39,-.114,.158,.97,-1,-.18],
  rise:  [.32,.186,.246,.61,.84,.137],
  flag:  [.39,.287,.158,.36,1,-.138],
  brace: [.19,.244,.213,.47,1,.22],
  trail: [.25,.102,.236,.77,.12,-.286],
  bar:   [.03,.063,.319,.93,.14,.107],
  lean:  [.189,.214,.308,-.69,.58,.121],
  post:  [.345,.251,.173,.123,1,.24],
  oar:   [.06,.126,.253,.861,-.19,.31]
}

export function knockdown(c,prop){
  const {torso,breast,neck,arms,eyes,hair,front,landing:l}=c
  const {base,lead,pitch,roll,twist,gaze,right,left}=l
  const point=V(),center=V(),head=V(),shoulder=V(),pole=V(),axis=V(),up=V(0,1,0)
  const chest=new T.Quaternion(),inv=new T.Quaternion(),q=new T.Quaternion(),angle=new T.Euler()
  const orient=(x,y=0,z=0)=>q.setFromEuler(angle.set(x,y,z,'YXZ'))
  const grip=right==='grip'
  const planted=['floor','slide','fist','claw']
  const support=planted.includes(right)||planted.includes(left)
  const stance=prop&&carries[left]
  if(prop&&!stance)throw Error('Missing grip for '+c.look.key)
  const lateral=V(),normal=V(),basis=new T.Matrix4()
  function carry(low,post){
    const {polearm,reach,heel}=prop
    const [x,y,z,dx,dy,dz]=stance
    point.set(grip?x*.39:x,y,z).add(shoulder)
    if(dy===-1){
      const k=clamp((point.y-.01)/1.215)
      axis.set(dx,0,dz).normalize().multiplyScalar(Math.sqrt(1-k*k));axis.y=-k
    }else{
      axis.set(dx,dy,dz).normalize()
      if(dy===1||axis.y*heel>point.y-.05){
        const k=clamp((point.y-.016)/heel,0,.986)
        axis.set(dx,0,dz).normalize().multiplyScalar(Math.sqrt(1-k*k));axis.y=k
      }
    }
    point.sub(center).applyQuaternion(inv)
    axis.applyQuaternion(inv)
    // Keep both grips within arm's reach, including short or stocky builds.
    for(let pass=0;pass<2;pass++)for(const {s,arm} of arms)if(grip||s===1){
      pole.copy(point).addScaledVector(axis,grip?s*.108:0).sub(arm.position)
      const d=pole.length()
      if(d>.554)point.addScaledVector(pole,.554/d-1)
    }
    // Recheck the point after the reach limit and turn the curved edge parallel to the floor.
    if(dy===-1){
      const k=clamp((pole.copy(point).applyQuaternion(chest).y+center.y-.018)/1.215)
      axis.set(dx,0,dz).normalize().multiplyScalar(Math.sqrt(1-k*k));axis.y=-k
      axis.applyQuaternion(inv)
    }
    lateral.set(dz,0,-dx).normalize().applyQuaternion(inv)
    normal.crossVectors(lateral,axis)
    polearm.position.lerp(point,low)
    if(post)polearm.position.z+=.137*sin(PI*low)
    polearm.quaternion.slerp(q.setFromRotationMatrix(basis.makeBasis(lateral,axis,normal)),low)
    axis.copy(up).applyQuaternion(polearm.quaternion)
    // A long grip can sweep below the floor while the chest twists between poses.
    if(low<1){
      const height=pole.copy(polearm.position).applyQuaternion(chest).y+center.y
      pole.copy(axis).applyQuaternion(chest)
      const y=clamp(pole.y,-(height-.052)/1.24,(height-.04)/heel)
      if(y!==pole.y){
        pole.y=0
        pole.setLength(Math.sqrt(max(0,1-y*y)))
        pole.y=y
        pole.applyQuaternion(inv)
        polearm.quaternion.premultiply(q.setFromUnitVectors(axis,pole))
        axis.copy(pole)
      }
    }
    const spacing=lerp(prop.two?.131:0,grip?.108:0,low)
    for(const arm of arms)if(grip||arm.s===1){
      reach(arm,point.copy(polearm.position).addScaledVector(axis,spacing*arm.s))
    }
  }
  const flats=[-1,1].map(s=>new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(V(0,s,0),V(0,0,-1),V(-s,0,0))))
  function hand(arm,gesture,low,breath,post){
    const s=arm.s
    point.copy(arm.arm.position).applyQuaternion(chest).add(center)
    pole.set(s,-.61,-.74)
    orient(-.38,-s*.31,s*.42)
    switch(gesture){
      case 'floor':case 'slide':case 'fist':case 'claw':{
        // Project the target into the circle the wrist can actually reach at this height.
        const claw=gesture==='claw',fist=gesture==='fist',wide=gesture==='slide'
        const y=claw?.26:fist?.143:.023
        const span=.531**2-(point.y-y)**2
        // Ease out the reach limit in flight, then land exactly on the support circle.
        const reach=Math.sqrt((span+Math.hypot(span,.215*(1-low)))*.5)
        const spread=wide?1.25:fist?.43:claw?.63:-.27
        point.x+=s*reach*sin(spread)
        point.z+=reach*cos(spread)
        point.y=y+.137*sin(PI*low)
        pole.set(s,.32,-.54)
        if(fist)orient(.027,s*.64,0)
        else if(claw)orient(-.08,s*.41,0)
        else q.copy(flats[s===1?1:0]).premultiply(angleYaw.setFromAxisAngle(up,s*spread*.61))
        break
      }
      case 'hip':
        point.set(s*.332,.024,.074).add(torso.position);point.y=.024
        q.copy(flats[s===1?1:0]).premultiply(angleYaw.setFromAxisAngle(up,s*1.39))
        pole.set(s,.46,-.99)
        break
      case 'thorn':
        point.set(.507,base==='sweep'?.389:.641,.53)
        pole.set(.92,.97,-.61);orient(-.39,-.23,.09);break
      case 'string':
        point.add(pole.set(.302*s,.37,.189));pole.set(1.29*s,-1,-.25)
        orient(.29,-.56*s,-.38*s);break
      case 'high':point.add(pole.set(.269*s,.394,.125));pole.set(s,-.86,-.37);orient(-1.21,.31*s,1.63*s);break
      case 'sky':point.add(pole.set(.168*s,.231,.343));pole.set(1.2*s,-1.08,-.63);orient(-2.38,-.33*s,.935*s);break
      case 'loose':point.add(pole.set(.179*s,-.465,.078));pole.set(s,-.04,-.83);orient(.187,.63*s,.124*s);break
      case 'brow':case 'brim':
        point.copy(head).add(pole.set(.154*s,gesture==='brim'?.154:.099,.165))
        pole.set(1.11*s,.16,.33);orient(-.24,-.14*s,-1.73*s);break
      case 'throat':case 'oath':case 'heart':
        point.copy(head).add(pole.set(gesture==='oath'?s*.041:s*.086,gesture==='throat'?-.024:-.121,.173))
        pole.set(.88*s,-1,.23);orient(-.42,gesture==='oath'?-.72*s:.29*s,-1.92*s);break
      case 'fan':point.add(pole.set(.249*s,-.112,.376));pole.set(s,-.61,-.73);orient(-1.53,.519*s,-.73*s);break
      case 'veil':
        if(c.look.stance==='fan'){
          point.copy(head).add(pole.set(.382*s,-.216,.172))
          orient(-1.34,.14*s,.25*s)
        }else{
          point.copy(head).add(pole.set(.329*s,-.183,.275));orient(-1.54,.69*s,-.16*s)
        }
        pole.set(s,-.85,.21);break
      case 'ward':point.add(pole.set(.153*s,-.057,.383));pole.set(s,-1,.01);orient(-1.54,.446*s,.147*s);break
      case 'open':point.add(pole.set(.249*s,-.112,.326));pole.set(s,-1,-.72);orient(-1.85,.84*s,.24*s);break
      case 'wing':point.add(pole.set(.488*s,.086,-.13));pole.set(s,-1,-.38);orient(-1.31,s*.89,.34*s);break
      case 'reach':point.add(pole.set(.153*s,-.067,.481));pole.set(s,-.62,-.2);orient(-1.31,.164*s,.037*s);break
      case 'rake':point.add(pole.set(.322*s,-.218,.235));pole.set(s,.47,-.84);orient(-.39,s*.59,.038*s);break
      case 'bow':point.add(pole.set(.168*s,-.19,.343));pole.set(s,-.73,-.26);orient(-.52,.72*s,.259*s);break
      default:throw Error('Missing gesture '+gesture+' for '+c.look.key)
    }
    if(!planted.includes(gesture)&&gesture!=='hip')point.y+=breath
    reachHand(c,arm,point,pole,q,low,post&&gesture)
  }
  const angleYaw=new T.Quaternion()
  return (t,low,h,death,post)=>{
    for(const {wing,s} of c.wings)wing.position.set(s*.092,1.28,-.177)
    if(!low)return
    const weight=fade(low,.018,.975)
    const breath=.009*sin(t*2.39+twist*3)*(1-death)
    const recoil=sin(PI*low),wilt=fade(death,.26,.82)
    if(base==='rose'){
      neck.rotation.x+=.43*wilt+.068*recoil
      eyes.value.z=max(wilt,eyes.value.z)
      return
    }
    const dip=support?max(pitch,Math.acos(clamp((.466-torso.position.y-1.02)/.403,-.24,1))):pitch
    breast.quaternion.slerp(orient(dip+breath+.135*recoil-.054*h+.09*wilt,twist+recoil*lead*.29,roll),weight)
    for(const {wing,s} of c.wings){
      wing.position.lerp(point.set(s*.09,.275,-.103).applyQuaternion(breast.quaternion).add(breast.position),weight)
    }
    chest.copy(torso.quaternion).multiply(breast.quaternion)
    inv.copy(chest).invert()
    center.copy(breast.position).applyQuaternion(torso.quaternion).add(torso.position)
    head.copy(neck.position).applyQuaternion(chest).add(center)
    shoulder.set(0,.403,.004).applyQuaternion(chest).add(center)
    shoulder.y=center.y
    const nod=.23*recoil+.58*wilt+.119*h
    neck.quaternion.slerp(orient(nod-.077+breath+(torso.parent.scale.y>1.5?.193:0),
      gaze+.024*sin(t*1.12),roll*.56-.092*lead).premultiply(inv),weight)
    eyes.value.set(lerp(eyes.value.x,-gaze*9,weight),lerp(eyes.value.y,-3.1,weight),max(wilt,eyes.value.z*.38))
    hair.rotation.x=lerp(hair.rotation.x,.524+dip*.439+max(0,.94-head.y)*.668+recoil*.279+.041*sin(t*1.92),weight)
    hair.rotation.y=lerp(hair.rotation.y,twist*-.64+.076*cos(t*1.44),weight)
    hair.rotation.z=lerp(hair.rotation.z,-roll*.93+lead*.192+.07*sin(t*2.02),weight)
    front.rotation.x-=.061*weight
    if(prop)carry(weight,post)
    if(!grip)hand(arms[0],right,weight,breath,post)
    if(!prop)hand(arms[1],left,weight,-breath,post)
  }
}
