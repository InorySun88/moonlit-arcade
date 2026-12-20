import * as T from './vendor/three.js'
import {PI,tau,sin,cos,join} from './geometry.js'

const rooms=[],doors=[],landings=[],decor={}
function bay(id,name,en,u,east,h,w,d,type,fittings,mask=null){
  rooms.push([id,name,u,east+46,w,d,mask,type,en,h])
  decor[id]=fittings
}
function route(...ids){
  for(let i=1;i<ids.length;i++)doors.push([ids[i-1],ids[i]])
}

// 子午线向北，黄道向东。两座测时梯在钟楼相会。
bay(870,'晷针影厅','Gnomon Hall',49,9,3,2,3,'通道',['sunclock','needlework'],[[0,1],[0,2],[1,0],[1,1],[1,2]])
bay(871,'司历誊本室','Calendar Scriptorium',48,9,3,2,2,'战斗',['chart','scroll'],[[0,0],[0,1],[1,0]])
bay(872,'岁差校场','Precession Court',48,11,3,2,2,'通道',['sphere','armillary'],[[0,0],[0,1],[1,1]])
bay(873,'遗失的闰日','The Lost Leap Day',48,14,3,2,2,'宝箱',['seal','coffer'])
bay(874,'日食遮光室','Eclipse Shutters',49,16,3,2,2,'精英',['shutter','blackseal'],[[0,0],[1,0],[1,1]])
bay(875,'透镜研磨坊','Lens Grinders',50,14,3,2,2,'战斗',['wheel','mirror','crystal'])
bay(876,'碎星筛房','Stardust Sieve',51,16,3,2,3,'通道',['funnel','shards'],[[0,0],[0,1],[1,1],[1,2]])
bay(877,'铅线门廊','Plumb Line Porch',50,18,3,2,1,'通道',['chain'])
bay(878,'镜匠的黑匣','Lensmaker’s Black Box',48,17,3,2,2,'宝箱',['mirror','coffer'])
bay(879,'夜班交印处','Changing of the Seal',51,9,3,1,2,'通道',['seal'])
bay(880,'余烬壁龛','Cinder Niche',51,11,3,1,1,'通道',['brazier'])
bay(881,'七曜仪宫','Palace of the Seven Wanderers',50,12,3,4,2,'战斗',['armillary','telescope','meridian','chart'])
bay(882,'抄星人床榻','Star Copyist’s Cot',52,9,3,1,2,'休息',['bench'])
bay(883,'四分仪台','Quadrant Dais',53,14,3,1,2,'通道',['telescope','regulator'])
bay(884,'黄道嵌金廊','Gilded Ecliptic',52,14,3,1,3,'战斗',['meridian','sunclock'])
bay(885,'滴水定时庭','Drip Regulator',53,16,3,2,2,'通道',['hourglass','cistern'])
bay(886,'积雨长槽','Rain Trough',53,18,3,2,1,'通道',['gutter'])
bay(887,'子午线石道','Meridian Walk',52,11,3,3,1,'通道',['meridian'])
bay(888,'天象审判厅','Court of Omens',53,9,3,2,2,'精英',['throne','scroll','standard'])
bay(889,'丝弦量距台','Cord Measure',54,12,3,1,2,'通道',['needlework'])
bay(890,'望朔礼室','Syzygy Chapel',54,14,3,1,2,'祭坛',['phase','crescent'])
bay(891,'禁印星历','Forbidden Ephemeris',55,9,3,1,2,'宝箱',['scroll','seal'])
bay(892,'北极星梯','Pole Star Stair',55,11,4,2,1,'楼梯',['telescope'])
bay(893,'钟楼点名堂','Ringers’ Roll Call',55,12,4,2,2,'战斗',['bell','chart'])
bay(894,'冬至暖廊','Solstice Hearth',56,9,4,1,2,'通道',['hearth'])
bay(895,'观测员值宿间','Observer’s Lodge',55,14,4,2,1,'休息',['bench'])
bay(896,'余滴计数室','Last Drops',55,17,4,2,1,'战斗',['regulator'])
bay(897,'虹吸罐口','Siphon Mouth',55,18,4,2,1,'宝箱',['funnel'])
bay(898,'浮箭阶','Float Needle Stair',55,16,4,2,1,'楼梯',['hourglass'])
bay(899,'晨昏线门房','Twilight Gatehouse',55,15,4,2,1,'通道',['phase'])
route(92,870,880,887,892,931)
route(870,871,872,881,870)
route(881,875,874,877,909)
route(875,873)
route(874,878)
route(875,876,877)
route(876,885,898,899)
route(898,896,897)
route(896,935)
route(879,882,888,887,881,883,885,886,915)
route(888,891)
route(875,884,885)
route(887,889,890,883)
route(894,892,893,895,932)
landings.push([92,870,50],[881,875,50],[887,881,53],[888,887,53],
  [892,893,56],[893,895,56],[898,896,56],[898,899,56])

