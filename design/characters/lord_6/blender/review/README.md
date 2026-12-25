# 失翼园丁·蔷薇 · 验证

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/viewer.html) · [60 fps 短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/motion.mp4) · [全身四面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/turn.png) · [头部及去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/study.png) · [双手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/details.png) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/beats.png)

[设定与原版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/front.png) · [三档走路](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/walk.png) · [跑步](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/run.png) · [落脚](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/contact.png) · [腾空](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/flight.png) · [握点](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/hold.png) · [轨迹](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/path.png) · [起身](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/recover.png) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/landscape.png)

[逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/frames.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/interpolation.csv) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/hits.csv) · [各骨骼差异、极值帧和源文件摘要](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/validation.json) · [Blender 回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/roundtrip.json) · [重导与演武日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/checks.txt)

### 实际出招

内存旅程中准备手牌、能量、蓄力、护盾与行动条，按入口调用 endTurn、playCard 或 useBoss，走主线 cues 和演武驱动，不读写用户存档。实测 35 个动作入口，43 拍。另列 16 段 Kata_ 移植，共 23 拍，复用原卡时钟，不计为新增卡。 表中帧号从 0 起，保留小数。空拍表示没有伤害拍。

|入口|卡牌或技能|秒|命中帧|轨迹|
|---|---|---:|---|---|
|敌方|汲取 · `lord_6_skill`|1.038|31.32|—|
|敌方|棘缠 · `lord_6_pursuit`|1.038|31.32|—|
|敌方|折花 · `lord_6_strike`|1.038|31.32|—|
|敌方|繁花崩落 · `lord_6_burst`|1.6560000000000001|31.32 / 43.68 / 56.04 / 68.4|—|
|敌方|折花 · `phase_1`|1.038|31.32|—|
|敌方|地根穿刺 · `phase_2`|1.0200799999999999|25.682 / 35.818|—|
|敌方|繁花崩落 · `phase_3`|1.5400800000000001|29.128 / 40.622 / 52.117 / 63.612|—|
|化身|蔷薇降临 · `soul_lord_6`|0.531|—|—|
|化身|生根 · `aspect_6_0`|0.6890000000000001|18.12|whip · draw · 7 键|
|化身|花剪 · `aspect_6_1`|0.79|24.18|whip · sweep · 7 键|
|化身|蔓延 · `aspect_6_2`|0.8|24.78|whip · spin · 7 键|
|化身|引枝 · `aspect_6_3`|0.8|24.78|whip · wheel · 7 键|
|化身|浇灌 · `aspect_6_4`|0.531|—|—|
|化身|接木 · `aspect_6_5`|0.8|24.78|whip · spin · 7 键|
|化身|落花 · `aspect_6_6`|0.79|24.18|whip · sweep · 7 键|
|化身|鞭梢 · `aspect_6_7`|1.092|24.18 / 42.3|whip · rise · 11 键|
|化身|刺篱 · `aspect_6_8`|0.531|—|—|
|化身|红蕊 · `aspect_6_9`|0.79|24.18|whip · hook · 7 键|
|化身|巨藤 · `aspect_6_10`|1.092|24.18 / 42.3|whip · flurry · 11 键|
|化身|墨蔷薇 · `aspect_6_11`|0.79|24.18|whip · sweep · 7 键|
|化身|花毒 · `aspect_6_12`|0.531|—|—|
|化身|刺网 · `aspect_6_13`|1.092|24.18 / 42.3|whip · flurry · 11 键|
|化身|授粉 · `aspect_6_14`|0.79|24.18|whip · hook · 7 键|
|化身|刺雨 · `aspect_6_15`|0.8|24.78|whip · spin · 7 键|
|化身|凋零 · `aspect_6_16`|0.79|24.18|whip · sweep · 7 键|
|化身|绽蕾 · `aspect_6_17`|0.531|—|—|
|化身|最后的花园 · `aspect_6_18`|1.208|31.14 / 49.26|whip · burst · 11 键|
|化身|群芳夜宴 · `aspect_6_19`|1.8119999999999998|31.14 / 49.26 / 67.38 / 85.5|whip · burst · 19 键|
|契约|失翼园丁·蔷薇·Boss契约 · `boss_lord_6`|0.839|—|—|
|召唤|摘叶 · `summon_lord_6_0`|0.839|33.96|—|
|召唤|荆刺 · `summon_lord_6_1`|0.839|33.96|—|
|召唤|破土 · `summon_lord_6_2`|0.839|33.96|—|
|召唤|飞花 · `summon_lord_6_3`|0.839|33.96|—|
|召唤|蔷薇乱刃 · `summon_lord_6_4`|0.839|33.96|—|
|召唤|荒春 · `summon_lord_6_5`|0.839|33.96|—|

### 读数

43 拍原生杖头和 23 拍藤鞭末节的位置误差最大均为 0.0001 mm。鞭术命中帧柄轴最大差 11.88°，手掌绕柄调整后旋转差可达 139.32°，腕位置最大差 67.72 mm，非命中最大差 419.15 mm。右、左腕相邻原采样最大转角 58.62°、61.16°。握轴偏差加测插值后最多 0.72 mm，闭合指腹压入握柄 0.56–0.80 mm。花杖或鞭柄与衣、发、手臂分别至少留 1.03、5.84、6.04 mm，距地最小 5.27 mm，裙摆 16.64 mm。藤鞭各段距衣发、躯干和四肢的抽样点最少留 20.47 mm，非邻节间距扣除包络最小 2.29 mm。

两档对照相同相机，步速由银绫同一支撑足相邻帧的前后位移拟合，滑移值是扣除该匀速后的单步采样残差。鞋底最低值使用蒙皮后顶点。武器、衣发的检查以采样点和包络为准，保留设计需要的重叠。没有连续三角面碰撞证明。演武回归使用临时独立浏览器与新存档，页面加载超时上调并启用本机 Metal。
[花杖](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/stem.png) · [松手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/other.png) · [花裙背面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/petals.png) · [银绫鞭术](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_6/blender/review/borrow.png)。[armory.js](../../../../../dist/armory.js) 实际渲染的 41 圈鞭身每圈采 7 点求中心，排除重复接缝，保存到骨骼和对照页。花杖取杖头花瓣在局部 Y 的最高点 864.1 mm 为标记。 插值检查也核对柄端与第一节藤鞭的连接。非邻节间距剔除同一段附近四节，逐节以变化的半径计算。Blender 两次独立重导各回读 180 个姿势探针，最大位置差 0.01006 mm。
