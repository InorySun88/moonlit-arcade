// Measurements use the same grid as 03–13. x points east, u points north,
// level zero is street level. Keep room IDs stable for authored loot and bosses.
export const rooms=[],doors=[],halls=new Set(),district=[],fittings=[],latches=[]
export const sections=[
  ['归旗大道','Procession',0],['西营与马场','The Mews',9],['东院与剧场','Theatre',19],
  ['内城墙','Ramparts',78],['献酒渠','Libation vaults',68],['主塔 · 折剑楼','Sword Tower',270],
  ['时计塔 · 回音楼','Echo Tower',302]
]
let section=0
function room(id,x,u,w,d,h,name,en,type='通道',props=''){
  rooms[id]=[id,name,u,x+46,d,w,null,type,en,h]
  district[id]=section
  // A leading + denotes an outdoor display. Other fitted rooms are enclosed.
  if(props&&!props.startsWith('+'))halls.add(id)
  if(props)fittings[id]=props.replace(/^\+/,'').split(' ')
}
function link(...path){
  for(let i=1;i<path.length;i++)doors.push([path[i-1],path[i]])
}
function latch(a,b,name,en){
  link(a,b)
  latches.push({a,b,name,en,bit:1<<latches.length})
}

export const procession=[0,56,17,18,51,49,21,34,2,5,58,44,38,53,70,69,12,67,71,72,73,74,75,76,77,79,43]
room(0,0,0,1,1,0,'归旗门','Homecoming Gate','入口')
room(56,-1,1,3,2,0,'无主仪仗','Absent Host','事件')
room(48,-1,3,3,3,0,'收旗池','Banner Pool','事件')
room(52,-1,6,3,3,0,'铜面方阵','Bronze Masks','战斗')
room(34,-1,9,3,2,0,'合军歇所','Rally Shrine','休息')
room(2,-1,11,3,1,0,'交剑台','Sword Offering','祭坛','+spears')
room(5,0,12,1,2,0,'断桥','Broken Causeway','战斗')
room(58,0,14,1,1,0,'候骑灯龛','Vigil of the Rider','休息')
room(44,-1,15,3,4,0,'幽骑凯旋庭','The Rider’s Triumph','主Boss')
room(38,0,19,1,4,0,'鹰门长荫','Eagle Passage')
room(53,-1,23,3,2,0,'洗尘泉','Washing Spring','事件')
room(70,-2,25,5,3,0,'系缰中庭','Bridle Court','休息')
room(69,-1,28,3,2,0,'无马的仪仗','Empty Saddles','战斗','+salute')
room(12,-1,30,3,2,0,'白蔷薇坛','Ivory Rose','祭坛','+rose')
room(67,-1,32,3,2,0,'朝圣者歇所','Pilgrim’s Rest','休息')
for(const [i,name] of ['卸鞍','解剑','收缨','熄号','献杯','还旗','归名'].entries())
  room(71+i,-1,34+i,3,1,i+1,'圣阶 · '+name,'Votive Stair '+(i+1),'楼梯')
room(79,-2,41,5,1,7,'千烛庭','Thousand Candles')
room(43,0,42,1,1,7,'北扉 · 礼拜堂','Chapel Doors','连接')
link(...procession)
link(56,48,52)
// The Chapter II route controls these three apertures at physical crossings.
link(48,49)
link(26,158,40)

// The shield line ends at a parapet. Each wing opens its own way back
// into the formation, one bay before the turn into the shrine.
section=1
room(4,-3,2,2,2,0,'卸甲门','Armour Door','通道','shield salute')
room(14,-5,2,2,3,0,'白翎军械厅','Quill Armoury','战斗','armor spears')
room(3,-8,2,3,2,0,'三副空甲','Three Empty Suits','宝箱','armor coffer')
room(9,-8,4,2,2,0,'守衣人歇所','Custodian’s Rest','休息','hearth')
room(45,-11,4,3,3,0,'秘仪 · 鸦旗','Rite of Banners','隐藏Boss','tattered throne')
room(13,-11,2,3,2,0,'校尉私柜','Captain’s Cashbox','宝箱','lock coffer')
room(25,-6,4,1,3,0,'余烬院','Cinder Yard','战斗','+brazier')
room(6,-8,6,2,2,0,'封甲骑士','Steel Warden','精英','shield armor')
room(23,-10,7,2,2,0,'佩剑库','Sabre Vault','宝箱','spears seal')
room(54,-5,5,2,4,0,'裁旗所','Cutting Room','战斗','needlework loom')
room(10,-3,6,2,2,0,'穿针廊','Eye of the Needle','通道','torn dryer')
room(57,-3,4,2,2,0,'绣金箱','Gold Thread','宝箱','needlework coffer')
room(11,-3,8,2,2,0,'还甲便门','Armour Return','通道','salute')
room(15,-6,9,3,2,0,'焚旗庭','Court of Ash','战斗','+tattered brazier')
room(7,-8,8,2,3,0,'马场门道','Paddock Gate','战斗','hide chain')
room(30,-10,9,2,2,0,'军需官的遗书','Last Testament','事件','scroll command')
room(32,-3,10,2,2,0,'运酒廊','Wine Portico','通道','cask hook')
room(28,-10,11,2,2,0,'黑马厩','Black Stables','通道','hide rigging')
link(56,4,14,54,10,11,15,7,6,9,3,14)
link(3,13,45,9)
link(9,25,54,15)
link(6,23,30,7)
link(10,57)
link(30,28)
link(11,32,2)
link(11,34)
latch(11,52,'还甲门','Armour Gate')

