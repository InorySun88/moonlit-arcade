import * as T from './vendor/three.js'
import {PI,cos,sin,V,join,grid} from './geometry.js'
import {furnishHalls} from './chapel-furnish.js'
import {skyline} from './avenue-skyline.js'
import {avenueFoundations} from './avenue-foundations.js'

const bay=7.6,sides=[-1,1],ash=0x79879e,jet=0x262937,gold=0xd4a160,silver=0xc0cde4,jade=0x18685d
const ghost=new T.Color(.08,2.45,1.62),ice=new T.Color(.32,1.28,2.26),amber=new T.Color(3.29,1.45,.26)

// Retain the original palace roof, upper masonry, street and neighbouring towers.
// The western plinth and the back wall are now occupied by the playable interior.
function city(parts){
  const {layout:{avenue},m,cube,kit}=parts
  let palace=false
  function put(g,mat,x,y,z,w,h,d,c,r,rx,rz,far){
    // The lower drain passes under room 69. Trim the solid rock only.
    if(x< -275&&z< -1040&&z> -1100&&g===cube&&y< -14){
      const top=y+h/2
      if(top<=-14)return
      y=(top-14)/2;h=top+14
    }
    if(x< -125&&z< -1100&&y<300){
      const dx=Math.abs(x+471.2)
      if(!palace){
        if(dx>39||z< -1281||y<132)return
      }else{
        if(dx>100.5||z< -1306||z> -1180)return
        // Keep the real pitched roofs and choir. Replace the solid
        // transept sides with open arches above the new service walks.
        if(y<51||dx>32&&y<(dx<54.8?87:dx<77.6?74:54))return
      }
    }
    // Split the old solid seat around the lantern above the moving crown.
    if(g===cube&&Math.abs(x+471.2)<.01&&w===64&&d===64&&y<100){
      for(const s of sides){
        parts.put(g,mat,x+s*22,y,z,20,h,64,c,r,rx,rz,far)
        parts.put(g,mat,x,y,z+s*22,24,h,20,c,r,rx,rz,far)
      }
      return
    }
    if(far<390&&z> -950)return
    parts.put(g,mat,x,y,z,w,h,d,c,r,rx,rz,far)
  }
  const box=(x,y,z,w,h,d,mat=m.stone,c,r,far)=>put(cube,mat,x,y,z,w,h,d,c,r,0,0,far)
  const distant={...parts,layout:avenue,put,box}
  skyline(distant)
  palace=true
  avenueFoundations(distant)
  // Four lines of buttresses pick up the three stepped roofs of the
  // transept. The roof eaves on the avenue are at 88, 75 and 55 m.
  for(const s of sides){
    const X=u=>-471.2+s*u
    for(const [u,y,top,front,back] of [[43.4,65,88,-1196,-1296],[66.2,60,75,-1185,-1289],[89,53,55,-1192,-1264]]){
      const d=front-back
      parts.box(X(u),(y+top)/2,front-d/2,22.83,top-y,d,m.stone,ash,0,370)
      for(const v of [front,back]){
        const yaw=v===front?0:PI
        for(const k of [-1,0,1])if(top>y+5){
          const a=X(u+k*6.85)
          parts.put(kit.ogive,m.glass,a,y+.87,v+.11*cos(yaw),2.67,top-y-2.64,.16,silver,yaw,0,0,240)
          parts.put(kit.regalLight,m.edge,a,y+.87,v+.23*cos(yaw),2.67,top-y-2.64,.24,jet,yaw,0,0,205)
          parts.put(kit.archivolt,m.edge,a,y+.87,v+.43*cos(yaw),2.67,top-y-2.64,.58,silver,yaw,0,0,231)
        }
      }
      parts.box(X(u),y,front-d/2,23.04,1.46,d+1.81,m.edge,silver,0,318)
      let previous
      for(const j of [-.5,3.5,7.5,9.5]){
        const z=-(157+j)*bay,a=X(u===43.4?41.8:u+2.2),r=u===43.4?15.2:11.4
        // Tie each pair of arch heads across the soffit above the west and east walks.
        const end=Math.max(back,Math.min(front,z))
        if(previous){
          const mid=(previous+end)/2,half=previous-mid
          for(const k of sides)parts.box(X(u),y-1.13,mid,2*Math.hypot(11.4,half),.82,.45,m.bronze,gold,k*Math.atan2(half,11.4),152)
          parts.put(kit.abacus,m.edge,X(u),y-1.87,mid,1.43,1.21,1.43,silver,PI/4,0,0,143)
          parts.put(kit.garnet,m.glow,X(u),y-3.37,mid,.48,2.36,.48,ice,0,0,0,125)
        }
        previous=end
        parts.put(kit.archivolt,m.edge,a,y-21,z+1.35,r,20.93,2.7,silver,0,0,0,332)
        parts.put(kit.giltRib,m.bronze,a,y-21,z+1.49,r,20.93,2.99,gold,0,0,0,237)
      }
    }
    for(const [i,top] of [[3.5,88],[7.5,88],[10.5,75],[13.5,55]])for(const j of [-.5,3.5,7.5,9.5]){
      const x=X(i*bay),z=-(157+j)*bay,H=i===3.5&&j<0?60:top
      parts.put(kit.clusteredPier,m.edge,x,-2,z,1.83,H+2,1.83,ash,0,0,0,436)
      for(const y of [0,17,26.88,32,H-2])parts.put(kit.abacus,m.bronze,x,y,z,2.09,.84,2.09,gold,0,0,0,213)
      if(j<0&&i!==3.5||i===13.5){
        parts.put(kit.pinnacle,m.edge,x,H,z,2.41,15.41,2.41,jet,0,0,0,290)
        parts.put(kit.pennon,m.plain,x,33,z+1.9,1.44,13.1,1.72,jade,0,0,0,157)
      }
      for(const y of [0,26.88,53.76])parts.layout.block(x,z,1.95,1.95,H-y).layer=y
    }
  }
}

