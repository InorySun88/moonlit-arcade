import {Color,CircleGeometry,RingGeometry} from './vendor/three.js'
import {PI,tau,V,cos,sin,grid,join,tube} from './geometry.js'
import {archiveDisplays} from './archive-displays.js'
import {displays} from './archive-plan.js'
import {front} from './outer-gate.js'

const q=PI/2,sides=[-1,1],brass=0xc99551,gold=0xffd180,oak=0x884435,ebony=0x412331
const ink=0x24223b,paper=0xffe1af,silver=0xd7e5ff,velvet=0x703e9b,red=0xaf2749
const violet=new Color(1.59,.36,3.57),wick=new Color(5,1.87,.41)
const bindings=[0xad4742,0x593651,0x344e60,0x88583c,0x412437,0x516c6b]

export function furnishArchive(parts,roof,bays){
  const {layout,put,m,kit,cube,ring,plane,flame,lanterns}=parts
  // The castle drops thin pipe details at 19 m. The pipes here also carry
  // the racks, lamps and entire organs, so keep their own distance group.
  const drum=parts.drum.clone()
  const decorate=archiveDisplays(parts,roof,bays)
  const metal=m.bronze
  function table(p){
    for(const s of sides)for(const k of sides){
      p(kit.clusteredPier,m.plain,s*1.5,.04,k*.74,.157,1.05,.157,oak)
      p(kit.plinth,metal,s*1.5,0,k*.74,.23,.216,.23,brass)
    }
    p(kit.plinth,m.plain,0,.2,0,1.61,.094,.847,ebony)
    p(kit.plinth,m.plain,0,.984,0,1.79,.175,.998,oak)
    p(cube,metal,0,1.081,0,3.598,.051,2.008,gold)
  }
  function candle(p,x,y,z){
    p(drum,metal,x,y+.039,z,.16,.08,.16,gold)
    p(drum,m.plain,x,y+.32,z,.088,.5,.088,paper)
    p(flame,m.flame,x,y+.68,z,.061,.14,.061,wick)
  }

  // The leaves, rubric and illumination follow the same curved gutter.
  const tilt=.49
  function leaf(u,v,h=0){
    const y=.17+.116*sin(PI*Math.abs(u))+h,z=v*.647
    return [u*.868,1.632+y*cos(tilt)-z*sin(tilt),z*cos(tilt)+y*sin(tilt)]
  }
  const pages=join([
    grid(20,1,(u,v)=>leaf(2*u-1,1-2*v)),
    ...sides.flatMap(s=>[
      grid(20,1,(u,v)=>leaf(2*u-1,s,-.107*v)),
      grid(1,1,(u,v)=>leaf(s,2*u-1,-.107*v))
    ])
  ])
  const script=join(Array.from({length:11},(_,k)=>
    grid(7,1,(u,v)=>leaf(.151+u*(k%4===3?.45:.69),k*.139-.682-.03*v,.009))))
  const illumination=join([.275,.329].map(r=>grid(28,1,(u,v)=>
    leaf(-.495+(r+.018*v)*cos(tau*u),1.34*(r+.018*v)*sin(tau*u),.01))))
  const fringe=grid(14,4,(u,v)=>[u-.5,1.219-(1-v)*(1.01-.91*Math.abs(u-.5)),1.04+.039*cos(u*8*PI)])
  const feather=grid(2,16,(u,v)=>{
    const notch=Math.round(v*16)%3===0&&u===1?.6:1
    return [.38*v*v+(u-.5)*.248*sin(PI*v)*notch,v,(u===.5?.051:0)+v*.144]
  })
  // A pair of tethers keeps the folio on its tilted board.
  const tether=join(Array.from({length:23},(_,i)=>{
    const t=i/22
    return grid(8,4,(u,v)=>{
      const a=tau*u,b=tau*v,r=.036+.011*cos(b)
      const x=r*cos(a),y=(r+.023)*sin(a),z=.011*sin(b),cross=i%2?x:z
      return [i%2?z:x,.455*y+.89*cross+.841*t+.046*sin(t*PI),.455*cross-.89*y-1.642*t]
    },true)
  }))
  function scribe(p){
    table(p)
    for(const s of sides){
      p(kit.giltRib,metal,1.103*s,.474,.91,.39,.535,.123,gold)
      p(cube,m.plain,s*.89,1.408,-.47,.18,.5,.45,ebony)
      p(kit.grilleSpike,metal,s*1.136,1.964,-.71,.85,.887,.85,gold)
      p(tether,metal,s*1.038,1.225,.966,1,1,1,gold)
      for(let i=0;i<3;i++){
        const y=.357+.135*i
        p(cube,m.plain,s*.929,y,.221,.831,.123,.975,bindings[i+1+s],.114*s*i)
        p(cube,metal,s*.929,y,.221,.664,.024,.984,gold,.114*s*i)
      }
      p(cube,metal,s*1.119,1.662,0,.057,.092,1.817,gold,0,tilt)
    }
    p(cube,m.plain,0,1.615,0,2.24,.148,1.818,ebony,0,tilt)
    p(cube,m.plain,0,1.661,.038,1.88,.073,1.408,red,0,tilt)
    p(pages,m.plain,0,0,0,1,1,1,paper)
    p(script,m.plain,0,0,0,1,1,1,ink)
    p(illumination,metal,0,0,0,1,1,1,brass)
    p(kit.star,m.plain,...leaf(-.49,0,.021),.219,.232,.079,velvet,0,tilt-q)
    p(cube,metal,0,1.177,.97,2.361,.096,.228,brass)
    p(fringe,m.plain,0,0,0,1,1,1,velvet)
    p(kit.star,metal,0,.848,1.095,.256,.284,.161,gold)
    p(kit.urn,metal,1.438,1.159,.355,.826,.714,.826,brass)
    p(feather,m.plain,1.438,1.631,.355,1,1.119,1,silver)
    p(drum,metal,1.442,1.65,.36,.027,.45,.027,gold)
    candle(p,-1.445,1.159,.306)
    p.light(-1.445,1.94,.306)
    return [1.84,1.106,2.75]
  }
  const thread=grid(108,2,(u,v)=>{
    const a=18*PI*u,r=v===.5?.275:.169
    return [r*cos(a),1.81*u+.135*v,r*sin(a)]
  })
  function press(p){
    table(p)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,1.368*s,1.159,0,.225,2.517,.235,oak)
      p(kit.pinnacle,metal,1.368*s,3.65,0,.245,.854,.245,brass)
      for(const y of [1.19,3.139])p(kit.plinth,metal,1.368*s,y,0,.291,.176,.295,gold)
      p(drum,metal,s*1.088,4.021,-s*.454,.119,.276,.119,gold,.395,0,q)
    }
    p(kit.plinth,m.plain,0,3.325,0,1.718,.357,.394,ebony)
    p(kit.crownMark,metal,0,3.383,.411,.417,.596,.071,gold)
    for(let k=0;k<3;k++){
      const y=1.159+k*.236
      p(cube,m.plain,0,y+.12,0,1.679,.209,1.232,paper)
      p(cube,m.plain,0,y+.034,0,1.799,.068,1.299,bindings[k])
    }
    p(kit.plinth,m.plain,0,1.868,0,1.071,.298,.791,oak)
    p(kit.plinth,metal,0,1.958,0,1.086,.061,.807,brass)
    p(drum,m.plain,0,3.188,0,.179,2.277,.179,ink)
    p(thread,metal,0,2.147,0,1,1,1,gold)
    p(drum,metal,0,4.021,0,.057,2.358,.057,brass,.395,0,q)
    return [1.8,1.01,4.51]
  }
  function cabinet(p,n){
    for(const s of sides){
      p(kit.clusteredPier,m.plain,1.928*s,0,0,.183,2.383,.61,oak)
      p(kit.crownMark,metal,1.928*s,2.35,.065,.246,.428,.124,brass)
    }
    for(let k=0;k<=3;k++){
      const y=.076+.734*k
      p(kit.plinth,m.plain,0,y,0,2.17,.151,.672,ebony)
      if(k===3)break
      for(let a=0;a<15;a++){
        const i=(n+a+5*k)%6,h=.36+.091*(1+sin(a*4.74+k))
        p(cube,m.plain,(a-7)*.23,y+.151+h/2,0,.221,h,1.036,bindings[i])
      }
      for(const s of sides)p(cube,metal,0,y+.254,s*.529,3.441,.035,.032,gold)
    }
    return [2.18,.68,2.79]
  }
  function rolls(p,n){
    table(p)
    for(let k=0;k<3;k++){
      const h=1.349+k*.344
      for(let j=k-2;j<=2;j++){
        const x=(j-k*.5)*.411,z=sin(n+k+j)*.139
        p(drum,m.plain,x,h,z,.189,1.647,.189,k===2?velvet:paper,0,q)
        p(drum,m.plain,x,h,z,.081,1.662,.081,ebony,0,q)
        p(drum,metal,x,h,z+.445,.197,.112,.197,brass,0,q)
      }
    }
    for(const s of sides){
      p(kit.counterfort,m.plain,1.182*s,1.159,.474,.122,1.019,.962,oak,PI)
      p(kit.grilleSpike,metal,1.182*s,2.1,.436,.754,.83,.764,gold)
    }
    return [1.8,1.017,2.54]
  }
  function grimoire(p){
    p(kit.plinth,m.edge,0,0,0,1.49,.288,1.151,0x797990)
    p(kit.altar,m.edge,0,.28,0,1.312,1.068,1.134,silver)
    p(kit.plinth,metal,0,1.466,0,1.115,.104,.904,brass)
    p(cube,m.plain,0,2.81,0,1.679,2.45,.53,paper)
    for(const s of sides){
      p(kit.plinth,m.plain,0,1.57,.293*s,.891,2.57,.049,ink)
      p(kit.dialRim,metal,0,2.832,.357*s,.579,.579,.46,gold)
      p(kit.star,metal,0,2.832,.416*s,.699,.949,.863,gold)
      p(kit.garnet,m.glow,0,2.571,.468*s,.189,.517,.178,violet)
      for(const y of [1.711,3.923])p(cube,metal,.693*s,y,0,.427,.246,.724,brass)
    }
    p(drum,m.plain,-.811,2.85,0,.344,2.576,.344,ebony)
    p(cube,metal,0,2.84,0,2.191,.14,.747,brass)
    p(kit.escutcheon,metal,1.014,2.569,.396,.213,.497,.738,gold)
    return [1.495,1.158,4.14]
  }
  function clavichord(p){
    table(p)
    p(cube,m.plain,0,1.402,-.397,3.49,.478,1.143,ebony)
    p(kit.plinth,m.plain,0,1.617,-.391,1.791,.142,.622,oak)
    for(let i=-10;i<=10;i++){
      p(cube,m.plain,i*.144,1.245,.59,.136,.151,.767,paper)
      if(![2,6].includes((i+10)%7))p(cube,m.plain,i*.144+.072,1.363,.413,.071,.073,.409,ink)
    }
    p(kit.giltRib,metal,0,1.764,-.113,.91,.981,.108,gold)
    p(kit.tracery,metal,0,1.759,-.151,.911,.963,.095,brass)
    p(kit.star,m.glow,0,2.138,-.114,.098,.166,.09,violet)
    for(const s of sides)candle(p,s*1.417,1.759,-.216)
    p.light(0,2.443,.179)
    return [1.8,1.013,2.8]
  }
  function pigments(p){
    table(p)
    for(let i=-2;i<=2;i++){
      const x=i*.624,h=1.036+.346*cos(i*2)
      p(kit.urn,m.plain,x,1.159,-.454,1.173,h,1.173,bindings[i+2])
      p(drum,metal,x,1.153+.59*h,-.454,.14,.074,.14,gold)
      p(kit.star,metal,x,1.169+.263*h,-.161,.082,.096,.062,gold)
    }
    p(kit.basin,metal,0,1.159,.4,.391,.491,.389,brass)
    p(drum,m.plain,0,1.579,.4,.409,.06,.409,ink)
    p(drum,m.edge,.261,1.846,.401,.071,.946,.071,silver,0,0,-.859)
    return [1.8,1.014,2.21]
  }
  function throne(p){
    p(kit.plinth,m.edge,0,0,.123,2.381,.317,1.081,silver)
    p(kit.plinth,metal,0,.308,.123,2.143,.109,1.022,brass)
    p(kit.plinth,m.plain,0,.405,.134,1.469,.657,.889,ebony)
    p(kit.plinth,m.plain,0,1.038,.271,1.161,.256,.768,velvet)
    p(kit.plinth,m.plain,0,.417,-.539,1.207,3.071,.209,velvet)
    p(kit.ogive,m.plain,0,3.421,-.373,1.139,3.819,.289,velvet)
    p(kit.archivolt,metal,0,3.411,-.175,1.251,3.82,.395,brass)
    p(kit.tracery,metal,0,3.411,-.281,1.192,3.709,.172,gold)
    p(kit.dialRim,metal,0,4.174,.046,.99,.99,1.34,gold)
    p(kit.star,metal,0,4.174,.074,.876,1.347,.984,gold)
    p(kit.garnet,m.glow,0,3.818,.104,.227,.724,.328,violet)
    p(kit.crownMark,metal,0,6.741,-.123,.968,1.826,.347,gold)
    for(const s of sides){
      p(kit.clusteredPier,metal,1.274*s,.415,-.411,.246,5.914,.302,brass)
      p(kit.pinnacle,metal,1.274*s,6.322,-.411,.318,2.977,.318,gold)
      p(kit.plinth,m.plain,1.257*s,1.012,.211,.244,.776,.804,oak)
      p(kit.plinth,metal,1.257*s,1.784,.211,.289,.132,.864,gold)
      p(kit.garnet,m.glow,1.257*s,1.112,1.027,.111,.546,.088,violet)
      p(s===1?kit.batWing:kit.leftBatWing,metal,s*1.27,4.573,-.463,1.032,2.897,.966,brass)
      for(const y of [.693,2.03,3.481,6.113])p(kit.abacus,metal,1.274*s,y,-.411,.342,.21,.353,gold)
      candle(p,s*1.789,.417,.577)
    }
    p.light(0,1.912,1.466)
    return [2.392,1.21,9.31]
  }
  const sheet=grid(9,6,(u,v)=>[u-.5,v+.018*sin(u*7)*(1-v),.049*sin(13*u)+.072*sin(6*v+u)])
  function drying(p,n){
    for(const s of sides){
      p(kit.plinth,metal,s*1.874,0,0,.284,.307,.642,brass)
      p(kit.clusteredPier,m.plain,s*1.874,.266,0,.111,3.324,.111,ebony)
      p(kit.grilleSpike,metal,s*1.874,3.56,0,.862,1.134,.862,gold)
    }
    for(let k=0;k<2;k++){
      const y=3.394-k*1.556
      p(cube,m.plain,0,y,0,3.919,.126,.136,oak)
      for(let j=-1;j<=1;j++){
        if((n+k+j)%7===0)continue
        p(sheet,m.plain,j*1.119,y-1.304,.069,.978,1.315,.532,n%2?paper:silver)
        for(const s of sides)p(cube,metal,j*1.119+s*.382,y,.06,.074,.248,.173,brass)
      }
    }
    return [2.164,.644,4.164]
  }
  function transit(p){
    for(let i=0;i<3;i++){
      const a=i*tau/3
      p(kit.clusteredPier,m.plain,1.246*sin(a),.023,1.246*cos(a),.098,2.879,.1,oak,a,-.434)
      p(kit.plinth,metal,1.246*sin(a),0,1.246*cos(a),.223,.196,.221,brass,a)
    }
    p(drum,metal,0,2.584,0,.541,.299,.541,brass)
    p(kit.dialRim,metal,0,3.548,0,1.237,1.237,.733,gold)
    p(kit.star,metal,0,3.548,.07,.474,.487,.778,gold)
    p(drum,m.plain,0,3.548,0,.24,3.472,.24,ink,0,0,.521-q)
    for(let i=-2;i<=2;i++){
      const d=.749*i,r=i===2?.348:.277
      p(drum,metal,d*cos(.521),3.548+d*sin(.521),0,r,.192,r,brass,0,0,.521-q)
    }
    p(drum,m.glow,1.513,4.416,0,.213,.022,.213,violet,0,0,.521-q)
    return [1.685,1.502,4.81]
  }
  function place(model,x,y,z,yaw,seed){
    const emit=front(put,x,y,z,yaw)
    const p=(g,mat,u,v,k,w,h,d,c,r,rx,rz,far)=>{
      const reach=model===throne?111:g===tether?18:Math.max(w,h,d)<.48?26:53
      emit(g,mat,u,v,k,w,h,d,c,r,rx,rz,far??reach)
    }
    p.light=(u,v,k)=>lanterns.push(V(x+u*cos(yaw)+k*sin(yaw),y+v,z+k*cos(yaw)-u*sin(yaw)))
    const [rx,rz,top]=model(p,seed)
    if([scribe,folio,clavichord,instrument].includes(model)){
      for(const s of sides){
        p(cube,m.plain,.63*s,.32,1.61,.14,.59,.51,oak)
        p(cube,metal,.63*s,.14,1.61,.16,.09,.58,brass)
      }
      p(cube,m.plain,0,.61,1.61,1.62,.13,.65,ebony)
      p(cube,m.plain,0,.71,1.61,1.54,.11,.59,cloth)
      Object.assign(layout.block(x+1.61*sin(yaw),z+1.61*cos(yaw),.83,.33,.78),{angle:yaw,layer:y})
    }
    Object.assign(layout.block(x,z,rx,rz,top),{angle:yaw,layer:y,fixture:model.name})
    return p
  }

  // Each group sits on a junction of four bays. Keep the fittings within
  // 2.2 m of the junction to leave both crossing lanes clear.
  function guardRack(p,n){
    p(kit.plinth,m.plain,0,0,0,2.06,.34,.72,ebony)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,1.85*s,.28,0,.15,3.1,.23,oak)
      p(kit.pinnacle,metal,1.85*s,3.38,0,.18,.77,.18,gold)
      p(cube,m.plain,0,1.7+s,0,3.86,.24,.33,oak)
      p(cube,metal,0,1.7+s,.18,3.86,.052,.045,brass)
    }
    for(let i=-3;i<=3;i++){
      const x=i*.49,h=3.56+.32*((n+i)&1)
      p(drum,m.plain,x,h/2,.27,.056,h,.056,ebony)
      p(drum,metal,x,h,.27,.104,.32,.104,gold)
      p(kit.bladeTip,metal,x,h-.94,.33,1.18,1.82,.12,silver)
      if(i%2)p(kit.pennon,m.plain,x,h-.55,.363,.15,.61,.2,red)
    }
    for(const s of sides){
      p(drum,m.plain,0,1.81,s*.48,1.03,.14,1.03,cloth,0,q)
      p(ring,metal,0,1.81,s*.556,1,1,1.68,gold)
      p(kit.moon,metal,0,1.81,s*.59,.59,.63,.17,gold,s===1?0:PI,0,0,53)
      for(let j=0;j<8;j++){
        const a=j*PI/4
        p(drum,metal,.86*sin(a),1.81+.86*cos(a),s*.56,.042,.066,.042,gold,0,q)
      }
    }
    return [2.06,.72,4.96]
  }
  function instrument(p,n){
    clavichord(p)
    for(let i=-6;i<=6;i++){
      const x=i*.255,h=1.63+.34*(n%2?Math.abs(i):6-Math.abs(i))
      p(drum,metal,x,1.75+h/2,-.79,.115,h,.115,i%3?silver:brass)
      p(drum,metal,x,1.7+h,-.79,.133,.12,.133,gold)
      p(cube,m.plain,x,2.16,-.68,.136,.12,.03,ink)
    }
    p(cube,m.plain,0,2.83,-.64,3.47,.14,.1,oak)
    p(cube,metal,0,2.83,-.58,3.47,.032,.04,gold)
    return [1.8,1.02,5.5]
  }
  function globe(p,n){
    p(kit.plinth,m.edge,0,0,0,1.48,.32,1.48,silver)
    p(kit.abacus,metal,0,.31,0,1.27,.23,1.27,brass)
    p(kit.clusteredPier,m.edge,0,.51,0,.42,1.09,.42,ink)
    p(kit.abacus,metal,0,1.38,0,.63,.22,.63,gold)
    for(const s of sides){
      p(ring,metal,0,3.03,0,1.51,1.51,2,gold,s*.56)
      p(ring,metal,0,3.03,0,1.45,1.45,3,brass,0,q+s*.41,0)
      p(kit.garnet,m.glow,s*.97,3.03,0,.16,.34,.16,light)
    }
    p(drum,metal,0,3.03,0,.055,3.44,.055,gold)
    p(kit.garnet,m.glow,0,2.44,0,.55,1.16,.55,light)
    p(kit.star,metal,0,4.85,0,.34,.59,.2,gold,n*.32)
    p.light(0,3,.74)
    return [1.61,1.61,5.44]
  }
  function bath(p){
    p(kit.plinth,m.edge,0,0,0,1.72,.24,1.72,ink)
    p(drum,m.plain,0,.84,0,1.56,1.26,1.56,oak)
    for(const y of [.34,1.18,1.47])p(drum,metal,0,y,0,1.61,.12,1.61,brass)
    p(drum,m.glow,0,1.54,0,1.46,.044,1.46,light)
    for(let i=0;i<10;i++){
      const a=i*tau/10
      p(cube,m.plain,1.55*sin(a),.77,1.55*cos(a),.096,1.09,.092,ebony,a)
    }
    for(const s of sides){
      p(drum,m.plain,s*.84,2.11,-.41,.062,1.95,.062,paper,0,0,-s*.47)
      p(kit.urn,metal,s*.58,1.55,.39,.94,.95,.94,gold)
    }
    p.light(0,1.89,0)
    return [1.72,1.72,3.06]
  }
  function balance(p){
    table(p)
    p(kit.clusteredPier,metal,0,1.16,0,.127,2.41,.13,brass)
    p(kit.garnet,m.glow,0,3.47,0,.19,.58,.19,light)
    p(cube,metal,0,3.37,0,3.13,.107,.093,gold,0,0,.1)
    for(const s of sides){
      const x=s*1.35,y=2+s*.135
      p(kit.basin,metal,x,y,0,.46,.19,.46,brass)
      for(const d of sides)p(drum,metal,x+d*.19,y+.79,0,.024,1.226,.024,gold,0,0,d*.31)
      for(let i=0;i<3;i++)p(drum,m.plain,x+.17*(i-1),y+.22,.03,.079,.23,.081,s>0?gold:ink)
    }
    return [1.82,1.02,4.08]
  }
  function winch(p,n){
    p(kit.plinth,m.edge,0,0,0,1.99,.34,1.09,ink)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,s*1.14,.31,0,.217,2.36,.29,oak)
      p(kit.abacus,metal,s*1.14,2.62,0,.33,.17,.34,gold)
      p(ring,metal,1.61*s,1.74,0,1.02,1.02,4,brass,q)
      for(let j=0;j<4;j++)p(cube,metal,1.61*s,1.74,0,.093,2.19,.078,gold,0,j*PI/4)
    }
    p(drum,metal,0,1.74,0,.135,3.69,.135,gold,0,0,q)
    for(let i=-6;i<=6;i++)p(drum,m.plain,i*.136,1.74,0,.74,.117,.74,n===101?ink:brass,0,0,q)
    for(const s of sides)p(drum,metal,.542*s,1.02,.735,.047,1.426,.047,gold)
    return [2,1.12,2.91]
  }
  function ladder(p){
    for(const s of sides){
      p(cube,m.plain,s*.87,2.66,0,.167,5.39,.184,oak,0,-.26)
      p(drum,metal,s*.87,.29,.63,.275,.22,.275,brass,0,0,q)
      p(cube,metal,s*.87,2.6,-.64,.093,5.18,.084,brass)
    }
    for(let k=1;k<=11;k++)p(cube,m.plain,0,k*.443,.71-k*.118,1.78,.111,.29,paper)
    p(cube,m.plain,0,5.18,-.66,2.06,.24,.51,ebony)
    candle(p,0,5.3,-.66)
    return [1.08,.98,6.12]
  }
  function brazier(p){
    p(kit.plinth,m.edge,0,0,0,1.17,.36,1.17,ink)
    p(kit.altar,m.edge,0,.33,0,.95,1.13,.95,silver)
    p(kit.basin,metal,0,1.47,0,1.12,.74,1.12,brass)
    for(let i=-3;i<=3;i++)p(flame,m.flame,i*.24,2.24,.33*cos(i*3),.25,1.09-.18*Math.abs(i),.21,wick)
    p.light(0,2.74,0)
    return [1.4,1.4,3.36]
  }
  // The back of each display is finished as well. These are islands, not
  // wall decals. A bronze reading lamp on each jamb lights the working face.
  const garland=tube([[-1.97,0,0],[-1,-.414,.1],[0,-.517,.17],[1,-.414,.1],[1.97,0,0]],.034,5,16)
  const stave=join(Array.from({length:5},(_,i)=>cube.clone().scale(3.54,.028,.067).translate(0,i*.13,0)))
  function surround(p,id,k,model,emblem){
    const d=k===0?-1.93:-1.79,H=[ladder,lift,armor,instrument,harp,silverPen,chronometer].includes(model)?6.18:4.96
    const arch=[grimoire,guardRack,brazier,scribe,globe,transit,armor,folio,fountain,silverPen,chronometer].includes(model)
    const tint=k?brass:gold
    for(const s of sides){
      const u=s*1.985
      p(kit.clusteredPier,m.plain,u,0,d,.179,H,.19,ebony)
      p(cube,metal,u,H/2,d+.184,.046,H,.042,brass)
      for(const y of [.09,.47,H-.46,H-.123])p(kit.abacus,metal,u,y,d,.238,.169,.238,tint,0,0,0,43)
      p(kit.pinnacle,metal,u,H,d,.234,1.23,.24,gold)
      p(cube,metal,u,3.74,d+.424,.101,.11,1.02,brass)
      p(kit.lampBell,metal,u,3.48,d+.89,1.06,.97,1.06,gold)
      p(kit.garnet,m.glow,u,2.76,d+.89,.26,.78,.31,light,0,0,0,53)
      p(drum,metal,u,2.74,d+.89,.195,.119,.19,gold,0,0,0,41)
      p.light(u,3.16,d+1.36)
    }
    p(cube,m.plain,0,.74,d,4.17,1.48,.41,oak)
    for(const y of [.23,1.51])p(cube,metal,0,y,d,4.35,.119,.49,tint)
    for(const s of sides){
      p(cube,m.plain,s*.92,.873,d-.224,1.69,.917,.071,dye)
      p(kit.giltRib,metal,s*.92,.527,d-.28,.61,.69,.067,brass,PI)
    }
    if(arch){
      p(kit.archivolt,m.plain,0,H-1.02,d,1.98,3.06,.26,oak)
      p(kit.giltRib,metal,0,H-1.02,d+.11,1.98,3.06,.109,tint)
      p(kit.tracery,metal,0,H-1.02,d-.12,1.82,2.92,.087,brass)
    }else{
      p(cube,m.plain,0,H-.063,d,4.39,.278,.308,oak)
      p(cube,metal,0,H-.141,d,4.43,.071,.348,tint)
      p(garland,metal,0,H-.216,d+.094,1,1,1,gold)
    }
    const y=H+(arch?.106:.582)
    p(drum,m.plain,0,y,d+.21,.837,.21,.837,cloth,0,q)
    p(ring,metal,0,y,d+.32,.81,.81,1.13,tint)
    p(emblem,metal,0,y,d+.397,.572,.572,.33,gold,0,0,0,58)
    p(ring,metal,0,y,d+.08,.746,.746,.758,tint,0,0,0,45)
    p(emblem,metal,0,y,d+.052,.553,.553,.284,gold,PI,0,0,45)
    if(model===armor||model===guardRack){
      const fabric=id===49?velvet:id===55?red:id===67?ink:dye
      p(kit.pennon,m.plain,0,1.486,d+.066,1.137,H-1.608,.215,fabric)
      for(const s of sides){
        const u=1.438*s
        if(model===armor){
          p(cube,metal,u,3.411,d+.325,.159,2.562,.096,silver)
          p(kit.bladeTip,metal,u,3.079,d+.379,.55,1.27,.11,silver,0,0,PI)
          p(cube,metal,u,4.644,d+.327,.796,.12,.131,gold)
          p(cube,m.plain,u,5.049,d+.32,.106,.719,.117,ebony)
          p(kit.garnet,metal,u,5.293,d+.33,.118,.255,.171,gold)
        }
        p(kit.escutcheon,metal,s*.982,1.838,d+.749,.719,1.634,.16,brass)
        p(kit.escutcheon,m.plain,s*.982,1.947,d+.783,.637,1.458,.116,fabric)
        p(emblem,metal,s*.982,2.809,d+.864,.442,.456,.337,gold)
      }
    }
    if([instrument,clavichord,harp].includes(model)){
      p(stave,metal,0,H-.951,d+.226,1,1,1,gold)
      for(let i=-3;i<=3;i++){
        const a=i*.448,b=H-1.03+((i+id+4)%5)*.13
        p(drum,metal,a,b,d+.3,.111,.071,.13,gold,0,q)
        p(cube,metal,a+.103,b+.168,d+.3,.029,.37,.03,gold)
      }
    }else if([scribe,folio,rolls,drying].includes(model)){
      for(let j=-1;j<=1;j++){
        const h=1.677+.319*cos(j+id)
        p(sheet,m.plain,j*1.196,H-h-.22,d+.22,1.015,h,.39,j?paper:silver)
        p(cube,metal,j*1.196,H-.188,d+.143,1.13,.096,.214,gold)
        p(kit.moon,metal,j*1.196,H-.894,d+.298,.31,.32,.078,brass)
      }
    }else if(model===bath||model===pigments){
      for(let i=0;i<2;i++){
        const h=1.653+i*1.165
        p(cube,m.plain,0,h,d+.15,3.85,.13,.622,oak)
        for(let j=-2;j<=2;j++){
          p(kit.urn,metal,j*.72,h+.063,d+.21,1.16,1.316,1.16,j%2?brass:silver)
          p(drum,m.glow,j*.72,h+.65,d+.21,.157,.094,.157,light)
        }
      }
    }
  }

  // Sculta plate components share the original collar and visor datum.
  // Pack them once. The chain links similarly alternate around their hinge.
  const harness=join([[kit.cuirass,0],[kit.fauld,.331],[kit.breastplate,.61],[kit.gorget,1.13],
    [kit.helm,1.884],[kit.cheek,1.54],[kit.visorLip,1.54]].map(([g,y])=>g.clone().scale(.221,.221,.221).translate(0,y,0)))
  const chain=join(Array.from({length:10},(_,j)=>kit.chain.clone().scale(1.8,1.8,1.8).rotateY(j*q).translate(0,.355*j,0)))
  const crest=tube([[0,0,0],[0,.39,-.15],[0,.49,-.6],[0,.16,-1.03],[0,-.19,-1.12]],.109)
  function armor(p,n){
    const mail=n===49||n===33?0x8890b2:n===28||n===67?0xd0a459:0xaebbd2
    p(kit.plinth,m.edge,0,0,0,1.56,.31,1.1,mail)
    p(kit.plinth,metal,0,.32,0,1.46,.166,1,brass)
    p(kit.plinth,m.plain,0,.48,0,1.38,.62,.93,ink)
    p(kit.plinth,metal,0,1.1,0,1.43,.123,.97,gold)
    p(kit.moon,metal,0,.79,.951,.26,.269,.22,gold)
    for(const s of sides){
      const u=.29*s
      p(drum,m.plain,u,2,0,.162,1.42,.168,ink)
      p(kit.helm,metal,u,1.22,.137,.145,.229,.248,brass)
      p(kit.gorget,metal,u,1.44,0,.124,.454,.125,mail)
      p(drum,metal,u,2.45,0,.19,.654,.195,mail)
      p(kit.helm,metal,u,2.06,.098,.161,.23,.176,mail,0,q)
      p(ring,metal,u,2.07,.213,.202,.209,.677,gold)
      p(kit.pauldron,metal,s*.67,3.66,0,.246,.195,.235,mail,0,0,.27*s)
      p(drum,metal,s*.73,3.43,0,.144,.69,.15,brass,0,0,.124*s)
      p(kit.gorget,metal,s*.75,2.86,.06,.109,.35,.11,mail)
      p(kit.helm,metal,s*.75,2.86,.061,.104,.227,.126,ink,0,0,PI)
      candle(p,1.174*s,1.223,.38)
    }
    p(drum,m.plain,0,4.06,0,.216,.69,.217,ink)
    p(harness,metal,0,2.58,0,1,1,1,mail)
    p(kit.visorSlit,m.plain,0,4.397,.027,.231,.443,.228,0x070611)
    p(kit.crest,metal,0,4.47,0,.248,.25,.278,gold,q)
    p(crest,m.plain,0,4.72,0,1,1,1,cloth)
    for(const [y,w] of [[2.61,.475],[2.93,.414],[3.22,.456],[4.12,.345],[4.465,.307]])
      p(kit.binding,metal,0,y,.036,w,.043,w*.945,gold)
    p(kit.star,metal,0,3.54,.535,.251,.281,.211,gold)
    p(kit.pennon,m.plain,0,1.359,-.393,.776,2.611,.41,cloth)
    p(kit.pennon,m.plain,0,1.75,.338,.266,1.198,.42,cloth)
    p(kit.moon,metal,0,2.412,.379,.148,.185,.316,gold)
    p(cube,metal,.789,1.967,.247,.104,1.165,.081,silver)
    p(cube,metal,.789,2.548,.247,.609,.073,.116,gold)
    p(drum,m.plain,.789,2.75,.247,.062,.416,.062,ebony)
    p(kit.garnet,metal,.789,2.979,.247,.075,.158,.086,gold)
    p.light(.98,1.86,.71)
    return [1.56,1.11,5.34]
  }
  function drawers(p,n){
    p(kit.plinth,m.plain,0,0,0,2.015,.284,.84,ebony)
    p(cube,m.plain,0,1.728,0,3.78,2.92,1.412,oak)
    p(kit.plinth,metal,0,3.18,0,2.015,.144,.841,brass)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,s*1.866,.267,.64,.133,2.96,.16,ebony)
      p(kit.pinnacle,metal,s*1.866,3.324,.64,.141,.56,.152,gold)
      candle(p,s*1.415,3.32,.331)
    }
    for(let j=0;j<5;j++)for(let i=-2;i<=2;i++){
      const u=.673*i,v=.611+j*.56,open=(j*5+i+2+n)%13===0,d=open?1.17:.773
      p(cube,m.plain,u,v,d,.615,.499,.156,(j+i)%2?ebony:0x502926)
      p(cube,metal,u,v+.056,d+.09,.267,.166,.055,brass)
      p(cube,m.plain,u,v+.056,d+.124,.212,.111,.03,paper)
      p(drum,metal,u,v-.119,d+.112,.064,.18,.064,gold,0,q)
      if(open){
        p(cube,m.plain,u,v-.212,.956,.599,.083,.481,oak)
        for(let a=0;a<3;a++)p(cube,m.plain,u,v+.062+.084*a,.881+.097*a,.49,.47,.042,a===1?cloth:paper,0,-.21)
      }
    }
    p.light(1.245,3.891,.561)
    return [2.034,1.38,4.1]
  }
  function folio(p,n){
    scribe(p)
    // Two hinged copper leaves and their locking clasps.
    for(const s of sides){
      p(cube,metal,s*.937,.664,1.063,.564,.669,.07,brass)
      p(cube,m.plain,s*.937,.664,1.11,.464,.579,.043,cloth)
      p(kit.star,metal,s*.937,.664,1.142,.176,.194,.124,gold)
      p(kit.garnet,m.glow,s*1.11,1.913,-.713,.077,.263,.074,light)
    }
    p(ring,metal,0,2.468,-.957,1.498,1.498,2,brass)
    p(kit.moon,metal,0,3.148,-.941,.493,.53,.31,gold,0,0,.19*n)
    return [1.84,1.16,4.01]
  }
  function cart(p,n){
    for(const s of sides){
      for(const a of sides){
        const x=1.45*s,z=.838*a
        p(drum,m.plain,x,.478,z,.477,.163,.477,ebony,0,q)
        p(ring,metal,x,.478,z+a*.092,.42,.42,1.81,brass)
        p(drum,metal,x,.478,z+a*.095,.099,.126,.099,gold,0,q)
        p(kit.clusteredPier,m.plain,x,.59,z,.112,1.946,.122,oak)
        p(kit.abacus,metal,x,2.53,z,.149,.12,.165,brass)
      }
      p(cube,metal,s*1.457,2.369,0,.122,.13,1.771,gold)
    }
    for(let j=0;j<2;j++){
      const y=.784+j*.962
      p(cube,m.plain,0,y,0,3.47,.189,1.727,oak)
      p(cube,metal,0,y,.871,3.5,.063,.053,brass)
      for(let i=-5;i<=5;i++){
        const x=i*.226,h=.43+.27*Math.abs(sin(n+i*2+j))
        p(cube,m.plain,x,y+.092+h/2,.037,.21,h,1.251,bindings[(i+n+j+6)%6])
        p(cube,metal,x,y+.221,.037,.212,.029,1.268,gold)
      }
    }
    return [1.95,1.01,2.66]
  }
  const neck=tube([[-1.43,3.58,0],[-.79,4.27,0],[.18,3.96,0],[1.01,4.24,0],[1.36,4.58,0]],.184)
  const soundbox=tube([[-1.45,3.66,0],[-1.16,2.87,0],[-.42,1.48,0],[.59,.675,0],[1.36,.56,0]],.254)
  function harp(p){
    p(kit.plinth,m.plain,0,0,0,1.89,.375,.856,ebony)
    p(kit.plinth,metal,0,.367,0,1.83,.166,.791,brass)
    p(neck,metal,0,0,0,1,1,1,gold)
    p(soundbox,m.plain,0,0,0,1,1,1,oak)
    p(soundbox,metal,0,0,.215,1,1,.255,brass)
    p(kit.clusteredPier,metal,1.358,.452,0,.166,4.22,.181,gold)
    p(kit.pinnacle,metal,1.358,4.57,0,.222,.845,.219,brass)
    for(let i=0;i<15;i++){
      const x=-1.28+i*.171,a=.61+.49*(1.15-x)**2,b=4.118-.166*cos(x*3.685-.69)
      p(cube,metal,x,(a+b)/2,0,.023,b-a+.12,.032,i%3?gold:silver)
      p(drum,metal,x,b,.148,.049,.145,.049,brass,0,q)
    }
    p(kit.moon,metal,1.208,4.433,.216,.258,.234,.31,gold)
    candle(p,-1.41,.538,.49)
    p.light(-1.34,1.32,.61)
    return [1.89,.86,5.47]
  }
  function fountain(p,n){
    p(kit.plinth,m.edge,0,0,0,1.777,.27,1.777,silver)
    for(let i=0;i<3;i++){
      const r=1.46-.394*i,y=.262+1.07*i
      p(drum,metal,0,y+.35,0,.343,1.28,.343,brass)
      p(kit.basin,metal,0,y,0,r,.821,r,i===1?silver:brass)
      p(drum,m.glow,0,y+.744,0,r*.94,.029,r*.94,light)
      if(i)for(let j=0;j<6;j++){
        const a=(j+.21*n)*PI/3
        p(drum,m.glow,r*sin(a),y+.191,r*cos(a),.032,1.17,.032,light)
      }
    }
    p(ring,metal,0,4,0,.885,.885,1.93,gold)
    p(kit.garnet,m.glow,0,3.521,0,.394,1.031,.39,light)
    p.light(0,2.45,1.06)
    return [1.78,1.78,4.93]
  }
  // Oversized nib and silver barbs over the terrace inkwell.
  const plume=grid(6,28,(u,v)=>{
    const h=u*2-1,r=sin(PI*v)**.51
    const barbs=Math.round(28*v)%4===2&&Math.abs(h)>.68?.726:1
    return [.911*r*h*barbs+.427*v*v,5.41*v-.58*r*Math.abs(h),.22*(1-h*h)+.42*v*v]
  })
  const nib=tube([[0,-.611,.22],[0,.19,.22],[.104,2.71,.323],[.427,5.41,.64]],.074)
  function silverPen(p){
    p(kit.plinth,m.edge,0,0,0,1.645,.342,1.425,ink)
    for(const [y,w,l] of [[.31,1.38,.21],[.524,1.19,.47],[.98,1.34,.142]]){
      p(kit.abacus,metal,0,y,0,w,l,w,y===.524?silver:brass)
    }
    p(kit.urn,m.plain,-.677,1.106,.186,3.521,2.49,3.52,cloth)
    p(drum,metal,-.677,2.486,.186,.627,.179,.627,gold)
    p(drum,m.tide,-.677,2.583,.186,.513,.062,.513,0x222667)
    p(plume,metal,-.614,2.657,.096,.96,.887,.98,silver,0,0,-.277)
    p(nib,metal,-.614,2.657,.096,.96,.887,.98,gold,0,0,-.277)
    for(const a of [.13,-.71])p(ring,metal,0,4.293,-.067,1.917,1.917,2.91,brass,a,.33)
    for(const s of sides){
      p(kit.garnet,m.glow,1.132*s,1.29,.621,.155,.513,.193,light)
      p(kit.abacus,metal,1.132*s,1.119,.621,.224,.192,.225,brass)
    }
    p.light(1.132,1.87,.781)
    return [1.684,1.475,7.61]
  }
  function chronometer(p){
    transit(p)
    p(kit.plinth,m.edge,0,0,-1.154,1.924,.23,.404,ink)
    for(const s of sides){
      p(kit.clusteredPier,m.plain,s*1.446,.134,-1.236,.176,3.157,.218,ebony)
      p(kit.abacus,metal,s*1.446,3.19,-1.236,.247,.29,.242,brass)
    }
    p(drum,m.plain,0,4.591,-1.22,1.91,.242,1.91,cloth,0,q)
    for(const s of sides){
      p(ring,metal,0,4.591,-1.22+.154*s,1.89,1.89,2.34,gold)
      for(let j=0;j<12;j++){
        const a=j*PI/6
        p(cube,metal,1.606*sin(a),4.591+1.606*cos(a),-1.22+.171*s,.061,j%3?.238:.421,.067,gold,0,0,-a)
      }
      p(cube,metal,.386,5.118,-1.22+.222*s,.082,1.604,.071,gold,0,0,-.633)
      p(cube,metal,-.48,4.738,-1.22+.252*s,1.379,.061,.088,gold,0,0,-.296)
      p(kit.star,m.glow,0,4.591,-1.22+.265*s,.156,.154,.188,light)
    }
    return [1.949,1.595,6.62]
  }
  function lift(p,n){
    winch(p,n)
    for(const s of sides){
      p(chain,metal,s*.538,1.617,.745,1,1.12,1,brass,0,0,0,25)
      p(drum,metal,s*.538,5.143,.39,.424,.213,.424,gold,q,0,q)
      p(kit.ratchet,metal,s*.538,5.143,.39,1.37,1.37,1,brass,q,0,0,29)
      p(drum,m.plain,s*.538,4.149,.004,.061,2.12,.061,ink)
      p(kit.abacus,m.edge,s*.538,2.796,.004,.333,.787,.333,silver)
      p(kit.binding,metal,s*.538,3.168,.004,.38,.104,.38,brass)
      p(kit.clusteredPier,m.plain,s*1.423,.31,-.638,.187,4.868,.198,oak)
    }
    p(cube,m.plain,0,5.171,-.558,3.47,.318,.448,oak)
    p(cube,metal,0,5.263,-.067,3.49,.121,1.15,gold)
    return [2,1.12,5.76]
  }
  function wax(p,n){
    table(p)
    for(let i=-2;i<=2;i++){
      const x=i*.58,d=.37*sin(i+n)
      p(drum,metal,x,1.223,d,.22,.132,.22,brass)
      p(drum,m.plain,x,1.476,d,.135,.38,.135,ebony)
      p(kit.garnet,metal,x,1.626,d,.17,.264,.177,gold)
    }
    p(kit.basin,metal,0,1.165,.621,.281,.237,.281,brass)
    p(drum,m.plain,0,1.386,.621,.293,.034,.293,red)
    for(const s of sides){
      candle(p,s*1.53,1.16,-.639)
      p(cube,m.plain,s*.974,1.191,.665,.689,.057,.388,paper,s*.153)
      p(drum,m.plain,s*.974,1.26,.665,.096,.078,.096,red)
    }
    p.light(1.436,1.957,-.432)
    return [1.81,1.026,2.05]
  }
  function chart(p,n){
    table(p)
    p(cube,m.plain,0,1.868,-.124,2.683,1.93,.063,n%2?ink:paper,0,-.692)
    for(const s of sides){
      p(drum,m.plain,0,1.87+s*.74,-.124-s*.617,.093,3.137,.093,oak,0,0,q)
      for(const d of sides)p(drum,metal,s*1.471,1.87+d*.74,-.124-d*.617,.147,.176,.147,gold,0,0,q)
      p(cube,metal,s*1.13,1.812,-.739,.077,1.354,.077,brass)
    }
    p(ring,metal,0,1.91,-.071,.814,.814,1.075,brass,0,-.692)
    for(let j=0;j<8;j++){
      const a=tau*j/8+.147*n
      p(kit.star,metal,.704*sin(a),1.924+.538*cos(a),-.068-.45*cos(a),.092,.133,.044,gold,0,-.692)
    }
    return [1.81,1.071,2.87]
  }
  // Ordered from the arrival display to the outer work bays, by campaign ID.
  // A pair of outward wings flank each centre aisle.
  const stock=[
    [globe,folio,drawers,scribe,rolls], // 0 借阅长廊
    [harp,clavichord,scribe], // 1 舞踏馆东扉
    [drawers,press,chart,balance], // 2 铜版目录
    [ladder,ladder,armor,cabinet], // 3 双梯伏廊
    [press,wax,folio,drying], // 4 裁纸祭台
    [armor,guardRack,guardRack,drawers], // 5 失物兵库
    [drawers,armor,wax,cart], // 6 寄存卫所
    [drying,drying,bath,rolls], // 7 晒纸院
    [wax,guardRack,press,fountain], // 8 漆印看守
    [press,chart,pigments,rolls], // 9 印版回廊
    [folio,globe], // 10 后殿书桥
    [globe,ladder,scribe,chart], // 11 登星大阶
    [balance,pigments,scribe,wax], // 12 磨金阶
    [fountain,bath,pigments,rolls], // 13 靛池阶
    [globe,transit,scribe,chart,rolls], // 14 天球仪厅
    [drawers,bath,cabinet,grimoire], // 15 黑墨暗柜
    [folio,scribe,pigments,balance], // 16 鎏金抄本室
    [drying,guardRack,rolls,cart], // 17 悬纸卫廊
    [brazier,press,rolls,wax], // 18 焚稿监院
    [scribe,armor,pigments,drying], // 19 赤笔巡廊
    [transit,armor,globe,chart], // 20 量星卫队
    [folio,scribe,balance,rolls], // 21 校勘灯房
    [grimoire,folio,cabinet], // 22 失传底本
    [globe,transit,chart], // 23 黄道阶
    [transit,balance,chart,press], // 24 刻针阶
    [transit,transit,scribe,globe], // 25 东测廊
    [globe,chart,transit], // 26 中天阶
    [transit,brazier,scribe,globe], // 27 观测灯室
    [armor,drawers,grimoire], // 28 秘钥卫队
    [instrument,instrument,harp,scribe], // 29 羽管谱厅
    [harp,guardRack,instrument], // 30 弦谱守卫
    [instrument,folio,harp,chart], // 31 乐师读台
    [chart,drying,transit,rolls], // 32 空白星图
    [armor,lift,grimoire,drawers], // 33 持匙监守
    [folio,brazier,globe,rolls], // 34 卷首祭坛
    [drawers,balance,globe,armor], // 35 星官密箱
    [transit,ladder,guardRack,chart], // 36 崖壁复道
    [grimoire,grimoire,brazier,armor,cabinet], // 37 禁典司书之间
    [drying,globe,folio,scribe], // 38 秘仪·梦纸
    [fountain,grimoire,pigments,bath], // 39 秘仪·蛇文
    [brazier,grimoire,wax,press], // 40 秘仪·丹符
    [drawers,cart,rolls,scribe], // 41 退信格
    [pigments,drying,fountain,scribe], // 42 墨迹夹层
    [wax,press,brazier,balance], // 43 封蜡台
    [brazier,scribe,cart,guardRack], // 44 书阶营地
    [ladder,rolls,globe], // 45 书井螺阶
    [globe,brazier,chart,scribe], // 46 坠星底厅
    [guardRack,transit,armor], // 47 书井东哨
    [globe,balance,bath], // 48 星砂内庭
    [armor,guardRack,folio,globe], // 49 书井藏兵室
    [brazier,drying,folio], // 50 旧纸灯龛
    [globe,scribe,transit,ladder], // 51 讲坛折阶
    [globe,rolls,chart,scribe], // 52 群星前廊
    [scribe,armor,balance,wax], // 53 金笔卫所
    [folio,globe,grimoire,chart], // 54 群星讲坛
    [armor,chart,guardRack,transit], // 55 讲坛藏兵室
    [globe,brazier,rolls], // 56 群星灯龛
    [globe,transit,brazier,chart], // 57 占星石阶
    [transit,scribe,globe], // 58 占星前廊
    [armor,transit,scribe,globe], // 59 星仪卫所
    [globe,balance,chart,transit], // 60 占星内庭
    [armor,globe,guardRack], // 61 占星藏兵室
    [globe,brazier], // 62 占星灯龛
    [ladder,globe,grimoire], // 63 穹顶螺阶
    [globe,grimoire,rolls], // 64 穹顶前廊
    [armor,globe,guardRack,brazier], // 65 星冠宿卫
    [cabinet,ladder,drawers,rolls], // 66 穹顶密道
    [armor,guardRack,transit], // 67 天文藏兵室
    [globe,transit,chart,scribe], // 68 天文穹顶
    [lift,ladder,cabinet], // 69 梯架绞车
    [cart,cart,rolls], // 70 还书车道
    [rolls,rolls,cabinet,ladder], // 71 卷轴库
    [bath,drying,bath,pigments], // 72 羊皮浸槽
    [folio,scribe,pigments,rolls,scribe], // 73 抄经工坊
    [fountain,pigments,bath,scribe,rolls], // 74 蓝墨铺
    [fountain,bath,drying,pigments], // 75 淬墨槽
    [grimoire,bath,chart,rolls], // 76 沉字暗道
    [fountain,winch,bath,pigments], // 77 引墨沟
    [scribe,globe,rolls,transit], // 78 星井西廊
    [transit,globe,chart,scribe], // 79 星井东廊
    [folio,transit,balance], // 80 子午读台
    [press,press,press,rolls], // 81 压书机房
    [drying,bath,drying,press], // 82 水印晒台
    [drying,ladder,drying,rolls], // 83 晾纸楼
    [balance,pigments,press,rolls], // 84 灰粉秤台
    [drawers,globe,chart,scribe], // 85 历法侧库
    [transit,balance,chart,globe], // 86 黄铜分度室
    [drawers,transit,cabinet,ladder], // 87 星表柜
    [globe,cabinet,ladder,chart], // 88 朔望书架
    [harp,instrument,cabinet], // 89 乐谱墙
    [clavichord,scribe,winch,harp], // 90 乐谱架桥
    [instrument,globe,drawers], // 91 星调暗格
    [instrument,harp,clavichord,rolls], // 92 轮唱间
    [chronometer,winch,globe], // 93 钟盘望台
    [globe,globe,transit,scribe], // 94 环星侧厅
    [globe,chart,rolls], // 95 金环望廊
    [brazier,rolls,globe], // 96 落星栈道
    [globe,transit,chart], // 97 上弦栈道
    [folio,silverPen,transit,grimoire], // 98 天顶书签
    [lift,globe,balance], // 99 天轴机箱
    [cabinet,grimoire,brazier,drawers], // 100 禁书下廊
    [lift,lift,guardRack], // 101 锁链房
    [winch,balance,lift,ladder], // 102 绞盘配重
    [cabinet,instrument,chart,rolls], // 103 回声书橱
    [silverPen,scribe,transit,chart,rolls], // 104 银笔露台
    [grimoire,cabinet,ladder,brazier], // 105 禁书阁
    [winch,drying,grimoire], // 106 封禁卷帘
    [brazier,brazier,rolls,press], // 107 逐字焚室
    [press,grimoire,drawers,balance], // 108 黯金封套
  ]
  const colors={
    entry:[0x683e85,violet],script:[0x93223a,wick],ink:[0x23467a,new Color(.13,1.4,4)],
    well:[0x593578,violet],score:[0x81223b,wick],index:[0x155c53,new Color(.27,2.29,1.731)],
    sky:[0x305694,new Color(.62,1.46,3)],ban:[0x75132c,new Color(4,.23,.16)]
  }
  const mat=new CircleGeometry(3.72,8,PI/8)
  const welt=new RingGeometry(3.51,3.596,8,1,PI/8)
  let cloth,light,dye
  const triggers=new Set(layout.survey.devices.map(g=>g.trigger))
  // A flat 2×2 junction is 7.6 m from all other candidates. Only the
  // pre-existing pier or stage at that junction can overlap the station.
  const occupied=new Set()
  const key=(x,z,h)=>Math.round(x/7.6-.5)+256*Math.round(-z/7.6-.5)+65536*Math.round(h)
  for(const b of layout.blocks){
    if(Math.abs(b.x-7.6*(Math.floor(b.x/7.6)+.5))<3&&Math.abs(b.z-7.6*(Math.floor(b.z/7.6)+.5))<3){
      occupied.add(key(b.x,b.z,b.layer))
    }
  }
  for(const zone of layout.zones.values()){
    const {cells,id,kind,h}=zone
    cloth=colors[kind][0]
    light=colors[kind][1]
    dye=new Color(cloth).multiplyScalar(.34)
    if(id===37)place(throne,0,h,-159.5*7.6+.9,0,id)
    const models=stock[id],[east,north]=displays[id]
    const motif=decorate(zone,cloth,light)
    const flat=new Set(cells.filter(t=>!t.step&&!triggers.has(t)&&!t.sides.some(e=>e.stair||e.port||e.door))
      .map(t=>t.i+t.j*256))
    const corners=[]
    for(const {i,j,x,z} of cells){
      if(![0,1,256,257].every(d=>flat.has(i+256*j+d)))continue
      const a=i+.5-zone.i,b=j+.5-zone.j
      if(Math.max(Math.abs(a),Math.abs(b))<1)continue
      if((kind==='entry'||id===37)&&Math.abs(i+.5)<1)continue
      // Keep the pendulum's footprint clear but use the edges of the bottom hall.
      if(id===46&&Math.max(Math.abs(i+.5),Math.abs(j-32.5))<2)continue
      if(occupied.has(key(x+3.8,z-3.8,h)))continue
      const yaw=Math.abs(a)>Math.abs(b)?-Math.sign(a)*q:b>0?0:PI
      corners.push({x:x+3.8,z:z-3.8,a,b,yaw,score:-Math.hypot(2*a-east,2*b-north)})
    }
    const count=Math.max(models.length,Math.ceil(flat.size/(id===46?4:6)))
    // In long galleries align the first two exhibits across the aisle.
    // In small workshops return the second bench at right angles.
    const gallery=['entry','index','well','score'].includes(kind)||models[0]===models[1]
    for(let k=0;k<count&&corners.length;k++){
      let best=corners.reduce((a,b)=>a.score>b.score?a:b)
      // Group the nearest work bays around the four sides of the main aisle,
      // then spread secondary stock out into the remoter annexes.
      if(k>0&&k<4&&best.score<=5){
        const near=corners.filter(c=>c.score>1.3&&Math.max(Math.abs(c.a),Math.abs(c.b))<(id===46?3:2))
        if(near.length)best=near.reduce((a,b)=>a.score>b.score?a:b)
      }
      if(k&&best.score<1.31)break
      const {x,z,a,b,yaw}=best
      let model=models[k%models.length]
      if(k>=models.length){
        if(model===silverPen)model=scribe
        if(model===chronometer)model=transit
      }
      const p=place(model,x,h,z,yaw,id+k)
      if(id===3&&model===ladder){
        // Opposite-handed stair models crown the two rolling ladders.
        const dir=Math.sign(a)
        p(cube,metal,0,8.681,-.69,.186,6.447,.186,gold)
        for(let j=0;j<17;j++){
          const turn=dir*j*.278,u=sin(turn),v=cos(turn),y=7.21+j*.237
          p(cube,m.plain,.96*u,y,-.69+.96*v,.481,.164,1.88,ebony,turn)
          p(cube,metal,1.878*u,y,-.69+1.878*v,.519,.146,.112,gold,turn)
          if(!(j%4)){
            p(cube,metal,1.82*u,y+.39,-.69+1.82*v,.08,.78,.08,gold)
            p(kit.garnet,m.glow,1.82*u,y+.866,-.69+1.82*v,.129,.311,.12,light)
          }
        }
        p(kit.moon,metal,0,11.816,-.69,.659,.743,.348,gold)
      }
      if(k<4||model===transit||model===globe||model===brazier){
        p(mat,m.plain,0,.028,0,1,1,1,dye,0,-q,0,103)
        p(welt,metal,0,.033,0,1,1,1,gold,0,-q,0,83)
        for(const s of sides)p(kit.star,metal,0,.045,2.797*s,.337,.413,.057,gold,0,-q,0,47)
      }
      p(plane,m.plain,0,.036,0,5.28,4.5,1,ebony,0,-q,0,89)
      p(plane,m.plain,0,.04,0,4.88,4.12,1,dye,0,-q,0,59)
      for(const s of sides){
        p(cube,metal,0,.045,s*2.12,5.12,.012,.043,gold,0,0,0,39)
        p(cube,metal,s*2.49,.045,0,.043,.012,4.36,gold,0,0,0,39)
      }
      if(k<2||k%5===4||id===46&&k<6){
        surround(p,id,k,model,motif)
        const d=k===0?1.93:1.79
        Object.assign(layout.block(x-d*sin(yaw),z-d*cos(yaw),2.22,.29,7.84),{layer:h,angle:yaw})
      }
      for(const c of corners){
        const distance=Math.min(5,Math.hypot(a-c.a,b-c.b))-.058*Math.hypot(c.a,c.b)
        c.score=k?Math.min(c.score,distance):distance
        if(!k&&distance>1.3){
          const error=gallery?(Math.abs(a)>Math.abs(b)?Math.hypot(a-c.a,b+c.b):Math.hypot(a+c.a,b-c.b)):Math.hypot(b-c.a,a+c.b)
          if(error<1.42)c.score=8-error
        }
      }
    }
  }
}
