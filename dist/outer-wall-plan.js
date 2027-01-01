import {plazaMeet,workshopBeastLocked} from './workshop-story-state.js'
import {storyCourtDetour,storyCourtPoints} from './workshop-story-route.js'
import {forgeClueLines} from './royal-breach.js'
import {offsetShutter,lensPorchSetback} from './return-shutters.js'
import {makeObservatoryShutters} from './observatory-walk.js'
import {cellarDirections} from './cellar-floor.js'
import {towers,wallBays} from './outer-belfries.js'

// +Z points out of the castle. Cell 56 sits one bay south of the Avenue's first cell.
export const wallOffset=wallBays*7.6
export const wallViews={
  232:['西北主塔','High Keep',-471.2,744,-1238],
  283:['礼拜堂','Chapel',0,154,-347],
  494:['凯旋大道','Avenue',0,39,-148],
  410:['时计塔','Clock',380,452,-979.2],
}
const lookouts={488:283,491:410,493:283,494:232}
// Fixed embrasures keep the near merlons clear from either end of a walk.
export function wallLookout(zone){
  const site=lookouts[zone.id]
  if(!site)return
  const [name,en,x,focus,z]=wallViews[site],t=zone.id===493?zone.cells.at(-1):zone.cells[0]
  const eye={x:t.x,y:t.h+1.68,z:t.z}
  if(site===283){
    eye.x-=Math.sign(t.x)*3
    eye.y+=.9
    if(zone.id===493)eye.y+=3.1
  }
  return {name,en,target:{x,focus,z:z-wallOffset,eye}}
}
export const depthLock='潮纹封住了通道，日后再来。'
export const depthLockEn='A tide seal bars the passage. Return later.'
// Knowing the name comes from a completed conversation, never from standing
// on its tile. An already breached wall also counts for pre-existing saves.
export function knowsJuzo(state){
  const flags=state.worldState?.flags||{}
  return !!(flags.met_juzo_with_fujino||!flags.fujino_companion&&flags.heard_juzo_at_post||
    state.roomExploration?.wallDoors?.breach)
}
export const crossed=1024
export const birth={x:-4*7.6,y:-8.96,z:-38*7.6,yaw:0}

// Optional conversation is not an assist unlock. Completed gate/post meetings
// also identify the travelling party on compatible saves which lack the altar flag.
export function fujinoInParty(s){
  const flags=s.worldState?.flags||{},log=s.roomExploration||{}
  return !!(flags.fujino_companion||flags.fujino_assist_token||log.heardGatePursuit||
    log.gateTalk&&log.wallDoors?.breach)
}
// Live actor, physical interaction and map pin must agree. Use saved progress,
// not the currently loaded map's doors: the same helper also reads checkpoints.
export function fujinoPost(map,s){
  if(!map.curtain)return null
  const log=s.roomExploration||{}
  if(log.heardGatePursuit||log.fieldPostPhase||log.wallDoors?.breach||(log.outerWall&map.curtain.outer.bit))return null
  return fujinoInParty(s)||s.visited?.['0:5']?map.curtain.outer.back:map.zones.get(0).cells[0]
}

// A player can unbar the Avenue's front gate from the inside and still be
// cut off from it on the Outer Wall. Prefer the ordinary entrance only when
// it is reachable. The compass checks every frame; rebuild on gate changes.
const frontWalks=new WeakMap()
function avenueEntrance(map,state,tile){
  const w=map.curtain
  if(!w.gate.open)return w.postern.open?w.postern.trigger:null
  if(!w.postern.open)return w.gate.trigger
  let front=frontWalks.get(map)
  if(!front||front.revision!==w.revision){
    front={revision:w.revision,route:wallDirections(map,w.gate.trigger)}
    frontWalks.set(map,front)
  }
  return front.route.has(tile||fujinoPost(map,state)||w.outer.back)?w.gate.trigger:w.postern.trigger
}

