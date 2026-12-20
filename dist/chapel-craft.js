import * as T from './vendor/three.js'
import {V,PI,cos,sin,grid,rings,tube,ellipsoid,join} from './geometry.js'
import {front} from './outer-gate.js'

const gold=0xffce72,brass=0xc78940,bronze=0x855126,oak=0x784332,black=0x261c25
const white=0xffffff,ivory=0xffefd4,pearl=0xb8c1d7,stone=0x535973
const sides=[-1,1],q=PI/2,hot=new T.Color(4.5,2.5,.54)

// Keep the castle light, fog and cutaway uniforms live. Only the chapel requests these maps.
function surface({vertexShader,fragmentShader,uniforms,side},name,defines){
  const fallback=new T.DataTexture(new Uint8Array([93,67,53,255]),1,1)
  fallback.needsUpdate=true
  fallback.colorSpace=T.SRGBColorSpace
  const pattern={value:fallback}
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,side,defines:{TEXTURED:1,...defines},uniforms:{...uniforms,pattern}})
  mat.name=name
  if(typeof document!=='undefined'){
    const map=new T.TextureLoader().load(new URL('./art/chapel-'+name+'.jpg',import.meta.url).href,()=>{
      if(pattern.value!==fallback)return
      pattern.value=map
      fallback.dispose()
    })
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    mat.addEventListener('dispose',()=>{
      map.dispose()
      if(pattern.value===fallback)fallback.dispose()
      pattern.value=null
    })
  }
  return mat
}

function patch(geom,x0,y0,x1,y1){
  const uv=geom.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,x0+uv.getX(i)*(x1-x0),1-y1+uv.getY(i)*(y1-y0))
  return geom
}

