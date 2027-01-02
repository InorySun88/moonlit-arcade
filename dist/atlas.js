import {storyCourtPoints} from './workshop-story-route.js'
import {regions,foxHall,districtOrder} from './regions.js'
import {sections} from './avenue-plan.js'
import {avenueSurvey,mainRoad,surveyFrame,cellarDiagram,roomPath} from './avenue-map.js'
import {span} from './area.js'
import {wallSections,sectionOf,wallFloor,fujinoPost,knowsJuzo} from './outer-wall-plan.js'
import {rise} from './tower.js'
const $=id=>document.getElementById(id)
function button(parent,label,action){
  const b=document.createElement('button')
  b.textContent=label
  b.onclick=action
  parent.append(b)
  return b
}

export const floorLabel=(level,zone)=>zone&&wallFloor(zone)||(level<1?'B'+(1-level):level+'F')

// A single stair cell in the cellar can span an entire storey.
export function floorAt(map,tile,x,z,y){
  if(map.survey&&tile?.step)return 1+Math.round(map.floor(x,z,false,y)/rise)
  return tile?.level??tile?.zone?.level
}

// Match the orientation of the room picker, including the older west-up plans.
const northUp=area=>area.area.id<=1||!!area.survey

// Discovery belongs to the save, not the camera or the terrain sampler. Index only
// physical passages: a mirror destination or a room touching through a wall is not a neighbour.
function roomIndex(map){
  const passages=new Map(),stairs=new Map(),docks=new Map(),blockOwners=new WeakMap()
  const add=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)}
  const link=(from,to,gate)=>{if(from.id!==to.id)add(passages,from.id,{from,to,gate})}
  const door=edge=>{
    const {cell:a,other:b,gate,seal,ruinDrop,ruinBarrier}=edge
    if(ruinBarrier)return
    if(ruinDrop){link(ruinDrop.from,ruinDrop.to);return}
    // The pre-strike road is passable before the oak's saved shortcut is earned.
    // Use its physical gate; after the strike that gate is the oak seal again.
    const g=gate||(edge===map.curtain?.tree?.edge?edge.block.gate:seal)
    // Tide wards block entry, not escape from the inside. Ordinary doors block both ways.
    if(g?.oneWay){link(g.trigger,g.back,g);return}
    const barrier=from=>g?.outward&&from===g.back?null:g
    link(a,b,barrier(a));link(b,a,barrier(b))
  }
  if(map.survey){
    for(const zone of map.zones.values())for(const t of zone.cells){
      if(t.step&&!stairs.has(t.step))stairs.set(t.step,[t])
      for(const {to,gate} of t.links)link(t,to,gate)
    }
  }else{
    for(const edge of map.arches)door(edge)
    for(const {edge} of map.curtain?.seals||[])door(edge)
    for(const zone of map.zones.values())for(const t of zone.cells)
      for(const s of t.steps||[])add(stairs,s,t)
  }
  const ward=map.curtain||map.avenuePlan||map.survey
  for(const p of ward?.ruins?.flights||[]){link(p.low,p.high);link(p.high,p.low)}
  for(const p of ward?.ruins?.drops||[])link(p.from,p.to)
  if(ward?.jump)link(ward.jump.from,ward.jump.to)
  for(const g of ward?.ladders||[]){link(g.foot,g.trigger,g);link(g.trigger,g.foot,g)}
  for(const w of map.walls)if(w.exit)add(docks,w.cell.zone.level,w.cell.id)
  // One winch can shut several doors, far from its trigger. Use each slab's
  // own sill, never the room containing the switch.
  const apertures=[...map.arches,...(map.curtain?.seals||[]).map(s=>s.edge)].filter(e=>e.gate||e.seal)
  function owners(b){
    if(!blockOwners.has(b)){
      const e=apertures.find(e=>(e.gate||e.seal)===b.gate&&e.x===b.x&&e.z===b.z)
      blockOwners.set(b,e?[e.cell.id,e.other.id]:[map.at(b.x,b.z,b.layer??0)?.id])
    }
    return blockOwners.get(b)
  }
  return {passages,stairs,docks,owners}
}

