import * as T from './vendor/three.js'
import {V,PI,fade,join,grid,rings} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {skyline} from './avenue-skyline.js'
import {buildStage} from './ballroom-stage.js'
import {buildHall} from './ballroom-hall.js'
import {furnish} from './ballroom-furnish.js'

const silver=0xcfdbf7,stone=0x8688a4,lead=0x393553,ebony=0x272534,brass=0xdaa369,velvet=0x8a1542
const rose=new T.Color(3.6,.27,.96),ice=new T.Color(.41,1.6,2.5)
const sides=[-1,1],q=PI/2
const sky=z=>z.kind==='sky'||[67,73,102].includes(z.id)
const palette={
  foyer:[17,0xb3b7cc,0x692049],silk:[14,0xb69ca8,0x9d1938],back:[13,0xa09ebc,0x69416b],
  rig:[11,0x878caa,0x28526a],loge:[15,0xcac1cd,0x9a2246],music:[18,0xadb7cb,0x342660],
  opera:[21,0xafa8bc,0x91143e],crown:[20,0xbabfd6,0x782150],sky:[0,0xb5c7ea,0x48446a],
  mirror:[26,0xbac8e4,0x881742]
}

function galleries({layout,kit,m,cube,plane,box,put,lanterns}){
  const heights=new Map(),columns=new Map()
  for(const t of layout.tiles.values()){
    const key=t.i+256*t.j
    if(!columns.has(key))columns.set(key,[])
    columns.get(key).push(t)
  }
  for(const z of layout.zones.values()){
    let h=sky(z)?0:palette[z.kind][0]
    for(const t of z.cells)if(!t.step)for(const above of columns.get(t.i+256*t.j))
      if(above.h>t.h)h=Math.min(h,above.h-t.h-(above.step?3.7:1.08))
    heights.set(z,h)
  }
  // Finish the reverse faces visible across the gaps between high terraces.
  const terraces=[...layout.zones.values()].filter(sky)
  function overlooksTerrace({cell,nx,nz}){
    return terraces.some(z=>z.h===cell.h&&z.footprint.some(([i,j,I,J])=>{
      const u=cell.i,v=cell.j
      if(nx>0&&I<=u||nx<0&&i>=u||nz>0&&j>=v||nz<0&&J<=v)return false
      return Math.max(i-u,u-I,j-v,v-J)<=10
    }))
  }
  const railing=join(Array.from({length:13},(_,i)=>new T.BoxGeometry(.065,.89,.09).translate((i-6)*.58,.55,0)))
  const swag=grid(18,4,(u,v)=>[(u-.5)*7.17,1.05-.648*Math.sin(u*PI)-.23*v,.082*Math.cos(PI*u*14)])
  const festoon=grid(18,1,(u,v)=>[(u-.5)*7.17,1.05-.648*Math.sin(u*PI)-.205-.043*v,.086*Math.cos(PI*u*14)])
  const taper=new T.Color(3.47,1.52,.37)
  const baffle=grid(28,2,(u,v)=>{
    const row=28*u
    return [(u-.5)*3.66,5.766*v*(1-.26*(2*u-1)**2),row%2?.258:.021]
  })
  const cord=grid(16,1,(u,v)=>[(u-.5)*6.96,-4*u*(1-u)-v*.067,.067])
  // Convex panes are separated by narrow lead joints in the glass gallery.
  const panes=join(Array.from({length:46},(_,i)=>{
    const j=i%7,row=2*Math.floor(i/7)+(j>3?1:0),x=(j>3?j-5:j-1.5)*1.174
    return grid(2,2,(u,v)=>[x+.527*(u+v-1),.667*row+.597*(u-v),.047*Math.sin(PI*u)*Math.sin(PI*v)])
  }))
  const silk=join(sides.map(s=>grid(10,4,(u,v)=>{
    const reach=.36+2.01*(v-.28)**2
    return [s*(2.176+reach*(u-.5)-.896*v*v),v,.109*Math.cos(PI*8*u)]
  })))
  const crown=grid(8,1,(u,v)=>[(u-.5)*7.6,2.13*Math.sin(u*PI)-v*.21,0])
  for(const z of layout.zones.values()){
    if(z.kind==='mirror')continue
    const H=heights.get(z),[,floor,accent]=palette[z.kind]
    for(const [i,j,I,J] of z.footprint){
      const x=z.x+((i+I)/2-z.i)*7.6,b=z.z-((j+J)/2-z.j)*7.6,w=(I-i+1)*7.6,d=(J-j+1)*7.6
      box(x,z.h-.58,b,w,1.11,d,m.stone,lead,0,260)
      if(H){
        box(x,z.h+H+.24,b,w,.53,d,m.stone,lead,0,216)
        // A continuous lintel along each row keeps the soffit level across bays.
        for(let u=i;u<=I;u++)put(cube,m.edge,z.x+(u-z.i+.5)*7.6,z.h+H-.24,b,d+.01,.52,.32,stone,q,0,0,103+d/2)
        for(let v=j;v<=J;v++)put(cube,m.edge,x,z.h+H-.24,z.z-(v-z.j-.5)*7.6,w+.01,.52,.32,stone,0,0,0,103+w/2)
      }
    }
    for(const t of z.cells){
      if(t.step)continue
      const {x,h,i,j,z:b}=t
      put(plane,m.floor,x,h,b,7.606,7.606,1,floor,0,-q,0,194)
      // The gilded joints read at eye level and mark the size of a bay from above.
      if(!H||i===z.i||j===z.j){
        const tint=H?accent:0x4e5c88
        for(const r of [0,q])put(plane,m.bronze,x-3.782*Math.cos(r),h+.005,b+3.782*Math.sin(r),.046,7.61,1,brass,r,-q,0,49)
        if(!H&&(i+j)%3===0)put(kit.star,m.bronze,x,h+.012,b,.92,1.21,.06,brass,0,-q,0,78)
        else if((i+j)%2&&t!==z.center){
          put(plane,m.plain,x,h+.006,b,1.34,1.34,1,tint,q/2,-q,0,57)
          put(kit.star,m.bronze,x,h+.013,b,.468,.576,.033,brass,0,-q,0,51)
        }
      }
      if(!H)continue
      if(z.kind!=='rig')for(const r of [0,q])put(crown,m.bronze,x,h+H-2.56,b,1,1,1,brass,r,0,0,71)
      if((i+2*j)%5===0){
        put(kit.abacus,m.bronze,x,h+H-.94,b,.56,.88,.56,brass,0,0,0,56)
        put(kit.garnet,m.glow,x,h+H-1.83,b,.31,.95,.31,z.kind==='rig'?taper:rose,0,0,0,56)
        if(z.kind==='rig'){
          put(cube,m.bronze,x,h+H-.674,b,7.61,.127,.25,brass,0,0,0,51)
          for(const s of sides)put(cube,m.bronze,x+s*2.41,h+H-1.18,b,2.93,.114,.16,brass,0,0,.48*s,51)
        }
      }
    }
    if(!H)continue
    // Aisles follow the procession, the orchestra pit or the service rails.
    // Only the principal junctions receive both runners.
    const cross=[0,9,19,29,34,38,40,50,51,56,68,84,99].includes(z.id)
    const along=cross||[6,10,14,15,23,25,30,33,35,36,39,44,45,48,49,52,57,59,63,65,69,70,71,76,78,87,88,92,97,98,100].includes(z.id)
    const across=cross||[5,8,11,13,16,20,21,24,28,32,37,47,53,58,60,61,64,72,79,81,82,85,90,93,96,101].includes(z.id)
    const tint=z.kind==='rig'?0x3b6298:z.kind==='music'&&z.id!==19?0xa393f0:
      z.kind==='back'?0xbb7eb3:z.kind==='crown'?0xbb86ca:0xf39e9b
    for(const t of z.cells)if(!t.step&&(along&&t.i===z.i||across&&t.j===z.j)){
      const r=along&&t.i===z.i?0:q
      put(plane,m.plain,t.x,t.h+.009,t.z,3.6,7.602,1,accent,r,-q,0,103)
      put(plane,m.carpet,t.x,t.h+.011,t.z,2.79,7.602,1,tint,r,-q,0,103)
      if(t!==z.center&&(t.i+t.j)%2===0){
        put(kit.star,m.bronze,t.x,t.h+.013,t.z,.357,.522,.025,brass,r,-q,0,45)
        for(const s of sides)put(kit.star,m.bronze,t.x+s*.656*Math.cos(r),t.h+.013,t.z-s*.656*Math.sin(r),.086,.157,.025,brass,r,-q,0,33)
      }
      for(const s of sides)put(plane,m.bronze,t.x+1.68*s*Math.cos(r),t.h+.015,t.z-1.68*s*Math.sin(r),.042,7.6,1,brass,r,-q,0,66)
    }
  }
  for(const e of [...layout.walls,...layout.arches]){
    const {x,h,z,angle:r,cell:a,other:b,nz,nx}=e
    const p=front(put,x,h,z,r)
    const H=Math.max(heights.get(a.zone),heights.get(b?.zone)||0)
    if(e.stair){
      if(!e.door){e.open='rail';continue}
      const landing=a.step?b:a
      const lintel=heights.get(landing.zone)
      if(lintel>9&&a.id!==7&&b.id!==7){
        p(cube,m.stone,0,(lintel+9)/2,0,7.61,lintel-9,.48,stone,0,0,0,157)
        p(kit.archivolt,m.edge,0,4.55,0,3.55,4.69,.96,silver,0,0,0,124)
        for(const s of sides){
          p(kit.clusteredPier,m.edge,s*3.58,0,0,.38,9,.41,silver)
          p(kit.garnet,m.glow,s*3.44,3.45,0,.18,2.11,.71,rose)
        }
      }
      continue
    }
    if(!b&&!e.port&&(!H||a.b===-39&&a.i>=-14&&a.i<=16&&
      (a.j===3&&nz===-1||a.j===13&&nz===1||a.j>=4&&a.j<=12&&a.i<0&&nx===1))){
      e.open='rail'
      if(a.zone.kind==='loge'&&a.i>=-10&&a.i<=10&&(a.j===3||a.j===13))continue
      p(railing,m.bronze,0,0,0,1,1,1,brass,0,0,0,57)
      for(const y of [.11,1.06])p(cube,m.edge,0,y,0,7.62,.17,.32,silver,0,0,0,140)
      p(kit.abacus,m.edge,3.6,0,0,.3,1.3,.3,stone)
      if(!H){
        if(a.id!==67&&a.id!==73){
          // Hang pennants from the outside face. The tower sight lines stay open.
          if((a.i+a.j)%3===1&&a.id!==103&&a.id!==104){
            p(kit.clusteredPier,m.bronze,3.59,1.16,0,.131,6.39,.138,brass,0,0,0,103)
            p(kit.pinnacle,m.bronze,3.59,7.46,0,.358,1.627,.37,brass,0,0,0,86)
            p(cube,m.bronze,2.46,7.341,0,2.59,.112,.138,brass,0,0,0,91)
            p(kit.pennon,m.plain,2.323,3.918,0,.971,3.436,.388,velvet,PI,0,0,99)
            p(kit.crownMark,m.bronze,2.323,5.143,-.091,.51,.861,.074,brass,PI,0,0,86)
          }
          if((a.i-a.j)%2){
            p(kit.lampBell,m.bronze,3.6,1.31,0,1.49,1.3,1.49,brass,0,0,0,76)
            p(kit.garnet,m.glow,3.6,1.657,0,.21,.932,.207,taper,0,0,0,125)
          }
          p(swag,m.plain,0,0,-.234,1,1,1,a.id===109?velvet:0x523764,0,0,0,69)
          p(festoon,m.bronze,0,0,-.237,1,1,1,brass,0,0,0,59)
          p(kit.star,m.bronze,0,.547,-.383,.238,.348,.256,brass,0,0,0,78)
        }
        p(cube,m.edge,0,-.84,0,7.62,.54,.82,silver,0,0,0,192)
        p(cube,m.bronze,0,-.52,0,7.62,.14,.85,brass,0,0,0,164)
        p(kit.spandrel,m.stone,0,-6.99,.31,3.24,5.96,.62,stone,0,0,0,152)
        p(kit.archivolt,m.edge,0,-7.01,0,3.05,5.96,.8,lead,0,0,0,154)
      }
      if((a.i+a.j)%3===0){
        p(kit.pinnacle,m.edge,3.6,1.3,0,.62,3.24,.62,silver,0,0,0,167)
        p(kit.garnet,m.glow,3.6,2.62,-.5,.25,.96,.25,rose)
      }
      continue
    }
    if(e.door||e.port){
      const rise=Math.min(8,H||8)
      if(!H&&!e.gate&&!e.port){
        p(cube,m.edge,0,8.06,0,7.71,.52,.92,silver,0,0,0,142)
        for(const s of sides){
          p(kit.pinnacle,m.edge,s*3.29,8.23,0,.84,4.41,.84,lead,0,0,0,183)
          p(kit.lancetHood,m.edge,0,8.29,s*.51,3.15,2.43,.24,silver,s<0?PI:0,0,0,112)
        }
      }
      if(!H&&e.gate){
        p(cube,m.stone,0,10.83,0,7.63,5.92,.73,lead)
        for(const s of sides){
          p(kit.clusteredPier,m.edge,3.28*s,0,0,.43,14.41,.46,silver)
          p(kit.pinnacle,m.edge,3.28*s,14.3,0,.84,6.2,.84,stone)
          p(kit.sun,m.bronze,0,10.72,.43*s,2.15,2.46,.18,brass,s<0?PI:0)
        }
      }
      if(H>rise){
        p(cube,m.stone,0,(rise+H)*.5,0,7.64,H-rise,.55,stone,0,0,0,183)
        for(const t of [a,b])if(t&&(heights.get(t.zone)>rise+2.5||sky(t.zone)&&H>rise+2.5)){
          const face=front(put,x,h,z,t===a?r+PI:r)
          face(kit.lancetHood,m.bronze,0,8.13,.45,3.06,1.96,.129,brass,0,0,0,96)
          face(kit.sun,m.bronze,0,9.46,.49,1.194,1.218,.184,brass,0,0,0,91)
          face(kit.garnet,m.glow,0,9.043,.52,.182,.811,.146,e.gate?ice:rose,0,0,0,72)
        }
      }
      p(kit.spandrel,m.stone,0,0,.32,3.21,rise,.66,lead,0,0,0,139)
      p(kit.archivolt,m.edge,0,0,0,2.76,rise,.98,silver,0,0,0,153)
      for(const s of sides){
        p(kit.clusteredPier,m.edge,3.16*s,0,0,.6,rise*.64,.6,silver)
        p(kit.abacus,m.bronze,3.16*s,rise*.56,0,.69,.32,.71,brass)
        p(kit.giltRib,m.bronze,0,0,s*.55,2.71,rise,.07,brass,s<0?PI:0)
        p(kit.garnet,m.glow,s*3.14,2.32,0,.24,1.47,1.12,e.gate?ice:rose)
      }
      lanterns.push(V(x,h+2.9,z))
      continue
    }
    p(cube,m.stone,0,H/2,0,7.63,H+.12,.46,stone,0,0,0,180)
    for(const t of [a,b]){
      const face=front(put,x,h,z,t===a?r+PI:r)
      if(!t||sky(t.zone)){
        if(H>8&&(t||overlooksTerrace(e))){
          face(cube,m.edge,0,1.43,.24,7.62,2.89,.26,lead)
          for(const v of [2.88,H-1.12])face(cube,m.bronze,0,v,.38,7.62,.164,.186,brass)
          face(kit.clusteredPier,m.edge,3.46,0,.241,.327,H,.391,silver)
          face(kit.ogive,m.glass,0,3.33,.31,2.35,H-5.92,.065,silver)
          face(kit.tracery,m.edge,0,3.33,.43,2.33,H-5.9,.105,lead)
          face(kit.giltRib,m.bronze,0,3.31,.497,2.41,H-5.92,.107,brass)
          face(kit.sun,m.bronze,0,1.477,.447,.831,.859,.168,brass)
          face(kit.pinnacle,m.edge,3.46,H-1.113,.179,.594,3.083,.582,lead)
          face(kit.garnet,m.glow,3.46,H+1.791,.179,.192,.812,.221,rose)
        }
        continue
      }
      const high=heights.get(t.zone),[,tint,accent]=palette[t.zone.kind]
      const mirror=t.zone.kind==='mirror',rig=t.zone.kind==='rig'
      face(cube,m.edge,0,.78,.28,7.62,1.56,.16,lead)
      face(cube,m.bronze,0,1.54,.37,7.62,.099,.15,brass)
      face(kit.clusteredPier,m.edge,3.47,0,.24,.35,high,.38,tint,0,0,0,mirror?192:83)
      const raised=high*.73,kind=t.zone.kind
      const warm=kind==='loge'||kind==='silk'||kind==='opera'
      if((warm||kind==='crown')&&high>=13){
        const drop=1.26+.124*(t.id%5),base=high-.649
        face(cord,m.bronze,0,base,.718,1,drop,1,brass,0,0,0,78)
        face(kit.garnet,m.glow,0,base-drop-.516,.779,.163,.563,.147,t.id===99?ice:taper,0,0,0,78)
      }
      const window=rig?(t.i+t.j)%4===0:!b||(t.i+t.j)%3===0
      const pane=warm&&(t.i-t.j)%2===0?m.ruby:m.glass
      if(t.id===74||t.id===75){
        const north=t.id===75
        // Gather each side aisle's curtains above the displays, below the loges.
        face(swag,m.plain,0,10.24,.782,1,2.48,1,north?0x661d47:velvet,0,0,0,79)
        face(festoon,m.bronze,0,10.24,.791,1,2.48,1,brass,0,0,0,79)
        face(kit.sun,m.bronze,0,9.86,.864,.521,.604,.132,brass,0,0,0,76)
        face(kit.garnet,m.glow,0,9.046,.991,.214,1.091,.264,north?ice:rose,0,0,0,72)
      }
      if(t.id===99){
        face(kit.ogive,m.glass,0,1.8,.314,2.45,raised,.082,silver,0,0,0,108)
        face(kit.giltRib,m.bronze,0,1.76,.554,2.51,raised,.117,brass,0,0,0,98)
        face(cube,m.bronze,0,6.65,.382,4.81,9.71,.064,0x624740,0,0,0,95)
        face(panes,m.bronze,0,2.606,.442,1,1,1,0x91bdf3,0,0,0,95)
        face(kit.star,m.glow,0,12.846,.57,.474,.962,.195,taper,0,0,0,107)
        for(const h of [1.76,11.516])face(cube,m.bronze,0,h,.487,5.27,.184,.146,brass)
        for(const s of sides){
          face(cube,m.bronze,s*2.49,6.654,.537,.129,9.871,.139,brass)
          face(kit.garnet,m.glow,s*2.49,6.192,.648,.173,.841,.139,ice)
        }
        continue
      }
      face(kit.ogive,window?pane:m.plain,0,1.8,.31,2.45,raised,.08,window?silver:accent,0,0,0,mirror?173:79)
      face(kit.giltRib,m.bronze,0,1.76,.534,2.507,raised,.106,brass,0,0,0,67)
      face(kit.abacus,m.bronze,3.47,1.523,.236,.444,.196,.459,brass,0,0,0,57)
      face(kit.abacus,m.bronze,3.47,high*.646,.21,.466,.286,.514,brass,0,0,0,65)
      face(kit.star,m.bronze,0,.808,.442,.497,.502,.065,brass,0,0,0,35)
      for(const s of sides)face(cube,m.bronze,s*2.81,.816,.386,.073,1.34,.087,brass,0,0,0,45)
      face(kit.archivolt,m.edge,0,1.8,.4,2.47,raised,.27,silver,0,0,0,mirror?152:68)
      if(window){
        face(kit.tracery,m.edge,0,1.8,.45,2.47,raised,.09,lead,0,0,0,mirror?110:59)
        if(!rig&&!mirror&&(t.i+t.j)%2){
          face(silk,m.plain,0,1.718,.611,1,raised*.877,1,warm?velvet:accent,0,0,0,82)
          for(const s of sides){
            face(kit.binding,m.bronze,s*2.098,1.718+raised*.247,.65,.273,.214,.201,brass,0,0,0,57)
            face(kit.garnet,m.glow,s*2.098,1.324+raised*.247,.776,.099,.433,.103,taper,0,0,0,65)
          }
        }
      }else {
        const gear=rig&&(t.i-t.j)%2
        if(t.id===86){
          face(baffle,m.plain,0,1.82,.421,1,1,1,0x765077,0,0,0,82)
          for(let j=-3;j<=3;j++)face(cube,m.bronze,.438*j,3.38,.701,.041,2.74-.41*Math.abs(j),.073,brass,0,0,0,66)
          for(const s of sides)face(kit.giltRib,m.bronze,0,1.84,.731,1.69+.21*s,5.77+s*.31,.104,brass,0,0,0,74)
          face(kit.star,m.glow,0,5.239,.753,.197,.466,.149,taper,0,0,0,65)
        }else if(gear)face(kit.ratchet,m.bronze,0,high*.45,.49,3,3,.89,brass,0,0,0,39)
        else if(kind==='music'||kind==='crown')face(kit.moon,m.bronze,0,high*.45,.47,1.14,1.26,.14,brass,0,0,.764,52)
        else face(kit.sun,m.bronze,0,high*.45,.47,1.01,1.31,.14,brass,0,0,0,46)
        if(t.id===86)continue
        if(!rig&&!mirror&&(t.i+t.j+t.id)%2){
          const art=m.artworks[Math.abs(t.i+2*t.j+t.id)%4]
          face(cube,m.bronze,0,3.569,.454,2.59,3.16,.14,brass,0,0,0,71)
          face(plane,art,0,3.569,.53,2.389,2.946,1,silver,0,0,0,71)
        }else{
          face(kit.escutcheon,m.edge,0,1.99,.48,.79,2.06,.14,silver,0,0,0,57)
          face(kit.vineCrest,m.bronze,0,1.99,.51,.81,2.08,.14,brass,0,0,0,57)
        }
        for(const s of sides)face(cube,m.bronze,s*1.92,high*.33+.82,.45,.055,high*.59-2,.11,brass,0,0,0,60)
      }
      if((t.i+t.j)%3===0){
        face(kit.lampBell,m.bronze,3.47,2.32,.77,1.55,1.49,1.55,brass,0,0,0,45)
        face(kit.garnet,m.glow,3.47,2.9,.81,.29,1.32,.29,rig?ice:warm||kind==='foyer'?taper:rose)
        const s=t===a?-1:1
        lanterns.push(V(x+s*(3.47*Math.cos(r)+1.12*nx),h+3,z+s*(-3.47*Math.sin(r)+1.12*nz)))
      }
    }
  }
}

