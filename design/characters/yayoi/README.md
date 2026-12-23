# 弥生　YAYOI　／　逆砂

[Blender 重制与实测](blender/README.md)　·　[全身工程](blender/Yayoi.blend)　·　[同步对照](blender/viewer.html)　·　[动作短片](blender/review/motion.mp4)

《月蚀迷城》　｜　秘械系 NPC　｜　星盘匠　｜　24 岁　｜　152 cm

[持杖定稿](yayoi-front.png)　·　[高清设定图 10488 × 6098](yayoi-sheet.png)　·　[预览 4200 × 2442](yayoi-sheet.jpg)　·　[离线转台](model/viewer.html)　·　[月弧中庭演武](demo.html)

弥生留着贴到下颌的雾薄荷色短发，黄铜刻度夹分开左眉上的刘海。她听不得齿轮空走。三只环都停稳后，还得亲手把那颗偏了半格的小星拨回来。

[![弥生与长杖逆砂的三视图、服装、表情、配件和色板](yayoi-sheet.jpg)](yayoi-sheet.png)

## 造型和握法

- 方位以弥生本人为准。深紫眼睛朝向左手食指。星轨披肩罩住灯笼袖，奶油色褶领露出高领。过膝钟形裙有深色内衬，左腰的双链挂着上弦钥匙。
- [逆砂](studies/w01-astrolabe.png)是约 145 cm 的秘械长杖。右手五指包住直径 25.2 mm 的缠皮握柄，握点距杖底 1 m。长弦月在身体外侧，短托臂朝向身体。正面能看清三环的间隙、十二个主刻点、游星与深紫玻璃星核。
- 静立时杖尾落地，右腕承托，左手只拨环和游星。移动时握点不变，杖首向前，杖尾提起并向后让开脚步。侧背、发束内层、衣料背面和各轴的装配依照确认的正面图补全。

## 三维转台

下载 [viewer.html](model/viewer.html) 后可直接双击。页面内嵌完整模型、贴图和渲染代码，浏览器需支持 WebGL 2 和 DecompressionStream。断网时仍可用鼠标或单指环视，用滚轮或双指缩放。八个镜头可直接切到头肩、握持、星盘等部位。切到空手后双臂垂下，五指放松。选择「拨环校星」会重新持杖，可暂停、拖动时间轴或半速播放。

[![持杖正面、右侧、空手背面、头肩与右手握持](model/yayoi-3d.jpg)](model/yayoi-3d.jpg)

[![空手正面、左侧、持杖背面、星盘、钥匙与短靴](model/yayoi-profile.jpg)](model/yayoi-profile.jpg)

### 拨环校星

两个循环各长 6.40 秒。`Idle` 包含呼吸、眨眼、重心移动和衣发跟随。`Set the Star` 中，右腕和握点保持稳定。

| 时刻 | 动作 |
| --- | --- |
| 0.49 – 0.63 s | 左手食指推过外环边缘，随即收回。 |
| 0.94 – 1.30 s | 外环走过一格后续转，中环逆转，内环跟进。 |
| 2.53 / 2.98 / 3.28 s | 外、中、内三环依次刹停。游星偏了半格，弥生皱眉。 |
| 4.31 – 4.69 s | 食指贴住游星，沿圆弧把它拨回 15°。 |
| 5.08 – 6.40 s | 轻轻点头，眨眼，回到起始姿势。 |

[![从第一次触环、撤手、逆转到校正游星和点头的六个关键帧](model/yayoi-motion.jpg)](model/yayoi-motion.jpg)

## 可选演武

以仓库根目录为本地 HTTP 站点根目录，访问 `/design/characters/yayoi/demo.html`。也可从 HTTP 版转台选择「进入月弧中庭演武」。演武会加载仓库里的 `dist/` 地图、灯光、战斗规则和特效，需要保留两者的相对路径。直接双击离线转台时只显示模型相关控件。

| 操作 | 桌面 | 触屏 |
| --- | --- | --- |
| 走跑 | WASD 移动，轻按左或右 Shift 切换走跑，也可点击「奔跑」 | 左下摇杆轻推行走，推到外圈奔跑，回推内圈恢复行走 |
| 镜头 | 拖动环视，滚轮缩放 | 单指环视，双指缩放 |
| 施放 | 选择流派，按 1 – 9 或点击技能 | 点流派，再点技能 |
| 复看 | 空格暂停或继续，可选半速、归位 | 点击暂停、半速或归位 |

