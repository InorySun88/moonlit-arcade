import * as T from './vendor/three.js'
import {grid,tube,V,PI,sin,cos} from './geometry.js'
import {front} from './outer-gate.js'

const X=-471.2,Y=712.32,Z=-1201.35
const sides=[-1,1],q=PI/2
const ink=0x272236,steel=0x565978,slate=0x80879e,silver=0xc5cae3,ivory=0xffebcb
const gold=0xf5c47c,bronze=0xad7244,velvet=0x8a0e32
const amber=new T.Color(5.2,1.92,.43),ruby=new T.Color(3,.046,.108)

// The two faces share one pane per opening. The outside of the centre
// light stays on the sightline from the south gate at Y=744, Z=-1201.35.
function apse({kit,m,cube,put},p){
  const outside=front(put,X,Y,Z)
  // The gable is visible from the west balcony when the nave itself is hidden.
  const gable=new T.Shape().moveTo(-1,0).lineTo(0,1).lineTo(1,0).closePath()
  const ridge=new T.ExtrudeGeometry(gable,{depth:1,bevelEnabled:false})
  outside(ridge,m.stone,0,90,-24,22,25,24,steel,0,0,0,365)
  outside(kit.lancetHood,m.edge,0,65,2.58,37,50,3.48,silver,0,0,0,365)
  outside(kit.crownMark,m.bronze,0,70,2.71,10,19,3.43,gold,0,0,0,328)
  outside(kit.pinnacle,m.bronze,0,121,2.04,2.16,19,2.16,gold,0,0,0,362)
  for(const s of sides){
    outside(kit.clusteredPier,m.edge,s*38,12,.46,3.86,92,3.86,slate,0,0,0,311)
    outside(kit.pinnacle,m.edge,s*38,104,.46,4.26,27,4.26,silver,0,0,0,327)
    for(const y of [16,72,90,101])outside(kit.abacus,m.bronze,s*38,y,.46,4.31,1.21,4.31,gold,0,0,0,312)
  }
  p(cube,m.stone,0,1.5,1,84,3,2,steel)
  p(cube,m.edge,0,-.68,1.67,84,1.36,3.35,slate)
  for(const s of sides){
    p(cube,m.stone,s*38,47,1,8,94,2,steel)
    p(cube,m.stone,s*41.8,6,1.62,1.22,12,3.25,slate)
  }
  for(let i=-3;i<=3;i++){
    const k=Math.abs(i),x=i?Math.sign(i)*(8+7.51*k):0,w=i?3.21:10.4,h=i?56-7*k:57.36
    const top=3+1.07*h
    p(kit.ogive,m.ruby,x,3,.24,w,h,.24,i?new T.Color(1.82,.035,.092):ruby)
    p(kit.spandrel,m.stone,x,3,1.51-k*.02,w,h,2,steel)
    p(cube,m.stone,x,(94+top)/2,.51-k*.02,2.4*w,94-top,2,steel)
    for(const face of [p,outside]){
      face(i?kit.tracery:kit.regalLight,m.bronze,x,3,.63,w,h,.37,bronze,0,0,0,210)
      face(kit.archivolt,m.edge,x,3,2.02,w,h,2.24,silver,0,0,0,230)
      face(kit.giltRib,m.bronze,x,3,2.14,w,h,.38,gold,0,0,0,181)
      face(kit.lancetHood,m.edge,x,3+h*.83,2.18,w*1.25,h*.26,1.17,ivory,0,0,0,209)
      face(kit.pinnacle,m.bronze,x,3+h*1.112,2.1,.76,8,.76,gold,0,0,0,198)
    }
    if(!i)continue
    const a=x-Math.sign(i)*3.8
    p(kit.clusteredPier,m.edge,a,0,2.31,1.13,top+2,1.13,slate)
    p(kit.pinnacle,m.edge,a,top+2,2.31,1.2,10,1.2,silver)
    for(const y of [0,2.68,top-2,top+1])p(kit.abacus,m.bronze,a,y,2.31,1.32,.52,1.32,gold)
  }
  p(cube,m.edge,0,2.69,2.4,83.6,.63,1.11,silver)
}

