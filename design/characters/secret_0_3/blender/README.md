# 九尾花魁 · 牡丹流苏扇

[全身工程](Peony.blend) · [头肩](Head.blend) · [近景](Peony.glb) · [战斗](Peony-Field.glb) · [离线对照](viewer.html) · [短片](review/motion.mp4) · [逐帧记录](review/README.md)

![九尾花魁](review/plate.png)

### 造型与来源

绯月别殿隐藏首领。服装与五官按主线全身图、卡图和设定集索引一致的紫藤版。本人右手持牡丹折扇，左手托心形狐火。 [设定图](../secret_0_3.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [fox.js](../../../../dist/fox.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

保留专属额花、金梳与珠帘、朱扇、双层和服和靴上牡丹。按本人下颊、眼尾、唇峰、耳根、后脑和颈肩单独调形，发尾改长波浪。重新烘焙 WISTERIA_SILK 的紫地金线与藤色衬里，重排九条尾巴和双层后摆。183 件可拆。19 根扇骨独立开合，新增轴帽、花结、珠串和 FanCord 红穗。头肩为独立静态工程，02 Hair 可重新显示。保留左掌托火、5.71 秒起舞邀约、眨眼和 Smile / Focus，眼珠视线固定。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](../../yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1.03266。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，追踪鞋底而非关节中心。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|22.12|7.05 / 8.5|16.9 / 0|0|1.38|6.21 / 24.84（24.18）|
|Run|20.39|0 / 0|32.14 / 0|12|3.7444|8.71 / 23.26（22.85）|

走跑肩肘方向和左腕保留银绫原曲线。只在接地时补偿髋膝，右腕让扇和穗绕出发束，袖口、裙裾和九尾独立跟随。主线敌方 7 招共 25 拍，包括花扇双返、狐火留香、香魂追月、月下花宴与三阶技。取实装 2.92 倍首领形态，按人体尺度回放。25 拍扇尖对原模型最大差 0.0001 mm。主线没有花魁化身牌、Boss 契约或折扇 kata。敌方事件没有 track，实际走敌方出招与命中分支，未套用领主的太刀招式。

### 交付与边界

两档同一套 124 骨、7 张内嵌图、13 段动作和 1715 个时刻，分别为 354,697 / 146,774 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 1711 个，另加 4 个接地时刻。两档各复核 2076 个插值姿势，鞋底最低 -0.7538 mm。详见[记录](review/README.md)与[预算](budget.json)。

旧模型在转身时把右腕放在扇面里。新版以扇轴为锚重排右肩、肘、腕与扇骨，第二阶段拨开发束，第三阶段下沉左掌，起身时略抬手越过膝盖。非命中帧扇尖最大偏移 193.50 mm。高速转体时右手局部旋转与原姿差可达 176.28°，单步最大变化 65.43°。尾根、双层衣摆和发束仍有叠压，背面造型依据侧后设定补全。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/secret_0_3/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Peony.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
