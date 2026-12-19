import {Color} from './vendor/three.js'
import {PI,tau,V,cos,sin,grid,join} from './geometry.js'
import {front} from './outer-gate.js'

const q=PI/2,sides=[-1,1],brass=0xc99551,gold=0xffd180,oak=0x884435,ebony=0x412331
const ink=0x24223b,paper=0xffe1af,silver=0xd7e5ff,velvet=0x703e9b,red=0xaf2749
const violet=new Color(1.59,.36,3.57),wick=new Color(5,1.87,.41)
const bindings=[0xad4742,0x593651,0x344e60,0x88583c,0x412437,0x516c6b]

export function furnishArchive({layout,put,m,kit,cube,drum,flame,lanterns}){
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
    const p=(g,mat,u,v,k,w,h,d,c,r,rx,rz)=>{
      const reach=model===throne?111:(g===tether||Math.max(w,h,d)<1)?21:43
      emit(g,mat,u,v,k,w,h,d,c,r,rx,rz,reach)
    }
    p.light=(u,v,k)=>lanterns.push(V(x+u*cos(yaw)+k*sin(yaw),y+v,z+k*cos(yaw)-u*sin(yaw)))
    const [rx,rz,top]=model(p,seed)
    Object.assign(layout.block(x,z,rx,rz,top),{angle:yaw,layer:y})
  }

  const stock={
    0:[scribe,scribe,cabinet,cabinet],2:[cabinet,cabinet,rolls],3:[rolls,cabinet],11:[scribe,scribe],
    4:[press,rolls,drying],7:[drying,drying,rolls],9:[press,press,pigments],13:[pigments,rolls],
    16:[scribe,scribe,pigments],17:[drying,rolls],18:[press,cabinet,rolls],21:[scribe,cabinet],
    22:[grimoire,scribe],23:[transit,scribe],25:[transit,transit,rolls],27:[scribe,transit],
    37:[grimoire,grimoire,cabinet,cabinet],38:[drying,scribe,drying],39:[grimoire,pigments,rolls],
    41:[cabinet,rolls,scribe],42:[pigments,drying,scribe],43:[scribe,rolls],44:[scribe,cabinet],
    69:[cabinet,rolls],71:[rolls,rolls,cabinet],72:[drying,pigments],73:[scribe,scribe,scribe,pigments,rolls],
    74:[pigments,scribe,rolls],75:[pigments,drying,drying],77:[pigments,rolls],
    81:[press,press,press,rolls],82:[drying,drying,rolls],83:[drying,drying,drying],
    84:[pigments,press],85:[cabinet,rolls,scribe],86:[transit,scribe,transit],87:[cabinet,cabinet,rolls]
  }
  const wings={
    script:[rolls,scribe,cabinet],ink:[pigments,cabinet,scribe],index:[transit,cabinet,rolls,scribe],
    well:[scribe],score:[clavichord,scribe,rolls],ban:[grimoire,cabinet,scribe]
  }
  const triggers=new Set(layout.survey.devices.map(g=>g.trigger))
  for(const zone of layout.zones.values()){
    const {cells,id,kind,h}=zone
    if(id===37)place(throne,0,h,-159.5*7.6+.9,0,id)
    const models=stock[id]||wings[kind]
    if(!models||id===46)continue

    // A workbench spans four adjoining floor slabs. Never use a landing
    // or one of the even/even intersections reserved for a vault pier.
    const flat=new Set(cells.filter(t=>!t.step&&!triggers.has(t)&&!t.sides.some(e=>e.stair||e.port))
      .map(t=>t.i+t.j*256))
    const corners=[]
    for(const {i,j,x,z} of cells){
      if(!(i%2||j%2)||![0,1,256,257].every(d=>flat.has(i+256*j+d)))continue
      const a=i+.5-zone.i,b=j+.5-zone.j
      if(Math.max(Math.abs(a),Math.abs(b))<1)continue
      if((kind==='entry'||id===37)&&Math.abs(i+.5)<1)continue
      if(kind==='well'&&Math.max(Math.abs(i+.5),Math.abs(j-32.5))<6)continue
      if(layout.blocks.some(t=>t.layer===h&&Math.abs(t.x-x-3.8)<3&&Math.abs(t.z-z+3.8)<3))continue
      const yaw=Math.abs(a)>Math.abs(b)?-Math.sign(a)*q:b>0?0:PI
      corners.push({x:x+3.8,z:z-3.8,a,b,yaw,score:-Math.hypot(a,b-1.5)})
    }
    const count=stock[id]?.length??Math.ceil(flat.size/(kind==='well'?44:19))
    for(let k=0;k<count&&corners.length;k++){
      const best=corners.reduce((a,b)=>a.score>b.score?a:b)
      if(k&&best.score<1.43)break
      const {x,z,a,b,yaw}=best
      place(models[(k+(stock[id]?0:id))%models.length],x,h,z,yaw,id+k)
      for(const c of corners){
        const distance=Math.min(4,Math.hypot(a-c.a,b-c.b))-.18*Math.hypot(c.a,c.b)
        c.score=k?Math.min(c.score,distance):distance
      }
    }
  }
}
