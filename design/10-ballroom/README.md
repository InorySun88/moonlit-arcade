# 10　舞踏馆

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[全城方位](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/castle-atlas.html) · [路线初案](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/scheme.svg) · [场景与装饰样稿](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/study.png) · [施工放线](construction.md) · [初版预览记录](acceptance.md)

## 110 间房逐室对照

[离线图册](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/index.html)可以按房名、陈设或编号查找。拖动分界线能在同一机位看精修前后，切换标签可看四向实景、游戏模型五视图、设计五视图及竖屏。右侧平面按实际格子绘制，可沿门位查看相邻房间。

[逐室验收与性能](verification.md) · [六层实机截图](verification.md#从游戏入口直接参观) · [绘图指令](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/prompt.txt) · [自动检查](check.mjs) · [实机取景](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/render.mjs)

| 终幕舞台 | 止舞绞盘 |
|---|---|
| [王座、悬冠与两侧吊灯（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/comparison/40-after.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/index.html) | [制动轮与卷筒（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/comparison/84-after.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/10-ballroom/index.html) |

从藏书库东门出来，两道尖拱把远处的蔷薇吊灯遮得只剩一角。走上镜面舞池，灯花在脚下合拢，双竖琴之间露出上楼的红毯。要找出这座舞台靠什么转动，得先离开舞池，去更衣间南边找一架向下的梯子。

[34F 横穿镜面舞池，正前方是旋舞台、天鹅竖琴和红毯梯（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/walk/-7.jpg)

## 同一座舞台有三个入口

[六层分色，橙点为楼梯，红条为可开启的栅门（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/routes.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/routes.svg)

| 走法 | 地标顺序 | 关闸时经过的格边 |
|---|---|---:|
| 正面 | 藏书库门 → 化妆厅 → 镜面舞池 → 旋舞台 → 双竖琴 → 红毯长阶 → 断弦剧场 → 终幕舞台 → 午夜舞台梯 → 钟面后门 | 199 |
| 台底 | 藏书库门 → 落景梯 → 卸景灯房 → 止舞绞盘 → 提线暗道 → 提线梯台 → 乐师席 → 黄铜号角厅 → 卸妆室 → 玫瑰宴堂 → 断弦剧场 → 终幕舞台 → 钟面后门 | 325 |
| 包厢 | 藏书库门 → 假面回廊 → 假面前廊 → 蔷薇看台 → 空中包厢 → 午夜露台 → 乐师外梯 → 听风台 → 钟面后门 | 157 |

正面的终幕封扣在门背后。初次抵达王座，要退回断弦剧场，从指挥休憩室绕去午夜舞台梯。拉开封扣，下次可直通王座。台底路线能绕过舞池守卫，从后台走进乐师席。包厢路线起初要从更衣镜后绕进假面回廊，沿南北两排包厢从灯花上方经过。

| 舞台上 | 舞台下 |
|---|---|
| [旋舞台四向实景（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/tour/3.webp) | [配重与绞盘（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/tour/84.webp) |
| [假面前廊的面具和两侧观演席（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/comparison/51-after.webp) | [更衣间的立镜与舞衣（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/comparison/44-after.webp) |

## 最后一段向西折回

[楼板分解及沿正面走法展开的高差（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/structure.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/structure.svg)

上层外梯向北，听风台接入钟塔后门。从较低的残月露台看西北主塔，到了午夜露台再回头看钟盘。两处都能看见自己将去的高处。

| 残月露台 | 午夜露台 | 乐师外梯 |
|---|---|---|
| [红窗与尖顶（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/mobile/67.webp) | [东塔盘心（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/mobile/73.webp) | [外梯上望（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/mobile/103.webp) |

## 空间参考

对照[《晓月圆舞曲》区域图](https://www.castlevaniacrypt.com/aos-maps/)和[《血污》藏书库回路](https://holdtoreset.com/BLOODSTAINED-RITUAL-OF-THE-NIGHT-LIVRE-EX-MACHINA-GUIDE/)，把主厅两端连接到可以从背面开启的支路。[史东薇尔](https://eldenring.wiki.gg/wiki/Stormveil_Castle)的高低绕行、[洛斯里克高墙](https://www.neoseeker.com/dark-souls-iii/walkthrough/High_Wall_of_Lothric)与[王城](https://www.neoseeker.com/dark-souls-iii/walkthrough/Lothric_Castle)的回程启发了后台梯与幕侧短门。[幽邃教堂](https://www.neoseeker.com/dark-souls-iii/walkthrough/Cathedral_of_the_Deep)和[冷冽谷往亚诺尔隆德](https://www.gamepressure.com/darksouls3/irithyll-of-the-boreal-valley-path-to-anor-londo/zc8938)用于比较高处回望和登阶后地标重现的时机。房间、三条路线与模型按本区门坐标独立设计。

[ImageGen 场景及竖琴、灯、包厢、扳柄样稿（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/10-ballroom/study.png)
