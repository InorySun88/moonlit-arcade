import {PI,tau,sin,cos,grid} from './geometry.js'
import {wood,metal,cloth,stone,glass,light,leaf,brocade,rime,oak,walnut,ebony,iron,gold,brass,copper,ivory,velvet,wine,green,coal,sides,half} from './cellar-workshop.js'
import {urn,bottleRow,roses} from './cellar-banquet.js'

const leather=0x81371a,silver=0xc8d2d7,water=0x18978d,ice=0x94e3f1,linen=0xe6bd8c,ink=0x3e2324
function board(b,covered){
  const {box,pin,part,kit}=b
  for(const s of sides){
    for(const f of sides){
      const x=1.831*s,z=.724*f
      box(x,.664,z,.226,1.266,.227,walnut)
      for(const y of [.189,.899])pin(x,y,z,.192,.127,brass)
      box(x,.109,z,.286,.182,.286,ebony)
    }
    box(0,1.052,s*.815,4.056,.292,.107,walnut)
    box(0,.982,s*.874,3.979,.043,.022,brass,metal)
    part(kit.crownMark,0,1.025,s*.894,.157,.127,.022,gold,metal,0,0,s<0?PI:0)
    box(1.833*s,.277,0,.249,.184,1.825,oak)
  }
  box(0,.344,0,3.672,.113,.124,oak)
  for(let i=-2;i<=2;i++)box(0,1.219,i*.366,4.762,.175,.358,i%2?oak:0x864827)
  for(const s of sides)box(0,1.241,s*.932,4.834,.075,.051,brass,metal)
  if(covered){
    box(0,1.313,0,2.836,.021,1.869,wine,cloth)
    for(const s of sides){
      box(0,1.097,s*.941,2.837,.433,.024,wine,cloth)
      box(0,.937,s*.964,2.811,.044,.021,brass,metal)
      box(s*1.339,1.33,0,.033,.009,1.872,brass,metal)
    }
  }
}
function ledger(b,chairs){
  const {box,part,pin,candle,kit,bar}=b
  board(b,true)
  if(chairs)for(const s of sides)for(let j=-1;j<=1;j++){
    const x=j*1.492,z=1.625*s
    for(const a of sides)for(const v of sides){
      const u=x+a*.409,d=z+v*.387
      box(u,.357,d,.091,.714,.092,walnut)
      box(u,.127,d,.104,.073,.103,brass,metal)
    }
    box(x,.703,z,1.108,.173,.986,walnut)
    box(x,.836,z,1.037,.146,.936,velvet,cloth)
    for(const a of sides)box(x+.48*a,1.191,z+.414*s,.098,.979,.116,oak)
    const back=z+.414*s
    part(kit.ogive,x,.798,back+.0625,.466,1.179,.125,wine,cloth)
    for(const dir of sides){
      const angle=dir<0?PI:0,w=back+.081*dir
      part(kit.giltRib,x,.788,w,.489,1.203,.053,brass,metal,0,0,angle)
      part(kit.star,x,1.491,back+.063*dir,.135,.201,.051,gold,metal,0,0,angle)
    }
  }
  for(const s of sides){
    candle(s*2.04,1.313,.263*s,.691)
    const x=-1.218*s
    for(let i=0;i<3;i++){
      box(x,1.379+.121*i,.28*s,.856,.109,.588,i%2?green:leather,cloth)
      box(x,1.378+.12*i,.28*s+.277,.786,.072,.048,linen,cloth)
    }
    for(let i=0;i<5;i++){
      const x=s*(.936+.224*i)
      pin(x,1.414,.46*s,.107,.174+.107*(i%2),brass)
      pin(x,1.532+.048*(i%2),.46*s,.061,.086,gold)
    }
    box(s*.319,1.374,.047,.619,.102,.917,ivory,0,.119*s)
    for(let i=-3;i<=3;i++)box(s*.332,1.429,.054+i*.094,.411,.012,.021,ink,0,.119*s)
  }
  pin(.241,1.426,-.655,.126,.201,ink,glass)
  bar(.233,1.432,.533,2.282,-.661,.024,gold)
  part(kit.moonLeaf,.352,1.791,-.662,.143,.535,.097,ivory,cloth,-.356)
}
function drinks(b,kind){
  const {box,pin,part,candle,kit,sphere}=b
  const meal=kind==='meal',science=kind==='samples'
  board(b,!science)
  const cup=b.lathe([[.011,0],[.116,.066],[.163,.316],[.134,.317],[0,.077]],8)
  for(const s of sides){
    const x=s*1.47
    if(!science){
      pin(x,1.367,.092,.451,.073,brass)
      pin(x,1.401,.091,.42,.058,ivory,0)
      if(meal)for(let j=0;j<9;j++){
        sphere(x+.259*sin(j*2.361),1.518+.134*(j%3),.09+.24*cos(j*2.453),.139,.149,.136,j%2?0xdd4c28:0x8d9c3d,leaf)
      }
      for(const d of sides){
        pin(x+.442*d,1.346,s*.54,.133,.051,gold)
        pin(x+.441*d,1.487,s*.54,.028,.239,brass)
        part(cup,x+.441*d,1.591,s*.54,1,1,1,d<0?gold:silver,metal)
      }
    }else{
      box(x,1.38,0,1.48,.143,1.187,walnut)
      for(const d of sides)box(x+s*.641*d,1.583,0,.099,.439,1.157,oak)
      for(let i=-2;i<=2;i++){
        const u=x+.247*i
        pin(u,1.916,.122,.071,.888,water,glass)
        pin(u,2.341,.123,.076,.111,brass)
        pin(u,1.793,.123,.081,.116,i%2?0x64dbef:velvet,light)
      }
      for(const z of [-.298,.387])box(x,1.819,z,1.332,.073,.098,brass,metal)
    }
    candle(2.12*s,1.321,-s*.643,.597)
  }
  if(meal){
    urn(b,0,1.316,0,.294,brass)
    roses(b,0,1.938,0,.757)
  }else{
    bottleRow(b,0,1.329,.29,1.768,5,1.066)
    bottleRow(b,0,1.326,-.256,1.267,4,.894,2)
    part(kit.crownMark,0,1.109,.986,.28,.193,.027,gold,metal)
  }
}
function trade(b,kind){
  const {box,pin,part}=b
  board(b,false)
  if(kind==='sewing'){
    for(let j=0;j<4;j++){
      const x=(j-2)*.372
      pin(x,2.081,0,.172,1.433,j%2?velvet:linen,cloth)
      for(const y of [1.371,2.793])pin(x,y,0,.182,.106,oak,wood)
    }
    for(const s of sides){
      const z=.467*s
      part(b.rod,-1.621,1.549,z,.228,1.068,.228,s<0?velvet:green,cloth,half)
      part(b.hoop,1.344,1.359,z*.439,.216,.247,.511,gold,metal,0,-half)
      part(b.cube,1.756,1.376,-z*.102,.116,.037,1.016,silver,metal,0,0,s*1.224)
    }
  }else if(kind==='fittings'){
    for(let j=-1;j<=1;j++){
      const x=j*1.412
      part(b.hoop,x,1.382,0,.628,.628,1.478,iron,metal,0,-half)
      part(b.hoop,x,1.414,0,.466,.464,1.293,brass,metal,0,-half)
      for(let k=0;k<12;k++){
        const a=k*PI/6
        part(b.cube,x+.612*sin(a),1.393,.603*cos(a),.123,.116,.234,iron,metal,0,0,a)
      }
      for(let i=0;i<3;i++)part(b.cube,x,1.413,0,.079,.073,1.081,brass,metal,0,0,i*PI/3)
      pin(x,1.529,0,.137,.431,copper)
    }
  }else if(kind==='wicks'){
    for(let j=-4;j<=4;j++){
      const h=.491+.267*sin(j)
      for(const s of sides){
        const x=.449*j,z=.394*s
        pin(x,1.517,z,.189,.392,brass)
        pin(x,1.683+h/2,z,.149,h,ivory,cloth)
        pin(x,1.763+h,z,.019,.18,ebony,wood)
        if((j+s)%4===0)part(b.egg,x,1.926+h,z,.061,.159,.061,0xffaa63,light)
      }
    }
  }else if(kind==='instruments'){
    box(.633,1.327,0,3.166,.033,1.722,velvet,cloth)
    for(let i=-2;i<=2;i++){
      const x=.613+i*.629,r=.089-.009*i,y=1.359+r
      part(b.rod,x,y,0,r,1.49,r,i%2?walnut:oak,wood,0,half)
      for(const z of [-.738,-.55,.381,.725])b.disc(x,y,z,r+.017,.058,gold)
      b.disc(x,y,.764,r*.619,.024,coal)
      for(let j=-3;j<=3;j++)pin(x,y+r,.147*j-.02,.037,.017,ebony)
    }
    // Graded pipe blanks in their bench rack.
    for(const s of sides)box(-1.676,1.566,s*.306,1.192,.469,.096,oak)
    for(let j=0;j<5;j++){
      const x=-2.133+.229*j,h=1.139-j*.123
      pin(x,1.31+h*.5,.089,.098,h,brass)
      pin(x,1.317+h,.089,.066,.018,coal)
      pin(x,1.266+h,.089,.112,.049,gold)
    }
    for(const s of sides)box(-1.676+.557*s,1.566,0,.085,.453,.573,walnut)
  }else{
    // A bench vise, punch block, mallet, chisels and an iron hand saw.
    box(-1.667,1.452,0,1.29,.297,1.412,walnut)
    for(const s of sides){
      box(-1.811,1.709,s*.466,.773,.572,.286,iron,metal)
      box(-1.811,1.966,s*.344,.831,.111,.106,silver,metal)
    }
    part(b.rod,-1.811,1.716,0,.103,1.608,.103,brass,metal,0,half)
    part(b.rod,-1.811,1.713,.797,.041,.887,.041,iron,metal,.896)
    for(const s of sides)b.sphere(-1.811+s*.341,1.713-s*.273,.797,.089,.091,.089,brass,metal)
    box(-.806,1.517,-.409,.47,.423,.907,oak)
    for(let i=0;i<4;i++){
      const z=-.728+i*.207
      pin(-.829,1.822+.039*i,z,.052,.779,iron)
      pin(-.829,2.003+.031*i,z,.083,.353,i%2?leather:brass)
    }
    for(let j=0;j<3;j++){
      const x=-.239+.447*j
      part(b.rod,x,1.388,.323,.081,.756,.081,walnut,wood,0,half)
      b.disc(x,1.401,-.041,.098,.081,brass)
      box(x,1.338,-.394,.087+.055*j,.061,.683,silver,metal)
    }
    part(b.rod,1.258,1.421,0,.107,1.426,.107,oak,wood,0,half)
    pin(1.258,1.546,-.483,.239,.736,leather,wood,half)
    for(const s of sides)pin(1.258+s*.269,1.546,-.483,.251,.056,iron,metal,half)
    part(b.hoop,1.967,1.359,.528,.198,.24,.721,brass,metal,0,-half)
    box(1.947,1.328,-.257,.239,.041,1.193,iron,metal)
    for(let i=0;i<10;i++)part(b.egg,1.822,1.331,.199-i*.11,.108,.025,.061,silver,metal)
  }
}

