import {Color,OctahedronGeometry,RingGeometry} from './vendor/three.js'
import {PI,tau,V,grid,tube,rings,join,sin,cos} from './geometry.js'
import {front} from './outer-gate.js'
import {sculptures} from './skybridge-sculpture.js'

// Piece, one-based exploration cell and compass bearing of the wall behind it.
// Lowercase marks a freestanding piece on the NE corner shared by four bays.
// The focal piece comes first. The remaining bays hold tools, stock and offerings.
export const displays=[
  '雁16w 剪39E 花2S 书26N 图1S 仪33W 座24n 旌36E 亭19e 簿1w 圃37W 座31S', // 0 归雁廊
  '钟4w 书8N 链2S 仪1S', // 1 时计塔西门
  '翼18N 旗29E 谱2S 藤26W 管17N 旌28s 圃9w 亭20N 枪22s 簿1w', // 2 迎风列柱
  '风4s 瓶59W 刃51N 仪62E 旗3S 剪2S 亭6e 座12w 圃41n 旌30w 枪25e 亭55s 圃19w 旌8e 枪48n 炉58S 座37w', // 3 剪风前庭
  '琴4S 书24E 链18N 翼3S 图1W 谱2S 亭16w 圃5e 簿13e 亭19N', // 4 断弦桥
  '闸1W 图29E 仪27W 书5N 齿3S 管24W 链22S 箱6e 旌26E 箱13e 械8S', // 5 停风闸室
  '管30n 图33W 绳24E 灯6S 齿5S 风27N 箱23e 械7S 座4s 旌28w 箱45N 械38S 座10w 旌50w', // 6 风囊栈道
  '翼36n 瓶25W 香4S 书59E 灯3S 旗54N 刃5S 月17W 座34w 炉13s 圃10s 枪29e 旌39e 炉23e 圃41w 炉8S', // 7 逆羽坛
  '翼21W 盾24N 图28E 旗2S 书26W 枪13s 亭27n 旌11W 圃7s 枪19e 亭1s', // 8 折翼廊
  '断15N 旗2S 图8W 链17N 仪21E 锚5S 箱3s 座1s 亭18N 旌12e 箱27e 亭14E', // 9 东缺口
  '藤6S 瓶44E 花33N 书41W 苗32N 旗9S 圃22w 座7e 亭34N 瓮39s 圃3w 座26e 瓮20w', // 10 苔根悬架
  '链11w 钟24N 旗4S 绳25E 齿2S 图6W 械17n 炉5E 旌13n 箱9e 械21W', // 11 垂链阶
  '闸39n 仪42E 灯61S 书19W 齿67N 风49N 管7W 旌33w 械34e 箱19s 炉22s 旌46n 械41e 炉9s 旌30e 械60w 炉5s', // 12 百叶风道
  '倒46n 链6S 书31W 仪20E 图60E 箱78N 械44w 簿17s 炉14s 箱48e 械57n 簿5S 炉22w 箱29e 械42w 簿81W 炉62w 箱69e 械2w 簿10S 炉98E 箱93e', // 13 倒悬塔廊
  '泉28n 茶61E 花4S 书58W 瓶46N 藤3S 座37e 亭25w 瓮13s 座11s 亭59n 圃9W 瓮23e 座39e 亭51w', // 14 避雨廊
  '风11s 书28E 绳40N 齿52W 管7S 械39N 箱17w 械21E 旌31n 簿5s 械2s 箱53E 械22w 旌50s 簿54n 械36W', // 15 绞盘风箱
  '链13s 锤36E 瓶37W 刃1W 闸5S 管54E 炉70N 箱21w 械42n 枪15e 炉39n 箱3s 械7S 枪28w 炉26e 箱10w 枪66n 炉55n 箱61n 械18E 枪89W', // 16 寒铁配重
  '倒50n 旗92E 香93W 灯8S 月69N 炉48w 旌40e 簿15s 座18s 炉25w 旌73n 簿9S 座90s 炉31e 旌46w 簿2S 座39e 炉12w 旌83s 簿87E 座101n 炉80s 旌79S', // 17 倒塔尖坛
  '甲53n 刃48E 灯5S 书79W 锤41W 翼67N 箱46e 旌27s 械30s 枪51w 枪62n 箱40E 旌12s 械33w 枪49w 枪16E 箱9s 旌6s 械76w', // 18 翼甲匣库
  '断15N 锚19W 花2S 链20E 塔4S 亭16e 座7w 箱5S 圃11e 亭1S', // 19 断拱踏台
  '泉35n 花5S 瓶82E 管79W 月63N 圃51W 圃46e 座13s 亭16s 瓮32w 池66n 圃6S 座28e 亭48e 瓮11w 圃9S 圃76w', // 20 月露导渠
  '盾57n 旗8S 书89W 瓶50E 锤40E 花79N 旌55w 枪28s 簿25s 圃49e 旌75n 枪70E 簿6s 圃33w 旌53w 枪9S 簿3s 圃73w 旌22w 枪20E 簿1w 圃93n', // 21 琉璃温床·内卫
  '莲59S 书62E 剪56W 泉46N 香60S 仪61S 月69E 炉64n 座67n 亭56w 炉70n 座8n 亭14n 炉2w 座30n 圃11S 亭20n 炉12n 座36n 圃1S 亭24n 炉22e 座32n 圃105S 亭42n', // 22 月萼庭
  '香36n 书51W 花7S 图68E 茶8S 藤65E 亭44N 炉17e 座4s 簿47n 亭23w 炉19e 簿2w 亭63s 炉49e 座59W 簿21w', // 23 沉香阶
  '灯54n 泉6S 花101E 瓶5S 仪97W 谱88N 池43e 亭16s 座52w 圃6s 池78n 亭4S 座26w 圃68e 池45e 炉42W 座22e 圃74w 池92n 炉2S 座60e 圃104n', // 24 流萤岸
  '蝠59n 旗5S 书46W 瓶54E 香63E 灯37W 藤64W 链72E 旌104N 炉57w 箱33s 簿30s 旌61e 炉78n 簿13s 旌75n 炉35e 簿7s 旌10s 炉80e 簿101e 旌91W 炉112E 箱108W 簿9E 旌1S', // 25 夜翼巢
  '风7s 图64E 仪56N 书93W 旗6S 绳58N 枪57N 亭9e 旌42n 枪34e 亭89s 圃96E 旌16w 枪40w 亭63n 圃60E 旌87s 枪61n 亭3w 圃12E 旌37w 枪74n', // 26 捕风柱廊
  '月57w 泉7S 藤113N 仪122E 香6S 瓶138W 座31s 炉73n 圃34s 池69w 座55w 炉8S 圃49e 池6s 座29w 炉5S 圃109n 池89e 座80w 炉11S 圃12e 池115n 座123n 炉2S 圃27w', // 27 新月水坛
  '冠61n 珠89W 瓶92E 旗7S 泉85N 书8S 旌116E 炉50w 箱29s 簿26s 旌63e 炉42e 箱80N 簿6s 旌35w 炉4s 簿56w 旌65e 炉89n 箱87N 簿107s 旌1w 炉11E 箱97W 簿99n', // 28 雨王密藏
  '冠21W 盾2S 塔22E 旗23N 图24E 枪21n 旌3S 簿14N 座5S 座17N', // 29 主塔东门
  '断28N 翼24E 旗4S 图25W 锚27N 链3S 亭5s 箱18w 圃1w 亭14e 箱23e 座36N', // 30 逆折台
  '铃35n 仪61W 月6S 谱84E 书7S 风8S 亭58N 炉24w 旌4s 亭28e 炉54n 簿80E 旌12w 亭32w 炉9e 簿81W 旌78s 亭1w 炉41w', // 31 风铃穹道
  '泉64w 灯94N 茶101E 月10S 仪99W 池36s 圃79n 座95N 炉39s 池68e 圃62w 座97N 炉91n 池9s 圃11s 座42E 炉6w 池103n 圃33w 座84E 炉73w 池45w 圃117s', // 32 沉月池
  '翼46w 盾10S 书65E 花111N 锤52E 刃122W 圃58w 旌63e 座21s 枪74n 圃19s 旌11S 座98n 枪89n 圃24e 炉39E 座82w 枪43w 圃124s 炉91E 座54w 枪15w 圃80w 炉133E 座94w 枪29w 圃68w 炉120S 座130n', // 33 向日翼卫
  '仪88E 书85W 塔92E 旗79N 图12E 亭9S 座89w 簿4S 圃7n 亭17n 座10e 簿2S 圃20n 亭15n 座30n 簿24E 圃28n 亭33n 座43n 簿25W 圃53n 亭35n 座57n 簿1W', // 34 白石观城台
  '瓶68e 花81N 仪85W 蜂7S 苗82N 书89E 簿57e 圃41s 座77w 瓮43s 簿33e 圃91N 座51w 瓮18s 簿16s 圃84N 座47e 瓮26w 簿9s 圃74N 座98e', // 35 授粉暗室
  '盾19e 链84N 管104S 锤99W 闸94W 刃33E 枪41n 械5w 旌38w 箱107s 枪10e 械92S 旌14w 箱97s 枪63n 械29E 旌58w 箱94s 枪35w 械105S 旌56w 箱1W 枪88E 械89S', // 36 雹痕铁廊
  '杯61n 灯5S 泉49W 香56E 月91N 炉48E 圃59w 座38s 亭35s 炉63e 圃70n 座41W 亭21s 炉49w 圃19s 座24E 亭86n 炉73w 圃17s 座65W', // 37 冰盏坛
  '月12w 仪40E 灯5S 旗33N 茶37W 书44E 亭34N 炉4s 簿30n 亭24e 炉10w 座8S 簿2w', // 38 西桥龛
  '藤3w 刃36W 花23N 瓶44E 月3S 苗5N 亭4S 圃31s 枪16e 座37e 亭24n 圃11w 座43n 亭8e', // 39 银荆棘道
  '蝠6s 翼64N 仪74E 旗7S 谱71W 链65N 旌8e 亭19w 枪47n 旌37e 亭3w 箱78E 枪10e 旌72n 亭60w 箱67N 枪39e 旌75n 亭1w', // 40 黑羽吊廊
  '甲38n 旗7S 图75W 刃78E 锤74E 冠63N 旌26w 炉8S 箱4s 枪30e 旌35w 炉2S 箱73s 枪13w 旌9e 炉58N 箱43e 枪67s', // 41 王冠门卫
  '冠111n 剪143E 书131W 旗242S 珠226S 花257N 藤144W 刃4S 旌99e 炉95w 座73s 枪125n 圃114e 旌56s 炉75e 座47s 枪81w 圃133w 旌106w 炉151n 座98e 枪54w 圃16s 旌78e 炉8s 枪232w 圃37s 旌177n 炉40W 座238w 枪142e 圃104e 炉52E 炉167n 座158n 枪23s 旌28s 玫109n 炉31e 炉33w 圃18e 圃20w 亭270e 亭272w 座197e 座200w 亭174s 亭176s 池161e 池178w 亭237e 座235n 亭254w 座245n', // 42 荆花王座
  '藤91n 苗73W 图72E 香163S 书7S 杯60E 花85W 圃142N 瓮89w 簿56s 炉53s 圃104n 瓮82e 簿30s 炉63w 圃113n 瓮87w 炉27s 圃21s 瓮128n 炉166e 圃122w 瓮145n 簿5S 炉131e 圃13w 瓮11s 簿49W 炉109w 圃7s 瓮108e 簿9S 炉164e 圃84e 瓮148n', // 43 秘仪·枯荣
  '风98n 书161E 谱79W 月4S 链66W 仪152N 械96w 座60s 簿57s 旌87e 械113e 座33s 簿68w 旌122n 械94w 座91E 簿29s 旌36s 械102e 座63e 簿184s 旌187s 械132w 座53W 簿129e 旌3s 械38e 座105W 簿27w 旌11s 械147n 座154N 簿15s 旌9s 械66w 座65E 簿162n', // 44 秘仪·风眼
  '杯90n 月6S 图73W 珠149E 灯108E 瓶141N 泉4S 座78w 亭55s 簿52s 炉92e 座115n 亭85W 簿30s 炉62w 座69e 炉135N 簿26s 炉33s 座16s 炉61W 簿84e 炉119e 座48e 炉8S 簿2s 炉9s 座23e 炉121W 簿130e 炉6s 炉37W 簿59e 炉95e 座146n', // 45 秘仪·寒露
  '苗30n 书28W 蜂77E 花1S 瓶55N 瓮5S 簿31e 圃19W 座3s 瓮37w 簿50e 圃75W 座15e 瓮33e 簿5s 圃74E', // 46 晒种台
  '花55n 苗84W 杯90E 藤6S 瓶5S 座78N 亭44w 圃27s 瓮24s 座57e 亭74n 圃60E 瓮5s 座32w 亭52w 圃30E 瓮2s 座84s 亭9s', // 47 银叶温房
  '铃31n 藤5S 剪73E 谱46W 风72W 旗38N 花6S 圃33e 炉12w 亭16e 圃48n 座2S 炉35e 亭50n 圃8e', // 48 风铎花架
  '泉71N 茶76W 月91S 花70N 苗21E 瓶68N 杯29S 池72e 圃63w 座39s 瓮45s 池57e 圃80n 瓮41e 池12w 圃74e 瓮82e 池5w 圃17w 座33S 瓮97w 池22w', // 49 露水池
  '瓶41n 书70W 苗27E 花6S 杯5S 旗62N 簿31w 座7S 圃34e 瓮14s 簿58n 座18E 圃11w 瓮29w 簿3s 座56N', // 50 栽培小室
  '梯24s 灯51W 闸120N 绳108E 藤7S 箱26e 圃33w 械56n 座53n 箱13s 圃5s 械61W 座48e 箱31w 圃28e 械97N 座83n 箱105s 圃78n 械8S 座110w 箱89n 圃91W 械10E 座101S 箱103S 圃113w', // 51 旧藤梯
  '绳55n 谱80W 图83E 花64N 翼5S 书41W 风7S 旌53w 箱45e 簿23s 械26s 旌15s 箱81n 械38e 旌58e 箱51w 械78s 旌1s 箱19e 簿21W 械71s', // 52 风筝线轴
  '花39n 瓶67S 茶31W 书18E 杯54E 座79N 瓮32w 圃16s 簿20s 座30e 瓮50n 圃34W 簿8s 座53n 瓮74e 圃12E 簿68e', // 53 薄荷圃
  '藤18w 谱51E 灯9S 剪49W 断30N 苗54E 花52N 亭10s 圃7s 旌31w 亭33E 圃5w 旌15w 亭47w', // 54 长苔石桥
  '陶61n 苗98W 花6S 瓶102E 藤81N 瓮5S 箱51e 圃26s 簿29s 瓮59w 箱84n 圃7S 簿35w 瓮42e 箱5s 圃4S 簿76e 瓮56w 箱9s 圃79N 簿90w 瓮1S 箱11E', // 55 弃置花盆
  '杉53w 藤103N 图70E 花5S 茶102N 书61W 座73n 亭76n 炉34s 圃47e 座32s 亭108N 炉93n 圃78e 座96n 炉81W 炉16s 圃13s 座49e 炉41W 炉19s 圃1s 座126s', // 56 云杉树洞
  '灯22w 杯95N 瓶35E 花3S 苗43W 亭2S 炉16s 瓮39n 座18s 亭80w 炉1s 瓮42E 座3s 亭53n 炉50n 瓮21E 座88w 亭78w 炉55e 瓮5S', // 57 越冬棚
  '帐34w 书50E 灯6S 藤86N 绳87N 图21W 炉46n 座27s 旌57n 箱14s 炉32w 座7S 旌39e 箱74n 炉77n 座4S 旌61w 箱9e 炉79e 座30E 旌97w 箱91N 炉1w', // 58 悬藤营地
  '蝶33n 书30E 灯60S 苗11W 链58N 藤63W 圃31w 旌29e 座16s 亭19s 圃39n 旌41n 亭7s 圃9s 旌59w 座67N 亭3s 圃6W', // 59 蝶翼花室·花梯
  '蝶45s 花24N 谱49W 苗51E 泉2S 瓶23N 座52W 簿6e 旌38s 座25n 簿41e 圃54E 旌18e', // 60 蝶翼花室·前廊
  '盾45n 旗6S 仪17W 刃37E 锤32E 蝶58N 旌38e 圃19s 炉43w 枪22s 旌33w 圃56E 炉4s 枪17w 旌6s 圃49W 炉1s 枪68s 旌73w', // 61 蝶翼花室·卫所
  '蝶30w 泉6S 剪107E 花95N 香112E 瓶105W 藤7S 池56n 座20s 亭60e 圃18s 池28w 亭82n 圃22e 池54w 座9S 亭98n 圃45e 池80w 座27W 亭38e 圃64e', // 62 蝶翼花室·内庭
  '槊42e 盾85W 蝶74N 花7S 锤89E 枪80N 圃29s 械63n 箱27s 枪66n 圃44e 械49W 箱19s 枪4s 圃85n 械73N 箱1w 枪69e 圃93n 械25W 箱103s 枪10e 圃100s 械48E 箱71e', // 63 蝶翼花室·藏兵室「青丘春」
  '灯41n 杯32E 谱68W 月4S 香59N 蝶28W 炉39w 圃33e 座12s 簿15s 炉5s 圃44e 簿17e 炉10w 圃37w 座64W 簿66s', // 64 蝶翼花室·灯龛
  '杯33n 月9S 图68W 瓶67E 苗62E 圃45N 旌35e 亭10S 池65s 圃18w 旌49n 亭57E 池24e 圃63w 旌55s 炉43N 池53s 圃16w 旌12e', // 65 琉璃温床·阶台
  '瓶44n 泉72E 藤6S 苗31W 灯55N 花4S 圃32w 瓮26e 座14s 圃47e 瓮52w 簿7S 座28e 圃2s 瓮41w 簿11W', // 66 琉璃温床·前廊
  '盾48w 花72E 瓶5S 锤4S 刃55W 枪84N 簿30s 旌60e 炉33s 枪66n 簿28w 旌97N 炉14s 枪44e 簿78n 炉27E 炉3s 枪73w 簿80e 炉19W 炉91e 枪106E 簿9S', // 67 琉璃温床·卫所
  '闸38w 灯84N 仪56E 藤78S 图57W 瓶63E 箱52n 旌32s 械34s 箱54n 旌36w 簿85N 械23s 箱19s 旌50w 簿73N 械10s 箱64w 旌90w 簿79S 械1s 箱7S', // 68 琉璃温床·密道
  '槊30w 弓45E 花4S 瓶79N 锤37W 枪74N 械48n 圃24s 箱51n 枪12s 械46w 圃54E 箱66n 枪6s 械69n 圃27E 箱1w 枪64w 械96s', // 69 琉璃温床·藏兵室「穿花疾雨」
  '灯39n 杯54E 花4S 瓶28W 茶65N 炉41e 瓮28w 亭3S 座14s 炉11s 瓮46w 亭6S 座25e 炉59n 瓮1s 炉8S 座53e 炉17e 瓮36e', // 70 琉璃温床·灯龛
  '蜂53n 香51W 瓶87E 灯73S 链64N 花62N 亭22s 炉45e 旌25s 亭41w 炉47e 瓮11W 旌3s 亭27e 炉5s 瓮78N 旌72w 亭7s 炉58e 瓮2S', // 71 蜂巢悬廊·蜜阶
  '蜂48n 瓶45E 花98S 茶10W 杯104N 亭19W 瓮50e 圃20s 座23s 亭38w 瓮65n 圃4S 座98w 亭68n 瓮25e 圃1W 座40e 亭7s 瓮35e 圃6S', // 72 蜂巢悬廊·前廊
  '盾58n 图46W 刃72E 锤27E 蜂83N 旗37W 旌3S 枪50e 箱29s 炉56w 旌32s 枪77n 炉12s 旌52e 枪34e 箱10W 炉6s 旌79e 枪62e 箱73W 炉115e 旌104s 枪8s 箱111S 炉90E', // 73 蜂巢悬廊·卫所
  '蜂33e 泉80S 瓶15W 花92N 苗42E 圃91N 池25s 亭44n 座47n 圃23s 池11s 亭56E 座83w 圃59n 池61n 炉14E 座2s 圃88w 池65n', // 74 蜂巢悬廊·内庭
  '槊38w 蜂4S 盾45E 旗74N 锤3S 刃37W 枪20s 械50e 箱23s 旌56n 枪10s 弓55W 箱3s 旌34e 枪68n 械2S 箱7s 旌62e 枪100s 械73N 箱94s 旌89E 枪98s', // 75 蜂巢悬廊·藏兵室「潮汐军旗」
  '灯49n 瓶55W 书88E 蜂4S 香10W 月69N 簿32e 座28w 瓮12s 炉56n 簿51e 座84N 瓮15e 炉10s 簿34e 座2S 瓮77w 炉62e 簿17e 座6S 瓮73W', // 76 蜂巢悬廊·灯龛
  '藤70n 花10S 苗118W 铃119E 链113E 亭98N 圃56e 座23s 瓮26s 亭68w 圃87n 座9S 瓮36w 亭43e 圃66w 座117E 瓮74e 亭112s 圃14e 座13S 瓮48w 亭3w 圃78w 座114S 瓮106w 亭19w', // 77 藤蔓回廊·花阶
  '藤18w 杯112E 花7S 茶111W 灯100N 圃44n 簿6s 亭8S 座47n 圃22e 簿16w 亭10S 座70n 圃73n 簿42w 炉109W 座50e 圃24e 簿75e 炉3S 座66w 圃77e 簿80n', // 78 藤蔓回廊·前廊
  '盾50n 旗6S 刃111E 图12W 锤107E 藤7S 枪96N 旌40e 炉25w 枪59n 旌63n 圃9S 炉31e 枪3s 旌46w 圃55E 炉23w 枪68w 旌1w 圃33E 炉100s 枪88E 旌115W 圃103S 炉86n', // 79 藤蔓回廊·卫所
  '闸17w 绳58N 图89E 藤6S 链90W 箱43w 械5s 圃59N 簿21e 箱7s 械15w 圃61N 簿87s 箱41w 械35e 圃81E 簿10e 箱1w 械49e 圃91S 簿74s', // 80 藤蔓回廊·密道
  '槊38s 弓66E 锤78W 藤117N 花55E 枪6S 圃40e 旌70n 械73n 枪36w 圃16s 旌77E 械57w 枪53e 圃18s 炉118N 械103n 枪34w 圃13w 炉44E 械126w 枪100n 圃122w 炉110E 械1s 枪21e 圃78w 炉130W 械9S', // 81 藤蔓回廊·藏兵室「九尾渡川」
  '灯60n 茶55E 谱9S 月45W 香106N 藤34W 花128E 炉62e 座48w 圃29s 亭26s 炉50n 座84n 亭5s 炉42e 座46w 亭2s 炉76e 座92n 圃56W 亭113s 炉89n 座129n 圃11E 亭98n', // 82 藤蔓回廊·灯龛
  '铃20e 谱82W 旗7S 链6S 绳84E 旌67N 亭44n 箱9S 座41n 旌16w 亭22e 箱65N 座46e 旌39w 亭57n 箱11S 座2w 旌79w 亭26w 箱63N', // 83 白藤钟楼·引钟阶
  '钟54n 藤67N 图92E 铃4S 书88W 簿56e 亭41w 炉20s 圃17s 簿45e 亭51w 炉70N 圃89s 簿27w 亭22e 炉3S 圃86s 簿14w 亭83s 炉10S 圃73s', // 84 白藤钟楼·前廊
  '盾44w 书60E 铃108N 锤50E 刃51W 链70E 旌6S 枪64n 簿37s 炉67n 旌33w 枪52w 炉15s 旌49e 枪17s 簿40E 炉94n 旌97n 枪82w 簿5S 炉1s 旌130s 枪91n 簿110E 炉126s 旌111W 枪3s 簿21W', // 85 白藤钟楼·卫所
  '铃64w 藤150N 钟6S 管120E 谱97W 炉88n 簿53s 旌91n 座55s 炉68e 簿62w 旌39s 座30s 炉114n 簿86w 炉94e 座33e 炉16s 簿58e 炉109W 座141n 炉161w 簿13s 炉8S 座72e 炉119e 簿35e 炉4S 座9s 炉133n 簿2s 炉152N 座22s 炉130n 簿166w 炉159S 座184e', // 86 白藤钟楼
  '槊75n 锤61W 铃90E 藤126S 盾103N 枪3S 械73w 炉46s 箱43s 枪77e 械86n 炉51W 箱25s 枪58e 械61w 炉107N 箱28s 枪12s 械79e 炉81W 箱126e 枪123s 械121s 炉110N 箱130e 枪8s 械1s 炉30E', // 87 白藤钟楼·藏兵室「旋舞银岚」
  '灯48s 铃138N 钟77E 谱89W 香100W 月5S 座50e 簿80n 亭83n 炉36s 座27s 簿56w 亭71e 炉78w 座102n 簿128N 亭30e 炉53e 座14s 簿137W 亭109e 炉1s 座8s 簿122W 亭32e 炉139s 座119n 簿133W 亭20s 炉76e', // 88 白藤钟楼·灯龛
  '翼19e 花6S 仪43W 链30N 图36E 圃7s 亭4s 旌28N 座20e 圃14w 亭43s 旌52W 座9e 圃34e 亭38s 炉37S', // 89 天空花园·引阶
  '花38n 瓶25E 泉66S 苗31W 藤86N 风20E 池40e 圃32w 瓮22s 池66e 圃47n 座41W 瓮34n 池75e 圃12s 座69S 瓮83e 池8s 圃80e', // 90 天空花园·前廊
  '盾45w 翼98N 图63E 旗70E 花102S 锤57W 枪31s 炉34s 簿62n 旌59n 枪36w 炉99N 簿19s 旌17s 枪28e 炉73N 簿91e 旌15s 枪64w 炉77E 簿79e 旌1s 枪84e', // 91 天空花园·卫所
  '闸53e 灯92N 图49W 翼101S 绳42E 旌55W 箱65n 簿38s 械52w 旌34s 箱68n 簿43W 械26s 旌31s 箱61w 簿30E 械77n 旌22s 箱73n 簿25W 械8s 旌11s 箱85n 簿90E', // 92 天空花园·密道
  '槊67n 翼6S 刃128W 盾48E 锤125W 旗117N 枪65w 箱32s 械29s 旌69e 枪92n 弓5S 械39w 旌6s 枪89n 箱10S 械35e 旌74w 枪71e 箱3S 械107n 旌98n 枪13w 箱126S 械85w 旌49w 枪11e', // 93 天空花园·藏兵室「踏歌红缨」
  '仪57w 图106E 月4S 花83N 书56W 亭82N 座69n 簿38s 圃35s 亭71n 座14s 簿104W 圃51e 亭16s 座12s 簿86N 圃18e 亭41e 座63e 簿3S', // 94 天空花园·露台
  '翼24n 书4S 绳15W 谱14E 链35E 亭33N 旌15w 座5S 圃2s 亭20e 旌30N 座7E', // 95 落羽踏板
  '风11s 翼32N 仪25E 图16W 旗39S 亭31W 旌13e 簿33N 座24e 亭26n 旌1s 簿42N 座15e 亭3s 旌9e', // 96 集风翼台
  '花55S 苗93W 书24E 瓶98E 蜂53S 簿70N 亭63n 瓮56e 座66n 亭99e 瓮90e 簿67N 座30w 亭103e 瓮20w 簿95E 座32w 亭25w 瓮85s 簿18E 座43s 亭125w 瓮16w 簿34W 座8s', // 97 播种环道
  '泉65n 灯70E 月6S 香51W 杯147N 池67e 圃53w 炉37s 座24s 池26s 圃84n 炉80E 座49e 池87n 圃15s 炉31W 座19s 池61w 圃7s 炉5S 座145e 池91w 圃1s 炉110E 座138s 池131s 圃111W', // 98 净露天井
  '杯38s 珠100W 花96N 瓶104E 月4S 簿40e 瓮48w 炉73n 圃70n 簿26s 瓮16s 炉97N 圃57w 簿18s 瓮35w 炉55E 圃101n 簿76e 瓮13w 炉90N 圃125s 簿10s 瓮128s 炉110W', // 99 雪盏陈列室
  '管66n 链99E 闸6S 齿97W 泉92N 箱49W 械64w 炉31s 簿28s 箱55e 械88n 炉7S 簿45e 箱50w 械69e 炉4S 簿25w 箱9s 械73w 炉94N 簿36e 箱1S 械71e 炉103W 簿23e', // 100 铅管回路
  '塔47n 仪105S 书46W 闸114N 图45E 旌108s 箱39e 械55W 簿21s 旌57n 箱50e 械112N 簿2s 旌32e 箱106w 械4S 簿75n 旌15e 箱43e 械104S 簿70e 旌86n 箱26e 械7S 簿53e 旌78n', // 101 西塔腹
  '锚61n 绳77E 弓6S 灯100W 链94N 箱59w 械51e 枪26s 旌29s 箱47w 械84n 枪5S 旌42e 箱6s 械50e 枪92N 旌23w 箱9s 械56w 枪8S 旌122e 箱101n 械116e 枪89N 旌98e 箱1S 械104n', // 102 系缆暗桩
  '管12s 泉70N 苗28W 剪90E 花4S 藤3S 亭14e 池20w 座50n 亭38n 池10w 瓮37W 座34e 亭16e 池56n 瓮55W 座68n 亭53e 池26e 瓮1S', // 103 接雾长架
  '刃13n 仪13W 锤24E 旗1S 翼57N 花3S 旌5W 枪15e 座8e 旌21W 枪41e 圃25S 座26e 旌50e 枪43e 圃65W 座28e 旌52e', // 104 花刃连廊
  '断81n 花1S 仪51W 苗111N 泉122E 藤113N 座82n 圃41s 池63e 亭43s 座84e 圃21s 亭93n 座65e 圃45e 圃115N 亭23s 座95e 圃86e 圃11W 亭57e 座2s 圃25s 圃121W 亭106e', // 105 断穹花坛
  '风50n 图36E 链4S 谱37W 翼127N 仪46W 亭48w 旌42e 座21s 圃24s 亭60n 旌41n 圃35e 亭28w 旌53e 座7S 圃1s 亭78n 旌71e 座3S 圃116e 亭82n 旌89n 座128N 圃119e 亭125e 圃94n', // 106 逐风台
  '仪12e 图143W 花152E 月114S 灯181N 亭2S 座113n 簿4S 池21n 亭121n 座23n 簿111S 池116w 亭41n 座15e 簿6S 池43n 亭119w 座124n 簿144W 池134n 亭46e 座17e 簿182N 池62n 亭103e 座132n 簿146W 池127n 亭64n 座55n', // 107 摘星花园
  '泉9s 翼73N 风83E 链99W 锚8S 旌96W 亭27e 圃72N 圃58n 旌38w 亭96s 圃6S 圃60e 旌21w 亭53w 圃86E 圃29e 旌4w 亭35w 圃93W 圃63e 旌15e', // 108 雾滴浮梁
  '冠23s 仪45E 珠37W 月102N 旗5S 旌36E 炉25e 座49n 亭52n 旌21w 炉6s 座54E 亭38w 旌42n 炉70n 座9E 亭19w 旌2w 炉65n 座72E 亭93n 旌98n 炉82n 座1W 亭73W 座95n 炉55w 座46W', // 109 银冠回台
]

