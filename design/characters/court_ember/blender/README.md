# 焰心火妖 · 焰心重剑

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_ember/blender/Ember.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_ember/blender/Head.blend) · [近景](Ember.glb) · [战斗](Ember-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_ember/blender/viewer.html) · [短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_ember/blender/review/motion.mp4) · [逐帧记录](review/README.md)

[焰心火妖（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_ember/blender/review/plate.png)

### #317 运行版 · 外墙首战

以 `124ac066` 的实装双档为基线。定稿仍是下方「造型与来源」的《首领设定集》原图（Git blob `32df250c`）。在原面部网格和表情键上调整眉弓、眼睑、颧颊、下颌、鼻翼和唇峰，增加随表情变化的唇缝及鼻孔细节。调整额前碎发和前辫上段，露出侧脸与红宝石耳坠。保留原材质、7 张内嵌图、双角、日轮、握持与招式。下文的旧预算、对照图与工具链接对应历史版本。

|游戏资源|三角面|顶点|其中脸部三角面|GLB 字节|
|---|---:|---:|---:|---:|
|[Full](Ember.glb)|276,834|166,927|25,608|13,180,484|
|[Lite](Ember-Field.glb)|110,659|73,756|10,783|5,678,488|

两档共用原有 67 骨和 13 段动作。655 条轨道的时间与数值、7 张图像及手部和武器位置均与基线逐字节相同。Lite 的两个 gzip 分段共 3,263,383 字节。角色仍由 `characterAssets.court_ember` 加载，流畅和均衡使用 Lite，电影使用 Full。

本机 #317 设计工作区的 `court_ember/blender` 保存更新后的 `Ember.blend`、`Head.blend` 和配套工具。以同目录 `tools/rebuild.mjs` 从全身工程重导，命令见下文。新版 `tools/pack.mjs` 锁定口鼻与眼周细节，优先简化后发、内层和金饰。只对整组同材质顶点权重全为 0 或 1 的网格使用 8 位归一化权重，保留其余 16 位权重及运行时合批。使用随工程的 `tools/verify.mjs` 对照本机保存的原图与银绫基准，打包后在仓库根运行 `node prepare-character-assets.mjs --check`。工程、评审画面和中间产物留在本机。

### 造型与来源

月下回廊巡逻首领，角色本人右手在柄尾，左手靠剑格。全身稿单手举剑用于 Display，战斗卡与实装双手重剑用于出招。焰心重剑、迸焰怒吼为工程内命名。 [设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_ember/court_ember.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [regalia.js](../../../../dist/regalia.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

保留原头部拓扑、橘发贴图、瞳色、长靴、肩甲、外裙、双角与日轮，收下颊，抬外眼，增加唇、颏和后脑体积。加双前辫、红宝石耳坠和颈链、金边火瓣前裙，独立控制前摆。重建右手闭合指形，保留撑地开掌，左手展示时放开。重剑从剑格到尖长 1.018 m，减薄刃脊、缩短柄尾、重新缠柄，加火舌、流金刃和日冕。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1.03266。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，直接追踪鞋底。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|22.12|7.05 / 8.5|0 / 95.93|0|1.38|6.21 / 24.84（24.18）|
|Run|20.39|0 / 0|0 / 93.45|12|3.7444|8.71 / 23.26（22.85）|

[回廊配置](../../../../dist/rules/corridor-bosses.js)的随机技、回燃、爆发和三阶段蓄力共 7 个入口、12 拍。实测 endTurn 进入 duel，未分配化身或契约、无攻击 track，未借用银绫的大剑卡。保留待机、怒吼、失衡起身和面部驱动。走跑由左手单持，让右臂摆动。足底微调骨盆高度、步行腿链，左腕转向后斜持剑。双手握距缩至 140 mm，适配缩短的剑柄。受击时右手放开，膝和裙摆分层跟随。

### 交付与边界

两档同一套 67 骨、7 张内嵌图、13 段动作和 1249 个时刻，分别为 301,433 / 127,385 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 1119 个，另加 130 个接地或握持修正时刻。两档各复核 1301 个插值姿势，鞋底最低 -0.7538 mm。详见[记录](review/README.md)与[预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_ember/blender/budget.json)。

武器端点在 12 个命中拍最大偏差 0.0001 mm，炽阳坠转轴约 2.98° 让开裙甲。焚环第 8 帧为避开躯干和左臂，非命中剑尖偏差最高 559.49 mm。保留实装的偏硬眉形和宽背甲裙，火焰是可编辑发光网格，未还原粒子或逐根发丝。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/court_ember/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Ember.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
