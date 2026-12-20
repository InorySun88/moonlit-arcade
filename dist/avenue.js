import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,grid} from './geometry.js'
import {front} from './outer-gate.js'
import {wallFittings} from './outer-fittings.js'
import {buildVotives} from './votive.js'
import {fittings} from './avenue-plan.js'
import {avenueFoundations} from './avenue-foundations.js'
import {skyline} from './avenue-skyline.js'
import {avenueMonuments} from './avenue-monuments.js'

const sides=[-1,1],iron=0x282a3d,slate=0x52566a,ash=0x939198,bone=0xe3dac9
const jade=0x32635e,blue=0x234369,wine=0x872238,gold=0xeebb73,brass=0xb37c47
const fire=new T.Color(4.6,1.61,.37),ice=new T.Color(.34,1.92,2.86),red=new T.Color(2.86,.07,.12)
const roof=z=>z.height<0?6.92:z.type.includes('Boss')?12.7:z.district===3?7.7:8.26
const tint=z=>[wine,wine,blue,jade,0x62243b,wine,blue][z.district]

// Ground-level rooms form two continuous street fronts. Cut the doors from
// the very edges used by collision, including the flights below street level.
function precinct(parts){
  const {layout,m,kit:k,box,put,cube,cap,plane,drum,disc,ring,arch,lanterns,candles}=parts
  const build=wallFittings(parts),bays=new Map()
  const column=(p,x,y,z,r,h)=>{
    p(k.clusteredPier,m.edge,x,y,z,r,h,r,ash,0,0,0,58)
    p(k.abacus,m.edge,x,y,z,r*1.3,.41,r*1.3,bone)
    p(k.abacus,m.bronze,x,y+h-.25,z,r*1.32,.22,r*1.32,brass)
  }
  function flame(p,s,y,light){
    p(k.lampBell,m.bronze,s,y,.76,.84,.83,.84,brass)
    p(k.garnet,m.glow,s,y+.175,.76,.121,.492,.121,light)
    p(cube,m.bronze,s,y-.083,.54,.093,.11,.57,gold)
  }
  function door(e){
    const {angle,x,z,h,cell,other,gate}=e,p=front(put,x,h,z,angle)
    if(e.promenade||e.stair)return
    const a=cell.zone,b=other.zone
    const enclosed=a.inside||b.inside
    if(!enclosed&&!gate&&a.district===b.district)return
    const top=Math.max(a.inside?roof(a):0,b.inside?roof(b):0)
    // The opening is 4.2 m clear between the fluted piers.
    for(const s of sides){
      if(enclosed)p(cube,m.stone,s*3.04,top*.5,0,1.57,top,.73,slate,0,0,0,96)
      column(p,s*2.35,0,0,.34,4.48)
      for(const face of sides){
        const q=front(put,x,h,z,angle+(face>0?0:PI))
        q(cube,m.trim,s*2.35,.38,.16,1.01,.63,.81,bone)
        q(cube,m.bronze,s*2.35,.735,.16,.98,.08,.88,gold)
        flame(q,s*2.36,2.06,gate?ice:fire)
      }
    }
    if(enclosed){
      p(k.spandrel,m.stone,0,4.18,.34,2.32,2.49,.7,slate,0,0,0,98)
      p(cube,m.stone,0,(top+6.7)/2,0,4.67,top-6.64,.7,slate,0,0,0,98)
    }
    p(arch,m.edge,0,4.24,0,.705,.68,1.42,bone)
    for(const f of sides){
      const q=front(put,x,h,z,angle+(f>0?0:PI))
      q(k.escutcheon,m.bronze,0,5.6,.61,.46,.93,.13,gold)
      q(k.garnet,m.glow,0,5.86,.66,.109,.36,.109,gate?ice:fire)
      q(cube,m.bronze,0,.026,.28,4.46,.045,.064,gold)
    }
    if(enclosed)lanterns.push(V(x,h+2.6,z))
  }
  for(const e of layout.arches)door(e)
  const isLadder=e=>layout.avenuePlan.ladders.some(g=>
    e.cell===g.foot&&e.nz===1||e.cell===g.trigger&&e.nz===-1)
  for(const e of layout.walls){
    const {h,x,z,base,angle,cell,other,port,nx,nz}=e
    if(isLadder(e)||port&&port.room!==68)continue
    const a=cell.zone,b=other?.zone,p=front(put,x,h,z,angle)
    if(port){
      // A sealed, glazed door at the same height as the 01 barrel wharf.
      p(cube,m.stone,0,3.53,0,7.6,7.1,.65,iron)
      p(k.ogive,m.ruby,0,0,.52,2.33,6.23,.21,bone)
      p(k.archivolt,m.edge,0,0,.69,2.39,6.29,.32,bone)
      p(k.giltRib,m.bronze,0,0,.79,2.27,6.23,.2,gold)
      p(k.vineCrest,m.bronze,0,1.94,.87,1.09,1.54,.16,gold)
      for(const s of sides)flame(p,s*2.55,1.9,fire)
      continue
    }
    const top=Math.max(a.inside?a.height+roof(a):h+1.08,b?.inside?b.height+roof(b):h+1.08)
    const high=a.inside||b?.inside
    const support=!other&&base>=0&&base<=.1?4.8:.62
    const H=top-base+support
    box(x,top-H/2,z,7.61,H,high?.72:.52,m.stone,high?slate:ash,angle,high?132:88)
    if(high){
      p(cube,m.edge,0,top-h-.23,0,7.62,.386,.94,bone,0,0,0,108)
      p(cube,m.bronze,0,top-h-.53,0,7.6,.083,.848,brass,0,0,0,72)
    }else{
      p(cube,m.edge,0,.998,0,7.62,.209,.716,bone,0,0,0,101)
      p(cube,m.bronze,0,.824,0,7.61,.061,.61,brass)
      if(a.district===3&&cell.h>=17.9&&cell.h<19){
        for(const s of [-1,0,1]){
          p(cube,m.stone,s*2.53,1.43,0,1.14,.81,.69,ash,0,0,0,150)
          p(cube,m.edge,s*2.53,1.87,0,1.27,.15,.81,bone,0,0,0,146)
        }
      }
    }
    for(const [t,sign] of [[cell,1],[other,-1]]){
      if(!t||t.cut)continue
      const r=angle+(sign>0?0:PI),q=front(put,x,t.h,z,r),zone=t.zone
      if(high){
        const H=top-t.h,sill=t.h<0?.81:1.58
        column(q,-3.39,0,.37,.32,H-.42)
        q(cube,m.trim,0,.36,.394,7.61,.69,.18,ash)
        q(cube,m.bronze,0,.718,.479,7.61,.078,.11,brass)
        if(H>5.8){
          const lit=(t.u+2*t.v+t.id)%3!==0,rich=t.id%4===0||zone.type.includes('Boss')
          q(k.ogive,lit?(zone.district===2||zone.district===6?m.glass:m.ruby):m.plain,0,sill,.414,1.48,H-1-sill,.1,lit?bone:iron,0,0,0,67)
          q(k.archivolt,m.edge,0,sill,.533,1.54,H-1-sill,.19,ash,0,0,0,65)
          q(k.giltRib,m.bronze,0,sill,.574,1.47,H-1-sill,.1,brass)
          if(lit)q(rich?k.regalLight:k.tracery,m.edge,0,sill,.51,1.46,H-1-sill,.095,bone,0,0,0,68)
          if(rich)for(const s of sides)q(k.pennon,m.cloth,s*2.64,H-4.25,.53,.59,3.53,.49,tint(zone))
          if(!lit)flame(q,2.73,1.77,t.h<0?fire:ice)
        }
      }
      if(!fittings[t.id]||t.mirror||t.bolt||t.returnMirror||t.steps||t===zone.shrine)continue
      if(!bays.has(t.id))bays.set(t.id,[])
      bays.get(t.id).push({x,z,r,t,nx:-nx*sign,nz:-nz*sign})
    }
  }
  for(const a of layout.zones.values()){
    const {id,cells,inside,height:y,d,w}=a
    const x=cells[0].x+3.8*(d-1),z=cells[0].z-3.8*(w-1)
    if(inside){
      const h=roof(a)
      box(x,y+h,z,7.6*d,.49,7.6*w,m.stone,slate,0,126)
      box(x,y+h+.193,z,7.6*d+.15,.291,7.6*w+.15,m.edge,tint(a),0,130)
      // A vaulted canopy follows the long axis. The bindings sit above the camera.
      const north=w>=d,len=north?w:d,width=north?d:w
      for(let i=0;i<len;i++){
        const u=(i-(len-1)/2)*7.6
        const e=front(put,x+(north?0:u),y,z+(north?u:0),north?0:PI/2)
        e(arch,m.edge,0,h-2.55,0,width*1.13,.61,1.11,ash)
        for(const side of sides)e(cube,m.bronze,side*width*3.31,h-1.62,0,.15,3.27,.15,brass)
      }
      if(cells.length>=4){
        put(drum,m.bronze,x,y+h-1.46,z,.06,2.94,.06,brass)
        put(ring,m.bronze,x,y+h-2.78,z,1.62,1.62,1.32,brass,0,PI/2)
        for(let j=0;j<8;j++)put(k.garnet,m.glow,x+1.612*sin(j*PI/4),y+h-2.89,z+1.612*cos(j*PI/4),.074,.33,.074,y<0?fire:ice)
        lanterns.push(V(x,y+3.64,z))
      }
      if(y===0&&cells.length>=5&&Math.abs(x)>65&&id%3===0){
        const H=9+id%5,c=tint(a)
        put(drum,m.stone,x,y+h+H*.5,z,4.12,H,4.12,ash,0,0,0,212)
        put(drum,m.edge,x,y+h+H,z,4.57,.75,4.57,bone,0,0,0,212)
        put(cap,m.edge,x,y+h+H+6,z,4.83,12,4.83,c,0,0,0,275)
        put(k.spire,m.bronze,x,y+h+H+11.4,z,1.21,2.61,1.21,gold,0,0,0,207)
      }
    }
    if(y>=0&&!cells.some(t=>t.cut)){
      box(x,y-1.45,z,7.6*d-.06,2.1,7.6*w-.06,m.stone,slate,0,167)
    }
    if(a.shrine){
      const t=a.shrine
      put(disc,m.seal,t.x,t.h+.014,t.z,2.31,2.31,1,bone,0,-PI/2)
      candles(t.x-2.48,t.h,t.z+.56,6,.26)
    }
    const list=bays.get(id)
    if(!list)continue
    for(const [i,key] of fittings[id].entries()){
      const {x,z,r,t,nx,nz}=list[(Math.floor(i*list.length/fittings[id].length)+id)%list.length]
      const {meshes,size,light}=build(key)
      const scale=Math.min(1.5,4.59/size.x,4.36/size.y,2.14/size.z)
      const d=.62+size.z*scale*.5,X=x+nx*d,Z=z+nz*d
      for(const {g,mat,tint} of meshes)put(g,mat,X,t.h,Z,scale,scale,scale,tint,r,0,0,32)
      layout.block(X,Z,(nz?size.x:size.z)*scale*.46,(nx?size.x:size.z)*scale*.46,size.y*scale).layer=t.h
      if(light)lanterns.push(V(X+light.x*scale,t.h+light.y*scale,Z+light.z*scale))
    }
  }
}

