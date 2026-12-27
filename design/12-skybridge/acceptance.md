# 12　浮庭长桥实机验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[路线和七闸](README.md) · [施工坐标](construction.md) · [可执行检查](check.mjs)

## 110 室精修验收

[逐间图录](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/index.html) · [同机位取景脚本](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/capture.mjs) · [机位坐标](cameras.json) · [设计提示](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/prompt.txt)

集成版以 `2c20a80` 为改造前基线。参观编号为 12，内部地图为 6。原有地图格、跨区口、闸门、战斗及掉落规则保持不变。Sculta 构件和 Three.js 曲面由游戏的实例批次绘制，五视图和审阅图片只在设计目录中。

### 逐室画面

110 份独立五视图对应 0 至 109 室。每室另存 6 张实机图，共 1,320 个画面。改造前后各一个相同自由镜头，一张按本层占地裁切的正交俯视，一张从地图参观落点拍下的角色视角，另有原地转向和分面走近各四个镜头。四格左上为北，右上为东，左下为南，右下为西。俯视为检查布局隐藏了屋顶、高处构件和其他层。门位、方位和楼梯按实际地图校正，图中标字和图示开口仅作设计参考。

图录在 1360、390 和 320 像素宽度下逐室解码全部 770 张 WebP，核对房名、格数、相邻房间、键盘切换、对照滑块及两组四向图。按相同顺序重拍，660 张实机图均与留档逐字节一致。另用未插入取景脚本的游戏页面，通过 `?map=12&room=42` 等地址直接进入，横竖屏各走查 11 个房号。检查区域、房名、退出参观和本地存储，退出后没有生成冒险档。

[停风闸室 · 横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/desktop-5.webp) · [荆花王座 · 竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/mobile-42.webp) · [青丘春 · 竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/mobile-63.webp) · [游戏地图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/desktop-map.webp)

### 空间和交互

| 项目 | 结果 |
|---|---|
| 陈设 | 新增 4,013 组带碰撞的三维陈设。包括 110 处主景、521 处沿墙陈设、王座旁一座玫瑰圣盏、1,670 组配套家具，以及 1,305 处花槽、119 处风管和 287 处书橱。合计 5,257 处阻挡 |
| 路线 | 10,806 格。各房内部连通，闸门全关仍可到达每格。全开时使用 1.2 米半径实走 38,268 条有向连接。按房间对统计，160 对经拱门相接，8 对为开放分界。三条地标路线仍为 159、283、475 步 |
| 楼梯 | 22 段、110 斜坡格、3,080 级踏步。新增陈设的碰撞盒四角都在本层本房，避开梯段且与既有阻挡分离 |
| 两端跨区 | 1 时计塔西门与时计塔上层 37 往返，29 主塔东门与主塔上层 26 往返。门口视线首个交点分别为 3.346 米、3.410 米。4、2、34 室看主塔、时计塔、礼拜堂的远景射线均命中目标 |
| 机关与宝箱 | 逐闸测试阻挡、抬升、复位和绕行，复查绞盘风箱停转与恢复。实际旅程操作七道闸并开启六处藏兵室，核对长枪名称和掉落实例，读档后机关保持开启且宝箱不能重复领取 |
| 存档兼容 | 旧版在归雁廊东侧空位保存，换新版加载时会与修枝台重合。共享 `game.js` 将本区加入已有的同格回退条件。浏览器加载旧档验证房间、朝向和可走性。另用真实落点函数复测 4,013 处新阻挡中心和 10,806 个合法格心，含楼梯。前者回到原格可走处，后者坐标和朝向保持不变 |

### 性能

在每个房心测预设方向及四个正向，视角 48°。两种宽高比共 1,100 个视锥。最高面数均出现在 97 播种环道。实例网格统计包含动态件，单独绘制的角色、反射和后处理不计入面数。

| 视口 | 三角面峰值 | 可见批次峰值 |
|---|---:|---:|
| 360 × 800 | 266,334 | 149 |
| 1280 × 760 | 393,764 | 167 |

