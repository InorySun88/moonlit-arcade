import {arrangements} from './foundry-arrangements.js'
export {installFixtures} from './foundry-arrangements.js'

// Local grid origin at the avenue sill. Rectangles are inclusive.
export const east=50,north=124,sites=[],stairs=[]
export const ports=[[0,50,124,0,0,1],[2,30,162,-18,0,-1],[1,50,129,0,0,-1]]
let kind='hall',L=0
function room(id,name,...footprint){
  const [x,y,u,v]=footprint[0]
  sites[id]={id,name,kind,type:'通道',b:-L,i:Math.floor((x+u)/2),j:Math.floor((y+v)/2),footprint}
}
function stair(id,x,y,X,Y,to){
  stairs.push({id,x,y,X,Y,a:-L,b:-to})
}
room(0,'熔印门廊',[-4,0,4,2],[-6,1,-5,2],[5,1,6,2])
room(1,'悬笼井口',[-2,3,2,5])
room(3,'配重前庭',[-6,3,-3,9],[-2,6,-2,9])
room(4,'引火前庭',[3,3,6,9],[2,6,2,9])
room(5,'铸钟大殿',[-4,10,4,14],[-1,9,1,9],[-6,10,-5,12],[5,10,6,12])
room(6,'裂钟后座',[-6,15,6,16],[-6,13,-5,14],[5,13,6,14])
stair(6,0,17,0,22,-6)
export const openPair=(a,b)=>a.zone.kind==='hall'&&b.zone.kind==='hall'
kind='counter'
room(7,'铜砝码库',[-14,1,-7,4],[-14,5,-12,6],[-10,5,-7,6],[-12,-2,-9,0])
room(8,'绳床',[-16,7,-12,10],[-16,11,-13,13])
room(9,'折柄绞车',[-12,11,-7,18],[-16,14,-13,16],[-10,7,-7,10])
room(10,'铅锭庭',[-24,2,-15,6],[-23,7,-17,9],[-22,-1,-19,1],[-18,1,-16,1])
room(11,'称量廊',[-31,5,-25,13],[-28,0,-25,4],[-24,10,-21,12])
room(12,'悬石阵',[-29,14,-20,21],[-19,16,-17,19],[-24,13,-21,13])
room(13,'索轮暗柜',[-19,10,-17,15],[-20,11,-20,13])
room(14,'碎铅井',[-25,22,-15,27],[-19,20,-15,21])
room(15,'西曳车道',[-14,19,-6,23],[-9,24,-5,27],[-5,19,-4,21])
stair(10,-17,0,-17,-5,6)
stair(12,-27,22,-27,27,6)
stair(15,-13,24,-13,29,-6)
kind='mould'
room(16,'湿砂门',[7,1,13,6],[8,-2,11,0])
room(17,'翻砂房',[14,0,22,7],[18,-4,21,-1],[23,4,26,6])
room(18,'泥胎棚',[7,7,13,14],[14,9,16,13])
room(19,'钟耳工坊',[17,8,25,15],[26,10,28,12],[20,16,22,17])
room(20,'铜模窑场',[9,15,16,23],[7,17,8,21],[17,18,20,22])
room(21,'蜡模回廊',[21,18,30,21],[26,14,30,17],[29,10,32,13])
room(22,'燧石侧龛',[27,2,33,8],[31,9,32,9],[30,-1,32,1])
room(23,'失蜡天井',[31,15,39,22],[33,11,36,14],[34,23,38,25])
room(24,'烟道踏脚',[23,22,30,27],[28,28,32,31])
room(25,'陶片堆',[11,24,19,30],[20,25,22,27],[13,31,16,33])
stair(16,12,0,12,-5,6)
stair(17,16,-1,16,-6,-6)
stair(23,36,10,36,5,6)
stair(20,8,22,8,27,-6)
stair(24,25,28,25,33,-6)
L=6
kind='roof'
room(26,'西风雨棚',[-22,-12,-14,-6],[-23,-9,-23,-6],[-19,-14,-14,-13])
room(27,'西北望塔',[-31,-10,-24,-1],[-29,-13,-26,-11])
room(28,'断摆檐沟',[-26,0,-20,8],[-24,9,-22,11],[-23,-5,-21,-1])
room(29,'指针修院',[-21,12,-13,19],[-22,12,-22,15],[-16,20,-13,22])
room(30,'校音台',[-28,16,-22,23],[-26,12,-23,15],[-21,21,-19,22])
room(31,'飞架外端',[-30,28,-22,34],[-24,24,-22,27],[-28,35,-26,37])
room(32,'铜铃阁',[-21,23,-15,31],[-14,24,-11,28])
room(33,'抬梁架',[-12,11,-7,18],[-12,19,-9,23],[-10,8,-7,10])
room(34,'钟肩过梁',[-6,15,6,16])
room(35,'东梁哨台',[7,9,13,17],[10,18,13,20])
room(36,'风箱脊',[8,0,14,8],[10,-3,13,-1],[15,3,17,6])
room(37,'引烟桥',[8,-10,15,-6],[9,-5,10,-4],[6,-8,7,-6])
room(38,'金针望台',[-4,-13,5,-6],[-2,-16,3,-14])
room(39,'冷月回廊',[-13,-10,-5,-6],[-11,-5,-7,0])
room(40,'铸坊山墙',[16,-7,24,0],[21,1,25,4],[19,-10,22,-8])
room(41,'避雷针列',[26,-3,31,5],[25,-3,25,0],[28,6,30,10])
room(42,'烟囱顶',[32,-3,40,4],[35,-7,37,-4])
room(43,'炉顶风门',[21,5,25,11],[26,6,27,11],[18,7,20,11],[24,12,26,15])
room(44,'翼兽脊',[14,12,20,19],[21,13,23,16],[15,8,17,11])
stair(33,-11,10,-11,5,0)
L=-6
kind='hammer'
room(45,'撞锤齿列',[-4,23,4,31],[-6,25,-5,29],[5,25,6,29])
room(46,'止锤棘爪',[-15,30,-7,36],[-11,27,-7,29],[-6,32,-6,34])
room(47,'花键传动室',[-24,27,-16,34],[-23,35,-20,38],[-19,25,-16,26])
room(48,'杠杆余隙',[-19,16,-12,24],[-22,20,-20,24])
room(49,'空砧厅',[-11,17,-5,24],[-7,19,-4,22],[-10,25,-8,26])
room(50,'拧簧间',[-4,32,4,37],[-2,38,2,39])
room(51,'偏心轮道',[5,30,13,37],[7,28,12,29],[14,32,17,35])
room(52,'滚轴场',[9,19,16,24],[7,19,8,21],[10,25,14,27],[5,20,6,23])
kind='kiln'
room(53,'浇道口',[12,-13,19,-7],[20,-11,23,-8])
room(54,'分铜池',[14,-4,21,2],[17,-6,21,-5],[22,-4,25,0],[12,-3,13,1])
room(55,'焙模暗炉',[6,0,11,9],[12,2,13,6],[3,3,5,6])
room(56,'风箱机房',[14,3,22,10],[18,11,21,14],[23,4,25,7])
room(57,'落砂沟',[23,8,32,15],[26,4,30,7],[33,11,35,13])
room(58,'青焰炉膛',[26,-5,36,3],[31,4,34,7],[29,-8,32,-6])
room(59,'冷凝井',[7,10,13,18],[14,12,17,17],[5,11,6,14])
room(60,'铸皮仓',[18,15,22,23],[23,16,28,19],[17,19,17,22])
room(61,'淬火槽',[23,20,32,27],[29,16,32,19],[33,22,35,25])
room(62,'挂钩甬道',[18,25,22,36],[23,34,27,36],[23,28,24,32])
room(63,'蒸汽天井',[28,30,36,38],[27,28,32,29],[37,33,39,36])
room(64,'板链库',[14,37,23,43],[16,44,19,46])
stair(45,-5,30,-5,35,-12)
stair(47,-24,35,-24,40,-12)
stair(59,6,16,1,16,-12)
stair(61,34,21,34,16,-12)
stair(64,13,40,8,40,-12)
L=-12
kind='flume'
room(65,'散热桥',[-8,36,1,39],[-4,40,0,42])
room(66,'鼓风涵洞',[-16,35,-9,41],[-13,42,-10,45],[-14,32,-11,34])
room(67,'铅水弯道',[-27,41,-17,46],[-22,38,-18,40],[-24,47,-20,49])
room(68,'栈钉室',[-25,29,-17,37],[-16,29,-15,33],[-22,26,-19,28])
room(69,'钟底伏流',[-7,12,0,19],[-4,8,-1,11],[-8,14,-8,17])
room(70,'穿井窄桥',[-4,20,-1,31],[-7,21,-5,23],[-3,32,-2,35])
room(71,'水封鼓室',[-14,24,-5,29],[-12,20,-8,23],[-9,30,-6,33])
room(72,'回风缝',[-21,16,-13,22],[-14,23,-13,23],[-17,10,-15,15])
room(73,'盲渠',[1,17,9,22],[4,23,7,28],[8,25,11,27])
room(74,'青苔槽',[1,7,8,14],[4,15,7,16],[6,4,10,6])
room(75,'铜绿钟舌',[9,7,18,13],[11,2,15,6],[13,14,17,17])
room(76,'三岔沉池',[19,4,27,12],[18,1,22,3],[23,13,26,16])
room(77,'倒灌岸',[28,7,36,15],[30,3,32,6],[28,16,30,19])
room(78,'石鳞闸槽',[17,18,27,24],[20,13,22,17],[28,21,31,23])
room(79,'余渣窟',[13,25,21,32],[10,28,12,31],[13,21,15,24])
room(80,'串流泵站',[22,25,31,32],[24,33,28,35],[32,27,34,29])
room(81,'黑砂岸',[9,33,18,39],[12,40,12,42],[19,34,22,37])
room(82,'泄流廊',[2,36,7,44],[3,32,6,35],[8,38,8,39])
room(83,'盲眼水神',[0,45,8,51],[-5,46,-1,49],[3,52,6,53])
room(84,'涡轮窖',[-16,46,-6,53],[-12,54,-9,56])
room(85,'石壳灯房',[13,44,22,51],[18,40,21,43],[9,46,12,48])
room(86,'溢水观测室',[23,37,30,45],[24,46,27,48],[28,36,29,36])
stair(65,-8,35,-8,30,-18)
stair(67,-27,40,-27,35,-18)
stair(69,-9,15,-14,15,-18)
stair(77,35,16,35,21,-18)
stair(83,1,52,1,57,-18)
stair(79,16,24,16,19,-18)
L=-18
kind='sluice'
room(2,'水脉东闸',[-23,34,-17,38],[-24,34,-24,36],[-21,32,-18,33])
room(87,'卸压排水闸',[-14,24,-5,29],[-15,25,-15,28],[-10,20,-7,23])
room(88,'闸后阀台',[-21,24,-16,31],[-23,27,-22,30],[-15,30,-14,31])
room(89,'啮冰暗渡',[-32,28,-25,34],[-29,24,-26,27],[-24,28,-24,31])
room(90,'弃管窟',[-24,17,-19,23],[-28,19,-25,22],[-25,23,-25,26])
room(91,'旁通低洞',[-18,10,-15,17],[-14,10,-11,13],[-14,17,-11,17],[-18,18,-14,23],[-13,18,-11,20])
room(92,'沉铜仓',[-10,9,-2,15],[-6,16,-3,20],[-9,6,-6,8])
room(93,'水银管廊',[-4,21,3,28],[0,16,3,20],[4,24,6,26])
room(94,'封铅水尺',[-4,29,4,34],[-1,35,3,37])
room(95,'检修窄门',[-13,32,-5,36],[-16,33,-14,35],[-11,37,-8,41])
room(96,'积水礼坛',[-7,37,-2,44],[-10,42,-8,46],[-4,45,-2,47])
room(97,'青焰引渠',[5,27,13,36],[9,24,12,26],[6,37,9,39])
room(98,'溶蚀侧井',[4,11,11,20],[5,21,8,23],[0,12,3,15])
room(99,'回潮暗眼',[12,9,20,18],[21,13,24,16],[16,5,19,8])
room(100,'石钩栈桥',[17,19,25,26],[14,23,16,26],[26,21,28,24])
room(101,'旧螺杆库',[26,25,34,32],[29,22,35,24],[30,33,33,36])
room(102,'末流井',[15,27,23,35],[24,29,25,33],[18,36,21,38])
room(103,'青锈修道院',[10,37,17,44],[5,40,9,43],[14,45,16,47])
room(104,'双泄洪道',[19,39,28,45],[23,36,27,38],[29,41,32,44])
room(105,'水轮轴室',[17,46,24,54],[13,49,16,53],[25,49,27,51])
room(106,'漂铜墓地',[4,48,12,56],[5,44,9,47],[8,57,11,59])
room(107,'破堤渡口',[-4,58,6,62],[-3,52,0,57],[7,60,10,62])
room(108,'沉钟墓室',[-13,48,-4,55],[-9,56,-5,60],[-14,50,-14,53])

