import {PI,tau,cos,sin} from './geometry.js'
import {wood,metal,cloth,stone,glass,light,leaf,brocade,rime,oak,walnut,ebony,iron,gold,brass,copper,ivory,velvet,wine,green,coal,sides,half} from './cellar-workshop.js'

const leather=0x874323,steel=0xa9bdc5,rope=0xe9be87,blue=0x275872,ice=0x8aecef,ink=0x3d2531,amber=0xe17d28

// These are the loads, dies and tools in use on the free-standing equipment.
// They sit on the original runners or work surfaces, facing the same aisle.
function wheel(b,x,y,z,r,c=brass){
  b.rim(x,y,z,r,r,c,1.14*r)
  for(let i=0;i<3;i++)b.box(x,y,z,r*1.928,r*.126,r*.113,c,metal,i*PI/3)
  b.disc(x,y,z,.236*r,.422*r,iron)
  b.disc(x,y,z+.221*r,.124*r,.132*r,gold)
}
function gauge(b,x,y,z,r,t){
  b.disc(x,y,z,r,r*.456,brass)
  b.disc(x,y,z+.251*r,r*.874,.083*r,ivory,0)
  for(let j=-4;j<=4;j++){
    const a=j*.573
    b.box(x+r*.697*sin(a),y+r*.697*cos(a),z+.304*r,.059*r,(j%2?.12:.259)*r,.035*r,ink,metal,-a)
  }
  b.bar(x,y,x+r*.776*sin(t),y+r*.776*cos(t),z+.329*r,r*.078,velvet)
  b.disc(x,y,z+.373*r,r*.117,r*.107,brass)
}
function bucket(b,x,y,z,r,c){
  const body=b.lathe([[0,0],[.79,.018],[1,1.282],[.901,1.282],[.714,.13],[0,.127]],10)
  b.part(body,x,y,z,r,r,r,oak,wood)
  for(const u of [.19,.936,1.207])b.pin(x,y+u*r,z,(.81+.171*u)*r,.111*r,u>1?brass:iron)
  b.pin(x,y+r*1.246,z,r*.891,r*.033,c,glass)
  for(const s of sides){
    b.bar(x+s*r*.983,y+r*1.121,x,y+2.1*r,z,.113*r,iron)
    b.pin(x+s*r*.97,y+1.116*r,z,.133*r,.184*r,brass)
  }
}
function winch(b,id){
  const {box,bar,disc,pin,part}=b
  for(const s of sides){
    box(s*1.927,1.189,0,.176,.207,2.737,walnut)
    for(const r of sides){
      const z=r*1.273
      box(s*1.927,.74,z,.159,.923,.128,brass,metal)
      box(s*1.927,.393,z,.319,.18,.322,iron,metal)
      box(s*2.004,3.56,r*.356,.279,1.181,.108,iron,metal)
      for(const h of [3.109,3.957])disc(s*2.004,h,r*.422,.054,.069,gold)
    }
    box(s*.966,6.623,.356,1.456,.138,.046,brass,metal)
    for(const x of [.397,1.563])disc(s*x,6.622,.416,.057,.09,iron)
  }
  wheel(b,1.994,3.548,.547,.31)
  disc(1.994,3.548,.421,.163,.29)
  if(id===0||id===48){
    // Counterweighted sluice with calibrated travel and a locking pawl.
    const h=id===0?1.805:1.447
    for(const s of sides){
      const x=s*.943
      pin(x,(3.53+h)/2,.915,.046,3.62-h,rope,cloth)
      box(x,h,.922,.205,.363,.216,brass,metal)
      box(x,(h+.483)*.5,.957,.228,h-.379,.222,iron,metal)
      for(let j=0;j<6;j++)box(x,.586+j*(h-.637)/5,1.081,j%2?.086:.18,.039,.04,ivory)
    }
    box(0,1.013,.971,1.827,.97,.197,id===0?blue:wine,wood)
    for(let j=-4;j<=4;j++)box(j*.187,1.085,.967,.122,.751,.278,ebony)
    for(const y of [.591,1.073,1.467])box(0,y,1.129,1.846,.093,.09,brass,metal)
    if(id===0)gauge(b,0,1.402,1.178,.378,.717)
    else{
      for(const s of sides)bar(.803*s,.647,0,1.361,1.181,.078,brass)
      part(b.kit.moon,0,1.204,1.238,.29,.29,.063,gold,metal,.86)
    }
  }else if(id===83){
    const y=1.226
    pin(0,y,0,.639,2.175,oak,wood,half)
    for(const s of sides){
      for(const x of [.451,.984])pin(x*s,y,0,.682,.106,iron,metal,half)
      bar(.574*s,y,.611*s,2.912,.674,.08,rope,cloth)
      bar(.597*s,y,.622*s,2.915,-.665,.081,rope,cloth)
      for(let j=-2;j<=2;j++)box(.596*s,y+.65,.269*j,.106,.064,.268,brass,metal)
      pin(s*1.096,y,0,.616,.049,walnut,wood,half)
    }
    disc(0,y,.653,.194,.081,brass)
    disc(0,y,.703,.13,.042,velvet)
  }else{
    for(const s of id===94?sides:[1]){
      const x=id===94?.67*s:0,r=id===94?.526:.787,y=id===94?1.034+s*.306:.382
      bucket(b,x,y,0,r,id===94?0xb70f32:wine)
      b.bend([[x,y+2.055*r,0],[x,2.262,.14],[x,2.58,.715],[x,3.496,1.016]],.052,rope,cloth)
      disc(x,y+r*.724,r*.924,.179,.078,brass)
      part(b.kit.moon,x,y+r*.716,r*.983,.148,.138,.053,wine,metal,.981)
    }
  }
}
function planks(b){
  const {box,pin,part}=b
  for(const s of sides){
    box(s*1.508,1.196,0,.166,.12,2.165,iron,metal)
    for(const r of sides)pin(s*1.51,1.267,r*.821,.049,.058,brass)
    box(s*1.67,.298,0,.112,.117,2.194,walnut)
  }
  for(let j=0;j<5;j++)part(b.hoop,-.614,1.225+.102*j,0,.729,.736,.954,j%2?rope:0xc7914e,cloth,0,half)
  for(let j=0;j<6;j++){
    const x=.638+.228*j
    part(b.rod,x,1.396,0,.077,1.399,.077,steel,metal,0,half)
    b.disc(x,1.394,.689,.11,.081,iron)
  }
  box(1.202,1.281,0,1.465,.109,.214,ebony)
  box(1.202,1.476,0,1.469,.063,.242,brass,metal)
}
function reels(b,id){
  const {box,pin,part}=b
  for(const s of sides){
    const x=.963*s
    for(let i=0;i<8;i++){
      const a=i*PI/4
      pin(x+.693*sin(a),1.531,.692*cos(a),.049,.056,brass)
    }
    part(b.hoop,x,1.539,0,.566,.567,.361,brass,metal,0,half)
    part(b.hoop,x,1.57,0,.228,.229,.4,iron,metal,0,half)
  }
  // The bridge carpenter uses two hooks, the tide lock a flywheel and
  // the lower mooring a stock anchor with a ring through its shank.
  for(const s of sides){
    box(.18*s,.846,-.718,.123,1.108,.152,walnut)
    box(.18*s,.43,-.718,.253,.173,.27,brass,metal)
  }
  box(0,1.39,-.718,.593,.172,.188,iron,metal)
  if(id===15){
    pin(0,1.952,-.726,.094,1.117,brass)
    gauge(b,0,2.318,-.561,.523,-1.14)
    wheel(b,-.926,1.994,-.122,.438)
    box(-.928,1.756,-.257,.101,.516,.127,iron,metal)
    b.flask(1.242,1.534,.284,.772,blue)
    return
  }
  if(id===17){
    box(0,2.028,-.733,.104,1.191,.117,brass,metal)
    box(0,2.593,-.711,2.957,.154,.188,oak)
    for(const s of sides){
      const x=1.044*s
      b.rim(x,2.496,-.694,.161,.169,brass)
      b.bend([[x,2.38,-.69],[x,1.926,-.68],[x+s*.22,1.801,-.673],[x+s*.347,1.879,-.678],[x+s*.362,2.086,-.68]],.057,steel)
      box(x,2.241,-.694,.181,.132,.164,brass,metal)
    }
  }else{
    pin(0,2.057,-.719,.088,1.281,iron)
    b.rim(0,2.824,-.717,.186,.18,brass)
    box(0,2.512,-.72,1.491,.171,.14,walnut)
    for(const s of sides){
      b.bar(0,1.661,s*.811,2.119,-.722,.13,iron)
      part(b.egg,s*.774,2.135,-.722,.172,.264,.144,steel,metal,.362*s)
      box(.57*s,2.513,-.719,.086,.193,.167,brass,metal)
    }
  }
}

