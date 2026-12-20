import {PI,sin,cos,grid} from './geometry.js'
import {wood,metal,cloth,stone,glass,light,fire,oak,walnut,ebony,iron,gold,brass,copper,ivory,velvet,wine,green,ash,coal,sides,half} from './cellar-workshop.js'
import {sideboard,urn,roses,bottleRow} from './cellar-banquet.js'
import {trestle} from './cellar-craft.js'

const hemp=0xc29361,navy=0x24384d,parchment=0xe6bd79,paper=0xffda97,ink=0x542823,teal=0x4c8587
const stock=[wine,green,walnut,0xad592b,navy,velvet,ebony]
function shelf(b,y){
  b.box(0,y,.926,4.527,.143,.84,oak)
  b.box(0,y+.016,1.354,4.543,.039,.042,brass,metal)
}
function bookRow(b,x,y,n=11){
  const {box}=b
  for(let j=0;j<n;j++){
    const u=x+.181*(j-(n-1)/2),h=.423+.128*cos(4.86*j+x)
    box(u,y+h/2,.99,.171,h,.512,stock[(j+Math.floor(x+5))%7],cloth)
    for(const a of [.064,h-.068])box(u,y+a,1.251,.159,.029,.025,brass,metal)
  }
}
function manuscript({box,disc},x,y,z,w=1){
  for(const s of sides){
    const u=x+.321*s*w
    box(u,y+.062*w,z,.646*w,.079*w,.799*w,velvet,cloth,s*.153)
    box(u,y+.124*w,z,.582*w,.112*w,.719*w,ivory,0,s*.153)
    for(let j=0;j<7;j++)
      box(u,y+.186*w,z+(j-3)*.079*w,(j===6?.264:.442)*w,.008*w,.018*w,ink,0,s*.153)
  }
  box(x,y+.082*w,z+.414*w,.069,.166*w,.057,velvet,cloth)
  disc(x,y+.035*w,z+.466*w,.038*w,.039,brass)
}
function labels(b,x,y,w,h,i){
  const {box,disc}=b
  box(x,y,1.607,w,h,.102,i%2?0x6e321d:walnut)
  box(x,y+.017,1.674,w*.46,h*.51,.037,brass,metal)
  box(x,y+.017,1.696,w*.406,h*.347,.018,parchment,cloth)
  box(x,y+.01,1.709,w*.314,.02,.019,ink,0)
  for(const s of sides)disc(x+w*.357*s,y,1.682,.043,.081,gold)
}
function bureau(b,kind){
  const {box,pin,disc,rim,bar,candle,part,kit}=b
  sideboard(b,0,0,4.91,kind==='register'?5:3)
  trestle(b,4.717)
  box(0,2.93,.581,4.391,3.291,.28,ebony)
  if(kind==='register'){
    box(0,2.817,1.074,4.427,2.986,.966,walnut)
    for(let i=-2;i<=2;i++)for(let j=0;j<6;j++)labels(b,i*.852,1.643+j*.48,.823,.45,i+j)
    for(let j=-1;j<=1;j++)part(kit.star,j*1.221,4.619,.991,.125,.191,.043,gold,metal)
    return
  }
  if(kind==='books'||kind==='ledger'){
    for(let j=0;j<4;j++){
      const h=1.32+j*.746
      shelf(b,h)
      for(const s of sides){
        const x=1.076*s
        if((j===1&&s===1)||kind==='ledger'&&j===0){
          for(let i=0;i<3;i++){
            const y=h+.16+i*.167
            box(x-.13*i,y,.978,1.103,.154,.69,stock[i],cloth)
            box(x-.13*i,y,1.301,1.032,.098,.072,parchment,cloth)
          }
        }else bookRow(b,x,h+.072,11)
      }
    }
    box(0,2.886,.982,.142,3.279,.679,oak)
    if(kind==='books')return
    box(0,1.496,1.281,4.140,.444,.772,walnut)
    manuscript(b,-.226,1.731,1.249,1.149)
  }else{
    box(0,3.113,.816,4.083,2.461,.081,brass,metal)
    box(0,3.113,.865,3.98,2.361,.051,parchment,cloth)
    for(const s of sides){
      pin(1.936*s,3.112,.924,.089,2.487,paper,cloth)
      for(const a of [1.906,4.32])disc(s*1.93,a,1.026,.053,.041,iron)
    }
    if(kind==='score'){
      for(let j=0;j<3;j++){
        const y=2.428+.705*j
        for(let i=-2;i<=2;i++)box(0,y+i*.091,.906,3.545,.012,.016,ink,0)
        for(let i=-6;i<=6;i++){
          const x=i*.264,h=y+.094*Math.round(2*sin(i*.86+j))
          disc(x,h,.916,.058,.021,ink,0)
          box(x+.044,h+.133,.918,.021,.28,.017,ink,0)
        }
      }
    }else{
      const r=.733
      rim(-.754,3.158,.929,r,r,ink)
      for(let j=0;j<8;j++){
        const a=j*PI/4
        bar(-.752,3.157,-.752+r*sin(a),3.157+r*cos(a),.933,.024,ink)
        box(.847,2.436+.197*j,.917,.922+.425*cos(j*2.149),.047,.022,ink,0)
      }
      disc(-.75,3.158,.959,.142,.037,velvet)
      bar(-1.693,2.286,-.149,3.974,.964,.036,velvet)
      for(const s of sides)bar(-.73,3.904,-.73+s*.297,2.514,.977,.047,brass)
    }
    manuscript(b,-.224,1.271,1.158,1.337)
  }
  const y=kind==='ledger'?1.728:1.266
  for(const x of [1.529,1.824])candle(x,y,1.376,x===1.529?.553:.789)
  pin(-1.539,y+.113,1.272,.171,.22,navy,glass)
  pin(-1.539,y+.257,1.272,.094,.088,brass)
  part(kit.moonLeaf,-1.403,y+.511,1.301,.161,.587,.14,ivory,cloth,-.343)
  bar(-1.536,y+.138,-1.23,y+.936,1.281,.027,gold)
}

