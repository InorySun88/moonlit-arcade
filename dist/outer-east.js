import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,rings,tube,join,grid,fade,clamp} from './geometry.js'
import {cooperage} from './outer-cellar.js'

const sides=[-1,1],slate=0x46445a,ash=0x87899b,ivory=0xe4dae0,iron=0x252634
const bronze=0x805239,brass=0xc18a4d,gold=0xf8c376,red=0x851832,wine=0x490f24,black=0x120f1d
const ember=new T.Color(3.6,1.28,.32),garnet=new T.Color(2.1,.061,.076),frost=new T.Color(.79,1.19,1.95)
const glass=new T.Color(1.55,.16,.136),blood=new T.Color(.598,.015,.029)
const quarter=PI/2

// Local +Z faces the viewer. Keep the centres of the 7.6 m bays and the
// approaches to the stairs clear, including below the double gallery.
export function outerEast(parts){
  const {layout,put,m,kit,cube,drum,cap,lanterns}=parts
  const metal=m.bronze
  function front(x,y,z,r=0){
    const c=cos(r),s=sin(r)
    const p=(g,mat,u,t,v,w,h,d,col,range=58,turn=0,rx=0,rz=0)=>
      put(g,mat,x+u*c+v*s,y+t,z-u*s+v*c,w,h,d,col,r+turn,rx,rz,range)
    p.light=(u,t,v)=>lanterns.push(V(x+u*c+v*s,y+t,z-u*s+v*c))
    p.foot=(u,v,w,d,h)=>layout.block(x+u*c+v*s,z-u*s+v*c,
      Math.abs(w*c)+Math.abs(d*s),Math.abs(w*s)+Math.abs(d*c),h).layer=y
    return p
  }
  function hall(id,r=0){
    const b=layout.zones.get(id)
    return front((b.v-46+(b.d-1)*.5)*7.6,b.height,(1-b.u-(b.w-1)*.5)*7.6,r)
  }
  const hoop=new T.TorusGeometry(1,.036,5,20)
  const link=new T.TorusGeometry(1,.155,4,8)
  const gem=rings([[-1,.005],[-.29,.41],[.16,.496],[.55,.327],[.73,.021]],8,7)
  const needle=rings([[0,.97],[.052,1],[.137,.767],[.303,.576],[.616,.233],[.66,.28],[.739,.158],[1,.01]],8,10)
  const turret=new T.CylinderGeometry(1,1,1,8).rotateY(PI/8)
  const curtain=grid(16,6,(u,v)=>[(u-.5)*(1+.36*v-.27*sin(v*PI)),v-.161*(1-v)*(1-u),
    sin(u*31.42)*.92+sin(u*11.23+.897)*.36])
  const lightCap=rings([[0,1],[.05,1],[.34,.887],[.68,.578],[.93,.268],[1,.022]],8,6)
  const cupMark=new T.ShapeGeometry(new T.Shape().moveTo(-.92,.896).lineTo(.92,.896)
    .quadraticCurveTo(.887,-.036,.157,-.103).lineTo(.12,-.702).lineTo(.558,-.89)
    .lineTo(.558,-1).lineTo(-.558,-1).lineTo(-.558,-.89).lineTo(-.12,-.702)
    .lineTo(-.157,-.103).quadraticCurveTo(-.887,-.036,-.92,.896).closePath())
  function chain(p,x,y,z,length,k=1){
    p(cube,metal,x,y-length*.5,z,.066*k,length,.066*k,bronze,86)
    const n=Math.ceil(length/(.293*k))
    for(let i=0;i<n;i++)p(link,metal,x,y-(i+.5)*length/n,z,.133*k,.196*k,.181*k,
      brass,27,i%2*quarter)
  }
  function cage(p,x,y,z,k=1,c=ember){
    p(drum,metal,x,y+.091*k,z,.401*k,.183*k,.401*k,iron,86)
    p(drum,metal,x,y+.193*k,z,.393*k,.081*k,.393*k,gold,53)
    p(lightCap,metal,x,y+.882*k,z,.404*k,.476*k,.404*k,bronze,64)
    p(drum,metal,x,y+.861*k,z,.397*k,.112*k,.397*k,gold,58)
    p(link,metal,x,y+1.407*k,z,.098*k,.113*k,.138*k,brass,36)
    for(let j=0;j<6;j++){
      const a=tau*j/6,u=x+.321*k*sin(a),v=z+.321*k*cos(a)
      p(cube,metal,u,y+.549*k,v,.056*k,.732*k,.056*k,gold,36,a)
    }
    p(drum,m.glow,x,y+.52*k,z,.247*k,.599*k,.247*k,c,115)
    if(c===ember)p.light(x,y+.53*k,z)
  }
  function pendant(p,x,y,z,k=1){
    p(kit.abacus,metal,x,y-.191*k,z,.278*k,.183*k,.278*k,gold,85)
    p(gem,m.glow,x,y-.491*k,z,.433*k,.578*k,.433*k,garnet,129)
    p(cap,metal,x,y-.943*k,z,.103*k,.482*k,.103*k,brass,55,0,PI)
  }
  function sign(p,x,y,z,k=1){
    p(kit.escutcheon,metal,x,y-k,z,.788*k,1.92*k,.126*k,brass,115)
    p(kit.escutcheon,m.plain,x,y-.92*k,z+.02,.724*k,1.763*k,.121*k,wine,101)
    p(cupMark,metal,x,y+.02*k,z+.034,.568*k,.641*k,1,gold,86)
    p(gem,m.glow,x,y+.31*k,z+.057,.25*k,.232*k,.11*k,garnet,68)
  }
  function lancet(p,x,y,z,w,h,lit=true,far=257){
    p(kit.ogive,lit?m.ruby:m.plain,x,y,z,w,h,.14,lit?glass:black,far)
    p(kit.archivolt,m.edge,x,y,z+.041,w,h,.287,ivory,far*.63)
    p(kit.giltRib,metal,x,y,z+.071,w,h,.229,brass,122)
    p(kit.tracery,metal,x,y,z+.057,w,h,.143,gold,70)
    p(cube,m.edge,x,y-.137,z-.094,w*2.39,.283,.928,ash,112)
  }
  function pillar(p,x,z,k,h,bottom=0){
    p(kit.clusteredPier,m.stone,x,bottom,z,k*.72,h,k*.72,ash,247)
    p(kit.plinth,m.edge,x,bottom,z,k,.56*k,k,ivory,119)
    for(const t of [.67*k,h-.611*k]){
      p(kit.abacus,metal,x,bottom+t,z,k*.828,.27*k,k*.828,brass,143)
      p(kit.abacus,m.edge,x,bottom+t+.235*k,z,k,.391*k,k,ivory,121)
    }
    for(const s of sides)p(drum,metal,x+s*.37*k,bottom+h*.5,z+.522*k,.048*k,h,.048*k,gold,76)
    if(!bottom)p.foot(x,z,k,k,h)
  }
  function vault(p,x,y,z,w,h,k=1){
    p(kit.archivolt,m.edge,x,y,z+.562*k,w,h,1.124*k,ivory,361)
    p(kit.giltRib,metal,x,y,z+.641*k,w,h,.111*k,brass,226)
    p(kit.giltRib,metal,x,y,z-.53*k,w,h,.155*k,brass,137)
    p(hoop,metal,x,y+.817*h,z,w*.137,h*.136,k*1.634,gold,172)
    for(const s of sides)p(kit.volute,m.edge,x+s*(w-.11*k),y-.887*k,z+.48*k,
      1.85*k,2.25*k,.89*k,ivory,70,s>0?PI:0)
    pendant(p,x,y+.709*h,z,1.18*k)
  }
  function steeple(p,x,y,z,r,h,tint=slate){
    p(needle,m.plain,x,y,z,r,h,r,tint,676)
    for(const [t,s] of [[.054,1.027],[.657,.304]])p(turret,metal,x,y+t*h,z,s*r,.032*h,s*r,brass,306)
    p(kit.spire,metal,x,y+.941*h,z,r*.37,h*.124,r*.37,gold,428)
  }
  const shared={...parts,front,hall,cage,chain,pendant,sign,lancet,pillar,vault,steeple,
    hoop,gem,turret,curtain,moving,place}
  const cellar=cooperage(shared)
  wineRamparts(shared)
  crimsonCourt(shared)
  const pour=chalice(shared),drain=sluice(shared)
  const cup=layout.curtain.cup
  let progress=Number(cup.open)
  return (dt,pos)=>{
    // The lever tips the cup, then the sluice empties. A restored room
    // adopts its saved pose without replaying the spill.
    const stage=!!parts.stage?.value||!!pos&&pos.x>140&&pos.z> -39
    const atCup=!pos||pos.y> -24&&Math.hypot(pos.x-334.4,pos.z+334.4)<326
    progress=!dt||stage||!atCup||!cup.open?+cup.open:clamp(progress+dt/2.95)
    cellar(dt,pos,stage)
    pour(progress,!stage&&atCup)
    drain(progress,!stage&&(!pos||pos.y> -39&&Math.hypot(pos.x-197.6,pos.z+250.8)<187))
  }
}
// The eastern skyline steps down towards the presses. Its high, brass-bound
// cisterns and overflow pipes are deliberately separate from the west organ.
function wineRamparts({kit,m,layout,cube,drum,disc,front,hall,pillar,vault,sign,cage,chain,
  steeple,lancet,turret,gem}){
  const metal=m.bronze
  const tank=rings([[0,.84],[.023,.94],[.068,.957],[.211,.986],[.512,1],[.866,.967],[.978,.904],[1,.81]],16,10)
  const curb=new T.RingGeometry(.952,1,32)
  const pourer=new T.LatheGeometry([[.147,-.851],[.277,-.571],[.319,-.184],[.227,.224],[.342,.366],
    [.403,.461],[.394,.633],[.212,.876],[.169,.847],[.021,.57],[.021,-.817]].map(q=>new T.Vector2(...q)),16)
  function reservoir(x,z,r,crest,roof,full=false){
    const p=front(x,0,z),base=crest-r*2
    p(turret,m.stone,0,(crest-99)/2,0,r,crest+99,r,ash,1077)
    for(const t of [base-r*.21,base-.48,crest-2.328,crest-.377]){
      p(turret,m.edge,0,t,0,r*1.061,.731,r*1.061,ivory,612)
      p(turret,metal,0,t+.421,0,r*1.077,.184,r*1.077,bronze,357)
    }
    for(let j=0;j<8;j++){
      const a=j*PI/4,q=front(x,0,z,a),u=.379*r,t=base+.166*r
      q(kit.clusteredPier,m.edge,u,base-61,.905*r,r*.071,crest-base+61,.072*r,ash,409)
      q(kit.pinnacle,m.edge,u,crest,.905*r,r*.091,.659*r,r*.091,ivory,351)
      q(kit.grilleSpike,metal,u,crest+.642*r,.905*r,r*.217,r*.382,r*.217,gold,315)
      q(kit.slit,m.plain,0,t,.931*r,r*.231,1.47*r,.213,black,667)
      const tint=j%3?(full?garnet:ember):frost
      for(const s of sides)q(kit.slit,m.glow,s*.082*r,t+.076*r,.936*r,r*.046,1.011*r,.087,tint,623)
      q(kit.archivolt,m.edge,0,t,.978*r,r*.239,r*1.438,.431,ivory,317)
      q(kit.giltRib,metal,0,t,.982*r,r*.239,r*1.438,.116,brass,143)
      if(j%2){
        q(kit.ogive,m.plain,0,t-2.928*r,.934*r,.243*r,r*2.413,.192,iron,397)
        q(kit.archivolt,m.edge,0,t-2.928*r,.979*r,.243*r,r*2.413,.636,ash,206)
        q(kit.slit,m.glow,0,t-2.468*r,.942*r,.061*r,r*1.114,.077,full?garnet:ember,267)
      }else{
        q(kit.pennon,m.plain,0,t-2.341*r,1.017*r,r*.21,r*1.949,.414,wine,304)
        q(cube,metal,0,t-.403*r,r,1.013*r,.221,.364,brass,221)
        sign(q,0,t-1.162*r,r*1.043,r*.207)
      }
    }
    if(!full){
      steeple(p,0,crest,0,r*1.072,roof,iron)
      return
    }
    p(tank,m.plain,0,crest-.377,0,r*.772,roof*.65,r*.772,wine,809)
    for(const f of [.024,.081,.376,.533,.587]){
      p(turret,metal,0,crest+roof*f,0,r*.876,.371,r*.876,brass,778)
      p(turret,metal,0,crest+roof*f+.21,0,r*.881,.087,r*.881,gold,248)
    }
    for(let i=0;i<8;i++){
      const a=i*PI/4,u=r*.779*sin(a),v=r*.779*cos(a)
      p(kit.clusteredPier,metal,u,crest,v,.393,roof*.619,.393,bronze,463,a)
      p(kit.grilleSpike,metal,u,crest+roof*.604,v,2.787,4.746,2.787,gold,321,a)
      p(gem,m.glow,1.032*u,crest+roof*.27,1.032*v,.913,r*.261,.712,garnet,442,a)
    }
    steeple(p,0,crest+roof*.609,0,r*.793,.421*roof,slate)
  }
  for(const site of [[68,-42,12,48,32],[109,-47,10,37,29,true],[169,-54,12,31,24],
    [160,-111,9.5,45,30,true],[340,-59,8.2,33,17],[194,-227,6,43,19],
    [186,-270,5.84,34,19],[215,-271,6.56,41,25],[326,-236,16.63,69,43,true],
    [287,-333,6.21,61,29],[309,-417,18.43,95,51],[380,-447,25.9,129,67,true],
    [454,-373,7.52,81,39],[529,-374,16.21,106,50],[587,-355,17.76,63,47],
    [618,-264,16.52,42,36,true],[620,-201,8.02,24,19],[520,-163,9.63,9,19,true],
    [665,-218,24.83,79,49],[674,-117,32.21,52,48,true]])reservoir(...site)

  // Staggered aqueducts follow the voids between the courts. Their ends
  // sink into the cisterns. Nothing crosses the view north from room 410.
  function aqueduct(a,b,y,h){
    const [x,z]=a,[u,v]=b,d=Math.hypot(x-u,z-v),r=Math.atan2(z-v,u-x)
    const p=front((x+u)/2,y,(z+v)/2,r),count=Math.round(d/7.6),pitch=d/count
    p(kit.spandrel,m.stone,0,0,1.738,d*.457,h,3.476,ash,838)
    p(kit.archivolt,m.edge,0,0,1.814,d*.457,h,.264,ivory,498)
    p(kit.archivolt,m.edge,0,0,-1.433,d*.457,h,.447,ivory,498)
    p(cube,m.edge,0,h*1.081,0,d,.873,4.77,ivory,621)
    p(cube,m.stone,0,h*1.122+1.512,0,d,2.83,4.058,slate,799)
    for(const s of sides){
      p(cube,metal,0,h*1.129+2.436,s*2.023,d,.238,.337,brass,394)
      p(drum,metal,0,h*1.112+3.831,s,.826,d,.826,bronze,389,0,0,quarter)
    }
    for(let i=1;i<count;i++){
      const w=i*pitch-d/2
      p(kit.abacus,m.stone,w,h*1.04,0,.834,4.224,2.714,ash,431)
      p(kit.pinnacle,m.edge,w,h*1.087+4.122,0,.517,2.741,.517,ivory,282)
      for(const s of sides)p(kit.slit,m.glow,w-pitch/2,h*1.1+.579,2.048*s,.236,1.672,.071,
        i%3?ember:garnet,389,s===1?0:PI)
    }
  }
  for(const row of [[[68,-42],[109,-47],13.3,15],[[109,-47],[169,-54],10.9,17],
    [[169,-54],[160,-111],6.9,19.8],[[194,-227],[186,-270],14.6,13.1],
    [[186,-270],[215,-271],13.3,12.8],[[287,-333],[309,-417],41.4,18.5],
    [[454,-373],[529,-374],59.1,25.4],[[529,-374],[587,-355],39.3,21.4],
    [[618,-264],[665,-218],15.4,25.1],[[665,-218],[674,-117],7.8,38.5]])aqueduct(...row)

  // First west-facing portal and the broken forecourt of the overflow.
  const ingress=front(64.6,0,-76,-quarter)
  for(const s of sides){
    const x=s*10.98
    pillar(ingress,x,0,1.383,16.207)
    steeple(ingress,x,16.11,0,2.103,12.917,iron)
    for(const t of [3.8,11.4,26.6]){
      const v=-t
      pillar(ingress,x,v,.823,9.33)
      steeple(ingress,x,9.22,v,1.376,5.19)
      if(t<20)ingress(cube,m.edge,x,9.196,v-3.6,1.097,.563,15.218,ash,199)
    }
    for(const v of [-7.6,-19])ingress(kit.archivolt,m.edge,x,5.218,v,v===-19?7.6:3.8,4.431,.866,ash,168,quarter)
    // Liquid leaves a split spout and plunges outside the parapet.
    const q=front(78.4,0,-76+10.994*s,s===1?PI:0)
    q(pourer,metal,0,5.611,0,2.428,2.021,2.428,bronze,122,0,.453)
    q(drum,m.tide,0,2.227,-.71,.239,4.27,.239,blood,93)
    q(kit.volute,m.edge,-1.527,4.622,-.849,2.392,2.731,.831,ivory,94)
    chain(ingress,7.6*s,13.681,0,8.211,1.17)
    cage(ingress,7.6*s,3.807,0,1.201)
  }
  vault(ingress,0,8.108,0,10.94,14.389,1.566)
  sign(ingress,0,18.688,1.32,3.243)
  ingress(cube,m.edge,0,13.744,0,21.836,.603,.762,ash,249)
  ingress(cube,metal,0,13.476,.372,21.662,.211,.179,gold,151)
  for(const s of sides)for(const v of [0,-15.2]){
    ingress(cube,metal,3.8*s,.029,v,11.196,.039,.133,gold,73)
    ingress(kit.star,metal,3.8*s,.047,v,.534,.751,.182,gold,66,0,-quarter)
  }
  const spill=hall(319)
  for(const s of sides){
    pillar(spill,3.8*s,3.8,.727,8.489)
    spill(kit.grilleSpike,metal,3.8*s,8.199,3.8,3.957,6.153,3.957,brass,118)
    spill(turret,metal,s*3.8,5.741,3.8,.89,1.219,.89,bronze,91)
    cage(spill,3.8*s,2.137,4.297,.917)
    for(let k=0;k<3;k++)spill(cube,metal,s*(1.61+k*.157),.017,0,.078,.024,35.118,k===1?brass:iron)
  }
  vault(spill,0,8.264,3.8,3.822,5.603,.977)

  // Taproom pillars carry the shallow vats at the first sluice. The
  // stair to the upper circuit stays open on the north-west side.
  function cistern(p,u,v,k,id){
    p(kit.plinth,m.edge,u,0,v,1.322*k,.389*k,1.322*k,ash,139)
    p.foot(u,v,1.33*k,1.33*k,4.608*k)
    if(id===422||id===425){
      // Both reservoirs sit on the old tank footing. The clepsydra feeds
      // its pointer from a high bowl. The altar spills over three lips.
      const clock=id===422
      const liquid=clock?frost:blood
      p(kit.clusteredPier,m.edge,u,.33*k,v,.352*k,3.882*k,.352*k,ivory,91)
      let lower=0
      for(const [level,r] of clock?[[.38,1.078],[3.439,.756]]:[[.38,1.078],[1.936,.736],[3.239,.49]]){
        const y=level*k,w=r*k
        p(kit.basin,m.edge,u,y,v,w,.598*k,w,ivory,83)
        p(disc,m.tide,u,y+.511*k,v,w*1.071,w*1.071,1,liquid,63,0,-quarter)
        p(curb,metal,u,y+.554*k,v,w*1.189,w*1.189,1,gold,75,0,-quarter)
        p(drum,metal,u,y+.221*k,v,w*.434,.067*k,w*.434,brass,64)
        if(lower)for(let j=0;j<6;j++){
          if(clock&&j%3)continue
          const a=j*PI/3,x=u+1.278*w*cos(a),z=v+1.278*w*sin(a)
          p(drum,metal,x,y+.48*k,z,.092*k,.133*k,.092*k,gold,64)
          p(drum,m.tide,x,(y+lower)*.5+.482*k,z,.046*k,y-lower,.046*k,liquid,64)
          p(kit.garnet,m.glow,x,lower+.499*k,z,.061*k,.122*k,.061*k,clock?frost:garnet,51)
        }
        lower=y
      }
      if(clock)for(const turn of [0,PI]){
        const q=hall(id,turn),z=turn?-v:v
        q(drum,m.edge,0,2.409*k,z+.243*k,.913*k,.168*k,.913*k,iron,74,0,quarter)
        q(kit.dialRim,metal,0,2.409*k,z+.339*k,.943*k,.943*k,.416*k,gold,69)
        q(kit.ratchet,m.turn,0,2.409*k,z+.407*k,1.326*k,1.326*k,.851*k,brass,67)
        for(let j=0;j<12;j++){
          const a=j*PI/6
          q(cube,metal,.782*k*sin(a),(2.409+.782*cos(a))*k,z+.366*k,.049*k,(j%3?.103:.226)*k,.046*k,gold,47,0,0,-a)
        }
        q(cube,metal,.204*k,2.704*k,z+.464*k,.054*k,.838*k,.063*k,gold,57,0,0,-.607)
        q(kit.star,m.glow,0,2.409*k,z+.51*k,.214*k,.319*k,.117*k,frost,56)
      }
      p(drum,metal,u,4.113*k,v,.433*k,.16*k,.433*k,gold,72)
      p(kit.garnet,m.glow,u,4.171*k,v,.224*k,.431*k,.224*k,clock?frost:garnet,74)
      return
    }
    p(tank,metal,u,.33*k,v,1.13*k,2.738*k,1.13*k,wine,161)
    for(const h of [.593,.823,1.64,2.61,2.84])p(drum,metal,u,h*k,v,1.183*k,.087*k,1.183*k,brass,104)
    p(drum,m.edge,u,3.094*k,v,1.154*k,.227*k,1.154*k,ivory,131)
    p(disc,m.tide,u,3.218*k,v,.985*k,.985*k,1,blood,94,0,-quarter)
    p(curb,metal,u,3.232*k,v,1.037*k,1.02*k,1,gold,73,0,-quarter)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      p(cube,metal,u+1.111*k*sin(a),1.732*k,v+1.111*k*cos(a),.066*k,2.921*k,.093*k,bronze,53,a)
    }
    p(drum,metal,u,1.186*k,v+1.193*k,.254*k,.323*k,.254*k,gold,73,0,quarter)
    p(kit.star,m.glow,u,1.198*k,v+1.361*k,.17*k,.173*k,.069*k,garnet,61)
  }
  for(const [id,u,v,k] of [[319,3.8,-3.8,1.429],[319,-3.8,-3.8,1.429],[368,0,3.8,1.267],
    [371,3.8,0,1.346],[371,-3.8,0,1.346],[377,0,3.8,.954],[381,0,0,1.234],
    [387,-7.6,3.8,1.724],[387,7.6,3.8,1.724],[413,0,0,1.296],
    [412,0,0,1.417],[425,0,3.8,1.508],[422,0,3.8,1.108]])cistern(hall(id),u,v,k,id)
  for(const [id,r] of [[320,quarter],[324,quarter],[363,0],[367,quarter],[378,quarter],[411,quarter],
    [421,quarter],[424,quarter],[430,quarter],[433,quarter]]){
    const q=layout.zones.get(id),p=hall(id,r)
    const w=(r?q.w:q.d)*3.8,d=(r?q.d:q.w)*3.8
    for(const s of sides){
      p(cube,metal,s*(w-.816),.022,0,.092,.043,d*2-.97,gold,162)
      for(let i=-d+7.6;i<d-1;i+=15.2){
        const u=s*(w-.435)
        p(kit.plinth,m.edge,u,0,i,.377,1.476,.395,slate,115)
        const portal=(id===424||id===433)&&(i<8-d||i+15.2>=d-1)
        if(portal){
          pillar(p,u,i,.382,3.036,1.467)
          if(s>0)vault(p,0,4.487,i,u,4.164,.81)
          steeple(p,u,4.485,i,.554,3.681,wine)
          cage(p,u,2.108,i+.491,.68,id===433?frost:ember)
        }else if(i<0||id===424)cage(p,u,1.464,i,.773,id===433?frost:ember)
        else steeple(p,u,1.478,i,.36,1.695,wine)
        p.foot(u,i,.394,.417,portal?8.166:3.184)
        p(kit.counterfort,m.edge,s*(w-.124),-6.614,i,.471,6.614,1.733,ash,228,s*quarter)
        p(kit.abacus,metal,u,-1.131,i,.793,.436,.796,bronze,141)
      }
    }
  }
  const winch=hall(384)
  for(const s of sides){
    pillar(winch,s*3.8,3.8,.72,9.843)
    winch(kit.ratchet,m.turn,3.8*s,6.511,4.39,6.34,6.34,3.63,bronze,154)
    winch(drum,metal,3.8*s,6.511,4.6,1.908,.267,1.908,iron,127,0,quarter)
    winch(kit.dialRim,metal,3.8*s,6.511,4.82,1.782,1.782,.473,gold,122)
    winch(kit.star,m.glow,3.8*s,6.511,4.888,1.24,1.637,.341,garnet,91)
    steeple(winch,s*3.8,9.84,3.8,1.339,5.681,iron)
    chain(winch,s*2.118,6.946,4.661,3.612,.872)
    cage(winch,s*2.118,2.151,4.661,.823)
  }
  winch(cube,m.edge,0,9.568,3.8,9.689,.692,.995,ivory,152)
  winch(kit.ratchet,m.turn,0,7.982,4.42,3.893,3.893,2.44,brass,124)

  // Cask lift court, overflow valves and a silver-canopied crossing.
  for(const [id,yaw,width,depth,height] of [[369,0,3.8,15.2,12.61],[379,0,3.8,15.2,14.118],
    [381,quarter,7.6,7.6,7.367],[387,0,15.2,11.4,14.291],[406,0,7.6,11.4,13.559],
    [412,0,7.6,15.2,12.174],[428,0,7.6,7.6,16.749]]){
    const p=hall(id,yaw)
    for(const x of [-width,width])for(const v of [-depth,depth]){
      pillar(p,x,v,.836,height)
      steeple(p,x,height,v,1.265,7.732,id===387?wine:slate)
      p(kit.volute,m.edge,x,height-2.941,v+.468,2.312,2.64,.71,ash,108,x>0?PI:0)
      cage(p,x,height*.262,v+.856,.916)
    }
    for(const s of sides){
      p(cube,m.edge,0,height,s*depth,width*2+1.16,.467,.761,ash,247)
      p(cube,m.edge,s*width,height,0,.76,.467,depth*2+1.19,ash,247)
      p(cube,metal,s*width,height+.231,0,.224,.26,depth*2,brass,197)
      p(kit.archivolt,m.edge,0,height*.45,s*depth,width,height*.553,.569,ivory,241)
      p(kit.archivolt,m.edge,s*width,height*.45,0,depth,height*.553,.47,ivory,244,quarter)
      sign(p,0,height-.441,s*depth+.58,Math.min(1.787,width*.241))
    }
  }

  // Glazed side fins on the belvedere. Leave the middle aperture open
  // at the azimuth of the real clock tower on the avenue.
  const loggia=front(334.4,35.84,-376.2)
  for(const s of sides){
    const x=s*9.61
    pillar(loggia,x,0,1.138,16.772)
    steeple(loggia,x,16.67,0,1.748,9.373,slate)
    loggia(cube,m.stone,x,6.259,0,3.441,12.462,.87,ash,168)
    loggia.foot(x,0,1.724,.572,12.67)
    lancet(loggia,x,1.762,.618,1.128,8.471)
    for(const dx of [-1,1])loggia(kit.clusteredPier,m.edge,x+dx*1.568,0,.396,.266,14.312,.269,ivory,132)
    loggia(kit.flyer,m.edge,x,9.612,0,5.212,5.486,.819,ivory,162,s>0?0:PI)
    cage(loggia,s*6.41,1.18,.24,.887)
    loggia.foot(s*6.41,.24,.361,.358,2.603)
    loggia(kit.volute,m.edge,s*6.921,2.198,0,2.98,3.361,.68,ivory,116,s>0?0:PI)
  }
  for(const r of [4.83,5.213])loggia(curb,metal,0,.029,7.6,r,r,1,brass,97,0,-quarter)
  for(let i=0;i<24;i++){
    const a=i*tau/24
    loggia(cube,metal,5.781*sin(a),.031,7.6+5.781*cos(a),i%3?.074:.19,.044,i%3?.58:1.341,gold,83,a)
  }
  loggia(kit.star,metal,0,.021,7.6,2.121,3.224,.191,gold,103,0,-quarter)
}

