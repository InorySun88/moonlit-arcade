import {PI,sin,cos} from './geometry.js'
import {wood,metal,cloth,stone,glass,light,fire,leaf,rime,oak,walnut,ebony,iron,gold,brass,copper,ivory,velvet,wine,green,ash,coal,sides,half} from './cellar-workshop.js'
import {sideboard,urn,bottleRow} from './cellar-banquet.js'
import {trestle} from './cellar-craft.js'

const teal=0x59918f,hemp=0xb4824b,steel=0xb2bbc3
const aqua=0x38cbc4,frost=0x97e8ff,azure=0x1a747e,cream=0xf7d592,clay=0x995034,tin=0xa4b1b9
const stains=[0x478e85,0x923148,0xc47b2b,0x6c863b,0x509eb7,0x982341]
function valve(b,x,y,z,r){
  const {rim,disc,bar}=b
  rim(x,y,z,r,r,copper)
  for(let i=0;i<4;i++){
    const dx=r*sin(i*PI/4),dy=r*cos(i*PI/4)
    bar(x-dx,y-dy,x+dx,y+dy,z,.053,brass)
  }
  disc(x,y,z,.107,.161,iron)
  disc(x,y,z+.094,.064,.029,gold)
}
function gauge(b,x,y,z,r){
  const {disc,bar,rim}=b
  disc(x,y,z,r,.138,brass)
  disc(x,y,z+.079,.854*r,.029,ivory,0)
  for(let i=-3;i<=3;i++){
    const u=r*sin(i*.724),v=r*cos(i*.724)
    bar(x+u*.624,y+v*.624,x+u*.791,y+v*.791,z+.099,.019,iron)
  }
  bar(x,y,x-.471*r,y+.319*r,z+.107,.029,velvet)
  rim(x,y,z+.096,.9*r,.9*r,copper)
}
function receiver(b,x,y,r,h,c){
  const {pin,part}=b
  part(b.rod,x,y+h*.497,1.068,r,h,.497,c,glass)
  for(const s of sides){
    pin(x+s*r,y+h*.491,1.134,.037,h,brass)
    pin(x+s*r*.443,y+h*.51,1.517,.021,h*.863,c,light)
  }
  for(const v of [.053,.944])part(b.rod,x,y+h*v,1.066,r+.057,.124,.537,brass,metal)
  for(let i=1;i<=5;i++)b.box(x,y+h*i/6,1.583,i%2?.181:.11,.022,.032,ivory,0)
}
// A glass flume, held by collars and following the bend of the return
// pipe. The brass strips follow its two lips, with an open lower outlet.
function watercourse(b){
  const {part,box,pin,bend,disc,bar}=b
  trestle(b,4.853)
  box(0,.138,1.061,4.673,.276,1.244,iron,metal)
  for(const s of sides){
    receiver(b,s*1.792,.298,.374,2.446,s<0?azure:copper)
    gauge(b,s*1.786,2.229,1.486,.227)
    bend([[s*1.774,2.741,1.018],[s*1.777,4.291,1.021],[s*1.371,4.56,1.031],[s*.302,4.572,1.034]],.079,brass)
  }
  const run=Array.from({length:65},(_,i)=>{
    const r=i/64*PI*4.72
    return [1.034*sin(r),4.428-i*.055,1.041+.328*cos(r)]
  })
  bend(run,.152,azure,glass,72)
  for(const v of [-1,0,1])bend(run.map(([x,y,z])=>[x,y+.121*v,z+(v?.099:.149)]),v?.028:.054,
    v?gold:0x5bfaf6,v?metal:light,74)
  for(let i=0;i<run.length;i+=7){
    const [x,y,z]=run[i]
    part(b.hoop,x,y,z,.181,.184,.297,brass,metal,0,0,half)
    bar(x,y,1.759*Math.sign(x||1),y,.858,.041,iron)
  }
  for(const [x,y,z] of [run[0],run.at(-1)]){
    disc(x,y,z,.22,.419,brass)
    disc(x,y,z+.211,.161,.033,0x31c2c9,light)
  }
  const [x,y,z]=run.at(-1)
  pin(x,.721,z,.043,.449,teal,light)
  pin(x,.392,z,.33,.237,brass)
  pin(x,.515,z,.305,.036,aqua,light)
}
function pipes(b,kind){
  const {box,pin,bend,bar,disc}=b
  trestle(b,4.861)
  box(0,.113,1.047,4.706,.202,1.289,ash,stone)
  if(kind==='valves'){
    for(let i=-2;i<=2;i++){
      const x=i*.812,y=1.894+.671*cos(i*3.115)
      pin(x,2.38,.869,.141,4.362,i%2?iron:copper)
      for(const v of [.429,y-.437,y+.441,4.389])pin(x,v,.871,.218,.118,brass)
      disc(x,y,1.127,.174,.616,copper)
      valve(b,x,y,1.502,.389)
      gauge(b,x,3.618,1.042,.302)
      bend([[x,.911,.889],[x,.741,1.249],[x,.421,1.436]],.058,brass)
      pin(x,.307,1.396,.201,.161,oak,wood)
    }
    return
  }
  if(kind==='coils'){
    receiver(b,-1.619,.25,.432,2.396,azure)
    receiver(b,1.598,.254,.446,2.051,0x597469)
    pin(0,2.335,.954,.264,4.146,iron)
    for(const s of sides){
      bend([[s*1.628,2.158,1.026],[s*1.628,4.112,1.019],[s*.829,4.271,.966],[0,4.271,.973]],.106,copper)
      gauge(b,s*1.614,3.538,1.168,.311)
    }
    const spiral=Array.from({length:73},(_,i)=>[.991*sin(i*PI/6),.616+.048*i,1.042+.577*cos(i*PI/6)])
    bend(spiral,.109,copper,metal,108)
    valve(b,0,.571,1.544,.29)
    return
  }
  const gated=kind==='gatepipe'
  for(const s of sides){
    const x=s*1.539
    pin(x,2.141,1.039,.203,3.848,copper)
    for(let i=0;i<5;i++)pin(x,.323+.863*i,1.037,.27,.163,brass)
    bar(x,1.356,s*.344,1.356,1.057,.237,brass)
    valve(b,x,2.513,1.329,.432)
    gauge(b,x,3.474,1.294,.318)
  }
  for(let j=0;j<3;j++){
    const x=1.529-.367*j,y=4.434-.327*j
    bend([[-x,.298,1.014],[-x,y-.486,1.014],[-x+.357,y,1.014],[x-.357,y,1.017],[x,y-.486,1.018],[x,.298,1.018]],.117,j===1?brass:copper,metal,32)
  }
  if(gated){
    for(let i=-2;i<=2;i++)pin(i*.213,1.796,1.189,.047,2.982,iron)
    for(const y of [.431,2.997])box(0,y,1.267,1.441,.142,.161,brass,metal)
  }else receiver(b,0,.228,.541,2.831,azure)
}
function tuns(b,open){
  const {box,part,pin,rim,bar,disc,kit}=b
  trestle(b,4.593)
  for(let i=-1;i<=1;i++){
    const x=i*1.452,h=(open?2.056:2.913)+.563*(1-Math.abs(i))
    if(open){
      urn(b,x,.041,1.061,.639)
      pin(x,1.483,1.068,.526,.044,wine,glass)
      bar(x-.326,1.478,x+.292,h+.711,1.021,.098,oak,wood)
      box(x+.256,h+.677,1.026,.302,.569,.082,oak,wood,-.307)
      box(x,h+1.568,.61,.107,.212,.563,brass,metal)
      rim(x,h+.972,.694,.594,.594,iron)
    }else{
      const shape=b.lathe([[.812,0],[1,.076],[1,.827],[.918,.911],[.611,.99],[0,1]],12)
      part(shape,x,.181,1.041,.663,h,.584,i?copper:0xb58c48,metal)
      for(const v of [.091,.341,.733,.857])part(b.rod,x,.184+v*h,1.04,.671,.094,.606,brass,metal)
      for(const s of sides)pin(x+s*.395,h*.518,1.531,.027,h*.766,brass)
      pin(x,h+.426,1.025,.102,.581,iron)
      gauge(b,x,1.993,1.611,.229)
      disc(x,.898,1.651,.104,.177,copper)
      valve(b,x,.961,1.741,.214)
    }
  }
  box(0,.113,1.077,4.697,.187,1.376,walnut)
}
function alembic(b){
  const {pin,part,lathe,bend,box,disc}=b
  trestle(b,4.884)
  const copperStill=lathe([[.561,0],[.931,.14],[1,.326],[.944,.519],[.816,.579],[.764,.674],[.374,.883],[.206,.927],[.188,1]],14)
  part(copperStill,-.824,.703,1.066,1.116,3.023,.589,copper,metal)
  for(const [y,r] of [[.154,1.187],[.731,1.206],[1.179,1.113],[2.239,1.079],[2.452,.934],[3.497,.315]])
    part(b.rod,-.824,y,1.048,r,.121,r>1?.647:r*.568,brass,metal)
  box(-.824,.441,1.072,2.263,.628,1.076,iron,metal)
  for(let i=-2;i<=2;i++)box(-.82+i*.213,.406,1.639,.129,.31,.037,0xf9882a,fire)
  gauge(b,-.82,1.793,1.635,.301)
  bend([[-.824,3.54,1.047],[-.824,4.213,1.047],[-.472,4.457,1.047],[.209,4.312,1.047],[1.248,3.344,1.047],[1.317,1.431,1.047]],.099,brass,metal,24)
  receiver(b,1.298,.136,.702,2.384,azure)
  for(let j=0;j<5;j++)pin(1.294,2.653+.172*j,1.032,.466,.094,copper,metal,.118)
  valve(b,1.312,.741,1.659,.321)
  disc(-1.683,1.564,1.439,.13,.247,copper)
}
function flasks(b,prisms){
  const {pin,box,sphere,part,egg,bar}=b
  sideboard(b)
  trestle(b)
  for(const y of [2.196,3.249])box(0,y,.729,4.321,.091,.383,oak)
  if(prisms){
    for(let i=-3;i<=3;i++){
      const x=.57*i,c=[0xdb2624,0xf58c21,0xf4c72e,0x3bc76c,0x29b0ec,0x3958c2,0xb545b1][i+3]
      pin(x,2.647,1.039,.134,2.331,c,glass)
      for(const y of [1.522,3.763])pin(x,y,1.037,.166,.159,brass)
      part(egg,x,2.813,1.313,.178,.621,.198,c,light)
    }
    return
  }
  for(let j=0;j<3;j++){
    const y=1.252+j*1.017,z=j===0?1.231:.936
    if(j>0)box(0,y-.069,z,4.369,.121,.633,walnut)
    for(let i=-3;i<=3;i++){
      const x=i*.582,c=stains[(i+3+2*j)%6],r=.246+.03*cos(i*3.231)
      if((j+i)%2===0)b.flask(x,y,z,.843,c)
      else{
        pin(x,y+.381,z,.066,.727,c,glass)
        sphere(x,y+.236,z,r,.23,r,c,glass)
        pin(x,y+.689,z,.09,.083,copper)
        bar(x-.064,y+.232,x-.132,y+.321,z+.212,.033,ivory)
      }
    }
  }
}
function goblets(b){
  const {pin,box,part,lathe}=b
  trestle(b)
  sideboard(b)
  const cup=lathe([[.073,0],[.178,.09],[.233,.33],[.188,.438],[.159,.429],[.149,.192],[0,.122]],9)
  for(const y of [1.266,3.076]){
    if(y>2)box(0,y,1.044,4.383,.086,.698,walnut)
    for(let i=-3;i<=3;i++){
      const x=i*.598,c=i%2?brass:tin
      for(const dir of y<2?[1]:sides){
        const v=y+(dir>0?(y<2?.025:.072):-.072),z=dir>0?1.239:.981
        pin(x,v,z,.181,.056,c)
        pin(x,v+.14*dir,z,.039,.272,c)
        part(cup,x,v+.263*dir,z,1,1,1,c,metal,dir>0?0:PI)
        pin(x,v+.679*dir,z,.205,.043,gold)
      }
    }
  }
}

