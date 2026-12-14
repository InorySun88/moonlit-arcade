import * as T from './vendor/three.js'
import {span,half} from './area.js'
import {V,cos,sin,PI,abs,min,max,sqrt,tau,grid,join,random,tube} from './geometry.js'
export const worldMaps=['sigil','hide','brocade','fox','wing','slate','wall','night','glass','banner','carving','velvet','painting0','painting1','painting2','painting3']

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
  const rand=random(747),{surfaces:m,U}=lights, items=new Map(),lanterns=[],flames=[],beamSites=[]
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
  function put(g,mat,x,y,z,w=1,h=w,d=w,color=pale,rot=0,rx=0,rz=0,range=39){
    const id=g.id+'/'+mat.id
    if(!items.has(id))items.set(id,{g,mat,parts:[]})
    const batch=items.get(id)
    quat.setFromEuler(yaw.set(rx,rot,rz))
    const matrix=new T.Matrix4().compose(V(x,y,z),quat,V(w,h,d))
    const tint=color?.isColor?color:new T.Color(color)
    batch.parts.push({x,z,matrix,tint,range})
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
  const wind=random(409)
  for(const {id,x,z,h,u,v} of layout.tiles.values()){
    box(x,h-.284,z,span,.55,span,m.stone,gray,0,48)
    put(plane,m.floor,x,h,z,span,span,1,0xbecee1,0,-PI/2,0,44)
    const indoor=[2,4,5,11,12,13,15,16,17,19,23,24,25,27,28,29,33,34,35,36,39,43,44,45,46,50,51,82].includes(id)
    if(!indoor)for(let j=0;j<(id===0?6:3);j++){
      const w=.052+.042*wind()
      put(petal,m.falling,x+5.3*(wind()-.5),h,z+5.3*(wind()-.5),w,w,w*1.4,
        wind()<.4?0x87132c:0xb82438,wind()*tau,wind()*.7,wind()*.52,24)
    }
    if(indoor){
      if(id!==39)put(vault,m.stone,x,h+7.01,z,1,1,1,gray)
      if(((u+v)%4===0||id===15)&&![39,43,44,45,46].includes(id))chandelier(x,h+4.4,z,.88)
      if([11,15,25,33,43,34].includes(id)){
        put(plane,m.carpet,x,h+.012,z,3.92,span,1,0xffffff,0,-PI/2,0,35)
      }
    }
    if(id===3||id===7||id===15||id===31){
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
  for(const {x,z,base:y,h,angle:r,cell,other} of layout.arches){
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
    if(first||[11,26,43,44,45,46,47].includes(other.id))emblem(x,y+5.39,z,r,.92)
  }
  for(const {x,z,base,h,dx,dz,length,count,angle:r} of layout.steps){
    const tread=length/count
    for(let i=0;i<count;i++){
      const inset=length-(i+.5)*tread
      stone(x-inset*dx,base+.16*i+.071,z-inset*dz,5.88,.176,tread+.018,pale,r,43)
      gold(cube,x-(inset+tread*.5)*dx,base+.16*i+.127,z-(inset+tread*.5)*dz,5.91,.019,.018,r,0xb49869,21)
    }
    for(let s of [-1,1])for(let i=0;i<count;i+=2){
      const k=length-(i+.5)*tread
      candle(x-k*dx+s*dz*2.41,base+(i+1)*.16,z-k*dz+s*dx*2.41,.92)
    }
  }
  let n=0
  for(const {x,z,base,h,angle:r,open,cell,other,nx,nz} of layout.walls){
    const first=cell.id===0, id=cell.id
    n++
    if(!other){
      box(x,base-6.58,z,7.61,13.18,.89,m.stone,gray,r,63)
      for(let i=-1;i<=1;i++)box(x+i*cos(r)*3.22,base-6.3,z-i*sin(r)*3.22,.75,12.66,1.45,m.edge,pale,r,55)
    }
    if(open){
      stone(x,base+.091,z,span,.197,.62,gray,r,42)
      stone(x,base+1.045,z,span,.161,.47,gray,r,41)
      for(let i=-7;i<=7;i++)put(kit.rail,m.stone,x+cos(r)*.445*i,base+.166,z-sin(r)*.445*i,1,1,1,gray,r,0,0,23)
      if(![31,38,40,54,55,56,57].includes(id)){
        opening(x,base,z,r)
        if(n%3===0&&!first)standard(x,base+5.22,z,r,1.74,5.07)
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
    box(x,base+4.46,z,span,9.06,.68,m.stone,gray,r,51)
    for(const lift of [.33,.77,4.35,7.87,8.79]){
      stone(x,base+lift,z,span,lift===.33?.5:.18,1.026,gray,r,38)
    }
    for(const sign of other?[1,-1]:[1]){
      const rotation=r+(sign===1?0:PI)
      const px=x-nx*sign*.438,pz=z-nz*sign*.438
      const level=sign===1?cell.h:other.h
      const stained=variation===0||variation===2||id===11||id===43||first
      const side=sign>0?id:other.id
      if(side===29){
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
  // Distant, fully modeled aqueducts, spires and buttresses hold parallax against the sky.
  for(const side of [-1,1]){
    const x=side>0?27:-101
    for(let j=-2;j<19;j++){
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
      if(j!==0){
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
  // All copies share geometry. Only upload transforms for the surrounding bays.
  const batches=[]
  for(const {g,mat,parts} of items.values()){
    const obj=new T.InstancedMesh(g,mat,parts.length)
    obj.count=0
    obj.frustumCulled=false
    if([m.stone,m.edge,m.trim,m.plain,m.cloth].includes(mat))obj.layers.enable(1)
    if(mat!==m.floor&&mat!==m.seal)obj.layers.enable(2)
    scene.add(obj)
    batches.push({parts,obj})
  }
  const last=V(999,999,999)
  let nearest=[]
  function update(pos){
    if(last.distanceToSquared(pos)<1.05)return
    last.copy(pos)
    for(const {obj,parts} of batches){
      let idx=0
      for(const {x,z,matrix,tint,range} of parts){
        if((x-pos.x)**2+(z-pos.z)**2>range*range)continue
        obj.setMatrixAt(idx,matrix)
        obj.setColorAt(idx++,tint)
      }
      obj.visible=idx>0
      obj.count=idx
      if(idx){
        obj.instanceMatrix.needsUpdate=true
        obj.instanceColor.needsUpdate=true
      }
    }
    nearest=lanterns.slice().sort((a,b)=>a.distanceToSquared(pos)-b.distanceToSquared(pos)).slice(0,10)
    U.lamps.value.forEach((v,i)=>v.copy(nearest[i]))
  }
  return {update,flames,beamSites,stages}
}