// Six shallow risers contained entirely in the recess of the dais.
function throne({m,kit,cube,drum},p){
  for(let i=0;i<6;i++){
    const h=.21*(i+1),z=5.31-.32*i,w=18-i
    p(cube,m.edge,0,h*.5,(z+.78)/2,w,h,z-.78,i%2?ink:steel)
    p(cube,m.bronze,0,h-.034,z,w,.076,.073,gold)
    p(cube,m.carpet,0,h-.106,z+.046,4.51,.211,.033,velvet)
    p(cube,m.carpet,0,h+.009,z-.157,4.51,.021,.35,velvet)
  }
  p(kit.ogive,m.edge,0,1.26,2.62,4.21,18.4,1.55,ink)
  p(kit.archivolt,m.bronze,0,1.26,2.99,4.25,18.4,1.77,gold)
  p(kit.ogive,m.edge,0,2.41,2.79,3.39,14.11,.25,ivory)
  p(kit.giltRib,m.bronze,0,2.41,2.91,3.36,14.11,.22,bronze)
  p(kit.crownMark,m.bronze,0,10.43,2.86,1.82,2.44,.12,gold)
  p(kit.garnet,m.glow,0,10.11,2.96,.28,1.36,.18,ruby)
  p(kit.lancetHood,m.bronze,0,16.4,3,5.21,4.65,1.03,gold)
  p(kit.pinnacle,m.bronze,0,21.32,2.54,.61,5.43,.61,gold)
  p(kit.star,m.glow,0,25.44,2.52,.55,1.15,.24,amber)
  p(cube,m.edge,0,2.19,3.01,8,1.86,3.06,ink)
  p(cube,m.trim,0,2.18,4.56,7.91,1.52,.13,gold)
  p(kit.slab,m.carpet,0,3.54,3.42,6.71,.87,2.61,velvet)
  for(const s of sides){
    for(const [x,h] of [[4.46,15.3],[3.47,17.84],[2.73,19.14]]){
      p(kit.clusteredPier,m.bronze,s*x,1.26,2.23,.39,h,.39,bronze)
      p(kit.pinnacle,m.bronze,s*x,h+1.22,2.23,.5,4.38,.5,gold)
      p(kit.abacus,m.edge,s*x,h+.13,2.23,.48,.48,.48,ivory)
    }
    for(const z of [2.95,4.54]){
      const x=s*3.98
      p(kit.clusteredPier,m.bronze,x,1.26,z,.53,4.32,.53,bronze)
      for(const y of [1.26,3,5.18])p(kit.abacus,m.bronze,x,y,z,.62,.37,.62,gold)
      p(kit.pinnacle,m.bronze,x,5.51,z,.41,2.65,.41,gold)
    }
    p(cube,m.edge,s*3.98,5.3,3.84,1,.54,2,ivory)
    for(const [g,c,d] of [[kit.volute,ivory,.38],[kit.scrollFillet,gold,.48]]){
      p(g,m.bronze,s*3.62,5.21,3.31+(s<0?0:d),3.48,6.57,d,c,s<0?PI:0)
    }
    p(kit.garnet,m.glow,s*5.66,6.22,3.87,.24,1.64,.28,ruby)
    p(drum,m.bronze,s*2.34,.73,4.57,.052,2.05,.052,gold,0,q)
  }
}

