# 逆时钟匠·烬日 · 日晷长杖

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/Jinri.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/Head.blend) · [近景](Jinri.glb) · [战斗](Jinri-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/viewer.html) · [短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/motion.mp4) · [逐帧记录](review/README.md)

[逆时钟匠·烬日（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/plate.png)

### 造型与来源

时计塔领主。全身设定图与主线 designs 一致。正面稿和战斗卡画面左方均为日轮，烬日本人右手靠近杖头、左手靠近杖尾。旧模型左手靠近杖头，本尊动作沿角色自身左右方向镜像，保留场上朝向、位置和时序。步行和跑步用左手单持，时砂化身在银绫弓术段左手持弓、右手引弦。日晷长杖、时砂弓与逆转时轮是工程内称呼。 [设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/lord_7.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [regalia.js](../../../../dist/regalia.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

沿用主线琥珀瞳、赤发、钟冠、双层裙裾、长手套、高靴和双翼。调整眉眼、颊颏、后脑、颈肩与鬓发，补额前钟面、冠针、金叶领、垂坠腰链和靴口腿甲。双翼、四件齿轮、背钟、杖头小钟及长短针保留可编辑部件。长杖全长约 2.006 m，握区半径 14.65 mm，展示握距 661 mm，实战常规为 262 mm。保留上弦、时轮逆转、倒地起身、独立眨眼、Smile 和 Focus。瞳孔方向固定。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1.03266。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，直接追踪鞋底。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|22.12|7.05 / 8.5|0 / 108.3|0|1.38|6.21 / 24.84（24.18）|
|Run|20.39|0 / 0|0 / 110.7|12|3.7444|8.71 / 23.26（22.85）|

按[时砂](../../../../dist/rules/incarnations.js)核对收砂恢复补正、集齐三枚必暴击。7 段本尊 32 拍，21 段化身外观 27 拍，契约和 6 段召唤共 6 拍。16 张化身攻击牌实测走 bow 的 track、steps、combat，共 27 拍。另存为弓术版，入场、契约和 4 张辅助牌没有该路径的攻击曲线。Walk / Run 左上臂外展让开列翼和裙摆，肩到肘、肘到腕的方向差均不超过 11.69°，左腕顺杖轴调整。右上肢保留源方向。步行支撑阶段按鞋底微调髋和膝，跑步保留 12 帧腾空。

### 交付与边界

两档同一套 85 骨、8 张内嵌图、57 段动作和 5871 个时刻，分别为 316,555 / 133,290 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 4103 个，另加 1768 个接地或握持修正时刻。两档各复核 6814 个插值姿势，鞋底最低 -0.7538 mm。详见[记录](review/README.md)与[预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/budget.json)。

本尊杖头误差对照按设定镜像后的原模型，镜像本身的杖中心移动最大 574.29 mm。跨肩旋杖绕开钟冠、躯干和羽片，第二阶段起手杖尖最大移位 689.61 mm。校时辅助牌换势平滑时最大移位 801.50 mm。左腕走跑相对银绫空手最大转动 110.70°，弓术持武手腕方向最大差 109.92°。金翼和时轮保留悬浮式连接，收翼由骨骼驱动，近看羽片会重叠。眉睫、眼瞳与花纹主要来自贴图，去发灰模仅保留面部体积。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/lord_7/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Jinri.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
