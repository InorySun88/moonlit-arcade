import {districts} from './districts.js'
import {cellar,cellarViews,cellarTowers,cellarLocks} from './cellar-plan.js'
import * as chapelPlan from './chapel-plan.js'
import {sites as cellarSites,stairs as cellarStairs} from './cellar-plan.js'
import {rise,spire} from './tower.js'

const {abs,atan2,cos,sin,hypot,min,max,round,PI}=Math
const bay=7.6,half=bay/2

const key=(i,j)=>j*256+i
const faces=[[0,1],[1,0],[0,-1],[-1,0]]
function voidAt(i,j){
  if(i>=-5&&i<=5&&j>=0&&j<=16)return 'flask'
  if(i>=-7&&i<=7&&j>=33&&j<=47)return 'well'
  if(i>=-12&&i<=18&&j>=72&&j<=86)return 'rift'
  return ''
}
export function cellarFloor(area){
  const {plan,key:keyName}=districts.get(area?.id)||{}
  const chapel=area?.id===2&&!plan,custom=plan||chapel
  const {sites,stairs,locks}=plan||(chapel?chapelPlan:{sites:cellarSites,stairs:cellarStairs,locks:cellarLocks})
  const east=plan?.east??(chapel?0:-3),north=plan?.north??(chapel?43:24)
  const X=i=>(i+east)*bay,Z=j=>-(north+j)*bay
  const zones=new Map(),tiles=new Map(),stacks=new Map(),steps=[],walls=[],arches=[],blocks=[]
  const devices=locks.map(([, ,id,name,gap,bit],i)=>({id,name,gap,bit:bit??1<<i,open:false}))
  const pressure={id:13,name:'开启泄压阀',bit:128,open:false}
  const tide={id:15,name:'升起逆潮闸',bit:256,open:false}
  if(!custom)devices.push(pressure,tide)
  const stack=(i,j)=>stacks.get(key(i,j))||[]
  function tile(zone,i,j,b,step){
    const column=stack(i,j)
    if(column.some(t=>t.id===zone.id&&t.b===b))return
    const {id}=zone,open=custom?false:[27,30,59].includes(id)?'sky':id===131||id===139?'balcony':voidAt(i,j)
    const t={zone,id,i,j,b,x:X(i),z:Z(j),u:north+1+j,v:46+east+i,h:-b*rise,level:1-round(b),links:[],sides:[],step,open}
    column.push(t)
    stacks.set(key(i,j),column)
    tiles.set(tiles.size,t)
    zone.cells.push(t)
    if(zone.i===i&&zone.j===j)zone.center=t
  }
  for(const s of sites){
    const h=-rise*s.b
    const z={...s,en:s.name,x:X(s.i),z:Z(s.j),h,height:h,cells:[],level:1-s.b}
    zones.set(s.id,z)
    for(const [x,y,a,b] of s.footprint)
      for(let j=y;j<=b;j++)for(let i=x;i<=a;i++)tile(z,i,j,s.b)
  }
  for(const {id,x,y,a,X:u,Y:v,b} of stairs){
    const di=Math.sign(u-x),dj=Math.sign(v-y),n=1+abs(u-x)+abs(v-y)
    const up=Math.sign(a-b),dx=di*up,dz=-dj*up
    const step={x:X(up>0?u:x)+half*dx,z:Z(up>0?v:y)+half*dz,dx,dz,angle:atan2(dx,dz),
      base:-max(a,b)*rise,h:-min(a,b)*rise,length:n*bay,count:28*abs(a-b),width:bay,large:true}
    steps.push(step)
    for(let k=0;k<n;k++)tile(zones.get(id),x+di*k,y+dj*k,a+(b-a)*(k+.5)/n,step)
  }
  // The exploration engine numbers cells from 1 and encounters start at the median.
  for(const z of zones.values()){
    if(!z.center)throw Error('Room centre outside '+z.id+' '+z.name)
    const i=z.cells.indexOf(z.center),mid=Math.floor(z.cells.length/2)
    z.cells[i]=z.cells[mid];z.cells[mid]=z.center
    z.cells.forEach((t,k)=>t.cell=k+1)
  }
  for(const g of devices)g.trigger=zones.get(g.id).center
  if(!custom)tide.trigger=stack(0,115)[0]

  function link(a,b,gate){
    const length=hypot(a.x-b.x,a.z-b.z,a.h-b.h)
    a.links.push({to:b,length,gate});b.links.push({to:a,length,gate})
  }
  function side(cell,other,nx,nz){
    const stair=cell.step||other?.step
    const h=stair&&other?(cell.step?other:cell).h:cell.h
    const edge={cell,other,nx,nz,x:cell.x+half*nx,z:cell.z+half*nz,angle:atan2(nx,nz),base:h,h,stair}
    cell.sides.push(edge)
    other?.sides.push(edge)
    return edge
  }
  // Compare elevations at the common sill. A stair has no lateral exit.
  function sill(t,nx,nz){
    const s=t.step
    if(!s)return t.h
    const dir=nx*s.dx+nz*s.dz
    return dir?t.h+dir*half*(s.h-s.base)/s.length:NaN
  }
  const head=!custom&&stack(0,75)[0],tail=!custom&&stack(0,82)[0]
  const contacts=new Map()
  for(const t of tiles.values())for(const [nx,nz] of faces){
    const i=t.i+nx,j=t.j-nz
    if(t===head&&nz===-1||t===tail&&nz===1)continue
    const other=stack(i,j).find(q=>abs(sill(t,nx,nz)-sill(q,-nx,-nz))<.001)
    if(!other){
      const w=side(t,null,nx,nz)
      w.open=t.open==='sky'||t.open==='balcony'||t.open&&voidAt(i,j)===t.open?t.open:''
      if(!custom&&t.id===91&&i>=-40&&i<=-25&&j>=32&&j<=41)w.open='rack'
      walls.push(w)
    }else if(nx===1||nz===1){
      if(other.id===t.id||plan?.openPair?.(t,other)||chapel&&t.zone.kind==='nave'&&other.zone.kind==='nave')link(t,other)
      else{
        const k=min(t.id,other.id)*256+max(t.id,other.id)
        if(!contacts.has(k))contacts.set(k,[])
        contacts.get(k).push(side(t,other,nx,nz))
      }
    }
  }
  const shrine=t=>t.zone.type==='休息'&&t.zone.center===t
  // Prefer stair landings and the short approach to a new votive.
  for(const [pair,edges] of contacts){
    if((plan||chapel&&chapelPlan)?.sealed?.has(pair)){walls.push(...edges);continue}
    const aligned=!custom&&edges.find(({cell:a,other:b,nz})=>nz&&(a.i===0||a.id>=127&&a.i===a.zone.i&&b.i===b.zone.i))
    const door=edges.find(e=>e.stair)||(chapel&&edges.find(e=>shrine(e.cell)||shrine(e.other)))||aligned||edges[Math.floor(edges.length/2)]
    const {cell:a,other:b}=door
    const gate=devices[locks.findIndex(([i,j])=>a.id===i&&b.id===j||a.id===j&&b.id===i)]
    if(gate){
      gate.edge=door
      if(!plan)gate.trigger=a.id===gate.id?a:b
    }
    Object.assign(door,{door:true,gate})
    if(!custom&&a.open==='flask'&&b.open==='flask'&&!a.step&&!b.step&&a.id!==109&&b.id!==109)door.span=true
    arches.push(door)
    link(a,b,gate)
    for(const e of edges)if(e!==door)walls.push(e)
  }
  const survey={devices}
  if(custom){
    survey.views=(plan||chapelPlan).views
    if(plan)Object.assign(survey,{plan,key:keyName,liftOpen:false})
  }else{
    const a=head.zone,b=tail.zone,gate=devices.find(g=>g.id===tail.id)
    const bridge={a,b,x:head.x,z:head.z-half,angle:PI,dx:0,dz:-1,width:bay,length:head.z-tail.z-bay,bridge:true,gate,
      cell:head,other:tail,nx:0,nz:-1,h:a.h,base:a.h,door:true}
    arches.push(bridge)
    gate.edge=bridge
    link(head,tail,gate)
    // A mirror joins interaction points, never two walkable floor edges.
    // Keep the high station isolated until a player returns from the far side.
    const centre=id=>zones.get(id).center
    zones.get(109).focus=stack(-4,3)[0]
    const ladders=[],mirrors=[]
    for(const [i,site] of cellarTowers.entries()){
      const {base,name,en}=site
      const foot=centre(116+i),trigger=centre(118+i)
      const ladder={area:site.area,name:i?'鸣砂悬梯':'沉星悬梯',bit:512<<i,foot,trigger,open:false}
      ladders.push(ladder)
      const origin=centre(114+i),landing=centre(base+3),lock=centre(base)
      const mirror={...site,origin,landing,lock,ladder,open:false}
      mirrors.push(mirror)
      for(let n=base;n<base+8;n++)zones.get(n).outpost=mirror
      origin.mirror={to:cellar,end:landing,name,en,yaw:0}
      landing.mirror={to:cellar,end:origin,name:origin.zone.name,en:'Cellar balcony',yaw:Math.PI}
      origin.transfer={to:landing,length:0}
      landing.transfer={to:origin,length:0}
      foot.transfer={to:trigger,length:trigger.h-foot.h,gate:ladder}
      trigger.transfer={to:foot,length:trigger.h-foot.h,gate:ladder}
      lock.rear=mirror
      foot.ladder=trigger.ladder=ladder
    }
    const home={origin:stack(1,0)[0],landing:stack(1,111)[0],open:false}
    for(const [t,end] of [[home.origin,home.landing],[home.landing,home.origin]]){
      t.mirror={to:cellar,end,name:'回水镜 · '+end.zone.name,en:'Tide mirror',yaw:0,gate:home}
      t.transfer={to:end,length:0,gate:home}
    }
    Object.assign(survey,{views:cellarViews,pressure,tide,bridge,ladders,mirrors,home,crossing:{open:false}})
  }
  let u=Infinity,v=Infinity,U=-Infinity,V=-Infinity
  for(const t of tiles.values()){
    u=min(u,t.u);v=min(v,t.v);U=max(U,t.u);V=max(V,t.v)
  }
  const bounds={u,v,w:U-u+1,d:V-v+1}
  const w=max(795,(V-v+1)*bay+65),d=max(380,(U-u+1)*bay+65)
  survey.frame={x:((v+V)/2-46)*bay-w/2,z:(1-(u+U)/2)*bay-d/2,w,d}
  const floors=[...new Set(sites.map(r=>r.b))].sort((a,b)=>a-b)
  if(custom)survey.bands=chapel?[-13,-7]:[floors[Math.floor((floors.length-1)/3)],floors[Math.floor(2*floors.length/3)]]
  const map={zones,tiles,steps,arches,walls,blocks,survey,[keyName||(chapel?'chapel':'vintage')]:survey,
    area,lift:area&&spire(area,bay),shortcuts:[],posts:new Map(),batteries:[],bounds,...navigation(stack,survey.bridge,blocks,east,north)}
  // The archive also groups its masonry by these navigation columns. Keep the
  // bounds of the packed (i,j) keys, not a second snapshot of the tiles.
  if(keyName==='archive')map.archiveGrid={columns:stacks,count:tiles.size,
    first:key(v-46-east,u-1-north),span:key(V-v,U-u)+1}
  // Let the lower Keep reuse its own navigation index while painting the shell.
  if(keyName==='keep')map.keepGrid={columns:stacks,count:tiles.size,
    first:key(v-46-east,u-1-north),span:key(V-v,U-u)+1}
  // Saved positions are checked before the first mesh is mounted.
  if(chapel)chapelPlan.installGalleries(map)
  plan?.installFixtures?.(map,X,Z)
  return map
}

