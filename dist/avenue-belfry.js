import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,rings,tube,join} from './geometry.js'
import {span} from './area.js'
import {towerSite} from './avenue-plan.js'

const sides=[-1,1],outline=1210,profile=274,facade=112,close=46
const slate=0x39404f,iron=0x272e39,flint=0x626777,ash=0x939299,stone=0xc7bdae,ivory=0xe7dabc
const lead=0x283c43,verdigris=0x316662,jade=0x18716b,brass=0xb87539,gold=0xf3bb6c
const glass=new T.Color(1.34,.604,.213),lamp=new T.Color(3.12,1.358,.327),blue=new T.Color(.21,1.46,1.289)

// The two processions cross at the hour bell. Positive local Z is the front
// of a façade, positive X its right edge, and Y is relative to its sill.
export function belfry({layout,fitted,kit,m,put,cube,disc,cap,drum,lanterns}){
  const metal=m.bronze,edge=m.edge
  function front(x,y,z,r=0){
    const c=cos(r),s=sin(r)
    return (g,mat,u,t,v,w,h,d,tint,range=facade,turn=0,rx=0,rz=0)=>
      put(g,mat,x+u*c+v*s,y+t,z-u*s+v*c,w,h,d,tint,r+turn,rx,rz,range)
  }
  const world=front(0,0,0)
  const rooms=new Map()
  for(const q of layout.zones.values())if(q.id>=298&&q.id<=314||q.id>=231&&q.id<=248||q.id>=89&&q.id<=117){
    const w=q.d*span,d=q.w*span,{x,z}=q.cells[0]
    rooms.set(q.id,{x:x+(w-span)/2,z:z-(d-span)/2,y:q.height,w,d,cut:q.cells.some(c=>c.cut)})
  }
  const octagon=new T.CylinderGeometry(1,1,1,8).rotateY(PI/8)
  const hip=new T.CylinderGeometry(.28,.70711,1,4).rotateY(PI/4)
  const needle=rings([[0,.99],[.047,1],[.116,.844],[.391,.446],[.55,.33],[.673,.331],
    [.755,.217],[.942,.066],[1,.008]],8,8)
  const bell=new T.LatheGeometry([[0,1.324],[.226,1.284],[.318,1.17],[.486,.491],[.594,.281],
    [.896,.034],[.943,0],[1,0],[1,.093],[.938,.169],[.794,.29],[.672,.57],[.549,1.14],
    [.511,1.32],[.327,1.479],[.138,1.512],[0,1.524]].map(([r,y])=>new T.Vector2(r,y)),40)
  const clapper=rings([[0,.007],[.034,.424],[.173,.438],[.21,.301],[.513,.968],[.654,1],
    [.894,.82],[1,.224]],12,10)
  const rim=new T.TorusGeometry(1,.036,4,28)
  const band=new T.RingGeometry(.961,1.025,28)
  const lancetFace=new T.ShapeGeometry(new T.Shape().moveTo(-1,0).lineTo(1,0).lineTo(1,.62)
    .lineTo(.78,.787).lineTo(.422,.914).lineTo(0,1).lineTo(-.422,.914)
    .lineTo(-.78,.787).lineTo(-1,.62).closePath())
  const gearShape=new T.Shape()
  for(let i=0;i<96;i++){
    const a=i*tau/96,r=i%4<2?1:.881
    if(i)gearShape.lineTo(r*sin(a),r*cos(a))
    else gearShape.moveTo(0,r)
  }
  gearShape.closePath()
  gearShape.holes.push(new T.Path().absarc(0,0,.743,0,tau,false))
  const wheel=new T.ExtrudeGeometry(gearShape,{depth:1,bevelEnabled:false,curveSegments:16}).translate(0,0,-.5)
  const scroll=join(sides.map(s=>tube([[0,.163,0],[.262*s,.618,0],[.739*s,.574,0],
    [s,.163,0],[.843*s,-.183,0],[.474*s,-.114,0],[.488*s,.134,0],[.667*s,.189,0]],.067,5,20)))

  function gear(p,x,y,z,r,range=facade){
    p(wheel,metal,x,y,z,r,r,.167*r,brass,range)
    p(band,metal,x,y,z+.087*r,.83*r,.83*r,.474*r,gold,range)
    for(let i=0;i<4;i++)p(cube,metal,x,y,z,1.618*r,.067*r,.132*r,gold,range,0,0,i*PI/4)
    p(octagon,metal,x,y,z+.066*r,.298*r,.21*r,.298*r,verdigris,range,0,PI/2)
    p(kit.sun,m.glow,x,y,z+.183*r,.183*r,.264*r,.097*r,glass,range)
  }
  function lancet(p,u,y,v,w,h,luminous=true){
    p(lancetFace,m.plain,u,y,v+.124,w,h,.274,iron,profile)
    p(kit.archivolt,edge,u,y,v+.376,w,h,.449,stone,77)
    p(kit.tracery,metal,u,y,v+.266,w,h,.147,brass,36)
    for(const s of sides)p(lancetFace,luminous?m.glow:m.plain,u+s*.27*w,y+.071*h,v+.182,
      .148*w,.522*h,.122,luminous?glass:jade,facade)
    p(kit.trefoil,m.glow,u,y,v+.211,w,h,.09,luminous?glass:blue,close)
    p(cube,edge,u,y-.108,v+.176,w*2.45,.29,.96,ash,facade)
  }
  function colours(p,x,y,z,r,h){
    p(kit.pennon,m.plain,x,y,z,r,h,.87,jade,facade)
    p(cube,metal,x,y+h,z,2.48*r,.167,.167,gold)
    for(const s of sides)p(cube,metal,x+.91*r*s,y+.57*h,z+.106,.063*r,.85*h,.092,gold,close)
    p(band,metal,x,y+.721*h,z+.148,.58*r,.58*r,.951,gold)
    p(kit.sun,metal,x,y+.721*h,z+.19,.384*r,.493*r,.27,gold,close)
    p(cube,metal,x,y+.51*h,z+.16,.079*r,.418*h,.082,gold)
    p(disc,metal,x,y+.308*h,z+.18,.273*r,.273*r,1,gold)
  }
  function finial(p,u,y,v,r,h,tint=verdigris,range=profile){
    if(h<7){
      p(cap,m.plain,u,y+h/2,v,r,h,r,tint,range)
      p(octagon,metal,u,y+.054*h,v,r,.036*h,r,gold,98)
      return
    }
    p(needle,m.plain,u,y,v,r,h,r,tint,range)
    for(const [t,k] of [[.064,.991],[.656,.361]])p(octagon,metal,u,y+t*h,v,k*r,.031*h,k*r,gold,facade)
    p(kit.spire,metal,u,y+.956*h,v,.237*r,.097*h,.237*r,gold,facade)
  }

  // Octagonal watch houses, staggered roof levels and flared copper steeples.
  function turret(x,z,r,h,spire,tint=verdigris,bottom=-65){
    world(octagon,m.stone,x,(bottom+h)*.5,z,r,h-bottom,r,ash,outline)
    const stage=Math.min(15,r*1.737)
    for(const k of [-1.063,-.969,-.119,0]){
      const scale=k===0?1.128:1.037
      world(octagon,edge,x,h+stage*k,z,r*scale,stage*.071,r*scale,stone,profile)
    }
    for(let i=0;i<8;i++){
      const a=PI/4*i,p=front(x,h-stage,z,a)
      p(lancetFace,m.plain,0,stage*.09,.937*r,r*.193,.687*stage,.243,iron,profile)
      p(lancetFace,m.glow,0,.142*stage,.948*r,.084*r,.406*stage,.21,i%3?glass:blue,profile)
      p(kit.archivolt,edge,0,stage*.09,.986*r,r*.193,.687*stage,.387,ivory,close)
      p(kit.clusteredPier,edge,.338*r,-.156*stage,.914*r,.05*r,1.14*stage,.05*r,stone,68)
    }
    finial(world,x,h+.121,z,r*1.15,spire,tint,outline)
  }
  function house(x,z,w,d,h,r=0,tint=lead){
    const p=front(x,0,z,r),v=d/2,n=Math.max(2,Math.round(w/7.9)),pitch=w/n
    p(cube,m.stone,0,(h-65)/2,0,w,h+65,d,ash,outline)
    p(hip,m.plain,0,h+d*.248,0,w+2.4,d*.502,d+2.4,tint,outline)
    p(cube,edge,0,h+d*.498,0,.401*w+.879,.55,.401*d+.87,flint,profile)
    for(const y of [-21,-4,h*.41,h-14,h-1.77,h-.22]){
      p(cube,edge,0,y,0,w+1.29,.79,d+1.29,stone,profile)
      if(y>2)p(cube,metal,0,y+.469,v+.524,w+.38,.157,.293,brass,facade)
    }
    for(let i=0;i<n;i++){
      const a=(i+.5)*pitch-w/2
      lancet(p,a,h-12.45,v,pitch*.248,9.32,i%3!==1)
      if(h>33)lancet(p,a,4.5,v,pitch*.278,Math.min(14,h-22),i%2===0)
      if(i%2)colours(p,a,h-21.82,v+.91,1.26,6.69)
    }
    for(let i=0;i<=n;i++){
      const a=(i/n-.5)*w
      p(kit.plinth,m.stone,a,-65,v+.635,1.263,h+64.1,1.568,stone,profile)
      p(kit.clusteredPier,edge,a,h-14,v+.927,.532,13.71,.556,ivory,facade)
      p(cube,edge,a,h-.478,v+.686,1.674,1.026,1.782,stone,facade)
      finial(p,a,h,v+.79,.958,i%2?3.84:5.04,tint)
    }
  }

  // Each leaf bears on a pair of piers. The outer ribs meet the thin deck at
  // its actual underside, which is lower wherever a flight cuts into the slab.
  for(const id of [94,98,102,107,234,245,298,300,302,307,310,240]){
    const {x,y,z,w,d,cut}=rooms.get(id),n=Math.max(w,d),width=Math.min(w,d)
    const p=front(x,y-(cut?5.97:1.83),z,w>d?0:PI/2),run=n*.414,h=n*.669,bottom=-66-y
    p(kit.spandrel,m.stone,0,-h,width*.451,run,h*.935,width*.902,ash,outline)
    for(const k of [-1,0,1]){
      const v=k*.231*width
      p(kit.archivolt,edge,0,-h,v+width*.058,run*.971,.951*h,.116*width,stone,profile)
    }
    for(const s of sides){
      const u=s*.454*n
      p(kit.plinth,m.stone,u,bottom,0,n*.045,-bottom,width*.491,flint,outline)
      for(const t of [-h,-h*.577,-1.59])p(cube,edge,u,t,0,n*.113,.96,width*1.081,stone,profile)
      p(kit.archivolt,edge,0,-h,s*width*.503,run,.96*h,1.31,ivory,profile,s<0?PI:0)
      p(kit.giltRib,metal,0,-h,s*width*.518,run*.968,.945*h,.268,brass,facade,s<0?PI:0)
      p(cube,edge,0,-.575,s*width*.487,n,1.24,.804,slate,profile)
      p(cube,metal,0,-.15,s*width*.539,n,.191,.141,brass,facade)
      const notch=id===310&&s<0?span:0
      if(cut)p(cube,m.stone,-notch/2,2.135,s*(width*.5-.341),n-notch,4.24,.66,flint,profile)
    }
  }

  // The clock curtain cuts off the distant dial at street height. From the
  // balcony above the barracks the same line of sight passes above its coping.
  function curtain(x,z,w,h,n){
    const pitch=w/n,p=front(x,0,z)
    for(let i=0;i<n;i++){
      const u=(i+.5)*pitch-w*.5
      p(kit.spandrel,m.stone,u,.12,1.027,pitch*.418,h*.715,2.056,ash,profile)
      for(const s of sides){
        p(kit.archivolt,edge,u,.166,s*1.211,pitch*.416,h*.689,.364,stone,facade,s<0?PI:0)
        p(kit.giltRib,metal,u,.153,s*1.261,pitch*.414,h*.683,.155,gold,close,s<0?PI:0)
      }
      if(i%2===0)gear(p,u,h*.861,1.146,h*.118)
      else colours(p,u,h*.357,1.339,pitch*.209,h*.559)
    }
    p(cube,m.stone,0,h*.855,0,w,h*.29,2.11,flint,profile)
    for(const a of [.728,.977])p(cube,edge,0,a*h,0,w+.34,.582,2.792,stone,profile)
    p(cube,edge,0,-1.024,1.19,w,2.074,4.671,flint,profile)
    for(let i=0;i<=n;i++){
      const u=i*pitch-w*.5
      p(kit.clusteredPier,edge,u,0,1.068,.658,h,.581,ivory,facade)
      p(kit.abacus,edge,u,h-.466,1.029,.96,.835,.944,stone,facade)
      p(kit.counterfort,m.stone,u,-3.1,-.948,.845,h+3.19,2.355,stone,profile)
      finial(p,u,h,1.01,.91,4.69)
    }
  }
  const meridian=rooms.get(300)
  curtain(meridian.x,-819.22,meridian.w-1.74,17.51,6)
  house(325.1,-834.83,32.8,14.8,47.84,0,verdigris)

  // The mouth, two lips, casting rings, shoulder and clapper are separate so
  // the giant bell reads both from the bridge and from directly underneath.
  function casting(p,u,y,v,k){
    p(bell,metal,u,y,v,k,k,k,tarnish,profile)
    for(const [t,r] of [[.053,1.006],[.153,.943],[.298,.819],[1.17,.559],[1.305,.524],[.228,.65]]){
      p(rim,metal,u,y+t*k,v,r*k,r*k,.783*k,gold,facade,0,PI/2)
    }
    p(drum,metal,u,y+.519*k,v,.048*k,1.72*k,.048*k,brass,facade)
    p(clapper,metal,u,y-.518*k,v,.163*k,.319*k,.163*k,gold,facade)
    for(let i=0;i<18;i++){
      const a=tau*i/18
      p(kit.sun,metal,u+.665*k*sin(a),y+.626*k,v+.665*k*cos(a),.076*k,.137*k,.205*k,gold,92,a,-.21)
    }
  }
  const tarnish=0x488578,bellX=274.88,bellZ=rooms.get(301).z
  const gate=front(bellX,0,bellZ,-PI/2)
  for(const s of sides){
    const u=s*21.329
    gate(cube,m.stone,u,-16.8,0,4.103,96.4,15.84,ash,outline)
    for(const t of [-41,-24,-1.59,4.2,15.2,26.6,30.45]){
      gate(cube,edge,u,t,0,4.427,.798,16.572,stone,profile)
    }
    for(const k of sides){
      gate(kit.clusteredPier,edge,u,0,k*8.08,1.461,31.7,1.339,ivory,profile)
      gate(kit.abacus,metal,u,14.233,k*8.08,1.88,1.461,1.69,brass,facade)
    }
    gate(kit.spandrel,m.stone,0,0,s*8.1,19.18,32.82,2.21,ash,outline,s<0?PI:0)
    gate(kit.archivolt,edge,0,0,s*8.52,19.087,32.088,1.42,ivory,profile,s<0?PI:0)
    gate(kit.giltRib,metal,0,0,s*8.61,18.97,31.932,.289,gold,profile,s<0?PI:0)
    gate(cube,edge,0,33.18,s*7.8,47.37,1.307,2.31,stone,outline)
    gate(scroll,metal,0,35.763,s*10.242,11.4,5.77,5.877,brass,facade)
    gear(front(bellX-s*10.484,36.772,bellZ,-s*PI/2),0,0,.49,3.863,profile)
    if(s<0)turret(bellX,bellZ-24.22,4.837,39,16.2)
    else for(const k of sides)turret(bellX+k*7.44,bellZ+23.28,3.97,33.89,12.36)
    for(const k of sides){
      gate(kit.flyer,edge,u,24.364,k*6.8,11.02,10.417,1.032,stone,profile,s>0?PI:0)
      gate(cube,metal,s*2.318,27.862,k*.941,.32,11.744,.332,brass,profile)
    }
    gate(cube,metal,s*14.21,23.01,7.128,7.649,.274,.274,brass,profile)
    for(const k of sides)gate(cube,metal,s*14.21+3.097*k,28.033,7.128,.194,10.283,.194,brass,facade)
    colours(gate,s*14.21,8.56,7.128,2.918,14.464)
  }
  gate(cube,m.stone,0,35.673,0,46.247,5.164,17.8,flint,outline)
  gate(hip,m.plain,0,42.8,0,47.286,9.911,19.429,verdigris,outline)
  gate(cube,edge,0,47.84,0,19.22,.9,8,stone,profile)
  for(const s of sides){
    gate(cube,metal,s*2.318,32.527,0,.942,1.363,15.183,brass,profile)
    gate(cube,metal,s*2.318,31.482,0,1.19,1.205,3.142,gold,facade)
    gate(cube,m.stone,s*9.893,35.91,9.562,1.169,1.773,1.469,flint,facade)
  }
  gate(cube,metal,0,22.36,0,12.268,.93,2.114,brass,profile)
  casting(gate,0,10.98,0,7.296)
  turret(bellX,bellZ,5.44,54.87,20.76,lead,43.51)

  // The Fifth Watch has a clock dormer over the actual entrance. Five peal
  // lines and their weights are visible from both the bridge and the hall.
  const barracks=rooms.get(299),west=front(barracks.x-barracks.w/2,0,barracks.z,-PI/2)
  west(cube,m.stone,0,9.773,-2.49,12.47,7.541,6.79,flint,profile)
  west(hip,m.plain,0,15.664,-2.51,13.53,4.276,7.78,jade,profile)
  for(const h of [6.247,13.454])west(cube,edge,0,h,-2.48,13.464,.542,7.679,stone,profile)
  west(disc,m.plain,0,9.83,1.008,3.373,3.373,1,iron,profile)
  gear(west,0,9.83,1.136,3.168)
  for(const s of sides){
    west(kit.clusteredPier,edge,s*6.066,6.32,.928,.648,7.231,.697,ivory)
    finial(west,s*6.066,13.525,.928,.933,5.1)
    colours(west,s*4.558,2.397,1.516,1.061,10.783)
    west(kit.archivolt,metal,0,0,.257,3.132+s*.159,6.476,.321,gold)
  }
  const seals=[299,306,313,238]
  for(const edge of layout.walls){
    const {cell,other,x,z,angle}=edge
    const t=seals.includes(cell.id)?cell:other&&seals.includes(other.id)?other:null
    if(!t||fitted?.(edge,t))continue
    const a=front(x,t.h,z,t===cell?angle:angle+PI)
    const n=(t.u+2*t.v+t.id)%4
    if(n===2)gear(a,0,3.96,.545,.932,32)
    else if(n===3)colours(a,0,2.338,.492,.824,3.223)
    else{
      const count=t.id===299?5:3
      a(cube,metal,0,5.199,.527,1.947,.179,.346,brass,42)
      for(let i=0;i<count;i++){
        const u=(i-(count-1)/2)*.347,h=2.311+.299*Math.abs(i-count/2)
        a(cube,metal,u,(h+5.199)/2,.522,.056,5.199-h,.067,gold,39)
        a(octagon,metal,u,h,.52,.129,.475,.132,brass,32)
        a(octagon,m.glow,u,h-.177,.522,.133,.061,.14,t.id===306?blue:glass,32)
      }
    }
  }
  // Chiming gables cover the otherwise blank cross walls. Their low ornaments
  // are recessed: the hall on the right opens on its leftmost bay.
  for(const id of [313,238]){
    const q=rooms.get(id),p=front(q.x,0,q.z+q.d/2),k=q.w/22.8
    const y=6.16+3.281*k
    p(disc,m.plain,0,y,.253,k*3.634,k*3.634,1,lead,profile)
    gear(p,0,y,.507,k*3.056)
    p(rim,metal,0,y,.433,3.481*k,3.481*k,1,gold)
    p(cube,edge,0,6.348,.173,q.w+.61,.48,.694,ash,profile)
    for(const s of sides){
      p(cube,metal,s*5.68*k,10.943*k+6.16*(1-k),.397,15.276*k,.229,.218,brass,facade,0,0,-.698*s)
      p(scroll,metal,s*4.981*k,7.812*k+6.16*(1-k),.537,1.788*k,2.33*k,1.411,brass,facade)
      p(kit.clusteredPier,edge,s*(q.w*.5-.619),2.22,.187,.733,5.37,.687,ivory,facade)
      finial(p,s*(q.w*.5-.619),7.497,.187,.791,3.376)
    }
  }
  const hall=front(364.8,0,-832.2)
  for(const x of [0,span]){
    hall(kit.ogive,m.plain,x,.516,.331,2.723,5.119,.223,iron,84)
    hall(kit.archivolt,metal,x,.56,.35,2.723,5.119,.268,brass,84)
    for(let i=-3;i<=3;i++){
      const h=4.103-.424*Math.abs(i)
      hall(lancetFace,m.glow,x+i*.633,1.028,.354,.137,h,.083,i?glass:blue,56)
    }
    hall(cube,edge,x,.47,.191,6.19,.19,.329,ash,54)
  }
  const keeper=front(190,13.44,-771.4,PI)
  keeper(cube,m.stone,0,4.937,0,span,2.124,.668,flint,94)
  for(const s of sides)keeper(cube,metal,s*1.958,4.884,.373,3.687,.087,.083,brass,49)
  gear(keeper,0,4.884,.428,.877,64)

  // The southern roof loop crosses two elevated bridges; the lower walk
  // follows silver bell wires back into the side door of the Notched Hall.
  const gallery=rooms.get(314),p=front(gallery.x,0,gallery.z)
  p(cube,m.stone,0,8.473,0,gallery.w,.764,9.67,flint,profile)
  p(hip,m.plain,0,10.675,0,gallery.w+.41,3.999,10.548,verdigris,profile)
  for(const s of sides){
    const v=s*4.66
    p(cube,m.stone,0,-31.753,v,gallery.w,63.6,1.654,flint,profile)
    p(cube,edge,0,7.734,v,gallery.w,.987,2.01,stone,profile)
    for(let i=-3;i<=3;i++){
      const u=i*span
      p(kit.spandrel,m.stone,u,0,v+.794,3.19,7.63,1.588,stone,profile)
      p(kit.archivolt,edge,u,0,v+s*.922,3.181,7.346,.538,ivory,facade,s<0?PI:0)
      for(let j=-2;j<=2;j++){
        const a=u+j*.837,h=3.849+.48*cos((i+j)*2.6)
        p(cube,metal,a,(h+7.937)/2,v,.047,7.937-h,.047,ivory,close)
        p(octagon,metal,a,h,v,.108,.955,.112,gold,close)
        p(octagon,m.glow,a,h-.486,v,.079,.14,.08,blue,close)
      }
    }
  }
  for(let i=-3;i<=3;i++){
    const u=i*span
    p(cube,edge,u,7.953,0,.354,.393,9.339,stone,facade)
    p(drum,metal,u,7.193,0,.61,1.371,.61,brass,close)
    p(drum,m.glow,u,6.42,0,.434,.283,.434,lamp,close)
    lanterns.push(V(gallery.x+u,6.11,gallery.z))
  }

  // Roofs recede behind the two advances. Keep the last three bays open to
  // the great tower, including the entire vertical cone above the Dial Span.
  for(const a of [
    [164,-844,33,17,29.7],[197,-850,32,24,46],[230,-870,34,25,63],
    [258,-872,26,26,39.4],[285,-884,31,32,47.7],[319,-890,39,53,61.6],
    [341,-878,31,15,37.46,PI/2],[402,-856,54,15,45.8,-PI/2],
    [408,-811,32,31,49.3,-PI/2],[422,-772,49,42,68.5,-PI/2],
    [352,-771,41,29,39.3,PI],[308,-736,44,31,33.8,PI],
    [258,-723,59,29,55.63,PI],[206,-734,45,23,36.68,PI],
    [165,-777,26.3,28,33.13,PI/2],[210,-783,22,13,22.74,PI]
  ])house(...a)
  for(const a of [
    [151,-836,5.16,28.7,14],[181,-840,6.64,38.2,19],[212,-840,5.98,54.61,24],
    [249,-855,7.27,57.9,24],[263,-881,9.28,80.9,31],[294,-864,6.66,48.4,17.6],
    [319,-880,8.67,76.3,27],[342,-887,6.08,48,20],[402,-884,7.76,64.8,21.4],
    [410,-839,7.76,82.5,27],[393,-807,6.93,57.1,28.41],[376,-763,8.16,66.7,28.4],
    [329,-776,4.76,47.52,17.4],[272,-733,6.052,72.4,21],[235,-738,5.32,58.3,15],
    [180,-759,4.72,36.4,18.28],[168,-796,6.42,28.43,11.7]
  ])turret(...a)
  const weight=front(386.58,0,-807,-PI/2)
  weight(kit.ogive,m.plain,0,1.263,.632,3.264,19.604,1.169,iron)
  weight(kit.archivolt,edge,0,1.256,.823,3.26,19.556,1.373,stone)
  weight(kit.giltRib,metal,0,1.254,.856,3.284,19.583,.481,gold)
  gear(weight,0,15.17,1.147,2.437)
  weight(cube,metal,0,9.914,.887,.294,10.462,.147,brass)
  weight(disc,metal,0,5.229,1.05,2.088,2.088,.194,brass)
  weight(rim,metal,0,5.229,1.086,1.834,1.834,.88,gold)
  weight(kit.sun,m.glow,0,5.229,1.174,1.115,1.694,.211,glass)

  // The southern parapet of the upper terrace carries a meridian armillary.
  // Its entire base lies on the far side of the guardrail.
  const court=rooms.get(303),lookout=rooms.get(308),clock=towerSite(layout,false)
  const sphere=front(lookout.x,lookout.y,lookout.z+lookout.d*.5+2.47,PI)
  sphere(octagon,m.stone,0,-43,0,2.53,89,2.48,flint,profile)
  for(const h of [-.589,.049,1.118])sphere(octagon,edge,0,h,0,2.478,.43,2.479,stone)
  sphere(kit.abacus,metal,0,1.368,0,1.863,.891,1.859,brass)
  sphere(octagon,metal,0,2.264,0,1.042,.489,1.042,gold)
  for(let i=0;i<4;i++){
    const r=4.498-i*.394
    sphere(rim,metal,0,6.704,0,r,r,r,i%2?brass:gold,facade,i*PI/4,i*.618)
  }
  sphere(octagon,metal,0,6.704,0,.096,12.273,.096,brass,facade,0,0,-.353)
  sphere(kit.sun,m.glow,0,6.704,0,1.631,2.338,.861,glass)
  const base=front(lookout.x,0,lookout.z-lookout.d/2,PI)
  for(let i=-2;i<=2;i++){
    const u=i*span
    base(kit.counterfort,m.stone,u,-65,-.324,1.053,87,2.308,ash,profile)
    base(kit.clusteredPier,edge,u,1.031,1.449,.617,21.434,.508,stone)
    if(i<2)lancet(base,u+span*.5,3.69,.311,2.69,14.674,i%2===0)
  }
  for(const s of sides){
    const u=s*6.077
    for(const r of [-PI/2,PI/2]){
      const face=front(lookout.x+sin(r)*lookout.w/2,lookout.y-4.48,-767.6,r)
      face(kit.clusteredPier,edge,u,-82,.966,.769,88.003,.792,stone)
      finial(face,u,6.003,.966,1.013,4.259)
      colours(face,u,1.048,1.813,.803,4.68)
    }
  }
  // Both switchbacks can be identified from below. Opposite drip bowls and
  // plummets flank the stair outside its side rails, clear of the landings.
  for(const id of [304,305,311,312]){
    const q=rooms.get(id),east=id>310
    for(const s of sides){
      const p=front(q.x+s*4.936,q.y,q.z,-s*PI/2)
      p(octagon,m.stone,0,-35,0,1.076,74,1.076,flint,profile)
      p(octagon,edge,0,1.871,0,1.077,.394,1.077,stone)
      for(const u of sides)for(const v of sides)p(cube,metal,u*.623,2.784,v*.49,.164,1.882,.164,brass)
      p(kit.abacus,edge,0,3.599,0,1.448,.776,1.232,stone)
      p(needle,m.plain,0,4.246,0,1.221,3.862,1.221,jade)
      p(cube,metal,0,1.354,.985,1.992,.171,.191,brass)
      if(east){
        p(cube,metal,0,2.819,1.058,.157,2.423,.168,gold)
        p(disc,metal,0,1.572,1.077,.938,.938,1,brass)
        p(kit.sun,m.glow,0,1.572,1.109,.512,.739,.12,glass)
      }else{
        p(kit.basin,metal,0,1.327,.312,.888,1.387,.849,brass,64)
        p(cube,m.glow,0,3.075,.971,.135,1.933,.139,blue,54)
      }
    }
  }
  // Metal inlays are kept under the tread tolerance. Interrupt the chain
  // before the top step of each flight, including the turn through bay 310.
  for(const id of [298,299,300,301,302,306,307,309,310,314]){
    const q=rooms.get(id),z=id<=302?-813.2:q.z,end=span/2
    const i0=id===306||id===307?end:0,i1=id===309||id===310?end:0
    const a=front(q.x+i0-i1,q.y,z),w=q.w-i0*2-i1*2
    for(const s of sides){
      // Stop at the rim of the eight-pointed bronze floor in the bell court.
      const length=id===301?w*.3:w
      for(const u of id===301?[-w*.35,w*.35]:[0]){
        a(cube,metal,u,.015,s*2.104,length,.018,.079,brass,76)
        a(cube,metal,u,.017,s*2.418,length,.021,.043,gold,48)
      }
    }
    for(let i=0;i<Math.round(w/span);i++){
      if(id===301&&i!==0&&i!==4)continue
      const u=(i+.5)*span-w*.5
      a(kit.sun,metal,u,.035,0,.958,.424,.212,gold,48,0,PI/2)
      if(i%2===0)a(band,metal,u,.031,0,1.291,1.291,.298,brass,59,0,-PI/2)
    }
  }
  for(const s of sides){
    const standard=front(380+24.22*s,0,-895.73)
    standard(octagon,m.stone,0,-27.96,0,2.21,75.6,2.21,ash,profile)
    for(const y of [.269,8.47,9.787])standard(octagon,edge,0,y,0,2.412,.417,2.414,stone)
    finial(standard,0,9.87,0,2.486,9.631)
    colours(standard,0,1.726,2.262,1.652,7.62)
  }
  for(const id of [305,311,312]){
    for(const t of layout.zones.get(id).cells)if(!t.cut){
      world(kit.sun,metal,t.x,t.h+.031,t.z,.491,.923,.116,gold,58,0,PI/2)
      for(const s of sides)world(cube,metal,t.x+s*2.104,t.h+.016,t.z,.079,.018,span,brass,56)
    }
  }
  // Twelve distinct constellations separate Zodiac Court from the high dial.
  // Each set of pinholes lies in its own brass bezel, between the hour marks.
  const charts=[
    [-4,1,-2,-1,1,0,3,3],[-3,3,0,-2,2,0,3,3],[0,3,-3,1,-1,-3,2,-3,3,1,0,3],
    [-4,0,-1,1,1,-1,0,-3,4,0],[3,1,2,3,-1,2,-2,-1,2,-3],[-4,-1,-2,1,0,0,1,-3,3,1],
    [-3,-2,-3,1,0,3,3,1,3,-2,-3,-2],[-2,3,-3,0,0,-2,3,-1,3,2,1,1],[-3,2,0,-3,3,2,-3,2],
    [-4,0,-1,2,2,1,3,-2,-1,-2,-1,2],[-3,-1,-2,1,0,0,1,2,3,-1],[-3,1,-1,-2,1,-1,3,2,0,0]
  ]
  for(const [i,points] of charts.entries()){
    const yaw=(i+.5)*tau/12
    const a=front(court.x+5.685*sin(yaw),0,court.z+5.685*cos(yaw),yaw)
    a(band,metal,0,.032,0,1.229,1.229,.1,brass,55,0,-PI/2)
    for(let j=0;j<points.length;j+=2){
      const x=points[j]*.242,z=points[j+1]*.242,r=j===0?.214:.119
      a(kit.sun,m.glow,x,.05,z,r,r*1.2,.124,j===0?blue:glass,38,0,PI/2)
      if(!j)continue
      const dx=points[j-2]*.242-x,dz=points[j-1]*.242-z
      a(cube,metal,x+dx*.5,.031,z+dz*.5,.043,.018,Math.hypot(dx,dz),gold,38,Math.atan2(dx,dz))
    }
  }
  // A sighting arm in the inlaid meridian dial points at the physical clock
  // even if the tower is later moved in the ward plan.
  for(const q of [court,lookout]){
    const a=front(q.x,q.y,q.z),r=q===court?12.46:10.728
    const yaw=Math.atan2(clock.x-q.x,clock.z-q.z)
    a(disc,edge,0,.011,0,r,r,1,slate,127,0,-PI/2)
    a(disc,edge,0,.016,0,r*.843,r*.843,1,lead,117,0,-PI/2)
    for(const k of [.944,.846,.623,.231])a(rim,metal,0,.027,0,r*k,r*k,.349,brass,131,0,PI/2)
    for(let i=0;i<48;i++){
      const t=i*tau/48,x=sin(t)*r,z=cos(t)*r,quarter=i%4===0
      a(cube,quarter?m.glow:metal,x*.744,.036,z*.744,quarter?.178:.065,.024,r*(quarter?.181:.078),quarter?glass:gold,91,t)
      if(quarter&&q===lookout)a(kit.sun,metal,x*.51,.046,z*.51,.337,1.028,.127,gold,89,t,PI/2)
    }
    a(cube,metal,0,.046,0,.19,.018,r*2,ivory,85)
    a(cube,metal,.381*r*sin(yaw),.052,.381*r*cos(yaw),.371,.027,.84*r,gold,111,yaw)
    a(kit.sun,m.glow,.831*r*sin(yaw),.074,.831*r*cos(yaw),.417,1.327,.13,blue,111,yaw,PI/2)
    a(kit.sun,metal,0,.067,0,1.57,2.967,.12,gold,111,0,PI/2)
  }
  // Follow the offset doorways, not the centres of the rooms. The first
  // quarter turn serves the Bell Vault. The reverse curves in the regiment
  // courtyard bring the hall's western exit onto the axis of the last bridge.
  const bend=new T.RingGeometry(.991,1.009,20,1,0,PI/2)
  const road=rooms.get(240),line=front(road.x,0,-901.17)
  for(const s of sides){
    const d=s*2.104
    world(cube,metal,190+d,.016,-804.59,.082,.018,12.97,brass,68)
    world(cube,metal,288.8-d,.016,-830.41,.082,.018,29.58,brass,68)
    world(bend,metal,294.8,.029,-845.2,6+d,6+d,1,brass,68,PI/2,-PI/2)
    world(cube,metal,297.5,.016,-851.2-d,5.4,.018,.082,brass,68)
    world(cube,metal,357.2-d,.016,-849.65,.082,.018,44.9,brass,68)
    world(bend,metal,363.2,.029,-872.1,6+d,6+d,1,brass,68,PI/2,-PI/2)
    world(cube,metal,368.6,.016,-878.1-d,10.8,.018,.082,brass,68)
    world(bend,metal,374,.029,-884.1,6-d,6-d,1,brass,68,-PI/2,-PI/2)
    line(cube,metal,d,.009,0,.141,.018,34.14,gold,108)
  }
  for(const [x,z] of [[190,-799.6],[288.8,-828.4],[288.8,-836],[357.2,-828.4],[357.2,-851.2],[357.2,-866.4]]){
    world(kit.sun,metal,x,.041,z,.464,1.135,.13,gold,51,0,PI/2)
  }
  for(let i=-8;i<=8;i++)line(cube,metal,0,.013,i*2.11,i%4?.866:2.66,.022,.106,brass,71)
  line(cube,metal,0,.025,0,.199,.022,34.14,gold,91)
  line(kit.sun,m.glow,0,.047,-14.463,.638,2.847,.152,blue,98,0,PI/2)
  foundry({layout,rooms,kit,m,cube,cap,disc,octagon,hip,needle,band,rim,lancetFace,front,world,gear})
}