// The central barrel intersects seven lateral vaults. Diagonal ribs follow
// the intersection of the two elliptical webs.
function gallery({kit,m,cube,plane,drum},p,shell){
  const web=grid(20,12,(u,v)=>{
    const x=u*2-1,z=v*2-1
    return [26.6*x,25*Math.sqrt(1-Math.min(x*x,z*z)),7.6*z]
  })
  const arc=depth=>tube(Array.from({length:25},(_,i)=>{
    const a=PI*(i/24-.5)
    return [26.6*sin(a),24.69*cos(a),depth*sin(a)]
  }),.43,5,24)
  const rib=arc(0),diagonal=arc(7.6)
  shell(cube,m.stone,0,53,109.65,84,82,1.67,steel)
  shell(cube,m.stone,0,93,55,84,2,110,steel)
  for(const s of sides){
    shell(cube,m.stone,41.8*s,53,55,1.36,82,110,steel)
    p(cube,m.stone,34.2*s,52,56.45,15.3,2,106.4,slate)
    p(cube,m.edge,34.2*s,21.2,56.45,15.3,1.33,106.4,slate)
    for(const y of [20.5,22,50.94])p(cube,m.bronze,s*26.58,y,56.45,1.44,.26,106.4,gold)
    for(let i=0;i<3;i++){
      const x=s*(5.5+i*11)
      p(kit.ogive,m.glass,x,15,108.59,4.86,43-7*i,.32,silver,PI)
      p(kit.tracery,m.edge,x,15,108.37,4.86,43-7*i,.36,ink,PI)
      p(kit.archivolt,m.edge,x,15,107.89,4.86,43-7*i,1.36,silver,PI)
    }
  }
  for(let i=0;i<=7;i++){
    const d=3.25+i*15.2
    p(rib,m.edge,0,51,d,1,1,1,silver)
    if(i<7){
      p(web,m.stone,0,51,d+7.6,1,1,1,slate)
      for(const s of sides)p(diagonal,m.edge,0,51,d+7.6,1,1,1,ivory,s<0?2*Math.atan2(7.6,26.6):0)
      p(kit.abacus,m.bronze,0,74,d+7.6,1.51,1.62,1.51,gold)
    }
    for(const s of sides){
      const x=26.6*s,r=-s*q
      p(kit.clusteredPier,m.edge,x,0,d,1.71,51,1.71,slate)
      for(const y of [0,1.66,20,22,50]){
        p(kit.abacus,m.edge,x,y,d,2.1,1,2.1,silver)
        p(kit.abacus,m.bronze,x,y+.78,d,2.16,.24,2.16,gold)
      }
      if(i===7)continue
      for(const [y,h] of [[0,19.45],[22,27.2]]){
        p(kit.spandrel,m.stone,x,y,d+7.6,6.76,h,1.58,steel,r)
        p(kit.archivolt,m.edge,x-s*.93,y,d+7.6,6.76,h,2.27,silver,r)
        p(kit.giltRib,m.bronze,x-s*1.07,y,d+7.6,6.76,h,.41,gold,r)
      }
      shell(kit.clusteredPier,m.edge,s*43,12,d,1.86,82,1.86,slate,-r)
      shell(kit.pinnacle,m.edge,s*43,94,d,2.15,18,2.15,silver,-r)
      shell(kit.ogive,m.ruby,s*42.73,25,d+7.6,4.64,49,.36,velvet,-r)
      p(kit.tracery,m.edge,s*43.31,25,d+7.6,4.64,49,.53,ink,-r)
      shell(kit.archivolt,m.edge,s*43.62,25,d+7.6,4.64,49,1.52,silver,-r)
      p(kit.giltRib,m.bronze,s*43.69,25,d+7.6,4.64,49,.27,gold,-r)
      p(kit.ogive,m.glass,s*41,13,d+7.6,5.47,36,.24,silver,r)
      p(kit.tracery,m.edge,s*40.64,13,d+7.6,5.47,36,.32,ink,r)
      p(kit.archivolt,m.edge,s*40.32,13,d+7.6,5.47,36,1.1,slate,r)
      p(cube,m.edge,x,23.67,d+7.6,.91,.46,15.2,silver)
      for(let j=1;j<=11;j++)p(drum,m.bronze,x,22.77,d+1.26*j,.104,1.57,.104,bronze,r)
      if(i===0)continue
      p(plane,m.cloth,x-2.29*s,14.1,d,3.49,12.1,1,0xffffff,r)
      p(cube,m.bronze,x-2.24*s,20.12,d,.17,.18,4.39,gold)
    }
  }
}