export function chapelCraft({layout,put,kit:k,m,cube,plane,drum,cap,lanterns,candles,flames}){
  const metal=m.bronze
  // Thin drum details are normally culled at 19 m. Full-height flagpoles
  // and the rods carrying pendant lights must stay with their load.
  const pole=new T.CylinderGeometry(1,1,1,7)
  const inlay=surface(m.plain,'masters',{ORNAMENT:1,PICTURE:1})
  const damask=surface(m.plain,'standards',{PICTURE:1})
  const glass=surface(m.plain,'glass',{PICTURE:1})
  const relief=surface(m.plain,'bronze',{ORNAMENT:1,BRASS:1,PICTURE:1})
  const robes=rings([[0,.86,.58],[.18,.83,.51],[1.23,.53,.42],[2.22,.452,.334],
    [2.8,.6,.36],[3.09,.71,.33],[3.24,.26,.231],[3.63,.22,.217]],32,10,(a,y,w,d,z,x,v)=>{
      const pleat=1+(1-.57*v)*(.073*cos(9*a-v*1.9)+.053*cos(14*a+v))
      return [w*sin(a)*pleat,y,d*cos(a)*pleat]
    })
  const face=join([
    ellipsoid(0,3.668,.213,.31,.392,.264,12),
    ellipsoid(0,3.596,.46,.039,.08,.071,7),ellipsoid(0,3.432,.37,.091,.025,.043,7),
    ...sides.flatMap(s=>[
      ellipsoid(.123*s,3.682,.454,.084,.031,.022,6),
      ellipsoid(.195*s,3.537,.406,.066,.039,.021,6)
    ])
  ])
  const veil=join([
    ellipsoid(0,3.727,-.048,.461,.546,.437,10),
    ...sides.map(s=>tube([[0,4.097,.235],[s*.265,4,.278],[s*.383,3.725,.213],
      [s*.389,3.29,.028],[s*.542,3.036,.19]],.132,7,8))
  ])
  const sleeves=join(sides.flatMap(s=>[
    tube([[s*.46,2.947,.031],[s*.818,2.38,.202],[s*.796,2.081,.462],[s*.36,2.42,.867]],.221,8,8),
    ellipsoid(.253*s,2.497,.894,.136,.186,.14,7)
  ]))
  const hoop=new T.RingGeometry(.937,1,32),wire=new T.TorusGeometry(1,.044,4,20)
  const ball=new T.SphereGeometry(1,10,6)
  const drop=new T.OctahedronGeometry()
  const row=[0,.25,.494,.729,1]
  function tile(g,i){
    const x=i%4*.25,y=Math.floor(i/4)
    return patch(g,x+.006,row[y]+.006,x+.244,row[y+1]-.006)
  }
  const squares=Array.from({length:16},(_,i)=>tile(plane.clone(),i))
  const discs=[12,13,14,15].map(i=>tile(new T.CircleGeometry(1,48),i))
  // Mirror a segment into the opposite bank. The 1.2 m gap is the
  // running channel, so the two halves share the same UV origin.
  const banks=[12,13,14,15].map(i=>tile(grid(18,1,(u,v)=>{
    const a=(1-u)*Math.acos(.2),x=cos(a),y=sin(a)*(2*v-1)
    return [x,y,0,.5+x/2,.5+y/2]
  }),i))
  const timber=tile(cube.clone(),0),velvet=tile(cube.clone(),3)
  const casting=tile(new T.LatheGeometry([
    [.036,1.968],[.261,1.967],[.346,1.874],[.485,1.788],[.531,1.706],
    [.57,.985],[.651,.57],[.772,.28],[.934,.128],[1,.092],[1,.023],
    [.948,0],[.889,.016],[.743,.203],[.619,.502],[.514,.981],[.459,1.658],[.041,1.781]
  ].reverse().map(p=>new T.Vector2(...p)),32),1)
  const curtain=tile(grid(22,6,(u,v)=>[(u-.5)*1.791,v*3.428+.123*(1-v)*Math.abs(sin(u*4)),.099*cos(8*PI*u)+.04*cos(v*3)]),3)
  const pennons=Array.from({length:6},(_,i)=>patch(grid(12,5,(u,v)=>[
    u-.5,v+.113*(1-Math.abs(2*u-1))*(1-v),.041*sin(6*PI*u)+.032*cos(v*5.3)
  ]),i/6+.004,.008,(i+1)/6-.004,.994))
  const lancets=Array.from({length:4},(_,i)=>patch(grid(12,1,(u,v)=>{
    const y=v*(.665+.335*Math.sqrt(1-Math.abs(u*2-1)))
    return [u-.5,y,0,u,y]
  }),i/4+.004,.009,(i+1)/4-.004,.991))

  // The front of a fitting faces local +Z. The collision box, candlelight and mesh
  // must rotate around the same foot, including the return faces of side altars.
  function at(x,h,z,yaw=0){
    const emit=front(put,x,h,z,yaw),a=cos(yaw),b=sin(yaw)
    const p=(g,mat,u,v,d,w,y,t,c,r,rx,rz,far)=>{
      const size=Math.max(w,y,t)
      if(g===drop&&mat===m.glow)flames.push([x+a*u+b*d,h+v,z+a*d-b*u,Math.min(2.8,y*16)])
      const support=g===drum&&w<.16&&y>1.19
      emit(support?pole:g,mat,u,v,d,w,y,t,c,r,rx,rz,far??(support?58:mat===m.glow?39:size<.34?19:size<1?29:46))
    }
    p.block=(u,d,w,depth,height)=>Object.assign(layout.block(x+a*u+b*d,z+a*d-b*u,w/2,depth/2,height),{layer:h,angle:yaw})
    p.light=(u,v,d)=>lanterns.push(v==null?V(x,h+u,z):V(x+a*u+b*d,h+v,z+a*d-b*u))
    p.candles=(u,v,d,n,r)=>candles(x+a*u+b*d,h+v,z+a*d-b*u,n,r)
    p.offset=(u,v,d,r=0)=>at(x+a*u+b*d,h+v,z+a*d-b*u,yaw+r)
    return p
  }

  function panel(p,i,x,y,z,w,h,c=white,r=0,rx=0,range=43){
    p(squares[i],inlay,x,y,z,w,h,1,c,r,rx,0,range)
  }
  function medallion(p,i,x,y,z,r,rx=0,tint=white){
    p(discs[i-12],inlay,x,y,z,r,r,1,tint,0,rx,0,54)
    p(hoop,metal,x,y+.008*sin(-rx),z+.008*cos(rx),r*1.02,r*1.02,1,brass,0,rx,0,46)
  }
  function pavement(p,tile,r,span=0){
    medallion(p,tile,0,.052,0,r,-q)
    for(let i=0;i<16;i++){
      const a=PI*i/8,len=i%4?.146:.435
      p(drop,metal,(r+len+.133)*sin(a),.049,(r+len+.133)*cos(a),.089,.026,len,gold,a)
    }
    if(!span)return
    for(const s of sides){
      for(const j of [0,.11]){
        p(cube,metal,s*(r+.701+j),.033,0,j?.023:.068,.009,span*2,brass)
        p(cube,metal,0,.033,s*(span+j),r*2+1.63,.01,j?.023:.061,brass)
      }
      for(const d of sides){
        const u=s*(r+.73),v=d*span
        p(k.star,metal,u,.047,v,.384,.381,.067,gold,0,-q)
        p(hoop,metal,u,.045,v,.439,.439,1,brass,0,-q)
      }
    }
  }
  function standard(p,x,y,z,height,i,width=height*.32){
    p(pennons[i],damask,x,y,z,width,height,width,white,0,0,0,67)
    p(drum,metal,x,y+height,z,.047,width+.56,.047,gold,0,0,q,57)
    for(const s of sides){
      const u=x+s*(width*.5+.27)
      p(drop,metal,u,y+height,z,.138,.138,.138,gold)
      p(drum,metal,u,y+height-.33,z,.018,.66,.018,brass)
      p(cap,metal,u,y+height-.71,z,.085,.27,.085,gold)
      p(cube,metal,x+s*width*.414,y+height,z-.19,.074,.084,.41,brass)
    }
  }
  function window(p,i,x,y,z,w,h){
    p(lancets[i],glass,x,y,z,w,h,1,0xa4c7ff,0,0,0,102)
    p(k.archivolt,m.edge,x,y,z+.065,w*.51,h,.18,pearl,0,0,0,72)
    p(k.giltRib,metal,x,y,z+.097,w*.512,h,.065,gold,0,0,0,51)
    p(cube,m.edge,x,y,z,w+.35,.23,.51,stone)
    for(const s of sides)p(cube,metal,x+w*.17*s,y+h*.461,z+.035,.043,h*.922,.077,bronze)
    for(const t of [.295,.6])p(cube,metal,x,y+h*t,z+.033,w,.044,.086,brass)
  }
  function candle(p,x,y,z,v){
    p(drum,metal,x,y+.05,z,.119,.1,.119,brass)
    p(drum,m.plain,x,y+.09+v/2,z,.063,v,.063,ivory)
    p(drop,m.glow,x,y+.19+v,z,.051,.116,.051,hot,0,0,0,27)
  }
  function candlestand(p,x,y,z,H=2.4){
    p(drum,metal,x,y+.088,z,.356,.176,.356,bronze)
    p(drum,metal,x,y+.19,z,.284,.078,.284,gold)
    p(drum,metal,x,y+H/2,z,.077,H,.077,brass)
    for(const v of [.28,H-.43,H])p(drum,metal,x,y+v,z,.171,.107,.171,gold)
    for(const s of sides){
      p(cube,metal,x+s*.202,y+H-.37,z,.55,.064,.072,brass,0,0,.43*s)
      candle(p,x+s*.44,y+H-.27,z,.4)
    }
    candle(p,x,y+H,z,.61)
    p.light(x,y+H+.36,z+.29)
  }
  function cabinet(p,x,z,w,h,d,n=3){
    p(timber,inlay,x,h*.5,z,w,h*.92,d,0xc2a5a0)
    p(timber,inlay,x,.125,z,w+.13,.25,d+.12,white)
    p(timber,inlay,x,h-.113,z,w+.18,.21,d+.19,white)
    p(cube,metal,x,h-.027,z,w+.2,.047,d+.21,gold)
    const front=z+d/2+.018
    for(let i=0;i<n;i++){
      const u=x+w*((i+.5)/n-.5)
      panel(p,8,u,h*.492,front,w/n-.047,h-.42)
      p(drop,metal,u,h*.64,front+.047,.059,.062,.068,gold)
    }
    for(const side of sides){
      const u=x+side*(w/2-.067)
      p(cube,m.plain,u,h/2,front,.132,h-.28,.146,black)
      p(cube,metal,u,h/2,front+.078,.022,h-.28,.015,brass)
    }
  }
  function folio(p,x,y,z,w,angle=.52){
    const c=cos(angle),s=sin(angle)
    const depth=w*.72
    const v=y+.081+s*depth/2
    p(timber,inlay,x,v,z,w+.17,.134,depth+.12,white,0,angle)
    if(angle>.12){
      p(cube,m.plain,x,y+s*depth*.43,z-c*depth*.4,w*.67,s*depth*.86,.132,oak)
      p(cube,metal,x,v-s*depth*.49+.101*c,z+c*depth*.49+.101*s,w+.09,.132,.081,brass,0,angle)
    }
    for(const side of sides){
      const u=x+side*w*.254
      p(cube,m.plain,u,v+.105*c,z+.105*s,w*.486,.096,depth,ivory,0,angle)
      panel(p,side<0?5:6,u,v+.157*c,z+.157*s,w*.486,depth*.974,white,0,angle-q,25)
    }
    p(cube,metal,x,v+.15*c,z+.15*s,.031,.032,depth+.065,gold,0,angle)
  }
  function scrollBin(p,x,y,z){
    p(drum,m.plain,x,y+.47,z,.348,.94,.348,oak)
    for(const v of [.11,.85])p(drum,metal,x,y+v,z,.358,.073,.358,brass)
    for(let i=-2;i<=2;i++){
      const u=x+i*.102,v=1.39-.169*sin(i*5)
      p(drum,m.plain,u,y+v/2+.155,z+.133*cos(i*3),.089,v,.089,ivory,0,0,-i*.117)
    }
  }
  function chart(p,i,x,y,z,w,h){
    p(timber,inlay,x,y+h/2,z,w+.16,h+.19,.122,white)
    panel(p,i,x,y+h/2,z+.069,w,h)
    for(const s of sides){
      p(drum,metal,x,y+h/2+s*h/2,z+.11,.047,w+.31,.047,gold,0,0,q)
      p(cube,m.plain,x+s*w*.456,y+h/2,z-.124,.096,h+.31,.19,oak)
    }
  }
  // A robed stone figure, with separate hands, veil, halo and quills.
  function angel(p,broken=false){
    p(k.plinth,m.edge,0,0,0,1.62,.38,1.19,stone)
    p(k.plinth,metal,0,.38,0,1.55,.104,1.14,brass)
    p(k.plinth,m.edge,0,.48,0,1.321,.856,.994,pearl)
    panel(p,11,0,.924,1,1.67,.731)
    p(k.plinth,metal,0,1.336,0,1.44,.113,1.088,brass)
    const a=p.offset(0,1.44,-.01)
    a(robes,m.plain,0,0,0,1,1,1,ivory)
    a(sleeves,m.plain,0,0,0,1,1,1,ivory)
    a(face,m.plain,0,0,0,1,1,1,0xd9b893)
    a(veil,m.plain,0,0,0,1,1,1,0x635267)
    a(drum,metal,0,3.976,.056,.416,.097,.428,gold)
    for(const s of sides){
      a(drop,m.plain,s*.117,3.661,.467,.078,.019,.022,black,0,0,.13*s)
      a(cube,metal,s*.167,1.19,.474,.091,2.018,.057,brass,-s*.212,-.114,s*.046)
      a(k.star,metal,s*.218,.358,.614,.164,.189,.09,gold)
    }
    a(wire,metal,0,3.779,-.243,.786,.786,1,gold)
    a(hoop,m.glow,0,3.779,-.215,.63,.63,1,0xffb04c)
    a(drum,metal,0,2.19,0,.499,.084,.385,brass)
    for(const s of sides){
      if(broken&&s<0)continue
      for(let i=0;i<4;i++){
        const r=-s*(.56-.098*i)
        a(s>0?k.pinion:k.leftPinion,m.plain,s*.41,1.83+.139*i,-.421-.118*i,1.012,1.6+i*.58,1.04,i%2?ivory:pearl,0,0,r,32)
      }
    }
    a(drop,metal,0,2.64,.862,.197,.332,.23,gold)
    a(drop,m.glow,0,2.68,1.02,.116,.228,.134,hot)
    a.light(0,2.066,2.019)
    return [2.3,1.27,7.36]
  }
  function lilies(p,x,y,z){
    p(k.urn,metal,x,y,z,1.11,1.15,1.11,brass)
    for(let i=-2;i<=2;i++){
      const a=i*.268,H=1.03+.16*cos(i*5),depth=.121*sin(i*2)
      p(cube,m.plain,x+.267*sin(a),y+.72,z+depth/2,.029,H-.31,.026,0x608063,0,0,-a)
      const u=x+.53*sin(a)
      p(cap,m.plain,u,y+H,z+depth,.126,.264,.126,ivory,0,PI,-a)
      p(drop,metal,u,y+H+.12,z+depth,.062,.077,.067,gold)
    }
  }
  function lectern(p){
    cabinet(p,0,0,3.68,1.18,1.55)
    p(velvet,inlay,0,.816,.817,1.622,.971,.073,white)
    panel(p,9,0,.841,.862,1.445,.808)
    folio(p,0,1.186,.091,1.94,.582)
    lilies(p,-1.419,1.185,-.191)
    for(let i=0;i<3;i++)candle(p,1.448+.198*cos(i*2),1.184,.065+.21*sin(i*2),.67-i*.146)
    p.light(.74,2.135,.98)
    return [1.94,.906,2.534]
  }
  function bourdon(p,r,open=false){
    const patina=open?0x86c6c9:0xffda9f
    p(casting,inlay,0,0,0,r,r,r,patina,0,0,0,82)
    for(const [y,w] of [[.07,.987],[.164,.923],[.427,.717],[1.544,.549],[1.717,.542],[1.87,.371]]){
      p(wire,metal,0,y*r,0,w*r,w*r,.57*r,open?brass:gold,0,q,0,57)
    }
    for(let j=0;j<12;j++){
      const a=j*PI/6
      p(k.sun,metal,.607*r*sin(a),.772*r,.607*r*cos(a),.146*r,.267*r,.326*r,gold,a,-.123,0,49)
      p(drop,metal,.538*r*sin(a),1.346*r,.538*r*cos(a),.072*r,.141*r,.066*r,brass,a)
    }
    if(!open){
      p(drum,metal,0,.707*r,0,.059*r,2.126*r,.059*r,bronze)
      p(ball,metal,0,-.331*r,0,.181*r,.228*r,.182*r,gold)
    }
  }
  function orrery(p,x,y,z,r){
    p(drum,metal,x,y+.08,z,r*.71,.16,r*.71,bronze)
    p(drum,metal,x,y+.32,z,r*.114,.57,r*.114,gold)
    const v=y+.41+r
    p(drum,metal,x,v,z,r*.031,r*2.37,r*.031,gold,0,0,-.344)
    p(ball,metal,x,v,z,r*.28,r*.28,r*.28,gold)
    for(let i=0;i<4;i++){
      const w=r*(1-.097*i)
      p(wire,metal,x,v,z,w,w,w,i%2?gold:brass,.36*i,.56*i,.31*i)
    }
    for(let j=0;j<8;j++){
      const a=j*PI/4
      p(drop,metal,x+r*sin(a),v+r*cos(a),z,.065,.065,.061,gold)
    }
  }

  return {at,panel,medallion,banks,bourdon,pavement,angel,lilies,lectern,standard,window,candle,candlestand,cabinet,folio,scrollBin,chart,orrery,
    inlay,relief,timber,velvet,curtain,wire,hoop,ball,drop,hot}
}