Apple M4 Pro，Chromium，ANGLE Metal。两版使用相同参观位置和新版朝向，每室预热 4 帧再小幅转动视角采样 8 帧，每行 880 帧。计时包括绘制和一个像素的同步回读，排除垂直同步等待。结果反映该 Mac 的渲染耗时，实体手机帧率仍需另测。

| 画布 | 版本 | 中位数（毫秒） | P95（毫秒） |
|---|---|---:|---:|
| 390 × 844 | 精修前 | 4.50 | 7.20 |
| 390 × 844 | 精修后 | 5.40 | 8.30 |
| 1152 × 720 | 精修前 | 5.00 | 7.50 |
| 1152 × 720 | 精修后 | 6.40 | 9.40 |

另在 390 × 844 画布往返时计塔上层与浮庭长桥 8 次，每次回到 42 室。去掉首次后，单次 `buildCastle` 耗时中位数由 77.6 增至 159.8 毫秒。精修版每次回到相同视角都记录到 5,257 处碰撞、133 份已上传几何体、28 张纹理。垃圾回收后的 JavaScript 堆中位数由 77.1 增至 100.2 MiB。

### 复验

从仓库根目录运行 `node design/12-skybridge/check.mjs`，可检查地图、模型、机关、宝箱、路线、取景、图录和绘制预算。地图或机位变更后，`--catalogue` 会从实机数据重建 `rooms.js`。

[取景脚本](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/capture.mjs)使用 Playwright 和本机 Chromium，可分别通过 `PLAYWRIGHT_MODULE` 和 `CHROMIUM` 指定路径。基线取自本地 Git 的 `2c20a80`，请求由本地 `dist` 文件响应。以下命令相互独立。

| 命令 | 用途 |
|---|---|
| `node design/12-skybridge/capture.mjs restore` | 加载旧档并遍历新旧落点 |
| `node design/12-skybridge/capture.mjs bench` | 复测横竖屏改造前后耗时 |
| `node design/12-skybridge/capture.mjs all` | 重拍并覆盖 110 室的实机证据。末尾可追加房号限定范围 |

全库测试中，`npm test` 在 `check-castle.mjs:358` 的凯旋大道战斗得到 `lose`，预期为 `win`。`npm run combos` 在 `check-combos.mjs:820` 的 `lotus switch route` 断言停止。两项均在未经改动的 `2c20a80` 副本上同样复现。大道断言之前已跑过各区行走、七闸 128 种组合、守卫减员、休息及读档检查。

为继续验证被大道断言挡住的检查点和战役，在临时副本导出 `check-castle.mjs` 原有的 `checkpoint` 和 `campaign`，沿用 `check-rpg.mjs` 的 `newRun`。两项均通过，覆盖 13 区、201 场战斗、127 种敌人、9 名领主、9 项试炼及各区存档重载。最大存档按原测试估算为 4,235,514 字节。战役函数和游戏战斗规则未改动。

---

## 早期单区预览记录

以下保留精修前的独立预览和旧截图。1,244 处阻挡、当时的接入状态与性能数据均属历史记录。

### 走查范围

使用单区预览的第 6 张内部地图，参观编号 12。实际加载 Sculta 模型、Three.js、角色、材质、场景碰撞和大道地标。实测使用隔离 Chromium 和 SwiftShader，入口为本机 8512 端口的 `?map=12`。未在实体手机上测帧率。

| 层 | 实机记录 | 校对内容 |
|---|---|---|
| 65F 桥腹 | [风箱](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/15.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w15.jpg) · [树洞](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/56.jpg) · [越冬棚](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w57.jpg) | 移开遮挡叶轮的视线，确认风机轴心附近留有通道 |
| 70F 东桥 | [时计塔西门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w1.jpg) · [归雁廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w0.jpg) · [风铎花架](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/48.jpg) · [露水池](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w49.jpg) | 调整远处楼板、墙面与承重拱的绘制距离，复查金线引导和花篮 |
| 70F 至 75F | [东缺口](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/9.jpg) · [上阶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/stairs.jpg) · [拖动转向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/turn.jpg) · [断拱踏台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w19.jpg) | 在桥面和梯段交点出发，抬头可看见再上一层的庭院 |
| 80F 桥心 | [月萼近景](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/22.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w22.jpg) · [从沉香阶看月萼](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/23.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w23.jpg) | 首轮站在垂轴下只看到底座。将出生点南移，抬高露珠，让金环从萼片之间露出来 |
| 85F 西翼 | [白藤钟楼](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/86.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w86.jpg) · [观城台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w34.jpg) | 南侧改成低槛，两个灯柱之间可见礼拜堂塔顶 |
| 90F 至 95F | [荆花王座](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/42.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w42.jpg) · [主塔东门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/29.jpg) · [摘星花园](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w107.jpg) | 从西桥上层回望东侧钟面，核对东西门朝向 |

