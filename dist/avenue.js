import {furnishAvenue} from './avenue-fittings.js'
import {marquetry} from './avenue-inlay.js'
import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,tube} from './geometry.js'
import {span} from './area.js'
import {halls as indoor,ribBridges} from './avenue-plan.js'
import {gaol,gaolHalls} from './avenue-gaol.js'
import {belfry} from './avenue-belfry.js'
import {redoubt} from './avenue-redoubt.js'
import {winch} from './avenue-winch.js'
import {ossuary} from './avenue-ossuary.js'
import {avenueFoundations} from './avenue-foundations.js'
import {escapement} from './avenue-escapement.js'
import {procession} from './avenue-procession.js'
import {skyline} from './avenue-skyline.js'
import {avenueMonuments} from './avenue-monuments.js'
import {siege} from './avenue-siege.js'

const crypt=tile=>tile?.id>=193&&tile.id<=220
const sides=[-1,1],jade=0x325153,brass=0xe8ae60,bone=0xe0d6b8,rock=0xada9a2,ink=0x464550
const barracks=new Set([75,82,86,119,124,128,134,140,144,260,265])
const bronze=0x936333,patina=0x307669,coal=0x303236,wood=0x654236
const fire=new T.Color(3.13,1.13,.26),gold=new T.Color(1.8,.81,.24)


function pavement({put,plane,disc,m,box,kit,lanterns}){
  const band=new T.RingGeometry(.957,1,96)
  const ray=new T.ShapeGeometry(new T.Shape().moveTo(0,1).lineTo(1,0).lineTo(0,.19).lineTo(-1,0).closePath())
  const flat=(geo,mat,x,z,w,h,c,y,r=0)=>put(geo,mat,x,y,z,w,h,1,c,r,-PI/2,0,94)
  function line(x,z,w,d,r=0){
    flat(plane,m.edge,x,z,w,d,jade,.009,r)
    for(const s of sides)flat(plane,m.bronze,x+s*w*.51*cos(r),z-s*w*.51*sin(r),.086,d,brass,.018,r)
  }
  function lamp(x,z,r=0){
    flat(plane,m.edge,x,z,.83,.83,ink,.016,r+PI/4)
    flat(plane,m.bronze,x,z,.55,.55,brass,.022,r+PI/4)
    flat(plane,m.glow,x,z,.34,.34,fire,.029,r+PI/4)
    lanterns.push(V(x,.43,z))
  }
  for(const s of sides){
    for(const [a,b] of [[11.4,-44.65],[-61.75,-117.8]])for(const x of [3.58,10.26])
      line(s*x,(a+b)/2,x>4?.23:1.03,a-b)
    for(const k of sides)line(44*s,-53.2+3.58*k,.84,70.4,PI/2)
    for(let j=2;j<10;j++)lamp(7.6*j*s,-53.2)
    line(-76+2.92*s,-75.78,.43,44.47)
    // West points to a crown, east to the clock.
    const x=s*7.6
    flat(disc,m.edge,x,0,2.15,2.15,jade,.014)
    for(const k of [1.83,2.06])flat(band,m.bronze,x,0,k,k,brass,.024)
    if(s<0){
      flat(plane,m.bronze,x,.74,2.12,.26,brass,.028)
      for(const j of [-1,0,1])flat(ray,m.bronze,x+j*.72,.69,.42,j?1.37:1.86,brass,.03,-j*.28)
    }else{
      for(let n=0;n<12;n++){
        const a=tau*n/12
        flat(plane,m.bronze,x+sin(a)*1.52,cos(a)*1.52,.105,.3,brass,.032,a)
      }
      for(const a of [.28,-1.09])flat(ray,m.bronze,x,0,.207,1.42,brass,.033,a)
    }
  }
  for(let j=-1;j<16;j++)if(Math.abs(j-7)>1)lamp(0,-7.6*j)
  for(let j=8;j<13;j++)lamp(-76,-7.6*j)
  const z=-53.2
  flat(disc,m.edge,0,z,9.16,9.16,jade,.018)
  flat(disc,m.edge,0,z,7.5,7.5,ink,.021)
  for(const r of [9.04,8.59,7.4,5.31,2.08])flat(band,m.bronze,0,z,r,r,brass,.025)
  for(let i=0;i<48;i++){
    const a=i*tau/48
    flat(plane,m.bronze,sin(a)*7.94,z+cos(a)*7.94,i%3?.07:.16,i%3?.41:.77,brass,.03,a)
    if(i%3===0)flat(ray,m.bronze,0,z,i%6?.44:.97,i%6?4.32:i===0?9.01:i%12?5.8:7.38,brass,.035,a)
    if(i%6===0)flat(ray,m.glow,0,z,.127,5.18,gold,.04,a)
  }
  flat(disc,m.bronze,0,z,1.39,1.39,bronze,.041)
  flat(band,m.glow,0,z,1.28,1.28,fire,.043)
  put(kit.star,m.bronze,0,.057,z,1.15,.039,1.15,brass,0,0,0,63)
  // Shallow basins sit below the walking surface. The west drawbridge crosses one.
  for(const s of sides){
    const x=s*15.2
    flat(plane,m.floor,x,-15.2,7.6,22.8,0x477979,-.24)
    for(const k of sides){
      box(x+3.59*k,-.32,-15.2,.43,.71,22.8,m.edge,bone)
      box(x,-.28,-15.2+k*11.22,7.6,.61,.37,m.edge,bone)
    }
    for(let i=-2;i<=2;i++)box(x,-.29,-15.2+3.58*i,6.9,.035,.116,m.bronze,brass)
  }
}