function sewing(b,id){
  const {box,pin,part}=b
  // Narrow braids, spooled cotton and hood patterns live on different benches.
  for(let j=0;j<4;j++){
    const x=(j-2)*.372
    for(const y of [1.487,1.994,2.612])pin(x,y,0,.18,.062,id===22?blue:brass,metal)
    pin(x,2.874,0,.072,.094,brass)
    for(let i=0;i<3;i++)part(b.egg,x,1.675+.139*i,.174,.055,.083,.022,id===22?green:gold,metal)
  }
  if(id===22){
    box(-.179,1.38,-.725,3.292,.163,.313,walnut)
    for(let j=0;j<9;j++){
      const x=.349*(j-4)-.16,h=.491+.086*sin(j)
      pin(x,1.55,-.714,.051,.397,brass)
      pin(x,1.623+h*.5,-.714,.105,h,ivory,cloth)
      pin(x,1.72+h,-.714,.017,.199,coal)
    }
    box(0,1.366,.701,2.927,.089,.265,brass,metal)
    for(let j=-7;j<=7;j++)box(j*.18,1.427,.742,.026,.038,j%2?.118:.201,ink,metal)
    return
  }
  for(const s of sides){
    const x=1.61*s
    box(x,.88,.875,1.122,.917,.041,id===4?wine:blue,brocade)
    for(const u of sides)box(x+u*.446,.872,.901,.036,.88,.027,brass,metal)
    part(id===4?b.kit.crownMark:b.kit.moon,x,.749,.919,.292,.281,.038,gold,metal,id===4?0:.88)
    for(let i=-3;i<=3;i++)pin(x+i*.142,.361,.879,.032,.19,rope,cloth)
  }
  box(.553,1.361,-.396,.741,.072,.813,ivory,cloth)
  for(const s of sides)part(b.cube,.557+.173*s,1.399,-.371,.021,.016,.723,ink,0,0,0,-s*.339)
  if(id===26){
    const hood=b.lathe([[.283,0],[.251,.338],[.157,.515],[0,.662]],10)
    for(let j=0;j<3;j++){
      const x=-1.633+j*.742
      pin(x,1.671,-.701,.032,.724,brass)
      part(hood,x,1.884,-.701,.768,.858,.763,[velvet,blue,green][j],brocade)
      pin(x,1.896,-.701,.226,.054,gold)
    }
  }else{
    for(let j=-2;j<=2;j++){
      b.box(.744*j,1.332,.688,.714,.043,.24,j%2?wine:velvet,cloth)
      for(let i=-2;i<=2;i++)pin(.744*j+.118*i,1.367,.678,.036,.032,gold)
    }
  }
}
function fittings(b,id){
  const {box,pin}=b
  for(const s of sides){
    box(s*1.84,1.619,-.809,.141,.671,.132,walnut)
    box(s*1.84,1.919,-.806,.194,.166,.192,brass,metal)
    box(s*1.439,1.079,.853,1.379,.243,.089,iron,metal)
    for(let j=-3;j<=3;j++)b.disc(s*1.439+.174*j,1.079,.918,.048,.047,brass)
  }
  box(0,1.977,-.822,3.864,.143,.151,walnut)
  if(id===33){
    for(let i=-6;i<=6;i++){
      const h=.341+.065*(i+6)
      pin(i*.27,2.024+h*.5,-.821,.047,h,steel)
      pin(i*.27,2.021+h,-.821,.077,.05,i%3?iron:copper)
    }
  }else{
    for(const s of sides){
      const x=s*.994
      b.rim(x,2.496,-.841,.464,.468,rope,.998)
      b.rim(x,2.496,-.743,.432,.461,rope,.938)
      pin(x,2.381,-.851,.068,.723,brass)
    }
    wheel(b,0,2.439,-.736,.423,brass)
  }
}
function staves(b,id){
  const {box,pin,part,disc}=b
  // The finished barrel forms the temporary work surface.
  for(const s of sides){
    const x=.98*s
    for(let j=0;j<9;j++){
      const a=j*tau/9
      for(const y of [.214,.605]){
        const r=s>0?.729+.11*y:.755
        part(b.egg,x+r*sin(a),y,r*cos(a),.041,.049,.041,brass,metal)
      }
    }
  }
  for(let j=-3;j<=3;j++){
    const u=j*.173
    box(u-.98,1.713,0,.165,.072,Math.sqrt(.408-u*u)*2,j%2?walnut:oak)
  }
  for(const s of sides)box(-.98,1.754,s*.32,1.024,.032,.073,iron,metal)
  if(id===24){
    pin(-.98,1.8,0,.483,.099,iron)
    for(let j=0;j<13;j++){
      const a=j*2.4
      part(b.egg,-.98+.286*sin(a),1.884,.244*cos(a),.167,.229,.131,j%4?coal:0xcd4918,j%4?stone:light,.732*j)
    }
    for(const s of sides){
      b.bar(-.98+.431*s,1.815,-.98,2.697,.088,.057,copper)
      b.disc(-.98+.386*s,1.896,.123,.064,.089,brass)
    }
  }else if(id===35){
    // Oak mallet, iron driver and an unfinished head hoop.
    part(b.rod,-.887,1.878,.114,.076,.973,.076,oak,wood,half)
    part(b.rod,-1.261,1.936,.115,.184,.614,.184,walnut,wood,0,half)
    for(const s of sides)disc(-1.264,1.935,.115+s*.287,.185,.059,brass)
    part(b.cube,-.88,1.837,-.237,.896,.081,.112,steel,metal,0,0,-.237)
    b.rim(.97,1.926,0,.642,.674,iron,1.052)
    box(.968,1.687,-.093,1.18,.195,.183,oak)
  }else{
    pin(-.981,1.89,0,.087,.303,brass)
    b.rim(-.98,2.5,0,.535,.535,steel)
    for(let i=0;i<6;i++)box(-.98,2.501,0,1.038,.075,.053,steel,metal,i*PI/6)
    for(let j=0;j<22;j++){
      const a=j*tau/22
      part(b.egg,-.981+.612*sin(a),2.5+.612*cos(a),0,.082,.147,.034,steel,metal,-a+.39)
    }
    disc(-.98,2.502,.034,.109,.086,brass)
  }
}
function timber(b,id){
  const {pin,part,box}=b
  // The sample is held by a two-jaw clamp between the log straps.
  for(const s of sides){
    const x=s*1.328
    for(let j=0;j<4;j++){
      const z=.294*j-.441
      pin(x,1.85,z,.053,.057,brass)
    }
    box(.713*s,1.617,0,.179,.579,.392,walnut)
    box(.713*s,1.814,0,.184,.111,.419,brass,metal)
  }
  const r=id===25?.491:.658
  b.disc(0,2.167,0,r,.414,id===90?ebony:oak,wood)
  b.disc(0,2.164,.211,r*.914,.052,id===90?0x6b4323:rope,wood)
  for(let i=1;i<6;i++)b.rim(.012*i,2.17,.241,i*.146*r,i*.159*r,i%2?walnut:leather,.144)
  if(id===25){
    for(let j=-4;j<=4;j++){
      const u=.114*j
      box(u,1.792,.007,.101,.42,.611,coal)
      part(b.egg,u,1.927,.319,.064,.131,.047,j%2?amber:velvet,light,.27*j)
    }
  }else if(id===34){
    for(const s of sides)part(b.cube,.947*s,1.826,-.174,.093,.109,1.471,brass,metal,0,0,.176*s)
    b.bar(0,2.164,.364,2.583,.263,.043,iron)
    b.bar(.364,2.583,.497,2.506,.263,.043,iron)
  }else{
    b.bar(-.443,2.512,-.097,2.232,.268,.062,coal,wood)
    b.bar(-.107,2.242,-.376,1.939,.268,.056,coal,wood)
    for(let i=0;i<14;i++){
      const a=2.407*i
      const x=.941+.251*cos(a),z=.387*sin(a)
      pin(x,1.793,z,.034,.217,rope,wood)
      b.sphere(x,1.944,z,.134,.075,.119,i%2?green:0xc1a85c,leaf)
    }
  }
}