function aisle({kit,m,ground,plane,cube,drum,flame,cap,lanterns,layout},p){
  function block(x,d,r,h){
    layout.block(X-x,Z-d,r,r,h).layer=Y
  }
  layout.block(X,Z-4.29,9,1.08,1.26).layer=Y
  layout.block(X,Z-4.17,4.62,.99,5.6).layer=Y
  for(let i=0;i<14;i++){
    const d=7.05+7.6*i
    p(plane,ground.carpet,0,.022,d,4.52,7.6,1,0xffffff,0,-q)
    for(const s of sides){
      p(cube,ground.bronze,s*2.3,.024,d,.084,.019,7.6,gold)
      p(kit.star,ground.bronze,s*2.3,.044,d,.19,.52,.12,gold,0,-q)
      if(i%2)continue
      block(s*26.6,d-3.8,2.17,51)
      const x=3.8*s,z=d+3.8
      block(x,z,.59,2.67)
      p(kit.abacus,m.edge,x,0,z,.59,.35,.59,steel)
      p(kit.abacus,m.bronze,x,.32,z,.56,.17,.56,gold)
      p(drum,m.plain,x,.91,z,.23,.94,.23,ivory)
      p(flame,m.flame,x,1.57,z,.141,.35,.154,amber)
      p(kit.garnet,m.glow,x,1.02,z,.26,.85,.26,amber)
      for(const a of sides)for(const b of sides)
        p(cube,m.bronze,x+.33*a,1.24,z+.33*b,.068,1.62,.068,gold)
      p(cap,m.bronze,x,2.27,z,.66,.54,.66,gold,PI/8)
      p(kit.garnet,m.glow,x,2.45,z,.093,.32,.093,ruby)
      lanterns.push(V(X-x,Y+1.61,Z-z))
    }
  }
  for(const s of sides)block(s*26.6,109.65,2.17,51)
}

// A suspended armillary echoes the seven windows without taking space
// from the combat lane. The inlaid compass lies between two lamp pairs.
function armillary({kit,m,ground,ring,disc,plane,cube,drum},p){
  const d=48.85,y=21.16
  for(const s of sides){
    for(let i=0;i<12;i++){
      const z=14.65+i*7.6
      p(plane,ground.carpet,s*15.2,.013,z,2.56,7.61,1,0xe0bbcc,0,-q)
      for(const a of sides)p(cube,ground.bronze,s*15.2+a*1.31,.016,z,.086,.009,7.613,gold)
      p(kit.star,ground.bronze,s*15.2,.032,z,.404,1.21,.041,gold,0,-q)
    }
  }
  p(disc,ground.plain,0,.041,d,6.975,6.975,1,ink,0,-q)
  for(const r of [4.67,5.82,6.75])
    p(ring,ground.bronze,0,.055,d,r,r,.26,gold,0,-q)
  for(let k=0;k<28;k++){
    const a=k*PI/14,x=sin(a),z=cos(a)
    p(cube,ground.bronze,x*6.31,.061,d+z*6.31,.091,.015,k%7?.39:.921,ivory,a)
    if(k%2)continue
    p(kit.star,ground.bronze,5.25*x,.079,d+5.25*z,.26,.45,.03,gold,a,-q)
  }
  p(kit.star,ground.bronze,0,.069,d,3.62,4.64,.073,gold,0,-q)
  p(kit.star,ground.bronze,0,.084,d,3.52,3.52,.073,ivory,PI/4,-q)
  p(kit.crownMark,ground.bronze,0,.106,d-.801,1.46,1.81,.031,bronze,PI,-q)
  p(drum,m.bronze,0,51.51,d,.168,48.9,.168,bronze,0,0,0,140)
  for(const s of sides){
    p(ring,m.bronze,0,y,d,6.02,6.02,6.02,gold,s*.925,s*.37)
    p(kit.abacus,m.bronze,0,y+s*6-.28,d,.558,.56,.558,gold)
    p(kit.garnet,m.glow,0,y+s*6.73-.71,d,.407,1.472,.62,amber)
  }
  p(ring,m.bronze,0,y,d,6.72,6.72,6.72,ivory,0,-q)
  p(ring,m.bronze,0,y,d,5.58,5.58,5.58,bronze,0,-q)
  p(ring,m.bronze,0,y,d,4.36,4.36,4.36,gold,0,-.29)
  p(kit.garnet,m.glow,0,y-2.55,d,1.42,5.1,1.85,ruby)
  for(let k=0;k<14;k++){
    const a=k*PI/7,x=sin(a),z=cos(a)
    p(cube,m.bronze,x*6.13,y,d+z*6.13,.172,.154,1.16,gold,a)
    if(k%2)continue
    p(kit.garnet,m.glow,6.71*x,y-.39,d+6.71*z,.194,.877,.275,amber,a)
    p(kit.crownMark,m.bronze,6.69*x,y+.14,d+6.69*z,.683,1.386,.14,gold,a)
  }
}

