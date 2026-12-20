import * as T from './vendor/three.js'
import {tongue} from './cellar-workshop.js'
import {PI,tau,sin,cos,tube,grid,join} from './geometry.js'

const sides=[-1,1],quarter=PI/2
const gold=0xf4c172,brass=0xba763c,bronze=0x835034,copper=0xbf632e,steel=0xa9becd,iron=0x363342
const oak=0x8a4827,wood=0x5b2e1d,dark=0x2b1719,ivory=0xf0dcba,stone=0x908997
const red=0x941633,claret=0x5a0f22,green=0x347368,ice=0x8ce0ff,ink=0x191725
const hot=new T.Color(3.5,1.14,.18),cold=new T.Color(.12,1.7,1.92),ruby=new T.Color(2.49,.02,.094)

// Revolved parts and curved profiles are shared across instances. Dimensions
// here are local metres, measured from the inside face of the bay towards +z.
const lathe=(points,n=10)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n)
export function trades({kit:k,m,cube,drum,flame,cap},shaft){
  const metal=m.bronze
  const bell=lathe([[.08,0],[.163,.19],[.196,.428],[.278,.717],[.424,.944],[.613,1.096],
    [.601,1.17],[.529,1.17],[.357,.954],[.218,.681],[.145,.376],[.079,.12]],16)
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
  // A raked cutting edge with gullets between teeth and a turned arbor.
  const sawEdge=new T.Shape()
  for(let i=0;i<28;i++)for(const [u,r] of [[0,1.475],[.187,1.738],[.81,1.51]]){
    const a=tau*(i+u)/28
    if(i===0&&!u)sawEdge.moveTo(r,0)
    else sawEdge.lineTo(r*cos(a),r*sin(a))
  }
  const sawBlade=new T.ExtrudeGeometry(sawEdge,{depth:.098,bevelEnabled:false})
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
      cable(x,y+1.269,4.356)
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
    function bands(x,y,z,r,h,c=brass){
      for(const t of sides){
        p(drum,metal,x,y+t*h*.5,z,r,.091,Math.min(r,.629),c)
        for(let j=-3;j<=3;j++){
          const a=j*.381
          face(x+.998*r*sin(a),y+t*h*.5,z+Math.min(r,.629)*cos(a),.041,gold,.049)
        }
      }
    }
    function furnace(x,r,tall=false){
      const c=id===38?gold:id===25||id===62?red:bronze
      p(k.ogive,m.plain,x,.17,.96,1.13*r,2.71*r,.42,ink)
      p(k.archivolt,metal,x,.17,1.37,1.17*r,2.69*r,.65,c)
      p(k.giltRib,metal,x,.17,1.396,1.18*r,2.69*r,.09,gold)
      p(k.slab,m.edge,x,.213,1.115,2.72*r,.32,1.08,iron)
      for(let j=-4;j<=4;j++){
        const l=(.975+.351*cos(j*2.58)-.031*j*j)*r
        p(tongue,m.flame,x+j*.19*r,.419,1.082,.214*r,l,.236,0xeb4616,.119*sin(j))
        p(tongue,m.flame,x+j*.159*r,.442,1.287,.124*r,.641*l,.133,0xffac31,-.164*cos(j))
        p(k.slab,metal,x+j*.189*r,.411,1.199,.113,.097,.178,j%3?bronze:iron,j*.188)
        face(x+j*.207*r,.414,1.318,.094,j%3?bronze:ink,.273)
        if(j%2)face(x+j*.209*r,.431,1.461,.061,red,.053)
        box(x+j*.235*r,.784,1.48,.048,.86,.064,iron)
      }
      for(const y of [.502,.961])box(x,y,1.478,2.13*r,.067,.078,iron)
      for(const s of sides){
        // A stone jamb with separately cast bronze straps and hinge pins.
        for(let j=0;j<6;j++){
          const a=j*.221
          box(x+s*(1.067-.077*j*j*.18)*r,(1.246+.2*j)*r,1.411,.247*r,.184*r,.238,bronze,s*a*.54)
          face(x+s*(1.069-.077*j*j*.18)*r,(1.244+.2*j)*r,1.553,.039,gold)
        }
        post(x+s*.941*r,.812,1.546,.039,.847,brass)
        post(x+s*.941*r,1.22,1.546,.069,.161,gold)
      }
      box(x,.207,1.534,2.81*r,.178,.381,iron)
      box(x,.234,1.742,2.73*r,.041,.049,brass)
      rim(x,2.246*r,1.507,.167,brass)
      crest(x,2.179*r,1.549,.121)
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
        // Paired cage lights hang clear of the stair on the brow beam.
        const x=s*3.091
        post(x,5.817,1.411,.044,1.888,bronze)
        box(x,6.794,1.065,.334,.148,1.044,brass)
        for(let j=0;j<5;j++)rim(x,5.144+j*.298,1.424,.117,j%2?brass:gold)
        p(cap,metal,x,4.922,1.431,.491,.527,.487,patina)
        drop(x,4.388,1.429,.247,.727,hot)
        for(const u of sides)post(x+.299*u,4.387,1.429,.046,.579,brass)
        for(const y of [4.109,4.672])post(x,y,1.431,.413,.094,gold)
        drop(x,3.971,1.431,.102,.288,ruby)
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
          post(0,1.427,1.036,.37,.292,claret)
          for(const [y,r] of [[1.589,.681],[1.696,.509],[2.192,.23],[2.372,.25],[2.529,.269],[2.831,.712],[3.412,.854],[3.538,.871]])
            p(drum,metal,0,y,1.019,r,.071,Math.min(.541,r),brass)
          for(let j=-3;j<=3;j++){
            const x=.223*j,d=1.029+.493*Math.sqrt(1-(j*.26)**2)
            p(pin,metal,x,3.206,d,.094,.144,.069,j%2?red:green)
            line(x,3.242,x*.573,2.839,d,.037,gold)
          }
          for(const s of sides){
            const x=s*1.051
            p(hoop,metal,x,3.131,1.041,.317,.424,1.483,brass,-s*.416)
            line(s*1.871,3.47,s*.914,2.114,.866,.073,gold)
            for(const y of [1.203,1.471,3.469,3.733,4.128])post(s*1.912,y,1.051,.148,.102,gold)
            p(k.scrollFillet,metal,s*.686,3.683,1.071,.939,.413,.068,brass,0,0,far,s>0?0:PI)
          }
          box(0,4.579,1.026,1.997,.157,.114,brass)
          p(k.crownMark,metal,0,4.379,1.117,.413,.438,.123,gold)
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
          if(id===100){
            for(const s of sides){
              const x=1.977*s
              post(x,2.488,1.032,.128,2.798,copper)
              archPipe(1.47*s,3.763,.508,1.527,brass)
              for(const y of [1.561,2.131,3.458,3.771])post(x,y,1.027,.193,.107,gold)
              gear(x,2.441,1.23,.257,3)
              dial(s*.959,4.136,1.618,.268)
              bands(s*.966,4.046,1.016,.643,.694)
            }
            rod(-1.949,2.908,1.904,2.908,1.125,.093,bronze)
            for(let j=-3;j<=3;j++){
              const x=j*.519
              post(x,2.849,1.121,.137,.168,gold)
              face(x,2.798,1.193,.078,j%2?red:green)
              box(x,1.195,1.643,.339,.131,.078,brass)
            }
            p(k.crownMark,metal,0,4.986,.964,.297,.261,.119,gold)
            rod(-1.121,4.914,1.122,4.914,.961,.064,brass)
          }
          if(id===41){
            openBook(1.43,1.12,.795)
            box(0,1.157,1.368,3.941,.056,.694,copper)
            for(let j=-3;j<=3;j++){
              const x=.52*j
              box(x,3.144,1.199,.284,.263,.047,ivory)
              for(let k=0;k<=Math.abs(j);k++)box(x-.079+k*.052,3.141,1.233,.021,.116,.019,ink)
              rim(x,1.702,1.488,.139,j%2?copper:brass)
              face(x,2.719,1.268,.109,brass)
              line(x,2.716,x+.207,2.928,1.315,.051,gold)
              face(x+.21,2.921,1.346,.069,red)
              if(j%2)drop(x,2.108,1.322,.041,.106,ruby)
            }
            for(let k=-10;k<=10;k++)box(k*.183,1.199,1.589,.052,.027,.211,iron)
          }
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
          if(cool){
            box(0,2.787,.971,.247,.797,.213,brass)
            dial(0,3.147,1.058,.536)
          }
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
              if(id===28&&((j===1&&i===2)||(!j&&i===-3)||(j===2&&i===-1))){
                post(x,y+.024,1.19,.157,.046,brass)
                post(x,y+.132,1.19,.04,.222,brass)
                for(let z=0;z<3;z++)p(pin,metal,x+.123*cos(z*2),y+.05,1.329+.122*sin(z*2),.091,.048,.065,steel,.45*z)
                continue
              }
              p(cup,metal,x,y+(id===10?.989:0),1.19,.94,1.27,.94,j%2?steel:gold,0,id===10?PI:0)
              if(id===28){
                post(x,y+.725,1.187,.204,.042,brass)
                if((i+j)%3===0){
                  line(x+.127,y+.747,x-.041,y+.624,1.394,.032,ink)
                  line(x-.041,y+.624,x+.077,y+.494,1.372,.027,ink)
                }else p(pin,metal,x,y+.613,1.396,.058,.086,.034,(i+j)%2?red:green)
              }
            }else{
              flask(x,y,1.139,Math.abs(i+j)%3===0?green:j===1?red:claret,.86+.23*cos(i*1.78+j*.36)**2)
              if(id===39&&i%2===0){
                box(x,y+.373,1.31,.196,.28,.03,ivory,.12)
                for(let b=0;b<3+j;b++)box(x-.072+b*.034,y+.36,1.331,.012,.108,.017,ink,.17,16)
              }
            }
          }
        }
        if(id===28)for(const s of sides){
          const x=2.115*s
          post(x,2.932,.796,.097,3.671,brass)
          for(const y of [1.246,2.117,3.135,4.141,4.719])post(x,y,.804,.155,.083,gold)
          p(cap,metal,x,4.949,.804,.161,.441,.178,gold)
          p(k.giltRib,metal,s*.936,3.711,.996,.953,1.599,.091,brass)
          crest(s*.916,4.46,1.032,.387)
        }
        if(id===10){
          for(const s of sides)for(let i=-1;i<=1;i++){
            const x=s*(1.662+.397*i)
            post(x,3.933,.943,.038,.711,brass)
            rim(x,4.13,1.038,.143,gold)
          }
          for(let i=-4;i<=4;i++)box(i*.46,3.591,1.164,.336,.057,.713,brass)
          for(const y of [2.153,3.52])box(0,y,1.572,4.313,.054,.053,brass)
        }
        if(id===10)for(const x of [-1.42,0,1.42]){
          p(bowl,metal,x,1.137,1.061,.64,.36,.5,brass)
          p(drum,m.tide,x,1.442,1.06,.571,.03,.439,cold)
        }
        box(0,4.12,1.04,4.594,.16,1.014,oak)
        if(id===39)for(let j=-2;j<=2;j++){
          const x=j*.811
          box(x,4.396,1.067,.703,.409,.688,wood)
          box(x,4.394,1.443,.581,.311,.066,ivory)
          // Paired gold and charcoal tally marks of the individual vintages.
          for(let v=0;v<3+j;v++)box(x-.168+v*.079,4.384,1.484,.036,.183,.023,v===0?red:ink,.057)
        }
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
        if(id===91){
          box(0,.317,1.026,4.538,.331,1.228,wood)
          barrel(0,2.469,1.986)
          for(const s of sides){
            box(1.379*s,.751,1.098,.811,.764,1.193,oak,-s*.501)
            line(2.133*s,.28,1.859*s,1.613,1.534,.162,iron)
            for(let j=0;j<6;j++){
              const a=.426*j
              face(s*1.879*cos(a),2.469+1.879*sin(a),1.612,.059,gold)
            }
            post(s*2.159,2.389,.776,.059,4.514,iron)
          }
          box(0,4.579,.803,4.512,.138,.382,oak)
          for(const x of [1.26,1.98])box(x,2.399,1.762,.079,4.611,.093,oak)
          for(let j=0;j<11;j++)box(1.62,.31+.393*j,1.779,.77,.061,.067,brass)
          for(const x of [-2.016,-1.653,-1.291])flask(x,.496,1.461,green,.861)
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
        if(id===95){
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
          // The labelled trays are supported by the rails of an open rack.
          for(const s of sides){
            const x=2.093*s
            post(x,2.512,.771,.086,2.946,wood)
            for(let j=0;j<3;j++)line(x,1.109+j*.771,x-s*.431,1.54+j*.771,.861,.073,brass)
          }
          for(const y of [1.85,2.631])box(0,y,.924,4.252,.098,.97,oak)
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
          for(const s of sides){
            post(s*1.972,2.777,.711,.112,3.299,oak)
            cable(1.308*s,3.81,4.647,1.107)
            for(let i=0;i<3;i++){
              const x=(1.648+.191*i)*s
              post(x,2.821,.957,.044,2.121,i%2?iron:oak)
              post(x,1.748,.958,.081,.477,wood)
              face(x,3.889,.957,.091,brass)
            }
            for(let y of [1.307,1.809,2.68,3.669])post(s*1.965,y,.726,.159,.082,brass)
          }
          box(0,4.596,.914,4.289,.243,.493,oak)
          for(const j of [0,1]){
            const y=1.348+j*1.421
            for(const sign of sides){
              face(sign*1.365,y+1.021,.983,.081,brass,.376)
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
          face(x,3.872,.868,.046,brass,.267)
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
        if(id===56&&a==='blades'){
          p(bowl,metal,0,1.126,1.045,1.776,.39,.499,iron)
          p(drum,m.tide,0,1.497,1.042,1.604,.048,.417,ruby)
          for(let i=-3;i<=3;i++){
            const x=i*.571
            post(x,1.654,1.023,.107,.089,copper)
            face(x,2.074+.161*cos(2*i),1.129,.097,gold)
            p(pin,m.glow,x,2.064+.169*cos(2*i),1.203,.061,.081,.058,ruby)
          }
          for(const s of sides){
            const x=s*1.819
            box(x,1.196,1.242,.136,.165,.489,iron)
            line(x,1.198,x+s*.121,2.283,1.413,.059,steel)
            rim(x+s*.121,2.413,1.402,.137,brass)
          }
        }
        if([70,75,77].includes(id)&&a==='blades'){
          // An ice saw hangs by both handles over the shorter single-hand blades.
          box(0,4.467,.766,4.287,.149,.329,oak)
          box(0,4.556,1.092,3.527,.289,.097,steel)
          box(0,4.733,1.089,3.661,.065,.143,iron)
          for(let j=-13;j<=13;j++)p(cap,metal,j*.129,4.329,1.091,.07,.19,.042,steel,PI)
          for(const s of sides){
            const x=s*1.918
            face(x,4.488,.972,.063,iron,.323)
            rim(x,4.557,1.083,.216,brass)
            post(2.089*s,4.558,1.083,.065,.534,wood)
            face(2.079*s,4.321,1.122,.076,gold)
            if(id===70){
              post(s*1.405,1.594,1.417,.086,.957,iron)
              p(crystal,m.glass,s*1.251,1.149,1.326,.285,.643,.209,ice)
            }
          }
          if(id===70){
            p(k.ogive,m.plain,0,1.477,1.491,.674,1.464,.079,claret,PI)
            p(k.moon,metal,0,.833,1.615,.284,.279,.084,gold,.741)
          }
        }
        if(id===75&&a==='blades'){
          // Blocks in the kerf, the travelling frame, its tension cord
          // and the low rack of offcuts under the bench.
          for(let j=-3;j<=3;j++){
            const x=j*.472
            p(k.slab,m.glass,x,.574,1.062,.436,.436+.059*sin(j),.853,ice,.028*j)
            p(crystal,m.glass,x+.047,.793,1.218,.169,.187+.118*cos(j*2.19),.142,ice)
          }
          for(const s of sides){
            p(k.slab,m.glass,s*.756,1.536,1.191,1.437,.831,.89,ice)
            line(s*.491,1.923,s*.626,1.536,1.641,.021,ivory)
            line(s*.626,1.536,s*.947,1.354,1.643,.014,ivory)
            line(s*1.58,1.244,s*1.802,2.427,1.481,.106,oak)
            post(s*1.828,2.387,1.484,.078,.449,wood,-.172*s)
            for(const j of [1.312,1.914,2.309])face(s*(1.36+j*.18),j,1.536,.063,brass)
            post(s*1.856,1.31,1.097,.144,.361,iron)
            face(s*1.856,1.416,1.314,.144,brass,.344)
          }
          box(0,2.269,1.493,3.576,.046,.046,brass)
          box(0,1.941,1.482,3.35,.081,.109,oak)
          box(0,1.543,1.659,3.211,.211,.064,steel)
          for(let j=-15;j<=15;j++)p(cap,metal,j*.101,1.396,1.661,.054,.107,.042,steel,PI)
        }
        if(id===77&&a==='blades'){
          for(let j=-2;j<=2;j++)p(k.slab,metal,j*.736,1.314,1.316,.699,.357,.528,ice)
          for(const s of sides)line(s*.249,1.478,-s*.264,2.667,1.501,.053,steel)
          face(0,2.156,1.574,.086,brass)
          for(const s of sides){
            const x=s*1.311
            rim(x,2.226,1.587,.346,iron)
            for(const j of sides){
              line(x+j*.226,2.469,x-j*.207,1.346,1.608,.063,steel)
              box(x+j*.217,1.362,1.623,.148,.137,.097,iron)
            }
            face(x,1.873,1.627,.077,gold)
            cable(x,2.536,3.851,1.562)
            face(x,3.834,1.134,.092,brass,.922)
          }
          for(let j=-2;j<=2;j++)p(crystal,m.glass,j*.472,.359,1.186,.274,.526+.118*cos(j*2.853),.318,ice,j*.114)
        }
        if(id===80){
          for(const s of sides)box(s*1.697,2.861,.731,.193,3.509,.303,wood)
          for(const y of [1.537,4.453]){
            box(0,y,1.227,3.309,.28,.139,steel)
            for(let i=-13;i<=13;i++)p(cap,metal,i*.124,y-.192,1.254,.074,.147,.042,steel,PI)
            for(const s of sides){
              rim(1.825*s,y,1.208,.23,brass)
              post(2.008*s,y,1.228,.078,.526,wood)
              face(s*1.697,y,.947,.118,bronze,.643)
            }
          }
        }
        if(a==='tools'){
          box(0,1.198,1.36,3.71,.139,.23,wood)
          for(let i=-4;i<=4;i++)box(i*.4,1.272,1.35,.071,.063,.41,i%2?steel:brass,.044*i)
        }
        break
      }
      case 'hoist':case 'rope':{
        frame(id===17?3.98:id===94?5.985:4.349)
        if(id===95&&a==='rope'){
          // The unloading skid slopes across the wall, clear of the door
          // landing. The running line follows the angled cradle to the winch.
          for(const z of [.781,1.594]){
            line(-2.113,.36,2.008,1.667,z,.194,wood)
            line(-2.159,.446,2.011,1.762,z+.011,.045,brass)
          }
          for(let j=-5;j<=5;j++){
            const x=.387*j
            face(x,1.131+x*.318,1.189,.125,j%2?oak:wood,.766)
            face(x,1.131+x*.318,1.606,.048,brass)
          }
          barrel(-.196,2.29,.853)
          box(-.182,1.362,1.161,2.291,.157,.945,oak,.307)
          for(const s of sides){
            const x=s*.816-.194,y=1.437+.318*x
            rim(x,y,1.687,.211,iron)
            face(x,y,1.672,.091,brass)
            box(x,y+.27,1.187,.27,.223,.866,oak,.307)
            gear(1.447*s,4.051,1.088,.414,4)
            line(1.873*s,.353,1.893*s,2.08,.82,.183,oak)
          }
          line(.928,1.663,1.743,3.977,1.448,.064,ivory)
          line(1.771,4.037,-1.631,4.194,1.445,.064,ivory)
          spool(-1.464,3.562,.216,.674)
          break
        }
        if(a==='rope'||id===48||id===6||id===95){
          const y=id===48?1.613:1.38
          spool(0,y,.513,3.638)
          for(const s of sides){
            face(s*1.918,y,1.319,.193,gold)
            line(s*1.45,y+.38,s*1.52,4.16,.917,.067,ivory)
            gear(s*1.437,3.936,1.147,.448,4)
          }
          if(id===95){
            spool(0,2.673,.337,3.376)
            for(const s of sides){
              const x=s*1.343
              line(x,2.982,x*.291,4.297,1.297,.064,ivory)
              for(let i=0;i<3;i++)p(hoop,m.plain,s*.613,3.49,1.264+.062*i,.306,.599,1.001,0xb98353)
              gear(1.732*s,2.67,1.344,.313,4)
            }
          }
          if(id===48){
            for(const s of sides){
              const x=s*1.613
              gear(s*1.844,1.603,1.351,.419,5)
              box(x,.716,1.039,.512,.81,.826,wood)
              line(x,1.367,.233*s,4.096,1.616,.071,ivory)
              post(x,.404,1.239,.303,.118,brass)
            }
            box(0,.543,1.171,3.161,.691,.894,claret)
            p(k.moon,metal,0,.576,1.642,.244,.249,.092,gold,.893)
            for(const s of sides)p(k.vineCrest,metal,.812*s,.361,1.654,.361,.391,.048,brass)
            rim(0,4.138,1.553,.268,brass)
          }
          if(id===70){
            // Woven hide bindings and long ash frames hang from the same pegs.
            for(const s of sides){
              const x=s*.584
              p(hoop,m.plain,x,2.613,1.557,.464,1.189,.987,oak)
              post(x,3.985,1.309,.046,.681,iron)
              face(x,3.779,1.407,.063,gold,.331)
              for(const j of sides){
                line(x+j*.227,1.637,x,.579,1.547,.061,oak)
                line(x+j*.297,1.691,x-j*.394,3.188,1.548,.034,ivory)
              }
              for(let i=-4;i<=4;i++)box(x,2.593+i*.247,1.552,.919*Math.sqrt(1-(i*.208)**2),.031,.054,0xb88253)
              box(x,2.649,1.605,.862,.183,.082,wood)
              box(x,2.658,1.661,.218,.141,.059,brass)
              for(let i=0;i<3;i++)p(hoop,m.plain,1.42*s,2.985,1.194+i*.082,.282,.701,.978,0xb5834d)
            }
          }else if(id===29){
            spool(0,2.795,.438,3.624)
            for(const x of [-1.032,.299,.974]){
              line(x,3.146,x+.184,1.087,1.551,.054,ivory)
              rim(x+.188,.953,1.589,.138,brass)
            }
            for(const s of sides){
              gear(1.776*s,1.379,1.529,.337,3)
              box(1.879*s,.464,1.021,.536,.183,.755,brass)
            }
          }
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
          face(0,4.312,1.278,.282,iron,.231)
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
          gear(s*1.324,id===94?5.884:4.239,1.366,.52,5)
          box(s*1.927,1.061,.998,.449,1.631,.688,iron)
          for(const y of [.425,1.668])box(s*1.927,y,1.005,.471,.157,.71,brass)
        }
        if(id===29){
          spool(0,1.447,.497,2.884)
          for(const s of sides){
            const x=s*1.097
            line(s*1.393,4.141,x,1.751,1.436,.074,ivory)
            gear(s*1.596,1.476,1.352,.472,4)
            box(s*1.491,.531,1.029,.449,.633,.823,wood)
            for(let j=0;j<4;j++)post(x*.47,3.104+j*.192,.989,.098,1.048,ivory,quarter)
          }
        }else if(id===94){
          spool(0,6.407,.327,2.154)
          for(const s of sides){
            const x=.816*s,y=s<0?1.292:3.176
            cable(x,y+1.928,6.233)
            rim(x,y+1.84,1.121,.149,brass)
            for(const t of sides){
              line(x,y+1.773,x+t*.664,y+1.026,1.125,.067,iron)
              rim(x+t*.658,y+1.056,1.129,.13,brass)
            }
            p(bowl,m.plain,x,y,1.124,.693,1.176,.579,oak)
            for(let i=-4;i<=4;i++){
              const a=.336*i
              line(x+.538*sin(a),y+.083,x+.692*sin(a),y+1.033,1.12+.56*cos(a),.047,brass)
            }
            for(const u of [.083,.222,.931,1.116])post(x,y+u,1.124,u>.5?.698:.577,.095,u<.1||u>1?brass:iron)
            post(x,y+1.112,1.124,.605,.082,s<0?ruby:cold)
            face(x,y+.651,1.709,.296,oak,.129)
            p(k.moon,metal,x,y+.658,1.791,.263,.244,.103,gold,.804)
            line(1.827*s,5.964,.923*s,6.41,.91,.119,wood)
            line(1.39*s,5.864,.81*s,5.714,.977,.084,gold)
            cable(1.579*s,1.232,5.776,.824)
            post(1.579*s,.929,.846,.191,.654,bronze)
            for(const v of [.609,1.233])post(1.579*s,v,.846,.22,.096,brass)
            for(let j=0;j<6;j++)face(s*1.911,2.12+j*.493,1.265,.074,brass)
          }
          basin(-.819,.167,.747,ruby)
          p(k.crownMark,metal,0,5.956,1.466,.461,.399,.086,gold)
        }else if(id===83){
          for(const s of sides){
            const x=s*1.324
            spool(x,.896,.341,.856)
            box(x,.387,1.027,.791,.496,.918,wood)
            cable(s*.919,2.962,4.134)
            line(s*.919,4.119,x,4.365,1.231,.081,brass)
            line(x,4.396,s*1.79,1.033,1.231,.052,ivory)
            line(s*.928,3.023,s*.763,1.441,1.598,.073,bronze)
            line(s*.763,1.442,0,1.296,1.598,.073,brass)
            gear(1.497*s,.897,1.397,.319,4)
            line(s*1.887,4.392,0,5.313,.922,.139,wood)
            for(const h of [2.18,3.12])post(s*1.904,h,1.043,.201,.104,gold)
          }
          // A side-on suspended cask, cradled by two slings. The four
          // hoops follow the taper towards the heads.
          const body=lathe([[0,-1.143],[.528,-1.143],[.641,-.689],[.704,0],[.641,.689],[.528,1.143],[0,1.143]],14)
          p(body,metal,0,2.174,1.012,1,1,1,oak,quarter)
          for(const s of sides){
            for(const [u,r] of [[.479,.702],[1.053,.583]]){
              post(u*s,2.174,1.012,r,.099,iron,quarter)
              post(u*s,2.174,1.012,r+.012,.025,brass,quarter)
            }
            face(s*.916,3.074,1.229,.169,bronze)
            rim(.919*s,3.073,1.281,.148,gold)
            for(let i=-2;i<=2;i++){
              const a=.622*i,y=2.174+.674*sin(a),z=1.021+.683*cos(a)
              line(0,y,.514*s,y-.028*sin(a),z,.026,wood)
              line(.514*s,y-.028*sin(a),1.064*s,y-.124*sin(a),z-.079*cos(a),.024,wood)
              face(.487*s,y,z+.034,.037,gold)
            }
          }
          face(0,2.187,1.721,.284,brass,.091)
          face(0,2.187,1.769,.246,claret,.047)
          p(k.moon,metal,0,2.198,1.806,.171,.173,.038,gold,.81)
          p(k.crownMark,metal,0,4.877,1.065,.579,.511,.088,gold)
          p(bowl,m.edge,0,.17,1.066,1.21,.444,.604,stone)
          p(drum,m.tide,0,.584,1.072,.993,.054,.51,cold)
          post(0,1.321,1.173,.087,.399,bronze)
          post(0,1.194,1.173,.131,.056,brass)
          drop(0,1.037,1.173,.068,.196,cold)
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
            for(const s of sides){
              const x=s*1.343
              post(x,1.116,1.152,.227,.378,iron)
              for(const y of [.973,1.268])post(x,y,1.15,.24,.072,gold)
              p(pin,metal,x,.757,1.153,.186,.253,.178,brass)
              line(s*1.939,4.419,s*.113,5.421,.948,.134,wood)
              cable(s*.512,3.329,4.243)
              rim(s*.512,3.259,1.137,.147,brass)
            }
            box(1.329,1.038,1.274,.119,1.461,.111,bronze)
            p(k.moon,metal,0,4.933,.946,.395,.386,.107,gold,.791)
            for(let i=-4;i<=4;i++){
              box(-1.409,2.537+i*.223,1.274,i%2?.223:.349,.057,.053,ivory)
              face(1.329,1.087+i*.157,1.372,.034,brass,.168)
            }
          }else if(id===79){
            for(const s of sides)line(0,2.323,s*.818,1.409,1.121,.065,brass)
            p(k.slab,m.glass,0,1.04,1.091,1.777,.811,.856,ice)
            for(const s of sides){
              box(.639*s,1.04,1.091,.11,.86,.918,iron)
              p(crystal,m.glass,s*.292,1.347,1.091,.39,.891,.393,ice,-s*.351)
              rim(s*.691,1.426,1.089,.147,gold)
              gear(s*1.583,3.947,1.188,.316,4)
              box(1.391*s,.348,1.094,.631,.293,.941,wood)
            }
            rim(0,2.223,1.122,.151,gold)
          }else{
            // The rescue tackle lifts the intact amphora. A pair of
            // recovered jars still lean in the shallow water below.
            spool(0,4.127,.231,1.143)
            gear(.812,4.127,1.267,.297,6)
            rim(0,3.473,1.122,.253,brass,1.79)
            basin(0,.224,1.806)
            p(jar,metal,0,1.614,1.057,.739,1.397,.643,green)
            for(const s of sides){
              const a=-s*.618
              line(0,3.478,s*.691,2.558,1.432,.053,brass)
              line(s*.691,2.558,s*.581,1.857,1.507,.061,brass)
              line(s*.581,1.864,0,1.579,1.498,.048,brass)
              p(jar,metal,s*.672,.622,1.044,.489,1.214,.457,0x578179,a)
              for(const y of [.27,.661,1.105])p(drum,metal,s*.672-y*sin(a),.622+y*cos(a),1.046,y>1?.33:.512,.061,.47,bronze,a)
              p(hoop,metal,s*.844,.716,1.062,.752,.422,.817,ice,0,quarter)
              for(let j=0;j<3;j++)drop(s*(.316+.322*j),1.433-.182*j,1.556,.036,.137,cold)
            }
            bands(0,2.268,1.041,.736,.501)
            post(0,3.028,1.064,.477,.156,copper)
            p(k.moon,metal,0,2.256,1.713,.233,.233,.052,gold,.661)
          }
        }else{
          gear(0,4.12,1.296,.42,4)
          bucket(0,1.361,id===89?corks:id===3?hot:cold)
          if(id===89){
            // The well rim and cork hopper sit below the pulley, with two
            // spare baskets all the way down on the floor.
            p(bowl,m.edge,0,.115,1.036,1.723,.911,.621,stone)
            for(const h of [.38,.871,.988])p(hoop,metal,0,h,1.041,h<.5?1.468:1.709,.622,1.093,brass,0,quarter)
            p(drum,m.plain,0,.913,1.029,1.527,.073,.515,dark)
            for(let j=-2;j<=2;j++)p(corks,m.plain,j*.525,.993,1.139,.924,.832,1.026,j%2?0xcd9656:ivory)
            p(k.moon,metal,0,.596,1.658,.216,.218,.053,gold,.894)
            for(const s of sides){
              spool(1.367*s,3.821,.241,.681)
              line(1.364*s,3.877,.072*s,2.649,1.184,.048,ivory)
              p(bowl,m.plain,s*1.881,.268,1.069,.409,.514,.435,oak)
              p(corks,m.plain,s*1.878,.776,1.065,.757,.696,.798,0xc99859)
            }
          }
          if(id===3){
            dial(0,3.064,1.182,.393)
            for(const s of sides){
              const x=1.437*s
              cable(x,2.128,3.969,1.184)
              p(bowl,metal,x,1.861,1.152,.349,.244,.351,brass)
              for(const side of sides)line(x,2.807,x+side*.287,2.065,1.186,.032,brass)
              p(jar,metal,x,2.041,1.19,.147,.324,.14,green)
            }
          }
          if(id===30){
            basin(0,.246,1.39)
            spool(0,4.224,.262,1.341)
            for(const s of sides){
              line(.633*s,4.18,1.226*s,1.769,1.181,.042,brass)
              post(1.281*s,1.031,1.091,.116,1.447,wood)
              for(const y of [.57,1.623])post(1.283*s,y,1.091,.171,.106,gold)
            }
            for(const y of [1.018,1.644])p(hoop,metal,0,y,1.121,1.298,.604,1.326,brass,0,quarter)
          }
          else spool(0,.664,.276,3.446)
        }
        break
      }
      case 'chart':case 'rule':case 'scale':case 'scope':{
        const paper=id===36?0xffe3b5:ivory
        bench(a==='chart')
        if(id===96&&a==='chart'){
          // A silver flight set against the full stained-glass window.
          openBook(0,1.123,1.066)
          box(.041,.732,1.596,4.147,.599,.077,claret)
          for(const y of [.461,.991])box(0,y,1.658,4.119,.056,.057,brass)
          for(const s of sides){
            const x=s*2.045
            for(let i=0;i<3;i++){
              const u=s*(.833+.362*i),r=.67+.071*i
              p(cup,metal,u,1.126,1.433,r,1.363,r,i===1?steel:gold)
              p(drum,m.tide,u,1.894,1.433,.122,.03,.121,i===1?cold:ruby)
              flask(u,1.134,.811,i%2?green:claret,.897+.284*i)
              p(k.vineCrest,metal,.591*i*s+s*.361,.504,1.665,.257,.281,.051,gold)
            }
            lamp(x,1.143,1.151,.871)
            post(x,2.981,.869,.074,3.692,brass)
            line(x,4.592,s*1.269,5.016,.87,.094,bronze)
            for(const v of [1.356,3.912,4.536])post(x,v,.869,.131,.157,gold)
          }
          box(0,4.851,.862,3.124,.698,.311,wood)
          for(const y of [4.533,5.168])box(0,y,1.046,3.168,.064,.061,brass)
          for(let i=-3;i<=3;i++){
            const h=.196+.177*sin(i*2.796)
            box(i*.361,4.825,1.056,.183,h,.097,i%2?gold:ivory)
            face(i*.361,4.997,1.071,.038,red,.123)
          }
          p(k.moon,metal,0,.741,1.668,.209,.209,.073,gold,.89)
          break
        }
        if(a==='chart'){
          const night=id===7||id===15||id===26||id===58||id===61||id===76
          for(const y of [2.341,4.376])box(0,y,.647,4.446,.177,.176,oak)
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
            if(id===7)dial(-1.145,3.72,.791,.41)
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
            p(k.moon,metal,0,3.411,.821,.803,.803,.166,gold,.762)
            p(k.crownMark,metal,0,3.266,.859,.431,.469,.113,gold)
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
            for(const s of sides){
              post(1.742*s,1.428,1.304,.219,.587,brass)
              for(let j=-2;j<=2;j++){
                const x=s*1.743+.063*j,h=.855+.119*cos(j)
                post(x,1.395+h*.5,1.302,.034,h,j%2?ink:oak,-.103*j)
                p(cap,m.plain,x+.05*j*h,1.431+h,1.299,.033,.114,.035,ink,-.103*j)
              }
              post(s*1.349,4.311,1.076,.027,1.262,brass)
              p(k.lampBell,metal,s*1.351,3.836,1.069,1.363,1.013,.968,brass)
              drop(s*1.351,3.578,1.069,.114,.187,hot)
            }
            box(0,4.978,1.062,3.546,.129,.339,oak)
            for(let j=0;j<4;j++)box(-.731,1.162+.043*j,1.072,.886,.038,.599,paper,.013*j)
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
              const x=i*.536
              for(let t=0;t<3;t++){
                const y=2.43+t*.316
                if((i+3*t)%4===1){
                  face(x,y,.815,.103,claret,.042)
                  p(k.star,metal,x,y,.852,.058,.072,.028,gold)
                }else{
                  box(x,y-.043,.811,.282,.017,.021,ink)
                  box(x-.041,y+.027,.811,.169+i*.032,.024,.021,(i+t)%2?ink:red)
                }
              }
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
          }else{
            post(-1.32,1.348,1.139,.168,.446,brass)
            for(let i=-2;i<=2;i++)post(-1.32+i*.092,1.744,1.121+i*.047,.024,.64,i%2?ink:oak,-i*.208)
          }
          lamp(1.826,1.112,1.189,.679)
          for(let i=0;i<3;i++)post(1.13,1.241+(i===2?.169:0),i===2?1.061:.947+.227*i,.113,.81,paper,quarter)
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
          if(id===40){
            // A brass quadrant with a vernier, sight and a movable alidade.
            for(let j=0;j<=18;j++){
              const a=j*PI/36,x=.836+.937*cos(a),y=3.109-.937*sin(a)
              line(x,y,x-.137*cos(a),y+.137*sin(a),.948,j%3?.022:.042,gold,.107)
            }
            line(.836,3.11,1.908,2.431,1.207,.073,brass)
            face(.836,3.11,1.268,.091,gold)
            face(1.777,2.521,1.279,.086,steel)
            for(let i=-1;i<=1;i++){
              const x=-1.152+i*.391
              p(bowl,metal,x,1.127,1.246,.177,.349,.168,brass)
              for(const s of sides)line(x,1.349,x+s*.131,2.082+.186*i,1.253,.025,gold)
            }
          }else{
            for(let i=0;i<6;i++)post(.103+i*.155,1.266,1.371,.044,.459,i%2?ink:oak,.052*i)
          }
        }else if(a==='scope'){
          if(id===84){
            // Counterweighted quadrant and a rack of graduated probes.
            rim(-.589,2.998,1.094,1.154,gold)
            rim(-.589,2.998,1.094,.947,brass)
            for(let j=0;j<32;j++){
              const a=j*PI/16
              box(-.589+1.04*sin(a),2.998+1.04*cos(a),1.129,.036,j%4?.086:.22,.059,brass,-a)
            }
            for(const s of sides){
              line(-.589,2.996,-.589+s*.889,1.124,1.213,.126,oak)
              box(-.589,2.987,1.196,2.447,.089,.097,gold,.786*s)
            }
            face(-.589,2.997,1.264,.187,bronze)
            p(k.garnet,m.glow,-.589,2.995,1.347,.104,.166,.072,cold)
            line(-.589,2.997,-.589,1.737,1.338,.042,brass)
            p(pin,metal,-.589,1.636,1.339,.119,.208,.109,gold)
            box(1.476,3.971,.92,1.584,.139,.324,wood)
            for(let j=0;j<5;j++){
              const u=.911+.293*j
              post(u,2.641,.979,.039,2.574,steel)
              rim(u,3.909,1.006,.101,brass,.761)
              post(u,1.613,.989,.077,.437,wood)
            }
            dial(1.423,1.524,1.16,.397)
            lamp(-1.811,1.137,1.309,.641)
            break
          }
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
          post(0,2.656,1.062,.116,3.049,brass)
          for(let j=0;j<3;j++)post(0,1.187+j*.134,1.062,.499-.112*j,.144,j===1?iron:brass)
          p(k.crownMark,metal,0,4.107,1.15,.573,.511,.119,gold)
          box(0,3.803,1.121,3.482,.119,.158,brass,-.071)
          dial(0,3.819,1.229,.321)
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
            const x=.97*s
            bands(x,2.127,1.064,.861,.219)
            p(k.lampBell,metal,x,3.786,1.043,3.316,1.67,1.461,copper)
            post(x,4.771,1.013,.286,.831,bronze)
            bands(x,4.617,1.013,.368,.947)
            barrel(x,3.46,.681,false)
            for(const j of sides)cable(.97*s+j*.42,3.94,4.597)
          }
          box(0,4.613,1.081,4.778,.258,.394,oak)
        }else{
          furnace(0,id===25?.843:1.006,id===25)
          if(id===12){
            p(sphere,metal,0,2.681,1.033,1.224,.874,.596,copper)
            for(const y of [2.384,2.546,2.907,3.163]){
              const r=Math.sqrt(1-((y-2.681)/.899)**2)
              p(drum,metal,0,y,1.035,1.273*r,.068,.621*r,brass)
            }
            dial(0,2.744,1.612,.289)
            for(const s of sides){
              const x=s*1.617
              for(let j=0;j<4;j++){
                const a=j*.341+.181
                face(1.144*sin(a)*s,2.676+.779*cos(a),1.434,.057,gold)
              }
              post(x,1.792,1.024,.177,3.126,copper)
              post(x,.357,1.032,.421,.519,iron)
              p(tank,metal,x,.541,1.034,.397,1.166,.424,green)
              p(drum,m.tide,x,2.327,1.035,.228,1.427,.222,cold)
              for(const y of [.617,.779,1.43,1.627,1.801,2.649,2.961,3.244])
                post(x,y,1.032,y>1.65?.261:.419,.089,brass)
              for(const f of sides)post(x+f*.21,2.244,1.079,.028,1.659,gold)
              p(bell,metal,x,3.159,.934,.792,1.023,.772,gold,-s*.354,.33)
              p(elbow,metal,s*.811,2.956,.939,.784,.312,1.239,brass)
              tap(x,.913,1.496)
            }
            for(let j=0;j<3;j++)rim(0,4.279+.141*j,1.213,.283+j*.058,brass)
            p(drum,m.tide,0,4.517,1.015,.273,1.794,.284,cold)
            for(const y of [3.581,4.067,4.998,5.287])post(0,y,1.016,.391,.098,brass)
            crest(0,3.409,1.34,.343)
          }else if(id===21){
            // Frost clings to the wide lip of the boiler and the feed line.
            vat(0,3.089,.918,1.833,0x55616a)
            bands(0,3.948,1.032,.947,1.051)
            dial(0,4.146,1.613,.312)
            for(const s of sides){
              const x=s*1.647
              vat(x,.214,.538,2.01,0x295e6d)
              archPipe(1.146*s,2.224,.5,2.036,brass)
              for(let j=0;j<3;j++){
                const u=x+.234*(j-1)
                p(drum,m.tide,u,1.342,1.591,.079,1.114,.046,cold)
              }
              bands(x,1.32,1.081,.556,1.24)
              tap(x,.736,1.573)
              gear(x,2.706,1.081,.223,4)
            }
            for(let i=-5;i<=5;i++){
              const h=.111+.104*cos(4.446*i)
              p(cap,m.glass,.199*i,3.244-h,1.532,.111,.169+h,.092,ice,PI+.16*sin(i))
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
            post(0,4.517,1.008,.417,1.799,copper)
            for(const y of [3.797,4.021,4.866,5.296])post(0,y,1.016,.497,.085,gold)
            for(const s of sides){
              p(k.scrollFillet,metal,s*.129,2.411,1.691,1.284,.564,.054,gold,0,0,far,s>0?0:PI)
              archPipe(.967*s,3.096,.794,1.209,copper)
              for(let j=0;j<4;j++)post(s*1.761,3.344+.224*j,1.011,.134,.071,gold)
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
            for(const s of sides){
              archPipe(.91*s,3.086,.652,1.496,bronze)
              post(.747*s,5.041,.874,.059,1.351,copper)
              post(.743*s,5.726,.874,.136,.124,gold)
            }
            p(k.moon,metal,0,3.696,1.614,.464,.464,.123,gold,.823)
            for(const y of [2.734,3.969])bands(0,y,1.037,1.157,.489)
            for(let j=0;j<5;j++)box(-1.643,.361+j*.389,1.036,.829,.162,.673,j%2?wood:oak)
            archPipe(-.787,4.808,.769,1.12,copper)
          }else if(id===38){
            p(sphere,metal,0,2.749,.953,1.731,.846,.517,claret)
            bands(0,2.431,.958,1.741,.332)
            post(0,4.031,.948,.401,1.379,brass)
            for(const y of [3.478,3.593,4.568,4.722])post(0,y,.947,.504,.075,gold)
            for(const s of sides){
              p(k.scrollFillet,metal,.388*s,2.582,1.518,1.309,.682,.052,gold,0,0,far,s>0?0:PI)
              p(k.vineCrest,metal,1.348*s,1.516,1.507,.314,.416,.083,gold)
              box(s*1.915,1.637,.981,.464,.124,.564,oak)
              lamp(s*1.948,1.692,.949,.779)
              p(pin,m.glow,s*1.152,2.317,1.566,.126,.146,.056,ruby)
              for(const x of [1.166,1.397])post(x*s,1.286,.993,.105,2.003,brass)
            }
            for(let j=0;j<12;j++)box(0,2.717,1.631,1.12,.071,.08,gold,j*PI/12)
            face(0,2.717,1.696,.343,brass,.127)
            face(0,2.717,1.768,.263,gold,.062)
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
            vat(x,.247,.487,1.643,bronze)
            archPipe(1.149*s,1.936,.546,1.969,brass)
            p(drum,m.glow,x,1.08,1.534,.053,.975,.033,0xff681f)
            dial(x,1.638,1.523,.246)
          }
        }
        break
      }
      case 'still':case 'tank':case 'pipes':case 'siphon':case 'coil':case 'prism':{
        if(a==='prism'){
          bench(true)
          const colours=[0xe12757,0xec6517,0xe2c237,0x3ba867,0x2bbdc5,0x5055e8,0x9c3fcd]
          // A spectral tube seated on brass trunnions, with a receiver
          // for each colour and a lens at the raised end.
          for(const s of sides){
            const x=1.874*s,y=3.159+.41*x
            post(x,(1.123+y)/2,.994,.124,y-1.123,brass)
            for(const t of [-.171,.019,.179])post(x,1.514+t,.994,.177,.071,gold)
            line(x,1.257,x*.586,3.024+.239*x,.713,.076,copper)
            p(sphere,metal,x,y,1.102,.439,.461,.479,brass)
            face(x,y,1.566,.292,iron)
            rim(x,y,1.611,.282,gold)
            face(x,y,1.628,.203,ice)
            p(pin,m.glow,x,y,1.698,.143,.193,.063,cold)
          }
          for(let i=0;i<7;i++){
            const x=i*.484-1.452,c=colours[i],y=3.157+.41*x
            flask(x,1.117,1.332,c,.864)
            p(drum,m.glow,x,(y+1.833)/2,1.281,.053,y-1.833,.053,c)
            p(drum,m.glass,x,y,1.209,.273,.527,.267,c,-1.181)
            post(x,y-.373,1.277,.113,.163,brass)
            drop(x,1.757,1.287,.051,.137,c)
            post(x+.23,y+.093,1.207,.294,.054,gold,-1.181)
            line(x-.238,y-.094,x+.238,y+.098,1.49,.09,c)
          }
          for(const s of sides){
            const y=3.147+s*.287
            rod(-1.851,y-.758,1.851,y+.758,1.223,.044,gold)
            archPipe(.894*s,2.011,.792,1.956+.199*s,copper)
          }
          p(pin,m.glass,1.725,4.501,1.157,.381,.592,.239,ice)
          for(let i=0;i<4;i++)line(-1.984,5.118-.28*i,1.761,4.382,1.126,.035,colours[i*2])
        }else if(a==='pipes'){
          bench()
          box(0,4.311,.91,4.163,.184,.37,iron)
          if(id===52){
            post(0,4.612,1.004,.163,3.917,claret,quarter)
            for(const s of sides){
              const x=1.906*s
              post(x,3.823,.991,.116,1.696,copper)
              archPipe(s*1.137,4.012,.773,1.049,brass)
              for(const y of [3.059,3.941,4.539])post(x,y,1.002,.201,.119,gold)
              gear(x,3.228,1.129,.268,4)
            }
            vat(0,3.653,.467,1.524,claret)
            dial(0,4.394,1.547,.267)
            for(let j=-2;j<=2;j++)post(j*.781,4.424,1.127,.153,.572,brass)
          }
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
          p(tank,metal,0,.169,1.041,2.004,1.192,.564,claret)
          bands(0,.761,1.046,2.079,.946)
          p(k.moon,metal,0,.746,1.633,.286,.291,.071,gold,.891)
          p(drum,m.tide,0,2.986,1.061,.619,3.348,.506,cold)
          for(const y of [1.419,2.158,3.241,4.338,4.611])p(drum,metal,0,y,1.054,.719,.117,.591,brass)
          for(let j=-2;j<=2;j++){
            const a=j*.701
            post(.636*sin(a),2.978,1.066+.529*cos(a),.042,3.516,gold)
            face(.61*j,.34,1.666,.049,gold)
          }
          p(sphere,metal,0,4.611,1.057,.665,.287,.515,brass)
          post(0,4.993,1.063,.139,.431,brass)
          p(k.wineDrop,m.glow,0,5.183,1.074,.124,.224,.119,cold)
          for(const s of sides){
            const x=s*1.835
            vat(x,.383,.463,1.665,bronze)
            post(x,2.383,1.057,.197,.839,copper)
            const arc=tube([[x,2.091,1.057],[x,2.822,1.057],[x*.911,3.288,1.057],[x*.639,3.636,1.057],[.52*s,3.834,1.057]],.18,8,14)
            p(arc,m.glass,0,0,0,1,1,1,0x3da8b2)
            for(let j=0;j<3;j++)post(x,2.212+j*.243,1.057,.231,.083,gold)
            post(x*.768,3.529,1.057,.228,.134,gold,s*.972)
            post(.632*s,3.811,1.057,.235,.183,brass,s*1.281)
            gear(x,1.386,1.491,.261,3)
            tap(x,.781,1.541)
            crest(.896*s,.553,1.584,.318)
          }
          dial(0,2.716,1.639,.437)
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
          if(id===63){
            for(const y of [4.013,4.121,4.316]){
              p(hoop,metal,0,y,1.041,2.091,.538,1.127,brass,0,quarter)
            }
            p(drum,m.tide,0,4.157,1.039,2.034,.163,.551,cold)
            for(let j=-3;j<=3;j++){
              const x=.622*j
              post(x,3.632,1.053,.046,.831,brass)
              p(k.wineDrop,m.glow,x,3.216,1.034,.079,.197,.083,cold)
            }
            for(const s of sides){
              line(1.782*s,4.121,.118*s,5.364,1.019,.063,brass)
              post(s*1.996,2.323,1.046,.079,3.579,copper)
              gear(s*1.994,1.894,1.168,.24,4)
              p(jar,m.glass,s*1.84,.342,1.04,.374,.897,.419,green)
            }
            post(0,4.879,1.048,.088,1.087,copper)
          }
        }else if(a==='still'){
          bench()
          if(id===18||id===20||id===31){
            const wax=id===31?red:ivory
            p(cauldron,metal,-.609,1.461,1.013,1.121,1.472,.597,copper)
            p(drum,m.plain,-.609,2.918,1.013,.956,.053,.492,wax)
            bands(-.609,2.233,1.017,1.097,1.308)
            for(const s of sides){
              const x=-.611+1.182*s
              rim(x,2.684,1.047,.243,brass)
              box(x,1.421,1.038,.107,.587,.663,iron)
              line(x,2.793,-.59+.138*s,4.348,.933,.062,brass)
            }
            for(let i=-3;i<=3;i++){
              const x=-.612+i*.28,y=2.513+.217*cos(i*3.467)
              p(sphere,m.plain,x,y,1.439+.107*cos(.392*i),.071,2.956-y,.054,wax)
              p(tongue,m.flame,x,1.143,1.057,.17,.378,.128,0xf74815)
            }
            box(0,4.394,1.039,4.446,.168,.334,oak)
            for(let j=0;j<4;j++){
              const x=1.042+j*.289
              rim(x,4.317,1.236,.107,brass)
              post(x,3.554,1.139,.044,1.544,oak)
              p(bowl,metal,x,2.693,1.091,.153,.307,.163,copper)
            }
            for(let j=0;j<5;j++){
              const y=1.217+.163*j
              box(1.529,y,1.017,1.125,.129,.618,wax,.038*cos(j))
              box(1.524,y,1.333,.192,.104,.048,brass)
            }
            if(id===31)for(const s of sides)lamp(1.542+s*.362,2.006,1.048,.516)
            if(id===18){
              // The feed rises straight out of the lidded wax bath.
              p(sphere,metal,-.609,2.949,1.014,1.006,.391,.571,copper)
              post(-.609,3.811,1.018,.141,1.169,brass)
              post(-.609,3.371,1.012,.249,.126,gold)
              rod(-.609,4.113,-1.96,4.113,1.028,.122,copper)
              post(-1.96,3.117,1.019,.098,2.198,copper)
              for(const y of [2.249,3.954])post(-1.96,y,1.021,.151,.126,brass)
              dial(-.607,2.196,1.664,.249)
              for(let j=0;j<6;j++)lamp(1.071+.197*j,2.003,1.103,.436+.178*cos(j*2.399))
            }
          }else if(id===60){
            vat(-1.128,1.11,.776,3.624,brass)
            for(let j=0;j<4;j++){
              const y=1.654+j*.758,x=.316+j*.508
              face(-1.128,y,1.558,.215,green)
              rim(-1.128,y,1.603,.219,gold)
              rod(-.439,y,x,y,1.094,.071,brass)
              post(x,(y+1.809)/2,1.094,.048,y>1.81?y-1.809:.201,brass)
              flask(x,1.12,1.105,j%2?claret:green,.808)
            }
            dial(-1.11,4.198,1.494,.293)
            // Vapour header, four inspection ports and a water-jacketed worm.
            archPipe(.263,4.464,1.411,.642,copper)
            post(1.677,4.059,1.013,.107,1.049,brass)
            p(spiral,metal,1.697,2.971,1.031,.393,1.334,.382,copper)
            p(drum,m.tide,1.692,3.627,1.012,.203,1.46,.219,cold)
            for(let j=0;j<4;j++){
              const y=1.654+j*.758
              rim(-1.128,y,1.628,.239,brass)
              face(-1.128,y,1.653,.134,j%2?green:ice)
              post(.316+j*.508,1.789,1.083,.091,.083,brass)
              p(k.wineDrop,m.glow,.305+j*.507,1.713,1.101,.035,.107,.044,j%2?ruby:cold)
            }
            for(const y of [2.072,2.772,3.542])p(drum,metal,-1.124,y,1.04,.79,.066,.558,brass)
            box(1.099,1.163,1.456,2.242,.069,.231,copper)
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
              post(.381,3.383,1.025,.174,2.315,green)
              for(let j=0;j<4;j++){
                const h=2.481+.522*j
                post(.372,h,1.025,.294,.091,gold)
                face(.373,h+.183,1.222,.117,ice)
              }
              bands(-.906,2.138,1.026,.939,.756)
              archPipe(-.257,4.406,.649,.727,copper)
              for(const s of sides){
                const x=1.113+s*.588
                post(x,2.734,1.013,.042,2.536,brass)
                post(x,2.211,1.014,.127,.102,gold)
              }
            }else lamp(1.861,1.125,1.317,.56)
          }
        }else if(id===24){
          for(const s of sides){
            const x=1.124*s
            furnace(x,.655)
            vat(x,1.934,.936,2.073,bronze)
            bands(x,2.953,1.038,.957,1.177)
            for(let i=-2;i<=2;i++){
              box(x+i*.312,2.963,1.609-.036*i*i,.046,1.271,.041,iron)
              face(x+i*.31,3.494,1.631-.036*i*i,.04,gold)
            }
            archPipe(x*.66,3.993,.381,.628,brass)
            post(x,4.226,1.019,.261,.749,iron)
            post(x,4.594,1.019,.311,.112,brass)
          }
        }else if(id===58){
          // Two jacketed cooling towers share the horizontal return header.
          for(const s of sides){
            const x=s*1.057
            p(cauldron,metal,x,.371,1.034,.957,2.392,.589,claret)
            p(drum,m.tide,x,3.402,1.034,.882,1.329,.553,cold)
            for(const [y,r] of [[.513,.939],[1.683,.666],[2.628,.931],[2.801,.979],[3.992,.953],[4.113,.958]]){
              p(drum,metal,x,y,1.037,r,.093,.609,brass)
            }
            for(let j=-2;j<=2;j++){
              const a=j*.621
              post(x+.883*sin(a),3.376,1.038+.571*cos(a),.037,1.399,gold)
            }
            for(let j=0;j<4;j++)box(x,2.063,1.617,.062,.696,.051,gold,j*PI/4)
            face(x,2.063,1.672,.109,brass)
            dial(x,1.119,1.594,.323)
            post(x,4.252,1.037,.227,.341,copper)
            tap(x,.622,1.631)
          }
          archPipe(0,4.284,1.067,.593,brass)
          for(const y of [3.164,3.536,3.783])post(0,y,1.027,.089,.794,copper,quarter)
          box(0,.282,1.072,4.214,.113,1.167,iron)
          gear(0,2.061,1.196,.231,5)
          post(0,2.596,1.019,.088,1.397,brass)
        }else if(id===62){
          furnace(0,.853,true)
          for(const s of sides){
            vat(1.696*s,.373,.471,1.992,bronze)
            archPipe(1.176*s,2.368,.52,1.158,brass)
          }
          dial(0,3.756,1.604,.462)
          bands(0,3.326,1.018,1.124,1.579)
          for(const s of sides){
            const x=s*1.699
            box(x,.617,1.019,1.024,.676,.972,iron)
            face(x,.619,1.517,.296,bronze,.104)
            p(drum,m.glow,x,.621,1.587,.249,.053,.247,hot,0,quarter)
            for(let j=-1;j<=1;j++)post(x+j*.126,.607,1.633,.024,.528,iron)
            gear(x,1.971,1.527,.223,4)
            archPipe(x*.717,3.492,.498,1.218,copper)
            post(x,3.132,.989,.07,1.622,copper)
          }
          p(k.vineCrest,metal,0,2.654,1.628,.436,.481,.047,gold)
        }else if(id===82){
          for(let j=-1;j<=1;j++){
            const x=j*1.407
            vat(x,.489,.658,2.833,bronze)
            for(const y of [.957,1.293,2.487,2.878])p(drum,metal,x,y,1.037,.687,.067,.572,brass)
            post(x,3.457,1.034,.111,.408,brass)
            for(const s of sides)post(x+.426*s,.392,1.016,.079,.566,iron)
            tap(x,1.044,1.543)
            for(let i=-2;i<=2;i++)face(x+.179*i,2.516,1.619-.045*i*i,.043,gold)
          }
          for(const s of sides)archPipe(s*.701,3.563,.697,.707,copper)
          post(0,4.301,1.044,.072,4.173,brass,quarter)
          gear(0,4.239,1.183,.256,3)
          box(0,.167,1.037,4.442,.18,1.227,wood)
        }else if(id===73){
          for(const s of sides){
            const x=1.079*s
            vat(x,.234,.917,4.327,claret)
            bands(x,2.287,1.033,.933,2.781)
            for(const j of sides)post(x+j*.803,2.246,1.294,.047,2.801,brass)
            p(k.moon,metal,x,2.579,1.614,.41,.413,.064,gold,.84)
            post(x,4.639,1.038,.163,.424,bronze)
            gear(x,1.182,1.618,.249,5)
            tap(x,.611,1.609)
          }
          archPipe(0,4.738,1.076,.491,brass)
          box(0,.167,1.038,4.252,.247,1.34,iron)
        }else{
          const colour=id===91?bronze:[22,58,63,69,85].includes(id)?0x197286:id===19?oak:id===13?iron:claret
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
              const g=[22,69,73,85].includes(id)?cold:ruby
              p(drum,m.glow,x+.315,h*.44,1.51,.06,h*.427,.053,g)
              for(let i=-2;i<=2;i++)box(x+.228,h*.44+i*.22,1.576,.084,.028,.044,ivory)
              tap(x,1.012,1.617)
            }
          }
          if(id===91){
            for(const s of sides)archPipe(.698*s,3.788,.708,1.361,brass)
            for(let j=-1;j<=1;j++){
              const x=j*1.403
              bands(x,1.997,1.042,.652,1.994)
              p(k.crownMark,metal,x,1.694,1.587,.334,.313,.06,gold)
              post(x,4.423,1.029,.084,1.299,copper)
              gear(x,4.896,1.219,.186,4)
            }
          }
          if(id===86||id===88){
            for(const s of sides){
              archPipe(.704*s,3.679,.706,1.014,id===86?brass:steel)
              post(s*1.399,3.691,1.059,.174,.229,copper)
            }
            for(let j=-1;j<=1;j++){
              const x=j*1.403
              post(x,.339,1.016,.66,.191,bronze)
              if(id===86){
                p(k.vineCrest,metal,x,2.106,1.593,.389,.438,.033,gold)
                for(let i=-1;i<=1;i++)p(crystal,m.glass,x+i*.221,.453,1.497,.146,.34+.141*cos(i*4),.148,i?red:0xd39bc2,-i*.24)
              }else{
                post(x,2.929,1.557,.246,.283,brass)
                p(pin,m.glow,x,3.204,1.651,.104,.243,.107,cold)
              }
            }
          }
          if(id===42){
            for(let j=-1;j<=1;j++){
              const x=j*1.408
              p(k.crownMark,metal,x,1.899,1.602,.336,.249,.056,gold)
              p(k.vineCrest,metal,x,1.286,1.6,.291,.39,.061,brass)
              for(const y of [.454,3.078])bands(x,y,1.021,.647,.106)
            }
            for(const x of [-2.302,-1.898])box(x,2.294,1.608,.048,4.401,.127,wood)
            for(let j=0;j<12;j++)box(-2.1,.373+j*.352,1.627,.451,.061,.157,brass)
          }
          if(id===66||id===88){
            for(let j=-1;j<=1;j++){
              const x=j*1.403
              for(const h of [1.284,2.416])box(x,h,1.559,.809,.064,.106,brass)
              for(const s of sides)post(x+.453*s,1.826,1.529,.047,1.179,brass)
              p(cone,metal,x,.578,1.126,.439,.603,.387,copper)
              tap(x,.877,1.566)
              if(id===66)for(let t=-2;t<=2;t++)face(x+.159*t,2.676,1.684,.051,t%2?gold:brass)
            }
            box(0,2.971,.945,4.351,.096,.346,copper)
          }
          if(id===66){
            // Expose the ruby columns behind the gauges. A slotted
            // catwalk and inspection ladder span all three casings.
            for(let j=-1;j<=1;j++){
              const x=1.403*j
              p(drum,m.glass,x,2.674,1.164,.633,.462,.488,0xd42651)
              for(const s of sides){
                post(x+.491*s,2.682,1.483,.041,.534,brass)
                post(x+.286*s,2.681,1.602,.017,.421,ivory)
              }
            }
            for(const s of sides){
              post(2.164*s,1.87,1.661,.052,3.081,bronze)
              post(1.776*s,1.87,1.661,.052,3.081,bronze)
              for(let j=0;j<9;j++)box(s*1.97,.474+.327*j,1.666,.426,.06,.064,brass)
            }
            box(0,3.289,1.602,4.386,.131,.322,iron)
            box(0,3.989,1.733,4.379,.064,.067,brass)
            for(let j=-5;j<=5;j++)box(j*.411,3.641,1.726,.048,.737,.048,brass)
            for(const s of sides){
              archPipe(.706*s,3.657,.703,1.02,copper)
              post(s*1.499,4.047,.974,.161,.651,bronze)
            }
          }else if(id===69){
            for(const s of sides){
              const x=s*1.429
              post(x,4.214,.966,.117,.793,brass)
              bands(x,2.059,.997,.647,2.093)
              for(const d of sides)post(x+d*.442,2.106,1.448,.036,2.037,steel)
              p(tank,m.tide,x,1.391,1.512,.427,1.481,.114,cold)
              for(const y of [1.517,2.553])box(x,y,1.615,.771,.063,.087,brass)
              archPipe(s*.731,4.321,.711,.726,brass)
            }
            dial(0,3.376,1.588,.319)
            box(0,1.893,1.591,.494,1.432,.094,ivory)
            for(let i=-4;i<=4;i++)box(-.066,1.869+.142*i,1.654,i%2?.19:.319,.028,.043,ink)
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
          // Splintered ice and slender running threads share the same lip.
          for(let j=-8;j<=8;j++){
            const u=j*.214,z=1.427+.101*sin(1.54*j)
            p(crystal,m.glass,u,1.53,z,.19,1.438-.112*Math.abs(j)+.172*sin(j*2.677),.167,j%2?0x478e99:ice,.087*j)
            if(j%3)p(drum,m.tide,u,3.076,z,.026+.021*cos(j*.738),3.128,.031,cold)
            p(sphere,m.glass,u,1.576,z,.151,.127+.058*cos(3*j),.127,ice)
          }
          for(const s of sides){
            const x=2.107*s
            line(x,4.819,s*.298,5.699,.762,.097,bronze)
            post(x,3.027,.782,.081,3.38,copper)
            for(const y of [1.681,3.086,4.648])post(x,y,.794,.127,.13,gold)
          }
          p(k.moon,metal,0,5.416,.789,.421,.406,.078,gold,.921)
        }else if(id===11||id===46){
          for(const s of sides){
            if(id===46){
              p(cup,metal,s*1.056,1.123,1.134,2.41,2.614,2.313,gold)
              p(drum,m.glow,s*1.056,2.614,1.131,.406,.032,.406,ruby)
              for(let j=0;j<4;j++)cable(s*(1.53+.17*j),3.018+j*.124,4.301)
              box(0,4.39,1.017,4.687,.189,.316,brass)
            }else{
              post(s*1.223,2.788,1.009,.088,3.304,brass)
              line(s*1.22,3.31,s*.486,4.644,1.011,.096,gold)
              lamp(s*1.392,1.146,1.438,.725)
            }
          }
          if(id===11){
            // The carmine glass receiver has two copper collars, a liquid
            // core, a crown vent and six curved cage bars.
            p(jar,m.tide,0,2.203,1.041,1.075,2.039,.527,ruby)
            for(const [y,r] of [[2.224,.823],[2.321,.872],[3.824,.984],[3.971,.744],[4.143,.716],[4.261,.711]])
              p(drum,metal,0,y,1.041,r,.091,.589,brass)
            for(let i=-2;i<=2;i++){
              const a=i*.494
              const x=sin(a),z=.532*cos(a)
              line(x*.751,2.399,x*1.113,3.071,1.038+z,.048,gold)
              line(x*1.113,3.071,x*1.061,3.781,1.052+z,.049,brass)
              face(x*1.123,3.071,1.051+z,.059,gold)
            }
            p(k.crownMark,metal,0,3.258,1.664,.426,.321,.061,gold)
            p(k.wineDrop,m.glow,0,2.681,1.648,.118,.317,.098,ruby)
            for(const s of sides){
              vat(1.863*s,1.139,.373,.942,claret)
              p(drum,m.tide,1.86*s,1.614,1.369,.272,.497,.121,ruby)
              archPipe(1.592*s,2.173,.358,.773,brass)
              post(s*1.222,3.616,.998,.127,.171,gold)
              p(k.volute,metal,s*.913,2.453,1.24,.749,.931,.161,brass,0,0,far,s===1?PI:0)
            }
            post(0,4.391,1.037,.234,.248,copper)
            p(k.crownMark,metal,0,4.48,1.044,.414,.378,.081,gold)
            box(0,2.209,1.039,2.499,.154,.229,brass)
            tap(0,2.239,1.011)
            drop(0,1.857,1.111,.076,.303,ruby)
            basin(0,1.114,.752,ruby)
          }else{
            // A ruby body with a flared lip, raised foot and gilded handles.
            p(jar,m.tide,0,1.616,1.06,.558,1.198,.492,ruby)
            post(0,1.36,1.058,.241,.465,brass)
            for(const [h,r] of [[1.219,.501],[1.613,.39],[2.402,.572],[2.778,.334],[3.381,.294],[3.49,.361]])
              post(0,h,1.064,r,.081,gold)
            post(0,3.046,1.067,.186,.741,claret)
            p(k.vineCrest,metal,0,1.913,1.573,.318,.421,.066,gold)
            for(const s of sides){
              p(hoop,metal,s*.454,2.774,1.05,.314,.395,.717,brass,-s*.487)
              for(let j=0;j<3;j++){
                const x=s*(1.539+.256*j)
                post(x,1.417,1.399,.053,.522,brass)
                lamp(x,1.639,1.409,.505+.165*j)
              }
              box(s*1.113,1.58,1.668,.082,.341,.084,brass)
              p(hoop,metal,1.056*s,2.462,1.141,.477,.462,.79,brass,0,quarter)
              for(let j=-1;j<=1;j++)p(pin,metal,s*1.056+j*.221,2.327,1.562,.067,.121,.048,red)
            }
            p(k.crownMark,metal,0,3.549,1.091,.373,.389,.15,gold)
          }
        }else if(id===85){
          // Three runoffs, each set at a different height on the main riser.
          box(0,4.233,.643,4.439,1.242,.188,wood)
          for(const y of [3.63,4.871])box(0,y,.746,4.513,.098,.237,brass)
          line(-1.891,4.182,-.381,4.182,.762,.063,gold)
          for(const j of [-1,0,1]){
            const x=1.097*j-.668,y=2.638+.344*j
            line(-.391,4.182,.341,4.197+.263*j,.768,.061,gold)
            line(.341,4.197+.263*j,1.471,4.197+.263*j,.759,.062,gold)
            p(cap,metal,1.495,4.197+.263*j,.776,.089,.229,.058,gold,-quarter)
            const elbow=tube([[1.994,1.087,1.06],[1.994,2.064,1.06],[1.819,y+.146,1.06],[x+.389,y+.146,1.06],[x,y,1.08],[x,y-.41,1.161]],.125,8,22)
            p(elbow,metal,0,0,0,1,1,1,brass)
            post(x,y-.343,1.16,.186,.114,gold)
            post(x+.571,y+.134,1.062,.161,.093,bronze,quarter)
            gear(x+.619,y+.132,1.271,.179,3)
            p(drum,m.tide,x,(y+1.107)/2,1.161,.086,y-1.861,.093,0x4cc4bf)
            p(sphere,m.glow,x,1.523,1.157,.138,.081,.103,cold)
            post(1.997,1.332+.416*j,1.058,.223,.163,copper)
          }
          basin(-.517,1.129,1.671)
          post(1.989,1.866,1.045,.164,1.682,copper)
          gear(1.971,1.796,1.343,.326)
        }else if(id===97){
          post(0,2.641,1.061,.18,2.99,brass)
          for(let i=0;i<3;i++){
            const y=1.13+i*1.079,r=1.861-.638*i
            basin(0,y,r,ruby)
            for(const h of [.177,.492])p(hoop,metal,0,y+h,1.064,h>.3?r:r*.829,.527,1.149,gold,0,quarter)
            for(let j=-4;j<=4;j++){
              const a=j*.282,x=r*sin(a),z=1.076+.532*cos(a)
              p(pin,metal,x,y+.388,z,.056,.143,.048,j%2?gold:brass)
              if(i&&!(j%2)){
                p(drum,m.tide,x,y-.043,z,.039,.991,.047,ruby)
                p(sphere,m.glow,x,y-.513,z,.081,.056,.068,ruby)
              }
            }
            for(const s of sides){
              p(stream,m.glow,0,y+1.476,1.139,r*.795,1.028,.986,ruby,0,0,far,s<0?PI:0)
              p(sphere,m.glow,.778*s*r,y+.521,1.13,.096,.077,.111,ruby)
            }
          }
          for(const s of sides){
            const x=s*1.871
            post(x,2.803,.854,.119,3.392,bronze)
            for(const y of [1.287,2.491,3.981,4.393])post(x,y,.854,.181,.117,gold)
            line(x,4.323,s*.261,5.209,.855,.112,gold)
            p(k.vineCrest,metal,s*1.396,4.043,.857,.457,.524,.087,brass,-.364*s)
            lamp(s*1.877,1.144,1.445,.984)
            line(s*.053,4.622,s*1.406,3.393,1.014,.069,brass)
            line(s*1.406,3.393,x,2.971,1.013,.051,gold)
          }
          p(k.crownMark,metal,0,5.014,.897,.382,.437,.079,gold)
          p(k.wineDrop,m.glow,0,4.637,1.061,.169,.418,.169,ruby)
          p(drum,m.tide,0,4.112,1.063,.062,.643,.069,ruby)
        }else{
          const n=id===9?5:3
          box(0,4.28,.73,4.286,.209,.346,bronze)
          for(let j=0;j<n;j++){
            const x=(j-(n-1)*.5)*4.12/n,y=id===73?3.964:3.21+.491*sin(j*2.175)
            if(id===73){
              post(x,3.169,.732,.298,3.847,bronze)
              for(const h of [1.759,2.113,3.399,4.002,4.692,4.893]){
                post(x,h,.732,.359,.107,gold)
                for(const s of sides)face(x+s*.214,h,.996,.039,brass)
              }
              p(pin,metal,x,5.188,.735,.222,.312,.189,brass)
              face(x,4.623,1.015,.282,brass)
              p(k.garnet,m.glow,x,4.616,1.113,.164,.24,.095,cold)
              for(const s of sides)post(x+s*.334,2.733,1.019,.038,2.516,gold)
              p(drum,m.tide,x,2.782,1.131,.183,2.476,.177,cold)
              for(const r of [.234,.392,.51])p(hoop,m.tide,x,1.638,1.119,r,.367,.745,cold,0,quarter)
              post(x,.689,1.039,.301,.991,bronze)
              post(x,.177,1.039,.504,.209,brass)
            }
            post(x,(y+4.321)/2,1.072,.156,4.36-y,brass)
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
            p(hoop,metal,x,y+h-.043,1.433,.311,.437,.236,gold)
            for(const s of sides){
              line(x+s*.183,3.212,x+s*.509,2.743,1.324,.186,i?green:claret,.232)
              line(x+s*.112,2.611,x+s*.391,1.399,1.373,.052,brass)
              line(x+s*.1,3.178,x+s*.269,2.408,1.426,.038,gold)
              p(pin,metal,x+s*.269,2.393,1.428,.078,.154,.052,gold)
            }
            for(const y of [1.431,1.53])p(hoop,metal,x,y,1.077,.521,.382,.569,brass,0,quarter)
          }else{
            p(sphere,m.plain,x,y+h+.089,1.075,.197,.232,.207,wood)
            p(k.crownMark,metal,x,y+h*.699,1.323,.184,.211,.036,gold)
            // Ruffled shoulders, a fitted bodice and open embroidered skirts.
            for(const s of sides){
              const u=x+s*.332
              p(sphere,m.plain,u,y+h*.826,1.112,.182,.327,.237,i?red:claret,s*.36)
              line(u,y+h*.831,x+s*.491,y+h*.512,1.151,.159,i?claret:red,.24)
              line(x+s*.177,y+h*.564,x+s*.473,y+.084,1.324,.034,gold)
              p(k.moonLeaf,metal,x+s*.293,y+.213,1.399,.155,.282,.047,brass,s*.258)
              p(drum,metal,x+s*.473,y+h*.59,1.153,.106,.089,.151,brass,s*.157)
            }
            for(let j=0;j<4;j++)face(x,y+h*(.553+j*.058),1.361,.028,gold)
            p(hoop,metal,x,y+.091,1.064,.534,.37,.644,gold,0,quarter)
          }
          for(const s of sides)line(x,y+h*.936,x+s*.417,y+h*.58,1.336,.049,brass)
          p(hoop,metal,x,y+h*.587,1.081,.412,.284,.47,brass,0,quarter)
          drop(x,y+h*.807,1.37,.076,.173,hot)
        }
        if(hood)box(0,.456,1.119,3.916,.103,1.106,oak)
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
          if(id===82){
            for(const s of sides){
              p(k.trumpet,metal,s*1.381,3.063,.951,1.157,.875,1.124,brass,-s*.392,.231)
              box(1.922*s,2.796,.698,.142,3.291,.174,oak)
              for(let j=0;j<6;j++){
                p(cone,m.plain,.972*s,.359+.118*j,1.073,.811,.124,.423,claret)
                p(drum,metal,.972*s,.411+.118*j,1.073,.817,.034,.428,brass)
              }
              archPipe(s*1.433,1.103,.473,1.157,copper)
            }
            box(0,1.437,1.202,3.759,.173,.779,iron)
            for(let j=-9;j<=9;j++){
              const x=.181*j
              box(x,1.562,1.281,.157,.083,.662,ivory)
              if(j%7!==2&&j%7!==-2)box(x+.088,1.629,1.127,.079,.109,.372,ink)
            }
          }
        }else if(a==='wick'){
          if(id===22){
            // The exchange head runs under a pair of curved brass rails.
            const arc=tube(Array.from({length:17},(_,i)=>[cos(i*PI/16),sin(i*PI/16),0]),.043,5,24)
            for(const r of [1.653,1.931])p(arc,metal,0,3.161,1.014,r,r,1.146,brass)
            for(let i=0;i<=16;i++){
              const a=PI*i/16
              rod(1.653*cos(a),3.161+1.653*sin(a),1.93*cos(a),3.161+1.93*sin(a),1.021,.034,bronze)
              face(1.833*cos(a),3.161+1.833*sin(a),1.09,.041,gold)
            }
            post(0,4.438,1.02,.093,1.389,bronze)
            gear(0,4.848,1.144,.339,7)
            p(tank,metal,0,2.171,1.01,.549,1.721,.487,green)
            p(drum,m.tide,0,2.913,1.397,.386,1.127,.149,cold)
            for(const y of [2.207,2.422,3.461,3.696])post(0,y,1.052,.567,.086,brass)
            for(let j=-2;j<=2;j++){
              const x=j*.194
              post(x,2.919,1.532,.028,1.124,brass)
              post(x,1.931,1.13,.043,.591,ivory)
            }
            box(0,3.862,1.038,3.751,.117,.177,oak)
            for(const s of sides){
              const x=1.938*s
              post(x,2.811,.724,.087,3.292,brass)
              for(let j=0;j<4;j++){
                const u=s*(.781+j*.234),h=.887+.281*cos(j*2.33)
                rim(u,3.786,1.151,.119,brass)
                post(u,3.641-h/2,1.147,.068,h,j%2?ivory:steel)
                post(u,3.64-h,1.146,.082,.118,brass)
                p(cap,m.plain,u,3.514-h,1.146,.047,.151,.043,ivory,PI)
              }
              for(const y of [1.211,2.841,4.446])post(x,y,.719,.171,.157,gold)
              face(x,3.178,1.154,.094,brass,.793)
              gear(x,3.178,1.543,.263,5)
              line(x,1.27,1.536*s,2.419,1.178,.091,brass)
            }
            p(bowl,metal,0,1.131,1.06,1.192,.378,.491,copper)
            p(drum,m.tide,0,1.456,1.061,1.067,.048,.447,cold)
            p(hoop,metal,0,1.461,1.069,1.218,.474,.918,brass,0,quarter)
            for(let i=-3;i<=3;i++)post(.367*i,1.281,1.11,.09,.314,brass)
            for(const s of sides)line(1.391,1.172,1.874+s*.151,1.886,1.365,.047,steel)
          }else{
            for(const y of [4.523,3.181]){
              box(0,y,.956,4.589,.151,.472,oak)
              for(let i=-6;i<=6;i++){
                const x=i*.301,h=.828+.23*cos(i*2.321+y)
                post(x,y-.211,1.132,.021,.449,ivory)
                post(x,y-.291-h/2,1.124,.078,h,ivory)
                p(cap,m.plain,x,y-.338-h,1.124,.081,.139,.079,ivory,PI)
              }
            }
            for(let j=-1;j<=1;j++)basin(1.341*j,1.12,.612,id===18?0xffd4a0:0x8ceeed)
          }
        }else{
          for(let j=0;j<3;j++){
            const y=1.226+j*.676,z=1.488-j*.412
            box(0,y,z,4.227,.201,.414,wood)
            if(j)for(const s of sides)box(s*1.927,(y+1.138)/2,z,.109,y-1.131,.239,brass)
            for(let i=-5;i<=5;i++){
              const h=.227+.181*cos(i*2.576+j)**2+j*.119
              lamp(i*.365,y+.099,z,h)
              if((i+j)%3===0){
                const x=i*.365+.046
                post(x,y+h*.747+.076,z+.048,.042,h*.541,ivory)
                p(sphere,m.plain,x,y+.105,z+.049,.137,.024,.121,ivory)
              }
            }
            box(0,y+.067,z+.218,4.276,.038,.035,gold)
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
              for(let j=0;j<3;j++){
                const x=(.569+j*.419)*s
                box(x,1.613,1.663,.301,.291,.042,ivory)
                box(x,1.651,1.692,.195,.031,.021,wood)
                face(x,1.531,1.702,.056,red,.034)
              }
              for(let j=0;j<6;j++){
                const y=1.445+j*.526
                box(s*1.991,y,1.098,.434,.491,.801,wood)
                box(s*1.991,y+.063,1.503,.276,.133,.041,brass)
                face(s*1.991,y-.064,1.513,.056,gold)
              }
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
          for(let i=-3;i<=3;i++){
            const x=i*.374,h=3.088-.165*Math.abs(i)
            p(sphere,metal,x-.153*cos(i*2.02),h,1.438,.069,.094,.068,brass)
            p(pin,metal,x,2.181,1.51,.074,.144,.073,i%2?green:red)
            for(const t of sides)line(x,2.147,x+t*.17,1.847,1.531,.035,bronze)
          }
          p(drum,m.plain,0,1.352,1.081,1.01,.231,.485,claret)
          for(const s of sides){
            const x=1.738*s
            for(let j=0;j<3;j++)p(hoop,metal,x,2.533+.311*j,1.116,.38,.366,.973,j%2?gold:bronze,0,quarter)
            post(x,2.944,1.122,.065,2.102,iron)
            p(cap,metal,x,3.959,1.121,.137,.359,.119,gold)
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
          p(hoop,metal,0,3.098,1.347,2.091,.669,1.251,gold,.487,-.327)
          for(let i=0;i<14;i++){
            const a=i*PI/7
            const x=2.093*sin(a),y=.691*cos(a)
            p(pin,metal,x*.883-y*.468,3.098+x*.468+y*.883,1.35-y*.323,.077,.097,.059,i%2?brass:gold,a)
          }
          for(let i=-2;i<=2;i++)p(crystal,m.glass,i*.231,1.139,1.207,.158,1.42-.347*Math.abs(i),.183,ice,-i*.209)
          for(let j=-4;j<=4;j++)p(pin,m.edge,j*.442,1.276,1.091,.21,.272,.225,stone,j*.61)
        }else{
          if(id===92){
            for(const s of sides){
              box(s*.788,1.416,1.109,.247,.612,.798,oak)
              box(s*.824,1.708,1.117,.631,.094,.838,brass,s*.439)
            }
            barrel(0,2.646,1.269)
            for(const s of sides){
              const x=s*1.739
              post(x,2.997,.883,.109,3.819,brass)
              for(const y of [1.336,1.833,3.711,4.694])post(x,y,.886,.178,.149,copper)
              line(x,4.727,.061*s,5.419,.868,.098,brass)
              for(let j=0;j<4;j++){
                const u=(.284+.329*j)*s
                line(u,4.674-.119*j,u,5.349-.151*j,.792,.051,gold)
                p(pin,metal,u,4.562-.119*j,.792,.069,.211,.073,brass)
              }
              rim(x,3.271,.972,.288,brass)
              p(k.wineDrop,m.glow,x,3.344,1.057,.152,.318,.144,ruby)
              for(let i=0;i<3;i++)lamp((1.369+.26*i)*s,1.133,1.49,.227+i*.153)
            }
            basin(0,1.132,.827,ruby)
            p(k.crownMark,metal,0,4.258,1.036,.521,.469,.091,gold)
            rim(0,2.621,1.044,1.416,gold)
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
              const x=s*1.24
              post(x,3.169,.894,.132,3.861,oak)
              for(const y of [1.319,1.728,2.874,4.529,4.944])post(x,y,.906,.169,.115,gold)
              line(x,5.013,s*.107,5.322,.849,.138,brass)
              box(x,2.839,1.471,.063,2.8,.056,gold)
              p(k.vineCrest,metal,s*.517,4.326,1.184,.479,.692,.079,gold,-s*.681)
              box(s*1.349,1.403,1.163,.392,.491,.537,wood)
              for(let j=0;j<4;j++)face(x,1.966+j*.534,1.503,.058,brass)
              p(k.wineDrop,m.glow,x,3.099,1.582,.077,.183,.079,ruby)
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
              // Gabled reliquary with a pinnacle at each spring of the arch.
              for(const s of sides){
                const x=s*1.247
                line(x,4.108,0,5.143,.989,.143,brass,.323)
                line(x,3.882,0,4.886,1.189,.067,gold)
                post(x,3.128,.994,.136,2.613,brass)
                for(const y of [2.059,3.844,4.051,4.311])post(x,y,.991,.214,.113,gold)
                p(cap,metal,x,4.796,1,.132,.843,.163,gold)
                for(let j=0;j<4;j++){
                  const u=(.16+.27*j)*s
                  p(pin,metal,u,5.219-.833*Math.abs(u),.994,.083,.183,.063,gold)
                }
                lamp(s*1.763,2.404,1.095,.791)
                post(s*1.763,2.367,1.082,.298,.087,brass)
                line(x,2.012,s*1.763,2.316,1.062,.083,brass)
                p(k.vineCrest,metal,x*.512,4.018,1.221,.463,.419,.09,gold,-s*.452)
                for(let i=0;i<3;i++)p(sphere,m.plain,s*(.284+.2*i),2.216,1.338,.106,.182+.051*i,.054,red)
              }
              p(k.crownMark,metal,0,4.872,1.266,.393,.392,.072,gold)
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
            p(jar,metal,s,1.117,1.024,.595,h,.521,id===51?green:claret,tilt)
            p(robe,m.plain,lid,1.051+h,1.027,1.066,.296,1.154,ivory,tilt)
            post(lid,1.186+h,1.025,.368,.086,brass,tilt)
            crest(s,1.478,1.542,.272)
            p(jar,metal,s,3.8,.987,.43,.788,.413,oak)
          }
          if(id===51){
            p(drum,m.tide,0,1.309,1.078,2.134,.078,.537,cold)
            // A bronze cage around three sealed submerged amphorae.
            for(const s of sides){
              const x=2.061*s
              post(x,2.588,1.544,.056,2.946,brass)
              for(const y of [1.224,2.999,3.729])post(x,y,1.538,.108,.124,gold)
              for(let j=0;j<3;j++){
                const y=1.461+.389*j,a=s*(1.314+.058*j)
                p(hoop,metal,a,y,1.021,.545,.506,.779,bronze,0,quarter)
              }
            }
            for(const y of [1.263,1.647,3.038])box(0,y,1.594,4.293,.071,.064,brass)
            for(let j=-4;j<=4;j++){
              const x=.488*j,h=.468+.138*cos(j*3.16)
              p(crystal,m.glass,x,1.238,1.482,.117,h,.116,0x4c9d99,.28*cos(j*3))
              p(hoop,m.glow,x,1.437+h,1.545,.051,.047,.529,cold)
              p(hoop,m.tide,x+.087,1.613+h,1.535,.073,.079,.478,ice)
            }
            for(let i=0;i<4;i++)p(hoop,metal,0,1.647+i*.302,1.028,.589,.553,.81,brass,0,quarter)
          }
          if(id===74)for(const s of sides){
            post(1.945*s,2.413,1.511,.036,2.54,oak)
            box(1.94*s,3.657,1.509,.41,.101,.137,brass)
            for(let j=-2;j<=2;j++)box(s*1.94+j*.091,3.768,1.509,.035,.204,.056,iron)
          }
        }else if(a==='resin'){
          p(cauldron,metal,0,1.129,1.062,1.095,.871,.547,bronze)
          p(drum,m.glow,0,1.958,1.059,.877,.096,.444,hot)
          for(const s of sides){
            box(s*2.098,4.359,.859,.291,.262,.414,brass)
            line(s*2.127,4.411,0,3.429,1.047,.194,wood)
            for(let j=0;j<6;j++){
              const x=(j*.28+.153)*s,y=3.437+Math.abs(x)*.467
              line(x,y,x+s*.58,y+.66,1.013,.063,oak)
              for(let i=0;i<4;i++)line(x+s*.11*i,y+.133*i,x+s*(.021+.105*i),y+.336+.148*i,1.024,.081,green)
              for(let i=0;i<4;i++){
                const u=x+s*.153*i,v=y+.162*i
                line(u,v,u-.104*s,v+.283,1.076,.044,0x465c30)
                line(u,v,u+.27*s,v+.1,1.027,.058,green)
              }
              p(crystal,metal,x,y-.743+.234*sin(j*4.87),1.051,.129,.773-.236*sin(j*4.87),.126,j%2?copper:gold)
              drop(x,y-.779+.24*sin(j*4.87),1.091,.067,.314-.141*sin(j*4.87),hot)
            }
            for(let j=0;j<3;j++){
              const y=1.311+j*.39
              face(s*1.602,y,1.109,.201,oak,1.112)
              rim(s*1.602,y,1.679,.124,copper,.69)
              for(let u=0;u<4;u++)p(pin,metal,s*(1.352+.198*u),2.348+.111*cos(j*1.5+u),1.054+.192*j,.189,.169,.151,(u+j)%2?gold:brass,.63*u)
            }
          }
        }else{
          for(const s of sides){
            post(2.178*s,2.921,.911,.093,3.712,oak)
            for(const y of [1.289,3.134,4.609])post(s*2.177,y,.914,.13,.131,brass)
          }
          for(const y of [3.119,4.643]){
            box(0,y,.986,4.58,.148,.283,wood)
            for(let j=-4;j<=4;j++){
              const x=j*.461,h=.987+.257*cos(j*2.18+y)
              post(x,y-.16,1.139,.028,.286,ivory)
              p(fish,metal,x,y-.297-h,1.149,1,h,.847,j%2?steel:0x6c8e99,j*.023)
              rim(x,y-.123,1.134,.097,brass)
              for(const s of sides)p(pin,metal,x+.076*s,y-.329,1.158,.071,.184,.047,0x6e8c83,-s*.51)
              face(x,y-h+.019,1.319,.054,gold)
              face(x,y-h+.019,1.36,.035,ink,.029)
              line(x-.12,y-h-.099,x+.121,y-h-.117,1.314,.026,0x9c4741)
              for(let i=0;i<3;i++)box(x,y-.298-h*(.46+.116*i),1.302,.139,.031,.033,ivory,-.361)
            }
          }
          box(0,1.207,1.073,2.014,.157,.774,oak)
          p(fish,metal,.029,1.421,1.331,1.049,1.539,.827,steel,quarter)
          face(-.298,1.424,1.508,.04,iron)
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
            for(const s of sides){
              box(s*2.145,2.158,.771,.194,4.181,.372,wood)
              for(let j=0;j<4;j++){
                const y=1.954+.61*j
                box(s*1.679,y,1.026,.899,.129,.916,oak)
                for(let i=-1;i<=1;i++){
                  const x=s*1.688+.251*i
                  face(x,y+.199,1.139,.128,wood,.783)
                  face(x,y+.199,1.541,.092,0xca8752,.028)
                }
              }
              for(let i=0;i<3;i++)line(.2*s,2.154,.553*s,2.211+.191*i,1.643,.022,ink)
            }
            box(0,4.259,.784,4.594,.156,.462,oak)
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
              box(0,1.329,1.08,4.117,.114,1.174,oak)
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
              for(const y of [1.68,3.346])box(0,y,.978,4.416,.194,.439,oak)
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
              // Moulded sleepers sit on the two rails. The bark breaks
              // away along the grain and fine roots hang off the wet timber.
              for(const j of [0,1]){
                const y=2.177+j*2.144
                post(0,y,.926,.277,4.01,j?wood:oak,quarter)
                for(let i=-6;i<=6;i++){
                  const x=.29*i,v=y+.103*sin(i*1.979+j)
                  line(x-.189,v,x+.167,v+.09*cos(i*4.106),1.209,.081,i%2?dark:wood)
                  if((i+j)%3)continue
                  for(const s of sides){
                    const root=tube([[x,v,1.213],[x+.073*s,v-.176,1.265],[x-.063*s,v-.357,1.311],[x+.209*s,v-.544,1.322],[x+.238*s,v-.573,1.389]],.026,4,8)
                    p(root,m.plain,0,0,0,1,1,1,dark)
                    p(sphere,m.plain,x+.116*s,v+.147,1.152,.204,.108,.127,0x60643b)
                  }
                }
                for(const s of sides){
                  box(1.964*s,y,.974,.268,.627,.733,iron)
                  box(1.969*s,2.829,.749,.174,3.479,.262,oak)
                  face(1.962*s,y,1.341,.079,brass)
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
          }else if(id===32){
            frame(4.798,2.152)
            for(let j=0;j<2;j++){
              const y=1.473+2.11*j
              box(0,y-1.021,1.031,4.312,.212,1.174,oak)
              post(0,y,.979,.167,4.232,iron,quarter)
              for(let i=-6;i<=6;i++){
                const x=.297*i,r=.831+.111*cos(i*1.123-j)
                p(hoop,metal,x,y,1.033, .574,r,1.724,i%3?brass:iron,0,0,far,1.239+.074*cos(j+i))
                box(x,y-r,1.039,.126,.09,.613,wood)
              }
              for(const u of [-1.041,.349,.433,1.581]){
                box(u,y,.531,.076,1.942,.147,oak)
                face(u,y-.928,1.606,.054,gold)
              }
            }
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
            for(const s of sides){
              const x=.894*s
              post(x,2.729,1.048,.43,.193,brass)
              rod(x,3.617,x+s*.772,3.138,1.322,.062,steel)
              post(s*1.683,3.096,1.36,.107,.376,oak)
              box(s*1.481,1.414,1.069,.231,1.641,.613,wood)
              for(const y of [1.081,1.979,2.467])box(s*1.475,y,1.147,.332,.147,.786,brass)
            }
            spool(0,.421,.192,2.429)
          }else if(id===86||id===74){
            p(tank,metal,0,.831,1.064,1.39,1.424,.529,id===74?claret:bronze)
            bands(0,1.562,1.073,1.423,1.057)
            for(let i=-5;i<=5;i++){
              const x=.237*i,z=1.628-.012*i*i
              box(x,1.587,z,.169,1.004,.074,i%2?oak:wood)
              if(id===86)p(crystal,m.glass,x,2.144,z-.138,.181,.236+.152*cos(i*2.874),.142,i%2?0xe1b6cf:red,i*.086)
              else p(sphere,m.plain,x,2.137,z-.088,.137,.156,.124,i%2?claret:red)
            }
            tap(0,1.17,1.653)
            for(const s of sides){
              gear(s*1.401,3.649,1.164,.289,3)
              line(s*1.421,3.589,0,3.164,1.149,.073,brass)
              post(s*1.423,2.969,1.126,.082,1.159,gold)
              box(s*1.07,2.431,1.078,.318,.314,1.014,brass)
            }
          }else if(id===78){
            for(let i=0;i<8;i++){
              box(0,.878+i*.111,1.049,2.144-i*.064,.109,1.017,i%2?ivory:claret)
              box(-.609+i*.156,.873+i*.111,1.598,.133,.097,.057,brass)
            }
            box(0,1.819,1.082,2.489,.283,1.018,bronze)
            box(0,1.997,1.082,2.308,.081,.936,gold)
            p(k.crownMark,metal,0,2.391,1.557,.269,.261,.106,gold)
            for(const s of sides){
              post(s*1.154,1.538,1.023,.101,1.562,brass)
              gear(1.367*s,3.866,1.127,.371,4)
              rod(1.357*s,3.849,.023*s,3.193,1.081,.067,brass)
              post(1.402*s,2.941,1.094,.092,.812,bronze)
            }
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
            if(id===45){
              for(let i=-3;i<=3;i++){
                const x=i*.295
                p(cap,metal,x,2.162,1.538,.161,.451,.162,gold)
                face(x,2.081,1.674,.063,red)
              }
              gear(1.496,3.216,1.283,.381,5)
              rod(.072,3.212,1.481,3.212,1.153,.054,copper)
              p(k.crownMark,metal,0,1.207,1.603,.568,.444,.057,gold)
            }
            if(id===8){
              for(let j=-6;j<=6;j++)p(sphere,m.plain,j*.183,2.198,1.273,.128,.124,.13,j%2?red:claret)
              basin(0,.247,.664,ruby)
            }
          }
        }else if(a==='bellows'){
          for(const s of sides){
            const x=.989*s
            post(x,.439,1.046,.748,.426,wood)
            for(let j=0;j<7;j++){
              const r=.791-.047*j
              p(cone,m.plain,x,.792+j*.376,1.089,r,.341,.421,red)
              p(cone,m.plain,x,1.043+j*.376,1.089,r,.33,.421,claret,PI)
              p(drum,metal,x,.936+j*.376,1.089,r,.065,.428,brass)
            }
            post(x,3.449,1.042,.242,.559,bronze)
          }
          archPipe(0,3.709,.991,.878,brass)
          face(0,4.443,1.081,.22,iron,.219)
          dial(0,4.443,1.178,.346)
        }else{
          const fan=a==='fan',saw=a==='saw',y=saw?2.284:2.449
          if(saw){
            for(const s of sides)line(0,y,s*1.391,.618,.792,.181,wood,.341)
            post(0,y,1.036,.144,.903,brass,0)
            p(sawBlade,metal,0,y,1.073,1,1,1,0xb7b1a6)
            for(let i=0;i<28;i++){
              const a=i*tau/28
              const x=cos(a),v=sin(a)
              line(x*1.045,y+v*1.045,1.438*x,y+1.438*v,1.181,.024,i%2?steel:0x766858,.019)
              if(i%4===0)face(.793*x,y+.793*v,1.185,.061,iron,.047)
            }
            rim(0,y,1.195,.645,iron)
            gear(0,y,1.263,.48,4)
            gear(1.59,3.702,1.216,.529,4)
            line(-.804,3.541,1.302,4.152,1.17,.074,wood)
            line(1.15,1.386,2.022,3.421,1.17,.071,wood)
            for(const s of sides)box(1.58*s,.413,1.051,.429,.352,.926,wood)
            box(0,.653,1.07,4.427,.235,1.146,wood)
            if(id===98){
              // Feed table in front of the sunk blade, with an iron fence.
              box(0,1.708,1.531,4.481,.231,.347,oak)
              box(0,1.865,1.501,4.412,.082,.239,steel)
              for(let i=-9;i<=9;i++){
                const x=.226*i
                face(x,1.708,1.712,.062,brass)
                if(i%3===0)p(pin,m.plain,x,.819+.02*cos(i*4),1.395,.117,.054,.189,oak,i*.568)
              }
              for(const s of sides){
                post(1.662*s,1.119,1.421,.122,1.178,iron)
                box(s*1.669,1.411,1.517,.271,.083,.458,gold)
                gear(s*1.589,1.091,1.592,.25,4)
              }
              box(-1.369,2.051,1.533,1.719,.273,.312,wood)
              box(-1.521,2.261,1.532,1.427,.151,.301,oak)
            }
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
              for(const s of sides){
                line(0,y,1.814*s,.321,.851,.223,oak)
                box(s*1.684,.401,.983,.451,.301,.991,bronze)
                line(s*1.685,.507,s*1.684,1.837,1.228,.082,brass)
              }
              rim(0,y,1.434,1.574,iron)
              for(let i=0;i<12;i++){
                const a=i*PI/6,x=sin(a),z=cos(a)
                line(.477*x,y+.477*z,1.566*x,y+1.566*z,1.421,.034,gold)
                face(1.754*x,y+1.754*z,1.394,.046,gold)
              }
              box(0,.343,1.033,3.993,.187,.632,wood)
              p(k.moon,metal,0,y,1.603,.231,.221,.105,gold,.891)
            }else{
              box(0,4.692,.971,4.519,.358,.711,wood)
              for(let j=-3;j<=3;j++){
                const r=.064+.017*sin(j*2.63)
                p(drum,m.tide,.106*j-1.64,2.561,1.519+.049*cos(j*1.143),r,3.973,r,j%2?0x15838c:0x58b6c9)
              }
              for(let j=0;j<12;j++){
                const a=j*PI/6
                const x=sin(a),z=cos(a)
                line(.418*x,y+.418*z,1.737*x,y+1.737*z,1.247,.077,brass)
                box(1.84*x,y+1.84*z,1.27,.451,.184,.415,j%2?oak:copper,-a)
                face(1.749*x,y+1.749*z,1.526,.048,gold)
              }
              for(const s of sides){
                box(2.034*s,1.649,.749,.179,2.617,.442,wood)
                line(0,y,s*2.077,y,.693,.247,wood,.229)
                post(s*1.213,4.386,.854,.068,.433,brass)
              }
              box(-1.671,4.459,1.266,.918,.153,.914,copper)
              for(let i=-4;i<=4;i++)p(pin,m.tide,-1.479+i*.157,.736+.11*sin(i),1.583,.187,.139,.091,cold,.36*i)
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
          // The winch and the ice sling each have a separate lock.
          gear(-.613,1.027,1.505,.412)
          line(-.591,1.059,-.227,1.526,1.588,.084,iron)
          face(-.211,1.536,1.61,.112,oak,.227)
          for(const j of [1.194,2.571,3.829,4.473])post(-1.573,j,1.04,.274,.119,gold)
          for(const s of sides){
            const x=1.339+.45*s
            post(x,1.424,1.54,.049,1.183,brass)
            rim(x,1.928,1.526,.117,brass)
            p(crystal,m.glass,x-.168*s,1.866,1.234,.326,.591,.259,ice,-.431*s)
            line(x,1.877,1.332,2.431,1.472,.057,brass)
            p(crystal,m.glass,x,.196,1.031,.422,.473,.358,ice,.141*s)
          }
          p(bowl,metal,1.317,.137,1.035,.945,.259,.54,bronze)
          rim(1.331,2.488,1.136,.174,brass)
          line(-1.617,2.479,1.303,4.492,.908,.126,copper)
        }else{
          p(cauldron,metal,1.329,.648,1.069,.719,1.109,.553,copper)
          p(drum,m.tide,1.319,1.72,1.061,.594,.062,.473,ruby)
          for(const s of sides){
            line(1.329,2.488,1.326+s*.617,1.673,1.134,.057,gold)
            rim(1.326+s*.654,1.658,1.098,.117,brass)
            post(-1.567,2.729+s*.777,1.023,.281,.107,gold)
            p(k.vineCrest,metal,1.311+s*.251,1.053,1.518,.221,.268,.052,gold)
          }
          bands(1.33,1.148,1.059,.729,.987)
          line(-1.539,3.876,.176,3.571,1.168,.09,brass)
          p(pin,metal,-1.573,4.689,1.018,.19,.238,.147,gold)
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
          // A graduated whalebone comb and two hanging sample teeth.
          for(let j=-8;j<=8;j++)box(j*.237,4.687,1.341,.027,j%4?.107:.171,.035,brass)
          for(const s of sides){
            cable(2.023*s,1.927,2.819,1.162)
            p(cap,m.plain,2.023*s,1.816,1.151,.112,.427,.101,bone,PI)
            post(2.023*s,2.013,1.151,.131,.082,brass)
            for(let j=0;j<7;j++){
              const x=s*(.364+j*.241)
              post(x,3.982-.052*j*j/4,1.211,.057,.262,bone)
              p(cap,m.plain,x,3.883-.052*j*j/4,1.282,.052,.332-.023*j,.049,bone,PI)
            }
          }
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
              spool(0,4.432,.204,2.076)
              for(const s of sides){
                post(s*1.384,2.573,.619,.106,4.279,wood)
                line(s*1.392,4.052,s*.671,4.697,.698,.124,brass)
                gear(s*1.364,4.386,.941,.361,4)
                p(cap,m.plain,s*1.379,4.992,.648,.126,.529,.128,bone)
                cable(s*.832,1.105,4.281,.76)
              }
              face(1.355,4.372,1.183,.086,brass,.243)
          line(1.347,4.381,1.798,3.912,1.257,.079,brass)
              face(1.824,3.88,1.272,.091,oak,.357)
              bucket(0,1.24,cold)
              p(sphere,m.plain,0,3.821,1.186,.556,.43,.348,bone)
              for(const s of sides){
                face(s*.243,3.912,1.468,.151,ink)
                rim(s*.243,3.912,1.521,.148,stone,.557)
                p(sphere,m.plain,.299*s,3.751,1.455,.191,.101,.101,ivory,.316*s)
                line(s*.159,3.713,s*.052,3.151,1.551,.048,stone)
                face(s*.067,3.524,1.632,.041,ink,.027)
                line(.603*s,4.014,.937*s,4.169,1.027,.079,brass)
                p(k.wineDrop,metal,.941*s,4.012,1.046,.094,.219,.088,bronze)
              }
              p(cap,m.plain,0,3.417,1.416,.249,1.016,.257,ivory,PI)
              p(k.garnet,metal,0,3.07,1.589,.044,.262,.061,bronze)
            }else{
              p(bowl,m.edge,1.392,.474,1.289,.51,.738,.47,stone)
              rod(1.344,1.014,1.944,2.122,1.296,.15,stone)
              for(let i=-4;i<=4;i++){
                const x=i*.235
                p(pin,m.plain,x,.99+.118*sin(i*7),1.131,.21,.358,.18,ink,i*.923)
                p(pin,m.glow,x-.062,1.084,1.246,.134,.213,.131,i%2?0xe05f27:0x921f14,i*.318)
              }
              for(let j=-5;j<=5;j++)post(j*.19,.826,1.65,.038,.551,iron)
              box(0,.893,1.646,2.326,.069,.094,brass)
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
        p(sphere,metal,0,2.779,1.013,.813,.667,.341,green)
        for(const s of sides){
          const x=s*.553
          p(sphere,metal,x,2.669,1.327,.223,.159,.121,ink,.179*s)
          drop(x,2.631,1.432,.075,.181,hot)
          line(s*.089,2.654,s*.883,3.053,1.42,.143,brass)
          p(cap,metal,s*.418,1.741,1.444,.092,.474,.094,ivory,PI-s*.162)
          for(let j=0;j<3;j++){
            p(hoop,metal,s*(.867+.107*j),2.186+.267*j,1.326,.241,.278,.59,brass,-s*.266)
            line(.569*s,1.943,s*(1.081+.193*j),1.997+j*.266,1.442,.043,gold)
          }
        }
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
            if(id===54){
              p(billow,m.plain,x,y-.417,1.408,r*1.68,.92,.79,ivory)
              p(tank,m.tide,x,y+.396,1.063,.566,1.311,.467,ruby)
              bands(x,y+.987,1.053,.601,1.098)
              post(x,y+1.829,1.052,.112,.391,brass)
              line(x,y+1.895,0,5.09,.971,.096,copper)
              for(let j=-1;j<=1;j++)line(x+j*.124,y-.427,x+j*.303,y+.319,1.511,.018,brass)
            }
            post(x,y-.681,1.108,.063,.386,brass)
            drop(x,y-1.011,1.108,.041,.186,ruby)
            if(id===92){
              p(tank,metal,x,3.489,1.033,.485,.791,.411,copper)
              for(const j of sides)post(x,3.861+j*.409,1.049,.102,.392,brass)
              if(i)archPipe(x*.499,4.049,.681,.603,brass)
              p(cup,metal,x,1.139,1.061,1.788,1.526,1.778,gold)
              p(drum,m.tide,x,2.022,1.067,.308,.057,.314,ruby)
            }else if(id===87){
              p(jar,m.glass,x,1.134,1.042,.537,.938,.5,0x8f1330)
              p(drum,m.tide,x,1.414,1.041,.516,.179,.492,ruby)
              for(const h of [1.23,1.754,2.054])post(x,h,1.055,h>2?.332:.533,.066,brass)
              p(k.moon,metal,x,1.503,1.571,.177,.182,.044,gold,.763)
              for(const s of sides){
                post(x+.547*s,2.132,.926,.044,2.024,brass)
                line(x+.163*s,y-.209,x+.516*s,y+.399,1.389,.047,bronze)
              }
              p(hoop,metal,x,y+.274,1.133,r*.833,r*.688,.817,bronze,0,quarter)
              face(x,3.972,1.016,.172,bronze)
              p(pin,m.glow,x,3.976,1.145,.117,.174,.094,cold)
              post(x,4.175,1.031,.039,.406,brass)
            }else flask(x,1.129,1.109,green)
          }
        }else if(a==='sieve'){
          box(0,4.174,.789,4.519,.16,.274,wood)
          for(const s of sides){
            const x=s*(id===88?.838:1.012)
            box(x,4.109,.968,.118,.264,.331,brass)
          }
          if(id===88){
            grate(0,3.043,1.482)
            for(const s of sides){
              post(s*1.788,2.657,.897,.088,3.087,oak)
              for(let j=0;j<3;j++)p(billow,m.plain,s*1.776,1.21+j*.884,1.041,.586,.749,1,ivory)
            }
            for(let j=-6;j<=6;j++){
              const x=.207*j
              box(x,1.747,1.348,.174,1.017,.44,j%2?ivory:steel)
              box(x,2.188,1.358,.206,.113,.529,brass)
            }
            for(const h of [1.349,2.227])post(0,h,1.427,.067,3.313,bronze,quarter)
            gear(-1.454,1.843,1.445,.454,4)
            gear(1.469,1.836,1.445,.293,4)
          }else{
            for(const s of sides){
              grate(s*1.012,3.221,.901)
              for(const v of sides)post(s*1.031+.846*v,1.403,1.112,.049,.527,oak)
              for(let i=0;i<4;i++)p(hoop,metal,s*1.031,1.179+.131*i,1.114,.867,.476,.816,brass,0,quarter)
            }
          }
        }else if(a==='trays'){
          for(let j=0;j<5;j++){
            const y=1.119+.642*j
            box(0,y,.961,4.294,.113,.941,oak)
            for(let i=-1;i<=1;i++){
              const x=i*1.379
              p(bowl,m.plain,x,y+.057,1.051,.645,.197,.43,wood)
              box(x,y+.113,1.457,1.288,.139,.072,oak)
              box(x,y+.128,1.506,.349,.101,.036,ivory)
              for(const s of sides)face(x+s*.487,y+.111,1.511,.034,brass)
              for(let a=-3;a<=3;a++)p(pin,m.plain,x+a*.14,y+.246,1.051,.165,.092+.087*cos(j+a),.32,a%2?0x77ab72:0xcacda1)
            }
          }
          for(const s of sides)post(s*2.06,2.932,1.04,.084,3.79,iron)
        }else if(a==='sand'){
          // Four continuous strata taper towards the outlet. Keep the
          // aggregate loose at the surface, with the water gutter below.
          for(const [i,c] of [ink,stone,oak,ivory].entries()){
            const y=1.124+.152*i,h=1.124+.722*i
            const tier=new T.Shape()
            tier.moveTo(-2.034,y)
            tier.lineTo(2.059,h)
            tier.lineTo(2.059,h+.696)
            tier.lineTo(-2.034,y+.139)
            tier.closePath()
            p(new T.ExtrudeGeometry(tier,{depth:.919,bevelEnabled:false}),m.edge,0,0,.536,1,1,1,c)
          }
          for(let i=0;i<26;i++)for(let j=0;j<3;j++){
            const x=-1.977+i*.158,y=1.762+.0877*i,z=.708+.271*j
            p(pin,m.edge,x,y,z,.134,.088+.054*cos(i+j*4),.184,(i+3*j)%7?0xdbba79:stone,i*.718)
          }
          for(let j=0;j<=4;j++){
            const x=-2.019+1.014*j,h=.621+.568*j
            post(x,1.123+h/2,1.479,.061,h,oak)
            for(let i=1;i<=3;i++)face(x,1.124+.249*h*i,1.551,.037,brass)
          }
          line(-2.111,1.669,2.199,4.224,.802,.234,brass)
          line(-2.056,1.756,2.118,4.224,1.537,.072,gold)
          line(-2.056,2.11,2.118,4.572,1.534,.058,brass)
          for(let j=-3;j<=3;j++){
            const x=.647*j,h=3.025+.389*j
            post(x,h+.139,1.536,.046,.476,brass)
            p(pin,metal,x,h+.449,1.534,.064,.111,.064,gold)
            p(k.wineDrop,m.glow,x,1.557,1.632,.044,.152,.049,cold)
          }
          for(const y of [1.189,1.393])box(0,y,1.664,4.351,.042,.102,brass)
          p(drum,m.tide,0,1.433,1.602,2.135,.061,.112,cold)
          box(0,1.262,1.562,4.436,.212,.359,iron)
          box(0,1.371,1.566,4.197,.027,.254,ice)
        }else if(a==='frost'){
          if(id===79){
            // A faceted scale model, from the cracked plinth to the four
            // buttresses, blue lancets, crown drum and tapering spire.
            for(let j=0;j<3;j++){
              const r=1.152-.164*j
              p(k.slab,m.glass,0,1.253+j*.191,1.048,r*2,.208,.926,ice)
            }
            p(crystal,m.glass,0,1.711,1.038,.701,3.117,.433,0x4998bd)
            for(const [y,r] of [[1.854,.763],[2.696,.649],[3.482,.697],[3.636,.618],[4.013,.552]]){
              p(drum,m.glass,0,y,1.044,r,.105,.484,ice)
            }
            for(let j=-2;j<=2;j++){
              const x=j*.268,y=2.428-.189*Math.abs(j)
              post(x,y,1.431,.113,1.419,steel)
              p(crystal,m.glass,x,y+.619,1.441,.151,1.593-.229*Math.abs(j),.149,ice)
              p(k.ogive,m.glass,x,y-.633,1.554,.099,.568,.041,0x1b637f)
              p(pin,m.glow,x,y-.291,1.605,.05,.166,.026,cold)
            }
            for(const s of sides){
              const x=s*.873
              p(crystal,m.glass,x,1.378,1.036,.273,1.961,.249,ice)
              p(cap,m.glass,x,3.207,1.036,.271,1.076,.265,ice)
              p(pin,m.glow,x,3.752,1.044,.064,.117,.081,cold)
              line(x,2.507,.504*s,3.463,1.227,.106,ice)
            }
            p(cap,m.glass,0,4.421,1.054,.561,1.377,.446,ice)
            p(pin,m.glow,0,5.088,1.051,.092,.157,.087,cold)
            for(const s of sides){
              box(s*1.763,2.888,.869,.912,2.316,.231,oak)
              box(s*1.726,2.888,1.002,.79,2.154,.069,ivory)
              for(let j=0;j<4;j++)box(s*1.716,2.427+j*.261,1.052,.582-.088*j,.027,.021,iron)
              line(s*1.717,3.591,s*1.428,2.223,1.059,.031,ink)
            }
          }else if(id===76){
            // The crack follows the cutting guide and forks into the waste.
            p(k.slab,m.glass,1.319,1.671,1.022,.779,.951,1.002,ice,-.139)
            const crack=[[-.44,2.477],[-.688,2.274],[-.51,2.079],[-.707,1.903],[-.536,1.731],[-.921,1.516],[-.84,1.161]]
            for(const s of sides){
              const side=s<0?-1.811:.756,outline=new T.Shape()
              outline.moveTo(side,s<0?2.376:2.251)
              for(const [x,y] of crack)outline.lineTo(x+.099*s,y)
              outline.lineTo(side,1.161)
              outline.closePath()
              const cut=new T.ExtrudeGeometry(outline,{depth:.896,bevelEnabled:true,bevelThickness:.031,bevelSize:.033,bevelSegments:1})
              p(cut,m.glass,0,0,.61,1,1,1,ice)
              for(const [i,[x,y]] of crack.entries())if(i){
                const [u,v]=crack[i-1]
                line(x+.103*s,y,u+.103*s,v,1.548,.023,ivory)
                if(i%2){
                  const a=x+s*(.213+.12*i)
                  line(x+.099*s,y,a,y+.089,1.547,.024,steel)
                  line(a,y+.089,a+.107*s,y+.163,1.546,.012,ivory)
                }
              }
            }
            for(let i=-7;i<=7;i++)p(crystal,m.glass,i*.242,1.123,1.642,.147,.282+.214*cos(i*2.641),.118,ice,i*.139)
            for(const s of sides){
              post(s*1.991,2.812,.987,.091,3.483,brass)
              post(s*1.991,2.246,1.004,.154,.47,bronze)
              line(s*1.988,3.921,s*.939,4.756,.993,.113,oak)
              gear(1.865*s,3.953,1.106,.342,5)
              lamp(s*2.081,1.141,1.418,.789)
            }
            box(0,4.673,.983,4.281,.218,.438,wood)
            cable(-.579,3.308,4.551)
            post(-.573,3.062,1.211,.101,1.182,iron)
            box(-.573,2.716,1.227,1.744,.283,.156,steel)
            for(let i=-7;i<=7;i++)p(cap,metal,-.573+.117*i,2.503,1.237,.068,.186,.057,steel,PI)
            p(k.crownMark,metal,0,4.354,1.127,.464,.369,.096,gold)
          }else{
            const snow=id===44
            if(snow){
              for(let j=-8;j<=8;j++){
                const x=j*.228,h=.194+.093*sin(j*1.61)
                p(sphere,m.plain,x,2.427,1.446,.263,h,.236,ivory)
                p(cap,m.glass,x,2.422-h,1.591,.094,h*1.743,.083,ice,PI)
                p(crystal,m.glass,x,1.133,1.578,.169,.28+.229*cos(j*1.163),.129,j%2?ice:steel,.132*sin(j))
              }
              for(const s of sides){
                const x=2.011*s
                post(x,1.936,1.173,.096,1.792,bronze)
                post(x,2.861,1.172,.173,.154,brass)
                p(k.garnet,m.glow,x,3.096,1.173,.142,.424,.141,cold)
              }
            }
            for(let j=0;j<2;j++)for(let i=-2;i<=2;i++){
              const x=.766*i,y=1.486+j*.681
              p(k.slab,metal,x,y,1.086,.731,.65,.816,snow?0xd6e7ff:ice)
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
          for(const s of sides){
            const x=.913*s
            for(let i=-2;i<=2;i++){
              p(crystal,m.glass,x+.082*i,1.317,1.372,.089,.43+.171*sin(i*3+s),.106,i%2?ice:steel,-.205*i)
              p(pin,m.edge,x+.063*i,1.742,1.338,.061,.085,.043,ivory)
            }
            post(x,2.688,.968,.066,.842,copper)
            face(x,2.828,1.104,.158,brass,.36)
          }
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
          for(const s of sides){
            const x=1.839*s
            line(x,4.026,x*.646,3.718,.813,.053,brass)
            cable(1.172*s,3.098,3.749,.842)
            p(k.lampBell,metal,1.172*s,3.122,.847,.944,.592,.819,brass)
            p(k.garnet,m.glow,1.172*s,2.841,.874,.163,.361,.162,hot)
            for(let i=0;i<4;i++){
              const u=(1.214-.357*i)*s
              p(crystal,m.glass,u,1.296,1.308,.161,.717+.276*i,.154,i%2?0xf3cfe8:0xd192ac,-.419*s)
            }
          }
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
            box(x,1.461,1.659,.55,.081,.136,brass)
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
          for(const s of sides){
            const x=.884*s
            gear(x,3.653,1.126,.399,5)
            line(x,3.651,x+s*.612,3.259,1.267,.059,bronze)
            post(x+s*.611,3.281,1.316,.058,.341,wood)
            for(let j=0;j<4;j++){
              const u=(.218+.451*j)*s
              p(tongue,m.flame,u,2.397,1.293,.171,.33+.107*j,.135,j%2?0xbd431e:0xf84c14)
              box(u,2.171,1.591,.351,.089,.082,brass)
            }
          }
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