export const locks=[
  [46,45,46,'脱开止锤棘爪'],[9,5,9,'绞起西侧配重'],[18,5,18,'撬开泥胎侧门'],
  [61,60,61,'抽出淬火槽栓'],[70,65,70,'翻开散热隔板'],[87,88,88,'旋开卸压阀'],[95,2,2,'拉起检修门']
]
export const sealed=new Set([[3,9],[6,9],[7,9],[4,18],[6,18],[45,49],[51,62],[60,57],[61,62],[87,92],[88,89],[97,93],[16,18],[8,13],[28,30]].map(([a,b])=>Math.min(a,b)*256+Math.max(a,b)))
export const views={0:[0,.19],1:[0,.49],5:[0,1.32],34:[Math.PI,.04],20:[.19,.39],45:[-.45,.43],46:[-.298,.253],61:[.19,.22],87:[0,.36],2:[Math.PI,.32],83:[0,.36],105:[0,.37],108:[0,.38],27:[-1.14,.78],38:[0,1.34]}
export const pins=[2,45,61,34,0,20]
export const routes=[[0,5,45,65,87,91,88,2],[0,10,26,29,34,33,15,46,67,2],[0,16,20,61,77,73,69,91,2]]
export const guard={room:45,device:0,text:'撞锤停止，齿列守卫撤去一人。'}
// Tour arrivals use the threshold cell. Keep it identical to the view anchor.
for(const [id,e,n] of ports)Object.assign(sites[id],{i:e-east,j:n-north})
sites[6].j=16
// Keep authored vistas. In the workshops, frame the principal machine just
// off the player's shoulder, including narrow phone views.
for(const {id,i,j} of sites){
  const [,x,y]=arrangements[id][0]
  views[id]??=[Math.atan2(x-i,y-j)+(id===70?.148:-.103),.089]
}
sites[0].type='入口'
for(const id of [3,10,14,19,23,29,43,45,49,58,63,71,78,86,94,102])sites[id].type='战斗'
for(const id of [13,22,31,42,57,64,72,84,90,108])sites[id].type='宝箱'
for(const id of [12,38,59,83,96,106])sites[id].type='祭坛'
for(const id of [7,25,35,48,74,89,105])sites[id].type='休息'
export const hints={
  0:'井边分两路。西走能登钟梁，东走是窑火。',
  1:'升降笼的释放杆在时计塔上层。',
  5:'从钟模下穿过，北阶通撞锤。',
  20:'泥胎后有卸料梯，北侧沿淬火槽下到盲渠。',
  34:'南面是裂开的钟模。循西檐回到砝码库。',
  46:'棘爪脱开后，齿列会停转。',
  87:'西边是排水闸背面。绕过南壁水管可到阀台。'
}