// The flanking loges and banquet screens share a gathered velvet valance.
function proscenia({layout,kit,put,m,cube,ring}){
  const swag=grid(40,5,(u,v)=>[(u-.5)*15.2,-v*2.6-(1+v)*Math.sin(PI*u),.28*Math.cos(PI*u*18)+.56*v])
  const curtain=grid(24,8,(u,v)=>[(u-.5)*(1.74+6.5*(v-.29)**2),v*14,.48*Math.cos(PI*u*10)+v*.24])
  for(const id of [21,29,34,40]){
    const {x,h,z}=layout.zones.get(id)
    const royal=id===40
    const back=z-(royal?4.5:id===21?2.5:3.5)*7.6
    const p=front(put,x+3.8,h,back)
    for(const i of [-1,0,1]){
      if(i&&id===29)continue
      p(swag,m.plain,15.2*i,15,0,1,1,1,velvet,0,0,0,118)
      p(cube,m.bronze,15.2*i,15.02,0,15.22,.19,.77,brass)
      p(kit.garnet,m.glow,15.2*i,10.9,1,.34,2.17,.42,rose)
      for(const s of sides)if(i===0||s===i){
        const u=15.2*i+7.6*s
        p(curtain,m.plain,u,1,0,1,1,1,velvet,0,0,0,119)
        p(kit.clusteredPier,m.edge,u,0,-.52,.74,15.67,.87,lead)
        p(kit.abacus,m.bronze,u,4.8,0,1.19,.32,.89,brass)
        p(kit.pinnacle,m.bronze,u,15,0,.93,2.47,.81,brass)
        p(kit.escutcheon,m.edge,u,10.41,1,.71,2.56,.26,silver)
        p(kit.vineCrest,m.bronze,u,10.41,1.14,.71,2.56,.21,brass)
        layout.block(x+3.8+u,back,1.36,1.44,15).layer=h
      }
    }
    if(royal){
      // The hanging crown marks the throne even from the south entrance.
      p(kit.crownMark,m.bronze,0,14.81,.36,4.42,3.952,.512,0xffd693,0,0,0,112)
      for(const s of sides){
        p(s<0?kit.leftPinion:kit.pinion,m.bronze,s*3.4,14.93,.276,2.29,2.96,1.28,brass,0,0,0,111)
        p(kit.garnet,m.glow,s*3.72,15.08,.64,.243,.847,.31,rose)
        p(cube,m.bronze,s*2.32,18.28,-.26,.097,3.27,.101,brass)
      }
      p(kit.garnet,m.glow,0,15.12,.68,.477,1.873,.412,rose)
      for(const r of [4.57,4.86])p(ring,m.bronze,0,7.3,-1,r,r,1.36,brass)
      for(let i=0;i<24;i++)p(kit.star,m.glow,4.71*Math.sin(i*PI/12),7.3+4.71*Math.cos(i*PI/12),-.78,.13,.48,.11,rose,0,0,-i*PI/12)
    }
  }
}

