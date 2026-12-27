# 第一章实机与路线验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[路线总览](README.md)　·　[接线表](construction.md)　·　[闯关统计](../chapter-one-campaign.md)

## 首访与近道

[主线图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/main-road.svg)标出首次升闸、出营、折返破墙的 144 格。[全图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/routes.svg)由游戏中的 516 个房间轮廓生成，每个房号只出现一次，首趟涂亮 59 间。三区下行入口就在第 133 格的守关点旁。

| 验证项 | 结果 |
|---|---|
| [连续行走](../../check-castle.mjs) | 沿真实地格和碰撞走八种门、树状态。破墙后重走到王座最短 112 格，两扇西侧门已开时 110 格，外门与树桥都通后 40 格。 |
| [单行道和必经点](../../check-outer-details.mjs) | 491/9 只能跳到 495/1。移除 637/2 便无法抵达绞盘。破墙前移除 5/2 便无法抵达藤乃。破墙后移除任一工坊守关格，都无法从出生点到达绯月、砍树点或三区出口。 |
| [现场接敌](../../check-field-encounters.mjs) | 三个守关点在首战前阻止离开。战胜、退出、读档后，原地无模型、无自动接敌。回到标记格按 E 能再次挑战同一名首领。 |
| [领主复战](../../check-rpg.mjs) | 绯月首胜掉落和冷却不变。重生后走到标记格可以主动复战，旁边一格不会出现挑战按钮。 |
| [地图恢复](../../check-minimap-recovery.mjs) | Chromium 两种像素密度下，画布重建、跨楼层、开启通道和红冠转青冠通过。全区图显示 516 间，分层图随树桥更新。 |
| [楼梯镜头](../../check-stair-camera.py) | 9 项通过。王家工坊转角能下楼再回爬，酒窖左右两侧贴扶手的停步、转身、长下坡和构图通过。 |
| [双模式存档](../../check-campaign-modes.mjs) | 全卡和闯关只续玩各自的 v8 新档；识别到正式 v7 或两代工坊灰盒的旧主档、备份时，须明确确认清除后才能进入，不自动清除。当前进度和归返点分别检查版本、交接记录、地形、树桥、门闩和装备。 |

## 实景与门禁

本次军营改造在 Chromium 里分别用全卡和闯关档走到王家工坊。首访时[重藏在墙边自语](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/review/barracks-listen.jpg)，扳动[绞盘](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/review/barracks-winch.jpg)后可以从演武厅返回门房。闯关档在升闸后、外门对话中、[弩箭命中前](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/review/barracks-aim.jpg)和[破墙后](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/review/barracks-hit.jpg)各刷新一次。未说完的对话可重来，命中前墙仍封死，命中后可以直接过墙。与藤乃交谈结束后，沿主道西返的 12 格不增加遇敌进度。破墙后剪徽厅恢复正常遇敌。

## 双模式存档与战败回档

基线为主线 `a585c7b`，含 #124 首祷、#119 藤乃援战与 #125 狮誓。以下为桌面 Chromium 844 × 390 实测，标题页使用触屏模拟。各模式从新游戏出发，分别走首胜与战败路线。点击表中链接可查看原图。

| 模式 | 标题页 | 军营 | 首战战败，刷新后点「读取存档」 | 首胜后与藤乃对话，返回重藏 | 逐段状态 |
|---|---|---|---|---|---|
| 全卡 | [旧档提示](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/all-cards-old.jpg) · [新档继续](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/all-cards-continue.jpg) | [升闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/all-cards-lift.jpg) · [守卫战](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/all-cards-guard.jpg) | [第 8 回合](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/all-cards-receipt.jpg) → [门房 18/1](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/all-cards-after.jpg) | [弩箭破墙](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/all-cards-hit.jpg) → 工坊 754/1 | [记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/review/barracks-v5/all-cards.ndjson) |
| 闯关 | [旧档提示](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/challenge-old.jpg) · [新档继续](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/challenge-continue.jpg) | [升闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/challenge-lift.jpg) · [守卫战](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/challenge-guard.jpg) | [第 16 回合](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/challenge-receipt.jpg) → [门房 18/1](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/challenge-after.jpg) | [弩箭破墙](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/challenge-hit.jpg) → 工坊 754/1 | [记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/review/barracks-v5/challenge.ndjson) |