// Area 06 only (internal zone 11), not the Avenue's echo galleries or the
// separate Upper Clock Tower. These marks do not unlock any exit or give loot.
export const needleMarks=[[9,39],[5,31],[37,26],[38,45]]
const at=(tile,[room,cell])=>tile?.id===room&&tile.cell===cell
export const atNeedleSeal=tile=>at(tile,needleMarks[3])
export const atNeedleWinch=tile=>at(tile,needleMarks[0])
const cross=(a,b,ac,bc)=>(p,t)=>p.id===a&&t.id===b&&(ac==null||p.cell===ac&&t.cell===bc)
const land=i=>(p,t)=>at(t,needleMarks[i])
// A Continue, map jump, mirror or merely seeing a room is not walking a link.
// Stages are monotonic: the player may turn back, save and explore a side room.
const walk=[cross(0,7),cross(7,8),cross(8,9),land(0),null,
  cross(9,5,12,53),land(1),cross(5,4),cross(4,16),cross(16,37,60,37),
  land(2),cross(37,38,47,70),land(3)]
const directions=[
  ['Follow the west passage from the vestibule to the Weight Store.','从熔印门廊向西，进入铜砝码库。'],
  ['Cross the Weight Store to the Rope Bed.','穿过铜砝码库，前往绳床。'],
  ['Beyond the Rope Bed lies the Broken Winch.','穿过绳床，找到折柄绞车。'],
  ['Find the counterweight crank in the Broken Winch.','在折柄绞车找到西侧配重的摇柄。'],
  ['Inspect the western counterweight.','查看西侧配重。'],
  ['Pass through the winch side gate into the Bell Casting Hall.','从绞车打开的侧门进入铸钟大殿。'],
  ['Find the brass index beside the bell mould.','查看铸钟大殿钟模旁的金色刻度。'],
  ['Go through the firing court on the east side of the hall.','由铸钟大殿东侧进入引火前庭。'],
  ['Continue east from the firing court to the Wet Sand Gate.','从引火前庭继续向东，到湿砂门。'],
  ['Climb the east stair at the Wet Sand Gate to the Flue Bridge.','从湿砂门的东阶上行至引烟桥。'],
  ['Cross to the brass index on the Flue Bridge.','走到引烟桥的金色刻度。'],
  ['Enter the Needle Lookout from the Flue Bridge.','从引烟桥一侧进入金针望台。'],
  ['Find the gold index next to the old altar.','走到金针望台旧祭坛旁的金色刻度。'],
  ['Inspect the seal beside the old altar.','调查旧祭坛旁的金针封纹。']
]
const cleared=['Lower Clock Tower seal released. Return west through the Cold Moon Gallery or retrace your steps.','时计塔下层封印已解除。可循冷月回廊、西风雨棚回到门廊，也可原路返回。']
const onRing=new Set([0,7,8,9,5,4,16,37,38,39,26,10])
export function needleGuide(log,room){
  if(!onRing.has(room))return
  return log.clockNeedleSeal?(room===38||room===39?cleared:undefined):directions[log.clockNeedleStep??0]
}
export function walkNeedleMark(log,from,to){
  if(!from||log.clockNeedleSeal)return false
  const step=log.clockNeedleStep??0
  if(!walk[step]?.(from,to)||!from.links.some(link=>link.to===to&&link.gate?.open!==false))return false
  log.clockNeedleStep=step+1
  return true
}
export function inspectNeedleWinch(log,tile){
  if(!atNeedleWinch(tile)||log.clockNeedleStep!==4||log.clockNeedleSeal)return false
  log.clockNeedleStep=5
  return true
}
export function inspectNeedleSeal(log){
  if(log.clockNeedleSeal)return cleared
  if(log.clockNeedleStep!==walk.length)return directions[log.clockNeedleStep??0]||directions[0]
  log.clockNeedleSeal=true
  return cleared
}
