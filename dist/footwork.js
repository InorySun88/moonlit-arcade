import * as T from './vendor/three.js'
import {V,sin,cos,PI,tau,abs,fade,sample,lerp,clamp,min,max,grid,rings,ellipsoid} from './geometry.js'
import {rosette} from './atelier.js'

// Fixed-length two-link solve. +Z on a thigh always faces the kneecap.
// The ankle cancels both joint rotations so the sole stays on the floor.
const delta=V(),bend=V(),side=V(),up=V(),ahead=V(),basis=new T.Matrix4()
const lowerRotation=new T.Quaternion(),footRotation=new T.Quaternion()
export function placeLimb(parent,distal,end,goal,pole,orientation){
  const a=-distal.position.y,b=-end.position.y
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
  lowerRotation.copy(parent.quaternion).multiply(distal.quaternion)
  end.quaternion.copy(lowerRotation).invert().multiply(orientation)
}

const sides=[-1,1]
const lines={
  // Separation, stagger, side of the forward leg, hip shift, bend, yaw.
  blade:    [.168,.169, 1,-.044,.04,-.41],
  stride:   [.095,.204, 1, .026,.035,.24],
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
  const volume=build==='strong'?1.064:build==='regal'?1.046:build==='slim'?.919:.972
  const femur=[[-.459,.039,.037,-.003],[-.431,.053,.055,.001],[-.382,.052,.061,.002],
    [-.332,.061,.07,.006],[-.238,.073,.084,.007],[-.141,.086,.093,.001],[-.058,.093,.106,-.006],
    [.002,.091,.103,-.006],[.051,.077,.089,-.006],[.084,.035,.048,-.009]]
  const leg=(a,y,d=0)=>{
    const [w,r,z]=sample(femur,y)
    return [(w*volume+d)*sin(a),y,z+(r*volume+d)*cos(a)]
  }
  add(hip,skin,grid(42,49,(u,v)=>leg(u*tau,lerp(-.454,.082,v)),true))
  const edge=(a,v)=>-.185+.034*cos(a+.27*s)+.014*sin(a*s)+.004*sin(a*12)+v*.046
  if(thighHigh){
    const m=boots==='scale'?silk:hose
    add(hip,m,grid(48,41,(u,v)=>[...leg(u*tau,lerp(-.467,edge(u*tau,.48),v),.003),u,v],true))
  }
  if(boots!=='snow'||look.cut!=='shrine'){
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
    [-.061,.052,.056,-.006],[.002,.053,.054,-.001],[.039,.035,.041,-.001]]
  const legging=(a,y,d=0)=>{
    const [w,r,z]=sample(calf,y)
    return [(w+d)*sin(a),y,z+(r+d)*cos(a)]
  }
  const bare=['wrap','vine'].includes(boots),kneeMat=thighHigh?(boots==='scale'?silk:hose):skin
  ball(knee,kneeMat,0,0,.006,.054,.057,.053,27)
  add(knee,kneeMat,rings(calf,37,44))
  const top=bare?-.322:armored?-.057:boots==='rose'?-.097:-.114
  const rim=(a,v)=>lerp(-.449,top+.028*cos(a)+.012*cos(3*a),v)
  const shoe=(u,v)=>{
    const a=tau*u
    return [...legging(a,rim(a,v),.004+.009*v**7),u,v]
  }
  add(knee,armored?guard:leather,grid(52,43,shoe,true))
  for(const v of [.16,.901,.981])trail(knee,metal,t=>shoe(t,v).slice(0,3),v>.95?.0035:.0021,79)
  if(armored||boots==='rose'||boots==='talon'){
    const plate=(u,v)=>{
      const a=(u-.5)*(1.02+v*1.14),y=rim(a,v*.93+.07)
      const [x,,z]=legging(a,y,.009+.01*v**6)
      return [x,y+.025*cos(a*3)*v*v,z+.013*(1-abs(u-.5)*2),u,v]
    }
    add(knee,guard,grid(21,29,plate))
    for(const u of [0,1])trail(knee,metal,t=>plate(u,t).slice(0,3),.0024,32)
    gem(knee,metal,0,top,.083,.025,1.69)
    gem(knee,iris,0,top,.098,.0134,1.8)
  }else if(bare){
    for(const dir of sides)trail(knee,boots==='vine'?silk:metal,t=>legging(dir*(t*8.4-.515),-.38+.298*t,.0029),.0048,58)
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
  add(ankle,leather,grid(34,49,(u,v)=>shoeSurface(u*tau,v),true))
  add(ankle,lining,rings([[-.096,.038,.057,.11],[-.094,.045,.063,.111],[-.086,.043,.061,.111]],32))
  add(ankle,metal,rings([[-.096,.007,.008,-.035],[-.082,.008,.009,-.035],[-.042,.015,.017,-.027],[-.029,.033,.035,-.017]],24))
  trail(ankle,metal,t=>[.043*cos(t*tau),-.091,.11+.062*sin(t*tau)],.002,43)
  for(const h of [.39,.66])trail(ankle,metal,t=>shoeSurface((t-.5)*PI*1.18,h+.07*cos(t*tau)),.0022,27)
  if(boots==='talon')for(const j of [-1,0,1])horn(ankle,metal,[j*.023,-.073,.122,.014],[j*.036,-.059,.176,.009],[j*.037,-.086,.209,.001])
  if(boots==='rose')rosette(ankle,[s*.034,.006,.025],.024,[0,.7*s,0],c)
  else gem(ankle,iris,0,-.018,.076,.008,1.86)
}

// Hem lengths, flare, number of folds, and the angular opening of the overskirt.
const hems={
  rose:[.324,.838,.316,13,.81],
  split:[.383,.988,.305,14,.83],
  train:[.491,1.032,.427,17,.71],
  flame:[.329,.825,.392,11,.98],
  pelt:[.238,.474,.202,11,.56],
  plates:[.314,.764,.249,10,.76],
  petals:[.243,.555,.359,12,.43],
  veil:[.387,.796,.543,15,.87],
  ruffle:[.214,.398,.192,23,.19],
  bell:[.604,.836,.443,19,0],
  pleat:[.295,.379,.228,21,.04],
  hakama:[.888,1.024,.298,23,0]
}
function lowerDress(c){
  const {torso,look,add,metal,silk,lining,lace,velvet,iris,gem,joint,trail,ball,ivory}=c
  const {hem,cut,build}=look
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
      const length=.206-.049*f*f+.029*cos(3*a)+.023*cos(11*a)
      return [r*f,-v*length,.792*r*cos(a)-.012,.5+.471*f,1-v]
    }
    add(skirt,hem==='rose'?lining:silk,grid(91,26,pleat,true))
    trail(skirt,metal,t=>pleat(t,.977).slice(0,3),.0019,145)
  }
  for(const s of sides){
    const panel=joint(skirt)
    const flareSide=hem==='rose'||hem==='veil'||hem==='flame'
    const point=(u,v,layer=0)=>{
      const a=s*(split+(PI-split)*u+.46*split*v+.047*layer-.083*(1-v))
      const f=sin(a),g=cos(a),flute=cos(folds*a+.39*v+.85*sin(3*a))
      const low=front+(back-front)*(.5-.5*cos(PI*u))
      const degree=petal?.112:hem==='rose'?.057:hem==='plates'?.043:.014
      const length=low+degree*flute-.09*layer-.034*abs(f)
      const billow=flare*v**1.43+v*(.029+.046*flare)*flute+.021*v*sin(a*5+v*3)
      const r=.154+(radius-.146)*fade(v,0,.238)+billow+.03*layer*v
      const d=(flareSide?.478:.268)*v*v
      return [r*f*(1+.17*flareSide),-length*v,.817*r*g-d*(full?.435:1)+.055*v*sin(PI*v*2+a*3),
        u*1.91,.984-.96*v]
    }
    for(const layer of full||petal||hem==='ruffle'||hem==='rose'?[0,1]:[0]){
      const surface=(u,v)=>point(u,v,layer)
      add(panel,layer?hem==='rose'?lining:maid?ivory:lace:silk,grid(83,31,surface))
      for(const v of [.945,.995])trail(panel,v>.95?metal:lining,t=>point(t,v,layer).slice(0,3),v>.95?.0026:.0041,124)
      trail(panel,metal,t=>point(0,t,layer).slice(0,3),.00275,41)
      for(let j=0;j<5;j++){
        const u=(j+.5)*.19
        if(hem==='plates'||hem==='pleat'||full||petal){
          trail(panel,j===0?metal:lining,t=>point(u,t,layer).slice(0,3),.0019,36)
        }
        if(!layer&&!maid)gem(panel,iris,...point(u,.909,layer).slice(0,3),.0064,1.84)
      }
    }
    panel.name=s<0?'left train':'right train'
  }
  if(maid){
    const apron=(u,v)=>{
      const a=(u-.5)*(1.48+.55*v),r=.178+.47*v**1.24+.025*v*cos(45*u)
      return [sin(a)*r,-.558*v+.047*v*cos(a*3),cos(a)*r*.826,u,v]
    }
    add(skirt,ivory,grid(66,33,apron))
    for(let j=0;j<35;j++)ball(skirt,ivory,...apron(j/34,.991).slice(0,3),.024,.029,.021,10)
    for(const u of [0,1])trail(skirt,lace,t=>apron(u,t).slice(0,3),.008,35)
  }
  const girdle=(u,v)=>{
    const a=u*tau,r=.167-.024*v
    return [r*sin(a),-.05+.071*v+.03*abs(sin(a)),.834*r*cos(a),u*3,.97-.26*v]
  }
  add(skirt,lining,grid(73,11,girdle,true))
  for(const v of [0,.96])trail(skirt,metal,t=>girdle(t,v).slice(0,3),.0027,93)
  gem(skirt,metal,0,-.026,.148,.02,1.36)
  gem(skirt,iris,0,-.026,.156,.016,1.48)
  if(cut==='rose'||cut==='lace')rosette(skirt,[-.146,-.031,.099],.056,[.12,-.61,.32],c)
  return skirt
}
export function footwork(c){
  const {torso,breast,neck,look,joint,seed}=c
  const {stance,boots,build}=look
  const [spread,step,lead,shift,bend,yaw]=lines[stance]
  const hips=build==='slim'?.083:build==='strong'?.096:.09
  const legs=[],skirt=boots&&lowerDress(c)
  if(boots)for(const s of sides){
    const hip=joint(torso,hips*s,.954,0)
    const knee=joint(hip,0,-.438,0),ankle=joint(knee,0,-.441,0)
    hip.name='hip '+s;knee.name='knee '+s;ankle.name='ankle '+s
    boot(c,hip,knee,ankle,s)
    legs.push({s,hip,knee,ankle})
  }
  const ankleGoal=V(),pole=V(),inv=new T.Quaternion(),angle=new T.Euler()
  const trains=skirt?.children.filter(o=>o.isGroup&&o.name.endsWith('train'))
  const flutter=stance==='soar'||stance==='float'
  return function stancePose(t,p,a,h,d,low,stage){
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
    if(!boots)return
    const spin=stance==='spin'?.55:0
    torso.position.x=lerp(shift+.009*sway+spin*.113*a,-.018,low)
    torso.position.y=lerp(.008-.83*bend-.071*prep-.32*d+.006*sway,-.61,low)
    torso.position.z=lerp(.026*lead+.092*a-.049*p,-.026,low)
    torso.rotation.z=lerp(.009*sway-.07*h,-.019,low)-.622*d
    skirt.rotation.set(.03+.079*p-.128*a,spin*(a-.49*p)+.043*sway+.14*body,-.015*sway)
    for(const [i,panel] of trains.entries()){
      const side=i?1:-1
      panel.scale.y=1-.37*low
      panel.rotation.set(.044*sin(t*1.8+side)+.157*a+.045*p+low*.192+.48*d,
        side*(.028*sway+.081*a+.113*low),side*(.025*sway+.101*a+.177*low))
    }
    inv.copy(torso.quaternion).invert()
    for(const {s,hip,knee,ankle} of legs){
      const forward=s===lead
      const lifted=flutter?(forward?.042:.157)+.033*sin(t*1.87+s):
        spin&&!forward?.226+.068*sway+.199*a:0
      const x=s*(spread+.042*a+.026*p)
      const z=(forward?1:-1)*(step+.063*p+.135*a)
      ankleGoal.set(lerp(x,s<0?-.165:.365,low),lerp(.096+lifted+.02*d,s<0?.171:.096,low),
        lerp(z,s<0?-.174:.408,low)).sub(torso.position).applyQuaternion(inv)
      pole.set(lerp(s*(.034+spread*.91),s<0?-.76:.32,low),low*(s<0?-1:.77),1)
      angle.set(lerp(lifted?min(1.13,lifted*4):0,s<0?1.1:0,low),s*(.111+spread*.411+.25*low),0,'YXZ')
      footRotation.setFromEuler(angle).premultiply(inv)
      placeLimb(hip,knee,ankle,ankleGoal,pole,footRotation)
    }
  }
}
