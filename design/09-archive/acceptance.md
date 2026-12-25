# 09　藏书库实机验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[109 室图录](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/index.html) · [全区路线](README.md) · [施工记录](construction.md) · [检查脚本](check.mjs) · [取景脚本](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/09-archive/render.mjs) · [生成记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/09-archive/prompt.txt)

## 逐室核对

正式地图中藏书库为区域 09，运行时编号 3，房号 0–108。每间房有一张独立的 ImageGen 五视图设定，另有同一房间的正交模型剖视和透视实机。北向为世界坐标 −Z。长廊、回廊和阶梯按实际格心、标高与开口施工。画稿上不合理的墙或门不覆盖真实通路。

| 图录内容 | 每室视图 | 核对方式 |
|---|---:|---|
| 五视图设定 | 5 | 俯视和北、东、南、西四壁，原分辨率转为 WebP |
| 同机位广角 | 2 | 共用现行渲染器，旧版读取 6270c50 的藏书库模块。视角相同，旧照缩至 840 × 504，新照 1120 × 672 |
| 四向实机 | 4 | 按北、东、南、西顺序排成两行，沿室内无障碍路线后退取景 |
| 角色跟随 | 1 | 360 × 800，使用地图参观落点、视角和跟随镜头。望台保留仰视 |
| 模型正交剖视 | 5 | 水平切面在地坪上 4.72 米，立面自上而下为北、东、南、西。按每列外缘取墙跨，开口留黑。凹室、楼梯及门位另见施工平面 |
| 阶梯实机 | 有梯房间另加 2 | 20 段全部顺坡上望、向下回看，核对地毯、压杆和侧灯 |

共 109 张设定和 674 张场景图，783 个 WebP 的文件头、尺寸与内容去重检查通过。另存以下带界面实机照。图片都在设计目录，运行时使用 Three.js 几何、Sculta 构件与本地生成的材质。

[禁典司书之间（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/09-archive/field/37.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/index.html)

## 真实界面和存档

在独立 Chromium 环境中从[标题页地图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/rooms-atlas.jpg)进入参观。通过房间列表和楼层按钮逐一进入 109 室，核对房名与楼层。键盘从 20F [登上 21F](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/rooms-up.jpg)再退回 20F，退出后回到标题，参观没有创建冒险存档。图录在宽 360 和 1,400 像素下各打开 109 室，每轮解码 783 张图，平面陈设数、邻室导航、对照滑块和页面宽度检查通过。

冒险模式使用测试旅程产生的本地存档，从“继续冒险”进入，保留游戏界面。下面是前后画面和读档结果。

| 位置 | 实机记录 |
|---|---|
| 06 寄存卫所 | [读档恢复](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/rooms-restore.jpg) · 旧位置落入柜体，返回原格心，朝向仍为 0.41 弧度 |
| 37 禁典司书之间 | [挑战前](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/09-archive/review/rooms-37.jpg) · [战斗开始](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/rooms-37-after.jpg) · 领主沿王座中轴北移两跨，角色和跟随镜头留在原落点 |
| 39 秘仪·蛇文 | [挑战前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/rooms-39.jpg) · 按进场方向将对手安置在地纹前方 |
| 42 墨迹夹层 | [调查](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/rooms-42.jpg) · 原事件 wing_3_42 进入 mob_3_1，保留原有名称和战斗规则 |
| 49 书井藏兵室 | [开箱前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/rooms-49.jpg) · [获得炼金秘典](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/rooms-49-after.jpg) |
| 69 梯架绞车 | [移开前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/rooms-69.jpg) · [通道打开](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/rooms-69-after.jpg) · 双梯伏廊守卫从两名变成一名 |

## 可执行检查

在仓库根目录运行 `node design/09-archive/check.mjs --campaign`。检查使用正式旅程、碰撞索引和存档格式，所有状态保存在测试进程内。去掉 `--campaign` 可只测各独立场景。调整房间数据后，`--write` 从正式地图刷新图录平面。

- 109 间房、10,325 格、173 道拱门、20 段楼梯共 3,920 级。七闸全关时格心全部可达，三路分别为 85、181、243 条格边。七闸的 128 种开合组合均双向验证。全开后走过 36,668 条有向连接，每条左右各偏 1.2 米取 11 点，以 0.29 米角色半径检查净空。
- 两端门格与 04 礼拜堂、10 舞踏馆的配对和往返通过。93、104 号望台向对应塔身发射的视线未被新建筑挡住。另以天空着色复查 981 个方向，命中天空的仅有三处露台和 29、34 号通向露台的开口。
- 29 类、1,629 组落地陈设均有碰撞，同室陈设的占地矩形互不重叠。实测 109 个主展品视线及广角机位，侧翼织毯覆盖 309 处门槛与梯口。浏览器重置测试覆盖每组陈设内的旧存档和同格可用存档各一次。1,629 个受阻位置返回可用格心，1,629 个合法位置保持不变。
- 8 间宝箱房合计 13 个可取物格，每格检查 32 个朝向，共 416 次放置。失物兵库中央格有两次开箱，北排还有五件装备。另验 5 座祭坛、6 处休息、退信格对话、7 个机关的操作与重读、战败回档和伏廊守卫复位。
- 29 处战斗按实际触发方式核对并重读战斗存档，含 17 处步行遇敌、双梯伏廊、墨迹夹层、6 处精英、领主和三场秘仪。梯段不累计遇敌距离。秘仪既测缺少信物和前置阶段的限制，也在独立状态中补齐条件验证入战。
- 连续冒险从开启七闸后的测试存档出发，仅补入来自 01 区的月影钥匙。使用游戏的自动战斗和休息，覆盖十种游荡敌人，击败固定守卫、精英和领主。秘仪·蛇文战败回档后再次挑战，最终取得深渊刻印和第三阶段进度。

