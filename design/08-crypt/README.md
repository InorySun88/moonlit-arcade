# 08　王族墓穴

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[逐室五视图与实景](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html) · [全城方位](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/castle-atlas.html) · [路线初案](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/08-crypt/scheme.svg) · [施工放线](construction.md) · [逐室表](rooms.md) · [实机验收](acceptance.md)

从主塔守陵道推门入内，四根斜链把黑石王椁吊在两列白棺之间。走到棺尖下才看清，悬在头顶的冠冕是倒着的。队列在北墙折向地下，绕过承重巨桩，又回到来路脚下。再往南，送葬的金线一直铺到冥河岸边。

[守陵道南门起步，角色、地图和界面均开启（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/08-crypt/views/walk-0.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)

## 112 间房的图册

在本地打开[逐室图册](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)，可用方向键前后翻页，或沿实测图旁的门名进入邻室。每页有 ImageGen 五视图、游戏俯视剖切、实际门位、改造前后同机位、北东南西四向实景和竖屏参观。点击图片可查看原尺寸。图册可离线使用，游戏运行时不加载这些图片。

|位置|值得留意的细节|
|---|---|
|[019 殉马长坑](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)|三对带铜缰和绣冠鞍毯的石马，四辆带辐葬车停在两翼。|
|[035 西北凿光室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)|沿斜井向上能看到凯旋大道主塔的红窗与尖顶。|
|[041 三重拱桥](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html) · [046 金页夹室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)|沿桥轴看连续拱门，转入侧室看金页、横卷和三折帛画。|
|[056 灌铅室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html) · [057 熄炉间](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)|炉火与余烬、冷釜和铅锭分别落在两室。|
|[077 锚链岸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html) · [078 冥河渡口](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)|从大锚旁看卷筒与铁链，再从栈桥看会移动的渡船。|
|[094 沉棺最下层](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html) · [111 空王墓](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)|三对锁椁留出战斗通道。尽头的空椁敞开，悬冠以四链接到上梁。|

五视图的[绘制说明](prompt.txt)和房间题材供造型对照。立面题字、格数和连通方向偶有偏差。施工以[实测表](views/survey.js)、可走地格和实际门槛为准，敞廊与水岸保留通视。

## 从主塔去水脉

[五层步行面与七闸（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/08-crypt/routes.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/08-crypt/routes.svg)

两扇区门初访就能原路返回。下表按七闸全关计，从南门格心到东门格心，逐段经过指定地标。步数指格与格之间的连接数。距离包含楼梯坡度。

|走法|沿途地标|步数|米|
|---|---|---:|---:|
|仪仗正道|七代王陵 → 执戟前庭 → 倒悬王椁 → 桩腹阶 → 折阶龛 → 主塔地桩 → 十字桩座 → 冥河渡口|122|936.4|
|殉葬西廊|执幡廊 → 殉葬回廊 → 覆面人墓 → 帛画墓室 → 绞盘前室 → 断索台 → 锁骨门 → 前庭|222|1,696.4|
|东井暗渡|东井上沿 → 倒影窗 → 玄武渠 → 卷索踏板 → 流骨沙洲 → 翻舟石滩 → 暗渡灯塔 → 逆流阶口 → 招魂幡台|242|1,866.8|

西廊能在进入前庭前找到命索。松索后，倒冠落低并停转，副卫撤离。东井沿着同一枚巨型泪灯分上、中、下三层，绕到井底再从南面爬回渡口，全程避开前庭。支路另有两处尽头值得回望。安魂歌席西面的凿光室能看到主塔红窗。掩面王座再往下，黑水下廊通向最深的空王墓。

[轴测与三线纵剖（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/08-crypt/structure.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/08-crypt/structure.svg)

## 七道近路

表中距离是从闸面相邻两格绕行的实测长度。每道闸开启后两格可直接相通，距离均为 7.6 米。

|触发房|操作|直通房|全关绕行（米）|
|---|---|---|---:|
|20 西龛断索台|松开执戟卫的命索|07 桩腹阶|235.6|
|18 锁骨门|抬起锁骨门|04 王后左列|98.8|
|27 押运窄桥|抽出王印闩|07 桩腹阶|342.0|
|59 暗梁斜廊|扳下托梁销|55 西承台|266.0|
|73 哭泉暗沟|提起哭泉栅|76 招魂幡台|311.6|
|64 缚舟门|释放锚链，渡船向北靠岸|77 锚链岸|843.6|
|105 绞缆船坞|收紧绞缆|104 拖舟暗道|679.6|

## 空间参考

- 对照《晓月圆舞曲》[回廊](https://vgmaps.de/maps/view?m=21168)和[礼拜堂](https://vgmaps.de/maps/view?m=21169)的区域图，以及[《血污》的教堂与双塔行进路线](https://www.nintendolife.com/guides/bloodstained-walkthrough-part-3-dian-cecht-cathedral-and-towers-of-twin-dragons)，把同一盏井灯分别放进井沿、横廊和井底的视野。
- [史东薇尔](https://www.powerpyx.com/elden-ring-stormveil-castle-walkthrough/)、[洛斯里克高墙](https://www.gamepressure.com/darksouls3/high-wall-of-lothric-from-the-bonfire/zc8848)和[洛斯里克城](https://www.gamepressure.com/darksouls3/lothric-castle/z789c3)提供正面受压时寻找侧路的思路。前庭保留双卫，西廊撤卫，东井绕行。
- 参考[幽邃教堂](https://www.gamepressure.com/darksouls3/cathedral-of-the-deep-inside/z788fa)的回厅捷径、[冷冽谷](https://www.gamepressure.com/darksouls3/irithyll-of-the-boreal-valley/z38911)和[通往亚诺尔隆德的路](https://www.gamepressure.com/darksouls3/irithyll-of-the-boreal-valley-path-to-anor-londo/zc8938)的高差与回望。这里用塔桩的两种尺度标记折返方向，斜井是唯一通向地表的视线。

[原创场景与器物稿](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/08-crypt/study.png)由 ImageGen 辅助绘制。实景由 Three.js 与项目已有的 Sculta 构件组装，没有平民。
