import * as T from './vendor/three.js'
import {PI,tau,sin,cos,random} from './geometry.js'

// Three separate skylines. The nave is at the north door, the keep behind
// the cloister and the nearer clock tower east of the roof walk.
export function skyline({m,kit,put,box,cube,drum,disc,ring,cap,plane,arch}){
  const pale=0xdbceaf,limestone=0xb1a694,slate=0x57535a,ink=0x30303a
  const gold=0xe3a552,green=0x2f665e,claret=0x823445,sides=[-1,1]
  const warm=new T.Color(2.9,1.23,.31),amber=new T.Color(1.36,.54,.111)
  const roof=new T.ConeGeometry(1,1,4).rotateY(PI/4)
  const octagon=new T.CylinderGeometry(1,1,1,8).rotateY(PI/8)
  const vault=new T.Shape().moveTo(-1,0).lineTo(1,0).lineTo(0,1).closePath()
  const gable=new T.ExtrudeGeometry(vault,{depth:1,bevelEnabled:false})
  const far=215
  const block=(x,y,z,w,h,d,c=limestone,r=0,mat=m.stone)=>box(x,y,z,w,h,d,mat,c,r,far)
  const solid=(g,mat,x,y,z,w,h,d,c,r=0,rz=0)=>put(g,mat,x,y,z,w,h,d,c,r,0,rz,far)
  function finial(x,y,z,s){
    solid(cap,m.bronze,x,y+s,z,.31*s,2*s,.31*s,gold)
    solid(kit.star,m.glow,x,y+1.61*s,z,.13*s,.38*s,.13*s,warm)
  }
  function turret(x,z,h,w,spire,tint=slate){
    const r=w*.57
    solid(octagon,m.stone,x,(h-12)/2,z,r,h+12,r,limestone)
    for(const a of [h-.26,h-2.38])solid(octagon,m.edge,x,a,z,r*1.12,.38,r*1.12,pale)
    solid(cap,m.edge,x,h+spire/2,z,r*1.25,spire,r*1.25,tint,PI/8)
    for(let i=0;i<4;i++){
      const a=i*PI/2
      solid(plane,m.glow,x+sin(a)*r*.93,h-1.37,z+cos(a)*r*.93,.135*w,1.31,1,amber,a)
    }
    finial(x,h+spire,z,.25+w*.081)
  }
  function lancet(x,y,z,w,h,r=0){
    const facet=(g,mat,u,v,b,d,e,c,p)=>solid(g,mat,x+sin(r)*p+cos(r)*u,y+v,z+cos(r)*p-sin(r)*u,b,d,e,c,r)
    facet(cube,m.edge,0,h*.38,w,.76*h,.2,ink,0)
    facet(gable,m.edge,0,h*.76,w/2,h*.24,.2,ink,-.1)
    for(const s of sides){
      facet(cube,m.glow,s*w*.155,h*.402,w*.139,h*.666,.052,amber,.14)
      facet(cube,m.trim,s*w*.5,h*.39,w*.107,h*.78,.31,pale,.12)
    }
    facet(arch,m.edge,0,h*.76,w/6.44,h*.062,.52,pale,.1)
    facet(disc,m.glow,0,h*.803,w*.113,w*.113,1,warm,.178)
  }
  // Clock dial and chapel rosette use different tracery and spoke counts.
  function dial(x,y,z,r,clock,angle=0){
    const face=(g,mat,u,v,w,h,c,b=0,a=0)=>
      solid(g,mat,x+cos(angle)*u+sin(angle)*b,y+v,z-sin(angle)*u+cos(angle)*b,w,h,.16,c,angle,a)
    face(disc,m.edge,0,0,r*1.13,r*1.13,ink)
    face(disc,m.glow,0,0,.85*r,.85*r,clock?new T.Color(.112,.068,.035):amber,.06)
    for(const k of [1.11,1,.86,.31])face(ring,k===1?m.glow:m.bronze,0,0,k*r,k*r,k===1?warm:gold,.21)
    const n=clock?60:16
    for(let i=0;i<n;i++){
      const a=i*tau/n,k=clock?(i%5?.087:.24):.54
      if(!clock){
        face(disc,m.stone,.58*r*sin(a),.58*r*cos(a),.09*r,.242*r,ink,.11,-a)
        face(ring,m.bronze,.58*r*sin(a),.58*r*cos(a),.091*r,.246*r,pale,.18,-a)
      }
      const d=r*(.86-k/2)
      face(cube,i%5&&clock?m.bronze:m.glow,d*sin(a),d*cos(a),r*(i%5&&clock?.012:.029),k*r,i%5&&clock?gold:warm,.2,-a)
    }
    if(clock)for(const [a,k] of [[-1.09,.57],[.41,.79]]){
      face(cube,m.glow,r*k*.45*sin(a),r*k*.45*cos(a),.049*r,k*r,warm,.35,-a)
    }
    face(kit.star,m.glow,0,0,.205*r,.205*r,warm,.44)
  }
  // West / high. A crown of red needles around a tall, narrow core.
  const wx=-46,wz=-146,ex=34,ez=-121
  block(wx,18,wz,14,57,14,slate)
  for(const h of [9,21,35,43,46])block(wx,h,wz,15,.86,15,pale,0,m.edge)
  solid(roof,m.plain,wx,55,wz,10.8,18,10.8,claret)
  finial(wx,64,wz,1.16)
  for(const s of sides){
    for(const d of sides)turret(wx+s*6.6,wz+d*6.6,44+d*1.15,3.62,10.9,claret)
    turret(wx+s*11,wz+1,31,5,9.6,claret)
    for(const y of [11,23,36])for(const a of [0,1]){
      lancet(wx+s*(a===0?1.12:3.15),y,wz+7.02,1.22,6.2)
      lancet(wx+s*7.02,y,wz+3.12*(2*a-1),1.33,6.2,s*PI/2)
    }
  }
  // East / low. The clock is also readable from the parapet below.
  block(ex,12,ez,13.8,46,13.8,slate)
  for(const y of [8,19,23,35])block(ex,y,ez,15.5,.84,15.5,pale,0,m.edge)
  solid(roof,m.plain,ex,40.7,ez,11.7,11.2,11.7,green)
  finial(ex,46.3,ez,1.29)
  for(const s of sides)for(const d of sides)turret(ex+s*6.75,ez+d*6.75,36,2.44,5.85,green)
  for(const a of [0,-PI/2,PI/2]){
    dial(ex+sin(a)*7,29,ez+cos(a)*7,4.88,true,a)
    for(let i=-2;i<=2;i++)lancet(ex+sin(a)*6.93+i*1.86*cos(a),10,ez+cos(a)*6.93-i*1.86*sin(a),1.29,7.8,a)
  }
  // A recessed triple west front. The working doorway is at z = -125.4.
  const z=-131
  block(0,4.1,z-5,16.6,26.4,10)
  solid(gable,m.stone,0,17.3,z-10,8.4,8.2,10,limestone)
  for(const s of sides){
    // Raking cornice follows the gable, set in front of the stone face.
    solid(cube,m.edge,s*4.25,21.4,z+.56,12.06,.49,.93,pale,0,-s*.776)
    for(let j=0;j<5;j++)finial(s*(1.49+1.49*j),24.42-1.46*j,z+.62,.55)
    block(s*13,2.8,z-5,9.8,19.2,10)
    turret(s*8.64,z+.1,19.22,3.44,7.33)
    turret(s*17.63,z-1,13.12,3.14,7.11)
    for(const x of [4.74,6.46])lancet(s*x,1,z+.12,1.17,8.4)
    for(const x of [10.85,13.12,15.4])lancet(s*x,1,z+.12,1.65,9.9)
    for(const x of [3.96,7.08,10.21,16.8]){
      for(let j=0;j<3;j++)block(s*x,1.85+3.5*j,z+1,1.11-j*.16,3.7,3.2-j*.81,pale)
      solid(roof,m.edge,s*x,11.45,z+1,1.27,2,1.27,slate)
    }
    for(let j=0;j<3;j++){
      const x=s*(19.6+4.65*j),y=11.7-j*2.4
      block(x,y*.5-4,z-4,4.7,y+8,7)
      turret(x,z-.26,y,1.33,4.7)
      lancet(x-s*1.48,1,z-.43,1.26,y-1.2)
    }
  }
  finial(0,25.4,z,1.26)
  dial(0,13.28,z+.56,4,false)
  lancet(0,18.23,z+.2,2,5.6)
  for(let i=0;i<3;i++){
    const w=2.38+i*.56
    solid(arch,i===1?m.bronze:m.edge,0,4,z+2.51+i*.6,w/3.22,.99+i*.14,1.05,i===1?gold:pale)
    for(const s of sides)block(s*w,2,z+2.48+i*.6,.56,4,1,pale)
  }
  block(0,2.1,z+1,4.92,4.21,1,ink)
  solid(gable,m.edge,0,4.2,z+.6,2.38,3.52,.94,ink)
  for(const s of sides)for(let i=0;i<6;i++)block(s*(.213+i*.36),2.71-i*.115,z+1.6,.28,5.25-i*.23,.38,0x68402d,0,m.edge)
  block(0,2.58,z+1.93,.09,5.19,.18,warm,0,m.glow)

  // Only the lower arches touch. Two folded stairs cross the broken alignments.
  function span(a,b,y,count){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),r=Math.atan2(-dz,dx)
    function section(t,lift,side,w,h,d,c,mat=m.edge){
      block(a[0]+dx*t+side*sin(r),y+lift,a[1]+dz*t+side*cos(r),w,h,d,c,r,mat)
    }
    section(.5,-.43,0,len+.3,.86,4.56,pale)
    for(const s of sides){
      for(const h of [.15,1.24])section(.5,h,s*2.09,len,.15,.24,h>1?gold:slate)
      for(let j=0;j<count*6;j++)section((j+.5)/(count*6),.67,s*2.09,.153,1.19,.23,slate)
    }
    for(let i=0;i<=count;i++){
      const x=a[0]+dx*i/count,z=a[1]+dz*i/count
      section(i/count,.12,0,1.12,2.67,4.93,slate)
      solid(cap,m.edge,x,y-3.52,z,1.07,6.36,1.54,slate,0,PI)
      solid(cap,m.bronze,x,y-6.42,z,.26,1.66,.26,gold,0,PI)
      for(const s of sides)finial(x+s*2.1*sin(r),y+1.47,z+s*2.1*cos(r),i&&i!==count?.61:1.13)
      if(i===count)continue
      for(const s of sides)solid(arch,m.edge,x+dx/(2*count)+s*1.35*sin(r),y-5.3,z+dz/(2*count)+s*1.35*cos(r),len/count/6.77,1.12,1.62,limestone,r)
    }
  }
  function stair(a,b){
    const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z,len=Math.hypot(dx,dz)
    const r=Math.atan2(-dz,dx),slope=Math.atan2(dy,len),n=Math.ceil(Math.abs(dy)/.21)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n
      block(x+t*dx,y+t*dy-.38,z+t*dz,len/n+.05,.75,3.29,pale,r)
      if(i%2===0)for(const s of sides)block(x+t*dx+s*sin(r)*1.53,y+t*dy+.59,z+t*dz+s*cos(r)*1.53,.13,1.2,.15,slate,r)
    }
    for(const s of sides)solid(cube,m.bronze,x+dx/2+sin(r)*s*1.53,y+dy/2+1.23,z+dz/2+cos(r)*s*1.53,Math.hypot(len,dy),.18,.18,gold,r,slope)
  }
  span([wx+7,wz+3],[-23,-139],44,2)
  span([-15,-151],[14,-151],36,4)
  span([21,-132],[ex-6,ez+2],25,2)
  for(const [a,b,c] of [
    [[-23,44,-139],[-16,40,-141],[-15,36,-151]],
    [[14,36,-151],[24,30.5,-140],[21,25,-132]]
  ]){
    stair(a,b);stair(b,c)
    block(b[0],b[1]-.45,b[2],4.77,.9,4.77,pale)
    for(const s of sides)finial(b[0]+s*2,b[1],b[2],1.28)
  }
  // Octagonal hanging garden, visible from below through the two gaps.
  solid(octagon,m.edge,0,35.4,-151,8.56,1.34,8.56,pale)
  solid(cap,m.stone,0,33.52,-151,7.87,3.1,7.87,slate,0,PI)
  solid(cap,m.bronze,0,30.97,-151,1,3.12,1,gold,0,PI)
  for(let j=0;j<14;j++){
    const a=j*tau/14,x=6.89*cos(a),z=-151+6.89*sin(a),h=3+(j*5%7)*.67
    if(Math.abs(sin(a))<.3)continue
    solid(octagon,m.stone,x,36.6,z,.86,1.23,.86,slate)
    for(let k=0;k<3;k++)solid(cap,m.edge,x,37+h*(.34+k*.161),z,.98-k*.19,h*.67,.98-k*.19,0x26554b)
    finial(7.8*cos(a),36, -151+7.8*sin(a),.54)
  }
  // Looking back, the gatehouse identifies the same south wall as the Moonlit Arcade.
  // The lift cage and its five working bridges occupy z <= 28.
  block(0,2,35,194,24,8,slate)
  for(const h of [3,12.6,14])block(0,h,35,194,.48,9.1,pale,0,m.edge)
  for(let i=-11;i<=11;i++){
    const x=8.2*i,h=14+(i%3===0?4:0)
    if(i===0){
      block(0,12.5,35,13,16,9,limestone)
      solid(roof,m.plain,0,25.2,35,10.2,9.4,9.3,claret)
      solid(disc,m.glow,0,15.4,30.4,2.73,2.73,1,warm,PI)
      solid(disc,m.plain,-.72,15.9,30.34,2.46,2.46,1,ink,PI)
      finial(0,29.8,35,1.1)
      continue
    }
    block(x,5.88,30.65,1.67,16.52,2.51,limestone)
    for(const s of sides){
      lancet(x+2.68*s,5.6,30.94,1.52,5.37,PI)
      block(x+2.48*s,14.9,31,2.19,1.63,1.44,pale)
    }
    if(i%3===0||Math.abs(i)===1)turret(x,30,h+3,5.58,10.38,Math.abs(i)===1?claret:slate)
  }
  for(const s of sides){
    const x=s*9.28
    turret(x,24.83,11.5,3.83,6.72,slate)
    block(x,4.15,26.66,4.56,11.1,3.26,limestone)
    for(const i of [-1,0,1])lancet(x+i,2.07,24.93,.78,4.26,PI)
  }
  const rand=random(8305)
  for(const s of sides){
    for(let j=0;j<11;j++){
      const z=-53-j*9.51,x=s*(97+rand()*13)
      turret(x,z,6+rand()*22,3+rand()*5,6+rand()*9,j%2?green:slate)
    }
    for(let j=0;j<14;j++){
      const x=s*(11+j*6.3)
      turret(x,-157+rand()*7,6+rand()*14,1.81+rand()*4,3+rand()*7)
    }
  }
}
