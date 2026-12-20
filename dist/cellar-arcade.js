import {PI,tau,sin,cos,grid} from './geometry.js'
import {wood,metal,cloth,stone,glass,light,fire,jewel,carving,brocade,oak,walnut,ebony,iron,gold,brass,copper,ivory,velvet,wine,green,ash,coal,sides,half} from './cellar-workshop.js'

// The flanking bays and the centre share the 7.6 m spacing of the vault.
// Curves are cut twice, with a return on the inner edge of each stone course.
function moulding({part},x,y,z,r,rise,width,depth,c,f,blocks=1){
  for(const s of sides)for(let j=0;j<blocks;j++){
    const n=blocks===1?12:2
    const profile=(u,v,t)=>{
      const a=(j+(blocks===1?u:.018+.964*u))/blocks
      const k=1.28+v*width/r
      return [x+s*(k*cos(a*Math.acos(.28/k))-.28)*r,
        y+(rise+v*width)*sin(a*1.352)/sin(1.352),z-t*depth]
    }
    const tint=j%2?c:c-0x090705
    part(grid(n,1,(u,v)=>profile(u,v,0),false,s>0),0,0,0,1,1,1,tint,f)
    if(depth)part(grid(n,1,(u,t)=>profile(u,0,t),false,s<0),0,0,0,1,1,1,c,f)
  }
}
function profile({part,kit},x,y,z,r,c){
  part(kit.moon,x,y,z,r,r,.113,c,metal,.91)
  part(kit.star,x+.21*r,y+.08*r,z+.02,.21*r,.33*r,.061,ivory,metal)
}
// Raised gilt leaves on the capitals. Only the exposed ridges need cutting.
const leaf=grid(2,3,(u,v)=>[(u-.5)*(.11+sin(PI*v)),v,.418*sin(u*PI)*sin(v*PI)])
function capital(b,x,y,z,s){
  const {pin,part,kit}=b
  for(const [a,r,h,c] of [[-.49,.258,.088,brass],[-.38,.29,.047,gold],[-.233,.314,.31,brass],[-.062,.421,.108,gold],[.059,.476,.135,ash]]){
    pin(x,y+a,z,r,h,c,c===ash?stone:metal)
  }
  for(let i=-2;i<=2;i++){
    const r=i*.672
    part(leaf,x+.296*sin(r),y-.391,z+.297*cos(r),.182,.299,.055,i%2?gold:ivory,metal,-.35*s,0,r)
  }
}

