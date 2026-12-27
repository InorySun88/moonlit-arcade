# 弥生与逆砂　·　Blender 制作版

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/Yayoi.blend) · [独立头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/Head.blend) · [近景 GLB](Yayoi.glb) · [战斗 GLB](Yayoi-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/viewer.html) · [60 fps 短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/motion.mp4) · [原版](../README.md)

[弥生的正、斜、侧、背四视图（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/turn.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/turn.png)

## #305 · 弥生的游戏模型

游戏入口为 `/?demo=yayoi`。流畅和均衡使用 `Yayoi-Field.glb`，电影使用 `Yayoi.glb`。下表以 `5fe05623` 为基准，绘制次数取游戏主画面中弥生本人的一次渲染。开启投影及倒影时，各自也从 44 次降为 32 次。

| 档位 | 三角面 | 顶点 | 绘制次数 | GLB 字节 | 面部三角面 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Lite | 99,429 → 87,296 | 66,718 → 60,585 | 44 → 32 | 6,813,088 → 5,737,100 | 13,563 |
| Full | 224,418 → 208,134 | 140,080 → 132,066 | 44 → 32 | 12,221,612 → 11,056,836 | 30,161 |

按原持杖定稿、三视图和 E01 平静、E03 专注校正下颌、眼距、眼窝、鼻唇侧影与刘海。将睫线贴回眼皮的睁闭位置，保留 `Blink / Crease / Smile / Read`。发束向耳侧内收，两档提高黄铜刻度夹的保留比例。三张内嵌贴图、材质参数、逆砂和手部网格、94 根骨骼与 25 段动作采样均与基准一致。走跑和上下楼继续由 [共用步态](../../../../dist/locomotion.js) 驱动。

在本机 #305 设计工作区中，`r5/Yayoi.blend` 与 `r5/Head.blend` 为本轮另存的全身及头肩，原件和参考图保留。用 Blender 5.2.2 后台执行本轮 `tools/read.py` 读取全身工程与脸部自定义法线，再用 `node tools/pack.mjs <读取目录> <空导出目录>` 导出两档。按部件减少内衬、衣袖和靴面等非面部网格，保留刘海末端及靴带。衣饰按同材质合批，形态键和武器分开处理，相同动画数据共用访问器。把批准导出和 `dist/art/cast/` 的同名文件同步后，由 `node prepare-character-assets.mjs --check` 核对。以下归档工程、离线预览与重导记录对应改动前版本。

## 历史版本的参照和编辑

按[持杖定稿](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/yayoi-front.png)、[三视与配件](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/yayoi-sheet.png)、[武器研究](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/studies/w01-astrolabe.png)及[原母模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/model/Yayoi.glb)制作。星盘匠，24 岁，152 cm。本人左眉上是刻度夹，左腰挂钥匙。右手包住直径 25.2 mm 的握柄，握心离杖底 1 m，杖全长 1.45 m。左手拨动外环与游星。

- 保留旧模型 112 件的拓扑、UV、三张原贴图、五指形态键、服装金线和星盘铸件。修了下颊、眼窝、鼻唇、颅顶、后枕和颈肩，重排刘海、发色、褶领与披肩，新增独立细发束。原 27 根骨、6 个刚性节点和新根骨、60 根分区裙骨共 94 根。外裙、里衬和金线共享权重。
- 工程内嵌贴图。时间轴按标记分段，1 帧待机，398 帧拨环校星，795 帧步行，863 帧跑步，915 帧起为攻击。默认预览区间循环待机。头肩文件保留表情形态键，可单独打开 `02 Hair`。见[去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/study.png)、[右手与颈肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/details.png)和[左指校星](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/guide.png)。
- 两档共享骨架、形态和动作，近景 224,418、战斗 99,429 三角面。离线页可切原画、原版、两档及银绫，支持逐帧、慢放、命中定位、轨迹和局部取景。原版的待机与校星直接播放旧片段。旧稿没有走跑或攻击片段，这些视图使用原网格配新版同名骨姿，缺少新增的裙摆控制。旧版[独立演武](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/demo.html)和所有原件均留存。

