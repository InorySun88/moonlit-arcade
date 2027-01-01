import {lensReverseBlocked} from './return-shutters.js'
import {impactHeight} from './court-impact.js'
import {storyFacadeKind,storyFacadeHeight} from './workshop-story-building-damage.js'
import {storyCourt,storyFront,storyHall,storyTerrain,storyCrater,storyHallMasonry,storyAscentMasonry,storyRescueMasonry,storyRescueFloor,storyRescueClear} from './workshop-story-terrain.js'
import {ruinEdges,installRuins,moveRuinPacing} from './workshop-ruins.js'
import {surfaceY,unsupported} from './workshop-ruins-paths.js'
import {region as ruinSector,ledges} from './workshop-ruins-plan.js'
import {districts,thresholds} from './districts.js'
import {cellarFloor} from './cellar-floor.js'
import {cellar,cellarGates} from './cellar-plan.js'
import {abs,min,max,clamp,lerp} from './geometry.js'
import {rise,spire} from './tower.js'
import {rooms as avenueRooms,doors as avenueDoors,avenueGates,installAvenue,halls,landings as flightBays} from './avenue-plan.js'
import {regions,roomLabel,floorOf} from './regions.js'
import {vaultPlan} from './outer-vault-plan.js'
import {belfries,innerShift} from './outer-belfries.js'
import {plan as west} from './ward-west.js'
import {plan as crown,ruinedCrown,shrineFallCrown,forgeLanding,royalBay,newRoyalDoor,markRoyalAscent} from './ward-crown.js'
import {plan as clock} from './ward-clock.js'
import {installCurtain,registerRoyalGuide} from './outer-wall-plan.js'

