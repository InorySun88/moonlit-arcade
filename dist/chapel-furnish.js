import {Color} from './vendor/three.js'
import {PI,tau,sin,cos,fade,V,grid,tube} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {furnishRooms} from './chapel-rooms.js'
import {naveFittings} from './chapel-porch.js'

const ivory=0xe0d7cb,silver=0xd2dbed,slate=0x505671,iron=0x292739,gold=0xffda88,brass=0xc99150
const copper=0xb26541,verdigris=0x468783,ebony=0x42212a,oak=0x8b5036,wine=0x9c113a
const ice=new Color(.29,1.21,2.18),ember=new Color(2.16,.069,.076),wick=new Color(4.8,1.65,.28)
const sides=[-1,1],q=PI/2

export function furnishHalls(parts,arrange){
  const {layout,put,m,kit,drum,cube,disc,ring,flame,lanterns,roses}=parts
  const metal=m.bronze
  function foot(p,w,d){
    p(kit.plinth,m.edge,0,0,0,w,.23,d,slate)
    p(kit.plinth,metal,0,.23,0,w*.95,.052,d*.95,brass)
  }
  function taper(p,x,y,z,h){
    if(parts.craft)return parts.craft.candle(p,x,y,z,h)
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
      if(parts.craft)p(cube,metal,x*.85,1.758,z*.85,.056,.269,.056,gold)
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
    if(p.id===86||p.id===93){
      for(const s of sides){
        p(kit.urn,metal,s*1.437,.269,.247,1.13,1.247,1.179,brass)
        parts.craft.candle(p,s*1.437,.988,.24,.628)
        p(kit.moon,metal,s*.537,3.141,.444,.213,.216,.133,gold)
      }
      p.light(0,2.716,1.424)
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
    parts.craft.medallion(p,13,1.566,4.14,1.211,.383)
    for(const s of sides){
      p(kit.lancetHood,metal,0,4.339,.327,1.564,.881,.18,gold,s<0?PI:0)
      p(cube,metal,1.089*s,3.741,0,.131,1.089,.43,brass,0,0,-s*.763)
    }
    p.light(.59,3.118,2.419)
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
    if(parts.craft){
      p(parts.craft.timber,parts.craft.inlay,0,1.061,0,3.433,.232,1.697,ivory)
      p(parts.craft.timber,parts.craft.inlay,0,.793,.638,3.054,.324,.183,ivory)
      parts.craft.panel(p,9,0,.792,.735,2.657,.269)
    }else p(kit.plinth,m.plain,0,.951,0,1.719,.23,.85,oak)
    p(kit.plinth,metal,0,1.077,0,1.726,.035,.86,brass)
  }
  function ledger(p){
    desk(p)
    if(parts.craft){
      parts.craft.folio(p,0,1.185,0,1.713,.396)
      parts.craft.candle(p,-1.344,1.185,.213,.714)
      p(kit.urn,metal,1.263,1.184,.269,.898,.892,.898,brass)
      p(kit.pinion,m.plain,1.251,1.567,.26,.506,.844,.472,silver)
      p.light(0,2.14,.84)
      return [1.73,.95,2.499]
    }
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
      p(silk,m.plain,x,1.399,-.57,.861,2.23,.99,p.id===27?(i===0?slate:0xaca7b1):i===0?wine:ivory)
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
    if(parts.craft){
      p(parts.craft.wire,metal,0,y-.207,z+2.033,.556,.557,1.83,gold)
      p(kit.crownMark,metal,0,y+1.082,z+1.122,.625,.784,.297,gold)
      for(const s of sides){
        p(parts.craft.ball,metal,s*.473,y+.63,z+1.691,.197,.149,.121,iron)
        p(parts.craft.drop,m.glow,s*.472,y+.647,z+1.82,.126,.061,.052,wick)
        p(kit.pinion,metal,s*.684,y+.838,z+1.278,.374,.76,.46,gold,0,0,-s*.638)
      }
    }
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
    const {timber,inlay,panel}=parts.craft
    p(timber,inlay,0,3.652,-.774,4.237,4.396,.177,ivory)
    p(timber,inlay,0,5.843,-.572,4.496,.236,.627,ivory)
    p(kit.archivolt,metal,0,4.633,-.527,2.162,2.689,.181,brass)
    p(kit.moon,metal,0,6.644,-.463,.371,.371,.464,gold)
    for(let i=-5;i<=5;i++){
      const x=i*.365,h=2.917+.499*Math.abs(3-Math.abs(i))+.307*cos(.681*i)+.044*i*i
      p(drum,metal,x,1.55+h*.5,-.264,.16,h,.161,i%3?0xc8b49b:brass)
      p(drum,metal,x,1.561+h,-.264,.122,.017,.122,iron)
      p(cube,m.plain,x,1.337+h,-.111,.136,.183,.031,iron)
      p(drum,metal,x,1.206+h,-.264,.173,.071,.174,gold)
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
    p(timber,inlay,0,.876,.797,4.21,1.079,.126,ivory)
    for(let i=-2;i<=2;i++)panel(p,8,i*.81,.864,.869,.771,.976)
    for(const s of sides){
      p(timber,inlay,s*1.827,1.582,.396,.412,.302,.917,ivory)
      for(let i=0;i<3;i++)p(drum,metal,s*1.818,1.496+i*.193,.847,.072,.137,.071,gold,0,q)
      taper(p,s*1.826,1.737,.429,.633)
    }
    p.light(.446,4.35,1.841)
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
    const {panel,medallion}=parts.craft
    panel(p,p.id===101?3:p.id===102?10:9,0,2.436,.384,3.574,2.838)
    medallion(p,15,0,2.434,.406,.916)
    for(const s of sides)parts.craft.candle(p,s*1.756,.281,.586,.821)
    p.light(0,2.212,1.181)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,s*1.978,.28,0,.167,4.188,.169,oak)
      p(kit.ratchet,metal,s*2.196,3.867,0,.976,.976,1.68,brass,q)
    }
    for(const y of [.874,3.929])p(drum,m.plain,0,y,0,.218,4.226,.218,ebony,0,0,q)
    for(let j=-7;j<=7;j++)p(drum,metal,.229*j,2.45,.429,.013,3.311,.013,gold)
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
  const equipment=arrange?.(parts,{candelabrum,spring,wheel,winch,hammer,bier,tablet,ledger,oils,mortar,spout,stall,vane})
  if(layout.chapel)shaft()
  else for(const [id,items] of Object.entries(equipment)){
    const zone=layout.zones.get(+id)
    const device=layout.survey.devices.find(g=>g.id===zone.id)
    const bays=new Set(zone.cells.filter(t=>!t.step&&t!==device?.trigger).map(t=>t.i+t.j*256))
    // Only this storey's obstacles can meet its bays.
    const near=layout.keep&&layout.blocks.filter(p=>p.layer===zone.h)
    const corners=[]
    for(const t of zone.cells){
      const k=t.i+t.j*256
      // Hold four clear floor bays. The vault pier occupies even/even corners.
      if(t.step||!(t.i%2||t.j%2)||![0,1,256,257].every(d=>bays.has(k+d)))continue
      const a=t.i+.5-zone.i,b=t.j+.5-zone.j
      if(zone.kind==='roof'&&[24,66].includes(zone.id)&&b>0)continue
      if(Math.abs(a)===.5&&b===-.5)continue
      if(near&&near.some(p=>Math.abs(p.x-t.x-3.8)<p.rx+2.4&&Math.abs(p.z-t.z+3.8)<p.rz+2.4))continue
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
  if(!layout.chapel)return
  // Side bays use the same local +Z front and collision half-extents as the main exhibits.
  function confessional(p){
    foot(p,2.25,1.35)
    const {timber,inlay,panel,candle,medallion}=parts.craft
    p(timber,inlay,0,2.48,-1.12,4.25,4.4,.25,ivory)
    const back=p.offset(0,0,-1.247,PI)
    for(let i=-1;i<=1;i++){
      panel(back,8,i*1.359,2.478,.012,1.331,4.11)
      back(kit.archivolt,metal,i*1.359,.433,.056,.603,3.984,.094,brass)
      for(const y of [.479,4.417])back(cube,metal,i*1.359,y,.06,1.283,.064,.057,gold)
      back(i?kit.moon:kit.sun,metal,i*1.359,2.121,.087,.392,.469,.176,gold)
    }
    p(kit.ogive,m.plain,0,3.049,1.209,1.78,3.187,2.449,ebony)
    back(kit.archivolt,metal,0,3.03,.116,1.941,3.337,.198,gold)
    medallion(back,p.id>20?14:15,0,5.034,.147,.663)
    for(const s of sides){
      p(timber,inlay,s*2,2.46,0,.22,4.35,2.3,ivory)
      panel(p,8,s*2.121,2.32,0,2.196,3.91,0xffffff,s*q)
      candle(p,s*1.558,.64,1.08,.492)
      p(kit.tracery,metal,s*2.14,.39,0,.94,4,.08,brass,s*q)
      p(kit.clusteredPier,m.plain,s*1.88,.28,1.08,.23,4.23,.23,oak)
      p(kit.pinnacle,metal,s*1.88,4.51,1.08,.22,1.32,.22,brass)
      p(parts.craft.curtain,inlay,s*.878,.497,.849,1,1,1,p.id>20?0x9ea3df:ivory)
    }
    p(timber,inlay,0,4.56,0,4.48,.27,2.56,ivory)
    p(kit.ogive,m.plain,0,3.04,1.22,1.87,3.22,.33,0x321820)
    for(const [w,y,H] of [[1.931,3.032,3.32],[1.687,.392,4.241]]){
      p(kit.archivolt,metal,0,y,1.394,w,H,.287,brass)
      p(kit.giltRib,metal,0,y,1.423,w,H,.077,gold)
    }
    medallion(p,15,0,4.844,1.442,.722)
    p(kit.pinnacle,metal,0,6.247,1.174,.239,.741,.242,gold)
    for(const s of sides){
      p(cube,metal,s*1.74,2.16,1.28,.051,3.68,.052,brass)
      for(const y of [.64,2.88,3.95])p(kit.abacus,metal,1.88*s,y,1.08,.24,.14,.25,brass)
      p(timber,inlay,1.847*s,2.466,1.338,.354,3.954,.12,ivory)
      panel(p,11,1.847*s,2.53,1.412,.293,3.559)
      p(kit.lancetHood,metal,1.322*s,4.55,1.321,.472,1.27,.067,brass)
      p(s<0?kit.leftPinion:kit.pinion,metal,1.133*s,3.31,1.471,.302,.697,.11,brass,0,0,s*.354)
      p(kit.pinnacle,metal,s*1.638,4.83,1.247,.173,1.427,.151,gold)
      p(drum,metal,s*1.004,2.178,.871,.104,.334,.173,brass,0,0,q)
    }
    p(cube,m.plain,0,.46,1.05,2.74,.36,.57,oak)
    p(parts.craft.velvet,inlay,0,.67,1.05,2.72,.08,.56,0xd2af98)
    p.light(0,1.67,1.657)
    return [2.25,1.448,6.99]
  }
  function standard(p){
    foot(p,.68,.65)
    p(drum,metal,0,3.22,0,.093,6,.093,brass)
    p(kit.pinnacle,metal,0,6.12,0,.2,.82,.2,gold)
    parts.craft.standard(p,0,1.46,.163,4.61,p.banner??0,1.978)
    for(const s of sides){
      taper(p,s*.42,.28,.3,.62)
      p(drum,metal,0,1.26+s*.145,0,.148,.093,.148,gold)
    }
    return [1.31,.65,6.96]
  }
  function vigil(p){
    foot(p,2.04,.97)
    for(let i=0;i<3;i++){
      const y=.28+i*.38,z=.61-i*.61
      p(cube,m.edge,0,y/2+.19,z,3.89,y+.38,.6,slate)
      p(cube,metal,0,y+.36,z,3.92,.05,.63,brass)
      for(let j=-4;j<=4;j++)taper(p,j*.422,y+.39,z,.26+.33*(1+cos(i+j*4+p.id)))
    }
    for(const s of sides){
      p(cube,m.plain,1.95*s,.89,-.7,.14,1.53,.19,p.color)
      p(p.crest,metal,1.95*s,1.84,-.7,.22,.34,.095,gold)
    }
    p.light(2.03)
    return [2.04,.97,2.53]
  }
  function archive(p){
    foot(p,2.13,.79)
    const {timber,inlay,panel}=parts.craft
    p(timber,inlay,0,2.19,-.52,4.07,3.86,.24,0x805e62)
    for(const s of sides){
      p(timber,inlay,s*1.92,2.21,0,.21,3.88,1.26,ivory)
      p(cube,metal,s*1.92,2.21,.65,.064,3.88,.067,brass)
      panel(p,8,s*2.03,2.21,0,1.228,3.714,ivory,s*q)
      for(const y of [.55,3.9])p(kit.star,metal,s*1.92,y,.69,.139,.17,.061,gold)
      p(kit.pinnacle,metal,s*1.92,4.13,0,.19,.93,.19,gold)
      p(kit.lancetHood,metal,s*1.142,4.147,.231,.558,.683,.231,brass)
    }
    const bindings=[0x794e3a,0x362434,0x522836,0x38515a,0x95593a,0x343047,0x672f2c]
    for(let i=0;i<=4;i++){
      const y=.33+i*.94
      p(timber,inlay,0,y,0,4.18,.137,1.24,ivory)
      p(cube,metal,0,y,.64,4.18,.044,.04,brass)
      if(i===4)break
      for(let j=-7;j<=7;j++){
        const v=cos(j*4+i+p.id),h=.616+.151*v,x=j*.231,z=.035+.051*sin(j*3+i)
        p(cube,m.plain,x,y+.071+h*.5,z,.217,h,.873,bindings[(i*17+j*j+Math.floor(p.id))%7])
        for(const u of [.201,h-.032])p(cube,metal,x,y+u,z+.44,.211,.034,.022,brass,0,0,0,15)
        if(v>-.25)p(cube,m.plain,x,y+.17+h*.42,z+.441,.143,.134,.019,0xc4a16d,0,0,0,12)
      }
    }
    p(kit.lancetHood,metal,0,4.16,.653,1.69,.731,.101,brass)
    parts.craft.medallion(p,12,0,4.483,.662,.336)
    for(const s of sides)taper(p,s*1.498,4.16,0,.48)
    return [2.13,.79,5.09]
  }
  function scrolls(p){
    desk(p)
    for(const s of sides){
      p(kit.urn,metal,s*1.27,1.18,-.3,1.52,1.5,1.52,copper)
      for(let i=-2;i<=2;i++){
        const x=s*1.27+i*.088
        p(drum,m.plain,x,2.22,-.31+.09*(i%2),.073,1.1+i*.14,.073,ivory,0,0,-i*.13)
      }
      p(drum,m.plain,s*.68,1.29,.12,.113,1.24,.113,ivory,0,q)
      taper(p,s*1.43,1.18,.53,.46)
    }
    p(cube,m.plain,0,1.206,.12,1.36,.041,1.1,ivory)
    parts.craft.panel(p,4,0,1.237,.12,1.325,1.076,0xffffff,0,-q)
    p.light(1.98)
    return [1.73,.87,3.02]
  }
  function bolts(p){
    desk(p)
    for(let i=0;i<3;i++)for(let j=i;j<=2;j++){
      const y=1.44+i*.46,z=(j-1-i*.5)*.54
      p(drum,m.plain,0,y,z,.261,3.22,.261,[p.color,ivory,wine][(j+i)%3],0,0,q)
      if(j===2)for(const x of [-.86,0,.86])p(p.crest,metal,x,y,z+.266,.116,.141,.045,brass)
      for(const s of sides){
        p(drum,metal,s*1.27,y,z,.27,.096,.27,gold,0,0,q)
        p(drum,m.plain,s*1.62,y,z,.095,.19,.095,oak,0,0,q)
      }
    }
    return [1.73,.87,2.65]
  }
  function foundry(p){
    desk(p)
    for(let i=-2;i<=2;i++){
      const x=i*.64
      p(kit.lampBell,metal,x,1.19,-.24,.78,1.93,.78,i%2?brass:verdigris)
      p(drum,metal,x,1.27,.49,.079,.54,.079,copper,0,q)
    }
    p(drum,m.plain,.67,1.43,.42,.057,1.28,.057,oak,0,0,q)
    p(drum,metal,.11,1.43,.42,.133,.49,.133,iron,0,q)
    return [1.73,.87,2.15]
  }
  function mirror(p){
    foot(p,1.71,.88)
    p(kit.ogive,metal,0,.28,0,1.43,4.97,.34,iron)
    p(kit.archivolt,metal,0,.28,.09,1.46,5,.42,gold)
    p(disc,p.color===wine?m.ruby:m.glass,0,2.41,.12,1.22,1.77,1,silver)
    p(p.crest,metal,0,2.41,.21,.42,.62,.11,gold)
    for(const side of sides){
      p(kit.cornerShaft,metal,1.52*side,.28,0,.077,3.19,.077,brass)
      p(kit.pinnacle,metal,1.52*side,3.47,0,.135,.74,.135,gold)
    }
    p(kit.dialRim,metal,0,2.41,.16,1.24,1.8,.44,brass)
    for(const s of sides)taper(p,s*1.26,.28,.52,.87)
    return [1.71,.88,5.42]
  }
  function clock(p){
    foot(p,2.26,.88)
    p(parts.craft.timber,parts.craft.inlay,0,2.54,0,3.9,4.54,.68,ivory)
    p(disc,m.plain,0,2.69,.356,1.84,1.84,1,p.id===37?ivory:p.color)
    parts.craft.medallion(p,13,0,2.69,.369,1.837)
    const hands=gold
    for(const r of [.56,1.31])p(ring,metal,0,2.69,.397,r,r,.41,brass)
    p(kit.moon,metal,0,1.83,.46,.28,.31,.13,brass)
    p(kit.dialRim,metal,0,2.69,.42,1.92,1.92,.88,brass)
    for(let i=0;i<12;i++){
      const a=i*PI/6
      p(cube,metal,1.51*sin(a),2.69+1.51*cos(a),.39,.094,.33,.05,hands,0,0,-a)
    }
    for(const [a,l] of [[p.id*PI/6,.98],[-.52,1.51]])
      p(cube,metal,-l*sin(a)/2,2.69+l*cos(a)/2,.52,.092,l,.11,hands,0,0,a)
    p(kit.sun,metal,0,2.69,.61,.28,.52,.16,gold)
    for(const s of sides){
      p(kit.cornerShaft,metal,2*s,.28,0,.16,4.73,.16,brass)
      p(kit.pinnacle,metal,2*s,4.96,0,.23,.94,.23,gold)
    }
    p(kit.lancetHood,metal,0,4.782,.321,1.986,1.093,.284,brass)
    p(kit.moon,metal,0,5.037,.401,.389,.386,.566,gold)
    for(const s of sides)taper(p,s*1.868,.283,.517,.842)
    p.light(0,3.394,1.476)
    return [2.26,.88,6.046]
  }
  function ropes(p){
    foot(p,2.06,.93)
    for(const s of sides)p(cube,m.plain,1.82*s,2.67,0,.27,4.78,.41,oak)
    p(cube,m.plain,0,4.92,0,4.11,.31,.49,ebony)
    for(let i=-2;i<=2;i++){
      const x=i*.67,y=1.09+.31*(2+2*sin(i+p.id))
      p(kit.ratchet,metal,x,4.84,.34,.59,.59,.64,brass)
      for(const s of sides)p(drum,m.plain,x+s*.14,(y+4.84)/2,.45,.041,4.84-y,.041,0xd89450)
      p(kit.link,metal,x,y,.45,.19,.39,.34,gold)
      p(kit.garnet,m.glow,x,y-.51,.45,.112,.28,.112,i%2?ember:ice)
    }
    return [2.06,.93,5.34]
  }
  function bed(p){
    const {timber,inlay,velvet,panel,ball,curtain,candle}=parts.craft
    foot(p,1.577,2.354)
    p(timber,inlay,0,.56,0,2.89,.56,4.42,ivory)
    p(cube,m.plain,0,.99,0,2.84,.32,4.36,ivory)
    p(velvet,inlay,0,1.21,.61,2.957,.18,3.171,ivory)
    panel(p,10,0,1.308,.599,2.618,2.772,ivory,0,-q)
    p(timber,inlay,0,1.664,-2.17,2.843,2.479,.164,ivory)
    p(kit.archivolt,metal,0,1.769,-1.991,1.37,2.424,.289,brass)
    parts.craft.medallion(p,14,0,2.506,-2.033,.646)
    for(const s of sides){
      p(ball,m.plain,s*.669,1.326,-1.611,.661,.211,.517,ivory,0,.094,-s*.11)
      for(const t of sides){
        p(kit.cornerShaft,m.plain,s*1.41,.28,t*2.17,.13,4.42,.13,oak)
        for(const y of [.36,1.287,3.961,4.496])p(kit.abacus,metal,s*1.408,y,t*2.167,.171,.123,.171,gold)
        p(kit.pinnacle,metal,s*1.41,4.844,t*2.17,.129,1.051,.137,gold)
      }
      p(curtain,inlay,s*1.42,1.149,-1.493,.779,1.014,.866,ivory,s*q)
      p(velvet,inlay,s*1.439,.93,.62,.074,.617,3.19,ivory)
      p(cube,metal,s*1.487,.692,.617,.029,.051,3.211,gold)
      p(kit.plinth,m.plain,s*1.991,0,-1.198,.443,1.182,.537,ebony)
      p(timber,inlay,s*1.991,1.234,-1.196,.959,.132,1.116,ivory)
      candle(p,s*1.992,1.299,-1.155,.817)
    }
    p(timber,inlay,0,4.76,0,3.18,.23,4.69,ivory)
    p(cube,metal,0,4.63,0,3.16,.06,4.61,gold)
    p(curtain,inlay,0,4.104,2.136,1.762,.172,.817,ivory)
    p(kit.lancetHood,metal,0,4.787,2.146,1.591,1.097,.29,brass)
    p(kit.moon,metal,0,5.056,2.2,.331,.332,.457,gold)
    p.light(0,2.7,1.452)
    return [2.474,2.36,6.047]
  }
  function pedals(p){
    foot(p,2.28,1.31)
    p(cube,m.plain,0,1.02,-.83,4.12,1.46,.74,ebony)
    for(let i=-7;i<=7;i++){
      const x=.266*i
      p(cube,m.plain,x,.53,.29,.21,.13,1.81,i%2?oak:ivory,.029*i,.17)
      p(drum,metal,x,1.55,-.42,.053,1.82,.053,brass)
      p(drum,metal,x,2.49,-.42,.109,.21,.109,silver)
    }
    return [2.28,1.31,2.63]
  }
  function censer(p){
    foot(p,1.33,1.33)
    p(kit.altar,m.edge,0,.28,0,1.17,1.29,1.17,ivory)
    p(kit.basin,metal,0,1.59,0,1.12,1.23,1.12,verdigris)
    p(drum,m.glow,0,2.61,0,.91,.07,.91,ember)
    for(let i=0;i<13;i++){
      const a=i*tau/13
      p(drum,m.plain,.58*cos(a),3.18,.58*sin(a),.034,1.37,.034,oak,a,0,-.19)
      p(flame,m.flame,.71*cos(a),3.9,.71*sin(a),.052,.09,.052,wick)
    }
    p.light(4)
    return [1.33,1.33,4.1]
  }
  naveFittings(parts,{archive,confessional,standard,vigil,scrolls,pipes,stall,candelabrum})
  furnishRooms(parts,{
    candelabrum,spring,font,wheel,aquamanile,bell,winch,hammer,bier,tablet,ledger,chemise,
    oils,mortar,spout,gargoyle,wings,sphere,pipes,casement,loom,stall,vane,standard,vigil,archive,
    scrolls,bolts,foundry,mirror,clock,ropes,bed,pedals,censer
  })
}

// The Chapel and Lower Keep share these stair, gate and sigil fittings.
export function finishSurvey(parts,animate){
  const {scene,layout,kit,m,cube,ring,put,stage,lanterns,flight}=parts
  const {actor,finish}=mechanisms({scene,moving,place})
  for(const s of layout.steps)flight(s)
  const gold=0xe3ac65,iron=0x424456,blue=layout.keep?new Color(.075,2.97,2.18):new Color(.24,1.7,2.8),ruby=new Color(2.3,.08,.17)
  function sigil({x,h,z},color){
    // Keep the original interaction cue above the new inset floor discs.
    if(layout.chapel)h+=.063
    for(const r of [1.48,1.58])put(ring,m.glow,x,h+.035,z,r,r,.63,color,0,-PI/2)
    put(kit.star,m.bronze,x,h+.027,z,1.35,1.35,.086,gold,0,-PI/2)
  }
  for(const z of layout.zones.values()){
    if(['休息','入口','祭坛','宝箱'].includes(z.type))sigil(z.center,z.type==='祭坛'?ruby:gold)
  }
  for(const e of [...layout.walls,...layout.arches]){
    if(layout.chapel&&e.port){
      sigil(e.cell,blue)
      continue
    }
    if(!e.gate&&!e.port||layout.keep&&e.port?.room===1)continue
    const {x,z,h,angle:r,gate}=e
    const p=(g,mat,u,y,v,w,a,d,c)=>put(g,mat,x+cos(r)*u+sin(r)*v,h+y,z+cos(r)*v-sin(r)*u,w,a,d,c,r,0,0,105)
    for(const s of [-1,1]){
      p(cube,m.stone,s*3.25,3,0,1.31,6,.65,iron)
      p(kit.clusteredPier,m.edge,s*3.1,0,0,.64,6.5,.76,0xbcc5db)
      for(const y of [.2,1.4,4.4,5.8])p(kit.abacus,m.bronze,s*3.1,y,0,.76,.22,.85,gold)
      for(const v of [-.8,.8])p(kit.garnet,m.glow,s*3.11,2.6,v,.21,.77,.14,blue)
    }
    p(cube,m.stone,0,9,0,7.63,6.2,.65,iron)
    p(kit.archivolt,m.edge,0,3.9,0,2.71,3.9,.81,0xbabacf)
    p(kit.giltRib,m.bronze,0,3.9,0,2.7,3.88,.94,gold)
    if(!gate){
      p(cube,m.plain,0,3,.29,5.35,6,.28,iron)
      p(ring,m.glow,0,2.6,0,1.8,1.8,1,blue)
      p(kit.moon,m.bronze,0,2.6,-.1,1.4,1.4,1,gold)
      sigil(e.cell,blue)
      continue
    }
    if(gate.gap){
      const d=gate.gap
      for(const s of [-1,1]){
        const leaf=actor(gate.name,x+s*d*e.nx,h+.02,z+s*d*e.nz,r+(s===1?PI:0),gate,112,2.2,
          (mat,t)=>mat.makeRotationX(PI*.5*fade(t,0,1)))
        leaf(cube,m.edge,0,d/2,.17,5.12,d,.31,iron)
        for(let i=-3;i<=3;i++)leaf(cube,m.bronze,i*.79,d/2,.01,.086,d,.041,gold)
        for(const y of [.14,d-.14])leaf(cube,m.bronze,0,y,.027,5.11,.21,.071,gold)
        leaf(kit.crownMark,m.bronze,0,.54,-.06,1.13,1.23,.055,gold,0,PI)
        leaf(kit.garnet,m.glow,0,1.41,-.07,.19,.66,.061,ruby)
      }
    }else{
      const grate=actor(gate.name,x,h,z,r,gate,110,1.3,(mat,t)=>mat.makeTranslation(0,5.6*fade(t,0,1),0))
      for(let i=-6;i<=6;i++){
        grate(cube,m.bronze,i*.4,3,0,.098,6,.16,iron)
        grate(kit.grilleSpike,m.bronze,i*.4,0,0,1.42,1.43,1.4,gold)
      }
      for(const y of [.7,3,4.1])grate(cube,m.bronze,0,y,0,5.19,.16,.21,gold)
      for(const s of [-1,1])grate(kit.garnet,m.glow,0,2,s*.14,.38,1.7,.19,ruby)
    }
    sigil(gate.trigger,blue)
    const a=gate.trigger.x+2.04,b=gate.trigger.z-2.23,y=gate.trigger.h
    layout.block(a,b,.84,.8,2.7).layer=y
    put(kit.abacus,m.edge,a,y,b,.86,.32,.86,iron)
    put(kit.clusteredPier,m.bronze,a,y+.3,b,.5,1.26,.5,gold)
    put(kit.sun,m.bronze,a,y+1.41,b+.4,.73,.72,.29,gold)
    lanterns.push(V(a,y+2,b+.74))
    if(layout.chapel&&gate.trigger.id===82){
      const rope=actor('钟索',a,y+1.7,b+.66,0,gate,68,.72,
        (mat,t)=>mat.makeTranslation(0,10.6*fade(t,0,1),0))
      rope(cube,m.bronze,0,5.63,0,.143,11.26,.143,0x962739)
      for(let i=0;i<4;i++)rope(kit.link,m.bronze,0,.36+i*.56,0,.69,.81,.69,gold,68,i%2*PI/2)
      rope(kit.garnet,m.glow,0,0,0,.226,.49,.224,ruby)
      continue
    }
    const lever=actor(gate.name,a,y+1.45,b+.66,0,gate,66,.75,(mat,t)=>mat.makeRotationZ(1.62*fade(t,0,1)-.81))
    lever(cube,m.bronze,0,.52,0,.15,1.15,.15,gold)
    lever(kit.garnet,m.glow,0,1,0,.22,.65,.24,blue)
  }
  const move=finish()
  return (dt,pos)=>{move(dt,pos,stage.value);animate(dt,pos)}
}
