import * as T from './vendor/three.js'
import {span,half} from './area.js'
import {decks,rise} from './tower.js'
import {buildAvenue} from './avenue.js'
import {landmarks} from './landmarks.js'
import {regions,foxHall} from './regions.js'
import {V,cos,sin,PI,abs,min,max,sqrt,tau,grid,join,random,tube} from './geometry.js'
export const worldMaps=['sigil','hide','brocade','fox','faces','muses','jacquard','wing','slate','wall','night','vesper','glass','banner','carving','velvet','painting0','painting1','painting2','painting3']

// One bay of the arcade. Each archivolt has a separate profile, radial joints and a pointed crown.
function archivolt(radius,thick,depth,offset,stones=9){
  const bits=[],rise=.74
  const end=Math.acos(rise/(rise+radius))
  const section=[[0,-.86],[.12,-1],[.87,-1],[1,-.87],[1,.87],[.87,1],[.12,1],[0,.86],[0,-.86]]
  for(const s of [-1,1])for(let i=0;i<stones;i++){
    let lo=i*end/stones+.001,hi=(i+1)*end/stones-.001
    function arc(t,w,z){
      const r=radius+rise+thick*w
      const a=(lo+(hi-lo)*t)*(Math.acos(rise/r)/end)
      return [s*(cos(a)*r-rise),r*sin(a),z*depth+offset]
    }
    for(let j=1;j<section.length;j++){
      const [w0,d0]=section[j-1],[w1,d1]=section[j]
      bits.push(grid(stones===1?16:3,1,(u,v)=>[
        ...arc(u,v?w1:w0,v?d1:d0),u*1.3+j*.01,v
      ],false,s>0))
    }
    if(stones!==1)for(let t of [0,1])bits.push(grid(1,1,(u,v)=>arc(t,u,v*1.8-.9)))
  }
  return join(bits)
}
const blue=0xb0c3da, pale=0xd5d7de,gray=0xa29c9a,iron=0x473b38,brass=0xad7944,ebony=0x231f24
const yaw=new T.Euler(0,0,0,'YXZ'),quat=new T.Quaternion(),normal=V()
export function buildCastle(scene,layout,kit,lights){
  const region=layout.area.id,accent=layout.area.color,beacon=new T.Color(accent).multiplyScalar(2.6)
  const avenue=region===1
  const rand=random(747+region*101),{surfaces:m,U}=lights, items=new Map(),lanterns=[],flames=[],beamSites=[]
  const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
  const rock=new T.DodecahedronGeometry(1,0),drum=new T.CylinderGeometry(1,1,1,10)
  const cap=new T.ConeGeometry(1,1,8)
  const ring=new T.TorusGeometry(1,.029,6,52),disc=new T.CircleGeometry(1,48)
  const ceiling=new T.SphereGeometry(1,36,18,0,tau,0,PI*.5)
  const chandelierHoops=[1.18,.57].map(r=>new T.TorusGeometry(r,.045,5,32))
  const flame=grid(8,7,(u,v)=>{
    const r=sin(v*PI)**.71*(1.64-1.35*v)
    return [r*cos(u*tau)+v**3*.28,v*2-1,r*sin(u*tau)]
  },true)
  const petal=grid(3,4,(u,v)=>[(u-.5)*sin(v*PI)**.53,.17*sin(v*PI)+.19*abs(u-.5),v-.5])
  const arch=archivolt(3.22,.58,.4,0),string=archivolt(3.21,.16,.11,0,1)
  const lace=archivolt(3.46,.28,.094,0,10),outer=archivolt(3.74,.1,.155,0,1)
  const vault=grid(16,16,(u,v)=>{
    const a=u*2-1,b=v*2-1
    return [a*half,3.1*sqrt(max(0,1-min(a*a,b*b))),b*half,u,v]
  })
  const fabric=grid(32,27,(u,v)=>[(u-.5),v-.5-.097*abs(u*2-1)**.84,.059*sin(u*21.4+v*.84)+.023*sin(37*u+v*1.91)])
  const glass=grid(18,10,(u,v)=>[u-.5,v*(.59+.41*sqrt(max(0,1-(u*2-1)**2))),0,u,v])
  const silhouette=join([-1,1].flatMap(s=>[-1,1].map(face=>grid(11,1,(u,v)=>{
    const r=3.96+.58*v,a=u*Math.acos(.74/r)
    return [s*(cos(a)*r-.74),r*sin(a),face*.392]
  },false,s===face))))
  const proxies=new Map([[kit.slab,cube],[arch,silhouette],[fabric,plane],
    [kit.column,new T.CylinderGeometry(.426,.471,4.4,8).translate(0,2.2,0)],
    [kit.rail,new T.BoxGeometry(.199,.82,.199).translate(0,.41,0)],
    [vault,grid(4,4,(u,v)=>[(u-.5)*span,3.1*sqrt(1-min((u*2-1)**2,(v*2-1)**2)),(v-.5)*span])]])
  const cells=new Map(),cellSize=13
  const bounds=new T.Box3(),frustum=new T.Frustum(),viewMatrix=new T.Matrix4(),sphere=new T.Sphere()
  if(avenue){
    proxies.set(ring,new T.RingGeometry(.968,1.032,32))
    proxies.set(disc,new T.CircleGeometry(1,20))
    // Keep the exact outlines and window openings from the Sculta solids
    // but drop their return faces once the carving is too far to read.
    for(const g of [kit.regalLight,kit.tracery,kit.trefoil,kit.archivolt,kit.giltRib,kit.ogive,
      kit.slit,kit.sun,kit.star,kit.volute,kit.scrollFillet,kit.lancetHood,kit.escutcheon]){
      const {normal}=g.attributes,front=[]
      for(let i=0;i<normal.count;i+=3)if(normal.getZ(i)>.999)front.push(i,i+1,i+2)
      const flat=new T.BufferGeometry()
      for(const attr in g.attributes)flat.setAttribute(attr,g.attributes[attr])
      flat.setIndex(front)
      proxies.set(g,flat)
    }
    proxies.set(kit.pinnacle,new T.ConeGeometry(.915,1,8).translate(0,.5,0))
    proxies.set(kit.abacus,new T.CylinderGeometry(1,.79,1,8).translate(0,.5,0))
    proxies.set(kit.cornerShaft,new T.CylinderGeometry(.93,.977,1,8).translate(0,.5,0))
  }
  function batch(g,mat){
    const id=g.id+'/'+mat.id
    if(!items.has(id))items.set(id,{g,mat,total:0})
    const group=items.get(id)
    group.total++
    return group
  }
  function put(g,mat,x,y,z,w=1,h=w,d=w,color=pale,rot=0,rx=0,rz=0,range=39){
    const a=Math.floor(x/cellSize),b=Math.floor(z/cellSize)
    const key=avenue?(a*1024+b)*256+Math.floor(y/22):a*1024+b
    if(!cells.has(key))cells.set(key,{x:(a+.5)*cellSize,z:(b+.5)*cellSize,r2:0,parts:[]})
    const cell=cells.get(key)
    quat.setFromEuler(yaw.set(rx,rot,rz))
    const matrix=new T.Matrix4().compose(V(x,y,z),quat,V(w,h,d))
    if(avenue){
      if(!g.boundingBox)g.computeBoundingBox()
      cell.bounds??=new T.Box3()
      cell.bounds.union(bounds.copy(g.boundingBox).applyMatrix4(matrix))
    }
    const tint=color?.isColor?color:new T.Color(color)
    const proxy=proxies.get(g)
    if(g===arch||g===kit.column||g===kit.spire||g===vault||g===cube&&mat===m.stone&&max(w,h,d)>5)range=max(range,75)
    else if(g===fabric||g===glass)range=max(range,53)
    else if(g===lace||g===outer||g===string)range=18.5
    else if(g===flame||g===kit.cup||g===kit.chain||g===kit.jewel||g===petal)range=min(16,range)
    else if(g===drum&&w<.16)range=min(19,range)
    // Narrow distant details drop out below a pixel, while small nearby
    // lights, bells and the full gate profiles still use their explicit range.
    if(avenue&&range>390){
      const {min:a,max:b}=bounds
      range=min(range,max(390,max(b.x-a.x,b.y-a.y,b.z-a.z)*477))
    }
    cell.r2=max(cell.r2,(range+.71*cellSize)**2)
    const change=avenue&&proxy&&g!==arch&&g!==kit.column&&g!==kit.rail?max(50,w*5,h*2):17
    const {min:lo,max:hi}=bounds
    const radius=avenue?sqrt(max(hi.x-x,x-lo.x)**2+max(hi.y-y,y-lo.y)**2+max(hi.z-z,z-lo.z)**2):0
    cell.parts.push({x,y,z,matrix,tint,radius,range2:range*range,lod2:change*change,full:batch(g,mat),far:proxy&&batch(proxy,mat)})
  }
  const box=(x,y,z,w,h,d,mat=m.stone,c=blue,r=0,far=39)=>put(cube,mat,x,y,z,w,h,d,c,r,0,0,far)
  const stone=(x,y,z,w,h,d,c=pale,r=0,far=28)=>put(kit.slab,m.edge,x,y,z,w,h,d,c,r,0,0,far)
  const gold=(g,x,y,z,w,h,d,r=0,c=brass,near=32)=>put(g,m.bronze,x,y,z,w,h,d,c,r,0,0,near)
  function candle(x,y,z,size=1,stand=false){
    size*=.61
    if(stand)gold(kit.cup,x,y,z,size,size,size,0,brass,19)
    const bottom=y+(stand?.67*size:0),h=(.217+.32*rand())*size
    const radius=size*(.04+.022*rand())
    put(drum,m.plain,x,bottom+h/2,z,radius,h,radius,0xf6cf97,0,0,0,23)
    put(flame,m.glow,x,bottom+h+.066*size,z,.021*size,.068*size,.021*size,new T.Color(8.4,3.6,.83),0,0,0,31)
    flames.push([x,bottom+h+.059*size,z,size])
  }
  function candles(x,y,z,n=5,r=.33,stand=false){
    for(let i=0;i<n;i++){
      const a=i*2.4,rad=sqrt(i/n)*r
      candle(x+cos(a)*rad,y,z+sin(a)*rad,.65+rand()*.77,stand&&i%3===0)
    }
    lanterns.push(V(x,y+(stand?.642:.42),z))
  }
  function pillar(x,y,z,sy=1,scale=1){
    stone(x,y+.11,z,1.49*scale,.24,1.49*scale)
    put(kit.column,m.stone,x,y+.16,z,scale,sy,scale,blue,PI/16)
    for(let i=0;i<6;i++){
      const a=i*PI/3
      put(drum,m.edge,x+cos(a)*.37*scale,y+2.3*sy,z+sin(a)*.37*scale,.121*scale,3.32*sy,.121*scale,pale,0,0,0,25)
    }
    const t=y+4.57*sy
    for(const [lift,w,h] of [[-.71,.49,.072],[-.09,.64,.072],[-3.77,.49,.04]]){
      gold(drum,x,t+lift*sy,z,w*scale,h,w*scale,0,0x80634b,23)
    }
    put(cube,m.trim,x,t-.285*sy,z,1.096*scale,.406*sy,1.096*scale,gray,0,0,0,29)
    stone(x,t,z,1.44*scale,.21,1.44*scale)
  }
  function opening(x,y,z,r,wide=1,high=1){
    const rh=y+4.57*high
    put(arch,m.stone,x,rh,z,wide,high,1,pale,r)
    for(const s of [-1,1]){
      const a=x+s*sin(r)*.399,b=z+s*cos(r)*.399
      put(string,m.edge,a,rh,b,wide,high,1,pale,r,0,0,34)
      put(lace,m.trim,a,rh,b,wide,high,1,0xac9a86,r,0,0,27)
      put(outer,m.edge,a,rh,b,wide,high,1,gray,r,0,0,29)
    }
    put(kit.slab,m.edge,x,rh+4.13*high,z,.48*wide,.84*high,1.11,pale,r)
  }
  function emblem(x,y,z,r,scale){
    gold(kit.moon,x,y,z,scale,scale,scale,r,0xe9bc75)
    gold(kit.star,x+sin(r)*.04,y+.11*scale,z+cos(r)*.04,.274*scale,.593*scale,.95*scale,r,0xffcb83)
    for(let j=0;j<12;j++)gold(kit.chain,x,y+scale*(.95+j*.184),z,scale,scale,scale,r+(j%2)*1.57,iron,23)
  }
  function standard(x,y,z,r,w=1.7,h=5.4){
    put(fabric,m.cloth,x,y,z,w,h,w,0xffffff,r)
    gold(cube,x,y+h*.5,z,w+.42,.064,.083,r,0xc1935b)
    for(const s of [-1,1])gold(kit.jewel,x+s*cos(r)*(w*.5+.21),y+h*.5,z-s*sin(r)*(w*.5+.21),.156,.11,.152,r)
  }
  function shrine(x,y,z,r,s=1){
    put(kit.altar,m.stone,x,y,z,s,s,s,pale)
    put(cube,m.trim,x,y+.64*s,z,.91*s,.43*s,.91*s,gray,r)
    gold(drum,x,y+1.044*s,z,.777*s,.035,.777*s)
    candles(x,y+1.15*s,z,7,.56*s,true)
    layout.block(x,z,.74*s,.74*s,1.7)
  }
  function rubble(x,y,z,r=1,n=12){
    for(let j=0;j<n;j++){
      const t=rand()*tau,len=rand()*r,w=.049+rand()**3*.23
      put(rock,m.edge,x+cos(t)*len,y+w*.23,z+sin(t)*len,w,w*rand()*.81,w*(.57+rand()),gray,t,rand(),rand(),21)
    }
  }
  function roses(x,y,z,r=1,n=25){
    for(let j=0;j<n;j++){
      const a=rand()*tau,len=rand()*r,w=.054+rand()*.082
      put(petal,m.plain,x+cos(a)*len,y+.015,z+sin(a)*len,w,w,w*1.38,rand()>.5?0x82172f:0x4f0b23,a,rand()*.31,.13,17)
    }
  }
  function vine(x,y,z,a,h=3){
    for(let j=0;j<2;j++){
      const knots=[]
      for(let i=0;i<=9;i++){
        const b=a+j*.62+i*.25
        knots.push([.69*sin(b)+rand()*.28,-h*i/9,.69*cos(b)+rand()*.24])
      }
      put(tube(knots,.021,4,16),m.plain,x,y,z,1,1,1,0x392830,0,0,0,20)
      for(let i=0;i<34;i++){
        const t=rand()*9,b=a+j*.62+t*.25+rand()*.36,w=.105+rand()*.196
        put(petal,m.plain,x+.84*sin(b)+.34*rand(),y-h*t/9,z+.84*cos(b)+.29*rand(),w,w,w*1.24,rand()<.37?0x751129:0x39152a,b,1.12+rand()*.6,rand()*3,19)
      }
    }
  }
  function chandelier(x,y,z,scale=1){
    for(const hoop of chandelierHoops)put(hoop,m.bronze,x,y,z,scale,scale,scale,brass,0,PI/2,0,27)
    for(let j=0;j<12;j++){
      const a=j*tau/12,q=x+cos(a)*1.18*scale,p=z+sin(a)*1.18*scale
      candle(q,y,p,.66,true)
      if(j%3===0){
        put(drum,m.bronze,x+.59*cos(a)*scale,y+1,z+.59*sin(a)*scale,.023,2.32,.023,brass,-a,0,.53,24)
        gold(kit.jewel,q,y-.21,p,.103,.095,.24,0,brass,22)
      }
    }
    gold(drum,x,y+3.15,z,.043,5.87,.043)
    lanterns.push(V(x,y+.36,z))
  }
  function gallery(x,y,z,r,i){
    const X=(a,b)=>x+cos(r)*a+sin(r)*b,Z=(a,b)=>z-sin(r)*a+cos(r)*b
    stone(x,y+3.35,z,4.16,4.19,.21,gray,r)
    put(plane,m.artworks[i],X(0,.131),y+3.35,Z(0,.131),3.44,3.44,1,0xffe3bf,r)
    for(const s of [-1,1]){
      for(const [k,d,b] of [[1.76,.094,.15],[1.91,.18,.11],[2.025,.061,.14]]){
        gold(cube,X(k*s,b),y+3.35,Z(k*s,b),d,3.98,.14,r)
        gold(cube,X(0,b),y+3.35+k*s,Z(0,b),4.07,d,.14,r)
      }
      for(const a of [-1,1])gold(kit.star,X(1.95*s,.21),y+3.35+1.95*a,Z(1.95*s,.21),.39,.39,1,r)
      stone(X(s*1.56,.36),y+.69,Z(s*1.56,.36),.67,1.39,.67,pale,r)
      candles(X(s*1.56,.36),y+1.39,Z(s*1.56,.36),3,.21,true)
    }
  }
  function seat(x,y,z){
    stone(x,y+.096,z,3.31,.21,2.29)
    stone(x,y+.26,z,2.61,.126,1.95)
    stone(x,y+.39,z,1.96,.156,1.56)
    put(kit.reredos,m.bronze,x,y+.45,z-.44,1.25,1.39,.93,brass)
    put(kit.reredos,m.plain,x,y+.49,z-.31,1.09,1.31,1,0x721628)
    box(x,y+.95,z,1.61,.96,1.11,m.plain,0x3c1b1c)
    put(kit.slab,m.plain,x,y+1.49,z,1.44,.23,1.32,0x80132b)
    for(const s of [-1,1]){
      const a=x+s*.806
      put(kit.column,m.bronze,a,y+.48,z-.35,.28,.68,.28,brass)
      gold(kit.spire,a,y+3.47,z-.35,.44,.61,.44)
      gold(kit.rail,a,y+.57,z+.56,.86,1.5,.86)
      gold(kit.slab,a,y+1.81,z,.25,.16,1.39)
      gold(kit.jewel,a,y+1.99,z+.56,.21,.22,.12)
      standard(x+s*2.19,y+4.96,z-.38,0,1.21,5.74)
      shrine(x+s*2.38,y,z+.55,0,.73)
    }
    gold(kit.moon,x,y+2.94,z-.16,.51,.51,.41)
    gold(kit.star,x+.073,y+2.95,z-.04,.157,.29,.34)
    put(disc,m.glass,x,y+5.98,z-.91,1.56,1.56,1,pale)
    for(const radius of [1.56,1.69])gold(ring,x,y+5.98,z-.884,radius,radius,1.61,0,brass,37)
    for(let i=0;i<6;i++)put(cube,m.bronze,x,y+5.98,z-.79,.033,3.09,.091,brass,0,0,PI*i/6)
    layout.block(x,z,1.63,1.185,4.13)
    roses(x,y,z+1.31,1.32,43)
  }
  function pool(x,y,z,s){
    put(kit.basin,m.stone,x,y,z,s,s,s,pale)
    put(ring,m.bronze,x,y+.91*s,z,1.169*s,1.169*s,s,brass,0,PI/2)
    put(disc,m.glass,x,y+.796*s,z,1.036*s,1.036*s,1,blue,0,-PI/2)
    for(let i=0;i<9;i++){
      const a=i*tau/9
      gold(kit.star,x+1.13*s*sin(a),y+.779*s,z+1.13*s*cos(a),.21*s,.24*s,.96,a)
      if(i%3===0)candles(x+1.61*s*sin(a),y,z+1.61*s*cos(a),5,.33)
    }
    layout.block(x,z,1.19*s,1.19*s,s*.95)
    roses(x,y,z,2.76*s,68)
  }
  function table(x,y,z,r){
    for(const s of [-1,1])for(const t of [-1,1]){
      put(kit.rail,m.bronze,x+s*1.21,y,z+t*.44,.84,1.1,.84,iron)
    }
    stone(x,y+.97,z,3.01,.177,1.27,gray,r)
    put(plane,m.carpet,x,y+1.07,z,1.02,3.16,1,pale,PI/2,-PI/2)
    for(const s of [-1,1]){
      put(plane,m.carpet,x+1.53*s,y+.731,z,1.03,.7,1,pale,s*PI/2)
      candles(x+s*.89,y+1.067,z,4,.263,true)
      gold(kit.cup,x+s*.41,y+1.06,z+.31,.51,.47,.51)
      put(disc,m.bronze,x+.51*s,y+1.078,z-.135,.207,.207,.31,brass,0,-PI/2)
    }
    gold(kit.urn,x,y+1.061,z,1.14,1.14,1.14)
    for(let i=0;i<17;i++){
      const a=i*tau/17,d=.29*rand(),height=y+1.67+.34*rand()
      const px=x+d*cos(a),pz=z+d*sin(a)
      put(drum,m.plain,px,y+1.75,pz,.01,.43,.01,0x3d4a28)
      for(let k=0;k<6;k++){
        const b=k*1.94
        put(petal,m.plain,px+.064*sin(b),height,pz+.064*cos(b),.134,.134,.166,k%3?0x89122d:0x4a1227,b,-.72,.37)
      }
    }
    layout.block(x,z,1.51,.63,1.91)
  }
  // The upper walls and lower bridge foundations are separate so the arcades
  // can be seen from outside by the detached camera.
  function slab(x,h,z,w,d){
    box(x,h-.284,z,w,.55,d,m.stone,gray,0,67)
    put(plane,m.floor,x,h,z,w,d,1,avenue?0xf5e5c8:0xbecee1,0,-PI/2,0,avenue?130:44)
  }
  function rail(x,z,y,X,Z,Y=y){
    const dx=X-x,dz=Z-z,dy=Y-y,r=Math.atan2(-dz,dx)
    const length=Math.hypot(dx,dz),slope=Math.atan2(dy,length)
    const n=Math.ceil(length/.553)
    for(let i=0;i<=n;i++){
      const t=i/n,a=x+dx*t,b=z+dz*t,h=y+dy*t
      if(i===0||i===n||i%6===0){
        stone(a,h+.49,b,.207,1.02,.207,pale,r,40)
        gold(kit.jewel,a,h+1.076,b,.132,.161,.132,r)
      }else put(kit.rail,m.stone,a,h+.084,b,.826,1,.826,gray,r,0,0,25)
    }
    for(const lift of [.063,.982])put(cube,m.edge,(x+X)/2,(y+Y)/2+lift,(z+Z)/2,Math.hypot(length,dy)+.097,.131,.193,pale,r,0,slope,49)
    put(cube,m.bronze,(x+X)/2,(y+Y)/2+1.056,(z+Z)/2,Math.hypot(length,dy),.021,.134,brass,r,0,slope,32)
  }
  function flight({x,z,base,h,dx,dz,length,count,angle:r,width,large}){
    const tread=length/count
    for(let i=0;i<count;i++){
      const inset=length-(i+.5)*tread
      stone(x-inset*dx,base+.16*i+.071,z-inset*dz,width+.126,.176,tread+.018,pale,r,avenue&&width>5?302:46)
      gold(cube,x-(inset+tread*.5)*dx,base+.16*i+.127,z-(inset+tread*.5)*dz,width,.019,.018,r,0xb49869,23)
    }
    if(large){
      const slope=Math.atan2(h-base,length)
      put(cube,m.stone,x-length*.5*dx,(h+base)*.5-.152,z-length*.5*dz,Math.hypot(length,h-base)+.05,.367,width+.13,gray,Math.atan2(-dz,dx),0,slope,avenue?255:72)
    }
    for(const s of [-1,1]){
      const a=x+s*dz*width*.5,b=z+s*dx*width*.5
      if(large)rail(a-dx*length,b-dz*length,base,a,b,h)
      if(!avenue)for(let i=0;i<count;i+=large?4:2){
        const k=length-(i+.5)*tread
        candle(a-k*dx-s*dz*.222,base+(i+1)*.16,b-k*dz-s*dx*.222,.93)
      }
    }
  }
  U.district.value=region
  U.haze.value.set(...[[1,1,1],[1.04,1.04,.98],[1.016,1.296,1.47],[1.59,.816,1.358],
    [2.137,.793,.929],[.383,1.414,1.194],[.897,1.463,.834],[1.81,1.053,.72],[2.518,.419,.68]][region])
  const animateAvenue=avenue&&buildAvenue({scene,layout,kit,m,put,box,cube,plane,drum,disc,ring,arch,cap,lanterns})
  const art=region&&!avenue&&landmarks({layout,m,kit,put,block:layout.block,beamSites,flames,candles,roses,box,
    cube,rock,cap,drum,disc,ring,plane,flame,petal,beacon})
  const covered=avenue?new Set():region?new Set(Array.from(layout.zones.values()).filter(z=>z.type.includes('Boss')||
    ['宝箱','精英','休息'].includes(z.type)||[2,3,4,7].includes(region)&&z.type!=='楼梯'&&z.type!=='连接').map(z=>z.id)):new Set([2,4,5,11,12,13,15,16,17,19,23,24,25,27,28,29,33,34,35,36,39,43,44,45,46,50,51,82,foxHall.id])
  const wind=random(409)
  for(const {id,x,z,h,u,v,cut,bridgeGate} of layout.tiles.values()){
    if(bridgeGate)continue
    if(!cut)slab(x,h,z,span,span)
    else{
      // Three floor pieces leave the upper half of the stair uncovered.
      const {dx,dz,width:w}=cut,k=cut.length*.5,side=(span-w)*.5
      slab(x+dx*k*.5,h,z+dz*k*.5,span-abs(dx)*k,span-abs(dz)*k)
      for(const s of [-1,1]){
        const a=x-dx*(half-k*.5),b=z-dz*(half-k*.5)
        slab(a+s*dz*(half-side*.5),h,b+s*dx*(half-side*.5),dx?k:side,dx?side:k)
        box(a+s*dz*w*.5,h-k/2,b+s*dx*w*.5,dx?k:.095,k,dx?.095:k,m.stone)
      }
    }
    if(avenue)continue
    const indoor=covered.has(id)
    const throne=layout.zones.get(id).type==='主Boss'
    if(!throne&&art&&!cut&&(id===0&&x===0&&z===0||id!==0&&layout.zones.get(id).type!=='楼梯'&&
      (layout.ports.some(p=>p.cell.x===x&&p.cell.z===z)||(u+v*3)%13===0)))art.feature(x,h,z,id===0)
    if(!indoor)for(let j=0;j<(id===0?6:3);j++){
      const w=.052+.042*wind()
      put(petal,m.falling,x+5.3*(wind()-.5),h,z+5.3*(wind()-.5),w,w,w*1.4,
        region&&wind()<.6?accent:wind()<.4?0x87132c:0xb82438,wind()*tau,wind()*.7,wind()*.52,24)
    }
    if(indoor){
      if(region||id!==39)put(vault,m.stone,x,h+7.01,z,1,1,1,gray)
      if(!throne&&!cut&&((u+v)%4===0||id===15)&&![39,43,44,45,46,foxHall.id].includes(id))chandelier(x,h+4.4,z,.88)
      if(!cut&&(region?[2,8].includes(region):[11,15,25,33,43,34].includes(id))){
        put(plane,m.carpet,x,h+.012,z,3.92,span,1,0xffffff,0,-PI/2,0,35)
      }
    }
    if(!region&&[3,7,15,31].includes(id)){
      opening(x,h,z+half,0,1,1)
      for(const s of [-1,1])standard(x+s*2.73,h+4.11,z+half+.62,0,.96,4.19)
    }
    if(rand()<.35||id===0)roses(x+rand()*3-1.5,h,z+rand()*3-1.5,3.14,35)
  }
  for(const {x,h,z} of layout.posts.values()){
    pillar(x,h,z)
    if(rand()<.34||abs(x)<5&&abs(z)<6)vine(x,h+5.2,z,rand()*tau,3.16+rand()*1.3)
    if(rand()<.61)rubble(x,h,z,1.56)
  }
  for(const {x,z,base,h,angle:r,cell,other,stair} of layout.arches){
    const y=stair?(h+base)*.5:base
    if(stair)for(const s of [-1,1]){
      const wing=(span-stair.width)*.5,off=s*(half-wing*.5)
      box(x+cos(r)*off,y,z-sin(r)*off,wing,h-base,.68,m.stone,gray,r,57)
    }
    if(avenue)continue
    const first=cell.id===0&&other.id===1
    opening(x,y,z,r,.887,.94)
    for(const s of [-1,1]){
      const cx=x+cos(r)*s*2.893,cz=z-sin(r)*s*2.893
      pillar(cx,y,cz,.94,.84)
      if(rand()<.51||first)standard(cx+sin(r)*.66,y+4.48,cz+cos(r)*.66,r,1.24,4.92)
      if(rand()<.41||first){
        candles(cx+sin(r)*.93,h,cz+cos(r)*.93,5,.38,true)
        roses(cx,h,cz,2.12,34)
      }
    }
    if(first||[11,26,43,44,45,46,47,foxHall.id].includes(other.id))emblem(x,y+5.39,z,r,.92)
  }
  for(const s of layout.steps)flight(s)
  let n=0
  if(!avenue)for(const {x,z,base,h,angle:r,open,cell,other,nx,nz,exit,port} of layout.walls){
    const first=cell.id===0, id=cell.id
    n++
    if(!other){
      const depth=base+21
      box(x,base-depth*.5,z,7.61,depth,.89,m.stone,gray,r,77)
      for(let i=-1;i<=1;i++)box(x+i*cos(r)*3.22,base-depth*.5,z-i*sin(r)*3.22,.75,depth,1.45,m.edge,pale,r,65)
      for(let i=0;i<3;i++)for(const s of [-1,1]){
        const y=base-2.46-4.48*i,px=x+cos(r)*s*1.74,pz=z-sin(r)*s*1.74
        put(plane,m.glow,px+nx*.453,y,pz+nz*.453,.272,1.452,1,(n+i)%3===1?new T.Color(.294,.486,.781):new T.Color(1.52,.622,.211),r+PI,0,0,68)
        box(px+nx*.53,y-.734,pz+nz*.53,1.07,.095,.38,m.edge,gray,r,54)
      }
    }
    if(port){
      const tint=new T.Color(regions[port.to].color).multiplyScalar(2.3)
      opening(x,base,z,r,.887,.93)
      for(const s of [-1,1]){
        const px=x+s*nz*2.72,pz=z+s*nx*2.72
        pillar(px,base,pz,.94,.84)
        candles(px-nx*.64,base,pz-nz*.64,7,.3,true)
        put(cube,m.glow,px-nx*.43,base+2.49,pz-nz*.43,.063,4.51,.08,tint,r)
      }
      for(const radius of [1.36,1.76])put(ring,m.glow,x,base+2.56,z,radius,radius,.5,tint,r)
      put(kit.star,m.glow,x,base+2.56,z,.84,1.32,1,tint,r)
      put(kit.moon,m.bronze,x,base+2.56,z,1.19,1.19,.78,brass,r)
      put(disc,m.seal,x-nx*1.83,base+.025,z-nz*1.83,1.47,1.47,1,tint,0,-PI/2)
      beamSites.push([x,base,z,nx,nz])
      if(!exit)rail(x-half*nz,z-half*nx,base,x+half*nz,z+half*nx)
      continue
    }
    if(exit){
      opening(x,base,z,r,.759,.487)
      for(const s of [-1,1]){
        const px=x+s*cos(r)*2.49,pz=z-s*sin(r)*2.49
        pillar(px,base,pz,.49,.68)
        candles(px-nx*.61,base,pz-nz*.61,5)
      }
      continue
    }
    if(open){
      stone(x,base+.091,z,span,.197,.62,gray,r,42)
      stone(x,base+1.045,z,span,.161,.47,gray,r,41)
      for(let i=-7;i<=7;i++)put(kit.rail,m.stone,x+cos(r)*.445*i,base+.166,z-sin(r)*.445*i,1,1,1,gray,r,0,0,23)
      if(art)art.balcony(x,base,z,r,n,first)
      if(region||![31,38,40,54,55,56,57].includes(id)){
        opening(x,base,z,r)
        if(n%3===0&&!first&&!([3,5,7].includes(region)&&n%5===0))standard(x,base+5.22,z,r,1.74,5.07)
        if(first||n%3===1)beamSites.push([x,base,z,nx,nz])
      }
      if(first||rand()<.56){
        const k=first?1.91:rand()*3.7-1.84
        const lx=x+k*cos(r),lz=z-k*sin(r)
        candles(lx,base+1.13,lz,4,.26,false)
        if(first)roses(lx-nx,base,lz-nz,1.93)
      }
      continue
    }
    const variation=(n+id)%5
    box(x,(base+h)*.5+4.46,z,span,9.06+h-base,.68,m.stone,gray,r,51)
    for(const lift of [.33,.77,4.35,7.87,8.79]){
      stone(x,base+lift,z,span,lift===.33?.5:.18,1.026,gray,r,38)
    }
    for(const sign of other?[1,-1]:[1]){
      const rotation=r+(sign===1?0:PI)
      const px=x-nx*sign*.438,pz=z-nz*sign*.438
      const level=sign===1?cell.h:other.h
      const stained=variation===0||variation===2||id===11||id===43||first
      const side=sign>0?id:other.id
      if(art&&(side===0||variation===1||variation===3&&[3,5,7].includes(region))){
        art.gallery(px,level,pz,rotation,n)
        continue
      }
      if(!region&&side===29){
        gallery(px,level,pz,rotation,n%4)
      }else if(stained||side===43||side===39||side===11){
        if(id===11||id===15||id===39||id===43||n%3===0)beamSites.push([px,level,pz,nx*sign,nz*sign])
        put(glass,m.glass,px,level+1.29,pz,4.08,6.38,1,pale,rotation)
        for(const k of [-2.04,-.756,.756,2.04]){
          stone(px+cos(r)*k,level+3.76,pz-sin(r)*k,.168,5.11,.39,pale,r,36)
        }
        stone(px,level+1.18,pz,4.61,.34,.57,pale,r)
        put(arch,m.edge,px,level+5.42,pz,.616,.59,.71,gray,r)
        candles(px-nx*sign*.112,level+1.33,pz-nz*sign*.112,4,.23)
      }else{
        opening(x,level,z,r)
        standard(px-nx*sign*.225,level+4.828,pz-nz*sign*.225,r,2.36,5.925)
        for(const s of [-1,1]){
          const cx=px+cos(r)*s*1.96,cz=pz-sin(r)*s*1.96
          put(cube,m.trim,cx,level+3.25,cz,.65,5.1,.36,gray,r,0,0,28)
          if(s>0)shrine(cx-nx*sign*.52,level,cz-nz*sign*.52,rotation,.77)
        }
      }
      if(rand()<.45)rubble(px,level,pz,2.04,21)
      if(rand()<.67)roses(px,level,pz,2.41,26)
    }
  }
  if(!region)originalRooms()
  function originalRooms(){
  // Characteristic landmarks on the original route.
  shrine(2.51,0,-1.69,-.83,.86)
  shrine(-2.58,0,-1.68,.8,.95)
  candles(2.23,0,-.62,6,.35)
  candles(-2.12,0,.43,6,.37)
  rubble(2.47,0,-1.68,1.28,28)
  roses(1.82,0,.07,1.86,74)
  roses(-1.31,0,1.12,1.79,48)
  for(const {id,cells,height} of layout.zones.values()){
    const {x,z}=cells[Math.floor((cells.length-1)*.5)]
    if([1,11,18,28,33,39,42,82].includes(id)){
      for(const s of [-1,1]){
        shrine(x+s*2.06,height,z+1.87,-s*1.16,.86)
        roses(x+s*2.19,height,z+1.87,1.5,64)
      }
      emblem(x,height+3.38,z,0,.84)
      chandelier(x,height+5.17,z)
    }
    if([3,19,26,30,34,47].includes(id)){
      const radius=id===26?5.42:2.94
      for(let j=0;j<4;j++){
        const a=(j+.5)*tau/4,cx=x+cos(a)*radius,cz=z+sin(a)*radius
        if(id===3){
          stone(cx,height+.36,cz,.89,.76,.91)
          put(drum,m.stone,cx,height+1.04,cz,.36,.65+rand(),.36,gray,0,0,-.12)
        }else{
          pillar(cx,height,cz,1.68,.72)
          gold(kit.spire,cx,height+7.68,cz,.72,.84,.72)
        }
        rubble(cx,height,cz,1.47)
        layout.block(cx,cz,.56,.56)
      }
      if(id===26)emblem(x,height+5.22,z,PI/2,1.96)
    }
  }
  const h=id=>layout.zones.get(id).height
  function focus(id,x,z){layout.zones.get(id).focus={x,z}}
  seat(-53.2,h(43),-2.153)
  focus(43,-53.2,-2.153)
  pool(-19,h(30),-163.4,1.53)
  pool(-41.8,h(39),-163.4,1.22)
  focus(30,-19,-163.4)
  focus(39,-41.8,-163.4)
  put(ceiling,m.stone,-41.8,h(39)+7.32,-159.6,8.14,7.73,11.94,pale)
  for(const radius of [3.7,4.6,5.14]){
    const y=h(39)+7.32+7.73*sqrt(1-(radius/8.14)**2)
    put(ring,m.bronze,-41.8,y,-159.6,radius,radius*1.46,2,brass,0,PI/2)
  }
  table(-26.6,h(28),-117.8,0)
  table(-53.2,h(33),-11.4,0)
  table(-19,h(11),3.8,0)
  focus(28,-26.6,-117.8)
  focus(29,-3.8,-147.96)
  focus(11,-19,3.8)
  {
    const hall=layout.zones.get(foxHall.id)
    const {x,z,h:y}=hall.cells.at(-1)
    focus(hall.id,x,z-2.15)
    for(const s of [-1,1]){
      roses(x+2.39*s,y,z-1.88,.92,foxHall.id)
      candles(x+2.43*s,y+.022,z-.88,7,.39,true)
      standard(x+2.72*s,y+4.13,z-2.38,0,.78,5.92)
    }
    for(const radius of [2.36,2.53])gold(ring,x,y+3.72,z-2.75,radius,radius,1.81)
    for(let i=0;i<9;i++){
      const a=(i-4)*.486
      gold(kit.star,x+2.44*sin(a),y+3.72+2.44*cos(a),z-2.73,.143,.263,.86)
    }
  }
  for(const id of [44,45,46]){
    const {x,z}=layout.zones.get(id).cells.at(-1), y=h(id)
    focus(id,x,z-1.82)
    shrine(x,y,z-1.84,0,1.03)
    emblem(x,y+3.59,z-1.94,0,1.18)
    for(const radius of [1.68,1.91])gold(ring,x,y+3.59,z-2.12,radius,radius,1.81)
    for(let j=0;j<id-43;j++)gold(kit.star,x+(j-(id-44)*.5)*.62,y+1.86,z-1.66,.169,.35,.93)
    for(const s of [-1,1])standard(x+s*2.39,y+4.19,z-1.99,0,.92,5.91)
    put(drum,m.bronze,x,y+8.14,z-1.94,.032,4.32,.032,brass)
  }
  for(const radius of [2.98,3.54,4.15]){
    put(ring,m.bronze,-38,h(26)+5.22,-68.4,radius,radius,1.31,brass,PI*radius*.81,.85,0,38)
    put(ring,m.bronze,-38,h(26)+.013,-68.4,radius,radius,.37,brass,0,PI/2,0,38)
  }
  focus(26,-38,-68.4)
  }
  // Close the vaults with broad, low-poly roof ridges visible from the upper bridges.
  const tiled=join([-1,1].flatMap(s=>[
    grid(1,1,(u,v)=>[s*(1-v),v,(2*u-1)*(1-.434*v)],false,s===1),
    grid(1,1,(u,v)=>[(2*u-1)*(1-v),v,s*(1-.434*v)],false,s===-1)
  ]))
  for(const zone of layout.zones.values()){
    if(!covered.has(zone.id)||!region&&zone.id===39||region&&zone.cells.length<zone.w*zone.d)continue
    const {height:h,u,v,w,d}=zone
    const x=span*(v-46+(d-1)*.5),z=span*(1-u-(w-1)*.5),r=w>=d?0:PI/2
    const a=min(d,w)*half+.34,b=max(d,w)*half+.34,y=h+10.38
    const loft=2.46+a*.274
    box(x,y-1.011,z,a*2-.76,2.063,b*2-.76,m.stone,gray,r,81)
    box(x,y,z,2*a,.38,2*b,m.edge,0x716570,r,79)
    put(tiled,m.stone,x,y,z,a,loft,b,0x454861,r,0,0,84)
    box(x,y+loft,z,.336,.36,b*1.17,m.edge,iron,r,84)
    for(const s of [-1,1]){
      const px=x+s*b*.568*sin(r),pz=z+s*b*.568*cos(r)
      put(kit.spire,m.bronze,px,y+loft,pz,.775,.944,.775,brass,0,0,0,84)
    }
    if([5,19,25,33,43,50,51].includes(zone.id)){
      const px=x+half*(d-1),pz=z-half*(w-1)
      put(drum,m.stone,px,y+4.92,pz,2.39,10.22,2.39,gray,0,0,0,85)
      for(const H of [7.12,9.79])put(drum,m.edge,px,y+H,pz,2.61,.374,2.61,pale,0,0,0,85)
      put(cap,m.edge,px,y+14.65,pz,3.07,9.83,3.07,ebony,0,0,0,85)
      put(kit.spire,m.bronze,px,y+19.34,pz,1,1.47,1,brass,0,0,0,85)
      for(let j=0;j<10;j++){
        const a=(j+.5)*tau/10
        put(plane,m.glow,px+2.29*sin(a),y+8.45,pz+2.29*cos(a),.411,1.55,1,new T.Color(1.72,.681,.198),a,0,0,83)
      }
    }
  }
  if(!region)bellTower()
  function bellTower(){
  // The open stair tower looks across the west wall at three different heights.
  for(const {x0:a,x1:b,z0:c,z1:d,h,flight:up} of decks){
    const x=(a+b)/2,z=(c+d)/2
    if(up)flight({x:b,z,base:h,h:h+rise,dx:1,dz:0,length:b-a,count:28,angle:PI/2,width:d-c,large:true})
    else slab(x,h,z,b-a,d-c)
  }
  for(let i=0;i<4;i++){
    const y=rise*i
    rail(1.9,13.28,y,9.06,13.28)
    rail(1.9,17.12,y,9.06,17.12)
    if(i===3)rail(1.9,19.28,y,1.9,23.56)
    for(const [a,b] of [[-3.8,1.9],[9.06,13.6]]){
      if(i||a>0)rail(a,11.4,y,b,11.4)
      else rail(a,11.4,y,-1.9,11.4)
      if(a>0)rail(a,23.56,y,b,23.56)
      else for(const s of [-1,1])rail(-.95+s*2.85,23.56,y,-.95+s*1.88,23.56)
      for(const z of [11.4,23.56]){
        pillar(a,y,z,.954,.66)
        pillar(b,y,z,.954,.66)
        opening((a+b)/2,y,z,0,(b-a)/7.36,.476)
      }
      if(a>0)rail(a,17.12,y,a,19.28)
      if(b<4)rail(b,17.12,y,b,19.28)
    }
    rail(-3.8,11.4,y,-3.8,i?13.28:23.56)
    if(i)rail(-3.8,17.12,y,-3.8,23.56)
    rail(13.6,11.4,y,13.6,23.56)
    for(const x of [-3.8,13.6]){
      const left=x<0
      const z=left?20.73:15.21
      pillar(x,y,17.52,.952,.73)
      put(glass,i===3?m.ruby:m.glass,x,y+.54,z,4.89,3.77,1,pale,PI/2)
      for(const k of [-1,0,1])gold(cube,x,y+1.85,z+k*1.23,.065,3.2,.079)
      const sign=left?1:-1
      candles(x+.43*sign,y+.092,17.77,8,.41,true)
      for(let j=0;j<=i;j++)gold(kit.star,x+.16*sign,y+2.25,z+.527*(j-i*.5),.224,.37,.535,PI/2,0xffd38b)
    }
    for(const x of [-.14,10.96]){
      put(disc,m.seal,x,y+.009,15.2,1.69,1.69,1,0xe8cf99,0,-PI/2)
      put(ring,m.bronze,x,y+.025,15.2,1.63,1.63,.678,brass,0,PI/2,0,31)
    }
    for(const x of [1.9,9.06]){
      pillar(x,y,18.21,.953,.574)
      candles(x,y+.144,17.05,5,.31,true)
    }
  }
  for(const [i,end] of [[1,-11.4],[2,-26.6],[3,-36.08]]){
    const h=i*rise
    for(const z of [13.28,17.12]){
      rail(-3.8,z,h,end,z)
      for(let x=-7.6;x>end;x-=7.6){
        pillar(x,h,z,.955,.597)
        candles(x+.52,h,z+(z<15?.31:-.31),4,.207)
        if(i===3)gold(kit.spire,x,h+4.333,z,.604,.674,.604)
      }
    }
    for(let x=-7.6;x>end;x-=7.6)opening(x,h,15.2,PI/2,.515,.466)
  }
  const roof=rise*3
  for(const [x,z,X,Z] of [[-36.08,17.12,-36.08,30.52],[-39.92,13.28,-39.92,26.68],[-39.92,13.28,-36.08,13.28],
    [-36.08,30.52,-55.12,30.52],[-39.92,26.68,-51.28,26.68],[-55.12,19,-55.12,30.52],[-51.28,19,-51.28,26.68]])rail(x,z,roof,X,Z)
  for(const x of [-55.12,-36.08,-39.92])for(const z of [21.87,30.52]){
    box(x,2.12,z,.91,22.64,.91,m.stone,gray,0,78)
    pillar(x,roof,z,1,.74)
    gold(kit.spire,x,roof+4.56,z,.691,1,.691)
    candles(x+.44,roof,z-.34,6)
  }
  for(const x of [-3.8,1.9,9.06,13.6])for(const z of [11.4,23.56]){
    box(x,-5.18,z,.887,10.33,.887,m.stone,gray,0,74)
    gold(kit.spire,x,roof+4.29,z,.849,1.245,.849,0,brass,79)
  }
  // Carry the bridges down into the fog with stone piers and open bays.
  for(const [x0,x1,z,y,n] of [[-11.4,-3.8,15.2,rise,1],[-26.6,-19,15.2,rise*2,1],[-39.92,-34.2,15.2,roof,1],[-55.12,-36.08,28.6,roof,2],[1.9,9.06,21.42,0,1]]){
    const step=(x1-x0)/n
    for(const s of [-1,1]){
      const Z=z+1.64*s
      box((x0+x1)/2,y-.511,Z,x1-x0,.37,.729,m.edge,gray,0,78)
      for(let j=0;j<=n;j++){
        const px=x0+j*step
        box(px,y*.5-10.5,Z,1.33,y+20.82,1.49,m.stone,gray,0,78)
        for(const lift of [1.09,6.43,12.07])box(px,y-lift,Z,1.63,.284,1.76,m.edge,pale,0,72)
        if(j<n)put(arch,m.stone,px+step*.5,y-5.37,Z,step/7.47,1.07,1.084,pale,0,0,0,79)
      }
    }
  }
  // Hanging astrolabe and the crown over the open central shaft.
  for(const x of [1.9,9.06])opening(x,roof,18.21,PI/2,1.68,.87)
  put(ceiling,m.stone,5.48,roof+6.37,18.21,6.38,5.23,6.38,pale,0,0,0,82)
  const bell=new T.LatheGeometry([[0,1.45],[.63,1.31],[.79,1.11],[.876,.13],[1.15,-.96],[1.48,-1.328],[1.452,-1.43],[1.24,-1.37],[1,-1],[.67,.1],[.52,1.04],[0,1.05]].map(p=>new T.Vector2(...p)),32)
  put(bell,m.bronze,5.48,roof+6.83,18.21,1.39,1.39,1.39,brass,0,0,0,53)
  put(kit.jewel,m.bronze,5.48,roof+5.14,18.21,.43,.67,.43,brass)
  put(cap,m.edge,5.48,roof+13.036,18.21,3.11,6.07,3.11,ebony,0,0,0,86)
  put(kit.spire,m.bronze,5.48,roof+15.82,18.21,1.31,1.91,1.31,brass,0,0,0,86)
  for(const r of [2.16,2.49,2.71])put(ring,m.bronze,5.48,roof+3.46,18.21,r,r,1.53,brass,.364*r,.46*r,0,64)
  emblem(5.48,roof+3.46,18.21,PI/2,1.98)
  for(let j=0;j<3;j++)emblem(5.48,2.29+j*rise,18.21,PI/2,1.029)
  for(const side of [-1,1])standard(5.48+side*2.84,roof+1.14,18.2,0,1.16,7.514)
  }
  // The lift stays outside the walkable balconies. A recessed apron leads to the cage.
  const {x:cx,z:cz,stops}=layout.lift
  const crown=stops.at(-1).h+5.38,piers=new Map()
  for(const stop of stops){
    const {h:y,exit:x}=stop
    if(region){
      const l=min(cx,x),r=max(cx,x)
      slab(x,y,12.36,3.88,1.92)
      for(const d of [1.06,1.16])put(ring,m.glow,x,y+.018,12.77,d,d,.49,beacon,0,-PI/2)
      put(kit.star,m.bronze,x,y+.022,12.77,.731,.792,.119,brass,0,-PI/2)
      slab((l+r)/2,y,15.26,r-l+3.88,3.88)
      slab(cx,y,20.38,5.88,6.36)
      const barrier=(a,b,c,d)=>{if(abs(a-c)+abs(b-d)>.01)rail(a,b,y,c,d)}
      for(const sign of [-1,1]){
        rail(x+1.94*sign,11.4,y,x+1.94*sign,13.32)
        rail(cx+2.94*sign,17.2,y,cx+2.94*sign,23.56)
        rail(cx+2.94*sign,23.56,y,cx+1.87*sign,23.56)
        pillar(cx+2.94*sign,y,17.2,.98,.68)
        candles(cx+sign*2.39,y,18.61,4,.28,true)
        if(stop.level===stops.length)put(kit.spire,m.bronze,cx+2.94*sign,y+4.32,17.2,1,2,1,brass)
      }
      barrier(l-1.94,13.32,x-1.94,13.32)
      barrier(x+1.94,13.32,r+1.94,13.32)
      barrier(l-1.94,17.2,cx-(x>=cx?1.94:2.94),17.2)
      barrier(cx+(x<=cx?1.94:2.94),17.2,r+1.94,17.2)
      for(const a of new Set([l-1.94,r+1.94]))rail(a,13.32,y,a,17.2)
      for(let p=l+3.8;p<r-3;p+=7.6){
        for(const z of [13.32,17.2]){
          piers.set(Math.round(p*10)+':'+z,{p,y,z})
          gold(kit.spire,p,y+1.01,z,.57,.74,.57)
        }
        candles(p,y+1.1,13.32,3,.145)
      }
    }
    put(disc,m.seal,cx,y+.014,21.25,1.53,1.53,1,accent,0,-PI/2)
    for(const r of [1.28,1.61])put(ring,m.glow,cx,y+.024,21.25,r,r,.26,beacon,0,-PI/2)
    for(const sign of [-1,1]){
      gold(cube,cx+sign*.25,y+.04,19.44,.66,.028,.103,sign*-.69)
      for(let i=0;i<2;i++)put(kit.jewel,m.glow,cx+sign*.19,y+.052,19.83+i*.37,.094,.184,.15,beacon,0,PI/2)
      for(const z of [cz-1.97,cz+1.97]){
        pillar(cx+2.11*sign,y,z,.99,.62)
        gold(cube,cx+sign*1.94,y+2.18,z,.094,rise,.115)
        put(cube,m.glow,cx+sign*1.82,y+2.18,z,.041,rise,.04,beacon)
      }
    }
    opening(cx,y,cz-1.98,0,.577,.46)
    for(let j=0;j<stop.level;j++)put(kit.star,m.glow,cx+(j-.5*(stop.level-1))*.291,y+3.35,cz-1.675,.121,.19,.142,beacon)
  }
  for(const {p,y,z} of piers.values())put(drum,m.stone,p,(y-22.43)/2,z,.52,y+21.57,.52,gray,0,0,0,89)
  for(const s of [-1,1])for(const v of [-1,1]){
    const x=cx+s*2.11,z=cz+v*1.97
    box(x,-9,z,.77,18,.77,m.stone,gray,0,82)
    put(kit.spire,m.edge,x,crown-.77,z,.95,2.1,.95,brass,0,0,0,91)
    for(let j=0;j<Math.ceil((crown+1)/.35);j++)
      put(kit.chain,m.bronze,cx+s*1.57,crown-j*.35,cz+v*1.56,1.81,1.81,1.81,brass,j%2*PI/2)
  }
  put(drum,m.edge,cx,crown-.66,cz,3.49,.43,3.49,pale,0,0,0,91)
  put(cap,m.stone,cx,crown+3.73,cz,3.37,8.78,3.37,ebony,0,0,0,108)
  put(kit.spire,m.bronze,cx,crown+7.78,cz,1.12,2.78,1.12,brass,0,0,0,111)
  for(const h of [crown,crown+1.48])put(ring,m.glow,cx,h,cz,3.58,3.58,.65,beacon,0,PI/2,0,102)
  // Distant, fully modeled aqueducts, spires and buttresses hold parallax against the sky.
  if(!avenue)for(const side of [-1,1]){
    const x=!region?(side>0?27:-101):side>0?32:(layout.bounds.v-49)*span
    for(let j=-2;j<(region?Math.ceil(layout.bounds.w*2/3)+2:19);j++){
      const z=14-j*11.4, y=-.73+1.03*sin(j*.47)+5.8*(side<0)
      put(arch,m.stone,x,y-6.82,z,1.53,1.56,2,gray,PI/2,0,0,97)
      box(x,y-12,z+5.7,2.25,24,1.94,m.stone,gray,0,97)
      box(x,y+.26,z,1.91,.83,11.41,m.stone,gray,0,97)
      put(kit.spire,m.edge,x,y+.67,z+5.7,1,1.1,1,blue,0,0,0,90)
      if(j%4!==0)continue
      const lift=y+5+rand()*6
      for(const off of [-2.66,0,2.66]){
        const w=off===0?3.18:1.24,top=lift+(off===0?1.34:rand()*3)
        put(drum,m.stone,x,top-17,z+off,w,34,w,gray,0,0,0,94)
        put(cap,m.edge,x,top+w*1.72,z+off,w*1.19,w*3.76,w,ebony,0,0,0,94)
        for(let k=0;k<5;k++){
          const a=k*PI/4
          put(plane,m.glow,x-w*side*cos(a),top-2.1,z+off+w*sin(a),.23,1.69,1,new T.Color(2.4,1.17,.53),-side*PI/2+a,0,0,91)
        }
      }
    }
  }
  // The two battle rooms share the gallery's stonework, reflection pass and draw batches.
  const stages=[172,268]
  for(const [lord,x] of stages.entries()){
    put(plane,m.floor,x,-.006,0,23,17,1,0x9894b0,0,-PI/2)
    put(new T.CircleGeometry(1,128),m.seal,x,0,0,3.39,3.39,1,0xffffff,0,-PI/2)
    for(const r of [3.43,3.54,3.84])put(ring,m.bronze,x,-.052,0,r,r,.9,brass,0,-PI/2)
    for(let i=0;i<48;i++){
      const t=i*tau/48
      gold(kit.star,x+3.681*sin(t),.012,3.681*cos(t),.059,.039,.074,t)
    }
    const depth=lord?-7.1:-5.68
    for(let j=-2;j<=2;j++){
      const px=x+j*4.55
      opening(px,0,depth,0,.6,.46)
      if(art&&abs(j)===1){
        art.mural(px,.01,depth-.38,0,.61,j)
      }else if(j!==0){
        put(glass,lord?m.ruby:m.glass,px,.51,depth-.16,3.93,3.85,1,0xa4c1d5)
        for(const a of [-1,0,1])gold(cube,px+a*.89,2.01,depth,.061,3.31,.07)
        box(px,.24,depth,4.5,.52,.48)
        beamSites.push([px,-1,depth,0,-1])
      }
      for(const side of [-1,1]){
        const u=px+side*2.275
        if(side===1||j===-2){
          pillar(u,0,depth,.46,.62)
          standard(u,2.64,depth+.53,0,.925,2.98)
          shrine(u,0,depth+1,.71)
          if(j!==-1&&j!==0)vine(u,4,depth+.63,0,2.61)
        }
      }
    }
    if(lord){
      for(let i=0;i<4;i++)stone(x,.06+i*.122,depth+2-i*.48,7.1-i*.62,.152,2.88)
      // Keep the full blood moon in the arch. The raised reliquary sits below its horizon.
      shrine(x,.49,depth+.48,0,.574)
      for(const side of [-1,1]){
        const px=x+side*1.69
        put(kit.reredos,m.bronze,px,.49,depth+.32,.34,.48,.48,brass)
        standard(px,3.49,depth+.76,0,.55,3.87)
        for(let j=0;j<4;j++){
          const z=depth-.2-.98*j
          put(kit.spire,m.stone,px+side*.27*j,.57,z,.26+rand()*.24,.47+.16*j,.46,pale)
        }
      }
      for(const side of [-1,1])for(let i=0;i<4;i++)candles(x+side*(2.96-.3*i),.14+i*.12,depth+3.15-.48*i,6,.21)
    }else{
      stone(x,.052,depth,4.66,.108,.52)
      for(let j=-8;j<=8;j++)gold(kit.rail,x+j*.247,.11,depth,.53,.58,.53)
      stone(x,.711,depth,4.5,.087,.38)
    }
    for(const s of [-1,1]){
      for(let k=-1;k<2;k++){
        const px=x+s*4.55,z=k*3.86
        pillar(px,0,z,.8,.81)
        opening(px,0,z-1.93,PI/2,.51,.8)
        standard(px-s*.52,3.18,z,-s*PI/2,1.42,3.3)
        candles(px-s*.84,.008,z,12,.52,true)
        roses(px-s*1.22,.01,z,1.48,36)
      }
      for(let j=0;j<4;j++){
        const a=.36+.316*j,px=x+s*3.93*sin(a),z=-3.94*cos(a)
        const h=j===0?.11:j===2?.37:.206
        put(drum,m.edge,px,h/2,z,.381,h,.381)
        gold(drum,px,h,z,.388,.027,.388)
        candles(px,h+.013,z,7,.291,true)
        roses(px,.008,z,.71,13)
      }
      roses(x+2.18*s,.004,1.23,1.32,23)
      candles(x+3.44*s,0,1.66,8,.24)
    }
    roses(x,.005,-1.23,3.46,110)
  }
  layout.index()
  // Reject whole bays first. Fill only the visible prefix of each shared instance buffer.
  const batches=Array.from(items.values()),sectors=Array.from(cells.values())
  for(const group of batches){
    const {g,mat,total}=group
    const obj=group.obj=new T.InstancedMesh(g,mat,total)
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
    obj.setColorAt(0,new T.Color())
    obj.instanceColor.setUsage(T.DynamicDrawUsage)
    obj.count=0
    obj.frustumCulled=false
    if([m.stone,m.edge,m.trim,m.plain,m.cloth].includes(mat))obj.layers.enable(1)
    if(mat!==m.floor&&mat!==m.seal)obj.layers.enable(2)
    scene.add(obj)
  }
  const last=V(999,999,999),lastDirection=V(),direction=V()
  let lens=0,lastPlane=0
  if(avenue)for(const cell of sectors)cell.ball=cell.bounds.getBoundingSphere(new T.Sphere())
  // A section fully inside the chapel masonry, including its underground
  // footing. Only drop a batch if both projections fit behind that section.
  function behindChapel({min:lo,max:hi},eye,plane){
    if(hi.z>=-352||eye.z<=-350)return false
    const near=(eye.z+352)/(eye.z-hi.z),far=(eye.z+352)/(eye.z-lo.z)
    const bottom=U.wet.value?min(eye.y,2*plane-eye.y):eye.y
    const top=U.wet.value?max(eye.y,2*plane-eye.y):eye.y
    return Math.abs(eye.x)*(1-far)+max(abs(lo.x),abs(hi.x))*near<47&&
      bottom+(lo.y-bottom)*(lo.y<bottom?near:far)>-19&&
      top+(hi.y-top)*(hi.y>top?near:far)<94
  }
  function visible(plane){
    if(frustum.intersectsSphere(sphere))return true
    sphere.center.y=2*plane-sphere.center.y
    return U.wet.value&&frustum.intersectsSphere(sphere)
  }
  function update(pos,dt=0,camera,plane=0){
    if(animateAvenue)animateAvenue(dt)
    const view=avenue&&camera
    if(view){
      camera.getWorldDirection(direction)
      const field=camera.fov*camera.aspect
      if(last.distanceToSquared(pos)<.845&&lastDirection.distanceToSquared(direction)<.00081&&
        Math.abs(lens-field)<.44&&abs(lastPlane-plane)<.8)return
      lastDirection.copy(direction);lens=field;lastPlane=plane
      frustum.setFromProjectionMatrix(viewMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    }else{
      lens=0
      if(last.distanceToSquared(pos)<.845)return
    }
    last.copy(pos)
    for(const {obj} of batches)obj.count=0
    for(const cell of sectors){
      if(avenue&&(cell.x>140&&cell.z> -39)!==(pos.x>140&&pos.z> -39))continue
      if((cell.x-pos.x)**2+(cell.z-pos.z)**2>cell.r2)continue
      // Small movements reuse this prefix. Keep a padded frustum, nearby
      // shadow casters and the reflected view below the current floor.
      if(view){
        sphere.copy(cell.ball)
        const d=sphere.center.distanceTo(pos)
        if(d>sphere.radius+41){
          if(behindChapel(cell.bounds,pos,plane))continue
          sphere.radius+=3+d*.044
          if(!visible(plane))continue
        }
      }
      for(const part of cell.parts){
        const d2=(part.x-pos.x)**2+(part.z-pos.z)**2+.82*(part.y-pos.y)**2
        if(d2>part.range2)continue
        if(view&&d2>(part.radius+38)**2){
          sphere.center.set(part.x,part.y,part.z)
          sphere.radius=part.radius+3+sqrt(d2)*.05
          if(!visible(plane))continue
        }
        const {obj}=part.far&&d2>part.lod2?part.far:part.full
        obj.setMatrixAt(obj.count,part.matrix)
        obj.setColorAt(obj.count++,part.tint)
      }
    }
    for(const {obj} of batches){
      obj.visible=obj.count>0
      if(!obj.visible)continue
      for(const a of [obj.instanceMatrix,obj.instanceColor]){
        a.clearUpdateRanges()
        a.addUpdateRange(0,obj.count*a.itemSize)
        a.needsUpdate=true
      }
    }
    const nearest=lanterns.filter(p=>p.distanceToSquared(pos)<31**2).sort((a,b)=>a.distanceToSquared(pos)-b.distanceToSquared(pos))
    U.lamps.value.forEach((v,i)=>nearest[i]?v.copy(nearest[i]):v.set(0,-80,0))
  }
  return {update,flames,beamSites,stages}
}