section=2
room(17,2,2,2,1,0,'乐队侧门','Band Door','通道','horn')
room(18,4,2,2,3,0,'礼乐厅','Hall of Anthems','战斗','organ harp')
room(19,6,2,2,2,0,'静音室','Quiet Room','休息','pew')
room(55,8,2,2,2,0,'伤兵药箱','Surgeon’s Case','宝箱','bottles shelf')
room(8,6,4,3,2,0,'调弦庭','Tuning Court','战斗','+harp')
room(50,9,4,2,2,0,'银丝库','Silver Strings','宝箱','loom coffer')
room(16,4,5,2,3,0,'丧钟禁卫','Knell Guard','精英','bell shield')
room(51,2,3,2,2,0,'军饷房','Paymaster','宝箱','command seal')
room(49,2,5,2,3,0,'号手长房','Trumpeter’s Hall','战斗','horn pipe')
room(21,2,8,2,2,0,'止乐便门','Silent Postern','通道','bell')
room(22,4,8,2,3,0,'运琴长廊','Organ Passage','通道','davit harp')
room(24,6,6,2,3,0,'排箫作坊','Flue Makers','战斗','pipe bellows')
room(26,8,6,3,3,0,'执拍者','Conductor','精英','organ portrait')
room(40,8,9,3,2,0,'改写的乐谱','Revised Score','事件','scroll harp')
room(31,6,9,2,2,0,'抄谱桌','Music Copyists','战斗','shelf scroll')
room(33,2,10,2,2,0,'复调廊','Roundelay','通道','pipe')
room(27,8,11,3,2,0,'剧院门廊','Stage Door','战斗','gallery')
room(35,2,12,2,2,0,'红绳小院','Knotted Court','战斗','+trellis')
room(37,2,14,2,2,0,'观礼花房','Viewing Bower','通道','bower rose')
link(18,19,8,24,31,40,26,8)
link(33,22,16,18)
link(8,50,55,19)
link(22,31)
link(26,24)
link(21,33,35,37)
link(40,27)
latch(21,52,'止乐门','Silent Gate')

// The same vertical line at u=21 carries the freight vault, the Queen’s road
// and this walk. The two high landings point south to 01's reserved stations.
section=3
room(78,-2,21,5,1,4,'鹰门冠梁','Eagle Crown')
room(80,-7,21,5,1,4,'西翼垛道','West Battlement')
room(81,3,21,5,1,4,'东翼垛道','East Battlement')
room(82,-7,18,1,3,4,'断剑墙','Wall of Swords','通道','+spears')
room(83,7,18,1,3,4,'刻度墙','Wall of Hours','通道','+sunclock')
room(84,-7,16,1,2,4,'西墙灯室','West Watch','休息','hearth')
room(85,7,16,1,2,4,'东墙灯室','East Watch','休息','sunclock')
room(86,-7,14,1,2,4,'王冠镜门','Crown Mirror','连接')
room(87,7,14,1,2,4,'星钟镜门','Clock Mirror','连接')
room(88,-7,11,1,3,4,'随军旗道','Standard Walk','通道','+standard')
room(89,7,11,1,3,4,'风铃垛口','Wind Chimes','通道','+bell')
room(90,-7,9,1,2,4,'西烽台','West Beacon','休息')
room(91,7,9,1,2,4,'东烽台','East Beacon','休息')
room(92,-7,8,1,1,4,'断剑悬梯下','Sword Ladder','宝箱')
room(93,7,8,1,1,4,'星钟悬梯下','Clock Ladder','宝箱')
room(94,-7,7,1,1,6,'断剑悬梯上站','Sword Landing','连接')
room(95,7,7,1,1,6,'星钟悬梯上站','Clock Landing','连接')
room(96,-5,22,1,1,3,'降旗台阶','Lower Standards','楼梯')
room(97,5,22,1,1,3,'执铃台阶','Hand Bell','楼梯')
room(98,-5,23,1,1,2,'卸弦石阶','Loose Strings','楼梯')
room(99,5,23,1,1,2,'铜笛石阶','Bronze Flute','楼梯')
room(59,-5,24,1,1,1,'白翎梯','White Feather','楼梯')
room(60,5,24,1,1,1,'青翎梯','Blue Feather','楼梯')
room(61,-5,25,3,3,0,'西马桩','Western Post','战斗','+beast')
room(62,3,25,3,3,0,'东马桩','Eastern Post','休息','+font')
link(92,90,88,86,84,82,80,78,81,83,85,87,89,91,93)
link(80,96,98,59,61,70,62,60,99,97,81)

