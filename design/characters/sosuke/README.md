# 宗介 · 长枪「裁风」

## 游戏内版本 · 裁风与岚枪四式

从 `?demo=sosuke` 进入沉钟葬堂，点「演武」与白霜雪女试招。默认与低画质加载 [Sosuke-Field.glb](blender/Sosuke-Field.glb)，高画质加载 [Sosuke.glb](blender/Sosuke.glb)。两档分别与 `dist/art/cast/` 的同名文件逐字节一致。

宗介在演武的角色选择面板可播放「岚枪四式 · 奥义」。全长 11 秒，四次受击对应从 0 起算的第 131、156、183 和 269 帧（每秒 30 帧）。演出作用于场上对手，可跳过，不出牌也不结算伤害。关闭动态镜头时采用固定机位。

蓄力、横扫、贯刺与终结爆发使用蓝色粒子，枪尖和命中中心保留蓝白高光。仅在点按演出按钮后加载 `art/sosuke-gale.bin`。44 个事件中有 42 个生成可见粒子，另有一个空发射事件和一个遮罩事件。走跑和普通攻击不加载大招。演出结束、跳过或退出时释放特效资源并还原镜头。

双档沿用各自第 19 稿的面部、眼睛、耳朵、表情和贴图。其余网格减面并合批。48 个关节以水平 T 形绑定，左右手各有握点，裁风沿枪轴滑动。行走、跑步、起停、转向和楼梯继续使用共用步态，右手持枪。25 段动画包括原有 24 段与新增的演出。

|档位|三角面|其中面部及耳部|顶点|网格|模型字节|
|---|---:|---:|---:|---:|---:|
|Lite|26,602|17,626|17,636|18|2,856,048|
|Full|64,902|49,396|38,599|18|5,221,132|

在仓库根目录运行 `node design/characters/sosuke/check.mjs` 可核对绑定、双档动画轨道、演出分镜、特效挂点与长枪 27 张牌的命中时序。

## 历史版本 · #304 / #387

按下方持枪正面定稿塑造面部，以补充设定推定侧面和后脑。保留左断眉、灰蓝眼、蓝黑偏分、青色立领与裁风。第 15 稿已调整衣领、披肩、腰封、后摆与靴口。第 16 至 19 稿依次拆分额前发束、调整发梢与外眼角的间距、修整鬓发和碎亮点、收细唇线与反光，同时重塑鼻翼、面颊和下唇的明暗过渡。

与第 15 稿比较，双档各有 6 个头部网格和 1 张发束贴图发生变化。其余 32 个网格、31 个材质参数组和 3 张原有贴图不变。保留 Blink、Focus、Ease 表情。定稿只有单侧斜面可供参考，游戏中发梢有分离、鼻侧比画稿柔，近看唇线偏平，Lite 发梢和颌缘略有棱角。原枪刃较窄，手腕、肩肘和飘带受既有握姿约束，与画稿有差异。

|档位|三角面|顶点|每通道绘制|GLB 字节|几何数组 MiB|贴图估计 MiB|
|---|---:|---:|---:|---:|---:|---:|
|main Lite|63,459|37,733|47|4,646,156|2.22|5.67|
|第 15 稿 Lite|76,890|48,383|38|4,428,688|2.74|7.08|
|第 19 稿 Lite|77,523|48,825|38|4,453,080|2.76|7.08|
|main Full|132,266|74,640|47|7,939,408|4.50|18.66|
|第 15 稿 Full|193,451|112,097|38|9,391,484|6.52|21.18|
|第 19 稿 Full|194,961|113,048|38|9,444,040|6.56|21.18|

画面、投影和启用的倒影按通道分别计数。几何包括属性、索引和形态键数组。贴图按 RGBA8 和 mip 链估算，未计驱动开销。相对签名主线 `dc8e36ed`，Lite 减少 193,076 字节，Full 增加 1,504,632 字节。相对第 15 稿分别增加 24,392 和 52,556 字节。

### 播放和接触

