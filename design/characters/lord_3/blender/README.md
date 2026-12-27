# 禁典司书·紫微 · 禁典与星仪

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/Ziwei.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/Head.blend) · [近景](Ziwei.glb) · [战斗](Ziwei-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/viewer.html) · [短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/motion.mp4) · [逐帧记录](review/README.md)

[禁典司书·紫微（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/plate.png)

### 造型与来源

藏书库领主。本人左手托星仪，右手握禁典。全身设定与主线大星仪所在侧一致。卡图是星环离手的出招构图。原模型两只手各悬一颗星球，右侧的小星球在新版平时嵌在书封，移植星轨时脱离。“开卷观星”为工程中的展示名。 [设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/lord_3.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [regalia.js](../../../../dist/regalia.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

取紫微原脸、睫毛、额链、衣装、长靴、开掌手和星环。收下颊，调整眉峰、上眼睑、唇颏前突、后脑与颈根，重塑深紫波浪卷并补 28 缕长卷、月牙、耳坠、披纱和腰链。收窄原有身后巨环，改为近头的星芒饰。复用原着色器烘焙提花与脸图。右手用主线同拓扑闭指，右手握环、书脊、黄铜护角、星盘封面、封盖与内页分件。封盖与一张内页可分别旋转。翻开可见刻度与北斗七星。独立头肩默认隐藏 02 Hair。保留待机、互动、表情与伏地，两眼眨眼、Smile 和 Focus 独立，视线是贴图。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1.03266。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，直接追踪鞋底。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|22.12|7.05 / 8.5|107.16 / 0|0|1.38|6.21 / 24.84（24.18）|
|Run|20.39|0 / 0|90.95 / 0|12|3.7444|8.71 / 23.26（22.85）|

走跑保留双肩、双肘、左腕和上身。右腕斜携禁典，裙摆局部内收，Walk 的髋膝按鞋底接地微调，Run 保留原腿方向和腾空。原版没有走跑，对照栏保留待机。按 [主线星轨流派](../../../../dist/rules/incarnations.js) 分开核验本尊 7 招 12 拍、化身入口和 20 张牌 24 拍、契约与 6 张召唤牌 6 拍。本尊和召唤使用左手施法的原生动作。化身有 16 张攻击牌触发 special 的 track、steps 和 combat，另制同名 Kata_ 版共 24 拍。4 张辅助和化身入场没有攻击轨迹。保留 [主线演出](../../../../dist/performances.js) 的 orbit、edict、openBook 与 meteor，补开卷和封印随动。

### 交付与边界

两档同一套 85 骨、7 张内嵌图、57 段动作和 4026 个时刻，分别为 307,605 / 131,455 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 3857 个，另加 169 个接地或握持修正时刻。两档各复核 4426 个插值姿势，鞋底最低 -0.7538 mm。详见[记录](review/README.md)与[预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/budget.json)。

为避免星环扫过脸和袖纱，星仪单独缩放、平移，和原版大星仪中心最大相距 558.84 mm。该差值是道具位移。左腕实际施法点单独测量。无伤害的化身切姿在原版一帧跳转，缓入到第 9 至 16 帧，左腕最大非命中差约 361.28 mm。移植版大臂、前臂对肘部突转平滑，右腕相对银绫的位置峰值约 23.31 mm，右肩和肘方向差峰值 11.58° / 14.21°。卷发内部、裙层与臂纱仍有叠层。禁典与握环用活动连接，未模拟全书散页和逐根发丝物理。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/lord_3/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Ziwei.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
