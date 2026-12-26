# 椿　/　返棘

## #303　当前游戏导出

以主线 `5fe05623` 实际加载的两档模型为基准。制作参考是[获批持鞭正面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/tsubaki-front.png)、[三视图与表情稿](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/tsubaki-sheet.jpg)，尤其是平静 E01 和侧面 V02。沿用椿原有 Sculta 网格、贴图与许可，在 Blender 5.2.2 母版副本上收窄眼距与唇线，微提外眼角和唇角，调整鼻尖、唇峰、下颌、偏分发际与鬓发的衔接。眨眼和睫毛随基形一起移动。保留左低髻、白山茶、右耳金滴和返棘。

按相同材质合批，保持 89 个原分件名及对应材质，表情与武器分开打包。按字节复用完全相同的动画采样。Lite 主要精简内衬、靴饰、腰结与鞭身编纹，保护金箍定位点、手指、落脚和脸部。Full 在头发与山茶花上增加细节。两档均沿用 29 个材质、9 张原贴图、269 骨与 25 段原动画。游戏仍由 `dist/locomotion.js` 驱动走跑和楼梯。

|游戏加载结果|Full 主线 → 本次|Lite 主线 → 本次|
|---|---:|---:|
|三角面（其中脸部）|268,523 → 273,671（30,731 → 30,731）|121,556 → 98,023（13,820 → 13,819）|
|顶点|150,424 → 153,304|70,871 → 58,329|
|椿的绘制调用，主画面 / 倒影 / 投影|55 / 55 / 55 → 36 / 36 / 36|55 / 55 / 55 → 36 / 36 / 36|
|模型下载，字节|22,679,099 → 18,510,959（gzip 两段）|24,471,408 → 18,900,796（单 GLB）|
|9 张颜色贴图，RGBA8 含 mip 估算|50.66 MiB 不变|13.67 MiB 不变|

模型数据不含共用场景、回退骨架、驱动分配与渲染目标。

Mac mini M4 Pro、macOS 26.6.2、Chromium 153.0.8010.12、ANGLE Metal。游戏 `?demo=tsubaki` 同一站姿镜头，触控模拟 844 × 390、DPR 1，均衡用 Lite，电影用 Full。每组启动三个全新浏览器进程，每轮预热 35 帧、GC 后再等 5 帧，记录 240 个帧间隔。每组汇总 720 个间隔，p50 / p95 均为 16.7 / 16.7 ms，超过 50 ms 的间隔均为 0 次。此处只测稳定站姿，不含切换时刻，未测手机真机。

|同一场景实测，三轮中位数|Full 主线 → 本次|Lite 主线 → 本次|
|---|---:|---:|
|本机首个模型请求到游戏就绪并挂载，ms|557.8 → 517.3|451.7 → 436.7|
|整页 JS 堆采样峰值，MiB|222.17 → 183.63|157.62 → 152.27|

游戏场景在改动前后各换档 8 次，新版每次卸载旧档 36 个几何体、29 个材质、9 个纹理并关闭 9 张位图。共用步态回归两档楼梯最大下陷 0.90 cm。桌面与触屏模拟均从新游戏经牌组进入演武，验证椿、银绫、椿的切换、出招与退出。专用试演三流派各 9 招通过，存档未变。

原图、编辑工程与对照页仅在 Mac mini 的 `E5_Eclips/outputs/issue303-5fe05623/`。本次母版为 `v4/Tsubaki.blend`，配套读取与导出程序位于 `source/tools/`。从 `source/` 运行 `node tools/rebuild.mjs ../v4/Tsubaki.blend <新输出目录>` 可重建双档，仍使用后台 Blender。打包沿用 `prepare-character-assets.mjs`，只同步椿的两个输入和三个运行输出。

在游戏仓库根目录运行 `node design/characters/tsubaki/blender/check-revision.mjs <基准目录>`，基准目录为保存了原版两档未压缩 GLB 的 `baseline/`。校验读取实际发布的三个文件，逐通道核对 10,769 条动画的目标与采样，并核对骨架、表情名、手指、鞭柄金箍、分件材质与嵌入贴图。相机原帧及游戏入口记录见本机 `review/index.html`。下文保留旧版的原始制作记录和历史数据。

## 原版制作归档

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/Tsubaki.blend) · [头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/Head.blend) · [近景](Tsubaki.glb) · [战斗](Tsubaki-Field.glb) · [离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/viewer.html) · [26 秒短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/motion.mp4) · [原版](../README.md)

[椿的四面（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/turn.png)

