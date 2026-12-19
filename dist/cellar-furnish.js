import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,tube,join} from './geometry.js'
import {front} from './outer-gate.js'
import {vintage} from './cellar-plan.js'

const sides=[-1,1],quarter=PI/2
const ivory=0xeee1c9,silver=0xc3ccd2,ash=0x737583,slate=0x434351,iron=0x292635,ink=0x181420
const gold=0xffcd79,brass=0xb87c42,bronze=0x85503b,peacock=0x3b8180,oak=0x995834,ebony=0x462727
const blood=0x911939,ice=0x91d7f4
const flame=new T.Color(4.2,1.19,.17),garnet=new T.Color(1.35,.027,.058)
const glint=new T.Color(.28,1.31,1.68),amber=new T.Color(2.35,.87,.12)

export function furnish({layout,put,kit,m,cube,drum,disc,flame:fire,lanterns}){
  const metal=m.bronze
  // All feet sit on crossings of four tiles. A stair cut consumes part of
  // the upper tile, so reserve the full flight and both handrails there.
  function stand(site,i,j,model,scale=1,side=false){
    const z=layout.zones.get(site.id),h=z.height
    const x=7.6*(site.x+i-Math.sign(i)*.5),v=7.6*(1-site.u+j-Math.sign(j)*.5)
    const yaw=side?-Math.sign(i)*quarter:j>0?PI:0
    const k=z.cells.some(t=>t.cut&&Math.abs(t.x-x)<4&&Math.abs(t.z-v)<4)?Math.min(scale,.56):scale
    const emit=front(put,x,h,v,yaw)
    const p=(g,mat,a,b,c,w,d,l,tint,range=48,r=0,rx=0,rz=0)=>
      emit(g,mat,k*a,k*b,k*c,k*w,k*d,k*l,tint,r,rx,rz,range)
    p.light=y=>lanterns.push(V(x,h+y*k,v))
    const [w,d,y]=model(p)
    layout.block(x,v,(side?d:w)*k,(side?w:d)*k,y*k).layer=h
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
    return [1.82,1.22,2.57]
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
      p(disc,m.plain,x,y,z,.89*k,.89*k,1,ebony,77)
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
    for(const s of sides){
      p(kit.ogive,m.plain,0,.3,s*.569,2.06,6.1,.575,ebony,88,s<0?PI:0)
      p(kit.archivolt,metal,0,.3,s*.891,2.03,6.1,.34,brass,82,s<0?PI:0)
      p(kit.giltRib,metal,0,.3,s*.922,2.03,6.1,.114,gold,62,s<0?PI:0)
      p(kit.regalLight,metal,0,3.462,s*.746,1.373,2.7,.153,gold,49,s<0?PI:0)
      p(kit.ogive,m.ruby,0,3.462,s*.582,1.373,2.7,.035,blood,52,s<0?PI:0)
      for(let row=0;row<3;row++){
        const y=.48+.96*row
        p(kit.slab,metal,0,y,s*.827,3.7,.132,.706,brass,59)
        for(let j=-3;j<=3;j++){
          const x=.51*j
          p(bottle,m.plain,x,y+.065,s*.878,1,1,1,row===1?peacock:blood,37)
          p(drum,metal,x,y+.846,s*.878,.112,.118,.112,gold,29)
        }
      }
    }
    p(kit.spire,metal,0,6.44,0,.528,.571,.528,gold)
    return [2.56,1.26,7.48]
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
  function press(p){
    foot(p,2.284,1.97)
    p(kit.basin,metal,0,.309,0,1.39,1.76,1.39,bronze,71)
    p(disc,m.plain,0,1.797,0,1.48,1.48,1,ivory,52,0,-quarter)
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
    return [2.62,2.62,7.08]
  }
  function chalice(p){
    foot(p,1.82,1.82)
    p(kit.altar,m.trim,0,.301,0,1.834,1.256,1.834,ivory,68)
    p(kit.cup,metal,0,1.739,0,6.59,5.98,6.59,gold,83)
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
  // A continuous spine hangs over the north aisle. The ribs curve away from
  // the walking lane until they are above the camera's shoulder clearance.
  const rib=tube([[3.8,.83,0],[4.347,2.87,0],[4.151,4.838,0],[3.188,6.315,0],[1.55,7.467,0],[0,7.743,0]],.288,8,18)
  function whale({id,x,u,c}){
    const origin=front(put,x*7.6,layout.zones.get(id).height,(1-u)*7.6)
    const h=layout.zones.get(id).height
    for(let i=0;i<c*2;i++){
      const z=(i-c+.5)*7.6
      for(const s of sides){
        const a=s*3.8
        origin(rib,m.edge,0,0,z,1,1,1,ivory,s<0?PI:0)
        origin(kit.altar,m.trim,a,0,z,1.348,1.122,1.348,peacock)
        origin(kit.ferrule,metal,a+s*.172,1.399,z,.542,.478,.542,brass,0,0,-s*.27)
        layout.block(x*7.6+a,(1-u)*7.6+z,1.078,1.078,6).layer=h
        for(let j=0;j<3;j++){
          const b=1.11+j*.662
          origin(kit.grilleSpike,m.edge,b*s,6.129-j*.24,z,1.476,2.678,1.47,silver,0,0,-s*.16)
        }
      }
      origin(kit.ferrule,m.edge,0,7.744,z,.671,1.323,.671,ivory,0,quarter)
      origin(kit.garnet,m.glow,0,6.404,z,.417,.932,.572,glint)
      if(i+1<2*c)origin(drum,m.edge,0,7.744,z+3.8,.433,7.6,.433,ivory,0,quarter)
    }
  }

  // A pendant wine sampler previews the silhouette of the hanging carafe.
  function sampler({id,x,u}){
    const p=front(put,x*7.6,layout.zones.get(id).height,(1-u)*7.6-9.64)
    p(drum,metal,0,11.315,0,.121,6.76,.121,bronze)
    p(kit.carafe,m.ruby,0,4.899,0,.077,.083,.077,blood)
    p(kit.wineDrop,m.glow,0,4.117,0,.291,.824,.291,garnet)
    for(const y of [5.004,6.41,6.956,8.291])
      p(kit.ferrule,metal,0,y,0,y>8?.52:y<6?.33:1.225,.144,y>8?.52:y<6?.33:1.225,gold)
    for(let i=0;i<8;i++){
      const a=i*PI/4,s=sin(a),c=cos(a)
      p(kit.carafeRib,metal,0,4.899,0,.078,.083,.078,gold,a)
      p(kit.volute,metal,s*.267,5.736,c*.267,2.36,2.36,.32,brass,a-quarter)
      p(kit.garnet,m.glow,s*1.69,6.149,c*1.69,.106,.337,.127,amber,a)
    }
  }
  function crest(){
    const {x,h,z}=layout.arches.find(e=>e.cell.id===0||e.other.id===0)
    const p=front(put,x,h,z)
    p(disc,m.plain,0,6.21,.557,1.59,1.59,1,ebony)
    p(kit.dialRim,metal,0,6.21,.604,1.677,1.677,2.69,gold)
    p(kit.dialRim,metal,0,6.21,.621,1.34,1.34,1.862,brass)
    p(kit.wineDrop,m.glow,0,5.302,.781,.568,1.842,.466,garnet)
    p(kit.crownMark,metal,0,7.28,.752,1.146,1.472,.24,gold)
    for(let i=0;i<16;i++){
      const a=i*PI/8
      p(kit.sun,metal,1.409*sin(a),6.21+1.409*cos(a),.723,.086,.159,.664,ivory,0,0,-a)
    }
    for(const s of sides){
      p(s>0?kit.batWing:kit.leftBatWing,m.trim,s*1.421,6.83,.57,3.471,3.61,1.321,ivory)
      p(s>0?kit.batHem:kit.leftBatHem,metal,s*1.421,6.83,.744,3.471,3.61,1.321,gold)
      p(kit.volute,metal,s*1.449,3.596,.767,2.519,2.53,.193,brass,s<0?PI:0)
      lanterns.push(V(x+s*1.426,h+5.886,z+2.21))
    }
  }
  function frozenEaves({id,x,u}){
    const p=front(put,x*7.6,layout.zones.get(id).height,(1-u)*7.6,-quarter)
    for(let i=-17;i<=17;i++){
      const size=.22+.13*cos(5.661*i),h=4.67+sin(i*3.63)+1.33*cos(i*1.22)
      p(crystal,metal,.54*i,11.91,-15.18+.477*sin(i),size,h,size,ice,.38*i,PI)
      p(crystal,m.glow,.54*i,11.91,-15.18+.477*sin(i),size*.27,h+.137,size*.27,glint,.38*i,PI)
    }
  }
  function manifold({id,x,u}){
    const p=front(put,7.6*x,layout.zones.get(id).height,7.6*(1-u)-11.4)
    const necks=sides.map(s=>s*11.4-.74*1.07)
    for(const [i,a] of necks.entries()){
      p(drum,metal,a,7.973,0,.137,3.947,.137,bronze)
      for(const y of [6.107,8.531,9.293])p(kit.ferrule,metal,a,y,0,.247,.284,.247,gold)
      p(kit.volute,metal,a,7.993,.156,1.731,1.844,.309,brass,i?PI:0)
    }
    p(drum,metal,-.74*1.07,9.838,0,.261,23.282,.261,bronze,0,0,quarter)
    for(let j=-6;j<=6;j++){
      const a=1.9*j-.74*1.07
      p(kit.ferrule,metal,a,9.838,0,.334,.326,.334,gold,0,0,quarter)
      if(j%2===0)continue
      p(drum,metal,a,9.38,0,.087,.636,.087,brass)
      p(kit.wineDrop,m.glow,a,8.127,0,.318,1.034,.318,amber)
    }
  }
  // Each pair serves a specific aisle, with an uninterrupted view north
  // through the middle. One corner is reserved for the return valves.
  const sites=vintage.sites
  for(const site of Object.values(sites)){
    const {id,a,c}=site,{type}=layout.zones.get(id)
    if(type==='休息')stand(site,-1,-1,brazier)
    if(type==='宝箱')stand(site,1,-1,coffer)
    if(type==='祭坛')stand(site,-1,1,chalice,.89)
    const pair=(model,j=-c,scale=1,side=false)=>{
      for(const s of sides)stand(site,s*a,j,model,scale,side)
    }
    switch(id){
      case 0:crest();pair(wax,-1,.63);break
      case 1:
        sampler(site)
        for(const s of sides){
          stand(site,s,-2,chalice,1.26)
          stand(site,s*2,-1,banquet,1,true)
          stand(site,s*2,1,banquet,1,true)
          for(let j=-2;j<=2;j++)if(j)stand(site,s*3,j,s<0?rack:cabinet,1.06,true)
        }
        break
      case 2:
        for(const s of sides){
          stand(site,-1,s,banquet,1,true)
          stand(site,1,2*s,banquet,1,true)
        }
        break
      case 3:pair(chalice,1);break
      case 4:stand(site,-1,-1,wax,.76,true);break
      case 5:stand(site,-1,1,banquet,.84,true);break
      case 6:pair(cabinet,-2);break
      case 7:pair(banquet,-1);break
      case 8:stand(site,1,1,filter);break
      case 9:stand(site,1,-1,pipe,.79,true);break
      case 10:stand(site,1,-1,rack,.92,true);break
      case 11:pair(chalice,-1,1.33);pair(brazier,2);break
      case 12:pair(brazier,-2,1.49);pair(pipe,2,1.02,true);break
      case 13:stand(site,-2,-1,pipe);break
      case 14:
        whale(site)
        for(const s of sides){
          stand(site,s*3,-2,pipe,1.04,true)
          stand(site,s*3,-1,filter)
          stand(site,s*2,1,filter)
          stand(site,s*3,2,tun,.92,true)
        }
        break
      case 15:pair(pipe,-2,1,true);pair(filter,1);break
      case 16:case 28:case 41:stand(site,-1,-1,banquet);break
      case 17:pair(chalice);pair(tun,1);break
      case 18:pair(wax,-1,.81);break
      case 19:case 32:stand(site,1,-2,tun);break
      case 20:pair(wax,-1);pair(wax,1,.82);break
      case 21:
        pair(press,-2,1.09);pair(wax,1,1,true)
        for(const s of sides)stand(site,s,-2,wax)
        break
      case 22:stand(site,-1,-1,wax,.8,true);break
      case 23:pair(press,1,1,true);pair(tun,-2);break
      case 24:pair(rack);pair(tun,1);break
      case 25:pair(brazier,-1,1.6);pair(rack,2,1.05,true);break
      case 26:case 34:case 36:case 89:stand(site,-a,1,tun,.81);break
      case 29:pair(press,-3);pair(tun,3);pair(rack,1,1.05,true);break
      case 31:pair(press);break
      case 33:pair(rack,2,1.07);break
      case 35:pair(tun,-1,.94,true);break
      case 37:stand(site,1,-1,wax,.73);break
      case 38:stand(site,1,-1,brazier,1.32);stand(site,-1,1,cabinet,.7);break
      case 39:pair(rack,-2,1,true);pair(rack,2,1,true);pair(press,1);break
      case 40:stand(site,-1,1,cabinet,.93,true);break
      case 42:
        pair(chalice,-2,1.34);pair(chalice,2,1.34)
        for(const s of sides)stand(site,s,-2,cabinet)
        for(const j of [-2,-1,1,2])for(const s of sides)
          stand(site,s*2,j,cabinet,1.069,true)
        break
      case 43:case 49:stand(site,-a,-1,cabinet);break
      case 44:case 45:case 47:pair(cabinet);break
      case 46:pair(banquet,-2,1,true);break
      case 48:pair(chalice,-2);pair(cabinet,2);break
      case 50:pair(filter);pair(rack,2,1,true);break
      case 51:case 88:pair(filter);break
      case 52:pair(pipe,1);break
      case 53:pair(filter);pair(filter,1);break
      case 54:case 68:case 87:case 96:stand(site,-1,1,filter);break
      case 55:pair(tun);pair(filter,1);break
      case 56:pair(brazier,1,1.47);break
      case 57:pair(alembic);pair(brazier,2,1.52);break
      case 58:case 63:case 64:pair(pipe);break
      case 60:stand(site,-1,2,alembic,.797);break
      case 61:
        manifold(site)
        for(const s of sides){
          stand(site,s*2,-2,alembic,1.07)
          stand(site,s,-2,alembic)
          stand(site,s*2,-1,alembic)
          stand(site,s*3,-2,alembic,1.019)
          stand(site,s*3,1,pipe,1,true)
          stand(site,s*2,2,tun,.892,true)
        }
        break
      case 62:pair(alembic,1);break
      case 65:case 73:pair(pipe,1,.94,true);break
      case 66:
        for(const s of sides)for(const t of sides){
          stand(site,3*s,3*t,pipe,1.046,true)
          for(let i=1;i<=2;i++)for(let j=1;j<=3;j++)if(i+j>2)stand(site,s*i,t*j,filter)
        }
        break
      case 67:pair(filter,1);break
      case 69:pair(pipe);pair(alembic,2);break
      case 70:case 80:stand(site,-1,-1,frost,.89);break
      case 71:case 74:case 85:stand(site,1,-1,pipe,.84);break
      case 72:pair(pipe,-2);pair(pipe,2,.87,true);break
      case 75:pair(frost,-2);pair(frost,1,.86);break
      case 76:case 78:stand(site,-1,1,frost,.74);break
      case 77:
        frozenEaves(site)
        pair(frost);pair(frost,1,.821)
        stand(site,-1,-1,frost)
        break
      case 79:pair(frost,-1,1.07);pair(pipe,2);break
      case 81:pair(tun,-1,.8,true);break
      case 82:stand(site,1,1,filter);break
      case 83:case 95:stand(site,-1,1,rack,.81);break
      case 84:pair(tun,-2);pair(filter,2);break
      case 86:pair(frost,-1,.827);break
      case 90:pair(rack,-2,.92);pair(tun,2);break
      case 91:stand(site,1,-1,press,.713,true);break
      case 92:pair(tun);pair(rack,2);break
      case 93:case 94:stand(site,-1,-1,brazier);break
      case 97:pair(chalice,-1,.77);pair(filter,1);break
      case 98:case 99:stand(site,-1,-1,tun,.83);break
      case 100:stand(site,1,1,pipe,.77);break
    }
  }
}
