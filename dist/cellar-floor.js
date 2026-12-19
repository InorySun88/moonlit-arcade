import {sites,roads,cellarGates} from './cellar-plan.js'
import {rise,spire} from './tower.js'

const {abs,atan2,cos,sin,hypot,min,max,round,PI}=Math
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const dot=(x,z,dx,dz)=>x*dx+z*dz
const clamp=(a,l,h)=>max(l,min(a,h))
const turn=PI*2
function center({id,px,py}){
  if(id===0)return [-22.8,-190]
  if(id===15)return [-22.8,-1048.8]
  if(id===27)return [-281.2,-190]
  if(id===30)return [-372.4,-562.4]
  if(id===59)return [456,-190]
  return [(px-735)/1.3-22.8,(py-980)/1.3-486.4]
}
const at=(a,dx,dz,t)=>({x:a.x+dx*t,z:a.z+dz*t})
const midpoint=(a,b)=>({x:(a.x+b.x)/2,z:(a.z+b.z)/2})
function opening(h,dx,dz,width,run){
  const d=Math.sqrt(h.r*h.r-width*width/4)
  const e={...at(h,dx,dz,d),dx,dz,d,width,run,theta:atan2(dz,dx),arc:Math.asin(width/(2*h.r))}
  h.ends.push(e)
  return e
}
// Door jambs cut chords out of the same polygon used by the floor, walls and walk tests.
function outline(h){
  const ends=h.ends.sort((a,b)=>a.theta-b.theta)
  const corner=t=>at(h,cos(t),sin(t),h.r)
  function edge(a,b,door){
    const length=distance(a,b),nx=(b.z-a.z)/length,nz=(a.x-b.x)/length
    h.edges.push({...midpoint(a,b),a,b,length,nx,nz,door,angle:atan2(nx,nz)})
  }
  for(const [i,e] of ends.entries()){
    const next=ends[(i+1)%ends.length],from=e.theta+e.arc,to=next.theta-next.arc+(next===ends[0]?turn:0)
    if(to<from+.04)throw Error('Doorways overlap at '+h.name)
    edge(corner(e.theta-e.arc),corner(from),e)
    const n=Math.ceil((to-from)/(h.open||h.kind==='river'?.45:h.kind==='old'?.78:1.15))
    for(let j=0;j<n;j++)edge(corner(from+(to-from)*j/n),corner(from+(to-from)*(j+1)/n))
  }
}
function stair(run){
  const {a,b,dx,dz,length,width}=run
  if(a.h===b.h)return
  const s=a.h<b.h?1:-1,h=max(a.h,b.h),base=min(a.h,b.h)
  const size=min(length-1,(h-base)*2.08)
  if((h-base)/size>.71||size<=0)throw Error('Grade '+[a.id,b.id,length,h-base])
  return {...at(run,dx,dz,(length+s*size)/2),h,base,width,length:size,count:round((h-base)/.16),
    dx:s*dx,dz:s*dz,angle:atan2(dx,dz),large:true}
}
function height(run,d,tread){
  const s=run.step
  if(!s)return run.a.h
  const f=clamp((d-(run.length-s.length)/2)/s.length,0,1)
  const t=run.a.h===s.base?f:1-f
  // The foot rests on top of each slab. Walking still follows the continuous grade.
  return s.base+(tread?Math.ceil(t*s.count)*.16:t*(s.h-s.base))
}
const locks=[
  [33,7,33,'降下货栈梯'],[95,1,95,'抽开运桶暗栓'],[67,54,67,'揭开滤网'],
  [45,33,45,'放下吊桶'],[17,48,48,'放下断层吊桥'],[87,3,87,'扳动分流舌'],[77,70,77,'凿开冰封']
]
export function cellarFloor(area){
  const zones=new Map(),tiles=new Map(),runs=[],halls=[],steps=[],walls=[],arches=[],blocks=[]
  const devices=locks.map(([, ,id,name],i)=>({id,name,bit:1<<i,open:false}))
  const pressure={id:13,name:'开启泄压阀',bit:128,open:false}
  const tide={id:15,name:'升起逆潮闸',bit:256,open:false}
  devices.push(pressure,tide)
  function hall(site){
    const [x,z]=center(site),h=-rise*site.b
    const node={...site,en:site.name,x,z,h,height:h,edges:[],ends:[],cells:[],level:1-site.b}
    halls.push(node)
    return node
  }
  function tile(zone,p,h){
    const t={x:p.x,z:p.z,h,id:zone.id,u:1-p.z/7.6,v:46+p.x/7.6,zone,links:[],level:1+round(h/rise)}
    tiles.set(tiles.size,t);zone.cells.push(t)
    return t
  }
  function link(a,b,gate){
    const length=hypot(distance(a,b),a.h-b.h)
    a.links.push({to:b,length,gate});b.links.push({to:a,length,gate})
  }
  for(const site of sites){
    const z=hall(site)
    zones.set(z.id,z)
    z.center=tile(z,z,z.h)
  }
  for(const g of devices)g.trigger=zones.get(g.id).center
  for(const p of cellarGates){
    const z=zones.get(p.room)
    z.r=hypot(11.4,2.6)
    const e=opening(z,0,p.nz,5.2)
    const cell=e.tile=tile(z,at(z,0,p.nz,7.6),z.h)
    cell.u=p.u;cell.v=p.v
    link(z.center,cell)
    walls.push({x:e.x,z:e.z,cell,base:z.h,h:z.h,nx:0,nz:p.nz,angle:p.nz<0?0:PI})
    if(p.room===15)tide.trigger=cell
  }
  for(const road of roads){
    const start=zones.get(road.a),end=zones.get(road.b)
    const lock=locks.findIndex(([a,b])=>a===start.id&&b===end.id)
    const gate=devices[lock],bridge=gate?.id===48
    const width=gate&&!bridge?5.2:road.width
    const kind=[start,end].find(n=>n.kind!=='tax')?.kind||'tax'
    const open=bridge?'rift':start.open&&start.open===end.open&&!road.via.length?start.open:start.id===3&&end.id===97||start.id===97&&end.id===5||start.id===3&&end.id===9?'well':''
    const path=[start,...road.via.map(([px,py,b])=>hall({px,py,b,id:-halls.length,kind,open,r:width*.85})),end]
    const spans=[]
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],d=distance(a,b),dx=(b.x-a.x)/d,dz=(b.z-a.z)/d
      const run={a,b,dx,dz,angle:atan2(dx,dz),width,open,kind,bridge}
      const head=opening(a,dx,dz,width,run),tail=opening(b,-dx,-dz,width,run)
      const length=d-head.d-tail.d
      if(length<1)throw Error('Overlap '+[a.id,b.id,length])
      Object.assign(run,{head,tail,x:head.x,z:head.z,length})
      spans.push(run);runs.push(run)
    }
    const total=spans.reduce((s,v)=>s+v.length,0)
    let remaining=total
    const chain=[start.center]
    for(const run of spans){
      const {a,b,head,tail,length,dx,dz}=run
      if(b.id<0){
        b.b??=a.b+round((end.b-a.b)*length/remaining)
        b.h=b.height=-rise*b.b
      }
      remaining-=length
      const zone=remaining<total/2?end:start
      run.step=stair(run)
      if(run.step)steps.push(run.step)
      const count=Math.ceil(length/7.6)
      head.tile=tile(a.id<0?a.center.zone:a,at(a,dx,dz,head.d*.75),a.h)
      chain.push(head.tile)
      run.samples=[head.tile]
      for(let i=0;i<count&&!bridge;i++){
        const d=length*(i+.5)/count
        const t=tile(remaining+length-d<total/2?end:start,at(run,dx,dz,d),height(run,d))
        chain.push(t);run.samples.push(t)
      }
      tail.tile=tile(b.id<0?zone:b,at(b,-dx,-dz,tail.d*.75),b.h)
      chain.push(tail.tile);run.samples.push(tail.tile)
      if(b.id<0)b.center=tile(zone,b,b.h)
      chain.push(b.center)
    }
    const special=gate?gate.id===end.id?spans.at(-1):spans[0]:null
    const index=special?chain.indexOf(gate.id===end.id?special.tail.tile:special.head.tile)+(gate.id===end.id?0:1):chain.findIndex(t=>t.id===end.id)
    for(let j=1;j<chain.length;j++)link(chain[j-1],chain[j],j===index?gate:null)
    const cell=chain[index-1],other=chain[index]
    const point=special?(gate.id===end.id?special.tail:special.head):midpoint(cell,other)
    const edge={cell,other,x:point.x,z:point.z,base:min(cell.h,other.h),h:max(cell.h,other.h),stair:spans.find(s=>s.step)?.step,gate,bridge}
    if(gate){
      special.gate=gate
      Object.assign(edge,{angle:special.angle,nx:special.dx,nz:special.dz,h:point===special.head?special.a.h:special.b.h})
      edge.base=edge.h
      gate.edge=edge
    }
    arches.push(edge)
  }
  for(const h of halls)outline(h)
  for(const z of zones.values()){
    z.cells.push(...z.cells.splice(0,Math.ceil(z.cells.length/2)))
    z.cells.forEach((t,i)=>t.cell=i+1)
  }
  const vintage={devices,pressure,tide,halls,runs}
  return {zones,tiles,steps,arches,walls,blocks,vintage,
    area,lift:area&&spire(area,7.6),shortcuts:[],posts:new Map(),batteries:[],bounds:{u:15,v:-27,w:136,d:160},...navigation(halls,runs,blocks)}
}

