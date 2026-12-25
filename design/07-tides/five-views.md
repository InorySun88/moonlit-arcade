# 07 地下水脉 · 逐室五视图与实机验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[打开逐室图册](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) · [路线总图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/07-tides/routes.svg) · [高差剖面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/07-tides/structure.svg) · [验收脚本](check.mjs)

区域编号 07，对应游戏内部地图 5。B12、B18、B23、B26 和 B29 依次有 17、22、49、7 和 22 间。沿用原有房号、房界、标高、连接、事件和存档字段。图册按游戏房号 0–116 编排，可搜索房名或器物，按楼层、路线或功能筛选。俯视图的标记来自实机地图，点击相邻房间可沿门位往返。左右方向键切换房间，放大后切换视图。

## 建议核对的空间

| 房间 | 画面和操作 |
|---|---|
| [0 逆潮闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) · [60 锈闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) · [1 轮下守闸队](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) | 入口能正望水轮，图架和阀组让出中道。锈闸的刹钳停轮断水，守闸战从两人减为一人。 |
| [7 配重武库](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) | 双砣悬在卷轴下，秤徽两侧有灯。房心的青羽护符与普通宝箱可依次领取。西北另有印着靴和双刃的两格，分别对应朱雀羽靴和潮汐。 |
| [14 鲸口沉滩](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) · [109 鲸骨暗河](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) · [16 鲸尾涌泉](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) | 沿河能从下颌、肋弓、椎节和接环一路看到尾鳍。骨架下的导灯给中道留出净空。 |
| [55 秘仪 · 遗忘](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) · [82 溢流渠](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) | 从高渠俯看贯通两层的井口，再从下层看五股水幕。水下石环和上方栏杆贴着通路布置。 |
| [73 搁浅货栈](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) · [91 鳞甲藏兵室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) | 货栈有吊秤、吊钩和封蜡货单。藏兵室的舞裙、花簇、裙褶、鳞甲和叉架有正侧面体积，开箱可得到蔷薇舞裙。 |
| [52 沉钟湖](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html) · [四场挑战竖屏对照](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/views/trials.webp) | 四束链条将王座悬在通道上方。海龙姬移到冠纹前，角色从房心进入时能看到领主和王座。秘仪对手与右侧挑战提示错开。 |

## 设计与场景

- 每间一张独立的 ImageGen 设计稿，包含俯视及北、东、南、西立面。原图以 `0.webp` 至 `116.webp` 保存。画稿中的格线、开口、文字和比例可能有偏差，施工采用游戏格网和实际门位。敞厅、明渠和高差处保留原来的开口。
- [陈设表](../../dist/tides-displays.js)以房心为原点，每单位 3.8 米，向东、向北为正。首件为本室主陈设，后面各件另定位置和朝向。117 间的主陈设、物件排列、四向组合和地面走线各不相同。
- [三维器物](../../dist/tides-workshops.js)共 189 类，放置 1,460 组，每室 7 至 20 组。柜架、服饰、卷盘、仪器和船具由实体几何构成。按实际包围盒建立旋转碰撞体，连同角色半径计算，离格心行走线的最小余量为 1.23 米。
- [立面](../../dist/tides-elevations.js)覆盖 428 个有实墙的房间朝向，共 1,171 处壁间陈设。其余 40 个朝向为连厅或开口。沿格边铺设 485 段水槽、119 段轨道、105 段毯面、117 段木板和 56 段冰面。跨槽处保留可通行的桥面。
- [本区装配](../../dist/tides.js)处理柱网、穹顶、灯具、楼梯、闸门、溢流井和旧位置恢复。原有战斗、宝箱、机关状态机与跨区规则沿用共享实现。设计和验收图片只在本目录，游戏包不加载这些图片。

## 实机图的读法

使用本地 `dist`、Chromium、WebGL 2 和 ANGLE Metal。横屏 1080 × 648，竖屏 390 × 844。竖屏是桌面浏览器视窗。冒险验收用独立测试存档，未使用玩家存档。

| 文件 | 数量 | 拍摄条件 |
|---|---:|---|
| [逐室实机整图示例](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/views/91.webp) | 117 × 8 | 第一行左起为本次入室、改造前，右侧竖屏跨两行。第二行左侧是北、东，末行是南、西、俯视。 |
| [通行图示例](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/views/route-0.webp) | 81 | 19 段楼梯各拍上下两端及中段，7 处闸门各拍关闭、扳杆和开启，另拍 3 处外区门槛。 |
| [冒险模式示例](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/views/play-5.webp) | 54 | 从各室的独立测试档进入游戏，逐室检查后选取宝箱、机关、跨区、领主和读档画面。沉钟湖的遮挡图是本轮修正前的复现场景。 |
| [挑战竖屏图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/views/trials.webp) | 4 | 从左到右为沉钟湖、封印、镜影、遗忘。隐藏试炼的测试档预置所需遗物和前置进度。 |

