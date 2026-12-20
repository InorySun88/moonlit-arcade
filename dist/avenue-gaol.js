import * as T from './vendor/three.js'
import {V,PI,sin,cos} from './geometry.js'
import {towerSite} from './avenue-plan.js'

// The iron ward uses the same closed Sculta castings as the tower. The
// outward (+Z) face of each assembly is rotated into its local street.
const sides=[-1,1],horizon=1510,roofline=578,street=158,detail=76,close=49
const basalt=0x4a4855,ash=0x736e76,stone=0xa59892,silver=0xd7c3aa,iron=0x302d3b
const lead=0x423743,oxblood=0x6c172e,crimson=0x9e2331,gold=0xedb55e,brass=0xab6635
const amber=new T.Color(1.58,.571,.191),red=new T.Color(2.41,.159,.056)
const flame=new T.Color(3.82,1.323,.223)

export const gaolHalls=[155,251,272]

export function gaol(parts){
  const {layout,kit,put,m,cube,drum,cap,disc,lanterns}=parts
  const metal=m.bronze
  function face(x,z,a=0,base=0){
    const c=cos(a),s=sin(a)
    return (g,mat,u,y,v,w,h,d,tint,range=street,r=0,rx=0,rz=0)=>
      put(g,mat,x+c*u+s*v,base+y,z-s*u+c*v,w,h,d,tint,a+r,rx,rz,range)
  }
  function extent(id){
    const {cells,height}=layout.zones.get(id)
    const X=cells.map(t=>t.x),Z=cells.map(t=>t.z)
    const l=Math.min(...X)-3.8,r=Math.max(...X)+3.8,n=Math.min(...Z)-3.8,s=Math.max(...Z)+3.8
    return {x:(l+r)/2,z:(s+n)/2,w:r-l,d:s-n,h:height,cells}
  }
  function block(p,u,y,v,w,h,d,tint,range=street,mat=m.edge){
    p(cube,mat,u,y,v,w,h,d,tint,range)
  }
  function pier(p,u,v,foot,top,r,tint=basalt,show=roofline){
    p(kit.plinth,m.stone,u,foot,v,r,top-foot,r,tint,show)
    p(kit.plinth,m.edge,u,top-.462*r,v,r*1.131,.536*r,r*1.131,stone,street)
    p(kit.plinth,m.edge,u,top-.733*r,v,r*1.027,.119*r,r*1.027,silver,detail)
  }
  function spike(p,u,y,v,r,h,tint=lead,show=roofline){
    p(cap,m.edge,u,y+h*.483,v,r,h*.966,r,tint,show,PI/8)
    p(cap,metal,u,y+h*.933,v,r*.146,h*.206,r*.146,gold,street,PI/8)
  }
  function pennant(p,u,y,v,w,h,tint=oxblood,show=street){
    p(kit.pennon,m.plain,u,y,v,w,h,1.76,tint,show)
    block(p,u,y+h,v,2.41*w,.238,.293,brass,show,metal)
    p(kit.crownMark,metal,u,y+h*.603,v+.103,w*.694,w*.692,.181,gold,show)
    p(kit.sun,metal,u,y+h*.443,v+.046,w*.33,h*.16,1.581,gold,show)
  }
  function lancet(p,u,y,v,w,h,light=amber,show=street){
    p(kit.slit,m.plain,u,y,v,w,h,.499,iron,show)
    p(kit.slit,m.glow,u,y+.064*h,v+.079,w*.48,h*.807,.153,light,show)
    p(kit.lancetHood,m.edge,u,y+.635*h,v+.242,w*1.084,.379*h,.636,stone,detail)
    block(p,u,y,v+.066,2.16*w,.281,.823,stone,detail)
    block(p,u,y+h*.437,v+.18,.113,h*.802,.108,iron,close,metal)
  }
  // Billets are thick plates with a fractured edge. Seat the tip into the
  // billet, with a central raised vein continuing along the entire blade.
  function blade(p,u,y,v,w,h,d,tint,show=street,r=0,tilt=0,whole=true,roll=0){
    const c=cos(tilt),s=sin(tilt)
    function place(g,mat,t,z,width,height,thick,color,range=show){
      const x=-t*sin(roll),b=t*cos(roll),f=b*s+z*c
      p(g,mat,u+x*cos(r)+sin(r)*f,y+b*c-z*s,v-x*sin(r)+cos(r)*f,width,height,thick,color,range,r,tilt,roll)
    }
    place(kit.brokenBlade,metal,0,d*.5,w,h,d,tint)
    if(whole)place(kit.bladeTip,metal,-h*.156,d*.494,w,h,d*.988,tint)
    place(kit.sun,metal,h*(whole?.414:.296),d*.506,.082*w,h*(whole?.414:.253),d*.67,gold,street)
    place(cube,metal,.026*h,0,w*.523,h*.049,d*1.091,brass)
    place(cube,metal,.063*h,0,w*.37,h*.019,d*1.041,gold,street)
  }
  function mask(p,u,y,v,r,signal=red){
    const reach=r<.5?close:street
    p(kit.helm,metal,u,y+1.358*r,v,r,r,r,lead,reach)
    p(kit.cheek,metal,u,y,v+.067*r,r,r,r,ash,reach)
    p(kit.visorLip,metal,u,y+1.391*r,v+.099*r,r,r,r,brass,reach)
    p(kit.visorSlit,m.glow,u,y+1.302*r,v+.293*r,r,r,r,signal,reach)
    p(kit.crest,metal,u,y+1.795*r,v,r,r,.962*r,crimson,Math.min(detail,reach),PI/2)
    p(kit.sun,metal,u,y+.667*r,v+1.801*r,r*.491,r*.594,r*.463,gold,Math.min(detail,reach))
  }

  // A bridge has one or two hollow vaults. The two upper bridges include
  // a stair cut. Only the uncut cells get the extra backing course.
  function bridge(id,count,rise){
    const {x,z,w:width,d:depth,h,cells}=extent(id)
    const w=Math.max(width,depth),d=Math.min(width,depth),angle=depth>width?PI/2:0
    const a=face(x,z,angle),pitch=w/count,cut=cells.some(t=>t.cut)
    const flank=(u,s)=>face(x+u*cos(angle),z-u*sin(angle),angle+(s<0?PI:0))
    const level=h-(cut?5.97:1.83)+.042,bottom=level-1.07*rise
    if(cut)for(const t of cells)if(!t.cut){
      const u=(t.x-x)*cos(angle)-(t.z-z)*sin(angle)
      block(a,u,h-2.463,0,7.604,4.22,d-.146,basalt,roofline,m.stone)
      for(const s of sides){
        const p=face(t.x,t.z,angle+(s<0?PI:0),h)
        block(p,0,-2.68,d*.5,5.657,1.469,.216,lead,street)
        for(let j=-2;j<=2;j++)block(p,j*.999,-2.68,d*.5+.124,.39,1.324,.14,ash,detail)
      }
    }
    for(let i=0;i<=count;i++){
      const u=-w*.5+i*pitch,r=pitch*.093
      block(a,u,(-63+bottom+.764)*.5,0,r*2.12,bottom+63.764,d+.296,basalt,roofline,m.stone)
      block(a,u,bottom+.12,0,r*2.37,1.42,d+1.168,stone,roofline)
      for(const s of sides){
        const p=flank(u,s)
        p(kit.counterfort,m.stone,0,-63,d*.5-.44,r*.65,level+62.481,3.639,ash,380)
        block(p,0,level-.564,d*.5+.206,2.12*r,.787,2.475,stone)
        if(i&&i<count){
          const edge=d*.5+2.013
          pier(p,0,edge,-63,h+1.438,1.31)
          spike(p,0,h+1.557,edge,1.572,6.383,oxblood)
          pennant(p,0,h-10.522,edge+1.458,1.048,9.616)
        }
      }
      if(i===count)continue
      const radius=pitch/2.399
      a(kit.spandrel,m.stone,u+pitch*.5,bottom,d*.5,radius,rise,d,ash,roofline)
      for(const s of sides){
        const p=flank(u+pitch*.5,s)
        p(kit.archivolt,m.edge,0,bottom,d*.5+.413,radius,rise,.763,stone,roofline)
        p(kit.giltRib,metal,0,bottom,d*.5+.498,radius*1.014,rise*1.017,.124,brass,street)
        p(kit.archivolt,m.edge,0,bottom,d*.233,radius*.966,rise*.969,.799,basalt,street)
        block(p,0,level-.44,d*.5+.21,pitch,.815,.991,stone,roofline)
        block(p,0,level-.96,d*.5+.28,pitch,.217,.823,brass,street,metal)
        p(kit.sun,metal,0,level-.937,d*.5+.775,.951,1.431,.891,gold,street)
      }
    }
  }
  bridge(148,2,22.641)
  bridge(249,1,34.146)
  bridge(276,2,25.221)
  bridge(278,2,33.781)
  bridge(282,1,39.657)
  bridge(287,2,31.474)
  bridge(290,1,38.665)

  // Continuous string courses make the high masonry legible from the lower
  // roads. Defensive galleries have square corner returns and narrow lights.
  function gallery(x,z,w,d,foot,top,fronts,show=roofline,pennants=true){
    const lift=foot>0?Math.max(foot,9.28):0,height=top-lift
    const p=face(x,z)
    block(p,0,(foot+top)*.5,0,w,top-foot,d,basalt,show,m.stone)
    block(p,0,top-.492,0,w+1.041,1.126,d+1.041,ash,show)
    block(p,0,top+.246,0,w+.663,.408,d+.663,stone,street)
    const rows=Math.max(1,Math.round(height/5.065))
    for(let j=1;j<rows;j++){
      const y=lift+height*j/rows
      block(p,0,y,0,w+.455,.379,d+.455,j%2?ash:stone,street)
    }
    for(const a of fronts){
      const side=Math.abs(sin(a))>.8,length=side?d:w,front=(side?w:d)*.5
      const n=Math.max(2,Math.floor(length/6.796)),pitch=length/n,q=face(x,z,a)
      for(let i=0;i<=n;i++){
        const u=(i-n*.5)*pitch
        if(i&&i<n)q(kit.counterfort,m.stone,u,lift,front-.18,.701,height-.624,1.763,ash,119)
        else q(kit.clusteredPier,m.edge,u,lift,front-.079,.776,height+.638,.777,stone,street)
        if(i===n)continue
        const center=u+pitch*.5
        block(q,center,top+.977,front-.506,pitch*.556,1.683,1.397,ash,show)
        const y=top-Math.min(8.876,.835*height)
        lancet(q,center,y,front+.363,Math.min(1.633,pitch*.226),top-y-1.466,i%3?amber:red,a===0||a===PI/2?352:street)
        if(pennants&&height>17&&i%2===0)pennant(q,center,y-9.247,front+.542,1.697,8.459)
        if(height>25)lancet(q,center,lift+1.655,front+.372,1.111,5.788)
      }
    }
  }
  function watch(x,z,r,top,h,tint=lead,foot=-63,show=roofline){
    const p=face(x,z),lip=top-r*1.813
    p(kit.cornerShaft,m.stone,0,foot,0,r,top-foot,r,basalt,show,PI/8)
    for(const y of [lip,top-.412]){
      p(kit.abacus,m.edge,0,y-.541,0,r*1.062,1.072,r*1.062,stone,street,PI/8)
      p(drum,metal,0,y+.573,0,r*1.016,.162,r*1.016,brass,street)
    }
    if(r>4.5)p(kit.pinnacle,m.edge,0,top,0,r*1.128,h,r*1.128,tint,show,PI/8)
    else spike(p,0,top,0,r*1.138,h,tint,show)
    for(let j=0;j<4;j++){
      const q=face(x,z,j*PI/2)
      lancet(q,0,lip+.771,r*.922,r*.22,top-lip-1.612,j%2?red:amber)
      const y=Math.max(lip-13,foot+.38)
      q(kit.clusteredPier,m.edge,0,y,r*.83,.364,lip-y+.644,.512,ash,detail)
      if(r>4.5)spike(q,0,lip+.407,r*.98,.883,r*.866,lead,street)
    }
  }
  function portico(x,z,a,r,h,tint=basalt){
    const p=face(x,z,a)
    p(kit.spandrel,m.stone,0,0,1.767,r,h,3.534,tint,roofline)
    for(const s of sides){
      const u=s*r*1.092
      pier(p,u,0,-63,1.07*h+1.318,r*.169)
      spike(p,u,h*1.07+1.448,0,r*.211,r*.965,oxblood)
      p(kit.archivolt,m.edge,0,0,2.087*s,r,h,.733,stone,street,s<0?PI:0)
      p(kit.giltRib,metal,0,0,2.212*s,r*1.036,h*1.02,.23,brass,detail,s<0?PI:0)
      p(kit.clusteredPier,m.edge,u,.121,1.835,.556,h*.883,.566,ash,street)
      pennant(p,u,h*.491,2.516,r*.166,h*.493,crimson)
    }
    p(kit.crownMark,metal,0,h*.973,2.413,r*.293,r*.332,.641,gold)
    p(kit.sun,m.glow,0,h*.967,2.423,r*.111,r*.197,.662,amber)
  }

  // The Crown Gaol has a square inhabited lower storey, an octagonal cell
  // drum and eight cleaver teeth. Inclined shackles run down to the capstans.
  const prison=extent(281)
  gallery(prison.x,prison.z,37.928,30.318,5.974,32.661,[0,PI/2,PI,-PI/2],horizon,false)
  for(const a of [0,PI])for(const s of sides){
    pennant(face(prison.x,prison.z,a),s*8.04,10.917,15.843,1.852,11.337)
  }
  portico(-389.037,prison.z,PI/2,10.508,18.197)
  portico(-431.889,prison.z,-PI/2,10.508,18.197)
  const jailer=face(-391.4,-1018.4,PI/2)
  jailer(kit.escutcheon,m.stone,0,6.234,1,4.068,11.433,1.743,iron)
  mask(jailer,0,7.991,1.559,2.129)
  for(const s of sides)jailer(kit.clusteredPier,m.edge,s*3.872,6.065,.673,.523,11.521,.629,ash)
  const crown=face(prison.x,prison.z)
  crown(kit.cornerShaft,m.stone,0,30.681,0,15.892,42.35,15.892,basalt,horizon,PI/8)
  crown(kit.cornerShaft,m.stone,0,64.313,0,10.614,26.361,10.614,iron,horizon,PI/8)
  crown(kit.pinnacle,m.edge,0,89.36,0,11.411,27.216,11.411,oxblood,horizon,PI/8)
  for(const y of [33.027,37.146,42.611,48.791,54.652,59.512,65.386,71.93,75.112]){
    const r=y>65?16.258:15.531
    crown(drum,m.edge,0,y,0,r,.611,r,ash,roofline)
    if(y>65||y<36)crown(drum,metal,0,y+.477,0,r+.08,.353,r+.08,brass,roofline)
  }
  crown(kit.abacus,m.edge,0,67.836,0,17.577,7.6,17.577,lead,horizon,PI/8)
  for(let i=0;i<8;i++){
    const a=i*PI/4,p=face(prison.x,prison.z,a)
    p(kit.ogive,m.plain,0,38.798,14.521,4.349,23.449,1.811,iron,roofline)
    p(kit.archivolt,m.edge,0,38.798,14.829,4.349,23.449,1.343,ash,street)
    for(const j of [-1,0,1]){
      p(kit.slit,m.glow,j*1.837,40.011,14.681,.656,j?13.84:17.347,.311,j?amber:red,roofline)
    }
    for(const y of [42.124,46.731,51.424]){
      block(p,0,y,14.932,8.186,.357,.367,iron,street,metal)
    }
    p(kit.clusteredPier,m.edge,5.796,31.74,13.425,1.119,39.26,1.291,stone,roofline)
    p(kit.counterfort,m.stone,5.796,32.4,13.241,1.33,16.846,4.811,ash,street)
    p(kit.escutcheon,m.edge,0,61.237,14.315,3.429,6.852,2.132,lead,street)
    p(kit.crownMark,metal,0,63.852,14.535,2.477,2.935,.367,gold,street)
    if(i===1||i===3){
      p(kit.abacus,metal,0,57.173,13.361,1.923,2.396,1.923,brass,street,0,PI/2)
      p(drum,metal,0,57.173,15.849,1.34,.586,1.34,iron,street,0,PI/2)
      p(kit.sun,m.glow,0,57.173,16.252,.936,1.167,.658,amber,street)
    }
    blade(p,0,74.316,14.143,17.866,i%2?26.42:38.457,2.364,i%2?ash:stone,horizon,0,.199,i!==5)
    spike(p,5.771,72.38,13.812,1.786,14.567,iron,roofline)
    lancet(p,0,77.331,9.817,1.576,10.335,red,roofline)
  }
  function shackle(z,anchor){
    const x=-399.761,y=57.111,dx=anchor-x,dy=-26.611,n=10
    const axis=V(0,1,0),q=new T.Quaternion(),angle=new T.Euler(0,0,0,'YXZ')
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,slope=dy-9.48*(1-2*t)
      q.setFromAxisAngle(V(0,0,1),Math.atan2(-dx,slope))
      q.multiply(new T.Quaternion().setFromAxisAngle(axis,i%2?.552:-.893))
      angle.setFromQuaternion(q,'YXZ')
      put(kit.dialRim,metal,x+dx*t,y+dy*t-9.48*t*(1-t),z,1.087,Math.hypot(dx,slope)*.062,5.34,
        i%3?brass:gold,angle.y,angle.x,angle.z,181)
    }
  }
  for(const s of sides){
    const z=prison.z+10.48*s,anchor=s<0?-382.888:-381.118
    watch(anchor,z,2.792,31.38,8.413,lead,s<0?-63:5.91)
    shackle(z,anchor)
    watch(-424.891,prison.z+s*20.871,4.431,41.715,12.315)
  }

  // Swordbreaker guardhouse. The two halves of a snapped sword are lodged
  // in the east barbican. Its north parapet also carries the rooftop route.
  const guard=extent(277)
  gallery(guard.x,guard.z,37.966,30.354,5.927,23.713,[0,PI/2,PI,-PI/2])
  portico(-214.08,guard.z,PI/2,10.588,14.286)
  portico(-257.509,-1018.4,-PI/2,6.773,11.453)
  watch(-237.313,-1030.879,6.199,35.461,16.416,oxblood,21.831)
  watch(-242.98,-1012.089,3.852,28.921,13.462,lead,21.342)
  for(const s of sides){
    watch(-258.681,-1018.4+14.114*s,3.355,19.877,12.583)
    const p=face(-223.341,guard.z,PI/2)
    pier(p,5.612*s,0,22.93,25.411,3.426)
    blade(p,5.612*s,25.44,0,11.89,19.178,1.43,stone,roofline,0,0,s<0,-s*.453)
    pennant(p,9.761*s,11.177,7.821,1.68,11.862)
  }

  // The outdoor bastion faces a covered route through the armour hall.
  // Its rear portcullis and horn are separate animated game pieces.
  portico(-350.914,prison.z,PI/2,10.587,18.967,iron)
  gallery(-326.8,-1052.46,37.848,21.829,-63,41.416,[0,PI/2,PI],roofline,false)
  for(const s of sides){
    const x=-326.8+14.726*s
    watch(x,-1048.898,7.051,s>0?49.386:56.712,s>0?13.816:17.876,lead,-63,horizon)
    const p=face(x,-1041.447)
    pennant(p,0,1.664,.678,2.919,26.453,s>0?oxblood:crimson)
    blade(p,0,31.842,.399,7.261,17.33,1.014,stone,roofline)
  }
  const ironKing=face(-326.8,-1041.47)
  ironKing(kit.ogive,m.plain,0,1.22,2.112,7.253,27.427,2.378,iron)
  ironKing(kit.archivolt,m.edge,0,1.22,2.387,7.253,27.427,1.786,stone)
  for(let i=-3;i<=3;i++){
    const h=17.667-1.832*Math.abs(i)
    ironKing(kit.slit,m.glow,i*1.691,3.017,2.265,.47,h,.318,i%2?red:amber)
  }
  ironKing(kit.escutcheon,metal,0,9.003,2.872,4.221,12.731,1.166,brass)
  ironKing(kit.escutcheon,metal,0,9.638,2.983,3.812,11.718,.679,oxblood)
  ironKing(kit.crownMark,metal,0,16.419,3.181,3.212,3.992,.631,gold)
  ironKing(kit.sun,m.glow,0,14.637,3.026,1.11,2.893,3.046,amber)
  gallery(-311.041,-984.137,19.568,25.86,-63,36.089,[PI,-PI/2])
  watch(-314.982,-990.274,5.368,49.315,29.621,oxblood,-63,horizon)
  const harness=extent(295),postern=extent(297)
  gallery(harness.x,harness.z,22.763,15.165,5.982,18.911,[PI,0,PI/2])
  gallery(postern.x,postern.z,15.164,22.773,5.949,21.066,[PI/2,0,-PI/2])
  gallery(-362,-968.851,36.469,25.954,-63,29.961,[PI,PI/2])
  watch(-372.4,-973.486,6.493,41.713,19.115,oxblood)
  portico(-360.283,-988,PI/2,5.777,12.226)
  const execution=face(-360.283,-988,PI/2)
  for(const s of sides)execution(drum,metal,s*1.22,11.575,0,.167,4.716,.167,brass,detail)
  execution(kit.brokenBlade,metal,0,11.439,.168,10.111,6.293,.298,stone,detail,0,0,PI)
  block(execution,0,11.383,0,4.625,.395,.548,brass,detail,metal)

  // Lift the first roof walk into the plume armoury. The raven finials are
  // visible from the wind stair and face inward along the second bridge.
  portico(-205.2,-1053.986,0,5.963,21.337)
  const plume=extent(286)
  gallery(plume.x+.262,plume.z,plume.w-3.776,plume.d-.13,plume.h+5.943,33.568,[0,PI/2,-PI/2])
  watch(-219.741,-1084.68,5.092,44.651,19.118,oxblood,32.138)
  for(const s of sides){
    const p=face(-291.773,-1079.2+7.461*s,s<0?0:PI)
    pier(p,0,0,-63,23.912,2.454)
    p(kit.abacus,metal,0,23.911,0,1.873,2.339,1.873,brass)
    for(let j=0;j<3;j++){
      const roll=.49+j*.415,h=9.94-j*1.66
      p(kit.leftPinion,metal,-.166,25.931,-j*.251,1.561,h,1.789,iron,street,0,0,roll)
      p(kit.leftRachis,metal,-.166,25.931,.051-j*.251,1.561,h,1.789,brass,detail,0,0,roll)
    }
    p(kit.sun,m.glow,0,25.931,1.206,.961,1.595,.688,red)
    const claw=face(-353.4,-1071.6,s>0?0:PI,22.4)
    block(claw,0,-2.551,4.774,5.229,2.893,2.765,ash,street,m.stone)
    claw(kit.escutcheon,metal,0,-5.321,6.316,2.432,5.126,.618,brass)
    for(let j=-1;j<=1;j++){
      claw(kit.brokenBlade,metal,j*1.311,-2.719,6.377,3.41,j?7.37:9.231,.489,silver,street,0,0,PI)
    }
  }
  // A brass inlay on the balcony aligns seven red lancets with the seven
  // windows of the throne room. Keep its entire sightline above the low rail.
  const balcony=extent(289),king=towerSite(layout,true)
  const bearing=Math.atan2(balcony.x-king.x,balcony.z-king.z)
  const plaque=face(balcony.x,balcony.z,bearing,balcony.h)
  plaque(kit.escutcheon,metal,0,.019,5.2,6.837,10.833,.019,brass,street,0,-PI/2)
  plaque(kit.escutcheon,m.edge,0,.032,4.869,6.583,10.327,.013,iron,street,0,-PI/2)
  for(let j=-3;j<=3;j++){
    const l=5.751-Math.abs(j)*.539
    plaque(kit.slit,metal,j*1.372,.047,1.861,.588,l,.013,gold,detail,0,-PI/2)
    plaque(kit.slit,m.glow,j*1.372,.059,1.733,.472,l-.451,.011,red,detail,0,-PI/2)
  }
  plaque(kit.crownMark,metal,0,.057,3.721,1.183,1.316,.018,gold,detail,0,-PI/2)
  portico(-383.235,-1071.6,PI/2,6.265,33.558)
  watch(-398.937,-1068.385,5.996,35.849,18.167,lead,19.391)
  const cellWindow=face(-409.31,-1056.4,PI/2)
  pier(cellWindow,0,0,-63,8.945,2.181)
  cellWindow(kit.ogive,m.plain,0,8.84,1.259,2.764,8.43,1.991,iron)
  cellWindow(kit.archivolt,m.edge,0,8.84,1.673,2.764,8.43,.877,stone)
  cellWindow(kit.slit,m.glow,0,9.041,1.299,2.231,7.176,.124,red)
  for(let i=-3;i<=3;i++){
    const l=7.695-Math.abs(i)*.761
    cellWindow(drum,metal,.642*i,8.961+l/2,1.531,.162,l,.162,iron,detail)
  }
  for(const y of [10.396,14.042])block(cellWindow,0,y,1.679,5.173,.21,.213,brass,detail,metal)

  // The lower crossing bends north. Two successive mask doors announce the
  // turn. Their rise stays below the crown visible from the bend at room 283.
  gallery(-516.478,-1026.6,29.558,42.784,-63,38.389,[PI/2,0])
  watch(-506.43,-1004.28,6.368,47.061,15.475,lead,-63,horizon)
  watch(-507.35,-1044.2,5.476,63.229,31.774,oxblood,-63,horizon)
  const veil=face(-501.43,-1026,PI/2)
  pennant(veil,0,3.817,1.341,5.304,29.916,crimson)
  for(const s of sides){
    blade(veil,8.661*s,22.06,1.092,9.152,22.24,1.336,stone,roofline)
    pier(veil,8.661*s,1.092,-63,22.195,1.622)
  }
  const masks=extent(255)
  gallery(masks.x,masks.z,masks.w-.074,masks.d-.074,5.981,17.313,[PI/2,-PI/2])
  for(const s of sides){
    const p=face(masks.x-3.8,masks.z+19*s,s<0?PI:0)
    p(kit.ogive,m.plain,0,6.119,.859,3.366,10.582,1.087,iron)
    p(kit.archivolt,m.edge,0,6.119,1.344,3.366,10.582,.933,stone)
    mask(p,0,7.68,1.296,1.874,s<0?red:amber)
    pennant(p,6.794*s,6.564,1.067,1.832,10.46,s<0?oxblood:iron)
    watch(masks.x+11.298*s,-1062.477,3.819,21.176,8.94,lead)
  }
  gallery(-443.277,-1093.731,22.467,38.216,-63,30.882,[-PI/2,PI])
  watch(-447.2,-1103.7,6.834,42.362,18.628,oxblood,29.719)
  gallery(-513.926,-1099.7,24.713,40.148,-63,29.389,[PI/2])
  watch(-511.181,-1118.31,7.091,41.414,16.764)

  // Four hollow suits form the honour guard. All weapons, plinths and
  // standards stay outside the last three rows in front of the tower gate.
  function sentinel(x,z,s){
    const p=face(x,z,-s*1.121)
    pier(p,0,0,-63,3.377,3.152)
    p(kit.cuirass,metal,0,3.389,0,1,1,1,basalt)
    p(kit.fauld,metal,0,4.87,0,1,1,1,brass,detail)
    p(kit.breastplate,metal,0,6.152,0,1,1,1,ash)
    p(kit.gorget,metal,0,8.475,0,1,1,1,brass)
    p(kit.gorget,metal,0,9.318,-.127,.691,1.984,.716,lead)
    p(kit.escutcheon,metal,0,3.497,2.471,1.841,5.291,.731,iron)
    p(kit.crownMark,metal,0,6.618,2.623,1.4,1.69,.303,gold)
    p(kit.sun,m.glow,0,5.433,2.727,.671,.971,.681,red)
    for(const d of sides){
      p(kit.pauldron,metal,2.729*d,7.292,0,1,1,1,basalt,street,0,0,.314*d)
      p(kit.binding,metal,2.741*d,7.306,0,1.401,.184,1.677,brass,detail,0,0,.314*d)
    }
    p(drum,metal,s*3.372,7.624,1.619,.172,9.647,.172,brass)
    blade(p,s*3.372,12.281,1.619,3.829,5.633,.397,stone)
    mask(p,0,10.237,-.018,1.051)
  }
  for(const s of sides){
    const x=-475+s*13.169
    const p=face(x,-1118.703)
    pier(p,0,0,-63,4.337,3.087)
    p(drum,metal,0,16.195,0,.311,24.073,.311,brass)
    for(const y of [4.856,20.741,24.382,27.411])p(drum,metal,0,y,0,.547,.417,.547,gold)
    blade(p,0,27.981,0,6.463,7.989,.628,stone)
    block(p,0,24.073,.462,.563,.221,1.27,brass,street,metal)
    pennant(p,0,4.632,1.001,3.421,19.441,s<0?crimson:oxblood)
    p(kit.crownMark,metal,0,16.355,.717,2.374,2.367,.311,gold,street,PI)
    p(kit.sun,metal,0,13.244,.868,1.129,3.111,3.311,gold,street,PI)
    for(const z of [-1131.761,-1144.885])sentinel(x,z,s)
    const end=face(king.x+17.224*s,-1157.85)
    pier(end,0,0,-63,2.138,2.199)
    end(kit.abacus,metal,0,2.19,0,1.518,.988,1.518,brass)
    for(let j=-1;j<=1;j++){
      const h=j?1.736:3.673
      end(cap,m.glow,j*.417,3.041+h*.5,0,.413,h,.434,j?red:flame,street,0,0,-j*.238)
    }
    lanterns.push(V(king.x+17.224*s,4.621,-1157.85))
  }
  const approach=face(king.x,-1162.8)
  for(const s of sides){
    block(approach,2.67*s,.013,2.115,.372,.02,18.287,oxblood,detail,m.plain)
    block(approach,2.441*s,.017,2.115,.065,.019,18.29,gold,detail,metal)
  }
  approach(kit.crownMark,metal,0,.026,-2.191,1.928,3.264,.018,gold,detail,0,-PI/2)
  approach(kit.sun,m.glow,0,.027,.761,.739,2.761,.129,amber,detail,0,-PI/2)

  // The hall ceilings already sit at 6.16. Suspended masks and portcullis
  // teeth stop above 4.45, and the brass inlays rise less than seven cm.
  for(let i=-1.5;i<2;i++){
    const p=face(masks.x,masks.z+7.6*i)
    block(p,0,5.659,0,15.134,.582,.426,iron,close,metal)
    for(const s of sides){
      const u=3.8*s
      block(p,u,5.327,0,2.373,.33,1.163,brass,close,metal)
      mask(p,u,4.532,.367,.367,s<0?amber:red)
      p(kit.escutcheon,metal,u,.021,1.15,1.266,2.44,.018,brass,close,0,-PI/2)
      p(kit.escutcheon,m.edge,u,.032,1.018,1.174,2.228,.01,iron,close,0,-PI/2)
      p(kit.sun,metal,u,.052,0,.549,.872,.094,gold,close,0,-PI/2)
    }
  }
  const floor=face(prison.x,-1018.4,PI/2)
  floor(disc,m.edge,0,.016,0,4.452,4.452,1,iron,detail,0,-PI/2)
  floor(kit.dialRim,metal,0,.033,0,4.411,4.411,.211,brass,detail,0,-PI/2)
  floor(kit.crownMark,metal,0,.042,1.021,2.646,2.862,.022,gold,close,0,-PI/2)
  floor(kit.sun,m.glow,0,.055,1.777,.538,1.117,.116,red,close,0,-PI/2)
  for(const s of sides){
    block(floor,3.541*s,.011,0,.128,.019,37.672,brass,close,metal)
    block(floor,3.162*s,.011,0,.368,.019,37.672,oxblood,close,m.plain)
  }
  for(let i=-1.5;i<2;i++){
    const p=face(prison.x+7.6*i,-1018.4,PI/2)
    block(p,3.8,5.562,0,30.284,.647,.521,iron,close,metal)
    block(p,3.8,5.291,0,30.284,.084,.586,brass,close,metal)
    for(let j=-4;j<=4;j++){
      p(kit.grilleSpike,metal,.741*j,4.527,0,.893,1.463,.881,j%2?brass:stone,close)
    }
  }

  // The rising rear wall is separate from the traversable roofs. Large
  // masses and copper seam lines hold the silhouette across the ravine.
  function outwork(x,z,w,d,h){
    const p=face(x,z)
    block(p,0,(h-63)*.5,0,w,h+63,d,basalt,roofline,m.stone)
    block(p,0,h,0,w+1.28,1.461,d+1.28,stone,roofline)
    for(let y=h-4.37;y>0;y-=5.52)block(p,0,y,0,w+.872,.403,d+.872,ash,330)
    const r=Math.min(w,d)*.149
    for(const s of sides){
      const top=h+r*(s<0?1.588:.789),u=s*w*.454,v=d*.466
      p(kit.plinth,m.stone,u,-63,v,r,top+63,r,ash,roofline)
      p(kit.plinth,m.edge,u,top-1.327,v,r*1.061,1.399,r*1.061,stone,roofline)
      spike(p,u,top,v,r*1.315,r*(s>0?2.691:4.24),s<0?lead:oxblood)
    }
    for(const a of [0,PI/2]){
      const across=a?d:w,front=(a?w:d)*.5,q=face(x,z,a)
      const n=Math.max(3,Math.round(across*.119))
      for(let i=1;i<n;i++){
        const u=across*(i/n-.5)
        q(kit.slit,m.plain,u,h-14,front+.542,1.417,10.314,.726,iron,330)
        q(kit.slit,m.glow,u,h-12.74,front+.61,.518,7.796,.287,i%3?amber:red,330)
        if(i%2)block(q,u-across/(2*n),(h-63)*.5,front,1.539,h+62.94,2.641,ash,street,m.stone)
      }
    }
  }
  for(const row of [
    [-276.72,-941,39,37,46.81],[-320.364,-945.024,24.648,37.181,54.917],
    [-397.341,-947.241,48.771,28.74,31.112],[-445.684,-964.174,56.63,43.811,46.8],
    [-493.111,-962.618,43.761,54.318,65.913],[-534.432,-1002.151,27.176,76.117,43.67],
    [-533.812,-1091,23.644,71.685,57.43],[-516.939,-1141.5,30.744,37.919,42.13],
    [-438.3,-1137.4,32.862,34.476,28.48],[-208,-1115.8,38.25,35.68,28.8]
  ])outwork(...row)
  royalWard(parts,{face,extent,block,pier,spike,pennant,blade,portico})
}