function arcade(b){
  const {box,pin,part,kit,drop,bar}=b
  // Dark joints are recessed behind the facing stones.
  for(let j=0;j<11;j++){
    const n=j%2?6:7
    for(let k=0;k<n;k++){
      const i=j%2?(k+.5)/6:Math.max(.044,Math.min(.956,k/6))
      const c=[0x736260,0x796b61,0x685858,0x695959,0x827166][(k*3+j*2)%5]
      const width=j%2||k!==0&&k!==6?1.242:.622
      part(b.tile,(i-.5)*7.52,.698+j*.722,.379,width,.689,1,c,stone)
    }
  }
  for(const s of sides){
    const x=3.39*s
    box(s*3.671,2.184,.492,.246,4.378,.307,0x5d5049,stone)
    pin(s*3.71,2.135,.676,.078,4.222,iron)
    for(const y of [.294,.566,3.884,4.17])pin(s*3.695,y,.644,.09,.092,brass)
    for(let k=0;k<9;k++){
      const t=(k+.5)/9,a=t*1.35
      const u=s*(3.99*cos(a)-.926),v=4.375+3.454*sin(a)
      part(leaf,u,v,.713,.112,.206,.052,k%2?gold:brass,metal,s*a)
    }
    box(x,2.31,.55,.48,4.59,.488,0x72605c,stone)
    for(const i of [-1,0,1]){
      const u=x+.187*i
      pin(u,2.189,.676-(i?.052:0),i?.114:.15,4.138,i?0x73625e:0x493738,stone)
      for(const y of [.589,3.815])pin(u,y,.657,i?.139:.169,.097,brass)
    }
    for(const [y,a,d,c] of [[.16,.67,.32,0x4e3731],[.355,.595,.104,brass],[.502,.51,.189,ash],[1.411,.51,.072,brass]]){
      box(x,y,.525,a,d,.517,c,c===brass?metal:stone)
    }
    capital(b,x,4.332,.563,s)
    for(const v of sides){
      bar(x+v*.091,.574,x+v*.094,3.799,.802,.031,brass)
      bar(x+v*.189,3.798,x+v*.093,3.501,.802,.033,gold)
      bar(x+v*.216,.668,x+v*.129,.988,.814,.034,gold)
    }
    for(const k of [.581,1.415,3.705])drop(x,k,.839,.07,brass)
    for(const u of [.47,.764,1.057]){
      bar(x-s*u,8.136,x,4.553,.472,.112,0x716665,stone,.129)
      bar(x-s*u,8.12,x,4.553,.539,.022,brass)
    }
    for(let j=0;j<4;j++)drop(s*(3.17-j*.116),5.927+j*.433,.551,.072)
  }
  moulding(b,0,4.347,.623,2.974,3.374,.542,.256,0xb79770,carving,9)
  moulding(b,0,4.347,.697,3.133,3.546,.097,.078,0xc5a47a,metal)
  moulding(b,0,4.347,.681,3.401,3.801,.055,.046,brass,metal)
  moulding(b,0,4.347,.726,2.936,3.335,.059,.114,gold,metal)
  part(kit.crownMark,0,7.812,.819,.283,.266,.142,gold,metal)
  drop(0,7.748,.89,.128,velvet)
  for(const y of [.129,.412])box(0,y,.506,6.59,.097,.205,0x523834)
  box(0,.343,.596,6.716,.047,.073,brass,metal)
}
// The plaster webs turn up into the actual ceiling. All profiles start at
// the capital so the gilt ribs and their stone carriers meet in 3D.
function vault(b,c){
  const {part,box,kit,bar,drop}=b
  for(const s of sides){
    const web=(u,v)=>{
      const a=u*1.35,k=v*v
      return [s*(3.288-3.288*(1-cos(a))/.781),4.367+3.732*sin(a)/.976+k*(.33+.67*(1-u)),.644+.697*v+.193*sin(a)]
    }
    part(grid(14,4,web),0,0,0,1,1,1,0x574849,stone)
    // A narrow panel of dyed plaster in each spandrel.
    part(grid(12,1,(u,v)=>{
      const x=s*(3.655-3.648*u)
      const y=4.39+3.903*Math.sqrt(Math.max(0,1-((Math.abs(x)+1.012)/4.667)**2))
      return [x,y+v*(8.779-y),.693]
    }),0,0,0,1,1,1,c,cloth)
    // Fan ribs run from each capital to the first course of the web.
    const fan=(u,v,lift=0)=>[
      s*(3.795-u*(1.93+1.865*v)),8.33+v*(4.65-.522*u)+lift,
      1.416+.598*u*(1-v)+2.071*sin(v*1.32)]
    for(const k of [.02,.463,.923]){
      const point=(u,v)=>{
        const [x,y,z]=fan(k+.071*v,0,-.119)
        const rise=sin(u*1.23)/sin(1.23),out=(1-cos(u*1.23))/(1-cos(1.23))
        return [s*3.52*(1-out)+x*out,4.352+(y-4.352)*rise,.712+(z-.712)*out]
      }
      part(grid(10,1,point),0,0,0,1,1,1,0x968777,stone)
      part(grid(10,1,(u,v)=>{
        const [x,y,z]=point(u,.268+.296*v)
        return [x,y-.022*u,z+.018*(1-u)]
      }),0,0,0,1,1,1,gold,metal)
      part(grid(1,8,(u,v)=>fan(k+.071*u,v,-.119)),0,0,0,1,1,1,0x968777,stone)
      part(grid(1,8,(u,v)=>fan(k+.019+.021*u,v,-.141)),0,0,0,1,1,1,gold,metal)
    }
    const branch=(u,v)=>{
      const a=u*1.36
      return [s*(3.457-3.448*(1-cos(a))/.791+.114*v),
        4.36+4.062*sin(a)/.978, .713+.737*u]
    }
    part(grid(14,1,branch),0,0,0,1,1,1,brass,metal)
    for(const [x,y,k] of [[2.946,7.131,.19],[2.431,7.798,.22],[1.832,8.306,.179]]){
      part(leaf,s*x,y,.756,k,k*1.62,.04,gold,metal,.63*s)
      drop(s*(x+.133),y-.259,.768,.069,brass)
    }
    bar(3.709*s,4.328,3.709*s,8.819,.791,.046,brass)
    // Moulded impost and golden foliage fill the spandrel above the web.
    part(kit.vineCrest,s*3.158,7.554,.813,.379,.611,.052,brass,metal,.118*s)
    for(let j=0;j<6;j++){
      const x=s*(3.624-j*.224)
      drop(x,8.484-.092*cos(1.713*j),.847,.053)
    }
    part(grid(3,8,fan),0,0,0,1,1,1,c,cloth)
    // Fold the stained plaster back against the archivolt above the tracery.
    part(grid(4,2,(u,v)=>{
      const [x,y,z]=fan(u,0)
      return [x,y-.289*(1-v),.675+v*(z-.675)]
    }),0,0,0,1,1,1,c,cloth)
    // The central web curves down to the rosette above the lamp.
    part(grid(3,8,(u,v)=>{
      const [x,y,z]=fan(1,v)
      return [u*x,y+.157*(1-u*u),z-.453*(1-u)*(1-v)]
    }),0,0,0,1,1,1,0x807477,stone)
    for(const q of [.22,.756]){
      const [x,y,z]=fan(q,.101,-.091)
      part(kit.vineCrest,x,y,z,.196,.362,.087,gold,metal,.222*s)
      drop(x,y-.173,z+.094,.064,brass)
    }
  }
  box(0,8.429,1.114,7.579,.163,.948,0x574849,stone)
  box(0,8.389,1.586,7.575,.044,.057,brass,metal)
  part(kit.crownMark,0,8.416,1.647,.279,.273,.113,gold,metal)
  drop(0,8.368,1.723,.108,velvet)
}
function panelling(b){
  const {box,part,kit,drop}=b
  for(const s of sides)for(let i=0;i<3;i++){
    const x=s*(.495+i*.979)
    box(x,2.107,.393,.938,3.73,.072,i%2?walnut:0x4f2220)
    for(const u of [-.42,.42])box(x+u,2.182,.449,.053,3.632,.083,oak)
    for(const y of [.577,3.797])box(x,y,.449,.85,.066,.086,brass,metal)
    drop(x,3.482,.494,.091,brass)
  }
  for(const [y,h,d,c] of [[3.947,.18,.094,walnut],[4.096,.071,.125,brass],[4.213,.167,.114,ebony]])box(0,y,.464,6.197,h,d,c,c===brass?metal:wood)
  for(const s of sides)part(kit.vineCrest,s*2.35,4.16,.517,.467,.473,.069,brass,metal)
}
function tapestry(b){
  const {part,kit,box,sphere,bar,drop}=b
  part(kit.ogive,0,.264,.451,2.788,7.096,.056,wine,brocade)
  part(kit.giltRib,0,.264,.48,2.732,7.049,.039,brass,metal)
  part(kit.giltRib,0,.264,.487,2.627,6.901,.036,gold,metal)
  profile(b,0,5.877,.543,.712,gold)
  for(let j=0;j<4;j++)for(let i=0;i<4-j;i++)sphere((i-(3-j)*.5)*.203,4.806-j*.204,.555,.112,.119,.091,j%2?gold:brass,metal)
  for(const s of sides){
    part(kit.scrollFillet,s*.214,4.915,.511,.834,.616,.076,brass,metal,0,0,s<0?PI:0)
    part(kit.vineCrest,s*1.056,4.529,.54,.409,.462,.081,gold,metal,.362*s)
    bar(s*1.548,1.82,s*1.548,5.238,.499,.071,brass)
    drop(s*1.548,5.312,.544,.097,gold)
    for(let j=0;j<7;j++)box(s*(2.347-.122*j),4.202+j*.201,.487,.067,.064,.024,brass,metal,PI/4)
  }
}
function lancets(b){
  const {part,kit,box}=b
  for(const s of sides){
    const x=s*1.447
    part(kit.slit,x,2.38,.46,.944,3.881,.036,0x245069,glass)
    part(kit.tracery,x,2.393,.533,.945,3.881,.064,0x928275,stone)
    part(kit.giltRib,x,2.377,.564,1.042,3.982,.065,brass,metal)
    for(let j=-1;j<=1;j++)box(x+.43*j,4.261,.477,.047,2.168-.764*Math.abs(j),.024,0x609793,light)
  }
}
// A tall single light flanks the offering table. The narrow mullions
// leave the coloured glass visible above the flowers and the candelabra.
function choir(b){
  const {part,kit,box,pin,rim,drop}=b
  part(kit.ogive,0,1.124,.449,1.482,5.943,.056,0x193841,stone)
  for(const s of sides){
    part(kit.slit,s*.515,1.517,.486,.511,4.541,.052,0x329daa,jewel)
    part(kit.giltRib,s*.515,1.516,.544,.51,4.593,.057,ash,stone)
    for(const y of [3.441,4.304,5.213])box(s*.514,y,.546,.998,.042,.063,iron,metal)
    pin(s*1.235,3.118,.541,.096,3.983,0xa69b84,stone)
    for(const y of [1.287,4.844,5.134])pin(s*1.235,y,.556,.144,.11,brass)
    part(kit.vineCrest,s*1.71,4.783,.624,.319,.617,.067,gold,metal,.274*s)
    for(const y of [3.938,5.411])drop(s*1.706,y,.644,.082)
  }
  part(kit.giltRib,0,1.124,.586,1.487,5.945,.063,brass,metal)
  part(kit.giltRib,0,1.207,.573,1.373,5.64,.053,ash,stone)
  for(let j=0;j<3;j++){
    const a=j*PI*2/3,x=.221*sin(a),y=6.027+.244*cos(a)
    b.disc(x,y,.527,.228,.042,0x4493a6,jewel)
    rim(x,y,.59,.231,.228,brass)
  }
  part(kit.star,0,6.046,.642,.121,.185,.054,gold,metal)
}
function roseWindow(b,winter){
  const {part,kit,bar,box,disc,rim,drop}=b
  const ink=0x30292f,hue=winter?0x4f98b2:0x277e86,petal=winter?0x9bcde1:0xb44f41
  part(kit.ogive,0,.752,.441,2.596,6.602,.049,ink,stone)
  for(let i=-1;i<=1;i++){
    const x=1.541*i,r=i?.625:.813,h=i?4.094:4.573
    const pane=(u,v)=>{
      const k=u*2-1
      return [x+k*r,1.019+v*(h-1.348*(1-Math.sqrt(1-k*k))),.467]
    }
    part(grid(12,1,pane),0,0,0,1,1,1,i?hue:winter?0x4982ae:0x387688,jewel)
    part(kit.giltRib,x,1.022,.512,r,h,.035,brass,metal)
    for(const s of sides){
      bar(x+s*r,.978,x+s*r,4.192,.479,.097,ash,stone,.081)
      bar(x+s*r*.36,1.076,x+s*r*.36,4.126,.496,.049,iron)
      const u=x+s*r*.32,y=4.137+.109*(1-Math.abs(i))
      rim(u,y,.511,r*.287,.412,brass,.314)
      part(kit.star,u,y+.023,.517,.114,.19,.054,petal,jewel)
      for(let k=0;k<4;k++)drop(x+s*r*.677,1.751+.499*k,.501,.049,gold)
    }
    for(const y of [1.401,2.615,3.652])box(x,y,.501,2*r,.044,.043,iron,metal)
    drop(x,4.632+(i?0:.32),.521,.142,petal)
  }
  for(const s of sides){
    const x=2.346*s
    b.pin(x,2.691,.533,.089,3.479,ash,stone)
    for(const y of [1.057,4.18,4.369])b.pin(x,y,.544,.137,.096,brass)
    part(kit.vineCrest,1.272*s,5.219,.527,.402,.754,.043,brass,metal,.494*s)
  }
  disc(0,6.025,.487,.954,.075,ink,stone)
  for(const r of [.879,.784,.316])rim(0,6.025,.559,r,r,brass,.331)
  for(let i=0;i<10;i++){
    const a=i*PI*.2
    part(b.egg,.547*sin(a),6.025+.547*cos(a),.541,.156,.239,.027,i%2?hue:petal,jewel,-a)
  }
  disc(0,6.025,.557,.291,.026,0xfadd9c,light)
  part(kit.star,0,6.025,.603,.173,.243,.026,brass,metal)
  for(const y of [.814,.926])box(0,y,.537,4.949,.103,.288,y<.9?ash:brass,y<.9?stone:metal)
}
// Keep the shaft visible through a pegged king-post truss. The short rail
// behind the cupboards ties it to the ironwork of the existing catwalk.
function railFrame(b){
  const {box,pin,bar,drop,disc}=b
  for(const s of sides){
    const x=2.658*s
    box(x,2.971,.724,.242,5.931,.319,walnut)
    box(x,2.974,.903,.056,5.69,.04,brass,metal)
    for(const y of [.261,1.82,4.642,5.54]){
      box(x,y,.724,.327,.157,.412,brass,metal)
      disc(x,y,.963,.051,.068,gold)
    }
    bar(1.375*s,5.621,x,4.528,.741,.185,oak,wood,.224)
    bar(1.375*s,5.621,x,4.528,.871,.041,gold)
    box(x,5.693,1.061,.131,.116,.583,brass,metal)
    pin(x,5.981,.723,.136,.272,brass)
    drop(x,6.215,.723,.191)
    bar(0,6.592,x,5.733,.714,.194,walnut,wood,.272)
    bar(0,6.678,x,5.818,.856,.055,gold)
    bar(.188*s,5.796,1.145*s,6.151,.751,.098,brass)
    box(x*.63,.821,.165,.131,1.54,.157,oak)
    for(const u of [.616,1.483,2.284])disc(s*u,5.619,.939,.057,.062,brass)
  }
  for(const y of [.317,1.429])box(0,y,.165,5.31,.13,.219,walnut)
  box(0,5.643,.717,5.674,.288,.418,oak)
  box(0,5.693,.948,5.671,.049,.029,brass,metal)
  box(0,6.121,.711,.198,1.317,.289,oak)
  disc(0,6.049,.897,.476,.139,brass)
  disc(0,6.049,.976,.411,.046,wine,cloth)
  profile(b,0,6.049,1.026,.283,gold)
  drop(0,6.87,.714,.147,gold)
}
// The hanging span has no end walls. The two winches, lamp guards and
// slings hang from the existing lintel, above the stores on the side rails.
function gantry(b){
  const {box,bar,bend,pin,rim,disc,part,kit,drop}=b
  const cord=0xd4a461
  box(0,6.47,.291,7.536,.429,.155,walnut)
  for(const s of sides){
    box(0,6.47+s*.188,.386,7.52,.061,.083,brass,metal)
    const x=3.649*s,w=2.356*s
    box(x,3.62,.185,.254,5.826,.132,oak)
    for(const y of [1.24,2.144,4.72,5.053,6.29,6.56]){
      box(x,y,.234,.294,.118,.136,iron,metal)
      disc(x,y,.314,.043,.061,gold)
    }
    bar(x,4.942,s*2.281,6.292,.194,.22,walnut,wood,.171)
    bar(x,4.942,s*2.281,6.292,.29,.046,brass)
    for(let j=0;j<6;j++){
      const u=s*(1.207+.409*j)
      part(kit.moonLeaf,u,6.465,.426,.124,.132,.063,gold,metal,s*.61)
      drop(u,6.365,.41,.03)
    }
    disc(w,6.051,.207,.477,.336,walnut,wood)
    rim(w,6.051,.401,.411,.411,brass,.612)
    for(let j=0;j<4;j++)box(w,6.051,.413,.786,.056,.068,copper,metal,j*PI/4)
    disc(w,6.051,.46,.124,.166,gold)
    for(const t of sides){
      pin(w+t*.137,5.42,.353,.033,.725,brass)
      pin(w+t*.174,4.701,.445,.016,.442,iron)
    }
    pin(w,4.698,.303,.153,.364,0xffcd79,light)
    for(const y of [4.502,4.784,4.917])pin(w,y,.286,y===4.917?.273:.247,.04,brass)
    drop(w,4.393,.303,.091)
    // A rigging block with twin bights of hemp and a belt on the post.
    const u=s*3.219
    disc(u,5.789,.322,.232,.355,ebony,wood)
    rim(u,5.789,.487,.191,.191,brass,.374)
    disc(u,5.789,.519,.078,.094,gold)
    for(const k of [0,1]){
      const r=.206-.044*k,h=2.684+k*.332,z=.447-.131*k
      bend([[u-s*r,5.788,z],[u-s*r,3.508,z],[u-s*r*.76,h+.166,z],
        [u,h,z],[u+s*r*.76,h+.166,z],[u+s*r,3.58,z],[u+s*r,5.789,z]],.041,cord,cloth,18)
    }
    box(u,3.914,.387,.545,.212,.231,walnut)
    for(const t of sides)box(u,3.915+t*.069,.511,.528,.047,.065,brass,metal)
    disc(u,3.911,.549,.062,.077,gold)
    bend([[u,5.783,.438],[x,5.218,.293],[x,4.053,.214]],.041,cord,cloth)
    bend([[s*1.043,6.406,.489],[s*1.31,5.616,.522],[s*2.046,5.328,.427],[w,6.062,.315]],.037,cord,cloth,14)
    part(kit.vineCrest,s*.882,5.432,.582,.139,.586,.121,gold,metal)
  }
}
// Cast shades, cage, chain, chimney and the lower brass bead.
function lamp(b){
  const {pin,part,lathe,disc,bar,sphere}=b
  const shade=lathe([[.596,.012],[.609,.098],[.468,.182],[.337,.313],[.233,.444],[.127,.463]],14)
  part(shade,0,0,0,1,1,1,copper,metal)
  pin(0,.009,0,.609,.041,gold)
  pin(0,-.026,0,.551,.041,0xffb74e,light)
  sphere(0,-.139,0,.186,.249,.186,0xffcd77,fire)
  pin(0,-.379,0,.107,.067,brass)
  for(const s of sides)bar(s*.289,0,s*.101,-.392,0,.025,brass)
  pin(0,.601,0,.099,.364,ebony)
  for(const y of [.482,.687,.797])pin(0,y,0,.153,.061,brass)
  suspension(b)
  pin(0,.182,0,.484,.022,brass)
  for(let j=0;j<8;j++){
    const a=j*PI/4
    part(leaf,.416*sin(a),.124,.416*cos(a),.066,.238,.057,gold,metal,0,-.627,a)
  }
}
function suspension({pin,drop}){
  pin(0,1.699,0,.024,1.89,iron)
  for(let i=0;i<8;i++)drop(0,.93+.212*i,0,.052,brass)
  pin(0,2.604,0,.132,.105,brass)
}
function votive(b){
  const {part,pin,drop,lathe,bar}=b
  const bowl=lathe([[.026,-.39],[.243,-.278],[.371,-.061],[.398,.053],[.432,.118],[.354,.175],[.064,.19]],10)
  part(bowl,0,0,0,1,1,1,0xffb257,light)
  for(const y of [-.257,.082,.175])pin(0,y,0,y>0?.436:.291,.061,brass)
  for(let j=0;j<8;j++){
    const x=sin(j*PI/4),z=cos(j*PI/4)
    drop(.432*x,.194,.432*z,.083,gold)
    part(leaf,.427*x,.139,.427*z,.108,.219,.042,brass,metal,0,0,j*PI/4)
    part(leaf,.259*x,-.297,.259*z,.074,.411,.108,gold,metal,0,.231,j*PI/4)
  }
  drop(0,-.418,0,.152,brass)
  for(const s of sides)bar(s*.374,.188,0,.783,0,.043,gold)
  pin(0,.482,0,.056,.654,brass)
  suspension(b)
}
function sconce({pin,box,bar,rim,drop,part,egg}){
  for(const s of sides){
    const x=2.737*s
    box(x,2.384,.562,.289,1.258,.336,walnut)
    pin(x,2.375,.817,.078,1.434,brass)
    for(const y of [1.876,2.89])pin(x,y,.824,.131,.084,gold)
    box(x,2.118,1.04,.148,.094,.862,brass,metal)
    rim(x,2.437,1.212,.234,.397,brass)
    for(let i=-1;i<=1;i++){
      const u=x+i*.21,h=2.713+(i?0:.263)
      bar(x,2.174,u,h,1.259,.057,gold)
      pin(u,h,1.26,.116,.041,brass)
      pin(u,h+.217,1.26,.061,.441,ivory,0)
      part(egg,u,h+.553,1.26,.075,.167,.067,0xffac45,fire)
    }
    drop(x,1.649,.817,.142,brass)
    for(const v of sides){
      bar(x,2.258,x+.254*v,2.34,1.262,.033,brass)
      bar(x+.254*v,2.34,x+.261*v,2.599,1.262,.032,copper)
      drop(x+.254*v,2.267,1.262,.048,gold)
    }
  }
}
// The existing clustered piers mark the corners of four walk cells. Rings
// wrap the shaft inside the original plinth, following each vault’s height.
export function pierDress({box,part,pin,egg}){
  for(const [h,r,c] of [[.099,.558,brass],[.125,.459,ash],[.158,.487,gold],[.783,.471,brass],[.867,.501,brass],[.89,.538,gold]]){
    pin(0,h,0,r,.011,c,c===ash?stone:metal)
  }
  for(let j=0;j<8;j++){
    const a=(j+.5)*PI/4,x=sin(a),z=cos(a)
    box(.389*x,.509,.389*z,.064,.775,.065,brass,metal)
    part(egg,.433*x,.176,.433*z,.086,.033,.076,gold,metal,0,0,a)
    part(leaf,.471*x,.799,.471*z,.312,.069,.131,j%2?brass:gold,metal,0,.076,a)
    part(egg,.491*x,.779,.491*z,.097,.022,.057,j%2?gold:velvet,metal,0,0,a)
  }
}