const ancillary='圃座旌亭簿池枪械箱炉瓮'
const q=PI/2,gold=0xf1bd68,oak=0x773e30,iron=0x283249,silver=0xe3edef
const amber=new Color(3.6,1.65,.46),dew=new Color(.41,2.4,1.87)
const sides=[-1,1],cream=0xffe3ae,bronze=0xb17642,pine=0x236943

export function* stations(layout){
  for(const {id,cells,h} of layout.zones.values()){
    for(const [n,token] of displays[id].split(' ').entries()){
      const key=token[0],t=cells[Number(token.slice(1,-1))-1],side=token.at(-1)
      const wall=side===side.toUpperCase(),r=-q*'NESW'.indexOf(side.toUpperCase())
      const x=t.x+(wall?-sin(r)*2.27:3.8),z=t.z-(wall?cos(r)*2.27:3.8)
      yield {id,n,key,t,x,h,z,r,wall}
    }
  }
}

// Warm and cool enamel families follow the botanical wings across floor levels.
function enamel(id){
  if(id>=59&&id<=94)return [0x87528c,0x21798e,0xac5925,0x387444,0x6883a6,0x374772][Math.floor((id-59)/6)]
  if([7,18,21,33,36,41,42,43,104].includes(id))return 0x9b2943
  if([5,6,11,12,13,15,16,51,52,100,101,102].includes(id))return 0x29546e
  if([20,24,27,32,37,45,49,98,99,103,108].includes(id))return 0x1f778a
  if([28,29,34,38,44,107,109].includes(id))return 0x4e3679
  return 0x187060
}

