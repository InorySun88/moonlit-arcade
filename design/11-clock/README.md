# 11　时计塔上层

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[逐室五视图与实机对照](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/index.html) · [出图说明](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/prompt.txt) · [集成验收](acceptance.md) · [实机拍摄脚本](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/capture.mjs)

图册按游戏房号 000–110 收录全部 111 间，支持离线打开、按层筛选、从门位跳到相邻房间。每间都能拖动滑杆查看同机位改造前后，对照原稿与游戏的俯视、北、东、南、西五个方向。每间的参观画面保留游戏界面，含 [1152 × 720 横屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/065-tour.jpg) 和 [360 × 800 竖屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/065-portrait.jpg)。地图上的楼梯和门位来自游戏格网。宝箱房还收录实际领取前、开盖和领取后的画面。

| 房间 | 改造前 | 实机全景 | 五视图设定 |
|---|---|---|---|
| [002 双簧护卫](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/index.html) | [双簧护卫改造前（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/002-before.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/002-before.webp) | [双簧护卫实机全景（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/002-hall.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/002-hall.webp) | [双簧护卫五视图（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/002.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/002.webp) |
| [044 永夜表盘](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/index.html) | [永夜表盘改造前（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/044-before.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/044-before.webp) | [永夜表盘实机全景（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/044-hall.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/044-hall.webp) | [永夜表盘五视图（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/044.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/044.webp) |
| [065 天文齿盘·藏兵室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/index.html) | [天文齿盘·藏兵室改造前（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/065-before.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/065-before.webp) | [天文齿盘·藏兵室实机全景（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/065-hall.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/065-hall.webp) | [天文齿盘·藏兵室五视图（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/065.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/065.webp) |
| [068 擒纵层](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/index.html) | [擒纵层改造前（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/068-before.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/068-before.webp) | [擒纵层实机全景（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/068-hall.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/068-hall.webp) | [擒纵层五视图（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/068.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/068.webp) |
| [087 河砂滤床](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/index.html) | [河砂滤床改造前（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/087-before.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/087-before.webp) | [河砂滤床实机全景（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/087-hall.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/087-hall.webp) | [河砂滤床五视图（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/087.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/087.webp) |
| [105 残月观台](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/11-clock/index.html) | [残月观台改造前（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/105-before.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/105-before.webp) | [残月观台实机全景（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/105-hall.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/views/105-hall.webp) | [残月观台五视图（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/105.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/plates/105.webp) |

[房间陈设表和墙饰](../../dist/clock-details.js)逐间指定墙柜、地面主装置、辅件和远端工位。[摆放逻辑](../../dist/clock-furnish.js)依照四格交点、现有柱位和门洞布置[三维器具](../../dist/clock-instruments.js)。[建筑](../../dist/clock-masonry.js)沿原有走线铺设铜边、地毯与引水带，楼梯和露台保留上下层视线。图片均留在设计目录，游戏直接绘制模型。

## 塔身与路线

[全城方位](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/castle-atlas.html) · [路线初案](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/scheme.svg) · [实装平面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/routes.svg) · [结构剖面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/structure.svg) · [场景及构件设定](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/study.png) · [施工放线](construction.md)

[从报时门看见日蚀摆锤（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/review/w5.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/review/w1.jpg)

舞踏馆的乐声到铜门就断了。摆钟前庭有两名守卫，身后的长阶每隔一摆才从锤边露出来。从西边的碾坊钻进发条井，可以在井后扣住棘爪，让一名守卫离岗。东边的水声通向配重井，沿着链条往上，能从背后抵达梯厅。

## 过桥的三条路线

[九层实装平面（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/routes.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/routes.svg)

下表按七闸全关时依次走过地标格心计数。门厅和桥门格心都在门前，可直接原路折返。

| 走法 | 经过的房号 | 格边 |
|---|---|---:|
| 正面沿摆井上行 | 5 → 1 → 58 → 11 → 60 → 24 → 26 → 37 | 69 |
| 西翼绕到停锤棘爪，再经高处过街 | 5 → 6 → 3 → 50 → 86 → 12 → 13 → 30 → 27 → 91 → 37 | 191 |
| 东翼循滴漏上配重井 | 5 → 55 → 4 → 18 → 21 → 52 → 33 → 0 → 37 | 97 |

梯厅北面的月纹栅门由本层放下，通 06。西门通 12。继续往上，西轴梯和东面的迟到者楼梯都能到天文齿盘。接下来的折梯在中空塔身两侧交替朝北和朝南，一翼被截断时可沿另一翼返回。领主和三座秘仪都在通行线之外。

[南钟盘背面（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/review/w48.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/review/wvista.jpg)

穿过断针长廊，能从背面读到反向的罗马时标。靠近南栏向西南下望，可透过轮辐看到凯旋大道。西面的残月观台则正对主塔红窗。

## 七闸

距离按各闸两侧相邻格心间的最短绕行路线计，包含阶梯高差。打开后均为 7.6 米。

| 操作房 | 门两端 | 关闭时绕行 |
|---|---|---:|
| 86 扣紧停锤棘爪 | 停锤棘爪 ↔ 摆锤底座 | 479 m |
| 50 抽出发条侧栓 | 发条井 ↔ 簧片验音室 | 312 m |
| 88 放净滴漏 | 放水栓 ↔ 滴漏井 | 312 m |
| 91 抽开摆架闩 | 摆架闩 ↔ 浮庭长桥门 | 553 m |
| 92 松开回梯卷筒 | 回梯卷筒 ↔ 复鸣座 | 205 m |
| 68 提起擒纵叉 | 逆流摆廊 ↔ 擒纵层 | 401 m |
| 100 拨开断针 | 断针长廊 ↔ 小指针台 | 616 m |

[九层轴测和标高（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/structure.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/11-clock/structure.svg)

## 空间参考

比较[《晓月圆舞曲》时计塔区域图](https://vgmaps.de/maps/view?m=21170)和[《血污》双龙之塔的行进顺序](https://www.nintendolife.com/guides/bloodstained-walkthrough-part-3-dian-cecht-cathedral-and-towers-of-twin-dragons)，把纵向攀登切成能从对岸看见下一轮折梯的短段。

[史东薇尔城侧路](https://www.powerpyx.com/elden-ring-stormveil-castle-walkthrough/)、[洛斯里克高墙](https://www.neoseeker.com/dark-souls-iii/walkthrough/High_Wall_of_Lothric)和[王城](https://www.gamepressure.com/darksouls3/lothric-castle/z789c3)用于推敲前庭压力、绕侧和开闸折返。[幽邃教堂](https://primagames.com/eguides/dark-souls-iii-eguide-steam/walkthrough/cathedral-of-the-deep)与[冷冽谷至亚诺尔隆德](https://www.neoseeker.com/dark-souls-iii/walkthrough/Irithyll_of_the_Boreal_Valley_%E2%80%93_Part_2)用于比较多路重逢和登高后的远景。这里以摆井、放梯厅和两处不同朝向的望口组织回环。
