import * as T from './vendor/three.js'
import {PI,sin,cos} from './geometry.js'

// The foreground colonnade and the eagle portal overlap in the entrance view.
// The centre bay is open from the sun pavement all the way to the stair.
export function procession({layout,fitted,m,kit,put,box,cube,drum,cap,arch,disc}){
  const sides=[-1,1],slate=0x454452,flint=0x807c83,salt=0xd2caca,iron=0x393745
  const bronze=0xb98348,gold=0xf7cc91,claret=0x76172c,lead=0x48495a
  const candle=new T.Color(1.17,.64,.246),silver=new T.Color(.73,1.34,2.31)
  const stone=(x,y,z,w,h,d,c,r=0,mat=m.stone,far=650)=>box(x,y,z,w,h,d,mat,c,r,far)
  const carve=(g,x,y,z,w,h,d,c,mat=m.edge,r=0,range=492)=>put(g,mat,x,y,z,w,h,d,c,r,0,0,range)
  // Reverse the yaw and shift by the relief's depth on a left-hand scroll.
  function scroll(x,y,z,s,size,depth){
    for(const [g,d,v,c,mat] of [[kit.volute,depth,0,salt,m.edge],[kit.scrollFillet,.16,.12,bronze,m.bronze]])
      carve(g,x,y,z+v-(s<0?d:0),size,size,d,c,mat,s<0?PI:0)
    carve(disc,x+s*.612*size,y+.26*size,z+.14,.056*size,.056*size,1,gold,m.bronze)
  }
  function needle(x,y,z,w,h){
    carve(kit.pinnacle,x,y,z,w,h,w,lead)
    carve(cap,x,y+h*.964,z,w*.162,h*.17,w*.162,bronze,m.bronze)
  }
  function standard(x,y,z,w,h,r=0){
    const c=cos(r),s=sin(r)
    function layer(g,mat,a,b,p,d,e,t,col){
      carve(g,x+a*c+p*s,y+b,z-a*s+p*c,d,e,t,col,mat,r,330)
    }
    layer(kit.pennon,m.plain,0,0,0,w,h,2.1,claret)
    layer(cube,m.bronze,0,h,.05,2.59*w,.152,.156,gold)
    for(const k of sides){
      layer(cube,m.bronze,k*.927*w,h*.574,.055,.037*w,.809*h,.076,bronze)
      layer(cap,m.bronze,k*1.21*w,h+.17,.05,.143,.719,.143,gold)
    }
    layer(kit.dialRim,m.bronze,0,h*.574,.068,w*.482,w*.482,.69,bronze)
    layer(kit.star,m.bronze,0,h*.574,.115,w*.743,2.34*w,.194,gold)
    layer(disc,m.glow,0,h*.574,.149,.073*w,.073*w,1,candle)
    layer(drum,m.bronze,0,-.17,0,.062,.41,.062,gold)
  }
  function pier(x,z,w,h,base,flags,capped=false){
    const R=w*1.235
    stone(x,(base+h)*.5,z,w*1.76,h-base,w*1.8,flint)
    for(const [y,r,b] of [[base,1.27,1.43],[base+1.33,1.16,.53],[base+2.81,1.05,.59],[h-3.59,1.04,.53],[h-1.42,1.18,.64],[h-.67,1.24,.72]]){
      stone(x,y+b*.5,z,2*r*w,b,2*r*w,flint,0,m.edge)
      stone(x,y+b,z,2*r*w+.13,.14,2*r*w+.13,salt,0,m.edge)
    }
    for(const side of sides){
      const a=x+.748*w*side
      for(const k of sides){
        const v=z+k*.761*w
        carve(kit.clusteredPier,a,base+1.23,v,.412*w,h-base-2,.412*w,salt)
        for(const b of [base+1.73,h-3.62,h-1.56])
          carve(kit.abacus,a,b,v,.535*w,.704,.535*w,flint)
      }
      if(!capped)needle(a,h,z-.53*w,.404*w,w*3.61)
      if(flags)scroll(x+side*.27*w,h-5.42,z+R,-side,w*1.84,.99)
    }
    if(capped)return
    stone(x,h+1.54,z,w*1.37,3.11,w*1.37,slate)
    needle(x,h+2.91,z,w*.92,w*6.05)
    if(flags){
      const y=base+3.92
      standard(x,y,z+R+.14,w*.73,h-y-5.85)
      standard(x-Math.sign(x)*(1.22*w+.18),y,z,w*.698,h-y-6.42,-Math.sign(x)*PI/2)
    }
  }
  function niche(x,y,z,w,h,lit=true){
    carve(kit.ogive,x,y,z,w,h,.667,iron,m.plain)
    carve(kit.archivolt,x,y,z+.378,w,h,.684,salt)
    carve(kit.tracery,x,y,z+.139,w,h,.161,flint)
    carve(kit.trefoil,x,y,z+.104,w,h,.05,lit?candle:silver,m.glow)
    if(lit)for(const j of [-1,0,1])carve(kit.slit,x+j*w*.571,y+.066*h,z+.078,w*.147,h*(j?.392:.514),.08,candle,m.glow)
  }
  // One deep open gallery across each wing. Supports stand off the road
  // and clear the siege engines, their turning circles and the roof walk.
  for(const s of sides){
    for(const [x,w,h] of [[15.31,2.47,28.16],[32.38,2.63,32.54],[99.18,5.46,52.16]]){
      pier(s*x,-76,w,h,0,x!==32.38,x===32.38)
      stone(s*x,-31,-76,w*2.44,62,w*2.43,slate)
    }
    for(const [a,b,y,h] of [[15.31,32.38,4.8,24.22],[32.38,99.18,12.82,16.2]]){
      const x=s*(a+b)*.5,w=(b-a)*.5
      carve(kit.spandrel,x,y,-72.95,w*.952,h,6.11,flint,m.stone)
      for(const v of [-72.86,-78.95])carve(arch,x,y+.48*h,v,w*.926/3.22,.133*h,1.68,salt)
    }
    stone(s*57.3,31.2,-76,82.58,3.86,7.22,slate)
    for(const y of [29.93,32.09,32.76])stone(s*57.3,y,-76,82.96,.398,7.78,flint,0,m.edge)
    for(let j=0;j<18;j++){
      const x=s*(18.36+4.55*j)
      niche(x,29.83,-72.29,1.14,2.54,j%3===1)
      const h=j%5===0?2.84:1.44
      stone(x,32.87+h*.44,-76,2.748,h,6.19,flint)
      if(j%3===0&&j!==3)needle(x,32.77+h,-73.61,.73,j%5===0?8.42:4.22)
    }
    // The two watch galleries cut across different heights of the distant
    // shafts. Leave the clock and the last seven palace windows above them.
    const centre=s*31.52,top=s<0?41.54:36.88
    stone(centre,(top+32.9)/2,-75.76,13.86,top-32.9,6.98,slate)
    stone(centre,top,-75.76,14.33,.42,7.43,flint,0,m.edge)
    for(let i=-2;i<=2;i++){
      const x=centre+i*2.65
      niche(x,33.45,-72.21,.845,top-34.02,i%2===0)
      stone(x,top+.44,-75.76,1.93,.66,6.86,lead)
    }
    for(const side of sides){
      const x=centre+side*6.85
      carve(kit.clusteredPier,x,29.4,-72.3,.68,top-28.75,.68,flint)
      needle(x,top,-72.3,.96,side===s?7.48:4.86)
    }
  }

  // Gate of Lances. One clear span crosses all three running lanes. The
  // feet stand inside the parapets on either end of the upper landing.
  const gate=-117.53
  carve(arch,0,4.945,gate,3.25,1.83,1.091,salt,m.edge,0,208)
  carve(arch,0,4.944,gate,3.107,1.756,.953,gold,m.bronze,0,162)
  for(const s of sides){
    const x=11.47*s
    stone(x,2.469,gate,.758,4.98,.624,slate,0,m.edge,139)
    carve(kit.clusteredPier,x,.028,gate+.078,.342,5.104,.272,flint,m.edge,0,103)
    for(const y of [.41,2.51,4.14,5.078])stone(x,y,gate,y<2?.759:1.372,.204,.739,bronze,0,m.bronze,109)
    carve(kit.abacus,x,4.398,gate,.944,.73,.701,salt,m.edge,0,121)
    needle(x,5.141,gate,.623,2.78)
    standard(s*9.673,2.868,gate+.548,.672,4.942)
    // The shafts must carry their points even beyond the 19 m cull for thin cylinders.
    for(let j=-1;j<=1;j++){
      const angle=s*j*.192
      const u=s*(10.971+.226*j),h=j?4.053:4.929
      const lance=(g,y,r,b,tint)=>put(g,m.bronze,u+sin(angle)*y,5.127+cos(angle)*y,gate+.65,r,b,r,tint,0,0,-angle,86)
      lance(cube,h*.5,.136,h,gold)
      lance(cube,h-.26,.208,.166,claret)
      lance(cap,h+.479,.191,1.106,salt)
    }
    // One gilded stud per stone, skipping the two covered by the banners.
    for(let j=3;j<8;j++){
      const a=(j+.5)*Math.acos(.74/4.25)/9
      const u=s*3.25*(4.25*cos(a)-.74),y=4.945+4.25*1.83*sin(a)
      for(const face of sides)put(cube,m.bronze,u,y,gate+.451*face,.266,.266,.12,gold,0,0,PI/4,79)
    }
    // Gold pinions on both faces of the keystone.
    for(const face of sides)for(let j=0;j<5;j++){
      const a=-s*(.52+j*.284),v=gate+face*(.494+j*.035),h=2.566-.214*j
      put(s>0?kit.pinion:kit.leftPinion,m.bronze,.38*s,12.078,v,.379,h,.158,j%2?gold:bronze,0,0,a,103)
    }
  }
  for(const s of sides){
    const v=gate+s*.593,r=s<0?PI:0
    carve(kit.escutcheon,0,10.882,v,.938,2.396,.214,0x1f4b4d,m.edge,r,142)
    carve(kit.dialRim,0,12.231,v+s*.121,.913,.913,.172,gold,m.bronze,r,128)
    carve(kit.sun,0,12.231,v+s*.167,.866,.866,.141,gold,m.bronze,r,118)
    carve(disc,0,12.231,v+s*.279,.169,.169,1,candle,m.glow,r,85)
  }

  // Dominant arch above the sunken gate. An entire elevated street
  // traverses the space between its supports at right angles.
  for(const s of sides){
    pier(s*15.43,-136.2,2.74,40.25,-1,true)
    stone(s*15.43,-32,-136.2,6.71,63,6.7,slate)
    pier(s*24.45,-128.3,3.48,53.29,-3,false)
    stone(s*24.45,-32,-128.3,8.26,62,8.26,lead)
    stone(s*22.55,18.28,-137.53,13.3,42.4,18.64,flint)
    for(const y of [1.32,18.96,31.4,38.87])stone(s*22.54,y,-137.4,13.6,.98,19.92,salt,0,m.edge)
    niche(s*18.77,21,-128.09,1.59,9.21)
    scroll(s*14.63,33.14,-132.46,s,6.75,2.73)
    for(const v of [-135.6,-143.2]){
      carve(kit.flyer,s*25.2,32.19,v,12.15,13.54,2.09,flint,m.edge,s===1?PI:0)
      carve(kit.flyerCap,s*25.2,32.19,v,12.15,13.54,2.09,salt,m.edge,s===1?PI:0)
    }
    for(let k=0;k<3;k++){
      const u=s*(11.94+k*.62)
      carve(kit.clusteredPier,u,-10.02,-136.6-k*.93,.58,31.8,.58,salt)
      carve(kit.abacus,u,20.85,-136.6-k*.93,.889,1.1,.891,flint)
    }
  }
  for(let i=0;i<5;i++){
    const w=11.73+i*.692,h=11.02+i*.701,v=-142.1+i*1.49
    carve(arch,0,21.13,v,w/3.22,h/3.87,3.74,i%2===0?flint:salt)
  }
  for(const s of sides)scroll(s*.21,32.32,-135.11,s,6.87,1.68)
  needle(0,36.87,-136.8,1.29,5.24)
  carve(kit.escutcheon,0,33.62,-134.93,1.67,3.59,.72,slate)
  carve(kit.sun,0,35.65,-134.55,1.32,1.45,.731,gold,m.bronze)

  // Green-black enamel follows each individual riser of the central stair.
  for(const {x,z,base,length,count,dz} of layout.steps){
    if(x!==0||dz!==-1||z> -244||z< -304)continue
    const run=length/count
    for(let i=0;i<count;i++){
      const v=z+length-(i+.5)*run,y=base+.16*i+.081
      stone(0,y,v,2.27,.178,run+.033,0x24505b,0,m.plain,156)
      for(const s of sides)stone(s*1.083,y+.005,v,.063,.183,run+.041,bronze,0,m.bronze,116)
      if(i%4===3)stone(0,y+.047,v+run*.56,2.27,.054,.06,gold,0,m.bronze,95)
    }
    stone(0,base+4.49,z-.52,2.248,.021,1.07,0x24505b,0,m.plain,125)
    for(const s of sides)stone(s*1.083,base+4.496,z-.52,.067,.032,1.073,bronze,0,m.bronze,125)
  }

  // The stair grows out of a bank of small pointed chapels. Standing
  // beside a pier reveals all seven successive rises of the plinth.
  for(const s of sides){
    for(let i=0;i<7;i++){
      const y=4.48*(i+1),z=-250.8-7.6*i,w=i===0||i===6?2.34:1.53
      const x=s*(11.61+w*1.28)
      stone(s*21.9,(y-2)*.5,z,20.85,y+2,7.73,flint)
      for(const offset of [-.46,-1.24])stone(s*21.9,y+offset,z,20.8,.47,8.02,salt,0,m.edge)
      if(i%3===0){
        pier(x,z,w,y+(i===6?35.4:8.96),-.81,false)
        standard(x,y+1.34,z+1.27*w+.2,w*.562,i===6?20.13:5.89)
      }else needle(x,y,z,1.11,6.53)
      for(const k of [0,1,2])niche(s*(19.4+4.68*k),y-3.86,z+3.97,1.47,2.93,i%3===k)
      // Keep the seven stair lamps beside the racks and within the parapet.
      const lamp=s*10.92,along=z+(fitted?3.319:0),radius=fitted?.387:.46
      layout.block(lamp,along,radius,radius,1.56)
      carve(drum,lamp,y+.354,along,radius,.727,radius,iron)
      carve(kit.sun,lamp,y+1.162,along,.451,.779,.421,silver,m.glow)
    }
    // The coupled scrolls project over the front buttresses of the nave.
    for(const [x,y,z,k,d] of [[19.8,105,-318,12.28,5.72],[35.3,73,-320,9.76,5.47],[22.9,49,-313,8.36,3.56]]){
      scroll(s*x,y,z,s,k,d)
      scroll(s*(x+1.84),y+k*.566,z-.67,s,k*.714,d-.64)
    }
  }
}
