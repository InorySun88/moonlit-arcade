import {tableaux} from './ballroom-tableaux.js'
import {Color} from './vendor/three.js'
import {PI,tau,sin,cos,grid,join,rings,tube,V} from './geometry.js'
import {front} from './outer-gate.js'

const brass=0xeeb365,gilt=0xffdf95,pearl=0xfce9db,silver=0xc9e1fb,iron=0x272739
const ebony=0x402032,mahogany=0x813e39,velvet=0xaa1140,ink=0x171526
const rose=new Color(3.26,.224,.75),ice=new Color(.45,1.1,2.27)
const sides=[-1,1],q=PI/2

export function furnish(parts){
  const {layout,put,kit,m,cube,drum,disc,plane,ring,roses,lanterns,flame}=parts
  const gold=m.bronze,wood=m.plain
  const arm=tube([[0,0,0],[.6,.52,0],[1.12,.4,0],[1.44,.68,0],[1.41,1.13,0]],.067,5)
  // The same cut-crystal drops hang from the dressing tables and the royal box.
  function pendant(p,x,y,z,r=1){
    p(drum,gold,x,y+.51*r,z,.186*r,.128*r,.186*r,brass)
    p(kit.garnet,m.glow,x,y-.47*r,z,.23*r,.94*r,.28*r,rose)
    p(kit.star,gold,x,y-.35*r,z+.12*r,.121*r,.269*r,.29*r,gilt)
  }
  function lamp(p){
    p(kit.abacus,gold,0,.59,0,.83,.59,.83,brass,0,PI)
    p(kit.clusteredPier,gold,0,.56,0,.18,4.97,.18,brass)
    p(kit.pinnacle,gold,0,5.49,0,.34,1.13,.34,gilt)
    for(let j=0;j<5;j++){
      const a=j*tau/5,x=cos(a)*1.41,z=-sin(a)*1.41
      p(arm,gold,0,3.36,0,1,1,1,brass,a)
      p(kit.garnet,m.glow,x,4.45,z,.28,.96,.26,rose,a)
      pendant(p,x*.8,3.23,z*.8,.92)
    }
    p.light(4.75)
  }
  function table(p){
    for(const s of sides)for(const t of sides){
      p(kit.clusteredPier,wood,s*1.61,0,t*.73,.137,1.07,.137,ebony)
      p(drum,gold,s*1.61,.116,t*.73,.161,.182,.161,brass)
    }
    p(kit.plinth,wood,0,.947,0,1.91,.21,.954,mahogany)
    p(kit.plinth,gold,0,1.087,0,1.923,.046,.967,brass)
  }
  const goblet=rings([[0,.18],[.05,.17],[.09,.056],[.32,.049],[.38,.163],[.63,.205],[.67,.18]],10,11)
  function banquet(p){
    table(p)
    p(cube,wood,0,1.17,0,3.88,.041,1.94,velvet)
    for(const s of sides){
      p(cube,gold,0,1.195,s*.84,3.88,.014,.043,gilt)
      p(cube,wood,s*1.924,.833,0,.04,.72,1.94,velvet)
      p(cube,gold,s*1.926,.53,0,.053,.063,1.94,brass)
      p(drum,gold,s*.84,1.23,s*.35,.423,.078,.423,gilt)
      p(disc,wood,s*.84,1.278,s*.35,.372,.372,1,pearl,0,-q)
      p(goblet,gold,s*1.37,1.194,-s*.382,1,1,1,gilt)
      p(disc,wood,s*1.37,1.846,-s*.382,.179,.179,1,velvet,0,-q)
    }
    p(kit.urn,gold,0,1.19,0,1.28,1.49,1.28,brass)
    for(let k=0;k<7;k++){
      const a=k*tau/7
      p(kit.garnet,m.glow,.103*sin(a),1.972,.103*cos(a),.145,.74,.194,rose,a,.65)
    }
    p.light(2.43)
  }
  function mirror(p){
    table(p)
    p(drum,gold,0,2.95,-.34,1,.167,1.72,brass,0,q)
    for(const s of sides){
      p(disc,wood,0,2.95,-.34+s*.092,.977,1.67,1,silver)
      p(kit.dialRim,gold,0,2.95,-.34+s*.12,1.07,1.81,1.74,gilt)
      p(kit.clusteredPier,gold,s*1.17,1.15,-.34,.092,2.39,.104,brass)
      p(drum,gold,s*1.11,2.95,-.34,.102,.401,.102,gilt,0,0,q)
      p(s<0?kit.leftPinion:kit.pinion,gold,s*.15,4.386,-.38,.833,1.112,.56,gilt)
      p(kit.urn,gold,s*1.54,1.16,.194,1,1.14,1,brass)
      p(kit.garnet,m.glow,s*1.54,1.798,.194,.136,.346,.14,rose)
      for(let k=1;k<6;k++){
        const a=k*PI/6
        p(kit.star,m.glow,s*1.05*sin(a),2.95+1.76*cos(a),-.116,.115,.154,.217,ice)
      }
    }
    p(kit.crownMark,gold,0,4.514,-.139,.46,.688,.134,brass)
    pendant(p,0,4.52,-.01,.7)
    p.light(2.1)
  }
  // One open eye cut out of each half. Both halves meet over the nose.
  const domino=join(sides.map(s=>grid(28,5,(u,v)=>{
    const a=tau*u,x=.828+(.41+.418*v)*cos(a)
    return [x*s,.18*x*x+(.19+.55*v)*sin(a),.414-.19*x*x+.076*sin(v*PI)]
  },true,s<0)))
  function mask(p){
    p(kit.plinth,wood,0,0,0,1.54,.266,.894,ebony)
    p(kit.clusteredPier,gold,0,.265,-.132,.176,4.81,.185,brass)
    p(drum,gold,0,3.172,.12,.104,.69,.104,gilt,0,q)
    for(const s of sides){
      for(let j=0;j<3;j++)
        p(s>0?kit.pinion:kit.leftPinion,gold,s*(.55+j*.314),4.064,-.262,.735,2.52-.55*j,.664,j===1?gilt:brass)
      pendant(p,s*1.277,2.57,.062,.99)
    }
    p(domino,wood,0,3.362,0,1,1,1,pearl)
    p(kit.crownMark,gold,0,3.674,.352,.496,.972,.312,brass)
    p(kit.garnet,m.glow,0,3.123,.477,.168,.612,.31,rose)
    p.light(3.42)
  }
  // Pleats narrow towards a corseted waist, then widen to the shoulders.
  const dress=rings([[0,.945,.75],[.31,.86,.656],[1.43,.354,.279],[1.79,.24,.23],[2.19,.416,.31],[2.39,.486,.25],[2.46,.154,.13]],28,15,
    (a,y,w,d)=>{const r=1+.083*cos(10*a)*Math.max(0,1-y*.53);return [w*r*sin(a),y,d*r*cos(a)]})
  function costume(p,id){
    p(kit.plinth,wood,0,0,0,2,.213,1.11,ebony)
    for(const s of sides){
      p(drum,gold,s,.53,0,.076,.65,.076,brass)
      p(dress,wood,s,.61,0,.951,1.22,1,s>0?velvet:id===6?silver:pearl)
      p(drum,gold,s,2.773,0,.267,.104,.27,brass)
      p(drum,gold,s,3.62,0,.16,.26,.15,gilt)
      p(kit.star,gold,s,3.14,.298,.193,.329,.347,gilt)
      p(kit.dialRim,gold,s,.646,0,.986,.811,.72,brass,0,q)
      for(const t of sides)p(kit.garnet,m.glow,s+.393*t,3.433,0,.107,.136,.189,rose)
    }
  }
  const curtain=grid(18,8,(u,v)=>[(u-.5)*(1.48-.876*sin(v*PI)),v,.135*cos(u*PI*11)+.174*sin(v*PI)])
  function scenery(p,id){
    p(kit.plinth,wood,0,0,0,2.2,.247,.781,ebony)
    p(cube,wood,0,2.792,-.23,4.11,5.11,.201,ebony)
    p(plane,m.artworks[(id+p.panel)%4],0,2.762,-.117,3.56,4.86,1,pearl)
    if(!p.wall){
      p(plane,m.artworks[(id+p.panel+2)%4],0,2.762,-.342,3.56,4.86,1,pearl,PI)
      for(const s of sides){
        p(cube,gold,s*1.803,2.762,-.356,.081,4.95,.062,gilt)
        p(cube,gold,0,2.762+s*2.44,-.356,3.662,.08,.062,brass)
      }
    }
    for(const s of sides){
      p(kit.clusteredPier,gold,s*1.971,.232,0,.17,5.32,.217,brass)
      p(curtain,m.cloth,s*1.61,.02,.29,.85,5.37,1,pearl)
      p(kit.binding,gold,s*1.61,2.46,.31,.373,.193,.356,gilt)
    }
    p(kit.plinth,gold,0,5.33,0,2.28,.254,.61,brass)
    p(kit.crownMark,gold,0,5.51,0,1.21,1.42,.143,gilt)
    pendant(p,0,5.467,.76)
  }
  function bench(p){
    for(const s of sides){
      p(kit.plinth,wood,s*1.628,0,0,.14,.986,.76,ebony)
      p(kit.plinth,gold,s*1.628,.98,0,.17,.079,.784,brass)
    }
    p(kit.plinth,wood,0,.301,0,1.609,.157,.686,ebony)
    p(kit.plinth,wood,0,.455,0,1.54,.221,.658,velvet)
    p(kit.plinth,wood,0,.454,-.581,1.625,1.02,.112,ebony)
    p(kit.plinth,gold,0,1.456,-.581,1.633,.069,.123,brass)
  }
  function throne(p){
    p(kit.plinth,gold,0,0,0,2.137,.214,1.83,brass)
    p(kit.plinth,wood,0,.214,0,1.65,.812,1.49,ebony)
    p(kit.plinth,wood,0,1.024,.16,1.32,.297,1.31,velvet)
    p(kit.ogive,wood,0,.62,-.943,1.57,6.45,.504,velvet)
    p(kit.archivolt,gold,0,.62,-.821,1.57,6.45,.703,brass)
    p(kit.tracery,gold,0,1.91,-.797,1.46,4.89,.161,gilt)
    for(const s of sides){
      p(kit.clusteredPier,gold,s*1.531,.214,-1.211,.217,6.66,.231,brass)
      p(kit.pinnacle,gold,s*1.531,6.86,-1.211,.342,1.37,.342,gilt)
      p(kit.plinth,wood,s*1.501,1.022,.04,.192,.822,1.334,ebony)
      p(kit.plinth,gold,s*1.501,1.839,.04,.204,.107,1.335,gilt)
      p(kit.garnet,m.glow,s*1.501,1.929,1.176,.153,.566,.227,rose)
      p(s<0?kit.leftPinion:kit.pinion,gold,s*.221,6.773,-1.193,1.392,2.736,.864,gilt)
    }
    p(kit.giltRib,gold,0,.62,-1.47,1.57,6.45,.12,brass,PI)
    p(kit.crownMark,gold,0,3.19,-1.48,1.03,1.55,.167,gilt,PI)
    p(kit.crownMark,gold,0,6.542,-.432,.954,1.445,.238,brass)
    pendant(p,0,6.128,-.281,1.63)
    p.light(4.63)
  }
  function score(p){
    p(kit.plinth,wood,0,0,0,.68,.157,.61,ebony)
    p(kit.clusteredPier,gold,0,.15,0,.092,1.6,.092,brass)
    p(cube,wood,0,1.77,0,1.93,1.34,.126,ebony,0,-.36)
    p(cube,gold,0,1.166,.252,1.992,.08,.347,brass,0,-.36)
    for(const s of sides){
      p(cube,wood,s*.438,1.813,.081,.849,1.115,.077,pearl,0,-.36)
      for(let k=-3;k<=3;k++){
        const x=s*.438,y=1.86+k*.121,z=.127-k*.046
        p(cube,wood,x,y,z,.682,.014,.017,ink)
        p(cube,wood,x+.221*cos(k*5+s),y,z+.01,.069,.064,.019,ink)
      }
    }
    p(kit.star,gold,0,2.393,-.145,.25,.28,.36,gilt)
  }
  function organ(p,id){
    table(p)
    p(kit.plinth,wood,0,1.156,-.412,1.897,.682,.51,ebony)
    for(let j=-5;j<=5;j++){
      const x=j*.321,h=id===98&&Math.abs(j)%3===1?1.23+.11*j:2.52+2.18*(1+cos(.946*j))*.5
      p(drum,gold,x,1.836+h/2,-.476,.146,h,.146,id===105?0x779fd8:silver)
      p(drum,gold,x,1.836+h,-.476,.161,.114,.161,brass)
      p(cube,wood,x,2.37,-.339,.161,.194,.061,ink)
      p(cube,gold,x,2.252,-.325,.187,.044,.07,brass)
    }
    for(let k=0;k<21;k++){
      const x=(k-10)*.161
      p(cube,wood,x,1.218,.497,.153,.13,.804,pearl)
      if(k%7!==2&&k%7!==6)p(cube,wood,x+.08,1.32,.364,.073,.166,.503,ink)
    }
    for(const s of sides){
      p(kit.clusteredPier,wood,s*1.836,1.16,-.426,.132,5.618,.273,mahogany)
      p(kit.pinnacle,gold,s*1.836,6.741,-.426,.21,1.076,.263,gilt)
      pendant(p,s*1.836,4.943,-.11)
    }
    p.light(5.01)
  }
  const coil=tube([[0,.98,0],[.39,.72,0],[.68,.91,0],[.745,2.57,0],[.335,2.81,0],[0,2.48,0],[0,1.194,0],[.286,1,0],[.419,1.384,0],[.418,3.68,0]],.102,6,24)
  function horn(p){
    p(kit.plinth,wood,0,0,0,1.79,.31,.985,ebony)
    p(kit.clusteredPier,gold,0,.307,0,.219,4.41,.219,brass)
    for(const s of sides){
      p(coil,gold,s*.566,.262,0,1,1,1,brass,s>0?0:PI)
      p(kit.trumpet,gold,s*.984,3.879,0,1.739,1.45,1.739,gilt)
      for(const y of [1.825,3.623])p(cube,gold,s*.658,y,0,1.388,.097,.217,gilt)
    }
    p(kit.garnet,m.glow,0,4.663,0,.221,1.27,.246,ice)
  }
  const cello=rings([[0,.08],[.12,.558],[.679,.7],[1,.502],[1.32,.272],[1.628,.484],[2.083,.493],[2.307,.151]],16,15)
  function strings(p,id,inCase=false){
    if(inCase){
      const emit=p
      p=(g,m,u,v,z,...rest)=>emit(g,m,u,v+.354,z+.142,...rest)
    }else p(kit.plinth,wood,0,0,0,1.927,.216,.8,ebony)
    for(const s of sides){
      const x=s*.924
      p(drum,gold,x,.476,0,.046,.58,.046,brass)
      p(cello,wood,x,.711,0,1,1,.37,s>0?mahogany:velvet)
      p(cube,wood,x,3.146,.177,.204,2.386,.161,ebony)
      p(cube,gold,x,1.603,.303,.482,.089,.145,brass)
      p(kit.volute,gold,x-.183,4.079,.23,.532,.651,.16,brass)
      for(let k=-1;k<=1;k++)p(cube,gold,x+.059*k,2.704,.302,.017,3.071,.023,gilt,0,-.044)
      for(const t of sides){
        p(cube,wood,x+.361*t,1.91,.139,.049,.517,.063,ink,0,0,-.21*t)
        p(cube,gold,x+.174*t,4.021+.155*t,.191,.187,.072,.11,brass)
      }
    }
  }
  // The two drums share a brake shaft. The hauling cables return over a high roller.
  function winch(p){
    p(kit.plinth,wood,0,0,0,2.249,.312,1.672,ebony)
    for(const s of sides){
      p(kit.clusteredPier,wood,s*1.741,.3,0,.318,7.47,.343,mahogany)
      for(const y of [.412,2.2,6.966,7.47])p(kit.plinth,gold,s*1.741,y,0,.366,.223,.386,brass)
      p(kit.ratchet,gold,s*1.219,2.143,0,3.771,3.771,2.16,brass,q)
      p(kit.dialRim,gold,s*2.078,2.143,0,1.361,1.361,1.721,brass,q)
      for(let j=0;j<3;j++)p(cube,gold,s*2.078,2.143,0,.105,2.712,.118,gilt,q,0,j*PI/3)
      for(const t of sides)p(cube,wood,s*.846,4.784,t*.761,.108,5.191,.105,pearl)
      p(kit.garnet,m.glow,s*1.741,5.715,.372,.145,.614,.151,rose)
    }
    for(const y of [2.143,7.359]){
      p(drum,gold,0,y,0,.186,4.481,.186,iron,0,0,q)
      p(drum,gold,0,y,0,.732,2.107,.732,brass,0,0,q)
    }
    for(let k=-5;k<=5;k++)p(drum,wood,.18*k,2.143,0,.794,.137,.794,pearl,0,0,q)
    p.light(5.264)
  }
  function spindle(p){
    p(kit.plinth,wood,0,0,0,2.217,.366,2.217,iron)
    p(kit.clusteredPier,gold,0,.363,0,.784,8.817,.784,brass)
    for(const y of [.639,5.478,8.749]){
      p(kit.ratchet,m.turn,0,y,0,5.037,5.037,3.86,brass,0,-q)
      p(drum,gold,0,y,0,1.048,.781,1.048,iron)
    }
    for(let j=0;j<6;j++){
      const a=j*tau/6
      p(cube,m.glow,.835*sin(a),3.114,.835*cos(a),.142,4.316,.116,ice,a)
    }
    p.light(3.13)
  }
  // The pendant hangs over a clear bay. Only the rosette reaches the ceiling.
  function chandelier(zone,height,bay=0){
    const t=zone.cells.find(t=>!t.step&&t.i===zone.i+bay&&t.j===zone.j+2)
    if(!t)return
    const y=Math.max(8.25,height*.49),emit=front(put,t.x,t.h+y,t.z)
    const p=(g,mat,u,v,k,w,h,d,c,r,rx,rz)=>emit(g,mat,u,v,k,w,h,d,c,r,rx,rz,53)
    p(kit.clusteredPier,gold,0,0,0,.118,height-y,.118,brass)
    p(kit.abacus,gold,0,height-y-.63,0,1.12,.69,1.12,brass)
    p(kit.dialRim,gold,0,.914,0,2.861,2.861,2.26,brass,0,q)
    for(let i=0;i<8;i++){
      const a=i*tau/8,x=cos(a)*2.82,z=-sin(a)*2.82
      p(arm,gold,0,0,0,2,1.73,2,gilt,a)
      p(kit.garnet,m.glow,x,1.88,z,.266,1.204,.34,rose,a)
      pendant(p,x*.91,.26,z*.91,i%2?1.11:1.53)
    }
    pendant(p,0,-1.7,0,3.55)
    lanterns.push(V(t.x,t.h+y-2,t.z))
  }
  const models={mask,mirror,scenery,costume,bench,strings,lamp,horn,throne,score,winch,spindle,organ,banquet,
    ...tableaux(parts,{table,pendant,curtain,dress,strings})}
  // A support must stay visible as long as the object carried by it. The
  // shared small drum is culled at 19 m, so use a six-sided rod for shafts.
  const shaft=rings([[-.5,1],[.5,1]],6,1)
  const amber=new Color(4.8,2.12,.54)
  const trim=grid(56,1,(u,v)=>[(1-.016*v)*sin(tau*u),(1-.016*v)*cos(tau*u),0])
  const petal=grid(8,3,(u,v)=>{
    const r=.19+v*(.73+.073*sin(u*PI)),a=(u-.5)*.69
    return [r*sin(a),r*cos(a),0]
  })
  // The inlay follows the room's emblem. Keep its surface below the follow
  // camera's 20 mm sill and just above the runner's twin strips of brass.
  const cup=grid(1,10,(u,v)=>[(u-.5)*1.82*(.224+.776*v**.56),v*1.32-.57,0])
  const spear=grid(2,2,(u,v)=>[(2*u-1)*sin(v*PI),v,0])
  // Fit the border between the carpet and the nearest display. At edge
  // landings only the roundel itself fits. The well and bridge have their own inlay.
  function border(zone,inlay,tone,edging){
    const {id,motif}=zone
    if([18,28,39,51,53,56,68,74,75,84,91,95,96,105,106].includes(id))return
    const R=[5,32,61,72,82,83].includes(id)?6.66:8.84
    const L=R-3.79
    const goldwork=(g,a,f,w,d,u=0,c=edging)=>inlay(g,gold,.0146,w,d,c,a,f,u)
    const band=(g,a,f,w,d,u=0,c=tone)=>inlay(g,wood,.0082,w,d,c,a,f,u)
    for(const r of [R-.41,R])goldwork(trim,0,0,r,r)
    if(motif==='wheel'||motif==='clock'||motif==='drop'){
      const n=motif==='wheel'?24:12
      for(let i=0;i<n;i++){
        const a=i*tau/n
        const long=i%(n/4)===0
        band(plane,a,R-.276,motif==='wheel'?.91:.424,long?1.89:1.071)
        goldwork(plane,a,R-.808,long?.238:.113,long?2.32:1.17)
        if(n===12)goldwork(spear,a,-3.62,.39,L-1.11,0,i%2?brass:silver)
      }
      if(id===73||id===92)for(const a of [.76,-1.462])goldwork(spear,a,-3.32,.285,a>0?2.38:4.17)
    }else if(motif==='score'||motif==='string'||motif==='pipe'||motif==='lyre'){
      if(motif==='pipe'||id===94){
        // Ivory keys around the pedal compass. Broken reeds leave silent keys.
        for(let i=0;i<35;i++){
          const a=i*tau/35
          if(id===98&&i%5===2)continue
          band(plane,a,R-1.42,1.02,1.934,0,pearl)
          if(![2,6].includes(i%7))inlay(plane,wood,.0128,.368,1.06,ink,a+PI/35,R-1.876)
        }
      }else{
        for(let n=0;n<5;n++)for(const s of sides){
          const f=s*(4.77+n*.69),d=2*Math.sqrt((R-.5)**2-f*f)
          goldwork(plane,id===24?q:0,f,d,.095)
          if((n+s)%3===0)goldwork(disc,id===24?q:0,f,.55,.36,s*d*.264)
        }
        for(const s of sides)goldwork(kit.star,id===24?q:0,0,.79,1.17,s*5.88)
      }
    }else if(['orbit','moon','star','mirror'].includes(motif)){
      const n=motif==='star'?8:4
      for(let j=0;j<n;j++){
        const a=j*PI/n
        goldwork(trim,a,0,R-.569,motif==='mirror'?4.113:2.13)
        for(const s of sides)goldwork(spear,a+(s<0?PI:0),-3.39,.49,L-.255,0,j%2?brass:edging)
      }
    }else if(motif==='rose'||motif==='fan'||motif==='wing'){
      const n=motif==='rose'?12:8
      for(let j=0;j<n;j++){
        const a=j*tau/n
        band(petal,a,-2.813,1.794,L+1,0,j%2?0x711331:tone)
        goldwork(spear,a,-3.66,.134,L-.538)
        goldwork(kit.star,a+PI/n,R-1.272,.342,.646)
      }
    }else{
      for(let j=0;j<8;j++){
        const a=j*PI/4
        band(spear,a,-3.697,1.68,L-.375)
        goldwork(spear,a,-3.927,.893,L-1.313,0,j%2?brass:edging)
        goldwork(kit.star,a+PI/8,R-1.149,.356,.522)
      }
    }
  }
  function parquet(zone){
    const {x,h,z,id,kind,motif}=zone
    if(id===3)return // The turntable already has a moving marquetry floor.
    const r=[39,74,75,105].includes(id)?2.65:3.46
    const night=kind==='sky'||[67,73,75,102,4,7,99].includes(id)
    const tone=night?0x395482:kind==='rig'?0x414d66:kind==='music'?0x553a82:
      kind==='back'?0x61376b:kind==='crown'?0x432754:kind==='silk'?0xb21f47:0x972d50
    const edging=night?silver:gilt
    const inlay=(g,mat,y,w,d,c,a=0,f=0,u=0)=>
      put(g,mat,x+f*sin(a)+u*cos(a),h+y,z+f*cos(a)-u*sin(a),w,d,.001,c,a,-q,0,42)
    const fillet=(shape,w,d,a=0,f=0,u=0,c=edging)=>inlay(shape,gold,.0188,w,d,c,a,f,u)
    const line=(w,d,a,f,u,c)=>fillet(plane,w,d,a,f,u,c)
    const clock=motif==='clock',rose=motif==='rose',sky=motif==='orbit'||motif==='star'
    const points=clock||sky?12:motif==='wing'?6:8
    if(id===74||id===75){
      // Align the paired compasses with the arch rhythm, clear of bench rugs.
      for(let i=-7;i<=8;i+=3)if(i!==zone.i){
        const u=(i-zone.i)*7.6
        inlay(disc,wood,.007,2.38,2.38,night?0x273958:0x64203c,0,0,u)
        for(const r of [1.91,2.354])fillet(trim,r,r,0,0,u)
        for(let j=0;j<4;j++){
          const a=j*PI/4
          inlay(kit.star,gold,.009+j*.002,.592,j%2?1.84:2.195,j%2?brass:edging,a,u*sin(a),u*cos(a))
        }
        fillet(disc,.53,.53,0,0,u,gilt)
        inlay(disc,wood,.0196,.379,.379,velvet,0,0,u)
      }
    }
    if(id===42||id===43){
      // The north/south medallions trace the mirrors, lost hours and fallen petals.
      for(const s of sides){
        const f=s*22.8
        for(const d of sides){
          inlay(plane,wood,.0038,1.52,19.14,tone,0,s*18.74,d*7.6)
          for(const x of sides)inlay(plane,gold,.0081,.093,19.19,brass,0,s*18.74,d*7.6+x*.753)
        }
        inlay(disc,wood,.006,5.65,5.65,id===42?0x384579:0x561d3f,0,f)
        for(const r of [4.39,5.37,5.66])fillet(trim,r,r,0,f)
        for(let i=0;i<12;i++){
          const a=i*PI/6
          fillet(kit.star,.226,.623,a,4.85+f*cos(a),-f*sin(a))
          if(id===43&&s>0)inlay(petal,wood,.011+i*.0005,2.24,3.88,i%2?pearl:0xe687aa,a,f*cos(a),-f*sin(a))
        }
        if(id===42){
          for(const t of sides)fillet(trim,3.7,1.45,t*.637,f*cos(.637),-t*f*sin(.637))
          fillet(kit.star,.965,2.791,0,f,0,silver)
        }else if(s<0){
          for(const t of sides){
            line(4.892,.223,0,f+t*2.83,0)
            line(.154,6.94,t*.617,f*cos(.617),-t*f*sin(.617))
            line(.119,5.64,0,f,t*2.27)
          }
        }else fillet(disc,.81,.81,0,f)
      }
    }
    if(id>=40&&id<=43){
      // The metalwork extends past the combat circle to the four corner seats.
      const radius=id===40?14.58:11.26
      const n=id===41?6:id===42?12:8
      for(const r of [radius-.55,radius])inlay(trim,gold,.0066,r,r,brass)
      for(let j=0;j<n;j++){
        const a=j*tau/n
        inlay(petal,wood,.0044,id===40?4.82:3.4,radius-3,j%2?tone:0x572341,a,-2.89)
        inlay(trim,gold,.0073,1.761,radius*.29,edging,a,-radius*.662)
        inlay(kit.star,gold,.0077,.39,1.064,j%2?brass:edging,a,radius-.264)
        if(id===41)inlay(plane,gold,.0071,radius*1.73,.09,gilt,a,-radius*.5)
      }
    }
    border(zone,inlay,tone,edging)
    inlay(disc,wood,.016,r,r,rose?0x81223e:tone)
    for(const d of [.418,.883,.987])fillet(trim,r*d,r*d)
    for(let j=0;j<points;j++){
      const a=tau*j/points,b=a+PI/points
      if(rose)inlay(petal,wood,.017,r*.907,r*.88,j%2?0xbf2d55:0xe65064,a)
      else if(motif==='wing'||motif==='fan'){
        inlay(petal,wood,.017,r*.562,r*.86,j%2?0xa13962:tone,a)
        fillet(kit.moonLeaf,.39,.914,b,r*.79,-.23)
      }
      if(clock)line(.097,j%3?.441:1.12,a,r*.702,0)
      else fillet(kit.star,j%2?.119:.238,j%2?.385:.768,a,r*.663)
      fillet(kit.star,.097,.128,b,r*.935)
    }
    if(clock||motif==='wheel'){
      fillet(kit.ratchet,2.77,2.77)
      for(const a of [id*PI/6,-.58])line(.082,1.66,a,.797,0,pearl)
    }else if(motif==='mask'){
      fillet(domino,.78,.79)
      fillet(kit.crownMark,.38,.46,0,-.26)
    }else if(motif==='rose'||motif==='crown'){
      fillet(kit.crownMark,1.053,1.47,0,.73)
    }else if(motif==='cup'){
      fillet(cup,1,1)
      fillet(trim,.344,.333,0,-.18,.899)
      line(1.761,.095,0,.788,0)
    }else if(motif==='book'){
      for(const s of sides){
        line(.813,1.42,s*.123,0,s*.517)
        for(let j=-2;j<=2;j++)inlay(plane,wood,.0196,.567,.041,ink,s*.123,j*.229,s*.517)
      }
    }else if(motif==='mirror'||motif==='orbit'){
      for(const s of sides)fillet(trim,1.256,.578,s*(sky?.572:0),sky?0:s*.36)
      fillet(kit.star,.366,.835)
    }else if(motif==='wing'||motif==='fan'){
      for(const s of sides)fillet(s>0?kit.pinion:kit.leftPinion,.883,1.468,s*.26,.638,s*.193)
      fillet(kit.moon,.425,.42,0,.417)
    }else if(motif==='drop'||motif==='diamond'){
      for(const s of sides){
        line(.096,1.49,q*.5,0,s*.728)
        line(.096,1.49,-q*.5,0,s*.728)
      }
      fillet(kit.star,.398,.777)
    }else if(motif==='lyre'||motif==='pipe'||motif==='string'){
      for(let j=-3;j<=3;j++)line(j%3?.087:.138,1.848-.248*Math.abs(j),0,0,j*.269)
      if(motif!=='pipe')for(const s of sides)line(1.841,.089,0,s*.628,0)
    }else if(motif==='score'){
      for(const s of sides){
        fillet(disc,.336,.202,.29,.64,s*.588-.238)
        line(.092,1.212,.29,.066,s*.588)
      }
      line(1.27,.189,.29,-.477,0)
    }else if(motif==='star')for(const s of [0,1])fillet(kit.star,s?.41:1.124,s?.41:1.124,s*.785)
    else fillet(kit.moon,1.117,1.117,.799)
  }
  const drape=grid(12,5,(u,v)=>[(u-.5)*(.69+2.84*(v-.35)**2),v,.141*cos(u*PI*8)+v*.09])
  const cords=join(sides.map(s=>tube([[0,0,0],[s*.61,-.67,.14],[s*1.63,-1.21,.427],[s*2.86,-.071,.467]],.047,5,11)))
  function alcove(p,zone,item){
    const {id,kind}=zone
    const rig=kind==='rig',sky=kind==='sky'||[67,73,102].includes(id)
    const c=id===75?0x223970:rig?0x42638d:kind==='music'?0x563b8a:kind==='loge'?0x8e1643:velvet
    const h=id===74?7.28:id===75?6.44:Math.min(8.58,Math.max(5.5,item.top+.73))
    if(!sky){
      p(cube,gold,0,h,-.517,5.927,.142,.764,brass)
      if(rig){
        p(kit.ratchet,gold,0,h-.211,-.718,1.81,1.81,1.533,brass)
        p(cube,wood,0,h-.578,-.774,5.81,.146,.173,mahogany)
      }else{
        if(id===74){
          p(kit.ogive,wood,0,.41,-.684,2.251,6.71,.08,0x431532)
          p(kit.giltRib,gold,0,.39,-.49,2.274,6.74,.087,gilt)
          for(const s of sides){
            p(curtain,wood,s*1.922,.36,-.49,1.07,6.88,.91,velvet)
            p(kit.binding,gold,s*1.922,3.49,-.392,.544,.224,.247,gilt)
          }
        }
        p(cords,gold,0,h,-.627,1,1,1,gilt)
        p(kit.crownMark,gold,0,h-.274,-.141,.459,.68,.163,gilt)
      }
    }
    for(const s of sides){
      const u=s*2.587
      if(!sky){
        if(rig){
          p(cube,wood,u,3,-.715,.188,6,.213,mahogany)
          for(const b of [.51,3.244,5.7])p(cube,gold,u,b,-.714,.261,.146,.253,gilt)
        }else if(id!==74){
          p(drape,wood,u,.36,-.677,.796,h-.369,1,c)
          p(kit.binding,gold,u,h*.36,-.566,.369,.186,.291,gilt)
          p(kit.garnet,m.glow,u,h*.36-.117,-.254,.108,.326,.151,rose)
        }
      }
      p(kit.abacus,gold,u,0,0,.283,.224,.282,brass)
      if(id===75){
        // The north fan replaces both candle cups with flower urns.
        p(kit.clusteredPier,gold,u,.19,0,.131,3.054,.131,brass)
        p(kit.abacus,gold,u,3.148,0,.374,.116,.374,gilt)
        p(kit.garnet,m.glow,u,2.587,.082,.179,.613,.148,ice)
        continue
      }
      p(kit.clusteredPier,gold,u,.19,0,.098,2.103,.098,brass)
      p(kit.lampBell,gold,u,2.189,0,.876,.966,.877,gilt)
      if(!sky&&!rig)p(kit.star,m.glow,u,2.191,.242,.156,.249,.079,amber)
      if(sky||rig)p(kit.garnet,m.glow,u,2.417,0,.174,.717,.164,sky?ice:amber)
      else for(const j of [-1,0,1]){
        const t=2.96-.19*Math.abs(j)
        p(drum,wood,u+j*.179,(2.442+t)/2,0,.059,t-2.442,.062,pearl)
        p(flame,m.flame,u+j*.179,t+.109,0,.058,.131,.062,amber)
      }
    }
    p.light(2.89)
  }
  for(const [id,ceiling,bay] of [[2,17],[21,18],[29,21],[33,21],[34,21],[40,20,-1],[40,20,2],[46,13]])chandelier(layout.zones.get(id),ceiling,bay)
  for(const zone of layout.zones.values()){
    parquet(zone)
    for(const item of zone.furniture){
      const {model,x,z,angle,wall}=item,y=zone.h
      const emit=front(put,x,y,z,angle)
      const reach=model==='throne'||zone.kind==='sky'?82:wall?60:48
      const p=(g,mat,u,v,b,w,h,d,c,r,rx,rz)=>{
        const rod=g===drum&&w<.16&&h>.24
        const range=Math.max(w,h,d)<.24&&model!=='gantry'?25:reach
        emit(rod?shaft:g,mat,u,v,b,w,h,d,c,r,rx,rz,range)
      }
      p.wall=wall
      p.east=x>=zone.x
      p.panel=(p.east?1:0)+(z>zone.z?2:0)
      let light=0
      p.light=h=>{light=h}
      if(wall)alcove(p,zone,item)
      else{
        const rig=zone.kind==='rig',sky=zone.kind==='sky'||[67,73,102].includes(zone.id)
        const tint=rig?0x263956:sky?0x314372:zone.kind==='music'?0x3c315a:0x722342
        if(['rack','organ','keyboard','cloche','banquet','gantry','workbench','cabinet','winch','kiln'].includes(model)){
          const a=2.55,b=Math.max(1.412,item.rz+.42)
          p(plane,wood,0,.016,0,a*2,b*2,1,tint,0,-q)
          for(const s of sides){
            p(plane,gold,0,.018,s*(b-.13),a*2-.131,.087,1,gilt,0,-q)
            p(plane,gold,s*(a-.13),.018,0,.087,b*2-.131,1,brass,0,-q)
          }
        }else{
          const r=model==='score'||model==='votive'||model==='lamp'?1.52:2.78
          const d=Math.max(.82*r,item.rz+.238)
          p(disc,wood,0,.016,0,r,d,1,tint,0,-q)
          p(trim,gold,0,.018,0,r-.09,d-.09,1,sky?silver:gilt,0,-q)
        }
      }
      models[model](p,zone.id)
      if(light)lanterns.push(V(x+sin(angle)*.83,y+light,z+cos(angle)*.83))
      if(model==='throne'||model==='banquet'||model==='mirror')roses(x,y,z,3.07,14)
    }
  }
}