// The Eagle has an empty centre: street below, open crown walk above.
// The hanging brass badge is visible looking south from the chapel.
function eagle({put,kit:k,cube,cap,m,arch,drum,ring}){
  const h=17.92
  for(const s of sides){
    const p=front(put,0,0,-152+3.76*s,s>0?0:PI)
    p(arch,m.edge,0,9.6,0,1.34,1.74,1.48,bone,0,0,0,361)
    p(k.spandrel,m.stone,0,9.54,.06,4.19,6.64,.82,slate,0,0,0,352)
    for(const j of sides){
      p(k.clusteredPier,m.edge,4.66*j,0,0,.68,16.56,.73,bone,0,0,0,234)
      p(cube,m.stone,j*10.1,8.7,0,10.31,17.4,1.28,slate,0,0,0,240)
      for(const x of [7.3,12.28]){
        p(k.ogive,m.glass,j*x,.83,.834,2.04,13.54,.28,bone,0,0,0,197)
        p(k.tracery,m.edge,j*x,.83,1,2.04,13.54,.195,bone,0,0,0,185)
      }
      for(let i=0;i<3;i++){
        const x=j*(15.2+i*13.54)
        p(k.clusteredPier,m.stone,x,-5,0,1.78,h+4.47,1.98,ash,0,0,0,266)
        p(arch,m.edge,x+6.77*j,7.68,0,1.89,2.13,1.48,bone,0,0,0,301)
        p(k.spandrel,m.stone,x+6.77*j,7.61,0,5.93,8.18,1,slate,0,0,0,249)
      }
      // Piers sit beyond each lip so one can cross the bridge uninterrupted.
      p(k.clusteredPier,m.stone,8.5*j,h,.87,.832,11.7,1,bone,0,0,0,340)
      p(k.pinnacle,m.edge,8.5*j,h+11,.87,1.42,9.86,1.45,slate,0,0,0,340)
      p(k.pennon,m.cloth,8.5*j,h+2.27,1.89,1.5,8.92,.75,s*j<0?wine:blue,0,0,0,227)
    }
    p(arch,m.edge,0,26.67,1,2.51,2.36,1.24,bone,0,0,0,340)
    p(cube,m.edge,0,h-.46,0,113.81,1.04,1.68,ash,0,0,0,344)
    p(cube,m.bronze,0,h-1.07,.51,113.81,.24,.78,gold,0,0,0,344)
    p(k.crownMark,m.bronze,0,15.13,.99,1.91,1.91,.21,gold,0,0,0,188)
    p(ring,m.bronze,0,35.45,1.02,4.92,4.92,2.42,gold,0,0,0,376)
    p(k.sun,m.glow,0,35.45,1.11,1.68,2.09,.27,fire,0,0,0,376)
    for(const j of sides)for(let i=0;i<5;i++){
      p(j<0?k.leftPinion:k.pinion,m.bronze,j*1.41,34.4-i*.38,1.09-i*.15,1.12,11.9-i*.77,1.51,i%2?jade:gold,0,0,-j*(.89+i*.153),378)
    }
  }
  for(const s of sides)for(const u of [9,13,17]){
    const x=s*53.2,z=7.6*(1-u)
    put(k.pinnacle,m.edge,x,5.7,z,2.71,11,2.72,slate,0,0,PI,195)
    put(drum,m.edge,x,14.11,z,3.52,.55,3.52,bone,0,0,0,186)
    put(cap,m.bronze,x,3.34,z,.65,5.79,.69,brass,0,PI,0,188)
  }
}

