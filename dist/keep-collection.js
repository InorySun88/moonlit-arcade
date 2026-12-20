import {PI,sin,cos,tau,grid,rings,tube} from './geometry.js'

const q=PI/2,sides=[-1,1],gold=0xf4bc67,bronze=0xb16c39,steel=0xc2d2eb,ash=0x87899e
const ink=0x252636,ebony=0x151624,oak=0x6f3621,ivory=0xffe7b1,red=0x9d1731,teal=0x116863,plum=0x632046,blue=0x193a72

// The same spans can be slung as a catenary or turned upright as a carved rib.
export function casting(){
  const swag=tube([[-1,1,0],[-.62,.34,0],[0,0,0],[.62,.34,0],[1,1,0]],.037,5,16)
  const cord=tube([[0,1,0],[.097,.561,0],[.298,.192,0],[.652,.041,0],[1,0,0]],.021,5,14)
  const cloak=grid(38,12,(u,v)=>{
    const x=2*u-1,pleat=cos(x*22)
    return [x*(1-.83*v),v+.054*(1-v)*pleat,.139*pleat+.133*x*x-.185*v]
  },true)
  const robe=grid(24,8,(u,v)=>{
    const a=tau*u,r=(1-.52*v)*(.89+.11*cos(10*a))
    return [r*sin(a),v,r*cos(a)]
  },true)
  const sail=grid(12,8,(u,v)=>[(u-.5)*(1-.19*v),v,.22*sin(PI*u)*sin(PI*v)])
  const lateen=grid(12,8,(u,v)=>[u*(1-.91*v),v-.174*u*v,.251*sin(PI*u)*sin(PI*v)])
  const gunwale=tube(Array.from({length:15},(_,i)=>{
    const a=PI*i/14
    return [3.12*cos(a),1.48+.51*cos(a)**4,1.38*sin(a)]
  }),.077,6,24)
  const bilge=tube(Array.from({length:13},(_,i)=>[cos(i*PI/12),1-sin(i*PI/12),0]),.047,5,20)
  // The same royal portrait survives as a weathered statue and a silver death mask.
  // Vary the depth of the carving at the brow, sockets, nose, lips and chin.
  const head=rings([[0,.11,.19,.29],[.08,.31,.33,.198],[.43,.621,.52,.066],[.96,.827,.61,0],
    [1.42,.897,.663,-.052],[1.87,.841,.613,-.072],[2.246,.53,.441,-.09],[2.371,.06,.064,-.143]],
    40,44,(a,y,w,d,z)=>{
      const x=w*sin(a),u=Math.abs(x)
      const relief=(X,Y,r,h)=>Math.exp(-(((u-X)/r)**2+((y-Y)/h)**2))
      const f=.115*relief(.356,1.357,.31,.094)-.112*relief(.36,1.17,.256,.103)
        +.097*relief(.516,.921,.27,.231)+.207*relief(0,1.084,.112,.423)
        +.214*relief(0,.799,.14,.115)+.096*relief(.146,.746,.083,.067)
        +.096*relief(.086,.533,.175,.053)+.088*relief(0,.441,.224,.062)+.093*relief(0,.161,.246,.153)
      return [x,y,z+d*cos(a)+f*Math.max(0,cos(a))]
    })
  const lid=sides.map(s=>tube([[.153*s,1.137,.584],[.323*s,1.102,.506],[.482*s,1.128,.462],[.616*s,1.193,.431]],.028,5,10))
  const fracture=tube([[.761,1.541,.28],[.569,1.401,.541],[.636,1.274,.439],[.486,1.202,.449],
    [.552,1.005,.53],[.482,.836,.567],[.593,.671,.402]],.018,4,12)
  const serpent=tube([[-.626,1.244,0],[.829,1.406,.007],[1.57,1.992,.13],[1.249,2.56,.12],
    [1.046,3.098,.086],[1.384,3.688,.063],[1.127,4.191,.056],[.701,4.279,0]],.232,10,33)
  const folio=grid(28,5,(u,v)=>{
    const t=Math.abs(2*u-1)
    return [u*2-1,v+.032*sin(PI*t),.136*sin(PI*t)]
  })
  const rib=tube([[.066,1.054,0],[.772,.924,.168],[1.422,.465,.271],[1.697,-.164,.114]],.064,7,16)
  const sickle=grid(24,4,(u,v)=>{
    const t=sin(u*PI)
    return [1.346-3.372*u,4.383-.674*u+.864*t+(.491*(1-u)+.132*t)*v,.067*sin(v*PI)]
  })
  const surge=grid(21,21,(u,v)=>{
    const a=tau*(u+1.36*v)
    const r=.173+.413*(1-v)**3+.133*v+.109*sin(u*tau*3)
    return [r*sin(a),v,r*cos(a)]
  },true)
  const crest=tube(Array.from({length:27},(_,j)=>{
    const v=j/26,r=.289+.428*(1-v)**3+.094*v,a=v*tau*1.36
    return [r*sin(a),v,r*cos(a)]
  }),.025,5,37)
  return {swag,cord,cloak,robe,sail,lateen,gunwale,bilge,head,lid,fracture,serpent,folio,rib,sickle,surge,foam:crest}
}