export function observatoryTarget(w,seen){
  const c=w.ruins?.cart
  return c&&!c.open?(seen?c.trigger:c.watch):w.clock.trigger
}
// Seeing the exit is an optional clue. Only the actual downstairs release
// frees the cart, whether found using that clue or by exploring first.
export function forgeTarget(c){
  return c.seen||c.release.open?c.release.trigger:c.watch
}
// A prior real win does not rebuild a road which was already destroyed. In
// that older save, show a reachable ordinary door/latch rather than sending
// the player to a dead end or replaying a projectile. Cache the route checks
// as the normal guide does; a latch open changes the curtain revision.
const paidRoutes=new WeakMap()
function paidWorkshopExit(map,state,tile){
  const w=map.curtain,story=state.roomExploration.outerWorkshopStory
  if(!story||story.phase>=9||!w.story?.road)return w.gate.trigger
  const here=tile||map.zones.get(state.node)?.cells.find(t=>t.cell===state.roomExploration.rooms['0:'+state.node]?.position)
  let cache=paidRoutes.get(map)
  if(!cache||cache.revision!==w.revision){
    cache={revision:w.revision,paths:new Map()};paidRoutes.set(map,cache)
  }
  const reachable=t=>{
    if(!t||!here)return false
    if(!cache.paths.has(t))cache.paths.set(t,wallDirections(map,t))
    return cache.paths.get(t).has(here)
  }
  if(reachable(w.gate.trigger))return w.gate.trigger
  // The split forecourt needs the measured curved approach, not ordinary
  // centre-to-centre directions aimed through the crater.
  if(!w.clock.open&&w.story.split&&!w.story.astrology&&here!==w.storyEntrance.cell&&here?.id!==92&&reachable(w.storyEntrance.cell))return w.storyEntrance.cell
  if(!w.clock.open&&reachable(w.clock.trigger))return w.clock.trigger
  if(w.story.astrology){
    const forge=w.ruins?.forge
    if(forge&&!forge.open&&!state.visited['0:495'])return forgeTarget(forge)
    const guard=map.zones.get(840)?.cells[0]
    if(state.worldState?.receipts?.wall_guard_840?.status!=='done'&&reachable(guard))return guard
    return state.visited['0:495']?observatoryTarget(w,state.roomExploration.starBridgeSeen):w.jump.to
  }
  return w.clock.open?w.gate.trigger:w.clock.trigger
}
export function wallTarget(map,state,tile){
  const w=map.curtain,throne=map.zones.get(43),seen=state.visited
  if(state.roomExploration.outerWall&crossed){
    const entrance=avenueEntrance(map,state,tile)
    if(entrance)return entrance
  }
  const past=state.campaignMode!=='challenge'&&(tile===throne.cells[1]||tile?.id===56)
  if(state.bosses['0:26'])return paidWorkshopExit(map,state,tile)
  if(past&&!workshopBeastLocked(state))return w.gate.trigger
  // Before the grille opens, leave the solution to exploration. Do not pin
  // the hidden mechanism or give its exact distance away on the compass.
  if(!w.winch.open)return state.roomExploration.rooms['0:637']?.visited[w.breach.trigger.cell]?null:w.breach.trigger
  if(!w.breach.open&&state.worldState?.receipts?.wall_guard_5?.status!=='done')return w.winch.exit.other
  if(!w.breach.open)return state.roomExploration.gateTalk?w.breach.trigger:w.outer.back
  const story=state.roomExploration.outerWorkshopStory
  if(story&&state.worldState?.flags?.field_post_juzo_departed&&story.phase<9){
    const at=(id,n=1)=>map.zones.get(id)?.cells.find(t=>t.cell===n)
    if(story.phase===0)return at(754)
    if(story.phase===1||story.phase===3){
      const cart=w.ruins?.forge
      if(cart&&!cart.open)return forgeTarget(cart)
      return story.phase===1&&tile?.zone?.workshopPace?w.royal.doorway:at(plazaMeet.room,plazaMeet.cell)
    }
    if(story.phase===4)return at(plazaMeet.room,plazaMeet.cell)
    if(story.phase===5)return at(85,36)
    if(story.phase===6)return w.storyEntrance.cell
    if(story.phase<=8&&state.worldState?.receipts?.wall_guard_840?.status!=='done')return at(840)
  }
  if(w.clock.open)return map.zones.get(26).center
  const cart=w.ruins?.forge
  if(cart&&!cart.open&&!seen['0:495'])return forgeTarget(cart)
  return seen['0:495']?observatoryTarget(w,state.roomExploration.starBridgeSeen):w.jump.to
}

// The atlas shows one walkable plan at a time. Tower positions remain in
// world space, including the two disconnected south doors.
export const wallSections=[
  ['Barracks B1','军营地下',0],['Barracks 1F','军营地面',18],
  ['The rift','两门与地裂',85],['Battlements','外城墙与天台',491],
  ...['王家工坊','占星工坊'].flatMap((zh,i)=>[1,2,3,4].map(f=>
    [(i?'Observatory ':'Royal Works ')+f+'F',zh+' '+f+'F',i?[881,910,940,973][f-1]:750+30*(f-1)])),
  ['Wine Vault','地下酒窖',442],['Inner walls','内城两翼',488],
  ['Gale Watch','守风楼',1001],['Afterbeat','余摆楼',1041]
]
export function sectionOf(z){
  const id=z.id
  if(z.outpost)return z.outpost.area===10?14:15
  if(z.grotto)return 12
  if(id>=750)return 4+Math.floor((id-750)/30)
  if(id>=600)return id<663?1:0
  if(id>=86&&id<=91)return id<89?4+id-86:8+id-89
  if([5,18,38].includes(id))return 1
  if([22,489,491,493,495].includes(id))return 3
  if([37,92].includes(id))return 8
  return z.height<0?0:z.height>0?13:2
}
export function wallFloor(z){
  const i=sectionOf(z)
  if(!i)return 'B1'
  if(i===3)return 'RF'
  if(i>=4&&i<=11)return (i%4+1)+'F'
}