function march(parts){
  const {m,kit:k,put,box,plane,drum,ring,disc,cube,lanterns,candles,roses}=parts
  const flat=(g,mat,x,y,z,w,d,c,r=0,far=121)=>put(g,mat,x,y,z,w,d,1,c,r,-PI/2,0,far)
  // A pair of continuous gilded channels leads from the hinges to the stair.
  flat(plane,m.carpet,0,.007,-113.99,3.64,250.74,wine,0,285)
  for(const s of sides){
    for(const [x,w,c] of [[1.82,.16,gold],[1.98,.033,bone],[2.23,.085,brass]])
      flat(plane,m.bronze,x*s,.014,-113.99,w,250.74,c,0,283)
    for(let i=0;i<=32;i++){
      const z=-7.6*i
      flat(k.star,m.bronze,s*2.23,.026,z,.218,.42,gold)
      flat(k.star,m.glow,s*1.8,.024,z,.072,.108,fire)
    }
    // The pool is shallow enough to wade, with a cutout for each side door.
    for(const [i,n] of [[3,5],[7,3],[15,4]]){
      const z=7.6*(1-i-(n-1)/2)
      flat(plane,m.tide,s*7.69,.012,z,6.37,7.6*n-.66,0x48817a,0,129)
      for(const t of sides){
        box(s*7.69,.08,z+t*(3.8*n-.34),6.48,.16,.28,m.edge,bone)
        box(s*7.69+3.19*t,.08,z,.29,.16,7.6*n-.39,m.edge,bone)
      }
    }
    for(const u of [1,4,7,10,16,18,24,28,31,33]){
      const x=10.74*s,z=7.6*(1-u)+1.81
      const p=front(put,x,0,z,-s*.52)
      const c=s<0?wine:blue
      p(drum,m.edge,0,.89,0,.61,1.78,.61,slate,0,0,0,105)
      p(drum,m.bronze,0,7.3,0,.095,14.6,.095,gold,0,0,0,151)
      p(k.pinnacle,m.bronze,0,14.46,0,.31,1.46,.32,gold,0,0,0,162)
      p(cube,m.bronze,0,13.35,0,3.28,.148,.15,gold,0,0,0,157)
      p(k.pennon,m.cloth,0,4.13,.06,1.37,9.15,.63,c,0,0,0,164)
      p(s<0?k.crownMark:k.dialRim,m.bronze,0,9.2,.13,.93,1.61,.15,gold,0,0,0,134)
      p(k.garnet,m.glow,0,1.49,0,.28,1.51,.28,s<0?fire:ice)
      lanterns.push(V(x,2.19,z))
    }
    for(const i of [0,2,4,6]){
      const x=s*10.53,h=(i+1)*4.48,z=-7.6*(33+i)
      put(k.pinnacle,m.edge,x,h+1,z,1.27,8,1.27,bone,0,0,0,176)
      put(k.garnet,m.glow,x,h+4.42,z,.24,1.87,.24,fire)
      candles(x-s*1.2,h,z+.22,7,.38,true)
    }
    for(const x of [2.8,5.2,8.7,11.7,14.8]){
      candles(x*s,31.36,-304.49,11,.47,true)
      roses(x*s,31.39,-304.41,1.43,18)
    }
  }
  for(const u of [2,9,14,17,26,32]){
    const z=7.6*(1-u),r=u===17?3.38:1.53
    flat(disc,m.seal,0,.025,z,r,r,bone)
    flat(ring,m.bronze,0,.024,z,r,r,gold)
    for(let i=0;i<12;i++)flat(k.star,m.bronze,r*1.14*sin(i*PI/6),.039,z+r*1.14*cos(i*PI/6),.091,.218,gold,-i*PI/6)
  }
  // One cavalry standard snapped across the Queen's empty stirrup.
  for(const s of sides){
    const p=front(put,6.31*s,0,-130,-s*.36)
    p(k.brokenBlade,m.edge,0,1.24,0,4,12,.41,bone,0,0,s*.19,146)
    p(k.bladeTip,m.bronze,0,1.38,.11,4,12,.37,gold,0,0,s*.19,141)
    p(drum,m.bronze,0,1.01,0,.86,2,.86,brass)
    p(ring,m.bronze,0,1.18,0,1.88,1.89,1,gold)
    p(drum,m.glow,0,1.54,.04,.33,1.09,.47,fire)
  }
  avenueMonuments(parts)
}

