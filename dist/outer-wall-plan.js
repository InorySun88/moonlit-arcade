import {cellarDirections} from './cellar-floor.js'
import {towers} from './outer-belfries.js'

// +Z points out of the castle. Cell 56 sits one bay south of the Avenue's first cell.
export const wallOffset=57*7.6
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
  const [name,en,x,focus,z]=wallViews[site],t=zone.cells[0]
  const eye={x:t.x,y:t.h+1.68,z:t.z}
  if(site===283){
    eye.x-=Math.sign(t.x)*3
    eye.y+=.9
  }
  return {name,en,target:{x,focus,z:z-wallOffset,eye}}
}
export const crossed=1024
export const birth={x:0,y:0,z:-29*7.6,yaw:0}
// The atlas shows one walkable plan at a time. Tower positions remain in
// world space, including the two disconnected south doors.
export const wallSections=[
  ['Pilgrim Road','巡礼主路',0],['South Gate','旧军营',600],['Royal Works','王家工坊',750],
  ['Observatory','占星工坊',870],['Wine Vault','地下酒窖',442],['Gale Watch','守风楼',1001],['Afterbeat','余摆楼',1041]
]
export function sectionOf(z){
  if(z.grotto)return 4
  if(z.outpost)return z.outpost.area===10?5:6
  return z.id>=870?3:z.id>=750?2:z.id>=600?1:0
}

export function installCurtain(zones,walls,block,shortcuts){
  const tile=id=>zones.get(id).cells[0]
  const gate={bit:4,trigger:zones.get(56).cells.at(-1),name:'内城大门',en:'Inner gate'}
  const postern={bit:4096,trigger:tile(534),name:'运酒暗门'}
  const sluice={bit:8192,trigger:zones.get(527).cells.find(t=>t.u===81&&t.v===43),name:'水脉沉闸'}
  // High landings belong to 01. No first-visit edge reaches them from below.
  const ladders=[[509,508,'主塔',16384],[501,502,'时计塔',32768]].map(([low,high,name,bit])=>
    ({name:name+'悬梯',bit,trigger:tile(high),foot:tile(low)}))
  const seals=[[18,8,'归巢暗门',65536],[449,38,'酒商便门',131072],...shortcuts].map(([from,to,name,bit])=>{
    const edge=walls.find(e=>e.cell.id===from&&e.other?.id===to||e.other?.id===from&&e.cell.id===to)
    if(!edge||edge.h!==edge.base)throw Error('Invalid shortcut '+name+' '+from+' → '+to)
    const {x,z,nx,nz,h}=edge
    const trigger=edge.cell.id===from?edge.cell:edge.other
    const back=edge.cell===trigger?edge.other:edge.cell
    const seal={name,bit,key:from+'-'+to,trigger,back,edge}
    edge.seal=edge.block.gate=seal
    edge.block.top=6
    for(const sign of [-1,1])block(x+sign*nz*2.94,z+sign*nx*2.94,nx?.45:.86,nx?.86:.45,6).layer=h
    return seal
  })
  // The chain in the west passage lifts the grille south of the votive.
  seals[0].trigger=tile(84)
  const mirrors=towers.map(site=>{
    const {door,source,u,e,side}=site
    const origin=zones.get(source).cells.find(t=>t.u===u&&t.v===46+e)
    const landing=zones.get(door+1).cells.find(t=>t.u===site.north+54&&t.v===46+site.east-side)
    const lock=tile(door)
    const mirror={...site,origin,landing,lock,open:false}
    for(let i=0;i<24;i++)zones.get(door+i).outpost=mirror
    origin.mirror={to:0,end:landing,name:site.name,en:site.en,yaw:0}
    landing.mirror={to:0,end:origin,name:'外墙 · '+site.returnName,en:origin.zone.en,yaw:side>0?-Math.PI/2:Math.PI/2}
    lock.rear=mirror
    return mirror
  })
  const devices=[gate,postern,sluice,...seals,...ladders]
  for(const g of devices)g.open=false
  return {gate,postern,sluice,seals,ladders,mirrors,devices,revision:0}
}

export function postGuards(map,nodes,court){
  for(const id of [4,8]){
    const z=map.zones.get(id),cell=z.guard
    const monsters=[{id:court.patrolId(0,id,cell)}]
    if(id===4)monsters.push({id:court.patrolId(0,id,cell,5),escort:true})
    nodes[id].events.push({cell,monsters,name:z.name+'守卫',id:'wall_guard_'+id,
      type:'encounter',trigger:'cell_enter',once:true,chance:1})
  }
}

