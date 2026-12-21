import * as T from './vendor/three.js'
import {towerSite} from './avenue-plan.js'
import {PI,sin,cos} from './geometry.js'
import {front} from './outer-gate.js'

// The shafts and the Avenue share coordinates. Only the south faces of the
// towers and the south and west faces of the chapel overlook the galleries.
export function cellarSkyline({layout,kit:k,m,cube,disc,ring,cap,drum,arch,put}){
  const sides=[-1,1],blue=0x4a515d,ash=0x878588,bone=0xdbceaf,plum=0x823445,green=0x2f665e
  const ruby=new T.Color(2.3,.116,.09),gold=new T.Color(2.37,1.28,.5),amber=new T.Color(.767,.439,.237)
  const add=(g,mat,x,y,z,w,h,d,c,r=0,roll=0)=>put(g,mat,x,y,z,w,h,d,c,r,0,roll,1960)
  const block=(x,y,z,w,h,d,c=blue)=>add(cube,m.stone,x,y,z,w,h,d,c)
  function spire(x,z,base,top,r,h,c){
    add(drum,m.stone,x,(top+base)/2,z,r,top-base,r,ash)
    add(drum,m.edge,x,top-1,z,r*1.12,2,r*1.12,bone)
    add(cap,m.edge,x,top+h/2,z,r*1.24,h,r*1.24,c)
    if(h>=36&&h<100)add(cap,m.bronze,x,top+h,z,.65,3.7,.65,0xe3a552)
  }

  // The two high landings also expose the western return of each tower.
  // Keep its buttresses and deep lit bays in relief as the player moves.
  function lowerCourt(x,z,r,h,roof,yaw){
    const p=front(put,x,0,z,yaw)
    for(let i=-3;i<=3;i++){
      const u=i*12.8
      for(const y of [10,65]){
        p(k.ogive,m.edge,u,y,r+.65,4.45,41,.45,0x20273a,0,0,0,380)
        p(k.slit,m.glow,u,y+1,r+.93,3.82,38,.12,amber,0,0,0,380)
        p(k.tracery,m.stone,u,y+1,r+1.12,4.04,38.8,.5,ash,0,0,0,380)
        p(k.archivolt,m.edge,u,y,r+1,4.5,41,1.16,bone,0,0,0,380)
      }
      p(cube,m.edge,u,h*.5,r+.18,10,h,1,ash,0,0,0,380)
      const a=u-6.4
      p(k.clusteredPier,m.stone,a,0,r,2.15,h+3,2.24,bone,0,0,0,370)
      p(k.pinnacle,m.edge,a,h+3,r,2.47,18,2.53,roof,0,0,0,365)
      for(const y of [56,h])p(k.abacus,m.bronze,a,y,r,2.46,1.7,2.61,0xdfb675,0,0,0,370)
    }
    for(const y of [53,h-3])p(cube,m.edge,0,y,r,93,3.28,4,bone,0,0,0,394)
  }
  for(const west of [true,false]){
    const {x,z,focus,summit}=towerSite(layout.avenue,west),roof=west?plum:green
    const tiers=west?[[138,224,28],[224,304,26],[304,387,25],[387,484,22],[484,568,21],[568,670,22]]:
      [[122,198,24],[198,276,22],[276,356,21],[356,421,18],[421,482,20],[482,500,14]]
    block(x,tiers[0][0]/2,z,92,tiers[0][0],92)
    lowerCourt(x,z,46,tiers[0][0],roof,-PI/2)
    if(!west)lowerCourt(x,z,46,tiers[0][0],roof,0)
    for(const [lo,hi,r] of tiers){
      for(const j of [-1,0,1]){
        const h=(hi-lo)*.75,v=z+r*j*.57
        add(k.ogive,m.edge,x-r-.4,lo+6,v,r*.15,h,.78,0x30303a,-PI/2)
        add(k.slit,m.glow,x-r-.96,lo+7,v,r*.104,h-3,.4,amber,-PI/2)
      }
      block(x,(lo+hi)/2,z,2*r,hi-lo,2*r)
      block(x,hi-2,z,2*r+5,4,2*r+5,bone)
      for(const s of sides)spire(x+s*(r+.83),z+r+.83,lo,hi+7,5,west?36:23,roof)
      if(!west&&lo>=421)continue
      for(const j of [-1,0,1])for(const a of [.06,.56]){
        const u=x+j*r*.46,y=lo+a*(hi-lo),h=(hi-lo)*.34
        add(k.ogive,m.edge,u,y,z+r+.7,r*.15,h,.7,0x30303a)
        for(const s of sides)add(cube,m.glow,u+s*.88,y+.43*h,z+r+1.45,.72,h*.73,.3,amber)
      }
    }
    const top=west?806:500,eave=west?876:528,radius=west?47:18
    spire(x,z,top-1,eave,west?18:7,summit-eave,roof)
    add(cap,m.edge,x,top+(west?22:10),z,radius,west?44:20,radius,roof)
    for(const s of sides){
      const r=west?16:6,h=summit-eave
      add(cube,m.bronze,x+s*r/2,eave+h/2,z+r/2,.98,Math.hypot(h,r,r),.98,0xe3a552,-s*PI/4,Math.atan2(r*Math.SQRT2,h)*s)
    }
    if(west){
      block(x,738,z,72,136,72)
      for(let i=-2;i<=2;i++){
        add(k.ogive,m.ruby,x-36.34,688,z+i*11,3.71,92,.5,ruby,-PI/2)
        add(k.archivolt,m.edge,x-37.43,688,z+i*11,3.77,92,1,bone,-PI/2)
      }
      for(const y of [670,805])block(x,y,z,80,6,80,ash)
      for(let j=-3;j<=3;j++){
        const u=x+Math.sign(j)*(8+7.51*Math.abs(j)),w=j?3.21:10.4
        const y=focus-(j?52:46.5),h=j?102-10.5*Math.abs(j):93
        add(k.ogive,m.ruby,u,y,z+36.65,w,h,.6,j?ruby:new T.Color(3.82,.126,.082))
        add(j?k.tracery:k.regalLight,m.edge,u,y,z+37.85,w,h,1.2,blue)
        add(k.archivolt,m.edge,u,y,z+38.16,w,h,1.45,bone)
      }
      add(k.lancetHood,m.edge,x,795,z+38.29,29.9,54,3.3,bone)
      add(k.crownMark,m.bronze,x,807,z+38.68,11,22,1.7,0xe3a552)
      // The unequal wings have different connections to the throne room.
      for(const s of sides){
        spire(x+s*36,z+36,657,824,8,s<0?81:64,plum)
        add(cap,m.edge,x+s*36,637,z+36,9.62,44,9.62,blue,0,PI)
        spire(x+s*20,z+20,801,858,5,59,plum)
        const left=s<0,reach=left?139:76,u=x+s*reach,v=z-s*7
        const spring=left?420:504,base=left?547:633,eave=left?651:783
        spire(u,v,base,eave,14.6,left?91:76,plum)
        add(cap,m.edge,u,base-37,v,13.6,76,13.6,blue,0,PI)
        for(const d of sides)add(k.ogive,m.ruby,u+d*3.2,eave-51,v+14.8,2.49,42,1,ruby)
        block(u,eave-31,v+14.8,13,2,1,ash)
        for(const y of [spring,spring+47])add(k.flyer,m.stone,x+s*19,y,v,reach-19,base+48-y,13,ash,left?PI:0)
        if(left){
          // From the Cupbearer's balcony we see the corbel and the *bottom*
          // of the flying stair, not its parapet as seen from the Avenue.
          for(const [y,r] of [[base,15],[base-19,11],[base-42,7],[base-63,3.6]])
            add(drum,m.bronze,u,y,v,r,2.3,r,0xe3a552)
          add(k.garnet,m.glow,u,base-73,v,3.56,12,3.56,ruby)
          const run=Math.hypot(94,69),pitch=Math.atan2(69,94)
          add(cube,m.edge,u+57,646.5,v,run,9,10,ash,0,pitch)
          for(const d of sides)add(cube,m.bronze,u+57,642,v+d*4.65,run,2,1.58,0xe3a552,0,pitch)
          for(let n=0;n<5;n++){
            const a=u+19.4+18.8*n,b=614.4+13.8*n
            add(arch,m.edge,a,b-12,v,3.37,2.28,7.4,bone,0,pitch)
            if(n)add(k.garnet,m.glow,a-6,b-19,v,1.82,8,1.82,ruby)
          }
        }
        else for(const y of [711,766])block(x+52,y,v,38,6,10,ash)
      }
    }else{
      const face=z+20.46
      add(disc,m.plain,x,focus,face,17.8,17.8,1,0x211d29)
      add(ring,m.glow,x,focus,face+1,15.76,15.76,1,gold)
      for(let i=0;i<12;i++){
        const a=i*PI/6
        add(cube,m.glow,x+11.65*sin(a),focus+11.65*cos(a),face+1.56,.65,3.78,.32,gold,0,-a)
      }
      for(const [a,l] of [[-1.09,9],[.41,12.45]])
        add(cube,m.glow,x+l*.45*sin(a),focus+l*.45*cos(a),face+2.1,.9,l,.32,gold,0,-a)
      add(k.star,m.glow,x,focus,face+2.87,2,2,1,gold)
    }
    // The high spans disappear behind the lower lip when the viewer steps back.
    const X=west?-49:46,Z=west?-1152:-1064,y=west?397:311,n=west?16:13
    const dx=X-x,dz=Z-z,len=Math.hypot(dx,dz),a=Math.atan2(-dz,dx)
    add(cube,m.edge,x+dx/2,y,z+dz/2,len,4,8,bone,a)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n
      add(arch,m.edge,x+t*dx,y-10.68,z+t*dz,len/n/6.77,2.43,4,bone,a)
      add(cap,m.edge,x+i*dx/n,y-9.82,z+i*dz/n,3.14,17.36,3.32,blue,0,PI)
    }
  }

  const z=-326
  function window(x,y,v,w,h,r=0){
    add(k.ogive,m.glass,x,y,v,w,h,.3,bone,r)
    add(k.tracery,m.edge,x+.5*sin(r),y,v+.5*cos(r),w,h,.4,ash,r)
    add(k.trefoil,m.glow,x+.25*sin(r),y,v+.25*cos(r),w,h,.2,amber,r)
  }
  block(0,69,z-55,43.3,138,110)
  const gable=new T.ShapeGeometry(new T.Shape().moveTo(-1,0).lineTo(1,0).lineTo(0,1).closePath())
  add(gable,m.stone,0,138,z,21.64,36.72,1,ash)
  for(const s of sides){
    add(cube,m.edge,s*10.94,156.73,z-54,43.39,1.83,113.21,blue,0,-s*1.039)
    spire(s*21.16,z+.44,29,141.21,4.88,39.44,blue)
    add(cube,m.glow,s*21.16,139,z+5.41,1.28,1.37,.2,amber)
    spire(s*36.4,z-23,89,157,11.31,21.67,blue)
    for(let j=-3;j<=1;j++){
      const a=j*PI/4
      window(s*36.4+11.7*sin(a),121,z-23+11.7*cos(a),3.1,28,a)
      spire(s*36.4+12.6*sin(a+PI/8),z-23+12.6*cos(a+PI/8),74,143+Math.abs(j%2)*9,1.6,23.4,blue)
    }
    block(s*36,36,z-58,28.74,72,111,ash)
    for(let j=0;j<4;j++){
      const u=s*(25.74+j*8.42),v=z-1.4-j*2.2,top=136-j*11.8
      block(u,(top+26)/2,v-16,8.47,top-26,32,j%2?ash:blue)
      window(u,78.62,v+.31,2.52,top-82.1)
      spire(u+s*4.17,v+.66,30,top+4,1.8,13,blue)
    }
  }
  for(let j=-5;j<=5;j++)window(3.02*j,127.42,z+.45,1.16,39.7-5.16*Math.abs(j))
  for(let j=-2;j<=2;j++)window(j*3.3,57.2,z+.45,1.27,16.13)
  spire(0,z,172,174,1.6,16,blue)
  for(let j=0;j<8;j++){
    const v=z-19.95-12.34*j
    spire(-50.3,v,0,76+(j%3)*4,2.78,16+j%3*5,blue)
    if(j<7)window(-21.96,80.12,v-6.21,3.62,47,-PI/2)
  }
  for(const [y,h,r] of [[88,64,34],[152,54,30],[206,18,24]]){
    add(drum,m.stone,0,y+h/2,z-81,r,h,r,blue)
    add(drum,m.edge,0,y+h-1,z-81,r+1.47,2,r+1.47,bone)
    for(let j=-3;j<=1;j++){
      const a=j*PI/4
      window(r*sin(a),y+2.12,z-81+r*cos(a),r*.307,h*.852,a)
      spire(r*sin(a+PI/8),z-81+r*cos(a+PI/8),y,y+h+3,2.3,20,blue)
    }
  }
  add(cap,m.edge,0,240,z-81,24.47,36.44,24.47,blue,PI/8)
  spire(0,z-81,224,251,3,22,blue)

  // Keep both wheels in relief. From the west the rim overlaps the far petals.
  const y=100.27
  add(disc,m.edge,0,y,z+1.16,19.59,19.59,1,0x30303a)
  for(const [r,d] of [[18.84,1.39],[8,2.21],[3.3,2.41]])
    add(k.dialRim,m.bronze,0,y,z+d,r,r,6.8,0xe3a552)
  for(let i=0;i<16;i++){
    const a=i*PI/8,u=sin(a),v=cos(a)
    add(k.ogive,i%2?m.ruby:m.glass,u*6.72,y+v*6.72,z+1.61,2.11,9.27,.21,bone,0,-a)
    add(k.tracery,m.edge,u*6.72,y+v*6.72,z+1.96,2.11,9.27,.37,ash,0,-a)
    add(k.trefoil,m.glow,u*6.72,y+v*6.72,z+1.79,2.11,9.27,.13,gold,0,-a)
    add(k.giltRib,m.bronze,u*6.72,y+v*6.72,z+2.26,2.11,9.27,.37,0xe3a552,0,-a)
    if(i%2===0){
      add(k.ogive,m.ruby,u*1.6,y+v*1.6,z+2.21,1.6,6.31,.25,bone,0,-a)
      add(disc,m.glow,u*4.83,y+v*4.83,z+2.61,.48,1.94,1,gold,0,-a)
    }
  }
  add(k.sun,m.glow,0,y,z+3.06,3,3,1,gold)
}
