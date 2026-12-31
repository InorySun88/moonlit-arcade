import {districts} from './districts.js'
import {cellar} from './cellar-plan.js'
import {rooms as avenueRooms,doors as avenueDoors} from './avenue-plan.js'

// The Avenue keeps the encounter ID distinct from its old ordinary room clear.
export const avenueGuardId='avenue_158_guard'

// Coordinates in the editor run east and down. Each named gallery is an actual floor.
export const regions=[
  ['外墙','Outer Wall','',46,3,0xf4bc7a,'沉钟葬堂'],
  ['凯旋大道','Avenue of Triumph','',46,3,0xd4af58,''],
  ['礼拜堂','Chapel of Silence','圣烛钟楼',34,3,0xa2dbff,'告解门廊 圣歌席 彩窗步廊 圣坛穹顶'],
  ['藏书库','The Astral Archive','观星书塔',34,4,0xb998ff,'借阅长廊 天球仪厅 禁书阁'],
  ['舞踏馆','The Masquerade','蔷薇阶塔',46,3,0xff89b3,'化妆厅 镜面舞池 乐师席 断弦剧场'],
  ['地下水脉','The Undercroft','潮汐水塔',58,3,0x4ed9ff,'沉井 河闸廊 蓄水池 引水桥'],
  ['浮庭长桥','Hanging Gardens','花冠风塔',34,3,0x78efae,'花房 避雨廊 悬空花圃 风之庭'],
  ['时计塔上层','Upper Clock Tower','逆时机塔',44,5,0xffb354,'报时门厅 发条室 摆锤井 擒纵层 齿轮桥 钟面廊 无分之顶'],
  ['主塔上层','Upper Keep','王冠尖塔',22,4,0xff4c73,'暮色城门 赤月王庭 蚀月王座']
].map(([name,en,tower,start,pitch,color,floors],id)=>{
  const lower=floors?floors.split(' '):[]
  const high=[
    '', '', '风琴暗室 圣像露台', '螺旋书井 群星讲坛 占星台 天文穹顶',
    '假面回廊 蔷薇看台 空中包厢 午夜舞台', '高架蓄水渠 溢流阶梯 水晶闸门 雾鲸天池 月潮水庭',
    '蝶翼花室 琉璃温床 蜂巢悬廊 藤蔓回廊 白藤钟楼 天空花园',
    '天文齿盘 逆流摆廊 日蚀钟室 子夜之巅',
    '月食内门 赤绸长廊 近卫司 夜宴厅 冠冕宝殿 禁卫高台 女王寝宫 祈月露台 月蚀天穹'
  ][id]
  return {id,name,en,tower,start,pitch,color,baseFloors:lower.length,floors:high?lower.concat(high.split(' ')):lower}
})

regions.push({id:cellar,name:'猩红酒窖',en:'Scarlet Cellar',tower:'',start:46,pitch:3,color:0xe77482,baseFloors:0,floors:[]})
regions.push({id:10,name:'主塔下层',en:'Lower Keep',tower:'',start:46,pitch:3,color:0x57e6cb,baseFloors:0,floors:[]})
regions.push({id:11,name:'时计塔下层',en:'Lower Clock Tower',tower:'',start:46,pitch:3,color:0xffac64,baseFloors:0,floors:[]})
regions.push({id:12,name:'王族墓穴',en:'Royal Crypt',tower:'',start:46,pitch:3,color:0x92d2bc,baseFloors:0,floors:[]})
export const districtOrder=[0,1,cellar,2,10,11,5,12,3,4,7,6,8].map((id,i)=>{
  const area=regions[id]
  area.number=String(i+1).padStart(2,'0')
  return area
})