// Suspended reliefs over the four combat floors. They are aligned to the
// back walls in the model drawings and leave the encounter circle untouched.
function rituals({layout,put,kit:k,m,disc,ring,cube,lanterns}){
  const gilt=0xffcf77,porcelain=0xffeddb,ember=new T.Color(4.17,1.66,.39)
  const seal=0x701130,moonstone=0x48638a
  // Shared porcelain mask. The lip, brow and orbital recess follow the
  // curved cheek surface. The third rite keeps only its left half.
  function cheek(u,v){
    const y=2*v-1,a=(u-.5)*PI,r=Math.sqrt(1-y*y)
    const x=Math.sin(a)*r*(.77+.132*y)
    const bump=(dx,dy,w,h)=>Math.exp(-(((Math.abs(x)-dx)/w)**2+((y-dy)/h)**2))
    const z=.56*r*Math.cos(a)+.29*bump(0,-.17,.123,.32)+.094*bump(.34,-.17,.263,.184)
      -.116*bump(.306,.119,.248,.106)+.123*bump(.11,-.437,.192,.104)+.071*bump(0,-.74,.34,.134)
    return [x,y,z]
  }
  function mask(half){
    const panels=[],rims=[],mouth=[]
    for(const s of half?[-1]:sides){
      const shell=(u,v)=>cheek(.5+.5*u*s,v)
      panels.push(grid(16,32,shell,false,s<0))
      const stroke=(lo,len,curve)=>grid(16,2,(u,v)=>{
        const [x,y,z]=shell(lo+len*u,.5+.5*curve(u,v))
        return [x,y,z+.013]
      })
      rims.push(stroke(.072,.47,(u,v)=>.124+.057*u-(.147-.11*v)*Math.sin(u*PI)))
      rims.push(stroke(.089,.51,(u,v)=>.219+.132*Math.sin(PI*(.094+u))+.063*v*(1-u)))
      mouth.push(stroke(0,.212,(u,v)=>-.49+.067*u+.033*Math.sin(PI*u)+v*.066*(1-u*u)))
    }
    return [join(panels),join(rims),join(mouth)]
  }
  const pair=mask(false),fragment=mask(true)
  const silk=grid(42,5,(u,v)=>[u,Math.sin(u*PI)*(-1-.18*v)-.213*v,.19*Math.cos(PI*16*u)+.15*v])
  for(const [id,offset,y,r] of [[41,-4.5,9.15,3.78],[42,-8.5,7.66,2.65],[42,6.5,7.74,2.63],[43,8.5,11.72,5.78]]){
    const room=layout.zones.get(id)
    const north=offset<0,angle=north?0:PI,sgn=north?1:-1
    const x=room.x,z=room.z+7.6*offset+sgn*2.76
    const p=front(put,x,room.h+y,z,angle)
    const mirror=id===42,broken=id===43
    const w=mirror?1.62:1
    const span=10.67,drop=broken?3.78:mirror?1.69:2.62
    const ceiling=(broken?21:mirror?11:14)-y
    p(disc,m.plain,0,0,-.47,r*w,r,1,mirror?moonstone:seal)
    p(k.dialRim,m.bronze,0,0,-.32,(r+.18)*w,r+.18,2.19,gilt)
    for(const s of sides){
      p(silk,m.plain,s<0?-span:0,r*.68,-.97,span,drop,1,id===41?porcelain:velvet)
      p(cube,m.bronze,s*span,ceiling*.5,-.96,.168,ceiling,.253,brass)
      if(broken||id===41){
        const l=broken?12.76:7.47
        p(k.pennon,m.plain,s*9.14,ceiling-l,-1.33,1.417,l,1,broken?velvet:seal)
        p(k.sun,m.bronze,s*9.14,ceiling-l*.396,-1.17,.902,1.226,.174,gilt)
        p(k.garnet,m.glow,s*9.14,ceiling-l*.396-.502,-1.08,.286,1.013,.29,ember)
      }
      p(k.garnet,m.glow,s*span,r*.016,-.963,.226,.969,.284,ember)
      p(cube,m.bronze,s*r*w*.757,(ceiling+r*.633)/2,-.34,.113,ceiling-r*.633,.132,gilt)
      lanterns.push(V(x+2.74*s,room.h+y-.31,z+sgn*2.76))
    }
    for(let j=0;j<20;j++){
      const a=j*PI/10,h=j%5?.087:.197
      p(k.star,m.glow,r*w*Math.sin(a),r*Math.cos(a),-.159,h,h*1.76,.092,mirror?ice:ember,0,0,-a)
    }
    if(id===41){
      for(const a of [0,PI/3,PI*2/3])p(ring,m.bronze,0,0,.23,1.274,r*.912,.76,gilt,0,0,a)
      for(const a of [0,PI])for(let i=0;i<3;i++){
        const b=a+i*PI*2/3
        p(cube,m.bronze,1.592*Math.sin(b),1.592*Math.cos(b),.32+a*.051,5.511,.115,.111,brass,0,0,-b)
        p(k.garnet,m.glow,2.886*Math.sin(b),2.886*Math.cos(b),.681,.236,.569,.181,ember,0,0,-b)
      }
      p(k.garnet,m.glow,0,-1.874,.614,.931,3.748,.642,rose)
    }else if(north){
      // A convex silvered face catches the rim light of the lancet.
      const lens=grid(32,6,(u,v)=>[v*Math.sin(2*PI*u),v*Math.cos(2*PI*u),1-v*v],true)
      p(lens,m.bronze,0,0,-.256,3.91,2.38,1.46,0x9acbff)
      for(const s of sides)p(s<0?k.leftPinion:k.pinion,m.bronze,s*4.092,-1.792,-.37,2.43,3.99,1.57,gilt)
      p(k.star,m.glow,0,0,1.238,.64,1.235,.231,ice)
    }else{
      const size=broken?4.72:2.082
      for(const s of broken?[-1]:sides){
        const [skin,eyes,lips]=broken?fragment:pair
        const X=broken?0:s*1.459,a=broken?-.122:s*.984
        p(skin,m.plain,X,0,-.18,size,size,size,porcelain,a)
        p(eyes,m.plain,X,0,-.18,size,size,size,ebony,a)
        p(lips,m.plain,X,0,-.18,size,size,size,velvet,a)
      }
      if(broken)for(let j=0;j<27;j++){
        const a=j*2.4,u=(1+j%5)*.827
        p(k.garnet,m.bronze,.89+Math.abs(u*Math.cos(a)),u*Math.sin(a)-.717,1.81+.847*Math.sin(3*a),
          .357+.193*(j%4),.584+.44*(j%5),.478,j%3?porcelain:gilt,.43*j,.264,.319*j)
      }
      p(k.garnet,m.glow,0,-r-.588,.537,.431,1.206,.448,rose)
    }
  }
}

