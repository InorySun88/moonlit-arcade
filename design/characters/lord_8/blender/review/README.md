# 无月君王·赤绯 · 验证

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/viewer.html) · [60 fps 短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/motion.mp4) · [全身四面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/turn.png) · [头部及去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/study.png) · [双手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/details.png) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/beats.png)

[设定与原版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/front.png) · [三档走路](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/walk.png) · [跑步](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/run.png) · [落脚](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/contact.png) · [腾空](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/flight.png) · [握点](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/hold.png) · [轨迹](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/path.png) · [起身](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/recover.png) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/landscape.png)

[逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/frames.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/interpolation.csv) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/hits.csv) · [各骨骼差异、极值帧和源文件摘要](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/validation.json) · [Blender 回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/roundtrip.json) · [重导与演武日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/checks.txt)

### 实际出招

内存旅程中准备手牌、能量、蓄力、护盾与行动条，按入口调用 endTurn、playCard 或 useBoss，走主线 cues 和演武驱动，不读写用户存档。实测 35 个动作入口，41 拍。另列 16 段 Kata_ 移植，共 23 拍，复用原卡时钟，不计为新增卡。 表中帧号从 0 起，保留小数。空拍表示没有伤害拍。

|入口|卡牌或技能|秒|命中帧|轨迹|
|---|---|---:|---|---|
|敌方|血杯 · `lord_8_skill`|1.038|31.32|—|
|敌方|血誓 · `lord_8_pursuit`|1.038|31.32|—|
|敌方|赤刺 · `lord_8_strike`|1.038|31.32|—|
|敌方|无月天蚀 · `lord_8_burst`|1.45|31.32 / 43.68 / 56.04|—|
|敌方|赤刺 · `phase_1`|1.038|31.32|—|
|敌方|猩红十字 · `phase_2`|1.0200799999999999|25.682 / 35.818|—|
|敌方|无月天蚀 · `phase_3`|1.3485|29.128 / 40.622 / 52.117|—|
|化身|赤绯降临 · `soul_lord_8`|0.531|—|—|
|化身|初拥 · `aspect_8_0`|0.667|18.12|katana · draw · 7 键|
|化身|撕夜 · `aspect_8_1`|0.947|20.76 / 34.92|katana · flurry · 11 键|
|化身|赤刃 · `aspect_8_2`|0.778|24.78|katana · spin · 7 键|
|化身|夜蝠 · `aspect_8_3`|0.778|24.78|katana · wheel · 7 键|
|化身|血杯 · `aspect_8_4`|0.531|—|—|
|化身|掠魂 · `aspect_8_5`|0.667|18.12|katana · draw · 7 键|
|化身|血牙 · `aspect_8_6`|1.241|20.76 / 34.92 / 52.56|katana · flurry · 15 键|
|化身|月轮 · `aspect_8_7`|0.711|20.76|katana · rise · 7 键|
|化身|吸魂 · `aspect_8_8`|0.531|—|—|
|化身|夜猎 · `aspect_8_9`|0.778|24.78|katana · spin · 7 键|
|化身|余辉 · `aspect_8_10`|0.667|18.12|katana · draw · 7 键|
|化身|焚心 · `aspect_8_11`|0.711|20.76|katana · sweep · 7 键|
|化身|血纱 · `aspect_8_12`|0.531|—|—|
|化身|赤翼 · `aspect_8_13`|0.778|24.78|katana · spin · 7 键|
|化身|饥渴 · `aspect_8_14`|0.711|20.76|katana · hook · 7 键|
|化身|碎冠 · `aspect_8_15`|0.667|18.12|katana · draw · 7 键|
|化身|弑月 · `aspect_8_16`|0.778|24.78|katana · spin · 7 键|
|化身|赐福 · `aspect_8_17`|0.531|—|—|
|化身|无月加冕 · `aspect_8_18`|1.063|27.72 / 41.88|katana · burst · 11 键|
|化身|万夜朝王 · `aspect_8_19`|1.535|27.72 / 41.88 / 56.04 / 70.2|katana · burst · 19 键|
|契约|无月君王·赤绯·Boss契约 · `boss_lord_8`|0.839|—|—|
|召唤|绯刺 · `summon_lord_8_0`|0.839|33.96|—|
|召唤|影刃 · `summon_lord_8_1`|0.839|33.96|—|
|召唤|赤斩 · `summon_lord_8_2`|0.839|33.96|—|
|召唤|弑月 · `summon_lord_8_3`|0.839|33.96|—|
|召唤|血色加冕 · `summon_lord_8_4`|0.839|33.96|—|
|召唤|无月 · `summon_lord_8_5`|0.839|33.96|—|

### 读数

41 个原生伤害拍相对镜像后剑尖、23 个太刀伤害拍相对等长射线的最大误差均为 0.0001 mm。相对原太刀，实长多出 224.305 mm。命中剑向差最大 3.04°。命中帧上臂、前臂和手掌方向相对银绫最多差 50.68°、63.29°、121.69°，手腕位置最大差 166.21 mm。右、左腕相邻原时刻最大转角分别为 65.73° 和 69.77°。含插值的握轴最大偏差 1.25 mm。右手五指闭合压入柄面 0.80 mm，左手验证可选的 Clasp 闭握形态。武器包络至身体、衣摆、饰件、头发、手臂、地面的最小间距分别为 7.93、58.93、39.68、3.04、14.39、8.12 mm。

两档对照相同相机，步速由银绫同一支撑足相邻帧的前后位移拟合，滑移值是扣除该匀速后的单步采样残差。鞋底最低值使用蒙皮后顶点。武器、衣发的检查以采样点和包络为准，保留设计需要的重叠。没有连续三角面碰撞证明。演武回归使用临时独立浏览器与新存档，页面加载超时上调并启用本机 Metal。
[剑格](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/blade.png) · [左掌](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/other.png) · [披风背面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/cloak.png) · [太刀对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_8/blender/review/borrow.png)。按 [magic.js](../../../../../dist/magic.js) 读取运行中太刀握点与剑本身相对腕骨的旋转，包含挥砍与收刀变化。剑尖本地标记 (0, −3.71, 99) cm，距握点 990.695 mm。报告中 silverEndMm 与银绫原剑尖比较，weaponTargetMm 将同一射线延至赤绯的 1.215 m。 两次独立重导各检查 178 个姿势探针，最大坐标差 0.00813 mm。

下表为右侧各段最大差。末列以本角色的武器长度换算。

|动作|阶段|帧|上臂 °|前臂 °|手掌 °|腕 mm|尖端 mm|
|---|---|---|---:|---:|---:|---:|---:|
|初拥|起手|0–18|64.856|66.728|82.763|429.094|854.206|
|初拥|命中|18.12|29.699|49.875|4.196|81.153|0.000|
|初拥|收势|19–40.02|36.246|62.755|146.691|160.958|30.127|
|撕夜|起手|0–20|66.151|139.035|159.632|254.798|66.241|
|撕夜|命中|20.76 / 34.92|25.356|26.828|121.681|166.210|0.000|
|撕夜|收势|35–56.82|53.197|107.513|154.747|399.251|69.452|
|万夜朝王|起手|0–27|30.803|55.718|31.647|227.587|76.025|
|万夜朝王|命中|27.72 / 41.88 / 56.04 / 70.2|47.886|55.906|54.164|43.542|0.000|
|万夜朝王|收势|71–92.1|92.017|160.598|95.280|362.516|0.000|