// The private gallery is entered off axis. Its carved wings sit
// across the approach; the broken seat is in the west recess of room 43.
function crimsonCourt({kit,m,front,hall,cube,drum,disc,hoop,turret,curtain,gem,
  pillar,steeple,cage,chain,pendant,lancet,vault}){
  const metal=m.bronze,rose=new T.Color(1.021,.037,.097),ruby=new T.Color(2.43,.28,.341)
  const facet=grid(2,9,(u,v)=>[(u-.5)*sin(v*PI)**.734,v,.33*sin(PI*v)*sin(PI*u)])
  const circlet=new T.RingGeometry(.971,1,64)
  const ceiling=rings([[0,1],[.065,1.06],[.19,.87],[.334,.657],[.62,.483],[.764,.26],[1,.012]],12,12)
  const swag=grid(22,6,(u,v)=>[u-.5,v-sin(PI*u)*.762,.49*sin(PI*u)+.217*sin(u*PI*14)])
  function wings(p,x,h,z,w,d){
    for(const s of sides){
      p(s>0?kit.batWing:kit.leftBatWing,metal,x,h,z,w,w*.993,d,wine,134)
      p(s>0?kit.batHem:kit.leftBatHem,metal,x,h,z+.038,w,w*.993,d,gold,118)
      const fan=[[.312,.321],[.871,.21],[.994,-.241],[.762,-.571],[.458,-.764],[.144,-.812]]
      for(const [a,b] of fan)p(cube,metal,x+.548*w*s*a,h+.548*w*b,z+.088*d+.042,
        .019*w,.903*w*Math.hypot(a,b),.085*d,brass,83,0,0,-Math.atan2(s*a,b))
    }
    p(kit.garnet,m.glow,x,h-.631*w,z+.122*d,.099*w,.879*w,.147*d,rose,155)
  }
  function mirror(p,x,y,z,r){
    p(disc,m.plain,x,y,z,r,r,1,black,496)
    p(disc,m.ruby,x,y,z+.026,.947*r,.947*r,1,red,287)
    for(const q of [.872,.936,1.002])p(hoop,metal,x,y,z+.062,r*q,r*q,r*.617,q===.936?bronze:gold,284)
    for(let i=0;i<24;i++){
      const a=tau*i/24
      p(facet,i%2?m.ruby:metal,x+.358*r*sin(a),y+.358*r*cos(a),z+.113,.166*r,.523*r,.126*r,
        i%2?glass:brass,223,0,0,-a)
      if(i%2){
        p(hoop,metal,x+.62*r*sin(a),y+.62*r*cos(a),z+.142,.118*r,.254*r,.32*r,gold,161,0,0,-a)
        p(kit.thorn,metal,x+.377*r*sin(a),y+.377*r*cos(a),z+.175,.038*r,.317*r,.137*r,gold,187,0,0,-a)
      }else p(kit.star,m.glow,x+.606*r*sin(a),y+.606*r*cos(a),z+.162,.018*r,.094*r,.034*r,ruby,104,0,0,-a)
      p(kit.star,metal,x+r*1.087*sin(a),y+r*1.087*cos(a),z+.047,.051*r,i%2?.104*r:.21*r,
        .182*r,gold,157,0,0,-a)
      if(i%2)p(disc,m.glow,x+.803*r*sin(a),y+.803*r*cos(a),z+.131,.029*r,.029*r,1,ember,168)
    }
    p(disc,m.ruby,x,y,z+.134,.396*r,.396*r,1,glass,512)
    p(kit.moon,metal,x,y,z+.179,.361*r,.366*r,.216,gold,231,0,0,.861)
    p(disc,m.plain,x,y+.109*r,z+.161,.293*r,.293*r,1,black,343)
    p(circlet,metal,x,y,z+.173,.412*r,.412*r,1,gold,292)
    p(kit.star,m.glow,x,y+.112*r,z+.225,.108*r,.204*r,.114*r,ruby,182)
  }
  function silks(p,x,y,z,w,h){
    p(curtain,m.cloth,x,y-h,z,w,h,w*.109,0xe39eab,151)
    p(cube,metal,x,y,z,w*1.457,.083*w,.088*w,gold,137)
    p(cube,metal,x,y-.66*h,z,w*.924,.057*w,.229*w,brass,63)
    for(const s of sides)p(kit.jewel,metal,x+s*w*.704,y,z,.146*w,.095*w,.151*w,gold,93)
  }
  function coronet(p,x,t,z,k){
    p(turret,metal,x,t+.069*k,z,1.034*k,.137*k,1.034*k,bronze,167)
    p(turret,metal,x,t+.146*k,z,1.118*k,.036*k,1.118*k,gold,165)
    for(let i=0;i<8;i++){
      const a=i*PI/4,u=x+.986*k*sin(a),v=z+.986*k*cos(a)
      p(kit.thorn,metal,u,t+.123*k,v,.38*k,k*(i%2?.514:.832),.046*k,gold,149,a)
      p(kit.garnet,m.glow,u,t+.167*k,v,.041*k,.192*k,.092*k,rose,144,a)
    }
  }
  // A ruby screen set high on the private chapel. The offset doorway at
  // X = 486.4 stays at street level, flanked by the existing room walls.
  const palace=front(494,31.36,-285)
  palace(cube,m.stone,0,36.374,-6.8,24.232,42.481,14.749,ash,723)
  palace(cube,m.stone,0,34.299,-25.614,8.964,38.527,23.171,ash,672)
  palace(cube,m.edge,0,15.68,-7.34,25.243,1.272,16.821,ivory,395)
  palace(cube,m.edge,0,57.668,-6.86,25.389,1.048,16.122,ivory,524)
  palace(cube,metal,0,56.851,-6.692,25.196,.378,15.695,brass,415)
  palace(kit.ogive,m.plain,0,17.543,.671,9.22,37.887,.322,iron,565)
  palace(kit.archivolt,m.edge,0,17.34,1.179,9.254,38.351,.92,ivory,591)
  palace(kit.giltRib,metal,0,17.34,1.246,9.377,38.431,.201,gold,447)
  mirror(palace,0,36.881,1.307,7.234)
  for(const s of sides){
    const u=11.551*s
    palace(turret,m.stone,u,30.093,-1.912,2.674,59.91,2.674,ash,697)
    palace.foot(u,-1.912,2.986,2.986,59.92)
    for(const h of [1.185,14.568,16.798,41.001,49.518,59.716])
      palace(turret,m.edge,u,h,-1.912,2.986,.629,2.986,ivory,406)
    for(const h of [19.861,44.691])lancet(palace,u,h,.782,1.116,h<20?13.444:11.688,true,492)
    steeple(palace,u,59.54,-1.912,3.054,21.397,iron)
    palace(kit.clusteredPier,m.edge,s*8.424,15.624,1.113,.761,41.992,.738,ash,348)
    palace(kit.pinnacle,m.edge,s*8.424,57.782,1.113,1.241,10.737,1.241,ivory,387)
    silks(palace,s*7.958,34.361,2.029,2.737,15.893)
    for(const v of [-17.644,-27.898]){
      palace(kit.clusteredPier,m.edge,s*4.056,14.976,v,.885,38.457,.89,ivory,392)
      palace(kit.pinnacle,m.edge,s*4.056,53.368,v,1.514,15.457,1.514,slate,428)
    }
    const wall=front(494+s*4.539,31.36,-311.6,s*quarter)
    for(const u of [-7.6,0,7.6])lancet(wall,u,21.695,.112,2.221,23.919,true,445)
  }
  palace(ceiling,m.edge,0,58.023,-6.83,13.226,18.401,9.197,wine,668)
  coronet(palace,0,65.617,-6.83,9.115)
  steeple(palace,0,73.118,-6.83,3.75,23.615,iron)
  for(let j=-2;j<=2;j++)lancet(palace,j*2.588,18.52,.956,.993,8.412,j%2===0,328)
  wings(palace,0,28.672,1.493,6.124,3.03)
  for(const s of sides){
    const v=3.801*s
    if(s===1)palace(cube,m.edge,0,10.173,1.306,9.113,.622,2.194,ash,117)
    pillar(palace,v,1.849,.828,10.174)
    cage(palace,v,4.316,2.739,1.094)
    silks(palace,v,9.938,2.697,1.517,6.288)
    palace(kit.thorn,metal,v,9.629,2.563,2.878,4.517,.373,gold,113,s>0?0:PI)
  }
  palace(kit.crownMark,metal,0,9.772,2.464,2.424,2.864,.456,gold,141)
  palace(kit.batWing,metal,0,7.138,2.223,3.163,2.959,1.628,wine,143)
  palace(kit.leftBatWing,metal,0,7.138,2.223,3.163,2.959,1.628,wine,143)
  pendant(palace,0,7.546,2.397,1.884)
  palace(cube,m.carpet,-7.6,.028,7.401,2.414,.046,14.713,red,98)
  for(const s of sides)palace(cube,metal,-7.6+s*1.239,.033,7.388,.073,.046,14.697,gold,92)

  // Across the arched gallery, a splintered throne faces the rising moon.
  const seat=front(490.2,31.36,-307.8,quarter)
  seat.foot(0,1.365,2.222,.978,4.783)
  for(const [h,w,d] of [[0,4.332,1.879],[.146,3.862,1.704],[.289,3.409,1.498]]){
    seat(kit.slab,m.edge,0,h+.072,.425+d/2,w,.148,d,ivory,82)
    seat(cube,metal,0,h+.117,.439+d,w,.037,.062,gold,79)
  }
  // A short dais leaves the boss lane clear. Velvet is modelled as
  // buttoned cushions under the split finials of the stone back.
  seat(kit.reredos,m.edge,0,.415,.784,1.481,1.173,.537,iron,99)
  seat(kit.reredos,m.plain,0,.438,.845,1.068,.964,.513,red,91)
  const upholstery=grid(28,48,(u,v)=>{
    const x=u*4+v*6,y=u*4-v*6
    const d=.071*(1-Math.pow(.5+.5*cos(tau*x)*cos(tau*y),2))+.052*sin(PI*u)
    return [(u-.5)*1.379,(2.223-.157*Math.abs(2*u-1))*v,d]
  })
  seat(upholstery,m.plain,0,.901,.922,1,1,1,0x781734,49)
  for(let i=-2;i<=2;i++)for(let j=0;j<6;j++){
    const u=i*.232,v=.182+(j+.5*(i&1))*.347
    seat(drum,metal,u,.91+v,1.048,.032,.065,.032,gold,31,0,quarter)
  }
  seat(kit.slab,metal,0,.795,1.429,1.791,.136,.941,brass,74)
  seat(kit.slab,m.plain,0,.892,1.421,1.532,.172,.898,0x781734,72)
  seat(kit.slab,m.plain,0,.543,1.296,1.379,.227,.766,red,58)
  for(const s of sides){
    for(const v of [1.084,1.773]){
      seat(kit.clusteredPier,metal,s*.824,.414,v,.092,.893,.089,brass,77)
      seat(kit.abacus,metal,s*.825,.714,v,.126,.078,.126,gold,69)
      seat(kit.garnet,m.glow,s*.824,1.282,v,.109,.28,.119,rose,82)
    }
    seat(cube,metal,s*.824,1.251,1.424,.196,.127,.879,gold,74)
    seat(kit.thorn,metal,s*.792,1.153,1.598,.498,1.171,.128,brass,72,s===1?0:PI)
    seat(kit.clusteredPier,metal,s*.984,.447,1.016,.119,2.863,.126,brass,83)
    seat(kit.pinnacle,metal,s*.99,3.289,1.016,.192,s===1?1.173:.539,.176,gold,77)
    for(const v of [1.188,1.708]){
      const u=s*(v>1.5?1.617:1.962)
      seat(kit.altar,m.edge,u,.103,v,.341,.587,.327,ash,59)
      cage(seat,u,.767,v,.474)
    }
    for(const u of [3.636,6.733])pillar(seat,s*u,1.084,.677,12.266)
    silks(seat,5.114*s,11.011,1.32,2.143,7.264)
    for(let i=0;i<6;i++){
      const a=(i+1)*.263,k=(5-i)*.145+.39
      seat(kit.slab,m.stone,s*(.921+k*.389),.461+i*.026,1.788,.248,.147,.116,
        i%2?ivory:ash,42,a*2,.11*i,s*a)
    }
  }
  seat(kit.lancetHood,metal,0,2.743,1.131,1.043,1.282,.188,gold,85)
  seat(kit.crownMark,metal,0,3.162,1.302,.54,.417,.125,gold,82)
  seat(gem,m.glow,0,2.829,1.339,.214,.357,.197,ruby,89)
  seat(kit.batWing,metal,0,4.116,1.119,2.469,1.837,.901,wine,85)
  seat(kit.leftBatWing,metal,0,4.116,1.119,2.469,1.837,.901,wine,85)
  seat(kit.batHem,metal,0,4.116,1.194,2.469,1.837,.901,gold,81)
  seat(kit.leftBatHem,metal,0,4.116,1.194,2.469,1.837,.901,gold,81)
  seat(kit.ogive,m.plain,0,6.04,.756,4.336,8.909,.172,black,99)
  seat(kit.archivolt,m.edge,0,6.013,.911,4.403,8.837,.335,ash,129)
  mirror(seat,0,10.623,.968,2.961)
  wings(seat,0,8.064,1.113,5.832,3.247)
  for(const s of sides){
    seat(cube,m.edge,s*2.961,2.319,1.048,.269,4.563,.401,ash,94)
    seat(kit.grilleSpike,metal,s*2.952,4.311,1.076,2.096,2.627,2.096,brass,83)
    seat.foot(s*2.954,1.056,.248,.231,5.67)
  }
  const ante=hall(33)
  ante(cube,m.carpet,0,.021,0,2.359,.037,15.18,red,97)
  for(const s of sides){
    ante(cube,metal,s*1.213,.027,0,.076,.037,15.179,gold,82)
    for(const v of [-5.991,5.991]){
      pillar(ante,3.8*s,v,.716,12.342)
      chain(ante,3.8*s,11.539,v+.753,6.671,1.09)
      cage(ante,3.8*s,3.303,v+.753,1.084)
    }
  }
  ante(swag,m.cloth,0,13.344,-5.991,8.18,1.607,.464,0xe18b9a,87)
  ante(kit.archivolt,m.edge,0,9.144,-5.991,3.805,5.448,.463,ivory,111)
  ante(disc,m.seal,0,.053,0,2.126,2.126,1,ivory,79,0,-quarter)
  const recess=front(494,31.36,-330.6)
  recess(kit.ogive,m.plain,0,.338,.764,3.29,14.43,.197,black,102)
  recess(kit.archivolt,m.edge,0,.327,.899,3.253,14.181,.369,ash,111)
  recess(kit.giltRib,metal,0,.328,.937,3.187,14.238,.107,brass,82)
  recess.foot(0,.65,3.27,.342,12)
  mirror(recess,0,5.927,1.051,2.618)
  wings(recess,0,10.668,1.051,3.106,1.616)
  for(const s of sides){
    pillar(recess,s*2.942,1.338,.444,8.432)
    steeple(recess,s*2.942,8.358,1.338,.667,4.331,wine)
    cage(recess,s*2.942,1.082,1.919,.811)
    recess.foot(s*2.942,1.901,.411,.407,2.61)
    silks(recess,s*3.116,10.977,1.483,1.026,7.526)
  }
  recess(kit.altar,m.edge,0,0,1.641,2.627,.967,.926,ash,87)
  recess.foot(0,1.636,2.173,.811,2.433)
  recess(cube,metal,0,1.12,1.65,4.269,.064,1.563,brass,76)
  for(let j=-3;j<=3;j++){
    const x=j*.51,h=.737+.334*cos(j*1.658)
    recess(drum,m.plain,x,1.156+h*.5,1.94,.126,h,.126,ivory,66)
    recess(gem,m.flame,x,1.203+h,1.941,.128,.186,.137,ember,86)
    recess(drum,metal,x,1.263,1.942,.179,.221,.181,brass,76)
  }
  recess.light(0,1.983,1.771)
  // Leave the court floor clear for its inlaid peony.
  for(const id of [44,51,404,432]){
    const p=hall(id)
    const z=id===44||id===51?-6.739:-14.364
    for(const s of sides){
      chain(p,2.226*s,8.433,z+.389,3.715)
      cage(p,2.226*s,3.493,z+.389,.856)
    }
    if(id===44){
      mirror(p,0,4.423,z,2.602)
      p.foot(0,z,3.13,.176,7.93)
    }else{
      wings(p,0,6.584,z,2.539,1.231)
      pendant(p,0,5.203,z,1.104)
    }
  }
  silkYard()
  function silkYard(){
    const shell=hall(392)
    for(const s of sides){
      const x=s*10.951
      for(const z of [-11.4,11.4]){
        pillar(shell,x,z,1.178,18.537)
        steeple(shell,x,18.479,z,2.136,11.652,iron)
        silks(shell,x,18.446,z+.925,2.922,12.953)
        cage(shell,x,3.548,z+.956,1.594)
      }
      shell(cube,m.edge,x,18.596,0,1.146,.543,23.176,ash,269)
      shell(kit.archivolt,m.edge,x,7.619,0,11.389,11.01,1.051,ivory,284,quarter)
      shell(kit.giltRib,metal,x-s*.071,7.612,0,11.393,11.011,.352,gold,197,quarter)
      shell(swag,m.cloth,x,16.913,0,22.837,2.799,.551,0xda8992,160,quarter)
    }
    shell(disc,m.seal,0,.018,0,4.649,4.649,1,ivory,88,0,-quarter)
    shell(circlet,metal,0,.038,0,4.869,4.869,1,brass,98,0,-quarter)
    const cross=hall(393)
    for(const s of sides){
      pillar(cross,s*15.2,3.8,.854,9.76)
      steeple(cross,s*15.2,9.677,3.8,1.674,7.553)
      cage(cross,s*15.2,1.877,4.691,.959)
    }
    cross(cube,metal,0,.02,0,44.474,.03,.103,gold,78)
    for(const [id,width,spacing] of [[389,7.6,11.4],[390,7.232,11.4],[394,7.224,15.2],[395,7.6,15.2],
      [397,7.163,3.8],[405,3.411,11.4],[426,7.6,11.4],[427,3.8,3.8],[431,3.8,15.2],[436,3.8,3.8]]){
      const turn=[390,394,397,405].includes(id)
      const p=hall(id,turn?quarter:0),h=id===395||id===431?14.667:8.837
      for(const s of sides){
        const u=s*width
        for(const v of [-spacing,spacing]){
          pillar(p,u,v,.474,h)
          steeple(p,u,h,v,.734,4.781,wine)
          pendant(p,u,h-1.084,v+.338,.966)
        }
        p(swag,m.cloth,u,h-2.137,0,spacing*2,1.958,.823,0xdfa1ba,197,quarter)
        p(cube,metal,u,h+.038,0,.236,.249,spacing*2+.738,gold,207)
        p(cube,metal,u,h-2.166,0,.092,.169,spacing*2+.186,brass,136)
        chain(p,u,h,.286,h-4.118)
        cage(p,u,2.937,.286,.849)
        if(id===436)for(let i=-6;i<=6;i++){
          if(!i)continue
          const z=.514*i,len=1.061+.743*cos(i*1.184)
          p(drum,metal,u,h-2.169-len*.5,z,.014,len,.014,gold,42)
          for(let j=0;j<4;j++)p(gem,metal,u,h-2.223-len*j/4,z,.148,.101,.148,j%2?ivory:brass,37)
          p(kit.garnet,metal,u,h-2.614-len,z,.102,.453,.084,i%3?ivory:wine,41)
        }
        p(cube,metal,u*.773,.019,0,.066,.032,spacing*2+.154,gold,82)
      }
      if(id===405||id===427)for(const v of [-spacing,spacing])vault(p,0,4.566,v,width,4.251,.97)
    }
    // A standing loom, four full-height bobbins and skeins of unfinished
    // tapestry. The dyed cloth can be seen from both street levels.
    for(const [id,axis,width,depth] of [[398,0,3.8,15.2],[400,0,3.8,7.6],[402,0,0,0]]){
      const p=hall(id,axis)
      for(const x of new Set([-width,width]))for(const z of new Set([-depth,depth])){
        p(kit.plinth,m.edge,x,0,z,1.118,.391,1.148,ash,121)
        p(drum,metal,x,3.161,z,.273,5.889,.273,bronze,144)
        for(const h of [.511,2.815,4.769])p(drum,metal,x,h,z,1.129,.139,1.129,gold,91)
        p(drum,m.plain,x,1.629,z,.867,2.282,.867,wine,111)
        p(drum,m.plain,x,3.791,z,.752,1.827,.752,red,111)
        p(kit.pinnacle,metal,x,5.856,z,.731,2.558,.716,brass,105)
        for(let j=0;j<14;j++)p(hoop,m.plain,x,.711+.276*j,z,j<8?.877:.746,j<8?.877:.746,.874,
          j%3===0?0xd79969:0xbb5278,37,0,quarter+.067*cos(j))
        p.foot(x,z,1.166,1.162,8.191)
      }
      if(!width)continue
      // The crosswalk over the dye house bears on the tops of the looms.
      if(id===400)for(const s of sides)vault(hall(id,quarter),0,4.653,s*width,depth,3.467,.768)
      for(const s of sides){
        p(cube,m.edge,s*width,5.501,0,.348,.492,depth*2+.831,bronze,133)
        p(cube,m.edge,0,5.522,s*depth,width*2+.723,.503,.432,bronze,133)
        for(let i=0;i<7;i++)p(cube,metal,s*width,2.496+i*.452,0,.026,.029,depth*2,gold,66)
      }
    }
    const garden=hall(396)
    for(const s of sides)for(const v of [-7.6,7.6]){
      const u=7.6*s
      garden(kit.altar,m.edge,u,0,v,1.655,1.087,1.655,ash,107)
      garden(kit.basin,metal,u,1.219,v,1.312,1.091,1.312,brass,114)
      garden.foot(u,v,1.538,1.547,2.248)
      for(let i=0;i<9;i++){
        const a=i*tau/9
        garden(facet,m.plain,u+.452*sin(a),1.951,v+.452*cos(a),.431,1.216,.081,i%2?wine:red,71,a,.351)
        garden(gem,m.falling,u+1.23*sin(a),2.051,v+1.59*cos(a),.192,.152,.177,i%2?red:0xfdbaca,89,a)
      }
    }
    // Four garlands and suspended crowns follow the existing flower-court piers.
    for(const a of [0,quarter,PI,-quarter]){
      const q=hall(428,a)
      q(cube,metal,0,11.968,-7.6,15.46,.163,.207,brass,103)
      for(const s of sides){
        q(swag,m.cloth,3.8*s,10.671,-7.6,7.606,1.261,.498,0xe2aab6,102)
        silks(q,7.6*s,11.873,-6.867,1.354,5.97)
      }
      chain(q,0,12.042,-7.6,4.373)
      coronet(q,0,7.587,-7.6,1.032)
      pendant(q,0,7.565,-7.6,1.477)
    }
    const balcony=hall(434)
    for(const u of [-11.4,11.4])for(const v of [-11.4,11.4]){
      pillar(balcony,u,v,1.151,17.154)
      steeple(balcony,u,17.14,v,1.529,10.116,wine)
      silks(balcony,u,15.182,v+.951,2.448,10.782)
      pendant(balcony,u,3.814,v+.972,1.099)
    }
    for(const s of sides){
      balcony(kit.archivolt,m.edge,0,6.616,11.4*s,11.4,10.471,.877,ivory,313)
      balcony(kit.archivolt,m.edge,11.4*s,6.616,0,11.4,10.471,.877,ivory,313,quarter)
      balcony(cube,m.edge,0,17.013,11.4*s,23.1,.731,1.197,ash,287)
      balcony(cube,m.edge,11.4*s,17.013,0,1.197,.731,23.1,ash,287)
      for(const u of [-5,0,5]){
        const l=u?6.67:9.2
        chain(balcony,u,16.994,11.4*s,l,1.46)
        pendant(balcony,u,16.994-l,11.4*s,2.44)
      }
    }
    // The canopy carries a suspended lunar crown open to the four winds.
    for(const r of [2.261,3.494])balcony(hoop,metal,0,9.582,0,r,r,3.34,brass,124,0,quarter)
    for(let j=0;j<12;j++){
      const a=tau*j/12,u=3.491*sin(a),v=3.491*cos(a)
      balcony(cube,metal,2.903*sin(a),9.611,2.903*cos(a),.113,.134,1.49,gold,96,a)
      if(j%3===0)chain(balcony,u,16.953,v,7.449,1.387)
      balcony(kit.thorn,metal,u,9.589,v,.846,1.991,.13,gold,115,a)
      pendant(balcony,u,9.626,v,j%3===0?1.761:1.014)
    }
    chain(balcony,0,16.946,0,7.821,1.344)
    balcony(kit.moon,metal,0,7.276,0,2.543,2.496,3.189,gold,151,quarter,0,.791)
    balcony(kit.star,m.glow,0,7.953,0,.612,1.079,.442,frost,128,quarter)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      balcony(cube,m.edge,5.731*sin(a),16.663,5.731*cos(a),.669,.57,11.791,ivory,93,a)
      balcony(cube,metal,5.731*sin(a),16.348,5.731*cos(a),.137,.092,11.79,brass,92,a)
    }
    for(const r of [3.492,7.725])balcony(hoop,metal,0,16.389,0,r,r,7.176,gold,93,0,quarter)
    balcony(cube,m.edge,0,17.228,0,23.776,.577,23.776,ash,376)
    balcony(ceiling,m.edge,0,17.287,0,11.702,17.713,11.702,slate,582)
    coronet(balcony,0,19.916,0,12.491)
    steeple(balcony,0,32.637,0,2.714,17.715)
    for(const r of [3.544,5.917])balcony(circlet,metal,0,.029,0,r,r,1,gold,93,0,-quarter)
    balcony(disc,m.seal,0,.014,0,3.525,3.525,1,ivory,91,0,-quarter)
    for(let i=0;i<16;i++){
      const a=i*tau/16
      balcony(kit.star,metal,4.652*sin(a),.024,4.652*cos(a),.354,.899,.248,gold,69,a,-quarter)
    }
  }
}