function navigation(stack,bridge,blocks,east,north){
  function at(x,z,y=0){
    const i=round(x/bay-east),j=round(-z/bay-north)
    if(bridge&&i===bridge.cell.i&&j>bridge.cell.j&&j<bridge.other.j&&abs(y-bridge.h)<3){
      if(!bridge.gate.open)return
      return z>bridge.z-bridge.length/2?bridge.cell:bridge.other
    }
    let best
    for(const t of stack(i,j))if(!best||abs(t.h-y)<abs(best.h-y))best=t
    return best
  }
  function floor(x,z,tread=false,y){
    const t=at(x,z,y),s=t?.step
    if(!s)return t?.h??-999
    const k=1+((x-s.x)*s.dx+(z-s.z)*s.dz)/s.length
    // k starts at the lower landing. The first slab already rises one tread.
    return s.base+(tread?min(s.count,Math.ceil(k*s.count))*.16:k*(s.h-s.base))
  }
  function block(x,z,rx,rz,top=10){
    const b={x,z,rx,rz,top}
    blocks.push(b);return b
  }
  const obstacles=new Map()
  let collisionRevision=0
  function index(){
    collisionRevision++
    obstacles.clear()
    for(const b of blocks){
      const r=hypot(b.rx,b.rz)+1
      for(let i=Math.floor((b.x-r)/24);i<=Math.floor((b.x+r)/24);i++)
        for(let j=Math.floor((b.z-r)/24);j<=Math.floor((b.z+r)/24);j++){
          const k=i*2048+j
          if(!obstacles.has(k))obstacles.set(k,[])
          obstacles.get(k).push(b)
        }
    }
  }
  function clear(x,z,r,eye=0,y,walking=false){
    const t=at(x,z,y)
    if(!t)return false
    // Only a walking body waits for the mesh. The HUD still sees the unlocked shortcut immediately.
    if(bridge&&(!bridge.gate.open||walking&&bridge.raisedLeaves)&&abs(t.h-bridge.h)<.01&&abs(x-bridge.x)<half+r&&
      z<bridge.z+r&&z>bridge.z-bridge.length-r)return false
    for(const b of obstacles.get(Math.floor(x/24)*2048+Math.floor(z/24))||[]){
      if(eye>b.top||abs((y??t.h)-b.layer)>3)continue
      const a=b.angle||0,u=x-b.x,v=z-b.z
      if(abs(u*cos(a)-v*sin(a))<b.rx+r&&abs(v*cos(a)+u*sin(a))<b.rz+r)return false
    }
    if(abs(z-t.z)>half+.001)return abs(x-bridge.x)<half-r
    for(const e of t.sides){
      const u=x-e.x,v=z-e.z
      const along=abs(u*e.nx+v*e.nz)
      if(e.gate?.gap&&!e.gate.open&&along<e.gate.gap+r&&abs(u*e.nz-v*e.nx)<2.52+r)return false
      if(along>r+.24)continue
      if(!e.door){
        if(eye<(e.open&&e.open!=='rack'?1.18:12))return false
      }else if(e.gate&&!e.gate.open||!e.stair&&!e.span&&abs(u*e.nz-v*e.nx)>2.5-r)return false
    }
    return true
  }
  function walk(pos,dx,dz,r=.29,blocked){
    const n=max(1,Math.ceil(hypot(dx,dz)/.11))
    function move(x,z){
      if(!clear(x,z,r,0,pos.y,true)||blocked?.(x,z,pos))return false
      const h=floor(x,z,false,pos.y)
      if(abs(pos.y-h)>.165)return false
      pos.x=x;pos.z=z;pos.y=h;return true
    }
    for(let i=0;i<n;i++)if(!move(pos.x+dx/n,pos.z+dz/n)){
      move(pos.x+dx/n,pos.z)
      move(pos.x,pos.z+dz/n)
    }
  }
  return {at,floor,walk,block,clear,index,collisionRevision:()=>collisionRevision}
}

