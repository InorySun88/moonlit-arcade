# 11　时计塔上层集成验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[逐室图册](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/index.html) · [同机位前后对照](README.md) · [绘图依据](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/prompt.txt) · [格网和玩法检查](check.mjs) · [实机拍摄](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/capture.mjs)

## 九层，111 间

000 至 110 每室一张独立绘制的五视图，图册另收录 1,041 张游戏画面。可在本地直接打开图册，用房号、房名、层高或用途筛选。图册里的 1,152 张图片已逐一解码并核对尺寸，无重复文件。图册在 1440 像素与 360 像素宽度逐室核对过切换、邻室链接和 10,743 格地图。所有设定与验收图片都留在设计目录。

- 每室 9 张。原场景与精修后的全景使用[同一台相机](shots.json)，另有平面剖视、四个方向和保留原界面的横竖屏各一张。改造前的场景模块取自 `20a0cbb983c496d8db37960c6ee2a734ac3b31e1`。
- 14 处宝箱另拍 42 张。每处都有走近、开盖、领完后的实际事件画面。图册区分齿轮库的三个事件格。
- 俯视图在落点上方 6.51 米剖开本层，实际格网补足楼梯、门洞、跨区和邻室。四向图中 430 张为主墙段及相邻开间的正投影，另 14 张朝向敞口、通道或远景，图册逐张标注。设定稿的比例、开口和个别方位与游戏不一致时，以游戏格网为准。
- 实机拍摄使用 macOS、Apple M4 Pro 和 Chromium 的 ANGLE Metal。横屏 1152 × 720 和竖屏 360 × 800 通过 `?map=11` 点图到达，等入场文字自行消退，保留角色和界面。竖屏使用触屏模拟视口。自由镜头与正投影通过本地测试脚本注入，不改发行页面。

| 复核部位 | 对照证据 | 处理 |
|---|---|---|
| 藏兵室 | [星枪原稿](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/065.webp) · [全景](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/065-hall.webp) · [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/065-portrait.jpg) · [北墙](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/065-north.webp) | 三轮星枪架、两侧盾枪与蓝晶灯围绕原事件格。另三室采用[琥珀](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/071-hall.webp)、[金铃](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/077-hall.webp)和[蔷薇](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/083-hall.webp)主题 |
| 摆井和长阶 | [前庭](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/001-tour.jpg) · [长阶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/011-hall.webp) · [东回梯](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/024-top.webp) | 让出摆幅和上行轴线。024、031、037、038 用沿墙陈设保留转身位置 |
| 水路 | [量水盘](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/004-hall.webp) · [冷凝管库](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/019-tour.jpg) · [河砂滤床](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/087-portrait.jpg) | 水尺、流管、滤架沿实际引水带布置。调整竖屏取景，避免两侧装置被裁掉 |
| 叠层和露台 | [摆架闩](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/091-hall.webp) · [断针长廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/100-hall.webp) · [残月观台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/105-west.webp) | 远端楼板和柱撑同时可见。保留望向主塔红窗、南钟盘和凯旋大道的视线 |
| 齿轮库 | [接近](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/009-reward.webp) · [开盖](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/009-open.webp) · [已取](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/009-looted.webp) · [56 格](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/009-56-open.webp) · [57 格](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/views/009-57-open.webp) | 55 格同格奖励和另两只箱子独立领取，重载后不重复发放 |

## 通行、陈设与事件

- 10,743 格，1,925 处叠层，18 段楼梯共 3,024 级。七闸关闭时仍能到达全区，开闸后沿 38,098 条有向边分四段实走，格心和各分点均保留 1.2 米半径净空。
- 零刻长阶、西卷簧阶、配重暗阶、东回梯、西轴梯的参观落点与上行方向共轴，额外以每步不超过 9 厘米的距离直行往返。浏览器从 `?map=11&room=11` 启动，开启奔跑并直推摇杆，[沿中线上行](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/walk-climb.jpg)，从 255.36 米升至 [282.24 米的钟摆营地](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/walk-arrival.jpg)。按 S [退回原层](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/walk-back.jpg)，触屏[拖动环视](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/walk-turn.jpg)，偏航变为 −0.99 弧度。退出参观未写入冒险档。
- 442 组沿墙陈设、1,310 组落地陈设和 14 个事件箱台。落地陈设中有 407 组位于远端支路。检查按实际旋转后的占地与同层阻挡比较，包含原有柱座与机关，全区共 3,176 个阻挡。10,635 个平层格心到本室最近的陈设、箱台或中心镶嵌的直线距离，中位数为 8.05 米，95 分位为 16.99 米，最大为 23.45 米。
- 逐闸核对封闭绕行与 5.9 米起落，验证停锤、提叉、升降梯和复位。舞踏馆、浮庭长桥和时计塔下层三处跨区口均从两侧核验。原有 12 条巡逻路线各取 81 个姿态，检查 4 处首领场地、7 个休息点和停锤后单守卫接战。
- 用正式冒险逻辑逐一领取 12 室的 14 处宝箱、操作七闸并存档重载。对 1,766 处新占地分别测试被挡和畅通的旧存档坐标。被挡时回到原格格心，畅通时保留坐标，两者均保留偏航。参观模式未产生冒险存档。

