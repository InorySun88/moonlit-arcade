import {Color,CylinderGeometry,OctahedronGeometry,RingGeometry,TorusGeometry} from './vendor/three.js'
import {PI,sin,cos,grid,V,ellipsoid} from './geometry.js'
import {height} from './crown-suites.js'
import {front} from './outer-gate.js'

const gold=0xffd68c,brass=0xc89152,steel=0xb2c0db,ivory=0xffe8cb,ash=0x4b5070
const ink=0x1b192a,ebony=0x492535,wine=0xa91540,velvet=0x730e31,teal=0x397486
const ruby=new Color(2.9,.032,.094),ice=new Color(.34,1.28,2.6),amber=new Color(4.8,1.74,.29)
const sides=[-1,1],q=PI/2

export function furnishCrown({layout,put,m,ground,kit,drum,cube,disc,plane,cap,lanterns}){
  const metal=m.bronze
  // The shared tiny prop LOD fades at 16–19 m. The ceremonial chalice
  // and the candles silhouetted against the windows are full-size fittings.
  const chalice=kit.cup.clone(),rod=new CylinderGeometry(1,1,1,6)
  // A chain has dozens of links. Keep their silhouette without repeating
  // the full ornamental handle mesh at the scale of a fingertip.
  const link=new TorusGeometry(.379,.106,5,12).scale(1,1.579,1.125)
  const bead=new OctahedronGeometry(1).scale(1,.5,.72).translate(0,.5,.04)
  function candle(p,x,y,z,h){
    p(rod,metal,x,y+.036,z,.161,.072,.161,brass)
    p(rod,m.plain,x,y+.07+h/2,z,.086,h,.086,ivory)
    p(cap,m.flame,x,y+.216+h,z,.087,.31,.087,amber)
  }
  function base(p,w,d){
    p(kit.plinth,m.edge,0,0,0,w,.19,d,ash)
    p(kit.plinth,metal,0,.19,0,w*.95,.06,d*.95,0x9a6029)
    p(kit.plinth,m.plain,0,.241,0,w*.862,.014,d*.882,walnut)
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
    p(plane,ground.carpet,0,.025,0,5.917,7.121,1,0xedc5bd,0,-q)
    for(const s of sides){
      p(cube,ground.bronze,s*2.876,.037,0,.087,.01,6.977,gold)
      p(cube,ground.bronze,0,.037,s*3.458,5.763,.01,.072,gold)
      for(const d of sides)p(kit.star,ground.bronze,s*2.531,.049,d*3.116,.227,.258,.017,ivory,0,-q)
    }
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
    for(const s of sides){
      p(kit.lancetHood,metal,0,4.731,s*2.148,1.743,.731,.187,gold,s<0?PI:0)
      p(valance,m.plain,0,4.192,s*2.279,3.721,.352,1,p.cloth)
      for(const d of sides)for(let k=0;k<6;k++){
        const x=s*(1.148+.116*k),y=3.066+.104*k
        p(rod,metal,x,(4.211+y)/2,d*2.316,.014,4.211-y,.015,brass)
        p(kit.garnet,metal,x,y-.136,d*2.316,.058,.196,.062,k%2?gold:ivory)
      }
    }
    p(kit.crownMark,metal,0,4.618,2.314,.529,.716,.115,gold)
    p(kit.star,m.glow,0,4.736,2.35,.134,.206,.071,ruby)
  }
  function table(p,w,d){
    for(const s of sides)for(const t of sides){
      const x=s*(w-.22),z=t*(d-.21)
      p(kit.clusteredPier,metal,x,0,z,.1,1,.1,brass)
      p(kit.plinth,m.plain,x,0,z,.18,.14,.18,ebony)
    }
    p(kit.plinth,m.plain,0,.949,0,w,.183,d,ebony)
    p(kit.plinth,metal,0,1.079,0,w+.016,.082,d+.016,brass)
    for(let i=-2;i<=2;i++)p(cube,m.plain,0,1.159,d*i*.395,w*1.973,.015,d*.386,i%2?walnut:0x713c28)
    for(const s of sides){
      p(cube,m.plain,0,.821,s*(d-.205),w*2-.349,.296,.115,walnut)
      p(cube,metal,0,.867,s*(d-.136),w*2-.375,.029,.053,gold)
      p(cube,m.plain,s*(w-.217),.363,0,.133,.126,2*d-.333,ebony)
    }
  }
  function feast(p){
    if(p.id===85){
      // The paired carpets run through every dining bay. Gaps between the
      // tables stay open for transverse travel and for the banquet patrol.
      p(plane,ground.carpet,0,.022,0,7.6,4.132,1,0xfac9b9,0,-q)
      for(const s of sides){
        p(cube,ground.bronze,0,.03,2.039*s,7.6,.008,.052,gold)
        p(kit.star,ground.bronze,s*3.421,.04,0,.179,.533,.011,gold,0,-q)
      }
    }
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
        const r=s<0?PI:0
        p(kit.escutcheon,metal,x,1,s*2.226,.313,.623,.054,gold,r)
        p(kit.escutcheon,m.plain,x,1.049,s*2.245,.267,.524,.051,ink,r)
        p(kit.star,metal,x,1.335,s*2.262,.149,.211,.043,gold,r)
      }
      for(const k of [-1,0,1])candle(p,s*1.48+k*.342,1.194,0,k?.51:.94)
    }
    p(drum,metal,0,1.222,0,.406,.065,.406,gold)
    p(kit.lampBell,metal,0,1.251,0,1.11,1.13,1.11,steel)
    p(kit.garnet,m.glow,0,1.601,0,.083,.167,.085,ruby)
    p.light(2.18)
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
    p.light(2.092,-1.413,-.328)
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
            p(rod,m.plain,x+.321,y+.276+j*.206,.012+.116*cos(i+j),.098,.948,.098,j%2?ivory:0xbe9c7b,0,q)
        }
      }
    }
    p(kit.crownMark,metal,0,3.417,.065,.66,.701,.174,brass)
    p(kit.escutcheon,metal,0,1.133,-.704,.623,1.666,.071,gold,PI)
    p(kit.escutcheon,m.plain,0,1.243,-.733,.554,1.473,.071,p.cloth,PI)
    p(kit.star,metal,0,2.077,-.76,.346,.582,.076,gold,PI)
    for(const s of sides){
      p(cube,metal,s*1.496,1.882,-.708,.044,2.75,.061,brass)
      p(kit.garnet,metal,s*1.496,1.751,-.743,.11,.398,.076,gold)
    }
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
    const weaving=p.model==='织机'
    p(cube,m.plain,0,2.998,-.46,2.716,2.839,.055,weaving?p.cloth:velvet)
    for(let i=-9;i<=9;i++)p(cube,metal,i*.144,3,-.417,.01,2.85,.013,brass)
    if(weaving){
      p(kit.star,metal,0,3.016,-.371,.866,1.121,.285,gold,0,0,PI/4)
      p(kit.star,metal,0,3.016,-.329,.542,.974,.203,ivory)
      for(const s of sides)for(const z of [-.31,.31])p(cube,m.plain,s*.381,1.239,.328+z,.604,.139,.162,oak,.094*s)
    }else{
      p(kit.moon,metal,0,3.016,-.371,.96,.96,.312,gold)
      p(kit.star,m.glow,.237,3.067,-.336,.252,.444,.091,ruby)
    }
    p(kit.moon,metal,0,3.015,-.506,.862,.862,.117,gold,PI,0,.718)
    for(const s of sides){
      p(cube,metal,1.283*s,2.994,-.506,.05,2.766,.029,gold)
      for(const y of [1.871,4.165])p(kit.star,metal,s*1.041,y,-.517,.117,.175,.05,gold,PI)
    }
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
  }
  function banner(p){
    base(p,1.43,.718)
    post(p,0,-.21,.25,7.55)
    p(drum,metal,0,6.948,0,.084,4.2,.084,gold,0,0,q)
    p(kit.pennon,m.plain,0,1.856,.29,1.716,5.14,1.41,velvet)
    p(kit.crownMark,metal,0,4.043,.336,1.029,1.681,.071,gold)
    p(kit.garnet,m.glow,0,4.292,.399,.134,.529,.086,ruby)
    for(const s of sides)p(kit.grilleSpike,metal,s*1.934,6.948,0,1.3,.881,1.3,brass,0,0,-q*s)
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
  }
  function brazier(p){
    base(p,1.519,1.519)
    if(p.model==='冰晶'){
      p(kit.altar,m.edge,0,.25,0,1.323,.89,1.323,ash)
      p(kit.dialRim,metal,0,1.404,0,1.215,1.215,1.3,gold,0,q)
      for(let i=0;i<5;i++){
        const a=i*2*PI/5
        p(kit.garnet,m.tide,.631*sin(a),1.161,.631*cos(a),.448,1.542+.507*sin(2*a),.418,teal,a,.239)
      }
      p(kit.garnet,m.glow,0,1.174,0,.474,2.909,.544,ice)
      for(const s of sides)p(kit.star,metal,s*.426,1.174,1.116,.257,.452,.117,gold)
      return
    }
    p(kit.basin,metal,0,.25,0,1.107,1.482,1.107,steel)
    p(disc,m.tide,0,1.474,0,1.16,1.16,.149,ice,0,-q)
    for(let k=0;k<6;k++){
      const a=k*PI/3
      p(kit.garnet,m.glow,.539*sin(a),1.408,.539*cos(a),.129,1.362+.391*cos(3*a),.182,ice,a,.235)
    }
    p(kit.garnet,m.glow,0,1.594,0,.233,2.081,.233,ice)
  }
  function fountain(p){
    base(p,2.346,2.346)
    if(p.model==='泉池'){
      p(kit.basin,m.edge,0,.25,0,1.954,1.812,1.954,steel)
      p(disc,m.tide,0,1.809,0,2.067,2.067,.223,ice,0,-q)
      p(kit.dialRim,metal,0,1.839,0,2.121,2.121,1.261,brass,0,q)
      p(kit.urn,metal,0,1.714,0,2.252,3.719,2.252,brass)
      for(let i=0;i<8;i++){
        const a=i*PI/4
        p(rod,m.tide,.449*sin(a),2.721,.449*cos(a),.071,1.828,.069,ice)
        p(kit.moon,metal,1.386*sin(a),1.939,1.386*cos(a),.337,.337,.204,gold,a,-q)
      }
      p(kit.garnet,m.glow,0,3.764,0,.313,1.34,.32,ice)
      return
    }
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
  }
  function astrolabe(p){
    base(p,1.583,1.583)
    p(kit.altar,m.edge,0,.25,0,1.262,1.334,1.262,ash)
    p(rod,metal,0,3.847,0,.078,4.811,.078,brass)
    for(let k=0;k<4;k++){
      const r=2.315-.24*k
      p(kit.dialRim,metal,0,3.89,0,r,r,.812,k%2?gold:steel,k*.812,k*.35)
    }
    p(kit.star,m.glow,0,3.89,0,1.26,1.32,1.2,ice)
    p(kit.crownMark,metal,0,6.141,.171,.844,.899,.262,gold)
  }
  function mirror(p){
    base(p,1.747,.871)
    for(const s of sides)post(p,s*1.486,0,.25,5.213)
    p(kit.ogive,m.tide,0,.26,.099,1.376,5.623,.171,0x477489)
    p(kit.archivolt,metal,0,.26,.149,1.437,5.711,.271,gold)
    p(kit.tracery,metal,0,.24,.201,1.294,5.627,.084,steel)
    p(kit.moon,metal,0,3.735,.302,.962,1.021,.615,gold)
    p(kit.star,m.glow,.23,3.827,.41,.449,.597,.175,ice)
    p(kit.archivolt,metal,0,.26,-.081,1.441,5.71,.192,gold,PI)
    p(kit.moon,metal,0,3.735,-.126,.968,1.019,.618,gold,PI,0,.65)
  }
  function coronet(p){
    base(p,2.146,2.146)
    p(kit.altar,m.edge,0,.25,0,1.84,1.569,1.84,ash)
    p(kit.plinth,m.plain,0,2.023,0,1.607,.342,1.607,velvet)
    if(p.model==='礼冠'){
      for(const s of sides){
        for(const d of sides)post(p,s*1.591,d*.739,1.703,2.547)
        p(kit.giltRib,metal,0,2.114,s*.77,1.557,2.781,.093,gold,s<0?PI:0)
        candle(p,s*1.727,.253,1.619,.862)
      }
      p(drum,metal,0,2.539,0,.937,.319,.937,gold)
      for(let k=0;k<8;k++){
        const a=k*PI/4
        p(kit.pinnacle,metal,.811*sin(a),2.682,.811*cos(a),.274,k%2?.838:1.312,.27,gold,a,.136)
        p(kit.garnet,m.glow,.927*sin(a),2.419,.927*cos(a),.111,.243,.122,ice)
      }
      p(cube,metal,0,4.86,0,.121,.119,1.522,brass)
      p(kit.star,metal,0,4.613,0,.392,.661,.232,ivory)
      p.light(2.317)
      return
    }
    p(drum,metal,0,2.696,0,1.351,.659,1.351,brass)
    for(const y of [2.42,2.966])p(drum,metal,0,y,0,1.442,.115,1.442,gold)
    for(let k=0;k<10;k++){
      const a=k*PI/5
      p(kit.pinnacle,metal,1.203*sin(a),2.92,1.203*cos(a),.381,k%2?1.626:2.48,.317,gold,a,.143)
      p(kit.garnet,m.glow,1.354*sin(a),2.431,1.354*cos(a),.182,.481,.161,ruby,a)
    }
    for(const s of sides)for(const t of sides)candle(p,1.82*s,.25,t*1.82,1.12)
    p.light(1.805)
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
  }
  function epitaph(p){
    base(p,2.31,1.162)
    p(kit.altar,m.edge,0,.25,0,2.081,1.153,1.038,ash)
    p(kit.ogive,m.edge,0,1.32,.391,1.717,5.247,.782,ink)
    for(const s of sides){
      post(p,1.721*s,0,.25,3.791)
      candle(p,1.479*s,.25,.872,.842)
      p(kit.giltRib,metal,0,1.321,s*.462,1.669,5.241,.081,gold,s<0?PI:0)
      p(kit.moon,metal,0,4.611,s*.49,.691,.741,.29,steel,s<0?PI:0,0,.711)
      for(let j=0;j<5;j++){
        const w=j===4?.868:j%2?1.913:2.384
        p(cube,metal,0,3.247-j*.297,s*.42,w,.064,.06,brass)
      }
    }
    for(const [x,y,h,a] of [[.163,3.713,1.321,-.473],[.133,2.642,1.125,.641],[-.05,1.719,.99,-.31]]){
      p(cube,m.glow,x,y,.496,.046,h,.049,ice,0,0,a)
    }
    p.light(1.71)
  }
  function store(p){
    base(p,1.934,1.439)
    for(const x of [-.836,.836])for(const z of [-.612,.612]){
      const h=x*z>0?1.772:2.053
      p(drum,m.plain,x,.25+h*.5,z,.534,h,.534,ebony)
      for(const y of [.32,.26+h*.72,.211+h])p(drum,metal,x,y,z,.555,.094,.555,brass)
      p(drum,m.plain,x,.262+h,z,.451,.034,.451,0xaa8060)
    }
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
  }
  // The bridge landing, watch posts and service wings share the palace joinery.
  function winch(p){
    base(p,2.17,1.34)
    for(const s of sides){
      post(p,s*1.76,0,.25,3.66)
      for(const y of [.78,2.73])p(drum,metal,s*1.76,y,0,.29,.3,.29,gold)
      p(kit.dialRim,metal,s*1.31,2,0,1.19,1.19,.76,gold,q)
      for(let k=0;k<4;k++)p(cube,metal,s*1.31,2,0,.11,2.32,.092,brass,0,k*PI/4)
    }
    p(drum,m.plain,0,2,0,.59,3.95,.59,ebony,0,0,q)
    const weaver=p.model==='丝辊'
    for(let i=-6;i<=6;i++)p(drum,weaver?m.plain:metal,i*.17,2,0,.64,.16,.64,weaver?i%3?p.cloth:ivory:i%2?oak:brass,0,0,q)
    if(weaver){
      p(sail,m.plain,0,.49,.671,1.872,1.645,.517,p.cloth)
      p(kit.moon,metal,0,1.37,.763,.489,.488,.106,gold,0,0,.85)
    }
    for(const s of sides)p(kit.ratchet,metal,s*1.979,2,0,1.136,1.136,.997,gold,q)
    p(cube,metal,0,3.86,0,3.6,.17,.18,brass)
    p(kit.garnet,m.glow,0,3.88,.16,.22,.43,.18,amber)
  }
  function guard(p){
    base(p,2.18,1.01)
    for(const s of sides){
      post(p,s*1.86,-.4,.25,4.48)
      p(cube,m.plain,0,s+2.24,-.38,3.77,.25,.21,ebony)
    }
    for(let i=-3;i<=3;i++){
      const x=i*.51,h=4.9-Math.abs(i)*.38
      p(drum,m.plain,x,.25+h/2,0,.053,h,.053,ebony)
      p(kit.grilleSpike,metal,x,h+.93,0,1.5,1.5,1.5,steel,0,PI)
      if(i%2)p(kit.pennon,m.plain,x+.079,h-.96,.078,.152,1.044,.45,p.cloth,0,0,-.097)
      for(const y of [.48,h-.11,h+.17])p(drum,metal,x,y,0,.087,.12,.087,gold)
    }
    for(let i=-1;i<=1;i++){
      const x=i*1.29,y=i?.69:1.11
      p(kit.escutcheon,metal,x,y,.37,.75,1.8,.15,gold)
      p(kit.escutcheon,m.plain,x,y+.12,.47,.66,1.57,.13,i?ink:wine)
      p(kit.crownMark,metal,x,y+.82,.61,.4,.56,.07,gold)
      p(kit.star,metal,x,y+.42,.621,.092,.134,.071,gold)
    }
  }
  function reliquary(p){
    base(p,2,1.29)
    p(kit.altar,m.edge,0,.25,0,1.82,1.27,1.06,ash)
    for(const s of sides){
      post(p,s*1.68,-.79,.25,5.24)
      for(let k=0;k<3;k++)candle(p,s*(.98+k*.31),1.52,.48,.43+k*.29)
    }
    p(kit.ogive,m.plain,0,1.52,-.81,1.55,5,.13,velvet)
    p(kit.archivolt,metal,0,1.52,-.65,1.55,5,.24,gold)
    p(kit.moon,metal,0,4.15,-.42,1.04,1.04,.25,gold,0,0,.76)
    p(kit.star,m.glow,.25,4.24,-.19,.47,.63,.2,ice)
    p(kit.urn,metal,0,1.52,.08,2.5,2.36,2.5,brass)
    p(kit.garnet,m.glow,0,3.14,.08,.29,.54,.29,ruby)
    p.light(2.51)
  }
  function writing(p){
    dispatch(p)
    p(kit.plinth,m.plain,0,0,1.58,.52,.61,.46,ebony)
    p(kit.plinth,m.plain,0,.61,1.58,.54,.15,.48,wine)
    p(cube,m.plain,0,1.02,2,1.06,1.89,.14,ebony)
    p(kit.crownMark,metal,0,1.25,2.1,.41,.52,.09,gold)
    for(const s of sides)post(p,s*.51,2,0,1.89)
  }
  const walnut=0x82442e,oak=0xc28c52,coal=0x322937
  function panel(p,x,y,z,w,h,cloth=p.cloth){
    p(cube,metal,x,y+h,z,w*2+.22,.09,.13,gold)
    p(kit.pennon,metal,x,y,z,w,h,1,gold)
    p(kit.pennon,m.plain,x,y+.14,z+.034,w-.063,h-.14,.93,cloth)
    p(kit.moon,metal,x,y+h*.66,z+.076,w*.58,w*.58,.11,gold,0,0,.83)
    p(kit.star,metal,x+w*.12,y+h*.68,z+.095,w*.24,w*.32,.09,ivory)
    for(const s of sides)p(kit.star,metal,x+w*.57*s,y+.29*h,z+.072,w*.103,w*.202,.08,gold)
  }
  function shield(p,x,y,z,r,c){
    p(drum,metal,x,y,z,r,.158,r,gold,0,q)
    p(drum,m.plain,x,y,z+.081,r*.91,.078,r*.91,c,0,q)
    p(kit.sun,metal,x,y,z+.124,r*.53,r*.53,.29,gold)
    p(kit.garnet,m.glow,x,y-.13,z+.141,.1,.26,.14,ruby)
    for(let k=0;k<8;k++){
      const a=PI*k/4
      p(cube,metal,x+r*.778*cos(a),y+r*.778*sin(a),z+.137,.07,.09,.05,ivory,0,0,a)
    }
  }
  function armour(p){
    base(p,2.11,1.29)
    p(kit.plinth,m.edge,0,.25,0,1.24,.68,.98,ink)
    p(kit.plinth,metal,0,.93,0,1.29,.11,1.02,gold)
    p(kit.crownMark,metal,0,.36,.99,.51,.41,.077,gold)
    for(const s of sides){
      const x=.311*s
      p(kit.helm,metal,x,1.04,.115,.17,.218,.24,steel)
      p(drum,m.plain,x,1.86,0,.171,1.523,.171,coal)
      p(kit.gorget,metal,x,1.28,0,.13,.524,.134,steel)
      p(kit.helm,metal,x,1.862,.082,.163,.232,.162,brass,0,q)
      p(drum,metal,x,2.268,0,.196,.599,.201,steel)
      for(const y of [1.291,1.84,2.418])p(kit.binding,metal,x,y,0,.219,.059,.224,gold)
      p(drum,m.plain,.746*s,3.065,0,.143,.977,.163,coal,0,0,-s*.069)
      for(const y of [3.42,3.63]){
        p(kit.pauldron,metal,.704*s,y,0,.226,.207,.237,steel,0,0,s*.29)
        p(kit.binding,metal,.704*s,y,0,.31,.057,.391,gold,0,0,s*.29)
      }
      p(kit.gorget,metal,.725*s,2.715,.043,.114,.466,.125,steel)
      p(kit.helm,metal,.716*s,2.775,.078,.116,.238,.13,coal,0,0,PI)
      post(p,1.636*s,-.581,.25,4.56)
      panel(p,1.636*s,1.073,-.447,.463,3.66)
      candle(p,1.677*s,.25,.78,.97)
    }
    p(drum,m.plain,0,3.956,0,.226,.915,.216,coal)
    for(const [g,y,c] of [[kit.cuirass,2.43,steel],[kit.fauld,2.665,brass],[kit.breastplate,3.064,steel],
      [kit.gorget,3.58,steel],[kit.helm,4.245,steel],[kit.visorLip,3.972,gold],[kit.visorSlit,4.237,coal],[kit.cheek,3.962,brass]])
      p(g,metal,0,y,0,.226,.226,.226,c)
    for(const [y,w] of [[2.512,.53],[2.92,.511],[3.926,.335],[4.255,.32]])
      p(kit.binding,metal,0,y,.027,w,.063,w*.955,gold)
    p(kit.star,metal,0,3.34,.54,.198,.235,.154,gold)
    p(kit.crest,m.plain,0,4.428,-.11,.68,.837,.89,p.cloth,q)
    p.light(1.79)
  }
  function standard(p){
    base(p,2.29,1)
    for(const s of [-1,0,1]){
      const h=s?5.38:6.44,x=1.45*s
      post(p,x,-.22,.25,h)
      panel(p,x,1.57,.046,.64,h-1.39,s?ink:p.cloth)
    }
    shield(p,0,1.21,.394,.88,p.cloth)
    for(const s of sides)candle(p,1.43*s,.25,.46,.61)
    p.light(1.11)
  }
  function bucklers(p){
    base(p,2.35,1.03)
    for(const s of sides)post(p,s*2.11,-.24,.25,3.82)
    for(const y of [.53,1.33,3.07])p(cube,m.plain,0,y,-.281,4.26,.246,.264,walnut)
    for(let i=-1;i<=1;i++)shield(p,i*1.36,1.33,.033,.637,i?ink:p.cloth)
    for(const s of sides)shield(p,.954*s,3.07,.033,.92,p.cloth)
  }
  function blade(p,x,y,z,length,angle=0){
    const dx=-sin(angle),dy=cos(angle)
    for(const g of [kit.brokenBlade,kit.bladeTip])
      p(g,metal,x,y,z,.77,length,.079,steel,0,0,angle)
    p(cube,metal,x,y,z,.667,.095,.147,gold,0,0,angle)
    p(cube,m.plain,x-dx*.277,y-dy*.277,z,.098,.511,.119,walnut,0,0,angle)
    p(kit.jewel,metal,x-dx*.566,y-dy*.566,z,.151,.163,.132,brass,0,0,angle)
  }
  function bench(p){
    table(p,2.281,1.023)
    for(const s of sides){
      p(cube,m.plain,1.758*s,1.566,-.688,.133,1.68,.14,ebony)
      p(cube,metal,1.758*s,2.415,-.688,.199,.145,.21,gold)
      for(let k=0;k<2;k++)candle(p,s*(1.951-k*.27),1.174,.583,.64-k*.25)
    }
    for(const y of [1.38,2.228])p(cube,m.plain,0,y,-.75,3.604,.226,.157,walnut)
    blade(p,-1.081,1.857,-.588,2.79,-q)
    p(drum,m.edge,-.929,1.29,.127,.446,.227,.446,ash)
    p(cube,m.plain,.636,1.221,.18,.102,.104,1.075,oak,.41)
    p(kit.slab,metal,.42,1.29,-.207,.59,.21,.188,coal,.41)
    p(kit.helm,metal,1.31,1.168,-.12,.295,.48,.29,steel)
    p(kit.visorSlit,m.plain,1.31,1.257,-.107,.33,.339,.33,ink)
    stool(p)
    p.light(1.935)
  }
  function stool(p){
    for(const x of [-.274,.274])for(const z of [1.24,1.696])
      p(cube,m.plain,x,.344,z,.114,.688,.133,walnut)
    p(drum,metal,0,.706,1.475,.475,.132,.475,brass)
    p(drum,m.plain,0,.792,1.475,.471,.098,.471,p.cloth)
  }
  function votiveSword(p){
    base(p,2.32,1.48)
    p(kit.altar,m.edge,0,.25,0,2.17,1.2,1.35,ash)
    p(kit.dialRim,metal,0,4.126,-.35,2.19,2.19,.73,gold)
    for(let k=-2;k<=2;k++){
      blade(p,k*.47,1.64,.13,4.356-.56*Math.abs(k),-.101*k)
      p(kit.garnet,m.glow,.486*k,1.347,.238,.089,.427,.093,ice)
    }
    for(const s of sides){
      post(p,1.966*s,-.34,.25,3.54)
      candle(p,1.93*s,.25,.881,.92)
    }
    p.light(2.15)
  }
  function hoist(p){
    base(p,2.19,1.432)
    const weight=p.model==='配重',h=weight?6.22:5.61
    for(const s of sides){
      post(p,1.92*s,-.41,.25,h)
      p(kit.ratchet,metal,1.318*s,h-.39,.079,1.36,1.36,2.05,gold)
      for(const k of [-1,1]){
        const x=1.318*s+k*.455
        p(drum,metal,x,h/2,.018,.042,h-.546,.044,brass)
        for(let j=0;j<7;j++)
          p(link,metal,x,h-1.26-j*.486,.018,.256,.432,.319,steel,j%2?q:0)
      }
      const y=weight?(s>0?.59:2.1):.276
      p(kit.plinth,m.edge,1.318*s,y,.026,.613,1.558,.672,coal)
      for(const d of [.056,.662,1.376])p(kit.plinth,metal,1.318*s,y+d,.026,.646,.133,.711,brass)
    }
    p(cube,m.plain,0,h-.32,-.44,4.16,.53,.62,walnut)
    p(cube,metal,0,h-.075,-.44,4.27,.096,.74,gold)
    panel(p,0,1.42,-.08,.539,h-1.528)
    p(kit.windlass,metal,0,.86,.79,1.324,1.33,1.45,brass,q)
  }
  function pennant(p){
    base(p,1.65,1.65)
    p(kit.altar,m.edge,0,.25,0,1.483,1.29,1.483,ash)
    post(p,0,0,1.58,5.38)
    for(let n=0;n<4;n++){
      const a=n*q
      p(kit.sunRay,metal,0,2.28,0,1.52,1.25,1,gold,a)
      p(kit.garnet,m.glow,1.41*cos(a),2.07,-1.41*sin(a),.096,.466,.109,ice)
    }
    p(cube,metal,0,5.688,0,3.255,.102,.119,brass)
    p(kit.grilleSpike,metal,1.814,5.688,0,2.28,1.702,1.736,steel,0,0,q)
    p(kit.pinion,metal,-1.731,5.446,.071,.691,.887,.183,gold)
    p(kit.dialRim,metal,0,5.683,0,.961,.961,.511,gold)
    p(kit.star,m.glow,0,5.701,.168,.36,.646,.105,amber)
    panel(p,.915,2.882,.029,.481,2.758)
  }
  function arbalest(p){
    base(p,2.37,2.19)
    p(kit.gunBase,m.edge,0,.25,0,1.31,1.35,1.31,ash)
    p(drum,metal,0,1.32,0,1.153,.166,1.153,gold)
    p(kit.gunRail,metal,0,1.974,0,1.26,1.23,1.183,brass)
    p(cube,m.plain,0,1.651,-.109,.464,.299,3.737,walnut)
    p(kit.arrowGuide,metal,0,1.956,1.54,1.19,1.15,1.16,steel)
    p(kit.windlass,metal,0,1.921,-1.589,.709,.709,1.388,gold,q)
    for(const s of sides){
      p(kit.gunCheek,metal,s*.421,1.912,0,1.274,1.132,1.126,brass,q*s)
      p(kit.ratchet,metal,s*.661,1.91,-1.589,.821,.821,1.118,gold,q*s)
      p(cube,m.plain,s*1.12,1.851,.502,2.26,.251,.28,walnut,s*.294)
      p(cube,metal,s*1.12,1.975,.502,2.314,.073,.273,gold,s*.294)
      p(drum,metal,s*1.933,1.831,.257,.18,.784,.18,brass)
      p(cube,m.plain,1.112*s,1.968,-.58,2.746,.037,.046,ivory,-s*.606)
    }
    p(drum,m.plain,0,1.949,.262,.061,3.05,.061,oak,0,q)
    p(kit.grilleSpike,metal,0,1.94,2.09,1.27,.83,1.09,steel,0,-q)
  }
  function bolts(p){
    base(p,2.18,1.31)
    for(const s of sides){
      const x=.966*s
      p(kit.plinth,m.plain,x,.25,0,.831,1.047,.711,walnut)
      for(const y of [.277,1.19])p(kit.plinth,metal,x,y,0,.85,.114,.73,brass)
      for(let i=-2;i<=2;i++){
        const u=x+.291*i,y=2.944-.26*Math.abs(i)
        p(drum,m.plain,u,(1.3+y)/2,0,.042,y-1.3,.042,oak)
        p(kit.grilleSpike,metal,u,y+.339,0,.882,.751,.854,steel,0,PI)
        p(kit.pennon,m.plain,u+.054,y-.712,.031,.094,.651,.401,p.cloth)
      }
    }
  }
  function telescope(p){
    base(p,1.64,2.24)
    for(let i=0;i<3;i++){
      const a=i*2*PI/3
      p(cube,m.plain,.557*sin(a),1.492,.557*cos(a),.156,2.812,.166,walnut,a,-.404)
      p(drum,metal,1.073*sin(a),.359,1.073*cos(a),.164,.241,.164,brass)
    }
    p(kit.dialRim,metal,0,1.05,0,.77,.77,.68,gold,0,q)
    p(drum,metal,0,2.8,0,.411,.29,.411,brass)
    const tilt=p.id===119?-.427:p.id===63?-.186:.323
    for(const s of sides){
      p(kit.dialRim,metal,.496*s,3.053,0,.756,.756,.69,gold,q)
      p(drum,metal,.489*s,3.053,0,.127,.398,.127,gold,0,0,q)
    }
    for(const [z,len,r,c] of [[-1.666,.82,.174,ebony],[-.93,.79,.239,brass],[-.14,1.1,.309,walnut],[1.132,1.588,.42,brass],[1.902,.176,.531,gold],[-2.11,.157,.21,gold]]){
      p(drum,metal,0,3.053+z*sin(tilt),z*cos(tilt),r,len,r,c,0,q-tilt)
    }
    p(disc,m.tide,0,3.053+2*sin(tilt),2*cos(tilt),.462,.462,.1,teal,0,-tilt)
    for(const z of [-1.289,-.494,.389,1.266]){
      const r=z<-.5?.276:z<0?.347:.451
      p(drum,metal,0,3.053+z*sin(tilt),z*cos(tilt),r,.105,r,gold,0,q-tilt)
    }
    p(kit.star,m.glow,0,3.053+2.053*sin(tilt),2.053*cos(tilt),.12,.217,.13,ice,0,-tilt)
    p.light(2.71)
  }
  function scales(p){
    table(p,2.09,1.133)
    post(p,0,0,1.163,2.92)
    p(cube,metal,0,3.633,0,3.354,.117,.146,gold,0,0,.075)
    p(kit.moon,metal,0,3.844,.21,.535,.535,.1,gold,0,0,.817)
    for(const s of sides){
      const x=1.344*s,y=2.1+.11*s
      p(kit.basin,metal,x,y,0,.536,.396,.536,brass)
      for(const d of sides)p(cube,metal,x+.306*d,y+.894,0,.032,1.303,.036,gold,0,0,.486*d)
      if(s<0&&p.model==='宝秤'){
        for(const i of [-1,0,1])p(kit.jewel,m.glow,x+i*.233,y+.369,.025,.181,.228,.161,i?ruby:ice)
      }else p(drum,m.plain,x,y+.518,0,.345,.311,.345,oak)
      for(let j=0;j<3;j++)p(drum,metal,s*(.575+j*.366),1.347+.043*j,.755,.154,.362+.086*j,.154,brass)
    }
    candle(p,-1.797,1.163,-.744,.822)
    p.light(2.1)
  }
  function chart(p){
    table(p,2.167,1.372)
    p(cube,m.plain,0,1.179,-.02,3.172,.029,2.227,ivory,.063)
    if(p.id===79){
      for(let i=0;i<8;i++)for(let j=0;j<6;j++){
        const x=(i-3.5)*.364,z=(j-2.5)*.338
        p(cube,m.plain,x,1.211,z,.359,.023,.333,(i+j)%2?ink:oak)
        if(j===0||j===5||j===1&&i%2===0||j===4&&i%2){
          p(rod,metal,x,1.252,z,.107,.073,.107,gold)
          p(kit.pinnacle,m.plain,x,1.292,z,.109,.237+(i%3)*.077,.112,j<3?wine:teal)
        }
      }
      for(const s of sides)panel(p,1.133*s,1.279,-1.118,.509,1.709,s<0?wine:p.cloth)
    }else if(p.model==='营图'){
      for(let i=-2;i<=2;i++){
        const h=(3-Math.abs(i))*.231
        p(kit.plinth,m.edge,i*.417,1.201,0,.194,h,.261,ash)
        p(cap,metal,i*.417,1.201+h+.162,0,.278,.356,.291,brass)
        for(const s of sides){
          p(drum,metal,i*.427,1.226,s*.786,.078,.065,.078,gold)
          p(kit.pinnacle,m.plain,i*.427,1.253,s*.786,.09,.292,.09,s>0?wine:teal)
        }
      }
    }else{
      p(kit.dialRim,metal,0,1.213,0,1.011,1.011,.068,brass,0,-q)
      p(kit.star,m.plain,0,1.224,0,.622,.81,.02,teal,0,-q)
      p(kit.dialRim,metal,0,2.68,-.827,1.501,1.501,.553,gold)
      for(let i=0;i<8;i++){
        const a=i*PI/4
        p(kit.star,m.glow,1.45*cos(a),2.68+1.45*sin(a),-.741,.081,.168,.13,ice)
        p(cube,metal,.74*cos(a),2.68+.74*sin(a),-.832,1.52,.055,.068,gold,0,0,a)
      }
      p(kit.sun,metal,0,2.68,-.716,.574,.574,.284,gold)
    }
    for(const s of sides){
      p(drum,m.plain,s*1.57,1.27,0,.096,2.29,.096,ivory,0,q)
      p(drum,metal,s*1.57,1.27,0,.115,.151,.115,gold,0,q)
      candle(p,1.927*s,1.166,.935,.781)
    }
    p.light(2.28)
  }
  function sentry(p){
    dispatch(p)
    for(const s of sides){
      post(p,1.91*s,-.895,0,3.299)
      panel(p,1.68*s,1.68,-.796,.372,1.583)
    }
    p(cube,m.plain,0,3.197,-.882,3.93,.21,.211,walnut)
    if(p.model==='令台'){
      p(kit.ogive,m.plain,0,1.768,-.925,1.122,2.864,.11,ink)
      p(kit.archivolt,metal,0,1.768,-.844,1.122,2.864,.128,brass)
      p(kit.pennon,m.plain,0,1.801,-.703,.668,1.813,.593,wine)
      p(kit.crownMark,metal,0,2.826,-.669,.399,.54,.092,gold)
      p(kit.garnet,m.glow,0,2.43,-.612,.121,.41,.081,ruby)
    }else{
      for(let i=-2;i<=2;i++){
        const x=.475*i,y=2.837+.057*i
        p(kit.dialRim,metal,x,y,-.714,.152,.153,.441,gold)
        p(cube,metal,x,y-.371,-.709,.061,.611,.069,gold)
        for(const k of [0,1])p(cube,metal,x+.043,y-.519-.116*k,-.709,.156,.061,.07,gold)
      }
    }
  }
  function writ(p){
    table(p,2.185,1.221)
    for(const s of sides){
      post(p,1.883*s,-.789,1.159,3.335)
      candle(p,s*1.799,1.17,.736,.881)
    }
    p(cube,m.plain,0,4.455,-.816,3.875,.228,.187,ebony)
    p(cube,m.plain,0,3.046,-.69,2.409,2.546,.059,ivory)
    p(cube,m.plain,0,3.046,-.736,2.512,2.591,.032,p.cloth)
    for(const s of sides)p(cube,metal,s*1.154,3.046,-.77,.055,2.568,.034,gold)
    p(kit.crownMark,metal,0,2.716,-.802,.735,.937,.064,gold,PI)
    p(kit.star,metal,0,2.337,-.814,.137,.311,.069,ivory,PI)
    for(let i=-1;i<=1;i++){
      for(let j=0;j<6;j++){
        const w=j===5?.316:.521
        p(cube,m.plain,i*.703,3.89-j*.22,-.646,w,.071,.016,ebony)
      }
    }
    for(const y of [1.76,4.33])p(drum,metal,0,y,-.72,.12,2.92,.12,brass,0,0,q)
    p(drum,m.plain,0,2.22,-.584,.348,.158,.348,wine,0,q)
    p(kit.crownMark,metal,0,2.046,-.485,.223,.324,.057,gold)
    for(let i=-1;i<=1;i++){
      p(drum,m.plain,.637*i,1.277,.363,.109,1.244,.109,ivory,.11*i,q)
      p(drum,m.plain,.637*i,1.277,.363,.121,.188,.121,wine,.11*i,q)
    }
    p.light(2.43)
  }
  function postbox(p){
    base(p,2.209,1.05)
    p(cube,m.plain,0,2.186,-.5,4.054,3.793,.146,ebony)
    for(let i=-3;i<=3;i++)p(cube,m.plain,i*.669,2.213,-.055,.086,3.87,.884,walnut)
    for(let j=0;j<=5;j++){
      const y=.312+.727*j
      p(cube,m.plain,0,y,.016,4.138,.094,1.14,oak)
      if(j===5)break
      for(let i=-2.5;i<=2.5;i++){
        if((i+2.5+j)%5===2)continue
        p(cube,m.plain,i*.669,y+.249,.25,.507,.39,.111,ivory,0,-.128,.035*i)
        p(drum,m.plain,i*.669,y+.26,.326,.081,.032,.081,wine,0,q)
      }
    }
    p(kit.crownMark,metal,0,4.053,.047,.559,.584,.122,gold)
  }
  function sunDial(p){
    base(p,2.234,1.392)
    p(kit.altar,m.edge,0,.25,0,1.92,1.18,1.374,ash)
    const solar=p.model==='日轮'
    for(const s of sides){
      post(p,1.925*s,0,.25,4.59)
      p(kit.dialRim,metal,0,3.921,s*.203,1.943,1.943,.711,s>0?gold:steel)
      candle(p,1.827*s,.25,.901,1.32)
    }
    for(let i=0;i<12;i++){
      const a=i*PI/6
      p(kit.sunRay,metal,1.038*cos(a),3.921+1.038*sin(a),.025,.993,1.344,.986,gold,0,0,a)
      p(kit.garnet,m.glow,1.825*cos(a),3.816+1.825*sin(a),.237,.088,.219,.121,solar?ruby:ice)
    }
    if(solar){
      p(drum,m.plain,0,3.921,0,1.14,.211,1.14,coal,0,q)
      p(kit.dialRim,m.glow,0,3.921,.111,1.114,1.114,.444,ruby)
      p(kit.moon,metal,0,3.921,.154,.99,.99,.152,gold,0,0,.726)
    }else{
      p(cube,metal,0,5.511,.019,.052,1.89,.052,gold)
      p(kit.star,m.glow,0,3.921,.074,.959,1.317,.19,ice)
      p(kit.garnet,metal,0,3.581,.232,.159,.677,.257,gold)
    }
    p.light(2.32)
  }
  function wings(p){
    const raven=p.model==='鸦像'
    base(p,2.262,1.385)
    p(kit.altar,m.edge,0,.25,0,1.67,1.661,1.38,ash)
    p(drum,metal,0,2.191,0,1.268,.173,1.268,gold)
    p(pillow,metal,0,3.166,0,.528,1.083,.493,raven?coal:steel)
    p(pillow,metal,0,4.17,.129,.426,.439,.431,raven?coal:gold)
    p(kit.ravenBill,metal,0,4.022,.43,.469,.371,.431,brass)
    for(const s of sides){
      p(kit.garnet,m.glow,s*.231,4.194,.461,.067,.139,.092,ruby)
      for(let k=0;k<4;k++){
        const g=s>0?kit.pinion:kit.leftPinion
        p(g,metal,s*.308,3.332-k*.217,-.276,1.338,2.286-k*.4,.982,raven?k%2?ash:ink:k%2?steel:ivory,0,0,-s*k*.123)
      }
      candle(p,1.589*s,.25,.772,1.27)
    }
    p(kit.crownMark,metal,0,4.465,.049,.423,.456,.191,gold)
    p.light(1.95)
  }
  function throne(p){
    base(p,1.95,1.913)
    p(kit.ogive,m.plain,0,.25,-.884,1.484,5.873,.233,p.cloth)
    p(kit.archivolt,metal,0,.25,-.705,1.485,5.882,.244,gold)
    p(kit.crownMark,metal,0,3.846,-.604,.817,1.019,.127,gold)
    p(kit.archivolt,metal,0,.25,-1.147,1.481,5.866,.225,brass,PI)
    p(kit.escutcheon,metal,0,1.469,-1.168,.933,2.425,.074,gold,PI)
    p(kit.escutcheon,m.plain,0,1.617,-1.21,.832,2.184,.062,ink,PI)
    p(kit.moon,metal,0,2.904,-1.24,.531,.583,.187,gold,PI,0,.913)
    p(kit.star,metal,.062,2.941,-1.28,.231,.297,.123,steel,PI)
    for(const s of sides)p(cube,metal,s*1.265,2.011,-1.162,.056,3.331,.041,brass)
    p(kit.plinth,m.plain,0,.25,.021,1.087,.761,1.064,ebony)
    p(kit.plinth,metal,0,1.011,.021,1.094,.103,1.078,brass)
    p(kit.plinth,m.plain,0,1.115,.172,1.001,.326,.898,p.cloth)
    for(const s of sides){
      post(p,1.387*s,-.748,.25,4.73)
      p(kit.plinth,metal,1.115*s,.25,.921,.156,1.482,.169,brass)
      p(cube,m.plain,1.112*s,1.781,.15,.287,.164,1.867,ebony)
      p(kit.garnet,m.glow,1.112*s,1.854,.916,.117,.307,.177,ruby)
      candle(p,1.574*s,.25,1.412,1.25)
    }
    p.light(1.97)
  }
  const sail=grid(16,5,(u,v)=>[u-.5,v-.097*sin(PI*u),(.064+.106*(1-v))*sin(PI*(10*u+v*.18))-.19*(1-v)])
  const tentTop=grid(12,5,(u,v)=>[(u-.5)*(1-.87*v),v-.097*sin(PI*v),.5*(1-v)+.014*sin(PI*12*u)])
  function marquee(p){
    const camp=p.model==='军帐',depth=camp?2.035:.455
    const high=camp?3.919:5.948
    for(const s of sides){
      post(p,2.167*s,-depth,0,high)
      p(kit.plinth,m.edge,s*2.167,0,-depth,.245,.227,.243,ash)
      if(camp){
        post(p,2.167*s,depth,0,high)
        p(tentTop,m.plain,0,high,0,4.437,1.738,4.22,p.cloth,s>0?0:PI)
        p(tentTop,m.plain,0,high,0,4.216,1.738,4.437,p.cloth,s*q)
        p(sail,m.plain,s*2.159,.429,0,4.084,3.489,1,p.cloth,s*q)
        p(valance,m.plain,0,3.336,s*2.085,4.31,.58,1,ivory)
        p(curtain,m.plain,s*1.703,.132,1.988,.951,3.449,1,p.cloth)
        p(kit.plinth,metal,s*1.703,1.44,1.989,.231,.148,.254,brass)
      }
    }
    p(cube,metal,0,high,-depth,4.647,.097,.136,gold)
    if(camp){
      p(sail,m.plain,0,.477,-depth+.146,4.198,3.442,1,ink)
      p(kit.plinth,m.plain,0,.099,-.691,1.759,.528,.789,ebony)
      p(kit.plinth,m.plain,0,.632,-.691,1.798,.247,.811,p.cloth)
      p(pillow,m.plain,-1.169,1.017,-.698,.41,.221,.65,ivory)
      p(cube,metal,0,5.667,0,.652,.079,.652,brass)
      for(const s of sides)candle(p,1.55*s,0,1.215,.61)
      p.light(1.23)
    }else if(p.model==='晾架'){
      for(let k=-1;k<=1;k++){
        p(sail,m.plain,k*1.41,k?1.53:.92,-.406,1.329,k?4.417:5.026,.788,k?wine:p.cloth)
        for(const s of sides)p(cube,metal,k*1.41+s*.52,5.873,-.334,.123,.297,.152,gold)
      }
    }else{
      p(sail,m.plain,0,.652,-.345,4.273,5.277,.733,p.cloth)
      p(valance,m.plain,0,4.853,.084,4.32,1.091,1,brass)
      panel(p,0,1.217,.286,1.015,3.839,ink)
      for(const s of sides){
        p(curtain,m.plain,s*1.652,.23,.191,.984,5.345,.85,p.cloth)
        p(kit.plinth,metal,s*1.652,2.168,.207,.246,.129,.235,gold)
      }
    }
  }
  function lacquer(p){
    table(p,2.03,1.102)
    const medicine=p.model==='药案',pour=p.model==='斟酒',silk=p.model==='线案'
    if(silk){
      for(let k=-2;k<=2;k++){
        const x=k*.564
        p(drum,m.plain,x,1.49,-.56,.193,.652,.193,[teal,ivory,p.cloth,ink,wine][k+2])
        for(const y of [1.219,1.82])p(drum,metal,x,y,-.56,.234,.073,.234,gold)
      }
      p(cube,m.plain,0,1.199,.401,1.654,.057,.814,p.cloth)
      p(cube,metal,.041,1.247,.455,1.765,.049,.037,gold,0,0,.019)
      for(const s of sides){
        p(kit.dialRim,metal,1.12,1.233,.526+s*.127,.118,.118,.387,brass,0,-q)
        p(cube,metal,1.489,1.236,.526,.634,.032,.048,steel,s*.219)
      }
      stool(p)
    }else if(p.model==='妆案'){
      p(disc,m.tide,0,2.724,-.73,1.139,1.454,.064,teal)
      p(kit.dialRim,metal,0,2.724,-.717,1.185,1.52,.96,gold)
      for(const s of sides){
        post(p,1.29*s,-.729,1.163,2.076)
        p(drum,metal,s*1.21,2.66,-.72,.122,.334,.122,gold,0,0,q)
      }
      p(kit.crownMark,metal,0,3.835,-.566,.569,.703,.103,gold)
      for(let i=-1;i<=1;i++){
        const x=i*.549
        p(drum,m.plain,x,1.319,.343,.217,.307,.217,i?p.cloth:ivory)
        p(drum,metal,x,1.494,.343,.23,.066,.23,brass)
        p(kit.jewel,metal,x,1.571,.343,.074,.081,.065,gold)
      }
      stool(p)
    }else{
      for(let k=-2;k<=2;k++){
        const x=k*.553
        if(pour){
          p(kit.cup,metal,x,1.166,.362,.91,.934,.91,gold)
          p(drum,m.plain,x,1.771,.362,.124,.016,.124,wine)
        }else{
          p(drum,m.plain,x,1.412,.481,.173,.496,.173,k%2?teal:ivory)
          p(drum,metal,x,1.664,.481,.186,.076,.186,brass)
        }
        const y=k%2?1.34:2.011
        p(kit.urn,metal,x,1.16,-.362,1.03,y,1.03,k%2?teal:brass)
        p(kit.star,m.glow,x,1.634,-.108,.061,.119,.08,medicine?ice:ruby)
      }
      if(medicine){
        p(kit.basin,m.edge,1.607,1.16,-.18,.349,.386,.349,ivory)
        p(drum,m.plain,1.69,1.706,-.18,.062,.646,.062,walnut,0,0,-.35)
      }
    }
    for(const s of sides)candle(p,1.81*s,1.164,.794,.911)
    p.light(2.13)
  }
  function incense(p){
    const goblet=p.model==='金盏'
    base(p,1.667,1.55)
    p(kit.altar,m.edge,0,.25,0,1.64,1.286,1.64,ash)
    p(drum,metal,0,1.777,0,1.232,.107,1.232,gold)
    if(goblet){
      p(chalice,metal,0,1.823,0,4.937,4.213,4.937,brass)
      p(drum,m.plain,0,4.582,0,.661,.046,.661,wine)
      p(kit.garnet,m.glow,0,4.537,0,.162,.682,.192,amber)
      for(const s of sides)p(kit.volute,metal,.566*s,3.491,0,.53,.947,.388,gold,s<0?PI:0)
    }else{
      p(kit.basin,metal,0,1.838,0,.957,1.259,.957,brass)
      p(kit.lampBell,metal,0,2.919,0,3.286,2.163,3.286,gold)
      p(kit.garnet,m.glow,0,3.449,0,.156,.47,.156,amber)
      for(let k=0;k<8;k++){
        const a=k*PI/4
        p(kit.star,m.glow,.981*sin(a),3.052,.981*cos(a),.097,.148,.08,amber,a)
      }
      for(const s of sides)p(kit.dialRim,metal,1.186*s,2.819,0,.36,.361,.613,gold)
    }
    for(const s of sides)candle(p,1.337*s,.249,1.017,1.029)
    p.light(3.29)
  }
  function tapers(p){
    base(p,2.118,1.146)
    for(const x of p.model==='双灯'?[-1.372,1.372]:[-1.41,0,1.41]){
      const h=p.model==='双灯'?3.49:x?1.54:2.589
      p(drum,metal,x,.36,0,.613,.223,.613,brass)
      p(kit.clusteredPier,metal,x,.465,0,.179,h,.179,steel)
      p(kit.basin,metal,x,h+.363,0,.54,.481,.54,gold)
      for(let k=-1;k<=1;k++)candle(p,x+k*.394,h+.787,0,k?.528:.906)
      p(kit.garnet,m.glow,x,h+.613,.504,.106,.316,.111,amber)
    }
    p.light(p.model==='双灯'?4.56:2.832)
  }
  function rack(p){
    const grain=p.model==='粮架'
    base(p,2.238,1.133)
    for(const s of sides){
      for(const z of [-.92,.92]){
        p(cube,m.plain,2.018*s,2.781,z,.235,5.056,.188,ebony)
        for(const y of [.44,3.51,5.266])p(cube,metal,2.018*s,y,z,.269,.119,.238,brass)
      }
      p(cube,m.plain,0,2.779,-1.033,.145,6.367,.079,oak,0,0,s*.671)
    }
    for(let tier=0;tier<=3;tier++){
      const y=.259+1.657*tier
      p(kit.plinth,m.plain,0,y,0,2.222,.195,1.044,walnut)
      p(cube,metal,0,y+.075,1.043,4.463,.043,.065,brass)
      if(tier===3)break
      if(grain){
        for(const k of [-1,0,1]){
          const x=k*1.225
          p(pillow,m.plain,x,y+.784,-.073,.589,.653,.838,k===tier?oak:0xddbf98)
          p(drum,m.plain,x,y+1.315,-.071,.234,.151,.233,oak)
          p(kit.urn,m.plain,x,y+1.298,-.071,1.006,.494,1.032,0xddbf98)
          p(kit.star,m.plain,x,y+.841,.75,.218,.259,.059,velvet)
        }
      }else{
        for(const s of sides){
          const x=s*.912
          p(drum,m.plain,x,y+.934,0,.708,1.768,.708,ebony,0,q)
          for(const z of [-.753,.195,.854])p(drum,metal,x,y+.934,z,.728,.112,.728,brass,0,q)
          p(drum,m.plain,x,y+.934,.902,.632,.042,.632,oak,0,q)
          p(drum,metal,x,y+.612,.946,.101,.088,.101,brass,0,q)
        }
      }
      p(cube,m.plain,0,y+.306,1.018,4.172,.173,.183,oak)
    }
    for(const s of sides)p(kit.garnet,metal,2.03*s,5.377,0,.162,.212,.162,gold)
  }
  function goods(p){
    const grain=p.model==='粮垛'
    base(p,2.116,1.459)
    for(let k=0;k<3;k++){
      const x=k===2?-.272:k?.965:-.965,y=k===2?1.489:.249
      if(!grain&&k===2){
        p(kit.plinth,m.plain,x,y,0,.995,.428,.698,p.cloth)
        for(const s of sides)p(kit.plinth,metal,x+s*.661,y,0,.069,.449,.731,oak)
        continue
      }
      p(cube,m.plain,x,y+.619,0,1.801,1.232,1.709,walnut)
      for(const s of sides){
        p(cube,metal,x+s*.725,y+.612,0,.109,1.245,1.823,brass)
        for(let j=-3;j<=3;j++)p(cube,m.plain,x+j*.244,y+.633,s*.863,.218,.987,.048,j%2?oak:walnut)
        for(const t of sides)p(cube,m.plain,x,y+.61+t*.526,s*.918,1.812,.174,.109,oak)
        p(cube,m.plain,x,y+.624,s*.959,.107,1.662,.086,oak,0,0,s*.957)
        p(cube,metal,x+s*.917,y+.59,0,.104,.113,1.766,brass,0,-.549)
      }
    }
    if(grain)for(const s of sides){
      p(pillow,m.plain,s*1.748,.82,.721,.432,.589,.632,0xd6b381)
      p(drum,m.plain,s*1.748,1.297,.721,.226,.121,.226,walnut)
      p(kit.urn,m.plain,s*1.748,1.262,.721,.864,.463,.864,0xd6b381)
    }
  }
  function lookingGlass(p){
    mirror(p)
    if(p.model==='镜台'){
      p(kit.plinth,m.plain,0,.248,.82,1.37,.901,.481,ebony)
      p(kit.plinth,metal,0,1.151,.82,1.401,.094,.49,brass)
      for(const s of sides)candle(p,s*1.069,1.246,.815,.641)
    }else{
      for(const [x,y,w,r] of [[-.45,3.464,1.83,1.043],[.575,2.654,1.574,-.627],[.11,4.119,1.313,.27],[-.349,2.247,1.558,-.976],[-.674,1.231,1.01,.429]]){
        p(cube,m.plain,x,y,.472,.086,w,.028,ink,0,0,r)
        p(cube,m.glow,x+.036,y,.49,.019,w,.013,ice,0,0,r)
      }
    }
    p.light(2.44)
  }
  // A wall fitting sits on the inside of one solid bay. It has its own
  // foot and frame so it also works on the open balustrades.
  function bay(p){
    const type=p.model,low=p.sky
    const rail=low?2.58:4.38
    for(const s of sides){
      p(cube,m.plain,2.124*s,rail/2,-.287,.17,rail,.21,walnut)
      for(const y of [.167,1.13,rail-.11])p(cube,metal,2.124*s,y,-.287,.229,.122,.275,brass)
    }
    p(cube,m.plain,0,rail-.115,-.299,4.389,.24,.21,ebony)
    p(cube,metal,0,rail-.073,-.16,4.371,.053,.06,gold)
    if(!low){
      p(kit.lancetHood,metal,0,rail-.144,-.143,2.246,.806,.163,brass)
      p(kit.star,metal,0,rail+.13,-.016,.243,.327,.083,gold)
    }
    p(kit.plinth,m.plain,0,0,0,2.31,.925,.746,ebony)
    p(kit.plinth,metal,0,.927,0,2.354,.077,.771,brass)
    p(cube,m.plain,0,.469,.745,3.893,.553,.061,p.cloth)
    for(const s of sides){
      p(kit.star,metal,1.59*s,.457,.792,.114,.227,.051,gold)
      p(cube,metal,0,.472+s*.276,.784,3.938,.041,.039,brass)
      p(cube,metal,s*1.931,.468,.784,.056,.581,.039,brass)
      p(kit.garnet,metal,s*2.124,rail-.057,-.281,.174,.496,.182,gold)
      candle(p,1.997*s,1.006,.399,.594)
    }
    if(type==='书'){
      const colours=[wine,walnut,teal,ash,oak,p.cloth]
      for(let j=0;j<(low?1:3);j++){
        const y=1.01+j*.976
        for(let i=-5;i<=5;i++){
          const x=i*.318,h=.841-.068*((i+5+j*2)%4)
          p(cube,m.plain,x,y+h/2,.103,.297,h,.541,colours[(i+5+j)%6])
          p(cube,metal,x,y+h*.71,.39,.262,.062,.036,gold)
        }
        p(cube,m.plain,0,y+.902,.08,3.756,.139,.824,walnut)
        p(cube,metal,0,y+.89,.502,3.77,.045,.024,gold)
      }
    }else if(type==='晶'){
      for(let i=-2;i<=2;i++){
        const h=(low?1.64:3.04)-.464*Math.abs(i),x=i*.642
        p(kit.garnet,m.tide,x,1.047,-.085,.259,h,.356,teal,0,0,-i*.071)
        p(kit.garnet,m.glow,x,1.013,.148,.099,h*.696,.092,ice,0,0,-i*.071)
        p(kit.plinth,metal,x,1.003,.044,.307,.361,.36,brass)
      }
    }else if(type==='花'){
      for(let i=-1;i<=1;i++){
        const x=1.177*i,h=i?.964:1.25
        p(kit.urn,metal,x,1.004,.032,1.24,h,1.242,i?brass:teal)
        for(let j=-1;j<=1;j++){
          const a=-j*.468,y=1.004+h*.53,l=(low?.607:1.376)-Math.abs(j)*.167
          p(cube,m.plain,x-l*.5*sin(a),y+l*.5*cos(a),.087,.033,l,.042,teal,0,0,a)
          p(kit.garnet,m.plain,x-l*sin(a),y+l*cos(a)-.156,.09,.17,.429,.212,i&&j?p.cloth:ivory,0,0,a)
          p(kit.star,metal,x-l*sin(a),y+l*cos(a)+.057,.251,.089,.142,.073,gold)
        }
      }
    }else if(type==='匣'){
      for(let j=0;j<(low?1:2);j++)for(const s of sides){
        const x=.891*s,y=1.007+j*.875
        p(kit.plinth,m.plain,x,y,0,.828,.794,.53,j?ebony:walnut)
        p(kit.plinth,metal,x,y+.516,.003,.863,.077,.561,brass)
        p(kit.plinth,metal,x,y+.792,0,.844,.081,.553,brass)
        for(const u of sides)p(cube,metal,x+u*.596,y+.416,.537,.105,.814,.059,gold)
        p(kit.garnet,metal,x,y+.271,.583,.132,.341,.147,gold)
      }
      if(!low)for(const s of sides)p(kit.escutcheon,metal,s*.886,2.819,-.189,.529,.956,.101,brass)
    }else if(type==='绣'){
      for(let i=-3;i<=3;i++){
        const x=i*.522,h=(low?1.34:2.642)-.161*Math.abs(i)
        p(drum,m.plain,x,1.07+h/2,0,.207,h,.207,i%2?p.cloth:i?teal:ivory)
        for(const y of [1.06,1.041+h])p(drum,metal,x,y,0,.239,.1,.239,gold)
        p(kit.star,metal,x,1.11+h*.61,.23,.129,.236,.067,brass)
      }
    }else if('剑枪箭'.includes(type)){
      for(let i=-2;i<=2;i++){
        const x=i*.621
        if(type==='剑')blade(p,x,1.706,.056,(low?1.626:2.644)-.203*Math.abs(i))
        else{
          const h=(type==='箭'||low?1.742:3.351)-.184*Math.abs(i)
          p(rod,m.plain,x,1.023+h/2,0,.067,h,.067,oak)
          p(kit.grilleSpike,metal,x,1.554+h,0,1.248,1.18,1.248,steel,0,PI)
          if(i%2)panel(p,x,1+h-1.095,.063,.196,1.011)
        }
      }
    }else if(type==='盾'){
      for(let i=-1;i<=1;i++)shield(p,i*1.281,1.691,.154,.615,i?ink:p.cloth)
    }else if(type==='甲'||type==='守'){
      for(let i=-1;i<=1;i++){
        p(rod,m.plain,i*1.166,1.42,0,.143,.869,.143,ebony)
        p(kit.helm,metal,i*1.166,1.887,0,.319,.419,.34,steel)
        p(kit.visorLip,metal,i*1.166,1.499,0,.311,.339,.336,gold)
        p(kit.visorSlit,m.plain,i*1.166,1.947,0,.318,.241,.34,coal)
        p(kit.crest,m.plain,i*1.166,2.187,0,.381,.651,.581,p.cloth,q)
      }
    }else if(type==='卷'||type==='令'){
      for(let i=-2;i<=2;i++)for(let j=0;j<3-Math.abs(i%2);j++){
        p(rod,m.plain,i*.657,1.142+j*.264,.071,.129,.622,.129,ivory,0,q)
        p(rod,m.plain,i*.657,1.142+j*.264,.071,.142,.147,.142,wine,0,q)
      }
      if(!low)panel(p,0,2.21,-.192,.81,2.133)
    }else if(type==='灯'){
      for(const i of [-1,0,1]){
        const x=i*1.061,y=rail-(low?i?.553:.742:i?1.154:2.136)
        p(cube,metal,x,rail-.123,-.067,.136,.158,.456,brass)
        p(rod,metal,x,(rail+y)/2,0,.047,rail-y,.047,gold)
        p(kit.lampBell,metal,x,y,0,1.496,1.117,1.496,gold)
        p(kit.garnet,m.glow,x,y-.582,0,.197,.69,.235,amber)
        for(const s of sides)p(rod,metal,x+s*.232,y-.34,0,.033,.821,.041,brass)
        p(kit.plinth,metal,x,y-.749,0,.302,.107,.302,gold)
      }
    }else if('瓶杯烛'.includes(type)){
      for(let i=-2;i<=2;i++){
        const x=.616*i
        if(type==='杯')p(chalice,metal,x,1.007,0,1.362,i%2?1.481:2.116,1.362,gold)
        else if(type==='烛'){
          p(drum,metal,x,1.309,0,.181,.624,.181,brass)
          candle(p,x,1.637,0,i%2?.679:1.189)
        }else{
          p(kit.urn,metal,x,1.007,0,1.149,i%2?1.414:2.174,1.149,i%2?teal:brass)
          p(kit.star,m.glow,x,1.48,.289,.071,.129,.055,ice)
        }
      }
    }else if('绸幕旗'.includes(type)){
      for(let i=-1;i<=1;i++)panel(p,i*1.14,1.21,-.11,.506,rail-1.376,i?p.cloth:ink)
    }else if(type==='链'||type==='轮'){
      p(kit.ratchet,metal,0,1.977,0,2.188,2.188,1.713,brass)
      p(drum,metal,0,1.977,.14,.213,.462,.213,gold,0,q)
      for(const s of sides)for(let i=0;i<(low?4:8);i++)
        p(link,metal,1.425*s,rail-.29-.373*i,-.162,.217,.321,.211,steel,i%2?q:0)
    }else if(type==='桶'){
      for(let i=-1;i<=1;i++){
        p(drum,m.plain,1.085*i,1.581,0,.498,1.146,.498,walnut)
        for(const y of [1.093,1.965])p(drum,metal,1.085*i,y,0,.516,.091,.516,brass)
      }
    }else{
      const r=low?.818:1.481,y=1.012+r
      p(kit.dialRim,metal,0,y,0,r,r,.596,gold)
      if(type==='羽')for(const s of sides)p(s<0?kit.leftPinion:kit.pinion,metal,0,y-.748,.029,.889,1.737,.69,ivory)
      else if(type==='弓'){
        p(kit.dialRim,metal,0,y,.081,r*.81,r*.81,.623,steel,q*.42)
        blade(p,0,y-.66,.064,1.572)
      }else if(type==='冠')p(kit.crownMark,metal,0,y-.463,.023,.938,1.068,.138,gold)
      else if(type==='镜')p(disc,m.tide,0,y,0,r*.919,r*.919,1,teal)
      else p(type==='月'?kit.moon:type==='圆'?kit.sun:kit.star,metal,0,y,.07,.674*r,.711*r,.125,ivory)
    }
    p.light(2.064,-1.37,.711)
  }
  function lectern(p){
    base(p,1.458,1.108)
    p(kit.clusteredPier,m.plain,0,.25,0,.364,1.46,.364,walnut)
    for(const y of [.281,1.385])p(kit.abacus,metal,0,y,0,.495,.208,.487,brass)
    // The ink, page edges and wax seal share the slope of the bookrest.
    const pitch=.369
    const book=(g,m,x,y,z,w,h,d,c,r=0)=>
      p(g,m,x,1.648+y*cos(pitch)-z*sin(pitch),y*sin(pitch)+z*cos(pitch),w,h,d,c,0,pitch,r)
    book(cube,m.plain,0,0,0,2.211,.146,1.587,ebony)
    book(cube,metal,0,.156,.751,2.31,.151,.092,gold)
    for(const s of sides){
      book(cube,m.plain,s*.459,.101,0,.921,.083,1.249,p.cloth)
      book(cube,m.plain,s*.431,.184,0,.821,.112,1.168,ivory,-s*.06)
      for(let i=0;i<8;i++){
        const w=i%3?.531:.378
        book(cube,m.plain,s*(.168+w*.5),.248,.101*i-.32,w,.013,.025,ebony,-s*.06)
      }
      candle(p,s*1.196,.25,-.669,1.683)
    }
    book(cube,m.plain,.053,.247,.341,.075,.031,.796,velvet)
    book(drum,m.plain,.495,.267,.469,.109,.068,.109,wine)
    p.light(2.159,1.184,-.694)
  }
  function lantern(p){
    base(p,.975,.975)
    p(kit.clusteredPier,m.edge,0,.25,0,.388,1.284,.388,ink)
    p(kit.abacus,metal,0,1.348,0,.592,.154,.592,brass)
    for(let k=0;k<6;k++){
      const a=k*PI/3,u=.486*sin(a),v=.486*cos(a)
      p(cube,metal,u,2.158,v,.051,1.39,.057,gold,a)
      p(kit.archivolt,metal,u*.887,2.22,v*.887,.229,.562,.068,brass,a+.518)
    }
    for(const y of [1.533,2.765])p(drum,metal,0,y,0,.613,.126,.613,gold)
    p(kit.pinnacle,metal,0,2.819,0,.586,.791,.586,brass)
    p(kit.garnet,m.glow,0,1.633,0,.311,1.115,.396,amber)
    p.light(2.143,.105,.316)
  }
  function lilies(p){
    base(p,1.187,1.187)
    p(kit.urn,metal,0,.255,0,2.848,2.976,2.848,teal)
    for(const [y,r] of [[.332,.518],[1.845,.519],[1.912,.538]])
      p(drum,metal,0,y,0,r,.058,r,gold)
    for(let i=0;i<8;i++){
      const a=i*PI/4,h=i%3?.887:1.415
      const x=.708*sin(a),z=.708*cos(a)
      p(cube,m.plain,x*.5,1.853+h*.5,z*.5,.035,Math.hypot(.708,h),.036,teal,a,Math.atan2(.708,h))
      p(kit.moonLeaf,metal,0,1.811,0,1.103,i%2?.816:.482,.143,i*PI/4,i%2?-.246:.269,0)
      for(let k=0;k<4;k++){
        const b=a+k*q
        p(pillow,m.plain,x+.133*sin(b),h+1.909,z+.133*cos(b),.087,.144,.198,i%2?ivory:p.cloth,b,-.511)
      }
      p(kit.garnet,metal,x,h+1.885,z,.085,.193,.086,gold)
    }
  }
  function seats(p){
    const back=p.cloth
    for(const s of sides){
      const x=s*1.118
      for(const d of sides){
        for(const z of [-.689,.683])
          p(kit.clusteredPier,m.plain,x+d*.598,0,z,.105,.779,.105,ebony)
        p(cube,m.plain,x+d*.707,1.086,0,.111,.176,1.67,walnut)
        p(drum,metal,x+d*.707,.88,.646,.054,.468,.054,brass)
        p(kit.garnet,metal,x+d*.707,1.153,.697,.104,.209,.128,gold)
      }
      p(kit.plinth,metal,x,.626,0,.808,.134,.838,brass)
      p(kit.plinth,m.plain,x,.751,0,.765,.213,.774,back)
      p(kit.ogive,m.plain,x,.821,-.688,.754,1.867,.133,ebony)
      p(kit.archivolt,metal,x,.821,-.664,.752,1.867,.197,gold)
      p(kit.ogive,m.plain,x,.899,-.663,.586,1.538,.061,back)
      for(const d of sides)p(kit.star,metal,x,1.768,-.762+.122*d,.273,.376,.031,brass,d>0?0:PI)
    }
    p(drum,m.plain,0,.366,0,.13,.732,.13,walnut)
    p(drum,metal,0,.819,0,.342,.17,.342,brass)
    p(kit.cup,metal,0,.902,0,.711,.796,.711,gold)
  }
  function harp(p){
    base(p,1.911,1.044)
    const high=u=>3.838-.704*u+.228*sin(u*2*PI)
    const x=u=>-1.266+2.635*u
    p(cube,m.plain,-1.298,2.046,0,.207,3.614,.245,walnut)
    p(cube,m.plain,.141,.584,0,2.968,.537,.614,walnut)
    p(cube,metal,.103,.327,0,3.161,.188,.683,gold)
    p(cube,m.plain,.947,1.829,0,.44,2.916,.45,oak,0,0,-.345)
    for(const y of [1.079,2.786,3.512])p(drum,metal,-1.298,y,0,.173,.223,.173,brass)
    for(let i=0;i<14;i++){
      const u=i/14,v=(i+1)/14,a=x(u),b=x(v),y=high(u),z=high(v)
      p(cube,metal,(a+b)/2,(y+z)/2,0,Math.hypot(b-a,z-y)+.052,.189,.289,gold,0,0,Math.atan2(z-y,b-a))
      if(!i||i>12)continue
      const d=Math.max(.812,2.81*a-.51)
      p(cube,metal,a,(d+y)/2,0,.023,y-d,.027,i%3?gold:ivory)
      p(drum,metal,a,y,.173,.061,.179,.061,brass,0,q)
    }
    p(kit.volute,metal,-1.821,3.637,.138,.807,.633,.211,gold)
    p(kit.crownMark,metal,-.225,.381,.338,.394,.449,.082,gold)
    candle(p,1.642,.25,.653,.641)
    p.light(1.103,1.642,.653)
  }
  function grindstone(p){
    base(p,2.164,1.203)
    for(const s of sides){
      p(kit.plinth,m.plain,.391*s,.248,0,.127,1.055,.599,walnut)
      p(drum,metal,.496*s,1.397,0,.179,.236,.179,brass,0,0,q)
    }
    p(drum,m.edge,0,1.413,0,.955,.554,.955,ash,0,0,q)
    p(drum,metal,0,1.413,0,.143,1.724,.143,gold,0,0,q)
    p(cube,metal,.785,1.713,0,.087,.719,.103,brass)
    p(drum,m.plain,.981,2.027,0,.083,.484,.083,oak,0,0,q)
    p(kit.plinth,m.plain,-1.446,.249,0,.606,.694,.857,walnut)
    p(kit.helm,metal,-1.466,.948,.083,.319,.434,.36,steel)
    p(kit.visorSlit,m.plain,-1.466,1.067,.08,.347,.317,.393,ink)
    p(kit.basin,metal,1.569,.25,.182,.478,.658,.478,brass)
    p(disc,m.tide,1.569,.789,.182,.517,.517,.12,ice,0,-q)
  }
  function compass(p){
    base(p,1.341,1.341)
    p(kit.clusteredPier,m.edge,0,.245,0,.553,1.573,.553,ink)
    p(drum,metal,0,1.853,0,1.412,.177,1.412,brass)
    p(disc,m.plain,0,1.957,0,1.284,1.284,1,teal,0,-q)
    for(let i=0;i<16;i++){
      const a=i*PI/8
      p(cube,metal,1.153*sin(a),1.987,1.153*cos(a),.04,.034,i%4?.152:.427,gold,a)
    }
    for(const a of [0,PI/4])p(kit.star,metal,0,1.988+a*.038,0,.879,.879,.034,a?gold:ivory,a,-q)
    p(kit.dialRim,metal,0,2.456,0,.865,.865,.81,gold,.644)
    p(kit.dialRim,metal,0,2.456,0,.825,.825,.86,brass,.644,q)
    p(kit.garnet,m.glow,0,2.106,0,.168,.62,.19,ice)
  }
  function bollards(p){
    base(p,2.147,1.084)
    for(const s of sides){
      p(drum,m.edge,s*1.689,1.492,0,.324,2.489,.324,ink)
      for(const y of [.316,.973,2.482,2.778])
        p(drum,metal,s*1.689,y,0,.394,.137,.394,brass)
      p(kit.garnet,m.glow,s*1.689,2.829,0,.124,.47,.157,amber)
    }
    for(let j=-7;j<=7;j++){
      const u=j*.211
      p(link,metal,u,1.222+u*u*.39,0,.146,.216,.149,steel,j%2?q:0,0,Math.atan(-1/(.78*u||.0001)))
      p(link,metal,u,1.879+u*u*.27,0,.134,.223,.124,brass,j%2?q:0,0,Math.atan(-1/(.54*u||.0001)))
    }
    for(let k=0;k<3;k++)p(kit.dialRim,metal,0,.342+.114*k,0,.652,.652,1.372,brass,0,q)
  }
  const models={
    祷书:lectern,提灯:lantern,花台:lilies,听席:seats,礼琴:harp,磨轮:grindstone,测盘:compass,链桩:bollards,
    swords,dispatch,banner,lamp,store,mirror,sundered,chest,cabinet,nameless,brazier,astrolabe,drugs,coronet,fountain,empty,tapestry,bed,feast,
    卷扬:winch,钢索:hoist,配重:hoist,灯树:lamp,值台:writing,修剑:bench,兵甲:armour,矛架:guard,卷柜:cabinet,盾列:bucklers,
    玉坛:reliquary,旗列:standard,礼座:throne,双灯:tapers,令台:sentry,风标:pennant,星仪:astrolabe,望筒:telescope,
    香炉:incense,营图:chart,弩机:arbalest,箭箱:bolts,军帐:marquee,烛阵:tapers,书案:dispatch,镜台:lookingGlass,
    祭剑:votiveSword,星坛:sunDial,礼冠:coronet,宝秤:scales,诰案:writ,银镜:mirror,羽像:wings,丝辊:winch,邮柜:postbox,
    行囊:goods,碑座:epitaph,冰晶:brazier,天图:chart,帷屏:marquee,妆案:lacquer,瓶架:drugs,裂镜:lookingGlass,
    泉池:fountain,守案:sentry,鸦像:wings,日轮:sunDial,金盏:incense,药案:lacquer,粮秤:scales,粮垛:goods,
    织机:tapestry,线案:lacquer,晾架:marquee,酒桶:store,斟酒:lacquer,桶架:rack,粮架:rack}
  // Each portico is a pair of solid piers with a clear span. Put every
  // hanging element above the tallest display on the path underneath.
  const swag=grid(32,5,(u,v)=>[u-.5,v-(.72+.25*v)*sin(PI*u),.038*cos(18*PI*u)])
  const braid=grid(32,1,(u,v)=>[u-.5,.058*v-.72*sin(PI*u),.038*cos(18*PI*u)])
  function portico({motif,posts:[a,b],vertical,peak},{cloth,h}){
    const half=Math.hypot(b.x-a.x,b.z-a.z)/2
    const p=front(put,(a.x+b.x)/2,h,(a.z+b.z)/2,vertical?q:0)
    const high=peak>12,rig='幔绸旗轮'.includes(motif),lift=high?8.1:6.71
    const silk=motif==='绸'||motif==='幔'
    const light='镜星泉翼'.includes(motif)?ice:amber
    const top=rig?peak:lift
    for(const s of sides){
      const x=half*s
      p(kit.plinth,m.edge,x,0,0,.804,.44,.804,ash)
      p(kit.clusteredPier,m.edge,x,.39,0,.56,top-.39,.56,rig?ink:steel)
      for(const y of [.41,1.39,lift-.32,top-.026]){
        p(kit.abacus,metal,x,y,0,.688,.28,.688,brass)
        p(kit.abacus,metal,x,y+.21,0,.705,.062,.705,gold)
      }
      if(high)p(kit.pinnacle,metal,x,top+.12,0,.55,2.28,.55,gold)
      for(const k of sides){
        p(kit.lampBell,metal,x,2.23,k*.58,.984,1.32,.81,gold,0,PI,0,46)
        p(kit.garnet,m.glow,x,2.22,k*.58,.133,.698,.168,light,0,0,0,49)
        if(motif==='旗'||silk){
          const d=motif==='旗'?1.45:.973
          p(cube,metal,x-s*d,top-1,k*.51,d*2.65,.16,.152,gold)
          p(kit.pennon,m.plain,x-s*d,top-7.3,k*.524,d,6.31,.87,cloth,k<0?PI:0)
          p(kit.crownMark,metal,x-s*d,top-4.24,k*.612,d*.59,1.48,.087,gold,k<0?PI:0)
        }
      }
    }
    if(rig){
      p(cube,m.plain,0,peak,0,half*2+.95,.411,.415,walnut)
      for(const s of sides)p(cube,metal,0,peak,s*.215,half*2+1.13,.107,.052,gold)
      if(silk){
        const n=motif==='绸'?3:2,L=half*2/n
        for(let k=0;k<n;k++){
          const x=-half+(k+.5)*L
          p(swag,m.plain,x,peak-1.9,0,L,1.9,2,cloth)
          for(const s of sides)p(braid,metal,x,peak-1.919,.016*s,L,1.9,2,gold)
          if(k)p(curtain,m.plain,x-L/2,peak-5.8,0,1.19,5.68,2,cloth)
          if(k)p(drum,metal,x-L/2,peak-3.81,0,.351,.15,.351,gold)
          p(kit.garnet,metal,x,peak-3.88,0,.146,.667,.146,gold)
        }
        return
      }
    }else{
      p(kit.archivolt,m.edge,0,lift,.417,half-.39,peak-lift,.834,ash)
      for(const s of sides)p(kit.giltRib,metal,0,lift,s*.447,half-.554,peak-lift,.087,gold,s<0?PI:0)
    }
    const y=peak-2.6
    p(cube,metal,0,y+1.56,0,.097,2.123,.097,gold)
    if(motif==='轮'){
      p(kit.ratchet,metal,0,y,0,4.221,4.221,2.9,brass)
      for(const s of sides){
        p(drum,m.plain,s*1.53,y+2.287,0,.3,1.18,.3,ebony,0,q)
        for(let i=0;i<8;i++)
          p(link,metal,1.54*s,y+2.071-i*.564,0,.356,.45,.367,steel,i%2?q:0)
        p(kit.ratchet,metal,half*.65*s,y+.79,0,2.313,2.313,2.53,gold)
        p(cube,metal,half*.65*s,y+1.754,0,.083,1.76,.1,brass)
      }
    }else if(motif==='翼'||motif==='鸦'){
      for(const s of sides)p(s>0?kit.pinion:kit.leftPinion,metal,0,y-.76,0,3.874,3.1,1,motif==='翼'?ivory:coal)
      p(kit.garnet,m.glow,0,y-1.05,.19,.427,1.783,.324,light)
    }else{
      p(kit.dialRim,metal,0,y,0,1.755,1.755,2.8,gold)
      if(motif==='镜'||motif==='泉')p(disc,m.tide,0,y,0,1.64,1.64,1,teal)
      else if(motif==='刃'){
        p(kit.brokenBlade,metal,0,y-1.85,0,2.61,3.978,.314,steel)
        p(kit.bladeTip,metal,.22,y-1.56,0,2.61,3.978,.314,ivory,0,0,.087)
      }else if(motif==='盾'||motif==='令'||motif==='冠'){
        if(motif!=='冠')shield(p,0,y,0,1.346,motif==='令'?velvet:cloth)
        else p(kit.crownMark,metal,0,y-.72,.09,1.456,1.767,.19,gold)
      }else if(motif==='月'||motif==='蚀'){
        p(kit.moon,metal,0,y,0,1.48,1.48,.89,gold,0,0,-.51)
        if(motif==='蚀')p(disc,m.ruby,.535,y+.071,0,1.042,1.042,1,wine)
      }else{
        p(kit.star,metal,0,y,0,1.53,1.53,.496,gold)
        if(motif==='星')for(const k of sides)
          p(kit.dialRim,metal,0,y,0,3.52,3.52,1.669,brass,k*.432,k*1.302)
      }
      p(kit.garnet,m.glow,0,y-.447,.156,.168,.793,.206,light)
    }
  }
  const rim=new RingGeometry(.972,1,48),band=new RingGeometry(.87,1,32)
  const crescent=new RingGeometry(.911,1,24,1,0,PI)
  const chaliceBowl=new RingGeometry(.031,1,18,1,PI,PI)
  function medallion({center:{x,h,z},id,crest,cloth,type}){
    const seal=id===0||id===26||['休息','入口','祭坛','宝箱'].includes(type)
    const a=seal?2.24:2.86
    const inlay=(g,u,v,y,w,d,c,r=0)=>put(g,c===ink?ground.plain:ground.bronze,
      x+u,h+y,z+v,w,d,.011,c,r,-q,0,48)
    if(!seal){
      put(disc,ground.plain,x,h+.038,z,a,a,1,ink,0,-q,0,67)
      put(disc,ground.plain,x,h+.044,z,a*.849,a*.849,1,new Color(cloth).multiplyScalar(.46),0,-q,0,67)
      if(crest==='卸剑'||crest==='断剑'){
        for(const s of sides){
          const y=s<0?.074:.087
          inlay(kit.brokenBlade,s*1.01,1.014,y,.973,2.967,ivory,s*.78)
          if(crest==='卸剑')inlay(kit.bladeTip,s*1.01,1.014,y,.973,2.967,ivory,s*.78)
          else inlay(kit.bladeTip,s*1.231,1.043,y,.973,3.041,steel,s*.85)
          inlay(cube,s*.961,.973,.071,.943,.113,gold,s*.78)
          inlay(cube,s*1.21,1.214,.067,.134,.584,brass,s*.78)
        }
      }else if(crest==='银翼'||crest==='鸦羽'){
        for(const s of sides)inlay(s<0?kit.leftPinion:kit.pinion,0,.84,.064,1.43,1.79,crest==='银翼'?ivory:0x9896bb)
        inlay(kit.star,0,-.514,.084,.317,.597,gold)
      }else if(crest==='弓弦'){
        inlay(crescent,0,.506,.066,1.756,1.398,gold)
        for(const s of sides)inlay(cube,s*.851,.896,.067,1.893,.047,ivory,s*.407)
        inlay(cube,0,0,.074,.077,3.089,brass)
        for(const s of sides)inlay(cube,s*.179,-1.277,.072,.101,.631,ivory,s*.623)
      }else if(crest==='圣杯'){
        for(const s of sides)inlay(band,s*.937,-.56,.059,.484,.584,brass)
        inlay(chaliceBowl,0,-1.081,.068,1.235,1.572,gold)
        inlay(cube,0,-1.215,.067,2.643,.138,gold)
        inlay(cube,0,.792,.066,.22,1.137,brass)
        inlay(cube,0,1.398,.068,1.713,.194,gold)
        inlay(kit.star,0,-.533,.087,.31,.394,ink)
      }else if(crest==='驿印'||crest==='血令'){
        inlay(cube,0,0,.055,3.176,2.086,gold)
        inlay(cube,0,0,.067,2.981,1.893,ink)
        for(const s of sides)inlay(cube,s*.73,-.184,.077,1.989,.096,brass,-s*.73)
        inlay(disc,0,.267,.083,.534,.534,crest==='血令'?0xdc1838:brass)
        inlay(kit.crownMark,0,.487,.093,.323,.438,ivory)
      }else if(crest==='星轨'||crest==='风标'||crest==='望星'){
        if(crest==='星轨')for(const s of sides)inlay(rim,0,0,.058,1.934,.931,steel,s*.582)
        if(crest==='风标')inlay(band,0,0,.061,1.31,1.31,brass)
        inlay(kit.star,0,0,.069,1.717,1.717,brass,PI/4)
        inlay(kit.star,0,0,.085,crest==='风标'?.657:1.137,1.923,ivory)
      }else if(crest==='镜环'){
        inlay(band,0,-.362,.059,1.222,1.374,gold)
        inlay(kit.moon,0,-.307,.067,.911,.927,steel,-.72)
        inlay(kit.star,.33,-.557,.081,.339,.458,ivory)
        inlay(cube,0,1.357,.069,.176,.989,gold)
      }else if(crest==='涟漪'||crest==='霜晶'){
        for(let k=0;k<3;k++){
          if(crest==='涟漪')inlay(rim,0,.448*k-.428,.056+k*.005,.947+k*.464,.512+k*.173,steel)
          else inlay(cube,0,0,.061,.097,3.365,steel,k*PI/3)
        }
        if(crest==='霜晶')for(let k=0;k<6;k++){
          const b=k*PI/3
          inlay(kit.star,1.392*sin(b),1.392*cos(b),.078,.309,.561,ivory,b)
        }
        inlay(kit.star,0,crest==='霜晶'?0:-.976,.079,.519,.871,ivory)
      }else if(crest==='金绸'){
        for(const s of sides)inlay(band,0,0,.06+(s+1)*.004,1.89,.689,brass,s*.74)
        inlay(kit.star,0,0,.081,.576,.694,ivory)
      }else if(crest==='萤火'){
        for(const s of sides)inlay(kit.moon,s*.814,0,.068,.872,1.387,brass,s>0?PI:0)
        inlay(kit.star,0,0,.078,.467,1.163,ivory)
      }else if(crest==='血月'){
        inlay(kit.moon,0,0,.064,1.649,1.649,gold,-.86)
        inlay(kit.star,.464,-.424,.084,.566,.691,ivory)
      }else{
        inlay(kit.escutcheon,0,1.694,.06,1.468,3.197,brass)
        inlay(kit.escutcheon,0,1.521,.073,1.329,2.944,ink)
        if(crest==='盾徽')inlay(kit.sun,0,-.24,.085,.84,.841,ivory)
        else inlay(kit.crownMark,0,.321,.087,.831,1.131,gold)
        if(crest==='御阶')for(let i=0;i<3;i++)inlay(cube,0,.468+.174*i,.086,1.514-.33*i,.06,ivory)
      }
    }
    // Event seals retain the animated centre and remain visible to the player.
    for(const r of [a*.843,a*.893,a])inlay(rim,0,0,.057,r,r,brass)
    for(let k=0;k<12;k++){
      const r=k*PI/6
      if(crest==='双链环')inlay(band,a*.928*sin(r),a*.928*cos(r),.069,.374,.166,gold,r)
      inlay(kit.star,a*.928*sin(r),a*.928*cos(r),.074,k%3?.077:.145,k%3?.137:.395,ivory,r)
    }
  }
  // The wheel, hanging orrery, crystal fall and candle hoop hang from the
  // same roof socket. Keep the centre at eye level clear for field events.
  function luminaire({id,crest,center:{x,h,z},across,cloth},H){
    const grand=H>20
    const high=grand?9.136:7.039
    const p=front(put,x,h+high,z,across?q:0)
    p(cube,metal,0,(H-high)/2,0,.081,H-high,.081,brass,0,0,0,64)
    p(kit.lampBell,metal,0,2.846,0,1.53,1.73,1.53,gold)
    if([0,57,65,68,77,83].includes(id)){
      const width=id===0?6.18:4.13
      p(cube,m.plain,0,.184,0,width,.361,.441,ebony)
      for(const s of sides){
        const u=s*(width*.5-.398)
        p(cube,metal,u,(H-high)/2,0,.099,H-high,.099,brass)
        p(kit.ratchet,metal,u,.077,.387,1.881,1.881,1.99,gold)
        p(kit.ratchet,metal,u,.077,-.387,1.881,1.881,1.99,gold)
        for(let i=0;i<5;i++)p(link,metal,u,-.268-.316*i,0,.197,.258,.177,brass,i%2?q:0)
        p(kit.lampBell,metal,u,-1.804,0,1.436,1.207,1.436,brass)
        p(kit.garnet,m.glow,u,-2.608,0,.238,.944,.275,amber)
      }
    }else if(['望星','星轨','血月'].includes(crest)){
      const r=id===49?4.85:grand?3.12:2.174
      p(pillow,m.bronze,0,0,0,r*.354,r*.354,r*.354,0x244568)
      for(let i=0;i<4;i++){
        const a=i*PI/4
        p(kit.dialRim,metal,0,0,0,r,r,1.72,i%2?gold:brass,a,1.114-.207*i)
        p(kit.garnet,m.glow,r*cos(a),-.202,-r*sin(a),.149,.437,.181,i%2?amber:ice)
      }
      for(const s of sides)p(kit.dialRim,metal,0,0,0,r*.394,r*.394,1.62,gold,0,s*.821)
      p(kit.star,m.glow,0,-r-.266,0,.249,.41,.257,amber)
    }else if(['涟漪','镜环','霜晶','萤火'].includes(crest)){
      const warm=crest==='萤火'
      const r=warm?1.39:2.121
      p(kit.dialRim,metal,0,1.262,0,r,r,1.468,gold,0,q)
      for(let i=0;i<8;i++){
        const a=i*PI/4,u=r*sin(a),v=r*cos(a),l=warm?2.004:1.139+i*.261
        if(i%2===0)p(cube,metal,u/2,1.265,v/2,.072,.107,r,brass,a)
        p(cube,metal,u,1.262-l/2,v,.054,l,.054,gold)
        p(kit.lampBell,metal,u,1.231-l,v,.87,.922,.87,gold)
        p(kit.garnet,m.glow,u,.198-l,v,.155,1.069,.141,warm?amber:ice,a)
      }
      p(kit.garnet,m.glow,0,-1.436,0,.347,1.59,.347,warm?amber:ice)
    }else{
      const r=grand?2.735:crest==='驿印'?1.624:2.111
      const n=grand?16:crest==='驿印'?8:12
      for(const a of [0,.317]){
        p(kit.dialRim,metal,0,a,0,r,r,1.47,gold,0,q,0,58)
        p(kit.dialRim,metal,0,a-.571,0,r*.655,r*.655,1.292,brass,0,q,0,58)
      }
      for(let i=0;i<n;i++){
        const a=i*2*PI/n,u=r*sin(a),v=r*cos(a)
        p(cube,metal,u,.136,v,.096,.462,.096,brass,a,0,0,51)
        p(cube,m.plain,u,.619,v,.123,.588,.123,ivory,a,0,0,45)
        p(kit.garnet,m.glow,u,.914,v,.074,.28,.087,amber,0,0,0,48)
        if(i%(n/4)===0){
          const angle=Math.atan2(r,3.11)
          p(cube,metal,u/2,1.655,v/2,.068,Math.hypot(r,3.11),.068,gold,a,-angle,0,53)
          p(cube,metal,u*.81,-.249,v*.81,.067,.871,r*.398,brass,a,0,0,48)
        }
        if(grand||crest==='金绸'){
          p(kit.pennon,m.plain,u,-1.342,v,.277,1.439,.36,cloth,a)
          p(kit.star,metal,1.022*u,-.553,1.022*v,.163,.217,.064,gold,a)
        }
      }
      p(kit.garnet,m.glow,0,-1.092,0,.223,1.237,.235,amber,0,0,0,59)
    }
    lanterns.push(V(x,h+high-1.169,z))
  }
  const size=V()
  for(const room of layout.zones.values()){
    const {id,cloth,fixtures}=room,H=height(room)
    if(id!==42)medallion(room)
    for(const span of room.spans)portico(span,room)
    if(H&&id!==42&&id!==2)luminaire(room,H)
    for(const b of fixtures){
      const {x,z,layer:y,angle,model,side,original}=b
      const local=front(put,x,y,z,angle)
      const wall=side!=null
      const p=(g,mat,u,v,k,w,h,d,c,r,rx,rz)=>{
        if(g===kit.garnet&&Math.max(w,h,d)<.43)g=bead
        // Scale factors alone miss the full width of a plinth or breastplate.
        // Keep the silhouette and its supports together beyond the small-prop cutoff.
        if(g===drum&&w<.16&&h>=.45)g=rod
        if(!g.boundingBox)g.computeBoundingBox()
        g.boundingBox.getSize(size)
        const length=Math.max(w*size.x,h*size.y,d*size.z)
        const structural=length>=.45||mat===m.flame||g===rod&&h>.2
        const far=structural?(id===42?100:wall?48:58):length<.16?24:31
        const tint=!original&&c===wine?cloth:c===gold?0xf4b961:c===brass?0xbc7c40:c
        local(g,mat,u,v,k,w,h,d,tint,r,rx,rz,far)
      }
      p.id=id
      p.model=model
      p.cloth=cloth
      p.sky=!H
      p.light=(h,u=0,d=1.684)=>lanterns.push(V(x+sin(angle)*d+cos(angle)*u,y+h,z+cos(angle)*d-sin(angle)*u))
      if(wall){bay(p);continue}
      models[model](p)
      if(!original){
        const rug=['军帐','礼座','营图','帷屏','妆案','诰案','守案','值台','线案','修剑'].includes(model)
        const w=Math.min(b.rx+.073,2.381),d=Math.min(b.rz+.073,2.381)
        p(plane,ground.plain,0,.024,0,w*2,d*2,1,0x201c29,0,-q)
        if(rug){
          p(plane,ground.carpet,0,.027,0,4.736,4.736,1,0xe3b6b1,0,-q)
          for(const s of sides){
            p(cube,ground.bronze,s*2.334,.038,0,.051,.013,4.688,gold)
            p(cube,ground.bronze,0,.038,s*2.334,4.688,.013,.051,gold)
          }
        }
      }
    }
  }
}