export function decorate(parts){
  const {layout,put,kit:k,m,cube,disc,drum,cap,candles,plane,ring,flower,raceme,rosette}=parts
  const metal=m.bronze
  const petal=grid(4,6,(u,v)=>[(2*u-1)*.34*sin(PI*v),v,.32*v*v+.13*sin(PI*u)])
  const bow=tube(Array.from({length:13},(_,i)=>[sin(i*PI/12)*.62,i/5,0]),.054)
  const hex=tube(Array.from({length:7},(_,i)=>[cos(i*PI/3),sin(i*PI/3),0]),.066,4,6)
  const crystal=new OctahedronGeometry()
  const inlay=new RingGeometry(.977,1,48)
  const lobe=grid(2,8,(u,v)=>[(2*u-1)*.43*sin(PI*v),v,0])
  const blade=grid(4,3,(u,v)=>{
    const a=2*u-1
    return [a*[.01,.76,1,.96][v*3],[0,.12,.92,1][v*3],(1-Math.abs(a))*.077]
  })
  const vial=rings([[0,.11],[.04,.15],[.29,.15],[.36,.06],[.46,.06],[.48,.078]],8,8)
  const bowl=rings([[0,.14],[.04,.15],[.08,.042],[.27,.042],[.37,.158],[.52,.17]],8,8)
  const leafArch=join(sides.map(s=>tube([[s*1.95,0,0],[s*1.95,2.3,0],[s*1.65,3.4,0],[s*.83,4,0],[0,4.64,0]],.08,5,12)))
  const cross=new RingGeometry(.91,1,16)
  const flourishes=[6,8,12].map(count=>[1,.82].map(a=>join(Array.from({length:count},(_,i)=>
    lobe.clone().scale(.72*a,a,1).translate(0,1.95-.5*a,0).rotateZ(i*PI*2/count)))))
  // Preserve the interaction mark at the centre. The broad petals and corners
  // lie inside the flat tile and never extend over the first stair tread.
  for(const {id,center:{x,z,h},kind,type} of layout.zones.values()){
    const c=enamel(id),p=front(put,x,h,z)
    const radial=kind==='glass'||kind==='garden'?0:kind==='vault'||kind==='belfry'?2:1
    const rays=[6,8,12][radial]
    const rot=PI/rays
    if(id===42){
      // A stone rose surrounds the throne between the two reliquaries. Smaller
      // rosettes continue down the aisle, away from the battle marker.
      for(const r of [4.32,4.54,5.02])p(inlay,metal,-3.8,.039,-11.4,r,r,1,gold,0,-q,0,72)
      for(let j=0;j<12;j++){
        const a=j*PI/6
        p(lobe,metal,-3.8+1.88*sin(a),.044,-11.4-1.88*cos(a),2.26,2.38,1,gold,-a,-q,0,68)
        p(lobe,m.plain,-3.8+1.99*sin(a),.048,-11.4-1.99*cos(a),1.83,2.07,1,c,-a,-q,0,62)
        p(k.star,metal,-3.8+4.78*sin(a),.05,-11.4-4.78*cos(a),.18,.231,.061,gold,-a,-q,0,69)
      }
      for(let i=1;i<=9;i++){
        const z=i*7.6
        p(inlay,metal,-3.8,.043,z,2.71,2.71,1,gold,0,-q,0,64)
        p(flourishes[1][0],metal,-3.8,.049,z,1.27,1.27,1,gold,0,-q,0,58)
        p(flourishes[1][1],m.plain,-3.8,.055,z,1.27,1.27,1,c,0,-q,0,57)
        p(k.crownMark,metal,-3.8,.048,z+.67,1.12,1.44,.042,gold,0,-q,0,62)
      }
    }
    const hasMark=['休息','入口','祭坛','宝箱','连接'].includes(type)||id===92
    p(disc,m.edge,0,hasMark?.029:.046,0,2.88,2.88,1,0x465569,0,-q,0,66)
    if(!hasMark){
      const key=displays[id][0]
      p(plane,m.edge,0,.049,0,2.16,2.16,1,c,PI/4,-q,0,46)
      const motif=(g,u,v,w,b,a=0,tint=gold)=>p(g,metal,u,tint===iron?.066:.058,v,w,b,.044,tint,0,-q,a,42)
      if(id>=71&&id<=76){
        for(const a of [0,2*PI/3,-2*PI/3])motif(hex,.64*cos(a),.64*sin(a),.62,.62)
      }else if(key==='风'||key==='闸'||key==='钟'){
        for(let i=0;i<5;i++)motif(petal,0,0,.93,1.43,i*PI/2.5)
      }else if('翼雁蝠蝶'.includes(key)||id>=59&&id<=64){
        for(const s of sides)for(let j=0;j<4;j++)motif(lobe,0,0,.69,1.44-.12*j,s*(.74+j*.42),j%2?silver:gold)
      }else if('冠甲盾刃弓槊'.includes(key)){
        motif(k.escutcheon,0,1.12,1.06,2.12)
        motif(k.crownMark,0,.23,.66,.86,0,iron)
      }else if('泉雨月灯杯'.includes(key))motif(k.moon,0,0,1.24,1.24,.74,silver)
      else motif(k.star,0,0,1.39,1.39)
    }
    p(flourishes[radial][0],metal,0,.052,0,1.1,1.1,1,gold,rot,-q,0,47)
    p(flourishes[radial][1],m.plain,0,.056,0,1.1,1.1,1,c,rot,-q,0,39)
    for(const a of [1.62,2.77,2.88])p(inlay,metal,0,.059,0,a,a,1,gold,0,-q,0,55)
    for(const s of sides)for(const t of sides){
      p(plane,m.edge,2.43*s,.033,2.43*t,1.17,1.17,1,c,PI/4,-q,0,48)
      p(k.star,metal,2.43*s,.046,2.43*t,.47,.74,.064,gold,-s*t*PI/4,-q,0,39)
    }
  }
  // A pair of woven borders leads out through each actual door, never a
  // blank arcade. Portal and lever markings take precedence at the sill.
  for(const {cell,other,angle,x,h,z,stair,gate} of layout.arches){
    if(stair||gate)continue
    for(const [j,t] of [cell,other].entries()){
      if(t===t.zone.center||t.zone.kind==='span'||t.zone.kind==='throne')continue
      const p=front(put,x,h,z,angle+(j?0:PI)),c=enamel(t.id)
      p(plane,m.edge,0,.022,1.89,3.74,3.78,1,c,0,-q,0,45)
      for(const s of sides){
        p(cube,metal,1.72*s,.033,1.89,.069,.012,3.78,gold,0,0,0,40)
        p(k.star,metal,1.43*s,.04,3.41,.21,.28,.061,gold,0,-q,0,32)
      }
      p(k.star,metal,0,.041,1.84,.68,1.36,.051,gold,0,-q,0,40)
    }
  }
  const pieces=[...stations(layout)]
  gardensAndGalleries(parts,crystal,inlay,lobe,pieces)
  const shaft=drum.clone()
  const sculpt=sculptures(parts,{crystal,hex,petal,blade,leafArch,inlay,bow,dew,amber})
  for(const item of pieces){
    if(ancillary.includes(item.key))continue
    const {id,x,h,z,r,key,n,wall}=item,hue=enamel(id)
    if(!n||key==='玫'){
      Object.assign(layout.block(x,z,2.2,wall?.96:2.2,id===56?9.2:7.7),{layer:h,angle:r,craft:key})
      sculpt(item,hue)
      continue
    }
    const work='图谱剪齿锚香锤茶珠苗'.includes(key)
    Object.assign(layout.block(x,z,2.19,.87,work?3.75:5.18),{layer:h,angle:r,craft:key})
    // Thin shafts support distant bells and pennants. Keep these with their
    // fixtures when the standard candle-sized drums are culled.
    const visible=(g,mat,X,Y,Z,w,b,d,c,yaw,rx,rz,range)=>{
      const far=Math.max(w,b,d)>.24?53:36
      put(g===drum&&w<.16?shaft:g,mat,X,Y,Z,w,b,d,c,yaw,rx,rz,Math.min(far,range))
    }
    const p=front(visible,x,h,z,r)
    const wood='书瓶绳闸弓刃'.includes(key)||work
    const col=wood?oak:hue
    const box=(u,y,v,w,b,d,c)=>p(cube,c===oak?m.plain:metal,u,y,v,w,b,d,c)
    const rod=(u,y,v,a,b,c,rz=0)=>p(drum,metal,u,y,v,a,b,a,c,0,0,rz)
    const hoop=(u,y,v,a,c=gold,rx=0,ry=0)=>p(ring,metal,u,y,v,a,a,1,c,ry,rx)
    const gem=(u,y,v,a,b,c=dew)=>p(crystal,m.glow,u,y+b/2,v,a,b/2,a,c)
    const wax=(u,y,v,count)=>candles(x+cos(r)*u+sin(r)*v,h+y,z-sin(r)*u+cos(r)*v,count,.16)
    const bloom=(u,y,v,a,c)=>{p(flower,m.plain,u,y,v,a,a,a,c,0,.62,0,30);gem(u,y+.16*a,v+.17*a,.14*a,.48*a,amber)}
    // Each display reads across the bay. Open decks keep the sky visible
    // between the ribs, covered wings have their own enamel and stained glass.
    const garden='泉花藤蝶苗蜂灯'.includes(key)
    if(wall&&n<4){
      const height=4.98,jamb=1.99
      if(garden){
        p(leafArch,metal,0,0,-.53,jamb/1.95,height/4.64,1,gold)
        for(const s of sides){
          for(let j=0;j<3;j++){
            const u=s*(jamb-.49*j),y=height*(.66+.11*j)
            p(rosette,m.plain,u,y,-.44,.52,.54,.5,pine,j,0,0,36)
            p(raceme,m.plain,u,y,-.32,.66,.52+.19*cos(j+id),.7,id%2?0xdb9be6:cream,j,0,0,33)
          }
        }
      }else{
        const rise=height-3.83
        p(k.archivolt,m.edge,0,3.83,-.45,jamb,rise,.31,0x8b9aa9,0,0,0,50)
        p(k.giltRib,metal,0,3.83,-.38,jamb,rise,.085,gold,0,0,0,51)
        for(const s of sides){
          p(k.clusteredPier,m.edge,s*jamb,0,-.54,.136,3.84,.158,iron)
          for(const y of [.14,1.19,3.71])p(k.abacus,metal,s*jamb,y,-.54,.193,.14,.21,gold)
        }
      }
    }
    // In the outer bays the craft determines what is laid out on the bench.
    // A recessed tool rail, joinery and lit wax sit at hand height.
    if(work){
      box(0,1.12,0,4.3,.16,1.7,oak)
      box(0,1.03,0,4.25,.056,1.62,gold)
      for(const s of sides){
        const a=s*1.77
        for(const v of [-.58,.58]){
          box(a,.54,v,.21,1.08,.22,oak)
          for(const y of [.11,.91])box(a,y,v,.27,.12,.25,bronze)
        }
        box(a,.28,0,.21,.14,1.44,oak)
        box(a,2.31,-.67,.16,2.24,.18,oak)
        p(k.garnet,metal,a,3.44,-.67,.093,.25,.094,gold)
        box(a,1.52,-.64,.18,.21,.2,bronze)
        p(k.star,metal,a,1.54,-.52,.084,.122,.055,gold)
      }
      box(0,.31,-.54,3.59,.16,.18,oak)
      box(0,3.28,-.65,3.95,.18,.19,oak)
      box(0,3.42,-.65,4.13,.072,.26,gold)
      for(let j=-1;j<=1;j++){
        const u=j*1.08
        box(u,.85,.39,1,.31,.65,hue)
        box(u,.86,.733,.88,.245,.047,bronze)
        box(u,.86,.758,.81,.201,.046,oak)
        rod(u,.86,.79,.066,.14,gold,q)
      }
      wax(-1.54,1.2,.38,3)
      const scroll=(u,v,ry)=>{
        p(drum,m.plain,u,1.305,v,.093,.72,.093,cream,ry,q)
        p(drum,metal,u,1.305,v,.111,.128,.111,hue,ry,q)
      }
      const tools='齿剪锤锚'.includes(key)
      if(tools){
        for(let j=-6;j<=6;j++)
          box(j*.25,2.22,-.72,.236,1.9,.12,j%2?oak:iron)
        box(0,2.98,-.55,3.42,.086,.1,gold)
        for(let i=-2;i<=2;i++){
          const u=i*.61,b=.61+.21*cos(i+id)
          rod(u,2.98-b/2,-.41,.041,b,i%2?oak:gold)
          if(key==='齿'){
            p(k.ratchet,metal,u,2.87-b,-.32,.62,.62,.65,i%2?bronze:silver)
            rod(u,2.87-b,-.31,.07,.14,gold,q)
          }else if(key==='剪'||i%2){
            p(cross,metal,u,2.95,-.4,.111,.111,.12,gold)
            for(const s of sides)p(blade,metal,u+s*.02,2.23-b*.81,-.34,.079,.77,.6,silver,0,0,.21*s)
          }else box(u,2.92-b,-.36,.48,.16,.2,silver)
        }
        // Spare links and a hammer on the repair surface.
        box(.97,1.28,.35,1.31,.11,.11,oak)
        box(1.53,1.33,.35,.3,.22,.61,iron)
        if(key==='锚'){
          for(let j=0;j<5;j++)hoop(-.61,1.25+.081*j,0,.37,j%2?bronze:cream,q)
        }else{
          p(k.ratchet,metal,-.56,1.28,.09,1.09,1.09,.54,bronze,0,q)
          p(drum,metal,-.56,1.31,.09,.14,.14,.14,iron)
        }
      }else if(key==='图'||key==='谱'){
        box(0,2.32,-.64,2.76,1.61,.08,cream)
        for(const y of [1.54,3.11])rod(0,y,-.56,.064,3.1,bronze,q)
        if(key==='图'){
          p(cross,metal,-.55,2.31,-.565,.61,.61,1,hue)
          p(k.star,metal,-.55,2.31,-.52,.39,.69,.11,iron,0,0,.3)
          for(let j=0;j<6;j++){
            box(.61,2.85-j*.181,-.577,.88+.22*cos(id+j),.027,.025,bronze)
            p(k.star,metal,.02,2.86-j*.181,-.518,.046,.071,.098,hue)
          }
        }else{
          for(let j=-2;j<=2;j++)box(0,2.32+j*.16,-.58,2.32,.023,.03,bronze)
          for(let i=-4;i<=4;i++){
            const u=.25*i,y=2.31+Math.round(2*sin(i+id))*.16
            p(drum,metal,u,y,-.53,.061,.04,.076,iron,0,q)
            box(u+.044,y+.139,-.52,.028,.28,.034,iron)
          }
        }
        for(const s of sides){
          p(cube,m.plain,s*.35,1.26,.15,.68,.094,.95,cream,0,0,s*.088)
          for(let j=-2;j<=2;j++)box(s*.37,1.323,.169+j*.151,.44,.016,.029,bronze)
        }
        for(let i=0;i<3;i++)scroll(1.1+.24*i,.04,.22)
      }else{
        for(const a of [1.9,2.55])box(0,a,-.45,3.45,.099,.61,oak)
        for(const s of sides)for(let j=-3;j<=3;j++){
          const u=j*.46,b=1.95+(s>0?.65:0)
          if(key==='苗'){
            p(vial,m.plain,u,b,-.39,1.1,.56,1.1,j%2?bronze:hue)
            p(rosette,m.plain,u,b+.21,-.39,.193,.24,.19,j%2?pine:0x6fac68,j,0,0,28)
          }else if(key==='珠'){
            p(k.escutcheon,metal,u,b,-.4,.178,.5,.08,hue)
            gem(u,b+.12,-.31,.094,.23,j%2?amber:dew)
          }else{
            p(key==='茶'?bowl:vial,metal,u,b,-.39,1,.8,1,j%2?gold:hue)
            if(key==='香')rod(u,b+.39,-.39,.081,.066,gold)
          }
        }
        for(const i of [-1,0,1]){
          const u=.81*i
          if(key==='苗'){
            p(vial,m.plain,u,1.21,.23,1.92,.69,1.92,bronze)
            p(rosette,m.plain,u,1.51,.23,.42,.57,.42,pine,i,0,0,34)
            bloom(u,1.75,.22,.26,i?cream:0xdda1e8)
          }else if(key==='珠'){
            box(u,1.34,.25,.72,.25,.68,hue)
            box(u,1.48,.25,.74,.059,.69,gold)
            gem(u,1.53,.25,.22,.58,i?dew:amber)
          }else{
            p(bowl,metal,u,1.21,.22,1.74,i?.86:1.36,1.74,i?hue:gold)
            if(key==='香')for(let j=-1;j<=1;j++)rod(u+.077*j,i?1.88:2.16,.23,.017,.64,bronze,sin(j)*.21)
          }
        }
        scroll(1.48,.21,-.32)
      }
      continue
    }
    // The water gardens drain into low basins. Instruments stand on paired legs.
    if('泉花藤蝶'.includes(key)){
      box(0,.14,0,4.26,.28,1.68,iron)
      box(0,.65,0,3.91,.79,1.42,hue)
      for(const y of [.32,1.08])box(0,y,0,4.14,.13,1.61,gold)
      box(0,1.17,0,3.98,.07,1.54,iron)
      for(let i=-3;i<=3;i++){
        p(petal,metal,.52*i,.97,.74,.64,.89,.23,i%2?0x3d9e84:0x93bc64,0,0,PI+.5*sin(i*3+id))
        if(key==='泉')p(drum,m.glow,.52*i,.64,.811,.051,.87,.051,dew)
      }
    }else if('仪风钟弓管铃绳'.includes(key)){
      for(const s of sides){
        box(1.47*s,.13,0,.82,.26,1.62,iron)
        rod(1.47*s,.62,0,.27,.85,col)
        for(const y of [.29,.93])rod(1.47*s,y,0,.34,.095,gold)
      }
      box(0,.48,0,3,.15,.17,gold)
      box(0,1.06,0,4.29,.28,1.56,col)
      box(0,1.16,0,4.31,.065,1.6,gold)
    }else{
      box(0,.13,0,4.27,.26,1.7,iron)
      box(0,.63,0,4,.8,1.39,col)
      for(const y of [.29,1.02])box(0,y,0,4.15,.075,1.52,gold)
      box(0,1.13,0,4.3,.15,1.7,wood?oak:iron)
      for(let j=-2;j<=2;j++){
        box(.78*j,.65,.71,.69,.55,.065,iron)
        box(.78*j,.65,.76,.26,.06,.07,gold)
      }
    }
    for(const s of sides){
      const u=s*1.84
      rod(u,1.54,.48,.105,.7,gold)
      p(cap,metal,u,1.92,.48,.24,.21,.24,gold,0,PI)
      gem(u,2,.48,.14,.52,amber)
    }
    switch(key){
      case '断':
        for(const s of sides){
          const a=s*1.36,b=s===1?2.83:1.41
          p(k.clusteredPier,m.edge,a,1.2,0,.37,b,.47,silver)
          for(const y of [1.21,1.47,b+1.05])p(k.abacus,metal,a,y,0,.45,.2,.5,bronze)
          p(k.thorn,metal,a,b+1.21,.26,.44,.56,.23,cream,s>0?PI:0)
          p(raceme,m.plain,a,1.51,.45,.54,.64,.47,pine)
        }
        for(let i=-2;i<=2;i++)p(k.slab,m.edge,i*.38,1.46,.04,.61,.27,.87,i%2?0x8599a8:0xaba797,.14*i,0,.16*i)
        p(k.moon,metal,0,3.08,-.31,.89,.89,.42,gold,0,0,.92)
        break
      case '钟': case '仪': case '月': case '风': case '闸':
        rod(0,1.48,0,.35,.58,gold)
        hoop(0,2.88,0,1.35)
        hoop(0,2.88,0,1.22,hue)
        if(key==='仪'){
          for(const a of [-.82,.82])hoop(0,2.88,0,1.18,gold,.42,a*.79)
          p(ring,metal,0,2.88,0,1.34,.83,1,silver,0,1.25)
        }else if(key==='月')p(k.moon,metal,0,2.88,0,1,1,.98,silver,0,0,.7)
        else if(key==='闸'){
          for(let i=-3;i<=3;i++)box(i*.39,2.65,-.28,.31,2.83,.21,oak)
          for(const y of [1.6,3.66])box(0,y,-.12,3,.13,.11,iron)
          p(k.ratchet,metal,0,2.88,.1,2,2,1,gold)
        }else{
          for(let i=0;i<12;i++){
            const a=i*PI/6
            if(key==='钟')p(k.star,metal,sin(a),2.88+cos(a),0,.065,.16,.11,gold,0,0,-a)
            else p(petal,metal,0,2.88,0,.78,1.17,1,i%2?hue:silver,0,0,a)
          }
          if(key==='钟')for(const a of [-.76,1.22])rod(.48*sin(a),2.88+.48*cos(a),.1,.052,1.06,silver,-a)
        }
        gem(0,2.66,.24,.22,.5)
        break
      case '链': case '铃': case '管':
        for(const s of sides)rod(1.47*s,2.66,-.24,.087,3,gold)
        box(0,4.18,-.24,3.25,.19,.31,iron)
        for(let i=-2;i<=2;i++){
          const u=.57*i,b=1.43+.48*cos(i+id)
          if(key==='链'){
            for(let j=0;j<6-Math.abs(i);j++)p(cross,metal,u,3.89-j*.4,-.24,.14,.29,1,j%2?silver:gold,j%2?1:0)
            gem(u,1.32+.4*Math.abs(i),-.24,.16,.34)
          }else{
            rod(u,4.1-b/2,-.24,key==='管'?.19:.032,b,gold)
            if(key==='铃')p(k.lampBell,metal,u,3.72-b,-.24,.8,1.42,.8,gold)
            gem(u,(key==='铃'?3.42:3.81)-b,-.24,.13,.32,amber)
          }
        }
        break
      case '书': case '瓶': case '杯':
        for(const s of sides)box(s*1.44,2.45,-.24,.13,2.5,.77,oak)
        for(let j=0;j<3;j++){
          const y=1.28+j*.82
          box(0,y,-.24,3,.1,.84,gold)
          for(let i=-3;i<=3;i++){
            const u=i*.38,b=.53+.14*cos(i*4+j+id)
            if(key==='书'){
              box(u,y+.05+b/2,-.11,.31,b,.51,[oak,hue,iron][(i+3+j)%3])
              for(const v of [.15,b-.05])box(u,y+v,.16,.3,.036,.03,gold)
            }else{
              p(key==='杯'?bowl:vial,metal,u,y+.05,-.1,.91,b*1.8,.91,i%2?gold:hue)
              if(key==='瓶')gem(u,y+b*.72,-.1,.08,.19,j%2?dew:amber)
            }
          }
        }
        break
      case '刃': case '盾': case '弓': case '旗':
        for(const y of [1.54,3.36])box(0,y,-.27,3.1,.16,.19,oak)
        for(let i=-2;i<=2;i++){
          const u=i*.63
          rod(u,2.7,-.14,.044,3,oak)
          if(key==='弓')p(bow,metal,u,1.41,-.1,.68,1,1,gold)
          else if(key==='刃'){
            p(blade,metal,u,1.31,0,.126,2.04,1,silver)
            rod(u,3.57,0,.062,.52,oak)
            p(k.garnet,metal,u,3.79,0,.103,.25,.13,gold)
            p(k.star,metal,u,3.34,.092,.084,.116,.09,hue)
            box(u,3.34,0,.58,.1,.15,gold)
          }else p(cap,metal,u,4.14,-.14,.14,.58,.14,gold)
        }
        if(key==='盾'||key==='旗'){
          p(key==='盾'?k.escutcheon:k.pennon,metal,0,1.41,.3,1.21,2.38,.24,gold)
          p(key==='盾'?k.escutcheon:k.pennon,metal,0,1.48,.34,1.13,2.25,.23,hue)
          p(k.moon,metal,0,2.72,.48,.61,.61,.4,gold,0,0,.94)
        }
        break
      case '蝶': case '翼':
        hoop(0,2.82,-.28,1.51)
        rod(0,1.96,0,.059,1.5,gold)
        gem(0,2.43,0,.22,.7)
        for(const s of sides){
          if(key==='蝶'){
            for(const d of sides){
              p(petal,metal,0,2.85,0,2.5,d>0?1.94:1.43,1,hue,0,0,s*(d>0?.84:2.35))
              hoop(.85*s,2.88+d*.72,.31,.32)
              gem(.85*s,2.72+d*.72,.36,.13,.32,amber)
            }
          }else for(let j=0;j<8;j++)
            p(petal,metal,0,2.61,.026*j,.83,2.14-j*.125,.72,j%3?silver:gold,0,0,s*(.76+j*.14))
        }
        break
      case '绳':
        rod(0,2.17,0,.14,3.25,iron,q)
        for(const s of sides){
          rod(1.18*s,2.17,0,.84,.16,oak,q)
          box(1.42*s,1.75,0,.16,1.12,.32,gold)
        }
        for(let j=-7;j<=7;j++)rod(j*.144,2.17,0,.69,.139,j%3?gold:oak,q)
        break
      case '蜂':
        rod(0,1.55,0,.13,.72,gold)
        for(let i=-1;i<=1;i++)for(let j=0;j<3-Math.abs(i);j++){
          const u=i*.77,y=2.82+(j-1+.5*Math.abs(i))*.89
          p(hex,metal,u,y,0,.51,.51,1,gold)
          gem(u,y-.23,0,.22,.49,amber)
        }
        break
      case '塔': case '冠': case '灯':
        for(let i=-2;i<=2;i++){
          const u=i*.6,b=key==='冠'?1+.77*(1-Math.abs(i%2)):2.36-.58*Math.abs(i)
          rod(u,1.21+b/2,0,.23,b,key==='灯'?iron:hue)
          for(const y of [1.33,1.2+b])rod(u,y,0,.3,.14,gold)
          if(key==='灯')gem(u,1.31+b,0,.23,.75,amber)
          p(cap,metal,u,(key==='灯'?2.38:1.63)+b,0,.31,.81,.31,key==='塔'?iron:gold)
          if(key==='冠')gem(u,1.21+b,.28,.12,.34)
        }
        break
      case '泉': case '花': case '藤':
        for(let i=-1;i<=1;i++){
          const u=i*.98,b=i===0?1.62:.64
          p(k.urn,metal,u,1.21,0,1.76,b*1.73,1.76,hue)
          p(cross,metal,u,1.2+b,0,.36,.36,1,gold,0,-q,0,33)
          if(key==='泉'){
            p(drum,m.glow,u,1.21+b,0,.32,.04,.32,dew)
            for(let j=-1;j<=1;j++)p(drum,m.glow,u+j*.11,1.25+b/2,.42,.046,b,.046,dew)
            gem(u,1.29+b,0,.14,.61)
          }else{
            for(let j=0;j<7;j++)p(petal,metal,u,1.1+b,0,.72,1.24,.74,j%2?hue:silver,0,0,(j-3)*.38)
            for(const s of sides)gem(u+.26*s,1.62+b,.26,.16,.48,i?amber:dew)
            if(key==='藤')for(let j=0;j<6;j++)
              p(petal,metal,u+.13*sin(j*2),2.15+b-.38*j,.62,.68,.73,.46,j%2?0x367e4f:0x80ae76,0,0,PI+.57*(j%2?1:-1))
          }
        }
        break
    }
  }
  fittings(parts,pieces,{crystal,inlay,blade,vial,leafArch})
}

