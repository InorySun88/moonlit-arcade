import * as T from './vendor/three.js'
import {towerSite} from './avenue-plan.js'
import {PI,sin,cos,tau} from './geometry.js'

// In a façade's coordinates u runs along the wall and v points out of it.
// Structural silhouettes stay on the skyline. Small carvings use local batches.
const skyline=1960,masonry=465,detail=184,close=92,sides=[-1,1]
const basalt=0x656977,ash=0x9a9da4,ivory=0xe4d6be,stone=0xbcb7ad
const midnight=0x20212b,coal=0x353541,brass=0xd79245,gold=0xf8c574
const iron=0x48414a,crimson=0x981c36,copper=0x32746b,oak=0x4d3030
const honey=new T.Color(1.3,.527,.128),lamplight=new T.Color(3.21,1.294,.26)
const garnet=new T.Color(.837,.116,.057),sea=new T.Color(.134,.626,.673)

export function avenueFoundations({layout,m,kit,put,cube,drum,disc,cap}){
  const metal=m.bronze,edge=m.edge
  function elevation(x,z,yaw=0){
    const ca=cos(yaw),sa=sin(yaw)
    return (g,mat,u,y,v,w,h,d,color,range=detail,r=0,rx=0,rz=0)=>
      put(g,mat,x+ca*u+sa*v,y,z-sa*u+ca*v,w,h,d,color,yaw+r,rx,rz,range)
  }
  function block(p,u,y,v,w,h,d,c,far=masonry,mat=m.stone){
    p(cube,mat,u,y,v,w,h,d,c,far)
  }
  function pier(p,u,y,v,r,h,range=masonry){
    const trim=Math.min(.955,r*1.47,h*.143)
    p(kit.clusteredPier,edge,u,y,v,r,h,r,stone,range)
    for(const end of [0,1]){
      p(kit.abacus,edge,u,y+h*end+(end?-trim:trim),v,1.29*r,trim,1.29*r,ivory,detail,PI/8,end?0:PI)
      p(drum,metal,u,y+h*end+(end?-1:1)*trim*.214,v,r*1.258,.073,r*1.258,brass,detail)
    }
  }
  function pinnacle(p,u,y,v,r,h,c,far=masonry){
    if(r>.7)p(kit.pinnacle,edge,u,y,v,r,h*.899,r,c,far,PI/8)
    else p(cap,edge,u,y+h*.452,v,r,h*.904,r,c,far,PI/8)
    p(cap,metal,u,y+h*.894,v,r*.152,h*.212,r*.152,gold,far)
    p(drum,metal,u,y+.045*h,v,r*.98,h*.023,r*.98,brass,detail)
  }

  // Carved stone surrounds, three actual openings and a cusped light above.
  function window(p,west,u,y,v,w,h,far=masonry){
    p(kit.ogive,m.plain,u,y,v+.155,w*1.073,h*1.05,.263,midnight,far)
    p(kit.ogive,west?m.ruby:m.glass,u,y,v+.211,w*.994,h*.993,.093,ivory,detail)
    p(kit.tracery,edge,u,y,v+.529,w,h,.245,stone,detail)
    p(kit.archivolt,edge,u,y,v+.674,w,h,.667,ivory,far)
    p(kit.giltRib,metal,u,y,v+.71,w*1.025,h*1.006,.14,brass,detail)
    p(kit.trefoil,m.glow,u,y,v+.274,w,h,.047,west?garnet:sea,detail)
    if(w>1.1)p(kit.dialRim,metal,u,y+h*.755,v+.582,w*.511,h*.14,1.12,brass,detail)
    for(const s of [-1,0,1]){
      p(kit.slit,m.glow,u+s*.568*w,y+.092*h,v+.248,.106*w,h*(s?.363:.462),.036,s?(west?garnet:sea):honey,far)
    }
    block(p,u,y-.073,v+.359,w*2.42,.283,1.07,ivory,detail,edge)
  }

  function standard(p,west,u,y,v,w,h){
    const hue=west?crimson:copper
    p(kit.pennon,m.plain,u,y,v,w,h,1,hue,masonry)
    block(p,u,y+h,v+.067,2.36*w,.153,.196,brass,masonry,metal)
    for(const s of sides){
      block(p,u+s*w*.927,y+h*.565,v+.019,w*.048,h*.823,.058,brass,detail,metal)
    }
    if(west){
      p(kit.crownMark,metal,u,y+h*.541,v+.104,.704*w,.69*w,.062,gold,detail)
      p(kit.sun,metal,u,y+h*.442,v+.107,.358*w,h*.156,.25,brass,detail)
    }else{
      p(kit.dialRim,metal,u,y+h*.709,v+.067,w*.59,w*.59,.511,brass,detail)
      p(kit.sun,metal,u,y+h*.709,v+.122,w*.381,w*.58,.337,gold,detail)
      block(p,u,y+h*.514,v+.063,w*.062,h*.323,.087,gold,detail,metal)
      p(disc,metal,u,y+h*.348,v+.128,w*.252,w*.252,1,gold,detail)
    }
  }

  // The west seal is a broken blade under the crown. In the east the bob
  // hangs below its pivot, against a brass track divided into 24 intervals.
  function badge(p,west,u,y,v,r){
    p(drum,m.plain,u,y,v,1.061*r,.493,1.061*r,midnight,masonry,0,PI/2)
    p(disc,m.plain,u,y,v+.343,r*.908,r*.908,1,west?0x552033:0x193945,masonry)
    p(kit.dialRim,metal,u,y,v+.426,r,r,1.85,brass,masonry)
    p(kit.dialRim,metal,u,y,v+.509,.871*r,.871*r,1.27,west?crimson:copper,detail)
    for(let i=0;i<24;i++){
      const a=i*tau/24
      p(cube,i%3?metal:m.glow,u+sin(a)*.923*r,y+cos(a)*.923*r,v+.615,r*.034,
        r*(i%3?.109:.218),.156,i%3?gold:honey,detail,0,0,-a)
    }
    if(west){
      p(kit.crownMark,metal,u,y+r*.271,v+.81,.721*r,.569*r,.447,gold,masonry)
      for(const g of [kit.brokenBlade,kit.bladeTip])p(g,metal,u,y-r*1.13,v+.766,r*.877,r*1.356,.253,ivory,masonry)
      block(p,u,y-r*1.108,v+.709,r*.795,.192,.296,gold,detail,metal)
      block(p,u,y-r*1.274,v+.712,.197,.37*r,.275,brass,detail,metal)
      block(p,u,y-r*.791,v+.789,.114,r*.55,.062,gold,detail,metal)
      for(const s of sides)p(disc,m.glow,u+s*.323*r,y+r*.443,v+.835,.064*r,.084*r,1,garnet,detail)
      p(kit.sun,m.glow,u,y+r*.45,v+.892,r*.146,r*.168,.438,honey,detail)
    }else{
      const a=-.197,arm=1.652*r,dx=-sin(a)*arm,dy=-cos(a)*arm
      for(const s of sides)for(const i of [1,2,3,4,5]){
        const b=s*i*PI/12
        p(cube,metal,u+.626*r*sin(b),y+r*.439-.626*r*cos(b),v+.437,
          .115,i%2?.384:.609,.141,brass,detail,0,0,b)
      }
      p(cube,metal,u+dx*.5,y+r*.439+dy*.5,v+.763,.093*r,arm,.306,gold,masonry,0,0,-a)
      for(const [x0,y0,k] of [[u,y+r*.439,.161],[u+dx,y+r*.439+dy,.448]]){
        p(drum,metal,x0,y0,v+.805,r*k,.341,r*k,brass,masonry,0,PI/2)
        p(disc,m.plain,x0,y0,v+1.004,r*k*.823,r*k*.823,1,copper,detail)
        p(kit.sun,m.glow,x0,y0,v+1.067,r*k*.678,r*k*.87,.77,honey,detail)
      }
    }
  }

  function regalia(p,west){
    for(const s of sides){
      if(west){
        const u=s*3.208
        p(kit.escutcheon,metal,u,3.611,-5.115,1.107,4.686,.498,brass,detail)
        p(kit.escutcheon,m.plain,u,3.872,-5.068,.989,4.182,.148,crimson,detail)
        p(kit.crownMark,metal,u,6.537,-4.921,.724,.922,.211,gold,detail)
        p(kit.sun,metal,u,5.617,-4.893,.427,1.028,1.36,brass,detail)
      }else{
        // Two unequal drop weights flank the pendulum behind the door hood.
        for(const i of [0,1]){
          const u=s*(2.482+i*.611),end=4.69+i*.962+.441*s
          const top=11.915-.56*i
          block(p,u,top,-5.258,.354,.254,.608,iron,detail,metal)
          block(p,u,(top+end)/2,-5.021,.066,top-end,.089,brass,detail,metal)
          p(kit.ferrule,metal,u,end,-5.021,.253,1.793,.253,gold,detail)
          p(drum,metal,u,end,-5.021,.254,.728,.254,copper,detail)
          p(kit.grilleSpike,metal,u,end-1.301,-5.021,1.403,1.101,1.403,brass,detail)
        }
      }
    }
  }

  function torch(p,u,y,v,s){
    p(kit.abacus,edge,u,y,v,.36*s,.831*s,.36*s,basalt,detail)
    p(drum,metal,u,y+.86*s,v,.326*s,.143*s,.326*s,brass,detail)
    p(drum,m.glow,u,y+1.26*s,v,.197*s,.727*s,.197*s,lamplight,detail)
    p(kit.pinnacle,metal,u,y+1.608*s,v,.352*s,.707*s,.352*s,brass,detail)
    for(const a of sides)block(p,u+a*.203*s,y+1.269*s,v,.045*s,.762*s,.070*s,iron,close,metal)
  }

  // Recessed wicket, scaled to a person. The knocker centres are 1.45 m up.
  function doors(p,west){
    const v=-5.211
    p(kit.ogive,m.plain,0,0,v,2.136,5.927,.39,midnight,detail)
    p(kit.ogive,west?m.ruby:m.glass,0,.218,v+.147,1.872,5.526,.189,ivory,detail)
    p(kit.archivolt,edge,0,0,v+.45,2.222,5.962,.625,ivory,detail)
    p(kit.giltRib,metal,0,0,v+.478,2.121,5.751,.206,gold,detail)
    p(kit.lancetHood,edge,0,3.32,v+.754,2.931,3.254,.678,stone,detail)
    p(kit.sun,m.glow,0,4.545,v+.303,.547,.794,.451,honey,detail)
    block(p,0,3.529,v+.362,3.989,.307,.481,brass,detail,metal)
    for(const s of sides){
      const u=s*.809
      block(p,u,1.731,v+.369,1.574,3.46,.256,west?oak:0x214346,detail,m.plain)
      for(const k of [-.695,0,.695])block(p,u+k,1.719,v+.517,.062,3.288,.061,k?brass:iron,close,metal)
      for(const a of [.262,.938,2.459,3.162]){
        block(p,u,a,v+.554,1.548,.117,.087,brass,close,metal)
        for(const k of [-.531,0,.531])p(drum,metal,u+k,a,v+.615,.063,.071,.063,gold,close,0,PI/2)
      }
      p(kit.sun,metal,s*.407,1.634,v+.596,.223,.423,.469,brass,close)
      p(kit.eyelet,metal,s*.407,1.45,v+.699,.799,.82,.625,gold,close)
      pier(p,2.277*s,0,v+.364,.278,3,detail)
      torch(p,s*3.241,0,v+1.009,1.284)
    }
  }

  function portal(p,west,w,h){
    // Each complete arch has a soffit and two jambs. Recede 1.08 m at each
    // step, with enough masonry behind the spring to conceal the next joint.
    for(let i=0;i<5;i++){
      const v=-1.08*i,r=w*.905**i,a=h*.942**i
      p(kit.spandrel,m.stone,0,0,v,r,a,1.416,i%2?basalt:ash,skyline)
      p(kit.archivolt,edge,0,0,v+.395,r,a,.612,i%2?stone:ivory,masonry)
      p(kit.giltRib,metal,0,0,v+.503,r*1.005,a,.236,i===0?gold:brass,masonry)
      for(const s of sides){
        const u=s*r*1.047
        pier(p,u,0,v+.342,.293*r/w+.066,a*.48)
        for(const k of [0,.485,1]){
          p(kit.slab,edge,u,.254+k*(a*.48-.376),v+.328,.899,.44,.956,ivory,detail)
          block(p,u,.434+k*(a*.48-.376),v+.849,.734,.077,.207,brass,detail,metal)
        }
      }
      p(kit.sun,metal,0,a*1.022,v+.621,.491,.862,1.533,gold,detail)
    }
    p(kit.ogive,m.stone,0,0,-5.529,.706*w,.811*h,.414,0x716c6a,masonry)
    p(kit.giltRib,metal,0,0,-5.276,.621*w,.708*h,.272,brass,detail)
    block(p,0,.254,-5.37,w*1.33,.508,.347,ash,detail,edge)
    const jewel=west?3.699:3.361
    badge(p,west,0,west?14.52:13.72,-5.411,jewel)
    for(const s of sides)window(p,west,s*w*.485,5.272,-5.488,.632,8.96,detail)
    regalia(p,west)
    doors(p,west)

    const boss=west?21.3:19.827
    p(kit.sun,metal,0,boss,-5.165,.996,1.719,1.861,gold,detail)
    p(kit.sun,m.glow,0,boss,-5.007,.451,.882,1.662,honey,detail)
    if(west){
      window(p,true,0,34.63,0,4.242,13.27)
      for(const s of sides)standard(p,true,s*7.646,31.672,1.057,1.878,15.429)
    }else{
      for(const i of [-1,0,1])window(p,false,i*5.667,31.345,0,2.288,i?12.491:16.413)
    }
    for(const s of sides){
      pier(p,s*w*1.135,0,.447,.588,41.45)
      pinnacle(p,s*w*1.135,41.36,.447,1.089,8.493,west?crimson:copper)
    }
  }

  function bridgehead(p,west,span){
    // The last copings end north of the cross-area trigger. The pavement is a
    // single closed slab down to -55, with inlays above it and no coplanar overlays.
    block(p,0,-27.5,span*.5,22.8,55,span,basalt,skyline)
    block(p,0,.016,span*.478,5.224,.032,span*.946,west?0x4f2e38:0x214948,detail,m.plain)
    for(const s of sides){
      for(const u of [2.59,2.879])block(p,s*u,.04,span*.478,.097,.025,span*.946,brass,detail,metal)
      const length=span-1.172
      block(p,s*6.47,.239,span*.5,.89,.478,length,ash,masonry,edge)
      block(p,s*6.47,1.149,span*.5,.496,.196,length,stone,detail,edge)
      block(p,s*6.47,1.268,span*.5,.267,.044,length,brass,detail,metal)
      const n=Math.ceil(length/.778)
      for(let i=0;i<n;i++){
        p(kit.clusteredPier,edge,s*6.47,.454,.588+(i+.5)*length/n,.123,.666,.123,ivory,close)
      }
      for(let j=0;j<3;j++){
        const v=1.673+j*(span-3.16)*.5
        block(p,s*6.47,.663,v,1.194,1.326,1.19,stone,detail,edge)
        torch(p,s*6.47,1.318,v,.974)
      }
      // Each railing has a full-depth abutment rather than an unsupported edge.
      block(p,s*10.344,-27.49,span-1.469,2.288,55.02,2.841,ash,skyline)
    }
    for(let j=1;j<=4;j++){
      const v=j*(span-1.69)/4
      p(kit.sun,metal,0,.067,v,1.052,1.286,.326,gold,detail,0,-PI/2)
    }
  }

  function flying(p,u,reach,west,front){
    // Counterforts take the two rising arches on different stepped landings.
    // The arches run along -v, leaving air between the arcade and the rampart.
    const y=front?28.33:21.6,w=front?2.072:1.686
    block(p,u,-27.5,reach-1.42,2.04*w,55,3.574,basalt,skyline)
    p(kit.counterfort,m.stone,u,0,reach-3.186,w,y,3.412,ash,skyline)
    for(const [at,d] of [[.242,1.005],[.516,.864],[.75,.692],[.927,.544]]){
      block(p,u,at*y,reach-3.213+1.732*d,2.169*w*d,.285,3.5*d,ivory,masonry,edge)
    }
    const capV=reach-2.48
    p(kit.abacus,edge,u,y-.326,capV,w*.61,.711,w*.61,ivory,masonry,PI/8)
    pinnacle(p,u,y+.329,capV,w*.636,front?8.573:5.086,west?crimson:copper)
    for(let i=0;i<2;i++){
      const base=i?y*.801:y*.338,h=i?14.853:12.177
      const start=reach-2.279,rise=start-.673,depth=(i?1.58:1.943)
      p(kit.flyer,m.stone,u+depth*.5,base,start,rise,h,depth,stone,skyline,PI/2)
      p(kit.flyerCap,edge,u+depth*.563,base,start,rise,h,depth*1.126,ivory,masonry,PI/2)
      for(let j=1;j<=3;j++){
        const f=j*.235
        const roof=base+h*(.294+.983*f-.278*f*f)
        pinnacle(p,u,roof-.176,start-f*rise,.353,2.296,coal,detail)
      }
    }
    if(front){
      block(p,u,18.134,reach-.895,.319,.271,2.734,brass,detail,metal)
      standard(p,west,u,6.441,reach+.393,1.016,11.693)
    }
  }

  function corner(x,z,r,west,front){
    const p=elevation(x,z),h=front?(west?29.34:26.7):24.8
    const lantern=front?8.62:6.48,hue=west?crimson:copper
    p(kit.cornerShaft,m.stone,0,-55,0,r*1.128,55.09,r*1.128,basalt,skyline,PI/8)
    p(kit.cornerShaft,m.stone,0,0,0,r,h,r,ash,skyline,PI/8)
    p(kit.abacus,edge,0,h-.573,0,r*1.144,1.453,r*1.144,ivory,skyline,PI/8)
    p(kit.cornerShaft,m.stone,0,h+.77,0,r*.866,lantern,r*.866,stone,skyline,PI/8)
    const top=h+lantern+.65
    p(kit.abacus,edge,0,top-.449,0,r*.952,.844,r*.952,ivory,masonry,PI/8)
    pinnacle(p,0,top+.318,0,r*1.084,front?(west?12.187:10.737):9.145,hue,skyline)
    for(const a of [h*.153,h*.627,h-.61,h+.709,top-.182]){
      const scale=a<h*.7?.952:a>h+.913?.91:1.061
      p(drum,metal,0,a,0,r*scale,.182,r*scale,brass,masonry)
    }
    for(let i=0;i<8;i++){
      const a=i*PI/4,face=elevation(x,z,a)
      const before=front&&cos(a)>-.1
      const far=before?masonry:detail
      const u=sin(PI/8)*r*.95,v=cos(PI/8)*r*.95
      face(kit.clusteredPier,edge,u,.384,v,.382,h-.257,.412,ivory,far)
      if(before){
        window(face,west,0,h*.209,r*.827,r*.191,h*.324,detail)
        pinnacle(face,u,h+.872,v,.594,4.871,coal,masonry)
      }
      const bottom=h+1.587
      face(kit.slit,m.plain,0,bottom,r*.779,.912,lantern*.711,.373,midnight,far)
      face(kit.slit,m.glow,0,bottom+.241,r*.813,.379,lantern*.612,.218,i%2?(west?garnet:sea):honey,far)
      face(kit.archivolt,edge,0,bottom,r*.889,.897,lantern*.701,.477,ivory,detail)
    }
  }

  // Cross the nave with two stepped galleries. Only the crossing carries the
  // upper shaft. The street portal is the front bay of the hall, 52 m high.
  const profile=new T.Shape().moveTo(-1,0).lineTo(0,1).lineTo(1,0).closePath()
  const pitched=new T.ExtrudeGeometry(profile,{depth:1,bevelEnabled:false})
  function palace(x,z,r,west){
    const front=z+r,p=elevation(x,front),seat=west?138:122
    const hue=west?0x4c2237:0x28535c,trim=west?crimson:copper
    const step=west?22.8:18.4,half=step*.5,extent=r+step*3
    function roof(u,y,v,w,h,d){
      p(pitched,edge,u,y,v-d,w,h,d,hue,skyline)
      const slope=Math.atan2(h,w)
      for(const s of sides){
        p(cube,edge,u+s*w/2,y+h*.5,v-d*.5,Math.hypot(w,h)+1.34,1.31,d+.84,stone,skyline,0,0,-s*slope)
        p(cube,metal,u+s*w/2,y+h*.5+.52,v+.63,Math.hypot(w,h)+1.23,.37,1.12,brass,masonry,0,0,-s*slope)
      }
      block(p,u,y+h,v-.5*d,.953,1.44,d+1.14,brass,skyline,metal)
      for(let j=0;j<4;j++)pinnacle(p,u,y+h-.13,v-j*d*.297,.722,j?4.39:9.53,coal,masonry)
    }
    // A continuous stone seat with a pitched choir behind it. The tracery
    // faces south and turns the corner above the transept at either side.
    const spring=west?104:91,axis=west?23.1:19.32
    block(p,0,(seat+51.32)/2,-r,2*r,seat-50.98,2*r,basalt,skyline)
    block(p,0,(spring+51.4)/2,2.67,2*axis,spring-51.26,6.89,ash,skyline)
    roof(0,spring,6.78,axis+.96,seat-spring+5.97,r*2+19)
    block(p,0,43,-r*2-12,axis*2,91,24,basalt,skyline)
    for(const y of [52.8,55.11,spring-1.64,spring+.16])
      block(p,0,y,6.12,axis*2+3.55,1.136,3.16,stone,skyline,edge)
    for(let i=-2;i<=2;i++){
      const u=i*axis*.379,h=spring-60.48-3.37*Math.abs(i)
      window(p,west,u,57.14,6.28,axis*.158,h,skyline)
      p(kit.lancetHood,edge,u,56.43+h,7.28,axis*.193,3.99,1.17,ivory,masonry)
      if(i)standard(p,west,u,42.74,7.17,axis*.092,11.9)
    }
    // A crown and broken sword under the west gable. The east gable
    // carries a hanging brass bob within the arcade of the bell court.
    const ty=spring+2.17
    p(kit.ogive,m.plain,0,ty,6.98,axis*.527,23.94,.83,midnight,masonry)
    p(kit.archivolt,edge,0,ty,8.74,axis*.527,23.94,2.31,ivory,masonry)
    badge(p,west,0,ty+9.79,8.35,west?7.19:6.49)
    for(const s of sides){
      // Twin buttress shafts run through the lower hall to the first
      // flying arches. Each of the three outer bays has its own roof.
      pier(p,s*axis,1.19,6.61,1.887,spring+9.44,skyline)
      pinnacle(p,s*axis,spring+10.33,6.61,3.57,26.62,coal,skyline)
      for(let j=0;j<3;j++){
        const a=r+step*j,u=s*(a+half),v=[7,18,11][j]+(west?3:0)
        const h=west?[88,75,55][j]:[70,80,48][j]
        const depth=r*2+v+26-j*7
        block(p,u,(h-78)*.5,v-depth/2,step+.14,h+78,depth,j===1?ash:basalt,skyline)
        roof(u,h,v+.57,half+.69,half*(j===1?2.71:1.52),depth+1.74)
        for(const y of [-34.7,.24,6.5,h*.462,h-2.15,h-.347])
          block(p,u,y,v,step+1.314,y===h-2.15?.495:1.08,2.79,stone,skyline,edge)
        for(const k of sides){
          window(p,west,u+k*half*.436,7.61,v,.29*half,h*.462-9.46)
          if(j!==1)window(p,west,u+k*half*.436,h*.489,v,.29*half,h*.476-1.78)
          const b=u+k*half*.91
          pier(p,b,-10,v+.612,1.166,h+14.34,skyline)
          pinnacle(p,b,h+4.16,v+.612,1.94,j!==1?12.43:18.47,coal,skyline)
          const reach=(west?26.3:25.94)-v
          // Carry the east buttresses on the roof of the clock workshops.
          const foot=west||s<0?0:10
          p(kit.counterfort,m.stone,b,foot,v+reach*.5,1.54,h*.577-foot,reach*.58,ash,skyline)
          p(kit.flyer,m.stone,b+.794,h*.497,v+reach,reach,h*.369,1.588,stone,masonry,PI/2)
          p(kit.flyerCap,edge,b+.861,h*.497,v+reach,reach,h*.369,1.722,ivory,masonry,PI/2)
        }
        if(j===1){
          window(p,west,u,h*.487,v,half*.69,h*.431,skyline)
          standard(p,west,u,3.21,v+.86,half*.264,h*.41)
        }
        const lamp=u+s*half*.72
        for(const k of [-1,1])block(p,lamp+1.36*k,4.17,v+.23,.334,4.16,.884,west?garnet:sea,masonry,m.glow)
      }
      // Behind the chapels, open fans of stone climb to the load-bearing
      // drum. They stay separated in silhouette from the next hall.
      for(const v of [1,-r,-r*1.86]){
        const start=r+step*1.68,a=west?89:87
        for(const [k,low,top] of [[0,a,seat-8],[1,a-14,seat-24]]){
          const w=start-r+4.2,d=3.96-k*.89
          for(const [g,c,t] of [[kit.flyer,stone,1],[kit.flyerCap,ivory,1.14]])
            p(g,edge,s*start,low,v-(s===1?d*t:0),w,top-low,d*t,c,skyline,s===1?PI:0)
        }
        block(p,s*start,39,v,6.14,109,7.19,ash,skyline)
        pier(p,s*start,43,v+3.47,1.67,56.14,skyline)
        pinnacle(p,s*start,94,v,3.63,31.32,hue,skyline)
      }
      const side=elevation(x+s*extent,front-r,s*PI/2)
      for(let i=-2;i<=2;i++){
        const u=i*r*.574
        window(side,west,u,6,.076,r*.206,13.87)
        window(side,west,u,25,.076,r*.206,19.68)
        pier(side,u+r*.29,-8,.542,.98,59)
      }
      // The keep has projecting red chamber turrets, the clock hall has
      // a verdigris lantern and an open belfry profile on the corner.
      const u=s*extent,v=-r*1.128,base=west?96:73,b=west?10:8
      p(kit.cornerShaft,m.stone,u,-79,v,b,base+79,b,basalt,skyline,PI/8)
      for(const y of [16,base*.485,base-7.78,base])p(kit.abacus,edge,u,y,v,b*1.14,1.56,b*1.14,stone,skyline,PI/8)
      for(let i=0;i<8;i++){
        const angle=i*PI/4
        const q=elevation(x+u,front+v,angle)
        for(const y of [base-39,base-23])window(q,west,0,y,b*.939,b*.23,13.67)
        pier(q,b*.369,base-9,b*.903,.766,29.97,skyline)
        pinnacle(q,b*.369,base+20.8,b*.903,1.31,9.16,coal,skyline)
      }
      p(kit.cornerShaft,m.stone,u,base,v,b*.583,22,b*.583,midnight,skyline,PI/8)
      p(kit.abacus,edge,u,base+19,v,b*1.12,2.22,b*1.12,stone,skyline,PI/8)
      pinnacle(p,u,base+21,v,b*1.338,west?42.38:26.13,trim,skyline)
    }
  }

  function tower(x,z,r,trigger,west){
    const front=z+r,p=elevation(x,front),reach=trigger-front
    const w=west?9.885:8.317,h=west?30.52:27.427
    // One foundation below the portal and a full rear mass behind the reveals.
    block(p,0,-27.5,-r,r*2,55,r*2,basalt,skyline)
    block(p,0,25.683,-r-2.887,r*2,51.366,2*r-5.774,ash,skyline)
    const shoulder=r-1.196*w
    for(const s of sides)block(p,s*(r-.5*shoulder),25.667,-2.934,shoulder,51.334,5.735,stone,skyline)
    block(p,0,(51.32+h*1.064)*.5,-2.961,w*2.4,51.32-h*1.064,5.719,ash,skyline)
    // Both naves start at Y=51.4, leaving a .6 m overlap with
    // these square seats (64 x 64 on the west, 52 x 52 on the east).
    block(p,0,51.628,-r,r*2,.744,r*2,stone,skyline,edge)
    for(const [at,d,h0] of [[-37.41,.75,1.023],[-15.664,.55,.796],[48.369,.647,.689],[50.848,1.032,.895]]){
      block(p,0,at,-r,2*(r+d),h0,2*(r+d),at<0?basalt:ivory,skyline,edge)
    }
    bridgehead(p,west,reach)
    portal(p,west,w,h)
    const shoulderX=west?13.71:11.409,aisleX=west?20.11:16.413
    for(const s of sides){
      const u=s*shoulderX
      pier(p,u,0,.364,1.243,45.398,skyline)
      flying(p,u,reach-2.48,west,true)
      const width=west?3.411:2.368
      window(p,west,s*aisleX,6.2,.018,width,18.253)
      window(p,west,s*aisleX,27.38,.024,width,16.903)
      p(kit.lancetHood,edge,s*aisleX,22.715,1.067,width*1.421,5.634,1.34,ivory,masonry)
      p(kit.lancetHood,edge,s*aisleX,41.889,1.083,width*1.285,4.867,1.321,ivory,masonry)
      for(let i=-1;i<=1;i++)p(kit.slit,m.plain,s*aisleX+i*width*.671,.432,.08,.504,3.941,.163,coal,detail)
      const b=west?24.675:19.924
      pier(p,s*b,0,.612,.684,44.8)
      pinnacle(p,s*b,44.41,.612,1.081,6.912,coal)

      // Flank elevations remain visible on the late cross-route.
      const side=elevation(x+s*r,z,s*PI/2)
      for(let i=-1;i<=1;i++){
        const u0=i*r*.584
        window(side,west,u0,6.726,0,3.183,17.675)
        window(side,west,u0,28.882,0,3.345,14.148)
        side(kit.lancetHood,edge,u0,41.27,1.055,4.39,5.516,1.226,ivory,masonry)
      }
      for(const k of sides){
        const u0=k*r*.301
        pier(side,u0,0,.337,1.216,45.616,skyline)
        flying(side,u0,9.371,west,false)
        const cx=x+s*(r-1.467),cz=z+k*(r+(k===1?2.831:1.761))
        corner(cx,cz,(west?4.901:4.25)*(k===1?1:.822),west,k===1)
      }
    }
    for(const a of [0,PI/2,PI,-PI/2]){
      const face=elevation(x+r*sin(a),z+r*cos(a),a)
      block(face,0,49.709,.198,2*r,.241,.581,brass,masonry,metal)
      const count=west?27:23
      for(let i=0;i<count;i++){
        const u=(i-(count-1)*.5)*(2*r-2.4)/count
        block(face,u,47.688,.293,1.167,1.117,.967,stone,detail,edge)
        if(i%2===1)block(face,u,47.662,.852,.273,.721,.204,brass,detail,metal)
      }
    }
  }

  for(const west of [true,false]){
    const {x,z,threshold}=towerSite(layout,west)
    tower(x,z,west?32:26,threshold,west)
    palace(x,z,west?32:26,west)
  }
}