// A single hexagonal cage, with a pierced brass hood, glass and finials.
export function lantern({part,pin,lathe,box,drop}){
  const rim=lathe([[.054,0],[.163,.081],[.251,.118],[.249,.172],[.128,.213],[.042,.341]],6)
  const body=lathe([[.087,0],[.156,.062],[.156,.438],[.084,.502]],6)
  part(body,0,-.251,0,1,1,1,0xffb958,fire)
  part(rim,0,.115,0,1,1,1,0xac5b27,metal)
  part(rim,0,-.101,0,.89,.826,.89,brass,metal,0,PI)
  for(const h of [-.222,.253])pin(0,h,0,.238,.047,gold)
  for(let j=0;j<6;j++){
    const x=sin(j*PI/3),z=cos(j*PI/3)
    box(.176*x,0,.176*z,.03,.47,.03,iron,metal)
    drop(.183*x,-.164,.183*z,.042,brass)
  }
  drop(0,-.411,0,.087,gold)
  pin(0,.43,0,.054,.102,brass)
}

export function pendant(b){
  const {part,kit,box,drop}=b
  box(0,2.486,0,1.245,.093,.128,brass,metal)
  part(grid(12,3,(u,v)=>[(u-.5)*1.061,2.486*v+(1-v)*.55*Math.abs(u-.5),.071+.04*cos(31.42*u+v)]),0,0,0,1,1,1,velvet,brocade)
  for(const s of sides){
    b.bar(0,.071,.466*s,.311,.111,.031,brass)
    for(let j=0;j<4;j++)drop(s*(.071+j*.114),.015+j*.057,.118,.032)
  }
  for(const s of sides){
    box(s*.408,1.551,.128,.022,1.817,.023,gold,metal)
    drop(s*.59,2.484,.01,.068)
  }
  part(grid(18,1,(u,v)=>{
    const a=(u-.5)*3.68
    return [.309*sin(a)*(1.-.096*v),1.651-.31*cos(a)+v*(.181*cos(a)+.049),.148]
  }),0,0,0,1,1,1,gold,metal)
  part(kit.star,0,1.747,.161,.096,.131,.027,gold,metal)
  part(kit.vineCrest,0,.585,.155,.272,.494,.054,gold,metal)
  drop(0,.117,.141,.071)
}