// 汞海在玻璃工坊下方一层。由东西两座石阶下去，沿秤盘或烟道返回。
bay(900,'锡汞收货台','Tin and Quicksilver',48,19,3,2,2,'通道',['cask','bucket'],[[0,1],[1,0],[1,1]])
bay(901,'丹砂分选坊','Cinnabar Sorters',48,21,3,2,2,'战斗',['mortar','kiln'],[[0,0],[0,1],[1,0]])
bay(902,'朱墨洗石间','Vermilion Wash',48,22,3,2,2,'通道',['basin'],[[0,1],[1,0],[1,1]])
bay(903,'冷封药柜','Cold Seal Cabinet',48,24,2,2,2,'宝箱',['bottles','coffer'])
bay(904,'无影银镜','The Shadowless Glass',48,27,2,2,2,'宝箱',['mirror','silverurn'])
bay(905,'坠银斜道','Silverfall Descent',50,21,3,1,3,'楼梯',['pipe'])
bay(906,'蒸汽引流管','Vapour Conduit',50,26,2,1,3,'通道',['pipe'])
bay(907,'汞海凝珠堂','Quicksilver Condenser',50,24,2,2,2,'通道',['funnel','basin'])
bay(908,'空心铅锤','The Hollow Weight',51,27,2,2,2,'精英',['chain','shards'])
bay(909,'打标磅房','Assay Scales',50,19,3,1,2,'通道',['regulator'])
bay(910,'熔炼师餐室','Smelters’ Refectory',51,20,3,2,3,'休息',['bench','banquet'],[[0,0],[0,1],[0,2],[1,0],[1,1]])
bay(911,'伏流石阶','Undercurrent Steps',52,22,3,1,2,'楼梯',['spillway'])
bay(912,'汲露井廊','Dew Well',51,19,3,2,1,'通道',['well'])
bay(913,'回流阀室','Reflux Valve',52,25,2,2,2,'通道',['wheel','pipe'],[[0,0],[1,0],[1,1]])
bay(914,'白雾避难所','White Mist Haven',53,27,2,1,2,'休息',['hearth'])
bay(915,'封瓶作坊','Bottle Sealers',53,19,3,2,3,'战斗',['bottles','waxpot'],[[0,0],[0,1],[0,2],[1,0]])
bay(916,'导热铜墙','The Copper Firewall',54,20,3,1,2,'通道',['kiln'])
bay(917,'静压天井','Pressure Court',52,22,2,3,3,'通道',['cistern','pump'],[[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]])
bay(918,'熏黑气孔','Soot Vent',54,27,2,1,2,'通道',['chimney'])
bay(919,'排空扳道','Bleed Lever',55,19,3,1,2,'通道',['winch'])
bay(920,'验毒灯廊','Test Flame',55,21,3,1,2,'精英',['lantern'])
bay(921,'秤盘底阶','Balance Stair',55,23,3,1,1,'楼梯',['chain'])
bay(922,'玻璃吹管房','Glassblower’s Hall',54,24,3,2,3,'战斗',['bellows','forge','bottles'],[[0,1],[0,2],[1,0],[1,1],[1,2]])
bay(923,'雨燕投递窗','Swift Post',56,19,3,1,2,'通道',['perch'])
bay(924,'退火间炉榻','Annealer’s Hearth',56,21,3,1,2,'休息',['kiln'])
bay(925,'琉璃风门','Glass Airlock',56,23,3,1,1,'通道',['shutter'])
bay(926,'薄壳陈列廊','Fragile Vessels',56,24,3,1,2,'通道',['bottles'])
bay(927,'不沉的砝码','The Unsinkable Weight',56,26,3,1,1,'宝箱',['coffer'])
bay(928,'验色暗室','Colour Assay',55,27,3,2,1,'战斗',['crystal'])
bay(929,'排烟石梯','Flue Stair',55,28,3,2,1,'楼梯',['pipe'])
route(909,900,901,902,905,909)
route(909,912,915,916,920,919,923,967)
route(905,910,915,919)
route(910,911,917,913,914,918,929,928,927)
route(905,907,906,908,914)
route(907,903)
route(906,904)
route(917,921,925,926,922,928)
route(920,924)
route(926,966)
landings.push([911,917,52],[902,905,22],[905,910,21],[910,915,20],[908,914,27],
  [929,928,56])