- v8 现行入口：正式 v7、工坊灰盒初版及第二版的两模式主档与备份须经明确确认后清除；取消不删除，错误不进入，v1–v6 正式档及备份、v8 档及备份与设置不受该操作影响。[退役旧档入口回归](../../check-retired-saves.mjs)。
- v6 历史验收：两种模式的[八份真实 v5 营区存档](../qa/campaign-v5-barracks.ndjson.gz)分别位于门房、封印内和绞盘前的传令桥/侧室。旧主档或备份仅触发不兼容提示，不迁移、不自动删除；接刀或跳过开场才写 v6。[存档入口回归](../../check-barracks-archives.mjs)。
- 以下为 v5 换代时的历史验证。[旧档样本](../qa/campaign-v4.ndjson.gz)来自 `290ff122`，含两种模式的破墙后存档与守卫战中存档。旧键、仅有备份、将旧内容放入新槽、仅替换归返点版本等情况均不能继续。标题、自由镜头、拒绝覆盖和模拟写入失败均保留原文。接刀或跳过开场才写 v5。确认删除只清当前模式的 v5 和对应备份。
- 走路测试使用固定种子 1400009、分帧移动与场景碰撞，在取证点渲染。首胜用自动战斗。战败分支在 18/1 祈祷后走到 5/2，用满热量结束回合让敌人行动，伤害和胜负由战斗规则结算。回档后再刷新，均为 220/220，三栅已升，守卫未败，外门对话未完成，裂墙仍封闭。
- [守卫复战](../../check-campaign-modes.mjs)另从破墙后 637 号房的祈祷点存档。复战战败读回 637，保留开闸、首胜、外门对话和通路。[首祷](../../check-statue-prayer.mjs)为两种模式各加 2 魂晶。重复祈祷、战败读档、刚开新周目就刷新和再次读取归返点均不重发。

### 重藏加载和破墙时序

两种模式各跑下列三次。逐段记录中的 `model` 表示模型已载入，`solid` 表示重藏的站位有碰撞，`impact` 表示破墙记录已写入。

| 模型请求 | 开弩前与射击中 | 命中与结束 |
|---|---|---|
| 正常 `warm` | 重藏可见，播放拔弩和后坐动作 | 4.32 秒时墙体崩落，重藏改为空手 |
| 延迟 `cold` | 暂挂请求，约第 3 秒才放行。镜头对准[裂墙和瞄点](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/all-cards-aim.jpg)。模型中途到达，人物和碰撞等镜头结束才出现 | 第 4.18 秒仍封墙，4.84 秒已崩落 |
| 失败 `absent` | 拦截模型请求返回 HTTP 503，站位始终可走。字幕依次提示上弦、瞄准和[弩箭发射](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/barracks-v5/challenge-release.jpg) | 命中后才开墙，能穿过 637 ↔ 38 到工坊，无残留字幕或瞄点 |

### 此前的城墙验收

