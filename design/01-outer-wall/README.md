# 01　外墙

[全城方位](../castle-atlas.html)　·　[设计草图](scheme.svg)　·　[逐室平面](routes.svg)　·　[建筑剖面](structure.svg)　·　[酒窖绕行](cellar.svg)　·　[三维施工](construction.md)　·　[实机验收](acceptance.md)

[逐室五视图和游戏实景](rooms.html) 收录外墙 510 个房间。输入房号、房名或类型即可筛选，左右方向键可在结果中切换。可以从[藏兵侧室](rooms.html#002)、[月蝠翼肋](rooms.html#306)、[血线石台](rooms.html#313)和[压榨厅](rooms.html#329)开始。

- **设计与实景**　左侧为 ImageGen 设计稿，右侧是游戏引擎中的实际房间。藏兵侧室沿用最初的[平面图和四立面](arms/index.html)，其余房间各用一张五视图。展开页面底部可查看逐室提示词。
- **五视图对照**　按上北下南的平面及北、东、南、西四个方向对照。模型图从房间内部作正交剖视，隐藏角色、界面和镜面反射。房间轮廓、楼梯、通路和楼层以游戏地图为准。设计稿中偶有偏差的门位与文字不作为施工尺寸。
- **改造前后**　同一机位对照原版和改造后的房间。点击图片可看原图。

图录可离线打开。通过本地 HTTP 服务从仓库根目录打开图录时，点「在游戏中参观」会进入对应房间的参观模式，不写入冒险存档。沉血槽蓄水时，参观入口设在岸边。

### 本次精修验收

- [藏兵侧室](arms/index.html)保留独立建模。其余 509 间按[逐室布置表](../../dist/outer-stations.js)安放 132 类、3,184 组有碰撞的陈设。地毯、壁面装饰和灯具另计。旧存档的站位若被陈设占用，会恢复到同一格的空地，保留楼层和朝向。
- 图录中改造前的场景取自 `ea8e7b6`。实景以 Chromium 的 WebGL 2 和 ANGLE Metal 渲染，隐藏角色与界面。剖视图保留远处构件的细节，避免房间边缘在正交投影下消失。游戏运行时只加载三维模型和原有材质，图录图片留在设计目录。
- [逐室检查](../../check-outer-details.mjs)核对平面、门位、陈设、楼梯净空和宝箱位置。[行走测试](../../check.mjs)从各格心双向走过 593 处门洞，并检查四层塔梯和三座桥。

| 复查点 | 实景 |
|---|---|
| 从外墙眺望 | [无月高巢](review/look-232.webp) · [月下回廊](review/look-283.webp) · [晶霜眺台](review/look-303.webp) · [望钟露台](review/look-410.webp) · [门顶望廊](review/look-494.webp) · [倚钟台](review/look-500.webp) · [鸦瞰台](review/look-511.webp) |
| 倒转血爵 | [悬杯楼](views/409.webp) → [倒转后](review/open-409.webp)　[沉血槽](views/414.webp) → [排空后](review/open-414.webp) |
| 放下配重 | [沉桶窟](views/450.webp) → [放下后](review/open-450.webp)　[配重闸](views/480.webp) → [开闸后](review/open-480.webp) |
| 打通地窖 | [水脉沉闸](views/527.webp) → [提闸后](review/open-527.webp)　[运酒暗门](views/534.webp) → [开门后](review/open-534.webp) |

![南门与墙冠、翼楼、地下的相互关系](scheme.png)

城堡的南缘是一道可以登上去的防线。银绫站在月门前厅，透过两重尖券能看到门楼的红坠。往北走，石桥上的红纹逐段亮起。沿着风切口越过桥侧避风龛，回头能看清横廊怎样从桥上方穿过。这里没有住民。

## 两条进城路

第一次抵达内城大门，西锁与东锁都合着。下方 62.72 米处还有一道铁闸。两条路都从外墙内部取得开启条件。绯月王座、绯月别殿和秘仪独立于进城进度。

| 走法 | 路上做什么 | 去处 |
|---|---|---|
| 城上解双锁 | 西上鸦栖壁，合上五喙风喉，桥面停风。东登悬杯楼，倒转血爵，沉血槽露出通道，咽门少一名守卫。两翼顺序任选。 | 回到内城大门，推开双翼，平接凯旋大道南门。 |
| 地下绕入 | 下探沉桶窟放下配重。从升起的铁闸走进验酒厅，西穿蜡坊或东绕血池，从火室东北侧上行，拉开运酒暗门。 | 出现在凯旋大道的鹰门桥下。向南上阶，到门内抽闩便可直接回外墙。两翼机关保持原状。 |

![酒窖两支路线与鹰门桥下、南门内闩](cellar.png)

## 墙上与墙下

**510 间、5,160 格、40 个标高。** 外墙从西崖延伸到东侧悬杯楼。35.84 米高的月下回廊跨过咽门石道，向北攀上 58.24 米的门顶望廊，能俯看凯旋大道。西翼盔塔和东星盘塔各自封住高墙尽头，塔后更高的墙向北延续。桥、暗道、七道背开门在局部构成回路，两端之间没有绕城方环。

[03 猩红酒窖](../03-scarlet-cellar/README.md)的南段 29 间保留在外墙的连续步行地图。开启运酒暗门后可在 527 水脉沉闸提闸，继续下探北窖。下方验收记录保留外墙交付时的状态。

[![外墙逐室路线图](routes.png)](routes.svg)

[![内城大门与地下通道剖面](structure.png)](structure.svg)

[场景构图与施工坐标](construction.md)　·　[场景和装饰稿说明](prompts.md)　·　[门禁、通路、视线与竖屏实景](acceptance.md)

## 参考路线与本区取舍

| 观察 | 在南门验证的空间关系 |
|---|---|
| [《恶魔城 晓月圆舞曲》回廊地图](https://vgmaps.de/maps/view?m=21168)与[区域次序](https://www.vgmuseum.com/mrp/NewCV/stage-aos.htm)中，横向回廊沿途露出上层口。取得二段跳后，原路回到回廊才能从高处进入舞踏馆。[《月下夜想曲》入口](https://strategywiki.org/wiki/Castlevania:_Symphony_of_the_Night/Entrance)把主路与低处水池藏在同一段路上。 | 把第一次看到的高梁和低槽都做成路。站在桥下能认出将来的回程，在上层缺口能认出起点。改变高度就改变下一步的去处。 |
| [《血污 夜之仪式》分区图](https://gamewith.net/bloodstained-ritual-of-the-night/article/show/9726)中，双龙塔把会动的传动构件用作落脚点。 | 从东侧高处能看见压住渠道的液面。搬动上方酒器，让原本淹没的低路成为捷径，西侧的风管则直接影响桥上通行。 |
| [史东薇尔城的城门、外壁、屋顶与庭院](https://www.powerpyx.com/elden-ring-stormveil-castle-walkthrough/)让人先选择暴露的正面与破墙入口，再从屋顶、升降井和侧室重新认识同一座院子。 | 走直线会提前抵达封锁处。两侧从大门前和桥头都能进入，每侧都有长线、回路与背开的近道。越过守点后可从背面重入。 |
| [洛斯里克高墙](https://www.gamepressure.com/darksouls3/high-wall-of-lothric-from-the-bonfire/zc8848)绕过大广场再乘梯回到首处篝火。[幽邃教堂的礼拜堂](https://www.gamepressure.com/darksouls3/cathedral-of-the-deep-outside/z988e4)初见两侧封闭，[深入后折回](https://www.gamepressure.com/darksouls3/cathedral-of-the-deep-inside/z788fa)。[洛斯里克城](https://www.gamepressure.com/darksouls3/lothric-castle/z789c3)在旧教堂上方再打开竖向入口。 | 休息点设在多条路线旁。走完远端楼房，能在背后转动石墙，回到火光下。回来的方向和离开时不同。 |
| [冷冽谷大桥](https://www.gamepressure.com/darksouls3/irithyll-of-the-boreal-valley/z38911)的遭遇会影响[后来的桥下路线](https://www.gamepressure.com/darksouls3/irithyll-of-the-boreal-valley-from-the-church-of-yorshka/z48912)。[亚诺尔隆德前的高低屋面](https://www.gamepressure.com/darksouls3/irithyll-of-the-boreal-valley-path-to-anor-londo/zc8938)改变了暴露在远程火力下的方向。 | 先从桥上读懂危险，再从低处看见来源。西墙能瞥见高处红窗，门楼遮住正面一段，东面再露出钟盘。室内给出短视距，出檐才交还天际线。 |

研究只取空间组织、视线和折返节奏。图面、构件、敌人与路线均使用本项目的设计。史东薇尔城没有与本项目同一口径的可走面积量测，验收按真实步程、有效交叉、分岔、回路和近路节省距离记录。