const themes=[
  '', '',
  '礼拜中殿 唱诗长廊 奉烛台 圣器库 钟楼旋梯 静默忏室 石像神龛 无声圣殿',
  '秘典书廊 封印书架 星盘祭坛 卷轴藏室 索引阶梯 阅览间 抄写室 群星禁库',
  '水晶舞厅 镜廊 玫瑰祭坛 衣装间 红毯长阶 演员休息室 琴房 终幕舞台',
  '排水暗渠 守闸间 涌泉井 物资库 水车栈梯 泵房篝火 倒灌密室 沉钟湖',
  '香草露台 棘刺拱廊 花神祭坛 温室 宿根藤架 避雨亭 育苗室 风华花冠',
  '传动机房 铜轮护廊 日晷台 齿轮库 钟摆阶梯 废匠营房 校时室 永夜表盘',
  '月蚀宫廊 禁卫战厅 赤月圣坛 王室宝库 观礼长阶 内廷火炉 血契密室 无月王座'
].map(s=>s.split(' '))
const kinds=['战斗','精英','祭坛','宝箱','楼梯','休息','事件','主Boss']
const english=['Gallery','Guard hall','Altar','Vault','Stairs','Refuge','Chamber','Throne room']
export function floorOf(area,y){
  return Math.max(0,Math.min(area.floors.length-1,Math.round((area.start-y)/area.pitch)))
}
export function roomLabel(region,r,toward){
  if(region===1)return [r.vault?r.name:avenueRooms[r.id][1],avenueRooms[r.id][8]]
  if(toward!=null)return [regions[toward].name+'门廊','Gate to '+regions[toward].en]
  if(r.type==='入口')return [regions[region].floors[0],'Entrance']
  if(region===8&&r.secretIndex===3)return [r.name,'Hall of the Winged Blade']
  if(region===cellar&&r.type==='隐藏Boss')return [r.name,'The Cupbearer']
  if(r.gateRelic)return [r.name,'Peony Court']
  if(r.type==='隐藏Boss')return ['秘仪 · '+['封印','镜影','遗忘'][r.secretIndex],'Trial '+(r.secretIndex+1)]
  const i=kinds.indexOf(r.type)
  const n=r.type==='主Boss'?'':' '+String(r.id+1).padStart(2,'0')
  const title=r.name.split(' · ').at(-1)
  return [/^\d+$/.test(title)||r.type==='主Boss'?(themes[region][i]||'连廊')+n:title,(english[i]||'Passage')+n]
}

// The same annex is added to the handwritten first floor plan and the campaign.
export const foxHall={id:83,name:'绯月别殿',x:0,y:38,width:2,height:1,type:'隐藏Boss',
  upper:3,secretIndex:3,legacyGate:false,gateRelic:'月影钥匙'}