// The inner edges follow the tie-backs at waist height. Even in the folds
// at the sill the two leaves stay outside the existing door aperture.
function curtain(b){
  const {part,box,bend,pin,drop}=b
  for(const s of sides){
    const sheet=(u,v)=>{
      const pull=Math.exp(-((v-.323)**2)*30)
      const edge=2.287+.311*pull-2.297*v**3.07
      return [s*(edge+(3.288-edge)*u),.14+v*6.824+.062*cos(27*u),1.207+.116*sin(41*u+.55*v)+.083*cos(23*u-.629*v)]
    }
    part(grid(32,16,sheet),0,0,0,1,1,1,velvet,brocade)
    for(const u of [.018,.062,.963])bend(Array.from({length:16},(_,j)=>{
      const [x,y,z]=sheet(u,j/15)
      return [x,y,z+.039]
    }),u===.018?.039:.021,gold)
    for(const dy of [0,.078])bend([[s*2.518,2.354+dy,1.266],[s*2.976,2.472+dy,1.421],[s*3.311,2.637+dy,1.24]],.044,gold)
    pin(s*3.204,1.94,1.46,.028,1.177,brass)
    drop(s*3.204,1.397,1.461,.112,gold)
    for(let j=-3;j<=3;j++){
      const h=.304-.024*Math.abs(j)
      pin(s*3.204+j*.024,1.324-h*.5,1.462,.014,h,gold)
    }
    for(const u of [.114,.912])for(let j=0;j<9;j++){
      const [x,y,z]=sheet(u,.081+j*.078)
      drop(x,y,z+.041,.041,brass)
    }
  }
  box(0,7.017,1.222,6.669,.151,.153,walnut)
  part(grid(24,2,(u,v)=>[4.99*(u-.5),6.929+v*(1.143-.839*(u*2-1)**2),1.381+.042*cos(u*58)]),0,0,0,1,1,1,wine,brocade)
  moulding(b,0,3.416,1.468,2.78,3.43,.583,.594,0x947457,stone,11)
  moulding(b,0,3.416,1.532,2.833,3.471,.072,.116,gold,metal)
  moulding(b,0,3.416,1.533,3.133,3.771,.098,.113,brass,metal)
  for(const s of sides)for(let j=0;j<8;j++){
    const a=(j+.5)*1.35/8
    const x=s*(3.897*cos(a)-.897),y=3.429+3.704*sin(a)
    part(leaf,x,y,1.592,.127,.315,.074,gold,metal,s*a)
  }
  part(b.kit.crownMark,0,7.016,1.561,.335,.251,.113,gold,metal)
  for(const s of sides){
    part(b.kit.scrollFillet,s*.216,7.619,1.529,1.137,.738,.071,brass,metal,0,0,s===1?0:PI)
    part(b.kit.vineCrest,.814*s,6.859,1.555,.368,.423,.059,gold,metal,s*.611)
    for(let j=0;j<16;j++){
      const a=(j+.531)*1.352/16
      drop(s*(3.671*cos(a)-.797),3.423+3.546*sin(a),1.596,.046,brass)
    }
  }
  for(const s of sides){
    box(s*2.992,1.72,.901,.382,3.482,.554,0x86726a,stone)
    capital(b,s*2.991,3.424,1.001,s)
  }
}