// From Chime Street to the Quarter Hour. The furnaces stand in the plots
// beside the road; the cable run from both free pendulums remains open.
function foundry({layout,rooms,kit,m,cube,cap,disc,octagon,hip,needle,band,rim,lancetFace,front,world,gear}){
  const metal=m.bronze,stonework=m.stone,trim=m.edge
  const zinc=0xa3b8ce,black=0x252e41,night=0x1a3042,steel=0x526579,teal=0x225462
  const ice=new T.Color(.227,.59,.881),cold=new T.Color(.573,1.303,1.65)
  const embers=new T.Color(2.33,.566,.127)
  const bell=new T.LatheGeometry([[0,0],[1,0],[.998,.091],[.823,.277],[.656,.634],
    [.523,1.274],[.312,1.492],[0,1.524]].map(([r,y])=>new T.Vector2(r,y)),14)
  // Set out reinforced workshops against the outer curtain. Tall lancets
  // are single shaped faces; the braces and jambs appear at street range.
  function shop(x,z,w,d,h,angle=-PI/2,roof=night){
    const a=front(x,0,z,angle),v=d*.5,n=Math.max(2,Math.round(w/10.7)),bay=w/n
    a(cube,stonework,0,(h-65)/2,0,w,h+65,d,flint,524)
    a(hip,m.plain,0,h+d*.278,0,w+2,d*.558,d+2,roof,522)
    a(cube,trim,0,h+d*.554,0,w*.413,.613,d*.434,ash,226)
    for(const y of [-9.49,1.212,h*.527,h-.69])a(cube,trim,0,y,.28,w+1.215,.862,d+1.122,ash,219)
    for(let i=0;i<n;i++){
      const u=(i+.5)*bay-w/2,k=h*.392
      for(const t of [2.341,h*.563]){
        a(lancetFace,m.plain,u,t,v+.106,bay*.33,k,1,black,168)
        if(t>3)a(lancetFace,m.glow,u,t+.48,v+.159,bay*.066,k*.752,1,i%3===1?glass:ice,158)
        else{
          for(const s of sides)a(lancetFace,m.glow,u+s*bay*.083,t+.566,v+.176,bay*.045,k*.613,1,i%3?ice:teal,91)
          a(kit.archivolt,trim,u,t,v+.42,bay*.337,k,.41,zinc,55)
          a(band,metal,u,t+.77*k,v+.232,.735,.735,1,brass,46)
        }
      }
    }
    for(let i=0;i<=n;i++){
      const u=i*bay-w/2
      a(kit.plinth,stonework,u,-63,v+.636,1.112,h+63,1.579,ash,144)
      a(cube,trim,u,h-.42,v+.751,2.362,1.52,3.157,zinc,107)
      a(cap,m.plain,u,h+2.416,v+.794,1.042,5.012,1.042,roof,156)
      if(i%2===1)a(cube,metal,u,h*.272,v+2.081,.142,h*.446,.123,brass,57)
    }
  }
  function stack(x,z,r,h,spire,face=-PI/2){
    const a=front(x,0,z,face)
    a(octagon,stonework,0,(h-65)/2,0,r,h+65,r,ash,527)
    for(const y of [-5.3,3.41,h*.608,h-1.08])a(octagon,trim,0,y,0,1.089*r,.877,1.089*r,zinc,187)
    const rise=Math.min(.258*h,r*1.824)
    for(let j=-1;j<=1;j++){
      const t=face+j*PI/4,p=front(x,h-rise,z,t)
      p(lancetFace,m.plain,0,-.31,r*.929,r*.26,rise*.868,1,iron,145)
      p(lancetFace,m.glow,0,.238,r*.942,r*.073,rise*.647,1,j?ice:glass,137)
      if(r>5.4){
        const b=front(x,4.766,z,t)
        b(lancetFace,m.plain,0,0,r*.929,r*.274,9.331,1,night,99)
        b(lancetFace,m.glow,0,.532,r*.943,r*.077,6.346,1,j?teal:ice,78)
        b(cube,metal,0,.156,r*.958,r*.627,.125,.267,brass,45)
      }
    }
    if(spire){
      a(needle,m.plain,0,h-.42,0,r*1.138,spire,r*1.138,teal,521)
      for(const [u,k] of [[.046,1.137],[.644,.383]])a(octagon,metal,0,h+u*spire-.42,0,r*k,.423,r*k,brass,174)
    }else{
      a(octagon,metal,0,h-.17,0,r*1.043,1.233,r*1.043,lead,238)
      a(octagon,m.glow,0,h+.52,0,r*.921,.157,r*.921,ice,123)
      for(let i=0;i<8;i++){
        const t=i*PI/4
        a(cube,trim,.926*r*sin(t),h+1.024,.926*r*cos(t),r*.441,2.416,r*.241,ash,214,t)
      }
    }
  }
  for(const a of [
    [105,-69,53,16,24],[104,-113,34,18,41],[128,-151,36,14,47],
    [105,-193,39,16,28],[121,-233,42,23,48],[107,-265,35,24,36],
    [147,-317,74,20,54],[145,-375,29,14,31],[154,-422,64,20,57],
    [146,-472,36,16,43],[118,-504,39,19,35],[158,-541,47,16,58],
    [119,-573,31,19,38],[122,-613,44,22,64],[115,-646,33,16,38],
    [137,-686,41,24,49],[153,-723,27,16,39],[132,-784,21,14,34],[113,-852,58,22,54,0],
    [48,-244,29,16,38,PI/2],
    [66,-357,45,8,33,PI/2],[60,-482,51,13,49,PI/2],
    [53,-560,30,16,42,PI/2],[49,-617,69,18,62,PI/2],
    [36,-679,36,15,33,PI/2]
  ])shop(...a)
  for(const a of [
    [100.75,-47.3,5.8,31,12],[95,-92,4.73,34,0],[110,-113,5.4,54,14],
    [114,-166,4.6,46,0],[96,-189,5.31,38,14],[110,-223,4.721,46,0],
    [101,-254,6.3,49,19],[136,-286,7.64,67,22],[131,-332,4.07,37,0],
    [147,-391,5.9,65,0],[148,-447,6.217,67,23],[133,-484,5.623,48,15],
    [98,-492,5.607,43,17],[112,-582,5.64,56,15],[114,-633,6.77,72,20],
    [125,-670,7.28,62,19],[135,-704,6.349,55,0],[95,-703,4.366,28,0],
    [91,-827,5.37,38,14,0],[129,-843,5.727,63,17,0],
    [49,-230,4.87,26,13,PI/2],[63,-338,4.54,41,0,PI/2],[60,-449,5.643,55,18,PI/2],
    [52,-544,4.782,48,0,PI/2],[62,-589,6.735,62,14,PI/2],[62,-646,6.32,49,17,PI/2]
  ])stack(...a)

  // Toothed lintels run round the outside of the masonry. Their lowest
  // teeth hang well above the roof walk as well as the ground-level lane.
  const rack=new T.Shape().moveTo(1,0)
  for(let i=0;i<=80;i++){
    const t=PI*i/80,r=i%4<2?1:.911
    rack.lineTo(r*cos(t),r*sin(t))
  }
  rack.absarc(0,0,.802,PI,0,true).closePath()
  const teeth=new T.ExtrudeGeometry(rack,{depth:.174,bevelEnabled:false,curveSegments:22})
  const inset=new T.RingGeometry(.831,.855,36,1,0,PI)
  function portal(x,z,r,h,hammer=false){
    const a=front(x,0,z)
    a(kit.spandrel,stonework,0,0,1.658,r,h,3.316,ash,214)
    a(cube,trim,0,h*1.064,0,2*r+6.293,.823,4.283,stone,249)
    a(hip,m.plain,0,h*1.074+1.697,0,2*r+6.363,3.55,4.732,night,243)
    for(const s of sides){
      const u=(r+1.609)*s
      a(octagon,stonework,u,(h-61)/2,0,1.653,h+69,1.826,ash,281)
      for(const t of [.67,h*.434,h+3.396])a(octagon,trim,u,t,0,1.944,.785,2.033,zinc,129)
      a(needle,m.plain,u,h+3.52,0,1.939,h*.444,2.311,teal,229)
      for(const k of sides){
        a(kit.clusteredPier,trim,u,0,k*1.376,.727,h+3.47,.794,zinc,93)
        a(cube,metal,u,h*.232,k*2.119,.216,h*.381,.189,brass,82)
      }
      a(kit.archivolt,trim,0,0,s*1.863,r,.989*h,.494,zinc,121,s<0?PI:0)
      if(!hammer){
        a(teeth,metal,0,h*.421,s*1.937,r*1.159,h*.63,1.913,brass,119,s<0?PI:0)
        a(inset,metal,0,h*.421,s*2.289,r*1.159,h*.63,1,gold,92,s<0?PI:0)
        gear(front(x,0,z+s*2.337,s<0?PI:0),0,h*1.044,.239,2.339,95)
      }
    }
    if(hammer){
      a(cube,metal,0,h*.873,0,1.097,h*.439,1.134,brass,143)
      a(octagon,metal,0,h*.57,0,2.931,4.023,2.941,lead,153)
      for(const t of [-1,1])a(octagon,metal,0,h*.57+t*1.879,0,3.254,.611,3.254,brass,144)
      for(const s of sides){
        a(kit.sun,m.glow,0,h*.57,s*2.779,1.151,1.352,.325,ice,67,s<0?PI:0)
        a(cube,metal,2.27*s,h*.765,0,.219,h*.353,.238,gold,71)
      }
    }
  }
  portal(79.8,-60.97,8.167,15.08)
  portal(87.4,-346.4,8.219,20.81)
  portal(83.6,-596.2,11.865,21.01,true)
  portal(110.2,-712.9,8.3,20.14)
  portal(106.4,-785.7,11.991,23.06)

  // Two cast-iron half moulds open to reveal the inner pattern. A pair of
  // tongs and a slotted crosshead carry the load on the outside of the yard.
  const section=[[.71,0],[1,0],[1.017,.12],[.85,.314],[.759,.53],
    [.605,1.244],[.513,1.414],[.264,1.571],[0,1.592],[0,1.407],[.312,1.319],
    [.478,.821],[.71,0]]
  const contour=s=>section.map(([r,y])=>new T.Vector2(s*r,y))
  const shell=new T.LatheGeometry(contour(1),18,.104,PI-.208)
  const leftCut=new T.ShapeGeometry(new T.Shape(contour(1)))
  const rightCut=new T.ShapeGeometry(new T.Shape(contour(-1)))
  const lip=new T.TorusGeometry(1,.031,4,17,PI-.208)
  function mould(x,z,r,hot){
    const a=front(x,0,z,-PI/2)
    a(octagon,stonework,0,-31.49,0,r*1.336,67,r*1.237,flint,226)
    a(octagon,trim,0,1.622,0,r*1.417,.83,r*1.351,ash,128)
    a(octagon,metal,0,2.061,0,r*1.214,.41,r*1.221,brass,127)
    a(bell,m.glow,0,2.201,0,.65*r,.913*r,.65*r,hot?embers:ice,144)
    for(const s of sides){
      const u=s*.041*r,turn=s<0?PI:0
      a(shell,metal,u,2.171,0,r,r,r,hot?0x4a746d:0x4f6275,162,turn)
      a(leftCut,metal,u,2.171,0,r,r,r,lead,118,turn-PI/2+.104)
      a(rightCut,metal,u,2.171,0,r,r,r,lead,118,turn-PI/2-.104)
      for(const [t,k] of [[.082,1.032],[.541,.771],[1.18,.642],[1.312,.584]]){
        a(lip,metal,u,2.171+t*r,0,k*r,k*r,.785*r,hot?brass:zinc,77,s<0?PI*.5+.104:-PI*.5+.104,-PI/2)
      }
      const b=s*1.365*r
      a(kit.plinth,stonework,b,-65,0,1.23,66+r*2.204,1.711,ash,183)
      a(cube,metal,b,r*.947,1.663,.251,r*1.876,.297,brass,123)
      a(cube,metal,.423*s*r,2.224+r*1.736,0,.313,.735*r,.398,brass,134)
      a(octagon,metal,b,r*2.264,0,1.515,.983,1.482,brass,103)
      a(cap,m.plain,b,r*2.26+2.976,0,1.798,5.302,1.787,teal,173)
    }
    for(const [t,k] of [[.082,1.032],[.541,.771],[1.18,.642]]){
      a(cube,metal,0,2.171+t*r,k*r,.417*r,.066*r,.073*r,hot?brass:zinc,83)
      for(const s of sides)a(octagon,metal,s*.159*r,2.171+t*r,(k+.051)*r,.036*r,.057*r,.036*r,lead,54,0,PI/2)
    }
    a(cube,trim,0,r*2.141,0,3.19*r,1.371,2.418,steel,188)
    gear(a,0,r*2.14,1.511,r*.287,119)
  }
  mould(107.86,-151.6,8.42,true)
  mould(115.54,-295.226,7.16,false)
  mould(144.55,-750.8,7.82,false)

  const chimes=front(93.7,0,-53.2,-PI/2)
  chimes(cube,stonework,0,-23,0,9.33,84,4.38,ash,164)
  chimes(hip,m.plain,0,20.773,0,10.336,3.916,5.238,teal,158)
  for(const y of [.778,15.916,18.993])chimes(cube,trim,0,y,0,10.133,.486,5.383,zinc,125)
  chimes(lancetFace,m.plain,0,1.247,2.27,4.129,13.572,.164,night,82)
  chimes(kit.archivolt,trim,0,1.247,2.557,4.151,13.572,.537,stone,108)
  for(let i=-1;i<=1;i++){
    const u=i*2.323,y=i?6.743:3.984
    chimes(cube,metal,u,(y+14.41)/2,2.799,.152,14.41-y,.148,brass,97)
    chimes(bell,metal,u,y,2.814,1.541,1.795,1.416,teal,101)
    chimes(rim,metal,u,y+.113,2.814,1.568,1.467,.753,brass,74,0,PI/2)
    chimes(octagon,m.glow,u,y-.081,2.816,.236,.608,.236,ice,72)
  }

  // The eight workshops share a 15.2 m gable. Real door and stair openings
  // choose the blank bay, so no ornament is ever laid across a passage.
  const shops=[90,95,100,106,109,112,232,247]
  for(const id of shops){
    const q=rooms.get(id),chime=id===90||id===95||id===112
    for(const s of sides){
      const z=q.z+s*q.d*.5,a=front(q.x,q.y,z,s<0?PI:0)
      const raised=layout.arches.some(e=>Math.abs(e.z-z)<.1&&e.h>q.y&&(e.cell.id===id||e.other.id===id))
      if(!raised)a(cube,trim,0,6.133,.173,15.346,.316,.618,zinc,114)
      for(const u of sides){
        a(cube,metal,u*3.285,9.772,.292,8.753,.152,.148,brass,95,0,0,-u*.701)
        if(!raised)a(kit.clusteredPier,trim,u*7.023,2.429,.311,.404,5.061,.513,zinc,72)
        else a(octagon,trim,u*7.023,6.987,.277,.724,.753,.784,zinc,81)
        a(cap,m.plain,u*7.023,8.739,.295,.716,3.045,.709,teal,81)
        if(raised)continue
        const x=q.x+u*s*span*.5
        const wall=layout.walls.find(e=>Math.abs(e.z-z)<.1&&Math.abs(e.x-x)<.1&&(e.cell.id===id||e.other?.id===id))
        if(!wall?.other)continue
        const b=u*span*.5
        a(lancetFace,m.plain,b,.561,.326,2.695,5.108,.143,night,88)
        a(kit.archivolt,trim,b,.523,.356,2.712,5.121,.273,zinc,61)
        for(let i=-2;i<=2;i++){
          a(lancetFace,m.glow,b+.797*i,1.017,.343,.146,3.925-.637*Math.abs(i),.064,i===0&&chime?glass:ice,61)
        }
        a(cube,metal,b,.729,.212,5.566,.115,.292,brass,73)
      }
      a(disc,m.plain,0,8.734,.257,2.219,2.219,1,night,108)
      a(band,metal,0,8.734,.281,2.215,2.215,1,zinc,87)
      if(chime){
        a(bell,metal,0,7.413,.577,1.734,1.798,1.08,teal,101)
        for(const [t,k] of [[7.511,1.736],[9.647,.898]])a(rim,metal,0,t,.581,k,k*.639,.983,brass,64,0,PI/2)
        a(kit.sun,m.glow,0,8.532,1.327,.391,.627,.257,cold,61)
        a(octagon,metal,0,7.101,.76,.262,.736,.262,brass,61)
      }else if(id===100){
        a(kit.moon,metal,0,8.618,.434,1.675,1.722,.87,brass,96)
        a(kit.star,m.glow,.577,8.946,.522,.451,.631,.25,cold,94)
      }else if(id===109){
        for(const k of sides){
          a(cube,metal,0,8.753+k*1.347,.462,2.732,.178,.243,brass,78)
          a(cap,m.glow,0,8.754+k*.616,.395,.967,1.247,.173,ice,78,0,0,k>0?PI:0)
        }
      }else gear(a,0,8.618,.58,1.964,81)
    }
    // Casting hoists, chart cages and counterweights are fastened to the
    // ceiling beams, no lower than 2.9 m above the room floor.
    const {cells}=layout.zones.get(id)
    for(let i=0;i<cells.length;i+=4){
      const t=cells[i+1]||cells[i],a=front(t.x,q.y,t.z)
      if(t.cut)continue
      a(cube,trim,0,5.708,0,4.694,.193,.574,ash,43)
      for(const s of sides)a(cube,metal,s*.786,5.069,0,.055,1.307,.053,brass,43)
      a(cube,metal,0,4.432,0,2.093,.179,.297,brass,42)
      if(chime){
        a(bell,metal,0,3.221,0,.809,.812,.808,teal,32)
        a(band,metal,0,3.213,0,.825,.824,1,zinc,33,0,PI/2)
        a(octagon,metal,0,3.152,0,.124,.347,.124,brass,29)
      }else if(id===100){
        for(const k of [-1,1])a(rim,metal,0,3.854,0,1.375,.635,.786,brass,36,k*.748,.589)
        a(kit.sun,m.glow,0,3.816,0,.443,.561,.179,ice,39)
      }else{
        a(kit.star,m.glow,0,3.811,.087,.447,.695,.224,ice,38)
        a(band,metal,0,3.791,.092,.627,.627,.66,brass,41)
      }
    }
  }

  // Mint Square looks across Seal Bridge to a die press, and the high spur
  // terminates in a moon-phase instrument. Keep both outside the parapets.
  function instrument(x,z,yaw,moon){
    const a=front(x,0,z,yaw)
    a(cube,stonework,0,-20.28,0,18.412,89.341,4.03,flint,214)
    a(hip,m.plain,0,27.304,0,19.778,6.227,5.527,night,191)
    for(const h of [1.347,3.147,22.467,24.236])a(cube,trim,0,h,0,19.639,1.027,5.147,stone,129)
    for(const s of sides){
      a(kit.clusteredPier,trim,s*8.94,-63,1.877,1.42,89,1.459,zinc,112)
      a(needle,m.plain,s*8.94,25.753,1.876,1.981,8.794,1.983,teal,184)
      a(cube,metal,s*7.211,10.174,2.319,.175,16.048,.247,brass,96)
    }
    a(disc,m.plain,0,12.81,2.113,7.047,7.047,1,black,164)
    if(moon){
      for(const k of [7.116,5.467,4.299])a(band,metal,0,12.81,2.286,k,k,1,zinc,114)
      for(let i=0;i<12;i++){
        const t=i*PI/6,u=6.261*sin(t),v=12.81+6.261*cos(t)
        a(disc,m.glow,u,v,2.37,.591,.591,1,ice,94)
        if(i)a(disc,m.plain,u+.647*sin(i*PI/6),v,2.403,.59,.59,1,black,94)
      }
      a(kit.moon,metal,0,12.81,2.477,3.556,3.618,1.123,zinc,129)
      a(kit.star,m.glow,.866,13.836,2.577,1.283,1.747,.371,cold,101)
    }else{
      gear(a,0,12.81,2.698,6.627,124)
      a(octagon,stonework,0,-32.031,2.632,5.37,65.534,3.851,steel,124)
      a(octagon,metal,0,5.622,2.586,1.635,8.767,1.632,lead,123)
      for(const h of [1.178,3.518])a(octagon,metal,0,h,2.758,4.711,1.437,3.359,brass,99)
      a(octagon,m.glow,0,2.131,2.761,3.928,.127,2.814,embers,72)
    }
  }
  instrument(103.697,-220.4,-PI/2,false)
  instrument(139.2,-543.4,-PI/2,true)

  // External supports for the four bearings sit below the moving frames.
  // No new overhead structure intrudes into the brake's two cable sweeps.
  for(const z of [-387.6,-425.6])for(const s of sides){
    const x=87.4+s*8.62
    world(octagon,stonework,x,-33.146,z,1.647,62.634,1.91,steel,181)
    for(const y of [-2.324,-10.288,-20.891])world(octagon,trim,x,y,z,1.916,.893,2.329,zinc,146)
  }
  // Wall-mounted service bays against the cable walk, slag stair, snow ramp
  // and old engine room. These recesses occupy the edge of the raised slab.
  for(const [x,z,r,y,h,n] of [
    [64.6,-167.2,PI/2,0,8.96,3],[64.6,-190,PI/2,0,4.48,3],
    [117.8,-330.6,-PI/2,0,8.96,3],[117.8,-361,-PI/2,0,13.44,4],
    [102.6,-760,PI/2,0,8.96,3],[110.2,-786.6,PI/2,0,4.48,4]
  ]){
    const p=front(x,y,z,r)
    for(let i=0;i<n;i++){
      const u=span*(i-(n-1)/2),k=h*.728
      p(lancetFace,m.plain,u,.507,.363,2.631,k,1,iron,82)
      p(kit.archivolt,trim,u,.51,.378,2.682,k,.281,zinc,59)
      for(const s of sides)p(lancetFace,m.glow,u+s*.646,.83,.369,.186,k*.561,1,ice,51)
      p(band,metal,u,.698+k*.68,.374,.445,.445,1,brass,46)
    }
  }
  // Survey marks curve around the moulds. They stop before the first swing
  // and resume on the far landing, leaving the playable danger sills alone.
  for(const [x,z,u,v] of [
    [76,-53.2,76,-220.4],[34.2,-220.4,76,-220.4],[68.4,-220.4,68.4,-283.34],
    [83.6,-300.2,83.6,-365.32],[76,-453.19,76,-539.6],[76,-539.6,132.5,-539.6],
    [83.6,-539.6,83.6,-608],[83.6,-608,76,-608],[76,-608,76,-623.2],
    [76,-623.2,83.6,-623.2],[83.6,-623.2,83.6,-683.8],[83.6,-683.8,106.4,-683.8],
    [106.4,-683.8,106.4,-760],[106.4,-760,114,-760],[114,-760,114,-813.2],
    [114,-813.2,133,-813.2]
  ]){
    const p=front((x+u)/2,0,(z+v)/2,x===u?0:PI/2),length=Math.hypot(u-x,v-z)
    const count=Math.max(1,Math.round(length/span))
    for(let i=0;i<count;i++){
      const step=length/count,t=(i+.5)*step-length/2
      for(const s of sides)p(cube,metal,s*1.908,.016,t,.084,.017,step-.186,brass,68)
      p(cube,metal,0,.018,t,.532,.02,.065,zinc,51)
      if(i%3===0)p(kit.sun,metal,0,.037,t,.341,.672,.141,zinc,62,0,-PI/2)
    }
  }
  for(const id of [104,105,106,107,108,109,110,111,112,113,114,115,116,241,242,243,244,245,246,247,248]){
    for(const t of layout.zones.get(id).cells){
      if(t.cut||id===107&&t.z< -416)continue
      const p=front(t.x,t.h,t.z,[104,110,115,241,245,246].includes(id)?PI/2:0)
      p(kit.sun,metal,0,.038,0,.373,1.145,.13,zinc,52,0,-PI/2)
      for(const s of sides)p(cube,metal,s*1.784,.017,0,.07,.024,7.39,brass,48)
    }
  }
  // The adjoining courts have their own full-width inlays in marquetry.
  {
    const {x,z}=rooms.get(103),p=front(x,0,z)
    p(disc,trim,0,.031,0,3.52,3.52,1,night,94,0,-PI/2)
    for(const r of [3.371,2.984])p(band,metal,0,.043,0,r,r,.34,brass,91,0,-PI/2)
    for(let i=0;i<8;i++){
      const angle=i*PI/4
      p(cube,metal,2.234*sin(angle),.052,2.234*cos(angle),.114,.021,.917,zinc,51,angle)
    }
    p(kit.sun,metal,0,.066,0,1.121,1.927,.098,zinc,62,0,-PI/2)
  }
}
