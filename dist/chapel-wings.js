import * as T from './vendor/three.js'
import {PI,V,grid,join,cos,sin} from './geometry.js'

const bay=7.6,half=3.8,sides=[-1,1]
const bronze=0xbf8c49,pewter=0xc2d5df,lead=0x393a4d,basalt=0x343649
const honey=new T.Color(3.19,1.43,.291),frost=new T.Color(.23,1.05,1.74)
const styles={
  west:{spring:8.7,stone:0x9996a6,floor:0xa69db1,rib:0xe5d9cd,accent:0x84253c},
  court:{stone:0x9296ad,floor:0xa2bbca,rib:0xd9e0ec,accent:0x505976},
  bell:{spring:17.8,stone:0x727088,floor:0x827487,rib:0xccbba7,accent:0x5c3035},
  east:{spring:12.6,stone:0x9aaebf,floor:0xc1d4df,rib:0xe1efff,accent:0x36658b},
  water:{spring:6.6,stone:0x617688,floor:0x729095,rib:0x9ebec2,accent:0x267183},
  sacristy:{spring:7.8,stone:0x947e81,floor:0xbda9a4,rib:0xcab89f,accent:0x561f33},
  apse:{spring:15.6,stone:0xa198ae,floor:0xb9b1c5,rib:0xe1dbd7,accent:0x842339},
  roof:{stone:0x626179,floor:0x7a8599,rib:0xc1cbde,accent:0x443c60},
  gallery:{spring:9.73,stone:0x91869a,floor:0xaeafc3,rib:0xbdbdd2,accent:0x653552}
}
const ours=t=>styles[t.zone.kind]

// A quarter of a pointed groin. The diagonal from the clustered pier
// to the vault boss carries a lower, V-shaped stone rib.
function groin(){
  const profile=u=>Math.sqrt(u*(1.48-.48*u))
  const skin=grid(5,5,(u,v)=>[bay*(u-.5),profile(Math.max(u,v)),bay*(v-.5)])
  const rib=grid(9,2,(u,v)=>{
    const t=u*u,d=(v-.5)*.44,a=bay*(t-.5)
    return [a+d,profile(t)-.093+Math.abs(d)*.56,a-d]
  })
  return {skin,rib}
}