function goblet(b,x,y,z,c){
  b.pin(x,y+.039,z,.139,.076,c)
  b.pin(x,y+.186,z,.036,.299,c)
  const cup=b.lathe([[.028,0],[.158,.089],[.197,.321],[.16,.321],[.107,.099],[.005,.039]],8)
  b.part(cup,x,y+.308,z,1,1,1,c,metal)
  b.part(b.hoop,x,y+.619,z,.194,.194,.372,gold,metal,0,half)
}
function screens(b,id){
  const {box,pin,part}=b
  for(const s of sides){
    for(const r of sides){
      const x=1.768*s,z=.773*r
      box(x,1.381,z,.131,.759,.128,walnut)
      box(x,1.678,z,.184,.07,.188,brass,metal)
    }
    box(0,1.614,.744*s,3.634,.129,.1,oak)
    box(1.754*s,1.614,0,.136,.129,1.439,walnut)
  }
  if(id===88){
    // A removable wire frame held upright in the jaws of the side clamps.
    for(const y of [1.638,3.323])box(0,y,0,3.652,.12,.123,oak)
    for(const s of sides){
      box(1.746*s,2.449,0,.136,1.673,.143,walnut)
      for(const y of [1.711,3.27])b.disc(s*1.75,y,.091,.087,.099,brass)
      b.bar(1.749*s,2.934,1.406*s,3.342,.093,.083,brass)
    }
    for(let j=-13;j<=13;j++)box(j*.126,2.474,0,.021,1.636,.036,steel,metal)
    for(let j=-7;j<=7;j++)box(0,2.476+j*.102,.027,3.423,.026,.034,j%3?brass:steel,metal)
    b.rim(0,3.509,0,.137,.154,brass)
    return
  }
  for(let j=-4;j<=4;j++)box(.378*j,1.635,0,.339,.088,1.479,j%2?walnut:oak)
  if(id===10){
    box(0,1.711,0,3.364,.069,1.304,ivory,cloth)
    for(const s of sides){
      box(0,1.751,.57*s,3.249,.019,.04,blue,cloth)
      for(let i=-3;i<=1;i++)goblet(b,.455*i-.134,1.753,s*.268,(i+s)%3?brass:steel)
    }
    for(let j=0;j<7;j++){
      pin(1.094,1.792+.077*j,0,.472,.069,ivory,0)
      pin(1.095,1.822+.077*j,0,.484,.021,j%2?blue:gold)
    }
  }else if(id===50){
    for(let i=-2;i<=2;i++)for(const s of sides){
      const x=.629*i,z=s*.32
      pin(x,1.847,z,.268,.323,(i+s)%2?0xaecb7a:ivory,cloth)
      for(const y of [1.754,1.946])pin(x,y,z,.272,.029,rope,wood)
      for(let j=0;j<7;j++)part(b.egg,x+.17*sin(j*2.46),2.019,z+.14*cos(j*2.46),.058,.025,.079,j%2?green:rope,leaf)
    }
  }else{
    for(const s of sides){
      const x=.861*s
      for(let j=0;j<5;j++){
        const y=1.704+j*.158
        pin(x,y,0,.6,.102,j%2?ink:steel)
        pin(x,y+.053,0,.613,.063,j%2?blue:brass)
      }
      for(let j=0;j<7;j++)pin(x+.549*sin(j*tau/7),2.493,.549*cos(j*tau/7),.053,.127,brass)
      pin(x,2.568,0,.139,.362,iron)
      part(b.hoop,x,2.691,0,.38,.38,.614,brass,metal,0,half)
      for(let j=0;j<3;j++)part(b.cube,x,2.691,0,.704,.059,.061,brass,metal,0,0,j*PI/3)
    }
  }
}
function filter(b,id){
  const {box,part,pin}=b
  for(const s of sides){
    box(0,.954,1.574*s,4.13,.231,.144,blue,metal)
    for(let j=-6;j<=6;j++)b.disc(j*.312,.969,s*1.672,.041,.073,brass)
    for(const r of sides)box(1.961*r,.896,s*1.562,.121,.43,.182,brass,metal)
  }
  if(id===9){
    for(const s of sides){
      const x=1.884*s
      pin(x,1.164,0,.191,1.264,brass)
      pin(x,1.746,0,.247,.17,iron)
      wheel(b,x,1.746,.266,.453)
      b.disc(x,1.758,.149,.117,.222,brass)
    }
    for(const [r,c] of [[.154,copper],[.071,ice]]){
      b.bend(Array.from({length:11},(_,i)=>[1.899-i*.381,1.288+(r<.1?.136:0),.924*sin(i*PI*.4)]),r,c,r<.1?light:metal,38)
    }
  }else{
    const collector=b.lathe([[.047,0],[.104,.164],[.123,.641],[.618,1.371],[.569,1.371],[.084,.657],[.04,.139]],11)
    for(let j=-1;j<=1;j++){
      const x=j*1.353,y=1.159+.185*j
      for(const s of sides)box(x,y-.198,s*.914,.114,(y-.827)*2,.11,walnut)
      box(x,y,.004,.161,.132,2.174,oak)
      part(collector,x,y+.018,0,1,1,1,brass,metal)
      pin(x,y+1.356,0,.556,.018,wine,glass)
      part(b.hoop,x,y+1.395,0,.63,.631,.62,gold,metal,0,half)
      for(const s of sides)b.bar(x,y+.111,x,y+.647,s*.092,.045,copper)
    }
  }
}
function pipe(b,id){
  const {box,disc,part,pin}=b
  for(const s of sides){
    box(s*1.736,1.103,.329,.348,.534,.457,iron,metal)
    disc(s*1.743,1.127,.626,.169,.249,brass)
    box(s*1.742,1.947,.418,.119,1.173,.119,brass,metal)
    if(id===13)gauge(b,s*1.742,2.183,.632,.369,-s*.638)
    if(id===63)for(let i=0;i<5;i++){
      const y=1.513+i*.156
      pin(s*1.743,y,.484,.24,.104,i%2?ice:steel,metal)
    }
    if(id===65){
      const x=s*1.756
      part(b.kit.vineCrest,x,2.044,.681,.391,.576,.046,gold,metal)
      disc(x,2.265,.542,.409,.264,blue)
      part(b.egg,x,2.291,.717,.132,.251,.073,0x71dcca,glass)
    }
  }
  if(id===13){
    box(0,3.652,.656,2.805,.13,.165,brass,metal)
    for(const s of sides)wheel(b,s*.788,3.668,.763,.394)
  }else if(id===63){
    pin(0,1.775,0,.317,3.511,copper,metal,half)
    for(let j=-6;j<=6;j++)pin(j*.217,1.775,0,.379,.074,steel,metal,half)
    b.bend([[-1.395,2.338,.452],[-1.38,2.066,.549],[0,2.064,.537],[1.377,2.066,.56],[1.438,2.337,.433]],.085,ice,glass,14)
  }else{
    for(const s of sides)b.bar(0,3.668,s*1.576,2.821,.449,.093,brass)
    part(b.kit.crownMark,0,3.286,.602,.328,.464,.082,gold,metal)
  }
}
function jars(b,id){
  const {box,part,pin}=b
  const c=id===19?green:id===51?blue:id===62?copper:wine
  for(let i=-1;i<=1;i++)for(const s of sides){
    const x=1.183*i,z=.512*s,h=1.19+.241*sin(i*4.38+s)
    for(const t of [.463,.761,.928]){
      pin(x,.347+h*t,z,t>.9?.342:t>.7?.474:.452,.036,t>.7?c:brass)
    }
    const y=.347+h*.633
    box(x,y,z+s*.453,.364,.341,.047,id===74?rope:ivory,cloth)
    for(let j=-1;j<=1;j++)box(x,y+j*.062,z+s*.482,j?.161:.266,.024,.019,c,cloth)
    b.disc(x+.163,y-.098,z+s*.483,.068,.042,velvet)
    const lid=.429+h*1.165
    if(id===19){
      pin(x,lid+.038,z,.253,.086,ivory,cloth)
      pin(x,lid+.105,z,.096,.087,walnut,wood)
    }else if(id===51){
      for(let j=0;j<4;j++){
        const a=j*1.573
        part(b.egg,x+.151*sin(a),lid+.132,z+.138*cos(a),.078,.234,.112,j%2?green:0x147e82,leaf,.41*cos(a),-.42,a)
      }
    }else if(id===62){
      pin(x,lid+.073,z,.132,.177,copper)
      pin(x,lid+.213,z,.055,.159,brass)
      gauge(b,x,lid+.386,z,.177,i*.591-.341*s)
    }else{
      pin(x,lid+.058,z,.299,.135,leather,stone)
      part(b.egg,x,lid+.137,z,.204,.137,.206,oak,stone)
      for(let j=0;j<4;j++)part(b.cube,x,lid+.219,z,.074,.037,.385,j%2?rope:ink,wood,0,0,j*PI/4)
    }
  }
}


