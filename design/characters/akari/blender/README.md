# 朱里与朝凪、夕凪　·　Blender 制作版

## 当前游戏导出 · #302

在 `?demo=akari` 中，流畅和均衡加载 [Akari-Field.glb](Akari-Field.glb)，电影加载 [Akari.glb](Akari.glb)。原有 `akari.bin` 仍承担加载过渡和备用骨架。主线基准为 `5fe05623`。

| 档位 | 顶点 | 三角面 | 其中脸部 | 单遍绘制 | 文件字节 |
|---|---:|---:|---:|---:|---:|
| Lite | 73,951 | 120,398 | 20,515 | 36 | 9,486,424 |
| Full | 177,533 | 305,392 | 43,675 | 36 | 17,325,552 |

根据下方持武正稿、右侧视图和 E01、E02 调整眉弓眼睑、鼻唇、下颌、黑瓷扣及额发。嘴缝与右虎牙随原脸部网格插值，保留 Blink、Smirk。收拢挥刀经过的外层发尾。两档均保留 108 个具名部件、原 25 种材质、6 张贴图、97 根骨和 41 段动作。

本机制作记录在 `outputs/issue302-5fe05623/`。使用后台 Blender 5.2.2 从原工程另存 `work/v4/Akari.blend` 与 `Head.blend`。由 `work/tools/read.py` 读取蒙皮、UV 和动作，`work/footprint.py` 保留每只靴下部凸包的 675 个顶点，`work/tools/pack.mjs` 锁住五官与额发细节，精简鞋饰及衣料，合批同材质服装并共享字节相同的动画数据。输出与 `dist/art/cast/` 中同名文件逐字节一致。用 `node prepare-character-assets.mjs --check`、`node check-akari.mjs`、`node check-locomotion.mjs` 和 `node run-checks.mjs` 复核。工程、对照图与 `review.html` 保留在本机。

## 历史版本与原画来源

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/Akari.blend) · [独立头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/Head.blend) · [近景](Akari.glb) · [战斗](Akari-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/viewer.html) · [动作短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/motion.mp4) · [原版](../README.md)

[朱里四视图（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/turn.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/turn.png)

## 造型与编辑

按[持武正稿](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/akari-front.png)、[设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/akari-sheet.png)、[E02 眉眼](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/studies/e02-calm.png)、[E01 笑意](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/studies/e01-grin.png)与 [W01 双刀](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/studies/w01-nagi.png)重做。朱里 25 岁、162 cm。本人右耳黑瓷扣，左鬓过颊，露左锁骨。右手高持暖金朝凪，左手低持冷银夕凪。两刀从小指侧伸出，握点至尖 36.2 cm，总长 42.58 cm。

- 保留[原母模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/model/Akari.glb)的 105 件、6 张贴图、UV、十指与表情形态键和 [Sculta](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/model/Akari.sculta) 铸件。重塑眉眼、下颊、唇颏、耳颈、锁骨与颅骨，新增随笑容变化的嘴缝、右虎牙和铜发束。重排双层燕尾，里布和金线同权重。共 108 件、原 34 骨、双刀枢轴、根骨与 60 根衣摆控制骨。近景 314,936、战斗 157,031 三角面。
- 贴图内嵌。时间轴第 1、313、541、609、661 帧依次开始待机、合蝶、步行、跑步和攻击，预览区间默认循环待机。头肩文件保留形态键，`02 Hair` 可单独显示。见[面部与灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/study.png)、[头肩与握点](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/details.png)、[左手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/guide.png)和[合蝶](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/gesture.png)。
- [对照页](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/viewer.html)可断网同步查看原画、旧版、双档和银绫，支持慢放、逐帧、命中定位、灰模与双刀轨迹。旧版待机和合蝶直接播放原片段，其他动作由旧网格套新版同名骨姿，缺少新增的衣摆骨。银绫没有同名招牌，互动栏显示其待机。原版[交互页](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/model/viewer.html)及正式游戏未改。

## 来源与动作

基线 `fefc525f`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

