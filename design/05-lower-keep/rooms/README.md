# 主塔下层 · 逐室验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[109 室图录](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/index.html) · [逐室绘制数据](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/rooms/measurements.csv) · [原地形与路线](../README.md) · [可执行检查](../../../check-keep-galleries.mjs)

图录可离线打开，房号从 000 到 108。滑块左侧取自集成版 `6270c50`，右侧为本版，采用相同的自由镜头坐标、朝向和视场角。地图参观图保留玩家，展示进入房间的第一眼。北、东、南、西四张实机各自从室内取景。选择平面图上的机位可查看拍摄方向，悬停在陈设上可查看名称。

| 内容 | 数量 | 读图说明 |
|---|---:|---|
| [ImageGen 设计](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/plates/099.webp) | 109 张 | 每室一稿，左侧为俯视图，右侧四立面按北、东、南、西排布。原始 PNG 经逐张比对，保留原分辨率转存 WebP。 |
| [游戏模型剖视](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/sections/099.webp) | 109 张 | 每张 2,952 × 1,540 像素。俯视图剖开屋顶，右侧依次为北、东、南、西四面正交投影，供并排比对。 |
| [游戏实拍](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/after/099.webp) | 905 个画面 | 含原版与本版主景各 109、四向 436、参观落点 109、楼梯 84、机关 28、宝箱和接敌 30。每帧 960 × 540，多机位合图 1,920 × 1,080。 |

设计稿中的文字、比例和开口位置偶有偏差。建模以原有六层地形、门槛和机关位置为准。平面图的色块只标本次新增陈设的碰撞范围，已有建筑、立柱、活动机械和事件物件仍保留在游戏里。地图参观的首视角新增 69 处，另将 082 的朝向从地面调到金钥和暗渠。原有的望塔、仰视井心等构图继续保留。

正交图直接取自游戏三维实例。平面按当地面以上约 5.17 米筛选构件，屋顶和高处装饰可从立面与实机补看。立面沿各方向的外缘截取，保留立柱、门洞及临墙器物。凹形平面会把不同进深的外沿投到同一面。桥梁和开敞台地沿用真实宽高比，栏杆在长边投影里很细。[井厅](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/sections/001.webp)以金边圈出本室并保留相通空间，[吊桥](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/sections/037.webp)单独保留悬索。剖视图不含角色和镜面反射，动态机关以实机开合图为准。

## 从门厅到封门

| 房间 | 还原重点 | 图像 |
|---|---|---|
| 000 柱列门厅 | 月轨浑仪、星图、典籍与长枪，留出正中仰望梯笼的视线 | [设计](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/plates/000.webp) · [原版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/before/000.webp) · [本版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/after/000.webp) · [入口](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/visit/000.webp) |
| 026 南侧投石口 | 轮轴、绞筒、投臂与石弹，拉开背面山体并补齐远塔灯室 | [设计](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/plates/026.webp) · [原版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/before/026.webp) · [本版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/after/026.webp) |
| 042 北廷 | 金翼日月台、庭柱、上层肋架与北立面高窗 | [原版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/before/042.webp) · [模型](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/sections/042.webp) · [本版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/after/042.webp) · [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/walls/042.webp) |
| 054 西判席 | 秤臂、支点、吊盘、砝码与烛座 | [设计](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/plates/054.webp) · [模型](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/sections/054.webp) · [本版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/after/054.webp) · [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/walls/054.webp) |
| 067 葬车栈 | 轮轴、双侧挽幔、垂链、月纹覆布和两端蜡烛 | [设计](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/plates/067.webp) · [模型](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/sections/067.webp) · [本版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/after/067.webp) |
| 079 悬索码头 | 链吊青帆船、船肋、水槽、绞盘和桨架 | [设计](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/plates/079.webp) · [模型](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/sections/079.webp) · [本版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/after/079.webp) · [巡逻](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/encounters/079.webp) |
| 088 南封石 | 两列共六座月纹石椁，锁链收拢至刻印封石 | [设计](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/plates/088.webp) · [模型](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/sections/088.webp) · [入口](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/visit/088.webp) · [本版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/after/088.webp) |
| 091 记名堂 | 金页名册、两侧书案与墓室碑柜 | [设计](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/plates/091.webp) · [本版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/after/091.webp) · [宝箱](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/encounters/091.webp) |
| 105 石狮甬道 | 衔环狮面、夹道石狮与爪下两半星月印 | [主景](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/after/105.webp) · [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/walls/105.webp) · [入口](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/visit/105.webp) |

