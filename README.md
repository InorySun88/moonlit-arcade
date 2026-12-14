# 月蚀迷城 · 月下回廊 3D

银绫可在区域 01 自由探索。这个独立站点从 `eclipse/dist/data/world-map.json` 第 42 版取出月下回廊的 52 个有效房间、205 个地块和 63 条区内连接。地块轮廓沿用原图，立面、楼层高度、楼梯与照明为本次 3D 设计。原图编号 42 的默认房名“43”在这里显示为“庭园门厅”。本版支持移动、游览与拍照。两道有剧情条件的门也直接开放。探索记录保留到刷新为止，不读写原游戏进度，不含战斗或跨区剧情。

## 操作

| 功能 | 键鼠 |
|---|---|
| 移动、奔跑 | WASD、Shift |
| 环视、缩放 | 拖动或方向键、滚轮 |
| 特写、全身、跟随视角轮换 | P |
| 自由镜头、升降、回正 | V、E / Q、R |
| 地图与房间跳转 | M |
| 提灯、声音 | F、B |
| 隐藏界面、导出实机照片 | H、K |
| 画质、视角、曝光、倒影 | Esc |

触屏可用左摇杆移动，拖动环视，双指缩放。眼睛图标轮换人物镜头。轨道图标切换自由镜头。首页可切换中英文。

## 银绫

造型依据 `eclipse/development/characters/yinling/references/` 的正面原画、全身侧视图和面部侧视图。模型以原画约八头身为基准。内部使用厘米作建模单位，数值仅为场景比例。背面、发尾的活动范围和被遮住的服饰细节按三张图推定。

`dist/yinling.js` 负责身体、衣饰、骨骼、姿态和脚部落地。`dist/face.js` 负责脸型、眼睛与眼睫。`dist/hair.js` 负责银发、右侧单束红发和黑色缎带。面部绘制和银发材质由原稿引导生成，实机使用骨骼蒙皮的三维网格。原项目的服装、饰品和画作直接复用。素材路径和实际生成提示见 [artwork.json](artwork.json)。

## 运行与检查

静态目录为 `dist/`，用 HTTP 服务打开即可。浏览器需要 WebGL 2。运行资源可独立加载，不需要第三方 CDN。Three.js r169、Cinzel 和 Cormorant Garamond 的许可随 `dist/vendor/` 提供。

`npm test` 用 Node.js 24 或更新版本检查地图连通性、墙壁、台阶、模型坐标与权重、头身比例、靴底接地和贴图清单。`dist/sculta.json` 存放已生成的硬表面部件。只有重建这些部件才需要安装 `package.json` 中的 [Sculta](https://github.com/wrong-nebula/sculta) 并运行 `npm run model`。未使用 Blender。

[Afterlight](https://afterlight-piscine-des-ormes.openai.chatgpt.site/) 提供场景游览的交互参考。[《零 ～濡鸦之巫女～》探索模式](https://www.koeitecmoamerica.com/manual/fatalframe-mobw/en/3100.html) 与[官方近景画面](https://www.koeitecmoamerica.com/fatalframe/mobw/img/summary/ss2.jpg) 用于研究跟随镜头、湿润环境的光影和发丝层次。
