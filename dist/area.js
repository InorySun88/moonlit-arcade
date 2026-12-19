import {abs,min,max,clamp,lerp} from './geometry.js'
import {rise,story,spire} from './tower.js'
import {avenuePlan,avenueGates,avenueShortcuts,avenueRoad,batteries,halls,landings as flightBays} from './avenue-plan.js'
import {regions,roomLabel,floorOf,foxHall} from './regions.js'

// East on the source map points down -Z. The two L-shaped tower landings use explicit cells.
export const span=7.6, half=span/2
const labels=[
  'Moon Gate','Candle Altar','Side Vault','Broken Colonnade','Vaulted Hall','Guard Gallery','East Stair','Moonlit Walk','Gate of Triumph','Broken Landing',null,'Chapel','West Vault','Hidden Niche','Stepped Court','Lantern Gallery','Inner Gate','East Guardroom','Ember Rest','East Tower',null,null,'West Terrace','Returning Hall','Upper Chamber','Royal Guard Hall','Central Court','Stone Gallery','Quiet Room','Portrait Gallery','Moon Well','High Bridge',null,'Lord’s Antechamber','East Hall','North Guardroom','North Hall','Central Stair','Tower Bridge','Domed Sanctuary','Upper Walk',null,'Garden Gate','Throne Room','First Sigil','Second Sigil','Third Sigil','Garden Lift','West Landing','East Landing','West Tower','Upper East Tower',null,null,'Old Rampart','Lookout','Outer Gallery','Lower Wall'
]
labels[82]='Watch Camp'
const pair=(a,b)=>min(a,b)*2048+max(a,b)
export function buildMap({rooms,doors,region=0}){
  if(!region){
    const {id,name,x,y,width,height,type,upper}=foxHall
    rooms=[...rooms,[id,name,x,y,width,height,null,type,'Peony Court',upper]]
    doors=[...doors,[43,id]]
  }
  const area=regions[region],lift=spire(area,span),deckHeight=lift.height
  const engines=region===1?batteries():[]
  const shortcuts=region===1?avenueShortcuts.map(s=>({...s,open:false})):[]
  const winch=region===1?{y:0,open:false,bit:32}:null
  const escapement=region===1?{room:107,u:57,v:62,bit:16,phase:0,open:false}:null
  const tiles=new Map(),zones=new Map(),walls=[],arches=[],posts=new Map(),steps=[],blocks=[]
  const links=new Set(doors.map(([a,b])=>pair(a,b)))
  const key=(u,v)=>u+','+v
  // The two roof crossings have a street and a walkable deck at the same X/Z.
  function atLevel(u,v,y){
    const t=tiles.get(key(u,v))
    return t?.above&&y>(t.h+t.above.h)*.5?t.above:t
  }
  const baseAt=(x,z,y)=>atLevel(1-Math.round(z/span),46+Math.round(x/span),y)
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
  for(const [id,name,u,v,w,d,mask,type,en,upper] of rooms){
    const level=upper??(!region?story(id):floorOf(area,v+area.start-46+(d-1)/2))
    const height=level*rise+(!region&&(id===1||id===3) ? .64 : 0)
    const zone={id,type,name:!region&&id===42?'庭园门厅':name,en:en||labels[id],u,v,w,d,height,level:level+1,cells:[]}
    zones.set(id,zone)
    for(let i=0;i<w;i++)for(let j=0;j<d;j++){
      if(mask&&!mask.some(([a,b])=>a===i&&b===j))continue
      const cell={id,u:u+i,v:v+j,x:(v+j-46)*span,z:(1-u-i)*span,h:height,zone}
      const k=key(cell.u,cell.v),overlap=tiles.get(k)
      if(overlap&&region===1){
        if(overlap.above||abs(height-overlap.h)<rise*2)throw Error('Overlapping floors '+region+'/'+id+' '+k)
        const [low,high]=height>overlap.h?[overlap,cell]:[cell,overlap]
        low.above=high
        high.overpass=true
        tiles.set(k,low)
        tiles.set(k+',upper',high)
      }else tiles.set(k,cell)
      zone.cells.push(cell)
    }
  }
  // The tower belongs to Moon Gate. Never roll the encounter in the room underneath a bridge.
  const towers=lift.stops.map(({level})=>({tower:true,level}))
  const landings=towers.map(t=>({...t,landing:true})),thresholds=towers.map(t=>({...t,bridge:true}))
  function at(x,z,y){
    const h=deckHeight(x,z,y)
    if(h===undefined)return baseAt(x,z,y)
    const i=Math.round(h/rise)
    if(region&&z<14.22&&abs(x-lift.stops[i].exit)<1.81)return thresholds[i]
    return z>=19.2&&abs(x-lift.x)<=2.23?landings[i]:towers[i]
  }
  function block(x,z,rx,rz,top=10){
    const b={x,z,rx,rz,top}
    blocks.push(b)
    return b
  }
  const offsets=new Map(region===1?flightBays.map(([a,b,n])=>[pair(a,b),n]):[])
  const found=new Set()
  for(const cell of tiles.values()){
    const {id,u,v,x,z,h}=cell
    for(let i=0;i<4;i++){
      const [du,dv]=dirs[i],adjacent=atLevel(u+du,v+dv,h)
      const separate=(cell.overpass||cell.above||adjacent?.overpass||adjacent?.above)&&abs(h-adjacent?.h)>rise+.01
      const other=separate?undefined:adjacent
      if(other&&(other.id===id||i>=2))continue
      const nx=dv,nz=-du,cx=x+nx*half,cz=z+nz*half
      // Leave the turn at the foot of the north gallery clear.
      const broadStair=region===1&&i===0&&abs(x)<8&&(u>=17&&u<19||u>=33&&u<=40)
      const offset=other&&offsets.get(pair(id,other.id))
      const portal=other&&(offset==null||offset===(nx?u:v-46))&&!(!region&&id===6&&other.id===16&&v===44)&&links.has(pair(id,other.id))&&
        (broadStair||!found.has(pair(id,other.id)))
      const edge={x:cx,z:cz,h:max(h,other?.h??h),base:min(h,other?.h??h),nx,nz,angle:-i*Math.PI/2,cell,other}
      if(region===1&&other){
        const shortcut=shortcuts.find(s=>abs(s.x-cx)<.01&&abs(s.z-cz)<.01)
        if(shortcut){
          edge.shortcut=shortcut
          walls.push(edge)
          for(const s of [-1,1])block(cx,cz+s*3.3,.74,.5,7)
          block(cx,cz,.22,2.8,3.6).gate=shortcut
          continue
        }
        // Open the entire shared frontage. Retain a single central map marker per room pair.
        if(h===0&&other.h===0&&!halls.has(id)&&!halls.has(other.id)&&links.has(pair(id,other.id))){
          const middle=nx?abs(cz+53.2)<.01:abs(cx)<.01
          if(portal){
            found.add(pair(id,other.id))
            arches.push(edge)
          }else if(middle&&avenueRoad(cell)&&avenueRoad(other)){
            const marker=arches.find(a=>pair(a.cell.id,a.other.id)===pair(id,other.id))
            Object.assign(marker,edge)
          }
          continue
        }
      }
      if(portal){
        found.add(pair(id,other.id))
        arches.push(edge)
        for(const s of [-1,1])block(cx+s*nz*2.985,cz+s*nx*2.985,nx?.54:broadStair?.45:.86,nx?.86:.54)
        if(edge.h>edge.base+.01){
          const slope=h<other.h?1:-1
          const height=edge.h-edge.base,large=height>2
          const dx=nx*slope,dz=nz*slope,inset=large?3.28:0,width=broadStair?5.61:large?3.62:5.54
          const step={x:cx+inset*dx,z:cz+inset*dz,angle:edge.angle,base:edge.base,h:edge.h,dx,dz,
            count:Math.round(height/.16),length:large?inset*2:min(3.48,1.2+height*1.45),width,large}
          steps.push(step)
          for(const c of [cell,other])(c.steps??=[]).push(step)
          if(large){
            edge.stair=step
            const upper=h>other.h?cell:other
            upper.cut=step
            for(const s of [-1,1])block(cx+s*dz*width/2,cz+s*dx*width/2,dx?inset:.09,dx?.09:inset,1.12)
          }
        }
      }else{
        edge.open=region===1?!halls.has(id)&&!halls.has(other?.id):!other&&(region?!['主Boss','隐藏Boss','宝箱','精英'].includes(cell.zone.type):![2,4,5,12,13,17,25,29,33,35,39,43,44,45,46,50,51,foxHall.id].includes(id))
        edge.exit=!other&&deckHeight(cx+.1*nx,cz+.1*nz,h)!==undefined
        walls.push(edge)
        if(edge.exit){
          for(const s of [-1,1])block(cx+s*nz*2.85,cz+s*nx*2.85,nx?.33:.95,nx?.95:.33)
        }else{
          const b=block(cx,cz,nx?.39:half,nx?half:.39,edge.open?1.15:12)
          if(cell.overpass||cell.above)b.layer=h
        }
      }
      if(region===1)continue
      for(const s of [-1,1]){
        const px=cx+nz*half*s,pz=cz+nx*half*s,k=key(Math.round(px*10),Math.round(pz*10))
        if(!posts.has(k)){
          posts.set(k,{x:px,z:pz,h:edge.base})
          block(px,pz,.61,.61)
        }else posts.get(k).h=min(posts.get(k).h,edge.base)
      }
    }
  }
  for(const s of shortcuts){
    s.horn=block(s.trigger.x+s.side*2.05,s.trigger.z-1.58,.68,.68,1.68)
  }
  for(const g of engines){
    block(g.x,g.z,1.1,1.1,2.5)
    const t=tiles.get(key(g.u,g.v))
    t.bridgeGate=g
    block(t.x,t.z,half,half,7.6).gate=g
  }
  if(winch)for(const x of [-129.2,-121.6])block(x,-595,.67,.72,1.53)
  if(escapement)escapement.base=block(119.6,-424.68,.755,.935,1.8)
  const bins=new Map()
  function index(){
    bins.clear()
    for(const item of blocks){
      for(let x=Math.floor((item.x-item.rx-1)/span);x<=Math.floor((item.x+item.rx+1)/span);x++)
        for(let z=Math.floor((item.z-item.rz-1)/span);z<=Math.floor((item.z+item.rz+1)/span);z++){
          const k=key(x,z)
          if(!bins.has(k))bins.set(k,[])
          bins.get(k).push(item)
        }
    }
  }
  index()
  function clear(x,z,r,eye=0,y){
    if(deckHeight(x,z,y)!==undefined){
      for(const [a,b] of dirs){
        const u=x+a*r,v=z+b*r
        if(deckHeight(u,v,y)===undefined&&abs((baseAt(u,v)?.h??-50)-y)>.25)return false
      }
      return true
    }
    for(const b of bins.get(key(Math.floor(x/span),Math.floor(z/span)))||[]){
      if(eye>b.top||b.gate?.open||b.layer!=null&&abs((y??0)-b.layer)>rise)continue
      const dx=max(0,abs(x-b.x)-b.rx),dz=max(0,abs(z-b.z)-b.rz)
      if(dx*dx+dz*dz<r*r)return false
    }
    return true
  }
  function walk(pos,dx,dz,r=.29,blocked){
    const count=max(1,Math.ceil(Math.hypot(dx,dz)/.12))
    function valid(x,z){
      return at(x,z,pos.y)&&clear(x,z,r,0,pos.y)&&abs(floor(x,z,false,pos.y)-pos.y)<.165&&!blocked?.(x,z,pos)
    }
    for(let i=0;i<count;i++){
      if(valid(pos.x+dx/count,pos.z))pos.x+=dx/count
      if(valid(pos.x,pos.z+dz/count))pos.z+=dz/count
      pos.y=floor(pos.x,pos.z,false,pos.y)
    }
  }
  function floor(x,z,tread=false,y){
    const deck=deckHeight(x,z,y,tread)
    if(deck!==undefined)return deck
    const tile=baseAt(x,z,y)
    if(tile?.steps)for(const step of tile.steps){
      const {x:sx,z:sz,dx,dz,length,base}=step
      const forward=(sx-x)*dx+(sz-z)*dz,across=abs((sx-x)*dz-(sz-z)*dx)
      if(forward>=-.01&&forward<length&&across<=step.width*.5){
        const t=clamp(forward/length)
        return lerp(step.h,base,tread?Math.floor(t*step.count)/step.count:t)
      }
    }
    return tile?.h??0
  }
  const us=rooms.map(r=>r[2]),vs=rooms.map(r=>r[3])
  const u=min(...us),v=min(...vs),w=max(...rooms.map(r=>r[2]+r[4]))-u,d=max(...rooms.map(r=>r[3]+r[5]))-v
  return {area,lift,shortcuts,escapement,winch,batteries:engines,bounds:{u,v,w,d},at,tiles,zones,arches,walls,posts,steps,blocks,clear,walk,floor,block,index}
}