function bins(b,bottles){
  const {box,bar,disc,part,kit,candle}=b
  sideboard(b,0,0,4.712,4)
  trestle(b,4.694)
  box(0,2.804,.614,4.254,2.982,.31,coal)
  for(let j=0;j<5;j++)shelf(b,1.328+j*.749)
  for(let i=-2;i<=2;i++){
    for(const s of sides)box(.839*i+s*.419,2.823,.924,.049,2.971,.821,oak)
    for(let j=0;j<4;j++){
      const x=.839*i,y=1.704+j*.749
      if(bottles&&(j===1||j===3)){
        bottleRow(b,x,y-.291,1.118,.683,2,.536,j+i+2)
        continue
      }
      if(!bottles)for(const s of sides)bar(x-.359*s,y-.298,x+.359*s,y+.298,1.318,.043,hemp)
      for(let n=0;n<4;n++){
        const a=n*half,u=x+.224*sin(a),v=y+.181*cos(a)
        disc(u,v,1.228,.113,.314,n%2?green:wine,glass)
        disc(u,v,1.404,.059,.061,(i+n)%2?brass:velvet)
      }
    }
  }
  for(const s of sides){
    candle(1.929*s,1.274,1.569,.449)
    box(1.56*s,4.479,1.011,.181,.328,.539,oak)
    part(kit.vineCrest,1.56*s,4.546,1.297,.269,.267,.031,gold,metal)
  }
}
function oval(b){
  const {box,pin,disc,rim,part,kit,bar}=b
  const head=1.691
  for(const s of sides){
    box(1.352*s,.272,1.034,.448,.52,1.144,walnut)
    box(1.462*s,.532,1.058,.774,.264,1.106,oak,wood,s*.601)
  }
  box(0,.279,1.129,4.868,.193,1.148,walnut)
  box(0,.328,1.709,4.666,.073,.046,brass,metal)
  part(b.rod,0,2.123,1.057,2.137,1.083,head,walnut,wood,0,half)
  for(let j=-7;j<=7;j++){
    const x=j*.256,h=3.053*Math.sqrt(1-(x/2.012)**2)
    box(x,2.123,1.581,.241,h,.073,j%2?oak:0x7d3f23)
    for(const s of sides)disc(x,2.123+h*.459*s,1.639,.033,.029,iron)
  }
  for(const [r,c] of [[1,iron],[.938,brass],[.866,iron]])rim(0,2.123,1.634,2.071*r,head*r,c,.868)
  part(kit.crownMark,0,2.469,1.671,.642,.489,.066,gold,metal)
  for(const s of sides)part(kit.vineCrest,1.006*s,2.209,1.692,.494,.699,.061,brass,metal,s*.599)
  disc(0,1.363,1.651,.178,.167,brass)
  pin(0,1.242,1.719,.08,.248,copper)
  bar(-.212,1.425,.212,1.425,1.731,.06,gold)
}
function inventory(b,sealed){
  const {box,disc,bar,rim,pin,part,kit}=b
  trestle(b,4.591)
  box(0,2.173,.98,4.247,4.279,1.091,ebony)
  for(const s of sides){
    const x=.999*s
    box(x,2.233,1.527,1.933,3.883,.144,sealed?iron:walnut,sealed?metal:wood)
    box(x,2.232,1.606,1.801,3.521,.029,brass,metal)
    box(x,2.232,1.629,1.72,3.479,.031,sealed?navy:wine,metal)
    for(const y of [.636,3.827]){
      box(x,y,1.674,2.03,.179,.084,iron,metal)
      for(let j=-2;j<=2;j++)disc(x+.413*j,y,1.724,.052,.032,gold)
    }
    part(kit.giltRib,x,1.243,1.683,.787,2.489,.06,brass,metal)
    if(sealed){
      for(const h of [1.049,3.467]){
        box(x,h,1.676,1.94,.093,.063,copper,metal)
        box(s*1.764,h,1.726,.521,.282,.093,brass,metal)
        pin(s*1.949,h,1.744,.071,.406,gold)
        for(const u of [1.583,1.737])disc(s*u,h,1.791,.043,.048,iron)
      }
      box(s*.137,2.193,1.657,.082,3.231,.073,brass,metal)
      box(s*1.717,2.187,1.661,.082,3.198,.078,iron,metal)
      for(const y of [1.293,1.694,2.914,3.214])disc(s*1.717,y,1.721,.058,.048,gold)
      part(kit.star,x,3.001,1.731,.169,.316,.056,gold,metal)
      part(kit.vineCrest,x,1.197,1.718,.449,.551,.067,brass,metal)
      for(let i=0;i<=9;i++){
        const u=.303+i*.181
        rim(s*u,2.308+.245*u*u,1.749,.136,i%2?.122:.091,i%2?gold:brass)
      }
      disc(s*1.944,3.229,1.726,.149,.107,gold)
      bar(s*1.69,1.169,s*.186,2.168,1.697,.1,brass)
    }else{
      part(kit.moon,x,2.84,1.676,.361,.361,.091,gold,metal,.838)
      part(kit.vineCrest,x,1.512,1.719,.421,.617,.068,brass,metal)
    }
    for(const y of [.317,4.16])pin(s*2.151,y,1.456,.079,.401,brass)
  }
  disc(0,2.347,1.709,.493,.133,copper)
  disc(0,2.347,1.778,.419,.061,velvet)
  part(kit.crownMark,0,2.38,1.815,.243,.216,.035,gold,metal)
  if(sealed){
    rim(0,2.327,1.807,.421,.421,gold)
    disc(0,2.286,1.819,.084,.037,coal)
    box(0,2.177,1.818,.087,.202,.041,coal,metal)
    for(const s of sides)bar(s*.327,4.484,s*1.793,4.084,1.583,.086,gold)
    part(kit.crownMark,0,4.228,1.602,.573,.451,.087,brass,metal)
  }
  for(const s of sides)bar(0,2.07,s*.221,1.512,1.791,.133,velvet,cloth,.049)
}
function reliquary(b,silver){
  const {box,part,bar,disc,rim,pin,kit,rod}=b
  const base=silver?navy:wine,band=silver?0xe3c899:brass
  for(const [h,w,d,c] of [[.09,4.861,1.289,ash],[.294,4.684,1.248,iron],[.486,4.541,1.198,brass]]){
    box(0,h,1.056,w,.182,d,c,c===ash?stone:metal)
  }
  box(0,1.389,1.046,3.907,1.692,1.071,oak)
  for(let i=-6;i<=6;i++){
    box(i*.293,1.397,1.589,.278,1.435,.078,base,wood)
    for(const y of [.827,1.989])disc(i*.293,y,1.665,.033,.047,gold)
  }
  part(rod,0,2.151,1.045,.577,3.859,.695,base,metal,half)
  for(const y of [.638,.947,1.83,2.137])box(0,y,1.046,4.028,.092,1.228,band,metal)
  for(let j=-2;j<=2;j++){
    const x=j*.908
    part(rod,x,2.164,1.049,.607,.142,.729,band,metal,half)
    box(x,1.387,1.633,.131,1.479,.087,band,metal)
    for(let i=0;i<6;i++)disc(x,.638+.292*i,1.702,.039,.046,iron)
  }
  for(const s of sides){
    const x=2.184*s
    pin(x,1.702,.944,.089,2.368,brass)
    for(const y of [.736,1.217,2.54,2.838])pin(x,y,.944,.181,.113,band)
    b.candle(x,2.855,.944,.622)
    part(kit.vineCrest,.904*s,1.108,1.724,.347,.511,.071,gold,metal)
    if(silver)for(const d of sides){
      for(let i=0;i<9;i++){
        const k=i*.222+.11
        rim(s*k,1.626+d*k*.466,1.767,.148,i%2?.092:.136,i%2?copper:band)
      }
    }
    disc(1.522*s,1.838,1.711,.158,.153,band)
    rim(1.519*s,1.646,1.767,.189,.237,band)
    bar(s*.239,1.698,s*.511,1.936,1.744,.084,gold)
  }
  disc(0,1.721,1.733,.453,.12,band)
  disc(0,1.721,1.809,.384,.043,velvet)
  part(kit.crownMark,0,1.723,1.849,.218,.169,.033,gold,metal)
  disc(0,1.63,1.838,.064,.023,iron)
  box(0,1.558,1.839,.068,.139,.017,iron,metal)
}
function scales(b,coins){
  const {box,pin,rim,bar,disc,part,kit,candle}=b
  sideboard(b)
  if(coins){
    box(0,2.478,.72,4.377,2.537,.574,walnut)
    for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
      const x=.847*i,y=1.808+j*.754
      box(x,y,.955,.813,.681,.233,ebony)
      box(x,y,1.079,.748,.618,.052,oak)
      disc(x,y,1.153,.078,.112,brass)
    }
    for(let i=-7;i<=7;i++){
      const x=.287*i,h=.048*(2+(i+84)%5)
      for(let j=0;j<Math.round(h/.048);j++)pin(x,1.291+j*.048,1.383,.127,.044,(i%3)?gold:copper)
    }
    for(const s of sides)candle(s*1.902,3.741,.77,.638)
  }else{
    trestle(b)
    pin(0,2.497,1.037,.092,2.361,brass)
    for(let i=0;i<4;i++)pin(0,1.321+.116*i,1.037,.392-i*.071,.119,brass)
    bar(-1.493,3.323,1.493,3.753,1.078,.091,brass)
    part(kit.star,0,3.836,1.046,.149,.308,.074,gold,metal)
    for(const s of sides){
      const x=s*1.382,y=3.533+.196*s
      rim(x,y,1.092,.082,.118,brass)
      for(const a of sides)bar(x,y-.057,x+.496*a,y-1.266,1.071,.033,gold)
      part(b.rod,x,y-1.321,1.089,.54,.132,.537,copper,metal)
      for(let i=0;i<3;i++)pin(x+.272*(i-1),y-1.159,1.051,.122,.249,brass)
      for(let j=0;j<3;j++)pin(s*(.937+.451*j),1.361+.064*j,1.248,.148+.019*j,.194+j*.116,iron)
    }
  }
}
function seals(b){
  const {box,pin,part,disc,rim,bar,kit}=b
  sideboard(b,0,0,4.891,4,wine)
  trestle(b)
  box(0,3.236,.713,4.307,1.891,.319,walnut)
  for(let j=-2;j<=2;j++){
    const x=j*.81
    box(x,3.362,.948,.698,1.22,.118,parchment,cloth)
    for(let i=0;i<4;i++)box(x,3.73-.118*i,1.021,i===3?.271:.49,.027,.039,ink)
    for(const s of sides)bar(x,3.04,x+s*.102,2.69,1.078,.084,wine,cloth)
    disc(x,3.064,1.081,.189,.152,j%2?green:velvet)
    part(kit.star,x,3.048,1.166,.076,.117,.017,gold,metal)
    pin(x,1.399,1.171,.214,.197,brass)
    pin(x,1.722,1.173,.067,.52,walnut,wood)
    pin(x,1.95,1.175,.136,.22,copper)
    for(let k=0;k<4;k++)pin(x+.311,1.305+.078*k,1.256,.137,.067,j%2?velvet:gold)
  }
  box(0,4.315,.986,.134,.241,.294,brass,metal)
  rim(0,4.543,1.057,.248,.242,brass)
}

