# 白霜雪女 · 霜华雪刃

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_frost/blender/Frost.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_frost/blender/Head.blend) · [近景](Frost.glb) · [战斗](Frost-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_frost/blender/viewer.html) · [短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_frost/blender/review/motion.mp4) · [逐帧记录](review/README.md)

[白霜雪女（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_frost/blender/review/plate.png)

### 造型与来源

月下回廊巡逻首领，也是主线无限演武的初始对手。设定稿右手握柄、左手沿刀背引势。战斗卡是双手构图，实装左手在护手一侧、右手靠近柄尾，战斗以此为准。霜华雪刃、霜刃礼是工程内命名。 [设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_frost/court_frost.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [regalia.js](../../../../dist/regalia.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

复用原版脸、银发贴图、五官驱动、靴、纹样、双层外裙、弯刀和冰晶扇。修窄脸颊，抬嘴角，调整眼尾、鼻唇、颏、颅顶和后脑。抬高马尾和发梳，加额发、雪簪、流苏、交领边、雪花带扣、前裙、披袖和冰晶绸结。双手可分别开合。保留刀尖相对柄轴 109 mm 的曲率偏移和 1.018 m 的轴向刃长，缩窄护手、重做雪纹、缠柄，缩短柄尾以避开腰带和前裙。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1.03266。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，直接追踪鞋底。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|22.12|7.05 / 8.5|0 / 100.81|0|1.38|6.21 / 24.84（24.18）|
|Run|20.39|0 / 0|0 / 90.33|12|3.7444|8.71 / 23.26（22.85）|

[回廊配置](../../../../dist/rules/corridor-bosses.js)中雪刃、冰裂、冰棺、千层雪及三个阶段技，实测 7 个入口共 10 拍。冰棺没有伤害拍，千层雪两次各三拍。均未生成玩家武器 track，没有分配契约或化身牌可用于 steps、combat，未替换为银绫太刀。保留待机、4.15 秒刃礼、侧倒撑地和起身。两手出招时握距为 146 mm。走跑左手携刀，左上臂让开腰带 3.10° 以内，腕转向最多 100.82°，右臂保留源摆动。支撑高度按靴底调整，步行双脚过渡时和插值触地时局部调整髋膝。

### 交付与边界

两档同一套 80 骨、6 张内嵌图、13 段动作和 1449 个时刻，分别为 278,545 / 119,694 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 1313 个，另加 136 个接地或握持修正时刻。两档各复核 1442 个插值姿势，鞋底最低 -0.0499 mm。详见[记录](review/README.md)与[预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_frost/blender/budget.json)。

10 个伤害拍最大刀尖位置差 0.0001 mm，避让时非命中段在第三阶段最多差 84.29 mm，起身时最多 148.89 mm。插值时鞋底最低 −0.05 mm。披袖、流苏与后摆按骨骼收放，侧倒时仍会叠压。银发和冰棱使用分束网格，袖面花纹与通透度较全身设定简化。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/court_frost/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Frost.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