export function minimap(trip){
  const button=$('minimap'),canvas=button.firstElementChild,ctx=canvas.getContext('2d')
  const ground=document.createElement('canvas'),g=ground.getContext('2d')
  ground.width=ground.height=512
  const pi=Math.PI
  let cache,previous,route,known,visible,index,indexedMap
  // The first two districts share one sample grid between neighbouring views: 16 samples
  // from one cell centre to the next. Keep each such patch until a gate or the map changes.
  const indices=new WeakMap(),patches=new Map(),ahead=[],blank=new Int16Array(256).fill(-1)
  let plan,lastBlock,shutters,needAhead,footX,footZ,aheadBudget=2
  function keepPatches(map){
    let state=map.blocks.length+(map.curtain?.tree.open?'+':'-')
    for(const {gate} of map.blocks)if(gate)state+=gate.open?1:0
    if(map===plan&&map.blocks.at(-1)===lastBlock&&state===shutters)return
    plan=map;lastBlock=map.blocks.at(-1);shutters=state
    patches.clear()
  }
  function patch(map,level,col,row){
    const key=level+'/'+col+'/'+row
    let ids=patches.get(key)
    if(ids)return ids
    const h=(level-1)*rise
    ids=blank
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
      const u=(col*16+i+.5)*span/16,v=(row*16+j+.5)*span/16,t=map.at(u,v,h)
      if(floorAt(map,t,u,v,h)!==level||!map.clear(u,v,.29,0,h))continue
      if(ids===blank)ids=blank.slice()
      ids[j*16+i]=t.tower?-2:t.id
    }
    patches.set(key,ids)
    return ids
  }
  // Read the next cells' new edges and the far end of a stair over the following frames,
  // so that crossing a doorway only has to repaint. Anything still missing is read then.
  function lookAhead(map,level,cx,cz){
    ahead.length=0
    const c=Math.round(cx/span),r=Math.round(cz/span)
    const requested=new Set()
    const want=(l,col,row)=>{const key=l+'/'+col+'/'+row;if(!patches.has(key)&&!requested.has(key)){ahead.push([l,col,row]);requested.add(key)}}
    for(let k=-4;k<4;k++){want(level,c+k,r-5);want(level,c+k,r+4);want(level,c-5,r+k);want(level,c+4,r+k)}
    const h=(level-1)*rise
    const tile=map.at(cx,cz,h)
    for(const s of tile?.steps||[]){
      const down=Math.abs(s.h-h)<.1,side=down?-1:1,to=1+Math.round((down?s.base:s.h)/rise)
      if(to===level)continue
      for(let j=-4;j<4;j++)for(let i=-4;i<4;i++)want(to,c+side*Math.round(s.dx)+i,r+side*Math.round(s.dz)+j)
    }
    const nearby=[]
    for(const flight of tile?.ruinFlights||[])nearby.push(tile===flight.low?flight.high:flight.low)
    if(tile?.ruinDrop)nearby.push(tile.ruinDrop.to)
    for(const l of map.curtain?.ruins?.lifts||[])if(l.open&&(tile===l.low||tile===l.high))nearby.push(tile===l.low?l.high:l.low)
    for(const t of nearby){
      const to=1+Math.round(t.h/rise),x=Math.round(t.x/span),z=Math.round(t.z/span)
      if(to!==level)for(let j=-4;j<4;j++)for(let i=-4;i<4;i++)want(to,x+i,z+j)
    }
    aheadBudget=nearby.length?Math.max(2,Math.min(4,Math.ceil(ahead.length/48))):2
    ahead.reverse()
  }
  // In the lower towers, cellar and chapel each cell spans eight samples; one step
  // leaves fifteen sixteenths of the collision footprint unchanged. Keep only the
  // previous viewport's room IDs; discovery, tint and markers are still drawn live.
  let towerWindow
  function towerSamples(map,level,cx,cz,gates,density){
    const revision=map.collisionRevision(),devices=map.survey.devices.reduce((n,g)=>n|(g.open?g.bit:0),0)
    const prev=towerWindow,col=Math.round(cx/span),row=Math.round(cz/span),h=(level-1)*rise
    const reuse=prev&&prev.map===map&&prev.level===level&&prev.revision===revision&&prev.gates===gates&&prev.devices===devices
    const dx=reuse?col-prev.col:16,dz=reuse?row-prev.row:16,near=[]
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
      const u=i+dx,v=j+dz
      let patch=u>=0&&u<16&&v>=0&&v<16?prev.near[v*16+u]:null
      if(!patch){
        patch=blank
        for(let y=0;y<8;y++)for(let x=0;x<8;x++){
          const px=cx+(i*8+x-63.5)/density,pz=cz+(j*8+y-63.5)/density,tile=map.at(px,pz,h)
          if(floorAt(map,tile,px,pz,h)!==level||!map.clear(px,pz,.29,0,h))continue
          if(patch===blank)patch=new Int16Array(64).fill(-1)
          patch[y*8+x]=tile.tower?-2:tile.id
        }
      }
      near.push(patch)
    }
    towerWindow={map,level,revision,gates,devices,col,row,near}
    return near
  }
  // A restored 2D canvas has a blank bitmap and default drawing state.
  // The player may be stationary when either backing store returns.
  ground.addEventListener('contextrestored',()=>{cache=previous=null})
  canvas.addEventListener('contextrestored',()=>{previous=null})
  return (map,focus,room,level,player,heading,yaw,tree,gates)=>{
    const {x,z}=focus,cx=Math.round(x/span)*span,cz=Math.round(z/span)*span
    const gw=ground.width,gh=ground.height,width=canvas.width,height=canvas.height
    const base=[map.area.id,room,level,cx,cz,gates,trip.minimapRevision??trip.revision,gw,gh].join('/')
    const onFoot=focus===player,frame=[base,x,z,onFoot,player?.x,player?.y,player?.z,heading,yaw,width,height].join('/')
    // A quality change can rebuild collision under a stationary player.
    if(towerWindow?.map===map&&towerWindow.revision!==map.collisionRevision())cache=previous=null
    if(map===indexedMap&&frame===previous&&tree===route)return
    if(map!==indexedMap){
      if(!indices.has(map))indices.set(map,roomIndex(map))
      index=indices.get(map);indexedMap=map;cache=null;towerWindow=null
    }
    previous=frame;route=tree
    const actor=!onFoot&&player?map.at(player.x,player.z,player.y):null
    const anchor=onFoot?room:actor?.tower?-2:actor?.id??-1
    const actorFloor=onFoot?level:actor&&floorAt(map,actor,player.x,player.z,player.y)
    const key=base+'/'+anchor+'/'+actorFloor
    // The HUD also redraws for yaw, route, camera and context changes. None
    // of those is a step. Compare scalars: the game mutates its player vector.
    if(onFoot&&footX!==undefined&&(x!==footX||z!==footZ)&&cache===key&&map===plan){
      if(needAhead){lookAhead(map,level,cx,cz);needAhead=false}
      for(let n=0;n<aheadBudget&&ahead.length;n++)patch(map,...ahead.pop())
    }
    footX=onFoot?x:undefined;footZ=onFoot?z:undefined
    // Cover the wider cellar halls with the same number of ground samples.
    const density=(map.survey?8:16)/span,scale=density*240/128
    const h=(level-1)*rise,rotation=northUp(map)?0:pi/2
    // Sample the same footprint as walk(), only when crossing a cell or opening a gate.
    if(cache!==key){
      cache=key
      // Only an actual visit persists. The default cell in an unentered room's
      // event record, turning around, and roaming with a free camera do not count.
      const visited=trip.state.visited||{},prefix=map.area.id+':',fringe=new Set()
      // A passage can be open stonework yet still require a progression receipt.
      // Query the same directed cell pair as walking, without entering it.
      for(const {from,to,gate} of index.passages.get(anchor)||[])
        if((!gate||gate.open)&&!map.routeBlocked?.(from,to))fringe.add(to.id)
      const dock=index.docks.get(level)||[],inLift=anchor===-2&&actorFloor===level
      if(inLift)for(const id of dock)fringe.add(id)
      const entered=id=>id>=0&&(id===anchor||visited[prefix+id]===true)
      known=id=>id===-2?inLift:entered(id)
      visible=id=>known(id)||fringe.has(id)||id===-2&&dock.some(entered)
      const colours=new Map()
      const colourOf=id=>{
        if(!colours.has(id))colours.set(id,visible(id)?id===anchor?'#728fa2':'#425b71':null)
        return colours.get(id)
      }
      button.classList.toggle('turned',!!rotation)
      button.lastElementChild.textContent=floorLabel(level,known(room)&&map.curtain&&map.zones.get(room))
      g.setTransform(1,0,0,1,0,0)
      g.clearRect(0,0,gw,gh)
      g.setTransform(gw/128,0,0,gh/128,0,0)
      // Adjacent samples often have the same opaque colour. Draw each horizontal
      // run once, keeping the exact collision, floor and room test for every pixel.
      const shared=!map.survey,col=Math.round(cx/span)-4,row=Math.round(cz/span)-4,near=[]
      if(shared){
        keepPatches(map)
        for(let k=0;k<64;k++)near.push(patch(map,level,col+k%8,row+(k>>3)))
      }
      const tower=(map.keep||map.foundry||map.vintage||map.chapel)&&towerSamples(map,level,cx,cz,gates,density)
      for(let j=0;j<128;j++){
        const v=cz+(j-63.5)/density
        let start=0,colour=null
        for(let i=0;i<=128;i++){
          let next=null
          if(shared&&i<128){
            const id=near[(j>>4)*8+(i>>4)][(j&15)*16+(i&15)]
            if(id!==-1)next=colourOf(id)
          }else if(tower&&i<128){
            const id=tower[(j>>3)*16+(i>>3)][(j&7)*8+(i&7)]
            if(id!==-1)next=colourOf(id)
          }else if(i<128){
            const u=cx+(i-63.5)/density,t=map.at(u,v,h)
            if(floorAt(map,t,u,v,h)===level&&map.clear(u,v,.29,0,h))
              next=colourOf(t.tower?-2:t.id)
          }
          if(next===colour)continue
          if(colour){g.fillStyle=colour;g.fillRect(start,j,i-start,1)}
          start=i;colour=next
        }
      }
      needAhead=shared
      for(const s of map.steps){
        // Show the portions leading to the floors immediately above and below.
        const floors=Math.round((s.h-s.base)/rise),below=Math.round((s.h-h)/rise)
        // A surveyed stair is a single room spanning storeys. On ordinary maps
        // opposite landings are separate rooms; only this floor owns its arrow.
        if(below<0||below>floors||!index.stairs.get(s)?.some(t=>(map.survey||t.zone.level===level)&&known(t.id)))continue
        const run=s.length/floors,x=s.x-cx-s.dx*run*below,z=s.z-cz-s.dz*run*below
        if(Math.hypot(x,z)*density>80)continue
        const angle=Math.atan2(s.dz,s.dx),w=s.width*density,l=run*density
        for(const up of [true,false]){
          if(up?below===0:below===floors)continue
          g.save()
          g.translate(64+x*density,64+z*density)
          g.rotate(up?angle:angle+pi)
          g.fillStyle='#112538';g.fillRect(0,-w/2,l,w)
          g.fillStyle=up?'#99f6e5':'#edb788'
          const n=map.survey?4:6
          for(let k=1;k<n;k++)g.fillRect(k*l/n-.5,-w/2,1,w)
          g.translate(l+(map.survey?6:3.2),0)
          g.rotate(-rotation-angle)
          g.strokeStyle=g.fillStyle
          g.fillStyle='#071326';g.beginPath();g.arc(0,0,5,0,2*pi);g.fill()
          g.lineWidth=.5;g.stroke()
          g.lineWidth=1.3;g.lineJoin='round'
          g.beginPath();g.moveTo(-2.6,0);g.lineTo(0,-2.8);g.lineTo(2.6,0)
          g.moveTo(0,-2.8);g.lineTo(0,3);g.stroke()
          g.restore()
        }
      }
      if(map.curtain||map.chapel||map.vintage){
        const mirrors=map.vintage?[...map.vintage.mirrors,map.vintage.home]:(map.curtain||map.chapel).mirrors
        for(const {origin,landing,lock,high} of mirrors)for(const t of map.chapel?[origin,landing,lock,high]:[origin,landing]){
          if(t.zone.level!==level||!known(t.id))continue
          const a=64+(t.x-cx)*density,b=64+(t.z-cz)*density
          g.strokeStyle=t.mirror?.gate?.open===false?'#ea9872':'#87f5ff';g.lineWidth=1.4
          g.beginPath();g.moveTo(a,b-4);g.lineTo(a+3,b);g.lineTo(a,b+4);g.lineTo(a-3,b);g.closePath();g.stroke()
        }
        for(const z of map.zones.values()){
          if(!known(z.id)||z.level!==level||!z.caches&&z.type!=='入口'&&z.type!=='休息')continue
          const t=z.caches?z.caches.find(trip.unopened):z.shrine||z.cells[0]
          if(!t)continue
          const a=64+(t.x-cx)*density,b=64+(t.z-cz)*density
          if(a<0||a>128||b<0||b>128)continue
          if(z.type==='入口'||z.type==='休息'){
            g.fillStyle='#d6fffc'
            g.beginPath();g.moveTo(a-4,b-5);g.lineTo(a-1,b);g.lineTo(a-4,b+5);g.lineTo(a-7,b);g.fill()
          }else if(z.type==='宝箱'){
            g.fillStyle='#ffe29a';g.fillRect(a-3,b-2,6,4)
            g.fillStyle='#6f3d23';g.fillRect(a-2,b,4,1)
          }
        }
      }
      const stop=map.lift.stops[level-1]
      if(stop&&known(-2)){
        g.save()
        g.translate(64+(stop.x-cx)*density,64+(stop.z-cz)*density)
        g.rotate(-rotation)
        g.fillStyle='#071326';g.fillRect(-4,-5,8,10)
        g.strokeStyle='#ffe2a2';g.lineWidth=1
        g.beginPath();g.moveTo(0,-3.5);g.lineTo(0,3.5)
        for(const d of [-1,1]){g.moveTo(-2.3,d);g.lineTo(0,3.5*d);g.lineTo(2.3,d)}
        g.stroke();g.restore()
      }
      function barrier({x,z},w,d,angle=0){
        // Keep the gate marker visible under the player arrow at either scale.
        const rx=Math.max(1.5,w*16/span),rz=Math.max(1.5,d*16/span)
        g.save()
        g.translate(64+(x-cx)*density,64+(z-cz)*density)
        g.rotate(-angle)
        g.beginPath();g.rect(-rx,-rz,rx*2,rz*2)
        g.lineWidth=1.6;g.strokeStyle='#350e1b';g.stroke()
        g.fillStyle='#ff3648';g.fill()
        g.restore()
      }
      for(const b of map.blocks)if(b.gate&&!b.gate.open&&index.owners(b).some(known)&&(b.layer??map.at(b.x,b.z,h)?.h)===h)barrier(b,b.rx,b.rz)
      if(map.survey){
        const {devices,tide}=map.survey
        for(const {open,edge} of devices)if(!open&&edge?.h===h&&(known(edge.cell.id)||known(edge.other.id))){
          const width=edge.width??edge.stair?.width??5
          if(!edge.bridge||known(edge.cell.id))barrier(edge,width/2,0,edge.angle)
          if(edge.bridge&&known(edge.other.id))barrier({x:edge.x+edge.dx*edge.length,z:edge.z+edge.dz*edge.length},width/2,0,edge.angle)
        }
        if(tide&&!tide.open&&tide.trigger.h===h&&known(tide.trigger.id))barrier(map.walls.find(w=>w.port&&w.cell===tide.trigger),2.6,0)
      }
    }
    ctx.setTransform(width/180,0,0,height/180,width/2,height/2)
    ctx.clearRect(-90,-90,180,180)
    ctx.rotate(rotation)
    ctx.lineJoin='round'
    ctx.drawImage(ground,(cx-x)*scale-120,(cz-z)*scale-120,240,240)
    ctx.save();ctx.rotate(yaw)
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,60,-pi/2-.47,-pi/2+.47);ctx.closePath()
    ctx.fillStyle='#61dbff55';ctx.fill()
    ctx.strokeStyle='#9ceaff';ctx.lineWidth=1.6;ctx.stroke()
    ctx.restore()
    if(tree&&visible(room)){
      let t=map.at(x,z,focus.y)
      ctx.beginPath();ctx.moveTo(0,0)
      const detour=storyCourtPoints(tree.get(t),focus)
      if(detour){for(const p of detour){ctx.lineTo((p.x-x)*scale,(p.z-z)*scale)
        if(Math.hypot(p.x-x,p.z-z)*scale>90)break}}
      else while(tree.get(t)?.to&&tree.get(t).to!==t.mirror?.end){
        t=tree.get(t).to
        if(!visible(t.tower?-2:t.id))break
        ctx.lineTo((t.x-x)*scale,(t.z-z)*scale)
        if((t.level??t.zone.level)!==level||Math.hypot(t.x-x,t.z-z)*scale>90)break
      }
      ctx.lineWidth=5;ctx.strokeStyle='#112032';ctx.stroke()
      ctx.lineWidth=3;ctx.strokeStyle='#ffe094';ctx.stroke()
    }
    // An empty post stays discoverable even while the player covers its centre.
    for(const t of map.bossSites||[]){
      if(t.zone.level!==level||!known(t.id))continue
      const dx=(t.x-x)*scale,dz=(t.z-z)*scale
      if(Math.hypot(dx,dz)>97)continue
      const repeat=trip.clearedBoss(t,map.area.id)
      ctx.save();ctx.translate(dx,dz);ctx.rotate(-rotation)
      ctx.strokeStyle='#1f1021';ctx.lineWidth=5
      ctx.beginPath();ctx.arc(0,0,12,0,2*pi);ctx.stroke()
      ctx.strokeStyle=repeat?'#90f7ea':'#ff747b';ctx.lineWidth=2.6;ctx.stroke()
      ctx.beginPath();ctx.moveTo(-6,-10);ctx.lineTo(-7,-18);ctx.lineTo(-3,-15)
      ctx.lineTo(0,-20);ctx.lineTo(3,-15);ctx.lineTo(7,-18);ctx.lineTo(6,-10);ctx.closePath()
      ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=2;ctx.strokeStyle='#1f1021';ctx.stroke();ctx.fill()
      ctx.restore()
    }
    if(focus!==player){
      ctx.fillStyle='#9ceaff';ctx.beginPath();ctx.arc(0,0,4,0,2*pi);ctx.fill()
      if(!player)return
      if(actorFloor!==level)return
      ctx.translate((player.x-x)*scale,(player.z-z)*scale)
    }
    ctx.rotate(pi-heading)
    ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(8,8);ctx.lineTo(0,5);ctx.lineTo(-8,8);ctx.closePath()
    ctx.lineWidth=4;ctx.strokeStyle='#091423';ctx.stroke()
    ctx.fillStyle='#ffda74';ctx.fill()
  }
}