两档各保留主线的 43 个关节及逆绑定、24 段动画的 1,433 条通道、枪和手部几何与蒙皮。手部保留第 15 稿的顶点着色。走跑、起停、转向和楼梯走 `dist/locomotion.js`。长枪 27 张牌匹配 20 段攻击、28 次主命中、7 次收穗施术。旌歌流 01、02、08 在 0.11 秒后的追击接续同一招。

2,215 个采样与 4,593 个攻击插值时刻，双档在 Three.js 中重放的关节矩阵与原版逐字节一致。左导手最大偏轴 2.54 mm。以共用表演骨架推算枪尖，主命中最大偏差 3.35 mm，非命中插值最大 74.80 mm。完整城堡实走和演武可切档，模拟 Full 请求 404 时保留 Lite，隐藏或替换后未保留该角色的网格。

同一批 6,808 个时刻包含 1,215 组不同表情权重。母版和两档的 7 段前发末端与脸、眼的指定表面未检出交叉。立领与头发、耳廓、基础脸型，以及羽织面里、滚边、金绣与裤腿、靴鞋的指定表面也未检出交叉。检查范围不包含发根、全部饰件和采样间的连续时间。

### 性能对照

同一份 `dc8e36ed` 游戏代码，Apple M4 Pro、Chromium 153.0.8010.12、ANGLE Metal、本机 HTTP 禁缓存、844 × 390 触控模拟。每版探索和演武各三轮，轮换顺序，每轮每档 180 帧。探索首次请求至挂载和强制 GC 后全页内存取三轮中位数。稳定采样的最长帧间隔为 16.8 ms。

|档位|探索加载 ms|探索 p50 / p95 ms|演武 p50 / p95 ms|JS 堆 / 后备存储 MiB|
|---|---:|---:|---:|---:|
|main Lite|26.3|16.7 / 16.7|16.7 / 16.8|35.05 / 72.12|
|第 15 稿 Lite|31.8|16.7 / 16.8|16.7 / 16.7|34.98 / 71.95|
|第 19 稿 Lite|21.8|16.7 / 16.8|16.7 / 16.7|34.99 / 71.97|
|main Full|36.9|16.7 / 16.8|16.7 / 16.7|35.41 / 75.56|
|第 15 稿 Full|52.5|16.7 / 16.7|16.7 / 16.7|35.33 / 76.88|
|第 19 稿 Full|34.3|16.7 / 16.8|16.7 / 16.7|35.31 / 76.92|

另测每版 60 次切档，探索和演武各 30 次。逐次独立记录动画帧时间戳，结束后取消本次回调，避免快速换档时重复计数。第 15 稿原报告 20 次切换峰值 133.3 ms，旧计数可能包含重复回调，超时次数不能直接横比。

|版本|切档最长帧间隔 ms|出现超过 50 ms 间隔的切换|超过 50 ms 的间隔|释放对象|
|---|---:|---:|---:|---:|
|main|133.3|37 / 60|37|4,800 / 4,800|
|第 15 稿|150.0|48 / 60|48|4,620 / 4,620|
|第 19 稿|133.4|41 / 60|42|4,620 / 4,620|

第 19 稿从发起切换到观察到新档挂载中位数为 126.5 ms，最慢 286.6 ms。切档仍有停顿，未证实提速，未测手机真机、移动网络或 Safari。

### 本地材料和验证

Mac 的 `deliverables/Moonlit-387-Sosuke-Dot/index.html` 保留原画、各轮母版、同机位对照、两档 GLB 回读、真实城堡画布和操作录像。使用 Blender 5.2.2 LTS 与 Node 26，交付目录内的 `node tools/rebuild.mjs Sosuke.blend export/new` 可导出到新目录。用随附打包工具重新打包第 19 稿导出数据，两档均与实际运行文件逐字节一致。

仓库复核入口为 `node prepare-character-assets.mjs --check`、`node design/characters/sosuke/check.mjs`、`node check-locomotion.mjs` 和 `node run-checks.mjs`。第 15 稿另测的可选浏览器脚本曾因简化场景缺失 atmosphere 参数而超时，本轮用完整城堡验证画质、演武和降档回退。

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