// Finish the turn before pointing across a narrow stair rail or a door jamb.
export function wallAim(p,t,to,path){
  const story=storyCourtPoints(path,p)
  if(story!==null)return story[0]||null
  const slot=t.returnShutter
  if(slot?.oneWay&&slot.open){
    const {x,z}=slot.edge
    if(t===slot.back&&p.z>z-lensPorchSetback&&Math.abs(p.x-x)<.76)return {x,z:z-lensPorchSetback}
    if(to===slot.back)return {x,z:z+(Math.abs(p.x-x)>.20?1:-1)*1.24}
  }
  if(slot?.open&&(!slot.oneWay||t===slot.trigger)&&(t===slot.trigger?slot.back:slot.trigger)===to)
    return slot.edge.nx?{x:Math.abs(p.z-slot.edge.z)>.28?t.x:to.x,z:slot.edge.z}:
      {x:slot.edge.x,z:Math.abs(p.x-slot.edge.x)>.28?t.z:to.z}
  return Math.abs(t.x===to.x?p.x-t.x:p.z-t.z)>.65?t:to
}

export function installCurtain(zones,walls,block,shortcuts,arches,reserveDoors){
  const tile=id=>zones.get(id).cells[0]
  const gate={bit:4,trigger:zones.get(56).cells.at(-1),name:'内城大门',en:'Inner gate'}
  const postern={bit:4096,trigger:tile(534),name:'运酒暗门'}
  const sluice={bit:8192,trigger:zones.get(527).cells.at(-1),name:'水脉沉闸'}
  // High landings belong to 01. No first-visit edge reaches them from below.
  const ladders=[[509,508,'主塔',16384],[501,502,'时计塔',32768]].map(([low,high,name,bit])=>
    ({name:name+'悬梯',bit,trigger:tile(high),foot:tile(low),backingTopInset:.036}))
  const seals=[[85,5,'外城门',65536],[750,85,'王家工坊正门'],[92,26,'占星工坊正门'],
    [26,85,'裂谷老树'],[449,92,'运桶侧门',131072],...shortcuts].map(([from,to,name,bit,refit])=>{
    const edge=walls.find(e=>e.cell.id===from&&e.other?.id===to||e.other?.id===from&&e.cell.id===to)
    if(!edge||edge.h!==edge.base)throw Error('Invalid shortcut '+name+' '+from+' → '+to)
    const {x,z,nx,nz,h}=edge
    const trigger=edge.cell.id===from?edge.cell:edge.other
    const back=edge.cell===trigger?edge.other:edge.cell
    const seal={name,bit,key:from+'-'+to,trigger,back,edge}
    edge.seal=edge.block.gate=seal
    edge.block.top=6
    if(from!==26)for(const sign of [-1,1]){
      const jamb=block(x+sign*nz*2.94,z+sign*nx*2.94,nx?.45:.86,nx?.86:.45,6)
      jamb.layer=h
      if(refit)jamb.late=true
    }
    return seal
  })
  // The dispatch shutter cuts only the western side of ONE bay. Both rooms
  // also meet at a second, uninterrupted wall; their central fittings stay put.
  const from=zones.get(641).cells.at(-1),to=zones.get(637).cells.at(-1)
  const mailReturn=offsetShutter(walls,block,from,to,{key:'deadLetterReturn',name:'邮袋侧闸',offset:-2.5,half:.75})
  seals.push(mailReturn)
  const [outer,royal,clock,tree,cooper]=seals
  const court=zones.get(26)
  court.center=court.cells[4] // The ring and challenge share the middle of the 3×3 plaza.
  // The grate and its saved 750-85 seal never move. Its existing brass
  // pull now mounts just inside the Rain Curb, off the lamp-room loop.
  royal.doorway=royal.trigger
  royal.trigger=tile(773)
  function fixture(x,z,rx,rz,top){
    const b=block(x,z,rx,rz,top)
    b.layer=0
    return b
  }
  // One drum hoists the return grille, the west shutter and the barracks exit.
  // Keep their real apertures for navigation, collision, line of sight and radar.
  function barricade(g,a,b){
    const e=arches.find(e=>e.cell.id===a&&e.other.id===b||e.cell.id===b&&e.other.id===a)
    const slab=fixture(e.x,e.z,e.nx?.23:2.26,e.nx?2.26:.23,5.45)
    slab.layer=e.base
    slab.gate=e.gate=g
    return e
  }
  const winch={key:'barracks',name:'军营绞盘',en:'Barracks winch',trigger:tile(642)}
  winch.edge=barricade(winch,642,648)
  winch.west=barricade(winch,638,643)
  winch.exit=barricade(winch,18,5)
  winch.base=fixture(winch.trigger.x-2.56,winch.trigger.z+2.12,.85,.77,2.66)
  const post=winch.exit.other
  winch.piers=[-3.22,3.22].map(dz=>[-3.19,3.19].map(dx=>fixture(post.x+dx,post.z+dz,.55,.55,5.55)))
  const tideSeals=[[13,663],...reserveDoors].map(([outside,inside])=>{
    const ward={name:'潮纹封印',en:'Tide seal'}
    const e=ward.edge=barricade(ward,outside,inside)
    const a=ward.trigger=e.cell.id===outside?e.cell:e.other
    const b=ward.back=e.cell===a?e.other:e.cell
    ward.outward={x:Math.sign(a.x-b.x),z:Math.sign(a.z-b.z)}
    a.tideSeal=ward
    return ward
  })
  const [depthSeal]=tideSeals
  const breach={key:'breach',name:'旧军邮站裂墙',en:'Cracked wall'}
  breach.edge=barricade(breach,637,38)
  breach.trigger=breach.edge.cell
  const gap=zones.get(85).cells.filter(t=>t.u>58&&t.v===46)
  for(const t of gap)t.log=tree
  const jump={from:zones.get(491).cells.at(-1),to:tile(495)}
  jump.from.drop=jump.to
  jump.edge=walls.find(e=>e.cell===jump.from&&e.other===jump.to)
  jump.edge.drop=true
  const mirrors=towers.map(site=>{
    const {door,source,u,e,side}=site
    const origin=zones.get(source).cells.find(t=>t.u===u&&t.v===46+e)
    const landing=zones.get(door+1).cells.find(t=>t.u===site.north+wallBays-3&&t.v===46+site.east-side)
    const lock=tile(door)
    const mirror={...site,origin,landing,lock,open:false}
    for(let i=0;i<24;i++)zones.get(door+i).outpost=mirror
    origin.mirror={to:0,end:landing,name:site.name,en:site.en,yaw:0}
    landing.mirror={to:0,end:origin,name:'外墙 · '+site.returnName,en:origin.zone.en,yaw:side>0?-Math.PI/2:Math.PI/2}
    lock.rear=mirror
    return mirror
  })
  const formerRoyal=new Set(['751/767','766/774','773/774','773/776','785/788','785/789','789/792','791/795',
    '795/796','816/820','817/820','819/823','840/843','841/848','847/853','853/859'])
  for(const e of walls)if(e.block&&e.cell.id>=750&&e.cell.id<870&&e.other?.id>=750&&e.other.id<870){
    const a=e.cell.id,b=e.other.id
    if(formerRoyal.has(Math.min(a,b)+'/'+Math.max(a,b)))e.block.late=true
  }
  const observatory=makeObservatoryShutters(barricade,zones)
  const devices=[gate,postern,sluice,...seals,...ladders,winch,breach,...tideSeals]
  for(const g of devices)g.open=false
  return {gate,postern,sluice,outer,royal,clock,tree,cooper,winch,breach,mailReturn,depthSeal,tideSeals,jump,seals,observatory,ladders,mirrors,devices,revision:0}
}

