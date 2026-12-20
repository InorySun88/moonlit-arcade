// Both districts share the two towers which stop the patrol path. The wall
// turns north here, carrying the masonry of the workshops out to the south.
import * as T from './vendor/three.js'
import {cos,sin,PI} from './geometry.js'
import {wallOffset} from './outer-wall-plan.js'
const iron=0x302f3a,slate=0x3d4350,lead=0x6d7183,quartz=0xe1dddb,bone=0xbeb7ad
const stone=0x969299,blue=0x28485b,plum=0x642c3c,brass=0xbf874d,gilt=0xe7ba6f
const gold=new T.Color(2.21,1.1,.42),ice=new T.Color(.42,1.18,1.87)
const sides=[-1,1],far=1160

export function towers({m,kit,put,box,cube,cap,arch}){
  const eight=new T.CylinderGeometry(1,1,1,8).rotateY(PI/8)
  const tent=new T.ConeGeometry(1,1,4).rotateY(PI/4)
  const stonework=(x,z,a=0)=>{
    const ca=cos(a),sa=sin(a)
    return (g,mat,u,y,v,w,h,d,c,range=far,r=0,rx=0,rz=0)=>
      put(g,mat,x+u*ca+v*sa,y,z-u*sa+v*ca,w,h,d,c,a+r,rx,rz,range)
  }
  function light(p,x,y,z,w,h,tint=gold){
    p(kit.ogive,m.plain,x,y,z,w,h,.35,iron,765)
    p(kit.archivolt,m.stone,x,y,z+.36,w*1.04,h,.49,bone,541)
    p(kit.giltRib,m.bronze,x,y,z+.42,w*1.04,h,.11,gilt,268)
    for(const side of sides)p(kit.slit,m.glow,x+side*.316*w,y+.084*h,z+.034,w*.164,.59*h,.09,tint,763)
    p(kit.trefoil,m.glow,x,y,z+.049,w,h,.052,tint,549)
    p(cube,m.trim,x,y,z,w*2.51,.41,1.12,quartz,384)
  }
  function needle(p,x,z,h,r,height,clad,foot=-42){
    p(eight,m.stone,x,(h+foot)*.5,z,r,h-foot,r,lead)
    for(const y of [h-.42,h-3.22,h-r*2.82]){
      p(eight,m.edge,x,y,z,r*1.08,.72,r*1.08,bone)
      p(eight,m.bronze,x,y-.48,z,r*1.06,.23,r*1.06,brass,314)
    }
    p(cap,m.edge,x,h+.5*height,z,r*1.13,height,r*1.13,clad,far,PI/8)
    for(let k=0;k<8;k++){
      const a=k*PI/4,dx=sin(a),dz=cos(a)
      p(kit.slit,m.glow,x+r*.931*dx,h-2.54*r,z+r*.931*dz,.185*r,1.39*r,.124,gold,675,a)
      const u=x+r*sin(a+PI/8),v=z+r*cos(a+PI/8)
      p(kit.pinnacle,m.edge,u,h,v,r*.21,r*2.06,r*.21,slate,681)
      p(kit.clusteredPier,m.edge,u,foot,v,r*.13,h-foot,r*.13,bone,526)
    }
    p(kit.spire,m.bronze,x,h+height-.5,z,r*.37,r*.55,r*.37,gilt,716)
  }
  // Open arches carry the wall above the lift and the Avenue's lower roofs.
  // At the gate the lintel is higher so the nave remains visible through it.
  const offset=wallOffset
  for(const [u,v,y,w] of [[0,-440.8,58.24,11.4],[-22.8,-440.8,58.24,11.4],
    [38,-440.8,58.24,26.6],[-87.4,-448.4,58.24,22.8],
    [133,-471.2,67.2,22.8],[-209,-440.8,70.56,22.8]]){
    const rise=u?Math.min(w*.81,17):12
    for(const side of sides){
      const p=stonework(u,v+side*(u?3.8:11.4)+offset,side<0?PI:0)
      p(kit.spandrel,m.stone,0,y-1.07*rise,0,w,rise,4.26,lead,604)
      p(arch,m.edge,0,y-rise-1.86,.15,w/3.34,rise/4.2,2.64,bone,440)
      for(const s of sides){
        const x=s*(w+.12)
        p(kit.clusteredPier,m.stone,x,27,.16,1.15,y-27,1.46,lead,502)
        p(kit.abacus,m.edge,x,y-rise-3.21,.34,1.28,1.61,1.38,quartz,372)
        p(cap,m.edge,x,23,.16,1.69,8.14,1.71,slate,353,0,PI)
      }
      p(kit.escutcheon,m.bronze,0,y-3.13,.92,1.15,2.37,.34,brass,311)
      p(kit.sun,m.glow,0,y-1.93,1.096,.62,.81,.27,ice,323)
    }
  }
  for(const side of sides){
    const west=side<0,x=west?-262.2:216.6
    const z=(west?-444.6:-459.8)+wallOffset
    const y=west?76.16:67.2,top=west?139:108,c=west?plum:blue
    const radius=west?23:18,length=radius*2
    const p=stonework(x,z,-side*PI/2)
    p(cube,m.stone,0,top/2-36,-radius,length,top+72,length,stone)
    for(const h of [y-26,y-.44,y+28,top-2,top]){
      p(cube,m.edge,0,h,-radius,length+1.8,.863,length+1.8,bone)
      p(cube,m.bronze,0,h+.53,-radius,length+1,.226,length+1,brass,345)
    }
    for(const s of sides){
      const b=stonework(x+side*radius,z+radius*s,s===1?0:PI)
      for(const k of [-1,0,1]){
        const u=k*radius*.56
        light(b,u,y+4,.117,2.56,18.79,west?gold:ice)
        light(b,u,y-22,.117,2.32,15.52)
        if(west)light(b,u,top-27,.117,2.94,20.11)
      }
      for(const f of sides){
        const u=radius*.82*f
        b(kit.counterfort,m.stone,u,-13,0,2.03,top+13,4.06,lead)
        b(kit.pinnacle,m.edge,u,top,1,2.16,23,2.16,bone,892)
      }
    }
    p(tent,m.edge,0,top+11,-radius,radius*1.52,22,radius*1.52,c)
    needle(p,0,-radius,top+22,radius*.57,west?34:20,c,top)
    for(const s of sides)for(const d of sides){
      needle(p,s*(radius-.73),d===1?-3.8:-length+1,top+(d===side?4.6:0),4.88,west?27.3:24,slate)
    }
    // Return north in steps. The wall ends in the lower court buildings,
    // never in a rectangular route around the outer district.
    for(let i=0;i<4;i++){
      const u=x+side*(radius+6+i*4),v=z-radius-19-39*i,H=top-47-i*8+(i%2)*22
      box(u,(H-62)/2,v,32,H+62,40,m.stone,stone,0,far)
      put(tent,m.edge,u,H+8,v,23.5,16,29,c,0,0,0,far)
      for(const t of [H,H-2.3,H-29])box(u,t,v,33.6,1.47,41,m.edge,bone,0,far)
      const face=stonework(u-side*16,v,-side*PI/2)
      for(let k=-2;k<=2;k++)light(face,7.34*k,H-23,.05,2.04,17,i%2?ice:gold)
      for(const s of sides)needle(face,16*s,-.31,H+2.67,3.12,15.42,c)
    }
  }
}
