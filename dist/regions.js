// Coordinates in the editor run east and down. Each named gallery is an actual floor.
export const regions=[
  ['月下回廊','Moonlit Arcade','望月钟塔',46,3,0xf4bc7a,'月门前厅 下城墙 上层回廊 望月台'],
  ['荒废回廊','Ruined Arcade','残垣烽塔',46,3,0xff8844,'断桥门楼 旧兵营 失火回廊 碎誓城垛'],
  ['礼拜堂','Chapel of Silence','圣烛钟楼',34,3,0xa2dbff,'告解门廊 圣歌席 彩窗步廊 圣坛穹顶'],
  ['藏书库','The Astral Archive','观星书塔',34,4,0xb998ff,'借阅长廊 天球仪厅 禁书阁'],
  ['舞踏馆','The Masquerade','蔷薇阶塔',46,3,0xff89b3,'化妆厅 镜面舞池 乐师席 断弦剧场'],
  ['地下水脉','The Undercroft','潮汐水塔',58,3,0x4ed9ff,'沉井 河闸廊 蓄水池 引水桥'],
  ['浮游庭园','Hanging Gardens','花冠风塔',34,3,0x78efae,'花房 避雨廊 悬空花圃 风之庭'],
  ['时计塔','The Clockworks','逆时机塔',44,5,0xffb354,'报时门厅 发条室 摆锤井 擒纵层 齿轮桥 钟面廊 无分之顶'],
  ['恶魔城最上层','The Eclipse Crown','王冠尖塔',22,4,0xff4c73,'暮色城门 赤月王庭 蚀月王座']
].map(([name,en,tower,start,pitch,color,floors],id)=>{
  const lower=floors.split(' ')
  const high=[
    '', '烬火卫城', '风琴暗室 圣像露台', '螺旋书井 群星讲坛 占星台 天文穹顶',
    '假面回廊 蔷薇看台 空中包厢 午夜舞台', '高架蓄水渠 溢流阶梯 水晶闸门 雾鲸天池 月潮水庭',
    '蝶翼花室 琉璃温床 蜂巢悬廊 藤蔓回廊 白藤钟楼 天空花园',
    '天文齿盘 逆流摆廊 日蚀钟室 子夜之巅',
    '月食内门 赤绸长廊 近卫司 夜宴厅 冠冕宝殿 禁卫高台 女王寝宫 祈月露台 月蚀天穹'
  ][id]
  return {id,name,en,tower,start,pitch,color,baseFloors:lower.length,floors:high?lower.concat(high.split(' ')):lower}
})

const themes=[
  '', '断柱庭院 裂甲卫所 烽火祭台 军械库 坍塌箭楼 遗民营地 守望暗室 断桥刑场',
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

// Upper galleries live in separate 3D scenes. Keep the shared editor map, ids and
// original lift coordinates intact. All wing doors use the normal room compiler.
export function upperGalleries(world){
  world.zones[0].rooms.push({...foxHall,role:'hall',events:[],defaultEvents:false,
    routes:[],terrain:{},internalPlatforms:[],nextCellId:3})
  world.links.push({id:'fox_annex',from:{zone:0,room:43},to:{zone:0,room:foxHall.id}})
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
}
