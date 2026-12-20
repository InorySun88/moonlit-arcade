import {cellarDirections} from './cellar-floor.js'

// +Z points out of the castle. Cell 56 sits one bay south of the Avenue's first cell.
export const wallOffset=57*7.6
export const wallViews={
  232:['西北主塔','High Keep',-471.2,744,-1238],
  283:['礼拜堂','Chapel',0,154,-347],
  303:['城主之间','Throne',-471.2,744,-1238],
  410:['时计塔','Clock',380,452,-979.2],
  494:['凯旋大道','Avenue',0,39,-148],
  500:['钟楼','Clock',380,452,-979.2],
  511:['王座','Throne',-471.2,744,-1238]
}
// Each shutter can only be unlatched from its service side.
const panels=[
  [117,118,'壁画','Fresco'],[19,18,'折扇','Screen'],[167,165,'风袋','Bellows'],
  [234,487,'哑管','Mute pipe'],[269,245,'铁羽','Iron quill'],[383,437,'逆浆阀','Valve'],[485,464,'滚木楔','Chock']
]
export function installCurtain(zones,walls,arches,block){
  const tile=(id,east,u)=>zones.get(id).cells.find(t=>t.u===u&&t.v===46+east)
  const wind={bit:1,trigger:tile(221,-67,44),name:'五喙风喉',en:'Wind pipes',phase:0}
  const cup={bit:2,trigger:tile(409,44,43),name:'悬杯楼',en:'Chalice'}
  const gate={bit:4,trigger:tile(8,0,56),name:'内城大门',en:'Inner gate'}
  const cellar=tile(480,0,56)
  const hoist={bit:2048,trigger:tile(450,0,26),name:'沉桶配重',en:'Counterweight'}
  const postern={bit:4096,trigger:tile(534,1,78),name:'运酒暗门',en:'Eagle postern'}
  const sill=arches.find(e=>e.cell===cellar&&e.other?.id===512)
  sill.gate=hoist
  Object.assign(block(sill.x,sill.z,3.8,.32,7),{gate:hoist,layer:sill.h})
  const seals=panels.map(([a,b,name,en],i)=>{
    const edge=walls.find(e=>e.cell.id===a&&e.other?.id===b||e.cell.id===b&&e.other?.id===a)
    const trigger=edge.cell.id===a?edge.cell:edge.other
    const seal={bit:8<<i,name,en,trigger,edge}
    edge.seal=seal
    edge.block.gate=seal
    edge.block.top=6
    for(const sign of [-1,1]){
      const {x,z,h,nx,nz}=edge
      block(x+sign*nz*2.94,z+sign*nx*2.94,nx?.45:.86,nx?.86:.45,6).layer=h
    }
    return seal
  })
  for(const t of zones.get(414).cells){
    t.flood=cup
    Object.assign(block(t.x,t.z,3.8,3.8,2.4),{gate:cup,layer:t.h})
  }
  const sluice={trigger:tile(527,-3,81),open:false,bit:8192,name:'水脉沉闸'}
  const devices=[wind,cup,gate,hoist,postern,...seals]
  for(const g of devices)g.open=false
  return {wind,cup,gate,sluice,cellar,hoist,postern,seals,devices}
}

