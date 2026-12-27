# 椿与返棘 · 模型

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[单文件预览](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/viewer.html)　·　[可播放 GLB](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/Tsubaki.glb)　·　[Sculta 硬件](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/Tsubaki.sculta)　·　[角色设定](../README.md)　·　[动作视频](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/review/return.mp4)

查看器把模型、贴图、Three.js 和许可证放在同一个 HTML 内。文件落地后可用支持 WebGL 2 和 DecompressionStream 的浏览器直接打开。查看器不依赖本地服务器，也不读取同目录文件。

## 重建

从仓库根目录运行下面这条命令。这里使用 Node.js 26.4.0 和 npm 11.17.0。首次安装需要 npm 包或本机缓存。

```sh
cd design/characters/tsubaki/model && npm install --no-package-lock --no-audit --no-fund && npm run build && npm test
```

[package.json](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/package.json) 固定了 sculta-3d 0.4.7、three 0.187.0、esbuild 0.28.2 与 gltf-validator 2.0.0-dev.3.10。网格使用仓库的 [geometry.js](../../../../dist/geometry.js) 和 [Three.js](../../../../dist/vendor/three.js)，导出与查看器使用 npm 的 Three.js。构建保留藤乃的 Sculta 转 STL、坐标转换、GLB 贴图嵌入和单文件打包方式。macOS 使用 sips 把贴图以质量 96 写成 JPEG，其他系统可直接嵌入原 PNG，文件大小会变化。全程无需 Blender。

| 入口 | 内容 |
| --- | --- |
| [tsubaki.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/tsubaki.mjs) · [rig.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/rig.mjs) | 装配、绑定、权重、变形目标和采样时刻 |
| [portrait.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/portrait.mjs) | 颅面、鼻唇、耳廓、睫毛与眨眼，分束梳向左后髻，花瓣和金坠 |
| [costume.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/costume.mjs) | 颈肩、胸背、骨盆与腿，交襟、翻边、内衬、束带、开口皮扣、靴底与靴跟 |
| [hands.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/hands.mjs) · [handle.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/handle.mjs) | 分指手掌、指甲、放松形变和右手中的同轴直柄 |
| [sculta.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/sculta.mjs) | 生成并验证 21 个封闭实体，包括花苞、箍、柄芯、金坠、带头、铆扣与靴跟 |
| [motion.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/motion.mjs) · [lash.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/lash.mjs) | 肩肘逆运动学、腕向、重心转移、双脚锚定、鞭身导线、八股交织几何和弧长重采样 |
| [build.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/build.mjs) · [stage.html](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/stage.html) · [stage.js](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/stage.js) | 导出、自检和断网查看器 |
| [verify.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/verify.mjs) | 读回磁盘上的 GLB，检查插值姿势、落地、握持、接触、穿插和波峰 |

外部贴图来自本目录的 [脸](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/face.png)、[发束](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/hair.png)、[绒面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/velvet.png) 及设定原图中的 [前襟](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/studies/c01-bodice.png)、[袖](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/studies/c02-sleeves.png)、[裙](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/studies/c03-skirt.png)、[靴](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/studies/c04-boots.png)、[腰带](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/studies/a04-obi.png)、[皮扣](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/studies/a03-keeper.png)。各自按网格分区取样。正面立绘没有打包进 GLB。

## 尺度、握点与动画

源码用厘米，导出用米。Y 轴向上，正面朝 +Z，本人右手在 −X。171 厘米为设定身高，穿靴计入发顶的首帧包围盒高约 179.14 厘米。Sculta 文件为 Z 轴向上的硬件装配工位，直柄在工位上竖放。GLB 中花苞、握柄、根部金箍共用右手局部坐标。握点到出鞭口 13.24 厘米，花苞至金箍约 22.6 厘米。柔性段沿导线约 381.03 厘米，末端约 17.5 厘米淡入象牙白。

- **Idle** 持鞭待机 5 秒。呼吸带动胸廓和锁骨，眼睑与睫毛一起闭合，金坠、鬓发、下摆随重心轻摆。
- **Return** 一圈归掌 7.2 秒。左掌移开，右腕送鞭。进入低环的长度增加时，可留在掌边的圈数随之减少。回收时中段先回到左手，再分两次盘好。白梢随弧长方向的波峰最后到达。
- 两段都可在 GLB 播放器直接循环。鞭身是 160 段连续曲线，沿线 161 个采样关节与一根公共根骨组成第二套蒙皮。每个顶点受相邻关节控制。位置与朝向在构建时烘焙，快速弯折处加密关键帧。待机和招牌动作分别使用 61、361 个骨架采样时刻。
- 空手是查看器的持握选项。它隐藏整件返棘，使用 GLB 中保存的双臂放松旋转与双手 `Relax` 形变，保留呼吸、眨眼和重心变化。GLB 只包含上面两个动画片段。

## 验收记录

构建得到 306,139 个顶点、556,320 个三角形、89 个网格、29 个材质，人物 22 个关节，鞭身含根骨 162 个关节。所有顶点权重归一，索引有效。Sculta 严格模式检查 21 个实体，共 7,216 个三角形，均闭合且绕序一致。Khronos glTF Validator 返回 **0 错误、0 警告**。另有 9 条 `IMAGE_NPOT_DIMENSIONS` 信息，对应 9 张 1254 × 1254 内嵌贴图。

