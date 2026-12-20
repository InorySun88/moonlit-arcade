import {PI,tau,sin,cos,grid} from './geometry.js'
import {wood,metal,cloth,stone,glass,light,fire,leaf,oak,walnut,ebony,iron,gold,brass,copper,ivory,velvet,wine,green,ash,coal,sides,half} from './cellar-workshop.js'

const pale=0xe1cfad,ceramic=0xa3bcc1,cherry=0xed322a,honey=0xe88732
const colours=[0x357269,0xb55234,0x652c2b,0x4d7e54,0xa46e32,0x672438]

// Recessed doors, brass bead around each panel, pulls and a projecting lip.
export function sideboard(b,x=0,y=0,width=4.92,count=4,paint=walnut){
  const {box,disc,part,kit}=b
  box(x,y+.611,1.031,width,1.034,1.141,ebony)
  box(x,y+.043,1.041,width-.113,.086,1.172,walnut)
  for(const [h,d,c] of [[.153,.178,oak],[.246,.039,brass],[1.036,.072,brass],[1.143,.151,paint],[1.241,.05,brass]]){
    box(x,y+h,1.041,width+.092,d,1.312,c,c===brass?metal:wood)
  }
  const w=width/count
  for(let i=0;i<count;i++){
    const u=x+w*(i+.5-count/2)
    box(u,y+.641,1.62,w-.083,.743,.108,paint)
    box(u,y+.641,1.676,w-.179,.592,.028,brass,metal)
    box(u,y+.641,1.703,w-.202,.553,.037,paint===wine?velvet:walnut)
    if(i===count-1&&count>2){
      for(let n=-1;n<=1;n++){
        box(u,y+.641+n*.196,1.736,w-.198,.166,.044,oak)
        disc(u,y+.641+n*.196,1.774,.042,.064,gold)
      }
    }else{
      disc(u+w*.253,y+.717,1.737,.057,.091,gold)
      part(kit.star,u,y+.642,1.728,.087,.14,.039,brass,metal)
    }
  }
}

export function cask(b,x,y,z,r,stamp=false){
  const {disc,bar,box,rim,part,kit}=b
  disc(x,y,z,r,.932,walnut,wood)
  disc(x,y,z+.475,r*.934,.049,oak,wood)
  for(let j=-3;j<=3;j++){
    const u=j*.231
    box(x+u*r,y,z+.512,.219*r,1.738*r*Math.sqrt(1-u*u),.033,j%2?0x91502b:0xad6035)
  }
  rim(x,y,z+.517,r*.943,r*.943,iron,r)
  rim(x,y,z+.55,r*.814,r*.814,brass,r*.41)
  for(let j=0;j<8;j++){
    const a=j*PI/4
    disc(x+.936*r*sin(a),y+.936*r*cos(a),z+.589,.032*r,.028,gold)
  }
  if(stamp)part(kit.crownMark,x,y-.08*r,z+.546,.318*r,.258*r,.031,brass,metal)
  disc(x,y-.52*r,z+.585,.095*r,.126,copper)
  bar(x-.089*r,y-.482*r,x+.089*r,y-.482*r,z+.658,.049,gold)
}

export function urn(b,x,y,z,r,c=oak){
  const {part,pin,lathe}=b
  const shape=lathe([[.77,0],[1,.29],[1,.75],[.81,1],[0,1]],11)
  part(shape,x,y,z,r,r*2.31,r,c,c===oak?wood:metal)
  for(let i=0;i<4;i++)pin(x,y+r*(.181+i*.649),z,(i===0||i===3?.914:1.026)*r,.096*r,i%3?iron:brass)
}

const petal=grid(3,2,(u,v)=>{
  const t=2*u-1
  return [t*(.23+.77*v),.02+v*(1-.31*t*t),.124+.63*v*v-.29*t*t]
})
export function roses(b,x,y,z,r=1,shade=velvet,spread=1){
  const {sphere,part,bar,egg}=b
  for(let j=0;j<9;j++){
    const s=j%2?1:-1
    const dx=(j-4)*.138*r*spread,top=y+(1.17-.48*Math.abs(j-4)/4+.21*cos(2*j))*r
    const dz=.121*sin(j*2.523)*r
    bar(x,y,x+dx,top,z+dz,.028*r,0x466229,leaf)
    for(let k=0;k<3;k++){
      const u=x+dx*(.46+k*.19),v=y+(top-y)*(.46+.19*k)
      part(egg,u+.12*s*r,v+.048*r,z+dz,.081*r,.23*r,.087*r,k%2?green:0x729539,leaf,-s*1.023)
    }
    const c=j%3===0?0xd43036:shade
    sphere(x+dx,top,z+dz,.119*r,.116*r,.101*r,wine,leaf)
    for(let k=0;k<9;k++){
      const a=k*2.398+j*.659,h=(.21-.017*k)*r
      part(petal,x+dx,top,z+dz+.015*r*k,h*.696,h,h*.814,k%3?c:cherry,leaf,-a)
    }
    part(egg,x+dx,top+.014*r,z+dz+.132*r,.028*r,.041*r,.046*r,j%3?cherry:gold,leaf)
  }
}