// 西门正对报时人，钟梁背后的唱诗席另有三处楼梯。
bay(930,'拒响的铜舌','The Silent Clapper',57,10,4,1,1,'宝箱',['bell'])
bay(931,'报时长座','Ringers’ Benches',57,11,4,1,3,'通道',['pew','bell'])
bay(932,'拨弦侧廊','Plucked Strings',57,14,4,1,2,'战斗',['harp'])
bay(933,'系铃人更衣室','Bell Keeper’s Vestry',57,9,4,3,2,'通道',['tattered','votive'],[[0,0],[1,0],[1,1],[2,0]])
bay(934,'惜声默祷堂','Chapel of Silence',58,11,4,1,2,'祭坛',['votive','censer'])
bay(935,'铸音礼堂','Casting Choir',57,15,4,3,3,'精英',['anvil','bell','forge'],[[0,1],[0,2],[1,0],[1,1],[2,1]])
bay(936,'砂范回廊','The Casting Mould',58,17,4,2,2,'战斗',['mortar','urn'])
bay(937,'晚祷西门','West Vesper Gate',59,9,4,2,2,'通道',['vespers','bell'],[[0,1],[1,0],[1,1]])
bay(938,'蜡绳结厅','Knotted Cords',59,11,4,2,1,'通道',['rope','waxpot'])
bay(939,'圣乐谱架','Psalm Stand',59,12,4,2,1,'通道',['scroll'])
bay(940,'悬钟大教堂','Cathedral of Suspended Bells',59,13,4,2,3,'战斗',['organ','stained','pew','censer'])
bay(941,'提梁索厅','Bell Yoke',60,15,4,2,3,'通道',['rigging'],[[0,1],[0,2],[1,0],[1,1]])
bay(942,'小钟祝圣室','Bell Consecration',60,17,4,2,2,'祭坛',['bell','font'],[[0,1],[1,0],[1,1]])
bay(943,'守默者小榻','Quiet Keeper’s Cell',61,9,4,1,2,'休息',['pew'])
bay(944,'唱经队入口','Cantors’ Gate',61,11,4,2,1,'通道',['vespers'])
bay(945,'咏叹升阶','Aria Steps',61,12,5,2,1,'楼梯',['organ'])
bay(946,'童声练歌厅','Treble Hall',61,13,5,2,2,'战斗',['harp','pew'])
bay(947,'葬礼灯室','Funeral Lanterns',62,9,4,1,2,'战斗',['lantern','candelabrum'])
bay(948,'安魂折阶','Requiem Stair',63,11,5,2,2,'楼梯',['urn'],[[0,0],[1,0],[1,1]])
bay(949,'共鸣木穹','Resonance Vault',63,13,5,2,2,'通道',['bell','organ'])
bay(950,'绞盘吊阶','Capstan Stair',62,15,5,2,2,'楼梯',['rigging'],[[0,0],[1,0],[1,1]])
bay(951,'沉默誓约箱','Vow of Silence',62,16,4,2,3,'宝箱',['coffer','seal'],[[0,0],[0,1],[0,2],[1,1],[1,2]])
bay(952,'送葬人花房','Mourner’s Roses',63,9,4,1,2,'通道',['rose','bower'])
bay(953,'花冠编织坊','Garland Weavers',64,9,4,2,2,'通道',['loom','bower'],[[0,0],[0,1],[1,1]])
bay(954,'挽歌阶','Elegy Stair',65,11,5,1,2,'楼梯',['harp'])
bay(955,'领唱者火塘','Precentor’s Hearth',65,14,5,1,2,'休息',['hearth'])
bay(956,'百叶音窗','Louvred Sound Chamber',64,15,5,1,2,'战斗',['shutter','stained'])
bay(957,'末次弥撒堂','Final Mass',64,17,5,1,2,'精英',['shrine','votive'])
bay(958,'折桂暗扉','Laurel Postern',65,13,5,2,2,'通道',['rose','vespers'],[[0,0],[1,0],[1,1]])
bay(959,'遗赠礼器库','Bequeathed Plate',65,16,5,2,3,'宝箱',['chalice','silverurn'],[[0,0],[0,1],[0,2],[1,1],[1,2]])
route(894,933,930)
route(933,937,938,934,931,932,935,936,968)
route(893,931)
route(934,939,940,935)
route(938,939,945,946,949,950,941,940)
route(941,942,951)
route(937,943,944,948,949,955,959)
route(943,947,952,953,954,958)
route(942,971)
route(949,956,957,983)
route(957,959)
landings.push([933,937,9],[931,934,11],[893,931,13],[939,940,59],[940,941,60],
  [945,946,62],[957,959,17])

