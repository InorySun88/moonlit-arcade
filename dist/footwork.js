import {hipPlate} from './armor.js'
import * as T from './vendor/three.js'
import {V,sin,cos,PI,tau,abs,fade,sample,lerp,clamp,min,max,grid,rings,sculpt,ellipsoid} from './geometry.js'
import {rosette} from './atelier.js'

// Fixed-length two-link solve. +Z on a thigh always faces the kneecap.
// The ankle cancels both joint rotations so the sole stays on the floor.
const delta=V(),bend=V(),side=V(),up=V(),ahead=V(),basis=new T.Matrix4()
const lowerRotation=new T.Quaternion(),footRotation=new T.Quaternion()
// Rotate the elbow plane with the wrist so crossing the body cannot flip the elbow.
const reachAxis=V(0,0,1),aimRotation=new T.Quaternion()
export function elbowPole(pole,side,direction,lift=0){
  return pole.set(side*.91,-.83+lift,0).applyQuaternion(aimRotation.setFromUnitVectors(reachAxis,direction))
}
export function placeLimb(parent,distal,end,goal,pole,orientation){
  const a=distal.position.length(),b=-end.position.y
  delta.subVectors(goal,parent.position)
  const r=clamp(delta.length(),abs(a-b)+.0001,a+b-.00005)
  delta.normalize()
  bend.copy(pole).projectOnPlane(delta).normalize()
  const k=(r*r+a*a-b*b)/(2*r*a)
  up.copy(delta).multiplyScalar(-k).addScaledVector(bend,-Math.sqrt(max(0,1-k*k)))
  side.crossVectors(bend,delta).normalize()
  ahead.crossVectors(side,up).normalize()
  parent.quaternion.setFromRotationMatrix(basis.makeBasis(side,up,ahead))
  distal.rotation.set(Math.acos(clamp((r*r-a*a-b*b)/(2*a*b),-1,1)),0,0)
  // Upper arms also have a small outward offset at the elbow.
  if(distal.position.x){
    lowerRotation.setFromAxisAngle(up.set(0,0,1),Math.atan2(distal.position.x,-distal.position.y))
    distal.quaternion.premultiply(lowerRotation)
    parent.quaternion.multiply(lowerRotation.invert())
  }
  lowerRotation.copy(parent.quaternion).multiply(distal.quaternion)
  end.quaternion.copy(lowerRotation).invert().multiply(orientation)
}

// Work in the actor frame, independent of the giant's scale and facing.
export function reachHand({torso,breast},{arm,elbow,palm},point,pole,wrist,weight,returning){
  inv.copy(torso.quaternion).multiply(breast.quaternion).invert()
  goal.copy(point).sub(torso.position).sub(offset.copy(breast.position).applyQuaternion(torso.quaternion)).applyQuaternion(inv)
  rotation.copy(inv).multiply(wrist)
  pole.applyQuaternion(inv)
  if(weight<1){
    // Blend the hand path before solving. Interpolating three separate joint twists
    // can send the elbow around the wrong side of the torso halfway to the floor.
    upper.copy(elbow.position).applyQuaternion(arm.quaternion)
    hand.copy(arm.quaternion).multiply(elbow.quaternion)
    start.copy(palm.position).applyQuaternion(hand).add(upper)
    upper.projectOnPlane(offset.copy(start).normalize()).normalize()
    pole.normalize().lerp(upper,1-weight)
    goal.lerp(start.add(arm.position),1-weight)
    if(returning){
      // On rising, a swept wing passes outside the shoulder instead of across the joint.
      const arc=sin(PI*weight)
      goal.z+=.106*arc
      if(returning==='wing'){
        pole.z-=.72*arc
        pole.y-=.82*arc
      }
      else pole.x+=Math.sign(arm.position.x)*.52*arc
    }
    // Pass through a relaxed palm before turning it over. This avoids a sign
    // flip when the incoming grip and the final gesture are 180 degrees apart.
    neutral.copy(inv).multiply(relaxed)
    if(weight<.42)rotation.copy(hand).multiply(palm.quaternion).slerp(neutral,fade(weight,0,.42))
    else rotation.slerp(neutral,1-fade(weight,.42,1))
  }
  placeLimb(arm,elbow,palm,goal,pole,rotation)
}
const goal=V(),offset=V(),upper=V(),start=V(),mark=V(),right=V(1,0,0)
const neutral=new T.Quaternion(),relaxed=new T.Quaternion().setFromAxisAngle(V(1,0,0),-1.08)
const rotation=new T.Quaternion(),inv=new T.Quaternion(),hand=new T.Quaternion()

