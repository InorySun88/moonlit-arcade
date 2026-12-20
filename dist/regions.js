import {districts} from './districts.js'
import {cellar} from './cellar-plan.js'
import {wards} from './avenue-wards.js'

// Coordinates in the editor run east and down. Each named gallery is an actual floor.
export const regions=[
  ['外墙','Outer Wall','',46,3,0xf4bc7a,'沉钟葬堂'],
  ['凯旋大道','Avenue of Triumph','军旗绞盘',46,3,0xd4af58,'凯旋大道 仪仗看台 军械露台 翼卫高台'],
  ['礼拜堂','Chapel of Silence','圣烛钟楼',34,3,0xa2dbff,'告解门廊 圣歌席 彩窗步廊 圣坛穹顶'],
  ['藏书库','The Astral Archive','观星书塔',34,4,0xb998ff,'借阅长廊 天球仪厅 禁书阁'],
  ['舞踏馆','The Masquerade','蔷薇阶塔',46,3,0xff89b3,'化妆厅 镜面舞池 乐师席 断弦剧场'],
  ['地下水脉','The Undercroft','潮汐水塔',58,3,0x4ed9ff,'沉井 河闸廊 蓄水池 引水桥'],
  ['浮庭长桥','Hanging Gardens','花冠风塔',34,3,0x78efae,'花房 避雨廊 悬空花圃 风之庭'],
  ['时计塔上层','Upper Clock Tower','逆时机塔',44,5,0xffb354,'报时门厅 发条室 摆锤井 擒纵层 齿轮桥 钟面廊 无分之顶'],
  ['主塔上层','Upper Keep','王冠尖塔',22,4,0xff4c73,'暮色城门 赤月王庭 蚀月王座']
].map(([name,en,tower,start,pitch,color,floors],id)=>{
  const lower=floors.split(' ')
  const high=[
    '', '授勋冠台', '风琴暗室 圣像露台', '螺旋书井 群星讲坛 占星台 天文穹顶',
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

// Indexed by campaign room ID, independent of the room's position on the avenue.
const avenueRooms=[
  // 00–09
  ['南门·外墙','South Gate · Outer Wall'],['东门·时计塔下层','East Gate · Lower Clock Tower'],
  ['誓剑坛','Altar of Swords'],['东闸侧道','East Gate Bypass'],
  ['东兵舍侧门','Barracks Gate'],['圣堂前庭','Chapel Forecourt'],
  ['黑甲卫队','Black Guard'],['王冠旗道','Crown Banner Walk'],
  ['钟纹旗道','Clock Banner Walk'],['息鼓台','Silent Drums'],
  // 10–19
  ['展旗阶','Banner Steps'],['卸甲暗阶','Armoury Back Stair'],
  ['列旗祭坛','Altar of Standards'],['仪仗宝库','Regalia Vault'],
  ['西军械楼','West Armoury'],['西弩台','West Battery'],
  ['闭盔禁卫','Visored Guard'],['马具间','Tack Room'],
  ['战车库','Chariot House'],['熄炬台','Cold Braziers'],
  // 20–29
  ['西门·主塔下层','West Gate · Lower Keep'],['佩剑阶','Sword Steps'],
  ['鸣金阶·东弩台','Gong Steps · East Battery'],['金印库','Seal Vault'],
  ['列刃台','Blade Ranks'],['悬盾台','Shield Racks'],
  ['缚链卫所','Chain Guard'],['王冠石道','Crown Causeway'],
  ['箭楼夹道','Arrow Gallery'],['歇马台','Cavalry Rest'],
  // 30–39
  ['点兵碑','Muster Stone'],['黑铁垛口','Iron Parapet'],
  ['飞羽阶','Wing Steps'],['仪刀阶','Sabre Steps'],
  ['白石歇台','Ivory Rest'],['戍旗台','Watch Standards'],
  ['羽盔亲卫','Crested Guard'],['圣堂屋脊','Chapel Roof'],
  ['长枪仪门','Gate of Lances'],['静旗台','Still Standards'],
  // 40–49
  ['西闸侧道','West Gate Bypass'],['扬旌台','Flying Pennants'],
  ['血誓坛','Blood Oath Altar'],['北门·礼拜堂','North Gate · Chapel'],
  ['凯旋阅兵台','Triumphal Dais'],['秘仪·封印','Trial of Seals'],
  ['秘仪·镜影','Trial of Mirrors'],['秘仪·遗忘','Trial of Oblivion'],
  ['青铜翼卫列像','Bronze Wing Guards'],['东翼号角台','East Horn'],
  // 50–58
  ['东闸锁室','East Lockhouse'],['军饷库','War Treasury'],
  ['日轮广场','Sunwheel Plaza'],['翼泉庭','Winged Fountain'],
  ['西翼号角台','West Horn'],['血瓶库','Blood Vial Vault'],
  ['双纹石道','Twin Sigil Walk'],['西闸锁室','West Lockhouse'],
  ['翼卫灯亭','Guard Lantern'],
  // 59–64
  ['授勋长阶','Stairs of Honour'],['金羽列阵','Gilded Wings'],
  ['捧冠近卫','Crown Guard'],['冠台暗道','Hidden Passage'],
  ['授勋冠台·藏兵室','Vault of Honour'],['冠台望亭','Crown Overlook'],
  ['镜渠吊桥','Mirror Canal Drawbridge'],['归阵吊桥','Muster Drawbridge'],
  ...wards.map(r=>r.slice(6,8))
]
const avenueLines={
  48:['银绫敲了敲翼卫的青铜面甲。','里面是空的。','再敲一次。',
    '她轻叩两下。大道两侧的闭盔由近及远，依次回了两声。','回声？','那第三声是谁敲的？'],
  56:['两道金线嵌进灰白的石板。一道刻着钟面，另一道刻着王冠。',
    '盾阵把整座主岛封了。看，西边军械楼有道背梯。','东兵舍也能走。穿过战车库，沿屋顶绕到圣堂。']
}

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
  if(region===1)return [r.name.split(' · ').at(-1),avenueRooms[r.id][1]]
  if(toward!=null)return [regions[toward].name+'门廊','Gate to '+regions[toward].en]
  if(r.type==='入口')return [regions[region].floors[0],'Entrance']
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
  for(const {cell,other} of entry.arches)world.links.push({id:'wall_'+cell.id+'_'+other.id,
    from:{zone:0,room:cell.id},to:{zone:0,room:other.id}})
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
    return {...r,id,name,x:0,y:id*2,width:cells.length,height:1,type:r?.type??type,role:'hall',
      cells:undefined,routes:[],terrain:{},internalPlatforms:[],nextCellId:cells.length+1,
      events:(r?.events||[]).map((e,k)=>({...e,cell:center.cell+k})),defaultEvents:r?.defaultEvents??false}
  })
  // Keep the editor map intact. Narrow approach rooms offer cover between patrols.
  for(const {area,zones} of [north])world.zones.push({id:area.id,name:area.name,rooms:Array.from(zones.values(),({id,name,type,cells})=>({
    id,name,x:0,y:id*2,width:cells.length,height:1,type,role:'hall',routes:[],terrain:{},internalPlatforms:[],events:[],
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
    world.zones[id]={id,name:regions[id].name,rooms}
  }
  const avenue=world.zones[1]
  avenue.name=regions[1].name
  // Bridge decks are new, event-free rooms. Never renumber an existing save.
  for(const [id,width] of [[65,2],[66,1]])avenue.rooms.push({
    id,name:avenueRooms[id][0],x:id===65?3:10,y:id===65?43:48,width,height:1,
    type:'通道',role:'hall',events:[],routes:[],terrain:{},internalPlatforms:[],
    defaultEvents:false,nextCellId:width+1
  })
  for(const [id,x,east,width,height,,name,,type='通道',endCell] of wards){
    avenue.rooms.push({id,name,x,y:46+east,width,height,type,role:'hall',endCell,
      events:[],routes:[],terrain:{},internalPlatforms:[],defaultEvents:!['通道','休息'].includes(type),
      nextCellId:width*height+1})
  }
  for(const room of avenue.rooms){
    const [name]=avenueRooms[room.id]
    if([4,17,28,37].includes(room.id)){
      room.type=room.id===37?'楼梯':'通道'
      room.defaultEvents=false
    }
    room.name=room.upper==null?avenue.name+' · '+name:name
    for(const e of room.events){
      if(e.id!=='wing_1_'+room.id)continue
      e.name=e.name.replace(/^[^ ]+/,name)
      if(avenueLines[room.id])e.lines.forEach((line,i)=>line.text=avenueLines[room.id][i])
    }
  }
}
