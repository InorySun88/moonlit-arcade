# 美冬与栖雪　MIFUYU

《月蚀迷城》　｜　弓系 NPC　｜　29 岁　｜　169 厘米

[原画](mifuyu-front.png)　·　[设定图](mifuyu-sheet.png)　·　[Blender 母版](model/Mifuyu.blend)　·　[去发工程](model/Head.blend)　·　[同步对照](model/compare.html)　·　[走跑预览](model/field.html)　·　[城堡试弓](#城堡试弓)　·　[原版查看器](model/viewer.html)

美冬眉间舒展，微垂的眼睛是浅茶色。灰金长发束成一根宽辫，右鬓的银月梳下坠着一点松绿。她性子沉静，挑箭从不看箭筒。指腹拂过两支白羽，停在最旧的那一支。

## Blender 版

[![持弓确认稿、原版待机与新版定姿](review/blender-lineup.jpg)](review/blender-lineup.jpg)

| 文件 | 内容 |
| --- | --- |
| [同步对照](model/compare.html) | 原画、[PR #128](https://github.com/InorySun88/moonlit-arcade/pull/128) 侧面修订后的原版、近景、战斗。两侧共用镜头、时间轴和播放速度 |
| [走跑预览](model/field.html) | 只载入战斗版。地格按步幅移动。W 和 R 切换走跑，保留步态相位 |
| [Mifuyu.blend](model/Mifuyu.blend) | 133 个可编辑网格、46 根骨、51 个形态键，内嵌 12 张源图，带灯光和正交相机 |
| [Head.blend](model/Head.blend) | 同一套头颈和肩臂网格，保留耳廓、眼睑、骨架权重和打包的面部贴图。静态检视，无发、衣装和武器 |
| [Mifuyu-Studio.glb](model/Mifuyu-Studio.glb) | 近景版，97,156 个三角形，其中本体 80,873、弓箭与箭筒 16,283。56,117 个顶点，7,905,676 字节 |
| [Mifuyu-Field.glb](model/Mifuyu-Field.glb) | 战斗版，49,712 个三角形，其中本体 40,851、弓箭与箭筒 8,861。31,074 个顶点，4,595,052 字节 |

两个 HTML 下载后均可单独离线打开，需要支持 WebGL 2 和 DecompressionStream 的浏览器。拖动旋转，滚轮或双指缩放，右键或双指平移，双击回正。空格暂停，方向键左右逐帧。可跟随握弓手、灰羽箭，或检查靴底。城堡试弓依赖本地 HTTP 服务，离线时隐藏入口。

「原画对照」以持弓确认稿和新版定姿开场。「空手」对应 V01–03。侧面设定只有本人右侧，查看另一侧时仍显示标明朝向的 V02，保持月梳与雪松纹的左右关系。原图保留宽高比，以发顶和靴底定标。两版共用正交相机。栖雪沿用 W01 的上下弓臂与弦长，梢高与持弓插画略有差异。

[![V02 与两版侧面轮廓](review/blender-v02.jpg)](review/blender-v02.jpg)

[空手三视设定](review/blender-studies.jpg)　·　[双侧与正背](review/blender-turn.jpg)　·　[去发、耳廓与肩关节](review/blender-head.jpg)　·　[月梳、衣装与掌指](review/blender-details.jpg)

[测量脚本](model/tools/measure.mjs)对三份 GLB 取空手站姿，在距地面 126.25 ± 0.40 厘米处量穿衣胸背，排除手臂、发辫与装备。后颈取肩缝上方 2.5 和 5 厘米两处的后缘差。去发图用圆点标明耳廓包围盒中心及肩关节。设定身高 169 厘米，表内是当前站姿从靴底到发顶的实测高度。

| 版本 | 站高 | 头身 | 下巴至肩缝高差 | 胸背厚度 | 占站高 | 后颈上段前后差 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 原版 7f0622cb | 167.16 cm | 7.628 | 3.70 cm | 21.62 cm | 12.94% | 1.72 mm |
| 近景 | 167.17 cm | 7.631 | 3.77 cm | 21.55 cm | 12.89% | 1.65 mm |
| 战斗 | 167.17 cm | 7.631 | 3.77 cm | 21.52 cm | 12.87% | 1.46 mm |

### 编辑与动作

[制作脚本](model/tools/master.py)从美冬原有的面部、发束、十指、服装和 Sculta 分件出发，取材于合批前的[设计网格](model/tools/author.mjs)。后颈、锁骨、腋窝、上臂和肘部连成同一张曲面，肩带按肩面重新贴合。两条袴腿各有 18 道褶，弯膝时独立收放。辫尾依照 V03 落在腰封下方，银月梳的嵌片与松绿坠沿用 A01，缠柄和羽梢沿用 A05、A06。

母版使用米制、Z 轴向上，按部位分集合。可调整控制网格、细分修改器、顶点组、形态键及动作曲线。`Dye` 节点控制底色，`Wash` 点颜色保存明暗。默认预览「原画定姿」。时间轴中 Alt+P 清除预览区间，标记对应各段动作。两份工程在默认帧按 F12 即可用内置灯光和相机出图，见[母版第 1695 帧](review/blender-master.png)与[去发第 1 帧](review/blender-neck.png)。

| 动作 | 母版帧区间，60 fps | 内容 |
| --- | --- | --- |
| Idle | 1–421 | 呼吸、眨眼、移重、垂手触羽 |
| Feather | 431–1271 | 闭眼辨羽，取灰羽箭，转腕搭弦，满引后带箭缓放，卸箭归筒 |
| Walk | 1281–1337 | 跨步周期 1.585 米，右脚着地起步 |
| Run | 1347–1387 | 跨步周期 2.74 米，保留腾空 |
| Aim | 1397–1685 | 平引与仰引各一次，箭始终扣弦，随弓臂复原 |
| Lineup | 1695–2115 | 持弓确认稿的不对称站姿，左手环握缠柄，右手食指靠灰羽 |

各段末键重复起始键。走跑额外保留半帧键。两档 GLB 使用相同的绑定、逆绑定矩阵和骨骼动画。原版 GLB 只含 Idle、Feather。对照页另从原版试玩骨架采样走跑和引弦。原版缺少 Lineup，该段左栏明确标为待机。空手与去发是检视状态。

[![闭眼辨羽的十二个时点](review/blender-feather.jpg)](review/blender-feather.jpg)

[14 秒辨羽循环](review/blender-feather.gif)　·　[走跑同屏循环](review/blender-gait.gif)　·　[步态分解](review/blender-gait.jpg)　·　[离线页与试弓实测](review/blender-review.jpg)

### 重建与检查

沿用[银绫 PR #153](https://github.com/InorySun88/moonlit-arcade/pull/153) 的后台制作和双档导出流程。命令均在 `design/characters/mifuyu/model/` 下运行，使用 `npm ci` 安装锁定依赖。本次实测 Node.js 26.4.0、Blender 5.2.2 LTS、Chromium 153。macOS 默认读取应用程序目录的 Blender，其他安装位置可用环境变量 `BLENDER` 指向可执行文件。重建脚本串行启动无窗口 Blender，用独立临时配置、工厂初始场景及禁用自动脚本的方式运行。无需启用插件或连接现有场景。

| 命令 | 作用 |
| --- | --- |
| `npm run studio:build` | 重开两份现有工程，检验无发工程，从全身母版导出 GLB、离线页面和两份 JSON |
| `npm run studio:author` | 从美冬设计源码重建两份 Blender 工程并执行相同的重开、导出和检查 |
| `npm test` | 合并执行原版模型、原版试玩及新版检查 |
| `npm run studio:verify` | 复核双档文件、页面内嵌副本、动画、碰撞与实机控制器 |
| `node tools/check.mjs . --dense` | 在每个采样点都检查关键网格、弦和箭杆 |
| `npm run studio:review` | 在独立 Chromium 中断网打开两个本地页面，验证桌面和横屏触控 |
| `npm run studio:play` | 在临时回环端口实测两版桌面和触屏试玩、连招与测试存档 |
| `npm run studio:proofs` | 由本地 GLB 和原画生成八张模型图版 |
| `npm run studio:proofs -- --motion` | 以 FFmpeg 编码两段模型动作 GIF |
| `npm run studio:proofs -- --screens` | 从最近的 review 和 play 截图合成实测图版 |

[重建脚本](model/tools/rebuild.mjs)默认输出到新的 `.qa/studio-时间戳/`，也接受 `-- 新目录`。它拒绝覆盖已有目录。人工修订母版后使用 `studio:build`。导出器按原有集合编号、对象与材质名称、单材质槽、UV、四权重、骨骼静置位置及同名形态键分组。修改这些约定需同步更新[采样](model/tools/sample.py)、[打包](model/tools/pack.mjs)和[动作定义](model/tools/takes.mjs)。源码重建会重新生成控制网格和曲线。

- [预算](model/budget.json)与[检查记录](model/checks.json)对应实际交付文件。控制网格有 159,054 个面，其中 130,724 个四边面。两档各 25 个绘制单元、12 张内嵌贴图、1 套蒙皮。Khronos glTF Validator 均为 0 错误、0 警告。两条重建路径输出的两份 GLB、两个 HTML、两份 JSON 在本机逐字节一致。
- [动作检查](model/tools/check.mjs)按 120 Hz 采样，走跑按 240 Hz。每档 4,320 个时点。常规检查在其中 586 个时点比较[12 组网格](model/tools/crossings.mjs)，另以 24 Hz 检查弦和箭杆轴线与已蒙皮三角面。加密检查覆盖全部时点。长度记录单位为厘米，角度单位为度。
- 「闭眼辨羽」两白一灰三次指腹间距均小于 0.08 毫米，满引期间灰羽箭尾到搭箭点的最大误差约 0.034 毫米。左手五指相对半径 1.44 厘米的握把参考面的间隙或压合均小于 0.52 毫米。引弦演练两次都随箭缓放。演武发射由游戏提供的箭，灰羽箭留在筒内。
- 预录走跑的支撑靴底最大下穿约 0.13 和 0.56 毫米。脚掌平置期间，将步幅折回世界坐标后踝点最大漂移分别约 1.96 和 0.41 毫米。[实时检查](model/check-field.mjs)覆盖平地、双向上下楼、24 个停步朝向及 126 个平引和仰引姿态。上下楼步行时支撑脚离地量最高约 4 毫米。
- 桌面和 844 × 390 触屏模拟检查覆盖两版的 27 个技能入口、三套连招、离场与返回。隔离浏览器中两种模式的主档及备份共四份，正例全程无存储访问且逐字节一致，反例能检出写入后恢复。手机验证限于 Chromium 模拟。骨骼、形态键和抽样检查无法覆盖任意姿势的全部自碰撞。
- 仓库根目录另有两项失败。在本次基线 `17ee8e8b` 单独导出的原始代码和资源上也可复现。`npm test` 在 [check-rpg.mjs](../../../check-rpg.mjs#L199) 报「墓地没有一闪」，`npm run combos` 在 [check-combos.mjs](../../../check-combos.mjs#L759) 报 `lotus same weapon route`。这里保留游戏规则与检查原样。

## 确认稿与设定图

以本人左右为准。右肩的松针绿弓衣斜收至左腰，左胸覆薄漆护胸。左前臂的护臂收紧，左手握住栖雪的浅皮缠柄。右手戴三指弓手套，垂在右髋后侧的箭筒上方。筒口向前，两支白羽靠身，一支旧灰羽在外。高腰分腿袴从霜灰渐变到青黛，雪松纹落在左裤脚。

栖雪的弓身沿乌木弓背嵌入雪色骨片。两端收成羽形，弦挂在羽梢根部的金属箍上。持弓时弓把在腰高，弓面略向外转，弦在身体和弓背之间。引弦时左手向前推，右手向面侧收，箭杆落在弓把上方的小箭台上。

[![美冬的空手三视图、衣装、表情、装备与色板](mifuyu-sheet.jpg)](mifuyu-sheet.png)

[设定图 10488 × 6098](mifuyu-sheet.png)　·　[预览 4200 × 2442](mifuyu-sheet.jpg)　·　[独立原图](studies/)　·　[原画与贴图提示词](prompts.md)

| 图号 | 内容 |
| --- | --- |
| [W01](studies/w01-qixue.png) | 栖雪正、侧、背三视图 |
| V01–03 | 同尺度空手 [正面](studies/v01-front.png)、[右侧](studies/v02-profile.png)、[背面](studies/v03-back.png) |
| C01–04 | [弓衣与护胸](studies/c01-bodice.png)、[手套与护臂](studies/c02-bracers.png)、[分腿袴](studies/c03-hakama.png)、[短靴](studies/c04-boots.png) |
| E01–08 | [平静](studies/e01-calm.png)、[迷茫](studies/e02-confused.png)、[痛苦](studies/e03-pain.png)、[悲伤](studies/e04-sorrow.png)、[戒备](studies/e05-guarded.png)、[震惊](studies/e06-shock.png)、[歉疚](studies/e07-remorse.png)、[释然](studies/e08-relief.png) |
| A01–06 | [月梳](studies/a01-comb.png)、[腰扣](studies/a02-obi.png)、[箭筒](studies/a03-quiver.png)、[旧箭](studies/a04-arrow.png)、[握把](studies/a05-grip.png)、[弓梢](studies/a06-tip.png) |

[sRGB 色板](palette.json)保留取样名称、横坐标、纵坐标和十六进制值。原点为 1024 × 1536 持武确认稿的左上角。

| 灰银发 | 浅茶瞳 | 松针绿 | 黑漆 | 霜灰袴 | 乌木 |
| --- | --- | --- | --- | --- | --- |
| `#D7C0CF` | `#76534E` | `#425052` | `#473C47` | `#E8D9E7` | `#3E313D` |

## 原版离线查看

[![原版持弓状态的正面、本人右侧和背面](review/turnaround.jpg)](review/turnaround.jpg)

双击本地的 [model/viewer.html](model/viewer.html) 即可查看。模型、贴图、动画与渲染代码都在该文件内。浏览器需支持 WebGL 2 和 DecompressionStream。

- 鼠标或单指拖动旋转，滚轮或双指缩放，右键拖动或双指平移。双击回到正面。
- 取景按钮可切换正面、侧面、背面、头肩、右脸、左脸、握弓和辨羽。左右以美冬本人为准。切换侧脸时保留当前装备状态，握弓和辨羽视角会跟随相应的部件。
- 空手时双臂垂下，手指放松，隐藏弓、箭筒、吊扣和三支箭。选「闭眼辨羽」会重新持弓。可暂停、拖动时间轴或自动旋转。

[![正脸、侧脸、编发、右手辨羽、腰扣和左手握弓](review/details.jpg)](review/details.jpg)

### 原版侧面比例

[![同身高、同肩线下的侧面原画、头颈调整稿和当前模型](review/side-by-side.jpg)](review/side-by-side.jpg)

[空手右侧、正面与左侧](review/profile.jpg)可对照 [V02](studies/v02-profile.png) 查看。后颈上段接近竖直，弧度集中在近肩处。右肩衣片随手臂向后取箭而展开，抬臂后收拢。辫结顺着肩背和腰带的弧线排列。

对照图中间是调整头颈后的本地版本。模型在待机起始帧按空手状态测量，取距地面 126.25 厘米、上下各 0.4 厘米的横截面，计入弓衣与护胸，排除手臂、发辫和武器。穿衣后的胸背厚度从 27.65 厘米减到 21.62 厘米，占当前站姿全高的 12.9%。原画约为 13%，由图上轮廓估算。

### 原版闭眼辨羽

`Idle` 为 7 秒循环，包含呼吸、眨眼、轻微移重和发梢摆动。`Feather` 为 14 秒循环，两段都按每秒 48 帧采样。三支箭均为实体。白羽固定在筒内，整段动作只移动同一个 `GreyArrow` 节点。

| 时间 | 动作 |
| --- | --- |
| 0–2.39 秒 | 闭眼，右手食指先后扫过两支白羽，停在灰羽上 |
| 2.39–4.29 秒 | 拇指、食指夹住箭尾，沿筒轴拔出，箭尖越过筒口 |
| 4.29–6.08 秒 | 睁眼侧身，转腕送箭，尾槽搭弦 |
| 6.08–8.23 秒 | 左手推弓，右手引弦至面侧，7.47 秒起屏息 |
| 8.23–9.98 秒 | 控制弓臂复原，右手随弦缓缓前送，箭仍扣在弦上 |
| 9.98–14 秒 | 卸箭，沿原来的筒轴送回灰羽箭，松指复位 |

[![闭眼辨羽九个关键帧](review/feather.jpg)](review/feather.jpg)

[空手、满引全身及持弓背侧](review/poses.jpg)　·　[桌面查看器](review/viewer.jpg)　·　[手机横屏模拟](review/mobile.jpg)

## 城堡试弓

在模型目录装好锁定依赖后，仓库根目录的 `npm --prefix design/characters/mifuyu/model run demo` 提供本机静态服务。[新版试弓](http://127.0.0.1:8629/design/characters/mifuyu/demo.html?studio)载入战斗 GLB，使用仓库自带的 [GLTFLoader](../../../dist/vendor/GLTFLoader.js)。[原版试弓](http://127.0.0.1:8629/design/characters/mifuyu/demo.html)仍读取 `field.bin`。通过 HTTP 打开的[同步对照](http://127.0.0.1:8629/design/characters/mifuyu/model/compare.html)和[原版查看器](http://127.0.0.1:8629/design/characters/mifuyu/model/viewer.html)分别链接到对应版本。两者均需保留仓库的 `dist/` 及角色目录结构。

[demo.html](demo.html) 和 [demo.js](demo.js) 复用城堡地图、碰撞、灯光、演武场、对手与战斗镜头。入口只在本角色目录。沿用 [PR #119](https://github.com/InorySun88/moonlit-arcade/pull/119) 的动作复用方式，用 `pose` 采样脚步，用 `combat` 的通用分支取得基础骨架姿态。美冬独立计算双手和弓弦，不采用银绫专属的 `kata` 轨道。画面中的美冬使用独立网格与骨架。[retarget.mjs](model/retarget.mjs) 依据她的腿长、靴底接触面、臂长与握点重算落脚和双手位置。连击节拍、仰射、回弹和收势取自原招式。演武发射游戏自带的箭，灰羽箭留在筒内。

| 操作 | 桌面 | 触屏 |
| --- | --- | --- |
| 移动与奔跑 | WASD，轻按 Shift 或点「奔跑」切换走跑，松开后保持当前速度模式 | 左摇杆，点「奔跑」切换 |
| 镜头 | 拖动或方向键，滚轮缩放 | 拖动画面 |
| 演武 | 点「进入演武场」，切换流派，按 1–9 或点招式 | 点流派和招式 |
| 连招与返回 | 点「连招演示」或「重置」，Esc 或「返回城堡」离场 | 点相应按钮 |

[![城堡步行、奔跑、演武选招及三流派实机画面](review/demo.jpg)](review/demo.jpg)

演示按 `stylesOf('bow')` 读取逐星流、霜隼流、静水流，各 9 招。连招使用各流派的首组原生演武顺序。独立的 `practice` 实例只持有临时状态，退出时恢复进场位置。默认游戏入口、剧情、存档和战斗规则保持原样。

[![逐星流从弓·引弦、星环到弓·流星及收势的六个实测画面](review/chain.jpg)](review/chain.jpg)

## 原版模型与重建

| 产物 | 用途 |
| --- | --- |
| [Mifuyu.sculta](model/Mifuyu.sculta) | 厘米制、Z 轴向上。月梳、护胸、护臂、腰扣、鞋底、弓把、梢套、羽梢、镞、筒口与筒底共 21 件硬表面实体 |
| [Mifuyu.glb](model/Mifuyu.glb) | 米制、Y 轴向上。616,874 个三角形，349,369 个顶点，28 个关节，1 套蒙皮，2 段动画，4 张内嵌贴图 |
| [viewer.html](model/viewer.html) | 内嵌压缩后的完整 GLB 和 Three.js 查看器 |
| [field.bin](model/field.bin) | 同一套网格与骨架精简到 127,594 个三角形、88 次网格绘制。压缩的 ObjectLoader 场景由游戏已有的 Three.js 读取 |

建模沿用[藤乃](../fujino/model/)的 Sculta、程序化网格和 GLB 导出流程。头骨、眼睑、耳廓、发束、三股辫和发结见 [portrait.mjs](model/portrait.mjs)。[costume.mjs](model/costume.mjs) 构建躯干、下肢、衣片、内衬和靴底。每条裤腿各有 22 道褶，弓衣外沿和刺绣随右臂抬起而收拢。[hands.mjs](model/hands.mjs) 分别生成掌部、十指和指甲，抽箭时和搭弦后使用不同指形。

[equipment.mjs](model/equipment.mjs) 将弓把固定在左手，将箭筒挂在右髋。弓臂的后弯与上下梢内收独立求解，两段直弦共享搭箭点。[motion.mjs](model/motion.mjs) 以肩、肘、腕和髋、膝、踝的实际长度求解关节姿态。[archery.mjs](model/archery.mjs) 统一握点、箭尾、弦长与入筒坐标。灰羽箭长 72 厘米，静态弦距 12.8 厘米，招牌动作满引为 65.5 厘米。

贴图源文件为 [面部](model/face.png)、[发丝](model/hair.png)、[织锦](model/brocade.png) 和 [C03 袴面](studies/c03-hakama.png)。最后一张沿裤腿的褶面展开。各方向的造型、厚度和轮廓由网格形成。

### 工具链

保留仓库内的 `dist/geometry.js`、`dist/vendor/three.js` 和游戏资源。模型目录使用 Node.js 22.12 或更高版本。[锁文件](model/package-lock.json) 固定 Sculta 0.4.7、Three.js 0.187.0、esbuild 0.28.2、sharp 0.34.5、glTF Validator 2.0.0-dev.3.10 和 Playwright 1.63.0。图版中文排字使用宋体或 Noto Serif CJK SC。以下命令的工作目录为 `design/characters/mifuyu/model/`。

| 命令 | 内容 |
| --- | --- |
| `npm ci` | 安装构建与测试依赖 |
| `npm run sheet` | 从确认稿重采样色板，用 22 张原图重排设定图 |
| `npm run build` | 重建原版 Sculta、GLB、离线查看器和演示模型 |
| `npm test` | 检查原版 GLB 和 field.bin，并运行新版 studio:verify |
| `npx playwright install chromium` | 准备浏览器测试环境，已有兼容内核时可跳过 |
| `node preview.mjs check` | 断网加载本地查看器，检查桌面及触屏横屏 |
| `npm run demo` | 仅在本机 127.0.0.1 的 8629 端口提供静态预览 |
| `node playtest.mjs all` | 在预览服务运行时测试桌面走跑、27 招与三组连招 |
| `node playtest.mjs phone all` | 在相同服务上模拟手机横屏触控 |
| `npm run render` | 从 GLB 重拍模型图。浏览器测试截图齐备时一并生成查看器及演武图版 |

### 原版校验记录与边界

- Sculta 严格模式验证 21 个实体闭合、绕序一致。GLB 经 Khronos glTF Validator 检查为 **0 错误、0 警告**。仅有贴图尺寸非 2 的幂的提示。本次在独立目录重建原版 GLB、Sculta、离线查看器和演示模型，四份输出均与仓库原件逐字节一致。
- [verify.mjs](model/verify.mjs) 检查了 278,965 个蒙皮顶点的权重、关节索引及循环首末关键帧。以 96 Hz 采样两个循环，握把相对左手、归筒时箭尾相对筒槽、支撑靴底相对地面的最大偏移都小于 0.01 毫米。拉弦期间，箭尾距弦上搭箭点的最大偏差约 0.056 毫米。两段弦在接点处的最大距离约 0.022 毫米。
- 每秒 24 次以变形后的三角面检查弓弦和箭杆轴线。在抽查的身体、衣装、护具和头发网格中未发现相交。弦到鼻尖、护胸、辫身和护臂的最近采样顶点距离分别约为 11.89、2.76、21.98 和 4.79 厘米。食指到两支白羽及灰羽的三个接触时刻，取样间距均小于 0.1 毫米。软指腹与箭尾允许约 1 毫米的压合。
- [check-field.mjs](model/check-field.mjs) 复测轻量模型在平地、双向楼梯、24 个停步朝向和 126 个平射或仰射姿态下的接触。跑步保留腾空阶段，走上、走下楼梯时支撑脚的最大离地量约 4 毫米。
- [桌面查看器](review/viewer.jpg)和[手机横屏模拟](review/mobile.jpg)均在 Chromium 中断网打开，测试了装备、镜头、缩放、拖动、时间轴与完整循环。试弓场另用本地 HTTP 服务，桌面和触屏分别通过 27 个技能入口、三套三招连击、重置与返回。按住 W，轻按并松开 Shift 后持续奔跑，再轻按一次切回行走。键盘与「奔跑」按钮显示同步，长按重复键事件只在松开时切换一次。
- [playtest.mjs](model/playtest.mjs) 用游戏的 `createJourney` 生成两种模式各自的主档与备份，四份数据仅在隔离浏览器上下文创建时预置。查看器 → 试弓 → 返回查看器期间，Node 端累计 Storage 方法调用及 Chromium 存储变更，逐字节比对四份原档。正例没有访问记录。反例在查看器中改写一份测试备份并立即恢复，进入试弓后仍能检出两次写入。
- 手机验证覆盖 844 × 390 的 Chromium 触屏模拟，尚未在实体手机上测试。衣料和辫子按骨骼与形态键联动，采样检测无法穷尽任意姿势的布料自碰撞。八种表情保留为设定原图，模型含眨眼与闭眼。