[陈设表](../../../dist/keep-galleries.js)按房间记录主景、配色、夹道陈列和四向器物。[模型](../../../dist/keep-collection.js)以游戏几何、曲面和雕件组装。为大道和礼拜堂的归镜、门闩留空后共 2,346 组，其中 109 个独立主景，配套陈设 2,237 组，分 51 类。44 个主景依墙布置，其余 65 个落在厅内。430 个方向配置贴墙或临栏陈设。升降井前的南向、王座厅的北向、东西链座的南北向共六处与井厅相通，四向照片保留真实开口。

## 路线与交互

[建筑模块](../../../dist/keep-shell.js)按实际格边延伸地毯、轨道和水渠。20 段楼梯共 120 个坡道格、3,360 级踏步，两端以向上或向下的灯徽标记。S04 从银针飞廊升至簧片房的末段原本被西屋架遮挡，现已收短屋面。断层吊桥的缆索和塔饰也已压到上层空甲列阵的地板以下，北廷塔尖避开上层机座。

[S04 修复前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/stairs/004-before.webp) · [S04 修复后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/stairs/004.webp) · [S20 上下行](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/stairs/020.webp) · [悬臂机座落点](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/visit/024.webp)

| 操作位置 | 开启的通路 | 操作前后 |
|---|---|---|
| 008 回程闸楼 | 000 ↔ 007 | [回程闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/mechanisms/008.webp) |
| 028 配重房 | 010 ↔ 014 | [配重](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/mechanisms/028.webp) · [双卫](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/encounters/throne-2.webp) · [卸重后单卫](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/encounters/throne-1.webp) |
| 036 索桥桥头 | 036 ↔ 037 | [吊桥](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/mechanisms/036.webp) |
| 066 断轴间 | 058 ↔ 059 | [井侧横栓](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/mechanisms/066.webp) |
| 074 冰镐仓 | 072 ↔ 073 | [水轮](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/mechanisms/074.webp) |
| 084 石函门廊 | 083 ↔ 084 | [守陵桥](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/mechanisms/084.webp) |
| 108 垂首列像 | 002 ↔ 101 | [封门石狮](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/05-lower-keep/rooms/mechanisms/108.webp) |

每组机关图左列为操作前，右列为操作后。上排拍操作位置，下排拍受控通道。主塔下层的显示区号为 05，运行时区域 ID 为 10。跨区口仍是 02 凯旋大道、13 主塔上层和 08 王族墓穴。放梯条件与墓门封锁沿用原规则，转动石狮只连通区内。

## 验收方法

- `node check-keep-galleries.mjs` 加载实机地图和碰撞体，比对 [房间及机位数据](rooms.js)。覆盖 10,988 格、148 处门洞、15 处敞开连接、39,072 条有向格边和 545 个取景位置。逐段双向投射楼梯视线，并检查家具至通行中线的余量。单独对 19,536 条无向格边沿四个高度和中线左右 0.32、0.48 米取样，未发现静态实体穿过路线。
- 在 390 × 844 浏览器参观模式下，以 20 毫秒步长调用游戏移动逻辑，沿指南针路线控制转向和冲刺。经过正面、西阶、东渠分别用 4、190、188 条格边抵达井前，从井前经正门返回均为 4 条。另一次连续巡游到达全部 109 室，途经升降井和墓穴封门后返回，共走 3,576 条格边。20 段楼梯与 141 扇无机关门均双向走通。各次停步与目标格心的位置偏差均小于 5 厘米。退出参观未写冒险档。
- 在隔离冒险档中核对 7 处机关开合、12 个宝箱、16 处巡逻、11 个休息点、5 个祭坛的提示。每个宝箱检查四个朝向的落点并验证不会重复发奖。七处机关全开后读档值为 127。
- 旧版在风剪台休息并开启七处机关，存到双棺台后来新增的棺座范围内。本版继续和刷新后都回到原格心，保留朝向、检查点与机关。接入礼拜堂前曾以 2,348 处陈设中心模拟受挡存位，检查 109 个可用存位与 120 个楼梯存位不被挪动。切回大道再进入后，本区碰撞体总数仍为 4,494。
- 712 张 WebP 均通过格式、尺寸、解码和去重检查。合计约 161.4 MiB，单张最大 738 KiB。在 1,440 与 380 像素宽的浏览器中逐室检查图录、链接、六个机位与前后滑块。宽屏另测并排对照。全部图片、图录与测量表只在设计目录，游戏运行时不加载。
- `npm test` 与 `npm run castle` 均通过。全城冒险回归覆盖 13 区，完成 455 场战斗，最大存档 4,918,320 字节，低于 5 MiB。主塔下层的 16 场计入本区，离区读档时访问记录、事件和检查点保持一致。
- 野外接敌测试有两条 Three.js 贴图参数告警。追踪到 `check-field-encounters.mjs` 的内存假贴图没有提供角色面部与耳部所用的贴图，原版 `6270c50` 复跑也出现相同的两条告警。本区使用实际素材的浏览器验收未出现加载或渲染错误。