function boundaries({layout,fitted,kit,put,m,box,arch,plane,drum,cap,ring,lanterns}){
  // Paired lancets face the room. On shared walls the street gets its own reveal.
  function bay(x,y,z,r,west,inside,display=false,room){
    const reach=room?8+6.14*Math.max(room.w,room.d):Infinity
    const c=cos(r),s=sin(r)
    const relief=(g,mat,u,h,v,w,b,d,color,ry=0)=>{
      // Keep the lit silhouette across the hall, then add leadwork and carved
      // capitals at walking distance. Distant skyline copies retain their range.
      const far=!fitted?74:g===kit.ogive?43:g===kit.archivolt?31:g===kit.clusteredPier?26:17
      put(g,mat,x+c*u+s*v,y+h,z-s*u+c*v,w,b,d,color,r+ry,0,0,Math.min(far,reach))
    }
    if(display){
      // Narrow windows light the flanks, clear of the rack in the central bay.
      for(const sign of sides){
        const u=sign*2.384
        relief(kit.ogive,west?m.ruby:m.glass,u,1.361,.352,.742,3.863,.039,bone)
        relief(kit.archivolt,m.edge,u,1.361,.459,.758,3.863,.14,rock)
        relief(kit.tracery,m.edge,u,1.361,.409,.738,3.832,.07,coal)
        relief(kit.giltRib,m.bronze,u,1.361,.477,.747,3.844,.041,brass)
        relief(kit.clusteredPier,m.edge,sign*3.476,0,.351,.199,5.74,.155,rock)
        relief(kit.abacus,m.edge,sign*3.476,4.872,.391,.292,.47,.259,bone)
      }
      return
    }
    for(const sign of sides){
      const u=sign*1.77
      relief(kit.ogive,west?m.ruby:m.glass,u,1.03,.343,.981,3.89,.038,bone)
      relief(kit.archivolt,m.edge,u,1.03,.467,.998,3.89,.166,rock)
      relief(kit.tracery,m.edge,u,1.03,.413,.97,3.84,.097,ink)
      relief(kit.trefoil,m.glow,u,1.03,.387,.97,3.84,.026,west?amberLight:0x6f8792)
      relief(kit.lancetHood,m.bronze,u,4.02,.496,1.23,1.25,.146,brass)
    }
    if(inside)relief(kit.flyer,m.edge,-.12,3.49,.41,2.21,2.48,.24,rock,-PI/2)
    for(const u of [-3.53,0,3.53]){
      relief(kit.clusteredPier,m.edge,u,0,.366,.214,5.71,.214,rock)
      relief(kit.abacus,m.edge,u,5.18,.369,.332,.52,.332,bone)
    }
    box(x+s*.39,y+.87,z+c*.39,7.61,.17,.41,m.edge,bone,r,81)
  }
  function post(x,y,z,w,h,r,lit=false){
    box(x,y+h*.48,z,w*.86,h,.91*w,m.edge,rock,r,66)
    for(const k of [.14,h-.1])box(x,y+k,z,w+.07,.19,w+.079,m.edge,bone,r,68)
    box(x,y+h-.25,z,w,.066,w,m.bronze,brass,r,52)
    if(lit){
      put(drum,m.bronze,x,y+h+.15,z,w*.38,.32,w*.38,bronze,r)
      put(drum,m.glow,x,y+h+.52,z,w*.23,.5,w*.23,fire,r,0,0,80)
      put(cap,m.bronze,x,y+h+.96,z,w*.48,.55,w*.48,patina,r)
      lanterns.push(V(x,y+h+.64,z))
    }
  }
  for(const e of layout.walls){
    const {x,z,h,cell,other,port,exit,base,angle:r,nx,nz}=e
    if((cell.id===192&&other?.id===143||cell.id===143&&other?.id===192)&&Math.abs(z+592.8)<.1)continue
    if(crypt(cell)||crypt(other)||e.shortcut||cell.bridgeGate||other?.bridgeGate)continue
    const inner=indoor.has(cell.id),outer=other&&indoor.has(other.id)
    const dx=cos(r),dz=-sin(r)
    if(!cell.overpass&&(!other||h>base)){
      const bottom=other?base-.51:ribBridges.has(cell.id)?h-1.78:cell.id===167||cell.id===168?h-6.02:Math.min(-12,h-12)
      box(x,(h+bottom)*.5-.22,z,span+.007,h-bottom-.38,.72,m.stone,rock,r,1110)
      box(x,h-.32,z,span,.44,.92,m.edge,ink,r,101)
    }
    if(port||exit){
      if(port?.room===68)continue
      if(port&&port.room!==0){
        for(const s of sides)post(x+s*4.35,h,z,.84,.96,r,true)
        put(ring,m.glow,x,h+.024,z+1.36,1.68,1.68,.78,gold,0,-PI/2)
        continue
      }
      for(const s of sides){
        const a=x+2.97*s*dx,b=z+2.97*s*dz
        post(a,h,b,port?1.22:.78,port?5.56:1.15,r,true)
        if(port){
          put(cap,m.edge,a,h+7.15,b,.92,3.48,.92,jade,r)
          put(kit.spire,m.bronze,a,h+8.64,b,.62,1.24,.62,brass,r)
        }
      }
      if(port){
        put(arch,m.edge,x,h+3.62,z,.864,.99,1.2,bone,r,0,0,112)
        put(arch,m.bronze,x,h+3.62,z,.796,.95,1.28,bronze,r,0,0,76)
        for(const s of sides)box(x+s*2.55*dx,h+1.89,z+s*2.55*dz,.19,3.76,.46,m.glow,gold,r)
        put(ring,m.glow,x-nx*1.36,h+.025,z-nz*1.36,1.68,1.68,.78,gold,0,-PI/2)
      }
      continue
    }
    if(inner||outer){
      const top=6.13+Math.max(inner?cell.h:base,outer?other.h:base)
      const side=inner?-1:1
      const u=x+side*nx*.365,v=z+side*nz*.365
      box(x,(top+base)/2,z,span+.02,top-base,.62,m.stone,rock,r,1110)
      for(const k of [base+.22,top-.46,top-.1])box(x,k,z,span,.25,.79,m.edge,bone,r,64)
      const hall=inner?cell:other
      if(fitted){
        if(inner)bay(x,cell.h,z,r,cell.x<0,true,fitted(e,cell),cell.zone)
        if(outer)bay(x,other.h,z,r+PI,other.x<0,true,fitted(e,other),other.zone)
        if(!inner||!outer){
          const a=inner?r:r+PI
          if(other&&h===base)bay(x,top-6.13,z,a+PI,hall.x<0,false)
          if(!other)box(x+nx*.36,top-3.19,z+nz*.36,1.52,3.34,.106,m.edge,ink,r,87)
        }
        continue
      }
      if(barracks.has(hall.id)){
        const a=inner?r:r+PI
        bay(x,top-6.13,z,a,hall.x<0,true)
        if(other&&h===base)bay(x,top-6.13,z,a+PI,hall.x<0,false)
        if(!other)box(x+nx*.36,top-3.19,z+nz*.36,1.52,3.34,.106,m.edge,ink,r,87)
        continue
      }
      // Slit embrasures and inset bronze jambs give exterior and interior faces depth.
      for(const s of sides){
        const a=u+dx*s*1.79,b=v+dz*s*1.79
        box(a,top-3.14,b,1.26,3.7,.21,m.edge,ink,r,57)
        for(const j of sides)box(a+dx*.22*j,top-3.1,b+dz*.22*j,.18,2.97,.25,m.glow,amberLight,r,57)
        put(arch,m.edge,a,top-1.55,b,.19,.23,.37,bone,r)
      }
      if(!other){
        box(x+nx*.37,top-2.99,z+nz*.37,1.41,3.53,.23,m.edge,coal,r,87)
        for(const s of sides)box(x+nx*.54+dx*s*.25,top-3.05,z+nz*.54+dz*s*.25,.17,3,.19,m.glow,amberLight,r,87)
      }
      continue
    }
    const canal=h===0&&Math.abs(Math.abs(x)-11.4)<.02&&z<=-7&&z>=-23
    const low=canal||cell.id===107&&nx<0||cell.id===172&&nz!==0||h===0&&!other&&Math.abs(x)<=26.61
    const y=low?.31:1.03
    box(x,h+y*.46,z,span,y*.87,.56,m.stone,rock,r,67)
    box(x,h+y-.033,z,span,.118,.7,m.edge,bone,r,79)
    box(x,h+y+.034,z,span,.034,.41,m.bronze,bronze,r,49)
    const n=cell.u+cell.v
    if(!other||h>base)post(x,h,z,.67,low?.44:1.18,r,n%2===0)
    if(h>7&&!low&&!other)for(const s of sides)box(x+dx*s*2.4,h+1.28,z+dz*s*2.4,1.43,.54,.68,m.stone,rock,r,85)
  }
  for(const {x,z,h,base,angle:r,cell,other,stair} of layout.arches){
    if(crypt(cell)||crypt(other))continue
    const enclosed=indoor.has(cell.id)||indoor.has(other.id)
    if(!h&&!enclosed)continue
    const floor=stair?(h+base)*.5:h
    for(const s of sides){
      const a=x+cos(r)*s*2.985,b=z-sin(r)*s*2.985
      post(a,floor,b,enclosed?1.03:.82,enclosed?3.66:1.11,r,!enclosed)
      if(enclosed)box(a,floor+1.69,b,1.57,3.36,.69,m.stone,rock,r)
    }
    if(enclosed){
      // Prison doors have a separate carved surround and stepped lintel.
      if(!gaolHalls.includes(cell.id)&&!gaolHalls.includes(other.id)){
        put(kit.spandrel,m.stone,x+sin(r)*.35,floor,z+cos(r)*.35,2.55,5.72,.7,rock,r,0,0,179)
        // The spandrel spans 6.12 m of the 7.6 m bay. Carry the jambs to the lintel.
        for(const s of sides)box(x+cos(r)*s*3.42,floor+3,z-sin(r)*s*3.42,.8,6,.68,m.stone,rock,r,179)
        const ceiling=Math.max(indoor.has(cell.id)?cell.h:base,indoor.has(other.id)?other.h:base)+6.16
        if(ceiling>floor+6.31)box(x,(ceiling+floor+6)*.5,z,7.61,ceiling-floor-6,.69,m.stone,rock,r,182)
      }
      put(arch,m.edge,x,floor+3.03,z,.756,.724,.98,bone,r,0,0,60)
      put(arch,m.bronze,x,floor+3.01,z,.697,.67,1,brass,r,0,0,56)
      box(x,floor+5.99,z,7.6,.52,.81,m.edge,coal,r)
    }
  }
}
const amberLight=new T.Color(.79,.35,.105)