function amphorae(b,giant){
  const {part,pin,rim,box,disc}=b
  const amphora=b.lathe([[.694,0],[.846,.125],[1,.529],[.923,.746],[.588,.843],[.421,.897],[.421,.979],[.549,1],[0,1]],12)
  trestle(b,4.688)
  if(giant){
    // Red glazed burial jar. The gilt tendrils follow its convex sides.
    const urn=b.lathe([[0,0],[.667,0],[.713,.086],[.942,.291],[1,.529],[.963,.662],[.878,.753],[.551,.856],[.567,.948],[.593,.982],[0,1]],22)
    box(0,.173,1.063,4.43,.319,1.287,coal,stone)
    part(urn,0,.287,1.006,1.843,3.697,.632,0x770d28,glass)
    for(const [y,r,d] of [[.326,1.32,.487],[.618,1.36,.479],[1.084,1.612,.558],[2.786,1.78,.624],[3.188,1.509,.555],[3.677,1.112,.417],[3.908,1.163,.464]]){
      part(b.rod,0,y,1.018,r,.085,d,brass,metal)
    }
    part(b.ball,0,3.994,1.012,1.135,.303,.434,copper,metal)
    pin(0,4.344,1.023,.139,.219,gold)
    part(b.kit.wineDrop,0,4.577,1.021,.189,.299,.193,gold,metal)
    for(const s of sides){
      rim(s*1.791,2.799,1.029,.375,.497,brass)
      for(let i=0;i<3;i++)b.candle(s*(1.532+.249*i),.341,1.411,.469+.179*i)
      for(let j=0;j<3;j++){
        const x=(j*.448+.504)*s
        const points=Array.from({length:9},(_,i)=>{
          const a=i*.701,r=.33-i*.039,u=x+s*r*sin(a)
          return [u,1.797+j*.163+r*cos(a),1.028+.639*Math.sqrt(1-(u/1.893)**2)]
        })
        b.bend(points,.028,gold)
        part(b.kit.vineCrest,x,2.377,1.028+.642*Math.sqrt(1-(x/1.804)**2),.253,.307,.031,gold,metal)
      }
    }
    disc(0,1.947,1.663,.567,.058,wine,cloth)
    rim(0,1.944,1.703,.559,.554,gold)
    part(b.kit.crownMark,0,1.969,1.747,.361,.304,.043,gold,metal)
    return
  }
  const n=2
  for(let j=0;j<n;j++){
    const y=j*1.934+.218
    box(0,y-.092,1.065,4.391,.182,1.338,oak)
    for(const i of [-1,0,1]){
      const x=i*1.413,r=.619,h=1.623
      part(amphora,x,y,1.035,r,h,.57,j===0?clay:green,glass)
      for(const s of sides)rim(x+s*.843*r,y+h*.796,1.019,r*.188,h*.147,brass)
      for(const v of [.166,.683])part(b.rod,x,y+h*v,1.042,r*.969,.074,.569,brass,metal)
      part(b.rod,x,y+h,1.039,r*.541,.126,.39,walnut,wood)
      box(x,y+h*.841,1.392,r*.359,h*.326,.141,wine,cloth)
      disc(x,y+h*.693,1.618,r*.172,.053,velvet)
      part(b.kit.star,x,y+h*.693,1.651,r*.072,r*.122,.033,gold,metal)
    }
  }
}
function basin(b){
  const {pin,box,bend,part,rod,bar}=b
  trestle(b)
  box(0,.59,1.066,4.384,1.139,1.21,ash,stone)
  for(let j=-3;j<=3;j++)box(j*.609,.599,1.672,.578,.876,.107,j%2?0x756455:0x99877d,stone)
  for(const y of [.201,1.083])box(0,y,1.115,4.621,.142,1.316,copper,metal)
  box(0,1.199,1.064,4.163,.085,1.173,azure,glass)
  for(let i=-1;i<=1;i++){
    const x=i*1.351
    bend([[x,4.647,.773],[x,2.986,.761],[x,2.811,1.271],[x,2.629,1.321]],.127,copper)
    for(const y of [3.114,3.766])pin(x,y,.779,.172,.114,brass)
    valve(b,x,3.569,1.033,.347)
    pin(x,1.926,1.316,.049,1.44,0x6bcee3,light)
    for(let j=0;j<3;j++)part(rod,x,1.239+j*.012,1.314,.371-j*.124,.022,.173-j*.061,aqua,glass)
    bar(x-.321,4.223,x+.321,4.223,.898,.057,brass)
  }
}
function filtration(b,kind){
  const {part,box,bar,pin,rim,egg}=b
  trestle(b)
  if(kind==='trays'||kind==='cooltrays'){
    for(let j=0;j<5;j++){
      const y=.246+.726*j
      box(0,y,1.065,4.276,.161,1.191,oak)
      for(const s of sides)box(2.14*s,y+.158,1.064,.106,.187,1.187,brass,metal)
      for(let i=-2;i<=2;i++){
        const x=i*.839
        pin(x,y+.156,1.073,.393,.177,hemp,wood)
        pin(x,y+.248,1.066,.34,.041,kind==='cooltrays'?azure:ivory,cloth)
        for(let k=-2;k<=2;k++)part(egg,x+.127*k,y+.298,1.104+.112*sin(k+j),.122,.116,.144,kind==='cooltrays'?frost:k%2?cream:green,0)
      }
    }
    return
  }
  sideboard(b)
  const funnel=b.lathe([[.074,0],[.074,.387],[.539,.967],[.572,1],[.49,1],[.043,.421]],14)
  for(let i=-1;i<=1;i++){
    const x=i*1.393
    if(kind==='funnels'){
      part(funnel,x,2.627,1.099,1,1,1,i?copper:brass,metal)
      pin(x,3.588,1.099,.582,.067,brass)
      pin(x,3.632,1.099,.513,.036,wine,glass)
      for(const s of sides)bar(x+s*.443,3.606,x+s*.232,4.257,1.069,.036,copper)
      pin(x,2.338,1.103,.035,.632,wine,glass)
    }else{
      for(const r of [.57,.63])rim(x,3.137,1.048,r,r,brass)
      box(x,4.181,.996,.134,.184,.294,brass,metal)
      bar(x,3.741,x,4.124,1.071,.083,oak,wood)
      for(let j=-6;j<=6;j++){
        const u=j*.083,w=Math.sqrt(.561**2-u*u)
        bar(x+u,3.137-w,x+u,3.137+w,1.066,.023,tin)
        bar(x-w,3.137+u,x+w,3.137+u,1.043,.023,tin)
      }
    }
    urn(b,x,1.266,1.063,.367)
    pin(x,2.104,1.063,.281,.039,wine,glass)
  }
}
function baskets(b,kind){
  const {box,pin,sphere,part,egg,bar}=b
  trestle(b)
  for(const s of sides)for(const a of [-1,0,1])box(a*1.439+s*.686,1.135,.58,.115,2.27,.147,oak)
  const grape=kind==='grapes'||kind==='harvest',charcoal=kind==='fuel',sacks=kind==='sacks'||charcoal
  for(const i of [-1,0,1]){
    const x=i*1.439
    for(const y of [.193,1.418]){
      box(x,y,1.071,1.494,.187,1.249,walnut)
      if(sacks){
        sphere(x,y+.612,1.058,.672,.594,.577,charcoal?(i?0x473038:0x645054):i?cream:ivory,cloth,.093*i)
        pin(x,y+1.106,1.047,.24,.239,hemp,cloth)
        pin(x,y+1.144,1.043,.254,.051,oak,wood)
        box(x,y+.649,1.62,.332,.297,.047,charcoal?0xb54621:azure,cloth)
        part(b.kit.star,x,y+.65,1.651,.096,.133,.041,ivory,cloth)
      }else{
        for(const s of sides){
          box(x+s*.671,y+.358,1.191,.064,.647,.938,oak)
          for(const k of [0,1])box(x,y+.19+.277*k,1.069+s*.519,1.311,.241,.087,k%2?oak:hemp)
        }
        for(let j=0;j<17;j++){
          const u=x+.233*(j%5-2),v=y+.629+.117*cos(j*3.938),z=.749+.241*(j%3)
          if(grape)part(egg,u,v,z,.164,.17,.18,(i+j)%2?0x652c60:0xb5b653,leaf)
          else pin(u,v,z,.089,.316,hemp,wood,j*1.292)
        }
      }
    }
    if(sacks){
      box(x+.138,4.113,1.011,.178,.217,.441,brass,metal)
      bar(x-.234,2.716,x+.156,4.036,1.166,.064,oak,wood)
      box(x+.149,4.035,1.127,.602,.164,.111,steel,metal)
      for(let j=-2;j<=2;j++)box(x+.149+.103*j,3.912,1.126,.033,.237,.066,tin,metal)
    }else if(grape){
      for(let j=0;j<4;j++)for(let k=0;k<4-j;k++){
        const u=x+(k-(3-j)/2)*.214,v=3.661-j*.203
        sphere(u,v,1.057+.052*sin(k+1),.137,.147,.137,i?0x80315b:0xb0b348,leaf)
      }
      for(const s of sides)part(egg,x+s*.268,3.886,1.121,.142,.355,.089,green,leaf,-1.09*s)
      box(x,4.207,.992,.067,.081,.277,brass,metal)
      pin(x,3.991,1.063,.028,.476,oak,wood)
    }else{
      for(let j=-2;j<=2;j++)b.flask(x+.236*j,2.713,.904,.706,j%2?green:wine)
      box(x,2.653,.869,1.435,.122,.677,oak)
    }
  }
}
function specimens(b,kind){
  const {box,pin,disc,bar,part,kit,egg}=b
  const resin=kind==='amber',ice=kind==='shards'
  sideboard(b)
  trestle(b,4.649)
  box(0,1.354,1.076,4.375,.182,1.154,brass,metal)
  const tint=ice?frost:resin?0xffbf4d:0x40cdb6
  const stone=ice?0x5589ab:resin?0xc76026:0x2c827e
  for(let i=-2;i<=2;i++){
    const x=.841*i
    box(x,1.551,1.036,.789,.241,1.083,oak)
    for(let j=-1;j<=1;j++){
      const h=.367+.326*cos(j*3.872+1.117*i)**2
      if(ice)part(kit.slab,x+.256*j,1.683+h*.5,1.14,.237,h,.514,j?stone:tint,rime,.097*j)
      else part(egg,x+.196*j,1.659+h*.71,1.138+.145*cos(i+j),.144,h,.181,j?stone:tint,glass,-j*.396)
    }
    box(x,1.567,1.579,.359,.129,.019,ivory,0)
    for(let j=0;j<3;j++)box(x-.111+j*.073,1.577,1.594,.026,.069,.012,ebony)
  }
  box(0,3.182,1.051,4.411,.134,1.021,walnut)
  box(0,3.183,1.559,4.242,.032,.041,brass,metal)
  for(let j=-4;j<=4;j++){
    const x=.454*j
    if(j%2){
      const h=.474+.218*cos(j*2.314)
      pin(x,3.249+h*.5,1.02,.171,h,j<0?stone:tint,glass)
      for(const y of [3.298,3.249+h])pin(x,y,1.021,.182,.063,copper)
      pin(x,3.364+h,1.02,.059,.179,brass)
    }else b.flask(x,3.249,1.017,.872,j?tint:stone)
    const y=2.923-.177*cos(j*1.908)
    bar(x,3.198,x,y,1.093,.022,hemp,cloth)
    part(egg,x,y-.135,1.102,.081,.234,.113,j%2?tint:stone,glass,.065*j)
    disc(x,3.18,1.571,.039,.041,gold)
  }
}
function samples(b,kind){
  const {box,pin,part,egg,bar,sphere}=b
  trestle(b,4.752)
  const ice=kind==='icebox',resin=kind==='sap',bones=kind==='bones'
  for(let j=0;j<3;j++){
    const y=.216+1.261*j
    box(0,y,1.042,4.296,.161,1.111,walnut)
    for(const s of sides)box(2.179*s,y,1.133,.191,.197,1.212,brass,metal)
    for(let i=-2;i<=2;i++){
      const x=.822*i
      if(ice){
        const h=.708+.219*cos(i*2.712+j*1.31)
        if((i===-2&&j===2)||(i===1&&j===1)){
          for(const s of sides)b.flask(x+s*.159,y+.091,1.101,.821,s===1?teal:azure)
        }else{
          part(b.kit.slab,x,y+.078+h*.5,1.071,.782,h,.946,i%2?0x45859a:0x79aebe,rime)
          box(x,y+h+.084,1.036,.759,.082,.951,0xc0f3f3,glass)
          const u=x+.168*sin(i+j*1.819)
          bar(u-.137,y+.117+h,u+.084,y+h*.543,1.553,.019,frost,light)
          bar(u+.084,y+h*.543,u-.097,y+h*.287,1.552,.019,frost,light)
          bar(u+.084,y+h*.543,u+.157,y+h*.298,1.555,.021,teal,glass)
          if(j===2)part(b.egg,x,y+.193+h,1.306,.311,.324,.237,frost,glass,i*.379)
        }
      }else if(bones){
        for(const s of sides){
          bar(x-.223,y+.373+s*.213,x+.224,y+.373-s*.213,1.062+s*.07,.121,cream)
          for(const k of sides)sphere(x+.239*k,y+.373-k*s*.213,1.062+s*.07,.126,.14,.097,ivory)
        }
      }else{
        pin(x,y+.176,1.096,.368,.21,oak,wood)
        for(let k=-1;k<=1;k++){
          const h=.461+.186*cos(k*2.491+i+j)
          part(egg,x+.201*k,y+.114+h*.74,1.13-.14*cos(k),.174,h,.159,resin?0xe59234:i%2?0x9b2745:0xc26e78,glass,-k*.373)
        }
      }
    }
  }
  if(resin){
    box(0,4.596,1.484,4.583,.097,.087,brass,metal)
    for(const s of sides)box(s*2.138,4.608,1.162,.119,.097,.797,brass,metal)
  }
  if(resin)for(let i=-8;i<=8;i++){
    const x=.242*i,h=.624+.179*sin(i)
    pin(x,4.191,1.473,.022,.819,hemp,cloth)
    part(egg,x,3.816,1.482,.084,h,.071,0xfeaf36,glass)
  }
}

