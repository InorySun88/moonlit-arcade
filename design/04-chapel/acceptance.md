# 04 礼拜堂 · 实走与渲染验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

开工时 main 为 [e8a0f98](https://github.com/InorySun88/moonlit-arcade/commit/e8a0f98a4cdae480c7d73e28bfc3d9bd3396b5e1)。复审从 #70 的 [7d2188b](https://github.com/InorySun88/moonlit-arcade/commit/7d2188bec3606543690f79aba0a6f827060f4621) 开始。下表以合入 #79 按需加载和 #80 锻造优化后的 [ba3075e](https://github.com/InorySun88/moonlit-arcade/commit/ba3075ecb017d0b4f02fa9d82123ed92fa468ca4) 为 main，对照工作树无本地修改。各基线房数一致。

[逐室图册](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/index.html)　·　[浏览器截屏](https://github.com/InorySun88/moonlit-arcade/tree/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/walk)　·　[步行与续玩原始记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/walk.ndjson)　·　[六轮渲染原始记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/webgl.ndjson)　·　[接口表](construction.md)

## 从出生点出发

[实走脚本](../../check-chapel-walk.mjs)使用两种模式的新档，同一模式分别先打守军和先断索。main 与本版各跑四趟。逐步调用游戏的行走碰撞、野外角色阻挡、遇敌风险与进房逻辑。场景构件参与碰撞。脚本自动出牌，装备和牌组取自途中所得。只有到达实体通行点并确认目的地后才调用换区。全程不用点图传送。全卡种子 782347，闯关 1923654。先断索时，两版均在西翼回到中殿后去告解门廊休息，再回中殿。往返 91.2 米单列为 `rest`。

| 记录区段 | 必经房号 | main 水平距离 | 当前水平距离 | 缩短 |
| --- | --- | ---: | ---: | ---: |
| 正路 | 1 → 0 → 2 → 50 → 7 → 98 → 20 | 509.2 m | 433.2 m | 14.9% |
| 从书库门折返铜门 | 20 → 1 | 509.2 m | 433.2 m | 14.9% |
| 西翼，含察看门背后再去断索 | 2 → 5 → 83 → 71 → 82 → 83 → 5 → 2 | 1,398.4 m | 699.2 m | 50.0% |
| 东翼，经井底上高席 | 2 → 51 → 87 → 97 → 7 → 2 | 866.4 m | 760.0 m | 12.3% |

正路统计南北门落脚格之间的移动，回程反向计。两翼从同一中殿格出发再回同格。只计行走的水平位移，排除战斗、镜门、过区与乘梯。正路从 67 步减到 57 步，按斜坡长度为 522.71 → 446.71 m。取完对比分段才跑后区与补齐全室，原始记录中每趟 `metres` 包含这些额外路段。

| 检查 | 结果 |
| --- | --- |
| 入城与首领 | 全卡绕过绯月。闯关先验证锁门，首胜后出城。主教存活时正面受阻，走桥不误触。全卡在缺月影钥匙或深渊刻印时三处秘仪仍锁住。闯关实胜 44、45、46、47。 |
| 守军与门 | 每种模式均验证先战遇两人、先断索遇一人。三道门 8 种开闭组合双向检查，未开时受阻，开后立即过门。 |
| 双塔 | 初访分别进出两座镜楼，验证从楼内开南扉和从梯脚放梯均失败。经藏书库、舞踏馆、两塔上层与升降梯抵达后区，从塔内开闩、高处回镜放梯、上下往返。再从两座楼穿回腹地，最后经大道铜门回到 02。 |
| 探索与存档 | 本版四趟各到访 137 间，18 个奖励格共 21 次领取，含 14 座宝箱台。每趟记录 39 次门、镜与跨区交接。祈祷、重载、门闩与梯子状态通过。 |
| 外墙和大道 | #68 的 0/56 内城门通 1/0，1/43 北扉通 2/1。新版实走前两区与基线同距。全卡外墙 906.37 m，闯关 1,191.23 m，大道均为 381.17 m。原有 842 步大道回路、外墙落差和捷径另由全图检查覆盖。 |

## v4 实档回读

> 以下为当时 v4 的历史验收。军营改造后仅支持 [v5 新档](../01-outer-wall/acceptance.md#双模式存档与战败回档)。

按当时的北窖规则，用 `f258b28` 实走生成全卡、闯关各 8 份早期 v4。每种模式 **5 份原地继续、3 份拒绝**。两份状态各自核对坐标、朝向、角色属性、装备、领取记录、门闩和事件回执。完整记录见[北窖验收](../03-scarlet-cellar/acceptance.md#首次读档与恢复)。

| 旧档样本 | 现版结果 |
| --- | --- |
| 大道 43、[悬钟内室 50 的战斗](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/v4-battle.jpg)、藏书库 10、告解门廊 0、领完圣器库奖励回大道 | 均在原位续玩，二次读档位置一致。保留战斗和已领的圣器库奖励 |
| 雨水回院 71 | 原处已属 72，拒绝续玩 |
| 钟索房 82 | 原处悬空，拒绝续玩 |
| 手语教室 52 与归返点 54 | 原归返点已属 97，拒绝整份存档，人物和检查点都不改写 |

[回读脚本](../../check-chapel-walk.mjs)另测未知房号、未来版本、另一页抢先存档、已有备份、备份及主档写入失败。拒绝时不写任何槽，手动开新游戏到接刀或跳过开场才写入。需要换格且此前没有备份时，先写备份，再写主档。

[原始记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/walk.ndjson)和[旧提示截图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/v4-notice-phone.jpg)保留礼拜堂单独改建时的测量。该版本曾为失效坐标另找安全格，这条路径已移除。

## 浏览器画面和操作

[Chromium 操作检查](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/browser.mjs)从实走途中写出的存档恢复，固定游戏帧步长，使用键盘、鼠标和模拟触控。共 36 个用例，含 7 个 v4 续玩与保护用例。桌面 1280 × 800，模拟 iPhone 横屏 844 × 390，转到 390 × 844 时遮罩阻断输入。未测实体手机的功耗或帧率。

| 场景 | 截屏与结果 |
| --- | --- |
| 导向 | [桌面入口](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/walk/entry.jpg) · [横屏入口](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/entry-phone.jpg) · [手机总图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/overview-phone.jpg) · [竖屏暂停](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/rotate-phone.jpg) · [步行到像前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/arrival.jpg)。总图加 10 个楼层，137 个房间按钮，两种宽度无重叠。568 × 320、736 × 414、844 × 390 可在一屏查看总图，点溢水井定位到 87，最近圣像指引不移动角色。 |
| 白翼像 | [桌面屈膝](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/kneel.jpg) · [触控屈膝](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/kneel-phone.jpg) · [重新载入](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/reloaded-phone.jpg)。面向雕像，起身后刷新仍在像前。 |
| 高差和碰撞 | [唱诗席](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/room-7.jpg) · [从殿底抬头](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/walk/bridge-from-below.jpg) · [活首领阻挡](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/contact.jpg) · [桥上回望](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/walk/room-98.jpg)。 |
| 室外与地下 | [雨池](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/walk/room-71.jpg) · [井底](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/walk/room-87.jpg)。浏览器检查两处 Web Audio 水声增益均生效，关闭音效后目标值归零。进程静音，未做主观听感评分。 |
| 操作即过门 | [断索前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/gate-82.jpg) · [操作后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/open-82.jpg) · [门后圣像](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/past-82.jpg) · [东耳堂](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/past-94.jpg) · [书门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/past-99.jpg)。以交互键及方向键穿门，核对落点。 |
| 切区和远眺 | [大道到铜门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/through-avenue.jpg) · [书桥到藏书库](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/through-room-20.jpg) · [主塔](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/walk/vista-24.jpg) · [时计塔](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/walk/vista-66.jpg) · [大道](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/walk/vista-104.jpg)。 |
| 斜钟楼 | [锁门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/locked-117.jpg) · [开闩](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/open-bolt-117.jpg) · [归镜](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/return-high-117.jpg) · [乘梯](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/ride-ladder-117.jpg) · [梯脚](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/down-ladder-117.jpg) · [触控上梯](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/up-ladder-117-phone.jpg)。 |
| 汐刻楼 | [锁门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/locked-127.jpg) · [开闩](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/open-bolt-127.jpg) · [归镜](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/return-high-127.jpg) · [梯脚](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/04-chapel/review/walk/down-ladder-127.jpg)。 |

## 场景首次加载

比较同一版礼拜堂接入 #79 前的 [79cf922](https://github.com/InorySun88/moonlit-arcade/commit/79cf922e7b2793a69664bf1d81e7de559ff0d536) 和接入后的 [7408211](https://github.com/InorySun88/moonlit-arcade/commit/7408211b8b27b3c2d796511f0b0f37662a727d1f)。冷启动脚本请求 191 → 127 次，脚本按 gzip 计从 1,839,039 降至 1,117,973 字节。只统计模块加载，不含图片与渲染时间。

- 从外墙到大道、礼拜堂 24 再回外墙，七次取景的像素摘要、角色与相机位置、可见实例、碰撞和门数逐项一致。标题参观未写入旅程档。
- 在大道北扉实际按过门键。模拟礼拜堂模块加载失败，原场景和存档不动。重新加载后尝试过门，按 Esc 取消，延迟到达的模块不会把角色送走。再次按键可进出铜门。
- 另测读档进入四区、打开地图后取消、加载中途转竖屏、断网重试、胜利留在四区与战败回藏书库。测试档独立于个人浏览器。

## 同机同路线 WebGL

Apple M4 Pro，Chromium 153.0.8010.12，ANGLE Metal，1080 × 640，像素比 1，画质 1，镜头 48，跟随 5.4 m，俯仰 0.08，反射开启。每条路线先预热一遍。直行从 `(0,31.36,−319.2)` 持续按 W 到 `(0,31.36,−349.6)`，361 帧。四处转镜都在相同房号的中心原地转一周，模拟 4 秒、144 帧。重做后的房心随建筑移动。

[测量脚本](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/bench-chapel.mjs)在 draw 后同步读回一个像素，覆盖整帧提交和 GPU 等待，含反射等全部渲染通道。配对测量六轮，奇数轮先跑 main，偶数轮先跑本版。切区所需的礼拜堂和书库模块在计时前载入，待四张专用贴图就绪再测。表内为各轮统计量的中位数，左侧 main，右侧本版。批次和三角面按每帧均值计。耗时单位 ms，未包括浏览器等待下一次刷新。

| 路线 | 中位帧耗时 | P95 | 平均提交耗时 | 绘制批次 | 三角面 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 铜门向北 30.4 m | 11.10 → 10.70 | 16.00 → 15.80 | 1.53 → 1.60 | 343.43 → 309.78 | 1,890,082 → 1,759,464 |
| 1 铜门 | 11.45 → 11.20 | 16.70 → 15.80 | 2.23 → 2.45 | 310.95 → 291.92 | 1,730,336 → 1,636,156 |
| 2 中殿 | 11.28 → 11.50 | 15.50 → 15.75 | 2.37 → 2.46 | 301.25 → 273.78 | 1,697,448 → 1,601,822 |
| 87 溢水井 | 11.00 → 10.93 | 15.15 → 15.15 | 2.54 → 2.28 | 292.39 → 255.72 | 1,691,805 → 1,582,847 |
| 98 书桥 | 11.43 → 10.75 | 14.95 → 14.95 | 2.66 → 2.33 | 280.24 → 275.83 | 1,732,830 → 1,578,744 |

五条路线的绘制批次和面数均下降。铜门直行和转镜、溢水井、书桥的中位帧耗时下降，中殿转镜从 11.28 升到 11.50 ms。

每次测试从 04 回到 02，再做两轮 02 → 04 → 09 → 04 → 02 挂载切换。六轮合计离开新版礼拜堂 30 次，每次都有 536 件本区资源收到释放事件，含 4 张局部贴图。未误释放共享资源，强制回收后被跟踪的旧对象无残留。回到同区的场景子节点、几何与纹理计数相同。此项隔离测资源，跨区游戏进度另由实走及浏览器过门检验。

在 #79 接入前还保留了[六轮配对原始记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/04-chapel/review/webgl-before-lazy.ndjson)，基线 [e40d317](https://github.com/InorySun88/moonlit-arcade/commit/e40d3171e8c6f83d6deaaee287933bae687bea20)。当时五条路线的绘制批次与面数均下降，帧耗时中位数增加 0.10 至 0.58 ms。书桥 8.08 → 8.43 ms。两组分别统计，避免用不同的运行时混算。

## 结构和回归

| 核对范围 | 结果 |
| --- | --- |
| 房数与回路 | 04 从 109 增至 137 间。独立回路从 64 增至 103。每对相邻房只计一条边，计入本区镜门和已放下的梯子，排除跨区。全城 2,072 → 2,100 间，107,685 → 105,561 格，2,828 → 2,891 处门洞，常规跨区口仍为 19 对。 |
| 地形与图册 | 4,539 格，21 段阶，211 处门洞。15,212 个有向步行连接均可通行。137 房、1,647 个机位，154 张现版 WebP。另测 962 个单视角，峰值 283,651 三角面和 159 批次。旧版图独立保留。 |
| 相邻区与构件 | 主塔下层 39,072 条、时计塔下层 32,142 条、时计塔上层 38,098 条有向步行连接。时计塔上层另验 3 个区门、12 个巡逻点、4 个首领场和 7 个休息点。全城 3,541,827 次构件放置，包围盒与矩阵精度检查通过。两种首卫模型与 main 的顶点数据签名一致。 |
| `npm run castle` | 接入 #79 后，13 区逐区存读通过。256 场战斗，最大存档 4,877,718 字节。 |
| `npm run chapter:checks` | 两版均通过。序章、宝箱隔门预显与遮挡、捡取与重载、分槽和基线快照均通过。第一章普通路线胜 71/96，全收集胜 24/24，与 main 相同。 |
| `npm test` | 两版均通过。包含野外遇敌、全图与 RPG、连段与换流。红莲 18 条线路通过，组合检查最低命中率 100%。 |
| 锻造与掉落 | 对照 #80 前的 `f258b28`，2,673 次装备生成、8 类 159 份配方和 240 个设计结果一致。两版各自的四趟实走及 v4 回读记录与接入 #80 前逐字节一致。 |
| 交互回归 | #67 楼梯上下行、转身和护栏构图通过，含 04/7。#70 接刀与跳过、六段教学和模式切换通过。#71 在标题、序章、探索和战斗中转竖屏时暂停，恢复横屏不重放旧手势。小地图在像素比 1 和 2 下恢复。中英双语三个窗口尺寸均能打开牌组和地图。原地转身、操作菜单不累计遇敌距离，移动后正常遇敌。 |

### #76 牌图复用补测

`bench-deck-art.py 7d2188b` 在本机的干净主线 `e40d317` 和同步 #76 的本分支均停在第 172 行。Chromium 153 对 `no-store` 预载图没有再发请求，脚本预期每张再请求一次。两版在普通缓存下均从 8 次、844,972 字节降至 4 次、422,486 字节，像素、文字与焦点一致。

保留上游脚本和断言。用临时记录器另查 `no-store` 和禁用缓存，两版的四张牌图均解码成功，牌组阶段均无二次请求。再给预载链接单独加查询参数以强制触发缺图，返回 404 时只请求一次原图，原图也返回 404 时停止重试。

## 复验入口

每行是一项独立核对。命令在仓库根目录运行。浏览器脚本使用可用的 Playwright 和 Chromium，也可用 `PLAYWRIGHT_CORE` 指定现成模块的入口文件。`../moonlit-chapel-main` 指向基线的独立工作树。

| 目的 | 命令 |
| --- | --- |
| 当前版四趟并输出浏览器读档 | `CHAPEL_PROOF=.qa/proof node check-chapel-walk.mjs --reverse --sweep` |
| main 四趟并验证续玩 | `CHAPEL_PROOF=.qa/oldproof node check-chapel-walk.mjs ../moonlit-chapel-main --reverse --sweep` |
| 从实走档操作浏览器 | `CHAPEL_V4_PROOF=.qa/oldproof node design/04-chapel/browser.mjs` |
| 一轮配对渲染 | `node bench-chapel.mjs ../moonlit-chapel-main/dist dist` |
| 放线与图册 | `node design/04-chapel/check.mjs` |
| 主塔衔接 | `node check-keep-galleries.mjs` |
| 时计塔衔接 | `node design/06-foundry/check.mjs` |
| 藏书库 | `node design/09-archive/check.mjs` |
| 时计塔上层 | `node design/11-clock/check.mjs` |
| 首次加载与取消 | `node bench-district-loading.mjs 79cf922` |
| 加载前后画面与读档 | [跨区浏览器检查](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/bench-district-routes.py)，基线参数 `79cf922`，需 Python 虚拟环境及 Playwright |
| 构件包围盒 | `node --expose-gc bench-placement-bounds.mjs` |
| 构件矩阵 | `node --expose-gc bench-castle-basis.mjs` |
| 守卫模型 | `node bench-field-guard-hair.mjs 7d2188b 3` |
| 装备生成与购买（先前锻造的历史结果见上表） | `node check-gear-draws.mjs f258b28` |
| 横屏暂停 | `node check-phone-rotation.mjs` |
| 序章与分槽 | `node check-campaign-modes.mjs --browser` |
| 楼梯镜头 | [楼梯复验脚本](../../check-stair-camera.py)，需 Python 虚拟环境及 Playwright |