## 渲染开销

使用游戏的可见实例统计，三角面与批次峰值分别取最大值。统计不含角色、额外的反射绘制和后处理。基线每室取默认朝向与四个正向。竖屏沿用主塔已有的窄屏补偿，默认垂直视角从 48° 增至 69°。

| 版本及相机 | 视口 | 机位数 | 三角面峰值 | 批次峰值 |
|---|---|---:|---:|---:|
| 改造前，48° | 360 × 800 | 555 | 165,581 | 104 |
| 改造前，48° | 1280 × 760 | 555 | 228,731 | 111 |
| 精修，69° | 360 × 800 | 555 | 237,459 | 145 |
| 精修，48° | 1280 × 760 | 555 | 274,822 | 149 |
| 精修，含斜向和靠近陈设 | 360 × 800 | 8,035 | 279,837 | 152 |
| 精修，含斜向、靠近陈设、步行抽样及全景 | 1280 × 760 及 1152 × 720 | 17,904 | 423,302 | 156 |

扩展检查包括每室的八个方向、三个俯仰角，每组墙面或落地陈设的三次近看，以及保留下来的四个高负载远眺位置。横屏额外抽取 9,758 个可站立视角和 111 个全景机位。合计 25,939 个机位，均在 450,000 面和 200 批次以内。远处的旗帜保留分叉下摆，远城窗框和薄窗只画可见轮廓，近景继续使用完整模型。

### Chromium 实测

Apple M4 Pro，ANGLE Metal，1152 × 720。每轮对新旧场景各预热 12 帧，在 111 个房心用同一组自由镜头走两遍，每版记录 222 帧。共测三轮，下表取三轮各项统计的中位数，单位为毫秒。同步读回从绘制开始计时，包含一次 WebGL 单像素读回。该采样不能推算实体手机帧率。

| 版本 | 进入本区挂载 | 提交 P50 / P95 / P99 | 含同步读回 P50 / P95 / P99 |
|---|---:|---:|---:|
| 改造前 | 109.3 | 4.0 / 4.9 / 5.1 | 6.1 / 7.5 / 8.6 |
| 精修 | 233.4 | 6.6 / 8.2 / 8.9 | 9.1 / 12.6 / 13.6 |

精修增加了 124.1 毫秒的区域挂载时间和 2.6 毫秒的每帧提交中位数。九个运行脚本合计增加 118,854 字节。设计图与图册画面约 158.5 MiB，仅在本地审图时读取。

## 全城回归结果

