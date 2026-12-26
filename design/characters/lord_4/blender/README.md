# 断弦舞后·幻纱 · 日月双环

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/Huansha.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/Head.blend) · [近景](Huansha.glb) · [战斗](Huansha-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/viewer.html) · [短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/motion.mp4) · [逐帧记录](review/README.md)

[断弦舞后·幻纱（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/plate.png)

### 造型与来源

舞踏馆领主。设定图上本人右臂举日环，左臂垂月环。原版演出左手领舞，实装两环都有绸带。展示姿势按全身稿，出招仍用实装左右顺序。日环、月环是此工程区分两手的名称。 [设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/lord_4.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [regalia.js](../../../../dist/regalia.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

保留原脸拓扑、睫毛、眼妆、翡翠提花、后裙、金环、镶玉和双色飘带。调整眼窝、下颊、唇颏与后脑，延伸颈根，发束改成棕色卷发，另加 28 绺卷发和右鬓红花。重做侧开的短舞裙、腰链、金币、花饰、露腿绑带鞋、臂纱与耳环。用原着色器烘焙脸图和纹样，每只手使用五根闭合手指，双环加相切握柄和包边。每条舞绸有 15 个可编辑控制骨位。保留待机、邀舞、伏地起身与眼部表情，另有双眼独立眨眼、Smile 和 Focus，视线为贴图。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1.03266。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，直接追踪鞋底。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|22.12|7.05 / 8.5|0 / 0|0|1.38|6.21 / 24.84（24.18）|
|Run|20.39|0 / 0|0 / 0|12|3.7444|8.71 / 23.26（22.85）|

按[舞步](../../../../dist/rules/incarnations.js)核对日步、月步与连舞。本尊、召唤、化身外观保留原生双环动作。另将触发 daggers 的 16 张化身攻击牌做成同名 Kata_ 动作，逐项确认 track、steps 和 combat。4 张辅助、化身入场与契约没有对应的短刃连击。两套动作在离线页分列，右手轨迹棕色，左手绿色。走跑保持银绫时间轴、躯干、肩部起点和双脚原节奏。Walk 的髋膝修正鞋底支撑，Run 保留腿方向。双臂外展让两环绕开裙幅，腕部调整环面，舞绸跟随，原版没有走跑时以待机展示。 走跑两侧上臂和前臂的方向差均不超过 1.662°，手掌空间朝向保留。7 个首领动作 19 拍，化身外观 37 拍，6 张召唤牌 6 拍，短刃移植另验 37 拍。

### 交付与边界

两档同一套 104 骨、6 张内嵌图、57 段动作和 3983 个时刻，分别为 308,041 / 131,252 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 3615 个，另加 368 个接地或握持修正时刻。两档各复核 5056 个插值姿势，鞋底最低 -0.7538 mm。详见[记录](review/README.md)与[预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/budget.json)。

改动集中在腕肘、臂纱、长裙、发束和舞绸。双刃缩短柄尾、收护手。非命中帧绕开胸腹、袖纱和后裙，预备与收招时两侧刃尖相对银绫的逐帧最大误差 284.45 mm，上臂及前臂方向差峰值 152.46°、167.29°。这几处肘部绕行仍明显。双环本尊全段偏差最大 280.18 mm，另有无伤害入场姿势在原版一帧跳转，第 9 至 16 帧做过渡，非命中测点的最大瞬时差为 970.40 mm。两条舞绸按骨链随动，未做布料动力学。层裙、发丝、飘带之间仍可能互叠，演武特效与镜头留在原游戏。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/lord_4/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Huansha.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
