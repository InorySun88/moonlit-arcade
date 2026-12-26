# 绯月 · 赤金折扇

[全身工程](ScarletMoon.blend) · [头肩](Head.blend) · [近景](ScarletMoon.glb) · [战斗](ScarletMoon-Field.glb) · [离线对照](viewer.html) · [短片](review/motion.mp4) · [逐帧记录](review/README.md)

![绯月](review/plate.png)

### 造型与来源

月下回廊领主。按确认的全身设定与实装，绯月本人右手持一把赤金折扇，左手托狐火。战斗卡图的左持和旧文双扇未采用。 [设定图](../lord_0.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [fox.js](../../../../dist/fox.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

保留原脸绘、金纹织锦、发束和扇面 UV，重塑下颊、唇颏、耳根、后脑及颈肩，补袖里与拖尾。九条尾巴各有根、弯、梢控制，右手五指扣在扇轴上。Fan 与 19 根 Leaf 独立驱动，展开角约 13° 至 141°。全身 159 件可编辑。Head 为独立静态头颈肩，02 Hair 可重新显示。脸保留双侧眨眼，加 Smile、Focus，视线烘在贴图里。Display 托火，Invitation 复用 6.82 秒掩扇互动，Recover 取自 #166 倒地和起身。

动作基线为 main `9b5a8f40`（含 #171 双狐编排），模型与贴图取自 `09f2c6ea`，此后未变。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](../../yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1.03266。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，追踪鞋底而非关节中心。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|22.12|7.05 / 8.5|13.64 / 0|0|1.38|6.21 / 24.84（24.18）|
|Run|20.39|0 / 0|24.58 / 0|12|3.7444|8.71 / 23.26（22.85）|

走跑肩、肘方向和左腕跟源，腿部只在走路落脚时微调，右腕转开让闭扇绕过袖摆。敌方 8 组、化身与化身牌 21 组、契约 1 组走原版单扇。命中拍扇尖最大差 0.0001 mm。

破甲前的六招采用 #171 的 [狐火编排](../../../../dist/fox-motion.js)：狐火结界、狐火连袭、狐火追魂、狐火印、九尾焚天、狐火·初现。转身、腾跃、开合扇和新节奏逐帧取自主线，九尾焚天由 1.04 秒变为 2.39 秒。与主线只差尾巴：外侧尾碰地时上抬，中间尾碰扇时后让，尾根最多转 31.5°。尾火（`tail-fire`）与火花是游戏里的特效，不在本工程中，接入时由游戏继续生成。狐火·双响和狐火·终焉仍是主线原动作。

第二、三阶段收扇从面前经过，右肩肘腕和扇轴、左掌让位，非命中最大差 190.75 mm。左手狐火是美术表现，游戏原有的右手发射点不变。

### 交付与边界

两档同一套 117 骨、6 张内嵌图、52 段动作和 4675 个时刻，分别为 306,888 / 127,350 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 4251 个，另加 424 个接地时刻。两档各复核 6148 个插值姿势，鞋底最低 -0.7538 mm。详见[记录](review/README.md)与[预算](budget.json)。

主线没有折扇专属 kata。绯月化身时主线隐藏银绫，显示狐身原动作。另附 16 段有轨迹的太刀牌移植，复现 track、steps 和 combat，按 288 mm 扇长重对齐，命中方向差约 0°、端点差最高 59.89 mm。为避让和消除肘部跳变，火舞等过渡最大偏离 328.2 mm、82.92°，单次右腕变化仍可达 75.94°。原版无银绫式走跑，页面已标出。拖尾与九尾根部有层叠。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/lord_0/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs ScarletMoon.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
