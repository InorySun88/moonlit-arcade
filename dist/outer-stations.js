// Room key → paving, then objects with zero-based zone.cells index and outward edge.
// C is a freestanding piece at the NE corner shared by four level paving bays.
export const stations={
  0: 'eclipse eagle3N eagle3N votive1E votive2W standard2N', // 月门前厅
  1: 'sun votive0E votive0W shrine1W censer2E', // 烛火祭坛
  3: 'eclipse ruin0E fallen0W standard1E brazier1W ruin2W fallen2E standard3N', // 断柱长廊
  4: 'moon command2W salute0S salute1E salute4W salute5N salute5E', // 拱顶卫兵厅
  5: 'runner armor2W spears5E standard0W spears1E standard4W', // 双层卫兵厅
  6: 'star armillary2E lantern0S lantern2S scroll1N', // 东侧旋梯
  7: 'crescent phase0E phase0W pipe1E pipe1W feather2E pipe3W pipe3E phase4W phase4E', // 月光长廊
  8: 'eclipse lock0E lock0W winch1E winch1W chalice2E eagle2W', // 内城大门
  9: 'moon fracture0N lantern0S standard0S', // 断阶平台
  11: 'runner votive0S pew0N pew1N pew2N pew3N', // 祷告侧厅
  12: 'star coffer3N shelf0W chart1E shelf2W', // 西翼藏室
  13: 'moon reliquary0W lock0W votive0W', // 墙龛密匣
  14: 'sun sunclock3E ruin0W spears1S', // 斜阶中庭
  15: 'runner lantern0S chain3E candelabrum2W lantern1E', // 悬灯回廊
  16: 'sun portcullis3N shield0W torch1S shield2W', // 内墙门厅
  17: 'runner shield0W spears5N chart4W shield1S', // 东翼守卫厅
  18: 'moon hearth0E stool2E kettle1W', // 篝火小憩
  19: 'lotus screen1S mirror5N loom2E fan3W', // 折扇密室
  22: 'moon telescope3E flagstone0W brazier2N', // 西翼露台
  23: 'sun spears2W dummy1E shield5N spears3E', // 折返战厅
  24: 'star chart1S shelf2W telescope0W shelf2W', // 西楼上室
  25: 'eclipse armor2W armor2W shield5N standard4W armor0S armor0S', // 王卫高厅
  26: 'eclipse crescent5E eagle0W chalice6N crescent8E eagle1S', // 月弧中庭
  27: 'path tablet1S torch4W pew5E tablet2W pew1E tablet4N', // 双层石廊
  28: 'runner pew3N hearth1S harp2W pew3E', // 静谧休息室
  29: 'lotus portrait0W frame3N votive2W frame1S frame3E', // 残画侧厅
  30: 'moon well5E winch0W basin2E well3N', // 三层月井
  31: 'path davit1W davit0W', // 高架石桥
  33: 'runner crown3W standard5N candelabrum0W crown5E candelabrum2E standard3N', // 领主前高厅
  34: 'lotus organ1S chalice3W armor8E armor8E organ2E chalice7N candelabrum0S candelabrum5E', // 东翼大殿
  35: 'gust vane0S pipe3E shield2N', // 捕风门卫
  36: 'path eagle4N eagle4N spears1E chalice0S spears3E', // 北翼横厅
  37: 'eclipse winch1N chain3S lantern2N', // 中央阶梯井
  38: 'gust vane1E pennant0S chain1N', // 东塔横桥
  39: 'star sphere1S pew4W pew0W hearth3E sphere5E', // 穹顶休息厅
  40: 'moon basin1W chain0S phase2E', // 月井上廊
  42: 'lotus rose0E ruin0N urn0S', // 断园望台
  43: 'runner throne0E crown1E chalice1E', // 绯月王座
  44: 'eclipse seal0E lock1W tablet0W', // 秘仪·封印
  45: 'moon mirror1W frame0E candelabrum0S', // 秘仪·镜影
  46: 'star hourglass0E reliquary0W censer0S', // 秘仪·遗忘
  47: 'path fallen0S rose1S urn2S', // 废园残阶
  48: 'feather eagle1N arrow0E lantern2N', // 西塔折阶
  49: 'drop chalice1E arrow1S torch0N', // 东塔折阶
  50: 'star telescope5E chart0S sphere3W telescope4N', // 西塔三层厅
  51: 'moon sphere0S hourglass5N telescope2S sphere4N coffer2E', // 东塔三层厅
  54: 'path ruin0E shield0S torch0W fallen1E', // 西侧旧城墙
  55: 'star telescope0W vane0W flagstone0W', // 西侧瞭望台
  56: 'path pennant0S shield0W lantern0S', // 西侧外廊
  57: 'sun barricade0W winch1W brazier0E', // 城墙下段
  82: 'runner tent0E kettle0S spears0E', // 卫兵厅营地
  83: 'lotus crown0E harp0W mirror0E', // 绯月别殿
  84: 'moon shield0S pinnacle0S standard0S', // 银垛檐台
  85: 'path gutter1S anvil2N lantern1N', // 锡瓦道
  86: 'feather crown2E feather1S vane1N', // 冠羽檐
  87: 'feather eagle1S cage3W flagstone5N eagle2S', // 角鸦角楼
  88: 'gust nest2N eagle1S feather3N', // 石鸦巢
  89: 'path ruin2W fallen2W feather1E chain1S', // 断羽落阶
  90: 'moon votive1S reliquary0W lantern1N', // 密烛甬道
  91: 'eclipse sunclock1S crescent3W pennant5E sunclock2S', // 迎月坪
  92: 'path scroll0N shield2S torch0W', // 曲门槛
  93: 'drop well1W bucket0S chain1N winch0S', // 露井沿
  94: 'drop gutter2E beast9W basin8E gutter0W beast5E basin11E gutter1S gargoyle1C gargoyle6C', // 龙涎槽
  95: 'sun fang0S beast7N brazier4W fang1S beast5E', // 双牙柱
  96: 'drop bottles4N cask2S lantern0W bottles5N', // 瓶阶
  97: 'gust pipe0W vane3W pennant1W', // 风切口
  98: 'gust alcove0N votive1S pew0W', // 背风龛
  99: 'gust alcove0S urn1S torch0N urn1S', // 避风耳洞
  100: 'moon crescent3N hearth2S pennant5N crescent0S', // 半月息亭
  101: 'path barricade4W chain11E lantern1S barricade8W chain6W lantern10W barricade0W coffer2C coffer6C', // 潜行壁
  102: 'star pinnacle1E shield6W vane5E pinnacle3E shield7E', // 飞檐下
  103: 'moon lantern0S arch2S chain1S', // 藏灯桥
  104: 'drop winch0N rope2S bucket1N cask2S', // 汲绳石梁
  105: 'drop well0W rope3N gutter2W', // 井口连台
  106: 'sun fang5E barricade0S spears3N fang2S', // 牙石夹院
  107: 'runner spears5E shield0W chalice2E spears6E', // 咽门石道
  108: 'lotus banquet6N standard0S candelabrum3E banquet2W standard5E candelabrum0C', // 夜宴前庭
  109: 'eclipse crescent0W crown13N votive14W crescent3E crown4W votive16N crescent2S crown9N', // 亏月门坪
  110: 'moon lock2E crescent3N torch5E lock0S', // 扣月阶
  111: 'path censer0S hearth2S lantern1S', // 烟灯廊
  112: 'star thurible1N urn0S candelabrum1E urn0S', // 空香炉
  113: 'drop standard3S chalice0N rose1S', // 血纹栏台
  114: 'drop basin1E gutter4N lantern5E basin0S', // 小滴台
  115: 'runner chalice1S bottles8W standard5E chalice2W bottles9N standard0W', // 长杯夹道
  116: 'path frame0N chain3N pennant1N', // 侧影横梁
  117: 'moon portrait0W frame10W lantern7E portrait4W frame2W lantern6W portrait1S frame8C', // 贴墙暗道
  118: 'star lock3N coffer0S torch1N', // 夹层秘门
  119: 'runner loom0E standard7W lantern3E loom5E standard6E', // 帷后栈廊
  120: 'path chimney2N ruin0N brazier3N fallen0N', // 烟阶侧口
  121: 'lotus rose5W basin4E candelabrum7N rose1S basin6N candelabrum9N bower0C', // 猩红斜庭
  122: 'runner window3E chalice4W mirror1E window2W', // 红窗后室
  123: 'drop pump1S gutter10W winch7E pump2W gutter11N winch0W pump3E cistern8C', // 抽水廊
  124: 'eclipse bell7N chain2S votive0W bell8N chain5E', // 血铃龛
  125: 'runner rope0W bell3W standard1W', // 绛绳梁
  126: 'path anvil2E forge0W spears1S', // 寒砧道
  127: 'path arrow0S shield3S torch1S torch1S', // 门东踏道
  128: 'gust lock2N eagle1S vane3N', // 西锁鞍
  129: 'feather feather0W eagle2W pennant0E', // 鸦羽门侧
  130: 'feather beast3E spears13N shield0S beast11E spears8W shield15E beast1S spears2S shield14N eagle2C eagle9C', // 尖喙堡
  131: 'runner spears0S seal3N armor1S', // 封蜡武库
  132: 'path ruin5N barricade1S torch2W ruin3E fallen5N fallen3E', // 松动的垛口
  133: 'gust hook1S chain5N pennant2E hook4N', // 弯钩阶
  134: 'sun forge2E anvil6N bucket8N forge1S anvil3W bellows4C', // 落雪兵炉
  135: 'path anvil0S brazier5S chimney2S anvil1S', // 煤灰梁
  136: 'runner shield3N dummy0S spears1E', // 盾架仓
  137: 'path portcullis0W lantern5N spears2S portcullis1S', // 退岗侧门
  138: 'feather fang11E spears12N beast2S fang15N spears17E beast4S fang6W spears3S beast5S fang14N fang1C fang9C', // 狼牙巷
  139: 'feather ruin0S eagle20N feather21W ruin3S eagle12E feather24N ruin5S eagle4S feather2S ruin7N eagle13W feather8N fallen0S fallen3S wing5C wing9C fallen16C ruin18C', // 折翼庭
  140: 'runner loom7N feather0S stool3E loom4W feather1S needlework0C', // 缝羽侧廊
  141: 'path hide10W cask1E bench4W hide6W cask8W bench2W hide0S', // 兽皮坊
  142: 'gust ruin3E flagstone4W brazier5E ruin0W fallen3E fallen0W', // 风化槛
  143: 'moon tablet0S shield14E votive3S tablet11N shield1S votive2S tablet4S shield10W', // 旧誓碑
  144: 'feather feather5N ruin3S standard0W feather6N ruin7N fallen3S fallen7N', // 断翼柱
  145: 'runner hide0W loom21N pennant11W hide10E loom2S pennant15W hide7W loom18N pennant3S dryer3C needlework4C', // 羽毯晒庭
  146: 'gust pipe1E eagle6W vane3E pipe7E eagle0S', // 鸦哨口
  147: 'gust vane1S pipe17N pennant9W vane8E pipe15W pennant2S vane3W pipe0W pennant5E vane6W vane3C vane13C', // 风洞桥
  148: 'feather censer16N feather17W hearth1S censer20N feather4E hearth18N censer21N feather2S hearth0W censer11W pew11C pew14C brazier1C', // 烟羽厅
  149: 'feather rib6W cage5S hook9N rib2S cage11E hook0S rib3S cage0C cage4C', // 鸟骨廊
  150: 'moon well3E crystal8W basin15E well0S crystal13N basin7E well1S crystal14N basin0W crystal1C', // 薄冰井台
  151: 'path crystal0S torch1S feather0N torch1S', // 凝霜阶
  152: 'gust alcove9N pew0S vane4W alcove3E pew1E vane2W', // 背风夹巷
  153: 'path chart0W spears12W lantern7E chart4W spears8W lantern2W chart6W spears10W', // 换哨暗廊
  154: 'moon tablet1E hourglass0W torch1S', // 司夜碑
  155: 'runner rope1S feather19N chain12W rope7E feather2S chain3S rope17N feather4W chain11E rope15E feather18N rigging0C', // 索羽长厅
  156: 'gust sphere2N vane17N pipe18N sphere21N vane5E pipe6W sphere23N vane19N pipe20N sphere8W vane1S pipe7E vane10C vane12C', // 捕风环庭
  157: 'path tent0W telescope5N spears1S tent2S', // 哨房
  158: 'moon telescope0N lantern5S pennant2N telescope1N', // 雾眼桥
  159: 'feather nest2S cage12N coffer15E nest0S cage3S coffer1S nest8W cage11E coffer13N perch1C perch8C', // 藏鸦巢
  160: 'runner window0N hide1N loom0S', // 披风窗
  161: 'gust organ0W pipe10W chain5E organ6W pipe2W chain4W organ8W', // 鸣管夹层
  162: 'path arrow0N vane2S lantern1N', // 单行飞檐
  163: 'feather feather4S nest15N standard0S feather18N nest2S standard14E feather1S nest5W standard9E feather16N nest17N perch0C perch3C', // 雀羽前庭
  164: 'path alcove2N pew0E bucket1W pew0E cask1W', // 避雨龛
  165: 'gust vane0W sphere19N organ12W vane3S sphere11E organ4W vane8W sphere16W organ1S vane2S sphere7E windsock1C', // 试风室
  166: 'moon mirror0N shutter5S chain2N mirror1N lantern3S lantern4N', // 盲眼梁
  167: 'path rigging0S winch7S hook11N rigging5S winch2S hook1S rope6S winch4S hook15E', // 索影厅
  168: 'gust bellows19N vane3S pipe23N bellows0W vane25N pipe13E bellows9W vane24N pipe8E bellows14W vane18E pipe26E windsock2C windsock15C', // 风袋门楼
  169: 'moon rime0W crystal5N coffer2W rime4W', // 霜封钥库
  170: 'path shield1E arrow13E tablet6W shield5E arrow9E tablet3E shield7E arrow11E', // 西墙内侧
  171: 'feather feather1S vane11N chain3S feather6W vane2S chain4S feather7N', // 翅尖坡
  172: 'gust feather6N spears5E lantern0W feather7N spears8N', // 立羽阶
  173: 'path gutter0W beast7N fang4W gutter3E beast2W', // 抓痕瓦沟
  174: 'gust well9E tent0S winch11N well2S tent14E winch5W well1S tent3S bucket0C', // 风口井棚
  175: 'gust pipe1S bellows6N vane8E pipe2S bellows0W', // 通风楼
  176: 'path rope12N ruin1E hook6W rope13N ruin5E hook9E rigging2W ruin3E', // 石索梁
  177: 'moon window9W pinnacle2S crystal14N window8E pinnacle12W crystal6W window1S pinnacle5E lantern1C lantern9C', // 琉璃斜脊
  178: 'gust portcullis1E pipe4N shield3E portcullis2W', // 西风关
  179: 'runner hearth0S feather13N pew8E hearth2S feather6W pew1S hearth9W feather11E pew8E pew1S kettle3C', // 羽林小憩
  180: 'feather ruin2N vane0E tablet1W fallen2N', // 折脊尽头
  181: 'feather cage0W nest10W hide1E cage11N nest0S hide10N cage11E perch0S perch11E', // 驯鸦室
  182: 'gust pipe1E rib2W brazier3E', // 骨哨烟台
  183: 'feather hook0S coffer3N eagle1S', // 鹰钩秘匣
  184: 'moon horn8N pew1S organ4W horn7E pew0W organ2W stool6W stool3E', // 俯听室
  185: 'path ruin2W crystal9N lantern6W ruin1E crystal4W lantern8W fallen0S fallen8N', // 破墙罅
  186: 'path barricade3E shield4W fang6N barricade7E shield2S', // 交扣垛
  187: 'drop crystal0S gutter7N basin4W crystal3E gutter2W', // 冰滴阶
  188: 'feather eagle3N dummy5N spears1S eagle4N', // 猎翼台
  189: 'path chart0N lock7S shield3N chart5N lock1N scroll6N lantern2S lantern5S', // 稽查栈道
  190: 'gust fang13E eagle0S chain10N fang2S eagle4S chain8N fang7W eagle1S pennant9N pennant12N', // 鸦爪石栈
  191: 'path fallen0S rib15N pennant7E ruin8W rib1S pennant13N torch5W torch10E', // 风蚀岩廊
  192: 'moon votive10N crystal2E shrine3W votive11N crystal1S shrine5E votive6W', // 霜烛暗堂
  193: 'path crystal0W fallen0N torch1S torch1S', // 岩隙
  194: 'feather cage2E chain14E feather6W cage0S chain5E feather11E cage13N chain3W', // 倒挂鸦笼
  195: 'moon chain0S crystal6S lantern3S chain1S lantern1N lantern5N', // 暗涧桥
  196: 'path feather4N arrow1S ruin5N feather2W fallen5N cask1E', // 旧羽梯
  197: 'gust well1W pipe3W vane2W', // 换气井
  198: 'star ruin1E crystal6E pennant3E ruin2E fallen1E shelf2W cask3W shelf4W cask5W lantern5E', // 裂石上层
  199: 'gust corbel4S pipe10N brazier1S corbel14E pipe12N brazier2S corbel0W pipe5W cask13N cask9E', // 食风石室
  200: 'path rib6N feather1S spears8N rib7N feather5E', // 翼骨梯
  201: 'gust pinnacle0W vane9N rope2S pinnacle6N vane1S rope3S lantern7N lantern8N', // 外挑檐
  202: 'feather corbel2E eagle3W feather8N corbel5E eagle0S', // 石鹫喙
  203: 'moon eagle1S crescent14N nest8W eagle11E crescent13N perch8W', // 食月鸟台
  204: 'gust horn7N bell13N chain3S horn9N bell11N chain8N horn5S bell6E pennant2S pennant4S', // 回声栈
  205: 'gust pipe2W vane1S sphere5N pipe4W', // 风洞上层
  206: 'path hook11E chain6W fang2S hook9N chain4S fang1S hook3S', // 钩爪东梁
  207: 'feather feather0S wing15N vane3S feather12N wing1S vane2S feather8W wing7E vane11E pennant13N pennant14N', // 振翼廊
  208: 'gust harp4N rope3S bench6N harp5N rope7N rigging2C stool1S', // 弦索台
  209: 'path ruin5W flagstone9N vane2S ruin1S flagstone3S vane6N fallen1S fallen5W', // 板岩飞崖
  210: 'sun brazier3E chimney21N tent4W brazier15E chimney23E tent12W brazier1S chimney11E tent19E brazier0S chimney2S tent8W kindling16W kindling22N kettle0C stool1C', // 松烟火坞
  211: 'path ruin1S fang8N chain3W ruin2S fang5E fallen2S', // 撕裂阶
  212: 'feather wing10N crystal14N feather2S wing12N crystal11N feather13N wing5W crystal9E', // 雪翅坪
  213: 'gust wing5W feather9N pennant2S wing1S feather3S pennant6N', // 叠羽天桥
  214: 'feather nest3E throne17N cage4W nest15E throne1S cage7E nest11E throne19E cage12W nest0S throne2S perch2C perch14C', // 高栖厅
  215: 'gust pipe2S crystal13N corbel11E pipe4W crystal3S corbel7E pipe14N crystal15N corbel8W', // 霜喉庭
  216: 'moon window9N feather2S mirror11N window0W feather10N mirror5E window3W', // 石羽窗
  217: 'gust horn4W pipe7N pennant1S horn2S pipe5N', // 尖啸梁
  218: 'feather eagle3E nest17N wing4W eagle15E nest7E wing19E eagle12W nest18N wing8W eagle19N perch17N perch18N', // 鸦栖壁
  219: 'path crystal1S feather14N arrow6W crystal8E feather2S arrow5E crystal11E feather13N', // 薄霜梯
  220: 'runner hearth12N nest18N pew2S hearth21N nest0W pew4E hearth19N nest23N pew22N hearth3S nest5S pew11E perch18N perch5S kindling19W', // 归巢壁炉
  221: 'gust pipe0W organ20N winch13W pipe7S organ3W winch18W pipe2E organ17N winch1S pipe12E', // 五喙风喉
  222: 'gust vane0N horn6S rope3N vane1N', // 仰风梁
  223: 'moon tablet2S armor12N pew3W tablet11E armor1S pew5E tablet6W armor9W', // 看守人遗台
  224: 'path tattered7N ruin1E barricade2W tattered3E ruin4W fallen1E fallen4W', // 破旗阶
  225: 'feather feather0W crystal19N lantern15W feather3S crystal9E lantern10W feather1S crystal2S lantern14E feather16N crystal18N', // 寒羽回廊
  226: 'gust ruin7E rope4N pennant1S ruin2S rope5N fallen7E fallen2S', // 露台断梁
  227: 'path rose2S barricade12N torch3W rose8E barricade14N torch1S rose5E barricade6W', // 枯枝外垒
  228: 'path ruin6N arrow2E gutter8N ruin0S arrow3W fallen6N fallen0S', // 剥蚀梯
  229: 'moon shrine0W corbel21N wing14W shrine3E corbel13E wing4W shrine9W corbel1S wing2S shrine18N', // 鸦面圣所
  230: 'star pinnacle7E phase4W chain1S pinnacle5N phase2S', // 虚空脊
  231: 'gust vane0S ruin17N pipe11W vane10E ruin2S pipe3S vane1S ruin14N fallen17N fallen2S fallen14N', // 狂风尽头
  232: 'star nest9N telescope2S eagle11N nest3W telescope10N eagle5E nest1S', // 无月高巢
  233: 'moon coffer3W wing2E reliquary8N coffer6W wing0S', // 乌银秘库
  234: 'gust organ5E seal0S hourglass10N organ6W seal8E hourglass11E organ1S', // 失声阁
  235: 'moon bell2S chain5N shutter7E bell3S chain6N', // 无声梁
  236: 'path pipe15N ruin4S harp18N pipe0W ruin2S harp14E pipe16N ruin17N harp19N pipe3S ruin5W fallen4S fallen2S fallen17N fallen5W', // 断笛回转
  237: 'moon crescent0W ruin11N lantern8W crescent2S ruin4W lantern7E crescent10N fallen4W fallen11N', // 月影断垣
  238: 'gust corbel2E horn14E pipe6W corbel0S horn5E pipe11E corbel13N horn1S', // 鸟喙侧喉
  239: 'path talon1S bellows7E gutter4W talon2S', // 锯齿风道
  240: 'feather wing10N signal14N arrow2S wing12N signal0W arrow11N wing13N signal9E', // 雁行梁
  241: 'gust pipe6W bellows11N hook2S pipe4S bellows9N hook0S pipe1S', // 风管背道
  242: 'moon window3E lantern16N vane15E window0S lantern8W vane7E window11E lantern19E vane12W window17N lantern18N', // 雾孔露台
  243: 'star sphere0S arrow11N chain5E sphere6W arrow1S chain3W sphere8E', // 倒旋阶
  244: 'path buttress8N pinnacle7E torch10N buttress2S pinnacle9N torch11N buttress4W', // 斜插扶壁
  245: 'moon bell8W seal3E chain19N bell1S seal11E chain16N bell12W seal7E chain15E bell17N seal18N', // 哑钟高台
  246: 'path window5E crystal0S arrow10N window6W crystal8E arrow11E window1S', // 漏光梯
  247: 'feather feather0S tablet19N wing3S feather16N tablet10W wing1S feather2S tablet4S wing14E feather17N tablet18N', // 石羽内廊
  248: 'gust shrine6N vane2E sphere8N shrine3W vane5E', // 风眼祭台
  249: 'feather corbel3W ruin14N horn2E corbel9W ruin8E horn6W corbel12W ruin1S fallen14N fallen8E fallen1S', // 裂喙脊
  250: 'moon brazier4E eagle19N lantern30E brazier0S eagle27N lantern11E brazier25E eagle5W lantern3S brazier1S eagle12W lantern28N kindling5S kettle5C pew12C kindling25N', // 鸦灯炉
  251: 'gust vane2S arrow10N rope3W vane8E arrow0W rope5E vane11N', // 返风梯
  252: 'star seal12N votive3E reliquary15N seal1S votive4W reliquary13N seal14N votive2S reliquary8W', // 蜡封亭
  253: 'path buttress4W spears7N hook1S buttress2S spears5N', // 骨钉横梁
  254: 'star telescope3E pinnacle12N arrow15E telescope1S pinnacle7E arrow11E telescope8W pinnacle2S arrow13N', // 望门瓦道
  255: 'path shield1S ruin7N tablet2W shield5E ruin4W fallen7N fallen4W', // 旧西壁
  256: 'gust arrow4N wing1E brazier2W arrow3E', // 捷足回台
  257: 'runner tablet0W rubbing4W volute3E tablet2W', // 拓印室
  258: 'path alcove5E lantern0S buttress4N alcove1S', // 低檐洞
  259: 'sun kiln1S shutter1N bucket1S', // 煤窑背门
  260: 'path chimney22N chain2E brazier9W chimney14E chain3W brazier8E chimney15W chain23N brazier1S chimney5E chain6W brazier11E', // 悬烟筒
  261: 'moon harp0W pew15N standard3S harp12N pew1S standard2S harp14N pew0S pew15N pew1S pew0S', // 弦歌上廊
  262: 'feather buttress7E wing4N feather1S buttress2S wing5N', // 鸟骨飞梁
  263: 'gust window1S vane15N cage12W window3S vane2S cage11E window13N vane14N cage8W', // 风栖窗
  264: 'path crystal4N pinnacle0S gutter5N crystal1S', // 雪下檐
  265: 'gust pipe3W signal11N rope2S pipe6W signal5E rope1S pipe8E', // 风洞栈道
  266: 'runner feather9E throne0S harp16N feather19E throne2S harp10W feather14E throne3S harp5W feather17N throne18N', // 紫羽厅
  267: 'star sphere1S vane6N shield8E sphere2S vane3W', // 回旋壁
  268: 'moon organ3S harp6N organ7N', // 唱窗
  269: 'feather feather0W armor8N lock2S feather3W armor5E', // 铁羽卫所
  270: 'gust vane2E coffer12N chart11E vane3W coffer5E chart8E vane1S coffer6W', // 风眼暗室
  271: 'feather crown1S wing6N chain8E crown3W wing5E', // 倒悬羽冠
  272: 'moon shutter9N mirror2E votive11N shutter0S mirror10N votive6W shutter5E', // 剪影楼
  273: 'path shutter0W arrow5E chain2W shutter3E', // 剪影密阶
  274: 'feather wing2E eagle1N vane1S', // 展翅台
  275: 'gust barricade1S vane4N pennant0W barricade3E', // 斜挡风墙
  276: 'gust vane0N sphere7N horn3N vane5N sphere1N', // 风眼天路
  277: 'feather feather8W lantern3E wing10N feather1S lantern9N wing11N feather2S', // 垂羽亭
  278: 'moon window0N phase8S lantern4N window2N phase6N', // 镂空廊
  279: 'eclipse crescent0S portcullis8N tablet2S crescent6W portcullis7N', // 负月门
  280: 'path antler0N beast5N pinnacle2N antler1N', // 鹿角肋
  281: 'star telescope0W chart11N pennant8W telescope2S chart3E pennant1S telescope9N', // 瞰桥台
  282: 'feather arch1N wing2S lantern0N', // 西尖券
  283: 'moon phase0S arch8N standard2S phase6N arch1S', // 月下回廊
  284: 'star shield2N chain9N sphere5N shield0N chain7N sphere3N', // 银钉跨廊
  285: 'moon hook8W crescent3E vane0W hook11N crescent2S vane9N hook1S', // 月钩台
  286: 'drop basin0N rope6S chain3N basin5N', // 流珠弧
  287: 'runner banquet0S bottles21N crystal7S banquet13W bottles2S crystal3S banquet17E bottles1S crystal12E banquet18N', // 霜酒凉亭
  288: 'path crystal7N arrow2E pinnacle3W crystal8N arrow1S', // 雪脊阶
  289: 'gust vane2W shield1E feather5N vane3E', // 高风墙
  290: 'feather fang1E eagle9E shield4W fang3E eagle5E shield7E', // 鸦爪壁
  291: 'gust shutter1S vane7N pipe2W shutter3E vane4W', // 透风墙
  292: 'gust pipe10N arrow0S bellows5E pipe6W arrow11N bellows1S pipe2S', // 导风廊
  293: 'path wing3W ruin5N arrow1S wing0S', // 折羽前阶
  294: 'gust organ1E pipe3E pew1S', // 低管横厅
  295: 'moon shutter1S mirror11N lantern6W shutter5E mirror2S lantern3W shutter8E', // 半盲阁
  296: 'path scroll7N arrow2E feather3W scroll8N arrow1S', // 扭花梯
  297: 'feather eagle0W armor7E spears9N eagle2S armor4W spears1S eagle3E', // 鸦顶碉室
  298: 'drop gutter2E hook10N arrow3W gutter8E hook5E arrow11E gutter0S', // 檐沟阶
  299: 'path tent2S cask6N rope0S tent8E cask3W', // 油布棚
  300: 'path arrow6N flagstone2E brazier8N arrow3W flagstone1S', // 短坡
  301: 'path shutter2W lantern1S arrow5N shutter3E', // 隐梯后檐
  302: 'moon crescent2E phase12W pennant11E crescent0S phase6W pennant5E crescent8E phase14E', // 垂月步道
  303: 'star crystal0S telescope19N sphere4S crystal15W telescope2S sphere17N crystal3S telescope14E sphere5W crystal10W telescope18N', // 晶霜眺台
  304: 'star window0N chain9N phase4N window2N chain7N phase1N', // 悬窗廊
  305: 'drop basin0W crystal19N rose12W basin3E crystal11E rose4W basin16W crystal1S rose7E basin17N crystal18N', // 银露庭
  306: 'moon wing3E rib7N bat4W wing5E rib1S', // 月蝠翼肋
  307: 'path pinnacle1S rib3S vane2S', // 人字檐
  308: 'moon window0N ruin0S shutter0N', // 缺口棂
  309: 'drop gutter1S window9N basin1S', // 琉璃水道
  310: 'drop gutter3E bottles4N arrow1S gutter7E bottles5N', // 酒色流阶
  311: 'moon well0S arch9N chain4W well3E arch2W chain5E', // 窄拱井
  312: 'drop gutter4N basin0S arrow3E gutter2W', // 沥水梯
  313: 'drop basin8W standard3E fang10N basin1S standard4W fang7E basin11N', // 血线石台
  314: 'path ruin5E arrow3W bucket1S ruin7N arrow8E', // 半截梯
  315: 'drop pump2S basin6N gutter0S pump5E basin3W', // 凝露管房
  316: 'path bucket0N cask1N rope0S', // 溢水埠
  317: 'drop well1S tent1N chain1E', // 井棚横阶
  318: 'runner arch5E bottles12W seal1S arch16N bottles17E seal6W arch0S bottles4S seal13N arch12N', // 酒渍拱门
  319: 'drop gutter0S pump22N basin8E gutter14W pump2S basin4S gutter1S pump3S basin18N gutter20N', // 溢流口
  320: 'drop basin7N chain13N chalice3S basin9N chain11N chalice8N basin10N chain12N', // 滴血堤
  321: 'path cask15W winch9E rope1S cask23N winch0W rope3S cask14E winch20N rope22N cask24E', // 空桶栈道
  322: 'path wheel9E cask5W arrow2S wheel12N cask14E arrow1S wheel3S cask11N', // 圆箍阶
  323: 'drop cask1S shelf26N coffer22W cask9S shelf10W coffer3S cask16W shelf0W coffer25N cask3E shelf16N coffer22N', // 斜桶库
  324: 'path gutter8N barricade15N bucket3S gutter13N barricade10N bucket9N gutter11N barricade12N bucket14N', // 渣沟桥
  325: 'sun waxpot12W seal3E votive27N waxpot0W seal15E votive20W waxpot4W seal16W votive25N waxpot1S seal2S votive11E', // 黑蜡炉
  326: 'drop press9E rose10W cask1S press12N rose14E cask3S press5W rose0S', // 血藤榨间
  327: 'path hook0S winch27N chain14W hook8E winch18E chain24W hook2S winch1S chain3S hook9W winch19W chain23N', // 钳口庭
  328: 'drop bottles9N basin0W pump5E bottles6W basin1S pump2W', // 灌装槽
  329: 'drop press0W cask31N winch26W press4S cask16W winch15E press18E cask28N winch6W press19W cask9N winch3S', // 压榨厅
  330: 'moon basin7E shutter16W lantern0S basin19E shutter8W lantern11E basin15E shutter2S lantern17N basin4W shutter12W', // 盲滴台
  331: 'runner cask2S shelf20E seal9W cask3W shelf15W seal6W cask12W shelf17E seal2E', // 尘封桶库
  332: 'path winch5N bucket9N cask2S winch6N bucket8N cask1S', // 提桶台
  333: 'path rib0W chain7N press3S rib5N chain1N rib1S rib6N', // 承重梁
  334: 'sun shield2E chalice23N ruin22E shield3S chalice13W fallen25N shield7E chalice17E ruin26E shield18W chalice1S fallen3W', // 失血棱堡
  335: 'path fallen1S cask23N arrow12W fallen11E cask3S arrow20N ruin2S cask4W arrow7E ruin8W cask15E arrow16W', // 腐木梯
  336: 'drop ruin14N gutter6E fang17N fallen1S gutter19N fang3S fallen16N gutter18N fang20N ruin0W gutter2S', // 血潮缺墙
  337: 'drop gutter1N rope4S bucket2N', // 低潮梁
  338: 'runner seal5E coffer6W bottles8E seal2S coffer3W', // 酒封密藏
  339: 'eclipse chalice0S crown15N tablet3S chalice12W crown1S tablet2S chalice7E crown4W tablet8W', // 旧王之杯
  340: 'path cask13N arrow2S winch3W cask8E arrow14N winch9W cask1S arrow5E', // 回桶阶
  341: 'drop well0W bottles23N basin4S well18W bottles2S basin20N well11E bottles12W basin3S well5E bottles17E basin19N', // 瓶底天井
  342: 'path wheel11E portcullis6N chain2S wheel4S portcullis9N chain7N wheel8N', // 铁环隘
  343: 'sun votive0S standard27N rose14W votive3S standard18E rose24N votive1S standard2S rose19W votive23N standard25N rose26N', // 蜡炬露台
  344: 'path rope9N winch2E tent11N rope3W winch10N tent1S rope5E', // 栓绳楼
  345: 'drop tent4W gutter3S hook10N tent8W gutter1S hook7E tent2S', // 油布斜檐
  346: 'path press9E rib5N chain2S press7N rib5W chain9N', // 压梁
  347: 'sun basin0S anvil24N bucket4S basin20W anvil2S bucket10W basin22N anvil3S bucket9E basin15W anvil19E bucket21N mortar10C mortar16C', // 石臼台
  348: 'drop gargoyle14N chalice0S basin5E gargoyle9W chalice1S basin11E gargoyle12W chalice6W', // 吞液室
  349: 'path wheel4W pump7N chain1S wheel2S pump5N', // 螺钉廊
  350: 'drop cask3E gutter21N bucket4W cask15E gutter23E bucket12W cask1S gutter7E bucket19E cask2S gutter8W bucket16W', // 洗桶沟
  351: 'path bench4S fallen12N anvil1S bench17E fallen14N anvil2S bench0W ruin13N anvil15N bench17N', // 裂板工坊
  352: 'path anvil0N rib2N barricade1N', // 交钉梁
  353: 'moon damp9W cask2E crystal0S damp14E cask8E crystal12W damp6W cask1S', // 霉斑暗室
  354: 'drop coffer5E wheel0S bottles3W coffer4N', // 银箍匣
  355: 'path cask1S shelf15N shutter3S cask13N shelf4W shutter11E cask0W shelf14N shutter15E', // 架桶背道
  356: 'path winch23N chain4S cask3E winch25N chain14W cask27N winch26N chain0S cask8E winch18E chain19W cask2S', // 垫木高架
  357: 'sun brazier6W bucket11N lantern2S brazier4S bucket9N lantern0S brazier1S', // 松脂梁
  358: 'drop votive7E seal0W basin9N votive2S seal11E basin1S votive10N', // 滴蜡亭
  359: 'drop gutter1S arch18N crystal11E gutter6W arch17E crystal12W gutter2S arch0W crystal3W gutter5E arch8E', // 溢水涵洞
  360: 'gust pipe7N forge0S wheel4W pipe3E forge6N', // 排气架
  361: 'sun forge8W window3S bottles10N kiln0S window4W bottles7E kiln1S', // 杂色砖窑
  362: 'path hide2E tent12N gutter11E hide3W tent8E gutter14E hide0S tent6W', // 雨披尾巷
  363: 'path barricade0S rope4N lantern2W', // 短板横桥
  364: 'drop bottles9N shelf0W cask5E bottles6W shelf1S cask2W', // 瓶廊
  365: 'moon chalice4W urn11N votive2S chalice8W urn3E votive0S chalice9N urn11N urn3E', // 小杯台
  366: 'runner lock6E cask23N seal7W lock18E cask0S seal15W lock25N cask2E seal10E lock22E cask24N seal0W', // 锁酒厅
  367: 'drop bottles0S banquet5S bucket8N bottles3S banquet1S bucket4S bottles11E bucket8N', // 分酒栈
  368: 'drop pump5N pipe0W standard1S pump3E', // 猩红管座
  369: 'moon chalice3W tablet23N basin12W chalice2S tablet11E basin18W chalice17E tablet6W basin15W chalice1S tablet5E basin14E', // 酒盏壁
  370: 'path window3E shutter2W lantern2N', // 横穿小窗
  371: 'drop well3S chalice16N chain0S well19E chalice10W chain4S well1S chalice9E chain17N well18N chalice0W', // 垂杯井台
  372: 'drop bottles5N shards0S alcove3N bottles4N', // 破瓶龛
  373: 'path wheel4W winch1S lock0W wheel3E', // 扣环机房
  374: 'path pinnacle2E arrow3W standard8E pinnacle5E arrow1S', // 朱檐阶
  375: 'drop bucket2S gutter13N basin4W bucket11E gutter3S basin0S bucket7E gutter8W basin14N', // 雨水斗
  376: 'path standard7N arrow1S chalice2W standard5E arrow4W', // 绯色背阶
  377: 'drop bottles4W chalice19N bench16W bottles7E chalice1S bench8W bottles12W chalice2S bench11E bottles15E chalice17N', // 滗酒座
  378: 'drop buttress5E chalice6W chain1S buttress8E chalice7N', // 倾杯扶臂
  379: 'runner chalice1S window21N bottles9W chalice17E window8E bottles15W chalice23N window2S bottles3W chalice18W window0W bottles5E', // 半满杯廊
  380: 'lotus bower3N coffer2S bottles4N bower5N', // 葡萄藤密匣
  381: 'drop banquet0W chalice23N cask16W banquet3E chalice11E cask4W banquet20W chalice12W cask1S banquet2S chalice15E cask19E', // 酒杓下厅
  382: 'moon well5E shutter0S bucket3N well1S bucket3N', // 盲井口
  383: 'drop pump1S wheel12W cask11E pump6W wheel5E cask13N pump2E wheel14N', // 堵浆室
  384: 'sun wheel10N fang4E press13N wheel1S fang11N press12N wheel14N fang5W', // 铜牙庭
  385: 'path hourglass0W arrow5N tablet2W hourglass1E', // 刻度阶
  386: 'drop basin9E wheel0S gutter7N basin5W wheel2S gutter5N', // 滴盘廊
  387: 'path press0S standard21N chain22W press3S standard24N chain4S press9S standard1S chain2S press16W standard25E chain23N', // 染血支架
  388: 'drop bottles6N arch11N pennant2S bottles9N arch7N pennant8N bottles10N', // 瓶颈桥
  389: 'moon standard4W crescent19N chalice3E standard16W crescent1S chalice8W standard2S crescent7E chalice15E standard17N crescent18N', // 绯月外栏
  390: 'runner wing4E lantern5W standard2S wing8N lantern1S standard3S', // 朱雀吊廊
  391: 'drop banquet1S bottles2W stools3N', // 试饮桌
  392: 'runner throne13N chalice2E loom3W throne8E chalice14N loom9W throne1S chalice5E', // 绯月悬宫
  393: 'lotus window6W bower17N arch3S window14N bower12W arch11E window2S bower0S arch4S window17E', // 花窗门廊
  394: 'runner loom11E pennant6W rose2S loom9N pennant4S rose1S loom3S', // 缦绸桥
  395: 'drop standard0S chain23N fang7E standard16W chain8W fang15E standard2S chain1S fang3S standard21N chain11E fang12W', // 血丝垛
  396: 'lotus bower12N basin3S urn15N bower0W basin13N urn14N bower7E basin1S urn11E', // 飞花庭
  397: 'path torn3W ruin5N rope1S torn4N', // 断绫梁
  398: 'lotus loom5E bench15N mirror14E loom0S bench6W mirror11E loom17E bench1S mirror3W loom9W', // 夜绣阁
  399: 'path loom1S arrow3N pennant1E', // 落丝梯
  400: 'runner loom9N shelf1S stool8E loom3W shelf10N stool6W loom0S', // 红纱坊
  401: 'drop basin9W crescent2E arrow0W basin11N crescent3W arrow1S basin8E', // 浸月阶
  402: 'lotus wheel1E loom3E stool1S', // 缫丝台
  403: 'drop window1S basin3S gutter2S', // 回潮窗
  404: 'lotus bower10N loom0S lantern5E bower11N loom3W lantern1S bower2S', // 绣球外厅
  405: 'path standard0N wing4S chain2N', // 悬宫西梁
  406: 'drop chalice3E wheel16N banquet15E chalice4W wheel1S banquet7E chalice18N wheel2S banquet17N chalice12W wheel3S', // 翻杯亭
  407: 'path crystal0S chalice7N arrow2S crystal1S chalice4W', // 琥珀阶
  408: 'lotus chalice16N basin4E bower0S chalice19N basin2S bower10W chalice17N basin18N bower1S chalice3S basin5W', // 杯沿庭
  409: 'drop chalice13W crown12E chain28N chain30N chalice3S crown27W chain26N chalice20W crown5S chain31N chalice2S crown4S chain19E', // 悬杯楼
  410: 'star telescope3E bell16N lantern15E telescope0W bell7E lantern11E telescope19E bell1S lantern2S telescope4W bell12W', // 望钟露台
  411: 'path gutter0S arrow6S bucket3S gutter1S', // 空槽梁
  412: 'drop basin20N cask3E ruin23N basin0W cask12W ruin15E basin21N cask22N ruin2S basin7E cask16W ruin19E', // 旧酒池
  413: 'drop gutter0W basin15N pennant3E gutter13N basin4W pennant1S gutter7E basin11E pennant14N', // 退潮坪
  414: 'drop gutter0N pump6S wheel3N gutter1N', // 沉血槽
  415: 'path pipe1S ruin9N bucket8E pipe3W ruin2S bucket6W pipe10N', // 断管台
  416: 'drop font6N arrow1S gutter8N font7N arrow3W', // 沥血阶
  417: 'drop wheel3W pump8N gutter1S wheel6W pump5E', // 盘浆窝
  418: 'moon crystal2E basin9W arrow8E crystal0S basin5E arrow11E crystal6W', // 水银阶
  419: 'drop regulator1W', // 泄流柄
  420: 'path chalice1N cask1S arrow1E', // 旧酒杓梯
  421: 'runner shield4W bottles3S spears6N shield1S bottles7E cask5N cask2S', // 守酿桥
  422: 'drop hourglass3E basin16N candelabrum15E hourglass0W basin8W candelabrum11E hourglass19E basin1S candelabrum2S hourglass4W basin12W', // 滴漏小殿
  423: 'star crystal0S shrine3E urn1S', // 玉髓台
  424: 'path scroll0N chalice7N pennant3N scroll5N chalice1N', // 杯柄桥
  425: 'drop font0W chalice5N bower2W font4W', // 血泉台
  426: 'runner loom7E arrow16N standard0S loom19E arrow8W standard11E loom15E arrow2S standard1S loom4W arrow12W', // 绸缎背梯
  427: 'lotus window0S bower8N stools6W window1S bower5E', // 花格座
  428: 'lotus crown12N bower3E chalice15N crown1S bower4W chalice13N crown2S bower7E chalice8W', // 冠杯花台
  429: 'runner crown3W banquet14N arrow2E crown12W banquet8E arrow9W crown1S banquet5E', // 宴冠梯
  430: 'lotus loom9E pinnacle5N feather2S loom1S pinnacle3S feather6N', // 绣针脊
  431: 'star loom0S telescope17N pennant9W loom5E telescope11E pennant15N loom1S telescope2S pennant3W loom6W', // 绣楼西顶
  432: 'lotus censer12N coffer3E bower15N censer1S coffer4W bower13N censer14N coffer2S bower8W', // 夜香匣
  433: 'path rope0N standard8S pennant4N rope2N standard6N', // 金缕飞梁
  434: 'eclipse crescent3E crown19N loom18E crescent4W crown8E loom21E crescent1S crown13E loom14N crescent9W crown20N loom2S', // 月蚀华盖
  435: 'path censer1S arrow11N bower6W censer5E arrow2S bower8E censer10N', // 远香梯
  436: 'lotus chain6N mirror2S lantern0W chain8E mirror7N', // 珠帘下
  437: 'drop wheel1W pump2W hatch1E', // 逆浆活门
  438: 'path crystal3E well4W arrow0S crystal5E', // 井下霜阶
  439: 'gust bellows2S rib3W brazier4N bellows2E', // 藏风洞
  440: 'moon crystal5N arch1S cask3E crystal5E', // 冰窖前室
  441: 'path window0W urn5N arrow3E window0S cask5E', // 苍釉梯
  442: 'moon crystal7E shelf4N torch1S crystal5N shelf6N', // 低温廊
  443: 'path well1E arch7N rope2W well4W arch5E', // 穿井隧道
  444: 'moon crystal10N bower0W basin5E crystal11N bower3W basin8E crystal11E', // 冰藓岩窟
  445: 'path well3W fallen2S bucket4N well3N', // 枯井底
  446: 'sun ruin8E wheel3W bucket1S fallen5E wheel8N', // 碎砖涡
  447: 'star crystal2S cage3W chain5N crystal3N', // 结晶阱
  448: 'sun brazier9N crystal2S urn11N brazier3W crystal8E urn6W brazier1S standard11E', // 盐火角
  449: 'path hook3W coffer2S chain4N hook5E', // 藏钩槽
  450: 'drop winch3E cask12N chain15E winch0S cask11E chain8W winch14N cask1S chain2S', // 沉桶窟
  451: 'path cask3S shelf6W hook11N cask1S shelf4S hook5S cask0S standard10N standard7N', // 悬酒架
  452: 'drop well2S pump12W flywheel15E well0W pump8W flywheel11E', // 分流井
  453: 'drop spillway6W basin2E cask0S spillway8E basin3W cask5E', // 赤水落槽
  454: 'path stained11E seal0W standard2S stained10N seal0S', // 血渍暗门
  455: 'drop portcullis11N gutter0W chain5E portcullis3W gutter10N chain8E', // 截流槽
  456: 'drop lock4N basin7E hook1S lock6N standard5N', // 凝血栓
  457: 'drop funnel6W cask2S flywheel0W funnel8E cask7N', // 漏斗阁
  458: 'path pipe3E shutter4W arrow6N pipe7E shutter3S', // 盲管梯
  459: 'sun flywheel1S chain5N forge2W flywheel1E', // 铁锈转台
  460: 'path barricade3N arrow1S rope3N', // 湿板阶
  461: 'moon coffer0W crystal11N shelf9W coffer5E crystal3W shelf1S coffer8E rime11E', // 雪埋藏室
  462: 'sun chimney4E hearth10W urn14E chimney2S hearth0S urn9E chimney11N hearth3S kindling10N', // 回烟室
  463: 'path hook1S arrow6N chain2W hook5E arrow7E cask1E', // 藏钩侧阶
  464: 'path press2S cask12W barricade11E press0S cask6W barricade9W press8E cask14E', // 压桶坡
  465: 'moon crystal0W gutter7E chain5N crystal1S gutter6N', // 冰脊侧槽
  466: 'drop shrine7E basin12W chalice0W shrine15E basin2S chalice14N shrine8W basin3S', // 渗血坛
  467: 'path flywheel1S cask8N barricade6N flywheel5E cask3W', // 滚木眼
  468: 'path chain0N hook6S winch3N chain1N', // 铁链栈
  469: 'drop urn8W cask7E bottles0W urn9N cask0S', // 空酒坛
  470: 'moon seal4E shelf10W coffer12N seal2S shelf5W', // 蜡封暗柜
  471: 'path cask0S barricade9N arrow5E cask1S barricade8W arrow3E', // 滚桶道
  472: 'path hook9N cask0W chain5E hook6W cask1S chain2W', // 北段悬架
  473: 'sun hearth5W chart14N seal3S hearth17N chart10W seal1S hearth4E chart0S seal16N hearth14E', // 报关壁炉
  474: 'path shutter1N coffer3S bottles2S', // 走私夹层
  475: 'path arch0S ruin14N rib9W arch2E ruin1S rib3W arch12W fallen8E', // 掏空拱脚
  476: 'path well9N rib0S lantern7N well6N rib8N lantern5W', // 洞桥底
  477: 'path barricade1W cask1E bench1W', // 截木楔
  478: 'path chart1E bottles5E arrow2W chart3E', // 问酒阶
  479: 'runner banquet1S chart6N seal9E banquet2S chart5S', // 领酒台
  480: 'drop portcullis0E winch2W cask1E', // 猩红酒窖·配重闸
  481: 'path cask0W arrow9N lantern3S cask8N arrow1S lantern5N', // 引桶连廊
  482: 'sun brazier1E chimney10W alcove3E brazier11N chimney2W kindling6W', // 炭灰隧
  483: 'path rope0S rib10N hook2E rope6W rib3W hook9N', // 绳结柱
  484: 'path snapped1W ruin2W winch0W', // 断链间
  485: 'path barricade1W portcullis2E cask1E', // 滚木落闸
  486: 'moon coffer9E crystal0S seal7N coffer3S crystal5N seal2S', // 盐封匣
  487: 'gust beast1W feather1N horn1E', // 鸦舌台
  488: 'path arrow3N shield1S pennant1E', // 向城阶
  489: 'gust vane1S pennant3N gutter1E', // 受风檐
  490: 'feather wing3E shield4N eagle1S wing6N shield0W standard5N', // 鸦尾垛
  491: 'star sphere1S arrow3N telescope1E', // 踏星阶
  492: 'runner barricade8N armor3S standard10N barricade1S armor9N standard11N barricade7E spears2S', // 内城外垒
  493: 'sun shield0N pinnacle2S lantern1N lantern1N lantern1N', // 铜脊栏
  494: 'eclipse telescope2E crescent6N flagstone8E telescope0S crescent1S', // 门顶望廊
  495: 'path shield0S standard6S spears3S shield1S', // 门顶雉堞
  496: 'path barricade8N vane3E chain10N barricade0S vane11N chain1S barricade2S', // 东向折垒
  497: 'star mirror2W crystal1S arrow5N mirror4W', // 折光阶
  498: 'star sphere2E shield6N brazier8E sphere3W shield1S', // 晨星垛
  499: 'sun fang0S wheel5S shield2S fang1S', // 齿缘墙道
  500: 'star bell10N telescope0S chain5E bell11N telescope3W chain1S bell2S', // 倚钟台
  501: 'path portcullis5W shield4E lock2S portcullis8N shield0S lock1S shield3S', // 禁行塔前
  502: 'drop gutter1E basin2N flywheel3E', // 铜雨槽
  503: 'moon crystal0S shield5S flagstone2S crystal1S', // 覆雪女墙
  504: 'star telescope10N frame0S lantern2E telescope6W frame11N lantern1S telescope3W', // 窥城角
  505: 'path ribwall2W pinnacle3N chain3E', // 黑石肋
  506: 'eclipse crescent7E pinnacle8N standard1S crescent11E pinnacle4W standard2S crescent10N', // 逆光墙脊
  507: 'path fang1S arrow4N spears2W fang3E', // 折锋外阶
  508: 'runner crown0N shield4N phase2N crown1N', // 冠影墙道
  509: 'path portcullis0W lock15N chalice12W portcullis3E lock4W chalice8W portcullis2S lock11E chalice13N', // 封路塔前
  510: 'eclipse tablet2E crescent3W beast5E tablet0S', // 魇月碑
  511: 'feather telescope1S eagle2N nest0W', // 鸦瞰台
  512: 'path arch1E chain3W cask2E', // 过闸甬道
  513: 'runner banquet0W bottles19N chart15W banquet3S bottles9E chart10W banquet1S bottles4S chart14E banquet0S bottles15N', // 猩红酒窖·验酒厅
  514: 'drop cask9E votive0S seal12N cask2S votive14E seal5W cask4S votive14N', // 泪蜡桶阵
  515: 'path crystal0S arrow3N hook3E', // 霜柄梯
  516: 'sun seal4N bench7N votive1S seal5N bench6N', // 封蜡作坊
  517: 'drop bottles4W shelf7N rose1S bottles2S shelf5N', // 酒母廊
  518: 'sun hearth7E forge12W cask0S hearth11E forge2S cask8W hearth1S forge0W', // 酒窖火室
  519: 'drop font0S spillway4S bottles7N font1S spillway2S bottles3S', // 浸血池边
  520: 'path rose5N ruin1E arrow2W bower3E', // 枯藤阶
  521: 'moon cask0W hourglass11E shelf8W cask3S hourglass1S shelf7E cask0S', // 七年窖
  522: 'path bottles3E arrow2W cask2N', // 倒瓶坡
  523: 'drop blackseal0S cask11N shrine2S blackseal9N cask1S shrine3S blackseal4W', // 黑蜡陈酿
  524: 'drop gutter3N pump0W chain1S', // 北引水廊
  525: 'moon chalice6W ruin2S shrine8N chalice0S ruin3W', // 残杯祭所
  526: 'drop ribwall2E basin6W bower8E rib0S basin5E', // 藻骨坑
  527: 'drop portcullis1S flywheel4W pump3E portcullis0W flywheel2W', // 水脉沉闸
  528: 'path cask6N flywheel1E arrow2W cask7N flywheel3E', // 运酒旋阶
  529: 'path bench2W cask3E ruin2W', // 碎橡木台
  530: 'path well1E winch5E arrow2W well3E', // 斜井
  531: 'runner eagle1S chart3E seal1S', // 鹰纹税卡
  532: 'path window4N arrow0S lantern3E window5N', // 漏光梯
  533: 'moon lock0W shelf3E coffer2W lock0S', // 暗仓钥室
  534: 'path eagle5E portcullis0S lock3N eagle1S', // 鹰门桥下·运酒暗门
  535: 'runner shelf0S bottles8N coffer2S shelf6W bottles1S', // 私藏架
  536: 'drop gutter4N crystal2S rope5N gutter1S', // 横穿冷槽
  537: 'moon silverurn1S seal2S crystal1S', // 银封坛
  538: 'lotus shrine2E bower6W font8E shrine0S bower7N', // 血蔷薇坛
  539: 'drop bell0S basin7N chain2S bell1S basin3S', // 沉钟酒池
  540: 'moon coffer4N chart1S bottles5N coffer1E', // 守窖人暗柜
}