图册中的入室对比采用参观模式，保留角色和游戏界面。改造前使用基线 `6270c50` 的场景与本次入室朝向。碰撞可能让跟随镜头自动缩短。四向机位设在房心附近，眼高 3.51 米，视场角 64°，按碰撞最多后退 3.12 米。俯视采用正交投影，在墙内切顶并放宽远处构件的距离剔除。四向和俯视仅在拍摄时隐藏角色与操作界面。

图册共收录 1,075 个实机画面。逐张解码并对照源截图，确认各格顺序、裁切和尺寸，无重复画面。横屏按比例缩至 760 × 456，竖屏保留原尺寸。每张实机图均从游戏画面采集，图册中的门位、房界、机关和宝箱标记可关闭。

## 路线、交互和存档

从项目根目录执行 `node design/07-tides/check.mjs`。脚本读取正式地图和 Three.js 几何，不需要预览服务器。它会核对每室陈设、图册房界与相邻房号、楼梯两端、门禁、跨区指向、图像格式、尺寸及重复文件。

| 检查项 | 范围与结果 |
|---|---|
| 叠层与连通 | 9,778 格，198 对相邻房间，510 个通路端点，2,858 处叠层坐标，最多三层。七闸全关时从 0 房仍可到达全部格心。 |
| 路线 | 正面、西潜、东登分别走 99、181、175 条格边，均在最后一段抵达 52 房，最短回程 81 条格边。 |
| 通行 | 七闸全开后实走 34,642 条有向连接，每条分 86 次位移，终点误差小于 4 厘米。另沿左右各偏 1.2 米检查端点、四分点和中点。 |
| 楼梯和旧档 | 19 段共 2,604 级，核验 186 处楼梯边缘旧落点。对 1,460 处陈设逐一模拟落点冲突，均能恢复至本层原格的空位。另以真实存档重现 3 房火盆内的旧落点。 |
| 机关和战斗 | 7 闸逐一检查关闭、升程、复位与存档。逐一核对巡逻房号，每个巡逻点各测 32 个时刻。实机核对 1 房制动前后守军人数和 52–55 房挑战入口。 |
| 宝箱 | 16 间房有 18 个触发格、19 次领取。每格从 16 个朝向检查可放置宝箱的空间。核对装备名、领取状态，并读档确认不会重复发放。 |
| 外区 | 0 房接[北窖 15](../03-scarlet-cellar/specs.md#初访与闸门)。须已泄压、踏入大道并打开内城大门，才可在北窖一侧提闸。50 房与时计塔下层、51 房与王族墓穴双向往返。三处均在实机按键通行并检查返回房号。 |
| 视线 | 86 和 98 房的眼高射线分别命中时计塔钟面和主塔红窗。82 房上层俯拍能看到 55 房的落水区域。 |

### 遭遇规则兼容性

实机截图和下列全城回归基于 `6270c50`，当时有 29 个固定巡逻点。与 `ea8e7b6` 主分支预合并后，普通战斗由步行距离触发，固定巡逻点为 14 个。验收脚本分别核对两版房号，并在步行遇敌版检查 2 房传送时无战斗、累计步行后触发随机战斗。

### 全城回归

- `npm test` 通过。城内共 2,043 间、111,676 格。战斗、动作、216 个技能、存档、跨区和场景预算均通过。巡逻测试使用占位材质，未提供面部和耳部贴图，`dist/face.js` 因此输出两条警告。浏览器验收未发现对应资源请求失败。
- `npm run castle` 通过。使用同一份新档走完 13 区、455 场战斗，每区结束后重新载入存档并核对访问记录和事件。地下水脉从累计第 213 场到第 258 场，共 46 场。最大存档 4,918,320 字节，低于项目的 5 MiB 限额。

## 性能

专项检查在每间房对入室方向和四个正向各取一帧，两个宽高比共 1,170 个视锥。下表统计可见实例网格的峰值，三角面和批次分别取最大值。预算为 450,000 面、200 批。角色、反射重绘、阴影与后处理未计入此项。

| 视窗 | 基线三角面 | 本次三角面 | 基线批次 | 本次批次 |
|---|---:|---:|---:|---:|
| 360 × 800 | 171,200 | 199,868 | 76 | 115 |
| 1280 × 760 | 211,897 | 279,634 | 76 | 126 |

帧间隔另在 Apple M4 Pro 实测，使用 Chromium 的 `--use-angle=metal --enable-gpu`。在 0、8、14、36、52、82、91、109 房，每次入室后预热 24 帧，再记录 96 个 `requestAnimationFrame` 间隔。每档 768 个样本，合计 3,072 个。

| 浏览器视窗 | 版本 | 中位数 | 第 95 百分位 | 超过 34 毫秒 |
|---|---|---:|---:|---:|
| 1080 × 648 | 6270c50 | 16.7 ms | 16.8 ms | 0 |
| 1080 × 648 | 本次 | 16.7 ms | 16.8 ms | 0 |
| 390 × 844 | 6270c50 | 16.7 ms | 16.7 ms | 0 |
| 390 × 844 | 本次 | 16.7 ms | 16.7 ms | 0 |

帧间隔反映热机后的稳定画面，未覆盖首次加载、切区耗时或实体手机的 GPU 性能。
