# 失翼园丁·蔷薇 · 缠枝花杖

## 现行运行模型（#314）

| 档位 | 完整 GLB 字节 | 三角面 | 顶点 | 图元 | 游戏文件 |
|---|---:|---:|---:|---:|---|
| Full | 21,447,016 | 398,686 | 240,257 | 30 | `Qiangwei.glb.gz.1` 和 `.2` 按序拼接后解压 |
| Lite | 4,497,244 | 49,975 | 36,390 | 29 | `Qiangwei-Field.glb` 原样加载 |

两档各有 114 根骨骼、10 张内嵌贴图、67 个动作。保留 57 段原动作，新增八个独立表情、连续表情 `Expressions` 和右手持杖展示 `Garden`。浮游庭园领主驻地不走动。演武和领主战使用双手持杖与左手支撑起身。花园助战使用原有 0、7、18 三招，末招保留原双击片段，按实战单击时序派生 `Kata_aspect_6_18_single`。命中与伤害由原战斗规则决定。

本目录只更新两档打包输入。用 `node prepare-character-assets.mjs --check` 校验运行资源，用 `node check-character-tiers.mjs` 验证双档加载、表情与鞭尖接触。可编辑母版和验收媒体保存在本机。

## 历史版本

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/Qiangwei.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/Head.blend) · [近景](Qiangwei.glb) · [战斗](Qiangwei-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/viewer.html) · [短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/motion.mp4) · [逐帧记录](review/README.md)

[失翼园丁·蔷薇（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/plate.png)

### 造型与来源

浮游庭园领主。设计原图与主线 designs 一致。展示按正面稿本人右手立杖、左手松开。卡面和 实装 都是双手，原杖轴坐标右手 −131、左手 +131 mm。保留双手施术和起身时左手拄杖。化身使用花园流派的鞭术。缠枝花杖、荆棘藤鞭、花根绽放是工程内称呼。 [设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/lord_6.png)来自 `giant-boss-art/court-22` 的《首领设定集》。原模型由 [foes.js](../../../../dist/foes.js) 和 [regalia.js](../../../../dist/regalia.js) 生成。原工程、战斗、卡图、演武和存档均未改动。

沿用原模型的五官、眼妆、玫粉长发、花冠、刺绣叶甲和花杖。重塑下颊、眼角、唇颏、后脑与颈根，追加卷发、乳白花簇、金叶、肩瓣、裙链与三层前裙。缩窄花萼，保留原腰间 19 片花瓣的开合。旧树根腿为整体可旋转的花座，没有髋膝踝。按藤条连通关系分出左右腿，分别绑定到新关节，增加五趾根须。保留花杖总长 1.732 m，收紧握区的藤条，补杖首花瓣。指尖按 14.9 mm 柄半径贴合，松手形态来自原游戏 fingers。保留招牌开花、回落起身、独立眨眼、Smile 和 Focus，瞳孔方向固定。

基线 `09f2c6ea`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

### 动作

60 fps，保留自身骨长、静置姿势和鞋型。直接按银绫 Walk 56 帧、Run 40 帧取骨骼变换，含重复端点为 57 / 41 个样本。位移比例 0.9963。骨盆水平位置与躯干、头、踝的旋转差在记录精度内为零。按源动作支撑足标定，直接追踪鞋底。

|走跑|骨盆高度差峰值 mm|大腿 / 小腿方向差 °|右 / 左手差 °|腾空帧|拟合速度 m/s|支撑滑移均值 / 峰值 mm，括号为源峰值|
|---|---:|---:|---:|---:|---:|---:|
|Walk|10.46|2.12 / 2.57|121.26 / 0|0|1.3314|6.01 / 23.99（24.18）|
|Run|11.08|0 / 0|125.56 / 0|12|3.6125|8.43 / 22.41（22.85）|

按[花园](../../../../dist/rules/incarnations.js)核实荆棘叠层、采花回血及鞭术。7 段本尊 14 拍，21 段化身外观 23 拍，另有契约及 6 张召唤牌 6 拍。16 张化身攻击牌实测走 whip 的 track、steps、combat，共 23 拍，单独保留藤鞭版。入场、契约和 4 张辅助没有武器攻击曲线。Walk 和 Run 右上臂向外让开花裙，肩到肘、肘到腕的方向差均在 12° 内，右腕按竖杖重定向。左肩、左肘、左腕保留银绫原方向。支撑高度由根趾标定，步行落脚时修正双侧髋和膝，跑步保留 12 帧腾空。

### 交付与边界

两档同一套 108 骨、7 张内嵌图、57 段动作和 5134 个时刻，分别为 386,358 / 160,795 三角面。自动回读核对全部动作和权重，检查两档动画通道逐字节一致，重导两次哈希一致。原时刻 3927 个，另加 1207 个接地或握持修正时刻。两档各复核 6481 个插值姿势，鞋底最低 -0.7259 mm。详见[记录](review/README.md)与[预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/budget.json)。

右手握杖的 Walk 和 Run 与银绫空手朝向最多差 125.56°。短鞭柄有绕轴翻腕调整，报告同时保留手掌旋转和柄轴夹角。为不让起鞭的末节穿过发冠，生根第 8 帧鞭梢改道约 694 mm。原版浇灌等在切换姿势时跳变，平滑后最大杖头偏移 805.15 mm，伏地拄杖最大约 292 mm。树根不模拟扎入地面，花裙与发束随骨骼运动，极端回身仍可能局部叠压。

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/lord_6/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Qiangwei.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。

初稿重建先执行 `node tools/surface.mjs .qa/surfaces` 从原着色器取样，再执行 `node tools/author.mjs .qa/input .qa/surfaces`。后台 Blender 参数为 `-b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/master.py -- .qa/input .qa/master`。使用空的输出目录。
