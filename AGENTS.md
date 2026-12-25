# 给编码 agent 的约定

## 游戏资产：GitHub 只保存发布所需文件

从现在起，这是所有 Codex/agent（建模、开发、测试、审核）的硬性提交约定：

- Blender 母版（`.blend`、`.blend1` 等）、编辑/雕刻源文件、备份、中间生成物、渲染评审图板、截图和影片、含内嵌模型/图像的离线预览页都留在用户自己的 Mac mini / Codex 本地设计工作区。**不要上传 GitHub，连临时提交也不可以。** 不要因执行检查去下载或者重新跑母版。
- 游戏直接从 `dist/` 加载减面 GLB（含嵌入必要动作、贴图和骨架）、打包的 gzip 分段、实装立绘、音频及代码。新角色须实际接入游戏与相应画质/动作检查，而不是只上传设计素材。仅可附必要的小型说明、验证脚本和元数据。
- 现有打包工具确实需要的唯一例外是 `prepare-character-assets.mjs` 使用的已批准减面导出（以 `characterAssets/modelFile/shippedFiles/packedLite` 登记为准，银绫保留已有特殊打包契约）。必须与注册的所有运行输出同一提交；原始 GLB 必须字节一致，分段 gzip 必须随改动一起更新。CI 会对改动后的真实运行输出校验 pinned Git blob，并解压核对批准源的 Git blob 元数据；不会为了此检查下载母版或设计素材（角色打包后仍运行 `node prepare-character-assets.mjs --check`）。这一例外不包含 Blender 源文件、其他模型副本或评审素材；打包输入上限 48 MiB。
- `design/` 内非运行文件最多 2 MiB，非运行 HTML（含仓库根目录）最多 512 KiB；不提交离线/内嵌资源页、角色源图和评审媒体，即使误放在 `dist/` 的 review/preview 等显式评审目录也不行，验证证据放本地，PR 写必要的测量结果和轻量数据。既有运行资源由原检查验证，不给实际游戏立绘、音乐或模型文件另设上述设计大小限制。
- 先检查 `git status --short` 和 `git diff --cached --name-status`，只暂存需要的文件；不要使用 `git add -f` 绕过忽略规则。提交后、首次 push 之前，在有完整本地提交的工作区运行 `node check-runtime-assets.mjs --base <基准提交SHA> --head HEAD`，并逐个检查自己新增的提交，确保没有短暂加入又删除大文件。CI 的「必须通过」会对精确 PR 合并预览和所有该 PR 新提交执行资产约定；不能靠最后删除文件让大 blob 混入主线历史。
- 既有已追踪设计文件不会因为 `.gitignore` 自动消失；只拦新增/更新，允许单独清理历史工作树文件。老文件的清理由用户确认并先备份本地母版，禁止擅自删除用户的本地文件、重写 Git 历史或强推。不要把老资产清理夹进玩法/性能 PR。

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