export function bottleRow({flask},x,y,z,w,n,h=.533,offset=0){
  for(let j=0;j<n;j++)flask(x+w*((j+.5)/n-.5),y,z,h*(.81+.17*cos(j*2.613)),colours[(j+offset)%colours.length])
}
function dishes({pin},x,y,z,n,r){
  for(let j=0;j<n;j++){
    pin(x,y+.024+j*.074,z,r*.793,.052,ceramic)
    pin(x,y+.06+j*.074,z,r,.035,ivory)
  }
}
export function cupboard(b,plates=false){
  const {box,part,kit,pin,candle}=b
  sideboard(b)
  box(0,2.496,.614,4.78,3.112,.357,ebony)
  for(let j=-1;j<=1;j++){
    const x=j*1.58
    part(kit.ogive,x,1.142,.772,.771,3.674,.12,coal,wood)
    part(kit.archivolt,x,1.194,.913,.732,3.654,.172,oak,wood)
    part(kit.giltRib,x,1.198,.959,.73,3.653,.057,gold,metal)
    pin(x-.777,2.379,.961,.048,2.464,brass)
    part(kit.star,x,4.16,1.028,.156,.267,.063,gold,metal)
    pin(x,4.911,.854,.043,.39,brass)
    for(let i=0;i<4;i++){
      const y=1.352+i*.613
      box(x,y,.967,1.491,.104,.549,oak)
      box(x,y,1.238,1.49,.038,.017,brass,metal)
      if(plates&&!(i===1&&j===0)){
        for(const s of sides)dishes(b,x+s*.344,y+.068,1.007,4+(j+i)%3,.267)
      }else bottleRow(b,x,y+.052,1.088,1.414,5,.532,i+1+j)
    }
    for(const h of [3.843,4.012])box(x,h,.912,1.196,.069,.302,brass,metal)
    if(!plates)for(const u of [-.438,.438])candle(x+u,1.266,1.498,.361+u*.192)
  }
  pin(2.355,2.379,.961,.048,2.426,brass)
}

export function barrels(b,large=false){
  const {box,pin,part,kit}=b
  if(large){
    for(const s of sides){
      box(s*.991,.204,1.071,1.982,.304,1.184,walnut)
      for(const a of sides)box(.991*s+.696*a,.417,1.089,.349,.368,1.031,oak,wood,-a*.41)
      cask(b,s*.981,1.27,1.061,.944)
      urn(b,2.181*s,0,1.369,.277)
    }
    cask(b,0,2.94,1.061,.944,true)
    return
  }
  for(const s of sides){
    box(2.34*s,1.879,1.014,.228,3.712,1.032,walnut)
    for(const h of [.249,1.812,3.493])box(2.34*s,h,1.024,.278,.119,1.091,brass,metal)
    pin(2.353*s,3.929,1.095,.076,.426,gold)
  }
  for(let j=0;j<=2;j++){
    const y=.14+1.672*j
    box(0,y,1.046,4.716,.176,1.134,oak)
    box(0,y+.069,1.638,4.778,.044,.06,brass,metal)
    if(j<2)for(let k=-1;k<=1;k++)cask(b,k*1.48,y+.831,1.066,.724,k===0)
  }
}