function sacks(b,id){
  const {box,part,pin,bar}=b
  const sand=id===67||id===54,c=id===57?copper:id===55?ice:sand?rope:steel
  for(const s of sides){
    const x=1.942*s
    box(x,1.259,-.426,.114,2.028,.166,walnut)
    box(x,1.264,-.436,.137,1.251,.189,c,metal)
    box(x,.436,-.385,.141,.188,.357,brass,metal)
    b.disc(x,2.164,-.341,.054,.143,gold)
    bar(s*1.941,1.663,s*1.32,2.223,-.517,.093,brass)
  }
  box(0,2.214,-.414,3.984,.154,.174,oak)
  box(0,2.288,-.414,3.934,.059,.19,c,metal)
  if(id===54){
    for(let j=0;j<5;j++){
      const x=.716*(j-2)
      part(b.cone,x,2.466,-.409,.217,.349,.194,j%2?ivory:rope,cloth,0,PI)
      pin(x,2.65,-.416,.211,.036,brass)
      pin(x,2.691,-.408,.147,.052,walnut,wood)
    }
  }else if(id===12){
    // The sounding pipes are graded from the low to the high register.
    for(let i=-3;i<=3;i++){
      const x=i*.467,h=.611+i*.117
      pin(x,2.308+h*.5,-.406,.127,h,brass)
      pin(x,2.299+h,-.414,.137,.058,gold)
      pin(x,2.338+h,-.416,.094,.031,coal)
    }
  }else if(id===68){
    for(let i=-2;i<=2;i++){
      const x=.664*i
      b.rim(x,2.187,-.35,.121,.129,steel)
      bar(x,2.11,x+.149,1.677,.012,.115,ivory,stone)
      box(x,2.114,-.163,.095,.104,.397,ivory,stone)
      for(const s of sides)part(b.egg,x+.146+.062*s,1.669,.035,.1,.142,.091,ivory,stone)
    }
  }else if(id===57){
    for(let j=-4;j<=4;j++){
      const x=.384*j
      pin(x,2.439,-.43,.156,.241,copper,metal)
      part(b.hoop,x,2.585,-.429,.14,.14,.614,gold,metal,0,half)
      pin(x,2.464,-.426,.052,.44,iron)
    }
  }else if(id===93){
    for(const s of sides){
      const x=1.182*s
      b.box(x,2.352,-.417,.806,.142,.378,iron,metal)
      bar(x,2.392,x+s*.26,3.172,-.431,.063,oak,wood)
      b.rim(x+.292*s,3.292,-.431,.104,.146,brass)
      for(let j=-1;j<=1;j++)box(x+.198*j,2.431,-.409,.081,.016,.273,coal)
    }
  }else{
    // Sieve gauge and scoop, or a comb with which to rake the salt.
    const scoop=b.lathe([[0,0],[.274,.057],[.349,.241],[.318,.228],[.281,.107],[0,.049]],8)
    for(const s of sides){
      const x=1.174*s
      part(scoop,x,2.284,-.423,1,1,1,c,metal)
      for(let i=0;i<8;i++)part(b.egg,x+.186*sin(2.413*i),2.491,-.417+.176*cos(2.413*i),.111,.104,.122,id===55?ivory:c,stone,i)
      bar(x,2.397,x-.505*s,2.768,-.471,.065,walnut,wood)
    }
    if(id===55){
      pin(0,2.646,-.441,.061,.712,steel)
      box(0,3.004,-.436,1.259,.091,.123,brass,metal)
      for(let i=-3;i<=3;i++)pin(i*.176,3.093,-.443,.028,.223,steel)
    }else{
      b.rim(0,2.646,-.435,.327,.357,brass)
      for(let j=-2;j<=2;j++){
        const h=2*Math.sqrt(.113-(j*.112)**2)
        box(j*.111,2.651,-.439,.029,h,.034,steel,metal)
        box(0,2.652+j*.108,-.412,h*.94,.027,.034,steel,metal)
      }
    }
  }
}
function crates(b,id){
  const {box,pin,part}=b
  const winefruit=id===11||id===46,cold=id===76||id===80
  const salt=id===81
  for(const s of sides){
    const x=s*1.903
    for(const z of sides)b.disc(s*1.445,.739,z*1.122,.087,.057,brass)
    box(x,1.64,-.939,.136,1.294,.133,oak)
    box(x,2.247,-.929,.184,.211,.188,brass,metal)
    box(x,1.489,-.929,.161,.111,.163,cold?steel:iron,metal)
    b.bar(s*1.91,1.741,s*1.46,2.216,-.951,.089,brass)
  }
  box(0,2.234,-.94,3.882,.125,.156,walnut)
  if(winefruit){
    for(let j=-2;j<=2;j++){
      const x=j*.628
      pin(x,2.173,-.946,.043,.219,green,wood)
      for(let i=0;i<6;i++){
        const r=.058*(i%3),a=i*2.42
        b.sphere(x+r*sin(a),1.706+.076*i,-.903+r*cos(a),.108,.104,.106,id===11?0x98123f:j%2?0x4e1758:0xb1bf45,glass)
      }
      for(const a of sides)part(b.egg,x+.104*a,2.149,-.808,.209,.086,.064,a<0?green:0x92ad30,leaf,.52*a)
    }
    if(id===46)for(const s of sides)goblet(b,1.273*s,2.281,-.929,gold)
    else part(b.kit.vineCrest,0,2.229,-.834,.352,.436,.058,gold,metal)
  }else if(salt){
    for(let i=-2;i<=2;i++){
      const x=i*.634
      b.rim(x,2.184,-.934,.079,.11,brass)
      b.sphere(x,1.826,-.924,.138,.316,.092,i%2?blue:steel,metal,-.176)
      b.disc(x-.061,1.656,-.854,.029,.054,coal)
      for(const s of sides)part(b.egg,x+s*.059,2.081,-.91,.078,.133,.058,steel,metal,s*.573)
    }
    for(const s of sides)pin(s*1.524,2.413,-.935,.128,.267,ivory,stone)
  }else if(cold){
    for(const s of sides){
      const x=1.277*s
      b.rim(x,2.212,-.946,.124,.148,steel)
      if(id===76){
        b.bar(x-.354,1.442,x+.202,2.092,-.917,.068,steel)
        b.bar(x+.354,1.442,x-.202,2.092,-.917,.068,steel)
        b.disc(x,1.862,-.851,.066,.104,gold)
        for(const d of sides)box(x+.302*d,1.463,-.916,.149,.073,.076,iron,metal)
      }else{
        for(let i=-3;i<=3;i++){
          const h=.413+.294*cos(i*2.71)
          part(b.cone,x+i*.158,2.181-h*.5,-.88,.081,h,.071,i%2?ice:0xdbeef5,rime,0,PI)
        }
      }
    }
    if(id===80){
      box(0,2.451,-.952,3.848,.309,.269,0x6eafb8,rime)
      for(let i=-8;i<=8;i++){
        const x=i*.215,h=.267+.186*cos(i*3.12)
        part(b.egg,x,2.595,-.946,.171,h,.139,ice,rime,.054*i)
      }
    }
    b.disc(0,2.121,-.91,.398,.094,blue)
    for(let i=0;i<4;i++)box(0,2.125,-.848,.689,.043,.042,ice,metal,i*.25*PI)
  }else if(id===86){
    for(let j=-3;j<=3;j++){
      const x=j*.46
      box(x,2.319,-.939,.264,.077,.282,brass,metal)
      part(b.egg,x,2.652,-.938,.164,.373,.142,[wine,amber,green,ice,steel,velvet,blue][j+3],glass)
    }
  }else if(id===41){
    for(let j=-2;j<=2;j++){
      const x=j*.63
      b.disc(x,2.225,-.774,.106,.272,copper)
      b.disc(x,2.226,-.599,.063,.119,gold)
      pin(x,2.134,-.552,.04,.211,brass)
      box(x,2.368,-.716,.24,.073,.044,ebony)
      pin(x,2.298,-.716,.026,.113,iron)
    }
  }else{
    for(let j=-3;j<=3;j++){
      const x=j*.472
      b.rim(x,2.173,-.874,.108,.114,gold)
      pin(x,1.918,-.867,.032,.331,brass)
      for(let i=0;i<2;i++)box(x+.048,1.783+i*.068,-.867,.144,.041,.046,brass,metal)
    }
  }
}
function survey(b,id){
  const {box,part,pin}=b
  const goldLeaf=id===38
  box(0,.52,.078,3.01,.087,.093,oak)
  for(const s of sides){
    box(0,.813,s*.689,3.227,.093,.056,brass,metal)
    box(1.51*s,.359,.008,.245,.155,1.393,brass,metal)
    b.disc(s*1.153,2.496+.06*s,.107,.104,.154,brass)
  }
  for(const s of sides){
    box(0,.762,s*.501,2.768,.372,.207,walnut)
    for(const x of [-.828,0,.828]){
      box(x,.752,s*.612,.79,.255,.088,oak)
      b.disc(x,.76,.681*s,.068,.078,brass)
    }
    box(0,.591,.6*s,2.754,.062,.101,brass,metal)
  }
  for(let i=-6;i<=6;i++)box(.133*i,2.436+i*.007,.068,.021,i%2?.041:.075,.026,ink,metal)
  for(let j=-1;j<=1;j++)box(-.935,1.088,.33+.092*j,j?.373:.429,.011,.014,ink,0)
  pin(-.709,1.087,.446,.052,.047,velvet,cloth)
  if(id===36){
    box(.923,1.266,-.508,1.388,.506,.228,walnut)
    for(let j=0;j<7;j++){
      const h=.43+.299*sin(j*2.45)
      pin(.442+.164*j,1.482+h*.5,-.546,.051,h,coal,stone)
      pin(.444+.164*j,1.546,-.545,.063,.057,ivory,cloth)
    }
  }else if(goldLeaf){
    for(let i=0;i<9;i++){
      part(b.cube,-1.235,1.061+i*.044,-.299,.615,.053,.412,i%2?ivory:gold,metal,0,0,i*.063)
      pin(.819+.086*i,1.061,-.392,.037,.135,gold)
    }
    b.disc(0,1.847,.203,.363,.163,brass)
    b.disc(0,1.849,.061,.07,.237,iron)
    part(b.kit.crownMark,0,1.691,.311,.359,.372,.031,ivory,metal)
  }else{
    for(let i=-2;i<=2;i++){
      const x=.928+i*.324
      b.flask(x,1.004,-.481,.451+.057*i,i%2?blue:green)
    }
    box(-.773,1.094,-.391,1.053,.137,.305,copper,metal)
    for(let i=0;i<4;i++)pin(-1.112+.215*i,1.238,-.401,.084,.24-.013*i,copper)
  }
}