// The roof and lantern stay on the old tower axis, south of the longer nave.
function diadem({kit,put,m,cube,cap,drum}){
  const z=-1238
  const roof=(g,mat,x,y,d,w,h,l,c,a=0,rz=0)=>put(g,mat,X+x,y,z+d,w,h,l,c,a,0,rz,570)
  roof(cube,m.edge,0,806,-18,87,3,113,silver)
  roof(cube,m.bronze,0,807.7,-18,87.5,.68,113.5,gold)
  for(const [a,b,w,t] of [[808,850,47,18.6],[850,876,18.6,18.2],[876,988,22,1.4]]){
    const g=new T.CylinderGeometry(t,w,b-a,8).rotateY(PI/8)
    roof(g,m.edge,0,(a+b)/2,0,1,1,1,a===850?slate:velvet)
    roof(drum,m.bronze,0,a,0,w+1,1.35,w+1,gold)
    for(let j=0;j<8;j++){
      const r=PI/8+j*PI/4,u=(t+w)/2
      roof(cube,m.bronze,u*cos(r),(a+b)/2,u*sin(r),Math.hypot(t-w,b-a),.68,.68,gold,-r,Math.atan2(b-a,t-w))
      if(a===850)roof(kit.ogive,m.glow,17.7*sin(r-PI/8),853,17.7*cos(r-PI/8),3.02,18,.76,amber,r-PI/8)
    }
  }
  for(const s of sides)for(const d of sides){
    for(const [r,y,h,w] of [[36,824,72+s*d*9,7],[20,858,59,5]]){
      roof(kit.clusteredPier,m.edge,s*r,804,d*r,w,y-804,w,slate)
      roof(drum,m.bronze,s*r,y,d*r,w*1.21,1.6,w*1.21,gold)
      roof(kit.pinnacle,m.edge,s*r,y,d*r,w*1.29,h,w*1.29,velvet)
      roof(cap,m.bronze,s*r,y+h,d*r,.9,12,.9,gold)
    }
  }
  roof(cap,m.bronze,0,998,0,3.1,20,3.1,gold)
  roof(kit.star,m.glow,0,1004.1,0,1.3,3.8,1.3,amber)
}

export function buildThrone(parts){
  const inside=front(parts.put,X,Y,Z,PI)
  const p=(g,m,x,y,z,w,h,d,c,a=0,b=0,r=0)=>inside(g,m,x,y,z,w,h,d,c,a,b,r,178)
  // Keep the outer masonry in range as long as the needle is visible.
  const shell=(g,m,x,y,z,w,h,d,c,a=0,b=0,r=0,far=570)=>inside(g,m,x,y,z,w,h,d,c,a,b,r,far)
  apse(parts,shell)
  throne(parts,p)
  gallery(parts,p,shell)
  aisle(parts,p)
  armillary(parts,p)
  diadem(parts)
}