// The seven stepping bays share a water level and a pair of flood grilles.
// When empty, the recessed gold lips of the two spillways give a way back.
function sluice({scene,layout,kit,m,hall,cube,drum,sign,cage,pillar,vault,chain,steeple}){
  const a=layout.zones.get(414),{x,z,h}=a.cells[3],p=hall(414,quarter)
  const metal=m.bronze
  for(const s of sides){
    p.foot(s*3.51,0,.375,26.59,1.69)
    for(let j=-3;j<=3;j++){
      const v=j*7.6
      p(cube,m.edge,s*3.51,.63,v,.44,1.28,7.59,slate,212)
      p(cube,metal,s*3.46,1.29,v,.53,.127,7.595,brass,170)
      p(cube,m.stone,s*3.54,-2.68,v,.644,5.34,7.595,ash,219)
      p(cube,metal,s*3.48,-.325,v,.739,.199,7.591,gold,126)
      p(cube,m.edge,s*1.504,.016,v,.456,.032,7.595,wine,83)
      for(const q of [-1,1])p(cube,metal,s*1.504+q*.221,.021,v,.064,.039,7.59,gold,83)
      for(let j=-4;j<=4;j++)p(cube,m.plain,s*1.504,.038,v+j*.832,.231,.016,.318,black,56)
      p(kit.star,metal,s*2.56,.024,v,.413,1.081,.363,brass,69,0,-quarter)
    }
    for(let j=-4;j<=3;j++){
      const v=(j+.5)*7.6
      p(kit.plinth,m.edge,s*3.51,0,v,.328,1.62,.38,ash,188)
      if(j%2)cage(p,s*3.55,1.517,v,.858)
    }
  }
  for(const v of [-26.6,26.6]){
    for(const s of sides){
      pillar(p,s*3.81,v,1.042,5.4)
      steeple(p,s*3.81,5.32,v,1.259,5.709,iron)
      p(kit.ratchet,metal,s*3.81,3.079,v,3.124,3.124,15.99,brass,68)
      for(const r of [-1,1]){
        p(drum,metal,s*3.81,3.079,v+r*.972,.741,.128,.741,wine,85,0,quarter)
        p(kit.dialRim,metal,s*3.81,3.079,v+r*1.052,.707,.707,.44,gold,84)
        p(kit.star,m.glow,s*3.81,3.079,v+r*1.087,.541,.51,.116,garnet,88)
      }
      chain(p,s*2.358,5.595,v,2.439)
      cage(p,s*2.358,2.021,v,.788)
    }
    p(cube,m.stone,0,5.375,v,7.81,.916,1.622,slate,232)
    p(cube,metal,0,5.081,v,8.082,.121,1.69,gold,105)
    vault(p,0,5.551,v,3.81,4.429,.86)
    for(const r of [-1,1])sign(r===1?p:hall(414,-quarter),0,5.643,r*v+.987,1.189)
  }
  // Spill ports are sunk into the basin sides, so the floor remains clear.
  for(const s of sides){
    const v=11.4*s
    p(drum,metal,s*4.62,3.24,v,.714,6.862,.714,bronze,163)
    p(drum,metal,s*4.085,6.459,v,.679,2.433,.679,bronze,130,0,0,quarter)
    p(drum,metal,s*2.952,5.91,v,.679,1.664,.679,brass,143)
    for(const y of [3.43,6.91])p(drum,metal,s*4.62,y,v,.925,.248,.925,gold,145)
    p(drum,metal,s*2.952,5.171,v,.864,.274,.864,gold,103)
    p(drum,m.plain,s*2.952,5.018,v,.592,.047,.592,black,105)
    p(kit.clusteredPier,m.edge,s*4.62,-8.43,v,1.1,8.62,1.1,ash,276)
    p(kit.abacus,m.edge,s*4.62,-1.011,v,1.271,.964,1.271,ivory,196)
    p(kit.flyer,m.edge,s*4.62,-7.762,v+.53,2.976,7.747,1.088,ash,234,s===1?PI:0)
  }
  // Once the grilles drop, the inlaid ruby points along the dry channel.
  for(const s of sides){
    for(const j of sides){
      p(cube,metal,s*.511,.028,j*2.877,.058,.008,5.837,gold,61,-s*j*.176)
      p(kit.star,metal,s*.969,.036,j*.177,.26,.413,.049,gold,66,0,-quarter)
    }
    p(cube,metal,0,.028,s*15.964,.041,.008,20.741,gold,65)
    for(const d of [7.6,15.2,22.8])p(kit.star,metal,0,.04,s*d,.301,.883,.042,gold,65,0,-quarter)
  }
  p(kit.garnet,metal,0,.048,0,.951,2.88,.096,wine,58,0,-quarter)
  const water=moving(scene,cube,m.tide,blood,'blood race')
  const falls=moving(scene,join(sides.map(s=>drum.clone().scale(.401,1,.401).translate(s*11.4,0,-s*2.952))),
    m.tide,blood,'drains')
  const teeth=[]
  for(const s of sides){
    const u=s*26.596
    for(let i=-6;i<=6;i++){
      teeth.push(cube.clone().scale(.125,1.797,.093).translate(u,.85,i*.47))
      teeth.push(kit.grilleSpike.clone().scale(1.29,1.216,1.29).translate(u,1.546,i*.47))
    }
    for(const y of [.61,1.482])teeth.push(cube.clone().scale(.151,.178,6.765).translate(u,y,0))
  }
  const rails=moving(scene,join(teeth),metal,brass,'drain grilles')
  const matrix=new T.Matrix4()
  let previous=-1
  function update(t,visible){
    if(t===previous&&water.visible===(visible&&t<.941))return
    previous=t
    water.visible=visible&&t<.941
    falls.visible=visible&&t<.661
    rails.visible=visible&&t<.989
    if(!visible)return
    const height=1.247-1.267*fade(t,.328,.943)
    if(water.visible)place(water,matrix.makeScale(53.071,height+.075,6.662).setPosition(x,h+(height-.075)/2,z))
    const length=5.036-height-4.13*fade(t,.543,.668)
    if(falls.visible&&length>0)place(falls,matrix.makeScale(1,length,1).setPosition(x,h+height+length/2,z))
    else falls.visible=false
    if(rails.visible)place(rails,matrix.makeTranslation(x,h-2.249*fade(t,.41,.987),z))
  }
  update(+layout.curtain.cup.open,true)
  return update
}
// A material batch is rigid with respect to the two trunnions. The castle
// shader consumes world transforms from instanceMatrix, not the object matrix.
export function moving(scene,g,mat,tint,name,count=1){
  const obj=new T.InstancedMesh(g,mat,count)
  obj.name='Outer Wall · '+name
  obj.layers.enable(2)
  const color=new T.Color(tint)
  for(let i=0;i<count;i++)obj.setColorAt(i,color)
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(obj)
  return obj
}
export function place(obj,matrix){
  obj.setMatrixAt(0,matrix)
  obj.instanceMatrix.needsUpdate=true
  obj.computeBoundingSphere()
}