// Interlocking roof ridges and cross-beams follow the actual footprints. The
// carriage house and lockhouses have notched plans, so build those bay by bay.
function buildings({layout,put,m,kit,cap,drum,cube,box,arch,plane,lanterns,fitted}){
  const rib=fitted&&tube([[-5.27,3.91,0],[-4.48,4.73,0],[-2.54,5.29,0],[0,5.74,0],[2.54,5.29,0],[4.48,4.73,0],[5.27,3.91,0]],.128,5,10)
  const gable=new T.Shape().moveTo(-.5,0).lineTo(.5,0).lineTo(0,1).closePath()
  const roof=new T.ExtrudeGeometry(gable,{depth:1,bevelEnabled:false}).translate(0,0,-.5)
  const hip=new T.ConeGeometry(1,1,4).rotateY(PI/4)
  for(const id of indoor){
    const zone=layout.zones.get(id),{cells,height:h,w,d}=zone
    if(h<0)continue
    const eave=h+6.16,west=cells[0].x<0
    const exposed=fitted&&(id===182||id===299)
    const tint=fitted&&id===36?0x958099:exposed?west?0x816379:0x57868b:west?0x473645:0x245558
    for(const t of cells){
      const {x,z}=t
      box(x,eave,z,span,.38,span,m.edge,ink,0,98)
      if(rib){
        for(const s of sides)put(rib,m.edge,x,h,z,1,1,1,bone,s*PI/4,0,0,23)
        put(drum,m.bronze,x,eave-.546,z,.496,.298,.496,bronze,0,0,0,23)
        put(kit.sun,m.bronze,x,eave-.701,z,.427,.427,.113,brass,0,PI/2,0,22)
      }
      for(const sign of sides){
        box(x,eave-.31,z+sign*2.54,span,.39,.29,m.edge,wood)
        box(x+sign*2.19,eave-.53,z,.31,.34,span,m.edge,wood)
        if((t.u+t.v)%2===0)put(kit.chain,m.bronze,x,eave-.74,z+sign*.55,.87,1.62,.93,brass)
      }
      if((t.u+t.v)%2===0){
        put(drum,m.bronze,x,eave-1.19,z,.51,.25,.51,bronze)
        put(drum,m.glow,x,eave-1.39,z,.38,.22,.38,fire)
        lanterns.push(V(x,eave-1.67,z))
      }
      if(cells.length!==w*d){
        put(hip,m.edge,x,eave+1.84,z,5.49,3.76,5.49,tint,0,0,0,1110)
        put(kit.spire,m.bronze,x,eave+3.51,z,.64,1.91,.64,brass)
      }
    }
    if(cells.length===w*d){
      const x=cells[0].x+span*(d-1)/2,z=cells[0].z-span*(w-1)/2
      const a=Math.min(w,d)*span+.43,b=Math.max(w,d)*span+.39
      const r=w<d?PI/2:0,h=a*.41
      put(roof,m.edge,x,eave,z,a,h,b,tint,r,0,0,1110)
      box(x,eave+h,z,.3,.24,b+.44,m.bronze,bronze,r,94)
      for(let j=0;j<=Math.ceil(b/3.87);j++){
        const k=b*(j/Math.ceil(b/3.87)-.5)
        const px=x+k*sin(r),pz=z+k*cos(r)
        for(const s of sides){
          put(cube,m.edge,px+s*a*.25*cos(r),eave+h*.5,pz-s*a*.25*sin(r),Math.hypot(a*.5,h)+.18,.22,.26,rock,r,0,-s*Math.atan2(h,a*.5),96)
        }
        if(Math.abs(k)>b*.49)put(kit.spire,m.bronze,px,eave+h,pz,.7,1.86,.7,brass,0,0,0,101)
      }
      if(fitted&&id===36){
        // From the observatory the west slope fills the gap between the two
        // towers. Lay narrow bronze seams over the broad slate courses.
        for(let j=1;j<7;j++){
          const t=j/7
          box(x-a*.5*(1-t),eave+h*t+.07,z,.127,.123,b-.358,m.bronze,j%3?bronze:brass,0,61)
        }
      }
      if(barracks.has(id)||exposed)for(const s of sides){
        const angle=r+(s<0?PI:0),c=cos(angle),sn=sin(angle)
        const relief=(g,mat,u,y,v,w,bh,d,color,rz=0)=>
          put(g,mat,x+u*c+(v+b*.5)*sn,eave+y,z-u*sn+(v+b*.5)*c,w,bh,d,color,angle,0,rz,191)
        const size=Math.min(2.36,h*.21)
        if(exposed){
          // The south pediments face the Iron Crown and Starglass landings.
          relief(roof,m.stone,0,0,.034,a-.12,h-.085,.093,west?0xb19995:0x9dabb1)
          for(const side of sides){
            const u=side*a*.196,y=.082*h
            relief(kit.ogive,west?m.ruby:m.glass,u,y,.179,size*.536,h*.274,.136,bone)
            relief(kit.tracery,m.edge,u,y,.267,size*.537,h*.274,.102,ink)
            relief(kit.archivolt,m.edge,u,y,.349,size*.561,h*.276,.113,bone)
            relief(kit.giltRib,m.bronze,u,y,.382,size*.559,h*.278,.081,brass)
            relief(kit.escutcheon,m.bronze,side*a*.325,y,.131,size*.364,h*.182,.053,bronze)
            relief(west?kit.crownMark:kit.star,m.bronze,side*a*.325,y+h*.077,.182,size*.246,h*.067,.044,brass)
          }
          relief(kit.dialRim,m.bronze,0,h*.752,.205,size*.432,size*.432,.114,brass)
          relief(west?kit.crownMark:kit.star,m.bronze,0,h*(west?.734:.754),.261,size*.312,size*.364,.069,brass)
        }
        relief(cube,m.edge,0,0,0,a+.47,.38,.84,rock)
        relief(cube,m.bronze,0,.27,.146,a,.107,.56,bronze)
        relief(kit.ogive,west?m.ruby:m.glass,0,h*.16,.15,size,h*.5,.21,bone)
        relief(kit.tracery,m.edge,0,h*.16,.337,size,h*.5,.19,rock)
        relief(kit.archivolt,m.edge,0,h*.16,.5,size,h*.5,.32,bone)
        for(const d of sides){
          const angle=d*Math.atan2(h,a*.5)
          relief(cube,m.edge,d*a*.25,h*.5,.26,Math.hypot(a*.5,h),.43,.68,rock,-angle)
          relief(cube,m.bronze,d*a*.25,h*.5,.628,Math.hypot(a*.5,h),.132,.109,brass,-angle)
          relief(kit.lancetHood,m.edge,d*a*.24,.32,.352,a*.117,h*.31,.49,rock)
          relief(kit.pinnacle,m.edge,d*(a*.5-.29),0,.02,.74,4.35,1,ink)
        }
      }
      if(d*w>1){
        const px=x+1.8*cos(r),pz=z-1.8*sin(r)
        box(px,eave+h,pz,.96,4.41,.89,m.stone,rock,0,94)
        for(const y of [1.61,2.21])box(px,eave+h+y,pz,1.15,.23,1.06,m.edge,bone,0,92)
      }
    }
  }
  for(const {cell,other,x,z,nx,nz,angle:r,h,port,exit} of layout.walls){
    if(cell.h<0||!indoor.has(cell.id)||other||port||exit)continue
    const n=(cell.v+cell.u*3+cell.id)%5
    const wall=(u,v,y,w,b,d,mat,c)=>box(x+u*cos(r)+v*nx,h+y,z-u*sin(r)+v*nz,w,b,d,mat,c,r,85)
    for(const s of sides){
      wall(s*2.97,.42,2.28,.62,5.58,1.35,m.stone,rock)
      wall(s*2.97,.45,5.25,.69,.32,1.39,m.trim,bone)
      wall(s*2.97,.85,.28,.89,.8,1.87,m.edge,ink)
      put(cap,m.edge,x+s*2.97*cos(r)+.51*nx,h+6.4,z-s*2.97*sin(r)+.51*nz,.63,2.32,.63,jade,r,0,0,85)
    }
    put(arch,m.edge,x+nx*.44,h+4.55,z+nz*.44,.52,.35,1.2,bone,r,0,0,78)
    wall(0,.46,1.22,3.23,.28,.61,m.trim,bone)
    for(const k of [-1,1])wall(k*1.62,.49,2.97,.2,3.59,.42,m.edge,rock)
    if(n===2||n===4){
      wall(1.99,.78,3.25,1.03,3.26,.14,m.bronze,patina)
      wall(1.99,.89,4.89,1.37,.16,.24,m.bronze,brass)
      put(kit.star,m.bronze,x+1.99*cos(r)+nx*.87,h+3.55,z-1.99*sin(r)+nz*.87,.39,.69,.22,brass,r)
    }
    if(n===3){
      // Set the turret far enough back to clear the inner face of the bay.
      const a=x+nx*1.166,b=z+nz*1.166
      put(drum,m.edge,a,h+3.96,b,1.58,9.21,1.58,rock,r,0,0,93)
      put(cap,m.edge,a,h+11.21,b,1.88,5.58,1.88,cell.v<46?0x663540:jade,r,0,0,98)
      for(const y of [5.39,8.27])put(drum,m.edge,a,h+y,b,1.77,.43,1.77,bone,r,0,0,95)
      for(let j=-1;j<=1;j++){
        const t=r+PI+j*.628
        put(plane,m.glow,a+1.52*sin(t),h+6.78,b+1.52*cos(t),.31,1.72,1,amberLight,t,0,0,77)
      }
    }
  }
}


