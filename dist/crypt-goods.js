import {Color,Shape,ExtrudeGeometry,TorusGeometry} from './vendor/three.js'
import {V,PI,cos,sin,tube,grid,rings,join} from './geometry.js'
import {front} from './outer-gate.js'

const gold=0xffd48a,brass=0xc18b52,patina=0x528b87,ash=0xb9c4ce,bone=0xe7ddcb
const basalt=0x444860,onyx=0x232537,teal=0x104954,wood=0x683d36,velvet=0x61213c
const mint=new Color(.25,2.42,1.58),ice=new Color(.37,1.14,2.33)
const sides=[-1,1],q=PI/2

export function furnishCrypt({layout,put,kit,m,cube,drum,disc,lanterns,plane,flame}){
  const metal=m.bronze
  function dais(p,w,d){
    p(kit.plinth,m.edge,0,0,0,w,.36,d,0x7b7182)
    p(kit.plinth,metal,0,.34,0,w*.97,.075,d*.97,brass)
    p(kit.plinth,m.edge,0,.41,0,w*.92,.18,d*.92,ash)
    for(const s of sides){
      p(cube,metal,s*w*.746,.216,d-.023,.139,.174,.058,gold)
      p(kit.star,metal,0,.203,s*(d-.006),.264,.149,.2,gold,s<0?PI:0)
    }
  }
  function vial(p,x,y,z,k,tint){
    p(kit.urn,metal,x,y,z,k,k,k,tint)
    p(kit.lampBell,metal,x,y+.69*k,z,.57*k,.37*k,.57*k,gold,0,PI)
    p(kit.garnet,m.glow,x,y+.599*k,z,.072*k,.222*k,.062*k,mint)
  }
  function mantle(p,x,y,z,w,h){
    p(kit.escutcheon,metal,x,y,z,w,h,.14,brass)
    p(kit.escutcheon,m.plain,x,y+.053*h,z+.018,w*.92,h*.89,.04,teal)
    p(kit.crownMark,metal,x,y+.486*h,z+.06,w*.674,h*.369,.071,gold)
    p(kit.garnet,m.glow,x,y+.129*h,z+.105,w*.155,h*.412,.23,mint)
  }
  function niche(p){
    dais(p,1.84,1.09)
    p(kit.ogive,m.edge,0,.58,-.39,1.42,5.67,.48,onyx)
    p(kit.archivolt,m.edge,0,.58,.14,1.42,5.67,.92,ash)
    p(kit.giltRib,metal,0,.58,.24,1.43,5.71,.19,brass)
    mantle(p,0,3.13,-.19,.91,2.14)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,1.52*s,.58,.24,.218,3.37,.22,basalt)
      p(kit.pinnacle,metal,1.52*s,3.94,.24,.282,1.06,.28,brass)
      vial(p,.88*s,.59,.5,1.46,patina)
    }
    p(kit.altar,m.edge,0,.59,.28,.68,.99,.68,ash)
    vial(p,0,1.72,.28,1.96,brass)
    return [1.84,1.09,6.52]
  }
  const shape=new Shape().moveTo(-.48,-1).lineTo(.48,-1).lineTo(1,.54)
    .lineTo(.61,1).lineTo(-.61,1).lineTo(-1,.54).closePath()
  const casket=new ExtrudeGeometry(shape,{depth:1,bevelSegments:1,bevelSize:.038,bevelThickness:.06})
  function hearse(p){
    for(const s of sides){
      p(cube,m.plain,1.136*s,1.183,0,.19,.25,4.76,wood)
      p(drum,metal,0,.637,1.224*s,.106,3.12,.106,brass,0,0,q)
      for(const t of sides){
        const x=1.32*s,z=1.224*t
        p(kit.dialRim,metal,x,.64,z,.64,.64,2,brass,q)
        for(let i=0;i<4;i++)p(cube,metal,x,.64,z,.084,1.217,.111,brass,q,0,i*PI/4)
      }
    }
    p(kit.plinth,m.plain,0,.766,0,1.187,.351,2.092,wood)
    p(kit.plinth,metal,0,1.104,0,1.194,.081,2.06,gold)
    p(casket,m.edge,0,1.193,0,1.065,1.902,.906,basalt,0,-q)
    p(casket,metal,0,2.106,0,1.118,1.987,.145,brass,0,-q)
    p(casket,m.edge,0,2.249,0,.968,1.829,.153,onyx,0,-q)
    p(kit.crownMark,metal,0,2.44,-.21,.62,.942,.072,gold,0,-q)
    for(const z of [-1,.289,1.379])p(cube,metal,0,1.81,z,z<0?2.26:z<1?1.89:1.43,1.29,.096,brass)
    return [1.57,2.38,2.48]
  }
  function regalia(p,id){
    dais(p,2.13,1.106)
    p(kit.plinth,m.edge,0,.57,0,1.836,.878,.863,onyx)
    p(kit.plinth,metal,0,1.432,0,1.945,.115,.971,brass)
    p(kit.plinth,m.plain,0,1.542,0,1.833,.181,.832,velvet)
    p(kit.dialRim,metal,0,1.819,0,.65,.65,3,gold,0,q)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      p(kit.crownMark,metal,.589*sin(a),1.796,.589*cos(a),.292,i%2?.639:.993,.135,brass,a,-.128)
      p(kit.garnet,m.glow,.647*sin(a),1.889,.647*cos(a),.081,.333,.112,id===106?ruby:mint,a)
    }
    for(const s of sides)vial(p,1.397*s,1.71,0,1.31,brass)
    return [2.13,1.106,2.84]
  }
  function mourning(p){
    regalia(p)
    p(kit.ogive,m.plain,0,.58,-.731,1.93,7.83,.17,velvet)
    p(kit.archivolt,m.edge,0,.58,-.594,1.936,7.83,.431,basalt)
    p(kit.giltRib,metal,0,.58,-.534,1.953,7.87,.132,gold)
    p(kit.pennon,metal,0,1.717,-.512,1.272,4.649,.551,gold)
    p(kit.pennon,m.plain,0,1.978,-.446,1.194,4.398,.41,0x452350)
    p(kit.dialRim,metal,0,4.745,-.29,1.006,1.018,1.028,brass)
    p(kit.crownMark,metal,0,4.331,-.238,.853,.929,.158,gold)
    p(kit.garnet,m.glow,0,4.328,-.127,.111,.512,.179,ruby)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*1.938,.574,-.379,.239,4.348,.265,ash)
      p(kit.pinnacle,metal,s*1.938,4.883,-.379,.28,2.156,.357,brass)
      p(velvetFall,m.plain,s*1.59,1.794,-.309,.273,.952,.831,velvet)
      p(cube,metal,s*1.595,6.359,-.313,1.105,.164,.293,gold)
      for(let i=0;i<5;i++){
        const x=s*(.183+.331*i),y=6.173+.058*i*i
        p(kit.dialRim,metal,x,y,-.386,.242,.267,.96,brass)
      }
      p(cube,metal,1.527*s,6.718,-.366,.079,.782,.079,gold)
    }
    p(cube,metal,0,7.029,-.477,.091,1.694,.537,gold)
    p(kit.star,metal,0,7.151,-.183,.446,.793,.681,gold)
    return [2.241,1.106,8.782]
  }
  function effigy(p){
    dais(p,1.73,1.64)
    p(kit.plinth,m.edge,0,.59,0,1.36,1.72,1.274,basalt)
    p(kit.plinth,metal,0,2.298,0,1.423,.18,1.334,brass)
    mantle(p,0,.792,1.362,.588,1.329)
    p(kit.cuirass,m.edge,0,2.454,0,.537,.423,.511,bone)
    p(kit.crownMark,metal,0,3.769,.89,.463,.352,.12,gold)
    p(kit.pinion,m.plain,-.151,5.847,-.346,.371,.966,1.373,velvet,PI/2)
    p(kit.gorget,metal,0,4.454,0,.482,.49,.469,brass)
    p(kit.helm,m.edge,0,4.786,0,.548,.937,.587,bone)
    p(kit.visorLip,metal,0,4.817,0,.631,1.075,.683,brass)
    p(kit.visorSlit,m.glow,0,5.14,.099,.568,1.284,.658,mint)
    for(const s of sides){
      p(kit.pauldron,m.edge,1.383*s,3.714,0,.551,.525,.63,ash)
      p(kit.escutcheon,metal,1.406*s,3.713,1.036,.422,.761,.107,brass)
      p(kit.star,metal,1.406*s,4.014,1.058,.197,.344,.082,gold)
      p(cube,metal,s*.467,3.526,.763,.082,1.835,.112,brass,0,0,-s*.199)
      p(s>0?kit.pinion:kit.leftPinion,metal,.555*s,5.183,-.241,.893,1.956,.83,brass)
    }
    return [2.14,1.64,7.16]
  }
  function trophies(p,id){
    dais(p,2.11,1.156)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*1.66,.58,0,.234,3.44,.289,basalt)
      p(kit.pinnacle,metal,s*1.66,4,0,.297,.93,.29,brass)
      const r=s*.537
      p(kit.brokenBlade,metal,s*1.582,1.013,.284,1.391,5.419,.144,bone,0,0,r)
      p(kit.bladeTip,metal,s*1.582,1.013,.284,1.391,5.419,.144,bone,0,0,id===15?r+.082*s:r)
      p(cube,metal,s*1.481,1.207,.303,1.038,.129,.153,brass,0,0,r)
      p(drum,m.plain,s*1.689,.881,.317,.085,.612,.085,wood,0,0,r)
      p(kit.garnet,m.glow,s*1.862,.563,.333,.124,.241,.173,ruby)
      if(id===10)for(const u of [.56,1.116]){
        p(kit.brokenBlade,metal,u*s,.612,-.068,1.051,4.731,.136,bone)
        p(kit.bladeTip,metal,u*s,.612,-.068,1.051,4.731,.136,bone)
      }
    }
    p(cube,m.plain,0,2.81,0,3.91,.68,.344,wood)
    mantle(p,0,1.189,.414,.924,1.813)
    return [2.11,1.156,5.862]
  }
  function sheave(p,x,y,z,r){
    p(kit.dialRim,metal,x,y,z,r,r,3.41,brass)
    for(let i=0;i<4;i++)p(cube,metal,x,y,z,.135,1.91*r,.177,brass,0,0,i*PI/4)
    p(kit.windlass,metal,x,y,z,.891,.891,1.012,patina)
  }
  function windlass(p){
    dais(p,2.31,1.376)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,1.11*s,.58,0,.217,5.79,.297,wood)
      p(kit.counterfort,m.edge,1.11*s,.58,.28,.298,2.291,.83,ash)
      p(kit.ratchet,metal,s*1.465,1.963,0,2.891,2.891,1.54,brass,q)
      p(kit.dialRim,metal,s*1.867,1.963,0,1.266,1.266,2.3,patina,q)
      for(let i=0;i<3;i++)p(cube,metal,s*1.867,1.963,0,.111,2.487,.14,brass,q,0,i*PI/3)
      p(cube,m.plain,s*.61,4.041,-.666,.082,4.22,.082,wood)
    }
    p(cube,m.plain,0,6.268,0,3.62,.365,.741,wood)
    p(drum,metal,0,1.962,0,.174,4.248,.174,brass,0,0,q)
    p(kit.windlass,metal,0,1.962,0,2.04,2.04,2.14,patina,q)
    for(let i=-4;i<=4;i++)p(drum,m.plain,i*.166,1.962,0,.706,.154,.706,wood,0,0,q)
    mantle(p,0,5.273,.524,.815,1.266)
    return [2.31,1.376,6.54]
  }
  function scales(p){
    dais(p,2.37,.91)
    p(kit.clusteredPier,m.edge,0,.59,-.284,.382,4.544,.414,basalt)
    p(kit.pinnacle,metal,0,5.104,-.284,.434,1.749,.451,brass)
    p(cube,metal,0,4.661,.199,4.29,.171,.224,gold,0,0,.28)
    sheave(p,0,4.661,.377,.589)
    for(const s of sides){
      const x=1.622*s,y=1.433+.46*s
      for(const t of sides)p(cube,metal,x+t*.302,y+1.76,.191,.045,3.01,.045,gold,0,0,t*.207)
      p(kit.basin,metal,x,y,.191,.568,.697,.568,patina)
      if(s===-1)vial(p,x,y+.489,.19,1.713,brass)
    }
    return [2.37,.91,6.86]
  }
  // Low white cenotaph and the two calling horns from the funeral procession.
  function tomb(p){
    dais(p,2.354,1.237)
    p(kit.plinth,m.edge,0,.58,0,2.008,1.171,.932,bone)
    for(const s of sides){
      for(let i=-2;i<=2;i++){
        const x=i*.68
        p(kit.giltRib,metal,x,.619,s*.961,.332,1.049,.091,brass,s>0?0:PI)
        p(kit.star,metal,x,1.159,s*.954,.115,.295,.161,brass)
      }
      for(const t of sides)p(kit.clusteredPier,metal,s*1.832,.59,.716*t,.139,1.164,.145,brass)
    }
    for(const [y,w,h,d,c] of [[1.698,2.081,.118,.987,brass],[1.817,2.229,.185,1.127,bone],
      [2.004,1.994,.097,.984,gold],[2.101,1.935,.192,.924,bone],[2.29,1.775,.134,.781,bone]])
      p(kit.plinth,c===bone?m.edge:metal,0,y,0,w,h,d,c)
    p(kit.crownMark,metal,0,2.463,.52,.84,1.034,.091,brass,0,-q)
    return [2.354,1.237,2.47]
  }
  function beacon(p){
    dais(p,1.41,1.41)
    p(kit.altar,metal,0,.57,0,1.25,1.196,1.25,brass)
    p(kit.garnet,m.glow,0,1.897,0,.42,2.109,.434,mint)
    p(kit.pinnacle,metal,0,3.981,0,1.05,1.371,1.05,brass)
    for(let i=0;i<6;i++){
      const a=i*PI/3,x=.836*sin(a),z=.836*cos(a)
      p(kit.clusteredPier,metal,x,1.929,z,.069,2.124,.069,brass)
      p(kit.giltRib,metal,x,2.619,z,.42,1.416,.076,gold,a)
    }
    for(const s of sides){
      p(kit.trumpet,metal,.582*s,1.751,0,.91,1.262,.956,brass,0,0,-s*.696)
      p(kit.thorn,metal,.287*s,.936,.075,1.157,1.452,.178,gold,s>0?0:PI)
    }
    return [2.32,1.41,5.36]
  }
  const crook=tube([[0,0,0],[.76,.477,0],[1.265,1.883,0],[1.712,3.697,0],[1.64,4.316,0],[1.418,4.417,0]],.124)
  function lyre(p){
    dais(p,1.998,1.053)
    p(kit.plinth,m.edge,0,.577,0,1.669,.689,.728,onyx)
    for(const s of sides){
      p(crook,metal,0,1.16,0,1,1,1,brass,s>0?0:PI)
      p(s>0?kit.pinion:kit.leftPinion,m.edge,.562*s,.97,.137,1.224,2.56,.83,bone)
      p(kit.garnet,m.glow,s*1.423,5.308,0,.153,.928,.16,mint)
    }
    p(cube,metal,0,5.284,0,3.194,.182,.204,gold)
    for(let i=-6;i<=6;i++){
      const y=1.154+Math.abs(i)**2*.051
      p(cube,metal,.214*i,(5.32+y)*.5,0,.032,5.32-y,.032,gold)
    }
    return [2.167,1.053,6.26]
  }
  const velvetFall=grid(21,8,(u,v)=>[(u-.5)*(3.73-1.23*sin(v*PI)),v*4.8-.48*sin(PI*u)*(1-v),.152*sin(u*31)])
  function drape(p,id){
    dais(p,2.277,.863)
    for(const s of sides){
      p(kit.clusteredPier,metal,1.916*s,.58,0,.166,5.662,.176,brass)
      p(kit.pinnacle,metal,1.916*s,6.192,0,.266,1.02,.274,gold)
    }
    p(cube,metal,0,5.887,0,4.396,.123,.146,brass)
    p(velvetFall,m.plain,0,1.126,0,1,1,1,id===107?0x7a8999:id===42?0x622854:0x9d2649)
    if(id===76||id===107)for(const s of sides)
      p(kit.pennon,m.plain,s*1.34,1.277,.231,.261,4.61,.524,id===76?bone:basalt)
    if(id===107)p(kit.moon,metal,0,3.471,.356,.851,.961,.321,gold,0,0,-.672)
    for(const s of sides){
      p(cube,metal,1.772*s,3.464,0,.049,4.832,.049,gold)
      p(kit.star,metal,1.031*s,4.89,.211,.236,.448,.124,gold)
      p(kit.pennon,m.bronze,1.728*s,2.039,.036,.224,3.805,.168,brass)
    }
    if(id!==107)p(kit.crownMark,metal,0,3.511,.237,1.023,1.452,.157,gold)
    p(kit.garnet,m.glow,0,2.547,.341,.31,1.218,.296,mint)
    return [2.277,.863,7.22]
  }
  function aqueduct(p){
    dais(p,1.994,2.026)
    p(kit.basin,m.edge,0,.583,.469,1.136,1.34,1.167,ash)
    p(disc,m.tide,0,1.682,.469,1.201,1.225,1,patina,0,-q)
    p(kit.clusteredPier,m.edge,0,.581,-1.178,1.316,3.327,.556,basalt)
    p(kit.abacus,m.edge,0,3.824,-1.178,1.623,.496,.72,ash)
    p(kit.helm,metal,0,3.841,-.541,.841,1.236,.781,patina)
    p(kit.ravenBill,metal,0,3.228,-.223,.821,1.24,.815,brass)
    p(drum,m.tide,0,2.481,1.141,.081,1.623,.081,ice)
    p(kit.dialRim,metal,0,4.558,-.652,1.463,1.461,1.241,brass)
    for(const s of sides){
      p(kit.garnet,m.glow,s*.57,4.243,.48,.154,.414,.193,mint)
      p(s>0?kit.pinion:kit.leftPinion,m.edge,.623*s,4.029,-.418,1.179,2.712,1.184,bone)
    }
    return [2.181,2.026,6.76]
  }
  const carp=rings([[0,.523,.497],[.526,.731,.697],[1.754,1.048,.809],
    [2.791,.771,.691],[3.416,.375,.326],[3.972,.174,.128]],16,18)
  const barbel=tube([[0,0,0],[.328,-.321,.078],[.754,-.381,-.11],[1.041,.081,-.148]],.057)
  function spillway(p){
    dais(p,2.18,2.32)
    p(kit.basin,m.edge,0,.581,.449,1.314,1.564,1.329,ash)
    p(disc,m.tide,0,1.849,.453,1.414,1.422,1,patina,0,-q)
    p(kit.clusteredPier,m.edge,0,.584,-1.42,1.161,3.377,.688,basalt)
    p(carp,metal,0,3.547,.976,1,1,1,patina,0,-.599)
    p(kit.dialRim,metal,0,3.547,.976,.575,.579,2.131,gold,0,.972)
    p(drum,m.tide,0,2.776,1.093,.236,1.811,.229,ice)
    for(const s of sides){
      p(kit.garnet,m.glow,.591*s,4.294,.889,.133,.322,.184,mint)
      p(s>0?kit.pinion:kit.leftPinion,metal,.919*s,4.873,-.055,.854,1.394,.792,brass)
      p(s>0?kit.pinion:kit.leftPinion,metal,.056*s,6.722,-1.187,.788,1.381,.797,patina)
      p(barbel,metal,s*.337,3.828,1.235,1,1,1,gold,s>0?0:PI)
    }
    return [2.18,2.32,8.11]
  }
  function paddle(p){
    dais(p,2.35,1.282)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,0,.575,.836*s,.41,2.58,.351,ash)
      sheave(p,0,2.647,.406*s,1.836)
      p(kit.ratchet,metal,0,2.647,1.182*s,1.875,1.875,1.71,brass)
    }
    p(drum,metal,0,2.647,0,.176,2.84,.176,brass,0,q)
    for(let i=0;i<12;i++){
      const a=i*PI/6
      p(cube,m.plain,1.873*sin(a),2.647+1.873*cos(a),0,.11,.53,1.211,wood,0,0,.39-a)
    }
    return [2.35,1.425,4.81]
  }
  function quarry(p){
    dais(p,2.151,1.943)
    for(let i=0;i<7;i++){
      const a=i*2.39996,k=i?.93:1.476
      const x=sin(a)*1.261,z=cos(a)*1.261
      p(kit.garnet,m.edge,x,.927,z,.636,3.26*k,.829,patina,0,0,-x*.136)
      p(kit.garnet,m.glow,x,.935,z,.417,3.66*k,.717,i%2?ice:mint,0,0,-x*.136)
      p(kit.plinth,m.edge,x,.53,z,.776,.516+.64*k,.696,basalt)
    }
    return [2.405,2.019,6.38]
  }
  function ingots(p){
    dais(p,2.158,1.245)
    for(let j=0;j<4;j++)for(let i=0;i<5-j;i++){
      const x=(i-2+j/2)*.79
      p(kit.plinth,m.edge,x,.588+j*.422,0,.389,.422,1.081,(i+j)%2?ash:basalt)
      p(kit.crownMark,metal,x,.655+j*.422,1.123,.176,.214,.058,brass)
    }
    for(const s of sides)p(cube,metal,0,1.451,s*.667,.236,1.735,.092,brass)
    return [2.158,1.245,2.34]
  }
  function furnace(p,id){
    dais(p,2.294,2.21)
    p(kit.plinth,m.edge,0,.577,0,2.127,4.476,2.005,basalt)
    const cold=id===57
    p(kit.ogive,cold?m.plain:m.glow,0,.589,2.04,1.139,3.481,.058,cold?onyx:coal)
    for(let i=-2;i<=2;i++){
      if(cold){
        p(kit.garnet,m.glow,.318*i,.598,2.081,.236,.376+.137*cos(i*5),.131,coal)
        p(cube,m.plain,.31*i,.596,2.179,.227,.126,.048,basalt)
      }else p(flame,m.flame,.327*i,1.398,2.071,.228,1.052-.159*Math.abs(i),.14,amber)
    }
    p(kit.archivolt,metal,0,.592,2.185,1.132,3.482,.411,brass)
    for(let i=-3;i<=3;i++)p(cube,metal,.282*i,1.699,2.119,.058,2.209,.108,patina)
    p(kit.pinnacle,m.edge,0,4.941,0,2.049,5.346,2.049,ash)
    p(kit.clusteredPier,m.edge,0,6.412,0,.93,4.847,.93,basalt)
    for(const y of [4.341,4.868])p(kit.plinth,metal,0,y,0,2.143,.132,2.029,brass)
    p(kit.sun,metal,0,4.423,2.053,.669,.429,.071,gold)
    for(const y of [7.727,10.891])p(kit.abacus,metal,0,y,0,1.183,.437,1.183,brass)
    return [2.294,2.21,11.34]
  }
  function press(p){
    dais(p,2.233,1.56)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,1.635*s,.582,0,.242,5.772,.341,basalt)
      p(kit.abacus,metal,1.635*s,5.829,0,.41,.494,.415,brass)
    }
    p(cube,m.plain,0,5.53,0,4.296,.608,.682,wood)
    p(drum,metal,0,4.627,0,.241,3.863,.241,patina)
    p(kit.ratchet,metal,0,6.364,0,3.652,3.652,2.778,brass,0,q)
    p(kit.abacus,m.edge,0,2.712,0,1.073,.816,1.071,basalt)
    p(kit.plinth,metal,0,2.291,0,1.09,.47,1.09,brass)
    p(kit.altar,m.edge,0,.57,0,1.626,1.146,1.626,ash)
    p(kit.crownMark,metal,0,1.934,.765,1.021,1.331,.113,gold,0,-q)
    return [2.233,1.56,6.59]
  }
  function kettle(p){
    dais(p,1.824,1.824)
    p(drum,m.plain,0,1.624,0,1.586,2.071,1.586,velvet)
    for(const y of [.71,2.566])p(drum,metal,0,y,0,1.661,.177,1.661,brass)
    p(drum,m.plain,0,2.665,0,1.568,.106,1.568,bone)
    for(let i=0;i<14;i++){
      const a=i*PI/7
      p(cube,metal,1.589*sin(a),1.61,1.589*cos(a),.065,1.921,.102,gold,a,0,i%2?.186:-.186)
    }
    for(const s of sides)p(cube,m.plain,.46*s,2.813,0,.102,.121,2.621,wood,.201*s)
    return [1.824,1.824,2.88]
  }
  function pipes(p){
    dais(p,2.282,1.035)
    p(kit.plinth,m.plain,0,.589,0,2.141,.731,.847,wood)
    for(let i=-4;i<=4;i++){
      const h=8.32-1.271*Math.abs(i),x=i*.447
      p(drum,m.plain,x,1.318+h/2,0,.189,h,.189,bone)
      p(cube,m.plain,x,1.593,.162,.215,.278,.08,onyx)
      for(const y of [1.416,h+1.262])p(drum,metal,x,y,0,.218,.118,.218,brass)
    }
    for(const y of [2.068,3.453])p(cube,metal,0,y,.186,4.091,.115,.141,gold)
    mantle(p,0,1.373,.348,.868,2.261)
    return [2.282,1.035,9.68]
  }
  function scrolls(p){
    dais(p,2.157,1.167)
    p(kit.plinth,m.edge,0,.577,0,1.772,1.034,.814,basalt)
    p(kit.plinth,m.plain,0,1.587,0,1.991,.171,1.002,wood)
    p(cube,m.plain,0,1.769,0,1.977,.042,1.491,bone)
    for(const s of sides){
      p(drum,m.plain,s*.971,1.917,0,.143,1.558,.143,bone,0,q)
      for(const t of sides)p(drum,metal,s*.971,1.917,t*.818,.14,.097,.14,brass,0,q)
      vial(p,1.521*s,1.748,0,1.451,patina)
    }
    for(let i=-4;i<=4;i++)p(cube,m.plain,0,1.794,i*.13,1.153+.311*cos(i*7),.016,.04,onyx)
    return [2.157,1.167,3.02]
  }
  function gildedBook(p){
    scrolls(p)
    p(kit.ogive,m.plain,0,1.737,-.87,1.775,5.323,.124,0x481d46)
    p(kit.archivolt,m.edge,0,1.739,-.706,1.782,5.319,.466,basalt)
    p(kit.giltRib,metal,0,1.739,-.647,1.793,5.341,.136,gold)
    p(cube,m.plain,0,2.881,-.465,2.856,2.161,.643,wood)
    p(drum,metal,0,3.864,-.04,.088,2.319,.089,gold)
    for(const s of sides){
      const x=s*.703
      p(cube,metal,x,3.824,-.207,1.48,2.492,.274,brass)
      p(cube,m.plain,x,3.83,-.042,1.303,2.283,.152,bone,s*.105)
      p(cube,metal,x,4.646,.049,1.062,.112,.042,gold,s*.105)
      for(let i=0;i<8;i++)p(cube,m.plain,x,4.377-.188*i,.057,.766+.221*cos(i*4+s),.061,.034,i===0?velvet:onyx,s*.105)
      p(kit.clusteredPier,metal,1.614*s,1.71,-.61,.122,2.771,.13,brass)
      p(kit.urn,metal,1.614*s,4.399,-.61,.945,1.126,.816,gold)
      p(kit.garnet,m.glow,1.614*s,4.982,-.61,.169,.734,.197,amber)
    }
    p(kit.star,metal,0,5.816,-.854,.516,.71,.423,gold)
    return [2.157,1.167,7.362]
  }
  function pin(p){
    dais(p,2.181,2.181)
    p(kit.clusteredPier,m.edge,0,.574,0,1.382,9.813,1.382,0x8290a4)
    p(kit.pinnacle,metal,0,10.38,0,1.692,4.992,1.692,brass)
    for(const y of [.564,1.761,8.816,9.945]){
      p(kit.abacus,m.edge,0,y,0,2.029,.711,2.029,ash)
      p(kit.abacus,metal,0,y+.588,0,2.138,.183,2.138,brass)
    }
    for(const y of [2.747,7.917])p(drum,metal,0,y,0,1.59,.167,1.59,brass)
    for(let i=0;i<4;i++){
      const a=i*q
      p(kit.garnet,m.glow,1.177*sin(a),2.692,1.177*cos(a),.285,5.883,.689,mint,a)
      p(kit.giltRib,metal,1.465*sin(a),2.453,1.465*cos(a),1.051,6.333,.137,brass,a)
    }
    return [2.181,2.181,15.41]
  }
  // Side-on horses of the funeral train. Sections run from hoof to withers.
  // The near and far legs are staggered so all four read down the aisle.
  const steed=join([
    rings([[2.02,.12,.19,0,-.22],[2.12,.81,.37,0,-.24],[2.48,1.344,.568,0,-.2],
      [2.97,1.299,.525,0,-.25],[3.27,1.012,.32,0,-.318],[3.32,.149,.139,0,-.57]],18,17),
    rings([[2.276,.31,.31,0,.69],[2.79,.679,.515,0,.557],[3.218,.572,.39,0,.659],
      [3.81,.375,.307,0,.991],[4.089,.311,.232,0,1.18],[4.236,.14,.126,0,1.24]],17,14),
    rings([[3.12,.123,.131,0,2.02],[3.298,.331,.223,0,1.918],[3.634,.467,.216,0,1.622],
      [3.847,.431,.318,0,1.45],[4.128,.363,.251,0,1.344],[4.246,.125,.084,0,1.322]],16,16),
    ...sides.flatMap(s=>[
      rings([[.623,.128,.121,0,.832+.234*s],[.83,.143,.111,0,.754+.219*s],
        [1.38,.094,.104,0,.728+.151*s],[1.61,.156,.125,0,.735+.123*s],
        [1.922,.149,.146,0,.667+.103*s],[2.469,.326,.288,0,.648],[2.839,.172,.141,0,.618]],10,16).translate(0,0,s*.307),
      rings([[.612,.149,.142,0,-1.193+.287*s],[.82,.147,.114,0,-1.24+.262*s],
        [1.459,.132,.128,0,-1.319+.189*s],[1.637,.146,.15,0,-1.288+.175*s],
        [1.969,.221,.202,0,-1.059+.083*s],[2.474,.42,.29,0,-1.018],
        [2.946,.432,.263,0,-1.09],[3.292,.19,.173,0,-1.11]],12,16).translate(0,0,s*.288)
    ])
  ])
  const horsehair=join([
    rings([[.756,.049,.051,0,-2.191],[1.147,.232,.127,0,-2.046],[1.971,.213,.139,0,-1.821],
      [2.672,.141,.124,0,-1.735],[3.065,.173,.154,0,-1.568],[3.255,.129,.134,0,-1.176]],13,15),
    tube([[-.49,3.19,0],[.052,3.368,0],[.553,3.977,0],[.93,4.172,0],[1.26,4.162,0]],.151,8,14)
  ])
  const bridle=join(sides.flatMap(s=>[
    tube([[1.921,3.233,.241*s],[1.49,3.904,.326*s],[1.102,4.088,.303*s]],.043),
    tube([[1.875,3.284,.222*s],[1.219,2.968,.504*s],[.488,3.116,.525*s],[-.264,3.334,.436*s]],.036),
    tube([[.984,3.362,.391*s],[1.489,3.846,.345*s],[1.797,3.658,.232*s]],.041)
  ]))
  function charger(p){
    dais(p,2.423,1.218)
    p(steed,m.plain,0,0,0,1,1,1,0xadb9c9)
    p(horsehair,m.edge,0,0,0,1,1,1,onyx)
    p(bridle,metal,0,0,0,1,1,1,gold)
    p(kit.plinth,m.plain,-.318,3.208,0,.76,.237,.547,wood)
    p(kit.plinth,metal,-.306,3.416,0,.686,.056,.511,gold)
    for(const s of sides){
      p(kit.garnet,m.plain,1.124,4.128,s*.183,.123,.461,.134,ash,0,0,-.19)
      p(kit.garnet,m.edge,1.547,3.81,s*.314,.119,.191,.063,onyx)
      p(kit.garnet,m.glow,1.556,3.845,s*.344,.079,.125,.046,mint)
      p(kit.garnet,m.edge,2.094,3.252,s*.176,.083,.107,.063,basalt)
      p(kit.dialRim,metal,1.91,3.186,s*.218,.137,.142,1.015,brass)
      p(kit.pennon,metal,-.319,1.907,s*.588,.684,1.473,.338,gold,s<0?PI:0)
      p(kit.pennon,m.plain,-.319,2.024,s*.618,.621,1.333,.299,velvet,s<0?PI:0)
      p(kit.crownMark,metal,-.319,2.647,s*.657,.391,.445,.068,gold,s<0?PI:0)
      p(kit.star,metal,-.319,2.469,s*.667,.134,.155,.087,gold)
      for(const a of [.832+.234*s,-1.193+.287*s]){
        p(drum,m.edge,a,.687,s*.302,.197,.231,.167,onyx)
        p(drum,metal,a,.827,s*.302,.184,.092,.144,brass)
      }
    }
    return [2.423,1.218,4.611]
  }
  function stele(p){
    dais(p,1.697,.997)
    p(kit.ogive,m.edge,0,.583,.371,1.403,5.87,.763,basalt)
    p(kit.giltRib,metal,0,.587,.422,1.391,5.874,.114,brass)
    for(let i=0;i<11;i++){
      const y=1.131+.221*i
      for(const s of sides)p(cube,metal,s*.464,y,.397,.592+.154*sin(i*5+s),.048,.066,gold)
    }
    p(kit.dialRim,metal,0,4.251,.454,.73,.73,.73,brass)
    p(kit.star,m.glow,0,4.251,.473,.442,.863,.426,mint)
    return [1.697,.997,6.55]
  }
  function empty(p){
    dais(p,1.893,2.344)
    p(kit.plinth,m.edge,0,.574,0,1.156,.261,2.092,onyx)
    for(const s of sides){
      p(cube,m.edge,s*1.047,1.299,0,.281,1.106,4.007,bone)
      p(cube,m.edge,0,1.299,s*1.954,1.929,1.107,.26,bone)
      p(cube,metal,s*1.047,1.754,0,.31,.086,4.115,brass)
      p(cube,metal,0,1.754,s*1.954,2.001,.086,.288,brass)
    }
    p(kit.plinth,m.edge,-1.617,1.771,0,1.209,.296,2.174,ash,0,0,1.209)
    p(kit.crownMark,metal,.019,1.139,2.127,.572,.601,.096,brass)
    return [2.37,2.344,3.05]
  }
  function oars(p){
    dais(p,2.147,1.076)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,s*1.741,.574,0,.182,3.207,.196,wood)
      p(kit.garnet,metal,s*1.741,3.63,0,.223,.562,.273,brass)
    }
    for(const y of [1.1,3.357])p(cube,m.plain,0,y,0,3.69,.207,.238,wood)
    for(let i=-2;i<=2;i++){
      const x=.677*i,h=3.791+.344*(i%2)
      p(cube,m.plain,x,.57+h*.5,.23,.104,h,.103,wood)
      p(kit.escutcheon,metal,x,.571+h,.368,.289,1.461,.165,i%2?patina:brass)
      p(kit.star,metal,x,1.493+h,.381,.13,.353,.18,gold)
    }
    return [2.147,1.076,6.174]
  }
  const hull=grid(12,12,(u,v)=>{
    const a=u*PI,t=2*v-1,b=1-t*t
    return [1.35*b*cos(a),.47+1.36*b*sin(a)-.32*b,t*2.474]
  })
  const hullRib=new TorusGeometry(1,.039,5,12,PI)
  const strakes=join(Array.from({length:6},(_,i)=>{
    const a=(i+.5)*PI/6
    return tube(Array.from({length:9},(_,j)=>{
      const t=(j-4)*.242,b=1-t*t
      return [1.361*b*cos(a),.468+1.372*b*sin(a)-.32*b,t*2.474]
    }),.033,5,11)
  }))
  const keel=tube([[0,.447,-2.434],[0,1.31,-1.11],[0,1.526,0],[0,1.31,1.11],[0,.447,2.434]],.062,5,12)
  function wreck(p,id){
    p(keel,metal,0,0,0,1,1,1,brass)
    p(hull,m.plain,0,0,0,1,1,1,id===100?0x796451:0x855138)
    p(strakes,m.plain,0,0,0,1,1,1,onyx)
    for(const z of [-1.53,-.73,0,.73,1.53]){
      const b=1-(z/2.474)**2
      p(hullRib,metal,0,.47-.32*b,z,1.36*b,1.37*b,1.41,brass)
    }
    p(cube,m.plain,0,.204,0,2.22,.423,3.016,onyx)
    for(const s of sides){
      p(cube,m.plain,1.452*s,.253,-.161,.286,.295,3.182,wood,s*.219)
      p(kit.dialRim,metal,1.337*s,.264,.31,.321,.262,1.359,brass,0,q)
      p(kit.slab,m.edge,1.528*s,.139,1.21,.689,.278,1.12,id===100?0xe3c688:ash,s*.232)
    }
    if(id===100){
      // Remnants of the bone cargo are caught in sand around the keel.
      for(let i=0;i<6;i++){
        const a=i*2.471,x=(1.381+.357*cos(i))*(i%2?1:-1),z=.884-i*.392
        p(drum,m.plain,x,.45,z,.087,1.175,.087,bone,a,0,q)
        for(const s of sides)p(kit.helm,m.plain,x+s*.524*cos(a),.382,z-s*.524*sin(a),.153,.178,.146,bone,a)
      }
    }else{
      p(cube,m.plain,-.742,1.269,-1.426,.166,2.974,.194,wood,0,0,-.55)
      p(cube,metal,-.099,2.345,-1.426,.211,.283,.229,gold,0,0,-.55)
      p(kit.escutcheon,metal,-.006,2.497,-1.354,.399,.936,.198,patina,0,0,-.55)
      p(kit.garnet,metal,.272,2.926,-1.319,.086,.667,.116,gold,0,0,-.55)
    }
    return [2.485,2.482,id===100?1.61:3.584]
  }
  function throne(p){
    dais(p,2.332,2.25)
    p(kit.plinth,m.edge,0,.58,0,2.049,.292,1.983,ash)
    p(kit.plinth,m.edge,0,.87,-.371,1.67,.826,1.326,onyx)
    p(kit.plinth,m.plain,0,1.68,-.119,1.272,.24,1.119,velvet)
    p(kit.ogive,m.edge,0,1.671,-1.036,1.782,5.941,.537,onyx)
    p(kit.archivolt,metal,0,1.674,-.879,1.783,5.94,.472,brass)
    p(kit.dialRim,metal,0,4.509,-.822,1.321,1.321,1.333,gold)
    p(kit.helm,m.edge,0,4.231,-.523,.621,.954,.647,bone)
    p(kit.escutcheon,metal,0,3.441,.589,.893,1.41,.236,brass)
    for(let i=-3;i<=3;i++)p(cube,metal,i*.18,4.413-.052*Math.abs(i),.624,.051,.677,.086,gold)
    for(const s of sides){
      p(kit.garnet,metal,.181*s,4.378,.655,.056,.682,.132,gold,0,0,.187*s)
      p(kit.garnet,m.glow,s*.611,4.711,.622,.1,.341,.111,mint)
    }
    p(kit.visorSlit,m.glow,0,4.778,-.055,.769,1.141,.53,mint)
    p(kit.crownMark,metal,0,5.091,.373,.949,1.473,.312,gold)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*1.614,.854,.946,.327,1.648,.368,basalt)
      p(kit.plinth,metal,s*1.614,2.442,0,.358,.383,1.456,brass)
      p(kit.pinnacle,metal,s*1.674,2.52,-.914,.339,3.926,.332,brass)
      p(kit.thorn,metal,s*1.47,1.031,1.411,.686,1.614,.16,gold,s>0?0:PI)
      p(kit.garnet,m.glow,s*1.614,2.796,.974,.202,.847,.312,mint)
    }
    return [2.332,2.25,7.87]
  }
  // The guard's freestanding standards and the vault's spear racks share a
  // silhouette, but the standards carry a crescent axe and a forked streamer.
  const amber=new Color(4.7,1.41,.22),ruby=new Color(2.78,.11,.07),coal=new Color(1.27,.085,.011)
  const lance=grid(4,4,(u,v)=>{
    const w=[.048,.224,.158,.107,.002][4*v]
    return [(u*2-1)*w,v*1.21,(1-Math.abs(u*2-1))*.093]
  })
  function standard(p){
    dais(p,2.07,.96)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*1.73,.58,0,.18,2.31,.173,ash)
      p(kit.pinnacle,metal,s*1.73,2.87,0,.25,1.03,.24,gold)
    }
    for(const y of [.94,2.61])p(cube,m.plain,0,y,0,3.79,.252,.292,wood)
    for(let n=-2;n<=2;n++){
      const x=n*.659,y=6.31-.68*Math.abs(n)
      p(cube,m.plain,x,(.59+y)/2,0,.146,y-.59,.145,wood)
      for(const h of [1.09,2.66,y-.18])p(drum,metal,x,h,0,.102,.23,.102,gold)
      p(lance,metal,x,y,0,1,1,1,bone)
      if(n!==0)p(kit.moon,metal,x+.112*Math.sign(n),y-.31,0,.398,.522,.93,gold,0,0,Math.sign(n)>0?PI:0)
      p(kit.pennon,m.plain,x,y-1.77,-.106,.25,1.54,.27,velvet)
    }
    mantle(p,0,.89,.433,1.155,2.314)
    return [2.07,.96,7.54]
  }
  function canopy(p){
    tomb(p)
    for(const s of sides){
      for(const f of sides){
        p(kit.clusteredPier,m.edge,2.04*s,.52,1.01*f,.142,4.31,.14,ash)
        p(kit.pinnacle,metal,2.04*s,4.74,1.01*f,.235,1.82,.25,brass)
      }
      p(kit.archivolt,m.edge,0,2.83,1.04*s,1.92,4.79,.377,ash,s<0?PI:0)
      p(kit.giltRib,metal,0,2.83,1.17*s,1.928,4.79,.075,gold,s<0?PI:0)
      p(cube,metal,2.04*s,4.76,0,.29,.23,2.35,gold)
      p(kit.pennon,m.plain,1.54*s,2.53,-.85,.41,2.43,.41,velvet)
    }
    p(kit.ogive,m.plain,0,2.33,-1.05,1.99,5.29,.112,teal)
    p(kit.moon,metal,0,4.85,-.83,.924,.924,1.1,gold,0,0,.74)
    p(kit.garnet,m.glow,.27,4.63,-.68,.224,.72,.21,mint)
    return [2.354,1.24,7.72]
  }
  function mask(p){
    dais(p,1.84,1.22)
    p(kit.plinth,m.edge,0,.57,0,1.48,1.517,.93,basalt)
    p(kit.plinth,metal,0,2.08,0,1.52,.15,.98,brass)
    p(kit.ogive,m.plain,0,1.89,-.48,1.55,4.71,.31,velvet)
    p(kit.giltRib,metal,0,1.89,-.4,1.55,4.71,.18,gold)
    p(kit.dialRim,metal,0,3.94,-.17,1.38,1.38,2.2,gold)
    p(kit.helm,m.edge,0,3.66,.02,.667,.936,.558,bone)
    p(kit.visorLip,metal,0,3.72,.01,.687,1.08,.59,brass)
    p(kit.visorSlit,m.glow,0,4.076,.02,.744,.84,.662,ruby)
    p(kit.escutcheon,metal,0,2.73,.859,.631,1.289,.242,brass)
    p(kit.crownMark,metal,0,4.637,.282,.785,1.039,.126,gold)
    for(const s of sides)vial(p,s*1.16,2.23,.47,1.06,patina)
    mantle(p,0,.81,.98,.528,1.111)
    return [1.84,1.22,6.71]
  }
  function tapestry(p){
    dais(p,2.29,.91)
    for(let i=-1;i<=1;i++){
      const x=i*1.418,y=i?4.68:5.89
      p(cube,m.plain,x,y*.5+.58,0,1.348,y,.182,wood)
      p(plane,m.artworks[i+1],x,y*.5+.58,.103,1.179,y-.31,1,bone)
      for(const s of sides)p(cube,metal,x+.641*s,y*.5+.58,.11,.079,y,.071,gold)
      for(const h of [.878,y+.324])p(cube,metal,x,h,.139,1.358,.143,.092,brass)
      p(kit.star,metal,x,y+.367,.19,.203,.264,.4,gold)
      p(kit.pennon,m.plain,x,1.01,-.124,.527,y-.68,.56,velvet,PI)
      p(kit.moon,metal,x,1.18+y*.52,-.165,.331,.396,.45,gold,PI,0,-.48)
    }
    return [2.29,.91,6.56]
  }
  function wine(p){
    dais(p,2.22,1.37)
    for(const s of sides){
      p(kit.altar,m.edge,s*1.21,.58,0,.79,1.012,.906,ash)
      p(kit.star,metal,s*1.21,1.16,.692,.28,.36,.61,gold)
    }
    p(cube,m.plain,0,1.79,0,4.11,.24,2.11,wood)
    p(cube,metal,0,1.964,0,4.17,.113,2.16,gold)
    p(cube,m.plain,0,2.043,0,1.646,.052,2.19,velvet)
    p(cube,m.plain,0,1.524,1.074,1.646,1.09,.072,velvet)
    p(kit.crownMark,metal,0,1.25,1.131,.592,.62,.066,gold)
    p(kit.urn,metal,0,2.067,-.254,2.63,3.26,2.63,patina)
    p(drum,metal,0,4.032,-.254,.478,.187,.478,brass)
    p(kit.garnet,m.glow,0,4.11,-.254,.147,.39,.144,ruby)
    for(const s of sides){
      p(kit.dialRim,metal,.613*s,3.39,-.27,.346,.527,1.06,gold)
      for(let i=0;i<3;i++){
        const x=s*(.934+i*.361),z=.71-i*.52
        p(drum,metal,x,2.109,z,.071,.19,.071,gold)
        p(kit.basin,metal,x,2.184,z,.19,.307,.19,gold)
        p(disc,m.plain,x,2.42,z,.189,.189,1,0x790f1d,0,-q)
      }
    }
    return [2.22,1.37,4.53]
  }
  function constellation(p){
    dais(p,1.97,1.09)
    p(kit.altar,m.edge,0,.58,0,1.173,1.3,.91,ash)
    p(kit.clusteredPier,metal,0,1.71,0,.218,2.35,.213,brass)
    p(kit.dialRim,metal,0,3.731,0,1.73,1.73,1.86,gold)
    for(const s of sides){
      p(kit.dialRim,metal,0,3.731,0,1.48,1.48,1.57,brass,s*.544,0,s*.79)
      p(kit.pinnacle,metal,s*1.542,.59,0,.274,2.09,.258,brass)
    }
    p(kit.sun,metal,0,3.731,.16,.927,1.021,.49,gold)
    p(kit.garnet,m.glow,0,3.35,.264,.289,.815,.333,mint)
    for(let i=0;i<12;i++){
      const a=i*PI/6
      p(kit.star,metal,sin(a)*1.732,3.731+cos(a)*1.732,.14,.154,.28,.48,gold,0,0,-a)
    }
    return [1.97,1.09,5.77]
  }
  function lampStairs(p){
    dais(p,2.16,1.81)
    for(let i=0;i<4;i++){
      const y=1.02+i*.601,z=1.199-.81*i
      p(cube,m.edge,0,.58+(y-.58)/2,z,4.162,y-.58,.81,basalt)
      p(cube,metal,0,y,z,4.19,.073,.84,brass)
      for(let j=-2;j<=2;j++){
        const x=j*.783
        p(kit.urn,m.plain,x,y+.03,z,.69,.743,.69,i%2?0xb05f3b:0x95603e)
        p(kit.garnet,m.glow,x,y+.443,z,.067,.231,.071,amber)
      }
    }
    return [2.16,1.81,3.55]
  }
  const link=new TorusGeometry(.191,.051,5,10).scale(1.02,1.63,1)
  function gantry(p){
    dais(p,2.27,1.291)
    for(const s of sides){
      const x=s*1.837
      p(kit.counterfort,m.edge,x,.59,-.78,.41,3.67,1.87,ash)
      p(cube,m.plain,x,3.891,0,.462,6.68,.49,wood)
      p(cube,metal,x,6.179,0,.602,.219,.582,brass)
      p(cube,metal,x*.669,6.082,0,.21,2.157,.32,brass,0,0,-s*.701)
      p(kit.ratchet,metal,x,6.898,.431,1.47,1.47,2.18,brass)
      p(kit.garnet,m.glow,x,6.726,.592,.107,.326,.115,amber)
      for(let j=0;j<(s<0?11:7);j++)p(link,metal,s*.812,6.518-j*.498,.137,1,1,1,j%2?brass:gold,j%2?.97:-.36)
    }
    p(cube,m.plain,0,6.889,0,4.52,.538,.687,wood)
    p(cube,metal,0,7.181,0,4.622,.108,.694,gold)
    sheave(p,0,6.798,.48,.94)
    p(cube,metal,0,2.371,.153,.263,2.764,.316,brass,0,0,-.69)
    p(kit.plinth,m.edge,0,.6,.08,1.211,.68,.853,basalt)
    p(kit.link,metal,0,2.27,.173,.774,2.12,.89,gold,0,0,-.69)
    return [2.27,1.291,7.85]
  }
  function anvil(p){
    dais(p,2.17,1.39)
    p(kit.plinth,m.plain,0,.58,0,1.2,1.14,.873,wood)
    for(const y of [.743,1.52])p(kit.plinth,metal,0,y,0,1.214,.113,.888,brass)
    p(kit.plinth,metal,0,1.68,0,1.14,.293,.853,ash)
    p(kit.plinth,metal,0,1.967,0,.717,.56,.628,onyx)
    p(kit.plinth,metal,0,2.481,0,1.409,.432,.762,gold)
    p(kit.pinnacle,metal,-1.381,2.682,0,.225,.828,.69,gold,0,0,q)
    p(cube,metal,.54,3.031,.026,.47,.332,.87,ash,0,0,-.274)
    p(drum,m.plain,-.243,3.284,.056,.081,1.737,.081,wood,0,0,1.297)
    for(const s of sides)for(let i=0;i<3;i++)
      p(kit.plinth,metal,1.62*s,.579+i*.261,0,.367,.263,.921,i%2?brass:gold)
    return [2.22,1.39,3.61]
  }
  function mould(p){
    dais(p,2.231,1.69)
    p(kit.plinth,m.edge,0,.59,0,1.89,.826,1.261,ash)
    p(kit.plinth,metal,0,1.41,0,1.92,.132,1.3,brass)
    for(const s of sides){
      p(kit.ogive,m.edge,s*.861,1.561,-.83,.776,2.784,.352,basalt)
      p(kit.giltRib,metal,s*.861,1.561,-.779,.791,2.784,.089,gold)
      p(kit.crownMark,metal,s*.861,2.026,-.7,.632,1.028,.207,s>0?gold:onyx)
      for(let i=0;i<3;i++){
        const x=s*(.36+i*.621)
        p(cube,metal,x,1.612,.59,.549,.144,.692,i%2?brass:patina)
        p(kit.star,metal,x,1.72,.59,.182,.22,.167,gold,0,-q)
      }
    }
    return [2.231,1.69,4.39]
  }
  function copperVat(p){
    dais(p,2.191,1.99)
    p(kit.basin,metal,0,1.15,0,1.529,1.879,1.529,patina)
    p(disc,m.tide,0,2.657,0,1.641,1.641,1,0x8ba4b1,0,-q)
    p(drum,m.edge,0,.966,0,1.154,.828,1.154,basalt)
    p(kit.dialRim,metal,0,2.819,0,1.83,1.83,2.93,brass,0,q)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*1.919,.584,0,.241,3.478,.26,ash)
      p(kit.ratchet,metal,s*1.919,2.112,0,1.263,1.263,1.72,brass,q)
      p(kit.pinnacle,metal,s*1.919,4.031,0,.28,.952,.294,gold)
    }
    p(cube,m.plain,0,3.891,0,4.283,.327,.293,wood)
    p(cube,metal,.306,3.312,.419,.127,2.528,.115,gold,0,0,-.291)
    return [2.191,1.99,5.03]
  }
  function brazier(p){
    dais(p,1.412,1.412)
    p(kit.altar,m.edge,0,.58,0,1.36,1.256,1.36,ash)
    p(kit.basin,metal,0,1.875,0,1.071,1.13,1.071,brass)
    p(disc,m.glow,0,2.786,0,1.166,1.166,1,ruby,0,-q)
    for(let i=0;i<9;i++){
      const a=i*PI*2/9
      p(kit.grilleSpike,metal,1.172*sin(a),2.54,1.172*cos(a),1.021,1.629,1.071,gold,a)
      p(flame,m.flame,.56*sin(a),3.077,.56*cos(a),.246,.47+.263*cos(5*a),.223,amber)
    }
    p(flame,m.flame,0,3.378,0,.482,1.071,.459,amber)
    return [1.412,1.412,4.51]
  }
  function bellows(p){
    dais(p,2.217,1.273)
    for(const s of sides){
      p(cube,m.plain,s*1.761,2.412,0,.388,3.723,.521,wood)
      for(const y of [.976,3.798])p(cube,metal,s*1.761,y,0,.469,.164,.603,gold)
      p(kit.trumpet,metal,s*1.711,3.676,0,.68,1.238,.631,brass,0,0,-.298*s)
    }
    for(let n=0;n<9;n++){
      const w=n%2?1.369:1.571
      p(kit.plinth,n%2?metal:m.plain,0,.767+n*.281,0,w,.282,.841,n%2?brass:velvet,0,0,.024*n)
    }
    p(cube,m.plain,0,3.358,0,3.793,.211,1.754,wood,0,0,.206)
    p(cube,metal,.642,3.956,0,.197,1.157,.352,brass)
    p(kit.ratchet,metal,.642,4.336,0,1.817,1.817,3.141,patina)
    return [2.217,1.273,5.88]
  }
  function lectern(p){
    dais(p,1.84,1.322)
    p(kit.altar,m.edge,0,.59,-.32,1.283,1.41,1.071,ash)
    p(cube,m.plain,0,2.399,-.32,3.06,.162,1.916,wood,0,.587)
    for(const s of sides){
      p(cube,m.plain,.592*s,2.539,-.221,1.137,.151,1.511,bone,0,.587,-.08*s)
      for(let i=-3;i<=3;i++){
        const d=i*.152
        p(cube,metal,.567*s,2.638-.555*d,-.164+.832*d,.757+.216*cos(i*3+s),.01,.041,brass,0,.587,-.08*s)
      }
      p(kit.clusteredPier,metal,s*1.39,.58,-.47,.111,2.55,.111,gold)
      p(drum,m.plain,s*1.39,3.387,-.47,.104,.542,.104,bone)
      p(kit.garnet,m.glow,s*1.39,3.654,-.47,.083,.314,.078,amber)
    }
    p(cube,m.plain,0,1.179,.848,3.384,.207,.594,wood)
    for(const s of sides)p(cube,metal,1.282*s,.819,.848,.166,.611,.516,brass)
    return [1.84,1.322,4]
  }
  function scepters(p){
    dais(p,2.18,.973)
    for(let i=-2;i<=2;i++){
      const x=i*.784,y=5.48-.97*Math.abs(i)
      p(drum,metal,x,(y+.58)/2,0,.092,y-.58,.092,brass)
      for(const h of [1.138,2.172,y-.237])p(drum,metal,x,h,0,.148,.112,.148,gold)
      p(kit.dialRim,metal,x,y+.264,0,.442,.442,1.22,gold)
      p(kit.garnet,m.glow,x,y-.087,0,.214,.737,.218,i%2?ice:mint)
      p(kit.crownMark,metal,x,y+.594,0,.279,.449,.128,gold)
    }
    for(const y of [1.014,2.373])p(cube,m.plain,0,y,-.104,3.84,.221,.293,wood)
    return [2.18,.973,6.61]
  }
  function font(p){
    dais(p,2.212,2.168)
    p(kit.clusteredPier,m.edge,0,.573,0,.36,4.586,.36,ash)
    for(let i=0;i<3;i++){
      const r=1.799-.551*i,y=.608+i*1.541
      p(kit.basin,m.edge,0,y,0,r,1.16,r,ash)
      p(disc,m.tide,0,y+.955,0,1.07*r,1.07*r,1,patina,0,-q)
      p(kit.dialRim,metal,0,y+1.026,0,1.18*r,1.18*r,1.34,gold,0,q)
      for(let j=0;j<8;j++){
        const a=j*PI/4,x=sin(a)*r*1.176,z=cos(a)*r*1.176
        if(i)p(drum,m.tide,x,y+.29,z,.048,1.533,.048,ice)
        else{
          p(kit.urn,metal,x,y+1.036,z,.714,.737,.714,brass)
          p(kit.garnet,m.glow,x,y+1.443,z,.093,.258,.101,amber)
        }
      }
    }
    p(kit.garnet,m.glow,0,5.128,0,.387,1.524,.36,mint)
    return [2.31,2.31,6.68]
  }
  function waterClock(p){
    dais(p,1.878,1.617)
    p(kit.basin,metal,0,.588,.242,1.364,1.019,1.071,brass)
    p(disc,m.tide,0,1.414,.242,1.427,1.11,1,patina,0,-q)
    p(kit.clusteredPier,m.edge,0,.587,-.676,.564,5.441,.573,ash)
    p(kit.dialRim,metal,0,4.391,.029,1.432,1.432,2.18,gold)
    p(disc,m.plain,0,4.391,-.044,1.41,1.41,1,teal)
    for(let i=0;i<16;i++){
      const a=i*PI/8
      p(cube,metal,1.243*sin(a),4.391+1.243*cos(a),.052,.073,i%4?.177:.359,.108,gold,0,0,-a)
    }
    p(cube,metal,.372,4.709,.212,.117,1.661,.12,bone,0,0,-.862)
    p(kit.garnet,m.glow,0,4.171,.321,.132,.427,.141,amber)
    p(kit.trumpet,metal,0,2.651,-.067,.591,.51,.539,brass,0,q)
    p(drum,m.tide,0,2.018,.783,.089,1.223,.092,ice)
    return [1.878,1.617,6.1]
  }
  function loom(p){
    dais(p,2.224,1.951)
    p(kit.basin,m.edge,0,.59,.618,1.731,1.192,.978,ash)
    p(disc,m.tide,0,1.592,.62,1.865,1.036,1,patina,0,-q)
    for(const s of sides){
      p(kit.clusteredPier,metal,1.91*s,.58,-.62,.161,4.821,.161,brass)
      p(kit.pinnacle,metal,1.91*s,5.33,-.62,.221,.856,.21,gold)
    }
    p(drum,m.plain,0,5.154,-.62,.118,4.307,.118,wood,0,0,q)
    for(let i=-1;i<=1;i++){
      p(velvetFall,m.plain,i*1.138,1.969+i*.238,-.616,.273,(3.186-i*.238)/4.8,.96,i?bone:ash)
      p(kit.star,metal,i*1.138,4.401,-.413,.221,.373,.53,brass)
    }
    return [2.224,1.951,6.23]
  }
  function oil(p){
    dais(p,2.246,1.586)
    for(let i=-1;i<=1;i++){
      const s=i?2.352:3.824,x=i*1.512
      p(kit.urn,metal,x,.583,0,s,s*1.591,s,patina)
      const y=.583+s*.918
      p(drum,metal,x,y,0,s*.146,.146,s*.146,brass)
      p(disc,m.plain,x,y+.079,0,s*.133,s*.133,1,onyx,0,-q)
      p(kit.garnet,m.glow,x,y+.068,0,.092*s,.493*s,.08*s,amber)
      for(const k of sides)p(kit.dialRim,metal,x+k*s*.212,y-s*.334,0,.081*s,.14*s,.932,gold)
    }
    return [2.284,1.586,6.07]
  }
  const fluke=tube([[0,1.071,0],[.687,1.274,0],[1.311,1.716,0],[1.672,2.351,0]],.163,7,10)
  function anchor(p){
    dais(p,2.131,1.178)
    p(cube,metal,0,3.211,0,.383,4.672,.392,patina)
    p(cube,m.plain,0,4.383,0,3.762,.397,.442,wood)
    p(kit.dialRim,metal,0,5.889,0,.616,.616,2.52,gold)
    for(const s of sides){
      p(fluke,metal,0,0,0,1,1,1,patina,s<0?PI:0)
      p(lance,metal,s*1.533,2.182,0,2.035,.856,1.82,gold,0,0,-s*.392)
      p(cube,metal,s*1.521,4.383,0,.225,.439,.475,brass)
      p(kit.clusteredPier,m.edge,s*.547,.58,-.194,.239,.935,.336,ash)
    }
    for(let i=0;i<9;i++)p(link,metal,.647,4.351-i*.423,.356,1,1,1,i%2?brass:gold,i%2?q:.276)
    p(kit.star,metal,0,3.163,.256,.459,.613,.64,gold)
    return [2.139,1.178,6.573]
  }
  function cleat(p){
    for(let i=-2;i<=2;i++)p(cube,m.plain,i*.821,.207,0,.792,.413,2.612,wood)
    for(const s of sides){
      const x=1.517*s
      p(drum,m.plain,x,1.661,0,.322,3.212,.32,wood)
      for(const y of [.461,2.893,3.147])p(drum,metal,x,y,0,.364,.126,.364,brass)
      for(let j=0;j<5;j++)p(kit.dialRim,metal,x,1.27+j*.105,0,.382,.382,1.111,gold,0,q)
      p(kit.urn,metal,x,3.258,0,1.096,1.143,1.111,brass)
      p(kit.garnet,m.glow,x,3.886,0,.154,.688,.184,amber)
    }
    for(let j=0;j<5;j++)p(kit.dialRim,m.plain,.128*j-.28,.526+.131*j,.318,.967,.794,1.354,0xbf9562,0,q)
    return [2.043,1.306,4.611]
  }
  const skiffHull=grid(22,8,(u,v)=>{
    const t=u*2-1,r=1-t*t
    return [2.21*t,.53+.77*(1-sin(v*PI))+.633*t*t,1.213*r*cos(PI*v)]
  })
  const wale=tube(Array.from({length:15},(_,i)=>{
    const t=i/7-1
    return [2.22*t,1.321+.633*t*t,1.213*(1-t*t)]
  }),.072,6,20)
  function skiff(p){
    for(const s of sides){
      p(kit.plinth,m.edge,s*1.181,0,0,.253,.781,.86,basalt)
      p(wale,metal,0,0,0,1,1,1,gold,s>0?0:PI)
      p(kit.grilleSpike,metal,2.18*s,1.84,0,1.361,1.98,1.13,brass)
    }
    p(skiffHull,m.plain,0,0,0,1,1,1,wood)
    for(const s of [-1,0,1])p(cube,m.plain,s*1.129,1.199+.17*s*s,0,.407,.148,2.197-.52*s*s,0xbe8145)
    p(drum,metal,0,1.73,.486,.058,4.011,.058,brass,.304,0,q)
    return [2.317,1.356,2.912]
  }
  function mill(p){
    dais(p,2.22,2.093)
    for(let i=0;i<2;i++){
      const y=1.076+.986*i
      p(drum,m.edge,0,y,0,1.896,.956,1.896,i?ash:basalt)
      for(let j=0;j<14;j++){
        const a=j*PI/7
        p(cube,metal,1.862*sin(a),y,1.862*cos(a),.103,.923,.087,brass,a)
      }
    }
    p(kit.dialRim,metal,0,2.581,0,1.769,1.769,1.126,gold,0,q)
    p(kit.ratchet,metal,0,2.677,0,2.932,2.932,1.734,patina,0,q)
    p(drum,metal,0,3.093,0,.274,1.238,.274,brass)
    p(cube,m.plain,0,3.464,0,4.304,.288,.326,wood)
    for(const s of sides)p(drum,metal,s*1.91,3.711,0,.107,.874,.107,gold)
    return [2.22,2.093,4.152]
  }
  function ruin(p){
    for(let i=0;i<5;i++){
      const a=i*2.39996,x=1.214*sin(a),z=1.284*cos(a),h=i?.718+.481*i:4.824
      p(kit.plinth,m.edge,x,0,z,.861,.514,.761,basalt,a)
      p(kit.clusteredPier,m.edge,x,.472,z,.625,h,.631,ash,0,0,-.097*x)
      p(drum,metal,x+.091*x*h,.318+h,z,.694,.182,.687,gold,0,0,-.097*x)
    }
    return [2.312,2.252,5.46]
  }
  function tablets(p){
    dais(p,2.251,1.149)
    for(let j=-1;j<=1;j++){
      const y=j?3.516:4.44,x=1.387*j
      p(kit.ogive,m.edge,x,.57,0,.591,y,.591,basalt)
      p(kit.giltRib,metal,x,.631,.116,.589,y,.125,gold)
      p(kit.star,m.glow,x,y-.268,.049,.25,.281,.36,mint)
      for(let i=0;i<7;i++)p(cube,metal,x,1.016+i*.272,.064,.414+.227*sin(i+j),.056,.127,brass)
    }
    return [2.251,1.149,5.11]
  }

  // Broken supports, narrow pews and the reliquaries have a low silhouette.
  // They can sit in front of the taller altars without hiding their faces.
  function fallen(p){
    for(const s of sides){
      p(kit.plinth,m.edge,s*1.351,0,0,.644,.29,1.316,basalt)
      p(kit.abacus,metal,1.629*s,1.134,0,.97,.22,.97,brass,0,0,-s*q)
      p(drum,metal,1.372*s,1.134,0,.889,.138,.889,gold,0,0,q)
    }
    p(kit.clusteredPier,m.edge,1.75,1.134,0,.852,3.601,.846,ash,0,0,q)
    for(let i=0;i<8;i++){
      const a=2.4*i
      p(kit.slab,m.edge,1.71*cos(a),.1865+.095*sin(a),Math.sign(sin(a)||1)*1.356,.646,.373+.19*sin(a),.503,i%2?basalt:ash,a)
    }
    return [2.437,2.12,2.176]
  }
  function collapse(p){
    fallen(p)
    // An oblique second member rests on the surviving end of a buttress.
    p(kit.counterfort,m.edge,1.432,0,-2.127,.779,3.292,1.316,basalt)
    p(kit.abacus,m.edge,1.429,2.986,-1.478,.821,.331,.701,ash)
    const angle=.802
    p(kit.clusteredPier,m.edge,-1.523,.583,-1.446,.629,4.272,.661,ash,0,0,-angle)
    for(const d of [.369,.687,3.621,3.926]){
      p(drum,metal,-1.523+d*sin(angle),.583+d*cos(angle),-1.446,.688,.181,.683,d<1?brass:gold,0,0,-angle)
    }
    p(kit.slab,m.edge,-1.66,.517,-1.406,1.127,1.034,1.133,basalt,.34)
    return [2.437,2.268,4.024]
  }
  function pew(p){
    for(const s of sides){
      p(kit.counterfort,m.plain,1.776*s,0,-.637,.376,2.28,1.288,wood)
      p(kit.garnet,metal,1.776*s,2.156,-.521,.161,.547,.177,gold)
      p(kit.pennon,m.plain,1.14*s,.533,-.594,.413,1.748,.263,velvet)
      p(kit.star,metal,1.14*s,1.47,-.539,.21,.536,.163,gold)
    }
    p(cube,m.plain,0,1.293,-.799,3.841,2.021,.229,wood)
    p(cube,metal,0,2.231,-.751,3.918,.134,.27,brass)
    p(cube,m.plain,0,.842,.133,3.884,.348,1.361,wood)
    p(cube,m.plain,0,1.014,.134,3.326,.179,1.129,velvet)
    for(const s of sides)p(cube,m.plain,.474*s,1.159,.126,.942,.107,.927,bone,0,0,.062*s)
    for(let i=-2;i<=2;i++)for(const s of sides)p(cube,metal,.472*s,1.219,.13+i*.123,.617,.018,.032,brass,0,0,.062*s)
    return [2.211,.929,2.788]
  }
  function ossuary(p){
    dais(p,2.263,1.146)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,1.93*s,.58,-.394,.251,4.154,.32,ash)
      p(kit.pinnacle,metal,1.93*s,4.72,-.394,.306,1.339,.379,brass)
    }
    p(cube,m.plain,0,2.691,-.72,3.952,4.194,.36,onyx)
    for(let n=0;n<=3;n++){
      const y=n*1.29+.711
      p(cube,m.edge,0,y,0,4.14,.183,1.599,ash)
      p(cube,metal,0,y,.809,4.261,.088,.088,brass)
      if(!n)continue
      for(const s of sides){
        const x=.9*s
        p(kit.urn,metal,x,y-1.206,0,1.174,1.61,1.413,patina)
        for(const d of sides){
          p(drum,m.plain,x,y-.623,.451,.095,1.471,.095,bone,0,0,d*1.09)
          p(kit.helm,m.plain,x-.62*d,y-.98,.461,.165,.227,.187,bone)
          p(kit.helm,m.plain,x+.62*d,y-.385,.461,.165,.227,.187,bone)
        }
      }
    }
    p(kit.crownMark,metal,0,4.637,0,.848,.82,.381,gold)
    return [2.263,1.146,6.111]
  }
  function weeper(p){
    dais(p,2.344,2.11)
    p(kit.ogive,m.edge,0,.557,-.847,2.016,7.395,.248,ash)
    p(kit.giltRib,metal,0,.588,-.717,2.033,7.391,.231,gold)
    p(kit.dialRim,metal,0,4.551,-.582,1.81,1.961,2.238,brass)
    p(kit.helm,m.edge,0,4.042,-.23,.913,1.283,.676,ash)
    p(kit.escutcheon,metal,0,3.112,.719,.918,1.579,.253,patina)
    p(kit.visorLip,metal,0,4.036,-.12,.969,1.224,.752,brass)
    p(kit.crownMark,metal,0,5.372,.205,1.22,1.438,.302,gold)
    p(kit.basin,m.edge,0,.569,.531,1.476,1.34,1.352,ash)
    p(disc,m.tide,0,1.629,.531,1.54,1.428,1,teal,0,-q)
    for(const s of sides){
      const x=s*.551
      p(kit.garnet,m.glow,x,4.428,.92,.142,.24,.164,mint)
      p(drum,m.tide,x,3.041,.995,.059,2.836,.059,ice)
      p(kit.dialRim,metal,x,1.661,.995,.294,.33,.263,gold,0,q)
      p(kit.urn,metal,s*1.94,.569,.592,1.253,1.839,1.368,brass)
      p(kit.garnet,m.glow,s*1.94,1.577,.592,.152,.642,.168,amber)
    }
    return [2.344,2.11,8.119]
  }
  function buried(p){
    for(let i=-1;i<=1;i++){
      const y=i?2.344:4.276,x=i*1.17,r=i*.292+.118
      p(kit.plinth,m.edge,x,0,.3*i,.712,.521,.822,basalt)
      p(drum,m.plain,x+y*sin(r)*.5,y*cos(r)*.5,.3*i,.093,y,.093,wood,0,0,-r)
      const a=x+y*sin(r),h=y*cos(r)
      p(kit.lampBell,metal,a,h,.3*i,1.296,1.09,1.341,brass,0,PI)
      p(drum,metal,a,h+.388,.3*i,.344,.851,.349,patina)
      p(kit.lampBell,metal,a,h+.764,.3*i,1.359,1.074,1.349,gold)
      p(kit.garnet,i?metal:m.glow,a,h+.121,.3*i+.291,.127,.596,.136,i?onyx:amber)
    }
    return [2.583,1.161,5.484]
  }
  function epitaph(p){
    for(let i=0;i<3;i++){
      const r=2.434-i*.134
      p(drum,i===1?metal:m.edge,0,.112+i*.191,0,r,.211,r,i===1?brass:ash)
    }
    stele(p)
    for(let i=-3;i<=3;i++){
      const a=i*.314,x=1.98*sin(a),z=1.98*cos(a),h=i%2?.471:.778
      p(drum,m.plain,x,.596+h/2,z,.112,h,.112,bone)
      p(kit.garnet,m.glow,x,.581+h,z,.089,.376,.121,amber)
    }
    return [2.434,2.434,6.55]
  }
  function greatSeal(p){
    dais(p,2.34,2.24)
    p(kit.plinth,m.edge,0,.574,0,1.96,1.634,1.939,ash)
    p(kit.plinth,metal,0,2.182,0,2.063,.183,2.014,brass)
    p(kit.plinth,m.plain,0,2.365,0,2.011,.184,1.986,velvet)
    p(kit.plinth,metal,0,2.531,0,1.261,.821,1.291,gold)
    p(kit.plinth,metal,0,3.336,0,1.071,.371,1.071,patina)
    p(kit.dialRim,metal,0,4.399,0,.831,.772,5.366,gold)
    p(kit.garnet,m.glow,0,3.613,0,.458,1.406,.611,ruby)
    for(let i=0;i<4;i++){
      const a=i*q
      p(kit.crownMark,metal,1.977*sin(a),1.031,1.977*cos(a),.814,.875,.089,gold,a)
      for(const s of sides){
        const x=s*1.627,y=2.547
        p(cube,metal,x,y+.127,i-1.5,.518,.312,.534,brass)
        p(kit.star,metal,x,y+.291,i-1.5,.18,.192,.566,gold,0,-q)
      }
    }
    return [2.34,2.24,5.279]
  }
  function bound(p){
    tomb(p)
    for(const s of sides){
      for(let j=-3;j<=3;j++)p(link,metal,s*1.21,2.532,j*.389,.93,.887,.89,j%2?gold:brass,j%2?.94:0,q)
      for(const d of sides)for(let j=0;j<5;j++)p(link,metal,s*1.21,2.223-j*.408,1.263*d,.96,.878,.813,brass,j%2?q:0)
    }
    return [2.354,1.534,2.821]
  }
  function splinter(p){
    dais(p,2.128,1.103)
    p(cube,m.plain,0,2.909,-.257,.339,4.776,.333,wood)
    p(kit.ratchet,metal,0,2.818,0,2.123,2.122,1.868,brass)
    for(const s of sides){
      const r=.597*s
      p(cube,m.plain,-s*.411,2.431,.171*s,.136,4.513,.173,wood,0,0,-r)
      p(cube,metal,s*.799,4.211,.171*s,.175,.359,.229,gold,0,0,-r)
      p(kit.escutcheon,metal,s*.813,4.252,.171*s,.481,s>0?1.698:1.151,.211,patina,0,0,-r)
      p(kit.garnet,metal,s*1.322,4.864,.171*s,.08,.757,.161,gold,0,0,-r)
    }
    p(drum,metal,0,2.818,.14,.267,.491,.267,brass,0,q)
    p(kit.star,metal,0,2.764,.388,.548,.613,.281,gold)
    return [2.23,1.103,6.054]
  }
  function tower(p){
    dais(p,2.012,1.989)
    p(kit.altar,m.edge,0,.573,0,1.8,2.863,1.69,ash)
    for(const y of [3.783,4.088,6.273,6.581]){
      p(drum,metal,0,y,0,1.317,.204,1.317,gold)
      p(kit.dialRim,metal,0,y,0,1.391,1.391,1.38,brass,0,q)
    }
    p(kit.garnet,m.glow,0,3.941,0,1.012,2.418,1.064,amber)
    for(let i=0;i<8;i++){
      const a=i*PI/4,x=1.192*sin(a),z=1.192*cos(a)
      p(kit.clusteredPier,metal,x,3.748,z,.098,2.871,.113,brass)
      p(kit.giltRib,metal,x,4.119,z,.472,2.051,.192,brass,a)
      p(kit.pinnacle,metal,x,6.38,z,.155,.931,.155,gold)
    }
    p(kit.pinnacle,metal,0,6.57,0,1.399,2.142,1.44,brass)
    p(kit.garnet,m.glow,0,8.571,0,.165,.477,.194,amber)
    return [2.012,1.989,9.122]
  }
  function mausoleum(p){
    empty(p)
    // Leave the centre of the circlet hollow. Four chains tie its gold rim
    // to the transverse bar, clear of the slipped lid and the altar seal.
    p(cube,metal,0,7.624,-1.41,4.631,.193,.217,gold)
    for(const s of sides){
      const x=2.084*s
      p(kit.clusteredPier,m.edge,x,0,-1.41,.316,7.683,.313,ash)
      p(kit.pinnacle,metal,x,7.58,-1.41,.319,.849,.336,brass)
      p(cube,metal,x,7.619,-.42,.186,.172,2.689,gold)
      p(kit.pennon,m.plain,x,2.351,-1.173,.395,5.197,.726,velvet)
      for(const d of sides){
        const z=.817*d
        p(cube,metal,x*.698,7.637,z,1.362,.146,.137,gold)
        for(let j=0;j<7;j++)p(link,metal,s*.982,7.403-.439*j,z,.721,.921,.836,brass,j%2?q:.15)
      }
    }
    for(const h of [4.53,4.837])p(kit.dialRim,metal,0,h,0,1.356,1.355,3.651,gold,0,q)
    for(let i=0;i<12;i++){
      const a=i*PI/6,x=sin(a),z=cos(a)
      p(kit.crownMark,metal,x*1.281,4.723,z*1.281,.397,i%2?1.239:.784,.231,brass,a,-.18)
      p(kit.garnet,m.glow,x*1.39,4.744,z*1.39,.151,.427,.173,mint,a)
    }
    for(const s of sides){
      p(cube,metal,s*1.09,1.221,2.044,.128,1.294,.184,gold)
      p(kit.garnet,m.glow,s*1.09,1.842,2.044,.134,.511,.199,amber)
    }
    return [2.513,2.344,8.47]
  }

  // Each pair is the southwest grid cell relative to the room's event tile.
  // The display stands at the shared corner of four level cells. The four
  // walking lanes and the event tile itself remain unobstructed.
  const goods=[
    // 000 守陵道南门
    [[standard,-1,2],[standard,0,2],[constellation,-4,1],[regalia,3,1],[wine,-5,2],[lectern,4,2],[standard,-2,0],[standard,1,0]],
    // 001 水脉东门
    [[skiff,-3,0],[waterClock,-3,-2],[cleat,-6,0],[cleat,-7,0],[oars,-4,-3],[anchor,-2,0],[oil,-7,-2],[skiff,-3,3],[cleat,-1,-3]],
    // 002 七代王陵
    [[canopy,-3,1],[canopy,2,1],[tomb,-5,0],[tomb,4,0],[effigy,-4,-2],[effigy,3,-2],[regalia,-2,0],[regalia,1,0],[tomb,-2,-2],[standard,-6,-2]],
    // 003 执戟前庭
    [[standard,-2,1],[standard,1,1],[effigy,-2,0],[effigy,1,0]],
    // 004 王后左列
    [[canopy,-1,1],[wine,0,1],[mask,-2,0],[tapestry,-2,-2],[regalia,-1,3],[tomb,-2,2],[tomb,0,-3]],
    // 005 王子右列
    [[effigy,0,-2],[standard,-1,-2],[regalia,1,-1],[canopy,1,1],[trophies,1,-3],[trophies,-1,-4],[tomb,-1,2],[tomb,1,2]],
    // 006 倒悬王椁
    [[regalia,1,-1],[regalia,-2,-1],[lampStairs,0,1],[lampStairs,-1,1]],
    // 007 桩腹阶
    [[gantry,0,-2],[gantry,-1,-2],[windlass,1,-1],[pin,-3,1],[ingots,1,1],[scales,1,-2],[cleat,-7,-3],[gantry,-5,-1],[standard,-3,-3],[cleat,-10,1],[windlass,-10,-3],[anvil,-7,1]],
    // 008 执幡廊
    [[drape,1,1],[drape,1,-1],[drape,-4,0],[drape,-3,-1],[lectern,2,-2],[tapestry,-1,1],[beacon,-2,-6],[beacon,0,-4]],
    // 009 殉葬回廊
    [[canopy,-2,-1],[hearse,-2,0],[niche,2,-2],[tomb,2,0],[tomb,-4,0],[mask,-4,-1],[tomb,-2,6],[mask,4,5],[oil,-2,3],[stele,2,3],[hearse,-4,8]],
    // 010 陪剑龛
    [[trophies,1,0],[trophies,1,-1],[standard,3,-1],[trophies,-3,0],[trophies,-2,-1],[mask,3,0],[niche,-1,-6],[effigy,-5,-3],[standard,1,-4],[scepters,-5,1]],
    // 011 净骨甬道
    [[font,1,-1],[lampStairs,1,1],[lampStairs,4,0],[lampStairs,3,-1],[oil,-2,-2],[tomb,-2,1],[beacon,0,-7],[font,2,-4],[beacon,-5,-1],[font,4,-7]],
    // 012 覆面人墓
    [[mask,-1,1],[effigy,1,1],[effigy,1,-2],[canopy,-2,-2],[drape,-3,1],[drape,1,2],[tomb,5,-1],[lampStairs,-6,-2],[mask,3,0],[tablets,-5,0],[tablets,3,-4],[drape,5,2],[tablets,-3,-4]],
    // 013 青瓷祭坑
    [[niche,-2,-1],[oil,-2,0],[scales,-3,2],[font,2,-1],[niche,-3,-2],[lampStairs,1,0],[tablets,0,-6],[oil,3,-4],[copperVat,0,-3],[tablets,3,2],[niche,-2,-8]],
    // 014 赐酒台
    [[wine,-2,1],[wine,0,1],[regalia,-2,2],[scrolls,1,2],[oil,2,-1],[oil,-3,-2],[lectern,-1,-2],[niche,3,-4],[niche,-4,0],[beacon,-1,4]],
    // 015 断刃殿
    [[trophies,-1,1],[trophies,0,1],[effigy,-2,2],[effigy,2,2],[anvil,1,-1],[standard,-2,-1],[mask,-1,3],[trophies,-1,-5],[brazier,4,-5],[standard,4,-1],[anvil,4,6],[trophies,-5,1],[brazier,-3,-3]],
    // 016 帛画墓室
    [[tapestry,0,-2],[tapestry,-1,-2],[scrolls,-3,-1],[scrolls,1,-1],[canopy,1,1],[drape,-3,1],[tapestry,2,-6],[tapestry,-3,-4],[scrolls,1,4]],
    // 017 银甲列室
    [[effigy,-1,1],[effigy,1,1],[effigy,-1,3],[effigy,1,3],[effigy,-1,2],[effigy,0,6],[trophies,-1,-2],[standard,0,-2],[trophies,5,-1],[standard,3,4],[trophies,3,-3]],
    // 018 锁骨门
    [[gantry,-2,1],[gantry,1,1],[mask,-2,-1],[niche,1,-1],[trophies,0,-4],[tablets,3,-3],[tablets,3,-1],[standard,3,3]],
    // 019 殉马长坑
    [[charger,-2,-1],[charger,-2,0],[charger,1,-1],[charger,1,1],[charger,-4,-1],[charger,-4,0],[hearse,-3,-3],[hearse,-3,1],[hearse,2,-2],[hearse,2,1],[standard,-1,-7],[standard,-4,6],[oil,-1,3],[trophies,-6,-3],[standard,-6,2],[scepters,-6,7],[trophies,4,-3],[standard,4,2]],
    // 020 西龛断索台
    [[windlass,-2,-2],[windlass,-2,1],[gantry,-1,1],[scales,0,-2],[standard,-4,-2],[gantry,1,5],[ingots,3,1],[cleat,3,-3],[gantry,-4,2]],
    // 021 绞盘前室
    [[gantry,-1,1],[windlass,0,1],[hearse,-1,-2],[ingots,1,-2],[cleat,-3,2],[gantry,-1,5],[windlass,1,3]],
    // 022 铁链铸床
    [[press,1,-1],[anvil,1,0],[gantry,2,-2],[gantry,-1,-2],[windlass,-2,2],[ingots,3,0],[brazier,1,3],[brazier,-4,0],[ingots,0,-4],[anvil,4,-4],[ingots,4,2]],
    // 023 冷却庭
    [[paddle,1,-2],[copperVat,-1,-2],[aqueduct,0,1],[aqueduct,-1,1],[waterClock,1,-1],[ingots,-5,-1],[ingots,-3,-7],[paddle,-5,3],[scales,1,-6],[copperVat,2,3],[aqueduct,-4,-3]],
    // 024 铅锭库
    [[ingots,-2,-1],[ingots,-2,1],[ingots,-3,-1],[ingots,-3,0],[ingots,1,-1],[ingots,1,0],[ingots,-4,1],[ingots,-4,-3],[scales,-2,-3],[scales,1,1],[hearse,3,0],[mould,-3,6],[mould,1,-4],[press,4,-3],[hearse,-7,-3],[press,-7,2],[mould,5,2]],
    // 025 镀金砧
    [[anvil,-1,1],[press,1,1],[regalia,-2,0],[brazier,0,1],[ingots,-1,-3],[anvil,4,-2],[ingots,2,-5],[scales,4,0],[brazier,2,3],[scales,-2,-5],[brazier,-2,3]],
    // 026 王印模房
    [[mould,-2,0],[regalia,-2,-1],[press,-1,1],[scrolls,-1,-3],[anvil,1,-1],[mould,0,4],[ingots,2,2],[regalia,-4,-3],[scrolls,3,-3],[press,-4,2]],
    // 027 押运窄桥
    [[hearse,1,1],[standard,-2,1],[ingots,3,1],[beacon,1,-1],[ingots,3,5],[cleat,3,3]],
    // 028 送灯东门
    [[beacon,-1,1],[beacon,0,1],[beacon,-1,2],[beacon,1,2],[lampStairs,1,-1],[lampStairs,-2,-1],[oil,-1,-2],[cleat,1,-5],[cleat,-3,2]],
    // 029 放灯池
    [[font,-1,1],[font,0,1],[lampStairs,-2,0],[lampStairs,2,0],[lampStairs,-2,2],[lampStairs,2,2],[paddle,-2,-2],[aqueduct,1,-3],[oil,7,-1],[beacon,4,-1],[oil,-2,-4],[beacon,4,1],[oil,2,-4]],
    // 030 东井上沿
    [[windlass,-1,2],[cleat,0,-3],[beacon,-1,1],[waterClock,-1,-3],[oil,-5,-1],[paddle,-3,-6]],
    // 031 量水台
    [[waterClock,1,0],[scales,1,-2],[scrolls,0,1],[paddle,2,-2],[copperVat,-2,1],[waterClock,4,5],[cleat,-2,-3],[aqueduct,4,2]],
    // 032 倒影窗
    [[constellation,-1,1],[drape,0,1],[font,1,-1],[tapestry,-2,-1],[beacon,-4,0],[beacon,4,0],[font,0,4],[drape,4,-2]],
    // 033 灯芯地窖
    [[lampStairs,0,-2],[lampStairs,-1,-2],[oil,0,-4],[oil,-1,-3],[scales,1,0],[niche,-3,1],[beacon,1,5],[beacon,3,-3],[lampStairs,3,2],[oil,-3,-4]],
    // 034 断桥遗石
    [[collapse,-2,-1],[ruin,-2,1],[ruin,1,-2],[quarry,-2,-3],[windlass,1,1],[ingots,-5,0],[ingots,-1,3],[ruin,3,3],[quarry,3,-1]],
    // 035 西北凿光室
    [[quarry,-2,-1],[quarry,-4,-1],[quarry,-3,-4],[lampStairs,-1,-2],[lampStairs,-3,-3],[lectern,0,1],[beacon,2,1],[constellation,-4,3],[constellation,1,6],[beacon,-1,4],[lectern,-2,7],[constellation,3,0]],
    // 036 钉冠密室
    [[regalia,-1,1],[scepters,1,1],[mould,-2,0],[trophies,1,0],[press,0,-2],[regalia,5,-1],[ingots,-3,-3],[scepters,-3,4],[trophies,2,4],[mould,2,-4]],
    // 037 安魂歌席
    [[lyre,1,1],[lyre,1,-1],[lectern,4,0],[lectern,3,-1],[pipes,2,1],[pipes,2,-2],[pew,-1,1],[pew,-2,-2],[pew,-3,1],[pew,-4,-2],[drape,0,6],[drape,0,4],[pew,6,-3],[lyre,-5,1]],
    // 038 风箱壁道
    [[bellows,1,-1],[bellows,1,1],[windlass,-1,-2],[pipes,-1,1],[gantry,3,1],[pipes,1,-6],[ingots,-1,-4],[bellows,5,-2],[paddle,6,1]],
    // 039 骨笛长室
    [[pipes,-2,-2],[pipes,-2,0],[pipes,-5,-1],[pipes,-4,0],[pipes,3,-1],[pipes,2,0],[lyre,-3,-2],[bellows,-3,1],[lectern,1,-6],[lectern,3,-4],[kettle,0,-4],[pipes,6,0],[lectern,-7,-3],[pipes,-7,1],[lyre,5,-3]],
    // 040 葬仪看台
    [[tapestry,1,-3],[tapestry,-2,-3],[lectern,-2,-2],[pew,0,-2],[pew,1,-1],[pew,-2,-1],[pew,1,1],[pew,-2,1],[wine,-3,1],[scrolls,5,-1],[drape,0,6],[beacon,-5,-1],[drape,4,2],[scrolls,2,4],[pew,-5,1]],
    // 041 三重拱桥
    [[effigy,1,0],[effigy,3,0],[effigy,5,0],[standard,4,-1],[lyre,3,-2],[beacon,7,0],[beacon,8,-1],[standard,-3,0],[lyre,1,-2],[effigy,8,4]],
    // 042 丧冠祭坛
    [[mourning,-1,1],[drape,-3,1],[drape,1,0],[mask,1,1],[effigy,-2,4],[effigy,1,3],[brazier,-3,0],[brazier,2,0],[lectern,-2,-2],[lectern,1,-2],[beacon,-1,-7],[beacon,5,-3],[pew,-5,-2],[pew,5,2],[drape,1,7],[lectern,-5,3],[beacon,1,-7],[drape,-2,6]],
    // 043 唱名房
    [[lectern,-1,1],[lyre,1,1],[pew,-2,0],[pew,1,0],[tablets,-1,3],[tablets,1,3],[scrolls,1,-2],[niche,-5,-3],[niche,-2,-4],[pew,3,-4],[pew,3,-1],[tablets,-3,4]],
    // 044 封嗓堂
    [[pipes,-2,0],[gantry,-2,-2],[kettle,-1,1],[kettle,-1,-2],[lyre,1,-2],[drape,-3,-2],[drape,-3,1],[bellows,-4,0],[pipes,1,6],[pipes,4,2],[lectern,-4,6],[beacon,-1,-5],[lyre,-7,-1],[kettle,4,-4],[bellows,-2,4],[pipes,4,6],[gantry,-3,-5]],
    // 045 落灰阁
    [[lampStairs,0,-2],[oil,-1,-2],[tomb,1,0],[niche,-2,0],[scrolls,2,-3],[niche,-2,5],[oil,-5,-4],[lampStairs,-5,0],[scrolls,2,3],[oil,-2,-5],[lampStairs,-4,2]],
    // 046 金页夹室
    [[gildedBook,1,0],[scrolls,1,-1],[tapestry,3,0],[tapestry,3,-1],[lectern,-1,1],[drape,-1,-2],[pew,1,5],[scrolls,-5,-1],[lectern,-3,5],[scrolls,6,2],[tapestry,6,-2]],
    // 047 回声拱脚
    [[lyre,1,-2],[pipes,1,1],[constellation,-1,1],[beacon,-1,-2],[lyre,3,-2],[lyre,2,1],[kettle,0,-7],[scrolls,-5,-1],[pew,-4,-5],[lyre,5,2],[constellation,5,-5],[pew,-4,3],[pipes,3,-8]],
    // 048 祭鼓坪
    [[kettle,-1,1],[kettle,0,1],[kettle,0,3],[brazier,-2,0],[brazier,2,0],[pipes,-2,2],[beacon,1,-3],[kettle,-4,-5],[pew,-5,-1],[drape,0,-8],[brazier,-5,3]],
    // 049 折阶龛
    [[niche,1,1],[lectern,-3,0],[beacon,-2,3],[beacon,1,2],[drape,-2,-3],[drape,1,-2],[lampStairs,4,-1],[lampStairs,-6,-3],[oil,-6,1],[tablets,-5,-1],[niche,-3,5],[lampStairs,4,1]],
    // 050 铆钉井
    [[pin,1,-2],[gantry,-1,-2],[windlass,1,0],[ingots,-2,-1],[anvil,1,-3],[press,-6,1],[gantry,-2,3],[ingots,-3,-5],[gantry,1,3],[windlass,-5,-2]],
    // 051 主塔地桩
    [[pin,-1,1],[pin,0,1],[pin,-1,-2],[pin,1,-2],[effigy,-3,2],[effigy,1,2],[effigy,-2,-3],[effigy,1,-3],[gantry,-3,0],[gantry,3,0],[windlass,-3,-2],[windlass,3,-2],[ingots,-8,-1],[anvil,7,-1],[anvil,-5,-5],[anvil,5,-6],[effigy,5,3],[scales,-1,-6],[effigy,-6,3],[gantry,-9,-3]],
    // 052 铁箍地道
    [[paddle,1,1],[windlass,-2,0],[mill,1,-1],[gantry,-2,-2],[ingots,1,3],[paddle,-6,0],[cleat,1,-4],[mill,-3,3]],
    // 053 王骨涵洞
    [[canopy,-2,0],[tomb,-2,-2],[tomb,1,-1],[tomb,1,0],[oil,-1,1],[niche,-1,-2],[tablets,1,-6],[tablets,-5,2],[canopy,0,-4],[stele,-5,-3],[tomb,3,-3],[oil,3,1]],
    // 054 十字桩座
    [[pin,1,1],[pin,2,-2],[windlass,2,0],[standard,-2,-2],[beacon,-2,2],[anvil,0,-2],[gantry,-6,0],[pin,4,4],[ingots,-5,5]],
    // 055 西承台
    [[windlass,-2,0],[scrolls,-2,-1],[pin,-3,2],[gantry,-3,-2],[ingots,0,-2],[scales,4,2],[press,0,6],[windlass,5,-4],[windlass,1,2],[standard,-3,6],[press,3,-2],[cleat,1,-4]],
    // 056 灌铅室
    [[furnace,1,0],[copperVat,1,-1],[ingots,0,-2],[ingots,-2,-2],[press,-2,2],[brazier,2,-2],[anvil,2,2],[ingots,0,4],[scales,-4,0],[ingots,-2,4]],
    // 057 熄炉间
    [[furnace,0,-2],[furnace,-1,-2],[ingots,1,-3],[copperVat,-3,-3],[oil,1,0],[ruin,-2,0],[ingots,1,5],[copperVat,-4,4],[ruin,4,0],[ruin,3,7],[anvil,3,3],[copperVat,-1,2],[fallen,4,-4]],
    // 058 托梁堂
    [[gantry,1,-2],[pin,1,2],[pin,-3,-2],[windlass,-2,1],[scales,0,-2],[ingots,0,2],[pin,6,0],[gantry,0,-5],[windlass,-6,4],[cleat,-2,4],[anvil,-6,-4],[scales,4,3],[windlass,4,-4],[gantry,-6,0]],
    // 059 暗梁斜廊
    [[hearse,-2,-1],[beacon,-2,1],[cleat,0,-2],[gantry,1,1],[standard,4,-6],[ingots,6,-1],[cleat,3,-1],[hearse,-6,-1],[beacon,4,1],[cleat,-1,3]],
    // 060 引钎工场
    [[press,0,-2],[windlass,-2,-2],[anvil,1,-1],[standard,-2,-1],[standard,-2,1],[ingots,1,-3],[gantry,0,2],[standard,6,1],[anvil,6,-4],[brazier,-4,6],[press,4,5],[gantry,10,1],[standard,0,6],[windlass,4,-2],[trophies,-4,2],[anvil,6,6]],
    // 061 地钉库
    [[pin,-2,0],[ingots,-2,-2],[ingots,-3,-1],[mould,0,-2],[standard,1,1],[anvil,-3,-2],[ingots,-1,5],[pin,5,-2],[press,-5,3],[anvil,5,3],[ingots,2,-4],[mould,-5,-4]],
    // 062 陪葬车场
    [[hearse,1,0],[hearse,1,-1],[hearse,-3,0],[hearse,-2,-1],[charger,3,0],[charger,2,-1],[charger,-3,1],[charger,-3,-1],[standard,0,3],[standard,0,-3],[hearse,-3,-4],[charger,-3,6],[oil,3,-4],[standard,-7,-3],[trophies,-7,2],[standard,6,3],[trophies,6,-3]],
    // 063 断辕坡
    [[hearse,-1,-2],[fallen,0,-2],[paddle,-2,0],[ruin,1,0],[charger,1,-3],[standard,5,-1],[cleat,-1,3],[ruin,-2,-8],[splinter,0,-6],[fallen,1,-9]],
    // 064 缚舟门
    [[anchor,1,0],[windlass,1,1],[windlass,1,-2],[gantry,1,-1],[cleat,-2,-1],[beacon,-2,1],[gantry,0,7],[anchor,-2,-5],[cleat,-1,4],[anchor,2,-5],[cleat,3,3],[windlass,2,7]],
    // 065 玄武渠
    [[paddle,1,-2],[spillway,1,0],[spillway,2,-1],[beacon,-1,-2],[aqueduct,-1,1],[waterClock,-3,-2],[paddle,1,3],[oil,-4,3],[waterClock,7,-2],[paddle,3,-4],[aqueduct,4,3]],
    // 066 滴水堂
    [[font,-2,-1],[font,-2,1],[font,1,-1],[font,1,0],[aqueduct,-3,1],[aqueduct,-3,-2],[waterClock,-1,-2],[oil,1,3],[oil,1,-4],[beacon,-6,-1],[aqueduct,-4,3],[beacon,-3,-4]],
    // 067 殓衣槽
    [[loom,1,0],[loom,1,-2],[loom,3,0],[loom,3,-2],[aqueduct,-1,-2],[drape,-2,1],[copperVat,-3,0],[oil,1,4],[font,0,-5],[copperVat,5,2],[drape,-3,4],[font,4,-3]],
    // 068 东井中层
    [[beacon,2,-1],[beacon,-3,-1],[scales,1,1],[waterClock,-2,1],[windlass,-4,0],[cleat,-4,-6],[oil,5,1],[waterClock,-6,2],[windlass,4,-2],[cleat,-6,-2]],
    // 069 卷索踏板
    [[windlass,-2,0],[paddle,-2,-2],[cleat,-1,1],[gantry,0,-2],[windlass,-3,-2],[paddle,1,6],[cleat,3,1],[gantry,-1,4],[cleat,-6,0],[windlass,3,-3],[gantry,-5,-3]],
    // 070 逆流阶口
    [[font,1,-1],[paddle,1,1],[oars,0,1],[beacon,-2,-2],[waterClock,2,-2],[aqueduct,-6,2],[font,6,1],[cleat,-5,-1],[paddle,7,-1]],
    // 071 浸油瓮
    [[oil,-1,1],[oil,0,1],[oil,-1,-3],[oil,0,-2],[scales,-2,0],[niche,2,2],[beacon,-2,3],[lampStairs,0,3],[oil,3,-1],[lampStairs,-5,-1],[lampStairs,2,-6],[scales,2,6],[oil,-3,-5],[lampStairs,-3,5]],
    // 072 石闸背面
    [[gantry,1,1],[windlass,-2,1],[ingots,1,-1],[paddle,1,0],[anchor,-2,-3],[gantry,6,-1],[paddle,3,-4],[cleat,4,5],[paddle,-2,5],[windlass,5,2]],
    // 073 哭泉暗沟
    [[weeper,1,0],[stele,1,-1],[oil,0,1],[font,-1,-2],[mask,2,1],[aqueduct,-3,-2],[tablets,-4,5],[beacon,0,5],[stele,-3,2],[font,-2,7]],
    // 074 东渡阶口
    [[oars,-1,1],[oars,0,1],[oars,-1,-2],[oars,1,-2],[cleat,-3,2],[cleat,1,2],[beacon,1,0],[skiff,-3,0],[oil,6,-1],[skiff,-4,-3],[oars,3,-4],[cleat,4,3]],
    // 075 舟楫库
    [[skiff,0,-2],[oars,-1,-2],[windlass,2,-1],[wreck,-2,1],[wreck,-1,2],[anchor,2,1],[oars,1,-4],[oars,-2,-3],[skiff,-4,-1],[cleat,-4,3],[skiff,0,-7],[anchor,-4,-5]],
    // 076 招魂幡台
    [[drape,-1,1],[drape,0,1],[drape,-1,3],[drape,0,3],[lampStairs,-3,0],[lampStairs,1,0],[beacon,-2,-3],[beacon,1,-2],[loom,0,-3],[oil,3,2],[tablets,3,-1],[drape,-1,-6],[beacon,-3,4],[loom,3,-4],[loom,-3,-4]],
    // 077 锚链岸
    [[anchor,-1,-2],[gantry,0,-2],[cleat,-2,-4],[cleat,-2,0],[windlass,1,-4],[anchor,-1,2],[oil,1,3],[oars,0,-6]],
    // 078 冥河渡口
    [[cleat,1,0],[cleat,-2,0],[skiff,2,1],[oars,-3,1],[oil,1,2],[beacon,1,3],[beacon,-2,3],[anchor,3,-4],[skiff,3,-1],[windlass,3,3],[oars,-3,5]],
    // 079 送灵栈桥
    [[oars,-2,0],[cleat,1,-1],[skiff,1,0],[beacon,1,1],[cleat,-2,1],[beacon,-1,6],[skiff,-1,3],[cleat,1,4]],
    // 080 崩桩深坑
    [[collapse,-2,-2],[fallen,-1,1],[ruin,-2,0],[ruin,1,-1],[quarry,-1,-2],[quarry,-3,1],[ingots,2,-2],[gantry,1,1],[ruin,0,6],[quarry,-1,-5],[fallen,-6,-4],[collapse,-6,2],[gantry,-3,7],[ruin,3,3],[fallen,3,-5]],
    // 081 残碑河床
    [[stele,0,-2],[stele,-1,-4],[ruin,-1,-2],[ruin,-3,-3],[tablets,1,-1],[tablets,-3,-1],[quarry,1,-3],[fallen,3,4],[stele,4,0],[tablets,-5,0],[tablets,3,-5],[stele,-5,-5]],
    // 082 枯骨洪沟
    [[ossuary,1,0],[ossuary,1,-1],[tomb,2,-2],[tablets,0,2],[empty,-3,-1],[oil,-2,0],[stele,-3,1],[tomb,-1,7],[tomb,-1,-4],[ossuary,6,2],[ruin,-2,4],[ossuary,6,-4],[empty,5,-1],[tablets,1,5]],
    // 083 回砂池
    [[paddle,1,0],[copperVat,1,-1],[copperVat,3,-1],[quarry,0,-2],[font,2,2],[aqueduct,-1,1],[paddle,-1,6],[oil,2,-4],[scales,-2,-4],[aqueduct,5,2],[copperVat,5,-3]],
    // 084 磨骨碾
    [[mill,-2,-1],[mill,-2,0],[press,-4,-2],[scales,-4,1],[paddle,2,-2],[tablets,2,0],[mill,-1,7],[ossuary,-5,5],[oil,4,-1],[ossuary,-4,9],[mill,-6,2]],
    // 085 空椁地穴
    [[empty,-1,1],[empty,0,1],[tomb,-2,-3],[tomb,1,-2],[beacon,-3,2],[beacon,1,2],[canopy,0,3],[ruin,-3,0],[ruin,3,0],[tablets,4,-5],[oil,-5,-2],[canopy,-1,8],[stele,4,5],[stele,-5,5],[lampStairs,1,9]],
    // 086 杖头龛
    [[scepters,-2,-2],[scepters,-2,0],[regalia,-1,-2],[regalia,-1,1],[niche,1,1],[beacon,1,-2],[scrolls,-3,-2],[scepters,-1,-7],[oil,-5,3],[scepters,-6,-4],[mask,2,-6]],
    // 087 碎玉泉
    [[quarry,-1,1],[aqueduct,0,1],[quarry,1,0],[quarry,-3,0],[font,-2,-3],[beacon,1,-2],[ruin,-1,3],[quarry,6,-1],[aqueduct,4,3],[aqueduct,-1,-7],[quarry,5,-4],[font,7,3],[quarry,-4,3],[beacon,1,4],[lampStairs,-3,-4]],
    // 088 陶灯窟
    [[lampStairs,-2,-1],[lampStairs,-2,1],[lampStairs,-3,-1],[lampStairs,-3,0],[lampStairs,1,-1],[lampStairs,1,0],[lampStairs,2,-1],[lampStairs,2,1],[oil,-1,1],[oil,-1,-2],[niche,1,-7],[beacon,-4,-5],[lectern,1,-4],[niche,-5,3],[beacon,0,3],[lectern,-1,-5],[oil,4,-5],[brazier,-5,-3],[beacon,2,-9],[beacon,-1,-9],[oil,4,3]],
    // 089 埋灯场
    [[buried,-2,-1],[buried,-2,0],[buried,-1,2],[buried,1,-2],[lampStairs,-3,-2],[ruin,-1,-2],[stele,1,0],[quarry,-4,1],[beacon,0,-6],[oil,3,4],[oil,6,-1],[beacon,-6,-6],[buried,-1,-4],[ruin,4,-4],[buried,-6,4],[fallen,7,-4],[lampStairs,-6,-3],[oil,-3,4],[buried,7,0]],
    // 090 墓志孤岛
    [[epitaph,-1,1],[lectern,0,1],[scrolls,2,0],[scrolls,-2,0],[beacon,-2,2],[beacon,1,3],[tablets,-2,-2],[stele,2,-5],[stele,5,-1],[lampStairs,5,3]],
    // 091 铜篆碑林
    [[tablets,0,-2],[tablets,-1,-2],[tablets,0,1],[tablets,-2,1],[tablets,2,-2],[tablets,-3,-2],[tablets,2,1],[tablets,-4,1],[stele,2,-1],[stele,-2,-1],[stele,1,0],[stele,-2,0],[stele,1,-4],[stele,-2,-4],[tablets,0,-4],[tablets,-1,-4],[stele,-1,6],[tablets,5,0],[stele,5,-4],[tablets,1,4],[stele,2,8],[tablets,4,3],[tablets,-5,-4],[stele,-5,2]],
    // 092 御玺底座
    [[greatSeal,0,-2],[mould,-1,-2],[regalia,-3,-1],[press,1,-3],[stele,1,0],[lectern,-2,0],[tablets,1,1],[regalia,6,0],[scrolls,-1,5],[scales,-5,-5],[mould,4,4],[press,5,-5],[lectern,8,2],[scrolls,8,-2],[scales,3,-2]],
    // 093 银泥沼床
    [[copperVat,1,1],[copperVat,1,-1],[copperVat,0,1],[copperVat,0,-2],[paddle,4,0],[ingots,3,-1],[quarry,2,1],[waterClock,-2,1],[mill,-2,-2],[ingots,-1,-7],[oil,-1,5],[scales,-7,-1],[paddle,-6,4],[ingots,-5,-5],[mill,4,4],[quarry,3,-5],[waterClock,-3,-9],[copperVat,0,-9]],
    // 094 沉棺最下层
    [[bound,-1,1],[bound,0,1],[bound,-1,-3],[bound,0,-3],[bound,-1,3],[bound,0,3],[hearse,1,3],[tomb,-2,3],[gantry,-4,0],[gantry,2,0],[stele,-2,-3],[empty,1,-3],[canopy,-1,5],[ruin,2,2],[empty,5,-3],[tomb,-6,-4],[tablets,0,-8],[oil,5,1],[hearse,-3,-9],[stele,-6,4],[gantry,4,6],[stele,4,-6],[effigy,1,-11],[gantry,-4,-6],[stele,-4,6]],
    // 095 伏河桥
    [[beacon,-2,1],[beacon,1,0],[stele,-2,3],[skiff,1,2],[cleat,1,-2],[cleat,-2,-3],[oars,4,1],[beacon,3,3],[cleat,1,-4]],
    // 096 井底西台
    [[windlass,0,-2],[paddle,-1,-2],[cleat,-3,-1],[cleat,1,-1],[waterClock,-2,-4],[oil,0,2],[gantry,2,-6],[oars,-2,4],[windlass,-3,-7],[cleat,-4,0]],
    // 097 井底北岸
    [[oars,1,0],[oars,1,-1],[stele,0,1],[paddle,-1,-2],[skiff,2,-3],[tablets,-2,-1],[waterClock,3,0],[oars,-1,6],[beacon,-4,3],[skiff,5,3],[oars,6,-3],[beacon,-4,-3],[stele,1,7]],
    // 098 沉灯井底
    [[beacon,-1,-2],[beacon,0,-2],[wreck,2,-1],[lampStairs,2,-3],[skiff,3,4],[oars,7,0],[oil,4,1],[tablets,6,-4],[beacon,8,4],[wreck,9,-4]],
    // 099 铜鱼泄口
    [[spillway,-1,1],[spillway,0,1],[spillway,0,-2],[paddle,-2,0],[waterClock,2,0],[gantry,2,-2],[aqueduct,-4,-4],[oil,-5,-1],[waterClock,0,5],[aqueduct,-2,6]],
    // 100 流骨沙洲
    [[wreck,1,-2],[empty,-1,-2],[quarry,3,1],[fallen,1,-1],[ruin,-2,-1],[oil,-2,-3],[fallen,1,1],[tablets,-3,4],[ossuary,3,-6],[wreck,-4,1],[wreck,-1,7],[ossuary,3,4],[ruin,-3,-6]],
    // 101 翻舟石滩
    [[wreck,1,1],[wreck,1,-1],[wreck,3,-1],[oars,0,1],[skiff,0,-2],[beacon,-2,1],[ruin,-4,-2],[wreck,-2,-6],[oars,4,-6],[cleat,0,4],[wreck,8,-1],[skiff,4,4],[anchor,-4,3],[ruin,1,-5],[oars,9,1]],
    // 102 破橹厅
    [[splinter,-2,-1],[splinter,-2,1],[wreck,-1,-2],[standard,-1,1],[cleat,1,-2],[skiff,2,1],[oars,2,-1],[oars,-1,6],[splinter,-5,-4],[wreck,-5,4],[ruin,0,3],[splinter,4,-3],[anchor,5,3],[oars,-6,1],[wreck,1,7]],
    // 103 暗渡灯塔
    [[tower,0,-2],[tower,-2,-2],[tower,0,1],[tower,-1,1],[brazier,1,-1],[brazier,-2,-1],[lampStairs,1,-3],[lampStairs,-2,-3],[beacon,-1,-5],[beacon,-7,1],[beacon,-4,1],[beacon,3,3],[oil,-4,-1],[beacon,-5,-5],[brazier,-3,3],[lampStairs,2,-5]],
    // 104 拖舟暗道
    [[oars,-1,-2],[windlass,1,-2],[wreck,1,-1],[anchor,-2,-1],[cleat,-2,-3],[cleat,1,-3],[cleat,-2,-5],[cleat,1,-5],[oars,-1,4],[windlass,-6,1],[windlass,-6,-5],[cleat,1,7],[oars,2,1]],
    // 105 绞缆船坞
    [[windlass,1,0],[gantry,1,-1],[oars,0,2],[wreck,0,-2],[anchor,3,1],[skiff,3,-1],[cleat,-2,-2],[cleat,-3,1],[gantry,-1,-5],[skiff,3,-5],[windlass,-3,5],[anchor,-6,-4],[anchor,-6,2],[gantry,5,3],[cleat,5,-3]],
    // 106 地底宝冠库
    [[regalia,-1,1],[regalia,0,1],[effigy,-3,2],[effigy,1,2],[scepters,-3,0],[scepters,1,0],[drape,-2,-3],[drape,1,-2],[mask,-1,-4],[regalia,5,-1],[lampStairs,-6,-3],[effigy,1,7],[regalia,3,-5],[scepters,5,3],[drape,-1,5],[lampStairs,-6,1]],
    // 107 石衣密道
    [[drape,1,-1],[drape,1,0],[drape,-3,-1],[drape,-2,0],[tablets,0,2],[stele,2,-2],[loom,-2,2],[niche,-5,-1],[drape,-1,-3],[lampStairs,7,1],[tablets,7,-3],[drape,5,-1],[loom,-3,4]],
    // 108 王名禁室
    [[tablets,1,-2],[tablets,-1,-2],[tablets,1,-1],[tablets,-2,-1],[lectern,1,-3],[lectern,-2,-3],[drape,-1,1],[scrolls,0,1],[stele,-1,-4],[gantry,0,-5],[scrolls,5,2],[stele,5,-2],[tablets,-1,7],[lectern,-4,3],[stele,3,4],[scrolls,4,-5]],
    // 109 掩面王座
    [[throne,0,1],[effigy,-1,1],[effigy,1,1],[mask,0,-2],[drape,-2,2],[drape,1,3],[regalia,-2,0],[regalia,2,0],[effigy,-6,-4],[lampStairs,6,-4],[brazier,-6,0],[lampStairs,-1,-7],[effigy,5,3],[scepters,2,-4],[effigy,-6,4],[regalia,-3,-3],[mask,4,-2],[lampStairs,0,-8]],
    // 110 黑水下廊
    [[aqueduct,2,0],[stele,-2,2],[beacon,-2,-1],[spillway,1,-3],[tablets,-2,-3],[aqueduct,-2,4],[aqueduct,1,7],[spillway,-2,-7],[lampStairs,1,3],[beacon,5,-3],[stele,5,1],[aqueduct,1,-9],[beacon,-2,9],[stele,1,9]],
    // 111 空王墓
    [[mausoleum,-1,1],[effigy,-2,1],[effigy,0,1],[stele,-2,3],[stele,1,3],[canopy,-3,0],[canopy,3,0],[beacon,-2,-3],[beacon,1,-2],[regalia,0,-3],[lampStairs,-3,2],[lampStairs,1,2],[empty,-7,-3],[tablets,6,-5],[drape,-7,1],[effigy,-1,-8],[lampStairs,6,3],[canopy,2,-5],[stele,-5,-6],[lampStairs,2,-9],[tablets,5,-2],[lampStairs,-3,-9],[effigy,3,4]]
  ]
  // Transverse sections use surveyed half-grid coordinates. The first flag
  // selects an east-west aisle. Odd pier rows clear the existing groin piers.
  const sections={
    18:[false,13.5],20:[true,-12.5,-8.5],27:[true,-4.5,-.5],
    38:[true,-32.5,-26.5],41:[true,-6.5,-2.5,1.5],47:[true,-14.5,-10.5],
    49:[false,35.5],52:[false,3.5,7.5],54:[true,-2.5,1.5],58:[true,-32.5,-26.5],
    59:[true,-20.5,-14.5],65:[true,11.5,17.5],69:[true,21.5,25.5],
    72:[false,-6.5,-2.5],74:[false,-16.5],95:[false,-2.5,3.5],
    104:[false,-22.5,-16.5],110:[false,-6.5,-2.5,3.5,7.5]
  }
  function crossSection(room){
    const [east,...centres]=sections[room.id]
    const bridge=[27,41,95].includes(room.id)
    const beam=['hoist','root'].includes(room.kind)||[38,69,72,104].includes(room.id)
    const height=room.kind==='silt'?7.81:beam?8.92:9.89
    const yaw=east?q:0
    for(const centre of centres){
      const offset=centre-(east?room.i:room.j)
      const x=room.x+(east?offset*7.6:0),z=room.z-(east?0:offset*7.6)
      const p=front(put,x,room.h,z,yaw)
      for(const s of sides){
        const u=s*3.8
        const foot=layout.block(x+(east?0:u),z+(east?u:0),.674,.674,height)
        Object.assign(foot,{layer:room.h,span:true})
        p(kit.abacus,m.edge,u,0,0,.671,.97,.669,ash)
        p(kit.clusteredPier,beam?m.plain:m.edge,u,.91,0,.448,height-.91,.427,beam?wood:ash)
        for(const y of [.73,3.86,height-.36])p(kit.abacus,metal,u,y,0,.589,.28,.523,gold)
        p(kit.pinnacle,metal,u,height-.1,0,.579,1.189,.54,brass)
        for(const f of sides){
          p(kit.garnet,m.glow,u,1.783,f*.51,.163,1.052,.153,beam?amber:mint)
          p(kit.crownMark,metal,u,2.841,f*.534,.386,.61,.12,brass,f<0?PI:0)
        }
        if(beam){
          p(cube,m.plain,u*.691,height-1.12,0,.296,3.512,.372,wood,0,0,-s*.74)
          p(kit.ratchet,metal,u*.77,height-.513,.462,1.868,1.868,1.428,gold)
          for(let i=0;i<4;i++)p(link,metal,s*2.019,height-.344-i*.493,0,1,1,1,brass,i%2?q:.151)
        }else{
          p(kit.archivolt,m.edge,0,0,.354*s,3.568,height,.726,ash,s<0?PI:0)
          p(kit.giltRib,metal,0,0,.398*s,3.58,height,.097,gold,s<0?PI:0)
        }
      }
      if(beam){
        p(cube,m.plain,0,height-.294,0,8.49,.651,.832,wood)
        p(cube,metal,0,height-.627,0,8.39,.085,.9,gold)
      }else{
        p(drum,metal,0,height-.242,0,.167,.76,.167,brass)
        for(const s of sides)p(kit.star,metal,0,height-.056,.428*s,.578,.613,.461,gold)
      }
      p(kit.lampBell,metal,0,height-1.217,0,2.477,2.287,2.477,gold)
      p(kit.wineDrop,m.glow,0,height-2.567,0,.427,1.467,.382,beam?amber:mint)
      lanterns.push(V(x,room.h+height-2.381,z))
    }
    if(!bridge)return
    for(const t of room.cells){
      if(t.step||(east?t.j!==room.j:t.i!==room.i))continue
      for(const s of sides){
        const p=front(put,t.x,t.h,t.z,yaw)
        p(plane,m.tide,2.568*s,.015,0,1.528,7.6,1,teal,0,-q)
        for(const edge of [1.81,3.315])p(cube,metal,edge*s,.037,0,.112,.061,7.601,gold)
        for(let i=-3;i<=3;i++)p(cube,m.edge,2.56*s,.059,i*1.086,1.473,.052,.16,ash)
      }
    }
  }
  for(const [id,models] of goods.entries()){
    const room=layout.zones.get(id)
    if(sections[id])crossSection(room)
    for(const [n,[model,i,j]] of models.entries()){
      const a=i+.5,b=j+.5
      const x=room.x+7.6*a,z=room.z-7.6*b
      const yaw=Math.abs(a)>Math.abs(b)?-Math.sign(a)*q:b>0?0:PI
      // The two ranks of the cortege face inwards, bridles over the aisle.
      const turn=model===charger?(Math.abs(a)>Math.abs(b)?(b>0?-q:q):a<0?0:PI):yaw
      const emit=front(put,x,room.h,z,turn)
      const [w,d,h]=model((g,m,u,v,k,W,H,D,c,r,rx,rz)=>
        emit(g,m,u,v,k,W,H,D,c,r,rx,rz,Math.max(W,H,D)<.52?26:Math.max(W,H,D)>2.4?71:44),id)
      if(n<4||model===tower||model===brazier){
        const v=d+.47
        lanterns.push(V(x+v*sin(yaw),room.h+2.07,z+v*cos(yaw)))
        if(model===brazier||model===lampStairs||model===furnace||model===tower)
          lanterns.push(V(x,room.h+(model===tower?5:3),z))
      }
      Object.assign(layout.block(x,z,w,d,h),{layer:room.h,angle:turn,model:model.name})
    }
  }
}
