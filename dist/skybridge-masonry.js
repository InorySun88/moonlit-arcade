import * as T from './vendor/three.js'
import {grid,join,PI,V} from './geometry.js'

const {abs,min,max,sqrt}=Math
const bay=7.6,half=3.8,sides=[-1,1]
const ink=0x283247,slate=0x677793,pale=0xc8dce8,pearl=0xe7e3cb
const gilt=0xe9ba73,patina=0x265057,mint=new T.Color(.22,2.13,1.45)
const ceilings={vault:12.4,glass:15.8,hall:19,belfry:25,throne:31}
const paving={vault:0x798595,glass:0xa5d3d3,hall:0xc6ccd9,belfry:0x9aabc3,
  throne:0x888ea4,garden:0xb6d0c7,span:0xb9cadd,heart:0xe7e3d8}
const key=(i,j)=>i+256*j
function stackTiles(layout){
  const stacks=new Map()
  for(const t of layout.tiles.values()){
    const k=key(t.i,t.j)
    if(!stacks.has(k))stacks.set(k,[])
    stacks.get(k).push(t)
  }
  return (i,j)=>stacks.get(key(i,j))||[]
}
function halfRise({step:s}){
  return s?half*(s.h-s.base)/s.length:0
}

// A whole room shares a ridge. Measure the near end of each ramp above it.
export function ceilingHeights(layout,stack=stackTiles(layout)){
  const heights=new Map()
  for(const z of layout.zones.values()){
    let H=ceilings[z.kind]||0
    if(H)for(const t of z.cells)if(!t.step)
      for(const q of stack(t.i,t.j))if(q.h>t.h)H=min(H,q.h-halfRise(q)-t.h-1.55)
    heights.set(z.id,H)
  }
  return heights
}

// Nine tiles per vault. The arrises converge on a brass key above the middle bay.
function webs(){
  const arch=u=>sqrt(max(0,1-(abs(u-1.5)/1.5)**2))
  const tiles=[]
  for(const [i,j] of [[0,0],[1,0],[1,1]])
    tiles.push(grid(4,4,(u,v)=>[(u-.5)*bay,max(arch(i+u),arch(j+v)),(.5-v)*bay]))
  const rib=grid(8,2,(u,v)=>{
    const t=u*u,d=(v-.5)*.37,a=(t-1)*11.4
    return [a+d,arch(t*1.5)-.084+abs(d)*.26,a-d]
  })
  return {tiles,rib}
}

