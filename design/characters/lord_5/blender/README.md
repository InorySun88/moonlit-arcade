# 沉钟海龙姬 · 沉钟珊瑚枪

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/Hailongji.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/Head.blend) · [近景](Hailongji.glb) · [战斗](Hailongji-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/viewer.html) · [短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/motion.mp4) · [逐帧记录](review/README.md)

[沉钟海龙姬（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/plate.png)

### 造型与来源

地下水脉领主。设定图斜持珊瑚枪，本人左手靠枪头、右手靠枪尾。实装待机测得两腕的枪轴坐标约为 +165 / −148 mm，与该图一致。卡图是反向横持的战斗构图。展示姿势让尾鳍转向本人右侧，待机按原版从另一侧摆出。沉钟珊瑚枪与沉钟唤潮为工程内名称。 [设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/lord_5.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [regalia.js](../../../../dist/regalia.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

保留原版脸、青绿眼妆、高马尾、肤色、鳞片纹理、提花裙、长靴、双角、原始尾鳍和月牙枪头。放宽下颊，调整眼尾、鼻唇、下巴、颅顶和后脑，补颈根、鳍耳、角枝、编发、卷发、珍珠耳坠、扇贝纹、腰链和鳞色手套。延长前片和双侧后裙，尾部拆为尾根、弯折和尾鳍，新增扇片和金筋。沿用 2.003 m 的原枪总长，握段改为半径 14.65 mm，重做枪尖、珊瑚、金络和垂珠。两个手掌各有 5 指。保留待机、互动、伏地起身和两眼独立眨眼、Smile、Focus，视线为贴图。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1.03266。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，直接追踪鞋底。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|22.12|7.05 / 8.5|0 / 106.59|0|1.38|6.21 / 24.84（24.18）|
|Run|20.39|0 / 0|0 / 108.03|12|3.7444|8.71 / 23.26（22.85）|

按[潮汐](../../../../dist/rules/incarnations.js)核实水龙枪、潮鸣、余波、深潭沉钟及逆鳞海啸。7 个本尊动作 12 拍，化身外观 20 拍，6 张召唤牌 6 拍。另有 15 张化身牌经过 spear 的 track、steps、combat 触发 20 拍，保留换握、跨步、抡转、挑起和连续回刺。化身入场、契约与 5 张辅助没有配套的攻击轨迹。走跑时左手独自携枪，右手跟随银绫。左上臂略向外转、腕部随握轴改向，后裙、马尾与尾鳍避开杆尾。Walk 微调髋膝完成鞋底接地，Run 保留腿方向。伏地沿用左手拄枪、右手回到腿边。

### 交付与边界

两档同一套 74 骨、7 张内嵌图、56 段动作和 4972 个时刻，分别为 286,356 / 123,079 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 3403 个，另加 1569 个接地或握持修正时刻。两档各复核 5031 个插值姿势，鞋底最低 -0.7538 mm。详见[记录](review/README.md)与[预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/budget.json)。

走跑左上臂方向差最多 4.19°，左手随枪与银绫空手相差最多 108.03°。枪术命中拍优先对准枪尖，枪轴最多偏转 10.21°。双手沿杆换握，右腕和左腕相对原动作位置峰值分别为 533 和 396 mm。最大偏移出现在无伤害的化身表演中，原版切姿有跳变，平滑后枪尖一度相差 1.381 m。尾根从后裙穿出，发束、衣褶、流苏与尾部采用骨骼随动，扭转和伏地时局部仍可叠压。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/lord_5/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Hailongji.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
