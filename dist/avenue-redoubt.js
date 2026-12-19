import * as T from './vendor/three.js'
import {towerSite} from './avenue-plan.js'
import {V,PI,cos,sin} from './geometry.js'

// The cliff fort shares the court's masonry kit. Only exterior walls receive
// buttresses; the two sail spans form one open arch over the ravine.
const sides=[-1,1],far=1130,landmark=257,range=142,near=68
const flint=0x575663,slate=0x424651,iron=0x37303d,rock=0x948786,stone=0xb7a798,bone=0xe0ceae
const scarlet=0x982236,damask=0x661e37,bronze=0xa86436,gold=0xf6b75d,jade=0x397467
const fire=new T.Color(3.83,1.038,.126),sun=new T.Color(1.613,.682,.18)
const starlight=new T.Color(.478,1.995,2.107),ruby=new T.Color(1.607,.17,.066)

export function redoubt({layout,kit,put,m,box,cube,disc,cap,drum,lanterns}){
  const metal=m.bronze
  const height=id=>layout.zones.get(id).height
  const crag=new T.DodecahedronGeometry(1,0)
  function face(x,y,z,angle=0){
    const ax=cos(angle),az=sin(angle)
    return (g,mat,u,h,v,w,l,d,c,show=range,r=0,rx=0,rz=0)=>
      put(g,mat,x+u*ax+v*az,y+h,z-u*az+v*ax,w,l,d,c,angle+r,rx,rz,show)
  }
  const world=face(0,0,0)
  function wall(x,z,w,d,h,c=flint,bottom=-62){
    box(x,(h+bottom)*.5,z,w,h-bottom,d,m.stone,c,0,far)
  }
  function tooth(p,u,y,v,r,h,c=slate,show=range){
    p(cap,m.edge,u,y+h*.478,v,r,h*.956,r,c,show,PI/8)
    p(cap,metal,u,y+h*.92,v,r*.151,h*.16,r*.151,gold,show,PI/8)
  }
  function banner(p,u,y,v,r,h,c=scarlet,show=range){
    p(kit.pennon,m.plain,u,y,v,r,h,1,c,show)
    p(cube,metal,u,y+h,v,2.47*r,.162,.214,bronze,show)
    p(kit.crownMark,metal,u,y+h*.594,v+.167,r*.7,r*.72,.182,gold,show)
    p(kit.sun,metal,u,y+h*.452,v+.17,r*.346,h*.155,.513,gold,show)
  }
  function bay(p,u,y,v,w,h,show=range){
    p(kit.slit,m.plain,u,y,v,w,h,.418,iron,show)
    p(kit.slit,m.glow,u,y+.11*h,v+.069,w*.265,h*.661,.131,sun,show)
    p(kit.lancetHood,m.edge,u,y+.675*h,v+.247,w*1.11,.356*h,.593,stone,near)
    p(cube,m.edge,u,y,v+.039,2.32*w,.287,.733,bone,near)
  }
  function plinth(x,z,h,r,bottom=-62){
    const p=face(x,0,z)
    const small=r<4
    p(small?kit.plinth:kit.cornerShaft,m.stone,0,bottom,0,r,h-bottom,r,flint,far,small?0:PI/8)
    p(small?kit.plinth:kit.abacus,m.edge,0,h-r*.322,0,r*1.092,r*.352,r*1.092,stone,range,small?0:PI/8)
    p(drum,metal,0,h-.017,0,r*1.041,.132,r*1.041,bronze,range)
  }
  function tower(x,z,h,r,roof,tint=damask,bottom=-62){
    const belt=h-r*1.914
    plinth(x,z,belt,r,bottom)
    const p=face(x,0,z)
    p(kit.cornerShaft,m.stone,0,belt,0,r*.86,h-belt,r*.86,rock,far,PI/8)
    p(kit.abacus,m.edge,0,h-.393,0,r*.975,.824,r*.975,stone,range,PI/8)
    p(kit.pinnacle,m.plain,0,h+.331,0,r*1.07,roof,r*1.07,tint,far,PI/8)
    p(cap,metal,0,h+.62,0,r*1.107,.883,r*1.107,brassTone,range,PI/8)
    p(cap,metal,0,h+roof*.987,0,r*.114,roof*.246,r*.114,gold,far)
    if(h>89&&bottom<0){
      p(drum,m.edge,0,belt-31,0,r*.981,1.14,r*.981,rock)
      p(drum,m.edge,0,belt-33.27,0,r*.95,.58,r*.95,bone)
    }
    for(let i=0;i<8;i++){
      const a=i*PI/4,q=face(x,0,z,a),k=r*.773
      const show=i<3?(h>118?far:308):range
      q(kit.slit,m.plain,0,belt+.768,k,r*.169,r*1.191,.322,iron,show)
      q(kit.slit,m.glow,0,belt+.966,k+.096,r*.076,r*.983,.136,i%3?sun:ruby,show)
      if(i%2)continue
      const foot=Math.max(bottom,belt-23)
      q(kit.clusteredPier,m.edge,0,foot,.866*r,.419,belt+.22-foot,.466,stone,96)
      if(bottom<belt-25&&r>5.1)q(kit.counterfort,m.stone,0,belt-25,r*.711,.915,15.184,r*.464,ash,92)
      tooth(q,0,belt+.111,.978*r,r*.123,r*1.146,slate)
    }
  }
  const ash=0x827e80,brassTone=0xc78143

  // Every stone in the lower talus extends to the bedrock plane. The rough
  // shoulders break up the dark rectangular room cores seen from the causeway.
  function ridge(x,z,w,d,h){
    const y=(h-62)*.5
    world(crag,m.stone,x,y,z,w,(h+62)*.536,d,flint,far)
    for(let i=0;i<8;i++){
      const a=i*2.399,k=.643+.074*sin(i*19.1)
      const px=x+w*k*sin(a),pz=z+d*k*cos(a),top=h-w*(.085+.262*(1+sin(i*2.12)))
      world(crag,m.stone,px,(top-62)*.5,pz,w*.392,(top+62)*.536,d*.391,i%2?slate:ash,far,a*.109)
    }
  }
  for(const rock of [
    [-262,-476,32,49,36],[-263,-539,28,62,82],[-254,-599,39,45,92],[-248,-661,34,47,53],
    [-242,-720,33,36,28],[-208,-446,26,18,31],[-198,-493,17,19,31],[-191,-566,16,16,77],
    [-179,-518,18,9,26],[-174,-627,21,12,46],[-185,-670,21,13,27],[-169,-709,16,11,12],
    [-167,-541,19,19,48],[-163,-562,18,21,34],[-159,-597,14,23,39],
    [-178,-460,17,32,14],[-163,-650,16,15,23],[-175,-692,19,15,20]
  ])ridge(...rock)

  for(const {cell,other,x,h,z,nx,nz} of layout.walls){
    if(other||cell.id<157||cell.id>191||cell.id===167||cell.id===168)continue
    const p=face(x,h,z,Math.atan2(nx,nz))
    const j=cell.u+cell.v*3
    p(cube,m.edge,0,-1.367,.219,7.456,.827,1.171,stone,range)
    if(j%3===1){
      if(h<40)p(kit.plinth,m.stone,0,-h-62,1.102,1.276,h+60.292,1.267,rock,181)
      else p(kit.counterfort,m.stone,0,-h-62,.175,1.992,h+60.292,3.415,rock,194)
      p(cube,m.edge,0,-2.227,.959,2.488,.636,2.487,bone,range)
    }else{
      const low=h<22?7.43:12.56
      bay(p,0,-low,.628,1.318,low-2.374,nx+nz>0?landmark:range)
      p(cube,m.edge,0,-low-.62,.288,7.576,.461,1.382,stone,range)
      if(h>45){
        p(kit.clusteredPier,m.edge,2.834,-low-26,.311,.519,low+24,.686,ash,range)
        if(j%4===0)banner(p,0,-low-15,.562,1.526,13.482,damask)
      }
    }
  }

  // Buttress galleries at the foot of the highest switchback. The iron hoist
  // has two decorated exterior walls and a completely clear east slot.
  for(const [x,z,count,h] of [[-163.4,-551,6,46.163],[-148.2,-570,3,38.629],[-148.2,-608,3,48.34]]){
    const p=face(x,0,z,PI/2)
    const width=count*7.6
    wall(x-7.499,z,14.996,width-.132,h,slate)
    for(const y of [h-2.329,h]){
      p(cube,m.edge,0,y,.448,width,.688,2.334,stone)
    }
    for(let j=0;j<count;j++){
      const u=(j+.5)*7.6-width/2
      p(kit.plinth,m.stone,u,-62,.72,1.882,h+61.921,2.176,ash,284)
      p(kit.plinth,m.edge,u,h-.883,.731,2.151,.937,2.687,bone)
      tooth(p,u,h,.96,2.225,6.132,j%2?iron:damask)
    }
  }
  for(const s of sides){
    const p=face(-136.8,0,-589+7.6*s,s<0?PI:0)
    for(const y of [17.721,19.42,57.823,60.189,72.82,86.644,88.071]){
      p(cube,m.edge,0,y,.255,22.728,.862,2.39,rock,263)
      if(y>60)p(cube,metal,0,y+.491,.884,22.711,.143,1.422,brassTone)
    }
    for(const d of sides){
      p(kit.counterfort,m.stone,9.122*d,-62,.59,2.222,149.42,4.746,ash,268)
      for(const y of [17.681,59.73,86.945]){
        p(kit.plinth,m.edge,9.122*d,y,1.759,2.235,1.23,2.536,bone)
      }
      for(const y of [61.422,74.038])bay(p,4.784*d,y,.841,1.696,10.682,landmark)
      p(kit.clusteredPier,m.edge,6.552*d,19.05,1.316,.583,38.101,.582,stone)
    }
    p(kit.ogive,m.plain,0,20.736,.689,6.342,35.017,1.466,iron,landmark)
    p(kit.archivolt,m.edge,0,20.736,1.073,6.342,35.017,.857,stone,landmark)
    p(kit.dialRim,metal,0,43.57,1.189,4.116,4.116,1.01,gold,landmark)
    p(kit.sun,m.glow,0,43.57,1.21,3.674,5.679,.867,sun,landmark)
    banner(p,0,61.558,1.601,2.922,25.602,damask,landmark)
  }

  // The high bailey is an irregular group of keeps around two courts,
  // with a lower seaward curtain rather than an uninterrupted row of stairs.
  function curtain(x,z,w,d,h,facing,n){
    wall(x,z,w,d,h,ash)
    const p=face(x,h,z,facing),front=facing? w*.5:d*.5,length=facing?d:w
    for(const y of [-23.4,-13.7,-1.69,-.279])p(cube,m.edge,0,y,front+.36,length,.894,1.428,stone,far)
    for(let i=0;i<n;i++){
      const u=length*((i+.5)/n-.5)
      bay(p,u,-12.738,front+.17,1.631,9.806)
      p(kit.counterfort,m.stone,u+length/(2*n),-h-62,front,1.43,h+60.5,4.17,rock,264)
      p(cube,m.edge,u,.992,front-.795,length/n*.623,2.149,2.157,stone,far)
      if(i%2)banner(p,u,-32.742,front+.986,1.881,16.965)
    }
  }
  curtain(-249.6,-568.8,25.6,76.4,82.84,PI/2,8)
  curtain(-198.5,-567.7,39,21.51,86.24,0,5)
  curtain(-195.3,-569.9,30.4,26.8,83.38,PI/2,3)
  curtain(-228.4,-614.7,20.3,38.7,68.48,PI/2,4)
  for(const args of [
    [-241.8,-526,76.71,8.27,23],[-246.3,-561,102.5,10.34,27.64,iron],
    [-245.2,-602,95.39,9.385,25.27],[-222.9,-584,130.3,8.54,39.11,iron],
    [-217.9,-561.8,96.83,7.116,21.628],[-194.53,-568.8,137.18,9.134,43.98],
    [-183.68,-568.67,97.34,5.006,13.52,iron],[-216.15,-614.04,87.371,5.546,21.82],
    [-227.62,-653.5,74.232,8.411,18.661],[-211.4,-703.9,43.818,7.18,21.221,iron]
  ])tower(...args)
  // Three turrets climb the beacon tower. Their shafts are socketed into its
  // lower gallery and share the bevels of the gate and the bridge abutments.
  for(const [a,h,spire] of [[.677,124,24.4],[-.775,130,28.1],[2.508,118,18.3]]){
    const p=face(-194.53,0,-568.8,a),r=2.812
    p(kit.plinth,m.stone,0,81.96,7.713,r,h-81.96,r,ash,far)
    p(kit.abacus,m.edge,0,h-.983,7.713,r*1.12,1.375,r*1.12,stone,range,PI/8)
    p(cap,m.plain,0,h+spire/2,7.713,3.181,spire,3.181,iron,far)
    p(cap,metal,0,h+spire,7.713,.359,3.81,.359,gold,far)
    bay(p,0,h-9.87,10.439,1.167,7.91)
    banner(p,0,h-28.7,10.65,1.575,15.154)
  }

  function gate(x,y,z,angle,high){
    const p=face(x,y,z,angle),r=4.339
    for(const s of sides){
      const u=5.569*s
      p(kit.cornerShaft,m.stone,u,-y-62,0,1.482,y+high+62,1.462,ash,far,PI/8)
      p(kit.abacus,m.edge,u,high-.524,0,1.608,.991,1.652,bone,range,PI/8)
      tooth(p,u,high+.267,0,1.886,high*.589,damask,far)
      p(kit.clusteredPier,m.edge,u,.223,1.271,.364,high*.658,.339,stone)
      p(kit.pennon,m.plain,u,high*.377,1.792,.928,high*.558,.69,scarlet)
    }
    p(kit.spandrel,m.stone,0,0,.788,r,high,1.576,rock,far)
    for(const s of sides){
      p(kit.archivolt,m.edge,0,0,s*1.21,r,high,.579,ivoryStone,range,s<0?PI:0)
      p(kit.giltRib,metal,0,0,s*1.319,r*1.042,high*1.012,.119,gold,range,s<0?PI:0)
      p(kit.sun,metal,0,high,s*1.571,.791,1.462,1.494,gold,range)
    }
  }
  const ivoryStone=0xcdbda6
  // Exterior flank buttresses meet above the mouth of the sail bridge.
  const span=face(-193.8,0,-532)
  span(kit.spandrel,m.stone,0,10.412,3.413,13.185,47.665,6.826,ash,far)
  for(const s of sides){
    span(kit.archivolt,m.edge,0,10.412,3.737*s,13.185,47.665,.487,stone,far,s<0?PI:0)
    span(kit.giltRib,metal,0,10.412,3.902*s,13.456,47.873,.301,brassTone,landmark,s<0?PI:0)
    wall(-193.8+14.556*s,-532,3.625,7.15,12.428,flint)
    span(cube,m.edge,0,60.969,3.639*s,31.628,.819,.82,bone,far)
    banner(span,5.893*s,45.236,4.036,2.615,15.793,scarlet,landmark)
  }
  wall(-186.2,-532,15.04,7.295,65.772,rock,61.277)
  for(const x of [-206.1,-181.8])for(const z of [-538.138,-525.862]){
    plinth(x,z,68.096,1.917)
    const p=face(x,68.096,z)
    p(kit.clusteredPier,m.edge,0,0,0,.667,9.181,.667,bone,landmark)
    tooth(p,0,9.096,0,.816,3.819,scarlet,landmark)
    p(kit.sun,m.glow,0,7.87,.712,.766,1.472,.734,sun)
  }
  const crossing=face(-181.8,71.417,-532,-PI/2)
  crossing(kit.archivolt,metal,0,0,.32,5.672,9.138,.64,bronze,landmark)
  crossing(kit.sun,m.glow,0,9.391,-.18,1.128,2.024,10.8,sun,landmark)
  for(const s of sides){
    crossing(kit.giltRib,metal,0,0,.364*s,5.688,9.166,.094,gold,range,s<0?PI:0)
    banner(crossing,6.138*s,1.013,.816,1.185,5.761)
  }

  // A signal that can be identified from either side of a switchback.
  function beacon(x,y,z,r,base=-62){
    plinth(x,z,y,r,base)
    const p=face(x,y,z)
    p(kit.abacus,metal,0,0,0,r*.881,r*.631,r*.881,bronze,landmark)
    for(let i=-2;i<=2;i++){
      const h=i===0?1.738:1.133+.461*sin(i*4.15)
      p(cap,m.glow,i*r*.214,r*(.618+h*.46),0,r*.214,h*r,r*.212,i%2?ruby:fire,landmark,0,0,-i*.131)
    }
    p(drum,metal,0,.653*r,0,.927*r,.237*r,.927*r,gold,landmark)
    lanterns.push(V(x,y+1.018*r,z))
  }
  function lances(x,y,z,a,bottom=-62){
    const p=face(x,y,z,a)
    plinth(x,z,y,2.711,bottom)
    for(const i of [-1,0,1]){
      const h=i?7.632+i*1.184:12.846
      p(drum,metal,i*1.36,h/2,0,.168,h,.168,bronze,range)
      p(kit.brokenBlade,metal,i*1.36,h-.103,.117,1.984,3.897,.222,gold,range)
      p(cube,metal,i*1.36,h-.152,0,1.028,.181,.214,gold)
    }
    banner(p,0,3.776,.296,1.291,6.562)
  }
  function wings(x,y,z,angle,pair,broken=false){
    const p=face(x,y,z,angle)
    const show=pair&&!broken?landmark:range
    plinth(x,z,y,2.613)
    p(kit.clusteredPier,m.edge,0,0,0,1.194,4.227,1.194,rock,show)
    p(kit.abacus,metal,0,3.622,0,1.911,.731,1.916,bronze,show,PI/8)
    for(const s of pair?sides:[-1])for(let i=0;i<3;i++){
      const folded=broken&&s===1
      const a=-s*((folded?1.26:.345)+i*.39),length=(10.118-i*1.611)*(folded?.683:1)
      p(s<0?kit.leftPinion:kit.pinion,metal,s*.641,4.057,-i*.223,1.299,length,1.941,bronze,show,0,0,a)
      p(s<0?kit.leftPinionFace:kit.pinionFace,metal,s*.641,4.057,.084-i*.223,1.299,length,1.941,broken?damask:jade,near,0,0,a)
      p(s<0?kit.leftRachis:kit.rachis,metal,s*.641,4.057,.099-i*.223,1.299,length,1.941,gold,104,0,0,a)
    }
    if(pair){
      p(kit.helm,metal,0,5.788,.14,1.011,1.25,1.245,iron,show)
      p(kit.cheek,metal,0,4.156,.23,1.003,1.035,1.212,jade,show)
      p(kit.visorSlit,m.glow,0,5.613,.368,1.087,1.19,1.174,broken?ruby:fire,range)
      p(kit.crest,metal,0,5.916,.034,1.084,1.546,1.69,brassTone,range,PI/2)
    }else{
      p(kit.escutcheon,metal,0,2.941,1.302,1.735,4.235,.628,bronze)
      p(kit.star,m.glow,0,5.323,1.43,.899,1.397,.37,sun)
    }
  }

  // Blade Steps to the beacon and the iron bastion. The south outlook stays open.
  wings(-182.12,height(157),-425.6,PI/2,false)
  curtain(-188.25,-443,9.2,25.31,37.616,PI/2,3)
  banner(face(-183.65,25.21,-438.61,PI/2),0,0,1.162,2.201,11.82)
  gate(-174.8,height(159),-453.13,0,12.419)
  lances(-174.8,height(160),-486.42,0)
  for(const s of sides)plinth(-186.96+s*3.19,-462.661,39.713+s*1.374,2.991)
  beacon(-201.4,59.73,-475,3.546,height(162)+5.848)
  tower(-230.1,-479.65,59.471,4.567,15.103,iron)
  banner(face(-225.833,48.72,-479.65,PI/2),0,0,.58,1.682,9.393)
  plinth(-227.42,-496.73,62.273,2.712)
  banner(face(-225.34,52.86,-496.73,PI/2),0,0,.762,1.493,9.113)
  gate(-220.4,height(165),-514.882,0,13.337)
  lances(-216.6,height(166)+12.873,-532,0,height(166)+5.79)
  world(kit.flyer,m.stone,-164.063,53.41,-530.331,9.568,19.16,3.338,stone,far)
  wings(-154.518,height(169),-532,-PI/2,true)

  // A rank of bronze windpipes announces the final ascent. The central
  // Starfall compass points at the high keep. Nothing rises into the view cone.
  world(kit.flyer,m.stone,-164.372,62.664,-550.54,17.241,15.175,2.92,rock,far)
  plinth(-147.191,-552,79.23,2.512)
  const horns=face(-147.191,79.23,-552,-PI/2)
  for(let i=-2;i<=2;i++){
    const h=5.699+i*1.066
    horns(drum,metal,i*.764,h/2,0,.237,h,.237,bronze,landmark)
    for(const y of [2.781,h-.23]){
      horns(drum,metal,i*.764,y,0,.289,.352,.289,jade,near)
      horns(drum,metal,i*.764,y+.153,0,.321,.087,.321,gold,near)
    }
    horns(kit.trumpet,metal,i*.764,h-.158,0,1.221,1.783,1.221,gold,near,0,.321)
  }
  horns(cube,metal,0,2.781,-.187,3.714,.192,.245,gold,near)
  horns(cube,metal,0,5.467,-.176,5.308,.212,.239,bronze,near,0,0,Math.atan2(1.066,.764))
  horns(kit.escutcheon,metal,0,1.293,.385,.828,1.973,.464,bronze,near)
  horns(kit.sun,m.glow,0,2.544,.421,.513,.583,.417,sun,near)
  const cx=-163.4,cz=-589,{x:keepX,z:keepZ}=towerSite(layout,true)
  const court=face(cx,height(172),cz,Math.atan2(cx-keepX,cz-keepZ))
  court(disc,m.edge,0,.014,0,6.481,6.481,1,jade,landmark,0,-PI/2)
  for(const r of [6.432,4.641,1.841])court(kit.dialRim,metal,0,.029,0,r,r,.176,brassTone,landmark,0,PI/2)
  for(let i=0;i<16;i++){
    const a=i*PI/8
    court(cube,i%4?metal:m.glow,5.238*sin(a),.044,5.238*cos(a),.116,.022,i%4?.638:1.447,i%4?gold:starlight,near,a)
  }
  court(kit.star,metal,0,.058,0,4.36,4.43,.269,gold,landmark,0,-PI/2)
  court(kit.sun,m.glow,0,.078,0,.914,2.704,.138,starlight,near,0,-PI/2)
  court(kit.crownMark,m.glow,0,.079,-4.207,1.043,1.376,.024,starlight,near,0,-PI/2)
  for(const x of [-182.44,-146.769])beacon(x,height(172)+1.047,-608.117,2.343)
  tower(-181.59,-612.82,104.22,3.85,14.477,damask)
  lances(-186.2,height(173),-608.191,0)
  tower(-201.4,-596.6,99.89,5.193,17.699,iron,height(174)+5.789)

  // Return along the raven wall. The bell weights and the moon niche face
  // opposite bends, followed by the chain room and the winged gargoyle.
  tower(-212.81,-628.7,84.568,3.113,8.65,iron)
  banner(face(-209.914,70.828,-628.7,PI/2),0,0,.357,1.28,11.38)
  for(const s of sides)beacon(-193.8+6.8*s,84.19,-646,1.841,height(177)+5.75)
  const pulley=face(-145.923,height(179),-646,-PI/2)
  plinth(-145.923,-646,height(179),1.688)
  pulley(kit.clusteredPier,m.edge,0,0,0,.651,7.254,.724,ash)
  pulley(kit.ratchet,metal,0,6.362,1.022,3.617,3.617,3.215,brassTone)
  for(const s of sides){
    pulley(drum,metal,s*1.268,4.466,1.103,.102,4.831,.102,bronze)
    pulley(kit.ferrule,metal,s*1.268,1.815,1.103,.367,1.687,.367,gold)
  }
  plinth(-161.658,-659.38,height(180),3.09)
  const moon=face(-161.658,height(180),-659.38,PI/2)
  moon(kit.ogive,m.stone,0,0,0,2.76,10.374,1.841,slate)
  moon(kit.archivolt,m.edge,0,0,.386,2.716,10.447,.704,stone)
  moon(kit.moon,m.glow,0,5.163,.618,1.82,1.82,.654,starlight)
  lances(-161.282,height(181),-674.625,PI/2)
  beacon(-155.8,57.123,-687.8,2.462,height(182)+5.79)
  // From the lower postern the magazine is a forty-metre cliff. A hanging
  // cog between two illuminated slits marks the same room seen from below.
  const weight=face(-155.8,0,-695.4,PI)
  weight(kit.plinth,m.stone,0,-62,.551,7.533,93.021,.838,ash,213)
  for(const y of [3.068,4.381,28.429,30.781]){
    weight(cube,m.edge,0,y,1.227,15.117,.634,1.697,stone)
  }
  weight(kit.ogive,m.plain,0,4.74,1.512,3.986,22.628,.643,iron)
  weight(kit.archivolt,m.edge,0,4.74,1.859,3.986,22.628,.733,bone)
  weight(kit.ratchet,metal,0,13.261,2.181,6.408,6.408,6.313,brassTone,near)
  weight(drum,metal,0,13.261,2.216,.499,1.523,.499,bronze,near,0,PI/2)
  weight(kit.sun,m.glow,0,13.261,3.027,1.084,2.174,.809,sun,near)
  weight(cube,metal,0,21.848,1.993,5.983,.524,.973,brassTone,near)
  for(const s of sides){
    bay(weight,5.897*s,6.293,1.551,1.129,17.519)
    weight(drum,metal,1.841*s,18.325,2.049,.178,7.657,.178,bronze,near)
    for(let i=0;i<4;i++)weight(cube,metal,1.841*s,15.638+1.582*i,2.069,.48,.323,.51,gold,near)
  }
  wings(-197.65,height(184),-691.6,PI/2,true,true)
  gate(-190,height(186),-719.64,0,11.489)
  const north=id=>Math.min(...layout.zones.get(id).cells.map(t=>t.z))
  const turn=north(187)
  tower(-199.741,turn-6.329,height(187)+6.48,5.21,15.977)
  banner(face(-198.181,height(187)-4.84,turn-1.39,.314),0,0,0,1.803,10.824)
  lances(-161.735,height(189),north(189)-7.654,0)

  // The short spears cross in silhouette above the last eastbound landing.
  const endZ=north(190)-6.328
  const end=face(-146.892,height(190),endZ,-PI/3)
  plinth(-146.892,endZ,height(190),2.114)
  end(kit.clusteredPier,m.edge,0,0,0,.883,4.843,.883,slate)
  end(kit.escutcheon,metal,0,.415,1.18,1.647,4.602,.531,bronze)
  end(kit.escutcheon,metal,0,.814,1.24,1.422,4.077,.151,jade)
  end(kit.crownMark,metal,0,2.776,1.438,1.154,1.654,.302,gold)
  end(kit.sun,m.glow,0,2.196,1.454,.466,.828,.451,fire)
  for(const s of sides){
    const a=s*.529
    end(drum,metal,-sin(a)*.74,3.86,.446,.137,7.953,.137,bronze,range,0,0,a)
    const u=-sin(a)*4.667,y=3.86+cos(a)*3.925
    end(kit.brokenBlade,metal,u,y,.516,1.83,2.172,.153,gold,range,0,0,a)
    if(s===1)end(kit.bladeTip,metal,u+.215*sin(a),y-.215*cos(a),.514,1.83,2.172,.153,gold,range,0,0,a)
  }
}