[胸廓与交襟近景](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/review/bodice.jpg)对应同一份 GLB。胸廓、胸部左右曲面和锁骨构成连续的人体网格，交襟在中线处按衣料张力过渡。测试从正面投射射线检查绑定姿势。在高 145 厘米处，中线两侧各 3 厘米的表面比中线向前约 2.87 厘米。另在两段动画中，以胸廓为坐标系，按 1 毫米间距抽查中线左右各 12 厘米、高 132.5 至 151.5 厘米范围内的前襟、绣边与内衬，未检出皮肤穿出。

读回 GLB 后以 60 Hz 检查，含首尾共 734 帧。下表距离均为厘米。鞭长为相邻关节的折线和，柄根偏移比较实际金箍出口与鞭身首关节。脚底漂移以两靴的鞋底、鞋跟顶点相对首帧的最大位移计。

| 指标 | Idle · 301 帧 | Return · 433 帧 |
| --- | ---: | ---: |
| 鞭身弧长范围 | 380.119–380.137 | 379.368–380.800 |
| 柄根最大偏移 | 0.000052 | 0.014847 |
| 鞭身最低离地 | 51.285 | 5.064 |
| 双脚最大漂移 | 0.000025 | 0.000006 |
| 鞭段间最小间隙 | 0.253 | 0.239 |
| 花苞包围球至袖口最小间隙 | 0.183 | 0.093 |
| 托圈时与左手的有符号间隙 | −0.022 至 −0.021 | −0.022 至 +0.037 |
| 首尾鞭身关节位置差 | 0 | 0 |

鞭身外径按编皮凸起加大 4.6% 估算。每个时间点用变形后的三角网格检查鞭段与裙摆、躯干、双臂、靴子、头发及后髻，未检出穿插。左手承托处允许轻压，最大包络重叠约 0.23 毫米，最大间隙约 0.37 毫米。右手五指到柄轴的最近半径在 1.248–1.331 厘米之间。对照去除波动的同一导线，第 26、66、110、155 个采样位置的波峰分别在 1.27、1.60、1.97、2.20 秒到达，靠近白梢的测点滞后约 0.93 秒。

[桌面 1440 × 900](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/review/desktop.png) 与 [手机横屏 844 × 390](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/review/mobile-landscape.png) 均用 Playwright 驱动 Chromium，断网打开本地 HTML。两端均走完两个循环，检查全部七个镜头、持鞭与空手互切、旋转、暂停、拖动进度及三档速度，桌面另测滚轮和右键平移，手机模拟单指旋转与双指缩放。回到持鞭后同帧画面恢复一致。无外部请求和页面报错。

碰撞结果针对两段烘焙动画与上述采样频率。手机测试采用触屏模拟，未测实体手机的帧率和内存上限。

## 游戏内试演

在已安装上述依赖的模型目录执行 `npm run field`，由 [field.mjs](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/model/field.mjs) 生成 [tsubaki.bin](../../../../dist/art/tsubaki.bin)。构建使用 Three.js 自带的 MeshoptSimplifier 和 macOS 的 `sips`，不覆盖离线文件。运行包约 2.21 MB，含 121,335 个三角形、40 个网格、9 张贴图和头像。只有进入试演时才加载。

[locomotion.js](../../../../dist/locomotion.js) 提供与[银绫](../../../../dist/yinling.js)相同的走跑、楼梯和战斗姿态，按椿的骨长和实测靴底落脚。她保留自己的待机和手部形状，步幅为 0.9，以免膝部顶出长裙。参数见[共用步态](../../shared/README.md)。

[tsubaki.js](../../../../dist/tsubaki.js) 以靴跟、前掌和靴尖确定落脚高度。屈膝时裙面、里衬和包边同步展开。出招时右手保持原直柄的轴向与握点，左手放开盘圈。鞭根锁在金箍出口，161 个采样点沿连续曲线按弧长重新分布，白梢跟随招式的命中点。收势时曲线回到掌中的双圈。

[浏览器回归检查](../../../../check-tsubaki-browser.mjs) 依赖 Playwright 和 Chromium。在仓库根目录执行 `node check-tsubaki-browser.mjs`，附加 `--touch` 可运行横屏触控版。桌面从全卡档进入，触屏从闯关档进入。两端均检查走跑交替落脚、三流派共 27 招、掌指放圈、握柄与白梢、重置及退出前后的两份存档。

另用默认演武对手白霜雪女，在平地以 60 Hz 采样走跑与三套连续出招，共 2,439 帧。27 次命中时白梢到靶点、全程鞭根到金箍的偏差均小于 0.01 毫米。运行时鞭长相对 381.03 厘米的最大偏差约 2.7 厘米。鞭身中心线最低离地 2.5 厘米。按上文包络检查变形后的人物网格，包括左掌、指尖、双袖、裙摆、靴子和发髻，未检出超过 0.5 毫米的穿插。结果只覆盖本次采样。

[走跑截图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/review/field.jpg) · [三流派](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/review/whip-schools.jpg) · [回环流连招](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/review/coil-chain.jpg) · [横屏触控](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/tsubaki/review/guest-mobile.jpg)
