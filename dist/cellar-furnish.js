import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,tube,join} from './geometry.js'
import {front} from './outer-gate.js'

const sides=[-1,1],quarter=PI/2
const ivory=0xeee1c9,silver=0xc3ccd2,ash=0x737583,slate=0x434351,iron=0x292635,ink=0x181420
const gold=0xffcd79,brass=0xb87c42,bronze=0x85503b,peacock=0x3b8180,oak=0x995834,ebony=0x462727
const blood=0x911939,ice=0x91d7f4
const flame=new T.Color(4.2,1.19,.17),garnet=new T.Color(1.35,.027,.058)
const glint=new T.Color(.28,1.31,1.68),amber=new T.Color(2.35,.87,.12)

export function furnish({layout,put,kit,m,cube,drum,disc,flame:fire,lanterns}){
  const metal=m.bronze

  // A work island may occupy a four-bay corner, never a bay centre or
  // an aisle. The vault reserves even/even corners for its stone piers.
  const models=new Map()
  function build(model){
    if(!models.has(model)){
      const parts=[],lights=[]
      const p=(...args)=>parts.push(args)
      p.light=y=>lights.push(y)
      const [w,d,h]=model(p)
      models.set(model,{w,d,h,parts,lights})
    }
    return models.get(model)
  }
  function place(zone,x,z,yaw,model,scale){
    const {w,d,h,parts,lights}=build(model),k=Math.min(scale,2.57/Math.max(w,d))
    const emit=front(put,x,zone.h,z,yaw)
    for(const [g,mat,a,b,c,sx,sy,sz,tint,range=48,r=0,rx=0,rz=0] of parts)
      emit(g,mat,k*a,k*b,k*c,k*sx,k*sy,k*sz,tint,r,rx,rz,range)
    for(const y of lights)lanterns.push(V(x,zone.h+y*k,z))
    const side=Math.abs(sin(yaw))>.5
    layout.block(x,z,k*(side?d:w),k*(side?w:d),h*k).layer=zone.h
  }
  function install(zone,items){
    const bays=new Map(),corners=[]
    const landing=[9,17,27,30,53,59,73,85].includes(zone.id)
    for(const t of zone.cells)if(!t.step&&(!t.open||landing||zone.type==='祭坛'&&t.open==='rift'))bays.set(t.i*1024+t.j,t)
    for(const [key,t] of bays){
      const {i,j}=t
      if(!(i%2||j%2)||!bays.has(key+1)||!bays.has(key+1024)||!bays.has(key+1025))continue
      if(i===zone.i&&j===zone.j&&layout.vintage.devices.some(g=>g.id===zone.id))continue
      // Reserve the camera arm behind the arrival views of the
      // receiving carts and distillery.
      if((zone.id===1&&i===0&&j===7)||(zone.id===61&&i===38&&j===19))continue
      const di=i+.5-zone.i,dj=j+.5-zone.j
      // Keep a clear view of the twin furnaces and the measuring tools.
      if((landing||zone.id===24||zone.id===40)&&Math.abs(di)<1&&Math.abs(dj)<1)continue
      const yaw=Math.abs(di)>Math.abs(dj)?-Math.sign(di)*quarter:dj>0?0:PI
      corners.push({i,j,x:t.x+3.8,z:t.z-3.8,yaw})
    }
    const used=[]
    function take(index,model,scale,yaw){
      const [p]=corners.splice(index,1)
      used.push(p)
      place(zone,p.x,p.z,yaw??p.yaw,model,scale)
    }
    for(const [i,j,model,scale,yaw] of work[zone.id]||[]){
      const n=corners.findIndex(t=>t.i===i&&t.j===j)
      if(n>=0)take(n,model,scale,yaw)
    }
    for(const model of items){
      if(!corners.length)break
      let best=-1,index=0
      for(const [n,t] of corners.entries()){
        const d=Math.hypot(t.i+.5-zone.i,t.j+.5-zone.j)
        const score=Math.min(4,...used.map(p=>Math.hypot(p.i-t.i,p.j-t.j)))/(1+.08*d)
        if(score>best){best=score;index=n}
      }
      const scale=model===banquet ? .78 : model===coffer ? .65 : model===wax ? .74 : model===brazier ? .72 : .94
      take(index,model,scale)
    }
  }
  function foot(p,w,d,tint=ash){
    p(kit.plinth,m.edge,0,0,0,w,.24,d,tint,87)
    p(kit.plinth,metal,0,.24,0,w*.95,.062,d*.95,brass)
  }
  function brazier(p){
    foot(p,1.41,1.41,slate)
    p(kit.altar,m.trim,0,.3,0,1.33,.81,1.33,ivory,70)
    p(kit.basin,metal,0,1.2,0,1.11,1.18,1.11,brass,74)
    p(disc,m.glow,0,2.18,0,1.19,1.19,1,amber,83,0,-quarter)
    for(let j=0;j<12;j++){
      const a=j*tau/12,s=sin(a),c=cos(a)
      p(kit.grilleSpike,metal,s*1.18,2.86,c*1.18,1,1.58,1,gold,47,a,PI)
      p(fire,m.flame,s*.82,2.61,c*.82,.32,.31+.08*cos(a*5),.32,flame,75)
    }
    p(fire,m.flame,0,3.14,0,.74,.98,.74,flame,94)
    p.light(2.9)
    return [1.43,1.43,2.89]
  }
  const lid=new T.CylinderGeometry(1,1,1,14,1,false,0,PI).rotateZ(quarter)
  function coffer(p){
    foot(p,1.81,1.21)
    p(kit.slab,m.plain,0,.91,0,3.22,1.22,1.93,ebony,64)
    p(lid,m.plain,0,1.52,0,3.26,.988,.988,blood,62)
    for(const x of [-1.47,-.83,.83,1.47]){
      p(lid,metal,x,1.52,0,.124,1.016,1.016,brass)
      p(cube,metal,x,.92,0,.122,1.24,1.991,gold)
    }
    for(const y of [.44,1.5])p(kit.slab,metal,0,y,0,3.34,.146,2.039,brass)
    p(kit.escutcheon,metal,0,.88,1.13,.442,.93,.151,gold)
    p(kit.garnet,m.glow,0,1.077,1.147,.164,.499,.12,garnet)
    for(const s of sides)p(kit.link,metal,s*1.653,1.158,0,.542,.53,.71,gold,32,quarter)
    return [1.82,1.25,2.57]
  }
  const barrel=new T.LatheGeometry([[-1.32,.882],[-.95,.931],[0,1],[.95,.931],[1.32,.882]]
    .map(([z,r])=>new T.Vector2(r,z)),16).rotateX(quarter)
  const hoops=join(sides.flatMap(s=>[[1.28,.916],[.66,.998]].map(([z,r])=>
    new T.CylinderGeometry(r,r,.157,16,1,true).rotateX(quarter).translate(0,0,z*s))))
  const staves=join(Array.from({length:16},(_,i)=>{
    const a=i*tau/16
    return tube([[-1.3,.886],[0,1],[1.3,.886]].map(([z,r])=>[r*sin(a),r*cos(a),z]),.011,3,4)
  }))
  const tap=tube([[0,-.31,1.35],[0,-.31,1.61],[0,-.38,1.722],[0,-.51,1.722]],.064)
  function cask(p,x,y,k,open){
    p(barrel,m.plain,x,y,0,k,k,k,oak,77)
    p(staves,m.plain,x,y,0,k,k,k,ink,29)
    p(hoops,metal,x,y,0,k,k,k,iron,63)
    for(const s of sides){
      const z=s*1.32*k
      p(disc,m.plain,x,y,z,.89*k,.89*k,1,ebony,77,s<0?PI:0)
      if(s<0)continue
      p(kit.dialRim,metal,x,y,z,.911*k,.911*k,k,brass,46)
      p(kit.crownMark,metal,x,y+.009*k,z+s*.047*k,.379*k,.449*k,.056*k,gold,42,s<0?PI:0)
      for(let i=0;i<8;i++){
        const a=i*PI/4
        p(drum,metal,x+.848*k*sin(a),y+.848*k*cos(a),z+s*.061*k,.037*k,.064*k,.037*k,gold,22,0,quarter)
      }
    }
    if(open){
      p(tap,metal,x,y,0,k,k,k,gold,38)
      p(kit.ferrule,metal,x,y-.31*k,k*1.352,k*.191,.2*k,k*.191,brass,38,0,quarter)
      p(kit.garnet,m.glow,x,y-.691*k,1.72*k,.062*k,.18*k,.062*k,garnet,28)
    }else{
      p(drum,m.plain,x,y-.331*k,1.375*k,.227*k,.108*k,.227*k,blood,43,0,quarter)
      p(kit.sun,metal,x,y-.331*k,1.441*k,.176*k,.175*k,.192*k,gold,26)
    }
  }
  function tun(p){
    foot(p,1.92,2.31,slate)
    for(const x of [-1.19,1.19])p(kit.slab,m.plain,x,.678,0,.561,1.21,3.98,ebony)
    cask(p,0,1.96,1.52,true)
    p(kit.basin,metal,0,.269,2.42,.317,.541,.317,brass)
    return [1.93,2.81,3.5]
  }
  function rack(p){
    foot(p,2.523,1.62,ash)
    for(const x of [-2.32,0,2.32]){
      p(kit.slab,m.edge,x,2.586,0,.306,4.65,3,ash,72)
      p(kit.column,m.trim,x,.32,1.48,.44,1,.44,ivory,64)
      p(kit.pinnacle,metal,x,4.697,1.48,.302,1.427,.302,brass,66)
    }
    for(const y of [.38,2.56,4.74])p(kit.slab,m.plain,0,y,0,5,.186,2.9,ebony,76)
    for(const x of [-1.16,1.16]){
      cask(p,x,1.48,.97,true)
      cask(p,x,3.676,.97,false)
      p(kit.archivolt,m.trim,x,2.679,1.54,1.04,2.795,.393,ivory,64)
      p(kit.giltRib,metal,x,2.679,1.577,1.04,2.795,.198,gold)
      p(kit.trefoil,metal,x,4.076,1.58,.676,1.334,.123,gold)
    }
    return [2.63,1.79,6.13]
  }
  const bottle=new T.LatheGeometry([[.178,0],[.193,.041],[.193,.437],[.089,.613],[.088,.812]]
    .map(([r,y])=>new T.Vector2(r,y)),7)
  function cabinet(p){
    foot(p,2.44,1.25)
    for(const x of [-2.1,2.1]){
      p(kit.column,m.trim,x,.3,0,.65,1.17,.65,ivory,83)
      p(kit.pinnacle,metal,x,5.425,0,.49,1.4,.49,gold,68)
    }
    p(kit.ogive,m.plain,0,.3,.569,2.06,6.1,.575,ebony,88)
    p(kit.archivolt,metal,0,.3,.891,2.03,6.1,.34,brass,82)
    p(kit.giltRib,metal,0,.3,.922,2.03,6.1,.114,gold,62)
    p(kit.regalLight,metal,0,3.462,.746,1.373,2.7,.153,gold,49)
    p(kit.ogive,m.ruby,0,3.462,.582,1.373,2.7,.035,blood,52)
    for(let row=0;row<3;row++){
      const y=.48+.96*row
      p(kit.slab,metal,0,y,.827,3.7,.132,.706,brass,59)
      for(let j=-3;j<=3;j++){
        const x=.51*j
        p(bottle,m.plain,x,y+.065,.878,1,1,1,row===1?peacock:blood,37)
        p(drum,metal,x,y+.846,.878,.112,.118,.112,gold,29)
      }
    }
    p(kit.spire,metal,0,6.44,0,.528,.571,.528,gold)
    return [2.6,1.26,7.49]
  }
  function wax(p){
    foot(p,2.13,1.37)
    for(const y of [1.24,2.29,3.34]){
      const z=(2.29-y)*.714
      p(kit.slab,m.trim,0,y/2,z,3.97,y,.73,ash,67)
      p(kit.slab,m.plain,0,y,z,4.04,.164,.814,ivory,64)
      for(let i=-5;i<=5;i++){
        const h=.36+.57*(1+cos(y*14+i*3.71))+(5-Math.abs(i))*.15,x=.343*i
        p(drum,m.plain,x,y+h/2,z,.153,h,.153,0xffdfb7)
        p(fire,m.glow,x,y+h+.114,z,.051,.108,.051,flame,61)
        p(drum,m.plain,x,y+.038-h*.22,z+.414,.042+.049*sin(i*y)**2,h*.49,.066,ivory,29)
      }
    }
    p.light(3.07)
    return [2.13,1.37,5.83]
  }
  const coil=tube(Array.from({length:65},(_,i)=>[sin(i*PI/8),i/64,cos(i*PI/8)]),.052,6,96)
  function press(p,wine=false){
    foot(p,2.284,1.97)
    p(kit.basin,metal,0,.309,0,1.39,1.76,1.39,bronze,71)
    p(disc,m.plain,0,wine?1.948:1.797,0,1.48,1.48,1,wine?blood:ivory,52,0,-quarter)
    for(const s of sides){
      p(kit.slab,m.plain,s*1.934,2.47,0,.449,4.45,.615,oak,73)
      for(const y of [.41,1.717,3.7,4.21])p(kit.binding,metal,s*1.934,y,0,.29,.267,.387,brass)
    }
    p(kit.slab,m.plain,0,4.492,0,4.948,.468,.892,ebony,75)
    p(kit.dialRim,metal,0,5.27,0,1.367,1.367,2,gold,68,0,quarter)
    for(let i=0;i<3;i++)p(cube,metal,0,5.27,0,.126,.154,2.61,brass,51,i*PI/3)
    p(drum,metal,0,3.88,0,.33,3.06,.33,iron,68)
    p(coil,metal,0,2.38,0,.388,1.98,.388,gold)
    p(kit.ferrule,metal,0,2.31,0,1.216,1.01,1.216,brass,70)
    p(kit.garnet,m.glow,0,4.16,.473,.251,.692,.181,garnet)
    return [2.48,1.97,5.53]
  }

  // A copper bulb and swan neck feed a separate helical condenser.
  const bulb=new T.LatheGeometry([[.55,.1],[.6,.37],[.8,.83],[.99,1.23],[1.01,1.68],[.946,2.1],
    [.7,2.5],[.38,2.91],[.281,3.31],[.272,4.23]].map(([r,y])=>new T.Vector2(r,y)),18)
  const neck=tube([[-.74,5.64,0],[-.74,6.32,0],[-.53,6.77,0],[.111,6.93,0],
    [1.774,6.34,0],[2.147,5.87,0],[2.147,5.12,0]],.171,9,20)
  const outlet=tube([[1.361,1.34,.803],[1.361,1.19,.806],[1.361,.982,1.18],[1.361,.791,1.314]],.095)
  function alembic(p){
    foot(p,2.65,1.86,slate)
    p(kit.gunBase,m.trim,-.74,.289,0,1.34,1.45,1.34,ash,89)
    p(drum,m.glow,-.74,1.541,0,1.219,.265,1.219,amber,74)
    p(bulb,metal,-.74,1.551,0,1.535,1.034,1.535,0xd77a45,91)
    for(const [y,r] of [[1.709,1.116],[2.034,1.136],[3.18,1.601],[3.339,1.591],[4.9,.553],[5.675,.551]])
      p(drum,metal,-.74,y,0,r,.102,r,gold,65)
    for(let j=0;j<14;j++){
      const a=j*tau/14
      p(kit.slit,m.glow,-.74+1.243*sin(a),.467,1.243*cos(a),.157,.592,.142,flame,57,a)
      p(kit.archivolt,metal,-.74+1.264*sin(a),.467,1.264*cos(a),.18,.621,.228,brass,42,a)
      p(drum,metal,-.74+1.6*sin(a),3.261,1.6*cos(a),.044,.079,.044,iron,26,a,quarter)
    }
    p(neck,metal,0,0,0,1,1,1,brass,85)
    p(drum,metal,1.361,2.902,0,.56,5.16,.56,peacock,85)
    p(coil,metal,1.361,1.31,0,.801,3.88,.801,0xeea558,79)
    p(outlet,metal,0,0,0,1,1,1,brass)
    p(kit.urn,m.trim,1.361,.31,1.314,1.376,.731,1.376,ivory)
    for(const y of [.431,1.11,5.44])p(kit.ferrule,metal,1.361,y,0,.684,.28,.684,gold)
    p(kit.ferrule,metal,2.147,5.146,0,.241,.323,.241,gold)
    p(kit.garnet,m.glow,1.361,.709,1.314,.036,.108,.036,glint,37)
    p.light(1.62)
    return [2.66,1.87,7.17]
  }
  const siphon=tube([[-1.764,.71,0],[-1.764,4.573,0],[-1.71,5.26,0],[-1.35,5.94,0],
    [0,6.657,0],[1.35,5.94,0],[1.71,5.26,0],[1.764,2.321,0]],.52,10,26)
  function pipe(p){
    foot(p,2.684,1.39,slate)
    p(siphon,metal,0,0,0,1,1,1,peacock,81)
    p(kit.gunBase,metal,-1.764,.302,0,.82,1.33,.82,bronze,70)
    for(const s of sides){
      const x=s*1.764
      for(const y of [2.478,4.72,5.035])
        p(kit.ferrule,metal,x,y,0,.667,.259,.667,brass)
      p(kit.volute,metal,s*1.196,3.72,.217,1.231,1.608,.373,brass,61,s>0?PI:0)
    }
    p(kit.urn,m.trim,1.764,.301,0,3.46,2.633,3.46,silver,74)
    p(drum,m.tide,1.764,2.014,0,.148,.691,.148,glint,52)
    p(kit.dialRim,metal,0,3.64,.319,1.131,1.131,1.68,gold,65)
    for(let i=0;i<4;i++)p(cube,metal,0,3.64,.318,.117,2.12,.114,bronze,47,0,0,i*PI/4)
    p(kit.garnet,m.glow,0,3.219,.362,.342,.791,.324,glint)
    return [2.69,1.4,7.22]
  }
  const screen=join(Array.from({length:14},(_,i)=>cube.clone().scale(.137,.119,2.82).translate((i-6.5)*.317,0,0)))
  function filter(p){
    foot(p,2.579,1.96,slate)
    p(cube,m.tide,0,.44,0,4.8,.248,3.613,glint,61)
    p(screen,metal,0,.628,0,1,1,1,iron,64)
    for(const s of sides){
      p(cube,m.trim,s*2.36,.496,0,.34,.511,3.896,ash,68)
      p(cube,metal,0,.508,s*1.625,4.381,.451,.48,peacock,68)
      p(cube,metal,0,.748,s*1.625,4.446,.077,.291,brass,42)
      for(const t of sides)p(kit.ferrule,metal,s*2.3,.676,t*1.646,.221,.341,.221,brass)
    }
    return [2.58,1.97,.87]
  }
  const crystal=new T.LatheGeometry([[.3,0],[.97,.113],[1,.76],[.873,.818],[.001,1]]
    .map(([r,y])=>new T.Vector2(r,y)),5).toNonIndexed()
  crystal.computeVertexNormals()
  function frost(p){
    foot(p,2.219,1.98,0x7999ae)
    for(let j=0;j<12;j++){
      const a=j*2.4,r=.49*Math.sqrt(j),h=6.613-r*2.41+sin(11*a)*1.142,w=.623-r*.213
      const x=r*sin(a),z=r*cos(a)
      p(crystal,j%3?metal:m.edge,x,.232,z,w,h,w,j%2?ice:silver,74,a,.155*r)
      p(crystal,m.glow,x,.36,z,w*.24,h*1.024,w*.24,glint,42,a,.155*r)
    }
    return [2.62,2.62,7.14]
  }
  // The miniature table cups fade at 16 m in castle.js. Give the
  // processional cup its own instance group to keep the silhouette.
  const greatCup=kit.cup.clone()
  function chalice(p){
    foot(p,1.82,1.82)
    p(kit.altar,m.trim,0,.301,0,1.834,1.256,1.834,ivory,68)
    p(greatCup,metal,0,1.739,0,6.59,5.98,6.59,gold,83)
    p(disc,m.glow,0,5.744,0,.919,.919,.5,garnet,64,0,-quarter)
    for(const s of sides){
      p(kit.volute,metal,s*.243,3.47,.157,1.827,2.027,.314,brass,61,s<0?PI:0)
      p(kit.garnet,m.glow,s*1.37,3.883,0,.19,.39,.292,garnet)
    }
    return [1.91,1.82,5.83]
  }
  function banquet(p){
    for(const x of [-1.634,1.634])p(kit.altar,m.edge,x,0,0,.95,.964,.95,slate)
    p(kit.slab,m.trim,0,1.149,0,4.968,.215,1.862,ivory,64)
    p(cube,m.plain,0,1.276,0,2.524,.038,1.89,blood)
    for(let i=-3;i<=3;i++){
      p(kit.cup,metal,i*.571,1.302,.332,.693,.673,.693,gold,34)
      p(kit.urn,m.plain,i*.571,1.286,-.316,.721,1.37+.521*cos(i*3),.721,i%2?peacock:ebony,42)
      p(disc,m.glow,i*.571,1.748,.332,.092,.092,.1,garnet,28,0,-quarter)
    }
    for(const x of [-2.169,2.169]){
      p(kit.rail,metal,x,1.256,0,1.18,1.287,1.18,brass)
      p(drum,m.plain,x,2.496,0,.124,.48,.124,ivory)
      p(fire,m.glow,x,2.861,0,.051,.139,.051,flame)
    }
    p.light(2.62)
    return [2.49,.95,2.76]
  }
  function crest(p){
    foot(p,3.73,1.28,slate)
    p(kit.altar,m.trim,0,.29,0,2.77,1.69,1.52,ivory)
    p(kit.ogive,m.plain,0,1.38,-.26,2.11,5.79,.46,blood,66)
    p(kit.archivolt,metal,0,1.38,-.09,2.11,5.79,.22,brass,66)
    p(disc,m.plain,0,4.36,.197,1.58,1.58,1,ebony)
    p(kit.dialRim,metal,0,4.36,.242,1.68,1.68,2.63,gold)
    p(kit.dialRim,metal,0,4.36,.262,1.34,1.34,1.86,brass)
    p(kit.wineDrop,m.glow,0,3.44,.43,.56,1.84,.42,garnet)
    p(kit.crownMark,metal,0,5.43,.43,1.15,1.47,.23,gold)
    for(let i=0;i<16;i++){
      const a=i*PI/8
      p(kit.sun,metal,1.409*sin(a),4.36+1.409*cos(a),.341,.086,.159,.664,ivory,42,0,0,-a)
    }
    for(const s of sides){
      p(s>0?kit.batWing:kit.leftBatWing,m.trim,s*1.43,4.96,.27,3.47,3.61,1.32,ivory,72)
      p(s>0?kit.batHem:kit.leftBatHem,metal,s*1.43,4.96,.42,3.47,3.61,1.32,gold,72)
      p(kit.volute,metal,s*1.45,1.73,.45,2.52,2.53,.19,brass,57,s<0?PI:0)
      p(kit.rail,metal,3.1*s,.29,.86,1.28,2.07,1.28,gold)
      p(fire,m.glow,3.1*s,2.27,.86,.176,.335,.176,amber)
    }
    return [4.92,1.31,7.42]
  }
  function mantle(p){
    // A crimson tabard backed by a riveted frame, with the tax guard's
    // empty harness hung on it. The paired spears form the finials.
    foot(p,2.23,1.14,iron)
    p(kit.slab,m.edge,0,.76,0,3.29,.95,1.71,slate)
    p(kit.slab,metal,0,1.24,0,3.41,.16,1.87,brass)
    p(kit.pennon,m.cloth,0,.52,-.59,1.81,5.97,1.92,0xb51030,77)
    p(kit.crownMark,metal,0,4.93,-.51,1.01,.95,.18,gold)
    p(kit.cuirass,metal,0,1.32,.15,.41,.428,.292,ash)
    p(kit.breastplate,metal,0,2.19,.219,.394,.458,.333,brass)
    p(kit.gorget,metal,0,3.28,.183,.398,.439,.41,iron)
    p(kit.helm,metal,0,3.877,.199,.45,.51,.397,brass)
    p(kit.cheek,metal,0,3.632,.231,.43,.34,.413,iron)
    p(kit.visorSlit,m.glow,0,3.992,.343,.48,.39,.429,garnet)
    p(drum,metal,0,6.39,-.65,.129,4.02,.129,gold,63,0,0,quarter)
    for(const s of sides){
      p(kit.pauldron,metal,s*1.03,2.46,.14,.438,.458,.416,brass)
      p(drum,metal,s*1.98,3.341,-.641,.118,6.15,.118,brass,61)
      p(kit.grilleSpike,metal,s*1.98,6.39,-.641,1.74,1.75,1.74,gold)
      for(const y of [.33,3.546,6.22])p(kit.ferrule,metal,s*1.98,y,-.641,.192,.207,.192,gold)
    }
    return [2.29,1.15,7.31]
  }
  // Solid footprints in the nave. The wide banks have two back-to-back
  // sets of tuns. The narrow east bank has a single through barrel per bay.
  function bondedStore(zone){
    const h=zone.h,z=zone.z-(36.5-zone.j)*7.6
    const planks=Array.from({length:3},(_,group)=>{
      // Clip each stave to the circular head. The recessed lines are real
      // gaps showing the dark backing, independent of the floor material.
      const pieces=[]
      for(let i=0;i<11;i++){
        if(i%3!==group)continue
        const path=new T.Shape()
        for(let j=0;j<=6;j++){
          const b=(i-5)*.459-.215+.43*j/6
          const y=Math.sqrt(2.533**2-b*b)
          if(j)path.lineTo(b,y)
          else path.moveTo(b,y)
        }
        for(let j=6;j>=0;j--){
          const b=(i-5)*.459-.215+.43*j/6
          path.lineTo(b,-Math.sqrt(2.533**2-b*b))
        }
        path.closePath()
        pieces.push(new T.ShapeGeometry(path))
      }
      return join(pieces)
    })
    const rim=new T.TorusGeometry(2.476,.138,5,32)
    const wheel=new T.TorusGeometry(.456,.051,5,21)
    const stud=new T.CylinderGeometry(.056,.056,.078,6)
    const bolts=join(Array.from({length:12},(_,n)=>{
      const a=n*PI/6
      return stud.clone().rotateX(quarter).translate(2.365*sin(a),2.365*cos(a),0)
    }))
    for(const [lo,hi] of [[-40,-39],[-36,-34],[-30,-28],[-25,-25]]){
      const x=zone.x+((lo+hi)/2-zone.i)*7.6,w=(hi-lo+1)*3.8
      const p=front(put,x,h,z),single=hi===lo
      const body=single?w*2:w,length=body-1.61
      p(cube,m.stone,0,-.28,0,2*w,.56,76,ash,0,0,0,146)
      p(cube,m.edge,0,.36,0,2*w-.36,.72,75.6,slate,0,0,0,146)
      layout.block(x,z,w,38,14).layer=h
      // Sawn cross braces tie both ends into the outer posts. Brass tally
      // bars on each red headboard identify the four aisles from either end.
      for(const s of sides){
        const q=front(put,x,h,z+s*37.53,s<0?PI:0)
        for(const y of [4.21,10.626]){
          for(const t of sides){
            const half=(w-.751)/2
            q(cube,m.plain,t*half,y,0,Math.hypot(half*2,5.826),.33,.35,oak,0,0,t*Math.atan2(5.826,half*2),94)
          }
        }
        q(cube,m.plain,0,7.377,.032,.56,13.38,.36,ebony,0,0,0,112)
        q(kit.escutcheon,metal,0,4.617,.258,1.307,2.831,.168,brass,0,0,0,86)
        q(kit.escutcheon,m.plain,0,4.762,.302,1.197,2.602,.09,blood,0,0,0,83)
        const marks=lo===-40?1:lo===-36?2:lo===-30?3:4
        for(let i=0;i<marks;i++)q(cube,metal,.351*(i-(marks-1)/2),6.306,.343,.12,1.075,.055,gold,0,0,0,62)
        for(const a of sides)q(cube,metal,0,6.306+a*.529,.343,marks*.35,.123,.055,gold,0,0,0,62)
        for(let j=0;j<4;j++)q(cube,metal,0,1.315+j*.799,.243,.713,.153,.235,brass,0,0,0,42)
      }
      for(const y of [1.03,7.44,13.82]){
        p(cube,m.plain,0,y,0,2*w-.57,.49,75.36,ebony,0,0,0,159)
        for(const s of sides)
          p(cube,m.plain,s*(w-.44),y,0,.58,.55,75.36,oak,0,0,0,110)
      }
      for(let j=-5;j<=5;j++){
        const v=j*7.46
        for(const s of sides){
          const u=s*(w-.67)
          p(cube,m.plain,u,7.39,v,.84,13.29,.64,oak,0,0,0,134)
          for(const y of [1.06,6.91,7.94,13.74])
            p(cube,metal,u,y,v,.971,.37,.746,iron,0,0,0,68)
        }
        if(j===5)break
        const station=v+3.73
        for(const y of [4.27,10.68]){
          for(const s of sides){
            const mid=single?0:s*(w*.5-.137),end=mid+s*length/2
            if(!single||s===1){
              p(barrel,m.plain,mid,y,station,2.92,2.92,length/2.64,j%3===0?0x814327:oak,quarter,0,0,129)
              p(hoops,metal,mid,y,station,2.931,2.931,length/2.64,iron,quarter,0,0,102)
              p(staves,m.plain,mid,y,station,2.94,2.94,length/2.64,ink,quarter,0,0,42)
              for(const r of sides)p(cube,m.plain,mid,y-2.42,station+r*1.71,length,1.19,.78,ebony,0,0,0,87)
            }
            const q=front(put,x+end,h+y,z+station,s*quarter)
            q(disc,m.plain,0,0,0,2.589,2.589,1,ink,0,0,0,134)
            for(const [i,g] of planks.entries())q(g,m.plain,0,0,.031,1,1,1,[0xac6536,0x814127,0x955531][(i+j+6)%3],0,0,0,134)
            q(rim,metal,0,0,.094,1,1,1,brass,0,0,0,103)
            q(bolts,metal,0,0,.192,1,1,1,iron,0,0,0,42)
            for(const a of sides){
              q(cube,metal,0,a*1.27,.114,4.178,.244,.147,iron,0,0,0,86)
              for(const t of sides)q(drum,metal,t*1.792,a*1.27,.22,.091,.092,.091,gold,0,quarter,0,38)
            }
            q(kit.crownMark,metal,0,.13,.142,.894,.837,.108,gold,0,0,0,76)
            if(y<6){
              q(kit.ferrule,metal,0,-1.83,.197,.44,.331,.44,bronze,0,quarter,0,65)
              q(kit.ferrule,metal,0,-1.83,.485,.221,.51,.221,gold,0,quarter,0,58)
              q(kit.ferrule,metal,0,-1.078,.547,.105,1.58,.105,brass,0,0,0,58)
              q(wheel,metal,0,-.571,.621,1,1,1,0xd95532,0,0,0,59)
              for(let i=0;i<3;i++)q(cube,metal,0,-.571,.617,.089,.918,.078,gold,0,0,i*PI/3,44)
              q(kit.garnet,m.glow,0,-.724,.694,.121,.283,.118,garnet,0,0,0,45)
              q(kit.ferrule,metal,0,-2.036,.581,.197,.246,.197,brass,0,0,0,46)
              q(kit.garnet,m.glow,0,-2.357,.566,.055,.218,.055,garnet,0,0,0,27)
            }else q(drum,m.plain,0,-.561,.107,.336,.118,.336,blood,0,quarter,0,44)
          }
        }
      }
    }
  }
  function scaleBench(p){
    for(const s of sides){
      p(cube,m.plain,s*1.51,.473,0,.2,.95,1.32,ebony)
      p(cube,metal,s*1.51,.14,0,.261,.184,1.39,brass)
      p(cube,m.plain,0,1,.68*s,3.79,.104,.096,oak)
    }
    p(cube,m.plain,0,.915,0,3.85,.172,1.49,oak)
    p(kit.ferrule,metal,0,1.01,0,.272,.265,.272,brass)
    p(drum,metal,0,1.84,0,.076,1.63,.076,gold)
    p(cube,metal,0,2.44,0,2.624,.09,.117,brass,42,0,0,.052)
    p(kit.crownMark,metal,0,2.52,.073,.291,.25,.115,gold)
    for(const s of sides){
      const y=1.491+s*.061
      p(kit.basin,metal,s*1.153,y,0,.419,.189,.419,brass)
      for(let j=0;j<3;j++){
        const a=j*tau/3
        p(drum,metal,s*1.153+.22*sin(a),y+.521,.22*cos(a),.013,.979,.013,gold,34,a,-.465)
      }
      if(s>0)p(drum,metal,s*1.153,y+.243,0,.168,.247,.168,iron)
      else p(kit.urn,m.plain,s*1.153,y+.122,0,1.18,.994,1.18,peacock)
    }
    for(let i=0;i<3;i++){
      p(cube,m.plain,-.93,1.032+.018*i,.328,.66,.017,.43,ivory,34,.152*i)
      p(drum,metal,.51+.281*i,1.12,.401,.102,.22,.102,brass,33)
    }
    return [1.94,.762,2.78]
  }
  function winePress(p){
    press(p,true)
    for(let i=0;i<20;i++){
      const a=i*PI/10
      p(cube,m.plain,1.484*sin(a),1.317,1.484*cos(a),.432,1.383,.11,i%3?oak:ebony,62,a)
    }
    for(const y of [.91,1.813])p(kit.dialRim,metal,0,y,0,1.57,1.57,2.397,iron,53,0,quarter)
    p(kit.ferrule,metal,0,.83,1.621,.147,.371,.147,brass,38,0,quarter)
    p(kit.basin,metal,0,.299,1.84,.342,.339,.342,brass,44)
    p(drum,m.glow,0,.646,1.757,.022,.278,.022,garnet,32)
    return [2.48,2.29,5.53]
  }
  function staving(p){
    // One finished head, one open shell. Unbent staves spread above
    // the temporary hoop until the cooper seats the second hoop.
    for(const s of sides){
      const x=s*.98
      for(let i=0;i<16;i++){
        const a=i*PI/8,r=s===1 ? .709 : .666
        p(cube,m.plain,x+r*sin(a),.842,r*cos(a),.247,1.687,.075,i%3?oak:0xc98657,55,a,s>0 ? .164 : 0)
      }
      for(const y of [.201,.596,1.356]){
        const r=s>0 ? .621+.164*y : .732
        if(s<0||y<1)p(kit.dialRim,metal,x,y,0,r,r,1.26,iron,44,0,quarter)
      }
      if(s<0)p(disc,m.plain,x,1.68,0,.654,.654,1,ebony,47,0,-quarter)
      else p(cube,m.plain,x+.412,1.931,.228,.089,2.62,.062,oak,42,.67,.172)
    }
    return [1.918,.962,3.24]
  }
  function iceRack(p){
    // The warmer part of the ice house holds cut blocks on raised slats,
    // separated by dry battens. Frost gathers on the drip edge above.
    for(const s of sides){
      for(const t of sides){
        p(cube,m.plain,2.091*s,2.761,1.134*t,.273,5.52,.319,ebony,69)
        for(const y of [.323,2.52,5.271])p(cube,metal,2.091*s,y,1.134*t,.341,.21,.401,peacock,49)
      }
      p(cube,m.plain,0,5.391,s*1.147,4.764,.311,.324,oak,64)
    }
    for(const y of [.312,2.59]){
      for(let j=-2;j<=2;j++)p(cube,m.plain,0,y,.491*j,4.514,.225,.437,oak,58)
      for(let row=0;row<2;row++){
        for(const s of sides){
          const x=s*.93
          p(kit.slab,m.edge,x,y+.601+.952*row,0,1.768,.853,1.984,row?ice:0x7ca5bf,75)
          for(const j of sides)p(cube,m.plain,x+.534*j,y+1.074+.952*row,0,.113,.106,2.092,ebony)
        }
      }
    }
    for(let i=-10;i<=10;i++){
      const w=.077+.031*cos(i*3.381)
      p(crystal,metal,i*.203,5.293,1.261,w,.49+.334*cos(i*5),w,ice,43,.117*i,PI)
    }
    return [2.39,1.39,5.56]
  }
  function winch(p){
    foot(p,2.31,1.53,slate)
    for(const s of sides){
      p(cube,m.plain,s*2.011,3.487,0,.42,6.44,.62,ebony,77)
      for(const y of [.45,2.201,4.691,6.511])p(cube,metal,s*2.011,y,0,.512,.199,.705,brass)
      p(cube,m.plain,s*1.217,5.758,0,.343,2.128,.458,oak,55,0,0,s*.772)
      p(cube,m.plain,s*.765,6.487,0,.169,.195,2.312,oak)
      p(kit.dialRim,metal,s*.76,3.536,0,1.076,1.076,1.21,brass,56,quarter)
    }
    p(cube,m.plain,0,6.611,0,4.66,.414,.687,oak,78)
    p(drum,metal,0,3.536,0,1.011,2.81,1.011,iron,63,0,0,quarter)
    p(barrel,m.plain,0,3.539,0,1.054,1.054,1.106,oak,74,quarter)
    for(const s of sides){
      p(disc,m.plain,s*1.462,3.539,0,.932,.932,1,ebony,62,s*quarter)
      p(cube,m.plain,s*.765,2.488,0,.154,.147,2.22,oak)
      for(const t of sides)p(drum,metal,s*.765,4.476,t*1.066,.042,4.02,.042,brass,52)
    }
    return [2.34,1.54,6.84]
  }
  function trolley(p){
    // Two iron-shod wheels with oak spokes, an axle, a foot and two
    // handles at waist height. Side rails keep the load on the bed.
    p(cube,m.plain,0,.795,-.857,1.56,.154,2.324,oak)
    p(drum,metal,0,.618,-.91,.078,2.12,.078,iron,47,0,0,quarter)
    for(const s of sides){
      const x=.919*s
      p(kit.dialRim,metal,x,.623,-.91,.612,.612,1.42,iron,46,quarter)
      p(drum,metal,x,.623,-.91,.162,.347,.162,brass,34,0,0,quarter)
      for(let j=0;j<5;j++)p(cube,m.plain,x,.623,-.91,.104,1.221,.069,oak,33,0,j*PI/5)
      p(cube,m.plain,s*.59,.677,.189,.16,.156,4.39,ebony,53,0,-.064)
      p(cube,m.plain,s*.59,.358,.219,.141,.716,.12,oak)
      p(cube,m.plain,s*.783,.984,-.857,.084,.266,2.34,ebony)
      for(const v of [-1.836,.131])p(cube,metal,s*.816,1.01,v,.091,.61,.125,brass)
    }
    for(const u of [-1.39,-.372]){
      p(barrel,m.plain,0,1.378,u,.49,.49,.54,oak,59,quarter)
      p(hoops,metal,0,1.378,u,.494,.494,.54,iron,54,quarter)
      p(staves,m.plain,0,1.378,u,.494,.494,.54,ebony,26,quarter)
      for(const s of sides){
        p(disc,m.plain,s*.713,1.378,u,.442,.442,1,ebony,47,s*quarter)
        p(kit.dialRim,metal,s*.716,1.378,u,.449,.449,.559,brass,31,s*quarter)
        p(kit.crownMark,metal,s*.738,1.378,u,.194,.206,.041,gold,23,s*quarter)
        p(drum,m.plain,s*.742,1.201,u,.099,.064,.099,blood,23,0,0,quarter)
      }
    }
    return [1.11,2.44,1.87]
  }
  function boards(p){
    for(const x of [-1.51,1.51])p(cube,m.plain,x,.118,0,.207,.236,2.4,ebony)
    for(let j=0;j<6;j++){
      for(let i=-2;i<=2;i++)p(cube,m.plain,.08*sin(i+j),.312+j*.158,.411*i,4.1+.31*cos(i-j),.148,.392,(i+j)%2?oak:0xbb8351)
    }
    for(const x of [-1.51,1.51])p(cube,metal,x,.706,0,.129,.964,2.09,iron)
    return [2.31,1.21,1.19]
  }
  function cooper(p){
    boards(p)
    for(const s of sides){
      p(kit.dialRim,metal,1.189*s,1.254,0,.847,.847,1.77,iron,48,0,quarter)
      p(kit.dialRim,metal,1.189*s,1.448,0,.826,.826,1.77,brass,48,0,quarter)
    }
    return [2.31,1.21,1.61]
  }

  // Loose stone, the hoops awaiting inspection and the horizontal air
  // intake stay below the three views across the city.
  function remnants(p){
    foot(p,2.12,1.061)
    for(const s of sides){
      const h=s<0?2.816:1.631,x=s*1.203
      p(kit.clusteredPier,m.edge,x,.29,0,.373,h,.369,ash,61)
      for(const y of [.316,h+.231])p(kit.abacus,metal,x,y,0,.446,.159,.434,bronze,31)
      p(kit.slab,m.edge,x*.49,.524,.391,.894,.429,.636,s<0?slate:ash,43,0,0,s*.177)
      p(kit.garnet,m.glow,.497*s,.718,.356,.181,.55,.196,glint,24)
    }
    p(kit.slit,m.glass,-1.216,1.619,0,.63,1.827,.084,ice,38,0,0,-.617)
    p(kit.giltRib,metal,-1.217,1.647,.106,.682,1.864,.16,brass,42,0,0,-.617)
    return [2.13,1.08,3.534]
  }
  function hoopStand(p){
    foot(p,1.761,1.141,slate)
    for(const s of sides){
      p(cube,m.plain,s*1.458,1.369,0,.191,2.191,.519,oak)
      p(cube,metal,s*1.461,1.189,0,.269,.134,1.681,brass)
    }
    for(let j=-1;j<=1;j++){
      p(kit.dialRim,metal,0,1.661,.457*j,1.283,1.283,2.051,j?bronze:brass,40)
      p(kit.dialRim,metal,0,1.662,.457*j,1.167,1.167,.91,iron,25)
    }
    p(cube,m.plain,0,.411,0,3.199,.249,1.696,ebony)
    return [1.766,1.142,3.028]
  }
  function draft(p){
    foot(p,1.99,1.989,slate)
    p(drum,metal,0,.582,0,1.804,.578,1.804,iron,51)
    p(drum,m.plain,0,.881,0,1.663,.072,1.663,ink,52)
    p(kit.dialRim,metal,0,.929,0,1.748,1.748,1.61,brass,43,0,quarter)
    p(kit.dialRim,m.glow,0,.928,0,1.442,1.442,.49,glint,31,0,quarter)
    for(let j=0;j<9;j++){
      const r=tau*j/9
      p(kit.slab,metal,.916*sin(r),1.027,.916*cos(r),.476,.112,1.232,silver,37,r+.325,0,.191)
    }
    p(drum,metal,0,1.123,0,.38,.294,.38,brass)
    p(kit.star,metal,0,1.282,0,.243,.321,.063,gold,24,0,-quarter)
    return [1.99,1.991,1.3]
  }

  // Deliberate material flow from the delivery dock through the weigh
  // station, the press and the cooper's yard to the bonded store.
  const work={
    0:[[-1,2,trolley,1,PI],[2,1,boards,.95],[-3,2,tun,.71,quarter],[1,3,tun,.66]],
    1:[[-1,8,trolley,1,0],[-2,9,winch,.86,quarter],[-1,6,trolley,1,PI],[1,6,trolley,1,0],[-3,6,boards,1],[3,6,tun,.74],
       [-6,5,trolley,1,quarter],[-5,7,tun,.72],[-3,8,scaleBench,1],[2,9,banquet,.82],
       [-4,9,winch,.91,quarter],[5,9,trolley,1,quarter],[6,9,boards,.87]],
    2:[[-1,12,banquet,.81,quarter],[1,12,banquet,.81,-quarter],[-1,14,banquet,.81,quarter],[1,14,banquet,.81,-quarter]],
    8:[[-4,23,winePress,1,PI],[-2,23,winePress,1,PI],[1,23,winePress,1,PI],[3,23,winePress,1,PI],
       [-4,25,tun,.78],[-2,25,trolley,.95,-quarter],[1,25,trolley,.95,quarter],[3,25,tun,.78],[5,25,winePress,.98,PI]],
    35:[[-35,17,boards,1],[-35,19,staving,1],[-35,21,cooper,1],[-35,23,boards,1],
        [-31,18,trolley,1,PI],[-31,20,tun,.75],[-31,22,staving,1],[-31,24,tun,.75],[-33,23,press,.9]],
    42:[[-35,81,cabinet,.98,quarter],[-35,83,cabinet,.98,quarter],[-35,85,cabinet,.98,quarter],
        [-35,87,cabinet,.98,quarter],[-35,89,cabinet,.98,quarter],[-31,81,cabinet,.98,-quarter],
        [-31,83,cabinet,.98,-quarter],[-31,85,cabinet,.98,-quarter],[-31,87,cabinet,.98,-quarter],
        [-31,89,cabinet,.98,-quarter],[-33,89,crest,.52,0]],
    66:[[25,61,filter,.98],[24,61,pipe,.94,quarter],[23,61,filter,.99],[23,59,filter,.97],[23,60,filter,.94]],
    77:[[39,33,iceRack,1,quarter],[39,35,frost,.92],[39,31,iceRack,.98,quarter],
        [41,31,trolley,.94,0],[41,29,iceRack,.97,quarter]],
    94:[[-33,72,winch,1,0],[-32,73,winch,.97,0],[-31,71,trolley,1,-quarter],[-35,73,tun,.78]],
    91:[[-37,29,trolley,1,0],[-32,29,trolley,1,-quarter],[-28,29,boards,.9],[-31,43,trolley,.92]],
    95:[[-17,5,trolley,1,quarter],[-15,5,trolley,1,quarter],[-12,5,boards,.84],[-10,5,tun,.73]]
  }
  const stock={
    0:[tun,cooper,winch,boards],1:[banquet,banquet,tun,tun,cooper,rack,cabinet,cabinet,banquet,banquet],
    2:[scaleBench,mantle,trolley,scaleBench,boards,cabinet],3:[winch,boards,cooper],
    4:[mantle,mantle,mantle,mantle,wax,wax,chalice,banquet,crest,banquet,crest],5:[banquet,mantle,wax,scaleBench],
    7:[winch,boards,trolley],8:[filter,boards,tun,cooper,trolley],9:[filter,staving],10:[rack,banquet,banquet,cabinet,filter,trolley],
    11:[chalice,chalice,mantle,wax,wax,banquet],12:[brazier,pipe,pipe,tun,winch,brazier,boards],
    13:[pipe,pipe,filter,filter,pipe,pipe,alembic,winch,filter],14:[winch,filter,winch,tun,boards,trolley,staving,rack],
    15:[pipe,pipe,filter,winch,boards],16:[banquet,scaleBench,wax],17:[boards],18:[wax,wax,wax,boards,mantle,banquet],19:[tun,rack,cooper],
    20:[wax,wax,wax,wax,press,wax,boards,wax,mantle,press,trolley],21:[press,press,wax,wax,wax,brazier,iceRack],
    22:[wax,press,wax,press,wax,wax,scaleBench,boards,banquet],23:[press,tun,cooper,staving,boards,brazier,press,boards],
    24:[tun,rack,tun,rack,staving,trolley,boards,brazier,cooper],25:[brazier,brazier,rack,rack,tun,staving,boards,brazier],
    26:[tun,pipe],27:[remnants,brazier,boards,remnants,wax,cabinet,brazier,scaleBench],28:[banquet,wax],29:[winch,rack,trolley,winch,boards,cooper],
    30:[hoopStand,cooper,boards,staving,hoopStand,trolley,scaleBench,cooper],31:[press,press,tun,wax,banquet],
    32:[boards,cooper,boards,boards,trolley,staving,staving,winch,hoopStand],33:[rack,rack,tun,press,staving,cooper],
    34:[tun,boards,cooper],35:[trolley,boards,cooper,winch,staving],36:[tun,scaleBench],37:[wax,mantle,wax,chalice],
    38:[brazier,cabinet,wax,press,scaleBench,boards],
    39:[rack,rack,cabinet,rack,rack,cabinet,press,scaleBench,banquet,tun,trolley],40:[cabinet,mantle,scaleBench,banquet],
    41:[banquet,banquet,scaleBench,trolley,tun,banquet,cabinet,cooper],
    42:[chalice,chalice,banquet,cabinet,tun,tun,mantle,mantle,scaleBench],43:[cabinet,cabinet,press],
    44:[cabinet,frost,iceRack,banquet],45:[cabinet,press,staving,cooper],
    46:[banquet,mantle,scaleBench,banquet,chalice,banquet,wax],47:[cabinet,cabinet,banquet,mantle],48:[winch,trolley,cooper,boards],
    49:[mantle,press],
    50:[filter,rack,filter,cabinet,scaleBench],51:[tun,tun,filter,pipe,filter,chalice,rack,cooper],
    52:[pipe,pipe,filter,alembic],53:[filter,cooper,boards,filter],54:[filter,trolley],55:[tun,filter,filter,boards,trolley,filter,scaleBench,boards],
    56:[brazier,brazier,alembic,alembic,pipe,brazier,pipe],
    57:[alembic,alembic,brazier,brazier,alembic,alembic,pipe,pipe,winch,filter,boards,alembic],
    58:[pipe,pipe,filter,filter,pipe,winch,iceRack,alembic],
    59:[draft,boards,draft,banquet,scaleBench,cooper,draft,trolley,staving],60:[alembic,filter,pipe],
    61:[alembic,alembic,alembic,alembic,pipe,pipe,tun,cabinet,scaleBench],62:[alembic,brazier,alembic],
    63:[pipe,pipe,alembic,alembic,filter,alembic],64:[pipe,pipe,winch],65:[pipe,pipe,pipe,filter,brazier],
    66:[filter,filter,pipe,pipe,filter,cooper,trolley],67:[filter,filter,pipe,trolley,boards],68:[filter,brazier,boards],
    69:[pipe,alembic,filter,winch],70:[frost,boards,frost,iceRack],71:[pipe,winch],
    72:[pipe,pipe,pipe,pipe,filter,filter,alembic,filter,trolley],
    73:[filter,staving,filter,cooper],74:[staving,filter,cooper],75:[frost,winch,iceRack,frost,boards,iceRack],76:[frost,boards],77:[frost,frost,frost,iceRack,frost,winch,trolley],
    78:[frost,pipe,cabinet,frost,iceRack,scaleBench],79:[frost,frost,pipe,winch,iceRack,trolley],
    80:[frost,iceRack,frost,pipe,trolley,winch],81:[tun,filter,rack,scaleBench],82:[filter,pipe,pipe,winch,filter],
    83:[rack,tun,trolley,winch,boards,cooper,tun],84:[filter,winch],85:[filter,boards,filter,draft],86:[frost,frost,filter,iceRack,scaleBench],
    87:[filter,pipe,filter],88:[filter,filter,trolley],89:[tun,press,boards],90:[rack,tun,staving,boards],
    91:[cooper,tun,trolley,winch,scaleBench,trolley,cooper],92:[tun,rack,winch],93:[brazier,boards],
    94:[tun,tun,rack,rack,winch,winch,trolley,cooper,boards],95:[trolley,winch,boards],96:[scaleBench,banquet],
    97:[chalice,wax,mantle],98:[press,boards,cooper,staving,winch,cooper,trolley],99:[tun,rack,tun,cabinet,press],
    100:[pipe,cabinet,wax,cabinet,press,scaleBench,banquet],
  }
  const special={'休息':brazier,'宝箱':coffer,'祭坛':chalice}

  for(const zone of layout.zones.values()){
    const items=stock[zone.id]||[]
    install(zone,special[zone.type]?[special[zone.type],...items]:items)
    if(zone.id===91)bondedStore(zone)
  }
}
