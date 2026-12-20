import {PI,sin,cos} from './geometry.js'
import {wood,metal,cloth,stone,glass,light,fire,oak,walnut,ebony,iron,gold,brass,copper,ivory,wine,ash,coal,sides,half} from './cellar-workshop.js'
import {sideboard,cask,urn,bottleRow} from './cellar-banquet.js'

const steel=0xb8c2cb,hemp=0xb98651,blue=0x5a959b,umber=0x61331f

// Oak standards sit behind the hanging implements. Mortises and rivets stay
// on the front face so they read in silhouette even at an oblique angle.
export function trestle(b,h=4.35,w=2.24){
  const {box,bar,disc,pin}=b
  for(const s of sides){
    const x=s*w
    box(x,h/2,.697,.226,h,.384,walnut)
    for(const y of [.171,1.174,h-.37]){
      box(x,y,.691,.26,.152,.463,iron,metal)
      disc(x,y,.92,.047,.046,gold)
    }
    bar(x,h-1.01,x-.841*s,h-.167,.724,.161,oak,wood,.216)
    pin(x,h+.113,.697,.061,.268,brass)
  }
  box(0,h-.128,.736,w*2+.437,.242,.428,oak)
  box(0,h-.087,.959,w*2+.419,.042,.037,brass,metal)
  for(let i=-2;i<=2;i++)disc(i*w*.5,h-.167,.967,.046,.038,iron)
}
function rack(b){
  trestle(b)
  for(const y of [.274,.982,3.811])b.box(0,y,.736,4.512,.142,.171,oak)
  b.box(0,3.821,.896,4.462,.064,.158,brass,metal)
}
function tote({box,bar,disc},x,y,w,h,boards=3){
  box(x,y+h*.47,1.007,w,h*.928,1.09,walnut)
  for(let j=0;j<boards;j++)
    box(x,y+h*(j+.5)/boards,1.573,w-.074,h/boards-.029,.089,j%2?0x7c3f20:oak)
  for(const s of sides){
    const u=x+(w/2-.111)*s
    box(u,y+h*.5,1.64,.134,h,.091,umber)
    for(const v of [y+.118,y+h-.118])disc(u,v,1.694,.033,.035,brass)
  }
  bar(x-w*.397,y+.087,x+w*.397,y+h-.087,1.673,.133,hemp,wood,.084)
}
function crates(b){
  for(const s of sides)for(let j=0;j<2;j++){
    const x=s*1.156
    tote(b,x,.016+1.053*j,2.267,1.047)
    b.box(x+.237,j+.61,1.721,.478,.299,.027,ivory,cloth)
    b.disc(x+.329,j+.61,1.762,.101,.031,wine)
  }
  tote(b,-.225,2.094,2.468,1.142)
  b.box(1.641,2.083,1.234,.447,.096,.382,oak)
  b.candle(1.641,2.128,1.234,.574)
  b.flask(1.98,2.128,1.222,.684)
}
function stocks(b,long){
  const {box,bar,disc,rim,part,rod}=b
  rack(b)
  for(let j=0;j<(long?18:11);j++){
    const x=(j%6-2.5)*.583+(j>=12?.241:0),y=.363+.571*Math.floor(j/6)
    if(long){
      disc(x,y,1.039,.285,1.118,walnut,wood)
      disc(x,y,1.613,.25,.047,hemp,wood)
      for(const r of [.1,.178])rim(x,y,1.639,r,r,oak)
      bar(x-.032,y-.207,x+.048,y-.041,1.651,.022,ebony,wood)
    }else{
      const u=(j-5)*.356,h=2.558+.669*cos(j*3.71)
      box(u,h/2,.872,.311,h,.519,j%2?oak:hemp,wood,.055*sin(j*2.33))
      for(const a of [.161,.283])disc(u,h-a,1.151,.036,.025,iron)
    }
  }
  if(!long)for(let j=0;j<4;j++){
    box(-.291,.146+j*.297,1.433,3.846-.282*(j%2),.264,.509,j%2?walnut:oak)
    for(const s of sides)box(-.281+s*1.258,.146+j*.297,1.705,.094,.292,.061,iron,metal)
  }
  for(const s of sides){
    const u=s*1.268
    if(long){
      box(u+.34*s,3.736,.947,.198,.209,.378,brass,metal)
      bar(u,1.889,u+.34*s,3.719,1.058,.129,hemp,wood)
      box(u+.268*s,3.354,1.109,.754,.343,.207,steel,metal,-s*.176)
      box(u+.571*s,3.297,1.122,.196,.481,.223,iron,metal,-s*.176)
    }else{
      b.pin(u,3.806,.977,.066,.477,brass)
      part(rod,u,3.616,1.006,.048,.863,.048,brass,metal,half)
    }
  }
  if(long){
    box(0,3.651,.903,.093,.391,.38,brass,metal)
    for(const r of [.442,.539,.602])rim(0,3.019,.977,r,r,iron)
  }
}
function loops(b){
  const {box,rim,bar,disc}=b
  rack(b)
  for(const i of [-1,0,1]){
    const x=i*1.341
    box(x,3.651,1.041,.107,.406,.318,brass,metal)
    for(let n=0;n<4;n++){
      const r=.613-.043*n
      rim(x+.059*n,3.622-r-.22*n,1.061+.047*n,r,r,n%2?brass:iron)
      disc(x+.064*n,3.64-.22*n,1.107+.047*n,.059,.032,steel)
    }
  }
  for(const s of sides){
    const x=s*1.103
    for(let i=0;i<4;i++){
      const r=.636+.076*i
      b.pin(x,.12+i*.191,1.021,r*.761,.172,i%2?oak:walnut,wood)
      b.pin(x,.119+i*.19,1.021,r*.771,.053,iron)
    }
    bar(x-s*.492,.792,x+s*.496,1.229,1.225,.09,oak,wood)
    box(x+s*.443,1.293,1.225,.197,.491,.217,steel,metal,.4*s)
  }
}
function tackle(b,hoist){
  const {box,pin,rim,bar,bend,disc,part,rod}=b
  rack(b)
  for(const s of sides){
    const x=s*1.474
    for(let j=0;j<4;j++)rim(x+.029*s*j,2.878-.039*j,.973+.053*j,.579-j*.036,.795-j*.022,hemp,.843)
    box(x,3.744,1.039,.132,.188,.521,brass,metal)
    box(x,3.554,1.237,.193,.311,.338,walnut)
    for(const a of [3.474,3.675])box(x,a,1.246,.211,.06,.344,brass,metal)
    bar(x+.382,2.433,x+.477,1.844,1.195,.051,hemp,cloth)
    bend([[x+.461,1.873,1.195],[x+.573,1.698,1.201],[x+.274,1.568,1.193],[x+.27,1.756,1.209]],.042,brass)
  }
  for(const s of sides){
    pin(s*.317,3.201,1.023,.035,1.614,iron)
  }
  disc(0,2.392,1.043,.378,.366,walnut,wood)
  for(const r of [.341,.239,.103])disc(0,2.391,1.255-r*.115,r,.071,r===.239?iron:brass)
  bend([[0,2.322,1.313],[0,1.921,1.286],[.178,1.737,1.284],[0,1.554,1.292],[-.19,1.661,1.293],[-.193,1.806,1.294]],.064,steel)
  if(!hoist){
    tote(b,-1.111,.024,2.286,1.046)
    for(const x of [.655,1.707])urn(b,x,.031,1.036,.464)
    return
  }
  for(const s of sides){
    box(s*1.914,.479,1.041,.32,.961,.917,walnut)
    box(s*1.919,.929,1.036,.367,.189,.982,brass,metal)
    bar(s*1.889,.902,s*1.299,.132,1.499,.184,oak,wood)
    pin(1.577*s,.789,1.036,.631,.141,iron,metal,half)
    pin(1.619*s,.789,1.036,.602,.091,brass,metal,half)
  }
  pin(0,.799,1.037,.431,3.816,walnut,wood,half)
  for(let j=-12;j<=12;j++)pin(j*.121,.797,1.031,.482,.101,j%3?hemp:0x905531,cloth,half)
  part(rod,2.19,.786,1.026,.131,.478,.128,copper,metal,half)
  box(2.279,1.131,1.033,.084,.771,.099,iron,metal)
  pin(2.355,1.548,1.042,.087,.291,oak,wood,half)
}