// Chesterfield backrest. Each upholstered diamond is recessed at the buttons.
function settle(b,s,portrait=false){
  const {box,pin,disc,sphere,part,kit,rim}=b
  const x=-s*.358
  if(portrait){
    // Carved walnut frame and a low relief of the castle at night.
    for(const [w,h,d,c] of [[3.196,2.669,.641,oak],[3.064,2.561,.699,brass],[2.946,2.415,.722,ebony],[2.773,2.231,.769,0x1f3143]])
      box(x,3.619,d,w,h,.068,c,c===brass?metal:wood)
    for(const t of sides)box(x+t*1.146,4.506,.489,.182,.541,.344,iron,metal)
    disc(x-s*.686,4.139,.848,.318,.061,0xfad38c,light)
    for(const t of sides){
      for(const y of [2.431,4.81])b.drop(x+1.482*t,y,.821,.084)
      b.bar(x+1.286*t,2.774,x,3.256,.822,.388,t===s?0x235451:0x282941,wood,.03)
      for(let j=0;j<3;j++)part(b.cone,x+t*(1.206-.155*j),3.042-j*.064,.883,.098,.541,.043,green,leaf)
    }
    for(let j=-2;j<=2;j++){
      const u=x+j*.261,h=1.494-.261*Math.abs(j)+.186*cos(j*1.729)
      box(u,2.567+h*.5,.916,.249,h,.087,j%2?0x786563:0x685454,stone)
      part(b.cone,u,2.717+h,.928,.178,.386,.054,wine,cloth)
      for(let i=0;i<2;i++)box(u,2.776+h*.314*i,.969,.053,.125,.042,0xf5b960,light)
    }
    box(x,2.564,.947,2.716,.152,.074,walnut)
    for(const t of sides)part(kit.vineCrest,x+t*.468,4.834,.853,.514,.397,.154,gold,metal,-.241*t)
  }else{
    box(x,2.283,.591,3.534,3.512,.432,ebony)
    box(x,4.052,.771,3.681,.119,.42,oak)
    box(x,4.116,.967,3.638,.031,.057,brass,metal)
    for(const v of sides){
      const u=x+v*.856
      part(kit.archivolt,u,1.302,.898,.835,3.213,.194,oak,wood)
      part(kit.giltRib,u,1.302,.933,.833,3.218,.034,gold,metal)
      part(kit.star,u,4.033,.912,.127,.218,.026,brass,metal)
      for(let j=0;j<3;j++){
        const y=2.17+j*.513
        box(u,y,.847,1.711,.091,.512,oak)
        for(let k=-1;k<=1;k++){
          const a=u+.467*k,h=y+.049
          if((k+j+v)%3===0){
            dishes(b,a,h,.921,1,.199)
            pin(a,h+.194,.922,.137,.211,ivory,0)
            pin(a,h+.303,.922,.143,.027,gold)
            rim(a+.126,h+.192,.937,.096,.083,brass)
          }else dishes(b,a,h,.921,2+(j+k+2)%3,.199)
        }
      }
    }
    for(let i=-1;i<=1;i++)box(x+i*1.702,2.223,.847,.106,3.236,.509,walnut)
  }
  for(const v of sides){
    pin(x+1.41*v,.237,1.519,.122,.474,brass)
    sphere(x+v*1.444,.881,1.339,.232,.369,.422,wine,cloth)
    sphere(x+v*1.444,1.129,1.321,.238,.231,.493,velvet,cloth)
    disc(x+v*1.444,1.129,1.767,.177,.048,velvet,cloth)
    rim(x+v*1.444,1.129,1.766,.156,.159,gold,.241)
  }
  box(x,.482,1.311,3.329,.299,.862,walnut)
  for(const y of [.373,.598])box(x,y,1.763,3.181,.041,.047,brass,metal)
  const pad=grid(42,16,(u,v)=>{
    const f=cos(u*14*PI)*cos(v*6*PI)
    return [x+(u-.5)*2.823,.676+v*1.103+.206*(u*2-1)**4,1.128+.111*(1-f*f)]
  })
  part(pad,0,0,0,1,1,1,velvet,cloth)
  for(let i=-1;i<=1;i++){
    sphere(x+i*.866,.741,1.349,.512,.163,.418,0xad2730,cloth)
    for(let j=-3;j<=3;j++)disc(x+j*.364+i*.095,1.212+.23*i,1.232,.032,.028,gold)
  }
  for(let j=0;j<23;j++)disc(x+(j-11)*.119,1.781+.206*((j-11)/11)**4,1.161,.021,.035,gold)
  for(const sign of sides){
    const u=x+sign*1.426
    part(kit.volute,u,.736,1.712,.183,.31,.064,brass,metal,.274*sign,0,sign<0?PI:0)
    part(kit.vineCrest,u,.416,1.769,.125,.138,.036,gold,metal)
  }
  if(portrait)for(const t of sides){
    box(x+t*1.016,1.273,1.438,.648,.642,.231,t===s?0xca622a:0x6d1629,cloth,.274*t)
    box(x+t*1.016,1.27,1.561,.492,.481,.037,gold,cloth,.274*t)
    box(x+t*1.016,1.27,1.583,.446,.43,.024,wine,cloth,.274*t)
    part(kit.star,x+t*1.016,1.277,1.608,.089,.137,.031,gold,metal,.274*t)
  }
  const u=s*1.923
  urn(b,u,0,1.056,.472)
  roses(b,u-.052*s,1.037,1.058,1.338,velvet,.37)
  const fern=x-s*1.732
  pin(fern,.647,1.19,.211,1.224,oak,wood)
  pin(fern,1.298,1.19,.232,.134,brass)
  for(let j=-2;j<=2;j++)part(b.egg,fern+.061*j,1.567,1.19-.085*cos(j),.069,.364,.081,j%2?green:0x759740,leaf,-j*.479)
}

