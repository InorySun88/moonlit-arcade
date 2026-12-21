import {PI,tau,grid,sin,cos} from './geometry.js'

const sides=[-1,1],q=PI/2
const gold=0xffcf78,brass=0xc58944,bronze=0x8e5429,ink=0x241c25,ash=0x717997,stone=0x47495d,pearl=0xb3b4be
const white=0xffffff,parchment=0xf5d9a7

// The actual library transfer is the centre of the north return.
export function libraryDoor({layout,craft,kit:k,m,cube,drum}){
  const {at,window,medallion,candlestand,standard,drop,wire,hoop,hot,timber,inlay,panel}=craft
  const {x,h,z,angle}=layout.walls.find(e=>e.port?.room===20)
  const p=at(x,h,z,angle+PI),metal=m.bronze
  p(cube,m.stone,0,9.585,0,7.63,19.23,.604,stone,0,0,0,156)
  window(p,1,0,8.171,.414,5.931,9.621)
  p(k.ogive,m.plain,0,.097,.529,2.664,9.016,.219,ink)
  p(k.ogive,metal,0,4.698,.607,2.369,4.097,.277,bronze)
  p(k.tracery,metal,0,4.687,.669,2.223,3.932,.151,gold)
  for(const [w,H,d] of [[2.86,4.971,.85],[2.539,4.621,1.006],[2.339,4.124,1.121]]){
    p(k.archivolt,m.edge,0,4.779,d,w,H,d-.312,ash,0,0,0,114)
    p(k.giltRib,metal,0,4.779,d+.031,w,H,.143,gold,0,0,0,83)
  }
  p(cube,m.edge,0,.073,.886,5.762,.138,1.54,pearl)
  p.block(0,.586,4.781,1.161,5.66)
  for(const s of sides){
    p(timber,inlay,1.166*s,2.531,.662,2.321,4.889,.313,parchment)
    for(let j=0;j<3;j++){
      const v=1.021+1.501*j
      panel(p,j===1?7:8,1.182*s,v,.823,1.864,1.376,white)
      for(const d of sides)p(drop,metal,s*1.182+d*.821,v,.86,.048,.067,.061,gold)
      const y=.284+j*1.492
      p(cube,metal,1.164*s,y,.859,2.313,.084,.101,brass)
      p(cube,metal,2.058*s,y+.37,.863,.743,.143,.103,gold)
      p(drum,metal,2.347*s,y+.37,.894,.093,.448,.093,brass)
      p(k.star,metal,1.731*s,y+.372,.941,.161,.156,.087,gold)
    }
    for(const u of [.053,.198,2.175,2.349])p(cube,metal,u*s,2.521,.855,.068,4.813,.127,gold)
    p(drop,metal,s*.403,2.174,.916,.177,.263,.158,gold)
    p(wire,metal,s*.403,1.97,1.031,.229,.262,.946,gold)
    for(const u of [2.602,3.065,3.55]){
      p(k.clusteredPier,m.edge,s*u,0,.674,.254,4.781,.266,ash)
      for(const v of [.17,.418,4.482,4.716])p(k.abacus,metal,s*u,v,.68,.312,.179,.359,brass)
    }
    p(k.pinnacle,m.edge,3.15*s,4.832,.767,.537,4.52,.554,pearl)
    p(k.cornerShaft,metal,3.523*s,4.732,.432,.153,12.88,.176,brass)
    p.block(3.078*s,.528,1.354,1.036,7.674)
    standard(p,3.014*s,2.943,1.304,4.492,1,1.034)
    candlestand(p,3.036*s,0,1.841,2.07)
    p.block(3.036*s,1.837,.911,.894,2.919)
  }
  p(cube,metal,0,4.898,.85,4.768,.169,.419,gold)
  medallion(p,14,0,6.223,.887,1.097)
  p(hoop,m.glow,0,6.223,.977,.511,.511,.191,hot)
  p(k.moon,metal,0,6.224,.995,.444,.441,.412,gold)
  p.light(0,3.617,2.291)
}

