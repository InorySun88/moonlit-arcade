import {PI,cos,sin,grid,join,tube} from './geometry.js'

const sides=[-1,1],q=PI/2,bay=7.6
const brass=0xc38446,gold=0xffce76,bronze=0x845129,black=0x221820,lead=0x393746,oak=0x663729
const white=0xffffff,ivory=0xfbe8c8,pearl=0xc5cedd,carpet=0x853347,slate=0x525977,teal=0x32736e
const silk=[0x1d3054,0x842538,0x382839,0x317674,0xe2c99d,0x71376c]

// Every fitting is mounted on its own bay, including the support and collision
// footprint. Wall panels face +Z locally and are listed north, east, south, west.
export function furnishRooms(parts,models){
  const {layout,craft,m,kit:k,cube,drum,plane,disc,cap}=parts
  const {at,medallion,panel,standard,candle,cabinet,chart,orrery,folio,lectern,lilies,angel,
    pavement,scrollBin,drop,hoop,wire,ball,timber,velvet,inlay,hot}=craft
  const {candelabrum,spring,font,wheel,aquamanile,bell,winch,hammer,bier,tablet,ledger,chemise,
    oils,mortar,spout,gargoyle,wings,sphere,pipes,casement,loom,stall,vane,vigil,archive,scrolls,
    bolts,foundry,mirror,clock,ropes,bed,pedals,censer}=models
  const metal=m.bronze

  function astrolabe(p){
    cabinet(p,0,0,4.13,1.16,1.671,4)
    orrery(p,0,1.16,0,1.207)
    for(const s of sides){
      candle(p,s*1.654,1.162,-.088,.54)
      p(drum,m.plain,s*1.491,1.243,.494,.083,.935,.083,ivory,0,0,q)
    }
    p.light(.71,2.414,1.153)
    return [2.174,1.217,4.117]
  }
  function plans(p){
    cabinet(p,0,0,4.45,1.269,1.59,4)
    chart(p,p.banner===5?5:p.id%2?4:6,-.616,1.476,-.409,2.392,1.793)
    panel(p,4,-.441,1.277,.193,2.081,.986,ivory,.06,-q)
    scrollBin(p,1.583,1.279,-.148)
    for(const s of sides)candle(p,s*1.89,1.27,.491,s>0?.36:.67)
    p.light(0,2.29,.978)
    return [2.34,.935,3.542]
  }
  function casework(p){
    cabinet(p,0,0,4.713,1.24,1.56,5)
    p(timber,inlay,0,2.439,-.537,4.39,2.579,.217,white)
    for(const s of sides){
      p(k.clusteredPier,m.plain,s*2.207,1.16,0,.147,2.693,.151,oak)
      p(k.pinnacle,metal,s*2.207,3.846,0,.133,.941,.159,gold)
      for(let j=0;j<4;j++){
        const v=1.428+.573*j
        p(timber,inlay,s*1.496,v,-.212,1.194,.104,.662,ivory)
        for(let i=0;i<3;i++){
          const u=s*(1.119+.379*i)
          p(cube,m.plain,u,v+.272,-.14,.353,.414,.449,0x502c2a)
          p(cube,metal,u,v+.316,.103,.171,.1,.041,brass)
          p(drop,metal,u,v+.238,.147,.042,.041,.045,gold)
        }
      }
    }
    p(timber,inlay,0,3.831,-.213,4.601,.199,.849,white)
    p(k.lancetHood,metal,0,3.894,.289,1.605,1.016,.157,brass)
    panel(p,10,0,2.93,-.393,1.594,1.382)
    folio(p,0,1.254,.193,1.426,.7)
    for(const s of sides)candle(p,s*1.591,1.247,.527,.467)
    p.light(0,2.52,.919)
    return [2.468,.935,4.909]
  }
  function tabernacle(p){
    if(p.id===3){
      p(k.archivolt,m.edge,0,.19,-.498,2.403,7.76,.538,pearl)
      p(k.giltRib,metal,0,.243,-.378,2.41,7.703,.094,gold)
      for(const s of sides){
        p(k.ogive,m.edge,1.687*s,1.227,-.396,.497,4.372,.367,slate)
        p(k.giltRib,metal,1.687*s,1.24,-.251,.486,4.33,.222,gold)
        p(k.moon,metal,1.683*s,4.207,-.254,.322,.341,.316,gold)
        for(let j=0;j<7;j++)p(cube,metal,1.684*s,3.742-j*.162,-.261,.47+.182*cos(j*5),.026,.033,brass)
      }
      medallion(p,12,0,5.977,-.302,.727)
    }
    cabinet(p,0,0,4.33,1.17,1.647,4)
    p(k.ogive,m.plain,0,1.137,0,1.109,3.571,.546,black)
    p(k.archivolt,metal,0,1.19,.123,1.148,3.617,.321,brass)
    p(k.giltRib,metal,0,1.19,.158,1.069,3.511,.077,gold)
    medallion(p,14,0,3.346,.101,.691)
    p(k.pinnacle,metal,0,4.811,0,.161,.702,.167,gold)
    for(const s of sides){
      p(drum,metal,s*1.169,2.692,.04,.104,3.011,.112,brass)
      p(k.pinnacle,metal,s*1.168,4.036,.034,.157,.816,.159,gold)
      for(let i=0;i<5;i++){
        const u=s*(1.419+(i%3)*.231)
        candle(p,u,1.176,i<3?-.344:.103,.697+.205*cos(i*5))
      }
      p.candles(s*1.724,1.193,.543,4,.276)
    }
    p(k.lampBell,metal,0,1.219,.219,1.938,1.131,1.938,brass)
    p(drum,m.plain,0,1.931,.223,.247,.892,.247,ivory)
    p(drop,m.glow,0,2.619,.217,.13,.296,.13,hot)
    p(velvet,inlay,0,.675,.852,1.828,1.016,.065,white)
    panel(p,10,0,.651,.891,1.103,.971)
    p.light(0,2.758,.877)
    return [2.29,.935,p.id===3?8.24:5.537]
  }
  function candleChoir(p){
    cabinet(p,0,0,4.86,1.093,1.947,5)
    for(let i=0;i<3;i++){
      const u=-.553*i+.552,y=1.209+i*.417
      p(timber,inlay,0,y-.109,u,4.818,.214,.549,ivory)
      p(cube,metal,0,y,u,4.749,.052,.512,brass)
      if(i)p(timber,inlay,0,1.091+i*.19,u,4.711,i*.391,.511,ivory)
      for(let j=-6;j<=6;j++)candle(p,j*.337,y+.031,u,.31+.12*i+.21*cos(j*3.21+i))
    }
    p(k.ogive,metal,0,2.049,-.671,1.037,2.467,.17,bronze)
    p(k.archivolt,metal,0,2.011,-.537,1.138,2.69,.23,gold)
    medallion(p,15,0,3.147,-.512,.69)
    for(const s of sides){
      p(k.pinnacle,metal,1.125*s,2.019,-.619,.213,1.983,.202,gold)
      p.candles(1.206*s,1.237,.743,3,.223)
    }
    p.light(0,2.39,.114)
    return [2.554,1.082,4.87]
  }
  function balance(p){
    cabinet(p,0,0,4.292,1.214,1.644,4)
    p(k.abacus,metal,0,1.223,0,.417,.294,.417,bronze)
    p(k.cornerShaft,metal,0,1.464,0,.086,2.017,.09,gold)
    p(k.pinnacle,metal,0,3.438,0,.149,.57,.153,brass)
    p(cube,metal,0,3.012,0,2.516,.084,.141,brass,0,0,.119)
    p(wire,metal,0,3.027,.107,.209,.209,.891,gold)
    for(const s of sides){
      const x=s*1.081,y=1.946+s*.128
      for(const d of sides)p(cube,metal,x+d*.247,y+.566,0,.021,1.146,.023,gold,0,0,d*.428)
      p(k.basin,metal,x,y,0,.463,.251,.452,brass)
      for(let j=0;j<3;j++){
        const h=.109*j
        p(drum,metal,1.832*s,1.261+h,.395,.177,.106,.177,j%2?brass:gold)
        p(drum,metal,x+j*.08-.08,y+.174+j*.046,0,.118,.081,.119,s>0?gold:pearl)
      }
      candle(p,1.748*s,1.226,-.259,.636)
    }
    panel(p,5,-.147,1.224,.553,1.386,.473,white,.043,-q)
    p.light(.156,2.919,1.31)
    return [2.281,.947,4.009]
  }

  // A lower counter on either side of a principal shrine or workshop.
  // Each stock uses solid objects above a carved cupboard, in the same
  // orientation as the main fitting and clear of the next crossing.
  function counter(p){
    const {id,banner,stock}=p
    cabinet(p,0,0,4.687,1.244,1.483,4)
    if(stock===0){
      for(let j=0;j<2;j++){
        const v=1.251+j*.353
        if(j)p(timber,inlay,0,1.419,-.302,4.331,.338,.659,ivory)
        for(let i=-4;i<=4;i++)candle(p,i*.408,v,.341-j*.644,.228+.147*(1+sin(i*3.192+j)))
      }
      p.candles(0,1.616,-.403,3,.259)
    }else if(stock===1){
      chart(p,id%3+4,-.918,1.537,-.37,2.09,1.456)
      folio(p,.874,1.26,.044,1.618,.381)
      candle(p,1.968,1.245,.097,.553)
      candle(p,-1.513,1.245,.357,.318)
      p.light(.49,2.327,.846)
    }else if(stock===2){
      p(timber,inlay,0,2.697,-.568,4.366,2.907,.167,ivory)
      for(let i=0;i<4;i++){
        const y=1.288+i*.892
        p(timber,inlay,0,y,-.138,4.554,.11,.987,white)
        p(cube,metal,0,y,.364,4.571,.047,.047,brass)
        if(i===3)break
        for(let j=-7;j<=7;j++){
          const a=.638+.121*cos(i*4+j*5),u=.28*j
          p(cube,m.plain,u,y+.061+a/2,-.074,.252,a,.738,[0x613b33,lead,teal,carpet,oak][(j*j+id+i)%5])
          p(cube,metal,u,y+.368,.312,.227,.093,.029,gold,0,0,0,16)
        }
      }
      for(const s of sides)p(timber,inlay,s*2.212,2.698,-.064,.182,2.894,1.13,white)
    }else if(stock===3){
      for(const s of sides){
        p(timber,inlay,s*1.589,1.407,-.339,1.097,.306,.691,ivory)
        for(let i=-1;i<=1;i++){
          const u=s*1.589+i*.316
          p(drum,metal,u,1.834,-.341,.137,.567,.137,teal)
          p(drum,metal,u,2.107,-.341,.149,.07,.149,gold)
        }
        candle(p,s*1.461,1.253,.381,.477)
      }
      p(k.basin,metal,0,1.253,0,.761,.651,.762,brass)
      p(disc,m.tide,0,1.787,0,.776,.768,1,0x6edbea,0,-q)
      p.light(0,2.229,.832)
    }else if(stock===4){
      p(timber,inlay,0,2.717,-.629,4.396,2.975,.14,white)
      for(const y of [1.49,3.932])p(cube,metal,0,y,-.49,4.495,.086,.095,gold)
      for(let i=-3;i<=3;i++){
        const u=i*.546,v=2.896+.146*sin(i*5)
        p(cube,m.plain,u,v,-.308,.112,1.63,.102,0xba8863,0,0,.094*i)
        p(cube,metal,u+i*.071,v-.761,-.243,i%2?.423:.238,i%2?.219:.428,.231,i%2?brass:lead)
        p(drop,metal,u-i*.074,v+.781,-.239,.137,.121,.098,gold)
      }
      for(const s of sides){
        p.candles(1.793*s,1.247,.286,3,.328)
        p(timber,inlay,s*2.141,2.658,-.284,.191,3.011,.813,ivory)
      }
      p(timber,inlay,0,4.156,-.279,4.561,.134,.931,white)
      p.light(0,3.161,1.029)
    }else{
      for(let j=-1;j<=1;j++){
        const x=j*1.457
        p(drum,m.plain,x,1.78,0,.451,1.012,.451,j?p.color:ivory)
        for(const y of [1.267,2.267])p(drum,metal,x,y,0,.473,.085,.473,gold)
        p(k.escutcheon,metal,x,1.493,.469,.239,.568,.069,brass)
        p(k.pinnacle,metal,x,2.294,0,.44,.428,.44,brass)
        p(drum,metal,x,2.716,0,.054,.176,.054,gold)
        p(wire,metal,x,2.872,0,.112,.112,.667,gold)
        for(const s of sides)p(drum,metal,x,1.746+s*.312,0,.467,.037,.467,brass)
        p(drop,metal,x,1.751,.499,.128,.12,.081,gold)
      }
      for(const s of sides)candle(p,s*.736,1.244,.428,.461)
      p.light(0,2.639,.952)
    }
    return [2.465,.915,stock===2||stock===4?4.171:3.102]
  }
  function reservoirs(p){
    p(k.plinth,m.edge,0,0,0,2.421,.29,1.096,slate)
    p(k.plinth,metal,0,.291,0,2.341,.067,1.012,brass)
    for(let j=-1;j<=1;j++){
      const u=j*1.472
      p(drum,metal,u,1.631,0,.681,2.569,.681,j?bronze:brass)
      p(drum,metal,u,3.126,0,.497,.548,.497,lead)
      for(const y of [.466,.812,2.448,2.769])p(drum,metal,u,y,0,.718,.117,.718,gold)
      p(cube,metal,u,1.968,.662,.701,.756,.052,lead)
      p(k.sun,metal,u,1.94,.71,.276,.342,.191,gold)
      p(drum,metal,u,.949,.793,.1,.479,.1,brass,0,q)
      p(wire,metal,u,1.183,1.021,.22,.22,.61,gold)
      p(k.basin,metal,u,.331,.691,.31,.26,.31,teal)
    }
    p(drum,metal,0,3.379,0,.093,3.948,.093,brass,0,0,q)
    return [2.45,1.124,3.512]
  }
  const pall=grid(20,6,(u,v)=>{
    const x=(u-.5)*2.47,fold=Math.max(0,Math.abs(x)-.908)
    return [Math.sign(x)*Math.min(1.093,Math.abs(x))+.028*sin(v*31),.026*cos(u*32)-fold*2.733,(.5-v)*3.615]
  })
  function shroud(p){
    bier(p)
    p(pall,m.plain,0,2.212,0,1,1,1,p.id===74?0x78466c:ivory)
    const silk=p.id===74?3:9
    for(const s of sides){
      panel(p,silk,0,1.591,1.911*s,1.623,.642,ivory,s>0?0:PI)
      panel(p,silk,.862*s,1.602,0,3.511,.556,ivory,s*q)
      p(cube,metal,.931*s,1.679,0,.091,.078,3.996,gold)
    }
    p(cube,metal,0,2.289,0,.078,.036,3.581,gold)
    medallion(p,15,0,2.319,-.397,.44,-q)
    return [1.133,2.321,2.55]
  }
  const fissure=tube([[.37,3.844,.418],[.073,3.567,.418],[.209,3.223,.418],[-.247,2.651,.418],
    [-.146,2.557,.418],[-.368,2.194,.418],[-.346,1.922,.418],[-.819,1.352,.418]],.041,4,15)
  function epitaph(p){
    tablet(p)
    panel(p,p.id===8?8:11,0,1.642,.421,1.397,1.461,ivory)
    for(const s of sides){
      p(k.pinnacle,m.edge,s*1.102,1.824,0,.194,1.283,.189,pearl)
      p.candles(.567*s,.283,.446,3,.209)
    }
    if(p.id===8){
      p(fissure,m.plain,0,0,.019,1,1,1,black)
      for(const s of sides){
        const h=s===-1?2.727:1.733
        p(k.clusteredPier,m.edge,s*1.987,0,-.176,.434,h,.397,slate)
        p(k.abacus,m.edge,s*1.981,h-.107,-.182,.511,.333,.473,pearl,0,.119,-s*.227)
        p(k.ogive,m.edge,s*1.783,.077,.181,.628,1.373,.592,slate,0,0,-s*.197)
        p(k.giltRib,metal,s*1.787,.077,.195,.628,1.373,.033,brass,0,0,-s*.197)
        for(let j=0;j<4;j++)p(k.slab,m.edge,s*(1.146+j*.366),.161,.677,.192+.107*sin(j),.187,.274,pearl,j*1.37)
      }
    }else if(p.id===12){
      p(k.archivolt,m.edge,0,0,-.284,2.186,7.318,.515,pearl)
      for(const s of sides){
        p(k.clusteredPier,m.edge,2.193*s,0,-.434,.186,6.539,.214,lead)
        p(k.pinnacle,metal,s*2.195,6.533,-.434,.256,1.276,.234,brass)
        p(cube,metal,1.898*s,5.397,.082,.768,.088,.147,gold)
        p(cube,metal,2.179*s,5.397,-.188,.085,.093,.678,brass)
        for(let j=0;j<7;j++)p(wire,metal,1.596*s,5.193-j*.241,.058,.073,.171,.522,gold,j%2*q)
        for(const y of [2.818,3.619])p(k.lampBell,metal,1.596*s,y,.058,1.323,1.096,1.317,gold,0,y>3?0:PI)
        p(drop,m.glow,1.596*s,3.219,.057,.204,.429,.216,hot)
        p.light(1.596*s,3.241,.65)
      }
      for(let j=0;j<3;j++)p(k.moon,metal,0,5.101+j*.541,-.26,.227,.256,.107,gold)
    }
    return [p.id===8||p.id===12?2.568:1.42,1.058,p.id===12?7.909:4.71]
  }
  function pallRack(p){
    cabinet(p,0,0,4.818,.897,1.882)
    for(const s of sides){
      p(k.cornerShaft,m.plain,2.211*s,.873,-.674,.123,4.119,.132,oak)
      p(k.pinnacle,metal,s*2.219,4.94,-.664,.196,.987,.187,gold)
      p(k.urn,metal,1.938*s,.896,.413,1.186,1.248,1.139,brass)
      p(drum,metal,2.214*s,3.864,-.659,.133,.286,.144,gold)
      p.candles(1.479*s,.91,.428,4,.277)
    }
    p(drum,metal,0,4.337,-.446,.106,4.924,.106,gold,0,0,q)
    for(let j=-2;j<=2;j++){
      const x=j*.748,H=3.128-.283*cos(j*2.668)
      p(craft.curtain,inlay,x,4.374-H,-.426,.473,H/3.428,.928,j%2?ivory:pearl)
      for(const u of [-.244,0,.244])p(wire,metal,x+u,4.318,-.46,.149,.158,.82,brass,q)
      p(k.moon,metal,x,4.647-H,-.266,.164,.149,.207,gold)
    }
    panel(p,3,0,.912,.137,2.14,1.127,white,0,-q)
    p(velvet,inlay,0,.423,.966,2.16,.786,.084,white)
    p(k.sun,metal,0,.437,1.021,.334,.341,.118,gold)
    p.light(.612,2.481,1.274)
    return [2.551,1.089,5.964]
  }
  function shrine(p){
    p(k.plinth,m.edge,0,0,0,2.45,.37,1.027,slate)
    p(k.ogive,m.edge,0,.37,.091,1.28,4.103,.543,pearl)
    p(k.archivolt,metal,0,.371,.265,1.32,4.211,.327,brass)
    medallion(p,15,0,2.643,.233,.803)
    if(p.id===31){
      // A reliquary with a broken index finger on a gold-lined marble cuff.
      p(k.abacus,metal,0,.364,.695,.487,.398,.351,brass)
      p(ball,m.plain,0,1.112,.683,.412,.649,.207,ivory)
      for(let j=0;j<4;j++){
        const h=[.549,.705,.302,.397][j],x=(j-1.5)*.181
        p(ball,m.plain,x,1.529+h*.42,.713,.107,h*.598,.106,ivory,0,.131,-x*.396)
        if(j===2)p(drum,metal,x,1.762,.734,.112,.063,.113,brass)
      }
      p(ball,m.plain,.389,1.199,.743,.141,.357,.152,ivory,0,.156,-.625)
      p(wire,metal,0,1.943,.533,.711,.712,.61,gold)
      for(const s of sides)p(s>0?k.pinion:k.leftPinion,m.plain,1.274*s,.413,-.428,1.051,4.919,.991,pearl,0,0,-.192*s)
    }else if(p.id===73){
      p(craft.curtain,inlay,0,1.252,.361,1.215,.903,.992,0xa8b2d4)
      p(drum,metal,0,4.337,.348,.067,2.556,.067,gold,0,0,q)
      for(const s of sides)p(k.cornerShaft,metal,s*1.152,.318,.333,.081,4.106,.081,brass)
      medallion(p,14,0,3.432,.489,.437)
    }
    for(const s of sides){
      for(let j=0;j<4;j++){
        p(s<0?k.leftPinion:k.pinion,m.edge,s*.641,.531,-j*.131,.892,2.579+.56*j,.794,ivory,0,0,-s*.229)
      }
      p.candles(s*1.831,.37,.234,6,.397)
    }
    return [2.498,1.073,p.id===31?5.507:4.783]
  }
  function grille(p){
    const iron=p.id===72
    p(k.ogive,m.plain,0,0,0,2.207,6.853,.489,black)
    p(k.archivolt,m.edge,0,0,.234,2.233,6.91,.662,pearl)
    p(k.giltRib,metal,0,0,.267,2.197,6.819,.067,gold)
    for(let i=-5;i<=5;i++){
      const x=i*.373,H=6.222-Math.abs(i)*.338
      p(cube,metal,x,H*.5,.15,.071,H,.078,iron?lead:brass)
      p(k.grilleSpike,metal,x,H,.174,.88,.83,.881,gold)
    }
    for(const y of [.57,1.265,3.873,4.31])p(cube,metal,0,y,.211,4.114,.114,.177,brass)
    medallion(p,iron?15:14,0,3.5,.319,1.102)
    if(iron){
      for(let i=0;i<12;i++){
        const a=i*PI/6
        p(ball,metal,1.274*sin(a),3.5+1.274*cos(a),.344,.177,.293,.088,carpet,0,0,-a)
        p(drop,metal,1.591*sin(a),3.5+1.591*cos(a),.344,.069,.168,.061,gold,0,0,-a)
      }
      for(const s of sides)p(k.scrollFillet,metal,1.193*s,1.516,.358,.971,3.011,.141,brass,s<0?PI:0)
    }
    for(const s of sides){
      p(k.volute,metal,1.086*s,1.496,.303,.774,1.636,.103,brass,s<0?PI:0)
      p.candles(s*1.648,.01,.84,5,.35)
    }
    return [2.462,1.166,7.274]
  }

  const water=0x288c9c
  function culvert(p){
    p(cube,m.stone,0,.418,0,6.688,.836,2.631,slate)
    p(cube,m.edge,0,.891,0,6.741,.156,2.727,pearl)
    p(cube,metal,0,.876,1.377,6.725,.061,.065,brass)
    for(let j=-1;j<=1;j++){
      const u=j*1.987
      p(k.ogive,m.plain,u,.017,1.324,.716,.749,.069,black)
      p(k.archivolt,m.edge,u,.022,1.418,.742,.768,.16,slate)
      p(k.giltRib,metal,u,.022,1.431,.732,.751,.045,brass)
      p(plane,m.tide,u,.186,1.337,1.304,.327,1,water)
      p(plane,m.tide,u,.022,1.858,1.296,1.062,1,water,0,-q)
      for(let i=-2;i<=2;i++){
        const x=u+i*.259
        p(cube,metal,x,.271,1.455,.058,.533,.057,teal)
        p(cube,metal,x,.034,1.893,.047,.022,1.037,teal)
      }
    }
    p(cube,m.edge,0,.026,2.438,5.718,.048,.123,slate)
  }
  function sluice(p){
    wheel(p)
    for(const s of sides){
      const u=s*2.092
      p(k.clusteredPier,m.edge,u,.192,-.41,.188,4.862,.181,slate)
      p(drum,metal,u,2.911,-.191,.139,4.101,.142,brass)
      p(k.pinnacle,metal,u,4.94,-.411,.193,1.296,.193,gold)
    }
    p(timber,inlay,0,4.93,-.366,4.734,.325,.516,ivory)
    p(drum,metal,0,4.66,-.061,.116,4.33,.116,teal,0,0,q)
    p(k.basin,metal,0,.25,.554,1.583,.588,.591,brass)
    p(plane,m.tide,0,.722,.661,2.954,.906,1,water,0,-q)
    for(let i=0;i<5;i++)p(drum,m.tide,-1.193+.164*i,1.169,.899,.07,.963-.052*i,.072,water)
    p.light(1.92,3.917,1.519)
    return [2.413,1.386,6.262]
  }
  function beast(p){
    p(k.clusteredPier,m.edge,0,.011,-.627,.933,4.389,.44,slate)
    gargoyle(p,3.226,-1.147)
    p(k.basin,metal,0,.094,.148,1.717,1.303,.977,teal)
    p(disc,m.tide,0,1.161,.154,1.728,.999,1,water,0,-q)
    p(drum,m.tide,0,2.107,.974,.193,1.916,.179,water)
    for(const s of sides){
      p(drum,metal,1.616*s,2.069,-.071,.098,3.977,.103,brass)
      candle(p,1.612*s,4.051,-.071,.718)
    }
    p.light(0,4.113,1.674)
    return [2.453,1.351,5.969]
  }
  function wingedFont(p){
    p(k.basin,m.edge,0,.084,0,1.926,1.147,1.031,pearl)
    p(disc,m.tide,0,1.056,0,1.944,1.036,1,water,0,-q)
    p(k.clusteredPier,metal,0,.42,-.221,.469,1.732,.457,teal)
    p(k.basin,metal,0,1.597,-.156,1.272,.698,.873,brass)
    p(disc,m.tide,0,2.186,-.156,1.306,.876,1,water,0,-q)
    p(ball,metal,0,2.944,-.213,.641,.848,.491,teal)
    p(ball,metal,0,3.729,.072,.417,.587,.524,brass)
    p(ball,metal,0,3.493,.498,.362,.298,.47,teal)
    for(const s of sides){
      p(k.pinnacle,metal,s*.346,4.021,-.068,.171,.564,.208,teal,0,0,-s*.286)
      p(drop,m.glow,.247*s,3.817,.531,.068,.066,.067,hot)
      for(let i=0;i<4;i++)p(s<0?k.leftPinion:k.pinion,metal,s*.361,2.529,-.143-i*.157,.888,1.236+i*.339,1.049,brass,0,0,-s*.447)
      p(drum,m.tide,1.211*s,1.59,.048,.073,1.134,.073,water)
    }
    p(drum,m.tide,0,2.697,.625,.105,1.179,.109,water)
    p.light(0,4.614,1.76)
    return [2.339,1.274,5.109]
  }
  function bellSpring(p){
    bell(p)
    p(k.basin,m.edge,0,.311,.147,1.129,.691,.888,pearl)
    p(disc,m.tide,0,.912,.147,1.147,.88,1,water,0,-q)
    for(const s of sides)p(drum,m.tide,.692*s,1.146,.707,.072,.576,.072,water)
    medallion(p,14,0,4.134,.348,.46)
    p.light(.764,2.829,1.911)
    return [2.214,1.274,5.46]
  }
  function starBell(p){
    bell(p)
    for(let i=-3;i<=3;i++){
      const u=i*.39,y=.654+.216*Math.abs(i)
      const v=1.564-y
      p(drum,metal,u,y+.5*v,.994,.022,v,.023,gold)
      p(i%2?k.star:k.moon,metal,u,y,.994,.143,.144,.061,i%2?gold:pearl)
    }
    for(const s of sides){
      p(k.leftPinion,metal,.268*s,3.546,.578,.596,.368,.667,pearl)
      p(k.pinion,metal,.268*s,3.546,.578,.596,.368,.667,pearl)
      p.candles(1.551*s,.295,.67,4,.347)
    }
    medallion(p,15,0,4.244,.372,.508)
    return [2.174,1.25,5.44]
  }
  function wax(p){
    p(k.plinth,m.edge,0,0,0,1.79,.334,1.722,lead)
    p(k.basin,metal,0,.353,0,1.279,1.452,1.277,brass)
    p(disc,m.plain,0,1.551,0,1.319,1.318,1,ivory,0,-q)
    p(drum,m.plain,.33,2.331,.066,.091,2.47,.091,oak,0,0,-.471)
    p(drum,metal,.827,3.3,.068,.103,.241,.106,gold,0,0,-.471)
    for(let i=0;i<7;i++){
      const a=i*.736,d=1.337+.08*cos(i)
      p(drum,m.plain,d*sin(a),1.269,d*cos(a),.061,.52+.47*sin(i*3),.071,ivory)
    }
    for(const s of sides)p.candles(s*1.319,.347,1.267,6,.381)
    return [1.819,1.739,3.584]
  }
  function sieve(p){
    cabinet(p,0,0,4.452,1.007,1.756)
    for(let j=-1;j<=1;j++){
      const u=j*1.449
      p(drum,metal,u,1.288,0,.629,.537,.629,teal)
      p(disc,m.plain,u,1.566,0,.626,.626,1,p.id===25?ivory:0xc49758,0,-q)
      p(hoop,metal,u,1.584,0,.661,.661,1,gold,0,-q)
      for(let i=-3;i<=3;i++){
        const span=Math.sqrt(.382-i*i*.024)*2
        for(const r of [0,q])p(cube,metal,u+i*.156*cos(r),1.61,i*.156*sin(r),.041,.041,span,bronze,r)
        if(p.id===25){
          const a=i*.814+j*.351
          p(drum,m.plain,u+.422*sin(a),1.709,.367*cos(a),.037,.444,.037,ivory,a,0,q)
        }
      }
    }
    return [2.329,.991,1.829]
  }
  function gauges(p){
    cabinet(p,0,0,4.512,1.099,1.813,4)
    p(timber,inlay,0,2.797,-.613,4.211,3.533,.211,white)
    for(const s of sides){
      const x=s*1.801,h=1.384+.747*(.99+sin(p.id+s))
      p(drum,metal,x,3.021,-.257,.194,3.848,.201,teal)
      p(drum,m.tide,x,1.091+h/2,-.113,.087,h,.091,water)
      for(const y of [1.227,3.181,4.36,4.782])p(drum,metal,x,y,-.249,.234,.087,.234,gold)
      for(let i=0;i<13;i++)p(cube,metal,x-.236*s,1.472+i*.236,-.118,i%3?.173:.329,.041,.082,pearl)
      p(drum,metal,x*.676,1.164,.731,.139,.512,.141,brass,0,q)
      p(k.windlass,metal,x*.676,1.166,1.049,.892,.896,.587,teal)
      p(wire,metal,x*.676,1.166,1.102,.494,.494,1,gold)
    }
    medallion(p,13,0,3.312,-.421,1.213)
    p(cube,metal,0,3.312,-.273,.076,2.238,.104,gold,0,0,.217*p.id)
    p(drum,metal,0,3.312,-.222,.158,.159,.157,bronze,0,q)
    p(k.basin,metal,0,1.097,.233,.763,.611,.613,brass)
    p(disc,m.tide,0,1.617,.237,.781,.634,1,water,0,-q)
    p(drum,m.tide,0,1.836,.108,.052,.417,.051,water)
    p(drum,metal,0,2.039,-.164,.117,.784,.119,teal,0,q)
    p.light(0,2.22,1.076)
    return [2.379,1.177,4.951]
  }
  function filter(p){
    cabinet(p,0,0,4.33,.97,1.62,4)
    for(let j=-1;j<=1;j++){
      const u=j*1.293
      p(drum,m.plain,u,2.509,-.072,.526,3.027,.526,pearl)
      for(const y of [1.123,1.571,3.561,4.01])p(drum,metal,u,y,-.072,.561,.107,.561,brass)
      for(let i=0;i<6;i++){
        const a=i*PI/3
        p(cube,metal,u+.533*sin(a),2.511,.533*cos(a)-.072,.047,2.9,.043,teal,a)
      }
    }
    p(drum,metal,0,4.283,-.072,.128,4.141,.128,gold,0,0,q)
    return [2.268,.948,4.458]
  }
  function tideGlass(p){
    mirror(p)
    p(disc,m.tide,0,2.413,.157,1.198,1.747,1,0x428495)
    p(hoop,metal,0,2.398,.191,.976,1.524,1,gold)
    p(k.moon,metal,0,2.331,.297,.432,.598,.149,pearl)
    p.light(0,2.17,.837)
    return [1.71,.88,5.419]
  }

  function moonPool(p){
    p(k.plinth,m.edge,0,0,0,2.377,.263,1.749,slate)
    p(k.plinth,metal,0,.262,0,2.351,.109,1.694,brass)
    p(k.ogive,m.plain,0,.37,-.812,2.192,6.679,.276,0x192434)
    p(k.archivolt,m.edge,0,.373,-.751,2.163,6.752,.399,slate)
    p(k.giltRib,metal,0,.373,-.562,2.164,6.719,.161,gold)
    medallion(p.offset(0,0,-1.024,PI),14,0,3.714,0,1.846)
    for(const s of sides)standard(p,s*1.903,1.387,-1.071,2.607,5,.469)
    p(disc,m.tide,0,3.718,-.513,1.859,1.862,1,0x6eeaed)
    for(const r of [1.518,1.891])p(hoop,metal,0,3.719,-.47,r,r,1,gold)
    for(let j=0;j<16;j++){
      const a=j*PI/8
      p(drop,metal,1.703*sin(a),3.719+1.703*cos(a),-.444,.083,.161,.066,gold,0,0,-a)
    }
    p(k.moon,metal,0,3.72,-.418,1.011,1.017,.174,pearl)
    p(k.star,m.glow,.228,3.719,-.302,.476,.475,.123,0x89d2ea)
    p(k.sun,metal,0,6.021,-.518,.412,.741,.196,gold)
    p(k.basin,m.edge,0,.371,.331,1.476,1.133,1.068,pearl)
    p(disc,m.tide,0,1.311,.331,1.52,1.078,1,water,0,-q)
    for(const j of [-1,0,1]){
      const u=j*.589
      p(drum,metal,u,1.679,-.285,.132,.856,.131,brass,0,q)
      p(drum,m.tide,u,1.47,.149,.074,.381,.074,water)
      p(hoop,m.tide,u,1.329,.149,.228,.221,1,0x78ccec,0,-q)
    }
    for(const s of sides){
      p(k.pinnacle,metal,s*2.123,3.869,-.788,.226,1.236,.256,gold)
      craft.candlestand(p,1.913*s,.37,.379,1.888)
      p.candles(s*1.739,.379,1.079,4,.366)
    }
    p.light(0,2.397,1.172)
    return [2.428,1.776,7.177]
  }

  function silverPress(p){
    cabinet(p,0,0,4.273,1.119,1.686,4)
    p(timber,inlay,0,2.666,-.583,4.247,3.111,.229,white)
    for(const s of sides){
      p(k.clusteredPier,m.edge,s*2.026,1.101,-.121,.178,3.173,.184,pearl)
      p(k.pinnacle,metal,s*2.026,4.241,-.118,.187,.927,.181,brass)
      p(k.lancetHood,metal,s*.933,1.208,-.227,.926,2.976,.187,pearl)
      panel(p,9,s*.944,3.238,-.441,1.726,1.713)
      medallion(p,15,s*.944,3.416,-.327,.503)
      candle(p,s*1.791,1.129,.603,.657)
    }
    for(let j=0;j<3;j++)for(let i=-2;i<=2;i++){
      const u=i*.715,y=1.363+.403*j
      p(cube,metal,u,y,-.094,.677,.361,.778,slate)
      p(cube,metal,u,y,.307,.604,.288,.051,pearl)
      p(cube,metal,u,y+.04,.342,.274,.089,.035,bronze)
      p(wire,metal,u,y-.059,.376,.082,.08,.489,gold)
    }
    p(timber,inlay,0,4.22,-.259,4.396,.188,.935,ivory)
    p(k.crownMark,metal,0,4.513,-.24,.65,.651,.283,gold)
    for(let i=-3;i<=3;i++){
      const x=i*.433
      for(let n=0;n<3+Math.floor(2*sin(i*4));n++)p(drum,metal,x,1.156+n*.051,.624,.158,.041,.158,pearl)
    }
    p.light(0,2.698,1.103)
    return [2.272,.963,5.321]
  }

  function shell(p){
    p(k.plinth,m.edge,0,0,0,2.372,.352,1.307,slate)
    for(const s of sides){
      p(timber,inlay,s*1.716,2.576,-.19,.447,4.731,.643,ivory)
      p(k.pinnacle,metal,s*1.716,4.939,-.191,.258,1.457,.272,gold)
      p(cube,metal,s*1.193,4.109,-.191,.183,1.864,.312,brass,0,0,s*.656)
      for(const y of [.536,3.991,4.851])p(k.plinth,metal,1.716*s,y,-.19,.336,.168,.431,gold)
      p.candles(s*1.912,.361,.694,3,.255)
    }
    p(timber,inlay,0,4.758,-.184,4.663,.398,.657,ivory)
    p(drum,metal,0,4.221,0,.187,1.049,.187,brass)
    craft.bourdon(p.offset(0,1.552,0),1.223,p.id===107||p.id===39)
    medallion(p,14,0,4.801,.228,.416)
    return [2.424,1.318,6.471]
  }
  function chimes(p){
    cabinet(p,0,0,4.648,1.056,1.84)
    for(let i=-2;i<=2;i++){
      const u=i*.888,r=.391-.043*Math.abs(i)
      p(drum,metal,u,2.337,0,.039,1.624,.039,brass)
      p(k.lampBell,metal,u,1.801+.206*cos(i*4),0,r*2.78,1.86,r*2.78,i%2?teal:brass)
      p(drop,metal,u,1.698+.206*cos(i*4),0,.147,.182,.149,gold)
      p(k.grilleSpike,metal,u,3.186,0,.73,.573,.71,gold)
    }
    p(timber,inlay,0,3.162,0,4.658,.212,.272,white)
    for(const s of sides){
      p(timber,inlay,s*2.218,2.236,0,.214,2.427,.289,white)
      p(drum,metal,s*2.218,2.148,.164,.042,1.983,.044,gold)
    }
    folio(p,0,1.061,.404,1.412,.264)
    p.light(0,2.166,1.509)
    return [2.438,1.122,3.681]
  }
  function clappers(p){
    p(k.plinth,m.edge,0,.011,0,2.413,.254,1.024,slate)
    for(const s of sides){
      p(timber,inlay,s*2.112,2.662,0,.327,4.847,.621,ivory)
      p(k.pinnacle,metal,s*2.109,5.094,0,.182,.936,.21,brass)
      for(const y of [.286,1.091,4.64])p(k.plinth,metal,s*2.11,y,0,.237,.163,.384,brass)
    }
    p(timber,inlay,0,4.774,0,4.656,.282,.592,white)
    p(timber,inlay,0,1.222,-.282,4.171,.227,.16,ivory)
    for(let i=-2;i<=2;i++){
      const u=.753*i,h=2.871+.463*cos(i*.898+.142*p.id)+.178*i
      p(k.link,metal,u,4.56,.059,.452,.654,.754,gold)
      p(drum,metal,u,4.177-h/2,.136,.085,h,.082,i%2?bronze:lead)
      p(ball,metal,u,4.177-h,.136,.334,.392,.322,i%2?brass:teal)
      for(const y of [4.167,4.611-h])p(drum,metal,u,y,.136,.138,.163,.137,gold)
      p(drop,metal,u,3.679-h,.136,.084,.16,.078,gold)
    }
    for(const s of sides)candle(p,s*1.813,.264,.672,.497)
    p.light(0,2.614,1.126)
    return [2.446,1.029,6.117]
  }
  function hoist(p){
    p(k.plinth,m.edge,0,0,0,2.324,.347,1.167,slate)
    for(const s of sides){
      p(timber,inlay,1.842*s,2.716,0,.311,4.976,.44,white)
      for(const y of [.51,1.372,3.922,5.091])p(k.plinth,metal,s*1.845,y,0,.251,.129,.283,gold)
      p(k.ratchet,metal,s*1.451,2.031,0,2.813,2.813,2.713,brass,q)
      p(k.windlass,metal,s*1.352,4.894,.423,1.598,1.598,1.299,brass)
    }
    p(timber,inlay,0,4.902,0,4.491,.337,.619,white)
    p(drum,metal,0,2.047,0,.198,4.246,.201,brass,0,0,q)
    for(let i=-10;i<=10;i++)p(drum,m.plain,i*.125,2.036,0,1.012,.121,1.013,i%2?0x985e31:0xbf8b54,0,0,q)
    for(const s of sides){
      p(drum,m.plain,s*1.024,3.379,1.024,.062,3.02,.063,0xc89258)
      p(drum,m.plain,s*1.624,3.067,.996,.057,3.691,.054,0xc89258)
      p(k.link,metal,s*1.624,1.11,.992,.436,.586,.665,gold)
    }
    p.light(.291,3.318,1.353)
    return [2.346,1.241,5.56]
  }
  function forge(p){
    cabinet(p,0,0,4.439,.927,1.776)
    p(k.basin,metal,0,.919,0,1.211,.951,.836,lead)
    p(disc,m.glow,0,1.689,0,1.212,.806,1,0xff712c,0,-q)
    for(const s of sides){
      p(k.clusteredPier,m.edge,s*1.862,.926,-.074,.196,3.583,.22,slate)
      p(k.ratchet,metal,s*1.668,3.414,.177,1.672,1.672,.986,brass)
      p(drum,metal,s*.742,3.566,0,.061,1.361,.061,brass,0,0,-s*.256)
      p.candles(1.712*s,.933,.559,4,.261)
    }
    p(timber,inlay,0,4.441,0,4.336,.376,.517,white)
    p(k.basin,metal,0,2.241,0,.863,.791,.79,bronze,0,.296)
    p(drum,m.glow,0,2.227,.619,.052,1.021,.049,hot)
    p.light(0,2.481,1.09)
    return [2.386,1.092,4.721]
  }
  function watch(p){
    stall(p)
    const top=5.24
    p(velvet,inlay,0,top,-.023,4.677,.229,2.474,ivory)
    for(const s of sides){
      p(k.cornerShaft,m.edge,s*2.021,0,-.962,.168,top,.166,slate)
      p(k.cornerShaft,metal,s*2.021,0,.991,.083,top,.097,brass)
      p(k.pinnacle,metal,s*2.02,top+.115,-.924,.218,.881,.216,brass)
      standard(p,s*1.669,1.382,-.719,3.617,1,.638)
    }
    for(let i=-4;i<=4;i++){
      const x=i*.495
      p(k.garnet,metal,x,4.733,1.139,.263,.472,.101,brass)
      p(k.star,metal,x,5.231,1.242,.126,.124,.052,gold)
    }
    p.light(.428,3.174,.651)
    return [2.428,1.381,6.362]
  }
  function wingBell(p){
    p(k.plinth,m.edge,0,0,0,2.456,.369,1.308,slate)
    p(k.plinth,metal,0,.366,0,1.081,.774,.993,brass)
    craft.bourdon(p.offset(0,1.132,0),1.04,true)
    p(wire,metal,0,2.831,-.639,1.744,1.726,1.051,gold)
    for(const s of sides){
      for(let i=0;i<5;i++){
        const len=.859+i*(s>0?.849:.367)
        p(s<0?k.leftPinion:k.pinion,m.edge,s*.648,1.261,-.161*i,1.04,len,.992,pearl,0,0,-s*(.641-.108*i))
      }
      p.candles(s*1.611,.371,.739,4,.314)
    }
    return [2.469,1.318,5.715]
  }
  function stoneSeal(p){
    p(k.ogive,m.edge,0,.01,.086,2.157,6.384,.822,slate)
    for(const [a,w,H] of [[.29,2.157,6.443],[.38,1.856,6.049]]){
      p(k.archivolt,m.edge,0,.042,a,w,H,.793,pearl)
      p(k.giltRib,metal,0,.044,a+.067,w,H,.109,gold)
    }
    p(cube,metal,0,2.933,.132,.055,5.769,.067,brass)
    medallion(p,14,0,3.261,.283,1.306)
    for(const s of sides){
      p(cube,metal,s*.788,3.191,.354,.111,3.585,.081,brass,0,0,-s*.827)
      p(k.garnet,m.glow,s*1.59,1.321,.504,.087,1.132,.109,hot)
      p.candles(s*1.424,.04,.882,4,.269)
    }
    return [2.411,1.244,6.799]
  }

  // Roof instruments. Their sockets are independent of the sightline
  // from the centre of either lookout to its distant tower.
  function telescope(p){
    const slope=.383,a=cos(slope),b=sin(slope),H=2.745
    p(k.plinth,m.edge,0,0,0,1.533,.148,1.131,slate)
    for(const s of sides){
      p(timber,inlay,s*.66,1.24,0,.172,2.561,.228,ivory,0,0,s*.501)
      p(k.grilleSpike,metal,s*1.224,.075,0,.895,.826,1.122,gold)
      p(drum,metal,0,2.128,.312*s,.168,.101,.168,gold,0,q)
    }
    p(drum,metal,0,1.38,-.464,.093,2.581,.093,brass,0,.37)
    p(drum,metal,0,2.327,0,.126,1.33,.126,gold)
    p(wire,metal,0,2.448,0,.61,.61,.89,brass)
    p(drum,metal,0,H,0,.137,.961,.137,gold,0,q)
    for(const [t,length,r,c] of [[-.982,1.933,.168,brass],[.084,1.458,.242,bronze],[1.138,1.186,.305,brass],
      [-1.92,.225,.201,black],[-1.629,.081,.189,gold],[-.571,.171,.265,gold],[.562,.129,.327,gold],
      [1.424,.095,.341,gold],[1.776,.26,.382,bronze],[1.91,.06,.392,gold],[1.95,.031,.326,teal]]){
      p(drum,metal,a*t,H+b*t,0,r,length,r,c,0,0,slope-q)
    }
    p(wire,metal,0,H,.282,.128,.128,.441,gold)
    p.light(-.669,2.57,1.049)
    return [1.977,1.131,3.89]
  }
  function weathercock(p){
    p(k.plinth,m.edge,0,0,0,1.021,.791,.967,slate)
    for(const y of [.143,.653,2.317,5.719,6.214])p(drum,metal,0,y,0,y<1?1:.19,.117,y<1?.96:.19,gold)
    p(k.cornerShaft,metal,0,.327,0,.137,7.41,.14,brass)
    p(drum,metal,0,6.142,0,.064,3.881,.064,gold,0,0,q)
    p(k.grilleSpike,metal,1.886,6.142,0,1.568,.951,1.75,gold,0,0,-q)
    p(k.grilleSpike,metal,-1.451,6.142,0,2.97,.951,1.75,gold,0,0,-q)
    standard(p,0,2.391,.201,3.265,p.banner,1.157)
    p(k.abacus,metal,0,.796,0,.726,.293,.726,brass)
    p(drum,metal,0,1.419,0,.434,1.042,.434,bronze)
    medallion(p,12,0,1.521,.458,.613)
    p(k.moon,metal,0,7.623,0,.782,.782,.951,gold,0,0,.861)
    p(k.star,m.glow,0,7.693,.016,.241,.267,.119,hot)
    for(const s of sides){
      p(cube,metal,.731*s,5.713,0,.054,1.612,.076,brass,0,0,-s*.914)
      for(let i=0;i<3;i++)p(s>0?k.pinion:k.leftPinion,metal,s*.159,6.151,-.078*i,1.117,.313+i*.392,.411,gold,0,0,-s*.318)
      p(k.urn,metal,s*1.229,0,.241,1.663,1.322,1.629,brass)
      p.candles(s*1.221,.726,.243,4,.31)
    }
    return [1.688,1.151,8.49]
  }
  function windFlag(p){
    p(k.plinth,m.edge,0,0,0,1.497,.289,1.286,slate)
    p(k.altar,m.edge,0,.284,0,1.329,1.059,1.291,pearl)
    for(const s of sides){
      p(k.cornerShaft,metal,s*1.761,0,.066,.113,5.876,.117,brass)
      standard(p,s*1.761,1.108,.216,4.641,1,.919)
      p(k.pinnacle,metal,s*1.761,5.856,.053,.18,1.541,.189,gold)
    }
    p(drum,metal,0,5.733,-.444,.112,9.211,.104,gold)
    p(k.moon,metal,0,9.439,-.446,1.02,1.02,.819,gold)
    p(k.star,m.glow,.136,9.369,-.411,.298,.373,.199,hot)
    standard(p,0,3.798,-.229,4.43,0,1.861)
    orrery(p,0,1.549,.135,.979)
    p.light(0,2.461,1.344)
    return [2.36,1.236,10.56]
  }
  function raven(p){
    const ink=0x293246
    p(k.plinth,m.edge,0,0,0,1.494,.403,1.257,slate)
    p(k.clusteredPier,m.edge,0,.396,0,.581,1.543,.58,pearl)
    p(k.abacus,metal,0,1.917,0,1.254,.256,.944,brass)
    p(ball,metal,0,3.271,-.15,.684,.928,.696,ink,0,.346)
    p(ball,metal,0,4.041,.289,.454,.447,.433,ink)
    p(k.ravenBill,metal,0,3.819,.613,.454,.423,.554,brass)
    p(k.escutcheon,metal,0,2.751,.528,.377,.937,.123,brass)
    p(k.moon,metal,0,3.319,.559,.262,.246,.307,black)
    for(const s of sides){
      p(ball,m.glow,.278*s,4.049,.617,.052,.057,.051,hot)
      p(drum,metal,s*.243,2.43,0,.082,.55,.081,brass)
      for(let i=0;i<5;i++){
        const g=s>0?k.pinion:k.leftPinion
        p(g,metal,s*.455,3.139+i*.096,-.213-i*.113,.713,1.214+i*.211,.849,i%2?ink:lead,0,0,-s*(.929-.078*i))
        p(s>0?k.rachis:k.leftRachis,metal,s*.452,3.146+i*.096,-.163-i*.113,.691,1.211+i*.211,.859,bronze,0,0,-s*(.929-.078*i))
      }
      p.candles(s*.988,.391,.749,4,.248)
    }
    p.light(0,3.016,1.178)
    return [2.321,1.261,5.827]
  }
  function wingedSky(p){
    cabinet(p,0,0,4.476,1.169,1.684,4)
    p(k.clusteredPier,metal,0,1.153,-.648,.152,4.542,.173,brass)
    p(k.pinnacle,metal,0,5.673,-.648,.268,1.038,.235,gold)
    for(const r of [1.817,2.011])p(wire,metal,0,3.423,-.357,r,r,.621,brass)
    p(k.star,m.glow,0,5.474,.051,.214,.493,.116,hot)
    for(const s of sides){
      for(let j=0;j<5;j++){
        const h=2.228+j*.618,u=s*.497,v=1.935+j*.126,z=-.496-j*.118,r=-s*(.558-j*.077)
        p(s>0?k.pinion:k.leftPinion,m.edge,u,v,z,1.103,h,1.15,j%2?ivory:pearl,0,0,r)
        p(s>0?k.pinionFace:k.leftPinionFace,m.plain,u,v,z+.031,1.091,h,1.153,ivory,0,0,r)
        p(s>0?k.rachis:k.leftRachis,metal,u,v,z+.072,1.103,h,1.166,gold,0,0,r)
      }
      candle(p,s*1.894,1.176,.531,.743)
    }
    orrery(p,0,1.189,.237,1.106)
    p.light(0,4.597,1.956)
    p.light(0,2.914,1.326)
    return [2.431,1.344,6.839]
  }
  function guard(p){
    const steel=p.id===65?ivory:p.id===27?slate:pearl
    p(k.plinth,m.edge,0,0,0,1.732,.179,1.096,slate)
    p(k.plinth,metal,0,.176,0,1.631,.056,1.001,brass)
    p(k.plinth,m.edge,0,.231,0,1.504,.32,.942,pearl)
    const body=(g,y,c)=>p(g,metal,0,.55+y*.414,0,.414,.414,.414,c)
    body(k.cuirass,0,lead)
    body(k.fauld,1.47,steel)
    body(k.breastplate,2.79,steel)
    body(k.gorget,5.12,bronze)
    body(k.keel,0,brass)
    body(k.cheek,6.98,steel)
    body(k.visorLip,6.98,brass)
    body(k.visorSlit,8.376,black)
    body(k.helm,8.544,steel)
    p(k.crest,metal,0,4.087,0,.441,.486,.419,gold,q)
    p(drum,metal,0,3.354,0,.356,.552,.37,lead)
    for(const s of sides){
      p(k.pauldron,metal,s*1.143,2.071,0,.443,.443,.443,brass,0,0,s*.338)
      p(k.pauldron,metal,s*1.131,2.182,0,.416,.416,.416,steel,0,0,s*.338)
      p(k.moon,metal,s*1.14,2.578,.761,.206,.213,.227,gold)
      p(s>0?k.pinion:k.leftPinion,metal,s*.421,3.843,-.039,.392,p.id===65?1.574:.577,.51,p.id===65?pearl:brass)
      p(drum,metal,s*1.896,2.429,0,.053,4.813,.053,brass)
      p(k.grilleSpike,metal,s*1.896,4.732,0,1.254,1.616,1.382,steel)
      p(cube,metal,s*1.896,4.624,0,.513,.058,.112,gold)
    }
    p(k.escutcheon,metal,0,1.112,1.056,.627,1.371,.212,gold)
    p(k.escutcheon,m.plain,0,1.181,1.067,.56,1.23,.094,p.color)
    p(k.sun,metal,0,1.951,1.092,.37,.37,.291,gold)
    p.light(.296,3.667,1.42)
    return [2.159,1.106,5.578]
  }
  function pavilion(p){
    lectern(p)
    for(const s of sides){
      p(k.cornerShaft,metal,s*2.104,0,-.663,.141,4.698,.14,brass)
      p(k.pinnacle,metal,s*2.104,4.655,-.663,.164,1.276,.143,gold)
      standard(p,s*1.691,1.306,-.781,3.086,p.banner,.732)
      p(velvet,inlay,s*1.068,4.862,-.106,2.524,.126,2.192,ivory,0,0,-s*.349)
      p(cube,metal,s*1.068,4.811,1.011,2.528,.094,.072,gold,0,0,-s*.349)
    }
    for(let i=-4;i<=4;i++){
      const x=i*.477,y=5.192-Math.abs(x)*.363
      p(velvet,inlay,x,y-.171,1.046,.443,.326,.063,ivory)
      p(k.garnet,metal,x,y-.571,1.065,.168,.26,.083,gold)
    }
    p(k.lancetHood,metal,0,1.318,-.691,1.251,3.161,.258,brass)
    medallion(p,14,0,3.017,-.63,.713)
    p(k.moon,metal,0,4.879,1.057,.396,.369,.373,gold)
    return [2.366,1.241,5.966]
  }

  // Glaziers keep coloured rods, lead cames and the full-size trial rose
  // on separate benches. The finished wheel is part of the south facade.
  const tints=[0x702336,0x935841,0xbf965e,0x47625f,0x354269,0x513954,0x956f79]
  function panes(p){
    cabinet(p,0,0,4.692,1.153,1.729,4)
    p(timber,inlay,0,2.756,-.698,4.639,3.141,.137,ivory)
    for(let row=0;row<3;row++){
      const v=1.21+row*.993
      for(let j=-5;j<=5;j++){
        const x=.388*j,c=tints[(j+7+row*3)%7]
        p(cube,m.plain,x,v+.476,-.323,.334,.882,.487,c,0,0,.081)
        p(cube,metal,x,v+.391,-.062,.347,.043,.061,gold)
      }
      p(timber,inlay,0,v,-.314,4.515,.138,.879,white)
    }
    for(const s of sides){
      p(timber,inlay,s*2.278,2.679,-.231,.168,3.137,1.076,white)
      for(const v of [1.426,3.907])p(drop,metal,s*2.281,v,.321,.072,.109,.057,gold)
      candle(p,s*1.992,1.156,.536,.404)
    }
    p(timber,inlay,0,4.233,-.317,4.764,.211,1.051,white)
    p(k.lancetHood,metal,0,4.253,-.219,2.177,.713,.196,brass)
    for(let i=-2;i<=2;i++)p(cube,m.plain,i*.63,1.214,.46,.529,.115,.583,tints[i+3],.181*i)
    p.light(0,2.493,1.239)
    return [2.448,1.012,5.134]
  }
  function roseFrame(p){
    cabinet(p,0,0,4.691,1.171,1.781,5)
    const y=3.258
    for(const s of sides){
      p(k.cornerShaft,m.plain,s*1.964,1.064,-.21,.14,4.227,.146,oak)
      p(k.pinnacle,metal,s*1.967,5.289,-.208,.183,1.171,.174,gold)
      candle(p,s*1.899,1.202,.498,.552)
    }
    p(disc,m.ruby,0,y,-.203,1.965,1.965,1,ivory)
    medallion(p,15,0,y,-.15,1.723)
    for(const r of [.461,1.267,1.917])p(wire,metal,0,y,-.105,r,r,.978,gold)
    for(let i=0;i<12;i++){
      const a=PI*i/6
      p(k.tracery,metal,.424*sin(a),y+.424*cos(a),-.075,.356,1.373,.117,bronze,0,0,-a)
      p(drop,i%3?metal:m.glow,1.552*sin(a),y+1.552*cos(a),.048,.086,.189,.078,i%3?gold:hot,0,0,-a)
    }
    p(k.sun,metal,0,y,.062,.427,.412,.237,brass)
    for(let i=-3;i<=3;i++)p(cube,m.plain,i*.327,1.228,.447,.232,.066,.523,tints[i+3],-.1*i)
    p.light(.453,3.389,1.247)
    return [2.468,1.03,6.522]
  }
  function rods(p){
    cabinet(p,0,0,4.372,1.136,1.714,4)
    for(const s of sides){
      p(timber,inlay,s*1.861,2.381,-.476,.173,2.612,.211,white)
      p(k.urn,metal,s*1.814,1.145,.322,1.221,1.314,1.244,brass)
      for(let j=-2;j<=2;j++){
        p(drum,m.plain,s*1.818+j*.092,1.928,.348,.047,1.19+.261*sin(5*j),.051,tints[j+3],0,.079,-j*.136)
      }
    }
    p(timber,inlay,0,2.421,-.57,3.799,2.429,.139,ivory)
    for(let j=-3;j<=3;j++){
      const y=2.414+j*.333
      p(drum,metal,0,y,-.383,.043,3.611,.043,brass,0,0,q)
      for(let i=-1;i<=1;i++){
        const x=i*1.043
        p(drum,m.plain,x,y,-.301,.098,.968,.099,tints[(i+j+7)%7],0,0,q)
        p(drum,metal,x+.462,y,-.301,.109,.055,.115,gold,0,0,q,23)
      }
    }
    for(let i=-1;i<=1;i++)p(timber,inlay,i*1.721,2.45,-.127,.117,2.331,.092,ivory)
    for(const v of [1.302,3.653])p(timber,inlay,0,v,-.268,3.891,.147,.493,white)
    panel(p,4,0,1.151,.33,2.674,.937,ivory,0,-q)
    for(let i=-1;i<=1;i++)p(drum,m.plain,-.218*i,1.224,.257+i*.146,.053,1.839,.053,tints[i+3],-.112,0,q)
    for(const s of sides)candle(p,1.382*s,1.139,.448,.469)
    p.light(.372,2.421,1.114)
    return [2.315,.972,3.813]
  }
  function windlass(p){
    winch(p)
    for(const s of sides){
      p(k.cornerShaft,m.plain,s*1.869,.193,-.621,.156,4.681,.156,oak)
      p(k.pinnacle,metal,s*1.862,4.873,-.62,.261,1.142,.273,brass)
      candle(p,s*1.824,.316,.708,.876)
      for(const y of [.349,3.947,4.746])p(drum,metal,s*1.868,y,-.623,.211,.087,.212,gold)
    }
    p(timber,inlay,0,4.527,-.641,4.135,.346,.328,ivory)
    p(k.ratchet,metal,0,4.521,-.388,.813,.813,1.29,brass)
    for(const s of sides)p(drum,m.plain,s*.39,3.162,-.276,.047,2.707,.047,0xd8af82)
    return [2.173,1.429,6.046]
  }
  function eclipseCartoon(p){
    cabinet(p,0,0,4.628,1.163,1.818)
    p(timber,inlay,0,3.413,-.71,4.581,4.687,.189,ivory)
    panel(p,6,0,3.483,-.602,4.292,4.369,pearl)
    medallion(p,14,0,3.994,-.561,1.443)
    // Glazier's full-size pattern. Three rows of lead hills cross the
    // lower half of the moon, with a burnished sample on the tilted board.
    for(let j=0;j<3;j++){
      for(let i=-3;i<=3;i++){
        const x=i*.575,h=1.156+.412*cos(i*2.378-j*1.954)-j*.322
        p(k.ogive,m.plain,x,1.369,-.526+j*.13,.576,h*1.787,.061,tints[(i+j+7)%7])
        p(k.giltRib,metal,x,1.37,-.463+j*.13,.583,h*1.797,.072,lead)
      }
    }
    for(let i=-3;i<=3;i++)p(cube,metal,.538*i,3.458,-.181,.031,4.266,.033,lead)
    for(let j=0;j<5;j++)p(cube,metal,0,1.671+j*.88,-.175,4.431,.033,.046,lead)
    for(const s of sides){
      p(k.cornerShaft,metal,s*2.126,1.169,-.287,.094,4.718,.095,brass)
      p(k.pinnacle,metal,s*2.124,5.842,-.271,.186,.775,.168,gold)
      candle(p,s*1.982,1.17,.502,.763)
      p(k.urn,metal,s*1.491,1.17,.233,.93,1.093,.922,teal)
      for(let i=-2;i<=2;i++)p(drum,m.plain,s*1.481+i*.059,1.919,.238,.048,.959,.045,tints[i+3],0,0,-.131*i)
    }
    p(timber,inlay,0,5.679,-.467,4.591,.197,.689,ivory)
    p(timber,inlay,0,1.481,.532,2.393,.166,1.151,white,0,.488)
    panel(p,5,0,1.566,.577,2.211,.926,ivory,0,-q+.488)
    p(drum,metal,.726,1.656,.777,.046,.629,.043,brass,.329,.451,q)
    p.light(0,3.124,.794)
    return [2.428,1.191,6.661]
  }
  function celestialClock(p){
    clock(p)
    for(const s of sides){
      const u=s*1.557
      p(k.ratchet,metal,u,1.062,.617,.634,.636,.75,brass)
      p(wire,metal,u,1.062,.662,.39,.39,1,gold)
      p(drum,metal,u,1.082,.673,.098,.124,.097,gold,0,q)
    }
    orrery(p,0,4.939,.117,1.062)
    return [2.288,1.209,7.682]
  }

  function holyOil(p){
    oils(p)
    for(const s of sides){
      p(k.cornerShaft,metal,s*1.885,0,-.248,.126,4.373,.122,brass)
      p(k.pinnacle,metal,s*1.885,4.369,-.248,.194,.977,.195,gold)
      p(k.archivolt,m.plain,s*1.092,3.723,.208,.749,1.482,.384,oak)
      p(k.giltRib,metal,s*1.092,3.725,.236,.749,1.495,.052,gold)
      p(k.ogive,m.plain,s*1.096,3.711,.164,.735,1.413,.233,black)
      p(k.urn,metal,s*1.092,3.766,.285,1.457,1.39,1.447,brass)
      p(k.garnet,m.glow,s*1.092,3.982,.629,.082,.221,.111,hot)
      p.candles(s*1.996,.031,.596,4,.322)
    }
    p(k.archivolt,metal,0,3.793,.325,.973,2.072,.373,gold)
    p(drum,metal,0,5.573,-.011,.057,2.736,.076,brass)
    p(cube,metal,0,6.289,-.019,1.112,.106,.111,gold)
    p(k.sun,m.glow,0,6.292,.031,.157,.184,.137,hot)
    p.light(0,3.579,1.489)
    return [2.379,1.091,6.978]
  }
  function baptism(p){
    p(k.plinth,m.edge,0,0,0,2.338,.239,2.351,pearl)
    p(k.plinth,metal,0,.232,0,2.241,.098,2.249,gold)
    p(k.basin,m.edge,0,.297,0,1.911,1.497,1.911,ivory)
    p(disc,m.tide,0,1.565,0,2.036,2.036,1,water,0,-q)
    for(const y of [1.324,1.621])p(wire,metal,0,y,0,2.031,2.031,.927,gold,0,q)
    for(let i=0;i<8;i++){
      const a=i*PI/4,u=sin(a),v=cos(a),b=p.offset(1.937*u,.297,1.937*v,a)
      b(k.escutcheon,metal,0,.044,.038,.438,.923,.223,brass)
      b(k.escutcheon,m.plain,0,.104,.053,.373,.82,.163,slate)
      b(k.moon,metal,0,.549,.084,.276,.28,.266,gold)
      if(i%2){
        b(k.clusteredPier,m.edge,0,0,.301,.18,1.728,.193,pearl)
        b(k.abacus,metal,0,1.633,.304,.261,.145,.261,brass)
        candle(b,0,1.776,.315,.473)
      }else{
        b(k.urn,metal,0,1.366,-.146,.863,.961,.923,brass,0,-.781)
        b(drum,m.tide,0,1.412,-.446,.039,.353,.037,water)
      }
    }
    p.light(-.952,2.371,1.271)
    return [2.372,2.372,2.884]
  }
  // Pinched at the tie, full at the cornice and hem.
  const gauze=grid(27,14,(u,v)=>{
    const f=Math.abs(v-.369),w=.429+1.561*f+.584*Math.max(.43-v,0)
    return [.279-f*1.149+(u-.5)*w,4.298*v+.139*sin(4*u)*(1-v),(.043+.1*f)*cos(10*PI*u)+.115*sin(v*4.82)]
  })
  function canopy(p){
    const color=p.id===40||p.id===58?carpet:p.id===101?0x753650:ivory
    for(const s of sides){
      p(k.cornerShaft,metal,s*2.11,0,-.46,.139,4.698,.148,brass)
      p(k.pinnacle,metal,s*2.114,4.671,-.46,.207,1.358,.214,gold)
      p(gauze,m.plain,1.573*s,.129,.159,1,1,1,color,s<0?PI:0)
      p(drum,metal,1.851*s,1.701,.261,.294,.162,.178,gold)
      p(drum,metal,1.807*s,1.305,.409,.019,.721,.019,gold)
      p(cap,metal,1.807*s,.918,.413,.119,.348,.101,brass)
      p(timber,inlay,1.056*s,5.121,-.097,2.511,.149,1.654,ivory,0,0,-s*.399)
      p(cube,metal,1.056*s,5.049,.744,2.479,.067,.097,gold,0,0,-s*.399)
    }
    p(drum,metal,0,4.532,.162,.096,4.671,.091,gold,0,0,q)
    p(k.moon,metal,0,5.034,.756,.379,.359,.457,gold)
    p.light(0,3.791,1.418)
  }
  function whiteVeil(p){
    canopy(p)
    p(k.altar,m.edge,0,0,-.216,1.379,1.387,1.171,pearl)
    p(k.plinth,metal,0,1.474,-.15,1.149,.124,.939,gold)
    p(k.basin,m.edge,0,1.566,-.193,.794,.571,.741,ivory)
    p(disc,m.tide,0,2.037,-.193,.836,.757,1,water,0,-q)
    p(k.pinnacle,metal,0,2.024,-.192,.259,1.112,.291,brass)
    p(k.garnet,m.glow,0,2.873,-.18,.203,.634,.261,hot)
    for(const s of sides)lilies(p,1.08*s,.059,.73)
    return [2.318,1.297,6.041]
  }
  function linen(p){
    cabinet(p,0,0,4.382,1.182,1.68,4)
    for(const s of sides){
      p(k.cornerShaft,m.plain,s*1.981,1.167,-.495,.121,3.194,.116,oak)
      p(k.pinnacle,metal,s*1.981,4.339,-.495,.163,.716,.167,brass)
      candle(p,s*1.868,1.185,.564,.616)
    }
    p(drum,metal,0,4.084,-.474,.066,4.097,.067,gold,0,0,q)
    for(let j=-2;j<=2;j++){
      const x=j*.714
      p(k.link,metal,x,3.974,-.456,.176,.159,.33,brass,q)
      p(craft.curtain,m.plain,x,1.646+.167*cos(j*4),-.409,.381,.658-.049*cos(j*4),.56,Math.abs(j)%2?pearl:ivory)
      p(cube,metal,x,3.639,-.289,.608,.044,.042,brass)
      p(k.sun,metal,x,3.251,-.29,.128,.194,.103,gold)
      for(let i=0;i<2;i++)p(cube,m.plain,x,1.259+i*.153,.368,.698,.151,.707,i?ivory:pearl,.024*j)
    }
    p.light(0,2.947,1.497)
    return [2.316,.966,5.116]
  }
  function chalk(p){
    cabinet(p,0,0,4.548,1.064,1.84)
    p(timber,inlay,-.297,1.178,.016,2.43,.156,1.667,white)
    for(const s of sides){
      p(timber,inlay,-.296,1.38,.787*s,2.469,.356,.128,ivory)
      p(timber,inlay,-.298+s*1.16,1.38,0,.159,.366,1.488,ivory)
      p(ball,m.plain,-.289+s*.481,1.362,0,.626,s>0?.33:.417,.647,ivory)
    }
    p(cube,m.edge,-.104,1.639,.02,.519,.039,.526,slate,-.99,-.463)
    p(drum,m.plain,.29,2.112,.02,.048,1.277,.048,oak,0,0,-.644)
    for(let i=0;i<3;i++){
      const x=1.57+.367*sin(i*2.1),z=.412*cos(i*2.1)
      p(ball,m.plain,x,1.473,z,.37,.493,.345,i===2?ivory:pearl)
      p(drum,metal,x,1.887,z,.153,.081,.153,brass)
      p(cap,m.plain,x,1.974,z,.211,.212,.211,ivory,0,PI)
    }
    p(k.urn,metal,-1.839,1.056,-.36,1.422,1.656,1.433,bronze)
    candle(p,-1.84,1.078,.551,.697)
    p.light(-1.394,2.128,.97)
    return [2.387,1.041,2.987]
  }
  const jet=grid(6,11,(u,v)=>[.061*cos(2*PI*u),3.924+.961*v-3.443*v*v,1.039+.917*v+.061*sin(2*PI*u)])
  function silverSpring(p){
    spring(p)
    for(let i=0;i<6;i++){
      const a=PI*i/3,b=p.offset(0,0,0,a)
      b(jet,m.tide,0,0,0,1,1,1,water)
      b(k.pinion,metal,0,3.171,.407,.523,.831,.733,brass,0,.323)
      b(k.urn,metal,0,3.458,.697,1.212,1.113,1.156,pearl,0,.991)
      b(k.escutcheon,metal,0,.238,1.922,.332,.809,.122,brass)
      b(k.garnet,m.glow,0,.492,1.947,.092,.368,.088,water)
    }
    p.light(0,4.061,1.824)
    return [2.349,2.349,4.899]
  }
  function wellLock(p){
    p(k.ogive,m.plain,0,.011,-.382,2.414,6.517,.411,lead)
    p(k.archivolt,m.edge,0,.023,-.214,2.459,6.573,.481,pearl)
    p(k.giltRib,metal,0,.038,-.137,2.46,6.563,.084,gold)
    p(disc,m.plain,0,2.625,-.251,2.382,2.382,1,black)
    medallion(p,13,0,2.625,-.098,2.173,0,0x897765)
    p(k.dialRim,metal,0,2.625,.051,2.391,2.391,.668,bronze)
    for(const r of [.773,1.997,2.309])p(wire,metal,0,2.625,.431,r,r,1.518,r>2?brass:pearl)
    for(let i=0;i<12;i++){
      const a=i*PI/6
      p(cube,metal,1.431*sin(a),2.625+1.431*cos(a),.132,.151,1.729,.206,bronze,0,0,-a)
      p(drum,metal,1.891*sin(a),2.625+1.891*cos(a),.291,.146,.286,.139,brass,0,q)
      p(drop,metal,2.086*sin(a),2.625+2.086*cos(a),.517,.185,.279,.167,gold,0,0,-a)
    }
    p(k.ratchet,metal,0,2.625,.518,1.702,1.708,1.153,brass)
    medallion(p,12,0,2.625,.809,.74)
    for(const s of sides)p.candles(s*1.739,.047,.741,4,.347)
    for(const s of sides){
      p(k.clusteredPier,m.edge,2.391*s,.036,.028,.187,4.971,.186,slate)
      p(k.pinnacle,metal,2.391*s,4.969,.028,.224,1.517,.254,brass)
      p(k.garnet,m.glow,2.391*s,3.097,.265,.097,.668,.146,hot)
    }
    p.light(.813,3.433,1.135)
    return [2.66,1.16,6.921]
  }

  function washstand(p){
    cabinet(p,0,0,4.48,1.104,1.827,4)
    p(k.basin,m.edge,0,1.098,.079,1.18,.808,.769,ivory)
    p(disc,m.tide,0,1.767,.072,1.217,.811,1,water,0,-q)
    p(wire,metal,0,1.802,.078,1.271,.842,.771,gold,0,-q)
    p(k.ogive,m.edge,0,1.096,-.612,1.659,4.243,.287,pearl)
    p(k.archivolt,metal,0,1.101,-.486,1.664,4.237,.196,brass)
    medallion(p,15,0,3.291,-.36,1.046)
    p(k.moon,metal,0,4.631,-.423,.387,.391,.393,gold)
    for(const s of sides){
      p(k.urn,metal,.491*s,2.84,-.247,.895,1.283,.921,brass,0,1.419)
      p(drum,m.tide,s*.491,2.317,.379,.054,1.155,.054,water)
      lilies(p,s*1.903,1.112,-.39)
      p.candles(s*1.707,1.113,.411,4,.256)
    }
    p.light(.19,3.12,1.133)
    return [2.426,1.119,5.561]
  }

  function signs(p){
    cabinet(p,0,0,4.711,1.089,1.873,4)
    p(timber,inlay,0,2.756,-.604,4.691,3.218,.167,white)
    p(cube,m.plain,0,2.817,-.503,4.414,2.771,.044,0x222c38)
    for(const s of sides){
      p(cube,metal,2.188*s,2.818,-.444,.054,2.847,.062,gold)
      p(cube,metal,0,2.817+s*1.391,-.449,4.401,.052,.059,gold)
      candle(p,s*1.861,1.093,.376,.633)
    }
    // Two rows of carved hand signs, each with a different fingering.
    for(let j=0;j<2;j++)for(let i=0;i<5;i++){
      const x=(i-2)*.86,y=2.006+j*1.224
      p(wire,metal,x,y+.194,-.442,.391,.522,.223,bronze)
      p(ball,m.plain,x,y+.143,-.408,.148,.187,.062,pearl)
      p(ball,m.plain,x-.151,y+.177,-.369,.052,.146,.046,pearl,0,0,.573)
      for(let k=0;k<4;k++){
        const raised=[1,3,7,15,0,9,12,14,11,5][i+5*j]&(1<<k)
        const v=raised?.234+.058*sin(k):.083
        p(ball,m.plain,x+(k-1.5)*.076,y+.257+v*.396,-.376,.034,v*.618,.037,pearl,0,0,(1.5-k)*.137)
      }
    }
    panel(p,5,0,1.114,.251,1.474,1.231,ivory,0,-q)
    p(k.lancetHood,metal,0,4.318,-.126,2.327,1.134,.296,brass)
    p(k.ogive,m.plain,0,4.217,-.344,2.113,1.162,.231,black)
    p(k.moon,metal,0,4.637,-.15,.351,.383,.481,gold)
    p.light(0,2.91,1.307)
    return [2.474,1.057,5.696]
  }
  function classroom(p){
    ledger(p)
    for(const s of sides){
      const a=p.offset(.887*s,0,1.382)
      a(timber,inlay,0,.623,0,1.518,.155,.786,white)
      for(const t of sides)a(timber,inlay,.557*t,.304,0,.167,.597,.632,ivory)
      a(velvet,inlay,0,.736,0,1.441,.089,.719,pearl)
    }
    return [1.737,1.816,2.57]
  }
  const habit=grid(23,14,(u,v)=>{
    const a=2*PI*u,w=.741-.238*v+.137*cos(5*v)
    return [w*sin(a)*(1+.077*cos(11*a-v*2)),2.851*v+.073*cos(a*8)*(1-v),
      .481*cos(a)*(1-v*.437)*(1+.16*cos(9*a+v*1.807))]
  })
  function robe(p){
    const c=p.id===53?0xcbb7bd:p.id===101?carpet:ivory
    p(k.plinth,m.edge,0,0,0,1.512,.216,1.051,slate)
    p(k.plinth,metal,0,.209,0,1.41,.078,.961,brass)
    p(drum,m.plain,0,2.088,0,.097,3.626,.093,oak)
    p(habit,m.plain,0,.473,0,1,1,1,c)
    p(ball,m.plain,0,3.259,0,.646,.282,.354,c)
    p(drum,metal,0,3.461,0,.286,.287,.281,gold)
    p(ball,m.plain,0,3.721,0,.314,.394,.344,oak)
    for(const s of sides){
      p(habit,m.plain,.766*s,1.547,.054,.466,.626,.557,c,0,0,s*.214)
      p(drum,metal,.768*s,1.653,.042,.382,.088,.278,gold,0,0,s*.214)
      p(cube,m.plain,s*.201,2.092,.462,.173,2.584,.059,p.id===53?carpet:0xb3924c,0,-.089,s*.032)
      p(cube,metal,s*.196,2.079,.496,.038,2.616,.027,gold,0,-.089,s*.032)
      p(k.sun,metal,.233*s,.988,.632,.076,.115,.051,gold)
    }
    p.light(.349,2.828,1.432)
    return [1.515,1.069,4.155]
  }
  function vestry(p){
    cabinet(p,0,0,4.674,.691,1.761,4)
    p(timber,inlay,0,2.527,-.799,4.477,3.935,.146,ivory)
    for(const s of sides){
      p(timber,inlay,2.241*s,2.652,0,.191,4.161,1.801,white)
      panel(p,8,2.341*s,2.618,0,1.778,3.859,white,s*q)
      p(k.pinnacle,metal,2.192*s,4.733,.613,.188,1.055,.198,gold)
      p(k.cornerShaft,metal,2.211*s,.636,.881,.12,4.016,.143,brass)
    }
    p(timber,inlay,0,4.613,-.029,4.913,.241,1.879,ivory)
    p(drum,metal,0,4.249,0,.072,4.368,.069,gold,0,0,q)
    p(k.lancetHood,metal,0,4.678,.762,2.282,1.261,.276,gold)
    medallion(p,15,0,4.967,.842,.391)
    for(let i=-2;i<=2;i++){
      const x=i*.826,c=Math.abs(i)===1?ivory:i===0?carpet:0x544466
      p(wire,metal,x,4.171,0,.151,.159,.57,brass,q)
      for(const s of sides)p(timber,inlay,x+.13*s,3.995,0,.379,.058,.096,ivory,0,0,-s*.437)
      p(habit,m.plain,x,1.019,0,.473,1.032,.844,c)
      for(const s of sides)p(cube,metal,x+.124*s,2.499,.36,.043,2.86,.037,gold,0,-.076)
      p(k.moon,metal,x,3.125,.343,.172,.191,.174,gold)
    }
    p.light(0,3.393,1.736)
    return [2.471,1.021,6.134]
  }
  function spices(p){
    cabinet(p,0,0,4.519,1.089,1.682,4)
    p(timber,inlay,0,2.864,-.711,4.459,3.616,.172,ivory)
    for(const s of sides)p(timber,inlay,2.137*s,2.86,-.168,.173,3.621,1.312,white)
    for(let j=0;j<=3;j++){
      const y=1.196+j*1.103
      p(timber,inlay,0,y,-.177,4.536,.122,1.275,white)
      p(cube,metal,0,y,.461,4.484,.058,.076,gold)
      if(j===3)break
      for(let i=-3;i<=3;i++){
        const x=i*.576
        p(k.urn,metal,x,y+.063,-.197,.956,1.37,.971,[teal,brass,bronze,lead][(i+j+4)%4])
        p(drum,metal,x,y+.902,-.194,.193,.106,.191,gold)
        p(cube,m.plain,x,y+.434,.043,.261,.176,.031,ivory)
        p(drop,metal,x,y+.432,.064,.058,.067,.025,bronze)
      }
    }
    for(const s of sides)candle(p,1.549*s,1.121,.662,.796)
    p.light(-.14,2.625,1.432)
    return [2.376,.967,4.697]
  }
  function pestles(p){
    cabinet(p,0,0,4.667,1.076,1.976)
    for(let i=-1;i<=1;i++){
      const x=1.469*i
      p(k.basin,metal,x,1.079,0,.643,.775,.642,brass)
      p(disc,m.plain,x,1.718,0,.65,.649,1,[0xe4ab48,0x8b4138,0x909f54][i+1],0,-q)
      const a=.356+.107*i
      p(drum,m.plain,x+.214,2.324,0,.126,1.553,.129,oak,0,0,-a)
      p(ball,m.edge,x-.019,1.774,0,.216,.264,.219,pearl)
      p(drum,metal,x+.214+.566*sin(a),2.314+.566*cos(a),0,.142,.096,.139,gold,0,0,-a)
      for(let j=0;j<6;j++){
        const t=j*1.745,r=.269+.183*sin(j)
        p(ball,m.plain,x+r*sin(t),1.74,r*cos(t),.078,.062,.069,j%2?brass:ivory)
      }
    }
    for(const s of sides)candle(p,s*2.016,1.093,.649,.613)
    p.light(-.327,2.791,1.408)
    return [2.446,1.098,3.134]
  }

  function swatches(p){
    cabinet(p,0,0,4.491,1.164,1.666,5)
    p(timber,inlay,0,2.817,-.686,4.364,3.508,.211,white)
    for(let j=0;j<2;j++){
      const y=4.237-j*1.443
      p(drum,metal,0,y,-.283,.083,4.589,.078,brass,0,0,q)
      for(let i=-2;i<=2;i++){
        const x=.804*i
        panel(p,[3,9,10,11][(p.id+3*j+i+4)%4],x,y-.631,-.136,.717,1.187,j?pearl:ivory)
        p(cube,metal,x,y-1.22,-.079,.719,.047,.03,gold)
        for(const d of sides)p(k.link,metal,x+.222*d,y-.012,-.174,.112,.307,.583,brass)
      }
    }
    for(let i=-4;i<=4;i++){
      const x=.431*i,y=.179+.063*cos(i*3)
      p(drum,m.plain,x,1.183+y,.369,.128,y*2,.131,tints[(i+7)%7])
      for(const d of sides)p(drum,metal,x,1.191+y+d*y,.369,.16,.039,.164,brass)
    }
    p.light(0,2.332,1.32)
    return [2.423,.962,4.716]
  }
  function velvetChest(p){
    cabinet(p,0,0,4.579,.693,1.672,4)
    p(timber,inlay,0,2.463,-.729,4.617,3.593,.176,ivory)
    for(const s of sides){
      p(timber,inlay,2.204*s,2.573,-.061,.163,3.766,1.374,white)
      p(k.cornerShaft,metal,s*2.203,.59,.674,.074,3.641,.076,brass)
      p(k.pinnacle,metal,s*2.203,4.231,.666,.163,.857,.171,gold)
      p(k.escutcheon,metal,2.179*s,3.692,.764,.177,.445,.08,brass)
    }
    for(let i=0;i<=4;i++){
      const v=.727+.859*i
      p(timber,inlay,0,v,-.066,4.679,.108,1.427,white)
      if(i===4)break
      const c=[0xeabda5,0x839bce,ivory,0xc06987][i]
      if(i%2){
        for(let j=-1;j<=1;j++){
          const u=j*1.344
          p(velvet,inlay,u,v+.236,-.061,1.299,.313,1.23,c,.04*j)
          p(cube,m.plain,u,v+.554,-.066,1.306,.292,1.197,j?slate:pearl,-.029*j)
          p(cube,metal,u,v+.386,.594,.081,.62,.044,brass)
        }
      }else{
        p(drum,m.plain,0,v+.411,.142,.316,4.192,.316,i?carpet:0x4e344c,0,0,q)
        for(let j=-2;j<=2;j++){
          p(drum,metal,j*.886,v+.411,.142,.33,.071,.328,gold,0,0,q)
          if(j>-2)p(k.star,metal,j*.886-.443,v+.411,.462,.138,.139,.107,brass)
        }
      }
    }
    p.light(-.316,2.241,1.397)
    return [2.341,.961,5.111]
  }
  function cuttingTable(p){
    cabinet(p,0,0,4.743,1.11,2.358,5)
    p(velvet,inlay,-.514,1.161,.019,2.585,.073,2.382,ivory)
    p(craft.curtain,inlay,-.515,.226,1.238,1.451,.28,.342,ivory)
    panel(p,4,-.376,1.207,.132,1.926,1.431,ivory,-.093,-q)
    for(const s of sides){
      p(drum,m.plain,s*1.981,1.362,.092,.246,2.132,.249,s>0?slate:ivory,0,q)
      p(drum,metal,s*1.981,1.364,.902,.26,.112,.26,gold,0,q)
      p(cube,metal,.992+s*.108,1.236,.294,.061,.071,1.059,pearl,-s*.366)
      p(wire,metal,.988+s*.318,1.242,-.278,.163,.216,.693,gold,0,-q)
    }
    p(drum,metal,.998,1.273,.521,.063,.128,.063,brass)
    p(timber,inlay,-.363,1.229,-.755,2.679,.082,.186,ivory)
    for(let j=-12;j<13;j++)p(cube,metal,-.363+j*.102,1.274,-.704,.022,.013,j%5?.077:.132,gold)
    p.light(.131,2.147,.919)
    return [2.483,1.317,1.693]
  }
  function tapestry(p){
    const color=p.id===102?ivory:pearl
    p(k.plinth,m.edge,0,0,0,2.337,.272,1.09,slate)
    for(const s of sides){
      p(timber,inlay,s*2.082,2.867,0,.31,5.347,.391,ivory)
      p(k.pinnacle,metal,s*2.079,5.489,0,.234,1.036,.244,brass)
      p(k.ratchet,metal,s*2.263,4.974,-.003,.921,.921,.919,gold,q)
      p(cube,metal,1.829*s,2.918,.129,.039,4.133,.034,gold)
      p.candles(1.903*s,.287,.628,3,.278)
    }
    for(const y of [.854,4.932]){
      p(drum,m.plain,0,y,0,.216,4.493,.218,oak,0,0,q)
      for(const s of sides)p(drum,metal,1.889*s,y,0,.237,.128,.237,gold,0,0,q)
    }
    const tile=p.id===102?10:p.id===101?3:p.id===42?9:5
    panel(p,tile,0,3.182,.023,3.441,3.483,color)
    panel(p,9,0,3.182,.013,3.44,3.483,ivory,PI)
    for(let i=-11;i<=11;i++)p(drum,metal,i*.149,1.209,.077,.013,.802,.013,gold)
    for(let i=-2;i<=2;i++){
      p(k.link,metal,i*.621,4.906,0,.367,.323,.37,gold,q)
      p(drop,metal,i*.623,.603,.017,.064,.124,.064,gold)
    }
    p(cube,metal,0,1.488,.068,3.599,.116,.073,brass)
    p.light(.573,3.418,1.552)
    return [2.466,1.109,6.636]
  }
  function embroidery(p){
    cabinet(p,0,0,4.277,1.216,1.761,4)
    p(timber,inlay,0,1.874,-.346,.266,1.621,.262,ivory)
    medallion(p,15,0,2.549,-.111,1.294)
    p(wire,metal,0,2.529,.021,1.326,1.326,1.416,brass)
    for(const s of sides){
      for(let i=0;i<3;i++){
        const x=s*(1.42+.294*i)
        p(drum,m.plain,x,1.548,-.176,.11,.668,.113,oak)
        p(drum,metal,x,1.559,-.179,.136,.431,.137,i%2?bronze:gold)
      }
      p(drum,metal,s*.726,1.921,.024,.021,1.919,.021,gold,0,0,s*.85)
      candle(p,s*1.687,1.227,.473,.691)
    }
    folio(p,-.084,1.238,.439,1.149,.217)
    p.light(.68,2.882,1.45)
    return [2.362,1.153,4.018]
  }
  function votiveTree(p){
    p(k.plinth,m.edge,0,0,0,1.489,.237,1.176,slate)
    p(k.altar,metal,0,.215,0,1.028,.888,.973,brass)
    p(k.clusteredPier,metal,0,1.176,0,.221,3.557,.224,gold)
    for(let i=0;i<3;i++){
      const r=1.891-.416*i,y=2.138+.897*i
      p(wire,metal,0,y,0,r,r,1,brass,0,q)
      for(let j=-1;j<=1;j++)p(cube,metal,0,y,0,.074,.087,2*r,brass,j*PI/3)
      for(let j=0;j<12;j++){
        const a=PI*j/6
        candle(p,r*sin(a),y,r*cos(a),.391+.088*cos(j*7-i))
      }
    }
    p(k.moon,metal,0,5.01,0,.498,.506,.601,gold)
    p(k.star,m.glow,.06,5.019,.032,.186,.226,.177,hot)
    p.light(0,3.44,1.973)
    p.light(.138,5.118,.26)
    return [2.063,2.063,5.539]
  }

  function choirBench(p){
    for(const s of sides){
      const a=p.offset(s*1.116,0,0)
      stall(a)
      a(velvet,inlay,0,1.041,.119,1.494,.179,1.31,white)
      panel(a,9,0,1.997,-.462,1.491,1.487)
      a(k.moon,metal,0,2.044,-.436,.307,.386,.241,gold)
      a(timber,inlay,0,1.134,1.077,1.644,.106,.547,ivory,0,.274)
      for(const d of sides)a(cube,m.plain,.717*d,.614,1.064,.123,1.192,.17,oak)
      if(s>0)folio(a,-.066,1.209,1.046,.761,.268)
      else panel(a,7,.036,1.214,1.091,.402,.491,white,.15,-1.296)
    }
    return [2.349,1.478,4.91]
  }

  // The voice altar has lateral choirs and a low frontal. The pipe room
  // keeps the organ open, with stops and a maintenance gallery above it.
  function sideRank(p){
    cabinet(p,0,0,4.796,1.596,1.53,5)
    p(timber,inlay,0,4.144,-.539,4.599,5.166,.224,ivory)
    for(let i=-6;i<=6;i++){
      const x=.333*i,h=7.697-2.674*cos(.578*i)
      p(drum,metal,x,1.623+h/2,-.227,.149,h,.149,i%4?pearl:brass,0,0,0,51)
      for(const y of [1.737,2.69,1.55+h])p(drum,metal,x,y,-.23,.162,.127,.162,brass)
      p(cube,m.plain,x,2.453,-.079,.175,.281,.031,black)
      p(cube,m.plain,x,1.293+h,-.079,.152,.234,.031,black)
    }
    for(const s of sides){
      p(k.clusteredPier,m.plain,2.371*s,0,.021,.214,12.229,.219,oak)
      p(k.pinnacle,metal,2.371*s,12.211,.021,.271,1.844,.231,gold)
      p(k.cornerShaft,metal,2.367*s,1.643,.236,.069,10.581,.069,brass)
      p(k.escutcheon,metal,s*2.048,5.193,.237,.456,1.612,.142,brass)
      candle(p,s*1.798,1.604,.442,.678)
    }
    p(k.archivolt,metal,0,1.631,.131,2.209,3.713,.306,gold)
    p(timber,inlay,0,6.079,.056,4.748,.428,.663,white)
    p(k.volute,metal,0,6.119,.425,1.847,.537,.081,gold)
    p.light(0,4.761,2.664)
    return [2.6,.929,14.09]
  }
  function offering(p){
    greatOrgan(p)
    for(const s of sides){
      const x=3.926*s
      p(timber,inlay,x,5.832,-.374,3.145,.298,.91,white)
      for(let i=-3;i<=3;i++){
        const a=x+.357*i,height=2.983+Math.abs(i)*.793
        p(drum,metal,a,5.948+height/2,-.321,.151,height,.151,brass)
        p(drum,metal,a,5.928+height,-.32,.174,.1,.174,gold)
        p(cube,m.plain,a,6.416,-.166,.171,.304,.031,lead)
      }
      p(k.cornerShaft,m.plain,s*5.316,1.226,-.413,.141,10.417,.177,oak)
      p(k.pinnacle,metal,s*5.316,11.624,-.413,.158,1.914,.197,brass)
      p(timber,inlay,s*3.929,10.686,-.113,3.16,.234,.657,white)
      p(timber,inlay,s*3.877,11.617,-.532,7.91,.211,.683,ivory,0,0,s*.033)
      p(k.pinnacle,metal,s*2.789,11.58,-.401,.52,2.762,.537,brass)
      candle(p,s*1.34,1.5,1.008,.661)
    }
    p(velvet,inlay,0,.82,1.048,3.254,1.372,.178,white)
    panel(p,3,0,.824,1.156,3.065,1.294)
    p(k.sun,metal,0,.796,1.231,.519,.525,.161,gold)
    p(timber,inlay,0,1.44,.931,3.536,.118,.683,ivory)
    folio(p,0,1.502,.862,1.269,.536)
    medallion(p,15,0,12.419,-.176,1.107)
    return [2.493,1.392,14.458]
  }
  function serviceOrgan(p){
    greatOrgan(p)
    p(timber,inlay,0,4.017,.719,5.071,.193,.932,white)
    for(const y of [4.144,5.212])p(cube,metal,0,y,1.091,5.08,.106,.097,brass)
    for(let i=-6;i<=6;i++)p(k.rail,m.edge,i*.396,4.134,1.093,.416,1.221,.461,pearl)
    for(const s of sides){
      p(k.clusteredPier,m.edge,s*2.355,0,.842,.209,4,.222,slate)
      p(k.abacus,metal,s*2.355,3.573,.842,.301,.402,.316,brass)
      p(cube,m.plain,1.702+s*.421,2.036,1.169,.114,4.069,.117,oak,0,-.069)
      candle(p,s*.937,5.256,1.094,.468)
    }
    for(let i=0;i<11;i++)p(cube,m.plain,1.702,.259+i*.354,1.298-i*.024,.913,.101,.141,oak)
    p.light(-1.02,5.679,1.67)
    return [2.617,1.394,11.774]
  }
  function greatOrgan(p){
    pipes(p)
    // The upper rank stands behind the manuals. Its pipe mouths and
    // frets step down with the two mirrored rakes of the case.
    for(let i=-7;i<=7;i++){
      const x=i*.294,h=7.981-.483*Math.abs(i),z=-.924
      p(drum,metal,x,3.267+h/2,z,.133,h,.133,i%3?pearl:brass,0,0,0,57)
      p(drum,metal,x,3.234+h,z,.144,.092,.144,gold)
      p(cube,m.plain,x,3.031+h,z+.123,.13,.233,.04,black)
    }
    for(const s of sides){
      p(k.cornerShaft,m.plain,2.221*s,0,-.461,.192,8.427,.216,oak)
      p(k.pinnacle,metal,2.214*s,8.417,-.442,.269,1.917,.293,gold)
      p(timber,inlay,1.126*s,9.942,-.579,4.174,.192,.271,ivory,0,0,-s*.989)
      p(cube,metal,1.126*s,9.839,-.42,4.221,.081,.092,gold,0,0,-s*.989)
    }
    p(k.archivolt,metal,0,5.441,-.231,2.174,3.582,.223,brass)
    p(k.sun,metal,0,9.413,-.327,.609,.648,.341,gold)
    p.light(0,7.831,1.467)
    return [2.469,1.081,11.774]
  }
  function pedalboard(p){
    pedals(p)
    for(const s of sides){
      p(timber,inlay,s*2.088,.686,.062,.172,.781,2.418,white)
      p(k.cornerShaft,metal,s*2.065,.303,-.891,.12,2.913,.109,brass)
      candle(p,s*2.064,3.239,-.891,.453)
      p(k.escutcheon,metal,2.182*s,.304,.391,.238,.627,.049,brass,s*q)
    }
    p(timber,inlay,0,2.797,-.742,4.293,.19,1.042,ivory)
    p(timber,inlay,0,2.042,-.191,4.136,.179,.673,ivory)
    for(let j=-7;j<=7;j++){
      const x=.266*j,z=.354+.043*sin(j*3)
      p(cube,m.plain,x,2.147,z-.411,.245,.071,.736,ivory)
      if(j%7!==0&&j%7!==3&&j%7!==-4)p(cube,m.plain,x+.136,2.216,-.212,.114,.125,.429,black)
      p(cube,metal,x,1.31,-.176,.039,1.223,.052,brass)
      p(drum,metal,x,.741,-.249,.089,.212,.091,gold,0,q)
    }
    folio(p,0,2.917,-.786,1.526,.746)
    p.light(0,2.127,1.421)
    return [2.291,1.387,3.949]
  }
  function windChest(p){
    p(k.plinth,m.edge,0,0,0,2.311,.293,1.134,slate)
    for(const s of sides){
      p(timber,inlay,2.158*s,2.077,0,.232,3.713,1.421,white)
      p(k.cornerShaft,metal,2.17*s,.278,.829,.136,3.763,.124,brass)
      p(k.pinnacle,metal,2.17*s,4.03,.829,.24,1.315,.258,gold)
      p(k.ratchet,metal,s*1.599,.992,.727,.891,.89,.886,brass)
      p(cube,metal,s*1.617,2.481,.936,.127,3.192,.096,gold)
    }
    for(let j=0;j<2;j++){
      const v=.621+1.561*j
      p(timber,inlay,0,v,0,4.284,.237,1.814,white)
      for(let i=0;i<7;i++){
        p(cube,m.plain,0,v+.189+i*.192,0,3.929,.201,i%2?1.294:1.588,i%2?black:0x915b45)
      }
    }
    p(timber,inlay,0,3.769,0,4.291,.28,1.771,white)
    for(let i=-2;i<=2;i++){
      const h=1.458+.271*i
      p(drum,metal,.584*i,3.896+h/2,-.317,.191,h,.191,bronze)
      p(drum,metal,.584*i,3.891+h,-.317,.214,.133,.214,gold)
      p(drum,metal,.584*i,3.978+h,-.317,.169,.044,.169,black)
    }
    medallion(p,13,0,2.174,.996,.642)
    p.light(0,3.076,1.479)
    return [2.419,1.169,6.132]
  }
  function score(p){
    cabinet(p,0,0,4.613,1.143,1.754,4)
    p(timber,inlay,0,2.921,-.526,4.632,3.032,.229,white)
    for(const u of sides){
      p(cube,m.plain,u*1.012,2.979,-.356,1.971,2.563,.104,ivory)
      for(let j=0;j<3;j++){
        const v=2.107+j*.823
        for(let t=-2;t<=2;t++)p(cube,m.plain,u*1.017,v+.114*t,-.297,1.764,.019,.021,lead)
        for(let i=0;i<6;i++){
          const x=u*1.017+(i-2.5)*.283,y=v+.067*((i*p.id+i*i+3*j)%7-3)
          p(ball,m.plain,x,y,-.273,.077,.044,.041,i?black:carpet,0,0,.273)
          p(cube,m.plain,x+.057,y+.117,-.258,.026,.247,.022,lead)
        }
      }
      candle(p,u*1.926,1.146,.314,.806)
    }
    p(k.lancetHood,metal,0,4.328,-.426,1.61,.841,.181,brass)
    p(k.star,metal,0,4.683,-.332,.294,.305,.16,gold)
    folio(p,0,1.154,.24,1.926,.382)
    p.light(0,2.692,1.124)
    return [2.437,1.047,5.314]
  }
  function stops(p){
    cabinet(p,0,0,4.581,1.128,1.739)
    p(timber,inlay,0,2.57,-.371,4.274,2.937,.739,white)
    for(const s of sides){
      p(k.cornerShaft,metal,s*2.161,1.092,-.114,.13,3.29,.14,brass)
      p(k.pinnacle,metal,s*2.161,4.377,-.113,.153,1.079,.166,gold)
      panel(p,8,1.473*s,2.536,.012,1.287,2.739)
      candle(p,s*1.963,1.153,.599,.643)
    }
    for(let j=-3;j<=3;j++){
      if(!j)continue
      for(let i=0;i<4;i++){
        const x=j*.579,y=1.448+i*.723,d=.331+.079*sin(i*2+j*17)
        p(drum,metal,x,y,d*.5,.091,d,.096,brass,0,q)
        p(drum,m.plain,x,y,d,.173,.156,.171,ivory,0,q)
        p(drop,metal,x,y,d+.087,.058,.087,.033,bronze)
      }
    }
    p(timber,inlay,0,4.13,-.166,4.517,.192,1.153,ivory)
    p(k.lancetHood,metal,0,4.222,.017,2.128,1.343,.126,gold)
    p(k.moon,metal,0,4.558,.039,.347,.331,.327,brass)
    p.light(0,2.536,1.728)
    return [2.413,1.031,5.759]
  }
  function trumpetStand(p){
    cabinet(p,0,0,4.355,1.307,1.726)
    p(velvet,inlay,0,1.311,0,3.854,.069,1.776,white)
    for(let i=-3;i<=3;i++){
      const x=i*.547,v=2.147+.214*cos(i*2)
      p(drum,metal,x,1.367+v*.5,0,.091,v,.091,pearl)
      p(k.trumpet,metal,x,1.492+v,0,.883,1.133,.887,pearl)
      for(const h of [1.472,2.647,3.261])p(drum,metal,x,h,0,.126,.093,.132,gold)
      for(let j=0;j<4;j++)p(drum,m.plain,x,1.971+.131*j,.101,.039,.046,.044,black,0,q)
    }
    for(const s of sides){
      p(k.cornerShaft,m.plain,s*2.055,1.284,-.227,.186,3.682,.174,oak)
      p(k.pinnacle,metal,s*2.055,4.907,-.226,.164,1.048,.185,brass)
      p.candles(1.794*s,1.353,.577,3,.192)
    }
    for(const y of [1.51,2.609])p(drum,metal,0,y,.181,.061,4.179,.061,brass,0,0,q)
    p.light(.068,3.179,1.357)
    return [2.37,.967,5.984]
  }
  // Fan of tuned silver whistles. The single guttering taper below the
  // central pipe echoes the flanking pipes of the matching weapon stand.
  function silverReeds(p){
    cabinet(p,0,0,4.719,1.162,1.903)
    p(k.ogive,m.plain,0,1.081,-.823,2.274,6.289,.271,black)
    p(k.archivolt,metal,0,1.151,-.764,2.278,6.329,.274,brass)
    p(k.giltRib,metal,0,1.116,-.681,2.311,6.329,.181,gold)
    panel(p,10,0,2.203,-.651,4.123,1.981)
    medallion(p,14,0,5.985,-.666,.681)
    for(let j=-5;j<=5;j++){
      const h=4.213-.314*Math.abs(j),x=.367*j
      p(drum,metal,x,1.191+h/2,-.091,.128,h,.128,pearl)
      p(drum,metal,x,1.271+h,-.091,.152,.128,.149,brass)
      p(drum,metal,x,1.373+h,-.091,.087,.151,.093,pearl)
      p(cube,m.plain,x,.932+h,.032,.181,.113,.024,black)
      for(let i=0;i<5;i++)p(disc,m.plain,x,1.907+.176*i,.037,.052,.049,1,black)
      for(const v of [1.324,2.996])p(drum,metal,x,v,-.091,.147,.106,.147,brass)
    }
    for(const s of sides){
      p(k.cornerShaft,metal,s*2.151,1.169,-.187,.124,3.379,.128,gold)
      p(k.pinnacle,metal,s*2.151,4.517,-.188,.176,1.517,.165,brass)
      p(k.pinion,metal,s*1.542,1.162,.412,.385,1.328,.542,pearl,0,0,.179)
      p(k.leftPinion,metal,s*1.542,1.162,.413,.385,1.328,.542,pearl,0,0,-.179)
    }
    p(k.basin,metal,0,1.164,.484,.531,.459,.416,brass)
    candle(p,0,1.547,.467,.336)
    p.light(0,2.021,.831)
    return [2.466,1.082,7.568]
  }
  function lampNiche(p){
    p(k.ogive,m.edge,0,.013,-.269,2.349,6.786,.514,slate)
    p(k.ogive,m.plain,0,.138,-.211,2.064,6.462,.128,black)
    p(k.archivolt,metal,0,.028,.062,2.264,6.783,.431,brass)
    p(k.giltRib,metal,0,.059,.106,2.247,6.713,.09,gold)
    for(const s of sides){
      p(k.clusteredPier,m.edge,1.87*s,0,.172,.223,4.829,.227,pearl)
      p(k.pinnacle,metal,1.87*s,4.828,.171,.266,2.003,.267,brass)
      p.candles(1.546*s,.034,.764,4,.289)
    }
    p(k.altar,m.edge,0,.023,.176,1.582,1.458,1.201,pearl)
    p(k.basin,metal,0,1.641,.239,.924,.623,.746,brass)
    p(wire,metal,0,3.021,.068,1.319,1.319,1.737,brass)
    for(let i=-2;i<=2;i++){
      const x=i*.278,h=2.093+.46*cos(i*.902)
      candle(p,x,h,.262,.627)
      p(drum,metal,x,(h+1.845)/2,.263,.087,h-1.844,.091,gold)
    }
    p(k.garnet,m.glow,0,3.714,.262,.316,.929,.308,hot)
    p(k.crownMark,metal,0,4.595,.194,.581,.892,.226,gold)
    p.light(0,3.398,1.051)
    return [2.544,1.219,7.157]
  }

  // Only the plinth is permanent. The field event supplies the chest, hinge
  // animation and glow, then removes them when the reward has been claimed.
  function reliquary(p,id){
    const silver=id===14||id===59||id===65,band=silver?pearl:gold
    p(k.plinth,m.edge,0,.023,0,1.148,.199,.777,slate)
    p(k.plinth,metal,0,.212,0,1.071,.091,.686,brass)
    p(timber,inlay,0,.554,0,1.913,.513,1.077,white)
    for(const s of sides){
      panel(p,silver?10:9,0,.562,.546*s,1.841,.478,white,s>0?0:PI)
      for(const u of [.548,.892]){
        p(cube,metal,u*s,.561,0,.077,.532,1.123,band)
        for(const v of [.377,.748])p(drop,metal,u*s,v,.577,.037,.042,.033,bronze)
      }
      const x=.829*s
      p(k.cornerShaft,metal,x,0,.619,.093,.863,.091,band)
      if(id===65){
        for(let i=0;i<3;i++)p(s>0?k.pinion:k.leftPinion,m.edge,s*.689,.917,-.179-.142*i,.352,.737+i*.244,.676,ivory)
      }else if(id===59){
        for(let i=0;i<3;i++){
          const h=.288+i*.207+(s>0?.223:0),u=s*(.644+i*.158)
          p(drum,metal,u,.914+h/2,-.336,.071,h,.074,pearl)
          p(drum,m.plain,u,.923+h,-.336,.049,.015,.048,black)
          p(drum,metal,u,.871+h,-.336,.08,.037,.08,brass)
        }
      }else if(id===4){
        p(k.urn,metal,x,.913,-.272,.81,.87,.81,gold)
        p(wire,metal,x,1.394,-.273,.242,.263,.749,brass)
      }else if(id===53){
        for(let i=0;i<3;i++)p(velvet,inlay,x,.994+.152*i,-.247,.374,.149,.629,i%2?ivory:carpet)
      }else if(id===14){
        for(let i=0;i<4;i++){
          p(cube,metal,x,1.001+i*.145,-.264,.323,.139,.479,pearl)
          p(cube,metal,x,1.001+i*.145,-.021,.09,.064,.031,brass)
        }
      }else for(let i=0;i<3;i++)candle(p,x,.916,-.584+i*.238,.631-.157*i)
      candle(p,x,.916,.33,s>0?.211:.421)
    }
    p(cube,metal,0,.83,0,2.114,.097,1.333,band)
    p(velvet,inlay,0,.888,0,2.061,.055,1.261,id===53?carpet:white)
    medallion(p,id===65?15:id===59?14:12,0,.554,.581,.236)
    return p.block(0,0,2.329,1.567,id===65?2.307:2.146)
    p.light(0,1.791,1.364)
  }
  function scriptorium(p){
    cabinet(p,0,0,4.574,1.19,1.932,5)
    p(velvet,inlay,-.277,1.196,.036,2.188,.047,1.951,white)
    p(velvet,inlay,-.277,.657,.991,2.186,1.115,.061,ivory)
    panel(p,9,-.277,.657,1.025,1.913,.983)
    folio(p,-.284,1.228,.053,1.953,.644)
    scrollBin(p,-1.789,1.197,-.223)
    p(k.urn,metal,1.327,1.201,.17,.991,.987,.982,bronze)
    p(disc,m.plain,1.327,1.764,.167,.14,.144,1,black,0,-q)
    for(let i=0;i<3;i++){
      const r=.158+.239*i
      p(k.pinion,m.plain,1.321,1.711,.162-i*.041,.179,1.326,.235,i===1?ivory:pearl,0,0,-r)
      p(k.rachis,metal,1.316,1.711,.173-i*.041,.179,1.326,.262,brass,0,0,-r)
    }
    for(const s of sides)candle(p,1.926*s,1.197,.593,.604)
    p.light(.391,2.583,1.098)
    return [2.394,1.088,3.166]
  }
  function seals(p){
    cabinet(p,0,0,4.361,1.084,1.901)
    p(timber,inlay,0,2.357,-.707,3.957,2.698,.154,white)
    for(const y of [1.426,2.791,3.728])p(timber,inlay,0,y,-.409,4.153,.146,.813,white)
    for(let i=-3;i<=3;i++){
      const u=i*.527
      p(drum,metal,u,1.604,-.363,.221,.221,.224,brass)
      p(drum,metal,u,1.864,-.362,.102,.39,.104,gold)
      p(ball,m.plain,u,2.168,-.362,.17,.304,.169,i%2?black:carpet)
      p(drum,m.plain,u,3.158,-.369,.185,.581,.184,i%2?carpet:ivory)
      p(drum,metal,u,3.337,-.369,.19,.101,.193,brass)
    }
    panel(p,5,.137,1.118,.461,1.913,.821,ivory,.048,-q)
    p(drum,m.plain,.713,1.135,.529,.183,.062,.179,carpet)
    p(k.sun,metal,.714,1.173,.529,.128,.128,.22,gold,0,-q)
    p(k.basin,metal,-1.468,1.107,.43,.367,.474,.361,brass)
    p(disc,m.plain,-1.468,1.509,.431,.372,.373,1,carpet,0,-q)
    p.candles(1.659,1.097,.469,5,.259)
    p.light(.303,2.417,1.337)
    return [2.331,1.101,3.911]
  }
  function bookShrine(p){
    scriptorium(p)
    p(k.ogive,m.plain,0,1.204,-.791,2.176,5.449,.327,lead)
    p(k.archivolt,m.edge,0,1.201,-.638,2.184,5.462,.381,pearl)
    p(k.giltRib,metal,0,1.201,-.581,2.186,5.463,.074,gold)
    for(const s of sides){
      p(k.cornerShaft,metal,2.105*s,1.146,-.494,.123,3.928,.158,brass)
      p(k.pinnacle,metal,2.11*s,5.076,-.51,.221,1.616,.219,gold)
      p(k.pinion,metal,s*.195,3.729,-.613,.469,1.652,1.093,brass,s<0?PI:0,0,-.418)
    }
    medallion(p,14,0,4.092,-.346,1.012)
    p(k.moon,metal,0,5.557,-.431,.387,.397,.331,gold)
    p.light(0,4.341,1.479)
    return [2.446,1.15,6.914]
  }

  // The face, split edges and inlaid lines share one curved surface.
  // Each half has a solid return down its broken edge, visible in profile.
  const mask=[],insets=[]
  for(const s of sides){
    const width=y=>1.603*Math.sqrt(Math.max(0,1-(y/2.171)**2))*(.968+.071*y)
    function marble(x,y){
      const u=1-x/Math.max(.001,width(y)),a=Math.sqrt(Math.max(0,1-(1-u)**2))
      const ridge=(i,j,w,h)=>Math.exp(-(((x-i)/w)**2+((y-j)/h)**2))
      const seam=.054*sin(8*y)+.032*sin(17*y)+.036*sin(3*y)
      const z=width(y)*.694+.259*ridge(0,.087,.158,.772)+.228*ridge(.032,-.419,.158,.208)
        +.106*ridge(.195,-.487,.124,.136)+.114*ridge(.752,-.312,.477,.414)
        -.181*ridge(.623,.173,.411,.237)+.102*ridge(.622,.123,.387,.137)
        +.166*ridge(.61,.517,.546,.169)+.173*ridge(.139,-1.421,.539,.379)
        +.144*ridge(.134,-.813,.353,.089)+.174*ridge(.057,-.983,.352,.102)
      return [s*(x+.042)+seam*u,y+.061*s,z*a]
    }
    mask.push(join([
      grid(25,52,(u,v)=>{
        const y=(v-.5)*4.342
        return marble(width(y)*sin(u*q),y)
      },false,s<0),
      grid(1,52,(u,v)=>{
        const [x,y,z]=marble(0,(v-.5)*4.342)
        return [x,y,z*(1-u)]
      },false,s>0),
      grid(1,52,(u,v)=>{
        const y=(v-.5)*4.342
        const [x,b]=marble(width(y)*u,y)
        return [x,b,0]
      },false,s>0)
    ]))
    function line(x0,x1,y0,arch,thickness,tilt=0){
      insets.push(grid(24,3,(u,v)=>{
        const x=x0+u*(x1-x0),y=y0+tilt*u+sin(PI*u)*(arch+(v-.5)*thickness)
        const [a,b,c]=marble(x,y)
        return [a,b,c+.026]
      },false,s<0))
    }
    line(.249,1.014,.133,-.088,.033,.084)
    line(.196,1.101,.49,.117,.067,-.017)
    line(.068,.216,-.547,.031,.042,.011)
    line(0,.446,-.899,-.018,.045,.037)
  }
  const engraving=join(insets)
  function fractured(p){
    p(k.plinth,m.edge,0,0,0,2.429,.471,1.231,slate)
    p(k.plinth,metal,0,.467,0,2.229,.157,1.176,brass)
    p(k.plinth,m.edge,0,.619,0,1.699,.92,.974,pearl)
    panel(p,11,0,1.076,.981,2.311,.782,white)
    p(k.abacus,metal,0,1.537,0,1.474,.23,.991,gold)
    p(k.clusteredPier,m.edge,0,1.669,-.467,.726,2.433,.493,slate)
    for(const r of [2.372,2.531])p(wire,metal,0,4.758,-.641,r,r,1.027,gold)
    for(let i=-9;i<=9;i++){
      const a=i*.183
      p(drop,metal,2.518*sin(a),4.758+2.518*cos(a),-.618,.11,.471+.213*cos(i*3),.156,gold,0,0,-a)
    }
    p(engraving,m.plain,0,4.143,-.142,1,1,1,0x48373a)
    for(const s of sides){
      p(mask[s<0?0:1],m.plain,0,4.143,-.142,1,1,1,s<0?0xbcada3:0xaeacaf)
      for(let i=0;i<5;i++){
        const a=-s*(.782-.099*i)
        p(s>0?k.pinion:k.leftPinion,m.plain,s*.728,2.119+.207*i,-.337-.158*i,1.257,2.574+i*.752,.953,i%2?pearl:ivory,0,0,a)
        p(s>0?k.rachis:k.leftRachis,metal,s*.728,2.12+.207*i,-.31-.158*i,1.257,2.574+i*.752,.953,brass,0,0,a)
      }
      p.candles(s*1.913,.629,.171,6,.296)
    }
    p.light(-.987,5.642,2.312)
    p.light(.949,3.171,2.146)
    return [2.541,1.279,8.079]
  }
  function rood(p){
    const h=4.842
    for(let i=-1;i<=1;i++){
      const a=p.offset(1.537*i,0,.377*Math.abs(i),-i*.489)
      a(k.ogive,m.plain,0,.207,0,.815,h,.172,carpet)
      a(velvet,inlay,0,1.924,.018,1.504,3.354,.084,white)
      for(const s of sides){
        const b=a.offset(0,0,s>0?.066:-.201,s>0?0:PI)
        b(k.archivolt,metal,0,.173,.099,.809,h,.109,gold)
        panel(b,3,0,1.929,.031,1.457,3.286)
        b(k.escutcheon,metal,0,1.219,.088,.489,1.802,.048,brass)
        b(k.escutcheon,m.plain,0,1.301,.103,.43,1.618,.047,carpet)
        b(i?k.moon:k.sun,metal,0,2.169,.14,.354,.413,.156,gold)
        b(k.star,metal,0,3.786,.136,.148,.241,.094,gold)
        for(const j of [-1,1])b(cube,metal,.671*j,1.887,.044,.037,3.237,.048,gold)
        a(k.cornerShaft,m.plain,s*.797,0,0,.079,4.149,.091,oak)
        a(k.plinth,metal,s*.794,0,0,.127,.225,.309,brass)
        for(const y of [.737,3.177,4.112])a(drum,metal,s*.793,y,0,.102,.162,.105,brass)
      }
      a(k.pinnacle,metal,0,4.996,-.049,.153,.643,.169,gold)
    }
    p.light(0,2.971,1.862)
    return [2.451,1.212,5.68]
  }
  function lastWord(p){
    p(k.plinth,m.edge,0,0,0,2.418,.31,1.279,slate)
    p(k.ogive,m.edge,0,.263,-.552,2.113,6.968,.454,pearl)
    p(k.ogive,m.plain,0,.314,-.47,1.931,6.603,.071,black)
    p(k.archivolt,metal,0,.278,-.331,2.097,6.937,.271,brass)
    p(k.giltRib,metal,0,.283,-.276,1.984,6.742,.071,gold)
    p(k.ogive,m.edge,0,1.132,-.211,1.109,3.973,.193,slate)
    p(k.tracery,metal,0,1.214,-.099,1.082,3.866,.099,brass)
    p(k.moon,metal,0,5.796,-.307,.432,.467,.551,gold)
    p(velvet,inlay,0,1.056,.342,3.487,.169,1.524,white)
    p(craft.curtain,inlay,0,.311,1.122,1.929,.219,.617,ivory)
    folio(p,0,1.141,.477,1.863,.452)
    for(const s of sides){
      p(k.cornerShaft,metal,1.983*s,.258,-.344,.112,5.155,.136,brass)
      p(k.pinnacle,metal,s*1.991,5.379,-.329,.197,1.711,.211,gold)
      p(k.plinth,m.edge,1.316*s,.259,.211,.318,.75,.53,lead)
      candle(p,s*1.452,1.143,.414,.698)
      p.candles(s*1.99,.344,.676,4,.298)
    }
    p.light(.941,3.099,1.813)
    return [2.468,1.314,7.554]
  }

  function oblivion(p){
    lastWord(p)
    // A pale stele rises out of the black arch. The light of the eclipse
    // is broken by the phases of the moon down the centre of the stone.
    p(k.ogive,m.plain,0,1.18,.065,1.071,3.986,.161,0xbbac98)
    p(k.archivolt,metal,0,1.189,.124,1.082,4.014,.079,gold)
    for(let i=0;i<5;i++){
      const y=2.268+i*.501
      p(i===4?k.sun:k.moon,metal,0,y,.153,.197,.211,.173,bronze,i<2?PI:0)
    }
    for(const s of sides){
      const u=2.132*s
      p(k.clusteredPier,m.edge,u,.271,-.673,.217,9.989,.228,pearl)
      p(k.pinnacle,metal,u,10.226,-.673,.309,2.436,.332,brass)
      for(const y of [.299,4.126,6.987,9.871])p(k.abacus,metal,u,y,-.673,.341,.284,.342,gold)
      p(timber,inlay,1.104*s,8.068,-.719,3.688,.092,.114,white,0,0,.967*s)
      p.candles(.876*s,.313,1.217,5,.232)
    }
    medallion(p,14,0,8.911,-.381,1.813)
    p(hoop,m.glow,0,8.911,-.363,1.441,1.441,1,0xffad57)
    for(let i=0;i<12;i++){
      const a=PI*i/6
      p(drop,metal,1.938*sin(a),8.911+1.938*cos(a),-.369,.091,.473,.086,gold,0,0,-a)
    }
    p.light(.107,8.947,1.348)
    return [2.476,1.398,12.716]
  }
  function bookBridge(p){
    // Two transverse arches seat on the existing rail posts at the
    // corners of the crossing. Both stair approaches remain open.
    for(const s of sides){
      const a=p.offset(0,0,-11.4*s,s>0?0:PI)
      for(const d of sides){
        const b=a.offset(0,0,d*.231,d>0?0:PI)
        b(k.archivolt,m.edge,0,4.859,0,10.798,9.819,.429,pearl,0,0,0,111)
        b(k.giltRib,metal,0,4.873,.063,10.684,9.759,.084,gold,0,0,0,97)
        medallion(b,s>0?14:15,0,11.557,.103,1.794)
        b(k.pinnacle,metal,0,13.238,0,.351,2.064,.412,gold)
        for(const r of sides){
          b(cube,metal,2.168*r,12.707,.065,.074,3.505,.068,brass,0,0,-r*.71)
          standard(b,r*8.524,3.518,.223,6.629,s>0?1:0,2.66)
        }
      }
      for(const r of sides){
        a.block(11.348*r,0,1.222,1.341,6.331)
        a(k.clusteredPier,m.edge,11.348*r,0,0,.614,6.331,.691,pearl)
        a(k.abacus,metal,11.348*r,4.824,0,.744,.392,.794,brass)
      }
      for(let i=0;i<3;i++)a(k.moon,metal,0,8.933-i*.844,.077,.278,.311,.233,gold)
      a(cube,metal,0,8.836,0,.037,3.563,.041,gold)
    }
  }

  // The great organ is a loft above the nave of the boss room.
  // Both footings are on empty pier sites, 11.4 m off the travel line.
  function choirPost(p){
    p(k.plinth,m.edge,0,.021,0,2.351,.69,2.096,slate)
    p(k.plinth,metal,0,.701,0,2.283,.226,2.017,brass)
    p(k.clusteredPier,m.edge,0,.908,-.846,1.332,14.284,1.14,pearl,0,0,0,104)
    for(const y of [.917,2.118,6.073,6.78,13.93,14.73]){
      p(k.abacus,metal,0,y,-.848,1.613,.301,1.418,brass,0,0,0,92)
    }
    angel(p.offset(0,.91,.946))
    for(const s of sides){
      p(k.cornerShaft,metal,1.792*s,.848,-.43,.154,9.632,.17,gold)
      p(k.pinnacle,metal,1.794*s,10.393,-.43,.283,3.462,.293,brass)
      p.candles(s*1.934,.962,1.437,6,.299)
    }
    medallion(p,15,0,10.424,.452,1.484)
    p.light(0,8.818,2.498)
    return [2.543,2.329,15.617]
  }
  function organLoft(p){
    const raised=p.offset(0,0,-19)
    raised(k.archivolt,m.edge,0,.039,-.371,10.319,11.216,1.386,pearl,0,0,0,88)
    raised(k.giltRib,metal,0,.039,-.301,10.319,11.216,.113,gold,0,0,0,84)
    raised(timber,inlay,0,6.872,-.307,22.879,1.142,1.747,ivory,0,0,0,91)
    for(const v of [6.416,7.37])raised(cube,metal,0,v,.577,22.981,.113,.161,gold,0,0,0,86)
    for(let i=-20;i<=20;i++){
      const h=3.847+4.713*(1-Math.abs(i)/21)+1.059*cos(i*.558),x=i*.466
      raised(drum,metal,x,7.42+h/2,-.221,.206,h,.207,i%5?pearl:gold,0,0,0,92)
      for(const y of [7.565,7.36+h])raised(drum,metal,x,y,-.221,.231,.142,.231,brass,0,0,0,71)
      raised(cube,m.plain,x,7.059+h,-.028,.171,.305,.043,black)
      raised(cube,m.plain,x,8.011,-.024,.186,.551,.042,black)
      if(i%2===0)panel(raised,8,x,6.874,.587,.881,.832)
    }
    for(const s of sides){
      raised(k.pinnacle,metal,s*9.926,7.427,.07,.707,8.338,.689,brass)
      standard(raised,s*8.516,2.047,.725,5.33,1,2.271)
      for(let j=0;j<5;j++){
        const r=-s*(.816-.114*j),H=4.781+j*.866
        raised(s>0?k.pinion:k.leftPinion,m.plain,s*1.046,7.579+j*.13,.791+.058*j,1.907,H,.988,j%2?pearl:ivory,0,0,r,76)
        raised(s>0?k.rachis:k.leftRachis,metal,s*1.046,7.579+j*.13,.837+.058*j,1.907,H,.996,brass,0,0,r,76)
      }
      raised.light(s*3.164,9.731,3.628)
    }
    medallion(raised,14,0,9.623,1.621,2.739)
    raised(k.star,m.glow,0,9.623,1.64,.726,.747,.305,hot)
  }
  function ritualPaving(p,main){
    const r=main?9.412:6.901
    for(const f of [.598,.641,1,1.056])p(hoop,metal,0,.044,0,r*f,r*f,1,brass,0,-q)
    for(let i=0;i<24;i++){
      const a=i*PI/12,x=r*.811*sin(a),z=r*.811*cos(a)
      p(k.sun,metal,x,.061,z,.539,.592,.047,brass,a,-q)
      if(i%3===0){
        medallion(p,main?15:14,x,.071,z,r*.133,-q)
        const u=r*1.158
        p(drop,metal,u*sin(a),.04,u*cos(a),.29,.024,1.147,gold,a)
      }
    }
  }

  // Left and right of the main wall bay. Use a workbench appropriate to
  // the room, or a low cupboard with candles, charts, books, water, tools or jars.
  function alongside(model,kind,id,side){
    if(model===score)return [scrolls,ledger]
    if(model===gauges)return [4,3]
    if(model===clappers)return [foundry,4]
    if(model===swatches)return [bolts,ledger]
    if(model===offering)return [sideRank,sideRank]
    if([pallRack,robe,linen,vestry,tapestry,embroidery,velvetChest].includes(model)){
      return side===0?[bolts,chemise]:[5,side===2?bolts:ledger]
    }
    if([bookShrine,seals,scriptorium].includes(model))return [scrolls,2]
    if([tabernacle,candleChoir,epitaph,grille,shrine,angel,vigil,oblivion].includes(model))return [0,0]
    if(model===greatOrgan||model===serviceOrgan)return [stops,trumpetStand]
    if(model===pipes||model===windChest)return [4,stops]
    if(![plans,archive,lectern,casework,astrolabe,ledger,wingedSky,weathercock,windFlag,telescope].includes(model)){
      if(kind==='water'||kind==='east')return [3,5]
      if(kind==='bell'||kind==='roof')return [4,5]
      return [5,1]
    }
    if(kind==='water')return side===0?[3,5]:[4,side===2?3:scrolls]
    if(kind==='bell')return side===1?[foundry,scrolls]:[4,side?1:foundry]
    if(kind==='roof')return side===0?[1,vane]:[side===2?telescope:1,side===1?4:ledger]
    if(kind==='east')return side===3?[3,5]:[side===0?oils:linen,3]
    if(kind==='gallery')return side===1?[casement,ledger]:[1,side===0?casement:2]
    if([4,70,95,96].includes(id))return side===1?[balance,oils]:[side?ledger:5,side===2?2:scrolls]
    if([28,29,53,97,101,102,103].includes(id))return side===2?[bolts,1]:[ledger,side?5:bolts]
    if([32,43,44,55,56,57,58,59,60].includes(id))return side===1?[2,trumpetStand]:[scrolls,1]
    return [[5,scrolls],[2,scrolls],[ledger,1],[1,2]][side]
  }

  // A wall bay is selected from the real boundary. At recesses and corners,
  // never choose a return, a landing, or the bay containing the gate lever.
  const doors=layout.chapel.devices.map(g=>g.trigger)
  function room(id,banner,tile,walls,stations){
    const zone=layout.zones.get(id),{h,kind}=zone
    const bays=new Set(zone.cells.filter(t=>!t.step&&!doors.includes(t)&&!t.mirror&&!t.bolt).map(t=>t.j*256+t.i))
    const corners=[],edges=[[],[],[],[]]
    const vista=id===24||id===66
    const occupied=layout.blocks.filter(o=>Math.abs(o.layer-h)<.1&&Math.hypot(o.x-zone.x,o.z-zone.z)<103)
    for(const t of doors)if(Math.abs(t.h-h)<.1)occupied.push({x:t.x+2.04,z:t.z-2.23,rx:.84,rz:.8})
    function free(x,z,w,d){
      return !occupied.some(b=>{
        const flip=Math.abs(sin(b.angle||0))>.5
        return Math.abs(x-b.x)<w+(flip?b.rz:b.rx)&&Math.abs(z-b.z)<d+(flip?b.rx:b.rz)
      })
    }
    for(const t of zone.cells){
      if(t.step||doors.includes(t))continue
      const u=t.i-zone.i+.5,v=t.j-zone.j+.5
      const aisle=id===44&&Math.abs(u)<=1.5&&v<2.5||id===57&&Math.abs(t.i+.5)<1
      if(!aisle&&[0,1,256,257].every(n=>bays.has(t.j*256+t.i+n))&&!(vista&&v===.5)&&
          !(id===104&&Math.abs(u)<2))corners.push({x:t.x+3.8,z:t.z-3.8,u,v})
      // A landing can be in the outermost row. Leave its wall bay free
      // of deep cabinets so the actor can turn below the camera.
      if(t===zone.center)continue
      for(const e of t.sides){
        if(e.door||e.stair||e.port||e.gate||t.bolt||t.mirror||e.open&&[27,71,87,98].includes(id))continue
        const r=e.angle+(e.cell===t?PI:0),side=(8-Math.round(r/q))%4
        if(id===104&&Math.abs(t.i)<3||id===98&&Math.abs(t.i)<2||id===44&&t.j<=43&&t.i< -2)continue
        if(id===20&&side===0&&Math.abs(t.i)<2)continue
        const x=e.x+2.063*sin(r),z=e.z+2.063*cos(r)
        const a=t.i-zone.i,b=t.j-zone.j
        const offset=side%2?b:a,reach=side%2?a:b
        const score=2.65*Math.abs(offset)+Math.abs(reach)+(reach*(side<2?1:-1)<=0?7:0)
        edges[side].push({x,z,r,score,open:!!e.open||id===104})
      }
    }

    const p=at(zone.x,h,zone.z)
    if(id===98)bookBridge(p)
    if(id===44)organLoft(p.offset(7.6,0,-22.8))
    if(id===44||id===45||id===47)ritualPaving(p,id===44)
    if(id===104){
      pavement(p,15,2.924)
      for(const s of sides){
        for(let i=1;i<=6;i++){
          p(plane,m.carpet,s*i*bay,.016,0,3.173,bay,1,ivory,q,-q,0,88)
          for(const d of sides)p(cube,metal,s*i*bay,.036,d*1.589,bay,.019,.052,gold)
        }
        const x=s*8.43
        craft.candlestand(p,x,0,2.833,2.223)
        p.block(x,2.833,.924,.91,3.097)
        standard(p,x,2.991,3.391,5.281,1,2.011)
        p(k.clusteredPier,m.edge,x,0,3.541,.241,8.513,.22,slate)
        p(k.pinnacle,metal,x,8.498,3.542,.371,2.767,.357,brass)
        const n=p.offset(0,0,-11.212)
        for(const i of [0,1,2]){
          const u=s*(4.581+4.56*i)
          n(k.clusteredPier,m.edge,u,-.051,0,.239,8.179,.252,slate)
          n(k.pinnacle,metal,u,8.101,0,.234,1.846,.254,gold)
          n(k.abacus,metal,u,1.087,0,.283,.272,.289,brass)
          standard(n,u,2.193,.267,5.833,i%2?0:1,2.196)
          n(cube,metal,u,1.693,.277,.282,.12,.631,brass)
          candle(n,u,1.757,.493,.609)
          n.block(u,.052,.551,.581,8.179)
        }
        for(const i of [1,2])n(k.archivolt,m.edge,s*4.56*(i+.505),7.714,.168,2.177,2.839,.388,pearl)
      }
    }else if(!vista){
      if(kind==='water'){
        // The rim crosses the stream like two extra bars of its grating.
        for(const r of [3.026,3.393])p(hoop,metal,0,.051,0,r,r,1,r>3.1?bronze:gold,0,-q)
        for(const s of sides){
          p(craft.banks[tile-12],inlay,0,.046,0,3,3,1,white,0,-q,s>0?0:PI)
          p(cube,metal,s*3.595,.031,0,.066,.024,13.326,brass)
          for(const d of sides){
            p(cube,metal,s*2.097,.029,d*6.637,3.071,.022,.068,brass)
            p(k.star,metal,s*3.591,.043,d*6.637,.368,.362,.067,gold,0,-q)
            medallion(p,tile===12?14:12,s*1.987,.049,d*5.021,.731,-q)
            for(let j=1;j<=4;j++){
              const a=s*j*.31
              p(drop,metal,3.738*sin(a),.05,d*3.738*cos(a),.113,.035,.331,gold,d*a)
            }
          }
        }
      }else pavement(p,tile,2.719,6.673)
    }
    if(zone.type==='宝箱'){
      const sign=id===53?1:-1
      const u=sign*2.492,v=-2.16
      occupied.push(reliquary(p.offset(u,0,v),id))
      zone.center.chapelStand={x:zone.x+u,y:h+.916,z:zone.z+v}
    }
    function install(model,x,z,r,wall,stock){
      const base=at(x,h,z,r)
      const raised=kind==='water'&&wall
      if(raised)culvert(base.offset(0,0,-.116))
      const p=raised?base.offset(0,.971,0):base
      p.id=id
      p.stock=stock
      p.banner=banner
      p.color=silk[banner]
      p.crest=[k.star,k.crownMark,k.sun,k.garnet,k.pinion,k.star][banner]
      const [w,d,H]=model(p)
      if(wall)occupied.push(base.block(0,0,6.781,Math.max(2*d,2.736),Math.max(6.9,H+(raised?.971:0))))
      else occupied.push(p.block(0,0,w*2,d*2,H))
      if(!wall&&kind!=='water'&&stock==null){
        // Fitted plinths and bordered runners tie freestanding groups to
        // the paving without putting geometry on the walkable route.
        const a=Math.min(2.884,w+.371),b=Math.min(2.782,d+.62)
        p(velvet,inlay,0,.024,0,2*a,.024,2*b,banner===1?ivory:0x917682,0,0,0,38)
        for(const s of sides){
          p(cube,metal,s*(a-.081),.039,0,.047,.008,2*b,brass)
          p(cube,metal,0,.039,s*(b-.081),2*a,.007,.046,brass)
        }
      }
      if(wall){
        const main=wall.side===0
        if(wall.open&&main&&id!==24&&(kind==='roof'||kind==='gallery')){
          // A coloured screen hangs from the outer stone arch. The two
          // neighbouring openings remain unglazed for views of the sky.
          craft.window(p,id===65||id===63?2:banner%4,0,1.066,-1.552,4.37,9.834)
          for(const s of sides)p(k.pinnacle,m.edge,2.933*s,5.21,-1.009,.286,4.494,.321,pearl)
        }
        if(!wall.open){
          // A carved backing carries the rod and the shelf. The tall
          // lancets of the original wall remain visible above it.
          p(timber,inlay,0,1.96,-1.213,5.592,3.883,.156,ivory)
          p(cube,metal,0,3.889,-1.123,5.627,.089,.162,gold)
          for(let i=-2;i<=2;i++)panel(p,8,i*1.077,1.904,-1.123,1.06,3.583,ivory)
        }
        for(const s of sides){
          const u=s*2.966
          p(k.clusteredPier,m.edge,u,0,-1.006,.133,wall.open?5.3:6.8,.181,slate)
          p(k.plinth,metal,u,0,-1.004,.271,.262,.273,brass)
          if(main||wall.open){
            const length=wall.open?3.179:4.413
            standard(p,u,2.016,-.793,length,banner,1.054)
            p(k.pinnacle,metal,u,2.061+length,-1.006,.151,1.049,.161,gold)
          }
          if(main||wall.side===2){
            craft.candlestand(p,u,0,.162,1.878)
          }else{
            p(cube,metal,u,2.188,-.703,.107,.096,.674,brass)
            candle(p,u,2.231,-.419,.556)
          }
        }
        if(main&&!raised){
          p(velvet,inlay,0,.022,1.984,4.044,.024,1.258,ivory)
          for(const s of sides)p(cube,metal,1.889*s,.043,1.984,.039,.013,1.262,gold)
        }
      }
    }
    const centres=[]
    for(const [side,model] of walls.entries()){
      if(!model)continue
      const w=side%2?1.414:3.416,d=side%2?3.416:1.414
      const edge=edges[side].sort((a,b)=>a.score-b.score).find(e=>free(e.x,e.z,w,d))
      if(edge){
        install(model,edge.x,edge.z,edge.r,{side,open:edge.open})
        centres.push({...edge,side,model})
      }
    }
    for(const {side,x,z,r,model} of centres){
      if(id===104||side&&(vista||zone.cells.length<21))continue
      const stock=alongside(model,kind,id,side)
      for(const s of sides){
        const edge=edges[side].find(b=>Math.abs(x+bay*s*cos(r)-b.x)<.01&&Math.abs(z-bay*s*sin(r)-b.z)<.01)
        if(!edge||!free(edge.x,edge.z,side%2?1.143:2.626,side%2?2.626:1.143))continue
        const choice=stock[s<0?0:1]
        const cupboard=typeof choice==='number'
        install(cupboard?counter:choice,edge.x,edge.z,r,null,cupboard?choice:-1)
      }
    }
    for(const [model,east,north,yaw] of stations){
      let best,score=Infinity
      for(const site of corners){
        const dist=(site.u-east)**2+(site.v-north)**2
        if(dist>=score||!free(site.x,site.z,2.52,2.52))continue
        best=site
        score=dist
      }
      if(!best)break
      const {x,z,u,v}=best
      const r=yaw??(Math.abs(u)>Math.abs(v)?-Math.sign(u)*q:v>0?0:PI)
      install(model,x,z,r)
      if([bier,shroud,epitaph,shrine,angel].includes(model))parts.roses(x,h,z,2.7,17)
    }
  }

  // Pairs across the processional aisle. Their final coordinates must lie
  // between four traversable cells, outside the clustered vault piers.
  const across=(left,right,north,east=1.5)=>[[left,-east,north],[right,east,north]]
  const west=1,blue=0,blackBell=2,chalice=3,ivoryHarp=4,scribes=5
  const compass=12,dial=13,eclipse=14,rose=15
  room(3,west,eclipse,[tabernacle,vigil,lectern,casework],[
    ...across(candelabrum,candelabrum,.5),...across(vigil,models.standard,-1.5),
    [scrolls,3.5,-.5],[oils,4.5,-.5],[vigil,.5,-.5]])
  room(48,west,compass,[candleChoir,archive,ledger,astrolabe],[
    ...across(candelabrum,candelabrum,.5),...across(lectern,vigil,-1.5,2.5),
    [vigil,-.5,-2.5],[ledger,.5,-3.5],[oils,2.5,.5]])
  room(70,west,compass,[casework,balance,seals,ledger],[
    ...across(models.standard,models.standard,.5,2.5),...across(ledger,scrolls,-.5),
    [archive,-3.5,-.5],[oils,-1.5,-2.5],[vigil,.5,-2.5],[plans,-.5,.5]])
  room(4,west,compass,[astrolabe,casework,balance,plans],[
    [sphere,.5,4.5],[oils,-.5,3.5],[tabernacle,1.5,3.5],
    ...across(models.standard,models.standard,1.5),...across(archive,scrolls,-1.5,2.5),
    ...across(ledger,astrolabe,-2.5),[vigil,3.5,-.5],[casework,-1.5,.5],[lectern,1.5,-.5]])
  room(75,blackBell,compass,[reservoirs,balance,oils,mortar],[
    ...across(models.standard,oils,1.5),...across(reservoirs,foundry,-1.5),
    [mortar,-2.5,-.5],[candelabrum,1.5,.5],[archive,1.5,3.5],[reservoirs,.5,1.5],[oils,-.5,-.5]])
  room(45,west,eclipse,[grille,seals,lectern,bookShrine],[
    [sphere,-.5,1.5],[astrolabe,1.5,1.5],...across(tabernacle,tabernacle,3.5,2.5),
    ...across(scrolls,ledger,-.5,2.5),...across(models.standard,models.standard,-2.5),
    [tablet,-3.5,1.5],[archive,3.5,.5],[vigil,.5,4.5]])
  room(71,blue,rose,[wingedFont,linen,gauges,lectern],[
    [spring,-.5,-1.5],[tablet,1.5,-1.5],...across(models.standard,models.standard,.5,2.5),
    ...across(ledger,candelabrum,-1.5,2.5),[aquamanile,-2.5,3.5],[vigil,-2.5,6.5],
    [shrine,-2.5,9.5],[plans,3.5,4.5]])
  room(8,west,compass,[epitaph,astrolabe,scrolls,shrine],[
    ...across(tablet,tablet,.5,2.5),...across(models.standard,ledger,-.5),[bier,3.5,-2.5],
    [vigil,3.5,-3.5],[tablet,5.5,-.5],[tablet,-3.5,1.5],[scrolls,1.5,1.5]])
  room(72,west,rose,[grille,roseFrame,tabernacle,lectern],[
    [candelabrum,-.5,.5],[candelabrum,1.5,.5],[models.standard,-.5,-1.5],
    [ledger,3.5,1.5],[casework,4.5,-.5],[vigil,5.5,.5],[tablet,.5,-3.5]])
  room(9,west,eclipse,[pallRack,chemise,swatches,bolts],[
    [shroud,-.5,1.5],[bolts,1.5,.5],[models.standard,-.5,-1.5],[loom,1.5,2.5],...across(chemise,bolts,-.5,2.5),
    [ledger,-.5,-2.5],[archive,-3.5,-2.5],[shroud,-4.5,.5],
    [models.standard,-2.5,2.5],[oils,-5.5,1.5],[vigil,.5,4.5]])
  room(73,blue,compass,[shrine,casework,epitaph,mirror],[
    [shroud,.5,-.5],[tablet,-1.5,2.5],[tablet,1.5,3.5],[plans,-1.5,-2.5],
    [lectern,2.5,-.5],[candelabrum,-.5,1.5],[shrine,1.5,1.5],[vigil,4.5,.5],[mirror,6.5,-.5],[models.standard,.5,4.5]])
  room(31,west,eclipse,[shrine,archive,signs,lectern],[
    [shrine,-.5,1.5],[vigil,1.5,-.5],[wings,-.5,2.5],[angel,1.5,2.5],...across(lectern,ledger,.5),
    ...across(models.standard,models.standard,-1.5),[tablet,2.5,-1.5],[scrolls,-1.5,-3.5],[vigil,-.5,-5.5]])
  room(74,west,compass,[pallRack,chemise,grille,tabernacle],[
    [shroud,.5,1.5],[vigil,-.5,-1.5],...across(shroud,shroud,2.5,2.5),...across(bier,bier,-1.5,2.5),...across(candelabrum,candelabrum,.5),
    ...across(models.standard,models.standard,3.5,1.5),[ledger,4.5,.5],[bolts,5.5,-1.5],[vigil,-2.5,-3.5]])
  room(12,west,compass,[epitaph,pallRack,lectern,candleChoir],[
    ...across(candelabrum,candelabrum,1.5),...across(tablet,models.standard,-1.5),
    [vigil,-2.5,-2.5],[ledger,-3.5,-1.5],[archive,.5,-2.5]])

  // The lower channels. Keep the live water shafts and cross drains open.
  room(76,west,compass,[candleChoir,oils,seals,plans],[
    [wax,-.5,1.5],[wax,1.5,1.5],[oils,-1.5,1.5],[mortar,.5,-1.5],...across(candelabrum,candelabrum,-.5,1.5),
    ...across(mortar,tabernacle,-1.5,2.5),[vigil,-3.5,-.5],[reservoirs,2.5,-2.5]])
  room(14,chalice,rose,[silverPress,reservoirs,casework,balance],[
    ...across(oils,oils,.5,2.5),[ledger,-.5,-.5],[silverPress,.5,.5,0],[filter,-1.5,2.5],[tideGlass,1.5,1.5],
    ...across(models.standard,models.standard,-1.5),[casework,-.5,3.5],[sieve,2.5,-2.5]])
  room(77,west,compass,[sluice,winch,gauges,scrolls],[
    [wheel,-.5,1.5],[winch,1.5,-.5],[foundry,-1.5,-.5],[astrolabe,.5,-2.5],
    ...across(models.standard,models.standard,2.5),[beast,.5,-3.5]])
  room(78,blackBell,eclipse,[bellSpring,clappers,wingedFont,lectern],[
    [spout,.5,1.5],[bell,1.5,3.5],...across(models.standard,models.standard,.5,1.5),
    ...across(astrolabe,scrolls,-.5,2.5),[vigil,4.5,.5],[sieve,-3.5,.5]])
  room(79,west,compass,[sieve,sluice,filter,pestles],[
    [wheel,1.5,1.5],[mortar,-.5,1.5],[sieve,-1.5,-.5],[mortar,.5,-1.5],
    ...across(models.standard,models.standard,2.5),[reservoirs,-1.5,3.5],[sieve,-.5,4.5]])
  room(21,blue,compass,[wingedFont,sluice,gauges,casework],[
    [aquamanile,-1.5,.5],[font,1.5,.5],[astrolabe,-.5,1.5],...across(models.standard,models.standard,-1.5),
    [scrolls,2.5,-2.5],[vigil,3.5,-4.5]])
  room(87,chalice,dial,[filter,gauges,sluice,reservoirs],[
    [wheel,-1.5,-.5],[winch,1.5,-.5],[astrolabe,-2.5,1.5],[beast,3.5,2.5],
    [wheel,-1.5,5.5],[tablet,3.5,4.5],...across(models.standard,models.standard,-2.5),[plans,-1.5,7.5]])
  room(22,west,eclipse,[beast,filter,grille,chalk],[
    ...across(spout,spout,1.5),...across(models.standard,models.standard,.5,2.5),
    [spring,-.5,-1.5],[ledger,1.5,-1.5],[aquamanile,3.5,-2.5],[oils,4.5,-3.5],[vigil,1.5,-4.5]])
  room(88,west,compass,[candleChoir,oils,vigil,reservoirs],[
    [wax,-1.5,.5],[mortar,1.5,.5],[wax,1.5,1.5],[vigil,-.5,-1.5],[candelabrum,-.5,1.5],...across(models.standard,models.standard,2.5),
    [sieve,-3.5,.5],[wax,-4.5,-.5],[reservoirs,2.5,-1.5],[ledger,.5,-3.5]])
  room(89,west,compass,[astrolabe,sluice,grille,gauges],[
    ...across(models.standard,models.standard,.5),[wheel,1.5,-.5],[winch,-.5,-2.5],
    [wheel,-1.5,-3.5],[foundry,-3.5,-2.5],[sieve,-4.5,-3.5],[vigil,-.5,-5.5]])
  room(46,scribes,compass,[wingedSky,tideGlass,grille,tideGlass],[
    ...across(moonPool,moonPool,1.5),[sphere,-.5,1.5],...across(casement,casement,2.5,2.5),
    ...across(tideGlass,tideGlass,.5,2.5),...across(candelabrum,candelabrum,-.5),
    ...across(models.standard,models.standard,-1.5),...across(vigil,vigil,-2.5,3.5),
    [scrolls,4.5,1.5],[mirror,1.5,4.5],[tideGlass,-.5,5.5]])
  room(25,blackBell,compass,[filter,sluice,beast,sieve],[
    [spout,.5,-1.5],[wheel,2.5,.5],[sieve,-1.5,.5],[sieve,1.5,.5],[reservoirs,-1.5,-1.5],...across(models.standard,models.standard,2.5),
    ...across(oils,sieve,-1.5,3.5),[epitaph,-4.5,1.5],[sieve,1.5,3.5],[wheel,2.5,-4.5]])
  room(90,west,rose,[starBell,casework,bookShrine,vigil],[
    [starBell,-.5,1.5],[tablet,1.5,-.5],[vigil,1.5,1.5],[censer,-1.5,.5],...across(models.standard,models.standard,2.5),
    [candelabrum,-1.5,-1.5],[oils,-3.5,.5],[vigil,-2.5,-2.5],[astrolabe,.5,-4.5],[tablet,1.5,-4.5]])
  room(91,blue,dial,[forge,sluice,beast,plans],[
    [forge,-1.5,.5],[wheel,1.5,1.5],[sieve,-.5,-1.5],[foundry,2.5,-.5],[hammer,-.5,-.5],
    [mortar,-3.5,-.5],[reservoirs,-4.5,1.5],[winch,-1.5,-3.5],[hammer,2.5,3.5],[spout,3.5,4.5]])

  room(15,west,compass,[stoneSeal,clappers,lectern,celestialClock],[
    [tablet,-.5,1.5],...across(models.standard,models.standard,2.5),...across(candelabrum,candelabrum,-.5),
    ...across(ledger,scrolls,-1.5,2.5),[casework,3.5,.5],[astrolabe,5.5,.5],[vigil,-3.5,-.5]])
  room(16,west,dial,[score,clappers,chimes,hoist],[
    ...across(shell,shell,2.5,3.5),...across(models.standard,models.standard,1.5,2.5),
    ...across(hoist,winch,-1.5),...across(archive,ledger,-2.5,2.5),
    [ropes,-4.5,-.5],[chimes,.5,4.5],[vigil,-1.5,5.5]])
  room(80,west,compass,[shell,hammer,forge,foundry],[
    [chimes,-.5,1.5],...across(hammer,hammer,.5,2.5),...across(foundry,foundry,-1.5),
    ...across(models.standard,models.standard,2.5),[forge,-3.5,-.5],[reservoirs,3.5,2.5],
    [hoist,-.5,4.5],[archive,-2.5,5.5],[winch,2.5,-4.5],[ledger,3.5,-5.5]])
  room(81,west,dial,[hoist,chimes,grille,plans],[
    ...across(hammer,hammer,1.5),...across(foundry,winch,-.5,2.5),
    [candelabrum,-.5,-1.5],[ropes,-3.5,.5],[chimes,-5.5,-.5],[vigil,3.5,1.5]])
  room(17,blackBell,dial,[score,hoist,watch,chimes],[
    [watch,-1.5,1.5],[clock,1.5,1.5],[chimes,-1.5,-.5],[ledger,1.5,-1.5],[winch,.5,-.5],...across(models.standard,models.standard,-1.5),
    [ledger,-2.5,-.5],[archive,-4.5,-1.5],[vigil,.5,2.5]])
  room(82,west,compass,[hoist,plans,grille,ropes],[
    [hoist,-.5,1.5],[winch,1.5,-.5],[ropes,1.5,1.5],[ledger,-1.5,-.5],...across(ropes,ropes,-1.5,2.5),
    ...across(models.standard,models.standard,2.5),[foundry,-2.5,.5],[ropes,1.5,4.5],[archive,2.5,5.5]])
  room(83,blackBell,compass,[shell,chimes,score,plans],[
    [bell,-.5,1.5],[ledger,-1.5,-.5],[ropes,.5,-.5],[models.standard,-2.5,.5],[vigil,-1.5,-1.5]])
  room(39,west,eclipse,[shell,clappers,hoist,ledger],[
    ...across(hoist,ropes,1.5,2.5),...across(models.standard,models.standard,.5),
    [candelabrum,-.5,-1.5],[astrolabe,1.5,-1.5],[shell,-3.5,-.5],[vigil,-2.5,2.5],
    [chimes,3.5,-.5],[forge,2.5,-4.5],[scrolls,3.5,-5.5]])
  room(105,blue,dial,[shell,clappers,chimes,hoist],[
    ...across(models.standard,models.standard,2.5),...across(ropes,ropes,.5,2.5),[winch,-.5,-1.5],
    [foundry,-3.5,-1.5],[casework,-4.5,.5],[vigil,4.5,1.5],[ledger,3.5,-1.5],
    [bell,-.5,5.5],[candelabrum,-.5,7.5]])
  room(106,blue,compass,[wingBell,wingedSky,chimes,archive],[
    ...across(wingBell,wings,1.5),...across(models.standard,models.standard,-.5,2.5),
    [hammer,.5,-1.5],[foundry,-1.5,-2.5],[shrine,-3.5,.5],[chimes,-5.5,-.5],
    [ledger,-6.5,-1.5],[ropes,-1.5,3.5]])
  room(107,west,compass,[shell,hoist,grille,clappers],[
    [shell,.5,1.5],...across(models.standard,models.standard,2.5),...across(foundry,foundry,-.5,2.5),
    [winch,-.5,-1.5],[hammer,2.5,-2.5],[chimes,-1.5,-3.5],[archive,.5,-4.5],[shell,1.5,-6.5]])

  room(18,west,compass,[weathercock,telescope,windFlag,plans],[
    [raven,-1.5,1.5],[telescope,1.5,1.5],...across(models.standard,models.standard,2.5),
    ...across(plans,astrolabe,.5,2.5),...across(vigil,casework,-1.5),[ropes,-3.5,-.5],
    [telescope,4.5,-.5],[ledger,5.5,.5],[vane,6.5,-.5]])
  room(24,west,compass,[plans,casework,lectern,telescope],[
    [astrolabe,-1.5,-.5],[telescope,1.5,-.5],[lectern,-.5,1.5],...across(candelabrum,candelabrum,1.5,2.5),...across(models.standard,models.standard,-1.5,2.5),
    ...across(vigil,archive,-3.5),[candelabrum,-.5,-4.5]])
  room(84,west,compass,[raven,telescope,windFlag,gauges],[
    ...across(raven,raven,.5),[lectern,-.5,-1.5],[ledger,2.5,-1.5],[astrolabe,4.5,.5],
    [models.standard,2.5,2.5],[casework,4.5,2.5],[raven,3.5,4.5]])
  room(62,west,compass,[windFlag,casework,plans,ledger],[
    [windFlag,.5,2.5],...across(astrolabe,telescope,1.5),...across(models.standard,models.standard,.5,2.5),
    ...across(archive,plans,-1.5,3.5),...across(vigil,vigil,-2.5),[vane,-4.5,-.5],
    [sphere,-.5,4.5],[models.standard,.5,6.5],[vane,1.5,7.5]])
  room(63,west,compass,[angel,casework,pavilion,guard],[
    ...across(guard,guard,1.5),...across(models.standard,models.standard,2.5,2.5),
    ...across(lectern,lectern,-.5),...across(vigil,casework,-1.5,3.5),
    [wings,3.5,1.5],[stall,-3.5,-2.5],[guard,-2.5,-4.5]])
  room(65,west,compass,[wingedSky,silverPress,guard,scriptorium],[
    ...across(guard,guard,1.5),...across(models.standard,models.standard,2.5,2.5),
    ...across(lectern,astrolabe,-.5,2.5),...across(wings,wings,-2.5),
    ...across(vigil,archive,-3.5,3.5),...across(candelabrum,candelabrum,-4.5),
    [wingedSky,-3.5,1.5],[guard,4.5,.5],[plans,5.5,-.5],[casework,7.5,.5]])
  room(66,west,compass,[angel,telescope,astrolabe,plans],[
    ...across(angel,angel,-.5,2.5),...across(models.standard,models.standard,4.5),...across(shrine,lectern,2.5),...across(vigil,vigil,1.5,3.5),...across(models.standard,models.standard,-1.5,3.5),
    ...across(lectern,astrolabe,-2.5),[casework,-4.5,-2.5],[archive,4.5,-1.5]])
  room(64,west,compass,[tabernacle,mirror,archive,epitaph],[
    [candleChoir,-.5,1.5],[angel,.5,3.5],[candelabrum,.5,.5],[models.standard,-1.5,2.5],[lectern,.5,-1.5],
    [vigil,-1.5,-2.5],[plans,-2.5,-3.5],[shrine,-4.5,-3.5],[casework,-5.5,-4.5],
    [scrolls,.5,-4.5]])

  room(23,blue,compass,[ropes,score,windlass,astrolabe],[
    [windlass,-.5,1.5],[stall,-1.5,2.5],...across(models.standard,models.standard,.5),[ropes,-2.5,1.5],
    [telescope,-3.5,-1.5],[ledger,.5,-1.5],[winch,-2.5,-2.5],[astrolabe,-1.5,3.5],
    [lectern,-.5,5.5],[ropes,-1.5,6.5]])
  room(33,west,dial,[astrolabe,telescope,celestialClock,archive],[
    [sphere,-1.5,-.5],[telescope,1.5,-.5],[lectern,2.5,.5],[casework,-3.5,-1.5],
    [models.standard,4.5,.5],[vigil,3.5,-1.5],[models.standard,-2.5,.5]])
  room(34,west,compass,[windFlag,astrolabe,plans,ledger],[
    [astrolabe,.5,1.5],...across(models.standard,models.standard,.5,2.5),
    [vigil,-3.5,.5],[telescope,3.5,.5],[casement,-1.5,-.5],[lectern,1.5,-.5],[archive,2.5,3.5]])
  room(35,blue,compass,[pipes,score,lectern,rods],[
    [pedals,-.5,.5],[trumpetStand,1.5,1.5],...across(stall,stall,1.5),...across(models.standard,models.standard,.5,2.5),
    ...across(ledger,plans,-1.5),[pipes,-2.5,3.5],[casework,-3.5,4.5],
    [stall,2.5,-2.5],[vigil,1.5,-4.5]])
  room(36,west,compass,[raven,telescope,astrolabe,plans],[
    [raven,.5,2.5],[lectern,1.5,4.5],[astrolabe,-.5,5.5],...across(models.standard,models.standard,-1.5),
    ...across(raven,raven,-.5,2.5),[ledger,-4.5,-1.5],[casework,-6.5,-2.5],
    [vigil,3.5,-2.5],[telescope,-1.5,-3.5],[archive,.5,-4.5],[raven,-1.5,-6.5]])
  room(37,west,dial,[clock,celestialClock,guard,score],[
    [celestialClock,-.5,1.5],[stall,1.5,1.5],...across(models.standard,models.standard,.5,1.5),...across(guard,guard,2.5,2.5),
    ...across(lectern,astrolabe,-1.5,2.5),[sphere,-.5,-2.5],[archive,-3.5,-.5],
    [casework,-5.5,.5],[clock,-6.5,1.5],[vigil,1.5,4.5],[ledger,2.5,5.5]])
  room(38,west,compass,[roseFrame,panes,swatches,forge],[
    [roseFrame,-.5,1.5],[hammer,1.5,1.5],...across(models.standard,models.standard,.5),...across(lectern,rods,-1.5),
    [panes,-3.5,.5],[casement,2.5,1.5],[forge,2.5,-2.5],[plans,-3.5,-2.5],
    [rods,-1.5,3.5],[casement,-.5,5.5],[panes,2.5,4.5],[mortar,.5,7.5]])
  room(61,west,rose,[casement,panes,eclipseCartoon,rods],[
    [rods,.5,1.5],[hammer,1.5,.5],...across(models.standard,models.standard,2.5),[plans,-1.5,-.5],[forge,1.5,-1.5],
    [lectern,2.5,.5],[panes,4.5,-.5],[archive,3.5,2.5],[casement,.5,4.5],[mortar,2.5,5.5],
    [rods,1.5,7.5]])
  room(104,west,rose,[plans,panes,lectern,archive],[
    ...across(models.standard,models.standard,.5,2.5),...across(roseFrame,casement,.5,3.5),
    ...across(lectern,casework,.5,4.5),...across(vigil,rods,.5,5.5)])

  room(51,blue,compass,[washstand,linen,pavilion,holyOil],[
    [baptism,-.5,.5],[aquamanile,1.5,1.5],...across(candelabrum,candelabrum,1.5),...across(vigil,casework,-1.5,2.5),
    ...across(models.standard,models.standard,.5,2.5),[chemise,-3.5,-.5],[oils,3.5,1.5],
    [ledger,.5,3.5]])
  room(85,west,compass,[holyOil,chemise,spices,oils],[
    [mortar,.5,1.5],...across(models.standard,models.standard,.5),...across(lectern,oils,-1.5),
    [chemise,2.5,-2.5],[reservoirs,.5,3.5],[mortar,2.5,4.5],[oils,1.5,5.5]])
  room(19,blue,compass,[angel,linen,lectern,swatches],[
    [whiteVeil,-.5,1.5],...across(models.standard,models.standard,.5),...across(linen,chemise,-.5,2.5),
    ...across(lectern,casework,-1.5),[vigil,-3.5,-2.5],[linen,.5,3.5],[vigil,-1.5,4.5]])
  room(86,west,compass,[washstand,wingedFont,linen,casework],[
    ...across(aquamanile,aquamanile,.5),...across(models.standard,models.standard,-.5,2.5),
    [vigil,-1.5,1.5],[linen,3.5,1.5],[aquamanile,1.5,3.5],[lectern,3.5,4.5],
    [oils,2.5,5.5],[aquamanile,1.5,7.5],[chemise,3.5,8.5]])
  room(26,west,compass,[chalk,wingedFont,sieve,linen],[
    ...across(chalk,chalk,1.5),...across(models.standard,models.standard,.5,2.5),
    ...across(mortar,casework,-1.5),[chalk,3.5,-2.5],[aquamanile,4.5,.5],
    [ledger,3.5,2.5],[linen,-.5,4.5],[baptism,1.5,5.5],[vigil,-2.5,-2.5]])
  room(92,blue,compass,[wingedFont,gauges,tideGlass,wheel],[
    [silverSpring,.5,1.5],...across(models.standard,models.standard,.5),
    [reservoirs,-2.5,1.5],[aquamanile,-1.5,-1.5],[wheel,1.5,-1.5],
    [tideGlass,-3.5,-.5],[astrolabe,-1.5,2.5]])
  room(108,west,compass,[grille,ropes,wellLock,casework],[
    [vigil,.5,.5],[models.standard,-.5,-.5],[astrolabe,1.5,-.5]])
  room(93,blue,compass,[washstand,linen,mirror,wingedFont],[
    [aquamanile,-.5,1.5],[washstand,1.5,1.5],...across(models.standard,models.standard,.5),
    ...across(chemise,linen,-1.5),...across(aquamanile,lectern,-2.5,2.5),
    [oils,-2.5,3.5],[vigil,-1.5,4.5],[casework,3.5,1.5],[font,2.5,-4.5],[linen,1.5,-6.5]])
  room(27,blue,eclipse,[guard,casework,pavilion,linen],[
    [watch,-.5,-3.5],[stall,-1.5,2.5],
    [guard,-1.5,1.5],[guard,-1.5,-1.5],[models.standard,-.5,-2.5],[chemise,-.5,2.5],
    [casework,1.5,2.5],[guard,3.5,2.5],[lectern,4.5,.5],[archive,4.5,-1.5],
    [linen,-1.5,-3.5],[guard,.5,-4.5],[vigil,1.5,-5.5]])
  room(94,west,dial,[hoist,guard,ledger,clappers],[
    [windlass,.5,1.5],[guard,-1.5,1.5],...across(models.standard,models.standard,.5),
    ...across(vigil,casework,-1.5),[winch,2.5,-.5],[ropes,3.5,1.5],[chimes,-2.5,-.5],
    [grille,-.5,3.5],[winch,1.5,4.5],[ledger,.5,6.5]])



  room(52,scribes,compass,[signs,ledger,lectern,archive],[
    [classroom,-1.5,1.5,0],[classroom,1.5,1.5,0],[classroom,-1.5,-.5,0],[classroom,1.5,-.5,0],
    [stall,-2.5,2.5],[stall,2.5,2.5],
    ...across(models.standard,models.standard,2.5,2.5),[scrolls,-3.5,.5],[ledger,3.5,-.5],
    [plans,2.5,3.5],[archive,3.5,5.5]])
  room(53,west,compass,[pavilion,vestry,swatches,oils],[
    [robe,-.5,1.5],[stall,-1.5,-2.5],[oils,.5,-1.5],...across(models.standard,models.standard,2.5),
    ...across(chemise,linen,.5,1.5),...across(mirror,lectern,-1.5),[casework,-3.5,-.5],
    [robe,-2.5,2.5],[bolts,.5,-3.5],[archive,-1.5,-4.5],[vigil,.5,-5.5]])
  room(28,west,compass,[robe,linen,swatches,chemise],[
    ...across(models.standard,models.standard,1.5),[robe,-.5,.5],[casework,-2.5,-.5],...across(candelabrum,candelabrum,-.5),
    [bolts,-4.5,1.5],[lectern,2.5,-.5],[linen,4.5,1.5],[robe,5.5,-1.5],[chemise,1.5,-2.5],
    [mirror,2.5,-4.5],[lectern,.5,-5.5],[robe,1.5,-6.5]])
  room(95,west,compass,[sieve,spices,balance,mortar],[
    [pestles,-.5,1.5],...across(models.standard,models.standard,2.5,2.5),
    ...across(spices,casework,.5,2.5),...across(mortar,sieve,-1.5),[oils,3.5,-.5],
    [scrolls,5.5,-1.5],[ledger,-2.5,-3.5],[mortar,-3.5,1.5],[censer,.5,3.5]])
  room(96,west,compass,[censer,spices,pestles,balance],[
    ...across(oils,spices,1.5),[mortar,-.5,-1.5],...across(models.standard,models.standard,-2.5),
    [pestles,2.5,-.5],[spices,-2.5,.5],[sieve,2.5,3.5],[casework,-3.5,2.5],
    [oils,-3.5,-2.5],[archive,3.5,1.5],[reservoirs,4.5,.5],[ledger,5.5,-.5]])

  room(29,west,compass,[linen,swatches,plans,velvetChest],[
    [cuttingTable,-.5,-.5],...across(robe,chemise,1.5),...across(bolts,bolts,.5,2.5),
    [loom,1.5,1.5],[ledger,1.5,-1.5],[mirror,-3.5,-1.5],[linen,2.5,-2.5],[lectern,-.5,2.5],[tapestry,-.5,4.5],
    [casework,1.5,5.5],[robe,.5,6.5]])
  room(54,west,eclipse,[lectern,casework,vigil,candleChoir],[
    [votiveTree,-.5,1.5],...across(candelabrum,candelabrum,-.5),
    [candleChoir,-2.5,.5],[stall,.5,-2.5],[ledger,-1.5,-3.5],[vigil,.5,-4.5],[oils,-1.5,-5.5]])
  room(97,west,compass,[lectern,linen,scriptorium,casework],[
    [stall,.5,1.5],[ledger,.5,-1.5],[vigil,.5,3.5],[lectern,-1.5,-3.5],
    [stall,.5,-4.5],[stall,-1.5,-5.5]])
  room(101,west,compass,[robe,velvetChest,swatches,loom],[
    ...across(cuttingTable,cuttingTable,1.5),...across(bolts,bolts,-.5),
    ...across(velvetChest,linen,-1.5,3.5),...across(models.standard,models.standard,2.5,2.5),
    ...across(loom,loom,-1.5,2.5),[chemise,1.5,3.5],[tapestry,-3.5,2.5],[robe,3.5,3.5],[ledger,-4.5,-.5],[casework,-.5,4.5],[bolts,.5,6.5]])
  room(102,west,compass,[embroidery,swatches,robe,rods],[
    [tapestry,-.5,1.5],...across(models.standard,models.standard,2.5),...across(robe,embroidery,-1.5),
    [chemise,1.5,1.5],[cuttingTable,-2.5,1.5],[bolts,2.5,.5],[plans,3.5,-2.5],[casework,-1.5,-3.5],
    [rods,3.5,2.5],[loom,4.5,-1.5],[ledger,5.5,.5],[tapestry,7.5,1.5]])
  room(103,blue,compass,[embroidery,tapestry,swatches,rods],[
    [tapestry,-.5,1.5],[loom,.5,-1.5],...across(models.standard,models.standard,2.5),
    ...across(bolts,cuttingTable,.5,2.5),...across(loom,tapestry,-2.5,2.5),
    [ledger,-3.5,1.5],[velvetChest,3.5,1.5],[rods,4.5,-1.5],[embroidery,6.5,.5],
    [loom,-1.5,-4.5],[bolts,1.5,-4.5]])

  room(55,west,compass,[greatOrgan,chimes,score,stops],[
    [pedalboard,-.5,1.5],[winch,1.5,1.5],...across(models.standard,models.standard,2.5),
    ...across(lectern,archive,-.5),[trumpetStand,-1.5,-1.5],[windChest,2.5,.5],
    [hoist,3.5,1.5],[stops,4.5,.5],[ledger,5.5,1.5]])
  room(56,west,eclipse,[serviceOrgan,stops,score,windChest],[
    [chimes,-.5,1.5],[ledger,1.5,1.5],[pipes,-2.5,2.5],...across(models.standard,models.standard,2.5),...across(pipes,archive,-.5),
    [windChest,-3.5,.5],[astrolabe,1.5,-1.5],[pedalboard,-1.5,3.5],[vigil,-2.5,-1.5]])
  room(57,west,compass,[trumpetStand,gauges,guard,pipes],[
    [windChest,-.5,.5],[hoist,1.5,1.5],[winch,.5,-.5],[ledger,1.5,-.5],[models.standard,-.5,-1.5],
    [guard,.5,-2.5],[stops,-.5,-3.5],[trumpetStand,-.5,-4.5]])
  room(58,blue,compass,[score,stops,chimes,windChest],[
    [sphere,-.5,1.5],...across(stops,stops,.5),...across(models.standard,models.standard,2.5,2.5),
    ...across(lectern,lectern,-1.5),[pipes,-2.5,-1.5],[trumpetStand,2.5,.5],[vigil,-.5,-2.5]])
  room(59,west,dial,[silverReeds,trumpetStand,plans,guard],[
    [oils,1.5,-2.5],[pipes,1.5,1.5],
    ...across(guard,guard,.5),[trumpetStand,-.5,1.5],[votiveTree,.5,-1.5],
    ...across(models.standard,models.standard,2.5),[astrolabe,2.5,-.5],[stops,3.5,1.5],
    [casework,3.5,-2.5],[lectern,-1.5,-3.5],[archive,-2.5,.5],[vigil,-4.5,-.5]])
  room(60,west,compass,[lampNiche,stops,oils,windChest],[
    ...across(models.standard,models.standard,1.5),[windChest,-1.5,-.5],[votiveTree,1.5,-.5],[winch,-1.5,-1.5],...across(candelabrum,candelabrum,.5),
    [stops,2.5,-1.5],[vigil,-2.5,-1.5],[guard,1.5,2.5],[vigil,2.5,3.5],[ledger,1.5,4.5]])



  room(98,west,compass,[bookShrine,archive,scriptorium,plans],[
    ...across(scriptorium,scriptorium,.5),...across(models.standard,models.standard,2.5,.5),
    ...across(lectern,archive,-2.5,.5),[vigil,-.5,-3.5],[casework,2.5,-.5]])
  room(20,west,compass,[archive,scriptorium,astrolabe,bookShrine],[
    ...across(models.standard,models.standard,1.5),...across(lectern,scriptorium,.5,2.5),
    ...across(vigil,vigil,2.5,1.5),...across(casework,plans,-1.5),...across(archive,lectern,-2.5,3.5),
    ...across(candelabrum,candelabrum,-3.5),[astrolabe,3.5,.5],[ledger,-3.5,-.5]])
  room(99,west,compass,[seals,balance,bookShrine,archive],[
    [seals,-.5,1.5],[ledger,1.5,1.5],[candelabrum,-1.5,-.5],...across(models.standard,models.standard,.5),
    [wax,-2.5,-.5],[scriptorium,1.5,-1.5],[archive,-3.5,1.5],[wax,-4.5,-1.5],
    [vigil,-1.5,-2.5],[lectern,.5,3.5],[candleChoir,-.5,4.5]])
  room(100,scribes,compass,[bookShrine,seals,archive,holyOil],[
    ...across(scriptorium,scriptorium,1.5),...across(models.standard,models.standard,.5,2.5),
    ...across(classroom,classroom,-1.5),[oils,1.5,2.5],[ledger,-1.5,2.5],[scrolls,3.5,-.5],[archive,4.5,1.5],
    [scriptorium,-3.5,.5],[ledger,-3.5,-1.5],[seals,-1.5,-3.5],[plans,.5,-4.5],
    [archive,-.5,-5.5]])

  room(32,west,compass,[greatOrgan,score,rood,trumpetStand],[
    ...across(choirBench,choirBench,.5,2.5),...across(models.standard,models.standard,-.5,1.5),
    ...across(choirBench,choirBench,-1.5),...across(choirBench,choirBench,-2.5),...across(vigil,vigil,-3.5,2.5),
    ...across(lectern,lectern,-4.5),[scriptorium,-4.5,.5],[archive,-5.5,-.5],[astrolabe,4.5,.5],
    [casework,5.5,1.5]])
  room(40,blue,compass,[tabernacle,scriptorium,vestry,velvetChest],[
    [bed,-.5,1.5],[stall,1.5,1.5],...across(models.standard,models.standard,2.5,2.5),
    ...across(lectern,ledger,-.5,2.5),...across(candelabrum,candelabrum,-1.5),
    [robe,-3.5,1.5],[mirror,3.5,-1.5],[linen,-2.5,-2.5],[casework,2.5,3.5],[vigil,3.5,4.5]])
  room(41,west,eclipse,[fractured,epitaph,scriptorium,shrine],[
    ...across(models.standard,models.standard,2.5),...across(vigil,vigil,1.5),
    ...across(lectern,lectern,.5,2.5),...across(shrine,mirror,-1.5,2.5),
    ...across(candelabrum,candelabrum,-2.5),[wingedSky,-3.5,3.5],[rood,3.5,2.5],
    [epitaph,-2.5,-3.5],[shroud,-1.5,-5.5],[casework,-3.5,-6.5]])
  room(42,west,compass,[rood,pavilion,tapestry,velvetChest],[
    [rood,.5,1.5],[stall,1.5,-.5],[models.standard,-.5,2.5],[vigil,1.5,2.5],[loom,2.5,.5],
    [tapestry,-.5,-1.5],[rood,1.5,-2.5],[casework,2.5,-3.5],[lectern,.5,-4.5],
    [bolts,-2.5,3.5],[rood,-3.5,4.5],[plans,-4.5,5.5]])
  room(43,west,compass,[offering,score,stops,archive],[
    ...across(candelabrum,candelabrum,.5),...across(lectern,scriptorium,-1.5),
    [stops,-3.5,.5],[trumpetStand,3.5,.5],[ledger,4.5,-1.5],
    [pedalboard,-2.5,-2.5],[stall,-.5,-3.5],[stall,-3.5,-4.5],[models.standard,-1.5,-5.5],
    [vigil,-.5,-6.5],[archive,-3.5,-6.5]])
  room(44,west,eclipse,[greatOrgan,scriptorium,lastWord,astrolabe],[
    [choirPost,-.5,5.5,0],[choirPost,2.5,5.5,0],...across(angel,angel,8.5,1.5),...across(pipes,pipes,8.5,3.5),
    ...across(lectern,lectern,7.5),...across(models.standard,models.standard,6.5,2.5),
    ...across(votiveTree,votiveTree,5.5),...across(stall,stall,4.5,3.5),
    ...across(vigil,vigil,3.5,2.5),...across(models.standard,models.standard,2.5,2.5),
    ...across(lectern,lectern,1.5,3.5),...across(stall,stall,.5,3.5),
    ...across(stall,stall,-.5,3.5),...across(stall,stall,-1.5,3.5),
    ...across(vigil,vigil,-2.5,2.5),...across(angel,angel,-3.5,1.5),
    ...across(models.standard,models.standard,-4.5,2.5),...across(archive,ledger,4.5,5.5),
    ...across(rood,casework,2.5,5.5),...across(lectern,scriptorium,.5,5.5),
    ...across(bookShrine,archive,-1.5,5.5),...across(candleChoir,candleChoir,-3.5,4.5),
    ...across(trumpetStand,plans,1.5,7.5),...across(stops,archive,-1.5,7.5),
    ...across(ledger,lectern,.5,8.5),[models.standard,-.5,-6.5],[vigil,.5,-7.5],[candelabrum,-.5,-9.5]])
  room(47,west,eclipse,[oblivion,mirror,rood,scriptorium],[
    ...across(models.standard,models.standard,3.5),...across(candleChoir,candleChoir,2.5),
    ...across(lectern,lectern,1.5,2.5),...across(epitaph,epitaph,-.5,2.5),
    ...across(vigil,vigil,-2.5),[shroud,-3.5,1.5],[bookShrine,-4.5,-1.5],
    [astrolabe,-4.5,3.5],[plans,2.5,-3.5],[candelabrum,-.5,5.5],
    [candelabrum,.5,5.5],[scriptorium,-1.5,-4.5]])

  room(109,scribes,dial,[scriptorium,ledger,archive,scrolls],[[lectern,.5,-.5]])
  room(110,ivoryHarp,rose,[whiteVeil,oils,chemise,linen],[[vigil,-.5,.5]])
  // Keep both the foot of the ladder and the small upper landing free.
  // The reward rests against the parapet, clear of the ladder on the south.
  for(const id of [111,114])room(id,id===111?west:blue,dial,[],[])
  for(const n of [117,127]){
    const belfry=n===117,banner=belfry?blackBell:chalice
    const crest=belfry?clappers:celestialClock,work=belfry?forge:astrolabe
    const feature=belfry?hammer:clock,altar=belfry?shrine:wingedFont
    room(n,banner,dial,[null,plans,null,crest],[[feature,-.5,1.5]])
    room(n+1,banner,eclipse,[null,crest,null,guard],[[feature,.5,1.5],[models.standard,-.5,-1.5]])
    room(n+2,banner,compass,[null,guard,null,plans],[[models.standard,.5,-1.5]])
    room(n+3,banner,dial,[work,feature,plans,casework],[[crest,-.5,1.5],[ledger,.5,-1.5]])
    room(n+4,banner,rose,[altar,scrolls,work,guard],[[models.standard,-.5,.5]])
    room(n+5,ivoryHarp,rose,[altar,vigil,lectern,robe],[[candelabrum,.5,.5]])
    room(n+6,banner,compass,[plans,work,ledger,feature],[[belfry?foundry:silverSpring,.5,-.5]])
    room(n+7,banner,eclipse,[guard,telescope,null,crest],[[models.standard,.5,.5]])
    room(n+8,banner,dial,[feature,models.standard,work,plans],[[guard,-.5,1.5]])
    room(n+9,banner,rose,[crest,altar,ledger,casework],[[belfry?bell:sphere,.5,1.5]])
  }
}
