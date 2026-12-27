# 08　王族墓穴逐室验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[112 室图册](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html) · [施工放线](construction.md) · [逐室表](rooms.md) · [区域检查](check.mjs) · [浏览器采集](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/08-crypt/capture.mjs)

使用十三区集成工作树的真实地图、角色、材质、灯光和碰撞代码。区域编号 08 在游戏内部对应 12。所有测试使用新建的内存存档或隔离的浏览器上下文。

## 原画与实机

112 间房各有一张 ImageGen 五视图，合计 560 个设计视向。原画按原像素尺寸压为 WebP，87 张为 1536 × 1024，24 张为 1774 × 887，1 张为 1672 × 941。合计约 44.7 MiB，未放入运行目录。原画用于对照题材、色调和器物。个别题字、比例、洞口与实际地格不一致，图册另列由游戏导出的精确平面、门向和楼梯。开放中殿及码头的敞开边界照旧。

每室另有一张实际俯视、两张同机位前后图、一张四向拼图和一张竖屏参观图。全册 672 个 WebP 文件逐张解码，尺寸、图像内容及散列去重检查均通过。图册在本地文件模式验证了 112 页的加载和邻室链接、首尾翻页、左右方向键、390 像素竖屏及 320 像素窄屏。既有的 [review](https://github.com/InorySun88/moonlit-arcade/tree/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/review) 是早期区域原型记录，本轮画面均在 [views](views/) 中。

|房间|原画|俯视|改造前|改造后|四向|参观|
|---|---|---|---|---|---|---|
|[019 殉马长坑](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)|[五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/19.webp)|[长坑](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/plan-19.webp)|[原](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/before-19.webp)|[石马与葬车](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/after-19.webp)|[四壁](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/walls-19.webp)|[人物](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/tour-19.webp)|
|[041 三重拱桥](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)|[五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/41.webp)|[桥轴](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/plan-41.webp)|[原](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/before-41.webp)|[券拱与水带](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/after-41.webp)|[桥头](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/walls-41.webp)|[人物](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/tour-41.webp)|
|[046 金页夹室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)|[五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/46.webp)|[书案](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/plan-46.webp)|[原](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/before-46.webp)|[金页经架](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/after-46.webp)|[四壁](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/walls-46.webp)|[人物](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/tour-46.webp)|
|[077 锚链岸](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)|[五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/77.webp)|[岸线](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/plan-77.webp)|[原](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/before-77.webp)|[铁锚与链架](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/after-77.webp)|[码头](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/walls-77.webp)|[人物](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/tour-77.webp)|
|[100 流骨沙洲](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)|[五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/100.webp)|[滩线](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/plan-100.webp)|[原](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/before-100.webp)|[船肋与散骨](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/after-100.webp)|[四壁](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/walls-100.webp)|[人物](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/tour-100.webp)|
|[111 空王墓](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/index.html)|[五视图](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/111.webp)|[墓室](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/plan-111.webp)|[原](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/before-111.webp)|[悬冠空椁](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/after-111.webp)|[四壁](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/walls-111.webp)|[人物](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/tour-111.webp)|

- 横屏对照使用同一房心、朝向、眼高 2.1 米、48° 竖向视角和 800 × 450 画面。旧场景从 Git 的 `6270c50` 读取王族墓穴模块。采集时仅在浏览器内替换起始区域和相机，固定时刻，关闭角色、界面和湿地反射。高仰角的凿光室、沉灯井底保留向上观察的构图。
- 每室北、东、南、西各取一景，合为 1600 × 900。相机高 4.1 米，竖向视角 63°，沿实际通路后退。桥室沿桥轴看连续拱门，敞廊可见邻室。四张原始视口的批次、三角面和取景地格随 [采集数据](views/after.json) 保存。
- 1024 × 1024 正交俯视按实际层面裁切。剖切面在地面上方 8.32 米，分区取本地细节和近灯。俯视专用相机后移至房间画幅宽度的 1.1 倍，曝光系数为 1.4，关闭跟随镜头的局部阴影贴图，以免在地面中央留下阴影边界。高于剖切面的构件看四向实景。梯段、跨区门、操作点和每组陈设的占地看[实测数据](views/survey.js)。
- 竖屏以 450 × 1000 进入原游戏参观模式，从地图选择每一室，逐个核对区域、房名、角色画面和参观状态，保存游戏画布。这一轮未替换游戏脚本。

## 实际步行

[![沿红毯走入七代王陵](https://raw.githubusercontent.com/InorySun88/moonlit-arcade/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/walk-2.jpg)](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/walk-2.jpg)

在原游戏地图选择一次[守陵道南门](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/08-crypt/views/walk-0.jpg)，按住奔跑键前行，依次进入[七代王陵](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/walk-2.jpg)、[执戟前庭](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/walk-3.jpg)、[倒悬王椁](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/08-crypt/views/walk-6.jpg)，再后退经过 003、002 回到 000。沿途 7 条房名记录均与预期一致。截图保留参观界面、雷达、角色和反射。参观模式不产生战斗和存档，战斗另用游戏事件接口验证。

## 空间、碰撞和事件

|项目|结果|
|---|---|
|房形与门|112 室、11,448 格、五层平台、19 段楼梯共 152 格、171 处内门、2 个区门。含敞开边界共 186 对相邻房间。3,385 个平面坐标有多层走面，最多四层。|
|室内与四壁|67 种模型共 1,354 组独立陈设，每室 4 至 25 组。36 道横梁或石拱另计。423 个主龛、392 组低架按 14 类主题布置。102 间房四面均有主龛，10 间房位于连通大殿或岸台，保留开放方向。|
|通道|本区地格内的 4,458 个分层阻挡体未检出相互重叠。11,296 个平格中 11,288 格距本室陈设、龛或侧架不超过 3 格，另 8 格为冥河渡口向南的开敞区域。水池及其外缘均在本室平地内。|
|步行|七闸全关时各室、区门与操作点可达。三条地标线依次经过 122、222、242 个格间连接。全开后用实际 walk 双向遍历共 41,036 条有向连接，每隔 0.38 米检查格心线两侧 1.2 米净空，含上下梯段。|
|事件|10 个宝箱、4 座祭坛、5 个休息点分别交互后读档，核对角色位置、领取状态及休息提示。每个宝箱检查 16 个朝向的接近位置。16 个战斗房逐个使用独立新档。执戟前庭检查巡逻净空、接触开战和两名守卫，另 15 间使用实际移动距离触发遭遇，核对战斗归属的区域和房间。两个跨区门逐个往返。|
|七闸|检查关闸阻断、绕行距离、开闸直通与闸体升起。全城测试遍历 128 种开关组合，覆盖命索影响下的双卫与单卫、存档恢复及战败回档。另测首闸倒冠下降 5.8 米，第六闸渡船靠岸 14 米。|
|视线|凿光室眼高 1.68 米，两条射线首个交点分别落在主塔红窗和尖顶外表面，与预期目标相距 0.001 米以内和 0.31 米以内。|

## 绘制和帧间隔

使用本地 Chromium 的 Metal 后端。[原游戏步行记录](views/walk.json)在 1280 × 760、画质档 1、开启湿地反射时，采集到 4,771 个动画帧间隔。中位 8.3 毫秒，P95 为 8.9 毫秒，P99 为 10.1 毫秒。数据包含经过主殿时的截图开销，仅代表本机无头浏览器的这一趟参观。未在实体手机上测帧率。

|测量范围|视点数|平均绘制批次|峰值批次|平均三角面|峰值三角面|
|---|---:|---:|---:|---:|---:|
|[旧场景同机位](views/before.json)|112|66|120|104,554|265,100|
|[新场景同机位](views/after.json)|112|96|144|152,401|325,168|
|[四向广角实景](views/after.json)|448|100|150|183,466|359,266|

上表来自 WebGL 渲染器，三角面和批次分别取峰值。正交剖切需分区重绘，[其数据](views/plan.json)不计入正常游戏开销。另用 48° 视锥逐室取预设和四个正向，统计裁剪后的可见实例，未计角色、镜面重绘和后处理。360 × 800 共 560 视点，峰值 110 批、153,447 面。1280 × 760 共 560 视点，峰值 118 批、211,623 面。每个视点的检查上限为 200 批、450,000 面。

## 复验

在工作树根目录运行 `node design/08-crypt/check.mjs` 可核对实模、位置数据、图片、采集统计和事件。检查通过，涵盖 112 室和 672 张图。只有实际改动布局并复核后，才用 `--record` 更新图册平面数据。

原分支基于 `6270c50` 时通过全城测试。同步主线 `4a85433` 后，`npm test` 与 `npm run castle` 在凯旋大道自动战斗 `check-castle.mjs:358` 得到败北，断言要求胜利。单独运行 `node check-combos.mjs` 时，`check-combos.mjs:820` 的莲花切换路线断言失败。在相同版本的未改动主线上运行 `npm test` 和 `node check-combos.mjs`，分别复现了这两处失败。本区保留原有战斗逻辑和断言。

需要重新采集实景时，使用可用的 Playwright Core 与 Chromium。脚本支持由 `PLAYWRIGHT_MODULE` 指向已有模块，默认使用 Metal，可通过 `SOFTWARE_GPU=1` 使用软件渲染。调用格式为 `node design/08-crypt/capture.mjs after 19 41`。模式包括 `before`、`after`、`plan`、`tour` 和 `walk`，前四种省略房号即顺序处理全区，最后一种固定走主殿往返线。每次只启动一个浏览器，仅读取本地游戏文件。
