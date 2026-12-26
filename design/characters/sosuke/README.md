# 宗介 · 长枪「裁风」

## 游戏内版本 · #304 / #387

从 `?demo=sosuke` 进入沉钟葬堂，点「演武」与白霜雪女试招。默认与低画质加载 [Sosuke-Field.glb](blender/Sosuke-Field.glb)，高画质加载 [Sosuke.glb](blender/Sosuke.glb)。两档分别与 `dist/art/cast/` 的同名文件逐字节一致。

按下方存档中的持枪正面定稿重塑脸型、眼睑、灰蓝虹膜、左侧断眉、鼻唇和下颌，按设定图校正耳廓、侧面和后脑。束发的细纹从母版烘到一张附加贴图，原有三张贴图保留。两档均在原眼眶和口鼻网格上选取环线，保留同一批顶点上的 Blink、Focus、Ease 位移。另修立领、内襟、披肩金绣、腰封、靴口和后摆。右后片内缘借用已有的 RightGusset 骨骼，给收腿让位。

补充设定只给了一侧斜面，角度也不同。眼窝、侧鼻和背面体积依然有推定。Lite 近看有些发梢棱角明显。受原有握枪姿态约束，手腕、肩肘和飘带与画稿有差异。原枪刃较窄，保留原件。美术结果交给作者看同机位原图和实际游戏画面确认。

|档位|三角面|顶点|每通道绘制|GLB 字节|几何缓冲 MiB|贴图估计 MiB|
|---|---:|---:|---:|---:|---:|---:|
|main Lite|63,459|37,733|47|4,646,156|2.22|5.67|
|本版 Lite|76,890|48,383|38|4,428,688|2.74|7.08|
|main Full|132,266|74,640|47|7,939,408|4.50|18.66|
|本版 Full|193,451|112,097|38|9,391,484|6.52|21.18|

几何为角色属性、索引和形态键数组。贴图按实际宽高、RGBA8 和 mip 链估算，未计驱动开销。实测画面、阴影和开启的倒影各绘制 38 次。Full 增加 1,452,076 字节，Lite 减少 217,468 字节。

### 播放和接触

与签名 main `add3ad3b` 比较，两档分别保留 43 个关节、逆绑定、24 段动画的 1,433 条通道、枪和手指几何、权重及原有 29 个材质参数。手部增加顶点着色。共用走跑、起停、转向和楼梯仍走 `dist/locomotion.js`。长枪 27 张牌匹配 20 段攻击、28 个主命中和 7 次收穗施术。旌歌流 01、02、08 的延后 0.11 秒伤害接续同一招。

母版、Full、Lite 各查 2,215 个采样时刻及 4,593 个攻击间隔插值。两档用游戏 Three.js 的插值重放。羽织面里、滚边及金绣与裤腿、靴筒、鞋面、鞋底等指定表面未检出三角形交叉。另以同一批关节矩阵检查立领、青衬、银边与头发、耳廓及基础脸型，未检出交叉。排除持握部位后，采样顶点至枪杆包络最小间距 Full 5.32 mm、Lite 5.72 mm。左导手在插值帧最大偏轴 2.54 mm。以共用表演骨架推算枪尖，主命中最大偏差 3.35 mm，非命中插值最大 74.80 mm。原版与本版在这 6,808 个时刻的全部关节矩阵逐字节一致。有限采样不保证任意连续时刻或所有饰件互不相交。

### 性能对照

相同的 `add3ad3b` 游戏代码、844 × 390 触控视口、Apple M4 Pro、Chromium 153.0.8010.12、ANGLE Metal、本机 HTTP 禁缓存。下表为探索三轮各 180 帧汇总，另测演武 180 帧。加载为发起至挂载三次的中位数，Full 为首次切换请求。内存为强制垃圾回收后整个页面的 JS 堆和后备存储三个读数的中位数。没有真机或移动网络数据。