function accounts(b,id){
  const {box,pin,part}=b
  if(id===2){
    // Coin rolls, punched receipt, red wax and the clerk's seal.
    for(let i=-2;i<=2;i++){
      const h=3+Math.abs(i)*2
      for(let k=0;k<h;k++)pin(i*.265,1.358+k*.049,.731,.109,.044,k%2?gold:brass)
    }
    b.disc(0,1.038,.891,.166,.062,brass)
    for(const s of sides){
      pin(s*.705,1.442,-.341,.104,.199,walnut,wood)
      pin(s*.705,1.583,-.341,.089,.082,brass)
    }
    pin(.468,1.476,.358,.098,.086,velvet,cloth)
  }else{
    for(let j=0;j<3;j++){
      const x=1.219-j*.371
      b.flask(x,1.345,-.797,.713+j*.12,j%2?blue:green)
      b.flask(-x,1.344,.784,.908-j*.141,j%2?wine:amber)
    }
    for(const s of sides){
      const x=1.641*s
      box(x,.971,s*.941,.664,.524,.07,walnut)
      box(x,.997,s*.99,.528,.36,.041,ivory,cloth)
      for(let i=0;i<4;i++)box(x-.137+i*.089,.98,s*1.031,.036,.246,.054,ink)
      part(b.kit.star,x,.741,.996*s,.063,.071,.043,brass,metal)
    }
  }
}
function instruments(b,id){
  const {box,part,pin}=b
  if(id===5){
    // Manuscript on a small tilted stand behind the pipe blanks.
    for(const s of sides)box(.614+s*1.029,1.764,-.799,.079,.937,.113,oak)
    box(.614,2.316,-.792,2.436,1.034,.091,walnut)
    for(const s of sides){
      const x=.614+s*.558
      box(x,2.351,-.738,1.098,.879,.044,ivory,cloth,.039*s)
      for(let i=-2;i<=2;i++)box(x,2.308+i*.097,-.706,.912,.021,.024,ink,0,.038*s)
      for(let j=-2;j<=2;j++){
        const y=2.312+.092*cos(j*1.816+s)
        b.disc(x+j*.153,y,-.684,.047,.027,ink)
        box(x+.04+j*.153,y+.066,-.68,.018,.148,.016,ink)
      }
    }
  }else{
    const bell=b.lathe([[.167,0],[.121,.047],[.083,.277],[.04,.359],[0,.366]],10)
    for(const s of sides)box(.514+s*1.321,2.046,-.832,.132,1.514,.169,oak)
    box(.514,2.794,-.819,2.927,.113,.171,brass,metal)
    for(let i=-2;i<=2;i++){
      const x=.51+.521*i,h=1.211+.234*i,y=2.664-.36*h
      part(bell,x,y,-.639,h,h,h,i%2?copper:brass,metal)
      pin(x,y+.361*h,-.713,.044,.294,iron)
      part(b.egg,x,y-.026,-.634,.079,.106,.066,gold,metal)
    }
  }
}
function tools(b,id){
  const {box,part,pin,bar}=b
  if(id===7){
    // Sight vanes in the vise and spare bolts on the lower shelf.
    box(-1.814,2.074,0,.704,.693,.158,steel,metal)
    b.rim(-1.815,2.574,0,.259,.25,brass)
    box(-1.806,2.574,.023,.521,.022,.042,steel,metal)
    box(-1.806,2.574,.023,.022,.5,.042,steel,metal)
    for(const s of sides){
      box(1.411*s,.539,.124,.219,.139,1.219,oak)
      box(1.416*s,.406,0,.179,.287,.129,walnut)
    }
    for(let j=0;j<6;j++){
      const z=j*.164-.311
      pin(.01,.638,z,.045,3.063,rope,wood,half)
      part(b.cone,1.55,.635,z,.073,.309,.073,steel,metal,-half)
    }
  }else{
    box(-1.831,1.93,0,.439,.191,.667,walnut)
    b.rim(-1.842,2.177,.014,.353,.267,brass)
    for(let j=-2;j<=2;j++){
      const x=-1.837+.157*j
      part(b.egg,x,2.457,.015,.091,.157+.064*(j%2),.106,gold,metal,-.193*j)
      b.disc(x,2.401,.086,.046,.062,wine,glass)
    }
    bar(-2.122,2.28,-1.493,2.242,.047,.113,brass)
    box(.433,1.37,-.913,2.87,.139,.087,copper,metal)
    for(let j=0;j<9;j++)pin(.254*j-.601,1.465,-.863,.067,.138,j%3?gold:wine,metal)
  }
}
function coffer(b,id){
  const {box,disc,part,bar}=b
  // The old duty chest has a posted roster. The bonded strongbox is chained.
  if(id===16){
    for(const s of sides)bar(s*1.34,1.654,s*.832,2.202,.878,.064,brass)
    box(0,1.933,.963,1.329,.757,.079,walnut)
    box(0,1.966,1.022,1.181,.627,.049,ivory,cloth)
    for(let j=0;j<4;j++)box(-.071,1.802+j*.106,1.057,.824-.073*j,.038,.027,ink)
    disc(.397,1.776,1.071,.126,.048,velvet)
    for(const s of sides)disc(s*.502,2.197,1.059,.052,.041,brass)
  }else{
    for(const s of sides){
      for(let j=0;j<9;j++){
        const t=j*.125,x=s*(.32+1.149*t)
        part(b.hoop,x,1.553+.447*t,1.052-.127*t,.143,.087,.513,j%2?steel:iron,metal,.349*s,j%2?.773:0)
      }
      box(s*1.43,1.964,.894,.176,.194,.358,iron,metal)
    }
    box(0,1.491,1.111,.59,.369,.169,iron,metal)
    b.rim(0,1.742,1.119,.197,.216,gold)
    disc(0,1.487,1.199,.086,.079,brass)
  }
}
function candles(b,id){
  const {box,pin,part}=b
  for(const s of sides){
    box(2.161*s,1.809,-.804,.144,1.065,.216,oak)
    box(2.161*s,2.343,-.817,.211,.21,.244,brass,metal)
  }
  box(0,2.439,-.82,4.276,.175,.148,walnut)
  if(id===18){
    for(let j=-6;j<=6;j++){
      const x=.317*j,h=.463+.161*sin(j*3.261)
      pin(x,2.431-h*.5,-.807,.02,h,rope,cloth)
      pin(x,2.083-h*.5,-.814,.083,h+.158,ivory)
      part(b.egg,x,1.978-h,-.819,.081,.116,.086,ivory)
    }
    for(let i=-3;i<=3;i++)b.disc(i*.543,2.44,-.704,.049,.119,gold)
  }else{
    for(let i=-3;i<=3;i++){
      const x=i*.571
      b.rim(x,2.386,-.777,.087,.102,gold)
      box(x,2.085,-.718,.363,.497,.061,ivory,cloth)
      for(const y of [2.172,2.071])box(x,y,-.678,.255,.029,.041,ink)
      b.disc(x,1.97,-.667,.071,.052,i%2?green:velvet)
    }
  }
}
function samples(b,id){
  const {box,part,pin}=b
  for(const s of sides){
    box(s*1.973,2.043,-.798,.121,1.514,.176,walnut)
    b.disc(s*1.976,2.734,-.684,.088,.114,brass)
  }
  box(0,2.786,-.814,4.156,.176,.168,brass,metal)
  if(id===23){
    for(let i=-4;i<=4;i++){
      const x=.42*i,h=.344+.093*cos(i*3.87)
      pin(x,2.595,-.778,.024,.398,green,wood)
      part(b.egg,x,2.277,-.771,.121,h,.121,i%2?amber:0xb44613,glass,.134*sin(i))
      part(b.egg,x-.044,2.341,-.667,.03,.093,.039,0xffc649,light,.103)
    }
  }else if(id===71){
    for(let j=-3;j<=3;j++){
      const x=.55*j,y=2.197+j*.099
      pin(x,(2.711+y)*.5,-.803,.061,2.778-y,brass)
      part(b.egg,x,y,-.804,.176,.372,.146,[velvet,amber,gold,green,ice,blue,0x774590][j+3],glass)
    }
  }else{
    for(let j=-1;j<=1;j++){
      const x=1.27*j
      pin(x,2.714,-.794,.092,.374,copper)
      gauge(b,x,2.513,-.683,.287,.748*j-.251)
    }
    for(const s of sides){
      const x=1.489*s
      b.bend([[x,2.724,-.879],[x,3.074,-.8],[x*.443,3.074,-.799],[x*.413,2.768,-.83]],.048,blue,metal)
    }
  }
}
function tasting(b,id){
  const {box,bar,pin,part}=b
  if(id===28){
    // Cup fragments and gilded seams on the two work plates.
    for(const s of sides){
      const x=1.471*s
      for(const j of [-1,0,1])part(b.egg,x+.21*j,1.481,.078+.068*j,.113,.083,.211,j?ivory:steel,metal,.661,.268,j*1.121)
      box(x,1.546,.023,.426,.031,.039,gold,metal,-.262*s)
    }
    box(0,.913,.915,1.638,.354,.043,wine,cloth)
    for(let j=-3;j<=3;j++)bar(.211*j-.044,.836,.211*j+.045,1.029,.938,.041,gold)
  }else{
    box(0,1.724,-.882,1.953,.867,.104,ebony)
    for(let i=-4;i<=4;i++){
      const x=i*.204
      box(x,1.814,-.808,.177,.551,.044,[0xffd081,0xe1b54b,amber,copper,0x972f18,0xba263c,velvet,0x751731,0x591534][i+4],glass)
      pin(x,2.137,-.825,.038,.081,brass)
    }
    for(const s of sides){
      pin(1.459*s,1.472,.103,.283,.072,ivory,0)
      pin(1.458*s,1.562,.096,.032,.182,gold)
      part(b.cone,1.459*s,1.774,.102,.151,.272,.144,0xc43855,glass,0,PI)
    }
  }
}