// Draw irregular rooms as joined cells so the empty parts of their bounds remain clickable.
function shape(b,z,authored){
  if(z.cells.length===z.w*z.d)return
  b.classList.add('irregular')
  const label=document.createElement('span')
  label.textContent=b.textContent
  b.textContent=''
  const dist=c=>(c.u-z.u-(z.w-1)/2)**2+(c.v-z.v-(z.d-1)/2)**2
  const center=z.cells.reduce((a,c)=>dist(c)<dist(a)?c:a)
  if(authored){
    b.innerHTML=`<svg aria-hidden="true" viewBox="${z.u} ${z.v} ${z.w} ${z.d}" preserveAspectRatio="none"><path fill-rule="evenodd" vector-effect="non-scaling-stroke" d="${roomPath(z)}"/></svg>`
    label.style.left=(center.u-z.u+.5)*100/z.w+'%'
    label.style.top=(center.v-z.v+.5)*100/z.d+'%'
    b.append(label)
    return
  }
  for(const c of z.cells){
    const cell=document.createElement('span')
    const x=c.u-z.u,y=c.v-z.v
    cell.style.cssText='left:'+x*100/z.w+'%;top:'+y*100/z.d+'%;width:calc('+100/z.w+'% + 1px);height:calc('+100/z.d+'% + 1px)'
    if(center===c)cell.append(label)
    b.append(cell)
  }
}
// Only split a district when two walkable floors overlap in plan.
const sheets=[...sections,['乐池上空','Fly gallery',180],['压榨房','Press',228],
  ['停灵室','Ossuary',255],['剑冢','Sword pit',301],['监刑台','Beam',284],
  ['钟腹','Clapper',316],['月相仪','Lunar walk',332]]