// Bin the actual walk surfaces, not their axis-aligned bounding rectangles.
// Returns native world height, including on diagonal flights and under bridges.
function navigation(halls,runs,blocks){
  const bins=new Map(),key=(x,z)=>Math.floor(x/24)*2048+Math.floor(z/24)
  function add(p,x,z,w,d){
    for(let i=Math.floor((x-w)/24);i<=Math.floor((x+w)/24);i++)
      for(let j=Math.floor((z-d)/24);j<=Math.floor((z+d)/24);j++){
        const k=i*2048+j
        if(!bins.has(k))bins.set(k,[])
        bins.get(k).push(p)
      }
  }
  for(const h of halls)add(h,h.x,h.z,h.r+1,h.r+1)
  for(const s of runs){
    const dx=s.dx*s.length/2,dz=s.dz*s.length/2
    add(s,s.x+dx,s.z+dz,abs(dx)+s.width,abs(dz)+s.width)
  }
  function surface(x,z,y=0){
    let best,delta=Infinity
    for(const p of bins.get(key(x,z))||[]){
      const u=x-p.x,v=z-p.z
      let h
      if(p.edges){
        if(u*u+v*v>p.r*p.r+.001||p.edges.some(e=>dot(x-e.x,z-e.z,e.nx,e.nz)>.0001))continue
        h=p.h
      }else{
        const d=dot(u,v,p.dx,p.dz)
        if(d<-.0001||d>p.length+.0001||abs(u*p.dz-v*p.dx)>p.width*.5+.0001)continue
        h=height(p,d)
      }
      if(abs(h-y)<delta){best=p;delta=abs(h-y)}
    }
    return best
  }
  function at(x,z,y){
    const s=surface(x,z,y)
    if(!s)return
    const u=x-s.x,v=z-s.z
    if(s.edges){
      let best=s.center,dist=u*u+v*v
      for(const e of s.ends){
        const t=e.tile,d=(x-t.x)**2+(z-t.z)**2
        if(d<dist){dist=d;best=t}
      }
      return best
    }
    const d=dot(u,v,s.dx,s.dz),n=s.samples.length-2
    return n?s.samples[1+clamp(Math.floor(d*n/s.length),0,n-1)]:s.samples[+(d>s.length/2)]
  }
  function floor(x,z,tread=false,y){
    const s=surface(x,z,y)
    return !s?0:s.edges?s.h:height(s,dot(x-s.x,z-s.z,s.dx,s.dz),tread)
  }
  function block(x,z,rx,rz,top=10){
    const b={x,z,rx,rz,top}
    blocks.push(b);return b
  }
  const obstacles=new Map()
  function index(){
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
  function clear(x,z,r,eye=0,y){
    const s=surface(x,z,y)
    if(!s)return false
    for(const b of obstacles.get(key(x,z))||[]){
      if(eye>b.top||abs((y??0)-b.layer)>3)continue
      const a=b.angle||0,u=x-b.x,v=z-b.z
      if(abs(u*cos(a)-v*sin(a))<b.rx+r&&abs(v*cos(a)+u*sin(a))<b.rz+r)return false
    }
    if(s.edges){
      for(const e of s.edges){
        if(dot(x-e.x,z-e.z,e.nx,e.nz)<-r)continue
        if(!e.door){
          if(eye<(s.open?1.18:12))return false
        }else if(!e.door.run||e.door.run.gate&&!e.door.run.gate.open&&(e.door.run.bridge||distance(e,e.door.run.gate.edge)<.01))return false
      }
    }else{
      const u=x-s.x,v=z-s.z
      if(eye<(s.open?1.18:12)&&abs(u*s.dz-v*s.dx)>s.width*.5-r)return false
      if(s.gate&&!s.gate.open&&(s.bridge||abs(dot(x-s.gate.edge.x,z-s.gate.edge.z,s.dx,s.dz))<r+.25))return false
    }
    return true
  }
  function walk(pos,dx,dz,r=.29,blocked){
    const n=max(1,Math.ceil(hypot(dx,dz)/.11))
    function move(x,z){
      if(!clear(x,z,r,0,pos.y)||blocked?.(x,z,pos))return false
      const h=floor(x,z,false,pos.y)
      if(abs(pos.y-h)>.165)return false
      pos.x=x;pos.z=z;pos.y=h;return true
    }
    for(let i=0;i<n;i++)if(!move(pos.x+dx/n,pos.z+dz/n)){
      move(pos.x+dx/n,pos.z)
      move(pos.x,pos.z+dz/n)
    }
  }
  return {at,floor,walk,block,clear,index}
}

// Dijkstra over the measured runs. The two endpoints of the lifting bridge
// are neighbours even though they are a full span apart.
export function cellarDirections(destination){
  const way=new Map([[destination,{steps:0,metres:0}]]),queue=[destination]
  while(queue.length){
    const to=queue.pop(),{steps,metres}=way.get(to)
    for(const link of to.links){
      if(link.gate&&!link.gate.open)continue
      const d=metres+link.length,t=link.to
      if(way.has(t)&&way.get(t).metres<=d)continue
      way.set(t,{steps:steps+1,metres:d,to})
      queue.push(t)
    }
    queue.sort((a,b)=>way.get(b).metres-way.get(a).metres)
  }
  return way
}
