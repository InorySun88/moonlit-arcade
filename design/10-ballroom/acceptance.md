# 10　舞踏馆单区验收（初版预览）

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

本页保留最初单区预览的测量值。当前集成版本见[逐室验收与性能](verification.md)和[110 间房图册](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/index.html)。

[六层路线](README.md) · [施工与坐标](construction.md) · [复测脚本](check.mjs) · [实机地图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/wmap.jpg)

使用共享单区预览生成的布局、真实大道、Sculta 网格、Three.js 和游戏浏览器界面。预览关闭巡逻。跨区换图、剧情、守卫人数、读档与战败复位由共享运行时处理，未计入本次通过项。分支本身不替换游戏入口。

## 行走与闸门

- 110 间，10,074 格，22 段梯共 131 个坡格、3,696 级踏步。3,928 处不同的平面坐标中有 2,841 处叠层，最多六层。169 处门洞，计入通厅分界共 180 对相邻房间。按房间对合并的独立环数为关闸 64、全开 71。
- 七闸全关从 39 号西门遍历到所有格，至 18 号北门最短 115 格。按地标依次走正面、台底、包厢分别为 199、325、157 格。每道关闭的闸从两侧正穿都被拦下，单开后回西门均缩短。下表每次只开一扇。
- 加载 386 处模型碰撞，所有格心以 1.2 米半径通过检测。全开后从每个起点实际调用 walk 到相邻终点，35,762 条有向连接的终点三维误差均低于 0.02 米。
- 另对本区静态模型分段投射 321,858 条射线。每条无向边分两半，在中线及两侧 1.2 米处各取离地 0.33、1.60、2.34 米。修正包厢边界、壁灯和侧幕柱位后无命中。此项为施工期抽取网格检查，未含共享踏步、动态件和角色。
- [复测脚本](check.mjs)另查每扇栅上提 6.5 米、复位和旋舞台转动与停转。机关 0 指向普通战斗房 4，双人减为单人的战斗规则由共享层执行。

| 机关 | 房间对 | 操作房 | 关闸回西门 | 单开回西门 |
|---|---|---:|---:|---:|
| 松开止舞绞盘 | 83 ↔ 84 | 84 | 64 | 56 |
| 卸下假面横闩 | 0 ↔ 50 | 50 | 26 | 14 |
| 卷起换景纱幕 | 10 ↔ 11 | 11 | 64 | 52 |
| 收回号角栅 | 21 ↔ 27 | 27 | 72 | 66 |
| 移开看台隔扇 | 57 ↔ 58 | 57 | 78 | 58 |
| 摘下终幕封扣 | 68 ↔ 40 | 68 | 94 | 82 |
| 放下悬弦栅 | 18 ↔ 106 | 106 | 129 | 121 |

## 浏览器与复查

隔离 Chromium，WebGL2，最终画面使用 ANGLE Metal。初轮 SwiftShader 横屏连续截图超时，改用本机 GPU。部分抓图按帧推进动画以便控制触摸时长。未在实体手机上测帧率。

| 位置 | 实机记录 |
|---|---|
| 入口 | [藏书库门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/39.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w39.jpg) · [银线前厅](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/1.jpg) · [更衣镜后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w44.jpg) |
| 镜池 | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/4.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w4.jpg) · [转台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/3.jpg) · [双琴全貌](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w3.jpg) · [红毯阶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/7.jpg) · [阶顶花窗](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w7.jpg) |
| 上下对照 | [假面前廊](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w51.jpg) · [蔷薇看台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/56.jpg) · [台底](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/84.jpg) · [台底横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w84.jpg) · [提线梯台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/45.jpg) |
| 宴会和剧场 | [乐师席](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/21.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w21.jpg) · [断弦剧场](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/29.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w29.jpg) · [宴堂](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/34.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w34.jpg) · [王座](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/40.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w40.jpg) |
| 外梯 | [残月露台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/67.jpg) · [午夜露台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/73.jpg) · [乐师外梯](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/103.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w103.jpg) · [听风台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/104.jpg) · [钟面后门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/18.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/w18.jpg) |
| 触控 | [52F 梯口](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/before.jpg) · [触控摇杆加冲刺登至 54F](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/stairs.jpg) · [触控拖动转向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/turn.jpg) |
| 悬弦廊 | [栅下](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/closed.jpg) · [升起](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/review/opened.jpg)。用预览接口切换 devices[6]，观察实际模型动画 |

标题页进入 10 区，点地图地标进入参观，从选房器切换房间，退出后未写入 v3 冒险存档。浏览器 SVG 的全区与局部图分开逐房检查，每份均有 10,074 个格心命中，外包矩形内 3,908 个房外格心均未命中。单区预览地图使用共享预览配色，分层以[实装图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/routes.svg)为准。

首轮检查将南侧最后一个包厢收短，两个看台落点移到栏边，壁灯向柱身收进 0.36 米，侧幕柱移至半格交点。外梯门楣按实际落地平台取高。残月露台落点移至 (−24,13)，消除头顶楼板遮住尖顶的问题。

## 实模视线和绘制量

从格心眼高 1.68 米对大道两塔的实体网格投射。73 号向东北首次命中 (379.83,451.49,−958.13)，67 号向西北首次命中 (−471.20,744.00,−1201.35)。竖屏两处预设视角的另一塔地标均在画外。

竖向 48°，每间房测试预设及四个正向。按可见实例网格统计分项峰值，含可见转盘和机关，不含角色、后处理与反射重绘。

| 视口 | 视锥数 | 批次峰值 | 三角面峰值 |
|---|---:|---:|---:|
| 360 × 800 | 550 | 99 | 160,533 |
| 1280 × 760 | 550 | 121 | 346,603 |

在已有单区预览的工作树或完成共享运行时接入的项目根目录运行 `node design/10-ballroom/check.mjs`。当前脚本默认检查集成游戏，附加 `--preview` 可指定本地预览。检查覆盖连通性、路线、栅门、转台、净空、行走、双塔视线和绘制上限。
