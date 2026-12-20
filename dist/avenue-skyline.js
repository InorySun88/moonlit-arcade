import * as T from './vendor/three.js'
import {towerSite} from './avenue-plan.js'
import {PI,tau,sin,cos,random} from './geometry.js'

// The whole approach, including the two tower gates, shares one world scale.
export function skyline({layout,m,kit,put,box,cube,drum,disc,ring,cap,plane,arch,underground,approach=false},fromWall=false){
  const pale=0xdbceaf,limestone=0xb1a694,slate=0x57535a,ink=0x30303a
  const gold=0xe3a552,green=0x2f665e,claret=0x823445,sides=[-1,1]
  const warm=new T.Color(2.37,1.28,.5),amber=new T.Color(.767,.439,.237)
  const roof=new T.ConeGeometry(1,1,4).rotateY(PI/4)
  const octagon=new T.CylinderGeometry(1,1,1,8).rotateY(PI/8)
  const vault=new T.Shape().moveTo(-1,0).lineTo(1,0).lineTo(0,1).closePath()
  const gable=new T.ExtrudeGeometry(vault,{depth:1,bevelEnabled:false})
  const far=1960
  const block=(x,y,z,w,h,d,c=limestone,r=0,mat=m.stone)=>box(x,y,z,w,h,d,mat,c,r,far)
  const solid=(g,mat,x,y,z,w,h,d,c,r=0,rz=0)=>put(g,mat,x,y,z,w,h,d,c,r,0,rz,far)
  function finial(x,y,z,s){
    solid(cap,m.bronze,x,y+s,z,.31*s,2*s,.31*s,gold)
    solid(kit.star,m.glow,x,y+1.61*s,z,.13*s,.38*s,.13*s,warm)
  }
  function turret(x,z,h,w,spire,tint=slate,base=-25){
    const r=w*.57
    solid(octagon,m.stone,x,(h+base)/2,z,r,h-base,r,limestone)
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
  function dial(x,y,z,r,angle){
    const face=(g,mat,u,v,w,h,c,b=0,a=0)=>
      solid(g,mat,x+cos(angle)*u+sin(angle)*b,y+v,z-sin(angle)*u+cos(angle)*b,w,h,.16,c,angle,a)
    face(disc,m.edge,0,0,r*1.13,r*1.13,ink)
    face(disc,m.glow,0,0,.86*r,.86*r,new T.Color(.052,.036,.024),.61)
    for(const k of [1.11,1,.86,.31])face(ring,k===1?m.glow:m.bronze,0,0,k*r,k*r,k===1?warm:gold,1.03)
    for(let i=0;i<60;i++){
      const a=i*tau/60,k=i%5?.087:.24,d=r*(.86-k/2)
      face(cube,i%5?m.bronze:m.glow,d*sin(a),d*cos(a),r*(i%5?.012:.029),k*r,i%5?gold:warm,1.56,-a)
    }
    for(const [a,k] of [[-1.09,.57],[.41,.79]])face(cube,m.glow,r*k*.45*sin(a),r*k*.45*cos(a),.049*r,k*r,warm,2.1,-a)
    face(kit.star,m.glow,0,0,.205*r,.205*r,warm,2.87)
  }
  const keep=towerSite(layout,true),clockTower=towerSite(layout,false)
  const {x:wx,z:wz}=keep,{x:ex,z:ez}=clockTower
  const blue=0x4a515d,ash=0x878588
  // The towers begin on top of the two great halls. The street portals,
  // transepts, choirs and stepped galleries live in avenue-foundations.
  function bastion(x,z,west){
    const tint=west?claret:green
    const tiers=west?[[138,224,28],[224,304,26],[304,387,25],[387,484,22],[484,568,21]]:
      [[122,198,24],[198,276,22],[276,356,21],[356,421,18],[421,482,20],[482,500,14]]
    for(const [bottom,top,r] of tiers){
      const clock=!west&&bottom===421,h=top-bottom,mid=(top+bottom)/2
      block(x,mid,z,2*r,h,2*r,blue)
      for(const [y,d] of [[bottom+.91,.81],[top-4.6,1.31],[top-2.5,1.8],[top-.42,2.31]])
        block(x,y,z,2*(r+d),y===top-2.5?2:.99,2*(r+d),y===top-4.6?ash:pale,0,m.edge)
      for(let i=0;i<4;i++){
        const a=i*PI/2,dx=cos(a),dz=-sin(a)
        const ledge=(u,y,v,w,height,d,color,mat=m.stone)=>
          block(x+dx*u-dz*(r+v),y,z+dz*u+dx*(r+v),w,height,d,color,a,mat)
        for(const s of sides){
          ledge(s*(r-1),mid,1.6,3.65,h+8.71,5.4,ash)
          ledge(s*(r-1),mid,4.25,1.12,h+6.7,1.13,pale,m.edge)
          if(!clock)for(const f of [.23,.69]){
            ledge(s*f*r,mid,.9,1.6,h-3.1,2.1,limestone,m.edge)
            ledge(s*f*r,mid,2,.58,h-1,1,pale,m.edge)
          }
        }
        if(clock){
          dial(x-dz*(r+.46),clockTower.focus,z+dx*(r+.46),15.76,a)
          for(const s of sides){
            ledge(15*s,427,1.28,3.87,2.18,2.6,pale,m.edge)
            ledge(15*s,476,1.28,3.87,2.18,2.6,pale,m.edge)
          }
        }else{
          const n=h>60?2:1,height=(h-10)/n
          for(let j=0;j<n;j++){
            for(const k of [-1,0,1]){
              const u=k*r*.46
              lancet(x-dz*(r+.19)+dx*u,bottom+3+j*height,z+dx*(r+.19)+dz*u,r*.288,height*.87,a)
              ledge(u,bottom+2+j*height,1,.38*r,.9,2.5,limestone,m.edge)
            }
          }
        }
        for(let j=-3;j<=3;j++)ledge(j*r*.26,top+.84,1.3,r*.15,2.1,1.39,ash)
      }
      for(const s of sides)for(const d of sides){
        const u=x+s*(r+.83),v=z+d*(r+.83)
        turret(u,v,top+7,8.7,west?36:23,tint,bottom-.7)
        for(let k=0;k<3;k++)solid(octagon,m.edge,u,top-9-k*13,v,5.25,.92,5.25,pale)
      }
    }
    if(west)royalChamber()
    const summit=west?keep.summit:clockTower.summit
    const tiersRoof=west?[[806,850,47,18.6],[850,876,18.6,18.2],[876,summit-20,22,1.4]]:
      [[500,520,18,7],[520,528,7,7],[528,552,9,.27]]
    for(const [a,b,w,t] of tiersRoof){
      const drum=new T.CylinderGeometry(t,w,b-a,8).rotateY(PI/8)
      solid(drum,t===w||t/w>.75?m.edge:m.plain,x,(a+b)/2,z,1,1,1,t/w>.75?slate:tint)
      solid(octagon,m.bronze,x,a,z,w+.76,1.3,w+.76,gold)
      for(let j=0;j<8;j++){
        const angle=PI/8+j*PI/4,u=(w+t)/2
        solid(cube,m.bronze,x+cos(angle)*u,(a+b)/2,z+sin(angle)*u,Math.hypot(w-t,b-a),.54,.6,gold,-angle,Math.atan2(b-a,t-w))
      }
    }
    for(const s of sides)for(const d of sides){
      const k=west?20:10
      turret(x+s*k,z+d*k,west?858:509,west?9.2:5.02,west?59:21,tint,west?801:497)
    }
    const tip=west?10:2.5
    finial(x,summit-2*tip,z,tip)
  }
  // A palace in its own right. The arriving stair, the supports beneath
  // the galleries and the seven lights all read in silhouette from below.
  function royalChamber(){
    const blood=new T.Color(3.82,.126,.082),ruby=new T.Color(2.3,.116,.09)
    const heart=keep.focus,quartz=0xf0d1a1
    block(wx,620,wz,44,108,44,blue)
    for(const [h,w,d] of [[573,25,3],[610,26,4],[662,33,6],[670,40,7],[677,39,2.6],[800,38,6],[805,40,2.4]])
      block(wx,h,wz,w*2,d,w*2,h===677?gold:ash,0,h===677?m.bronze:m.edge)
    block(wx,736,wz,72,129,72,blue)
    for(let i=0;i<4;i++){
      const a=i*PI/2,dx=cos(a),dz=-sin(a)
      const face=(g,mat,u,y,v,w,h,d,c)=>solid(g,mat,wx+dx*u-dz*v,y,wz+dz*u+dx*v,w,h,d,c,a)
      for(const s of sides){
        for(const u of [5,17]){
          const x=wx+dx*u*s-dz*21,z=wz+dz*u*s+dx*21
          solid(kit.flyer,m.stone,x-dx*1.94,553,z-dz*1.94,18,120,3.88,ash,a-PI/2)
          solid(kit.flyerCap,m.edge,x-dx*2.06,553,z-dz*2.06,18,120,4.12,limestone,a-PI/2)
        }
        face(kit.clusteredPier,m.edge,s*18,563,22,3.8,111,3.8,limestone)
        face(kit.ogive,m.glow,s*8.5,582,22.42,3.5,62,1,amber)
        face(kit.tracery,m.edge,s*8.5,582,23.05,3.5,62,1.4,ash)
      }
      // The western landing meets the doorway off-centre. The other
      // fronts repeat its proportions as three smaller gallery arches.
      if(i===3){
        face(cube,m.edge,7,680,40.5,13,2,11,limestone)
        face(kit.ogive,m.plain,7,681,36.37,4.22,14.8,1,0x1e1226)
        face(kit.archivolt,m.edge,7,681,38.83,4.62,15.5,3.1,limestone)
        face(kit.giltRib,m.bronze,7,681,38.96,4.3,15,1.71,gold)
        face(kit.crownMark,m.bronze,7,689,36.51,2,3,.32,gold)
        face(cube,m.glow,7,685,36.59,.26,8,.2,warm)
        for(const s of sides)face(kit.clusteredPier,m.edge,7+s*5,681,40,.87,13,.87,quartz)
      }else for(const u of [-6,0,6]){
        face(kit.ogive,m.plain,u,680,36.45,2.53,13,.81,ink)
        face(kit.archivolt,m.edge,u,680,37.56,2.61,13.4,2,limestone)
        face(kit.ogive,m.glow,u,682,36.67,1.18,8.73,.43,amber)
      }
      // Front gable, deeply recessed crimson windows and a pierced crown.
      face(gable,m.stone,0,797,22,29,58,15,blue)
      face(kit.lancetHood,m.edge,0,795,38.29,29.9,54,3.3,limestone)
      face(kit.crownMark,m.bronze,0,807,38.68,11,22,1.7,gold)
      for(let j=-3;j<=3;j++){
        const k=Math.abs(j),u=j?Math.sign(j)*(8+7.51*k):0,w=j?3.21:10.4
        const y=heart-(j?52:46.5),h=j?102-10.5*k:93
        face(kit.ogive,m.ruby,u,y,36.65,w,h,1.3,j?ruby:blood)
        face(kit.archivolt,m.edge,u,y,38.16,w,h,2.7,quartz)
        face(kit.giltRib,m.bronze,u,y,38.53,w,h,1.4,gold)
        if(!j){
          face(kit.regalLight,m.bronze,u,y,37.85,w,h,1.2,0x875131)
          face(cube,m.edge,0,y-.27,37.86,22.87,2.06,4.2,limestone)
        }else{
          face(kit.tracery,m.edge,u,y,37.56,w,h,1.28,ink)
          face(kit.trefoil,m.glow,u,y,36.91,w,h,.72,warm)
          face(kit.lancetHood,m.edge,u,y+h*.82,38.25,4.59,22,3,limestone)
          face(kit.pinnacle,m.bronze,u,y+h*.82+23,37.34,1.42,18,1.42,gold)
        }
      }
      for(const s of sides){
        face(kit.clusteredPier,m.edge,s*11.64,672,37.73,1.93,127,2.37,limestone)
        face(kit.pinnacle,m.edge,s*11.64,797,37.73,2.48,29,2.48,ash)
        face(kit.pennon,m.edge,s*23,648,39,4.3,39,4.3,claret)
        face(kit.sun,m.bronze,s*23,676,39.87,3.22,7.54,2.6,quartz)
      }
      face(kit.pinnacle,m.bronze,0,854,36.73,2.27,27,2.27,gold)
      for(let j=-2;j<=2;j++)face(kit.ogive,m.glow,j*5,855,18.59,1.75,16.2,2.53,amber)
    }
    for(const s of sides)for(const d of sides){
      const x=wx+s*36,z=wz+d*36
      solid(kit.clusteredPier,m.stone,x,660,z,8.83,163,8.83,ash)
      turret(x,z,824,13.5,s*d<0?81:64,claret,657)
      for(const y of [670,687,782,807])solid(octagon,m.edge,x,y,z,9.63,3.6,9.63,pale)
      solid(cap,m.edge,x,637,z,9.62,44,9.62,slate,0,PI)
    }
    // Two unequal wings balance the mass. Their open flying arches spring
    // from the existing shaft, leaving the inclined stair silhouetted.
    for(const s of sides){
      const left=s<0,reach=left?139:76,x=wx+s*reach,z=wz+(left?7:-7)
      const spring=left?420:504,base=left?547:633,eave=left?651:783
      for(const d of sides){
        const r=left?PI:0
        for(const y of [spring,spring+47]){
          const p=z+d*7+s*4
          solid(kit.flyer,m.stone,wx+s*19,y,p,reach-19,base+48-y,8,ash,r)
          solid(kit.flyerCap,m.edge,wx+s*19,y,p+s*.24,reach-19,base+48-y,8.48,limestone,r)
        }
      }
      turret(x,z,eave,25.6,left?91:76,claret,base)
      solid(cap,m.edge,x,base-37,z,13.6,76,13.6,slate,0,PI)
      for(const y of [base+13,eave-53,eave-29,eave-11])solid(octagon,m.edge,x,y,z,16.1,3.2,16.1,limestone)
      for(let j=0;j<8;j++){
        const a=(j+.5)*PI/4,u=x+13.52*sin(a),v=z+13.52*cos(a)
        solid(kit.clusteredPier,m.edge,u,base,v,1.47,eave-base+2,1.47,ash,a)
        solid(kit.pinnacle,m.edge,u,eave,v,1.82,24,1.82,limestone,a)
        if(!j||j===7)continue
        const r=PI*j/4
        if(left&&j===2){
          solid(kit.ogive,m.plain,x+13.69,611,z,4.6,17,1.61,ink,r)
          solid(kit.archivolt,m.edge,x+15.2,611,z,4.7,17,2.44,limestone,r)
        }else lancet(x+sin(r)*13.63,eave-48,z+cos(r)*13.63,6.19,37,r)
      }
      for(const d of sides){
        turret(x+d*12,z-8,eave-22,9.4,58,slate,base+8)
        solid(kit.ogive,m.ruby,x+d*3.2,eave-51,z+13.75,2.49,42,1.76,ruby)
        solid(kit.archivolt,m.edge,x+d*3.2,eave-51,z+14.25,2.49,42,1.6,limestone)
      }
      if(left){
        stair([x+10,612,z],[wx-35,681,z])
        const run=reach-45
        solid(cube,m.edge,x+10+run/2,642,z,Math.hypot(69,run),6.8,10.14,ash,0,Math.atan2(69,run))
        for(let j=0;j<6;j++)for(const d of sides){
          const t=(j+.5)/6,u=x+10+run*t,v=z+4.23*d,h=612+69*t
          solid(kit.pinnacle,m.edge,u,h,v,1.32,8,1.32,limestone)
          solid(cap,m.edge,u,h-9,v,1.43,10,1.43,slate,0,PI)
        }
      }else{
        for(const y of [711,766]){
          block(wx+52,y,z,38,6,9.8,limestone)
          solid(kit.spandrel,m.stone,wx+52,y-35,z+3.48,15.41,32.15,6.96,ash)
        }
      }
    }
  }
  if(approach)towerProfiles({put,cube,cap,disc,m,kit},keep,clockTower)
  else{
    bastion(wx,wz,true)
    bastion(ex,ez,false)
  }

  // The chapel is a full precinct. The crossing rises behind the west
  // front, so the roofline hides both tower shafts from the entry.
  const z=-326,landing=31.36
  function chapel(g,mat,x,y,v,w,h,d,c,r=0){
    put(g,mat,x,y,v,w,h,d,c,r,0,0,760)
  }
  function window(x,y,v,w,h,r=0){
    const layer=(g,mat,d,u,c)=>chapel(g,mat,x+sin(r)*d,y,v+cos(r)*d,w,h,u,c,r)
    layer(kit.ogive,m.plain,.07,.48,ink)
    layer(kit.ogive,m.glass,.29,.17,pale)
    layer(kit.trefoil,m.glow,.39,.08,amber)
    layer(kit.tracery,m.edge,.74,.52,limestone)
    layer(kit.archivolt,m.edge,.88,.95,pale)
    layer(kit.giltRib,m.bronze,1.03,.39,gold)
  }
  function buttress(x,v,y,h,r){
    const n=Math.ceil(h/22.4)
    for(let i=0;i<n;i++){
      const w=r*(1.17-i/n*.53),a=y+i*h/n,b=h/n
      block(x,a+b/2,v,w,b+.06,w*1.52,ash)
      for(const t of [a+.56,a+b-1.1])block(x,t,v,w+.69,1.06,w*1.55+.5,limestone)
      for(const d of sides)chapel(kit.clusteredPier,m.edge,x+d*w*.36,a,v+w*.74,w*.113,b,w*.113,pale)
    }
    chapel(kit.pinnacle,m.edge,x,y+h,v,r*.64,4.61*r,r*.64,slate,PI/8)
    finial(x,y+h+4.26*r,v,.91)
  }
  // Depth between the front portal and the crossing is 114 m.
  // Keep the core continuous behind the façade down to the crypt ceiling.
  block(0,-12,z-62,144,21.5,81.5,blue)
  block(0,landing*.5-1,z-44.7,104,landing+1.93,110.58,ash)
  block(0,82.5,z-55,43.3,111,110,blue)
  solid(gable,m.stone,0,138,z-110,21.64,36.72,110,ash)
  for(const s of sides){
    // Transept and low outer cloister. Set the eastern edge back from the wells.
    block(s*36,50.51,z-58,28.74,42,111,ash)
    block(s*38,75.73,z-76,39,46.54,32,blue)
    solid(roof,m.edge,s*38,112.32,z-76,30,29,24,slate)
    for(const h of [2.16,15.7,27.03,30.94]){
      block(s*31.4,h,z+10.61,41.6,1.03,1.35,limestone,0,m.edge)
      for(let j=0;j<5;j++)block(s*(14+j*8.38),14.9,z+10.12,2.31,30,3.28,ash)
    }
    // A wide, stepped shoulder on each side of the nave.
    for(let j=0;j<4;j++){
      const u=s*(25.74+j*8.42),v=z-1.4-j*2.2,top=136-j*11.8
      block(u,(top+26)/2,v-16,8.47,top-26,32,j%2?ash:blue)
      solid(roof,m.edge,u,top+6.74,v-16,6.38,14.7,23.1,slate)
      window(u,37.45,v,2.98,34.73)
      window(u,78.62,v,2.52,top-82.1)
      for(const h of [34.77,75.6,top-.6])block(u,h,v,8.75,1.43,2.78,pale,0,m.edge)
      buttress(u+s*4.17,v+.66,30.27,top-26.37,j===3?3.4:2.39)
    }
    for(let j=0;j<8;j++){
      const v=z-19.95-12.34*j
      const h=j===4||j===5?105:76+(j%3)*4
      turret(s*50.3,v,h,4.88,16+j%3*5,slate,-3)
      for(const k of [0,1])solid(cube,m.edge,s*(36.6+k*4.23),82.34+k*8.68,v,
        k?26.68:34.53,1.88,2.93,limestone,0,-s*.63)
      if(j<7){
        window(s*50.48,36,v-6.21,3.44,28,s*PI/2)
        window(s*21.77,80.12,v-6.21,3.62,47,s*PI/2)
      }
    }
    // Two flights rise from the aisle abutment to the octagonal lantern.
    const pier=s*64.2,foot=z-48
    const dx=s*21-pier,dz=-23,r=Math.atan2(-dz,dx)
    buttress(pier,foot,-3,142,7.25)
    for(const [level,rise] of [[93,62],[119,77]]){
      for(const [g,mat,t,c] of [[kit.flyer,m.stone,3.62,ash],[kit.flyerCap,m.edge,4.17,pale]])
        chapel(g,mat,pier+sin(r)*t*.5,level,foot+cos(r)*t*.5,Math.hypot(dx,dz),rise,t,c,r)
    }
    // Deep, buttressed shoulders sit between the crossing and the nave.
    // They screen the last ordinary windows of the two distant towers.
    const massX=s*36.4,v=z-23
    for(const [bottom,h,r] of [[89,34,14],[123,26,11.31],[149,8,9.71]]){
      solid(octagon,m.stone,massX,bottom+h/2,v,r,h,r,blue)
      for(const k of [bottom+.45,bottom+h-1.15,bottom+h])solid(octagon,m.edge,massX,k,v,r+.81,.97,r+.81,limestone)
      for(let j=0;j<8;j++){
        const a=tau*j/8
        lancet(massX+.934*r*sin(a),bottom+1.52,v+.934*r*cos(a),r*.46,h-3.4,a)
      }
    }
    solid(cap,m.edge,massX,167.4,v,10.98,21.67,10.98,slate,PI/8)
    for(let j=0;j<8;j++){
      const a=(j+.5)*tau/8
      turret(massX+12.6*sin(a),v+12.6*cos(a),142.56+(j%2)*9,2.76,23.4,blue,74)
    }
    // Paired pinnacles frame the rose. Outer needles break up the silhouette.
    turret(s*21.16,z+.44,141.21,8.57,39.44,slate,29)
    for(const d of sides)turret(s*21.16+d*3.23,z+3.51,134.83,2.41,24.44,blue,29)
    turret(s*42.92,z-29,134.4,7.11,36.29,blue,29)
    for(const k of [0,1,2]){
      const u=s*(8.33+k*4.63)
      window(u,35.2,z+.31,1.77,35.5)
      buttress(u+s*2.3,z+2.28,31.23,39,2.02)
    }
    solid(cube,m.edge,s*10.94,156.73,z-54,43.39,1.83,113.21,slate,0,-s*1.039)
    for(let j=0;j<6;j++){
      const u=s*(3.21+3.14*j),y=175.78-Math.abs(u)*1.688
      chapel(kit.pinnacle,m.edge,u,y,z+1.12,.78,7.42,.89,pale)
      finial(u,y+6.74,z+1,.74)
    }
  }
  for(const y of [32.4,74.66,126.12,137.94])block(0,y,z+.45,42.4,.98,1.48,pale,0,m.edge)
  for(let j=-5;j<=5;j++)window(3.02*j,127.42,z+.16,1.16,39.7-5.16*Math.abs(j))
  for(const j of [-2,-1,0,1,2])window(j*3.3,57.2,z+.28,1.27,16.13)
  // The lantern is seen from the city long before the portal is visible.
  for(const [y,h,r] of [[88,64,34],[152,54,30],[206,18,24]]){
    const v=z-81
    solid(octagon,m.stone,0,y+h/2,v,r,h,r,blue)
    for(const k of [y+1,y+h-1])solid(octagon,m.edge,0,k,v,r+1.47,1.7,r+1.47,pale)
    for(let j=0;j<8;j++){
      const a=tau*j/8
      window(.921*r*sin(a),y+2.12,v+.921*r*cos(a),r*.307,h*.852,a)
      turret(r*sin(a+PI/8),v+r*cos(a+PI/8),y+h+3.1,4.02,19.91,slate,y)
    }
  }
  solid(cap,m.edge,0,240,z-81,24.47,36.44,24.47,blue,PI/8)
  for(let i=0;i<8;i++){
    const a=tau*(i+.5)/8
    // Ridge seams converge on the central pinnacle.
    put(cube,m.edge,12.5*sin(a),240,z-81+12.5*cos(a),.85,44.7,.96,limestone,a,-.588,0,812)
  }
  chapel(kit.pinnacle,m.edge,0,251,z-81,3.11,18.64,3.11,blue)
  finial(0,268,z-81,2.7)
  chapel(kit.pinnacle,m.edge,0,173.41,z,1.96,14.53,1.96,slate)
  finial(0,187,z,1.46)
  // Stained glass rosette. Separate the two wheels of petal lights from
  // their stone tracery to retain depth even when viewed from the steps.
  function rose(g,mat,a,r,d,w,h,b,color){
    const k=1.177
    solid(g,mat,r*k*sin(a),100.27+r*k*cos(a),z+d,w*k,h*k,b,color,0,-a)
  }
  rose(disc,m.edge,0,0,1.16,16.64,16.64,1,ink)
  for(const [r,d,c] of [[16,1.39,pale],[14.83,1.54,gold],[13.79,1.71,pale],[6.79,2.21,gold],[2.8,2.41,gold]])
    rose(kit.dialRim,c===gold?m.bronze:m.edge,0,0,d,r,r,6.8,c)
  for(let i=0;i<16;i++){
    const a=i*tau/16
    rose(kit.ogive,i%2?m.ruby:m.glass,a,5.71,1.61,1.79,7.88,.21,pale)
    rose(kit.tracery,m.edge,a,5.71,1.96,1.79,7.88,.37,ash)
    rose(kit.giltRib,m.bronze,a,5.71,2.26,1.79,7.88,.37,gold)
    rose(kit.trefoil,m.glow,a,5.71,1.79,1.79,7.88,.13,warm)
    rose(cube,m.edge,a+PI/16,10.51,1.77,.33,7.16,.61,limestone)
    rose(disc,m.glow,a+PI/16,12.81,2.16,.41,.41,1,amber)
    if(i%2===0){
      rose(kit.ogive,m.ruby,a,1.36,2.21,1.36,5.36,.25,pale)
      rose(kit.archivolt,m.edge,a,1.36,2.41,1.36,5.36,.29,pale)
      rose(disc,m.glow,a,4.1,2.61,.41,1.65,1,warm)
    }
  }
  rose(kit.sun,m.glow,0,0,3.06,2.54,2.54,1,warm)
  rose(disc,m.edge,0,0,3.53,1.32,1.32,1,ink)
  rose(kit.star,m.bronze,0,0,3.83,.83,.83,.38,gold)
  for(let j=0;j<32;j++){
    const a=tau*j/32
    solid(kit.pinnacle,m.edge,18.62*sin(a),100.27+18.62*cos(a),z+1.32,1.16,3.39,1.24,limestone,0,-a)
  }
  for(const s of sides)for(let j=0;j<4;j++){
    const w=6.37+j*1.84
    block(s*w,40.34,z+2.16,1.1,16.94,3.7,ash)
    if(s===1)solid(arch,m.edge,0,48.63,z+2.02,w/3.22,2.21+.24*j,2.66,limestone)
  }
  // Keep the doors, latch and gilded reveals at human scale.
  {
    const blockAtDoor=(x,y,v,w,h,d,c=limestone,r=0,mat=m.stone)=>block(x,y+landing,v,w,h,d,c,r,mat)
    const fit=(g,mat,x,y,v,w,h,d,c)=>solid(g,mat,x,y+landing,v,w,h,d,c)
    for(let i=0;i<5;i++){
      const w=3.24+.68*i
      fit(arch,i===2?m.bronze:m.edge,0,7.91,z+2.03+i*.73,w/3.22,1.38+i*.194,1.28,i===2?gold:pale)
      for(const s of sides){
        blockAtDoor(s*w,4,z+2+i*.73,.73,8,1,limestone)
        for(const y of [.8,7.64])blockAtDoor(s*w,y,z+2+i*.73,.92,.84,1.45,pale)
      }
    }
    blockAtDoor(0,4,z+.61,6.5,8.07,1,ink)
    fit(gable,m.edge,0,8,z+.29,3.24,5.52,.94,ink)
    for(const s of sides)for(let i=0;i<8;i++){
      const h=12.83-i*.63
      blockAtDoor(s*(.228+i*.39),h/2,z+1.4,.36,h,.48,0x633a31,0,m.edge)
      for(const y of [1,3.75,6.68])blockAtDoor(s*(.228+i*.39),y,z+1.69,.4,.17,.19,gold,0,m.bronze)
    }
    blockAtDoor(0,5.86,z+1.93,.083,11.72,.112,warm,0,m.glow)
    // The large rose recurs as an eclipse in two hammered bronze leaves.
    // Fine relief is confined to the last flight, at hand and eye height.
    const mount=(g,mat,x,y,v,w,h,d,c,rz=0,r=0)=>
      put(g,mat,x,landing+y,z+v,w,h,d,c,r,0,rz,118)
    for(const s of sides){
      for(const u of [.157,2.89]){
        mount(cube,m.bronze,s*u,4.1,1.79,.114,8.1,.142,0x9d6336)
        for(let j=0;j<11;j++)mount(disc,m.bronze,s*u,.34+j*.728,1.872,.033,.033,.052,gold)
      }
      for(const u of [.877,2.186])for(const y of [1.18,3.98,6.92]){
        const length=y>6?1.65:2.31
        mount(kit.ogive,m.plain,s*u,y,1.78,.522,length,.126,0x492535)
        mount(kit.archivolt,m.bronze,s*u,y,1.862,.552,length,.184,0xad6f35)
        mount(kit.giltRib,m.bronze,s*u,y,1.905,.485,length*.97,.096,gold)
        mount(kit.sun,m.bronze,s*u,y+length*.56,1.945,.34,length*.328,.685,gold)
      }
      for(const y of [.88,3.79,6.77]){
        mount(cube,m.bronze,s*1.582,y,1.878,2.96,.139,.146,0xba7738)
        for(let i=0;i<5;i++)mount(disc,m.bronze,s*(.49+i*.56),y,1.967,.058,.058,1,pale)
        for(const d of sides){
          mount(kit.volute,m.bronze,s*2.91,y,1.973,.987,.911,.153,gold,d===s?PI:0,d===1?PI:0)
        }
        mount(drum,m.bronze,s*3.04,y,1.741,.159,.72,.159,gold)
      }
      mount(kit.escutcheon,m.bronze,s*.749,1.17,1.994,.38,.84,.156,0xa96829)
      mount(kit.star,m.bronze,s*.749,1.739,2.06,.283,.285,.389,gold)
      mount(ring,m.bronze,s*.749,1.468,2.119,.277,.277,2.17,pale)
      mount(disc,m.bronze,s*.749,1.72,2.183,.086,.086,1,gold)
    }
    mount(disc,m.plain,0,5.46,2.116,1.76,1.76,1,0x292236)
    for(const r of [1.56,1.75])mount(ring,m.bronze,0,5.46,2.19,r,r,1.87,gold)
    for(let j=0;j<16;j++){
      const a=tau*j/16
      mount(kit.sun,m.bronze,1.198*sin(a),5.46+1.198*cos(a),2.242,.16,j%2?.29:.458,.46,j%2?limestone:gold,-a)
      mount(disc,m.glow,1.654*sin(a),5.46+1.654*cos(a),2.24,.035,.035,1,amber)
    }
    mount(disc,m.glow,0,5.46,2.232,.854,.854,1,warm)
    mount(disc,m.plain,.115,5.574,2.279,.792,.792,1,0x251d31)
    mount(kit.sun,m.bronze,.152,5.624,2.294,.361,.473,.61,pale)
    window(0,landing+8.983,z+1.412,1.656,3.336)
  }

  if(approach)return
  // Only the lower arches touch. Two folded stairs cross the broken alignments.
  function span(a,b,y,count){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),r=Math.atan2(-dz,dx)
    function section(t,lift,side,w,h,d,c,mat=m.edge){
      block(a[0]+dx*t+side*sin(r),y+lift,a[1]+dz*t+side*cos(r),w,h,d,c,r,mat)
    }
    section(.5,-1.1,0,len+.3,2.21,7.86,pale)
    for(const s of sides){
      for(const h of [.15,1.24])section(.5,h,s*2.09,len,.15,.24,h>1?gold:slate)
      for(let j=0;j<count*6;j++)section((j+.5)/(count*6),.67,s*2.09,.153,1.19,.23,slate)
    }
    for(let i=0;i<=count;i++){
      const x=a[0]+dx*i/count,z=a[1]+dz*i/count
      section(i/count,.12,0,2.38,5.21,8.32,slate)
      solid(cap,m.edge,x,y-9.82,z,3.14,17.36,3.32,slate,0,PI)
      solid(cap,m.bronze,x,y-18.42,z,.64,3.62,.64,gold,0,PI)
      for(const s of sides)finial(x+s*2.1*sin(r),y+1.47,z+s*2.1*cos(r),i&&i!==count?.61:1.13)
      if(i===count)continue
      for(const s of sides)solid(arch,m.edge,x+dx/(2*count)+s*1.35*sin(r),y-10.68,z+dz/(2*count)+s*1.35*cos(r),len/count/6.77,2.43,3.52,limestone,r)
    }
  }
  function stair(a,b){
    const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z,len=Math.hypot(dx,dz)
    const r=Math.atan2(-dz,dx),slope=Math.atan2(dy,len),n=Math.ceil(Math.abs(dy)/.57)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n
      block(x+t*dx,y+t*dy-.38,z+t*dz,len/n+.05,1.39,6.38,pale,r)
      if(i%2===0)for(const s of sides)block(x+t*dx+s*sin(r)*1.53,y+t*dy+.59,z+t*dz+s*cos(r)*1.53,.13,1.2,.15,slate,r)
    }
    for(const s of sides)solid(cube,m.bronze,x+dx/2+sin(r)*s*1.53,y+dy/2+1.23,z+dz/2+cos(r)*s*1.53,Math.hypot(len,dy),.18,.18,gold,r,slope)
  }
  span([wx+22,wz+15],[-49,-1152],397,16)
  span([-29,-1180],[31,-1180],354,3)
  span([46,-1064],[ex-19,ez-5],311,13)
  for(const [a,b,c] of [
    [[-49,397,-1152],[-18,375.5,-1121],[-29,354,-1180]],
    [[31,354,-1180],[59,332.5,-1112],[46,311,-1064]]
  ]){
    stair(a,b);stair(b,c)
    block(b[0],b[1]-.65,b[2],7.67,1.3,7.67,pale)
    for(const s of sides)finial(b[0]+s*3.2,b[1],b[2],2.06)
  }
  // The garden stands on the middle bridge. Inverted stone ribs converge
  // behind the nave. The route appears only after clearing the transept.
  solid(octagon,m.edge,0,352.64,-1180,15.76,2.78,15.76,pale)
  solid(cap,m.stone,0,345.48,-1180,14.77,12.2,14.77,slate,0,PI)
  solid(cap,m.bronze,0,337.37,-1180,1.42,6.26,1.42,gold,0,PI)
  for(let j=0;j<16;j++){
    const a=j*tau/16,x=12.89*cos(a),z=-1180+12.89*sin(a),h=7+(j*5%7)*1.24
    if(Math.abs(sin(a))<.25)continue
    solid(octagon,m.stone,x,355,z,1.6,2.5,1.6,slate)
    for(let k=0;k<3;k++)solid(cap,m.edge,x,356+h*(.34+k*.161),z,2.28-k*.39,h*.67,2.28-k*.39,0x26554b)
    finial(14.8*cos(a),354,-1180+14.8*sin(a),1.47)
  }
  // The raised gate leaves a view of the outer wall through the yard.
  for(const s of sides){
    block(s*50.6,2,35,92.8,24,8,slate)
    block(s*50.6,3,35,92.8,.48,9.1,pale,0,m.edge)
  }
  for(const h of [12.6,14])block(0,h,35,194,.48,9.1,pale,0,m.edge)
  for(let i=-11;i<=11;i++){
    const x=8.2*i,h=14+(i%3===0?4:0)
    if(i===0){
      block(0,14.3,35,13,12.4,9,limestone)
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
  if(underground)return // The street slopes and bedrock would fill the wine shafts.
  // Fortress wings behind the playable streets. The banks climb in tiers,
  // with exposed rock and different heights on either side of the valley.
  const rand=random(8305)
  const crag=new T.DodecahedronGeometry(1,0)
  const ridge=new T.CylinderGeometry(.64,1,1,7)
  const peak=new T.ConeGeometry(1,1,5)
  function rampart(x,z,w,d,h,tint){
    const r=Math.min(w,d)*.53,front=z+d*.5
    const eave=h-r*.88
    // Leave headroom wherever the burial passage passes beneath a foundation.
    const base=Math.abs(x)<90&&z>-492&&z<-218?-2:-96
    block(x,(eave+base)/2,z,w,eave-base,d,ash)
    block(x,eave,z,w+1.34,1.4,d+1.34,limestone,0,m.edge)
    solid(roof,m.edge,x,eave+.53*r,z,(w+2)*.72,1.14*r,(d+2)*.72,tint)
    for(const s of sides){
      const u=x+s*w*.46
      const top=eave+rand()*r*.83
      turret(u,front,top,r*.39,r*(.66+rand()*.83),tint,base)
      if(r>=8){
        const a=x+s*w*.23
        block(a,eave-7,front,1.39,17.92,2.65,limestone)
        solid(peak,m.edge,a,eave+3,front,1.09,5.1,1.09,blue)
      }
    }
    const n=Math.min(6,Math.ceil(w/4.6))
    for(let i=0;i<n;i++){
      const u=x+w*((i+.5)/n-.5)*.84
      const k=rand()
      block(u,eave-6.21,front,1.64,9.13,.61,ink,0,m.edge)
      if(k<.84)solid(plane,m.glow,u,eave-6.12,front+.38,.71,7.43,1,k>.68?warm:amber)
    }
    if(h>35){
      block(x,eave-14.25,z,w+1.44,1.22,d+1.44,limestone)
      block(x,eave-16.68,z,w+.87,.67,d+.87,limestone)
    }
    if(Math.abs(x)<95&&w>10){
      const back=z-d*.5
      for(const y of [base< -20?-13:-1.5,1.42,eave*.53]){
        block(x,y,z,w+1.63,.81,d+1.72,limestone,0,m.edge)
        block(x,y-.75,z,w+1.21,.37,d+1.21,blue,0,m.edge)
      }
      const up=eave-4
      for(const s of sides){
        const u=x+s*(w*.5-.93)
        block(u,(up+base)/2,back,2.05,up-base,3.74,blue)
        chapel(kit.clusteredPier,m.edge,u,base,back-1.61,.86,up-base,.86,limestone)
        chapel(kit.pinnacle,m.edge,u,up,back,1.51,12,1.51,slate)
        for(const t of [-.25,0,.25]){
          const v=z+d*t
          block(x+s*w*.5,up*.39,v,1.68,up*.9,1.16,ash)
          if(h>34)lancet(x+s*w*.5,up*.18,v+.103*d,Math.min(2.86,d*.14),up*.261,s*PI/2)
        }
      }
      for(const t of [-.22,0,.22])for(const b of [.14,.61]){
        const height=eave*(b<.5?.31:.28)
        lancet(x+w*t,eave*b,back,.14*w,height,PI)
        if(h>42&&b<.5)lancet(x+w*t,eave*b,front,.14*w,height)
      }
    }
  }
  // These are solid masses set into the empty plots between the three roads.
  for(const [x,v,w,d,h] of [
    [-47,-112,25,23,24],[-26,-89,11,14,22],
    [-53,-187,20,28,38],[44,-183,7.4,14,39],
    [-40,-255,13,20,39],[-58,-272,20,32,48],[43,-272,17,22,31],
    [-69,-345,23,25,49],[38,-455,28,34,53],
    [-51,-463,30,33,69],[-17,-475,19,33,46],[16,-487,21,25,52],
    [-60,-564,28,33,81],[-22,-576,20,40,68],[28,-566,22,21,94],
    [-52,-640,26,39,92],[-12,-651,29,45,109],[11,-692,34,41,78],
    [-54,-679,26,47,124],[-14.6,-789,13.5,23,82],[24,-802,18,29,111],
    [59,-825,22,42,141],[16,-865,41,43,164],[-22,-897,28,57,189],
    [-57,-890,22,42,109],[57,-879,33,62,123],[38,-936,63,38,155],
    [-39,-948,49,44,140],[1,-967,27,74,203]
  ])rampart(x,v,w,d,h,x<0?0x4a3046:0x284857)
  for(const s of sides){
    for(let j=0;j<6;j++){
      const u=118+rand()*8
      rampart(s*(j===5?144:u),-22-j*19.4,12,15,12+rand()*23,blue)
    }
    // The outline slopes away into narrow needles at the edges. Reserve
    // the foreground for windows, banner galleries and playable links.
    for(let j=0;j<34;j++){
      const v=-131-j*34
      const setback=s<0?(v< -901?583:v< -411?300:v> -261?164:202):v< -698?481:v< -275?183:133
      const x=s*(setback+rand()*29)
      const h=23+rand()*39-j*v*.0025
      rampart(x,v,22+rand()*11,25+rand()*8,h+9,s<0?slate:green)
      // The wall walk looks down on these foothills. Keep the rock line
      // below the roof tiles so their profiles carry the view to the clock.
      const near=fromWall&&v>=-595,rockTop=h*(near?.48:1)
      solid(ridge,m.stone,x+s*43,(rockTop-120)*.5,v,51,rockTop+110,44,blue,j)
      solid(crag,m.stone,x+s*46,rockTop*.78,v,31,(25+rand()*42)*(near?.26:1),38,blue,j,.19)
      const b=s*(setback+91+rand()*57),height=h*1.48+rand()*34
      const bank=near?height*.5:height
      solid(ridge,m.stone,b,(bank-118)/2,v,57,bank+118,75,ink,j*1.1)
      for(const offset of [-16,5,21]){
        const y=height+rand()*36,w=8+rand()*11
        const spire=41+rand()*24
        if(!near){
          solid(octagon,m.stone,b+offset,y*.5,v,w,y,w,ash)
          solid(peak,m.edge,b+offset,y+18,v,w*1.21,spire,w*1.21,slate)
          continue
        }
        // From the southern parapet we see the formerly hidden, inward-facing
        // towers almost at eye level. One fluted tower emerges from each bank.
        if(offset!==5)continue
        const foot=height*.48,top=Math.max(height+13,y),u=b+offset
        solid(octagon,m.stone,u,(top+foot)*.5,v,w,top-foot,w,ash)
        for(const [h,r] of [[top,1.15],[top-2,1.09],[top-25,1.12],[top-28,1.01]]){
          solid(octagon,m.edge,u,h,v,w*r,1.07,w*r,limestone)
        }
        solid(cap,m.edge,u,top+spire*.5,v,w*1.22,spire,w*1.22,s<0?claret:slate,PI/8)
        finial(u,top+spire,v,1.73)
        for(const k of [-1,0,1,2,-2]){
          const a=k*PI/4,dx=sin(a),dz=cos(a)
          const X=u+dx*w*.94,Z=v+dz*w*.94
          solid(kit.ogive,m.plain,X,top-23,Z,w*.219,18,.64,ink,a)
          for(const side of sides)solid(kit.slit,m.glow,X+side*dz*w*.077+.2*dx,top-22,Z-side*dx*w*.077+.2*dz,w*.049,14,.33,k?amber:warm,a)
          solid(kit.archivolt,m.edge,X+dx*.38,top-23,Z+dz*.38,w*.239,18.53,.83,limestone,a)
          const f=a+PI/8,x=u+w*sin(f),z=v+w*cos(f)
          solid(kit.cornerShaft,m.edge,x,foot,z,1.25,top-foot,1.25,limestone,f)
          solid(kit.pinnacle,m.stone,x,top,z,2.27,14.2,2.27,slate,f)
        }
      }
    }
  }
  // Back wall and palace behind the towers. Leave the middle of the hanging
  // garden backlit. Neither of these wings folds into the playable aprons.
  for(const [x,v,width,y] of [[wx,wz-39,245,136],[ex,ez-47,174,126]]){
    const s=x<0?-1:1
    block(x+s*(width*.48+27),y/2-41,v,width,y+82,69,blue)
    for(let j=0;j<7;j++){
      const b=x+s*(56+26*j),z=v+rand()*25
      const h=y+16+rand()*73
      rampart(b,z,22+rand()*7,53,h,slate)
      turret(b,z-9,h+12,12,26+rand()*34,j%2?claret:blue)
    }
    for(let i=0;i<5;i++){
      const b=x+s*(5+i*28),z=v-64-i*2.71,h=(x<0?213:140)+rand()*34-i*17
      rampart(b,z,32,34,h,slate)
    }
  }
  // Keep a continuous bed under the cliffs even from a high lookout.
  block(0,-101,-616,1624,12,1650,0x172b36)

}

// The high parapet sees the crowns obliquely. Keep separate tiers, the red
// throne windows, dial hands and broken bridges. Interior stonework is only
// needed by the upper districts, which still use the detailed version above.
export function towerProfiles({put,cube,cap,disc,m,kit:k},keep,clock){
  const sides=[-1,1],iron=0x302f3a,slate=0x3d4350,lead=0x6d7183,quartz=0xe1dddb,bone=0xbeb7ad
  const stone=0x969299,plum=0x642c3c,brass=0xbf874d
  const ruby=new T.Color(2.31,.045,.056),sun=new T.Color(3.84,1.87,.47),ember=new T.Color(.96,.42,.12)
  const add=(g,mat,x,y,z,w,h,d,tint,r=0,roll=0)=>
    put(g,mat,x,y,z,w,h,d,tint,r,0,roll,1960)
  const block=(x,y,z,w,h,d,tint,mat=m.stone)=>add(cube,mat,x,y,z,w,h,d,tint)
  function lancet(x,y,z,w,h,red=false){
    add(k.ogive,red?m.ruby:m.glass,x,y,z,w,h,.4,red?ruby:bone)
    add(k.archivolt,m.edge,x,y,z+.75,w*1.1,h*1.02,.65,quartz)
  }
  function spire(x,z,y,r,h,c){
    block(x,y-r*1.6,z,r*1.7,r*3.3,r*1.7,lead)
    block(x,y,z,r*2,r*.32,r*2,bone,m.edge)
    add(cap,m.edge,x,y+h/2,z,r*1.2,h,r*1.2,c)
    if(h>27){
      block(x,y+h,z,r*.096,8,r*.096,brass,m.edge)
      add(k.star,m.glow,x,y+h+2,z,1.56,3.97,.56,ember)
    }
  }
  for(const tower of [keep,clock]){
    const west=tower===keep,{x,z,focus,summit}=tower,roof=west?plum:0x296564
    const tiers=west?[[51.4,138,32],[138,304,28],[304,484,25],[484,666,21],[666,806,37]]:
      [[51.4,122,26],[122,276,24],[276,421,21],[421,482,20],[482,500,14]]
    for(const [lo,hi,r] of tiers){
      const y=(lo+hi)/2
      block(x,y,z,2*r,hi-lo,2*r,slate)
      block(x,hi-2,z,2*r+6,5,2*r+6,bone,m.edge)
      for(const s of sides){
        block(x+s*r,y,z+r,5,hi-lo,6,stone)
        if(lo!==421&&lo!==666){
          const h=(hi-lo)*.41
          for(const v of [y+.036*h,y-1.1*h])
            lancet(x+s*r*.47,v,z+r+1.7,Math.min(5,.23*r),h)
        }
        spire(x+s*r,z+r,hi+4,west?5:3.7,west?32:21,roof)
      }
    }
    const top=tiers.at(-1)[1]
    spire(x,z,top+(west?45:18),west?25:9,summit-top-(west?49:22),roof)
    for(const s of sides)spire(x+s*(west?22:11),z,top+(west?50:11),west?8:5,west?64:26,roof)
    if(west){
      for(let i=-3;i<=3;i++){
        const u=x+Math.sign(i)*(8+7.51*Math.abs(i)),w=i?3.21:10.4
        const y=focus-(i?52:46.5),h=i?102-10.5*Math.abs(i):93
        lancet(u,y,z+37.5,w,h,true)
        add(i?k.tracery:k.regalLight,m.edge,u,y,z+38,w,h,.8,bone)
      }
      add(k.lancetHood,m.edge,x,795,z+39,30,54,3,quartz)
      add(k.crownMark,m.glow,x,807,z+40,10,19,.88,ember)
      for(const s of sides){
        const u=x+s*67
        block(u,609,z,21,208,23,lead)
        block(x+s*42,677,z,71,14,21,stone)
        for(const y of [576,627])add(cube,m.edge,x+s*42,y,z,78,9,13,stone,0,s*.71)
        add(cap,m.edge,u,479,z,15,57,15,slate,0,PI)
        spire(u,z,721,15,76,roof)
        lancet(u,626,z+13,6,65)
      }
    }else{
      // Use a solid rim and physical hands, facing south like the Avenue dial.
      for(const [r,d,c] of [[18,20.5,sun],[15,21,iron],[2,22.8,sun]])add(disc,c===iron?m.plain:m.glow,x,focus,z+d,r,r,1,c)
      for(let i=0;i<12;i++){
        const a=i*PI/6
        add(cube,m.glow,x+12*sin(a),focus+12*cos(a),z+21.5,1.25,3,1,sun,0,-a)
      }
      for(const [a,l] of [[-1.09,9],[.41,13]])add(cube,m.glow,x+l*.48*sin(a),focus+l*.48*cos(a),z+22,1.38,l,1,sun,0,-a)
    }
  }

  for(const [{x,z},y,X,Z,n] of [[keep,397,-49,-1152,16],[clock,311,46,-1064,13]]){
    const dx=X-x,dz=Z-z,len=Math.hypot(dx,dz)
    add(cube,m.edge,x+dx/2,y,z+dz/2,len,5,9,stone,Math.atan2(-dz,dx))
    for(let i=1;i<=n;i++){
      const a=i/n
      add(cap,m.edge,x+dx*a,y-11,z+dz*a,3.6,19,3.6,lead,0,PI)
    }
  }
}
