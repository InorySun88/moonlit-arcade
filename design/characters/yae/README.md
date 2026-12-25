# 八重　YAE　·　晚钟

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

《月蚀迷城》　｜　战锤　｜　34 岁　｜　173 cm

[持锤正面原图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/yae-front.png)　·　[高清设定图 10488 × 6098](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/yae-sheet.png)　·　[离线查看器](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/viewer.html)　·　[完整 GLB](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/Yae.glb)　·　[游戏演武](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/demo.html)

蜜栗色长辫垂在左肩，银杏簪下系着两串朱穗。她性子温和，判断东西结不结实却全凭手感。随手敲两下，第三下才舍得用锤。

[八重的三视图、衣装、表情、配饰、战锤和色板（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/yae-sheet.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/yae-sheet.png)

## 持锤与空手

双击下载到本地的 [viewer.html](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/viewer.html) 即可离线查看。浏览器需支持 WebGL 2 和 `DecompressionStream`。七个镜头涵盖全身、头肩、侧面、背面、握柄、晚钟和战靴。拖动旋转，滚轮或双指缩放，右键拖动或双指平移。播放时可切换镜头，拖动时间轴会停在选定帧。空手时双臂自然下垂，手指松开。选「两叩一顿」会自动持锤。

[正面、右侧、空手背面、头肩和手指握持特写（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/yae-3d.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/yae-3d.jpg)

左右以八重本人为准。银杏簪、侧辫、单袖、腰结和长裙片在左，右上臂佩黑金臂环。象牙绸交襟收进黑锦束腰，背面用交叉系带固定。三道朱绳压在裙腰上。前褶、袖口和长摆各有独立的活动空间，长摆向外翻出浅色衬边与朱红内里。

晚钟立在右靴外侧。两端平砧朝左右，正面开铜窗，背面刻银杏。锤头宽 41.4 cm，高 24.8 cm，柄尾铜帽离地 119 cm。右手握在约 101.8 cm 高处，左手轻搭铜帽。移动时双手把锤斜提到身前，锤头朝外，手掌跟随木柄转动。

[颞侧、发簪、辫根、后脑、双手、靴跟、锤头铜窗与背面（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/yae-profile.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/yae-profile.jpg)

## 两叩一顿

左手食指在 0.40 秒、0.85 秒各轻叩一次。第三拍，八重屈膝沉髋，左手从铜帽撤开，绕到下方握住木柄。右手滑到约 87.1 cm，左手握在约 105.4 cm。她借伸腿的力量让锤头离地 6.1 cm，2.20 秒顿回地面。铜舌多摆一回，3.21 秒归中，她才抬眼笑出来。

[两次轻叩、换握、沉髋、起锤、顿地、铜舌余摆和笑容共十二帧（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/two-knocks.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/two-knocks.jpg)

## 月弧中庭演武

[演武页](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/demo.html) 是独立的可选入口。用仓库根目录作为静态 HTTP 服务根目录时，地址为 `/design/characters/yae/demo.html`。它会读取同一份 [城堡](../../../dist/castle.js)、[地图](../../../dist/area.js)、[演武规则](../../../dist/practice.js)和[战锤流派](../../../dist/rules/katana-schools.js)。默认游戏入口、剧情与存档逻辑均保持原状。每次打开只在内存中新建练习副本，关闭页面即丢弃。

桌面用 **WASD** 移动，拖动转向，滚轮缩放。轻按左侧或右侧 **Shift**，松开后持续奔跑，再轻按一次恢复步行。长按不会反复切换。手机横屏用左侧摇杆移动，「奔跑」按钮与键盘共用同一走跑状态。点流派切换九张技能牌，点牌或按 **1–9** 出招。连续选招按输入顺序接续，**Esc** 或「暂停」可暂停及继续。「归位」清空队列、回到中庭并恢复步行。

[走跑、熔心·烬龙、三重奏接管风琴和晶落的游戏截图（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/in-game/yae-actions.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/in-game/yae-actions.jpg)