export function buildShell(parts){
  const {layout,kit,m,put,box,cube,plane,lanterns,drum,ring}=parts
  city(parts)
  const roof={core:48,west:18,east:14,tomb:15,drain:10}
  // Covered workrooms alternate with exposed walks. Service passages
  // compress before the north court and open out again below the weir.
  const vault={8:24,11:11,12:9,13:12,14:25,16:17,19:13,20:27,24:19,25:22,
    27:25,29:18,31:13,33:17,34:11,36:18,40:14,45:22,46:15,47:13,49:20,52:16,54:21,
    59:9,61:11,63:23,67:21,69:21,71:24,75:14,77:23,78:16,80:19,83:15,86:17,
    87:22,88:12,89:24,90:11,92:10,93:23,96:38,99:12,101:10,103:22,105:12,106:21}
  const columns=new Map(),heights=new Map()
  const key=(i,j)=>j*256+i
  for(const t of layout.tiles.values()){
    const k=key(t.i,t.j)
    if(!columns.has(k))columns.set(k,[])
    columns.get(k).push(t)
  }
  for(const col of columns.values())for(const t of col){
    if(t.step)continue
    let h=heights.get(t.id)??vault[t.id]??roof[t.zone.kind]??0
    for(const q of col)if(q.h>t.h)h=Math.min(h,q.h-t.h-(q.step?3.9:1.4))
    heights.set(t.id,h)
  }
  const height=t=>t&&!t.step?heights.get(t.id):0
  function face({x,z,h,angle},side=1){
    const a=angle+(side<0?PI:0),c=cos(a),s=sin(a)
    return (g,mat,u,y,v,w,H,d,tint,range=65,r=0,rx=0,rz=0)=>
      put(g,mat,x+c*u+s*v,h+y,z-s*u+c*v,w,H,d,tint,a+r,rx,rz,range)
  }
  const prism=new T.OctahedronGeometry()
  function torch(p,u,y,v,col){
    p(kit.lampBell,m.bronze,u,y+.39,v,1.24,1.26,1.24,gold,38)
    p(kit.lampBell,m.bronze,u,y-.35,v,1.11,1.08,1.11,gold,38,0,PI)
    p(prism,m.glow,u,y,v,.24,.61,.24,col,84)
  }
  // Each four-bay fan opens from a pier into a tracery star overhead.
  const fan=grid(5,5,(u,v)=>[bay*(u-.5),Math.sqrt(Math.max(u,v)),bay*(v-.5)])
  const rib=grid(8,2,(u,v)=>{
    const t=bay*(u*u-.5),a=(v-.5)*.45
    return [t+a,u-.088+.39*Math.abs(a),t-a]
  })
  const hull=grid(18,9,(u,v)=>{
    const a=u*PI,b=v*PI
    return [1.38*cos(b)*sin(a),1.48-1.27*sin(a)*sin(b)+.51*cos(a)**4,3.12*cos(a)]
  })
  // Hang loads from pairs of real vault piers, leaving the floor and stairs clear.
  const spans=new Map()
  function truss(ids,job){
    for(const id of ids)spans.set(id,job)
  }
  const wine=0x8f1d39,wood=0x582f2a
  function girder(p,y){
    p(cube,m.plain,0,y,0,15.21,.71,.87,wood,103)
    for(const s of sides){
      p(cube,m.bronze,0,y+s*.32,0,15.24,.105,.96,gold,91)
      p(cube,m.bronze,s*5.92,y-.97,0,3.58,.38,.55,gold,90,0,0,-s*.62)
    }
  }
  function cable(p,u,v,top,y){
    p(drum,m.bronze,u,(top+y)*.5,v,.096,top-y,.096,gold,92)
  }
  // Offset pulleys, cable guides and the single row of hanging gate teeth.
  truss([8,10,13,24,25,29,31,34,40,65,76,77,81,95],(p,id,y)=>{
    girder(p,y)
    if(id===13||id===76||id===77){
      for(let k=-6;k<=6;k++){
        const l=id===13?.46:Math.min(y-4,2+Math.abs(k)*.53)
        if(id===13)p(drum,m.bronze,k*1.05,y-.54,0,.12,14.96,.12,gold,80,0,PI/2)
        else p(kit.grilleSpike,m.bronze,1.03*k,y-.31-l,0,2.8,l/.52,2.6,ash,91)
      }
      p(cube,m.bronze,0,y-1,0,14.71,.24,.39,gold)
      return
    }
    const pair=[10,24,31,81].includes(id),r=Math.min(2.7,(y-4)/2.33)
    for(const s of pair?sides:[0]){
      const u=s*3.61,h=y-1.18*r
      for(const k of sides)cable(p,u+r*.76*k,0,y,h-.82*r)
      p(kit.ratchet,m.bronze,u,h,0,r*2.42,r*2.42,3.6,id===81?jade:gold,86)
      p(drum,m.edge,u,h,.07,r*.59,1.2,r*.59,jet,80,0,PI/2)
      for(const k of sides)p(prism,m.glow,u,h,.71*k,r*.35,.56*r,.29,id===81?ghost:amber,74)
      if(id===25)for(const k of sides)cable(p,u+k*r*.39,0,h,3.9)
    }
  })
  truss([69,78,79],(p,id,y)=>{
    girder(p,y)
    const base=id===79?4.08:y*.48
    for(const s of sides){
      const u=s*2.82
      for(const k of sides)cable(p,u,k*.29,y,base)
      p(cube,m.bronze,u,base,0,.28,.24,3.87,gold)
      p(kit.lampBell,m.bronze,u,base-.05,0,1.24,1.36,1.24,gold,68,0,PI)
      p(prism,m.glow,u,base-.37,0,.17,.37,.17,ghost)
    }
    p(cube,m.plain,0,base,0,7.63,.14,.39,wood)
    p(hull,m.plain,0,base+(id===69?2.54:0),0,1.24,1.18,1.68,wood,98,PI/2,0,id===69?PI:0)
    for(const s of sides){
      p(cube,m.bronze,0,base+(id===69?.72:1.74),1.61*s,6.04,.11,.15,gold)
      p(cube,m.plain,s*2,base+1.17,0,.42,.18,3.13,ash)
    }
  })
  truss([70,73,75,86],(p,id,y)=>{
    const r=id===86?.87:.54
    for(const s of sides){
      p(drum,m.edge,0,y,s*.78, r,15.23,r,id===75?silver:jade,109,0,0,PI/2)
      for(let k=-3;k<=3;k++)p(drum,m.bronze,k*2.27,y,s*.78,r+.09,.14,r+.09,gold,82,0,0,PI/2)
    }
    for(const k of [-1,0,1]){
      const u=k*4.5,l=id===73?1.31:1.97
      p(drum,m.edge,u,y-l/2,.78,.41,l,.41,jade,79)
      p(kit.lampBell,m.bronze,u,y-l,.78,1.94,1.9,1.94,gold,80)
      p(prism,m.glow,u,y-l,.78,.21,.53,.21,ghost)
    }
  })
  // Funeral corteges pass beneath draped ribs. The east ossuary has two tiers.
  truss([9,14,20,27,45,49,54,63,83,87,89,93,96,100,102,104,105],(p,id,y)=>{
    const color=id===100?jade:id===104?wine:id===102?ash:id>=87?0x5b1738:id===49?wine:jade
    for(const lift of id===96?[0,12]:[0]){
      const H=id===96?13.6:y
      p(kit.archivolt,m.edge,0,lift,0,6.92,H,1.17,silver,109)
      for(const s of sides)p(kit.giltRib,m.bronze,0,lift,s*.63,6.91,H,.13,gold,94,s===1?0:PI)
      if(id!==93&&id!==14)for(const k of sides){
        const x=k*5.29,h=H*.79
        p(cube,m.bronze,k*5.96,lift+h,.83,3.51,.15,.15,gold,87)
        p(kit.pennon,m.plain,x,lift+h*.47,.84,1.02,h*.53,1.33,color,89)
        p(kit.escutcheon,m.bronze,x,lift+h*.69,1.08,.58,1.45,.07,gold,61)
      }
      p(kit.garnet,m.glow,0,lift+H-2.34,.01,.48,2.33,.48,id===104?amber:ice,104)
    }
  })
  truss([62,68,80,99,101,106],(p,id,y)=>{
    girder(p,y)
    const pale=id===106||id===62
    for(let k=-3;k<=3;k++){
      const u=k*1.91,h=4.57+(y-6)*(.18+.27*(1+sin(3*k+id)))
      cable(p,u,0,y,h)
      for(const s of sides)p(kit.lampBell,m.bronze,u,h+s*.82,0,2.1,1.9,2.1,gold,72,0,s===1?0:PI)
      p(kit.garnet,m.glow,u,h-.87,0,.44,1.73,.44,pale?amber:k%2?ghost:ice,96)
      for(const s of sides)p(cube,m.bronze,u+.62*s,h,0,.08,1.81,.08,gold)
    }
  })
  truss([19,33,47,52,97,103],(p,id,y)=>{
    girder(p,y)
    const n=id===103?4:2
    for(let k=-n;k<=n;k++){
      const x=k*5.8/n,h=y-.41,l=(h-3.91)*(1-.46*Math.abs(k/n))
      p(kit.brokenBlade,m.edge,x,h,0,3.16,l,.42,silver,94,0,0,PI)
      if(id!==97||k%2){
        p(cube,m.bronze,x,h-l*.59,0,.34,l*.41,.15,gold)
        p(kit.bladeTip,m.bronze,x,h,0,3.16,l,.42,gold,91,0,0,PI)
      }
      p(cube,m.bronze,x,h-.47,0,1.59,.19,.73,gold,72)
      p(prism,m.glow,x,h-.47,.43,.18,.32,.17,ice)
    }
  })
  truss([60,67,84,92,98,107],(p,id,y)=>{
    girder(p,y)
    for(const x of id===98||id===67?[-3.3,3.3]:[0]){
      const h=Math.max(4,y*.51),stone=id===84||id===92
      for(const s of sides){
        const u=x+1.85*s
        for(const k of sides)cable(p,u,.46*k,y,h)
        p(cube,m.bronze,u,h,0,.23,.2,2.74,gold)
      }
      p(kit.plinth,m.plain,x,h,0,2.95,1.34,1.08,stone?silver:wood,93)
      p(kit.plinth,m.bronze,x,h+1.34,0,3.08,.15,1.16,gold,83)
      p(kit.plinth,m.edge,x,h+1.48,0,2.81,.41,1.03,jet,79)
      for(const k of sides){
        p(cube,m.bronze,x+1.85*k,h+.96,0,.21,1.94,2.25,gold)
        p(kit.crownMark,m.bronze,x,h+.21,k*1.11,.64,.78,.08,gold,76,k>0?0:PI)
      }
    }
  })
  function chamber(t,H){
    const {x,z,h,i,j,id}=t
    const r=i%2?(j%2?PI/2:0):(j%2?PI:-PI/2)
    const spring=H*.71
    put(fan,m.stone,x,h+spring,z,1,H-spring,1,ash,r,0,0,86)
    put(rib,m.edge,x,h+spring,z,1,H-spring,1,silver,r,0,0,59)
    box(x,h+H+.23,z,bay,.47,bay,m.stone,jet,0,168)
    if(i%2||j%2)return
    for(const k of [1,256,257])if(!columns.get(key(i,j)+k)?.some(q=>q.id===id&&!q.step))return
    const a=x+3.8,b=z-3.8
    const job=spans.get(id),delta=Math.abs(i+1.5-t.zone.i)
    if(job&&delta<=(id===80||id===96||id===106||id===78?2.5:.5)&&
      [2,3,258,259].every(k=>columns.get(key(i,j)+k)?.some(q=>q.id===id&&!q.step)))
      job(face({x:a+bay,h,z:b,angle:0}),id,spring-.12)
    layout.block(a,b,.87,.87,spring).layer=h
    put(kit.clusteredPier,m.edge,a,h,b,.72,spring,.72,silver,0,0,0,98)
    for(const y of [0,spring-.68]){
      put(kit.abacus,m.edge,a,h+y,b,.92,.77,.92,jet,PI/8,0,0,69)
      put(kit.abacus,m.bronze,a,h+y+.17,b,.95,.17,.95,gold,PI/8,0,0,46)
    }
    const p=face({x:a,h,z:b,angle:i%4?0:PI})
    p(cube,m.bronze,0,2.2,.77,.18,.15,.76,gold)
    torch(p,0,2.61,1.02,t.zone.kind==='west'?amber:ghost)
    lanterns.push(V(a,h+2.6,b+(i%4?1:-1)))
  }
  const grate=join(Array.from({length:17},(_,i)=>new T.BoxGeometry(1.56,.064,.069).translate(0,0,(i-8)*bay/17)))
  function floor(t){
    const {i,j,x,z,h,zone}=t,{kind}=zone
    const main=kind==='core',wet=kind==='drain',crypt=kind==='tomb'
    const col=main?0xaeb9cf:wet?0x628986:crypt?0x928594:kind==='west'?0xb6a79d:0x9facbf
    const cross=zone.id===37||wet&&[71,73,75,78,79,84].includes(zone.id)
    const twin=wet&&[70,76,81,86].includes(zone.id)
    const path=cross?j===zone.j:twin?Math.abs(i-zone.i)===1:i===zone.i||main&&i===0
    const leaf=t.sides.find(e=>e.gate?.gap)
    if(leaf){
      const gap=leaf.gate.gap,s=leaf.cell===t?-1:1
      const p=face(leaf)
      const landing=(u,v,w,d)=>{
        p(cube,m.stone,u,-.44,v,w,.87,d,jet,136)
        p(plane,m.floor,u,0,v,w,d,1,col,133,0,-PI/2)
      }
      landing(0,s*(gap+bay)/2,bay,bay-gap)
      for(const k of sides)landing(k*3.18,s*gap/2,1.24,gap)
      p(cube,m.edge,0,-2.76,s*(gap+.18),5.14,5.52,.36,ash,93)
      p(cube,m.plain,0,-5.54,s*gap/2,5.14,.34,gap,jet,81)
      for(const k of sides)p(cube,m.edge,k*2.7,-2.76,s*gap/2,.27,5.52,gap,ash,93)
    }else if(path&&wet){
      const p=face({...t,angle:cross?-PI/2:0})
      for(const s of sides){
        p(cube,m.stone,2.28*s,-.41,0,3.04,.81,bay,jet,138)
        p(plane,m.floor,2.28*s,0,0,3.04,bay,1,col,137,0,-PI/2)
      }
      p(plane,m.tide,0,-.27,0,1.52,bay,1,0x21646d,117,0,-PI/2)
      p(grate,m.bronze,0,-.021,0,1,1,1,gold,32)
    }else{
      box(x,h-.41,z,bay,.81,bay,m.stone,jet,0,187)
      put(plane,m.floor,x,h,z,bay,bay,1,col,0,-PI/2,0,179)
      if(path){
        const w=main?4.71:crypt?zone.id===87||zone.id===89?4.32:2.21:3.32
        put(plane,main||crypt?m.carpet:m.floor,x,h+.011,z,w,bay,1,crypt?(zone.id>=99?0x692134:0x4a234b):main?0x147064:0x788da8,zone.id===37?PI/2:0,-PI/2,0,118)
        for(const s of sides){
          const u=s*(w*.5-.13)
          if(zone.id===37)box(x,h+.02,z+u,bay,.014,.081,m.bronze,gold,0,87)
          else box(x+u,h+.02,z,.081,.014,bay,m.bronze,gold,0,77)
        }
        if(!(j%2))put(kit.crownMark,m.bronze,x,h+.045,z,.84,1.49,.035,gold,0,-PI/2,0,48)
      }
    }
    // The underside of the armour court is the ceiling of the south bridge.
    if(kind==='crown'||zone.id===37||zone.id===39){
      const lower=columns.get(key(i,j)).find(a=>a.h<h&&(!height(a)||height(a)+a.h<h-3))
      if(lower&&!lower.step){
        for(const s of sides)box(x,h-.94,z,10.68,.35,.28,m.bronze,gold,s*PI/4,93)
        box(x,h-.88,z+3.7,bay,.52,.27,m.edge,silver,0,91)
        if(!((i+j)%2)){
          put(kit.abacus,m.bronze,x,h-1.35,z,.82,.43,.82,ash,0,0,0,79)
          put(prism,m.glow,x,h-1.4,z,.25,.46,.25,ice,0,0,0,93)
        }
      }
    }
    if(height(t)&&!main)chamber(t,height(t))
  }
  function stairs(t){
    const {step:s,x,h,z}=t,r=s.angle
    if(s.base>=0)return
    const slope=Math.atan2(s.h-s.base,s.length)
    put(cube,m.stone,x,h+8.1,z,7.69,.66,bay/cos(slope)+.03,ash,r,-slope,0,171)
    for(const k of sides){
      const a=x+k*s.dz*3.8,b=z-k*s.dx*3.8
      box(a,h+4,b,.57,12.57,bay,m.stone,ash,r,151)
      put(cube,m.edge,a,h+5.8,b,.93,.36,bay/cos(slope)+.02,silver,r,-slope,0,88)
    }
    if((t.i+t.j)%2===0){
      const p=face({...t,angle:r})
      p(cube,m.edge,0,5.87,0,bay,.34,.93,silver,86)
      for(const k of sides)torch(p,3.29*k,2.68,0,ghost)
    }
  }
  const fence=join(Array.from({length:15},(_,i)=>new T.BoxGeometry(.067,.98,.067).translate(.49*(i-7),.54,0)))
  function rail(e,well){
    const p=face(e),t=e.cell,n=Math.abs(t.i+t.j*5)
    e.open='sky'
    p(cube,m.edge,0,.095,0,7.62,.19,.38,jet,162)
    p(cube,m.edge,0,1,0,7.62,.17,.36,silver,139)
    p(fence,m.bronze,0,0,0,1,1,1,gold,65)
    p(kit.escutcheon,m.bronze,0,.24,-.19,.41,.82,.34,gold,48,PI)
    if(well||t.id===22||t.id===23||t.id===37)return
    if(n%3===0){
      const H=t.zone.kind==='rift'?2.6:5.7
      p(kit.clusteredPier,m.edge,0,-.81,0,.45,H+.81,.45,silver,170)
      p(kit.pinnacle,m.edge,0,H,0,.68,3.44,.68,jet,154)
      p(kit.abacus,m.bronze,0,H-.37,0,.51,.36,.51,gold)
      p(kit.pennon,m.plain,0,1.17,-.48,.61,H-1.4,.66,jade,109,PI)
      torch(p,0,2.08,-.6,ice)
    }
    if(!e.other&&!columns.has(key(t.i+e.nx,t.j-e.nz))&&n%3===0){
      p(kit.counterfort,m.stone,0,-56,-.31,1.18,55.63,2.36,ash,245)
      p(kit.flyer,m.edge,.38,-14,1.14,7.51,12.8,.76,silver,185,PI/2)
      p(kit.flyerCap,m.edge,.41,-14,1.14,7.51,12.8,.82,jet,151,PI/2)
    }
  }
  function panel(e,t,s,H){
    const p=face(e,s),{kind}=t.zone
    const high=H>30&&kind==='core',dry=kind==='west',dead=kind==='tomb'
    const n=Math.abs(t.i*3+t.j*7+t.id)
    const y=high?2.2:1.27,l=high?17.1:H*.68
    p(cube,m.edge,0,.57,.31,7.62,1.14,.29,jet,118)
    p(cube,m.bronze,0,1.15,.42,7.63,.082,.21,gold,68)
    p(kit.clusteredPier,m.edge,3.38,0,.32,.39,H,.48,silver,113)
    p(kit.abacus,m.bronze,3.38,1.15,.32,.52,.36,.49,gold,47)
    const light=!e.other&&!dead&&kind!=='drain'
    p(kit.ogive,light?m.glass:m.plain,0,y,.336,2.32,l,.04,light?silver:jet,91)
    p(kit.archivolt,m.edge,0,y,.55,2.32,l,.29,silver,74)
    p(kit.giltRib,m.bronze,0,y,.58,2.32,l,.043,gold,39)
    if(light)p(kit.regalLight,m.edge,0,y,.446,2.32,l,.055,jet,56)
    else if(dead){
      if([90,91,93,94,96,107].includes(t.id)){
        // Sealed burial niches with individual epitaph plates, flush to the wall.
        for(const u of [-1.21,1.21])for(let row=0;row<Math.min(8,(l-2)/1.46);row++){
          const v=y+row*1.43
          p(cube,m.edge,u,v+.71,.48,2.32,1.34,.21,(row+n)%3?ash:jet,93)
          p(cube,m.bronze,u,v+.73,.61,1.81,.82,.07,gold,65)
          p(cube,m.plain,u,v+.73,.66,1.71,.72,.06,jet,61)
          for(let k=0;k<3;k++)p(cube,m.bronze,u,v+.94-.21*k,.71,.52+.13*((n+row*3+k)%6),.045,.04,silver,27)
          if(!((n+row)%4))p(prism,m.glow,u-.71,v+.73,.78,.093,.23,.07,ice,67)
        }
      }else for(const u of [-1,0,1]){
        const h=u?1.7:3.09
        p(kit.urn,m.bronze,u*1.27,y,.49,1.17,h/.58,.86,u?ash:gold,46)
        p(kit.garnet,m.glow,u*1.27,y+h,.47,.16,.41,.13,ghost,72)
      }
    }else{
      p(dry?kit.ratchet:kit.crownMark,m.bronze,0,y+l*.36,.487,1.24,1.36,.21,gold,55)
    }
    if(high){
      p(cube,m.trim,0,21,0,7.64,.82,1.71,silver,154)
      p(kit.ogive,m.glass,0,24,.34,2.56,21,.042,silver,151)
      p(kit.tracery,m.edge,0,24,.42,2.56,21,.121,jet,103)
      p(kit.archivolt,m.edge,0,24,.63,2.56,21,.41,silver,132)
    }
    if(n%3===0||high)torch(p,3.38,2.63,.94,dry?amber:ghost)
  }
  // A crossed brace physically bolts the bronze leaves together; neither
  // side is a port until the burial district exists.
  function seal(e){
    const p=face(e,-1)
    p(cube,m.stone,0,7.5,0,7.63,15.52,.6,ash,148)
    p(kit.ogive,m.plain,0,0,.34,2.87,10.7,.08,jet,123)
    p(kit.archivolt,m.edge,0,0,.81,2.88,10.7,.83,silver,116)
    p(kit.giltRib,m.bronze,0,0,.84,2.88,10.7,.1,gold,91)
    p(kit.crownMark,m.bronze,0,6.17,.5,1.31,1.72,.14,gold,88)
    for(const s of sides){
      p(cube,m.bronze,s*1.16,3.04,.43,2.29,6.08,.14,0x766055)
      p(cube,m.edge,s*1.16,3.04,.53,1.99,5.67,.11,jet)
      p(cube,m.bronze,0,2.84,.66+s*.06,5.96,.28,.12,gold,81,0,0,s*.83)
      p(kit.clusteredPier,m.edge,s*3.25,0,.5,.54,12,.54,silver,111)
      torch(p,3.25*s,2.23,1.06,ghost)
    }
    p(ring,m.bronze,0,2.84,.89,1.19,1.19,3,gold,94)
    p(kit.garnet,m.glow,0,2.03,1.05,.41,1.62,.34,new T.Color(3,.055,.12),106)
    p(ring,m.bronze,0,2.84,.94,.79,.79,2,gold,92)
    for(let i=0;i<16;i++){
      const a=i*PI/8
      p(kit.grilleSpike,m.bronze,1.17*sin(a),2.84+1.17*cos(a),.89,i%4?.88:1.52,i%4?.89:1.88,1,gold,62,0,0,PI-a)
      p(prism,m.glow,.98*sin(a),2.84+.98*cos(a),1,.039,.068,.036,amber,46,0,0,-a)
    }
    lanterns.push(V(e.x,e.h+2.86,e.z+1.36))
  }
  function wall(e){
    const {cell:t,other:q,nx,nz,x,h,z,angle}=e
    if(t.step)return
    if(t.id===2&&t.i===0&&nz===-1)return seal(e)
    if(t.id===3&&q?.id===0){
      rail(e,true)
      const p=face(e)
      for(let k=-3;k<=3;k++)
        p(kit.grilleSpike,m.bronze,k,.95,0,.83,k%2?1.12:.71,.83,gold,58)
      return
    }
    const i=t.i+nx,j=t.j-nz,H=Math.max(height(t),height(q))
    const well=Math.abs(i)<=1&&j>=5&&j<=7
    if(!H||well){rail(e,well);return}
    const core=t.zone.kind==='core'||q?.zone.kind==='core'
    const p=face(e)
    if(core&&!q&&nz===1&&t.j===0&&!e.port){
      rail(e,true)
      p(kit.spandrel,m.stone,0,15,.51,3.19,15,1.02,ash,163)
      p(kit.archivolt,m.edge,0,15,.58,3.19,15,1.16,silver,146)
      for(const s of sides)p(kit.clusteredPier,m.edge,s*3.48,0,0,.42,24,.44,silver,161)
      p(cube,m.stone,0,39,0,7.62,18,.8,ash,188)
      return
    }
    // Upper gallery passes through the palace shell above the side rooms.
    if(core&&[columns.get(key(t.i,t.j)),columns.get(key(i,j))].some(col=>col?.some(a=>a.id===22||a.id===25||a.id===23))){
      p(cube,m.stone,0,13,0,7.62,26,.56,ash,165)
      p(cube,m.stone,0,42,0,7.62,12,.56,ash,165)
      p(kit.archivolt,m.edge,0,26.88,0,3.29,9.2,1.21,silver,142)
      panel(e,t,-1,Math.min(24,height(t)))
      if(q)panel(e,q,1,Math.min(24,height(q)))
      return
    }
    box(x,h+H/2,z,7.62,H+.71,.58,m.stone,ash,angle,218)
    panel(e,t,-1,height(t)||H)
    if(q)panel(e,q,1,height(q)||H)
    else if(h>=0){
      // The same wall is seen from the upper walks and from the court.
      const n=Math.abs(i+j),y=H>30?24:2.63,l=H-y-2
      p(cube,m.trim,0,H-.39,0,7.64,.99,1.63,silver,205)
      p(cube,m.bronze,0,H+.18,.16,7.66,.19,1.56,gold,135)
      p(kit.ogive,m.glass,0,y,.32,1.92,l,.08,silver,151)
      p(kit.regalLight,m.edge,0,y,.46,1.92,l,.19,jet,103)
      p(kit.archivolt,m.edge,0,y,.69,1.92,l,.38,silver,143)
      p(kit.clusteredPier,m.edge,3.49,0,.54,.73,H,.71,ash,166)
      if(n%2===0&&!columns.get(key(i,j))?.some(q=>q.h>h)){
        p(kit.pinnacle,m.edge,3.49,H,.54,1.07,n%4?6.41:12.76,1.18,jet,188)
        p(kit.abacus,m.bronze,3.49,H,.54,1.12,.61,1.13,gold,117)
      }
    }
  }
  function door(e){
    const p=face(e),H=Math.max(height(e.cell),height(e.other))
    if(e.cell.id===3&&e.other.id===0){
      for(const s of sides){
        p(kit.clusteredPier,m.edge,3.16*s,0,0,.61,2.27,.64,jet)
        p(kit.abacus,m.bronze,3.16*s,2.11,0,.73,.43,.73,gold)
        p(kit.garnet,m.glow,3.16*s,2.54,0,.31,1.41,.31,new T.Color(2.7,.087,.21))
      }
      return
    }
    const peak=e.stair?7.4:Math.min(10.6,H||8.4)
    if(H>peak)p(cube,m.stone,0,(H+peak)/2,0,7.63,H-peak+.41,.61,ash,178)
    if(e.stair)return
    p(kit.spandrel,m.stone,0,0,.38,3.19,peak,.76,ash,129)
    p(kit.archivolt,m.edge,0,0,.61,2.77,peak,1.22,silver,118)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*3.18,0,0,.61,.59*peak,.64,silver,126)
      p(kit.abacus,m.bronze,s*3.18,.46*peak,0,.71,.37,.72,gold,64)
      p(kit.giltRib,m.bronze,0,0,s*.667,2.78,peak,.069,gold,55,s<0?PI:0)
      for(const f of sides)torch(p,s*3.18,2.48,f*.71,ghost)
      if(!H)p(kit.pinnacle,m.edge,s*3.18,.58*peak,0,.77,6.33,.76,jet,161)
    }
  }
  // The hangers sit 15 cm inside the parapets. Two paired trusses carry
  // the long drop over the northern court without piers on the road below.
  function suspension(){
    const {x,z,h}=layout.zones.get(37)
    const p=face({x,h,z,angle:PI/2})
    const a=-6.5*bay,b=6.5*bay
    const cableHeight=t=>13.27+15.64*(2*t-1)**2
    const cable=grid(40,6,(u,v)=>{
      const t=2*PI*v
      return [.29*cos(t),cableHeight(u)+.29*sin(t),a+u*(b-a)]
    })
    for(const s of sides){
      const u=11.25*s
      for(const y of [0,1.1])p(cable,m.bronze,u,y,0,1,1,1,gold,189)
      for(let k=1;k<26;k++){
        const v=a+k*3.8,H=cableHeight(k/26)
        p(drum,m.bronze,u,H*.5,v,.103,H,.103,gold,145)
        p(kit.abacus,m.edge,u,H-.39,v,.47,.91,.47,jet,117)
        if(k%2===1)p(kit.garnet,m.glow,u,H-1.71,v,.29,1.36,.29,ghost,111)
      }
    }
    for(const v of [a,b]){
      p(kit.archivolt,m.edge,0,0,v+1.21,10.22,26,2.42,silver,207)
      p(kit.giltRib,m.bronze,0,0,v-Math.sign(v)*1.27,10.22,26,.08,gold,177,v<0?0:PI)
      p(cube,m.edge,0,29.48,v,24.6,1.29,2.22,jet,213)
      p(cube,m.bronze,0,30.14,v,24.71,.31,2.33,gold,174)
      p(ring,m.bronze,0,28.41,v,3.2,3.2,5,gold,192)
      p(kit.garnet,m.glow,0,26.28,v,.93,4.72,1.18,ghost,206)
      for(const s of sides){
        const u=10.96*s
        p(kit.clusteredPier,m.edge,u,-2.81,v,1.67,37,1.67,silver,223)
        for(const y of [-.26,3.29,24,28.77,33.23])p(kit.abacus,m.bronze,u,y,v,1.83,1.19,1.83,gold,147)
        p(kit.pinnacle,m.edge,u,34.1,v,2.12,16.11,2.12,jet,252)
        p(kit.pennon,m.plain,u,10.61,v-Math.sign(v)*1.75,1.67,13.21,1.41,jade,146,v<0?0:PI)
        layout.block(x+v,z-u,1.86,1.86,34).layer=h
      }
    }
  }
  suspension()
  // North court, open-air arsenal and the bridgeheads have different
  // sightlines. Keep a clear axis down the centre of each pair of bays.
  function court(id,rows,width,H){
    const {x,h,z}=layout.zones.get(id)
    for(const j of rows){
      const v=z+j*bay
      for(const s of sides){
        const a=x+s*width*bay
        const p=face({x:a,h,z:v,angle:-s*PI/2})
        layout.block(a,v,1.64,1.64,H).layer=h
        p(kit.clusteredPier,m.edge,0,0,0,1.31,H,1.31,ash,174)
        p(kit.pinnacle,m.edge,0,H,0,1.58,H*.51,1.58,jet,196)
        for(const y of [0,2.29,H-.93]){
          p(kit.abacus,m.edge,0,y,0,1.64,.91,1.64,silver,126)
          p(kit.abacus,m.bronze,0,y+.19,0,1.67,.18,1.67,gold,81)
        }
        p(kit.pennon,m.plain,0,4.34,1.39,1.39,H-5.8,1.42,id===50?0x8e213b:jade,131)
        p(kit.crownMark,m.bronze,0,H*.61,1.52,.91,1.8,.22,gold,113)
        torch(p,0,3.51,1.47,id===50?amber:ghost)
      }
      if(id===38||id===41||id===51||id===56){
        const r=width*bay
        put(kit.archivolt,m.edge,x,h,v+.76,r-.82,H,1.52,silver,0,0,0,173)
        for(const s of sides)put(kit.giltRib,m.bronze,x,h,v+s*.82,r-.8,H,.09,gold,s>0?0:PI,0,0,122)
        put(kit.garnet,m.glow,x,h+H-4.32,v,.83,4.43,.83,ice,0,0,0,153)
        if(id===51||id===56){
          const y=h+H-9
          put(kit.clusteredPier,m.bronze,x,y,v,.24,9,.24,gold,0,0,0,126)
          for(const s of sides){
            if(id===51)put(kit.halfMoon,m.bronze,x,y+.35,v,8.28,5.36,.58,silver,s>0?0:PI,0,0,125)
            else put(s===1?kit.batWing:kit.leftBatWing,m.edge,x,y+1.19,v,10,8.2,3.4,silver,0,0,0,149)
          }
          put(kit.garnet,m.glow,x,y-.95,v,.85,3.88,.89,id===56?ghost:amber,0,0,0,145)
        }
      }
    }
  }
  // Open arcades under the north crossing, high above the oath gate.
  for(const [i,j,r] of [[-1.5,22.5,3],[3.5,22.5,2],[-.5,34.5,3],[6.5,34.5,4]]){
    const x=(i-62)*bay,z=-(157+j)*bay
    for(const s of sides){
      const u=x+s*r*bay
      put(kit.clusteredPier,m.edge,u,-1,z,1.67,27.09,1.67,ash,0,0,0,203)
      for(const y of [0,3.71,16.4,24.77])put(kit.abacus,m.bronze,u,y,z,1.92,1.21,1.92,gold,0,0,0,145)
      layout.block(u,z,1.94,1.94,26).layer=0
    }
    put(kit.archivolt,m.edge,x,3,z+1.58,r*bay,21.77,3.16,silver,0,0,0,191)
    put(kit.giltRib,m.bronze,x,3,z+1.68,r*bay,21.77,3.36,gold,0,0,0,168)
    box(x,25.53,z,2*r*bay,1.31,3.55,m.edge,ash,0,181)
  }
  court(41,[-2.5,2.5],1.5,18)
  court(42,[-.5,2.5,4.5],4.5,21)
  court(50,[-4.5,-1.5,1.5,4.5],3.5,16)
  court(51,[-2.5,2.5],1.5,21)
  court(56,[-2.5,2.5],3.5,24)
  court(38,[-3.5,.5,3.5],2.5,20)
  const pavilion=layout.zones.get(38)
  for(const s of sides){
    const {x,h,z}=pavilion
    put(cube,m.stone,x+9.5*s,h+16.8,z,20.97,.62,54.8,ash,0,0,-s*.361,202)
    box(x+19*s,h+13.17,z,.78,.76,55.2,m.bronze,gold,0,191)
  }
  for(const id of [32,36,44,48,52,53]){
    const {x,z,h}=layout.zones.get(id)
    for(const r of [6.12,7.4,12.1])put(ring,m.bronze,x,h+.04,z,r,r,.69,gold,0,-PI/2,0,107)
    for(let k=0;k<16;k++){
      const r=k*PI/8
      put(kit.crownMark,m.bronze,x+10.31*sin(r),h+.051,z+10.31*cos(r),1.07,2.18,.04,gold,r,-PI/2,0,81)
    }
    if(id===44||id===48){
      for(const s of sides)for(const d of sides){
        const a=x+s*11.4,b=z+d*11.4
        layout.block(a,b,2.16,2.16,6).layer=h
        put(kit.basin,m.edge,a,h,b,1.78,1.73,1.78,silver,0,0,0,106)
        put(parts.disc,m.tide,a,h+1.4,b,1.91,1.91,1,0x429fbc,0,-PI/2,0,101)
        for(let k=0;k<8;k++){
          const r=k*PI/4
          put(kit.pinnacle,m.bronze,a+1.73*sin(r),h+1.42,b+1.73*cos(r),.48,k%2?1.6:3.28,.48,gold,0,0,0,74)
        }
        put(kit.garnet,m.glow,a,h+1.43,b,.67,4.09,.67,ghost,0,0,0,84)
      }
    }
  }

  furnishHalls({...parts,hull},workshops)
  for(const t of layout.tiles.values())if(t.step)stairs(t);else floor(t)
  for(const e of layout.walls)if(!e.port)wall(e)
  for(const e of layout.arches){
    if(!e.gate){door(e);continue}
    const H=Math.max(height(e.cell),height(e.other))
    if(H>12)face(e)(cube,m.stone,0,(H+12)/2,0,7.62,H-12,.53,ash,135)
  }
  const entry=layout.walls.find(e=>e.port?.room===0)
  // The two sides of the clerestory project above the lower workshop roofs.
  for(const side of sides)for(const j of [0,1]){
    const light=face({x:entry.x+side*7.5*bay,z:entry.cell.z-j*bay,h:0,angle:side*PI/2})
    light(cube,m.trim,0,47.61,0,7.64,.89,1.38,silver,155)
    light(kit.ogive,m.glass,0,24,.36,2.56,21,.06,silver,151)
    light(kit.tracery,m.edge,0,24,.51,2.56,21,.15,jet,126)
    light(kit.archivolt,m.edge,0,24,.8,2.56,21,.62,silver,147)
    light(kit.giltRib,m.bronze,0,24,.84,2.56,21,.09,gold,106)
    light(kit.clusteredPier,m.edge,3.38,18,.34,.46,29.61,.55,silver,141)
  }
  const p=face(entry,-1)
  p(cube,m.stone,0,30,0,7.62,36,.72,ash,151)
  p(kit.ogive,m.glass,0,13,.39,2.88,26,.053,silver,145)
  p(kit.regalLight,m.edge,0,13,.52,2.88,26,.13,jet,136)
  p(kit.archivolt,m.edge,0,13,.65,2.88,26,.33,silver,139)
}

