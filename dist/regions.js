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
].map(([name,en,tower,start,pitch,color,floors],id)=>({id,name,en,tower,start,pitch,color,floors:floors.split(' ')}))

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
  if(r.type==='隐藏Boss')return ['秘仪 · '+['封印','镜影','遗忘'][r.secretIndex],'Trial '+(r.secretIndex+1)]
  const i=kinds.indexOf(r.type)
  const n=r.type==='主Boss'?'':' '+String(r.id+1).padStart(2,'0')
  const title=r.name.split(' · ').at(-1)
  return [/^\d+$/.test(title)||r.type==='主Boss'?(themes[region][i]||'连廊')+n:title,(english[i]||'Passage')+n]
}
