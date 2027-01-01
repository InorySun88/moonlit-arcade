# 美东 · 弓手的 Blender 设定与动作

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全身母版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/Archer.blend) · [去发头颈肩](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/Head.blend) · [离线造型对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/viewer.html) · [离线走跑](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/field.html) · [引弓视频](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Draw.mp4) · [左行走、右奔跑](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Gait.mp4) · [银绫与弓手同帧走跑](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Yinling.mp4)

[美东](../../../../dist/artbook/archer.webp)是身着红白衣装的弓手。造型从已确认的新稿开始，走跑直接复用银绫在游戏中的动画。为方便独立审阅，全部文件放在 `mifuyu/jrpg/`，与上级目录的角色资产、试玩和游戏运行时分开。

[正面设定、同尺度模型和右前视角（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Alignment.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Alignment.jpg)

[确认稿](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/front.png) · [三视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/studies/turn.png) · [五官与表情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/studies/face.png) · [服装](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/studies/costume.png) · [弓与羽箭](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/studies/kit.png)

## 造型审核

[确认稿、上一版与新版同尺度正面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Revision.jpg) · [前后与两侧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Turnaround.jpg) · [灰模、布线、去发检视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Structure.jpg) · [头饰、肩颈与握弓](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Details.jpg) · [动作分解](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Actions.jpg) · [右袖细节](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Sleeve.jpg) · [旧袖和新袖同帧引弓](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Sleeve.mp4)

[浏览器脸部对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Face.jpg) · [双档同步](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Dual.jpg) · [横屏步态](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Mobile.jpg)

两个 HTML 文件都内嵌模型、贴图和播放器，下载到本地可用支持 WebGL 2 的浏览器打开。造型页默认以相同投影比例并排显示正面原画和近景模型，切换「脸部」「握弓」和「右袖」会同时调整原画取景。「同步」可在相同视角和时间点比较两档网格。步态页单独载入轻量版，地面按步幅移动。两页均支持拖动旋转、滚轮或双指缩放、去发、布线、逐段拖动和四分之一速播放。

正面设定按每厘米 9 像素映射到米制空间，模型以平视定姿为基准，原画略偏头。发束和布褶随转角显出厚度，弓弦、箭杆和流苏都有实际的空间位置。栗红侧马尾、花结金铃、勾玉耳坠、交领、单侧长袖和腰挂箭筒分别建模。脸部色彩图和衣装纹样取自本目录设定，分别烘入 `Expression.png` 和 `Damask.png`。眼睑随 `Blink` 形态键闭合。材质还使用 `Paint` 顶点色和 `Pattern` UV。头肩工程保留脸、耳、眼睑、肩颈和原权重，便于直接检查后颈和耳肩位置。

右袖由象牙色外层、深红衬里和翻出的两片下摆组成。袖口有真实开口，花枝跟着布面延伸到金边。上臂系绳固定袖根，`Sleeve.Edge`、`Sleeve.Arc` 和 `Sleeve.Wrap` 控制肘部折叠与前臂翻转，`Sleeve.1–3` 带动垂布。两档 GLB 的外袖和红衬保留相同网格。离线页的「右袖」会跟随动作移动，适合检查手指、护腕和袖边的关系。

[右袖同帧视频](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Sleeve.mp4) 使用同一画幅并排播放九秒引弓。左边是本分支首版 `659ba1bc`，右边是本次修订。两边的手臂、手指、弓和箭使用相同的动作轨道。满引时可看肘部如何带起布料，归筒时可看袖口与腕带的位置。

[右袖原画、正侧面与取箭、满引检视（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Sleeve.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Sleeve.jpg)

## 银绫走跑复用

[银绫与弓手同帧对照，上为走，下为跑（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Gait.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Yinling.mp4)