## 性能口径

固定视场角 63°、画幅 16:9，主景和四向共 545 个机位。可见实例三角面中位数 178,742，峰值 430,554，位于北廷。批次峰值 145，位于井西看台。检查上限为 450,000 面和 200 批。原有竖屏与横屏视线检查的最高值分别为 262,024 面、132 批和 352,413 面、138 批。

[逐室表](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/05-lower-keep/rooms/measurements.csv)记录 960 × 540 下每间房的原版主景、本版主景、四向和地图参观画面。读数是完整 WebGL 帧的绘制调用与三角面，含反射等渲染过程，参观画面还含人物。同机位主景的整帧三角面中位数从 327,408 增至 390,481，绘制调用中位数从 133 增至 186。

连续帧另用 Apple M4 Pro、Chrome for Testing 151.0.7922.34、WebGL 2 和 ANGLE Metal 采样。1280 × 760，均衡画质，开启反射。在 000、003、022、024、028、037、071、080、098、106 的地图落点，原版和本版每处先预热 32 帧再取 180 帧，共 3,600 个样本。各房帧间隔中位数均为 8.3 毫秒，两版各房第 95 百分位最高均为 9.0 毫秒。这组数据受刷新率限制，不代表手机 GPU 的帧率。

下表各列均按原版 → 本版排列。

| 采样房间 | 第 95 百分位帧间隔（毫秒） | 整帧绘制调用中位数 | 整帧三角面中位数 |
|---|---:|---:|---:|
| 000 柱列门厅 | 8.4 → 8.7 | 248 → 302 | 1,795,566 → 1,869,204 |
| 003 王座厅 | 8.7 → 9.0 | 244 → 310 | 1,802,712 → 1,896,662 |
| 022 井西看台 | 8.7 → 8.4 | 278 → 357 | 1,955,628 → 2,032,276 |
| 024 悬臂机座 | 9.0 → 8.4 | 208 → 246 | 1,616,538 → 1,685,698 |
| 028 配重房 | 8.4 → 8.4 | 208 → 260 | 1,638,370 → 1,705,730 |
| 037 断层吊桥 | 8.5 → 8.4 | 246 → 290 | 1,962,250 → 2,007,526 |
| 071 井底泄洪口 | 8.5 → 8.4 | 284 → 342 | 1,825,000 → 1,906,952 |
| 080 倒悬灯洞 | 8.4 → 8.4 | 202 → 236 | 1,713,206 → 1,773,138 |
| 098 双棺台 | 8.4 → 8.4 | 182 → 212 | 1,571,264 → 1,624,374 |
| 106 白蜡祭台 | 8.4 → 8.4 | 168 → 212 | 1,673,142 → 1,703,320 |

相对 `6270c50`，7 个运行时脚本增量共 163,259 字节，按文件独立 gzip 估算增加 54,585 字节。共享代码变动集中在 [进场定位](../../../dist/game.js)、[附近光源](../../../dist/castle.js)和[烛光着色](../../../dist/light.js)。新增位置回退与冷暖灯区分仅在主塔下层启用。共享位置合并时需保留其他区域的对应处理。
