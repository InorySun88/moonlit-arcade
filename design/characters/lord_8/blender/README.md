# 无月君王·赤绯 · 绯蔷薇刺剑

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/Chifei.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/Head.blend) · [近景](Chifei.glb) · [战斗](Chifei-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/viewer.html) · [短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/motion.mp4) · [逐帧记录](review/README.md)

[无月君王·赤绯（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/plate.png)

### 造型与来源

恶魔城最上层领主，化身流派为血契。全身设定图与主线 designs 相同，战斗卡和正面稿均为本人右手持刺剑、左手施术。主线通用单手持具通过 s=1 驱动左手。本尊转为角色局部坐标下左右镜像，保留场上朝向、位移和攻击时钟，另保留左手持剑的原模型对照。绯蔷薇刺剑和授冠剑礼是工程内命名。 [设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/lord_8.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [regalia.js](../../../../dist/regalia.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

复用原模型的红瞳、尖耳、蔷薇、长发、立领、提花披风、裙摆、足甲和刺剑。调整眼角、下颊、唇颏、颅顶和后脑，增加两条三股发辫、卷发、缎带、肩花、金线束腰、腿侧垂片与袖口蕾丝。发辫根随头、末端随胸，垂片随腰髋与左膝，衣尾另设抬升骨。重排原版闭握与施法手的真实网格，右手指腹贴合半径 16 mm 的剑柄。沿用 1.215 m 剑尖距离，收短剑尾至 83 mm，缩小横格，重做护手笼、细绞金线和红色光刃。保留授冠、拄剑起身、独立眨眼、Smile 和 Focus，瞳孔方向固定。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1.03266。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，直接追踪鞋底。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|22.12|7.05 / 8.5|42.4 / 0|0|1.38|6.21 / 24.84（24.18）|
|Run|20.39|0 / 0|90.21 / 0|12|3.7444|8.71 / 23.26（22.85）|

核对[血契](../../../../dist/rules/incarnations.js)献血和收契规则，7 段本尊 12 拍，21 段化身外观 23 拍，契约和 6 段召唤共 6 拍。16 张化身攻击牌实测通过 katana 的 track、steps、combat 路径，另存 16 段血契刺剑版，共 23 拍。入场、「血杯」「吸魂」「血纱」「赐福」和契约不归入这 16 段。Walk 和 Run 右上臂向外调整约 12°，右腕按前臂方向引开剑柄，左上肢保留源方向。步行双足换重时按鞋底调整髋膝。

### 交付与边界

两档同一套 77 骨、7 张内嵌图、57 段动作和 5291 个时刻，分别为 341,841 / 142,665 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 3655 个，另加 1636 个接地或握持修正时刻。两档各复核 6155 个插值姿势，鞋底最低 -0.7538 mm。详见[记录](review/README.md)与[预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/budget.json)。

镜像改变原版握点，中心偏移最大 1,174 mm。辅助牌「血杯」原模型在切姿时跳变，过渡平滑后剑尖最大偏移 1,325.05 mm。倒地拄剑时为抬出地面，最大移位 465.65 mm。血契拔剑第 2 帧为避开腿甲，剑尖改道 854.21 mm。转动前臂调整掌向与剑柄避让，非命中帧右腕位置差可达 499.55 mm，前臂方向差最高 160.60°。左手保留张掌，快速翻腕的相邻非命中帧做插值。发辫和披风是骨骼变形，极限转体时层间可能压叠。眼妆、瞳色和花纹主要来自贴图，灰模隐藏高领看下颌。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/lord_8/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Chifei.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