## 动作与复验

基线 `fefc525f`。#153 的 [Yinling-Field.glb](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb) 与 [运行资源](../../../../dist/art/yinling/Yinling-Field.glb) 逐字节一致。沿用 [#153 的工程与导出组织](../../yinling/README.md)，从 #154、#156 追到当前 [kata](../../../../dist/kata.js)、[演武触发](../../../../dist/duel.js)、[驱动骨](../../../../dist/yinling.js)、[显示骨](../../../../dist/yinling-model.js)和[出手时钟](../../../../dist/strikes.js)。

- 按 60 Hz 直采 [Walk](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/walk.png) 56 帧和 [Run](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/run.png) 40 帧，另存闭环端点。以原骨长校正静置轴，骨盆位移按腿长比 0.874091 缩放。骨盆水平误差 ≤0.001 mm，躯干、头、肩肘方向、足踝误差 <0.001°。保留 12 个双脚腾空采样。鞋底配准带来的骨盆高度差峰值为 5.65 / 18.16 mm。仅步行着地前后微调两腿大腿和小腿，最大 5.15° / 6.37°。右腕前倾提杖，发束、披肩、钥匙和裙摆随动。原版两个 6.4 秒片段逐骨复查。
- 实打时轮、炼星、万象 27 张牌，经 `practice → cues → track → steps → combat({kata})`，无 guest 或旧演练回退。15 段秘械、6 段[万象借势](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/prism.png)，共 31 拍。借刀、弓、枪、双刃、锤、鞭的动作各按实际武器族采样，弥生只握逆砂。摆钟、怀表、静海瓶、金箔、琉璃杯、剑影只触发 `magic`，没有相应的武器攻击片段。

- 攻击沿用主线根位移、旋身、腿、脊柱和分数帧命中时钟。右臂按原发射轴与星核目标避开头发和裙摆，保留杖尾长度。左手从需要第二持握的源动作中脱离，前臂分担转腕，三环随出手转动。落点采用中性平视与固定靶，不模拟实时目标修正、弹道伤害、卡牌特效或敌方受击。
- 两档各 2,188 个采样，另查 2,203 个帧间时刻（每段中点，快速转腕及杖杆贴近时另取四分点）。星核对齐按骨盆相对坐标与腿长比计算，23 个秘械命中拍最大差 71.8 mm，蓄力等全段最大 179.0 mm。六个借势动作只有步法、出手节奏和躯干可直接比较。原武器轨迹与长杖不等长，左腕相对源腕最多错开 514 mm，右腕 485 mm。右腕局部相邻采样最大转角 53.46°，快速侧挥仍急。
- 右手指腹到握柄半径偏差 ≤0.118 mm。触环 ≤0.080 mm，校星 ≤0.029 mm。支撑鞋底高度差 ≤0.001 mm。按每脚支撑段估速，步行和跑步前后滑动残差峰值为 21.02 / 19.92 mm 每帧，银绫源为 24.18 / 22.85 mm。由靴子滚动和变速共同构成。[近景与战斗档](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/front.png)中衣发、杖、手、腿采用蒙皮顶点和包络抽查，近景帧间杖杆到衣身最小 1.90 mm，腿到裙里 4.50 mm，左手到胸腰包络至少 28.94 mm。抽查不能排除所有褶缝和极端插值穿插。
- 背景 Blender 两次重导得到相同校验值，回读两档均有 25 个动作、94 骨与三张贴图。Chromium 断网桌面及横屏、原演武入口、角色切换、返回、走跑输入、存档检查均通过。旧版 27 牌测试自身记 26 次命中，两种口径分别保留。

[七连击](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/beats.png) · [同拍对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/impact.png) · [足底](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/contact.png) · [逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/frames.csv) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/hits.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/interpolation.csv) · [来源与极值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/validation.json) · [回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/roundtrip.json) · [实测日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/review/checks.txt) · [面数与校验值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yayoi/blender/budget.json)

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/yayoi/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Yayoi.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。
