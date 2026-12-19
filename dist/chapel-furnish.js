import {Color} from './vendor/three.js'
import {PI,tau,sin,cos,V,grid,tube} from './geometry.js'
import {front} from './outer-gate.js'

const ivory=0xe0d7cb,silver=0xd2dbed,slate=0x505671,iron=0x292739,gold=0xffda88,brass=0xc99150
const copper=0xb26541,verdigris=0x468783,ebony=0x42212a,oak=0x8b5036,wine=0x9c113a
const ice=new Color(.29,1.21,2.18),ember=new Color(2.16,.069,.076),wick=new Color(4.8,1.65,.28)
const sides=[-1,1],q=PI/2

export function furnishHalls(parts,arrange){
  const {layout,put,m,kit,drum,cube,disc,flame,lanterns,roses}=parts
  const metal=m.bronze
  function foot(p,w,d){
    p(kit.plinth,m.edge,0,0,0,w,.23,d,slate)
    p(kit.plinth,metal,0,.23,0,w*.95,.052,d*.95,brass)
  }
  function taper(p,x,y,z,h){
    p(drum,metal,x,y+.04,z,.147,.087,.147,brass)
    p(drum,m.plain,x,y+.08+h*.5,z,.086,h,.086,ivory)
    p(flame,m.flame,x,y+.178+h,z,.044,.119,.044,wick)
  }
  // The monastery lights each branch independently, from the trunk outwards.
  const branch=tube([[0,0,0],[.38,.28,0],[1.17,.26,0],[1.41,.56,0],[1.41,1,0]],.058)
  function candelabrum(p){
    p(kit.abacus,metal,0,.53,0,.73,.53,.73,brass,0,PI)
    p(kit.cornerShaft,metal,0,.46,0,.206,3.36,.206,brass)
    for(let i=0;i<6;i++){
      const a=i*tau/6
      p(branch,metal,0,1.52,0,1,1,1,gold,a)
      const x=1.41*cos(a),z=-1.41*sin(a)
      p(kit.garnet,m.glow,x*.85,1.38,z*.85,.113,.39,.11,ember,a)
      taper(p,x,2.52,z,.38+.16*(i%2))
    }
    p(kit.abacus,metal,0,3.76,0,.35,.27,.35,gold)
    taper(p,0,4.03,0,.71)
    p.light(3.09)
    return [.82,.82,5.03]
  }
  function spring(p){
    foot(p,2.31,2.31)
    p(kit.basin,m.edge,0,.27,0,1.9,1.42,1.9,ivory)
    p(kit.basin,metal,0,1.29,0,1.11,1.98,1.11,verdigris)
    for(const [y,w] of [[1.46,1.995],[2.954,1.164]])p(disc,m.tide,0,y,0,w,w,1,0x64ceef,0,-q)
    p(kit.pinnacle,metal,0,2.94,0,.42,1.74,.42,brass)
    p(kit.garnet,m.glow,0,4.41,0,.16,.48,.16,ice)
    for(let i=0;i<8;i++){
      const a=i*tau/8,x=sin(a),z=cos(a)
      p(kit.urn,metal,x*1.22,3.006,z*1.22,.84,.88,.84,brass,a,1.94)
      p(drum,m.tide,x*1.696,2.12,z*1.696,.068,1.39,.068,ice)
      p(kit.dialRim,m.glow,x*1.696,1.473,z*1.696,.205,.205,.2,ice,a,-q)
    }
    return [2.31,2.31,4.88]
  }
  function font(p){
    foot(p,1.93,1.93)
    p(kit.basin,m.edge,0,.28,0,1.36,1.44,1.36,ivory)
    p(disc,m.tide,0,1.49,0,1.435,1.435,1,ice,0,-q)
    p(kit.dialRim,metal,0,1.585,0,1.571,1.571,.65,gold,0,-q)
    for(const s of sides)for(const t of sides){
      p(kit.clusteredPier,metal,1.59*s,.28,1.59*t,.152,3.91,.152,brass)
      p(kit.pinnacle,metal,1.59*s,4.07,1.59*t,.302,1.44,.302,gold)
    }
    for(let i=0;i<4;i++){
      const a=i*q
      p(kit.archivolt,metal,1.59*sin(a),3.29,1.59*cos(a),1.584,1.99,.24,brass,a)
      p(kit.tracery,metal,1.59*sin(a),3.39,1.59*cos(a),1.566,1.84,.052,gold,a)
    }
    return [1.93,1.93,5.51]
  }
  // The axle passes through both piers and the twin iron rims.
  function wheel(p){
    foot(p,2.18,1.18)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,0,.28,s*.9,.36,2.32,.25,slate)
      p(kit.dialRim,metal,0,2.36,s*.45,1.91,1.91,1.38,verdigris)
      p(kit.ratchet,metal,0,2.36,s*1.19,1.29,1.29,1.65,brass)
    }
    p(drum,metal,0,2.36,0,.25,2.79,.25,iron,0,q)
    for(let i=0;i<12;i++){
      const a=i*tau/12
      p(cube,m.plain,1.867*sin(a),2.36+1.867*cos(a),0,.167,.48,1.17,oak,0,0,-a+.3)
      if(i%2===0)p(cube,metal,.98*sin(a),2.36+.98*cos(a),0,.132,1.97,.21,brass,0,0,-a)
    }
    return [2.18,1.39,4.57]
  }
  const elbow=tube([[0,0,0],[0,2.98,0],[0,3.57,.33],[0,3.65,.85],[0,3.33,1.14]],.175,8,21)
  function aquamanile(p){
    foot(p,1.74,1.43)
    p(kit.basin,m.edge,0,.28,.35,.996,1.18,.988,slate)
    p(disc,m.tide,0,1.26,.35,1.041,1.041,1,0x79badd,0,-q)
    for(const s of sides){
      p(elbow,metal,s*.53,.28,-.81,1,1,1,copper)
      p(kit.lampBell,metal,s*.53,3.31,.33,.84,1.04,.84,brass)
      p(drum,m.tide,s*.53,2.32,.33,.073,2.094,.073,ice)
      for(const y of [.38,1.69,2.63])p(drum,metal,s*.53,y,-.81,.226,.12,.226,brass)
    }
    return [1.74,1.43,4.14]
  }
  function bell(p){
    foot(p,1.98,1.04)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,1.566*s,.28,0,.29,4.4,.39,oak)
      p(kit.counterfort,m.plain,1.566*s,.28,-.44,.23,2.06,1.25,ebony)
      p(kit.pinnacle,metal,1.566*s,4.58,0,.35,.86,.35,brass)
      for(const y of [.52,3.74,4.49])p(kit.plinth,metal,1.566*s,y,0,.317,.17,.41,brass)
    }
    p(cube,m.plain,0,4.11,0,3.91,.47,.57,oak)
    p(kit.lampBell,metal,0,1.36,0,3.38,7.97,3.38,copper)
    p(kit.garnet,m.glow,0,.49,0,.252,1.183,.27,ember)
    for(const [y,r] of [[1.386,1.174],[1.57,1.216],[2.78,.771],[3.54,.498]])
      p(kit.dialRim,metal,0,y,0,r,r,.734,gold,0,q)
    for(let i=0;i<10;i++){
      const a=i*tau/10
      p(kit.sun,metal,.881*sin(a),2.332,.881*cos(a),.229,.447,.274,gold,a,-.278)
    }
    p(kit.windlass,metal,1.566,4.14,.74,1.16,1.16,1.059,iron)
    p(drum,m.plain,1.97,2.74,.74,.058,2.8,.058,ivory)
    p(kit.link,metal,1.97,1.17,.74,.39,.357,.49,gold)
    return [2.174,1.25,5.44]
  }
  function winch(p){
    foot(p,1.82,1.42)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,1.37*s,.28,0,.24,2.122,.24,oak)
      p(kit.ratchet,metal,1.109*s,1.52,0,2.51,2.51,2.12,brass,q)
      p(drum,m.plain,.825*s,3.007,.705,.058,2.97,.058,oak)
      p(kit.link,metal,.825*s,4.658,.705,.377,.376,.55,brass)
    }
    p(kit.windlass,metal,0,1.52,0,2.31,2.31,3.97,iron,q)
    for(let i=-5;i<=5;i++)p(drum,m.plain,.17*i,1.52,0,.72,.149,.72,oak,0,0,q)
    for(const s of sides){
      p(kit.dialRim,metal,s*1.72,1.52,0,1.26,1.26,1.41,brass,q)
      for(let i=0;i<3;i++)p(cube,metal,s*1.72,1.52,0,.101,2.55,.12,gold,q,0,i*PI/3)
    }
    return [1.82,1.42,4.96]
  }
  function hammer(p){
    foot(p,1.91,1.2)
    p(kit.abacus,metal,-.86,.28,0,.79,.817,.8,iron)
    p(kit.plinth,metal,-.86,1.08,0,.94,.22,.86,slate)
    p(kit.garnet,m.glow,-.86,1.31,0,.186,.57,.19,wick)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,1.16,.28,s*.71,.307,2.69,.307,oak)
      p(kit.ratchet,metal,1.16,2.29,s*1.073,1.83,1.83,1.57,brass)
    }
    p(drum,metal,1.16,2.29,0,.247,2.46,.247,iron,0,q)
    p(cube,m.plain,.14,2.55,0,3.483,.38,.39,oak,0,0,-.25)
    p(kit.plinth,metal,-1.289,2.22,0,.539,1.271,.651,iron,0,0,-.25)
    p(drum,metal,-1.287,2.24,0,.57,.23,.57,brass,0,0,-.25)
    return [1.91,1.23,3.56]
  }
  function bier(p){
    foot(p,1.11,2.272)
    p(kit.plinth,m.edge,0,.28,0,.94,.722,2.123,ivory)
    p(kit.plinth,m.plain,0,.991,0,1.04,.21,2.21,ebony)
    p(kit.plinth,m.plain,0,1.18,0,.84,.74,1.89,wine)
    p(kit.plinth,m.plain,0,1.92,0,.928,.19,1.973,ebony)
    p(kit.sun,metal,0,2.118,-.36,.61,1.324,.44,gold,0,-q)
    for(const s of sides){
      for(const z of [-1.5,0,1.5]){
        p(kit.link,metal,s*.977,1.464,z,.52,.229,.68,brass,q,0,q)
        p(kit.plinth,metal,0,1.154,z,.952,.982,.045,brass)
      }
      for(const z of [-2.028,2.028])taper(p,s*.741,1.201,z,.52)
    }
    p.light(2.4)
    return [1.11,2.272,2.178]
  }
  function tablet(p){
    foot(p,1.37,.793)
    p(kit.ogive,m.edge,0,.28,.32,1.124,4.191,.69,ivory)
    p(kit.archivolt,m.edge,0,.28,.413,1.144,4.19,.88,slate)
    p(kit.giltRib,metal,0,.28,.451,1.144,4.19,.945,brass)
    p(kit.moon,metal,0,2.953,.49,.582,.642,.53,brass)
    p(kit.star,m.glow,.156,3.124,.552,.239,.341,.31,ice)
    for(let i=0;i<9;i++)p(cube,m.plain,0,2.061-i*.14,.328,.955+.32*sin(i*7),.049,.036,slate)
    for(const s of sides)taper(p,s*.88,.28,.543,.54)
    return [1.37,.793,4.67]
  }
  function desk(p){
    for(const x of sides)for(const z of sides){
      p(kit.cornerShaft,m.plain,x*1.44,.039,z*.625,.131,.92,.131,ebony)
      p(drum,metal,x*1.44,.087,z*.625,.181,.15,.181,brass)
    }
    p(kit.plinth,m.plain,0,.951,0,1.719,.23,.85,oak)
    p(kit.plinth,metal,0,1.077,0,1.726,.035,.86,brass)
  }
  function ledger(p){
    desk(p)
    for(const s of sides){
      p(cube,m.plain,s*.373,1.244,0,.782,.071,.972,ebony,0,0,s*.114)
      p(cube,m.plain,s*.373,1.336,0,.737,.127,.924,ivory,0,0,s*.114)
      for(let i=0;i<8;i++)p(cube,m.plain,s*.373,1.405,i*.1-.336,.469+.078*sin(i+s),.012,.024,ebony,0,0,s*.114)
      taper(p,s*1.466,1.187,-.536,.58)
    }
    p(kit.urn,metal,1.145,1.18,.285,.76,.68,.76,brass)
    p(kit.pinion,m.plain,1.145,1.439,.285,.36,.74,.46,silver)
    p.light(1.99)
    return [1.726,.873,2.2]
  }
  function chemise(p){
    desk(p)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,s*1.442,1.181,-.576,.111,2.99,.111,ebony)
      p(kit.pinnacle,metal,s*1.442,4.162,-.576,.184,.64,.184,gold)
    }
    p(drum,metal,0,3.891,-.57,.079,3.331,.079,gold,0,0,q)
    for(let i=-1;i<=1;i++){
      const x=i*.91
      p(kit.link,metal,x,3.786,-.57,.293,.272,.61,brass,q)
      p(silk,m.plain,x,1.399,-.57,.861,2.23,.99,i===0?wine:ivory)
      p(kit.sun,metal,x,2.683,-.329,.222,.654,.087,gold)
    }
    p(kit.urn,metal,-1.263,1.18,.46,1.083,.857,1.083,brass)
    return [1.726,.873,4.84]
  }
  const silk=grid(25,6,(u,v)=>[(u-.5)*(1.07-.42*v),v+.023*sin(11*u)*(1-v),(.15-.06*v)*sin(7*PI*u)])
  function oils(p){
    foot(p,1.84,.767)
    p(kit.plinth,m.plain,0,.28,-.43,1.641,3.23,.148,ebony)
    for(const s of sides)p(kit.cornerShaft,metal,s*1.66,.28,0,.086,3.461,.086,brass)
    for(let k=0;k<3;k++){
      const y=.31+k*1.07
      p(kit.plinth,m.plain,0,y,0,1.712,.14,.54,oak)
      for(let j=-2;j<=2;j++){
        const x=.614*j,h=((k+j)%2?1.12:1.38)
        p(kit.urn,metal,x,y+.145,.098,1.042,h,1.042,j%2?verdigris:copper)
        p(drum,metal,x,y+.148+h*.58,.098,.191,.063,.191,gold)
        p(kit.garnet,m.glow,x,y+.275,.345,.043,.139,.034,k===0?ember:ice)
      }
    }
    p(kit.plinth,m.plain,0,3.51,0,1.774,.24,.617,ebony)
    p(kit.crownMark,metal,0,3.749,.157,.63,.797,.267,brass)
    return [1.84,.767,4.55]
  }
  function mortar(p){
    desk(p)
    p(kit.basin,metal,-.38,1.179,0,.597,.836,.597,copper)
    p(drum,m.plain,-.38,1.863,0,.601,.042,.601,0xd47930)
    p(drum,m.edge,-.059,2.273,0,.127,1.259,.127,ivory,0,0,-.538)
    for(const s of sides)p(kit.urn,metal,s*1.231,1.18,-.24,1.359,1.663,1.36,verdigris)
    return [1.726,.873,2.93]
  }
  // A horned waterspout appears in miniature at the cistern workshops,
  // then as four monumental castings facing the two paths around the shaft.
  function gargoyle(p,y,z){
    p(kit.helm,metal,0,y,z+.518,.83,1.373,.738,verdigris)
    p(kit.visorLip,metal,0,y,z,.91,2.654,1.036,brass)
    p(kit.visorSlit,m.glow,0,y+.46,z,.911,1.23,1.046,ember)
    for(const s of sides){
      p(s===1?kit.batWing:kit.leftBatWing,metal,s*.66,y+.641,z+.417,1.762,1.57,2.27,brass)
      p(kit.pinnacle,metal,s*.6,y+.827,z+.134,.269,1.664,.239,gold,0,0,-s*.34)
      p(kit.grilleSpike,metal,s*.566,y-.553,z+1.391,1.046,1.166,1.29,ivory)
    }
    p(kit.lampBell,metal,0,y-.235,z+2.01,1.654,3,1.65,brass,0,-q)
    p(disc,m.plain,0,y-.235,z+2.025,.459,.459,1,iron)
  }
  function spout(p){
    foot(p,1.441,1.694)
    p(kit.basin,m.edge,0,.28,.416,.924,1.12,.924,slate)
    p(disc,m.tide,0,1.221,.416,.969,.969,1,ice,0,-q)
    p(kit.clusteredPier,m.edge,0,.28,-1.089,.754,3.007,.529,slate)
    gargoyle(p,3.159,-1.136)
    p(drum,m.tide,0,2.083,.987,.216,1.834,.216,ice)
    return [2.43,1.72,5.71]
  }
  function shaft(){
    const low=layout.zones.get(87),high=layout.zones.get(27)
    const x=22*7.6,z=-(43+17.8)*7.6,y=low.h-1.15,h=high.h-y
    const p=front(put,x,y,z)
    p(kit.clusteredPier,m.edge,0,0,0,2.04,h+7.43,2.04,slate)
    p(kit.pinnacle,metal,0,h+7.24,0,2.23,9.97,2.23,verdigris)
    for(const H of [0,h*.45,h-2,h+5.44]){
      p(kit.abacus,m.edge,0,H,0,2.979,1.928,2.979,ivory)
      p(kit.abacus,metal,0,H+1.282,0,3.126,.441,3.126,brass)
    }
    for(let i=0;i<4;i++){
      const a=i*q,b=front(put,x,y,z,a)
      gargoyle(b,h+1.34,1.574)
      b(drum,m.tide,0,h*.5+.56,3.764,.411,h+1.14,.411,ice)
      b(disc,m.tide,0,.38,3.764,1.517,1.517,1,ice,0,-q)
      for(const s of sides){
        b(kit.clusteredPier,metal,s*1.29,1.39,1.378,.246,h-2.374,.246,verdigris)
        b(kit.garnet,m.glow,s*1.29,h-4.298,1.592,.196,2.371,.177,ice)
      }
      b(kit.crownMark,metal,0,h+7.107,2.629,1.784,3.835,1,brass,0,-.247)
    }
  }
  function wings(p){
    foot(p,1.81,1.195)
    p(kit.clusteredPier,m.edge,0,.28,0,.817,2.43,.821,slate)
    p(kit.abacus,m.edge,0,2.591,0,1.184,.601,1.189,ivory)
    p(kit.pinnacle,metal,0,3.193,0,.719,3.984,.619,brass)
    p(kit.dialRim,metal,0,5.786,-.261,1.523,1.523,.86,brass)
    p(kit.moon,metal,0,5.807,.052,1.248,1.248,.77,silver)
    p(kit.garnet,m.glow,0,4.441,.433,.314,1.872,.317,ember)
    for(const s of sides){
      for(let n=0;n<4;n++){
        const y=3.234+n*.132
        p(s>0?kit.pinion:kit.leftPinion,m.edge,s*.327,y,-.213*n,1.364-.23*n,1.438+n*.833,1.23,ivory)
      }
      p(kit.trumpet,metal,s*.645,2.858,.411,1.032,1.48,1.032,brass,0,0,-s*.413)
    }
    return [2.13,1.195,7.371]
  }
  function sphere(p){
    foot(p,1.34,1.34)
    p(kit.altar,m.edge,0,.28,0,1.47,1.18,1.477,ivory)
    p(kit.garnet,m.glow,0,2.7,0,.391,1.527,.457,ice)
    p(drum,metal,0,3.301,0,.067,3.638,.067,brass)
    for(let i=0;i<4;i++)p(kit.dialRim,metal,0,3.536,0,1.852-i*.228,1.852-i*.228,.849,i%2?gold:brass,i*.567,i*.451)
    p(kit.sun,m.glow,0,5.488,0,.198,.346,.61,ice)
    return [1.917,1.917,5.872]
  }
  function pipes(p){
    foot(p,2.233,1.01)
    p(kit.plinth,m.plain,0,.28,0,2.123,1.192,.831,ebony)
    p(kit.plinth,metal,0,1.382,0,2.167,.143,.901,brass)
    for(let i=-5;i<=5;i++){
      const x=i*.365,h=2.418+3.214*(.5+.5*cos(i*1.384))
      p(drum,metal,x,1.55+h*.5,-.264,.167,h,.167,silver)
      p(cube,m.plain,x,1.98,-.097,.224,.216,.047,iron)
      for(const y of [1.83,1.534+h])p(drum,metal,x,y,-.264,.18,.121,.18,brass)
    }
    for(let n=0;n<17;n++){
      const x=.176*(n-8)
      p(cube,m.plain,x,1.566,.451,.159,.106,.779,ivory)
      if(![2,6].includes(n%7))p(cube,m.plain,x+.083,1.643,.326,.091,.129,.426,iron)
    }
    for(const s of sides){
      p(kit.cornerShaft,m.plain,s*2.051,.374,0,.166,5.65,.171,oak)
      p(kit.pinnacle,metal,s*2.051,6.02,0,.211,1.27,.211,gold)
    }
    return [2.264,1.01,7.29]
  }
  function casement(p){
    foot(p,1.899,.82)
    for(const s of sides){
      p(kit.cornerShaft,m.plain,s*1.498,.28,0,.204,4.471,.19,ebony)
      p(kit.pinnacle,metal,s*1.498,4.75,0,.269,.921,.297,brass)
      p(kit.tracery,metal,0,.28,s*.177,1.313,4.59,.061,brass,s===1?0:PI)
    }
    p(kit.ogive,m.glass,0,.28,.091,1.352,4.726,.186,silver)
    p(kit.archivolt,m.edge,0,.28,.191,1.384,4.811,.375,slate)
    return [1.899,.82,5.683]
  }
  const cloth=grid(17,11,(u,v)=>[(u-.5)*3.76,v*2.984-.287*sin(u*PI),.137*cos(24*u)+.234*sin(v*3.97)])
  function loom(p){
    foot(p,2.281,.86)
    p(cloth,m.cloth,0,1.03,0,1,1,1,ivory)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,s*1.978,.28,0,.167,4.188,.169,oak)
      p(kit.ratchet,metal,s*2.196,3.867,0,.976,.976,1.68,brass,q)
    }
    for(const y of [.874,3.929])p(drum,m.plain,0,y,0,.218,4.226,.218,ebony,0,0,q)
    for(let j=-7;j<=7;j++)p(drum,metal,.229*j,2.45,.364,.013,3.311,.013,gold)
    return [2.323,.86,4.49]
  }
  function stall(p){
    foot(p,1.21,1.03)
    p(kit.plinth,m.plain,0,.28,0,.923,.487,.947,ebony)
    p(kit.plinth,m.plain,0,.76,.09,.879,.193,.81,wine)
    p(kit.plinth,m.plain,0,.91,-.731,.847,2.67,.143,ebony)
    p(kit.tracery,metal,0,1.23,-.546,.779,2.29,.077,brass)
    for(const s of sides){
      p(kit.cornerShaft,m.plain,s*.879,.26,-.706,.123,3.86,.145,oak)
      p(kit.pinnacle,metal,s*.879,4.077,-.706,.161,.821,.173,brass)
      p(kit.plinth,m.plain,s*.889,.86,.03,.113,.453,.838,ebony)
      p(kit.helm,metal,s*.889,1.28,.731,.133,.231,.142,brass)
    }
    p(kit.archivolt,m.plain,0,2.61,-.517,.91,1.92,.365,oak)
    p(kit.crownMark,metal,0,3.421,-.427,.514,.68,.135,gold)
    return [1.21,1.03,4.91]
  }
  function vane(p){
    p(kit.abacus,m.edge,0,0,0,.856,.818,.856,slate)
    p(kit.cornerShaft,metal,0,.817,0,.128,6.284,.128,brass)
    p(kit.pinnacle,metal,0,7.059,0,.258,1.188,.258,gold)
    p(drum,metal,0,6.138,0,.066,3.926,.066,gold,0,0,q)
    p(kit.leftBatWing,metal,0,6.17,0,1.793,1.61,1.2,iron)
    p(kit.grilleSpike,metal,2.336,6.148,0,2.4,1.46,2.4,brass,0,0,q)
    p(cloth,m.cloth,.835,3.289,0,.432,.877,1,ivory)
    return [.856,.856,8.27]
  }
  // Equipment is assigned by room, with the principal object placed ahead
  // of the arrival mark and work surfaces toward the sides of the room.
  const equipment=arrange?arrange(parts,{candelabrum,spring,wheel,winch,hammer,bier,tablet,ledger,oils,mortar,spout,stall,vane}):{
    3:[candelabrum,tablet],4:[oils,ledger,sphere],8:[tablet,tablet,tablet],9:[bier,chemise,loom],
    12:[candelabrum,tablet],14:[oils,ledger],15:[tablet,candelabrum],16:[bell,bell,winch],
    17:[stall,winch],18:[vane],19:[chemise,chemise],20:[ledger,candelabrum,candelabrum],
    21:[aquamanile],22:[spout,spout],23:[winch],24:[tablet],25:[wheel,spout,wheel],
    26:[mortar,aquamanile],27:[stall],28:[chemise,candelabrum],29:[loom,chemise,ledger],
    31:[wings,tablet],32:[stall,stall,pipes],33:[sphere],34:[casement],35:[pipes],36:[vane],
    37:[sphere,stall],38:[casement,casement,hammer],39:[bell,candelabrum],40:[stall,ledger],
    41:[wings,tablet],42:[loom,stall],43:[pipes,candelabrum],44:[wings,stall,stall,pipes,pipes,candelabrum,candelabrum],
    45:[sphere,tablet],46:[casement,sphere,casement],47:[bier,tablet,candelabrum],
    48:[candelabrum,candelabrum,ledger],51:[font,chemise,aquamanile],52:[ledger,stall,ledger],
    53:[chemise,stall,oils],54:[candelabrum,ledger],55:[pipes,winch],56:[pipes,pipes,ledger],
    57:[winch],58:[pipes,sphere],59:[pipes,oils],60:[candelabrum,winch],61:[casement,hammer],
    62:[vane,vane],63:[wings,stall],64:[candelabrum],65:[wings,sphere],66:[wings,wings],
    70:[ledger,oils],71:[spring,tablet,candelabrum],72:[candelabrum,tablet],73:[tablet,bier],
    74:[bier,bier,bier,candelabrum],75:[oils,candelabrum],76:[mortar,candelabrum],77:[wheel],
    78:[spout],79:[wheel,mortar],80:[hammer,bell,hammer],81:[hammer,winch],82:[winch,winch],
    83:[bell],84:[vane],85:[oils,oils],86:[aquamanile,aquamanile],87:[wheel],88:[mortar,oils],
    89:[wheel],90:[bell,tablet],91:[hammer,spout,wheel],92:[spring],93:[aquamanile,chemise],
    94:[winch],95:[mortar,ledger,mortar],96:[oils,oils,mortar],97:[stall,stall],
    98:[ledger],99:[ledger,candelabrum],100:[ledger,ledger,oils],101:[loom,chemise,loom],
    102:[loom,ledger,chemise],103:[loom,loom,loom],105:[bell,winch],106:[bell,wings],
    107:[bell,hammer,winch],108:[wheel]
  }
  if(layout.chapel)shaft()
  for(const [id,items] of Object.entries(equipment)){
    const zone=layout.zones.get(+id)
    const device=layout.survey.devices.find(g=>g.id===zone.id)
    const bays=new Set(zone.cells.filter(t=>!t.step&&t!==device?.trigger).map(t=>t.i+t.j*256))
    const corners=[]
    for(const t of zone.cells){
      const k=t.i+t.j*256
      // Hold four clear floor bays. The vault pier occupies even/even corners.
      if(t.step||!(t.i%2||t.j%2)||![0,1,256,257].every(d=>bays.has(k+d)))continue
      const a=t.i+.5-zone.i,b=t.j+.5-zone.j
      if(zone.kind==='roof'&&[24,66].includes(zone.id)&&b>0)continue
      if(Math.abs(a)===.5&&b===-.5)continue
      if(layout.keep&&layout.blocks.some(p=>p.layer===zone.h&&Math.abs(p.x-t.x-3.8)<p.rx+2.4&&Math.abs(p.z-t.z+3.8)<p.rz+2.4))continue
      const yaw=Math.abs(a)>Math.abs(b)?-Math.sign(a)*q:b>0?0:PI
      corners.push({a,b,x:t.x+3.8,z:t.z-3.8,yaw})
    }
    const used=[]
    for(const model of items){
      if(!corners.length)break
      const score=({a,b})=>used.length?
        Math.min(...used.map(t=>Math.hypot(t.a-a,t.b-b)),3.4)-Math.hypot(a,b)*.16:
        -Math.hypot(a,b-2.31)
      const site=corners.reduce((best,t)=>score(t)>score(best)?t:best)
      used.push(site)
      corners.splice(corners.indexOf(site),1)
      const {x,z,yaw}=site
      const emit=front(put,x,zone.h,z,yaw)
      const p=(g,mat,u,v,k,w,h,d,c,r,rx,rz)=>emit(g,mat,u,v,k,w,h,d,c,r,rx,rz,Math.max(w,h,d)<.39?26:68)
      p.light=h=>lanterns.push(V(x,zone.h+h,z))
      const [w,d,h]=model(p)
      if(!layout.keep&&(model===bier||model===tablet||model===wings))roses(x,zone.h,z,2.72,21)
      Object.assign(layout.block(x,z,w,d,h),{layer:zone.h,angle:yaw})
    }
  }
}