// Pulled forward from the sofa so the three-candle stand, decanter and
// saucers are visible above the seat. This table has its own collision.
export function teaTray(b){
  const {box,pin,part,candle,kit}=b
  for(const side of sides){
    for(const fore of sides){
      const x=side*.683,z=fore*.221
      pin(x,.37,z,.053,.671,walnut,wood)
      pin(x,.084,z,.081,.154,brass)
      pin(x,.59,z,.076,.084,gold)
    }
    box(0,.553,side*.244,1.361,.111,.073,oak)
    box(0,.564,side*.283,1.38,.032,.032,brass,metal)
  }
  box(0,.679,0,1.643,.122,.69,walnut)
  box(0,.728,0,1.674,.048,.699,gold,metal)
  box(0,.761,0,1.536,.029,.64,oak)
  for(const side of sides){
    const x=.542*side
    pin(x,.799,.077,.157,.044,ivory,0)
    pin(x,.828,.077,.099,.049,gold)
    pin(x,.911,.077,.028,.157,brass)
    part(kit.cup,x,.977,.077,.338,.301,.331,gold,metal)
  }
  for(let j=-1;j<=1;j++)candle(j*.239,.793,-.117,j?.31:.526)
  for(const s of sides)pin(.157*s,.804,.153,.141,.038,ivory,0)
  box(0,.012,0,3.559,.016,1.569,wine,cloth)
  for(const s of sides){
    box(0,.026,s*.713,3.453,.014,.03,brass,metal)
    box(s*1.699,.026,0,.03,.014,1.416,brass,metal)
    part(kit.vineCrest,s*1.19,.032,0,.367,.533,.027,brass,metal,half*s,-half)
  }
}