function libations({layout,m,kit:k,cube,put,box,drum,cap,arch,ring,plane,lanterns}){
  // Red and gold freight rails lead between the intake, well and north exit.
  for(const id of [202,203,205,29,206,207,208,66]){
    const a=layout.zones.get(id)
    for(const t of a.cells){
      if(t.cut)continue
      const cross=id===206||id===207||id===66
      if(cross?t.u!==22:t.v!==44)continue
      const p=front(put,t.x,t.h,t.z,cross?PI/2:0)
      for(const s of sides){
        p(cube,m.bronze,s*.85,.04,0,.09,.077,7.6,gold)
        for(let i=-2;i<=2;i++)p(cube,m.trim,s*.855,.025,i*1.5,.38,.056,.29,ash)
      }
    }
  }
  const x=-30.4,z=-136.8
  const p=front(put,x,-40.32,z)
  p(cube,m.stone,0,31.47,0,61,1.82,52,iron)
  p(k.winePan,m.bronze,0,1.33,0,10.91,4.71,10.91,brass)
  p(drum,m.tide,0,1.16,0,10.47,.08,10.47,wine)
  p(k.carafe,m.ruby,0,8,0,.498,.412,.498,new T.Color(1.62,.116,.23),0,0,0,112)
  for(let i=0;i<12;i++){
    const a=tau*i/12
    p(k.carafeRib,m.bronze,0,8,0,.5,.412,.5,gold,a)
    if(i%3)continue
    p(drum,m.bronze,6.23*sin(a),22.16,6.23*cos(a),.121,17.21,.121,brass)
    p(k.garnet,m.glow,8.42*sin(a),14.43,8.42*cos(a),.28,1.39,.28,red,a)
    p(k.clusteredPier,m.stone,10.35*sin(a+PI/4),-3.11,10.35*cos(a+PI/4),1.31,34,1.3,slate)
  }
  for(const [h,r] of [[8,2.01],[13.4,7.35],[15,7.49],[24,1.75],[26,3.1]]){
    p(ring,m.bronze,0,h,0,r,r,1.73,gold,0,PI/2)
  }
  p(drum,m.glow,0,4.61,0,.234,6.91,.234,red)
  p(cap,m.glow,0,1.88,0,.79,1.32,.79,red)
  for(const t of layout.tiles.values()){
    if(t.zone.district!==4||t.zone.inside||t.cut||t.steps)continue
    const dx=t.x-x,dz=t.z-z
    const well=Math.max(Math.abs(dx),Math.abs(dz))<=15.3
    if(!well)box(t.x,t.h+7.1,t.z,7.63,.45,7.63,m.stone,iron)
    if(well&&Math.abs(dx)>14.9&&Math.abs(dz)<10){
      const a=front(put,t.x,t.h,t.z,dx>0?PI/2:-PI/2)
      a(arch,m.edge,0,3.4,0,1.06,.78,1.11,ash)
      for(const side of sides){
        a(k.clusteredPier,m.stone,side*3.42,0,0,.271,3.58,.271,ash)
        a(k.lampBell,m.bronze,side*3.1,2.34,.11,1,1,1,gold)
        a(k.garnet,m.glow,side*3.1,2.58,.11,.096,.45,.09,fire)
      }
      lanterns.push(V(t.x,t.h+2.66,t.z))
    }
  }
}