- `node check-campaign-modes.mjs` 通过，旧存档、独立档位、备份及检查点互相隔离。
- 单独执行 [check-castle.mjs 中的 campaign](../../check-castle.mjs#L638)，遍历 13 区，201 场战斗、127 种敌人、9 名领主和 9 座秘仪通过。到达时计塔上层时为 52 级，累计 177 战。该次使用临时 Node 加载器单独导出原函数和新档入口，未改动战役逻辑。
- 完整测试仍有两项既有失败。`npm test` 和 `npm run castle` 在[凯旋大道自动战斗](../../check-castle.mjs#L358)得到 `lose`，预期为 `win`。另行运行 `node check-combos.mjs` 在[莲花切换路线](../../check-combos.mjs#L820)触发 `lotus switch route` 断言。在 `20a0cbb` 的干净副本上分别运行后两个命令，同样在这两处失败。本次没有修改战斗规则和全城断言。

## 复测环境

在仓库根目录使用 Node.js 26.4.0。常规检查从实装地图重新核对图册数据、文件名和图片完整性，`--write` 可按当前布局更新 [survey.js](survey.js)。拍摄脚本需要已安装 Playwright 和 Chromium，以及可读取基线的本地 Git 历史。若 Playwright 位于其他项目，可将环境变量 `PLAYWRIGHT` 设为其 `index.mjs` 的绝对路径。

```sh
node design/11-clock/check.mjs
node design/11-clock/capture.mjs all
node design/11-clock/capture.mjs perf
```

<details>
<summary>早期单区预览（历史记录）</summary>

以下为接入全城运行时之前的首轮记录。预览限制、机位、模型数量及命令仅适用于旧版。

本次在独立 worktree 使用共享的单区预览生成器，端口 8511，入口 `?map=11`。预览提供真实格网、门边、机关对象、大道和游戏镜头。用当前项目的 Sculta 资源、Three.js 和 Chromium SwiftShader 实际绘制。点图参观仍可用，退出回标题后未写入 v3 冒险档。没有迁移旧档。

单区预览没有接通全城传送、战斗和持久化。测试通过预览接口改变开关状态，检查栅门、控杆、摆锤和擒纵轮的真实变换。guard 绑定已核实为普通战斗房 1，双人变单人、上下层梯井状态同步、跨区传送与全城存档留给共享运行时验证。

## 实机审图

| 场景 | 实机 | 审图与修改 |
|---|---|---|
| 58F 报时门厅 | [初版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/first.jpg) · [横屏复拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/review/w5.jpg) · [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/5.jpg) | 保留中心透视，延长侧墙拱券的可见距离，加入铜灯和低位灯座 |
| 摆锤与双轮 | [前庭横屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/review/w1.jpg) · [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/1.jpg) | 摆锤在井内回转，两轮异向转动。轮轴避让上层平台 |
| 东翼 | [滴漏井](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/55.jpg) · [配重井](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/52.jpg) | 冷青引水带、垂链和铜制配重作为转向标记 |
| 70F 两处出口 | [长桥门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/37.jpg) · [梯厅关闭](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/closed.jpg) · [放梯](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/lift.jpg) | 桥门与井口各有门面，放梯不改变七闸的状态 |
| 82F 擒纵层 | [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/w68.jpg) · [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/68.jpg) | 棘轮间歇进齿，提叉后止动 |
| 100F 断针长廊 | [初版](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/first100.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/w100.jpg) · [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/100.jpg) | 初始朝向偏西，改朝北偏东的断针，补拱和承重柱 |
| 钟盘与西望 | [钟背](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/review/w48.jpg) · [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/48.jpg) · [横屏下望](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/review/wvista.jpg) · [竖屏下望](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/vista.jpg) · [主塔红窗](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/105.jpg) | 钟面边缘由两侧柱和斜撑承托，栏边自由镜头透过时标看到来路 |
| 106F 永夜表盘 | [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/w44.jpg) · [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/44.jpg) | 金翼高背王座与层叠旗帜 |

## 通行与操作

- 111 室，10,743 格，1,925 处平面坐标存在叠层，最多九层。18 段楼梯，108 个坡格，3,024 级实体踏步。三个指定门格和方向通过断言。无同层重格或孤立房块。
- 七闸关闭仍能从 5 号到达所有格。逐闸尝试直穿均被挡住。开闸后沿 38,098 条有向边实走，包含 1,784 个登记阻挡。格心和格边四分点按 1.2 米半径检查，连续步行半径 0.29 米。三条地标路线分别经过 69、191、97 条边，七闸全开后从西门返回报时门最短 63 条边。
- [全区图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/wmap.jpg)与局部图分别用 SVG 填充命中测试，10,743 个格心命中，4,922 个包围盒内空格均在本室之外。九层重叠时全区图较密，查看单层可用[分层图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/routes.svg)。
- Chromium 触屏模拟中，点图到 11 号，摇杆前推[走上阶梯](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/stairs.jpg)，高度从 255.36 到 260.49 米。键盘 S 退回 255.36 米。手指[拖动环视](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/turn.jpg)，偏航从 0 到 −1.012 弧度，俯仰从 0.025 到 0.2725。逐帧测试通过临时预览挂钩调用游戏原有的移动和绘制函数。
- [扣锤前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/lever.jpg)与[操作后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/review/pulled.jpg)对比控杆。逐一切换七闸和升降梯栅门，检查栅门抬高 5.9 米并复位，停锤和提叉后分别比较连续采样的变换矩阵。

## 机位与性能

从房心眼高 1.68 米向实际模型投射，钟轴前端首个命中点为 (380.00, 451.38, −961.54)，西北塔红窗外饰为 (−459.30, 739.02, −1198.18)。从 48 号南栏内 (380, 445.2, −969.68) 向大道投射，穿过钟面，命中 (−24.00, 13.34, −96.10)。下望截图把自由相机移到这一可站立位置，未更改建筑。

48° 垂直视角，每房预设与四正向各一次。记录可见实例网格的分项峰值，包含动态构件，不计角色、反射重绘和后处理。没有在实体手机测帧率。

| 视口 | 视锥 | 批次 | 三角面 |
|---|---:|---:|---:|
| 360 × 800 | 555 | 104 | 165,581 |
| 1280 × 760 | 555 | 111 | 228,731 |

## 复测

在单区 worktree 根目录执行 `node ../moonlit-all/.qa/preview.mjs && node design/11-clock/check.mjs`。生成器来自共享工作区，临时文件不随本分支提交。检查脚本也保留了共享运行时接入后读取正式布局的入口，本次实测使用预览分支。

</details>