function cake(b,x,y,z,r,n){
  const {pin,sphere,part,egg}=b
  pin(x,y+.035,z,r*1.076,.07,ivory,0)
  for(let i=0;i<n;i++){
    const v=y+.083+i*.251,k=r*(1-i*.227)
    pin(x,v+.117,z,k,.222,i%2?0x672722:0xf5a44c,0)
    pin(x,v+.11,z,k+.012,.043,velvet,0)
    pin(x,v+.212,z,k*1.036,.051,ivory,0)
    for(let j=0;j<7;j++){
      const a=tau*j/7,u=x+.831*k*sin(a),w=z+.84*k*cos(a)
      part(egg,u,v+.284,w,.073,.081,.073,cherry,leaf)
    }
  }
  sphere(x,y+.118+.251*n,z,.085,.077,.074,cherry,leaf)
}
function sugar(b){
  const {box,part,kit,pin,rim,bar,candle,drop}=b
  sideboard(b,0,0,4.913,3,wine)
  part(kit.moon,0,.679,1.739,.32,.32,.21,gold,metal,.828)
  for(const s of sides){
    const x=s*1.594
    for(let j=0;j<2;j++){
      const y=1.325+.901*j
      pin(x,y+.432,1.069,.045,.904,gold)
      pin(x,y,1.069,.521,.058,gold)
      cake(b,x,y+.032,1.069,.402,2)
    }
    // The curved lead ribs hold the small bell jars over the side tiers.
    for(const v of sides){
      bar(x+v*.481,2.244,x+v*.481,2.839,1.069,.019,0xaff5ff,glass)
      const arc=grid(9,1,(u,w)=>[x+v*(.478+.022*w)*cos(u*half),2.837+.398*sin(u*half),1.069])
      part(arc,0,0,0,1,1,1,ivory,glass)
    }
    drop(x,3.246,1.069,.131)
    for(const j of [-1,1]){
      const a=.944*s
      pin(a,1.29,1.226+.273*j,.191,.034,gold)
      cake(b,a,1.315,1.226+.273*j,.156,1)
    }
    candle(s*2.259,1.268,1.289,.644)
  }
  pin(0,1.438,1.082,.138,.334,brass)
  pin(0,1.629,1.082,.69,.103,gold)
  cake(b,0,1.693,1.082,.562,3)
  // Thin curved ribs leave the confection visible through the bell cover.
  for(const s of sides){
    const r=grid(8,2,(u,v)=>[s*(.638+v*.029)*cos(u*half),2.542+.66*sin(u*half),1.084])
    part(r,0,0,0,1,1,1,ivory,glass)
    bar(s*.651,1.686,s*.651,2.561,1.083,.031,ivory,glass)
    bar(s*.522,1.854,s*.522,2.391,1.436,.017,0xbcc5cf,glass)
  }
  drop(0,3.247,1.082,.104)
  for(const v of [-1,1])box(0,3.774+v*.087,.581,4.611,.08,.282,oak)
  bottleRow(b,0,3.901,.617,4.388,12,.638)
  for(const s of sides)box(2.204*s,2.576,.57,.121,2.551,.244,walnut)
}
function aqua(b){
  const {pin,box,part,sphere,bend,disc,bar,lathe,kit}=b
  sideboard(b,0,0,4.815,4,walnut)
  const water=0x31ede1
  const cap=lathe([[1,0],[1,.175],[.52,.633],[.34,.69],[.16,1],[0,1]],12)
  pin(.542,2.238,1.018,.608,1.574,0x259396,glass)
  for(let j=0;j<9;j++){
    const a=(-.396+j*.099)*PI
    pin(.542+.601*sin(a),2.237,1.018+.602*cos(a),.024,1.48,j%2?water:0x6ca392,j%3?glass:light)
  }
  for(const y of [1.456,3.026])pin(.542,y,1.032,.694,.162,brass)
  part(cap,.542,3.078,1.032,.689,.821,.683,copper,metal)
  for(const s of sides){
    const x=.542+s*.657
    pin(x,2.293,1.035,.047,1.921,gold)
    for(const y of [1.35,1.673,2.846,3.28])pin(x,y,1.035,.092,.117,brass)
  }
  bend([[.542,3.822,1.032],[.481,4.614,1.032],[-.288,4.781,1.023],[-.796,4.199,1.04],[-.804,3.363,1.045]],.073,brass)
  bend([[-.342,2.26,.976],[-.682,2.533,.956],[-.898,3.21,1.013],[-1.537,3.312,1.011],[-1.571,2.677,1.011]],.038,gold)
  for(const [x,j] of [[-.859,.416],[-1.646,.258],[1.822,.314]]){
    sphere(x,1.871+j,1.087,j,j,j,0x2f927e,glass)
    pin(x,2.299+j,1.087,.114,.844,brass)
    pin(x,1.876,1.087,.127,.993,iron)
    pin(x,1.324,1.085,j,.126,brass)
    pin(x,1.847+j,1.085,j*1.021,.076,water,light)
  }
  disc(.542,2.082,1.685,.209,.147,brass)
  disc(.542,2.082,1.771,.159,.046,ivory,0)
  bar(.546,2.074,.64,2.136,1.806,.026,iron)
}