// The fly system, music wires and swan tail are tied to the plinths below.
// Keep suspended parts out of the walkable volume, including the upper gates.
function rigging({layout,kit:k,put,m,cube,drum,disc,lanterns}){
  const gold=0xffd58a,walnut=0x7e3832,pearl=0xf6ecdc
  const glint=new T.Color(3.08,1.68,.53)
  function frame(id,i=0,j=0,r=0){
    const {x,h,z}=layout.zones.get(id)
    return front(put,x+7.6*i,h,z-7.6*j,r)
  }

  // Return rollers cross the full proscenium; the two drums at the stop
  // share the shaft but the playable switch remains on its own pedestal.
  for(const [id,i,j,width] of [[14,0,-1.5,7.6],[84,0,1.5,22.8],[90,0,1.5,22.8],[90,-2.5,-2.5,45.6],[91,0,.5,22.8]]){
    const p=frame(id,i,j)
    const top=9.36
    for(const s of sides){
      p(cube,m.plain,0,top,s*.34,width+.54,.37,.21,walnut)
      p(cube,m.bronze,0,top-.211,s*.34,width+.6,.074,.29,gold)
      for(const off of [.06,.41]){
        const x=width*off*s
        p(cube,m.bronze,x,top+.758,0,.115,1.66,.128,brass)
        p(drum,m.bronze,x,top,0,.717,.299,.717,brass,0,q)
        p(k.ratchet,m.bronze,x,top,.217,1.72,1.72,1.63,gold)
        p(k.star,m.glow,x,top,.369,.204,.313,.133,glint)
      }
      const rope=grid(16,1,(u,v)=>[(u-.5)*width,top-(1-u)*u*(id===90?9:5)-.062*v,s*.211])
      p(rope,m.bronze,0,0,0,1,1,1,gold)
    }
    if(id===91||id===14)for(let t=-3;t<=3;t++){
      const y=6.43+.427*t
      p(cube,m.bronze,t*.763,(y+top)/2,-.316,.058,top-y,.057,gold)
      p(drum,m.bronze,t*.763,y-.657,-.316,.197,1.474,.197,brass)
      p(k.garnet,m.glow,t*.763,y-1.527,-.316,.119,.288,.163,glint)
    }
  }
  // Two reduction gears flank the organ. Their hubs run back to a single
  // carrier above the wind chest, with no shafts projecting into the aisle.
  const drive=frame(83,0,1.5)
  drive(cube,m.plain,0,8.97,1.24,19,.48,.44,walnut)
  for(const s of sides){
    drive(cube,m.bronze,s*5.632,7.696,1.29,.297,6.61,.397,brass)
    drive(drum,m.bronze,s*5.632,5.88,1.776,.772,2.066,.772,walnut,0,q)
    drive(k.ratchet,m.bronze,s*5.632,5.88,2.176,6.912,6.912,4.67,gold)
    drive(k.sun,m.glow,s*5.632,5.88,2.841,.41,.407,.116,glint)
    for(const r of [.889,2.171])drive(k.dialRim,m.bronze,s*5.632,5.88,2.542,r,r,1.316,walnut)
    for(let j=0;j<10;j++){
      const a=j*PI/5
      drive(cube,m.plain,s*5.632+1.568*Math.sin(a),5.88+1.568*Math.cos(a),2.526,.447,.981,.134,ebony,0,0,-a)
      drive(drum,m.bronze,s*5.632+1.988*Math.sin(a),5.88+1.988*Math.cos(a),2.59,.128,.196,.128,brass,0,q)
    }
    drive(k.ratchet,m.bronze,s*8.574,8.248,1.947,2.62,2.62,3.974,brass)
  }
  // Long puppet controls vanish into the loft over the two travelling racks.
  for(const [i,j,r] of [[-1.5,.5,q],[-1.5,1.5,0],[3.5,.5,q],[3.5,-.5,q]]){
    const p=frame(85,i,j,r)
    p(cube,m.plain,0,9.573,0,5.93,.24,.36,walnut)
    p(cube,m.bronze,0,9.73,0,.226,2.54,.217,gold)
    p(cube,m.bronze,0,8.824,0,.177,.153,4.443,brass)
    for(const s of sides){
      p(cube,m.bronze,s*2.516,10.201,0,.163,1.599,.121,brass)
      p(k.ratchet,m.bronze,s*1.942,9.603,.3,1.513,1.513,1.668,gold)
      p(cube,m.bronze,s*1.942,7.36,.196,.052,4.427,.064,gold)
      p(cube,m.bronze,s*1.06,7.391,0,.041,4.437,.051,gold)
      p(cube,m.bronze,0,9.12,s*.611,.111,1.428,.099,gold,0,s*1.053)
    }
  }
  // The gilt battens hang above the prop frames. A different length of
  // brocade is wound onto each of the three shafts.
  for(const [j,w,h] of [[-1.5,30.4,9.1],[.5,22.8,10.06],[1.236,22.8,9.41]]){
    const p=frame(81,0,j)
    p(drum,m.bronze,0,h,0,.19,w,.19,gold,0,0,q)
    for(const s of sides){
      const x=s*(w/2-.65)
      p(cube,m.bronze,x,(13+h)/2,0,.109,13-h,.092,brass)
      p(k.ratchet,m.bronze,x,h,0,2.439,2.439,1.736,brass,q)
      p(k.garnet,m.glow,x,h-1.453,0,.177,.827,.193,glint)
      for(let i=0;i<3;i++){
        const u=s*(2.12+3.217*i),l=1.348+.564*i
        p(drum,m.bronze,u,h,0,.36,2.598,.36,brass,0,0,q)
        p(k.pennon,m.plain,u,h-l,.295,1.244,l,.441,i===1?velvet:gold)
        p(k.star,m.bronze,u,h-l*.41,.516,.29,.52,.155,i===1?gold:velvet)
      }
    }
  }
  const well=frame(91)
  well(cube,m.plain,0,.011,0,13.7,.005,16.1,0x15172d)
  for(const s of sides){
    well(cube,m.bronze,s*6.82,.014,0,.153,.002,16.24,brass)
    well(cube,m.bronze,0,.014,s*8.04,13.71,.002,.163,brass)
  }
  for(let a=-10;a<=10;a++)well(cube,m.bronze,a*.649,.014,0,.08,.002,16.09,brass)
  for(let a=-5;a<=5;a++)well(cube,m.edge,0,.014,.1+a*1.4,13.65,.002,.086,silver)

  // A band of blue glass winds north through the solid floor of the fan walk.
  const glass=frame(95)
  const route=new T.CatmullRomCurve3([[-26,0],[0,0],[22,3],[25,-10],[20,-25],[22,-42],[27,-52]].map(([x,z])=>V(x,0,z)))
  for(const [left,right,y,mat,tint] of [[-3.15,3.15,.012,m.plain,0x27487e],[-1.51,1.51,.014,m.plain,0x71629e],[-3.2,-3,.013,m.bronze,gold],[3,3.2,.013,m.bronze,gold],[-1.63,-1.52,.014,m.bronze,gold],[1.52,1.63,.014,m.bronze,gold]]){
    const strip=grid(78,1,(u,v)=>{
      const a=route.getPoint(u),t=route.getTangent(u),d=v?left:right
      return [a.x-t.z*d,y,a.z+t.x*d]
    })
    glass(strip,mat,0,0,0,1,1,1,tint,0,0,0,88)
  }
  for(let n=1;n<24;n++){
    const a=route.getPoint(n/24),t=route.getTangent(n/24)
    for(const s of sides)glass(k.star,m.bronze,a.x-t.z*2.297*s,.015,a.z+t.x*2.297*s,.231,.491,.001,gold,Math.atan2(t.x,t.z),-q,0,57)
  }

  // Catenaries at two different heights. The five-line stave has cast notes.
  for(const [id,i,j,r,w,y] of [[106,3.5,-1.5,0,30.4,10],[106,6.5,-1,q,53.2,12.1],[107,0,1.5,0,22.8,9.14]]){
    const p=frame(id,i,j,r)
    for(const s of sides){
      const x=w*.5*s
      p(k.clusteredPier,m.bronze,x,0,-.396,.138,y,.145,brass)
      for(const h of [2.51,y-1.893,y])p(k.abacus,m.bronze,x,h,-.396,.32,.19,.316,gold)
      p(k.pinnacle,m.bronze,x,y+.19,-.396,.438,1.87,.367,gold)
      p(k.garnet,m.glow,x,y+.424,-.093,.169,.682,.15,glint)
    }
    const sag=u=>2.24*(1-u*u)
    const wires=join(Array.from({length:5},(_,a)=>grid(24,1,(u,v)=>[
      w*(u-.5),y-.476*a-sag(2*u-1)-v*.048,-.396])))
    p(wires,m.bronze,0,0,0,1,1,1,gold)
    if(id===107)for(const [j,n] of [[-4,3],[-3,1],[-1,4],[0,2],[1,2],[3,4],[4,0]]){
      const x=j*2.28,h=y-sag(j*.2)-n*.476
      p(disc,m.glow,x,h,-.311,.409,.277,1,glint,0,0,.43)
      p(cube,m.bronze,x+.316,h+.866,-.311,.12,1.612,.138,gold)
      p(k.pennon,m.bronze,x+.593,h+1.114,-.311,.284,.619,.232,gold)
    }
  }
  // The dial over the north passage is carried by the gate piers, above
  // the moving portal. The south terrace has the moon over its brass orrery.
  const clock=frame(18,0,.5)
  clock(disc,m.plain,0,10.56,.07,3.164,3.164,1,ebony)
  clock(k.dialRim,m.bronze,0,10.56,.143,3.28,3.28,2.76,gold)
  clock(k.ratchet,m.bronze,0,10.56,.196,4.54,4.54,1,brass)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    clock(k.star,m.glow,2.637*Math.sin(a),10.56+2.637*Math.cos(a),.214,.136,i%3?.216:.393,.129,glint,0,0,-a)
  }
  for(const s of sides){
    clock(cube,m.bronze,s*3.139,9,.09,.167,3.22,.19,gold)
    clock(s<0?k.leftPinion:k.pinion,m.bronze,s*2.857,9.26,.168,2.881,4.43,.74,gold)
    clock(cube,m.bronze,.063*s,11.649,.311,.123,2.438,.118,gold,0,0,-.056*s)
  }
  const crescent=frame(102,0,2.303)
  crescent(k.moon,m.bronze,0,8.33,-.397,4.57,4.66,3.18,gold,0,0,1.043)
  crescent(disc,m.glow,1.13,9.436,-.418,1.684,1.684,1,new T.Color(1.24,1.52,2.17))
  for(const s of sides){
    crescent(cube,m.bronze,1.28*s,2.668,-.491,.182,5.114,.163,brass)
    crescent(k.pinnacle,m.bronze,1.28*s,5.091,-.491,.369,1.217,.427,gold)
  }
  const bridge=frame(108,0,1.5)
  for(const s of sides){
    const arc=u=>[s*(11.42-8.04*(1-Math.cos(u*q))),3.411+9.91*Math.sin(u*q),-.553]
    const bow=grid(26,6,(u,v)=>{
      const [x,y,z]=arc(u),r=.239*Math.cos(2*PI*v)
      return [x+s*r*Math.cos(u*q),y+r*Math.sin(u*q),z+.197*Math.sin(2*PI*v)]
    })
    bridge(bow,m.bronze,0,0,0,1,1,1,gold)
    bridge(cube,m.bronze,11.42*s,1.82,-.55,.391,3.57,.387,brass)
    for(let j=0;j<9;j++){
      const [x,y,z]=arc((j+1)/9)
      const dx=x-11.42*s,dy=y-3.486
      bridge(cube,m.bronze,x-dx/2,y-dy/2,z,.046,Math.hypot(dx,dy),.047,gold,0,0,-Math.atan2(dx,dy))
    }
    bridge(k.pinion,m.bronze,s*3.386,13.24,-.573,1.302,1.55,.726,gold,s<0?PI:0)
    bridge(k.star,m.glow,s*3.386,13.32,-.301,.333,.528,.176,glint)
  }
  const tail=frame(109,0,4.303)
  const fan=grid(8,23,(u,v)=>{
    const w=2*u-1
    return [w*(1.473+.086*Math.cos(PI*v*22))*Math.sin(PI*v)**.49,13.42*v,.139*(1-w*w)+1.26*v*v]
  })
  const spine=grid(1,18,(u,v)=>[(u-.5)*.126,12.83*v,.159+1.148*v*v])
  for(let n=-5;n<=5;n++){
    const a=n*.223,j=Math.abs(n),h=1-.044*j,d=.088-.234*j
    tail(fan,m.plain,0,2.794,d,1,h,1,n%2?pearl:0xe3dffc,0,0,a,128)
    tail(spine,m.bronze,0,2.794,d,1,h,1,gold,0,0,a,118)
    tail(k.star,m.glow,-11.74*h*Math.sin(a),2.794+11.74*h*Math.cos(a),d+1.154,.131,.489,.124,glint,0,0,a,94)
  }
  for(let j=-3;j<=3;j++){
    const a=j*.305
    tail(fan,m.plain,0,2.963,.221,1.037,.517,.456,0xffdab3,0,0,a,108)
    tail(spine,m.bronze,0,2.963,.224,1.16,.517,.456,gold,0,0,a,108)
  }
  tail(k.dialRim,m.bronze,0,3.181,.417,2.719,2.719,1.88,gold)
  const z=layout.zones.get(109)
  lanterns.push(V(z.x,z.h+5.64,z.z-30.27))
}

