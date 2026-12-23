# 椿　TSUBAKI

[Blender 重制与实测](blender/README.md)　·　[全身工程](blender/Tsubaki.blend)　·　[同步对照](blender/viewer.html)　·　[动作短片](blender/review/motion.mp4)

《月蚀迷城》鞭系 NPC　·　28 岁　·　171 厘米　·　专武「返棘」

[离线查看器](model/viewer.html)　·　[三维模型](model/Tsubaki.glb)　·　[一圈归掌视频](review/return.mp4)　·　[高清设定总图](tsubaki-sheet.png)　·　[获批正面](tsubaki-front.png)

椿把乌发收成左侧低髻，鬓边压着一朵白山茶。她略抬下巴，酒红色的眼睛微微眯起，唇角还带着一点笑。她最讨厌把话说第二遍。只要那圈鞭子收回掌心，她的耐性也就用完了。

![椿持鞭正面、右侧面、背面，取自三维模型](review/turnaround.jpg)

## 游戏内试演

游戏中打开牌组（J）→「演武场」→「换角色」选择椿。原来的独立场地仍可用地址参数 `?demo=tsubaki` 进入。全卡档和闯关档共用这个独立场地。试演不读取或写入冒险存档，不触发开场剧情、任务和随机遇敌。退出后回到原模式的标题页。

| 操作 | 键鼠 | 触屏 |
| --- | --- | --- |
| 移动和切换走跑 | WASD、Shift | 左侧摇杆、疾跑键 |
| 查看人物 | P 切换特写、全身与跟随 | 眼睛按钮 |
| 进入演武场 | E 或「返棘 · 试招」 | 「返棘 · 试招」 |
| 切换流派与出招 | 左下选流派，数字 1–9 出招 | 左下选流派，点牌查看，再点或上滑出招 |
| 返回场地 | 「退出演武」 | 「退出演武」 |

默认使用回环流，另有荆棘流和惊雷流，每流派九招。动作跟随游戏原有的技能和命中时机，椿用右手引出鞭身，左掌放圈、避让、接回余长。换敌和重置试招只作用于当前演武。

[走跑与落脚](review/field.jpg)　·　[三流派动作](review/whip-schools.jpg)　·　[沉沙接潮汐](review/coil-chain.jpg)　·　[手机横屏触控](review/guest-mobile.jpg)

## 造型与握持

[胸廓、锁骨与交襟近景](review/bodice.jpg)　·　[获批原画](tsubaki-front.png)　·　[交领绒衣结构](studies/c01-bodice.png)

左右按椿本人计算。左鬓是象牙白山茶，右耳垂一枚金滴。暗莓红绒裙前襟交叠，背领下落。黑金宽带束腰，双股系绳的金垂头落在左侧。右侧开衩露出腿和尖头长靴。右腰的收鞭扣以皮袢和金属环悬挂，持武时袋口朝上敞开。

右手沿用第六版握姿，以[获批正面](tsubaki-front.png)的直柄和面容为准。花苞在小指侧，鞭根从拇指与食指侧的金箍引出。深酒红八股编皮由粗渐细，从膝前垂成 U 形，余长两圈搭在左掌，象牙白尾梢垂在圈外。收纳时花苞向上，根部金箍向下入扣，卷束贴着右胯外侧。武器三视图展示收束后的形状，携带方向据皮扣和握点推定。

![椿头肩、右手直柄与左掌双圈](review/portrait-grip.jpg)

## 一圈归掌

左掌松开，右腕在身侧带出一圈低而宽的弧线。波峰传到白梢后，她放慢手腕，让鞭身中段落回左掌。双手分两次收完余长，左指轻合。

[完整循环视频](review/return.mp4)为固定机位，时长 7.2 秒。下图按动作阶段另选机位，截自同一个 GLB 动画。

![放圈、外带、展开、追梢、减速、落掌、盘鞭和合指](review/return.jpg)

## 三维资产

[查看器](model/viewer.html)可单独保存，双击即能断网打开。拖动旋转，滚轮或双指缩放，右键、按住 Shift 拖动或双指平移。双击恢复全身镜头。拖动进度条可停帧，倍率支持原速、半速和四分之一速。切换空手会放松手指并回到待机，选「一圈归掌」「握柄」或「托圈」会恢复持鞭。

[空手三视图](review/unarmed.jpg)　·　[松指与落脚](review/hands.jpg)　·　[发髻、闭眼、皮扣与靴底](review/details.jpg)　·　[桌面](review/desktop.png)　·　[手机横屏](review/mobile-landscape.png)

[模型源码、依赖与验收记录](model/README.md)包含可重建的 [Sculta 硬件](model/Tsubaki.sculta)、带双蒙皮和两段动画的 [Tsubaki.glb](model/Tsubaki.glb)、离线查看器与游戏试演用的精简模型。走跑和试招动作由游戏实时驱动，离线版仍预览待机和「一圈归掌」。

## 设定图

[高清 PNG · 10488 × 6098](tsubaki-sheet.png)　·　[预览 JPG · 4200 × 2442](tsubaki-sheet.jpg)　·　[图稿与修订提示](prompts.md)

![椿的三视图、服装、表情、武器分件和色板](tsubaki-sheet.jpg)

| 类别 | 独立原图 |
| --- | --- |
| 等身三视图 | [V01 正面](studies/v01-front.png) · [V02 右向侧面](studies/v02-profile.png) · [V03 背面](studies/v03-back.png) |
| 服装结构 | [C01 交领绒衣](studies/c01-bodice.png) · [C02 绣金窄袖](studies/c02-sleeves.png) · [C03 山茶纹长裙](studies/c03-skirt.png) · [C04 描金长靴](studies/c04-boots.png) |
| 表情 | [E01 平静](studies/e01-calm.png) · [E02 迷茫](studies/e02-confused.png) · [E03 痛苦](studies/e03-pain.png) · [E04 悲伤](studies/e04-sorrow.png) · [E05 戒备](studies/e05-guarded.png) · [E06 震惊](studies/e06-shock.png) · [E07 歉疚](studies/e07-remorse.png) · [E08 释然](studies/e08-relief.png) |
| 配饰与专武 | [A01 白山茶簪](studies/a01-camellia.png) · [A02 金滴耳坠](studies/a02-drop.png) · [A03 收鞭皮扣](studies/a03-keeper.png) · [A04 绣花宽带](studies/a04-obi.png) · [A05 花苞鞭柄](studies/a05-grip.png) · [A06 八股鞭梢](studies/a06-fall.png) · [A07 返棘 · 三视图](studies/a07-whip.png) |

## sRGB 色板

颜色直接取自 1024 × 1536 的获批持鞭正面，坐标原点在左上角，从 0 起算。丝绒的暗部和受光面随褶皱变化。

| 取样部位 | 色值 | 像素坐标 (x, y) |
| --- | --- | --- |
| 乌发 | `#36222B` | 577, 166 |
| 酒红瞳 | `#9A3B42` | 473, 137 |
| 莓红绒 | `#66172A` | 545, 821 |
| 山茶绣 | `#A52A42` | 617, 1169 |
| 黑金缎 | `#352930` | 477, 447 |
| 编皮 | `#863041` | 245, 879 |
| 象牙白 | `#FEECEB` | 582, 83 |
| 鎏金 | `#E0996C` | 241, 824 |
