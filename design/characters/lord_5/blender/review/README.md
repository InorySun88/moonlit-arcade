# 沉钟海龙姬 · 验证

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/viewer.html) · [60 fps 短片](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/motion.mp4) · [全身四面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/turn.png) · [头部及去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/study.png) · [双手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/details.png) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/beats.png)

[设定与原版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/front.png) · [三档走路](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/walk.png) · [跑步](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/run.png) · [落脚](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/contact.png) · [腾空](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/flight.png) · [握点](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/hold.png) · [轨迹](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/path.png) · [起身](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/recover.png) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/landscape.png)

[逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/frames.csv) · [插值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/interpolation.csv) · [命中拍](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/hits.csv) · [各骨骼差异、极值帧和源文件摘要](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/validation.json) · [Blender 回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/roundtrip.json) · [重导与演武日志](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/checks.txt)

### 实际出招

内存旅程中准备手牌、能量、蓄力、护盾与行动条，按入口调用 endTurn、playCard 或 useBoss，走主线 cues 和演武驱动，不读写用户存档。实测 35 个动作入口，38 拍。另列 15 段 Kata_ 移植，共 20 拍，复用原卡时钟，不计为新增卡。 表中帧号从 0 起，保留小数。空拍表示没有伤害拍。

|入口|卡牌或技能|秒|命中帧|轨迹|
|---|---|---:|---|---|
|敌方|水龙枪 · `lord_5_skill`|1.244|31.32 / 43.68|—|
|敌方|余波 · `lord_5_pursuit`|1.038|31.32|—|
|敌方|潮鸣 · `lord_5_strike`|1.038|31.32|—|
|敌方|逆鳞海啸 · `lord_5_burst`|1.45|31.32 / 43.68 / 56.04|—|
|敌方|潮鸣 · `phase_1`|1.038|31.32|—|
|敌方|深潭沉钟 · `phase_2`|0.85116|25.682|—|
|敌方|逆鳞海啸 · `phase_3`|1.3485|29.128 / 40.622 / 52.117|—|
|化身|海龙姬降临 · `soul_lord_5`|0.531|—|—|
|化身|破潮 · `aspect_5_0`|0.675|18.12|spear · draw · 7 键|
|化身|投枪 · `aspect_5_1`|0.7050000000000001|19.92|spear · sweep · 7 键|
|化身|浪花 · `aspect_5_2`|0.937|19.92 / 33.84|spear · flurry · 11 键|
|化身|潮音 · `aspect_5_3`|0.786|24.78|spear · wheel · 7 键|
|化身|月涌 · `aspect_5_4`|0.531|—|—|
|化身|飞沫 · `aspect_5_5`|0.7050000000000001|19.92|spear · rise · 7 键|
|化身|激流 · `aspect_5_6`|0.7050000000000001|19.92|spear · sweep · 7 键|
|化身|沉枪 · `aspect_5_7`|0.7050000000000001|19.92|spear · cross · 7 键|
|化身|回潮 · `aspect_5_8`|0.531|—|—|
|化身|水牢 · `aspect_5_9`|0.786|24.78|spear · spin · 7 键|
|化身|翻鳞 · `aspect_5_10`|0.937|19.92 / 33.84|spear · rise · 11 键|
|化身|海鸣 · `aspect_5_11`|0.786|24.78|spear · spin · 7 键|
|化身|潮眼 · `aspect_5_12`|0.531|—|—|
|化身|逐浪 · `aspect_5_13`|0.786|24.78|spear · wheel · 7 键|
|化身|渊流 · `aspect_5_14`|0.7050000000000001|19.92|spear · hook · 7 键|
|化身|合潮 · `aspect_5_15`|0.531|—|—|
|化身|鲸落 · `aspect_5_16`|0.7050000000000001|19.92|spear · sweep · 7 键|
|化身|满月 · `aspect_5_17`|0.531|—|—|
|化身|海啸三叠 · `aspect_5_18`|0.821|26.88|spear · burst · 7 键|
|化身|深海漩涡 · `aspect_5_19`|1.5170000000000001|26.88 / 40.8 / 54.72 / 68.64|spear · burst · 19 键|
|契约|沉钟海龙姬·Boss契约 · `boss_lord_5`|0.839|—|—|
|召唤|浮沫 · `summon_lord_5_0`|0.839|33.96|—|
|召唤|潮涌 · `summon_lord_5_1`|0.839|33.96|—|
|召唤|水牙 · `summon_lord_5_2`|0.839|33.96|—|
|召唤|暗流 · `summon_lord_5_3`|0.839|33.96|—|
|召唤|海鸣三叠 · `summon_lord_5_4`|0.839|33.96|—|
|召唤|龙卷 · `summon_lord_5_5`|0.839|33.96|—|

### 读数

原生 38 拍和借用枪术 20 拍的枪尖最大位置误差各为 0.0001 mm。借用枪术非命中帧最大 20.98 mm，枪轴最多偏转 19.8°。左、右腕相邻整帧最大转角 60.37° 和 60.48°。双掌到握轴中心线的偏差在原采样点最多 0.0001 mm，加测插值后最多 0.72 mm。指腹压入握杆包络 0.31–0.80 mm。枪身与头发、肩饰、手臂、衣裙、尾部分别至少留 4.97、17.30、14.39、26.47、33.13 mm。枪身距地最小 41.68 mm，尾鳍 119.08 mm，裙摆 5.00 mm。

两档对照相同相机，步速由银绫同一支撑足相邻帧的前后位移拟合，滑移值是扣除该匀速后的单步采样残差。鞋底最低值使用蒙皮后顶点。武器、衣发的检查以采样点和包络为准，保留设计需要的重叠。没有连续三角面碰撞证明。演武回归使用临时独立浏览器与新存档，页面加载超时上调并启用本机 Metal。
[枪身与握点](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/spear.png) · [左手](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/other.png) · [尾鳍背面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/fin.png) · [银绫对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/lord_5/blender/review/borrow.png)。银绫枪尖按 [armory.js](../../../../../dist/armory.js) 右掌局部 (16.7, −65.2, 14.7) mm 再向正 Z 延长 1.61 m 计算。原生枪尖取 [regalia.js](../../../../../dist/regalia.js) 的叉头偏移、中心宝石高度与伸长比例。沿杆的握点以双手距离和手臂可达范围联合求解。Blender 独立回读 170 个姿势探针，最大位置差 0.00991 mm。
