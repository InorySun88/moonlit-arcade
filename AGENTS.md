# 给编码 agent 的约定

## 角色移动：只用共用步态

银绫的走、跑是全体角色的标准移动动作。朱里、椿、宗介、弥生和八重的走、跑、起步、停步、转身和上下楼梯都来自 [dist/locomotion.js](dist/locomotion.js)。藤乃在首战援战入场时也使用共用跑步。八位领主和四位宫廷首领在游戏里不走动，没有接入。以后若要让他们走动，按下面的步骤接入。非人形和骑乘的身体不要硬套，保留自己的动作。

**新模型需要：**

- 骨骼用银绫的命名（`right thigh`），或 `right_thigh`、`RightThigh`、`R_thigh`、`Thigh.R`；其他名字写进 `userData.motion`。
- 绑定姿势的骨骼轴与世界轴对齐，不带旋转。
- **不需要自己的腿部走跑动画。** 可以带 `Walk`（56 帧）和 `Run`（40 帧，均为 60 fps）片段，只用来带动衣料、头发和持武器的手臂；按共用节拍播放，其中的腿部轨道会被忽略。没有这两个片段时，这些部分保持待机。
- 封闭长裙的骨骼按圈命名为 `Gore_圈_序号`，上楼抬膝时裙面会自动让开。

**不要做：**

- 不要另写腿部 IK、重定向、步频或落脚计算，也不要直接播放 GLB 里的走跑。已发布的 GLB 仍带旧走跑，只在骨架无法识别时备用。
- 不要在 `dist/` 的角色文件里直接调用 `createYinling()`。
- 不要把头发后飘加回来。银绫走跑时头发保持站立造型，共用数据里也没有头发轨道；其他角色用自己的头发片段。

**接入步骤：**

1. 先试套，不用写代码：`node check-locomotion.mjs 模型.glb`
2. 在 `dist/locomotion.js` 的 `gaits` 登记一行。默认值就是银绫的动作，角色差异只用参数表达；`hold` 写明哪只手臂持武器。
3. GLB 角色用 `dress(skin,driver,gaits.名字)`，例子见 [dist/cast-guests.js](dist/cast-guests.js)。没有分档 GLB 的身体用 `locomotion(model,gaits.名字)` 或 `wear(hero,model,gaits.名字)`，例子见 [dist/tsubaki.js](dist/tsubaki.js) 和 [dist/akari.js](dist/akari.js)。
4. 运行 `node check-locomotion.mjs`。它会检查 `gaits` 里每个角色的两档模型，以及角色隐藏或切换画质后模型是否从内存中释放（`check-cast-release.mjs`，新角色加进里面的列表），`check-yinling-motion.mjs` 也会运行它。

参数不够时，给共用模块加一个小的通用设置，不要为单个角色另写走路代码。参数说明和预览页见 [design/characters/shared/README.md](design/characters/shared/README.md)。

银绫的走跑重新导出后，运行 `node extract-gait.mjs`，其他角色随之更新。
