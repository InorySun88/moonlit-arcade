# 月蚀迷城 · 城堡 13 区布局
> **Runtime-only checkout / 游戏运行资产归档：** [历史设计素材、恢复索引和构建输入说明](ASSET-ARCHIVE.md)。


> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

**2026-12-19 已批准**　确定区域划分、相对方位、跨区通路和双塔近路的开启方式。房间数量、轮廓、楼层高度和建筑细节留待各区设计时调整。[当前可玩版本](../README.md)现有十三张可玩地图。

逐室截图和图库网页已从当前版本移除，文中相应链接固定指向最后保留它们的提交 `09f2c6ea`。如需在浏览器里翻看旧图库，按[归档恢复指南](ASSET-ARCHIVE.md)从该历史提交按需恢复所需网页和图像到本地工作区，不必创建完整历史 worktree。

[平面展开图与 3D 方位对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/castle-atlas.html) · 选中区域可在两图中对照位置。平面图按通路展开，3D 图的「地面」与「地下」采用相同比例、上北下南。全城视图将地下层下移，便于看清上下关系。

[初访时的区域连接与全城方位，西北主塔高出东侧时计塔（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/castle-atlas.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/castle-atlas.html)

全城图以色块表示分区。塔尖的高低比例取自第二区，当前坐标、标高和遮挡关系见[双塔与鹰门](02-triumphal-avenue/citadel.md)。

