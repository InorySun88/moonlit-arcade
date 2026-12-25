# 藤乃 · 狮誓流大剑使

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线动作审核](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/viewer.html)　·　[战斗档审核](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/field.html)　·　[动作短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Fujino-motion.mp4)　·　[大剑慢放对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Combat.mp4)　·　[Blender 母版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/Fujino.blend)

[正面原画和第 86 帧 Cycles 渲染（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Comparison.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Comparison.png)

[三视图对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Views.jpg)　·　[脸部与扶镜](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Details.jpg)　·　[转角与白模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Angles.jpg)　·　[旧模和新双档](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Levels.jpg)　·　[援战与走跑](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Motion.jpg)　·　[全身原尺寸](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Fujino.png)　·　[扶镜特写](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Portrait.png)

用支持 WebGL 2 的现代浏览器直接打开 `viewer.html`。首屏是扶镜，右上角可切换五张设定图。「白模」会保留当前动作和视角，隐藏镜片并去掉贴图。选「援战连演」可连续查看换握、双手架势、斜劈、横扫、上挑和收势。「下一击」会依次停在三招的命中帧。单独查看某招时用「命中帧」定位。空格暂停，左右键逐帧，拖动旋转，滚轮缩放，右键拖动平移。两页各自包含播放器、贴图和模型。旧模只在完整页中提供。

## 母版与双档

`Fujino.blend` 用 Blender 5.2.2 LTS 保存，包含 254 个可编辑角色网格、60 根骨骼、134 个形态键（不含 Basis）、10 张打包贴图、正面相机和 Cycles 灯光。默认在第 86 帧。预览区循环播放 1–180 帧。清除预览区（Alt P）后可查看到第 1701 帧。内置文本「藤乃 · 动作索引」列出动作帧范围。姿态曲线驱动 Fujino 骨架，各部件的形态键保留各自的轨道。

| 资产 | 本体三角面 | 含剑三角面 | 含剑绘制组 |
| --- | ---: | ---: | ---: |
| [近景](Fujino.glb) | 116,987 | 124,095 | 21 |
| [战斗](Fujino-Field.glb) | 45,819 | 48,714 | 21 |

两档均使用米制，Y 轴向上，正面朝 +Z，动作和骨架一致。保留[旧模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/model/Fujino.glb)的 35 个关节名称，复用[援战待机](../../../../dist/fujino.js)、10 张原始贴图、甲片及 Lionheart 金属件。重设头颈和发束支点，重塑眼周、脸颊、唇角、镜框及扶镜手势。高马尾、藤花、右肩独立甲片、左臂绣袖、分层裙裾、指甲和握柄手型分别处理。走跑由[银绫步态](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb)转接，攻击复用[狮誓流招式](../../../../dist/strikes.js)和银绫新版大剑轨迹，按藤乃的身材、重甲和握距调整。两手换握、衣发跟随和落脚修正已烘焙到骨骼与形态键。

## 动作与对照

| 动作 | 母版帧 | 观察重点 |
| --- | --- | --- |
| Salute | 1–181 | 原画宽刃朝前，左手食指在 86 帧贴近镜框铰链 |
| Lion Oath | 191–491 | 援战待机，剑尖点地，正面窄刃，右侧可见狮首 |
| Draw | 501–597 | 左手接柄、右手翻腕后重新握紧。至第 536 帧剑尖仍着地，570 帧进入双手握持 |
| Guard | 611–731 | 双手持剑、躯干呼吸与衣摆回落 |
| Cleave / Sweep / Rise | 741–831 / 841–927 / 941–1027 | 斜劈、横扫、上挑，观察蹬地、转髋、肩甲和马尾 |
| Recover | 1041–1145 | 还原单手，1108 帧剑尖重新点地 |
| Walk / Run | 1161–1217 / 1231–1271 | 双手持剑走、跑 |
| Unarmed | 1281–1581 | 三视图和平静表情使用第 1281 帧 |
| Walk Free / Run Free | 1591–1647 / 1661–1701 | 空手走、跑 |

动作按 60 fps 取样。末帧用于闭环或衔接，片段间的空档不导出。[28 秒短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Fujino-motion.mp4)从母版逐帧渲染，共 1,680 帧，有 15 个章节。第 5 秒开始剑尖点地与援战连演，第 22.43 秒是双手换握的半速重放。