|档位|加载 ms|探索 p50 / p95 ms|超过 50 ms 帧|演武 p50 / p95 ms|JS 堆 / 后备存储 MiB|
|---|---:|---:|---:|---:|---:|
|main Lite|24.3|16.7 / 16.8|0|16.7 / 16.7|34.65 / 72.04|
|本版 Lite|23.0|16.7 / 16.7|0|16.7 / 16.7|34.59 / 71.88|
|main Full|38.6|16.7 / 16.7|0|16.7 / 16.8|35.02 / 75.48|
|本版 Full|44.3|16.7 / 16.7|0|16.7 / 16.7|34.93 / 76.80|

每版各切换 20 次，旧版 1,600 个、新版 1,540 个被替换资源均调用释放。切档时两版最长帧间隔均为 133.3 ms，超过 50 ms 的间隔从 38 次增至 43 次，仍可感到停顿。演武中两档可切换，模拟 Full 请求 404 时保留 Lite。

### 本地重导

Mac 本地设计目录 `deliverables/Moonlit-387-Sosuke/` 保留母版、原稿、分轮对照、导出器和实机模拟记录。用 Blender 5.2.2 LTS 和 Node 26 在该目录运行 `node tools/rebuild.mjs Sosuke.blend export/new`，输出目录须不存在。用交付目录独立复导，两个 GLB 均与上述文件逐字节一致。只将批准的两档同步到本目录的 `blender/` 与 `dist/art/cast/`。

仓库根的复核入口为 `node prepare-character-assets.mjs --check`、`node design/characters/sosuke/check.mjs`、`node check-locomotion.mjs` 和 `node run-checks.mjs`。另测可选的 `check-character-tier-browser.mjs`，其简化场景遗漏了 atmosphere 的现用参数，导致首次加载超时。只在本地对齐该替身或加载完整城堡后，原有断言均通过。已发布角色共用的检查及接入逻辑保持原样。

## 初版制作记录

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线同机位对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/viewer.html) · [21 秒短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/motion.mp4) · [全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/Sosuke.blend) · [独立头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/Head.blend) · [近景](blender/Sosuke.glb) · [战斗](blender/Sosuke-Field.glb)

[用户指定的 JRPG 正面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/sosuke-front-jrpg.png)为造型依据。项目提示稿《03-长枪-宗介》给出 31 岁、187 cm、右手主握、回风流及「滑枪收穗」。[补绘设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/sosuke-sheet.png)的侧背、花纹和握姿是建模推断。基线 `fefc525f` 没有宗介原模型，保留本地另一版正面稿，未冒充旧版加入比较。初版交付时尚未接入游戏。

[宗介多视角（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/turn.png)

### 初版造型与编辑

独立制作瘦长下颊、眉弓、唇颏、左断眉、蓝发、裸臂、高领金绣、青衬和柳叶刃。静置网格宽约 146 mm 的脸，肩饰宽 590 mm，靴底至发尖 1.895 m，约 7.0 头身。定长枪 2.256 m，双缨分链。右手立枪，左手整理护腕，短刺后顺杆理缨。头肩文件打开默认隐去 `02 Hair`，可恢复发组。全身工程内嵌三张贴图，有 103 个部件、表情形态键和 43 根骨。时间轴初始预览为待机，取消预览范围可见 253 帧起的招牌动作、589 帧起的 Walk、657 帧起的 Run，以及 709 帧起的卡牌标记。

[原画同尺](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/front.png) · [去发与有发](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/study.png) · [握持](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/details.png) · [前手导向](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/guide.png) · [衣摆及足底](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/contact.png) · [九霄三拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/beats.png)

### 初版动作与实测

以 #153 银绫实际骨骼曲线和 #154、#156 之后的主线出牌驱动为源。两档 132,266 / 63,459 三角面，均为 24 段、2,215 个时刻。60 fps 走跑 56 / 40 帧。27 张长枪卡触发 20 段攻击、28 个命中拍，枪尖命中位置相对骨盆最大误差 3.36 mm。反扫时为绕过头肩抬高枪尾，手臂与源差异明显，前手插值离轴最多 2.55 mm。两次导出相同，原演武回归通过。没有改动正式游戏访客分支。

[源文件、修正骨骼与局限](blender/review/README.md) · [逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/frames.csv) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/hits.csv) · [回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/roundtrip.json) · [测试记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/checks.txt)

### 初版重导与复核

工具位于 `blender/tools/`，工作目录为 `design/characters/sosuke/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Sosuke.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。
