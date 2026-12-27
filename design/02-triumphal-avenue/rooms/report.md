# 旧凯旋大道逐室验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

> 此页记录改造前 315 间的美术档案。新版参见[338 间逐室索引](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/index.html)、[施工表](../citadel.md)和[验收](../acceptance.md)。复核脚本随当前三维地形更新。

[逐室对照](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)　·　[原区域平面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/02-triumphal-avenue/routes.svg)　·　[逐室记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/02-triumphal-avenue/rooms/rooms.js)　·　[复核脚本](check.mjs)

## 覆盖

编号与游戏一致，从 000 南门·外墙到 314 银弦横廊。315 间全部有独立的 ImageGen 五视图原稿、提示词、同机位改造前后图、模型俯视与四向剖视、同点四向实景，以及游戏内横屏与竖屏地图参观截图。另有两张吊桥放下、两张跨区门开启的画面，以及 [长枪仪门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)、[望钟长窗](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)、[巨钟铜庭](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 三处远景。设计稿保留生成分辨率，宽度介于 1,536 和 1,774 像素，另存为 WebP。全部图稿、页面和记录都位于设计目录，游戏不加载这些图片。

|房间类型|数量|核对重点|
|---|---:|---|
|入口、连接|4|门轴线上能辨认礼拜堂、主塔和时计塔，桥下另有酒窖暗门|
|通道、楼梯|176|窄平台上方的陈设、分岔口回望、上下两层的净空|
|祭坛、休息、事件|44|靠近交互点、地面引导、特有道具|
|宝箱|32|35 个可开启点，含 7 个单独配置的事件|
|战斗、精英|55|巡逻路径、炮位、避让空间|
|首领|4|阅兵台及封印、镜影、遗忘三处秘仪的独立陈设|

[南门·外墙](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的冠、钟与门楣日轮分别面向原有的两翼和主轴。[长枪仪门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的北拱挂两面长旗，六杆枪分立两端，中间三条跑道保持贯通。[翼卫灯亭](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的屋面、悬灯、帷幔与三根落柱避开东北角的弩炮通道。[覆钟井口](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的倒钟和骨龛分设在两段阶梯之间。[双王决斗场](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 与 [报时观星台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 沿用原来的战斗区和远眺视线。

[千烛阶前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 用两层高低错落的 192 支排烛围合祭位。[长摆引桥](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)、[双摆险道](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 和 [裂摆桥](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 分别使用单摆、对摆、折断摆杆及相应的地面轮廓。[上弦楼](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的手摇卷筒与 [擒纵阁](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的三轮摆叉分开建模。[东辰观星台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的浑仪上方是银边钟楼，四芒罗盘嵌在平台中央。[星钟引桥](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的浑仪改用羽翼和弦月，左右分置小盘。[十二星宫](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的十二面时盘沿围廊顺序排列。[银弦横廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的南北两列尖拱一侧悬钟，一侧排管与弦。

[狮鹫左翼](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 与 [狮鹫右翼](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 各有六层单侧铜羽和带星钉的铰座。左翼下垂石榴红旗，右翼根部用靛色布带固定。[旗语台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的十字、斜十字和星月旗沿两根高低不同的旗杆排列。[静旗台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 是卷旗和束带，[红帆飞梁](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 则是由两侧张紧的大幅帆面。[铁狮守关](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的狮首分出鬃毛、眼眉、口鼻和铜环。[无首王座](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的黑幡与 [王座观礼台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的双翼采用不同的拱背轮廓。

[北门·礼拜堂](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的银环和经书位于献灯架中央，[黯烛回道](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的青瓮后有弧形烛列。[倒枪堡](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的枪尖朝下，[仪刀阶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 能从斜侧辨认弧形刀尖。[卸甲暗阶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 存放拆开的胸铠与护肩，[锁甲厢楼](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的整套盔甲保留交错的金属环。[墓道东廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的上下层分别有七格尖拱和三只封口黑罐。

[翼泉庭](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 双层铜翼泉的水流注入两侧石槽，路灯之间有十片羽饰与四道水渠。[东翼号角台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 和 [西翼号角台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的三重声纹及箭头分别朝向东西两闸。[军饷库](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 秤盘和砝码悬在几堆钱币上方。[授勋长阶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的月桂星章有两道绶带连接西侧授勋台。[折剑门庭](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的两段绛毯指向石板上的折剑。

[悬棺阵](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的地面封棺纹按八具斜悬的棺身逐一定位。[偏殿下葬室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的十二芒纹呼应悬灯，[无名者墓场](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的空名碑在原有东西向通道两边。[葬钟室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的钟影在旧星标处留缺口。[血瓶库](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的标本柜置于窗柱上方，[刻痕殿](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的大盘分十二组刻入五笔计数纹，[五更营房](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的五面钟按每更两小时顺次排开。

## 对照方式

- 同机位的基准版本是 `ea8e7b62afa522d123cd05b6c018e4619faed520`，包含十三个区域、礼拜堂新模型、遇敌风险、小地图缓存和几何合并优化。后续并入 08 王族墓穴的 `d5d401814d975937c2677a3483b5f0f2853f6d6e` 没有改动 01、02 模块和共享入口。再集成 09 藏书库的 `d134eab3afbc4af4886728d23c7645cdf2a9f65b` 后，在同一处保留藏书库、主塔下层和大道的旧档保护。最终路线与存档回归在这个版本上进行。相机的位置、目标、视角和四向取景点都写入了每间房的 `camera`，依次为眼点、目标、四向眼点和垂直视角。坐标以房间外接矩形的西北角和地面标高为原点，按东、上、南方向以米记录。315 间的主对照机位和四向机位共 630 次检查，角色都能从所在地块中心走到取景点。
- 对照图和四向图来自游戏的场景、灯光与渲染管线，隐藏角色和界面。剖视图取自同一组模型实例和材质。俯视移除高处屋面，四向正交剖视按对应方向保留边缘的墙段和陈设，敞口略向下俯看。投影裁切会截去相邻区的建筑、跨格构件或高悬物。连续空间可对照四向实景。
- [望钟长窗](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的取景点落在地面星标上。通过东面尖窗可以看见时计塔南面的实体钟盘，脚本用渲染实例的射线检测核对盘顶、中央和下缘。
- [南门·外墙](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 和 [鹰门桥下](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的另一组画面来自开启外墙机关后重新加载的场景。双扇门板滑向两侧，运酒暗门的月纹栅退到酒窖深处。
- [镜渠吊桥](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 和 [归阵吊桥](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 保留升起和放下两种状态。升起时对照机位在岸上。归阵吊桥整室都是活动桥板，游戏地图参观会从相邻的白石歇台取景。
- 设计稿保留生成结果和原提示词。图上的标注、尺寸、开口及陈设数量有时与实机不同。逐室小图采用实机地块、楼梯、通路、捷径、跨区门和宝箱位置。房间的通行与交互以游戏地图为准。

## 路线与交互

`node design/02-triumphal-avenue/rooms/check.mjs` 检查 315 间房、2,030 个地块、190 段楼梯、5 道跨区门、764 处主要布置和 2,214 张逐室对照图片，另检查了 50 张冒险操作截图。共 2,264 张 WebP 图片，文件内容互不重复。764 处含 757 处带落地碰撞的陈设、4 处避开梯口的壁挂、白石歇台及两座吊桥。另查 [倒悬兵营](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的 14 张行军床、[五更营房](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的 8 张木床和 [双王决斗场](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的 6 组双层看台。床与看台按 17 个有碰撞的区段计数，连同上述 757 处共检查 774 处落地碰撞。墙饰和地面嵌花另计。

脚本通过原有城门流程进入本区，打开全部 35 个宝箱，以每个固定哨位 100 个时刻抽查 26 个哨位的 2,600 个巡逻位置。35 个宝箱各从四向调用实际的宝箱摆放逻辑，140 个位置都在所属地块，离角色超过两米，半径 0.57 米内无碰撞。在 015 西弩台和 022 鸣金阶·东弩台触发机关，逐段调用游戏的步行和地面高度函数。地图上 368 段连接之外，还有 51 段共用同一入口标记的敞口街面。419 段都测了两个方向，共 838 条中心路线，全部能从一格中心走到下一格中心。

两座吊桥的桥面、边框、护栏和背板纹饰都随铰轴转动。镜渠吊桥有 174 个随动部件，归阵吊桥有 134 个。从竖起到放平各检查 601 个时刻，共核对 185,108 次实例变换。脚本检查两端支座的净空、缆索一侧的轮廓和桥板各部件的相对位置。放平后中央 6.4 米宽的通道内，桥面饰件最高为 6.3 厘米。

每道口再沿左右各 3 米，按 10 厘米间隔扫过门槛前后各 1.26 米。含中心线共 51,118 个样本，其中可走 35,052 个。改造前后的通行结果逐点一致，余下样本受原有墙、梯栏、弩炮和墓碑等限制。复核脚本在同一地图里移除新增的 774 处碰撞后再走一遍。另用主线原始区域代码独立回放了这组样本。

### 角色净空

从 [授勋长阶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 向东看，外墙的 [倒悬石锥原先穿入路面](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/clearance/59-before.webp)，碰撞却允许角色走到锥尖处。[修正后的同一视角](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/clearance/59-after.webp) 净空恢复，锥尖距路面 4.075 米。入口脚线、塔基挑檐也只在大道侧收短。同步调整了墓道壁龛、桥台柱头、钟架、窗柱标本柜和号角喇叭口。所有门、号角、机关的交互点均保持原位。

复核脚本另在 13 个容易擦碰的位置对可见模型作双向射线检测。将外墙悬饰临时换回基准版本时，检查按预期在 059 报错。另在本机单独遍历本区静态模型，按角色半径 0.29 米筛选可站立点。在地面网格和靠墙带分别测了 4,947,372 和 5,998,422 个位置，检查脚下 0.212 米至 1.984 米间的竖直截线。另抽样 5,750,966 个位置，以横向短射线检查 0.771、1.217 和 1.587 米三个高度。各轮均含楼梯，采样之间有重复，修正后未检出穿过模型表面的截线。活动吊桥、交互角色和战斗另测。

### 存档与地图

旧档坐标在场景加载前通过校验，新增的碰撞要等模型加载后才生效。用主线生成三份南门存档。修复前老坐标落在西柜时，按住前进键没有位移。修复后重测，西柜和东钟里的两处位置都回到了各自原来的地块中心，空地坐标保持不变。三处均保留房间、层高和朝向，可继续行走。三份档重新打开地图，先后参观巨钟铜庭和擒纵阁，离开参观后核对了冒险坐标、朝向、所在区、房间、等级、金币和生命值。共享入口 `dist/game.js` 在场景挂载后对本区执行和主塔下层、藏书库相同的旧档校验。游戏规则和地图数据都未更改。

另在 `dist/avenue-plan.js` 给 266 间房指定了地图参观时的地块和朝向。共享入口只在打开地图且正在参观时读取这些位置，[巨钟铜庭](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 参观镜头略向上仰。指定位置均已逐个检查落脚点。正常冒险跳转、跨区入口、原有双塔远眺和离开参观时恢复的冒险坐标保持原有行为。

## 实机和集成验证

Chromium 里用原版游戏界面打开 02 区地图，按顺序选择全部 315 项，在 1088 × 680 的画面核对所在房间和角色显示。在 390 × 844 的触控环境中用地图按钮重新走完 315 项，逐个比对两组截图上的实际房名。两种环境下第 066 项都按原地图规则落在白石歇台。触控模拟无法替代手机真机测试。

逐室对照页用本地文件直接打开，在 1360、390、320 像素宽度下检查了房号跳转、筛选、相邻房间、原图加载、首尾切换以及键盘调整前后对照。仓库 `check-map.mjs` 也在 1280 与 390 像素宽度下通过了地图定位、切层、相邻区域与参观跳转检查。横屏、竖屏和操作记录均在同一版区域模型上重新采集。沿用仓库 `bench-minimap.mjs` 的对比方法，给挂载新陈设的场景加上全部 315 间房和 4 个吊桥开合用例。合计 341 帧，缓存地面层和最终小地图像素均无差异。

### 冒险界面

18 间房的对照页可展开「冒险操作记录」，共 50 张 1088 × 680 的键盘操作画面。每一项从独立的本机测试存档起步。测试脚本先走游戏的城门或运酒暗门流程，调用游戏内移动与保存逻辑生成存档。重新打开游戏，选择继续冒险，再通过界面操作。这个测试核对到达后的交互，长距离路线另测。

|房间|按操作顺序查看原图|
|---|---|
|[006 黑甲卫队](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[接近](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/player6-start.webp)　[挥刀先攻](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/player6-fight.webp)　[战后位置](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/player6-end.webp)　[守卫先攻](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/enemy6-fight.webp)　[战后位置](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/enemy6-end.webp)|
|[007 王冠旗道](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[低](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/roam7-start.webp)　[中](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/roam7-rising.webp)　[高](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/roam7-high.webp)　[步行遇敌](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/roam7-fight.webp)　[战后位置](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/roam7-end.webp)|
|[063 授勋冠台·藏兵室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[开箱前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/chest63-start.webp)　[领取后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/chest63-end.webp)|
|[075 倒枪堡](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[开箱前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/chest75-start.webp)　[领取后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/chest75-end.webp)|
|[015 西弩台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[绞索](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/battery15-start.webp)　[停火](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/battery15-end.webp)|
|[022 鸣金阶·东弩台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[绞索](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/battery22-start.webp)　[停火](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/battery22-end.webp)|
|[054 西翼号角台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[到达](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/horn0-start.webp)　[开闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/horn0-end.webp)|
|[049 东翼号角台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[到达](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/horn1-start.webp)　[开闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/horn1-end.webp)|
|[118 外堡闸后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[到达](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/horn2-start.webp)　[开闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/horn2-end.webp)|
|[280 壁垒闸后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[到达](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/horn3-start.webp)　[开闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/horn3-end.webp)|
|[107 停摆机廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[保险掣](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/lock107-start.webp)　[锁定双摆](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/lock107-end.webp)|
|[009 息鼓台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[到达](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/rest9-start.webp)　[休息存档](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/rest9-end.webp)|
|[192 天坠绞盘](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[高台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/winch192-start.webp)　[斩首广场](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/winch192-low.webp)　[回到高台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/winch192-end.webp)|
|[000 南门·外墙](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[去程](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/port0-start.webp)　[内城大门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/port0-far.webp)　[回程](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/port0-end.webp)|
|[043 北门·礼拜堂](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[去程](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/port43-start.webp)　[大道铜门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/port43-far.webp)　[回程](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/port43-end.webp)|
|[020 西门·主塔下层](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[去程](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/port20-start.webp)　[柱列门厅](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/port20-far.webp)　[回程](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/port20-end.webp)|
|[001 东门·时计塔下层](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[去程](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/port1-start.webp)　[熔印门廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/port1-far.webp)　[回程](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/port1-end.webp)|
|[068 鹰门桥下](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|[栅门锁闭](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/postern68-start.webp)　[酒窖内侧](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/side68-start.webp)　[拉开暗门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/side68-open.webp)　[抵达大道](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/side68-avenue.webp)　[返回酒窖](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/actions/side68-end.webp)|

在黑甲卫队，主动挥刀和守卫接触各触发一次先攻。玩家先攻时开局 220 点生命，守卫先攻时 202 点。两场均由游戏内自动托管获胜，战后回到各自接战坐标。王冠旗道没有固定哨位，原地不动时不累积遇敌距离。按住加速键沿长街往返，危险提示依次变为低、中、高。当次目标为 91.2 米，触发随机遭遇，战胜后回到同一位置。复核脚本也在挂载模型的王冠旗道实际走动，核对三段提示和随机遭遇标记。

两处宝箱领取后再次调查，没有重复得到奖励。两座弩台、四处号角、保险掣和绞盘的八个状态位分别核对过。乘绞盘到斩首广场后可以返回高台。外墙正门、礼拜堂、主塔和时计塔都用跨区键实际往返。鹰门桥下的门只能从酒窖一侧解锁，在大道一侧尝试调查和跨区仍留在原地。另从沉桶窟放下配重后到达外墙 534 运酒暗门，操作拉闸、穿到 068、再返回 534，核对了开门状态。

### 穿越路线和冒险进度

仓库默认测试中有一个战斗胜负断言先失败。因此另外用本地入口分别调用 `check-castle.mjs` 的 `campaign` 和 `avenue`。沿用种子 782347、默认牌组和游戏的自动战斗，挂载本区实际模型，不写入任何测试属性、掉落或进度标记。

- 同一份冒险进度完成 13 区，共胜 201 场。仓库的 `campaign` 用游戏地图移动接口逐格访问，酒窖按自身进入规则处理，另用 `walkRisk` 按距离抽取各区的随机敌人。固定哨位通过仓库的接触逻辑触发。该项验证进度、战斗和存读档，实际步行通行由九条路线和逐道口采样验证。外墙结束时为 14 级、累计 16 胜。凯旋大道结束时为 20 级、累计 46 胜，本区新增 30 胜。每一区的存档重载都逐室核对了访问、事件与最后一次调查结果。凯旋大道结束时的序列化长度为 322,545 个字符。全程见到 127 种敌人，完成 9 位领主与 9 项试炼，单次存档最大估算为 4,235,514 字节。
- 九条路线各自读取上述外墙完成时的存档。此时城门已开，测试入口从载入地点前往大道南门，省去已完成的外墙开门教程。沿用仓库路线的步行、弩击、开闸、遭遇、胜负、跨区和返程断言。九条路线共完成 29 场固定战斗。路线脚本只触发固定战斗，步行随机遇敌另用上面的实机与区域脚本验证。

|目的地|经过的标志房间|停用的弩台|固定战斗胜场|
|---|---|---|---:|
|礼拜堂|[068 鹰门桥下](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)，正路|无|3|
|礼拜堂|[068 鹰门桥下](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)，西绕|西|1|
|礼拜堂|[068 鹰门桥下](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)，东绕|东|1|
|礼拜堂|[078 鹰门顶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)，屋脊|西|0|
|主塔下层|[131 狮鹫脊顶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|西|5|
|主塔下层|[139 狮鹫桥下](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|西|6|
|时计塔下层|[107 停摆机廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|无|5|
|时计塔下层|[206 无名者墓场](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)|西|5|
|时计塔下层|[262 两王眺台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)，经观星台|西|3|

### 仓库默认测试未通过的部分

`npm test` 与 `npm run castle` 都停在 `check-castle.mjs` 第 358 行。仓库的穿越测试要求自动战斗结果为胜，实际为败。用集成主线原文件单独执行 `check-rpg.mjs` 亦得到第 358 行同一失败。因该断言在连续冒险之前，前述 13 区连续冒险结果来自单独调用，不代表这两条命令通过。

另行执行 `node check-combos.mjs` 时，红莲流切换武器的路线未达到断言所要求的通过率，报错为 `check-combos.mjs:820` 的 `lotus switch route`。替换为主线的原始游戏入口和区域代码重跑，均记录 `lotus 6/6/5`、17 条路线和 `rng 1014817947` 的第 2 回合败局，输出仅运行秒数不同。单独执行 `node check-keep-galleries.mjs` 通过，包含 109 间房和 39,072 条定向通行检查。

对照复现时分别加载主线原始区域和本次区域，用仓库的一级角色直接进入大道。逐场比对房号、剩余生命、等级、敌人和胜负，两份日志逐行相同，前 11 场胜利之后都在第六条路线的 [138 铁狮守关](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 败给咒甲幽灵女将。单换胧月流、红莲流或镜华流预设也会在各自的路线中落败。另试过在进入路线前只靠普通遭遇练到 4、5、8 级，仍各有败局。上表采用完成外墙的真实存档，不能代表一级直入也能全胜。未修改仓库测试、敌人、战斗或存档规则。

## 渲染开销

在 Apple M4 Pro、Chromium 无头模式、ANGLE Metal、1216 × 760、均衡画质和地面反射开启的条件下，逐间回放一次相同镜头。每列分别统计 315 个读数，P95 取排序后下标 298 的样本。场景更新前开始计时，渲染经 WebGL 同步读回一个像素后结束，不含压图、写盘和界面。

|同机位测量项|基准中位数|改造后中位数|基准 P95|改造后 P95|
|---|---:|---:|---:|---:|
|可见实例|8,116|8,759|18,722|19,525|
|可见实例三角面|318,202|344,068|560,316|582,878|
|整帧绘制调用|272|327|460|534|
|各遍渲染合计三角面|687,966|739,712|1,444,994|1,480,355|
|场景更新（毫秒）|1.1|1.2|2.1|2.3|
|更新及渲染合计（毫秒）|9.8|9.5|13.3|14.2|

同机位逐间计算，实例三角面增幅中位数为 9.3%，整帧绘制调用增幅中位数为 18.2%。实例三角面相对增幅最大的是 [063 授勋冠台·藏兵室「残垣星图」](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html)，由 244,827 增至 320,643，绘制调用由 208 次增至 330 次。另取 1,260 个四向实景取景，其中最高为 [009 息鼓台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/rooms/index.html) 的 871,785 个实例三角面。

另选 22 间复测转身。每轮预热全组，在各房间固定位置，视线从左偏 15° 转到右偏 18°，每隔 3° 采一帧。依次测改造版、基准、基准、改造版，在同一个浏览器顺序运行，每版各 528 帧。含同步读回的耗时中位数从 6.7 毫秒变为 6.9 毫秒，P95 从 9.1 毫秒变为 8.8 毫秒。

复测房号为 000、009、021、026、035、050、063、098、119、144、181、189、206、225、234、254、261、280、299、301、303、314。

本区场景登记的静态部件由 135,453 个增加至 225,040 个，几何与材质批次由 295 组增至 373 组，候选灯位由 1,522 处增至 2,122 处。部件共用实例批次，按视锥和距离筛选，灯光系统仅选择近处灯位。记录反映此设备上的取景成本。低配设备的内存压力、连续游玩帧率和真机温升仍需实测。

在完整的游戏界面中另测连续转向。以 000、009、063、065、206、314 的地图参观落点起步，依次跑基准、改造、改造、基准。每次选房后先预热 26 帧，再按住右方向键约 4 秒。其中 009、063、206 使用了新的地图参观朝向。下表统计浏览器 requestAnimationFrame 回调间隔，不能据此推断显示器实际呈现的帧数。

|版本|间隔数|中位数（毫秒）|P95（毫秒）|P99（毫秒）|超过 34 毫秒|
|---|---:|---:|---:|---:|---:|
|基准|5,736|8.3|10.1|10.3|0|
|改造后|5,736|8.3|10.1|10.3|0|