松开 Shift 时切换一次，再轻按一次切回。可先选步速再移动，也可按住 WASD 中的任意方向边走边切换。「奔跑」按钮与键盘共用同一开关，点亮时使用 WASD 即可奔跑。触控摇杆按推幅独立决定步速。

[![月弧中庭实机画面，行走、奔跑、横屏触控和三流派施放](model/yayoi-demo.jpg)](model/yayoi-demo.jpg)

「双影星」的三次命中发生在施放后的 0.254、0.428 和 0.660 秒。以下六帧取自同一次施放，末帧已经收势。截图时间按演武内部时钟标注。

[![双影星连续六帧，起手、三击、收势和回到待机](model/yayoi-combo.jpg)](model/yayoi-combo.jpg)

- [演武入口](demo.js)从原有[演武场](../../../dist/practice.js)获取秘械的时轮流、炼星流和万象流，每流派 9 招。使用临时旅程的独立副本，沿用原技能结算。远离对手后再出招，演武会在可站立的空地重新放置对手。归位可返回中庭起点。
- [走跑与战斗](field.js)参考 [PR #119](https://github.com/InorySun88/moonlit-arcade/pull/119)。从[银绫](../../../dist/yinling.js)的 `pose` 和 `combat` 读取躯干与落脚，再按 0.873 的比例和弥生的靴底重算踝、膝、骨盆。使用[原招式](../../../dist/strikes.js)的起手、逐击轨迹和步法，按[战斗事件](../../../dist/duel.js)的命中时刻驱动星核。手腕按长杖握点求解，末段回到步态。
- 走跑和 27 招在演武时实时驱动。默认游戏入口、剧情、存档和战斗数值均保持原状。演武页面不加载存档，也不写回进度。

## 模型与重建

| 文件 | 内容 |
| --- | --- |
| [Yayoi.glb](model/Yayoi.glb) | 米制，+Y 向上，正面 +Z。27 个关节，532,336 个三角面，1 套蒙皮，3 张内嵌 PNG 和 2 段循环动画。 |
| [Yayoi.sculta](model/Yayoi.sculta) | 厘米制，Z 向上。发夹、钥匙、靴跟、杖身及星盘等共 33 个封闭实体。 |
| [角色](model/yayoi.mjs) · [面部](model/face.png) · [发丝](model/hair.png) · [织锦](model/damask.png) | 独立的头部、耳发、四肢、分指手掌、服装内外层及鞋底。表情和手势使用形态键。 |
| [星盘](model/astrolabe.mjs) · [Sculta](model/sculta.mjs) · [动作](model/motion.js) | 右手下的 `ReverseSand` 包含三层转轴 `Outer`、`Middle`、`Inner`，分别绕局部 Z、Y、X 旋转。`IndexStar` 可在外环单独滑动，`StarCore` 随内环转动。 |
| [导出](model/build.mjs) · [检查](model/check.mjs) · [转台页面](model/stage.html) · [控制](model/stage.js) | 从源网格烘焙动画、导出 GLB、校验并打包单文件查看器。 |
| [演武构建](model/field.mjs) · [yayoi.bin](model/yayoi.bin) | 简化网格并合并同材质部件，保留眼睑、手指和活动机构。108,332 个三角面，49 次绘制，约 1.97 MB。 |

使用 Node.js 22.12 以上版本和 [package.json](model/package.json) 锁定的依赖。本次在 macOS、Node.js 26.4.0 下重建，演武模型的 JPEG 压缩需要 macOS 自带的 `sips`。在完整仓库根目录运行以下命令，单独重建转台和 GLB 时可省去末尾的 `npm run field`。

```sh
cd design/characters/yayoi/model && npm install --no-package-lock && npm run build && npm run field
```

### 验证记录

[走跑输入回归](check-input.mjs)使用 Playwright 和 Chromium，直接读取仓库文件。具备这两项依赖时，在仓库根目录运行 `node design/characters/yayoi/check-input.mjs`，可检查移动中切换、先切换再移动、左右 Shift、重复键、按钮同步、快捷键、失焦、暂停和横屏摇杆。

- 连续两次重建的 Sculta、GLB、离线转台和演武模型逐字节一致。Sculta 严格检查通过 33 件。Khronos glTF Validator 为 0 错误、0 警告，3 条 `IMAGE_NPOT_DIMENSIONS` 信息对应原始贴图尺寸。
- 读回导出的 GLB，起始姿势总高 151.91 cm。按每秒 30 帧检查两段动画的鞋底和杖尾顶点，靴底最低点距离地面不足 0.001 mm，杖尾最低点高于地面约 0.15 mm。转台内嵌的模型与独立 GLB 逐字节一致。
- 逐顶点检查网格索引、骨骼索引和权重归一化。按 60 Hz 采样两段动画，双脚基准与握点漂移均小于 0.001 mm。右手五指各自距握柄最近点的最大间隙约 0.087 mm。左手触环后撤出，旋转期间到转动机构包围球的最小余量约 14.32 mm。游星校正时的最近接触距离约 0.006 mm。
- 沿盘面深度每 0.1 mm 取截面，检查整圈扫过的范围。刻点及游星相对滚轮、固定支架的最小间隙分别约 2.12 mm 和 4.53 mm。滚轮与环带为近接配合。
- 以 60 Hz 检查平地走跑和全部 27 招。杖尾中心最低约 57.25 mm，读回场景模型后测得靴底顶点最低约 −0.13 mm，星核与头部参考点最小距离约 28.55 cm。临时旅程的原始状态在检查前后相同。
- Chromium 断网测试覆盖桌面 1344 × 846 和模拟触屏横屏 844 × 390。两端均验证旋转、缩放、16 个控件、持杖与空手切换、完整动作回环，未发起网络请求。演武另以本地 HTTP 测试，桌面键盘和横屏触控均试放三个流派的 27 招。按场景时钟逐帧推进以抓取命中和收势，未捕获浏览器存储读写。
- 横屏结果来自浏览器模拟，未在实体手机测帧率。裙摆按腿部位置展开，急停和高抬膝时可见较硬的折线。采样检查覆盖上述部件，复杂地形上仍可能出现局部穿插。远距离重新定位陪练时，其头顶可能短暂超出画面，可用滚轮或双指拉远。
- 仓库根目录的 `npm test` 在 `check-rpg.mjs:284` 读取 `loot.materials` 时中断。未加弥生文件的 `origin/main`（`f9a50e0`）可单独复现。另行运行 `node check-combos.mjs` 通过。

## 独立原图

| 类别 | 文件 |
| --- | --- |
| 专武三视图 | [W01 逆砂正侧背](studies/w01-astrolabe.png) |
| 空手三视图 | [V01 空手正面](studies/v01-front.png) · [V02 右向侧面](studies/v02-profile.png) · [V03 背面](studies/v03-back.png) |
| 服装分解 | [C01 星轨披肩](studies/c01-cape.png) · [C02 衣身与灯笼袖](studies/c02-bodice.png) · [C03 褶裥钟形裙](studies/c03-skirt.png) · [C04 系带短靴](studies/c04-boots.png) |
| 表情 | [E01 平静](studies/e01-calm.png) · [E02 细听](studies/e02-listen.png) · [E03 专注](studies/e03-focus.png) · [E04 错愕](studies/e04-startled.png) · [E05 皱眉](studies/e05-frown.png) · [E06 吃痛](studies/e06-hurt.png) · [E07 失落](studies/e07-sad.png) · [E08 满意](studies/e08-smile.png) |
| 配饰与专武 | [A01 刻度发夹](studies/a01-clip.png) · [A02 星盘领结](studies/a02-bow.png) · [A03 上弦钥匙](studies/a03-key.png) · [A04 双扣袖口](studies/a04-cuff.png) · [A05 弦月杖首](studies/a05-orrery.png) · [A06 游星滑座](studies/a06-slide.png) · [A07 缠皮握柄](studies/a07-grip.png) |

### sRGB 色板

采样自 [1024 × 1536 持杖原画](yayoi-front.png)。坐标以左上角为 (0, 0)，向右、向下递增。[绘制参考与提示词](prompts.md)

| 部位 | sRGB | 像素坐标 |
| --- | --- | --- |
| 雾薄荷 | `#B2B6AF` | (511, 112) |
| 深紫瞳 | `#653563` | (540, 196) |
| 奶油褶领 | `#E4CFC7` | (555, 284) |
| 夜蓝衣料 | `#332F4B` | (583, 795) |
| 靴面 | `#4A3843` | (389, 1427) |
| 黄铜 | `#C89B74` | (611, 694) |
| 珐琅 | `#282242` | (124, 242) |
| 紫晶 | `#9549B6` | (264, 266) |

[![弥生持逆砂正面定稿](yayoi-front.png)](yayoi-front.png)