// The stables feed two circuits. Empty stalls open onto the racecourse;
// from the saddle roof the player can step onto the wall behind the banners.
section=1
room(100,-13,11,3,3,0,'点马厅','Muster of Horses','通道','hide chart')
room(101,-13,8,3,3,0,'饲料仓','Grain Store','通道','cask bucket')
room(102,-16,9,3,4,0,'钉蹄铁炉','Farrier’s Forge','战斗','forge anvil')
room(103,-18,9,2,2,0,'蹄印金匣','Hoofprint Cache','宝箱','seal')
room(104,-18,11,2,3,0,'冷铁槽','Quench Trough','通道','cistern anvil')
room(105,-16,13,3,2,0,'失蹄石道','Lame Horse Walk','通道','+fallen')
room(106,-13,14,3,3,0,'驯马师小屋','Groom’s Lodge','休息','hearth hide')
room(107,-10,13,2,2,0,'缰绳工坊','Bridle Makers','通道','rope loom')
room(108,-10,15,2,2,0,'空鞍歇马栏','Vacant Stall','宝箱','hide chain')
room(109,-8,18,1,1,4,'插羽口','Feather Gate')
room(110,-9,18,1,1,3,'踏瓦梯','Slate Steps','楼梯')
room(111,-10,18,1,1,2,'石槽梯','Manger Stair','楼梯')
room(112,-11,18,1,1,1,'架鞍坡','Saddle Ramp','楼梯')
room(113,-14,17,3,3,0,'卸鞍坪','Unsaddling Yard','通道','+rigging')
room(114,-16,15,2,3,0,'奔马闸口','Race Gate','战斗','+pennant')
room(115,-18,14,2,3,0,'盐砖库','Salt Licks','宝箱','saltvault')
room(116,-21,14,3,3,0,'白骨驿','Bone Post','事件','ossuary scroll')
room(117,-21,17,3,2,0,'西跑道','West Track','战斗','+barricade')
room(118,-21,19,3,3,0,'断矛看台','Broken Lance Stand','休息','+bench')
room(119,-18,19,4,3,0,'无骑赛场','Riderless Arena','精英','+dummy')
room(120,-16,18,2,1,0,'横木小门','Stable Wicket','通道','+barricade')
room(121,-24,19,3,3,0,'角斗士备战室','Lists Armoury','通道','salute armor')
room(122,-24,16,3,3,0,'护具间','Barding Room','战斗','shield hide')
room(123,-24,13,3,3,0,'旧骑士誓坛','Oath of the Old Guard','祭坛','shrine standard')
room(124,-23,11,2,2,0,'骑士长剑冢','Buried Longsword','宝箱','spears coffer')
room(125,-21,11,2,3,0,'末班换防所','Last Change','战斗','command')
room(126,-23,22,2,2,0,'伤马坡','Limping Ramp','楼梯','+torn')
room(127,-23,24,2,1,1,'冠羽阶','Plume Rise','楼梯')
room(128,-23,25,2,1,2,'落日望楼','Sunset Tower','通道','+vane')
room(129,-20,23,2,3,2,'观赛王厢','Royal Box','宝箱','throne portrait')
room(130,-21,25,1,1,2,'荣冠小桥','Crown Bridge')
room(131,-18,24,1,1,1,'骑士下阶','Rider’s Descent','楼梯')
room(132,-17,22,3,4,0,'终点旗庭','Finish Court','通道','+tattered')
room(133,-14,20,3,3,0,'裁判厅','Marshals','战斗','command hourglass')
room(134,-14,23,3,3,0,'奖金库','Purses','宝箱','coffer seal')
room(135,-11,23,3,3,0,'赛马碑庭','Race Memorial','事件','+tablet')
room(136,-8,25,3,2,0,'散场庭','Spectators’ Gate','通道','+arch')
room(137,-11,26,3,2,0,'守碑人歇所','Keeper of Names','休息','hearth scroll')
room(138,-11,28,3,2,0,'刻名坊','Letter Cutters','通道','rubbing tablet')
room(139,-14,26,3,2,0,'遗名石库','Stones of the Lost','宝箱','tablet coffer')
room(140,-14,28,3,2,0,'碑林','Fields of Stone','战斗','+tablet')
room(141,-14,30,2,2,0,'断碑房','Broken Epitaphs','通道','ruin')
room(142,-12,30,3,2,0,'擦印所','Rubbing Workshop','祭坛','rubbing scroll')
room(143,-9,30,2,2,0,'墨迹廊','Ink Gallery','通道','frame portrait')
room(144,-7,30,2,2,0,'封存军籍','Rolls of Honour','宝箱','shelf seal')
room(145,-5,30,2,2,0,'半掩的北门','North Wicket','通道','+standard')
room(146,-3,30,2,3,0,'入殓前廊','Shroud Portico','通道','urn')
room(147,-8,28,2,2,0,'烛泪房','Tallow Works','通道','waxpot candelabrum')
room(148,-6,28,2,2,0,'运蜡门','Wax Gate','通道','cask')
room(149,-8,23,2,2,0,'无冠马桩','Unmarked Hitch','宝箱','+beast')
link(28,100,101,102,104,105,106,113,112,111,110,109,82)
link(102,103)
link(28,107,108)
latch(108,106,'马厩栅','Stable Gate')
link(105,114,115,116,117,118,119,120,113)
link(118,121,122,123,124,125,116)
link(121,126,127,128,130,129,131,132,119)
link(132,134,135,136,61)
link(113,133,134)
link(135,149)
link(135,137,138,140,141,142,143,144,145,146)
link(140,139,134)
link(138,147,148,61)
latch(146,67,'送葬门','Burial Gate')