function emblems(b,standard){
  const {box,part,kit,drop,candle,pin}=b
  if(standard){
    const sash=grid(22,8,(u,v)=>[(u-.5)*2.31,.669*Math.abs(u-.5)+v*3.824,.136*sin(32*u+v)])
    part(sash,0,1.563,1.047,1,1,.74,velvet,cloth)
    box(0,5.627,1.045,3.621,.123,.137,brass,metal)
    for(const s of sides){
      box(s*1.441,5.624,.714,.148,.157,.853,iron,metal)
      box(s*1.064,3.683,1.158,.051,3.511,.031,brass,metal)
      drop(s*1.826,5.62,1.037,.142)
    }
    part(kit.moon,0,4.157,1.164,.581,.589,.129,gold,metal,.798)
    part(kit.vineCrest,0,2.862,1.214,.669,.68,.061,gold,metal)
    b.disc(0,2.234,1.139,.203,.181,brass)
    part(kit.star,0,2.234,1.231,.177,.284,.091,ivory,metal)
  }else{
    b.disc(0,3.417,.701,1.497,.392,iron)
    for(const r of [1.306,1.454])b.rim(0,3.417,.968,r,r,brass)
    part(kit.moon,0,3.423,.964,.904,.911,.153,gold,metal,.898)
    part(kit.crownMark,0,2.621,1.039,.463,.332,.094,brass,metal)
    for(let j=0;j<12;j++)drop(1.383*sin(j*PI/6),3.413+1.381*cos(j*PI/6),1.022,.072)
  }
  for(const s of sides){
    const x=s*1.807
    urn(b,x,0,1.066,.499)
    pin(x,1.191,1.071,.496,.067,brass)
    for(let i=-1;i<=1;i++)candle(x+.23*i,1.229,1.074,i?.481:.689)
  }
  box(0,.362,.997,2.276,.609,1.192,walnut)
  box(0,.728,1.033,2.339,.133,1.222,brass,metal)
  manuscript(b,0,.801,1.045,1.316)
}
// Low counters keep the three panes and the rose visible behind them.
function windowDesk(b){
  const {box,bar,pin,candle}=b
  sideboard(b,0,0,4.794,3)
  manuscript(b,0,1.271,1.052,1.38)
  for(const s of sides){
    for(let j=0;j<3;j++){
      const x=s*(1.246+j*.291)
      if(s>0)candle(x,1.279,1.167,.524+.19*j)
      else b.flask(x,1.272,1.232,.694+.144*j,j%2?green:velvet)
    }
    pin(s*2.148,1.757,.674,.068,.963,brass)
    bar(s*2.148,2.239,s*1.840,1.336,.679,.057,gold)
    b.drop(s*2.148,2.33,.677,.119)
  }
  for(const y of [1.425,1.578,1.734])box(1.951,y,.718,.711,.147,.398,y===1.578?walnut:green,cloth)
}
function votives(b){
  const {box,pin,bar,candle,part,kit}=b
  sideboard(b,0,0,4.814,3,wine)
  for(let j=0;j<3;j++){
    const y=1.38+.288*j,z=1.398-.307*j
    box(0,y,z,4.502-j*.753,.237,.301,ebony)
    box(0,y+.091,z+.153,4.518-j*.753,.049,.039,brass,metal)
    for(let i=j-5;i<=5-j;i++){
      const h=.301+.311*(1+cos(i*3.171+j*2.427))*.5
      candle(i*.404,y+.109,z,h)
    }
  }
  for(const s of sides){
    const x=1.994*s
    pin(x,2.184,.814,.087,1.813,brass)
    for(const y of [1.814,2.679,3.138])pin(x,y,.824,.158,.111,gold)
    for(let j=-1;j<=1;j++){
      const h=3.377-.242*Math.abs(j)
      bar(x,2.418,x+.271*j,h,.811,.052,brass)
      candle(x+.271*j,h,.81,.58)
    }
    part(kit.vineCrest,x,2.021,.989,.333,.48,.074,gold,metal)
  }
}
function decanters(b){
  const {part,lathe,pin,rim,flask,candle,kit}=b
  sideboard(b,0,0,4.842,4,oak)
  const form=lathe([[0,0],[.25,.03],[.32,.12],[.394,.731],[.33,.96],[.137,1.18],[.121,1.59],[.17,1.647],[0,1.66]],11)
  for(let j=-1;j<=1;j++){
    const x=j*.923,h=j?.913:1.217,c=j<0?green:j?0xab6026:wine
    part(form,x,1.267,.983,1,h,1,c,glass)
    for(const [r,y] of [[.344,.147],[.412,.682],[.152,1.369],[.177,1.61]])pin(x,1.269+h*y,.985,r,.068,brass)
    part(kit.vineCrest,x,1.461,1.379,.217,.367,.051,gold,metal)
    rim(x+.264,1.269+h*1.101,.985,.179,.252,brass)
    b.drop(x,1.28+h*1.721,.982,.149,ivory)
  }
  for(const s of sides){
    for(let i=0;i<2;i++)flask(s*(1.537+.297*i),1.263,1.237,.67+i*.213,i?wine:green)
    candle(s*2.101,1.276,1.112,1.043)
  }
}
function flowers(b){
  sideboard(b,0,0,4.683,3,wine)
  for(let i=-1;i<=1;i++){
    const x=i*1.539,r=i?.326:.49
    urn(b,x,1.264,1.052,r,i?copper:brass)
    roses(b,x,1.266+r*2.149,1.076,r*2.933,i?0xe66741:velvet)
  }
  for(const x of [-.931,.936])b.candle(x,1.278,1.476,.621)
}
function maritime(b){
  const {box,bar,disc,pin,candle}=b
  sideboard(b,0,0,4.751,3,wine)
  // Leaded sea glass, the moon and its broken reflection fill three panes.
  for(let i=-1;i<=1;i++){
    const x=i*1.54,w=i?1.19:1.556
    box(x,2.949,.448,w,2.896,.194,ebony)
    box(x,2.949,.549,w,2.671,.053,navy,glass)
    for(let j=0;j<11;j++){
      const u=x+.119*sin(i*2+j*1.881),y=1.703+.107*j
      box(u,y,.587,w*.796,.151,.039,j%2?teal:0x1f6267,glass)
      box(u+.101*cos(j*2),y+.038,.619,j%2?.429:.639,.019,.016,i?0x46b7c1:0x89f5da,light)
    }
    if(i===0){
      disc(0,3.721,.615,.389,.042,0xe4ffd8,light)
      b.rim(0,3.719,.628,.448,.451,brass)
    }
    for(const s of sides){
      pin(x+s*w*.46,2.94,.648,.032,2.713,iron)
      bar(x+s*w*.474,2.798,x+s*w*.059,2.997,.638,.032,brass)
    }
  }
  for(const s of sides)for(let i=0;i<4;i++)candle((1.948-i*.294)*s,1.278,1.381,.842-.154*i)
  urn(b,0,1.271,1.167,.31,brass)
  roses(b,0,1.923,1.184,.619,velvet)
}
// Mobile fire stands leave the floor and the long window behind them
// visible. A forge needs tongs, the chapel a crown of wax tapers, and
// the blood fountain collects offerings in two smaller cups.
function flambeau(b,kind){
  const {part,pin,box,bar,disc,rim,drop,kit,tongue,lathe,candle}=b
  const smith=kind==='smith',wax=kind==='wax',z=1.065
  const base=lathe([[.769,0],[.754,.18],[.58,.22],[.46,.371],[.389,.991],[.52,1.068],[.52,1.264],[.222,1.32],[.275,1.73],[0,1.73]],10)
  part(base,0,0,z,1,1,1,smith?iron:ash,smith?metal:stone)
  for(const [y,r] of [[.06,.777],[.282,.578],[1.066,.53],[1.273,.532],[1.602,.314]])
    pin(0,y,z,r,.083,brass)
  for(let j=-2;j<=2;j++){
    const a=.602*j
    part(b.egg,.456*sin(a),.683,z+.462*cos(a),.087,.301,.056,j?brass:velvet,metal,0,0,a)
  }
  part(kit.basin,0,1.586,z,.878,.851,.632,smith?copper:brass,metal)
  for(const s of sides){
    rim(s*.848,2.168,z,.221,.184,gold)
    pin(s*1.743,.234,z,.441,.465,ebony,wood)
    for(const h of [.071,.424])pin(s*1.743,h,z,.46,.074,brass)
    if(smith){
      const x=s*1.743
      pin(x,1.179,z,.096,1.467,iron)
      box(x,1.939,z,.779,.081,.233,brass,metal)
      for(const i of sides){
        const u=x+i*.227
        rim(u,1.864,z+.077,.082,.153,brass)
        for(const sign of sides)bar(u-.071*sign,1.739,u+.086*sign,.853,z+.06,.044,iron)
        disc(u,1.203,z+.101,.057,.091,brass)
      }
      box(x,.589,z,.639,.169,.547,brass,metal)
      for(let j=0;j<4;j++)box(x,.706+j*.035,z,.52,.032,.419,j%2?gold:copper,metal,.022*j)
    }else if(wax){
      const x=s*1.743
      pin(x,1.168,z,.114,1.467,copper)
      for(let j=-1;j<=1;j++){
        const u=x+j*.299,y=2.004-.303*Math.abs(j)
        bar(x,1.096,u,y,z,.066,brass)
        candle(u,y,z,.669)
      }
      box(x,.531,z+.197,.084,.193,.139,brass,metal)
      part(kit.crownMark,x,.548,z+.248,.343,.256,.058,gold,metal)
    }else{
      const x=s*1.743
      pin(x,.819,z,.093,.821,brass)
      part(kit.basin,x,1.181,z,.499,.568,.468,copper,metal)
      pin(x,1.637,z,.438,.047,velvet,glass)
      for(const i of sides)candle(x+i*.313,.446,z+.218,.602)
    }
  }
  if(wax){
    pin(0,2.248,z,.668,.061,brass)
    for(let j=-4;j<=4;j++)candle(j*.152,2.271,z+.133*cos(j*3.74),.783+.783*cos(.372*j))
    for(const s of sides){
      box(s*1.743,1.779,z-.157,.121,.103,.496,brass,metal)
      bar(s*1.743,1.752,s*1.743,4.068,z-.327,.064,gold)
      bar(s*1.743,4.068,s*.738,4.829,z-.327,.082,brass)
      drop(s*1.743,4.069,z-.321,.122)
    }
    box(0,4.822,z-.319,1.517,.091,.104,brass,metal)
    b.disc(0,4.793,z-.211,.342,.109,velvet)
    part(kit.moon,0,4.76,z-.141,.257,.276,.053,gold,metal,.89)
  }else{
    for(let j=-4;j<=4;j++){
      const h=1.048+.453*cos(j*1.642)
      part(tongue,.174*j,2.268,z,.189,h,.183,0xe35718,fire,.073*j)
      part(tongue,.163*j,2.241,z+.183,.127,h*.714,.124,0xff9411,fire,-.08*j)
      drop(.178*j,2.081,z+.553-.027*j*j,.057)
    }
  }
}
function altar(b,royal){
  const {box,pin,part,kit,tongue,bar,disc}=b
  if(royal){
    for(let i=-3;i<=3;i++)for(let j=0;j<7;j++){
      if(Math.abs(i)<2&&j<5)continue
      box(i*.654,.312+j*.592,.823,.64,.579,.813,(i+j)%2?ash:0x886659,stone)
    }
    box(0,1.491,.594,2.089,3.001,.217,coal,stone)
    for(const s of sides){
      for(const x of [1.321,1.953])pin(s*x,1.829,1.298,.178,3.619,0xccc1ae,stone)
      for(const y of [.237,.568,3.196,3.571])box(s*1.614,y,1.187,1.259,.138,.61,brass,metal)
      for(let i=0;i<=2;i++)b.candle(s*(1.39+.317*i),4.256,1.126,.413+.127*i)
    }
    for(const s of sides){
      for(const x of [1.311,1.711])box(s*x,1.403,1.502,.142,.188,.267,brass,metal)
      part(kit.vineCrest,1.466*s,1.138,1.513,.312,.529,.044,gold,metal)
      for(let j=0;j<5;j++){
        const a=(j+.25)*.3
        box(.96*s*cos(a),2.557+.626*sin(a),1.316,.32,.216,.319,ash,stone,-s*(1.571-a))
        disc(.958*s*cos(a),2.557+.628*sin(a),1.491,.053,.044,gold)
      }
      for(let i=0;i<2;i++){
        const x=s*(1.392+.407*i)
        bar(x,1.102,x-s*.173,2.948,1.611,.056,brass)
        pin(x-s*.161,2.943,1.616,.063,.392,iron)
      }
    }
    box(0,3.579,1.295,2.051,.729,.143,wine,cloth)
    box(0,4.128,1.047,4.913,.237,1.288,ebony)
    box(0,4.206,1.692,4.934,.073,.061,brass,metal)
    part(kit.crownMark,0,3.549,1.424,.939,.563,.152,gold,metal)
    for(let j=-4;j<=4;j++){
      const x=j*.183,h=1.383+.664*cos(j*4.433)
      part(tongue,x,.399,.992,.201,h,.241,0xef390d,fire,-.041*j)
      part(tongue,x,.381,1.246,.149,h*.578,.162,0xff7d1a,fire,.039*j)
      disc(x,.386,1.371,.119,.36,coal,wood)
      disc(x,.387,1.549,.082,.041,j%2?0xbb390d:0xe97315,light)
      bar(x-.234,.593,x+.214,.244,1.42,.169,walnut,wood,.183)
      pin(x,.589,1.627,.029,1.108,iron)
    }
    box(0,.798,1.623,2.357,.077,.066,iron,metal)
    box(0,.153,1.117,4.81,.304,1.369,ash,stone)
  }else{
    sideboard(b,0,0,4.749,3,wine)
    pin(0,1.733,1.047,.513,.927,ash,stone)
    pin(0,1.749,1.053,.547,.129,brass)
    part(kit.basin,0,2.203,1.034,.679,.831,.592,brass,metal)
    for(let j=-3;j<=3;j++){
      const h=.838+.354*cos(j*2.184)
      part(tongue,.151*j,2.864,1.063,.161,h,.188,0xff6113,fire,.115*j)
      part(tongue,.146*j,2.894,1.268,.121,h*.618,.132,0xff8b13,fire,-.079*j)
    }
    for(const s of sides){
      const x=1.562*s
      pin(x,1.745,1.098,.08,.951,brass)
      pin(x,1.323,1.097,.344,.123,copper)
      for(let i=-2;i<=2;i++){
        const y=2.744-.282*Math.abs(i)
        bar(x,1.811,x+.241*i,y,1.103,.067,brass)
        b.candle(x+.241*i,y,1.098,.623)
      }
      disc(x,.646,1.692,.334,.101,velvet)
      part(kit.star,x,.646,1.758,.197,.292,.039,gold,metal)
    }
  }
}
function linens(b,kind){
  const {box,part,kit,bar,rim,pin,disc}=b
  trestle(b,4.561)
  box(0,4.094,.992,4.399,.094,.111,brass,metal)
  const fabric=grid(18,9,(u,v)=>[(u-.5)*(.991-v*.244),v+.044*cos(u*12)*(1-v),.105*sin(24*u+.731*v)])
  const roll=kind==='bolts',robe=kind==='vestments'
  if(roll){
    for(let j=-4;j<=4;j++){
      const x=.467*j,h=2.987+.437*cos(j*4.61)
      pin(x,h/2+.349,.967,.224,h,stock[(j+4)%7],cloth)
      pin(x,h+.393,.964,.061,.124,oak,wood)
      for(const y of [.568,h-.183])pin(x,y,.97,.233,.081,brass)
    }
    for(let i=0;i<3;i++){
      pin(0,.184+.373*i,1.528,.186,3.91,i%2?ivory:wine,cloth,half)
      for(const s of sides)pin(s*1.59,.184+.374*i,1.521,.191,.141,hemp,cloth,half)
    }
    return
  }
  for(let j=-1;j<=1;j++){
    const u=j*1.371,y=robe?1.067:1.551,c=robe?j?wine:velvet:j?ivory:teal
    rim(u,4.037,.999,.083,.143,brass)
    for(const s of sides)bar(u,3.947,u+s*.519,3.638,.988,.063,oak,wood)
    part(fabric,u,y,.983,1.259,3.696-y,1.41,c,cloth)
    if(robe){
      part(kit.ogive,u,3.211,1.124,.338,.726,.091,c,cloth)
      part(kit.ogive,u,3.257,1.219,.225,.561,.043,ebony,cloth)
      for(const s of sides){
        bar(u+.348*s,3.628,u+.511*s,2.391,1.039,.19,c,cloth,.297)
        bar(u+.068*s,3.303,u+.154*s,1.105,1.179,.037,brass)
      }
      part(kit.star,u,2.897,1.193,.161,.256,.054,gold,metal)
      disc(u,2.664,1.186,.079,.049,brass)
    }
    for(const a of [.12,.193])box(u,y+a,1.149,1.146,.04,.048,robe?brass:green,robe?metal:cloth)
    for(let i=0;i<4;i++)box(u,.139+i*.198,1.07,1.249-.043*i,.185,.904,i===2?hemp:c,cloth)
  }
  box(0,.062,1.06,4.266,.114,1.211,walnut)
}
function cot(b){
  const {box,part,sphere,pin,kit}=b
  for(const s of sides){
    for(const z of [.514,1.648]){
      pin(s*2.241,.723,z,.087,1.419,walnut,wood)
      pin(s*2.245,1.447,z,.112,.107,brass)
      b.drop(s*2.247,1.611,z,.097)
    }
    box(s*2.241,1.061,1.072,.157,.549,1.136,walnut)
    box(s*1.552,4.369,.686,.986,.099,.136,brass,metal)
    box(s*1.552,4.366,.509,.135,.141,.437,iron,metal)
    part(kit.pennon,s*1.552,1.913,.715,.339,2.447,.362,velvet,cloth)
    b.disc(s*1.552,3.204,.703,.199,.129,wine)
    part(kit.star,s*1.552,3.204,.768,.137,.229,.059,brass,metal)
  }
  box(0,.551,1.093,4.597,.381,1.301,walnut)
  box(0,.827,1.076,4.302,.284,1.261,ivory,cloth)
  box(.382,.971,1.073,3.373,.179,1.332,wine,cloth)
  sphere(-1.686,1.112,1.083,.581,.237,.609,ivory,cloth,-.169)
  for(const x of [-1.249,-1.129,1.842])box(x,.88,1.107,.047,.384,1.291,brass,cloth)
  for(const y of [.591,.314])box(0,y,1.721,4.399,.049,.043,brass,metal)
}
export const stores={
  books:b=>bureau(b,'books'),score:b=>bureau(b,'score'),ledger:b=>bureau(b,'ledger'),
  chart:b=>bureau(b,'chart'),register:b=>bureau(b,'register'),bottles:b=>bins(b,true),racks:b=>bins(b,false),
  casket:b=>reliquary(b,false),strongbox:b=>reliquary(b,true),windowDesk,votives,decanters,oval,bank:b=>scales(b,true),scales:b=>scales(b,false),seals,safe:b=>inventory(b,true),
  vault:b=>inventory(b,false),crest:b=>emblems(b,false),standard:b=>emblems(b,true),flowers,maritime,
  taperTree:b=>flambeau(b,'wax'),goldFire:b=>flambeau(b,'smith'),libation:b=>flambeau(b,'wine'),
  altar:b=>altar(b,false),royalFire:b=>altar(b,true),cot,bolts:b=>linens(b,'bolts'),
  vestments:b=>linens(b,'vestments'),towels:b=>linens(b,'towels')
}