function shutters({scene,kit,layout,m,cube,ring,put,lanterns}){
  const {actor,finish}=mechanisms({scene,moving,place})
  for(const g of layout.survey.devices){
    const {x,h,z,angle}=g.edge
    const grid=actor(g.name,x,h,z,angle,g,108,1.4,(mat,t)=>mat.makeTranslation(0,6.5*fade(t,0,1),0))
    for(let i=-6;i<=6;i++){
      const y=8-.052*i*i
      grid(cube,m.bronze,i*.4,y*.5,0,.087,y,.12,brass)
      grid(kit.grilleSpike,m.bronze,i*.4,.07,0,1.4,1.36,1.22,silver)
    }
    for(const y of [1,3,4.8])grid(cube,m.bronze,0,y,0,5.31,.115,.18,brass)
    for(const s of sides){
      grid(ring,m.bronze,0,3,s*.18,1.16,1.16,1.1,brass)
      grid(kit.garnet,m.glow,0,3,s*.19,.48,1.6,.18,rose)
    }
    const t=g.trigger,a=t.x+2.31,b=t.z+2.31,y=t.h
    layout.block(a,b,.78,.78,2.61).layer=y
    const p=front(put,a,y,b,-3*q/2)
    p(kit.clusteredPier,m.edge,0,0,0,.59,1.33,.59,silver)
    p(kit.abacus,m.bronze,0,0,0,.635,.196,.638,brass)
    p(kit.abacus,m.bronze,0,.964,0,.591,.087,.584,brass)
    p(kit.abacus,m.bronze,0,1.23,0,.64,.28,.64,brass)
    p(kit.escutcheon,m.edge,0,1.37,0,.64,1.06,.19,silver)
    p(kit.vineCrest,m.bronze,0,1.37,.09,.64,1.06,.18,brass)
    p(kit.vineCrest,m.bronze,0,1.37,-.241,.64,1.06,.18,brass,PI)
    p(kit.garnet,m.glow,0,1.65,-.268,.153,.43,.119,ice)
    const lever=actor(g.name,a,y+1.57,b,-3*q/2,g,74,.8,(mat,t)=>mat.makeRotationZ(.86-1.72*fade(t,0,1)))
    lever(cube,m.bronze,0,.51,.23,.09,1.14,.1,brass)
    lever(kit.garnet,m.glow,0,1,.23,.19,.56,.21,ice)
    lanterns.push(V(a,y+2,b))
  }
  for(const {cell:t,nx,nz} of layout.ports){
    const p=front(put,t.x+nx*3.8,t.h,t.z+nz*3.8,Math.atan2(-nx,-nz))
    p(cube,m.plain,0,3.96,-.36,6.16,8,.37,ebony)
    for(const s of sides){
      p(cube,m.bronze,1.2*s,3,.11,.083,6,.08,brass)
      p(kit.pinnacle,m.edge,3.22*s,4.9,0,.93,7.11,.93,silver,0,0,0,197)
      p(kit.garnet,m.glow,2.18*s,3,.14,.18,2,.17,ice)
    }
    p(ring,m.glow,0,3,0,1.67,1.67,1,ice)
    p(kit.moon,m.bronze,0,3,.21,1.42,1.42,.22,brass)
  }
  for(const z of layout.zones.values()){
    const device=layout.survey.devices.some(g=>g.id===z.id)
    if(!device&&!['入口','宝箱','祭坛','休息'].includes(z.type))continue
    put(ring,m.glow,z.x,z.h+.034,z.z,1.56,1.56,.6,device?ice:rose,0,-q)
  }
  return finish()
}

export function buildDistrict(parts){
  const {layout,flight,stage}=parts
  skyline({...parts,layout:layout.avenue,underground:true})
  // Hundreds of small pendants and candle cups can share simpler cuts.
  // Keep the full crystal mesh on the turntable and the two swan harps.
  const fittings={...parts,kit:{...parts.kit,
    garnet:new T.OctahedronGeometry().scale(1,.5,.71).translate(0,.5,0),
    lampBell:rings([[0,.334],[.04,.35],[.16,.233],[.26,.121],[.323,0]],8,5)
  }}
  galleries(fittings)
  proscenia(fittings)
  rituals(fittings)
  buildHall(fittings)
  furnish(fittings)
  rigging(fittings)
  for(const s of layout.steps)flight(s)
  const dance=buildStage(parts),move=shutters(parts)
  return (dt,pos)=>{dance(dt,pos);move(dt,pos,stage.value)}
}