// Fit against real walls only. The collision volume follows the rack or cart
// instead of filling the room, leaving the through-line and stair landings free.
function armouries({layout,put,kit,cube,plane,cap,ring,drum,disc,m,box,lanterns}){
  const furnished=new Set(),occupied=new Set()
  const wallTypes=new Map([
    [4,'pikes'],[6,'shields'],[9,'drums'],[11,'shields'],[13,'shields'],[14,'pikes'],
    [17,'harness'],[18,'cart'],[19,'drums'],[23,'shields'],[24,'pikes'],[35,'harness'],
    [36,'shields'],[40,'pikes'],[45,'shields'],[50,'winch'],[51,'drums'],[55,'harness'],
    [57,'winch'],[61,'pikes'],[63,'shields'],[75,'pikes'],[82,'shields'],[86,'harness'],
    [124,'harness'],[128,'shields'],[134,'drums'],[140,'harness'],[144,'winch'],
    [260,'winch'],[265,'shields']
  ])
  for(const edge of layout.walls){
    const {cell,other,x,z,nx,nz,angle:r,port,exit,shortcut}=edge
    const {id,h}=cell,style=wallTypes.get(id)
    if(!style||furnished.has(cell)||cell.cut||cell.steps||port||exit||shortcut||other?.h>h)continue
    if(!['pikes','shields'].includes(style)&&furnished.has(id))continue
    occupied.add(edge)
    furnished.add(cell);furnished.add(id)
    const c=cos(r),s=sin(r)
    const item=(g,u,y,v,w,b,d,color,mat=m.bronze,rot=0,rz=0)=>
      put(g,mat,x+c*u+s*v,h+y,z-s*u+c*v,w,b,d,color,r+rot,0,rz,39)
    const timber=(u,y,v,w,b,d)=>style==='winch'?item(cube,u,y,v,w,b,d,0x986544,m.plain):item(cube,u,y,v,w,b,d,wood,m.edge)
    const depth=style==='cart'?2.25:style==='winch'?1.76:1.3
    const width=style==='cart'?2.42:1.98
    layout.block(x-nx*depth*.5,z-nz*depth*.5,nx?depth*.5:width,nx?width:depth*.5,style==='pikes'?3.31:2.26)
    if(style==='cart'||style==='winch'){
      const cart=style==='cart',v=cart?1.28:1.09
      timber(0,.82,v,4.06,.24,cart?1.41:.95)
      for(const k of sides){
        timber(k*1.67,cart?1.09:.69,v,.22,cart?1.68:1.41,1.09)
        for(const y of [1.09,1.38,1.67])if(cart)timber(0,y,v+.54*k,3.69,.23,.088)
      }
      if(!cart){
        // The ten hoops share a horizontal axle between the two bearings.
        for(let j=0;j<10;j++)item(drum,(j-4.5)*.164,1.66,.85,.787,.163,.787,j%2?brass:bronze,m.bronze,0,PI/2)
        item(drum,0,1.66,.85,.216,3.32,.216,wood,m.edge,0,PI/2)
        for(const side of sides){
          item(drum,side*.872,1.66,.85,.826,.094,.826,bronze,m.bronze,0,PI/2)
          timber(side*1.373,1.211,.85,.241,1.189,.43)
          item(drum,side*1.371,1.65,.85,.29,.344,.29,brass,m.bronze,0,PI/2)
          // The view from the lockhouse door is along the end grain.
          // Fit an iron shoe and lit brass plate to each support.
          const u=side*1.827
          for(const y of [.166,.862,1.343])item(cube,side*1.67,y,v,.274,.105,1.156,bronze)
          item(kit.escutcheon,u,.303,v,.344,.926,.072,brass,m.bronze,side*PI/2)
          item(kit.escutcheon,u*1.005,.412,v,.29,.773,.068,jade,m.plain,side*PI/2)
          item(kit.star,u*1.019,.864,v,.237,.286,.039,bone,m.bronze,side*PI/2)
          item(drum,u*1.035,.863,v,.077,.153,.077,fire,m.glow)
          lanterns.push(V(x+c*u+s*v,h+.99,z-s*u+c*v))
        }
        for(let j=0;j<12;j++)item(kit.chain,.37,1.96+j*.34,1.66,1.69,1.69,1.69,bronze,m.bronze,j%2?PI/2:0)
      }
      for(const k of sides)for(const side of cart?sides:[1]){
        const u=k*1.46,y=cart?.697:1.57,a=v+(cart?.865:.57)*side
        for(const radius of [.61,.679])item(ring,u,y,a,radius,radius,1.33,brass)
        for(let j=0;j<6;j++)item(cube,u,y,a,1.27,.056,.069,bronze,m.bronze,0,j*PI/6)
        item(disc,u,y,a+side*.11,.13,.13,1,brass)
      }
      if(cart)for(const k of sides){
        item(cube,k*2.06,.93,v,.097,1.7,.11,bronze,m.bronze,0,-k*.44)
        item(kit.star,k*1.38,1.4,v+.65,.24,.26,.16,brass)
      }
    }else if(style==='drums'){
      for(const j of [-1,0,1]){
        const b=j?1.01:1.52
        item(drum,j*1.19,b*.5,.83,.535,b,.535,j?jade:wood,m.edge)
        for(const k of [.095,b-.1])item(drum,j*1.19,k,.83,.569,.129,.569,brass)
        item(drum,j*1.19,b,.83,.536,.068,.536,bone,m.plain)
        for(let i=-2;i<=2;i++)item(cube,j*1.19+sin(i*.63)*.559,b/2,.83+cos(i*.63)*.559,.04,b-.14,.042,bronze,m.bronze,0,(i%2?.31:-.31))
      }
    }else{
      for(const y of [.27,1.71])timber(0,y,.82,3.84,.21,.22)
      for(const k of sides)timber(k*1.78,.96,.64,.16,1.92,.42)
      const count=style==='pikes'?7:3
      for(let i=0;i<count;i++){
        const u=(i-(count-1)/2)*(count===3?1.08:.5)
        if(style==='pikes'){
          item(cube,u,1.49,.645,.074,2.98,.074,wood,m.edge)
          item(cap,u,3.16,.645,.133,.72,.13,brass)
          item(cube,u,2.81,.645,.399,.084,.084,bronze)
        }else if(style==='shields'){
          item(disc,u,1.18,1.02,.5,.74,1,i===1?jade:ink)
          item(ring,u,1.18,1.06,.507,.75,.98,brass)
          item(kit.star,u,1.18,1.11,.363,.531,.214,brass)
        }else{
          for(const k of sides)item(ring,u+k*.13,1.19,.95,.261,.64,.98,k<0?bronze:brass)
          item(cube,u,1.07,1.06,.13,1.37,.061,coal,m.edge)
          item(ring,u,.39,1.089,.177,.174,.8,brass)
        }
      }
    }
  }
  // Altars, campaign tables and lookouts have distinct open silhouettes.
  for(const id of [2,12,25,26,27,28,29,30,31,33,39,41,42,44,53,58,60,64]){
    const zone=layout.zones.get(id)
    const edge=layout.walls.find(e=>e.cell.id===id&&!e.other&&!e.port&&!e.exit&&!e.cell.cut)
    if(!edge)continue
    occupied.add(edge)
    const {x,z,h,angle:r}=edge
    const rest=zone.type==='休息',altar=zone.type==='祭坛'
    const a=x+.53*sin(r),b=z+.53*cos(r)
    if(rest||altar){
      for(const [y,w,tint] of [[.32,.98,rock],[.81,.69,jade],[1.18,.91,brass]])put(drum,m.edge,a,h+y,b,w,.48,w,tint,r)
      put(kit.star,m.glow,a,h+2.13,b,.514,.81,.43,rest?new T.Color(.33,2.34,1.71):fire,r)
      put(ring,m.bronze,a,h+2.13,b,.94,.94,1,brass,r)
      lanterns.push(V(a,h+2.12,b))
      layout.block(a,b,.93,.93,2.74)
    }else{
      for(const t of [-1,0,1]){
        const u=x+cos(r)*t*1.32,v=z-sin(r)*t*1.32
        const H=t?4.15:5.52
        box(u,h+H/2,v,.105,H,.106,m.bronze,brass,r,65)
        put(cap,m.bronze,u,h+H+.27,v,.135,.69,.135,brass,r,0,0,62)
        put(plane,m.bronze,u+.47*cos(r),h+H-1.07,v-.47*sin(r),.94,1.83,1,t?patina:ink,r,0,0,68)
        put(kit.star,m.bronze,u+.47*cos(r),h+H-1.07,v-.47*sin(r),.29,.66,.144,brass,r,0,0,58)
      }
    }
  }
  return occupied
}

