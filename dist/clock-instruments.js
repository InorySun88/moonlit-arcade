import {Color,OctahedronGeometry,TorusGeometry} from './vendor/three.js'
import {spindle,link,enamel,dialFace,rim} from './clock-details.js'
import {PI,sin,cos,tau,tube} from './geometry.js'

const q=PI/2,sides=[-1,1]
const iron=0x322d3f,gold=0xffcc78,brass=0xb47238,copper=0xd8653d,silver=0xd6deed
const walnut=0x622b23,oak=0x934830,navy=0x121d42,wine=0x9a1435,teal=0x18636a
const ice=new Color(.38,1.57,3.95),fire=new Color(4.5,1.34,.25),rose=new Color(4,.16,.33)
const hoop=new TorusGeometry(1,.029,5,32)
const facet=new OctahedronGeometry()
const plume=tube([[0,0,0],[.038,.27,-.19],[.09,.39,-.58],[.128,.24,-.87],[.141,-.044,-1.03]],.088,6,9)

// All measurements are relative to the centre of one unoccupied four-bay junction.
// Keep the contact patch inside the 2.6 m shoulders beside each walking line.
export function instrument({layout,kit:k,m,cube,disc,drum,cap,flame},p,name,id){
  const metal=m.bronze
  const silk=enamel(layout.zones.get(id))
  const glow=layout.zones.get(id).kind==='water'||id>=79&&id<=85||id===46?ice:fire
  const bar=(x,y,z,w,h,d,c=gold,a=0)=>p(cube,metal,x,y,z,w,h,d,c,0,0,a)
  const wood=(x,y,z,w,h,d,c=walnut,a=0)=>p(k.slab,m.plain,x,y,z,w,h,d,c,0,0,a)
  const shaft=(x,y,z,r,h,c=brass,a=0)=>p(spindle,metal,x,y,z,r,h,r,c,0,0,a)
  const jewel=(x,y,z,r,c=glow)=>p(facet,m.glow,x,y,z,r,1.83*r,r,c)
  const discAt=(x,y,z,r,c)=>p(disc,m.plain,x,y,z,r,r,1,c)
  const ring=(x,y,z,r,c=gold)=>p(rim,metal,x,y,z,r,r,1,c)
  const wheel=(x,y,z,r,c=brass)=>p(k.ratchet,metal,x,y,z,r*2.39,r*2.39,r*2,c)
  const finial=(x,y,z,r)=>p(k.pinnacle,metal,x,y,z,r,r*3.62,r,gold)
  function steps(w,d){
    p(k.plinth,m.edge,0,0,0,w,.24,d,iron)
    p(k.plinth,metal,0,.24,0,w-.12,.09,d-.12,brass)
    p(k.plinth,m.edge,0,.33,0,w-.19,.28,d-.19,silver)
    bar(0,.59,d-.19,2*w-.47,.045,.054)
  }
  function pillar(x,h,z=-.68){
    p(k.clusteredPier,metal,x,.61,z,.174,h-.61,.19,iron)
    for(const y of [.76,1.18,h-.26,h])shaft(x,y,z,.24,.123,gold)
    finial(x,h+.06,z,.23)
  }
  function frame(h,w=1.91,z=-.68){
    for(const s of sides){
      pillar(w*s,h,z)
      bar(s*(w-.43),h-.49,z,1.42,.14,.15,brass,s*.79)
    }
    wood(0,h,z,w*2+.34,.28,.41)
    bar(0,h+.124,z,w*2+.5,.067,.46)
    bar(0,h-.109,z+.21,w*2,.047,.045,brass)
  }
  function pennant(x,top,z,w,h,c=silk,crest=k.moon){
    bar(x,top,z,w*2+.29,.081,.11)
    p(k.pennon,metal,x,top-h,z,w,h,.51,gold)
    p(k.pennon,m.plain,x,top-h+.12,z+.036,w-.057,h-.16,.5,c)
    p(crest,metal,x,top-.4*h,z+.083,w*.63,w*.73,.18,gold)
    for(const s of sides)p(k.star,metal,x+s*w*.41,top-.68*h,z+.084,.084,.13,.09,gold)
  }
  function candle(x,y,z,h){
    shaft(x,y+.06,z,.164,.12,brass)
    p(drum,m.plain,x,y+.12+h*.5,z,.072,h,.072,0xf7e0b1)
    p(flame,m.glow,x,y+h+.23,z,.061,.18,.061,fire)
  }
  const face=(x,y,z,r,color=silk,reverse=false,blank=false)=>dialFace(p,m,cube,disc,id,x,y,z,r,color,glow,reverse,blank)
  function chain(x,y,z,end){
    shaft(x,(y+end)/2,z,.036,end-y,iron)
    const n=Math.ceil((end-y)/.32)
    for(let i=0;i<n;i++)p(link,metal,x,y+(i+.5)*(end-y)/n,z,.29,(end-y)/n,.25,gold,i*q)
  }
  function feather(x,y,z,s,w,h,c,a=0){
    p(s>0?k.pinion:k.leftPinion,metal,x,y,z,w,h,.31,c,0,0,a)
    p(s>0?k.rachis:k.leftRachis,metal,x,y,z+.115,w,h,.193,gold,0,0,a)
  }
  function drumRoll(x,y,z,width,r,tint){
    shaft(x,y,z,r,width,tint,q)
    for(const s of sides){
      shaft(x+s*width*.5,y,z,r*1.14,.155,brass,q)
      shaft(x+s*(width*.5-.19),y,z,r*1.024,.063,gold,q)
    }
  }
  function basin(x,y,z,r){
    p(k.basin,metal,x,y,z,r,r,r,brass)
    p(disc,m.tide,x,y+.86*r,z,r,r,1,ice,0,-q)
    p(hoop,metal,x,y+.9*r,z,r*1.09,r*1.09,r,gold,0,q)
  }
  function rosette(x,y,z,r){
    for(let i=0;i<10;i++){
      const a=i*PI/5
      p(facet,metal,x+sin(a)*.61*r,y+cos(a)*.61*r,z,.22*r,.52*r,.14*r,i%2?copper:gold,0,.23,-a)
    }
    jewel(x,y,z+.15,r*.23,rose)
  }
  switch(name){
    case 'crates': case 'blankets': case 'spares': {
      const supplies=name==='blankets'
      steps(2.09,1.13)
      for(const [x,y,z,w,h] of [[-.91,.61,-.04,1.83,1.046],[.97,.61,0,1.63,.83],[-1.03,1.67,.04,1.33,.819]]){
        wood(x,y+h/2,z,w,h,1.51,supplies?oak:walnut)
        for(const s of sides){
          wood(x,y+h/2,z+.766,Math.hypot(w,h)*.87,.134,.092,oak,s*Math.atan2(h,w))
          bar(x+s*(w*.5-.131),y+h/2,z,.082,h+.051,1.583,brass)
          bar(x,y+h/2+s*(h/2-.092),z,w+.02,.083,1.538,gold)
        }
      }
      if(supplies){
        for(let j=0;j<3;j++){
          wood(.91,1.598+j*.258,.03,1.39,.254,1.43,j%2?silver:silk)
          for(const s of sides)bar(.91+s*.501,1.713+j*.258,.03,.052,.049,1.47,gold)
        }
      }else if(name==='spares'){
        for(let j=0;j<3;j++)p(k.ratchet,metal,.96,1.56+j*.186,.072,1.69,1.69,1.47,j%2?brass:silver,0,q)
        shaft(.96,1.814,.072,.115,.781,iron)
        drumRoll(-.91,2.812,0,1.106,.302,copper)
      }else{
        for(const x of [-1.26,-.63])p(k.urn,metal,x,2.487,0,.917,1.23,.9,brass)
        p(k.escutcheon,metal,.946,.817,.84,.278,.461,.133,gold)
      }
      return [2.1,1.14,3.23]
    }
    case 'ledger': case 'urns': case 'shield': {
      const armory=name==='shield'
      steps(2.25,1.27)
      for(const side of sides){
        p(k.clusteredPier,metal,side*1.48,.614,0,.188,.824,.771,brass)
        wood(side*1.41,1.016,0,1.54,.14,.42,walnut,-side*.49)
      }
      wood(0,1.458,0,4.11,.21,1.982)
      bar(0,1.513,1.014,4.093,.076,.094,gold)
      if(armory){
        for(const s of sides)pillar(s*1.663,3.329,-.171)
        for(const y of [1.917,2.951])wood(0,y,-.229,3.47,.184,.27)
        for(let j=-1;j<=1;j++){
          const x=j*1.157
          p(k.escutcheon,metal,x,1.572,.034,.56,1.599,.16,gold)
          p(k.escutcheon,m.plain,x,1.636,.079,.49,1.469,.167,silk)
          p(id===65?k.star:id===75?k.sun:k.moon,metal,x,2.482,.113,.321,.335,.196,gold)
        }
        shaft(0,1.672,.713,.061,3.293,brass,q)
        p(facet,metal,1.463,1.682,.71,.584,.099,.191,silver)
      }else if(name==='urns'){
        for(const j of [-2,-1,0,1,2]){
          const x=j*.73,h=2.956-.69*Math.abs(j),r=j===0?1.61:1.197
          p(k.urn,metal,x,1.572,0,r,h,r,j%2?brass:0x256697)
          shaft(x,1.572+h*.561,0,.18*r,.098,gold)
          jewel(x,1.572+h*.591,.012,.096,ice)
        }
        for(const s of sides)for(let i=0;i<3;i++)p(k.cup,metal,s*(1.32-.351*i),1.569,.733,.749,.644,.754,silver)
      }else{
        wood(0,1.607,.023,2.12,.095,1.23,iron)
        for(const s of sides){
          const x=s*.49
          wood(x,1.705,.063,.97,.111,1.122,0xf5d499,s*.074)
          for(let j=-3;j<=3;j++)bar(x,1.774,.064+j*.123,j%3?.762:.533,.019,.026,walnut,s*.074)
          candle(s*1.713,1.565,-.58,.569)
        }
        p(k.urn,metal,1.38,1.564,.19,.672,.73,.683,iron)
        feather(1.38,1.946,.193,1,.218,1.287,gold,-.363)
        for(let j=0;j<3;j++)shaft(-1.23,1.722,.552-j*.339,.136,.816,0xf8dfa5,q)
        p(k.plinth,m.plain,0,.61,.946,.464,.508,.338,walnut)
        p(k.plinth,m.plain,0,1.118,.946,.523,.161,.389,silk)
      }
      return [2.26,1.35,armory?4.25:3.63]
    }
    case 'prism': case 'brazier': {
      const crystal=name==='prism',cold=crystal?ice:fire
      const hue=crystal&&[44,45,47,71,83].includes(id)?rose:cold
      steps(1.161,1.161)
      shaft(0,1.438,0,.459,1.687,iron)
      for(const h of [.69,1.09,2.21])shaft(0,h,0,.702,.158,brass)
      for(let i=0;i<8;i++){
        const a=i*PI/4
        shaft(.48*sin(a),1.486,.48*cos(a),.049,1.58,gold)
      }
      p(k.basin,metal,0,2.184,0,.851,.583,.851,brass)
      if(crystal){
        p(k.garnet,m.glow,0,2.489,0,.321,1.956,.393,hue)
        for(let j=0;j<6;j++){
          const a=j*PI/3
          p(k.garnet,m.glow,.33*sin(a),2.518,.33*cos(a),.196,j%2?.941:1.324,.233,hue,a,.345)
        }
      }else{
        for(let j=0;j<7;j++){
          const a=j*2*PI/7
          candle(.62*sin(a),2.483,.62*cos(a),.427+.25*cos(3*a))
        }
        p(flame,m.flame,0,3.119,0,.361,.868,.359,fire)
      }
      return [1.17,1.17,4.48]
    }
    case 'lances': {
      steps(2.5,1.29)
      frame(5.77,2.02,-.54)
      pennant(0,5.68,-.39,1.66,3.78,silk,k.moon)
      for(const a of [-1,1]){
        const y=1.51+a*.326
        shaft(0,y,.42,.069,3.81,gold,q)
        p(facet,metal,1.78*a,y,.42,.68,.196,.14,silver)
        for(const t of [1.29,1.54,-1.63])shaft(t*a,y,.42,.117,.12,brass,q)
        bar(a*1.07,1.26,.42,.15,1.38,.29,iron)
        p(k.thorn,metal,a*.2,3.64,-.34,1.19*a,1.08,.16,brass)
      }
      return [2.51,1.31,6.7]
    }
    case 'guards': case 'starlance': case 'forkguard': case 'blackguard':
    case 'sunglave': case 'eclipselance': case 'moonlance': case 'twins': case 'darklance':
    case 'royalguard': case 'amber': case 'needles': case 'drop': case 'escapefork': {
      const dark=name==='darklance'||name==='blackguard',fork=name==='forkguard'||name==='escapefork'
      const inverted=name==='drop',count=name==='needles'?4:3
      const color=dark?0x151326:silk
      steps(2.43,1.07)
      frame(5.6,2,-.35)
      for(const y of [1.07,2.52,4.62])wood(0,y,-.061,3.99,.17,.31)
      for(let i=-count;i<=count;i++){
        const x=i*1.62/count,H=5.52-.37*Math.abs(i),y=inverted?6.4-H:H
        shaft(x,inverted?(5.64+y)/2:(.65+y)/2,.18,.051,inverted?5.64-y:y-.65,dark?iron:brass)
        for(const v of [1.16,2.56,y])shaft(x,v,.18,.086,.19,gold)
        if(fork){
          bar(x,y,.18,.37,.089,.13)
          for(const s of sides)bar(x+s*.16,y+.33,.18,.062,.72,.11,silver)
        }else{
          p(facet,metal,x,y+(inverted?-.28:.3),.17,.135,.52,.123,dark?iron:silver)
          if(name==='moonlance'||name==='twins'&&i>0)p(k.moon,metal,x,y+.11,.26,.246,.25,.34,silver,0,0,q)
          if(['sunglave','eclipselance'].includes(name)||name==='twins'&&i<=0){
            p(k.sun,metal,x,y+.13,.25,.251,.259,.17,gold)
            if(name==='eclipselance')discAt(x+.042,y+.13,.31,.161,iron)
          }
          if(name==='starlance')p(k.star,metal,x,y+.31,.34,.275,.358,.34,gold)
          if(name==='amber')jewel(x,y+.22,.31,.113,fire)
          if(name==='starlance')jewel(x,y+.31,.38,.077,ice)
          if(dark||name==='royalguard')feather(x,y-.059,.16,1,.264,.49,dark?navy:copper)
        }
        if(i%2&&!inverted&&count===3){
          p(k.pennon,metal,x+.152,y-1.2,.26,.149,1.18,.36,gold,0,0,.129)
          p(k.pennon,m.plain,x+.143,y-1.099,.297,.112,1.038,.36,color,0,0,.129)
        }
      }
      if(!inverted&&count===3)for(const i of [-1,0,1]){
        const x=i*1.03
        p(k.escutcheon,metal,x,1.22,.46,.47,1.39,.15,gold)
        p(k.escutcheon,m.plain,x,1.28,.504,.412,1.27,.15,color)
        p(name==='royalguard'?k.crownMark:name==='starlance'?k.star:k.moon,metal,x,1.97,.56,.24,.31,.14,gold)
      }
      if(name==='starlance'){
        for(const j of [-1,0,1]){
          const r=j?.646:1.109,x=j*1.381,y=j?5.89:6.82
          shaft(x,(y+5.6)/2,-.34,.063,y-5.6,iron)
          wheel(x,y,-.18,r)
          discAt(x,y,-.032,.802*r,navy)
          ring(x,y,-.021,.81*r)
          for(let i=0;i<4;i++)bar(x,y,.009,.064*r,r*1.53,.049,brass,i*PI/4+.392)
          ring(x,y,.037,.417*r)
          p(k.star,metal,x,y,.047,r*.54,r*.61,.17,silver)
          jewel(x,y,.094,r*.113,ice)
        }
      }
      if(name==='amber'){
        ring(0,3.115,.396,.573)
        p(k.garnet,m.glow,0,2.67,.45,.31,.86,.31,fire)
        for(const s of sides)p(k.grilleSpike,metal,0,3.113+.47*s,.397,.73,.62,.71,gold,0,0,s>0?0:PI)
      }
      if(name==='darklance'){
        rosette(0,3.28,.41,.64)
        for(const s of sides)rosette(s*1.03,2.138,.596,.231)
      }
      if(name==='eclipselance')for(const s of sides){
        shaft(s*1.823,3.606,.392,.039,1.981,gold)
        p(k.lampBell,metal,s*1.823,2.85,.394,1.029,1.67,1.029,brass)
        jewel(s*1.823,2.772,.394,.091)
      }
      return [2.44,1.08,name==='starlance'?7.96:6.57]
    }
    case 'sentry': case 'armor': case 'wings': case 'raven': case 'swallow': {
      const sentry=name==='sentry',armor=sentry||name==='armor'||name==='wings',black=name==='raven'||id===42||id===83
      const steel=black?0x434559:name==='wings'?0xbb8253:sentry?0x777992:0x9faecb
      steps(2.38,1.46)
      if(armor){
        // The cheek plates sit below the helmet. Align the slit with the
        // upper edge of the visor and let the skirt overlap the greaves.
        for(const s of sides){
          const x=s*.379
          shaft(x,1.59,0,.194,1.91,iron)
          p(k.helm,metal,x,.61,.136,.167,.295,.317,steel)
          p(k.gorget,metal,x,.88,0,.167,.573,.164,steel)
          p(k.helm,metal,x,1.71,.11,.187,.256,.219,brass,0,q)
          p(k.escutcheon,metal,x,1.96,.241,.216,.663,.129,steel)
          for(const y of [.93,1.58,1.98,2.36])p(k.binding,metal,x,y,0,.243,.058,.254,gold)
          shaft(s*.948,3.15,.02,.158,1.382,iron)
          shaft(s*.956,2.92,.051,.204,.74,steel)
          for(const y of [2.55,3.2])p(k.binding,metal,s*.943,y,.05,.224,.067,.228,gold)
          for(const y of [3.55,3.78]){
            p(k.pauldron,metal,s*.859,y,0,.24,.229,.281,steel,0,0,.27*s)
            p(k.binding,metal,s*.859,y,0,.347,.053,.449,brass,0,0,.27*s)
          }
          p(k.helm,metal,s*.965,2.63,.135,.14,.277,.149,iron,0,0,PI)
          if(sentry){
            shaft(s*1.61,2.71,0,.063,4.317,gold)
            p(k.grilleSpike,metal,s*1.61,4.819,0,1.57,1.92,1.57,silver)
            p(k.pennon,m.plain,s*1.61,3.29,.036,.247,1.37,.3,silk)
          }
        }
        shaft(0,4.21,0,.29,.831,iron)
        for(const [g,y,tint] of [[k.cuirass,2.33,steel],[k.fauld,2.74,iron],[k.breastplate,3.09,steel],
          [k.gorget,3.76,brass],[k.cheek,4.27,iron],[k.visorLip,4.27,gold],[k.helm,4.703,steel]]){
          p(g,metal,0,y,0,.283,.281,.282,tint)
        }
        for(const [y,r] of [[2.32,.632],[2.76,.541],[3.11,.576],[4.26,.419],[4.7,.39]])
          p(k.binding,metal,0,y,.036,r,.061,r*.938,gold)
        p(k.visorSlit,m.plain,0,4.627,.048,.294,.56,.29,0x090920)
        p(k.visorSlit,m.glow,0,4.65,.073,.247,.268,.283,glow)
        p(k.crest,metal,0,4.73,0,.298,.303,.323,gold,q)
        p(plume,m.plain,0,5,0,1,1,1,black?navy:wine)
        p(k.escutcheon,m.plain,0,2.99,.671,.399,.907,.097,silk)
        p(id===65?k.star:k.moon,metal,0,3.557,.727,.208,.246,.207,gold)
        if(!sentry)p(k.pennon,m.plain,0,.78,-.437,.928,3.07,.81,silk)
      }else{
        pillar(0,5.67,0)
        p(k.garnet,metal,0,2.51,0,.59,2.5,.82,steel)
        p(k.ravenBill,metal,0,4.26,.16,.51,.55,.52,gold)
        for(const s of sides){
          jewel(s*.17,4.61,.55,.07)
          pennant(s*.75,3.51,-.55,.41,2.8,black?iron:wine,k.star)
        }
      }
      if(!sentry&&name!=='armor')for(const s of sides)for(let j=0;j<4;j++)
        feather(.28*s,3.61-j*.187,-.73+j*.097,s,.317,3.21-j*.359,black?iron:j%2?gold:brass,-s*(.441+j*.273))
      return [2.39,1.46,name==='armor'?6.13:6.8]
    }
    case 'belfry': case 'carillon': case 'echo': case 'striker': case 'nightbell':
    case 'clapper': case 'corona': {
      const many=name==='carillon'||name==='nightbell',big=name==='belfry'||name==='corona'
      steps(2.48,1.38)
      frame(5.21,1.93,0)
      p(k.archivolt,metal,0,5.19,.069,1.95,2.33,.34,brass)
      p(k.giltRib,metal,0,5.19,.21,1.95,2.33,.064,gold)
      if(name==='corona'||name==='nightbell'){
        discAt(0,6.02,.1,.72,navy)
        p(hoop,m.glow,0,6.02,.15,.724,.724,1,glow)
        if(name==='nightbell')p(k.moon,metal,0,6.02,.23,.54,.54,.17,silver)
      }else face(0,6.02,.052,.69)
      const bells=big||name==='striker'?1:many?5:3
      for(let j=0;j<bells;j++){
        const x=(j-(bells-1)*.5)*3.48/bells
        const y=big?1.61:1.78+Math.abs(x)*.55,r=big?1.16:Math.min(1.02,1.39/bells)
        shaft(x,3.45,0,.054,3.51,iron)
        p(k.lampBell,metal,x,y,0,2.85*r,6.21*r,2.85*r,brass)
        for(const v of [0,.17])p(hoop,metal,x,y+r*v,0,r*(.94-v*.82),r*(.94-v*.82),r*1.34,gold,0,q)
        p(k.garnet,metal,x,y-.46,0,.167,.66,.21,gold)
        jewel(x,y-.33,.13,.089)
      }
      if(name==='striker')for(const s of sides){
        bar(s*1.37,2.11,.92,.11,2.74,.12,brass,s*.23)
        drumRoll(1.04*s,3.39,.93,.7,.25,iron)
      }
      if(name==='echo')for(const s of sides)p(k.trumpet,metal,s*1.69,1,.63,.78,1.53,.76,gold,0,.49)
      return [2.49,1.39,7.69]
    }
    case 'float': case 'waterclock': case 'valve': case 'channel': case 'measure':
    case 'filter': case 'cooler': case 'glass': case 'scale': {
      const filter=name==='filter',valve=name==='valve',snow=name==='channel'
      steps(2.38,1.99)
      for(const s of sides)p(k.clusteredPier,metal,s*1.74,.61,-.88,.15,4.11,.14,snow?silver:brass)
      drumRoll(0,4.66,-.88,3.56,.19,snow?silver:brass)
      if(filter){
        for(let j=0;j<4;j++){
          const y=.75+j*.82,z=.98-j*.51
          wood(0,y,z,3.67,.34,.96,oak)
          p(cube,m.edge,0,y+.18,z,3.48,.051,.89,0xffd395)
          for(const s of sides){
            bar(0,y+.15,z+s*.47,3.78,.25,.068,brass)
            bar(s*1.86,y+.12,z,.1,.32,1.06,brass)
            bar(s*1.7,y-.24,z,.14,.48,.77,iron)
          }
          for(let x=-1.42;x<1.5;x+=.46)bar(x,y+.128,z+.52,.11,.084,.036,iron)
        }
        for(const s of sides)p(drum,m.tide,s*1.32,4.05,-.86,.058,1.22,.058,ice)
      }else if(snow||name==='waterclock'){
        for(let j=0;j<3;j++){
          const y=.65+1.25*j,z=.41-.64*j,r=1.24-.27*j
          if(j)shaft(0,(.62+y)/2,z,.231,y-.62)
          basin(0,y,z,r)
          p(drum,m.tide,0,y+.85*r+.53,z-.12,.07,1.16,.07,ice)
          if(snow)for(let i=-2;i<=2;i++)p(cap,m.edge,i*.39*r,y+.38*r,z+.84*r,.109,.91+.19*cos(i*4),.117,silver,0,PI)
        }
        if(snow)bar(0,5.01,-.91,3.9,.31,.53,silver)
        else face(0,5.24,-.71,.89,teal)
      }else{
        for(let j=-2;j<=2;j++){
          const x=j*.648,h=3.19-.52*cos(j*1.42+id),wet=name!=='cooler'
          shaft(x,2.71,-.78,.213,3.82,wet?iron:brass)
          if(wet)p(drum,m.tide,x,.77+h/2,-.67,.162,h,.16,ice)
          for(const y of [.83,1.12,4.2,4.57])shaft(x,y,-.73,.28,.135,gold)
          if(wet){
            for(let i=0;i<7;i++)bar(x+.12,1.43+i*.36,-.49,i%2?.088:.174,.029,.042,silver)
            p(facet,metal,x,h+.65,-.55,.26,.32,.26,0xe78b41)
          }
        }
        if(name==='cooler')for(let j=0;j<4;j++)drumRoll(0,1.19+j*.6,.31,3.14,.23,j%2?brass:silver)
        else if(valve)for(const s of sides){
          shaft(s*.99,1.45,.34,.19,1.7,iron)
          p(hoop,metal,s*.99,2.36,.56,.89,.89,2.7,copper)
          for(let j=0;j<4;j++)bar(s*.99,2.36,.56,.093,1.78,.116,brass,j*PI/4)
          p(drum,metal,s*.99,2.36,.56,.17,.45,.17,gold,0,q)
        }else{
          basin(0,.63,.31,.99)
          if(name==='float')p(facet,metal,0,1.54,.22,.56,.49,.56,copper)
          if(name==='scale'||name==='measure'){
            for(const s of sides){
              shaft(1.51*s,1.91,.28,.09,2.56,brass)
              face(1.51*s,3.28,.21,.47,silver)
            }
            p(drum,m.tide,0,2.2,-.3,.068,1.46,.068,ice)
          }
        }
      }
      return [2.4,2,6.22]
    }
    case 'counterflow': {
      steps(2.49,1.45)
      frame(6.43,2.04,-.43)
      face(0,5.2,-.54,1.93,silk,true)
      for(const side of sides){
        chain(1.62*side,1.51,0,6.49)
        shaft(1.62*side,1.71,0,.241,1.42,iron)
        for(const y of [1.15,2.27])shaft(1.62*side,y,0,.285,.118,gold)
        p(k.archivolt,metal,0,1.34,side*.14,1.91,6.26,.17,brass)
      }
      chain(0,2.76,.46,6.47)
      p(hoop,metal,0,2.32,.5,1.23,1.23,1.98,gold)
      for(const s of sides)p(cap,metal,0,2.32+s*.51,.51,1.131,1.02,1.13,gold,0,s<0?PI:0)
      p(k.sun,metal,0,2.32,1.34,.59,.59,.19,brass)
      jewel(0,2.32,1.411,.155)
      return [2.5,1.52,7.95]
    }
    case 'pendulum': case 'reverse': case 'hoist': case 'latch': case 'ballast':
    case 'hourglass': case 'lag': case 'aviary': case 'oblivion': {
      steps(2.42,1.74)
      const cage=name==='aviary'||name==='oblivion',clock=name==='pendulum'||name==='reverse'||name==='lag'
      frame(6.48,1.93,-.09)
      if(clock){
        face(0,5.34,-.21,1.63,silk,name==='reverse')
        p(hoop,metal,0,5.34,-.21,1.68,1.68,2,gold)
        for(const s of sides)p(k.giltRib,metal,0,5.26,s*.26,1.87,2.37,.22,brass,s===1?0:PI)
        const a=name==='reverse'?-.24:name==='lag'?.16:0
        bar(1.72*sin(a),3.64,.06,.126,3.55,.161,gold,a)
        const x=3.4*sin(a)
        discAt(x,2,.14,.87,brass)
        ring(x,2,.18,.86)
        p(k.sun,metal,x,2,.25,.65,.65,.31,gold)
        jewel(x,2,.36,.16)
        if(name==='reverse')for(const s of sides)p(k.moon,metal,s*1.4,3.27,0,.31,.31,.21,silver,0,0,-s*q)
        if(name==='lag')face(-1.1,1.52,.46,.58,silver)
      }else if(cage||name==='hourglass'){
        chain(0,5.83,0,6.5)
        for(const y of [1.43,5.62])shaft(0,y,0,1.49,.27,brass)
        if(cage){
          for(let i=0;i<16;i++){
            const a=i*PI/8
            shaft(1.38*cos(a),3.52,1.38*sin(a),.047,4.17,gold)
            if(i%2===0)bar(.69*cos(a),5.97,.69*sin(a),.073,.58,.084,brass)
          }
          if(name==='aviary'){
            for(const s of sides)feather(0,3.19,.26,s,.85,1.31,gold)
            jewel(0,3.23,.24,.25)
          }else p(k.moon,metal,0,3.54,0,.94,.98,1.29,silver)
          p(cap,metal,0,5.99,0,1.47,.64,1.47,brass)
        }else{
          for(const s of sides){
            p(cap,m.plain,0,3.52+s*.95,0,1.1,1.98,1.1,0xebb964,0,s===1?PI:0)
            shaft(1.32*s,3.51,0,.083,4.19,gold)
          }
        }
      }else{
        drumRoll(0,5.62,0,3.11,.49,iron)
        for(const s of sides)wheel(s*1.63,5.61,.23,.68)
        for(let i=-1;i<=1;i++){
          const x=i*1.13,h=name==='hoist'?1.21:1.74+.47*cos(i*2+id)
          chain(x,h+.61,.56,5.89)
          if(name==='hoist'){
            wheel(x,1.76,.59,.48)
            shaft(x,2.71,.56,.123,1.82,iron)
          }else{
            shaft(x,h,.57,.36,1.22,name==='latch'?iron:brass)
            for(const s of sides)shaft(x,h+.53*s,.57,.412,.152,gold)
          }
        }
        if(name==='hoist'||name==='latch')drumRoll(0,name==='hoist'?1.18:3.51,.48,3.83,.18,gold)
      }
      return [2.42,1.75,clock?7.73:7.42]
    }
    case 'reeds': case 'pipe': case 'pluck': case 'windpipe': {
      steps(2.43,1.35)
      for(let j=-4;j<=4;j++){
        const x=j*.459,H=name==='windpipe'?4.61+j*.51:6.55-Math.abs(j)*(name==='pluck'?.82:.63)
        shaft(x,.61+H/2,0,.192,H,name==='windpipe'||j%2?silver:brass)
        for(const h of [1.1,2.21,H+.42])shaft(x,h,0,.221,.109,gold)
        bar(x,1.76,.2,.189,.225,.034,iron)
        p(disc,m.plain,x,H+.62,0,.143,.143,1,iron,0,-q)
        if(name==='pluck'){
          bar(x,1.25,.42,.049,1.15,.11,brass,.31)
          shaft(x-.19,1.68,.47,.086,.35,iron)
        }
      }
      drumRoll(0,1.02,.69,3.92,.24,iron)
      wood(0,2.13,-.35,4.36,.37,.23)
      return [2.43,1.35,7.34]
    }
    case 'mill': case 'loom': case 'spool': case 'rack': case 'coil': case 'spring': {
      steps(2.51,1.83)
      const loom=name==='loom',mill=name==='mill',spring=name==='spring'||name==='coil'
      frame(loom?5.24:4.41)
      if(spring){
        const x=name==='spring'?0:-.51
        shaft(x,2.56,.15,.49,3.92,iron)
        for(let i=0;i<11;i++)p(hoop,metal,x,.91+i*.31,.15,1.28,1.28,2.63,i%3?brass:gold,0,q-.087)
        for(const y of [.83,4.16])shaft(x,y,.15,1.36,.114,silver)
        if(name==='coil')wheel(1.23,2.1,.67,.79)
      }else if(name==='rack'){
        for(let i=0;i<4;i++){
          wood(0,.68+i*1.13,0,4.04,.135,1.58)
          for(let j=-1;j<=1;j++)wheel(1.19*j,1.23+i*1.13,i%2?.37:-.19,.53,brass)
        }
      }else if(loom){
        for(const y of [1.22,4.84])drumRoll(0,y,-.36,3.58,.361,oak)
        for(let i=-7;i<=7;i++)bar(.221*i,3.16,-.015,.064,3.61,.024,i%2?silver:brass)
        p(k.pennon,m.plain,0,.88,.06,1.26,2.59,.23,navy)
        feather(-.64,1.67,.16,1,.95,1.33,silver)
        p(facet,metal,.34,3.61,.28,1.59,.177,.19,gold)
      }else{
        const spool=name==='spool'
        for(const y of spool?[2.57]:[1.65,3.24]){
          const r=spool?1.21:.76
          drumRoll(0,y,0,3.42,r,mill?copper:iron)
          if(spool)for(let i=-7;i<=7;i++)shaft(i*.165,y,0,1.229,.149,0x493140,q)
          for(const s of sides){
            shaft(s*1.88,y,0,.21,.68,brass,q)
            p(k.ratchet,mill?m.turn:metal,s*2.09,y,0,r*2.48,r*2.48,2,gold,q)
          }
        }
        if(mill)bar(0,2.27,.68,2.46,.077,2.06,0xe9864a)
        else for(const s of sides)chain(s*.94,.67,1.24,2.57)
      }
      return [2.51,1.84,loom?6.22:5.39]
    }
    case 'differential': case 'shaft': case 'liftgear': case 'brake': case 'driver':
    case 'flywheel': case 'train': case 'roses': case 'brokengear': case 'zodiac': {
      const broken=name==='brokengear',flower=name==='roses',star=name==='zodiac'
      const h=name==='shaft'?6.21:4.44
      steps(2.5,1.56)
      frame(h,1.96,-.77)
      function cog(x,y,z,r,c){
        wheel(x,y,z,r,c)
        discAt(x,y,z+r*.146,r*.72,iron)
        ring(x,y,z+r*.163,r*.799)
        for(let i=0;i<4;i++)bar(x,y,z+r*.176,.09*r,1.56*r,.085,brass,i*PI/4)
        p(drum,metal,x,y,z,.18*r,1.42,.18*r,iron,0,q)
        jewel(x,y,.86,.13)
      }
      if(name==='train'||name==='differential'||name==='shaft'){
        const upper=name!=='differential'
        cog(0,upper?h-.37:1.87,0,1.18,brass)
        for(const s of sides)cog(s*1.21,upper?h-1.88:3.58,.16,.926,name==='shaft'?iron:copper)
        if(name==='shaft')cog(0,2.39,0,1.42,gold)
        for(const s of sides)bar(s*.61,h-1.12,-.56,.27,2.57,.17,iron,s*.62)
      }else{
        const c=name==='driver'?iron:name==='flywheel'?silver:brass
        if(!broken)cog(0,3.51,0,2.08,c)
        else{
          for(let i=0;i<21;i++){
            const a=i*PI/12
            bar(1.81*sin(a),3.51+1.81*cos(a),0,.53,.31,.21,c,-a)
            bar(2.09*sin(a),3.51+2.09*cos(a),0,.19,.26,.23,gold,-a)
            if(i%3===0)bar(.85*sin(a),3.51+.85*cos(a),0,.118,1.75,.18,iron,-a)
          }
          jewel(0,3.51,.17,.42)
        }
        if(name==='brake'){
          bar(.83,4.67,.66,2.68,.24,.27,0xb32027,.49)
          p(facet,metal,1.91,5.24,.66,.3,.3,.31,silver)
          chain(-1.72,.98,.73,4.48)
        }
        if(flower||star)for(let j=0;j<12;j++){
          const a=j*PI/6,x=1.72*sin(a),y=3.51+1.72*cos(a)
          if(flower&&j%2)rosette(x,y,.57,.415)
          else p(k.star,metal,x,y,.51,.168,.26,.19,silver,0,0,-a)
        }
        if(star)p(k.sun,metal,0,3.51,.65,1.14,1.14,.51,gold)
      }
      return [2.51,1.57,h+1.67]
    }
    case 'clockface': case 'master': case 'blank': case 'midnight': case 'copper':
    case 'eclipse': case 'mirror': case 'shadow': case 'calibrate': case 'seal': case 'crescent': {
      const mirror=name==='mirror'||name==='calibrate'
      const blank=name==='blank',master=name==='master'
      steps(2.47,1.43)
      for(const s of sides)pillar(s*2,3.74,-.36)
      p(k.archivolt,m.edge,0,3.71,-.18,1.99,3.15,.43,silver)
      p(k.giltRib,metal,0,3.71,-.101,2.02,3.19,.11,gold)
      p(k.star,metal,0,6.35,-.17,.26,.43,.31,gold)
      for(const y of [.7,1.09,1.46])shaft(0,y,0,1.48-(y-.7)*.62,.37,brass)
      shaft(0,2.03,0,.41,1.64,iron)
      const r=master?1.11:1.85,y=3.65
      if(mirror){
        p(disc,m.glass,0,y,0,1.34,r,1,silver)
        p(rim,metal,0,y,.07,1.37,1.91,1,gold)
        for(const s of sides){
          p(k.volute,metal,s*.14,1.31,.19,1.58,1.26,.21,brass,s===1?0:PI)
          if(name==='calibrate')face(s*1.66,3.13,.39,.667,silver)
          else for(let j=0;j<3;j++)jewel(s*1.56,3.09+.52*j,.03,j===1?.15:.09,ice)
        }
      }else if(['clockface','master','midnight','blank'].includes(name)){
        face(0,y,0,r,blank?0x0b0c19:navy,false,blank)
        if(master)for(let i=0;i<8;i++){
          const a=i*PI/4,x=1.66*sin(a),b=y+1.66*cos(a)
          face(x,b,0,.47,silver)
          bar(x+.087*sin(a),b+.087*cos(a),.13,.035,.23,.054,iron,-a)
        }
        if(name==='midnight'){
          p(k.moon,metal,0,y-.89,.12,.38,.387,.38,silver,0,0,q)
          for(let i=-1;i<=1;i++)jewel(.522*i,y-.86-.33*cos(i*2),.17,.061,ice)
        }
      }else if(name==='crescent'){
        p(k.moon,metal,0,y,.2,1.88,1.88,2.3,silver,0,0,.65)
        p(k.star,m.glow,.38,y+.34,.38,.24,.55,.31,ice)
        ring(0,y,-.12,2.04)
      }else if(name==='seal'){
        discAt(0,y,0,r,0x36161b)
        ring(0,y,.04,r)
        for(const s of sides)bar(0,y,.12,3.93,.17,.21,gold,s*.66)
        wheel(0,y,.31,.72)
        jewel(0,y,.44,.31,rose)
        for(let j=0;j<8;j++)p(link,metal,1.58*sin(j*PI/4),y+1.58*cos(j*PI/4),.16,.42,.45,.32,gold,0,0,-j*PI/4)
      }else{
        const sun=name==='copper'
        for(let j=0;j<24;j++){
          const a=j*PI/12
          p(k.sunRay,metal,0,y,0,j%2?1.78:2.24,1.12,1.78,sun?copper:brass,0,0,a)
        }
        discAt(0,y,.11,1.15,sun?copper:silver)
        if(!sun)discAt(name==='shadow'?-.11:.41,y+.12,.17,1.12,0x0b0d1a)
        else p(k.sun,metal,0,y,.19,.83,.87,.51,gold)
        p(hoop,m.glow,0,y,.16,1.139,1.139,.65,glow)
      }
      return [2.48,1.49,7.06]
    }
    case 'scope': case 'orbit': case 'ruler': case 'minute': case 'gnomon': {
      const scope=name==='scope'||name==='orbit',sundial=name==='gnomon'
      steps(2.36,2.18)
      for(const [y,r] of [[.68,1.93],[.91,1.71],[1.12,1.53]])shaft(0,y,0,r,.22,y===.91?iron:brass)
      if(sundial){
        p(drum,metal,0,2.23,0,2.13,.21,2.13,brass,0,.56)
        shaft(0,1.63,0,.63,.91)
        p(disc,m.plain,0,2.35,.06,2.01,2.01,1,navy,0,-q+.56)
        for(let j=0;j<24;j++){
          const a=j*PI/12
          p(cube,metal,1.76*sin(a),2.377+.935*cos(a),.085-1.49*cos(a),.061,j%3?.33:.51,.072,gold,0,.56-q,-a)
        }
        p(k.thorn,metal,-.108,2.35,.07,1.84,1.47,.211,gold,-q)
        return [2.37,2.18,4.3]
      }
      for(const s of sides)bar(.55*s,2.35,0,.21,2.62,.31,iron,s*.41)
      wheel(0,3.49,.29,1.01)
      p(hoop,metal,0,3.49,0,1.91,1.91,2,gold)
      if(name==='orbit'){
        discAt(0,3.49,-.39,2.03,navy)
        for(let j=0;j<4;j++)p(hoop,metal,0,3.49,-.25,1.86,.51+.29*j,.49,brass,0,0,.57*j)
        for(let i=0;i<15;i++)jewel(1.61*sin(i*2.44),3.49+1.56*cos(i*1.33),-.15,.054,ice)
      }
      if(scope){
        const a=1.01
        for(const [u,r,h,c] of [[0,.29,4.36,iron],[.85,.37,2.53,brass],[2.14,.49,.42,gold],[-2.24,.18,.58,brass],[-2.53,.24,.15,gold],[-.38,.41,.32,gold],[1.63,.42,.14,gold]])
          p(drum,metal,u*sin(a),3.49+u*cos(a),.76,r,h,r,c,0,0,-a)
        p(disc,m.glow,2.36*sin(a),3.49+2.36*cos(a),.76,.379,.379,1,ice,q,a-q)
      }else{
        const a=name==='ruler'?.37:.021
        bar(0,3.49,.51,4.22,.17,.21,gold,a)
        if(name==='ruler')for(let j=-8;j<=8;j++)
          bar(j*.229*cos(a),3.49+j*.229*sin(a),.64,.039,j%4?.24:.41,.046,silver,a)
        for(const s of sides)p(facet,metal,1.71*s*cos(a),3.49+1.71*s*sin(a),.65,.63,.26,.21,gold,0,0,a)
        ring(0,3.49,.67,.33)
      }
      return [2.4,2.18,5.69]
    }
    case 'wind': case 'east': case 'west': case 'crown': {
      const crown=name==='crown',west=name==='west'
      steps(2.42,1.97)
      for(let i=0;i<3;i++)shaft(0,.77+i*.28,0,1.68-.23*i,.29,i%2?brass:iron)
      if(crown){
        shaft(0,2.04,0,.81,1.24,brass)
        for(const y of [2.46,2.81,3.41])shaft(0,y,0,1.69,y===2.81?.57:.17,y===2.81?wine:gold)
        for(let j=0;j<12;j++){
          const a=j*PI/6,x=1.57*sin(a),z=1.57*cos(a)
          p(k.crownMark,metal,x,3.03,z,.59,j%3?1.21:1.89,.3,gold,a)
          jewel(1.78*sin(a),2.97,1.78*cos(a),j%3?.133:.217,rose)
        }
        p(k.garnet,metal,0,2.35,0,1.41,2.48,1.68,wine)
        jewel(0,5.14,0,.29,rose)
        p(k.star,metal,0,5.61,.08,.44,.71,.42,gold)
      }else{
        const s=west?-1:1
        shaft(0,3.74,0,.18,5.39,iron)
        for(const h of [1.6,2.34,4.19,5.49,6.29])shaft(0,h,0,.29,.143,gold)
        p(hoop,metal,0,4.55,-.23,1.64,1.64,1.78,gold)
        bar(0,4.54,.32,4.15,.117,.136)
        p(k.grilleSpike,metal,s*1.46,4.54,.32,2.67,1.8,2.7,gold,0,0,-s*q)
        for(let i=0;i<4;i++)p(k.moonLeaf,metal,-s*(1.19+.21*i),4.54,.36,-s*.56,.68,.13,i%2?gold:silver)
        p(west?k.moon:k.sun,metal,0,4.54,.53,.54,.54,.44,west?silver:gold)
        finial(0,6.4,0,.41)
      }
      return [2.43,1.98,crown?6.32:8.03]
    }
    case 'bed': case 'camp': case 'bunk': case 'shade': {
      const canopy=name==='bed'||name==='shade'
      steps(1.89,2.47)
      for(const s of sides)for(const t of sides){
        const x=s*1.37,z=t*1.94
        pillar(x,canopy?4.09:t<0?3.07:1.37,z)
        if(canopy)p(k.pennon,m.plain,x,1.29,z,.38,2.74,.34,silk,0,0,s*.07)
      }
      if(canopy)wood(0,4.04,0,3.28,.12,4.24,silk)
      for(const y of name==='bunk'?[.72,2.35]:[.72]){
        wood(0,y,0,2.74,.21,4.08)
        wood(0,y+.21,0,2.51,.26,3.91,silver)
        wood(0,y+.38,.61,2.57,.134,2.74,name==='bed'?navy:wine)
        for(const s of sides)wood(s*.571,y+.39,-1.39,1.073,.29,.64,0xf8e7c2)
        for(const z of [-.63,1.82])bar(0,y+.457,z,2.54,.036,.064)
      }
      if(name==='bunk')for(let j=0;j<5;j++)bar(-1.34,.88+j*.354,0,.16,.074,1.6)
      else{
        wood(0,2.05,-1.94,2.73,2.81,.135,silk)
        p(k.moon,metal,0,2.61,-1.81,.48,.48,.33,gold)
        for(const s of sides)p(k.star,metal,s*.79,2.71,-1.81,.164,.27,.19,gold)
      }
      return [1.91,2.48,canopy?5.06:4.03]
    }
    case 'robe': case 'standard': case 'banner': case 'lockers': case 'secret': {
      const casework=name==='lockers'||name==='secret'
      steps(2.44,1.27)
      frame(5.27,2.13,-.32)
      if(casework){
        wood(0,2.92,-.44,4.22,4.63,.45)
        for(let row=0;row<5;row++){
          const y=.66+row*.894
          wood(0,y,.13,4.22,.12,1.06)
          for(let i=-2;i<=2;i++){
            const x=.8*i
            if(name==='secret'){
              if(Math.abs(i)<2&&row<4)continue
              for(let j=-2;j<=2;j++){
                const h=.53+.21*sin(i*7+j+row)
                wood(x+j*.139,y+.08+h/2,.14,.123,h,.59,[navy,oak,teal,wine,iron][j+2])
                bar(x+j*.139,y+.18,.447,.12,.042,.037)
              }
            }else{
              wood(x,y+.46,.13,.745,.71,.94,i%2?walnut:oak)
              bar(x,y+.49,.634,.42,.21,.046,brass)
              bar(x,y+.491,.669,.28,.079,.03,iron)
            }
          }
        }
        if(name==='secret'){
          p(k.ogive,m.plain,0,.61,.75,1.199,3.69,.14,0x100d19)
          p(k.archivolt,metal,0,.61,.79,1.24,3.71,.23,brass)
          face(0,4.08,.81,1.02,silver)
          p(k.escutcheon,metal,0,1.87,.87,.198,.51,.23,gold)
          discAt(0,2.181,.89,.087,iron)
        }
      }else{
        for(let j=-1;j<=1;j++){
          const x=j*1.31
          pennant(x,5.16,.058,.61,4.14-Math.abs(j)*.66,j?silk:wine,name==='standard'?k.crownMark:k.moon)
          if(name==='robe'){
            for(const s of sides)p(k.pauldron,metal,x+s*.41,4.32,.14,.242,.28,.27,silver)
            p(k.gorget,metal,x,4.37,.11,.26,.36,.29,brass)
          }
        }
        p(k.crownMark,metal,0,5.37,-.25,.93,1.03,.25,gold)
      }
      return [2.45,1.28,6.44]
    }
    case 'chart': case 'almanac': case 'files': case 'forkbench': case 'repair':
    case 'etching': case 'toolcart': {
      const chart=name==='chart'||name==='almanac'||name==='etching'
      steps(2.42,1.64)
      for(const s of sides){
        wood(s*1.69,1.16,0,.42,1.19,2.12)
        for(const y of [.81,1.54])bar(1.69*s,y,0,.51,.127,2.17,brass)
      }
      wood(0,1.76,0,4.33,.27,2.33,oak)
      bar(0,1.81,1.17,4.33,.071,.047)
      if(chart){
        const etched=name==='etching'
        wood(0,3.29,-.95,4.02,2.92,.26,etched?teal:navy)
        for(const s of sides){
          bar(1.95*s,3.27,-.76,.093,2.84,.082)
          bar(0,3.27+1.36*s,-.76,3.93,.093,.082)
          p(rim,metal,s*.63,3.32,-.78,1.19,1.11,1,brass,0,0,s*.65)
        }
        let u,v
        for(let j=0;j<23;j++){
          const x=1.69*sin(j*4.5+id),y=3.21+.978*cos(j*3.6)
          if(j&&j%4!==0)bar((x+u)/2,(y+v)/2,-.737,Math.hypot(x-u,y-v),.018,.022,brass,Math.atan2(y-v,x-u))
          p(k.star,j%4?metal:m.glow,x,y,-.689,.079,j%4?.086:.148,.15,j%4?gold:ice)
          u=x;v=y
        }
        if(name==='almanac'){
          for(let j=-2;j<=2;j++){
            discAt(j*.643,3.99,-.638,.234,gold)
            if(j)discAt(j*.684,4.011,-.594,.213,navy)
          }
          for(const s of sides)finial(1.946*s,4.691,-.932,.17)
        }
        if(etched)p(k.sun,metal,0,3.26,-.52,1.07,1.08,.74,copper)
        wood(-.37,1.931,.23,1.87,.05,1.09,0xe1cc9e)
        for(const s of sides)p(drum,metal,-.37+s*.91,1.993,.23,.121,1.26,.121,silver,0,q)
        p(rim,metal,-.37,1.969,.21,.46,.46,1,brass,0,-q)
      }else{
        wood(0,2.94,-.97,4.15,2.14,.21)
        for(const y of [2.27,3.66])bar(0,y,-.759,4.18,.116,.092,brass)
        for(let i=-3;i<=3;i++){
          const x=i*.5
          if(name==='repair'&&Math.abs(i)<2)continue
          bar(x,2.61,-.689,.117,.72,.137,brass)
          if(name==='forkbench')for(const s of sides)bar(x+s*.137,3.38,-.69,.067,.83,.132,silver)
          else bar(x,3.34,-.699,.13+.077*cos(i),.87,.124,silver)
          bar(x,2.97,-.68,.372,.076,.184)
        }
        if(name==='repair')face(0,3.08,-.62,.79,silver)
        for(let i=-1;i<=1;i++){
          p(k.ratchet,metal,.88*i,1.977,i*.29,i?1:1.28,i?1:1.28,.85,i?brass:silver,0,-q)
          shaft(.88*i,2.06,i*.29,.076,.31,gold)
        }
        wood(-1.55,1.99,.29,.113,.11,1.21)
        bar(-1.55,2.01,-.18,.64,.24,.23,silver)
      }
      for(let j=0;j<3;j++)candle(1.58+.22*cos(j*2.1),1.896,.59+.24*sin(j*2.1),.33+j*.13)
      return [2.42,1.65,chart?5.32:4.07]
    }
    case 'hearth': case 'dawn': case 'embers': case 'oil': {
      const hearth=name==='hearth'
      steps(2.42,1.54)
      if(hearth){
        p(k.ogive,m.plain,0,.56,-.11,1.69,3.36,.44,iron)
        p(k.archivolt,m.edge,0,.56,.11,1.68,3.41,.62,silver)
        p(k.giltRib,metal,0,.56,.19,1.63,3.26,.32,gold)
        p(k.abacus,m.edge,0,4.04,-.23,2.19,.52,.91,iron)
        for(let i=-3;i<=3;i++)p(flame,m.glow,i*.276,1.26,.39,.24,.45+.31*cos(i),.32,fire)
        for(const s of sides)wood(0,.84,.71,2.56,.23,.26,walnut,s*.149)
        for(let j=-2;j<=2;j++)candle(j*.61,4.56,.12,.71-.15*Math.abs(j))
        return [2.43,1.54,5.74]
      }
      for(let i=0;i<3;i++){
        const y=.66+i*.98,z=.81-i*.766
        wood(0,(.58+y)/2,z,4.18,y-.57,.81,walnut)
        bar(0,y,z,4.32,.12,.83)
        for(let j=-3;j<=3;j++){
          const x=j*.576
          if(name==='oil'){
            p(k.urn,metal,x,y+.08,z,.78,.79,.86,brass)
            p(flame,m.glow,x,y+.64,z,.08,.17,.082,fire)
          }else candle(x,y+.055,z,.39+.26*cos(j+i))
        }
      }
      for(const s of sides)pillar(s*2.09,4.07,-.84)
      if(name==='dawn'||name==='embers'){
        frame(5.81,1.63,-.91)
        p(k.sun,metal,0,4.32,-.68,1.38,1.37,.72,name==='dawn'?gold:copper)
        jewel(0,4.32,-.53,.37,name==='dawn'?fire:rose)
      }
      return [2.43,1.55,name==='oil'?5.03:6.75]
    }
    default:throw Error('Unknown clock furnishing '+name)
  }
}