// At the opera house the public door leads to a sunken orchestra. A narrow
// fly gallery crosses above it, then descends behind the stage curtain.
section=2
room(36,11,11,3,3,0,'持扇侍卫','Fan Guard','精英','fan salute')
room(39,11,14,3,2,0,'演前歇所','Green Room','休息','bench portrait')
room(41,6,11,2,3,0,'散票窗','Ticket Window','战斗','shutter seal')
room(42,4,12,2,2,0,'掌灯坛','Lamplighter','祭坛','+lantern')
room(150,4,14,3,2,0,'白鸦园','Garden of Crows','通道','+trellis')
room(151,7,14,2,2,0,'倒影花井','Looking Glass Well','宝箱','+well')
room(152,9,13,2,3,0,'白蔷薇回廊','Rose Gallery','通道','rose gallery')
room(153,14,10,3,3,0,'候场大厅','Audience Hall','通道','candelabrum')
room(154,14,13,3,3,0,'纱幕工坊','Silk Curtain','战斗','loom dryer')
room(155,17,12,2,3,0,'补妆台','Dressing Table','宝箱','mirror shelf')
room(156,17,9,2,3,0,'镜框匠','Frame Makers','通道','frame mirror')
room(157,14,7,3,3,0,'售面间','Masks for Sale','事件','portrait shelf')
room(158,11,7,3,3,0,'空面人走廊','Nameless Masks','战斗','portrait armor')
room(159,11,5,3,2,0,'旧戏服库','Costumes','宝箱','torn coffer')
room(160,14,5,3,2,0,'乐班小灶','Company Kitchen','通道','hearth kettle')
room(161,17,6,2,3,0,'调香房','Perfumer','祭坛','censer bottles')
room(162,8,18,1,1,4,'戏台上口','Fly Door')
room(163,9,18,1,1,3,'挑帘梯','Curtain Step','楼梯')
room(164,10,18,1,1,2,'落幕梯','Fall of Silk','楼梯')
room(165,11,18,1,1,1,'登台梯','Stage Stair','楼梯')
room(166,12,16,3,4,0,'后台','Backstage','战斗','rigging harp')
room(167,15,17,2,2,0,'断弦舞台','Stringless Stage','通道','+organ')
room(168,17,17,1,2,-1,'乐池阶','Orchestra Steps','楼梯')
room(169,18,16,3,4,-2,'沉没乐池','Sunken Orchestra','精英','harp pipe')
room(170,19,13,2,3,-2,'弃谱室','Discarded Scores','宝箱','shelf scroll')
room(171,21,17,1,2,-1,'听众阶','Audience Stair','楼梯')
room(172,22,16,3,4,0,'终曲剧场','Finale','事件','+pew')
room(173,22,13,3,3,0,'彩绘门廊','Painted Porch','通道','stained')
room(174,22,10,3,3,0,'赞助者包厢','Patrons’ Box','宝箱','banquet coffer')
room(175,19,10,3,3,0,'静听厅','Listening Room','战斗','organ')
room(176,23,20,2,1,1,'提灯梯','Lamp Stair','楼梯')
room(177,23,21,2,2,2,'二层楼厅','Dress Circle','休息','+bench')
room(178,21,21,2,1,2,'音板','Sounding Board','通道','+shards')
room(179,21,18,1,3,2,'越池吊架','Fly Bridge')
room(180,18,18,3,1,2,'过场梁','Scene Beam')
room(181,16,18,2,1,2,'悬幕台','Fly Gallery','宝箱','+rigging')
room(182,16,19,1,1,1,'绞索阶','Rope Stair','楼梯')
room(183,15,20,2,2,0,'置景间','Scene Shop','通道','winch rigging')
room(184,12,20,3,2,0,'道具库','Prop Vault','宝箱','lock frame')
room(185,9,20,3,3,0,'乐师庭','Musicians’ Court','通道','+harp')
room(186,9,23,3,3,0,'捧月厢','Moon Box','休息','candelabrum')
room(187,12,23,3,3,0,'旧观众席','Old Stalls','战斗','pew')
room(188,15,23,2,3,0,'失声钟房','Voiceless Bell','宝箱','bell chain')
room(189,17,23,3,3,0,'空箱门厅','Hollow Case','通道','shelf lock')
room(47,20,23,3,3,0,'秘仪 · 谢幕','Rite of Oblivion','隐藏Boss','throne organ')
room(190,6,24,3,3,0,'退场长廊','Exit Gallery','通道','portrait')
room(191,7,27,3,2,0,'藤琴亭','Vine Harp','祭坛','+bower')
room(192,10,27,3,2,0,'余响厅','Resonance','战斗','bell pipe')
room(193,13,26,3,3,0,'歌者遗物','Singer’s Legacy','宝箱','portrait coffer')
room(194,7,29,2,3,0,'旧剧本馆','Librettos','通道','scroll')
room(195,5,29,2,3,0,'银幕书房','Silver Script','宝箱','shelf')
room(196,3,29,2,3,0,'祷歌廊','Litany','通道','pew')
room(197,2,30,1,3,0,'圣歌侧门','Choir Gate','通道','stained')
room(198,12,22,2,1,0,'巡台暗门','Prompt Door','通道','screen')
room(199,10,26,2,1,0,'乐师暗柜','Hidden Music','宝箱','harp')
link(35,42,41,27,36,39,166,165,164,163,162,83)
link(37,150,151,152,27)
link(36,153,154,155,156,157,158,159,160,161,156)
link(156,175,174,173,172,171,169,168,167,166)
link(169,170)
link(172,176,177,178,179,180,181,182,183,184,185,186)
link(166,184)
link(186,187,188,189,47)
link(184,198,187)
link(186,190,191,192,193,187)
link(186,199)
link(191,194,195,196,197)
latch(190,62,'散场门','Stage Gate')
latch(197,67,'圣歌门','Choir Gate')