// Follow the game's 5 m clear opening and keep the moving grille in its
// original plane. The stone cheeks, frieze and bronze stops are stationary.
function portal(b,passage=false){
  const {box,pin,bar,part,kit,disc}=b
  moulding(b,0,3.709,1.094,2.646,3.189,.698,.485,0x867369,stone,9)
  moulding(b,0,3.709,1.158,2.671,3.214,.106,.094,gold,metal)
  moulding(b,0,3.709,1.163,3.154,3.697,.073,.099,brass,metal)
  moulding(b,0,3.709,1.154,2.931,3.47,.059,.12,brass,metal)
  for(const s of sides){
    // The intermediate arches spring from the ends of the adjoining
    // walls. Their corbels clear the full width of the approach below.
    if(passage){
      bar(s*3.696,3.101,s*2.969,3.741,.749,.216,ash,stone,.416)
      bar(s*3.696,3.101,s*2.969,3.741,.972,.059,brass)
      box(s*3.553,3.401,.769,.492,1.152,.398,walnut)
      box(s*3.555,2.877,.781,.499,.134,.489,brass,metal)
    }else for(const u of [2.715,3.202]){
      pin(s*u,1.949,.687,.133,3.614,0x947663,stone)
      for(const y of [.289,.454,3.308,3.462])pin(s*u,y,.707,.178,.101,brass)
    }
    box(s*2.947,3.776,.757,.873,.217,.699,ash,stone)
    box(s*2.947,3.876,.772,.899,.083,.699,gold,metal)
    for(let j=0;j<8;j++){
      const a=(j+.47)*1.349/8,x=s*(3.641*cos(a)-.812),h=3.716+3.455*sin(a)
      disc(x,h,1.19,.046,.048,gold)
    }
    bar(s*3.412,4.147,s*3.734,7.81,.83,.113,brass)
    part(kit.vineCrest,s*2.788,6.931,.971,.623,.762,.074,gold,metal,-.436*s)
  }
  box(0,7.823,.621,7.58,.316,.347,walnut)
  box(0,7.795,.851,7.58,.063,.142,brass,metal)
  part(kit.crownMark,0,7.136,1.226,.441,.336,.154,gold,metal)
}
function shutter(b){
  const {box,bar,pin,disc,part,kit}=b
  for(let j=-6;j<=6;j++){
    const x=.386*j
    box(x,3.123,-.739,.374,6.223,.112,j%2?0x5e3527:walnut)
  }
  for(const y of [.422,.601,1.224,3.677,5.291,5.473,6.111]){
    box(0,y,-.646,5.019,.119,.132,iron,metal)
    for(let j=-4;j<=4;j++)disc(j*.564,y,-.566,.033,.043,brass)
  }
  for(const s of sides){
    pin(s*2.387,3.217,-.587,.058,6.421,brass)
    bar(s*2.247,5.207,s*.143,3.81,-.562,.109,oak,wood)
    part(kit.vineCrest,s*1.967,2.514,-.536,.371,.601,.094,brass,metal)
  }
  part(kit.crownMark,0,4.83,-.442,.471,.38,.061,gold,metal)
}
function pipeCrown(b){
  const {pin,bar,disc,bend}=b
  for(const s of sides){
    const x=2.991*s
    bend([[x,1.686,.877],[x,4.303,.877],[x-.619*s,5.016,.814],[x-1.047*s,5.481,.816],[s*.409,5.489,.819]],.095,copper,metal,14)
    for(const y of [1.89,3.16,4.279])pin(x,y,.877,.127,.107,brass)
    bar(x,4.064,x-s*.426,4.422,.863,.067,brass)
  }
  disc(0,5.478,.762,.582,.244,iron)
  disc(0,5.478,.897,.482,.094,brass)
  disc(0,5.478,.957,.408,.044,ivory,0)
  for(let i=-3;i<=3;i++){
    const a=i*.663
    bar(.319*sin(a),5.478+.319*cos(a),.408*sin(a),5.478+.408*cos(a),.996,.033,iron)
  }
  bar(0,5.478,.253,5.711,1.017,.048,velvet)
  disc(0,5.478,1.038,.071,.066,iron)
}
function garland(b,ice){
  const {bar,box,pin,part,egg,kit}=b
  box(0,5.484,.872,5.263,.196,.269,ice?iron:walnut,ice?metal:wood)
  for(const s of sides){
    bar(2.75*s,4.376,1.593*s,5.406,.863,.147,ice?0x708b96:oak,wood,.201)
    for(const u of [.343,1.469,2.501])box(s*u,5.479,.882,.139,.239,.307,brass,metal)
    for(let i=0;i<8;i++){
      const x=s*(.176+.311*i),h=.282+.177*sin(i*1.943+s)
      if(ice){
        part(b.cone,x,5.416-h,.907,.096,2*h,.097,i%2?0x95c5d4:0x6c97a7,glass,PI+.074*sin(i))
      }else{
        pin(x,5.221,.883,.024,.299,brass)
        part(egg,x,5.071-h*.343,.88,.121,h*.718,.121,i%2?green:wine,glass)
        pin(x,5.36,.883,.055,.099,brass)
      }
    }
  }
  if(!ice)part(kit.crownMark,0,5.813,.706,.318,.251,.085,gold,metal)
}
function buttress(b){
  const {box,bar,pin,disc}=b
  for(const s of sides){
    const x=s*3.468
    box(x,3.102,.469,.273,6.201,.277,0x81706b,stone)
    pin(x,2.21,.622,.113,4.369,0x756561,stone)
    for(const y of [.314,.518,4.139,4.262])box(x,y,.538,.374,.108,.395,brass,metal)
    bar(x,4.422,s*2.54,6.347,.544,.173,0x937c6c,stone,.148)
    bar(x,4.422,s*1.428,7.173,.484,.116,brass,metal)
    disc(x,4.931,.632,.087,.051,brass)
    box(s*2.389,7.043,.776,.146,.16,.803,brass,metal)
  }
  box(0,7.218,.422,7.586,.323,.208,0x635047,stone)
  box(0,7.141,.56,7.585,.042,.036,brass,metal)
  moulding(b,0,3.711,.509,3.16,3.281,.212,.148,0x857970,stone,7)
  moulding(b,0,3.711,.55,3.151,3.271,.05,.039,brass,metal)
  for(const y of [1.197,1.378])box(0,y,.367,6.964,.074,.123,y>1.3?brass:oak,y>1.3?metal:wood)
  for(const s of sides){
    pin(s*3.348,3.911,.628,.241,.165,brass)
    box(s*2.461,.759,.366,1.631,1.094,.11,walnut)
    box(s*2.461,.747,.423,1.429,.832,.039,oak)
  }
  b.drop(0,6.93,.644,.145,gold)
}