function press(b,id){
  const {box,disc,pin,part}=b
  for(const s of sides){
    const x=s*1.922
    box(x,2.712,.343,.161,1.729,.098,brass,metal)
    for(let j=-4;j<=4;j++)box(x,2.707+.167*j,.402,j%2?.063:.137,.021,.029,iron,metal)
    box(s*1.223,4.531,.474,1.384,.116,.068,brass,metal)
  }
  const bottle=id===100
  for(const y of [1.482,1.591,1.814])part(b.hoop,0,y,0,1.441,1.441,.87,id===31?velvet:iron,metal,0,half)
  if(bottle){
    box(0,.579,1.624,2.783,.164,.521,walnut)
    for(const s of sides)box(1.099*s,.412,1.643,.143,.413,.35,oak)
    for(let i=-3;i<=3;i++){
      const x=.371*i
      b.flask(x,.667,1.598,.814,i%2?blue:green)
      pin(x,1.581,1.596,.067,.157,rope,wood)
    }
    box(0,1.718,1.599,2.756,.134,.289,brass,metal)
    for(const s of sides)box(s*1.279,1.198,1.589,.094,1.033,.087,steel,metal)
  }else{
    disc(0,1.024,1.521,.68,.239,brass)
    disc(0,1.029,1.656,.592,.108,id===31?velvet:blue)
    if(id===31){
      part(b.kit.moon,0,1.055,1.732,.424,.44,.066,gold,metal,.859)
      for(let j=-4;j<=4;j++)part(b.egg,j*.254,1.454,1.177-.027*j*j,.177,.239+.171*sin(j*4.7),.371,wine,glass)
    }else{
      box(0,.988,1.739,.473,.384,.107,brass,metal)
      b.rim(0,1.233,1.776,.127,.184,gold)
      disc(0,1.026,1.811,.066,.069,iron)
      for(const s of sides)for(let j=0;j<6;j++)part(b.hoop,s*(.574+.237*j),1.197+.103*j,1.594-j*.244,.159,.106,.566,steel,metal,.416*s,j%2?.785:0,s*.709)
    }
  }
}
function alembic(b,id){
  const {box,part,pin}=b
  if(id===52){
    b.bend([[1.648,3.432,.836],[2.213,3.279,.893],[2.267,2.579,.876],[1.537,2.195,.926],[1.436,1.26,1.256]],.106,copper,metal,16)
    box(2.12,2.956,.779,.198,1.018,.227,brass,metal)
    for(const y of [2.506,3.237])b.disc(2.126,y,.917,.078,.133,iron)
    pin(1.436,.916,1.259,.057,.759,0xba102e,glass)
    part(b.kit.moon,-.714,3.478,1.587,.236,.244,.041,gold,metal,.843)
  }else{
    // Two receivers flank the central collection urn.
    for(const i of [0,2]){
      const x=.534+.839*i
      pin(x,.506,1.483,.238,.383,[wine,amber,green][i],glass)
      pin(x,.856,1.48,.165,.36,brass)
      pin(x,1.084,1.482,.067,.169,steel)
      box(x,.612,1.728,.282,.141,.043,ivory,cloth)
      for(let j=0;j<=i;j++)box(x-.056+.054*j,.611,1.755,.029,.089,.027,ink,0)
    }
    box(1.373,1.187,1.482,1.875,.124,.147,copper,metal)
    b.bend([[1.396,1.192,1.469],[1.396,1.393,.978],[1.401,1.687,.709]],.044,gold)
  }
}
function draft(b,id){
  const {box,pin,part}=b
  for(let j=0;j<16;j++){
    const a=tau*j/16,x=1.72*sin(a),z=1.72*cos(a)
    pin(x,1.047,z,.067,.128,steel)
    if(j%2)continue
    pin(x,1.292,z,.031,.484,iron)
    part(b.cube,x,1.516,z,.29,.051,.141,brass,metal,0,0,a)
  }
  part(b.hoop,0,1.517,0,1.719,1.719,.624,brass,metal,0,half)
  if(id===59){
    for(let j=0;j<4;j++)part(b.cube,0,1.536,0,.083,.097,3.436,iron,metal,0,0,j*PI/4)
    pin(0,1.631,0,.163,.179,steel)
    pin(0,1.912,0,.059,.717,brass)
    box(0,2.259,0,2.671,.071,.096,brass,metal,.026)
    part(b.egg,1.226,2.281,0,.384,.304,.057,velvet,metal)
    for(let i=-2;i<=2;i++)box(-1.069+.119*i,2.225,0,.093,.441,.074,blue,metal,.287)
    b.disc(0,2.277,.071,.116,.066,gold)
  }else{
    for(let j=-3;j<=3;j++)box(j*.384,1.548,0,.084,.102,2*Math.sqrt(2.923-(j*.384)**2),steel,metal)
    for(let j=-1;j<=1;j++){
      const x=.697*j
      b.bend([[x,1.543,-1.351],[x,1.974,-1.197],[x,2.044,-.688],[x,1.847,-.316]],.142,copper,metal)
      pin(x,1.711,-.316,.078,.273,ice,light)
      pin(x,1.557,-.305,.106,.041,ice,glass)
    }
  }
}
function chalice(b,id){
  const {box,pin,part}=b
  const colour=id===47?velvet:id===97?0xe8204b:blue
  for(const [y,r] of [[1.929,.936],[2.298,.497],[2.914,.421],[3.048,.466],[4.691,.524],[5.497,1.121],[5.751,1.132]])
    part(b.hoop,0,y,0,r,r,.705,brass,metal,0,half)
  for(let j=0;j<14;j++){
    const a=tau*j/14
    for(const [y,r] of [[2.147,.794],[5.619,1.144]])part(b.egg,r*sin(a),y,r*cos(a),.118,.121,.061,j%2?colour:gold,glass,0,0,a)
  }
  for(const s of sides){
    box(0,1.055,s*1.224,1.607,1.139,.195,colour,brocade)
    box(0,1.458,s*1.318,1.681,.096,.057,gold,metal)
    part(id===47?b.kit.crownMark:b.kit.moon,0,id===47?.676:1.058,s*1.349,.496,.456,.081,gold,metal,id===47?0:.869,0,s<0?PI:0)
    if(id===92){
      b.disc(1.199*s,.94,1.046,.554,.926,walnut,wood)
      b.rim(1.2*s,.94,1.513,.537,.528,brass)
      b.disc(1.19*s,.848,1.578,.133,.193,brass)
    }else if(id===47){
      for(const r of sides)b.candle(1.178*s,1.732,1.156*r,.756+.163*s*r)
      for(const r of sides){
        pin(1.179*s,1.641,1.156*r,.206,.171,brass)
        box(.571*s,1.526,1.156*r,1.357,.127,.239,brass,metal)
      }
    }else{
      b.bend([[s*.821,5.778,0],[s*1.161,5.921,.133],[s*1.383,5.496,.259],[s*1.465,4.187,.387]],.056,colour,glass,16)
      part(b.egg,s*1.471,4.114,.389,.079,.166,.074,colour,glass)
    }
  }
}