// In metres, relative to the centre of the paving bay. u follows the wall
// from left to right as seen from the room. A pair may flank one wide arch.
const flank={width:2.397,u:[-1.392,1.392]}
const wide={width:4.362,depth:1.483,offset:2.033,limit:1.622}
const work={width:3.126,depth:1.757,offset:1.895,limit:1.409}
const monument={width:3.379,depth:2.183,offset:1.719,limit:1.596}
const dial={width:3.46,depth:2.252,limit:1.357,offset:1.772}
const pew={width:2.563,u:0,offset:2.593}
const crown={width:2.827,depth:1.967,offset:1.808,limit:1.367}
const flankLight={width:2.076,offset:1.553}
export const spacing={
  0:{eagle:{width:1.899,u:[-2.324,2.324]}},
  4:{all:{width:3.112,offset:1.482},command:{width:3.112,depth:2.063,offset:1.616},
    '5E':{u:2.017,width:3.112,offset:1.482}},
  6:{armillary:{offset:1.698,depth:2.389}},
  9:{fracture:{width:5.318,offset:1.876,depth:1.92},'0S':{width:2.046,offset:1.876,depth:1.92,u:[-1.394,1.394]}},
  // Four level stair returns. Leave the centre aisle and both tile axes open.
  11:{'0N':{...pew,width:2.122,u:1.792},'1N':{...pew,width:2.122,u:-1.792},
    '2N':{width:2.122,u:1.792,offset:-2.593},'3N':{width:2.122,u:-1.792,offset:-2.593},
    votive:{width:1.987,u:-.697,offset:1.316}},
  13:{all:{width:1.528,u:[-1.682,0,1.682]}},
  14:{sunclock:dial},
  16:{portcullis:{width:4.576,depth:1.582,limit:1.722,offset:1.957}},
  19:{screen:{width:5.173,offset:1.905}},
  24:{'2W':flank},
  25:{'2W':flank,'0S':flank},
  26:{all:{width:3.391,depth:1.821,limit:1.576,offset:1.91}},
  29:{'1S':{u:1.102}},
  31:{'0W':{width:3.529,depth:.92,u:1.176,offset:2.604},'1W':{width:3.529,depth:.92,u:-.441,offset:2.604}},
  33:{'0W':{...flankLight,u:2.426},'2E':{...flankLight,u:-2.426},'3W':{...crown,u:-2.134},'5E':{...crown,u:2.134}},
  34:{armor:flank,organ:{width:4.593,depth:2.097,offset:1.714,limit:1.534}},
  36:{eagle:flank},
  43:{throne:{u:.379,width:3.79,offset:1.77,depth:1.92,limit:1.294},
    '1E':{u:[1.633,-1.249],width:2.274,offset:1.77,depth:1.92,limit:1.294}},
  46:{hourglass:{offset:1.947,limit:1.375,depth:1.761}},
  // Leave a full turning circle behind the scope at the tower bridge.
  55:{all:{offset:1.739,width:1.751,u:[-1.883,0,1.883]}},
  82:{'0E':{u:[-.701,1.421],width:1.984,offset:2.133},kettle:{u:.427,width:1.9,offset:2.168}},
  83:{'0E':{...flank,u:[-.923,1.53],depth:1.563,offset:1.99},harp:{width:3.566,depth:1.664,limit:1.412,offset:1.922}},
  84:{all:{width:1.715,u:[-1.799,0,1.799]}},
  85:{gutter:{width:4.783,limit:1.637},anvil:{depth:1.791,offset:1.874,limit:1.473}},
  86:{crown},
  87:{eagle:{width:3.432,depth:2.032,offset:1.755,limit:1.483},cage:{depth:1.899,offset:1.754,limit:1.522}},
  88:{nest:{width:3.122,depth:2.192,limit:1.798,offset:1.729},eagle:{width:3.186,depth:2.102,offset:1.674,limit:1.574}},
  89:{'2W':{width:2.297,u:[-1.249,1.191],depth:1.69,offset:1.923}},
  90:{votive:{width:3.497,depth:1.533,offset:1.936,limit:1.437}},
  91:{sunclock:{...dial,offset:1.646},crescent:{limit:1.478,width:4.196,depth:1.971,offset:1.876}},
  93:{well:{depth:1.44,width:2.699,offset:2.013,u:-.615},'0S':flank},
  94:{gutter:{width:4.657,limit:1.638},basin:{width:3.28,depth:1.833,limit:1.43,offset:1.864}},
  95:{fang:{width:3.55,depth:1.83,offset:1.903,limit:1.561},beast:{width:2.961,depth:2,limit:1.529,offset:1.748}},
  96:{bottles:{width:3.682,limit:1.581,depth:1.572,offset:2.066},cask:{depth:1.861,offset:1.901,limit:1.531}},
  99:{urn:flank},
  100:{hearth:{width:3.657,depth:1.721,limit:1.589,offset:1.816}},
  101:{barricade:{width:3.51,limit:1.352},chain:{width:3.841,depth:1.677,offset:1.881,limit:1.394}},
  102:{pinnacle:{width:3.06,depth:2.141,offset:1.657,limit:1.691}},
  103:{arch:{width:3.422,depth:1.698,limit:1.464,offset:1.912}},
  104:{winch:{width:3.588,depth:1.737,offset:1.895,limit:1.506},'2S':flank},
  105:{well:{width:3.928,depth:1.822,limit:1.539,offset:1.819}},
  106:{fang:{width:3.754,depth:1.606,limit:1.496,offset:1.962}},
  107:{spears:{width:3.816,limit:1.49}},
  108:{banquet:{width:4.029,depth:1.853,offset:1.853,limit:1.711},candelabrum:{limit:1.498,depth:1.862,offset:1.873}},
  109:{crown,crescent:{width:3.627,depth:1.819,limit:1.524,offset:1.778}},
  110:{lock:{width:3.345,limit:1.715,depth:1.771,offset:1.871}},
  112:{urn:flank},
  113:{rose:{width:3.644,depth:1.678,limit:1.491,offset:1.891}},
  114:{basin:{width:3.754,depth:2.123,offset:1.676,limit:1.461}},
  115:{chalice:{width:3.171,depth:1.793,offset:1.873,limit:1.556}},
  116:{frame:{width:3.924,depth:1.752,offset:1.903,limit:1.451}},
  117:{portrait:{width:3.352,depth:1.633,limit:1.449,offset:1.896}},
  118:{lock:{width:3.254,depth:1.681,offset:1.909,limit:1.561}},
  120:{brazier:{width:2.447,depth:1.96,offset:1.769,limit:1.48},'0N':flank},
  121:{rose:{width:4.338,depth:1.926,offset:1.789,limit:1.673},basin:{width:3.373,depth:2.072,offset:1.697,limit:1.52}},
  122:{window:{width:4.471,depth:1.416,limit:1.688,offset:2.129},chalice:{width:3.134,depth:1.872,offset:1.876,limit:1.519}},
  123:{gutter:{width:4.396,limit:1.476},pump:{depth:1.947,width:3.348,limit:1.591,offset:1.83}},
  124:{bell:{width:3.796,depth:1.886,limit:1.464,offset:1.847}},
  125:{rope:{width:3.813,depth:1.739,limit:1.67,offset:1.83}},
  126:{forge:{width:4.041,depth:1.688,offset:1.928,limit:1.508},anvil:{width:3.245,depth:1.856,offset:1.861,limit:1.58}},
  127:{'1S':flank},
  128:{lock:{width:3.969,depth:1.849,limit:1.704,offset:1.872},eagle:{width:3.426,depth:2.065,limit:1.51,offset:1.754}},
  130:{beast:{width:3.19,depth:2.22,offset:1.66,limit:1.753}},
  131:{armor:{width:3.381,depth:1.883,offset:1.852,limit:1.527},seal:{width:3.824,depth:1.774,offset:1.896,limit:1.53}},
  132:{'5N':flank,'3E':flank},
  133:{hook:{width:3.493,depth:1.463,limit:1.397,offset:1.922}},
  134:{anvil:work,forge:monument},
  135:{anvil:work,chimney:work},
  136:{shield:wide,dummy:work,spears:wide},
  137:{portcullis:wide},
  138:{fang:wide,spears:wide,beast:monument},
  139:{eagle:monument,feather:work,'0S':flank,'3S':flank},
  140:{loom:wide,feather:work},
  141:{hide:wide,bench:work,cask:work},
  142:{'3E':flank,'0W':flank,flagstone:monument},
  143:{tablet:monument,votive:wide},
  144:{'3S':flank,'7N':flank,feather:monument},
  145:{loom:wide,hide:wide},
  146:{pipe:wide,eagle:monument},
  147:{pipe:wide,vane:work},
  148:{hearth:monument,censer:work,feather:monument},
  149:{rib:wide,cage:work,hook:wide},
  150:{crystal:wide,well:work,basin:monument,'0W':{...monument,u:1.172},'0S':{...work,u:-.891}},
  151:{'1S':flank,crystal:wide},
  152:{alcove:wide,pew:wide},
  153:{spears:wide,chart:work},
  154:{tablet:{...monument,u:-1.112},hourglass:work,torch:{u:.792}},
  155:{rope:work,feather:monument,chain:wide},
  156:{sphere:monument,vane:work,pipe:wide},
  157:{tent:wide,telescope:work},
  158:{telescope:work},
  159:{nest:monument,cage:monument},
  160:{window:wide,loom:work,hide:wide},
  161:{organ:wide,pipe:wide},
  163:{nest:work,feather:monument},
  164:{'0E':flank,'1W':flank,alcove:wide},
  165:{organ:wide,sphere:monument,vane:work},
  166:{mirror:work,chain:wide,shutter:wide},
  167:{rope:work,winch:work,hook:wide},
  168:{bellows:monument,vane:work,pipe:wide},
  169:{lock:work,coffer:work,crystal:monument},
  170:{shield:wide,arrow:wide,tablet:monument},
  171:{feather:monument,vane:work,chain:wide},
  172:{feather:monument,spears:wide,lantern:work},
  173:{gutter:wide,fang:wide,beast:monument},
  174:{well:monument,tent:wide,winch:work},
  175:{bellows:monument,pipe:wide,vane:work},
  176:{rope:work,rigging:work,hook:wide,ruin:monument},
  177:{window:wide,pinnacle:work,crystal:monument},
  178:{portcullis:wide,pipe:wide,shield:wide},
  179:{'8E':flank,'1S':flank,hearth:wide,feather:monument},
  180:{'2N':flank,tablet:wide,vane:work},
  181:{'0S':flank,'11E':flank,cage:monument,hide:wide,nest:work,'10N':{...wide,u:.755},'10W':{...work,u:-.825}},
  182:{brazier:monument,rib:wide,pipe:wide},
  183:{hook:wide,eagle:monument,coffer:work},
  184:{horn:monument,organ:wide,pew:wide},
  185:{ruin:work,fallen:wide,crystal:monument,lantern:work,'8W':{...work,u:-1.066},'8N':{...wide,u:.836}},
  186:{barricade:wide,shield:wide,fang:monument},
  187:{crystal:monument,basin:monument,gutter:wide},
  188:{eagle:monument,dummy:work,spears:wide},
  189:{chart:work,lock:monument,shield:wide},
  190:{eagle:monument,fang:work,chain:wide},
  191:{fallen:{...wide,offset:1.891},ruin:{...work,offset:1.711},rib:{...wide,offset:1.873},pennant:wide},
  192:{votive:{...wide,offset:1.727},crystal:monument,shrine:wide},
  193:{'1S':flank,crystal:{...work,u:-.833,offset:1.721},fallen:{...work,u:.823,offset:1.731}},
  194:{cage:{...monument,offset:1.522},chain:{...wide,offset:1.755},feather:{...work,offset:1.638}},
  195:{chain:wide,crystal:monument,lantern:work},
  196:{feather:monument,arrow:work,'5N':flank},
  197:{pipe:wide,well:monument,vane:work},
  198:{'1E':{...flank,offset:1.889},ruin:{...work,offset:1.665},crystal:{...monument,offset:1.476},cask:{...work,offset:1.655},shelf:{...wide,offset:1.839}},
  199:{pipe:wide,brazier:monument,corbel:{...monument,offset:1.528}},
  200:{feather:monument,rib:wide,spears:wide},
  201:{pinnacle:work,rope:work,vane:monument},
  202:{corbel:monument,eagle:monument,feather:work},
  203:{eagle:monument,crescent:wide,'8W':flank},
  204:{horn:monument,bell:monument,chain:wide},
  205:{pipe:wide,vane:monument,sphere:monument},
  206:{hook:wide,fang:wide,chain:wide},
  207:{feather:monument,wing:wide,vane:work},
  208:{harp:monument,rope:work,bench:work},
  209:{'1S':flank,'5W':flank,flagstone:wide,vane:work},
  210:{brazier:monument,chimney:work,tent:wide,kindling:work},
  211:{'2S':flank,fang:wide,chain:wide},
  212:{wing:wide,crystal:monument,feather:monument},
  213:{wing:wide,pennant:wide,feather:monument},
  214:{cage:monument,nest:work,throne:wide,'19E':{...wide,offset:1.811,u:.617}},
  215:{corbel:monument,pipe:wide,crystal:monument},
  216:{window:wide,feather:monument,mirror:work,'3W':work},
  217:{horn:monument,pipe:wide,pennant:wide},
  218:{eagle:monument,wing:wide,'17N':flank,'18N':flank,'19N':{...monument,u:-.953},'19E':{...wide,u:.946}},
  219:{arrow:work,crystal:monument,feather:monument},
  220:{'18N':flank,'5S':flank,'19W':{...work,u:-1.028},'19N':{...wide,u:1.023},pew:wide,hearth:wide,nest:work,kindling:work},
  221:{pipe:wide,organ:wide,winch:work},
  222:{vane:monument,horn:monument,rope:work},
  223:{tablet:monument,armor:monument,pew:wide},
  224:{tattered:wide,'1E':flank,'4W':flank,barricade:wide},
  225:{feather:monument,crystal:monument,lantern:work},
  226:{'7E':flank,'2S':flank,pennant:wide,rope:work},
  227:{rose:wide,barricade:wide,torch:work},
  228:{'6N':flank,'0S':flank,arrow:work,gutter:wide},
  229:{shrine:wide,wing:wide,corbel:monument},
  // Keep the view of the red window from the summit path between the spires.
  230:{pinnacle:work,phase:wide,chain:wide,'5N':{u:-2.048,limit:.932}},
  231:{'17N':flank,'2S':{...flank,u:[-.537,1.996]},'14N':flank,'3S':{...wide,u:-1.122},pipe:wide,vane:monument},
  232:{'10N':{...monument,u:-1.571},'11N':{...monument,u:-1.762},nest:{...monument,limit:2.146},telescope:monument,eagle:monument},
  233:{coffer:wide,wing:wide,reliquary:wide},
  234:{organ:wide,seal:monument,hourglass:monument},
  235:{bell:wide,chain:wide,shutter:wide},
  236:{pipe:wide,harp:wide,ruin:flank,fallen:flank},
  237:{crescent:monument,lantern:work,ruin:flank,fallen:flank},
  238:{corbel:monument,horn:monument,pipe:wide},
  239:{talon:{...monument,limit:1.866},bellows:wide,gutter:wide},
  240:{wing:wide,signal:wide,arrow:work},
  241:{pipe:wide,bellows:wide,hook:wide},
  242:{window:wide,lantern:work,vane:monument},
  243:{sphere:monument,chain:wide,arrow:work},
  244:{buttress:{...wide,depth:1.947,offset:1.845},torch:work,pinnacle:work},
  245:{bell:wide,chain:wide,seal:monument,'3E':{...monument,u:-1.117},'16N':{...wide,u:1.107},'19N':{...wide,u:-1.107}},
  246:{window:wide,crystal:monument,arrow:work},
  247:{feather:monument,tablet:monument,wing:wide},
  248:{shrine:wide,vane:monument,sphere:monument},
  249:{corbel:monument,horn:monument,ruin:flank,fallen:flank},
  250:{eagle:monument,lantern:wide,brazier:{...monument,limit:1.942},kindling:work,
    '5W':{...monument,u:.782},'5S':{...work,u:-1.17}},
  251:{vane:monument,arrow:work,rope:wide},
  252:{seal:monument,reliquary:wide,votive:wide},
  253:{buttress:{...wide,depth:1.962,offset:1.863},spears:wide,hook:wide},
  254:{telescope:monument,pinnacle:work,arrow:work},
  255:{shield:wide,tablet:monument,ruin:flank,fallen:flank},
  256:{wing:wide,arrow:work,brazier:monument},
  257:{tablet:monument,rubbing:wide,volute:monument},
  258:{buttress:{...wide,depth:1.964,offset:1.871},alcove:wide,lantern:wide},
  259:{'1S':{width:3.393,depth:1.641,offset:2.032,limit:1.346,u:[-1.469,1.783]},shutter:wide},
  260:{chimney:monument,chain:wide,brazier:monument,'2E':{...work,u:.988}},
  261:{harp:wide,standard:wide,pew:flank,'0W':{...wide,u:1.082},'0S':{width:2.043,u:[-2.366,-.075]},
    '15N':{...flank,u:[-1.918,.636]}},
  262:{buttress:{...wide,depth:1.952,offset:1.852},wing:wide,feather:monument},
  263:{window:wide,vane:monument,cage:monument,'3S':{...wide,u:1.108}},
  264:{gutter:wide,pinnacle:work,crystal:monument},
  265:{pipe:wide,signal:wide,rope:work},
  266:{feather:monument,harp:wide,throne:wide},
  267:{sphere:monument,vane:monument,shield:wide},
  268:{organ:wide,harp:wide},
  269:{feather:monument,armor:monument,lock:work},
  270:{coffer:wide,chart:wide,vane:monument},
  271:{crown:monument,wing:wide,chain:wide},
  272:{shutter:wide,mirror:work,votive:wide},
  273:{chain:wide,shutter:wide,arrow:work},
  274:{eagle:wide,wing:wide,vane:work},
  275:{barricade:wide,pennant:wide,vane:monument},
  276:{vane:work,sphere:work,horn:wide},
  277:{wing:wide,feather:monument,lantern:wide},
  278:{all:wide},
  279:{crescent:wide,portcullis:wide,tablet:work},
  280:{antler:wide,pinnacle:wide,beast:work},
  281:{telescope:monument,pennant:wide,chart:wide},
  282:{all:wide},
  283:{all:{...wide,width:3.326,offset:1.647},'6N':{...work,u:1.798}},
  284:{shield:wide,chain:wide,sphere:work},
  285:{hook:wide,crescent:wide,vane:work},
  286:{basin:monument,rope:work,chain:wide},
  287:{banquet:wide,bottles:wide,crystal:monument},
  288:{crystal:monument,pinnacle:wide,arrow:work},
  289:{feather:monument,vane:work,shield:wide},
  290:{fang:wide,eagle:wide,shield:wide},
  291:{shutter:wide,vane:work,pipe:wide},
  292:{bellows:wide,pipe:wide,arrow:work},
  293:{wing:wide,ruin:monument,arrow:work},
  294:{organ:work,pipe:wide,pew},
  295:{shutter:wide,mirror:work,lantern:wide},
  296:{scroll:wide,feather:monument,arrow:work},
  297:{eagle:wide,armor:monument,spears:wide},
  298:{gutter:wide,hook:wide,arrow:work},
  299:{tent:monument,cask:wide,rope:work},
  300:{brazier:monument,flagstone:work,arrow:work},
  301:{shutter:wide,lantern:wide,arrow:work},
  302:{crescent:wide,phase:wide,pennant:wide},
  303:{'17N':{...monument,u:1.775},crystal:monument,telescope:monument,sphere:monument},
  304:{window:wide,phase:wide,chain:wide},
  305:{basin:monument,rose:wide,crystal:monument},
  306:{bat:wide,rib:wide,wing:wide},
  307:{pinnacle:wide,vane:work,rib:wide},
  308:{'0N':flank,ruin:wide},
  309:{'1S':flank,window:wide},
  310:{gutter:wide,bottles:wide,arrow:work},
  311:{well:wide,chain:wide,arch:wide},
  312:{gutter:wide,basin:monument,arrow:work},
  313:{standard:wide,basin:monument,fang:wide},
  314:{ruin:monument,arrow:work,bucket:work},
  315:{pump:wide,basin:monument,gutter:wide},
  316:{bucket:work,cask:wide,rope:work},
  317:{tent:{...work,u:-.566},well:{...work,u:.574},chain:{u:-.032,width:2.318}},
  318:{arch:wide,bottles:wide,seal:work,'12N':{...wide,u:.856}},
  319:{gutter:wide,pump:wide,basin:monument},
  320:{basin:monument,chalice:monument,chain:wide},
  321:{cask:wide,winch:work,rope:work},
  322:{wheel:wide,cask:wide,arrow:work},
  323:{shelf:wide,cask:wide,coffer:work,'3E':{...wide,u:-1.271},'16N':{...wide,u:1.122},'22N':{...work,u:1.063}},
  324:{gutter:wide,barricade:wide,bucket:work},
  325:{waxpot:wide,votive:wide,seal:work},
  326:{press:monument,rose:wide,cask:wide},
  327:{hook:wide,winch:work,chain:wide},
  328:{bottles:wide,basin:monument,pump:wide},
  329:{press:monument,cask:wide,winch:work},
  330:{basin:monument,shutter:wide,lantern:work},
  331:{cask:wide,shelf:wide,seal:work,'2E':{...work,u:-1.023},'2S':{...wide,u:.986}},
  332:{winch:work,cask:wide,bucket:work},
  333:{chain:wide,rib:work,press:monument},
  334:{shield:wide,chalice:monument,ruin:work,'3W':{...work,u:1.003},'3S':{...wide,u:-.813}},
  335:{cask:wide,arrow:work,ruin:monument,fallen:wide},
  336:{fallen:wide,ruin:work,gutter:wide,fang:wide},
  337:{gutter:wide,bucket:work,rope:work},
  338:{'5E':monument,bottles:wide,coffer:work},
  339:{crown:monument,chalice:monument,tablet:wide},
  340:{cask:wide,winch:work,arrow:work},
  341:{well:wide,basin:monument,bottles:wide},
  342:{wheel:wide,portcullis:wide,chain:wide},
  343:{votive:wide,standard:wide,rose:wide},
  344:{rope:work,winch:work,tent:wide},
  345:{tent:wide,gutter:wide,hook:wide},
  346:{press:monument,rib:work,chain:wide,'5N':{...work,u:1.181},'9N':{...wide,u:-1.22},'9E':{...monument,u:1.153}},
  347:{anvil:work,basin:monument,bucket:work},
  348:{gargoyle:monument,chalice:monument,basin:monument,'0S':{}},
  349:{wheel:wide,pump:wide,chain:wide},
  350:{cask:wide,gutter:wide,bucket:work},
  351:{bench:wide,fallen:wide,ruin:monument,anvil:work,'17E':{...wide,u:1.287},'17N':{...wide,u:-1.214}},
  352:{anvil:monument,rib:work,barricade:wide},
  353:{damp:wide,cask:wide,crystal:wide},
  354:{coffer:work,wheel:wide,bottles:wide},
  355:{cask:wide,shelf:wide,shutter:wide,'15N':{...wide,u:-1.381},'15E':{...wide,u:1.236}},
  356:{winch:work,cask:wide,chain:wide},
  357:{brazier:monument,bucket:work,lantern:wide},
  358:{votive:wide,seal:monument,basin:monument},
  359:{gutter:wide,arch:wide,crystal:wide},
  360:{pipe:wide,forge:wide,wheel:wide},
  361:{kiln:wide,forge:wide,bottles:wide,window:wide},
  362:{tent:wide,gutter:wide,hide:wide},
  363:{barricade:wide,rope:work,lantern:wide},
  364:{bottles:wide,shelf:wide,cask:wide},
  365:{chalice:monument,votive:wide,'11N':flank,'3E':flank},
  366:{lock:wide,cask:wide,seal:monument,'0S':{...wide,u:-1.284},'0W':{...work,u:1.072}},
  367:{bottles:wide,banquet:wide,'8N':flank,bucket:work},
  368:{pump:monument,standard:wide,pipe:wide},
  369:{chalice:monument,tablet:wide,basin:wide},
  370:{window:wide,shutter:{...work,u:-.681},lantern:{...work,u:1.215}},
  371:{well:monument,chalice:monument,chain:wide,'0W':{...work,u:1.249},'0S':{...wide,u:-1.37}},
  372:{bottles:wide,shards:monument,alcove:wide},
  373:{lock:wide,wheel:wide,winch:monument},
  374:{standard:wide,arrow:work,pinnacle:monument},
  375:{bucket:work,gutter:wide,basin:wide},
  376:{standard:wide,arrow:work,chalice:monument},
  377:{bottles:wide,chalice:monument,bench:wide},
  378:{buttress:{...monument,width:4.477},chain:wide,chalice:monument},
  379:{window:wide,bottles:wide,chalice:monument},
  380:{bower:wide,bottles:wide,coffer:work},
  381:{banquet:wide,cask:wide,chalice:monument},
  382:{well:monument,shutter:wide,'3N':flank},
  383:{wheel:wide,pump:monument,cask:wide,'2E':{...work,u:-.846}},
  384:{wheel:wide,press:wide,fang:monument},
  385:{hourglass:monument,tablet:wide,arrow:work},
  386:{wheel:wide,gutter:wide,basin:wide,'5W':{...work,u:-.962},'5N':{...wide,u:1.133}},
  387:{press:wide,standard:wide,chain:wide},
  388:{arch:wide,bottles:wide,pennant:wide},
  389:{crescent:monument,standard:wide,chalice:monument},
  390:{wing:monument,lantern:wide,standard:wide},
  391:{banquet:wide,bottles:wide,stools:wide},
  392:{throne:monument,chalice:monument,loom:wide},
  393:{window:wide,arch:wide,bower:wide,'17N':{...wide,u:-1.173},'17E':{...wide,u:1.211}},
  394:{loom:wide,pennant:wide,rose:wide},
  395:{standard:wide,chain:wide,fang:monument},
  396:{bower:wide,basin:wide,urn:wide},
  397:{torn:wide,ruin:monument,rope:work},
  398:{loom:wide,mirror:wide,bench:wide},
  399:{arrow:work,'1S':{...wide,u:1.187},'1E':{...work,u:-1.337}},
  400:{loom:wide,shelf:wide,stool:work},
  401:{basin:wide,crescent:monument,arrow:work},
  402:{loom:wide,wheel:{...wide,u:-1.234},stool:{...work,u:1.013}},
  403:{window:wide,basin:wide,gutter:wide},
  404:{bower:wide,loom:wide,lantern:wide},
  405:{standard:wide,wing:monument,chain:wide},
  406:{chalice:monument,banquet:wide,wheel:wide,'3E':{...work,u:-1.223},'3S':{...wide,u:1.374}},
  407:{crystal:work,chalice:monument,arrow:work},
  408:{chalice:monument,basin:wide,bower:wide},
  409:{chalice:monument,crown:work,chain:wide},
  410:{'16N':{...wide,u:1.827},telescope:monument,bell:wide,lantern:work},
  411:{gutter:wide,arrow:work,bucket:work},
  412:{basin:wide,cask:monument,ruin:monument},
  413:{gutter:wide,basin:wide,pennant:wide},
  414:{gutter:wide,pump:work,wheel:wide},
  415:{pipe:wide,ruin:monument,bucket:work},
  416:{font:wide,arrow:work,gutter:wide},
  417:{wheel:wide,gutter:wide,pump:monument},
  418:{crystal:work,basin:wide,arrow:work},
  419:{regulator:{...wide,width:4.988,depth:1.802}},
  420:{chalice:{...work,u:-.911},cask:{...work,u:.911},arrow:{...work,width:2.914}},
  421:{bottles:wide,spears:wide,shield:wide,cask:monument},
  422:{basin:wide,hourglass:monument,candelabrum:wide},
  423:{crystal:work,shrine:wide,urn:work},
  424:{scroll:monument,chalice:monument,pennant:wide},
  425:{font:wide,chalice:monument,bower:wide},
  426:{loom:wide,standard:wide,arrow:work},
  427:{window:wide,bower:wide,stools:work},
  428:{crown:monument,bower:wide,chalice:monument},
  429:{crown:monument,banquet:wide,arrow:work},
  430:{loom:wide,pinnacle:work,feather:monument},
  431:{loom:wide,telescope:monument,pennant:wide},
  432:{censer:wide,coffer:monument,bower:wide},
  433:{rope:wide,standard:wide,pennant:wide},
  434:{crescent:monument,crown:monument,loom:wide},
  435:{censer:wide,arrow:work,bower:wide},
  436:{chain:wide,mirror:wide,lantern:wide},
  437:{wheel:wide,pump:monument,hatch:wide},
  438:{crystal:work,well:monument,arrow:work},
  439:{rib:monument,brazier:monument,'2E':{...work,u:-1.076},'2S':{...work,u:1.066}},
  440:{cask:monument,arch:{...wide,u:.951},'5N':{...work,u:-1.212},'5E':{...work,u:1.223}},
  441:{'0W':{...wide,u:1.172},'0S':{...wide,u:-1.134},'5N':{...work,u:-1.176},'5E':{...work,u:1.178},arrow:work},
  442:{'7E':{...work,u:1.086},'4N':{...wide,u:1.17},shelf:wide,crystal:work,torch:work},
  443:{'1E':{...work,u:-1.171},'7N':{...wide,u:-1.064},well:work,arch:wide,rope:wide},
  444:{'0W':{...work,u:1.139},'11N':{...work,u:-1.184},'11E':{...work,u:1.167},bower:wide,basin:wide,crystal:work},
  445:{'3W':{...work,u:-1.023},'3N':{...work,u:1.169},'2S':{...wide,u:1.15},bucket:wide},
  446:{'8E':{...work,u:1.294},'8N':{...work,u:-1.144},wheel:wide,bucket:wide,fallen:wide},
  447:{'3W':{...work,u:-1.086},'3N':{...work,u:1.293},'5N':{...wide,u:-1.071},crystal:work},
  448:{'9N':{...work,u:1.12},'2S':{...work,u:1.18},crystal:work,brazier:monument,urn:work,'11N':{...work,u:-1.192},standard:{...work,u:1.284}},
  449:{hook:wide,coffer:monument,chain:wide},
  450:{winch:wide,chain:wide,cask:monument},
  451:{cask:monument,'1S':{...work,u:1.772},'4S':{...work,u:1.951},shelf:wide,hook:wide},
  452:{well:monument,pump:work,flywheel:wide},
  453:{spillway:wide,basin:monument,cask:work},
  454:{stained:wide,'0S':{...work,u:-1.103},'0W':{...work,u:1.135},standard:wide},
  455:{portcullis:wide,gutter:wide,chain:wide},
  456:{lock:wide,basin:work,hook:wide,standard:{...work,u:2.219,width:2.76}},
  457:{flywheel:wide,'6W':{...work,u:-.939},'8E':{...work,u:.934},cask:monument},
  458:{'3E':{...work,u:-1.223},'3S':{...work,u:1.167},pipe:wide,arrow:work,shutter:wide},
  459:{'1E':{...work,u:-1.115},'1S':{...work,u:1.358},chain:wide,forge:monument},
  460:{'3N':{...work,width:2.412,u:[-1.89,.667]},arrow:work},
  461:{coffer:monument,crystal:work,shelf:wide,'11N':{...work,u:-1.22},rime:{...work,u:1.21}},
  462:{chimney:work,hearth:monument,urn:work,'10W':{...work,u:-1.203},kindling:{...wide,u:1.196}},
  463:{'1S':{...work,limit:1.086,u:1.194},'1E':{...work,u:-1.118},arrow:work,chain:wide,hook:wide},
  464:{'2S':{...work,u:1.229},'12W':{...work,u:-1.192},cask:monument,press:monument,barricade:wide},
  465:{'0W':{...work,u:1.174},'7E':{...work,u:.952},gutter:wide,chain:wide,crystal:monument},
  466:{shrine:wide,'15E':{...work,limit:1.1},basin:monument,chalice:monument},
  467:{flywheel:{...wide,limit:1.333},barricade:work,cask:monument},
  468:{chain:wide,hook:wide,winch:wide},
  469:{'0W':{...work,u:1.198},'0S':{...work,u:-1.173},cask:monument,urn:monument},
  470:{seal:wide,coffer:monument,shelf:wide},
  471:{cask:monument,barricade:wide,arrow:wide},
  472:{cask:monument,hook:wide,chain:wide},
  473:{hearth:monument,chart:wide,seal:wide,'14N':{...wide,u:-1.214},'14E':{...work,u:1.277}},
  474:{shutter:wide,coffer:monument,bottles:wide},
  475:{arch:wide,ruin:monument,rib:wide,fallen:{...work,width:2.705,u:2.188}},
  476:{well:monument,rib:wide,lantern:work},
  477:{'1W':{...work,width:2.409,u:[-1.327,1.294]},cask:monument},
  478:{chart:wide,bottles:wide,arrow:wide},
  479:{chart:wide,banquet:monument,seal:wide},
  480:{cask:work,portcullis:wide,winch:wide},
  481:{cask:monument,arrow:wide,lantern:wide},
  482:{brazier:monument,chimney:work,alcove:wide,kindling:{...work,width:2.718,u:2.162}},
  483:{'2E':{...work,u:-1.017},rope:wide,rib:wide,hook:wide},
  484:{snapped:wide,ruin:work,winch:wide},
  485:{barricade:wide,portcullis:wide,cask:monument},
  486:{'9E':{...work,u:1.17},crystal:monument,coffer:monument,seal:wide},
  487:{'1W':{...work,u:-1.143},feather:work,'1E':{...work,u:1.116}},
  488:{arrow:wide,'1E':{...work,u:-1.18},'1S':{...work,u:1.173}},
  489:{pennant:wide,'1S':{...work,u:1.214},'1E':{...work,u:-1.214}},
  490:{wing:monument,shield:wide,eagle:monument,standard:work},
  491:{arrow:wide,'1S':{...work,u:1.217},'1E':{...work,u:-1.187}},
  492:{barricade:wide,armor:monument,standard:wide,spears:wide},
  493:{shield:wide,pinnacle:monument,'1N':{...work,u:[-1.719,0,1.719],width:1.548}},
  494:{telescope:monument,crescent:monument,flagstone:wide},
  495:{shield:wide,standard:wide,spears:monument},
  496:{barricade:wide,vane:monument,chain:wide},
  497:{mirror:wide,crystal:monument,arrow:wide},
  498:{sphere:monument,shield:wide,brazier:monument},
  499:{fang:monument,wheel:monument,shield:wide},
  500:{'10N':{...monument,u:-1.49},'11N':{...monument,u:-1.79},'5E':{...wide,u:1.287},
    bell:monument,telescope:monument,chain:wide},
  501:{portcullis:wide,lock:wide,'0S':wide},
  502:{gutter:wide,basin:monument,flywheel:work},
  503:{crystal:monument,flagstone:wide,shield:wide},
  504:{telescope:monument,frame:wide,lantern:work},
  505:{ribwall:{...wide,width:5.349,depth:2.174,offset:1.715},'3N':{...work,u:-1.147},'3E':{...work,u:1.227}},
  506:{crescent:monument,pinnacle:work,standard:wide},
  507:{fang:monument,arrow:wide,spears:wide},
  508:{crown:monument,phase:wide,shield:wide},
  509:{portcullis:wide,lock:wide,'13N':monument,'12W':work},
  510:{tablet:wide,beast:monument,crescent:monument},
  511:{telescope:monument,eagle:{...monument,u:1.782},nest:monument},
  512:{arch:wide,chain:wide,cask:monument},
  513:{banquet:wide,bottles:wide,chart:wide,'0S':{...work,u:-1.196},'0W':{...work,u:1.174},'15W':{...work,u:-1.16},'15N':{...work,u:1.173}},
  514:{cask:monument,votive:wide,seal:wide,'14E':{...work,u:1.169},'14N':{...work,u:-1.15}},
  515:{crystal:monument,'3N':{...work,u:-1.179},'3E':{...work,u:1.207}},
  516:{seal:wide,bench:wide,votive:monument},
  517:{bottles:wide,shelf:wide,rose:monument},
  518:{hearth:monument,forge:wide,cask:monument,'0S':{...work,u:-1.142},'0W':{...work,u:1.172}},
  519:{font:monument,spillway:wide,bottles:wide},
  520:{rose:work,bower:wide,ruin:monument,arrow:wide},
  521:{'0W':{...work,u:1.21},'0S':{...work,u:-1.192},'8W':{...work,u:-1.027},'11E':{...work,u:1.158},cask:monument,hourglass:work,shelf:wide},
  522:{'2W':{...work,u:-1.162},'2N':{...work,u:1.179},bottles:wide},
  523:{blackseal:wide,cask:monument,shrine:wide},
  524:{gutter:wide,pump:work,chain:wide},
  525:{chalice:monument,ruin:work,shrine:wide},
  526:{ribwall:wide,basin:monument,bower:wide},
  527:{portcullis:wide,flywheel:wide,pump:work},
  528:{cask:monument,flywheel:work,arrow:wide},
  529:{'2W':{...work,width:2.262,u:[-1.428,1.007]},cask:monument},
  530:{well:monument,winch:wide,arrow:wide},
  531:{'1S':flank,chart:wide},
  532:{window:wide,arrow:wide,lantern:work},
  533:{'0W':{...work,u:1.108},'0S':{...work,u:-1.201},coffer:monument,shelf:wide},
  534:{portcullis:wide,eagle:monument,lock:wide},
  535:{'8N':{...work,u:-1.171},'2S':{...work,u:1.2},shelf:wide,bottles:wide},
  536:{gutter:wide,rope:wide,crystal:monument},
  537:{'1S':{...work,width:2.441,u:[-1.347,1.282]},seal:wide},
  538:{'2E':{...work,u:1.109},'8E':{...work,u:-1.129},bower:wide,shrine:wide},
  539:{bell:monument,basin:monument,chain:wide},
  540:{'1S':{...work,u:1.172},'1E':{...work,u:-1.19},'4N':{...work,u:1.035},bottles:wide},
}