const sides=[-1,1]
const lines={
  // Separation, stagger, side of the forward leg, hip shift, bend, yaw.
  blade:    [.168,.169, 1,-.044,.04,-.41],
  stride:   [.095,.204, 1, .026,.035,.24],
  vixen:    [.072,.157,-1, .042,.021,-.38],
  fan:      [.112,.137,-1,-.043,.018,-.34],
  guard:    [.211,.135,-1, .026,.046,.18],
  charge:   [.184,.25,-1,-.027,.092,.47],
  poise:    [.099,.111, 1, .043,.014,.39],
  strike:   [.242,.203, 1, .018,.083,-.59],
  pounce:   [.293,.155,-1,-.032,.151,.35],
  sentinel: [.179,.067,-1, .018,.018,-.06],
  cast:     [.132,.175, 1,-.027,.039,-.31],
  brace:    [.266,.199, 1,-.032,.106,-.14],
  spin:     [.111,.181,-1, .047,.044,.48],
  soar:     [.163,.091, 1,-.018,.069,-.32],
  float:    [.085,.13,-1,-.023,.047,.16]
}

function boot(c,hip,knee,ankle,s){
  const {look,add,ball,gem,horn,trail,loop,skin,metal,iris,leather,hose,guard,lining,lace,silk,ivory}=c
  const {boots,build}=look,armored=boots==='greave',thighHigh=['wine','onyx','silk','scale'].includes(boots)
  const fox=look.key==='moonfox',scale=c.roseScale||silk
  const volume=build==='strong'?1.064:build==='regal'?1.046:build==='slim'?.919:.972
  const femur=[[-.469,.027,.032,-.002],[-.444,.048,.052,.001],[-.415,.051,.055,.001],[-.375,.053,.06,.001],
    [-.332,.061,.07,.006],[-.238,.073,.084,.007],[-.141,.086,.093,.001],[-.058,.093,.106,-.006],
    [.002,.091,.103,-.006],[.051,.077,.089,-.006],[.084,.035,.048,-.009]]
  const leg=(a,y,d=0)=>{
    const [w,r,z]=sample(femur,y)
    return [(w*volume+d)*sin(a),y,z+(r*volume+d)*cos(a)]
  }
  const end=knee.position.y+.055
  add(hip,skin,grid(42,44,(u,v)=>leg(u*tau,lerp(end,.082,v)),true))
  const edge=(a,v)=>-.185+.034*cos(a+.27*s)+.014*sin(a*s)+.004*sin(a*12)+v*.046
  if(thighHigh){
    const m=boots==='scale'?scale:hose
    add(hip,m,grid(48,41,(u,v)=>[...leg(u*tau,lerp(end,edge(u*tau,.48),v),.003),u,v],true))
  }
  if(fox){
    const garter=(a,h)=>leg(a,-.158+.034*sin(s*a+.58)+.051*h-.014*cos(2*a*s),.005)
    const band=(u,v)=>[...garter(tau*u,.374*v),u,v]
    add(hip,lining,grid(69,7,band,true))
    for(const h of [0,.374,-.268])trail(hip,metal,t=>garter(tau*t,h),.00192,76)
    const line=t=>leg(s*(-.949+2.6*t),-.124-.097*sin(t*PI),.006)
    trail(hip,metal,line,.00157)
    c.beads(hip,metal,line,.00252,19)
    const [x,y,z]=line(.5)
    gem(hip,metal,x,y,z,.011,1.7)
    gem(hip,iris,x,y,z+.005,.008,1.8)
    if(s===-1)rosette(hip,[s*.088,-.13,.039],.025,[.09,s*1.06,.11],c)
  }else if(boots!=='snow'||look.cut!=='shrine'){
    const band=(u,v)=>{
      const a=u*tau
      return [...leg(a,edge(a,v),.004+.0019*sin(PI*v)),u,.75+.237*v]
    }
    add(hip,armored?guard:lace,grid(83,11,band,true))
    for(const v of [.05,.94])trail(hip,armored||thighHigh?metal:lining,t=>band(t,v).slice(0,3),.00196,89)
    const loc=band(.079*s,.5)
    gem(hip,metal,...loc.slice(0,3),.012,1.68)
    gem(hip,iris,loc[0],loc[1],loc[2]+.007,.007,1.7)
    const strap=t=>leg((.62-.92*t)*s,-.169+.118*t,.005)
    trail(hip,lining,strap,.0043)
    if(boots==='rose'||armored)trail(hip,metal,t=>leg((.58-.84*t)*s,-.17+.119*t,.008),.0018)
  }
  const calf=[[-.454,.033,.04,0],[-.422,.034,.04,0],[-.368,.033,.041,-.002],[-.315,.035,.044,-.003],
    [-.247,.043,.052,-.009],[-.159,.057,.063,-.012],[-.11,.058,.063,-.012],
    [-.061,.049,.055,-.006],[-.02,.049,.053,-.002],[.007,.047,.051,-.001],[.036,.024,.031,-.002]]
  const legging=(a,y,d=0)=>{
    const [w,r,z]=sample(calf,y)
    return [(w+d)*sin(a),y,z+(r+d)*cos(a)]
  }
  const bare=['wrap','vine'].includes(boots),kneeMat=thighHigh?(boots==='scale'?scale:hose):skin
  add(knee,kneeMat,grid(42,39,(u,v)=>legging(tau*u,lerp(-.454,-.055,v)),true))
  // Share the exact end rings of the stocking and calf. Bend the skin by row
  // around the knee pivot, keeping the radius even when she fully kneels.
  const joint=c.joint(hip,0,knee.position.y,0)
  // This one surface is bent row by row in every pose, so every body sculpts its own.
  const {hollow}=sculpt
  sculpt.hollow=false
  const skinFold=grid(42,16,(u,v)=>{
    const a=u*tau,y=.11*(v-.5)
    const [x,,z]=leg(a,y+knee.position.y,thighHigh?.003:0)
    const [w,,d]=legging(a,y)
    const side=fade(v,.25,.78),bump=.0028*max(0,cos(a))**3*sin(v*PI)**3
    return [lerp(w,x,side),y,lerp(d,z,side)+bump,u,v]
  },true)
  sculpt.hollow=hollow
  add(joint,kneeMat,skinFold)
  let {position,normal}=skinFold.attributes,from=0
  const rest=position.array.slice(),norm=normal.array.slice()
  // Every pose bends this surface, so it stays as sculpted. The body draws a copy: bend that one.
  skinFold.userData.live=(p,n,start)=>{position=p;normal=n;from=start}
  function bendKnee(){
    for(let row=0;row<=16;row++){
      const a=knee.rotation.x*fade(row,15,1),c=cos(a),s=sin(a)
      for(let i=row*43*3;i<(row+1)*43*3;i+=3){
        position.array[from+i+1]=rest[i+1]*c-rest[i+2]*s
        position.array[from+i+2]=rest[i+1]*s+rest[i+2]*c
        normal.array[from+i+1]=norm[i+1]*c-norm[i+2]*s
        normal.array[from+i+2]=norm[i+1]*s+norm[i+2]*c
      }
    }
    // Send only the bent rows, not the whole surface they are drawn with.
    for(const a of [position,normal]){
      if(!a.updateRanges.some(r=>r.start===from))a.addUpdateRange(from,rest.length)
      a.needsUpdate=true
    }
  }
  const top=bare||look.key==='coral'?-.322:armored?-.057:boots==='rose'?-.097:-.114
  const rim=(a,v)=>lerp(-.449,top+.028*cos(a)+.012*cos(3*a),v)
  const shoe=(u,v)=>{
    const a=tau*u
    return [...legging(a,rim(a,v),.004+.009*v**7),u,v]
  }
  add(knee,armored?guard:c.peony?silk:fox?lining:leather,grid(52,43,shoe,true))
  for(const v of [.16,.901,.981])trail(knee,metal,t=>shoe(t,v).slice(0,3),v>.95?.0035:.0021,79)
  if(armored||boots==='rose'||boots==='talon'){
    const plate=(u,v)=>{
      const a=(u-.5)*(1.02+v*1.14),y=rim(a,v*.93+.07)
      const [x,,z]=legging(a,y,.009+.01*v**6)
      return [x,y+.025*cos(a*3)*v*v,z+.013*(1-abs(u-.5)*2),u,v]
    }
    const outer=c.plate(knee,s,[0,-.243,.051])
    add(outer,guard,grid(21,29,plate))
    for(const u of [0,1])trail(outer,metal,t=>plate(u,t).slice(0,3),.0024,32)
    gem(outer,metal,0,top,.083,.025,1.69)
    gem(outer,iris,0,top,.098,.0134,1.8)
  }else if(bare){
    if(fox){
      for(const n of [0,1]){
        const chain=t=>legging(t*tau,-.312+.036*n+.016*cos(t*tau*2),.003)
        trail(knee,metal,chain,.00211,51)
        if(n)c.beads(knee,ivory,chain,.00261,26)
      }
      gem(knee,iris,s*.018,-.266,.04,.009,1.71)
    }else for(const dir of sides)trail(knee,boots==='vine'?silk:metal,t=>legging(dir*(t*8.4-.515),-.38+.298*t,.0029),.0048,58)
  }else{
    for(const dir of sides)trail(knee,metal,t=>shoe(dir*(t*1.18-.09),.2+.73*t).slice(0,3),.00188,66)
  }
  // Instep, tapered toe box, vamp, sole and a separate heel.
  const outline=[[-.058,.008,-.007,.008],[-.049,.029,-.006,.036],[-.019,.038,-.012,.052],
    [.009,.041,-.017,.061],[.052,.046,-.041,.047],[.089,.048,-.067,.029],
    [.123,.044,-.074,.023],[.152,.028,-.076,.018],[.176,.002,-.072,.003]]
  const shoeSurface=(a,t)=>{
    const z=lerp(-.058,.176,t),[w,y,h]=sample(outline,z)
    return [sin(a)*w+s*.007*t*t,y+cos(a)*h,z]
  }
  add(ankle,fox&&!c.peony?c.wine:leather,grid(34,49,(u,v)=>shoeSurface(u*tau,v),true))
  add(ankle,lining,rings([[-.096,.038,.057,.11],[-.094,.045,.063,.111],[-.086,.043,.061,.111]],32))
  add(ankle,metal,rings([[-.096,.007,.008,-.035],[-.082,.008,.009,-.035],[-.042,.015,.017,-.027],[-.029,.033,.035,-.017]],24))
  trail(ankle,metal,t=>[.043*cos(t*tau),-.091,.11+.062*sin(t*tau)],.002,43)
  for(const h of [.39,.66])trail(ankle,metal,t=>shoeSurface((t-.5)*PI*1.18,h+.07*cos(t*tau)),.0022,27)
  if(boots==='talon')for(const j of [-1,0,1])horn(ankle,metal,[j*.023,-.073,.122,.014],[j*.036,-.059,.176,.009],[j*.037,-.086,.209,.001])
  if(boots==='rose'||fox)rosette(ankle,[s*.034,.006,.025],.024,[0,.7*s,0],c)
  else gem(ankle,iris,0,-.018,.076,.008,1.86)
  return bendKnee
}

