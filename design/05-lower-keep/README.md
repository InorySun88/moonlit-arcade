# 05　主塔下层

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

七层 20 听风楼的南扉从本区开，门外是 03 的守盏楼。22 井西看台的归镜通往沉星梯顶，可从高处把梯子放回北窖。[北窖接线与存档](../03-scarlet-cellar/specs.md)

[全城方位](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/castle-atlas.html) · [步行与塔井](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/approach.svg) · [六层平面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/routes.svg) · [轴测与纵剖](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/structure.svg) · [施工尺寸](construction.md) · [原版实机验收](acceptance.md) · [109 室五视图与实机对照](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/index.html) · [逐室验收记录](rooms/README.md)

发现礼拜堂北扉的双封印后，从大道西墙经折剑楼南扉进入柱列门厅，能看见悬在半空的王座。近处有守卫，头顶有一圈能走的高廊，井壁深处还能看到青灯。眼前的王座就是以后从城主之间放下来的梯笼。

[柱列门厅仰看囚王梯笼（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/review/w0.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/review/0.jpg)

## 第一次到井前

[三条首访路线、守陵道与塔井横剖（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/approach.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/approach.svg)

| 走法 | 路上看到什么 | 经过格边 | 沿途距离 |
|---|---|---:|---:|
| 正面 | 柱列门厅 0 → 王座厅 3 → 升降井前 1。穿门触发双卫。 | 4 | 30.4 m |
| 西翼 | 绞盘房上到风剪台，踏上银针飞廊。在井西看台平视梯笼，绕过断层南桥，从悬臂机座下到北廷。经井后回廊、西链座返回。 | 190 | 1,457.5 m |
| 东渠 | 石棺侧门先走地面运柩道，到遗蜡房下行。沿铁栅长河、悬索码头、倒悬灯洞逆行，到运柩坡道上楼，走东链座。 | 188 | 1,442.3 m |
| 守陵 | 从井后回廊经北廷、披风座、守陵桥头、守陵道和断剑墓道，折回白蜡祭台、陪葬室，到达王族墓穴封门。 | 130 | 1,008.3 m |

上表按[步行用例](../../check-wall.mjs)指定的房间中心取路，标出沿途楼梯的斜长。守陵一段从井后起算。两翼首次都能避开王座厅，开闩后沿正面原门回折剑楼只需 4 条格边。回程正面若尚有守卫，仍会交战。

西阶还可沿碎甲扶壁去王旗瞭台，在近处仰看城主红窗，再从鸦巢顶室闯入配重房。卸重能调离一名王座卫兵。东渠也有近口，从石棺侧门直接下到覆舟窟，再往北沿导流槽找到泄洪口。抬头见到门厅那座梯笼的底面，才知道自己绕回了井边。

[配重房（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/review/w28.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/review/28.jpg)

## 进出和回环

| 地点 | 初次抵达 | 开启以后 |
|---|---|---|
| [02 折剑楼南扉](../02-triumphal-avenue/citadel.md) ↔ 05 柱列门厅 | 镜楼可先访；发现双封印后可经南扉进入下层。旧门闩在 05 的 00/16 | 穿过 20 沿走廊到 270，进镜回大道西墙 |
| 银针飞廊 21/13 ↔ 02 银针归镜 336 | 全卡档或已完成一区的闯关档可走 7F 高镜。闯关经酒窖绕过章末裂城兽时，高镜不通；解印后沿西阶回柱列门厅，从南扉返回大道 | 高镜可用时，从 94 放梯回 92，或往南到一区 508 |
| 05 升降井前 ↔ 13 主塔上层 | 下层只可查看。沿 02 → 04 → 09 → 10 → 11 → 12 → 13 登顶 | 在 13 放梯后双向通行。时计塔仍单独放梯 |
| 05 守陵道 ↔ 08 王族墓穴 | 现已接通 | 由墓穴也能步行到柱列门厅开闩 |

20 段楼梯中，有 4 段从 B6 通往 B12。其中一条藏在井后暗道 82。沿阶走进铭刻院 93，可绕经守夜人石床和墓园门廊返抵守陵道，也可走弃碑堆场去东骨塔。桥头、暗道和下层院落在平面上重叠，只有相应楼梯可以换层。

[六层正交房间轮廓、通门、楼梯与七处机关（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/routes.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/routes.svg)

| 操作房 | 动作 | 接通的房间 | 门关着时两端绕行距离 |
|---|---|---|---:|
| 8 回程闸楼 | 提起回程闸 | 0 ↔ 7 | 235.6 m |
| 28 配重房 | 卸下王座配重，削弱王座守卫 | 10 ↔ 14 | 463.6 m |
| 36 索桥桥头 | 放下断层吊桥 | 36 ↔ 37 | 887.5 m |
| 66 断轴间 | 抽开井侧横栓 | 58 ↔ 59 | 372.4 m |
| 74 冰镐仓 | 扳转暗渠水轮 | 72 ↔ 73 | 828.4 m |
| 84 石函门廊 | 接合守陵桥 | 84 ↔ 83 | 507.5 m |
| 108 垂首列像 | 转动封门石狮 | 101 ↔ 2 | 600.4 m |

距离按七处机关都关闭时门槛两侧格心的最短可走路径计。开放后可直接跨过一格。全区有 16 间固定战斗房、12 间宝箱房、11 处休息点、5 座祭坛和 65 间通道。巡逻首领与掉落采用礼拜堂的等级。

## 第二次去墓门

从暗渠 72 房走向墓门，最初的最短路要先回一楼，穿过王座厅，再从北廷沿守陵道下三段楼梯。扳过 74 房的水轮能沿双阀井北上。再转动 108 房的石狮，便能从井后暗道下到铭刻院，沿引魂梯抵达封门侧面。两处都开过后，从暗渠到墓门只用走 88 格，回程也可以沿这条地下通路原路返回。

[水轮与石狮开闭时的四条最短路与标高变化（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/return.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/return.svg)

## 空间和造型参考

从[《晓月圆舞曲》礼拜堂图](https://www.vgmaps.com/Atlas/GBA/Castlevania-AriaOfSorrow-Chapel.png)看长竖井如何连接短横廊，从[《血污 夜之仪式》全图](https://gamefaqs.gamespot.com/switch/206895-bloodstained-ritual-of-the-night/map/15072-world-map)看标志性大厅怎样把支路收回来。这次将升降井作为各层都能辨认的地标。

[史东薇尔城](https://eldenring.wiki.gg/wiki/Stormveil_Castle)的城门和侧路启发了正面与两翼的风险差别。沿[洛斯里克高墙、幽邃教堂和王城的地图](https://steamcommunity.com/sharedfiles/filedetails/?id=2634025696)研究上层折返和从背面开门，在[冷冽谷](https://www.polygon.com/2016/4/12/11412764/dark-souls-3-irithyll-of-the-boreal-valley-walkthrough)到[亚诺尔隆德](https://gamefaqs.gamespot.com/ps4/168566-dark-souls-iii/faqs/80822/anor-londo)的路线上观察远处建筑何时消失、何时重新露出。塔基的放线、房间、机关和模型均为本作原创。

[概念样稿，承重大殿、井笼、配重、拉杆与运柩车（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/study.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/study.png)

样稿用于确定材质和比例。实际游戏以 Sculta 构件及 Three.js 几何模型搭建，实景见[验收图集](acceptance.md)。本分支的游戏入口加 `?map=05` 可打开主塔下层全区图。