// The first campaign encounter and ability guardians retain their original
// rewards. Ordinary sentries from the old map are now roaming encounters.
export function postGuards(map,nodes,court){
  for(const zone of map.zones.values()){
    const {id,guard:cell}=zone,r=nodes[id]
    if(id===1){zone.guard=1;continue}
    // Only these posts have an authored formation, wave or mechanism.
    if(!cell||![4,8,107].includes(id))continue
    const monsters=[{id:court.patrolId(0,id,cell)}]
    if(id===4||id===107)monsters.push({id:court.patrolId(0,id,cell,1+id%7),escort:true})
    r.events.push({cell,monsters,name:zone.name+'守卫',id:'wall_guard_'+id,
      type:'encounter',trigger:'cell_enter',once:true,chance:1})
  }
}
export const crossed=1024
export function wallLock({wind,cup}){
  if(!wind.open&&!cup.open)return '西墙合上风喉，东楼倒转血爵'
  if(!wind.open)return '还需到西墙合上五喙风喉'
  if(!cup.open)return '还需到东楼倒转血爵'
  return ''
}
export function operateWall(wall,g,inside=false){
  if(g===wall.gate&&!inside&&wallLock(wall))return {ok:false,reason:wallLock(wall)+'。也可从沉桶窟绕行酒窖。'}
  g.open=true
  const west=g===wall.wind,east=g===wall.cup
  const aim=west?[-509.2,79.6,-357.8]:east?[334.4,43.4,-334.4]:g===wall.hoist?[3.8,-49.36,-193.8]:
    g===wall.postern?[0,-11,-585.2]:g===wall.gate?inside?[0,3,13]:[0,5,-436]:null
  let text
  if(west)text='五喙闭合，桥面停风。'
  else if(east)text='血爵倾空，沉血槽可以穿行。咽门撤去一名守卫。'
  else if(g===wall.gate)text=inside?'横闩已抽开。内城大门已从内侧打开，可返回外墙。':'双翼分开。门后就是凯旋大道。'
  else if(g===wall.hoist)text='配重落井，北边的闸门升起。往酒窖走，可以绕进内城。'
  else if(g===wall.sluice)text='沉闸升起，前往北窖。朝北穿过醒酒器下方，到放气室泄压。'
  else if(g===wall.postern)text='暗门已开。穿过鹰门桥下，沿大道向南，可以抽掉城门内闩。'
  else text=g.name+'已移开，近路可以双向通行。'
  if((west||east)&&!wall.gate.open)text+=wallLock(wall)||'回内城大门，推开双翼。'
  return {ok:true,cut:true,aim,event:{text}}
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
  for(const {origin,landing} of layout.avenuePlan?.mirrors||[]){
    link(origin,landing);link(landing,origin)
  }
  for(const g of layout.avenuePlan?.ladders||[])if(g.open){
    link(g.foot,g.trigger);link(g.trigger,g.foot)
  }
  for(const [to,{steps}] of way){
    const visit=t=>{
      if(!way.has(t)&&(!t.flood||t.flood.open))way.set(t,{to,steps:steps+1})
    }
    for(const other of doors.get(to)||[])visit(other)
    for(const [x,z] of [[0,-7.6],[7.6,0],[0,7.6],[-7.6,0]]){
      const t=layout.at(to.x+x,to.z+z,to.h)
      if(t?.id===to.id)visit(t)
    }
  }
  return way
}

export function wallGuide(w,id){
  const near=w.seals.find(s=>s.trigger.id===id&&!s.open)
  if(near)return near.name+'背面有一道近门'
  if([7,97].includes(id))return w.wind.open?'风喉已合　·　前方是半月息亭':'地面泛红时，躲进桥侧背风龛'
  if([3,26].includes(id)&&!w.wind.open&&!w.cup.open&&!w.gate.open)return '正门解双锁　·　地下走沉桶窟'
  if([8,108,109,110].includes(id))return w.gate.open?'穿门向北　·　凯旋大道':wallLock(w)||'双锁已解　·　到门前推开双翼'
  if([3,26,91,92,93,100].includes(id))return w.gate.open?'内城大门已开':wallLock(w)||'向北回到内城大门'
  if([187,322,438,460].includes(id))return '下行至沉桶窟，可从酒窖绕进内城'
  if([218,219,220,221].includes(id))return w.wind.open?'南侧可折返，东行下到鸦灯炉':'风管前的绞柄能止住桥上风刃'
  if([408,409,419].includes(id))return w.cup.open?'西南下行，沉血槽已露出石路':'登上杯座，转动金柄退去血潮'
  if([371,413].includes(id))return w.cup.open?'沉血槽已通':'血槽挡路　·　去东北悬杯楼找转轴'
  if(id===107)return w.cup.open?'咽门守卫撤去一人':'悬杯楼还在为咽门守卫输血'
  if(id===283)return '南望可见来路　·　西侧岔口通往城墙'
  if(id===303)return '沿北侧石阶登上内城外沿'
  if(id===494)return '走到北侧垛口，俯看凯旋大道'
  if(id===501||id===509)return '塔楼封路　·　墙体向内城延伸'
  if(id===42)return '花园的残阶断在崖边'
  if([450,464,473,478,479,480].includes(id))return w.hoist.open?'铁闸已升　·　北进猩红酒窖':'沉桶窟的配重牵着北面铁闸'
  if([512,513].includes(id))return '西穿蜡坊，东绕血池，两路通往火室'
  if([518,524,525,527].includes(id))return w.sluice.open?'北闸通往猩红酒窖深处':w.postern.open?'北引水廊尽头可提起沉闸':'先向火室东北上行，开运酒暗门'
  if([531,532,533,534].includes(id))return '向西出暗门　·　沿大道南返可开城门'
}