export function buildWings({layout,kit,m,put,box,cube,plane,lanterns,craft,beamSites}){
  const {skin,rib}=groin()
  const dye=kind=>({west:1,water:3,east:3,apse:0,bell:2,sacristy:5,court:1,gallery:4,roof:0})[kind]
  const shard=new T.OctahedronGeometry()
  const fence=join(Array.from({length:13},(_,i)=>new T.BoxGeometry(.055,.88,.072).translate(.55*(i-6),.548,0)))
  const grate=join(Array.from({length:24},(_,i)=>new T.BoxGeometry(.88,.052,.059).translate(0,0,bay*(i-11.5)/24)))
  function face({x,h,z,angle},side=1){
    const r=side<0?angle+PI:angle,c=cos(r),s=sin(r)
    return (g,mat,u,y,v,w,H,d,tint,range=79,rot=0,rx=0,rz=0)=>
      put(g,mat,x+c*u+s*v,h+y,z-s*u+c*v,w,H,d,tint,r+rot,rx,rz,range)
  }

  function lamp(x,y,z,cold=false){
    put(shard,m.glow,x,y,z,.206,.372,.206,cold?frost:honey,0,0,0,91)
    put(kit.lampBell,m.bronze,x,y+.243,z,.842,.76,.842,bronze,0,0,0,32)
    put(kit.lampBell,m.bronze,x,y-.25,z,.701,.67,.701,bronze,0,PI,0,32)
    if(!cold)lanterns.push(V(x,y,z))
  }

  function pier(t,H){
    const {i,j,x,z,h,id}=t
    // The last nave pier already bears this corner of the wind chest.
    if(id===60&&i===2&&j===38)return
    const adj=t.links.filter(e=>e.to.id===id&&!e.to.step)
    const east=adj.find(e=>e.to.i===i+1)
    if(!east||!adj.some(e=>e.to.j===j+1)||!east.to.links.some(e=>e.to.id===id&&e.to.j===j+1&&!e.to.step))return
    const {rib}=ours(t),a=x+half,b=z-half
    layout.block(a,b,.739,.739,H).layer=h
    put(kit.clusteredPier,m.edge,a,h,b,.585,H,.585,rib,0,0,0,123)
    for(const level of [0,H-.87]){
      put(kit.abacus,m.edge,a,h+level,b,.736,.89,.736,rib,PI/8,0,0,66)
      put(kit.abacus,m.bronze,a,h+level+.26,b,.787,.159,.787,bronze,PI/8,0,0,48)
    }
    box(a,h+H-.056,b,1.67,.288,1.67,m.trim,rib,0,65)
    if(Math.hypot(i+.5-t.zone.i,j+.5-t.zone.j)<3.71){
      for(const v of [1.197,2.042,H-.937])put(kit.plinth,m.bronze,a,h+v,b,.631,.124,.639,bronze,0,0,0,44)
      const r=Math.atan2(t.zone.x-a,t.zone.z-b)
      const p=craft.at(a,h,b,r)
      p(kit.escutcheon,m.bronze,0,2.868,.695,.483,1.066,.207,bronze)
      p(kit.sun,m.bronze,0,3.38,.794,.295,.451,.063,0xffd78a)
      if(t.zone.kind!=='bell'&&t.zone.kind!=='apse'&&H>7.8){
        craft.standard(p,0,4.231,.746,H-5.328,dye(t.zone.kind),1.36)
      }
    }
    if(t.zone.kind==='bell'||t.zone.kind==='apse'){
      for(const d of sides){
        put(kit.cornerShaft,m.bronze,a+d*.482,h+.82,b,.117,H-1.6,.117,bronze,0,0,0,45)
        const p=craft.at(a,h,b,d===1?0:PI)
        craft.standard(p,0,H*.432,.793,Math.min(5.367,H*.376),dye(t.zone.kind),1.479)
      }
    }
    box(a,h+2.18,b+.705,.145,.128,.65,m.bronze,bronze,0,52)
    lamp(a,h+2.49,b+.89,t.zone.kind==='water')
  }

  // The same pier grid continues around the reentrant corners of a room.
  const rows=new Map(),heights=new Map()
  for(const t of layout.tiles.values()){
    const k=t.j*256+t.i
    if(!rows.has(k))rows.set(k,[])
    rows.get(k).push(t)
  }
  for(const col of rows.values())for(const t of col){
    const s=ours(t)
    if(!s?.spring||t.step)continue
    // Under the wash apron there is a single high chamber with daylight
    // entering at the shaft. The bridge over the apse has no roof.
    if([32,33,34,44,55,57,98].includes(t.id))continue
    let H=heights.get(t.id)??([87,22].includes(t.id)?21.16:s.spring+3.64)
    for(const q of col)if(q.h>t.h)H=Math.min(H,q.h-t.h-(q.step?3.98:1.25))
    heights.set(t.id,H)
  }
  const ceiling=t=>t?.id===44?19.24:t&&!t.step?heights.get(t.id)||0:0
  function corona(t,H){
    const p=craft.at(t.x+half,t.h,t.z-half)
    const y=Math.min(H-2.629,8.52)
    const r=t.zone.kind==='water'?.946:1.291
    p(cube,m.bronze,0,(y+H)*.5,0,.06,H-y,.061,bronze,0,0,0,57)
    for(const v of [y,y+.159])p(craft.hoop,m.bronze,0,v,0,r,r,1,bronze,0,-PI/2,0,49)
    for(let i=0;i<8;i++){
      const a=i*PI/4,x=r*.967*sin(a),z=r*.967*cos(a)
      if(i%2===0){
        p(cube,m.bronze,x*.5,y+r*.707,z*.5,.043,1.719*r,.043,bronze,a,-.616,0,46)
        p(shard,m.bronze,x,y-.172,z,.066,.227,.069,bronze,0,0,0,31)
      }
      p(cube,m.plain,x,y+.294,z,.102,.417,.102,pewter,a,0,0,37)
      p(shard,m.glow,x,y+.548,z,.064,.159,.064,t.zone.kind==='water'?frost:honey,0,0,0,47)
    }
    p.light(0,y+.366,0)
  }
  // The fractured wing at the northern bell is missing three flight feathers.
  const feather=grid(6,12,(u,v)=>{
    const x=(u-.5)*(.16+.91*sin(PI*Math.pow(v,.657)))
    return [x+.37*v*v,-v,.126*(1-2*Math.abs(u-.5))+.143*sin(v*PI)]
  },false,true)
  function bellWings(p,y){
    for(const s of sides){
      p(craft.timber,craft.inlay,3.147*s,y-.142,-.521,6.441,.412,.673,pewter,0,0,-s*.371,78)
      p(kit.windlass,m.bronze,s*2.16,y+.124,.645,2.655,2.655,1.613,bronze)
      const reach=s<0?8:5
      for(let j=0;j<reach;j++){
        const a=s*(.176+j*.064),u=s*(1.96+j*.503),v=y-.446-.048*j*j
        const length=j<5?3.511+j*.299:4.834-.176*(j-5)
        p(feather,m.edge,u,v,-.771-.198*j,s*1.318,length,1.901,pewter,0,0,a,65)
        p(cube,m.bronze,u+.32*length*sin(a),v-.32*length*cos(a),-.531-.198*j,.048,.671*length,.073,bronze,0,0,a,47)
        p(kit.abacus,m.bronze,u,v-.028,-.644-.198*j,.274,.274,.206,bronze)
      }
      for(let i=0;i<5;i++){
        const x=s*(1.997+.814*i),u=y-.434-.12*i*i
        p(kit.link,m.bronze,x,u,-.634-.271*i,1.844,.74,.653,bronze,0,0,-s*.513)
        p(kit.garnet,m.glow,x,u-.279,-.212-.271*i,.109,.267,.091,frost)
      }
    }
  }
  // The hoists span one roof bay. The clapper hangs above head height
  // even over the visitor route through the open shell.
  function hangingBell(t,H,r,empty=false){
    const p=craft.at(t.x,t.h,t.z),base=3.424+r*.559
    const y=base+2.051*r
    craft.bourdon(p.offset(0,base,0),r,empty)
    if(t.id===106)bellWings(p,y)
    if(t.id===39){
      for(const [v,w] of [[.076,.877],[.244,.721],[.514,.602],[.879,.484]]){
        p(craft.hoop,m.bronze,0,base+v*r,0,w*r,w*r,1,bronze,0,-PI/2)
      }
      p(kit.sun,m.bronze,0,base+1.72*r,0,.433*r,.426*r,.322,bronze,0,PI/2)
      p.light(0,base+1.014*r,0)
    }
    p(craft.timber,craft.inlay,0,y,0,r*2.678,.297*r,.412*r,pewter,0,0,0,84)
    p(kit.plinth,m.bronze,0,y-.174,0,.406*r,.341,.284*r,bronze)
    for(const s of sides){
      const u=r*1.111*s
      p(cube,m.bronze,u,(H+y)/2,0,.184,H-y,.197,bronze,0,0,0,71)
      p(kit.ratchet,m.bronze,u,y,.363*r,1.182*r,1.182*r,1.76,bronze)
      p(cube,m.bronze,u*.5,y+.364*r,0,1.266*r,.117*r,.123*r,bronze,0,0,s*.574)
      p(cube,m.edge,u,H-.982,0,.761,1.711,.824,basalt)
      p(craft.drop,m.glow,u,y-.674*r,0,.128,.276,.123,honey)
    }
    p.light(0,base+.103,r+.743)
  }
  function vault(t){
    const {x,h,z,i,j}=t,style=ours(t),H=ceiling(t)
    const rise=Math.min(H*.247,3.64),spring=H-rise
    const r=i%2===0?(j%2===0?-PI/2:PI):(j%2===0?0:PI/2)
    put(skin,m.stone,x,h+spring,z,1.001,rise,1.001,style.stone,r,0,0,78)
    put(rib,m.edge,x,h+spring,z,1,rise,1,style.rib,r,0,0,51)
    box(x,h+H+.185,z,bay,.366,bay,m.edge,lead,0,163)
    if(i%2===0&&j%2===0)pier(t,spring)
    if(t.zone.kind==='bell'&&H>13){
      const u=i-t.zone.i,v=j-t.zone.j
      if(t.id===16&&Math.abs(u)===1&&v===2)hangingBell(t,H,2.137)
      if(!u){
        if(t.id===39&&v===1)hangingBell(t,H,3.146,true)
        if(t.id===81&&v===1)hangingBell(t,H,2.584)
        if(t.id===105&&v===3)hangingBell(t,H,2.273)
        if(t.id===106&&v===2)hangingBell(t,H,1.991,true)
      }
    }
    if(i%2&&j%2){
      const u=i+.5-t.zone.i,v=j+.5-t.zone.j
      if(Math.hypot(u,v)<2.38&&H>9.01)corona(t,H)
      put(kit.sun,m.bronze,x+half,h+H-.336,z-half,.85,1,.72,bronze,0,PI/2,0,47)
      put(shard,m.glow,x+half,h+H-.43,z-half,.138,.265,.138,honey,0,0,0,48)
    }
  }

  // The statue terrace keeps its centre aisle, but its south arch is one
  // bay east. Shift the last two bays together, including both trim lines.
  const terraceStrip=width=>grid(1,1,(u,v)=>[(u-.5)*width+(1-v)*half,(v-.5)*bay,0])
  const terracePaving=terraceStrip(3.29),terraceTrim=terraceStrip(.073)

  function pavement(t){
    const {x,h,z}=t,style=ours(t)
    if(t.zone.kind==='water'&&t.i===t.zone.i){
      // A recessed runnel goes beneath iron gratings, flush with the paving.
      for(const s of sides){
        box(x+s*2.108,h-.413,z,3.384,.81,bay,m.stone,basalt,0,157)
        put(plane,m.floor,x+s*2.108,h,z,3.384,bay,1,style.floor,0,-PI/2,0,146)
        box(x+s*.49,h-.01,z,.187,.052,bay,m.bronze,bronze,0,62)
      }
      put(plane,m.tide,x,h-.127,z,.89,bay,1,0x1c7588,0,-PI/2,0,146)
      put(grate,m.bronze,x,h-.007,z,1,1,1,bronze,0,0,0,36)
    }else{
      box(x,h-.413,z,bay,.81,bay,m.stone,basalt,0,181)
      put(plane,m.floor,x,h,z,bay,bay,1,style.floor,0,-PI/2,0,167)
    }
    if(t.zone.kind==='water'&&[77,78,87,89,91].includes(t.id)&&t.j===t.zone.j&&t.i!==t.zone.i){
      put(plane,m.tide,x,h+.009,z,bay,.862,1,0x166781,0,-PI/2,0,87)
      put(grate,m.bronze,x,h+.028,z,1,1,1,bronze,PI/2,0,0,43)
      for(const s of sides)box(x,h+.032,z+.485*s,bay,.041,.137,m.bronze,bronze,0,52)
    }
    if(ceiling(t)&&t.id!==44)vault(t)
    // The pilgrim's way runs along the axis, not along the paving joints.
    const {kind}=t.zone
    if((t.i===t.zone.i||t.j===t.zone.j)&&kind!=='water'&&kind!=='roof'&&kind!=='gallery'){
      for(const s of sides){
        const horizontal=t.i!==t.zone.i
        const u=horizontal?0:s*2.193,v=horizontal?s*2.193:0
        box(x+u,h+.019,z+v,.054,.018,bay,m.bronze,bronze,horizontal?PI/2:0,49)
        if(t.i!==t.zone.i||t.j!==t.zone.j)put(shard,m.bronze,x+u,h+.026,z+v,.137,.019,.351,bronze,horizontal?PI/2:0,0,0,37)
      }
    }
    if(t.i===t.zone.i&&kind!=='water'&&kind!=='sacristy'){
      if(t.id===66&&(t.j===51||t.j===52)){
        const start=x+(52-t.j)*half
        put(terracePaving,m.edge,start,h+.011,z,1,1,1,lead,0,-PI/2,0,118)
        for(const s of sides)put(terraceTrim,m.bronze,start+s*1.594,h+.025,z,1,1,1,bronze,0,-PI/2,0,74)
        if(t.j%2===0)put(kit.sun,m.bronze,start+half*.5,h+.037,z,.79,1.524,.113,bronze,0,-PI/2,0,52)
        return
      }
      const crimson=kind==='apse'||kind==='bell'||kind==='west'
      put(plane,crimson?m.carpet:m.edge,x,h+.011,z,crimson?3.83:3.29,bay,1,crimson?0xf6bbb0:lead,0,-PI/2,0,118)
      for(const s of sides)box(x+s*1.594,h+.019,z,.073,.012,bay,m.bronze,bronze,0,74)
      if(t.j%2===0)put(kit.sun,m.bronze,x,h+.037,z,.79,1.524,.113,bronze,0,-PI/2,0,52)
    }
  }

  // The upper wash apron and the lower conduit share a single open shaft.
  const shaft=(i,j)=>i>=21&&i<=23&&j>=16&&j<=21
  const facingWell=({cell:t,nx,nz})=>shaft(t.i+nx,t.j-nz)
  function rail(e){
    const {cell:t,x,h,z,nx,nz}=e,p=face(e),style=ours(t)
    const cloister=t.zone.kind==='court',n=Math.abs(t.i+3*t.j)
    e.open='sky'
    if(!e.other&&((t.mirror||t.returnMirror)&&nz===1||t.bolt&&nz===-1||
        layout.chapel.ladders.some(g=>g.foot===t&&nz===1||g.trigger===t&&nz===-1)))return
    p(cube,m.edge,0,.089,0,7.61,.176,.297,lead,174)
    p(cube,m.edge,0,1.006,0,7.61,.163,.277,style.rib,156)
    p(fence,m.bronze,0,0,0,1,1,1,bronze,84)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*3.65,0,0,.169,1.124,.171,style.rib)
      p(kit.pinnacle,m.bronze,s*3.65,1.115,0,.149,.38,.158,bronze,43)
    }
    p(kit.escutcheon,m.bronze,0,.207,.148,.351,.759,.29,bronze,54)
    p(kit.sun,m.glow,0,.625,-.15,.183,.299,.072,honey,52)
    if(n%4===0)lamp(x,h+1.39,z,t.zone.kind==='water')
    if(cloister){
      p(kit.spandrel,m.stone,0,4.56,.345,3.19,5.4,.69,style.stone,183)
      p(kit.archivolt,m.edge,0,4.56,.483,3.15,5.4,.964,style.rib,146)
      p(kit.giltRib,m.bronze,0,4.56,-.487,3.15,5.4,.019,bronze,54)
      for(const s of sides)p(kit.clusteredPier,m.edge,s*3.497,0,0,.434,8.01,.45,style.rib,148)
      p(cube,m.trim,0,10.41,0,7.63,.35,1.134,style.rib,172)
      p(cube,m.edge,0,10.75,0,7.64,.39,1.348,lead,173)
      p(kit.pinnacle,m.edge,3.49,10.93,0,.671,3.86,.67,style.rib,229)
    }
    const arcade=t.zone.kind==='roof'||t.zone.kind==='gallery'||t.id===98
    if(arcade){
      // Pointed, roofless openings. The balustrade below stays continuous
      // even on the upper edges shared with the adjacent ambulatory.
      const spring=t.zone.kind==='roof'?6.741:5.538
      for(const s of sides){
        p(kit.clusteredPier,m.edge,s*3.62,0,0,.238,spring+.27,.31,style.rib,106)
        for(const v of [1.095,spring-.201])p(kit.abacus,m.bronze,s*3.614,v,0,.299,.213,.398,bronze,74)
      }
      p(kit.archivolt,m.edge,0,spring,.103,3.454,5.863,.673,style.rib,114)
      p(kit.giltRib,m.bronze,0,spring,-.595,3.462,5.87,.038,bronze,63)
      p(kit.archivolt,m.edge,0,spring,-.186,3.083,5.227,.533,style.rib,75)
      p(kit.giltRib,m.bronze,0,spring,-.738,3.092,5.233,.036,bronze,68)
      p(kit.sun,m.bronze,0,spring+5.481,-.414,.373,.459,.347,bronze,91)
      for(const s of sides)p(kit.pinnacle,m.bronze,3.282*s,spring-.15,-.531,.153,2.051,.168,bronze,71)
      p(kit.pinnacle,m.edge,3.602,spring+.065,.017,.473,5.91,.466,style.rib,111)
      p(kit.pinnacle,m.bronze,0,spring+5.837,0,.207,1.812,.209,bronze,92)
      const roof=t.zone.kind==='roof'
      const jamb=craft.at(x,h,z,e.angle+PI)
      const lookout=t.id===24&&nz<0&&t.i===t.zone.i
      for(const s of sides){
        p(cube,m.edge,3.44*s,spring*.5,-.398,.468,spring,.491,style.rib,83)
        p(kit.cornerShaft,m.bronze,3.432*s,.295,-.646,.068,spring-.287,.068,bronze,64)
        for(const lift of [1.181,spring-.278])p(kit.plinth,m.bronze,3.452*s,lift,-.399,.313,.217,.352,bronze,63)
      }
      if(roof&&!lookout){
        p(cube,m.trim,0,spring+6.103,-.116,7.641,.332,1.241,style.rib,103)
        p(cube,m.bronze,0,spring+5.931,-.716,7.642,.069,.091,bronze,87)
        if(n%4===0)for(const s of sides)craft.standard(jamb,s*2.533,3.061,.743,4.591,dye(t.zone.kind),1.043)
        if(nz>=0&&n%3===0&&t.id!==66)craft.window(jamb,n%2,0,1.442,.529,4.147,9.926)
      }
      if(lookout){
        // Beyond the closed parapet the deck has fallen away. A staggered
        // break leaves the sightline to the western tower and the abyss.
        for(let i=-2;i<=2;i++){
          const len=4.711+.915*sin(i*3.912)+.463*i
          p(cube,m.stone,1.321*i,-.816,len*.496,1.31,.844,len,style.stone,86,0,.131)
          p(cube,m.edge,1.321*i,-.432,len*.5,1.278,.161,len,style.rib,81,0,.131)
          p(cube,m.bronze,1.321*i,-.337,len*.496,.049,.064,len-.159,bronze,58,0,.131)
        }
        for(const s of sides){
          p(kit.counterfort,m.stone,2.873*s,-21.316,.258,.463,21.26,3.561,style.stone,144)
          p(kit.clusteredPier,m.edge,2.891*s,-1.831,2.933,.268,s>0?3.877:2.49,.29,style.rib,97)
          p(cube,m.edge,2.859*s,.934,1.491,.379,.199,3.156,style.rib,89,0,s>0?-.069:.192)
        }
      }
      if((t.id===33||t.id===34)&&n%3===2){
        craft.window(jamb,t.id===33?1:2,0,1.419,.307,4.335,8.597)
      }
      if(n%3===1){
        p(cube,m.bronze,0,spring+4.984,-.276,.045,2.033,.052,bronze,57)
        lamp(x-.276*nx,h+spring+3.942,z-.276*nz)
      }
    }
    if(!cloister&&!facingWell(e)&&!e.other){
      p(cube,m.edge,0,.029,-.69,bay,.064,1.12,lead,114)
      p(cube,m.bronze,0,.071,-1.194,bay,.052,.088,bronze,73)
      if(!arcade&&n%3===1){
        const height=5.21
        p(kit.clusteredPier,m.edge,0,-.69,.337,.513,height+.69,.563,style.rib,195)
        p(kit.abacus,m.bronze,0,height-.57,.337,.656,.631,.656,bronze,67)
        p(kit.pinnacle,m.edge,0,height,.337,.749,height*.72,.749,lead,189)
        p(kit.pennon,m.plain,0,height*.25,-.329,.76,height*.59,.743,0x84253c,104,PI)
        p(kit.sun,m.bronze,0,height*.572,-.449,.422,.881,.381,bronze,62)
      }
    }
    if(facingWell(e)){
      p(cube,m.stone,0,-.79,-.295,7.618,1.582,.59,style.stone,146)
      if(t.id===87&&nz===-1&&t.j===15)p(plane,m.tide,0,-.79,3*bay,bay,bay*6,1,0x164874,152,0,-PI/2)
    }
    // The projecting ribs below the outdoor gallery return to its piers.
    if(t.id!==98&&!cloister&&!facingWell(e)&&n%3===0&&!rows.has((t.j-nz)*256+t.i+nx)){
      p(kit.counterfort,m.stone,0,-28,.07,.891,27.86,2.48,style.stone,254)
      p(kit.flyer,m.edge,.29,-7.81,1.48,6.23,6.95,.58,style.rib,169,PI/2)
      p(kit.flyerCap,m.edge,.31,-7.81,1.48,6.23,6.95,.62,lead,118,PI/2)
    }
  }

  // A carved blind bay on internal walls, leaded glass at the perimeter.
  function reveal(e,t,side,H){
    const p=face(e,side),style=ours(t),kind=t.zone.kind
    const n=Math.abs(t.i*7+t.j*3+11*t.id)
    const high=H>14,wet=kind==='water',red=kind==='sacristy'||kind==='apse'
    const double=kind==='west'||wet||kind==='apse'&&n%5===3
    const glow=!e.other&&(n%4!==1||kind==='east')
    const a=craft.at(e.x,t.h,e.z,e.angle+(side<0?PI:0))
    const y=wet?2.19:high?2.67:1.49,w=double?1.11:2.24,l=(H-y)*(high?.77:.71)
    p(cube,m.trim,0,.53,.292,7.623,.943,.191,style.accent,66)
    if(!wet){
      for(let j=-2;j<=2;j++)craft.panel(a,8,1.343*j,.527,.403,1.302,.891,pewter,0,0,39)
    }
    p(cube,m.edge,0,1.041,.384,7.631,.148,.182,style.rib)
    p(cube,m.trim,0,H*.788,.344,7.645,.459,.453,style.rib,104)
    for(const s of double?sides:[0]){
      if((glow&&n%5!==4||n%3===0)&&(!wet||n%3===1)){
        const motif=wet?3:kind==='east'?n%3?3:0:red&&n%4===2||kind==='bell'&&n%3===0?2:
          (s>0?n%2:1-n%2)
        craft.window(a,motif,s*1.37,y,.457,2*w,l)
        continue
      }
      const u=s*1.37
      p(kit.ogive,glow?(red?m.ruby:m.glass):m.plain,u,y,.331,w,l,.049,glow?pewter:style.accent,89)
      p(kit.archivolt,m.edge,u,y,.545,w,l,.261,style.rib,72)
      p(kit.giltRib,m.bronze,u,y,.566,w,l,.047,bronze,36)
      if(!wet)p(kind==='bell'||red?kit.regalLight:kit.tracery,m.edge,u,y,.426,w,l,.088,basalt,55)
      else for(const d of [-1,0,1])p(cube,m.bronze,u+.526*d,y+l*.304,.461,.054,l*.615,.091,bronze,42)
      if(!glow&&!wet){
        // Blind lancets hold embroidered panels, never a painted sky.
        // The supporting rail and the brass trim sit in front of the stone.
        const variant=(n+t.id+(s===1?1:0))%3
        const width=w*1.356,base=high?y+l*.145:y+l*.1
        const height=l*.601
        craft.standard(a,u,base,.581,height,dye(kind),width)
        if(variant===1){
          for(const d of sides)p(cube,m.bronze,u+w*.868*d,y+l*.298,.507,.058,l*.562,.072,bronze,47)
        }else if(variant===2)craft.medallion(a,12+t.id%4,u,y+l*.818,.523,w*.31)
      }
    }
    p(cube,m.edge,0,y-.046,.35,5.347,.185,.583,style.rib,87)
    p(kit.clusteredPier,m.edge,-3.429,0,.304,.34,H*.8,.354,style.rib,92)
    p(kit.abacus,m.bronze,-3.429,H*.778-.32,.304,.457,.336,.477,bronze,43)
    if(high&&n%3===0){
      for(const s of sides){
        craft.standard(a,s*2.66,H*.374,.789,H*.378,dye(kind),1.212)
      }
    }
    if(wet&&n%3===0){
      for(const s of sides){
        p(cube,m.bronze,s*2.968,H*.409,.704,.187,H*.813,.203,bronze,53)
        for(const y of [1.1,3.279,H*.749])p(kit.plinth,m.bronze,s*2.968,y,.704,.182,.236,.181,lead,37)
      }
      p(cube,m.bronze,0,H*.811,.697,6.062,.207,.206,bronze,55)
    }
    if(n%3===0){
      const d=side*.74
      p(cube,m.bronze,-3.43,2.029,.578,.117,.138,.503,bronze,48)
      lamp(e.x+d*e.nx-side*3.43*e.nz,t.h+2.381,e.z+d*e.nz+side*3.43*e.nx,wet)
    }
  }

  function wall(e){
    const {x,z,angle:r,h,cell:t,other:q}=e
    if(t.step)return
    if(!q&&(!ceiling(t)||facingWell(e))){rail(e);return}
    if(!ceiling(t)&&!ceiling(q)){rail(e);return}
    const style=ours(t),H=Math.max(ceiling(t),ceiling(q))+.392
    box(x,h+H/2-.092,z,7.607,H+.182,.58,m.stone,style.stone,r,254)
    reveal(e,t,-1,ceiling(t)||H)
    if(q)reveal(e,q,1,ceiling(q)||H)
    if(!q&&h>25&&!rows.has((t.j-e.nz)*256+t.i+e.nx)){
      const p=face(e)
      p(cube,m.edge,0,H-.56,0,7.66,.663,1.04,style.rib,178)
      p(kit.clusteredPier,m.edge,-3.38,0,.31,.473,H,.493,style.rib,231)
      p(kit.ogive,m.glass,0,1.57,.33,2.08,H*.693,.047,pewter,125)
      p(kit.tracery,m.edge,0,1.57,.58,2.08,H*.693,.199,lead,87)
      p(kit.pinnacle,m.edge,-3.38,H-.46,.31,.69,5.416,.69,lead,228)
    }
  }

  function passage(e){
    const {cell:t,other:q,nx,nz,h,x,z}=e,p=face(e)
    if(!x&&[57,98].includes(t.id)&&[57,98].includes(q.id))return
    const {stone,rib}=ours(t)
    const H=Math.max(ceiling(t),ceiling(q))+.386
    if(e.stair){
      if(H>7)p(cube,m.stone,0,(H+7)*.5,0,7.62,H-7,.48,stone,165)
      return
    }
    const peak=H>13?10.2:7.7,lintel=peak*1.058
    if(H>lintel)p(cube,m.stone,0,(H+lintel)*.5,0,7.63,H-lintel,.68,stone,196)
    p(kit.spandrel,m.stone,0,0,.352,3.17,peak,.704,stone,156)
    p(kit.archivolt,m.edge,0,0,.594,2.715,peak,1.19,rib,147)
    if(!ceiling(t)||!ceiling(q)){
      p(cube,m.trim,0,lintel+.27,0,7.67,.68,1.27,rib,180)
      for(const s of sides){
        p(kit.clusteredPier,m.edge,s*3.32,0,0,.665,peak+2.72,.678,rib,228)
        p(kit.pinnacle,m.edge,s*3.32,peak+2.48,0,.86,6.44,.86,lead,226)
        p(kit.lancetHood,m.edge,0,lintel+.61,.796*s,3.712,3.866,.49,rib,164,s>0?0:PI)
        p(kit.sun,m.glow,0,lintel+1.1,s*.87,.74,1.18,.51,honey,114)
      }
    }
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*3.146,0,0,.607,peak*.55,.593,rib,125)
      p(kit.abacus,m.edge,s*3.146,0,0,.63,.761,.634,basalt,74)
      p(kit.abacus,m.bronze,s*3.146,peak*.475,0,.651,.393,.667,bronze,65)
      p(kit.giltRib,m.bronze,0,0,.623*s,2.802,peak,.054,bronze,61,s>0?0:PI)
      for(const f of sides){
        p(cube,m.bronze,s*3.146,2.105,f*.68,.114,.125,.419,bronze,45)
        lamp(x+s*3.146*nz+f*.86*nx,h+2.481,z-s*3.146*nx+f*.86*nz)
      }
    }
  }

  // Dry landings turn under open ramps. Conduit stairs instead run in a
  // covered brick chase, with the soffit following the pitch of the treads.
  function stairBay(t){
    const {step:s,x,h,z}=t,r=s.angle
    if(s.base>10)return
    const slope=Math.atan2(s.h-s.base,s.length)
    put(cube,m.stone,x,h+7.4,z,7.69,.603,bay/cos(slope)+.05,styles.water.stone,r,-slope,0,166)
    for(const k of sides){
      const a=x+k*s.dz*half,b=z-k*s.dx*half
      box(a,h+3.6,b,.48,12.44,7.606,m.stone,styles.water.stone,r,159)
      put(cube,m.edge,a,h+5.39,b,.715,.423,bay/cos(slope)+.05,pewter,r,-slope,0,66)
    }
    if((t.i+t.j)%2===0){
      box(x,h+5.47,z,bay,.54,.604,m.trim,pewter,r,76)
      lamp(x+3.31*s.dz,h+2.97,z-3.31*s.dx)
    }
  }

  // Retaining masonry descends to the rock only on unoccupied columns.
  // Keep the full chasm between a bridge soffit and the walk beneath it.
  box(0,-9,-563,1100,12,780,m.stone,basalt,0,1100)
  const pool=layout.chapel.basin
  put(plane,m.tide,pool.x,pool.y,pool.z,4.05*bay,5.05*bay,1,0x245581,0,-PI/2,0,176)
  for(const s of sides)for(const d of sides){
    const x=pool.x+s*11.4,z=pool.z+d*15.2
    put(kit.clusteredPier,m.edge,x,pool.y-1,z,.91,13.42,.91,lead,0,0,0,121)
    put(kit.abacus,m.bronze,x,pool.y+11.86,z,1.3,.61,1.32,bronze)
    put(kit.pinnacle,m.edge,x,pool.y+12.45,z,1.17,5.4,1.17,pewter)
    put(kit.flyer,m.edge,x,pool.y+5.8,z,5.71,6.26,.81,pewter,s<0?PI:0)
    for(let i=0;i<21;i++)put(kit.link,m.bronze,x-s*1.13,pool.y+.34+i*.56,z,.62,.78,.64,bronze,i%2*PI/2,0,0,51)
    lamp(x-s*1.13,pool.y+2,z,true)
    beamSites.push([x,pool.y,z,-s,-d])
  }
  const well=layout.zones.get(87)
  for(const s of sides)beamSites.push([well.x+bay+s*9,well.h,well.z-6,s,-1])
  // Both lookouts have an engraved setting-out circle. The western
  // buttresses end at the break, while the eastern pair carry tall needles.
  const dial=new T.RingGeometry(.973,1,72)
  for(const id of [24,66]){
    const {x,h,z}=layout.zones.get(id),east=id===66
    craft.pavement(craft.at(x,h,z),12,5.418)
    for(const r of [5.88,6.39,9.21])put(dial,m.bronze,x,h+.04,z,r,r,1,bronze,0,-PI/2,0,84)
    for(let j=0;j<16;j++){
      const a=j*PI/8,len=j%4?.68:2.79
      put(kit.sun,m.bronze,x+7.758*sin(a),h+.058,z+7.758*cos(a),.55,len,.036,bronze,a,-PI/2,0,79)
    }
    for(const s of sides){
      const a=x+1.5*bay*s,b=z-half,H=east?21.71:s>0?9.3:14.73
      layout.block(a,b,1.51,1.51,H).layer=h
      put(kit.clusteredPier,m.edge,a,h,b,1.21,H,1.21,pewter,0,0,0,286)
      for(const y of [h,h+H-1.239]){
        put(kit.abacus,m.edge,a,y,b,1.48,1.24,1.48,pewter,PI/8,0,0,135)
        put(kit.abacus,m.bronze,a,y+.61,b,1.51,.194,1.51,bronze,PI/8,0,0,91)
      }
      put(kit.flyer,m.edge,a,h+4.25,b+.53,5.88,H-4.61,1.06,pewter,s>0?PI:0,0,0,191)
      craft.standard(craft.at(a,h,b),0,1.933,1.616,Math.min(H*.629,9.892),east?0:1,2.173)
      if(east)put(kit.pinnacle,m.edge,a,h+H,b,1.45,16.3,1.45,pewter,0,0,0,274)
    }
  }
  for(const t of layout.tiles.values()){
    if(!ours(t))continue
    if(t.step)stairBay(t)
    else{
      pavement(t)
      for(const {to:q} of t.links)if(q.step&&q.id===t.id&&ceiling(t)>7){
        const H=ceiling(t)+.38,r=Math.atan2(q.x-t.x,q.z-t.z)
        const x=(t.x+q.x)/2,z=(t.z+q.z)/2
        box(x,t.h+(H+7)/2,z,7.61,H-7,.52,m.stone,ours(t).stone,r,142)
        put(kit.archivolt,m.edge,x,t.h,z,3.58,7.89,.932,ours(t).rib,r,0,0,128)
        box(x,t.h+7.77,z,7.64,.389,1.114,m.trim,ours(t).rib,r,103)
        put(kit.sun,m.glow,x-sin(r)*.61,t.h+7.84,z-cos(r)*.61,.432,.781,.69,honey,r,0,0,93)
      }
    }
  }
  for(const e of layout.walls)if(!e.port&&ours(e.cell)&&(!e.other||ours(e.other))){
    wall(e)
    const t=e.cell
    const courtPool=t.i>=-17&&t.i<=-12&&t.j>=8&&t.j<=14
    if(!e.other&&!t.step&&t.id!==98&&!shaft(t.i,t.j)&&!courtPool&&!rows.get(t.j*256+t.i).some(q=>q.h<t.h)){
      const height=t.h+3
      face(e)(cube,m.stone,0,-height/2,-.315,bay,height,.56,ours(t).stone,266)
    }
  }
  for(const e of layout.arches)if(!e.gate&&ours(e.cell)&&ours(e.other))passage(e)
}