export function postGuards(map,nodes,court){
  for(const [id,n,champion] of [[4],[8],[5,2,'court_bull'],[840,1,'court_gear'],[37,2,'court_moth']]){
    const z=map.zones.get(id),cell=n??z.guard
    const monsters=champion?[{id:champion,rewardKind:'elite'}]:[{id:court.patrolId(0,id,cell)}]
    if(champion&&(id!==840||!map.curtain.story||map.curtain.story.astrology)){
      z.champion=monsters[0]
      z.bossTile=z.cells.find(t=>t.cell===cell)
      map.bossSites.push(z.bossTile)
    }
    if(id===4)monsters.push({id:court.patrolId(0,id,cell,5),escort:true})
    if(!nodes[id].events.some(e=>e.id==='wall_guard_'+id))nodes[id].events.unshift({cell,monsters,name:z.name+'守卫',id:'wall_guard_'+id,
      type:'encounter',trigger:'cell_enter',once:true,chance:1})
  }
}

export function operateWall(wall,g,inside=false){
  // The old ore-cart hand interaction is no longer a legal unlocking action.
  const forge=wall.ruins?.forge
  if(forge&&g===forge)return {ok:false,reason:'井栏旁的机关控制运料车。'}
  if(forge&&g===wall.royal&&g.open)return {ok:false,reason:'机关已经打开了。'}
  g.open=true
  wall.revision++
  if(g===wall.ruins?.cart)return {ok:true,cut:true}
  if(g===wall.diningValve)return {ok:true,cut:true,event:{text:'铜管里的汞流声停了。熔炼师餐室那边的检修闸卸了压，内闩还得从餐室一侧抽。',en:'The mercury stops rushing. The dining-room hatch is depressurised; its bolt is on the dining side.'}}
  if(g===wall.diningReturn)return {ok:true,cut:true,event:{text:'内闩抽开了。绕过仪柜，就能在餐室与汞海凝珠堂之间来回通行。',en:'The bolt slides free. The passage beside the cabinet now connects the Smelters’ Refectory and the Quicksilver Condenser in both directions.'}}
  if(g===wall.lensReturn)return {ok:true,cut:true,event:{text:'黑匣侧闩已松开。可以从这边推门回铅线门廊，门会在身后合上。',en:'The lens-room latch is free. Push through to the Plumb Line Porch; the gate closes behind you.'}}
  if(g===wall.mailReturn)return {ok:true,cut:true,event:{text:'邮袋侧闸已开，可以直接走回旧军邮站。',en:'The dispatch shutter is open. You can walk straight back to the old field post.'}}
  if(forge&&g===wall.royal&&!forge.open){
    forge.open=forge.rolling=true
    return {ok:true,cut:true,event:{text:'某处的门开了。运料车沿旧轨滑开，露出一道矮门。',en:'Somewhere, a gate opened. The ore cart rolls aside, revealing a low doorway.'}}
  }
  if(g===wall.winch||g===wall.royal)return {ok:true,cut:true,event:{text:'某处的门开了。',en:'Somewhere, a gate opened.'}}
  const text=g===wall.gate?inside?'横闩已抽开，可以返回外墙。':'双翼分开，北面是凯旋大道。':
    g===wall.postern?'运酒暗门已开，穿过鹰门桥下即可抵达大道。':
    g===wall.sluice?'水脉沉闸已升，前方是猩红酒窖。':
    g===wall.outer?'门闩升起。军营和裂谷前院之间可以直接往返了。':
    g===wall.clock?(wall.story?'占星工坊中庭侧门已开。西侧的老树向裂谷倾斜。':'占星工坊正门已开。西侧的老树向裂谷倾斜。'):
    g===wall.tree?'老树横倒在地裂上，可以沿树干往返外城门和内城门了。':
    g===wall.breach?'重藏轰开了北墙。穿过缺口就是王家工坊。':
    g.ruin?g.name+'已解锁，可以往返。':
    g.foot?g.name+'已放下，可沿梯往返。':
    g.name+'已开。穿门可回到'+g.back.zone.name+'。'
  return {ok:true,cut:true,event:{text}}
}