// A freight spur from 03. The open well is three storeys deep. The press,
// blending floor and the ossuary have independent ways back to the barrel hall.
section=4
room(200,-2,12,1,1,-1,'斜桶梯','Rolling Stair','楼梯')
room(201,-2,13,1,1,-2,'小车坡','Handcart Ramp','楼梯')
room(202,-3,14,2,2,-3,'过磅房','Weigh House','通道','cask hook')
room(203,-3,16,2,2,-3,'军需桶库','Garrison Barrels','战斗','winevault cask')
room(204,-1,16,2,2,-3,'值夜间','Night Office','宝箱','shelf seal')
room(205,-2,18,1,2,-3,'井东栈道','East Walk')
room(29,-2,20,2,2,-3,'盏灯歇所','Cupbearer’s Rest','休息','chalice')
room(68,0,21,1,1,-3,'鹰门桥下 · 酒窖暗门','Cellar Postern','连接','cask')
room(206,-2,22,2,2,-3,'献杯间','Libations','祭坛','chalice thurible')
room(207,0,22,2,2,-3,'回车所','Turning Shed','战斗','wheel')
room(208,2,22,1,1,-3,'出货口','Outfeed')
room(209,2,23,1,1,-2,'放车阶','Freight Rise','楼梯')
room(210,2,24,1,1,-1,'卸车阶','Landing Stair','楼梯')
room(211,-5,16,2,2,-3,'绞桶间','Barrel Hoist','通道','winch rope')
room(212,-7,16,2,2,-3,'铜箍库','Copper Hoops','宝箱','cask coffer')
room(213,-6,18,1,3,-3,'井西栈道','West Walk')
room(214,-6,21,3,2,-3,'试味台','Tasting Bench','精英','+bottles')
room(215,-3,21,1,2,-3,'封蜡桥','Seal Bridge')
room(216,-8,19,2,2,-3,'巡井人卧室','Well Keeper','事件','hearth scroll')
room(217,-10,19,2,2,-3,'钥匙柜','Custody','宝箱','lock shelf')
room(218,-10,17,2,2,-3,'换酒券室','Wine Tokens','战斗','tablet')
room(219,-6,23,2,2,-3,'灌装台','Filling Bay','战斗','funnel bottles')
room(220,-4,23,1,1,-4,'接管梯','Intake Stair','楼梯')
room(221,-3,23,1,1,-5,'裂管阶','Cracked Conduit','楼梯')
room(222,-2,23,1,1,-6,'回流口','Backwash')
room(223,-2,21,1,2,-6,'非饮用渠','Waste Flume','通道','+spillway')
room(224,-2,18,1,3,-6,'洗瓶沟','Rinsing Pit','战斗','+basin')
room(225,-3,17,2,1,-6,'井底栈桥','Well Bridge')
room(226,-5,17,2,1,-6,'悬杯检修台','Chalice Walk','通道','+rigging')
room(227,-6,17,1,4,-6,'酵母渠','Yeast Run','通道','+gutter')
room(228,-6,21,3,2,-6,'压榨机房','Screw Press','战斗','press wheel')
room(229,-3,21,1,1,-6,'压榨桥','Press Bridge')
room(230,-8,20,2,2,-6,'废塞床','Spent Corks','宝箱','cask hook')
room(231,-8,17,2,3,-6,'泵房','Pump Room','精英','pump flywheel')
room(232,-8,15,2,2,-6,'清水池','Clean Cistern','休息','cistern')
room(233,-7,14,1,1,-5,'上水梯','Pump Stair','楼梯')
room(234,-7,13,1,1,-4,'蒸汽阶','Steam Stair','楼梯')
room(235,-7,11,2,2,-3,'抽水间','Draw Room','通道','bucket rope')
room(236,-5,11,2,3,-3,'药酒库','Medicinal Wines','宝箱','bottles winevault')
room(237,-9,11,2,3,-3,'煮酒间','Boilers','战斗','kettle hearth')
room(238,-11,11,2,2,-3,'盐商小室','Salt Merchant','宝箱','saltvault')
room(239,-11,13,2,2,-3,'分杯室','Rations','通道','chalice')
room(240,-11,15,2,2,-3,'调酒坛','Blending Altar','祭坛','funnel')
room(241,-4,14,1,2,-3,'送药口','Dispensary','通道','shutter')
room(242,-4,15,2,2,-6,'混酒池','Mixing Vat','精英','cistern cask')
room(243,-6,15,2,2,-6,'陈酿库','Reserve Wines','宝箱','winevault')
room(244,-1,17,2,2,-6,'褪色的配方','Faded Recipe','事件','scroll bottles')
room(245,-1,19,2,2,-6,'军医室','Triage','休息','bottles bench')
room(246,1,19,1,1,-7,'血痕石阶','Bloodstains','楼梯')
room(247,2,19,1,1,-8,'覆布梯','Veiled Stair','楼梯')
room(248,3,18,2,3,-9,'抬棺房','Pallbearers','战斗','ossuary')
room(249,1,16,4,2,-9,'停灵室','Laying Out','通道','candelabrum urn')
room(250,-1,16,2,2,-9,'验名房','Name Register','宝箱','shelf seal')
room(251,-3,16,2,2,-9,'葬酒坛','Burial Wine','祭坛','silverurn')
room(252,-5,16,2,2,-9,'悬杯之南','South Lip','通道','+gargoyle')
room(253,-7,16,2,2,-9,'骨灰回廊','Ashes','战斗','urn rib')
room(254,-7,18,2,3,-9,'井底骨室','Bone Gallery','通道','+ossuary')
room(255,-5,21,3,2,-9,'杯底祭堂','Under the Chalice','休息','pew chalice')
room(46,-8,21,3,3,-9,'秘仪 · 第三杯','Rite of the Third Cup','隐藏Boss','throne ossuary')
room(63,-10,21,2,2,-9,'守夜人遗弓','Vigil Bow','宝箱','reliquary')
room(256,-10,18,3,3,-9,'马骨窖','Horse Bones','精英','rib beast')
room(257,-2,21,2,2,-9,'裹尸间','Shrouds','战斗','loom')
room(258,0,21,2,2,-9,'褪色灵旗','Faded Pennons','事件','torn scroll')
room(259,2,21,3,2,-9,'出殓前室','Wake','通道','pew')
room(260,-2,18,1,3,-9,'杯下独木桥','Last Plank')
room(261,-5,23,2,2,-9,'封杯金库','Sealed Reserve','宝箱','blackseal')
room(262,-3,23,2,2,-9,'封杯人小屋','Sealer’s Hut','战斗','waxpot')
room(263,-1,23,1,1,-8,'涂蜡阶','Wax Stair','楼梯')
room(264,0,23,1,1,-7,'石棉梯','Shale Stair','楼梯')
room(265,1,23,2,2,-6,'收蜡房','Wax Store','宝箱','waxpot')
room(266,1,21,2,2,-6,'送药廊','Medicine Walk','战斗','bottles')
room(267,-1,21,2,2,-6,'称药室','Apothecary','通道','shelf')
room(268,3,21,1,1,-5,'提壶阶','Pitcher Step','楼梯')
room(269,4,21,1,1,-4,'铜管梯','Copper Stair','楼梯')
room(64,5,21,2,2,-3,'添灯室','Lamplighters','通道','lantern')
room(65,5,23,2,2,-3,'夜班钱柜','Night Wages','宝箱','lock coffer')
room(66,3,22,2,2,-3,'旧货站','Old Depot','战斗','wheel cask')
link(32,200,201,202,203,205,29,68)
link(29,206,207,208,209,210,70)
link(203,204)
link(203,211,212,213,214,215,29)
link(213,216,217,218,240,239,238,237,235,236,241,202)
link(214,219,220,221,222,223,224,225,226,227,228,229,223)
link(228,230,231,232,233,234,235)
link(231,227)
link(232,243,242,226)
link(224,244,245,267,223)
link(245,246,247,248,249,250,251,252,253,254,46,255,257,258,259,248)
link(251,260,257)
link(254,256,63,46)
link(255,261,262,263,264,265,266,267)
link(266,268,269,64,65,66,208)

