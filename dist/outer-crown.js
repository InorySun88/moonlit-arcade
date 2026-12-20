// Both districts share the two towers which stop the patrol path. The wall
// turns north here, carrying the masonry of the workshops out to the south.
import * as T from './vendor/three.js'
import {cos,sin,PI,V} from './geometry.js'
import {wallOffset} from './outer-wall-plan.js'
const iron=0x302f3a,slate=0x3d4350,lead=0x6d7183,quartz=0xe1dddb,bone=0xbeb7ad
const stone=0x969299,blue=0x28485b,plum=0x642c3c,brass=0xbf874d,gilt=0xe7ba6f
const gold=new T.Color(2.21,1.1,.42),ice=new T.Color(.42,1.18,1.87)
const sides=[-1,1],far=1160

export function towers({layout,m,kit,put,box,cube,disc,ring,cap,arch,lanterns}){
  const outside=layout.area.id===0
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
  const offset=outside?0:wallOffset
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
  const walk=outside?layout.walls:layout.parapet||[]
  if(!outside)for(const a of new Set(walk.map(e=>e.cell.zone))){
    const x=(a.v-46+(a.d-1)/2)*7.6,z=(1-a.u-(a.w-1)/2)*7.6
    box(x,a.height-1,z+offset,7.6*a.d,1.98,7.6*a.w,m.stone,lead,0,567)
  }
  for(const {cell:t,x,z,h,angle,nx,nz,other} of walk){
    if(t.id<488||t.id>511||other||t.id===501&&nx===1||t.id===509&&nx===-1)continue
    const p=stonework(x,z+offset,angle+PI)
    const east=t.v>46,n=Math.abs(2*t.u+3*t.v+nx+2*nz)
    const thin=t.zone.span||t.id===494
    const bottom=thin?h-2.68:Math.abs(x)<104&&z< -418?26:-33
    p(cube,m.stone,0,(h+bottom)*.5-.42,0,7.61,h-bottom,.87,stone,498)
    for(const y of [.49,1.54,2.39]){
      p(cube,m.edge,0,h-y,0,7.68,.296,1.29,y===1.54?slate:bone,339)
    }
    for(const a of sides){
      p(kit.counterfort,m.stone,a*2.41,h-3.93,.34,.46,3.57,1.09,lead,256)
      p(kit.abacus,m.edge,a*2.41,h-1.38,.71,.651,.97,.64,quartz,234)
    }
    if(!thin){
      const tall=h-bottom>38
      p(kit.counterfort,m.stone,3.12,bottom-.63,.65,.965,h-bottom,1.81,lead,463)
      if(tall){
        p(cube,m.trim,0,h-28,.21,7.65,.61,1.53,lead,394)
        p(kit.slit,m.plain,-.53,h-25,.52,1.46,17.71,.23,iron,404)
        p(kit.archivolt,m.edge,-.53,h-25,.78,1.47,17.71,.36,stone,264)
        for(const s of sides)p(kit.slit,m.glow,-.53+s*.5,h-24.54,.67,.312,11,.14,n%4?gold:ice,316)
      }else{
        // On the Avenue side the Stairs of Honour rise under this corbel.
        // Keep its upper seat fixed and the point above the walking surface.
        const drop=!outside&&layout.at(x+nx,z+offset+nz)?.id===59?4.47:8.93
        p(cap,m.edge,3.12,bottom+.465-drop/2,.91,1.76,drop,1.81,slate,381,0,PI)
        p(kit.ogive,m.trim,-.77,h-24,.52,1.44,18,.16,iron,247)
        p(kit.lancetHood,m.edge,-.77,h-14.6,.81,1.71,8.87,.41,east?bone:lead,245)
        p(kit.star,m.glow,-.77,h-15,.69,.667,1.31,.31,n%2?gold:ice,238)
      }
    }
    // The high sight lines are cut between the stone teeth. The middle
    // embrasure at the overlook is deliberately low enough to see the road.
    if([494,500,502,511].includes(t.id)&&nz<0)continue
    if(n%3!==0||t.zone.span){
      for(const s of sides){
        const u=2.54*s
        p(cube,m.stone,u,h+1.23,.09,1.64,1.1,.89,stone,161)
        p(cube,m.edge,u,h+1.784,.09,1.73,.162,.99,bone,163)
        p(cube,m.trim,u,h+1.39,-.371,.16,.64,.038,iron,74)
      }
    }else{
      p(kit.cornerShaft,m.stone,0,h+.1,.39,.665,2.87,.59,lead,236)
      p(kit.abacus,m.edge,0,h+2.72,.39,.749,.664,.745,bone,231)
      p(kit.pinnacle,m.edge,0,h+3.38,.39,.81,east?3.1:4.8,.81,slate,224)
      p(kit.escutcheon,m.bronze,0,h+1.53,-.183,.43,.83,.082,brass,84,PI)
      p(kit.garnet,m.glow,0,h+1.78,-.231,.103,.442,.09,east?ice:gold,95)
    }
  }
  function seal(p,y,west){
    const tint=west?gold:ice
    p(kit.ogive,m.plain,0,y+.21,.45,4.78,17.84,.24,0x171522,213)
    p(kit.giltRib,m.bronze,0,y+.05,.53,5.24,19.07,.24,brass,196)
    for(const s of sides){
      for(let i=0;i<4;i++){
        const u=s*(5.03+.378*i)
        p(kit.cornerShaft,m.edge,u,y,.45,.173,9.58,.247,i%2?bone:lead,156)
        p(kit.abacus,m.bronze,u,y+8.85,.45,.301,.556,.356,brass,157)
      }
      p(kit.pennon,m.cloth,s*9.37,y+1.16,.32,1.29,13.54,1.09,west?plum:blue,246)
      p(kit.star,m.bronze,s*9.37,y+9.41,.52,.93,1.41,.115,gilt,165)
      p(kit.lancetHood,m.edge,s*11.92,y+14.45,.44,3.25,8.11,.42,quartz,293)
      for(const j of [0,1,2]){
        const h=y+25.04+j*2.29
        p(cube,m.edge,s*(7.15-j*1.33),h,.91,15.45-2.61*j,.421,2.18,stone,403)
        p(kit.pinnacle,m.edge,s*(14.52-j*2.72),h+.19,1.44,.68,3.84,.69,bone,314)
      }
    }
    p(kit.lancetHood,m.edge,0,y+16.87,.619,7.61,8.89,.721,bone,339)
    p(kit.lancetHood,m.bronze,0,y+16.1,.679,7.31,8.44,.32,brass,229)
    p(kit.crownMark,m.bronze,0,y+22.81,1.36,2.79,2.51,.44,brass,281)
    for(const h of [y+.38,y+1.06,y+1.48]){
      p(cube,m.edge,0,h,.434,9.48,.47,.46,slate,121)
      p(cube,m.bronze,0,h+.22,.67,9.42,.072,.09,gilt,106)
    }
    if(west){
      // A funerary shield carried by two ranks of swept stone feathers.
      for(const s of sides)for(let i=0;i<7;i++){
        const a=-s*(.32+.136*i),u=s*(.83+.071*i),b=y+6.71-.58*i
        const d=7.18-.56*i
        p(s<0?kit.leftPinion:kit.pinion,m.edge,u,b,.682,.66,d,.53,i%2?lead:bone,185,0,0,a)
        p(s<0?kit.leftRachis:kit.rachis,m.bronze,u,b,.702,.66,d,.55,brass,133,0,0,a)
      }
      p(kit.escutcheon,m.bronze,0,y+3.28,1.12,2.06,6.84,.63,brass,199)
      p(kit.escutcheon,m.edge,0,y+3.77,1.22,1.84,6.11,.31,plum,198)
      p(kit.helm,m.bronze,0,y+7.16,1.37,.93,1.16,.61,brass,186)
      p(kit.cheek,m.edge,0,y+5.59,1.37,.949,1.12,.63,bone,162)
      p(kit.visorSlit,m.glow,0,y+7.03,1.45,.961,1.33,.67,gold,178)
      p(kit.garnet,m.bronze,0,y+6.47,2.47,.169,1.916,.236,gilt,177)
      for(const s of sides){
        for(let i=0;i<3;i++){
          const t=-s*(.153+.226*i),u=s*(.128+.253*i),b=y+8.07-.179*i
          p(s<0?kit.leftPinion:kit.pinion,m.plain,u,b,1.576,.571,3.61-.43*i,.46,plum,203,0,0,t)
          p(s<0?kit.leftRachis:kit.rachis,m.bronze,u,b,1.625,.571,3.61-.43*i,.47,gilt,206,0,0,t)
        }
        p(kit.thorn,m.bronze,s*3.21,y+10.97,s<0?.79:1.02,1.61,3.55,.218,brass,208,s<0?0:PI)
      }
      p(kit.moon,m.bronze,0,y+13.75,1.18,1.25,1.25,.61,gilt,212)
      p(kit.star,m.glow,.426,y+13.94,1.23,.37,.61,.19,gold,188)
    }else{
      // The eastern seal is a fixed astrolabe. Its pole points towards the dial.
      for(const r of [2.02,3.64,3.98]){
        p(ring,m.bronze,0,y+7.34,.978,r,r,.57,brass,217)
      }
      for(let i=0;i<24;i++){
        const a=i*PI/12
        p(cube,m.bronze,3.57*sin(a),y+7.34+3.57*cos(a),1.036,.148,i%3?.481:1.146,.18,gilt,139,0,0,-a)
        if(i%3===0)p(kit.star,m.glow,2.94*sin(a),y+7.34+2.94*cos(a),1.06,.148,.248,.089,tint,121,0,0,-a)
      }
      for(const s of sides){
        p(ring,m.bronze,0,y+7.34,1.16,3.08,1.22,.55,gilt,168,0,0,s*.74)
        p(kit.garnet,m.glow,0,y+6.57+4.92*s,.975,.35,1.68,.26,ice,147)
      }
      p(kit.moon,m.bronze,0,y+7.34,1.43,1.29,1.29,.96,gilt,198)
      p(kit.star,m.glow,.47,y+7.85,1.58,.676,.71,.264,ice,216)
    }
  }
  for(const side of sides){
    const west=side<0,x=west?-262.2:216.6
    const z=(west?-444.6:-459.8)+(outside?0:wallOffset)
    const y=west?76.16:67.2,top=west?139:108,c=west?plum:blue
    const radius=west?23:18,length=radius*2
    const p=stonework(x,z,-side*PI/2)
    p(cube,m.stone,0,top/2-36,-radius,length,top+72,length,stone)
    for(const h of [y-26,y-.44,y+28,top-2,top]){
      p(cube,m.edge,0,h,-radius,length+1.8,.863,length+1.8,bone)
      p(cube,m.bronze,0,h+.53,-radius,length+1,.226,length+1,brass,345)
    }
    // The blind lower arch is continuous masonry at the player's feet.
    if(outside){
      p(kit.ogive,m.trim,0,y,-.008,6.71,24,.42,iron,247)
      for(const [w,d,tint] of [[6.2,.211,slate],[5.72,.228,lead],[5.04,.244,iron]]){
        p(kit.ogive,m.plain,0,y,d,w,w*3.68,.28,tint,263)
        p(kit.archivolt,m.edge,0,y,d+.245,w,w*3.68,.34,bone,263)
      }
      p(kit.regalLight,m.stone,0,y,.427,4.91,18.14,.24,stone,214)
      seal(p,y,west)
      for(const i of [-2,-1,0,1,2]){
        const b=y+32.16-Math.abs(i)*1.68
        light(p,i*5.31,b,.16,1.81,top-b-4,west?gold:ice)
        p(kit.pinnacle,m.edge,i*5.31,top,.416,1.128,7.18,.966,bone,449)
      }
      layout.block(x,z,1.01,10,2).layer=y
      for(const s of sides){
        const u=s*7.69
        p(kit.clusteredPier,m.stone,u,y-2,.08,.82,30,.72,lead,394)
        p(kit.abacus,m.edge,u,y+21.18,.31,1.06,1.31,1.06,quartz,344)
        p(kit.pinnacle,m.bronze,u,y+22.47,.1,1.14,5.44,1.14,brass,319)
        for(const f of [.89,1.52,3.3,19.64,20.42])p(eight,m.bronze,u,y+f,0,.944,.162,.94,brass,96)
        p(kit.grilleSpike,m.bronze,4.02*s,y+.052,.55,1.41,4.25,1.41,brass,86)
        p(kit.garnet,m.glow,4.02*s,y+2.16,.541,.148,.744,.17,west?gold:ice,143)
        lanterns.push(V(x-side*.74,y+2.4,z+side*4.02*s))
        light(p,12.02*s,y+2.09,.13,2.18,18.61,west?gold:ice)
        if(west)light(p,5.02*s,y+34.74,.057,2.73,21.42)
      }
      for(const e of layout.walls)if(e.cell.id===(west?509:501)&&e.nx===side)e.block.top=top-y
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