// 穿过信鸽驿站，再沿风标追随候鸟至最高处。
bay(960,'拆信桌','Letter Opener',58,20,4,1,2,'通道',['scroll','chart'])
bay(961,'孵化窑','Brood Kiln',57,23,4,2,1,'祭坛',['nest','kiln'])
bay(962,'换羽温室','Moulting House',57,26,4,2,2,'战斗',['feather','nest'],[[0,0],[1,0],[1,1]])
bay(963,'雏鸟的指环','Nestling’s Ring',57,27,4,1,2,'宝箱',['nest'])
bay(964,'无主的家书','Unclaimed Letters',57,21,4,1,2,'宝箱',['scroll'])
bay(965,'南渡长廊','Southbound Passage',58,22,4,2,1,'通道',['chart'])
bay(966,'归航石阶','Homing Stair',57,24,4,2,1,'楼梯',['perch'])
bay(967,'信筒送递阶','Dispatch Stair',57,19,4,2,1,'楼梯',['scroll'])
bay(968,'雨燕驿站','Swift Exchange',59,19,4,1,3,'战斗',['perch','rookery'])
bay(969,'赤喉笼廊','Crimson Throats',57,25,4,3,1,'通道',['cage'])
bay(970,'猎鹰饲育院','Falconers’ Mews',58,26,4,2,3,'精英',['talon','cage','perch'],[[0,2],[1,0],[1,1],[1,2]])
bay(971,'断翼救护室','Wing Infirmary',60,19,4,1,2,'通道',['wing'])
bay(972,'养鸽人小屋','Dovecote Lodge',60,21,4,1,2,'休息',['bench'])
bay(973,'迁徙星图厅','Hall of Migration',59,23,4,2,2,'通道',['chart','sphere'])
bay(974,'引雁号角廊','Goose Call',60,25,4,1,3,'战斗',['horn','windsock'])
bay(975,'旧风标庭','Court of Weathercocks',61,19,4,2,2,'战斗',['vane','windsock'])
bay(976,'大雁编队台','Flight Muster',61,21,4,1,2,'通道',['rookery'])
bay(977,'飞羽风梯','Flight Feather Stair',61,22,5,2,4,'楼梯',['feather'],[[0,2],[1,0],[1,1],[1,2],[1,3]])
bay(978,'索网捕鸟场','Fowler’s Nets',61,25,4,2,3,'精英',['rope','cage'],[[0,0],[0,1],[0,2],[1,1],[1,2]])
bay(979,'霜羽小屋','Frostwing Shelter',63,26,5,2,2,'休息',['urn','feather'],[[0,0],[0,1],[1,0]])
bay(980,'霜痕排窗','Rime Windows',60,28,4,2,1,'通道',['rime'])
bay(981,'避风巢室','Sheltered Nest',63,24,5,1,2,'祭坛',['nest'])
bay(982,'山雀踏阶','Titmouse Steps',62,21,5,2,3,'楼梯',['perch'],[[0,0],[1,0],[1,1],[1,2]])
bay(983,'候鸟钟亭','Passage Bell',63,19,5,2,2,'休息',['bell','vane'])
bay(984,'放飞台','Release Platform',65,19,5,1,3,'通道',['bench','wing'])
bay(985,'断雁落阶','Straggler Stair',62,28,5,3,1,'楼梯',['feather'])
bay(986,'越冬高阶','Wintering Stair',65,22,6,1,2,'楼梯',['windsock'])
bay(987,'逆风起飞坪','Headwind Launch',64,24,5,2,3,'通道',['vane','wing'],[[0,1],[1,0],[1,1],[1,2]])
bay(988,'天际金环匣','Horizon Ring',66,22,6,1,5,'宝箱',['meridian','coffer'])
bay(989,'破晓云梯','Dawn Stair',65,27,6,2,2,'楼梯',['sunclock'],[[0,1],[1,0],[1,1]])
route(967,960,965,961,966,969,962,963)
route(960,964)
route(960,968,971,975,976,972,965)
route(965,973,969,970,974,973)
route(970,980,985,989,988,986,984,983,982,976)
route(973,977,982)
route(977,981,982)
route(974,978,980)
route(985,979,987)
landings.push([961,966,58],[966,969,58],[969,962,58],[960,968,20],
  [977,982,22],[981,982,63],[977,981,24],[983,984,19],[986,988,23],[987,979,64])