function range(b){
  const {part,box,pin,rim,disc,bar,kit,tongue,lathe}=b
  box(0,.652,1.086,3.886,1.222,1.258,iron,metal)
  for(const s of sides){
    const x=s*.968
    for(const r of [.491,.436,.38])disc(x,.664,1.739,r,.03,r===.436?copper:iron)
    disc(x,.664,1.766,.34,.024,0xf16311,light)
    for(let j=-2;j<=2;j++)box(x+j*.118,.664,1.801,.047,.664*Math.sqrt(1-(j*.367)**2),.028,iron,metal)
    for(const u of [.471,1.713])pin(s*u,1.988,1.515,.046,1.418,brass)
  }
  for(const y of [1.254,1.354,2.78])box(0,y,1.081,4.342,.102,1.391,y===1.354?iron:brass,metal)
  box(0,2.034,.517,3.839,1.249,.123,ebony,stone)
  for(let j=-3;j<=3;j++){
    const h=.564+.573*Math.abs(sin(3.47*j+.25))
    part(tongue,j*.206,1.44,1.053,.213,h,.229,0xf24c15,fire,.14*cos(j))
    part(tongue,j*.206,1.459,1.264,.142,h*.563,.169,0xff8f18,fire,-.186*sin(j))
    disc(j*.222,1.493,1.501,.089,.209,0x472418,wood)
    disc(j*.222,1.507,1.608,.053,.037,0xb6370f,light)
    bar(j*.212-.297,1.471,j*.212+.299,1.613,1.431,.122,0x45231a,wood,.262)
    pin(j*.254,1.586,1.648,.032,.398,iron)
  }
  box(0,1.582,1.64,1.659,.071,.064,iron,metal)
  for(const s of sides){
    const x=s*1.252
    pin(x,1.67,1.031,.318,.542,copper)
    pin(x,1.957,1.031,.356,.043,brass)
    pin(x,2.03,1.031,.086,.131,iron)
    rim(x+s*.323,1.782,1.051,.137,.119,brass,.243)
  }
  const hood=grid(18,8,(u,v)=>{
    const a=u*PI,w=1-Math.sin(v*half)*.553
    return [2.182*w*cos(a),2.871+v*1.139,.482+1.277*w*sin(a)]
  })
  part(hood,0,0,0,1,1,1,0xd17a39,metal)
  for(const [y,r,h,c] of [[3.972,.94,.139,brass],[4.732,.878,1.451,0x774027],[4.182,.92,.086,gold],[5.438,.976,.161,brass],[5.687,.716,.37,iron]]){
    part(b.rod,0,y,.745,r,h,r*.595,c,metal)
  }
  for(const s of sides)part(kit.scrollFillet,-s*.168,2.968,1.743,.896,.594,.051,gold,metal,.204*s,0,s>0?0:PI)
  part(kit.crownMark,0,3.158,1.602,.428,.35,.042,gold,metal)
  pin(0,6.33,.752,.414,1.66,iron)
  for(const y of [5.524,6.197,6.758])pin(0,y,.756,.474,.084,brass)
  for(const a of [-.93,-.5,0,.5,.93]){
    const rivets=Array.from({length:10},(_,i)=>{
      const u=i/10
      return [.891*a*(1-u)+2.048*a*u,3.953-u*1.14,.536+Math.sqrt(1-a*a)*(.562+.646*u*u)]
    })
    b.bend(rivets,.031,brass)
  }
  for(const s of sides){
    part(kit.volute,s*.084,4.335,1.284,.747,.82,.101,gold,metal,0,0,s<0?PI:0)
    for(let j=0;j<5;j++)disc(s*(.075+j*.138),5.013-j*.052,1.255,.034,.036,brass)
    for(const y of [1.427,2.671])box(s*1.713,y,1.628,.071,.112,.319,brass,metal)
  }
  for(const y of [1.427,2.671])box(0,y,1.766,4.181,.043,.048,brass,metal)
  for(let j=-9;j<=9;j++)disc(j*.22,2.772,1.793,.032,.021,gold)
}