// Build a reverse walk once when a landmark is pinned, not on every frame.
// The destination tree includes stairs, drained paths and unlatched screens
// only. A missed turn simply reads the next edge from the adjoining tile.
export function wallDirections(layout,destination,shortcuts=true){
  if(layout.survey)return cellarDirections(destination)
  const doors=new Map(),way=new Map([[destination,{steps:0}]])
  const detour=storyCourtDetour(layout,destination)
  if(detour)for(const e of [...detour.entries].reverse().concat(detour.aliases))way.set(e.tile,{
    to:e.next,steps:detour.entries.length-1-e.index,storyDetour:detour,storyInterval:e})
  function link(a,b){
    if(!doors.has(a))doors.set(a,[])
    doors.get(a).push(b)
  }
  const seals=layout.curtain?.seals||[]
  for(const {cell:a,other:b,gate,seal,ruinDrop,ruinBarrier} of [...layout.arches,...seals.filter(s=>shortcuts?s.open||s===layout.curtain.tree&&layout.curtain.story&&!layout.curtain.story.road:s===layout.curtain.clock).map(s=>s.edge)]){
    if(ruinBarrier||gate&&!gate.open&&(gate===layout.curtain?.ruins?.forge||gate===layout.curtain?.ruins?.cart))continue
    if(ruinDrop){link(ruinDrop.to,ruinDrop.from);continue}
    if(seal?.oneWay){link(seal.back,seal.trigger);continue} // backwards search: chest to porch only
    // Live routes always honour the shutters and the wall, including when
    // inspecting a landmark.
    if(gate&&!gate.ruinSheared&&(gate.observatory?(!shortcuts?!layout.curtain?.ruins:!gate.open):!gate.open&&(shortcuts||!layout.curtain))){
      if(gate.outward)link(gate.trigger,gate.back) // reverse tree: old saves can walk OUT
      continue
    }
    if(!shortcuts||!layout.routeBlocked?.(b,a))link(a,b)
    if(!shortcuts||!layout.routeBlocked?.(a,b))link(b,a)
  }
  const ward=layout.curtain||layout.avenuePlan
  // The tree is built backwards. Only the west parapet can lead to the roof.
  for(const p of ward?.ruins?.flights||[]){link(p.low,p.high);link(p.high,p.low)}
  for(const p of ward?.ruins?.drops||[])link(p.to,p.from)
  if(ward?.jump)link(ward.jump.to,ward.jump.from)
  for(const {origin,landing} of ward?.mirrors||[]){
    link(origin,landing);link(landing,origin)
  }
  for(const g of ward?.ladders||[])if((shortcuts||g.fixed)&&g.open){
    link(g.foot,g.trigger);link(g.trigger,g.foot)
  }
  const offsets=[[0,-7.6],[7.6,0],[0,7.6],[-7.6,0]],inward=offsets.slice().reverse()
  for(const [to,{steps}] of way){
    const visit=t=>{
      if(!way.has(t))way.set(t,{to,steps:steps+1})
    }
    for(const other of doors.get(to)||[])visit(other)
    // On equal paths, turn at the far end of the basins and pass the votive.
    const court=layout.curtain&&(to.id===26||to.id===33)
    for(const [x,z] of court?inward:offsets){
      const t=layout.at(to.x+x,to.z+z,to.h)
      if(t?.id===to.id&&!way.has(t)&&!to.partition?.has(t)&&(!t.log||shortcuts&&t.log.open)&&
        (!detour||t.id!==85||detour.safe(t,to)))visit(t)
    }
  }
  return way
}