// The wine road runs through the east footing of Eagle Gate. Its latch is
// in the other district, so it cannot change while this scene is mounted.
function wineDoor({layout,m,box,cube,put,kit,arch,lanterns}){
  const port=layout.ports.find(p=>p.room===68)
  const {z,h}=port.cell
  const face=(g,mat,u,y,v,w,a,d,c)=>put(g,mat,3.8-v,h+y,z+u,w,a,d,c,-PI/2,0,0,75)
  const red=new T.Color(2.6,.31,.15),open=layout.postern.open
  for(const side of sides){
    const u=2.64*side
    face(cube,m.stone,u,3.1,-5.52,1.21,6.24,11.83,ink)
    face(kit.clusteredPier,m.edge,u,0,.24,.52,5.68,.45,rock)
    face(kit.abacus,m.bronze,u,3.11,.17,.77,.61,.83,brass)
    face(kit.garnet,m.glow,u,2.134,.78,.158,.695,.17,red)
    lanterns.push(V(3.01,h+2.42,z+u))
    for(const x of [0,3.77,7.55]){
      face(kit.cornerShaft,m.edge,side*1.92,0,-x,.228,3.72,.23,rock)
      face(cube,m.bronze,side*1.75,.024,-x-1.882,.086,.054,3.77,bronze)
    }
  }
  face(cube,m.stone,0,-.296,-5.58,6.37,.58,11.76,rock)
  face(cube,m.edge,0,6.61,-5.45,6.62,1.37,11.97,ink)
  for(const a of [.53,-3.71,-7.55])face(arch,m.edge,0,3.32,a,.601,.615,.93,bone)
  face(kit.spandrel,m.stone,0,3.28,.199,2.04,2.61,.73,rock)
  face(kit.escutcheon,m.bronze,0,5.29,.63,.61,1.18,.22,bronze)
  face(kit.garnet,m.glow,0,5.5,.86,.26,.756,.086,red)
  const x=open?-10.95:0
  face(cube,m.plain,0,3.02,x-.21,4.25,6.22,.38,0x251926)
  for(let i=-4;i<=4;i++)face(cube,m.bronze,i*.44,2.91,x+.041,.093,5.86,.13,bronze)
  for(const y of [.99,3.29])face(cube,m.bronze,0,y,x+.17,4.11,.15,.16,brass)
  face(kit.moon,m.bronze,0,2.18,x+.14,.67,.67,.42,brass)
  face(kit.star,m.glow,0,2.19,x+.29,.23,.31,.1,red)
}