[同帧视频](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Yinling.mp4) 左边是 [#153 银绫战斗页](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/field.html)，右边是本角色的 [战斗页](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/field.html)。视频按每秒 60 帧取两页同一周期位置的画面，先走五个周期，再跑七个周期。两页使用各自的材质、身高和背景。[弓手走跑并排](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/review/Gait.mp4) 可单独检查两个循环的接缝。

重建脚本直接读取游戏的 [Yinling-Field.glb](../../../../dist/art/yinling/Yinling-Field.glb) 中的 `Walk` 和 `Run`。步速与 [游戏播放器](../../../../dist/yinling-model.js) 一致。每个原始关键帧和中点都映射进 Blender，在 30 fps 的时间轴上每四分之一帧采样一次。骨盆、脊柱、胸廓、颈和头沿用原始局部旋转。手臂保留前后摆动，横向为弓、右袖和箭筒留出空间。高跟靴使用自身鞋底和鞋跟的接地点，从脚踝反算膝盖。手腕、握持、发束、裙褶和袖摆按本角色的绑定适配。

两张离线页沿用银绫战斗页的走跑切换方式。在播放中切换时对齐支撑脚，平滑改变步频，给发梢、袖摆和飘带保留跟随延迟。混合时以实际鞋底向上修正脚踝。拖动时间轴时可以直接检查对应动作的原始姿势。

## 动作与模型

全身母版使用 Blender 5.2.2 LTS，30 fps，包含 177 个网格对象。细分前共 123,286 个顶点、114,448 个四边面。骨架 `Archer` 的 64 根骨骼分为躯干、四肢、饰物与弓箭四组。动作烘焙在可编辑的时间轴上，按标记切换取景。两档 GLB 共享关节、姿势和动画采样。

| 动作 | 母版帧 | 观察点 |
| --- | ---: | --- |
| Lineup · 定姿 | 1–2 | 身形、配色和左右手位置 |
| Idle · 待机 | 11–131 | 呼吸、眨眼、马尾和耳坠 |
| Walk · 行走 | 141–169 | 每周期 56/60 秒，1.69 米/秒 |
| Run · 奔跑 | 181–201 | 每周期 40/60 秒，4.15 米/秒 |
| Greet · 致意 | 211–301 | 颔首闭眼，左手持弓 |
| Draw · 引弓 | 311–581 | 取箭、搭弦、满引、缓放、卸箭、归筒 |

引弓持续 9 秒。第 345 帧右手捏住箭尾，第 392 帧搭弦，431–461 帧保持满引，随后带箭缓放，527 帧沿筒轴收回，547 帧箭已入座。弓臂根据上下半弦各自的长度弯曲。为保留短箭筒的比例，五支箭中用于动作的那一支有两节伸缩杆，总伸长约 39.1 厘米。其余四支固定在筒内。这一段是收弓练习，箭不离弦飞出，也没有空放。

| 版本 | 三角面含装备 | 顶点 | 绘制组 | 字节 |
| --- | ---: | ---: | ---: | ---: |
| [近景](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/Archer.glb) | 89,214 | 50,468 | 17 | 3,892,248 |
| [战斗用轻量版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/Archer-Field.glb) | 39,788 | 24,434 | 17 | 2,105,880 |

## 复核与重建

[母版记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/inspection.json) · [模型预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/budget.json) · [导出检查](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/measurements.json) · [穿插检查](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/clearance.json) · [离线页面检查](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/browser.json)

- 在无散装贴图的目录重开母版，重新导出的两档 GLB 逐字节一致。glTF Validator 两档均为 0 错误、0 警告。五指与握柄的最近距离都小于 0.5 毫米，搭弦期间箭尾与弦心的最大偏移为 0.075 毫米。
- 两档 GLB 以 240 Hz 测量。行走和奔跑时，靴底支撑点相对地面的最大滑动分别为 0.0244、0.0889 毫米，接地高度最大误差为 0.085、0.2779 毫米。与银绫的腿部前后摆角均方根差为 1.21°、1.25°，最大差为 3.12°、2.80°。
- Blender 检查了六段动作的 583 个采样点，走跑按 60 Hz，其余按 30 Hz。65 组分离表面和外袖本身均未检出相交。对两档 GLB 各重算一次蒙皮，复查了上述姿势和 2,184 个走跑切换姿势，包括两个方向各 18 个起步时刻和中途反向。每档共计 2,767 个采样，外袖自相交与 16 组袖面、内衬、滚边和周边物体的检查均通过。检查范围不包括所有接缝、刻意接触面或任意帧间姿态。
- Chromium 离线打开两页，使用 1440 × 932 桌面视口，以及 844 × 390、667 × 375 横屏触控模拟。手机真机和新角色进游戏的表现尚未验证。
- 原试玩的桌面和触控流程各覆盖 27 个技能、三条连招及返回查看器。每次四份合成存档字节一致，写入再恢复的负对照也被识别。未读取玩家存档。

命令均在 `model/` 下运行。Node.js 需 22.12 或更高版本。走跑重建与测量从仓库的 `dist/art/yinling/` 读取银绫战斗模型。同帧录像还需 `design/characters/yinling/model/field.html`。离线 HTML 播放时无需这两份外部文件。构建工具以独立的后台 Blender 串行执行，使用临时配置并禁用工程自动脚本。macOS 默认走 Blender.app，其他路径可用环境变量 `BLENDER` 指定。构建和渲染结果进入新的 `.qa/` 子目录，原工程保持不变。

| 用途 | 命令 |
| --- | --- |
| 安装锁定依赖 | `npm ci` |
| 检查现有 GLB、离线包和记录 | `npm test` |
| 从已保存的母版重导 | `npm run build` |
| 从设定和几何脚本重建母版、头肩工程和两档导出 | `npm run build -- --author` |
| 用 Cycles 从两份工程重绘审核图 | `npm run build -- --plates` |
| 使用已安装的 Playwright Chromium 复核两页 | `npm run proofs` |
| 另用 FFmpeg 编码引弓、走跑和银绫同帧对照视频 | `npm run proofs -- . .qa/media-01 --movies` |

如需重制右袖对照，给录像命令追加 `--previous 文件路径`，输入首版 `659ba1bc` 的 `review/Draw.mp4`，规格为 792 × 960、24 fps、216 帧。

[建模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/tools/master.py) · [绑定](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/tools/binding.py) · [动作](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/tools/animate.py) · [读取银绫动画](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/tools/gait.mjs) · [走跑重定向](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/tools/gait.py) · [走跑切换](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/tools/transition.mjs) · [弓箭求解](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/tools/draw.py) · [导出采样](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/tools/sample.py) · [减面与封装](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/tools/pack.mjs) · [导出验证](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/tools/verify.mjs) · [右袖检查](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/mifuyu/jrpg/model/tools/sleeve.py)