// Derive directions from the same walkable grid as the compass. In two rooms
// the public water aisle and the ascending stair bay share a room ID, not an exit.
const royalGuides=new WeakMap()
export function registerRoyalGuide(map){
  if(map.curtain)royalGuides.set(map.curtain,{map})
  return map
}
function royalTurn(w,id,number,txt){
  const c=royalGuides.get(w)
  if(!c)return
  const {map}=c,z=map.zones.get(id),t=number?.zone===z?number:z?.cells.find(t=>t.cell===number)||z?.cells[0]
  if(!t)return
  if(!c.path||w.revision!==c.rev){
    const cart=w.ruins?.forge
    c.path=wallDirections(map,cart&&!cart.open?forgeTarget(cart):map.zones.get(22).cells[1])
    c.rev=w.revision
  }
  let a=t,b=c.path.get(t)?.to
  while(b&&b.id===id){a=b;b=c.path.get(a)?.to}
  if(!b)return
  if(Math.abs(b.h-a.h)> .01&&a.x===b.x&&a.z===b.z)return txt((b.h>a.h?'Go up to ':'Go down to ')+b.zone.en+'.',(b.h>a.h?'向上前往':'向下前往')+b.zone.name+'。')
  const [en,zh]=b.x>a.x?['East','东']:b.x<a.x?['West','西']:b.z>a.z?['South','南']:['North','北']
  return txt(en+' to '+b.zone.en+'.','向'+zh+'去'+b.zone.name+'。')
}