### 步行与捷径

110 间、10,806 格、22 段楼梯。110 个斜坡格对应 3,080 级踏步。3,239 处平面格位叠层，最深七层。格心间最小垂直层距 15.68 米。平面平台从 65F 至 95F，相差 134.4 米。

逐房从房心遍历同房连接，修正 57 越冬棚原先需要出门绕到西翼的缺口。复验所有房间内部连通，七闸全关可达全部格，逐闸正穿均被拦下。每次只开一道，原先需绕行 236 至 790 米的门槛两侧变成一步直通。各栅上移超过 5.8 米并能复位。全开后带 1,244 处模型阻挡，以 1.2 米半径逐条实走 38,268 条有向连接。结果均通过。按房间对合并接触面，160 个门洞加 8 处开放分界。关闸时独立回路 52 个，全开后 59 个。

三条地标路线为 159、283、475 步。两端原门直接返回的最短路为 147 步，约 1,139 米。七闸缩短各支路折返，主桥直行最短步数保持不变。

### 浏览器与机关

- [全区图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/wmap.jpg)和局部图各自用浏览器 SVG 填充逐房核对。10,806 个格心均在对应房间，4,945 个外包矩形内的空格均在轮廓外。触屏点图进入参观，切换落点再退出，没有生成 v3 冒险档。
- 用浏览器触控事件推摇杆，测试脚本按 0.06 秒步长调用游戏移动函数。9 东缺口从 Y 309.12 上到 323.78 米，键盘退回 Y 309.12。向右下拖动，偏航从 0 变为 0.55 弧度，俯仰从 0.025 变为 −0.1345 弧度。截图按需推进渲染帧。
- [操作柄](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/lever.jpg) · [停风闸室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w5.jpg) · [关闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/closed.jpg) · [开闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/open.jpg)。单区参观通过预览接口切换设备状态，实测门扇、碰撞及 15 风箱的转动、停转、恢复。战斗数据指向 3 剪风前庭的普通战斗及设备 0。
- 本分支没有修改共享运行时。11 ↔ 12 ↔ 13 两端门已核对真实外墙格与法线。实际跨区、冒险交互、守卫减员、事件奖励、失败复位和读档依赖共享接入，未在单区参观中验证。未合并、未部署。

### 视线和性能

在格心上方 1.68 米对已实例化的几何体投射射线。首次交点取世界坐标，单位米。

| 机位 | 首个命中点 |
|---|---|
| [4 断弦桥 → 主塔红窗](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/4.jpg) | −471.20，744.00，−1,201.35 |
| [2 迎风列柱 → 时计塔西钟面](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/2.jpg) | 358.93，451.15，−979.21 |
| [34 白石观城台 → 礼拜堂灯楼](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/review/w34.jpg) | −8.50，200.11，−434.72 |

两处看塔机位均验证另一塔的地标在竖屏画面外。每间房按预设角度与四个正向测试，视角 48°。统计场景中开启的实例网格，含可见动态件，未计角色、反射的第二次绘制和后处理。

| 视口 | 视锥数 | 三角面峰值 | 批次峰值 |
|---|---:|---:|---:|
| 360 × 800 | 550 | 207,098 | 102 |
| 1280 × 760 | 550 | 368,569 | 103 |

本次检查使用项目根目录下的 `node design/12-skybridge/check.mjs --preview`，前提是已有共享预览工具生成的 `.qa/preview`。共享运行时合入后，检查脚本默认从 `dist` 的旅程读取区域 6。预览工具和临时测试站点不随本区提交。