export function arcades({make,draw}){
  const wall=make('vault stones',arcade),boards=make('linenfold',panelling)
  const crest=make('grape brocade',tapestry),windows=make('leaded windows',lancets)
  const rose=make('vine window',b=>roseWindow(b,false)),moon=make('frost window',b=>roseWindow(b,true))
  const chancel=make('choir window',choir)
  const open=make('cross brace',railFrame),banner=make('pennant',pendant)
  const shade=make('copper shade',lamp),drape=make('tiebacks',curtain),candles=make('wall arms',sconce)
  const glassCup=make('votive shade',votive)
  const cage=make('hanging lantern',b=>{
    lantern(b)
    b.pin(0,.627,0,.064,.343,iron)
    suspension(b)
  })
  const lintel=make('corbels',b=>portal(b,true))
  const threshold=make('portal',portal),gate=make('sluice boards',shutter)
  const pipe=make('balance pipe',pipeCrown),stops=make('stoppered vials',b=>garland(b,false))
  const frost=make('rime',b=>garland(b,true)),rib=make('vault return',buttress)
  const ruby=make('crimson vault',b=>vault(b,0x8f1827))
  const azure=make('blue vault',b=>vault(b,0x15586a))
  const umber=make('ochre vault',b=>vault(b,0x744027))
  return (p,style,far,tint=0xffffff,central=false,trim,ceremony=false,wide=false)=>{
    const cool=tint===0xb3d8ff||tint===0xbbd6ff
    const fitting=cool?cage:style==='royal'||style==='rose'?glassCup:shade
    if(style==='span'){
      draw(p,make('bridge gantry',gantry),0,0,0,1,1,1,far)
      draw(p,banner,0,4.416,.426,2.104,.849,1,far)
      return
    }
    if(style==='sign'||style==='vent'){
      if(style==='sign')draw(p,banner,0,3.652,.647,.927,.949,1,far,tint)
      else draw(p,windows,0,1.683,0,.836,.694,1,far,tint)
      for(const s of sides)draw(p,shade,s*2.389,3.842,1.083,.657,1.219,.672,far)
      return
    }
    if(style==='rib'){
      draw(p,rib,0,0,0,1,1,1,far,tint)
      return
    }
    const top=cool?azure:ceremony||style==='royal'||style==='curtain'?ruby:umber
    if(style!=='rail'&&style!=='quay')draw(p,top,0,0,0,1,1,1,Math.min(far,39),tint)
    if(style==='curtain'){
      draw(p,drape,0,0,0,1,1,1,far)
      for(const s of sides)draw(p,banner,3.317*s,3.627,1.638,.715,1.036,.91,far)
      return
    }
    if(style==='door'||style==='quay'||style==='sluice'||style==='passage'){
      draw(p,style==='passage'?lintel:threshold,0,0,0,1,1,1,far,tint)
      if(style==='sluice')draw(p,gate,0,0,0,1,1,1,far)
      for(const s of sides)draw(p,banner,s*3.133,4.334,1.242,.741,1.059,1,far,tint)
      return
    }
    if(style==='rail'){
      const k=wide?1.211:1
      draw(p,open,0,0,0,k,1,1,far,tint)
      for(const s of sides)draw(p,shade,s*2.658*k,4.431,1.242,.673,.482,.628,far,tint)
      return
    }
    draw(p,wall,0,0,0,1,1,1,far,tint)
    if(style==='royal')draw(p,crest,0,0,0,1,1,1,far,tint)
    if(style==='rose')draw(p,top===azure?moon:rose,0,0,0,1,1,1,far,tint)
    if(style==='choir')draw(p,chancel,0,0,0,1,1,1,far,tint)
    if(style==='panels')draw(p,boards,0,0,0,1,1,1,far,tint)
    if(style==='lancets')draw(p,windows,0,0,0,1,1,1,far,tint)
    if(style==='banner'&&!trim)draw(p,banner,0,4.276,.679,1.13,1.16,1,far)
    if(trim)draw(p,trim==='ice'?frost:trim==='pipe'?pipe:stops,0,0,0,1,1,1,Math.min(far,26),tint)
    draw(p,candles,0,0,0,1,1,1,Math.min(far,28))
    if(style==='choir'||trim==='pipe')return
    if(!central||ceremony&&style!=='royal'&&style!=='stone'&&style!=='rose')draw(p,fitting,0,5.734,1.578,cool?1.533:1.076,1.006,cool?1.533:1.058,far)
  }
}

