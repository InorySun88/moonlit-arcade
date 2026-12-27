# 舞踏馆 · 逐室验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[110 间图册](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/index.html)　[六层路线](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/routes.svg)　[绘图指令](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/prompt.txt)　[自动检查](check.mjs)　[实机取景](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/render.mjs)

本轮在 `53dc4a1` 上做前后对照，随后在合入外墙精修的 `2c20a80` 上复测。两版主线的四个原舞踏馆模块完全相同，舞踏馆通行、射线和视角检查的结果逐行一致。新主线上重新取景的 550 张游戏画面与剖视图也逐字节相同。区域显示编号为 10，冒险存档沿用内部区域 4。28F、34F、40F、46F、52F、58F 分别有 15、32、23、20、13、7 间房。房间编号从 0 到 109。

## 同一房间的五种记录

图册在本地直接打开，无需服务器。已在 Chromium 的 320、390、768、921 和 1366 像素宽度下遍历 110 间，核对房名、陈设、房间跳转与页面宽度。390 像素宽度另逐间加载五个标签内的全部六张图片。可搜索名称、编号和陈设，用方向键换房，也可沿实际门位跳转。金色边线表示通往相邻房间，浅蓝表示楼梯，粉色表示闸门，白色表示跨区。相邻通厅会有连续的通行格。平面图上的长方形表示陈设的碰撞范围，金色短线标记朝向。转台、镜厅立柱、舞台门框和高空悬件可在模型剖视中核对。

| 房间 | 设计板 | 模型剖视 | 同机位 | 自由镜头 | 参观起点 |
|---|---|---|---|---|---|
| 000 化妆厅 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/0.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/0.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/0-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/0-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/0.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/0.webp) |
| 004 镜面舞池 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/4.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/4.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/4-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/4-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/4.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/4.webp) |
| 013 木偶工坊 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/13.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/13.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/13-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/13-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/13.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/13.webp) |
| 029 断弦剧场 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/29.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/29.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/29-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/29-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/29.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/29.webp) |
| 034 玫瑰宴堂 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/34.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/34.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/34-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/34-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/34.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/34.webp) |
| 040 终幕舞台 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/40.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/40.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/40-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/comparison/40-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/40.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/40.webp) |
| 041 秘仪·封印 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/41.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/41.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/41-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/41-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/41.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/41.webp) |
| 042 秘仪·镜影 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/42.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/42.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/42-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/42-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/42.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/42.webp) |
| 043 秘仪·遗忘 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/43.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/43.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/43-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/43-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/43.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/43.webp) |
| 054 假面藏兵室 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/54.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/54.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/54-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/54-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/54.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/54.webp) |
| 066 空中藏兵室 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/66.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/66.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/66-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/66-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/66.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/66.webp) |
| 082 碎镜通廊 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/82.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/82.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/82-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/82-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/82.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/82.webp) |
| 084 止舞绞盘 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/84.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/84.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/84-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/comparison/84-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/tour/84.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/84.webp) |
| 095 浮扇栈桥 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/95.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/95.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/95-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/95-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/95.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/95.webp) |
| 099 玻璃连廊 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/99.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/99.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/99-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/99-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/99.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/99.webp) |
| 109 天鹅尾台 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/plates/109.webp) | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/models/109.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/109-before.webp) · [后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/comparison/109-after.webp) | [四向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/109.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/mobile/109.webp) |

每个编号均有上述 6 张 WebP，共 660 张。全部实际解码，像素内容各不相同。另存 10 张连续行走和 8 张从游戏入口直接加载的带界面截图。678 张图合计约 140.4 MiB，最大单张约 550 KiB，均在设计目录。发布目录 `dist` 内只变动 6 个舞踏馆 JS 模块，按文件分别 gzip 后共增加约 37.2 KiB。