const shortcuts=[
  [879,92,'交印便门'],[899,895,'晨昏线门'],
  [913,907,'回流闸'],[925,924,'退火风门'],
  [937,39,'晚祷西门'],[958,949,'折桂暗扉'],
  [987,981,'归巢风门']
]
export const plan={rooms,doors,landings,halls:rooms.map(r=>r[0]),shortcuts,decor}

// Each workshop punches its own mark into the lintel. The same castings
// reappear at the scale of a room in the instruments and processional bells.
export function buildWing({layout,kit:k,m,put,drum,disc,cube,ring}){
  const gold=0xf8c676,bronze=0xad633c,ink=0x182541,pearl=0xddeafa,verdigris=0x487479
  const dusk=new T.Color(.84,.63,2.64),mist=new T.Color(.33,1.77,1.91)
  const fire=new T.Color(3.4,1.04,.25),dawn=new T.Color(2.6,.75,1.13)
  const quarter=PI/2
  const turn=rows=>new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),28)
  const globe=new T.SphereGeometry(1,16,10)
  const casting=turn([[.87,.11],[.58,.48],[.53,1.23],[0,1.36],[0,1.55],[.34,1.52],
    [.62,1.37],[.68,1.22],[.66,1.08],[.69,.56],[.77,.34],[.91,.18],[1,.13],[1,0],[.88,0],[.87,.11]])
  const swift=new T.Shape()
  swift.moveTo(0,.68)
  for(const s of [1,-1]){
    const wing=[[.11,.56],[.14,.38],[.54,.44],[.91,.29],[1.42,-.15],[.71,.083],
      [.37,.085],[.105,-.16],[.32,-.84],[0,-.47]]
    if(s<0)wing.reverse()
    for(const [x,y] of wing)swift.lineTo(s*x,y)
  }
  swift.closePath()
  const bird=new T.ExtrudeGeometry(swift,{depth:.043,bevelEnabled:false})
  const marks=[[k.sun,dusk,0,.41,.41],[k.garnet,mist,-.46,.22,.92],
    [casting,fire,-.32,.34,.41],[bird,dawn,0,.34,.53]]
  for(const {cell,other,x,z,nx,nz,angle,stair} of layout.arches){
    if(stair||!decor[cell.id]||!decor[other.id])continue
    for(const s of [1,-1]){
      const dest=s>0?other:cell
      if(dest.zone.type==='宝箱')continue
      const [mark,light,dy,w,h]=marks[Math.floor((dest.id-870)/30)]
      const yaw=angle+(s>0?0:PI),y=dest.h+6.56
      const seal=(g,mat,d,dy,w,h,b,c)=>put(g,mat,x-s*nx*d,y+dy,z-s*nz*d,w,h,b,c,yaw,0,0,25)
      seal(disc,m.plain,.49,0,.69,.69,1,ink)
      seal(k.dialRim,m.bronze,.54,0,.7,.7,.62,gold)
      seal(mark,m.glow,.64,dy,w,h,.084,light)
    }
  }

  // Free-standing equipment is centred on a joint between four bays.
  // Its entire footprint stays outside all four centre lines.
  function site(id,u,east,radius){
    const x=7.6*east,z=(1-u)*7.6,h=layout.zones.get(id).height
    if(radius)layout.block(x,z,radius,radius,8).layer=h
    return (g,mat,a,b,c,w,y,d,t,r=0,rx=0,rz=0)=>
      put(g,mat,x+a,h+b,z+c,w,y,d,t,r,rx,rz,32)
  }
  const ticks=join(Array.from({length:48},(_,i)=>cube.clone().scale(i%4?.012:.034,i%4?.05:.13,.03)
    .translate(0,.9,0).rotateZ(i*tau/48)))
  const zodiac=join(Array.from({length:12},(_,i)=>k.star.clone().scale(.042,.085,.29)
    .translate(0,.74,0).rotateZ(i*tau/12)))
  const hand=join([k.sunRay.clone().scale(.87,.62,.26),k.moon.clone().scale(.147,.147,.41).translate(-.19,0,0)])
  function dial(p,y,size,tilt){
    p(ring,m.bronze,0,y,0,size,size,2,gold,0,tilt)
    p(ticks,m.bronze,0,y,0,size,size,1,gold,0,tilt)
    p(zodiac,m.turn,0,y,0,size,size,1,pearl,0,tilt)
    p(hand,m.turn,0,y+.022,0,size*.69,size*.69,1,gold,0,tilt)
  }

  // Seven separate planets ride the tilted ecliptic. Two moving rings
  // use the castle's brass shader and need no per-frame scene updates.
  const sky=site(881,51.5,12.5,2.44)
  sky(k.plinth,m.edge,0,0,0,2.33,.3,2.33,ink)
  sky(drum,m.bronze,0,.44,0,2.21,.33,2.21,bronze)
  sky(disc,m.glass,0,.61,0,2.1,2.1,1,pearl,0,-quarter)
  dial(sky,.66,2.08,-quarter)
  sky(drum,m.bronze,0,5.05,0,.061,8.83,.061,gold)
  for(let j=0;j<3;j++)sky(ring,m.bronze,0,4.19,0,3.02,3.02,2.27,j?gold:verdigris,j*PI/3,j*.44)
  sky(globe,m.glow,0,4.19,0,.52,.52,.52,dusk)
  sky(k.ratchet,m.turn,0,4.19,0,2.21,2.21,1,bronze)
  for(let i=0;i<7;i++){
    const a=i*tau/7,r=.163+.04*(i%4)
    sky(globe,i%2?m.bronze:m.plain,3.02*cos(a),4.19+3.02*sin(a),0,r,r,r,i%2?gold:pearl)
  }
  for(const [id,u,e,s] of [[870,50,10,2.02],[887,53,11,1.45],[893,55.5,12.5,2.61],[949,63.5,13.5,2.66]]){
    const p=site(id,u,e)
    p(disc,m.plain,0,.014,0,s,s,1,ink,0,-quarter)
    dial(p,.055,s,-quarter)
    p(k.star,m.glow,0,.024,-s*.45,.083,.52,.03,dusk,0,-quarter)
  }

  // The condenser has an open throat. The liquid surface and the column
  // use the same flowing material, with a separate polished meniscus.
  const vessel=turn([[0,.63],[.38,.63],[.91,.78],[1,.94],[.93,1.19],[.61,1.58],
    [.38,1.63],[.32,1.77],[.17,1.77],[.16,1.23],[.48,1.09],[0,1]])
  for(const [id,u,e,r] of [[907,50.5,24.5,1.73],[917,53.5,23.5,1.91],[885,53.5,16.5,1.34]]){
    const p=site(id,u,e,r)
    p(k.plinth,m.edge,0,0,0,r,.21,r,ink)
    p(k.basin,m.edge,0,.2,0,r*.82,.86,r*.82,verdigris)
    p(disc,m.tide,0,.97,0,r*.83,r*.83,1,pearl,0,-quarter)
    p(vessel,m.bronze,0,6.18,0,r,1.84,r,bronze,0,PI)
    p(drum,m.bronze,0,7.53,0,.34,3.92,.34,verdigris)
    p(drum,m.tide,0,1.98,0,.128,2.14,.128,pearl)
    for(const y of [1.02,4.49])p(ring,m.bronze,0,y,0,r*.94,r*.94,2,gold,0,quarter)
    for(let i=0;i<6;i++){
      const a=tau*(i+.5)/6,x=cos(a)*r*.94,z=sin(a)*r*.94
      p(drum,m.bronze,x,2.77,z,.041,3.54,.041,gold)
      p(globe,m.glow,x,i%2?1.65:3.81,z,.12,.2,.12,mist)
    }
  }

  // The central bell hangs clear of the crossing. The paired bells
  // at the ends sit higher, with open mouths visible from the nave.
  function bell(p,x,z,y,r){
    p(casting,m.bronze,x,y,z,r,r,r,verdigris)
    p(drum,m.bronze,x,(9.58+y)/2,z,.062*r,9.58-y,.062*r,bronze)
    p(globe,m.glow,x,y-.13*r,z,.157*r,.26*r,.157*r,fire)
    for(const [lift,w] of [[.13,1],[.56,.697],[1.22,.693]]){
      p(ring,m.bronze,x,y+lift*r,z,w*r,w*r,1.57*r,gold,0,quarter)
    }
    for(let j=0;j<8;j++){
      const a=j*tau/8
      p(k.star,m.bronze,x+.69*r*sin(a),y+.852*r,z+.69*r*cos(a),.129*r,.244*r,r,gold,a)
    }
  }
  const nave=site(940,59.5,14)
  bell(nave,0,0,4.19,2.44)
  for(const s of [-1,1]){
    bell(nave,s*6.68,0,5.45,1.46)
    nave(cube,m.edge,0,8.48,1.43*s,21.37,.46,.37,ink)
    nave(cube,m.bronze,0,8.23,1.43*s,21.39,.048,.39,gold)
  }
  for(const [id,u,e] of [[931,57,12],[935,58,16],[942,61,17],[957,64,17.5],[983,63.5,19.5]]){
    bell(site(id,u,e),0,0,4.46,1.37)
  }

  // Brass swifts bank around a horizontal meridian. Each tail is forked,
  // so a flock reads from below as well as from the east stair.
  for(const [id,u,e,n] of [[973,59.5,23.5,9],[975,61.5,19.5,7],[968,59,20,5],[988,66,24,11]]){
    const p=site(id,u,e)
    if(id===973){
      p(drum,m.bronze,0,7.18,0,.049,4.72,.049,gold)
      p(globe,m.glass,0,5.32,0,1.25,1.25,1.25,pearl)
      dial(p,5.32,2.07,-1.06)
      p(ring,m.bronze,0,5.32,0,1.62,1.62,2,gold,1.16,.21)
    }
    for(let j=0;j<n;j++){
      const a=j*tau/n,h=4.17+.26*j,r=.38+.039*(j%4)
      const x=id===988?(j-5)*2.68:4.25*sin(a),z=(id===973||id===975?4.25:1.42)*cos(a)
      p(drum,m.bronze,x,(9.54+h)/2,z,.016,9.54-h,.016,bronze)
      p(bird,m.bronze,x,h,z,r,r,r,j%2?gold:pearl,-a-quarter,-1.1,.41*sin(a))
      p(globe,m.glow,x,h-.08,z,.049,.078,.049,dawn)
    }
  }
}
