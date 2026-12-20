import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,grid,rings,tube,join,ellipsoid,sample} from './geometry.js'
import {span} from './area.js'

const sides=[-1,1],stone=0x716c70,ash=0x989697,basalt=0x343a42,coal=0x171b23
const bone=0xe0cfaf,brass=0xbe8540,gold=0xf3c476,pine=0x173c41,tarnish=0x46786e,red=0x632331
const amber=new T.Color(3.4,1.14,.218),blue=new T.Color(.123,1.32,1.11)
const pale=new T.Color(.351,.773,.74),ember=new T.Color(1.25,.315,.062)
const heights=[4.41,7.88,8.3,10.4,7.8,15.7,18.1,8.6,10.2,17.8,7.8,13.3,8.1,19.8,
  8.1,15.6,9.1,8.3,8.1,11.9,7.8,16.4,10.3,6.66,4.41,7.5,11.6,7.5]
const below=t=>t?.id>=193&&t.id<=220

// The walls, vaults and door reveals are separate. The underside of a bay never
// follows the next landing down: the stair still needs its full diagonal headroom.
export function ossuary({layout,fitted,kit,put,m,box,cube,disc,ring,drum,cap,lanterns}){
  const metal=m.bronze,edge=m.edge
  const rooms=new Map()
  for(const room of layout.zones.values())if(below(room)){
    const {id,cells,height:y}=room,w=room.d*span,d=room.w*span
    const x=cells[0].x+(w-span)/2,z=cells[0].z-(d-span)/2,h=heights[id-193]
    rooms.set(id,{id,x,y,z,w,d,h,top:y+h,far:id>=204&&id<=208?162:97})
  }
  // Local +Z points into the room. All ornament shares the castle's instance buffers.
  function facing(x,y,z,r=0){
    const c=cos(r),s=sin(r)
    const p=(g,mat,u,t,v,w,h,d,tint,range=37,turn=0,rx=0,rz=0)=>
      put(g,mat,x+c*u+s*v,y+t,z-s*u+c*v,w,h,d,tint,r+turn,rx,rz,range)
    p.light=(u,t,v)=>lanterns.push(V(x+c*u+s*v,y+t,z-s*u+c*v))
    return p
  }
  const vault=grid(18,1,(u,v)=>[sin(PI*(u-.5)),sin(PI*u),v-.5])
  const rib=new T.TorusGeometry(1,.034,5,20,PI)
  const thin=new T.TorusGeometry(1,.011,4,20,PI)
  const cranium=rings([[0,.155,.157,.123],[.154,.221,.18,.151],[.32,.31,.269,.112],
    [.422,.46,.296,.076],[.563,.408,.382,.005],[.78,.451,.401,-.035],[.971,.257,.266,-.046],[1.05,.01,.01,0]],12,11)
  const cavities=join([new T.ConeGeometry(.072,.18,5).translate(0,.332,.392),...sides.map(s=>
    ellipsoid(0,0,0,.137,.104,.077,8).rotateZ(s*.31).translate(s*.187,.491,.348))])
  const teeth=join(Array.from({length:7},(_,i)=>{
    const a=(i-3)*.241
    return new T.BoxGeometry(.052,.103,.075).rotateY(a).translate(.24*sin(a),.056,.16+.218*cos(a))
  }))
  const femur=rings([[-1,.003],[-.95,.102],[-.86,.117],[-.69,.053],[.69,.053],[.86,.117],[.95,.102],[1,.003]],7,12)
  const link=new T.TorusGeometry(1,.167,4,9)
  const brow=join(sides.map(s=>tube([[.015*s,.57,.4],[s*.171,.609,.395],[s*.335,.66,.274],[s*.396,.56,.149]],.033,5,6)))
  const cracks=join([
    [[-.68,0],[.12,1.51],[-.147,2.22],[.27,3.47],[-.34,4.59],[-.13,5.02]],
    [[-.147,2.22],[-.59,2.89],[-.46,3.37],[-1.04,3.84]],
    [[.27,3.47],[.61,3.28],[1.13,3.56]],
    [[.12,1.51],[.511,1.74],[1.25,.87]]
  ].map(row=>tube(row.map(([x,y])=>[x,y,0]),.021,4,10)))
  const bell=rings([[0,1],[.1,1],[.18,.873],[.52,.644],[1.21,.48],[1.37,.388],[1.45,.161],[1.46,.01]],20,12)
  const shell=new T.Shape().moveTo(-.39,0).lineTo(-.62,.754).lineTo(-.398,1)
    .lineTo(.398,1).lineTo(.62,.754).lineTo(.39,0).closePath()
  const coffin=new T.ExtrudeGeometry(shell,{depth:1,bevelSegments:1,bevelSize:.038,bevelThickness:.043}).translate(0,0,-.5)

  function skull(p,x,y,z,k,range=31){
    p(cranium,m.plain,x,y,z,k,k,k,0xcbb595,range)
    p(cavities,m.plain,x,y,z,k,k,k,0x090b10,range)
    p(teeth,m.plain,x,y,z,k,k,k,0xffe6ba,Math.min(27,range))
    if(k>.7)p(brow,m.plain,x,y,z,k,k,k,bone,range)
  }
  function lamp(p,x,y,z,cold=false,k=1){
    p(kit.abacus,metal,x,y,z,.355*k,.283*k,.355*k,brass)
    p(drum,m.glow,x,y+.483*k,z,.204*k,.485*k,.204*k,cold?blue:amber,47)
    p(cap,metal,x,y+.876*k,z,.36*k,.367*k,.36*k,tarnish)
    for(const s of sides)p(cube,metal,x+s*.21*k,y+.48*k,z,.047*k,.583*k,.063*k,brass,23)
    if(!cold)p.light(x,y+.59*k,z+.24)
  }
  function candles(p,x,y,z,n){
    for(let j=0;j<n;j++){
      const h=.168+.13*((j*7+n)%4),u=x+(j-(n-1)/2)*.275,v=z+.075*cos(j*2.7)
      p(drum,m.plain,u,y+h*.5,v,.071,h,.071,bone,21)
      p(cap,m.glow,u,y+h+.079,v,.04,.178,.04,amber,34)
    }
    p.light(x,y+.68,z+.21)
  }
  function chain(p,x,a,b,z){
    p(cube,metal,x,(a+b)*.5,z,.066,b-a,.066,brass,55)
    const n=Math.ceil((b-a)/.374)
    for(let i=0;i<n;i++)p(link,metal,x,a+(b-a)*(i+.5)/n,z,.118,.219,.21,i%3?brass:tarnish,24,i%2*PI/2)
  }
  function sarcophagus(p,y,ceiling,k,leader=false){
    for(const s of sides)chain(p,s*.694*k,y+3.47*k,ceiling,.01)
    p(coffin,metal,0,y,0,1.68*k,4.33*k,.84*k,brass,71)
    p(coffin,edge,0,y+.066*k,.18*k,1.529*k,4.16*k,.697*k,leader?red:pine,71)
    p(coffin,metal,0,y+.21*k,.326*k,1.282*k,3.86*k,.462*k,leader?0x7a2931:tarnish,53)
    for(const h of [.56,1.48,3.33]){
      const w=h>3?2.25:h>1?1.77:1.55
      p(kit.slab,metal,0,y+h*k,.064*k,w*k,.146*k,1.208*k,gold,52)
      for(const s of sides)p(kit.jewel,metal,s*w*.404*k,y+h*k,.661*k,.094*k,.086*k,.082*k,brass,24)
    }
    p(kit.escutcheon,m.plain,0,y+1.62*k,.649*k,.623*k,1.66*k,.193*k,coal,43)
    skull(p,0,y+2.44*k,.699*k,.79*k,48)
    for(const s of sides)p(femur,edge,0,y+2.23*k,.748*k,.88*k,.586*k,.92*k,bone,38,0,0,s*1.16)
    p(kit.sun,m.glow,0,y+3.77*k,.553*k,.162*k,.263*k,.381*k,leader?amber:blue,51)
    p(kit.jewel,metal,0,y-.019*k,.06*k,.153*k,.24*k,.18*k,gold,39)
    p(kit.brokenBlade,metal,0,y+.063*k,.59*k,.594*k,1.302*k,.113*k,gold,38)
    p(kit.bladeTip,metal,0,y+.063*k,.59*k,.594*k,1.302*k,.113*k,gold,38)
    if(leader)for(const s of sides)for(let i=0;i<4;i++){
      p(s>0?kit.pinion:kit.leftPinion,metal,s*.759*k,y+(2.61-i*.49)*k,0,(1.28-i*.18)*k,1.57*k,.48*k,brass,56)
      p(s>0?kit.pinionFace:kit.leftPinionFace,metal,s*.759*k,y+(2.61-i*.49)*k,.049,(1.28-i*.18)*k,1.57*k,.48*k,red,54)
    }
  }

  function ceiling(q){
    const {id,x,y,z,w,d,h,top,far}=q
    const across=w>d&&id!==206,width=across?d:w,length=across?w:d,r=across?PI/2:0
    const p=facing(x,y,z,r),lift=id===216?1.39:Math.min(width*.345,h*.393),spring=h-lift-.193
    box(x,top-.075,z,w+.035,.15,d+.035,m.stone,basalt,0,far)
    if(id>=204&&id<=208)box(x,y-.399,z,w,.44,d,m.stone,basalt,0,far)
    if(id===193||id===217)return
    p(vault,m.stone,0,spring,0,width*.501,lift,length+.008,0x828589,far)
    const bays=Math.max(1,Math.round(length/span))
    for(let i=0;i<=bays;i++){
      const a=(i/bays-.5)*(length-.71)
      p(rib,edge,0,spring,a,width*.48,lift-.102,8.6,ash,55)
      p(thin,metal,0,spring,a,width*.462,lift-.196,8,brass,39)
      for(const s of sides){
        const u=s*(width/2-.304)
        p(kit.clusteredPier,edge,u,0,a,.339,spring,.338,stone,59)
        for(const v of [.052,spring-.492])p(kit.abacus,metal,u,v,a,.363,.424,.361,brass,32)
      }
    }
    // Burial vaults use a dark inlaid pavement, with precise cutouts left to the stair mesh.
    if(id>=202&&id<=208||id>=218){
      p(cube,m.floor,0,.005,0,width-.026,.009,length-.026,id===203?0x30302e:0x62696b,67)
    }
  }
  for(const q of rooms.values())ceiling(q)

  // A continuous pair of inlaid strips turns at the actual door centres.
  const host=rooms.get(202),bells=rooms.get(208),passage=rooms.get(205).z
  const left=rooms.get(218).x,right=rooms.get(220).x,vaultRow=rooms.get(219).z
  for(const path of [
    [[host.x,host.z+host.d/2-span/2],[host.x,passage],[bells.x,passage],[bells.x,bells.z+bells.d/2-span/2]],
    [[left,passage],[left,vaultRow],[right,vaultRow],[right,passage]]
  ]){
    const y=rooms.get(206).y
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[a,b]=path[i],r=x===a?0:PI/2
      const length=Math.hypot(a-x,b-z)
      const p=facing((x+a)/2,y,(z+b)/2,r)
      for(const s of sides){
        p(cube,metal,s*1.74,.017,0,.114,.011,length,brass,98)
        p(cube,edge,s*1.98,.015,0,.271,.012,length,pine,98)
      }
    }
    for(const [x,z] of path){
      const p=facing(x,y,z)
      p(disc,edge,0,.024,0,2.37,2.37,1,pine,45,0,PI/2)
      p(ring,metal,0,.029,0,2.27,2.27,.33,brass,45,0,PI/2)
      p(kit.sun,metal,0,.046,0,1.48,1.48,.131,gold,39,0,PI/2)
    }
  }

  function tablet(p,x,y,w,h,ornament,far=28){
    p(kit.ogive,m.plain,x,y,.36,w,h,.116,coal,52)
    p(kit.archivolt,edge,x,y,.469,w,h,.334,ash,Math.max(far,32))
    p(kit.giltRib,metal,x,y,.502,w,h,.178,brass,far)
    p(kit.slab,edge,x,y,.42,2.37*w,.218,.708,stone,42)
    if(ornament){
      p(kit.trefoil,m.glow,x,y,.405,w,h,.042,pale,far)
      p(kit.tracery,metal,x,y,.466,w,h,.193,tarnish,Math.max(far,31))
    }
  }
  function inscription(p,x,y,k,n){
    p(kit.slab,metal,x,y,.423,1.11*k,1.52*k,.134,brass,42)
    p(kit.slab,m.plain,x,y,.496,.968*k,1.36*k,.082,0x3b3330,38)
    p(n%4?kit.sun:kit.crownMark,metal,x,y+.284*k,.558,.207*k,.238*k,.17,gold,31)
    for(let j=0;j<2+n%3;j++)p(cube,metal,x,y-(.03+.123*j)*k,.57,(.687-.076*((n+j*2)%5))*k,.026*k,.032,gold,25)
  }
  function relief(q,e,face,display){
    // Carve the wall panels into the stone. Keep their front edges inside
    // the 68 cm margin between the masonry axis and the nearest footfall.
    const p=(g,mat,u,t,v,w,h,d,...args)=>face(g,mat,u,t,.301+(v-.301)*.49,w,h,d*.49,...args)
    p.light=face.light
    const {id,h}=q,n=e.u+e.v
    const cold=id>=206&&id!==219&&id!==220||id===202||id===203
    for(const t of [.28,h-.75])p(cube,edge,0,t,.28,span,.437,.335,stone,54)
    p(cube,metal,0,.55,.463,span,.071,.057,brass,40)
    if(display){
      // Preserve the upper epitaphs, leaving the shelf course for real objects.
      if(h>9)tablet(p,0,5.651,1.49,Math.min(4.16,h-6.76),true)
      return
    }
    if(id===193||id===217){
      for(const s of sides)lamp(p,s*1.73,1.13,.544,cold)
      return
    }
    if(id===219){
      for(const s of [-2,-1,0,1,2])for(let i=0;i<4;i++)inscription(p,s*1.29,1.68+i*1.744,1,n+i*7+s)
      p(kit.slab,edge,0,.704,.523,6.68,.281,.833,stone)
      candles(p,0,.854,.786,8)
    }else if([197,206,218].includes(id)){
      if(id===206&&Math.abs(e.x-q.x)<6&&e.z<q.z-q.d*.25)return
      for(const s of [-1,0,1]){
        const a=s*1.934
        tablet(p,a,1.05,.786,3.63,false)
        for(let j=0;j<2;j++){
          const t=1.18+j*1.111
          p(kit.slab,edge,a,t,.51,1.474,.154,.61,stone,27)
          for(const u of sides)skull(p,a+u*.304,t+.081,.516,.524,14)
        }
        p(kit.slab,edge,a,3.36,.51,1.474,.154,.649,stone,29)
        p(kit.urn,metal,a,3.433,.5,1.28,1.24,1.15,brass,21)
      }
      // The high windows can be seen from across the entire 38 m ossuary.
      if(id===206)for(const t of [5.24,9.47])tablet(p,0,t,1.99,3.89,true,51)
    }else if(id===196){
      tablet(p,0,.792,1.52,4.57,false)
      p(kit.slab,edge,0,1.132,.508,2.56,.359,.76,ash,40)
      p(kit.slab,metal,0,1.302,.508,2.678,.084,.878,brass,39)
      p(kit.cuirass,metal,0,1.316,.433,.41,.428,.292,tarnish,31)
      p(kit.breastplate,metal,0,2.19,.501,.394,.458,.333,brass,32)
      p(kit.gorget,metal,0,3.28,.463,.398,.439,.41,tarnish,32)
      p(kit.helm,metal,0,3.877,.48,.45,.51,.397,brass,34)
      p(kit.cheek,metal,0,3.632,.513,.43,.34,.413,brass,34)
      p(kit.visorSlit,m.glow,0,3.992,.62,.48,.39,.429,ember,28)
      for(const s of sides){
        p(kit.pauldron,metal,s*1.03,2.46,.43,.438,.458,.416,tarnish,29)
        p(cube,metal,s*2.07,2.59,.514,.087,4.4,.097,brass,34)
        p(kit.grilleSpike,metal,s*2.07,4.77,.51,1.74,1.93,1.74,gold)
      }
    }else if(id===195){
      tablet(p,0,.854,1.884,4.725,false)
      for(let j=0;j<5;j++)p(kit.slab,edge,0,1.352+j*.758,.432,3.614,.716,.174,j%2?ash:stone,31)
      p(cracks,m.plain,0,.996,.572,1.226,.716,1,coal,24)
      for(const s of sides)p(cube,metal,s*1.326,2.711,.569,.119,3.816,.106,brass,31,0,0,s*.107)
    }else if(id===200||id===201||id===209){
      const sealed=id===201
      tablet(p,0,.813,2.117,4.979,false)
      if(id===209){
        // Horizontal roller bearings align with the bier on the landing.
        for(const s of sides)p(cube,metal,s*1.473,2.402,.442,.168,3.299,.221,tarnish,28)
        for(let j=0;j<5;j++){
          const y=1.234+j*.571
          p(drum,metal,0,y,.513,.104,3.292,.108,brass,28,0,0,PI/2)
          for(const s of sides)p(kit.star,metal,s*1.471,y,.678,.126,.142,.113,bone,23)
        }
      }else{
        p(coffin,edge,0,1.174,.469,1.691,3.217,.195,sealed?basalt:ash,27)
        for(const s of sides){
          if(sealed){
            for(const u of [.364,.997,1.576])p(cube,metal,s*u,2.741,.623,.108,4.185-u*.42,.113,tarnish,27)
          }else chain(p,s*1.46,1.248,4.239,.447)
          p(cube,metal,0,2.681,.711,.161,3.297,.084,brass,27,0,0,sealed?s*.994:s*.531)
        }
        p(disc,metal,0,2.68,.788,.43,.43,1,coal,25)
        if(sealed)skull(p,0,2.442,.812,.532,23)
        else p(kit.crownMark,metal,0,2.556,.816,.284,.292,.049,gold,23)
      }
    }else if(id===210||id===211||id===213||id===214){
      tablet(p,0,.914,2.153,4.984,false)
      if(id===214){
        for(let j=-5;j<=5;j++){
          const y=4.861-Math.abs(j)*.271
          p(drum,metal,j*.343,(y+1.022)/2,.438,.102,y-1.022,.106,tarnish,31)
          p(drum,metal,j*.343,y,.438,.143,.174,.146,brass,22)
        }
        for(let j=0;j<3;j++)p(cube,metal,0,1.351+j*.691,.589,3.927,.109,.164,brass,27)
      }else if(id===211){
        for(const s of sides){
          const u=s*.867
          p(kit.cheek,edge,u,1.789,.402,.518,.641,.331,ash,28)
          p(kit.helm,edge,u,2.547,.46,.602,.668,.478,stone,26)
          p(kit.visorSlit,metal,u,2.605,.486,.547,.628,.543,tarnish,28)
          p(kit.crownMark,metal,u,3.161,.532,.571,.554,.092,brass,27)
        }
      }else{
        const mirror=id===210
        p(disc,mirror?m.glass:metal,0,2.74,.454,1.544,1.544,1,mirror?0x87acc1:tarnish,33)
        p(kit.dialRim,metal,0,2.74,.492,1.579,1.579,.338,mirror?ash:brass,33)
        if(mirror)p(kit.moon,metal,-.328,2.861,.533,.829,.887,.152,ash,26)
        else{
          for(const s of sides)p(cube,metal,0,2.74,.49,.127,3.191,.087,brass,29,0,0,s*PI/4)
          for(let j=0;j<12;j++){
            const a=j*PI/6
            p(kit.star,metal,1.266*sin(a),2.74+1.266*cos(a),.546,.112,.146,.162,gold,24)
          }
        }
      }
    }else if([194,198,199,215,216].includes(id)&&n%3){
      tablet(p,0,.893,1.46,4.28,false)
      p(kit.escutcheon,metal,0,1.37,.45,.943,2.66,.19,tarnish,31)
      p(kit.escutcheon,m.plain,0,1.483,.49,.864,2.394,.087,coal,34)
      if(id<209){
        for(const s of sides)p(femur,metal,0,2.276,.537,1.31,.799,1.1,gold,31,0,0,s*1.15)
        skull(p,0,2.67,.555,.899)
      }else{
        p(kit.dialRim,metal,0,2.91,.559,.708,.708,.59,brass,35)
        p(cube,metal,0,2.634,.62,.077,1.43,.153,brass,36,0,0,.31)
        p(disc,m.glow,.2,1.998,.717,.185,.185,1,pale,39)
      }
    }else if(id===220||id===204){
      for(const s of sides){
        tablet(p,s*1.449,.944,1.12,4.31,true)
        candles(p,s*1.449,1.063,.632,id===220?7:5)
      }
    }else{
      tablet(p,0,.92,1.28,Math.min(h*.61,5.8),true)
      if(id===212){
        p(kit.ogive,m.glass,0,.971,.405,1.244,5.483,.114,tarnish,41)
        p(cracks,m.plain,0,1.01,.532,1,1,1,coal,31,n%2?PI:0)
        p(cracks,m.glow,.017,1.016,.539,1,1,.27,pale,24,n%2?PI:0)
      }
    }
    if(id!==219&&id!==220&&id!==204){
      if(h>10)for(const s of sides){
        p(kit.pennon,m.plain,s*2.57,3.07,.447,.542,Math.min(6.5,h*.461),1,cold?pine:red,45)
        p(kit.sun,metal,s*2.57,5.3,.571,.316,.529,.56,brass,33)
      }
      lamp(p,n%2?2.74:-2.74,1.72,.574,cold)
    }
  }
  for(const e of layout.walls){
    if(!below(e.cell)&&!below(e.other))continue
    const a=rooms.get(e.cell.id),b=rooms.get(e.other?.id)
    const top=Math.max(a?.top??-Infinity,b?.top??-Infinity),bottom=e.base-.71
    box(e.x,(top+bottom)*.5,e.z,span+.026,top-bottom,.602,m.stone,0x55575b,e.angle,Math.max(a?.far||0,b?.far||0))
    if(a)relief(a,e.cell,facing(e.x,a.y,e.z,e.angle),fitted?.(e,e.cell))
    if(b)relief(b,e.other,facing(e.x,b.y,e.z,e.angle+PI),fitted?.(e,e.other))
  }

  for(const {x,z,cell,other,stair,angle:r,h,base} of layout.arches){
    if(!below(cell)&&!below(other))continue
    const a=rooms.get(cell.id),b=rooms.get(other.id),at=(h+base)*.5
    const top=Math.max(a?.top??-.07,b?.top??-.07),low=Math.min(a?.top??0,b?.top??0)
    const y=Math.min(low-.122,at+6.68),w=stair?1.858:2.31,p=facing(x,at,z,r)
    for(const s of sides){
      p(cube,m.stone,s*(3.8+w)/2,(top+base-.52)*.5-at,0,3.81-w,top-base+.52,.556,basalt,99)
      p(kit.clusteredPier,edge,s*(w+.21),base-at,0,.29,y-base,.361,ash,48)
    }
    // Keep the wellhead lintels on the interior side of each sloping exit.
    p(cube,edge,0,(top+y)*.5-at,h===0?.379:0,span,top-y,.58,basalt,102)
    if(y-at>3.41){
      for(const s of sides){
        const toward=s>0?other.id:cell.id,cold=toward>=207&&toward<=217||toward===96
        p(kit.giltRib,metal,0,0,s*.404,w,y-at,.132,gold,54,s<0?PI:0)
        for(const k of sides){
          const u=k*(w+.295)
          p(kit.jewel,m.glow,u,1.85,s*.42,.106,.432,.134,cold?pale:ember,38)
          if(stair){
            const up=(s>0?other.h:cell.h)>at?1:-1
            for(const j of sides)p(cube,metal,u+j*.131,2.52,s*.417,.396,.074,.12,gold,28,0,0,-j*up*.78)
          }
        }
      }
      p(kit.spandrel,edge,0,0,.29,w,y-at,.568,ash,66)
    }else{
      p(cube,metal,0,top-at-.117,.436,span,.263,.43,brass,51)
      p(cube,metal,0,top-at-.136,1.99,span,.147,.241,tarnish,39)
    }
    if(other.id===217||other.id===193){
      // A low tympanum on the upper landing. Its spring line is above the arch
      // of the down stair and the moulding stays inside the wellhead ceiling.
      const east=other.id===217,t=y-at+1.098
      for(const s of sides){
        p(cube,metal,0,t+s*.79,-.343,span,.094,.137,brass)
        p(cube,edge,s*1.843,t-.046,-.398,1.853,.758,.142,pine)
        for(let j=0;j<3;j++){
          const u=s*(1.338+j*.504)
          p(kit.garnet,m.glow,u,t-.284,-.516,.187,.461,.069,east?blue:amber)
          p(kit.garnet,metal,u,t-.209,-.55,.114,.324,.065,brass)
        }
      }
      p(disc,edge,0,t,-.368,.876,.876,.158,coal,38,PI)
      p(ring,metal,0,t,-.467,.913,.913,1.029,brass,38,PI)
      p(ring,m.glow,0,t,-.468,.771,.771,.851,east?blue:ember,38,PI)
      p(east?kit.moon:kit.sun,metal,0,t,-.515,.59,.59,.328,gold,38,PI)
      for(const s of sides)lamp(p,s*2.796,t-.783,-.698,east,.958)
    }
    if(!stair)continue
    const {dx,dz,length}=stair,slope=Math.atan2(h-base,length)
    const q=facing(x,at,z,Math.atan2(-dz,dx))
    for(const s of sides){
      q(cube,metal,0,.086,s*1.686,Math.hypot(length,h-base)-(h===0?.61:0),.143,.154,brass,47,0,0,slope)
      for(let i=-3;i<=3;i++){
        const a=i*length/8,b=i*(h-base)/8
        q(kit.binding,metal,a,b+.143,s*1.682,.132,.089,.128,tarnish,26,0,0,slope)
        q(cube,m.glow,a,b+.184,s*1.674,.085,.041,.113,cell.id>=209?pale:ember,33,0,0,slope)
        if(h<0&&Math.min(cell.id,other.id)>=213){
          q(femur,metal,a,b+.57,s*1.686,1.032,.479,1.032,brass,33,0,0,-.17)
          q(kit.jewel,m.glow,a,b+.972,s*1.686,.065,.091,.128,blue,29)
        }
      }
    }
  }
  // Alternating iron coffins hang clear of every walkable cell. A standard bearer
  // hangs above the north door, flanked by the two ranks of the buried guard.
  for(const s of sides)for(let i=0;i<4;i++){
    const {x,y,z}=host
    sarcophagus(facing(x+s*5.15,y,z+(1.5-i)*6.38,-s*.616),3.38+(i%2)*1.63,17.51,1.26)
  }
  sarcophagus(facing(host.x,host.y,host.z-10.15),5.14,17.59,1.69,true)
  for(const id of [198,199,214,216]){
    const {x,z,h,y}=rooms.get(id),p=facing(x,y,z)
    const top=h-2.28
    for(const r of [1.73,2.22,2.69])p(ring,metal,0,top,0,r,r,3.18,brass,44,0,PI/2)
    p(disc,m.glow,0,top+.188,0,2.566,2.566,1,id<210?pale:ember,52,0,PI/2)
    for(let i=-3;i<=3;i++)p(cube,metal,i*.613,top,0,.118,.29,2*Math.sqrt(6.76-(i*.613)**2),tarnish,45)
    for(const s of sides){
      p(cube,metal,0,top-.104,s*1.27,7.61,.241,.287,brass,51)
      if(id===216){
        p(kit.jewel,metal,s*2.158,top-.529,1.27,.24,.382,.24,gold,39)
      }else{
        chain(p,s*2.158,4.83,top,1.27)
        p(kit.jewel,metal,s*2.158,4.73,1.27,.311,.44,.327,gold,42)
      }
    }
  }
  // The burial chapel has a suspended ring of memorial lamps.
  const chapel=rooms.get(204),votive=facing(chapel.x,chapel.y,chapel.z)
  for(const r of [2.92,3.36])votive(ring,metal,0,6.45,0,r,r,3.32,brass,49,0,PI/2)
  for(let i=0;i<12;i++){
    const a=tau*i/12,x=3.14*sin(a),z=3.14*cos(a)
    lamp(votive,x,6.4,z,i%3!==0,.94)
    if(i%3===0)chain(votive,x,7.22,13,z)
    votive(kit.grilleSpike,metal,x,6.5,z,1.6,1.42,1.53,gold,39,a,PI)
  }
  const memorial=rooms.get(206),face=facing(memorial.x,memorial.y,memorial.z-memorial.d/2+.693)
  face(kit.ogive,edge,0,.083,-.228,5.8,17.04,.552,pine,75)
  face(kit.archivolt,metal,0,.083,.151,5.8,17.04,.79,brass,75)
  for(const s of sides){
    layout.block(memorial.x+s*5.903,memorial.z-memorial.d/2+.833,.68,.58,10.3)
    face(kit.clusteredPier,edge,s*5.903,0,.14,.468,10.3,.472,ash,57)
    face(kit.abacus,metal,s*5.903,10.04,.14,.686,.651,.686,brass,47)
    face(kit.pinnacle,metal,s*5.903,10.69,.14,.544,3.38,.51,tarnish,54)
    for(let i=0;i<3;i++){
      const t=7.83-i*1.284
      face(s>0?kit.pinion:kit.leftPinion,metal,s*1.01,t,.93,(3.55-i*.35),2.98,.81,brass,68)
      face(s>0?kit.pinionFace:kit.leftPinionFace,edge,s*1.01,t,1.022,3.55-i*.35,2.98,.81,ash,63)
    }
  }
  for(let i=0;i<24;i++){
    const a=tau*i/24
    face(kit.sunRay,metal,0,9.52,.384,i%3?4.48:5.4,1.88,1,brass,64,0,0,a)
  }
  face(ring,metal,0,9.52,.502,4.22,4.22,5.6,gold,64)
  face(ring,m.glow,0,9.52,.607,3.96,3.96,1.55,blue,67)
  // The large carved face has sunken orbital cups and a raised cheekbone rim.
  const sculpt=[
    [0,.126,.118,.142],[.035,.171,.137,.161],[.137,.229,.173,.153],[.236,.215,.181,.194],
    [.329,.284,.212,.122],[.411,.441,.247,.092],[.522,.396,.351,.033],[.647,.428,.396,.003],
    [.827,.403,.381,-.021],[.97,.265,.287,-.041],[1.047,.032,.042,-.041]]
  function reliefDepth(x,y){
    const d=Math.abs(x)-.19,r=(d/.138)**2+((y-.491-.197*d)/.111)**2
    return .033*Math.exp(-((r-1.45)**2)*2.3)-.166*Math.exp(-r*r*.83)
      +.043*Math.exp(-(x*x*456+(y-.394)**2*204))+.023*Math.exp(-((d-.08)**2*80+(y-.349)**2*551))
  }
  function surface(x,y){
    const [w,d,o]=sample(sculpt,y)
    return o+d*Math.sqrt(Math.max(0,1-(x/w)**2))+reliefDepth(x,y)
  }
  const mask=rings(sculpt,58,45,(a,y,w,d,o)=>{
    const x=w*sin(a)
    return [x,y,o+d*cos(a)+(cos(a)>0?reliefDepth(x,y):0)]
  })
  const eyes=join(sides.flatMap(s=>[
    grid(18,7,(u,v)=>{
      const x=.129*cos(tau*u)*v,y=.491+.104*sin(tau*u)*v+.197*x
      return [s*(.19+x),y,surface(.19+x,y)+.029]
    },true),
    grid(11,5,(u,v)=>{
      const y=.239+.158*v,x=.009+(.049+.015*sin(PI*v))*(1-v*.913)*u
      return [s*x,y,surface(x,y)+.016]
    })
  ]))
  const jaw=join([0,1].flatMap(i=>Array.from({length:10},(_,j)=>{
    const a=(j-4.5)*.222
    return new T.BoxGeometry(.042,.051+i*.022,.044).rotateY(a).translate(.211*sin(a),.081+i*.071,.187+(.163+i*.021)*cos(a))
  })))
  for(const [g,c] of [[mask,0xc9b28e],[eyes,0x211825],[jaw,bone]])face(g,m.plain,0,7.39,1.39,4.36,4.36,4.36,c,74)
  face(kit.crownMark,metal,0,11.21,2.95,2.26,1.89,.63,gold,63)
  face(kit.sun,m.glow,0,11.64,3.081,.238,.454,.469,blue,52)
  for(const s of sides)face(femur,metal,0,4.421,1.35,3.67,3.73,3.22,brass,61,0,0,s*1.26)
  const ledge=facing(memorial.x,memorial.y,memorial.z-memorial.d/2+.052)
  ledge(kit.slab,edge,0,.655,.185,11.6,1.31,.451,ash,63)
  ledge(kit.slab,metal,0,1.334,.226,11.9,.178,.72,brass,48)
  for(const i of [-2,-1,0,1,2]){
    inscription(ledge,i*2.16,.647,.718,5+i)
    candles(ledge,i*2.16,1.421,.447,6)
  }
  for(const i of [-1,0,1]){
    const p=facing(bells.x+i*5.94,bells.y,bells.z),k=i?1.94:3.06,t=i?5.29:6.01
    p(bell,metal,0,t,0,k,k,k,tarnish,78)
    for(const a of [.07,.19,1.02])p(ring,metal,0,t+a*k,0,k*(a>1?.531:1.008),k*(a>1?.531:1.008),2.68,gold,56,0,PI/2)
    p(kit.jewel,metal,0,t-.23*k,0,k*.25,k*.39,k*.33,brass,51)
    chain(p,0,t+1.4*k,14.26,0)
  }
}