01 外墙、02 凯旋大道、03 猩红酒窖和 04 礼拜堂的[游戏内地图](https://eclipse.inoryworks.com/?map=03)按房间轮廓显示。同一间房去掉格线，穿堂、凹角、井口和酒桶架保留界线。下图记录旧版折翼庭、青铜翼卫列像和陈酿大库。

[三区局部地图实测（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/room-outlines.webp)

[第一区外墙](01-outer-wall/README.md)有 [516 室逐室平面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/routes.svg)、[实景与路线验收](01-outer-wall/acceptance.md)和[后区梯顶、门闩与存档约定](01-outer-wall/construction.md)。旧版[五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/rooms.html)留作美术参考。

第二区[凯旋大道](02-triumphal-avenue/README.md)可查[338 间逐室实景](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/index.html)、[七对门的坐标与闩位](02-triumphal-avenue/citadel.md)、[玩法规格](02-triumphal-avenue/specs.md)和[实机验收](02-triumphal-avenue/acceptance.md)。六条回路在圣像旁会合，鹰门桥上分别接两面墙，桥下与酒窖相通。

第三区[猩红酒窖](03-scarlet-cellar/README.md)在大道下方。第四区[礼拜堂](04-chapel/README.md)从铜门经中殿、唱诗席和后殿书桥接藏书库。[137 间逐室实景](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/index.html) · [分层平面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/routes.svg) · [轴测与纵剖](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/structure.svg) · [游玩规格](04-chapel/specs.md) · [实走验收](04-chapel/acceptance.md)

第五区[主塔下层](05-lower-keep/README.md)的柱列门厅可从内侧开南扉回大道。沿[六层平面图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/routes.svg)查看王座正面和两翼，或在[轴测与剖面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/structure.svg)上对照井口、断层和守陵道。升降梯从 13 放下后可双向通行。守陵道北端可双向通往 08 王族墓穴。[施工尺寸](05-lower-keep/construction.md) · [实机验收](05-lower-keep/acceptance.md) · [三路实测与井道横剖](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/approach.svg)

## 从南门进城

第一章两门之间的场景建设以[外墙损毁前建筑设定图](01-outer-wall/specs.md)为蓝本。战损任务按剧情保留破坏范围和通行变化。

外墙中轴从沉钟葬堂向北经绯月王座到内城大门。东、西两面城墙沿内城向北延伸，各有一座镜门和一架从二区高廊接入的悬梯。

- 当前闯关档从外墙首次推开 56 正门或经 527 进北窖，须先击败一区 26 裂城兽；全卡档无此首胜要求。两种模式都可以从酒窖南段 534 开暗门，绕到大道 68，再从内侧开正门。绕行不算首胜，也不发首领奖励。
- 守风楼和余摆楼各有 24 间可提前探索的塔楼房间。只有从 05 风剪台、06 引烟桥抽开对应门闩，才能穿过塔楼返回外墙。

**[第三区猩红酒窖](03-scarlet-cellar/README.md)** 的南段 38 间只计在一区。527 独立接北窖 143 间，534 接大道。折桥门可看见悬杯和断梁，下层可折回桥底。放气室泄压、踏入大道且内城大门已开，方可从北窖提起逆潮闸。早到可从蓝灯祈室返回。见[交互图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/03-scarlet-cellar/proposal/plan.html)、[平面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/03-scarlet-cellar/routes.svg)、[剖面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/03-scarlet-cellar/structure.svg)、[门禁](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/03-scarlet-cellar/scheme.svg)与[实测](03-scarlet-cellar/acceptance.md)。

全城 13 区共 2,142 间。礼拜堂内部编号仍为 2，地图显示为 04。十三区均已接入独立地图。见[区域编号、跨区通路与集成复验](integration.md)。

**[第二区凯旋大道](02-triumphal-avenue/README.md)**取代原「荒废回廊」，从城门向北平接。第三区猩红酒窖的入口在城门下方。玩家站在大道上，正前方是礼拜堂，西北主塔在更深处，塔尖高 1,008 米。城主之间的红窗在 744 米处，已经高过东侧 556 米的时计塔。南门和两座塔的入口同高。礼拜堂前七段宽阶共抬升 31.36 米。两座塔分别从西侧的王宫大殿和东侧的铸钟大殿上方拔起。

大道两墙的折剑楼、回音楼可提前探访，但不算进入双塔下层。新档击败 44 后，须从 79:3 步行到 43:1，先在礼拜堂外发现双封印。此时可从大道两座南扉进出主塔、时计塔下层，不用先抽塔内旧门闩；两印解除后才可从北扉进礼拜堂。[双塔门址与首访顺序](02-triumphal-avenue/chapter-two-progression.md)。北窖的守盏楼、量漏楼和礼拜堂的斜钟楼、汐刻楼，分别从本区高廊进。双塔升降梯仍停在上层。玩家从礼拜堂登上内城东翼，经时计塔上层横穿双塔之间的**浮庭长桥**，抵达主塔最上阶。空中长桥保留原位，桥心拓宽成浮游庭院，两者合为一区。主塔侧高、钟塔侧低，桥心向北退让。两处断口用折返阶梯衔接，南门视线受礼拜堂和外堡遮挡，只在高处露出错层的尖拱桥腹。

## 区域与通路

编号对应交互图的区域顺序。南门、酒窖、运酒暗门和逆潮闸按上文解锁。前四个区域的八座镜楼都须从后区抽闩。双塔升降梯分别从上层开启，七层归镜可从塔内回到城墙高廊。

| 编号 | 区域 | 3D 位置 | 规划相连 |
|---|---|---|---|
| 01 | 外墙 | 南门主轴、内城两面墙、镜塔 | 凯旋大道、猩红酒窖、主塔下层与时计塔下层的单侧门闩 |
| 02 | 凯旋大道 | 金线主路、双墙、悬杯井和两座镜楼 | 外墙、酒窖南段、礼拜堂、发现双封印后可走的 05/06 南扉与另有条件的两条高处回程 |
| 03 | 猩红酒窖 | 外墙正下方，运酒道向北深入城内 | 外墙、地下水脉、主塔下层与时计塔下层的塔门和归镜 |
| 04 | 礼拜堂 | 大道北端，雨院与井底回接中殿，书桥跨无声圣殿 | 凯旋大道、藏书库、双塔的南扉与上站归镜 |
| 05 | 主塔下层 | 西北塔基，守陵道向下 | 凯旋大道、王族墓穴、外墙、北窖与礼拜堂西廊 |
| 06 | 时计塔下层 | 东侧塔基，排水闸向下 | 凯旋大道、地下水脉、外墙、北窖与礼拜堂东廊 |
| 07 | 地下水脉 | 酒窖北面，向西通墓穴，向东通排水闸 | 猩红酒窖、王族墓穴、时计塔下层 |
| 08 | 王族墓穴 | 主塔地基下方 | 地下水脉、主塔下层 |
| 09 | 藏书库 | 礼拜堂后上方，夹层向东延伸 | 礼拜堂、舞踏馆 |
| 10 | 舞踏馆 | 内城东翼，乐师楼外梯通往钟面后方 | 藏书库、时计塔上层 |
| 11 | 时计塔上层 | 东塔钟面后方，西门上桥 | 舞踏馆、浮庭长桥 |
| 12 | 浮庭长桥 | 西高东低，桥心庭院后退，两侧折阶接驳 | 时计塔上层、主塔上层 |
| 13 | 主塔上层 | 西北主塔最上阶，城主之间俯瞰长桥与城门 | 浮庭长桥 |

## 双塔近路

两部升降梯分别从本塔上层放下，开启后可双向通行。地下路线能经两座塔底回到大道，无法绕过升降梯直达上层。[四区的两架悬梯](04-chapel/construction.md)分别从拖索桥与校音台的归镜抵达绞盘，与升降梯分开记录。

下表按能继续探索后区的旅程，经正门和大道到王座统计；往返同一区只计一次。经一区镜门或城墙高廊另可缩短回程。鹰门桥下暗门与水脉沉闸各自开启。镜塔初访不会进入后区主地图，也不计入后区通关。

| 开放进度 | 经大道到王座的路线 | 区数（去重，含起终点） |
|---|---|---:|
| 初访、升降梯未放下 | 外墙 → 凯旋大道（先到礼拜堂门外）→ 主塔下层、时计塔下层（顺序任选，各自返回大道）→ 礼拜堂 → 藏书库 → 舞踏馆 → 时计塔上层 → 浮庭长桥 → 主塔上层 | 10 区 |
| 时计塔已通 | 外墙 → 凯旋大道 → 时计塔下层 → 时计塔上层 → 浮庭长桥 → 主塔上层 | 6 区 |
| 双塔已通 | 外墙 → 凯旋大道 → 主塔下层 → 主塔上层 | 4 区 |
