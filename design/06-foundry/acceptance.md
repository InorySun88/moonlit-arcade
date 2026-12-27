# 06　时计塔下层　实机验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[109 室图录](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/rooms/index.html) · [五层平面与回程](README.md) · [施工记录](construction.md) · [模型回归](check.mjs)

## 逐室实装

本次基线为十三区合并版 `6270c50`。图册中的 06 区对应事件引擎的 `11 / foundry`，房号 0–108。五层分别有 19、25、20、22、23 室，从 7F 到 B18 共 109 室。保留 16 间战斗房、10 间宝箱房、6 间祭坛和 7 个休息点。

[逐室摆位](../../dist/foundry-arrangements.js)按本地格网记录 109 件主件、940 组台架和 888 组独立陈设的实际位置和朝向。在墙、门拱、井缘和露台上分别布置灯具、龛饰、花窗、挑檐与传动构件。每间的图录将碰撞范围、门位、机关、楼梯和相邻房间链接叠在同一张平面图上。

核对[主件造型](../../dist/foundry-centres.js)时，取基座上方局部原点高于 0.52 米的构件，比较网格、位置、尺寸和旋转。忽略配色、房间坐标及绘制顺序后，109 组造型仍各不相同。9,030 个非楼梯格心到本室最近一组新增陈设中心的水平距离，中位数为 5.37 米，95% 在 12.02 米内，最远 22.16 米。原有大型机械、墙饰和吊灯均未计入距离。

| 资料 | 取景及核对方式 |
|---|---|
| [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/rooms/83.webp) | 逐室使用 ImageGen 绘制，含一张平面及四张立面。[提示词](rooms/prompts.txt)按房号顺序排列。图中文字和比例只供造型参考 |
| [改造前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/rooms/before83.webp) · [实装后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/rooms/after83.webp) | 同一 WebGL 管线，1088 × 640，竖向视角 50°。每室在[实测数据](rooms/survey.js)中保留相机和目标的世界坐标。基线及新场景均隐藏角色和界面 |
| [俯视剖切](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/rooms/top83.webp) · [四向实景](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/rooms/walls83.webp) | 正交相机对主层逐段取景，剖切高度 7.82 米，低拱的 54、95 室为 6.05 米。楼梯另标在格网上。平视四图依次向北、东、南、西，竖向视角 62°，从站立高度观察。高处地标和遮挡处调整仰角或横移 |
| [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/rooms/tour83.webp) · [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/rooms/phone83.webp) | 本地 Chromium 用游戏全区图依次选中 109 个房号，逐一核对房名和到达镜头。保留角色、地图与界面。两次结束参观均返回外墙标题，浏览器存储仍为空 |

图录采用 763 张 WebP，合计约 106.4 MiB。原稿宽 1536–1774 像素。所有图均已解码并核对尺寸和唯一性。图录及截图均留在设计目录，场景渲染使用三维模型。

## 通行、存档与模型

工作树根目录中的 `node design/06-foundry/check.mjs` 直接加载集成版地图和模型，核对图录是否与现有摆位一致。改动布局后可用同一命令附加 `--write` 更新实测数据。

* 9,156 个格心，21 段楼梯，179 道拱门，187 对连通房间。按实际碰撞逐格双向行走，32,142 条有向连接均通过沿线半径 1.2 米净空检查。楼梯两端分别沿中线及两侧 1.2 米处，在 0.19、1.68、2.11 米三种高度投射共 378 条射线，全部通过。
* 16 间战斗房各保留一条 3.6 米巡逻路线。每条路线按游戏的巡逻姿态取样 81 次，守卫始终在原格内，半径 0.48 米内无障碍。
* 七闸全关的三条地标路线为 112、218、200 步。最短路从全关的 90 步缩短到全开的 80 步。检查门栅双向阻挡、上移 6.55 米与复位、手轮旋转、停锤、卸压、悬笼和两处望台的视线。
* 旧存档可能落在新增家具内部。[地图建造](../../dist/cellar-floor.js)通过区域可选的 `installFixtures` 在读档校验前登记实体。现行规则不再挪动这类位置，而是判为不兼容存档并保留原档。
* 施工复测将高钟龛和灯龛的墙徽抬离拱肋，缩短过梁外墙窗台，改用低灯避开分铜池的低拱，收回炉口饰钉。对主层 15,924 段水平连接检查净宽 2.4 米、地面以上 0.173–2.108 米的通行范围，固定网格未侵入。对新增台架及主件做包围盒与三角面相交筛查，复测未检出与墙体、其他台架和既有机械的冲突。
* [卸压排水闸回望](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/06-foundry/review/room-fixes.webp)时，B18 的远门洞原先会露出天空。室内最长视线穿过 39 格，约 296 米。地坪与顶板沿连续格合并，保留 366 米内的结构轮廓。全开闸后，从 1F 及以下的 108 段长直道两端各向下、平视、向上投射，648 条射线全部命中建筑。

## 从地图参观到冒险模式