export function buildAvenue(parts){
  wineDoor(parts)
  pavement(parts)
  const occupied=armouries(parts)
  furnishAvenue(parts,occupied)
  marquetry(parts,occupied)
  boundaries(parts)
  buildings(parts)
  skyline(parts)
  procession(parts)
  avenueFoundations(parts)
  ossuary(parts)
  redoubt(parts)
  gaol(parts)
  belfry(parts)
  const pendulums=escapement(parts),car=winch(parts)
  const gates=avenueMonuments(parts),engines=siege(parts)
  return dt=>{gates(dt);engines(dt);pendulums(dt);car(dt)}
}

// Rebuild the visible north side of the seam in wall coordinates. No second
// journey, gate state, collision or lights are installed by a distant view.
export function avenueBackdrop(parts,offset){
  const {m,cube,plane}=parts
  const {avenue}=parts.layout
  const layout={...avenue,walls:avenue.walls.filter(e=>e.port?.room!==0),shortcuts:[],block(){}}
  function put(g,mat,x,y,z,w=1,h=w,d=w,c,r,rx,rz,range=39){
    if(!offset){
      // Leave the nave and its wings hollow. Keep the avenue, both tower
      // groups and the far end of the valley in the original world frame.
      if(z< -315&&z> -863&&Math.abs(x)<407)return
      if(z>=-315&&z< -294&&y>35&&Math.abs(x)<64)return
      return parts.put(g,mat,x,y,z,w,h,d,c,r,rx,rz,range>65?Math.max(422,range):range)
    }
    if(z>11.401||y< -30)return
    const reach=range>=700?range+offset:range
    // All 01 viewpoints are south of the inner wall. Drop unreachable detail.
    if(z< -70-reach&&y<290)return
    parts.put(g,mat,x,y,z-offset,w,h,d,c,r,rx,rz,reach)
  }
  const box=(x,y,z,w,h,d,mat=m.stone,c,r,far)=>put(cube,mat,x,y,z,w,h,d,c,r,0,0,far)
  const distant={...parts,layout,put,box,lanterns:[]}
  skyline(distant,true)
  avenueFoundations(distant)
  for(const {x,h,z,bridgeGate} of layout.tiles.values()){
    if(bridgeGate||h< -20||z< -335)continue
    put(plane,m.floor,x,h,z,span,span,1,0xf5e5c8,0,-PI/2,0,400)
    box(x,h-.32,z,span,.61,span,m.stone,rock,0,426)
  }
  for(const {x,z,h,dx,dz,length,base,width} of layout.steps){
    if(z< -330||h< -20)continue
    put(cube,m.edge,x-length*.5*dx,(h+base)*.5,z-length*.5*dz,Math.hypot(length,h-base),.32,width,bone,Math.atan2(-dz,dx),0,Math.atan2(h-base,length),420)
  }
  pavement(distant)
  boundaries(distant)
  buildings(distant)
  procession(distant)
  avenueMonuments(distant)
}