// South of the prison, a sequence of inhabited palaces encloses both roads.
// The high gallery returns to the duel court above the western standards.
function royalWard({layout,kit,m,cube,drum,disc,cap},{face,extent,block,pier,spike,pennant,blade,portico}){
  const metal=m.bronze,slate=0x444657,pearl=0xcebcaa,damask=0x841639,night=0x272637
  const honey=new T.Color(.936,.366,.116),ice=new T.Color(.268,.444,.643)
  const near=57,windowRange=203

  // Projecting scrolls on the two sides are mirror castings. Both the stone
  // body and the narrow brass fillet follow the inward taper of the spiral.
  function cartouche(p,u,y,v,r){
    for(const s of sides){
      const a=s<0?PI:0
      p(kit.volute,m.edge,u+s*.112*r,y,v+(s<0?-.31:0)*r,r,r,.31*r,stone,107,a)
      p(kit.scrollFillet,metal,u+s*.112*r,y,v+(s<0?-.02:.051)*r,r,r,.071*r,brass,near,a)
    }
    p(kit.escutcheon,metal,u,y+.206*r,v+.103*r,.46*r,.931*r,.312*r,brass,121)
    p(kit.escutcheon,m.plain,u,y+.265*r,v+.117*r,.41*r,.832*r,.171*r,damask,121)
    p(kit.crownMark,metal,u,y+.643*r,v+.152*r,.339*r,.294*r,.08*r,gold,121)
    p(kit.sun,m.glow,u,y+.597*r,v+.155*r,.138*r,.186*r,.147*r,honey,near)
  }
  function bay(p,u,y,v,r,h,bright=false){
    p(kit.slit,m.plain,u,y,v,r,h,.766,night,windowRange)
    p(kit.archivolt,m.edge,u,y,v+.136,r,h,.519,ash,121)
    p(kit.slit,m.glow,u,y+.093*h,v+.051,r*.358,h*.732,.128,bright?honey:ice,windowRange)
    block(p,u,y+.386*h,v+.084,.115,.617*h,.126,lead,near)
    block(p,u,y,v+.105,2.31*r,.413,.875,stone,street)
  }
  // The lantern, domed cap and stepped octagonal drum are separate castings.
  // Retain the dome and the hips from across the valley, omit small finials.
  function cupola(x,z,y,r,h){
    const p=face(x,z),lip=y+h*.364
    p(kit.cornerShaft,m.stone,0,y,0,r,lip-y,r,ash,horizon,PI/8)
    p(kit.abacus,m.edge,0,lip-h*.056,0,r*1.091,h*.062,r*1.091,stone,roofline,PI/8)
    p(kit.helm,m.edge,0,lip,0,.757*r,.242*h,.653*r,slate,horizon)
    for(let j=0;j<8;j++){
      const a=j*PI/4,q=face(x,z,a)
      q(kit.slit,m.plain,0,y+.072*h,.856*r,.173*r,.214*h,.214*r,night,roofline)
      q(kit.slit,m.glow,0,y+.081*h,.863*r,.074*r,.182*h,.079*r,j%3?ice:honey,roofline)
      q(kit.clusteredPier,m.edge,.361*r,y+.012*h,.792*r,.054*r,.349*h,.054*r,stone,141)
      if(j%2)spike(q,.356*r,lip,.839*r,.131*r,.182*h,lead,windowRange)
    }
    for(const [f,w] of [[.374,1.029],[.431,1.012],[.634,.418],[.764,.343]]){
      p(drum,metal,0,y+f*h,0,r*w,h*.013,r*w,brass,roofline)
    }
    p(kit.cornerShaft,m.stone,0,y+h*.586,0,.331*r,h*.187,.331*r,basalt,horizon,PI/8)
    p(kit.pinnacle,m.edge,0,y+h*.756,0,.377*r,h*.244,.377*r,damask,horizon,PI/8)
    p(cap,metal,0,y+h,0,.061*r,h*.118,.061*r,gold,roofline)
  }
  function wing(x,z,w,d,h,fronts,base=-63){
    const p=face(x,z),eave=h*.82+Math.max(base,0)*.18
    block(p,0,(h+base)*.5,0,w,h-base,d,slate,horizon,m.stone)
    for(const [y,k] of [[h,.91],[h-1.3,.626],[eave,.497],[eave-1.148,.283]]){
      block(p,0,y,0,w+2*k,k,d+2*k,y===h?pearl:ash,roofline)
    }
    const across=w>d
    const roof=face(x,z,across?PI/2:0)
    const radius=Math.min(w,d)*.469,length=Math.max(w,d),rise=Math.min(17,radius*.946)
    roof(kit.reredos,m.edge,0,h,-length*.161,radius/.68,rise/2.85,length*.966/.315,night,horizon)
    block(roof,0,h+rise,0,.576,.529,length*.974,brass,windowRange,metal)
    for(const a of fronts){
      const side=Math.abs(sin(a))>.8,span=side?d:w,v=(side?w:d)*.5,q=face(x,z,a)
      const n=Math.max(2,Math.round(span/9)),pitch=span/n,bottom=Math.max(base,0)
      const low=Math.min(19.7,eave-bottom-1.686)
      for(let j=0;j<=n;j++){
        const u=(j-n/2)*pitch
        if(j===0||j===n||j%2===0){
          block(q,u,(base+h)*.5,v-.092,1.782,h-base,2.476,ash,roofline,m.stone)
          q(kit.clusteredPier,m.edge,u,bottom,v+.953,.532,h-bottom,.62,stone,102)
          block(q,u,h+.329,v,2.557,1.131,3.146,stone,roofline)
          spike(q,u,h+.873,v,.957,j===0||j===n?9.833:5.147,lead,roofline)
        }
        if(j===n)continue
        const mid=u+pitch*.5,light=h-eave
        if(light>4.6){
          q(kit.slit,m.plain,mid,eave+.588,v+.179,pitch*.171,light-2.473,.544,iron,roofline)
          if(j%3!==1)q(kit.slit,m.glow,mid,eave+.826,v+.212,pitch*.073,light-3.541,.127,j%2?ice:honey,roofline)
        }
        if(low>5.7)bay(q,mid,bottom+1.201,v+.386,pitch*.263,low-1.312,!((j+n)%3))
        if(eave-bottom>32){
          const height=eave-bottom-low-2.763
          q(kit.slit,m.plain,mid,bottom+low+.54,v+.336,pitch*.223,height,.387,night,roofline)
          q(kit.slit,m.glow,mid,bottom+low+1.619,v+.374,pitch*.086,height*.698,.117,j%3?ice:honey,windowRange)
          q(kit.lancetHood,m.edge,mid,bottom+low+.601*height,v+.589,pitch*.273,height*.372,.9,stone,windowRange)
        }
      }
      if(h-bottom>31)block(q,0,low+bottom,v+.346,span,.692,1.239,ash,roofline)
    }
  }

  // A gilt lion above the armour yard. Its red mane is cast in two fans
  // around a projecting brow and muzzle, with a knocker between the jaws.
  wing(-110.2,-687.8,24.433,39.629,32.481,[0,PI])
  cupola(-110.2,-688,36.36,11.625,55.646)
  const lion=face(-110.2,-667.98)
  lion(kit.ogive,m.stone,0,.929,1.212,8.93,24.699,1.634,basalt,roofline)
  lion(kit.archivolt,m.edge,0,.929,1.542,8.93,24.699,1.677,pearl,windowRange)
  lion(kit.escutcheon,metal,0,1.443,1.666,7.337,17.823,1.132,brass)
  lion(kit.escutcheon,m.plain,0,1.993,1.846,6.738,16.913,.427,damask)
  for(let i=-9;i<=9;i++){
    const a=i*PI/10,r=3.154
    lion(kit.brokenBlade,metal,r*sin(a),11+r*cos(a),1.983,4.681,5.31,.257,i%2?brass:gold,117,0,0,-a)
  }
  lion(kit.helm,metal,0,10.324,1.842,2.647,3.216,1.724,brass)
  lion(kit.escutcheon,metal,0,7.712,2.939,2.661,5.433,1.728,gold)
  for(const s of sides){
    lion(kit.helm,metal,s*2.72,12.467,2.246,1.083,1.942,.619,gold,street,0,0,-s*.621)
    lion(kit.crest,metal,s*1.484,11.506,4.621,1.04,.614,1.59,brass,street,0,0,s*.412)
    lion(kit.sun,m.glow,1.597*s,11.616,4.622,.769,.325,1.381,red,street,0,0,s*.314)
    lion(kit.pauldron,metal,.926*s,8.982,4.051,.827,.712,1.017,gold)
    lion(cap,m.edge,1.447*s,8.968,4.765,.238,1.441,.238,pearl,near,0,PI)
  }
  lion(kit.escutcheon,metal,0,9.627,5.513,.772,1.092,1.458,night)
  lion(kit.dialRim,metal,0,8.017,4.625,1.332,1.332,2.04,gold)
  cartouche(lion,0,18.841,1.816,4.423)
  wing(-78.563,-668.981,12.221,74.213,26.18,[-PI/2,0])
  wing(-144.3,-675.881,4.427,64.227,23.938,[PI/2])
  for(const s of sides){
    const x=s<0?-144.021:-121.686
    for(let j=0;j<3;j++){
      const p=face(x,-672.6-j*15.2,-s*PI/2)
      pier(p,0,0,-63,2.411,2.274)
      p(kit.cuirass,metal,0,2.512,.334,.79,.89,1,oxblood,117)
      p(kit.breastplate,metal,0,4.692,.366,.88,1.046,1.138,damask,117)
      p(kit.gorget,metal,0,7.092,.164,.859,.921,1.114,brass,117)
      p(kit.sun,metal,0,6.159,3.044,1.052,1.68,1.591,gold,near)
      block(p,0,5.121,.314,4.782,6.693,.926,basalt,street,m.stone)
      block(p,0,15.537,1.853,4.782,14.822,1.589,basalt,street,m.stone)
      pennant(p,0,8.769,2.759,2.03,13.327,j%2?lead:oxblood)
    }
  }
  // The king's gorget is deliberately empty. His crown is fixed to the
  // back of the seat above the gap. The hill stair passes behind its left arm.
  const seat=face(-130.818,-743.425)
  block(seat,0,-19,0,24.884,88,13.528,basalt,roofline,m.stone)
  seat(kit.reredos,m.edge,0,9.751,-.323,15.097,10.473,26.284,lead,roofline)
  seat(kit.ogive,m.plain,0,1.303,7.06,8.847,22.347,1.345,oxblood,street)
  seat(kit.archivolt,m.edge,0,1.303,7.739,8.847,22.347,1.334,brass,street)
  block(seat,0,1.632,7.548,13.291,3.269,4.422,ash,street,m.stone)
  seat(kit.cuirass,metal,0,3.109,6.98,1.322,1.26,1.481,lead)
  seat(kit.breastplate,metal,0,7.253,6.916,1.373,1.274,1.511,ash)
  seat(kit.gorget,metal,0,10.226,7.197,1.37,1.279,1.39,brass)
  seat(kit.crownMark,metal,0,16.699,7.827,3.377,3.973,1.227,gold)
  for(const s of sides){
    pier(seat,10.61*s,5.211,-63,28.567,1.994)
    spike(seat,10.61*s,28.593,5.211,2.237,12.139,damask)
    seat(kit.pauldron,metal,3.616*s,8.576,7.397,1.193,1.357,1.361,lead,street,0,0,s*.242)
    block(seat,s*5.373,4.159,7.736,1.777,3.332,4.247,stone,street)
    seat(kit.volute,metal,4.18*s,4.349,s>0?10.057:9.458,2.412,2.127,.599,brass,near,s<0?PI:0)
  }

  // From Sword Point the western flank is seen square on. The high slit
  // windows frame a blade on the same axis as the ridge, above the stairs.
  const flank=face(-143.26,-743.425,-PI/2)
  block(flank,0,13.111,.061,13.414,23.614,.159,stone,street,m.stone)
  for(const y of [5.684,8.848,22.915,24.67]){
    block(flank,0,y,.238,13.421,.487,.46,ash)
    block(flank,0,y+.266,.299,13.454,.093,.484,gold,detail,metal)
  }
  for(const side of sides){
    const u=side*4.706
    pier(flank,u+side*1.269,.192,5.817,25,.466,ash,street)
    bay(flank,u,11.158,.31,.766,9.576,side>0)
    flank(kit.clusteredPier,m.edge,side*3.408,8.974,.319,.337,13.895,.344,silver,detail)
  }
  flank(kit.ogive,m.ruby,0,9.164,.264,3.296,13.087,.112,iron,street)
  flank(kit.tracery,m.edge,0,9.164,.497,3.291,13.086,.297,ash,street)
  flank(kit.archivolt,m.edge,0,9.164,.641,3.361,13.228,.278,silver,street)
  flank(kit.giltRib,metal,0,9.164,.719,3.361,13.236,.104,brass,street)
  blade(flank,0,12.268,.621,3.448,7.672,.349,silver)
  // Overlapping wings shelter the two bridgeheads. The eastern elevation
  // steps down towards the long views from the two sovereigns' balcony.
  wing(-170.51,-781.876,80.633,51.963,45.888,[0,PI/2])
  wing(-251.092,-805.5,81.667,93.91,72.516,[PI/2,0])
  cupola(-225.48,-795.45,79.022,18.867,56.175)
  wing(-181.708,-859.633,79.12,105.718,63.182,[0,PI/2])
  cupola(-175.092,-866.214,73.816,20.353,63.91)
  const gate=face(-106.4,-783.448)
  portico(-106.4,-783.448,0,12.973,17.623)
  for(const s of sides){
    pier(gate,16.372*s,0,-63,s<0?38.645:31.094,4.437)
    spike(gate,16.372*s,s<0?38.635:31.09,0,5.316,19.335,slate)
    pennant(gate,16.372*s,3.027,4.556,2.167,20.436)
    blade(gate,7.444*s,18.187,.431*s,10.894,26.471,.842,pearl,windowRange,0,0,s>0,.727*s)
    block(gate,s*7.432,19.163,.348*s,6.339,.791,1.203,brass,street,metal)
  }
  block(gate,0,19.283,0,31.691,1.096,4.549,ash,roofline)
  cartouche(gate,0,16.323,2.784,6.69)

  // The ducal chapel bridges the low timber roof of Red Veil Hall.
  // Its two ends are visible from the courts in front and behind it.
  const veil=extent(251)
  wing(veil.x,veil.z,veil.w-.083,veil.d-.086,29.264,[PI/2,-PI/2],5.964)
  wing(-98.284,-896.442,31.731,47.321,35.281,[0,PI/2,PI])
  cupola(-98.234,-898.6,39.947,11.687,44.189)
  for(const s of sides){
    const z=veil.z+s*veil.d*.5
    const chapel=face(veil.x,z,s>0?0:PI)
    for(const sign of sides){
      pier(chapel,sign*10.793,-5.573,-63,37.13,2.846)
      spike(chapel,sign*10.793,37.119,-5.573,3.216,18.14,oxblood)
      pennant(chapel,sign*10.792,1.642,-2.623,2.217,26.57,damask)
      chapel(kit.clusteredPier,m.edge,sign*6.721,6.112,.419,.841,22.667,.959,stone,street)
      spike(chapel,sign*6.721,28.318,.366,1.195,6.708,lead)
      chapel(kit.flyer,m.edge,sign*7.166,19.671,sign>0?-4.852:-6.077,4.411,15.014,1.225,ash,windowRange,sign<0?PI:0)
    }
    chapel(kit.ogive,m.plain,0,7.112,.422,5.827,20.594,.971,night,roofline)
    chapel(kit.ogive,m.ruby,0,7.571,.46,5.316,19.469,.116,stone,windowRange)
    chapel(kit.tracery,m.edge,0,7.554,.854,5.346,19.516,.469,ash,windowRange)
    chapel(kit.archivolt,m.edge,0,7.112,.948,5.827,20.594,.589,stone,windowRange)
    chapel(kit.giltRib,metal,0,7.112,.991,5.955,20.892,.11,brass,street)
    chapel(kit.trefoil,m.glow,0,7.554,.541,5.346,19.516,.104,honey,windowRange)
    cartouche(chapel,0,6.211,1.147,4.472)
    // The doorway occupies the west bay. A shallow bronze relief fits the
    // east bay's solid back wall without projecting beyond its collision face.
    chapel(kit.ogive,m.plain,s*3.8,.293,.339,2.867,5.341,.172,night,near)
    chapel(kit.archivolt,metal,s*3.8,.293,.353,2.863,5.34,.146,brass,near)
    chapel(kit.escutcheon,m.plain,s*3.8,.942,.361,1.791,3.583,.093,damask,near)
    chapel(kit.crownMark,metal,s*3.8,2.798,.372,1.313,1.372,.052,gold,near)
    chapel(kit.sun,metal,s*3.8,2.297,.381,.618,1.074,.067,gold,near)
  }
  const relic=face(-140.762,-850.192,PI/2)
  pier(relic,0,1.198,-63,4.767,4.61)
  relic(kit.reredos,m.edge,0,3.794,-.65,9.623,12.44,8.727,lead,windowRange)
  relic(kit.archivolt,metal,0,5.297,1.124,5.989,32.167,.711,brass,street)
  blade(relic,0,4.849,1.243,24.653,31.783,2.173,pearl,windowRange,0,0,false)
  relic(kit.bladeTip,metal,0,4.921,2.161,24.648,31.779,2.164,stone,windowRange)
  relic(kit.sun,m.glow,0,22.196,1.431,.707,1.764,4.227,honey,street)
  block(relic,0,4.802,1.247,13.456,1.254,2.984,brass,street,metal)
  for(const s of sides){
    relic(kit.volute,metal,3.184*s,4.218,s<0?1.61:3.417,6.223,6.73,1.807,brass,street,s<0?PI:0)
    pier(relic,10.934*s,1.187,-63,17.678,1.934)
    spike(relic,10.934*s,17.82,1.187,2.144,9.669,lead)
    pennant(relic,10.934*s,1.619,3.202,1.624,14.184)
  }

  // Standards line the inner tournament approach. The outer rising road
  // passes through a lower canopy and along the parapet above the same wings.
  wing(-177.49,-954.139,48.941,81.227,54.433,[0,PI/2,PI])
  cupola(-178.114,-941.173,67.264,16.626,47.823)
  wing(-143.341,-977.616,14.816,38.661,30.137,[0,PI/2])
  wing(-106.814,-999.302,15.848,86.835,24.573,[-PI/2,PI/2,0])
  wing(-142.551,-1070.443,72.516,29.654,53.431,[0,PI/2])
  cupola(-153.558,-1070.614,56.631,12.886,47.429)
  wing(-85.942,-1018.4,17.045,37.784,41.423,[0,PI],23.921)
  const barbican=face(-125.4,-957.623)
  portico(-125.4,-957.623,0,9.369,18.771)
  block(barbican,0,21.847,0,25.832,3.978,4.688,basalt,roofline,m.stone)
  barbican(kit.crownMark,metal,0,22.243,.722,9.182,10.59,1.394,damask,roofline)
  barbican(kit.crownMark,metal,0,22.545,.898,8.517,9.332,.346,gold,windowRange)
  barbican(kit.sun,m.glow,0,25.396,.971,1.752,2.813,1.576,red,street)
  for(const s of sides){
    barbican(kit.volute,metal,1.828*s,21.562,s<0?-.527:1.606,13.217,16.853,2.133,stone,street,s<0?PI:0)
    for(let j=0;j<3;j++){
      const p=face(-125.4+10.246*s,-965.2-13.638*j,-s*PI/2)
      pier(p,0,0,-63,3.122,1.623)
      p(drum,metal,0,12.443,0,.203,19.562,.203,brass)
      p(kit.spire,metal,0,21.923,0,1.72,2.513,1.72,gold,street)
      block(p,0,19.721,.319,.724,.226,1.371,brass,street,metal)
      pennant(p,0,4.54,.851,2.864,15.138,j===1?damask:oxblood)
    }
  }
  const canopy=face(-83.6,-957.6)
  const entrance=face(-98.636,-942.4,-PI/2)
  for(const s of sides){
    pier(entrance,5.217*s,0,-63,13.514,1.092)
    spike(entrance,5.217*s,13.567,0,1.193,4.748,slate,street)
  }
  entrance(kit.spandrel,m.stone,0,4.563,.873,4.621,7.557,1.746,slate,street)
  entrance(kit.archivolt,m.edge,0,4.563,1.121,4.621,7.557,.719,ash,street)
  block(entrance,0,12.781,0,11.857,.611,2.291,stone,street)
  cartouche(entrance,0,10.859,1.261,3.152)
  for(let j=0;j<3;j++){
    const v=-7.594*j
    for(const s of sides){
      pier(canopy,s*5.448,v,-62.875,16.433,1.162)
      spike(canopy,s*5.448,16.473,v,1.241,6.179,slate,street)
      canopy(kit.pennon,m.plain,0,14.89,v+s*.461,4.682,1.682,2.492,damask,street,s<0?PI:0)
      canopy(kit.sun,metal,0,15.672,v+s*.59,.812,.761,2.434,gold,street,s<0?PI:0)
    }
    block(canopy,0,16.574,v,11.559,.626,1.149,stone,street)
    if(j!==2)block(canopy,0,16.998,v-3.797,10.391,.377,7.642,oxblood,street,m.plain)
  }
  for(const s of sides)for(const z of [-979.929,-987.482,-995.082]){
    const p=face(-83.6+s*5.127,z,-s*PI/2)
    pier(p,0,0,-63,15.441,1.073)
    p(kit.abacus,metal,0,15.442,0,.818,.716,.818,brass,street)
    p(cap,m.glow,0,16.817,0,.431,1.726,.431,ice,street)
    spike(p,0,17.207,0,.611,1.669,slate,street)
  }
  const turn=face(-106.4,-1048.8)
  for(const [u,y] of [[-4.866,10.631],[8.067,15.059]]){
    for(const s of sides){
      pier(turn,u,s*5.462,-63,y+3.241,1.292)
      spike(turn,u,y+3.302,s*5.462,1.413,5.969,lead,street)
    }
    block(turn,u,y+3.329,0,1.693,.571,11.936,ash,street)
    for(const s of sides)turn(kit.pennon,m.plain,u+s*.522,y+1.282,0,4.677,2.047,2.651,damask,near,s*PI/2)
    turn(kit.crownMark,metal,u+.589,y+1.876,0,1.151,1.013,.332,gold,near,PI/2)
  }
  // Twin blades cast onto the duelling floor point to the westward turn.
  // All gold and enamel stays within the pavement relief allowance.
  const court=extent(254),duel=face(court.x,-1018.4,PI/2)
  duel(disc,m.edge,0,.016,0,10.31,10.31,1,night,119,0,-PI/2)
  for(const r of [10.381,8.952])duel(kit.dialRim,metal,0,.027,0,r,r,.157,r>10?brass:oxblood,119,0,-PI/2)
  for(const s of sides){
    const a=-s*.731,u=-5.11*s,v=5.718
    for(const g of [kit.brokenBlade,kit.bladeTip])duel(g,metal,u,.046+.007*s,v,5.032,15.341,.01,s>0?pearl:brass,near,a,-PI/2)
    duel(cube,metal,u,.047,v,4.464,.012,.441,gold,near,a)
    duel(kit.crownMark,metal,s*6.758,.044,.863,1.615,2.251,.016,s>0?gold:damask,near,0,-PI/2)
  }
  duel(kit.sun,m.glow,0,.064,0,1.342,1.81,.133,honey,near,0,-PI/2)
  const arena=face(-143.711,-1055.394)
  for(const s of sides){
    pier(arena,12.572*s,2.842,-63,40.23,3.427)
    spike(arena,12.572*s,40.499,2.842,3.899,17.217,s<0?lead:damask)
    pennant(arena,12.572*s,4.872,6.403,3.116,32.484,s<0?lead:damask)
    blade(arena,7.913*s,9.115,3.871+.926*s,16.741,39.441,1.724,s<0?brass:pearl,windowRange,0,0,true,s*.52)
    block(arena,s*7.921,9.562,4.241,7.811,.957,2.236,brass,street,metal)
  }
  block(arena,0,8.874,2.881,29.961,3.348,5.968,slate,roofline,m.stone)
  block(arena,0,20.465,2.58,1.538,3.127,6.962,brass,street,metal)
  cartouche(arena,0,16.477,6.268,8.44)

  // The three halls have different ceiling heights at their thresholds.
  // Seat the spandrels between the existing jambs, on the centre line of
  // the arch. A solid lintel closes the half-storey gap above each flight.
  const halls=gaolHalls
  for(const {cell,other,x,z,h,base} of layout.arches){
    const room=halls.find(id=>id===cell.id||id===other.id)
    if(!room)continue
    const a=face(x,z,extent(room).z>z?0:PI,(h+base)*.5)
    a(kit.spandrel,m.stone,0,.122,.179,2.596,5.928,.358,slate,street)
    for(const s of sides){
      block(a,3.483*s,4.445,0,.816,3.114,.449,slate,street,m.stone)
      a(kit.escutcheon,metal,3.187*s,3.699,.268,.441,1.577,.144,brass,near)
      a(kit.sun,m.glow,3.187*s,4.591,.279,.261,.431,.346,honey,near)
    }
    if(h===base)continue
    block(a,0,7.219,0,7.629,2.464,.714,slate,street,m.stone)
    for(const s of sides){
      a(kit.pennon,m.plain,0,6.744,.476*s,3.743,1.584,.941,room===155?oxblood:night,near,s<0?PI:0)
      block(a,0,8.193,.493*s,7.738,.184,.274,brass,near,metal)
    }
    cartouche(a,0,6.725,.627,1.538)
  }
  for(const {cell,other,x,z,nx,nz,h} of layout.walls){
    const id=halls.includes(cell.id)?cell.id:other?.id
    if(!halls.includes(id))continue
    const s=cell.id===id?-1:1,a=face(x,z,Math.atan2(s*nx,s*nz),h)
    if(id===272){
      a(kit.escutcheon,metal,0,.898,.354,1.092,3.722,.062,brass,near)
      a(kit.escutcheon,m.plain,0,1.031,.363,1.022,3.511,.031,night,near)
      a(kit.dialRim,metal,0,3.307,.371,.764,.764,.175,gold,near)
      a(kit.sun,m.glow,0,3.307,.373,.502,.738,.103,ice,near)
      block(a,0,2.11,.374,.127,1.728,.026,gold,near,metal)
      for(const y of [1.421,1.679])block(a,.179,y,.373,.392,.109,.026,brass,near,metal)
    }else{
      a(kit.pennon,m.plain,0,.446,.379,1.041,4.696,.369,id===155?night:damask,near)
      a(kit.crownMark,metal,0,3.21,.383,.793,.859,.043,gold,near)
      a(kit.sun,metal,0,2.399,.384,.363,1.199,.059,brass,near)
      block(a,0,5.134,.389,2.489,.113,.181,brass,near,metal)
      if(id===155)for(const s of sides){
        a(kit.leftPinion,metal,s*.066,1.785,.369,.528,1.61,.031,stone,close,s<0?0:PI,0,.369)
      }
    }
  }
  // Tailored, pleated valances alternate with the existing ceiling lamps.
  // A narrow gold runner leads to the door in the west aisle of Red Veil.
  for(const id of halls){
    const {x,z,h,w,d}=extent(id),p=face(x,z,0,h)
    const width=id===155?1.873:id===251?4.643:6.917
    for(const s of sides){
      const u=width*s
      block(p,u,.016,0,.108,.021,d-7.65,brass,near,metal)
      block(p,u+s*.401,.012,0,.629,.019,d-7.653,id===251?damask:lead,near,m.plain)
    }
    const count=Math.round(d/7.6)
    for(let i=1;i<count;i++){
      const v=7.6*i-d*.5
      block(p,0,5.747,v,w-.501,.611,.754,night,near)
      block(p,0,5.416,v,w-.59,.116,.79,brass,near,metal)
      if(id===251){
        for(const s of sides){
          p(kit.pennon,m.plain,s*4.966,4.472,v+.281,2.341,1.209,3.847,damask,near)
          p(kit.pennon,m.plain,s*1.423,4.981,v+.146,1.461,.712,1.661,oxblood,near)
          p(kit.crownMark,metal,s*4.966,4.953,v+.312,.549,.404,.327,gold,near)
        }
      }else if(id===155){
        p(kit.pennon,m.plain,0,4.604,v+.141,3.49,1.101,1.864,oxblood,near)
        p(kit.sun,m.glow,0,5.184,v+.241,.309,.553,1.76,honey,near)
      }else{
        for(const s of sides)for(let k=0;k<3;k++){
          p(kit.grilleSpike,metal,s*(9.438-k*.925),4.523,v,1.48,1.932,1.526,brass,near)
        }
      }
    }
  }
  const seal=extent(272),vault=face(seal.x,seal.z,0,seal.h)
  for(const ceiling of [false,true]){
    const y=ceiling?5.264:.037,dir=ceiling?-1:1,rot=-dir*PI/2
    const r=ceiling?4.228:5.433
    vault(disc,m.plain,0,y,0,r,r,1,night,near,0,rot)
    vault(kit.dialRim,metal,0,y+dir*.022,0,r,r,.18,brass,near,0,rot)
    for(let j=0;j<16;j++){
      const a=j*PI/8
      vault(cube,j%4?metal:m.glow,sin(a)*r*.861,y+dir*.034,cos(a)*r*.861,.212,.012,j%4?.685:1.124,j%4?gold:honey,near,a)
    }
    vault(kit.crownMark,metal,0,y+dir*.037,-dir*.215,2.495,2.752,.022,gold,near,0,rot)
    vault(kit.sun,m.glow,0,y+dir*.037,dir*1.263,1.313,1.851,.132,ice,near,0,rot)
    if(!ceiling)for(const s of sides){
      vault(kit.dialRim,metal,3.21*s,.069,-1.116,.651,.651,.098,gold,close,0,-PI/2)
      block(vault,3.21*s,.069,.553,.161,.014,2.127,brass,close,metal)
      for(const z of [1.183,1.533])block(vault,3.021*s,.069,z,.441,.014,.173,gold,close,metal)
    }
  }
  for(const s of sides)block(vault,s*2.314,5.505,0,.292,.537,6.872,lead,near)
}
