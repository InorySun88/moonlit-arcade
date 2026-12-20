import * as T from './vendor/three.js'
import {PI,tau,sin,cos,tube,grid,join} from './geometry.js'

const sides=[-1,1],quarter=PI/2
const gold=0xf4c172,brass=0xba763c,bronze=0x835034,steel=0xa9becd,iron=0x363342
const oak=0x8a4827,wood=0x5b2e1d,dark=0x2b1719,ivory=0xf0dcba,stone=0x908997
const red=0x941633,claret=0x5a0f22,green=0x347368,ice=0x8ce0ff,ink=0x191725
const hot=new T.Color(3.5,1.14,.18),cold=new T.Color(.12,1.7,1.92),ruby=new T.Color(2.49,.02,.094)

// Revolved parts and curved profiles are shared across instances. Dimensions
// here are local metres, measured from the inside face of the bay towards +z.
const lathe=(points,n=10)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n)
export function trades({kit:k,m,cube,drum,flame,cap},shaft){
  const metal=m.bronze
  // The fire in a full-size hearth needs to read across the room. Small
  // candle flames use the castle's shorter draw distance.
  const hearthFlame=flame.clone().scale(1.12,1,.97)
  const glass=lathe([[0,0],[.15,0],[.15,.45],[.059,.57],[.059,.75],[0,.75]],8)
  const cup=lathe([[0,0],[.16,.015],[.035,.06],[.035,.285],[.166,.37],[.21,.58],[.18,.58],[.12,.4],[0,.37]],8)
  const bowl=lathe([[0,0],[.72,0],[1,.77],[1,1],[.9,1],[.8,.49],[0,.15]],14)
  const jar=lathe([[0,0],[.71,0],[1,.42],[.97,.74],[.57,.87],[.62,.99],[.43,1],[0,.9]],13)
  const tank=lathe([[0,0],[.89,.05],[1,.13],[1,.8],[.88,.91],[.39,.985],[0,1]],14)
  const cauldron=lathe([[0,0],[.91,0],[1,.25],[.94,.41],[.67,.6],[.72,.81],[1,.97],[1,1],[.77,1],[0,.84]],18)
  const sphere=new T.SphereGeometry(1,10,7)
  const hoop=new T.TorusGeometry(1,.059,4,20)
  const cone=new T.CylinderGeometry(1,.089,1,14)
  const spiral=tube(Array.from({length:49},(_,j)=>[cos(j*PI/8),j/48,sin(j*PI/8)]),.081,5,56)
  const elbow=tube([[-1,0,0],[-1,.69,0],[-.91,.94,0],[-.62,1,0],[.66,1,0],[.93,.95,0],[1,.69,0],[1,0,0]],.064,6,15)
  const stream=tube([[0,0,0],[.31,.22,0],[.62,.08,0],[.86,-.32,0],[1,-1,0]],.042,5,9)
  const tooth=join(Array.from({length:32},(_,i)=>cap.clone().scale(.071,.167,.026).translate(0,1,0).rotateZ(i*PI/16)))
  const link=new T.TorusGeometry(.069,.014,3,9).scale(.56,1.49,1)
  const net=join(Array.from({length:17},(_,i)=>{
    const a=(i-8)/9,l=2*Math.sqrt(1-a*a)
    return [cube.clone().scale(.019,l,.03).translate(a,0,0),cube.clone().scale(l,.019,.03).translate(0,a,0)]
  }).flat())
  const robe=grid(18,10,(u,v)=>{
    const a=u*tau,r=(.48-.29*v+.19*Math.exp(-((v-.87)**2)*68))*(1+.119*cos(a*10))
    return [r*sin(a),v+.021*cos(a*5)*(1-v),r*.69*cos(a)]
  },true)
  const ribs=tube([[0,0,0],[-.207,.27,.21],[-.283,.584,.24],[-.131,.807,.089],[.069,.961,-.088],[.257,1,-.169]],.051,7,17)
  const mandible=tube([[0,0,0],[.34,.039,.067],[.706,.147,.106],[1,.392,0]],.052,6,14)
  const jaw=tube([[0,0,0],[.29,-.055,.14],[.78,-.39,.22],[1,-.84,.04]],.063,6,12)
  const horn=tube([[0,0,0],[.32,.08,.11],[.74,.34,.08],[.83,.86,.03],[1,1,0]],.092,7,12)
  const billow=grid(22,4,(u,v)=>[(u-.5)*(.66+.38*v),v+.063*cos(u*tau),.064*sin(u*32)*(1.3-v)])
  const blade=grid(3,16,(u,v)=>[(u-.5)*.31*(1-v**5)+.112*sin(v*8),v,.074*sin(u*PI)])
  const fish=lathe([[0,0],[.19,.1],[.21,.24],[.155,.56],[.044,.8],[.2,1],[0,.95]],7)
  const icepick=grid(8,1,(u,v)=>[(u-.5)*.84,v*.139*sin(u*PI)+.296*sin(u*PI),0])
  const timber=join(Array.from({length:11},(_,i)=>cube.clone().scale(.341,.87,.067).translate((i-5)*.354,.5,0)))
  const cogs=join(Array.from({length:12},(_,j)=>cube.clone().scale(.184,.23,.18).translate(0,1,0).rotateZ(j*PI/6)))
  const corks=join(Array.from({length:20},(_,j)=>drum.clone().scale(.089,.19,.089).rotateZ(j*1.83)
    .translate(.49*sin(2.4*j)*Math.sqrt(j/20),.27-.013*j,.31*cos(2.4*j)*Math.sqrt(j/20))))
  const pin=new T.OctahedronGeometry()
  const crystal=lathe([[0,0],[.72,0],[1,.23],[.934,.76],[0,1]],6).toNonIndexed()
  crystal.computeVertexNormals()
  return ({id,model:a,primary,range:far=44},emit)=>{
    const p=(g,mat,x,y,z,b,h,d,c,rz=0,rx=0,range=far,ry=0)=>{
      if(g===drum&&b<.16&&(h>=.55||mat===m.glow))g=shaft
      emit(g,mat,x,y,z,b,h,d,c,ry,rx,rz,range)
    }
    const metalOrWood=c=>c===wood||c===dark||c===oak||c===ink||c===ivory||c===red||c===claret?m.plain:metal
    const box=(x,y,z,b,h,d,c,r=0,range=far)=>p(cube,metalOrWood(c),x,y,z,b,h,d,c,r,0,range)
    const post=(x,y,z,r,h,c,rot=0)=>p(drum,metalOrWood(c),x,y,z,r,h,r,c,rot)
    const face=(x,y,z,r,c,d=.085)=>p(drum,metalOrWood(c),x,y,z,r,d,r,c,0,quarter)
    const rim=(x,y,z,r,c,size=r)=>p(hoop,metal,x,y,z,r,r,size,c)
    const line=(x,y,X,Y,z,b,c,d=b)=>box((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),b,d,c,Math.atan2(Y-y,X-x))
    const drop=(x,y,z,r,h,c)=>p(k.garnet,m.glow,x,y,z,r,h,r,c,0,0,32)
    const crest=(x,y,z,r,c=gold)=>p(k.vineCrest,metal,x,y,z,r,r*1.17,.047,c,0,0,31)
    const tap=(x,y,z)=>{
      p(drum,metal,x,y,z,.077,.26,.077,brass,0,quarter,26)
      post(x,y-.086,z+.111,.057,.21,gold)
      box(x,y+.107,z+.07,.23,.061,.062,iron)
    }
    function lamp(x,y,z,l=.43){
      post(x,y+.032,z,.14,.08,brass)
      post(x,y+l/2,z,.066,l,ivory)
      p(flame,m.glow,x,y+l+.087,z,.047,.119,.047,hot,0,0,21)
    }
    function flask(x,y,z,c,h=1){
      p(glass,metal,x,y,z,h,h,h,c)
      box(x,y+.247*h,z+.148*h,.197*h,.179*h,.024,ivory,0,22)
      post(x,y+.72*h,z,.075*h,.113*h,brass)
    }
    function dial(x,y,z,r){
      face(x,y,z,r,ivory)
      rim(x,y,z+.049,r,brass)
      for(let i=-2;i<=2;i++){
        const u=i*.92
        box(x+r*.79*sin(u),y+r*.79*cos(u),z+.056,.019,r*.21,.03,ink,-u,24)
      }
      line(x,y,x+.5*r,y+.48*r,z+.083,.042,red)
      face(x,y,z+.094,.058,iron)
    }
    function bench(closed=false){
      for(const s of sides){
        box(2.01*s,.56,1.08,.241,1.11,.99,dark)
        for(const y of [.139,.895])box(2.01*s,y,1.08,.29,.11,1.06,brass)
      }
      box(0,.27,.92,4.38,.16,.65,wood)
      if(closed){
        box(0,.57,1.03,3.87,.99,.94,dark)
        for(let j=-2;j<=2;j++){
          box(.739*j,.59,1.525,.69,.73,.076,wood)
          box(.739*j,.72,1.588,.247,.059,.087,brass)
          if(!j)crest(0,.31,1.6,.23)
        }
      }
      for(let i=-1;i<=1;i++)box(0,1.024,1.065+.39*i,4.58,.19,.377,i?oak:wood)
      for(const s of sides)box(s*2.08,1.027,1.07,.143,.205,1.19,brass)
      box(0,1.062,1.67,4.54,.032,.033,gold)
    }
    function vat(x,y,r,h,c){
      p(tank,metal,x,y,1.022,r,h,Math.min(.55,r),c)
      for(const f of [.13,.22,.78,.88]){
        const size=r*(f===.88?.95:1.02)
        p(drum,metal,x,y+h*f,1.022,size,.079,Math.min(.574,size),brass)
      }
      post(x,y+h,1.022,r*.31,.19,brass)
      crest(x,y+h*.41,1.038+Math.min(.55,r),r*.52)
    }
    function barrel(x,y,r,mark=true){
      face(x,y,1.018,r,wood,1.05)
      for(let j=-3;j<=3;j++){
        box(x+j*r*.242,y,1.552,r*.224,2*r*Math.sqrt(.885**2-(j*.242)**2),.045,j%2?oak:wood,0,28)
      }
      rim(x,y,1.553,r*.952,iron)
      rim(x,y,1.585,r*.908,brass,r*.47)
      if(mark){
        if(id===91||id===42||id===4)p(k.crownMark,metal,x,y-.076*r,1.603,r*.326,r*.292,.041,gold)
        else p(k.moon,metal,x,y+.06*r,1.604,r*.34,r*.34,.07,gold,.81,0,24)
      }else face(x,y+.279*r,1.609,r*.107,red,.048)
      tap(x,y-r*.57,1.624)
    }
    function spool(x,y,r,len){
      post(x,y,1.082,r,len,wood,quarter)
      for(let i=0;i<15;i++)post(x+len*(i-7)/16,y,1.082,r+.024,len*.052,i%2?0xa5794e:0xc3996a,quarter)
      for(const s of sides){
        post(x+s*len/2,y,1.082,r*1.28,.11,iron,quarter)
        post(x+s*(len/2+.067),y,1.082,r*1.16,.053,brass,quarter)
      }
    }
    function grate(x,y,r){
      p(net,metal,x,y,1.012,r,r,1,steel,.37,0,28)
      rim(x,y,1.057,r,brass)
    }
    function openBook(x,y,z){
      for(const s of sides){
        box(x+s*.302,y+.069,z,.624,.099,.74,claret,s*.107)
        box(x+s*.295,y+.132,z,.565,.117,.685,ivory,s*.107)
        for(let i=-2;i<=2;i++)box(x+s*.295,y+.196,z+.103*i,.38-.06*(i===2),.012,.023,wood,s*.107,17)
      }
    }
    function gear(x,y,z,r,n=6){
      p(cogs,metal,x,y,z,r,r,.72,iron)
      rim(x,y,z,r,brass)
      rim(x,y,z+.008,.82*r,iron)
      for(let i=0;i<n;i++)box(x,y,z,1.78*r,.086,.106,i%2?wood:oak,i*PI/n)
      face(x,y,z+.037,r*.251,brass,.236)
      face(x,y,z+.163,r*.127,gold)
    }
    function frame(height,width=1.91){
      for(const s of sides){
        box(width*s,height/2,1.006,.24,height,.47,wood)
        for(const y of [.447,height-.38])box(width*s,y,1.006,.29,.192,.523,iron)
        line(width*s,height-1.012,(width-.963)*s,height,1.064,.18,oak,.205)
      }
      box(0,height,1.031,2*width+.59,.28,.542,oak)
      for(const s of sides)face(width*s,height,1.331,.093,gold)
    }
    function cable(x,bottom,top,z=1.13){
      post(x,(bottom+top)/2,z,.033,top-bottom,iron)
      for(let i=bottom+.05;i<top;i+=.17)p(link,metal,x,i,z,1,1,1,brass,0,0,22)
    }
    function bucket(x,y,contents){
      cable(x,y+1.269,4.14)
      rim(x,y+1.229,1.13,.119,brass,1)
      for(const s of sides)line(x,y+1.19,x+s*.47,y+.749,1.13,.046,iron)
      p(bowl,m.plain,x,y,1.124,.515,.766,.45,oak)
      for(const v of [.087,.527,.702])post(x,y+v,1.124,v<.2?.427:.536,.076,iron)
      if(contents===corks)p(corks,m.plain,x,y+.727,1.131,1,1,1,ivory)
      else{
        post(x,y+.737,1.124,.435,.034,contents)
        drop(x,y+.263,1.621,.084,.228,contents)
      }
    }
    function basin(x,y,r,c=cold){
      p(bowl,metal,x,y,1.076,r,.51,.519,brass)
      p(drum,m.glow,x,y+.46,1.076,r*.866,.031,.414,c)
    }
    function archPipe(x,y,w,h,c){
      p(elbow,metal,x,y,1.01,w,h,.91,c)
      for(const s of sides)post(x+s*w,y,1.01,.098,.147,gold)
    }
    function rod(x,y,X,Y,z,r,c){
      post((x+X)/2,(y+Y)/2,z,r,Math.hypot(X-x,Y-y),c,Math.atan2(x-X,Y-y))
    }
    function key(x,y,l){
      rim(x,y,1.125,.183,brass,.96)
      post(x,y-.121-l*.5,1.124,.046,l,brass)
      for(let i=0;i<3;i++)box(x+.091,y-l-.089+.111*i,1.124,i===1?.18:.3,.067,.109,gold)
    }
    function furnace(x,r,tall=false){
      const c=id===38?gold:id===25||id===62?red:bronze
      p(k.ogive,m.plain,x,.17,.96,1.13*r,2.71*r,.42,ink)
      p(k.archivolt,metal,x,.17,1.37,1.17*r,2.69*r,.65,c)
      p(k.giltRib,metal,x,.17,1.396,1.18*r,2.69*r,.09,gold)
      p(k.slab,m.edge,x,.213,1.115,2.72*r,.32,1.08,iron)
      for(let j=-4;j<=4;j++){
        const l=(.89+.28*cos(j*2.58)-.043*j*j)*r
        p(hearthFlame,m.flame,x+j*.19*r,.41+l*.67,1.129,.21*r,l,.24,hot)
        box(x+j*.235*r,.784,1.48,.048,.86,.064,iron)
      }
      box(x,.948,1.478,2.13*r,.067,.078,iron)
      const bottom=.17+2.12*r
      if(tall)vat(x,bottom,1.33*r,2.73,c)
      else p(k.lampBell,metal,x,bottom,1.02,3.98*r,3.68*r,1.86,c)
      const top=bottom+(tall?2.72:1.07*r)
      post(x,top+.994,.91,.331*r,2.2,iron)
      for(const y of [top+.14,top+1.77])post(x,y,.91,.383*r,.147,brass)
      for(const s of sides){
        box(x+1.19*r*s,1.17*r,1.09,.23*r,2.34*r,.77,iron)
        for(const f of [.32,.87])box(x+1.19*r*s,.23+2.12*r*f,1.09,.29*r,.108,.8,brass)
      }
    }

    if(a==='guardian'){
      // A relief on the existing stair lintel. Even the tips of its fangs
      // are above 4 m, leaving the original stair aperture walkable.
      const patina=0x44746a
      p(k.archivolt,metal,0,3.328,.846,3.146,3.591,.354,bronze)
      p(k.giltRib,metal,0,3.321,.914,3.099,3.579,.189,gold)
      box(0,6.731,.773,6.772,.271,.523,bronze)
      p(sphere,metal,0,6.239,1.003,1.716,1.018,.628,patina)
      p(sphere,metal,0,5.544,1.392,1.067,.563,.612,green)
      p(sphere,metal,0,5.187,1.512,1.316,.221,.459,brass)
      p(k.crownMark,metal,0,6.473,1.634,.467,.541,.078,gold)
      drop(0,6.181,1.743,.148,.311,ruby)
      for(const s of sides){
        const turn=s<0?PI:0
        for(let i=0;i<3;i++){
          p(horn,metal,s*(1.03+i*.364),6.561-i*.253,.99,1.081,1.824-i*.292,1.008,i?patina:brass,0,0,far,turn)
          p(cap,metal,s*(2.096+i*.37),8.399-i*.532,.99,.127,.681,.151,gold,-.593*s)
        }
        p(sphere,metal,s*.861,6.133,1.551,.408,.246,.164,ink,.221*s)
        p(sphere,m.glow,s*.87,6.116,1.681,.207,.131,.093,hot,.221*s)
        p(sphere,metal,s*.866,6.105,1.774,.042,.136,.036,ink,.218*s)
        p(sphere,metal,s*1.107,6.414,1.554,.788,.186,.188,brass,.312*s)
        p(sphere,metal,s*.529,5.644,1.817,.339,.207,.164,bronze,.341*s)
        p(sphere,metal,s*.544,5.678,1.963,.166,.093,.063,ink,.341*s)
        for(let j=0;j<4;j++){
          const x=1.398+.253*j,y=5.771+.069*j
          p(sphere,metal,x*s,y,1.161,.366,.269,.307,j%2?patina:green,.381*s)
          p(cap,metal,s*(.214+.191*j),4.989,1.691,.128,.377,.162,ivory,PI)
        }
        p(cap,metal,1.021*s,4.701,1.658,.204,1.163,.224,gold,PI-.231*s)
        p(jaw,metal,s*.846,5.518,1.693,1.809,1.281,.94,brass,0,0,far,turn)
        p(hoop,metal,2.412*s,4.402,1.787,.375,.462,1.355,gold)
        for(let j=0;j<3;j++)line(1.541*s,5.629,(2.941-j*.19)*s,5.082+j*.562,1.207,.092,brass)
      }
      return
    }

    // Tall stanchions carry the side lamps. Their tenons meet a stone sill.
    p(k.slab,m.edge,0,.119,1.018,4.97,.238,1.51,stone)
    for(const s of sides){
      box(2.25*s,2.224,.732,.182,4.211,.244,dark)
      for(const y of [.43,2.25,4.24])box(2.25*s,y,.73,.244,.109,.281,brass)
      if(primary)p(k.pinnacle,metal,2.25*s,4.31,.732,.157,.442,.158,brass,0,0,24)
      else p(cap,metal,2.25*s,4.496,.732,.143,.331,.15,brass,0,0,24)
    }
    switch(a){
      case 'wine':case 'cup':case 'feast':case 'taps':{
        bench(true)
        if(a==='feast'){
          for(const s of sides){
            const x=s*1.27
            for(let j=0;j<3;j++){
              const r=.61-.115*j,y=1.21+j*.49
              post(x,y,1.08,r,.084,brass)
              for(let i=0;i<7;i++){
                const t=i*tau/7
                p(sphere,m.plain,x+sin(t)*r*.7,y+.143,1.08+cos(t)*r*.7,.119,.124,.117,j===1?ivory:red)
              }
            }
            post(x,1.93,1.08,.047,1.47,gold)
            p(k.lampBell,metal,x,2.61,1.08,1.51,1.1,1.51,brass)
          }
          vat(0,1.12,.531,1.91,green);tap(0,1.64,1.62)
          for(const y of [3.32,4.17]){
            box(0,y,.848,4.49,.11,.78,wood)
            for(let i=-4;i<=4;i++)flask(.417*i,y+.057,.932,i%2?green:claret,.83)
          }
          break
        }
        if(id===47&&a==='cup'){
          for(const s of sides){
            post(s*1.91,2.64,1.05,.098,3.15,brass)
            line(s*1.92,3.58,s*.931,4.71,1.05,.117,gold)
            line(s*.931,4.71,s*.83,3.32,1.05,.036,brass)
            rim(s*.83,3.163,1.05,.166,gold)
            lamp(s*1.53,1.12,1.44,.72)
          }
          p(cup,metal,0,1.584,1.014,4.07,3.42,2.41,gold)
          p(drum,m.glow,0,3.529,1.014,.67,.029,.391,ruby)
          post(0,1.19,1.08,.61,.146,brass)
          break
        }
        if(a==='taps'){
          box(0,3.39,.76,4.57,.137,.25,brass)
          for(let i=-3;i<=3;i++){
            const x=i*.519
            post(x,2.96,1.09,.077,.924,brass)
            p(drum,metal,x,3.37,.918,.081,.52,.081,brass,0,quarter)
            tap(x,2.52,1.221)
            if(id===100){
              flask(x,1.124,1.354,i%2?green:claret,1.42)
              if(i%2)drop(x,2.211,1.34,.034,.147,ruby)
            }else p(cup,metal,x,1.12,1.351,1.02,1.37,1.02,gold)
          }
          for(const s of sides)vat(s*.966,3.446,.63,1.31,id===100?brass:red)
          if(id===41)openBook(1.43,1.12,.795)
          break
        }
        // Production rooms lay bottles down in individual bins. The tasting
        // and measuring stations keep the centre free for samples and records.
        if(a==='wine'&&[4,7,8,13,26,34,41,52,56,60,65,68,72,83,84,89,91,92,97].includes(id)){
          for(let j=0;j<4;j++){
            const y=1.222+j*.753
            box(0,y,1.062,4.55,.112,1.04,oak)
            for(let i=-2;i<=2;i++){
              const x=.838*i
              box(x-.408,y+.41,1.031,.078,.741,.991,wood)
              if(!((j*5+i+id)%7))continue
              for(const s of sides){
                const u=x+s*.165
                p(glass,metal,u,y+.218,.749,1.064,1.081,1.064,j%2?claret:green,0,quarter)
                face(u,y+.218,1.561,.069,brass,.049)
              }
              if((i+id+j)%3)p(glass,metal,x,y+.507,.749,1.044,1.121,1.044,j%2?green:claret,0,quarter)
              box(x,y,1.588,.22,.104,.046,ivory,0,24)
            }
            box(2.061,y+.41,1.031,.078,.741,.991,wood)
          }
          box(0,4.239,1.063,4.547,.146,1.037,oak)
          break
        }
        if(a==='wine'&&[2,5,9,10,16,32,36,40,43,54,61,63,69,71,74,76,78,79,86,96].includes(id)){
          const cool=[9,63,69,71,76,78,79].includes(id)
          for(const s of sides){
            const x=s*1.443
            for(let j=0;j<3;j++){
              const y=1.201+j*.887
              box(x,y,.979,1.421,.123,.829,oak)
              for(let i=-1;i<=1;i++){
                const c=cool?i===0?ice:green:i===0?red:claret
                flask(x+i*.383,y+.062,1.068,c,j===2?1.207:.956)
              }
            }
            box(s*.711,2.582,.941,.131,2.963,.741,wood)
            p(k.giltRib,metal,x,2.633,1.402,.722,1.831,.08,brass)
          }
          openBook(0,1.136,1.212)
          box(0,2.386,1.022,1.396,.132,.819,oak)
          if(cool)dial(0,3.147,1.058,.536)
          else p(cup,metal,0,2.459,1.064,2.161,2.303,2.183,gold)
          break
        }
        const count=id===10?2:3
        for(let j=0;j<count;j++){
          const y=1.12+j*(id===10?1.37:1.013)
          if(j||id===10)box(0,y+(id===10?1.05:-.059),1.032,4.439,.118,.969,wood)
          for(let i=-4;i<=4;i++){
            const x=i*.467
            if(id===39&&!j&&Math.abs(i)<=1){
              if(!i)openBook(0,1.125,1.133)
              continue
            }
            if(a==='cup'){
              if(id===28&&j===1&&i===2){
                post(x,y+.024,1.19,.157,.046,brass)
                post(x,y+.132,1.19,.04,.222,brass)
                for(let z=0;z<3;z++)p(pin,metal,x+.123*cos(z*2),y+.05,1.329+.122*sin(z*2),.091,.048,.065,steel,.45*z)
                continue
              }
              p(cup,metal,x,y+(id===10?.989:0),1.19,.94,1.27,.94,j%2?steel:gold,0,id===10?PI:0)
            }else{
              flask(x,y,1.139,Math.abs(i+j)%3===0?green:j===1?red:claret,.86+.23*cos(i*1.78+j*.36)**2)
              if(id===39&&i%2===0){
                box(x,y+.373,1.31,.196,.28,.03,ivory,.12)
                for(let b=0;b<3+j;b++)box(x-.072+b*.034,y+.36,1.331,.012,.108,.017,ink,.17,16)
              }
            }
          }
        }
        if(id===10)for(const x of [-1.42,0,1.42]){
          p(bowl,metal,x,1.137,1.061,.64,.36,.5,brass)
          p(drum,m.tide,x,1.442,1.06,.571,.03,.439,cold)
        }
        box(0,4.12,1.04,4.594,.16,1.014,oak)
        if(id===28||id===1||id===39)for(let i=-2;i<=2;i++)
          p(k.giltRib,metal,i*.823,3.239,1.51,.409,1.481-.196*Math.abs(i),.146,gold)
        break
      }
      case 'cask':{
        if([8,13,19,22,23,24,25,33,35,37,38,43,50,51,55,57,60,62,66,67,74,86,93].includes(id)){
          // Upright open tuns with removable lids, paddle and brass collars.
          for(const i of [-1,0,1]){
            const x=1.438*i,h=i?1.973:2.817
            p(tank,m.plain,x,.272,1.053,.676,h,.531,wood)
            for(let j=-2;j<=2;j++)box(x+.214*j,.281+h*.467,1.591-j*j*.033,.032,h*.733,.04,oak)
            for(const f of [.118,.318,.776,.88])p(drum,metal,x,.278+h*f,1.049,.691,.094,.559,f>.8?brass:iron)
            p(drum,m.plain,x,.279+h,1.059,.641,.137,.54,oak)
            tap(x,1.176,1.627)
            crest(x,1.436,1.599,.261)
            if(!i)continue
            rim(x,3.093,.913,.569,brass)
            line(x-.376*i,2.233,x+.366*i,4.041,1.029,.083,oak)
            box(x+.367*i,4.042,1.033,.263,.448,.117,wood,-.383*i)
          }
          break
        }
        if([1,3,7,9,11,12,14,17,28,29,32,45,48,53,63,70,73,75,76,77,79,80,82,84,85,89,94,96,98].includes(id)){
          const cold=[70,75,76,77,79,80].includes(id)
          const r=.652
          box(0,.376,1.036,4.483,.269,1.131,wood)
          for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
            const x=(i-1+j*.5)*1.359,y=1.168+j*1.176
            barrel(x,y,r,j===2)
            if(cold&&(!i||i===2-j))p(sphere,m.edge,x,y+.561,1.073,.59,.168,.511,ice)
          }
          for(const s of sides){
            box(1.914*s,.622,1.279,.347,.379,.873,oak,-s*.187)
            line(2.149*s,.712,1.133*s,3.631,.707,.131,iron)
          }
          break
        }
        const large=primary||id===4||id===42||id===47||id===81
        const rows=large?1:2
        for(const s of sides)box(s*1.811,.396,1.059,.327,.32,1.046,wood)
        for(let j=0;j<rows;j++){
          const y=.58+j*1.71
          box(0,y,1.06,4.39,.213,1.14,wood)
          for(let i=-1;i<=1;i++){
            const r=large&&!i?1.013:.682
            barrel(i*(large?1.738:1.421),y+r+.112,r)
          }
        }
        if(large){
          box(0,3.04,.93,4.42,.178,.847,oak)
          for(let i=-4;i<=4;i++){
            if(id===47)p(cup,metal,i*.419,3.13,1.087,.911,1.212,.911,i%2?steel:gold)
            else flask(i*.419,3.13,1.087,i%2?claret:green)
          }
        }
        if(id===91){
          for(const x of [1.26,1.98])box(x,2.399,1.762,.063,4.611,.093,oak)
          for(let j=0;j<11;j++)box(1.62,.31+.393*j,1.779,.77,.061,.067,brass)
        }else if(id===95){
          for(const s of sides){
            rim(s*1.36,.469,1.737,.32,iron)
            for(let j=0;j<3;j++)box(s*1.36,.469,1.721,.594,.048,.086,oak,j*PI/3)
            box(s*1.068,.792,1.627,.38,.187,.3,oak,-s*.16)
          }
        }
        break
      }
      case 'tools':case 'blades':case 'nails':{
        bench(a!=='blades')
        const cold=[44,70,75,76,77,79,80].includes(id)
        box(0,3.837,.721,4.476,.212,.231,oak)
        box(0,2.264,.751,4.385,.108,.144,brass)
        if(a==='nails'){
          for(let j=0;j<3;j++)for(let i=-2;i<=2;i++){
            const x=.799*i,y=1.192+.771*j
            box(x,y,.963,.76,.179,.91,wood)
            for(const s of sides)box(x+s*.357,y+.138,1.017,.059,.224,.736,oak)
            for(let b=-2;b<=2;b++){
              const h=.271+cos(i*4+j*7+b)*.126
              post(x+b*.131,y+.063+h/2,1.19,.027,h,steel)
              post(x+b*.131,y+.063+h,1.19,.067,.052,brass)
            }
            box(x,y+.114,1.422,.768,.208,.062,oak)
            box(x,y+.127,1.46,.271,.129,.041,ivory)
          }
          for(let i=-3;i<=3;i++){
            post(i*.522,4.234,.785,.063,.613,steel)
            post(i*.522,4.556,.785,.138,.102,iron)
          }
        }else if(id===98&&a==='blades'){
          for(const j of [0,1]){
            const y=1.348+j*1.421
            for(const sign of sides){
              post(sign*1.365,y+.531,1.162,.108,1.294,wood,-sign*.093)
              post(sign*1.391,y+1.134,1.162,.147,.141,brass)
            }
            box(0,y+.69,1.154,2.746,.119,.164,oak)
            box(0,y+1.038,1.149,2.813,.039,.049,ivory)
            box(0,y+.076,1.181,2.792,.192,.079,steel)
            for(let i=-12;i<=12;i++)p(cap,metal,i*.101,y-.063,1.181,.055,.098,.029,steel,PI)
          }
        }else for(let i=-3;i<=3;i++){
          const x=i*.571,y=1.412+.169*cos(i*2)
          rim(x,3.872,.954,.105,brass,.739)
          if(a==='blades'){
            if(cold&&(id===77?i===0:i%2)){
              post(x,2.528,1.037,.062,2.111,oak)
              p(icepick,metal,x,3.311,1.04,1,1,1,steel)
              box(x,3.679,1.01,.174,.218,.174,brass)
              continue
            }
            post(x,y+.292,1.007,.076,.674,wood)
            box(x,y+.61,1.007,.51,.095,.173,gold)
            const h=3.937-y-.614
            if(id===56){
              p(blade,metal,x,y+.61,1.04,.91,h,1,brass)
              p(blade,m.glow,x,y+.612,1.079,.626,h*.919,.879,ruby)
            }else{
              box(x,y+.61+h/2,1.049,.265,h,.071,steel)
              for(let j=0;j<12;j++)p(cap,metal,x+.152,y+.694+h*j/12,1.046,.066,.123,.031,steel,-quarter)
              box(x-.173,y+.61+h/2,1.039,.052,h,.094,iron)
            }
          }else{
            const j=(i+3+id)%4
            post(x,2.703,.975,.053,2.071,j===0?iron:oak)
            post(x,1.849,.975,.079,.399,wood)
            if(j===0){
              line(x-.197,3.71,x+.096,2.792,1.05,.067,steel)
              line(x+.197,3.71,x-.094,2.792,1.05,.067,steel)
              face(x,3.089,1.108,.075,gold)
            }else if(j===1){
              box(x,3.488,1.014,.51,.259,.242,iron)
              box(x-.204,3.488,1.014,.108,.301,.25,steel)
            }else if(j===2){
              box(x,3.423,1,.302,.64,.06,steel)
              box(x,3.16,1,.362,.142,.083,iron)
            }else{
              p(cap,metal,x,3.52,.966,.154,.562,.144,brass)
              post(x,3.224,.966,.157,.092,iron)
            }
          }
        }
        if(id===77&&a==='blades'){
          for(let j=-2;j<=2;j++)p(k.slab,metal,j*.736,1.314,1.316,.699,.357,.528,ice)
          for(const s of sides)line(s*.249,1.616,-s*.264,2.667,1.501,.053,steel)
          face(0,2.156,1.574,.086,brass)
        }
        if(a==='tools'){
          box(0,1.198,1.36,3.71,.139,.23,wood)
          for(let i=-4;i<=4;i++)box(i*.4,1.272,1.35,.071,.063,.41,i%2?steel:brass,.044*i)
        }
        break
      }
      case 'hoist':case 'rope':{
        frame(id===17?3.98:4.349)
        if(a==='rope'||id===48||id===6||id===95){
          const y=id===48?1.613:1.38
          spool(0,y,.513,3.638)
          for(const s of sides){
            face(s*1.918,y,1.319,.193,gold)
            line(s*1.45,y+.38,s*1.52,4.16,.917,.067,ivory)
            gear(s*1.437,3.936,1.147,.448,4)
          }
          if(id===29)spool(0,2.795,.438,3.624)
          else if(a==='rope'){
            for(let i=-2;i<=2;i++)for(let j=0;j<3;j++)
              p(hoop,m.plain,.572*i,2.967,1.079+j*.064,.241+.018*j,.66-.037*j,1.206,0xc2996b)
          }else{
            gear(-.536,3.09,1.259,.731)
            gear(.683,3.098,1.253,.399,4)
            line(1.887,1.401,1.304,2.853,1.649,.092,iron)
            post(1.314,2.835,1.65,.086,.45,red,.408)
          }
          break
        }
        if(id===0||id===15){
          for(const s of sides){
            gear(s*1.064,3.281,1.182,.737)
            cable(s*.37,.76,3.33)
            box(s*.37,.688,1.109,.406,.758,.521,iron)
            for(const y of [.39,.98])box(s*.37,y,1.11,.442,.076,.56,brass)
            if(id===15){
              box(s*1.872,2.042,1.301,.277,3.547,.114,0x257b8a)
              for(let i=0;i<13;i++)box(s*1.881,.481+i*.245,1.376,i%3?.153:.314,.036,.036,ivory)
              p(drum,m.glow,s*1.757,1.364,1.404,.046,1.981,.062,cold)
            }
          }
          spool(0,1.293,.391,3.662)
          dial(0,4.312,1.412,.38)
          break
        }
        if(id===17){
          box(0,3.486,1.424,4.423,.248,.236,dark,-.217)
          line(-1.83,1.11,-.151,3.37,1.408,.226,oak)
          gear(1.277,3.151,1.296,.484)
          cable(.937,.933,3.136)
          rim(.937,.809,1.101,.167,brass)
          for(let j=0;j<3;j++)box(-.447,.381+j*.21,1.071,2.527,.184,.713,oak,j*.014)
          break
        }
        for(const s of sides){
          gear(s*1.324,4.239,1.366,.52,5)
          box(s*1.927,1.061,.998,.449,1.631,.688,iron)
          for(const y of [.425,1.668])box(s*1.927,y,1.005,.471,.157,.71,brass)
        }
        if(id===94){
          bucket(-.808,1.834,ruby)
          bucket(.808,.687,cold)
        }else if(id===83){
          for(const s of sides){
            cable(s*.88,1.368,4.16)
            line(s*.88,1.37,0,.467,1.67,.076,brass)
            spool(s*1.375,1.036,.294,.751)
          }
          barrel(0,1.437,.884)
        }else if(id===51||id===84||id===79){
          cable(0,2.182,4.364)
          if(id===84){
            for(let i=0;i<6;i++)post(0,2.361+.313*i,1.128,.062,.088,ivory)
            p(k.lampBell,metal,0,2.111,1.125,1.489,.988,1.489,brass)
            drop(0,1.397,1.132,.321,.755,hot)
            post(0,1.429,1.126,.351,.107,brass)
            // A sounding lamp hangs over an iron-capped, oval wellhead.
            p(bowl,m.edge,0,.186,1.076,1.438,.692,.641,stone)
            p(drum,m.plain,0,.782,1.076,1.284,.023,.536,ink)
            for(const y of [.38,.842])p(hoop,metal,0,y,1.076,y<.5?1.219:1.431,y<.5?.557:.645,1.546,iron,0,quarter)
            for(const s of sides){
              for(let j=0;j<5;j++)face(s*(.113+.246*j),.61,1.689-.024*j*j,.069,brass)
              rod(s*.284,1.423,s*.338,2.088,1.129,.029,bronze)
              rod(.37*s,4.169,1.319*s,3.93,1.186,.041,brass)
              cable(1.324*s,1.416,3.884,1.192)
              post(1.324*s,1.259,1.201,.146,.408,bronze)
            }
            dial(-1.312,2.531,1.338,.349)
            spool(1.283,2.249,.199,.637)
          }else if(id===79){
            for(const s of sides)line(0,2.323,s*.818,1.409,1.121,.065,brass)
            p(k.slab,m.glass,0,1.04,1.091,1.777,.811,.856,ice)
            for(const s of sides)box(.639*s,1.04,1.091,.11,.86,.918,iron)
          }else{
            rim(0,1.924,1.116,.262,brass,1.79)
            basin(0,.251,1.718)
          }
        }else{
          gear(0,4.12,1.296,.42,4)
          bucket(0,1.361,id===89?corks:id===3?hot:cold)
          if(id===3)dial(0,3.064,1.182,.393)
          if(id===30)basin(0,.246,1.39)
          else spool(0,.664,.276,3.446)
        }
        break
      }
      case 'chart':case 'rule':case 'scale':case 'scope':{
        const paper=id===36?0xffe3b5:ivory
        bench(a==='chart')
        if(a==='chart'){
          const night=id===7||id===15||id===26||id===58||id===61||id===76
          box(0,3.361,.647,3.956,2.41,.17,wood)
          box(0,3.363,.739,3.787,2.246,.052,id===40?claret:night?0x254061:paper)
          const c=night?ivory:ink
          for(const s of sides){
            post(1.881*s,3.38,.803,.097,2.591,oak)
            for(const j of sides)post(1.881*s,3.38+1.23*j,.803,.114,.139,gold)
          }
          if(id!==40)for(let i=-2;i<=2;i++){
            const x=.536*i
            if(id!==5)box(x,3.225,.783,.014,1.689,.024,night?steel:brass,0,21)
            box(-.072,3.227+.321*i,.783,3.28,.014,.026,id===5?c:night?steel:brass,0,21)
          }
          if(id===7||id===53||id===0||id===15){
            for(const s of sides){
              box(s*1.15,3.309,.804,.047,1.54,.032,c)
              for(let i=0;i<4;i++)line(s*1.14,4.047,s*(.212+.227*i),2.961,.804,.019,c)
            }
            box(0,2.943,.81,3.327,.067,.032,c)
            for(let i=-6;i<=6;i++)box(i*.24,2.907,.831,.041,.26,.032,c)
            if(id===7)dial(-1.145,3.72,.918,.41)
          }else if(id===5){
            for(let i=-3;i<=3;i++){
              const x=i*.407,y=3.13+.161*Math.round(2.61*sin(i*2))
              face(x,y,.859,.121,ink)
              box(x+.112,y+.269,.85,.032,.56,.049,ink)
              if(i%3===0)line(x+.112,y+.53,x+.277,y+.389,.851,.043,red)
            }
          }else if(id===12){
            for(let i=-10;i<=10;i++)box(i*.148,3.24,.843,.068,.113+1.24*cos(i*.706)**2,.069,i%3?ink:red)
          }else if(id===23){
            for(let i=-1;i<=1;i++){
              const x=i*1.083
              line(x-.21,2.537,x+.22,4.164,.826,.044,wood)
              for(const s of sides)for(let j=-2;j<=2;j++){
                const u=x+j*.079,y=3.34+j*.262
                line(u,y,u+.31*s,y+.226,.844,.063,green)
              }
              face(x-.208,2.59,.864,.131,brass)
            }
          }else if(id===40){
            p(k.moon,metal,0,3.411,.843,.803,.803,.166,gold,.762)
            p(k.crownMark,metal,0,3.266,.859,.431,.469,.063,gold)
            for(const s of sides){
              box(s*1.209,3.36,.851,.248,1.931,.152,gold)
              for(let i=0;i<13;i++)box(1.158*s,2.543+.135*i,.934,i%4?.089:.172,.025,.035,wood,0,22)
            }
          }else if(id===60||id===61){
            if(id===60){
              for(const s of sides)box(-.874+.37*s,3.36,.823,.046,1.48,.042,c)
              for(let i=-2;i<=2;i++){
                const y=3.32+i*.353
                box(-.87,y,.829,.791,.052,.046,c)
                line(-.5,y,1.053,y,.842,.043,i%2?green:red)
                face(1.17,y,.865,.117,i%2?green:brass)
              }
            }else{
              rim(-.998,3.063,.83,.514,ivory,.467)
              line(-.998,3.577,-.998,4.047,.819,.058,c)
              line(-.998,4.047,1.461,4.047,.819,.058,c)
              for(let i=0;i<4;i++)box(.654,2.919+i*.303,.839,1.747,.089,.072,gold,.183)
              for(const s of sides)box(.654+s*.807,3.383,.824,.057,1.317,.052,c)
            }
          }else if(id===26){
            for(const s of sides){
              line(.51*s,3.82,1.037*s,2.591,.814,.033,c)
              line(.591*s,3.636,1.33*s,3.118,.814,.033,c)
              line(.591*s,3.636,.198*s,3.897,.814,.023,c)
              line(1.037*s,2.591,0,2.591,.814,.033,c)
            }
            rim(0,3.87,.821,.346,gold)
          }else if(id===36){
            for(const s of sides){
              for(let j=-1;j<=1;j++)line(.18,3.38,s*1.54,3.288+.918*j,.802,.024,c)
              for(let i=1;i<=3;i++)box(.18+s*.49*i,3.32,.803,.035,.58*i,.023,c)
            }
            face(.18,3.38,.804,.063,red,.056)
          }else if(id===58){
            for(let i=-1;i<=1;i++)for(const s of sides){
              const x=i*1.046
              line(x+.371*s,2.566,x+.182*s,3.646,.817,.038,c)
              line(x+.182*s,3.646,x+.263*s,4.017,.817,.038,c)
              box(x,2.6,.816,.863,.042,.046,c)
            }
          }else if(id===16){
            box(0,3.91,.902,3.39,.172,.277,wood)
            for(let i=-2;i<=2;i++){
              face(i*.568,3.942,1.059,.074,iron,.251)
              key(i*.568,3.839,.82+.16*cos(i*2))
            }
          }else if(id===31||id===38){
            for(let i=-2;i<=2;i++)for(const s of sides){
              const x=.677*i,y=3.34+.482*s
              if(id===31){
                for(const v of sides)box(x+.087*v,y-.227,.816,.133,.39,.054,red,.27*v)
                face(x,y,.867,.229,claret)
                rim(x,y,.923,.177,gold,.501)
                p(k.moon,metal,x,y,.929,.112,.112,.046,gold,i*.569)
              }else{
                box(x,y,.811,.596,.779,.044,i%2?brass:gold,.069*cos(i*3+s))
                p(k.star,metal,x,y,.855,.187,.266,.044,i%2?gold:bronze)
              }
            }
          }else if(id===63){
            for(let i=0;i<4;i++)rim(0,3.32,.819,.311+.171*i,green,.32)
            for(const s of sides){
              line(.824*s,3.319,1.429*s,3.319,.835,.069,c)
              line(1.429*s,3.319,1.429*s,3.319+.737*s,.835,.069,c)
              face(1.429*s,3.319+.737*s,.852,.102,s>0?red:green)
            }
          }else{
            let old=-1.456,h=2.671
            for(let i=1;i<=8;i++){
              const X=i*.351-1.456,Y=3.291+.64*sin(i*1.642+id)
              line(old,h,X,Y,.819,.038,c)
              face(old,h,.826,.059,i%3?red:brass,.036)
              old=X;h=Y
            }
          }
          openBook(0,1.136,1.07)
          if(id===16){
            p(billow,m.plain,-1.727,1.512,1.082,.94,2.841,1,red)
            p(k.crownMark,metal,-1.726,3.266,1.166,.174,.176,.041,gold)
          }else if(id===96){
            for(let i=0;i<4;i++)flask(-1.85+i*.324,1.125,1.271,i%2?claret:green,.86)
            p(cup,metal,1.197,1.119,1.23,1.43,1.638,1.43,gold)
          }else{
            post(-1.32,1.348,1.139,.168,.446,brass)
            for(let i=-2;i<=2;i++)post(-1.32+i*.092,1.744,1.121+i*.047,.024,.64,i%2?ink:oak,-i*.208)
          }
          lamp(1.826,1.112,1.189,.679)
          if(id!==96)for(let i=0;i<3;i++)post(1.13,1.241+(i===2?.169:0),i===2?1.061:.947+.227*i,.113,.81,paper,quarter)
        }else if(a==='rule'){
          for(let i=0;i<6;i++){
            const x=-1.837+.26*i,h=3.6-.22*i
            box(x,1.122+h/2,1.036,.203,h,.124,i%2?gold:ivory)
            for(let j=0;j<h/.164;j++)box(x-.034,1.173+j*.164,1.108,j%3?.058:.135,.021,.03,ink,0,23)
          }
          box(0,3.951,.714,4.592,.151,.298,oak)
          face(.837,3.951,.932,.174,brass,.371)
          rim(.837,3.119,.901,1.027,brass)
          for(let i=0;i<13;i++){
            const b=PI/12*i
            box(.837+.911*sin(b),3.119+.911*cos(b),.932,.041,.198,.061,gold,-b)
          }
          for(const s of sides){
            line(.837,3.971,.837+s*.896,1.151,1.193,.084,steel)
            line(.837,3.971,.837+s*.31,4.687,1.189,.096,brass)
          }
          face(.837,3.971,1.256,.178,gold)
          openBook(.839,1.162,1.346)
        }else if(a==='scope'){
          for(const s of sides)line(0,2.718,s*1.257,1.148,1.194,.117,wood)
          post(0,1.934,.754,.076,1.614,oak)
          rim(0,2.747,1.053,.583,brass)
          face(0,2.747,1.19,.172,brass)
          const angle=id===59?.671:.374
          const lens=(x,l,r,c)=>post(x*cos(angle),3.211+x*sin(angle),1.123,r,l,c,quarter+angle)
          for(const [x,l,r,c] of [[-.921,1.72,.187,wood],[.156,1.09,.276,bronze],[1.031,1.096,.393,brass],
            [1.624,.213,.496,iron],[1.743,.079,.452,ice],[-1.81,.217,.224,brass]])lens(x,l,r,c)
          dial(-1.236,1.591,1.101,.487)
          lamp(1.683,1.13,1.166,.616)
        }else{
          post(0,2.6,1.062,.116,2.924,brass)
          for(let j=0;j<3;j++)post(0,1.187+j*.134,1.062,.499-.112*j,.144,j===1?iron:brass)
          p(k.crownMark,metal,0,4.107,1.15,.573,.511,.119,gold)
          box(0,3.803,1.121,3.482,.119,.158,brass,-.071)
          dial(0,3.819,1.286,.321)
          for(const s of sides){
            const x=s*1.384,y=2.263-.098*s
            for(const j of sides)line(x,3.805-.098*s,x+.528*j,y,1.164,.029,gold)
            p(bowl,metal,x,y-.293,1.153,.552,.326,.469,brass)
            for(let j=-1;j<=1;j++){
              const h=.225+.076*j
              post(x+.268*j,y+h/2,1.153,.107,h,s<0?gold:iron)
              post(x+.268*j,y+h,1.153,.061,.093,gold)
            }
          }
          openBook(-1.142,1.135,1.134)
          for(let j=0;j<4;j++)box(1.42,1.153+j*.079,1.014,.974,.067,.652,j%2?ivory:claret)
          face(1.39,1.291,1.371,.101,red,.049)
        }
        break
      }
      case 'seat':{
        const throne=id===42
        if(throne){
          for(const s of sides)furnace(1.457*s,.553)
        }else{
          p(billow,m.plain,0,.853,.817,3.522,3.564,1.618,claret)
          box(0,4.421,.794,4.49,.146,.169,brass)
          for(const s of sides)box(1.719*s,2.224,.867,.261,4.111,.447,oak)
        }
        for(const s of sides){
          for(const z of [.802,1.553])box(s*.683,.581,z,.133,.836,.149,wood)
          box(s*.686,1.384,1.593,.119,.814,.13,oak)
          box(s*.685,1.661,1.215,.165,.137,1.039,brass)
          face(s*.69,1.667,1.738,.119,gold)
        }
        box(0,.986,1.135,1.531,.193,1.059,wood)
        p(k.slab,m.plain,0,1.173,1.177,1.286,.296,.943,red)
        for(const [d,c] of [[.821,brass],[.77,wood],[.703,red]]){
          p(k.ogive,c===brass?metal:m.plain,0,1.02,.922-d*.751+.539,d,(throne?3.92:2.727)*d,.073,c)
        }
        for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)face(i*.329,1.58+.339*j,.976,.037,gold,.036)
        p(k.crownMark,metal,0,throne?3.216:2.551,1.002,.381,.287,.064,gold)
        if(!throne)for(const s of sides){
          post(1.537*s,.572,1.258,.127,.78,oak)
          post(1.537*s,.966,1.258,.502,.128,oak)
          p(cup,metal,1.537*s,1.038,1.276,1.057,1.171,1.057,gold)
        }
        break
      }
      case 'fire':case 'smoke':{
        if(a==='smoke'){
          for(const s of sides){
            furnace(.976*s,.685)
            barrel(.97*s,3.46,.681,false)
            for(const j of sides)cable(.97*s+j*.42,3.94,4.597)
          }
          box(0,4.613,1.081,4.778,.258,.394,oak)
        }else{
          furnace(0,id===25?.843:1.006,id===25)
          if(id===12){
            for(const s of sides){
              post(s*1.649,1.944,1.024,.147,3.372,brass)
              p(k.trumpet,metal,s*1.622,3.411,.952,1.126,.706,1.1,gold,-s*.311,.281)
              for(let i=0;i<6;i++)post(s*1.644,1.079+.322*i,1.024,.157,.071,ice)
              p(drum,m.glow,s*1.637,2.074,1.172,.069,2.241,.061,cold)
            }
          }else if(id===57){
            p(sphere,metal,0,2.839,1.067,1.369,.968,.63,0xc46c3d)
            for(let j=-2;j<=2;j++){
              const y=2.818+j*.264
              p(drum,metal,0,y,1.079,1.414*Math.sqrt(1-(j*.268)**2),.062,.643,j%2?iron:brass)
            }
            for(let i=-4;i<=4;i++){
              const x=i*.284
              face(x,2.831,1.732,.052,gold)
            }
            dial(0,3.229,1.626,.273)
            for(const s of sides){
              post(s*1.829,1.289,1.089,.143,2.164,bronze)
              archPipe(1.382*s,2.373,.449,1.093,brass)
              for(const y of [.648,2.286])post(s*1.828,y,1.088,.221,.13,brass)
              gear(s*1.804,1.471,1.295,.351,4)
            }
          }else if(id===25){
            for(const x of [1.161,1.961])box(x,2.503,1.63,.097,4.612,.12,iron)
            for(let j=0;j<13;j++)box(1.566,.379+.357*j,1.663,.891,.061,.108,brass)
            post(-1.548,2.476,1.016,.184,4.551,brass)
            dial(-1.55,2.83,1.224,.337)
          }else if(id===38){
            for(let j=0;j<12;j++)box(0,2.534,1.631,1.12,.071,.08,gold,j*PI/12)
            face(0,2.534,1.696,.343,brass,.127)
            face(0,2.534,1.768,.263,gold,.062)
            for(const s of sides){
              box(s*1.767,.743,1.141,.716,.972,.742,wood)
              for(let i=0;i<7;i++)box(s*1.767,1.25+i*.056,1.131,.658,.04,.744,i%2?brass:gold,.037*cos(i*4))
            }
          }else if(id===1||id===16||id===42){
            box(0,2.773,1.136,4.396,.224,.957,dark)
            for(const s of sides)lamp(s*1.653,2.891,1.162,.52)
            if(id===1)for(const s of sides){
              p(jar,metal,s*1.751,.341,1.046,.393,.75,.393,brass)
              rim(s*1.746,1.043,1.042,.379,bronze)
            }
          }else for(const s of sides){
            const x=1.688*s
            const cold=id===21
            vat(x,.247,.487,1.643,cold?0x337898:bronze)
            archPipe(1.149*s,1.936,.546,1.969,brass)
            p(drum,m.glow,x,1.08,1.534,.053,.975,.033,cold?0x7dfbff:0xff681f)
            dial(x,1.638,1.523,.246)
          }
        }
        break
      }
      case 'still':case 'tank':case 'pipes':case 'siphon':case 'coil':case 'prism':{
        if(a==='prism'){
          bench(true)
          const colours=[0xe12757,0xec6517,0xe2c237,0x3ba867,0x2bbdc5,0x5055e8,0x9c3fcd]
          for(let i=0;i<7;i++){
            const x=i*.548-1.644,c=colours[i],y=2.289+i*.22
            flask(x,1.117,1.332,c,.864)
            p(drum,m.glow,x,(y+1.833)/2,1.281,.053,y-1.833,.053,c)
            rod(x,y,x+.482,y+.194,1.281,.11,c)
            post(x,y,1.281,.134,.231,brass)
            drop(x,1.747,1.287,.038,.108,c)
          }
          for(const s of sides)box(.251,2.949+s*.208,1.07,4.196,.079,.103,brass,.386)
          p(pin,metal,1.934,3.938,1.259,.316,.686,.346,ice)
          for(let i=0;i<4;i++)line(-1.984,4.478-.24*i,1.777,3.874,1.18,.022,colours[i*2])
        }else if(a==='pipes'){
          bench()
          box(0,4.311,.91,4.163,.184,.37,iron)
          for(let i=-2;i<=2;i++){
            const x=i*.781,l=1.801+.309*(i%2)
            post(x,4.225-l/2,1.126,.127,l,brass)
            p(drum,m.glow,x,4.225-l/2,1.232,.065,l-.412,.036,id===52?ruby:cold)
            for(const y of [4.15,4.275-l])post(x,y,1.126,.168,.105,gold)
            if(id===52){
              p(cone,metal,x,2.11,1.128,.336,.604,.336,brass)
              flask(x,1.119,1.13,claret)
              drop(x,2.446,1.12,.038,.186,ruby)
            }else{
              dial(x,3.189,1.302,.289)
              gear(x,2.091,1.083,.279,3)
              post(x,1.813,1.111,.053,1.361,brass)
            }
          }
        }else if(a==='siphon'){
          basin(0,.247,2.039)
          vat(0,.732,.425,3.589,0x36788a)
          for(const s of sides){
            const x=s*1.637
            post(x,1.338,1.072,.136,1.269,brass)
            archPipe(.927*s,1.933,.711,1.986,gold)
            p(drum,m.glow,x,1.39,1.197,.071,1.019,.068,cold)
          }
          dial(0,2.601,1.518,.457)
        }else if(a==='coil'){
          basin(0,.244,1.847)
          post(0,2.516,1.021,.42,3.548,iron)
          for(let i=0;i<8;i++){
            const y=1.316+i*.39,r=1.676-.094*i
            p(hoop,metal,0,y,1.02,r, .608,1.54,brass,0,quarter)
            p(hoop,m.glow,0,y-.078,1.02,r-.127,.51,.327,cold,0,quarter)
          }
          for(const s of sides){
            post(s*1.081,2.916,1.005,.077,3.638,brass)
            tap(s*1.081,1.098,1.236)
            drop(s*1.081,.806,1.346,.044,.168,cold)
          }
          p(k.lampBell,metal,0,4.228,1.042,3.392,1.982,1.503,brass)
        }else if(a==='still'){
          bench()
          if(id===60){
            vat(-1.128,1.11,.776,3.624,brass)
            for(let j=0;j<4;j++){
              const y=1.654+j*.758,x=.316+j*.508
              face(-1.128,y,1.558,.215,green)
              rim(-1.128,y,1.603,.219,gold)
              rod(-.439,y,x,y,1.094,.071,brass)
              post(x,(y+1.809)/2,1.094,.048,y>1.81?y-1.809:.201,brass)
              flask(x,1.12,1.105,j%2?claret:green,.808)
            }
            dial(-1.11,4.198,1.377,.293)
          }else{
            const c=id===61?0xb76235:id===19?green:brass
            p(sphere,metal,-.911,2.121,1.043,1.011,.963,.555,c)
            for(const f of [1.331,2.133,2.958])p(drum,metal,-.911,f,1.042,f===2.133?1.031:.586,.118,.568,bronze)
            post(-.911,3.262,1.045,.261,.718,c)
            p(k.lampBell,metal,-.911,3.466,1.049,1.478,1.237,1.449,brass)
            archPipe(.121,3.681,1.033,.88,brass)
            post(1.146,3.146,1.021,.169,1.189,iron)
            p(spiral,metal,1.141,2.373,1.024,.59,1.297,.469,gold)
            post(1.139,2.158,1.023,.072,.454,brass)
            drop(1.139,1.927,1.023,.043,.158,id===61?cold:ruby)
            flask(1.139,1.123,1.02,green,1.138)
            dial(-.91,2.37,1.591,.328)
            tap(-.907,1.731,1.583)
            if(id===61){
              for(let j=0;j<3;j++)flask(-1.93+j*.339,1.117,1.474,j===1?red:green,.633)
              p(k.vineCrest,metal,.373,3.438,.663,.519,.832,.047,brass)
            }else lamp(1.861,1.125,1.317,.56)
          }
        }else if(id===58){
          for(const i of [-1,0,1]){
            const x=i*1.392,h=i?2.803:3.839
            p(cauldron,metal,x,.442,1.037,.651,h,.539,0x476677)
            for(const y of [.428,.619,h+.389])post(x,y,1.032,.662,.124,brass)
            p(drum,m.glow,x,h+.408,1.029,.541,.165,.537,cold)
            dial(x,1.247,1.604,.281)
            p(drum,m.glow,x,(h+2.016)/2,1.513,.038,h-1.247,.052,cold)
          }
          basin(0,.239,2.219)
        }else if(id===62){
          furnace(0,.853,true)
          for(const s of sides){
            vat(1.696*s,.373,.471,1.992,bronze)
            archPipe(1.176*s,2.368,.52,1.158,brass)
          }
          dial(0,3.756,1.604,.462)
        }else{
          const colour=[58,63,69,73,85].includes(id)?0x197286:id===19?oak:id===13?iron:claret
          for(let j=-1;j<=1;j++){
            const h=j?3.462:4.047,x=j*1.403
            vat(x,.271,.631,h,colour)
            if(id===19){
              for(let i=-2;i<=2;i++)box(x+i*.222,1.842,1.595,.021,2.526,.026,dark)
              tap(x,.987,1.64)
            }else if(id===66||id===88){
              p(net,metal,x,1.83,1.608,.444,.446,.53,steel,.73,0,27)
              rim(x,1.83,1.61,.459,gold)
            }else{
              dial(x,h*.709,1.59,.247)
              const g=[69,73,85].includes(id)?cold:ruby
              p(drum,m.glow,x+.315,h*.44,1.51,.06,h*.427,.053,g)
              for(let i=-2;i<=2;i++)box(x+.228,h*.44+i*.22,1.576,.084,.028,.044,ivory)
              tap(x,1.012,1.617)
            }
          }
          if(id===66){
            box(0,3.289,1.602,4.386,.131,.322,iron)
            box(0,3.989,1.733,4.379,.064,.067,brass)
            for(let j=-5;j<=5;j++)box(j*.411,3.641,1.726,.048,.737,.048,brass)
          }else for(const s of sides)archPipe(.724*s,3.76,.688,.987,brass)
        }
        break
      }
      case 'spiral':case 'tide':case 'blood':case 'icefall':{
        const wine=a==='blood',liquid=wine?ruby:cold
        bench(wine)
        if(a==='spiral'){
          p(spiral,metal,0,1.56,1.075,1.471,3.16,.546,0x276280)
          p(spiral,m.glow,0,1.564,1.079,1.404,3.134,.478,cold)
          for(const s of sides)post(1.159*s,2.856,.751,.054,3.47,brass)
          basin(0,1.12,1.856)
        }else if(a==='icefall'){
          for(const j of [0,1]){
            const y=4.692-j*1.599
            box(0,y,.907,4.464,.224,.719,stone)
            box(0,y+.106,1.101,4.598,.192,.919,ice)
            for(let i=-8;i<=8;i++){
              const h=.342+1.192*(.5+.5*sin(i*4.118+j*1.01))
              p(cap,i%3?metal:m.glow,i*.249,y-h*.5,1.197,.165,h,.148,i%2?ice:0x5fa7ce,PI)
            }
          }
          basin(0,1.12,2.014)
        }else if(id===11||id===46){
          for(const s of sides){
            if(id===46){
              p(cup,metal,s*1.056,1.123,1.134,2.41,2.614,2.313,gold)
              p(drum,m.glow,s*1.056,2.614,1.131,.406,.032,.406,ruby)
              for(let j=0;j<4;j++)cable(s*(1.53+.17*j),3.018+j*.124,4.301)
              box(0,4.39,1.051,4.687,.189,.247,brass)
            }else{
              post(s*1.223,2.788,1.009,.088,3.304,brass)
              line(s*1.22,3.31,s*.486,4.644,1.011,.096,gold)
              lamp(s*1.747,1.146,1.349,.892)
            }
          }
          if(id===11){
            p(jar,metal,0,2.281,1.011,.795,2.027,.55,red)
            for(const y of [2.388,4.131])post(0,y,1.014,.553,.123,brass)
            box(0,3.304,1.55,.203,1.328,.079,gold)
            box(0,2.309,1.039,2.499,.154,.229,brass)
            tap(0,2.239,1.011)
            drop(0,1.857,1.111,.076,.303,ruby)
            basin(0,1.114,.752,ruby)
          }else flask(0,1.12,1.01,red,3.52)
        }else if(id===97){
          post(0,2.641,1.061,.18,2.99,brass)
          for(let i=0;i<3;i++){
            const y=1.13+i*1.079,r=1.861-.638*i
            basin(0,y,r,ruby)
            for(const s of sides){
              p(stream,m.glow,0,y+1.476,1.139,r*.795,1.028,.986,ruby,0,0,far,s<0?PI:0)
              p(sphere,m.glow,.778*s*r,y+.521,1.13,.096,.077,.111,ruby)
            }
          }
          p(k.wineDrop,m.glow,0,4.637,1.061,.169,.418,.169,ruby)
        }else{
          const n=id===9?5:3
          box(0,4.28,.73,4.286,.209,.346,bronze)
          for(let j=0;j<n;j++){
            const x=(j-(n-1)*.5)*4.12/n,y=3.21+.491*sin(j*2.175)
            if(id===85)rod(0,4.21,x,y,1.063,.142,brass)
            else post(x,(y+4.321)/2,1.072,.156,4.36-y,brass)
            face(x,y,1.111,.217,brass,.398)
            p(drum,m.glow,x,(y+1.581)/2,1.294,.093,y-1.531,.078,liquid)
            for(let i=0;i<3;i++)p(pin,m.glow,x+(i-1)*.09,1.699+.16*cos(j*i*2),1.273,.059,.119,.068,ice)
            if(id===73||id===10)basin(x,1.13,.611)
          }
          if(id!==73&&id!==10)basin(0,1.131,2.083)
          if(id===44)for(const s of sides){
            post(s*1.913,2.532,1.642,.038,2.782,oak,-s*.128)
            box(s*1.769,1.486,1.654,.424,.54,.064,steel,-s*.128)
            rim(s*2.081,4.03,1.635,.141,brass)
          }
        }
        break
      }
      case 'robe':{
        const hood=id===26
        box(0,4.397,.938,4.47,.151,.265,brass)
        for(let i=-1;i<=1;i++){
          const x=1.374*i,h=hood?2.256:i?2.793:3.26,y=hood?1.321:.491
          post(x,.317,1.106,.462,.159,wood)
          post(x,2.164,1.06,.056,3.669,brass)
          p(robe,m.plain,x,y,1.08,1.21,h,1.169,i?hood?0x296577:claret:red)
          if(hood){
            p(sphere,m.plain,x,y+h,1.111,.395,.541,.321,i?0x296577:claret)
            p(sphere,m.plain,x,y+h-.028,1.292,.298,.417,.18,ink)
          }else{
            p(sphere,m.plain,x,y+h+.089,1.075,.197,.232,.207,wood)
            p(k.crownMark,metal,x,y+h*.699,1.323,.184,.211,.036,gold)
          }
          for(const s of sides)line(x,y+h*.936,x+s*.417,y+h*.58,1.336,.049,brass)
          p(hoop,metal,x,y+h*.587,1.081,.412,.284,.47,brass,0,quarter)
          drop(x,y+h*.807,1.37,.076,.173,hot)
        }
        if(hood)for(let i=-2;i<=2;i++){
          face(i*.756,.828,1.121,.344,i%2?claret:0x3f5c6a,1.059)
          face(i*.756,.828,1.649,.129,wood)
        }
        break
      }
      case 'flute':case 'wick':case 'wax':{
        bench(a!=='wick')
        if(a==='flute'){
          for(let i=-5;i<=5;i++){
            const x=i*.353,h=3.048-.334*Math.abs(i),y=1.619+h
            post(x,1.619+h/2,.917,.133,h,id===5?brass:green)
            for(const t of [y,y-.139,1.793])post(x,t,.917,.163,.062,gold)
            for(let j=0;j<4;j++)face(x,y-.342-.184*j,1.043,.043,ink,.043)
          }
          for(const y of [1.581,2.201])box(0,y,.777,4.277,.141,.256,wood)
          for(let i=0;i<2;i++){
            const z=1.235+.228*i
            post(0,1.234,z,.089,3.481,i?ivory:oak,quarter)
            for(let j=-3;j<=3;j++)post(j*.513,1.239,z,.101,.034,brass,quarter)
          }
          if(id===82)for(const s of sides)p(k.trumpet,metal,s*1.381,3.063,.951,1.157,.875,1.124,brass,-s*.392,.231)
        }else if(a==='wick'){
          for(const y of [4.523,3.181]){
            box(0,y,.956,4.589,.151,.472,oak)
            for(let i=-6;i<=6;i++){
              const x=i*.301,h=.828+.23*cos(i*2.321+y)
              post(x,y-.211,1.132,.021,.449,ivory)
              post(x,y-.291-h/2,1.124,.078,h,id===22?brass:ivory)
              p(cap,m.plain,x,y-.338-h,1.124,.081,.139,.079,ivory,PI)
            }
          }
          if(id===22){
            p(hoop,metal,0,1.401,1.14,1.283,.476,.912,brass,0,quarter)
            for(let i=-3;i<=3;i++)post(.367*i,1.281,1.11,.09,.314,brass)
            for(const s of sides)line(1.391,1.172,1.874+s*.151,1.886,1.365,.047,steel)
          }else for(let j=-1;j<=1;j++)basin(1.341*j,1.12,.612,id===18?0xffd4a0:0x8ceeed)
        }else{
          for(let j=0;j<3;j++){
            const y=1.226+j*.676,z=1.488-j*.412
            box(0,y,z,4.227,.201,.414,wood)
            if(j)for(const s of sides)box(s*1.927,(y+1.138)/2,z,.109,y-1.131,.239,brass)
            for(let i=-5;i<=5;i++)lamp(i*.365,y+.099,z,.227+.181*cos(i*2.576+j)**2+j*.119)
          }
          box(0,4.599,.891,4.569,.123,.184,brass)
          for(let j=-1;j<=1;j++){
            const x=j*1.387
            post(x,4.394,.947,.029,.413,bronze)
            p(k.lampBell,metal,x,4.01,.964,1.204,.797,1.22,brass)
            post(x,3.464,.964,.314,.088,brass)
            for(const s of sides)post(x+s*.297,3.738,.962,.024,.569,brass)
            lamp(x,3.477,.975,.307)
          }
        }
        break
      }
      case 'seal':case 'keys':case 'crown':case 'fissure':{
        bench(a!=='fissure')
        if(a==='keys'){
          for(const y of [2.755,4.328]){
            box(0,y,.878,4.466,.172,.342,wood)
            for(let i=-3;i<=3;i++){
              const x=i*.534
              face(x,y,1.023,.061,gold,.386)
              if(id===78&&y>4){
                box(x,y-.613,1.124,.441,.801,.086,ivory,.04*i)
                post(x,y-.176,1.133,.021,.334,brass)
                face(x,y-.748,1.198,.096,red)
                for(let j=0;j<3;j++)box(x,y-.328-.074*j,1.18,.274,.019,.041,ink)
              }else key(x,y-.117,.74+.214*sin(i*5.148))
            }
          }
          if(id===78){
            for(const s of sides){
              box(s*.989,1.7,1.177,1.464,1.159,.888,oak)
              for(const t of sides)box(s*.989+t*.503,1.731,1.183,.116,1.244,.919,iron)
              box(s*.989,1.941,1.626,1.469,.071,.048,brass)
              face(s*.989,1.824,1.65,.128,red)
            }
          }else{
            for(const s of sides){
              box(s*1.431,1.494,1.396,.825,.745,.387,iron)
              face(s*1.431,1.593,1.598,.143,gold)
              box(s*1.431,1.423,1.605,.129,.287,.041,gold)
              face(s*1.431,1.597,1.659,.088,ink)
            }
            openBook(0,1.113,1.103)
          }
        }else if(a==='crown'){
          for(const y of [1.369,1.719])p(hoop,metal,0,y,1.066,1.251,.548,1.307,gold,.086,quarter)
          for(let j=-3;j<=3;j++){
            const x=.37*j,h=1.512-.163*Math.abs(j),d=.14*cos(j*2.02)
            p(cap,metal,x,1.645+.5*h,1.406,.291,h,.115,gold,d)
            p(pin,m.glow,x,1.931,1.492,.087,.191,.077,ruby)
          }
          rim(0,3.183,.842,1.534,brass)
          p(k.crownMark,metal,0,3.321,1.007,.784,.701,.056,gold)
          for(const s of sides)lamp(s*1.751,1.127,1.37,.763)
        }else if(a==='fissure'){
          for(const s of sides){
            const x=1.07*s
            p(k.slit,m.glass,x,1.113,.929,.904,3.703,.069,ice,-s*.08)
            p(k.archivolt,m.edge,x,1.093,1.081,.941,3.716,.362,stone,-s*.08)
            p(k.tracery,m.edge,x,1.137,1.024,.879,3.75,.081,steel,-s*.08)
          }
          let x=.066,y=4.822
          for(let i=0;i<9;i++){
            const X=sin(i*4.72)*.264,Y=y-.414
            line(x,y,X,Y,1.208,.082,ice)
            if(i%3===1)line(x,y,x+.646,y+.38,1.209,.054,ice)
            x=X;y=Y
          }
          p(hoop,metal,.261,2.66,1.377,1.276,1.098,1.274,brass,.31,.238)
          for(let j=-4;j<=4;j++)p(pin,m.edge,j*.442,1.276,1.091,.21,.272,.225,stone,j*.61)
        }else{
          if(id===92){
            for(const s of sides){
              box(s*.788,1.416,1.109,.247,.612,.798,oak)
              box(s*.824,1.708,1.117,.631,.094,.838,brass,s*.439)
            }
            barrel(0,2.646,1.269)
          }
          else{
            const wax=id===31||id===43
            box(0,3.691,.687,4.534,.256,.262,wood)
            box(0,2.257,.687,4.534,.178,.262,wood)
            p(k.escutcheon,metal,0,1.542,.973,1.398,3.159,.227,gold)
            p(k.escutcheon,m.plain,0,1.65,1.022,1.282,2.944,.173,claret)
            face(0,3.165,1.197,1.03,wax?red:iron,.397)
            rim(0,3.165,1.414,1.016,brass)
            rim(0,3.165,1.407,.889,gold)
            p(k.moon,metal,0,3.165,1.447,.661,.661,.297,gold,.619)
            drop(.188,3.01,1.503,.124,.312,ruby)
            if(id===99)for(const s of sides){
              for(let j=0;j<4;j++){
                box(s*1.768,1.81+j*.733,1.03,.749,.094,.654,oak)
                flask(s*1.768,1.876+j*.733,1.039,j%2?claret:green,.793)
              }
              key(s*.731,2.48,.681)
            }
            if(wax)for(const s of sides){
              box(1.608*s,1.203,1.299,1.074,.161,.698,wood)
              for(let j=0;j<3;j++){
                const x=s*(1.291+j*.314)
                post(x,1.349,1.28,.149,.142,brass)
                post(x,1.68,1.28,.058,.546,wood)
                p(sphere,m.plain,x,1.949,1.279,.11,.147,.11,red)
              }
            }
            if(id===31){
              for(let i=0;i<4;i++)box(0,1.155+i*.073,1.076,1.334,.062,.767,ivory)
              box(0,1.786,1.319,1.209,.699,.109,ivory)
              for(const s of sides)line(0,1.723,s*.591,2.109,1.395,.024,oak)
              face(0,1.735,1.432,.138,red,.049)
              p(k.crownMark,metal,0,1.714,1.462,.074,.081,.019,gold)
            }else{
              openBook(0,1.116,1.251)
              face(0,1.287,1.628,.109,red)
            }
          }
          if(id!==99)for(const s of sides)lamp(s*1.619,1.121,.797,.975)
        }
        break
      }
      case 'jars':case 'resin':case 'fish':{
        bench()
        if(a==='jars'){
          box(0,3.712,.972,4.588,.175,.884,wood)
          for(const j of [-1,0,1]){
            const s=j*1.287,h=j?1.427:1.93,tilt=id===51?j*.189:0,lid=s-h*sin(tilt)
            p(jar,metal,s,1.171,1.024,.595,h,.521,id===51?green:claret,tilt)
            p(robe,m.plain,lid,1.051+h,1.027,1.066,.296,1.154,ivory,tilt)
            post(lid,1.186+h,1.025,.368,.086,brass,tilt)
            crest(s,1.478,1.542,.272)
            p(jar,metal,s,3.8,.987,.43,.788,.413,oak)
          }
          if(id===51)p(drum,m.tide,0,1.309,1.078,2.134,.078,.537,cold)
          if(id===74)for(const s of sides){
            post(1.945*s,2.413,1.511,.036,2.54,oak)
            box(1.94*s,3.657,1.509,.41,.101,.137,brass)
            for(let j=-2;j<=2;j++)box(s*1.94+j*.091,3.768,1.509,.035,.204,.056,iron)
          }
        }else if(a==='resin'){
          p(cauldron,metal,0,1.129,1.062,1.095,.871,.547,bronze)
          p(drum,m.glow,0,1.958,1.059,.877,.096,.444,hot)
          for(const s of sides){
            line(s*2.127,4.411,0,3.429,1.047,.194,wood)
            for(let j=0;j<6;j++){
              const x=(j*.28+.153)*s,y=3.437+Math.abs(x)*.467
              line(x,y,x+s*.58,y+.66,1.013,.063,oak)
              for(let i=0;i<4;i++)line(x+s*.11*i,y+.133*i,x+s*(.021+.105*i),y+.336+.148*i,1.024,.081,green)
              drop(x,y-.779+.24*sin(j*4.87),1.091,.091,.752-.24*sin(j*4.87),hot)
            }
            for(let j=0;j<3;j++)face(s*1.602,1.311+j*.39,1.109,.201,oak,1.112)
          }
        }else{
          for(const y of [3.119,4.643]){
            box(0,y,.986,4.58,.148,.283,wood)
            for(let j=-4;j<=4;j++){
              const x=j*.461,h=.987+.257*cos(j*2.18+y)
              post(x,y-.16,1.139,.028,.286,ivory)
              p(fish,metal,x,y-.297-h,1.149,1,h,.847,j%2?steel:0x6c8e99,j*.023)
              face(x,y-h+.019,1.319,.04,ink)
              for(let i=0;i<3;i++)box(x,y-.298-h*(.46+.116*i),1.302,.139,.031,.033,ivory,-.361)
            }
          }
          box(0,1.207,1.073,2.014,.157,.774,oak)
          box(.451,1.339,1.041,.748,.077,.292,steel)
          box(-.221,1.344,1.041,.602,.112,.144,wood)
          for(const s of sides){
            p(bowl,metal,s*1.51,1.121,1.146,.443,.317,.431,brass)
            p(cap,m.plain,s*1.51,1.529,1.147,.393,.319,.393,ivory)
          }
        }
        break
      }
      case 'timber':case 'hoop':case 'screw':case 'saw':case 'fan':case 'wheel':case 'bellows':{
        if(a==='timber'){
          if(id===34){
            for(let i=-1;i<=1;i++){
              const r=i?.59:1.031,x=i*1.611,y=i?1.14:2.024
              face(x,y,1.039,r,dark,1.029)
              face(x,y,1.56,r*.93,0xce8750)
              for(let j=1;j<=6;j++)rim(x+j*.013,y,1.608,.139*j*r,wood,.352)
              line(x-.181,y-.114,x+.191,y+r*.66,1.633,.038,wood)
            }
            for(const s of sides){
              line(.41*s,2.816,1.449*s,4.339,1.034,.229,wood)
              for(let j=0;j<3;j++)line((.741+j*.258)*s,3.301+.387*j,s*(1.423+.211*j),3.309+j*.42,1.027,.104,oak)
            }
            box(0,.614,.963,2.52,.714,.821,wood)
          }else{
            for(let j=0;j<5;j++)box(0,.35+j*.203,1.123,4.146+.18*cos(j*5),.195,1.054,j%2?oak:wood)
            for(const s of sides)box(s*1.647,.751,1.131,.111,1.107,1.103,iron)
            if(id===90||id===17){
              for(const s of sides){
                box(s*1.337,3.511,1.085,2.177,.511,.582,wood,s*.282)
                for(let j=0;j<4;j++)box(s*(.249+.011*j),3.013+j*.114,1.08,.31+.154*sin(2*j),.092,.447,oak,.266*s)
                box(s*1.789,3.638,1.102,.138,.574,.634,iron,s*.282)
                line(1.983*s,1.178,.811*s,3.279,.953,.226,oak)
              }
            }else if(id===78){
              for(let j=0;j<2;j++)for(let i=0;i<3-j;i++){
                const x=(i-1+.5*j)*1.336,y=1.928+1.128*j
                box(x,y,1.045,1.29,1.102,1.039,oak)
                for(const s of sides){
                  box(x+.46*s,y,1.041,.074,1.118,1.104,iron)
                  box(x,y+.457*s,1.621,1.267,.139,.077,wood)
                }
                box(x,y,1.597,.447,.617,.045,ivory,-.19*i)
                face(x,y-.204,1.64,.154,red)
                crest(x,y-.204,1.697,.091)
              }
            }else if(id===23){
              for(let j=0;j<3;j++)for(let i=0;i<5-j;i++){
                const x=(i-2+.5*j)*.779,y=1.744+.672*j
                face(x,y,1.076,.392,dark,1.083)
                face(x,y,1.61,.335,0xe0a86e)
                for(const r of [.128,.259])rim(x+.029*cos(i),y,1.666,r,oak,.411)
                line(x,y,x+.217*sin(i*2),y+.238,1.682,.021,wood)
              }
            }else if(id===30||id===32){
              for(const s of sides)box(1.413*s,2.671,.872,.163,2.877,.451,iron)
              for(let j=0;j<4;j++)for(let i=-3;i<=3;i++){
                const x=i*.561,y=1.515+j*.592+(id===32?1:-1)*(.214-.038*i*i)
                box(x,y,1.161,.594,.22,.688,j%2?oak:wood,(id===32?-1:1)*i*.135)
                if(Math.abs(i)===2)box(x,y,1.173,.091,.241,.733,brass,(id===32?-1:1)*i*.135)
              }
            }else{
              p(timber,m.plain,0,1.211,.871,1,2.74,3,wood)
              for(const y of [1.68,3.346])box(0,y,1.017,4.32,.194,.24,oak)
              if(id===5){
                for(let j=0;j<6;j++){
                  const y=1.594+j*.374
                  post(0,y,1.277,.097,3.28-j*.147,j%2?ivory:brass,quarter)
                  for(let i=-2;i<5;i++)face(i*.208,y,1.371,.037,ink,.042)
                }
                for(const s of sides)box(s*1.073,2.532,1.361,.088,2.251,.123,brass)
              }else{
                for(let i=-4;i<=4;i++){
                  const x=i*.391,y=2.568+.097*cos(i*3),a=id===25?.095*i:0
                  box(x,y,1.264,.314,2.124,.243,i%2?oak:0xd8894a,a)
                  face(x-.873*sin(a),y+.873*cos(a),1.396,.048,iron)
                }
                for(const s of sides)box(0,2.514+.613*s,1.44,4.086,.119,.159,id===25?brass:iron)
              }
            }
            if(id===90){
              for(const s of sides){
                // Split grain, pegs and hooked iron straps on the failed joint.
                line(s*.361,3.209,s*1.161,3.496,1.387,.063,ink,.018)
                line(s*.74,3.336,s*1.199,3.301,1.387,.037,ink,.018)
                line(s*.311,3.117,s*.901,3.213,1.387,.027,ink,.018)
                box(s*.856,3.388,1.097,.123,.55,.652,iron,.282*s)
                for(const u of [.856,1.789])for(const v of sides)
                  face(s*(u-.04*v),3.386+(u-.856)*.271+v*.142,1.446,.051,brass)
                for(let j=0;j<3;j++){
                  const len=.277+.46*sin(4.73*j+s)**2
                  p(cap,m.plain,s*(.384+.122*j),3.063-.415*len,1.176,.046,len,.049,oak,PI+s*.171)
                }
              }
              box(0,1.578,1.354,2.076,.311,.077,steel,.089)
              for(let i=-9;i<=9;i++)p(cap,metal,i*.099,1.369+i*.0089,1.356,.059,.114,.04,steel,PI+.089)
              rim(1.136,1.681,1.362,.224,oak,1.831)
            }
          }
        }else if(a==='hoop'){
          if(id===30){
            frame(4.368)
            for(let i=0;i<4;i++)rim(0,2.256,1.012+i*.088,1.853-i*.231,i%2?brass:iron)
            for(let i=0;i<8;i++)box(0,2.242,1.167,.117,3.669,.182,oak,i*PI/8)
            face(0,2.254,1.229,.301,brass,.349)
          }else{
            for(let j=0;j<2;j++){
              const y=.373+j*2.024
              box(0,y,1.083,4.499,.197,1.089,wood)
              for(const s of sides)for(let i=0;i<4;i++){
                p(hoop,metal,1.009*s,y+.156+i*.225,1.091,.94,.543,1.099,i%2?iron:brass,0,quarter)
                if(!i)for(const a of sides)box(1.012*s+a*.813,y+.791,1.122,.074,1.441,.162,oak)
              }
              p(elbow,m.plain,0,y+.343,.687,1.981,1.306,2.351,oak)
            }
          }
        }else if(a==='screw'){
          frame(4.343)
          box(0,.687,1.049,4.341,.264,1.179,oak)
          const dual=id===8||id===35||id===100
          for(const i of dual?sides:[0]){
            const x=i*.89
            post(x,3.334,1.047,.181,2.899,iron)
            p(spiral,metal,x,2.584,1.052,.198,1.584,.196,gold,0,0,27)
            gear(x,4.381,1.391,.412,4)
          }
          box(0,2.487,1.057,3.393,.291,.852,oak)
          if(id===35){
            for(let j=-6;j<=6;j++)box(j*.186,1.441,1.441-.014*j*j,.17,1.29,.153,j%2?wood:oak,-.016*j)
            for(const y of [.964,1.836])p(hoop,metal,0,y,1.026,1.236,.487,.737,iron,0,quarter)
          }else if(id===100||id===89){
            if(id===100){
              p(bowl,metal,-1.314,.827,1.041,.49,.476,.467,bronze)
              p(drum,m.glow,-1.314,1.263,1.043,.426,.041,.398,ruby)
              rod(-1.321,1.267,-1.728,2.05,1.209,.048,oak)
            }
            for(let j=id===100?-1:-3;j<=3;j++){
              const x=j*.424
              flask(x,.821,1.093,j%2?claret:green,1.298)
              post(x,2.117,1.104,.109,.53,brass)
              post(x,1.886,1.099,.069,.181,oak)
            }
          }else{
            p(tank,m.plain,0,.827,1.074,1.34,1.292,.488,wood)
            for(const y of [1.019,1.791,2.062])p(drum,metal,0,y,1.067,1.372,.122,.519,brass)
            tap(0,1.119,1.607)
            if(id===8){
              for(let j=-6;j<=6;j++)p(sphere,m.plain,j*.183,2.198,1.273,.128,.124,.13,j%2?red:claret)
              basin(0,.247,.664,ruby)
            }
          }
        }else if(a==='bellows'){
          for(const s of sides){
            const x=.989*s
            post(x,.492,1.046,.748,.317,wood)
            for(let j=0;j<7;j++){
              const r=.791-.047*j
              p(cone,m.plain,x,.792+j*.376,1.089,r,.341,.421,red)
              p(cone,m.plain,x,1.043+j*.376,1.089,r,.33,.421,claret,PI)
              p(drum,metal,x,.936+j*.376,1.089,r,.065,.428,brass)
            }
            post(x,3.449,1.042,.242,.559,bronze)
          }
          archPipe(0,3.709,.991,.878,brass)
          dial(0,4.443,1.178,.346)
        }else{
          const fan=a==='fan',saw=a==='saw',y=saw?2.284:2.449
          if(saw){
            for(const s of sides)line(0,y,s*1.391,.618,.792,.181,wood,.341)
            post(0,y,1.036,.144,.903,brass,0)
            face(0,y,1.09,1.53,steel,.167)
            p(tooth,metal,0,y,1.09,1.492,1.497,1.651,steel)
            rim(0,y,1.192,1.369,iron)
            for(let i=0;i<8;i++)face(1.09*cos(i*PI/4),y+1.09*sin(i*PI/4),1.189,.144,iron,.04)
            gear(0,y,1.263,.73,4)
            gear(1.59,3.702,1.216,.529,4)
            line(-.804,3.541,1.302,4.152,1.17,.074,wood)
            line(1.15,1.386,2.022,3.421,1.17,.071,wood)
            for(const s of sides)box(1.58*s,.413,1.051,.429,.352,.926,wood)
            box(0,.653,1.07,4.427,.235,1.146,wood)
          }else{
            rim(0,y,.97,1.824,iron)
            rim(0,y,1.306,1.776,brass)
            for(let j=0;j<12;j++){
              const t=j*PI/6
              if(fan){
                p(k.slab,metal,-.944*sin(t),y+.944*cos(t),1.074,.521,1.343,.112,j%2?brass:steel,t+.277,.161)
              }else{
                line(0,y,-1.728*sin(t),y+1.728*cos(t),1.029,.106,wood)
                box(-1.726*sin(t),y+1.726*cos(t),1.139,.451,.18,.656,j%2?wood:oak,t+.34)
              }
            }
            gear(0,y,1.387,.476,4)
            if(fan){
              for(const s of sides)line(0,y,1.814*s,.321,.851,.223,oak)
            }else{
              box(0,4.692,.971,4.519,.358,.711,wood)
              for(let j=-3;j<=3;j++)p(drum,m.glow,.102*j-1.64,2.561,1.548,.043,3.973,.047,cold)
              basin(0,.234,2.102)
            }
          }
        }
        break
      }
      case 'crane':{
        const iceLoad=id===75
        post(-1.572,2.356,1.02,.226,4.317,bronze)
        for(let i=0;i<3;i++)post(-1.572,.307+i*.172,1.021,.554-i*.084,.159,iron)
        line(-1.564,1.673,-.098,3.488,1.071,.281,brass)
        line(-.098,3.488,1.439,4.467,1.071,.247,brass)
        line(-1.562,4.367,1.433,4.49,.926,.093,iron)
        for(const [x,y,r] of [[-1.562,1.683,.458],[-.098,3.498,.31],[1.452,4.484,.337]])gear(x,y,1.242,r,4)
        cable(1.331,2.487,4.217)
        if(iceLoad){
          for(const s of sides)line(1.331,2.535,1.331+.664*s,1.866,1.105,.049,brass)
          p(k.slab,metal,1.33,1.359,1.093,1.468,1.147,.813,ice)
          for(const s of sides)box(1.331+s*.451,1.356,1.07,.112,1.185,.886,iron)
          spool(-.583,1.011,.411,1.183)
          box(-.588,.5,.984,1.548,.54,.851,oak)
        }else{
          flask(1.32,.716,1.126,red,2.461)
          rim(1.313,2.534,1.112,.257,brass)
          basin(-.246,.238,.797,ruby)
          archPipe(-.45,1.364,.916,1.338,gold)
          drop(.461,1.001,1.021,.044,.217,ruby)
        }
        break
      }
      case 'jaw':case 'ribs':{
        const bone=id===68?0x857572:ivory
        if(a==='jaw'){
          bench(true)
          for(const s of sides){
            cable(1.324*s,3.66,4.827)
            p(jaw,m.plain,0,4.151,1.079,2.197,1.208,1.093,bone,0,0,far,s<0?PI:0)
            p(mandible,m.plain,0,2.801,1.061,2.176,1.095,1.131,bone,0,0,far,s<0?PI:0)
            for(let i=1;i<=12;i++){
              const f=i/13
              const x=.162+1.919*f,h=.476-.184*f
              p(cap,m.plain,s*x,2.805+.349*f*f+h/2,1.068,.046,h,.056,bone)
            }
            p(sphere,m.plain,.151*s,3.867,1.09,.289,.391,.297,bone)
            face(s*.259,3.94,1.351,.082,ink)
            lamp(1.742*s,1.128,1.26,.657)
          }
          p(cap,m.plain,0,3.354,1.116,.219,1.092,.184,bone,PI)
          box(0,4.811,.941,4.439,.176,.716,wood)
          for(const s of sides)box(s*.821,1.381,.796,.103,.541,.163,wood)
          box(0,2.031,.881,2.686,1.036,.211,oak)
          box(0,2.031,1.011,2.535,.907,.101,ivory)
          for(const s of sides){
            p(mandible,m.plain,0,2.037,1.103,1.101,.589,.251,ink,0,0,far,s<0?PI:0)
            line(0,1.714,s*1.096,2.266,1.10,.023,ink)
          }
          openBook(0,1.124,1.152)
        }else{
          const boat=id===14,well=id===37
          if(boat){
            for(let i=0;i<4;i++){
              const r=1.047+.296*i,y=.476+i*.145
              box(0,y,1.127,r*2,.134,.729,i%2?oak:wood)
              for(const s of sides)line(r*s,y,2.175*s,1.359+i*.107,1.104,.137,oak,.464)
            }
            for(const s of sides){
              box(s*.715,.324,1.162,.207,.202,1.013,iron)
              p(pin,metal,s*1.502,1.383,1.487,.161,.329,.185,red)
            }
          }else{
            box(0,.373,1.081,4.461,.266,.989,stone)
            basin(0,.492,1.182,well?cold:ruby)
            if(well){
              box(0,4.682,.99,4.537,.179,.273,wood)
              bucket(0,1.24,cold)
              p(sphere,m.plain,0,3.821,1.186,.556,.43,.348,bone)
              for(const s of sides)face(s*.243,3.912,1.468,.117,ink)
              p(cap,m.plain,0,3.417,1.416,.249,1.016,.257,ivory,PI)
            }else{
              p(bowl,m.edge,1.392,.474,1.289,.51,.738,.47,stone)
              rod(1.344,1.014,1.944,2.122,1.296,.15,stone)
              for(let i=-4;i<=4;i++)p(pin,m.plain,i*.235,.99+.118*sin(i*7),1.131,.21,.358,.18,ink,i*.923)
            }
          }
          const n=9
          let X,Y
          for(let i=0;i<n;i++){
            const u=i/(n-1),x=-1.748+u*3.471
            const h=boat?3.011-2.081*u+.34*cos(u*PI):3.51-1.218*Math.abs(u*2-1)
            const y=boat?1.037:.493,rot=boat?-.041:-(u-.5)*.309
            if(!well||Math.abs(x)>.61){
              p(ribs,m.plain,x,y,.998,1.418,h,1.626,bone,rot)
              if(!boat)p(ribs,m.plain,x,y,1.048,1.076,h*.982,1.57,bone,rot,0,far,PI)
            }
            const tx=x+.356-h*sin(rot),ty=y+h*cos(rot)
            if(i)rod(X,Y,tx,ty,.762,.076,bone)
            if(boat)p(sphere,m.plain,tx,ty,.761,.119,.118,.118,bone)
            X=tx;Y=ty
          }
          if(boat)for(const s of sides)box(s*1.721,.509,1.34,.459,.144,.851,iron)
        }
        break
      }
      case 'dragon':{
        // Bronze inspection mask on the north cistern. The matching full
        // relief over the stair is built on the actual landing, below.
        basin(0,.279,1.933,cold)
        for(const s of sides){
          vat(s*1.643,.334,.461,2.438,green)
          archPipe(s*1.146,2.831,.499,1.143,brass)
          p(horn,metal,s*.327,2.42,1.194,1.026,1.319,.712,green,0,0,far,s<0?PI:0)
        }
        p(k.escutcheon,metal,0,1.074,.924,.988,2.117,.277,bronze)
        p(k.escutcheon,metal,0,1.165,1.113,.909,1.954,.271,green)
        p(k.crownMark,metal,0,2.244,1.194,.46,.468,.104,gold)
        face(0,1.771,1.177,.377,brass,.348)
        face(0,1.771,1.38,.232,ink)
        p(drum,m.glow,0,1.25,1.473,.106,1.083,.084,cold)
        break
      }
      case 'trays':case 'sieve':case 'funnel':case 'sand':case 'salt':case 'coal':case 'frost':{
        bench(a!=='sand')
        if(a==='funnel'){
          box(0,4.401,.943,4.642,.166,.34,wood)
          for(let i=-1;i<=1;i++){
            const x=i*1.38,r=id===87?.541+.117*i:.591,y=3.067+.138*i
            for(const s of sides)cable(x+s*r*.821,y+.384,4.327)
            p(cone,metal,x,y,1.113,r,.971,r*.84,brass)
            p(hoop,metal,x,y+.466,1.112,r,r*.841,1.149,gold,0,quarter)
            if(id===54)p(billow,m.plain,x,y-.417,1.408,r*1.68,.92,.79,ivory)
            post(x,y-.681,1.108,.063,.386,brass)
            drop(x,y-1.011,1.108,.041,.186,ruby)
            flask(x,1.129,1.109,green)
          }
        }else if(a==='sieve'){
          box(0,4.174,.789,4.519,.16,.274,wood)
          for(const s of sides){
            const x=s*(id===88?.838:1.012)
            box(x,4.109,.968,.118,.264,.331,brass)
          }
          if(id===88){
            grate(0,3.043,1.482)
            for(const s of sides)for(let j=0;j<3;j++)p(billow,m.plain,s*1.776,1.21+j*.884,1.041,.586,.749,1,ivory)
          }else{
            for(const s of sides){
              grate(s*1.012,3.221,.901)
              for(let i=0;i<4;i++)p(hoop,metal,s*1.031,1.21+.131*i,1.114,.867,.476,.816,brass,0,quarter)
            }
          }
        }else if(a==='trays'){
          for(let j=0;j<5;j++){
            const y=1.119+.642*j
            box(0,y,.961,4.294,.113,.941,oak)
            for(let i=-1;i<=1;i++){
              const x=i*1.379
              p(bowl,m.plain,x,y+.057,1.051,.645,.197,.43,wood)
              for(let a=-3;a<=3;a++)p(pin,m.plain,x+a*.14,y+.246,1.051,.165,.092+.087*cos(j+a),.32,a%2?0x77ab72:0xcacda1)
            }
          }
          for(const s of sides)post(s*2.06,2.932,1.04,.084,3.79,iron)
        }else if(a==='sand'){
          for(let i=0;i<5;i++){
            const x=-1.634+.807*i,h=.53+.481*i
            box(x,1.125+h/2,1.024,.817,h,.911,wood)
            for(let j=0;j<4;j++)box(x,1.11+h*(.16+j*.214),1.499,.799,h*.183,.066,[ink,stone,oak,ivory][j])
            for(let j=0;j<5;j++)p(pin,m.edge,x+(j-2)*.158,1.117+h,1.082,.17,.176+.085*sin(j*2.111+i),.258,j%2?ivory:stone)
          }
          line(-2.111,1.669,2.199,4.224,.802,.234,brass)
          box(0,1.262,1.562,4.436,.212,.359,iron)
          box(0,1.371,1.566,4.197,.027,.254,ice)
        }else if(a==='frost'){
          if(id===79){
            for(let j=0;j<6;j++){
              const r=1.271-.17*j
              p(k.slab,metal,0,1.403+j*.449,1.083,r*1.761,.414,.839,ice,j*.043)
            }
            p(cap,metal,0,4.172,1.053,.529,1.112,.45,ice)
            for(const s of sides){
              box(s*1.726,2.888,1.002,.79,2.154,.069,ivory)
              for(let j=0;j<4;j++)box(s*1.716,2.427+j*.261,1.052,.582-.088*j,.027,.021,iron)
              line(s*1.717,3.591,s*1.428,2.223,1.059,.031,ink)
            }
          }else{
            const snow=id===44
            for(let j=0;j<2;j++)for(let i=-2;i<=2;i++){
              const x=.766*i,y=1.486+j*.681
              if(id===76&&j===1&&i===1)continue
              p(k.slab,metal,x,y,1.086,.731,.65,.816,snow?0xd6e7ff:ice,id===76?i*.039:0)
              if(id===76)line(x-.182,y+.324,x+.196,y-.326,1.498,.022,iron)
              if(snow&&j)p(sphere,m.plain,x,y+.328,1.079,.479,.201,.431,ivory)
            }
            box(0,4.281,.948,4.526,.162,.344,bronze)
            for(let j=-7;j<=7;j++){
              const h=.507+.422*cos(j*2.529)
              p(cap,metal,j*.269,4.186-h/2,1.036,.153,h,.167,ice,PI)
            }
          }
        }else if(id===55){
          // Twin wooden feed bins flank the millstone. The open trough
          // beneath the axle holds the fine blue salt.
          face(0,3.397,.768,1.056,stone,.69)
          rim(0,3.397,1.111,1.042,iron)
          for(let i=0;i<8;i++)box(0,3.397,1.121,1.912,.021,.038,iron,i*PI/8)
          face(0,3.397,1.131,.214,bronze,.237)
          line(0,3.397,.56,3.017,1.307,.097,iron)
          face(.56,3.017,1.422,.069,wood,.274)
          for(const s of sides){
            box(s*.774,2.473,.702,.143,2.731,.131,wood)
            box(s*.77,2.062,.732,.291,.147,.201,brass)
            const u=s*1.559
            p(bowl,m.plain,u,1.121,1.064,.629,.729,.541,oak)
            for(const h of [1.314,1.789])p(hoop,metal,u,h,1.064,h<1.5?.526:.621,h<1.5?.456:.545,1,brass,0,quarter)
            for(let i=-3;i<=3;i++)p(pin,m.edge,u+i*.135,1.828,1.086,.218,.286-.042*Math.abs(i),.292,i%2?ice:ivory,i*.46)
            rod(u,1.899,u+s*.369,3.112,1.112,.047,oak)
            box(u+s*.054,2.076,1.106,.361,.392,.154,steel,-s*.28)
            rim(u+s*.403,3.233,1.11,.137,brass)
          }
          p(cone,metal,0,2.168,.979,.389,.373,.306,brass)
          for(let i=-1;i<=1;i++)p(drum,m.glow,i*.038,1.901,.981,.018,.195,.017,0x70c6d9)
          box(0,1.201,1.161,1.732,.171,1.012,wood)
          for(const z of [.691,1.636])box(0,1.386,z,1.788,.287,.089,brass)
          for(let i=-5;i<=5;i++)p(pin,m.edge,i*.146,1.502,1.161,.174,.417-.052*Math.abs(i),.386,i%3?0x70ccde:ivory,i*.116)
        }else if(id===86){
          // Raw faceted wine crystals behind a tray of graded specimens.
          box(0,1.209,.924,3.141,.233,.825,iron)
          for(let i=-4;i<=4;i++){
            const h=2.183-.248*Math.abs(i)+.156*cos(i*3.964)
            const color=[0x63c7bd,0x893054,0x501f42,0xa43054,0xb45380][Math.abs(i)]
            p(crystal,m.plain,i*.249,1.213,.887,.211,h,.259,color,-.129*i,0,far,i*.861)
            p(crystal,m.glow,i*.255,1.249,1.152,.076,h*.661,.077,i%2?0x853255:0x376c77,-.154*i,0,26)
          }
          for(const s of sides){
            const u=1.891*s
            flask(u,1.127,1.155,s===1?green:claret,1.464)
            box(u,3.267,.719,.086,1.662,.206,brass)
            post(u,2.466,1.017,.349,.079,brass)
            box(u,2.534,.852,.372,.169,.217,bronze)
            p(hoop,metal,u,2.636,1.031,.321,.305,.911,brass,0,quarter)
            p(glass,metal,u,2.504,1.016,1.174,1.173,1.074,s===1?red:green)
            box(u,2.673,1.179,.209,.141,.037,ivory)
          }
          box(0,1.288,1.523,1.943,.346,.366,wood)
          for(let i=-2;i<=2;i++){
            const x=i*.361
            box(x,1.476,1.531,.317,.051,.301,brass)
            p(crystal,m.plain,x,1.487,1.517,.132,.436-.068*Math.abs(i),.13,i%2?green:claret,i*.13)
            box(x,1.304,1.714,.154,.108,.027,ivory)
          }
          box(0,4.046,.699,4.49,.201,.211,wood)
          face(0,4.127,.827,.768,iron,.137)
          p(k.moon,metal,0,4.118,.911,.632,.632,.177,gold,.721)
        }else if(id===68){
          // A stone mortar beneath the hanging stock of dry bone.
          p(bowl,m.edge,0,1.119,1.081,1.059,1.078,.633,stone)
          for(const y of [1.288,2.101])p(hoop,metal,0,y,1.081,y<2?.84:1.061,y<2?.504:.631,1.214,brass,0,quarter)
          for(let i=-4;i<=4;i++)p(pin,m.plain,i*.189,2.172,1.039,.246,.314+.078*sin(i*1.92),.354,i%2?ink:iron,i*.842)
          rod(.341,2.119,1.198,3.734,1.307,.116,stone)
          p(sphere,m.edge,.397,2.221,1.299,.237,.29,.226,stone)
          box(0,4.371,.868,4.431,.21,.344,wood)
          for(let i=-3;i<=3;i++){
            const x=i*.479,y=3.951-.114*cos(i*2.389)
            cable(x,y,4.362,.922)
            rod(x-.097,y-.831,x,y,.921,.073,ivory)
            for(const s of sides)for(const j of [0,1])
              p(sphere,m.plain,x+.067*s-.097*j,y-.831*j,.921,.088,.111,.084,ivory,0,0,26)
          }
          for(const s of sides){
            const x=s*1.617
            p(bowl,metal,x,1.122,1.081,.473,.491,.436,bronze)
            for(let j=-2;j<=2;j++)p(pin,m.plain,x+j*.127,1.62,1.089,.145,.172,.199,s>0?ink:ivory,j*.739)
          }
        }else if(id===93){
          // Two removable ash pans and a grated bed of banked coals.
          box(0,2.747,.624,4.077,2.886,.299,iron)
          for(const s of sides){
            box(1.963*s,2.69,.96,.217,3.121,.818,stone)
            for(const y of [1.393,2.964,4.011])box(1.967*s,y,.969,.268,.104,.84,bronze)
            const x=.841*s
            box(x,1.473,1.106,1.516,.621,.987,ink)
            for(const y of [1.233,1.674])box(x,y,1.621,1.536,.086,.078,bronze)
            box(x,1.461,1.692,.55,.081,.12,brass)
            for(let j=-3;j<=3;j++)p(pin,m.edge,x+.186*j,1.818,1.18,.187,.208+.088*cos(j*2.827),.34,s===1?stone:iron,.487*j)
          }
          box(0,4.22,.961,4.358,.209,.791,wood)
          for(const y of [2.241,2.953])box(0,y,1.148,3.751,.122,.872,iron)
          box(0,2.391,1.142,3.446,.199,.584,red)
          for(let i=-8;i<=8;i++){
            const x=.201*i
            p(pin,m.glow,x,2.51,1.184,.189,.221+.118*cos(i*1.791),.264,i%3?0xbd4617:hot,i*.479)
            p(pin,m.plain,x,2.749,1.164,.176,.162,.23,ink,i*.771)
            if(i%3===1||i%4===-2)drop(x,2.558,1.388,.061,.226,hot)
            if(i%2===0)post(x,2.604,1.533,.052,.706,iron)
          }
          for(let i=-5;i<=5;i++)box(i*.293,3.56,.917,.184,1.086,.221,ink,.072)
          for(const y of [3.279,3.909])box(0,y,1.097,3.682,.087,.151,brass)
          for(const s of sides){
            const x=s*1.917
            rim(x,3.783,1.437,.122,brass)
            rod(x,3.681,x-.354*s,1.669,1.699,.052,oak)
            box(x-.338*s,1.786,1.712,.417,.451,.069,steel,-s*.185)
            face(x,3.842,1.497,.053,brass,.403)
          }
        }
        break
      }
      default:throw new Error('Unknown cellar fitting '+a)
    }
    return (id===25&&a==='fire'||id===62&&a==='tank')?6.82:5.58
  }
}