- `plates` 是逐室生成的原始 ImageGen 设计板。房名、室内外类型、地块并集和门位作为构图输入，核对时将楼梯标记归为同类，110 个房间的地块并集与 480 个区内出入口的格子和方向均与游戏数据一致。另有两个跨区口在实际平面图上标为白色。门位与比例以实测地图为准。概念图偶有错字、方位重排或多画的门。95 号保留通行地面，用弯曲的玻璃嵌带表达浮扇栈桥。91 号的引线井使用齐平铜格。镜厅的六个分区保持相连。
- `models` 是 2140 × 1152 的游戏模型正交图。左侧北向朝上，右侧按北、东、南、西排列。使用游戏实例缓冲中的全精度网格，按每段真实房界切开。平面切高最高 8.77 米，立面保留高处悬件。此视图去雾、关闭湿地反射并加补光，便于看清暗部。
- `comparison` 是 1080 × 648 的第三人称前后图。两次使用相同的地图入口及取景参数。旧版从 Git 取回 4 个原有舞踏馆文件，其他游戏代码一致。110 组镜头的位置、旋转和视野记录逐行相同。
- `tour` 的每张图含北、东、南、西四幅 67° 实景，共 440 个视角。使用原游戏自由镜头，按房间进深后移，在吊灯和楼座附近另选机位。光照、阴影、反射和后期处理均沿用游戏。
- `mobile` 使用 390 × 844 的模拟触控视口，记录地图选房后的默认镜头。露台保留仰望双塔的入场方向。横屏对照另取向内机位，便于比较陈设。

## 布置与通行

[逐室清单](../../dist/ballroom-placements.js)以旋舞台为基准，向东和向北坐标递增。各房间以嵌纹名称开头，每组陈设依次记录模型、东西坐标、南北坐标和朝向。朝向 0、1、2、3 依次为南、东、北、西。清单列出 2,079 组固定陈设，含沿墙 865 组、独立 1,214 组。38 类模型中有 24 类由[新增模型模块](../../dist/ballroom-tableaux.js)构建。模型与碰撞共用坐标、朝向和楼层。载入存档前登记障碍，进入场景后合计 2,161 个碰撞体，旧版为 386 个。

[化妆厅](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/0.webp)分开妆镜、试衣台与横向通道。[断弦剧场](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/29.webp)的断弦琴与观众席相对。[终幕舞台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/40.webp)将吊灯移到冠饰两翼。三间秘仪厅中央均留出战斗空间。封印厅的四座星仪围住双卷，抬头可见红晶。镜影厅以双环星纹指向翼镜。遗忘厅的沙漏和花瓣嵌纹通向碎瓷面具。[止舞绞盘](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/tour/84.webp)保留原有扳杆与刹车动作。[天鹅尾台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/109.webp)以两层立体羽片收尾。

[南侧舞廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/74.webp)的绯扇藏在两层帷幔内。[北侧舞廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/tour/75.webp)的银扇以两樽红白玫瑰收边。两侧拱间嵌入不同底色的金属罗盘，通厅的列柱和收拢的帘布给舞池让出视线。

在仓库根目录使用 Node.js 26.4.0 执行 `node design/10-ballroom/check.mjs --rays --sweep`。射线检查在 Node 加载时读取游戏的静态实例，无需改动共享运行时代码。默认校验图册与游戏数据一致，调整陈设后可用 `--write` 同步位置数据，保留每间的标题与说明。

| 项目 | 本轮结果 |
|---|---|
| 连通 | 七闸全关仍能抵达 10,074 格。39 号西门至 18 号北门最短 115 格，正面、台底、包厢三条地标路线分别 199、325、157 格 |
| 房间边界 | 169 处门洞，22 段楼梯共 3,696 级，两个跨区口分别通往 09 藏书库和 11 时计塔上层。逐条检查回程 |
| 通道 | 全开时实际调用 `walk` 走过 35,762 条有向连接，终点误差小于 0.02 米。每个格心及 429,144 个半边采样位置通过 1.2 米半径净空检查 |
| 模型 | 对 260,951 个静态构件做变换及范围检查，沿路径中线、左右各 1.2 米处取 0.33、1.60、2.34 米三种高度，321,858 条半边射线均无命中。动态门与转台单测 |
| 闸门 | 七处双向关闸阻挡、单开缩短路径、上提 6.5 米及复位均通过。止舞前转台转动，止舞后静止。实际操作七个机关并重读存档，全部保持开启 |
| 遭遇 | 五处固定巡逻各保留 3.6 米路线，各采样 96 个动作时刻。四个首领与秘仪焦点在两种出场偏移下均通过 5 米半径检查 |
| 宝箱 | 14 个可能落点按 16 个朝向检查可用位置，实际开启 10 间房的宝箱。核对晨昏舞伴、假面窃语、蛾影残页和昼夜书签 |
| 旧存档 | 验收时 19 个落在陈设内的旧站位均能回到原格安全位置。现行规则改为判作不兼容存档并保留原档，这项用例已移除 |

