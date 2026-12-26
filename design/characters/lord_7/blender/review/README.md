# 逆时钟匠·烬日 · 验证

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/viewer.html) · [60 fps 短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/motion.mp4) · [全身四面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/turn.png) · [头部及去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/study.png) · [双手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/details.png) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/beats.png)

[设定与原版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/front.png) · [三档走路](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/walk.png) · [跑步](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/run.png) · [落脚](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/contact.png) · [腾空](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/flight.png) · [握点](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/hold.png) · [轨迹](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/path.png) · [起身](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/recover.png) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/landscape.png)

[逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/frames.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/interpolation.csv) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/hits.csv) · [各骨骼差异、极值帧和源文件摘要](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/validation.json) · [Blender 回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/roundtrip.json) · [重导与演武日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/checks.txt)

### 实际出招

内存旅程中准备手牌、能量、蓄力、护盾与行动条，按入口调用 endTurn、playCard 或 useBoss，走主线 cues 和演武驱动，不读写用户存档。实测 35 个动作入口，65 拍。另列 16 段 Kata_ 移植，共 27 拍，复用原卡时钟，不计为新增卡。 表中帧号从 0 起，保留小数。空拍表示没有伤害拍。

|入口|卡牌或技能|秒|命中帧|轨迹|
|---|---|---:|---|---|
|敌方|发条上弦 · `lord_7_skill`|1.038|31.32|—|
|敌方|跳秒 · `lord_7_pursuit`|1.038|31.32|—|
|敌方|刻漏 · `lord_7_strike`|1.244|31.32 / 43.68|—|
|敌方|末日十二响 · `lord_7_burst`|3.3040000000000003|31.32 / 43.68 / 56.04 / 68.4 / 80.76 / 93.12 / 105.48 / 117.84 / 130.2 / 142.56 / 154.92 / 167.28|—|
|敌方|刻漏 · `phase_1`|1.244|31.32 / 43.68|—|
|敌方|倒转时针 · `phase_2`|1.0200799999999999|25.682 / 35.818|—|
|敌方|末日十二响 · `phase_3`|3.0727200000000003|29.128 / 40.622 / 52.117 / 63.612 / 75.107 / 86.602 / 98.096 / 109.591 / 121.086 / 132.581 / 144.076 / 155.57|—|
|化身|烬日降临 · `soul_lord_7`|0.531|—|—|
|化身|上弦 · `aspect_7_0`|0.64|18.12|bow · draw · 7 键|
|化身|时针 · `aspect_7_1`|0.8660000000000001|31.68|bow · sweep · 7 键|
|化身|追秒 · `aspect_7_2`|1.1260000000000001|31.68 / 47.28|bow · flurry · 11 键|
|化身|倒走 · `aspect_7_3`|0.8660000000000001|31.68|bow · wheel · 7 键|
|化身|校时 · `aspect_7_4`|0.531|—|—|
|化身|月轮 · `aspect_7_5`|0.751|24.78|bow · spin · 7 键|
|化身|飞摆 · `aspect_7_6`|1.4440000000000002|31.68 / 47.28 / 66.36|bow · flurry · 15 键|
|化身|归零 · `aspect_7_7`|0.8660000000000001|31.68|bow · cross · 7 键|
|化身|停摆 · `aspect_7_8`|0.531|—|—|
|化身|发条 · `aspect_7_9`|0.8660000000000001|31.68|bow · hook · 7 键|
|化身|表盘 · `aspect_7_10`|0.751|24.78|bow · spin · 7 键|
|化身|连星针 · `aspect_7_11`|1.1260000000000001|31.68 / 47.28|bow · flurry · 11 键|
|化身|调速 · `aspect_7_12`|0.531|—|—|
|化身|擒纵 · `aspect_7_13`|0.8660000000000001|31.68|bow · wheel · 7 键|
|化身|子夜 · `aspect_7_14`|0.751|24.78|bow · spin · 7 键|
|化身|穿云 · `aspect_7_15`|0.64|18.12|bow · draw · 7 键|
|化身|追溯 · `aspect_7_16`|0.8660000000000001|31.68|bow · sweep · 7 键|
|化身|沙漏 · `aspect_7_17`|0.531|—|—|
|化身|终焉十二刻 · `aspect_7_18`|2.0220000000000002|38.64 / 54.24 / 69.84 / 85.44 / 101.04|bow · burst · 23 键|
|化身|昨日重演 · `aspect_7_19`|1.762|38.64 / 54.24 / 69.84 / 85.44|bow · burst · 19 键|
|契约|逆时钟匠·烬日·Boss契约 · `boss_lord_7`|0.839|—|—|
|召唤|刻针 · `summon_lord_7_0`|0.839|33.96|—|
|召唤|跳秒 · `summon_lord_7_1`|0.839|33.96|—|
|召唤|逆摆 · `summon_lord_7_2`|0.839|33.96|—|
|召唤|碎轮 · `summon_lord_7_3`|0.839|33.96|—|
|召唤|齿轮绞合 · `summon_lord_7_4`|0.839|33.96|—|
|召唤|时停 · `summon_lord_7_5`|0.839|33.96|—|

### 读数

65 个本尊及其他原生伤害拍的杖尖最大误差 0.0001 mm。27 个弓术伤害拍可见箭头位置误差最大 0.0003 mm。弓把与弦端位置偏差各在 0.0001 mm 内，满弦右手 0.0002 mm。左腕调弓避开膝甲，命中时弓向差最大 8.98°，全段最大 22.31°，命中手腕偏移最大 81.25 mm。两档测得右、左腕相邻原采样最大转角 33.52° 和 50.57°。加测插值后杖弓偏握轴最多 0.72 mm，指腹在杖柄表面内 0.31–0.80 mm。杖弓距衣、发饰、翼和手臂的包络最小各 34.86、7.55、18.70、10.84 mm，距地最小 4.64 mm，裙摆最小 7.86 mm。飞箭和弓弦核对节点轨迹，未逐三角形检查弦穿衣。

两档对照相同相机，步速由银绫同一支撑足相邻帧的前后位移拟合，滑移值是扣除该匀速后的单步采样残差。鞋底最低值使用蒙皮后顶点。武器、衣发的检查以采样点和包络为准，保留设计需要的重叠。没有连续三角面碰撞证明。演武回归使用临时独立浏览器与新存档，页面加载超时上调并启用本机 Metal。
[日晷](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/sun.png) · [金翼背面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/wings.png) · [左手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/other.png) · [银绫弓术](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_7/blender/review/borrow.png)。[armory.js](../../../../../dist/armory.js) 的弓臂和箭网格直接取自实装。记录左掌弓把、弦端及五个箭节点的位置、姿态和显隐，按同一卡牌的时间回放，保留单箭、三箭和五箭。命中用实例箭头，杖尖用本地轴 +1139 mm，位置及旋转误差见表。弓弦为两个可变形网格。 两次独立重导各核对 206 个姿势探针，最大坐标差 0.00901 mm。
