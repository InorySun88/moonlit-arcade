// Stable outer-wall room/cell IDs across the intact, mixed and collapsed
// versions. Existing live room IDs retain their original number. Additional
// intact-only cells are appended; neither destruction nor rewinding a
// checkpoint can reassign a chest, authored event or combat receipt.
import {storyTerrain} from './workshop-story-terrain.js'
export function workshopMapPhase(phase){
  if(phase==null)return undefined
  const t=storyTerrain(phase)
  return t.astrology?7:t.split?6:t.road?5:t.royal?1:0
}
const key=(u,v)=>u+','+v
export function extendWorkshopWorld(world,canonical,variants){
  const rooms=world.zones[0].rooms
  const links=new Set(world.links.filter(l=>l.from.zone===0&&l.to.zone===0).map(l=>[l.from.room,l.to.room].sort((a,b)=>a-b).join('/')))
  const roomMap=new Map()
  function include(map,isCanonical){
    for(const z of map.zones.values()){
      let entry=roomMap.get(z.id)
      if(!entry){
        const old=rooms[z.id]
        if(!old||old.deleted){
          rooms[z.id]={id:z.id,name:world.zones[0].name+' · '+z.name,x:z.u,y:z.v,width:z.w,height:z.d,
            type:z.type,role:'hall',cells:[],events:[],routes:[],terrain:{},internalPlatforms:[],
            defaultEvents:['宝箱','祭坛','事件','战斗'].includes(z.type)}
        }
        const r=rooms[z.id],matched=new Map()
        // The compiled room also covers chapters before the floor gave
        // way. Restore its number here, without adding a physical tile.
        if(isCanonical&&z.lostBay){
          const {u,v,index}=z.lostBay
          for(const c of r.cells)if(c.id>index)c.id++
          r.cells.splice(index,0,{id:index+1,x:u-z.u,y:v-z.v})
          matched.set(key(u,v),index+1)
        }
        let max=0
        for(const c of r.cells||[])max=Math.max(max,c.id)
        if(isCanonical)for(const [i,t]of z.cells.entries()){
          const c=r.width!==z.w||r.height!==z.d?r.cells?.[i]:r.cells?.find(c=>c.x===t.u-z.u&&c.y===t.v-z.v)
          if(c)matched.set(key(t.u,t.v),c.id)
        }
        entry={r,matched,max};roomMap.set(z.id,entry)
      }
      for(const t of z.cells){
        const k=key(t.u,t.v)
        if(!entry.matched.has(k))entry.matched.set(k,++entry.max)
      }
    }
    for(const e of map.arches){
      const a=e.cell.id,b=e.other.id
      if(a===b)continue
      const k=[a,b].sort((a,b)=>a-b).join('/')
      if(links.has(k))continue
      links.add(k);world.links.push({id:'wall_'+a+'_'+b,from:{zone:0,room:a},to:{zone:0,room:b}})
    }
  }
  include(canonical,true)
  for(const m of variants)include(m,false)
  for(const {r,matched,max}of roomMap.values()){
    const prior=r.cells||[]
    if(r.endCell==null&&prior.length){
      // Keep the original final-map endpoint even when an early-only cell
      // is appended beyond it. This is a reward/encounter identity, not a
      // new "last" tile for the intact variant.
      const end=[...prior].sort((a,b)=>a.y-b.y||(a.y%2?b.x-a.x:a.x-b.x)).at(-1)
      r.endCell=end.id
    }
    const cells=Array.from(matched,([k,id])=>{const [u,v]=k.split(',').map(Number);return {u,v,id}}),x=Math.min(...cells.map(t=>t.u)),y=Math.min(...cells.map(t=>t.v))
    Object.assign(r,{x,y,width:Math.max(...cells.map(t=>t.u))-x+1,height:Math.max(...cells.map(t=>t.v))-y+1,
      cells:cells.map(t=>({id:t.id,x:t.u-x,y:t.v-y})).sort((a,b)=>a.id-b.id),nextCellId:Math.max(r.nextCellId||0,max+1),
      storyCells:Object.fromEntries(matched)})
  }
}