// Low loads on runners can be viewed from either end without obscuring
// the working equipment beyond. Crates have inside faces and a real floor.
function pallet({box},crate){
  for(const s of sides)box(s*1.347,.103,0,.227,.206,2.191,ebony)
  for(let j=-2;j<=2;j++)box(0,.265,.444*j,4.04,.157,.415,j%2?oak:walnut)
  if(!crate)return
  for(const s of sides){
    for(let i=0;i<3;i++){
      box(s*1.93,.472+.261*i,0,.143,.229,2.088,i%2?walnut:oak)
      box(0,.472+.261*i,s*1.051,3.969,.227,.126,i%2?walnut:oak)
    }
    for(const t of sides){
      box(1.83*s,.738,1.129*t,.147,.879,.042,iron,metal)
      for(const y of [.471,1.009])box(1.83*s,y,1.154*t,.067,.074,.03,brass,metal)
    }
    box(0,.967,s*1.114,.557,.068,.084,iron,metal)
    for(const t of sides)box(t*.264,.887,s*1.124,.07,.196,.071,brass,metal)
  }
  box(0,.724,0,.091,.794,2.123,walnut)
}
function sacks(b,kind){
  const {part,pin,box}=b
  const salt=kind==='salt',grit=kind==='sand'
  const clothBag=b.lathe([[0,0],[.71,.01],[.974,.218],[1,.51],[.864,.766],[.721,.88],[.796,.923],[.675,.996],[.612,.927],[0,.91]],9)
  pallet(b)
  for(let i=-1;i<=1;i++)for(const s of sides){
    const x=i*1.208,z=s*.523,h=1.385+.147*cos(2.313*i+s),c=grit?0xc59051:salt?ivory:0x7d6659
    part(clothBag,x,.349,z,.611,h,.51,c,cloth)
    pin(x,.349+h*.889,z,.434,.052,leather,cloth)
    pin(x,.349+h*.932,z,.37,.064,salt?ice:grit?gold:coal,stone)
    box(x,.349+h*.462,z+s*.496,.486,.306,.028,salt?water:leather,cloth)
    part(b.kit.crownMark,x,.269+h*.462,z+s*.521,.176,.155,.024,linen,cloth,0,0,s<0?PI:0)
    for(const j of sides)box(x+.211*j,.349+h*.462,z+s*.513,.014,.294,.016,gold,metal)
    for(let j=0;j<11;j++){
      const a=j*2.417
      part(b.egg,x+.273*sin(a),.352+h*.959+.079*(j%3),z+.242*cos(a),.131,.142,.106,
        salt?(j%3?ivory:ice):grit?(j%2?oak:linen):(j%3?coal:iron),stone,a)
    }
  }
}
function reels(b){
  const {pin,box,part}=b
  pallet(b)
  for(const s of sides){
    const x=s*.963
    pin(x,.91,0,.342,1.136,walnut,wood)
    for(const y of [.398,1.461]){
      pin(x,y,0,.881,.124,oak,wood)
      pin(x,y+.061,0,.177,.174,iron)
    }
    for(let i=0;i<10;i++)part(b.hoop,x,.512+i*.094,0,.719,.718,.831,i%2?linen:0xb47e43,cloth,0,half)
    box(x,.531,s*.837,.276,.871,.054,leather,cloth)
    box(x,.692,s*.878,.173,.124,.043,brass,metal)
  }
}
function bottles(b){
  const {box,flask}=b
  pallet(b,true)
  for(const s of sides){
    for(const x of [.632,1.226])box(s*x,.791,0,.043,.79,1.977,walnut)
    for(let j=0;j<3;j++)for(let i=-1;i<=1;i++)
      flask(s*(.339+.593*j),.349,.602*i,1.361-.151*sin(i+j+s),s>0?green:wine)
    for(const t of sides){
      const z=1.147*t
      box(s*.836,.739,z,.642,.36,.029,ivory,cloth)
      partSeal(s*.836,z+t*.023)
    }
  }
  function partSeal(x,z){
    b.disc(x,.747,z,.143,.039,velvet,cloth)
    b.disc(x,.747,z+Math.sign(z)*.018,.078,.044,gold)
  }
}
function chunks(b,kind){
  const {part,box,pin,sphere}=b
  pallet(b,true)
  for(const s of sides){
    const x=s*.944
    box(x,.63,0,1.704,.545,1.869,kind==='grapes'?wine:walnut)
    const frost=kind==='ice',ruby=kind==='stone'
    if(frost||ruby){
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        const a=i*3.4+j*5.1,h=.598+.216*cos(a)
        const u=x+.521*j,v=.573*i
        if(frost){
          part(b.cube,u,.893+h*.5,v,.488,h,.523,j?ice:0x70b5cb,rime,0,0,.09*sin(a))
          box(u,.918+h,v,.462,.041,.517,0xc7f5ff,stone)
        }else{
          part(b.egg,u,1.239,v,.287,h+.201,.323,j%2?velvet:0x90345a,glass,s*.198*j)
          part(b.egg,u+.042,1.293,v+.107,.087,h+.152,.108,0xff6666,light,s*.198*j)
        }
      }
    }else if(kind==='fish'){
      box(x,.954,0,1.685,.189,1.79,ivory,stone)
      for(let j=-1;j<=1;j++){
        const z=j*.531
        sphere(x,1.189,z,.622,.216,.231,j%2?silver:0x6a9ba7,metal)
        for(const u of sides)part(b.egg,x-.639,1.229,z+.105*u,.219,.097,.107,0x419292,metal,0,0,u*.418)
        pin(x+.419,1.366,z,.042,.044,ebony)
        for(let i=-2;i<=2;i++)box(x+.103*i,1.399,z,.017,.012,.18,0x568779,metal)
      }
    }else for(let j=0;j<31;j++){
      const a=j*2.412,r=.13*Math.sqrt(j),u=x+r*sin(a),v=r*cos(a),h=1.02+.413*(1-r)+.091*sin(a*3)
      if(kind==='grapes'){
        sphere(u,h,v,.196,.213,.204,j%3?0x922350:0x531853,cloth)
        if(j%3===0)part(b.egg,u,h+.217,v,.113,.065,.217,j%2?0x981c4a:0xbc2552,cloth,.74,.403,a)
        if(j%7===0)part(b.egg,u,h+.232,v,.175,.067,.37,j%2?green:0x718d31,leaf,0,.281,a)
      }else part(b.rod,u,h,v,.133,.391,.132,j%2?linen:0xbd8453,wood,.46*cos(a),1.24,a)
    }
  }
}
function jars(b){
  const {part,pin}=b
  const body=b.lathe([[0,0],[.268,.01],[.302,.179],[.465,.59],[.458,.856],[.233,1.024],[.277,1.167]],11)
  pallet(b)
  for(let i=-1;i<=1;i++)for(const s of sides){
    const x=1.183*i,z=.512*s,h=1.19+.241*sin(i*4.38+s)
    part(body,x,.347,z,1,h,1,s>0?0xa65135:0x3e736d,stone)
    pin(x,.347+h*1.164,z,.298,.161,wine,cloth)
    pin(x,.363+h*1.154,z,.311,.047,gold)
    for(const a of sides)part(b.hoop,x+a*.406,.363+h*.866,z,.148,.241,.398,leather,stone,-a*.42)
  }
}
function timber(b){
  pallet(b)
  for(let row=0;row<3;row++)for(let i=0;i<4-row;i++){
    const z=(2*i+row-3)*.265,y=.608+.458*row,l=1.876+.163*sin(i+row*7.26)
    b.pin(0,y,z,.259,2*l,(i+row)%2?walnut:ebony,wood,half)
    for(const s of sides){
      b.pin(l*s,y,z,.216,.04,linen,wood,half)
      b.part(b.hoop,(l+.023)*s,y,z,.151,.15,.229,oak,wood,0,0,half)
    }
  }
  for(const s of sides){
    const x=s*1.327
    b.box(x,.466,0,.166,.387,2.177,iron,metal)
    b.box(x,1.799,0,.144,.072,.853,iron,metal)
    for(const a of sides){
      b.part(b.cube,x,1.134,a*.768,.144,1.485,.059,iron,metal,0,-a*.537)
      b.box(x,.549,a*1.043,.211,.243,.097,brass,metal)
      b.disc(x,.538,a*1.091,.049,.033,ebony)
    }
  }
}
function screens(b){
  pallet(b)
  for(let i=0;i<3;i++){
    const y=.463+.247*i
    for(const s of sides){
      b.box(0,y,s*.944,3.863,.246,.157,oak)
      b.box(s*1.852,y,0,.159,.246,1.796,walnut)
      for(const u of sides)b.box(1.533*u,y,s*1.034,.142,.198,.033,brass,metal)
    }
    for(let j=-9;j<=9;j++)b.box(j*.192,y,0,.033,.039,1.774,iron,metal)
    for(let j=-4;j<=4;j++)b.box(0,y+.041,j*.196,3.561,.034,.036,brass,metal)
  }
  for(let i=-1;i<=1;i++)b.pin(0,1.204,i*.446,.217,3.556,i?linen:ivory,cloth,half)
}

