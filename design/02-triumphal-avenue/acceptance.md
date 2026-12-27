# 02　凯旋大道 · 实机验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[逐室实景](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/index.html)　·　[主支线](README.md)　·　[门禁坐标和存档位](citadel.md)　·　[玩法规格](specs.md)　·　[三轮原始数据](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/02-triumphal-avenue/views/frames.jsonl)

2026-12-20，Apple M4 Pro，Chromium 151.0.7922.34，ANGLE Metal，Node 26.4.0。性能对照使用 `main` 的 `66a9291` 和本分支的 `1205914`。游戏与基线在分开的浏览器上下文中运行。桌面用本机 WebGL，竖屏用 Chromium 模拟触屏，未测实体手机。

## 两翼回程复测（双封印接入前）

[实走检查](../../check-castle.mjs)覆盖归旗门到幽骑凯旋庭中心。全关时走东院 25 格，经西营还甲门 27 格。单独开启任一门后为 21 格。两门全开时，52 北侧的三列仍全部阻挡。该轮旧首访沿东院到北扉为 50 格，不是现行新档首通距离。现行首通节点及验收见[双塔首访路线](chapter-two-progression.md)和[第二章门禁回归](../../check-chapter-two-route.mjs)。

## 初版实录（两翼调整前）

| 01 内城大门 | 02 幽骑凯旋庭 | 02 圣阶起点 |
|---|---|---|
| [![推开外墙大门](https://raw.githubusercontent.com/InorySun88/moonlit-arcade/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/doorway.jpg)](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/doorway.jpg) | [![接近女王](https://raw.githubusercontent.com/InorySun88/moonlit-arcade/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/north-visit-44.jpg)](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/north-visit-44.jpg) | [![北上圣阶](https://raw.githubusercontent.com/InorySun88/moonlit-arcade/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/north-visit-71.jpg)](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/north-visit-71.jpg) |

键盘实走用全卡档、种子 782347、合法的太刀起始牌组 14／3／3。在 01 的 56/5 摆好起点，按 E 开门、G 跨入，之后连续按键跑完全程。浏览器测试以 0.05 秒推进游戏帧，位置由游戏移动和碰撞决定。战斗按 A 启动自动出牌，回车跳过演出。

| 路线 | 实际经过和结果 |
|---|---|
| 正北 | 从 00 到 43，经过 24 间、42 格，水平投影 319.2 米，净升 31.36 米。00、34、58、70、67 先后祈祷。击败 52 的盾阵、44 的女王与 69 的守军。G 进入 04，再原门返回 43。全程未开侧闩。 |
| 西营下窖 | 56 → 04 → 14 → 54 → 10 → 11，抽还甲门回 34。经 32 下 200–203 至 205，胜两场。到 29 存档，查看 68 后经 206、207、208、209、210 回 70。 |
| 东院 | 56 → 17 → 51 → 49 → 21，胜一场，抽止乐门回 34，祈祷后再到 58。两次从新档分开跑，西线只亮位 1，东线只亮位 2。 |

实走发现，出货口转向 208 时，偏离中线约 0.71 米会蹭到扶手。扩大转身平台后，沿原跑法能连续上到中庭。再检查斜坡两侧的净空，移开钟锤室门前的吊杆和两处伸入地下通道的塔基。

## 祈祷、存读档与门禁

| 转向烛台 | 屈膝 | 合掌 | 起身 |
|---|---|---|---|
| [![靠近圣像](https://raw.githubusercontent.com/InorySun88/moonlit-arcade/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/turn.jpg)](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/turn.jpg) | [![单膝落地](https://raw.githubusercontent.com/InorySun88/moonlit-arcade/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/kneel.jpg)](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/kneel.jpg) | [![合掌低头](https://raw.githubusercontent.com/InorySun88/moonlit-arcade/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/pray.jpg)](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/pray.jpg) | [![月光收束](https://raw.githubusercontent.com/InorySun88/moonlit-arcade/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/light.jpg)](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/light.jpg) |

[地下圣像](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/underground.jpg)　·　[竖屏到达](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/mobile-arrival.jpg)　·　[竖屏祈祷](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/views/mobile-pray.jpg)　·　[归镜、南扉与悬梯实景](citadel.md#两条相互独立的后区回程)

两套独立交互复测分别使用 1080 × 640 键盘和 390 × 844 触控模拟。局部复测把角色放在待验操作点，再用游戏按钮操作，竖屏共 44 次点按。两套均无页面或控制台报错。合入主线指路优化后，在两座镜楼复测中英文镜门提示、出镜后的距离箭头、悬梯指示与到达隐藏。每个静止状态连续更新 100 次，指路按钮内容和样式未重复写入。

- **祈祷**　在 58 按下时记录 (0, 0, −98.8)，靠近烛台时 z 到 −100.25。演出结束和整页刷新重载都回到 −98.8。另验 67 与地下 29。两区合计 64 个圣像位置均检查了进出净空，另用同一套银绫骨骼检查膝部高度、双手间距与低头幅度。
以下「初访」「回程」记录的是双封印接入前的门闩实测；现行首访条件见[第二章门禁回归](../../check-chapter-two-route.mjs)。

- **初访**　86 和 87 各进一次镜，抵达 270 和 302。到各自的南扉检查，操作与过门均不能穿入后区。可从原镜返回。92 和 93 首次拾取梯脚宝箱，再操作仍不能从下放梯。
- **回程**　分别从上层放下双塔升降梯，经后区开南扉，立即出门再回去。高处归镜抵达 336 和 337。沿 94、95 过一区 508、502，在两区各放两架梯，分别下行、上行、刷新再下行。此路线只开南扉与 02 悬梯，位值依次为 64、320、448、960。另验六闩与回程全开为 1023，战败回滚至上次祈祷状态。
- **迁移**　用主线 `accd4e4` 实际写出两个旧 v3 槽。闯关档在 01 的 18，持有 2 件物品。全卡档已拿 63 的残垣星图，在 02 的 34，持有 4 件。两档首次开始均将位置与检查点送回沉钟葬堂 (0, 0, −220.4)。逐项对照生命、等级、经验、金币、装备、物品、材料、灵魂、卡组、遗物、首领、试炼和一区开关。备份与旧串相同。旧弓无法重复领取，重新在 18 祈祷后重读仍在 18。
- **地图**　桌面 1280 × 760 和触屏 390 × 844 从总图选第三杯，均落在 46。14 张分图恰好覆盖 338 间。浏览器逐房调用游戏参观入口，核对落点房号、脚下碰撞、参观模式和原档所在区，338 间通过。[实景索引](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/02-triumphal-avenue/index.html)另测 1160 和 390 宽的筛选、相邻门、重置与房间链接。

## 同路线帧耗时

两版同为 1080 × 640、DPR 1、均衡画质，保留银绫、阴影和水面反射。用[测试程序](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/bench-avenue.mjs)在参观模式下先预热 36 帧，复位后取 240 帧。各跑三轮，第二轮对调先后次序。每种路线两版、两种计时和三轮的终点一致。

| 路线 | 起点 → 终点，单位米 | 镜头 |
|---|---|---|
| 入口北行 | (0, 0, 7.6) → (0, 0, −41.9734) | 朝北，俯仰 0.08 弧度，按住 W 跑 |
| 墙顶横移 | (−30.4, 17.92, −152) → (19.0963, 17.92, −152) | 朝北，俯仰 0.31 弧度，按住 D 跑 |
| 墙顶转镜 | 固定在 (0, 17.92, −152) | 俯仰 0.31 弧度，整周每帧转 1.5° |

按列取三轮中位数，箭头从基线指向重做版。耗时单位均为毫秒。每轮用相邻帧开始时间计算 239 次帧间隔，提交耗时为 240 次 `draw` 的平均耗时。每帧绘制批次与三角面由 `renderer.info` 在整帧开始清零后统计，含所有绘制过程。

| 路线 | 平均帧间隔 | P95 帧间隔 | 提交耗时 | 绘制批次／帧 | 三角面／帧 |
|---|---:|---:|---:|---:|---:|
| 入口北行 | 8.33 → 8.37 | 8.50 → 8.80 | 2.08 → 1.66 | 575.00 → 366.74 | 2,877,888 → 2,027,998 |
| 墙顶横移 | 8.33 → 8.33 | 8.70 → 8.60 | 1.76 → 1.32 | 441.34 → 261.12 | 2,577,520 → 1,792,959 |
| 墙顶转镜 | 8.33 → 8.33 | 8.50 → 8.50 | 2.02 → 1.50 | 421.52 → 288.14 | 2,108,604 → 1,729,862 |

另跑每帧 `gl.readPixels` 读回一个像素的测试。关闭帧调度等待，测量 240 次从开始绘制到同步返回的墙钟时间。其中包含 JS、图形驱动、GPU 完成等待和读回开销，不能当作纯 GPU 时间。

| 路线 | 同步平均耗时 | 同步 P95 | 批次降幅 | 三角面降幅 |
|---|---:|---:|---:|---:|
| 入口北行 | 6.48 → 5.20 | 8.5 → 7.4 | 36.2% | 29.5% |
| 墙顶横移 | 5.35 → 3.90 | 7.1 → 4.7 | 40.8% | 30.4% |
| 墙顶转镜 | 5.27 → 4.03 | 7.1 → 4.7 | 31.6% | 18.0% |

正常帧间隔贴近 120 Hz 的刷新周期。入口平均多 0.04 毫秒，P95 多 0.3 毫秒。墙顶横移 P95 少 0.1 毫秒，转镜持平。三条路线的绘制量和同步读回总耗时均下降，不能据此推算其他设备的帧率。移动和登墙时，主塔红窗、时计塔钟盘与礼拜堂花窗仍有各自的视差、遮挡与倒影。

复测使用 `node bench-avenue.mjs .qa/main/dist dist`，其中 `.qa/main/dist` 为单独导出的基线目录。加 `GPU_SYNC=1` 测同步读回。浏览器依赖由本机 `playwright-core` 和 Chromium 提供，也可用 `PLAYWRIGHT_CORE` 指向其入口文件。测试只在浏览器内存副本接管帧循环。

## 可重复的回归

| 检查 | 覆盖 |
|---|---|
| [逐格与实景净空](rooms/check.mjs) | 338 间、1,483 格、388 处门洞、72 处坡段。4,892 次正反行走、1,988 对可走相邻格、776 次偏心过门和 292 次偏心转弯。11,002 次对实际建筑网格的射线检测包含离地 0.61、1.61、2.08 米的坡段及两侧。仅悬杯井旁九间观井廊向上开敞。 |
| [大道全程](../../check-wall.mjs) | 从出生点走西营、马场、两镜楼、献酒渠、剧场和北门，无地图跳转。842 步，14 场固定战和 25 场随机战均以完整血量敌人开场并取胜。开六闩，进三处秘仪，核对四把稀有弓，最后进入礼拜堂。秘仪挑战顺序在全城巡游另验。 |
| [后区回程](../../check-wall.mjs) | 穿过王冠、两塔升降梯、两处高位归镜、墓穴与水脉。2,004 步，11 场固定战正常结算。此长路线把路上随机敌人设为最后一击，专测路程和门禁。 |
| [机关与状态](../../check-castle.mjs) | 同一盾阵从三列进入共用结算，11 处铭文各发一次奖励。检查后区反向开闩、非目标格拒绝越区、回档、战败复位及迁移。 |
| `npm run castle` | 13 区共 2,072 间、107,685 格、2,828 处区内门洞、19 对常规跨区门。225 战，每区末尾读回，最大存档 4,931,710 字节。 |
| `npm run chapter:checks` | 一区归档路线的普通通关记录 71／96，完整探索 24／24。另验双模式、战利品、白翼圣像及外墙布局。 |
| `npm test` | 野外遇敌、场景、RPG 和[连招检查](../../check-combos.mjs)通过。红莲流三个回合均为 6/6，覆盖 18 条路线。 |
