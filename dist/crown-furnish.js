import {Color} from './vendor/three.js'
import {PI,sin,cos,grid,V,ellipsoid} from './geometry.js'
import {front} from './outer-gate.js'

const gold=0xffd68c,brass=0xc89152,steel=0xb2c0db,ivory=0xffe8cb,ash=0x4b5070
const ink=0x1b192a,ebony=0x492535,wine=0xa91540,velvet=0x730e31,teal=0x397486
const ruby=new Color(2.9,.032,.094),ice=new Color(.34,1.28,2.6),amber=new Color(4.8,1.74,.29)
const sides=[-1,1],q=PI/2

export function furnishCrown({layout,put,m,kit,drum,cube,disc,flame,lanterns}){
  const metal=m.bronze
  function candle(p,x,y,z,h){
    p(drum,metal,x,y+.036,z,.15,.072,.15,brass)
    p(drum,m.plain,x,y+.07+h/2,z,.081,h,.081,ivory)
    p(flame,m.flame,x,y+.18+h,z,.054,.135,.054,amber)
  }
  function base(p,w,d){
    p(kit.plinth,m.edge,0,0,0,w,.19,d,ash)
    p(kit.plinth,metal,0,.19,0,w*.95,.06,d*.95,brass)
  }
  function post(p,x,z,y,h){
    p(kit.clusteredPier,metal,x,y,z,.115,h,.115,brass)
    for(const a of [0,h-.14])p(kit.plinth,metal,x,y+a,z,.17,.14,.17,gold)
    p(kit.pinnacle,metal,x,y+h,z,.18,.86,.18,gold)
  }
  // The tie sits at waist height. Pleats open above it and pool on the dais.
  const curtain=grid(32,18,(u,v)=>{
    const r=.095+1.59*(v-.365)**2
    return [(u-.5)*2*r,v+.007*cos(21*u),(.06+r*.137)*sin(u*8*PI+.7*v)]
  })
  const valance=grid(40,8,(u,v)=>[u-.5,v-(1-v)*.72*sin(u*PI),.05*cos(u*14*PI)])
  const pillow=ellipsoid(0,0,0,1,1,1)
  function bed(p){
    base(p,2.15,2.43)
    p(kit.plinth,m.plain,0,.25,0,1.83,.63,2.16,ebony)
    p(kit.plinth,metal,0,.85,0,1.85,.092,2.18,brass)
    p(kit.plinth,m.plain,0,.94,0,1.76,.34,2.09,ivory)
    p(kit.plinth,m.plain,0,.69,.671,1.88,.706,1.493,wine)
    for(const z of [1.75,1.85])p(cube,metal,0,1.4,z,3.72,.017,.034,gold)
    p(kit.crownMark,metal,0,1.417,.44,.67,.87,.026,gold,0,-q)
    p(kit.ogive,m.plain,0,1,-1.844,1.56,2.71,.148,velvet)
    p(kit.archivolt,metal,0,1,-1.79,1.56,2.71,.26,gold)
    p(kit.tracery,metal,0,1.08,-1.77,1.45,2.51,.068,brass)
    p(kit.garnet,m.glow,0,2.44,-1.7,.186,.63,.097,ruby)
    for(const s of sides){
      p(pillow,m.plain,.79*s,1.65,-1.27,.73,.27,.633,wine,0,.64,-s*.08)
      p(pillow,m.plain,.67*s,1.435,-.915,.58,.2,.361,ivory,0,.46)
      for(const t of sides){
        post(p,s*1.89,t*2.19,.25,4.53)
        p(curtain,m.plain,s*1.565,.29,t*2.13,1,4.16,1,ink)
        p(curtain,m.plain,s*1.89,.29,t*1.77,.87,4.16,1,ink,q)
        p(drum,metal,s*1.816,1.81,t*2.094,.29,.146,.29,gold)
        p(kit.garnet,m.glow,s*1.82,1.43,t*2.368,.078,.384,.076,ruby)
      }
      p(valance,m.plain,0,4.048,s*2.21,3.79,.58,1,velvet)
      p(valance,m.plain,s*1.92,4.048,0,4.39,.58,1,ink,q)
      for(let k=-5;k<=5;k++)
        p(kit.garnet,metal,.329*k,3.793-.42*cos(k*.27),2.215*s,.05,.274,.052,gold)
    }
    p(kit.plinth,m.plain,0,4.48,0,2.016,.32,2.29,ink)
    for(const y of [4.47,4.79])p(kit.plinth,metal,0,y,0,2.044,.054,2.33,gold)
    p(kit.crownMark,metal,0,4.618,2.314,.529,.716,.115,gold)
    p(kit.star,m.glow,0,4.736,2.35,.134,.206,.071,ruby)
    return [2.15,2.43,5.64]
  }
  function table(p,w,d){
    for(const s of sides)for(const t of sides){
      const x=s*(w-.22),z=t*(d-.21)
      p(kit.clusteredPier,metal,x,0,z,.1,1,.1,brass)
      p(kit.plinth,m.plain,x,0,z,.18,.14,.18,ebony)
    }
    p(kit.plinth,m.plain,0,.949,0,w,.183,d,ebony)
    p(kit.plinth,metal,0,1.118,0,w+.016,.046,d+.016,gold)
  }
  function feast(p){
    table(p,2.27,1.16)
    p(cube,m.plain,0,1.173,0,4.56,.034,.819,velvet)
    for(const s of sides){
      p(cube,m.plain,s*2.296,.757,0,.051,.863,.824,velvet)
      p(kit.crownMark,metal,2.325*s,.39,0,.246,.324,.044,gold,q*s)
      for(let k=-1;k<=1;k++){
        const x=k*1.359,z=s*.782
        p(drum,metal,x,1.184,z,.343,.045,.343,gold)
        p(drum,m.plain,x,1.212,z,.29,.023,.29,ivory)
        p(kit.cup,metal,x+.449*s,1.166,s*.599,.61,.61,.61,brass)
        p(drum,m.plain,x+.449*s,1.561,s*.599,.089,.009,.089,velvet)
        p(kit.plinth,m.plain,x,0,s*1.74,.435,.493,.424,ebony)
        p(kit.plinth,m.plain,x,.493,s*1.74,.464,.14,.445,wine)
        p(cube,m.plain,x,.89,s*2.11,.833,1.78,.148,ebony)
        p(kit.escutcheon,metal,x,1,s*2.226,.313,.623,.054,gold,s<0?PI:0)
      }
      for(const k of [-1,0,1])candle(p,s*1.48+k*.342,1.194,0,k?.51:.94)
    }
    p(drum,metal,0,1.222,0,.406,.065,.406,gold)
    p(kit.lampBell,metal,0,1.251,0,1.11,1.13,1.11,steel)
    p(kit.garnet,m.glow,0,1.601,0,.083,.167,.085,ruby)
    p.light(2.18)
    return [2.332,2.25,2.28]
  }
  function dispatch(p){
    table(p,1.798,.976)
    for(let i=0;i<8;i++){
      const x=-.94+i*.047
      p(cube,m.plain,x,1.195+.06*i,.061,.971,.059,.73,ivory,.12*cos(i))
    }
    p(cube,metal,-.78,1.643,.053,.069,.011,.83,brass)
    p(drum,m.plain,-.78,1.674,.053,.145,.057,.145,wine)
    for(let i=0;i<3;i++){
      p(drum,m.plain,.596,1.287,.286*i-.18,.128,1.315,.128,ivory,0,0,q)
      p(drum,m.plain,.51,1.287,.286*i-.18,.139,.147,.139,wine,0,0,q)
    }
    p(kit.urn,metal,1.275,1.169,-.593,.69,.608,.69,brass)
    p(kit.leftPinion,m.plain,1.275,1.488,-.593,.611,1.09,.384,ivory)
    candle(p,-1.493,1.168,-.52,.719)
    p.light(2.092)
    return [1.835,1,2.6]
  }
  function cabinet(p,medicine=false){
    base(p,1.927,.829)
    p(kit.plinth,m.plain,0,.25,-.573,1.754,3.06,.115,ebony)
    for(const s of sides)post(p,1.79*s,0,.25,3.311)
    for(let i=0;i<=3;i++){
      const y=.25+1.017*i
      p(kit.plinth,m.plain,0,y,0,1.75,.171,.648,ebony)
      p(cube,metal,0,y+.062,.654,3.543,.046,.03,brass)
      if(i===3)break
      for(let k=-2;k<=2;k++){
        const x=.658*k
        if(medicine){
          const h=k%2?.93:1.217
          p(kit.urn,metal,x,y+.174,.071,.984,h,.984,(k+i)%2?teal:brass)
          p(drum,m.plain,x,y+.205+h*.58,.071,.149,.078,.149,ivory)
          p(kit.star,m.glow,x,y+.437,.318,.057,.117,.043,i===2?ruby:ice)
        }else{
          p(cube,m.plain,x,y+.57,0,.067,.839,.93,ebony)
          if(k===2)continue
          for(let j=0;j<2+(i+k+4)%3;j++)
            p(drum,m.plain,x+.321,y+.276+j*.206,.012+.116*cos(i+j),.098,.948,.098,j%2?ivory:0xbe9c7b,0,q)
        }
      }
    }
    p(kit.crownMark,metal,0,3.417,.065,.66,.701,.174,brass)
    return [1.958,.829,4.421]
  }
  const drugs=p=>cabinet(p,true)
  function tapestry(p){
    table(p,2.019,.984)
    for(const s of sides){
      post(p,s*1.772,-.46,1.163,3.645)
      for(let i=0;i<3;i++){
        const x=s*(.861+i*.328)
        p(drum,m.plain,x,1.532,.49,.123,.719,.123,i===0?wine:i===1?teal:ivory)
        for(const y of [1.19,1.88])p(drum,metal,x,y,.49,.159,.056,.159,gold)
      }
    }
    for(const y of [1.59,4.437])p(drum,metal,0,y,-.46,.153,3.795,.153,gold,0,0,q)
    p(cube,m.plain,0,2.998,-.46,2.716,2.839,.055,velvet)
    for(let i=-9;i<=9;i++)p(cube,metal,i*.144,3,-.417,.01,2.85,.013,brass)
    p(kit.moon,metal,0,3.016,-.371,.96,.96,.312,gold)
    p(kit.star,m.glow,.237,3.067,-.336,.252,.444,.091,ruby)
    return [2.063,1,5.68]
  }
  function swords(p){
    base(p,1.877,.853)
    for(const s of sides)post(p,1.602*s,-.408,.25,3.162)
    for(const y of [.48,2.389])p(cube,m.plain,0,y,-.264,3.33,.223,.192,ebony)
    for(let k=-2;k<=2;k++){
      const x=.627*k,h=3.6-.442*Math.abs(k)
      for(const g of [kit.brokenBlade,kit.bladeTip])p(g,metal,x,.311,.028,.844,h,.122,steel)
      p(cube,metal,x,.351,.006,.563,.131,.234,gold,0,0,-.04*k)
    }
    for(const s of sides){
      p(kit.escutcheon,metal,s*.789,.58,.36,.639,1.563,.17,brass)
      p(kit.escutcheon,m.plain,s*.789,.699,.376,.562,1.374,.072,teal)
      p(kit.star,metal,s*.789,1.41,.423,.334,.465,.265,gold)
    }
    return [1.88,.852,4.281]
  }
  function chest(p){
    base(p,1.438,.89)
    p(kit.plinth,m.plain,0,.25,0,1.289,.851,.721,ebony)
    p(kit.plinth,m.plain,0,1.114,0,1.326,.343,.759,velvet)
    for(const s of sides){
      p(kit.plinth,metal,1.015*s,.25,0,.102,1.242,.78,brass)
      p(kit.link,metal,1.331*s,.813,0,.756,.26,.67,gold,q,0,q)
    }
    p(kit.plinth,metal,0,1.041,0,1.342,.092,.773,gold)
    p(kit.escutcheon,metal,0,.627,.864,.301,.658,.111,brass)
    p(kit.garnet,m.glow,0,.812,.922,.085,.281,.063,ruby)
    return [1.43,.964,1.492]
  }
  function banner(p){
    base(p,1.43,.718)
    post(p,0,-.21,.25,7.55)
    p(drum,metal,0,6.948,0,.084,4.2,.084,gold,0,0,q)
    p(kit.pennon,m.plain,0,1.856,.29,1.716,5.14,1.41,velvet)
    p(kit.crownMark,metal,0,4.043,.336,1.029,1.681,.071,gold)
    p(kit.garnet,m.glow,0,4.292,.399,.134,.529,.086,ruby)
    for(const s of sides)p(kit.grilleSpike,metal,s*1.934,6.948,0,1.3,.881,1.3,brass,0,0,-q*s)
    return [1.744,.72,8.66]
  }
  function lamp(p){
    base(p,.758,.758)
    p(kit.altar,metal,0,.25,0,.763,1.46,.763,brass)
    p(kit.urn,metal,0,1.922,0,1.917,2.068,1.917,brass)
    for(let k=0;k<4;k++){
      const a=k*q
      p(kit.volute,metal,0,3.795,0,1.464,1.416,.173,gold,a,PI)
      p(drum,metal,1.145*cos(a),3.621,-1.145*sin(a),.055,.329,.055,gold)
      candle(p,1.145*cos(a),3.778,-1.145*sin(a),.498)
    }
    p(kit.garnet,m.glow,0,2.888,0,.309,1.707,.436,amber)
    p.light(3.725)
    return [.758,.758,4.583]
  }
  function brazier(p){
    base(p,1.519,1.519)
    p(kit.basin,metal,0,.25,0,1.107,1.482,1.107,steel)
    p(disc,m.tide,0,1.474,0,1.16,1.16,.149,ice,0,-q)
    for(let k=0;k<6;k++){
      const a=k*PI/3
      p(kit.garnet,m.glow,.539*sin(a),1.408,.539*cos(a),.129,1.362+.391*cos(3*a),.182,ice,a,.235)
    }
    p(kit.garnet,m.glow,0,1.594,0,.233,2.081,.233,ice)
    return [1.52,1.52,3.678]
  }
  function fountain(p){
    base(p,2.346,2.346)
    for(const [y,r,h] of [[.25,1.848,1.88],[1.84,1.013,2.53]]){
      p(kit.basin,m.edge,0,y,0,r,h,r,steel)
      p(disc,m.tide,0,y+h*.856,0,r*1.06,r*1.06,.263,ice,0,-q)
    }
    for(let k=0;k<6;k++){
      const a=k*PI/3
      p(kit.urn,metal,.973*sin(a),4.019,.973*cos(a),.584,1.192,.584,brass,a,q)
      p(drum,m.tide,1.575*sin(a),2.913,1.575*cos(a),.07,2.174,.07,ice)
    }
    p(kit.garnet,m.glow,0,3.899,0,.44,2.08,.533,ice)
    return [2.35,2.35,5.98]
  }
  function astrolabe(p){
    base(p,1.583,1.583)
    p(kit.altar,m.edge,0,.25,0,1.262,1.334,1.262,ash)
    p(drum,metal,0,3.847,0,.078,4.811,.078,brass)
    for(let k=0;k<4;k++){
      const r=2.315-.24*k
      p(kit.dialRim,metal,0,3.89,0,r,r,.812,k%2?gold:steel,k*.812,k*.35)
    }
    p(kit.star,m.glow,0,3.89,0,1.26,1.32,1.2,ice)
    p(kit.crownMark,metal,0,6.141,.171,.844,.899,.262,gold)
    return [1.61,1.61,7.045]
  }
  function mirror(p){
    base(p,1.747,.871)
    for(const s of sides)post(p,s*1.486,0,.25,5.213)
    p(kit.ogive,m.tide,0,.26,.099,1.376,5.623,.171,0x477489)
    p(kit.archivolt,metal,0,.26,.149,1.437,5.711,.271,gold)
    p(kit.tracery,metal,0,.24,.201,1.294,5.627,.084,steel)
    p(kit.moon,metal,0,3.735,.302,.962,1.021,.615,gold)
    p(kit.star,m.glow,.23,3.827,.41,.449,.597,.175,ice)
    return [1.75,.88,6.33]
  }
  function coronet(p){
    base(p,2.146,2.146)
    p(kit.altar,m.edge,0,.25,0,1.84,1.569,1.84,ash)
    p(kit.plinth,m.plain,0,2.023,0,1.607,.342,1.607,velvet)
    p(drum,metal,0,2.696,0,1.351,.659,1.351,brass)
    for(const y of [2.42,2.966])p(drum,metal,0,y,0,1.442,.115,1.442,gold)
    for(let k=0;k<10;k++){
      const a=k*PI/5
      p(kit.pinnacle,metal,1.203*sin(a),2.92,1.203*cos(a),.381,k%2?1.626:2.48,.317,gold,a,.143)
      p(kit.garnet,m.glow,1.354*sin(a),2.431,1.354*cos(a),.182,.481,.161,ruby,a)
    }
    for(const s of sides)for(const t of sides)candle(p,1.82*s,.25,t*1.82,1.12)
    p.light(1.805)
    return [2.15,2.15,5.43]
  }
  function nameless(p){
    base(p,2.297,1.166)
    p(kit.ogive,m.edge,0,.25,.25,1.994,6.521,.75,ink)
    p(kit.regalLight,metal,0,.25,.324,2.023,6.548,.168,brass)
    p(kit.helm,metal,0,2.76,.413,.368,1.03,.341,ivory)
    p(kit.visorLip,metal,0,2.867,.489,.374,.866,.354,gold)
    for(const s of sides){
      p(s>0?kit.batWing:kit.leftBatWing,metal,s*.144,3.41,.565,2.267,2.115,2.264,steel)
      candle(p,1.81*s,.25,.726,.843)
    }
    p(kit.garnet,m.glow,0,1.465,.578,.202,1.345,.196,ruby)
    p.light(1.32)
    return [2.305,1.17,6.83]
  }
  function store(p){
    base(p,1.934,1.439)
    for(const x of [-.836,.836])for(const z of [-.612,.612]){
      const h=x*z>0?1.772:2.053
      p(drum,m.plain,x,.25+h*.5,z,.534,h,.534,ebony)
      for(const y of [.32,.26+h*.72,.211+h])p(drum,metal,x,y,z,.555,.094,.555,brass)
      p(drum,m.plain,x,.262+h,z,.451,.034,.451,0xaa8060)
    }
    return [1.94,1.44,2.35]
  }
  function sundered(p){
    base(p,2.271,1.53)
    p(kit.altar,m.edge,0,.25,0,1.672,1.09,1.44,ink)
    p(kit.brokenBlade,metal,0,1.16,.117,3.819,7.67,.353,steel)
    p(kit.bladeTip,metal,.63,2.133,.117,3.819,7.67,.353,steel,0,0,.169)
    p(kit.dialRim,metal,0,6.136,0,2.128,2.128,1.48,gold)
    for(const s of sides){
      p(kit.garnet,m.glow,.586*s,4.551,.275,.075,2.379,.063,ice)
      p(kit.pinnacle,metal,s*1.536,.25,0,.524,4.064,.551,brass)
    }
    return [2.28,1.53,9.9]
  }
  function empty(p){
    base(p,2.306,1.67)
    p(kit.plinth,m.edge,0,.25,0,1.953,.633,1.31,ink)
    p(kit.plinth,m.plain,0,.889,0,1.698,.26,1.18,velvet)
    for(const s of sides){
      p(kit.crownMark,metal,0,1.11,1.129*s,1.8,1.229,.163,brass,s===1?0:PI)
      p(kit.crownMark,metal,s*1.694,1.11,0,1.142,1.654,.169,gold,s*q)
      post(p,s*1.998,-.888,.25,5.715)
    }
    p(kit.archivolt,metal,0,4.371,-.682,2.047,3.782,.412,gold)
    p(kit.moon,metal,0,5.447,-.878,1.754,1.754,1.8,steel)
    p(kit.garnet,m.glow,0,2.829,-.719,.207,1.2,.321,ruby)
    return [2.31,1.67,8.32]
  }
  // These offsets are relative to room centres. Keep a gap between banquet
  // tables for the procession and align all the high backs to the same aisle.
  const dinner=[]
  for(const s of sides){
    for(let j=-1.5;j<4;j++)dinner.push([feast,s*.5,j,-s*q])
    for(const j of [-1.5,1.5,3.5])dinner.push([lamp,s*1.5,j])
    dinner.push([banner,.5*s,4.5])
  }
  const rooms={
    1:[swords,swords,dispatch],3:[swords,banner],4:[lamp,dispatch,banner],5:[banner,swords,dispatch],
    6:[dispatch,lamp,store],7:[dispatch],8:[swords,mirror],9:[sundered,swords],10:[chest,cabinet,lamp],
    11:[mirror,swords,mirror,swords],13:[banner],14:[banner,chest],15:[swords],16:[dispatch,cabinet,store],
    18:[dispatch,banner],19:[nameless,lamp,lamp],20:[swords,chest,brazier,swords],21:[astrolabe,chest],
    22:[brazier,swords],23:[banner,swords,banner],24:[mirror,drugs,lamp],25:[mirror,brazier],28:[banner],
    30:[astrolabe],31:[mirror,mirror,lamp],32:[brazier,mirror,brazier],33:[banner],34:[banner,lamp,swords],
    35:[swords,banner,swords],36:[drugs,lamp,dispatch],37:[dispatch,chest,banner,lamp],38:[banner,lamp],
    39:[drugs,coronet,lamp],40:[chest,astrolabe,lamp],41:[banner,swords,banner],
    43:[nameless,mirror,mirror,brazier,brazier],44:[sundered,swords,swords,banner,banner],
    45:[empty,lamp,lamp,brazier,brazier],46:[banner,banner],47:[chest,cabinet,swords,cabinet],
    48:[banner,banner,banner],49:[astrolabe,brazier,lamp,mirror],50:[astrolabe],
    51:[fountain,brazier,brazier],52:[dispatch,cabinet,cabinet,dispatch],53:[nameless,banner],54:[chest,cabinet,lamp],
    55:[drugs,drugs,dispatch],56:[lamp,lamp,lamp,lamp],57:[store,store,store,dispatch,store],
    58:[banner],59:[dispatch,lamp,store],60:[astrolabe,mirror],61:[tapestry,tapestry,dispatch,chest],
    62:[mirror,mirror],64:[lamp,store,chest],65:[lamp],66:[mirror,lamp],67:[dispatch,swords],
    68:[chest],69:[swords,chest,swords],70:[brazier,lamp],71:[banner,banner],72:[tapestry,lamp],
    73:[swords,dispatch,banner],74:[tapestry,banner,tapestry],75:[chest,swords,tapestry],76:[lamp,banner],
    77:[swords],78:[banner,swords],79:[swords,[banner,-.5,1.5],dispatch,cabinet,swords],
    80:[chest],81:[swords,chest,chest],82:[lamp,swords],83:[store],84:[banner,lamp],
    85:dinner,86:[feast,store,store,drugs],87:[swords,chest,store],88:[lamp,feast],
    89:[lamp],90:[banner,mirror],91:[swords,dispatch],92:[chest],93:[coronet,chest,chest,lamp,lamp],
    94:[lamp,coronet],95:[swords],96:[banner,lamp],98:[mirror,banner,lamp],
    99:[chest,swords,mirror],100:[lamp],101:[banner],102:[lamp,mirror],103:[swords,dispatch],
    104:[mirror,tapestry,chest],105:[bed,[chest,-.5,1.5],[lamp,-.5,.5],[lamp,1.5,.5],mirror,drugs,tapestry],
    106:[lamp,drugs],107:[banner],108:[brazier],109:[swords,banner,dispatch],110:[fountain,mirror,lamp],
    111:[chest,swords,lamp],112:[brazier,astrolabe],114:[banner,lamp],115:[swords,lamp,dispatch],
    116:[chest],117:[swords,chest,banner]
  }
  const spots=[[.5,1.5],[-2.5,1.5],[2.5,1.5],[-2.5,-1.5],[2.5,-1.5],[-1.5,3.5],[1.5,3.5]]
  for(const [id,items] of Object.entries(rooms)){
    const room=layout.zones.get(+id)
    const lever=layout.survey.devices.find(g=>g.id===+id)?.trigger
    const floor=room.cells.filter(t=>!t.step&&t!==lever)
    const keys=new Set(floor.map(t=>t.i+256*t.j))
    // A corner shared by four flat bays can take a 4.86 m canopy while
    // retaining 1.37 m either side of every walk line, even around a bend.
    const corners=floor.filter(t=>[1,256,257].every(d=>keys.has(t.i+256*t.j+d)))
    for(const [k,item] of items.entries()){
      if(!corners.length)break
      const [model,a,b,yaw]=Array.isArray(item)?item:[item,...spots[k]]
      const cost=t=>Math.hypot(t.i+.5-room.i-a,t.j+.5-room.j-b)
      const cell=corners.reduce((best,t)=>cost(t)<cost(best)?t:best)
      corners.splice(corners.indexOf(cell),1)
      const angle=yaw??(Math.abs(a)>Math.abs(b)?-Math.sign(a)*q:b>0?0:PI)
      const x=cell.x+3.8,z=cell.z-3.8,y=cell.h
      const local=front(put,x,y,z,angle)
      const p=(g,mat,u,v,k,w,h,d,c,r,rx,rz)=>local(g,mat,u,v,k,w,h,d,c,r,rx,rz,Math.max(w,h,d)<.45?22:51)
      p.light=h=>lanterns.push(V(x,y+h,z))
      const [w,d,h]=model(p)
      Object.assign(layout.block(x,z,w,d,h),{layer:y,angle})
    }
  }
}