function chalice({scene,layout,kit,m,drum,cube,disc,ring,gem,front,sign,cage,pillar,vault,chain,steeple}){
  const {x,z:control,h:y}=layout.curtain.cup.trigger,z=control-15.2,p=front(x,y,z),pivot=y+7.56
  const metal=m.bronze
  // Footings straddle the path into the clock balcony. The lower ring is
  // flush with the floor, so the player can inspect the cup from beneath.
  for(const s of sides){
    const u=s*6.26
    for(const v of [-3.8,3.8])pillar(p,u,v,.957,4.33)
    for(const a of [-1,1]){
      p(cube,metal,u,5.87,a*1.9,.73,4.912,.732,bronze,237,0,-a*.88)
      p(cube,metal,u+.376*s,5.87,a*1.9,.079,4.86,.294,gold,168,0,-a*.88)
      p(kit.volute,m.edge,u,5.621,a*2.01,2.149,2.52,.729,ivory,126,a*quarter)
      steeple(p,u,4.33,a*3.8,.944,2.473,iron)
    }
    p(drum,metal,u,7.56,0,1.22,1.034,1.22,iron,161,0,0,quarter)
    p(kit.ratchet,metal,s*6.806,7.56,0,3.1,3.1,1.74,brass,105,s*quarter)
    p(drum,metal,s*6.929,7.56,0,.867,.158,.867,wine,134,0,0,quarter)
    p(kit.dialRim,metal,s*7.08,7.56,0,.818,.818,.36,gold,88,s*quarter)
    p(kit.star,m.glow,s*7.084,7.56,0,.699,.776,.64,garnet,75,s*quarter)
    p(drum,metal,s*5.39,7.56,0,.369,3.81,.369,brass,222,0,0,quarter)
    for(const d of [3.94,4.41,5.71])p(drum,metal,s*d,7.56,0,.546,.176,.546,gold,98,0,0,quarter)
    // Bone-coloured, fluted piers carry a canopy. The centre remains open
    // behind the blood-red bowl for the distant bell tower to read through.
    pillar(p,11.4*s,-3.8,1.499,14.87)
    steeple(p,11.4*s,14.87,-3.8,2.23,9.69,iron)
    p(kit.flyer,m.edge,11.44*s,11.943,-3.8,5.566,11.41,.888,ash,389,s<0?PI:0)
    p(kit.flyerCap,metal,11.44*s,11.943,-3.8,5.566,11.41,.924,brass,272,s<0?PI:0)
    chain(p,10*s,14.86,-3.8,9.51,1.34)
    cage(p,10*s,3.54,-3.8,1.25)
    pillar(p,19*s,-3.8,1.018,26.85)
    steeple(p,19*s,26.85,-3.8,1.56,8.17,iron)
    for(const v of [3.8,11.4,26.6]){
      pillar(p,s*19,v,1.054,13.647)
      steeple(p,s*19,13.647,v,1.51,v===11.4?13.602:8.912,slate)
      sign(p,s*19,6.68,v+.919,1.92)
    }
    p(cube,m.edge,s*19,13.616,11.4,1.473,.882,31.62,ash,345)
    for(const v of [0,7.6,19])p(kit.archivolt,m.edge,s*19,8.59,v,v===19?7.6:3.8,5.04,1.139,ivory,256,quarter)
    for(const v of [3.8,19])p(cube,metal,s*19,13.98,v,.416,.37,15.2,gold,150)
  }
  for(const q of [4.26,4.395])p(ring,metal,0,.034,0,q,q,.444,gold,67,0,-quarter)
  vault(p,0,14.78,-3.8,11.4,12.864,1.53)
  p(kit.moon,metal,0,23.918,-3.763,2.241,2.241,2.12,gold,396,0,0,.875)
  p(kit.jewel,m.glow,0,23.92,-3.628,.418,1.155,.303,garnet,210)
  p(disc,m.plain,0,.013,0,4.233,4.233,1,black,72,0,-quarter)
  for(let i=-8;i<=8;i++){
    const w=2*Math.sqrt(4.16**2-(i*.5)**2)
    p(cube,metal,i*.5,.034,0,.084,.044,w,bronze,66)
    p(cube,metal,0,.029,i*.5,w,.028,.101,iron,54)
  }
  for(let j=0;j<24;j++){
    const a=j*tau/24
    p(kit.slab,m.edge,4.961*sin(a),.026,4.961*cos(a),1.25,.051,.911,j%2?ash:ivory,96,a)
    p(kit.star,metal,4.95*sin(a),.055,4.95*cos(a),.366,.373,.143,bronze,65,a,-quarter)
  }
  for(const s of sides){
    p(cube,metal,s*1.181,.03,8.677,.121,.045,6.728,gold,79)
    for(const v of [6.14,8.69,11.24])p(kit.star,m.glow,s*1.18,.059,v,.149,.448,.141,garnet,86,0,-quarter)
    for(const v of [11.4,19,26.6]){
      const u=s*3.8
      p(kit.plinth,m.edge,u,0,v,.568,.756,.568,ash,108)
      p.foot(u,v,.576,.576,2.15)
      cage(p,u,.719,v)
    }
  }
  // An off-centre crank leaves the interaction tile itself walkable.
  const crank=front(x+2.24,y,control-2.35,-.38)
  crank(kit.plinth,m.edge,0,0,0,.587,.32,.53,ivory)
  crank(kit.clusteredPier,metal,0,.244,0,.394,.947,.337,bronze)
  crank(kit.abacus,metal,0,.91,0,.56,.218,.41,brass)
  crank(kit.ratchet,metal,0,1.267,0,1.559,1.559,2.967,gold)
  crank(drum,metal,0,1.267,.226,.528,.175,.528,wine,80,0,quarter)
  crank(kit.dialRim,metal,0,1.267,.334,.477,.477,.466,gold)
  crank.foot(0,.124,.694,.704,2.127)
  for(const r of [1.621,1.811])p(ring,m.glow,0,.032,15.2,r,r,.33,ember,143,0,-quarter)

  const shells=[],rims=[],stones=[]
  const lathe=rows=>new T.LatheGeometry(rows.map(r=>new T.Vector2(...r)),36)
  const shell=(r,reverse)=>Array.from({length:14},(_,i)=>{
    const a=(reverse?13-i:i)*1.731/13
    return [sin(a)*r,-cos(a)*r]
  })
  shells.push(lathe([...shell(3.752,false),...shell(3.579,true)]))
  rims.push(lathe([[3.664,.283],[3.812,.316],[3.849,.48],[3.823,.694],[3.52,.696],[3.498,.581],[3.618,.358]]))
  rims.push(lathe([[.025,-4.843],[.312,-4.38],[.519,-4.277],[.623,-3.83],[1.161,-3.616],[1.271,-3.466],[.1,-3.523]]))
  const hoopCut=new T.TorusGeometry(3.765,.088,6,36).rotateX(quarter)
  rims.push(hoopCut.clone().translate(0,.035,0),hoopCut.clone().scale(.728,.728,.728).translate(0,-2.618,0))
  // Scallops travel over the spherical bowl with raised fleurons and
  // separate ruby pendants. All pieces rotate about a common horizontal pin.
  const lace=[]
  for(let i=0;i<12;i++){
    const a=i*tau/12
    for(const s of sides){
      const lines=[]
      for(let j=0;j<=10;j++){
        const t=j/10,b=.261+t*1.324,r=3.775*sin(b),phi=a+s*PI/12*(.245+.755*Math.sin(t*PI)**.86)
        lines.push([r*sin(phi),-3.775*cos(b),r*cos(phi)])
      }
      rims.push(tube(lines,.061,5,10))
    }
    rims.push(kit.star.clone().scale(.481,.662,.525).translate(0,-.31,3.801).rotateY(a))
    stones.push(gem.clone().scale(.471,.624,.43).rotateX(.345).translate(0,-1.11,3.677).rotateY(a))
    stones.push(kit.jewel.clone().scale(.19,.158,.262).translate(0,.491,3.806).rotateY(a))
    lace.push(tube([[.51,-3.777,.096],[1.751,-3.384,.38],[2.747,-2.628,.631],[3.087,-2.082,.75]],
      .119,5,6).rotateY(a))
  }
  for(const s of sides){
    const ear=[[2.83,-2.44],[4.049,-1.123],[5.584,1.077],[5.604,2.44],[4.657,3.124],[3.962,2.877],
      [3.851,2.25],[4.577,1.913],[4.864,2.41]]
    rims.push(tube(ear.map(([u,t])=>[s*u,t,0]),.147,8,25))
    rims.push(kit.spire.clone().scale(.975,.774,.975).translate(s*4.701,3.081,0))
    stones.push(gem.clone().scale(.454,.584,.456).translate(s*4.679,1.618,.01))
  }
  const bowl=[
    moving(scene,join(shells),metal,red,'spherical cup'),
    moving(scene,join(rims),metal,gold,'cup tracery'),
    moving(scene,join(lace),metal,bronze,'petals'),
    moving(scene,join(stones),m.glow,garnet,'rubies')
  ]
  const wineTop=moving(scene,disc,m.tide,blood,'meniscus')
  const lever=moving(scene,join([kit.star.clone().scale(.376,.438,.694),
    drum.clone().scale(.079,.883,.079).translate(0,.446,0),
    drum.clone().scale(.139,.551,.139).rotateX(quarter).translate(0,.858,.224)]),metal,
    gold,'crank')
  // Time of flight is computed from the moving rim to the grate. Each
  // row of the stream uses its own emission time and gravity displacement.
  const flight=1.237,rows=36,samples=12
  const sheet=grid(samples,rows,(u,t)=>[cos(tau*u),t,sin(tau*u)],true)
  const spill=moving(scene,sheet,m.tide,blood,'spill')
  const spray=moving(scene,gem,m.tide,blood,'spray',16)
  const matrix=new T.Matrix4()
  const angle=t=>.312+1.409*fade(t,.012,1.384)+1.41*fade(t,1.291,1.993)
  function draw(time){
    const a=angle(time)
    matrix.makeRotationX(a).setPosition(x,pivot,z)
    for(const part of bowl)place(part,matrix)
    matrix.makeRotationY(-.38).multiply(new T.Matrix4().makeRotationZ(-a+.312))
      .setPosition(x+2.107,y+1.267,control-2.016)
    place(lever,matrix)
    // A horizontal cut through a sphere stays circular, even as the lip
    // tilts. Once the low rim reaches the bottom the bowl is empty.
    wineTop.visible=a<1.705
    if(wineTop.visible){
      const h=Math.min(-.646,.576*cos(a)-3.529*sin(a)-.026)
      const r=Math.sqrt(Math.max(.001,3.579**2-h**2))
      place(wineTop,matrix.makeRotationX(-quarter).scale(V(r,r,1)).setPosition(x,pivot+h,z))
    }
    spill.visible=time>.092&&time<2.129
    spray.visible=time>.978&&time<2.347
    if(spray.visible){
      const intensity=fade(time,.978,1.188)*(1-fade(time,1.959,2.347))
      for(let i=0;i<spray.count;i++){
        const age=(time*(1.586+.174*sin(i))+i*.619)%1,a=i*2.399
        const reach=(.286+age)*(.969+.237*sin(i*3.16))
        const v=3.75-3.223*fade(time-age*.223,1.068,2.041)
        const lift=4*age*(1-age)*(.225+.383*(i%3)/2)
        const k=(.093+.079*(i%3))*intensity
        matrix.makeScale(k,k*(.876+.63*Math.abs(1-2*age)),k)
          .setPosition(x+reach*sin(a),y+lift,v+z+reach*cos(a))
        spray.setMatrixAt(i,matrix)
      }
      spray.instanceMatrix.needsUpdate=true
      spray.computeBoundingSphere()
    }
    if(!spill.visible)return
    const vertices=sheet.getAttribute('position')
    for(let j=0;j<=rows;j++){
      const f=j/rows,age=flight*f,t=time-age,alpha=angle(t)
      // Preserve the rim's downward velocity at detachment. Droplets
      // from a descending rim otherwise catch the lip in midair.
      const speed=(angle(t+.007)-angle(t-.007))/.014
      const lip=.599*sin(alpha)+3.76*cos(alpha)
      const h=7.56+.599*cos(alpha)-3.76*sin(alpha)-(1.167+speed*lip)*age-4.902*age*age
      const v=lip+.438*age
      const r=1.023*(1-.427*f)*fade(t,.092,.432)*(1-fade(t,1.097,1.342))*fade(h,-.224,.049)
      const drift=.079*f*sin(t*11.09)
      for(let i=0;i<=samples;i++){
        const a=tau*i/samples,w=r*(1+.137*sin(a*3+t*19.17)+.078*cos(2*a-t*37.16))
        vertices.setXYZ(j*(samples+1)+i,drift+w*sin(a),Math.max(-.223,h),v+w*.479*cos(a))
      }
    }
    vertices.needsUpdate=true
    sheet.computeVertexNormals()
    sheet.computeBoundingSphere()
    place(spill,matrix.makeTranslation(x,y,z))
  }
  let last=-1
  function update(progress,visible){
    if(progress!==last||bowl[0].visible!==visible){
      last=progress
      for(const o of [...bowl,lever,wineTop,spill,spray])o.visible=visible
      if(visible)draw(progress*2.95)
    }
  }
  update(+layout.curtain.cup.open,true)
  return update
}