// East on the source map points down -Z. The two L-shaped tower landings use explicit cells.
export const span=7.6, half=span/2
const pair=(a,b)=>min(a,b)*2048+max(a,b)
export function buildMap(spec,previousForge=false){
  const {region=0,ruinedWorkshops=true,cacheReturns=true}=spec
  const chapter=!region&&spec.workshopPhase!=null?storyTerrain(spec.workshopPhase):null
  const damaged=chapter?chapter.royal:ruinedWorkshops,starDamaged=chapter?chapter.astrology:ruinedWorkshops
  let {rooms,doors,halls:inside=[],spans=[],canopies=[],grottos=[],posts:guards={},landings:bays=[]}=spec
  const collapsed=!region&&damaged&&!previousForge
  const shrineFell=collapsed&&!spec.formerShrine
  const additions=[belfries,west,shrineFell?shrineFallCrown:collapsed?ruinedCrown:crown,clock]
  if(!region){
    if(collapsed)rooms=rooms.map(forgeLanding)
    rooms=rooms.concat(vaultPlan.rooms,...additions.map(a=>a.rooms))
    doors=doors.concat(vaultPlan.doors,...additions.map(a=>a.doors))
    bays=bays.concat(vaultPlan.landings,...additions.map(a=>a.landings||[]))
    guards={...guards,...vaultPlan.posts}
    grottos=vaultPlan.rooms.map(r=>r[0])
    inside=inside.concat(grottos,...additions.map(a=>a.halls))
  }
  const area=regions[region],lift=spire(area,span),deckHeight=lift.height
  const tiles=new Map(),zones=new Map(),walls=[],arches=[],posts=new Map(),steps=[],blocks=[]
  const links=new Set(doors.map(([a,b])=>pair(a,b)))
  if(!region&&damaged)ruinEdges(links,pair,previousForge,starDamaged)
  const key=(u,v)=>u+','+v
  // A shaft may cross both a street and a roof. Follow the nearest deck continuously.
  function atLevel(u,v,y){
    let t=tiles.get(key(u,v))
    while(t?.above&&y>(t.h+t.above.h)*.5)t=t.above
    return t
  }
  let clockFrame
  const baseAt=(x,z,y)=>{
    const carrier=clockFrame?.at(x,z,y)
    // The transient service shelf is a real support, not a playable checkpoint
    // in the unrelated roof room stacked above it.
    return carrier?carrier.cell??undefined:atLevel(1-Math.round(z/span),46+Math.round(x/span),y)
  }
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
  for(const [id,name,u,v,w,d,mask,type,en,upper] of rooms){
    // Omit the entire bay before stacking floors, finding neighbours or building collision.
    if(!region&&starDamaged&&id>=870&&id<990&&!ruinSector.has(id))continue
    const level=upper??floorOf(area,v+area.start-46+(d-1)/2)
    const height=level*rise
    const zone={id,type,name,en,u,v,w,d,height,level:level+1,cells:[]}
    if(!region)Object.assign(zone,{inside:inside.includes(id),span:spans.includes(id),
      canopy:canopies.includes(id),grotto:grottos.includes(id),guard:guards[id]})
    zones.set(id,zone)
    function addCell(u,v){
      // The crown's easternmost two bays are completely lost in the quake.
      // These are actual absent upper supports, not intact hidden colliders.
      if(chapter?.royal&&id===843&&v===41&&(u===52||u===53))return
      const cell={id,u,v,x:(v-46)*span,z:(1-u)*span,h:height,zone}
      // This two-tile cache moved; its campaign coordinates did not. Do not
      // append a second event or renumber intact saves when the terrain flips.
      if(shrineFell&&id===776)cell.workshopCellKey=key(58,u===57?40:41)
      const k=key(cell.u,cell.v),overlap=tiles.get(k)
      if(overlap&&region<=1){
        const stack=[cell]
        for(let t=overlap;t;t=t.above)stack.push(t)
        stack.sort((a,b)=>a.h-b.h)
        for(const [i,t] of stack.entries()){
          if(i&&t.h-stack[i-1].h<rise*2-.01)throw Error('Overlapping floors '+region+'/'+id+' '+k)
          t.above=stack[i+1]
          t.overpass=i>0
          tiles.set(i?k+','+i:k,t)
        }
      }else tiles.set(k,cell)
      zone.cells.push(cell)
    }
    for(let i=0;i<w;i++)for(let j=0;j<d;j++){
      if(mask&&!mask.some(([a,b])=>a===i&&b===j))continue
      addCell(u+i,v+j)
    }
    if(chapter&&id===85)for(const [a,b] of storyFront)addCell(a,b)
    if(!region&&starDamaged&&ledges[id]){
      for(const [a,b] of ledges[id])addCell(a,b)
      const rows=zone.cells.map(t=>t.u),cols=zone.cells.map(t=>t.v)
      zone.u=min(...rows);zone.v=min(...cols)
      zone.w=max(...rows)-zone.u+1;zone.d=max(...cols)-zone.v+1
    }
  }
  // Face the first votive across the nave, leaving the rear bell bay empty.
  if(!region)zones.get(0).cells.unshift(zones.get(0).cells.splice(1,1)[0])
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
  const shortcutPairs=new Set(additions.flatMap(a=>a.shortcuts||[]).map(([a,b])=>pair(a,b)))
  const offsets=new Map((region===1?flightBays:bays).map(([a,b,n])=>[pair(a,b),n]))
  // Place the surviving doors at the far ends of the switchbacks.
  if(!region&&starDamaged)for(const [a,b,n] of [
    [908,914,14],[925,926,59],[940,941,11],[974,978,13],[977,978,56],[979,987,12]
  ])offsets.set(pair(a,b),n)
  const found=new Set()
  // What a tile meets across one of its four edges.
  function beside(cell,i){
    const {id,u,v,h}=cell,[du,dv]=dirs[i]
    let adjacent=atLevel(u+du,v+dv,h)
    // A landing can be equidistant from the stage below and its fly
    // gallery. Only the authored stair may meet the upper deck here.
    if(region<=1&&adjacent?.above&&abs(adjacent.above.h-h)<=rise+.01&&links.has(pair(id,adjacent.above.id)))
      adjacent=adjacent.above
    // At the lip of an underpass two storeys can be equally near a
    // stair. The upper room needs its own wall, above the lower flight.
    const separate=region<=1&&(abs(h-adjacent?.h)>rise+.01||
      adjacent&&adjacent.h!==h&&atLevel(u,v,adjacent.h)!==cell&&!links.has(pair(id,adjacent.id)))
    return separate?undefined:adjacent
  }
  for(const cell of tiles.values()){
    const {id,u,v,x,z,h}=cell
    for(let i=0;i<4;i++){
      const [du,dv]=dirs[i],other=beside(cell,i)
      const bay=!region&&!collapsed&&royalBay(cell,other)
      const hall=chapter&&!damaged&&storyHall(cell,other)&&!shortcutPairs.has(pair(id,other.id))
      const approach=chapter&&other&&[id,other.id].includes(85)&&[id,other.id].includes(92)&&u===61&&other.u===61
      if(other&&(other.id===id&&bay!=='screen'||i>=2))continue
      if(approach||hall){
        const nx=dv,nz=-du,cx=x+nx*half,cz=z+nz*half
        const e={x:cx,z:cz,h,base:h,nx,nz,angle:-i*Math.PI/2,cell,other}
        if(hall)e.openHall=true
        else e.storyDoor=true
        arches.push(e)
        if(approach&&chapter.astrology){
          e.storyRubble=true
          e.ruinBarrier={kind:'story entrance fall',edge:e}
          for(let k=0;k<3;k++)block(cx+(nz?k-1:0)*2.42,cz+(nx?k-1:0)*2.42,nx?.85:1.14,nx?1.14:.85,3.85).layer=h
        }
        continue
      }
      const nx=dv,nz=-du,cx=x+nx*half,cz=z+nz*half
      const broadStair=region===1&&i===0&&abs(x)<8&&u>=33&&u<40
      const offset=other&&offsets.get(pair(id,other.id))
      const shoulderExit=previousForge&&id===763&&other?.id===765&&u===54&&v===41
      const portal=shoulderExit||bay==='portal'||other&&(offset==null||offset===(nx?u:v-46))&&links.has(pair(id,other.id))&&
        (broadStair||!found.has(pair(id,other.id)))
      const edge={x:cx,z:cz,h:max(h,other?.h??h),base:min(h,other?.h??h),nx,nz,angle:-i*Math.PI/2,cell,other}
      const before=blocks.length
      // Keep an uninterrupted north/south promenade. Outside it the
      // doorway and its threshold have the same width on both sides.
      if(region===1&&other&&h===0&&other.h===0&&i===0&&abs(x)<12&&
          !halls.has(id)&&!halls.has(other.id)&&links.has(pair(id,other.id))){
        if(portal){
          found.add(pair(id,other.id))
          edge.promenade=true
          arches.push(edge)
        }
        continue
      }
      if(portal){
        found.add(pair(id,other.id))
        arches.push(edge)
        const refit=!region&&(bay==='portal'||newRoyalDoor(min(id,other.id),max(id,other.id)))
        for(const s of [-1,1]){
          const jamb=block(cx+s*nz*2.985,cz+s*nx*2.985,nx?.54:broadStair?.45:.86,nx?.86:.54)
          if(refit)jamb.late=true
          if(chapter?.royal&&storyHall(cell,other))(edge.storyHallJambs??=[]).push(jamb)
        }
        if(edge.h>edge.base+.01){
          const slope=h<other.h?1:-1
          const height=edge.h-edge.base,large=height>2
          const dx=nx*slope,dz=nz*slope,width=broadStair?5.61:large?3.62:5.54
          // Reserve a landing on the side that takes a turn. A straight
          // flight can still run almost to the centre of the next tile.
          // The cellar flights meet at a right angle. Keep both runs
          // outside the width of the other, including their handrails.
          const extent=t=>!region&&starDamaged&&t.id===439?half-width/2-.24:region===1&&!broadStair&&[-1,1].some(s=>{
            const side=atLevel(t.u+s*nx,t.v+s*nz,t.h)
            return side?.h===t.h&&(side.id===t.id||links.has(pair(t.id,side.id)))
          })?2.2:3.28
          const upper=h>other.h?cell:other
          const inset=large?extent(upper):0
          const length=large?inset+extent(upper===cell?other:cell):min(3.48,1.2+height*1.45)
          const step={x:cx+inset*dx,z:cz+inset*dz,angle:edge.angle,base:edge.base,h:edge.h,dx,dz,
            count:Math.round(height/.16),length,inset,width,large}
          steps.push(step)
          for(const c of [cell,other])(c.steps??=[]).push(step)
          if(large){
            edge.stair=step
            if(!region&&upper.id===489)step.rubble=true
            upper.cut=step
            const mid=length/2
            for(const s of [-1,1])block(step.x-mid*dx+s*dz*width/2,step.z-mid*dz+s*dx*width/2,dx?mid:.09,dx?.09:mid,1.12)
          }
        }
      }else{
        edge.open=!region?!cell.zone.inside&&!other?.zone.inside:region===1?!halls.has(id)&&!halls.has(other?.id):!other&&!['主Boss','隐藏Boss','宝箱','精英'].includes(cell.zone.type)
        edge.exit=!other&&deckHeight(cx+.1*nx,cz+.1*nz,h)!==undefined
        walls.push(edge)
        if(edge.exit){
          for(const s of [-1,1])block(cx+s*nz*2.85,cz+s*nx*2.85,nx?.33:.95,nx?.95:.33)
        }else{
          const b=block(cx,cz,nx?.39:half,nx?half:.39,edge.open?1.15:12)
          if(region<=1)edge.block=b
          if(bay==='screen'){
            ;(cell.partition??=new Set()).add(other);(other.partition??=new Set()).add(cell)
            b.late=true // a v7 save in the new partition may walk out, never in
          }
          if(cell.overpass||cell.above)b.layer=h
        }
      }
      if(region<=1)for(let j=before;j<blocks.length;j++)blocks[j].layer=edge.base
      if(region<=1)continue
      for(const s of [-1,1]){
        const px=cx+nz*half*s,pz=cz+nx*half*s,k=key(Math.round(px*10),Math.round(pz*10))
        if(!posts.has(k)){
          posts.set(k,{x:px,z:pz,h:edge.base})
          block(px,pz,.61,.61)
        }else posts.get(k).h=min(posts.get(k).h,edge.base)
      }
    }
  }
  // A landing half a storey up opens on the room above, so the room below still needs
  // its wall. It comes last: the furniture along the other walls keeps its place.
  if(!region)for(const cell of tiles.values())for(const i of [2,3]){
    const other=beside(cell,i)
    if(!other||other.id===cell.id||beside(other,i-2)===cell)continue
    const nx=dirs[i][1],nz=-dirs[i][0],x=cell.x+nx*half,z=cell.z+nz*half
    const b=Object.assign(block(x,z,nx?.39:half,nx?half:.39,12),{layer:cell.h,late:true})
    walls.push({x,z,h:other.h,base:cell.h,nx,nz,angle:-i*Math.PI/2,cell,other,block:b,late:true})
  }
  const avenuePlan=region===1?installAvenue(zones,arches,block):null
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
  const curtain=!region?installCurtain(zones,walls,block,additions.flatMap(a=>a.shortcuts),arches,west.reserveDoors):null
  if(curtain&&chapter){
    curtain.story=chapter
    storyCourt(curtain,zones,walls,arches,block)
  }
  if(curtain&&damaged){
    installRuins(zones,arches,curtain,block,walls,previousForge,cacheReturns,starDamaged)
    clockFrame=curtain.ruins.clockFrame
    // Only a pre-collapse save inside this wing needs a second collision map.
    if(shrineFell)curtain.ruins.beforeShrine=()=>buildMap({...spec,formerShrine:true})
    if(collapsed)curtain.ruins.previousForge=()=>buildMap({...spec,workshopPhase:undefined},true)
    if(collapsed&&cacheReturns)curtain.ruins.beforeCacheReturns=()=>buildMap({...spec,workshopPhase:undefined,cacheReturns:false})
    curtain.intactPlan=()=>buildMap({...spec,workshopPhase:undefined,ruinedWorkshops:false})
    for(const id of [765,773,776])for(const t of zones.get(id).cells)
      if((t.v===40||t.v===41)&&!t.fracture&&t.u>=56&&t.u<=58&&
        // Opening the alcove removes the west fracture, not the level crank floor.
        !(shrineFell&&t.id===773&&t.v===40))t.courtDeck=true
    // Five severed centre-to-centre links. Route the field guide around
    // their shear faces; the actual footing still comes from impactHeight.
    const court=zones.get(85).cells
    if(!chapter||chapter.split)for(const [a,b] of [[17,23],[18,24],[30,36],[33,39],[42,48]]){
      const left=court[a-1],right=court[b-1]
      ;(left.partition??=new Set()).add(right)
      ;(right.partition??=new Set()).add(left)
    }
  }
  if(chapter?.royal){
    storyHallMasonry(curtain,walls,arches);storyAscentMasonry(curtain,arches,block);storyRescueMasonry(curtain,zones)
    // The blast cuts the actual floor profiles as well as their curtain-facing
    // wall. Keep the intact version unchanged; the eastern gallery and crown
    // no longer retain an unnaturally complete rectangular silhouette.
    const profiles={
      'lower-corner':[1.30,1.42,1.95,2.37,1.76,2.16,2.72,2.95,3.12],
      'lower-shoulder':[3.12,2.44,2.33,1.78,1.59,1.82,2.12,2.53,2.75],
      'lower-end':[2.75,2.38,2.09,1.82,2.39,2.82,3.26,3.50,3.80],
      'east-crown':[3.10,2.55,2.85,1.68,1.33,1.26,1.21,1.42,2.50]
    }
    for(const e of [...walls,...arches]){
      const kind=storyFacadeKind(e);if(!kind)continue
      e.storyFacade=kind;e.cell.ruinRoof=true
      if(profiles[kind])e.cell.fracture={nx:e.nx,nz:e.nz,rim:profiles[kind]}
      // Match the surviving masonry footprint, including wall sections that
      // have moved inward with the torn floor. The original barrier remains
      // solely as a foot-edge guard; its old two-storey top cannot hide views.
      if(e.block&&!e.seal&&storyFacadeHeight(kind,0)!==undefined){
        e.block.top=.02
        for(let i=0;i<8;i++){
          const u=-3.325+i*.95,f=e.cell.fracture
          const inset=f?.nx===e.nx&&f.nz===e.nz?(f.rim[7-i]+f.rim[8-i])*.5-3.8:0
          const x=e.x+e.nz*u+e.nx*inset,z=e.z-e.nx*u+e.nz*inset
          const h=Math.max(storyFacadeHeight(kind,u-.46),storyFacadeHeight(kind,u),storyFacadeHeight(kind,u+.46))
          block(x,z,e.nx?.56:.62,e.nz?.56:.62,h).layer=e.base
        }
      }
    }
    // The adjoining surviving platforms are chipped deeply toward their
    // real support below. The known middle of the 53:40 vista still stands.
    for(const t of zones.get(843).cells)if(t.v===40&&t.u>=52){
      t.fracture={nx:1,nz:0,rim:t.u===53?[1.78,1.36,.92,1.28,1.12,.88,.53,.96,1.24]:[1.24,1.16,.44,.82,1.27,.78,1.49,1.56,2.1]}
      for(const e of walls)if(e.cell===t&&!e.other)e.storyMissingCap=true
    }
    for(const t of zones.get(843).cells)if(t.u===53&&t.v<40){
      t.fracture={nx:0,nz:-1,rim:t.v===38?[3.8,2.72,1.92,1.02,1.36,.86,1.72,2.04,1.36]:[1.36,.71,1.12,.64,1.82,1.11,2.12,2.71,3.0]}
      for(const e of walls)if(e.cell===t&&!e.other&&e.nx)e.storyMissingCap=true
    }
    zones.get(840).cells.find(t=>t.u===51&&t.v===39).ruinRoof=true
    zones.get(799).cells.find(t=>t.u===54&&t.v===40).ruinRoof=true
    // Broken cornice pieces with height occupy two small wall-foot volumes,
    // not a fake all-room collision box; the central gallery aisle survives.
    block(-37.72,-414.93,.78,.58,1.18).layer=0
    block(-36.47,-414.45,.65,.52,.82).layer=0
  }
  // Keep the two warded pockets separate in walk and campaign-map checks.
  if(curtain)for(const [id,,,,,,,,,level] of west.rooms){
    if(level<0)zones.get(id).tideWing='depth'
    else if(west.reserve.has(id))zones.get(id).tideWing='reserve'
  }
  index()
  // Squared distance to the footprint, reflecting the point into one quadrant.
  // A bevel clips the rectangle from (rx, rz-cz) to (rx-cx, rz).
  function blockDistanceSq(b,x,z){
    const u=abs(x-b.x)-b.rx,v=abs(z-b.z)-b.rz
    if(b.bevel){
      const cx=b.rx*b.bevel,cz=b.rz*b.bevel
      if(u>-cx&&v>-cz){
        const a=u+cx
        if(a*cz+v*cx<=0)return 0
        const t=clamp((a*cx-v*cz)/(cx*cx+cz*cz))
        return (a-t*cx)**2+(v+t*cz)**2
      }
    }
    return max(0,u)**2+max(0,v)**2
  }
  // A flight overhead has its rails on the landing, not in the outer wall's room below.
  const overhead=region?rise+.01:rise*.75
  function clear(x,z,r,eye=0,y,from){
    if(chapter?.royal&&!eye&&curtain.storyRescue){
      const tile=baseAt(x,z,y),pit=curtain.storyRescue
      // The larger hole approaches the bay boundary. A foot centred in the
      // neighbouring ground cell must not extend over an unsupported lip.
      if((tile?.storyRescuePit||tile?.h===pit.tile.h&&Math.abs(y??0)<.26)&&!storyRescueClear(pit,x,z,r,y??0))return false
    }
    if(chapter?.split&&!eye&&baseAt(x,z,y)?.id===85&&storyCrater(x,z,impactHeight))return false
    if(!eye&&lensReverseBlocked(curtain?.lensReturn,x,z,y,from))return false
    const deck=clockFrame?.at(x,z,y)
    if(deck&&!eye&&!clockFrame.at(x,z,y,r)&&(!deck.cell||Math.abs(z-deck.cell.z)>half))return false
    if(!deck&&curtain?.ruins&&eye<.001&&unsupported(baseAt(x,z,y),x,z,y)&&!(from&&unsupported(baseAt(from.x,from.z,from.y),from.x,from.z,from.y)))return false
    if(curtain&&baseAt(x,z,y)?.log&&(!curtain.tree.open||abs(x)+r>1.36))return false
    if(deckHeight(x,z,y)!==undefined){
      for(const [a,b] of dirs){
        const u=x+a*r,v=z+b*r
        if(deckHeight(u,v,y)===undefined&&abs((baseAt(u,v)?.h??-50)-y)>.25)return false
      }
      return true
    }
    for(const b of bins.get(key(Math.floor(x/span),Math.floor(z/span)))||[]){
      // A thin, real clockframe projects over a strip of the sheared lower slab.
      // The original foot blockers still protect every unsupported side of it.
      if(b.sheared910&&deck&&deck===clockFrame.lower&&clockFrame.at(x,z,y,r))continue
      if(eye>b.top||b.layer!=null&&((y??0)-b.layer>rise+.01||b.layer-(y??0)>overhead))continue
      if(b.gate?.open){
        // An unlatched push gate opens toward the porch. Block a reverse
        // crossing at its actual plane; a saved pose on either side can always
        // step away. Neither the wall nor the floors above/below are one-way.
        if(!eye&&b.gate.oneWay&&from&&from.z<=b.z&&z>from.z&&z>=b.z&&abs(x-b.x)<b.rx+r)return false
        continue
      }
      if(blockDistanceSq(b,x,z)<r*r){
        // A save made before this footprint existed may stand inside it. It can walk out, not back in.
        if(b.late&&from&&blockDistanceSq(b,from.x,from.z)<r*r)continue
        // The tide ward resists inward motion only. A pre-ward save can stand in
        // its aperture and walk back out. Raycasts and the atlas still see a barrier.
        const n=b.gate?.outward
        if(!n||!from||(x-from.x)*n.x+(z-from.z)*n.z<0)return false
      }
    }
    return true
  }
  function walk(pos,dx,dz,r=.29,blocked){
    // A tilted flag can add a 9 cm lip to a near 1:1 slope. Sample
    // the court more finely without changing the permitted step height.
    const pitch=curtain?.ruins&&baseAt(pos.x,pos.z,pos.y)?.id===85 ? .055 : .12
    const count=max(1,Math.ceil(Math.hypot(dx,dz)/pitch))
    function valid(x,z){
      return at(x,z,pos.y)&&clear(x,z,r,0,pos.y,pos)&&abs(floor(x,z,false,pos.y)-pos.y)<.165&&!blocked?.(x,z,pos)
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
    const frameDeck=clockFrame?.at(x,z,y)
    if(frameDeck)return frameDeck.h
    const tile=baseAt(x,z,y)
    if(tile?.storyRescuePit){const pit=storyRescueFloor(tile.storyRescuePit,x,z);if(pit!==undefined)return pit}
    if(tile?.ruinFlights||tile?.ruinCrest){const h=surfaceY(tile,x,z,y);if(h!==undefined)return h}
    if(tile?.steps)for(const step of tile.steps){
      const {x:sx,z:sz,dx,dz,length,base}=step
      const forward=(sx-x)*dx+(sz-z)*dz,across=abs((sx-x)*dz-(sz-z)*dx)
      if(forward>=-.01&&forward<length&&across<=step.width*.5){
        const t=clamp(forward/length)
        return lerp(step.h,base,tread&&!step.rubble&&!step.ruinRamp?Math.floor(t*step.count)/step.count:t)
      }
    }
    if(curtain?.ruins&&(tile?.id===85||tile?.courtDeck))return impactHeight(x,z,chapter?.split!==false)
    return tile?.h??0
  }
  const us=rooms.map(r=>r[2]),vs=rooms.map(r=>r[3])
  const u=min(...us),v=min(...vs),w=max(...rooms.map(r=>r[2]+r[4]))-u,d=max(...rooms.map(r=>r[3]+r[5]))-v
  if(curtain)curtain.observatoryMap={curtain,at,zones,arches}
  return registerRoyalGuide({area,lift,curtain,workshopPhase:spec.workshopPhase,avenuePlan,bounds:{u,v,w,d},at,tiles,zones,arches,walls,posts,steps,blocks,clear,walk,floor,block,index})
}

// Build an area from the same room masks and connections used by the event engine.
// The first two districts have independent maps and stable campaign cell IDs.
export function areaMap(compiled,id,entry,north,chapel){
  const area=regions[id],ports=[]
  for(const [from,gates] of [[1,avenueGates],[cellar,cellarGates]])for(const p of gates){
    if(id===from)ports.push({...p})
    if(id===p.to)ports.push({room:p.dest,to:from,dest:p.room,u:p.back[0]+(id===0?innerShift:0),v:p.back[1],nx:p.backX??-p.nx,nz:p.backX?0:-p.nz})
  }
  const spec=districts.get(id)
  for(const [a,i,b,j] of thresholds){
    if(id!==a&&id!==b)continue
    const [room,to,dest]=id===a?[i,b,j]:[j,a,i]
    const [,east,north,level,nx,nz]=id===2?[20,0,99,19,0,-1]:spec.plan.ports.find(p=>p[0]===room)
    ports.push({room,to,dest,u:north+1,v:east+46,level:level+1,nx,nz})
  }
  const map=spec?cellarFloor({...area,floors:[]}):
    id===2?chapel:id===cellar?north:id===1?buildMap({region:id,rooms:avenueRooms,doors:avenueDoors}):entry
  map.bossSites=[]
  for(const zone of map.zones.values()){
    const r=compiled[id].nodes[zone.id]
    zone.type=r.type
    if(r.type.includes('Boss')){
      zone.bossTile=zone.center||zone.cells.at(-1)
      map.bossSites.push(zone.bossTile)
    }
    if(map.survey){
      if(r.cells.length!==zone.cells.length)throw Error("Room size mismatch "+id+"/"+zone.id)
      r.endCell=zone.center.cell
      if(r.vault)zone.name=zone.en=r.name
      if((map.chapel||map.vintage)&&(r.type==='入口'||r.type==='休息'))zone.shrine=zone.center
      if(r.type.includes('Boss'))zone.focus??=zone.center
      continue
    }
    if(id===1)[zone.name,zone.en]=roomLabel(id,r)
    for(const [index,tile] of zone.cells.entries()){
      const storyId=id===0&&r.storyCells?.[tile.workshopCellKey||tile.u+','+tile.v]
      const pos=storyId?{id:storyId}:id===1||!id&&(r.width!==zone.w||r.height!==zone.d)?r.cells[index]:r.cells.find(c=>c.x===tile.u-zone.u&&c.y===tile.v-zone.v)
      if(!pos)throw Error('地图版本不符 '+id+'/'+tile.id)
      tile.cell=pos.id
    }
    if(r.type.includes('Boss')){
      const anchor=zone.center||zone.cells.at(-1)
      zone.focus={x:anchor.x,z:anchor.z}
    }
  }
  if(id===0){
    if(map.curtain.ruins)moveRuinPacing(map.zones)
    else markRoyalAscent(map.zones)
  }
  // Leave the room centre for its scripted encounter, vault or rest point.
  if(spec&&!map.keep)for(const g of map.survey.devices){
    const r=compiled[id].nodes[g.id]
    if(!r.events.length&&['通道','楼梯','连接'].includes(r.type))continue
    const next=g.trigger.links.find(({to})=>to.id===g.id&&!to.step&&!r.events.some(e=>e.cell===to.cell))
    if(!next)throw Error('No free mechanism cell '+id+'/'+g.id)
    g.trigger=next.to
  }
  map.ports=ports
  for(const port of ports){
    const wall=map.walls.find(w=>!w.other&&w.cell.id===port.room&&w.cell.u===port.u&&w.cell.v===port.v&&
      (port.level==null||w.cell.level===port.level)&&w.nx===port.nx&&w.nz===port.nz)
    if(!wall)throw Error('Missing castle gate '+id+'/'+port.room)
    wall.port=port
    if(map.curtain){
      wall.block.top=wall.cell===map.curtain.gate.trigger?40:8
      if(port.dest===94||port.dest===95)Object.assign(port,{high:true,name:port.dest===94?'内墙 · 断剑悬梯':'内墙 · 星钟悬梯',en:port.dest===94?'Sword landing':'Clock landing'})
      if(port.room===534)Object.assign(port,{name:'鹰门桥下',en:'Eagle Underpass'})
    }
    if(id===10&&port.to===8)Object.assign(port,{name:'主塔上层',en:'Upper Keep'})
    // Leave the upper lip flush. The adjoining tile is in the other scene,
    // so map.walk stops at the seam until the matching passage is used.
    if(port.high)wall.block.top=-1
    port.cell=wall.cell
    port.yaw=Math.atan2(wall.nx,-wall.nz)
  }
  return map
}