- [步行](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/walk.png) 56 帧、[跑步](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/run.png) 40 帧，60 fps 外加循环端点。逐帧采样 Walk / Run 骨曲线，保留静置骨长，骨盆相对位移按腿长乘 0.983247。头、颈、胸、脊柱、骨盆旋转与踝方向误差小于 0.001°。按靴底登记的骨盆高度修正峰值为 8.13 / 23.23 mm，步行支撑转换的髋、膝方向最多改 5.16°、6.37°。跑步有 12 个双足离地采样。
- 按[原逻辑](../../../../dist/akari.js)在走跑时[收双刀](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/sheath.png)、松开五指。对袖口和刀柄做距离测试，只在接近时外展上臂，前臂随动并还原手的世界方向。步行右、左上臂最多改 9.10°、10.52°，跑步 3.06°、5.04°。每侧支撑段估速后，前后滑动残差峰值为 23.65 / 22.33 mm 每帧，银绫源为 24.18 / 22.85 mm。速度变化和鞋底滚动均计入。
- 日影、绯蝶、月影共 31 个牌位，种子 178，按 [practice](../../../../dist/practice.js) 实际打牌，经非 guest 的 cues → track → steps → combat(kata) 采样。按银绫演武测试的远距 2.9 m 起步。27 段双刀 87 拍，另有「万灯」借锤 5 段 11 拍、借大剑 5 段 7 拍。借势沿用步法、转体和节拍，两把反握刀分别适配双手，无法复刻重武器的长度与双手同柄。祭晨、金篱、蓄阳、映轮、祭暮无武器轨道。未接回正式 guest 分支。
- 依据真实柄位重算双臂，锁骨只在伸手时前送，前臂分配转腕。急转处加密采样。[蝶阵](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/cross.png)交叉与万灯借锤处绕刃轴收翼。[曜石](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/flip.png)保留腾空翻身，落地才做支撑高度登记。后发、两鬓、衣摆、穗、肘褶各自跟随。

## 导出验证

- 两档逐通道一致。3,790 个采样时刻，7,223 个帧间位置。双刀原生 87 拍按交替主手，以各自骨盆为基准按腿长换算，出手刀尖距离差最大 82.41 mm。两刀握点到刀尖均比银绫的 54 cm 短 17.8 cm。含收势的全段刀尖差最大 213.34 mm，直接世界坐标最大 262.49 mm。`rightLengthMm`、`leftLengthMm` 另按朱里刀长截取源轴。借势段副腕与重武器握点相差可达 463 mm，左腕相邻采样最大转角 62.52°，仍较急。根运动偏差 ≤0.002 mm。
- 十指到柄面 0.17–0.207 mm，小指至镡至少 4.7 mm。合蝶第 90 帧，双镡正面中心和高度对齐，前后差 198 mm。待机与合蝶的原骨姿、形态权重已回测。双足支撑高度差 ≤0.001 mm，收刀的帧间刀尖偏移 ≤1.37 mm。蒙皮抽样下刀刃至衣身包络 ≥10.26 mm，刀镡至袖等 ≥1.02 mm，腿至衣摆 ≥5.69 mm，衣摆至鞘 ≥3.07 mm。刀镡按椭圆和实际翼片凸包测，袖口、发丝与细褶仍可能在未采样处相交。
- 两次从全身工程重导校验值相同，后台 Blender 回读两档各 41 个动作、97 根骨、6 张贴图。离线 Chromium 桌面与横屏、旧预览器、原角色控制与三流派、双刀一级、演武角色切换和存档回归通过。短片为 1,238 帧、20.63 秒。

[正稿与双档](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/front.png) · [蝶葬首中末拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/beats.png) · [同拍轨迹](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/impact.png) · [足底](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/contact.png) · [逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/frames.csv) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/hits.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/interpolation.csv) · [来源与极值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/validation.json) · [回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/roundtrip.json) · [实测日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/review/checks.txt) · [导出预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/akari/blender/budget.json)

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/akari/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Akari.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。