// Keep campaign IDs and rewards. The physical plan owns all passageways
// beyond the avenue, including any seam between two separate scenes.
export function upperGalleries(world,entry,north,chapel){
  world.zones[0].name=regions[0].name
  const outer=world.zones[0].rooms
  // The board format uses investigation; the 3D tutorial starts on field contact.
  outer[1].events.find(e=>e.id==='encounter_early_flow_guard').trigger='cell_enter'
  // Preserve numbered story and gear events, including their sparse cell IDs.
  // Rebuild physical links instead of inheriting the old stair tower's routes.
  for(const r of outer)if(!entry.zones.has(r.id))r.deleted=true
  for(const z of entry.zones.values()){
    const name=regions[0].name+' · '+z.name
    const old=outer[z.id]
    if(old&&!old.deleted&&old.width===z.w&&old.height===z.d){
      Object.assign(old,{x:z.u,y:z.v,name,type:z.type})
      continue
    }
    const cells=z.cells.map(({u,v},i)=>({id:i+1,x:u-z.u,y:v-z.v}))
    outer[z.id]={...(z.id===foxHall.id?foxHall:{}),id:z.id,name,x:z.u,y:z.v,width:z.w,height:z.d,type:z.type,role:'hall',
      cells,events:[],routes:[],terrain:{},internalPlatforms:[],nextCellId:cells.length+1,
      defaultEvents:['宝箱','祭坛','事件','战斗'].includes(z.type)}
  }
  world.links=world.links.filter(l=>l.from.zone&&l.to.zone)
  const roomLinks=new Set()
  for(const {cell,other} of entry.arches){
    const key='wall_'+Math.min(cell.id,other.id)+'_'+Math.max(cell.id,other.id)
    if(roomLinks.has(key))continue // parallel doors are one room-level connection
    roomLinks.add(key)
    world.links.push({id:'wall_'+cell.id+'_'+other.id,from:{zone:0,room:cell.id},to:{zone:0,room:other.id}})
  }
  for(const {id,rooms} of world.zones.slice(1)){
    const area=regions[id],x=Math.min(...rooms.filter(r=>!r.deleted).map(r=>r.x))
    const edge=rooms.filter(r=>!r.deleted&&r.x===x).sort((a,b)=>a.y-b.y)[0]
    let below=edge.id
    const link=(a,b)=>world.links.push({id:'gallery_'+id+'_'+a+'_'+b,from:{zone:id,room:a},to:{zone:id,room:b}})
    for(let n=area.baseFloors;n<area.floors.length;n++){
      const name=area.floors[n],y=area.start-n*area.pitch-1
      const depth=rooms[below].y-y
      const add=(label,type,u,v,width,height)=>{
        const index=rooms.length
        rooms.push({id:index,name:name+label,x:x+u,y:y+v,width,height,type,role:type==='楼梯'?'stair':'hall',
          upper:n,secretIndex:-1,events:[],defaultEvents:type!=='楼梯'&&type!=='休息',
          routes:[],terrain:{},internalPlatforms:[],nextCellId:width*height+1})
        return index
      }
      const stairs=add('','楼梯',0,0,2,depth)
      link(below,stairs);below=stairs
      const turn=(id+n)%2,high=n===area.floors.length-1
      const run=1+(id*2+n)%3,end=2+run,outer=end+2
      const path=['·前廊','战斗'],guard=['·卫所',high?'精英':'战斗']
      const chapel=turn?['·密道','通道']:['·内庭','祭坛']
      const vault=['·藏兵室','宝箱'],camp=[high?'·露台':'·灯龛',high||turn?'休息':'精英']
      // Each landing has two routes. Alternate a lightwell, a transept,
      // a guarded causeway and a cloister with a side door into the vault.
      const plan=(id*3+n)%4
      const a=add(...path,2,plan===0?0:1,run,1)
      const b=add(...guard,end,plan===1?1:0,2,plan===0?3:plan===1?1:2)
      const c=add(...chapel,2,plan===0?2:0,run+(plan===1?2:0),1)
      const d=plan===1?add(...vault,end,2,2,1):plan===3?add(...vault,2,2,run,1):add(...vault,outer,turn,2,1)
      const e=plan===1?add(...camp,2,2,run,1):plan===3?add(...camp,end,2,2,1):add(...camp,outer,1-turn,2,1)
      link(stairs,a);link(stairs,c);link(a,b);link(c,b);link(d,e)
      link(plan===3?a:b,d);link(plan===1?stairs:b,e)
    }
  }
  world.links=world.links.filter(l=>l.from.zone<2&&l.to.zone<2)
  const choir=world.zones[2]
  choir.rooms=Array.from(chapel.zones.values(),({id,name,type,cells,center})=>{
    const r=choir.rooms[id]
    // A retained stair room may now be a level aisle beside the central flight.
    const flatAisle=r?.type==='楼梯'&&!cells.some(t=>t.step||t.links.some(e=>e.to.step))
    return {...r,id,name,x:0,y:id*2,width:cells.length,height:1,type:flatAisle?'通道':r?.type??type,role:'hall',
      cells:undefined,routes:[],terrain:{},internalPlatforms:[],nextCellId:cells.length+1,endCell:center.cell,
      events:(r?.events||[]).map((e,k)=>({...e,cell:center.cell+k})),defaultEvents:r?.defaultEvents??['战斗','宝箱','精英','事件'].includes(type)}
  })
  // Keep the editor map intact. Narrow approach rooms offer cover between patrols.
  for(const {area,zones} of [north])world.zones.push({id:area.id,name:area.name,rooms:Array.from(zones.values(),({id,name,type,cells})=>({
    id,name,x:0,y:id*2,width:cells.length,height:1,type,role:'hall',routes:[],terrain:{},internalPlatforms:[],events:[],
    ...(type==='隐藏Boss'?{secretIndex:0,legacyGate:false}:{}),
    defaultEvents:['战斗','宝箱','祭坛'].includes(type),nextCellId:cells.length+1
  }))})
  for(const [id,{plan,sizes}] of districts){
    const original=world.zones[id]?.rooms||[]
    const rooms=plan.sites.map(({id:i,name,type},index)=>{
      const r=original[i],width=sizes[index],endCell=Math.floor(width/2)+1
      // Relocate a group of events together, preserving co-located triggers.
      const grouped=new Map()
      const events=(r?.events||[]).map(e=>{
        if(!grouped.has(e.cell))grouped.set(e.cell,(endCell-1+grouped.size)%width+1)
        return {...e,cell:grouped.get(e.cell)}
      })
      return {...r,id:i,name,x:0,y:2*i,width,height:1,type:r?.type??type,role:'hall',
        cells:undefined,routes:[],terrain:{},internalPlatforms:[],nextCellId:width+1,endCell,events,
        defaultEvents:r?.defaultEvents??['战斗','宝箱','祭坛','精英','事件'].includes(r?.type??type)}
    })
    if(id===8)Object.assign(rooms[35],{type:'隐藏Boss',secretIndex:3,legacyGate:false,defaultEvents:false})
    world.zones[id]={id,name:regions[id].name,rooms}
  }
  const avenue=world.zones[1]
  avenue.name=regions[1].name
  // The editor's four legacy portals belong to the flat 2D game. The 3D
  // scene pairs physical thresholds in areaMap, including the cellar postern.
  world.links=world.links.filter(l=>l.from.zone!==1&&l.to.zone!==1)
  for(const [a,b] of avenueDoors)
    world.links.push({id:'avenue_'+a+'_'+b,from:{zone:1,room:a},to:{zone:1,room:b}})
  avenue.rooms=avenueRooms.map(([id,name,x,y,width,height,,type,en,h])=>{
    const original=avenue.rooms[id],events=original?.events||[]
    for(const e of events){
      if(e.id!=='wing_1_'+id)continue
      e.name=e.name.replace(/^[^ ]+/,name)
      if(e.type==='encounter')e.trigger='cell_enter'
      if(id===56)e.cell=3
      if(id===48)e.cell=4
      if(id===53)e.cell=2
    }
    // All three ranks of the shield line resolve the same encounter receipt.
    if(id===52)for(const cell of [5,6])events.push({...events[0],cell})
    const cells=Array.from({length:width*height},(_,i)=>({id:i+1,x:Math.floor(i/height),y:i%height}))
    const center=Math.floor(width/2)*height+Math.floor(height/2)+1
    const useDefaults=!events.length
    if(id===158)events.push({id:avenueGuardId,cell:center,type:'encounter',trigger:'cell_enter',once:true,
      chance:1,name:'紫钩守军长',monsters:[{id:'mob_1_6'}]})
    const endCell=type==='战斗'&&![69,119,169,203,273,305].includes(id)?undefined:center
    return {id,name:avenue.name+' · '+name,x,y,width,height,type,role:type==='楼梯'?'stair':'hall',
      // The Raven-Banner Warlord is on the Avenue's main route, even if the
      // player entered before defeating Scarlet Moon. Keep his secret-boss loot.
      secretIndex:original?.secretIndex??-1,legacyGate:id===45?false:original?.legacyGate,
      upper:[63,129,301,333].includes(id)?h:undefined,endCell,
      cells,events,routes:[],terrain:{},internalPlatforms:[],nextCellId:cells.length+1,
      // Keep the old ordinary patrol ordinal; adding one named fight must not
      // change the templates in every room after it.
      defaultEvents:useDefaults&&['战斗','精英','宝箱','祭坛','事件'].includes(type)}
  })
  // Match the Avenue's fixed wings: entering the authored cell starts the
  // encounter, with its existing roster and neutral opening. Leave optional
  // investigations, story chains and conditional encounters as authored.
  for(const {id,rooms} of world.zones.slice(2))for(const r of rooms){
    if(r.type!=='战斗')continue
    const e=r.events.find(e=>e.id===`wing_${id}_${r.id}`&&e.type==='encounter')
    if(e?.once&&e.chance===1&&!e.trigger&&!e.condition&&!e.afterVictory&&!e.onVictory&&!e.nextEvent)
      e.trigger='cell_enter'
  }
}