// Each trade uses the same pegboard. The tools on the hooks and the contents
// of the bench are selected by trade, including the two ends of a long aisle.
function tools(b,kind){
  const {box,bar,disc,rim,part,pin,egg,candle,bend}=b
  sideboard(b,0,0,4.738,3)
  trestle(b)
  for(let j=-6;j<=6;j++)box(j*.319,2.766,.602,.304,2.919,.176,j%2?umber:walnut)
  for(const y of [2.533,3.766]){
    box(0,y,.779,4.283,.147,.172,oak)
    for(let j=-3;j<=3;j++)disc(j*.567,y,.939,.064,.309,brass)
  }
  for(let j=-3;j<=3;j++){
    const x=j*.567,top=3.832-.147*Math.abs(j%2),h=1.139+.363*cos(j*3.159+kind)
    const v=top-h,a=(j+kind+8)%4
    const c=j%2?steel:brass
    if(kind===3)bar(x-.159,top-.053,x+.158,top-.053,1.018,.046,brass)
    if(kind===6){
      // Deep scoops, ash rakes, split brass handles and the long furnace fork.
      pin(x,(top+v)*.5,1.031,.047,h,iron)
      pin(x,top-.097,1.03,.069,.417,oak,wood)
      rim(x,top+.115,1.037,.081,.124)
      pin(x,v+.023,1.031,.072,.139,c)
      if(a===0){
        box(x,v-.088,1.046,.447,.091,.083,iron,metal)
        for(let i=-2;i<=2;i++)pin(x+.097*i,v-.209,1.055,.028,.249,c)
      }else if(a===2){
        for(const s of sides){
          bar(x,v,x+.152*s,v-.191,1.037,.053,c)
          pin(x+.151*s,v-.339,1.037,.026,.339,c)
        }
      }else{
        box(x,v-.263,1.059,.361,.514,.082,c,metal)
        box(x,v-.486,1.129,.384,.057,.197,iron,metal)
        for(const s of sides)box(x+.169*s,v-.247,1.131,.033,.441,.165,iron,metal)
        for(const y of [.118,.231])disc(x,v-y,1.112,.037,.023,gold)
      }
    }else if(kind===1){
      // Water tongs, skimmers, funnels and ladles.
      pin(x,top-h/2,.989,.047,h,brass)
      if(a===1)part(b.cone,x,v+.104,.992,.22,.369,.199,copper,metal,PI)
      else if(a===2)for(const s of sides)bar(x,top-.251,x+.143*s,v-.072,1.047,.048,c)
      else{
        disc(x,v,1.032,.218,.111,a?steel:copper)
        rim(x,v,1.096,.214,.214,gold)
        if(a)for(let i=-2;i<=2;i++)disc(x+.122*sin(i*1.27),v+.122*cos(i*1.27),1.101,.027,.018,iron)
      }
    }else if(kind===2){
      // Ice-axe, gaff and two-pronged breaker.
      pin(x,top-h/2,.986,.052,h,hemp,wood)
      pin(x,v,.989,.073,.156,iron)
      if(a%2){
        bend([[x,v,1.01],[x,v-.283,.987],[x-.165,v-.422,1.026],[x-.227,v-.233,1.01]],.038,steel)
      }else{
        bar(x-.269,top-.204,x+.168,top-.204,1.047,.122,steel)
        part(egg,x+.209,top-.214,1.045,.095,.207,.11,steel,metal,-.411)
      }
    }else if(kind===3){
      // Tapered shears, wicks, snuffers and long candle moulds.
      if(a===1||a===3){
        for(const s of sides){
          rim(x+.105*s,3.639,1.01,.091,.157,brass)
          bar(x+.101*s,3.51,x-.158*s,v,.978+s*.029,.044,steel)
        }
        disc(x,3.167,1.066,.057,.038,gold)
      }else for(const i of [-1,0,1]){
        pin(x+.117*i,v+h*.5,1.014,.021,h,ivory,cloth)
        pin(x+.117*i,v+.12,1.011,.043,.396,i?brass:copper)
      }
    }else if(kind===4){
      // Tongs, pliers and open spanners.
      for(const s of sides){
        const dx=a%2?.139:.058
        bar(x+s*dx,top,x-s*.083,v+.169,1.02+.031*s,.062,steel)
        bar(x+s*.071,v+.199,x+s*.153,v-.052,1.019,.093,c)
        box(x+s*.142,v-.067,1.031,.138,.078,.104,c,metal)
      }
      disc(x,v+.326,1.085,.059,.038,copper)
    }else if(kind===5){
      // Brass keys and an iron saw-tooth comb.
      if(a!==2){
        rim(x,3.639,.997,.132,.169,c)
        pin(x,v+h*.448,1.024,.041,h*.899,c)
        for(let i=0;i<3;i++)box(x+.087,v+.089*i,1.027,i%2?.142:.241,.059,.103,c,metal)
      }else{
        box(x,3.432,.981,.112,.774,.09,oak)
        box(x,v+.386,1.022,.301,.854,.107,steel,metal)
        for(let i=0;i<9;i++)part(egg,x+.161,v+i*.087,1.027,.071,.064,.043,steel,metal)
      }
    }else{
      pin(x,top-h/2,.982,.055,h,hemp,wood)
      pin(x,v+.113,.985,.079,.311,walnut,wood)
      if(a%2){
        box(x,top-.151,1.014,.451,.197,.188,c,metal)
        box(x-.17,top-.168,1.012,.152,.259,.206,iron,metal)
      }else{
        box(x,top-.314,1.019,.141,.561,.106,steel,metal)
        box(x,top-.07,1.021,.149,.129,.173,iron,metal)
      }
    }
    box(x,3.806,1.036,.093,.099,.112,gold,metal)
  }
  if(kind===6){
    for(const s of sides){
      box(s*1.21,1.456,1.151,1.794,.38,.764,walnut)
      box(s*1.21,1.614,1.549,1.812,.057,.039,brass,metal)
      for(let i=0;i<16;i++){
        const x=1.217*s+((i%5)-2)*.331,y=1.66+.041*(i%4),z=1.171+.174*sin(i*1.853)
        part(b.kit.slab,x,y,z,.334,.247,.253,i%3?coal:0x53434a,stone,sin(i*3.729),.126*i)
      }
      rim(s*1.21,1.461,1.573,.124,.084,iron)
    }
    return
  }
  if(kind===1)bottleRow(b,-1.571,1.266,1.193,1.26,4,.649)
  else if(kind===3)for(let j=0;j<5;j++)candle(-2.035+.253*j,1.266,1.257,.416-.13*cos(j*1.812))
  else{
    box(-1.528,1.416,1.206,1.316,.27,.827,walnut)
    for(let i=0;i<8;i++)pin(-2.034+i*.148,1.594,1.115,.049,.347+.225*cos(i*3.48),i%3?steel:oak)
  }
  for(let i=0;i<3;i++)box(.023,1.323+i*.103,1.163,1.092,.09,.392,i%2?steel:oak,metal,.038*i)
  for(const x of [1.181,1.809]){
    pin(x,1.477,1.165,.246,.422,iron)
    pin(x,1.677,1.163,.263,.063,copper)
    pin(x,1.708,1.163,.216,.029,kind===2?blue:coal,glass)
  }
}
function silversmith(b){
  const {box,pin,bar,disc,part,rim}=b
  sideboard(b)
  trestle(b,4.553)
  box(0,3.927,.815,4.379,.124,.177,oak)
  const bowl=b.lathe([[.042,0],[.229,.144],[.288,.424],[.242,.435],[.182,.179],[0,.103]],10)
  for(let j=-4;j<=4;j++){
    const x=.461*j,d=.125*(1+cos(j*2.439))
    disc(x,3.933,.949,.058,.157,brass)
    rim(x,3.792,1.017,.096,.134,iron)
    if(j%2){
      pin(x,3.157+d/2,1.021,.039,1.074-d,oak,wood)
      box(x,2.571+d,1.033,.387,.184,.195,j<0?brass:steel,metal)
      disc(x,2.587+d,1.136,.049,.018,iron)
    }else{
      for(const s of sides){
        bar(x+s*.084,3.686,x-s*.141,2.387+d,1.025+s*.027,.049,steel)
        bar(x-s*.141,2.387+d,x-s*.037,2.257+d,1.052,.054,brass)
      }
      disc(x,3.161+d*.5,1.089,.073,.061,gold)
    }
  }
  for(let j=0;j<4;j++){
    const x=-1.859+.636*j
    pin(x,1.298,1.07,.213,.056,steel)
    pin(x,1.517,1.07,.042,.401,gold)
    const broken=j===1
    part(bowl,x+(broken?.174:0),broken?1.411:1.707,broken?1.329:1.07,1,1,1,j%2?copper:steel,metal,broken?-1.134:0)
    if(broken)continue
    part(b.hoop,x,2.127,1.07,.278,.278,.268,gold,metal,0,half)
    bar(x-.084,2.141,x+.064,2.014,1.361,.042,iron)
    bar(x+.064,2.014,x-.061,1.889,1.343,.031,iron)
  }
  box(.773,1.387,1.27,.773,.236,.64,iron,metal)
  for(let j=0;j<5;j++)part(b.egg,.55+.112*j,1.548,1.241+.127*cos(j*2),.077,.123,.078,j%2?gold:steel,metal,.636*j)
  const pot=b.lathe([[0,0],[.273,.03],[.348,.214],[.294,.332],[.223,.334],[.177,.116]],10)
  part(pot,1.682,1.27,1.149,1,1,1,iron,metal)
  pin(1.682,1.592,1.149,.232,.032,0xff9638,light)
  for(const s of sides){
    pin(1.682+s*.257,1.729,1.149,.039,.639,brass)
    bar(1.682+s*.257,2.016,1.682+s*.054,2.117,1.141,.062,brass)
  }
  part(b.tongue,1.682,1.58,1.148,.156,.439,.14,0xff822c,fire)
}
function pikes(b,edge){
  const {pin,part,box,egg,rim,disc}=b
  rack(b)
  for(const y of [.24,1.731])box(0,y,1.043,4.44,.213,.752,walnut)
  for(let j=-3;j<=3;j++){
    const x=j*.59,h=3.613-.476*cos(j*2.327+.824)
    pin(x,h/2+.214,1.069,.048,h,oak,wood)
    for(const v of [.69,1.257,h-.061,h+.131])pin(x,v,1.065,.072,.115,brass)
    if(edge){
      box(x,2.797,1.143,.311,2.364,.092,steel,metal)
      for(let i=0;i<16;i++)part(egg,x+.174,1.773+i*.13,1.143,.091,.104,.053,steel,metal,.248)
      rim(x,4.117,1.126,.174,.263,iron)
    }else{
      part(egg,x,h+.536,1.071,.106,.496,.079,steel,metal)
      if(j%2===0)for(const s of sides)part(egg,x+.116*s,h+.287,1.079,.076,.172,.069,steel,metal,.422*s)
      else box(x,h-.023,1.098,.252,.383,.058,wine,cloth,.18)
    }
    disc(x,1.715,1.451,.041,.041,brass)
  }
  for(const y of [.24,1.791])box(0,y,1.427,4.34,.046,.033,brass,metal)
}
function press(b,vintage){
  const {box,bar,pin,rim,part,disc,kit}=b
  trestle(b,4.338,1.917)
  for(const s of sides){
    box(1.921*s,2.119,1.215,.334,4.126,.536,walnut)
    for(const y of [.367,1.177,3.672])box(1.917*s,y,1.223,.373,.167,.601,brass,metal)
    bar(1.611*s,4.042,1.011*s,3.359,1.223,.175,oak,wood)
    urn(b,s*1.35,.026,1.118,.391)
  }
  box(0,.64,1.04,2.102,1.112,.976,ebony)
  box(0,1.145,1.01,3.412,.162,1.228,oak)
  box(0,4.149,1.179,4.592,.333,.503,oak)
  pin(0,3.321,1.113,.183,3.243,iron)
  for(let i=0;i<14;i++)pin(0,2.904+i*.146,1.112,.232,.061,brass,metal,.181)
  pin(0,3.389,1.116,.391,.344,copper)
  pin(0,3.414,1.116,.054,3.207,oak,wood,half)
  for(const s of sides)pin(1.517*s,3.407,1.11,.112,.193,brass,metal,half)
  pin(0,2.448,1.082,.414,.267,brass)
  box(0,2.262,1.082,2.537,.212,1.182,oak)
  if(vintage){
    part(b.rod,0,1.758,1.068,1.129,.833,.546,walnut,wood)
    for(let i=-5;i<=5;i++)box(.199*i,1.752,1.593-.013*i*i,.181,.837,.083,oak)
    for(const y of [1.413,1.974])part(b.rod,0,y,1.076,1.176,.092,.611,brass,metal)
    disc(0,1.396,1.694,.126,.17,brass)
    part(kit.crownMark,0,.662,1.593,.466,.421,.061,gold,metal)
  }else{
    for(let j=0;j<5;j++)box(0,1.314+j*.167,1.064,2.187,.168,1.067,j%2?steel:iron,metal)
    for(const s of sides)rim(.482*s,.612,1.556,.283,.283,copper)
  }
}
function ladder(b){
  const {box,part}=b
  for(const s of sides){
    const x=1.012+.641*s
    part(b.cube,x,2.532,1.117,.151,5.124,.141,oak,wood,0,-.189)
    for(const y of [.186,4.856])box(x,y,1.582-.19*y,.209,.217,.186,brass,metal)
  }
  for(let j=0;j<12;j++){
    const y=.43+j*.386
    box(1.015,y,1.586-.19*y,1.426,.105,.142,j%3?hemp:brass,j%3?wood:metal)
  }
  tote(b,-1.172,0,2.177,.94)
  cask(b,-1.268,1.789,1.029,.844)
  b.rim(-1.169,3.511,.862,.478,.622,hemp)
  box(-1.168,4.181,.619,.104,.274,.657,iron,metal)
}
function forge(b){
  const {box,bar,part,pin,disc,tongue,egg}=b
  trestle(b)
  for(let i=-1;i<=1;i++)for(let j=0;j<4;j++)box(.321+.598*i,.241+.471*j,1.014,.579,.452,1.12,ash,stone)
  box(.321,1.894,1.041,2.376,.229,1.35,iron,metal)
  for(let j=-5;j<=5;j++){
    const x=.321+.177*j,h=.544+.246*sin(5.63*j)-.01*j*j
    part(egg,x,2.01,1.251,.193,.121,.227,coal,stone)
    part(tongue,x,2.03,1.051,.176,h,.189,0xff731a,fire,.154*sin(j))
    part(tongue,x,2.051,1.327,.103,h*.634,.121,0xf34512,fire,-.175*cos(j))
    pin(x,2.152,1.598,.024,.323,iron)
  }
  box(.321,2.996,1.064,2.361,.176,1.303,iron,metal)
  for(let j=0;j<6;j++)box(.321,3.138+j*.138,1.006,2.227-j*.299,.151,1.211-.079*j,copper,metal)
  pin(.321,4.465,.998,.319,1.212,iron)
  for(const v of [3.976,4.338,4.956])pin(.321,v,.998,.35,.089,brass)
  box(-1.438,.559,1.119,1.238,.977,.911,walnut)
  box(-1.438,1.127,1.119,1.402,.219,1.064,steel,metal)
  for(const s of sides){
    bar(-1.495,1.244,-1.495+.215*s,1.643,1.061,.218,iron)
    bar(-1.497,1.749,-1.497+.571*s,1.749,1.097,.182,steel,metal,.591)
    bar(1.816+s*.171,.042,1.816+s*.219,1.621,1.143,.067,steel)
  }
  box(.321,2.263,1.594,1.833,.052,.044,brass,metal)
  for(const s of sides){
    const x=.321+s*1.084
    pin(x,2.466,1.519,.067,.911,iron)
    for(const y of [2.067,2.854])pin(x,y,1.519,.109,.092,brass)
    bar(.321,3.654,x,3.062,1.578,.052,brass)
    disc(x,3.058,1.595,.068,.06,gold)
    bar(1.721,1.475,1.721+.29*s,2.039,1.127,.063,steel)
  }
  for(let j=-2;j<=2;j++){
    const x=.321+.19*j
    disc(x,1.734,1.607,.043,.043,iron)
    box(x,.367,1.611,.086,.291,.071,iron,metal)
  }
  part(b.kit.vineCrest,.321,3.182,1.673,.359,.331,.047,gold,metal)
  disc(.321,1.174,1.622,.277,.116,iron)
  disc(.321,1.174,1.688,.201,.023,0xd94c20,light)
}
export const craft={
  crates,hoops:loops,planks:b=>stocks(b,false),lumber:b=>stocks(b,true),
  rig:b=>tackle(b,false),windlass:b=>tackle(b,true),tools:b=>tools(b,0),
  silversmith,shovels:b=>tools(b,6),ladles:b=>tools(b,1),picks:b=>tools(b,2),shears:b=>tools(b,3),
  spanners:b=>tools(b,4),keys:b=>tools(b,5),pikes:b=>pikes(b,false),blades:b=>pikes(b,true),
  press:b=>press(b,false),winepress:b=>press(b,true),ladder,forge
}