export function operateWall(wall,g,inside=false){
  g.open=true
  wall.revision++
  const text=g===wall.gate?inside?'横闩已抽开，可以返回外墙。':'双翼分开，北面是凯旋大道。':
    g===wall.postern?'运酒暗门已开，穿过鹰门桥下即可抵达大道。':
    g===wall.sluice?'水脉沉闸已升，前方是猩红酒窖。':
    g===wall.seals[0]?'归巢暗门已升起。歇所南面可直通断柱长廊。':
    g.foot?g.name+'已放下，可沿梯往返。':
    g.name+'已开。穿门可回到'+g.back.zone.name+'。'
  return {ok:true,cut:true,event:{text}}
}

// Build a reverse walk once when a landmark is pinned, not on every frame.
// The destination tree includes stairs, drained paths and unlatched screens
// only. A missed turn simply reads the next edge from the adjoining tile.
export function wallDirections(layout,destination){
  if(layout.survey)return cellarDirections(destination)
  const doors=new Map(),way=new Map([[destination,{steps:0}]])
  function link(a,b){
    if(!doors.has(a))doors.set(a,[])
    doors.get(a).push(b)
  }
  const seals=layout.curtain?.seals||[]
  for(const {cell:a,other:b,gate} of [...layout.arches,...seals.filter(s=>s.open).map(s=>s.edge)]){
    if(gate&&!gate.open)continue
    link(a,b);link(b,a)
  }
  const ward=layout.curtain||layout.avenuePlan
  for(const {origin,landing} of ward?.mirrors||[]){
    link(origin,landing);link(landing,origin)
  }
  for(const g of ward?.ladders||[])if(g.open){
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
      if(t?.id===to.id)visit(t)
    }
  }
  return way
}

export function wallGuide(w,id,locked){
  const ladder=w.ladders.find(g=>g.foot.id===id)
  if(ladder)return ladder.open?'悬梯已放下，可沿梯上行':ladder.name+'收在高处　·　只能从上方放下'
  const tower=w.mirrors.find(g=>g.door===id||g.door+1===id)
  if(tower){
    if(id===tower.door)return tower.open?'门闩已开　·　可抵达'+tower.bolt:'门闩在'+tower.bolt+'一侧　·　南返镜廊'
    return tower.open?'北门已通　·　镜门返回'+tower.returnName:'北门尚锁　·　镜门返回'+tower.returnName
  }
  const home=w.seals[0].open
  if(id===84)return home?'东到歇所　·　南门已通':'拉动门环，升起歇所南门'
  if(id===38)return w.seals[1].open?'东下酒窖　·　西返中庭':'门闩在酒窖一侧　·　西返中庭'
  if(id===w.seals[1].trigger.id)return '西推便门，可回到月弧中庭'
  if(id===527)return '北通猩红酒窖　·　南返守窖人炉边'
  if(id===534)return '暗门通往凯旋大道　·　南返守窖人炉边'
  return ({
    0:'沿金线向北　·　穿过祭坛，前往绯月王座',
    1:'北穿断柱长廊　·　西门藏有刀谱与护甲',
    2:'北进倒盾厅　·　沿西翼可绕回歇所',
    3:home?'北穿归巢暗门，到圣像前祈祷':'穿过盾阵向西转　·　门环在西翼',
    4:'向北穿过守夜祭坛　·　西门通往镜影秘仪',
    9:'北进藏室，向东找归巢门环',
    12:'向东穿过归巢暗廊，到巡礼者歇所',
    18:home?'南侧圣像可存档　·　北过王卫门':'西廊有近道门环　·　南侧圣像可存档',
    5:'穿过王卫门，王座就在北面',
    26:'绕过月池，从东北拱门进领主前厅',
    33:'西侧圣像可存档　·　北进绯月王座',
    43:locked?'击败绯月方可进城　·　东侧通别殿':'沿西侧金线绕行进城　·　东侧通别殿',
    8:home?'北穿归巢暗门，前方可祈祷存档':'西进倒盾厅　·　绕到歇所拉开铁栅',
    56:w.gate.open?'北进凯旋大道':'在金色门环前推开双翼',
    37:'下行入窖　·　从酒商便门可回到中庭',
    22:'沿王旗向北　·　止水军械库',
    50:'向北沿西墙去烽台　·　南返中庭',
    490:'北取雾隐　·　东侧镜门通往守风楼',
    39:'西侧镜门通往余摆楼　·　北面是悬梯',
    92:'北上东墙　·　东入占星工坊',
    445:'西行回中庭　·　北下压榨坊',
    520:'西行去猩红酒窖　·　东行去运酒暗门'
  })[id]
}