// Keep the handrails outside the playable 3.27 m half-width. The exposed
// flights over the cistern also have a row of intermediate balusters.
export function stairRail({part,cube,box},slope,open){
  const length=7.6/cos(slope)
  for(const s of sides){
    const x=3.416*s
    const beam=(y,w,h,c,f)=>part(cube,x,y,0,w,h,length,c,f,0,-slope)
    beam(.276,.106,.184,ebony,wood)
    beam(.381,.119,.033,brass,metal)
    beam(1.093,.123,.124,walnut,wood)
    beam(1.165,.134,.036,gold,metal)
    if(open){
      beam(.12,.163,.267,walnut,wood)
      for(let i=-6;i<=6;i++){
        const z=i*1.9/3
        box(x,z*Math.tan(slope)+.71,z,.053,.722,.054,brass,metal)
      }
    }
    for(const z of [-2.85,-.95,.95,2.85]){
      const y=z*Math.tan(slope)
      box(x,y+.516,z,.083,1.173,.085,brass,metal)
      box(3.493*s,y+.469,z,.214,.148,.154,iron,metal)
      box(3.493*s,y+.988,z,.214,.114,.163,brass,metal)
      part(cube,x,y+.706,z,.101,.132,.132,gold,metal,0,PI/4)
    }
  }
}