[游戏动作](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/rehearsal.mjs) 参考 [PR #119](https://github.com/InorySun88/moonlit-arcade/pull/119)，实时取样 [银绫](../../../dist/yinling.js) 的 `pose` 和 `combat`，沿用 [出招轨迹与步法](../../../dist/strikes.js)。八重保留自己的骨长和体态。脚掌滚动时，支点按她的靴跟、前掌和方头轮廓移动。双臂以锤柄上的握点为目标，起手让开下颌，连击按每段命中时机推进，收势回到双手斜提。行走和战斗在演武页生成，不占用 GLB 的两个循环。

[手机横屏模拟，离线预览、进度控制、摇杆奔跑及三流派试招（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/in-game/landscape.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/in-game/landscape.jpg)

## 设定原图

以最终确认的[正面原图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/yae-front.png)为准，背面系带、衣内构造和被遮住的配件根据正面推定。先确定武器的三面与握点，再画空手三视图。总图以发顶和靴底对齐同尺度视图。插画和基础贴图由内置 imagegen 制作，详见[原始提示词与参考顺序](prompts.md)。

| 分组 | 独立原图 |
| --- | --- |
| 专武三视图 | [W01 晚钟 · 正面、右端、背面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/w01-evening-bell.png) |
| 空手三视图 | [V01 空手正面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/v01-front.png) · [V02 空手侧面 · 朝右](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/v02-profile.png) · [V03 空手背面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/v03-back.png) |
| 服装结构 | [C01 交襟与束腰](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/c01-bodice.png) · [C02 单袖与臂环](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/c02-sleeves.png) · [C03 短褶与长摆](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/c03-skirt.png) · [C04 鎏金方头靴](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/c04-boots.png) |
| 表情 | [E01 平静](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/e01-calm.png) · [E02 迷茫](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/e02-confused.png) · [E03 痛苦](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/e03-pain.png) · [E04 悲伤](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/e04-sad.png) · [E05 戒备](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/e05-guard.png) · [E06 震惊](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/e06-shock.png) · [E07 歉疚](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/e07-regret.png) · [E08 释然](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/e08-smile.png) |
| 配饰与武器 | [A01 金叶簪](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/a01-ginkgo.png) · [A02 石榴石耳坠](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/a02-earrings.png) · [A03 侧辫与尾结](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/a03-braid.png) · [A04 朱绳与腰扣](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/a04-obi.png) · [A05 菱纹腿环](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/a05-bands.png) · [A06 铜帽与胡桃木](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/a06-cap.png) · [A07 铜窗与悬舌](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/a07-head.png) |

以下 sRGB 色样直接取自 1024 × 1536 的持锤正面原图，坐标从左上角 (0, 0) 起算。

| 蜜栗发 | 琥珀瞳 | 象牙绸 | 墨锦 | 朱绳 | 银杏金 | 胡桃木 | 铜舌 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `#B06A52` | `#DD8250` | `#FDEADE` | `#443240` | `#B73C34` | `#FDD293` | `#8C544A` | `#FBA582` |
| 716, 279 | 548, 144 | 514, 341 | 587, 643 | 631, 784 | 589, 565 | 300, 844 | 308, 1389 |

## 从源码重建

在完整仓库的根目录运行以下命令。需要 Node.js 22.12 或以上版本，实测使用 Node.js 26.4。四项构建依赖固定在 [package.json](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/package.json) 内。macOS 会调用系统的 `sips` 压缩贴图，其他环境会保留 PNG，因此文件大小可能不同。

```sh
cd design/characters/yae/model && npm install && npm run build && npm test
```

| 文件 | 内容 |
| --- | --- |
| [yae.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/yae.mjs) · [motion.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/motion.mjs) | 头骨和面部剖面、分束编发、躯干、分指手掌、衣片与内衬、靴楦、骨架与蒙皮。手指有放松、抓握、搭帽、叩击与换握形状。 |
| [sculta.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/sculta.mjs) · [Yae.sculta](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/Yae.sculta) | 以厘米为单位，Z 轴向上。Sculta 严格检查 26 件闭合实体，共 6,428 个三角面。包括平砧、带凹腔的锤壳、铜窗、转轴、铜舌、柄件、靴跟和靴扣。 |
| [六张贴图](https://github.com/InorySun88/moonlit-arcade/tree/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model) | [脸](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/face.png) · [发束](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/hair.png) · [织锦与内衬](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/brocade.png) · [交襟束腰](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/c01-bodice.png) · [靴筒](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/c04-boots.png) · [木纹与金属](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/studies/w01-evening-bell.png) |
| [build.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/build.mjs) · [Yae.glb](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/Yae.glb) | 米制，Y 轴向上，正面朝 +Z。545,422 个三角面、308,866 个顶点，其中 284,217 个有蒙皮。共用一套 31 关节骨架。独立刚体 `EveningBell` 下的 `Clapper` 绕铜轴摆动。 |
| [stage.html](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/stage.html) · [stage.js](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/stage.js) | 生成 [viewer.html](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/viewer.html)，内嵌同一份 GLB、Three.js、许可证和空手放松的待机轨道。GLB 只有 `Idle` 和 `TwoKnocks`，各循环 5 秒。 |
| [field.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/field.mjs) · [yae.bin](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/yae.bin) | 复用同一份网格与骨架，简化并合批为 114,949 个三角面、58 个网格，保留变形目标和独立锤件。由[演武脚本](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/demo.mjs)按需加载。 |

## 检查记录

演武的[输入回归](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/check-input.mjs)使用 Playwright 和 Chromium。仓库根目录已通过本地 HTTP 提供服务时，可在根目录运行 `node design/characters/yae/model/check-input.mjs http://127.0.0.1:8416`，端口按实际服务替换。

| 项目 | 本次结果 |
| --- | --- |
| [GLB 回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/check.mjs) | Khronos glTF Validator 为 0 错误、0 警告。仅有贴图边长非二次幂的 `IMAGE_NPOT_DIMENSIONS` 提示。六张图全部内嵌，蒙皮权重归一，关节索引和数值范围通过检查，两段动画首尾相接。 |
| 接触与承重 | 按 240 Hz 回读导出动作和顶点。两次接触分开，待机锤头漂移为 0，最低点未穿地。右靴与近侧平砧最小横向间距 1.28 cm。双脚落地最大误差约 0.07 mm，握持中心偏离柄轴最多约 0.05 mm，指腹与铜帽的最大重合深度约 0.05 mm。 |
| 衣料与铜舌 | 按 60 Hz 采样。长摆离地至少 1.71 cm。以大腿骨段外扩 9.9 cm 估算，屈膝时前裙取样点仍在包围范围外。锤头落地后铜舌过中线两次，铜舌下端与窗内缘保留至少 1.36 cm。 |
| [演武回放](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yae/model/check-game.mjs) | 实际读取精简包与游戏规则。步行、奔跑、停步及熔心流、暮钟流、晶脉流各 9 招共 4,161 帧。双手握点、肩部移动、靴底、拖尾与锤头高度通过检查。头发顶点与握柄及铜帽的保守轮廓最小间距约 4.5 mm。练习前后原始角色数据一致。 |
| 演武输入 | 按住 W，轻按左 Shift 并松开后持续奔跑，再轻按右 Shift 恢复步行。重复按键只在松开时切换一次，Shift+Tab 不切换。「奔跑」按钮与键盘同步，横屏摇杆松开后停步，归位恢复步行。 |
| 浏览器 | Chromium 桌面 1280 × 800 和横屏触控模拟 844 × 390。断网从本地文件载入，实测旋转、缩放、七镜头、持锤与空手、循环、暂停和时间轴。演武实测技能连放、暂停和归位，27 张牌逐一可用。全卡和闯关的主存档、备份均未发生读写，四个测试标记保持不变。 |

**范围与已知限制**　手机使用浏览器触屏模拟，未做真机性能测量。头发、长摆和单袖随骨骼摆动，未做全身布料碰撞模拟。衣片检查采用顶点取样和大腿包围范围，极端转身或狭窄场地可能出现局部重叠。游戏演武需要同仓库的 HTTP 资源，单文件离线版只承担模型和动作预览。
