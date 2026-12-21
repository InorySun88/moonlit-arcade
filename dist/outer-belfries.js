// The two outposts are on the south faces of the real tower districts.
// They use 01's encounter and save rules until the player crosses the bolt.
// The outer gate occupies the old throne site. Retain the north port alignments.
export const innerShift=19
export const wallBays=57+innerShift
export const towers=[
  {area:10,host:15,north:155,east:-96,door:1000,reward:1021,source:490,u:76,e:-7,side:1,
    name:'主塔 · 守风楼',en:'Keep · Gale Watch',returnName:'铸剑亭',bolt:'风剪台',bit:262144},
  {area:11,host:37,north:115,east:61,door:1040,reward:1063,source:39,u:79,e:7,side:-1,
    name:'时计塔 · 余摆楼',en:'Clock · Afterbeat',returnName:'报时人歇所',bolt:'引烟桥',bit:524288}
]
const rooms=[],doors=[],halls=[],shortcuts=[],decor={}
function tower(site){
  // South and east offsets from the rear lock, measured on site.
  const id=i=>site.door+i
  return {
    hall(i,zh,en,e,s,w,d,h=6,type='通道',props=''){
      rooms.push([id(i),zh,site.north+wallBays-s-w,46+site.east+e,w,d,null,type,en,h])
      halls.push(id(i))
      if(props)decor[id(i)]=props.split(' ')
    },
    link(...path){for(let i=1;i<path.length;i++)doors.push([id(path[i-1]),id(path[i])])},
    bolt(a,b,name){shortcuts.push([id(a),id(b),name])}
  }
}
{
  const {hall,link,bolt}=tower(towers[0])
  hall(0,'风剪台南扉','Gale Bolt',0,0,1,1,6,'宝箱')
  hall(1,'守风楼镜廊','Looking Glass',-1,1,2,3,6,'连接')
  hall(2,'折羽礼拜室','Fallen Feathers',0,3,2,1,6,'祭坛','wing votive')
  hall(3,'织旗间','Bannermakers',1,3,2,3,6,'通道','standard tattered')
  hall(4,'军功画室','Hall of Honours',4,3,2,2,6,'通道','portrait shield')
  hall(5,'失名者的佩剑','Sword of the Nameless',5,1,2,1,6,'宝箱','armor')
  hall(6,'阵亡者回廊','Walk of the Fallen',4,5,2,2,6,'战斗','salute urn')
  hall(7,'封缄庭','Wax Court',2,6,1,2,6,'通道','seal')
  hall(8,'扈从小门','Squire’s Door',1,6,1,1,6,'通道','lantern')
  hall(9,'系鹰歇所','Falcon Rest',-1,5,3,2,6,'休息','perch nest hearth')
  hall(10,'鹰眼回厅','Watchers’ Hall',-2,3,2,2,6,'通道','eagle lantern')
  hall(11,'猎鹰栖室','The Mews',-4,3,2,2,6,'通道','nest perch')
  hall(12,'银哨密龛','Silver Whistle',-4,1,2,2,6,'宝箱','wing feather')
  hall(13,'卸甲廊','Armour Gallery',-6,4,2,2,6,'战斗','shield armor')
  hall(14,'王家信笺房','Royal Post',-6,6,2,2,6,'通道','shelf chart')
  hall(15,'缚绳架','Jess Racks',-4,6,2,2,6,'通道','cage perch')
  hall(16,'放鹰栅','Flight Gate',-2,6,2,1,6,'通道','feather')
  hall(17,'白翎下阶','Quill Steps',-1,8,1,2,7,'楼梯')
  hall(18,'逆风高阶','Windward Stair',-1,9,1,2,8,'楼梯')
  hall(19,'风向仪塔顶','Weathercock',-1,10,2,2,8,'通道','vane signal')
  hall(20,'失信者钟座','Silent Bell',1,10,2,2,8,'祭坛','bell tattered')
  hall(21,'金羽藏所','Goldfeather Cache',3,10,2,2,8,'宝箱','eagle')
  hall(22,'风道悬阶','Gale Stair',2,9,1,2,7,'楼梯')
  hall(23,'蜡印小库','Signet Office',2,7,2,2,6,'通道','seal chart')
  link(0,1,2,9,8,7,6,4,3,2)
  link(4,5)
  link(2,10,11,13,14,15,16)
  link(11,12)
  bolt(16,9,'放鹰栅')
  link(9,17,18,19,20,21)
  link(20,22,23)
  bolt(23,7,'封缄庭侧栓')
}
{
  const {hall,link,bolt}=tower(towers[1])
  hall(0,'引烟桥南扉','Flue Bolt',0,0,1,1,6,'宝箱')
  hall(1,'余摆楼镜廊','Pendulum Glass',0,1,2,2,6,'连接')
  hall(2,'调音台','Tuning Room',-2,1,2,2,6,'通道','pipe bell')
  hall(3,'沉锤踏道','Sinker Stair',-3,2,1,1,5,'楼梯')
  hall(4,'余音踏道','Echo Steps',-4,2,1,1,4,'楼梯')
  hall(5,'铜舌库','Clapper Store',-6,1,2,2,4,'通道','anvil bell')
  hall(6,'盲匠作坊','Blind Smithy',-6,3,2,2,4,'战斗','forge anvil')
  hall(7,'炭匣内衬','False Charcoal Bin',-8,3,2,2,4,'宝箱','brazier')
  hall(8,'冷却庭','Quench Court',-6,5,2,3,4,'祭坛','rime votive')
  hall(9,'绷簧坡','Coil Steps',-3,5,2,1,5,'楼梯')
  hall(10,'复位台','Return Spring',-2,5,2,1,6,'楼梯')
  hall(11,'鸣钟人歇所','Chimer’s Rest',-1,5,3,3,6,'休息','bench hearth')
  hall(12,'十二刻厅','Twelve Divisions',0,3,2,2,6,'通道','sunclock bell')
  hall(13,'分音廊','Harmonic Walk',2,3,2,2,6,'通道','harp pipe')
  hall(14,'校准室','Calibration',2,1,2,2,6,'通道','regulator crystal')
  hall(15,'破损的第十三钟','Thirteenth Bell',4,1,2,2,6,'宝箱','bell shards')
  hall(16,'棘轮室','Ratchet Room',4,3,3,2,6,'战斗','flywheel hourglass')
  hall(17,'吊衡长房','Suspended Scales',4,6,3,2,6,'通道','regulator flywheel')
  hall(18,'月影表盘','Moon Dial',2,7,2,2,6,'通道','phase crescent')
  hall(19,'止鸣栓','Mute Stop',2,5,2,2,6,'通道','blackseal')
  hall(20,'玻璃踏廊','Crystal Walk',-1,8,2,3,6,'通道','crystal lantern')
  hall(21,'星轴祭室','Axis Oratory',-1,10,2,2,6,'祭坛','sphere sunclock')
  hall(22,'小星图室','Small Ephemeris',1,10,2,2,6,'通道','chart telescope')
  hall(23,'停摆者的遗藏','Keeper’s Legacy',3,10,2,2,6,'宝箱','hourglass')
  link(0,1,2,3,4,5,6,8,9,10)
  link(6,7)
  link(1,12,11,20,21,22,23)
  link(12,13,14,15)
  link(13,16,17,18,19)
  link(20,18)
  bolt(10,11,'复位台铜闩')
  bolt(19,11,'止鸣栓')
}
export const belfries={rooms,doors,halls,shortcuts,decor}
