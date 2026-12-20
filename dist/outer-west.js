import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,grid,rings,join,random,tube} from './geometry.js'
import {windOrgan} from './outer-wind.js'

const sides=[-1,1],far=934,mid=349,near=129
const bone=0xe2d7c4,ash=0xb3adb0,stone=0x858490,slate=0x535764,basalt=0x383747
const night=0x222132,pearl=0xe6e2d7,ink=0x2a3449,iron=0x493e40,copper=0xa86d3e
const bronze=0xd8964b,gold=0xffda90,verdigris=0x47747d,blood=0x801c34
const lamp=new T.Color(2.94,1.17,.287),ice=new T.Color(.525,1.29,1.934),ruby=new T.Color(1.8,.114,.105)
const span=7.6

export function outerWest(parts){
  const {layout,put,box,m,kit,plane,cube,drum,cap,disc,lanterns}=parts
  const metal=m.bronze,rand=random(122101)
  const zone=id=>layout.zones.get(id)
  const H=id=>zone(id).height
  function centre(id){
    const {u,v,w,d,height}=zone(id)
    return [(v-46+(d-1)/2)*span,height,(1-u-(w-1)/2)*span]
  }
  const wire=new T.CylinderGeometry(1,1,1,6)
  function face(x,y,z,r=0){
    const c=cos(r),s=sin(r)
    return (g,mat,u,h,v,w,l,d,t,show=near,a=0,b=0,f=0)=>
      put(g===drum&&w<.16?wire:g,mat,x+u*c+v*s,y+h,z+v*c-u*s,w,l,d,t,r+a,b,f,show)
  }
  const place=face(0,0,0)
  const floor=(x,y,z,w,d,c,r=0,show=81)=>put(plane,metal,x,y,z,w,d,1,c,r,-PI/2,0,show)
  function ring(p,u,y,v,rad,tint=gold,r=0,show=near){
    p(kit.dialRim,metal,u,y,v,rad,rad,r?.167:Math.min(1.77,rad*.362),tint,show,0,r)
  }
  function plume(p,u,y,v,s,l,w,a,c=verdigris,show=near){
    p(s<0?kit.leftPinion:kit.pinion,metal,u,y,v,w,l,w*.909,c,show,0,0,a)
    p(s<0?kit.leftRachis:kit.rachis,metal,u,y,v+.056,w,l,w*.913,gold,Math.min(show,108),0,0,a)
  }
  function curl(p,u,y,v,s,w,l,c=bone){
    const r=s===1?0:PI
    p(kit.volute,m.edge,u,y,v,w,l,.214*w,c,174,r)
    p(kit.scrollFillet,metal,u,y,v+(s===1?.042:w*.218),w,l,.08,gold,83,r)
  }
  function drop(p,u,y,v,len,tint=lamp,scale=1){
    const r=.331*scale
    p(drum,metal,u,y-len/2,v,.034*scale,len,.034*scale,copper,91)
    p(kit.ferrule,metal,u,y-len+.46*scale,v,r,.191*scale,r,bronze,79)
    p(kit.garnet,m.glow,u,y-len-.424*scale,v,.729*r,.851*scale,.817*r,tint,111)
    for(const s of sides)p(cube,metal,u+s*.291*scale,y-len,v,.047*scale,scale,.068*scale,gold,78,0,0,-s*.235)
    p(kit.grilleSpike,metal,u,y-len-.913*scale,v,1.07*scale,scale,scale,bronze,68)
  }
  function point(p,u,y,v,r,h,c=ink,show=mid){
    p(kit.pinnacle,m.edge,u,y,v,r,h,r,c,show,PI/8)
    p(kit.abacus,metal,u,y,v,r*1.08,h*.066,r*1.08,bronze,near,PI/8)
    p(cap,metal,u,y+h,v,r*.141,h*.309,r*.141,gold,Math.min(332,show),PI/8)
  }
  function column(x,y,z,r,h,solid=true){
    if(solid)layout.block(x,z,r*1.18,r*1.18,h).layer=y
    const p=face(x,y,z)
    p(kit.clusteredPier,m.stone,0,0,0,r,h,r,ash,mid)
    for(const gap of [.018,.92]){
      const v=gap*h
      p(kit.abacus,m.edge,0,v,0,r*1.28,r*.71,r*1.28,bone,208,PI/8)
      p(drum,metal,0,v+r*.67,0,r*1.197,r*.164,r*1.197,bronze,91)
    }
    p(kit.plinth,m.edge,0,0,0,1.127*r,.464*r,1.127*r,stone,179)
  }
  function sight(p,u,y,v,w,h,tint=lamp,show=mid){
    p(kit.slit,m.plain,u,y,v,w,h,.31,night,show)
    p(kit.slit,m.glow,u,y+.128*h,v+.081,w*.568,h*.642,.089,tint,show)
    p(kit.archivolt,m.edge,u,y,v+.22,w,h,.437,bone,near)
    p(cube,m.edge,u,y,v+.15,2.27*w,.282,.522,ash,near)
    p(cube,metal,u,y+h*.371,v+.12,w*.114,.761*h,.123,iron,88)
    p(kit.trefoil,metal,u,y,v+.204,.972*w,h,.13,bronze,93)
  }
  function arch(p,w,h,d,c=stone,show=mid){
    p(kit.spandrel,m.stone,0,0,d,w,h,2*d,c,show)
    for(const s of sides){
      const r=s===1?0:PI
      p(kit.archivolt,m.edge,0,0,(d+.335)*s,w,h,.48,bone,show,r)
      p(kit.giltRib,metal,0,0,(d+.417)*s,w*.988,h*.993,.216,bronze,145,r)
      p(kit.sun,metal,0,h+.17,(d+.467)*s,.497,.838,.732,gold,near)
    }
  }

  // Under the crossing, seven roads and the cart tunnel run across the
  // grain of the bridge. Piers land in the empty slots between those roads.
  const deck=H(283),axis=-296.4
  function arcade(z,slots){
    for(let i=0;i<slots.length;i++){
      const x=slots[i]*span,p=face(x,deck,z)
      p(kit.cornerShaft,m.stone,0,-76,0,2.936,75.61,3.183,slate,483,PI/8)
      for(const h of [-38,-21,-6.2,-3.3]){
        p(kit.abacus,m.edge,0,h,0,3.353,1.07,3.606,ash,mid,PI/8)
      }
      for(const s of sides){
        p(kit.clusteredPier,m.edge,0,-58,3*s,1.024,56,.712,ash,mid)
        p(kit.plinth,m.edge,0,-3.422,3*s,1.389,1.616,1.424,bone,mid)
        p(kit.sun,metal,0,-5.427,3.619*s,.717,1.54,1.602,gold,175)
      }
      if(i===0)continue
      const end=slots[i-1]*span,len=x-end
      const high=Math.min(slots[i]===22?9:19,len*.431)
      const y=deck-1.69-high*1.07
      arch(face((x+end)*.5,y,z),len*.442,high,3.359,stone,471)
      for(const s of sides){
        box((x+end)*.5,deck-1.817,z+3.788*s,len,.54,.79,m.edge,ash,0,379)
        box((x+end)*.5,deck-1.562,z+4.128*s,len,.118,.216,metal,copper,0,194)
      }
    }
  }
  arcade(axis,[-39,-34,-29,-26,-22,-16,-13,-8,-2,2,8,15,22,25])
  arcade(-357.2,[-8,-3,4,7])
  // The two projections under the moon window return onto the main arch.
  for(const s of sides){
    arch(face(0,deck-15.276,axis+s*8.051),9.463,12.863,3.136,ash)
    for(const t of sides){
      const x=t*(s<0&&t<0?13.474:10.935),z=axis+8.074*s
      const p=face(x,0,z)
      p(kit.cornerShaft,m.stone,0,-37,0,1.89,58.413,3.423,slate,429,PI/8)
      for(const h of [2.75,17.868,19.894])p(kit.abacus,m.edge,0,h,0,2.113,1.355,3.689,bone,mid,PI/8)
      for(const d of sides)p(kit.clusteredPier,m.edge,d*1.364,-29,0,.549,49.769,1.26,ash,mid)
      place(kit.flyer,m.stone,10.023*t,deck-21.921,axis+s*2.12,8.546,16.837,1.922,stone,mid,-s*PI/2)
      place(kit.counterfort,m.edge,10.113*t,deck-12.3,axis+s*9.037,.994,11.741,2.073,ash,mid,s===1?0:PI)
    }
  }
  // Openwork moon pavilion, with two real oculi on the axis of the gate.
  // The stone rim stops above the parapet; the entry and the chapel are
  // visible through the same aperture when looking in opposite directions.
  function moonWindow(){
    for(const s of sides)for(const t of sides){
      const x=s*10.793,z=axis+t*10.793
      column(x,deck,z,1.113,16.994)
      const p=face(x,deck,z)
      p(kit.cornerShaft,m.stone,0,15.972,0,1.41,6.184,1.41,ash,451,PI/8)
      point(p,0,21.442,0,1.988,9.754,ink,596)
      for(const u of sides){
        p(kit.slit,m.glow,0,17.456,u*1.287,.342,3.028,.189,lamp,mid,u<0?PI:0)
        p(kit.abacus,m.edge,0,u===1?21.193:16.834,0,1.788,.737,1.788,bone,314,PI/8)
      }
    }
    for(const s of sides){
      const phi=s===1?0:PI,z=axis+11.365*s
      const p=face(0,deck,z,phi)
      const faceGap=6.623
      arch(face(0,deck+4.284,z),faceGap,10.889,.623,ash,562)
      ring(p,0,5.995,0,5.49,bronze,0,261)
      ring(p,0,5.995,0,5.144,pearl,0,189)
      for(let k=0;k<32;k++){
        const angle=k*PI/16
        const x=sin(angle)*5.153,y=5.995+cos(angle)*5.153
        p(kit.sun,k%8?metal:m.glow,x,y,0,k%4?.147:.34,k%4?.376:.693,3.593,k%8?gold:ice,121,0,0,-angle)
      }
      p(kit.moon,metal,0,12.96,0,1.386,1.386,2.303,gold,264,0,0,-2.316)
      p(kit.sun,m.glow,0,12.08,0,.574,1.109,.424,ice,186)
      p(drum,metal,0,14.514,0,.072,1.437,.072,bronze,157)
      for(const t of sides){
        const x=t*7.173
        column(x,deck,z,.691,15.937)
        point(p,x,15.491,0,1.022,4.621,ink)
        curl(p,t*7.259,3.876,1.272,t,3.664,6.832,bone)
        curl(p,t*6.735,10.141,1.228,t,3.819,3.796,stone)
        p(kit.flyer,m.stone,10.549*t,8.625,-1.336*t,7.761,7.872,2.672,ash,mid,t>0?PI:0)
        p(kit.flyerCap,m.edge,10.549*t,8.785,-1.347*t,7.761,7.872,2.694,bone,mid,t>0?PI:0)
        p(kit.cornerShaft,m.edge,t*8.953,0,.398,.489,15.691,.591,stone,mid)
        drop(p,t*3.797,9.947,0,5.783,lamp,1.236)
        drop(p,t*4.527,9.18,0,3.187,ice,.78)
        drop(p,t*2.688,10.733,0,1.688,lamp,.775)
      }
      p(cube,m.edge,0,16.066,0,21.665,.873,1.767,bone,467)
      p(cube,metal,0,16.503,.813,21.664,.172,.282,bronze,225)
      // The lateral vaults bridge the two doors, leaving both throats clear.
      const x=10.769*s
      arch(face(x,deck+4.877,axis,PI/2),8.658,10.21,.401,stone,317)
      for(const t of sides)column(x,deck,axis+t*8.847,.615,9.278)
    }
    box(0,deck+16.442,axis,22.27,.877,22.78,m.edge,slate,0,556)
    const p=face(0,deck,axis)
    for(const s of sides){
      p(cube,m.edge,0,15.836,0,30.34,.644,.566,bone,172,PI/4*s)
      p(cube,metal,0,15.433,0,30.34,.173,.174,bronze,71,PI/4*s)
      p(cube,m.edge,10.903*s,16.178,0,1.038,.734,21.73,bone,mid)
    }
    p(kit.cornerShaft,m.stone,0,16.591,0,7.96,6.974,7.96,slate,519,PI/8)
    p(kit.abacus,m.edge,0,22.629,0,8.699,1.197,8.699,ash,512,PI/8)
    for(let k=0;k<8;k++){
      const a=k*PI/4,q=face(0,deck,axis,a)
      sight(q,0,17.076,7.346,1.634,5.373,k%2?lamp:ice,417)
      q(kit.clusteredPier,m.edge,2.737,16.962,7.28,.429,6.269,.412,bone,mid)
      point(q,2.737,23.526,7.28,.689,3.846)
    }
    point(p,0,23.656,0,8.867,13.624,ink,526)
    p(kit.moon,metal,0,39.943,0,2.712,2.712,2.203,gold,517,0,0,-.732)
    p(kit.sun,m.glow,0,40.117,0,.811,1.28,.695,ice,458)
    for(const r of [2.096,3.18,4.226,6.579])ring(p,0,.027,0,r,bronze,-PI/2)
    for(let i=0;i<16;i++){
      const a=i*PI/8
      p(kit.sun,metal,5.429*sin(a),.054,5.429*cos(a),.286,i%4?.554:1.242,.129,gold,82,a,-PI/2)
    }
    p(kit.moon,metal,0,.046,0,1.732,1.732,.128,gold,88,0,-PI/2,-.734)
    p(kit.sun,m.glow,0,.062,.042,.577,.925,.146,ice,61,0,-PI/2)
  }
  moonWindow()

  // A two-slope roof with hips, used above open galleries. The knee is
  // pinched in plan so the hanging eaves read even from the next tower.
  const roof=join(sides.flatMap(s=>[
    grid(2,3,(u,v)=>[(u*2-1)*(1-.347*v),v*v*.344+.656*v,s*(1-v)],false,s<0),
    grid(1,3,(u,v)=>[s*(1-.347*v),v*v*.344+.656*v,(u*2-1)*(1-v)],false,s>0)
  ]))
  function canopy(x,y,z,a,b,h,c=ink){
    const r=a>b?0:PI/2,w=Math.max(a,b),d=Math.min(a,b)
    const p=face(x,y,z,r)
    p(cube,m.edge,0,0,0,w*2,.672,d*2,ash,mid)
    p(cube,m.stone,0,.482,0,w*1.962,.423,d*1.904,slate,mid)
    p(roof,m.edge,0,.581,0,w*1.043,h,d*1.062,c,mid)
    p(cube,metal,0,h+.599,0,w*1.42,.281,.286,bronze,187)
    for(const s of sides){
      p(cube,metal,0,-.313,s*d,w*2,.175,.193,bronze,near)
      p(kit.spire,metal,w*.649*s,h+.557,0,1.352,1.723,1.352,bronze,231)
    }
  }
  // Four sides have independent spans. The small ribs and roof plates
  // leave a sightline along both gallery axes.
  function pavilion(id,h,c,r=.821){
    const [x,y,z]=centre(id),room=zone(id),a=room.d*3.8-.654,b=room.w*3.8-.654
    for(const s of sides){
      const top=Math.min(h*.66,Math.max(a,b)*1.165,(h-3.75)/1.07)
      arch(face(x,y+h-1.07*top,z+b*s),a*.861,top,.45)
      arch(face(x+s*a,y+h-1.07*top,z,PI/2),b*.86,top,.45)
      for(const t of sides){
        const u=x+a*s,v=z+b*t
        column(u,y,v,r,h+.227)
        point(face(u,y,v),0,h,0,1.541*r,h*.492,c)
      }
    }
    canopy(x,y+h,z,a+1.281,b+1.281,Math.min(a*.726,b*.726,h*.455),c)
    for(const s of sides){
      const len=Math.hypot(a,b)*2
      box(x,y+h-.375,z,len,.42,.522,m.edge,stone,s*Math.atan2(b,a),171)
    }
  }
  function screen(x,z,y,a,b,count,h,phi=0){
    const w=(b-a)/count
    for(let j=0;j<=count;j++){
      const d=a+j*w,u=x+cos(phi)*d,v=z-sin(phi)*d
      column(u,y,v,.544,h)
      const p=face(u,y,v,phi)
      point(p,0,h-.299,0,.948,2.716+j%2*.571,slate,184)
      if(j===count)continue
      const q=face(u+w*.5*cos(phi),y+h*.419,v-w*.5*sin(phi),phi)
      arch(q,w*.431,h*.543,.393,ash,224)
      q(cube,m.edge,0,h*.569,0,w+.17,.396,.966,bone,223)
      if(j%2)drop(q,0,h*.515,0,h*.432,ice)
    }
  }
  // Broken ranks of windows frame the central crossing. A long blank
  // interval opposite each group of arches lets the player look out.
  for(const [a,b,s,h] of [
    [-38.5,-34.5,1,9.711],[-33.5,-30.5,-1,8.416],[-26.5,-23.5,-1,11.703],
    [-22.5,-17.5,1,9.826],[-12.5,-9.5,-1,8.735],[2.5,5.5,-1,10.863],
    [6.5,10.5,1,9.107],[15.5,18.5,1,8.42],[19.5,22.5,-1,9.53]
  ])screen(0,axis+s*3.741,deck,a*span,b*span,b-a,h)
  // Alternate between the existing stone arcades and waist-high lamps.
  // The four pennons on each face hang outside the bridge cornice.
  for(const s of sides){
    for(let i=0;i<4;i++){
      const x=(i*2-37.5)*span
      const p=face(x,deck,axis+s*4.496,s<0?PI:0)
      p(drum,metal,0,-1.39,.057,.086,2.194,.086,bronze,112,0,0,PI/2)
      p(kit.pennon,m.plain,0,-6.717,.107,.887,5.37,1.137,blood,171)
      p(kit.escutcheon,metal,0,-4.492,.233,.416,2.499,.133,ink,113)
      p(kit.moon,metal,0,-2.883,.338,.417,.417,.141,gold,84,0,0,-.621)
    }
    for(let j=0;j<4;j++){
      const x=((s<0?-38.5:-33.5)+j)*span
      const p=face(x,deck,axis+s*3.711)
      p(kit.plinth,m.edge,0,1.112,0,.309,.25,.31,ash,68)
      p(kit.lampBell,metal,0,1.89,0,.867,1.212,.867,bronze,64)
      p(kit.garnet,m.glow,0,1.391,0,.176,.448,.176,lamp,71)
      lanterns.push(V(x,deck+1.683,axis+s*3.297))
    }
  }
  for(const [id,h,c] of [[277,12.469,ink],[285,14.7,verdigris],[287,18.113,blood]])pavilion(id,h,c)
  for(const id of [277,285,287]){
    const [x,y,z]=centre(id),p=face(x,y,z)
    const h=id===287?18.113:id===285?14.7:12.469
    for(const s of sides)for(const t of sides){
      const d=id===287?9.417:5.373
      const u=d*s,v=d*t*zone(id).w/zone(id).d
      drop(p,u,h-.496,v,h*(t===s?.407:.674),id===277?ice:lamp,1.7)
      if(id===277)for(let i=0;i<3;i++)plume(p,u+.39*(i-1),h-1.532,v,s,3.544-i*.487,.534,PI-s*.19*(i-1))
    }
    ring(p,0,.024,0,5.774,id===277?bronze:gold,-PI/2)
    for(let j=0;j<12;j++){
      const a=j*PI/6
      p(kit.sun,metal,4.553*sin(a),.048,4.553*cos(a),.171,j%3?.566:1.164,.079,bronze,76,a,-PI/2)
    }
  }
  // The negative moon gate is a tall cut-through gable crossing the route
  // at right angles. Its two flanking spires do not interrupt the stairs.
  {
    const [axisX,y,z]=centre(279),x=axisX+3.8,p=face(x,y,z,PI/2)
    for(const s of sides){
      const z1=z+10.593*s
      column(x,y,z1,1.249,23.787)
      point(p,10.593*s,23.353,0,1.918,9.974,slate,495)
      for(const a of sides)curl(p,s*9.701,4.029,a*1.181,-s,3.787,6.152)
    }
    arch(face(x,y+6.679,z,PI/2),9.539,13.622,1.22,stone,466)
    p(cube,m.edge,0,21.483,0,21.164,.588,3.244,bone,mid)
    p(kit.moon,metal,0,16.344,0,2.784,2.784,1.499,gold,253,0,0,2.281)
    ring(p,0,16.32,0,3.029,bronze)
    drop(p,0,13.261,0,3.131,ice,2.286)
    for(let j=-3;j<=3;j++)point(p,j*1.776,21.768,0,.653,8.969-Math.abs(j)*1.968,ink,365)
  }
  for(const id of [281,303,305]){
    const [x,y,z]=centre(id),p=face(x,y,z),q=zone(id)
    for(const s of sides)for(const t of sides){
      const u=(q.d*3.8-.323)*s,v=(q.w*3.8-.323)*t
      column(x+u,y,z+v,.682,id===303?2.514:5.612)
      if(id===303){
        p(kit.abacus,metal,u,2.048,v,1.045,.604,1.045,bronze)
        for(let j=-2;j<=2;j++)p(kit.garnet,m.glow,u+j*.231,2.587,v,.138,1.575-Math.abs(j)*.441,.152,ice,103,0,0,-j*.223)
      }else{
        point(p,u,5.512,v,1.327,5.712,ink)
        if(id===305){
          p(s<0?kit.leftBatWing:kit.batWing,metal,u,4.862,v,5.602,4.261,3.794,ink,172)
          p(s<0?kit.leftBatHem:kit.batHem,metal,u,4.862,v+.275,5.602,4.261,3.794,gold,103)
        }else for(let j=0;j<3;j++)plume(p,u,3.244,v+.171*j,s,5.521-j*.51,1.121,-s*(.21+.344*j))
      }
    }
  }
  for(const id of [232,303]){
    const [x,y,z]=centre(id),r=Math.atan2(-471.2-x,-1671.2-z)
    const p=face(x,y,z,r)
    for(const rad of [2.977,4.811,5.156])ring(p,0,.027,0,rad,bronze,-PI/2)
    for(let i=0;i<16;i++){
      const a=i*PI/8
      p(kit.sun,metal,4.231*sin(a),.052,4.231*cos(a),.174,i%4?.514:1.083,.187,gold,71,a,-PI/2)
    }
    p(kit.moon,metal,0,.041,0,2.45,2.45,.122,gold,77,0,-PI/2,-2.323)
    p(kit.sun,m.glow,0,.062,1.764,.614,1.186,.113,ruby,93,0,-PI/2)
    p(kit.crownMark,metal,0,.049,5.963,1.214,1.381,.015,gold,72,0,PI/2)
  }
  // The shorter span over the gate court alternates hanging, empty
  // frames with full lanterns. The middle is deliberately clear of a roof.
  for(const i of [-5,-4,-3,2,3,4]){
    const p=face(i*span,deck,-357.2)
    for(const s of sides){
      const z=s*3.826
      p(kit.lancetHood,m.edge,0,2.072,z,3.597,4.911,.517,ash,199)
      p(kit.archivolt,metal,0,1.106,z+.081,3.44,6.312,.532,bronze,161)
      if((i+s)%3!==0)drop(p,0,7.331,z,3.711,ice,1.383)
    }
  }
  screen(-72.2,-326.8,deck,-19,19,5,8.693,PI/2)
  screen(49.4,-323,deck,-15.2,15.2,4,8.25,PI/2)
  screen(117.8,-326.8,H(309),-19,19,5,9.156,PI/2)


  // The south face is exposed limestone. Its talus is broken at the
  // postern, rock tunnel and three high bridges, not a perimeter wall.
  const cliff=grid(8,5,(u,v)=>{
    const a=u*tau+.125*sin(v*7.66+u*tau),k=v===1?.004:1-v*.36
    const r=k*(.831+.13*sin(a*3.1+v*1.49)+.04*cos(5*a+v*4.226))
    return [r*cos(a),v*(1-.088*Math.abs(cos(3*a))*(1-v)),r*sin(a)]
  },true,true).toNonIndexed()
  cliff.computeVertexNormals()
  const outcrop=(x,z,w,d,h,tint=slate,start=-125)=>{
    place(cliff,m.edge,x,start,z,w,h-start,d,tint,far)
    const n=4+Math.floor(Math.max(w,d)/7)
    for(let i=0;i<n;i++){
      const a=i*2.3991,R=.623+rand()*.114,t=.18+.146*rand()
      const tip=h-Math.min(d,w)*(.13+.776*rand())
      place(cliff,m.edge,x+w*R*sin(a),start,z+d*R*cos(a),w*t,tip-start,d*t,i%3?tint:stone,mid)
    }
  }
  for(const args of [
    [-901,-338,110,126,245],[-821,-247,127,111,204],[-766,-188,73,123,154],
    [-785,-47,83,98,127],[-709,64,86,98,78],[-586,83,66,29,46],
    [-981,26,133,121,209],[-778,219,171,139,135],[-529,349,103,189,91],
    [-721,-299,46,66,87],[-662,-375,54,43,62],[-642,-98,57,43,71],[-591,-68,39,58,21],
    [-537,-26,38,33,44],[-441,-14,28,31,38],[-302,29,41,33,14],[-135,27,36,17,12],
    [-675,-190,64,55,88],[-604,-199,45,48,74],[-652,-252,38,33,82],[-601,-275,28,47,67],
    [-581,-333,31,23,64],[-522,-304,42,39,63],[-474,-319,27,15,52],
    [-499,-228,41,34,52],[-466,-265,23,21,61],[-426,-268,54,36,31],
    [-362,-258,34,49,23],[-416,-194,47,39,16],[-438,-163,24,32,23],
    [-505,-122,28,34,13],[-461,-130,31,32,9],[-337,-181,35,19,10],
    [-399,-63,26,21,-3],[-367,-36,32,31,-7],[-378,-96,35,34,-18],[-332,-114,47,36,-14],
    [-317,-225,57,64,-6],[-281,-43,41,31,-9],[-215,-61,63,48,-14],[-235,-196,27,47,-11]
  ])outcrop(...args)

  function rook(x,z,r,y,h,c=ink,start=-91){
    const p=face(x,0,z),belt=y-2.065*r,small=r<7
    const loft=Math.floor(y)%4
    p(kit.cornerShaft,m.stone,0,start,0,r,belt-start,r,slate,far,PI/8)
    p(kit.abacus,m.edge,0,belt-.389*r,0,r*1.135,.527*r,r*1.135,ash,far,PI/8)
    p(kit.cornerShaft,m.stone,0,belt,0,.868*r,y-belt,.868*r,stone,far,PI/8)
    p(kit.abacus,m.edge,0,y-.171*r,0,r,.21*r,r,ash,far,PI/8)
    if(loft===0){
      p(roof,m.edge,0,y,0,1.013*r,.622*h,.964*r,c,far)
      p(cube,metal,0,y+h*.622,0,1.48*r,.31,.261,bronze,mid)
      for(const s of sides)point(p,s*r*.629,y+h*.618,0,.181*r,h*(s<0?.303:.175),c,599)
    }else if(loft===3){
      p(kit.cornerShaft,m.stone,0,y,0,r*.58,h*.34,r*.58,stone,far,PI/8)
      point(p,0,y+h*.33,0,.713*r,.859*h,c,far)
    }else point(p,0,y,0,1.048*r,h,c,far)
    for(let i=0;i<8;i++){
      const a=i*PI/4,q=face(x,0,z,a)
      const light=i%3===0?ice:lamp,tint=i%2?slate:ash
      const cold=(i+loft)%3===1
      q(kit.slit,cold?m.glass:m.glow,0,belt+.397*r,r*.812,r*(cold?.181:.129),1.153*r,.169,cold?bone:light,small?mid:574)
      q(kit.archivolt,m.edge,0,belt+.265*r,r*.883,r*.23,1.391*r,.165*r,bone,small?128:276)
      if(!small)q(kit.tracery,metal,0,belt+.353*r,r*.846,r*.212,1.293*r,.049*r,ink,181)
      if(loft===3){
        q(cube,m.edge,0,y+.18*r,.812*r,.512*r,.453*r,.321*r,ash,mid,a%PI)
        q(kit.slit,m.glow,0,y+.242*r,.538*r,.148*r,h*.196,.175,lamp,mid)
      }
      if(i%2)continue
      q(kit.clusteredPier,m.edge,.374*r,belt-.12*r,.765*r,.108*r,2.259*r,.11*r,bone,mid)
      q(kit.counterfort,m.stone,0,start,.895*r,.171*r,belt-start,.39*r,tint,small?mid:537)
      point(q,0,belt+.071*r,1.073*r,.183*r,small?.913*r:1.37*r,c,mid)
      if(!small){
        if(loft!==0){
          q(kit.cornerShaft,m.stone,0,belt-.723*r,.991*r,.162*r,2.871*r,.162*r,ash,423,PI/8)
          q(kit.abacus,m.edge,0,y-.147*r,.991*r,.201*r,.234*r,.199*r,bone,mid,PI/8)
          point(q,0,y+.074*r,.991*r,.211*r,h*(i%4?.441:.608),ink,437)
          q(kit.slit,m.glow,0,y-.816*r,r*1.142,r*.055,.632*r,.128,lamp,mid)
        }
        for(const side of sides){
          q(kit.slit,m.plain,side*.271*r,belt-2.637*r,.944*r,.117*r,1.729*r,.054*r,night,mid)
          q(kit.slit,m.glow,side*.271*r,belt-2.502*r,.969*r,.063*r,1.245*r,.027*r,light,mid)
        }
      }
      if(r>11){
        for(const side of sides)q(kit.pennon,m.plain,.231*r*side,belt-4.693*r,.957*r,.111*r,2.005*r,1.724,blood,201)
        q(kit.escutcheon,metal,0,belt-2.635*r,1.353*r,.304*r,1.086*r,.087*r,copper,244)
        q(kit.escutcheon,metal,0,belt-2.559*r,1.364*r,.246*r,.937*r,.646,ink,216)
        q(kit.moon,metal,0,belt-1.973*r,1.369*r,.195*r,.195*r,1.319,gold,171,0,0,-.729)
      }
    }
    for(const a of [.25,.853]){
      const v=belt-a*Math.min(3.35*r,belt-start)
      p(kit.abacus,m.edge,0,v,0,1.021*r,.107*r,1.021*r,stone,mid,PI/8)
    }
  }
  // Stepped flanking towers. Two uneven turrets rise behind the perches
  // at either side of 232, clear of the line to the throne-room windows.
  for(const args of [
    [-698,-243,14.6,143,51],[-722,-205,17,175,68],[-694,-183,11.76,139,43,blood],
    [-681,-131,13,123,39],[-622,-236,7.383,122,33.87],[-577.6,-211,7.213,121.7,21.34,verdigris],
    [-653,-293,14.2,113,34],[-563,-287,12.647,131,46],[-549,-348,6.441,96,31,blood],
    [-474,-354,9.674,107,41.3],[-462,-263,16.471,126.44,42.7,verdigris],
    [-444,-239,5.479,91.55,19.914],[-405,-249,10.467,83.2,28.061],
    [-371.4,-319.2,7.126,84.247,21.417],[-341,-259,8.33,71.512,23.748,blood],
    [-433,-16.6,16.802,78.181,34.413],[-461,-68,6.237,47.37,21],
    [-473,-120.6,12.526,67.713,29.62],[-425,-120,6.741,48.3,19.113],
    [-349,-183,12.412,64.284,28.1,verdigris],[-381.4,-29.59,6.551,41.57,17.934],
    [-332.7,-11.2,10.746,57.519,27.916],[-297,-83.6,7.219,27.7,15.6],
    [-273.6,-235.6,16.634,64.65,29.631],[-248.6,-318.4,4.634,21.16,12.337],
    [-173.7,-129.2,5.87,34.38,16.22],[-129.2,-131.4,12.287,43.41,27.536,blood],
    [-82.993,-67.221,11.63,59.144,23.61],[-84.271,-167.2,5.642,38.14,17.646,ink,-32],
    [-118.56,-318.2,4.893,31.663,16.552],[-159.6,-15.2,13.062,71.603,36.074],
    [-99.86,-3.5,8.928,43.612,18.178],[-240.19,-5.13,7.447,32.849,17.729],
    [-276.991,-3.41,13.71,47.56,27.89,verdigris],[-561.5,-65.4,9.142,45.117,21.409],
    [-606,-386,10.728,123.762,36.018],[-413.972,-392.12,6.22,74.474,33.758]
  ])rook(...args)
  // Tall blind arcades on the inward faces, slit windows on the return.
  function curtain(x,z,phi,length,depth,h,n,c=ash){
    const p=face(x,h,z,phi),w=length/n
    p(cube,m.stone,0,-(h+90)*.5,-depth/2,length,h+90,depth,stone,far)
    for(const y of [-1.782,-.326,-17.27,-37.18]){
      p(cube,m.edge,0,y,-depth*.398,length+.994,.901,depth+.421,c,mid)
    }
    for(let i=0;i<n;i++){
      const u=(i+.5)*w-length/2
      p(kit.counterfort,m.stone,u-w*.5,-h-90,0,w*.114,h+88.179,3.264,slate,mid)
      p(kit.plinth,m.edge,u-w*.5,-2.154,1.838,w*.132,1.35,2.011,c,mid)
      p(kit.slit,m.plain,u,-16.115,.031,w*.307,11.831,.78,night,mid)
      p(kit.archivolt,m.edge,u,-16.115,.472,w*.307,11.831,.663,bone,268)
      p(kit.slit,i%3?m.glass:m.ruby,u,-15.56,.166,w*.247,10.528,.126,bone,mid)
      p(kit.tracery,m.edge,u,-16.115,.364,w*.307,11.833,.246,c,211)
      p(cube,m.stone,u,.881,-.984,w*.713,2.419,2.724,slate,446)
      p(cube,m.edge,u,2.108,-.984,w*.747,.316,2.998,c,mid)
      if(i%2)point(p,u,2.247,-.984,1.494,5.332,ink,mid)
      if(h>45){
        p(kit.slit,m.plain,u,-36.013,.163,w*.32,16.362,1,basalt,mid)
        p(kit.lancetHood,m.edge,u,-23.423,.461,w*.347,4.386,.778,ash,mid)
        p(kit.slit,m.glow,u,-32.577,.398,w*.062,9.482,.244,i%3?lamp:ice,mid)
      }
    }
  }
  curtain(-651,-330.2,PI/2,48.287,14.114,96.7,5,slate)
  rook(-663.7,-331.1,10.764,115.161,38.116,ink)
  rook(-647.2,-354.1,9.464,99.2,29.413,verdigris)
  curtain(-692,-215,PI/2,87,16,109,9)
  curtain(-660,-151,PI,73,13,86,6)
  curtain(-158.631,-14.542,PI,103.16,12,41.918,10)
  curtain(-278.4,-12.1,PI,123.2,17.31,22.791,13)
  curtain(-409.923,-19,PI,81.87,17.34,31.5,8)
  curtain(-281.25,-232.89,PI/2,74.119,8.181,31.91,7)
  curtain(-543.118,-291.713,PI/2,26.858,12.312,85.3,3)
  curtain(-505.352,-76.75,0,53.38,9.123,18.51,6)
  curtain(-433.8,-397.227,0,79.923,14.74,54.244,9)
  curtain(-178.674,-407.214,0,61.627,12.418,37.467,7)
  // Wide, asymmetric support arches read from below. The upper crossing
  // over the cage room deliberately rests on the chamber walls instead.
  for(const [id,length,dropH] of [
    [190,50.918,27.31],[201,35.9,23.479],[209,36.1,32.183],[213,35.91,30.14],
    [217,29.9,32.6],[222,53.209,41.12],[226,30.8,26.51],[230,30.811,30.412],
    [235,29.8,19.236],[240,36.72,31.452],[241,44.97,37.164],[253,29.742,22.419],
    [262,29.53,15.413],[264,22.772,21.133],[268,30.212,18.991]
  ]){
    const [x,level,z]=centre(id),d=zone(id).w*3.8-.419
    const y=level-(zone(id).cells.some(t=>t.cut)?4.48:0),foot=y-1.937-1.07*dropH
    if(y<level)for(const t of zone(id).cells){
      if(!t.cut)box(t.x,y+.889,t.z,7.602,5.744,7.603,m.stone,stone,0,mid)
    }
    arch(face(x,foot,z),length*(id===235?.405:.446),dropH,d,slate,469)
    for(const s of sides){
      box(x,y-1.925,z+s*d,length,.673,.928,m.edge,ash,0,mid)
      const u=x+s*(id===235?.391:.463)*length
      const low=id===262?3.22:-91
      const p=face(u,0,z)
      p(kit.cornerShaft,m.stone,0,low,0,2.79,y-low-1.421,d,slate,467,PI/8)
      p(kit.abacus,m.edge,0,foot-.764,0,3.22,1.325,d*1.103,ash,mid,PI/8)
    }
  }


  // The perch statuary is cut as a breast, swept tail, hood and two
  // opposed bills. The unfurled side of each broken wing marks the way up.
  const bird=rings([[0,.28,.38,-.23],[.319,.744,.84,-.11],[1.12,.934,1.037,0],
    [1.567,.764,.716,.284],[1.91,.614,.533,.407],[2.416,.737,.77,.521],
    [2.865,.516,.533,.472],[3.104,.012,.014,.437]],12,14)
  function raven(x,y,z,a,k,base,broken=0){
    const r=k*1.081,p=face(x,y,z,a),moss=broken?stone:verdigris
    layout.block(x,z,r*1.227,r*1.227,base+4*k).layer=y
    ring(p,0,.032,0,1.78*r,bronze,-PI/2)
    p(kit.plinth,m.stone,0,0,0,r,.373*k,r,slate,143)
    p(kit.clusteredPier,m.stone,0,.317*k,0,.81*r,base,.81*r,ash,214)
    p(kit.abacus,m.edge,0,base-.456*k,0,1.22*r,.646*k,1.22*r,bone,179,PI/8)
    p(drum,metal,0,base+.145*k,0,1.122*r,.181*k,1.122*r,bronze,116)
    for(const v of [.414,.842])p(drum,metal,0,base*v,0,.812*r,.057*k,.812*r,copper,79)
    const f=(g,mat,u,h,v,w,l,d,c,show=near,r=0,b=0,t=0)=>
      p(g,mat,u*k,base+h*k,v*k,w*k,l*k,d*k,c,show,r,b,t)
    f(bird,metal,0,.591,0,1,1,1,moss,231)
    f(kit.ravenBill,metal,0,2.315,1.025,.841,.86,1.174,iron,197)
    f(kit.ravenBill,metal,0,2.819,1.025,.736,.28,.776,bronze,164,0,0,PI)
    f(kit.moon,metal,0,2.261,.845,.441,.441,.639,gold,126,0,0,-2.381)
    f(kit.escutcheon,metal,0,.903,1.078,.545,1.461,.412,bronze,128)
    f(kit.escutcheon,metal,0,1.017,1.116,.462,1.313,.238,ink,118)
    f(kit.garnet,m.glow,0,1.184,1.172,.133,.731,.127,ruby,108)
    f(kit.sun,metal,0,2.037,1.131,.172,.196,.199,gold,98)
    for(const s of sides){
      f(kit.garnet,m.glow,s*.563,2.991,.979,.141,.245,.159,broken&&s===1?ice:lamp,143,s*.758)
      f(kit.dialRim,metal,s*.569,3.124,.988,.171,.18,.491,gold,119,s*.758)
      f(s<0?kit.leftPinion:kit.pinion,metal,s*.198,3.049,1.056,.243,.942,.341,ink,148,s*.433,-.737,-s*1.067)
      f(kit.grilleSpike,metal,s*.988,3.657,.152,.744,2.451,1.132,bronze,148,s*.44,-.72,PI-s*.604)
      for(let j=0;j<4;j++){
        const angle=s*(.516+j*.347)
        f(kit.pennon,metal,.814*sin(angle),.718+j*.07,.122+.818*cos(angle),.215,1.459,.867,j%2?ink:verdigris,115,angle)
        f(kit.grilleSpike,metal,.793*sin(angle),.867+j*.064,.124+.813*cos(angle),.521,2.79,.687,gold,110,angle)
        f(kit.escutcheon,metal,.726*sin(angle),1.554,.27+.797*cos(angle),.226,.829,.167,iron,113,angle)
      }
      f(kit.ravenBill,metal,s*.386,.205,.093,.409,.55,.469,bronze)
      f(drum,metal,s*.386,.615,0,.133,.649,.133,iron)
      for(const i of [-1,0,1]){
        f(kit.ravenBill,metal,s*.386+.126*i,.167,.271,.158,.23,.443,gold,79,i*.29)
        f(kit.grilleSpike,metal,s*(.23+.169*i),3.891,-.038,.857,2.423,.853,bronze,112,0,-.251,PI-s*i*.117)
      }
      for(let i=0;i<6;i++){
        const stub=s===broken
        const length=stub?1.621-.079*i:4.948-.449*i
        const arc=s*(stub?-1.745+i*.14:-.352-.27*i),u=s*(.611+.047*i)
        f(s<0?kit.leftPinion:kit.pinion,metal,u,1.93-.076*i,-.742+.156*i,1.027,length,1.262,i%2?ink:moss,191,0,0,arc)
        f(s<0?kit.leftRachis:kit.rachis,metal,u,1.93-.076*i,-.683+.156*i,1.027,length,1.262,gold,115,0,0,arc)
      }
      f(s<0?kit.leftPinion:kit.pinion,metal,s*.14,1.126,-.197,.613,2.283,1.017,ink,133,0,-2.018,-s*.091)
    }
  }
  function breezeway(x,y,z,a,w,h,c=ink){
    const p=face(x,y,z,a),high=.648*h
    arch(face(x,y+h-high*1.07,z,a),w*.875,high,.611,slate,mid)
    for(const s of sides){
      column(x+w*s*cos(a),y,z-w*s*sin(a),.864,h)
      point(p,w*s,h-.289,0,1.297,h*.503,c,287)
      p(kit.pennon,m.plain,s*w,h*.343,.862,.749,h*.5,1.619,blood,122)
      p(kit.moon,metal,s*w,h*.654,.951,.48,.48,.277,gold,88,0,0,-.724)
    }
    p(cube,m.edge,0,h,0,w*2.193,.524,1.833,bone,mid)
    p(kit.ravenBill,metal,0,h-1.086,.486,.839,1.184,.847,bronze,142)
    drop(p,0,h-.85,1.498,h*.257,lamp,1.073)
  }
  function inlay(x,y,z,r,width,length,tint=bronze){
    for(const s of sides){
      const u=width*.5*s
      floor(x+u*cos(r),y+.016,z-u*sin(r),.068,length,tint,r)
      floor(x+u*.86*cos(r),y+.023,z-u*.86*sin(r),.127,length,iron,r)
    }
    const p=face(x,y,z,r)
    for(const s of sides)p(kit.sun,metal,0,.035,s*(length*.5-.942),.232,.898,.154,tint,67,0,-PI/2)
  }
  function drape(x,y,z,r,len,height,c=blood){
    const p=face(x,y,z,r)
    p(drum,metal,0,height,0,.127,len,.127,bronze,119,0,0,PI/2)
    for(const s of sides){
      column(x+len*.5*s*cos(r),y,z-len*.5*s*sin(r),.416,height)
      p(kit.spire,metal,len*.5*s,height,0,.843,.774,.843,gold,96)
    }
    const n=Math.floor(len/3.114)
    for(let j=0;j<n;j++){
      const u=(j+.5-n*.5)*len/n,h=(.387+.096*cos(4.762*j))*height
      p(kit.pennon,m.plain,u,height-h,0,1.31,h,1.871,j%2?c:verdigris,139)
      p(kit.sun,metal,u,height-h*.45,.042,.384,.791,.314,gold,86)
    }
  }
  // From the furnace, three successive stone jaws stand across the
  // approach to the sheared wing. A narrow slot opens to the drying yard.
  breezeway(-110.2,H(130),-38,PI/2,10.262,16.593)
  raven(-110.2,H(130),-19,-.965,1.321,3.817,-1)
  inlay(-110.2,H(130),-30.4,PI/2,2.678,28.71)
  for(let j=0;j<3;j++){
    const h=9.161+j*1.319,p=face(-133-j*15.2,0,-98.8,PI/2)
    for(const s of sides){
      const z=-98.8-10.891*s
      column(-133-j*15.2,0,z,1.052,h)
      p(kit.ravenBill,m.edge,9.043*s,h-1.198,0,1.48,1.88,3.416,bone,211,-s*PI/2)
      for(const k of [0,1,2]){
        const u=7.454-2.129*k,l=3.793-.724*k,a=.557-.072*k
        p(kit.grilleSpike,k===1?m.edge:metal,s*(u-l*sin(a)),h-.69-l*cos(a),.079,3.479,l/.52,3.479,k===1?bone:bronze,148,0,0,-s*a)
        p(kit.abacus,metal,s*u,h-.812,.074,.673,.773,.71,copper,134,PI/8)
      }
      point(p,10.891*s,h,0,1.439,4.171+j*1.1,basalt)
    }
    p(cube,m.stone,0,h+.124,0,22.272,.914,1.843,stone,mid)
    p(cube,metal,0,h-.184,.887,18.211,.193,.292,copper,near)
  }
  inlay(-148.2,0,-91.2,PI/2,3.361,45.188)
  raven(-193.8,0,-102.6,1.112,1.914,4.293,-1)
  for(const s of sides){
    const p=face(-193.8,0,-102.6)
    for(let j=0;j<4;j++)p(kit.sun,metal,s*(4.26+j*.961),.039,7.991+.975*j,.317,.877,.124,bronze,62,s*.717,-PI/2)
  }
  screen(-193.8,-117.8,0,-7.6,22.8,4,16.067)
  screen(-193.8,-79.8,0,0,22.8,3,9.467)
  screen(-224.2,-34.2,0,-15.2,7.6,3,9.66)
  drape(-250.8,0,-49.4,0,22.8,9.771)
  drape(-247,0,-79.8,0,15.2,7.781,ink)
  for(const s of sides){
    const x=-197.6+s*11.4
    column(x,0,-121.6,.844,11.24)
    const p=face(x,0,-121.6)
    point(p,0,10.91,0,1.39,6.955,slate)
    p(kit.ravenBill,metal,0,8.813,.258,1.721,1.927,1.997,bronze,164)
  }
  arch(face(-197.6,3.741,-121.6),10.034,7.279,.494)
  arch(face(-197.6,3.79,-144.4),9.04,4.831,7.154)
  for(const s of sides)for(const d of sides)column(-197.6+s*11.4,0,-144.4+d*3.8,.591,8.35)
  screen(-178.6,-186.2,0,15.2,53.2,5,9.678)
  for(let i=0;i<6;i++){
    const x=-163.4+i*7.6
    for(const s of sides){
      const z=-178.6+s*7.431
      column(x,0,z,.417,3.312)
      place(kit.flyer,m.edge,x,2.914,z,7.911,4.941,.836,bone,134,PI/2*s)
    }
  }
  screen(-163.4,-144.4,0,-22.8,22.8,6,8.761,PI/2)
  pavilion(148,7.657,ink)
  inlay(-186.2,0,-174.8,PI/2,2.107,29.954)
  for(const s of sides){
    const p=face(-193.8,0,-178.6)
    for(let k=0;k<4;k++)plume(p,s*5.385,7.126,-k*.298,s,3.766-.517*k,1.369,s*(2.579-.306*k))
    drop(p,s*5.385,7.26,0,3.7,lamp,1.654)
  }
  // The wind well is closed by a grille flush with the court. The blue
  // inlay leads to the stair dropping beneath it, never a false pit.
  {
    const [x,y,z]=centre(150),p=face(x,y,z)
    p(disc,m.plain,0,.022,0,5.735,5.735,1,night,107,0,-PI/2)
    for(const r of [5.861,5.214,2.813])ring(p,0,.041,0,r,bronze,-PI/2)
    for(let k=-6;k<=6;k++)p(cube,m.edge,k*.793,.041,0,.213,.028,2*Math.sqrt(29.19-(k*.793)**2),ash,78)
    p(kit.moon,m.glow,0,.071,0,2.348,2.348,.083,ice,86,0,-PI/2,-.763)
    for(const s of sides)drop(face(x,y,z),0,8.41,9.71*s,3.161,ice,1.152)
    breezeway(x,y,z,PI/2,13.779,13.43,slate)
  }
  // Suspended wire harp in the long gallery. The return stair crosses
  // beneath the bridge to the moon window farther north.
  for(const s of sides){
    const x=-186.2+s*14.991
    screen(x,-212.8,0,-19,19,5,13.643,PI/2)
    for(let k=-2;k<=2;k++){
      if(s>0&&k===2)continue
      const p=face(x,0,-212.8+k*span,PI/2)
      for(let j=-3;j<=3;j++){
        const h=5.728+2.706*cos(k+j*.341)
        p(drum,metal,j*.764,h,0,.048,2*(h-.627),.048,bronze,82)
        p(kit.ferrule,metal,j*.764,1.562+.228*j,0,.133,.743,.145,gold,69)
      }
    }
  }
  screen(-98.8,-315.4,0,-11.4,11.4,3,12.15)
  drape(-87.4,0,-330.6,PI/2,15.2,7.615,ink)
  breezeway(-197.6,0,-345.8,0,10.7,19.363,blood)
  screen(-209,-353.4,0,-15.2,22.8,5,14.415,PI/2)
  inlay(-140.6,0,-334.4,PI/2,2.917,60.317)
  for(let i=0;i<4;i++){
    const x=-117.8-i*15.2
    drape(x,0,-338.2,PI/2,14.58,8.96+(i%2)*.91,ink)
  }


  // Below the return bridge the masonry gives way to a wind-cut chamber.
  // Each vein starts beyond the rail and returns as a rough corbel at the
  // ceiling. The sloping exit and the air above the lower rung remain open.
  const split=new T.DodecahedronGeometry(1,0)
  const crystal=new T.OctahedronGeometry(1,0)
  for(const e of layout.walls){
    if(e.seal)continue
    const t=[e.cell,e.other].find(t=>t&&[191,194,198,193].includes(t.id))
    if(!t)continue
    const y=t.h,r=e.angle+(t===e.cell?0:PI),p=face(e.x,y,e.z,r)
    const gap=t.id===198?6.419:t.id===194?7.721:9.361
    // A neighbouring vault owns the other face. Keep the stone skin
    // inside the shared wall so it cannot project through its paintings.
    const shared=!!e.other
    p(cube,m.edge,0,gap*.5,shared?.123:-.362,7.641,gap,shared?.477:.817,slate,228)
    for(let j=0;j<3;j++){
      const u=(j-1)*2.439,a=.047+rand()*.143
      p(split,m.edge,u,gap*.502,shared?.339:-.089,2.162,gap*(.597+rand()*.096),shared?.503:.795,stone,161,0,a*.101,rand()*.146-.073)
      p(split,m.edge,u,gap-.332,shared?.337:-.111,2.427,2.237,shared?.512:.799,j%2?ash:slate,149,a*.159)
      p(crystal,m.edge,u,gap-1.392,1.012,.442,1.116+rand()*1.021,.659,ash,86,0,.067,a)
      if(j===1&&rand()<.61){
        for(let k=-2;k<=2;k++){
          const h=1.165+rand()*1.097-Math.abs(k)*.313
          p(crystal,k?metal:m.glow,u+.48*k,1.018+h*.369,.193,.361,h,.382,k?verdigris:ice, 76,0,0,-k*.174)
        }
        lanterns.push(V(e.x+.974*sin(r),y+1.831,e.z+.974*cos(r)))
      }
    }
    layout.block(e.x,e.z,e.nx?1.02:3.8,e.nx?3.8:1.02,gap).layer=y
  }
  for(const [x,z,w,h,depth] of [
    [-356,-48.6,16.689,10.073,13.89],[-354,-62.87,13.313,12.888,17.248],
    [-361,-72.24,11.392,9.57,12.138],[-369,-96.73,8.337,3.661,17.717],
    // Keep the low soffit on the cage side of the north candle racks in 192.
    [-364,-122.86,6.419,2.91,12.823],[-327.91,-100.69,9.164,2.144,5.645]
  ]){
    place(split,m.edge,x,h,z,w,4.336,depth,slate,mid)
    for(let i=0;i<4;i++){
      const a=2.4*i,u=x+sin(a)*w*.59,v=z+cos(a)*depth*.718
      if(z < -89)continue
      place(split,m.edge,u,h+1.724,v,w*.617,4.749,depth*.593,i%2?slate:stone,mid,a*.199)
    }
  }
  for(const s of sides){
    const x=-357.2+s*10.683
    for(const z of [-43,-65.612]){
      place(kit.pinnacle,m.edge,x,.018,z,1.213,4.619,1.523,slate,97)
      layout.block(x,z,1.31,1.576,4.7).layer=0
      place(kit.garnet,m.glow,x,.923,z-.831,.295,1.872,.66,ice,98)
    }
    const runnel=grid(2,17,(u,v)=>{
      const w=(u-.5)*(2.827+.815*sin(3.311+v*26+s))*sin(PI*v)**.49
      return [w+1.029*sin(8.343*v+s*1.788),.019,17.192-34.384*v]
    })
    place(runnel,m.tide,-357.2+s*2.472,0,-57.189,1,1,1,new T.Color(.106,.178,.257),77)
  }
  // The three cellar-side shafts sit above the cart pass; false floors
  // stop at the upper cheek of the stairs.
  arch(face(-334.4,-4.267,-117.8),9.191,10.147,6.853,slate)
  arch(face(-307.8,-4.656,-114,PI/2),3.816,6.694,14.991,slate)
  arch(face(-315.4,12.612,-135.842),12.718,14.462,9.399,slate)
  for(const s of sides){
    const u=-334.4+s*11.337
    for(const t of sides){
      const z=-117.8+t*7.492
      column(u,-8.96,z,.677,13.631)
      place(kit.counterfort,m.edge,u,2.315,z,.716,4.117,.916,ash,137,0)
    }
    if(s<0)box(-300.479,3.836,-142.854,2.032,47.2,5.316,m.stone,slate,0,242)
    box(-319.418,2.123,-148.593+s*2.049,5.96,52.26,1.999,m.stone,stone,0,242)
  }

  // Open iron birdcages are suspended from the actual underside of the
  // span. Sparse curved bars retain a view across the passage.
  const wires=join(Array.from({length:12},(_,j)=>{
    const a=j*PI/6
    return tube([[.868,0],[.923,.198],[1,.782],[.902,.91],[.66,.97],[.12,1.048]]
      .map(([r,h])=>[r*sin(a),h,r*cos(a)]),.022,4,8)
  }))
  function cage(x,top,z,r,h,chain,hot){
    const y=top-chain-h,p=face(x,y,z)
    p(drum,metal,0,h+chain*.5,0,.048*r,chain+.397,.048*r,bronze,105)
    p(wires,metal,0,0,0,r,h,r,iron,97)
    p(kit.ferrule,metal,0,0,0,.95*r,.133*r,.95*r,bronze,102)
    p(kit.lampBell,metal,0,h-.166*r,0,.914*r,.889*r,.914*r,bronze,87)
    for(const a of [.18,.78])ring(p,0,h*a,0,r*(a===.18?.922:1.012),bronze,-PI/2)
    p(kit.grilleSpike,metal,0,-.728*r,0,r*1.079,1.427*r,r*1.079,copper,91)
    if(hot){
      p(kit.garnet,m.glow,0,.091*r,0,.309*r,h*.572,.289*r,hot,95)
      lanterns.push(V(x,y+.61,z))
    }
  }
  cage(-334.4,5.986,-117.8,2.539,6.416,3.656,lamp)
  for(const s of sides){
    cage(-334.4+s*5.714,3.228,-116.699,1.546,3.782,s<0?3.983:2.196,s<0?null:ice)
    for(let j=0;j<4;j++){
      const x=-231.8+s*6.285,z=-127.486-j*9.144
      cage(x,9.514,z,1.017+j*.115,3.016,1.831+1.064*sin(j*2.776+s),j===2?lamp:null)
      box(x,.56,z,1.226,1.089,4.512,m.stone,slate,0,86)
      layout.block(x,z,.692,2.313,1.24).layer=0
      for(let i=-1;i<=1;i++){
        place(kit.ravenBill,m.edge,x,1.277,z+i*1.315,.513,.749,.563,bone,72,-s*PI/2)
        place(kit.ferrule,metal,x,1.127,z+i*1.315,.477,.283,.476,bronze,74)
      }
    }
  }
  inlay(-231.8,0,-140.6,0,2.142,43.386)
  const caveLip=face(-346.183,0,-45.6,PI/2)
  for(const s of sides){
    const u=s*3.719
    column(-346.183,0,-45.6-u,.637,6.722)
    for(let i=0;i<5;i++)plume(caveLip,u,3.717-i*.32,.227-i*.218,-s,4.014-i*.188,.632,s*(.173+i*.164),i%2?verdigris:iron)
    for(let i=0;i<3;i++)drop(caveLip,s*(2.842-.612*i),7.309,.172,3.117-.714*i,i?ice:lamp,.693)
  }
  arch(face(-346.183,3.842,-45.6,PI/2),3.364,3.816,.644)
  for(let i=0;i<18;i++){
    const a=i*2.399,v=-43.8-.968*i
    const x=-356.962+7.11*sin(a)
    place(crystal,i%4?m.edge:m.glow,x,7.782,v,.258+rand(),2.185+rand()*2.144,.48+rand(),i%4?slate:ice,77,0,.12*cos(a),.144*sin(a))
  }


  // Buttresses follow actual shoulders, including the diagonal passages
  // above the lower fork. Leave the centre of the flying arch as open sky.
  function flyer(x,y,z,u,h,v,d,c=stone){
    const a=Math.atan2(z-v,u-x),w=Math.hypot(u-x,v-z),l=h-y
    const p=face(x,y,z,a)
    p(kit.flyer,m.stone,0,0,d*.5,w,l,d,c,474)
    p(kit.flyerCap,m.edge,0,.051,d*.561,w,l,d*1.121,bone,455)
    p(kit.flyerCap,metal,0,.137,d*.576,w,l,d*1.154,bronze,97)
  }
  // A mask anchors the suspended feathers in the three different naves.
  // It is a cast object with pierced eyes and a pierced lunar crown.
  function mask(p,u,y,v,k,c=verdigris,light=ice){
    p(kit.escutcheon,m.edge,u,y-1.266*k,v,1.29*k,2.783*k,.368*k,ash,176)
    p(kit.escutcheon,metal,u,y-1.119*k,v+.079*k,1.181*k,2.52*k,.376*k,c,146)
    for(const s of sides){
      const a=s*.361
      for(let j=0;j<5;j++){
        const w=.793-j*.069,b=s*(.539+.224*j),r=s*(.184+.287*j)
        plume(p,u+b*k,y+.744*k-j*.096*k,v-.375*k,s,(3.034-.315*j)*k,w*k,-r,j===2?c:slate,175)
      }
      p(kit.ravenBill,metal,u+s*.569*k,y-.24*k,v,.713*k,.977*k,.444*k,bronze,142,a)
      p(kit.dialRim,metal,u+s*.649*k,y+.169*k,v+.947*k,.254*k,.266*k,.547*k,gold,117,a)
      p(kit.garnet,m.glow,u+s*.649*k,y-.023*k,v+.942*k,.146*k,.374*k,.171*k,light,109,a)
      plume(p,u+.069*s*k,y+.28*k,v+.704*k,s,.983*k,.484*k,-s*.892,c,134)
      for(let j=0;j<3;j++){
        const v1=v+(.018-j*.116)*k
        plume(p,u+s*(.442+.241*j)*k,y-.241*k,v1,-s,(1.875-.337*j)*k,.403*k,PI+s*(.065+.324*j),c,143)
      }
    }
    p(kit.ravenBill,metal,u,y-.394*k,v+.233*k,.934*k,.834*k,1.08*k,bronze,206,0,.466)
    p(kit.moon,metal,u,y+1.426*k,v+.51*k,.918*k,.918*k,.637*k,gold,179,0,0,2.317)
    p(kit.sun,m.glow,u,y+1.519*k,v+.536*k,.39*k,.571*k,.629*k,light,143)
    p(kit.grilleSpike,metal,u,y+1.392*k,v-.03*k,1.514*k,4.278*k,1.733*k,gold,163)
  }
  // First ascent. The wind breaks through the pinions, then under the
  // paired stone wings between the cliff and the extraction tower.
  screen(-410.4,-41.8,H(201),-19,19,5,8.536)
  inlay(-410.4,H(201),-49.4,PI/2,3.968,36.621)
  const chin=face(-425.6,H(202),-74.942)
  for(const s of sides){
    column(-425.6+10.751*s,H(202),-74.942,.805,13.12)
    point(chin,s*10.751,12.937,0,1.269,7.703,ink)
    curl(chin,s*10.236,6.092,.826,-s,4.039,6.576,ash)
  }
  arch(face(-425.6,H(202)+5.817,-74.942),9.711,6.769,.725)
  mask(chin,0,11.097,1.018,1.422,ink,lamp)
  {
    const [x,y,z]=centre(203),p=face(x,y,z)
    for(const s of sides){
      const u=x+14.343*s
      for(const t of sides){
        const v=z+14.314*t
        column(u,y,v,1.216,15.861)
        point(face(u,y,v),0,15.612,0,1.895,t===s?10.873:6.279)
        for(let i=0;i<4;i++)plume(face(u,y,v),0,6.277+.347*i,.631,s,11.531-1.167*i,1.483,-s*(.16+.143*i),ash,246)
      }
      flyer(u,y+9.134,z-14.314,x,y+20.553,z,1.242)
      flyer(u,y+9.134,z+14.314,x,y+20.553,z,1.242)
      ring(p,0,.028,0,s<0?5.674:6.193,gold,-PI/2)
      for(let i=0;i<6;i++){
        const a=s*(.751+i*.391)
        p(kit.sun,metal,4.842*sin(a),.048,4.842*cos(a),.164,.805,.167,bronze,83,a,-PI/2)
      }
    }
    p(kit.abacus,m.edge,0,19.452,0,1.593,1.837,1.593,bone,mid)
    point(p,0,20.961,0,1.296,6.181,verdigris)
    p(drum,metal,0,17.233,0,.134,5.724,.134,bronze,128)
    p(kit.moon,metal,0,11.882,0,3.515,3.515,3.737,gold,201,PI/2,0,-2.329)
    p(kit.garnet,m.glow,0,10.061,0,.949,3.099,.946,ruby,141)
    cage(x,y+19.961,z,4.278,9.011,3.329)
  }
  drape(-402.8,H(204),-87.4,0,38,8.241,verdigris)
  arch(face(-395.2,-17.801,-95),22.712,31.617,6.851,slate,387)
  for(const s of sides){
    const x=-395.2+s*22.767
    place(kit.cornerShaft,m.stone,x,-60,-95,2.71,76,7.167,slate,363,PI/8)
    for(const h of [-18.83,13.63])place(kit.abacus,m.edge,x,h,-95,3.181,1.747,7.62,ash,337,PI/8)
  }
  screen(-345.8,-110.21,H(206),-22.8,22.8,6,7.613)
  for(const s of sides){
    const p=face(-307.8,H(207),-117.8)
    const x=-307.8+14.111*s
    for(const t of sides){
      const z=-117.8+13.252*t
      column(x,H(207),z,.846,t<0?18.769:10.431)
      if(t>0)point(face(x,H(207),z),0,10.318,0,1.471,5.361)
    }
    flyer(x,12.331,-104.548,x,29.58,-136.8,1.439)
    for(let i=0;i<5;i++){
      const v=9.849-4.911*i
      const h=13.774+2.038*i
      p(kit.pennon,m.plain,14.123*s,h-6.115,v,1.739,6.61,1.458,ink,135,-s*PI/2)
      p(kit.sun,metal,14.041*s,h-1.541,v,1.137,1.68,.364,gold,109,-s*PI/2)
    }
    drape(-277.4,H(208),-102.6+s*7.375,0,29.868,s<0?7.4:9.579,blood)
  }
  // The western bridge is pinched between the octagonal rock tower and
  // a pair of inclined springers with the tops exposed to the snow.
  for(const x of [-482.6,-467.4]){
    column(x,H(209),-87.558,.921,12.998)
    point(face(x,H(209),-87.558),0,12.956,0,1.141,5.688,verdigris)
    flyer(x,31.977,-87.558,x,52.135,-116.906,1.573)
    flyer(x,29.389,-87.558,x,41.126,-116.906,.782,ash)
    for(let i=0;i<3;i++)drop(face(x,H(209),-87.558),0,13.429+2.203*i,-4.696-i*4.791,5.463+2.137*i,ice,1.379)
  }
  drape(-520.18,H(210),-95,PI/2,29.957,12.956)
  raven(-497.8,H(210),-117.8,-.704,1.439,4.17,1)
  screen(-490.544,-110.2,H(210),-7.6,15.2,3,13.946,PI/2)
  inlay(-516.8,H(210),-110.2,0,2.853,29.72)
  for(let j=0;j<4;j++){
    const z=-125.78-7.371*j
    const x=-498.145,h=9.713+j*2.778
    column(x,H(211),z,.693,h)
    const p=face(x,H(211),z,PI/2)
    for(const s of sides)plume(p,0,h-.213,0,s,h*.65,.849,-s*.114)
    p(kit.abacus,m.edge,0,h-.729,0,1.117,.856,1.18,bone,133,PI/8)
  }
  drape(-489.771,H(212),-170.577,0,14.451,8.217,ink)
  screen(-505.4,-170.327,H(212),-14.339,7.632,3,10.787)
  for(const s of sides){
    const z=-155.8+7.434*s
    for(let i=0;i<5;i++){
      const x=-478.8+i*span
      const p=face(x,H(213),z,s<0?0:PI)
      p(kit.lancetHood,m.edge,0,1.553,0,3.777,3.742,1.077,ash,183)
      p(kit.archivolt,metal,0,1.119,0,3.308,4.883,.29,gold,89)
      for(const t of sides){
        column(x+t*3.21,H(213),z,.48,4.741)
        plume(p,t*2.745,2.633,.476,t,5.217,1.011,t*.531,i%2?ash:verdigris,151)
      }
    }
  }

  // Higher roosts. Hanging, hollow flues gradually replace cages. At
  // the summit the same form opens into the five working wind valves.
  function pipes(p,u,y,v,n,r,low,high,c=brassTone){
    for(let i=-n;i<=n;i++){
      const t=i/(n+.174),x=u+i*r*2.53
      const h=low+(high-low)*cos(t*PI*.5)**1.3
      p(drum,metal,x,y+h*.5,v,r,h,r,c,170)
      for(const a of [r*.78,h-r*.67])p(drum,metal,x,y+a,v,1.22*r,.44*r,1.22*r,gold,112)
      p(kit.slit,m.plain,x,y+.488,v+r*.984,.774*r,h*.544,.234*r,night,110)
      p(kit.archivolt,metal,x,y+.488,v+1.013*r,.791*r,h*.544,.215*r,bronze,78)
      p(cap,m.edge,x,y+h+.797*r,v,r,1.744*r,r,ash,183)
      if(i%3===0)p(kit.garnet,m.glow,x,y+h+.973*r,v,.365*r,1.417*r,.373*r,ice,95)
    }
  }
  const brassTone=0xa56f46
  pavilion(214,19.896,ink,1.337)
  {
    const [x,y,z]=centre(214),p=face(x,y,z,PI/2)
    for(const s of sides){
      for(const t of sides){
        const a=t*17.883,b=s*14.498
        plume(p,a,11.138,b,-t,7.714,1.635,t*.959,verdigris,187)
        curl(p,a,5.817,b,-t,6.271,6.433)
        p(kit.ravenBill,metal,a,8.261,b,1.784,2.373,2.456,bronze,184,-t*PI/2)
      }
      const q=face(x,y,z+s*18.409,s<0?0:PI)
      for(const f of sides){
        pipes(q,f*8.579,9.261,.48,3,.358,4.831,9.733,iron)
        q(cube,m.edge,f*8.744,8.916,.071,12.457,.834,1.791,bone,197)
        q(kit.flyer,m.stone,14.617*f,5.126,.491,10.494,3.761,1.321,stone,193,f>0?PI:0)
        q(kit.flyerCap,m.edge,14.617*f,5.152,.478,10.494,3.761,1.364,bone,177,f>0?PI:0)
        q(drum,metal,3.562*f,14.148,.142,.113,10.997,.113,bronze,119)
        for(let k=0;k<3;k++)plume(q,f*(7.235+2.037*k),8.942,.441,-f,1.588+.313*k,.967,PI+f*.388,ink)
      }
      point(p,s*17.74,19.647,14.488,1.47,12.994,verdigris)
      p(kit.ravenBill,m.edge,s*17.869,18.445,14.667,1.418,2.213,1.668,ash,211)
      p(kit.escutcheon,metal,0,13.786,s*14.612,2.384,5.927,.743,bronze,211,s<0?PI:0)
      p(cube,metal,0,18.614,s*14.571,.271,3.061,.642,bronze,145)
      mask(face(x+14.964*s,y,z,s*PI/2),0,15.786,.332,1.756,verdigris)
      cage(x-4.127,y+19.785,z+9.477*s,1.424,4.82,s<0?6.64:8.679,s<0?ice:lamp)
    }
    inlay(x,y,z,0,4.613,34.92)
  }
  // Cold throat. The tapering counterforts stop either side of the
  // returning stair. The glass rosette is a cut-out above the sight line.
  for(const s of sides){
    const x=-437+s*14.561
    for(const z of [-171.618,-193.8]){
      const p=face(x,H(215),z)
      column(x,H(215),z,.863,11.781)
      point(p,0,11.34,0,1.368,8.775,ink)
      p(kit.counterfort,m.edge,0,2.171,0,.859,8.334,1.893,ash,183,-s*PI/2)
      for(let k=0;k<3;k++)plume(p,-s*1.318,6.833,.42*k,-s,6.913-.761*k,.772,s*(.316+k*.284),ash,129)
    }
    const p=face(-448.4,H(216),-220.4,-PI/2)
    const x1=-459.361
    column(x1,H(216),-220.4+s*10.769,.872,15.41)
    point(p,s*10.769,15.339,10.961,1.496,6.771,ink)
    for(let j=0;j<5;j++){
      const d=j*.263,k=9.427-.812*j
      plume(p,s*10.467,7.772+d,10.111-d,-s,k,1.667,s*(.218+.212*j),j%2?bone:ash,186)
    }
    drop(p,s*6.662,12.976,10.542,3.867,ice,1.361)
  }
  arch(face(-459.361,H(216)+6.913,-220.4,-PI/2),9.74,8.931,.666)
  {
    const p=face(-459.361,H(216),-220.4,-PI/2)
    p(cube,m.edge,0,15.332,0,21.487,.511,1.979,bone,223)
    ring(p,0,12.229,0,3.833,bronze)
    for(let j=0;j<9;j++){
      const a=j*PI*2/9
      p(kit.sun,metal,3.847*sin(a),12.229+3.847*cos(a),0,.272,.934,.471,gold,139,0,0,-a)
    }
    for(const s of sides){
      const q=face(-471.2,H(217),-224.2+s*7.372,PI/2)
      for(let i=-1;i<=1;i++){
        const x=-475+i*span
        column(x,H(217),-224.2+s*7.371,.53,5.813)
        point(q,0,5.411,(i-.5)*span,.751,4.387-i*.664,ink)
        q(kit.pennon,m.plain,0,2.183,(i-.5)*span,1.433,3.721,1.533,blood,115,s*PI/2)
      }
    }
  }
  // The carved wind wall is visible above the hearth several landings
  // below. Keep its central ridge low enough to retain the keep beyond.
  {
    const [x,y,z]=centre(218),north=-239.4,south=-201.4
    const outer=face(x,y,south),inner=face(x,y,south-1.047,PI)
    canopy(x,y+15.281,z,15.418,19.621,5.849,ink)
    for(const s of sides){
      const u=x+s*14.41
      for(const v of [south,north]){
        const p=face(u,y,v===north?v+.768:v-.768)
        p(kit.cornerShaft,m.stone,0,2.024,0,1.321,17.972,1.193,stone,449)
        p(kit.abacus,m.edge,0,15.104,0,1.693,1.24,1.673,bone,mid)
        point(p,0,19.319,0,1.887,9.437,ink,396)
      }
      for(const z1 of [south-7.632,z-3.8,north+7.632]){
        column(u,y,z1,.813,14.774)
        const p=face(u,y,z1,-s*PI/2)
        p(kit.ravenBill,m.edge,0,10.187,.64,1.477,1.844,2.219,ash,121)
        drop(p,0,10.356,2.991,5.653,lamp,1.496)
      }
      for(const f of sides){
        const d=f<0?2.737:11.799
        outer(kit.clusteredPier,m.stone,s*d,.696,.409,.521,14.444,.582,bone,271)
        outer(kit.abacus,metal,s*d,14.208,.441,.916,.654,.993,bronze,131)
      }
      sight(outer,s*7.278,1.312,.465,3.722,11.266,s<0?ice:lamp,389)
      outer(kit.tracery,m.edge,s*7.278,1.333,.837,3.611,11.13,.248,bone,202)
      outer(kit.pennon,m.plain,s*12.986,4.583,.917,.94,10.311,1.874,blood,167)
      point(outer,s*12.334,15.021,.949,1.156,5.3,ink,265)
      for(const v of [-11.411,11.411]){
        const p=face(x,y,z+v)
        p(cube,m.edge,0,14.562,0,28.906,.773,1.057,stone,141)
        p(cube,metal,0,14.143,0,28.206,.162,.617,bronze)
        drop(p,s*7.576,14.079,0,6.75+(v>0?2.181:0),s<0?ice:lamp,1.817)
      }
      pipes(inner,s*9.491,1.51,.397,4,.414,4.811,11.117,verdigris)
      inner(cube,m.edge,s*9.491,1.334,-.032,10.774,.712,1.78,stone,148)
      layout.block(x+s*9.491,south-1.049,5.407,.938,2.234).layer=y
    }
    inlay(x,y,z,0,5.271,36.481)
    inlay(x,y,z,PI/2,5.231,22.913,copper)
    mask(outer,0,9.217,1.038,2.242,ink,lamp)
    mask(inner,0,7.217,.114,2.554,verdigris)
    for(const r of [4.737,5.696])ring(inner,0,8.142,.034,r,bronze)
    cage(x,y+15.141,z,2.374,4.811,3.346,ice)
  }
  // Lanterns on the torn stair. The first arch is open to the hearth,
  // the second resolves sideways, keeping the five beaks in full view.
  screen(-498.113,-258.4,H(219),-19,19,5,13.722,PI/2)
  drape(-520.39,H(219),-262.2,PI/2,29.966,8.165,ink)
  for(const s of sides){
    const x=-509.2+s*25.741
    screen(x,-292.6,H(220),-15,15,4,s<0?16.423:10.742,PI/2)
    const q=face(x,H(220),-292.6,-s*PI/2)
    for(let i=0;i<3;i++){
      const u=(i-1)*7.486
      for(const t of sides)plume(q,u+2.313*t,3.138,.823,-t,7.916,1.416,t*.318,ash,151)
    }
    const u=-509.2+s*18.538
    column(u,H(221),-308.224,1.104,21.628)
    point(face(u,H(221),-308.224),0,21.227,0,1.736,s<0?12.316:8.251,ink,379)
    const w=-509.2+s*18.567
    column(w,H(221),-345.506,1.241,11.963)
    point(face(w,H(221),-345.506),0,11.511,0,1.698,8.978,verdigris,353)
    flyer(w,H(221)+7.524,-345.506,u,H(221)+19.163,-308.224,1.842)
    const p=face(u,H(221),-326.8,s>0?-PI/2:PI/2)
    for(let i=0;i<5;i++){
      const v=s*(i-2)*7.271
      const height=12.526+i*2.183
      drop(p,v,height,.2,height*.489,i===2?lamp:ice,1.422)
    }
    curl(face(u,H(221),-308.224),0,9.047,.954,-s,4.167,8.137)
  }
  inlay(-516.8,H(220),-292.6,0,3.413,22.847)
  inlay(-509.2,H(221),-316.88,0,2.715,13.363)


  // Optional summit. A partially collapsed watch post leads to the
  // dead trees. Their forks bend east, away from the enclosing crag.
  drape(-562.4,H(222),-330.412,0,37.746,10.724,ink)
  for(const s of sides){
    const z=-326.8+s*3.514
    for(const i of [0,1,2]){
      const x=-532-i*7.6
      const p=face(x,H(222),z)
      p(kit.ravenBill,metal,0,1.267,0,1.281,1.628,1.741,bronze,159,s<0?PI:0)
      p(kit.counterfort,m.edge,0,-6.632,0,.765,7.876,1.442,ash,219,s<0?PI:0)
      layout.block(x,z,.919,.696,3.31).layer=H(222)
    }
    const x=-592.8+s*10.951
    column(x,H(223),-337.896,.966,s<0?15.577:7.77)
    column(x,H(223),-315.518,.966,s<0?5.127:13.664)
    if(s<0){
      const p=face(x,H(223),-337.896)
      point(p,0,15.293,0,1.437,8.786,ink)
      p(kit.ravenBill,m.edge,0,11.473,.382,1.436,2.544,2.411,bone,245)
    }
  }
  flyer(-581.849,75.728,-337.896,-603.751,86.321,-337.896,1.44)
  flyer(-603.751,75.081,-315.518,-581.849,84.577,-315.518,1.522)
  raven(-596.6,H(223),-330.6,.848,1.517,3.659,1)
  drape(-589.463,H(224),-292.6,PI/2,29.716,11.576)
  screen(-600.4,-277.047,H(225),-18.58,18.58,5,12.473)
  screen(-600.4,-247.413,H(225),-18.58,18.58,5,15.19)
  flyer(-617.916,88.631,-277.047,-617.916,94.855,-247.413,.927,ash)
  for(let j=0;j<5;j++){
    const x=-600.4+(j-2)*span
    const p=face(x,H(225),-262.2)
    p(cube,m.edge,0,12.212,0,.582,.692,31.082,stone,221,0,-.091)
    for(const s of sides){
      const h=s<0?10.749:13.482
      plume(p,0,h-.742,s*14.451,-s,7.212,1.463,s*2.689,j%2?ash:ink)
    }
    drop(p,0,11.639,-3.591,6.087-2.871*sin(.831*j),ice,1.229)
  }
  drape(-634.6,H(226),-254.927,0,29.685,8.473,blood)

  // Faceted swept wood with an elliptical root section and tapered tips.
  function tree(x,y,z,a,k){
    const p=face(x,y,z,a),wood=0x493741
    layout.block(x,z,k*1.419,k*1.419,14*k).layer=y
    const branch=(nodes,r,c=wood)=>{
      const limb=grid(6,nodes.length-1,(u,v)=>{
        const [b,h,d]=nodes[Math.round(v*(nodes.length-1))]
        const w=r*(1-v*.965)*(1+.105*cos(3*tau*u))
        return [b+w*cos(u*tau+.297*v),h,d+w*sin(u*tau+.297*v)]
      },true,true)
      p(limb,m.edge,0,0,0,k,k,k,c,203)
    }
    branch([[0,0,0],[.031,1.412,.269],[-.44,3.68,.043],[.028,5.749,-.143],
      [1.83,8.337,-.31],[1.083,11.527,.167],[3.761,13.11,.521],[6.179,16.135,.641]],1.034)
    for(let j=0;j<7;j++){
      const s=j%2?-1:1,h=3.689+j*.913,b=h<6?-.374:(h-6)*.591
      const t=(1.7+.77*sin(1.84*j))*s,v=2.117*cos(2.137*j+.285)
      branch([[b,h,.04],[b+t,h+1.117,v*.417],[b+t*1.462,h+3.198,v],
        [b+t*2.284,h+4.053,v*1.184],[b+t*2.849,h+5.974,v*1.719]],.399-j*.019,iron)
      branch([[b+t*1.462,h+3.198,v],[b+t*1.241,h+4.541,v*1.36],[b+t*1.386,h+6.584,v*1.266]],.126,slate)
      if(j%3===0)drop(p,(b+t*2.284)*k,(h+4.053)*k,v*1.184*k,2.841*k,ruby,.884*k)
    }
    p(kit.abacus,m.edge,0,0,0,k*1.333,.493*k,k*1.343,ash,172,PI/8)
    ring(p,0,.039,0,k*1.576,bronze,-PI/2)
  }
  tree(-665,H(227),-254.6,0,1.418)
  tree(-657.4,H(227),-239.4,1.416,.842)
  tree(-672.6,H(228),-224.2,PI,.713)
  drape(-680.072,H(228),-220.4,PI/2,22.397,8.543,ink)
  {
    const [x,y,z]=centre(229)
    canopy(x,y+9.69,z,19.537,19.537,8.741,verdigris)
    for(const s of sides){
      const p=face(x+s*17.853,y,z,-s*PI/2)
      const v=-s*7.59
      mask(p,v,5.235,.156,1.571,iron,ruby)
      for(const t of sides){
        const u=x+s*17.867,w=z+t*17.867
        column(u,y,w,.869,9.768)
        const q=face(u,y,w)
        point(q,0,9.531,0,1.757,7.166,ink)
        q(kit.pinnacle,m.edge,0,12.513,0,.489,4.216,.489,slate,212)
        p(kit.pennon,m.plain,t*13.222,1.861,.429,1.639,7.538,1.613,blood,93)
        p(kit.moon,metal,t*13.239,5.681,.493,1.014,1.014,.397,bronze,78,0,0,-.742)
      }
      const q=face(x,y,z+s*17.768,PI*(s>0?1:0))
      pipes(q,0,2.144,0,5,.392,2.727,6.171,iron)
      q(cube,m.edge,0,2.119,-.292,11.914,.319,1.833,bone,129)
    }
    for(const s of sides){
      cage(x+7.618*s,y+9.467,z,1.119,3.627,1.357,ice)
      ring(face(x,y,z),0,.028,0,s<0?4.847:6.791,s<0?bronze:iron,-PI/2)
    }
  }
  // The summit is framed only at the sides. The gap above the northern
  // parapet is deliberately free all the way to the lord's red window.
  for(const s of sides){
    const z=-186.2+s*7.292
    for(let j=0;j<4;j++){
      const x=-638.4+j*span
      const p=face(x,H(230),z,s===1?0:PI)
      p(kit.lancetHood,m.edge,0,-7.471,.614,3.827,5.817,1.023,ash,269)
      p(kit.pennon,m.plain,0,-14.678,.661,2.121,12.692,2.872,blood,187)
      p(kit.moon,metal,0,-6.836,.707,1.286,1.286,.641,gold,136,0,0,-.683)
    }
    const u=-600.4+s*10.938
    for(const t of sides){
      const v=-216.6+t*14.669,h=t>0?14.726:6.689
      column(u,H(232),v,.836,h)
      const p=face(u,H(232),v)
      point(p,0,h-.045,0,t<0?1.073:1.431,t<0?4.681:8.426,ink)
      for(let i=0;i<5;i++){
        const l=(t<0?4.833:8.614)-.346*i
        plume(p,0,h*.635+.077*i,-.661+i*.251,s,l,1.181,-s*(.219+.276*i),i%2?ink:ash,235)
      }
      p(kit.ravenBill,metal,0,h-.668,.426,1.127,1.686,1.647,bronze,177,s*.369)
    }
    flyer(u,116.261,-231.269,u,126.137,-201.931,1.241)
    for(let i=0;i<4;i++){
      const z=-226.52+i*6.967
      cage(u,120.479+i*1.681,z,.583,1.743,3.162+.734*cos(2.57*i),i===2?lamp:ice)
    }
    const x=-596.6+s*14.755
    column(x,H(231),s<0?-171.89:-164.082,1.029,8.489)
    point(face(x,H(231),s<0?-171.89:-164.082),0,8.331,0,1.432,5.724,ink)
  }
  inlay(-608,H(231),-191.853,0,2.482,9.963)
  canopy(-570,H(233)+9.823,-182.4,11.539,11.494,12.557,ink)
  canopy(-570,H(234)+9.846,-239.4,11.559,15.296,6.465,slate)
  pipes(face(-570,H(234),-225.291,PI),0,2.572,0,7,.534,2.036,6.318,verdigris)
  for(const s of sides){
    const p=face(-570,H(233),-182.4+s*10.42,s>0?PI:0)
    for(let i=-2;i<=2;i++){
      p(kit.escutcheon,metal,3.573*i,2.161,.246,1.683,4.916,.902,iron,101)
      p(kit.garnet,m.glow,3.573*i,3.124,.464,.419,2.113,.328,i?ice:ruby,72)
    }
    p(cube,m.edge,0,7.431,.228,19.294,.429,1.382,ash,153)
  }
  // A horn protruding south marks the tongue balcony, low enough that
  // the separate summit is still visible above it.
  {
    const [x,y,z]=centre(487),p=face(x,y,z)
    p(kit.ravenBill,m.edge,0,-5.951,7.971,5.324,4.863,6.882,ash,318)
    p(kit.ravenBill,metal,0,-5.926,7.151,5.125,4.311,7.132,bronze,247)
    for(const s of sides){
      p(kit.cornerShaft,m.edge,s*3.15,-16.456,7.168,.976,16.46,.996,stone,266)
      p(kit.garnet,m.glow,s*2.853,-1.439,8.063,.463,.92,.614,lamp,184)
      p(kit.pinnacle,m.edge,s*3.136,1.122,7.277,.653,4.915,.653,ink,206)
    }
    ring(p,0,.032,-2.718,1.714,bronze,-PI/2)
    for(const s of sides)layout.block(x+3.135*s,z+7.277,.821,.821,6.198).layer=y
  }
  drape(-539.6,H(236),-269.422,0,37.389,8.732)
  screen(-550.644,-258.4,H(236),-10.977,10.977,3,8.648,PI/2)
  screen(-550.568,-212.8,H(237),-10.978,10.978,3,13.814,PI/2)
  for(let i=0;i<4;i++){
    const p=face(-544.21+i*6.315,H(237),-201.893)
    for(const s of sides)plume(p,.626*s,2.142,0,s,5.331-i*.53,.883,s*.152,ash)
  }
  canopy(-532,H(238)+9.714,-182.4,11.551,19.478,6.461,blood)
  mask(face(-542.141,H(238),-182.4,PI/2),0,5.261,0,1.427,ink,lamp)
  for(let i=0;i<6;i++){
    const p=face(-516.8+i*4.647,H(239),-193.421)
    p(kit.counterfort,m.edge,0,.012,0,.531,8.376-i*.571,1.33,ash,177)
    p(kit.ravenBill,metal,0,6.874-i*.571,1.04,1.175,1.223,1.619,bronze,117)
    layout.block(-516.8+i*4.647,-192.913,.742,.871,7.91-i*.571).layer=H(239)
  }
  screen(-471.2,-171.54,H(240),-18.63,18.63,5,10.661)


  // The descending line follows the valves' bronze return pipes. Split
  // the pressure line on the inside of the parapet into uneven sections.
  function conduit(x,y,z,a,len,n,r=.306){
    const p=face(x,y,z,a)
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*r*2.36
      p(drum,metal,u,0,0,r,len,r,i%2?verdigris:brassTone,154,0,PI/2)
      const count=Math.ceil(len/4.813)
      for(let j=0;j<=count;j++){
        const v=len*(j/count-.5)
        p(drum,metal,u,0,v,1.223*r,r*.743,1.223*r,gold,87,0,PI/2)
        if(i===0)p(cube,m.edge,0,-r*.375,v,n*r*2.863,r*.612,r*1.719,iron,136)
      }
    }
  }
  for(const s of sides){
    const z=-323+s*7.613
    conduit(-467.4,H(241)-.933,z,PI/2,45.556,3,.427)
    for(let i=0;i<5;i++){
      const x=-482.6+i*span
      const p=face(x,H(241),z,s===1?0:PI)
      p(kit.counterfort,m.stone,0,-5.273,.271,.719,5.422,1.46,ash,234)
      p(kit.abacus,m.edge,0,-.27,.879,.761,.321,.979,ash,134)
      p(kit.ravenBill,metal,0,.203,.621,.871,.981,1.172,bronze,109)
      p(drum,metal,0,.493,1.258,.287,2.74,.286,verdigris,131,0,PI/2)
      p(kit.ferrule,metal,0,.493,2.606,.349,.212,.313,gold,89,0,PI/2)
    }
  }
  screen(-429.4,-345.387,H(242),-14.941,14.941,4,13.692)
  drape(-414.628,H(242),-326.8,PI/2,36.974,7.811,blood)
  {
    const [x,y,z]=centre(242),p=face(x,y,z)
    const grate=grid(14,3,(u,v)=>{
      const a=tau*u,h=v*1.753
      return [sin(a)*(1+h*.19),h,cos(a)*(1+h*.19)]
    },true)
    for(const s of sides){
      const u=s*7.6
      p(disc,m.plain,u,.032,0,3.428,3.428,1,night,143,0,-PI/2)
      ring(p,u,.042,0,3.429,gold,-PI/2)
      for(let i=-3;i<=3;i++)p(cube,m.edge,u+i*.784,.048,0,.222,.035,2*Math.sqrt(11.31-(i*.784)**2),stone,89)
      for(const t of sides){
        const a=u+7.6*t*s,b=3.8*t*s
        p(grate,metal,a,0,b,.751,.917,.751,verdigris,109)
        p(kit.ferrule,metal,a,1.526,b,1.036,.343,1.032,bronze,107)
        p(disc,m.plain,a,1.644,b,.84,.84,1,night,87,0,-PI/2)
        layout.block(x+a,z+b,1.144,1.144,1.761).layer=y
      }
    }
  }
  screen(-414.643,-292.6,H(243),-14.888,6.914,3,9.273,PI/2)
  for(const [x,z,h] of [[-410.4,-278.116,92.834],[-403.277,-278.116,76.548],[-391.4,-277.811,70.341]]){
    const y=H(244),p=face(x,y,z)
    column(x,y,z,1.043,h-y)
    point(p,0,h-y-.411,0,1.546,8.777,ink)
    flyer(-414.039,y+7.781,-299.24,x,h-3.53,z,1.411)
    if(h>80){
      p(kit.pennon,m.plain,0,9.88,.987,2.831,19.144,2.414,blood,207)
      p(kit.moon,metal,0,19.763,1.06,1.936,1.936,1.52,gold,171,0,0,-.746)
    }
  }
  // The silent bell is a hollow casting with a stepped mouth, a broken
  // lip and an arrested clapper. Seen face-on at the bend of the stair.
  {
    const [x,y,z]=centre(245),p=face(x,y,z),high=21.7
    const levels=[[0,5.07],[.372,5.203],[.632,5.031],[.817,4.676],[1.558,4.266],
      [2.823,3.79],[4.376,3.382],[6.14,3.173],[6.383,3.364],[6.772,3.318],
      [7.173,3.141],[7.917,2.263],[8.163,1.11],[8.194,.017],[7.687,.017],
      [7.571,1.86],[6.562,2.791],[4.396,2.953],[2.511,3.323],[.897,4.017],[0,4.574],[0,5.07]]
    const cast=grid(32,levels.length-1,(u,v)=>{
      const [h,r]=levels[Math.round(v*(levels.length-1))]
      const a=tau*u-1.151+Math.max(0,4-h)*(.036*sin(9*h)+.017)
      const f=Math.max(0,1-h*.191)*.071
      return [r*sin(a+(1-2*u)*f),h,r*cos(a+(1-2*u)*f)]
    },false).toNonIndexed()
    cast.computeVertexNormals()
    const bellY=6.095,band=new T.CylinderGeometry(1,1,1,32,1,true)
    p(cast,metal,0,bellY,0,1,1,1,brassTone,342)
    for(const [h,r] of [[.489,5.152],[1.241,4.466],[4.571,3.391],[6.529,3.373],[7.178,3.152]]){
      p(band,metal,0,bellY+h,0,r,.163,r,bronze,187)
    }
    for(let i=0;i<12;i++){
      const a=i*PI/6,q=face(x,y+bellY,z,a)
      q(kit.escutcheon,metal,0,1.853,4.188,.756,2.442,.381,verdigris,144,0,-.324)
      q(kit.sun,metal,0,3.091,3.829,.583,1.123,.491,gold,121,0,-.273)
    }
    p(drum,metal,0,10.133,0,.246,9.926,.246,iron,162)
    p(kit.garnet,metal,0,4.113,0,.953,2.113,.943,bronze,149)
    p(drum,metal,0,16.219,0,.619,5.443,.627,iron,236)
    for(let j=0;j<5;j++)ring(p,0,14.417+j*.991,0,1.177,gold,0,136)
    for(const s of sides){
      const a=14.509*s
      for(const t of sides){
        const b=18.268*t
        const u=x+a,v=z+b
        column(u,y,v,1.169,high)
        point(face(u,y,v),0,high-.31,0,2.318,t===s?11.172:7.267,ink,368)
        flyer(u,y+10.037,v,x,y+high-.271,z,1.491,slate)
      }
      arch(face(x+a,y+9.634,z,PI/2),16.41,11.29,1.167,slate)
      arch(face(x,y+9.611,z+18.267*s),12.781,11.314,1.119,stone)
      p(cube,m.edge,a,21.744,0,3.356,1.292,38.671,bone,381)
      p(cube,m.edge,0,21.744,18.263*s,30.811,1.296,2.872,bone,381)
      p(cube,m.edge,0,19.448,.953*s,30.078,1.284,1.233,iron,273)
      p(cube,metal,s*1.613,17.855,0,.542,4.873,2.799,bronze,196)
      p(kit.ravenBill,m.edge,s*14.64,18.377,0,2.118,2.712,3.327,bone,213,s*PI/2)
      for(let i=-1;i<=1;i++)drop(p,s*(6.763+2.406*i),18.764,1.013*s,8.784+2.382*i,i===0?ice:lamp,1.829)
    }
    for(const r of [4.811,5.781,7.392])ring(p,0,.038,0,r,bronze,-PI/2)
    for(let j=0;j<16;j++){
      const a=j*PI/8
      p(kit.sun,metal,6.481*sin(a),.05,6.481*cos(a),.317,.789,.129,gold,71,a,-PI/2)
    }
    cage(x,y+high+.193,z,1.683,3.793,1.117)
  }
  drape(-383.418,H(246),-254.6,PI/2,29.381,9.149,verdigris)
  for(const s of sides){
    const p=face(-349.6,H(247),-224.2+s*14.217,s<0?0:PI)
    for(let i=-5;i<=5;i++)plume(p,2.911*i,8.464,.673,i>0?-1:1,3.773+2.162*cos(i*1.472),1.271,PI-(i/6)*.391,i%2?verdigris:ink)
    p(drum,metal,0,8.473,.716,.157,35.913,.157,bronze,113,0,0,PI/2)
    for(let j=-2;j<=2;j++)p(drum,metal,j*7.637,9.013,.713,.086,1.359,.086,bronze,98)
    cage(-349.6+8.451*s,H(247)+9.447,-224.2,1.466,3.913,2.214,lamp)
  }
  canopy(-349.6,H(247)+9.716,-224.2,19.324,15.384,8.641,slate)
  canopy(-319.2,H(248)+9.721,-228,11.61,11.61,9.314,ink)
  for(const s of sides){
    const p=face(-319.2,H(248),-228)
    ring(p,0,.032,0,s>0?4.747:3.763,bronze,-PI/2)
    mask(face(-319.2+10.272*s,H(248),-228,-s*PI/2),0,5.091,.127,1.211,verdigris,lamp)
  }
  screen(-300.656,-258.4,H(249),-18.683,18.683,5,9.826,PI/2)
  drape(-322.718,H(249),-258.4,PI/2,36.494,8.644,verdigris)


  // A bank of tall draft hoods throws a warm edge onto the return hearth.
  // The kiln can be traced back down past the rubbing shed into the tunnel.
  function chimney(x,y,z,k,h,c=slate){
    const p=face(x,y,z)
    layout.block(x,z,1.361*k,1.361*k,h).layer=y
    p(kit.counterfort,m.stone,0,0,-.821*k,k,h,.91*k,c,276)
    p(kit.cornerShaft,m.stone,0,0,0,k,h,k,c,418,PI/8)
    for(const f of [.081,.759,.959])p(kit.abacus,m.edge,0,h*f,0,k*1.113,.541*k,k*1.113,ash,218,PI/8)
    p(kit.abacus,metal,0,h,0,k*1.232,.296*k,k*1.232,bronze,167,PI/8)
    p(disc,m.plain,0,h+.303*k,0,.91*k,.91*k,1,night,158,0,-PI/2)
    for(let i=0;i<4;i++){
      const a=i*PI/2
      const q=face(x,y,z,a)
      q(kit.slit,m.glow,0,h*.799,.856*k,.232*k,h*.131,.162,lamp,195)
      q(kit.lancetHood,m.edge,0,h*.844,.947*k,.465*k,h*.082,.345,bone,114)
      point(q,0,h,.949*k,.271*k,1.347*k,ink,186)
    }
  }
  {
    const [x,y,z]=centre(250)
    for(const s of sides){
      const u=x+s*25.184
      // The court has chamfered corners. Corbels bridge the recesses
      // without dropping a shaft through the return passage below.
      for(const t of sides){
        box(u,y-1.189,z+13.722*t,5.55,2.364,12.679,m.stone,stone,0,331)
        box(u,y-.544,z+17.256*t,5.886,.647,6.263,m.edge,bone,0,297)
        const foot=face(u,y,z+17.252*t)
        foot(kit.pinnacle,m.edge,0,-1.873,0,2.961,6.853,3.062,ash,246,0,0,PI)
      }
      chimney(u,y,z-17.261,2.039,s>0?19.632:31.716)
      chimney(u,y,z+17.271,1.883,s>0?27.142:16.859)
      const v=s>0?15.733:22.127
      flyer(u,y+12.174,z-17.261,x,y+v,z-17.261,2.108)
      flyer(u,y+12.174,z+17.271,x,y+v,z+17.271,2.108)
      const p=face(x,y,z+17.259*s)
      p(cube,m.edge,0,21.931,0,2.724,1.392,2.779,stone,374)
      p(kit.clusteredPier,m.edge,0,15.215,0,1.107,7.436,1.107,ash,317)
      point(p,0,22.079,0,1.683,7.614,verdigris,371)
      cage(x,y+15.668,z+17.261*s,1.49,4.391,4.672,lamp)
      const q=face(x+14.614*s,y,z)
      q(kit.pennon,m.plain,0,7.268,-17.46,1.892,s<0?11.541:7.861,2.164,blood,159)
    }
    for(const s of sides){
      const u=x+s*11.4
      column(u,y,z+11.4,.847,11.794)
      const p=face(u,y,z+11.4)
      point(p,0,11.438,0,1.316,5.981,ink)
      p(kit.ravenBill,metal,0,7.966,.216,1.439,2.137,2.827,bronze,156,-s*PI/2)
      drop(p,-s*3.436,8.014,.216,4.326,lamp,1.409)
      ring(face(x,y,z),0,.041,0,s<0?8.695:9.187,bronze,-PI/2)
    }
  }
  screen(-323.428,-330.6,H(251),-14.683,14.683,4,8.149,PI/2)
  pavilion(252,17.237,blood)
  for(const s of sides){
    const p=face(-330.6,H(252),-361)
    p(kit.pennon,m.plain,6.963*s,2.703,-14.162,4.293,14.616,1.894,blood,142)
    p(kit.escutcheon,metal,6.963*s,5.486,-13.923,2.158,4.953,.348,bronze,121)
    p(kit.moon,metal,6.963*s,8.496,-13.616,1.406,1.406,.362,pearl,117,0,0,-.758)
    for(let i=-1;i<=1;i++)drop(p,6.963*s+i*1.77,16.921,-8.361,10.062-1.676*Math.abs(i),lamp,1.337)
  }
  for(let i=0;i<4;i++){
    const x=-311.6+i*span
    for(const s of sides){
      const z=-361+s*7.288
      const p=face(x,H(253),z)
      p(kit.pinnacle,m.edge,0,1.008,0,.481,2.812,.481,bone,176)
      p(kit.grilleSpike,metal,0,3.216,0,.934,3.547,.941,bronze,152)
      layout.block(x,z,.592,.592,5.112).layer=H(253)
      for(const j of [-1,1])plume(p,0,2.143,.132*j,j,3.872,.744,-j*.599,ash)
    }
  }
  screen(-269.8,-375.78,H(254),-14.845,14.845,4,10.532)
  breezeway(-269.8,H(254),-361,0,14.494,14.914,verdigris)
  drape(-270.113,H(255),-334.4,PI/2,21.953,6.893)
  screen(-254.924,-334.4,H(256),-11.061,11.061,3,8.368,PI/2)
  // The broad span over the low stair lands on the ash-gallery wall.
  arch(face(-292.6,H(250)-17.627,-311.6,PI/2),10.463,14.646,7.067,slate)
  arch(face(-281.2,H(276)-18.913,-296.4),10.714,15.772,3.371,stone)
  pavilion(257,14.279,ink,.591)
  for(const s of sides){
    const p=face(-292.6,H(257),-311.6)
    for(let i=-1;i<=1;i++){
      const q=face(-292.6+s*6.898,H(257),-311.6+i*6.512,-s*PI/2)
      q(kit.pennon,m.plain,0,4.422,.224,2.821,7.247,2.416,ash,101)
      q(kit.crownMark,metal,0,6.339,.421,1.479,2.229,.124,ink,72)
    }
    p(drum,metal,s*6.833,11.631,0,.13,21.446,.13,bronze,91,0,PI/2)
  }
  screen(-281.2,-285.462,H(258),-10.819,10.819,3,7.673)
  chimney(-263.084,H(259)+9.583,-288.8,1.937,21.479)
  // Above the rock gallery, four high chimney stacks mark the line of
  // the old kiln. Lighter double arches shelter the open-air music room.
  for(let i=0;i<4;i++){
    const x=-301.244,z=-163.4-15.2*i
    chimney(x,H(260),z,1.473,17.542+7.149*sin(i*1.867),i%2?slate:ink)
    if(i===3)continue
    arch(face(x,H(260)+4.993,z-7.6,PI/2),6.251,5.056,.732,slate)
    if(i%2===0)conduit(x,H(260)+10.813,z-7.6,0,15.1,2,.382)
  }
  screen(-322.473,-186.2,H(260),-29.837,29.823,8,9.739,PI/2)
  {
    const [x,y,z]=centre(261)
    for(const s of sides){
      const u=x+s*14.612
      const p=face(u,y,z,PI/2)
      for(const t of sides){
        column(u,y,z+14.719*t,.691,14.22)
        point(p,-14.719*t,13.661,0,1.299,5.711,ink)
      }
      arch(face(u,y+4.913,z,PI/2),12.894,8.666,.689)
      for(let i=-6;i<=6;i++){
        const v=i*1.584
        if(s<0&&v<0.2)continue
        const h=12.781-.479*Math.abs(i)-.041*i*i
        p(drum,metal,v,1.222+.5*h,0,.059,h,.059,bronze,94)
        p(kit.ferrule,metal,v,2.673+.187*i,0,.173,.764,.173,gold,85)
      }
      const centre=s<0?7.374:0,length=s<0?14.563:28.882
      p(cube,m.edge,centre,1.121,0,length,.394,.668,bone,117)
      layout.block(u,z-centre,.46,.5*length,1.411).layer=y
    }
    for(const t of sides)arch(face(x,y+6.832,z+t*14.612),13.119,6.921,.689)
  }
  // Fan vaults in the wind window and the purple room, with differing
  // ridge heights so both remain identifiable from the upper wing.
  pavilion(263,15.179,verdigris,1.011)
  for(const s of sides){
    const x=-376.2+s*9.789,y=H(263),z=-140.6
    const p=face(x,y,z)
    for(const t of sides){
      p(kit.pennon,m.plain,0,5.81,11.736*t,2.369,9.022,2.713,verdigris,142)
      drop(p,s*2.476,14.533,9.733*t,t>0?8.12:5.39,t>0?ice:lamp,1.283)
    }
    for(let j=-2;j<=2;j++)plume(p,j*1.693,14.343,13.866,-s,6.784-j*.748,1.077,PI+s*(.249+j*.161),j%2?ink:ash)
  }
  screen(-391.789,-163.4,H(265),-14.949,14.949,4,9.636,PI/2)
  const violet=0x633e82
  pavilion(266,16.251,violet,1.088)
  {
    const [x,y,z]=centre(266),p=face(x,y,z)
    for(const s of sides){
      const a=18.176*s
      for(const t of sides){
        const b=9.272*t
        p(kit.pennon,m.plain,a,4.953,b,4.389,10.726,4.611,violet,154,-s*PI/2)
        p(kit.moon,metal,a-.223*s,10.813,b,1.613,1.613,1.317,gold,96,-s*PI/2,0,-.701)
        for(let i=0;i<5;i++)plume(p,a,11.611,b+i*.181,-s,11.281-i*1.233,2.241,s*(2.318-.227*i),i%2?violet:ink,188)
      }
      cage(x+7.613*s,y+16.043,z,1.924,4.991,4.419,new T.Color(1.611,.516,2.013))
      ring(p,0,.044,0,s<0?5.331:6.311,gold,-PI/2)
    }
    mask(face(x,y,z-14.789),0,12.274,.448,1.933,violet,lamp)
  }
  drape(-421.483,H(267),-220.4,PI/2,22.184,8.191,violet)
  for(const s of sides){
    const z=-224.2+s*7.376
    screen(-383.8,z,H(268),-14.958,14.958,4,9.894)
    for(let i=0;i<4;i++){
      const p=face(-395.2+i*span,H(268),z)
      p(kit.slit,m.glass,0,1.051,0,3.132,8.363,.131,bone,141)
      p(kit.tracery,m.edge,0,1.051,-s*.26,3.132,8.376,.217,ash,127)
      // The first two singing windows use the actual north glazing. Set
      // the brass fillets on its tracery and leave the floor beneath open.
      if(s<0&&i<2){
        p(kit.giltRib,metal,0,1.051,.297,3.11,8.348,.056,gold,86)
        // Match the three actual openings, leaving their glass uncovered.
        for(const j of [-1,0,1]){
          p(kit.dialRim,metal,j*.686,j?7.082:7.953,.273,.597,.444,.45,gold,67)
        }
        p(cube,m.edge,0,1.047,0,6.392,.326,.634,slate,103)
        p(cube,metal,0,1.226,.251,6.396,.057,.164,bronze,67)
        for(const j of [-1,0,1]){
          const a=j*1.763
          p(kit.giltRib,metal,a,1.226,.293,.753,j?3.769:4.969,.067,bronze,65)
          p(kit.star,metal,a,j?5.027:6.227,.314,.163,.249,.17,gold,52)
        }
      }
      const x=-395.2+i*span
      layout.block(x,z,.1+3.132,.343,9.471).layer=H(268)
    }
  }
  canopy(-395.2,H(269)+9.766,-311.6,11.586,11.586,7.743,ink)
  screen(-406.211,-342,H(270),-18.558,18.558,5,15.379,PI/2)
  screen(-384.112,-342,H(270),-18.558,18.558,5,11.189,PI/2)
  drape(-395.2,H(270),-360.623,0,21.977,8.857,ink)
  pavilion(271,13.68,verdigris)
  {
    const [x,y,z]=centre(271),p=face(x,y,z)
    ring(p,0,7.423,0,4.273,bronze,-PI/2)
    for(let j=0;j<12;j++){
      const a=j*PI/6,q=face(x,y,z,a)
      q(drum,metal,0,10.224,4.276,.077,6.4,.077,bronze)
      q(kit.garnet,m.glow,0,6.941,4.291,.183,.69,.148,ice,82)
      plume(q,0,7.46,4.281,j%2?-1:1,4.21-.667*(j%3),.681,PI,ink)
    }
  }
  breezeway(-357.2,H(272),-368.6,0,10.781,17.731)
  raven(-353.4,H(272),-368.6,-1.716,1.676,3.932,-1)
  drape(-349.94,H(273),-342,PI/2,21.678,8.436)
  screen(-384.163,-114,H(275),-10.995,10.995,3,10.516,PI/2)


  // The return legs of the moon crossing are vaulted in the other
  // direction. Their spring lines sit on existing bridge piers, entirely
  // clear of the single-file walk, incense room and wine tunnel below.
  for(const [x,z,a,b,h] of [[-60.8,-326.8,25.49,10.511,18.86],[57,-326.8,24.16,7.139,17.26]]){
    const y=deck-1.88-1.07*h
    // Three narrow ribs allow light into the cart passage below.
    arch(face(x,y,z,PI/2),a,h,1.297,slate,429)
    for(const t of sides)box(x,y+1.417,z+t*28.153,b*2.084,2.075,2.373,m.edge,ash,0,288)
    for(const s of sides){
      arch(face(x+s*(b-.942),y+1.124,z,PI/2),a,h-1.054,1.255,slate,429)
      const p=face(x,deck,z+s*22.818)
      p(cube,m.edge,0,-5.036,0,2.128*b,.967,1.423,stone,241)
      for(const t of sides)drop(p,t*b*.459,-5.168,.122,6.887,s<0?ice:lamp,1.572)
    }
    for(const s of sides){
      const p=face(x+s*b,deck,z,PI/2)
      p(cube,m.edge,0,-1.778,0,2.233*a,.653,1.441,bone,441)
      p(cube,metal,0,-1.562,.377,2.241*a,.177,.761,copper,192)
      for(const t of sides){
        p(kit.counterfort,m.stone,26.837*t,-17,0,1.817,15.996,1.483,ash,267)
        p(kit.lancetHood,m.edge,22.761*t,-6.871,.894,2.818,3.88,1.62,bone,244)
        p(kit.pinnacle,m.edge,26.713*t,-2.511,.628,.83,2.456,.864,slate,224)
      }
    }
  }
  for(const t of [-1,0,1]){
    arch(face(-60.8,14.471,-357.2+11.794*t),17.066,18.296,1.543,slate,454)
    arch(face(49.4,15.553,-357.2+12.763*t),12.783,17.241,1.421,stone,429)
  }
  for(const x of [-72.2,-49.4])for(const s of sides){
    const p=face(x,deck,-326.8+s*13.621)
    p(kit.pinnacle,m.edge,0,1.021,0,.83,4.582,.832,slate,224)
    p(kit.garnet,m.glow,0,4.492,0,.242,1.541,.293,ice,139)
    layout.block(x,-326.8+s*13.621,.941,.941,6.11).layer=deck
  }
  // On the eastern rib the paired finials pin back the two folded wings.
  for(const s of sides){
    const z=-323+s*10.873,p=face(57,deck,z)
    for(const t of sides){
      const x=57+t*7.291
      column(x,deck,z,.651,9.661)
      point(p,t*7.291,9.328,0,1.163,5.363,ink)
      p(t<0?kit.batWing:kit.leftBatWing,metal,7.18*t,8.661,-.136,7.29,5.136,4.191,ink,154)
      p(t<0?kit.batHem:kit.leftBatHem,metal,7.18*t,8.661,.187,7.29,5.136,4.191,bronze,116)
    }
    arch(face(57,deck+4.115,z),6.488,5.283,.512)
    drop(p,0,9.117,.131,4.843,ice,1.411)
  }
  // The ivory ribs rise from the bat gate's two existing piers. Keep
  // the hanging ice drop and the full headroom of the stair approach.
  const tusk=rings([[0,.307,.257,0,0],[.58,.373,.273,0,.091],[2.1,.261,.222,0,.77],
    [3.495,.182,.181,0,2.492],[4.218,.078,.091,0,4.508],[4.437,.003,.003,0,5.621]],11,21)
  for(const s of sides){
    const p=face(57,deck,-323+s*10.873)
    for(const t of sides)for(let j=-1;j<=1;j++){
      const x=t*7.056,z=.906*j
      p(tusk,m.edge,x,3.053,z,1-j*.083,1-j*.11,1,bone,114,t>0?PI:0)
      p(kit.abacus,metal,x,3.041,z,.418,.468,.413,bronze,68)
      p(kit.abacus,metal,x-t*.067,3.667,z,.391,.153,.394,gold,67)
      if(j)for(const h of [2.977,3.438])p(cube,metal,t*7.281,h,z*.5,.456,.143,1.153,iron,72)
    }
  }
  // A red double-pitched roof caps the four bays of the return bridge.
  // Its posts spring from the rail ends, leaving both doorways open.
  {
    const [x,y,z]=centre(307),p=face(x,y,z)
    const pitch=Math.atan2(3.367,4.024),length=Math.hypot(3.367,4.024)
    p(cube,metal,0,10.846,0,30.79,.231,.339,bronze,123)
    for(const s of sides){
      p(cube,m.edge,0,9.122,s*2.018,30.6,.277,length,blood,198,0,s*pitch)
      p(cube,m.edge,0,7.335,s*3.786,30.513,.406,.494,slate,145)
      p(cube,metal,0,7.166,s*3.965,30.533,.099,.191,gold,84)
      for(let i=-8;i<=8;i++){
        const u=i*1.9
        p(cube,metal,u,9.29,s*2.007,i%4?.074:.194,.111,length,bronze,103,0,s*pitch)
        if(i%4)continue
        p(kit.clusteredPier,m.edge,u,1.087,s*3.765,.243,6.252,.234,ash,107)
        for(const h of [1.207,4.898,6.933])p(kit.abacus,metal,u,h,s*3.768,.313,.201,.313,gold,73)
        point(p,u,7.46,s*3.753,.487,2.121,slate,129)
        if(s>0)continue
        const q=face(x+u,y,z,PI/2)
        q(kit.archivolt,m.edge,0,3.142,.193,3.661,5.311,.381,stone,136)
        q(kit.giltRib,metal,0,3.165,.218,3.656,5.339,.029,gold,98)
        q(kit.giltRib,metal,0,3.165,-.188,3.656,5.339,.029,gold,98)
        if(i%8===0){
          drop(q,0,8.378,0,1.431,lamp,.837)
          q(kit.moon,metal,0,9.233,.041,.669,.669,.614,gold,101,0,0,-.815)
        }
      }
    }
  }
  // Two separate descents to the south lower court. The nearer one
  // carries a hand-bent iron windscreen while the other is canvas-covered.
  drape(-209.549,H(288),-273.6,PI/2,22.187,8.196,ink)
  screen(-216.963,-250.8,H(289),-11.037,11.037,3,11.137,PI/2)
  {
    const [x,y,z]=centre(290)
    for(const s of sides){
      const u=x+s*7.213,p=face(u,y,z,PI/2)
      for(let i=-2;i<=2;i++){
        const v=span*i
        p(kit.lancetHood,m.edge,v,3.154,0,3.762,4.415,.832,bone,181)
        for(let j=-2;j<=2;j++){
          const a=v+j*1.156
          const h=7.203-1.407*Math.abs(j)
          p(kit.grilleSpike,metal,a,1.126,.087,1.926,1.881*h,2.413,iron,109)
          p(kit.abacus,metal,a,h*.829,.093,.317,.387,.332,gold,103)
        }
        const w=v-3.8
        column(u,y,z-w,.42,4.018)
        plume(p,w,2.826,.09,s,6.373,.938,-s*.143)
      }
      column(u,y,z-18.671,.456,4.018)
      layout.block(u,z,.621,18.781,8.424).layer=y
    }
  }
  drape(-231.476,H(291),-186.2,PI/2,29.927,7.226)
  arch(face(-224.2,8.823,-174.8,PI/2),2.981,6.267,6.87,stone)
  for(const s of sides){
    const x=-220.4+s*10.917
    conduit(x,H(292)+5.191,-155.8,0,29.667,2,.269)
    for(const t of sides)column(x,H(292),-155.8+14.741*t,.489,5.711)
    for(let i=0;i<3;i++){
      const z=-145.024-i*9.137
      const p=face(x,H(292),z)
      p(kit.ravenBill,metal,0,4.469,0,.89,.874,1.426,bronze,112,-s*PI/2)
      drop(p,-s*1.341,4.883,0,1.687,ice,.792)
    }
  }
  screen(-197.6,-155.321,H(293),-10.933,10.933,3,7.294)
  canopy(-178.6,H(294)+8.277,-148.2,8.024,8.067,4.441,verdigris)
  for(const s of sides)for(const t of sides)column(-178.6+7.067*s,H(294),-148.2+7.139*t,.579,8.672)
  pavilion(295,16.185,ink)
  for(const s of sides){
    const p=face(-114+s*10.686,H(295),-269.8,s>0?-PI/2:PI/2)
    for(let j=0;j<3;j++){
      const u=(j-1)*7.627
      p(kit.pennon,m.plain,u,4.773,.824,3.162,11.256,3.982,j===1?ink:verdigris,151)
      p(kit.moon,metal,u,9.679,.889,1.653,1.653,.534,gold,118,0,0,-.672)
      drop(p,u,15.835,1.419,10.188+1.211*sin(j*2.173),ice,1.344)
    }
  }
  screen(-103.104,-243.2,H(296),-11.043,11.063,3,10.264,PI/2)
  {
    const [x,y,z]=centre(297)
    const p=face(x,y,z)
    for(const s of sides){
      const u=x+s*14.511
      for(const t of sides){
        const v=z+t*10.744
        column(u,y,v,1.069,13.784)
        point(face(u,y,v),0,13.376,0,1.693,8.073,ink)
      }
      arch(face(x,y+5.281,z+s*10.744),12.944,7.837,.931)
      arch(face(u,y+5.284,z,PI/2),9.514,7.853,.914)
    }
    canopy(x,y+13.643,z,15.282,11.588,8.214,ink)
    mask(p,0,10.963,11.697,1.419,iron,lamp)
    p(kit.cornerShaft,m.edge,0,16.447,0,4.895,9.828,4.895,slate,451,PI/8)
    p(kit.abacus,m.edge,0,25.683,0,5.89,1.297,5.89,ash,339,PI/8)
    point(p,0,26.617,0,5.928,16.729,ink,476)
    for(let j=0;j<8;j++){
      const q=face(x,y,z,j*PI/4)
      sight(q,0,21.023,4.332,.943,4.217,j%2?ice:lamp,247)
    }
  }
  drape(-155.432,H(298),-247,PI/2,29.821,8.919)
  const sail=grid(14,8,(u,v)=>[(u-.5)*2,.76*cos(v*PI*2)-.167*sin(u*11*PI),v*2-1],false,true)
  {
    const [x,y,z]=centre(299),p=face(x,y,z)
    for(const s of sides){
      for(const t of sides){
        const u=x+s*10.694,v=z+t*10.68
        column(u,y,v,.481,10.612)
        point(face(u,y,v),0,10.279,0,.701,2.732,verdigris)
      }
      p(drum,metal,0,10.173,10.728*s,.177,22.613,.177,brassTone,124,0,0,PI/2)
    }
    p(sail,m.plain,0,9.283,0,11.246,1.317,11.014,blood,206)
    for(let i=-2;i<=2;i++)drop(p,i*3.801,8.019,0,2.661-.917*cos(i*1.81),lamp,.971)
    p(drum,metal,0,8.034,0,.179,22.487,.179,bronze,151,0,0,PI/2)
  }
  screen(-133.379,-319.2,H(301),-10.943,10.943,3,8.463,PI/2)
  // Opaline runnels cross the short eastern spur and disappear into a
  // ribbed cistern. A silver-blue bead marks the cold inlet, a red one
  // the lower spillway. The tread and the lower arches stay unobstructed.
  {
    const [x,y,z]=centre(309),p=face(x,y,z)
    for(const s of sides){
      const u=5.377*s
      p(plane,m.tide,u,.029,0,1.276,30.222,1,new T.Color(.201,.295,.479),127,0,-PI/2)
      for(const t of sides)p(cube,metal,u+.791*t,.037,0,.157,.033,30.229,bronze,117)
      for(let i=-2;i<=2;i++){
        const w=x+7.098*s,v=z+7.619*i
        const q=face(w,y,v,-s*PI/2)
        p(kit.sun,metal,u,.041,i*span,.387,.927,.166,gold,81,0,-PI/2)
        q(kit.ravenBill,m.edge,0,1.427,0,1.136,.958,1.118,ash,141)
        q(kit.garnet,m.glow,0,1.044,1.687,.179,.794,.271,i<0?ruby:ice,96)
        q(kit.counterfort,m.edge,0,.092,-.133,.576,1.834,1.784,bone,121)
        layout.block(w-1.081*s,v,1.279,.922,2.618).layer=y
      }
    }
  }
  drape(102.6,H(310),-360.651,0,29.479,6.884,blood)
  for(const s of sides){
    const x=79.8+s*6.714
    // Keep the three pipes inside the shaft. The east stair climbs a
    // full storey under this run, so skip the plummet over its centre.
    const inlet=79.8+s*5.197
    conduit(inlet,H(311)+8.492,-342,0,37.163,3,.482)
    for(let j=-2;j<=2;j++){
      if(s>0&&j===-1)continue
      drop(face(inlet,H(311),-342+j*span),0,8.492,0,3.28+.774*sin(j*1.731),s<0?ruby:ice,1.247)
    }
    conduit(x,H(312)+5.736,-311.6,0,21.747,2,.361)
    for(const t of sides)column(x,H(312),-311.6+10.547*t,.492,6.173)
  }
  arch(face(87.4,H(313)+5.166,-288.8),12.842,13.827,9.867,slate)
  // Expose the ribs of the deep vault. The two rows of crystal plummets
  // follow the red stone veins in the paving beneath the crossing.
  const ledge=face(87.4,H(313),-288.8)
  for(const z of [-8.73,-4.365,0,4.365,8.73]){
    ledge(kit.archivolt,m.edge,0,4.949,z,12.684,13.686,.473,bone,131)
    ledge(kit.giltRib,metal,0,4.864,z,12.576,13.597,.235,gold,113)
    for(const s of sides){
      ledge(cube,m.edge,s*13.527,5.117,z,2.379,.672,.854,ash,111)
      ledge(cube,metal,s*13.451,4.864,z,2.379,.162,.858,bronze,101)
      curl(ledge,s*13.72,4.709,z,s,1.113,1.29)
      drop(ledge,s*6.728,18.336,z,z===0?10.318:8.191,ruby,1.264)
    }
  }
  for(const s of sides){
    const x=87.4+14.388*s
    for(const t of sides)column(x,H(313),-288.8+10.689*t,.821,17.184)
    const p=ledge
    p(cube,m.edge,s*14.376,5.132,0,.851,.821,21.394,slate,128)
    p(cube,metal,s*13.926,5.086,0,.074,.152,21.387,bronze,108)
    p(plane,m.ruby,s*6.728,.038,0,.766,20.367,1,0x8f5863,89,0,-PI/2)
    p(cube,metal,s*7.242,.037,0,.103,.036,20.369,bronze,72)
  }
  screen(72.742,-266,H(314),-10.912,10.912,3,8.647,PI/2)
  for(const s of sides){
    const x=68.4+s*8.931
    conduit(x,H(315)+6.757,-243.2,0,22.256,3,.604)
    cage(x,H(315)+6.322,-243.2,.913,1.713,1.361,s<0?lamp:ice)
    const p=face(68.4+s*2.917,H(315),-253.471)
    pipes(p,0,2.347,.069,2,.464,3.768,5.124,verdigris)
    p(cube,m.edge,0,2.194,-.419,5.649,.356,1.943,ash,119)
    p(cube,metal,0,2.337,.557,5.64,.107,.23,bronze,92)
    for(const t of sides)p(drum,metal,2.724*t,5.834,.061,.087,7.46,.087,bronze,99)
  }
  screen(60.8,-224.626,H(316),-10.827,10.827,3,6.471)



  // A row of flying corbels carries only the columns over clipped
  // corners. The rail and the opening in the walking surface stay intact.
  function corbel(id,x,z,dx,dz,r){
    const y=H(id),p=face(x,y,z),h=6.703+r
    p(kit.abacus,m.edge,0,-1.193,0,r,1.188,r,bone,245,PI/8)
    p(kit.cornerShaft,m.stone,0,-h,0,r*.681,h-.882,r*.681,stone,271,PI/8)
    p(kit.pinnacle,m.edge,0,-h+.353,0,r*.846,2.264*r,r*.846,slate,248,0,0,PI)
    for(const [u,v] of [[dx,0],[0,dz]]){
      if(!u&&!v)continue
      flyer(x+u*8.82,y-h,z+v*8.82,x,y-1.152,z,1.422,slate)
      p(cube,m.stone,u*4.44,-1.431,v*4.44,u?9.052:r*1.11,1.282,v?9.052:r*1.11,ash,246)
    }
  }
  corbel(139,-171,-117.8,-1,1,1.096)
  corbel(139,-193.8,-102.6,0,-1,3.162)
  corbel(148,-215.946,-164.054,1,-1,1.473)
  corbel(148,-171.654,-193.146,-1,1,1.473)
  corbel(168,-209,-376.2,1,1,1.316)
  for(const s of sides){
    for(const t of sides){
      corbel(220,-509.2+25.741*s,-292.6+15*t,-s,-t,1.357)
      if(t<0||s>0)corbel(287,190+s*18.346,-296.4-t*18.346,-s,t,1.527)
      if(t<0||s<0)corbel(229,-661.2+s*17.867,-190+t*17.867,s<0&&t<0?0:-s,-t,1.56)
    }
    corbel(221,-509.2+s*18.567,-345.506,-s,1,1.748)
  }


  return windOrgan(parts)
}