function iceRack(b,id){
  const {part,box,disc,bar}=b
  const face=1.198
  for(const s of sides){
    const x=s*2.086
    box(x,3.818,1.294,.133,1.865,.071,brass,metal)
    for(let j=-4;j<=4;j++)box(x,3.793+.194*j,1.345,j%2?.064:.108,.027,.024,blue,metal)
  }
  if(id===21){
    // Cooling wax bars are still attached to the dipping rail.
    box(0,4.764,face,4.219,.181,.111,brass,metal)
    for(let i=-5;i<=5;i++){
      const x=.306*i,h=.589+.244*cos(i*7.18)
      box(x,4.412,face,.036,.632,.044,rope,cloth)
      box(x,4.251-h*.5,face,.219,h,.121,ivory,0)
      part(b.egg,x,4.232-h,face,.101,.137,.074,ivory)
    }
  }else if(id===70){
    for(const s of sides){
      const x=.961*s
      box(x,3.751,face,.314,2.292,.107,steel,metal)
      for(let i=0;i<16;i++)part(b.egg,x-.17*s,2.753+.127*i,face,.132,.061,.069,steel,metal,s*.376)
      box(x,4.632,face+.082,.23,.671,.143,oak)
      disc(x,2.777,face+.065,.087,.081,brass)
      b.rim(x,4.971,face,.161,.207,brass)
    }
    for(const s of sides)bar(1.965*s,.557,1.442*s,1.106,1.247,.095,brass)
  }else{
    for(let j=-2;j<=2;j++){
      const x=j*.691,y=4.441-.556*Math.abs(j)
      box(x,(y+2.64)*.5,face,.407,y-2.64,.148,blue,metal)
      part(b.egg,x,y,face,.214,.391,.091,ice,rime)
      for(let i=2.898;i<y;i+=.262)box(x,i,face+.094,.344,.041,.064,gold,metal)
    }
    for(const s of sides)bar(0,5.062,1.895*s,3.329,face,.088,gold)
  }
  for(const y of [.382,2.593]){
    box(0,y,1.316,4.107,.067,.066,brass,metal)
    for(let j=-4;j<=4;j++)disc(.412*j,y,1.347,.047,.056,blue)
  }
}
function frost(b,id){
  const {box,part,pin,disc}=b
  for(const s of sides){
    const x=1.941*s
    box(x,.512,1.771,.283,.502,.306,iron,metal)
    pin(x,1.241,1.771,.087,1.676,brass)
    part(b.egg,x,2.229,1.769,.139,.248,.117,ice,rime)
    for(const y of [.576,1.171,1.98])pin(x,y,1.768,.144,.092,blue)
  }
  if(id===44){
    // Survey rod and a maximum / minimum thermometer at the snow table.
    box(-1.989,2.119,1.911,.362,3.6,.166,blue,metal)
    box(-1.989,2.103,2.026,.116,2.914,.078,ice,glass)
    box(-1.989,1.329,2.098,.049,1.201,.051,velvet,light)
    disc(-1.989,.766,2.098,.106,.071,velvet)
    for(let j=0;j<14;j++)box(-1.869,1.101+.184*j,2.035,j%2?.112:.172,.041,.054,ivory)
    for(const y of [.687,.959,1.159])box(.045,y,1.766,3.933,.059,.091,brass,metal)
    gauge(b,1.941,1.682,1.979,.423,.166)
  }else{
    for(const s of sides){
      const x=1.941*s
      b.bend([[x,1.944,1.761],[.886*s,1.558,1.781],[0,1.44,1.785]],.064,rope,cloth)
      b.bar(.259*s,.379,-.256*s,1.379,1.795,.101,steel)
      box(.174*s,.456,1.789,.223,.088,.132,brass,metal)
      b.rim(.249*s,1.392,1.789,.137,.167,gold)
    }
    box(0,.414,1.801,1.271,.198,.373,oak)
    disc(0,.884,1.844,.097,.108,iron)
  }
}
function fragments(b){
  const {box,part,bar}=b
  // A section of the broken rose window lies between the surviving jambs.
  for(const s of sides){
    const x=s*1.224
    for(let j=-2;j<=2;j++)part(b.egg,x+.15*j,.437,.732,.151,.204,.114,j%2?ice:steel,rime,.719*j)
    box(x,.786,.362,.776,.15,.288,brass,metal)
    bar(x,.802,x-.357*s,1.34,.49,.077,gold)
    bar(x,1.093,x-.321*s,.836,.537,.066,green)
  }
  b.rim(.337,1.297,.382,.638,.626,brass)
  for(let i=0;i<5;i++){
    const a=i*tau/5
    part(b.egg,.337+.284*sin(a),1.29+.278*cos(a),.382,.118,.311,.066,i===2?blue:ice,glass,-a)
  }
  b.disc(.337,1.292,.463,.119,.131,gold)
}
function hoopStand(b){
  const {box,part}=b
  for(const s of sides){
    box(s*1.453,1.622,.817,.13,.919,.138,brass,metal)
    b.disc(s*1.452,1.729,.931,.109,.121,steel)
    b.bar(s*1.461,1.919,s*.838,1.632,.806,.091,brass)
    for(let i=0;i<8;i++){
      box(s*1.455,1.317+.092*i,.912,i%2?.073:.115,.024,.024,iron,metal)
    }
  }
  box(0,1.479,.789,2.916,.088,.136,steel,metal)
  for(let j=-3;j<=3;j++)part(b.egg,.327*j,1.483,.881,.066,.048,.063,gold,metal)
  b.disc(0,1.639,.861,.073,.132,brass)
  gauge(b,0,1.63,.928,.277,-.875)
}


