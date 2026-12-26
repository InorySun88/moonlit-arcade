# 12　浮庭长桥

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[110 室逐间图录](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/index.html) · [全城方位](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/castle-atlas.html) · [路线初案](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/scheme.svg) · [分层平面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/routes.svg) · [轴测和剖面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/structure.svg) · [施工放线](construction.md) · [实机验收](acceptance.md)

[90F 荆花王座，荆枝从翼座两面拱起，红毯通向冠饰与玫瑰圣盏（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/after/42.webp) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/index.html)

从时计塔西门出来，三重尖券框住远处的红窗。沿着金边走，风把人引到两名守卫跟前。想避开他们，就在归雁廊转向北面的垂链阶。桥下有一台还在转的风箱，循着风管向上走，可以从背后合拢百叶。

## 五视图与实机对照

[逐间图录](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/12-skybridge/index.html)可在本地离线打开。拖动滑块对照同机位改造前后，点出口沿实际路线换房。每室都有一张独立的 [ImageGen 设计稿](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/prompt.txt)、一张实景去顶俯视、一张竖屏参观画面和两组四向实景。原地环视保留各面之间的距离，分面细看展示沿墙陈设。四格都按北、东、南、西顺序横向阅读。

[实机平面](rooms.js)从游戏读取每格的楼梯、门洞、闸门、操作柄和新增陈设。概念板中的标字、开口和比例偶有偏差，建模时保留游戏原有通路和交互位置。六处藏兵室按宝箱实际奖励分别展示六柄长枪。

| 房号与主景 | 设计 | 实机布局 | 同机位 | 四向实景 | 角色 |
|---|---|---|---|---|---|
| 0 归雁廊 · 双雁衔露 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/0.webp) | [俯视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/plan/0.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/before/0.webp) / [后](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/after/0.webp) | [环视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/around/0.webp) / [细看](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/views/0.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/tour/0.webp) |
| 5 停风闸室 · 铜轮百叶 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/5.webp) | [俯视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/plan/5.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/before/5.webp) / [后](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/after/5.webp) | [环视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/around/5.webp) / [细看](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/views/5.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/tour/5.webp) |
| 22 月萼庭 · 悬萼露珠 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/22.webp) | [俯视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/plan/22.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/before/22.webp) / [后](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/after/22.webp) | [环视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/around/22.webp) / [细看](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/views/22.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/tour/22.webp) |
| 42 荆花王座 · 荆枝翼座 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/42.webp) | [俯视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/plan/42.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/before/42.webp) / [后](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/after/42.webp) | [环视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/around/42.webp) / [细看](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/views/42.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/tour/42.webp) |
| 63 蝶翼花室 · 青丘春 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/63.webp) | [俯视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/plan/63.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/before/63.webp) / [后](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/after/63.webp) | [环视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/around/63.webp) / [细看](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/views/63.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/tour/63.webp) |
| 81 藤蔓回廊 · 九尾渡川 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/81.webp) | [俯视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/plan/81.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/before/81.webp) / [后](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/after/81.webp) | [环视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/around/81.webp) / [细看](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/views/81.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/tour/81.webp) |
| 86 白藤钟楼 · 白藤洪钟 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/86.webp) | [俯视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/plan/86.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/before/86.webp) / [后](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/after/86.webp) | [环视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/around/86.webp) / [细看](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/views/86.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/tour/86.webp) |
| 109 银冠回台 · 悬月银冠 | [五视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/109.webp) | [俯视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/plan/109.webp) | [前](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/before/109.webp) / [后](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/after/109.webp) | [环视](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/around/109.webp) / [细看](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/views/109.webp) | [竖屏](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/tour/109.webp) |

## 从东塔到西北主塔

[七层可行走面，按格心路线叠画三条走法（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/routes.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/routes.svg)

三条路线都从 1 时计塔西门到 29 主塔东门。长度按七闸全关、逐段经过指定地标中心计，含坡长。开闸后可省去折返。

| 走法 | 途中能看见什么 | 格边 | 米 |
|---|---|---:|---:|
| 黄线 · 正面 | 穿过剪风前庭，在东缺口抬头看悬庭底下的尖塔。跨过月萼庭后下折向南，再沿逆折台往北登上西桥 | 159 | 1,231 |
| 蓝线 · 桥腹 | 从倒悬塔廊绕到停风闸室。经寒铁配重、悬藤营地返回东缺口，再从沉香阶进入夜翼巢，经沉月池、冰盏坛上西门 | 283 | 2,195 |
| 绿线 · 北绕 | 从薄荷圃沿旧藤梯登上蝶翼花室。过播种环道和净露天井，从蜂巢内庭进白藤钟楼。上摘星花园、过雾滴浮梁，从银冠回台下到西桥 | 475 | 3,654 |

领主在西桥背后的 42 荆花王座。43 枯荣在王座西北的密廊尽头，44 风眼在西桥南翼，45 寒露在花刃连廊北侧。西桥可以直接走到底。25 夜翼巢保留飞行事件，六处高层藏兵室依次为 63、69、75、81、87、93。

[两道断口各分两折，中央庭院向北退（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/structure.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/structure.svg)

## 七道闸

| 从哪一侧操作 | 直通 | 关闸绕行 |
|---|---|---:|
| 5 停风闸室合拢送风百叶 | 3 剪风前庭，风箱停转，战斗配置由双人变单人 | 414 米 |
| 7 逆羽坛抽开断拱门栓 | 9 东缺口 | 790 米 |
| 51 旧藤梯提起旧藤栅 | 16 寒铁配重 | 357 米 |
| 21 琉璃温床内卫解除锁扣 | 65 温床阶台 | 342 米 |
| 24 流萤岸松开绞索 | 22 月萼庭 | 266 米 |
| 88 白藤钟楼灯龛放下配重 | 31 风铃穹道 | 505 米 |
| 92 天空花园密道转动暗锁 | 91 天空花园卫所 | 236 米 |

## 空间参考与造型

- [《晓月圆舞曲》区域图](https://shrines.rpgclassics.com/gba/cvaos/map.shtml)把浮庭出入口分开标识。[《血污》双龙塔](https://www.nintendolife.com/guides/bloodstained-walkthrough-part-3-dian-cecht-cathedral-and-towers-of-twin-dragons)用桥面与塔身交替改变朝向。本区用同一枚露珠在高低三处显露来帮助辨向，所有转接都能步行。
- [史东薇尔城](https://www.powerpyx.com/elden-ring-stormveil-castle-walkthrough/)、[洛斯里克高墙](https://www.neoseeker.com/dark-souls-iii/walkthrough/High_Wall_of_Lothric)和[洛斯里克城](https://www.gamepressure.com/darksouls3/lothric-castle/z789c3)用于研究正面压力与侧路。近路入口在前庭之前，出口在守卫侧后。
- [幽邃教堂](https://www.neoseeker.com/dark-souls-iii/walkthrough/Cathedral_of_the_Deep)和[冷冽谷到亚诺尔隆德](https://www.gamepressure.com/darksouls3/irithyll-of-the-boreal-valley-path-to-anor-londo/zc8938)用于比较回程与远望。玩家在低处看过钟楼，再从钟楼另一边见到先前走过的桥。

[ImageGen 原创场景与装饰设计](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/12-skybridge/study.png)只供造型参考。实景用 Sculta 构件和 Three.js 曲面装配，露珠、金环、白藤、风箱和两塔均在三维世界中。