// Dijkstra over the measured runs. The two endpoints of the lifting bridge
// are neighbours even though they are a full span apart.
export function cellarDirections(destination,transfers=true){
  return surveyRoutes(destination,false,transfers)
}

// The chapel picker needs only the current tile, its arrow, and the visible
// line at first. Keep the frontier so a missed turn can continue the same walk.
export function chapelWalk(destination){
  return surveyRoutes(destination,true,true)
}
function surveyRoutes(destination,partial,transfers){
  const way=new Map([[destination,{steps:0,metres:0}]]),queue=[{tile:destination,metres:0}]
  function extend(until){
    while(queue.length){
      const {tile:to,metres}=queue.pop(),path=way.get(to)
      if(metres!==path.metres)continue // a shorter path superseded this entry
      for(const link of transfers&&to.transfer?[...to.links,to.transfer]:to.links){
        if(link.gate&&!link.gate.open)continue
        const d=metres+link.length,t=link.to
        if(way.has(t)&&way.get(t).metres<=d)continue
        way.set(t,{steps:path.steps+1,metres:d,to})
        // Pop the nearest tile; among equal distances the newest still wins,
        // just as it did with stable descending sort followed by pop().
        let lo=0,hi=queue.length
        while(lo<hi){
          const mid=(lo+hi)>>>1
          if(queue[mid].metres>=d)lo=mid+1
          else hi=mid
        }
        queue.splice(lo,0,{tile:t,metres:d})
      }
      if(to===until)break
    }
    return way
  }
  if(!partial)return extend()
  return {
    get(t){
      const p=way.get(t)
      // No unprocessed route can beat a known distance <= the frontier min.
      // Equal candidates never replace the first predecessor, even at a mirror.
      if(!t||!queue.length||p&&p.metres<=queue[queue.length-1].metres)return p
      return extend(t).get(t)
    },
    has(t){return this.get(t)!==undefined},
    [Symbol.iterator](){return extend()[Symbol.iterator]()}
  }
}