## 绘制开销

在 Apple M4 Pro 上用 Chromium、ANGLE Metal 离线分批拍摄。每个画幅各测 545 个建筑视锥，包含每室预设方向及四个正向。下表只统计可见建筑实例的分项峰值，不含角色、动态机关、反射重绘和后处理。

| 画幅 | 原三角面 | 新三角面 | 原批次 | 新批次 |
|---|---:|---:|---:|---:|
| 360 × 800 | 137,750 | 205,017 | 86 | 132 |
| 1280 × 760 | 191,197 | 336,695 | 94 | 151 |

在同一批 16 个实机广角机位上预热一轮，再测三轮，共 48 帧。1120 × 672 渲染后同步回读一个像素，改造前中位 8.9 毫秒、P95 为 14.5 毫秒，改造后中位 16.4 毫秒、P95 为 23.7 毫秒。增加陈设会提高绘制开销。这组数据包含同步等待，不能换算为持续游戏帧率，尚未在实体手机上测量。

可选复拍命令为 `node design/09-archive/render.mjs 11 37`，省略房号覆盖全区。需可加载的 Playwright、Chromium 及包含 6270c50 的 Git 历史，支持用 CHROMIUM 指定浏览器。脚本每批最多 12 室，重写所选房间在 field 下的图片。取景和剖切仅作用于测试页内存中的脚本，普通实机图和计时沿用游戏的裁剪逻辑。

## 全城回归

本次基于 43029f6。单区检查、连续冒险及上述浏览器复核通过。以下两项在当前分支和未改动的 43029f6 上均复现，保留原规则和断言。

| 命令 | 结果 |
|---|---|
| `npm test` | 场地遭遇和基础检查通过。RPG 回归运行至 check-castle.mjs 第 358 行，大道自动战斗得到 lose，断言期望 win |
| `node check-combos.mjs` | check-combos.mjs 第 820 行的 lotus switch route 断言失败 |

## 早期单区预览记录

下列照片和数据来自精修前的单区预览，供追溯早期结构、路线和取景调整。当前结果以上文为准。

### 实机记录

| 检查位置 | 画面 | 观察结果 |
|---|---|---|
| 20F 南入口 | [书桥](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/10.jpg) · [长廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/0.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/w0.jpg) | 书页下对准主阶，紫色灯列与两侧书墙分开 |
| 西工坊、东墨坊 | [抄经桌](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/73.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/w73.jpg) · [墨迹夹层](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/42.jpg) | 桌面保留弯页、羽笔、紫绒和烛光 |
| 书井三层 | [井底](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/46.jpg) · [仪厅](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/14.jpg) · [上廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/95.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/w14.jpg) | [首轮](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/first.jpg)两柱遮住金环，中央并为三跨后能看清星核和卫星 |
| 西北红窗、东塔钟盘 | [银笔露台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/104.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/w104.jpg) · [钟盘望台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/93.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/w93.jpg) | 原西台被禁书阁楼板挡住，移到西南侧。东台后移两格，避开屋檐 |
| 41F 及以上 | [禁书阁](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/105.jpg) · [王座](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/37.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/w37.jpg) · [天文穹顶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/68.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/w68.jpg) | 红窗、散页和王冠在北墙，露天观测架位于井上层东北 |
| 东翼出口 | [羽管谱厅](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/29.jpg) · [乐谱墙](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/89.jpg) · [东扉](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/1.jpg) | 出口预设机位对着东墙门扉，路线落在门格 |

### 步行、闸门与地图

- 使用单区预览生成的真实地面、梯段与门边，在本机 8509 运行 Chromium WebGL，ANGLE Metal，Apple M4 Pro。横竖屏分别为 1280 × 760 和 360 × 800。软件渲染首轮截图超时，最终截图取自 Metal。
- [全区图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/map.jpg)及局部图逐室检查 SVG 填充。各命中 10,325 个格心，房间外接矩形内另有 5,118 个空格中心未被误选。从标题页点图参观后退出，返回标题，浏览器本地存储未写入 RPG 存档。
- 在[登星大阶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/11.jpg)用触控摇杆和加速键从 20F [走上 21F](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/stairs.jpg)，键盘退到 20F，再[触控拖动转身](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/turn.jpg)。预览中切换设备位，检查[梯架挡门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/69.jpg)和[移开后的通道](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/09-archive/review/open.jpg)。
- 109 间房各自内部连通，20 段楼梯共 3,920 级。平面上有 3,180 处重叠投影，最多五层。七闸全关时全部格心可达，三路按指定地标到门格为 85、181、243 条格边。每道闸关闭时分别从两侧试穿，均受阻。
- 全开后实模逐条走过 36,668 条有向连接。每条再在中线左右 1.2 米各取 11 点，以 0.29 米角色半径检查净空。193 对相邻房间按房号去重，独立回路数从 78 增至 85。

### 视线与绘制

从望台眼高 1.68 米向实体模型投射，首个命中点分别为 (−471.20, 744.00, −1201.35) 和 (380.00, 452.00, −958.13)，两处另一座塔的目标均在竖屏外。

每间房在预设方向及四个正向测试，竖向视角 48°。表中为建筑实例的分项峰值，未计角色、动态机关、反射重绘和后处理。未在实体手机上测试帧率。

| 视口 | 视锥数 | 三角面峰值 | 批次峰值 |
|---|---:|---:|---:|
| 360 × 800 | 545 | 137,750 | 86 |
| 1280 × 760 | 545 | 191,197 | 94 |
