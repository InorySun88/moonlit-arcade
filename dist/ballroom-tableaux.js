import {Color,OctahedronGeometry,SphereGeometry} from './vendor/three.js'
import {PI,tau,sin,cos,grid,join,rings,tube} from './geometry.js'

const gilt=0xffd585,brass=0xc88242,silver=0xc9e1fb,pearl=0xffefd9,iron=0x37374c
const walnut=0x743832,ebony=0x391d28,velvet=0x9f123b,ink=0x191729,lapis=0x2e4875
const ruby=new Color(3.5,.149,.43),ice=new Color(.42,1.49,2.77),warm=new Color(4.8,2.18,.54)
const sides=[-1,1],q=PI/2

// Everything here is built in local metres, with the audience on +Z.
// Shallow displays also fit the 1.51 m recesses along the gallery walls.
export function tableaux({kit:k,m,cube,drum,ring,disc,plane,flame},{table,pendant,curtain,dress,strings}){
  const metal=m.bronze,wood=m.plain
  const bead=new SphereGeometry(1,10,7),crystal=new OctahedronGeometry()
  const vase=rings([[0,.46],[.18,.51],[.27,.24],[.96,.18],[1.15,.6],[1.76,.81],[1.94,.56],[2,.69]],14,15)
  const flower=join(Array.from({length:9},(_,i)=>grid(4,3,(u,v)=>{
    const r=.05+v*(.39+.5*sin(PI*u))*(i<6?1:.63),a=i*tau/(i<6?6:3)+(u-.5)*1.58+(i<6?0:.32)
    return [cos(a)*r,sin(a)*r,sin(v*PI)*.26+v*(i<6?.17:.58)]
  })))
  function rose(p,x,y,z,r,c=velvet,a=0){
    p(flower,wood,x,y,z,r,r,r,c,0,0,a)
    p(crystal,metal,x,y,z+r*.41,r*.16,r*.16,r*.17,gilt)
  }
  function candle(p,x,y,z,h=.49){
    p(drum,metal,x,y+.045,z,.141,.09,.141,brass)
    p(drum,wood,x,y+h/2,z,.075,h,.075,pearl)
    p(flame,m.flame,x,y+h+.119,z,.062,.158,.06,warm)
  }
  function pedestal(p,w,h,d){
    p(k.plinth,wood,0,0,0,w,.19,d,ebony)
    p(k.plinth,metal,0,.19,0,w-.043,.063,d-.036,gilt)
    p(k.plinth,wood,0,.253,0,w-.15,h-.38,d-.11,walnut)
    p(k.plinth,metal,0,h-.127,0,w,.127,d,brass)
    for(const s of sides)p(k.slab,metal,s*(w-.254),h*.51,d-.092,.086,h-.23,.077,gilt)
    p(k.star,metal,0,h*.5,d+.008,.18,Math.min(.29,h*.39),.18,gilt)
  }
  function votive(p,id){
    p(vase,metal,0,0,0,1,1,1,brass)
    for(let j=-2;j<=2;j++){
      const x=j*.46,h=2.98-.22*Math.abs(j)
      p(drum,metal,x/2,(1.89+h)/2,0,.063,Math.hypot(x,h-1.89),.063,gilt,0,0,-Math.atan2(x,h-1.89))
      p(k.lampBell,metal,x,h-.12,0,.58,.51,.58,gilt)
      candle(p,x,h,0,.45+.11*(j%2))
    }
    rose(p,0,1.53,.78,.48,id===55?pearl:velvet)
    p.light(3.39)
  }
  function bouquet(p,id){
    p(vase,metal,0,0,0,1.16,1.38,1.16,gilt)
    for(const y of [.31,1.57,2.63])p(ring,metal,0,y,0,y<1?.43:.783,y<1?.43:.783,1.82,brass,0,q)
    for(const s of sides){
      p(ring,metal,s*.84,1.97,0,.364,.423,1.54,gilt)
      p(k.pennon,wood,s*.41,1.42,.859,.159,1.28,.35,velvet,0,0,s*.16)
    }
    const white=[35,57,67,109].includes(id)
    for(let i=0;i<9;i++){
      const a=i*tau/9,x=1.19*sin(a),y=3.39+.84*cos(a)
      p(k.moonLeaf,metal,x*.68,3.21+.57*cos(a),-.21,.58,1.02,.073,brass,0,0,-a)
      rose(p,x,y,0,.78,(i%3===0)!==white?pearl:velvet,a)
    }
    rose(p,0,3.38,.37,1.05,white?0xda5179:0xc01237)
  }

  const fanLeaf=grid(32,4,(u,v)=>{
    const a=(u-.5)*2.59,r=.72+v*1.59
    return [sin(a)*r,cos(a)*r,.106*cos(32*PI*u)]
  })
  function fan(p,id){
    pedestal(p,1.33,.72,.78)
    p(k.clusteredPier,metal,0,.7,0,.188,1.58,.188,gilt)
    p(fanLeaf,wood,0,2.13,0,1,1,1,[75,95,104].includes(id)?pearl:id===62?lapis:velvet)
    for(let j=-8;j<=8;j++){
      const a=j*2.59/16
      p(cube,metal,1.16*sin(a),2.13+1.16*cos(a),.111,.047,2.32,.065,gilt,0,0,-a)
      if(!(j%2))p(k.star,m.glow,2.1*sin(a),2.13+2.1*cos(a),.172,.071,.168,.11,warm,0,0,-a)
      else p(k.moonLeaf,metal,1.24*sin(a),2.13+1.24*cos(a),.159,.22,.62,.065,brass,0,0,.12-a)
    }
    if(id===75){
      rose(p,0,2.13,.327,.69)
      if(p.wall)for(const s of sides){
        const x=s*2.587
        p(k.urn,metal,x,3.26,0,1.53,1.52,1.51,gilt)
        for(const j of [-1,0,1]){
          const y=4.28-.404*Math.abs(j)
          p(k.moonLeaf,metal,x+j*.26,y,-.06,.41,.96,.063,brass,0,0,-j*.721)
          rose(p,x+j*.392,y,.238,j?.382:.557,j?pearl:velvet,s+j)
        }
        rose(p,x,3.733,.439,.46,velvet)
      }
    }
    p(k.sun,metal,0,2.13,.22,.56,.56,.18,brass)
    pendant(p,0,id===75?1.656:2.16,.45)
  }
  function dial(p,id){
    pedestal(p,1.52,.68,.84)
    for(const s of sides)p(k.clusteredPier,metal,s*.98,.66,0,.14,3.32,.14,brass)
    p(drum,wood,0,3.24,0,1.71,.35,1.71,ink,0,q)
    p(k.dialRim,metal,0,3.24,.26,1.78,1.78,1.1,gilt)
    p(ring,metal,0,3.24,.213,1.15,1.15,1.08,brass)
    for(let j=0;j<12;j++){
      const a=j*PI/6
      p(cube,m.glow,1.43*sin(a),3.24+1.43*cos(a),.2,.071,j%3?.17:.4,.04,warm,0,0,-a)
    }
    for(const a of [id===38?.45:id*PI/6,-.63])p(cube,metal,.63*sin(a),3.24+.63*cos(a),.29,.084,1.26,.08,gilt,0,0,-a)
    p(k.sun,metal,0,3.24,.38,.44,.44,.21,gilt)
    if(!p.wall){
      p(k.dialRim,metal,0,3.24,-.198,1.78,1.78,1.1,gilt,PI)
      p(k.ratchet,metal,0,3.24,-.213,3.04,3.04,.52,brass,PI)
      p(k.star,metal,0,3.24,-.288,.666,.909,.13,gilt,PI)
    }
    p(k.crownMark,metal,0,4.93,0,.57,.65,.14,gilt)
    pendant(p,0,1.66,0,.84)
  }
  const blade=grid(4,3,(u,v)=>[(u-.5)*[.014,.133,.19,.155][3*v],v*2.76,.058*(1-Math.abs(2*u-1))])
  function rack(p,id){
    const blades=[8,52,54,58,60,64,66,70,72].includes(id)
    const silk=[6,10,36,76,77,78,97].includes(id)
    const folios=[26,31,39,41,43,107].includes(id)
    p(k.plinth,metal,0,0,0,2,.26,.86,brass)
    p(cube,wood,0,2.31,-.42,3.87,4.22,.23,ebony)
    if(!p.wall){
      p(plane,wood,0,2.351,-.54,3.427,3.731,1,silk?velvet:blades?lapis:walnut,PI)
      for(const s of sides){
        p(cube,metal,0,2.351+1.86*s,-.558,3.526,.09,.068,brass)
        p(cube,metal,s*1.725,2.351,-.558,.093,3.803,.068,brass)
        p(cube,metal,0,2.351,-.56,.053,4.947,.034,brass,0,0,.74*s)
        p(k.star,metal,s*1.38,2.351,-.578,.173,.22,.27,gilt,PI)
      }
      p(k.escutcheon,metal,0,1.21,-.61,.825,1.99,.052,gilt,PI)
      p(k.escutcheon,wood,0,1.36,-.625,.743,1.772,.047,ebony,PI)
      p(blades?k.crownMark:k.sun,metal,0,blades?2.012:2.434,-.65,.55,blades?.79:.55,.11,gilt,PI)
    }
    for(const s of sides){
      p(k.clusteredPier,metal,s*1.88,.25,0,.133,4.27,.14,gilt)
      p(k.pinnacle,metal,s*1.88,4.51,0,.22,.8,.22,brass)
      for(const y of [.48,2.28,4.32])p(k.abacus,metal,s*1.88,y,0,.174,.091,.184,brass)
    }
    for(const y of blades?[.4,4.38]:[.4,2.28,4.38]){
      p(cube,wood,0,y,0,3.92,.16,.99,walnut)
      p(cube,metal,0,y,.51,3.96,.064,.043,brass)
    }
    p(k.crownMark,metal,0,4.41,0,.78,.89,.17,gilt)
    if(blades){
      p(cube,wood,0,3,.11,3.67,.175,.22,walnut)
      for(let j=-3;j<=3;j++){
        const x=j*.462
        p(blade,metal,x,.52,.25,1,1,1,silver)
        p(cube,metal,x,3.31,.27,.425,.088,.14,gilt)
        p(drum,wood,x,3.62,.27,.072,.59,.072,velvet)
        p(k.garnet,m.glow,x,3.9,.27,.097,.226,.11,id===60?ruby:ice)
      }
      for(const s of sides){
        p(k.escutcheon,metal,s*.93,1.44,.495,.59,1.43,.16,gilt)
        p(k.escutcheon,wood,s*.93,1.51,.526,.53,1.3,.12,id===58||id===60?velvet:lapis)
        p(k.moon,metal,s*.93,2.25,.566,.289,.29,.1,gilt,0,0,s)
      }
    }else if(id===96){
      for(const y of [.49,2.37])for(let j=-2;j<=2;j++){
        const x=.69*j
        if(j%2){
          p(drum,wood,x,y+.29,.072,.151,.58,.161,pearl)
          p(drum,metal,x,y+.676,.072,.069,.318,.078,gilt)
          p(k.urn,metal,x,y+.773,.072,.896,1.16,.87,brass)
        }else{
          for(let i=0;i<5;i++)p(drum,wood,x,y+.064+.141*i,.078,.324,.113,.318,i%2?pearl:silver)
          p(bead,metal,x,y+.736,.076,.329,.284,.316,silver)
          p(bead,metal,x,y+1.063,.076,.061,.072,.073,gilt)
        }
      }
    }else if(id===88){
      for(const y of [.49,2.37])for(const x of [-1.224,0,1.224]){
        p(drum,wood,x,y+.557,.121,.547,.797,.547,walnut,0,q)
        p(drum,metal,x,y+.557,.528,.534,.049,.534,brass,0,q)
        p(drum,wood,x,y+.557,.561,.459,.032,.459,ebony,0,q)
        p(k.star,metal,x,y+.557,.59,.171,.237,.14,gilt)
        for(const j of [-1,0,1]){
          p(crystal,m.glow,x+j*.26,y+1.194,.122,.16,.229,.157,j?warm:ruby)
          p(drum,metal,x+j*.26,y+1.461,.122,.071,.124,.08,gilt)
        }
      }
    }else if([14,17,81,83,84,85,87,89,90,91,92].includes(id)){
      for(const y of [.49,2.37])for(let j=-2;j<=2;j++){
        const x=.688*j
        p(cube,wood,x,y+.49,.055,.58,.968,.656,walnut)
        p(cube,metal,x,y+.459,.396,.618,.125,.061,brass)
        p(drum,metal,x,y+1.12,.055,.277,.322,.267,silver)
        p(drum,metal,x,y+1.385,.055,.094,.282,.1,gilt)
      }
    }else for(const y of [.49,2.37]){
      for(let j=-4;j<=4;j++){
        const x=j*.39,c=[velvet,pearl,walnut,silver,lapis][(j+id+5)%5],h=1.36+.233*sin(j*9+id+y)
        if(folios){
          p(cube,wood,x,y+h/2,.056,.354,h,.62,c)
          for(const b of [.17,h-.19])p(cube,metal,x,y+b,.375,.359,.064,.04,gilt)
          p(k.star,metal,x,y+h*.55,.39,.107,.21,.17,gilt)
        }else if(silk){
          p(drum,wood,x,y+h/2,.115,.186,h,.186,id===78?(p.east?velvet:lapis):c)
          p(drum,metal,x,y+.28,.115,.191,.067,.191,gilt)
          p(drum,wood,x,y+h,.115,.069,.14,.069,walnut)
        }else if(id===16){
          p(drum,metal,x,y+.63,.17,.055,1.22,.055,silver)
          p(drum,metal,x,y+1.2,.17,.144,.122,.144,silver)
          p(cube,metal,x,y+.46,.23,.185,.077,.096,brass)
        }else{
          p(bead,wood,x,y+.35,.14,.175,.336,.197,c)
          p(drum,metal,x,y+.75,.14,.083,.285,.083,gilt)
          p(crystal,m.glow,x,y+.97,.14,.112,.147,.112,j%2?ice:ruby)
        }
      }
    }
  }

  // Gold bows with cast wings and individually tensioned strings.
  const bend=tube([[0,0,0],[.83,.25,0],[1.43,1.46,0],[1.36,2.32,0],[.98,3.26,0],[1.21,3.72,0],[1.58,3.63,0],[1.51,3.34,0]],.118,8,29)
  function lyre(p,id){
    const broken=id===23||id===29||id===100
    pedestal(p,1.74,.83,.88)
    p(bead,wood,0,1.31,0,1.08,.591,.48,walnut)
    p(k.vineCrest,metal,0,.89,.51,.87,.85,.12,gilt)
    for(const s of sides){
      p(bend,metal,0,1.27,0,1,1,1,id===24?silver:gilt,s<0?PI:0)
      p(s<0?k.leftPinion:k.pinion,metal,s*.671,1.37,-.176,1.002,1.38,.71,pearl)
      candle(p,1.34*s,.83,.42)
    }
    p(drum,metal,0,4.57,0,.102,2.57,.102,brass,0,0,q)
    for(let j=-4;j<=4;j++){
      const x=j*.193,h=3.05-.25*cos(j*.35)
      p(drum,metal,x,4.74,0,.052,.345,.052,gilt)
      if(broken&&j>=0&&j<3){
        p(cube,m.glow,x-.092,4.18,.04,.026,.78,.023,ice,0,0,-.24)
        p(cube,metal,x+.131,2.32,.03,.031,1.18,.036,gilt,0,0,-.222)
      }else p(cube,metal,x,4.55-h/2,0,.026,h,.026,gilt)
    }
    if(id===100)for(const j of [-2,-1,0,1,2])p(k.star,m.glow,.7*j,5.78-.203*j*j,.23,.198,.458,.15,ice,0,0,-.25*j)
    p.light(1.53)
  }
  function orrery(p,id){
    const lunar=[9,12,67,73,102,104].includes(id)
    pedestal(p,1.38,.82,.85)
    p(k.clusteredPier,metal,0,.81,0,.26,2.46,.27,brass)
    for(const s of sides){
      p(ring,metal,0,3.09,0,1.83,1.83,1.51,gilt,s*.39)
      p(ring,metal,0,3.09,0,2.11,.59,1.27,s>0?brass:silver,0,0,s*.48)
      p(k.star,m.glow,s*1.75,3.09+s*.97,.138,.148,.317,.153,warm)
      candle(p,s*.96,.82,.34,.64)
    }
    if(lunar)p(k.moon,metal,0,3.13,0,1.36,1.36,.7,silver,0,0,id===67?.77:-.64)
    else{
      p(k.garnet,m.glow,0,1.77,0,.47,2.66,.616,id===41?ruby:ice)
      p(ring,metal,0,3.09,0,.913,.913,1.4,gilt)
    }
    for(let i=0;i<8;i++){
      const a=i*PI/4
      p(bead,metal,1.69*sin(a),3.09+1.83*cos(a),.68*sin(a),.096,.096,.096,gilt)
    }
    p.light(3.11)
  }
  const back=grid(32,6,(u,v)=>{
    const a=(u-.5)*1.64
    return [3.06*sin(a),v*(1.53-.399*Math.abs(sin(a*2))),2.67-3.37*cos(a)]
  })
  function divan(p,id){
    const dye=id===33?lapis:velvet
    p(back,wood,0,.49,0,1,1,1,dye)
    for(let j=-8;j<=8;j++){
      const a=j*.099,x=2.674*sin(a),z=2.66-2.94*cos(a)
      p(k.slab,wood,x,.526,z,.289,.324,.949,dye,-a)
      p(k.slab,metal,x,.37,z,.305,.086,.964,brass,-a)
      p(bead,metal,3*sin(a),1.26,2.67-3.25*cos(a),.056,.057,.057,gilt)
      if(!(j%4))p(k.clusteredPier,metal,x,0,z,.143,.43,.171,brass)
      p(k.slab,metal,3.062*sin(a),2.02-.399*Math.abs(sin(a*2)),2.67-3.37*cos(a),.36,.075,.142,gilt,-a)
    }
    for(const s of sides){
      p(bead,wood,s*1.59,.968,.12,.51,.34,.33,id===22?pearl:walnut,0,0,s*.43)
      p(k.star,metal,s*1.59,.984,.451,.135,.164,.14,gilt)
    }
  }
  function canopy(p,id){
    pedestal(p,2.07,.43,.85)
    for(const s of sides){
      p(k.clusteredPier,metal,s*1.81,.41,-.146,.144,5.08,.176,brass)
      p(curtain,m.cloth,s*1.516,.43,.12,.897,5.16,1,pearl)
      p(k.binding,metal,s*1.514,2.67,.18,.32,.17,.38,gilt)
      p(k.pinnacle,metal,s*1.81,5.38,-.146,.221,1.22,.25,gilt)
      candle(p,s*1.55,.43,.55,.796)
    }
    p(k.ogive,wood,0,.42,-.56,1.88,5.92,.117,id===49?0x873435:velvet)
    p(k.giltRib,metal,0,.42,-.33,1.91,5.93,.18,gilt)
    p(k.crownMark,metal,0,5.28,.046,.687,.816,.138,gilt)
    if(!p.wall){
      p(k.giltRib,metal,0,.42,-.698,1.91,5.93,.109,brass,PI)
      p(k.sun,metal,0,3.62,-.709,1.059,1.16,.135,gilt,PI)
      for(const s of sides){
        p(k.moonLeaf,metal,.117*s,1.09,-.72,1.12,1.77,.102,gilt,s>0?0:PI)
        p(k.star,metal,s*1.369,2.257,-.73,.144,.239,.166,gilt,PI)
      }
    }
    if(id===49){
      p(k.plinth,wood,0,.43,.03,1.29,.57,.6,walnut)
      p(k.plinth,wood,0,1,.03,1.31,.23,.62,velvet)
      p(bead,wood,-.82,1.29,.06,.395,.17,.495,pearl)
      pendant(p,0,4.91,.154,1.28)
    }else{
      p(dress,wood,0,.43,.04,1.08,1.64,.828,id===10?pearl:silver)
      p(drum,metal,0,3.399,.04,.375,.115,.31,brass)
      p(drum,metal,0,4.54,.04,.18,.297,.17,gilt)
      p(k.star,metal,0,3.94,.411,.197,.331,.187,gilt)
      for(const s of sides)p(s<0?k.leftPinion:k.pinion,metal,s*.3,3.66,-.197,.918,1.276,.53,gilt)
    }
    p.light(3.41)
  }

  // Separate halves let the mask in the Rite of Forgetting dissolve into shards.
  const maskShell=grid(24,9,(u,v)=>{
    const a=u*tau,r=.377+v*.493
    return [.82+r*cos(a),.15+(.41+v*.52)*sin(a)+.19*cos(a),.17*cos(a)+.194*sin(PI*v)]
  },true)
  function herald(p,id){
    const paired=id===54||id===72
    pedestal(p,1.72,.81,.881)
    p(k.clusteredPier,metal,0,.78,-.226,.183,3.7,.197,brass)
    for(const s of sides){
      const c=paired&&s<0?gilt:silver
      if(id===43&&s===1){
        for(let i=0;i<9;i++)p(crystal,metal,.4+.523*(i%3),2.47+i*.297,.29,.21,.39,.12,i%2?brass:pearl,0,0,.7*i)
      }else{
        p(maskShell,metal,0,3.24,.185,1,.86,1,c,s<0?PI:0)
        for(let j=0;j<3;j++)p(s>0?k.pinion:k.leftPinion,metal,s*(.59+j*.276),3.88,-.165,.711,1.97-j*.327,.728,j===1?brass:c)
        if(id===60)rose(p,s*1.17,4.28,.36,.566)
        else pendant(p,s*1.28,2.89,.296,.947)
      }
      candle(p,1.28*s,.81,.33,.67)
    }
    p(k.crownMark,metal,0,3.69,.413,.612,1.17,.179,gilt)
    p(k.garnet,m.glow,0,2.8,.477,.171,.899,.246,ruby)
    if(paired){
      p(k.sun,metal,-.884,3.37,.013,.51,.515,.19,gilt)
      p(k.moon,metal,.861,3.37,.035,.512,.512,.22,silver)
    }
    p.light(3.7)
  }

  // A full figure, with a fluted skirt, draped sleeves, nimbus and spread wings.
  const robe=rings([[0,1,.72],[.32,.82,.53],[1.67,.505,.412],[2.04,.348,.325],[2.61,.476,.36],[2.84,.502,.29],[3.02,.173,.146]],32,15,
    (a,y,w,d)=>{const flutes=1+.078*cos(12*a+y*.51);return [w*flutes*sin(a)+.132*sin(y*1.3),y,d*flutes*cos(a)]})
  const sleeves=join(sides.map(s=>tube([[s*.428,3.54,0],[s*.79,3.17,.23],[s*1.08,3.39,.43],[s*1.22,3.87,.469]],.142,8,12)))
  const wing=join(Array.from({length:7},(_,j)=>grid(4,10,(u,v)=>{
    const b=sin(PI*v)**.64*(2*u-1),t=j/6
    return [.34+(1.51-.26*t)*v**.63+.206*b,3.33-t*.57+v*(2.69-2.17*t)+.39*b,.237*(1-b*b)-.385*v-.137*t]
  })))
  function muse(p,id){
    const c=id===5?0xdcd4da:id===35?gilt:pearl
    pedestal(p,1.68,.846,1)
    p(robe,wood,0,.846,0,1,1,1,c)
    p(sleeves,wood,0,0,0,1,1,1,c)
    p(ring,metal,0,.966,0,.997,.692,1.42,gilt,0,q)
    p(drum,metal,0,2.979,0,.411,.114,.35,brass)
    p(k.garnet,m.glow,0,2.816,.393,.106,.329,.154,id===5?ruby:ice)
    p(bead,wood,0,4.196,0,.32,.469,.328,c)
    p(k.moon,metal,0,4.291,.323,.12,.104,.074,gilt,0,0,.804)
    p(bead,metal,0,4.258,-.134,.354,.471,.337,gilt)
    p(ring,metal,0,4.24,-.498,.716,.716,1.3,gilt)
    p(k.crownMark,metal,0,4.497,.178,.389,.421,.121,gilt)
    for(const s of sides){
      p(wing,metal,0,0,-.326,1,1,.63,id===35?pearl:silver,s<0?PI:0)
      p(bead,wood,s*1.231,3.899,.476,.118,.211,.109,pearl)
      p(k.urn,metal,s*1.23,3.95,.458,.88,.82,.87,gilt)
      if(id===5)rose(p,s*1.23,4.69,.5,.612)
      else p(crystal,m.glow,s*1.23,4.712,.445,.193,.517,.192,warm)
      candle(p,s*1.384,.846,.63,.82)
    }
    p.light(4.61)
  }
  const neck=tube([[-.68,1.71,0],[-1.33,2.298,0],[-1.214,3.1,0],[-.603,3.783,0],[-.693,4.513,0],[-1.26,4.695,0],[-1.618,4.31,0]],.191,9,22)
  function swan(p,id){
    const s=p.east?1:-1
    pedestal(p,1.93,.76,.967)
    p(k.plinth,metal,0,.76,0,1.735,.172,.771,gilt)
    p(bead,wood,0,1.649,0,1.46,.812,.69,pearl)
    p(neck,wood,0,0,0,1,1,1,pearl,s<0?PI:0)
    p(bead,wood,-1.585*s,4.29,0,.296,.24,.25,pearl)
    p(crystal,metal,-1.883*s,4.064,0,.166,.43,.172,gilt,0,0,-.91*s)
    for(const t of sides)p(bead,wood,-1.62*s,4.29,t*.222,.059,.059,.073,ink)
    for(let i=0;i<6;i++){
      const tint=i%2?silver:pearl
      p(s<0?k.leftPinion:k.pinion,wood,s*(-.74+i*.185),1.376,.43-i*.08,1.192,1.97+.368*i,.79,tint,0,0,-.033*i*s)
    }
    if(id===79)for(const s of sides){
      p(drum,wood,s*1.41,.392,.918,.389,.196,.389,iron,0,q)
      p(ring,metal,s*1.41,.392,1.018,.321,.321,.851,gilt)
    }
    else for(const s of sides)candle(p,1.57*s,.767,.642,.736)
    p.light(5.41)
  }
  function book(p,id){
    pedestal(p,1.852,.84,.946)
    p(k.clusteredPier,metal,0,.824,0,.274,3.83,.263,brass)
    for(const s of sides){
      const c=id===72&&s<0?ink:pearl
      p(k.slab,wood,s*.809,2.39,-.013,1.681,2.217,.23,walnut,-s*.207,-.21)
      p(k.slab,wood,s*.807,2.41,.114,1.538,2.083,.093,c,-s*.207,-.21)
      for(let j=-4;j<=4;j++){
        const w=.996+.23*sin(j*.87)
        p(cube,wood,s*.781,2.43+j*.18,.222-j*.039,w,.025,.035,c===ink?gilt:iron,-s*.207)
      }
      p(k.pennon,wood,s*.453,.41,.478,.124,1.61,.23,s>0?velvet:lapis)
      candle(p,s*1.664,.84,.319,.928)
    }
    if(id===66){
      for(const s of sides){
        p(s<0?k.leftBatWing:k.batWing,metal,0,4.672,.012,1.96,1.45,.816,gilt)
        p(s<0?k.leftBatHem:k.batHem,wood,0,4.672,.08,1.96,1.45,.816,velvet)
      }
      p(k.garnet,m.glow,0,3.921,.16,.18,1.267,.216,ruby)
    }else if(id===72){
      p(k.sun,metal,-.762,4.044,0,.661,.66,.221,gilt)
      p(k.moon,metal,.762,4.044,0,.661,.66,.221,silver)
    }else{
      p(k.crownMark,metal,0,3.58,.15,.86,1.19,.25,gilt)
      for(let j=-2;j<=2;j++)p(k.star,m.glow,j*.486,4.857-.211*j*j,.146,.101,.192,.136,warm)
    }
    p.light(2.2)
  }
  function vanity(p,id){
    table(p)
    for(let j=-1;j<=1;j++){
      const x=j*1.21,y=2.512+(j?0:.4),h=j?1.04:1.62
      p(drum,metal,x,y,-.48,.626,.148,h,gilt,0,q)
      p(disc,wood,x,y,-.391,.553,h-.091,1,id===44?lapis:silver)
      p(k.dialRim,metal,x,y,-.371,.626,h,1.29,brass)
      p(k.crownMark,metal,x,y+h-.091,-.348,.294,.454,.139,gilt)
      for(const s of sides){
        p(k.clusteredPier,metal,x+s*.486,1.09,-.48,.057,y-1.08,.066,gilt)
        p(crystal,m.glow,x+s*.594,y,-.282,.071,.157,.089,warm)
      }
    }
    for(let j=-4;j<=4;j++){
      const h=.112+.094*(1+sin(j*2.12)),x=j*.289,z=.423+.177*cos(j*1.6)
      p(bead,wood,x,1.143+h,z,.116,h,.112,j%2?velvet:lapis)
      p(drum,metal,x,1.193+2*h,z,.061,.151,.061,gilt)
      p(crystal,m.glow,x,1.295+2*h,z,.073,.111,.074,j%2?ruby:ice)
    }
    for(const s of sides)candle(p,s*1.61,1.134,.42,.91)
    p.light(2.51)
  }
  function keyboard(p,id){
    table(p)
    for(let j=0;j<2;j++){
      const z=.73-.48*j,y=1.183+.209*j
      p(cube,wood,0,y,z,3.68,.147,.489,ebony)
      for(let i=-12;i<=12;i++){
        const x=i*.141
        p(cube,wood,x,y+.081,z,.134,.079,.426,pearl)
        if(![2,6].includes((i+14)%7))p(cube,wood,x+.07,y+.153,z-.076,.062,.084,.269,ink)
      }
    }
    for(const s of sides){
      p(k.volute,metal,s*1.478-.164,1.177,.506,.534,.693,.256,brass)
      candle(p,s*1.764,1.303,-.479,.92)
    }
    p(cube,wood,0,2.764,-.656,3.41,3.43,.21,walnut)
    if(!p.wall){
      p(plane,wood,0,2.731,-.769,3.154,3.074,1,ebony,PI)
      for(const s of sides){
        p(cube,metal,s*1.531,2.765,-.797,.068,3.07,.058,gilt)
        p(cube,metal,0,2.765+s*1.491,-.797,3.111,.073,.058,brass)
        p(k.volute,metal,.276*s,2.556,-.819,.969,1.136,.104,gilt,PI)
      }
      p(k.star,metal,0,2.083,-.827,.489,.611,.195,gilt,PI)
    }
    p(plane,m.artworks[id===94?2:1],0,2.741,-.543,3.151,3.11,1,pearl)
    for(const s of sides){
      p(k.slab,metal,0,2.741+s*1.556,-.482,3.268,.086,.113,gilt)
      p(k.slab,metal,1.581*s,2.741,-.482,.084,3.138,.113,gilt)
    }
    for(let j=0;j<13;j++){
      const x=.212*j-1.237,h=2.51-.137*j
      p(cube,metal,x,1.51+h/2,-.346,.022,h,.021,gilt)
    }
    p(k.slab,metal,0,3.222,-.356,3.28,.1,.102,brass,0,0,-.571)
    p.light(2.54)
  }

  // The fly system uses the same brake frame in three states. The two
  // hanging figures are jointed at the shoulders, hips, elbows and knees.
  function gantry(p,id){
    const figures=[13,45,85].includes(id),dye=id===78
    const pine=id===89,rail=pine?0xb5723a:walnut
    pedestal(p,2.18,.413,1.28)
    for(const s of sides){
      p(k.slab,wood,s*1.919,3.054,-.51,.34,5.31,.39,rail)
      p(k.slab,wood,s*1.539,5.018,-.51,.193,1.47,.29,rail,0,0,s*.736)
      p(k.ratchet,metal,s*1.99,5.17,0,1.516,1.516,1.1,brass,q)
      p(k.slab,metal,s*1.919,.586,-.51,.426,.384,.49,gilt)
      p(k.garnet,m.glow,s*1.919,3.47,-.284,.112,.56,.181,dye?ruby:warm)
    }
    p(cube,wood,0,5.66,-.51,4.2,.225,.539,rail)
    p(drum,metal,0,5.17,0,.188,4.327,.188,iron,0,0,q)
    if(pine)for(const s of sides){
      p(k.slab,wood,s*.86,2.787,.856,.327,5.007,.409,rail,0,0,s*.343)
      p(k.slab,metal,s*1.647,.609,.853,.445,.279,.483,brass,0,0,s*.343)
      p(drum,metal,0,5.118,.59,.197,1.072,.198,gilt,0,q)
    }
    if(dye){
      const red=p.east,c=red?0xbe1246:0x343caa
      p(drum,wood,0,5.17,0,.39,2.322,.39,c,0,0,q)
      p(curtain,wood,0,1,-.384,1.384,4.206,.897,c)
      p(drum,wood,0,.952,.198,1.529,1.09,1.036,ebony)
      for(const y of [.521,1.36,1.507])p(ring,metal,0,y,.198,1.543,1.069,2.55,brass,0,q)
      p(disc,wood,0,1.517,.198,1.491,.997,1,c,0,-q)
      for(let i=0;i<4;i++)p(k.wineDrop,m.glow,i*.253-.338,1.569+.47*(i%2),-.047,.065,.198,.08,red?ruby:ice)
    }else if(figures){
      for(const s of sides){
        const x=s*.849,y=s>0?2.48:2.27
        p(cube,metal,x,4.434,0,1.592,.136,.161,brass,0,0,s*.123)
        p(cube,metal,x,4.785,0,.045,.785,.04,brass)
        for(const j of [-1,0,1]){
          const a=j*s,h=j?1.52-a*.24:1.29
          p(cube,metal,x+j*.63,4.434+a*.078-h/2,0,.027,h,.027,gilt)
        }
        p(bead,wood,x,y+.654,0,.216,.272,.241,pearl)
        p(k.crownMark,metal,x,y+.826,.12,.21,.27,.12,gilt)
        p(k.cuirass,metal,x,y-.382,0,.083,.144,.096,s>0?gilt:silver)
        p(k.pennon,wood,x,y-.71,.14,.283,.516,.24,s>0?lapis:velvet)
        for(const t of sides){
          p(bead,metal,x+t*.258,y+.287,0,.112,.117,.117,gilt)
          p(drum,wood,x+t*.393,y+.144,0,.082,.447,.085,walnut,0,0,t*.79)
          p(drum,wood,x+t*.578,y+.249,0,.069,.594,.071,pearl,0,0,-t*.342)
          p(bead,metal,x+t*.665,y+.543,0,.099,.118,.096,brass)
          p(drum,wood,x+t*.16,y-.741,0,.091,.542,.096,walnut,0,0,t*.214)
          p(bead,metal,x+t*.221,y-.989,0,.109,.107,.103,gilt)
          p(drum,wood,x+t*.23,y-1.265,0,.083,.499,.088,pearl)
          p(bead,wood,x+t*.23,y-1.524,.062,.113,.088,.203,ebony)
        }
      }
    }else if(id===81){
      for(let j=-2;j<=2;j++){
        const y=2.94+.39*j
        p(cube,metal,j*.634,(y+5.17)/2,0,.041,5.17-y,.042,brass)
        p(k.pennon,metal,j*.634,y-1.252,0,.288,1.57,.19,gilt)
        p(k.star,wood,j*.634,y-.402,.054,.174,.298,.086,velvet)
      }
    }else{
      for(let i=-2;i<=2;i++){
        const x=i*.654,h=1.16+.369*(i+2)
        p(drum,metal,x,5.17,0,.382,.333,.382,brass,0,0,q)
        p(cube,wood,x,4.987-h*.5,.366,.081,h,.078,pearl)
        p(k.slab,metal,x,4.47-h,.366,.402,1.123,.438,pine?brass:iron)
        for(const y of [4.061,4.852])p(k.slab,metal,x,y-h,.366,.451,.093,.48,gilt)
      }
      p(drum,wood,0,.987,-.17,.57,3.25,.57,pine?rail:iron,0,0,q)
      for(let i=-5;i<=5;i++)p(drum,metal,i*.286,.987,-.17,.588,.123,.588,id===17?silver:brass,0,0,q)
    }
    p.light(4.131)
  }
  const sand=rings([[0,.838],[.19,.921],[.366,.92],[1.75,.064],[1.83,.064],[3.39,.871],[3.49,.912]],14,18)
  function hourglass(p,id){
    pedestal(p,1.552,.733,1.123)
    for(const s of sides){
      p(k.clusteredPier,metal,1.215*s,.7,0,.154,3.705,.167,gilt)
      p(k.pinnacle,metal,1.215*s,4.44,0,.23,.912,.23,gilt)
      p(k.star,m.glow,1.215*s,2.521,.17,.155,.39,.145,warm)
    }
    p(sand,wood,0,.73,0,1,1,1,id===92?velvet:lapis)
    for(const y of [.799,4.27])p(k.plinth,metal,0,y,0,1.494,.19,1.083,brass)
    for(const s of sides)for(let i=0;i<=6;i++){
      const a=tau*i/7
      p(cube,metal,.537*sin(a),2.521+s*.819,.537*cos(a),.034,1.93,.037,gilt,a,s*.48)
    }
    p(k.garnet,m.glow,0,2.297,.14,.113,.473,.11,ruby)
    p.light(2.56)
  }
  const arch=rings([[0,.535],[.28,.74],[1.51,1],[1.86,.82],[2.25,.46],[3.12,.41]],12,11)
  function kiln(p,id){
    const amber=id===88
    pedestal(p,2.17,.81,1.489)
    if(amber){
      for(let i=-3;i<=3;i++){
        const h=1.25+.56*cos(i*2)
        p(crystal,m.glow,i*.461,.84+h/2,.392*sin(i*4),.436,h*.71,.438,i%2?new Color(1.69,.38,.04):warm,0,0,-i*.15)
      }
      for(const y of [.92,1.27])p(ring,metal,0,y,0,1.774,1.239,2.491,gilt,0,q)
    }else{
      p(arch,m.stone,0,.75,-.175,1.821,1.77,1.27,0x974b36)
      for(const y of [1.17,2.12,3.39,4.79,6.15])p(ring,metal,0,y,-.175,y<4?1.844:.837,y<4?1.278:.605,2.32,brass,0,q)
      p(k.ogive,metal,0,.806,1.21,1.16,2.314,.221,iron)
      p(k.ogive,m.glow,0,.843,1.239,.95,2.087,.082,new Color(2.4,.33,.045))
      for(let i=-3;i<=3;i++){
        p(cube,metal,i*.226,1.59,1.304,.075,1.546,.106,iron)
        p(flame,m.flame,i*.23,1.51+.18*cos(i*2),1.355,.153,.299,.159,warm)
      }
      for(const s of sides)p(drum,metal,1.531*s,1.713,.77,.197,1.98,.197,silver)
    }
    p.light(2.3)
  }
  const parasol=grid(72,8,(u,v)=>{
    const a=tau*u,r=(.103+2.26*v)*(1+.033*cos(12*a))
    return [r*sin(a),5.57-1.31*v**1.42+(.18*cos(12*a)-.217)*v,r*cos(a)]
  },true)
  function umbrella(p,id){
    pedestal(p,1.03,.72,1.028)
    p(k.clusteredPier,metal,0,.69,0,.121,4.97,.132,brass)
    p(k.pinnacle,metal,0,5.47,0,.216,.93,.22,gilt)
    p(parasol,wood,0,0,0,1,1,1,id===97?0xdf2854:0xe7b27c)
    for(let i=0;i<12;i++){
      const a=tau*i/12
      p(cube,metal,1.229*sin(a),4.861,1.229*cos(a),.037,.049,2.83,gilt,a,.53)
      p(k.garnet,m.glow,2.31*sin(a),3.817,2.31*cos(a),.078,.466,.082,i%2?warm:ruby)
      if(id===97){
        const t=a+PI/12
        p(k.star,metal,1.854*sin(t),4.433,1.854*cos(t),.206,.339,.058,gilt,t,-.904)
        p(k.star,metal,1.153*sin(t),4.969,1.153*cos(t),.102,.173,.062,pearl,t,-1.058)
      }
    }
    p.light(3.981)
  }

  function workbench(p,id){
    table(p)
    const sewing=id===76||id===77
    p(cube,wood,0,1.147,0,2.387,.025,1.829,sewing?velvet:lapis)
    p(k.pennon,wood,0,.231,.97,.711,.948,.143,sewing?velvet:lapis)
    p(k.moon,metal,0,.771,1.023,.192,.19,.086,gilt)
    for(const s of sides){
      for(let j=-1;j<=1;j++){
        const x=1.472*s,z=.443*j
        p(drum,wood,x,1.48,z,.153,.489,.153,sewing?[velvet,silver,pearl][j+1]:walnut)
        for(const y of [1.216,1.735])p(drum,metal,x,y,z,.19,.069,.19,brass)
        p(drum,wood,x,1.81,z,.063,.133,.063,ebony)
      }
    }
    if(id===77){
      p(drum,wood,0,2.321,-.18,1.071,.102,1.071,pearl,0,q)
      p(ring,metal,0,2.321,-.114,1.079,1.079,1.67,gilt)
      rose(p,0,2.321,-.074,.77)
      for(let j=0;j<16;j++)p(k.star,metal,.869*sin(j*PI/8),2.321+.869*cos(j*PI/8),-.084,.048,.091,.071,brass,0,0,-j*PI/8)
    }else if(id===76){
      for(const s of sides){
        p(ring,metal,-.777,1.211,.282*s,.248,.209,1.32,gilt,0,q)
        p(cube,metal,.179,1.211+s*.009,-.052*s,1.67,.054,.101,silver,s*.344)
      }
      p(drum,metal,0,1.256,0,.117,.116,.117,brass)
      p(cube,wood,0,1.196,.698,2.267,.04,.172,pearl)
      for(let i=-9;i<=9;i++)p(cube,wood,i*.119,1.221,.736,.018,.015,i%3?.062:.099,ink)
    }else{
      for(let j=0;j<4;j++)p(ring,metal,0,1.2+.036*j,0,.538,.54,.74,silver,0,q)
      for(const s of sides){
        p(drum,wood,0,1.263,s*.629,.051,2.286,.051,walnut,0,0,q)
        p(cube,metal,0,1.207,s*.727,2.219,.014,.015,pearl)
        for(const t of sides)p(cube,metal,1.068*t,1.228,s*.674,.101,.113,.13,brass)
      }
    }
    candle(p,1.716,1.154,.732,.736)
    p.light(2.06)
  }

  // A broken sheet has two rings of irregular facets around the impact.
  // Gaps expose the dark backing. Each piece catches the light at its own angle.
  const edge=[[-1,-1],[-.66,-1],[.28,-1],[1,-1],[1,-.69],[1,.26],[1,.66],[1,1],
    [.19,1],[-.22,1],[-.691,1],[-1,1],[-1,.776],[-1,-.08],[-1,-.67]]
  const panes=[[],[],[]]
  for(let i=0;i<edge.length;i++)for(let layer=0;layer<2;layer++){
    const corner=(i,r)=>{
      const [x,y]=edge[i%edge.length]
      const f=r===2?1:r===1?.42+.127*sin(24*i):.019
      return [.136+(x-.136)*f,.09+(y-.09)*f]
    }
    const points=[corner(i,layer),corner(i+1,layer),corner(i,layer+1),corner(i+1,layer+1)]
    const cx=points.reduce((s,a)=>s+a[0],0)/4,cy=points.reduce((s,a)=>s+a[1],0)/4
    panes[(i+layer)%3].push(grid(1,1,(u,v)=>{
      const [x,y]=points[u+v*2]
      return [x*.963+cx*.037,y*.963+cy*.037,.036*sin(17*i+3*u+7*v)]
    }))
  }
  const shards=panes.map(join)
  function easel(p,id){
    const shattered=id===82
    for(const s of sides){
      p(k.slab,wood,1.13*s,2.36,-.18,.18,4.85,.203,walnut,0,0,s*.287)
      p(k.slab,metal,1.587*s,2.876,.148,.151,3.637,.171,brass)
      p(k.slab,metal,0,2.876+1.776*s,.148,3.327,.141,.171,brass)
    }
    p(cube,wood,0,2.876,.004,3.267,3.619,.218,ebony)
    if(!p.wall){
      p(plane,wood,0,2.876,-.113,3.128,3.457,1,walnut,PI)
      for(const y of [1.267,4.478])p(cube,metal,0,y,-.301,3.223,.117,.062,brass)
      p(k.star,metal,0,2.812,-.136,.49,.753,.107,brass,PI)
    }
    if(shattered){
      p(plane,wood,0,2.876,.118,3,3.391,1,ink)
      shards.forEach((g,j)=>p(g,metal,0,2.876,.17,1.476,1.668,1,[silver,0x507ec5,0x99acd8][j]))
      p(k.star,m.glow,.201,3.03,.221,.088,.162,.085,ice)
      for(let j=0;j<9;j++){
        const a=tau*j/9,h=.614+.227*sin(j*13)
        p(crystal,metal,.23+h*sin(a),3.03+h*cos(a),.28,.067,.188,.044,j%2?gilt:silver,0,0,-a)
      }
    }else{
      p(plane,m.artworks[p.east?0:2],0,2.876,.123,3,3.386,1,pearl)
      p(k.slab,wood,0,1.076,.3,3.696,.129,.56,walnut)
      p(bead,wood,-.842,1.173,.343,.523,.045,.228,pearl)
      for(let j=-2;j<=2;j++)p(bead,wood,-.842+j*.164,1.222,.343+.072*cos(j*2),.067,.029,.057,[ink,lapis,velvet,walnut,gilt][j+2])
      p(drum,metal,1.224,1.43,.317,.183,.597,.183,brass)
      for(let j=-1;j<=1;j++){
        p(drum,wood,1.224+j*.104,1.947,.317,.041,.789,.041,ebony,0,0,-j*.284)
        p(crystal,wood,1.224+j*.236,2.361,.317,.068,.163,.069,j?velvet:lapis,0,0,-j*.284)
      }
    }
  }
  const dome=rings([[0,.563],[.12,.551],[.36,.426],[.5,.218],[.551,.071]],14,7)
  function cloche(p,id){
    table(p)
    p(k.slab,wood,0,1.154,0,3.82,.041,1.927,velvet)
    for(const s of sides){
      p(drum,metal,.777*s,1.238,0,.633,.084,.633,gilt)
      if(id===46||id===22||id===49){
        p(bead,wood,s*.777,1.571,.03,.392,.314,.393,pearl)
        p(ring,metal,s*1.117,1.594,.03,.183,.218,.92,gilt)
        p(drum,metal,s*.777,1.873,.03,.265,.069,.265,brass)
        p(drum,wood,s*.446,1.74,.03,.073,.404,.073,pearl,0,0,s*.71)
      }else{
        p(dome,metal,s*.777,1.282,.016,1,1,1,silver)
        p(drum,metal,s*.777,1.324,.016,.592,.068,.591,brass)
      }
      p(bead,metal,s*.777,1.918,.016,.094,.115,.094,gilt)
      p(drum,wood,s*1.554,1.316,.524,.123,.246,.123,pearl)
      p(disc,wood,s*1.554,1.444,.524,.107,.107,1,walnut,0,-q)
      candle(p,1.58*s,1.165,-.621,.71)
    }
    p.light(2.28)
  }
  function cabinet(p,id){
    const x=1.83
    pedestal(p,2.019,.57,.762)
    for(const s of sides){
      p(k.ogive,wood,s*.903,.52,-.431,.913,5.143,.25,ebony)
      p(k.ogive,wood,s*.903,.69,-.397,.807,4.768,.128,velvet)
      p(k.giltRib,metal,s*.903,.55,-.277,.918,5.09,.144,brass)
      p(k.clusteredPier,metal,s*x,.492,-.376,.119,3.278,.083,gilt)
      p(k.star,metal,s*.904,4.82,-.207,.213,.367,.114,gilt)
      p(k.garnet,m.glow,s*x,3.664,-.156,.129,.716,.166,warm)
      p(k.abacus,metal,s*x,.583,-.368,.163,.247,.189,brass)
      if(!p.wall){
        p(k.giltRib,metal,s*.903,.526,-.699,.902,5.12,.133,gilt,PI)
        p(k.star,metal,s*.903,3.968,-.707,.321,.622,.143,gilt,PI)
        p(k.pennon,wood,s*.903,.979,-.71,.437,2.242,.109,id===93?lapis:velvet,PI)
        p(k.sun,metal,s*.903,2.479,-.735,.366,.397,.132,gilt,PI)
      }
      if(id!==93){
        for(let j=-1;j<=1;j++){
          const u=.916*s+j*.364
          p(cube,wood,u,2.478,0,.084,3.012,.076,ebony)
          p(cube,metal,u+.02,1.29,.051,.112,.399,.043,brass)
          p(cube,metal,u+.113,2.478,0,.022,2.931,.032,silver)
          for(const y of [1.012,3.957])p(k.slab,metal,u+.045,y,0,.243,.134,.121,gilt)
        }
      }
    }
    if(id===93)strings(p,id,true)
    p.light(3.54)
  }
  function vane(p,id){
    pedestal(p,1.141,.752,.993)
    p(k.clusteredPier,metal,0,.721,0,.174,5.771,.173,gilt)
    p(k.pinnacle,metal,0,6.36,0,.187,1.27,.218,brass)
    for(let j=-1;j<=1;j++){
      const y=3.434+j*.984,a=j*.536
      p(drum,metal,0,y,0,.068,4.088,.073,brass,a,0,q)
      for(const s of sides)p(bead,metal,s*1.888*cos(a),y,-s*1.888*sin(a),.171,.174,.178,gilt)
    }
    p(k.pinion,metal,.12,4.597,.048,1.356,1.449,.999,pearl)
    p(k.moon,metal,-.865,5.133,0,.73,.733,.487,gilt)
    pendant(p,0,2.43,.379)
    p.light(2)
  }

  return {votive,bouquet,fan,dial,rack,lyre,orrery,divan,canopy,herald,muse,swan,book,vanity,
    keyboard,gantry,hourglass,kiln,umbrella,workbench,easel,cloche,cabinet,vane}
}
