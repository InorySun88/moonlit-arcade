# 银绫 · Blender 角色与动作

## 当前游戏模型

[战斗版](../../../dist/art/yinling/Yinling-Field.glb)和[近景版](../../../dist/art/yinling/Yinling.glb)共用平伸手臂的 T 姿绑定。两个模型只包含静立、行走、奔跑和近景拂发。游戏继续用原有的战斗动作驱动身体和双手，武器随手腕挂点移动。

行走每轮 56 帧，奔跑每轮 40 帧，均按每秒 60 帧采样。模型的 `scene.extras.strides` 给共用步态模块提供躯干和落脚轨迹，双臂和服饰跟随同一节拍。银绫两侧的裙摆各分六段，19 根衣料骨骼带动前褶和侧摆。12 根辅助骨骼让银发从发根到发梢依次起伏，另有 3 根带动蝴蝶结和两条缎带。其他角色沿用原版共用数据。重新导出后用 `node check-yinling-runtime.mjs` 和 `node check-locomotion.mjs` 验证。仅在更新全员的共用步态时才用 `node extract-gait.mjs --from=<原控制骨架模型>` 并核对新指纹。

## 原版制作记录

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[离线对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/viewer.html) · [战斗版走跑测试](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/field.html) · [全身母版](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling.blend) · [无发头颈与肩部](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Head.blend)

[同一时刻的侧面行走，左为流风版，右为本版（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/review/Walk.gif) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/review/Walk.gif)

## 审核

下载后用支持 WebGL 2 的浏览器打开 `model/viewer.html`。模型、材质和播放器都在文件里。默认同步播放两版的侧面行走，右侧是本版。选择「新版」可单独查看，拖动旋转，滚轮缩放，空格暂停。播放速度最低为 0.25 倍。

[原设对照](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/review/Profile.png) · [耳廓与双肩的位置](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/review/Alignment.png) · [去发灰模](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/review/Shoulders.png)

保留流风版的眼型、银紫发色和走跑节奏。头部前移约 3.5 厘米、下移约 1.1 厘米，头模等比放大 2.4%。重塑后脑、后颈与肩背，调整转头支点、立领和耳后发束。拂发时左手跟随新的鬓发位置，挥刀时长发绕开肩袖。

## 资产

| 模型 | 本体三角面 | 含刀三角面 | 本体绘制组 |
| --- | ---: | ---: | ---: |
| [近景](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling.glb) | 75,652 | 77,881 | 16 |
| [战斗](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/Yinling-Field.glb) | 36,210 | 37,113 | 16 |

两档共用 60 根骨骼，包含展姿、待机、行走、奔跑、三段斩和拂发。母版以 60 fps 制作，默认打开 Blender 第 258 帧（行走第 18 帧），循环范围为 241–296。无发工程保留五官和肩线，便于检查轮廓。

## 游戏内使用

新游戏、继续冒险和演武场中的银绫使用战斗版；近景观察按需载入近景版，移动或战斗时切回战斗版。两个档位一次只显示一个。两份运行时 GLB 与本目录的导出逐字节相同，不依赖在线查看器。

行走、奔跑和待机播放导出的动作；楼梯、梯子、祈祷及卡牌战斗沿用游戏的落脚和双手求解，把姿势传给新版骨架，保持握点、命中和其他武器的招式一致。导出中为展示准备的刀不与游戏装备重复显示。第一人称只显示手臂和实装武器，倒影保留全身。角色碰撞、存档、剧情和已有二维插画不变。

在仓库根目录执行 `node check-yinling-runtime.mjs` 可核对两份游戏导出的校验值、动作、双手武器握点、第一人称与倒影。模型源的重导流程如下。

## 验证与重导

`model/` 是独立的 Node.js 包，使用 Node.js 24.4 或更高版本。依赖版本由锁文件固定。导出在 Blender 5.2.2 LTS 验证，环境变量 `BLENDER` 可指定可执行文件。

- `npm ci` 安装该目录的模型工具依赖。
- `npm test` 校验 glTF、骨架一致性、动作时长及[面数统计](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/yinling/model/budget.json)，并比对两份审核页内嵌的新版模型。
- `npm run build` 在独立的 Blender 后台进程中读取母版，生成两档 GLB 与统计，写入 `.qa/` 下的新目录。审核页是本次验收快照，重导不会改写它们或源工程。

动作回归：在仓库根目录运行 `node check-yinling-motion.mjs --runtime`，用游戏实际显示的模型逐帧检查八类武器的站姿、靴底、持械和命中。