// The pits have an actual inner wall and water below the coping. No hole
// is cut in the walk mesh. The wellhead occupies a four-tile corner.
function well(b,kind){
  const {part,box,pin,disc,bar,kit,lathe,egg,hoop}=b
  const frost=kind==='ice',bird=kind==='raven',blind=kind==='blind'
  const band=frost?silver:bird?copper:brass
  const rock=frost?0x5c8ba3:bird?0x876a71:0x897065
  const lip=lathe([[1.303,.074],[1.985,.074],[1.984,.21],[1.813,.274],[1.813,1.346],
    [1.856,1.412],[1.746,1.473],[1.303,1.473],[1.266,1.341],[1.266,.064]],16)
  part(lip,0,0,0,1,1,1,iron,stone)
  for(const y of [.292,.737,1.18,1.409]){
    const r=y===1.409?1.358:1.828
    part(hoop,0,y,0,r,r,.817,band,metal,0,half)
  }
  for(let i=0;i<16;i++){
    const a=i*PI/8
    for(let j=0;j<3;j++){
      const v=a+(j%2?PI/16:0),r=j===2?1.653:1.72
      part(kit.slab,r*sin(v),j===2?1.391:.519+.439*j,r*cos(v),j===2?.694:.72,j===2?.334:.396,j===2?.783:.398,
           (i+j)%3?rock:0xb3a394,stone,0,0,v)
    }
    part(egg,1.904*sin(a),.744,1.904*cos(a),.139,.179,.071,band,metal,0,0,a)
    part(egg,1.973*sin(a),.744,1.973*cos(a),.059,.101,.042,frost?ice:wine,glass,0,0,a)
    pin(1.715*sin(a),1.573,1.715*cos(a),.045,.027,band)
  }
  pin(0,1.086,0,1.269,.109,bird?wine:0x127678,glass)
  if(!blind)for(const r of [.832,1.137])
    part(hoop,0,1.149,0,r,r,.122,bird?0xc71538:0x4fbaaa,light,0,half)
  if(blind){
    for(let j=-4;j<=4;j++){
      const x=j*.278
      box(x,1.462,0,.268,.146,2*Math.sqrt(1.813-x*x),j%2?oak:walnut)
    }
    for(const s of sides){
      box(s*.623,1.56,0,.146,.052,2.473,iron,metal)
      for(let j=-6;j<=6;j++){
        const a=.226*j
        part(hoop,a,1.674,a*s,.156,.093,.31,brass,metal,0,j%2?0:half,-s*PI/4)
      }
      box(1.435*s,1.691,0,.263,.271,.391,brass,metal)
      pin(1.439*s,1.843,0,.097,.129,iron)
      pin(1.378*s,1.638,1.378*s,.178,.156,iron)
    }
    b.rim(0,1.879,0,.227,.279,brass,.75)
    box(0,1.726,.075,.636,.431,.314,copper,metal)
    disc(0,1.788,.238,.074,.039,coal)
    box(0,1.714,.239,.061,.12,.073,coal)
    return
  }
  if(kind==='siphon'||kind==='tower'||kind==='submerged'||kind==='hoops'){
    const tower=kind==='tower',siphon=kind==='siphon'
    const h=tower?4.774:siphon?5.249:3.831
    if(kind==='hoops'){
      for(let i=-1;i<=1;i++){
        part(hoop,0,3.072,i*.497,1.822,1.822,2.196,i?iron:brass,metal)
        for(const s of sides){
          box(s*1.851,2.404,i*.497,.146,2.019,.129,walnut)
          box(s*1.674,2.119,i*.497,.489,.157,.263,brass,metal)
          disc(s*1.85,3.181,i*.497,.217,.377,brass)
        }
      }
      for(let i=0;i<6;i++)box(0,3.106,0,.107,3.508,.114,oak,wood,i*PI/6)
      disc(0,3.073,0,.194,1.159,brass)
      return
    }
    for(const s of sides){
      const x=s*1.514
      pin(x,h*.5+.781,0,.178,h-1.429,green,metal)
      for(const v of [1.726,h-.414,h])pin(x,v,0,.219,.137,band)
      b.bend([[x,h,0],[x,h+.21,0],[s*1.289,h+.376,0],[s*.934,h+.348,0],[s*.759,h+.211,0],[s*.697,h-.092,0]],.148,copper,metal,13)
      pin(s*.703,h-.147,0,.184,.19,iron)
      pin(s*.703,h*.5+.461,0,.086,h-1.301,0x42cabd,glass)
      for(let j=0;j<6;j++)part(egg,s*.694+.054*sin(j*3.1),.844+j*.471,.051*cos(j*1.8),.069,.174,.064,ice,light)
      if(!tower)continue
      for(let i=0;i<5;i++){
        const v=2.015+i*.486
        pin(x,v,0,.336,.286,brass)
        pin(x,v+.122,0,.353,.056,copper)
      }
    }
    if(siphon){
      for(const s of sides){
        const z=1.531*s
        pin(0,3.291,z,.228,3.472,copper)
        b.bend([[0,4.98,z],[0,5.773,z],[0,5.985,z*.73],[0,5.84,z*.46],[0,5.368,z*.421]],.232,green,metal,16)
        pin(0,3.011,z*.421,.156,4.699,0x40c9ae,glass)
        for(const y of [1.834,2.141,4.386,4.901])pin(0,y,z,.263,.129,brass)
        part(hoop,0,2.727,z+s*.334,.416,.416,.842,copper,metal)
        for(let j=0;j<3;j++)box(0,2.727,z+s*.335,.069,.836,.081,brass,metal,j*PI/3)
        disc(0,2.727,z+s*.201,.091,.569,iron)
      }
    }else{
      pin(0,2.288,0,.349,3.227,0x239a99,glass)
      for(let j=0;j<5;j++)pin(0,1.549+.545*j,0,.367,.076,band)
      if(tower){
        pin(0,4.093,0,.42,.483,copper)
        for(let j=0;j<8;j++){
          const a=j*PI/4
          part(kit.slab,.853*sin(a),4.158,.853*cos(a),.417,.113,1.241,band,metal,.289,0,a+.181)
        }
        part(hoop,0,4.158,0,1.461,1.461,1.652,iron,metal,0,half)
        for(const s of sides){
          bar(1.498*s,4.122,.596*s,3.666,0,.116,iron)
          pin(.692*s,3.716,0,.173,.152,brass)
        }
      }else{
        part(b.cone,0,4.178,0,.649,.611,.641,green,metal)
        part(egg,0,4.684,0,.161,.341,.16,ice,light)
      }
    }
    return
  }
  const beam=frost?0x426074:walnut
  for(const s of sides){
    const x=s*1.744
    box(x,3.222,0,.296,3.421,.339,beam)
    for(const y of [1.649,2.136,3.864,4.43,4.871]){
      box(x,y,0,.354,.114,.382,band,metal)
      for(const r of sides)disc(x,y,.187*r,.047,.064,gold)
    }
    bar(x,4.212,s*1.039,4.92,0,.147,oak,wood,.195)
    box(x,4.966,0,.421,.468,.432,iron,metal)
    part(b.cone,x,5.446,0,.224,.634,.226,band,metal)
    for(const r of sides)part(b.cube,x,1.864,s*.361,.157,.943,.111,oak,wood,0,s*.788)
    pin(s*.54,3.851,0,.376,.146,copper,metal,half)
  }
  box(0,4.944,0,4.226,.276,.294,beam)
  box(0,4.97,0,4.247,.048,.335,band,metal)
  pin(0,3.851,0,.152,4.247,oak,wood,half)
  for(let j=-5;j<=5;j++)part(hoop,j*.086,3.851,0,.276,.276,.764,linen,cloth,0,0,half)
  pin(0,3.43,.258,.034,.87,linen,cloth)
  b.rim(0,2.976,.258,.128,.147,brass,.55)
  box(2.061,3.552,0,.102,.826,.102,iron,metal)
  pin(2.247,3.161,0,.081,.501,oak,wood,half)
  for(const s of sides)pin(s*1.937,3.851,0,.279,.212,brass,metal,half)
  if(frost){
    part(kit.slab,0,2.066,.144,1.274,1.107,1.118,ice,rime)
    for(const z of [-.437,.724]){
      for(const s of sides){
        bar(s*.279,2.883,-.614*s,2.187,z,.092,brass)
        box(s*.591,1.944,z,.097,.582,.101,iron,metal)
        disc(s*.591,1.691,z,.077,.153,copper)
      }
      disc(0,2.672,z,.111,.079,brass)
    }
    disc(0,2.686,.144,.064,1.244,iron)
    for(const s of sides){
      bar(-s*.701,2.142,s*.179,2.941,.297,.091,iron)
      box(s*.668,2.091,.229,.126,.177,.198,brass,metal)
      for(let j=0;j<6;j++)part(egg,s*(.035+j*.094),1.461,.607,.043,.17+.151*cos(7*j+s),.051,ice,rime)
      for(let j=0;j<7;j++)part(egg,s*(1.948-.26*j),4.764,.076,.096,.439+.171*sin(11*j+s),.126,ice,rime)
    }
  }else{
    const bucket=lathe([[0,0],[.387,.022],[.53,.92],[.471,.93],[.399,.215],[0,.193]],13)
    part(bucket,0,1.453,.239,1,1,1,oak,wood)
    for(const [r,y] of [[.414,1.527],[.504,2.098],[.54,2.338]])part(hoop,0,y,.239,r,r,.618,brass,metal,0,half)
    for(const s of sides)bar(.502*s,2.249,0,2.886,.243,.052,iron)
    if(bird){
      pin(0,2.347,.238,.459,.049,0xbf0e36,light)
      for(const s of sides){
        box(1.042*s,4.871,-.144,.274,.151,.326,brass,metal)
        part(s>0?kit.batWing:kit.leftBatWing,s*.464,4.947,.188,1.143,1.008,.379,ivory,stone)
        part(s>0?kit.batHem:kit.leftBatHem,s*.464,4.947,.248,1.143,1.008,.367,gold,metal)
        for(let j=-3;j<=3;j++)bar(j*.327,4.884,j*.318+s*.113,4.402+.183*cos(j),s*.157,.043,ivory,stone)
      }
      b.sphere(0,5.138,0,.517,.463,.434,ivory,stone)
      for(const s of sides)disc(s*.24,5.162,.361,.103,.17,ink)
      part(b.cone,0,4.728,.428,.228,.863,.191,ivory,stone,PI)
    }else for(let j=0;j<29;j++){
      const v=j*2.41,r=.077*Math.sqrt(j)
      part(b.rod,r*sin(v),2.428+.129*cos(v*3),.24+r*cos(v),.085,.298,.086,j%2?linen:oak,wood,.59*v,.446,v)
    }
  }
}