// Bronze resonators flank the echo furnace. Above the wick bath a
// sliding bar carries the cotton rolls clear of the green liquor.
function column(b,wicks){
  const {pin,box,part,disc,bar,bend,lathe}=b
  const bell=lathe([[.064,0],[.089,.401],[.183,.797],[.389,.99],[.373,1.037],[.327,.998],[.15,.823],[.057,.434]],10)
  for(const s of sides){
    box(s*1.447,.218,1.051,.307,.411,1.069,iron,metal)
    bar(1.042*s,.29,.705*s,1.158,1.094,.133,brass)
  }
  box(0,.452,1.03,3.314,.172,1.256,walnut)
  box(0,.627,1.039,2.245,.318,1.321,iron,metal)
  receiver(b,0,.719,.872,wicks?1.991:2.547,wicks?0x30756a:teal)
  gauge(b,0,1.951,1.646,.294)
  disc(0,1.047,1.588,.081,.223,copper)
  valve(b,0,1.047,1.709,.197)
  for(const s of sides){
    const x=1.446*s
    if(wicks){
      pin(x,2.512,1.054,.107,4.282,brass)
      for(const y of [.668,2.588,4.498])pin(x,y,1.054,.188,.162,copper)
      for(let j=0;j<3;j++){
        const a=s*(1.813+j*.196)
        pin(a,.471,1.051,.097,.926,hemp,cloth)
        for(const y of [.063,.951])pin(a,y,1.051,.112,.067,oak,wood)
      }
    }else{
      bend([[s*.413,2.957,1.052],[s*.766,4.209,1.051],[x,4.394,1.041],[x,2.563,1.033]],.097,copper)
      for(let i=0;i<3;i++){
        const u=x+s*(i-1)*.414,h=1.926+i*.418
        pin(u,h*.507,1.026,.107,h,i%2?brass:copper)
        for(const y of [.322,.617,h-.117])pin(u,y,1.026,.163,.083,brass)
        part(bell,u,h-.164,1.047,.531,.737,.572,gold,metal)
        pin(u,h+.525,1.037,.153,.019,iron)
      }
      box(x,.083,1.034,1.173,.166,.669,walnut)
      box(x,1.128,1.032,1.187,.128,.247,brass,metal)
    }
  }
  if(wicks){
    pin(0,2.64,1.035,.538,.038,aqua,light)
    box(0,4.453,1.038,3.042,.127,.201,walnut)
    box(0,4.438,1.162,2.908,.044,.068,brass,metal)
    for(let i=-3;i<=3;i++){
      const x=i*.299
      disc(x,4.261,1.153,.138,.094,brass)
      disc(x,4.256,1.216,.069,.061,iron)
      pin(x,3.457,1.118,.026,1.531,ivory,cloth)
      pin(x,3.003,1.118,.064,.853,i%2?cream:ivory,cloth)
      pin(x,3.398,1.118,.073,.093,copper)
    }
  }else{
    part(bell,0,3.129,1.087,1.512,1.481,1.397,copper,metal)
    for(const y of [3.289,3.429,3.564])pin(0,y,1.063,.241,.062,brass)
    pin(0,4.577,1.087,.501,.024,ebony)
  }
}
function music(b,kind){
  const {pin,part,box,disc,bar}=b
  trestle(b,4.581)
  sideboard(b)
  if(kind==='bells'){
    const bell=b.lathe([[1,0],[.997,.091],[.721,.246],[.64,.691],[.477,.868],[.246,.962],[0,1]],11)
    for(let j=-2;j<=2;j++){
      const x=.834*j,y=2.739+cos(j*3.176)*.47
      pin(x,(y+4.459)/2,1.037,.046,4.459-y,brass)
      part(bell,x,y,1.061,.412,.741,.411,j%2?copper:brass,metal)
      pin(x,y+.107,1.061,.416,.058,gold)
      b.sphere(x,y-.088,1.064,.093,.113,.094,iron,metal)
    }
    bottleRow(b,0,1.269,1.138,4.032,9,.721)
  }else{
    for(let i=0;i<10;i++){
      const x=(i-4.5)*.428,h=kind==='flutes'?1.362+.121*i:1.772+.224*cos(i*3.462)
      pin(x,1.382+h/2,.912,.129,h,kind==='flutes'?brass:oak,kind==='flutes'?metal:wood)
      for(const y of [1.479,h+1.371])pin(x,y,.914,.144,.094,brass)
      pin(x,h+1.42,.913,.108,.029,iron)
      if(kind==='flutes')for(let j=0;j<6;j++)disc(x,1.696+.151*j,1.054,.043,.044,ebony,wood)
    }
    for(const y of [1.331,2.49])box(0,y,1.081,4.411,.12,.139,walnut)
    for(let j=0;j<3;j++)pin(.151*j,1.356+.149*j,1.387,.074,3.572,hemp,wood,half)
    if(kind==='blanks')for(const s of sides)bar(1.882*s,2.081,1.231*s,3.994,1.172,.104,iron)
  }
}
function wax(b,spools){
  const {box,pin,bar,part,candle,disc,egg}=b
  sideboard(b)
  trestle(b)
  if(spools){
    for(const y of [1.437,2.574,3.694]){
      box(0,y,.938,4.523,.136,.838,oak)
      for(let i=-3;i<=3;i++){
        const x=i*.618
        pin(x,y+.479,1.019,.231,.794,i%2?ivory:hemp,cloth)
        for(const a of [.145,.812])pin(x,y+a,1.019,.289,.113,walnut,wood)
        for(let j=0;j<4;j++)pin(x,y+.229+.127*j,1.016,.237,.034,cream,cloth)
        bar(x,y+.544,x+.178,y+.048,1.282,.028,ivory)
      }
    }
  }else{
    for(const y of [1.38,2.182,3.124]){
      box(0,y,.942,4.489,.112,.962,walnut)
      for(let i=-7;i<=7;i++){
        const x=.283*i,h=.452+.127*cos(i*3.739+y)
        candle(x,y+.061,1.131,h)
        if(i%3===1)part(egg,x+.046,y+.101,1.212,.053,.194,.036,ivory)
      }
    }
    for(const s of sides)disc(2.154*s,3.268,1.44,.089,.067,gold)
  }
}
// Pairs of tapers dry over an open trough. Finished wax rods are stacked
// under copper retaining straps in the adjoining cabinet.
function dipping(b){
  const {box,bar,pin,part,rim,egg}=b
  sideboard(b)
  trestle(b,4.723)
  for(const y of [3.11,4.503]){
    box(0,y,.924,4.33,.145,.283,oak)
    for(let j=-5;j<=5;j++){
      const x=.386*j,h=.635+.246*cos(x*7.729+y)
      rim(x,y,1.076,.057,.103)
      for(const s of sides){
        const u=x+s*.083
        bar(x,y-.061,u,y-.251,1.102,.019,cream,cloth)
        pin(u,y-.241-h*.5,1.09,.062,h,ivory,0)
        part(egg,u,y-.243-h,1.091,.064,.108,.061,cream)
      }
    }
  }
  for(const s of sides){
    const x=1.079*s
    box(x,1.476,1.162,1.962,.416,.737,copper,metal)
    box(x,1.691,1.161,1.851,.022,.636,cream,glass)
    for(let j=-3;j<=3;j++)b.disc(x+j*.274,1.538,1.559,.038,.054,gold)
    for(const k of sides)box(x+k*.867,1.481,1.562,.098,.444,.047,iron,metal)
  }
}
function taperRolls(b){
  const {box,bar}=b
  sideboard(b)
  trestle(b)
  for(const y of [1.329,2.341,3.348]){
    box(0,y,1.063,4.335,.112,1.06,walnut)
    for(let i=-2;i<=2;i++){
      const x=i*.832
      for(let j=0;j<4;j++)for(let k=0;k<4-j;k++){
        const v=y+.166+j*.183
        b.disc(x+(k-(3-j)*.5)*.203,v,1.072,.099,.876,i%2?ivory:cream,0)
        b.disc(x+(k-(3-j)*.5)*.203,v,1.519,.016,.023,ebony,cloth)
      }
      box(x,y+.121,1.598,.774,.162,.046,oak)
      bar(x-.392,y+.214,x-.099,y+.821,1.576,.033,brass)
      bar(x+.392,y+.214,x+.099,y+.821,1.576,.033,brass)
      box(x,y+.206,1.629,.272,.121,.048,ivory,0)
    }
  }
}
function fish(b){
  trestle(b)
  sideboard(b)
  for(let i=-4;i<=4;i++){
    const x=.467*i,y=2.869+.351*cos(i*2.86)
    b.disc(x,4.212,.982,.044,.174,brass)
    b.bar(x,4.212,x,y+.654,1.007,.023,ivory)
    b.part(b.egg,x,y+.689,1.009,.191,.286,.072,tin,metal,.142*i)
    b.sphere(x,y,1.019,.206,.671,.194,i%2?teal:tin,metal,.069*sin(i*2.197))
    b.disc(x-.052,y-.428,1.168,.053,.064,iron)
    for(const k of [-1,0,1])b.bar(x-.131,y+k*.182,x+.134,y+k*.181+.064,1.216,.019,ivory)
  }
  for(const x of [-1.523,0,1.523]){
    b.pin(x,1.451,1.06,.498,.366,oak,wood)
    b.pin(x,1.61,1.064,.473,.061,brass)
    b.sphere(x,1.652,1.061,.417,.169,.419,ivory,stone)
  }
}
export const vintner={
  resonators:b=>column(b,false),wickBath:b=>column(b,true),
  watercourse,basin,flasks:b=>flasks(b,false),prisms:b=>flasks(b,true),goblets,
  jars:b=>amphorae(b,false),lees:b=>amphorae(b,true),stillroom:alembic,
  tuns:b=>tuns(b,true),vats:b=>tuns(b,false),fishrack:fish,
  dipping,taperRolls,wickbox:b=>wax(b,true),waxwork:b=>wax(b,false)
}
for(const [build,names] of [
  [music,['bells','flutes','blanks']],[baskets,['grapes','harvest','sacks','fuel','corks']],
  [specimens,['amber','shards','tartar']],[samples,['sap','bones','crystals','icebox']],[filtration,['funnels','trays','cooltrays','sieve']],
  [pipes,['coils','valves','gatepipe','loop']]
])for(const key of names)vintner[key]=b=>build(b,key)
