import {abs,min,max,clamp,lerp} from './geometry.js'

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
  const at=(x,z)=>tiles.get(key(1-Math.round(z/span),46+Math.round(x/span)))
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
  for(const [id,name,u,v,w,d,mask] of rooms){
    const height=([0,45,46,82].includes(id)?0:id===1||id===3?4:Math.round((47-(v+d/2))*3.4))*.16
    const zone={id,name:id===42?'庭园门厅':name,en:labels[id],u,v,w,d,height,cells:[]}
    zones.set(id,zone)
    for(let i=0;i<w;i++)for(let j=0;j<d;j++){
      if(mask&&!mask.some(([a,b])=>a===i&&b===j))continue
      const cell={id,u:u+i,v:v+j,x:(v+j-46)*span,z:(1-u-i)*span,h:height,zone}
      tiles.set(key(cell.u,cell.v),cell)
      zone.cells.push(cell)
    }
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
      const portal=other&&links.has(pair(id,other.id))&&!found.has(pair(id,other.id))
      const edge={x:cx,z:cz,h:max(h,other?.h??h),base:min(h,other?.h??h),nx,nz,angle:-i*Math.PI/2,cell,other}
      if(portal){
        found.add(pair(id,other.id))
        arches.push(edge)
        for(const s of [-1,1])block(cx+s*nz*2.985,cz+s*nx*2.985,nx?.54:.86,nx?.86:.54)
        if(edge.h>edge.base+.01){
          const slope=h<other.h?1:-1
          steps.push({...edge,dx:nx*slope,dz:nz*slope,count:Math.round((edge.h-edge.base)/.16),length:min(3.48,1.2+(edge.h-edge.base)*1.45)})
        }
      }else{
        edge.open=!other&&![2,4,5,12,13,17,25,29,33,35,39,43,44,45,46,50,51].includes(id)
        walls.push(edge)
        block(cx,cz,nx?.39:half,nx?half:.39,edge.open?1.15:12)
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
  function clear(x,z,r,eye=0){
    for(const b of bins.get(key(Math.floor(x/span),Math.floor(z/span)))||[]){
      if(eye>b.top)continue
      const dx=max(0,abs(x-b.x)-b.rx),dz=max(0,abs(z-b.z)-b.rz)
      if(dx*dx+dz*dz<r*r)return false
    }
    return true
  }
  function walk(pos,dx,dz,r=.29){
    const count=max(1,Math.ceil(Math.hypot(dx,dz)/.12))
    for(let i=0;i<count;i++){
      if(at(pos.x+dx/count,pos.z)&&clear(pos.x+dx/count,pos.z,r))pos.x+=dx/count
      if(at(pos.x,pos.z+dz/count)&&clear(pos.x,pos.z+dz/count,r))pos.z+=dz/count
    }
    pos.y=floor(pos.x,pos.z)
  }
  function floor(x,z,tread=false){
    const h=at(x,z)?.h??0
    for(const step of steps){
      const {x:sx,z:sz,dx,dz,length,base}=step
      const forward=(sx-x)*dx+(sz-z)*dz,across=abs((sx-x)*dz-(sz-z)*dx)
      if(forward>=-.01&&forward<length&&across<=2.76){
        const t=clamp(forward/length)
        return lerp(step.h,base,tread?Math.floor(t*step.count)/step.count:t)
      }
    }
    return h
  }
  return {at,tiles,zones,arches,walls,posts,steps,blocks,clear,walk,floor,block,index}
}
