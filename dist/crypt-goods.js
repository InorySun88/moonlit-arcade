import {Color,Shape,ExtrudeGeometry,TorusGeometry} from './vendor/three.js'
import {PI,cos,sin,tube,grid,rings} from './geometry.js'
import {front} from './outer-gate.js'

const gold=0xffd48a,brass=0xc18b52,patina=0x528b87,ash=0xb9c4ce,bone=0xe7ddcb
const basalt=0x444860,onyx=0x232537,teal=0x104954,wood=0x683d36,velvet=0x61213c
const mint=new Color(.25,2.42,1.58),ice=new Color(.37,1.14,2.33)
const sides=[-1,1],q=PI/2

export function furnishCrypt({layout,put,kit,m,cube,drum,disc}){
  const metal=m.bronze
  function dais(p,w,d){
    p(kit.plinth,m.edge,0,0,0,w,.36,d,basalt)
    p(kit.plinth,metal,0,.34,0,w*.97,.075,d*.97,brass)
    p(kit.plinth,m.edge,0,.41,0,w*.92,.18,d*.92,ash)
  }
  function vial(p,x,y,z,k,tint){
    p(kit.urn,metal,x,y,z,k,k,k,tint)
    p(kit.lampBell,metal,x,y+.69*k,z,.57*k,.37*k,.57*k,gold,0,PI)
    p(kit.garnet,m.glow,x,y+.635*k,z,.072*k,.222*k,.062*k,mint)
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
  function regalia(p){
    dais(p,2.13,1.106)
    p(kit.plinth,m.edge,0,.57,0,1.836,.878,.863,onyx)
    p(kit.plinth,metal,0,1.432,0,1.945,.115,.971,brass)
    p(kit.plinth,m.plain,0,1.542,0,1.833,.181,.832,velvet)
    p(kit.dialRim,metal,0,1.819,0,.65,.65,3,gold,0,q)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      p(kit.crownMark,metal,.589*sin(a),1.796,.589*cos(a),.292,i%2?.639:.993,.135,brass,a,-.128)
      p(kit.garnet,m.glow,.647*sin(a),1.889,.647*cos(a),.077,.262,.097,mint,a)
    }
    for(const s of sides)vial(p,1.397*s,1.71,0,1.31,brass)
    return [2.13,1.106,2.84]
  }
  function effigy(p){
    dais(p,1.73,1.64)
    p(kit.plinth,m.edge,0,.59,0,1.36,1.72,1.274,basalt)
    p(kit.plinth,metal,0,2.298,0,1.423,.18,1.334,brass)
    mantle(p,0,.792,1.362,.588,1.329)
    p(kit.cuirass,m.edge,0,2.454,0,.537,.423,.511,ash)
    p(kit.gorget,metal,0,4.454,0,.482,.49,.469,brass)
    p(kit.helm,m.edge,0,4.786,0,.548,.937,.587,basalt)
    p(kit.visorLip,metal,0,4.817,0,.631,1.075,.683,brass)
    p(kit.visorSlit,m.glow,0,5.14,.099,.568,1.284,.658,mint)
    for(const s of sides){
      p(kit.pauldron,m.edge,1.383*s,3.714,0,.551,.525,.63,basalt)
      p(s>0?kit.pinion:kit.leftPinion,metal,.555*s,5.183,-.241,.893,1.956,.83,brass)
    }
    return [2.14,1.64,7.16]
  }
  function trophies(p){
    dais(p,2.11,1.156)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*1.66,.58,0,.234,3.44,.289,basalt)
      p(kit.pinnacle,metal,s*1.66,4,0,.297,.93,.29,brass)
      p(kit.brokenBlade,metal,s*1.551,.687,.219,1.982,4.34,.273,ash,0,0,s*.616)
      p(kit.bladeTip,metal,s*1.551,.687,.219,1.982,4.34,.273,ash,0,0,s*.616)
    }
    p(cube,m.plain,0,2.81,0,3.91,.68,.344,wood)
    mantle(p,0,1.28,.377,1.39,2.653)
    return [2.11,1.156,4.93]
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
  function drape(p){
    dais(p,2.277,.863)
    for(const s of sides){
      p(kit.clusteredPier,metal,1.916*s,.58,0,.166,5.662,.176,brass)
      p(kit.pinnacle,metal,1.916*s,6.192,0,.266,1.02,.274,gold)
    }
    p(cube,metal,0,5.887,0,4.396,.123,.146,brass)
    p(velvetFall,m.cloth,0,1.126,0,1,1,1,velvet)
    p(kit.crownMark,metal,0,3.511,.237,1.023,1.452,.157,gold)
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
  function furnace(p){
    dais(p,2.294,2.21)
    p(kit.plinth,m.edge,0,.577,0,2.127,4.476,2.005,basalt)
    p(kit.ogive,m.plain,0,.589,2.04,1.139,3.481,.058,onyx)
    p(kit.archivolt,metal,0,.592,2.185,1.132,3.482,.411,brass)
    for(let i=-3;i<=3;i++)p(cube,metal,.282*i,1.699,2.119,.058,2.209,.108,patina)
    p(kit.pinnacle,m.edge,0,4.941,0,2.049,5.346,2.049,ash)
    p(kit.clusteredPier,m.edge,0,6.412,0,.93,4.847,.93,basalt)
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
      p(drum,m.edge,x,1.318+h/2,0,.189,h,.189,bone)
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
  function pin(p){
    dais(p,2.181,2.181)
    p(kit.clusteredPier,m.edge,0,.574,0,1.382,9.813,1.382,onyx)
    p(kit.pinnacle,metal,0,10.38,0,1.692,4.992,1.692,brass)
    for(const y of [.564,1.761,8.816,9.945]){
      p(kit.abacus,m.edge,0,y,0,2.029,.711,2.029,ash)
      p(kit.abacus,metal,0,y+.588,0,2.138,.183,2.138,brass)
    }
    for(let i=0;i<4;i++){
      const a=i*q
      p(kit.garnet,m.glow,1.177*sin(a),2.692,1.177*cos(a),.285,5.883,.689,mint,a)
      p(kit.giltRib,metal,1.465*sin(a),2.453,1.465*cos(a),1.051,6.333,.137,brass,a)
    }
    return [2.181,2.181,15.41]
  }
  const steed=rings([[0,.98,1.31,-.42],[1,.713,1.171,-.393],[2.21,.557,.848,-.623],
    [2.778,.55,.91,-.498],[3.264,.654,.966,-.383],[3.883,.612,.743,-.597],[4.09,.032,.053,-.63]],16,23)
  const muzzle=rings([[-1.29,.117,.129],[-1.19,.422,.512],[-.776,.42,.524],[-.187,.375,.557],[.681,.63,.698],[1,.513,.613]],14,17)
  function charger(p){
    dais(p,1.588,2.138)
    p(steed,m.edge,0,.57,0,1,1,1,basalt)
    p(muzzle,m.edge,0,3.728,.458,1,1,1,basalt,0,-1.039)
    p(kit.dialRim,metal,0,3.304,1.167,.443,.585,2.386,brass,0,.531)
    for(const s of sides){
      p(kit.garnet,m.edge,s*.367,4.208,-.688,.219,1.155,.29,basalt,0,0,-.197*s)
      p(kit.garnet,m.glow,s*.541,3.996,.102,.091,.254,.186,mint,s*q,0,-.42)
      p(kit.link,metal,s*.454,3.019,1.295,.567,.51,.677,brass,q)
      p(cube,metal,s*.537,3.178,.235,.065,.122,2.144,brass,0,.197)
    }
    return [1.588,2.138,5.45]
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
  const keel=tube([[0,.447,-2.434],[0,1.31,-1.11],[0,1.526,0],[0,1.31,1.11],[0,.447,2.434]],.062,5,12)
  function wreck(p){
    p(keel,metal,0,0,0,1,1,1,brass)
    p(hull,m.edge,0,0,0,1,1,1,wood)
    for(const z of [-1.53,-.73,0,.73,1.53]){
      const b=1-(z/2.474)**2
      p(hullRib,metal,0,.47-.32*b,z,1.36*b,1.37*b,1.41,brass)
    }
    p(cube,m.plain,0,.204,0,2.22,.423,3.016,onyx)
    return [1.426,2.482,1.61]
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
  const goods={
    8:[drape,drape,beacon],9:[niche,hearse,niche,tomb,tomb],10:[trophies,niche,trophies],
    11:[tomb,beacon,tomb],12:[effigy,tomb,drape],13:[niche,niche,scales],14:[regalia,scrolls,niche],
    15:[trophies,effigy,trophies,beacon],16:[drape,tomb,drape],17:[effigy,effigy,effigy,trophies],
    18:[niche,trophies],19:[charger,charger,hearse,charger,hearse],
    20:[windlass,scales,windlass],21:[windlass,hearse],22:[press,ingots,windlass],23:[paddle,aqueduct,ingots],
    24:[ingots,ingots,scales,ingots,hearse],25:[press,regalia],26:[regalia,press,scrolls],27:[hearse,beacon],
    28:[beacon,beacon],29:[aqueduct,beacon,beacon,paddle],30:[windlass,beacon],31:[scales,paddle,scrolls],
    32:[drape,beacon],33:[beacon,scales,niche],34:[quarry,windlass,ingots],
    35:[quarry,beacon],36:[regalia,trophies,press],37:[lyre,pipes,drape,lyre],38:[windlass,pipes,pipes],
    39:[pipes,pipes,lyre,pipes],40:[drape,scrolls,beacon,beacon],41:[effigy,effigy],42:[regalia,drape,beacon,beacon,effigy],
    43:[scrolls,lyre,niche],44:[pipes,drape,pipes,kettle,lyre],45:[niche,beacon,tomb],46:[scrolls,drape,scrolls],
    47:[lyre,beacon,pipes],48:[kettle,kettle,kettle,beacon],
    49:[niche,beacon,drape],50:[pin,windlass,ingots],51:[pin,pin,pin,pin,effigy,effigy],52:[paddle,windlass],
    53:[tomb,niche,tomb],54:[pin,pin,windlass,beacon],55:[windlass,pin,scrolls],56:[furnace,ingots,press],
    57:[furnace,ingots,furnace],58:[pin,pin,windlass,scales],59:[hearse,beacon],60:[press,windlass,ingots],
    61:[pin,ingots,ingots],62:[hearse,charger,hearse,hearse,charger],63:[hearse,paddle],64:[windlass,beacon,windlass],
    65:[paddle,aqueduct,beacon],66:[aqueduct,aqueduct],67:[drape,aqueduct,drape],68:[beacon,scales],
    69:[windlass,paddle,windlass],70:[paddle,beacon],71:[niche,scales,niche,beacon],72:[windlass,ingots],
    73:[aqueduct,stele],74:[oars,beacon],75:[oars,oars,windlass,wreck],76:[drape,drape,beacon],
    80:[quarry,ingots,quarry],81:[stele,quarry,stele],82:[tomb,stele,empty,tomb],83:[paddle,aqueduct,quarry],
    84:[paddle,press,scales],85:[empty,tomb,empty,beacon],86:[niche,regalia,beacon],87:[aqueduct,quarry,quarry,beacon],
    88:[beacon,niche,beacon],89:[quarry,beacon,stele,beacon],90:[stele,scrolls,beacon],91:[stele,stele,stele,stele,stele],
    92:[regalia,press,stele],93:[quarry,paddle,ingots],94:[empty,hearse,tomb,tomb,stele,empty],95:[beacon,stele],
    96:[paddle,windlass],97:[stele,oars,paddle],98:[beacon,beacon,wreck],99:[spillway,paddle,spillway],100:[empty,quarry,wreck],
    101:[wreck,oars,wreck,beacon],102:[oars,wreck,oars],103:[beacon,beacon,beacon,beacon],104:[oars,windlass,wreck],
    105:[windlass,windlass,oars,wreck],106:[regalia,effigy,regalia,drape],107:[drape,stele,niche],108:[stele,scrolls,drape,scrolls],
    109:[throne,effigy,effigy,drape,drape],110:[aqueduct,beacon,stele],111:[empty,stele,beacon,beacon,effigy,effigy]
  }
  for(const [id,models] of Object.entries(goods)){
    const room=layout.zones.get(+id)
    const trigger=layout.survey.devices.find(g=>g.id===room.id)?.trigger
    const bays=new Set(room.cells.filter(t=>!t.step&&t!==trigger).map(t=>t.i+256*t.j))
    const corners=[]
    // A four-bay junction leaves 3.8 m to each lane. Even/even junctions carry the vault.
    for(const t of room.cells){
      if(t.step||!(t.i%2||t.j%2)||![0,1,256,257].every(d=>bays.has(t.i+256*t.j+d)))continue
      const a=t.i+.5-room.i,b=t.j+.5-room.j
      if(Math.abs(a)+Math.abs(b)===1)continue
      if(room.id===35&&b<0&&a>0)continue
      const yaw=Math.abs(a)>Math.abs(b)?-Math.sign(a)*q:b>0?0:PI
      corners.push({x:t.x+3.8,z:t.z-3.8,a,b,yaw})
    }
    const used=[],dir=layout.survey.views?.[id]?.[0]??0
    for(const model of models){
      if(!corners.length)break
      const score=({a,b})=>used.length?
        Math.min(3.5,...used.map(c=>Math.hypot(a-c.a,b-c.b)))-.137*Math.hypot(a,b):
        -Math.hypot(a-2.2*sin(dir),b-2.2*cos(dir))
      const best=corners.reduce((c,t)=>score(t)>score(c)?t:c)
      corners.splice(corners.indexOf(best),1)
      used.push(best)
      const {x,z,yaw}=best,emit=front(put,x,room.h,z,yaw)
      const [w,d,h]=model((g,m,u,v,k,W,H,D,c,r,rx,rz)=>
        emit(g,m,u,v,k,W,H,D,c,r,rx,rz,Math.max(W,H,D)<.52?26:Math.max(W,H,D)>3?78:49))
      Object.assign(layout.block(x,z,w,d,h),{layer:room.h,angle:yaw})
    }
  }
}