// Build an area from the same room masks and connections used by the event engine.
// The first area retains its authored mesh layout and local save coordinates.
export function areaMap(source,compiled,id,entry){
  const area=regions[id],rooms=compiled[id].nodes.filter(r=>r&&!r.deleted)
  const links=source.links.filter(l=>l.from.zone===id||l.to.zone===id)
  const ports=links.filter(l=>l.from.zone!==l.to.zone&&l.from.zone!==1&&l.to.zone!==1).map(l=>{
    const [a,b]=l.from.zone===id?[l.from,l.to]:[l.to,l.from]
    return {room:a.room,to:b.zone,dest:b.room}
  })
  for(const p of avenueGates){
    if(id===1)ports.push({...p})
    if(id===p.to)ports.push({room:p.dest,to:1,dest:p.room,u:p.back[0],v:p.back[1],nx:p.backX??-p.nx,nz:p.backX?0:-p.nz})
  }
  const left=id?Math.min(...rooms.map(r=>r.gridX)):0,top=area.start-46
  const map=id===1?buildMap({region:id,...avenuePlan(compiled[id].nodes)}):id?buildMap({region:id,rooms:rooms.map(r=>{
    const [name,en]=roomLabel(id,r,ports.find(p=>p.room===r.id)?.to)
    return [r.id,name,r.gridX-left,r.gridY-top,r.width,r.height,r.cells.map(c=>[c.x,c.y]),r.type,en,r.upper]
  }),doors:links.filter(l=>l.from.zone===l.to.zone).map(l=>[l.from.room,l.to.room])}):entry
  for(const zone of map.zones.values()){
    const r=compiled[id].nodes[zone.id]
    zone.type=r.type
    if(id===1)[zone.name,zone.en]=roomLabel(id,r)
    for(const [index,tile] of zone.cells.entries()){
      const pos=id===1?r.cells[index]:r.cells.find(c=>c.x===tile.u-zone.u&&c.y===tile.v-zone.v)
      if(!pos)throw Error('地图版本不符 '+id+'/'+tile.id)
      tile.cell=pos.id
    }
    if(id&&r.type.includes('Boss')){
      const anchor=zone.cells.at(-1)
      zone.focus={x:anchor.x,z:anchor.z}
    }
  }
  map.ports=ports
  for(const port of ports){
    const dest=compiled[port.to].nodes[port.dest]
    const wall=map.walls.find(w=>w.cell.id===port.room&&!w.other&&(
      port.u!=null?w.cell.u===port.u&&w.cell.v===port.v&&w.nx===port.nx&&w.nz===port.nz:
        dest.cells.some(c=>c.x+dest.gridX===w.cell.u+left-w.nz&&c.y+dest.gridY===w.cell.v+top+w.nx)))
    if(!wall)throw Error('Missing castle gate '+id+'/'+port.room)
    wall.port=port
    port.cell=wall.cell
    port.yaw=Math.atan2(wall.nx,-wall.nz)
  }
  return map
}
