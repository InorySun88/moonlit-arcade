import {Color} from './vendor/three.js'
import {PI,tau,sin,cos,grid,join,rings,tube,V} from './geometry.js'
import {front} from './outer-gate.js'

const brass=0xeeb365,gilt=0xffdf95,pearl=0xfce9db,silver=0xc9e1fb,iron=0x272739
const ebony=0x402032,mahogany=0x813e39,velvet=0xaa1140,ink=0x171526
const rose=new Color(3.26,.224,.75),ice=new Color(.45,1.1,2.27)
const sides=[-1,1],q=PI/2

export function furnish({layout,put,kit,m,cube,drum,disc,plane,roses,lanterns}){
  const gold=m.bronze,wood=m.plain
  const arm=tube([[0,0,0],[.6,.52,0],[1.12,.4,0],[1.44,.68,0],[1.41,1.13,0]],.067,5)
  // The same cut-crystal drops hang from the dressing tables and the royal box.
  function pendant(p,x,y,z,r=1){
    p(drum,gold,x,y+.51*r,z,.186*r,.128*r,.186*r,brass)
    p(kit.garnet,m.glow,x,y-.47*r,z,.23*r,.94*r,.28*r,rose)
    p(kit.star,gold,x,y-.35*r,z+.12*r,.121*r,.269*r,.29*r,gilt)
  }
  function lamp(p){
    p(kit.abacus,gold,0,.59,0,.83,.59,.83,brass,0,PI)
    p(kit.clusteredPier,gold,0,.56,0,.18,4.97,.18,brass)
    p(kit.pinnacle,gold,0,5.49,0,.34,1.13,.34,gilt)
    for(let j=0;j<5;j++){
      const a=j*tau/5,x=cos(a)*1.41,z=-sin(a)*1.41
      p(arm,gold,0,3.36,0,1,1,1,brass,a)
      p(kit.garnet,m.glow,x,4.45,z,.28,.96,.26,rose,a)
      pendant(p,x*.8,3.23,z*.8,.92)
    }
    p.light(4.75)
    return [.85,.85,6.62]
  }
  function table(p){
    for(const s of sides)for(const t of sides){
      p(kit.clusteredPier,wood,s*1.61,0,t*.73,.137,1.07,.137,ebony)
      p(drum,gold,s*1.61,.116,t*.73,.161,.182,.161,brass)
    }
    p(kit.plinth,wood,0,.947,0,1.91,.21,.954,mahogany)
    p(kit.plinth,gold,0,1.087,0,1.923,.046,.967,brass)
  }
  const goblet=rings([[0,.18],[.05,.17],[.09,.056],[.32,.049],[.38,.163],[.63,.205],[.67,.18]],10,11)
  function banquet(p){
    table(p)
    p(cube,wood,0,1.17,0,3.88,.041,1.94,velvet)
    for(const s of sides){
      p(cube,gold,0,1.195,s*.84,3.88,.014,.043,gilt)
      p(cube,wood,s*1.924,.833,0,.04,.72,1.94,velvet)
      p(cube,gold,s*1.926,.53,0,.053,.063,1.94,brass)
      p(drum,gold,s*.84,1.23,s*.35,.423,.078,.423,gilt)
      p(disc,wood,s*.84,1.278,s*.35,.372,.372,1,pearl,0,-q)
      p(goblet,gold,s*1.37,1.194,-s*.382,1,1,1,gilt)
      p(disc,wood,s*1.37,1.846,-s*.382,.179,.179,1,velvet,0,-q)
    }
    p(kit.urn,gold,0,1.19,0,1.28,1.49,1.28,brass)
    for(let k=0;k<7;k++){
      const a=k*tau/7
      p(kit.garnet,m.glow,.103*sin(a),1.972,.103*cos(a),.145,.74,.194,rose,a,.65)
    }
    p.light(2.43)
    return [1.95,.98,2.71]
  }
  function mirror(p){
    table(p)
    p(drum,gold,0,2.95,-.34,1,.167,1.72,brass,0,q)
    for(const s of sides){
      p(disc,wood,0,2.95,-.34+s*.092,.977,1.67,1,silver)
      p(kit.dialRim,gold,0,2.95,-.34+s*.12,1.07,1.81,1.74,gilt)
      p(kit.clusteredPier,gold,s*1.17,1.15,-.34,.092,2.39,.104,brass)
      p(drum,gold,s*1.11,2.95,-.34,.102,.401,.102,gilt,0,0,q)
      p(s<0?kit.leftPinion:kit.pinion,gold,s*.15,4.386,-.38,.833,1.112,.56,gilt)
      p(kit.urn,gold,s*1.54,1.16,.194,1,1.14,1,brass)
      p(kit.garnet,m.glow,s*1.54,1.798,.194,.136,.346,.14,rose)
      for(let k=1;k<6;k++){
        const a=k*PI/6
        p(kit.star,m.glow,s*1.05*sin(a),2.95+1.76*cos(a),-.116,.115,.154,.217,ice)
      }
    }
    p(kit.crownMark,gold,0,4.514,-.139,.46,.688,.134,brass)
    pendant(p,0,4.52,-.01,.7)
    p.light(2.1)
    return [1.93,.97,5.53]
  }
  // One open eye cut out of each half. Both halves meet over the nose.
  const domino=join(sides.map(s=>grid(28,5,(u,v)=>{
    const a=tau*u,x=.828+(.41+.418*v)*cos(a)
    return [x*s,.18*x*x+(.19+.55*v)*sin(a),.414-.19*x*x+.076*sin(v*PI)]
  },true,s<0)))
  function mask(p){
    p(kit.plinth,wood,0,0,0,1.54,.266,.894,ebony)
    p(kit.clusteredPier,gold,0,.265,-.132,.176,4.81,.185,brass)
    p(drum,gold,0,3.172,.12,.104,.69,.104,gilt,0,q)
    for(const s of sides){
      for(let j=0;j<3;j++)
        p(s>0?kit.pinion:kit.leftPinion,gold,s*(.55+j*.314),4.064,-.262,.735,2.52-.55*j,.664,j===1?gilt:brass)
      pendant(p,s*1.277,2.57,.062,.99)
    }
    p(domino,wood,0,3.362,0,1,1,1,pearl)
    p(kit.crownMark,gold,0,3.674,.352,.496,.972,.312,brass)
    p(kit.garnet,m.glow,0,3.123,.477,.168,.612,.31,rose)
    p.light(3.42)
    return [1.54,.9,6.59]
  }
  // Pleats narrow towards a corseted waist, then widen to the shoulders.
  const dress=rings([[0,.945,.75],[.31,.86,.656],[1.43,.354,.279],[1.79,.24,.23],[2.19,.416,.31],[2.39,.486,.25],[2.46,.154,.13]],28,15,
    (a,y,w,d)=>{const r=1+.083*cos(10*a)*Math.max(0,1-y*.53);return [w*r*sin(a),y,d*r*cos(a)]})
  function costume(p,id){
    p(kit.plinth,wood,0,0,0,2,.213,1.11,ebony)
    for(const s of sides){
      p(drum,gold,s,.53,0,.076,.65,.076,brass)
      p(dress,wood,s,.61,0,.951,1.22,1,s>0?velvet:id===6?silver:pearl)
      p(drum,gold,s,2.773,0,.267,.104,.27,brass)
      p(drum,gold,s,3.62,0,.16,.26,.15,gilt)
      p(kit.star,gold,s,3.14,.298,.193,.329,.347,gilt)
      p(kit.dialRim,gold,s,.646,0,.986,.811,.72,brass,0,q)
      for(const t of sides)p(kit.garnet,m.glow,s+.393*t,3.433,0,.107,.136,.189,rose)
    }
    return [2,1.11,3.76]
  }
  const curtain=grid(18,8,(u,v)=>[(u-.5)*(1.48-.876*sin(v*PI)),v,.135*cos(u*PI*11)+.174*sin(v*PI)])
  function scenery(p,id){
    p(kit.plinth,wood,0,0,0,2.2,.247,.781,ebony)
    p(cube,wood,0,2.792,-.23,4.11,5.11,.201,ebony)
    p(plane,m.artworks[id%4],0,2.762,-.117,3.56,4.86,1,pearl)
    for(const s of sides){
      p(kit.clusteredPier,gold,s*1.971,.232,0,.17,5.32,.217,brass)
      p(curtain,m.cloth,s*1.61,.02,.29,.85,5.37,1,pearl)
      p(kit.binding,gold,s*1.61,2.46,.31,.373,.193,.356,gilt)
    }
    p(kit.plinth,gold,0,5.33,0,2.28,.254,.61,brass)
    p(kit.crownMark,gold,0,5.51,0,1.21,1.42,.143,gilt)
    pendant(p,0,5.467,.76)
    return [2.29,.79,6.93]
  }
  function bench(p){
    for(const s of sides){
      p(kit.plinth,wood,s*1.628,0,0,.14,.986,.76,ebony)
      p(kit.plinth,gold,s*1.628,.98,0,.17,.079,.784,brass)
    }
    p(kit.plinth,wood,0,.301,0,1.609,.157,.686,ebony)
    p(kit.plinth,wood,0,.455,0,1.54,.221,.658,velvet)
    p(kit.plinth,wood,0,.454,-.581,1.625,1.02,.112,ebony)
    p(kit.plinth,gold,0,1.456,-.581,1.633,.069,.123,brass)
    return [1.8,.79,1.53]
  }
  function throne(p){
    p(kit.plinth,gold,0,0,0,2.137,.214,1.83,brass)
    p(kit.plinth,wood,0,.214,0,1.65,.812,1.49,ebony)
    p(kit.plinth,wood,0,1.024,.16,1.32,.297,1.31,velvet)
    p(kit.ogive,wood,0,.62,-.943,1.57,6.45,.504,velvet)
    p(kit.archivolt,gold,0,.62,-.821,1.57,6.45,.703,brass)
    p(kit.tracery,gold,0,1.91,-.797,1.46,4.89,.161,gilt)
    for(const s of sides){
      p(kit.clusteredPier,gold,s*1.531,.214,-1.211,.217,6.66,.231,brass)
      p(kit.pinnacle,gold,s*1.531,6.86,-1.211,.342,1.37,.342,gilt)
      p(kit.plinth,wood,s*1.501,1.022,.04,.192,.822,1.334,ebony)
      p(kit.plinth,gold,s*1.501,1.839,.04,.204,.107,1.335,gilt)
      p(kit.garnet,m.glow,s*1.501,1.929,1.176,.153,.566,.227,rose)
      p(s<0?kit.leftPinion:kit.pinion,gold,s*.221,6.773,-1.193,1.392,2.736,.864,gilt)
    }
    p(kit.crownMark,gold,0,6.542,-.432,.954,1.445,.238,brass)
    pendant(p,0,6.128,-.281,1.63)
    p.light(4.63)
    return [2.14,1.83,9.51]
  }
  function score(p){
    p(kit.plinth,wood,0,0,0,.68,.157,.61,ebony)
    p(kit.clusteredPier,gold,0,.15,0,.092,1.6,.092,brass)
    p(cube,wood,0,1.77,0,1.93,1.34,.126,ebony,0,-.36)
    p(cube,gold,0,1.166,.252,1.992,.08,.347,brass,0,-.36)
    for(const s of sides){
      p(cube,wood,s*.438,1.813,.081,.849,1.115,.077,pearl,0,-.36)
      for(let k=-3;k<=3;k++){
        const x=s*.438,y=1.86+k*.121,z=.127-k*.046
        p(cube,wood,x,y,z,.682,.014,.017,ink)
        p(cube,wood,x+.221*cos(k*5+s),y,z+.01,.069,.064,.019,ink)
      }
    }
    p(kit.star,gold,0,2.393,-.145,.25,.28,.36,gilt)
    return [1,.61,2.68]
  }
  function organ(p){
    table(p)
    p(kit.plinth,wood,0,1.156,-.412,1.897,.682,.51,ebony)
    for(let j=-5;j<=5;j++){
      const x=j*.321,h=2.52+2.18*(1+cos(.946*j))*.5
      p(drum,gold,x,1.836+h/2,-.476,.146,h,.146,silver)
      p(drum,gold,x,1.836+h,-.476,.161,.114,.161,brass)
      p(cube,wood,x,2.37,-.339,.161,.194,.061,ink)
      p(cube,gold,x,2.252,-.325,.187,.044,.07,brass)
    }
    for(let k=0;k<21;k++){
      const x=(k-10)*.161
      p(cube,wood,x,1.218,.497,.153,.13,.804,pearl)
      if(k%7!==2&&k%7!==6)p(cube,wood,x+.08,1.32,.364,.073,.166,.503,ink)
    }
    for(const s of sides){
      p(kit.clusteredPier,wood,s*1.836,1.16,-.426,.132,5.618,.273,mahogany)
      p(kit.pinnacle,gold,s*1.836,6.741,-.426,.21,1.076,.263,gilt)
      pendant(p,s*1.836,4.943,-.11)
    }
    p.light(5.01)
    return [2.047,.97,7.83]
  }
  const coil=tube([[0,.98,0],[.39,.72,0],[.68,.91,0],[.745,2.57,0],[.335,2.81,0],[0,2.48,0],[0,1.194,0],[.286,1,0],[.419,1.384,0],[.418,3.68,0]],.102,6,24)
  function horn(p){
    p(kit.plinth,wood,0,0,0,1.79,.31,.985,ebony)
    p(kit.clusteredPier,gold,0,.307,0,.219,4.41,.219,brass)
    for(const s of sides){
      p(coil,gold,s*.566,.262,0,1,1,1,brass,s>0?0:PI)
      p(kit.trumpet,gold,s*.984,3.879,0,1.739,1.45,1.739,gilt)
      for(const y of [1.825,3.623])p(cube,gold,s*.658,y,0,1.388,.097,.217,gilt)
    }
    p(kit.garnet,m.glow,0,4.663,0,.221,1.27,.246,ice)
    return [1.79,1,6.45]
  }
  const cello=rings([[0,.08],[.12,.558],[.679,.7],[1,.502],[1.32,.272],[1.628,.484],[2.083,.493],[2.307,.151]],16,15)
  function strings(p){
    p(kit.plinth,wood,0,0,0,1.927,.216,.8,ebony)
    for(const s of sides){
      const x=s*.924
      p(drum,gold,x,.476,0,.046,.58,.046,brass)
      p(cello,wood,x,.711,0,1,1,.37,s>0?mahogany:velvet)
      p(cube,wood,x,3.146,.177,.204,2.386,.161,ebony)
      p(cube,gold,x,1.603,.303,.482,.089,.145,brass)
      p(kit.volute,gold,x-.183,4.079,.23,.532,.651,.16,brass)
      for(let k=-1;k<=1;k++)p(cube,gold,x+.059*k,2.704,.302,.017,3.071,.023,gilt,0,-.044)
      for(const t of sides){
        p(cube,wood,x+.361*t,1.91,.139,.049,.517,.063,ink,0,0,-.21*t)
        p(cube,gold,x+.174*t,4.021+.155*t,.191,.187,.072,.11,brass)
      }
    }
    return [1.93,.8,4.75]
  }
  // The two drums share a brake shaft. The hauling cables return over a high roller.
  function winch(p){
    p(kit.plinth,wood,0,0,0,2.249,.312,1.672,ebony)
    for(const s of sides){
      p(kit.clusteredPier,wood,s*1.741,.3,0,.318,7.47,.343,mahogany)
      for(const y of [.412,2.2,6.966,7.47])p(kit.plinth,gold,s*1.741,y,0,.366,.223,.386,brass)
      p(kit.ratchet,gold,s*1.219,2.143,0,3.771,3.771,2.16,brass,q)
      p(kit.dialRim,gold,s*2.078,2.143,0,1.361,1.361,1.721,brass,q)
      for(let j=0;j<3;j++)p(cube,gold,s*2.078,2.143,0,.105,2.712,.118,gilt,q,0,j*PI/3)
      for(const t of sides)p(cube,wood,s*.846,4.784,t*.761,.108,5.191,.105,pearl)
      p(kit.garnet,m.glow,s*1.741,5.715,.372,.145,.614,.151,rose)
    }
    for(const y of [2.143,7.359]){
      p(drum,gold,0,y,0,.186,4.481,.186,iron,0,0,q)
      p(drum,gold,0,y,0,.732,2.107,.732,brass,0,0,q)
    }
    for(let k=-5;k<=5;k++)p(drum,wood,.18*k,2.143,0,.794,.137,.794,pearl,0,0,q)
    p.light(5.264)
    return [2.26,1.68,8.13]
  }
  function spindle(p){
    p(kit.plinth,wood,0,0,0,2.217,.366,2.217,iron)
    p(kit.clusteredPier,gold,0,.363,0,.784,8.817,.784,brass)
    for(const y of [.639,5.478,8.749]){
      p(kit.ratchet,m.turn,0,y,0,5.037,5.037,3.86,brass,0,-q)
      p(drum,gold,0,y,0,1.048,.781,1.048,iron)
    }
    for(let j=0;j<6;j++){
      const a=j*tau/6
      p(cube,m.glow,.835*sin(a),3.114,.835*cos(a),.142,4.316,.116,ice,a)
    }
    p.light(3.13)
    return [2.22,2.22,9.19]
  }
  // The pendant hangs over a clear bay. Only the rosette reaches the ceiling.
  function chandelier(zone,height){
    const t=zone.cells.find(t=>!t.step&&t.i===zone.i&&t.j===zone.j+2)
    if(!t)return
    const y=Math.max(8.25,height*.49),emit=front(put,t.x,t.h+y,t.z)
    const p=(g,mat,u,v,k,w,h,d,c,r,rx,rz)=>emit(g,mat,u,v,k,w,h,d,c,r,rx,rz,53)
    p(kit.clusteredPier,gold,0,0,0,.118,height-y,.118,brass)
    p(kit.abacus,gold,0,height-y-.63,0,1.12,.69,1.12,brass)
    p(kit.dialRim,gold,0,.914,0,2.861,2.861,2.26,brass,0,q)
    for(let i=0;i<8;i++){
      const a=i*tau/8,x=cos(a)*2.82,z=-sin(a)*2.82
      p(arm,gold,0,0,0,2,1.73,2,gilt,a)
      p(kit.garnet,m.glow,x,1.88,z,.266,1.204,.34,rose,a)
      pendant(p,x*.91,.26,z*.91,i%2?1.11:1.53)
    }
    pendant(p,0,-1.7,0,3.55)
    lanterns.push(V(t.x,t.h+y-2,t.z))
  }
  const stalls=[bench,bench,lamp,lamp,bench,bench]
  const recital=[organ,strings,strings,score,score,bench,bench]
  const supper=[banquet,banquet,banquet,banquet,lamp,lamp,bench,bench]
  const equipment={
    0:[mirror,mirror,costume,costume],2:[banquet,bench,mirror],5:[lamp,lamp,scenery],6:[costume,mirror,mirror,costume],
    8:[mask,bench,bench],9:[winch,scenery],10:[costume,lamp],11:[scenery,scenery,winch],12:[lamp,lamp,winch],
    13:[mask,winch,scenery,costume],14:[winch,spindle,spindle],15:[strings,lamp,lamp],16:[winch,bench],
    17:[spindle,winch,winch],19:[lamp,lamp],20:[horn,score],21:recital,22:[banquet,strings,bench],
    23:[strings,organ,bench,score],24:[strings,strings,bench,spindle],25:[organ,lamp,lamp],
    26:[score,score,bench,bench],27:[horn,horn,organ,score],28:[organ,score,strings],
    29:[scenery,horn,horn,bench,bench,lamp,lamp],30:[lamp,scenery],31:[score,bench,banquet],
    32:[mirror,costume,bench],33:stalls,34:supper,35:[scenery,lamp,lamp],36:[costume,costume,scenery],
    37:[mask,mask,bench,bench,lamp,lamp],38:[organ,bench],40:[throne,organ,organ,lamp,lamp,scenery,scenery],
    41:[mask,scenery,costume,costume],42:[mirror,mirror,mirror,mirror],43:[score,organ,lamp,lamp],
    44:[mirror,costume,mirror],45:[winch,spindle],46:[banquet,bench,bench,banquet],
    47:[strings,bench],48:[score,bench,bench,bench,bench,strings],49:[lamp,bench,banquet],
    50:[mask,mirror,lamp],51:[bench,bench,lamp],52:[mask,bench],53:[lamp,mask],54:[mask,costume,mirror],
    55:[lamp,bench],56:stalls,57:[banquet,bench,bench],58:[lamp,bench],59:[mirror,lamp],
    60:[scenery,costume],61:[lamp,lamp],62:stalls,63:[scenery,lamp],64:[scenery,winch],
    65:[banquet,lamp,lamp],66:[strings,score],67:[bench],68:[lamp,lamp],69:[scenery,lamp,lamp],
    70:[mask,score],71:[strings,lamp],72:[mask,bench],73:[bench],76:[costume,costume,bench],
    77:[costume,mirror,bench],78:[costume,costume,winch],79:[scenery,scenery,scenery,winch],
    80:[scenery,scenery,mirror],81:[winch,winch],82:[mirror,mirror],83:[spindle,strings],
    84:[winch,winch,spindle],85:[winch,lamp],86:[horn,strings],87:[spindle,spindle,winch],88:[bench,winch],
    89:[spindle,winch],90:[winch,winch],91:[spindle,lamp],92:[spindle,spindle],93:[strings,bench],94:recital,
    95:[lamp],96:[banquet,banquet],97:[costume,scenery],98:[horn,organ,bench],99:[mirror,lamp],
    100:recital,101:[strings,bench,score],102:[bench],103:[bench],104:[bench],105:[organ,organ],
    106:[strings],107:[score,score,bench],108:[horn],109:[horn,horn,bench]
  }
  const wings=[[-.5,1.5],[.5,1.5],[-2.5,-1.5],[2.5,-1.5],[-1.5,.5],[1.5,.5],[-.5,-2.5],[.5,-2.5]]
  const rows=[[-.5,1.5],[.5,1.5],[-2.5,1.5],[2.5,1.5],[-.5,-1.5],[.5,-1.5],[-2.5,-1.5],[2.5,-1.5]]
  const dais=[[.5,3.5],[-2.5,3.5],[2.5,3.5],[-1.5,1.5],[1.5,1.5],[-3.5,-1.5],[3.5,-1.5]]
  for(const [id,ceiling] of [[2,17],[21,18],[29,21],[33,21],[34,21],[40,20],[46,13]])chandelier(layout.zones.get(id),ceiling)
  // Four contiguous bays are required for a piece. Their common corner is
  // 3.8 m from every path centreline. Seat the audience facing the stage.
  for(const [id,zone] of layout.zones){
    if(!equipment[id])continue
    const trigger=layout.survey.devices.find(g=>g.id===id)?.trigger
    const bays=new Set(zone.cells.filter(t=>!t.step&&t!==trigger).map(t=>t.i+256*t.j))
    const sites=[]
    for(const t of zone.cells){
      if(![0,1,256,257].every(d=>bays.has(t.i+256*t.j+d)))continue
      const a=t.i+.5-zone.i,b=t.j+.5-zone.j
      if(Math.abs(a)+Math.abs(b)<=1)continue
      sites.push({a,b,x:t.x+3.8,z:t.z-3.8})
    }
    for(const [n,model] of equipment[id].entries()){
      if(!sites.length)break
      const seats=equipment[id]===stalls||id===34
      const [dx,dj]=(id===40?dais:seats?rows:wings)[n]
      const distance=t=>Math.hypot(t.a-dx,t.b-dj)
      const site=sites.reduce((best,t)=>distance(t)<distance(best)?t:best)
      sites.splice(sites.indexOf(site),1)
      const {x,z,a,b}=site
      const yaw=model===bench&&seats?(id===56?PI:0):
        Math.abs(a)>Math.abs(b)?-Math.sign(a)*q:b>0?0:PI
      const emit=front(put,x,zone.h,z,yaw)
      const p=(g,mat,u,v,k,w,h,d,c,r,rx,rz)=>
        emit(g,mat,u,v,k,w,h,d,c,r,rx,rz,Math.max(w,h,d)<.48?23:model===throne?82:46)
      p.light=h=>lanterns.push(V(x,zone.h+h,z))
      const [w,d,h]=model(p,id)
      Object.assign(layout.block(x,z,w,d,h),{layer:zone.h,angle:yaw})
      if(model===throne||model===banquet||model===mirror)roses(x,zone.h,z,3.07,14)
    }
  }
}