按[批准正面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/tsubaki-front.png)、[设定](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/tsubaki-sheet.jpg)与 [22 张研究图](https://github.com/InorySun88/moonlit-arcade/tree/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/studies)核对。28 岁、171 厘米，连跟与发顶约 179 厘米。沿用[原网格](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/Tsubaki.glb)、UV、九张内嵌贴图、酒红交襟与 v6 鞭具。重塑眉眼、唇颏、颅顶到耳颈的衔接。头深 18.70 → 19.17 厘米，颏上 3.4 厘米处下颊宽 9.82 → 10.25 厘米。左鬓白山茶、左低髻，右耳坠与右胯开口鞭扣。通身工程保留裙片、衬里、金边和 84 个裙摆控制点。左右按椿本人。

[面部与去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/study.png) · [头肩与握柄](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/details.png) · [右手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/hold.png) · [左掌](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/guide.png) · [归掌](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/gesture.png) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/beats.png)

双击离线页即可拖转、慢放、逐帧、跳到命中拍或看白梢路径。原版栏的待机和「一圈归掌」读原动画，其余为原网格挂新版姿势。银绫栏走跑读源 GLB，出招执行主线，招牌动作时显示她的待机。六张无鞭击的卡保留灰项。

### 动作与差异

基线 `fefc525f`。[#153 的工程及导出说明](../../yinling/README.md)、[银绫战斗源](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)与[运行资源](../../../../dist/art/yinling/Yinling-Field.glb)已核对，两份 GLB 逐字节一致。#154、#156 后复查了当前 [kata](../../../../dist/kata.js)、[出招分支](../../../../dist/duel.js)、[骨骼驱动](../../../../dist/yinling.js)、[运行模型](../../../../dist/yinling-model.js)和[击中时钟](../../../../dist/strikes.js)。

- 保留椿的静置骨长、5 秒待机、7.2 秒归掌与眼部表情。回读原动作的关节偏差 ≤ 0.0005 毫米，表情差为零。走跑逐帧用银绫 60 fps 曲线，位移按腿长乘 0.99053。骨盆水平、躯干、头颈与踝姿保留，骨盆高按鞋底补偿。带跟靴落脚调整大腿与膝，肩肘避开衣摆，右腕压直柄、左腕托双圈，髻与坠饰跟随。
- 由演武实牌结算后执行 `cues → track → steps → combat`，核对[武装](../../../../dist/armory.js)与[鞭身](../../../../dist/magic.js)。荆棘、回环、惊雷各 9 张牌，各有 7 段鞭招，共 8、14、8 拍。花墙、刺蔓、贝壳、落锚、静电、断弦没有武器轨道。未走 guest、旧排练或 sharedCombat。
- 返棘全长 3.810 米，主线常态直线参数 1.89 米。右小指外花苞，虎口出鞭，握心到出口 132.4 毫米。Lash0–2 挂右手，Lash3–160 加鞭身插值键。左手收回两圈，象牙白梢在外。固定靶高 1.17 米、前方 2.9 米，30 拍白梢误差 ≤ 0.0003 毫米，命中时肩肘方向差 < 0.001°。离靶时改动明显，托圈和避让使左前臂方向最大偏 132.57°、左腕位移 377.24 毫米，收鞭白梢与主线最大差 2.219 米。右、左腕相邻采样最大 36.13°、34.61°。

|60 fps|帧长|骨盆竖向修正上限|大腿 / 小腿方向差|肩 / 肘方向差|支撑踝估算水平位移均值上限 / 峰值|
|---|---:|---:|---:|---:|---:|
|[走](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/walk.png)|56|23.48 mm|12.54° / 14.40°|9.66° / 9.49°|6.10 / 23.91 mm|
|[跑](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/run.png)|40|22.39 mm|0° / 0°|13.49° / 12.05°|8.65 / 23.01 mm|

源支撑踝峰值为 24.18 / 22.85 毫米，仍有滑移。支撑底高误差 ≤ 0.0001 毫米，跑步双脚离地超过 1 厘米共 12 个采样（含闭环）。两档 268,523 / 121,556 三角面，269 骨、89 件、25 段动画，动作键一致。两次重导哈希相同，glTF 零错误、零警告，Blender 回读 80 个姿势探针最大偏差 0.013 毫米。

2,104 个时刻与 15,869 个追加采样中，鞭身自距余量 ≥ 1.86 毫米、地面 ≥ 14.95 毫米、花苞至袖口 ≥ 0.92 毫米。五指相对 13 毫米柄半径最大差 0.522 毫米，左掌接触压入约 0.38 毫米。弹性长度误差峰值 48.58 毫米（1.28%）。以蒙皮表面、线段、近似体和离散时间检查，未覆盖任意靶距以及全部布料连续碰撞。原演武桌面、触控各跑 1,430 攻击帧、27 次接触，两档存档未变。

[足底](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/contact.png) · [逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/frames.csv) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/hits.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/interpolation.csv) · [来源与极值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/validation.json) · [回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/roundtrip.json) · [实测日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/review/checks.txt) · [导出预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/blender/budget.json)

### 重导与复核

工具位于 `./tools/`，工作目录为 `design/characters/tsubaki/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Tsubaki.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。
