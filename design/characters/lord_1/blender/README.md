# 断桥幽骑女王 · 断桥幽刃

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/Rider.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/Head.blend) · [近景](Rider.glb) · [战斗](Rider-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/viewer.html) · [短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/motion.mp4) · [逐帧记录](review/README.md)

[断桥幽骑女王（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/plate.png)

### #309 · 当前游戏导出

以主线 `5fe05623` 和下方归档设定图为准。沿用悬首、光环和颈印，按近景原画重塑眉眼、下颌、鼻翼和双唇，补左眼下的痣、偏分银发和耳坠。脸与眼睫同步调整形态键，唇缝等细节随原脸表面运动。原顶点 UV、脸图、材料定义、70 骨绑定和 57 段动作均保留。固定视线仍由原图驱动。

|游戏档位|三角面|顶点|脸部三角面|下载字节|纹理估算 MiB|
|---|---:|---:|---:|---:|---:|
|Full|251,733 → 234,045|152,298 → 142,867|25,472 → 27,254|16,466,204 → 14,175,620|46.66 → 46.66|
|Lite|108,110 → 92,930|71,479 → 62,847|10,725 → 11,690|9,584,176 → 7,156,224|12.33 → 10.00|

本机 #309 工作区中用 Blender 5.2.2 LTS 后台另存 `Head.blend` 与 `Rider.blend`。新版导出工具先采样 164 件，按身体、内层发束、花饰分别减面，锁定眼唇和握点。Lite 只将四张提花图由 512² 改为 384²，脸图维持 Full 1536²、Lite 768²。相同类型和字节的动作数据共享 glTF accessor。重复重导两档字节一致。使用本机 #309 版 `tools/rebuild.mjs` 重导，将两档分别同步到本目录和 `dist/art/cast/`。下方历史脚本、预算与演示仅对应初版。

仓库根目录运行 `node prepare-character-assets.mjs --check` 和 `node design/characters/lord_1/blender/review/check-rider.mjs`。后者从当前首领回合核对两档七招九拍的相对命中时间。另逐字节对照原动作的 2,852 条通道与 5,632 个采样时刻，武器、手腕和逆绑定矩阵保持一致。

实测使用 Mac mini M4 Pro、Chromium 153.0.8010.12、ANGLE Metal、960×540 触屏模拟。由 `?demo=sosuke` 进入演武场换敌，默认均衡取 Lite，电影取 Full。两档主相机各 34 次绘制，含双面透明材质。每版每档各三轮 180 帧，合并 p50 / p95 都为 16.7 / 16.7 毫秒，超过 50 毫秒均 0 帧。三次本机冷启动从提交换敌到发现新模型的中位数，Lite 118.0 → 108.3 毫秒，Full 144.4 → 131.7 毫秒。预热后采样开始时整页 JS 堆中位数，Lite 192.2 → 195.2 MiB，Full 202.4 → 179.1 MiB。纹理按七张解码图 RGBA8 含 mip 估算。未测手机真机、外网或驱动显存。

两档各连续切换四次，每次最多挂载一个女王，旧模型 70 个资源均调用释放，7 个位图均关闭。另开倒影验证六种阶段入口、出招及临时三敌场景。原画和正面、侧面、45°、特写、全身、实战对照图只存本机 `moonlit-309-queen/.qa/Review-309.html`。

### 初版造型与来源

荒废回廊领主。取全身立绘和实装的银灰短发、悬首、光环、发光颈印与酒红披风。按本人左右，左手靠剑格，右手靠剑首。工程中的「断桥幽刃」「幽骑立誓」为展示命名。 [设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/lord_1.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [regalia.js](../../../../dist/regalia.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

从主线合并前的脸、眼睫、首饰、手指、胸甲、腿甲、靴与大剑拆分出 159 件。调整颅顶、枕骨、下颊、眼角与唇峰，收短原鬓发，补内发壳和两侧共 32 束银发。保留悬首与胸甲之间的空隙。重烘提花纹，补银翼、玫瑰和红宝石，后摆与披风另绑边缘。剑格两侧加花饰、刃线与血槽，收短柄尾，柄心到锋尖 1.215 m。独立头肩打开时隐藏 02 Hair，可重新显示。保留眨眼、Smile / Focus 和第二阶段动作，视线用固定贴图。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1.03266。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，直接追踪鞋底。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|22.12|7.05 / 8.5|0 / 95.93|0|1.38|6.21 / 24.84（24.18）|
|Run|20.39|0 / 0|0 / 93.45|12|3.7444|8.71 / 23.26（22.85）|

走跑直接取银绫的肩肘、右手和上身，左腕改为携剑，左侧裙片向后让位。Walk 按两只鞋的接地时间小幅补髋膝，Run 保留两腿方向与腾空。原版没有这两段，页面原版栏保留待机。主线敌方 7 招 9 拍，化身入口与 20 张牌共 21 拍，契约召唤和 6 张召唤牌共 6 拍。敌方与召唤使用主线可见的原生演出。16 张大剑攻击牌同时触发银绫真实 track、steps 与 combat。对每张额外烘焙同名 Kata_ 动作，共 21 拍。4 张辅助牌与入口没有对应攻击轨迹。

### 初版交付与边界

两档同一套 70 骨、7 张内嵌图、57 段动作和 5632 个时刻，分别为 251,733 / 108,110 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 4106 个，另加 1526 个接地或握持修正时刻。两档各复核 7246 个插值姿势，鞋底最低 -0.7538 mm。详见[记录](review/README.md)与[预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/budget.json)。

大剑移植保留步法、根朝向和剑轴，按幽骑左主右辅重解肩、肘、腕，在 32 个绕柄角中按全段的避让与关节转幅选取。银绫右手在前、剑尖取 1.43 m。幽骑的命中点沿轴比银绫原剑短 141 mm，相对同长度、同双手中点的剑前移 149 mm。非命中帧最大差约 456.49 mm。主线「战旗」等无伤害段有一帧切姿，取第 9 到 16 帧过渡，造成单帧剑尖位置相对原版最大差 1.407 m。二阶段回刃避披风的峰值约 712 mm。盔甲与皮肤、肩饰与披风、发片内部仍有叠层。没有模拟断甲飞散、战斗粒子或游戏镜头。

### 初版重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/lord_1/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Rider.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