[行走取景](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/06-foundry/review/room-walk.webp)保留游戏的跟随相机与小地图。在隔离的 Chromium 页面进入地图参观，向内存中的游戏脚本临时加入摇杆输入和步进控制，使用原有移动、碰撞和相机逻辑。依次走完三条地标路线、全开回程、全部楼梯往返以及 229 处室间格边的双向穿越。路线之间重置起点，单条路线内连续行走。

共跨过 1,362 条格边，覆盖 109 间、374 种有向房间连接与 21 段楼梯。逐段在中点附近及终点检查角色投影、相机、所在房间与高度，终点水平误差最大 1.2 厘米。返回外墙标题后本地存储仍为空。

[竖屏触控往返](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/06-foundry/review/room-fixes.webp)使用未插入步进控制的游戏页面。在 390 × 844 的 Chromium 触控模拟中滑动转向、点击疾跑并按住虚拟摇杆，从 1F 裂钟后座走到 B6 撞锤齿列，转身上楼回到原室。两次往返测试退出参观后均未写入存档。

[冒险交互](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/06-foundry/review/room-actions.webp)使用游戏原有脚本。在一次性浏览器环境载入测试存档，关闭地图参观后以房间选择器定位，使用游戏交互键与通行键核对以下结果。

* 七处机关逐一开启，存档中的开闸记录从 0 变为 127。十个宝箱各发放一次物品，六处祭坛均可触碰，七处休息点均能记录归返地点。
* 凯旋大道侧在熔印门廊抽闩后可双向通过，地下水脉侧初访即可往返。升降梯在下层无法直接启用，从上层释放后往返成功。
* 重新载入后，机关、宝箱和祭坛都没有重复触发，升降梯仍能双向通行。用两份存档进入撞锤齿列，未停锤时有两名守卫，停锤后只剩一名。

在十三区合并版运行 `npm test` 和 `npm run castle`，两项均通过。全城共 2,043 室、111,676 格，06 区的 128 种开闸组合均通过。全程测试进入本区前累计 400 场胜利，离开时为 416 场，走完全城共 455 场。最大存档为 4,918,320 字节。

`npm test` 输出两条 Three.js 材质缺少贴图的警告。回溯到 `check-field-encounters.mjs` 的第 45 行，外墙巡逻用例创建角色时未提供面部图集。该用例及角色代码与基线一致。06 区的浏览器测试未出现脚本或 WebGL 错误。

## 绘制量与帧间隔

| 相机 | 基线三角面峰值 | 实装三角面峰值 | 基线批次峰值 | 实装批次峰值 |
|---|---:|---:|---:|---:|
| 360 × 800 | 124,016 | 189,207 | 73 | 110 |
| 1280 × 760 | 190,755 | 329,188 | 96 | 126 |

竖向视角 48°，每房取到达视角及四个正方向，每种比例 545 次，统计可见实例。到达视角随房间主件调整。批次和三角面分别取峰值，未计角色、倒影重绘和后处理。另检查竖屏肩后视角下的炉火，避免套用小蜡烛 16 米的剔除距离。

Apple M4 Pro，Chromium WebGL 经由 ANGLE Metal。6、19、35、44、108 室在 1256 × 750 和 390 × 844 下各取 40 个稳定动画帧间隔，中位数和 P95 均为 16.7 毫秒，最长 16.8 毫秒。此项观察浏览器回调间隔，受刷新率限制，未测实体手机。

---

## 早期单区预览记录

以下为集成及逐室改造前的记录，保留原有截图和测量供对照。

### 实机取景

在 Chromium 中通过全区图点选熔印门廊，房间选择器切换机位。WebGL 使用 SwiftShader。横屏为 1280 × 760，竖屏为 360 × 800。单区预览使用游戏角色、镜头、地图、行走、碰撞和绘制管线。表内含迭代中的取景，横屏复测更新了窑场与齿列的拱顶、灯色和花窗。

| 地点 | 画面 | 核对内容 |
|---|---|---|
| 门廊 | [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/final-0.jpg) · [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/0.jpg) | 井笼、裂钟和过梁依次入画。两侧可绕开井口 |
| 悬笼井口 | [初版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/w1.jpg) · [改后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/final-1.jpg) · [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/1.jpg) · [放笼](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/final-lowered.jpg) | 原机位只见笼底。将门房中心对齐门槛，仰角 0.49 弧度，复测悬停与下放 |
| 铸钟大殿 | [钟腹](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/5.jpg) · [过梁横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/w34.jpg) · [过梁竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/34.jpg) | 由低处仰望吊轴，登上西梁可从背面看到裂口 |
| 东窑 | [浇铜](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/final-20.jpg) · [炉爪](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/20.jpg) · [淬火槽](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/w61.jpg) · [冷钟胚](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/61.jpg) | 炉膛、提链、钟模和冷却水同属一条工序 |
| 撞锤齿列 | [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/final-45.jpg) · [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/45.jpg) | 机位偏向左锤，窄屏也能辨认锤头、齿轮与砧座 |
| 排水闸 | [满压](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/final-87.jpg) · [卸压](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/final-vented.jpg) · [竖屏表盘](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/87.jpg) | 阀轮旋转，表针回落，水柱同步收细 |
| 水脉门 | [检修窄门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/final-95.jpg) · [回望水闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/final-2.jpg) · [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/2.jpg) · [拖动转向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/turn.jpg) | 检修通道降顶后管线仍可从下方通过 |
| 望台 | [主塔](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/27.jpg) · [钟塔](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/38.jpg) · [横屏西北](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/w27.jpg) · [横屏东塔](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/w38.jpg) | 竖屏两处望台分开取景，无替代背景图 |