// Hem lengths, flare, number of folds, and the angular opening of the overskirt.
const hems={
  rose:[.324,.838,.316,13,.81],
  split:[.383,.988,.305,14,.83],
  train:[.491,1.032,.427,17,.71],
  cascade:[.922,1.024,.261,10,.491],
  tiers:[.771,1.024,.333,13,.589],
  slit:[.976,1.038,.148,9,.21],
  bustle:[.415,.972,.262,14,.61],
  glacier:[.829,1.011,.277,8,.374],
  inferno:[.632,.991,.266,11,.817],
  stole:[.837,1.02,.32,9,.521],
  sepal:[.549,1.012,.324,12,.566],
  flame:[.329,.825,.392,11,.98],
  pelt:[.238,.474,.202,11,.56],
  plates:[.314,.764,.249,10,.76],
  petals:[.243,.555,.359,12,.43],
  veil:[.387,.796,.543,15,.87],
  ruffle:[.214,.398,.192,23,.19],
  bell:[.626,.989,.268,14,.211],
  pleat:[.295,.379,.228,21,.04],
  hakama:[.888,1.024,.298,23,0]
}
function lowerDress(c){
  const {torso,look,add,metal,silk,lining,lace,velvet,iris,gem,joint,trail,ball,ivory}=c
  const {hem,cut,build,key}=look,fox=key==='moonfox'
  const scalloped=hem==='sepal'||hem==='inferno',tiers=hem==='tiers'||hem==='bustle'
  const sash=hem==='glacier'||hem==='slit'
  const tiered=hem==='cascade'||hem==='stole'||scalloped||tiers||sash
  const skirt=joint(torso,0,1.054,0)
  const full=hem==='bell'||hem==='hakama',petal=hem==='petals'||hem==='flame',maid=cut==='maid'
  const [front,back,flare,folds,split]=hems[hem]
  const radius=build==='slim'?.178:build==='regal'?.195:.189
  const foundation=[[-.24,.123,.097,.004],[-.194,radius*.95,.124,-.005],[-.129,radius,.135,-.011],[-.045,.157,.121,-.009],[.032,.132,.096,0],[.049,.119,.09,.002]]
  add(skirt,lining,rings(foundation,54,31))
  const miniskirt=!full&&hem!=='pleat'&&hem!=='ruffle'
  if(miniskirt){
    const pleat=(u,v)=>{
      const a=(u-.5)*tau,f=sin(a),r=lerp(.152,radius+.056,Math.sqrt(v))+.01*v*sin(17*a+1.1*v)
      const length=tiered?.201-.068*f*f+.074*cos(a+.717)+.014*sin(6*a):
        fox?.181-.059*f*f+.091*cos(a-.67)+.012*sin(6*a):.206-.049*f*f+.029*cos(3*a)+.023*cos(11*a)
      return [r*f,-v*length,.792*r*cos(a)-.012,.5+.471*f,1-v]
    }
    add(skirt,hem==='rose'||tiered&&key!=='dancer'?lining:silk,grid(91,26,pleat,true))
    trail(skirt,metal,t=>pleat(t,.977).slice(0,3),.0019,145)
    if(fox){
      const cross=(u,v)=>{
        const a=c.peony?.317+.391*u+.123*v:.355+.396*u-.035*v
        const [x,y,z]=pleat(a,.036+v*(c.peony?.811-.381*u:.446+.508*sin(PI*u)))
        return [1.046*x,y,.012+1.038*z,u,.84-.63*v]
      }
      add(skirt,c.peony?silk:lining,grid(54,19,cross))
      if(c.peony){
        for(const [u,v,r] of [[.36,.58,.034],[.48,.31,.024],[.21,.75,.021]]){
          const [x,y,z]=cross(u,v)
          rosette(skirt,[x,y,z+.007],r,[.24,(u-.36)*2,.42],c)
        }
      }
      for(const v of [.938,1])trail(skirt,metal,t=>cross(t,v).slice(0,3),.00197,68)
    }
  }
  for(const s of sides){
    const panel=joint(skirt)
    const flareSide=hem==='rose'||hem==='veil'||hem==='flame'
    const near=s===lines[look.stance][2]
    const point=(u,v,layer=0)=>{
      // On a side slit the cloth starts at the waist knot and opens along
      // the leading thigh. Each upper flounce cuts away at a different angle.
      const wrap=fade(v,0,.62)
      const edge=sash?(near?.127+.93*wrap:-.291+.485*wrap)+layer*.19:
        tiered?.17+(near?.89:.371)*wrap+.091*layer:split
      const a=s*(edge+(PI-edge)*u+.46*split*v+.047*layer-.083*(1-v))
      const f=sin(a),g=cos(a),flute=cos(folds*a+.39*v+.85*sin(3*a))
      const low=front+(back-front)*(.5-.5*cos(PI*u))+(fox?.145*(s-1)*cos(PI*u/2):0)
      const degree=scalloped?.079:petal?.112:hem==='rose'?.057:hem==='plates'?.043:.014
      const rise=(near?.26:.078)*(1-u)**2
      const fold=tiers?.201+.036*cos(7*u+s)+.018*flute:.252+.071*cos(6*u+s)+.058*sin(u*9)
      const length=tiered?max(.128,low-rise+degree*flute-layer*fold):
        low+degree*flute-.09*layer-.034*abs(f)
      const billow=flare*v**1.43+v*(.029+.046*flare)*flute+.021*v*sin(a*5+v*3)
        +(tiers?.033*sin(v*PI*.72):0)
      const r=.154+(radius-.146)*fade(v,0,.238)+billow+(tiered?.022:.03)*layer*v
      const d=(flareSide?.478:c.peony?.197:fox?.402:sash?.124*u:tiered?.143:.268)*v*v
      return [r*f*(1+.17*flareSide),-length*v,.817*r*g-d*(full?.435:1)+.055*v*sin(PI*v*2+a*3),
        u*1.91,.984-.96*v]
    }
    const count=tiers?3:hem==='slit'&&!near?1:tiered||full||petal||hem==='ruffle'||hem==='rose'?2:1
    for(let layer=0;layer<count;layer++){
      const surface=(u,v)=>point(u,v,layer)
      const fabric=fox?(c.peony&&layer?silk:lining):hem==='glacier'&&layer?lace:
        tiered?layer===1||hem==='slit'?silk:lining:layer?hem==='rose'?lining:maid?silk:lace:silk
      add(panel,fabric,grid(83,31,surface))
      for(const v of [.945,.995])trail(panel,v>.95?metal:lining,t=>point(t,v,layer).slice(0,3),v>.95?.0026:.0041,124)
      trail(panel,metal,t=>point(0,t,layer).slice(0,3),.00275,41)
      if(tiers||hem==='stole'){
        const scallop=t=>point(t,.976-.052*sin(t*PI*18)**2,layer).slice(0,3)
        trail(panel,hem==='stole'?ivory:metal,scallop,hem==='stole'?.0086:.00155,116)
        for(let j=0;j<9;j++)ball(panel,ivory,...scallop(j/9),.0048,.0068,.0048,7)
      }
      for(let j=0;j<5;j++){
        const u=(j+.5)*.19
        if(hem==='plates'||hem==='pleat'||full||petal||hem==='inferno'){
          trail(panel,j===0?metal:lining,t=>point(u,t,layer).slice(0,3),.0019,36)
        }
        if(!layer&&!maid)gem(panel,iris,...point(u,.909,layer).slice(0,3),.0064,1.84)
      }
    }
    if(c.landing)hipPlate(c,panel,s,point)
    panel.name=s<0?'left train':'right train'
  }
  if(maid){
    const apron=(u,v)=>{
      const a=(u-.5)*(1.43-.261*v),r=.176+.261*v**1.22+.017*v*cos(41*u)
      return [sin(a)*r,(-.558+.121*abs(2*u-1)**.83+.029*cos(a*8))*v,.856*r*cos(a)+.041*sin(PI*v),u,v]
    }
    add(skirt,lace,grid(66,33,apron))
    for(let j=0;j<30;j++)ball(skirt,ivory,...apron(j/29,.991).slice(0,3),.0124,.016,.011,9)
    for(const v of [.912,.971])trail(skirt,metal,t=>apron(t,v),.0019,78)
    for(const s of sides){
      const loop=(u,v)=>[s*(.021+.198*sin(PI*v)**.82),-.008+(u-.5)*(.026+.091*sin(PI*v))+.034*sin(v*tau),
        -.167-.143*v+.024*cos(13*u)*sin(PI*v),u,v]
      add(skirt,lace,grid(18,32,loop))
      const tail=(u,v)=>[s*(.061+.19*v+.037*sin(6*v)+(u-.5)*.108),-v*(.629-.12*u),
        -.177-.449*v-.031*cos(u*11)*v,u,v]
      add(skirt,lace,grid(16,26,tail))
      for(const f of [loop,tail])for(const u of [0,1])trail(skirt,metal,t=>f(u,t),.002,32)
    }
    for(const u of [0,1])trail(skirt,lace,t=>apron(u,t).slice(0,3),.008,35)
  }
  const girdle=(u,v)=>{
    const a=u*tau,r=.167-.024*v
    return [r*sin(a),-.05+.071*v+.03*abs(sin(a)),.834*r*cos(a),u*3,.97-.26*v]
  }
  add(skirt,lining,grid(73,11,girdle,true))
  for(const v of [0,.96])trail(skirt,metal,t=>girdle(t,v).slice(0,3),.0027,93)
  if(tiered||c.peony){
    // Drape the chains along the actual surface, fastened under the clasp.
    const s=lines[look.stance][2],chain=(v,n)=>{
      const a=s*(.76-2.35*v)
      return [.192*sin(a),.014-.058*n-.079*sin(PI*v),.169*cos(a)]
    }
    for(const n of [0,1]){
      trail(skirt,metal,t=>chain(t,n),.0016,36)
      for(let j=1;j<13;j++)ball(skirt,n?metal:ivory,...chain(j/13,n),.00345,.00345,.00345,8)
    }
    const pin=joint(skirt,s*.128,-.018,.134)
    pin.rotation.y=s*.522
    if(fox||key==='queen'||key==='dancer')rosette(pin,[0,0,0],.052,[.12,0,.32],c)
    else{
      gem(pin,metal,0,0,0,.025,1.26)
      gem(pin,iris,0,0,.012,.017,1.32)
    }
    for(let i=0;i<3;i++){
      const cord=t=>[(i-1)*.018+.014*s*t,-.012-(.083+.031*i)*t,.019+.038*t]
      trail(pin,metal,cord,.0017,15)
      ball(pin,ivory,...cord(.72),.006)
      gem(pin,i===1?iris:metal,...cord(1),.008,2.51)
    }
  }else{
    gem(skirt,metal,0,-.026,.148,.02,1.36)
    gem(skirt,iris,0,-.026,.156,.016,1.48)
    if(fox||cut==='rose'||cut==='lace')rosette(skirt,[-.146,-.031,.099],.056,[.12,-.61,.32],c)
  }
  return skirt
}
// Where the legs come to rest. Hip height, lean and turn of the pelvis, then for each
// leg the bearing of the thigh, the height of the knee and the bearing of the shin.
// "On" is the leg under the hip she sits on. The other lies over it, knee to knee.
const falls={
  side: {hip:.172,tilt:.17,turn:.34,on:[.5,.064,-1.72,.06],over:[.3,.15,-2.02,.062]},
  kneel:{hip:.29,tilt:0,turn:0,on:[.17,.064,3.2,.1],over:[-.15,.064,-3.2,.1]},
  stake:{hip:.45,tilt:0,turn:-.12,on:[.16,.064,3.1,.1]},
  rose:{hip:.344,tilt:0,turn:0}
}
// Fin, roots, silk vortex, serpent and carapace settle on their own supports.
const perches={tide:.447,coil:.579,shell:.655,whirl:.438,roots:.52,bloom:.401}
function landingLeg({base,lead,lean},s,hip,knee,ankle){
  const {hip:height,on,over}=falls[base]
  if(base==='rose'){
    // Match the illustration: one knee on the stone, the other raised wide.
    if(s===lead)return {foot:V(s*.383-.018,.096,.408),pole:V(s*.58,.95,1),yaw:s*.25,flex:0}
    const pad=.064-height,r=Math.sqrt(knee*knee-pad*pad),back=Math.sqrt(ankle*ankle-.124**2)
    const pole=V(r*sin(s*.63),pad,r*cos(s*.63)),fold=s*.29
    return {foot:V(s*hip+pole.x+back*sin(fold)-.018,.188,pole.z-back*cos(fold)-.026),
      pole:pole.normalize(),yaw:-fold,pitch:1.2,flex:0}
  }
  const side=lean||1
  if(base==='stake'&&s===lead){
    // A narrow raised knee, with the whole sole on the floor.
    return {foot:V(s*(hip+.012),.096,.33),pole:V(s*.1,.8,1).normalize(),yaw:s*.12,flex:0}
  }
  // Specify a knee on the stone, then let the shin come down to the ankle beside it.
  const [bearing,rise,shin,rest]=base==='stake'||(s===side)?on:over
  const turn=base==='stake'?s:side
  const pad=rise-height-(lean?-s*lean*hip*sin(falls[base].tilt):0),r=Math.sqrt(max(0,knee*knee-pad*pad))
  const pole=V(turn*r*sin(bearing),pad,r*cos(bearing))
  const back=Math.sqrt(max(0,ankle*ankle-(rise-rest)**2))
  return {foot:V(hip*s+pole.x+turn*back*sin(shin),rest,pole.z+back*cos(shin)),
    pole:pole.normalize(),yaw:0,flex:base==='side'?.95:1.22}
}
export function footwork(c){
  const {torso,breast,neck,look,joint,seed,landing}=c
  const {stance,boots,build}=look
  const [spread,step,lead,shift,bend,yaw]=lines[stance]
  const hips=build==='slim'?.083:build==='strong'?.096:.09
  const legs=[],skirt=boots&&lowerDress(c)
  if(boots)for(const s of sides){
    const hip=joint(torso,hips*s,.954,0)
    const knee=joint(hip,0,-.438,0),ankle=joint(knee,0,-.441,0)
    hip.name='hip '+s;knee.name='knee '+s;ankle.name='ankle '+s
    const bendKnee=boot(c,hip,knee,ankle,s)
    legs.push({s,hip,knee,ankle,bendKnee,rest:landing&&landingLeg(landing,s,hips,-knee.position.y,-ankle.position.y)})
  }
  c.legs=legs
  const ankleGoal=V(),pole=V(),inv=new T.Quaternion(),angle=new T.Euler()
  const trains=skirt?.children.filter(o=>o.isGroup&&o.name.endsWith('train'))
  const flutter=stance==='soar'||stance==='float'
  const seat=landing&&boots?falls[landing.base]:null
  const height=landing?seat?.hip??perches[landing.base]:0
  // Turn the whole figure on the spot, then bring the pelvis down to its seat.
  const settled=new T.Quaternion(),facing=new T.Quaternion(),flexed=new T.Quaternion(),center=V()
  if(landing){
    const lean=landing.lean||1
    facing.setFromAxisAngle(V(0,1,0),landing.turn+(seat?.turn||0)*lean)
    settled.copy(facing).multiply(flexed.setFromAxisAngle(V(0,0,1),-lean*(seat?.tilt||0)))
    center.set(0,height,0).sub(V(0,legs[0]?.hip.position.y??.954,0).applyQuaternion(settled))
    if(landing.base==='rose')center.set(-.018,height-.954,-.026)
    for(const {rest} of legs){rest.foot.applyQuaternion(facing);rest.pole.applyQuaternion(facing);rest.yaw+=landing.turn}
  }
  c.seat={position:center,quaternion:settled}
  // Marks for a hand resting on the thigh, in the actor frame.
  const laps=c.laps={}
  if(seat)for(const s of sides)laps[s]=V()
  return function stancePose(t,p,a,h,d,low,stage,m){
    const sway=sin(1.82*t+seed%13)
    const grounded=1-d,force=stage>1?1.21:1
    const prep=clamp(p*.71+a*.38)*force
    const giant=torso.parent.scale.y>1.5
    const body=(giant?yaw*.37+.091:yaw)*(1-a)*grounded
    breast.rotation.y+=body
    neck.rotation.y-=.93*body+(giant?.13*(1-a):0)
    breast.rotation.z+=shift*1.53+.016*sway
    breast.rotation.x+=bend*.71+.046*a*force-.027*flutter
    neck.rotation.x-=bend*.51
    if(!boots){
      if(!landing)return
      if(m)torso.position.set(m.x,-m.sink*.82,m.z)
      else torso.position.set(0,torso.position.y,0)
      torso.position.lerp(center,low)
      // Blend from this frame's sway, or the turn of the fall stays on after she rises.
      torso.rotation.set(0,0,torso.rotation.z)
      torso.quaternion.slerp(settled,low)
      const body=c.lower
      const sink=m?-torso.position.y:-center.y*low
      body.position.y=sink
      body.scale.set(1+.15*low,1-sink,1+.13*low)
      body.rotation.y=low*(landing.twist*-.78+.075*sway)+(m?.twist||0)*.27*(1-low)
      return
    }
    const spin=stance==='spin'?.55:0
    const width=m?spread*.83+(m.dying?.015:.052):spread+.042*a+.026*p
    const depth=m?step*.78+(m.dying?.016:.071):step+.063*p+.135*a
    if(m){
      // Set the pelvis within reach of both boots before rotating the thighs.
      let y=-m.sink
      for(const {s} of legs){
        const fore=s===m.lead
        const dx=s*(width-hips)-m.x,dz=(fore?depth+m.stride:-depth)-m.z
        y=min(y,(fore?m.step:m.trail)-.858+Math.sqrt(max(0,.876**2-dx*dx-dz*dz)))
      }
      torso.position.set(m.x,y,m.z)
    }else torso.position.set(shift+.009*sway+spin*.113*a,.008-.83*bend-.071*prep+.006*sway,
      .026*lead+.092*a-.049*p)
    // The hips drop with gathering speed and stop on the floor.
    const drop=landing?.base==='rose'?low:Math.pow(low,1.3)
    torso.position.lerp(center,drop)
    torso.rotation.set(0,0,m?0:.009*sway-.07*h)
    torso.quaternion.slerp(settled,drop)
    skirt.rotation.set((.03+.079*p-.128*a)*(1-low),spin*(a-.49*p)+.043*sway+.14*body,-.015*sway*(1-low))
    skirt.rotation.y+=low*(landing?.twist||0)*.3
    skirt.scale.y=1-low*max(0,1-(height+.083)/(look.cut==='maid'?.68:.248))
    for(const [i,panel] of trains.entries()){
      const side=i?1:-1
      const spread=side===landing?.lead ? .29:.16
      panel.scale.y=m?min(1,(.96+torso.position.y)/(hems[look.hem][1]*skirt.scale.y)):
        lerp(1,min(1,(height+.009)/(hems[look.hem][1]*skirt.scale.y)),low)
      panel.scale.z=1+low*.145
      panel.rotation.set(lerp(.044*sin(t*1.8+side)+.157*a+.045*p,.038+.024*sway,low),
        side*(.028*sway+.081*a+spread*low),side*(.025*sway+.101*a+.038*low))
    }
    inv.copy(torso.quaternion).invert()
    let lowest=Infinity
    const stand=()=>{
      for(const {s,hip,knee,ankle,bendKnee,rest} of legs){
        const forward=s===(m?m.lead:lead)
        const lifted=m?(forward?m.step:m.trail):flutter?(forward?.042:.157)+.033*sin(t*1.87+s):
          spin&&!forward?.226+.068*sway+.199*a:0
        const z=forward?depth+(m?.stride||0):-depth
        ankleGoal.set(s*width,.096+lifted,z)
        pole.set(s*(.034+spread*.91),0,1)
        let pitch=lifted?min(1.13,lifted*4):0,angleY=s*(.111+spread*.411)
        const plant=m?.recovering?(s===m.stepSide?m.frontFoot:m.backFoot):low
        if(plant){
          ankleGoal.lerp(rest.foot,plant)
          pole.lerp(rest.pole,plant)
          pitch=lerp(pitch,rest.pitch||0,plant)
          angleY=lerp(angleY,rest.yaw,plant)
        }
        ankleGoal.sub(torso.position).applyQuaternion(inv)
        angle.set(pitch,angleY,0,'YXZ')
        footRotation.setFromEuler(angle).premultiply(inv)
        placeLimb(hip,knee,ankle,ankleGoal,pole.applyQuaternion(inv),footRotation)
        // Off the sole, the foot simply points along the shin.
        if(plant&&rest.flex)ankle.quaternion.slerp(flexed.setFromAxisAngle(right,rest.flex),fade(plant,.1,.9))
        if(low){
          laps[s].copy(knee.position).multiplyScalar(.62).applyQuaternion(hip.quaternion).add(hip.position)
            .applyQuaternion(torso.quaternion).add(torso.position)
          laps[s].y+=.115
        }
        bendKnee()
        if(low)lowest=min(lowest,mark.copy(knee.position).applyQuaternion(hip.quaternion).add(hip.position)
          .applyQuaternion(torso.quaternion).y+torso.position.y)
      }
    }
    stand()
    // Rising, a foot can leave its place before the hips have made room for the knee.
    if(lowest<.063){torso.position.y+=.064-lowest;stand()}
  }
}