// The three south bays are one room. The middle one returns to the avenue,
// so the surveyor's benches turn into the two short walls of the porch.
export function bronzeDoor({layout,craft,kit:k,m,cube,drum}){
  const {at,relief,window,medallion,standard,orrery,cabinet,candlestand,scrollBin,chart,
    candle,folio,drop,wire,hoop,hot,timber,inlay,panel}=craft
  const metal=m.bronze
  const {x,h,z,angle}=layout.walls.find(e=>e.port?.room===1)
  const p=at(x,h,z,angle+PI)
  // The opposite side of the screen is open to the nave. Frame its three
  // walkable bays on the existing piers, just under the high glass.
  const screen=p.offset(0,0,7.6,PI)
  for(const u of [-7.6,0,7.6]){
    const height=u?9.11:9.86
    screen(k.spandrel,m.stone,u,0,.25,3.162,height,.42,stone,0,0,0,112)
    screen(k.archivolt,m.edge,u,0,.573,3.174,height,.483,pearl,0,0,0,107)
    screen(k.giltRib,metal,u,0,.635,3.141,height,.093,gold,0,0,0,73)
    screen(cube,m.edge,u,10.31,.185,7.6,1.223,.693,ash)
    for(const y of [9.749,10.854])screen(cube,metal,u,y,.537,7.6,.068,.112,brass)
    medallion(screen,u?14:15,u,10.328,.681,u?.747:1.092)
    for(const s of sides){
      const leg=u+3.26*s
      screen(k.cornerShaft,m.edge,leg,0,.456,.144,6.54,.167,pearl)
      for(const y of [.053,1.44,6.422])screen(k.abacus,metal,leg,y,.46,.247,.181,.224,brass)
      screen(k.tracery,metal,u+2.394*s,7.763,.405,.652,1.878,.086,brass)
      for(const x of [1.557,2.173,2.789,3.405])screen(k.star,metal,u+x*s,10.31,.615,.155,.199,.051,gold)
    }
  }
  // The two faces meet at the real avenue sill. The player can see down
  // the steps through the parted leaves. Only G crosses the scene seam.
  p(cube,m.stone,0,10.06,0,7.63,4.31,.64,stone,0,0,0,158)
  p(k.spandrel,m.stone,0,0,.12,3.18,7.91,.63,stone,0,0,0,129)
  for(const [a,d,w,H] of [[3.94,.48,2.99,4.46],[3.98,.59,2.76,4.1],[4.06,.68,2.55,3.7]]){
    p(k.archivolt,m.edge,0,a,d,w,H,d-.17,stone,0,0,0,115)
    p(k.giltRib,metal,0,a,d+.03,w,H,.14,gold,0,0,0,83)
  }
  p(k.ogive,metal,0,4.12,.97,2.5,3.61,.18,bronze,0,0,0,88)
  for(let i=0;i<40;i++){
    const a=i*tau/40
    const edge=Math.min(2.23/(Math.abs(sin(a))+.01),cos(a)<0?1.29/-cos(a):1.66-.298*Math.abs(sin(a)))
    const len=edge-(i%2?.57:.68),d=edge-len/2
    p(cube,metal,sin(a)*d,5.81+cos(a)*d,1.013,.041,len,.058,gold,0,0,-a)
  }
  medallion(p,14,0,5.81,1.056,.95)
  p(hoop,m.glow,0,5.81,1.08,.407,.407,.15,hot)
  p.light(0,5.81,2.13)
  p(cube,metal,0,4.41,.94,4.85,.154,.41,gold)
  p(cube,m.edge,0,.059,.68,5,.118,1.06,ash)
  p(cube,m.carpet,0,.012,-3.82,3.21,.014,7.69,white)
  for(const s of sides){
    // Separate bronze leaves, convex at the figures and recessed between the frames.
    const leaf=grid(16,28,(u,v)=>{
      const body=Math.max(0,1-((u-.5)*2.65)**2-((v-.54)*2.57)**2)
      const fold=sin(14*u+v*4)*.01
      return [u-.5,v,body*(.11+fold),(u+(s>0?1:0))/2,v]
    })
    const door=p.offset(2.46*s,0,.37,-1.322*s)
    door(cube,metal,-s*1.18,2.22,0,2.36,4.31,.346,bronze,0,0,0,118)
    door(leaf,relief,-s*1.18,.098,.179,2.28,4.259,1,white,0,0,0,83)
    for(const u of [.041,2.319]){
      door(cube,metal,-u*s,2.22,.212,.063,4.27,.116,gold)
      for(let i=0;i<10;i++)door(drop,metal,-u*s,.23+i*.438,.27,.043,.058,.05,brass)
    }
    for(const y of [.148,.916,4.31])door(cube,metal,-s*1.18,y,.213,2.27,.064,.09,brass)
    for(const y of [.59,2.38,3.94]){
      door(drum,metal,0,y,.24,.093,.28,.093,brass)
      door(cube,metal,-s*.222,y,.239,.52,.062,.071,brass)
      door(drop,metal,-s*.416,y,.277,.135,.089,.051,gold)
    }
    door(drop,metal,-s*2.01,1.85,.283,.126,.16,.15,gold)
    door(wire,metal,-s*2.01,1.717,.402,.153,.18,.63,gold)
    // The winged jambs open onto the nave. Echo the gold inlay up the
    // sides of the two bronze runners at the height of a human hand.
    const frame=p.offset(s*2.85,0,6.28,-s*q)
    frame(cube,metal,0,3.601,0,1.91,7.202,.314,bronze,0,0,0,102)
    frame(leaf,relief,0,.259,.184,1.79,6.583,.795,white,0,0,0,52)
    for(const t of sides){
      frame(k.cornerShaft,metal,t*.933,0,.178,.145,7.46,.166,brass)
      frame(cube,m.glow,t*.81,3.518,.269,.027,6.716,.047,hot)
      frame(k.abacus,metal,t*.933,.66,.181,.21,.185,.211,gold)
    }
    frame.block(0,.116,2.1,.591,7.3)
    p(s>0?k.pinion:k.leftPinion,metal,2.641*s,3.82,5.994,1.32,4.59,.82,brass,0,0,-s*.306)
    p(s>0?k.rachis:k.leftRachis,metal,2.641*s,3.82,5.876,1.32,4.59,.82,gold,0,0,-s*.306)
    p(cube,m.glow,s*1.654,.047,7.219,.054,.019,9.058,hot)
    p.light(s*2.57,1.73,5.71)
    for(const [u,d,w] of [[2.56,.85,.226],[2.94,.67,.335],[3.42,.42,.47]]){
      p(k.clusteredPier,m.edge,s*u,0,d,w,4.37,w,ash)
      for(const y of [.05,.31,3.94,4.22])p(k.abacus,metal,u*s,y,d,w*1.27,.178,w*1.27,y===.31?gold:brass)
    }
    p(k.clusteredPier,m.edge,s*3.51,4.33,.344,.328,9.72,.328,ash)
    p(k.pinnacle,m.edge,s*3.18,4.3,.847,.424,3.2,.41,pearl)
    p(k.crownMark,metal,s*3.1,4.42,1.26,.37,.46,.14,gold)
    p.block(s*3.12,.75,1.5,1.04,4.63)
    candlestand(p,s*2.92,0,1.78,2.03)
    p.block(s*2.92,1.78,.83,.79,2.82)
    const u=s*4.88
    standard(p,u,1.98,1.13,4.54,s<0?0:1,1.62)
    p(drum,metal,u,3.38,.898,.06,6.76,.06,brass)
    p(k.plinth,metal,u,0,1.008,.472,.25,.472,bronze)
    for(const level of [.33,1.47,6.66])p(drum,metal,u,level,1.008,.147,.102,.147,gold)
    p(k.grilleSpike,metal,u,6.71,1.008,1.13,1.43,1.13,gold)
    p.block(u,1.008,.92,.92,6.8)
    // Narrow side lights leave the skyline visible through both arches.
    for(let i=-1;i<=1;i++)window(p,i?1:0,s*7.6+i*1.737,5.06,.14,1.58,i?5.55:7.18)
    for(const y of [1.02,4.92])p(cube,m.edge,s*7.6,y,.16,6.11,.24,.61,ash)
    for(let i=-1;i<=1;i++){
      const u=s*7.6+i*1.737
      p(k.archivolt,m.edge,u,1.054,.176,.814,3.841,.23,pearl)
      p(k.giltRib,metal,u,1.054,.213,.81,3.841,.087,gold)
      p(k.tracery,m.edge,u,1.061,.118,.801,3.814,.102,ash)
      p(k.star,metal,u,4.412,.182,.157,.183,.091,gold)
    }
    for(const dx of [-.869,.869]){
      p(k.cornerShaft,m.edge,s*7.6+dx,1.116,.071,.114,3.834,.161,pearl)
      for(const y of [1.12,3.371,4.793])p(k.abacus,metal,s*7.6+dx,y,.099,.168,.157,.167,brass)
    }
    for(const dir of sides){
      const leg=s*7.6+dir*2.68
      p(k.clusteredPier,m.edge,leg,0,.19,.237,5,.237,ash)
      for(const y of [.08,1.19,4.61])p(drum,metal,leg,y,.18,.26,.143,.26,brass)
    }
    const bay=s*7.6
    cabinet(p,bay,.851,2.72,1.064,1.151)
    p.block(bay,.851,2.92,1.371,2.96)
    if(s>0)orrery(p,bay,1.064,.934,.771)
    else folio(p,bay,1.064,.991,1.61,.783)
    for(const dir of sides){
      const a=bay+1.143*dir
      candle(p,a,1.064,.699,.573)
      p.candles(a,1.064,1.143,3,.206)
    }
    const side=p.offset(s*11.4,0,3.8,-s*q)
    for(let i=-1;i<=1;i++)window(side,i?1:s<0?0:2,i*1.895,3.68,.473,1.775,i?6.64:8.07)
    cabinet(side,0,1.044,5.71,1.14,1.24,5)
    side.block(0,1.06,5.94,1.52,3.64)
    for(const dir of sides){
      candlestand(side,dir*3.36,0,1.954,1.87)
      side.block(dir*3.36,1.954,.71,.71,2.69)
    }
    if(s<0){
      chart(side,4,-1.98,1.36,.9,1.372,1.51)
      // Rack of dividers, plumb lines and gauges.
      side(timber,inlay,0,2.34,.77,2.31,2.13,.213,white)
      for(const y of [1.33,3.28])side(cube,metal,0,y,.913,2.36,.076,.109,gold)
      for(let j=-1;j<=1;j++){
        const u=j*.685,length=1.16-.13*j
        side(drop,metal,u,3.036,.99,.093,.096,.11,gold)
        for(const d of sides)side(cube,metal,u+d*.116,3.06-length/2,.998,.048,length,.063,gold,0,0,d*.216)
        side(wire,metal,u,3.083,1.047,.081,.087,.53,brass)
      }
      orrery(side,1.99,1.14,1.2,.676)
      scrollBin(side,-2.2,0,2.26)
      side.block(-2.2,2.26,.73,.73,1.71)
    }else{
      orrery(side,-1.946,1.14,1.25,.881)
      chart(side,6,.15,1.37,1.02,1.96,1.52)
      chart(side,5,2.081,1.34,.83,1.22,1.77)
      panel(side,4,-.056,1.155,1.314,1.337,.702,white,0,-q)
      scrollBin(side,2.2,0,2.26)
      side.block(2.2,2.26,.74,.74,1.6)
    }
    for(let j=0;j<3;j++){
      const u=-s*1.439+j*.24
      candle(side,u,1.14,1.526,.23+.16*sin(j*4))
      side(drum,m.plain,s*(1.362+.13*j),1.21+j*.13,1.479,.073,.82,.073,parchment,0,0,q)
    }
    side.light(0,2.08,2.25)
    p(cube,metal,s*6.18,.017,3.8,7.71,.017,.056,brass)
    for(const d of [1.1,6.5])p(cube,metal,s*5.66,.025,d,8.05,.014,.054,gold)
    for(const v of [1.14,6.46]){
      p(k.star,metal,s*2.73,.039,v,.362,.362,.094,gold,0,-q)
      p(hoop,metal,s*2.73,.043,v,.386,.386,1,gold,0,-q)
    }
    p(cube,metal,s*2.73,.021,3.8,.055,.017,5.33,brass)
  }
  medallion(p,12,0,.052,3.8,2.407,-q)
  p(hoop,metal,0,.048,3.8,2.53,2.53,1,brass,0,-q)
}

