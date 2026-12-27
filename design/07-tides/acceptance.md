# 07　地下水脉早期单区预览记录

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

本文保留集成前的原始画面和测量值。本轮的逐室设计、冒险模式和性能数据见[五视图验收记录](five-views.md)与[逐室图册](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/index.html)。

[逐室图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/07-tides/routes.svg) · [结构与标高](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/07-tides/structure.svg) · [独立检查脚本](check.mjs)

## 范围

以共享预览器生成的隔离副本加载本区、原角色、原 Sculta 构件、Three.js、公共楼梯和碰撞逻辑。使用 Chromium 与 SwiftShader，在本机 8507 端口打开 `?map=07`。分区开发分支不修改全城入口。下列结果限于单区，未部署。

在已生成单区预览的工作树中，从项目根运行 `node design/07-tides/check.mjs --preview` 可复验通行、机关、视线及视锥统计。脚本的默认模式留给已接入 07 的共享运行时。预览脚本不随本区 PR 分发。

## 角色与操作

| 检查 | 实机证据 |
|---|---|
| 地图、点跳 | [竖屏点图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/map.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/wmap.jpg) · [逆潮闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/0.jpg)。从标题页点地标，切换房间，退出未创建 v3 冒险档 |
| 西梯 | [触控下到 B24](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/stair.jpg) · [键盘退回 B23](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/back.jpg) · [拖动转向](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/turn.jpg) |
| 刹钳 | [轮侧](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w60.jpg) · [锈闸关闭](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/closed.jpg) · [升闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/open.jpg)。通过单区设备接口切换，预览小地图的红线不会随调试写入同步刷新 |
| 西线 | [鲸口](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/14.jpg) · [鲸口横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w14.jpg) · [鲸脊下](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w109.jpg) · [西墓穴闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w51.jpg) |
| 东线 | [高架水渠](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w75.jpg) · [东排水闸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w50.jpg) · [溢流渠](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/82.jpg) · [俯看落水](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w82.jpg) · [下层秘仪室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w55.jpg) |
| 礼堂 | [南口](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/107.jpg) · [全厅](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w107.jpg) · [渡船](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/108.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w108.jpg) · [领主王座](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/52.jpg) · [横屏](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w52.jpg) |

迭代中，先把水轮厅与鲸骨厅远墙的剔除距离延到 250 米，避免从门槛看见墙后的天空。再将高渠中部 15 格留给落水井。最后沿西路逐房回放，发现原路线会提前经过领主房。把 35 房南端三格改为 22 房通向送葬旗道的坡段，西线由 265 缩至 181 格。图像记录覆盖迭代过程，最终数据按 19 段楼梯复验。

## 实模通行

117 间、9,778 格、2,858 个叠层平面坐标，最多三层。19 段连续坡道合计 93 格，2,604 级踏步。5,787 处按楼层登记的碰撞。两种地图的 SVG 轮廓分别抽取每房外包矩形内的全部格心，9,778 个可走格命中，2,387 个空格排除。

七闸全关从 0 房覆盖所有格，198 对相邻房间中 191 对开放。三路依次 99、181、175 条格边，各自都在最后一段才到 52 房。七闸全开实走 34,642 条有向连接，按每边 86 次位移检查终点，误差低于 0.04 米。左右各偏 1.2 米再取端点、四分点和中点，半径 0.29 米的角色可通行。

下表比较触发房中心到 0 房中心的最短步数。每次仅开当前一闸。末列是门关闭时，从门的一侧格心走到另一侧所需的实际路程。

| 触发房 | 机关 | 关闭 | 开启 | 关闸绕行 |
|---|---|---:|---:|---:|
| 60 | 合上水轮刹钳 | 43 | 19 | 372.4 m |
| 2 | 抽出铁舌 | 47 | 33 | 416.3 m |
| 64 | 卷起检票栅 | 70 | 38 | 296.4 m |
| 17 | 绞回拖网 | 82 | 64 | 235.6 m |
| 33 | 拉开铅棺闸 | 121 | 107 | 485.0 m |
| 74 | 抬起排水栅 | 69 | 61 | 174.8 m |
| 70 | 收起净池拦栅 | 73 | 63 | 296.4 m |

逐闸检查双向阻挡、半程位移、完全升起和复位。刹钳合上后转轮矩阵停止变化，瀑流隐藏。复位后两者恢复。1 房核对为无自定义事件的原战斗房，减员绑定第 0 号设备。预览器关闭巡逻，未验证实际双人战、读档复位、酒窖解锁和跨区往返。这些依赖共享运行时。

## 视线和绘制量

从房心眼高 1.68 米射向大道实体，记录首个模型交点。竖屏下另一塔的中心投影在画外。

| 机位 | 目标 | 首次命中 X、Y、Z（米） |
|---|---|---|
| [86 落水灯龛](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/86.jpg) · [宽幅](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w86.jpg) | 时计塔北钟面 | 379.90，451.17，−1000.27 |
| [98 冰潮灯龛](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/98.jpg) · [宽幅](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/07-tides/review/w98.jpg) | 主塔东侧红窗 | −434.55，744.00，−1246.00 |

竖向 48°，每房预设及四个正向各一组。每档 585 个视锥，计算可见实例网格的绘制批次和三角面，计入动态器件，未计角色、反射重绘与后处理。未测实体手机帧率。

| 视口 | 批次峰值 | 三角面峰值 |
|---|---:|---:|
| 360 × 800 | 76 | 171,200 |
| 1280 × 760 | 76 | 211,897 |
