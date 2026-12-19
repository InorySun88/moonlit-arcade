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

  // Each fixture has local +Z facing the room. Keep its footprint in the
  // same axes for projection tests and collision, even on short oblique bays.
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
  const abs=Math.abs
  function span({nx,nz,w,d},x,z){
    return w*abs(nz*x-nx*z)+d*abs(nx*x+nz*z)
  }
  function overlaps(a,b){
    const x=b.x-a.x,z=b.z-a.z
    const clear=(u,v)=>abs(x*u+z*v)>span(a,u,v)+span(b,u,v)+.45
    return !(clear(a.nx,a.nz)||clear(a.nz,-a.nx)||clear(b.nx,b.nz)||clear(b.nz,-b.nx))
  }
  function fits(hall,box){
    const {x,z,nx,nz,w,d}=box,u=x-hall.x,v=z-hall.z
    if(Math.hypot(Math.max(0,abs(u*nz-v*nx)-w),Math.max(0,abs(u*nx+v*nz)-d))<4.4)return false
    for(const e of hall.edges){
      if((e.x-x)*e.nx+(e.z-z)*e.nz<span(box,e.nx,e.nz)+.38)return false
    }
    for(const {dx,dz} of hall.ends){
      if(u*dx+v*dz>0&&abs(u*dz-v*dx)<span(box,dz,-dx)+1.7)return false
    }
    return true
  }
  function install(hall,items){
    const used=[],walls=hall.edges.filter(e=>!e.door).sort((a,b)=>b.length-a.length)
    for(const model of items){
      const {w,d,h,parts,lights}=build(model)
      const target=hall.open ? .72:Math.min(1.38,.66+hall.r*.036,7.6/h)
      let slot
      for(let k=target;k>=.44&&!slot;k-=.105){
        let best=-Infinity
        for(const wall of walls){
          const {nx,nz,angle,length}=wall,margin=length/2-w*k-.61
          if(margin<0)continue
          const depth=d*k+.81
          for(const t of margin>1?[0,-margin,margin]:[0]){
            const x=wall.x-depth*nx+t*nz,z=wall.z-depth*nz-t*nx
            const box={x,z,nx,nz,w:w*k,d:d*k}
            if(!fits(hall,box)||used.some(b=>overlaps(box,b)))continue
            // Spread large silhouettes around the room before filling gaps.
            const rating=length*.13-abs(t)*.11+Math.min(hall.r,...used.map(b=>Math.hypot(b.x-x,b.z-z)))
            if(rating>best){best=rating;slot={box,k,yaw:angle+PI}}
          }
        }
      }
      if(!slot)continue
      const {box,k,yaw}=slot,{x,z}=box
      used.push(box)
      const emit=front(put,x,hall.h,z,yaw)
      for(const [g,mat,a,b,c,sx,sy,sz,tint,range=48,r=0,rx=0,rz=0] of parts)
        emit(g,mat,k*a,k*b,k*c,k*sx,k*sy,k*sz,tint,r,rx,rz,range)
      for(const y of lights)lanterns.push(V(x,hall.h+y*k,z))
      Object.assign(layout.block(x,z,box.w,box.d,h*k),{layer:hall.h,angle:yaw})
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
  function cask(p,x,y,k,open,hanging=false){
    p(barrel,m.plain,x,y,0,k,k,k,oak,77)
    p(staves,m.plain,x,y,0,k,k,k,ink,29)
    p(hoops,metal,x,y,0,k,k,k,iron,63)
    for(const s of sides){
      const z=s*1.32*k
      p(disc,m.plain,x,y,z,.89*k,.89*k,1,ebony,77,s<0?PI:0)
      if(s<0&&!hanging)continue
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
  // Suspended pieces attach to the centre of the domes. No part dips into
  // the walkable volume; the lowest glass drop is over four metres up.
  const rib=tube([[0,0,0],[1.55,-.3,0],[3.18,-1.43,0],[3.87,-2.67,0],[3.5,-4.16,0],[2.69,-4.95,0]],.193,8,17)
  function whale(hall){
    const {x,h,z}=hall
    const p=front(put,x,h,z,hall.ends[0].run.angle)
    p(drum,m.edge,0,10.11,0,.33,15.02,.33,ivory,0,quarter)
    for(const s of sides){
      p(drum,metal,0,12.55,5.4*s,.156,5.01,.156,bronze)
      for(let i=0;i<5;i++)p(kit.link,metal,0,10.76+i*.93,5.4*s,.94,.866,1,brass,i%2?0:quarter)
    }
    for(let i=-4;i<=4;i++){
      const a=1.8*i,k=1.1-.026*i*i
      for(const s of sides){
        p(rib,m.edge,0,10.13,a,k,k,k,ivory,s<0?PI:0)
        p(kit.ferrule,metal,s*3.81*k,10.13-2.91*k,a,.285,.461,.285,brass)
        p(kit.wineDrop,m.glow,s*2.69*k,9.32-4.95*k,a,.224,.781,.224,glint)
      }
      p(kit.ferrule,m.edge,0,10.11,a,.61,1.04,.61,silver,0,quarter)
      p(kit.grilleSpike,m.edge,0,8.38,a,1.92,2.97,1.86,ivory)
      p(kit.garnet,m.glow,0,8.16,a,.266,.539,.266,glint)
    }
  }
  function sampler({x,z,h}){
    const p=front(put,x,h,z)
    p(drum,metal,0,11.7,0,.171,6.86,.171,bronze)
    p(kit.carafe,m.ruby,0,5.165,0,.107,.105,.107,blood)
    p(kit.wineDrop,m.glow,0,4.152,0,.382,1.063,.382,garnet)
    for(const y of [5.32,7.09,7.76,9.46,10.31,11.75,13.19]){
      const r=y>9?.65:y<6?.48:1.707
      p(kit.ferrule,metal,0,y,0,r,.187,r,gold)
    }
    for(let i=0;i<8;i++){
      const a=i*PI/4,s=sin(a),c=cos(a)
      p(kit.carafeRib,metal,0,5.165,0,.108,.105,.108,gold,a)
      p(kit.volute,metal,s*.381,6.18,c*.381,3.31,3.31,.42,brass,a-quarter)
      p(kit.garnet,m.glow,s*2.36,6.783,c*2.36,.151,.471,.198,amber,a)
    }
  }
  function hoist({x,h,z}){
    // Twin slings under the oak staves, above the return from the royal cache.
    const emit=front(put,x,h,z,.61)
    const p=(g,mat,a,b,c,w,d,l,tint,range,r,rx,rz)=>emit(g,mat,a,b,c,w,d,l,tint,r,rx,rz,range)
    cask(p,0,6.46,1.94,true,true)
    for(const s of sides){
      p(kit.dialRim,metal,0,6.46,s*1.23,1.97,1.97,2.51,brass)
      for(const t of sides){
        p(kit.slab,metal,1.93*t,8.25,s*1.23,.14,3.71,.452,brass)
        p(kit.ferrule,metal,1.93*t,9.931,s*1.23,.27,.416,.27,gold)
      }
      p(kit.slab,m.plain,0,10.15,s*1.23,4.764,.414,.58,ebony)
      p(drum,metal,0,12.41,s*1.23,.188,5.67,.188,bronze)
    }
  }
  function frozenEaves(hall){
    for(const e of hall.edges)if(!e.door){
      const p=front(put,e.x,hall.h,e.z,e.angle+PI),roof=hall.id===77?11.38:10.48
      p(cube,m.edge,0,roof-.08,.84,e.length-.1,.34,1.78,silver)
      const n=Math.floor(e.length/1.48)-1
      for(let i=-n;i<=n;i++){
        const w=.25+.127*cos(5.661*i),h=3.28+sin(i*3.63)+1.23*cos(i*1.22)
        p(crystal,metal,.713*i,roof-.12,1.13+.221*sin(i),w,h,w,ice,.38*i,PI)
        p(crystal,m.glow,.713*i,roof-.12,1.13+.221*sin(i),w*.27,h+.135,w*.27,glint,.38*i,PI)
      }
    }
  }

  // Numbered chambers only. Never crowd the turn landings or viewing shafts.
  // Front-load the distinctive fittings for each room; a very short wall
  // may lose a small secondary piece if a gate takes most of its chord.
  const stock={
    0:[mantle,wax,wax],1:[banquet,banquet,banquet,banquet,chalice,chalice,cabinet,rack,cabinet,rack],
    2:[banquet,banquet,banquet,mantle],4:[mantle,mantle,mantle,mantle,wax,wax,chalice],
    5:[banquet,mantle],8:[filter],10:[rack,banquet,banquet],11:[chalice,chalice],
    12:[brazier,pipe,pipe,tun],13:[pipe,pipe,filter,filter,pipe,pipe],14:[pipe,filter,filter,tun],
    15:[pipe,pipe,filter],16:[banquet],18:[wax,wax],19:[tun],

    20:[wax,wax,wax,wax],21:[press,press,wax,wax,wax],22:[wax,press,wax,press,wax,wax],
    23:[press,tun],24:[tun,rack,tun,rack],25:[brazier,brazier,rack,rack,tun],26:[tun],
    28:[banquet],29:[press,rack],31:[press,press,tun],32:[tun],33:[rack,rack,tun,press],
    34:[tun],35:[tun,tun,rack],36:[tun],37:[wax,mantle,wax],38:[brazier,cabinet,wax],
    39:[rack,rack,cabinet,rack,rack,cabinet,press],40:[cabinet,mantle],41:[banquet,banquet],
    42:[crest,cabinet,cabinet,chalice,chalice,cabinet,cabinet,cabinet,cabinet,banquet],
    43:[cabinet,cabinet],44:[cabinet,frost],45:[cabinet,press],46:[banquet,mantle],
    47:[cabinet,cabinet],49:[mantle],

    50:[filter,rack,filter],51:[tun,tun,filter,pipe,filter,chalice],52:[pipe,pipe],
    53:[filter],54:[filter],55:[tun,filter,filter],56:[brazier,brazier,alembic],
    57:[alembic,alembic,brazier,brazier],58:[pipe,pipe,filter],60:[alembic],
    61:[alembic,alembic,alembic,alembic,pipe,pipe,tun],62:[alembic,brazier],
    63:[pipe,pipe],64:[pipe,pipe],65:[pipe,pipe,pipe,filter],66:[filter,filter,pipe,pipe,filter,filter,filter,filter],
    67:[filter,filter,pipe],68:[filter],69:[pipe,alembic],70:[frost],71:[pipe],
    72:[pipe,pipe,pipe,pipe,filter,filter],73:[filter],75:[frost,frost],76:[frost],
    77:[frost,frost,frost,frost,frost,frost,frost],78:[frost,pipe],79:[frost,frost,pipe],
    80:[frost,frost],81:[tun,filter],82:[filter,pipe],83:[rack,tun],84:[filter],
    85:[pipe],86:[frost],87:[filter],88:[filter],89:[tun],90:[rack,tun],
    91:[rack,rack,rack,rack,tun,tun,rack,rack],92:[tun,rack],93:[brazier],
    94:[tun,tun,rack,rack,press,press],95:[rack],97:[chalice],98:[press],99:[tun],100:[pipe]
  }
  const special={'休息':brazier,'宝箱':coffer,'祭坛':chalice}
  for(const hall of layout.vintage.halls){
    const {id,open,type}=hall
    if(id<0||open==='sky')continue
    const items=stock[id]||[]
    install(hall,special[type]?[special[type],...items]:items)
    if(id===1)sampler(hall)
    if(id===14)whale(hall)
    if(id===94)hoist(hall)
    if(id===77||id===80)frozenEaves(hall)
  }
}