function sheet(z){
  const d=z.district
  if(d===2&&z.level>=3)return 7
  if(d===4&&z.level<=-4)return z.level<=-7?9:8
  if(d===5&&z.level!==1)return z.level<1?10:11
  if(d===6&&z.level!==1)return z.level<1?12:13
  return d
}
export function atlas({trip,map,currentRoom,currentFloor,txt,jump,goLift,preview,pin,initialRegion},reveal){
  const nav=$('regions'),container=$('rooms'),picker=$('roomPicker'),places=$('landmarks'),floors=$('floors'),routes=$('routes')
  const visited=trip.state.visited,active=map.area.id
  const title=a=>txt(a.en,a.name)
  const tab=[]
  nav.replaceChildren()
  for(const a of districtOrder){
    const b=button(nav,title(a),()=>render(a.id))
    b.title=title(a)
    b.dataset.region=a.id
    b.style.setProperty('--tone','#'+a.color.toString(16).padStart(6,'0'))
    const n=document.createElement('small')
    n.textContent=a.number
    b.prepend(n)
    if(active===a.id)b.setAttribute('aria-current','location')
    tab[a.id]=b
  }
  function render(id){
    const survey=$('survey')
    survey.hidden=true
    survey.replaceChildren()
    const area=trip.area(id),all=Array.from(area.zones.values()),local=id===active
    const winch=area.curtain?.winch
    const discovered=g=>g.open||trip.state.roomExploration.rooms['0:'+g.trigger.id]?.visited[g.trigger.cell]
    const winchKnown=winch&&discovered(winch)
    const road=mainRoad(area)
    // North is up on the avenue. Only rotate display bounds, never travel coordinates.
    const authored=northUp(area),levels=area.curtain?1:area.lift.stops.length
    const plan=!authored||area.survey?all:all.map(z=>({...z,u:z.v,v:-z.u-z.w,w:z.d,d:z.w,
      cells:z.cells.map(c=>({u:c.v,v:-c.u-1,log:c.log}))}))
    const here=local?currentRoom:-1,seen=n=>visited[id+':'+n]
    const count=all.filter(r=>seen(r.id)).length
    $('visited').textContent=txt('Explored ','已探索 ')+count+' / '+all.length+'　·　'+txt('Castle ','全城 ')+Object.keys(visited).length
    $('chartTitle').textContent=title(area.area)
    tab.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===id)))
    for(const el of [container,picker,places,floors,routes])el.replaceChildren()
    container.classList.toggle('cellar',!!area.survey)
    // Keeps the tabs in one row on every floor, with or without a gold-road room.
    container.classList.toggle('procession',!!road)
    const district=room=>sectionOf(area.zones.get(room)||area.zones.get(0))
    function detail(room){
      survey.hidden=true
      if(area.curtain)return filter(district(room),room)
      if(area.avenuePlan)return filter(sheet(area.zones.get(room)),room)
      let level=area.zones.get(room).level
      if(authored&&!area.survey){
        if(level<1)level=-1
        else if(level>levels)level=99
      }
      filter(level,room)
    }
    function select(zone,cell,aim){
      if(preview()&&overview)detail(zone.id)
      else jump(area,zone,cell,aim)
    }
    if(area.survey){
      container.innerHTML=cellarDiagram(area,here)
      container.firstElementChild.onclick=event=>{
        const pin=event.target.closest('[data-focus]')
        if(pin)select(area.zones.get(+pin.dataset.focus))
      }
    }
    const prompt=txt('Go to a room…','选择房间前往…')
    picker.setAttribute('aria-label',prompt)
    picker.add(new Option(prompt,''))
    picker.onchange=()=>{if(picker.value)jump(area,area.zones.get(+picker.value))}
    const locate=(type,en,zh,room,cell,aim)=>{
      const z=room??all.find(z=>z.type===type)
      if(z)button(places,txt(en,zh),()=>select(z,cell,aim)).title=title(z)
    }
    if(authored){
      // Returning to detail hides this survey, but doesn't discard its SVG.
      // This cache lasts one district render. Recheck live gates, journey
      // revision and the localized mode before reusing the hidden controls.
      const devices=(area.curtain||area.avenuePlan||area.survey)?.devices||[]
      // Both surveys also draw markers outside the ordinary device list.
      const drawnGates=area.chapel?[...devices,...area.chapel.mirrors.flatMap(g=>[g,g.ladder])]:
        area.vintage?[...devices,...area.vintage.ladders,area.vintage.home]:devices
      let back,previous
      const open=button(places,txt('Area map','全区图'),()=>{
        const tip=preview()?txt(' Tap a room or landmark to show its floor.',' 点房间或地标定位楼层'):txt(' Tap a district to locate it.',' 点片区查看房间')
        const state=trip.revision+'/'+drawnGates.map(g=>g.open?'1':'0').join('')+'/'+tip
        if(previous!==state){
          survey.innerHTML=avenueSurvey(area,here,txt,road)
          back=button(survey,txt('Back to detail','返回局部'),()=>{survey.hidden=true;filter(area.curtain?district(here):null);open.focus()})
          survey.prepend(back,tip)
          previous=state
        }
        survey.hidden=false
        $('chart').scrollTop=0
        back.focus({preventScroll:true})
      })
      open.setAttribute('aria-controls','survey')
      survey.onclick=event=>{
        const pin=event.target.closest('[data-focus]')
        if(pin)detail(+pin.dataset.focus)
      }
      survey.onkeydown=event=>{
        if(event.target.hasAttribute('data-focus')&&['Enter',' '].includes(event.key)){
          event.preventDefault()
          detail(+event.target.dataset.focus)
        }
      }
    }
    if(local&&!preview()){
      if(area.curtain||area.avenuePlan||area.vintage)button(places,txt('Guide to main route','主线指路'),()=>pin('road'))
      if(area.curtain||area.chapel||area.vintage)button(places,txt('Nearest statue','最近圣像'),()=>pin('rest'))
    }
    if(!id){
      const post=fujinoPost(area,trip.state)
      for(const room of [0,84,18,637,642,5,38,750,85,840,491,495,37,92,26,33,43,56,490,39,509,501]){
        const z=area.zones.get(room)
        const device=area.curtain.devices.find(g=>!g.ruinBlocked&&(g.foot||g.doorway||g.trigger).id===room)
        const mirror=area.curtain.mirrors.find(g=>g.source===room)
        const mark=device?.open?' ✓':mirror?' ◈':''
        if(device===area.curtain.breach){
          const met=knowsJuzo(trip.state)&&!trip.state.worldState?.flags?.field_post_juzo_departed
          locate('',z.en+mark+(met?' · Juzo':''),z.name+mark+(met?' · 重藏':''),z,device.trigger,0)
        }else if(device===winch&&winchKnown)
          locate('',z.en+mark+' · Mechanism',z.name+mark+' · 机关',z,device.trigger,Math.PI)
        else if(room===38&&!area.curtain.breach.open)continue
        else if(room===post?.id)locate('',z.en+mark+' · Fujino',z.name+mark+' · 藤乃',z,post,0)
        else locate('',z.en+mark,z.name+mark,z,mirror?.origin||z.bossTile||z.cells.find(t=>t.drop),mirror&&mirror.side*Math.PI/2)
      }
      if(trip.state.relics.includes(foxHall.gateRelic))locate('','Peony Court',foxHall.name,area.zones.get(foxHall.id))
    }else{
      if(area.survey){
        for(const id of area.survey.plan?.pins||(area.keep?[0,3,1,6,10,37,2]:area.chapel?[0,2,7,98,71,51,87,44,104,24,66]:[0,106,114,115,3,7,126,27,30,59,66,87])){
          const z=area.zones.get(id)
          button(places,z.name,()=>select(z))
        }
        if(area.vintage)for(const g of area.vintage.ladders)
          button(places,g.name+(g.open?' ✓':''),()=>select(g.foot.zone))
        if(area.vintage?.home.open)for(const t of [area.vintage.home.origin,area.vintage.home.landing])
          button(places,'回水镜 · '+t.zone.name,()=>select(t.zone,t,Math.PI))
        if(area.cellarRear)for(const t of [area.cellarRear.trigger,area.cellarRear.highCell])
          button(places,'北窖 · '+t.zone.name,()=>select(t.zone,t,Math.PI))
        for(const g of area.survey.devices)
          button(places,g.name+(g.open?' ✓':''),()=>select(g.trigger.zone,g.trigger,0))
        if(area.chapel)for(const {origin,side,name,ladder} of area.chapel.mirrors){
          button(places,name+'镜门',()=>select(origin.zone,origin,side*Math.PI/2))
          button(places,ladder.name+(ladder.open?' ✓':''),()=>select(ladder.foot.zone,ladder.foot,Math.PI))
        }
      }
      locate('入口','Entrance','入口')
      locate('宝箱','Vault','宝箱')
      locate('休息','Rest','休息')
      locate('主Boss','Lord','领主之间')
      if(area.vintage)locate('隐藏Boss','Lost cup','失名酒窟')
      else locate('隐藏Boss','Trials','秘仪')
    }
    if(area.avenuePlan){
      for(const i of [58,78,45,46,47,86,87,92,93]){
        const z=area.zones.get(i)
        button(places,title(z),()=>select(z))
      }
      for(const g of area.avenuePlan.seals)
        button(places,title(g)+(g.open?' ✓':''),()=>select(g.trigger.zone,g.trigger,Math.atan2(g.back.x-g.trigger.x,g.trigger.z-g.back.z)))
    }
    if(area.avenuePost){
      const {returnCell,trigger}=area.avenuePost
      button(places,txt('High return','七层归镜'),()=>select(returnCell.zone,returnCell,Math.PI))
      button(places,txt('South bolt','南扉门闩'),()=>select(trigger.zone,trigger,Math.PI))
    }
    if(area.chapelPost){
      const {returnCell,trigger,open}=area.chapelPost
      button(places,txt('Gallery return','花窗高廊归镜'),()=>select(returnCell.zone,returnCell,Math.PI))
      button(places,txt('Chapel bolt','礼拜堂门闩')+(open?' ✓':''),()=>select(trigger.zone,trigger,Math.PI))
    }
    const routeHead=document.createElement('small')
    routeHead.textContent=txt('Gates','跨区门')
    routes.append(routeHead)
    for(const p of area.ports){
      const z=area.zones.get(p.room)
      button(routes,floorLabel(z.level,area.curtain&&z)+'　› '+title(p.name?p:regions[p.to]),()=>jump(area,z,p.cell)).title=txt('Go to gate','前往门厅')
    }
    const legend=preview()?'':area.keep?'金色高廊　银色王廷　青色深层　红线未通':area.chapel?'金色高廊　银色中殿　青色水渠　红线未通':area.survey?'金色浅层　银色中层　青色深层　虚线未通　·　点房间指路':!id?txt('North ↑  Gold road · White statues · Gold chests','北 ↑　金线 主路　白星 圣像　金匣 宝箱')+(trip.travelReason(1,trip.area(1).ports[0].cell)?txt('  · Pin unseen rooms to navigate','　·　点未到访房间指路'):''):id===1?txt('North ↑   Latch ◎   Stair ◆   Door ✦','北 ↑　青环 门闩　◆ 楼梯　✦ 门'):''
    let caption=''
    const note=()=>{$('mapNote').textContent=caption||legend||txt('Tap a room to travel. Gold marks explored rooms, blue marks stairs.','点房间前往　金色已到访　◆ 楼梯　✦ 跨区门')}
    // The next room's focus handler supplies its own label in the same focus move.
    const leaveRoom=event=>{
      const next=event.relatedTarget
      if(next?.parentNode!==container||!next.hasAttribute('data-room'))note()
    }
    const mark=(z,b,x,y,style)=>{
      if(authored&&!area.survey)[x,y]=[y,-x]
      const dot=document.createElement('i')
      dot.className=style
      dot.style.left=(100*(x-z.u)/z.w)+'%';dot.style.top=(100*(y-z.v)/z.d)+'%'
      b.append(dot)
    }
    // Group links in map order; a link within the same room draws only one marker.
    let roomArches
    if(!area.survey){
      roomArches=new Map()
      for(const z of all)roomArches.set(z.id,[])
      for(const a of area.arches){
        roomArches.get(a.cell.id)?.push(a)
        if(a.other.id!==a.cell.id)roomArches.get(a.other.id)?.push(a)
      }
    }
    const number=(z,i)=>String(authored?z.id:i+1).padStart(2,'0')
    const labelOf=(z,i)=>floorLabel(z.level,area.curtain&&z)+' · '+number(z,i)+' · '+title(z)
    const draw=(z,i)=>{
      const label=labelOf(z,i),current=here===z.id
      const b=button(container,current?'✦':number(z,i),()=>select(z))
      b.setAttribute('aria-label',label)
      b.title=label
      if(current)b.setAttribute('aria-current','location')
      b.dataset.floor=z.level
      b.dataset.room=z.id
      if(authored&&z.level<1)b.dataset.band='below'
      if(authored&&z.level>levels)b.dataset.band='above'
      if(area.avenuePlan||!area.curtain&&z.level>area.area.baseFloors){
        const role=document.createElement('small')
        const ordinary=z.type==='战斗'||z.type==='精英'
        role.textContent=ordinary?txt('Passage','通道'):txt(z.en.split(' ')[0],z.type)
        b.append(role)
        b.dataset.role=ordinary?'通道':z.type
      }
      b.className=(seen(z.id)?'found ':'')+(current?'here':'')
      if(z.type==='主Boss')b.classList.add('throne')
      const drawn=plan[i]
      b.onpointerenter=b.onfocus=()=>$('mapNote').textContent=label
      b.onpointerleave=note
      b.onblur=leaveRoom
      if(area.survey){
        const {x,z:top,w,d}=surveyFrame(area)
        if(area.survey.frame){
          if(z.kind==='core'){
            b.querySelector('small')?.remove()
            b.style.width='24px'
            b.style.height='14px'
          }
          const path=container.querySelector('path[data-focus="'+z.id+'"]')
          path.onpointerenter=b.onpointerenter
          path.onpointerleave=note
        }
        b.style.left=(z.x-x)*100/w+'%'
        b.style.top=(z.z-top)*100/d+'%'
        const icon=style=>mark({u:0,v:0,w:1,d:1},b,.9,.9,style)
        const device=area.survey.devices.find(g=>g.id===z.id)||
          area.chapel?.ladders.find(g=>g.foot.zone===z||g.trigger.zone===z)
        if(device)icon('horn'+(device.open?' raised':''))
        if(z.caches?.some(trip.unopened))icon('cache')
        if(z.shrine)icon('votive')
        if(z.cells.some(t=>t.mirror||t.rear||t.returnMirror||t.bolt||t===area.chapelPost?.trigger))
          mark({u:0,v:0,w:1,d:1},b,.1,.13,'glass')
        if(area.ports.some(p=>p.room===z.id))mark({u:0,v:0,w:1,d:1},b,.9,.1,'gate')
        return b
      }
      shape(b,drawn,authored)
      for(const a of roomArches.get(z.id))
        mark(drawn,b,1.5-a.z/span,46.5+a.x/span,a.stair?'stairs':'')
      for(const p of area.ports)if(p.room===z.id)mark(drawn,b,p.cell.u+.81,p.cell.v+.2,'gate')
      if(area.avenuePlan){
        const {seals,ladders}=area.avenuePlan
        for(const g of [...seals,...ladders])if(g.trigger.zone===z)
          mark(drawn,b,g.trigger.u+.81,g.trigger.v+.19,'horn'+(g.open?' raised':''))
        for(const t of z.cells)if(t.mirror||t.returnMirror)mark(drawn,b,t.u+.82,t.v+.78,'gate')
      }
      if(!id){
        for(const g of area.curtain.devices)if(!g.ruinBlocked&&g.trigger.zone===z&&
          (g!==area.curtain.ruins?.cart||g.open)&&
          (g!==area.curtain.ruins?.forge||g.release.open||g.open)&&(g!==winch&&g!==area.curtain.royal||discovered(g)))
          mark(drawn,b,g.trigger.u+.5,g.trigger.v+.5,'horn'+(g.open?' raised':''))
        if(z.type==='休息'||z.type==='入口')mark(drawn,b,z.cells[0].u+.45,z.cells[0].v+.25,'votive')
        for(const t of z.caches||[])if(trip.unopened(t))mark(drawn,b,t.u+.78,t.v+.23,'cache')
        for(const t of z.cells)if(t.mirror||t.rear)mark(drawn,b,t.u+.5,t.v+.72,'glass')
      }
      if(road?.has(z.id))b.classList.add('procession')
      if(z.champion&&!trip.clearedBoss(z.bossTile,id))mark(drawn,b,z.bossTile.u+.24,z.bossTile.v+.5,'sentry')
      return b
    }
    // Wall and avenue sheets show one floor at a time: draw a room when its
    // floor is first shown. The journey cannot change while the map is open.
    const drawnRooms=[]
    for(const [i,z] of all.entries()){
      picker.add(new Option(labelOf(z,i),String(z.id)))
      if(area.survey)draw(z,i)
    }
    let overview=true,deck=local?currentFloor:1
    const tower=document.createElement('button')
    function filter(level,room){
      container.querySelector('.located')?.classList.remove('located')
      if(area.avenuePlan&&level==null)level=sheet(area.zones.get(here)||area.zones.get(0))
      deck=level??(local?currentFloor:1)
      const matches=z=>area.avenuePlan?sheet(z)===level:area.curtain?sectionOf(z)===level:level==null||(area.survey?z.level===level:level===-1?z.level<1:level===99?z.level>levels:z.level===level)
      for(const b of floors.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',String(b.dataset.level===String(level)))
      const rooms=plan.filter(matches)
      overview=!area.curtain&&level==null
      container.classList.toggle('filtered',!overview)
      if(area.survey){
        container.classList.remove('avenue')
        container.style.aspectRatio=surveyFrame(area).w+'/'+surveyFrame(area).d
        // On compact floors (the two mirror towers in particular) door,
        // shrine and mirror centres can be just one bay apart. Keep the
        // 32px buttons distinct without enlarging the whole-district map.
        let width=area.chapel&&level!=null?([8,24].includes(level)?4600:2400):1910
        if(area.vintage&&!overview){
          for(const z of rooms)for(const p of rooms)if(p.id<z.id)
            width=Math.max(width,36*surveyFrame(area).w/Math.max(Math.abs(p.x-z.x),Math.abs(p.z-z.z)))
        }
        container.style.minWidth=container.style.maxWidth=Math.ceil(width)+'px'
        for(const b of container.querySelectorAll('button')){
          const remote=!matches(area.zones.get(+b.dataset.room))
          b.classList.toggle('remote',remote)
          b.hidden=remote
        }
        if(area.survey.frame)for(const path of container.querySelectorAll('[data-deck]'))
          path.style.display=level==null||path.dataset.deck.split(' ').includes(String(level))?'':'none'
        for(const path of container.querySelectorAll('path[data-focus]')){
          const remote=!matches(area.zones.get(+path.dataset.focus))
          path.style.opacity=remote?.09:1
          path.style.pointerEvents=remote?'none':'fill'
        }
      }else{
        const u=Math.min(...rooms.map(z=>z.u)),v=Math.min(...rooms.map(z=>z.v))
        const w=Math.max(...rooms.map(z=>z.u+z.w))-u,d=Math.max(...rooms.map(z=>z.v+z.d))-v
        container.style.gridTemplateColumns='repeat('+w+',1fr)'
        container.style.gridTemplateRows='repeat('+d+',1fr)'
        const avenue=authored&&(overview||area.curtain)
        container.classList.toggle('avenue',avenue)
        container.style.aspectRatio=w*(avenue?1.05:1)+'/'+d
        container.style.minWidth=w*(area.avenuePlan?46:level?39:avenue?29:30)+'px'
        container.style.maxWidth=w*(area.avenuePlan?68:level?Math.max(48,Math.min(108,innerHeight*.38/d)):avenue?39:44)+'px'
        container.replaceChildren(...plan.flatMap((z,i)=>matches(z)?[drawnRooms[i]??=draw(all[i],i)]:[]))
        for(const [i,z] of rooms.entries()){
          const b=container.children[i]
          b.style.gridColumn=(z.u-u+1)+' / span '+z.w
          b.style.gridRow=(z.v-v+1)+' / span '+z.d
        }
      }
      const vault=!area.avenuePlan&&level!=null&&rooms.find(z=>z.name.includes('藏兵室「'))
      caption=vault?txt('Vault · ',floorLabel(level)+'　')+vault.name+(trip.state.cleared[id+':'+vault.id]?txt(' · Opened',' · 已开启'):''):''
      if(preview())caption=overview
        ?txt('Tap a room or landmark to show its floor, then tap a room to teleport.','点房间或地标定位楼层，再点房间传送')
        :txt('Tap a room to teleport.','点房间传送')
      tower.hidden=!!area.curtain||deck<1||deck>levels
      const onDeck=here===-2&&deck===currentFloor
      tower.textContent=(onDeck?'✦ ':'↕ ')+txt('Lift',area.area.tower+'升降梯')+' · '+deck+'F'
      if(onDeck)tower.setAttribute('aria-current','location')
      else tower.removeAttribute('aria-current')
      // Reveal the finished map before measuring it, not the old map at open.
      if(reveal){reveal();reveal=null}
      if(area.survey||area.avenuePlan||area.curtain){
        const active=floors.querySelector('[aria-pressed=true]')
        if(active)floors.scrollLeft=active.offsetLeft-floors.offsetLeft-floors.clientWidth/2
      }
      const view=container.parentElement
      const current=container.querySelector(room==null?'.here:not(.remote)':'[data-room="'+room+'"]')
      const focus=current||container.querySelector('[data-floor="'+deck+'"]:not(.remote)')||container.querySelector('button:not(.remote)')
      if(focus){
        const rect=focus.getBoundingClientRect(),frame=view.getBoundingClientRect()
        view.scrollTop+=rect.top-frame.top+(rect.height-frame.height)*.5
        view.scrollLeft+=rect.left-frame.left+(rect.width-frame.width)*.5
      }
      note()
      if(room!=null&&current){
        current.classList.add('located')
        current.focus({preventScroll:true})
        current.scrollIntoView({block:'nearest',inline:'nearest'})
      }
    }
    if(area.curtain){
      for(const [i,[en,zh,start]] of wallSections.entries()){
        button(floors,txt(en,zh),()=>filter(i,district(here)===i&&here>=0?here:start)).dataset.level=i
      }
      filter(district(here))
      return
    }
    if(area.avenuePlan)for(const i of [0,1,2,7,3,4,8,9,5,10,11,6,12,13]){
      const [zh,en,room]=sheets[i]
      const b=button(floors,txt(en,zh),()=>filter(i,room))
      b.dataset.level=i
    }
    else for(let i=0;i<=levels;i++){
      const b=button(floors,i?i+'F':txt('All','全览'),()=>filter(i||null))
      b.dataset.level=i||"null"
      if(i)b.title=area.lift.stops[i-1].name
    }
    if(area.survey)for(const n of [...new Set(all.map(z=>z.level))].sort((a,b)=>b-a)){
      const b=button(floors,floorLabel(n),()=>filter(n))
      b.dataset.level=n
    }
    else if(authored&&!area.avenuePlan)for(const [n,label] of [[-1,txt('Below','地下')],[99,txt('Heights','高处')]]){
      const b=button(floors,label,()=>filter(n))
      b.dataset.level=n
    }
    tower.onclick=()=>goLift(area,deck)
    floors.append(tower)
    filter(null)
  }
  render(initialRegion??active)
}
