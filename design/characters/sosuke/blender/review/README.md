# 宗介动作实测

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[返回宗介](../../README.md)


- 复用 #153 的 GLB 读取、分档导出思路和 `Yinling-Field.glb` 实际曲线，已比对设计目录和发布副本。#154、#156 至 #166 的指定动作文件已复查。[步行](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/walk.png) 56 帧、[跑步](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/run.png) 40 帧，60 fps，另计闭环尾键。按腿长比 1.038135 转换骨盆位移，以静置向量换基。躯干、肩肘摆向保留，右腕带枪转向最大 125.67°。鞋底校高最大 6.014 / 3.681 mm，步行双支撑修正大腿和膝方向最多 1.10° / 1.36°，支撑高度误差 1.139 / 0.001 mm 内。跑步 12 个双离地采样。按源支撑段拟合匀速，踝前后逐帧残差均值 6.25 / 8.58 mm，峰值 24.90 / 23.28 mm，源峰值 24.18 / 22.85 mm。含滚足，不等同实机脚底滑移。
- `tools/source.mjs` 用实际演武发牌、出牌、非访客 `cues`，比对 `score` 和 `track`，调用 `steps`、`combat(...kata)`。回风、逐狐、旌歌共 27 张，20 段、28 拍。望关、折风、星门、留痕、帷帐、军令、解缨无攻击轨，未补招。原演武的 guest 分支仍跳过编排，验收用角色目录内的独立驱动，未接入正式游戏。
- 根位移差 ≤0.0002 mm，躯干局部角差 ≤0.0001°。双手沿杆滑动，调整肩、肘、腕和 `Saikaze`，衣摆、后发和缨带独立跟随。为让长枪换边越过颅顶，反扫蓄力手位明显抬高，右腕相对源最远 735 mm，枪轴差最大 26.61°，上臂和前臂方向极值 157.66° / 177.08°。按源枪尖求解长度 1.625 m 计算骨盆相对误差，攻击键最大 18.26 mm，命中最大 3.36 mm，插值抽查最大 74.80 mm。源显示刃尖为 1.61 m。
- 双档均含 24 段、2,215 个采样时刻，曲线逐轨哈希一致。1,551 个攻击时刻以外加查 4,593 个四分点，近景枪杆距所测衣身、头发及手臂顶点最小余量 3.49 mm，前手握心离轴最大 2.55 mm，手指贴杆容差约 0.08 mm。里衬至腿部胶囊最小余量 9.51 mm。检测采用选区顶点、圆杆及胶囊，不能排除全部三角面擦碰，肩头、袖口和颈部为分件接缝。
- 近景 132,266、战斗 63,459 三角面。双重导逐字节相同，Blender 76 处独立姿势回读最大偏差 0.0124 mm，两档回读和 glTF Validator 均通过。离线桌面与横屏零网络请求，原演武 1,176 帧回归和键鼠、触屏、舞台、完整场景测试通过，临时存档字节和写入次数不变。

[导出预算](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/budget.json) · [逐帧](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/frames.csv) · [命中](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/hits.csv) · [四分点](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/interpolation.csv) · [来源与极值](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/validation.json) · [回读](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/roundtrip.json) · [实测记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/sosuke/blender/review/checks.txt)
