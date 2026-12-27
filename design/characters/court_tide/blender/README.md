# 深海人鱼女帝 · 沧珠三叉戟

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/Tide.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/Head.blend) · [近景](Tide.glb) · [战斗](Tide-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/viewer.html) · [短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/motion.mp4) · [逐帧记录](review/README.md)

[深海人鱼女帝（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/plate.png)

### 造型与来源

月下回廊的巡逻首领。按全身设定和实装，本人左手靠近叉头，右手靠尾珠。实装双腕目标在杆轴上相隔 262 mm，设定姿势展至 489 mm。卡图为反向持戟。沧珠三叉戟、潮冠礼是工程内名称。 [设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/court_tide.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [regalia.js](../../../../dist/regalia.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

保留原模型的脸、蓝眸、鳍耳、金线护腕、贝壳胸衣、提花腰片、鳞尾、折扇形尾鳍与三叉戟。调了眉眼、鼻唇、下颊和后脑，补银珊瑚枝冠、珠坠、发髻、耳坠、胸衣金筋、腰链、成对的披袖和十指握点。戟保留原长 1.983 m，细化中尖和珊瑚枝刃，握杆半径 14.65 mm。尾腹七段转弯，双侧腰鳍各有收折骨。Display 的尾端向本人左侧展开，待机沿用右后方扬尾。保留独立眨眼、Smile、Focus，蓝色视线为贴图。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留原上身骨长和静置姿势，双腿仅作无蒙皮的银绫参考骨。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 1。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源足最低高度标定，实测尾腹。表中髋膝方向和滑移取自参考腿。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|参考足滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|0|0 / 0|0 / 82.41|0|1.3364|5.94 / 24.18（24.18）|
|Run|0|0 / 0|0 / 111.98|12|3.6259|8.54 / 22.85（22.85）|

原型由 [court](../../../../dist/rules/corridor-bosses.js) 驱动。实际触发破潮、回潮、潮生、鲸落和三段阶段技。7 次各一拍，均没有玩家武器 track，也没有对应的化身或契约牌可走 steps、combat。保留原出招、5.16 秒冠礼、伏地与起身。走跑让左手单持，左臂方向最多调 4.65°，腕随杆偏转最多 111.98°，右臂保留银绫动作。腰鳍内收，长发后扬，袖骨依出招避让杆尾。尾摆由两髋相位差驱动，尾腹跟随支撑高度，最大差 1.001 mm。

### 交付与边界

两档同一套 61 骨、8 张内嵌图、13 段动作和 1600 个时刻，分别为 269,230 / 112,694 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 1375 个，另加 225 个接地或握持修正时刻。两档各复核 1736 个插值姿势，尾腹或尾鳍最低 1 mm。详见[记录](review/README.md)与[预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/budget.json)。

命中时优先保留戟尖。受双手可达范围、披袖与鳞尾避让限制，戟轴偏角最大 19.80°，右、左腕世界位置最多偏离原模型 475.44、408.76 mm。尤其回潮不能照搬两腕。发梢和衣褶是骨骼随动，侧后方仍有重叠。尾鳍比设定图硬挺，尾腹采用滑行，没有人类足迹。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/court_tide/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Tide.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
