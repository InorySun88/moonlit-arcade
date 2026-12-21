import * as T from './vendor/three.js'
import {PI,sin,cos} from './geometry.js'

const sides=[-1,1],gold=0xffc56b,brass=0xd99545,bronze=0xa56434,patina=0x498a80
const steel=0x666462,gunmetal=0x383e49,basalt=0x766e68,black=0x201c22
const amber=new T.Color(4.85,1.76,.29)

export function avenueMonuments({kit,m,put,drum}){
  const metal=m.bronze,stone=m.edge
  // A local +Z faces the observer. Local YXZ rotations match castle.put.
  function mount(x,z,yaw,range){
    return (g,mat,u,y,v,w,h=w,d=w,c,r=0,rx=0,rz=0,far=range)=>
      put(g,mat,x+u*cos(yaw)+v*sin(yaw),y,z-u*sin(yaw)+v*cos(yaw),w,h,d,c,yaw+r,rx,rz,far)
  }

  // One seal for the plinths and breastplates.
  // The fan folds over the two slopes of the breastplate.
  function seal(part,y,z,w,h,fold=0,face=1){
    for(const s of sides)for(let i=0;i<6;i++){
      const end=w*(.416+.115*i),height=h*(-.668+.218*i)
      part(kit.sunRay,metal,0,y,z+face*i*.008,Math.hypot(end,height),h*1.175,h,
        [brass,gold,bronze,gold,patina,brass][i],(s===1?0:PI)+s*face*fold,0,Math.atan2(height,end))
    }
    const r=face===1?0:PI
    part(kit.sun,metal,0,y,z+.109*face,h*1.346,h,h,gold,r)
    part(drum,metal,0,y,z+.15*face,.318*h,.122*h,.318*h,bronze,r,PI/2)
    part(drum,metal,0,y,z+.211*face,.253*h,.096*h,.253*h,gold,r,PI/2)
  }

  function guardian(side){
    const x=8.82*side,z=-91.2,yaw=-side*1.015
    const base=mount(x,z,0,122),body=mount(x,z,yaw,122)
    for(const [y,w,h,c] of [[-.11,4.5,.58,basalt],[.45,4.32,.15,brass],[.58,4.17,1.51,basalt],
      [2.08,4.24,.11,gold],[2.18,4.16,.35,basalt],[2.52,3.79,.36,basalt],[2.87,3.55,.066,brass],[2.93,3.51,.11,basalt]]){
      base(kit.plinth,c===basalt?stone:metal,0,y,0,w,h,w,c)
    }
    for(const r of [0,PI/2,PI,-PI/2]){
      const face=mount(x,z,r,87)
      seal(face,1.38,4.213,2.06,.735)
      for(const s of sides){
        face(kit.slab,metal,2.59*s,1.365,4.143,.46,1.63,.32,bronze)
        face(kit.slab,metal,2.59*s,1.365,4.312,.22,1.44,.036,patina)
        face(kit.sun,metal,2.59*s,1.365,4.373,.12,.55,.5,gold)
      }
    }
    // Tapered barrel underneath two overlapping lames and a flared gorget.
    body(kit.cuirass,metal,0,3.02,0,1,1,1,patina)
    body(kit.binding,metal,0,3.13,.135,2.072,.14,1.681,brass)
    body(kit.fauld,metal,0,4.49,0,1,1,1,steel)
    body(kit.binding,metal,0,4.476,.147,1.877,.11,1.69,bronze)
    body(kit.breastplate,metal,0,5.81,0,1,1,1,0x626563)
    body(kit.binding,metal,0,5.824,.152,2.025,.11,1.87,brass)
    body(kit.gorget,metal,0,8.14,0,1,1,1,patina)
    body(kit.binding,metal,0,8.184,.117,1.862,.135,1.69,brass)
    body(kit.binding,metal,0,9.269,.035,1.5,.118,1.327,gold)
    body(kit.gorget,metal,0,9,-.125,.681,1.973,.702,0x434743)
    body(kit.binding,metal,0,10.412,-.106,.99,.087,.931,bronze)
    body(kit.keel,metal,0,3.022,0,1,1,1,brass)
    body(kit.keel,metal,0,3.022,.033,.38,1,1,gold)
    seal(body,7.188,2.39,2.64,1.18,.39)

    // Rolled shoulders, round pivots and the crown's raised central comb.
    for(const s of sides){
      for(const [y,u,k,c] of [[6.18,2.87,.94,gunmetal],[6.85,2.79,1,patina]]){
        body(kit.pauldron,metal,s*u,y,0,k,k,k,c,0,0,s*.314)
        body(kit.binding,metal,s*(u+.007),y-.023,0,k*1.356,.122,k*1.671,brass,0,0,s*.314)
        body(kit.binding,metal,s*(u+.018),y-.055,0,k*1.244,.069,k*1.55,gunmetal,0,0,s*.314)
      }
      body(drum,metal,s*2.718,7.876,1.422,.596,.224,.596,bronze,0,PI/2)
      body(drum,metal,s*2.718,7.876,1.57,.5,.13,.5,patina,0,PI/2)
      body(kit.sun,metal,s*2.718,7.876,1.67,.586,.56,.62,gold)
      body(drum,metal,s*1.154,11.406,.157,.287,.226,.287,brass,s*PI/2,PI/2)
      body(drum,metal,s*1.282,11.406,.157,.186,.111,.186,bronze,s*PI/2,PI/2)
      body(drum,metal,s*.982,10.665,.127,.134,.125,.134,bronze,s*PI/2,PI/2)
    }
    body(kit.helm,metal,0,11.564,0,1,1,1,steel)
    body(kit.binding,metal,0,11.554,.112,1.366,.101,1.6,brass)
    body(kit.crest,metal,0,11.638,0,1.074,1.089,1,brass,PI/2)
    body(kit.crest,metal,0,11.609,0,1.017,1.018,1.19,gunmetal,PI/2)
    body(kit.cheek,metal,0,10,0,1,1,1,0x625d5a)
    body(kit.visorLip,metal,0,10,0,1,1,1,brass)
    body(kit.visorSlit,metal,0,11.395,.005,1.085,1.3,1.01,black)
    body(kit.visorSlit,m.glow,0,11.41,.075,1.06,.89,1.006,amber)

    // Blade tips face out over the water. Each has a bronze perimeter, a
    // recessed verdigris face and its own raised central quill.
    const fan=mount(x+side*1.133,z+2.723,-side*.14,122)
    const blade=side===1?kit.pinion:kit.leftPinion,quill=side===1?kit.rachis:kit.leftRachis
    const inlay=side===1?kit.pinionFace:kit.leftPinionFace
    for(let i=0;i<5;i++){
      const a=-side*(.448+i*.273),len=[9.92,9.078,8.236,7.221,6.12][i],w=1.24-i*.054
      const depth=-i*.119
      fan(blade,metal,0,8.008,depth,w,len,1.68,brass,0,0,a)
      fan(inlay,metal,0,8.008,depth+.064,w,len,1.68,i%2?0x558f84:0x40776c,0,0,a)
      fan(quill,metal,0,8.008,depth+.052,w,len,1.68,gold,0,0,a)
    }
    fan(drum,metal,0,8.008,.368,.825,.365,.825,bronze,0,PI/2)
    fan(drum,metal,0,8.008,.574,.747,.1,.747,patina,0,PI/2)
    fan(kit.sun,metal,0,8.008,.694,.773,.844,1,gold)
    fan(drum,metal,0,8.008,.773,.234,.18,.234,gold,0,PI/2)
  }

  for(const side of sides)guardian(side)
}