// Low fittings flank the routes. Tall pieces occupy the same four-bay
// crossings as the existing garden beds and never sit on an arrival square.
function fittings({layout,put,m,kit:k,lanterns,cube,drum,cap,flower,raceme,rosette},pieces,{crystal,inlay,blade,vial,leafArch}){
  const metal=m.bronze
  const cape=grid(8,6,(u,v)=>[(u-.5)*(1-.24*v),v-.15*(1-v)*Math.abs(2*u-1),.094*sin(u*15+v*2)+.29*(1-v)**2])
  const branch=join(Array.from({length:6},(_,i)=>rosette.clone().scale(.69,.68,.59).rotateY(i).translate((i-2.5)*.59,0,.16*sin(i*4))))
  const flowers=join(Array.from({length:4},(_,i)=>flower.clone().scale(.49,.52,.47).rotateY(i).rotateX(.34).translate((i-1.5)*.87,.17*sin(i*3),0)))
  const edge=join(sides.flatMap(s=>[
    cube.clone().scale(4.02,.094,.085).translate(0,0,.82*s),
    cube.clone().scale(.093,.094,1.71).translate(1.98*s,0,0)
  ]))
  const shaft=drum.clone()
  const profiles={
    亭:[2.25,1.04,7.6],旌:[1.73,.78,6.8],圃:[2.19,.94,2.3],座:[2.09,.85,2.1],
    簿:[2.02,1.04,2.18],箱:[1.99,.82,2.8],械:[1.99,.88,2.73],枪:[1.84,.77,4.46],
    炉:[1.19,.89,4.08],池:[1.81,1.81,3.13],瓮:[2.16,.91,2.52]
  }
  for(const {key,id,n,r,x,h,z} of pieces){
    if(!ancillary.includes(key))continue
    const c=enamel(id),variant=(id+n)%3
    const [w,d,H]=profiles[key]
    Object.assign(layout.block(x,z,w,d,H),{layer:h,angle:r,craft:key})
    const p=front((g,mat,X,Y,Z,w,b,d,C,yaw,rx,rz,range)=>{
      const far=Math.max(w,b,d)>1?61:Math.max(w,b,d)>.32?43:27
      put(g,mat,X,Y,Z,w,b,d,C,yaw,rx,rz,Math.min(range,far))
    },x,h,z,r)
    const block=(u,y,v,a,b,d,t,rz=0)=>p(cube,t===oak?m.plain:metal,u,y,v,a,b,d,t,0,0,rz)
    const post=(u,y,v,a,b,t)=>p(shaft,metal,u,y,v,a,b,a,t)
    const light=(u,y,v,a,t=amber)=>p(crystal,m.glow,u,y,v,.19*a,.47*a,.19*a,t)
    const lamp=(u,y,v)=>lanterns.push(V(x+cos(r)*u+sin(r)*v,h+y,z+cos(r)*v-sin(r)*u))
    const flowerColor=id>=59&&id<65?0xcf8edd:id>=71&&id<77?0xffc354:id===42?0xda4f81:variant?cream:0xb69bde
    const bed=(y,a)=>{
      p(branch,m.plain,0,y,0,a,1,1,variant?pine:0x32866b,0,0,0,38)
      p(flowers,m.plain,0,y+.32,.17,a,1,1,flowerColor,0,0,0,34)
    }
    // Shared trestles have different surfaces. Writing slates angle towards
    // the seat. Seed pots and brass tools use the whole horizontal board.
    if('簿械瓮座'.includes(key)){
      const y=key==='座'?.63:1.04
      for(const s of sides){
        block(s*1.51,y/2,0,.29,y,1.14,oak)
        block(s*1.51,.11,0,.42,.18,1.32,bronze)
        block(s*1.51,y-.18,0,.38,.12,1.23,gold)
      }
      block(0,y,0,3.86,.19,1.48,oak)
      block(0,y-.1,0,3.97,.075,1.53,gold)
      block(0,.32,0,3.02,.17,.19,bronze)
    }
    switch(key){
      case '座':
        block(0,.83,.09,3.46,.22,1.09,c)
        for(let j=-3;j<=3;j++){
          const b=1.01+.22*cos(j)
          block(.46*j,.63+b/2,-.59,.41,b,.14,oak)
          p(k.star,metal,.46*j,b+.43,-.49,.117,.177,.12,gold)
        }
        for(const s of sides){
          block(1.76*s,1.16,0,.161,.13,1.29,gold)
          post(1.76*s,1.09,.49,.073,.53,bronze)
          p(cube,m.plain,1.19*s,1.14,-.29,.72,.44,.49,s===1?cream:c,.09,.21,s*.19)
        }
        break
      case '簿':
        for(let j=0;j<4;j++){
          const u=-1.34+.06*j
          p(cube,m.plain,u,1.23+.17*j,-.07,.88,.147,.58,j%2?c:oak,j*.17)
          block(u,1.23+.17*j,.25,.64,.06,.051,gold)
        }
        for(const s of sides){
          p(cube,m.plain,.35*s,1.25,0,.69,.134,1.07,cream,0,0,s*.085)
          for(let j=-2;j<=2;j++)block(.34*s,1.344,j*.19,.49,.014,.028,bronze,s*.085)
        }
        post(1.31,1.39,0,.162,.55,gold)
        light(1.31,1.81,0,.41)
        lamp(1.31,1.78,.21)
        break
      case '瓮':
        for(let i=-2;i<=2;i++){
          const u=i*.727,a=.84+.29*cos(i+id)
          p(vial,m.plain,u,1.14,0,2.21,a*1.67,2.21,(i+variant)%2?bronze:c)
          p(rosette,m.plain,u,1.13+a*.74,0,.38,.47,.42,pine,i,0,0,36)
          if(i%2===variant%2)light(u,1.33+a*.81,0,.34,dew)
        }
        break
      case '械':
        block(0,1.23,0,3.67,.16,1.23,iron)
        for(let j=-1;j<=1;j++){
          const u=j*1.16,b=.62+.19*sin(id+3*j)
          block(u,1.31+b/2,-.15,.81,b,.68,bronze)
          p(inlay,metal,u,1.31+b/2,.22,.25,.25,.74,gold)
          post(u,1.47+b,-.15,.09,.32,silver)
        }
        block(.71,1.44,.48,1.38,.15,.18,oak)
        block(1.26,1.53,.48,.27,.38,.46,silver)
        break
      case '箱':
        for(let j=-1;j<=1;j++){
          const u=1.29*j,b=1.31+.27*cos(j+id)
          block(u,b/2,0,1.24,b,1.42,oak)
          for(const s of sides)block(u+.36*s,b/2,0,.103,b+.05,1.51,bronze)
          block(u,b*.51,.73,.126,1.49,.047,gold,.74)
          if((j+variant)%2===0){
            post(u,b+.49,0,.5,.98,oak)
            for(const y of [.11,.84])post(u,b+y,0,.53,.107,bronze)
          }
        }
        break
      case '枪':
        block(0,.17,0,3.62,.33,1.33,iron)
        for(const s of sides)block(1.44*s,1.34,-.31,.18,2.48,.27,oak)
        for(const y of [.64,2.47])block(0,y,-.19,3.33,.21,.29,bronze)
        for(let i=-2;i<=2;i++){
          const u=i*.61,b=2.83+.32*cos(i+variant)
          post(u,b/2+.26,.12,.059,b,oak)
          p(blade,metal,u,b+.24,.12,.176,.97,1.31,silver,0,0,PI)
          p(cap,metal,u,b+.58,.12,.162,.82,.16,gold)
          if(i%2===0)p(k.escutcheon,metal,u,.86,.35,.43,1.27,.186,c)
        }
        break
      case '池':
        p(drum,m.edge,0,.27,0,1.79,.54,1.79,silver)
        post(0,.61,0,1.68,.14,gold)
        p(drum,m.tide,0,.7,0,1.57,.071,1.57,0x309b92)
        post(0,1.37,0,.15,1.36,bronze)
        for(let j=0;j<5;j++){
          const a=j*tau/5
          p(flower,metal,sin(a)*.83,1.92,cos(a)*.83,.59,.74,.65,j%2?silver:gold,a)
          p(shaft,m.glow,sin(a)*.83,1.33,cos(a)*.83,.047,1.24,.047,dew)
        }
        light(0,2.37,0,1.36,dew)
        break
      case '圃': case '亭':
        p(cube,m.edge,0,.42,0,4,.84,1.71,0x819598)
        for(const y of [.14,.79])p(edge,metal,0,y,0,1,1,1,gold)
        bed(.83,.98)
        if(key==='亭'){
          for(const s of sides){
            const u=s*1.93
            p(k.clusteredPier,m.edge,u,.86,0,.178,3.71,.216,silver)
            for(const y of [1.19,3.88,4.44])post(u,y,0,.235,.16,gold)
            p(raceme,m.plain,u,4.58,.21,.94,1.11,1.06,flowerColor,s,0,0,36)
          }
          p(leafArch,metal,0,.85,0,1,1.36,1,gold)
          block(0,4.63,0,4.38,.19,.49,c)
          bed(4.77,1.16)
          post(0,4.21,0,.045,.82,gold)
          light(0,3.44,0,1.18,dew)
          lamp(0,3.31,.51)
        }else if(variant===2){
          p(flower,m.plain,0,1.41,0,.73,.88,.74,cream)
          light(0,1.92,0,.54,dew)
        }
        break
      case '旌':
        block(0,.23,0,3.26,.46,1.45,iron)
        for(const s of sides){
          post(1.36*s,2.99,0,.11,5.08,bronze)
          p(cap,metal,1.36*s,5.95,0,.24,1.11,.24,gold)
          light(1.36*s,1.14,.11,.86)
        }
        block(0,5.23,0,3.21,.14,.17,gold)
        p(cape,m.plain,0,1.53,0,2.26,3.71,1,c)
        for(const s of sides){
          p(k.star,metal,0,2.49,.39*s,.241,.46,.14,gold)
          p(variant===2?k.crownMark:k.escutcheon,metal,0,3.11,.31*s,.69,1.44,.117,gold,s>0?0:PI)
          p(k.moon,metal,0,3.89,.39*s,.37,.37,.31,c,s>0?0:PI,0,1.27)
        }
        break
      case '炉':
        p(k.clusteredPier,m.edge,0,.18,0,.52,1.86,.52,silver)
        for(const y of [.16,1.89,2.16])post(0,y,0,.8,.28,bronze)
        p(cap,metal,0,2.46,0,.92,.79,.92,gold,0,PI)
        for(let j=-1;j<=1;j++){
          post(j*.53,2.98,0,.091,.55,gold)
          light(j*.53,3.49-.17*Math.abs(j),0,j?.72:1.21,j?amber:variant?amber:dew)
        }
        lamp(0,3.47,.31)
        break
    }
  }
}

