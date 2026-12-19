// v2 save IDs stay in campaign order. Coordinates share the Avenue datum.
export const cellar=9
const rooms=[],doors=[],landings=[],sites={},locks=[]
function room(name,x,u,d,w,b,type='通道'){
  const id=rooms.length
  rooms.push([id,name,u,x+46,w,d,null,type,'Cellar · '+name,-b])
  return id
}
// Centres, depth below grade, half width and half length. Galleries join the
// middle of each face so a turning landing is never also a step cutout.
function hall(name,x,u,b,a=1,c=1,type){
  const id=room(name,x-a,u-c,2*a+1,2*c+1,b,type)
  sites[name]={id,x,u,b,a,c}
}
const rest='休息',loot='宝箱',guard='战斗',altar='祭坛'
hall('沉闸背面',-3,26,10,1,1)
hall('百味厅',-3,35,14,3,2,rest)
hall('酒税长桌',-3,45,19,1,2,guard)
hall('分酒坛',-3,55,21,2,1)
hall('红衣守桥',-12,55,21,1,1,guard)
hall('短笛龛',-12,65,21)
hall('悬杯哨',-12,75,19,2,2,guard)
hall('滴血台',-3,75,21,2,1,rest)
hall('东流嘴',6,55,24)
hall('蜿蜒水舌',6,65,28,1,2)
hall('洗杯架',6,75,24,1,1,guard)
hall('红髓坛',-3,87,24,2,2,guard)
hall('回声炉',-3,100,20,2,2,rest)
hall('放气室',-3,112,17,2,1)
hall('鲸骨码头',-3,126,21,3,2,guard)
hall('逆潮闸',-3,138,23,2,2)
hall('断喉',-12,45,18,1,1,loot)
hall('运杯竖井',6,45,16,2,2)
hall('白烛壁',-12,35,13)
hall('醋窖',6,35,16,1,2,altar)
// West: cut across the waxworks or climb out into the northwestern flue.
hall('白蜡廊',-24,35,11,2,1,guard)
hall('冻蜡炉',-24,45,14,2,2,rest)
hall('换芯室',-24,55,18,1,1)
hall('松脂坊',-37,35,9,2,2)
hall('熏桶坪',-37,45,7,2,1,guard)
hall('焙桶竖炉',-49,45,11,2,2)
hall('风帽',-49,35,6,2,1,loot)
hall('圣堂裂口',-37,26,4,2,2)
hall('残盏架',-24,26,8,1,1,loot)
hall('牵索房',-49,59,8,2,3,rest)
hall('箍梁井',-49,75,4,3,2)
hall('锈剪架',-37,59,11,2,2,altar)
hall('长箍梁',-37,75,8,1,2,guard)
hall('沉钉堆',-24,75,13,2,2)
hall('木髓室',-24,65,16,2,1,loot)
hall('裂桶栈',-37,65,10,2,1)
hall('炭笔台',-61,59,10,1,1,loot)
hall('鸦骨井',-61,75,6,1,2)
hall('金箔炉',-49,87,9,1,1,guard)
hall('年份廊',-37,87,12,2,2)
hall('王室标尺',-24,87,19,1,2,guard)
hall('支酒台',-12,87,21,1,1)
hall('王酿库',-49,100,15,3,2,rest)
hall('白金吊笼',-49,112,10,2,1,loot)
hall('雪藏台',-35,112,14,1,2,guard)
hall('折冠坊',-35,100,18,2,1)
hall('献酒廊',-18,100,23,1,2,guard)
hall('抬杯坛',-18,112,18,2,2,altar)
hall('献礼塔',-35,126,10,2,2)
hall('铁封龛',-18,126,17,2,1,loot)
// East: a continuous descent through stills, filter beds and the siphon.
hall('曲霉室',18,35,19,2,2,rest)
hall('母液池',18,45,22,1,1,guard)
hall('倒液管',18,55,25,2,1)
hall('暗滤板',18,65,30,2,2)
hall('滤渣窟',18,75,32,1,1,loot)
hall('青盐坪',32,35,23,2,2)
hall('焰舌',32,45,26,2,1,guard)
hall('炽铜炉',45,35,18,2,2,guard)
hall('冷却塔',45,26,13,2,1)
hall('东风井',60,26,3,2,2)
hall('分馏槽',60,45,14,1,2,loot)
hall('蒸馏器',45,45,21,3,2,rest)
hall('沸酒坛',45,58,27,2,1,guard)
hall('冷凝环',32,58,30,2,2)
hall('汲酒臂',60,58,21,2,2,altar)
hall('青铜龙口',60,75,28,2,1)
hall('深滤床',45,75,34,3,3)
hall('滤砂堤',32,75,32,2,1,rest)
hall('骨炭池',32,65,33,2,1,loot)
hall('排酸塔',45,90,30,2,2)
hall('冰裂栈道',60,90,25,1,2,guard)
hall('斜虹管',32,90,27,1,1,guard)
hall('虹吸管',18,90,23,2,2)
hall('沉水柱',18,100,19,2,1,guard)
hall('酒泥坛',32,100,23,1,2,altar)
hall('割冰井',45,110,21,2,2,rest)
hall('冰壁龛',60,110,17,1,1,loot)
hall('冰窖',32,110,18,2,1)
hall('封存室',18,110,15,1,1,loot)
hall('裂冰塔',32,126,12,2,2,guard)
hall('冰瀑檐',45,126,17,1,1)
hall('盐鱼栈',18,126,17,2,1)
hall('潮声室',18,138,22,1,1,rest)
// The blind siphon passes below the western casks, then under the bridge.
hall('穿桶井',-37,55,23,1,1)
hall('盲井',-37,75,31,2,2,rest)
hall('引流道',-24,75,29)
hall('酒石洞',-12,75,32,2,1,guard)
hall('漏斗底',-3,75,33,1,2)
hall('滤网',6,75,31)
hall('瓶塞井',-24,55,26,1,1,loot)
hall('腐木梁',-24,65,29,2,2,guard)
hall('深箍',-37,65,27,1,2)
hall('沉桶底',-49,75,25,2,2,altar)
hall('炭灰道',-60,45,16,1,1)
hall('冷灰斗',-60,55,20)
hall('暗滴槽',-49,55,18,1,1)
hall('倒影台',-3,87,31,1,1,loot)
hall('血泉',-12,87,28,2,2)
hall('锯齿厅',-12,95,26)
hall('血窖暗门',-18,95,25)
hall('针孔',6,87,28,1,2)
// A route is split at actual changes of level and at masonry bays.
function run(a,b,title,width=2,lock){
  const A=sites[a],B=sites[b],dx=Math.sign(B.x-A.x),du=Math.sign(B.u-A.u)
  const start=dx?A.a:A.c,end=dx?B.a:B.c
  const length=Math.abs(B.x-A.x+B.u-A.u)-start-end-1
  const n=Math.max(1,Math.abs(B.b-A.b)-1,Math.ceil(length/5))
  if(dx&&du||length<n)throw Error(a+' → '+b+' '+length+'/'+n)
  let prev=A.id
  function connect(id){
    doors.push([prev,id]);landings.push([prev,id,dx?A.u:A.x]);prev=id
  }
  for(let i=0;i<n;i++){
    const j=Math.floor(length*i/n),k=Math.floor(length*(i+1)/n),size=k-j
    const l=start+(dx+du>0?j+1:k),side=Math.floor(width/2)
    const x=A.x+dx*l-Math.abs(du)*side,u=A.u+du*l-Math.abs(dx)*side
    const depth=A.b+Math.round((B.b-A.b)*(i+1)/(n+1))
    const name=title+(n>1?' · '+(i+1):'')
    connect(room(name,x,u,dx?size:width,du?size:width,depth,A.b===B.b?'通道':'楼梯'))
  }
  if(lock)locks.push({a:prev,b:B.id,name:lock,trigger:A.id})
  connect(B.id)
}
function line(names,titles,width=2){
  const nodes=names.split(' ')
  titles.split(' ').forEach((title,i)=>run(nodes[i],nodes[i+1],title,width))
}
line('沉闸背面 百味厅 酒税长桌 分酒坛','垂灯道 银匙阶 三滴桥',3)
line('分酒坛 红衣守桥 短笛龛 悬杯哨 滴血台','北斗栈 榨血梁 飞翼阶 吟风桥')
line('分酒坛 东流嘴 蜿蜒水舌 洗杯架 滴血台','落盏阶 水舌梯 注酒坡 斜搭板',1)
line('滴血台 红髓坛 回声炉','接血槽 反音阶',3)
line('白烛壁 百味厅 醋窖 运杯竖井 母液池','长明槽 短酸沟 小杯梯 菌膜栈')
line('白烛壁 断喉 酒税长桌 运杯竖井','风蚀洞 黑麦库 铜币暗道',1)
line('白烛壁 白蜡廊 松脂坊 风帽 焙桶竖炉 牵索房 箍梁井 金箔炉 王酿库 白金吊笼','蜡芯槽 树脂坡 封皮架 风筒 熏木梯 牵索道 金粉阶 贡酒道 王印栈')
line('白蜡廊 冻蜡炉 换芯室 木髓室 沉钉堆','凝蜡渠 裂烛阶 刮刀缝 切木棚')
line('焙桶竖炉 熏桶坪 冻蜡炉','横烟道 余温梯',1)
line('残盏架 圣堂裂口 松脂坊 熏桶坪 锈剪架 裂桶栈 长箍梁 年份廊','蔷薇檐 流芳阶 热脂槽 黄铜架 桶环道 长木梁 封条阶')
line('牵索房 炭笔台 鸦骨井 箍梁井 长箍梁 沉钉堆','煤烟径 鸦巢外檐 断羽栈 箍梁上缘 百钉坡',1)
line('金箔炉 年份廊 王室标尺 支酒台 红髓坛','薄金道 锉齿坡 小秤盘 对盏阶')
line('王酿库 折冠坊 献酒廊 回声炉','藏金径 侍酒长阶 醒狮廊',3)
line('白金吊笼 雪藏台 抬杯坛 放气室','宫锁阶 碎玉道 银盘梁')
line('折冠坊 雪藏台 献礼塔 铁封龛 抬杯坛 献酒廊','折桂阶 礼阶 钢印桥 封蜡道 空杯梯')
line('醋窖 曲霉室 青盐坪 炽铜炉 蒸馏器 沸酒坛 深滤床 排酸塔 割冰井 冰瀑檐','酵母梯 咸井坡 回火径 铜塔阶 汽喉 栅网阶 排汽道 寒雾栈 飞冰阶')
line('曲霉室 母液池 倒液管 暗滤板 滤渣窟 虹吸管 沉水柱 封存室','白霉坡 酸泉桥 松木滤槽 暗滤梯 气封管 截流道 盐霜缝',1)
line('青盐坪 焰舌 冷凝环 骨炭池 滤砂堤 斜虹管 酒泥坛','火舌口 蜂鸣管 龙骨滤槽 砂石栈 吸管阶 软泥滩')
line('炽铜炉 冷却塔 东风井 分馏槽 汲酒臂 青铜龙口 冰裂栈道 冰壁龛 割冰井 冰窖 封存室','冷焰梯 钟影坡 松针道 冷酒架 龙涎管 牙阶 薄冰道 镜冰道 雹道 冻瓶架')
line('母液池 焰舌 蒸馏器 分馏槽','暖池 燃灯阶 蒸馏梯')
line('冷凝环 沸酒坛 汲酒臂','滴管 悬臂梁',1)
line('滤渣窟 滤砂堤 深滤床 青铜龙口','渣床 石英渠 鱼鳞道',3)
line('虹吸管 斜虹管 排酸塔 冰裂栈道','逆饮坡 黑烟塔 冷凝沟')
line('回声炉 沉水柱 酒泥坛','水锤阶 碎瓶坡')
line('鲸骨码头 盐鱼栈 裂冰塔 冰瀑檐','盐渍道 冰晶梯 冰河沿')
line('盐鱼栈 潮声室 逆潮闸','芦管阶 潮井壁')
line('焙桶竖炉 炭灰道 冷灰斗 暗滴槽 穿桶井 深箍 盲井 沉桶底 暗滴槽','焦炭道 烟灰梯 渗沥道 朽木梯 裂缝 盲杖阶 桶底路 底钉暗道',1)
line('盲井 引流道 酒石洞 漏斗底 滤网 滤渣窟','泉路 晶洞 锥尖道 滴漏阶 丝网道',2)
line('穿桶井 瓶塞井 腐木梁 引流道','黑橡皮道 红腐阶 截水槽')
line('深箍 腐木梁','缝隙栈',1)
line('酒石洞 血泉 倒影台 针孔 滤网','倒悬梯 盲眼道 细管坡 空壶道')
line('血泉 锯齿厅 血窖暗门 献酒廊','倒流道 锯背梯 秘酒梯',1)
run('换芯室','红衣守桥','蜡封径',2,'熔断蜡封')
run('沉钉堆','悬杯哨','回钉桥',1,'抽出横钉')
run('倒液管','东流嘴','血管栈',1,'旋开铜塞')
run('暗滤板','蜿蜒水舌','虹膜栈',2,'提起滤板')
run('王室标尺','沉钉堆','校准道',1,'抽回量尺')
run('漏斗底','倒影台','漏斗暗沟',1,'扳动分流舌')
run('冰窖','酒泥坛','藏冰阶',1,'凿开冰封')
line('回声炉 放气室 鲸骨码头 逆潮闸','铜簧管 鲸骨堤 潮门长廊',3)
run('冰窖','裂冰塔','飞霜道')
export const vintage={rooms,doors,landings,sites,locks}

export const cellarGates=[
  {room:0,u:25,v:43,nx:0,nz:1,to:0,dest:527,back:[81,43],name:'酒窖南段',en:'South cellar'},
  {room:15,u:140,v:43,nx:0,nz:-1,to:5,dest:0,back:[1,46],backX:1}
]
export function installCellar(zones,arches,block){
  const middle=id=>zones.get(id).cells[Math.floor(zones.get(id).cells.length/2)]
  const devices=locks.map(({a,b,name,trigger},i)=>{
    const edge=arches.find(e=>e.cell.id===a&&e.other.id===b||e.cell.id===b&&e.other.id===a)
    const g={name,bit:1<<i,trigger:middle(trigger),edge,open:false}
    edge.gate=g
    Object.assign(block(edge.x,edge.z,edge.nx?.22:2.83,edge.nx?2.83:.22,6),{gate:g,layer:edge.base})
    return g
  })
  const pressure={name:'开启泄压阀',bit:128,trigger:middle(13),open:false}
  const tide={name:'升起逆潮闸',bit:256,trigger:zones.get(15).cells.find(t=>t.u===140&&t.v===43),open:false}
  devices.push(pressure,tide)
  return {devices,pressure,tide}
}
