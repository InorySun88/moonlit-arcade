# 椿　/　返棘

## 当前游戏模型 · #303

| 档位 | 打包输入 | GLB 字节 | 三角面 | 其中面部表情 | 图元 |
| --- | --- | ---: | ---: | ---: | ---: |
| 电影 | [Tsubaki.glb](Tsubaki.glb) | 21,611,772 | 358,776 | 47,114 | 29 |
| 流畅、均衡 | [Tsubaki-Field.glb](Tsubaki-Field.glb) | 4,482,932 | 49,941 | 9,265 | 28 |

两档均含贴图、270 根骨骼和 26 段动画。保留原有 25 段动作和骨骼名称，新增鞭扣控制点 `KeeperPivot`。在 `Expressions` 第 0.29 至 7.29 秒每隔一秒采样，依次得到静定和七种表情。脸、眼睑、虹膜和泪光同步形变，待机另有眨眼。双手沿用独立的 `Relax` 控制。

探索沿用共用步态。演武时 [返棘驱动](../../../../dist/tsubaki-contact.js) 读取原有命中时刻和目标，在角色移动后校正可见鞭梢，按左右手位置收放余长。追击与法术沿用原效果。

从仓库根目录执行 `node prepare-character-assets.mjs --check` 核对电影档的两段 gzip 和轻量档原文件。`node check-character-tiers.mjs` 覆盖两档表情。安装 Playwright 和 Chromium 的环境可用 `node check-tsubaki-browser.mjs` 检查 `?demo=tsubaki`、演武场和三流派的实际握点及鞭梢，附加 `--full` 或 `--touch` 切换电影档或模拟触控。

## 历史版本

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/Tsubaki.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/Head.blend) · [近景](Tsubaki.glb) · [战斗](Tsubaki-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/viewer.html) · [26 秒短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/motion.mp4) · [原版](../README.md)

[椿的四面（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/turn.png)

按[批准正面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/tsubaki-front.png)、[设定](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/tsubaki-sheet.jpg)与 [22 张研究图](https://github.com/InorySun88/moonlit-arcade/tree/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/studies)核对。28 岁、171 厘米，连跟与发顶约 179 厘米。沿用[原网格](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/Tsubaki.glb)、UV、九张内嵌贴图、酒红交襟与 v6 鞭具。重塑眉眼、唇颏、颅顶到耳颈的衔接。头深 18.70 → 19.17 厘米，颏上 3.4 厘米处下颊宽 9.82 → 10.25 厘米。左鬓白山茶、左低髻，右耳坠与右胯开口鞭扣。通身工程保留裙片、衬里、金边和 84 个裙摆控制点。左右按椿本人。

[面部与去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/study.png) · [头肩与握柄](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/details.png) · [右手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/hold.png) · [左掌](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/guide.png) · [归掌](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/gesture.png) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/beats.png)

双击离线页即可拖转、慢放、逐帧、跳到命中拍或看白梢路径。原版栏的待机和「一圈归掌」读原动画，其余为原网格挂新版姿势。银绫栏走跑读源 GLB，出招执行主线，招牌动作时显示她的待机。六张无鞭击的卡保留灰项。

### 动作与差异

基线 `fefc525f`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

- 保留椿的静置骨长、5 秒待机、7.2 秒归掌与眼部表情。回读原动作的关节偏差 ≤ 0.0005 毫米，表情差为零。走跑逐帧用银绫 60 fps 曲线，位移按腿长乘 0.99053。骨盆水平、躯干、头颈与踝姿保留，骨盆高按鞋底补偿。带跟靴落脚调整大腿与膝，肩肘避开衣摆，右腕压直柄、左腕托双圈，髻与坠饰跟随。
- 由演武实牌结算后执行 `cues → track → steps → combat`，核对[武装](../../../../dist/armory.js)与[鞭身](../../../../dist/magic.js)。荆棘、回环、惊雷各 9 张牌，各有 7 段鞭招，共 8、14、8 拍。花墙、刺蔓、贝壳、落锚、静电、断弦没有武器轨道。未走 guest、旧排练或 sharedCombat。
- 返棘全长 3.810 米，主线常态直线参数 1.89 米。右小指外花苞，虎口出鞭，握心到出口 132.4 毫米。Lash0–2 挂右手，Lash3–160 加鞭身插值键。左手收回两圈，象牙白梢在外。固定靶高 1.17 米、前方 2.9 米，30 拍白梢误差 ≤ 0.0003 毫米，命中时肩肘方向差 < 0.001°。离靶时改动明显，托圈和避让使左前臂方向最大偏 132.57°、左腕位移 377.24 毫米，收鞭白梢与主线最大差 2.219 米。右、左腕相邻采样最大 36.13°、34.61°。

|60 fps|帧长|骨盆竖向修正上限|大腿 / 小腿方向差|肩 / 肘方向差|支撑踝估算水平位移均值上限 / 峰值|
|---|---:|---:|---:|---:|---:|
|[走](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/walk.png)|56|23.48 mm|12.54° / 14.40°|9.66° / 9.49°|6.10 / 23.91 mm|
|[跑](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/run.png)|40|22.39 mm|0° / 0°|13.49° / 12.05°|8.65 / 23.01 mm|

源支撑踝峰值为 24.18 / 22.85 毫米，仍有滑移。支撑底高误差 ≤ 0.0001 毫米，跑步双脚离地超过 1 厘米共 12 个采样（含闭环）。两档 268,523 / 121,556 三角面，269 骨、89 件、25 段动画，动作键一致。两次重导哈希相同，glTF 零错误、零警告，Blender 回读 80 个姿势探针最大偏差 0.013 毫米。

2,104 个时刻与 15,869 个追加采样中，鞭身自距余量 ≥ 1.86 毫米、地面 ≥ 14.95 毫米、花苞至袖口 ≥ 0.92 毫米。五指相对 13 毫米柄半径最大差 0.522 毫米，左掌接触压入约 0.38 毫米。弹性长度误差峰值 48.58 毫米（1.28%）。以蒙皮表面、线段、近似体和离散时间检查，未覆盖任意靶距以及全部布料连续碰撞。原演武桌面、触控各跑 1,430 攻击帧、27 次接触，两档存档未变。

[足底](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/contact.png) · [逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/frames.csv) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/hits.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/interpolation.csv) · [来源与极值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/validation.json) · [回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/roundtrip.json) · [实测日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/checks.txt) · [导出预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/budget.json)

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/tsubaki/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Tsubaki.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。