export function buildMasonry({layout,kit,m,put,box,cube,plane,cap,drum,lanterns}){
  const stack=stackTiles(layout),heights=ceilingHeights(layout,stack)
  const height=t=>t&&!t.step?heights.get(t.id):0
  const {tiles,rib}=webs()
  // The two faces of a distant arcade keep their opening even after the
  // carved arch band has dropped out of view.
  const web=join(sides.flatMap(f=>sides.map(s=>grid(4,1,(u,v)=>{
    const a=u*PI/3
    return [s*(2*Math.cos(a)-1),v?1.07:.48+.52*Math.sin(a)/Math.sin(PI/3),f*.5]
  }))))
  const turns=[0,0,1,3,0,1,3,2,2]
  const gem=new T.OctahedronGeometry()
  function face({x,h,z,nx,nz,angle}){
    return (g,mat,u,y,v,w,H,d,tint,range=48,rot=0,rx=0,rz=0)=>
      put(g,mat,x+nz*u+nx*v,h+y,z-nx*u+nz*v,w,H,d,tint,angle+rot,rx,rz,range)
  }
  function ceiling(t,H){
    const {i,j,x,h,z,id,zone}=t,glass=zone.kind==='glass'
    const a=((i-1)%3+3)%3,b=((j-1)%3+3)%3
    const rise=H*.25,y=h+H-rise
    put(tiles[(a===1)+(b===1)],glass&&a===1&&b===1?m.glass:m.stone,x,y,z,1,rise,1,glass?patina:slate,turns[a+b*3]*PI/2,0,0,97)
    if(a===1&&b===1){
      put(plane,m.edge,x,h+.009,z,4.46,4.46,1,patina,PI/4,-PI/2,0,52)
      put(kit.star,m.bronze,x,h+.024,z,1.91,1.91,.123,gilt,0,-PI/2,0,41)
      for(let k=0;k<4;k++){
        const di=k===0||k===3?-1:1,dj=k<2?1:-1
        if(stack(i+di,j+dj).some(q=>q.id===id&&!q.step))
          put(rib,m.edge,x,y,z,1,rise,1,glass?patina:pale,-k*PI/2,0,0,76)
      }
      put(kit.abacus,m.bronze,x,h+H-.56,z,.73,.62,.73,gilt,0,0,0,47)
      put(gem,m.glow,x,h+H-.61,z,.23,.55,.23,mint,0,0,0,72)
    }
    if(a!==2||b!==2)return
    for(const [u,v] of [[1,0],[0,1],[1,1]])if(!stack(i+u,j+v).some(q=>q.id===id&&!q.step))return
    const X=x+half,Z=z-half
    layout.block(X,Z,.72,.72,H).layer=h
    put(kit.clusteredPier,m.edge,X,h,Z,.528,H-rise+.42,.528,pale,0,0,0,111)
    for(const Y of [h,y-.55]){
      put(kit.abacus,m.bronze,X,Y,Z,.705,.642,.705,ink,PI/8,0,0,54)
      put(kit.abacus,m.bronze,X,Y+.42,Z,.71,.175,.71,gilt,PI/8,0,0,39)
    }
    for(const s of sides){
      put(gem,m.glow,X,h+2.85,Z+.58*s,.145,.59,.145,mint,0,0,0,51)
      put(kit.lancetHood,m.bronze,X,h+2,Z+.76*s,.31,1.44,.27,gilt,s<0?PI:0,0,0,41)
    }
    lanterns.push(V(X,h+2.83,Z+.85))
  }

  // The brass borders follow the old broken bridge axis through its open bays.
  const processional=new Set([0,1,2,3,4,38,39,40,41,29])
  function stripe(id,path){
    const {x,z,h,i,j}=layout.zones.get(id)
    const ends=path.map(([a,b],k)=>{
      const [u,v]=path[max(0,k-1)],[U,W]=path[min(path.length-1,k+1)]
      const angle=Math.atan2(v-W,U-u)
      return [bay*(a-i),bay*(j-b),-Math.sin(angle),Math.cos(angle)]
    })
    const bands=[-1,0,1].map(side=>grid(1,path.length-1,(u,v)=>{
      const [a,b,nx,nz]=ends[Math.round(v*(ends.length-1))]
      const d=side?side*1.97+(u-.5)*.115:(u-.5)*3.89
      return [a+d*nx,0,b+d*nz]
    }))
    put(bands[1],m.edge,x,h+.016,z,1,1,1,patina,0,0,0,349)
    put(join([bands[0],bands[2]]),m.bronze,x,h+.017,z,1,1,1,gilt,0,0,0,349)
  }
  stripe(3,[[47.5,0],[41,0],[37.5,1.5],[34,2],[30.5,2.5],[26,4],[21.5,6.5],[18,7],[14.5,8]])
  stripe(40,[[-8,26.5],[-8,28],[-10,29],[-14.5,27.5],[-24.5,27],[-38.5,27.5],[-49.5,28.5],[-59.5,29]])

  // Clustered shafts straddle the two-bay thresholds. There is no door here.
  const start=layout.zones.get(1)
  for(const [i,j,H] of [[37.5,1.5,21],[30.5,2.5,26],[21.5,6.5,18]]){
    const x=bay*i,h=start.h,z=start.z-j*bay
    const p=face({x,h,z,nx:1,nz:0,angle:PI/2})
    p(kit.archivolt,m.edge,0,0,1.12,7.45,H,2.24,pale,314)
    for(const s of sides){
      const u=s*bay,r=s>0?0:PI
      layout.block(x,z-u,1.29,1.17,H+12).layer=h
      p(kit.giltRib,m.bronze,0,0,s*1.19,7.59,H,.12,gilt,143,r)
      p(kit.clusteredPier,m.edge,u,0,0,1.01,H*.85,1.22,slate,266)
      for(const y of [0,1.38,H*.46,H*.82]){
        p(kit.abacus,m.edge,u,y,0,1.15,.71,1.28,pale,136)
        p(kit.abacus,m.bronze,u,y+.4,0,1.17,.244,1.3,gilt,92)
      }
      p(kit.pinnacle,m.edge,u,H*.846,0,1.34,H*.5,1.39,patina,266)
      p(kit.abacus,m.edge,u,H*.573,0,1.79,.58,1.43,pale,158)
      p(kit.lancetHood,m.bronze,0,H-.74,s*1.37,2.3,3.65,.31,gilt,154,r)
      p(kit.pinnacle,m.edge,u+s*1.33,H*.59,0,.52,6.15,.73,pale,158)
      for(const a of sides){
        p(kit.regalLight,m.bronze,u,2.47,a*1.266,.74,H*.465,.21,gilt,85,a>0?0:PI)
        p(gem,m.glow,u,3.62,a*1.25,.24,1.34,.14,mint,115)
      }
    }
    p(cube,m.bronze,0,H-1,0,.13,3.62,.13,gilt,123)
    p(gem,m.glow,0,H-3,0,.552,2.2,.552,mint,189)
    p(gem,m.glow,0,H+1.25,0,.43,1.85,.426,mint,195)
  }

  // Roof lanterns mark the bright winter houses and the royal crossing.
  for(const [id,s] of [[5,.6],[12,.8],[35,1],[42,1.87],[43,.83],[44,.94],[66,.72],[67,1.15],[69,.71],[72,.84],[73,.97],[91,.9],[93,.9]]){
    const {x,h,z}=layout.zones.get(id),y=h+heights.get(id)+.48
    const r=4.9*s
    put(drum,m.edge,x,y+r,z,r,r*2,r,slate,0,0,0,306)
    put(cap,m.edge,x,y+3.66*r,z,1.18*r,r*3.45,1.18*r,patina,0,0,0,306)
    for(const H of [.28,1.82]){
      put(drum,m.edge,x,y+H*r,z,1.17*r,.29*r,1.17*r,pale,0,0,0,285)
      put(drum,m.bronze,x,y+(H+.14)*r,z,1.19*r,.06*r,1.19*r,gilt,0,0,0,148)
    }
    for(let k=0;k<8;k++){
      const a=k*PI/4,dx=r*Math.sin(a),dz=r*Math.cos(a)
      if(k%2){
        put(gem,m.glow,x+dx,y+r,z+dz,.107*r,.51*r,.16*r,mint,a,0,0,219)
      }else{
        put(kit.clusteredPier,m.edge,x+dx,y,z+dz,.26*r,2.34*r,.26*r,pale,a,0,0,216)
        put(cap,m.edge,x+dx,y+3.12*r,z+dz,.33*r,1.76*r,.33*r,ink,a,0,0,226)
      }
    }
  }
  for(const room of layout.zones.values()){
    const {kind,cells,id}=room,H=heights.get(id)
    const rows=new Map()
    for(const t of cells)if(!t.step){
      if(!rows.has(t.j))rows.set(t.j,[])
      rows.get(t.j).push(t)
      if(H)ceiling(t,H)
      if(kind==='span'&&!processional.has(id)&&t.i===room.i&&t.j===room.j){
        put(plane,m.edge,t.x,t.h+.032,t.z,4.36,4.36,1,patina,PI/4,-PI/2,0,81)
        put(kit.star,m.bronze,t.x,t.h+.038,t.z,2.21,2.21,.094,gilt,0,-PI/2,0,61)
      }
    }
    const vertical=rows.size>max(...Array.from(rows.values(),row=>row.length))
    for(const row of rows.values()){
      row.sort((a,b)=>a.i-b.i)
      for(let k=0;k<row.length;){
        const first=row[k++]
        while(k<row.length&&row[k].i===row[k-1].i+1)k++
        const last=row[k-1],x=(last.x+first.x)/2,{h,z}=first,w=last.x-first.x+bay
        box(x,h-.452,z,w,.89,bay,m.stone,ink,0,316)
        put(plane,m.floor,x,h,z,w,bay,1,paving[kind],0,-PI/2,0,152+w/2)
        if(H)box(x,h+H+.29,z,w,.57,bay,m.edge,kind==='glass'?patina:slate,0,306)
        if(kind!=='span'||processional.has(id))continue
        const middle=vertical?room.i:room.j
        const path=vertical?first.i<=middle&&last.i>=middle:first.j===middle
        if(!path)continue
        const X=vertical?room.x:x,len=vertical?bay:w
        put(plane,m.edge,X,h+.01,z,vertical?3.46:len,vertical?len:3.46,1,patina,0,-PI/2,0,122)
        for(const s of sides)box(X+(vertical?1.69*s:0),h+.019,z+(vertical?0:1.69*s),
          vertical?.081:len,.019,vertical?len:.081,m.bronze,gilt,0,72)
      }
    }
  }

  // A diamond of forged iron between each pair of spear shafts.
  const lace=join(Array.from({length:10},(_,k)=>{
    const x=(k-4.5)*.76
    return [new T.BoxGeometry(.072,.94,.082).translate(x,.577,0),
      ...sides.flatMap(s=>sides.map(a=>new T.PlaneGeometry(.061,.55)
        .rotateZ(s*a*PI/4).translate(x+s*.187,.577+a*.192,.001)))]
  }).flat())
  function rail(e,p,n){
    e.open='sky'
    const {cell:t}=e
    p(cube,m.edge,0,.093,0,bay,.185,.32,slate,161)
    // A low sill between the two finials frames the chapel lantern below.
    if(t.id===34&&e.nz===1&&t.j===4){
      p(cube,m.bronze,0,.21,0,bay,.067,.35,gilt,95)
      for(const s of sides){
        p(kit.clusteredPier,m.edge,s*3.63,0,0,.18,1.53,.18,pearl,98)
        p(gem,m.glow,s*3.63,1.68,0,.14,.47,.14,mint,73)
      }
      return
    }
    p(cube,m.edge,0,1.042,0,bay,.161,.29,pale,155)
    p(cube,m.bronze,0,1.131,0,bay,.04,.22,gilt,68)
    p(lace,m.bronze,0,0,0,1,1,1,gilt,45)
    p(cube,m.edge,0,.63,0,.36,1.32,.35,patina,88)
    if(n%3!==1||t.zone.kind==='heart'||t.zone.kind==='span')return
    p(kit.abacus,m.bronze,0,1.14,0,.317,.225,.317,gilt,37)
    p(gem,m.glow,0,1.586,0,.159,.408,.159,mint,92)
    p(kit.lancetHood,m.bronze,0,1.31,.147,.325,.716,.294,gilt,37)
  }

  function arcade(e,p,H,n){
    const glass=e.cell.zone.kind==='glass'
    const w=3.17,rise=(H-2)*.87
    // The sill and the arch carry the roof while keeping a clear view outside.
    p(web,m.stone,0,1,0,w,rise,.618,slate,315)
    // The web starts at the spring line and stops at ±w. Carry the outer
    // jambs all the way up, including where detailed arch trim has culled.
    const y=1+rise*1.066
    for(const s of sides)p(cube,m.stone,s*3.482,(y+1)/2,0,.636,y-1,.624,slate,315)
    p(cube,m.stone,0,(H+y)/2,0,bay,H-y,.625,slate,315)
    p(cube,m.edge,0,.552,0,bay,1.11,.632,pale,315)
    p(cube,m.edge,0,H-.58,0,bay,.42,1.012,pale,159)
    p(kit.archivolt,m.edge,0,1,.43,w,rise,.86,pale,79)
    if(glass&&n%3===1){
      p(kit.ogive,m.glass,0,1,.051,w,rise,.102,pale,105)
      p(kit.tracery,m.edge,0,1,.236,w,rise,.472,patina,42)
      p(gem,m.glow,0,1+rise*.76,-.264,.22,.72,.097,mint,38)
    }else{
      e.open='sky'
      p(kit.giltRib,m.bronze,0,1,-.45,w,rise,.04,gilt,36,PI)
    }
  }
  function wall(e,p,H,n){
    const {other:q,cell:t}=e
    if(!q&&(t.zone.kind==='glass'||n%3!==2)&&H>8){
      arcade(e,p,H,n)
    }else{
      p(cube,m.stone,0,H*.5,0,bay,H,.62,slate,315)
      p(cube,m.edge,0,.83,0,bay,.58,.83,ink,96)
      p(cube,m.trim,0,H*.784,0,bay,.56,.84,pearl,95)
      const pane=H*.702
      if(H>7)for(const s of sides){
        const r=s===1?0:PI
        p(kit.ogive,q&&n%3!==0?m.trim:m.glass,0,1.65,.322*s,2.31,pane,.04,q?0x8db3b9:pale,76,r)
        p(kit.archivolt,m.edge,0,1.65,.455*s,2.31,pane,.142,pale,48,r)
        p(kit.regalLight,m.bronze,0,1.65,.389*s,2.31,pane,.056,gilt,51,r)
        p(gem,m.glow,0,1.65+pane*.51,.4*s,.39,.83,.06,mint,38,r)
      }
    }
    p(kit.clusteredPier,m.edge,-3.39,0,0,.406,H,.55,pale,78)
    p(cube,m.bronze,-3.39,H*.61,0,.86,.36,1.16,gilt,48)
  }
  function passage(e,p,H){
    const outdoor=!H,peak=outdoor?9.41:min(13,H*.841)
    p(kit.spandrel,m.stone,0,0,.37,3.17,peak,.74,slate,315)
    p(kit.archivolt,m.edge,0,0,.423,3.14,peak,.846,pearl,124)
    const top=peak*1.069
    if(H>top)p(cube,m.stone,0,(H+top)/2,0,bay,H-top,.63,slate,315)
    p(cube,m.trim,0,top,0,bay,.367,1.26,pearl,157)
    for(const s of sides){
      const r=s===1?0:PI,post=s*2.878
      p(kit.clusteredPier,m.edge,post,0,0,.378,peak*.49,.512,pale,103)
      for(const y of [0,peak*.48-.38])p(kit.abacus,m.bronze,post,y,0,.399,.411,.572,gilt,52)
      p(kit.giltRib,m.bronze,0,0,s*.461,3.11,peak,.039,gilt,52,r)
      p(kit.escutcheon,m.bronze,0,top-1.46,s*.55,.737,1.32,.18,gilt,76,r)
      p(gem,m.glow,0,top-.778,s*.594,.186,.479,.136,mint,138)
      for(const u of sides)p(gem,m.glow,post,2.61,u*.512,.154,.84,.141,mint,86)
      if(outdoor){
        p(kit.pinnacle,m.edge,s*3.22,top,0,.537,4.62,.537,pale,172)
        p(kit.lancetHood,m.bronze,0,top+.047,s*.413,3.75,2.69,.826,patina,154,r)
        p(gem,m.glow,0,top+1.215,s*.405,.461,.762,.106,mint,128)
      }
    }
    lanterns.push(V(e.x,e.h+2.61,e.z))
  }

  // Follow the exposed edge until another terrace or a flight passes under it.
  // The uninterrupted runs carry the ribs of the long bridge.
  const banks=new Map()
  for(const e of layout.walls){
    if(e.port||e.gate)continue
    const {cell:t,other:q,nx,nz}=e
    if(t.step){e.open='sky';continue}
    const p=face(e),H=max(height(t),height(q)),n=abs(t.i+2*t.j)
    if(H)wall(e,p,H+.58,n)
    else rail(e,p,n)
    if(q)continue
    const under=[...stack(t.i,t.j),...stack(t.i+nx,t.j-nz)].filter(s=>s.h<t.h)
    const gap=min(66,...under.map(u=>t.h-u.h-max(8,height(u)+1,halfRise(u)+7)))
    const k=[nx,nz,t.b,nx*t.i-nz*t.j,Math.floor(gap/3)].join()
    if(!banks.has(k))banks.set(k,[])
    banks.get(k).push({...e,gap})
  }
  for(const e of layout.arches){
    const H=max(height(e.cell),height(e.other)),p=face(e)
    if(e.gate){
      if(H>12.3)p(cube,m.stone,0,(H+12.3)/2,0,bay,H-12.3,.72,slate,219)
      continue
    }
    if(e.stair){
      if(H>7)p(cube,m.stone,0,(H+7)/2,0,bay,H-7,.58,slate,187)
    }else passage(e,p,H?H+.58:0)
  }

  function steeple(x,h,z,r,H){
    const neck=h-H*.46
    put(drum,m.edge,x,(neck+h)/2,z,r,H*.46,r,slate,0,0,0,334)
    for(const y of [neck,neck+H*.31]){
      put(drum,m.edge,x,y,z,r*1.2,1.47,r*1.2,pale,0,0,0,336)
      put(drum,m.bronze,x,y-.83,z,r*1.16,.33,r*1.16,gilt,0,0,0,206)
    }
    put(cap,m.edge,x,neck-H*.27,z,r*1.17,H*.54,r*1.17,patina,0,PI,0,334)
    put(cap,m.edge,x,h-H,z,.481,4.81,.481,gilt,0,PI,0,284)
    for(let k=0;k<5;k++){
      const a=k*2*PI/5,dx=Math.sin(a)*r,dz=Math.cos(a)*r
      put(cap,m.edge,x+dx,neck-H*.112,z+dz,r*.349,H*.27,r*.349,ink,a,PI,0,271)
      put(gem,m.glow,x+dx,neck+H*.16,z+dz,r*.17,H*.103,.18,mint,a,0,0,145)
    }
  }
  const position=e=>e.x*e.nz-e.z*e.nx
  for(const bank of banks.values()){
    bank.sort((a,b)=>position(a)-position(b))
    for(let i=0;i<bank.length;){
      const a=bank[i++]
      while(i<bank.length&&position(bank[i])-position(bank[i-1])<8&&position(bank[i])-position(a)<26)i++
      const b=bank[i-1],w=bay+position(b)-position(a)
      const p=face({...a,x:(a.x+b.x)/2,z:(a.z+b.z)/2})
      p(cube,m.edge,0,-.862,-.27,w,.88,1.08,pale,322)
      if(w<8||a.gap<9)continue
      const H=min(w*.669,19.8,a.gap*.67)
      p(web,m.stone,0,-H,-.72,w/2.4,H*.894,1.78,slate,355)
      for(const s of sides)p(cube,m.stone,w*s*.458,-H*.508,-.72,w*.084,H*.98,1.787,slate,355)
      p(kit.archivolt,m.edge,0,-H,.41,w/2.4,H*.886,2.181,pale,223)
      p(kit.giltRib,m.bronze,0,-H,.441,w/2.4,H*.89,.09,gilt,95)
      for(const s of sides)p(cap,m.edge,s*(w*.459),-H-.75,-.51,w*.056,H*.67,w*.056,ink,355,0,PI)
      if(a.gap===66&&w>18&&abs(a.cell.i+2*a.cell.j)%3===0)
        steeple(a.cell.x,a.h-.55,a.cell.z,3.08,36+abs(a.cell.i)%6*6)
    }
  }
  return heights
}