// The lower towers sit directly against the two existing south thresholds.
// Mirror travel never sets either rear latch or either ladder.
section=5
room(270,-62,149,1,1,0,'王冠镜室','Crown Glass','连接')
room(271,-63,150,3,2,0,'折剑礼堂','Hall of Broken Swords','休息','spears')
room(272,-63,152,3,2,0,'封剑庭','Sword Court','通道','+standard')
room(273,-63,154,3,2,0,'御前守卫','Chamber Guard','战斗','+armor')
room(274,-63,156,3,1,0,'南门哨房','South Guardroom','通道','shield')
room(20,-62,157,1,1,0,'主塔南扉','Keep Postern','连接')
room(275,-66,150,3,2,0,'佩剑礼堂','Investiture','通道','salute portrait')
room(276,-69,150,3,2,0,'烧剑炉','Crucible','战斗','forge bellows')
room(277,-69,148,3,2,0,'熔金匣','Reforged Gold','宝箱','coffer')
room(278,-69,152,3,2,0,'刀匠的居所','Swordsmith','事件','anvil hearth')
room(279,-69,154,2,3,0,'剑模室','Sword Moulds','宝箱','lock')
room(280,-66,153,1,1,1,'砥石阶','Whetstone','楼梯')
room(281,-65,153,1,1,2,'碎剑阶','Shard Stair','楼梯')
room(282,-64,153,1,1,3,'执剑阶','Bearer Stair','楼梯')
room(283,-63,153,3,1,3,'斩首梁','Execution Beam')
room(284,-60,152,2,2,3,'监刑台','Executioner','精英','+tattered')
room(285,-60,154,2,2,3,'遗诏匣','Last Decree','宝箱','seal')
room(286,-58,152,1,1,2,'宣判台阶','Judgement','楼梯')
room(287,-57,152,1,1,1,'沉默台阶','Silence','楼梯')
room(288,-56,151,2,3,0,'赦免堂','Pardon','休息','stained')
room(289,-56,149,2,2,0,'断罪堂','Conviction','战斗','cage')
room(290,-58,149,2,2,0,'判官的桌案','Judge’s Table','宝箱','scroll')
room(291,-60,149,2,3,0,'候宣长廊','Petitions','通道','portrait')
room(292,-56,154,2,2,0,'吊刑绞盘','Gibbet','战斗','winch')
room(293,-58,154,2,2,0,'断头匣','Fallen Crown','宝箱','crown')
room(294,-58,156,2,1,0,'王命祭坛','Royal Writ','祭坛','tablet')
room(295,-60,154,2,3,0,'镣铐室','Shackles','通道','chain')
room(296,-66,155,2,2,0,'弃甲牢','Prison of Steel','精英','cage armor')
room(297,-64,155,1,2,0,'探监室','Visitors','通道','shutter')
room(298,-67,155,1,2,0,'沉剑井','Sword Well','通道','+well')
room(299,-67,154,1,1,-1,'弃剑梯','Discarded Steel','楼梯')
room(300,-67,153,1,1,-2,'无名剑冢','Nameless Swords','通道','spears')
room(301,-67,151,2,2,-2,'剑冢旁的长匣','Graveside Cache','宝箱','reliquary')
link(270,271,272,273,274,20)
link(271,275,276,278,280,281,282,283,284,286,287,288,289,290,291,271)
link(276,277)
link(284,285)
link(288,292,293,294,295,273)
link(278,279,298,296,297,274)
link(298,299,300,301)

