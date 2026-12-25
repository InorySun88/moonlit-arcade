# 缝影人偶姬 · 牵魂双十字

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_thread/blender/Thread.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_thread/blender/Head.blend) · [近景](Thread.glb) · [战斗](Thread-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_thread/blender/viewer.html) · [短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_thread/blender/review/motion.mp4) · [逐帧记录](review/README.md)

[缝影人偶姬（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_thread/blender/review/plate.png)

### 造型与来源

月下回廊巡逻首领，实装 thread。设定为双手提线、右手牵裙装人偶、左手牵礼服人偶。主线双十字架各有五枚垂针。牵魂双十字和双弦牵偶为工程内命名。 [设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_thread/court_thread.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [wardrobe.js](../../../../dist/wardrobe.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

复用原网格、紫瞳、银粉色发丝、提花与深酒红绑带靴。抬嘴角，调整下眼睑、下颊、唇和后脑。重建双前辫、发结、耳坠、袖口蕾丝和腰封。保留指尖和主线双手操法，在两手食指加金环，丝线两端分别绑定。两只人偶独立控制头、四肢和躯干。保留原金架、针与宝石，十枚针各自有骨，外裙向后收。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1.03266。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，直接追踪鞋底。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|22.31|7.28 / 8.76|0 / 0|0|1.38|6.15 / 24.83（24.18）|
|Run|20.62|0 / 0|0 / 0|12|3.7444|8.72 / 23.44（22.85）|

[回廊配置](../../../../dist/rules/corridor-bosses.js)经 endTurn 进入 duel，穿针、引线、牵丝、千丝戏及三段蓄力共 7 个入口，17 拍。攻击无 track，主线没有她的化身或契约。战斗卡的剪刃未单独实装，剪影按原生三拍提线动作。走跑保留源手臂和腕，步行修正腿链，按鞋底标定骨盆高度。跪倒和起身时原上肢会单帧翻转，在前后各约十帧局部过渡。待机、双手操偶表演、视线和表情沿用原版。

### 交付与边界

两档同一套 88 骨、7 张内嵌图、13 段动作和 1335 个时刻，分别为 316,843 / 134,855 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 1333 个，另加 2 个接地或握持修正时刻。两档各复核 1490 个插值姿势，鞋底最低 -0.7539 mm。详见[记录](review/README.md)与[预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_thread/blender/budget.json)。

实测十枚针尖在 17 拍的最大误差 0.0001 mm。双侧中针非命中偏差最高 659.04 mm，全部垂针最高 890.40 mm，发生在为剪影避开衣摆和袖口时。控制架保持原轨迹。提线可以交叉，按直线连接，未做线绳自碰撞或张力模拟。人偶摆动是新增的跟随动作。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/court_thread/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Thread.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