function larder(b,left){
  const {box,disc,rim,pin,bar,part,sphere,flask,egg,candle}=b
  sideboard(b)
  for(const s of sides){
    box(2.241*s,2.744,.537,.161,2.942,.176,walnut)
    bar(s*2.166,3.468,s*1.48,3.898,.678,.117,brass)
  }
  box(0,3.993,.838,4.798,.149,.732,oak)
  box(0,4.016,1.213,4.804,.046,.049,gold,metal)
  box(0,3.738,1.069,4.511,.083,.083,brass,metal)
  for(const s of sides)pin(s*2.141,3.846,1.069,.051,.263,brass)
  if(left)bottleRow(b,0,4.074,.942,4.458,13,.597)
  else{
    bottleRow(b,-1.09,4.074,.942,2.291,8,.549)
    for(let j=0;j<3;j++)dishes(b,.361+j*.732,4.074,.852,5+j,.318)
  }
  for(let j=-3;j<=3;j++){
    const x=j*.633,y=2.781+.186*cos(j*2.53)
    rim(x,3.704,1.068,.059,.116,brass,.131)
    if(left){
      const r=.294+.043*cos(j*2.36)
      bar(x-.053,y,x,3.652,1.077,.078,brass)
      disc(x-.032,y,1.109,r,.174,copper)
      disc(x-.032,y,1.202,r*.813,.058,0xad4e26)
      for(const u of sides)disc(x-.032+u*r*.261,y+.667*r,1.248,.018,.039,gold)
      rim(x-.032,y,1.254,r*.862,r*.873,gold)
      disc(x,3.481,1.123,.034,.061,iron)
    }else if(j<0){
      pin(x,3.449,1.087,.043,.479,brass)
      for(let k=0;k<8;k++){
        const u=k%2?1:-1
        part(egg,x+.129*u,3.32-.129*k,1.018+.091*sin(k*2.21),.09,.349,.102,k%3?0x6d773d:green,leaf,.524*u)
        if(k%2)part(egg,x-.047*u,3.27-.131*k,1.182,.072,.222,.082,k%3?0x73883b:green,leaf,-.651*u)
      }
    }else{
      for(let k=0;k<2;k++){
        const u=x+(k?-.105:.111)
        bar(x,3.629,u,y+.187,1.086,.026,ivory)
        sphere(u,y-.112*k,1.076,.122,.447,.156,j%2?0xb03a27:wine,0,.117*(k?1:-1))
        for(const a of [-.286,.286])pin(u,y-.112*k+a,1.079,.108,.046,ivory,0)
        for(const s of sides)bar(u-.066*s,y-.112*k-.287,u+.066*s,y-.112*k+.281,1.211,.017,pale,0)
      }
    }
  }
  for(let j=0;j<3;j++){
    const x=(left?1:-1)*(1.718-j*.718)
    if(left){
      pin(x,1.559,1.129,.314,.491,iron)
      pin(x,1.824,1.129,.342,.071,brass)
      pin(x,1.902,1.129,.062,.101,ebony)
      for(const s of sides)rim(x+.31*s,1.641,1.103,.102,.092,copper)
    }else{
      const z=1.135
      sphere(x,1.506,z,.389,.232,.341,0xe26d4d,0,-.038)
      disc(x,1.492,z+.216,.211,.19,pale)
      disc(x,1.492,z+.323,.166,.044,0xcf453a)
      disc(x,1.536,z+.354,.054,.021,ivory)
      for(let k=0;k<5;k++){
        const a=k*1.257+j*.799
        disc(x+.128*sin(a),1.492+.111*cos(a),z+.348,.013,.016,pale,0)
      }
    }
  }
  box(0,1.297,1.118,4.511,.074,.928,walnut)
  box(left?-1.044:1.044,1.415,1.537,1.981,.228,.087,oak)
  for(let j=0;j<14;j++){
    const x=(left?-1:1)*(.333+.451*(j%4)+.049*sin(j*1.928)),y=1.432+.27*Math.floor(j/7)+.049*sin(j*1.19),z=.884+.193*(j%3)
    sphere(x,y,z,.188,.196,.184,[0x86a036,0xc73820,0xf0b144,0xeae3b8][j%4],leaf)
    part(egg,x+.048,y+.191,z,.079,.149,.052,green,leaf,-.941)
  }
  candle(left?-2.286:2.286,1.27,1.279,.729)
}

export const banquet={
  cellar:b=>cupboard(b),china:b=>cupboard(b,true),
  barrels:b=>barrels(b),trio:b=>barrels(b,true),
  draught(b){
    const {box,bar,part,kit,flask,pin}=b
    sideboard(b,0,0,4.794,3)
    for(const y of [2.266,3.992])box(0,y,.986,4.667,.154,.976,oak)
    for(let j=-1;j<=1;j++){
      const x=j*1.459
      cask(b,x,3.049,1.072,.681,true)
      for(const s of sides){
        box(x+s*.481,2.426,1.066,.219,.266,.946,walnut,wood,-s*.486)
        bar(x+s*.316,1.348,x+s*.714,2.237,.848,.088,brass)
      }
      pin(x,2.463,1.725,.056,.26,brass)
      pin(x,1.469,1.34,.14,.362,brass)
      b.rim(x+.146,1.474,1.341,.09,.102,gold)
      for(let k=-1;k<=1;k++)flask(x+k*.341,1.282,.931,.61+.084*cos(j+k),k?green:wine)
      part(kit.vineCrest,x,4.071,.927,.273,.31,.063,gold,metal)
    }
    for(const s of sides){
      box(s*2.233,2.591,.799,.133,2.848,.486,walnut)
      pin(s*2.225,4.115,.801,.107,.176,brass)
    }
  },
  roseTuns(b){
    barrels(b,true)
    for(const s of sides)roses(b,s*2.065,.621,1.345,1.009,velvet,.151)
  },
  bracedTun(b){
    sideboard(b,0,0,4.742,4)
    cask(b,0,2.572,1.049,1.27,true)
    for(const s of sides){
      b.box(s*.942,1.466,1.098,.486,.386,1.041,oak,wood,-s*.661)
      b.candle(s*2.052,1.271,1.462,.527)
      b.flask(s*1.749,1.271,1.027,.872)
    }
  },
  leftSalon:b=>settle(b,1,true),rightSalon:b=>settle(b,-1,true),
  leftSettle:b=>settle(b,1),rightSettle:b=>settle(b,-1),
  cakes:sugar,cordial:aqua,hearth:range,pans:b=>larder(b,true),hams:b=>larder(b,false)
}

