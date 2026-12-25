# 无声主教·霜冠 · 霜冠权杖

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/Bishop.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/Head.blend) · [近景](Bishop.glb) · [战斗](Bishop-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/viewer.html) · [短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/motion.mp4) · [逐帧记录](review/README.md)

[无声主教·霜冠（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/plate.png)

### 造型与来源

礼拜堂领主。本人的右手持权杖，左手行礼、施法。全身设定和战斗卡面均为这一侧。旧模型走通用持道具分支，杖在本人左手。保留它作对照。霜冠权杖、无声誓礼是本工程的展示名。 [设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/lord_2.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [regalia.js](../../../../dist/regalia.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

保留她自己的眼睫、脸图、尖耳、冠饰、紧身礼服、提花纹、五指和长靴。调整颅顶、后脑、颊线、眼窝与唇颏，补齐颈部与发根，拆出银紫高马尾、银簪、黑手套、分层臂纱与裙链。将裙摆和披风末端独立绑骨。原法杖保留杖芯与握把，加尖拱、镶边和紫晶垂饰，上下测量点相距 1.874 m。独立头肩默认隐藏 02 Hair，可恢复。保留眨眼、Smile、Focus，闭指由 Clasp 控制。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1.03266。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，直接追踪鞋底。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|22.12|7.05 / 8.5|84.95 / 0|0|1.38|6.21 / 24.84（24.18）|
|Run|20.39|0 / 0|90.85 / 0|12|3.7444|8.71 / 23.26（22.85）|

走跑保留银绫双肩、肘、左手和上身，右腕转为斜持权杖，右侧裙片局部收拢。步行按高跟靴底微调髋膝，跑步保留腿部方向与腾空。原版本尊无这两段，对照栏保留待机。将原生礼拜、伏地、本尊与召唤动作按角色中线镜像，保留场地位移和命中时钟。按身前、裙摆和杖尾的空间求杖轴，重解右肩肘腕。敌方 7 招 13 拍，化身入口及 20 张牌 22 拍，契约与 6 张召唤牌 6 拍。16 张化身攻击牌触发主线 hammer 的 track、steps、combat，另给 16 段双手重锤 Kata_ 动作。没有对应单手法杖的银绫轨迹，4 张辅助牌和入场也未套用攻击。

### 交付与边界

两档同一套 76 骨、7 张内嵌图、57 段动作和 6265 个时刻，分别为 280,971 / 119,936 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 4469 个，另加 1796 个接地或握持修正时刻。两档各复核 6646 个插值姿势，鞋底最低 -0.7538 mm。详见[记录](review/README.md)与[预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/budget.json)。

化身取自 [armory.js](../../../../dist/armory.js) 的 hammer。保留锤头尺寸，改银紫配色，缩短锤头与双手间的柄 163 mm，收小柄尾。前倾时沿柄轴前移双手，收势时让开腰链、袖纱。选用 32 个绕柄握角连续求解双臂。保留根位移、转身和锤轴。权杖原版与镜像后的轴心最大相距 1.04 m。右手权杖相对镜像源的最大非命中差 973 mm 出现在无伤害的切姿，将原版一帧跳变摊至第 9 到 16 帧。发束、肩臂纱、裙层与胸甲有设计性重叠。视线用贴图，未烘焙战斗粒子、飞散和镜头。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/lord_2/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Bishop.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
