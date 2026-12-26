import * as T from './vendor/three.js'
import {PI,sin,cos,tube,grid,join} from './geometry.js'
import {front} from './outer-gate.js'

const gold=0xffc162,bronze=0xa76330,steel=0x9ba9c2,iron=0x464355,oak=0x874229
const dark=0x3a1d19,navy=0x142541,wine=0xab132b,stone=0x848398,sides=[-1,1]

// 01 · Arms Reserve. Each elevation faces into the room, depth measured from the wall.
export function armsReserve({layout,put,kit:k,m,cube,plane,drum,ring,candles,chandelier}){
  const {x,z,h}=layout.zones.get(2).cells[0]
  const X=x+3.8,Z=z-3.8,metal=m.bronze
  const at=(u,v,r=0)=>front(put,X+u,h,Z+v,r)
  const north=at(-3.8,-7.6),south=at(-3.8,7.6,PI),west=at(-7.6,0,PI/2),east=at(7.6,0,-PI/2)
  const block=(u,v,w,d,y)=>{layout.block(X+u,Z+v,w/2,d/2,y).layer=h}
  function moon(p,u,y,d,r){
    p(k.moon,metal,u,y,d,r,r,.18,gold,0,0,.87)
  }
  function banner(p,u,d){
    p(cube,metal,u,5.79,d,1.29,.066,.077,gold)
    p(k.pennon,metal,u,1.99,d,.55,3.79,.55,gold)
    p(k.pennon,m.plain,u,2.12,d+.035,.5,3.66,.55,wine)
    moon(p,u,4.16,d+.07,.28)
    for(const a of [-1,0,1])p(k.star,metal,u+a*.25,3.37,d+.07,.08,a?.092:.22,.3,gold)
    for(const s of sides)p(k.star,metal,u+s*.28,5.36,d+.07,.073,.164,.3,gold)
  }
  function windowBay(p,u,y){
    p(k.ogive,m.plain,u,y,.437,1.61,8.24-y,.045,navy)
    p(k.slit,m.glass,u,y+.11,.47,1.43,7.88-y,.05,steel)
    p(k.tracery,m.edge,u,y,.63,1.54,8.17-y,.18,stone)
    p(k.archivolt,m.edge,u,y,.68,1.56,8.27-y,.26,steel)
    p(k.giltRib,metal,u,y,.72,1.56,8.27-y,.07,gold)
    p(k.slab,m.edge,u,y,.61,3.53,.24,.63,stone)
  }
  function rack(p,u,w,height){
    for(const s of sides){
      const a=u+s*w/2
      p(k.slab,m.plain,a,height/2,.89,.18,height,.38,dark)
      p(cube,metal,a,height/2,1.083,.027,height,.016,bronze)
      for(const y of [.17,.86,height-.19])p(k.slab,metal,a,y,.89,.235,.13,.426,gold)
      p(k.garnet,metal,a,height,.89,.103,.306,.138,gold)
    }
    for(const y of [.23,height-.19])p(k.slab,m.plain,u,y,.78,w,.34,.26,oak)
    for(const y of [.44,height-.04])p(cube,metal,u,y,.8,w,.05,.284,bronze)
  }
  function sconce(p,u,y,d){
    p(k.slab,metal,u,y-.43,.471,.172,.89,.18,bronze)
    p(cube,metal,u,y-.556,d/2+.2,.091,.09,d-.34,gold)
    p(k.urn,metal,u,y-.53,d,.52,.91,.5,gold)
    p(drum,metal,u,y,d,.265,.066,.265,bronze)
  }
  // The eastern aisle links both existing portals.
  const aisle=at(3.8,0)
  aisle(plane,m.carpet,0,.014,-3.28,2.52,8.64,1,0xea8380,0,-PI/2)
  for(const s of sides){
    for(const edge of [1.07,1.15])aisle(cube,metal,edge*s,.019,-3.28,.026,.006,8.62,gold)
    banner(at(3.8,7.6*s,s>0?PI:0),-2.99,.98)
    banner(at(3.8,7.6*s,s>0?PI:0),2.99,.98)
    for(const i of [-2,-1,0])aisle(k.star,metal,1.11*s,.025,i*3.23,.105,.17,.09,gold,0,-PI/2)
  }

  // North trophy, with the guards above the downward blades.
  const blade=grid(4,3,(u,v)=>{
    const a=u*2-1,w=[.004,.77,1,.94][v*3]
    return [a*w,[0,.118,.94,1][v*3],(1-Math.abs(a))*.65]
  })
  north(k.ogive,m.plain,0,0,.49,2.66,7.67,.08,dark)
  north(k.archivolt,m.edge,0,0,.72,2.69,7.74,.305,stone)
  north(k.giltRib,metal,0,0,.79,2.69,7.74,.097,gold)
  moon(north,0,6.15,.84,.59)
  rack(north,0,4.49,2.96)
  for(let i=-3.5;i<=3.5;i++){
    const u=i*.535
    north(blade,metal,u,.5,1,.097,2.32,.09,0xe7eeff)
    north(k.garnet,metal,u,2.68,1.092,.089,.27,.087,bronze)
    north(cube,metal,u,2.83,1.044,.46,.088,.13,gold)
    north(drum,m.plain,u,3.09,1,.053,.5,.053,dark)
    north(k.garnet,metal,u,3.31,1,.093,.209,.14,gold)
    north(k.star,metal,u,.23,.932,.099,.127,.21,gold)
  }
  for(const i of [-1,0,1]){
    const u=i*1.36
    north(k.escutcheon,metal,u,3.56,.86,.63,1.87,.18,gold)
    north(k.escutcheon,m.plain,u,3.68,.88,.562,1.68,.15,navy)
    moon(north,u,4.82,.96,.246)
    north(k.star,metal,u,4.19,.972,.091,.193,.28,gold)
  }
  banner(north,-3.01,.888)
  north(cube,m.plain,0,4.71,.632,4.46,.114,.347,oak)
  block(-3.8,-6.81,4.76,.72,3.6)
  for(const s of sides){
    sconce(north,s*2.48,2.81,1.02)
    candles(x+s*2.48,h+2.85,Z-6.58,4,.19)
  }

  const round=new T.CylinderGeometry(1,1,1,32)
  // The south-east bay now opens directly onto the Candle Altar.
  for(const s of [-1]){
    const u=s*3.8
    windowBay(east,u,2.89)
    rack(east,u,3.94,2.58)
    east(cube,m.plain,u,1.67,.862,3.98,.17,.176,oak)
    for(const i of [-1,0,1]){
      const a=u+i*1.27
      east(round,metal,a,1.67,1,.635,.15,.635,gold,0,PI/2)
      east(round,m.plain,a,1.67,1.09,.58,.088,.58,navy,0,PI/2)
      moon(east,a,1.67,1.152,.243)
      for(let j=0;j<8;j++){
        const angle=j*PI/4
        east(k.star,metal,a+.5*cos(angle),1.67+.5*sin(angle),1.14,.047,.068,.18,gold,0,0,angle)
      }
    }
    block(6.73,u,.67,4.23,2.92)
    for(const a of [-2.39,2.39]){
      sconce(east,u+a,3.11,.78)
      candles(X+6.82,h+3.15,Z+u+a,3,.174)
    }
  }
  for(const [u,y] of [[-1.06,0],[0,0],[0,.99],[1.06,0]]){
    east(cube,m.plain,u,y+.49,1.01,.97,.96,.86,dark)
    for(let j=-2;j<=2;j++)east(cube,m.plain,u+j*.18,y+.48,1.45,.168,.87,.034,j%2?oak:0x703820)
    for(const s of sides){
      east(cube,metal,u+s*.421,y+.494,1.025,.069,.99,.961,bronze)
      east(cube,m.plain,u,y+.49+s*.414,1.49,1,.098,.09,oak)
    }
    east(cube,m.plain,u,y+.49,1.5,.097,1.028,.078,oak,0,0,.785)
    for(const a of sides)for(const b of sides)east(round,metal,u+.399*a,y+.49+.405*b,1.545,.034,.018,.034,gold,0,PI/2)
  }
  for(let j=0;j<5;j++)east(ring,m.plain,-1.06,1.021+.074*j,1,.348,.348,1.27,j%2?0xab7845:0xe3a45b,0,PI/2)
  block(6.55,0,1.05,3.16,2)

  // West: forged axe blades with a concave cutting edge and a rear hook.
  const profile=new T.Shape()
  profile.moveTo(0,0)
  profile.quadraticCurveTo(-.21,.04,-.26,-.18)
  profile.quadraticCurveTo(-.36,.14,-.25,.45)
  profile.quadraticCurveTo(-.22,.22,0,.27)
  profile.lineTo(.19,.23)
  profile.lineTo(.252,-.02)
  profile.quadraticCurveTo(.108,.117,0,0)
  const axe=new T.ExtrudeGeometry(profile,{depth:.039,bevelThickness:.017,bevelSize:.015,bevelSegments:1,curveSegments:6})
  for(const s of sides){
    const u=s*3.21
    rack(west,u,3.12,5.82)
    block(-6.62,-u,.94,3.52,6)
    banner(west,5.84*s,.66)
    sconce(west,6.56*s,2.2,.87)
    candles(X-6.73,h+2.24,Z-6.56*s,4,.17)
    west(cube,metal,u,2,.799,3.12,.107,.201,bronze)
    for(let j=-2;j<=2;j++){
      const a=u+j*.586,b=4.89-.12*Math.abs(j)
      west(drum,m.plain,a,b/2+.22,1.06,.052,b-.36,.052,oak)
      west(axe,metal,a,b,1.04,.84,1,1,steel)
      west(k.garnet,metal,a,b-.11,1.08,.083,.822,.084,steel)
      for(const y of [.58,2,b-.11])west(k.ferrule,metal,a,y,1.06,.082,.198,.082,gold)
      west(k.pennon,m.plain,a+.046,b-1.48,1.16,.137,1.31,.43,wine,0,0,.068)
      west(k.star,metal,a,.23,.946,.088,.148,.18,gold)
    }
  }

  // Empty parade armour, scaled from the keep's plate components.
  const suit=at(-6.22,0,PI/2)
  block(-6.22,0,1.62,2.08,5.57)
  for(const [y,w,b,c] of [[.121,2.08,.242,stone],[.61,1.84,.76,iron],[1.05,2,.15,stone],[1.16,1.79,.083,gold]]){
    suit(k.slab,m.edge,0,y,0,w,b,w*.77,c)
  }
  moon(suit,0,.61,.742,.26)
  for(const s of sides){
    suit(k.star,metal,s*.62,.61,.73,.113,.184,.31,gold)
    candles(X-5.79,h+1.203,Z+s*.685,4,.126)
    const a=.295*s
    suit(drum,m.plain,a,1.993,0,.142,1.36,.145,iron)
    suit(k.escutcheon,metal,a,2.376,.24,.208,.583,.117,bronze)
    suit(k.escutcheon,metal,a,2.411,.259,.181,.527,.099,iron)
    suit(k.garnet,metal,a,1.402,.188,.073,.57,.106,bronze)
    suit(drum,metal,s*.502,3.741,0,.161,.452,.153,iron,0,0,PI/2)
    suit(drum,metal,s*.749,3.114,0,.11,.744,.11,iron)
    suit(k.helm,metal,a,1.21,.135,.145,.229,.252,steel)
    suit(k.gorget,metal,a,1.44,0,.124,.454,.125,steel)
    suit(k.helm,metal,a,2.063,.098,.161,.23,.176,iron,0,PI/2)
    suit(ring,metal,a,2.06,.209,.202,.209,.673,gold)
    suit(drum,metal,a,2.454,0,.186,.657,.192,steel)
    for(const y of [1.46,1.97,2.35])suit(k.binding,metal,a,y,0,.197,.044,.213,gold)
    for(const y of [3.63,3.82]){
      suit(k.pauldron,metal,s*.671,y,0,.193,.194,.219,steel,0,0,.27*s)
      suit(k.binding,metal,s*.671,y,0,.27,.046,.367,gold,0,0,.27*s)
    }
    suit(drum,metal,s*.716,3.456,0,.142,.581,.15,iron,0,0,.124*s)
    suit(k.gorget,metal,s*.751,2.833,.055,.107,.35,.11,steel)
    suit(k.binding,metal,s*.751,3.224,.055,.186,.051,.182,gold)
    suit(k.helm,metal,s*.751,2.862,.064,.104,.227,.126,iron,0,0,PI)
  }
  suit(drum,m.plain,0,4.087,0,.237,.79,.238,0x191628)
  suit(k.gorget,metal,0,3.91,0,.185,.184,.182,iron)
  suit(k.keel,metal,0,2.61,0,.136,.201,.213,gold)
  suit(k.binding,metal,0,2.602,0,.47,.217,.406,iron)
  for(const [g,y] of [[k.cuirass,2.58],[k.fauld,2.911],[k.breastplate,3.19],[k.gorget,3.71],[k.helm,4.464],[k.cheek,4.12],[k.visorLip,4.12],[k.visorSlit,4.431]]){
    suit(g,metal,0,y,0,.221,.221,.221,g===k.visorSlit?0x080714:g===k.visorLip?gold:g===k.cheek||g===k.fauld?iron:steel)
  }
  for(const [y,w] of [[2.61,.475],[2.93,.414],[3.22,.456],[4.12,.345],[4.465,.307]]){
    suit(k.binding,metal,0,y,.029,w,.041,w*.939,gold)
  }
  suit(k.garnet,metal,0,4.14,.359,.039,.264,.058,gold)
  suit(k.visorSlit,m.plain,0,4.397,.027,.231,.443,.228,0x0a0815)
  suit(drum,metal,0,3.588,.472,.234,.114,.234,iron,0,PI/2)
  moon(suit,0,3.588,.545,.164)
  suit(k.crest,metal,0,4.47,0,.248,.25,.278,gold,PI/2)
  const plume=tube([[0,0,0],[-.16,.302,-.06],[-.52,.36,-.12],[-.87,.054,-.18],[-1.01,-.069,-.22]],.071)
  for(const s of [-1,0,1])suit(plume,m.plain,0,4.73,0,1,.99,.98,s===0?wine:0x76132d,0,0,s*.172)

  // South workbench. Keep the stool outside the approach to the stair.
  windowBay(south,0,2.29)
  const bench=at(-3.8,5.98,PI)
  block(-3.8,5.98,5.82,1.47,1.24)
  for(const s of sides){
    for(const t of sides){
      bench(k.slab,m.plain,s*2.56,.55,t*.48,.265,1.1,.258,oak)
      for(const y of [.138,.89])bench(cube,metal,s*2.56,y,t*.48,.291,.123,.277,bronze)
    }
    bench(cube,m.plain,0,.341,s*.48,5.23,.163,.156,dark)
    bench(k.urn,metal,s*2.35,1.23,-.29,.885,.81,.885,gold)
    candles(x+s*2.35,h+1.7,Z+6.27,4,.163)
  }
  for(let i=-2;i<=2;i++)bench(k.slab,m.plain,0,1.13,i*.291,5.82,.203,.284,i%2?0x73361c:oak)
  for(const u of [-2.616,2.616])bench(k.slab,metal,u,1.139,0,.164,.214,1.476,bronze)
  bench(k.pennon,m.plain,1.12,.17,.77,.374,1.054,.164,wine)
  moon(bench,1.12,.572,.791,.177)
  bench(k.slab,m.plain,-1.414,1.253,.284,.845,.022,.611,0xffdfa1,-.218)
  for(const r of [.102,.151])bench(ring,metal,-1.41,1.277,.28,r,r,.199,bronze,0,PI/2)
  for(const a of [-1.81,-1.01])bench(drum,m.plain,a,1.309,.276+(a+1.41)*.214,.064,.68,.064,0xffcb7b,-.218,PI/2)
  bench(ring,metal,-1.41,1.276,.28,.21,.21,.31,bronze,0,PI/2)
  bench(k.star,metal,-1.41,1.278,.28,.145,.153,.31,bronze,0,-PI/2)
  bench(blade,metal,-1.17,1.253,-.182,.111,2.16,.126,0xeeeaff,0,-PI/2,-PI/2)
  for(let j=0;j<4;j++)bench(drum,metal,1.117+j*.11,1.307,-.182,.068,.024,.068,bronze,0,0,PI/2)
  for(const u of [-2.46,2.46])for(const v of [-.503,.503])bench(drum,metal,u,1.239,v,.047,.023,.047,gold)
  for(let i=0;i<2;i++){
    const a=-2.28+i*.231
    bench(drum,m.plain,a,1.326,.163,.096,.768,.096,0xe4b574,-.25,PI/2)
    bench(drum,metal,a,1.326,.163,.098,.093,.098,bronze,-.25,PI/2)
  }
  bench(cube,metal,.974,1.311,-.182,.093,.136,.647,gold)
  bench(drum,m.plain,1.292,1.307,-.182,.066,.567,.066,dark,0,0,PI/2)
  bench(k.helm,metal,1.563,1.31,-.182,.067,.105,.061,gold,0,0,-PI/2)
  bench(drum,m.plain,1.89,1.314,.189,.061,.97,.061,oak,-.6,PI/2)
  bench(drum,metal,1.674,1.314,.501,.074,.11,.074,gold,-.6,PI/2)
  bench(k.slab,metal,2.15,1.362,-.191,.55,.25,.225,iron,-.6)
  const stool=at(-3.48,4.73)
  block(-3.48,4.73,.84,.84,.72)
  for(const s of sides)for(const t of sides)stool(drum,m.plain,.234*s,.317,.234*t,.056,.65,.056,oak,0,-t*.173,s*.173)
  stool(ring,metal,0,.296,0,.331,.331,.943,bronze,0,PI/2)
  stool(round,m.plain,0,.651,0,.426,.134,.426,oak)
  stool(ring,metal,0,.65,0,.428,.428,1.47,gold,0,PI/2)

  // Quadripartite vaults. The four diagonal ribs meet at the existing bosses,
  // below the ceiling at 8.4: the Counterseal Lodge floor lies right on top.
  const center=at(0,0)
  // Twin bronze seams echo the vault on the floor, below the runner.
  for(const s of sides)for(const t of sides){
    const a=s*3.8,b=t*3.8
    for(const r of [-PI/4,PI/4]){
      center(cube,m.plain,a,.004,b,10.11,.005,.108,iron,r)
      center(cube,metal,a,.008,b,10.11,.003,.026,bronze,r)
    }
    center(drum,metal,a,.008,b,.181,.006,.181,bronze)
    center(k.star,metal,a,.012,b,.134,.134,.021,gold,0,-PI/2)
  }
  const ribs=join(sides.flatMap(a=>sides.map(b=>tube([[a*3.49,5.62,b*3.49],[a*3.07,6.86,b*3.07],[a*1.87,7.83,b*1.87],[0,8.24,0]],.117,8,16))))
  for(const s of sides)for(const t of sides){
    center(ribs,m.edge,3.8*s,0,3.8*t,1,1,1,stone)
    center(ribs,metal,3.8*s,-.099,3.8*t,.991,1,.991,bronze)
    center(k.clusteredPier,m.stone,s*7.19,0,t*7.19,.359,5.74,.359,stone)
    center(k.abacus,metal,s*7.19,5.57,t*7.19,.402,.246,.402,gold)
  }
  for(const p of [west,east,at(0,-7.6),at(0,7.6,PI)]){
    p(k.clusteredPier,m.stone,0,0,.486,.33,5.84,.33,stone)
    p(k.abacus,metal,0,5.58,.486,.389,.27,.389,gold)
    for(const s of sides)p(k.lancetHood,m.edge,3.8*s,5.76,.472,3.47,2.27,.217,stone)
  }
  center(k.clusteredPier,m.stone,0,0,0,.46,8.4,.46,stone)
  for(const y of [.166,.489,5.35,5.61,8.27])center(k.abacus,y===.166?m.edge:metal,0,y-.125,0,.54,.23,.54,y===.166?stone:gold)
  block(0,0,1.13,1.13,9)
  chandelier(X,h+5.47,Z,1.33)
}