export function buildAvenue(parts){
  skyline({...parts,approach:true})
  avenueFoundations(parts)
  eagle(parts)
  precinct(parts)
  march(parts)
  libations(parts)
  buildVotives(parts)
}

// Use the same 3D coordinates for oblique views from 01 and 04. Interiors,
// collisions, appliances and point lights belong only to the active district.
export function avenueBackdrop(parts,offset){
  const {m,cube,plane,layout:{avenue:layout}}=parts
  function put(g,mat,x,y,z,w=1,h=w,d=w,c,r,rx,rz,range=39){
    if(!offset&&z< -315&&z> -863&&Math.abs(x)<407)return
    if(offset&&z>11.401)return
    const reach=range>=700?range+offset:Math.max(453,range)
    if(offset&&z< -70-reach&&y<290)return
    parts.put(g,mat,x,y,z-offset,w,h,d,c,r,rx,rz,reach)
  }
  const box=(x,y,z,w,h,d,mat=m.stone,c,r,far)=>put(cube,mat,x,y,z,w,h,d,c,r,0,0,far)
  const distant={...parts,layout,put,box}
  skyline({...distant,approach:true})
  eagle(distant)
  for(const a of layout.zones.values()){
    if(a.height<0||a.district>3)continue
    const x=a.cells[0].x+3.8*(a.d-1),z=a.cells[0].z-3.8*(a.w-1)
    const top=a.height+(a.inside?roof(a):0)
    box(x,top-1,z,a.d*7.6,2,a.w*7.6,m.stone,ash,0,422)
    if(!a.inside)put(plane,m.floor,x,top,z,a.d*7.6,a.w*7.6,1,bone,0,-PI/2)
  }
  if(offset){
    put(plane,m.carpet,0,.018,-113.99,3.64,250.74,1,wine,0,-PI/2)
    avenueMonuments(distant)
  }
}
