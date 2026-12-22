# JRPG 弓手 · Blender 设定与动作

[全身母版](model/Archer.blend) · [去发头颈肩](model/Head.blend) · [离线造型对照](model/viewer.html) · [离线走跑](model/field.html) · [引弓视频](review/Draw.mp4) · [左行走、右奔跑](review/Gait.mp4)

弓手是新设计的成年角色，尚未命名。新方案只沿用了弓手这一职业。为方便独立审阅，全部文件放在 `mifuyu/jrpg/`，与上级目录的角色资产、试玩和游戏运行时分开。

[![正面设定、同尺度模型和右前视角](review/Alignment.jpg)](review/Alignment.jpg)

[确认稿](front.png) · [三视图](studies/turn.png) · [五官与表情](studies/face.png) · [服装](studies/costume.png) · [弓与羽箭](studies/kit.png)

## 造型审核

[前后与两侧](review/Turnaround.jpg) · [灰模、布线、去发检视](review/Structure.jpg) · [头饰、肩颈与握弓](review/Details.jpg) · [动作分解](review/Actions.jpg)

[浏览器脸部对照](review/Face.jpg) · [双档同步](review/Dual.jpg) · [横屏步态](review/Mobile.jpg)

两个 HTML 文件都内嵌模型、贴图和播放器，下载到本地可用支持 WebGL 2 的浏览器打开。造型页默认以相同投影比例并排显示正面原画和近景模型，切换「脸部」和「握弓」会同时调整原画取景。「同步」可在相同视角和时间点比较两档网格。步态页单独载入轻量版，地面按步幅移动。两页均支持拖动旋转、滚轮或双指缩放、去发、布线、逐段拖动和四分之一速播放。

正面设定按每厘米 9 像素映射到米制空间，模型以平视定姿为基准，原画略偏头。发束和布褶随转角显出厚度，弓弦、箭杆和流苏都有实际的空间位置。栗红侧马尾、花结金铃、勾玉耳坠、交领、单侧长袖和腰挂箭筒分别建模。脸部色彩图和衣装纹样取自本目录设定，分别烘入 `Expression.png` 和 `Damask.png`。眼睑随 `Blink` 形态键闭合。材质还使用 `Paint` 顶点色和 `Pattern` UV。头肩工程保留脸、耳、眼睑、肩颈和原权重，便于直接检查后颈和耳肩位置。

## 动作与模型

全身母版使用 Blender 5.2.2 LTS，30 fps，包含 175 个网格对象。细分前共 123,714 个顶点、114,844 个四边面。骨架 `Archer` 的 61 根骨骼分为躯干、四肢、饰物与弓箭四组。动作烘焙在可编辑的时间轴上，按标记切换取景。两档 GLB 共享关节、姿势和动画采样。

| 动作 | 母版帧 | 观察点 |
| --- | ---: | --- |
| Lineup · 定姿 | 1–2 | 身形、配色和左右手位置 |
| Idle · 待机 | 11–131 | 呼吸、眨眼、马尾和耳坠 |
| Walk · 行走 | 141–173 | 每周期 1.075 米 |
| Run · 奔跑 | 181–203 | 每周期 1.84 米 |
| Greet · 致意 | 211–301 | 颔首闭眼，左手持弓 |
| Draw · 引弓 | 311–581 | 取箭、搭弦、满引、缓放、卸箭、归筒 |

引弓持续 9 秒。第 345 帧右手捏住箭尾，第 392 帧搭弦，431–461 帧保持满引，随后带箭缓放，527 帧沿筒轴收回，547 帧箭已入座。弓臂根据上下半弦各自的长度弯曲。为保留短箭筒的比例，五支箭中用于动作的那一支有两节伸缩杆，总伸长约 39.1 厘米。其余四支固定在筒内。这一段是收弓练习，箭不离弦飞出，也没有空放。

| 版本 | 三角面含装备 | 顶点 | 绘制组 | 字节 |
| --- | ---: | ---: | ---: | ---: |
| [近景](model/Archer.glb) | 88,834 | 50,268 | 17 | 3,789,984 |
| [战斗用轻量版](model/Archer-Field.glb) | 39,901 | 24,507 | 17 | 2,019,936 |

## 复核与重建

[母版记录](model/inspection.json) · [模型预算](model/budget.json) · [导出检查](model/measurements.json) · [穿插检查](model/clearance.json) · [离线页面检查](model/browser.json)

- 在无散装贴图的目录重开母版，重新导出的两档 GLB 逐字节一致。glTF Validator 两档均为 0 错误、0 警告。五指与握柄的最近距离都小于 0.5 毫米，搭弦期间箭尾与弦心的最大偏移为 0.075 毫米。
- 以每帧 8 个等分时点采样 GLB，行走和奔跑支撑期落脚点的最大滑动分别为 0.064、0.237 毫米。Blender 在六段动作的 541 个整帧检查了 60 组分离表面，未检出相交。检查范围不包括全部接缝、刻意接触面或任意帧间姿态。
- Chromium 离线打开两页，使用 1440 × 932 桌面视口，以及 844 × 390、667 × 375 横屏触控模拟。手机真机和新角色进游戏的表现尚未验证。
- 原试玩的桌面和触控流程各覆盖 27 个技能、三条连招及返回查看器。每次四份合成存档字节一致，写入再恢复的负对照也被识别。未读取玩家存档。

命令均在 `model/` 下运行。Node.js 需 22.12 或更高版本。构建工具以独立的后台 Blender 串行执行，使用临时配置并禁用工程自动脚本。macOS 默认走 Blender.app，其他路径可用环境变量 `BLENDER` 指定。构建和渲染结果进入新的 `.qa/` 子目录，原工程保持不变。

| 用途 | 命令 |
| --- | --- |
| 安装锁定依赖 | `npm ci` |
| 检查现有 GLB、离线包和记录 | `npm test` |
| 从已保存的母版重导 | `npm run build` |
| 从设定和几何脚本重建母版、头肩工程和两档导出 | `npm run build -- --author` |
| 用 Cycles 从两份工程重绘审核图 | `npm run build -- --plates` |
| 使用已安装的 Playwright Chromium 复核两页 | `npm run proofs` |
| 另用 FFmpeg 编码引弓和走跑视频 | `npm run proofs -- . .qa/media-01 --movies` |

[建模](model/tools/master.py) · [绑定](model/tools/binding.py) · [步态与姿势](model/tools/animate.py) · [弓箭求解](model/tools/draw.py) · [导出采样](model/tools/sample.py) · [减面与封装](model/tools/pack.mjs) · [验证](model/tools/verify.mjs)