// The nave is a continuous volume. Bay coordinates refer to the shared
// 7.6 m grid, so adjacent rooms can share an arcade or a row of pews.
export function naveFittings({layout,craft,kit:k,m,cube,drum},models){
  const {at,standard,angel,lectern,medallion,pavement,orrery,cabinet,candle,folio,window,
    timber,velvet,inlay,panel,hoop,drop,chart}=craft
  const {archive,confessional,vigil,scrolls,pipes,stall,candelabrum}=models
  const metal=m.bronze,navy=0x1e315b,wine=0x771f33,bay=7.6
  const h=layout.zones.get(0).h,choir=layout.zones.get(7).h
  const site=(i,j,r=0)=>at(i*bay,j>=20?choir:h,-(43+j)*bay,r)
  function fit(i,j,r,model,banner=0){
    const p=site(i,j,r)
    p.banner=banner
    p.crest=banner===1?k.crownMark:k.star
    p.color=banner===1?wine:navy
    p.id=Math.round(j)
    const [w,d,H]=model(p)
    p.block(0,0,2*w,2*d,H)
  }
  function psalter(p){
    cabinet(p,0,0,4.42,1.28,1.64,4)
    chart(p,5,0,1.561,-.347,1.733,1.856)
    for(const s of sides){
      craft.lilies(p,s*1.659,1.289,-.168)
      p.candles(s*1.077,1.29,.511,4,.291)
    }
    return [2.317,.928,3.613]
  }
  function atlas(p){
    cabinet(p,0,0,4.07,1.292,1.66,4)
    orrery(p,0,1.293,0,1.24)
    for(const s of sides)candle(p,s*1.671,1.297,0,.664)
    p.light(2.32)
    return [2.155,1.263,4.3]
  }
  // The ends of an open arcade sit on the four-bay junctions. A broad
  // aisle is always left clear at the centre, even below a hanging light.
  function arcade(p,w,H){
    for(const s of sides){
      const x=s*w
      p(k.clusteredPier,m.edge,x,0,0,.438,H,.438,ash,0,0,0,95)
      p(k.plinth,m.edge,x,0,0,.621,.68,.621,stone)
      for(const y of [.181,.682,H-.276])p(k.plinth,metal,x,y,0,.589,.132,.589,brass)
      p.block(x,0,1.224,1.224,H)
    }
    p(k.archivolt,m.edge,0,H-.81,.35,w,4.997,.701,ash,0,0,0,99)
    for(const s of sides)p(k.giltRib,metal,0,H-.81,.39*s,w,5.038,.086,gold,s<0?PI:0,0,0,65)
    p(cube,m.edge,0,H+4.367,0,w*2+.37,.494,1.041,pearl,0,0,0,94)
    p(cube,metal,0,H+4.111,0,w*2+.296,.061,1.093,brass,0,0,0,81)
    for(const s of sides){
      const u=w*s
      p(k.pinnacle,m.edge,u,H+4.548,0,.613,3.9,.606,stone,0,0,0,81)
      p(k.pinnacle,metal,u,H+7.878,0,.138,1.059,.138,gold)
      p(k.giltRib,metal,3.8*s,H+4.494,.091,3.798,4.093,.171,brass,0,0,0,64)
    }
    p(k.pinnacle,m.edge,0,H+4.417,0,.422,5.668,.42,ash,0,0,0,73)
    const y=H-.13
    p(drum,metal,0,y+2.14,0,.051,4.53,.051,brass)
    for(const sign of sides)p(hoop,metal,0,y+.091*sign,0,1.237,1.237,1,gold,0,-q)
    for(let i=0;i<8;i++){
      const a=i*tau/8,x=1.164*sin(a),z=1.164*cos(a)
      p(cube,metal,x*.5,y,z*.5,.081,.081,1.21,brass,a)
      p(drop,metal,x,y-.17,z,.077,.211,.077,gold)
      p(drum,m.plain,x,y+.213,z,.064,.413,.064,parchment)
      p(drop,m.glow,x,y+.49,z,.074,.174,.074,craft.hot)
    }
    p.light(0,y+.41,0)
  }
  function endChapel(p,banner,glass,model){
    for(const s of sides){
      const x=s*3.214
      p(k.clusteredPier,m.edge,x,0,.852,.356,12.54,.373,stone)
      for(const y of [.057,4.031,9.284])p(k.abacus,metal,x,y,.852,.472,.28,.48,brass)
      standard(p,x,2.692,1.436,5.844,banner,1.834)
      craft.candlestand(p,x,0,1.973)
      p.block(x,1.42,1.02,1.92,8.53)
    }
    p(cube,m.stone,0,5.95,.768,6.49,11.9,.443,stone)
    if(model===vigil||model===archive||model===atlas){
      for(let i=-1;i<=1;i++)window(p,i?1:glass,i*1.634,2.114,1.053,1.47,i?7.767:9.122)
    }else window(p,glass,0,1.391,1.046,4.791,10.33)
    const a=p.offset(0,0,2.186)
    a.id=glass
    a.color=banner===1?wine:navy
    a.crest=k.star
    const [w,d,H]=model(a)
    a.block(0,0,w*2,d*2,H)
  }

  // Hang the nave lanterns from timber crosses between the clustered piers.
  // Leave the central span clear along the bell and its moving rings.
  function corona(p,width,top,y,scale,cloth){
    p(timber,inlay,0,top,0,2*width,.379,.427,white,0,0,0,87)
    for(const s of sides){
      p(cube,metal,0,top+s*.151,0,2*width,.041,.451,gold,0,0,0,77)
      p(timber,inlay,s*(width-1.867),top-1.817,0,5.308,.279,.32,white,0,0,-s*.785,71)
      standard(p,s*(width-1.443),top-4.973,.366,4.937,cloth,1.741)
    }
    p(cube,metal,0,(top+y)/2,0,.073,top-y,.074,brass,0,0,0,86)
    for(const k of [1,.61]){
      const r=k*scale,v=y+(1-k)*2
      for(const d of [0,.122])p(hoop,metal,0,v+d,0,r,r,1,gold,0,-q,0,57)
      for(let i=0;i<12;i++){
        const a=i*tau/12,x=r*.974*sin(a),z=r*.974*cos(a)
        if(i%3===0){
          p(cube,metal,.5*x,v+.899,.5*z,.047,Math.hypot(r,1.8),.048,brass,a,-Math.atan(r/1.8),0,51)
          p(drop,metal,x,v-.17,z,.109,.245,.113,gold)
        }
        p(cube,m.plain,x,v+.279,z,.091,.342,.098,parchment,a,0,0,41)
        p(drop,m.glow,x,v+.556,z,.077,.135,.076,craft.hot,0,0,0,46)
      }
    }
    p.light(0,y+.506,0)
  }
  // The choir stair divides the Gospel and Epistle aisles all the way to
  // the upper landing. The side chapels stop just under its sloping soffit.
  const ramp=grid(1,1,(u,v)=>[(u-.5)*6*bay,v*u*(choir-h),0])
  function stairAisle(s){
    site(.5*s,16.5,q)(ramp,m.stone,0,0,0,1,1,1,stone,0,0,0,118)
    for(let j=15;j<=19;j++){
      const p=site(.5*s,j,s*q),H=(j-14)*4.48-1.977
      const w=j===15?1.946:2.61
      p(k.ogive,m.plain,0,.12,.042,w,H,.112,j===15?stone:ink)
      p(k.archivolt,m.edge,0,.119,.279,w,H,.288,ash,0,0,0,83)
      p(k.giltRib,metal,0,.122,.306,w,H,.154,gold,0,0,0,67)
      for(const t of sides){
        p(k.cornerShaft,m.edge,3.495*t,0,.223,.266,H,.247,pearl)
        for(const y of [.132,H-.412])p(k.abacus,metal,3.495*t,y,.261,.34,.299,.333,brass)
      }
      if(j===15)continue
      if(j===18)window(p,s>0?0:1,0,1.012,.169,4.811,H-1.163)
      else{
        p(k.tracery,metal,0,.263,.163,w-.029,H-.137,.133,brass)
        standard(p,0,H*.273,.423,H*.486,s>0?5:1,2.138)
      }
      const a=p.offset(0,0,1.564)
      const model=j===17?s>0?psalter:vigil:j===18?s>0?scrolls:lectern:archive
      a.id=s<0?10:11
      a.crest=s<0?k.star:k.sun
      a.color=s>0?navy:wine
      const [width,depth,height]=model(a)
      a.block(0,0,2*width,2*depth,height)
    }
  }
  // Four confessionals behind twin lecterns, candle banks and the side shrines.
  pavement(site(0,1),12,2.737,6.921)
  for(const s of sides){
    const r=-s*q
    for(const j of [.5,1.5])fit(s*1.5,j,r,confessional)
    fit(s*.7,1.5,r,lectern)
    fit(s*3.5,.5,PI,angel)
    fit(s*3.5,1.5,0,vigil)
    fit(s*4.5,.5,r,archive)
    fit(s*5.5,1.5,r,scrolls)
    endChapel(site(6.5*s,1,r),1,0,lectern)
    const p=site(.5*s,-.5)
    for(const y of [.212,3.637,7.5])p(k.abacus,metal,0,y,0,.854,.219,.854,brass)
    standard(p,0,2.14,.989,5.34,0,1.863)
    standard(p,0,2.14,-.989,5.34,0,1.863)
    for(const j of [1.5,3.5,5.5,7.5,9.5,13.5,15.5,17.5,19.5,21.5,23.5,26.5]){
      const post=j===19.5?at(s*19,choir,-(43+j)*bay,r):site(s*2.5,j,r)
      const dye=j<3?0:j<5?1:j<10?0:j<20?2:4
      standard(post,0,2.688,2.197,5.763,dye,2.241)
      post(k.plinth,metal,0,2.207,0,1.934,.136,1.944,brass)
      post(k.plinth,metal,0,8.505,0,1.85,.133,1.85,gold)
    }
    // The side aisles have their own paired, lit arcades. The same roof
    // covers the stairs, but its lower ribs end short of the central steps.
    for(const j of [3.5,7.5,15.5,18.5,21.5,24.5]){
      const a=site(s*4.5,j)
      arcade(a,7.6,j>20?6.7:7.58)
      if(j===15.5){
        // The two open stair landings face the crossing. The reverse of
        // each arcade carries its own standard and a pair of votive lamps.
        const back=a.offset(0,0,-.74,PI)
        const dye=s<0?1:0
        medallion(back,s<0?13:14,0,11.61,0,1.142)
        for(const t of sides){
          const x=4.762*t
          standard(back,7.6*t,1.674,0,6.12,dye,2.113)
          back(k.giltRib,metal,x,5.861,0,2.638,4.06,.131,gold,0,0,0,63)
          back(k.archivolt,m.edge,x,5.842,-.12,2.656,4.084,.259,ash)
          back(drum,metal,2.121*t,8.639,0,.063,5.816,.063,gold)
          back(k.abacus,metal,2.121*t,5.725,0,.269,.254,.278,brass)
          back(k.garnet,metal,2.121*t,5.117,0,.221,.772,.27,gold)
          back(drum,metal,x,7.081,0,.041,5.626,.041,brass)
          back(drum,metal,x,4.201,0,.827,.173,.818,gold)
          back(k.abacus,metal,x,3.879,0,.627,.332,.644,bronze)
          for(let i=-1;i<=1;i++)candle(back,x+.548*i,4.226,.136,i?.471:.857)
          back.light(x,4.926,.452)
        }
      }
      for(const t of sides)standard(a,7.6*t,2.53,.748,4.527,j>20?4:s>0?0:1,1.57)
    }
    for(const j of [3,5,7,9]){
      const p=site(s*6.5,j,r)
      if(j===3||j===9)endChapel(p,s<0?1:0,s<0?0:1,j===3?archive:vigil)
      else{
        const a=p.offset(0,0,1.989)
        const [w,d,H]=(j===5?atlas:lectern)(a)
        a.block(0,0,w*2,d*2,H)
      }
    }
    for(const j of [4.5,6.5,8.5]){
      fit(s*3.5,j,r,j===4.5?lectern:j===8.5?atlas:scrolls)
      fit(s*5.5,j,r,j===6.5?archive:j===8.5?lectern:vigil)
    }
    // In the crossing the two lamps stand over the arms of the transept.
    const arm=site(s*7.5,11.5,r)
    for(const d of sides){
      arm(k.clusteredPier,m.edge,14.706*d,0,0,.419,15.151,.451,ash,0,0,0,92)
      arm(k.abacus,metal,14.706*d,11.508,0,.596,.612,.609,gold)
      arm.block(14.706*d,0,.937,.968,15.151)
    }
    corona(arm,14.706,11.948,7.27,2.06,s>0?0:1)
    for(const j of [3.5,7.5]){
      const lamp=site(s*1.5,j)
      // A cantilever holds the ring above the gap between rows.
      lamp(timber,inlay,s*3.719,10.812,0,7.682,.369,.429,white,0,0,0,78)
      lamp(timber,inlay,s*4.998,9.073,0,5.715,.279,.361,white,0,0,-s*.648,74)
      lamp(cube,metal,0,8.957,0,.071,3.696,.073,brass)
      for(const y of [7.119,7.273])lamp(hoop,metal,0,y,0,1.597,1.597,1,brass,0,-q)
      for(let i=0;i<10;i++){
        const a=i*tau/10,x=1.554*sin(a),z=1.554*cos(a)
        if(i%2===0)lamp(cube,metal,x*.5,7.981,z*.5,.041,2.301,.051,gold,a,-.736)
        lamp(cube,m.plain,x,7.434,z,.089,.418,.093,parchment)
        lamp(drop,m.glow,x,7.733,z,.064,.143,.069,craft.hot)
      }
      lamp.light(0,7.598,0)
    }
    // The rear blackwood pews are one rank shorter on the outside.
    fit(s*1.5,5.5,0,lectern)
    fit(s*1.5,9.5,0,candelabrum)
    for(let j=2.5;j<9;j++)for(const i of [.5,1.5]){
      if(i>1&&j===5.5)continue
      const a=site(s*i,j)
      const back=j<5.5
      a(timber,inlay,0,.727,.497,3.797,1.121,.036,back?0x9b848f:0xdebbb2,0,0,0,48)
      a(velvet,inlay,0,.648,-.092,3.727,.094,.782,back?0x9e7580:white)
      for(let t=-2;t<=2;t++)panel(a,8,t*.724,.716,.522,.713,.937,back?0x978892:0xd4b4ad,0,0,31)
      for(const t of sides){
        a(cube,metal,1.821*t,.716,.537,.035,1.123,.036,brass)
        a(k.star,metal,1.82*t,.991,.553,.1,.139,.032,gold)
        panel(a,8,2.037*t,.557,0,1.021,.753,parchment,t*q)
        a(k.moon,metal,2.059*t,.714,0,.167,.186,.106,gold,t*q)
        a(cube,metal,1.928*t,.949,.022,.099,.081,1.046,brass)
        a(timber,inlay,1.944*t,.529,.388,.169,1.039,.167,white)
        a(timber,inlay,1.944*t,.516,-.386,.169,1.017,.167,white)
      }
      a(timber,inlay,0,.979,.548,3.675,.096,.339,parchment,0,.32)
      for(const d of sides){
        a(cube,metal,0,.679+.571*d,.552,3.78,.036,.03,brass)
        a(cube,metal,d*1.762,.899,.591,.053,.11,.322,brass,0,.32)
      }
      const u=cos(j*3.21+i)*1.067*s
      a(cube,m.plain,u,.748,-.112,.657,.107,.482,parchment,.1*s)
      panel(a,7,u,.811,-.112,.699,.534,white,.1*s,-q,21)
    }
    for(let j=20.5;j<=25.5;j++){
      const a=site(s*1.5,j,r)
      panel(a,8,0,2.421,-.842,3.745,3.052)
      for(const t of sides){
        a(timber,inlay,t*1.091,4.937,.005,2.627,.186,2.478,white,0,0,-t*.602)
        a(cube,metal,t*1.09,4.952,-1.216,2.713,.117,.104,gold,0,0,-t*.602)
        panel(a,8,t*1.024,2.316,-1.116,2.016,3.462,parchment,PI)
        a(k.giltRib,metal,t*1.015,.612,-1.164,.878,3.266,.079,gold,PI)
      }
      a(k.ogive,m.plain,0,4.236,-1.112,2.154,1.529,.146,ink,PI)
      medallion(a,15,0,4.777,-1.276,.472)
      panel(a,9,0,1.809,-.742,1.551,1.684)
      a(velvet,inlay,0,.933,.172,3.796,.077,1.108,white)
      panel(a,7,s*.668,.978,.331,.76,.614,white,0,-q,27)
      for(const t of sides){
        a(drum,metal,t*1.723,1.256,.638,.041,.576,.041,brass)
        candle(a,t*1.723,1.537,.638,.382)
      }
    }
    // The open bell chamber keeps its sightline to the clapper overhead.
    for(const j of [10.5,12.5])fit(s*1.5,j,r,s<0?j===10.5?atlas:archive:j===10.5?scrolls:lectern)
    fit(s*1.5,11.5,r,models.standard,2)
    fit(s*2.5,10.5,r,candelabrum)
    stairAisle(s)
    const a=site(s*3,19.5)
    endChapel(a,s<0?1:5,s<0?0:1,s<0?angel:atlas)
    for(const u of [-7.6,7.6]){
      const shelf=a.offset(u,0,1.842)
      shelf.id=s<0?10:11
      const [w,d,H]=(s<0?u<0?archive:lectern:u<0?scrolls:archive)(shelf)
      shelf.block(0,0,w*2,d*2,H)
    }
    fit(s*3.5,17.5,0,s<0?lectern:atlas)
    fit(s*4.5,17.5,r,s<0?atlas:scrolls)
    fit(s*4.5,16.5,r,s<0?archive:lectern)
    fit(s*2.5,16.5,r,s<0?scrolls:archive)
    fit(s*3.5,14.5,r,vigil)
    endChapel(site(s*6.5,16,r),s<0?1:5,s<0?1:0,lectern)
    // The choir books remain outside the stair landing and the altar event.
    fit(s*2.5,20.5,r,lectern)
    fit(s*3.5,20.5,r,stall)
    fit(s*5.5,20.5,r,atlas)
    fit(s*.5,24.5,r,vigil)
    fit(s*.5,25.5,r,lectern)
    const altar=site(s*1,26.5)
    standard(altar,0,3.131,1.383,7.352,0,2.728)
    for(const t of sides)altar(drum,metal,1.001*t,6.718,1.173,.071,7.656,.071,gold)
    fit(s*2.5,22.5,r,candelabrum)
  }
  for(const [i,j,r,model,dye] of [
    [-7.5,12.5,0,atlas],[-6.5,12.5,0,lectern],[-4.5,12.5,0,models.standard,1],[-3.5,12.5,0,archive],
    [-8.5,11.5,q,archive],[-7.5,10.5,PI,scrolls],[-5.5,10.5,PI,atlas],[-4.5,10.5,PI,lectern],[-3.5,10.5,-q,models.standard,0],
    [4.5,10.5,PI,archive],[5.5,10.5,PI,scrolls],[7.5,10.5,PI,lectern],[8.5,10.5,PI,models.standard,1],
    [5.5,12.5,0,models.standard,0],[6.5,12.5,0,lectern],[8.5,12.5,0,archive],[8.5,11.5,-q,pipes],
    [-5.5,25.5,0,confessional],[-4.5,25.5,0,confessional],[-5.5,23.5,q,vigil],[-3.5,23.5,-q,lectern],
    [3.5,25.5,0,stall],[4.5,25.5,0,stall],[5.5,25.5,0,archive],[3.5,23.5,q,lectern],[5.5,23.5,-q,scrolls]
  ])fit(i,j,r,model,dye)
  endChapel(site(-9.5,11,q),0,3,angel)
  endChapel(site(6.85,13.5),0,1,psalter)
  endChapel(site(9.5,11,-q),1,2,archive)
  endChapel(site(-6.5,25,q),1,0,atlas)
  endChapel(site(6.5,24,-q),0,2,lectern)
  fit(4.5,24.5,0,psalter)
  fit(-4.5,23.5,PI,psalter)
  for(const s of sides){
    const a=site(s*4,4.5)
    for(const d of sides){
      const u=3.161*d
      a(cube,metal,u,.024,-10.98,.052,.021,47.28,brass)
      a(cube,metal,u+.153*d,.023,-10.98,.018,.019,47.28,gold)
    }
    for(let j=3;j<=9;j++){
      const p=site(s*4.5,j)
      for(const d of sides)p(k.star,metal,d*3.184,.045,0,.196,.311,.061,gold,0,-q)
    }
  }
  for(const id of [5,6,10,11,30,67,68,69]){
    const {x,z,h}=layout.zones.get(id)
    pavement(at(x,h,z),id===30?14:12,2.826,6.12)
  }
  for(const [j,r,tile] of [[4,1.524,14],[7,1.56,12],[11,5.017,12],[21,2.696,15],[25,2.572,14]]){
    medallion(site(0,j),tile,0,.06,0,r,-q)
  }
}
