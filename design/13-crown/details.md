# 主塔上层 · 逐房设计与实机验收

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[121 间图册](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/index.html) · [登塔路线](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/13-crown/routes.svg) · [实装数据](survey.js) · [取景参数](views.json) · [可执行检查](../../check-crown-details.mjs)

本区在参观地图中编号 13，运行时区域索引为 8。房号从 0 至 120。八个主标高自 90F 到 160F，依次有 18、15、17、15、14、15、14、13 间，其中 33 间为露台或敞廊。

## 从五视图到实装

参照外墙「藏兵侧室」的设计方法，逐室将中文房名、用途、7.6 米格距、房间轮廓、出口朝向与楼梯位置交给内置 ImageGen。每张原案左侧为北向上的俯视平面，右侧为北、东、南、西内立面。局部画稿存在文字、门数、轮廓或朝向误差。施工以游戏实际门洞、结构、任务落点和跨区视线为准。原案单独存为 WebP，未贴到三维模型上。

以 0 号王宫升降井为例，输入轮廓为 `[[-2,3,2,5],[-1,6,-1,7]]`，四个出口为 `[[0,3,"S"],[-2,4,"W"],[2,4,"E"],[0,5,"N"]]`。矩形含边界，坐标向东、向北递增。统一的画面要求是冷色石肋拱、浅色束柱、蓝玻璃、酒红织物、乌木、鎏金构件与暖烛，保留通行中轴。升降井的绳轮、钢索和配重围绕北端铁栅布置，[实际降梯后](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/actual/0O.webp)仍能读出跨区门徽。

[逐房配置](../../dist/crown-suites.js)记录 121 个主题、22 种纹饰、8 组织物配色。每间先按半格坐标放六组主陈设，再排定扩展陈设、壁面和成对拱柱。立面按北、东、南、西分配，门洞、梯口和观景点单独留空。场景保留原有 289 组物件，新增 2,099 组落地陈设和 1,772 组沿墙陈设，另设 71 组双柱。陈设在建图时进入碰撞索引，模型按同一份坐标和朝向装配。

- [置星库](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/index.html)以不同姿态的黄道环、望筒和天图分出观测位和收纳位。[朝东的窗](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/actual/63E.webp)用东栏瞄准环框出远处时计塔。
- [金线绣房](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/index.html)两列织机之间保留主走道，绣框与线案分开。[雪藏粮仓](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/index.html)使用成排粮架、秤台与酒桶。[近卫司](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/index.html)围绕推演桌布置座椅和仪仗。
- [朝见阶](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/actual/12U.webp)以红幔标示井心，[月食内门](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/actual/65D.webp)沿西阶使用连续筒拱和垂灯，[燕尾梯](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/actual/13U.webp)以银蓝灯柱引向东阶。21 跑各 280 级，保留原有可行走坡面，毯面贴合各级踏面和立面。
- [夜宴厅](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/index.html)保留长桌和宴席，增加纵向织毯、帷幔、餐器与灯树。[侍酒内庭](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/index.html)设桶架和试饮台，拉闸能打开回听审席的近路。
- [城主之间](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/index.html)保留七道红窗与御座，以成对翼像、卫甲、听席和祷书台列于两侧。天仪悬在地面星盘上方，避开战斗动线。[望桥南廊](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/13-crown/actual/119E.webp)保留东桥和浮庭的俯瞰视线。

## 图册和镜头

全部 1,312 张 WebP 均位于本设计目录。`dist` 不引用这些文件。离线使用时可直接打开 [index.html](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/index.html)。在仓库根目录提供 HTTP 静态服务时，图册另显示前往游戏参观模式的链接。

| 文件规则 | 张数 | 内容 |
|---|---:|---|
| `{id}.webp` | 121 | 每室一张五视图原案 |
| `before/{id}.webp`、`actual/{id}.webp` | 242 | 原版与精修后的实机全景，机位和视场角相同 |
| `actual/{id}{N,E,S,W}.webp` | 484 | 北、东、南、西向实机取景 |
| `actual/{id}P.webp` | 121 | 北向上正交水平剖面，原图可见相邻空间 |
| `actual/{id}{V,M}.webp` | 242 | 桌面和触屏模拟的原生参观视角，保留角色与 UI |
| `actual/{id}{U,D}.webp` | 42 | 21 跑楼梯，上行与下行各一张 |
| `actual/{id}{T,L,O}.webp` | 25 | 七处扳杆及闸门开合、升降井和王权屏风的状态对照 |
| `actual/{id}{C,G,B}.webp` | 35 | 19 间宝箱房、15 处巡逻点、撤令后的一场守卫战 |

