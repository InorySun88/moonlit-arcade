# 断桥幽骑女王 · 验证

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/viewer.html) · [60 fps 短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/motion.mp4) · [全身四面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/turn.png) · [头部及去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/study.png) · [双手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/details.png) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/beats.png)

[设定与原版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/front.png) · [三档走路](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/walk.png) · [跑步](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/run.png) · [落脚](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/contact.png) · [腾空](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/flight.png) · [握点](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/hold.png) · [轨迹](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/path.png) · [起身](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/recover.png) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/landscape.png)

[逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/frames.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/interpolation.csv) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/hits.csv) · [各骨骼差异、极值帧和源文件摘要](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/validation.json) · [Blender 回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/roundtrip.json) · [重导与演武日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_1/blender/review/checks.txt)

### 实际出招

内存旅程中准备手牌、能量、蓄力、护盾与行动条，按入口调用 endTurn、playCard 或 useBoss，走主线 cues 和演武驱动，不读写用户存档。实测 35 个动作入口，36 拍。另列 16 段 Kata_ 移植，共 21 拍，复用原卡时钟，不计为新增卡。 表中帧号从 0 起，保留小数。空拍表示没有伤害拍。

|入口|卡牌或技能|秒|命中帧|轨迹|
|---|---|---:|---|---|
|敌方|空盔礼 · `lord_1_skill`|1.038|31.32|—|
|敌方|断魂 · `lord_1_pursuit`|1.038|31.32|—|
|敌方|刑刃 · `lord_1_strike`|1.038|31.32|—|
|敌方|断桥之誓 · `lord_1_burst`|1.244|31.32 / 43.68|—|
|敌方|刑刃 · `phase_1`|1.038|31.32|—|
|敌方|斩首令 · `phase_2`|0.85116|25.682|—|
|敌方|断桥之誓 · `phase_3`|1.15692|29.128 / 40.622|—|
|化身|幽骑降临 · `soul_lord_1`|0.531|—|—|
|化身|策马 · `aspect_1_0`|1.027|28.68|greatsword · pierce · 7 键|
|化身|勒缰 · `aspect_1_1`|1.027|28.68|greatsword · slip · 7 键|
|化身|冲锋 · `aspect_1_2`|1.027|28.68|greatsword · pierce · 7 键|
|化身|回刃 · `aspect_1_3`|1.3929999999999998|28.68 / 50.64|greatsword · slip · 11 键|
|化身|战旗 · `aspect_1_4`|0.531|—|—|
|化身|疾驰 · `aspect_1_5`|1.027|28.68|greatsword · pierce · 7 键|
|化身|折戟 · `aspect_1_6`|1.027|28.68|greatsword · slip · 7 键|
|化身|践踏 · `aspect_1_7`|1.027|28.68|greatsword · rise · 7 键|
|化身|拒马 · `aspect_1_8`|0.531|—|—|
|化身|斩旗 · `aspect_1_9`|1.027|28.68|greatsword · hook · 7 键|
|化身|回身斩 · `aspect_1_10`|1.027|28.68|greatsword · slip · 7 键|
|化身|破阵 · `aspect_1_11`|1.027|28.68|greatsword · pierce · 7 键|
|化身|拦缰 · `aspect_1_12`|0.531|—|—|
|化身|断桥 · `aspect_1_13`|1.103|33.24|greatsword · spin · 7 键|
|化身|飞骑 · `aspect_1_14`|1.3929999999999998|28.68 / 50.64|greatsword · pierce · 11 键|
|化身|还鞘 · `aspect_1_15`|1.027|28.68|greatsword · slip · 7 键|
|化身|王旗坠 · `aspect_1_16`|1.027|28.68|greatsword · sweep · 7 键|
|化身|铁衣 · `aspect_1_17`|0.531|—|—|
|化身|百骑奔流 · `aspect_1_18`|1.1429999999999998|35.64|greatsword · burst · 7 键|
|化身|无首行刑 · `aspect_1_19`|2.2409999999999997|35.64 / 57.6 / 79.56 / 101.52|greatsword · burst · 19 键|
|契约|断桥幽骑女王·Boss契约 · `boss_lord_1`|0.839|—|—|
|召唤|踏影 · `summon_lord_1_0`|0.839|33.96|—|
|召唤|冲锋 · `summon_lord_1_1`|0.839|33.96|—|
|召唤|斩旗 · `summon_lord_1_2`|0.839|33.96|—|
|召唤|断桥 · `summon_lord_1_3`|0.839|33.96|—|
|召唤|亡骑突阵 · `summon_lord_1_4`|0.839|33.96|—|
|召唤|碎誓 · `summon_lord_1_5`|0.839|33.96|—|

### 读数

两档 36 个原生命中拍相对各自原版剑尖最大差 0.0001 mm。另 21 个大剑移植命中拍相对源剑轴横向最大差 0.0001 mm，方向差 0°，轴向长度差见总说明。全段相对银绫原剑尖峰值 629.58 mm，右腕位置与源最大差 518.32 mm，单步腕部转角峰值右 54.24°、左 53.00°。两只手各五个连通指件，距半径 14.65 mm 的柄面最近点有 0.06–0.80 mm 贴入，装饰缠带另有交叠。握持阶段掌心轴偏差关键帧最大 0.0001 mm，帧间最大 0.854 mm。兵刃包络到身体、披风裙摆、发、手臂的采样余量至少分别为 2.24 / 5.35 / 4.85 / 17.36 mm。布边最低 6.45 mm，插地最深 429.59 mm。

两档对照相同相机，步速由银绫同一支撑足相邻帧的前后位移拟合，滑移值是扣除该匀速后的单步采样残差。鞋底最低值使用蒙皮后顶点。武器、衣发的检查以采样点和包络为准，保留设计需要的重叠。没有连续三角面碰撞证明。演武回归使用临时独立浏览器与新存档，页面加载超时上调并启用本机 Metal。
按 [knockdown.js](../../../../../dist/knockdown.js) 的 rider / stake，倒地时右手离柄放到腿上，左手扶剑。仅 Recover 的 0.525–1.56 秒允许剑尖插地。独立 Blender 回读 171 个姿势探针的最大差为 0.00535 mm。