## 从游戏入口直接参观

在 `2c20a80` 使用完整游戏文件逐个打开全部 110 个房间的参观入口，横、竖屏各 55 间。直接加载时保留标题、地图、角色与触控按钮。区域号、楼层、房名和 WebGL 状态全部通过，结束参观后未产生冒险存档。房号越界时回到区域地图。

| 楼层 | 带界面的游戏截图 |
|---|---|
| 28F | [止舞绞盘](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/direct/84.jpg) |
| 34F | [藏书库门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/direct/39.jpg) · [南侧舞廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/direct/74.jpg) · [北侧舞廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/direct/75.jpg) |
| 40F | [假面藏兵室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/direct/54.jpg) |
| 46F | [秘仪·遗忘](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/direct/43.jpg) |
| 52F | [终幕舞台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/direct/40.jpg) |
| 58F | [天鹅尾台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/direct/109.jpg) |

![秘仪·遗忘，南端的碎瓷面具以及两侧的沙漏与立镜](https://raw.githubusercontent.com/InorySun88/moonlit-arcade/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/direct/43.jpg)

## 连续行走

在本机 Chromium 中进入 39 号藏书库门，按住移动与冲刺键横穿 34F 镜厅，连上两段长阶抵达 46F 断弦剧场，再原路后退到 39 号。途中使用浏览器原生动画时钟，未传送或改写角色坐标。往返后分别切换到藏书库和时计塔再进入舞踏馆，碰撞体总数保持 2,161，参观未生成冒险存档。

[往返 20 个采样点和时序记录](walk/results.json)显示，去回程均沿 j = 8 通过相同格子，在两个坡格分别由低端和高端进入。1080 × 648 视口下，含途中截图在内共记录 11,067 个 `requestAnimationFrame` 时间戳间隔，中位 16.7 毫秒，P95 为 16.7 毫秒，最大 16.8 毫秒。此项只测浏览器回调节奏，实际屏幕呈现和移动设备性能仍需在对应设备上测量。

另在 `2c20a80` 交替从藏书库、时计塔上层回到舞踏馆，共重新加载舞踏馆八次。每次从 39 号门入场，依次参观 4、40、84、75、18 号房。每轮结束时均为 2,161 个碰撞体、32 张纹理和 56 个 WebGL 程序。Three.js 记录的几何体数首轮为 186，第二轮至第八轮均为 187。此处统计资源个数，未直接测量显存字节数。

| 路段 | 第一站 | 第二站 | 第三站 | 第四站 | 第五站 |
|---|---|---|---|---|---|
| 34F 镜厅 | [藏书库门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/walk/-20.jpg) | [化妆厅](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/walk/-16.jpg) | [银线前厅](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/walk/-12.jpg) | [镜面舞池](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/walk/-7.jpg) | [旋舞台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/walk/0.jpg) |
| 34F 至 46F | [双竖琴](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/walk/7.jpg) | [第一段上行](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/walk/13.jpg) | [40F 红毯长阶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/walk/20.jpg) | [第二段上行](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/walk/26.jpg) | [46F 断弦剧场](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/walk/31.jpg) |

[34F 镜面舞池，沿双琴之间的主轴前进（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/walk/-7.jpg)

## 图形开销

项目规定单个视角最多 450,000 个可见实例三角面、200 个绘制批次。本轮共检查 16,780 个角度。以下为分项峰值，统计场景实例和活动机关，未计入角色、后处理和反射的额外绘制。

| 视口或宽高比 | 视野 | 取景 | 视角数 | 三角面 | 批次 |
|---|---:|---|---:|---:|---:|
| 360 × 800 | 48° | 旧版默认及四向 | 550 | 160,533 | 99 |
| 360 × 800 | 48° | 本轮默认及四向 | 550 | 205,155 | 151 |
| 1280 × 760 | 48° | 旧版默认及四向 | 550 | 346,603 | 121 |
| 1280 × 760 | 48° | 本轮默认及四向 | 550 | 355,116 | 163 |
| 0.45 | 48° | 逐室 16 向 | 1,760 | 225,959 | 150 |
| 1280 × 760 | 48° | 逐室 16 向及门口六向 | 4,640 | 378,318 | 171 |
| 1.684 | 67° | 逐室 16 向及门口六向 | 4,640 | 437,282 | 177 |
| 2.17 | 48° | 逐室 16 向及门口六向 | 4,640 | 392,861 | 171 |

采用 `2c20a80` 集成版本，在 Apple M4 Pro 上用 Chromium 和 ANGLE Metal 测量。计时期间暂停这次任务的其他自动检查。横、竖视口各交替跑三轮旧版与本轮，每轮覆盖全部 110 间。[三轮测量记录](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/bench.json)保留最慢房间的编号，耗时以毫秒计。每间先预热四向，再连续转动 16 次，等待 GPU 完成后取每次绘制的平均耗时。建场、P50 和 P95 取三轮各自统计量的中位数，最慢值取三轮内单间平均耗时的最大值。建场仅计 `buildCastle`。这些数值反映桌面 GPU 的绘制开销，竖屏数据来自同一台 Mac。

| 视口 | 版本 | 建场 | 绘制 P50 | 绘制 P95 | 最慢单间 |
|---|---|---:|---:|---:|---:|
| 1080 × 648 | 旧版 | 90.0 ms | 2.60 ms | 2.93 ms | 3.75 ms |
| 1080 × 648 | 本轮 | 139.7 ms | 2.81 ms | 3.21 ms | 3.48 ms |
| 390 × 844 | 旧版 | 86.5 ms | 2.01 ms | 2.22 ms | 2.86 ms |
| 390 × 844 | 本轮 | 140.6 ms | 2.42 ms | 2.74 ms | 3.06 ms |

## 实机复测

实机脚本使用已安装的 Playwright 和 Chromium，支持以 `CHROMIUM` 指定可执行文件。命令格式为 `node design/10-ballroom/render.mjs 模式 [房间编号…]`。

- `direct` 经由游戏入口 `?map=10&room=编号` 重新加载每间房，交替使用横竖屏，等待加载层消失，核对房名、楼层、WebGL 和参观存档隔离。无效的 110 号房应返回包含 110 个选项的地图。该模式保留原游戏脚本和浏览器时钟，覆盖上述 8 间房在 `direct` 目录内的截图。
- `before`、`after`、`tour`、`models`、`mobile` 或 `walk` 会覆盖对应证据。旧图模式需要本地可读取 Git 对象 `53dc4a1`。在前后图模式指定 `BENCH=wide` 或 `BENCH=mobile` 可只测绘制耗时。

## 冒险与全仓回归

- `npm run chapter:checks` 通过。单独运行项目内的检查点及全城冒险回放，完成 201 场战斗和所有区域的存档重读。经过舞踏馆时累计 113 场，等级 36，存档 501,768 字符。全程最大存档估算 4,235,514 字节。
- `npm test` 完成了舞踏馆、跨区和外墙等检查，在 `check-castle.mjs:358` 的凯旋大道自动战斗中得到败北，断言预期胜利。单跑 `node check-combos.mjs` 在 `check-combos.mjs:820` 的莲花切换路线断言失败。
- 分别在 `53dc4a1` 与 `2c20a80` 工作树内，通过加载钩子还原原有的四个舞踏馆模块，重跑 `check-rpg.mjs` 和 `check-combos.mjs`。两次主线基准都能复现相同的两处失败。前者位于大道 138 号房，后者均为莲花 6/6/5、随机状态 1014817947。冒险回放单独调用 `check-castle.mjs` 的 `checkpoint` 和 `campaign`，未改写战斗数据或断言。
