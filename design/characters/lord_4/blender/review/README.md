# 断弦舞后·幻纱 · 验证

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/viewer.html) · [60 fps 短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/motion.mp4) · [全身四面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/turn.png) · [头部及去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/study.png) · [双手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/details.png) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/beats.png)

[设定与原版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/front.png) · [三档走路](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/walk.png) · [跑步](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/run.png) · [落脚](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/contact.png) · [腾空](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/flight.png) · [握点](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/hold.png) · [轨迹](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/path.png) · [起身](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/recover.png) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/landscape.png)

[逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/frames.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/interpolation.csv) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/hits.csv) · [各骨骼差异、极值帧和源文件摘要](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/validation.json) · [Blender 回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/roundtrip.json) · [重导与演武日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/checks.txt)

### 实际出招

内存旅程中准备手牌、能量、蓄力、护盾与行动条，按入口调用 endTurn、playCard 或 useBoss，走主线 cues 和演武驱动，不读写用户存档。实测 35 个动作入口，62 拍。另列 16 段 Kata_ 移植，共 37 拍，复用原卡时钟，不计为新增卡。 表中帧号从 0 起，保留小数。空拍表示没有伤害拍。

|入口|卡牌或技能|秒|命中帧|轨迹|
|---|---|---:|---|---|
|敌方|双弧 · `lord_4_skill`|1.45|31.32 / 43.68 / 56.04|—|
|敌方|回旋 · `lord_4_pursuit`|1.038|31.32|—|
|敌方|起舞 · `lord_4_strike`|1.244|31.32 / 43.68|—|
|敌方|终幕圆舞曲 · `lord_4_burst`|1.862|31.32 / 43.68 / 56.04 / 68.4 / 80.76|—|
|敌方|起舞 · `phase_1`|1.244|31.32 / 43.68|—|
|敌方|红绸缚足 · `phase_2`|0.85116|25.682|—|
|敌方|终幕圆舞曲 · `phase_3`|1.7316600000000002|29.128 / 40.622 / 52.117 / 63.612 / 75.107|—|
|化身|幻纱降临 · `soul_lord_4`|0.531|—|—|
|化身|踏光 · `aspect_4_0`|0.718|15.24 / 25.68|daggers · flurry · 11 键|
|化身|回月 · `aspect_4_1`|0.718|15.24 / 25.68|daggers · flurry · 11 键|
|化身|碎步 · `aspect_4_2`|0.95|15.24 / 25.68 / 39.6|daggers · flurry · 15 键|
|化身|滑步 · `aspect_4_3`|0.703|24.78|daggers · wheel · 7 键|
|化身|提裙 · `aspect_4_4`|0.531|—|—|
|化身|转身 · `aspect_4_5`|0.718|15.24 / 25.68|daggers · flurry · 11 键|
|化身|快板 · `aspect_4_6`|0.95|15.24 / 25.68 / 39.6|daggers · flurry · 15 键|
|化身|小夜曲 · `aspect_4_7`|0.544|15.24|daggers · rise · 7 键|
|化身|夜幕 · `aspect_4_8`|0.531|—|—|
|化身|银蝶 · `aspect_4_9`|0.718|15.24 / 25.68|daggers · flurry · 11 键|
|化身|醉步 · `aspect_4_10`|0.592|18.12|daggers · draw · 7 键|
|化身|燃烛 · `aspect_4_11`|0.95|15.24 / 25.68 / 39.6|daggers · flurry · 15 键|
|化身|谢幕礼 · `aspect_4_12`|0.531|—|—|
|化身|双影 · `aspect_4_13`|0.718|15.24 / 25.68|daggers · flurry · 11 键|
|化身|旋踵 · `aspect_4_14`|0.544|15.24|daggers · rise · 7 键|
|化身|夜阑 · `aspect_4_15`|0.592|18.12|daggers · draw · 7 键|
|化身|弦切 · `aspect_4_16`|1.124|15.24 / 25.68 / 39.6 / 50.04|daggers · flurry · 19 键|
|化身|独舞 · `aspect_4_17`|0.531|—|—|
|化身|断弦华尔兹 · `aspect_4_18`|1.3559999999999999|22.2 / 32.64 / 43.08 / 53.52 / 63.96|daggers · burst · 23 键|
|化身|落幕千刃 · `aspect_4_19`|1.182|22.2 / 32.64 / 43.08 / 53.52|daggers · burst · 19 键|
|契约|断弦舞后·幻纱·Boss契约 · `boss_lord_4`|0.839|—|—|
|召唤|起拍 · `summon_lord_4_0`|0.839|33.96|—|
|召唤|回旋 · `summon_lord_4_1`|0.839|33.96|—|
|召唤|舞刃 · `summon_lord_4_2`|0.839|33.96|—|
|召唤|交错 · `summon_lord_4_3`|0.839|33.96|—|
|召唤|断弦急奏 · `summon_lord_4_4`|0.839|33.96|—|
|召唤|终幕 · `summon_lord_4_5`|0.839|33.96|—|

### 读数

原生 62 拍两侧环测点最大差 0.0002 mm。移植 37 拍两侧刀尖最大差 0.0001 mm，刃轴差为 0°。移植命中时两臂相对源上臂和前臂方向差均值 11.19°、12.88°，峰值 37.22°、38.36°。逐样本局部转腕峰值右 68.00°、左 63.70°。半径 13.45 mm 的柄轴与掌心重合，两档十指相对圆柄为 −0.80 至 +0.89 mm。负值是软接触留量。武器与手臂、裙摆、臂纱、发束的最小采样间隙分别为 1.01、2.09、1.29、18.27 mm，左右武器间 11.05 mm。两条舞绸相对躯干和腿的胶囊包络余量 23.03 mm，离地 70.19 mm。裙边离地至少 14.00 mm，金环离地至少 51.58 mm。

两档对照相同相机，步速由银绫同一支撑足相邻帧的前后位移拟合，滑移值是扣除该匀速后的单步采样残差。鞋底最低值使用蒙皮后顶点。武器、衣发的检查以采样点和包络为准，保留设计需要的重叠。没有连续三角面碰撞证明。演武回归使用临时独立浏览器与新存档，页面加载超时上调并启用本机 Metal。
[舞绸](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/sash.png) · [左手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/other.png) · [移植同拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_4/blender/review/borrow.png)。环上测点取 [regalia.js](../../../../../dist/regalia.js) 外侧径向中点，局部 (±297.5, 0, 9) mm。短刃取 [armory.js](../../../../../dist/armory.js) 掌心局部 (±16.7, −65.2, 14.7) mm 再沿正 Z 延长 540 mm，量两手独立误差。对应动作保留相同秒数和小数命中帧。测点用来复核轨迹，卡牌伤害仍由主线规则判定。 Blender 两档回读 213 个姿势探针，最大位置差 0.01854 mm。