function pressGrapes(b){
  const {pin,part,disc,box}=b
  for(const s of sides){
    const x=s*1.932
    box(x,2.676,.308,.182,1.524,.09,brass,metal)
    for(let i=0;i<=7;i++)box(x,2.041+.178*i,.364,i%2?.063:.131,.028,.021,iron,metal)
    disc(x,4.458,.464,.172,.098,brass)
  }
  wheel(b,0,1.402,1.596,.268,gold)
  for(let j=-6;j<=6;j++){
    const a=j*.224,x=1.352*sin(a),z=1.352*cos(a)
    sphereCluster(x,2.016,z,j)
    if(j%3===1||j===-4)part(b.egg,x+.061,2.218,z,.232,.101,.149,green,leaf,-.394)
  }
  function sphereCluster(x,y,z,j){
    for(const s of sides)part(b.egg,x+s*.076,y,z+.061*s,.146,.137,.123,j%3?0x951636:0x502057,glass)
    part(b.egg,x,y+.153,z,.124,.142,.128,j%2?wine:0xb42b48,glass)
  }
  pin(0,.584,1.84,.31,.036,wine,glass)
}
function offering(b){
  const {part,box,disc}=b
  for(let j=0;j<3;j++){
    const y=1.24+j*1.05,z=(2.29-y)*.714
    box(0,y-.069,z+.442,4.055,.09,.068,brass,metal)
    for(let k=-2;k<=2;k++)disc(k*.831,y-.074,z+.477,.062,.053,gold)
  }
  box(0,.614,1.141,3.704,.561,.044,wine,brocade)
  for(const s of sides){
    box(0,.614+.227*s,1.174,3.726,.043,.029,gold,metal)
    for(const x of [.549,1.027,1.525])part(b.kit.star,s*x,.608,1.164,.109,.15,.082,gold,metal)
  }
  disc(0,.609,1.197,.304,.087,brass)
  disc(0,.609,1.246,.248,.043,velvet)
  part(b.kit.moon,0,.619,1.282,.184,.189,.036,ivory,metal,.873)
}
function ruler(b){
  const {box,bar,part,disc}=b
  for(const s of sides){
    const x=s*2.103
    box(x,2.853,.398,.233,4.561,.136,brass,metal)
    for(let j=-12;j<=12;j++)box(x,2.85+.171*j,.479,j%4?.092:.211,.031,.031,ink,metal)
    disc(x,5.169,.421,.213,.119,gold)
    disc(x,5.169,.5,.138,.062,wine)
    for(const y of [.436,3.318])box(s*1.892,y,.765,.676,.107,.825,brass,metal)
  }
  for(const s of sides){
    bar(0,5.02,.934*s,3.576,.93,.123,gold)
    bar(.711*s,3.935,.913*s,3.532,.911,.072,steel)
    bar(s*.62,3.984,s*.081,3.984,.939,.066,brass)
  }
  disc(0,5.001,.911,.213,.175,brass)
  part(b.kit.star,0,5.001,1.012,.172,.184,.079,ivory,metal)
  wheel(b,0,3.994,1,.147)
}
function tap(b){
  const {disc,box,bar,pin,part}=b
  for(const s of sides){
    bar(s*.424,1.405,s*1.082,1.405,2.039,.073,gold)
    disc(s*.856,1.86,2.079,.147,.168,copper)
    b.rim(s*.856,1.666,2.176,.17,.256,gold)
    box(1.187*s,.786,2.016,.416,.604,.061,iron,metal)
    for(const y of [.586,.977])disc(1.187*s,y,2.075,.067,.082,gold)
    b.rim(s*.135,2.859,2.096,.251,.192,brass)
  }
  disc(0,2.846,2.07,.162,.174,velvet)
  part(b.kit.star,0,2.846,2.158,.112,.143,.079,gold,metal)
  pin(0,1.641,2.338,.078,.413,copper)
  wheel(b,0,1.906,2.356,.281,brass)
  disc(0,1.91,2.413,.074,.117,velvet)
  pin(0,.747,2.423,.326,.052,wine,glass)
}
function haul(b){
  const {part,box,pin}=b
  for(const s of sides){
    const x=s*.516
    for(const z of [-1.39,-.372]){
      part(b.hoop,x,1.377,z,.507,.507,1.794,leather,metal,0,0,half)
      box(x,1.891,z,.166,.067,.171,brass,metal)
      pin(x,1.928,z,.046,.059,iron)
    }
    part(b.cube,s*.592,.81,2.012,.19,.183,.727,leather,wood,0,-.064)
    for(const z of [1.708,2.303])box(s*.592,.812,z,.216,.212,.073,brass,metal)
    box(s*.588,.871,.339,.148,.357,.084,brass,metal)
    b.rim(s*.588,.599,.387,.108,.169,gold)
  }
  box(0,.836,.285,1.622,.178,.12,walnut)
  box(0,.868,.389,.531,.334,.098,brass,metal)
  part(b.kit.crownMark,0,.763,.482,.205,.212,.051,wine,metal)
}
function feast(b){
  const {part,pin}=b
  for(let j=0;j<4;j++){
    const a=j*half,u=sin(a),v=cos(a)
    pin(u,1.409,v,.211,.054,j%2?amber:oak,0)
    for(const s of sides){
      part(b.cube,u+s*.315*v,1.257,v-s*.315*u,.033,.031,.434,brass,metal,0,0,a)
      part(b.egg,.804*u+s*.315*v,1.267,.804*v-s*.315*u,.061,.031,.124,steel,metal,0,0,a)
      part(b.egg,u+.086*s*v,1.499,v-.086*s*u,.096,.092,.124,j%2?wine:green,leaf,0,0,a)
    }
    const x=u*.604+.337*v,z=v*.604-.337*u
    pin(x,1.269,z,.096,.055,brass)
    pin(x,1.34,z,.034,.147,gold)
    part(b.kit.cup,x,1.402,z,.239,.192,.239,gold,metal)
  }
}

export const supplies={winch,planks,reels,sewing,fittings,staves,timber,screens,filter,pipe,jars,sacks,crates,survey,accounts,instruments,tools,coffer,candles,samples,tasting,press,alembic,draft,chalice,iceRack,frost,fragments,hoopStand,pressGrapes,offering,ruler,tap,haul,feast}
