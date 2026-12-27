# 八重 · 晚钟

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

《月蚀迷城》战锤使。34 岁，173 cm。以[持锤正面立绘](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/yae-front.png)定姿态、脸型和配色，用[整张设定稿](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/yae-sheet.png)和[分件图](https://github.com/InorySun88/moonlit-arcade/tree/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies)校对侧背轮廓、交襟、单袖和锤首。左右按八重本人计算。

[可编辑工程](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/Yae.blend) · [近景 GLB](Yae.glb) · [网页 GLB](Yae-Web.glb) · [离线对照查看器](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/viewer.html) · [轻量离线页](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/web.html)

[近景动作审片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Yae.mp4) · [网页动作审片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Yae-Web.mp4) · [全身原尺寸](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Yae.png) · [面容原尺寸](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Portrait.png)

[八重正面立绘与 Cycles 同姿对照（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Comparison.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Comparison.png)

## 模型

[三视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Views.jpg) · [眉眼与浅笑](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Details.jpg) · [银杏与刺绣](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Ornaments.jpg) · [晚钟与靴饰](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Hammer.jpg) · [肩颈与腋下](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Shoulders.jpg) · [手腕、肘膝和握柄](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Joints.jpg) · [隐藏袖辫的左肩与左肘](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Left.jpg)

母版用 Blender 5.2.2 LTS 保存，内含 235 个可编辑角色和武器网格、55 根骨骼、148 个形态键（不计 Basis）、7 张内置贴图、正交相机和 Cycles 摄影棚。原始网格有 840,865 个面，837,433 个是四边形。应用细分后含锤 2,829,512 个三角面。打开时停在第 1 帧，预览区为 1–301。整条时间线在 60 fps 下采样，动画标记指向各段首帧。工程内置中文文本「八重 · 动作与检查」。

颈部、锁骨、两侧肩窝、手臂和十指共用一张连续网格。肩带随抬臂滑动，外展、前伸、上举和深屈肘分别有修形。前臂分段传递握柄旋转。蜜栗发由分层发束、碎发和三股侧辫组成。两串朱穗、耳坠、袖里、裙褶、翻出的衬边和银杏绣线都有独立几何。头发、单袖和曳裾的摆动已写入动画。

沿用[旧版八重](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/Yae.glb)的贴图、部分锤身零件和[握持、表情及步态逻辑](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/motion.mjs)。另做面部、上身与四肢、造型发束、服装和配饰。晚钟保留 41.4 cm 宽的平砧与 119 cm 的柄尾高度，重做两端砧面、木柄、铜框斜切面、暗色钟膛、追花和活动铜舌。招式参照[演武](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/rehearsal.mjs)及[游戏攻击节拍](../../../../dist/strikes.js)，单独编排锤首路径、换握、落脚和回架。未接入游戏运行时。

## 两档交付

[同机位比较旧版和新模型](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Levels.jpg) · [网页金线、腰饰与握持](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Web.jpg) · [几何及贴图用量](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/budget.json)

| 规格 | 含锤三角面 | 其中晚钟 | 绘制组 | 贴图总像素 | GLB 大小 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 近景 | 688,075 | 27,880 | 25 | 10,274,904 | 35.85 MiB |
| 网页 | 37,069 | 2,754 | 18 | 2,106,176 | 4.08 MiB |

近景保留细分后的肩臂和手指。轻量档按部位减面，手指按闭握时的曲面取样。横扫时受挤压的腋窝保留局部细分，腰结外圈向内收约 3 mm，给跑步时上扬的裙摆留出空间。靴面与服装的银杏、叶脉和包边从立体绣线投到衣片的 UV，压进同一套七张贴图。腰绳、发簪结和领口沿原路径重新布线。网页档保留所有 55 根骨骼、13 段动作和换握修形。绘制组指模型本身的 glTF 图元数，渲染器的阴影和地面另计。

[对照查看器](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/viewer.html)内含旧版、近景和网页档。[独立网页档](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/web.html)只带轻量模型。两页各自内嵌五幅原画，断网也能切换。网页档适合全身和战斗距离。近看时，绣线起伏、锤帽镂花、发梢和关节轮廓会有差异。

## 动作

[两叩一顿](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Knocks.jpg) · [双手提锤与走跑](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Motion.jpg) · [攻击和收势](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/Combat.jpg)

| 片段 | Blender 帧号 | 观察点 |
| --- | --- | --- |
| TwoKnocks | 1–301 | 第 25、52 帧轻叩，39 帧抬指。双手换握后第 125 帧锤底离地 6.1 cm，133 帧顿地 |
| Idle | 311–611 | 倚锤、呼吸、眨眼 |
| Quiet | 621–921 | 空手静立，三视图取自第 621 帧 |
| Walk、Run | 941–997、1011–1051 | 双手斜提，膝、袖口与裙摆留空 |
| Crush、Sweep、Rise | 1061–1151、1161–1251、1261–1351 | 重砸、横扫、挑锤分别在第 1103、1203、1303 帧命中 |
| Lift | 1431–1551 | 手指从铜帽移到木柄，转入双手持锤 |
| Recover | 1561–1693 | 回落、松握，恢复倚锤 |
| Carry | 1701–1881 | 双手架势，与提锤、三招和收势共用衔接姿势 |
| Walk Free、Run Free | 1891–1947、1957–1997 | 徒手走跑，检查后摆与腿部 |

查看器可在支持 WebGL 2 和 DecompressionStream 的浏览器中直接打开，内置模型与五张对照原画。拖动可转动相机，滚轮缩放，右键平移。空格控制播放，方向键逐帧。「白模」保留动作与机位。「下一拍」跳到两次轻叩和顿地。「援战连演」串起提锤、架势、三次攻击及收势。时间轴从片段第 0 帧计数，画面左上角的 F 编号对应母版。

[离线姿态对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/viewer.html)中的正面为两叩一顿的起势，空手正侧背为静立段。两档动作审片取自对应查看器的 WebGL 画面，每段 985 帧，30 fps。指尖回看按半速播放。01–11 号对照板的模型画面由母版直接用 Cycles 渲染，12–13 号为离线 WebGL 实拍，白模仅覆盖材质。左肩专项图另行隐藏单袖与侧辫，以露出关节。

## 验证范围

[母版曲面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/contacts.json) · [两档 GLB 曲面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/surfaces.json) · [导出实测](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/validation.json) · [浏览器实播](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/playback.json) · [隔离会话](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/session.json) · [几何分组](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/portrait/review/ranges.json)

- 母版按 13 段动作的 1,807 个采样帧检查，持锤 1,408 帧。两次换握在相邻帧间加测 1/4、1/2、3/4 帧，共 129 处。报告保存了工程指纹、受测对象及 63 组配对，包括手臂、锤柄、锤头、侧辫、鬓发、单袖、长摆与双腿。检查使用应用形态键、骨架和细分后的曲面。装饰接缝、刺绣附着和发束内部重叠没有做全排列碰撞检查。
- 上身自交检查排除共享顶点的相邻面。左肘的最小截面积是静态网格同一截面的 82.6%，出现在第 1115 帧。第 25、52 帧食指末端到柄帽最近距离为 0.0083 mm，第 39 帧为 21.7488 mm。靴底最低点在 76.5 帧，低于地面约 0.023 mm。
- 两档 GLB 均从 Three.js 读回合批后的顶点、三角形、权重和形态键。逐帧应用实际播放矩阵后，重新检查同一批 63 组表面、指尖间距和上身自交。表面按合批前的部件名称分组，报告中分别列出各档保留的部件。受测帧以外的任意插值时刻和其它动作混合需另验。
- 两档 GLB 通过 Khronos glTF Validator 与 Three.js 播放验证。验证脚本独立解码贴图并复算总像素，核对离线页内置文件与 GLB 指纹。握持误差是掌内握点到木柄轴线的距离，指尖接触单独按每档变形后的食指与铜帽表面测量。锤面角度误差比较锤首中心速度在垂直于柄轴的平面内的投影和砧面法线。
- 制作时使用独立的后台 Blender，私有 MCP 走标准输入输出。启动参数包含 `--background --factory-startup --disable-autoexec`。会话、PID、背景模式、场景名和配置目录均已核验。用户目录、缓存、配置、临时文件和日志位于本工作树的 `.qa/` 下。没有连接任何共享 Blender 端口。

## 复验入口

本目录锁定 Node.js 依赖，使用 Node.js 24.4 或更高版本。浏览器实播测试需本地已有 Playwright 对应版本的 Chromium。重采样和渲染需要 Blender 5.2.2 LTS，`BLENDER` 可指定可执行文件。各构建命令输出到独立的 `.qa/` 子目录。离线查看器本身无需安装开发依赖。

| 独立命令 | 作用 |
| --- | --- |
| `npm ci` | 安装锁定的开发依赖 |
| `npm test` | 核对母版报告指纹、GLB、离线页内置资源、接缝、动作衔接、握持和锤路 |
| `npm run audit` | 打开已保存的工程，逐帧重做曲面检查 |
| `npm run surfaces` | 在 Three.js 采样两档 GLB 的实际动作，用 Blender 的三角网格相交检测复验表面 |
| `npm run render` | 使用保存的摄影棚、相机与动作重渲静帧和对照板，排版需本地中文字体 |
| `npm run build` | 从已保存的工程重采样、生成 GLB 和查看器并执行导出验证 |
| `npm run reels` | 用离线查看器重录两段动作片，需本地 Chromium、中文字体、ffmpeg 和 ffprobe |
| `npm run browser` | 用本地 Playwright Chromium 在断网环境打开实际文件，检查桌面和移动尺寸的播放与对照 |