正面立绘与三视图对马尾、袖口和裙片的处理有差异，模型采用能从各个方向观看的体积，沿用剑柄、狮首和护手，把直刃部分加长 6 厘米以匹配持剑立绘。新剑总长约 1.554 米，所有动作共用同一把剑。当前目录是独立审核资产，游戏仍使用原版。

## 大剑动作的取舍

[三栏半速对比](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Combat.mp4)　·　[关键帧对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/Combat.jpg)

三栏共用藤乃近景网格、骨架、灯光与机位。A 是这次重制的初稿。B 取自 [#154](https://github.com/InorySun88/moonlit-arcade/pull/154) 合并后的 [kata.js](https://github.com/InorySun88/moonlit-arcade/blob/17ee8e8b5e5cd2c76bb913f8737bb940a7abc7e2/dist/kata.js) 和 [yinling.js](https://github.com/InorySun88/moonlit-arcade/blob/17ee8e8b5e5cd2c76bb913f8737bb940a7abc7e2/dist/yinling.js)。用狮誓流第 1、5、3 张卡的单击轨迹驱动藤乃，在首尾接回双手架势。B 保留了初次转接时的反腕和穿插。这些差异发生在藤乃的骨架上，不能据此判断银绫本人的表现。C 是写入母版和双档的版本。

| 招式 | 命中帧 | A 刃向偏角 | B 刃向偏角 | C 刃向偏角 | 采用的动作 |
| --- | ---: | ---: | ---: | ---: | --- |
| 斜劈 | 783 | 74.83° | 78.10° | 0.08° | 采用新版的高位蓄力。把剑从肩后收至脸前侧上方，留出马尾和狮首甲的空间，踏稳后沿斜线下切。 |
| 横扫 | 881 | 72.02° | 50.54° | 0.26° | 采用新版较平的剑路，保留藤乃的挥击方向，按左袖宽度收紧起手。 |
| 上挑 | 981 | 78.52° | 6.89° | 0.03° | 保留藤乃的蹬地反击，借用新版蓄力时的下沉和上扬轨迹。银绫的腾空更适合追击，这里优先考虑护住身后队友和回到架势的速度。 |

表内为近景 GLB 命中当帧的测量值。三栏按命中时刻对齐。对照片以每秒 30 帧播放 60 fps 的采样，每次命中多停 0.6 秒。审核片段保留蓄力与回架时间，游戏中的数值结算、卡牌时长和援战代码保持原状。

两档均检查命中前后三帧。取离握柄中心 1.1 米处的点，扣除沿剑身方向的速度，比较余下的速度与双刃方向，偏角越接近零越好。后脚在准备时先后撤，发力时绕鞋尖提跟。校验记录各攻击片段 14%–86% 区间内左靴鞋尖锚点的水平位移范围。

## 复核

构建工具沿用 [#153](https://github.com/InorySun88/moonlit-arcade/pull/153) 的母版采样、顶点遮蔽、网格简化与 glTF 打包流程。Node.js 24.4 以上，依赖见锁文件。下列命令以本目录为工作目录。后台重导可用环境变量 `BLENDER` 指定可执行文件。

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 按锁文件安装本目录的工具 |
| `npm test` | 核对离线页内嵌的 GLB、glTF 规范、蒙皮和动作衔接，逐帧检查双档的指定表面、剑尖、掌心锚点、鞋底和裙摆 |
| `npm run build` | 从母版重导双档、统计、两份离线页和校验报告，输出到独立的 `.qa/build-*` |
| `npm run audit` | 对母版逐帧做指定表面的 BVH 相交检查，输出到独立的 `.qa/audit-*` |

[双档数据](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/budget.json)　·　[导出检查](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/validation.json)　·　[母版接触检查](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/contacts.json)　·　[合批前的部件范围](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/ranges.json)　·　[独立 MCP 与重新打开记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/blender/review/session.json)

接触检查涵盖 13 段共 1,567 个采样帧，其中持剑 1,168 帧。母版用 Blender BVH，双档用 Three.js 播放后的顶点和三角形边检查同一份 77 组表面清单。接剑与松手的 524–536、1108–1120 帧之间额外按四分之一帧取样，补测 72 个时刻，包括左手手指和右手的指节护甲。母版另测左腕截面积和扶镜距离。袖口缝合区、叠层接缝和握柄处的手掌、手指允许接触。结果只覆盖列出的部件与采样时刻。握柄误差只衡量掌心锚点，未逐节测量手指与握柄间距。衣发随动作烘焙，未启用运行时物理。