export const islands={
  corvid:b=>well(b,'raven'),iceWell:b=>well(b,'ice'),corkWell:b=>well(b,'cork'),blindWell:b=>well(b,'blind'),
  cooling:b=>well(b,'tower'),intake:b=>well(b,'submerged'),siphon:b=>well(b,'siphon'),former:b=>well(b,'hoops'),
  accounts:b=>ledger(b,true),books:b=>ledger(b,false),
  meal:b=>drinks(b,'meal'),tasting:b=>drinks(b,'tasting'),samples:b=>drinks(b,'samples'),
  sewing:b=>trade(b,'sewing'),fittings:b=>trade(b,'fittings'),wicks:b=>trade(b,'wicks'),
  instruments:b=>trade(b,'instruments'),tools:b=>trade(b,'tools'),
  salt:b=>sacks(b,'salt'),sand:b=>sacks(b,'sand'),charcoal:b=>sacks(b,'charcoal'),
  grapes:b=>chunks(b,'grapes'),ice:b=>chunks(b,'ice'),stone:b=>chunks(b,'stone'),
  fish:b=>chunks(b,'fish'),corks:b=>chunks(b,'corks'),jars,timber,reels,bottles,screens
}

// Both faces of free-standing furniture can be approached. Keep the reverse
// boards, hinges, gauges and tools within the existing island footprints.
export const fittings={
  // A full-height divider between two flights in the bonded store. The
  // guard, lantern and both sets of corner braces fit behind the aisle line.
  pier({box,part,bar,disc,kit},end=false){
    box(0,7.39,0,.64,13.29,.84,oak)
    for(const s of sides){
      box(.276*s,7.39,.422,.074,13.16,.049,brass,metal)
      if(end)continue
      for(const h of [6.905,13.279]){
        bar(.209*s,h-1.49,1.634*s,h+.292,.21,.218,walnut,wood,.4)
        bar(.209*s,h-1.488,1.636*s,h+.292,.418,.061,brass,metal,.062)
      }
    }
    for(const y of [1.06,6.91,7.94,13.74]){
      box(0,y,0,.746,.37,.971,iron,metal)
      for(const s of sides){
        box(0,y+s*.156,.479,.757,.041,.076,brass,metal)
        disc(s*.231,y,.5,.063,.069,gold)
      }
    }
    for(const y of [2.946,9.38]){
      part(kit.ogive,0,y-.64,.463,.244,1.432,.092,wine,brocade)
      part(kit.giltRib,0,y-.66,.477,.276,1.487,.067,brass,metal)
      part(kit.vineCrest,0,y-.569,.494,.218,1.211,.074,gold,metal)
      box(0,y+1.381,.514,.285,.576,.191,0xffbd51,light)
      for(const s of sides){
        box(0,y+1.381+s*.313,.499,.437,.102,.294,brass,metal)
        box(s*.128,y+1.381,.603,.04,.559,.056,iron,metal)
        bar(.179*s,y+1.715,0,y+1.891,.533,.083,copper,metal,.193)
      }
    }
  },
  trolley({box,disc,part,pin,kit}){
    for(const s of sides){
      const x=.591*s
      for(const z of [1.5,1.675,2.209,2.344]){
        part(kit.slab,x,.677+.064*(z-.189),z,.188,.183,.069,brass,metal,0,-.064)
      }
      box(s*.783,.981,-.859,.105,.184,2.347,oak)
      for(const z of [-1.836,.131]){
        box(s*.788,1.306,z,.238,.1,.21,copper,metal)
        pin(s*.786,1.369,z,.053,.063,brass)
      }
      for(const z of [-1.39,-.372]){
        for(let j=-2;j<=2;j++)
          box(s*.716,1.379,z+j*.15,.031,2*Math.sqrt(.178-(Math.abs(j)*.15+.068)**2),.142,j%2?oak:0x793614)
        box(s*.738,1.573,z,.041,.052,.688,brass,metal)
      }
    }
    box(0,.792,-2.025,1.598,.244,.082,walnut)
    for(const s of sides)disc(.669*s,.793,-2.069,.073,.068,brass)
  },
  // Finish both ends of the double storey rack. They face the long aisles.
  rack({box,part,cube,kit,egg}){
    for(const s of sides){
      const face=(g,x,y,z,w,h,d,c,f)=>part(g,s*x,y,z,w,h,d,c,f,0,0,s*half)
      for(let j=-3;j<=3;j++)box(s*2.48,2.539,j*.357-.11,.054,4.379,.349,j%2?walnut:leather)
      for(const z of [-1.379,1.166]){
        box(s*2.511,2.546,z,.085,4.448,.106,brass,metal)
        for(const y of [.694,2.01,3.213,4.47])face(egg,2.56,y,z,.084,.084,.063,gold,metal)
      }
      for(const y of [.456,2.539,4.683])box(s*2.528,y,-.114,.093,.103,2.602,brass,metal)
      for(const y of [1.503,3.619]){
        for(const r of sides)part(cube,s*2.528,y,-.11,.061,2.981,.116,ebony,wood,0,r*.894)
        face(kit.ogive,2.59,y-.918,-.106,.62,1.806,.05,wine,brocade)
        face(kit.giltRib,2.607,y-.921,-.106,.624,1.819,.047,brass,metal)
        face(kit.vineCrest,2.622,y-.592,-.106,.416,.861,.042,gold,metal)
      }
      for(const y of [.391,2.562,4.734]){
        box(s*1.253,y,-1.471,2.506,.071,.065,brass,metal)
        part(egg,2.32*s,y,-1.516,.125,.132,.078,gold,metal)
      }
    }
  },
  chalice({part,pin,egg,kit,hoop,lathe,disc}){
    for(const [r,y] of [[1.392,.455],[1.356,1.626],[.807,2.098],[.436,2.986],[.528,4.767],[1.116,5.606]])
      part(hoop,0,y,0,r,r,.858,y>2.5?copper:brass,metal,0,half)
    part(lathe([[.924,.614],[.944,.745],[.899,1.321],[.947,1.421]],12),0,0,0,1,1,1,wine,brocade)
    for(let i=0;i<12;i++){
      const a=tau*i/12,x=sin(a),z=cos(a)
      part(egg,x*1.123,5.656,z*1.123,.137,.161,.078,i%2?wine:velvet,glass,0,0,a)
      part(egg,x*.502,4.761,z*.502,.091,.164,.091,i%2?brass:velvet,metal,0,0,a)
      if(i%2)pin(x*.916,1.011,z*.916,.095,.763,brass)
      else part(kit.vineCrest,x*.981,.703,z*.981,.28,.609,.101,gold,metal,0,0,a)
    }
    pin(0,3.81,0,.307,.747,wine,brocade)
    for(const y of [3.497,4.156])pin(0,y,0,.351,.073,gold)
    for(const s of sides){
      disc(0,3.841,.307*s,.209,.123,brass)
      disc(0,3.841,.379*s,.176,.055,velvet)
      part(kit.star,0,3.84,.407*s,.137,.159,.083,gold,metal)
    }
  },
  // Handcarts, rack casks, winches and the great cellar all use this
  // profile. Keep the five rings aligned with the iron hoops and seams.
  barrel({part}){
    const cuts=[[-1.32,.882],[-.95,.931],[0,1],[.95,.931],[1.32,.882]]
    const stave=grid(1,4,(u,v)=>{
      const a=u*tau/16,[z,r]=cuts[v*4]
      return [r*sin(a),r*cos(a),z]
    },false,true)
    for(let i=0;i<16;i++)part(stave,0,0,0,1,1,1,[oak,0x8d451e,0xa55726,0xb4693b][i%4],wood,-i*tau/16)
  },
  cradle({box,part,egg,kit}){
    for(const s of sides){
      const x=s*1.477
      for(let j=0;j<3;j++)box(x,.435+.316*j,0,.064,.297,3.946,j===1?walnut:oak)
      for(const y of [.337,1.202])box(1.512*s,y,0,.075,.08,4.032,brass,metal)
      for(const z of [-1.794,-.901,.901,1.794]){
        box(s*1.533,.772,z,.104,.983,.128,iron,metal)
        for(const y of [.422,1.093])part(egg,1.601*s,y,z,.057,.07,.071,gold,metal)
      }
      part(kit.ogive,s*1.577,.389,0,.637,.743,.078,wine,brocade,0,0,s*half)
      part(kit.giltRib,s*1.595,.404,0,.632,.737,.071,brass,metal,0,0,s*half)
      part(kit.crownMark,s*1.608,.537,0,.334,.345,.084,gold,metal,0,0,s*half)
      for(const z of [-1.004,1.004]){
        box(1.511*s,1.952,z,.103,.437,.336,copper,metal)
        for(const y of [1.846,2.075])part(egg,1.563*s,y,z,.066,.064,.07,gold,metal)
      }
    }
  },
  // Dial on the far side of each handwheel. Its moving needle is attached
  // to the spindle of the live mechanism in cellar.js.
  dial({box,disc,part,rim,pin,egg,kit}){
    for(const y of [.259,.383,.551])pin(0,y,0,y<.3?.533:.436,.102,y===.383?iron:brass)
    for(let i=0;i<8;i++)pin(.363*sin(i*PI/4),.655,.363*cos(i*PI/4),.063,.414,copper)
    disc(0,1.36,-.292,.337,.287,iron)
    disc(0,1.36,-.391,.76,.086,walnut,wood)
    disc(0,1.36,-.446,.677,.064,ivory,0)
    rim(0,1.36,-.447,.739,.739,gold,.631)
    rim(0,1.36,-.483,.42,.42,brass,.19)
    for(let i=0;i<25;i++){
      const a=PI*(i-12)/15,x=sin(a),y=cos(a)
      box(.561*x,1.36+.561*y,-.491,.031,i%3?.084:.161,.037,i%3?walnut:wine,metal,-a)
      if(i%3===0)part(egg,.734*x,1.36+.734*y,-.482,.056,.056,.042,copper,metal)
    }
    part(kit.crownMark,0,.681,-.499,.157,.185,.05,brass,metal,0,0,PI)
  },
  cask({box,pin,disc,bar,part,kit}){
    for(const s of sides){
      for(let j=-4;j<=4;j++){
        const x=j*.174,h=2*Math.sqrt(.786-(Math.abs(x)+.078)**2)
        box(x,0,1.322*s,.169,h,.018,[walnut,oak,leather,0x73422c][(j+4)%4])
      }
      box(0,.565,1.34*s,1.294,.073,.043,brass,metal)
      for(const v of sides)disc(.545*v,.565,1.34*s,.046,.079,gold)
    }
    part(kit.moon,0,-.052,-1.344,.359,.36,.069,brass,metal,.82,0,PI)
    disc(.243,-.38,-1.344,.125,.07,ebony,wood)
    disc(.243,-.38,-1.377,.082,.027,brass)
    for(const s of sides)bar(.382*s,-.472,.489*s,-.329,1.351,.024,ivory)
    pin(0,.999,0,.114,.067,brass)
  },
  coffer({box,disc,bar,part,kit}){
    for(const s of sides){
      for(const r of sides){
        for(const x of [.819,1.47])for(const y of [.628,1.26])disc(x*s,y,1.003*r,.062,.068,brass)
        box(s*1.145,.936,r*.989,.461,.46,.067,oak)
        part(kit.star,1.145*s,.898,r*1.049,.169,.236,.04,gold,metal,0,0,r<0?PI:0)
      }
      box(.817*s,1.293,-1.041,.339,.66,.087,brass,metal)
      for(const y of [1.114,1.346])disc(.817*s,y,-1.095,.048,.073,iron)
      bar(.194*s,1.202,.591*s,.816,1.009,.049,brass)
    }
    for(let j=-4;j<=4;j++)box(.185*j,.922,-.989,.176,.852,.042,walnut)
  },
  cellar({box,disc,bar,part,kit,flask}){
    // Shutters on the rear protect the bottles from the opposite aisle.
    for(let j=-5;j<=5;j++){
      const x=.341*j
      box(x,1.982,-.057,.328,3.329,.171,j%2?leather:walnut)
    }
    box(0,4.183,.068,1.672,1.27,.348,walnut)
    for(const s of sides){
      bar(.137*s,.457,1.788*s,3.54,-.166,.117,oak,wood)
      for(const y of [.531,1.64,3.27]){
        box(s*1.311,y,-.216,1.231,.13,.052,iron,metal)
        for(let j=0;j<4;j++)disc(s*(.827+j*.311),y,-.249,.049,.046,brass)
      }
      disc(.231*s,1.946,-.154,.148,.163,brass)
      part(kit.moonLeaf,s*.178,3.873,-.117,.577,1.379,.081,gold,metal,0,0,s<0?0:PI)
    }
    for(let row=0;row<3;row++){
      const y=.477+.96*row
      box(0,y+.038,1.177,3.656,.058,.047,gold,metal)
      for(let j=-3;j<=3;j++){
        const h=.738+.121*cos(j*3.5+row)
        flask(.51*j,y+.067,.866,h,[green,wine,0xc17c27,0x325264][(j+3+row*3)%4])
      }
    }
  },
  candleRack({box,disc,part,egg,pin}){
    for(const y of [1.24,2.29,3.34]){
      const z=(2.29-y)*.714
      box(0,y-.042,z+.43,4.034,.064,.059,brass,metal)
      for(let j=-5;j<=5;j++){
        const x=j*.343
        disc(x,y-.04,z+.461,.041,.03,gold)
        const height=.112+.476*(1+sin(j*4.61+y))*.5
        part(egg,x+.091,y-.118,z+.49,.043,height,.052,ivory)
      }
    }
    for(const s of sides){
      pin(s*2.017,1.832,-.908,.076,3.591,brass)
      part(egg,s*2.01,3.781,-.908,.119,.207,.119,velvet,glass)
      box(0,1.755+s*1.186,-1.153,4.102,.188,.071,walnut)
    }
  },
  press({bar,disc,box,pin,part,kit}){
    for(const s of sides){
      for(const h of [.426,1.718,3.696,4.21])disc(1.932*s,h,.363,.089,.161,gold)
      for(const r of sides){
        bar(s*1.943,3.516,s*.881,4.472,r*.384,.159,oak,wood)
        box(1.949*s,4.471,.437*r,.35,.311,.086,brass,metal)
        disc(1.949*s,4.471,.48*r,.078,.068,iron)
      }
      pin(1.143*s,5.408,.66*s,.062,.225,walnut,wood)
      part(kit.moon,1.134*s,4.397,.48,.161,.163,.051,brass,metal,.931)
    }
    for(let j=0;j<18;j++){
      const a=j*PI/9
      part(kit.moonLeaf,1.293*sin(a),1.323,1.293*cos(a),.09,.456,.037,gold,metal,.098,0,a)
    }
  },
  retort(b){
    const {pin,box,disc,part,kit,egg}=b
    for(const s of sides){
      const x=-.74+s*1.314
      pin(x,3.138,0,.099,2.19,brass)
      for(const a of [2.049,4.212])pin(x,a,0,.152,.194,iron)
      part(kit.vineCrest,-.74,2.261,s*1.589,.639,.687,.072,gold,metal,0,0,s<0?PI:0)
    }
    // The pointer sits in front of the steam dial and its etched scale.
    disc(-.74,3.985,1.182,.474,.639,iron)
    disc(-.74,3.985,1.527,.434,.083,brass)
    disc(-.74,3.985,1.582,.347,.042,ivory,0)
    for(let i=-5;i<=5;i++){
      const a=i*.418
      box(-.74+.274*sin(a),3.985+.274*cos(a),1.606,.024,.078,.021,i===5?velvet:iron,metal,-a)
    }
    b.bar(-.74,3.985,-.562,4.177,1.637,.031,velvet,metal)
    disc(-.74,3.985,1.651,.054,.066,brass)
    for(let j=0;j<14;j++){
      const a=tau*j/14
      part(egg,-.74+1.543*sin(a),2.82,1.54*cos(a),.046,.177,.046,gold,metal)
    }
    for(const h of [1.392,4.764])box(1.994,h,.397,.608,.106,.138,brass,metal)
    pin(2.176,3.061,.42,.092,3.32,green,glass)
    for(let j=0;j<=12;j++)box(2.227,1.596+j*.242,.512,j%3?.119:.238,.031,.021,ivory,0)
  },
  pipe({part,box,pin,egg,disc,bar}){
    for(const s of sides){
      const x=1.764*s
      for(const z of sides){
        for(const h of [2.598,4.841,5.145])disc(x,h,.638*z,.078,.112,gold)
        box(x,3.619,.519*z,.162,1.712,.088,iron,metal)
        box(x,3.619,.574*z,.082,1.648,.038,water,light)
        for(let j=0;j<=6;j++)box(x,2.926+j*.233,.62*z,j%2?.088:.146,.037,.028,ivory)
      }
      bar(x,5.993,s*.622,6.547,.348,.086,brass)
      part(egg,s*.696,6.509,.456,.163,.226,.151,gold,metal)
    }
    pin(0,5.33,0,.042,1.649,brass)
    disc(0,3.64,.263,.242,.628,brass)
  },
  screen({box,disc,bar}){
    for(const s of sides){
      for(let j=-7;j<=7;j++)disc(j*.281,.50,s*1.874,.048,.043,brass)
      box(s*1.773,.761,0,.116,.113,2.926,walnut)
      bar(s*1.276,.547,s*1.624,.318,s*1.881,.079,iron)
    }
    for(let j=-4;j<=4;j++)box(0,.683,.286*j,4.516,.048,.063,brass,metal)
  },
  floes({part,egg}){
    for(let j=0;j<24;j++){
      const a=j*2.399,r=1.635+.299*sin(j*8)
      const h=.214+.336*(1+cos(j*1.783))
      part(egg,r*sin(a),.261+.713*h,r*cos(a),.174,h,.153,j%3?ice:silver,rime,.31*sin(j),.17,a)
    }
  },
  vintage({box,part,kit,disc}){
    for(const s of sides){
      box(0,.915,s*.746,2.586,.684,.043,wine,cloth)
      for(const h of [.64,1.195])box(0,h,s*.78,2.496,.055,.056,gold,metal)
      for(let j=-3;j<=3;j++){
        const x=j*.344
        part(kit.moonLeaf,x,.734,.817*s,.176,.268,.046,brass,metal,.301,0,s>0?0:PI)
        disc(x,1.061,s*.811,.034,.044,gold)
      }
    }
  },
  tackle({box,disc,pin,bar,part,hoop}){
    for(const s of sides){
      const x=2.009*s
      for(const y of [.461,2.219,4.684,6.498])for(const r of sides)disc(x,y,.391*r,.077,.087,gold)
      for(let j=0;j<6;j++){
        const u=s*(.189+j*.208),r=1.063-.151*(u*.754)**2
        part(hoop,u,3.538,0,r,r,1.211,j%2?0xe8af69:0xaa7446,wood,0,0,half)
      }
      for(const r of sides){
        box(.76*s,6.44,1.05*r,.336,.364,.272,iron,metal)
        disc(.76*s,6.44,1.181*r,.091,.076,brass)
      }
      bar(x,1.883,x-.539*s,1.019,.416,.132,brass)
      pin(x-.537*s,.798,.419,.099,.642,walnut,wood)
    }
  },
  harness({part,kit,box,disc,bar,egg}){
    // The armour hangs on a double-sided tabard. Two sheathed swords
    // cross through a shield mount at the back of the stand.
    part(kit.pennon,0,.52,-.59,1.81,5.97,1.92,velvet,brocade)
    part(kit.pennon,0,.52,-.894,1.81,5.97,1.92,wine,cloth,0,0,PI)
    box(0,3.463,-.901,4.039,.143,.101,leather)
    disc(0,3.543,-.953,.871,.089,brass)
    disc(0,3.543,-1.023,.781,.094,ebony,metal)
    disc(0,3.543,-1.074,.311,.08,copper)
    part(kit.star,0,3.543,-1.128,.219,.296,.05,gold,metal,0,0,PI)
    part(kit.crownMark,0,5.113,-.943,.748,.832,.147,gold,metal,0,0,PI)
    part(kit.vineCrest,0,2.524,1.042,.416,.574,.112,gold,metal)
    box(0,2.09,.757,1.808,.188,.103,leather)
    box(0,2.09,.831,.417,.248,.072,brass,metal)
    disc(0,2.092,.897,.09,.072,velvet,glass)
    for(const s of sides){
      for(const z of [-.967,-.513])box(1.742*s,3.765,z,.049,5.232,.048,brass,metal)
      for(let j=0;j<5;j++)part(egg,s*(.274+j*.154),1.727,.795-j*.04,.109,.364,.041,j%2?brass:iron,metal)
      for(let j=-2;j<=2;j++)disc(s*(1.021+.182*j),2.619,.781-.061*Math.abs(j),.053,.061,gold)
      bar(-1.486*s,1.641,1.071*s,4.976,-.956,.143,ebony,wood,.073)
      bar(1.071*s,4.976,1.494*s,5.528,-.958,.104,brass)
      bar(.781*s,5.199,1.371*s,4.746,-.957,.069,gold)
      disc(1.497*s,5.526,-.969,.115,.156,copper)
      for(let i=0;i<6;i++){
        const a=(i+.5)*PI/6
        disc(s*.685*sin(a),3.543+.685*cos(a),-1.069,.047,.047,gold)
      }
    }
  },
  reverse({part,kit,disc,rim,box,bar,egg}){
    part(kit.archivolt,0,1.38,-.801,2.11,5.79,.221,brass,metal,0,0,PI)
    disc(0,4.432,-.759,1.588,.092,ebony)
    for(const a of [1.582,1.226,.861])rim(0,4.432,-.827,a,a,brass,1.081)
    for(let j=0;j<24;j++){
      const a=j*PI/12
      part(egg,1.397*sin(a),4.432+1.397*cos(a),-.853,.067,.184,.048,j%3?ivory:gold,metal,-a)
    }
    part(kit.moon,0,4.432,-.901,.794,.794,.317,gold,metal,.783)
    part(kit.star,.284,4.738,-.934,.249,.314,.231,ice,light)
    for(const s of sides){
      box(s*2.114,3.049,-.752,.152,3.258,.207,brass,metal)
      bar(2.168*s,3.091,3.816*s,5.521,.211,.163,brass)
      bar(1.918*s,3.54,3.17*s,4.516,.216,.139,brass)
      for(let j=0;j<5;j++)disc(s*2.113,1.717+j*.646,-.883,.071,.092,gold)
    }
  },
  coldStore({box,part,disc,bar,egg,kit}){
    for(const s of sides){
      for(const y of [.313,2.59]){
        for(let j=0;j<2;j++){
          const a=y+.601+.952*j
          for(const side of sides){
            const x=.93*side
            if(s===1){
              part(kit.slab,x,a,0,1.768,.853,1.984,j?0x61bbd2:0x3787a1,rime)
              box(x,a+.423,0,1.721,.038,1.945,0xace9ed,rime)
            }
            const u=x+.43*sin(a*2.179+side*5+s)
            bar(u-.249,a+.399,u+.048,a+.093,s*.998,.019,ice,glass)
            bar(u+.048,a+.093,u-.147,a-.174,s*.998,.016,ice,glass)
            bar(u+.048,a+.093,u+.306,a+.017,s*.998,.013,ice,glass)
          }
        }
        box(0,y,1.218*s,4.471,.222,.126,iron,metal)
      }
      for(const x of [-2.091,2.091])for(const y of [.323,2.52,5.271]){
        box(x,y,s*1.324,.397,.268,.087,brass,metal)
        disc(x,y,s*1.37,.083,.04,silver)
      }
      bar(1.935*s,4.72,1.348*s,5.264,-1.181,.167,oak,wood)
      for(let i=-4;i<=4;i++){
        const h=.138+.103*(1+sin(i*31+s))
        part(egg,i*.422,2.511-h,1.196*s,.093,h+.043,.067,ice,glass,.069*i)
      }
      for(let j=0;j<6;j++){
        const x=s*(j+.5)*.327
        part(egg,x,5.131,-1.23,.112,.173+.161*(1+cos(j*21+s)),.107,ice,glass)
      }
      box(0,5.363,1.319*s,1.32,.358,.067,water,metal)
      for(let i=0;i<3;i++)box(0,5.373,1.361*s,.239,.027,.026,silver,metal,i*PI/3)
    }
  },
  planks({box,part,tile,disc,kit}){
    // The two cooper's hoops sit on the sixth course. Leave their feet
    // clear of the straps and place the inventory tally on both long sides.
    for(let j=0;j<6;j++)for(let i=-2;i<=2;i++){
      const x=.08*sin(i+j),y=.312+.154*j,z=.411*i,w=4.1+.31*cos(i-j)
      box(x,y,z,w,.154,.396,[oak,0xb37039,0x743418,0xa0562c][(i+2+j)%4])
      if((j+2*i)%3===0)for(const s of sides)
        part(tile,x+s*(w/2+.003),y,z,.203,.042,1,walnut,wood,.13,0,s*half)
    }
    for(const s of sides){
      const x=s*1.512
      box(x,.118,0,.221,.236,2.4,ebony)
      box(x,1.161,0,.129,.058,2.115,iron,metal)
      for(const r of sides){
        box(x,.694,r*1.035,.131,.965,.076,iron,metal)
        box(x,.733,r*1.079,.244,.327,.064,brass,metal)
        for(const y of [.656,.818])disc(x,y,r*1.118,.041,.046,iron)
        box(x,.121,r*1.147,.254,.212,.109,copper,metal)
      }
      box(0,.701,s*1.032,.86,.438,.058,walnut)
      box(0,.701,s*1.068,.802,.391,.028,brass,metal)
      box(0,.701,s*1.084,.727,.326,.02,wine,brocade)
      part(kit.crownMark,0,.578,s*1.109,.186,.225,.042,gold,metal,0,0,s<0?PI:0)
      for(const k of [-3,-2,2,3])box(k*.101,.695,s*1.098,.022,.167,.014,ivory,0,.12*s)
    }
  }
}