// Leave the middle of every walking lane free. Props occupy the intersections
// between four floor slabs, with the largest item facing the approach.
function workshops({m,kit,cube,drum,ring,disc,hull},{candelabrum,spring,wheel,winch,hammer,bier,tablet,ledger,oils,mortar,spout,stall,vane}){
  const q=PI/2,wood=0x683639,wine=0x992035
  function guard(p){
    p(kit.plinth,m.edge,0,0,0,1.54,.44,1.27,ash)
    p(kit.abacus,m.bronze,0,.41,0,1.49,.28,1.2,gold)
    p(kit.clusteredPier,m.edge,0,.69,0,.88,1.27,.77,jet)
    p(kit.abacus,m.bronze,0,1.95,0,1.17,.21,1.03,gold)
    for(const [g,y,c] of [[kit.fauld,2,jet],[kit.breastplate,2.58,ash],[kit.gorget,3.65,gold],
      [kit.cheek,4.5,silver],[kit.helm,5.17,ash],[kit.visorLip,4.5,gold]])
      p(g,m.bronze,0,y,0,.46,.46,.46,c)
    p(kit.crest,m.bronze,0,5.26,0,.46,.6,.46,gold,q)
    p(kit.visorSlit,m.glow,0,5.13,.05,.5,.58,.47,ghost)
    p(kit.crownMark,m.bronze,0,3.08,1.13,.45,.51,.32,gold)
    for(const s of sides){
      p(kit.pauldron,m.bronze,s*1.31,3.08,0,.45,.47,.45,jade,0,0,s*.28)
      p(kit.binding,m.bronze,s*1.31,3.08,0,.65,.09,.8,gold,0,0,s*.28)
      p(drum,m.bronze,s*1.79,2.68,.72,.081,5.36,.081,gold)
      p(kit.brokenBlade,m.bronze,s*1.79,5.21,.8,1.43,2.84,.19,silver)
      p(kit.bladeTip,m.bronze,s*1.79,5.21,.8,1.43,2.84,.19,gold)
      p(kit.link,m.bronze,s*1.79,5.39,.71,.51,.37,.61,gold)
    }
    return [2.04,1.29,8.05]
  }
  function blades(p){
    p(kit.plinth,m.edge,0,0,0,2.04,.46,.88,jet)
    for(const s of sides)p(kit.abacus,m.bronze,s*1.6,.41,0,.38,.33,.88,gold)
    for(let i=-2;i<=2;i++){
      const u=i*.69,h=4.33-Math.abs(i)*.81
      p(kit.brokenBlade,m.edge,u,.28,.14,1.81,h,.24,silver)
      if(i%2===0)p(kit.bladeTip,m.bronze,u,.28,.14,1.81,h,.24,ash)
      p(cube,m.bronze,u,.93,0,.81,.123,.46,gold)
      p(kit.garnet,m.glow,u,.73,.26,.118,.42,.14,ice)
    }
    return [2.04,.88,4.67]
  }
  function flag(p){
    for(const s of sides){
      p(kit.clusteredPier,m.edge,s*1.38,0,0,.47,7.16,.47,silver)
      p(kit.pinnacle,m.bronze,s*1.38,7.08,0,.49,1.84,.47,gold)
      for(const y of [.46,1.76,6.35])p(kit.abacus,m.bronze,s*1.38,y,0,.54,.22,.54,gold)
    }
    p(cube,m.bronze,0,6.64,0,4.39,.13,.21,gold)
    for(const s of sides){
      p(kit.pennon,m.plain,0,.76,.16*s,1.24,5.87,1.18,s===1?wine:jade,s===1?0:PI)
      p(kit.crownMark,m.bronze,0,4.18,.34*s,.94,1.43,.33,gold,s===1?0:PI)
    }
    return [1.94,.55,8.92]
  }
  function arbalest(p){
    p(kit.gunBase,m.edge,0,0,0,1.52,1.38,1.52,ash)
    p(drum,m.bronze,0,1.31,0,.56,.9,.56,gold)
    p(kit.gunRail,m.bronze,0,2.23,0,1.52,1.52,1.52,jade,0,-.19)
    p(kit.arrowGuide,m.bronze,0,2.62,1.93,1.31,1.31,1.31,gold,0,-.19)
    for(const s of sides){
      p(kit.gunCheek,m.bronze,s*.46,2.03,0,1.46,1.4,1.4,gold,s*q)
      p(kit.bowArm,m.bronze,0,2.51,1.41,1.52,1.58,1.84,silver,0,0,-s*q)
      p(cube,m.plain,s*1.14,2.29,-.63,2.63,.045,.042,gold,.51*s,0,.17*s)
    }
    return [2.32,2.69,3.16]
  }
  function hearse(p){
    p(cube,m.plain,0,.97,0,2.74,.41,4.83,wood)
    p(kit.plinth,m.edge,0,1.15,0,1.08,1.17,2.08,ash)
    p(kit.plinth,m.bronze,0,2.32,0,1.19,.19,2.18,gold)
    p(kit.plinth,m.edge,0,2.49,0,1.14,.24,2.14,jet)
    p(kit.crownMark,m.bronze,0,2.76,.6,.87,1.57,.08,gold,0,-q)
    for(const s of sides){
      p(cube,m.bronze,0,1.96,1.44*s,2.29,1.67,.136,gold)
      for(const k of sides){
        p(ring,m.bronze,s*1.46,.87,k*1.56,.78,.78,4.03,gold,q)
        p(drum,m.bronze,s*1.47,.87,k*1.56,.17,.36,.17,jade,0,0,q)
        for(let n=0;n<4;n++)p(cube,m.edge,s*1.46,.87,k*1.56,.11,1.48,.11,ash,0,n*PI/4)
        p(kit.pinnacle,m.bronze,s*1.21,1.18,k*2.22,.226,2.11,.226,gold)
      }
    }
    return [1.71,2.47,3.32]
  }
  function skiff(p){
    p(hull,m.plain,0,0,0,1,1,1,wood)
    for(const s of sides){
      p(kit.pinnacle,m.bronze,0,1.82,s*3.07,.29,1.53,.31,gold)
      p(kit.plinth,m.edge,0,0,s*1.41,1.16,.58,.19,ash)
      for(let i=0;i<8;i++){
        const a=PI*(i+.5)/8
        p(cube,m.bronze,s*1.38*sin(a),1.47+.51*cos(a)**4,3.12*cos(a),.14,.14,Math.hypot(1.38*cos(a),3.12*sin(a))*.405,gold,-s*Math.atan2(1.38*cos(a),3.12*sin(a)))
      }
    }
    for(const z of [-1.41,0,1.41])p(cube,m.plain,0,1.18,z,2.62-z*z*.16,.16,.62,wood)
    p(drum,m.bronze,0,2.7,-1.48,.087,3.1,.087,gold)
    p(kit.pennon,m.plain,.64,2.14,-1.48,.66,2.1,1.42,jade)
    p(kit.garnet,m.glow,0,4.2,-1.48,.14,.61,.14,ghost)
    return [1.42,3.21,4.83]
  }
  function pyre(p){
    p(kit.plinth,m.edge,0,0,0,1.7,.42,1.7,ash)
    p(kit.abacus,m.bronze,0,.42,0,1.5,.29,1.5,gold)
    p(kit.basin,m.edge,0,.67,0,1.2,1.41,1.2,jet)
    p(disc,m.tide,0,1.83,0,1.23,1.23,1,jade,0,-q)
    for(let k=0;k<12;k++){
      const a=k*PI/6
      p(kit.pinnacle,m.bronze,sin(a)*1.28,1.87,cos(a)*1.28,.31,k%2?1.29:2.53,.31,gold)
      p(kit.garnet,m.glow,.71*sin(a),1.82,.71*cos(a),.196,1.4+.59*cos(a*3),.196,ghost)
    }
    p(kit.garnet,m.glow,0,1.8,0,.52,3.54,.52,ice)
    p.light(3.04)
    return [1.71,1.71,5.4]
  }
  return {
    7:[winch,guard],8:[guard,winch],9:[flag,blades],10:[winch,wheel,winch],11:[oils,mortar,ledger,oils],
    12:[hammer,ledger],13:[wheel,winch],14:[guard,hammer,wheel],
    16:[blades,guard,blades],17:[flag,vane,flag],18:[tablet,blades],19:[blades,hammer],20:[vane,flag],
    24:[wheel,winch],25:[winch,vane],26:[arbalest,arbalest,blades],
    27:[vane,ledger,pyre],29:[wheel,wheel,hammer],30:[winch,winch],31:[hammer,wheel,ledger],
    32:[guard,guard,guard,guard],33:[arbalest,blades,hammer],34:[wheel,blades],35:[winch,oils],
    36:[flag,winch],38:[vane,guard],39:[flag],40:[wheel,winch,hammer],
    41:[guard,guard],42:[flag,guard,guard],43:[flag,stall],44:[spout,spring],45:[guard,tablet,guard],
    46:[ledger,tablet,ledger,tablet],47:[stall,blades,stall],48:[guard,flag],49:[flag,guard,blades],
    50:[blades,guard,arbalest,blades],51:[vane,blades],52:[arbalest,hammer,guard,blades],53:[pyre,guard,tablet],
    54:[stall,ledger],55:[guard,pyre],56:[arbalest,flag],57:[guard,arbalest],
    58:[hearse,tablet],59:[hammer,oils],60:[hearse,hearse,winch],61:[mortar,hammer,ledger],
    62:[candelabrum,oils,candelabrum],63:[tablet,hammer,tablet],64:[spring,spout,mortar],65:[winch,hearse],
    66:[wheel,hammer],67:[hearse,hearse,hearse,ledger],68:[pyre,mortar,oils],
    69:[skiff,spout],70:[spout,wheel],71:[wheel,spout,pyre],72:[winch,spout],73:[wheel,hammer],
    74:[blades,hammer],75:[spring,mortar,spring],76:[wheel,winch],77:[spout,wheel,guard],
    78:[skiff,skiff,winch],79:[winch,skiff,flag],80:[pyre,candelabrum,candelabrum],81:[wheel,wheel],
    82:[spout,tablet],83:[guard,skiff],84:[bier,winch],85:[skiff,ledger,candelabrum],86:[spring,pyre,spout],
    87:[pyre,guard,guard],88:[tablet,bier],89:[guard,candelabrum,tablet],90:[tablet,tablet,tablet],
    91:[ledger,candelabrum,ledger],92:[bier,candelabrum],93:[tablet,hammer,pyre,ledger],
    94:[blades,tablet,tablet,hammer],95:[wheel,hearse],96:[pyre,tablet,guard],97:[blades,blades,tablet],
    98:[bier,bier,candelabrum],99:[candelabrum,pyre],100:[guard,blades,bier],101:[pyre,tablet,ledger],
    102:[vane,bier],103:[blades,pyre,blades],104:[guard,hearse,flag],105:[tablet,guard],
    106:[candelabrum,candelabrum,candelabrum,bier],107:[bier,hearse,ledger],108:[guard,guard,guard]
  }
}