全景、四向和梯段使用游戏渲染器的固定自由镜头，隐藏角色与界面。旧版从本次改动前的五个 `crown*.js` 模块重拍。`views.json` 每行对应一个房号，A 为全景，NESW 为四向，UD 为梯段。数组依次为相机三坐标、目标三坐标、地坪高度与垂直视场角。P 追加正交半高，画幅 16∶10。剖面在地坪以上 5.91 米截顶，拍摄时放宽细节距离裁剪。图册将剖面裁至各房的真实轮廓，并按原有格网补画楼梯。点门可查看相邻房间。

V 和 M 使用未经镜头注入的游戏，通过 `?map=13&room=房号` 和游戏地图切换。交互截图在隔离的全卡档通过游戏的地图移动接口定位，使用调查键开启宝箱与机关，接触守卫后读取战斗状态。自由镜头、参观与交互照片分列，便于核实角色尺度和交互提示。

## 可执行检查

在仓库根目录运行 `node check-crown-details.mjs`。追加 `--walk` 可在默认 48° 垂直视野和 1280 × 760 画幅下，对 8,994 个格心各测四个正方向。调整布局或机位后，`--survey` 只刷新实装数据，照片需按受影响机位重新采集。正常检查比对数据、文件头、长度和全图哈希，验证图片完整且互不重复。

| 项目 | 检查结果 |
|---|---|
| 通行 | 8,994 个格心留出 0.48 米半径。实际步行 31,352 条有向连边，其中跨房 410 条。七个机关的 128 种开闭组合全图可达。 |
| 实体 | 逐组检查房间归属、碰撞占位、墙面、成对支柱和旧档回落点。对已上传的模型投射视线，覆盖 187 处开启门洞、42 个梯段方向与 6 条地标视线。 |
| 交互 | 19 间宝箱房各测四个朝向。10、20 号各有剧情和普通奖励，共 21 次领取，无重复发放。7 座祭坛与 9 个休息点均可交互。 |
| 战斗 | 39 间战斗、8 间精英、1 间主首领与 3 间秘仪的类型保持不变。15 处巡逻各取 33 个时刻，2 号房守卫在撤令前后由两人变为一人。 |
| 跨区与存档 | 26 号与浮庭长桥 29 号、0 号与主塔下层 1 号双向匹配。邻区完成三维装配后落点可用，重新读档进入该格可返程。机关与升降梯保留，旧档落在新增落地物、沿墙物或跨间立柱内时回到同一格心。 |

## 性能和边界

Node.js 26.4.0。按项目既有环境预算，游戏机位在每间取参观朝向和四个正方向，共 605 个样本。另测 647 个自由镜头与梯段机位。三角面和批次按可见环境实例统计，不含角色、界面与后处理。

| 画幅与样本 | 原版三角面 / 批次峰值 | 精修后三角面 / 批次峰值 |
|---|---:|---:|
| 360 × 800，605 | 136,155 / 101 | 197,211 / 151 |
| 1280 × 760，605 | 193,272 / 106 | 309,541 / 162 |
| 1280 × 760，格心四向 35,976 | — | 306,961 / 165 |
| 1280 × 800，自由镜头 647 | — | 411,879 / 177 |
| 单视角预算 | 450,000 / 200 | 450,000 / 200 |

远景根据模型包围盒的实装尺寸保留支撑件。城主之间纵深逾百米，将该厅主陈设的可见距离设为 100 米。[东侧听席与仪仗](https://github.com/InorySun88/moonlit-arcade/blob/09f2c6eaa4b32dc4ba0c8829786a2514f42534a6/design/13-crown/actual/42E.webp)的机位还会检查提交给显卡的胸甲与 32 条椅腿，防止远景只剩盔缨和椅背。

实机使用 Apple M4 Pro、Chromium 与 ANGLE Metal。参观模式在 1280 × 800 和 412 × 892 各走完 121 间，核对区域与房名，无页面或控制台错误。图册在 1480 与 360 像素宽度各解码全部 1,312 张图。

取长桥门、城主之间、朝东的窗、夜宴厅、女王寝宫与望桥南廊进行转镜测试。每间按住右方向键，预热 25 帧后记录 90 次浏览器动画帧间隔。两种画幅每版各 540 个样本。原版和精修版的平均刷新率均为 60.0 帧每秒，精修版两种画幅的第 95 百分位帧间隔均为 16.7 毫秒。数值受显示刷新率限制。竖屏为同机触屏模拟，未覆盖实体手机或低端显卡。

第一章 `npm run chapter:checks` 通过。主分支原有两条战斗断言仍会失败。`npm test` 在 `check-castle.mjs:358` 的第 02 区凯旋大道自动战斗断言得到败北，`node check-combos.mjs` 在第 820 行的 `lotus switch route` 断言失败。在主分支 `28e4968` 和叠加本区改动的两份独立目录重跑，均可复现。本区未改战斗规则或放宽公共断言。