// Use the actual bay grid for the stone borders. Split runs at holes in the
// ring gardens and at stairs, so no piece bridges a void or a flight.
function gardensAndGalleries({layout,heights,m,put,kit:k,plane,cube,lanterns,flower,raceme,rosette},crystal,inlay,lobe,pieces){
  const stone=0x8794a5,leaf=0x397951
  const beam=(w,h,d,x,y,z)=>cube.clone().scale(w,h,d).translate(x,y,z)
  // Thin horizontal strips lie under the brass processional stripe. A second
  // inset picks out only the branches between rooms, leaving the wet slate visible.
  const slab=(x,z,w,d,a=0)=>plane.clone().scale(w,d,1).rotateX(-q).rotateY(a).translate(x,0,z)
  const kerb=join(sides.flatMap(s=>[slab(0,s*3.26,7.55,.68),slab(s*3.26,0,.68,5.82)]))
  const tile=join(sides.flatMap(s=>[
    slab(0,s*3.66,7.44,.091),slab(s*3.66,0,.091,7.44),
    slab(0,s*2.87,5.77,.078),slab(s*2.87,0,.078,5.77),
    ...sides.map(t=>slab(s*3.26,t*3.26,.54,.54,PI/4))
  ]))
  const inset=join(sides.flatMap(s=>[slab(0,s*2.77,5.56,.1),slab(s*2.77,0,.1,5.56)]))
  const braid=join(sides.flatMap(s=>[
    slab(s*1.39,0,.072,7.59),
    ...[-3,-1,1,3].map(j=>slab(s*1.39,j*.95,.36,.36,PI/4))
  ]))
  const pale=new Color(1.63,1.72,1.88),warm=new Color(2.06,1.75,1.49)
  // The painted cut-stone border follows the complete court footprint. Only
  // full, level squares receive a larger outer wreath of palm leaves.
  const wreath=new RingGeometry(.909,1,56)
  const wire=new RingGeometry(.992,1,56)
  const scrolls=join(sides.flatMap(s=>sides.map(t=>plane.clone().scale(.39,.39,1).rotateZ(PI/4).translate(s*.76,t*.76,0))))
  const cornice=join([
    beam(5.8,.18,1.26,0,.1,0),beam(5.91,.14,1.32,0,.91,0),
    ...[-2.77,-.93,.93,2.77].map(u=>beam(.13,.74,.17,u,.55,.51))
  ])
  const hedge=join(Array.from({length:27},(_,i)=>grid(3,2,(u,v)=>{
    const a=i*2.3999,b=.41+sin(i)*.09
    return [(i-13)*.206+(u-.5)*sin(v*PI)+v*b*sin(a),v*(.74+.34*sin(i*7))+.14*cos(u*PI),v*b*cos(a)]
  })))
  const leaves=join(Array.from({length:7},(_,i)=>flower.clone().scale(.354,.41,.39)
    .rotateY(i*.83).rotateX(.37).translate((i-3)*.82,.075*sin(i),.29*cos(i))))
  const folios=join(Array.from({length:11},(_,i)=>{
    const h=.54+.27*cos(i*4)
    return beam(.2,h,.57,(i-5)*.484,h*.5,0)
  }))
  const glazing=join([-1,0,1].map(j=>beam(1.7,.064,.076,j*1.85,.46,.596)))
  const crown=join(sides.flatMap(s=>[
    beam(.37,5.44,.43,3.27*s,2.72,0),beam(.62,.41,.59,3.27*s,.22,0),
    beam(.61,.37,.61,3.27*s,5.35,0)
  ]))
  const bands=join(sides.flatMap(s=>[.6,1.15,4.69,5.6].map(y=>beam(.5,.11,.51,s*3.27,y,0))))
  const drape=grid(10,4,(u,v)=>[(u-.5)*(1-.26*v),v-.22*sin(PI*u)*(1-v),.11*sin(u*19+v*2)])
  // The spring points coincide with the piers on the parapet and the two
  // consoles indoors. Keep a clear centre for the long views through them.
  const rib=points=>join(sides.map(s=>tube(points.map(([x,y])=>[s*x,y,0]),.21,5,10)))
  const pointed=rib([[3.27,0],[3.19,.72],[2.57,1.81],[1.17,2.61],[0,3.56]])
  const round=rib([[3.27,0],[3.07,1.21],[2.31,2.42],[1.17,3.28],[0,3.56]])
  const ogee=rib([[3.27,0],[2.73,1.32],[1,1.79],[.27,2.48],[0,3.56]])
  const trefoil=rib([[3.27,0],[3.11,1.18],[2.24,1.96],[1.34,1.83],[1.21,2.92],[0,3.56]])
  const shoulder=rib([[3.27,0],[3.24,1.17],[2.98,2.45],[2.06,3.45],[0,3.56]])
  const mitre=rib([[3.27,0],[3.26,1.64],[3.17,1.97],[.29,3.47],[0,3.56]])
  const garland=tube(Array.from({length:11},(_,i)=>[(i-5)*.61,-1.13*sin(PI*i/10),.14*sin(i)]),.088,4,12)
  const needle=join(Array.from({length:5},(_,i)=>lobe.clone().scale(.46,1+i*.21,1).rotateZ((i-2)*.37)))
  const profile=rings([[0,.23],[.08,.26],[.2,.16],[.97,.105],[1.24,.22],[1.35,.3],[1.43,.32]],7,8)
  const blooms=join(Array.from({length:5},(_,j)=>flower.clone().scale(.21,.23,.21).rotateY(j).rotateX(.59).translate(.44*(j-2),.12*cos(j),.24)))
  const saplings=join(Array.from({length:6},(_,j)=>rosette.clone().scale(.47,.55,.49).rotateY(2*j).translate(.43*(j-2.5),-.11,.11)))
  const standing=layout.blocks.slice()
  const alcoves=new Map()
  for(const piece of pieces)if(piece.wall)alcoves.set(piece.t,piece)
  const styles=[
    '飞钟翎风弦闸管羽断裂','藤链叶倒雨轮锤尖甲阶','渠盾莲香萤蝠轮潭宝门',
    '转铃潭阳望粉铁雪龛棘','鸦卫冠枯眼露种银铎泉','瓶梯筝草苔陶杉暖帐蝶',
    '蝶蝶蝶蝶蝶晶晶晶晶晶','晶蜂蜂蜂蜂蜂蜂藤藤藤','藤藤藤钟钟钟钟钟钟羽',
    '羽羽羽羽羽翼风种泉雪','管塔缆雨刃断风星露冠'
  ].join('')
  for(const {id,kind,h,cells,center} of layout.zones.values()){
    const H=heights.get(id),c=enamel(id),theme=styles[id],outdoor=['span','garden','heart'].includes(kind)
    const piers=outdoor&&standing.filter(b=>b.layer===h)
    const hall=kind==='hall'||kind==='throne'
    const floral=kind==='garden'||kind==='glass'||'花藤蝶莲杉苔枯棘草'.includes(theme)
    const machine='闸管锤叶轮钟弦缆链塔铃铎'.includes(theme)
    const herald='羽翎鸦翼蝶蝠飞阳筝'.includes(theme)
    const petals='花藤蝶莲草苔杉枯香萤'.includes(theme)
    const water='泉潭雨渠露晶雪'.includes(theme)
    const axes=kind==='span'||kind==='throne'
    const hot=theme==='蜂'
    const gem=hot?amber:dew
    for(const t of cells){
      if(t.step)continue
      const {i,j,x,z}=t
      const a=i-center.i,b=j-center.j
      if(kind==='throne'&&Math.abs(a)===2&&b===4){
        // A pair of green standards hangs behind the wings, high above the
        // player and the two rows of silver chimes.
        const p=front(put,x-3.8,h,z)
        for(const s of sides)p(cube,m.bronze,s*3.12,(H+14)/2,0,.11,H-14,.11,gold,0,0,0,88)
        p(cube,m.bronze,0,14,0,7.59,.23,.23,gold,0,0,0,87)
        p(drape,m.plain,0,5.75,0,7.56,8.34,1,0x18524a,0,0,0,87)
        for(const s of sides){
          p(k.crownMark,m.bronze,0,10.27,s*.21,1.72,2.21,.084,gold,s<0?PI:0,0,0,72)
          p(flower,m.plain,0,8.51,s*.29,1.49,1.32,1.34,0xe4accb,s<0?PI:0,1.54,0,72)
          p(k.garnet,m.glow,0,8.22,s*.89,.17,.65,.21,amber,0,0,0,72)
        }
      }
      // Pendants hang from actual vault keys, in alternating bays. Those
      // beneath a lower stair use the clipped ceiling rather than a nominal ridge.
      if(H&&((i%3+3)%3===2)&&((j%3+3)%3===2)&&(i+j+id)%2===0){
        const p=front(put,x,h,z)
        const y=Math.max(8.78,H*.58),a=hall?2.56:1.62
        p(cube,m.bronze,0,(y+H)/2,0,.097,H-y,.097,gold,0,0,0,71)
        p(cube,m.bronze,0,y,0,.77,.33,.77,c,PI/4,0,0,69)
        for(let j=0;j<6;j++){
          const yaw=j*PI/3,u=sin(yaw)*a,v=cos(yaw)*a
          p(cube,m.bronze,u/2,y,v/2,.083,.13,a,gold,yaw,0,0,65)
          const b=yaw+PI/6
          p(cube,m.bronze,sin(b)*a*.866,y,cos(b)*a*.866,.13,.14,a,gold,b+q,0,0,58)
          p(crystal,m.glow,u,y-.57,v,.18,.57,.18,j%3?gem:amber,0,0,0,62)
          if(floral&&j%2===0)p(raceme,m.plain,u,y,v,.9,.91,1,cream,j,0,0,34)
        }
        p(crystal,m.glow,0,y-1.07,0,.39,1.09,.39,hot?amber:dew,0,0,0,69)
      }
      const square=Math.max(Math.abs(a),Math.abs(b))
      const rim=t.sides.length>0
      if(kind!=='throne'||rim||square>3){
        put(kerb,m.edge,x,h+.004,z,1,1,1,machine||hot?warm:pale,0,0,0,69)
        put(tile,m.bronze,x,h+.007,z,1,1,1,floral?0x86b893:0xc8a177,0,0,0,51)
      }
      if(!axes&&!rim&&t!==center){
        const threshold=!a||!b
        if(threshold&&square>1){
          const r=a?q:0
          put(plane,m.edge,x,h+.011,z,3.16,7.59,1,c,r,-q,0,67)
          put(braid,m.bronze,x,h+.014,z,1,1,1,gold,r,0,0,54)
        }else if((a+b)%3===0){
          put(plane,m.edge,x,h+.005,z,4.94,4.94,1,(a+b)%2?pale:warm,PI/4,-q,0,57)
          put(inset,m.bronze,x,h+.008,z,.88,1,.88,bronze,PI/4,0,0,46)
        }
      }
      if(t===center||square>1||t.links.length<3||kind==='throne'||a&&b)continue
      const p=front(put,x,h,z,Math.atan2(a,-b))
      p(plane,m.edge,0,.031,0,2.96,2.96,1,c,PI/4,-q,0,59)
      p(inset,m.bronze,0,.044,0,.52,1,.52,gold,PI/4,0,0,57)
      if(herald||petals)p(needle,m.bronze,0,.049,.67,.75,.81,1,gold,0,-q,0,44)
      else if(machine)p(k.dialRim,m.bronze,0,.049,0,1.2,1.2,.11,gold,0,-q,0,47)
      else if(water)p(k.moon,m.bronze,0,.049,0,1.07,1.07,.18,silver,0,-q,.77,43)
      else p(k.star,m.bronze,0,.048,0,.7,1.11,.055,gold,0,-q,0,44)
    }
    // Two concentric rings of engraved stone around the arrival medallion.
    // Their radius is bounded by the nearest missing bay.
    if(kind!=='throne'&&center.links.length===4&&center.links.every(l=>!l.to.step&&l.to.id===id)){
      const {x,z}=center
      const r=4.67
      put(inlay,m.bronze,x,h+.062,z,r,r,1,gold,0,-q,0,64)
      put(inlay,m.edge,x,h+.064,z,r-.15,r-.15,1,c,0,-q,0,64)
      for(let i=0;i<12;i++){
        const yaw=i*PI/6
        put(k.star,m.bronze,x+sin(yaw)*r,h+.073,z+cos(yaw)*r,.21,i%3?.31:.69,.063,gold,yaw,-q,0,43)
      }
    }
    const level=new Set(cells.filter(t=>!t.step).map(t=>t.i+256*t.j))
    let radius=0
    outer:for(let n=1;n<=3;n++){
      for(let i=-n;i<=n;i++)for(const s of sides){
        if(!level.has(center.i+i+256*(center.j+s*n))||!level.has(center.i+s*n+256*(center.j+i)))break outer
      }
      radius=n*7.6+2.49
    }
    if(radius){
      const {x,z}=center
      const count=hot?12:machine?24:herald?16:18
      const p=front(put,x,h,z)
      p(wreath,m.edge,0,.023,0,radius,radius,1,c,0,-q,0,87)
      for(const f of [1,.916])p(wire,m.bronze,0,.026,0,radius*f,radius*f,1,gold,0,-q,0,79)
      for(let j=0;j<count;j++){
        const yaw=j*tau/count,r=radius*.956
        const mark=floral?lobe:machine?scrolls:k.star
        const a=floral?1.19:machine?.34:.29
        const b=floral?radius*.074:machine?.35:radius*.042
        const offset=floral?r+b*.5:r
        p(mark,m.bronze,offset*sin(yaw),.033,offset*cos(yaw),a,b,.042,j%3?gold:silver,yaw,-q,0,63)
      }
    }
    // Dress opposite elevations separately. The two faces of a shared
    // wall belong to different rooms, even where both have the same floor.
    for(const t of cells){
      if(t.step)continue
      for(const e of t.sides){
        if(e.door||e.gate||e.stair||e.port)continue
        const back=e.cell!==t,angle=e.angle+(back?0:PI)
        const {x,z}=e,ns=e.nz!==0
        const index=Math.abs((ns?t.i:t.j)+id)
        const feature=alcoves.get(t)
        const framed=feature&&Math.cos(feature.r-angle)>.99
        const terrace=outdoor&&!e.other
        // The bridge's double-width transverse arches stand on the rail line.
        if(terrace&&piers.some(b=>(b.x-x)**2+(b.z-z)**2<4.6**2))continue
        if(id===34&&e.nz===1&&t.j===4||id===1&&t.i===47||id===29&&t.i===-59)continue
        const p=front(put,x,h,z,angle)
        const arch=hot||theme==='晶'?mitre:machine?shoulder:herald?ogee:water?round:
          floral||theme==='冠'?trefoil:pointed
        // An untouched edge may carry a low garden or an open cupboard.
        // Skip passages, landings, the chapel overlook and working bays.
        if(!feature&&t!==center&&t.sides.length===1&&index%4!==2){
          const plant=floral||outdoor||index%3===0
          const workshop=machine&&!plant
          Object.assign(layout.block(x+sin(angle)*1.19,z+cos(angle)*1.19,2.98,.69,plant?2.1:2.71),
            {layer:h,angle,sill:plant?'花槽':workshop?'风管':'书橱'})
          p(cube,m.edge,0,.52,1.19,5.72,.87,1.17,plant?0x859c9a:0x745850,0,0,0,66)
          p(cornice,m.bronze,0,0,1.19,1,1,1,index%2?gold:bronze,0,0,0,57)
          p(glazing,m.bronze,0,0,1.19,1,1,1,gold,0,0,0,37)
          if(plant){
            p(hedge,m.plain,0,.96,1.19,1,1,1,index%2?leaf:pine,0,0,0,48)
            p(leaves,m.plain,0,1.46,1.17,1,1,1,hot?gold:index%2?cream:0xbe8cd2,0,0,0,37)
          }else{
            for(const s of sides)p(cube,m.plain,s*2.74,1.71,1.06,.16,1.56,.98,oak,0,0,0,56)
            p(cube,m.bronze,0,2.54,1.12,5.86,.14,1.16,gold,0,0,0,51)
            if(workshop){
              for(let j=-4;j<=4;j++){
                const u=j*.57
                p(cube,m.bronze,u,1.7,1.22,.33,1.43,.58,j%2?c:bronze,0,0,0,42)
                p(crystal,m.glow,u,1.74,1.53,.087,.26,.07,amber,0,0,0,39)
              }
            }else{
              p(cube,m.plain,0,1.76,1.12,5.56,.085,1.09,oak,0,0,0,47)
              for(const s of sides)for(const y of [1.01,1.79])p(folios,m.plain,s*.12,y,1.27,1,.82,1,s<0?c:oak,s>0?PI:0,0,0,35)
            }
          }
        }
        if(!framed&&(index%3!==1||t.sides.length>1))continue
        if(terrace){
          // Tall parapet bays alternate with low rails for the long views.
          if(!framed&&index%2===0)continue
          p(crown,m.edge,0,0,0,1,1,1,stone,0,0,0,99)
          p(bands,m.bronze,0,0,0,1,1,1,gold,0,0,0,66)
          const rise=framed?1.04:.69
          if(framed)p(cube,m.bronze,0,6.09,.18,6.54,.12,.14,gold,0,0,0,65)
          p(arch,m.edge,0,5.52,0,1,rise,1,0xb3c1c6,0,0,0,99)
          p(arch,m.bronze,0,5.51,.174,1,rise,.37,gold,0,0,0,65)
          p(crystal,m.glow,0,5.19+3.56*rise,.23,.16,.49,.14,gem,0,0,0,88)
        }
        const y=terrace?5.51:framed?7.13:6.43
        const d=terrace?.21:.57
        if(!terrace){
          // Stone consoles catch the ends of each swag and the curtain rail.
          for(const s of sides){
            p(cube,m.edge,3.05*s,y+.41,.49,.46,.69,.99,stone,0,0,0,62)
            p(cube,m.bronze,3.05*s,y+.73,.64,.69,.143,1,gold,0,0,0,52)
          }
          p(cube,m.bronze,0,y+.64,.66,6.21,.11,.14,gold,0,0,0,59)
          if(framed&&H>11){
            const rise=Math.min(.96,(H*.75-y-.78)/3.56)
            p(arch,m.edge,0,y+.58,.64,.95,rise,.79,stone,0,0,0,72)
            p(arch,m.bronze,0,y+.58,.79,.95,rise,.23,gold,0,0,0,59)
            if(rise>.66){
              p(k.pennon,m.plain,0,y+.63,.81,.91,2.39*rise,.6,c,0,0,0,59)
              p(machine?k.dialRim:herald?needle:k.star,m.bronze,0,y+1.77*rise,.88,.49,.61*rise,.1,gold,0,0,0,53)
            }
          }
        }
        if(framed){
          // Warm suspended lights sit just outside the furniture footprint.
          // A folded cornice or a short bracket takes the weight at each end.
          for(const s of sides){
            const u=s*2.44,v=d+.69
            const drop=machine?.67:herald?1.21:1.56
            const head=y+.57-drop
            p(cube,m.bronze,u,y+.58,d+.32,.13,.14,.96,gold,0,0,0,58)
            p(cube,m.bronze,u,y+.58-drop/2,v,.053,drop,.053,gold,0,0,0,49)
            for(const a of [-1,1])p(cube,m.bronze,u,head-.46+a*.51,v,.46,.104,.46,gold,PI/4,0,0,49)
            p(crystal,m.glow,u,head-.46,v,.29,.51,.29,machine||s>0?amber:gem,0,0,0,49)
            lanterns.push(V(x+cos(angle)*u+sin(angle)*v,h+head-.56,z-sin(angle)*u+cos(angle)*v))
          }
        }
        if(floral||water||herald||hot){
          p(garland,m.bronze,0,y+.63,d,1,1,1,gold,0,0,0,49)
          for(const s of sides){
            const u=s*2.58
            p(saplings,m.plain,u,y+.22,d,.67,.92,.83,leaf,0,0,0,37)
            p(blooms,m.plain,u,y+.27,d,.67,1,1,theme==='蝶'?0xda8fd5:cream,0,0,0,34)
            p(raceme,m.plain,u,y+.21,d+.21,.93,framed?1.26:1.64,1,hot?gold:cream,0,0,0,46)
            p(raceme,m.plain,s*2.19,y-.08,d+.18,.59,.77,.68,0xba91cf,0,0,0,33)
          }
        }
        if(hall||machine||herald){
          for(const s of sides){
            const u=s*2.68
            p(drape,m.plain,u,y-3.58,d+.07,1.06,3.43,.68,c,0,0,0,49)
            p(cube,m.bronze,u,y-.13,d+.09,1.26,.083,.105,gold,0,0,0,50)
            if(!terrace)p(cube,m.bronze,u,y+.25,d+.09,.061,.78,.061,gold,0,0,0,50)
            const badge=machine?inlay:herald?needle:hot?k.sun:k.star
            p(badge,m.bronze,u,y-1.61,d+.214,.353,machine?.35:.56,.093,gold,0,0,0,39)
          }
        }
        if(!framed){
          const existingPost=kind==='span'&&id!==23&&id!==2&&(t.i+t.j)%2===0&&Math.abs(t.i+2*t.j)%3!==1
          if(terrace&&(id===2||existingPost))continue
          if(!terrace)p(cube,m.edge,0,1.13,.45,.79,.19,.83,stone,0,0,0,55)
          p(profile,m.bronze,0,terrace?1.13:1.21,d,.87,1.14,.87,bronze,0,0,0,55)
          p(crystal,m.glow,0,3.25,d,.24,.51,.24,gem,0,0,0,53)
          lanterns.push(V(x+sin(angle),h+3.12,z+cos(angle)))
          if(machine||hot)p(inlay,m.bronze,0,3.26,d+.13,.72,.72,1,gold,0,0,0,50)
        }
      }
    }
  }
}
