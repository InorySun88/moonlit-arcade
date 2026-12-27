# 禁典司书·紫微 · 验证

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/viewer.html) · [60 fps 短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/motion.mp4) · [全身四面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/turn.png) · [头部及去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/study.png) · [双手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/details.png) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/beats.png)

[设定与原版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/front.png) · [三档走路](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/walk.png) · [跑步](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/run.png) · [落脚](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/contact.png) · [腾空](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/flight.png) · [握点](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/hold.png) · [轨迹](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/path.png) · [起身](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/recover.png) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/landscape.png)

[逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/frames.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/interpolation.csv) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/hits.csv) · [各骨骼差异、极值帧和源文件摘要](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/validation.json) · [Blender 回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/roundtrip.json) · [重导与演武日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/checks.txt)

### 实际出招

内存旅程中准备手牌、能量、蓄力、护盾与行动条，按入口调用 endTurn、playCard 或 useBoss，走主线 cues 和演武驱动，不读写用户存档。实测 35 个动作入口，42 拍。另列 16 段 Kata_ 移植，共 24 拍，复用原卡时钟，不计为新增卡。 表中帧号从 0 起，保留小数。空拍表示没有伤害拍。

|入口|卡牌或技能|秒|命中帧|轨迹|
|---|---|---:|---|---|
|敌方|逆读 · `lord_3_skill`|1.244|31.32 / 43.68|—|
|敌方|蚀字 · `lord_3_pursuit`|1.038|31.32|—|
|敌方|星刃 · `lord_3_strike`|1.038|31.32|—|
|敌方|虚空星坠 · `lord_3_burst`|1.45|31.32 / 43.68 / 56.04|—|
|敌方|星刃 · `phase_1`|1.038|31.32|—|
|敌方|禁书开卷 · `phase_2`|0.85116|25.682|—|
|敌方|虚空星坠 · `phase_3`|1.3485|29.128 / 40.622 / 52.117|—|
|化身|紫微降临 · `soul_lord_3`|0.531|—|—|
|化身|指北 · `aspect_3_0`|0.6890000000000001|18.12|special · draw · 7 键|
|化身|展卷 · `aspect_3_1`|0.877|29.4|special · sweep · 7 键|
|化身|星图 · `aspect_3_2`|0.8|24.78|special · spin · 7 键|
|化身|占兆 · `aspect_3_3`|0.877|29.4|special · wheel · 7 键|
|化身|星仪 · `aspect_3_4`|0.531|—|—|
|化身|坠星 · `aspect_3_5`|0.6890000000000001|18.12|special · draw · 7 键|
|化身|星纹 · `aspect_3_6`|1.104|29.4 / 43.02|special · flurry · 11 键|
|化身|紫微斗数 · `aspect_3_7`|0.8|24.78|special · spin · 7 键|
|化身|逆读 · `aspect_3_8`|0.531|—|—|
|化身|星群 · `aspect_3_9`|1.389|29.4 / 43.02 / 60.12|special · flurry · 15 键|
|化身|空白页 · `aspect_3_10`|0.6890000000000001|18.12|special · draw · 7 键|
|化身|飞页 · `aspect_3_11`|1.104|29.4 / 43.02|special · flurry · 11 键|
|化身|封页 · `aspect_3_12`|0.531|—|—|
|化身|命盘 · `aspect_3_13`|0.8|24.78|special · spin · 7 键|
|化身|蚀字 · `aspect_3_14`|0.877|29.4|special · hook · 7 键|
|化身|夜观 · `aspect_3_15`|0.6890000000000001|18.12|special · draw · 7 键|
|化身|北斗 · `aspect_3_16`|0.877|29.4|special · sweep · 7 键|
|化身|彗尾 · `aspect_3_17`|0.531|—|—|
|化身|群星逆行 · `aspect_3_18`|1.22|36.36 / 49.98|special · burst · 11 键|
|化身|禁典解放 · `aspect_3_19`|1.674|36.36 / 49.98 / 63.6 / 77.22|special · burst · 19 键|
|契约|禁典司书·紫微·Boss契约 · `boss_lord_3`|0.839|—|—|
|召唤|飞页 · `summon_lord_3_0`|0.839|33.96|—|
|召唤|裂字 · `summon_lord_3_1`|0.839|33.96|—|
|召唤|星轨 · `summon_lord_3_2`|0.839|33.96|—|
|召唤|断章 · `summon_lord_3_3`|0.839|33.96|—|
|召唤|群星逆行 · `summon_lord_3_4`|0.839|33.96|—|
|召唤|禁典 · `summon_lord_3_5`|0.839|33.96|—|

### 读数

原生 42 拍和移植版 24 拍各自的发射点偏差最大均为 0.0001 mm，移植版轴向角差 0°。移植全段原采样发射点最大差 0.0002 mm。右手五指对半径 14.8 mm 的圆柄贴入 0.46–0.80 mm，左手五指展开托星。右手掌心对柄轴关键帧、帧间偏差在记录精度内均为零。单步转腕峰值右 36.15°，左 54.34°。书与身体、裙摆、头发和手臂等的最小采样余量 5.96 mm，星仪 9.69 mm，星核 29.54 mm。裙边离地至少 15.17 mm，武器离地至少 159.90 mm。

两档对照相同相机，步速由银绫同一支撑足相邻帧的前后位移拟合，滑移值是扣除该匀速后的单步采样残差。鞋底最低值使用蒙皮后顶点。武器、衣发的检查以采样点和包络为准，保留设计需要的重叠。没有连续三角面碰撞证明。演武回归使用临时独立浏览器与新存档，页面加载超时上调并启用本机 Metal。
[开卷细节](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/pages.png) · [左手托星仪](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_3/blender/review/other.png)。命中对照是实际触发时刻的施法原点。按 [duel.js](../../../../../dist/duel.js)，本尊与召唤的施法点取左腕。银绫 special 取 [armory.js](../../../../../dist/armory.js) 右掌局部 (1.67, −6.52, 1.47) cm 再沿正 Z 46 cm。两条曲线各自与源相较。原游戏根据对手位置绘制的飞行光迹、破甲飞片和特写镜头没有烘进模型。 Blender 独立回读 180 个探针，最大位置差 0.01490 mm。