export function stairBrace({box,bar,drop}){
  box(0,6.83,0,7.161,.079,.464,brass,metal)
  for(const s of sides){
    const x=s*3.428
    box(x,5.46,0,.201,2.757,.482,walnut)
    box(x,4.244,0,.301,.338,.55,brass,metal)
    bar(x,4.423,s*1.781,6.846,0,.219,oak,wood,.336)
    for(const face of sides){
      bar(x,4.423,s*1.781,6.846,.173*face,.049,gold)
      box(1.834*s,7.063,.23*face,.178,.479,.104,iron,metal)
      drop(s*1.834,7.063,face*.307,.121)
    }
  }
}

export function stairHead(b){
  const {part,box,bar,egg,cone}=b
  moulding(b,0,4.38,.326,3.361,2.087,.311,.445,ash,stone,10)
  for(const [r,d,w] of [[3.36,2.087,.058],[3.579,2.306,.04]])moulding(b,0,4.38,.357,r,d,w,.053,gold,metal)
  for(const s of sides){
    const x=s*3.531
    box(x,2.183,.017,.242,4.391,.562,ebony)
    box(s*3.447,2.182,.32,.047,4.358,.067,brass,metal)
    for(const [y,h,w] of [[.339,.71,.358],[.743,.079,.369],[3.961,.149,.353],[4.152,.211,.379],[4.337,.114,.376]])
      box(x,y,.03,w,h,.763,h<.2?brass:walnut,h<.2?metal:wood)
    // Chased braces carry the lamps clear of the first and last risers.
    box(3.039*s,4.246,.194,1.031,.091,.174,brass,metal)
    bar(3.445*s,3.652,2.728*s,4.249,.194,.093,walnut,wood,.139)
    box(2.627*s,3.924,.194,.039,.639,.038,iron,metal)
    part(cone,2.627*s,3.644,.194,.289,.263,.289,copper,metal)
    part(egg,2.627*s,3.283,.194,.197,.331,.197,0xffbd5a,fire)
    for(const u of sides)box(2.627*s+u*.192,3.308,.194,.034,.419,.091,iron,metal)
    box(2.627*s,3.109,.194,.431,.062,.367,brass,metal)
    part(egg,2.627*s,3.004,.194,.108,.144,.108,brass,metal)
    for(let j=1;j<=5;j++){
      const u=j*.213
      part(egg,s*1.28*3.513*(cos(u)-.28/1.28),4.38+2.245*sin(u)/sin(1.352),.362,.103,.116,.055,brass,metal,s*u)
    }
    bar(s*.656,6.856,0,6.291,.429,.049,gold)
    bar(s*.838,6.899,s*.419,6.899,.43,.038,brass)
  }
  box(0,6.972,.319,7.594,.133,.116,walnut)
  box(0,6.886,.397,7.594,.046,.064,brass,metal)
  box(0,6.638,.398,.621,.621,.163,iron,metal,PI/4)
  part(egg,0,6.638,.51,.341,.341,.085,brass,metal)
  part(egg,0,6.638,.569,.226,.226,.126,velvet,glass)
}
