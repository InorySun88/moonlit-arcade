# 深海人鱼女帝 · 验证

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/viewer.html) · [60 fps 短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/motion.mp4) · [全身四面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/turn.png) · [头部及去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/study.png) · [双手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/details.png) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/beats.png)

[设定与原版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/front.png) · [三档走路](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/walk.png) · [跑步](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/run.png) · [尾腹接地](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/contact.png) · [腾空](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/flight.png) · [握点](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/hold.png) · [轨迹](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/path.png) · [起身](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/recover.png) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/landscape.png)

[逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/frames.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/interpolation.csv) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/hits.csv) · [各骨骼差异、极值帧和源文件摘要](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/validation.json) · [Blender 回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/roundtrip.json) · [重导与演武日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/checks.txt)

### 实际出招

内存旅程中准备能量、护盾、蓄力和行动条，通过 endTurn 产生事件，走主线 cues 和演武驱动，不读写用户存档。实测 7 个动作入口，7 拍。 表中帧号从 0 起，保留小数。空拍表示没有伤害拍。

|入口|卡牌或技能|秒|命中帧|轨迹|
|---|---|---:|---|---|
|敌方|破潮 · `tide_strike`|1.038|31.32|—|
|敌方|回潮 · `court_tide_pursuit`|1.038|31.32|—|
|敌方|潮生 · `tide_skill`|1.038|31.32|—|
|敌方|鲸落 · `tide_burst`|1.038|31.32|—|
|敌方|破潮 · `phase_1`|1.038|31.32|—|
|敌方|沉渊歌 · `phase_2`|0.85116|25.682|—|
|敌方|鲸落 · `phase_3`|0.9653400000000001|29.128|—|

### 读数

7 拍戟尖差值最大 0.0001 mm。非命中帧的偏差在沉渊歌最多 132.64 mm，起身最多 261.28 mm。右、左腕相邻原时刻最大转角分别为 49.33° 和 29.59°。含插值的握轴最大偏差 0.85 mm。十指各压入握杆包络约 0.31–0.80 mm。武器包络至身体、衣摆、饰件、头发、手臂、地面的最小间距分别为 27.76、31.4、58.17、57.52、4.61、5.12 mm。武器至尾部留有 20.37 mm。

两档对照相同相机，步速由银绫同一支撑足相邻帧的前后位移拟合，滑移值是扣除该匀速后的单步采样残差。尾腹或尾鳍最低值使用蒙皮后顶点。武器、衣发的检查以采样点和包络为准，保留设计需要的重叠。没有连续三角面碰撞证明。演武回归使用临时独立浏览器与新存档，页面加载超时上调并启用本机 Metal。
[双手长柄](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/spear.png) · [左手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/other.png) · [背面尾鳍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/court_tide/blender/review/fin.png)。实装依据为 [regalia.js](../../../../../dist/regalia.js) 的双手轴向约束和叉头位置。两档各做 33 次 Blender 姿势回读，最大位置差 0.00819 mm。