section=6
room(302,50,116,1,1,0,'星钟镜室','Clock Glass','连接')
room(303,49,117,3,2,0,'回音楼下','Hall of Echoes','休息','bell')
room(304,49,119,3,2,0,'铜摆庭','Pendulum Court','通道','+sunclock')
room(305,49,121,3,2,0,'停摆卫队','Silent Watch','战斗','+regulator')
room(306,49,123,3,1,0,'校时哨房','Dial House','通道','chart')
room(1,50,124,1,1,0,'时计塔南扉','Clock Postern','连接')
room(307,47,117,1,2,0,'七时亭','Seventh Hour','通道','hourglass')
room(308,45,117,2,2,0,'锻钟工坊','Bell Foundry','战斗','kiln bell')
room(309,43,117,2,2,0,'失蜡模室','Lost Wax','宝箱','waxpot')
room(310,43,119,2,2,0,'钟师的笔记','Bellmaker’s Notes','事件','scroll')
room(311,43,121,2,2,0,'试音廊','Sound Trial','通道','pipe')
room(312,45,121,2,2,0,'余震禁卫','Resounding Guard','精英','shield')
room(313,47,121,2,2,0,'小钟室','Small Bells','宝箱','bell')
room(314,45,120,1,1,-1,'鸣管一级','Chime Step','楼梯','pipe')
room(315,45,119,1,1,-2,'风管二级','Duct Step','楼梯','pipe')
room(316,45,117,2,2,-2,'钟腹','Belly of the Bell','战斗','bell')
room(317,47,117,1,2,-2,'钟舌桥','Clapper','通道','chain')
room(318,48,117,2,2,-2,'听风室','Listening Cell','宝箱','harp')
room(319,50,117,2,2,-2,'沉钟祭坛','Sunken Bells','祭坛','vespers')
room(320,52,117,1,1,-1,'放声阶','Release','楼梯','pipe')
room(321,53,116,2,2,0,'钟锤室','Hammers','通道','anvil')
room(322,52,118,3,2,0,'校针间','Hand Adjustment','战斗','regulator wheel')
room(323,55,118,2,2,0,'听漏间','Water Clock','休息','spring')
room(324,55,116,2,2,0,'星沙匣','Sands of Time','宝箱','hourglass')
room(325,55,120,2,2,0,'星盘门廊','Astrolabe','通道','armillary')
room(326,55,122,2,2,0,'北辰小室','Polaris','宝箱','telescope')
room(327,53,122,2,2,0,'倒转刻度','Retrograde','战斗','wheel')
room(328,52,122,1,1,1,'短针阶','Hour Hand','楼梯')
room(329,51,122,1,1,2,'长针阶','Minute Hand','楼梯')
room(330,49,122,2,1,2,'双针相逢','Midnight')
room(331,49,120,1,2,2,'逆转长梁','Reversal')
room(332,47,119,2,2,2,'月相仪','Moon Phases','精英','+phase')
room(333,46,119,1,2,2,'残月匣','Waning Moon','宝箱','crescent')
room(334,48,118,1,1,1,'落星梯','Falling Star','楼梯')
room(335,48,116,1,2,0,'报时布告','Time Sheet','通道','tablet')
link(302,303,304,305,306,1)
link(335,307,308,309,310,311,312,313,305)
link(312,314,315,316,317,318,319,320,321,322,303)
link(322,323,325,326,327,328,329,330,331,332,333)
link(321,324,323)
link(332,334,335,303)

