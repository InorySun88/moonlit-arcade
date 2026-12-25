# 无声主教·霜冠 · 验证

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/viewer.html) · [60 fps 短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/motion.mp4) · [全身四面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/turn.png) · [头部及去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/study.png) · [双手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/details.png) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/beats.png)

[设定与原版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/front.png) · [三档走路](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/walk.png) · [跑步](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/run.png) · [落脚](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/contact.png) · [腾空](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/flight.png) · [握点](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/hold.png) · [轨迹](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/path.png) · [起身](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/recover.png) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/landscape.png)

[逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/frames.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/interpolation.csv) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/hits.csv) · [各骨骼差异、极值帧和源文件摘要](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/validation.json) · [Blender 回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/roundtrip.json) · [重导与演武日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_2/blender/review/checks.txt)

### 实际出招

内存旅程中准备手牌、能量、蓄力、护盾与行动条，按入口调用 endTurn、playCard 或 useBoss，走主线 cues 和演武驱动，不读写用户存档。实测 35 个动作入口，41 拍。另列 16 段 Kata_ 移植，共 22 拍，复用原卡时钟，不计为新增卡。 表中帧号从 0 起，保留小数。空拍表示没有伤害拍。

|入口|卡牌或技能|秒|命中帧|轨迹|
|---|---|---:|---|---|
|敌方|魂灯 · `lord_2_skill`|1.038|31.32|—|
|敌方|残响 · `lord_2_pursuit`|1.038|31.32|—|
|敌方|灵矛 · `lord_2_strike`|1.244|31.32 / 43.68|—|
|敌方|安魂弥撒 · `lord_2_burst`|1.45|31.32 / 43.68 / 56.04|—|
|敌方|灵矛 · `phase_1`|1.244|31.32 / 43.68|—|
|敌方|缄口祷言 · `phase_2`|0.85116|25.682|—|
|敌方|安魂弥撒 · `phase_3`|1.3485|29.128 / 40.622 / 52.117|—|
|化身|霜冠降临 · `soul_lord_2`|0.531|—|—|
|化身|晨祷 · `aspect_2_0`|0.893|18.12|hammer · draw · 7 键|
|化身|唱名 · `aspect_2_1`|1.101|30.6|hammer · sweep · 7 键|
|化身|钟摆 · `aspect_2_2`|1.145|33.24|hammer · spin · 7 键|
|化身|圣槌 · `aspect_2_3`|1.145|33.24|hammer · wheel · 7 键|
|化身|封霜 · `aspect_2_4`|0.531|—|—|
|化身|晚祷 · `aspect_2_5`|0.893|18.12|hammer · draw · 7 键|
|化身|石像鸣 · `aspect_2_6`|1.101|30.6|hammer · sweep · 7 键|
|化身|忏悔 · `aspect_2_7`|1.488|30.6 / 53.82|hammer · flurry · 11 键|
|化身|洗礼 · `aspect_2_8`|0.531|—|—|
|化身|颂歌 · `aspect_2_9`|1.145|33.24|hammer · spin · 7 键|
|化身|寒星 · `aspect_2_10`|1.933|30.6 / 53.82 / 80.52|hammer · flurry · 15 键|
|化身|碎冰钟 · `aspect_2_11`|1.101|30.6|hammer · sweep · 7 键|
|化身|缄默 · `aspect_2_12`|0.531|—|—|
|化身|守夜 · `aspect_2_13`|1.145|33.24|hammer · wheel · 7 键|
|化身|宣谕 · `aspect_2_14`|1.101|30.6|hammer · rise · 7 键|
|化身|落锤 · `aspect_2_15`|0.893|18.12|hammer · draw · 7 键|
|化身|白银祷文 · `aspect_2_16`|1.145|33.24|hammer · spin · 7 键|
|化身|终祷 · `aspect_2_17`|0.531|—|—|
|化身|末世钟声 · `aspect_2_18`|1.217|37.56|hammer · burst · 7 键|
|化身|极夜弥撒 · `aspect_2_19`|2.378|37.56 / 60.78 / 84 / 107.22|hammer · burst · 19 键|
|契约|无声主教·霜冠·Boss契约 · `boss_lord_2`|0.839|—|—|
|召唤|鸣铃 · `summon_lord_2_0`|0.839|33.96|—|
|召唤|寒星 · `summon_lord_2_1`|0.839|33.96|—|
|召唤|冰棱 · `summon_lord_2_2`|0.839|33.96|—|
|召唤|静默 · `summon_lord_2_3`|0.839|33.96|—|
|召唤|圣钟回响 · `summon_lord_2_4`|0.839|33.96|—|
|召唤|霜冠 · `summon_lord_2_5`|0.839|33.96|—|

### 读数

对齐镜像原版的 41 个权杖命中拍，杖尖偏差最大 0.0001 mm。22 个重锤移植拍相对银绫原锤触点最大差 35.19 mm，轴向角差 0°，侧向差 0.71 mm，相对只换等长重锤的目标最大差 198.18 mm。非命中帧与银绫原锤最大差 301.17 mm。左右手各五指在闭合时对半径 16 mm 的柄面贴入 0.80 mm。握点轴偏差原采样峰值 0.0001 mm，插值最大 1.103 mm。腕部相邻采样转角峰值右 37.34°，左 47.01°。武器与身体、裙披、臂纱、头发、手臂的包络采样余量至少分别为 1.99 / 9.49 / 2.67 / 13.74 / 4.24 mm。裙披离地至少 13.56 mm，武器离地至少 4.52 mm。

两档对照相同相机，步速由银绫同一支撑足相邻帧的前后位移拟合，滑移值是扣除该匀速后的单步采样残差。鞋底最低值使用蒙皮后顶点。武器、衣发的检查以采样点和包络为准，保留设计需要的重叠。没有连续三角面碰撞证明。演武回归使用临时独立浏览器与新存档，页面加载超时上调并启用本机 Metal。
[主线倒地](../../../../../dist/knockdown.js) 使用 bishop 的 stake 动作，镜像后右手持杖，左手放腿上。独立 Blender 回读 177 个姿势探针，最大位置差 0.00760 mm。
