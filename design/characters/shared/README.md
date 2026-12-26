# 共用步态

朱里、椿、宗介、弥生和八重使用银绫的走和跑。[locomotion.js](../../../dist/locomotion.js) 按每个模型的腿长、骨长和实际靴底重新落脚，移动速度不变。

| 部分 | 来源 |
| --- | --- |
| 平地走、跑的身体动作 | 银绫 Blender 母版，提取为 [locomotion-data.js](../../../dist/locomotion-data.js)，不含头发 |
| 起步、停步、转身、楼梯 | [yinling.js](../../../dist/yinling.js) 与 [stair-gait.js](../../../dist/stair-gait.js) 的控制器 |
| 腿长、步幅、靴底滚动 | 从模型测量，不用填写 |
| 待机、头发、衣料、持武器的手臂 | 各角色 GLB 自己的片段，走跑时按共用节拍播放 |

GLB 里的旧走跑保留作备用。骨架无法识别时，控制台会给出原因，角色改用旧走跑。

## 角色参数

在 `gaits` 中登记，未写的项与银绫相同。超出范围或拼错名字会直接报错。

| 参数 | 含义 | 范围 | 默认 |
| --- | --- | --- | --- |
| `stride` | 步幅；步频自动配合，速度不变 | 0.8–1.2 | 1 |
| `bounce` | 身体起伏 | 0–1.8 | 1 |
| `sway` | 胯部横移和侧倾 | 0–1.8 | 1 |
| `twist` | 腰背的反向转动 | 0–1.8 | 1 |
| `arms` | 摆臂幅度，不影响 `hold` 中的手臂 | 0–1.5 | 1 |
| `width` | 两脚间距 | 0.6–2.2 | 1 |
| `lean` | 上身额外前倾，弧度 | −0.15–0.2 | 0 |
| `turnout` | 脚尖额外外展，弧度 | −0.2–0.35 | 0 |

`hold` 列出持武器的手臂（`right`、`left`），它们沿用模型自己的片段。武器若挂在根骨骼而不是手上（如八重的钟锤），会随胸口一起移动，不会脱手。

另有几项描述模型和战斗姿势：`height` 是与绑定姿势不同的骨盆高度，`splay` 是右、左靴在模型里已有的外展角，`fight` 是战斗站姿的缩放。`cadence:'hero'` 表示步幅与银绫相同，不按自己的腿长调整。

## 预览和检查

历史[离线步态预览](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/shared/preview.html)和 [bake-gait.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/shared/bake-gait.mjs) 已移出运行主线；如需本地 Blender 步态制作，按[归档恢复指南](../../ASSET-ARCHIVE.md)恢复到仓库外的设计工作区。在恢复了必要文件的本地设计工作区启动静态服务器，打开预览。各角色并排走跑，拖动滑块后把下方的参数复制到 `gaits`。加 `?add=/路径/模型.glb` 可放入未登记的模型。

- `node check-locomotion.mjs`：用真实靴底顶点检查两档模型的滑步、穿地、腾空、起停、转身、楼梯和武器握点。
- `node check-locomotion.mjs 模型.glb`：试套新模型。
- `node design/characters/shared/bake-gait.mjs 模型.glb 输出.json`：仅在已按上方归档恢复的本地设计工作区执行，导出关键帧供 Blender 预览衣料和武器。
- `node extract-gait.mjs`：银绫重新导出后更新共用数据。
