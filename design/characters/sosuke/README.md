# 宗介 · 长枪「裁风」

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线同机位对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/viewer.html) · [21 秒短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/motion.mp4) · [全身工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/Sosuke.blend) · [独立头肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/Head.blend) · [近景](blender/Sosuke.glb) · [战斗](blender/Sosuke-Field.glb)

[用户指定的 JRPG 正面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/sosuke-front-jrpg.png)为造型依据。项目提示稿《03-长枪-宗介》给出 31 岁、187 cm、右手主握、回风流及「滑枪收穗」。[补绘设定图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/sosuke-sheet.png)的侧背、花纹和握姿是建模推断。基线 `fefc525f` 没有宗介原模型，保留本地另一版正面稿，未冒充旧版加入比较。全部交付独立于游戏。

[宗介多视角（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/turn.png)

## 造型与编辑

独立制作瘦长下颊、眉弓、唇颏、左断眉、蓝发、裸臂、高领金绣、青衬和柳叶刃。静置网格宽约 146 mm 的脸，肩饰宽 590 mm，靴底至发尖 1.895 m，约 7.0 头身。定长枪 2.256 m，双缨分链。右手立枪，左手整理护腕，短刺后顺杆理缨。头肩文件打开默认隐去 `02 Hair`，可恢复发组。全身工程内嵌三张贴图，有 103 个部件、表情形态键和 43 根骨。时间轴初始预览为待机，取消预览范围可见 253 帧起的招牌动作、589 帧起的 Walk、657 帧起的 Run，以及 709 帧起的卡牌标记。

[原画同尺](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/front.png) · [去发与有发](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/study.png) · [握持](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/details.png) · [前手导向](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/guide.png) · [衣摆及足底](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/contact.png) · [九霄三拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/beats.png)

## 动作与实测

以 #153 银绫实际骨骼曲线和 #154、#156 之后的主线出牌驱动为源。两档 132,266 / 63,459 三角面，均为 24 段、2,215 个时刻。60 fps 走跑 56 / 40 帧。27 张长枪卡触发 20 段攻击、28 个命中拍，枪尖命中位置相对骨盆最大误差 3.36 mm。反扫时为绕过头肩抬高枪尾，手臂与源差异明显，前手插值离轴最多 2.55 mm。两次导出相同，原演武回归通过。没有改动正式游戏访客分支。

[源文件、修正骨骼与局限](blender/review/README.md) · [逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/frames.csv) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/hits.csv) · [回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/roundtrip.json) · [测试记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/checks.txt)

### 重导与复核

工具位于 `blender/tools/`，工作目录为 `design/characters/sosuke/blender`。环境为 Blender 5.2.2 LTS、Node 26、锁文件依赖（`npm ci`）。`bpy` 只在后台 Blender 内运行。重导读取全身工程里保存的网格、贴图、蒙皮、表情和动作曲线，保留角色原有命名、层级和片段时钟。编辑时使用已应用对象变换、每件一材质、每点至多四权重，约束或 NLA 请先烘焙。

|用途|命令|
|---|---|
|从编辑版另存双档，目标目录须为新路径|`node tools/rebuild.mjs Sosuke.blend .qa/out`|
|用新导出逐帧对照当前主线|`node tools/verify.mjs .qa/out`|
|打包完全离线的页面|`node tools/review.mjs .qa/out`|
|浏览器实测和录制，依赖 Playwright Chromium 和 FFmpeg|`node tools/browser.mjs .qa/out all`|

`npm test` 直接核对交付目录。`tools/roundtrip.py` 由全新后台 Blender 通过 `--python-exit-code 1 -P tools/roundtrip.py -- .qa/out` 导入两档。`author.mjs` 和 `master.py` 仅用来重建初稿，日常重导不回写工程。`BLENDER` 可指定可执行文件。