![军营地下的沉钟葬堂](https://raw.githubusercontent.com/InorySun88/moonlit-arcade/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/01-outer-wall/review/ward-birth.jpg)

在 Chromium 横屏实景里，从[外城门](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/review/ward-outer-gate.jpg)回到[军营北墙](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/review/ward-west-turn.jpg)，操作王家工坊正门和外城门横闩。[门楼东端](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/review/ward-battlements.jpg)跳落后到达 495，沿占星工坊楼梯到[窖口](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/review/ward-star-cellar.jpg)。从里侧开 92 正门，在 26/4 砍树后能走到[裂谷中间](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/01-outer-wall/review/ward-court-east.jpg)。

两种模式都从军营地下穿过三处守关点，保留场景陈设和人物碰撞。绯月仍挡住王座中线。全卡档可沿边过去。此处为 #68 历史验收：当时闯关首胜前不通 56 或 534，允许提前打开 527。现行闯关可经 534 入大道并从内侧开正门；从外墙首次推 56 和经 527 进北窖仍须首胜。[北窖改造后](../03-scarlet-cellar/acceptance.md)，闯关档在 527 也须先有绯月首胜。种子 1005012 的完整收集档在首胜后通过了 56 和 534 两处入口。

## 可重复的检查

| 检查 | 观察 |
|---|---|
| `npm run wall:checks` | 516 间、1,716 格、623 处普通门洞、43 段楼梯。核对 67 个箱格逐一发奖和防重复领取。[宝箱视线](../../check-outer-chest-sight.mjs)检查军营地下看不到上方天台的宝箱，泄雨闸开启后原地能看到箱子，侧移到墙后则看不到。普通门、倒树与支路开通后，关梯时只有 508、502 不可步行到达。 |
| `npm run chapter:checks` | 全卡基线、物品和牌库、双档及 120 份自动战斗收据通过。普通路线 75/96，完整收集 24/24。 |
| [全城巡游](../../check-castle.mjs) | 13 区共 2,142 间、105,835 格、2,936 处门洞、19 对常规入口。自动战斗 208 场，逐区存读档。最大写入 4,577,956 字节。 |
| `node check-campaign-modes.mjs --browser` | 使用 Playwright 和 Chromium 复测双模式标题、开场交接、继续、取消覆盖、空间不足、自由镜头和删档隔离。设置 `BARRACKS_CAPTURES` 可保存标题截图。 |
| `node check-outer-details.mjs` | 整段保持模型请求未完成，核对无隐形碰撞、瞄点、飞行弩箭、命中前封墙和单次开墙。 |
| `node check-chapel-walk.mjs --reverse` | 当时与旧版 `check-cellar-journey.mjs` 配合，闯关档从外墙五处宝箱取得徽片，击败绯月后向藤乃交到好感 5 级，再检查后区大剑宝箱。后者是 [#87 历史验收](../03-scarlet-cellar/acceptance.md#回归记录)，不作为现行门禁测试。 |
| [跨区与机关](../../check-wall.mjs) | 21 道机关状态可读回，两座悬梯需从上方放下。地下道经北窖到逆潮闸，回程可原路或升桥。 |
| `npm test` | 野外遇敌、场景、RPG 和[连招检查](../../check-combos.mjs)通过。红莲流三个回合均为 6/6，覆盖 18 条路线。 |

## 场景抽样

以下性能和转镜数据保留自分层重做前，不代表当前版本。

对 main `d004042` 和新区使用相同的 Three.js 场景、正式模型与全套外墙碰撞。相机位于 0 号房首格中心上方 1.37 米，面北，垂直视场 54°，宽高比 1.6。调用一次场景更新，统计可见的 `Castle masonry` 实例及其三角面，索引几何用索引数，其余用顶点数。范围只含建筑批次，不含人物、界面和后处理。

| 指标 | 原版 | 重做 |
|---|---:|---:|
| 房间 | 510 | 516 |
| 区内普通门洞 | 593 | 635 |
| 行走格 | 5,160 | 1,604 |
| 楼梯段 | 261 | 77 |
| 装配后碰撞体 | 15,316 | 5,264 |
| 出生点可见建筑实例 | 26,207 | 3,656 |
| 出生点可见建筑三角面 | 721,275 | 220,492 |

这些数值反映指定场景的几何负载。未进行真机帧率或长时间温升测试。上图均为游戏实景，验收用图片只存放在设计目录。

## 转镜和切区（历史记录）

Apple M4 Pro，Chromium 无头模式，ANGLE Metal，960 × 540，均衡画质，地面反射开启。在同编号房间首格附近以相同的移动量、转角和俯仰走一圈，预热 120 帧后记录 120 帧，独立跑两轮。计时覆盖游戏绘制和单像素读回同步。统计所有绘制通道，含人物、阴影、倒影和后处理。下表给出两轮的范围，两个版本的空间和遮挡不同。采样在 `ab4b029`，早于王座侧道修订和主线模型矩阵优化。

| 房间 | 原版 P50 / P95（毫秒） | 重做 P50 / P95（毫秒） | 绘制批次中位数 | 三角面中位数（万） |
|---|---|---|---|---|
| 0 出生点 | 7.9–8.0 / 8.7–8.8 | 4.6–4.7 / 5.3–5.5 | 571 → 390 | 281.0 → 189.2 |
| 26 中庭 | 7.7–8.0 / 8.7–8.9 | 4.5–4.6 / 5.2–5.4 | 492 → 397 | 268.3 → 188.7 |
| 43 王座 | 5.8–6.0 / 7.3–7.4 | 4.4–4.5 / 4.9–5.2 | 448 → 357 | 234.9 → 184.5 |

另以重做后、尚未加城墙远景的 `9394e37` 作对照。按同样方式沿城墙往返 14 米，水平转动约 ±38°。加上两塔、礼拜堂和桥并裁掉墙下深窖后，西墙 491 的批次中位数 232 → 252，三角面 157.8 万 → 159.4 万。东墙 494 的批次中位数 264 → 278，三角面 171.7 万 → 171.7 万（增加 407 面）。出生点和 B8 炉边的批次与三角面中位数不变。[回归检查](../../check-outer-details.mjs)穿过四个垛口投射视线，另检查密闭房间中远塔未提交。

在同一浏览器页执行两轮外墙 → 凯旋大道 → 猩红酒窖 → 外墙。逐次检查旧场景子对象已脱离，每轮切出时收到各区专用实例、几何体和材质的释放事件，合入北窖更新后依次为 1,212、701、2,587 个。两次回到外墙的相机位置相同，渲染器均报告 185 份几何体、29 张纹理。另一路在大道与酒窖之间加入礼拜堂，切出礼拜堂时有 587 个专用资源释放，两次返回外墙均为 188 份几何体、29 张纹理。不同路线会用到不同的共享资源。资源计数不等于显存字节数。以上数据只用于对比指定场景，未测手机真机、持续帧率和发热。