section=3
room(336,-8,7,1,1,6,'银针归镜','Needle Mirror','连接')
room(337,8,7,1,1,6,'西风归镜','West Wind Mirror','连接')
link(336,94)
link(337,95)

export const avenueGates=[
  {room:0,u:0,v:46,nx:0,nz:1,to:0,dest:56,back:[56,46]},
  {room:43,u:42,v:46,nx:0,nz:-1,to:2,dest:1,back:[43,46]},
  {room:20,u:157,v:-16,nx:0,nz:-1,to:10,dest:0,back:[158,-16],name:'主塔下层',en:'Lower Keep'},
  {room:1,u:124,v:96,nx:0,nz:-1,to:11,dest:0,back:[125,96],name:'时计塔下层',en:'Lower Clock Tower'},
  {room:68,u:21,v:46,nx:1,nz:0,to:0,dest:534,back:[78,47],name:'酒窖南段',en:'South cellar'},
  {room:94,u:7,v:39,nx:0,nz:1,to:0,dest:508,back:[63,39],high:true,name:'外墙 · 主塔悬梯',en:'Outer Wall · Keep ladder'},
  {room:95,u:7,v:53,nx:0,nz:1,to:0,dest:502,back:[63,53],high:true,name:'外墙 · 时计塔悬梯',en:'Outer Wall · Clock ladder'}
]

// Both the crown and the carved base stand behind the playable gate.
export function towerSite(layout,west){
  const {x,z}=layout.ports.find(p=>p.room===(west?20:1)).cell
  return {x,z:z-(west?52.4:44.4),threshold:z-3.8,focus:west?744:452,summit:west?1008:556}
}

// Centre the single door of an enclosed room. Only the central promenade
// opens across its full width. Each latch shares one edge with its collision.
export const landings=doors.map(([i,j])=>{
  const [,,u,v,w,d]=rooms[i],[,,a,b,c,e]=rooms[j]
  const mid=(x,len,y,n)=>Math.floor((Math.max(x,y)+Math.min(x+len,y+n)-1)/2)
  return [i,j,u+w===a||a+c===u?mid(v,d,b,e)-46:mid(u,w,a,c)]
})
export const towers=[
  {area:10,side:-1,door:20,origin:86,landing:270,foot:92,top:94,host:21,cell:13,bit:64,rope:256,name:'折剑楼',en:'Sword Tower'},
  {area:11,side:1,door:1,origin:87,landing:302,foot:93,top:95,host:26,cell:70,bit:128,rope:512,name:'回音楼',en:'Echo Tower'}
]
export function installAvenue(zones,arches,block){
  const tile=n=>zones.get(n).cells[0]
  for(const z of zones.values()){
    z.district=district[z.id]
    z.inside=halls.has(z.id)
    z.center=z.cells[Math.floor(z.w/2)*z.d+Math.floor(z.d/2)]
    if(z.type==='休息'||!z.id)z.shrine=z.id===67?z.cells[1]:z.center
  }
  const seals=latches.map(l=>{
    const edge=arches.find(({cell,other})=>cell.id===l.a&&other.id===l.b||cell.id===l.b&&other.id===l.a)
    const {cell,other,x,z,nx,h}=edge
    const trigger=cell.id===l.a?cell:other
    const gate={...l,edge,trigger,back:cell===trigger?other:cell,open:false}
    edge.gate=gate
    Object.assign(block(x,z,nx?.24:2.5,nx?2.5:.24,5),{gate,layer:h})
    return gate
  })
  const ladders=towers.map(g=>({foot:tile(g.foot),trigger:tile(g.top),name:g.side<0?'断剑悬梯':'星钟悬梯',bit:g.rope,open:false}))
  const mirrors=towers.map((g,i)=>{
    const origin=tile(g.origin),landing=tile(g.landing),lock=tile(g.door)
    const post={...g,origin,landing,lock,high:tile(336+i),ladder:ladders[i],open:false}
    for(const z of zones.values())if(z.district===5+i)z.outpost=post
    origin.mirror={to:1,end:landing,name:g.name,en:g.en,yaw:0}
    landing.mirror={to:1,end:origin,name:origin.zone.name,en:origin.zone.en,yaw:0}
    lock.bolt=post
    post.high.returnMirror=post
    return post
  })
  return {seals,ladders,mirrors,devices:[...seals,...ladders,...mirrors]}
}

// The lower door and the high return have no shared state. Arriving through
// a mirror is never an implicit unlock, even if the other side is in memory.
export function connectTower(map,post){
  const chapel=post.base!=null
  const low=chapel?map.zones.get(post.low).cells.find(t=>t.cell===post.door):map.ports.find(p=>p.to===1).cell
  const high=map.zones.get(post.host).cells.find(t=>t.cell===post.cell)
  post.trigger=low
  post.returnCell=high
  if(chapel)map.chapelPost=post
  else map.avenuePost=post
  low.bolt=post
  high.mirror={to:chapel?2:1,end:post.high,name:post.ladder.name+'上站',en:post.high.zone.en,yaw:(chapel?-post.side:post.side)*Math.PI/2}
}