// Freestanding dining islands occupy the same four-cell corners as carts.
// A central stem supports the carousel so the glazed plates can overhang.
function tea(b){
  const {box,pin,sphere,part,kit,candle,flask,disc}=b
  box(0,.018,0,4.853,.018,4.853,velvet,cloth)
  for(const s of sides)for(const k of [2.208,2.314]){
    box(s*k,.039,0,.022,.009,4.655,gold,metal)
    box(0,.039,s*k,4.655,.009,.022,gold,metal)
  }
  const shape=b.lathe([[.65,0],[.68,.14],[.374,.269],[.238,.58],[.292,.79],[.78,1]],11)
  part(shape,0,.033,0,1,1.013,1,walnut,wood)
  pin(0,1.106,0,1.351,.171,brass)
  pin(0,1.137,0,1.372,.092,walnut,wood)
  pin(0,1.209,0,1.353,.06,wine,cloth)
  pin(0,1.268,0,.322,.07,brass)
  for(let j=0;j<4;j++){
    const a=j*half,u=sin(a),v=cos(a)
    const px=(x,z)=>x*v+z*u,pz=(x,z)=>z*v-x*u
    for(const x of [-.458,.458])for(const z of [1.532,2.222])pin(px(x,z),.39,pz(x,z),.067,.673,walnut,wood)
    part(b.cube,1.888*u,.717,1.888*v,1.173,.144,.998,walnut,wood,0,0,a)
    part(b.ball,1.891*u,.821,1.891*v,.64,.14,.566,velvet,cloth,0,0,a)
    part(b.cube,2.273*u,1.246,2.273*v,1.143,1.021,.176,walnut,wood,0,0,a)
    part(b.ball,2.273*u,1.434,2.273*v,.579,.537,.168,wine,cloth,0,0,a)
    part(kit.star,2.437*u,1.473,2.437*v,.143,.196,.049,gold,metal,0,0,a)
    for(const s of sides){
      const x=px(s*.514,1.924),z=pz(s*.514,1.924)
      part(b.cube,x,1.149,z,.134,.148,.871,oak,wood,0,0,a)
      pin(px(s*.514,1.552),.989,pz(s*.514,1.552),.039,.354,brass)
    }
    dishes(b,u,1.239,v,2,.241)
    flask(px(-.368,.691),1.24,pz(-.368,.691),.397,colours[j])
    candle(u*.211,1.298,v*.211,.43+j*.081)
  }
}
function buffet(b){
  const {pin,part,kit,candle,bar}=b
  pin(0,.667,0,1.738,1.267,walnut,wood)
  for(const [y,r] of [[.124,1.84],[.237,1.771],[1.191,1.782],[1.348,1.931]])pin(0,y,0,r,.086,brass)
  pin(0,1.42,0,1.928,.072,wine,cloth)
  for(let i=0;i<12;i++){
    const a=i*PI/6,u=sin(a),v=cos(a)
    pin(1.738*u,.726,1.738*v,.046,1.042,brass)
    if(i%2===0){
      cake(b,1.298*u,1.462,1.298*v,.399,2+i%3)
    }else{
      pin(1.511*u,1.591,1.511*v,.194,.26,brass)
      candle(1.511*u,1.726,1.511*v,.399+.047*i)
    }
    const r=a+.263
    part(kit.moon,1.735*sin(r),.714,1.735*cos(r),.265,.27,.114,gold,metal,.894,0,r)
  }
  urn(b,0,1.458,0,.511,brass)
  roses(b,0,2.571,0,1.412)
}
export const dining={tea,buffet}