// Local coordinates. Carvings and hanging pieces face the primary approach.
// Unscaled bases are 4.46 m wide. The highest chains run in the lift hall.
export function centrePiece({p,bar,gem,hoop,coin,candle,chain,pennant,blade,helm,shield,wheel,cargo,
  k,m,cube,ring,drum,disc,globe,hull,color,lamp,angle,workshop,swag,cord,cloak,robe,sail,lateen,gunwale,bilge,head,lid,fracture,serpent,folio,rib,sickle,surge,foam},model){
  function ball(u,y,v,r,c=gold,h=r,d=r){
    p(globe,c===lamp?m.glow:c===ebony?m.plain:m.bronze,u,y,v,r,h,d,c)
  }
  function post(u,y,v,r,H,c=gold){
    p(drum,c===oak?m.plain:m.bronze,u,y+H/2,v,r,H,r,c)
  }
  function star(u,y,v,r,c=gold){
    p(k.star,m.bronze,u,y,v,r,r*1.34,.44,c)
  }
  function sun(u,y,v,r){
    for(let i=0;i<16;i++){
      const a=i*PI/8
      p(k.sunRay,m.bronze,u+r*.98*cos(a),y+r*.98*sin(a),v,r*(i%2?.29:.58),r*.73,.32,gold,0,0,a)
    }
    coin(u,y,v+.02,r,ebony)
    hoop(u,y,v+.032,r)
    p(k.dialRim,m.bronze,u,y,v+.061,r*.921,r*.921,.291,bronze)
    for(const s of sides)star(u+s*.748*r,y+.198*r,v+.074,.051*r,ivory)
  }
  function moon(u,y,v,r,c=gold,tilt=.74){
    p(k.moon,m.bronze,u,y,v,r,r,1.06,c,0,0,tilt)
  }
  function dial(u,y,v,r,tilt=.43){
    hoop(u,y,v,r)
    hoop(u,y,v,r*.9,bronze)
    for(let i=0;i<24;i++){
      const a=i*PI/12
      bar(u+r*.95*sin(a),y+r*.95*cos(a),v,.042,r*(i%3?.088:.22),.049,i%3?bronze:steel,-a)
    }
    for(const s of sides)p(ring,m.bronze,u,y,v,r*.99,r*.31,1.44,s>0?gold:steel,0,s*.54,s*tilt)
    ball(u,y,v,r*.27,ebony)
    moon(u,y,v+r*.28,r*.29)
    for(const s of sides)ball(u+r*s*.86*cos(tilt),y+r*s*.86*sin(tilt),v+.16,.104,s>0?lamp:gold)
  }
  function plinth(){
    for(const [y,w,H,c] of [[0,2.17,.22,ash],[.22,2,.112,gold],[.332,1.77,.54,ink],[.872,1.93,.128,bronze],[1,2.04,.12,steel]])
      p(k.plinth,c===ash||c===ink||c===steel?m.edge:m.bronze,0,y,0,w,H,w*.426,c)
    if(workshop){
      for(const s of sides)for(let j=0;j<5;j++)bar((.34+j*.291)*s,.618,.774,.082,.397,.061,bronze,-s*.292)
      wheel(0,.593,.788,.22)
    }else{
      for(let i=-3;i<=3;i++)star(i*.46,.61,.78,i?.101:.19)
      for(const s of sides)p(swag,m.bronze,s*.754,.437,.791,.657,.351,.368,bronze)
    }
  }
  function dais(){
    if(workshop){
      bar(0,1.006,0,4.25,.228,1.82,oak)
      for(const s of sides){
        bar(0,.131,s*.636,4.312,.262,.416,ink)
        bar(0,1.012,s*.917,4.25,.067,.046,bronze)
        for(const d of sides){
          const u=s*1.658,v=d*.633
          bar(u,.575,v,.369,.642,.343,oak)
          bar(u,.322,v,.444,.168,.416,bronze)
          bar(s*.803,.578,v,.165,1.688,.278,oak,-s*1.166)
          coin(u,1.012,d*.948,.071,steel)
        }
      }
      return
    }
    for(const [y,r,H,c] of [[.12,2.12,.24,ash],[.31,1.97,.14,bronze],[.64,1.69,.52,ink],[.94,1.81,.08,gold],[1.05,1.94,.14,color]])
      p(drum,c===ink||c===ash?m.edge:m.bronze,0,y,0,r,H,r*.447,c)
    for(let j=0;j<10;j++){
      const a=j*PI/5
      post(1.69*sin(a),.37,.758*cos(a),.06,.54,gold)
      gem(1.64*sin(a+PI/10),.49,.733*cos(a+PI/10),.069,.32)
    }
  }
  function candles(u,y,v,n=3){
    for(let i=0;i<n;i++)candle(u+.144*(i-(n-1)/2),y,v+.091*(i%2),.28+.113*((3*i+1)%5))
  }
  function shrine(top=5.32){
    p(k.ogive,m.carpet,0,1.12,-.59,1.73,top-1.12,.16,color)
    p(k.archivolt,m.edge,0,1.1,-.53,1.81,top-1.05,.37,ash)
    p(k.giltRib,m.bronze,0,1.1,-.43,1.8,top-1.04,.15,gold)
    for(const s of sides){
      p(k.clusteredPier,m.edge,s*1.78,1.12,-.49,.208,top-1.68,.236,steel)
      p(k.pinnacle,m.bronze,s*1.78,top-.59,-.49,.29,1.14,.3,gold)
      for(const y of [1.26,top-.77])post(s*1.78,y,-.49,.264,.19,bronze)
      candles(s*1.68,1.12,.44)
    }
  }
  function frame(H=4.78){
    for(const s of sides){
      const u=s*1.73
      for(const t of sides){
        bar(u,.66,t*.39,.21,1.29,.22,oak)
        bar(u,.19,t*.39,.264,.29,.26,bronze)
      }
      bar(u,(H+1.12)*.5,-.28,.29,H-1.12,.34,oak)
      bar(s*1.24,H-.64,-.32,.178,1.51,.22,bronze,-s*.79)
      for(const y of [1.14,H*.64,H-.24]){
        bar(u,y,-.28,.37,.176,.42,gold)
        coin(u,y,-.05,.063,ink)
      }
    }
    bar(0,.37,0,4.14,.24,1.42,oak)
    bar(0,1.16,0,4.22,.22,1.59,oak)
    bar(0,H,-.28,4.18,.198,.35,oak)
    bar(0,H+.131,-.28,4.24,.066,.41,gold)
    for(let j=-4;j<=4;j++)coin(j*.45,1.17,.801,.068,gold)
  }
  function wings(u,y,v,w,H,c=steel){
    for(const s of sides)for(let i=0;i<6;i++){
      const a=s>0?k.pinion:k.leftPinion,b=s>0?k.rachis:k.leftRachis
      const x=u+s*.321*w,h=H*(1.054-i*.091),z=v+i*.039
      const r=-s*(.453+i*.154)
      p(a,m.bronze,x,y,z,w*.342,h,w*.31,i%2===0?c:ash,0,0,r)
      p(b,m.bronze,x,y,z+.021,w*.342,h,w*.31,gold,0,0,r)
    }
  }
  function crown(u,y,v,w){
    p(drum,m.carpet,u,y+.38*w,v,w*.78,w*.57,w*.53,red)
    for(const dy of [.143,.35,.64])p(ring,m.bronze,u,y+dy*w,v,w,w*.626,3,gold,0,q)
    for(let i=0;i<10;i++){
      const a=i*PI/5,x=u+w*sin(a),z=v+.63*w*cos(a)
      p(k.pinnacle,m.bronze,x,y+.18*w,z,.22*w,(i%2?.86:1.16)*w,.19*w,gold)
      gem(x,y+.45*w,z,.11*w,.32*w)
      ball(x,y+(i%2?1.04:1.35)*w,z,.094*w)
    }
    ball(u,y+.67*w,v,.16*w)
    star(u,y+1.02*w,v,.22*w)
  }
  function guard(u,y,v,r,tilt=0){
    p(k.plinth,m.edge,u,y,v,1.56*r,.48*r,1.34*r,ash)
    if(model==='bowed'){
      p(robe,m.carpet,u,y+.61*r,v,1.81*r,4.41*r,1.69*r,plum)
      const grip=y+4.373*r
      for(const g of [k.brokenBlade,k.bladeTip])p(g,m.bronze,u,grip,v+1.792*r,1.617*r,3.81*r,.114,steel,0,0,PI)
      bar(u,grip,v+1.808*r,2.621*r,.344*r,.264*r,gold)
      bar(u,grip+.649*r,v+1.807*r,.261*r,1.343*r,.316*r,ink)
      ball(u,grip+1.336*r,v+1.807*r,.303*r)
    }
    for(const s of sides){
      const x=u+s*.643*r
      post(x,y+.493*r,v,.396*r,3.55*r,ink)
      post(x,y+.711*r,v,.423*r,1.44*r,steel)
      for(const h of [.81,1.98,3.67])post(x,y+h*r,v,.463*r,.113*r,bronze)
      ball(x,y+2.32*r,v+.293*r,.454*r,bronze,.524*r,.272*r)
      bar(x,y+.689*r,v+.247*r,.862*r,.418*r,1.49*r,steel)
      p(k.pauldron,m.bronze,u+1.71*r*s,y+5.894*r,v,.563*r,.728*r,.671*r,color,0,0,s*.22)
      bar(u+1.807*r*s,y+5.687*r,v+.268*r,.747*r,1.779*r,.789*r,ink,s*.067)
      bar(u+1.704*r*s,y+4.477*r,v+.731*r,.699*r,1.436*r,.763*r,steel,-s*.268)
      ball(u+1.473*r*s,y+3.794*r,v+.911*r,.377*r,bronze)
    }
    p(k.fauld,m.bronze,u,y+3.666*r,v,.632*r,.75*r,.623*r,bronze)
    p(k.breastplate,m.bronze,u,y+4.911*r,v,.549*r,.899*r,.531*r,steel)
    p(k.gorget,m.bronze,u,y+7.021*r,v,.669*r,.689*r,.692*r,gold)
    p(k.crownMark,m.bronze,u,y+5.794*r,v+1.231*r,.633*r,.798*r,.149,gold)
    const neck=y+7.713*r
    const head=(g,mat,h,d,c)=>p(g,mat,u,neck+r*(h*cos(tilt)-d*sin(tilt)),v+r*(.084+h*sin(tilt)+d*cos(tilt)),r*.726,r*.802,r*.736,c,0,tilt)
    head(k.helm,m.bronze,.61,0,steel)
    head(k.cheek,m.bronze,0,0,ink)
    head(k.visorSlit,m.glow,.549,.033,lamp)
    head(k.visorLip,m.bronze,.16,.037,bronze)
    if(model==='vow')for(const s of sides)
      p(s>0?k.pinion:k.leftPinion,m.bronze,u+s*.761*r,neck+.73*r,v+.303*r,.476*r,1.97*r,.51*r,gold,0,tilt,-s*.519)
    if(tilt<.1)p(k.crest,m.plain,u,neck+1.385*r,v,.769*r,.694*r,.872*r,red,q)
  }
  function bedplate(y,w=1.61,stone=steel){
    for(const [dy,b,H,c] of [[0,1.1,.143,bronze],[.143,1,.774,stone],[.917,1.08,.138,gold],[1.055,.986,.21,ink]])
      p(k.plinth,m.edge,0,y+dy,.05,b*w,H,.612*b,c)
    for(const s of sides){
      bar(s*w*.67,y+.62,.05,.12,1.29,1.38,bronze)
      coin(s*w*.67,y+.57,.761,.081,steel)
    }
    if(model!=='hearse')p(k.crownMark,m.bronze,0,y+.3,.708,.47,.42,.104,bronze)
  }
  function barrel(y,width,r){
    p(drum,m.plain,0,y,0,r,width,r,oak,0,0,q)
    for(let i=-4;i<=4;i++)p(drum,m.bronze,i*width*.079,y,0,r+.064,width*.059,r+.064,i%2?bronze:gold,0,0,q)
    for(const s of sides){
      const u=s*width*.43
      bar(u,(1.26+y)*.5,0,.21,y-1.26,.43,ink)
      p(drum,m.bronze,u,y,0,r+.19,.18,r+.19,bronze,0,0,q)
      p(k.ratchet,m.bronze,s*width*.5,y,0,r*2.92,r*2.92,1.39,steel,q)
    }
  }
  function crest(u,y,v,r,c=gold){
    p(k.crownMark,m.bronze,u,y,v,r,r*.97,.093,c)
    star(u,y+1.24*r,v,r*.18,steel)
  }
  function lantern(u,y,v,r){
    for(const s of sides)p(k.lampBell,m.bronze,u,y+s*.89*r,v,2.94*r,2.27*r,2.94*r,gold,0,s===1?0:PI)
    for(const s of sides)bar(u+s*r,y,v,.083*r,1.92*r,.1*r,bronze)
    gem(u,y-r*.88,v,.56*r,1.82*r)
  }
  switch(model){
    case 'stoneLion':
      p(k.plinth,m.edge,0,0,0,1.491,.638,.818,ash)
      p(k.plinth,m.bronze,0,.633,0,1.524,.152,.857,gold)
      ball(0,1.656,-.102,.663,ash,.968,.619)
      ball(0,2.709,.101,.717,steel,.649,.527)
      for(let i=0;i<13;i++){
        const a=i*tau/13
        p(k.garnet,m.edge,.517*sin(a),2.71+.52*cos(a),.041,.236,.511,.449,ash,0,0,-a)
      }
      for(const s of sides){
        ball(.634*s,1.198,-.182,.346,ash,.439,.476)
        // Facing rows guard opposite halves of the seal under one paw.
        const raised=s*sin(angle)>0,lift=raised?.474:0
        post(.359*s,.975+lift,.433,.176,1.032-lift,steel)
        ball(.358*s,.913+lift,.541,.241,steel,.165,.271)
        for(let j=-1;j<=1;j++)ball(.358*s+j*.127,.882+lift,.736,.076,ivory,.102,.084)
        if(raised){
          ball(.358*s,1.021,.544,.245,ink)
          hoop(.358*s,1.021,.704,.206)
          if(s>0)moon(.358,1.021,.796,.136)
          else star(-.358,1.021,.796,.104)
        }
        ball(.538*s,3.184,.183,.201,ash,.235,.168)
        ball(.263*s,2.809,.578,.117,ink,.068,.067)
        ball(.172*s,2.557,.62,.25,ivory,.212,.185)
        candles(1.16*s,.784,.06,2)
      }
      ball(0,2.674,.763,.137,ink,.1,.097)
      hoop(0,2.17,.661,.272)
      break
    case 'sentinel':
      p(k.plinth,m.edge,0,0,0,1.473,.491,.891,ash)
      p(k.plinth,m.bronze,0,.484,0,1.34,.126,.792,gold)
      guard(0,.61,0,.341)
      for(const s of sides){
        post(s*1.238,.604,.368,.067,3.041,bronze)
        p(k.grilleSpike,m.bronze,s*1.238,3.641,.368,1.29,1.446,1.283,steel)
      }
      break
    // The entrance orrery, the elevator and the paired counterweights are
    // different pieces of the same machine. Only the original lift moves.
    case 'armillary':
      dais()
      post(0,1.12,0,.24,.95,bronze)
      for(const s of sides){
        post(1.52*s,1.12,0,.086,2.05)
        ball(1.52*s,3.26,0,.16)
        p(k.pinnacle,m.bronze,s*1.52,3.41,0,.17,.85,.18,gold)
        for(const y of [1.15,1.32,2.81])post(1.52*s,y,0,.166,.115)
        candles(s*1.137,1.12,.407)
      }
      dial(0,3.29,0,1.53)
      p(ring,m.bronze,0,3.29,0,1.79,1.206,2.33,gold,0,.963,.17)
      moon(0,3.44,.33,.83,gold,.98)
      star(0,5.16,0,.268)
      break
    case 'liftDial':
      plinth()
      for(const s of sides){
        post(s*1.54,1.12,-.18,.142,3.38,bronze)
        post(s*1.54,4.46,-.18,.194,.28)
        chain(s*1.14,1.41,-.31,10)
        candles(s*1.454,1.12,.436)
      }
      bar(0,4.92,-.21,3.51,.28,.41,bronze)
      wheel(0,4.763,-.043,.36)
      for(const s of sides)bar(s*.711,4.451,-.367,.066,1.742,.091,gold,-s*.654)
      sun(0,3.21,-.32,.94)
      p(ring,m.bronze,0,3.21,-.24,1.49,.576,1.926,steel,0,.49,.416)
      moon(0,3.03,.12,1.38,gold,1.067)
      for(let i=-3;i<=3;i++){
        const u=i*.366
        bar(u,1.66,0,.082,1.03,.117,bronze)
        gem(u,1.91,0,.068,.23)
      }
      crest(0,5.07,-.11,.59)
      break
    case 'royalTomb':case 'cherubs':
      plinth()
      sun(0,4.03,-.53,1.08)
      moon(0,4.03,-.467,.936,gold,1.029)
      star(.303,4.06,-.381,.147)
      wings(0,2.02,-.24,1.14,2.41)
      bedplate(1.12,model==='royalTomb'?1.84:1.59,model==='royalTomb'?ash:steel)
      if(model==='royalTomb'){
        crown(0,2.37,.12,.629)
        for(const s of sides){
          p(k.urn,m.bronze,s*1.36,2.39,.09,1.13,1.78,1.14,gold)
          gem(s*1.36,3.411,.091,.087,.431)
          candles(s*1.017,2.391,.47)
        }
      }else{
        candles(0,2.39,.17,7)
        for(const s of sides)guard(s*1.32,2.39,.14,.19,.25)
      }
      break
    case 'throne':
      plinth()
      wings(0,2.05,-.63,1.15,2.61)
      sun(0,4.58,-.41,.842)
      moon(0,4.58,-.352,.753,gold,.394)
      star(.217,4.607,-.293,.109)
      p(k.ogive,m.carpet,0,1.11,-.18,.832,2.92,.31,red)
      p(k.archivolt,m.bronze,0,1.11,-.11,.848,2.95,.23,gold)
      bar(0,1.58,.24,1.55,.93,.93,red)
      bar(0,2.03,.27,1.61,.118,1.06,gold)
      for(const s of sides){
        bar(s*.762,1.96,.28,.19,1.73,.87,bronze)
        ball(s*.762,2.89,.55,.164)
        post(s*.762,2.79,-.028,.098,1.116)
        p(k.pinnacle,m.bronze,s*.762,3.894,-.028,.171,.638,.167,gold)
        candles(s*1.54,1.14,.39)
      }
      crest(0,2.91,.023,.47)
      break
    case 'suspended':case 'tilted':{
      const west=model==='suspended'
      plinth()
      for(const s of sides){
        post(s*1.8,1.1,0,.155,6.04,bronze)
        for(const y of [1.3,2.2,6.72,7.18])post(s*1.8,y,0,.219,.14,gold)
        bar(s*1.36,6.63,0,.17,1.33,.16,gold,-s*.77)
        chain(s*1.39,1.35,0,6)
        p(k.garnet,m.glow,s*1.39,3.161,0,.106,.462,.124,lamp)
      }
      bar(0,7.27,0,4,.21,.36,bronze)
      chain(0,5.02,0,7)
      dial(0,3.47,0,1.43,west?.12:.84)
      if(west){
        ball(0,3.47,0,.49,lamp)
        p(ring,m.bronze,0,3.47,0,1.65,.72,2.45,steel,0,q,.12)
      }else{
        p(ring,m.bronze,0,3.47,0,1.67,1.04,2.84,gold,0,.67,-.83)
        for(const s of sides)star(.85*s,3.47+s*.76,.1,.15)
      }
      break
    }
    case 'well':case 'wellGlobe':
      dais()
      p(k.basin,m.edge,0,1.09,0,1.42,.86,.67,ash)
      p(ring,m.bronze,0,1.831,0,1.66,.751,3.02,gold,0,q)
      p(disc,m.tide,0,1.85,0,1.63,.73,1,teal,0,-q)
      for(const s of sides)post(s*1.54,1.72,0,.086,1.84)
      if(model==='well'){
        hoop(0,3.52,0,1.53)
        coin(0,3.53,.02,.72,ebony)
        moon(0,3.59,.038,.64,steel,1.04)
        for(const s of sides)p(ring,m.bronze,0,3.53,.08,1.51,.61,1.79,gold,0,s*.4,.12)
        gem(0,3.13,.22,.199,.81)
        for(let i=-2;i<=2;i++)gem(i*.34,1.89,0,.044,.67-.19*Math.abs(i))
      }else{
        moon(0,3.67,.03,1.47)
        dial(.197,3.54,.13,1.04)
        for(const s of sides)lantern(s*1.54,3.47,.22,.29)
      }
      break
    case 'portcullis':case 'gateTower':case 'grille':case 'sentry':{
      const upper=model==='gateTower',river=model==='grille'
      frame()
      for(let i=-3;i<=3;i++){
        const u=i*.36,l=river?1.9:upper?1.2:2.38-.144*Math.abs(i)
        bar(u,4.56-l/2,-.066,.133,l,.162,steel)
        p(k.grilleSpike,m.bronze,u,4.57-l,-.066,1.34,.96,1.31,gold,0,0,PI)
      }
      for(const y of [3.59,4.36])bar(0,y,.026,2.76,.15,.208,bronze)
      for(const s of sides){
        chain(s*1.44,1.57,.12,9)
        if(river)post(1.47*s,1.26,-.16,.151,2.72,teal)
        if(model==='sentry'){
          guard(s*1.35,1.27,.23,.232)
          post(s*1.868,1.244,.441,.038,2.716)
          p(k.grilleSpike,m.bronze,s*1.868,3.956,.441,1.145,1.547,1.145,steel)
        }
      }
      if(model==='sentry'){
        bar(0,.231,0,4.398,.438,1.441,ash)
        bar(0,.422,0,4.409,.081,1.485,bronze)
        for(let i=-3;i<=3;i++)star(i*.534,.226,.758,.099)
      }
      if(upper){
        p(k.archivolt,m.bronze,0,1.29,.21,1.213,2.51,.176,gold)
        dial(0,4.67,.16,.815)
        for(const s of sides){
          p(s>0?k.pinion:k.leftPinion,m.bronze,.476*s,4.578,-.174,.364,1.673,.474,gold,0,0,-.994*s)
          bar(s*1.217,1.482,.071,.356,.381,.526,ink)
          candle(s*1.219,1.683,.148,.596)
        }
        for(let j=0;j<4;j++)bar(0,1.291+j*.116,.417-j*.209,1.423,.128,.361,j%2?bronze:ash)
      }else if(model==='portcullis'){
        p(drum,m.bronze,0,2.54,.236,.173,.537,.173,bronze,0,q)
        wheel(0,2.54,.52,1.05)
        crest(0,4.86,0,.54)
      }else{
        bar(0,3.27,.143,.319,.436,.379,bronze)
        shield(0,3.27,.346,.75)
      }
      break
    }
    case 'stairGlobe':
      dais()
      for(let i=0;i<4;i++)post(0,1.12+i*.22,0,1.011-i*.211,.22,i%2?bronze:ash)
      dial(0,3.39,-.067,1.418,-.49)
      p(ring,m.bronze,0,3.373,.02,1.772,.952,2.23,steel,0,.442,-.216)
      moon(.068,3.48,.451,.89,gold,.37)
      for(const s of sides){
        for(const i of [-1,0,1])post(s*(1.578+i*.177),1.12,0,.074,1.42-i*.463)
        star(1.578*s,2.636,0,.174)
      }
      break
    case 'brace':case 'ratchet':{
      plinth()
      const steps=model==='ratchet'?8:6
      for(let i=0;i<steps;i++){
        const u=(i-(steps-1)/2)*3.31/steps,y=1.12+(i+1)*2.33/steps
        bar(u,(1.12+y)/2,-.16,3.32/steps,y-1.12,.78,ash)
        bar(u,y,-.16,3.39/steps,.081,.93,bronze)
        bar(u,y+.39,.29,.043,.79,.053,gold)
      }
      bar(0,3.205,.29,3.89,.087,.086,gold,.614)
      if(model==='ratchet'){
        p(k.ratchet,m.bronze,1.14,4.08,0,2.06,2.06,2.15,bronze)
        wheel(1.14,4.08,.209,.69)
        chain(-1.43,1.39,.13,3)
        for(let j=0;j<3;j++){
          const u=-.914+.796*j,y=1.627+j*.464
          p(k.ratchet,m.bronze,u,y,.386,.946,.946,1.096,bronze)
          coin(u,y,.455,.109,steel)
        }
        bar(0,1.972,.398,3.306,.067,.071,steel,.527)
      }else{
        bar(1.77,3.25,-.16,.36,4.26,.91,steel)
        bar(.06,3.94,-.12,4.17,.24,.351,gold,.607)
        shield(.916,4.21,.27,.63)
        hoop(-.732,4.252,-.184,1.118)
        moon(-.732,4.252,-.109,.967,gold,.282)
        star(-.418,4.381,-.068,.199,steel)
        for(const s of sides)bar(-.732+.431*s,3.314,-.174,.087,1.374,.096,bronze)
        for(let i=0;i<3;i++){
          const x=.607*i-.274
          bar(x,1.842+i*.161,.387,.156,1.384+.318*i,.14,bronze)
          bar(x,1.657+i*.146,.451,.149,1.312+.246*i,.118,gold,.519)
        }
        candles(-1.448,1.12,.531)
      }
      break
    }
    case 'drum':case 'capstan':
      frame()
      if(model==='drum'){
        barrel(2.77,3.49,.706)
        for(const s of sides)chain(s*.95,3.26,-.36,5)
        for(const s of sides)cargo('chain',s*1.29,.51,.22)
        shield(0,4.02,.21,.49)
      }else{
        for(const s of sides)cargo('oil',s*1.14,.51,0)
        p(k.capstan,m.bronze,0,1.27,0,2.36,5.15,2.36,bronze)
        for(let i=0;i<4;i++)p(drum,m.bronze,0,2.65,0,.062,2.431,.062,gold,i*PI/4,0,q)
        for(let i=0;i<5;i++)p(ring,m.bronze,0,1.63+i*.144,0,.64,.64,2.118,bronze,0,q)
        for(const s of sides)chain(s*1.243,1.51,-.191,9)
        post(0,2.695,-.278,.132,1.998,bronze)
        wheel(0,3.489,.176,1.051)
        p(k.dialRim,m.bronze,0,3.489,.223,1.094,1.094,1.025,gold)
        for(let i=0;i<10;i++){
          const a=i*PI/5
          bar(1.113*sin(a),3.489+1.113*cos(a),.219,.092,.428,.119,oak,-a)
          ball(1.289*sin(a),3.489+1.289*cos(a),.231,.081)
        }
        gem(0,3.321,.406,.094,.367)
      }
      break
    case 'oilMoon':case 'amphora':case 'salt':{
      const oil=model==='oilMoon',salt=model==='salt'
      dais()
      if(oil){
        sun(0,4.433,-.451,.97)
        moon(0,4.433,-.366,.887,gold,.411)
        for(const s of sides){
          // Brass feed pipes return from the cistern to paired filling taps.
          post(1.467*s,1.121,-.073,.081,2.238,bronze)
          for(const y of [1.201,2.053,3.293])post(1.467*s,y,-.073,.143,.101)
          p(swag,m.bronze,1.042*s,3.334,-.066,.471,.732,1.851,gold,0,0,PI)
          p(drum,m.bronze,1.467*s,2.077,.215,.117,.627,.117,gold,0,q)
          wheel(1.467*s,2.078,.536,.247)
          p(k.lampBell,m.bronze,s*1.467,1.901,.231,.479,.739,.465,bronze)
          bar(1.157*s,2.767,-.143,.734,.107,.121,bronze)
        }
      }
      else if(!salt){
        p(k.ogive,m.plain,0,1.12,-.59,1.29,4,.151,blue)
        p(k.archivolt,m.bronze,0,1.12,-.53,1.33,4.08,.19,gold)
        for(const s of sides){
          const u=1.553*s
          bar(u,2.583,-.459,.818,2.926,.186,ink)
          for(const n of sides)bar(u+.403*n,2.602,-.292,.069,2.962,.469,gold)
          for(let j=0;j<3;j++){
            const y=1.959+.837*j
            bar(u,y-.366,-.222,.877,.086,.674,bronze)
            coin(u,y,-.071,.335,steel)
            coin(u,y,-.032,.233,ash)
            hoop(u,y,-.017,.295)
            star(u,y,.004,.114,ivory)
          }
          star(u,3.909,-.281,.104)
        }
      }
      if(salt){
        p(k.basin,m.edge,0,1.11,0,1.44,.846,.64,ash)
        p(disc,m.tide,0,1.812,0,1.59,.663,1,teal,0,-q)
        for(const s of sides){
          post(s*1.346,1.833,-.342,.092,1.863,bronze)
          bar(.654*s,3.692,-.342,1.572,.131,.139,bronze)
          for(let i=0;i<6;i++){
            const u=(.697+i*.176)*s
            p(k.garnet,m.bronze,u,1.27+.114*cos(i),i%2?.217:.375,.21,1.234+.489*cos(i*1.48),.241,i%2?steel:ivory,0,0,-s*i*.072)
          }
        }
        for(let i=-3;i<=3;i++)p(k.garnet,m.edge,i*.241,1.165,.656,.214,.38+.263*cos(i*2),.199,ivory,0,0,.193*sin(i))
        for(let j=0;j<3;j++)p(ring,m.bronze,0,2.367+.372*j,0,.828,.622,1.938,gold,0,q)
      }
      p(k.urn,m.bronze,0,salt?1.93:1.14,0,3.44,salt?3.66:4.68,2.56,oil?bronze:salt?color:steel)
      for(const s of sides){
        p(ring,m.bronze,s*.74,salt?3.28:2.96,-.12,.38,.633,1.91,gold)
        if(!salt)cargo(oil?'oil':'tools',s*1.42,1.12,.07)
      }
      const lid=salt?4.02:3.82
      post(0,lid,0,.426,.15)
      ball(0,lid+.26,0,.156,lamp)
      if(!salt){
        for(const y of [1.389,2.171,3.126])p(ring,m.bronze,0,y,0,y===2.171?.866:.531,y===2.171?.649:.417,1.653,gold,0,q)
        if(oil){
          coin(0,2.426,.644,.331,ink)
          hoop(0,2.426,.662,.331)
          bar(-.067,2.501,.733,.045,.309,.067,ivory,.672)
          for(const s of sides)candle(s*.69,1.122,.492,.497)
        }else{
          moon(0,2.362,.69,.341,gold,.62)
          star(.106,2.478,.726,.086,steel)
          crown(0,4.068,-.221,.446)
        }
      }
      break
    }
    case 'keyGlobe':case 'hiddenKey':
      frame()
      if(model==='keyGlobe')dial(0,3.1,-.19,1.42)
      for(const s of sides){
        chain(s*1.31,1.59,-.05,9)
        cargo('tools',s*.82,.53,.043)
      }
      hoop(0,3.97,.38,.661)
      bar(0,2.39,.38,.229,2.09,.24)
      bar(0,4.71,.047,.21,.12,.78,bronze)
      for(const y of [1.59,2.12])bar(.29,y,.38,.761,.195,.208)
      gem(0,3.79,.39,.132,.36)
      if(model==='hiddenKey'){
        p(k.basin,m.edge,0,1.22,.022,.892,.71,.703,steel)
        p(disc,m.tide,0,1.839,0,.89,.642,1,teal,0,-q)
        for(const s of sides){
          post(s*1.77,1.27,.17,.163,2.84,teal)
          p(k.lampBell,m.bronze,s*1.77,4.03,.17,.811,1.12,.79,gold)
        }
      }
      break
    case 'wireMoon':case 'cords':{
      dais()
      const lift=model==='cords'
      const r=lift?.681:1.186,top=lift?4.81:3.56
      for(const s of sides){
        post(s*1.73,1.14,-.07,.116,3.76,bronze)
        ball(s*1.73,4.91,-.07,.18)
        chain(s*1.46,1.41,.146,9)
      }
      for(let j=-2;j<=2;j++){
        if(lift)for(const s of sides){
          const reach=1.123+j*.306
          p(cord,m.bronze,0,1.297,.111-j*.166,reach,3.227,.859,j%2?bronze:gold,s<0?PI:0)
          post(s*reach,1.124,.111-j*.166,.092,.29)
        }
        else bar(0,3.12,j*.18,3.84,.049,.063,j%2?gold:steel,j*.213)
      }
      hoop(0,top,0,r)
      moon(0,top,.15,r*.83)
      if(lift){
        post(0,1.13,-.16,.092,3.42)
        p(ring,m.bronze,0,4.362,0,.411,.494,2.17,bronze,0,q)
        for(const s of sides)bar(s*.841,4.821,-.06,1.725,.083,.101,bronze,s*.077)
        star(0,5.642,0,.159)
      }else barrel(1.91,2.53,.39)
      break
    }

    // Weather instruments on the buttresses and machinery of the upper walks.
    case 'scythe':{
      dais()
      sun(.055,3.491,-.312,.934)
      moon(.012,3.572,-.229,.878,steel)
      bar(-.137,2.981,.014,.128,4.897,.166,oak,-.671)
      for(let i=0;i<7;i++)bar(-1.334+i*.378,1.48+i*.476,.014,.177,.11,.201,gold,-.671)
      p(sickle,m.bronze,0,0,.145,1,1,1,steel)
      p(sickle,m.bronze,-.023,.112,.178,.907,.994,.497,gold)
      p(sickle,m.bronze,-.819,-1.033,-.14,.62,.826,.847,steel,PI)
      bar(.091,2.054,-.138,.091,3.37,.092,bronze,.716)
      for(const s of sides){
        p(swag,m.carpet,.038,2.187,.263,1.32,1.47,1.024,red,0,0,s*.469)
        candles(1.34*s,1.12,.264)
      }
      ball(1.073,4.481,.192,.221,bronze)
      star(1.069,4.49,.392,.164)
      break
    }
    case 'windShear':case 'needle':{
      dais()
      const needle=model==='needle',tilt=-.55
      const h=3.14
      hoop(0,h,-.24,1.692)
      if(needle){
        bar(0,3.01,0,.116,3.8,.129,steel)
        p(k.grilleSpike,m.bronze,0,4.88,0,1.47,1.41,1.46,steel)
        p(ring,m.bronze,0,1.6,.12,.138,.286,1.33,bronze)
        for(const s of sides){
          p(swag,m.bronze,.92*s,1.55,-.12,.92,1.02,.86,gold)
          post(s*1.84,1.08,-.14,.102,1.61)
          ball(s*1.84,2.81,-.14,.146,lamp)
        }
        moon(.05,4.16,.15,.72)
        for(const s of sides){
          for(let i=0;i<4;i++)p(swag,m.bronze,s*.871,2.253+.152*i,.134*i,.906,.735,1.286,i%2?steel:gold,0,0,-s*.43)
          post(s*1.612,1.12,.088,.071,1.493,bronze)
          p(k.grilleSpike,m.bronze,s*1.612,2.556,.084,.926,1.041,.883,steel)
        }
      }else{
        bar(0,h,0,.117,4.78,.167,bronze,tilt)
        for(const s of sides){
          const x=-s*1.16*sin(tilt),y=h+s*1.16*cos(tilt)
          p(k.halfMoon,m.bronze,x,y,.07,1.25,1.28,.107,steel,s<0?PI:0,0,tilt+(s<0?PI:0))
          bar(-x*.49,h-(y-h)*.49,.1,.23,.53,.076,color,tilt)
        }
        bar(0,h,-.22,.131,4.77,.094,steel,-tilt)
        p(ring,m.bronze,0,h,.04,1.99,.61,2.38,gold,0,.76,.44)
        for(const s of sides){
          p(s>0?k.pinion:k.leftPinion,m.bronze,.362*s,h-.133,.064,.476,1.781,.472,steel,0,0,-s*1.247)
          p(s>0?k.rachis:k.leftRachis,m.bronze,.362*s,h-.133,.091,.476,1.781,.472,gold,0,0,-s*1.247)
          hoop(0,h,0,1.331,bronze,s*.816)
        }
        post(0,1.106,-.117,.116,2.021,bronze)
        p(k.capstan,m.bronze,0,1.114,-.117,2.069,1.34,1.97,gold)
        ball(0,h,.12,.24,lamp)
      }
      break
    }
    case 'axeShield':case 'shard':case 'fallen':case 'picks':case 'arsenal':case 'vortex':{
      const axe=model==='axeShield',shard=model==='shard',picks=model==='picks',well=model==='vortex'
      dais()
      if(axe||shard||model==='arsenal')sun(0,3.17,-.42,1.174)
      if(shard){
        for(let j=-2;j<=2;j++)p(k.garnet,m.edge,j*.59,1.11,.15,.512,1.07+.39*sin(j*5),.62,ash,0,0,.5*sin(j))
        p(k.brokenBlade,m.bronze,-.79,1.5,0,2.47,5.31,.31,steel,0,0,-.39)
        bar(.55,4.61,.04,1.78,.21,.461,gold,-.39)
        bar(.69,4.95,.04,.19,.72,.219,oak,-.39)
        gem(.89,5.18,.047,.174,.411)
      }else if(well){
        p(k.basin,m.edge,0,1.11,0,1.529,.764,.74,ash)
        p(disc,m.tide,0,1.753,0,1.67,.774,1,teal,0,-q)
        for(let i=0;i<14;i++){
          const a=tau*i/14,x=1.693*sin(a),z=.756*cos(a),H=1.861-.309*cos(a)
          for(const g of [k.brokenBlade,k.bladeTip])p(g,m.bronze,x,1.742+H,z,.576,H,.136,steel,0,0,PI)
          bar(x,1.768+H,z,.521,.076,.106,gold)
          bar(x,1.961+H,z,.077,.369,.077,red)
          ball(x,2.157+H,z,.082)
        }
        p(surge,m.tide,0,1.761,0,.872,2.717,.749,blue)
        p(foam,m.glow,0,1.794,0,.821,2.703,.719,0x5ecbf9)
        for(let i=-1;i<=1;i++)gem(.172*i,1.812,-.063,.119,1.973-.611*Math.abs(i),0x68bcff)
      }else if(model==='fallen'){
        bar(0,1.381,-.021,3.629,.496,1.291,ash)
        bar(0,1.636,-.021,3.731,.08,1.317,gold)
        for(let i=-3;i<=3;i++){
          const x=i*.362,h=3.02-.461*Math.abs(i),a=-i*.101
          p(k.brokenBlade,m.bronze,x,1.641,0,1.081,h,.182,i%2?steel:ash,0,0,a)
          if(i%2)p(k.bladeTip,m.bronze,x,1.64,0,1.081,h,.182,steel,0,0,a)
          const u=x-.51*h*sin(a),y=1.64+.51*h*cos(a)
          bar(u,y,.063,.543,.097,.242,gold,a)
          bar(u-.219*sin(a),y+.212*cos(a),.079,.134,.455,.168,oak,a)
          ball(u-.468*sin(a),y+.464*cos(a),.071,.106,bronze)
        }
        for(let i=-4;i<=4;i++)p(k.garnet,m.bronze,i*.314,1.662,.256,.223,.572+.217*cos(i*4),.192,plum,0,0,-i*.097)
        for(const s of sides)candles(s*1.472,1.677,.363,3)
        for(const g of [k.brokenBlade,k.bladeTip])p(g,m.bronze,-1.124,1.769,.568,1.075,2.335,.154,steel,0,0,-1.308)
        bar(-1.112,1.771,.593,.671,.091,.117,gold,-1.308)
        bar(-1.401,1.689,.586,.612,.126,.126,red,.263)
      }else{
        for(const s of sides){
          bar(0,2.94,s*.09,.127,4.43,.14,picks?steel:oak,s*.613)
          const u=-s*1.21,y=4.61
          if(picks){
            bar(u,y,s*.12,1.42,.188,.21,steel,s*.613)
            p(k.grilleSpike,m.bronze,u+s*.51,y+.342,s*.12,1.42,.91,1.41,gold,0,0,-s*.961)
          }else{
            p(k.grilleSpike,m.bronze,u,y,s*.12,2.07,2.08,2.09,steel,0,0,s*.613)
            p(k.halfMoon,m.bronze,u,y,s*.12,.742,.71,.29,steel,s>0?0:PI,0,-.24)
            bar(u*.91,4.43,s*.13,.52,.131,.201,gold,s*.613)
          }
        }
        if(picks){
          for(let j=-4;j<=4;j++)p(k.garnet,m.glow,j*.352,1.13,.24,.16,.58+.52*cos(j*1.42),.29,lamp,0,0,-j*.093)
        }else if(axe){
          shield(0,2.51,.54,1.076)
          helm(0,3.49,.18,.46)
          for(const s of sides){
            p(k.pauldron,m.bronze,s*.79,3.279,.093,.443,.469,.412,steel,0,0,-s*.337)
            for(let j=0;j<3;j++)p(k.garnet,m.edge,s*(1.089+.209*j),1.125,.339,.331,.816-.223*j,.317,ash,0,0,-s*.219)
          }
          // A split running from the rim to the lower point, with a riveted
          // repair and broken shaft still lodged in the boss.
          for(const s of sides){
            bar(1.342*s,4.821,-.124*s,.178,.631,.189,bronze,-s*.613)
            for(let j=0;j<4;j++)coin(.694*s,2.163+j*.316,.617,.059,gold)
          }
          const split=[[-.116,1.479],[-.436,1.87],[-.327,2.116],[-.581,2.392],[-.173,2.811],[-.432,3.471]]
          for(let i=1;i<split.length;i++){
            const [u,v]=split[i-1],[x,y]=split[i]
            bar((x+u)/2,(y+v)/2,.733,.057,Math.hypot(x-u,y-v)+.023,.051,ink,Math.atan2(u-x,y-v))
          }
          coin(0,2.46,.731,.186,bronze)
          hoop(0,2.46,.756,.177)
          p(drum,m.plain,.114,2.56,.928,.038,.549,.038,oak,0,1.121,-.532)
        }else{
          for(let j=-2;j<=2;j++)blade(j*.423,1.15,.31,2.74-.612*Math.abs(j))
          coin(0,2,.47,.7,color)
          hoop(0,2,.48,.71)
          crest(0,1.69,.52,.46)
        }
      }
      break
    }
    case 'royalFlag':case 'boneFlag':case 'vigil':{
      const bone=model==='boneFlag',royal=model==='royalFlag'
      dais()
      for(const s of sides){
        post(s*1.45,1.08,-.293,.101,3.78,bronze)
        p(k.pinnacle,m.bronze,s*1.45,4.77,-.293,.242,1.02,.24,gold)
        if(bone){
          for(let j=0;j<4;j++){
            const y=1.447+j*.817,w=1.142-j*.094
            p(rib,m.plain,0,y,-.093,w,1,1,ivory,s<0?PI:0)
            ball(s*1.428*w,y+.452,-.091+s*.259,.113,ivory)
            p(k.grilleSpike,m.plain,1.678*w*s,y-.076,-.09+s*.129,.611,.621,.643,ivory,0,0,s*2.851)
          }
          p(k.garnet,m.edge,s*.693,4.633,-.246,.157,.946,.238,ivory,0,0,-s*.529)
          candles(1.299*s,1.121,.379)
        }else{
          blade(s*1.58,1.12,.08,2.77)
          candles(s*1.27,1.12,.55)
        }
      }
      bar(0,4.92,-.29,3.41,.111,.23,gold)
      if(royal){
        hoop(0,3.24,-.32,1.78)
        p(ring,m.bronze,0,3.23,-.16,1.893,.86,2.24,bronze,0,.627,.27)
        crown(0,4.81,0,.661)
      }else sun(0,4.87,-.346,.72)
      pennant(0,1.44,bone?.67:1.03,3.43,color,.067)
      if(bone){
        bar(0,2.827,.209,.117,2.49,.148,ivory)
        bar(0,3.51,.209,1.071,.117,.148,ivory)
        for(let i=-1;i<=1;i++)bar(.336*i,3.426,.231,.076,.314,.12,ivory)
        p(k.grilleSpike,m.bronze,0,1.811,.139,.69,.75,.681,gold,0,0,PI)
        ball(0,4.226,.198,.287,ivory,.284,.22)
        for(const s of sides)ball(.131*s,4.242,.383,.093,ink,.069,.037)
      }else if(royal){
        crest(0,2.07,.181,.42)
        for(const s of sides){
          p(k.pinion,m.bronze,s*.165,2.334,.198,.239,.869,.229,gold,s===1?0:PI,0,-.674)
          p(swag,m.bronze,.759*s,4.22,-.019,.711,.493,1.118,gold)
        }
        p(k.star,m.bronze,0,3.166,.205,.251,.469,.376,ivory)
      }
      else for(const u of [-.76,0,.76]){
        post(u,1.12,.418,.131,u?1.1:1.48)
        lantern(u,u?2.36:2.82,.42,.321)
      }
      break
    }
    case 'epitaph':{
      // A sloping reading stone, with the names stored behind it in
      // individual lancets. Both ends of the desk carry fresh votives.
      plinth()
      shrine(5.766)
      for(let i=-2;i<=2;i++)for(let j=0;j<(Math.abs(i)===2?2:3);j++){
        const x=i*.591,y=1.442+j*1.067
        p(k.ogive,m.edge,x,y,-.39,.272,.979,.15,ink)
        p(k.giltRib,m.bronze,x,y,-.367,.268,.99,.082,gold)
        star(x,y+.677,-.319,.092)
        for(let n=0;n<3;n++)bar(x,y+.193+n*.134,-.306,.279+.06*sin(i+2*j+n),.042,.054,steel)
      }
      moon(0,5.024,-.361,.294)
      bar(0,1.477,.167,3.33,.719,.974,ink)
      bar(0,1.861,.17,3.463,.124,1.092,bronze)
      bar(0,1.572,.668,.797,.861,.072,ivory)
      p(k.crownMark,m.bronze,0,1.401,.725,.308,.337,.081,bronze)
      bar(0,2.12,-.128,.212,.521,.179,oak)
      const a=-.742
      p(cube,m.bronze,0,2.321,.218,1.361,1.169,.157,gold,0,a)
      p(cube,m.edge,0,2.387,.287,1.255,1.061,.073,ink,0,a)
      for(let j=-3;j<=3;j++){
        const t=.118*j
        p(cube,m.bronze,0,2.43+t*cos(a),.332+t*sin(a),j===3?.483:.833+.177*cos(j*1.798),.031,.033,steel,0,a)
      }
      for(const s of sides){
        cargo('flowers',s*1.279,1.925,.117)
        candles(s*1.034,1.926,.513,3)
      }
      break
    }
    case 'eaves':case 'ruins':case 'seal':{
      plinth()
      const broken=model==='eaves'||model==='ruins'
      if(broken){
        for(let i=-2;i<=2;i++){
          const u=i*.69,tilt=-i*.131
          const H=1.86+.7*cos(i*1.93)
          p(k.ogive,m.edge,u,1.09,0,.407,H,.42,ash,0,0,tilt)
          for(let j=0;j<3;j++)bar(u-.08*i,1.46+j*.117,.033,.491,.051,.038,ink,tilt)
        }
        for(let i=-3;i<=3;i++)bar(i*.43,1.3,.463,.45,.34,.33,i%2?ash:steel,.31*cos(i*1.338))
        if(model==='eaves'){
          for(const s of sides){
            for(let i=0;i<4;i++)bar(s*(1.18+.147*sin(4*i)),1.397+i*(.51+.071*s),-.156,.646,.598,.55,i%2?ash:steel,.189*cos(2*i))
            post(s*1.764,1.14,.439,.067,1.19)
            lantern(s*1.764,2.463,.439,.206)
          }
          bar(0,3.72,0,3.613,.29,.76,ash,.24)
          bar(0,3.94,0,3.72,.087,.77,bronze,.24)
          for(let j=-3;j<=3;j++)bar(j*.511,3.461+j*.126,0,.24,.44,.522,steel,.24)
          sun(.09,4.41,-.41,.872)
          moon(.09,4.41,-.319,.859,gold,.286)
        }else{
          p(k.brokenBlade,m.bronze,-.391,1.324,.187,1.34,3.42,.19,steel,0,0,.301)
          cargo('urn',1.33,1.12,.328)
        }
      }else{
        shrine()
        p(k.ogive,m.edge,0,1.13,.09,1.32,3.81,.37,steel)
        p(k.archivolt,m.bronze,0,1.12,.17,1.26,3.62,.11,bronze)
        // The ends of the chains bite into the stone below the moon seal.
        moon(0,3.887,.198,.668,ash,.515)
        moon(.037,3.917,.227,.621,gold,.515)
        for(let i=0;i<8;i++)for(let j=-2;j<=2;j++)
          bar(.307*j,1.571+i*.202,.111,.171+.096*cos(i*1.757+j),.047,.044,ink)
        bar(0,1.229,.243,2.67,.198,.438,ash)
        for(const s of sides){
          p(k.volute,m.bronze,s*.152,3.231,.166,1.134,.692,.046,bronze,s<0?PI:0)
          hoop(.868*s,3.19,.236,.196,bronze)
          for(let i=0;i<7;i++)p(k.link,m.bronze,s*(.871+i*.112),3.066-i*.308,.27+i*.061,.254,.32,.31,i%2?bronze:gold,i%2?q:0,-.193,s*.34)
          bar(s*1.562,1.193,.628,.353,.172,.329,bronze)
          for(const y of [1.477,1.754,2.031])star(.996*s,y,.202,.089)
        }
      }
      break
    }
    case 'windOrgan':case 'reeds':case 'bells':case 'lamps':case 'beacon':{
      const bells=model==='bells',beacon=model==='beacon'
      if(model==='windOrgan'||model==='reeds'){
        dais()
        for(let i=-6;i<=6;i++){
          const h=3.81-.337*Math.abs(i)
          const tilt=model==='reeds'?-.091*i:0
          p(drum,m.bronze,i*.183,1.112+h/2,0,.119,h,.123,i%2?gold:bronze,0,0,tilt)
          bar(i*.183,1.42,.128,.073,.22,.036,ink)
        }
        if(model==='windOrgan'){
          for(let j=0;j<3;j++)p(ring,m.bronze,0,2.33+.751*j,.041,1.69,.314,2.31,steel,0,.71,.456)
          ball(0,5.01,0,.167,lamp)
          moon(.271,4.286,-.247,1.222)
          for(let j=-8;j<=8;j++)bar(j*.154,1.308,.344,.127,.146,.541,j%3?ivory:ink)
          for(const s of sides){
            p(k.volute,m.bronze,s*.481,1.239,.17,1.377,1.403,.184,gold,s<0?PI:0)
            post(s*1.767,1.12,.046,.114,1.623)
            candle(s*1.768,2.743,.046,.533)
          }
        }else{
          for(const s of sides)p(k.pinion,m.bronze,1.62*s,1.12,-.03,.34,2.14,.46,gold,0,0,s*.17)
          crown(0,1.12,.46,.629)
        }
      }else{
        plinth()
        if(beacon)shrine()
        else framePendant()
        if(bells){
          p(k.archivolt,m.edge,0,1.124,-.21,1.702,4.273,.286,red)
          p(k.giltRib,m.bronze,0,1.124,-.06,1.705,4.271,.082,gold)
          for(const s of sides)pennant(s*1.431,1.374,.277,2.831,red,-.316)
        }
        if(beacon)for(const i of [-1,0,1]){
          const x=i*1.167,y=i?3.248:3.546,r=i?.297:.471
          bar(x,(y+4.55)*.5,0,.058,4.55-y,.064,bronze)
          p(drum,m.glow,x,y,0,r*.83,2.046*r,r*.83,0xffce75)
          for(let j=0;j<8;j++){
            const a=j*PI/4
            post(x+r*.846*sin(a),y-r,r*.846*cos(a),.049,2.03*r,bronze)
          }
          for(const s of sides){
            p(k.lampBell,m.bronze,x,y+s*r,0,3.17*r,2.88*r,3.17*r,gold,0,s>0?0:PI)
            post(x,y+.76*r*s-.033,0,r*.97,.066,gold)
          }
          star(x,y,.86*r,r*.319)
          ball(x,y-1.93*r,0,r*.191)
        }
        else for(let i=-2;i<=2;i++){
          const x=i*.71,y=(bells?2.77:2.11)+Math.abs(i)*.426
          bar(x,(y+4.55)*.5,0,.06,4.55-y,.076,bronze)
          if(bells){
            const b=1.04-.116*Math.abs(i)
            p(k.lampBell,m.bronze,x,y-.46,0,b,2.24*b,b,gold)
            post(x,y-.47,0,.354*b,.074,bronze)
            post(x,y-.68,0,.046,.284,ink)
            ball(x,y-.68,0,.109*b,gold)
            star(x,y-.211,.251*b,.082*b,red)
          }else lantern(x,y,0,i?.289:.44)
        }
        if(beacon){
          bar(0,4.55,-.1,3.63,.119,.47,gold)
          p(k.basin,m.edge,0,1.12,0,.661,.534,.592,ash)
          gem(0,1.593,0,.192,.768,0x5dffc5)
          for(const s of sides)gem(s*.183,1.591,0,.117,.386,0x45d989)
          cargo('flowers',-1.05,1.12,.34)
          bar(1.076,1.342,.041,.69,.428,.744,oak)
          bar(1.076,1.62,.041,.752,.149,.758,plum)
          bar(1.184,1.737,.041,.419,.093,.703,ivory)
        }
        else{
          for(const s of sides)candles(s*1.21,1.13,.422,4)
          moon(0,4.93,-.063,.61)
        }
      }
      break
    }
    case 'jib':
      dais()
      post(0,1.12,-.078,.344,2.527,bronze)
      for(const h of [1.14,1.35,2.16,3.37])post(0,h,-.078,.413,.127,gold)
      for(const s of sides){
        for(const d of sides){
          bar(s*.888,3.58,d*.207,2.054,.137,.131,gold,s*.457)
          bar(s*.843,3.067,d*.207,2.526,.172,.174,oak,s*.826)
        }
        wheel(s*1.762,3.992,.217,.357)
        chain(s*1.752,1.99,.036,6)
        bar(s*1.752,1.712,.033,.588,.603,.663,ash)
        bar(s*1.752,1.803,.033,.639,.143,.712,gold)
        p(swag,m.bronze,s*.878,2.366,.358,.881,1.37,.73,bronze)
      }
      sun(0,4.161,.237,.867)
      moon(0,4.17,.286,.764,gold,.578)
      wheel(0,2.184,.413,.647)
      break
    case 'boom':
      dais()
      post(-.96,1.08,0,.369,2.17,bronze)
      post(-.96,3.16,0,.48,.16,gold)
      for(const s of sides){
        bar(.17,3.741,s*.32,3.44,.184,.21,bronze,.417)
        bar(.17,3.468,s*.32,3.72,.158,.19,oak,.602)
      }
      wheel(-1.14,3.16,.491,.726)
      hoop(1.66,4.41,.129,.312)
      {
        hoop(-1.14,3.16,.514,.842,bronze)
        coin(-1.14,3.16,.559,.536,ebony)
        moon(-1.14,3.16,.601,.544,gold,.31)
        star(-.993,3.211,.65,.134,steel)
        for(let i=0;i<5;i++){
          const x=-1.023+i*.532,lower=2.632+i*.367,upper=3.213+i*.238
          bar(x,(lower+upper)/2,.327,.078,upper-lower,.106,bronze)
        }
        post(1.67,2.213,.093,.043,2.24)
        p(k.moon,m.bronze,1.67,2.153,.11,.262,.294,.52,gold,0,0,1.08)
        for(const s of sides)p(swag,m.bronze,.15,2.24,s*.156,1.47,1.06,.66,bronze,0,0,.47)
      }
      break
    case 'catapult':case 'arbalest':
      plinth()
      p(k.gunBase,m.edge,0,1.13,0,.954,.91,.89,ash)
      if(model==='arbalest'){
        post(0,1.69,0,.296,.969)
        // The stock is pitched up. Both limbs bend back to the same drawn string.
        p(k.plinth,m.plain,0,2.731,.029,.182,.231,1.08,oak,0,-.52)
        p(drum,m.bronze,0,2.995,.058,.063,2.017,.063,steel,0,q-.52)
        p(k.grilleSpike,m.bronze,0,3.436,.826,1.41,.784,1.41,gold,0,q-.52)
        wheel(0,1.947,.689,.473)
        bar(0,3.175,-.401,.217,2.173,.216,bronze)
        crown(0,4.181,-.386,.672)
        for(const s of sides){
          bar(s*.819,2.118,-.213,.162,1.864,.171,oak,-s*.754)
          p(k.bowArm,m.bronze,0,3.063,.354,1.49,1.35,1.119,steel,0,-.589,-s*q)
          p(k.bowArm,m.bronze,0,2.983,.408,.873,1.307,1.118,gold,0,-.589,-s*q)
          ball(s*1.964,2.506,-.473,.104)
          p(drum,m.bronze,s*.987,2.463,-.686,.023,2.024,.023,ivory,-s*.213,0,-q+s*.044)
          p(drum,m.bronze,s*.463,2.437,-.834,.032,.849,.032,gold,0,q-.52)
          blade(s*1.63,1.14,-.24,2.56)
          post(s*1.757,1.128,.254,.087,1.304)
          ball(s*1.757,2.509,.254,.124,lamp)
        }
        hoop(0,3.269,-.246,.664)
        crest(0,3.13,-.052,.551)
      }else{
        for(const s of sides){
          bar(-.67,2.41,.47*s,.23,1.841,.176,oak,-.641)
          bar(.67,2.41,.47*s,.23,1.841,.176,oak,.641)
          bar(0,1.75,.441*s,3.479,.224,.207,oak)
          bar(0,1.88,.443*s,3.514,.044,.217,gold)
          wheel(s*1.24,1.75,.627,.52)
          wheel(s*1.24,1.75,-.656,.52,bronze)
          p(drum,m.bronze,s*1.24,1.75,0,.113,1.421,.113,bronze,0,q)
          p(swag,m.bronze,.682,2.614,s*.211,1.286,.892,.783,bronze,0,0,.879)
        }
        bar(0,3.13,0,4.13,.212,.218,bronze,.757)
        p(k.basin,m.edge,1.43,4.477,0,.433,.431,.422,steel)
        ball(1.43,4.973,0,.327,ink)
        barrel(2.141,1.616,.341)
        post(-.659,2.086,-.344,.074,1.478,bronze)
        hoop(-.659,4.33,-.31,.931)
        moon(-.659,4.33,-.271,.892)
      }
      break

    case 'raven':case 'crowBridge':{
      dais()
      const twin=model==='crowBridge'
      if(twin){
        sun(0,3.32,-.34,1.22)
        wings(0,2.371,-.418,1.027,2.51)
        for(const s of sides)p(bilge,m.bronze,0,1.523,s*.179,1.292,.378,1.421,gold)
      }else{
        hoop(0,3.18,-.42,1.826)
        crown(0,4.741,-.35,.861)
      }
      for(const s of twin?sides:[1]){
        const r=twin?.56:1,u=twin?s*1.26:0
        const feather=s>0?k.pinion:k.leftPinion,shaft=s>0?k.rachis:k.leftRachis
        bar(u,1.12+.154*r,0,1.416*r,.217*r,.281*r,oak)
        for(const d of sides){
          const x=u+d*r*.226
          post(x,1.12+.21*r,0,.053*r,.637*r,bronze)
          for(let i=-1;i<=1;i++)bar(x+i*.067*r,1.12+.24*r,.101*r,.046*r,.069*r,.352*r,gold)
        }
        p(globe,m.bronze,u+.057*s*r,1.12+1.406*r,0,.684*r,1.09*r,.508*r,0x273655,0,0,s*.522)
        ball(u-s*.42*r,1.12+2.259*r,0,.517*r,ink,.484*r,.469*r)
        p(k.ravenBill,m.bronze,u-s*.707*r,1.12+2.028*r,.127*r,.363*r,.306*r,.525*r,bronze,-s*1.141)
        ball(u-s*.681*r,1.12+2.346*r,.392*r,.129*r,ebony)
        ball(u-s*.694*r,1.12+2.354*r,.477*r,.076*r,lamp)
        for(let j=0;j<5;j++){
          const x=u+s*r*(.124-j*.071),y=1.12+(1.477+j*.109)*r,z=(.343+j*.039)*r
          const a=-s*(2.436-j*.163),w=.366*r,h=(1.417-.088*j)*r
          p(feather,m.bronze,x,y,z,w,h,.371*r,j%2?0x3c5081:ink,0,0,a)
          p(shaft,m.bronze,x,y,z+.017*r,w,h,.371*r,ash,0,0,a)
        }
        for(const d of sides)p(feather,m.bronze,u+.311*s*r,1.12+1.195*r,d*.071*r,.276*r,1.21*r,.531*r,ink,0,0,-s*(2.101+.087*d))
      }
      if(!twin)for(const s of sides)candles(s*1.24,1.12,.139,4)
      break
    }
    case 'crownWeight':case 'caisson':{
      const load=model==='crownWeight'
      plinth()
      framePendant()
      for(const s of sides){
        chain(s*1.36,1.81,0,8)
        if(load)for(let i=0;i<5;i++)post(s*1.36,1.36+i*.204,0,.314,.166,i%2?steel:bronze)
        else{
          for(let j=0;j<4;j++)bar(s*(1.03+j*.241),2.679,0,.093,2.98,.167,ink)
          for(const y of [1.387,3.964])bar(1.362*s,y,0,1.013,.137,.232,gold)
        }
      }
      if(load){
        p(k.plinth,m.bronze,0,2.03,0,.97,.182,.73,gold)
        for(const s of sides)bar(s*.583,3.35,0,.06,2.526,.076,gold,s*.213)
        crown(0,2.236,0,.846)
        wheel(0,4.516,.16,.592)
      }else{
        p(drum,m.edge,0,1.38,0,.836,.524,.74,ink)
        p(ring,m.bronze,0,1.663,0,.826,.778,2.01,gold,0,q)
        p(disc,m.tide,0,1.679,0,.77,.703,1,teal,0,-q)
        for(const s of sides){
          post(s*.578,1.62,0,.051,2.68,bronze)
          p(swag,m.bronze,s*.759,2.412,.022,.572,1.117,1.42,steel)
        }
        gem(0,1.63,0,.337,2.138)
        for(let j=0;j<3;j++)p(ring,m.bronze,0,1.83+j*.873,.016,.878,.299,1.98,gold,0,.486,j%2?-.31:.31)
        moon(0,4.477,.106,.534)
      }
      break
    }
    case 'crownWheel':case 'brokenGear':case 'turbine':case 'fracture':case 'valves':{
      const twin=model==='valves',broken=model==='brokenGear'||model==='fracture'
      plinth()
      for(const s of sides){
        post(s*1.72,1.12,-.31,.123,2.182,bronze)
        post(s*1.72,3.26,-.31,.192,.18,gold)
        if(twin)post(s*1.72,3.42,-.31,.158,1.57,teal)
      }
      bar(0,3.16,-.29,3.84,.217,.216,bronze)
      if(broken){
        for(let j=0;j<22;j++){
          if(j>=3&&j<=6||model==='fracture'&&j>11&&j<16)continue
          const a=tau*j/22
          bar(1.341*sin(a),3.052+1.341*cos(a),.06,.413,.207,.347,bronze,-a)
          bar(1.57*sin(a),3.052+1.57*cos(a),.06,.21,.296,.247,steel,-a)
          if(j%2)bar(.672*sin(a),3.052+.672*cos(a),.06,.093,1.29,.16,gold,-a)
        }
        ball(0,3.052,.143,.29,bronze)
        for(let i=-1;i<=1;i++)bar(.627+i*.34,1.306,.539,.221,.281,.251,ash,i*.47)
      }else if(twin){
        for(const s of sides){
          p(drum,m.edge,s*.88,1.416,.051,.729,.62,.711,ink)
          p(ring,m.bronze,s*.88,1.743,.051,.734,.715,2.78,gold,0,-q)
          p(disc,m.tide,s*.88,1.739,.051,.687,.671,1,teal,0,-q)
          for(let j=-2;j<=2;j++)bar(.88*s+j*.239,1.77,.051,.046,.039,1.36-.104*j*j,steel)
          p(drum,m.bronze,s*1.41,4.921,-.31,.157,.651,.157,teal,0,0,q)
          for(const h of [3.787,4.798])post(1.72*s,h,-.31,.202,.111,gold)
          wheel(s*.93,3.132,0,.927,s>0?gold:steel)
          gem(s*.93,2.913,.19,.143,.37)
          bar(s*1.54,4.893,-.07,.105,.169,.662,bronze)
          chain(1.54*s,3.61,.188,4)
        }
      }else{
        wheel(0,2.853,.06,1.356)
        for(let i=0;i<14;i++){
          const a=i*tau/14
          bar(1.42*sin(a),2.853+1.42*cos(a),0,.226,.42,.78,i%2?bronze:oak,.126-a)
        }
      }
      if(model==='crownWheel'||model==='brokenGear')crown(0,4.301,0,.81)
      else if(model==='turbine'){
        for(const s of sides)blade(s*1.722,1.122,.213,2.86)
        bar(0,4.513,-.574,2.036,.273,.557,bronze)
        for(const s of sides)bar(.871*s,2.786,-.654,.133,3.357,.281,ink)
        p(cube,m.tide,0,2.811,-.645,1.669,3.301,.155,teal)
        for(let i=-3;i<=3;i++){
          bar(i*.246,3.979,-.521,.067,1.018,.129,steel)
          ball(i*.246,1.228,-.333,.173,steel,.141+.044*(i%2),.33)
        }
        p(k.plinth,m.tide,0,1.124,.018,1.577,.053,.721,teal)
      }
      else if(model==='fracture')cargo('tools',-1.14,1.12,.32)
      break
    }
    case 'haulBridge':case 'bridgehead':case 'riftGate':case 'southBridge':{
      const split=model==='riftGate',south=model==='southBridge',haul=model==='haulBridge'
      dais()
      for(const s of sides){
        post(s*1.65,1.12,0,.142,2.57,bronze)
        for(const y of [1.312,2.847,3.553])post(s*1.65,y,0,.17,.122,gold)
        ball(s*1.65,3.74,0,.189)
        if(!haul){
          bar(s*.826,3.441,-.268,1.813,.073,.144,bronze,-s*.362)
          p(swag,m.bronze,s*.837,2.853,-.271,.829,.936,.846,gold)
        }
        if(split){
          for(let i=0;i<4;i++){
            const u=s*(.551+i*.375),height=.73+i*.181
            p(k.garnet,m.edge,u,1.112,-.08,.414,height,.65,i%2?ash:ink,0,0,-s*.16)
            bar(u,1.62+i*.245,0,.401,.154,.914,oak,s*.576)
            for(const t of sides)post(u,1.64+i*.245,.389*t,.032,.671)
          }
          for(const t of sides){
            bar(s*1.083,2.679,t*.389,1.393,.067,.072,bronze,s*.576)
            p(cord,m.bronze,s*1.65,1.731,.396*t,1.394,1.786,.774,gold,s>0?PI:0)
          }
        }else if(south){
          bar(s*1.548,1.518,0,.61,.829,.93,ash)
          post(s*1.536,1.864,0,.184,.476,steel)
          for(const r of [.646,.731])p(bilge,m.bronze,0,1.123+r,s*.429,1.373,r,1.194,gold,0,PI)
          p(bilge,m.bronze,0,2.625,.423*s,1.634,.665,1.029,bronze,0,PI)
        }else{
          p(swag,m.bronze,0,2.241,.399*s,1.66,1.123,.83,gold)
          if(haul)wheel(s*1.557,1.558,.414,.347)
          else{
            pennant(s*1.672,2.974,.277,1.749,red,.014)
            post(s*1.65,3.719,0,.047,1.047)
          }
        }
      }
      if(split){
        for(let i=0;i<5;i++)p(k.garnet,m.glow,i%2?.164:0,1.37+.36*i,.33,.084,.548,.097,lamp,0,0,i%2?.66:-.66)
      }else for(let i=-5;i<=5;i++){
        const h=south?2.031-.016*i*i:1.46+.017*i*i
        bar(.293*i,h,0,.286,south?.34:.169,.889,south?(i%2?ash:steel):oak,(south?-.091:.091)*i)
        if(i%2===0)for(const s of sides){
          post(.293*i,h,.393*s,.031,south?.594+.003*i*i:.792+.011*i*i)
          if(south&&i)gem(.286*i,1.116,.072*s,.068,.406)
        }
      }
      if(haul){
        p(k.archivolt,m.bronze,0,1.13,-.19,1.613,3.48,.26,gold)
        crown(0,3.68,0,.633)
      }else if(south){
        hoop(0,3.992,-.236,.94,steel)
        moon(0,3.992,-.19,.89)
        gem(0,3.743,-.127,.121,.62)
        p(foam,m.glow,0,1.117,0,.617,.73,.443,0x47dbe7)
      }else{
        sun(0,3.93,-.297,.76)
        hoop(0,3.93,-.191,.611)
        if(split)gem(0,3.436,-.182,.193,.991)
        else{
          moon(0,3.943,-.147,.536,steel,.354)
          crest(0,3.701,-.048,.369)
        }
      }
      break
    }
    case 'ranks':case 'vow':case 'guard':case 'bowed':case 'westThrone':case 'eastThrone':{
      const throne=model==='westThrone'||model==='eastThrone',bowed=model==='bowed'
      plinth()
      if(throne){
        const west=model==='westThrone'
        shrine(5.433)
        for(let i=0;i<3;i++)bar(0,1.213+i*.19,.273,2.672-.421*i,.19,1.427-i*.13,i%2?bronze:ash)
        bar(0,1.816,.109,1.379,.337,1.033,color)
        p(k.ogive,m.carpet,0,1.91,-.31,.697,1.257,.156,color)
        p(k.archivolt,m.bronze,0,1.892,-.198,.718,1.326,.198,gold)
        for(const s of sides){
          const x=s*.647
          bar(x,2.073,.088,.178,.87,1.017,bronze)
          bar(x,2.519,.079,.214,.088,1.178,gold)
          ball(x,2.613,.522,.117)
          bar(x,2.486,-.29,.107,1.679,.141,gold)
          p(k.pinnacle,m.bronze,x,3.306,-.292,.142,.473,.144,gold)
          const u=s*1.238
          post(u,1.112,.014,.119,2.13,ash)
          if(west){
            bar(u,3.841,.057,.097,2.159,.108,bronze,-s*.174)
            p(k.grilleSpike,m.bronze,u+s*.177,4.773,.038,1.286,1.243,1.187,steel,0,0,-s*.174)
            p(k.halfMoon,m.bronze,u,4.22,.048,.561,.471,.103,gold,s>0?0:PI)
          }else{
            blade(u,2.931,.176,1.573)
            chain(u,1.443,-.053,5)
          }
        }
        if(west){
          coin(0,3.917,-.121,.898,teal)
          hoop(0,3.917,-.098,.901)
          moon(0,3.917,.017,.673)
          star(.174,4.138,.076,.134)
        }else{
          shield(0,4.036,-.086,.842)
          for(const s of sides)p(s>0?k.pinion:k.leftPinion,m.bronze,.084*s,3.721,.027,.249,.741,.219,gold,0,0,-s*.545)
          star(0,4.332,.09,.191)
        }
      }else{
        sun(0,4.468,-.42,.907)
        post(0,1.117,-.447,.112,3.379,bronze)
        if(bowed||model==='vow')wings(0,2.227,-.423,1.15,2.34)
        if(model==='guard'||model==='vow'){
          for(const s of sides)guard(1.16*s,1.13,-.061,.304,model==='vow'?.37:0)
          if(model==='guard'){
            shield(0,2.589,.565,.937)
            crest(0,3.241,.71,.372)
          }else blade(0,1.13,.521,2.91)
        }else for(let j=-1;j<=1;j++){
          guard(j*1.36,1.129,.09,j?.236:.287,bowed?.54:.02)
          if(!bowed)shield(j*1.36,1.894,.564,.402)
        }
      }
      break
    }
    case 'gazebo':{
      dais()
      for(const s of sides)for(const t of sides){
        post(1.339*s,1.094,.46*t,.094,2.792)
        post(1.339*s,3.632,.46*t,.18,.208,bronze)
      }
      p(robe,m.bronze,0,3.731,0,2.014,1.267,.832,blue)
      for(const s of sides){
        bar(.78*s,4.462,.168,1.987,.071,.143,gold,-s*.58)
        lantern(s*1.353,3.513,.459,.267)
      }
      post(0,4.961,0,.481,.152)
      p(k.pinnacle,m.bronze,0,5.084,0,.246,.891,.292,gold)
      for(let i=0;i<3;i++)p(ring,m.bronze,0,1.722+.683*i,0,.926,.316,1.645,steel,0,.42,.313)
      for(const s of sides){
        p(foam,m.glow,0,1.132,0,1.514,2.467,.933,0x76cfe6,s*q)
        p(swag,m.bronze,s*.649,3.194,.418,.686,.492,1.08,gold)
      }
      gem(0,1.122,0,.213,2.447)
      break
    }
    case 'solarCourt':case 'floatingCrown':case 'wings':case 'blackPool':{
      const court=model==='solarCourt',pool=model==='blackPool'
      dais()
      if(pool){
        p(k.basin,m.edge,0,1.08,0,1.436,.862,.661,ink)
        p(disc,m.tide,0,1.839,0,1.58,.792,1,ink,0,-q)
        for(let j=-2;j<=2;j++)gem(j*.31,1.882,.08,.093,.964-.24*Math.abs(j))
        moon(0,3.338,-.041,1.537,gold,1.013)
        ball(.199,3.49,.013,.751,ebony)
      }else{
        post(0,1.12,-.377,.139,2.551,bronze)
        if(court||model==='wings'){
          wings(0,2.09,-.34,1.117,2.716,court?gold:bronze)
          if(court){
            hoop(0,3.582,-.26,1.649)
            moon(0,3.412,.14,1.151)
            ball(.361,3.674,.183,.366,lamp)
          }else{
            sun(0,3.549,.011,.84)
            p(k.plinth,m.carpet,0,1.107,.014,.986,.897,.58,teal)
            bar(0,2.011,0,2.066,.14,1.261,gold)
            p(k.crownMark,m.bronze,0,1.304,.603,.51,.522,.09,gold)
            for(const s of sides)candles(.65*s,2.083,.354,4)
            star(0,2.232,.124,.209)
          }
        }else{
          sun(0,2.81,-.022,.938)
          for(const s of sides)p(ring,m.bronze,0,3.09,.014,1.911,.592,1.877,gold,0,s*.522,s*.337)
          crown(0,3.853,.061,1.116)
        }
        for(const s of sides){
          if(model==='wings')cargo('flowers',1.29*s,1.12,.14)
          else candles(1.344*s,1.13,.273,4)
        }
      }
      break
    }
    case 'cloak':
      plinth()
      framePendant()
      p(cloak,m.carpet,0,1.23,-.18,1.767,3.248,1.189,0xd82e53)
      for(const s of sides){
        p(cloak,m.carpet,s*.929,1.45,.103,.695,3.473,.959,0xbb3261,0,0,s*.289)
        for(const u of [.391,1.571]){
          const x=u*s
          bar(x*.5,2.996,.347,.043,Math.hypot(u,3.064),.054,gold,s*Math.atan(u/3.064))
          for(let j=1;j<=4;j++)star(x*j/5,4.528-.613*j,.381,.061,ivory)
        }
        p(swag,m.bronze,s*.419,3.202,.373,.397,.181,.739,gold,0,0,-s*.314)
        gem(s*.806,2.969,.384,.064,.279)
        p(cord,m.bronze,0,1.334,.356,1.74,3.059,.87,gold,s<0?PI:0)
        p(swag,m.bronze,s*.88,1.65,.38,.763,1.18,.91,gold,0,0,-s*.731)
        candles(s*1.632,1.13,.511)
      }
      sun(0,4.553,.234,.796)
      moon(0,4.553,.298,.704)
      bar(0,1.456,.26,2.63,.659,.972,color)
      for(const y of [1.174,1.752])bar(0,y,.75,2.63,.056,.061)
      for(let j=-2;j<=2;j++)star(j*.461,1.464,.77,j?.064:.149)
      cargo('scroll',.386,1.791,.346)
      break
    case 'silverFace':case 'effigy':{
      const mask=model==='silverFace'
      plinth()
      const y=mask?1.857:2.394,tilt=mask?0:-.237
      const v=mask?-.086:.187
      if(mask){
        shrine(5.497)
        for(let i=0;i<26;i++){
          const a=tau*i/26
          p(k.sunRay,m.bronze,1.067*sin(a),3.137+1.312*cos(a),-.348,i%2?.373:.511,1.238,.35,gold,0,0,q-a)
        }
        for(const r of [1.086,1.566])p(ring,m.bronze,0,3.137,-.328,r,1.22*r,1.79,gold)
        moon(0,5.034,-.29,.393)
        for(const s of sides){
          chain(s*1.291,2.301,-.141,6)
          gem(1.291*s,1.847,-.132,.088,.381)
        }
      }else{
        p(k.plinth,m.edge,0,1.12,0,1.657,.279,.725,ash)
        p(robe,m.edge,0,1.39,0,1.489,.971,.67,steel)
        post(0,1.727,-.117,.528,1.447,ash)
        p(swag,m.bronze,0,1.751,.599,.937,.369,.74,gold)
        for(const s of sides){
          p(cloak,m.edge,s*.812,1.477,.194,.7,.933,.689,s>0?steel:ash,0,0,s*.447)
          star(s*.661,1.914,.595,.141)
        }
        hoop(.152,3.897,-.39,1.416)
        moon(.717,4.682,-.384,.634)
      }
      p(head,mask?m.bronze:m.plain,0,y,v,1,1,1,mask?steel:0xd5c3b3,0,tilt)
      p(fracture,mask?m.bronze:m.plain,0,y,v+.029,1,1,1,mask?gold:ink,0,tilt)
      for(const s of sides){
        p(lid[s>0?1:0],m.bronze,0,y,v+.014,1,1,1,mask?gold:bronze,0,tilt)
        if(mask){
          p(globe,m.plain,.361*s,3.041,.439,.234,.073,.056,ebony,0,0,s*.146)
          ball(.364*s,3.041,.477,.035,lamp)
          for(let j=0;j<4;j++)star(s*(.638-.058*j),2.801-.182*j,.409,.037)
        }else{
          ball(s*.82,3.396,-.176,.137,0xccbca6,.263,.146)
          for(let j=0;j<7;j++){
            const a=.43+j*.329
            ball(s*.786*sin(a),3.816+.862*cos(a),-.324-j*.048,.218,j%2?ash:steel,.29,.241)
          }
          cargo('urn',s*1.482,1.126,.358)
        }
        for(let i=0;i<6;i++){
          const a=.168+i*.243
          p(k.garnet,m.bronze,s*.941*sin(a),y+1.458+.648*cos(a),mask?.097:-.222,.132,.357,.238,mask?gold:bronze,0,0,-a*s)
        }
      }
      if(mask){
        p(k.garnet,m.bronze,0,3.493,.437,.113,.431,.12,gold)
        crown(0,4.019,-.121,.637)
      }
      break
    }
    case 'lion':{
      plinth()
      shrine(5.44)
      hoop(0,3.363,-.328,1.527)
      ball(0,3.451,-.077,1.021,ash,.966,.649)
      for(let j=0;j<26;j++){
        const a=tau*j/26
        p(k.garnet,m.edge,.773*sin(a),3.438+.848*cos(a),-.176,.263,j%2?.537:.942,.436,j%2?steel:ash,0,0,-a)
        if(j%2===0)p(k.garnet,m.bronze,.921*sin(a),3.421+.941*cos(a),.091,.076,.783,.104,gold,0,0,-a)
      }
      ball(0,2.639,.318,.503,ash,.266,.491)
      ball(0,2.814,.584,.523,ebony,.174,.187)
      for(const s of sides){
        ball(.844*s,4.139,.041,.323,ash,.325,.214)
        ball(.871*s,4.163,.223,.179,bronze,.164,.076)
        p(globe,m.plain,.438*s,3.526,.493,.263,.117,.086,ebony,0,0,s*.273)
        p(globe,m.glow,.423*s,3.53,.562,.123,.055,.049,lamp,0,0,s*.276)
        p(k.garnet,m.edge,.124*s,3.599,.548,.168,.821,.224,steel,0,0,-s*1.119)
        ball(.318*s,3.053,.554,.404,steel,.306,.328)
        p(k.grilleSpike,m.bronze,.428*s,2.949,.747,.704,.659,.657,ivory,0,0,s*3.039)
        for(let i=0;i<3;i++)ball((.264+i*.106)*s,3.107-.094*(i%2),.853,.031,ink)
      }
      p(k.garnet,m.edge,0,3.125,.511,.214,.823,.412,ash)
      ball(0,3.252,.788,.217,ink,.149,.113)
      p(ring,m.bronze,0,2.204,.742,.544,.562,3.413,gold)
      p(k.dialRim,m.bronze,0,2.204,.774,.573,.598,.761,gold)
      star(0,4.279,.479,.201)
      break
    }
    case 'roll':case 'codex':{
      const memorial=model==='roll'
      plinth()
      if(memorial){
        sun(0,4.533,-.421,.781)
        wings(0,2.83,-.397,1.099,1.893)
        p(robe,m.edge,0,1.121,-.076,1.231,2.677,.473,steel)
        p(head,m.plain,0,3.588,-.014,.353,.382,.364,ivory,0,.166)
        for(const s of sides){
          bar(.977*s,3.129,-.101,.369,1.584,.393,ash,s*.381)
          p(drum,m.bronze,s*1.428,2.381,.414,.106,1.939,.116,gold)
          for(const h of [1.402,3.339])ball(1.428*s,h,.414,.144)
        }
      }else{
        shrine(5.53)
        post(0,1.114,-.083,.347,1.93,bronze)
        bar(0,4.58,-.442,.142,.174,.398,bronze)
        hoop(0,4.462,-.281,.473)
        moon(0,4.453,-.211,.317)
        for(const s of sides)cargo('flowers',1.484*s,1.127,.231)
      }
      const w=memorial?1.349:1.577,h=memorial?1.591:1.806,b=memorial?1.669:2.104
      bar(0,b-.064,.251,w*2+.26,.197,.891,bronze)
      bar(0,b+h*.51,.141,2*w+.197,h+.093,.238,color)
      p(folio,m.plain,0,b,.348,w,h,1,memorial?0xf4d2a1:ivory)
      for(const s of sides){
        // Illuminated initial, ruled entries and gilt binding.
        bar(.804*w*s,b+.839*h,.432,.048,h*.314,.051,bronze)
        star(.309*w*s,b+.859*h,.523,.108,red)
        for(let j=0;j<8;j++){
          const width=j?1:.598
          const y=b+h*(.187+.09*j)
          for(let k=0;k<3;k++){
            const t=.244+.239*k
            if(!j&&k===2)continue
            bar(t*w*s,y,.368+.133*sin(t*PI),width*w*(.097+.119*Math.abs(cos(j*2.311+k))),.026,.046,j%3===1?red:ink)
          }
        }
        if(memorial)candles(s*1.733,1.128,.293)
      }
      bar(0,b+h*.416,.498,.092,h*1.21,.071,red)
      p(k.pennon,m.plain,0,b-.546,.687,.142,.571,.16,red)
      p(k.crownMark,m.bronze,0,b-.381,.693,.09,.082,.036,gold)
      break
    }
    case 'scribe':{
      plinth()
      shrine()
      bar(0,1.542,-.078,3.151,.856,1.227,oak)
      bar(0,1.981,-.064,3.451,.167,1.354,gold)
      for(let i=-2;i<=2;i++){
        p(k.ogive,m.plain,.534*i,1.219,.556,.216,.677,.061,ink)
        p(k.archivolt,m.bronze,.534*i,1.219,.602,.224,.697,.054,gold)
      }
      for(const s of sides){
        bar(s*1.041,2.408,-.103,.139,.852,.22,bronze)
        bar(s*1.113,2.245,.113,1.051,.142,.201,steel)
        for(let j=0;j<4;j++)bar(s*(.774+.219*j),2.338,.158,.076,.511,.076,j%2?gold:ash,.136*s)
      }
      bar(0,3.116,-.074,1.716,2.148,.37,bronze)
      bar(0,3.116,.117,1.528,1.977,.081,teal)
      for(let j=0;j<5;j++)bar(-.068,2.377+.121*j,.173,.904-.122*(j%3),.038,.029,ivory)
      star(0,3.495,.176,.346)
      hoop(0,3.495,.18,.46)
      p(k.pinion,m.bronze,.396,2.422,.267,.382,1.479,.282,ivory,0,0,-.419)
      post(.423,2.052,.319,.153,.394,ink)
      cargo('tools',-.579,2.055,.421)
      break
    }
    case 'feast':{
      frame(4.861)
      for(const s of sides){
        bar(.63*s,2.547,-.124,.129,2.743,.125,oak,-s*.439)
        bar(1.477*s,4.328,-.142,.126,.741,.118,bronze,-s*.551)
        p(k.grilleSpike,m.bronze,s*1.681,4.573,-.151,1.436,1.338,1.489,steel,0,0,-s*.551)
        cargo('goblet',s*1.021,1.282,-.168)
        candle(s*1.694,1.28,.426,.788)
        for(const h of [1.322,1.396])p(drum,m.bronze,1.032*s,h,.482,.304,.071,.292,steel)
        for(let j=0;j<3;j++)ball((.92+.114*j)*s,1.502,.483+j%2*.12,.084,j%2?red:plum)
      }
      bar(0,1.309,.034,.922,.047,1.51,red)
      p(k.pennon,m.plain,0,.194,.811,.447,1.134,.263,red)
      crest(0,.533,.834,.218)
      p(cloak,m.carpet,.719,2.511,-.261,1.116,1.816,.669,red,0,0,.37)
      bar(.063,3.264,.007,.148,4.581,.171,bronze,-.224)
      p(k.grilleSpike,m.bronze,.556,5.391,.024,1.84,1.267,1.644,steel,0,0,-.224)
      for(const s of sides)p(k.garnet,m.edge,.642*s,1.301,.115,.483,1.748,.534,ash,0,0,-s*.28)
      helm(0,1.362,.261,.331)
      break
    }

    // Royal court and the funerary workshops on the eastern route.
    case 'judgement':case 'balance':{
      plinth()
      if(model==='judgement'){
        sun(0,4.33,-.341,1.012)
        guard(0,1.133,-.113,.367)
      }else{
        post(0,1.12,-.181,.178,3.41,bronze)
        shield(0,4.345,.018,.633)
        crest(0,2.399,.132,.667)
        for(const y of [1.142,1.326,2.124,3.124])post(0,y,-.181,y===1.142?.43:.29,.128,gold)
        post(0,1.454,-.181,.203,.664,steel)
        for(const s of sides){
          candles(s*1.422,1.134,.391,3)
          p(swag,m.bronze,s*.654,1.479,.073,.657,.278,.738,gold,0,0,-s*.486)
        }
        bar(0,4.02,.387,.045,.827,.073,steel)
        star(0,4.389,.421,.129)
      }
      p(drum,m.bronze,0,3.62,.124,.184,.783,.184,bronze,0,q)
      bar(0,3.62,.292,3.37,.141,.163,gold)
      hoop(0,3.62,.461,.28)
      coin(0,3.62,.514,.191,ink)
      for(const s of sides){
        const x=s*1.341
        ball(x,3.651,.313,.143)
        for(const d of sides)bar(x+d*.221,2.927,.292,.044,1.45,.049,gold,d*.318)
        p(k.basin,m.bronze,x,1.961,.292,.46,.37,.413,gold)
        p(ring,m.bronze,x,2.283,.292,.534,.483,1.407,bronze,0,q)
        if(model==='balance'){
          if(s>0){
            post(x,2.283,.292,.182,.237,bronze)
            post(x,2.517,.292,.122,.146,steel)
            hoop(x,2.709,.292,.076)
          }else for(let i=-1;i<=1;i++)post(x+i*.168,2.283,.292,.083,i?.15:.322,steel)
        }
        candle(1.844*s,1.136,.277,.78)
      }
      gem(0,3.421,.548,.148,.398)
      break
    }
    case 'keepModel':case 'turret':{
      dais()
      const west=model==='keepModel'
      if(west)sun(0,4.039,-.513,1.134)
      else{
        hoop(0,3.12,-.43,1.912)
        moon(0,4.231,-.391,.759)
        p(ring,m.bronze,0,2.736,.032,1.99,.651,2.04,gold,0,.847,.173)
        star(0,5.014,-.411,.163)
      }
      const towers=west?[-2,-1,0,1,2]:[-1,0,1]
      for(const j of towers){
        const x=j*(west?.687:1.134)
        const H=west?2.83-.552*Math.abs(j):1.904+.504*Math.abs(j)
        if(!west&&j)p(drum,m.edge,x,1.12+H*.5,0,.47,H,.466,steel)
        else bar(x,1.12+H*.5,0,west?.68:1.406,H,.826,ash)
        bar(x,1.14+H,0,west?.75:1.133,.18,.937,bronze)
        for(const s of [-1,0,1])bar(x+s*.268,1.342+H,0,.157,.272,.831,steel)
        const portal=!west&&!j
        p(k.ogive,m.plain,x,1.163,.428,portal?.571:.195,H*.79,.062,ebony)
        p(k.archivolt,m.bronze,x,1.146,.473,portal?.59:.212,H*.819,.141,gold)
        if(portal){
          for(let i=-2;i<=2;i++)bar(.186*i,1.751,.486,.043,1.133-.133*Math.abs(i),.031,bronze)
          for(const y of [1.394,1.817,2.147])bar(0,y,.5,.903,.041,.039,bronze)
        }else gem(x,1.23+H*.28,.491,.054,.293)
      }
      if(west)p(k.pinnacle,m.bronze,0,4.36,0,.39,1.11,.39,gold)
      else for(const s of sides){
        pennant(s*1.129,1.547,.287,1.772,color,.537)
        for(let i=0;i<4;i++)bar((1.593+i*.136)*s,1.604,.262-i*.141,.137,.969,.241,steel)
      }
      break
    }
    case 'nail':
      dais()
      sun(0,4.02,-.31,1.089)
      post(0,1.12,0,.222,3.47,steel)
      post(0,4.55,0,.628,.184)
      for(let i=-2;i<=2;i++)p(ring,m.bronze,0,2.816+i*.414,0,.77,.294,2.76,gold,0,.517,.332)
      for(const s of sides)cargo('tools',1.217*s,1.132,.246)
      break
    case 'sealPress':{
      dais()
      wings(0,2.013,-.238,1.132,1.898,gold)
      bar(0,1.275,0,2.66,.315,1.27,ink)
      bar(0,3.904,0,2.72,.216,.459,bronze)
      for(const s of sides){
        post(1.148*s,1.426,-.168,.113,2.521,steel)
        for(const y of [1.44,3.733,3.971])post(1.148*s,y,-.167,.171,.134)
        candles(s*1.753,1.12,.181)
        for(let j=0;j<3;j++)bar(1.499*s,1.206+.169*j,-.527,.552,.151,.591,ash)
        ball(1.366*s,4.716,0,.179)
      }
      bar(0,4.716,0,2.766,.101,.091,gold)
      post(0,2.973,0,.169,1.932,bronze)
      for(let i=0;i<11;i++)post(0,3.118+.135*i,0,.201,.056,steel)
      post(0,2.856,0,.487,.254)
      p(drum,m.bronze,0,2.238,.134,.872,.57,.881,bronze,0,q)
      coin(0,2.238,.435,.791,red)
      hoop(0,2.238,.461,.731)
      moon(0,2.238,.518,.499)
      star(0,2.379,.584,.164)
      break
    }
    case 'waxMoon':case 'waxCrown':
      plinth()
      if(model==='waxMoon'){
        wings(0,1.733,-.26,1.063,2.527)
        moon(0,4.036,-.186,1.157)
        post(0,1.12,0,.201,2.247,ivory)
        gem(0,3.36,0,.144,.459)
      }else{
        shrine()
        crown(0,2.742,-.027,1.196)
        post(0,1.12,0,.68,1.653,steel)
        gem(0,3.597,0,.275,1.638)
      }
      if(model==='waxCrown'){
        p(folio,m.carpet,0,.314,.816,1.47,.847,.406,ivory)
        p(swag,m.bronze,0,.489,.88,1.413,.524,1.311,gold)
        for(let i=-12;i<=12;i++){
          const H=.167+.136*cos(i*3.147)+.153*Math.abs(sin(i*1.493))
          p(k.garnet,m.plain,i*.139,1.438,.817,.081,H+.249,.104,ivory,0,0,PI)
        }
        for(const s of sides){
          p(k.pennon,m.plain,s*1.142,1.213,-.277,.423,3.281,.338,ivory)
          star(s*1.146,3.667,-.17,.181)
        }
        gem(0,3.647,.198,.111,1.163,0xaafaf2)
      }
      for(let j=0;j<3;j++){
        const n=9-2*j
        const H=.224+.385*j
        bar(0,1.12+H*.5,.596-.316*j,3.416-j*.424,H,.339,j%2?gold:ash)
        for(let i=0;i<n;i++)candle((i-(n-1)/2)*.337,1.343+.385*j,.596-.316*j,.557+.46*cos(i*1.65+j))
      }
      break
    case 'dragons':{
      plinth()
      sun(0,3.014,-.313,.816)
      moon(.021,3.026,-.21,.849)
      hoop(0,3.003,-.316,1.303)
      for(const s of sides){
        const u=s*.731
        // Two continuous stone bodies coil round a recessed eclipse.
        p(serpent,m.edge,0,0,0,1,1,1,s>0?steel:ash,s>0?0:PI)
        for(let j=0;j<9;j++){
          const h=1.828+.271*j,x=s*(1.362+.255*cos(j*.901))
          p(k.grilleSpike,m.edge,x,h,.015,1.426,.923+.197*cos(j*2),1.345,steel,0,0,-s*.941)
          p(k.garnet,m.bronze,x-s*.131,h+.042,.244,.104,.267,.12,bronze,0,0,-s*.401)
        }
        ball(u,4.271,.028,.431,ash,.353,.339)
        ball(s*.448,4.214,.077,.358,steel,.162,.264)
        ball(s*.49,4.033,.039,.291,ash,.084,.202)
        ball(s*.631,4.371,.323,.085,lamp,.064,.054)
        for(let j=0;j<3;j++){
          p(k.grilleSpike,m.bronze,u+s*.087*j,4.505-.088*j,.033,1.066,1.567-j*.165,1.114,gold,0,0,-s*(.541+j*.361))
          p(k.grilleSpike,m.edge,s*(.26+j*.138),4.139,.211,.336,.278,.336,ivory,0,0,PI)
          p(k.garnet,m.edge,s*(.817+j*.153),1.282,.368,.117,.465,.217,steel,0,.916,-s*.19)
        }
        p(k.batWing,m.edge,1.362*s,2.651,-.034,.783,1.146,1,ash,s<0?PI:0)
        p(k.batHem,m.bronze,1.362*s,2.651,-.024,.783,1.146,1,gold,s<0?PI:0)
        candles(s*1.721,1.12,.383)
      }
      break
    }
    case 'lavabo':{
      plinth()
      sun(0,4.054,-.372,1.016)
      moon(0,4.128,-.268,.913)
      wings(0,2.144,-.263,1.151,1.933)
      post(0,1.173,-.348,.139,1.956,bronze)
      bar(0,1.384,.051,3.411,.538,1.383,ash)
      for(const s of sides){
        bar(0,1.69,.054+.702*s,3.651,.23,.151,steel)
        bar(1.746*s,1.69,.054,.17,.23,1.51,steel)
        p(k.volute,m.bronze,.111*s,2.304,.043,1.397,.701,.091,steel,s<0?PI:0)
        p(k.scrollFillet,m.bronze,.111*s,2.304,s>0?.057:.036,1.397,.701,.092,gold,s<0?PI:0)
        p(ring,m.bronze,1.298*s,1.471,.726,.138,.174,1.703,gold)
        wheel(.911*s,2.634,.071,.302)
        bar(s*.949,1.39,.764,.833,.071,.057,bronze)
        p(k.volute,m.bronze,s*.19,1.215,.788,.763,.379,.088,gold,s<0?PI:0)
        p(drum,m.bronze,.91*s,2.406,.045,.078,1.091,.077,steel,0,0,-s*.249)
        p(drum,m.tide,s*.786,1.809,.086,.051,.291,.048,teal)
        p(k.dialRim,m.glow,s*.786,1.718,.086,.219,.139,.097,lamp,0,-q)
      }
      p(k.plinth,m.tide,0,1.654,.057,1.663,.043,.616,teal)
      p(drum,m.bronze,0,2.749,-.083,.146,.914,.146,bronze,0,q)
      p(k.lampBell,m.bronze,0,2.578,.364,.596,.79,.596,gold)
      p(drum,m.tide,0,2.149,.371,.096,.901,.102,teal)
      p(drum,m.glow,0,2.139,.46,.024,.888,.017,lamp)
      p(k.escutcheon,m.bronze,0,1.281,.81,.184,.361,.043,gold)
      p(k.dialRim,m.glow,0,1.718,.378,.308,.213,.126,lamp,0,-q)
      break
    }
    case 'cascade':{
      plinth()
      shrine(5.349)
      post(0,1.12,-.287,.146,3.573,bronze)
      for(let i=0;i<3;i++){
        const w=1.343-.329*i,y=1.12+i*1.061,z=.009-i*.122
        p(k.basin,m.edge,0,y,z,w,.742,.651-i*.117,steel)
        p(disc,m.tide,0,y+.649,z,w*1.138,.711-i*.128,1,teal,0,-q)
        p(ring,m.bronze,0,y+.629,z,w*1.131,.727-i*.13,1.265,gold,0,q)
        const lip=.263-.129*i
        for(let j=-2;j<=2;j++)p(drum,m.tide,j*.066,y+1.172,lip,.038,1.117,.055,teal)
        p(k.dialRim,m.glow,0,y+.671,lip,.32,.149,.157,lamp,0,-q)
      }
      for(const s of sides)post(s*1.461,1.149,-.219,.109,3.168,bronze)
      p(k.lampBell,m.bronze,0,4.864,-.031,.986,1.133,.831,gold)
      break
    }
    case 'upwelling':{
      dais()
      p(k.basin,m.edge,0,1.096,0,1.581,.567,.723,ash)
      p(disc,m.tide,0,1.598,0,1.743,.741,1,teal,0,-q)
      p(k.basin,m.bronze,0,1.327,0,.899,.636,.524,bronze)
      p(disc,m.tide,0,1.91,0,.947,.511,1,teal,0,-q)
      p(surge,m.tide,0,1.983,0,1,2.966,1,teal)
      for(let j=0;j<3;j++)p(foam,m.glow,0,1.96,0,.989,3.071,1,0x57d8e7,j*tau/3)
      for(let i=0;i<10;i++){
        const a=tau*i/10,x=1.567*sin(a),v=.638*cos(a),H=1.627+.201*cos(i*3)
        post(x,1.573,v,.056,H-1.24,gold)
        p(k.pinnacle,m.bronze,x,H+.321,v,.104,.428,.103,gold)
        ball(x,H+.681,v,.069,lamp)
      }
      p(ring,m.bronze,0,4.746,0,.838,.547,1.66,gold,0,q)
      for(const s of sides){
        post(s*.828,1.79,0,.043,2.964,gold)
        p(k.grilleSpike,m.bronze,.822*s,4.699,0,.812,1.231,.828,gold)
        ball(.496*s,4.804,.166,.053,lamp)
        gem(.574*s,3.673,.25,.042,.22)
      }
      break
    }
    case 'catafalque':case 'incline':case 'hearse':case 'railCart':case 'stoneChest':
    case 'graveGoods':case 'cot':case 'pair':{
      const cart=model==='hearse'||model==='railCart',double=model==='pair'
      if(cart){
        for(const s of sides)for(const f of sides){
          wheel(1.231*s,.703,.731*f,.672,bronze)
          if(f<0)bar(1.231*s,.72,0,.171,.211,1.61,ink)
        }
        bar(0,1.074,0,4.081,.26,1.41,oak)
        if(model==='hearse'){
          for(const s of sides)for(const t of sides){
            post(s*1.784,1.164,t*.586,.076,2.776)
            ball(s*1.784,3.986,t*.586,.142)
          }
          bar(0,3.982,0,4.073,.189,1.588,bronze)
          bar(0,4.137,0,3.812,.176,1.46,plum)
          for(let j=-4;j<=4;j++)p(k.pennon,m.plain,j*.421,3.423,.786,.218,.522,.19,plum)
          for(const s of sides)bar(s*1.716,2.448,0,.152,2.337,1.083,plum)
          star(0,3.752,.82,.18)
          for(const s of sides){
            p(swag,m.bronze,s*.841,3.458,.797,.819,.424,.58,gold)
            candle(s*1.312,2.466,.333,.526)
          }
          p(cube,m.carpet,0,2.492,.042,1.681,.056,1.469,plum)
          p(cube,m.carpet,0,2.079,.783,1.684,.846,.058,plum)
          for(const s of sides)bar(s*.761,2.079,.824,.052,.847,.029,gold)
          moon(0,2.097,.835,.293)
          star(0,2.138,.866,.09,ivory)
          bar(0,1.689,.828,1.687,.067,.042,gold)
        }else{
          for(const s of sides)bar(0,.044,s*.724,4.28,.091,.19,steel)
          for(const s of sides)p(k.urn,m.bronze,s*1.131,2.469,0,1.401,1.822,1.401,bronze)
        }
      }else plinth()
      if(model==='stoneChest'||model==='cot')shrine()
      if(model==='catafalque'||model==='incline'){
        p(k.archivolt,m.bronze,0,1.13,-.312,1.773,4.177,.374,gold)
        sun(0,4.34,-.137,.747)
        if(model==='incline'){
          for(let j=0;j<4;j++)bar(0,1.237+j*.212,.702-.195*j,2.773,.227,.224,ash)
          wings(0,2.237,-.182,1.134,2.251)
        }else{
          for(const s of sides){
            const x=s*1.62
            pennant(x,1.73,.39,2.639,color,-.031)
            p(k.clusteredPier,m.edge,x,1.117,.413,.114,3.16,.127,steel)
            for(const y of [1.114,1.376,3.748,4.073])post(x,y,.413,.194,.162,bronze)
            p(swag,m.bronze,s*.812,3.967,.546,.812,.319,.572,gold)
            bar(s*1.257,4.006,.332,.052,.555,.062,bronze)
            lantern(1.257*s,3.486,.331,.218)
            candles(1.262*s,2.386,.106,2)
          }
          bar(0,4.291,0,3.746,.125,1.216,gold)
          p(robe,m.carpet,0,4.318,0,1.891,1.057,.833,0x209b7d)
          bar(0,5.367,0,1.827,.086,.806,gold)
          moon(0,4.828,.714,.411)
          star(0,4.78,.76,.094,ivory)
          ball(0,5.519,0,.139)
        }
      }
      if(double){
        for(const s of sides){
          const x=s*.892
          p(k.ogive,m.carpet,x,1.12,-.485,.817,3.986,.176,teal)
          p(k.archivolt,m.edge,x,1.12,-.36,.827,3.989,.335,steel)
          p(k.giltRib,m.bronze,x,1.12,-.19,.839,3.943,.094,gold)
          p(k.tracery,m.bronze,x,1.12,-.298,.81,3.91,.057,gold)
          bar(x,1.686,.189,1.303,1.119,1.157,steel)
          bar(x,2.271,.189,1.451,.202,1.236,ivory)
          bar(x,2.439,.189,1.287,.151,1.12,ash)
          bar(x,2.039,.823,.579,.913,.061,teal)
          bar(x,2.533,.203,.586,.052,1.259,teal)
          star(x,2.026,.869,.196)
          for(const d of sides){
            const u=x+d*.466
            bar(u,1.696,.769,.098,1.107,.061,bronze)
            for(const y of [1.364,2.07])coin(u,y,.817,.077,gold)
          }
          bar(x,1.264,.773,1.331,.132,.083,gold)
          hoop(x,3.354,-.088,.42)
          coin(x,3.354,-.108,.402,ink)
          if(s>0)moon(x,3.354,-.054,.288)
          else crest(x,3.227,-.046,.241)
          for(let j=0;j<3;j++)candle(1.756*s,1.131,-.116+j*.24,.807+j*.228)
          for(const d of sides)candle(x+d*.431,2.513,.454,.361)
        }
        p(k.clusteredPier,m.edge,0,1.12,-.211,.13,3.18,.14,steel)
        p(k.pinnacle,m.bronze,0,4.18,-.211,.23,1.188,.249,gold)
      }else if(model==='cot'){
        bar(0,1.441,0,3.36,.67,1.271,steel)
        bar(0,1.872,0,3.08,.196,1.183,color)
        bar(.206,1.666,.661,1.827,.595,.071,color)
        for(const y of [1.427,1.477])bar(.206,y,.706,1.827,.023,.029,gold)
        for(let i=-2;i<=2;i++)star(.206+i*.336,1.711,.709,.094)
        p(drum,m.carpet,-1.256,2.123,0,.229,1.088,.223,ivory,0,q)
        pennant(0,2.399,.672,2.137,color,-.39)
        cargo('scroll',.938,1.981,.192)
        for(const s of sides){
          const x=-1.006+.151*s
          post(x,.199,.779,.113,.414,oak)
          post(x,.569,.779,.126,.068,bronze)
          ball(x,.196,.821,.124,ink,.138,.172)
        }
      }else{
        const base=cart?1.203:model==='incline'?1.961:1.118
        bedplate(base,model==='catafalque'?1.378:1.583,model==='hearse'?ink:steel)
        if(model==='stoneChest')for(const s of sides){
          const a=s*.857
          bar(.952*s,2.636,.11,.083,.577,.108,oak,a)
          bar(.741*s,2.822,.113,.606,.096,.129,gold,a)
          p(k.brokenBlade,m.bronze,.741*s,2.822,.14,.87,2.132,.153,steel,0,0,a)
          p(k.bladeTip,m.bronze,.741*s,2.822,.14,.87,2.132,.153,gold,0,0,a)
        }
        if(model==='graveGoods'){
          framePendant()
          for(const s of sides){
            pennant(s*1.31,2.464,.378,2.036)
            cargo('goblet',s*.948,2.392,.196)
          }
          cargo('flowers',0,2.388,-.253)
          crown(0,2.39,.34,.639)
        }
      }
      break
    }
    case 'axle':
      for(const s of sides){
        const x=1.036*s
        for(const t of sides)bar(x+.313*t,.964,0,.208,2.02,.537,oak,t*.321)
        bar(x,1.831,0,1.079,.281,.691,bronze)
        for(const d of sides){
          bar(x+.305*d,.181,0,.331,.211,.642,ink)
          coin(x+.337*d,1.83,.361,.067,steel)
        }
        bar(x,.587,0,.721,.138,.559,oak)
        for(const d of sides)coin(x+.133*d,.59,.293,.042,bronze)
        p(drum,m.plain,s*.939,2.144,0,.212,1.633,.212,oak,0,0,q)
        for(const a of [.43,1.26,1.52])p(drum,m.bronze,s*a,2.144,0,.267,.123,.267,steel,0,0,q)
        for(let j=0;j<3;j++)bar(s*(.182+j*.061),2.144+(j-1)*.128,0,.3,.083,.21,oak,.183*s*j)
      }
      p(ring,m.bronze,-1.631,2.141,0,1.056,1.056,4.2,bronze,q)
      p(ring,m.bronze,-1.631,2.141,0,.969,.969,4.4,steel,q)
      for(let i=0;i<7;i++)p(drum,m.plain,-1.627,2.141,0,.071,2.11,.071,oak,0,i*PI/7)
      wheel(.141,1.031,.68,.983,bronze)
      hoop(.141,1.031,.696,.907,steel)
      cargo('tools',1.508,.091,.795)
      for(let i=0;i<4;i++)p(ring,m.bronze,-.087+i*.029,.102+i*.066,-.658,.274,.276,1.487,i%2?bronze:steel,0,q)
      break
    case 'capsized':case 'ribs':case 'quay':case 'ferry':{
      const flipped=model==='capsized',suspended=model==='quay',ferry=model==='ferry'
      const open=model==='ribs',y=flipped?2.809:suspended?1.322:ferry?1.041:.482
      const sign=flipped?-1:1
      if(suspended){
        bar(0,5.381,0,4.429,.267,.421,oak)
        bar(0,5.534,0,4.463,.073,.519,bronze)
        for(const s of sides){
          const x=2.021*s
          bar(x,2.677,-.194,.267,5.387,.293,oak)
          bar(x,5.076,-.047,.324,.229,.517,bronze)
          bar(s*1.531,4.882,-.087,.128,1.26,.156,bronze,-s*.881)
          bar(x,.37,-.074,.398,.739,1.711,ink)
          chain(1.432*s,2.089,.461,10)
          wheel(s*1.423,5.269,.302,.341)
          p(swag,m.bronze,s*1.439,1.829,0,.563,.709,1.634,gold,q)
          cargo('chain',s*1.328,.041,.113)
        }
        p(k.plinth,m.tide,0,.021,0,1.899,.157,.824,teal)
        for(const s of sides){
          bar(0,.152,s*.884,3.85,.211,.146,ink)
          bar(0,.269,s*.884,3.85,.078,.155,bronze)
          for(let i=-3;i<=3;i++)bar(i*.52,.211,s*.89,.084,.201,.197,gold)
        }
      }else if(ferry){
        plinth()
        for(const s of sides){
          const a=.527*s
          bar(0,.618,.852,2.476,.081,.098,bronze,a)
          bar(1.066*s,1.232,.852,.648,.174,.131,gold,a)
          p(k.plinth,m.edge,1.182*s,1.12,0,.241,.623,.498,ash)
          candle(1.711*s,1.119,.36,.569)
        }
      }else{
        if(flipped){
          p(k.plinth,m.edge,0,0,0,2.217,.196,1.211,ink)
          p(k.plinth,m.tide,0,.201,0,2.043,.111,1.132,teal)
          for(let i=-6;i<=6;i++)bar(i*.307,.323,0,.072,.053,2.236,bronze)
          for(const s of sides){
            p(k.dialRim,m.glow,.939*s,.341,.834,.376,.219,.127,lamp,0,-q)
            for(let j=-1;j<=1;j++)gem(.939*s+j*.169,.372,.836,.089,.807-.326*Math.abs(j))
          }
        }
        for(const s of sides){
          bar(s*1.082,.41,0,.341,.811,1.763,oak)
          bar(s*1.082,.823,0,.493,.152,1.879,bronze)
          for(const t of sides)bar(s*1.081,flipped?.817:1.304,t*.612,.192,flipped?1.338:2.62,.181,oak,-s*.294)
        }
      }
      if(!open)p(hull,m.plain,0,y,0,.536,.936,.639,ferry?ink:oak,q,0,flipped?PI:0)
      for(const s of sides)p(gunwale,m.bronze,0,y,0,.639,.936,.54,gold,s<0?PI:0,flipped?PI:0)
      // Match the changing span and rise of every rib to its station along the keel.
      for(let i=-5;i<=5;i++){
        const t=i/5.51,w=Math.sqrt(1-t*t),rim=1.384+.477*t**4
        const keel=y+sign*(rim-1.189*w)
        p(bilge,open?m.plain:m.bronze,1.994*t,keel,0,w*.757,1.204*w,open?2.189:1.366,i%2?bronze:gold,q,flipped?PI:0)
        if(open){
          bar(1.994*t,keel,.001,.464,.176,.215,oak,1.173*t)
          if(i%3===0)bar(1.994*t,1.712,.001,.179,.132,1.412*w,oak)
        }else if(i%2===0)ball(1.994*t,y+sign*(rim-.146),.746*w,.066,gold)
      }
      if(suspended){
        post(0,1.513,-.169,.059,3.361,bronze)
        bar(0,4.653,0,2.377,.091,.121,gold)
        p(sail,m.carpet,0,2.776,0,2.362,1.853,1,teal)
        moon(0,3.691,.236,.479)
        star(.187,3.807,.249,.188)
        for(const s of sides)bar(s*1.033,3.709,.012,.05,1.932,.077,gold,s*.116)
      }else if(ferry){
        post(-.784,1.458,-.062,.066,3.715,bronze)
        p(lateen,m.carpet,-.787,2.51,.01,2.242,2.553,1,color)
        bar(.426,3.76,.012,.062,3.157,.066,gold,.661)
        moon(-.181,3.355,.218,.404)
        bar(.302,2.524,.023,2.23,.094,.12,gold)
        for(const s of sides){
          p(k.volute,m.bronze,1.485*s,2.664,.047,.567,.661,.22,gold,s<0?PI:0)
          lantern(1.704*s,3.236,.036,.19)
        }
      }else if(open){
        for(const s of sides){
          bar(.739*s,2.966,-.467,.153,2.876,.137,oak,-s*.353)
          p(cord,m.bronze,0,1.762,-.469,1.278,2.324,1.094,gold,s<0?PI:0)
          for(let j=0;j<4;j++)bar(s*1.554,.15+.13*j,.706,.846,.121,.31,j%2?oak:bronze)
        }
        bar(0,3.849,-.491,2.701,.131,.136,bronze)
        chain(0,2.523,-.463,4)
        hoop(0,2.22,-.451,.218)
      }else{
        for(const s of sides){
          post(s*1.628,.321,-.533,.091,3.098,oak)
          lantern(s*1.628,3.691,-.524,.324)
          p(swag,m.bronze,s*.811,2.831,-.53,.82,.614,.81,gold)
        }
        post(0,2.623,-.52,.084,1.011)
        moon(0,3.964,-.52,.719)
      }
      break
    }
    case 'ossuary':
      dais()
      for(let j=0;j<3;j++){
        const r=1.537-j*.313,y=1.12+j*1.091
        post(0,y,0,r*.59,.986,ink)
        p(drum,m.bronze,0,y+.984,0,r,.142,r*.45,gold)
        for(let n=0;n<7-j;n++){
          const a=(n/(6-j)-.5)*PI
          p(k.urn,m.edge,(r-.274)*sin(a),y+.047,(r-.081)*.48*cos(a),.829,1.337,.722,ivory)
          gem((r-.274)*sin(a),y+.836,(r-.081)*.48*cos(a),.061,.164)
        }
      }
      crown(0,4.371,0,.744)
      p(ring,m.bronze,0,5.211,0,1.169,.726,2.933,gold,0,q)
      for(const s of sides){
        chain(s*1.124,2.416,.071,8)
        p(k.pinnacle,m.edge,s*1.124,5.168,.011,.152,.852,.17,ivory)
      }
      break
    case 'spillway':
      frame(5.06)
      for(let i=-2;i<=2;i++){
        const u=i*.607
        post(u,4.07,-.167,.239,.94,bronze)
        p(k.lampBell,m.bronze,u,4.013,-.137,.858,.904,.875,gold)
        p(drum,m.tide,u,2.718,-.072,.177,2.717,.153,teal)
        gem(u,1.437,.126,.062,2.489)
        bar(u,1.961,.31,.111,1.408,.184,bronze)
      }
      bar(0,2.643,.317,3.199,.224,.22,gold)
      for(const s of sides)chain(s*1.73,1.571,.273,10)
      break
    default:throw Error('Missing centrepiece for '+model)
  }

  function framePendant(){
    for(const s of sides){
      post(1.779*s,1.123,-.16,.136,3.614,bronze)
      post(1.779*s,4.371,-.16,.214,.228,gold)
      p(k.pinnacle,m.bronze,s*1.779,4.68,-.161,.234,1.114,.24,gold)
    }
    bar(0,4.649,-.131,4.188,.176,.37,bronze)
    bar(0,4.767,-.131,4.228,.066,.411,gold)
  }
}
