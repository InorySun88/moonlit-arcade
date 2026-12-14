import {abs,min,max,clamp,lerp} from './geometry.js'
import {rise,story,deckHeight} from './tower.js'

// East on the source map points down -Z. The two L-shaped tower landings use explicit cells.
export const span=7.6, half=span/2
const labels=[
  'Moon Gate','Candle Altar','Side Vault','Broken Colonnade','Vaulted Hall','Guard Gallery','East Stair','Moonlit Walk','Ruined Passage','Broken Landing',null,'Chapel','West Vault','Hidden Niche','Stepped Court','Lantern Gallery','Inner Gate','East Guardroom','Ember Rest','East Tower',null,null,'West Terrace','Returning Hall','Upper Chamber','Royal Guard Hall','Central Court','Stone Gallery','Quiet Room','Portrait Gallery','Moon Well','High Bridge',null,'Lord’s Antechamber','East Hall','North Guardroom','North Hall','Central Stair','Tower Bridge','Domed Sanctuary','Upper Walk',null,'Garden Gate','Throne Room','First Sigil','Second Sigil','Third Sigil','Garden Lift','West Landing','East Landing','West Tower','Upper East Tower',null,null,'Old Rampart','Lookout','Outer Gallery','Lower Wall'
]
labels[82]='Watch Camp'
const pair=(a,b)=>min(a,b)*100+max(a,b)
export function buildMap({rooms,doors}){
  const tiles=new Map(),zones=new Map(),walls=[],arches=[],posts=new Map(),steps=[],blocks=[]
  const links=new Set(doors.map(([a,b])=>pair(a,b)))
  const key=(u,v)=>u+','+v
  const baseAt=(x,z)=>tiles.get(key(1-Math.round(z/span),46+Math.round(x/span)))
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
  for(const [id,name,u,v,w,d,mask] of rooms){
    const level=story(id),height=level*rise+(id===1||id===3?.64:0)
    const zone={id,name:id===42?'庭园门厅':name,en:labels[id],u,v,w,d,height,level:level+1,cells:[]}
    zones.set(id,zone)
    for(let i=0;i<w;i++)for(let j=0;j<d;j++){
      if(mask&&!mask.some(([a,b])=>a===i&&b===j))continue
      const cell={id,u:u+i,v:v+j,x:(v+j-46)*span,z:(1-u-i)*span,h:height,zone}
      tiles.set(key(cell.u,cell.v),cell)
      zone.cells.push(cell)
    }
  }
  // The tower belongs to Moon Gate. Never roll the encounter in the room underneath a bridge.
  const towers=Array.from({length:4},(_,i)=>Object.assign(Object.create(tiles.get(key(0,46))),{tower:true,level:i+1}))
  function at(x,z,y){
    const h=deckHeight(x,z,y)
    return h===undefined?baseAt(x,z):towers[Math.round(h/rise)]
  }
  function block(x,z,rx,rz,top=10){
    blocks.push({x,z,rx,rz,top})
  }
  const found=new Set()
  for(const cell of tiles.values()){
    const {id,u,v,x,z,h}=cell
    for(let i=0;i<4;i++){
      const [du,dv]=dirs[i],other=tiles.get(key(u+du,v+dv))
      if(other&&(other.id===id||i>=2))continue
      const nx=dv,nz=-du,cx=x+nx*half,cz=z+nz*half
      // Leave the turn at the foot of the north gallery clear.
      const portal=other&&!(id===6&&other.id===16&&v===44)&&links.has(pair(id,other.id))&&!found.has(pair(id,other.id))
      const edge={x:cx,z:cz,h:max(h,other?.h??h),base:min(h,other?.h??h),nx,nz,angle:-i*Math.PI/2,cell,other}
      if(portal){
        found.add(pair(id,other.id))
        arches.push(edge)
        for(const s of [-1,1])block(cx+s*nz*2.985,cz+s*nx*2.985,nx?.54:.86,nx?.86:.54)
        if(edge.h>edge.base+.01){
          const slope=h<other.h?1:-1
          const height=edge.h-edge.base,large=height>2
          const dx=nx*slope,dz=nz*slope,inset=large?3.28:0,width=large?3.62:5.54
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
        edge.open=!other&&![2,4,5,12,13,17,25,29,33,35,39,43,44,45,46,50,51].includes(id)
        edge.exit=!other&&deckHeight(cx+.1*nx,cz+.1*nz,h)!==undefined
        walls.push(edge)
        if(edge.exit){
          for(const s of [-1,1])block(cx+s*nz*2.85,cz+s*nx*2.85,nx?.33:.95,nx?.95:.33)
        }else block(cx,cz,nx?.39:half,nx?half:.39,edge.open?1.15:12)
      }
      for(const s of [-1,1]){
        const px=cx+nz*half*s,pz=cz+nx*half*s,k=key(Math.round(px*10),Math.round(pz*10))
        if(!posts.has(k)){
          posts.set(k,{x:px,z:pz,h:edge.base})
          block(px,pz,.61,.61)
        }else posts.get(k).h=min(posts.get(k).h,edge.base)
      }
    }
  }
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
      if(eye>b.top)continue
      const dx=max(0,abs(x-b.x)-b.rx),dz=max(0,abs(z-b.z)-b.rz)
      if(dx*dx+dz*dz<r*r)return false
    }
    return true
  }
  function walk(pos,dx,dz,r=.29){
    const count=max(1,Math.ceil(Math.hypot(dx,dz)/.12))
    function valid(x,z){
      return at(x,z,pos.y)&&clear(x,z,r,0,pos.y)&&abs(floor(x,z,false,pos.y)-pos.y)<.165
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
    const tile=baseAt(x,z)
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
  return {at,tiles,zones,arches,walls,posts,steps,blocks,clear,walk,floor,block,index}
}