### 通行与机关

109 间、9,156 格、21 段楼梯。2,622 处平面坐标重叠，最多五层。179 个室间门洞，计入通厅共 187 对相邻房间。七闸关闭时独立回路 72 条，全开 79 条。全关时从南口可达所有格，七闸逐个双向试撞，均无法穿过。逐一开启后，相邻两格间最短路从 27 至 63 步降为 1 步。实测每扇栅栏上移 6.55 米并复位。

载入 565 处分层障碍，开闸后实走 32,142 条有向边。每条分 85 段，水平步幅小于 9 厘米。每格中心及沿边采样按 1.2 米半径调用碰撞检查，入梯出梯和回转均通过。运行时角色半径 0.29 米。沿 21 段楼梯的坡面中线和左右各 1.2 米处，眼高 1.68 米向上端投射 63 条射线，未撞到可见模型。

[全区图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/wmap.jpg)和局部图分别用浏览器 SVG 几何填充核对。9,156 个室内格心全部命中，房间外包矩形内 3,984 个空格心均排除。点图参观后回标题，未产生冒险存档。触控和动画用例以固定帧间隔推进游戏回调，保持游戏的单帧时间上限。[裂钟后座下行](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/06-foundry/review/stairs.jpg)用触控摇杆从 (380, 0, −1064) 沿中线走至 (380, −1.93, −1071.07)，按 S 折返至 (380, 0, −1062.66)。首次截图超时，独立复测时降低移动过程的渲染分辨率并关闭反射，截图时恢复 360 × 800。

按单区预览接口切换 devices 与 liftOpen，实测笼底从高出地面 5.1 米落到门槛，关回后悬停。锤臂运转、止锤、保持和复位均按实例变换核对。水柱横向倍率从 1 缩到 0.09 后可复位。

### 视线与绘制量

从眼高 1.68 米向原大道塔冠发射射线，西北望塔首个命中点为 (−471.20, 744.00, −1201.35)，金针望台为 (380.00, 449.20, −958.13)。两者距瞄准点分别不足 0.01 米、2.87 米，另一座塔的地标在竖屏外。

| 48° 竖向视角 | 视锥数 | 可见实例峰值批次 | 三角面峰值 |
|---|---:|---:|---:|
| 360 × 800 | 545 | 73 | 124,016 |
| 1280 × 760 | 545 | 96 | 190,755 |

每房取预设和东南西北方向，分别取峰值。统计城堡模型的可见实例，含动态件，未计角色、倒影重绘和后处理。未测实体手机帧率。

单区预览当时使用临时运行时 `.qa/preview/`，仅覆盖本区。当前检查直接从 `dist/` 加载集成版游戏。

## 第二章 A：金针望台环线

从真实 06 的熔印门廊出发：西侧铜砝码库、绳床、折柄绞车（09:39）→ 绞车打开的门 → 铸钟大殿（05:31）→ 引火前庭、湿砂门东阶 → 引烟桥（37:26）→ 金针望台（38:45，调查金针封纹）。标识使用既有的金属、发光材质；7F 是本区屋面，非时计塔上层。推荐回程沿冷月回廊、西风雨棚、铅锭庭和铜砝码库到 00:18，也可随时原路折返。

- **本塔结果**：仅调查走完环线的封纹写入 `roomExploration.clockNeedleSeal === true`。`clockNeedleStep` 是实走阶段，非完成位；不消费钥匙、不发战利品、不打开礼拜堂。角色对白和其他区域门禁不在本项范围。
- **旧档**：原绞车已开则在 09:39 查看已升起的配重，不重复开闩。于指定实体连接行走才记进度；重读存档、传送、祈祷、倒穿西梯不代替解封。保留 38:50 祭坛、26:70 归镜与原退路。
- **回归**：`node design/06-foundry/needle-ring.mjs`；也随本区既有必需检查运行。提供 `CLOCK_RING_CHALLENGE_SAVE`（真实已过绯月的闯关存档）可加测闯关。样线走到 38:45 为 95 格步，再经过相邻旧祭坛 1 步，西线回程 52 步，共 148 步、12 房。经过一个既有战斗房，不代表固定打一次或不会随机遇敌。

- 双塔共存回归：同一个存档先实走主塔，传送不能代替邻格踏印；再实走时计塔。两塔阶段踏印立即落盘，分别记录完成位；外部机关及双塔封印不互相覆盖。必经绞车的操作提示与回执支持中英文。