// Read the first real doorway on the live route, not a stale list of room names.
const observatoryWays=new WeakMap()
function observatoryGuide(w,id,p,txt,seen){
  const m=w.observatoryMap,z=m.zones.get(id),target=observatoryTarget(w,seen)
  let entry=observatoryWays.get(w)
  if(!entry||entry.revision!==w.revision||entry.target!==target){
    entry={revision:w.revision,target,way:wallDirections(m,target)}
    observatoryWays.set(w,entry)
  }
  const way=entry.way,actual=p&&m.at(p.x,p.z,p.y??p.h)
  let at=actual?.id===id?actual:z.cells.reduce((a,b)=>(way.get(b)?.steps??Infinity)<(way.get(a)?.steps??Infinity)?b:a)
  for(let next=way.get(at)?.to;next;next=way.get(at)?.to){
    if(at.id!==next.id){
      if(Math.abs(next.h-at.h)>.01&&next.x===at.x&&next.z===at.z)return txt((next.h>at.h?'Go up to ':'Go down to ')+next.zone.en+'.',(next.h>at.h?'向上前往':'向下前往')+next.zone.name+'。')
      const east=next.x-at.x,south=next.z-at.z
      const dir=east>0?['East','东']:east<0?['West','西']:south>0?['South','南']:['North','北']
      return txt(dir[0]+' to '+next.zone.en+'.','向'+dir[1]+'走，前往'+next.zone.name+'。')
    }
    at=next
  }
}
export function wallGuide(w,id,locked,gateTalk,txt=(_,zh)=>zh,metJuzo=false,p,starBridgeSeen=false){
  if(w.story?.royal&&!w.story.astrology&&(id===840||id===22))return txt('The fallen lintel blocks the wall ascent. Return to the forecourt first.','残梁堵着登墙坡道。先返回王家工坊前院。')
  const cell=typeof p==='object'&&p&&'x' in p?(w.observatoryMap?.at(p.x,p.z,p.y??p.h)||p):p
  if(w.observatoryMap&&(id>=870&&id<990||id>=89&&id<=91||id===495||id===493&&w.ruins))return observatoryGuide(w,id,p,txt,starBridgeSeen)
  // A locked or adjacent return ladder is not the mandatory path. Its exact
  // interaction already explains the latch; the route sign must still point
  // at the next actual landing (including a one-way fall).
  const ladder=w.ladders.find(g=>!g.ruin&&g.foot.id===id)
  if(ladder)return ladder.open?'悬梯已放下，可沿梯上行':ladder.name+'收在高处　·　只能从上方放下'
  const tower=w.mirrors.find(g=>g.door===id||g.door+1===id)
  if(tower){
    if(id===tower.door)return tower.open?'门闩已开　·　可抵达'+tower.bolt:'门闩在'+tower.bolt+'一侧　·　南返镜廊'
    return tower.open?'北门已通　·　镜门返回'+tower.returnName:'北门尚锁　·　镜门返回'+tower.returnName
  }
  if(id===5){
    if(w.outer.open)return txt('The outer gate is open. North into the forecourt.','外城门已开　·　北进裂谷前院')
    if(w.breach.open)return txt('Still barred. Take the breach at the Field Post.','外城门仍闩着　·　西返旧军邮站，穿过北墙缺口')
    if(!gateTalk)return txt('The gate is shut. Ask Fujino beside it.','外城门紧闭　·　问问门边的藤乃')
    return metJuzo?txt('Head west to the Field Post and find Juzo.','西返旧军邮站，找重藏'):
      txt('Head west through the barracks to the Field Post.','向西穿过军营，前往旧军邮站')
  }
  if(id===18)return !w.winch.open?txt('The main gate is down. Go west from the south end to the Field Post.','正门落闸　·　南端西转，沿营房去旧军邮站'):
    !gateTalk||w.outer.open?txt('Go east through the main gate. Save at the south end.','门房南侧可存档　·　向东穿过正门'):
      txt('Go west through the barracks to the Field Post.','向西穿过营房，回旧军邮站')
  if(id===637){
    if(w.breach.open)return txt('Go through the north breach into the Royal Works.','穿过北墙缺口进入王家工坊')
    if(gateTalk)return metJuzo?txt('Return to the cracked wall and speak to Juzo.','回到裂墙下，和重藏说话'):
      txt('Approach the person by the cracked wall.','走近裂墙下的人')
    return w.winch.open?txt('Return east to the lodge and out the main gate.','东回军营门房，穿过正门'):
      txt('The north wall is cracked. Go west along Beacon Walk.','北墙开裂　·　向西穿过点烽游廊')
  }
  if(id===638&&!w.winch.open)return txt('Braziers light a passage through the barracks.','火盆照亮了营房间的走道。')
  if(id===642)return w.winch.open?txt('South through Broken Lance Hall, then east to the lodge.','南穿折枪演武厅，向东回军营门房'):
    txt('Old chains hang beside the steps.','台阶旁垂着几根旧铁链。')
  if(id===648&&w.winch.open)return w.depthSeal.open?txt('East through Shorn Crests to the lodge.','东进剪徽厅，回军营门房'):
    txt('East through Shorn Crests to the lodge; the western alley is sealed.','东进剪徽厅回军营门房；西侧磨刀巷被潮纹封住。')
  const ward=w.tideSeals.find(g=>g.trigger.id===id||g.back.id===id)
  if(ward){
    if(ward.open)return txt('The tide seal has faded.','潮纹已褪，通道已开。')
    return id===ward.trigger.id?txt(depthLockEn,depthLock):
      txt('You can leave through the seal.','可穿过这一侧的封印，返回'+ward.trigger.zone.name+'。')
  }
  if(id===634||id===635||id===636){
    const post=w.breach.open?!(w.outer.open&&w.tree.open):!w.winch.open||gateTalk
    if(id===635){
      if(!post)return txt('East through the Chapel of the Absent.','向东穿过缺席者小堂')
      return w.breach.open?txt('North up the Retiring Stair to the Royal Works.','北穿退旗窄梯，通往王家工坊'):
        txt('North up the Retiring Stair to the Field Post.','北穿退旗窄梯，前往旧军邮站')
    }
    return id===634?post?txt('West to the Hall of Shorn Crests.','向西去剪徽厅'):txt('East to the Barracks Lodge.','向东回军营门房'):
      post?txt('Up the stair, then west to the Field Post.','登上窄梯，向西去旧军邮站'):txt('South down the stair to the Hall of Shorn Crests.','向南下窄梯，回剪徽厅')
  }
  if(id===85&&w.story&&!w.tree.open){
    if(!w.story.road)return txt('The road north is still intact. Look past the tree.','北面的路仍可通行。望向树后。')
    if(!w.story.split)return txt('The road ahead has been severed. Keep to the supported stone.','前路已经断裂，小心脚下。')
    if(!w.story.astrology)return txt('Wind around the rubble towards the Observatory entrance.','绕过瓦砾，前往占星工坊入口。')
  }
  if(id===85)return w.tree.open?txt('Cross the rift north along the fallen tree.','沿倒树向北穿过地裂'):
    txt('The ground is gone to the north. Climb the Royal Works instead.','北面地表塌陷　·　返回王家工坊上楼')
  if(id===26&&locked)return txt('Fight Moonbreaker by the old tree. Rest first at the statue in the hall to the northeast.','老树旁挑战裂城兽　·　可先去东北的领主前厅，在圣像处休整')
  if(id===26)return w.tree.open?txt('South over the tree to the forecourt. Northeast to the Queen’s Landing.','南沿倒树回前院　·　东北进前厅'):
    txt('An old tree leans over the rift. Northeast to the Queen’s Landing.','老树伸向南岸　·　东北进领主前厅')
  if(id===92&&w.story)return w.clock.open?txt('West through the court-side gate to Crescent Court.','向西穿过中庭侧门，前往月弧中庭'):
    txt('Unbar the court-side gate from inside. North to the coopers’ postern.','从内部抽开中庭侧门门闩，北侧通运桶暗门。')
  if(id===92)return w.clock.open?txt('West through the front door to Crescent Court.','西出正门，前往月弧中庭'):
    txt('Unbar the front door from inside. North to the coopers’ postern.','在门内卸下横闩　·　北侧通运桶暗门')
  const cart=w.ruins?.forge
  if(cart&&!cart.open&&!w.tree.open){
    if(!cart.release.open&&!cart.seen){
      if(id===791)return txt(...forgeClueLines[0])
      if(id===799)return txt('Take the gallery north.','沿回廊往北走。')
      if(id===751)return txt('The maintenance ladder is east of the forge hammer.','锻锤东侧有一座检修梯。')
      if(id===750)return txt('Take the north arch to the brass ladder.','穿过北拱门，找灯下的铜梯。')
      if(id===763)return txt('Climb up the brass ladder.','沿铜梯上二楼。')
    }else{
      if(id===791)return txt('Go south to the ladder.','往南回检修梯。')
      if(id===799)return txt('Climb down to the forge.','从检修梯下去，回大锻厅。')
    }
  }
  if(id===773&&!w.royal.open&&(cell==null||cell===w.royal.trigger||cell===w.royal.trigger.cell))return txt(...forgeClueLines[1])
  if(!w.tree.open&&(id>=750&&id<870||id>=86&&id<=88)){
    const route=royalTurn(w,id,cell,txt)
    if(id===750&&!w.royal.open)return txt('The east door is barred. Search the workshops, or return west to the forge.','东侧正门锁着。可在工坊里寻找机关，也可向西回大锻厅。')
    if(id===750&&w.royal.open)return w.story?.royal?txt('Follow the rubble gap east to the forecourt; west goes to the forge and upper floors.','从东侧坍塌门旁石缝绕去裂谷前院，西回锻厅可继续登楼。'):txt('East to the forecourt, west to the forge and upper floors.','向东出正门去裂谷前院，向西回锻厅可继续登楼。')
    if(route)return route
  }
  if(w.tree.open&&w.royal.open){
    if(id===754)return txt('North to the Assay Table and forecourt.','向北去验银长案，再往裂谷前院。')
    if(id===752)return txt('North to the Royal Trip Hammer.','向北去王家大锻厅。')
    if(id===751)return txt('East to the Blade Exchange.','向东去交剑口。')
  }
  if(id===750)return w.royal.open?txt('East out the front door. The outer gate opens from the forecourt.','东出正门，可从前院打开外城门'):
    txt('The barred east door leads to the forecourt.','东侧门闩通往裂谷前院')
  if(id===43)return locked&&!w.gate.open?txt('Defeat Moonbreaker in Crescent Court before opening the front gate. A side hall lies east.','先回月弧中庭击败裂城兽　·　东侧通别殿'):
    txt('North into the city. A side hall lies east.','北行进城　·　东侧通别殿')
  if(id===56)return w.gate.open?txt('North to the Avenue of Triumph.','北进凯旋大道'):txt('Push the doors open at the golden rings.','在金色门环前推开双翼')
  const sign=({
    0:['Follow the golden line north past the Candle Altar.','沿金线向北　·　穿过烛火祭坛'],
    1:['North along the Fallen Colonnade. Gear and a sword manual lie west.','北穿断柱长廊　·　西门藏有刀谱与护甲'],
    3:['Go past the shields, then west to the Barracks Ascent.','穿过盾阵向西转，前往军营地梯'],
    4:['North through the Vigil Altar. A mirror rite lies west.','向北穿过守夜祭坛　·　西门通往镜影秘仪'],
    8:['North, then west to the Hall of Shields.','北行转西，去倒盾厅'],
    9:['North into the stores, then east to the Barracks Ascent.','北进藏室，东上军营地梯'],
    12:['The north stair leads up to the Barracks Lodge.','北侧阶梯通往军营门房'],
    84:['East up to ground level. Save at the south end of the lodge.','向东上到地面　·　门房南侧可存档'],
    38:['Through the breach to the Royal Works, ground floor.','穿过墙洞，进入王家工坊一楼'],
    840:['South onto the roof. Look for the fallen ramp.','向南上天台，寻找坍塌石坡'],
    22:['Climb the rubble slope on the east side to the outer wall.','沿东侧碎石坡登上外城墙'],
    489:['East over the gatehouse.','向东越过城门楼'],
    491:['East to the gap. The Observatory roof is below.','向东走到断口　·　下方是占星工坊天台'],
    37:w.story?['West, then north to the court-side gate. North downstairs to the Scarlet Cellar.','北下酒窖去猩红酒窖　·　向西转北去中庭侧门']:['West, then north to the front door. North downstairs to the Scarlet Cellar.','北下酒窖去猩红酒窖　·　向西转北去工坊正门'],
    33:['North to the Scarlet Throne. Save at the statue on the west side.','西侧圣像可存档　·　北进绯月王座'],
    50:['North along the west wall to the beacon. South to the Royal Works.','向北沿西墙去烽台　·　南返王家工坊'],
    490:['North to Mist Beacon. The east mirror leads to Gale Watch.','北取雾隐　·　东侧镜门通往守风楼'],
    39:['The west mirror leads to Afterbeat. A ladder hangs to the north.','西侧镜门通往余摆楼　·　北面是悬梯'],
    442:['North along the east side of the pool to the Wax Gallery.','沿池东侧向北，穿过封蜡廊'],
    443:['North to Twin Cups. South to the Observatory.','向北进双盏厅，南返占星工坊'],
    445:['West to unbar the side door. North downstairs to the Scarlet Cellar.','向西可开工坊侧门　·　北下压榨坊，通猩红酒窖'],
    446:w.story?['Follow the slope west to the Observatory vestibule.','沿坡向西，回到占星工坊门厅']:['Follow the slope west to the Observatory’s front door.','沿坡向西，回到占星工坊正门'],
    449:['The postern on the south side leads straight to the Observatory.','南面运桶侧门直通占星工坊'],
    520:['West to the Scarlet Cellar. East to the wine postern.','西行去猩红酒窖　·　东行去运酒暗门'],
    527:locked?['Defeat Moonbreaker before raising this seal.','先击败裂城兽，再来提闸进入北窖']:['North to the Scarlet Cellar. South to the vault keeper’s hearth.','北通猩红酒窖　·　南返守窖人炉边'],
    534:['The postern leads to the Avenue. South to the vault keeper’s hearth.','暗门通往凯旋大道　·　南返守窖人炉边']
  })[id]
  return sign&&txt(...sign)
}
