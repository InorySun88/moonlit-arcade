# 弩炮手 · 重藏　JŪZŌ

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

《月蚀迷城》　｜　男性 NPC　｜　48 岁　｜　前军官

[完整设定图 · 10488 × 6098](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/juzo-sheet.png)　·　[背负正面原图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/juzo-front.png)　·　[弩炮三视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/juzo-ballista.png)　·　[离线预览](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/viewer.html)　·　[完整 GLB](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/Juzo.glb)

[重藏的三视图、服装、八种表情、配饰、弩炮和色板（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/juzo-sheet.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/juzo-sheet.png)

## 性格与旧物

听人说话时，重藏习惯侧过头，把左耳凑近些。右手勾着背带，左手拢住腰间四块叮当作响的旧门牌。最外面那块黄铜牌已经磨得发亮，它原来挂的那扇门早就没了。

他当过军官，敢想敢干，性子也莽撞。只要觉得一件事能办成，他就动手，常常忘了先跟身边的人商量。

### 银绫与藤乃

银绫把装备交给他时，他嘴上还在嫌麻烦，手里已经把东西修好了。

跟银绫和大剑使藤乃一起行动时，他这股急性子也没收敛。在军营里，他连招呼都没打，卸下背上的弩炮，一炮就把墙轰出个大洞。银绫和藤乃都惊得说不出话来。

## 造型与背负方向

左右以重藏本人为准。宽肩、厚掌、方下颌，黑发向后梳，额前落下一绺。鬓角和短须已经花白。右肩搭孔雀青披风，橙色领巾收在军装翻领里。背带从左肩斜向右腰，门牌在左腰。

弩炮是他的得意武器。箭头高过右肩，尾托落在左胯后方。**弩箭和箭槽朝角色身后，背垫朝向身体。** 从人物正面看，露出的是 A09 的素面弩臂和木背。从人物背后看，才能看到 A07 的弩箭、箭槽和金色箭纹。

[弩炮的弩箭侧、窄侧和贴背侧（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/juzo-ballista.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/juzo-ballista.png)

[已通过的初版正面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/juzo-approved.png)保留脸、年龄、体格和服装参考。下图按照独立弩炮的背面重画了背负方向。人物三视图沿用藤乃的空手站姿，露出弩身遮住的衣装。

[背负正面。右手扣带，左手拢住门牌，素面弩臂从右肩后露出。（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/juzo-front.png) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/juzo-front.png)

## 旧军邮站运行模型

第一章邮站、弩炮破墙和临时助战共用同一个 `juzo` 实例。流畅、均衡加载 [Juzo-Field.glb](../../../dist/art/cast/Juzo-Field.glb)，电影加载 [Juzo.glb](../../../dist/art/cast/Juzo.glb)。画质切换保留当前动作时间与侧耳、瞄准姿势。退场使用 `gaits.juzo` 的共用跑步，双手随 `Carry` 持武。对话继续使用原有半身像。

| 档位 | 文件字节 | 三角面 | 顶点 | 主视图绘制次数 |
| --- | ---: | ---: | ---: | ---: |
| Lite | 4,471,612 | 49,917 | 36,847 | 29 |
| Full | 21,825,396 | 397,739 | 248,915 | 29 |

两档均内嵌 14 张贴图、34 根骨骼和 13 段动作。脸和短须同步使用两侧眨眼与七个表情形态键，平静脸为基础形状。`E01` 至 `E08` 可单独播放，`Expressions` 连续展示全部表情。

在本机从可编辑母版工程导出两档减面模型，分别放入 [blender/](blender/)。在仓库根目录通过 `node prepare-character-assets.mjs` 同步到 `dist/art/cast/`，用 `node prepare-character-assets.mjs --check` 检查两处字节一致。角色检查见 `check-character-tiers.mjs`、`check-locomotion.mjs` 与 `check-cast-release.mjs`。实战读档和助攻检查使用 `node check-fujino-guidance.mjs --post-trial`。

## 早期三维设计归档

[离线 viewer.html](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/viewer.html)　·　[完整模型 Juzo.glb](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/Juzo.glb)　·　[硬表面部件 Juzo.sculta](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/Juzo.sculta)　·　[桌面截图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/viewer-desktop.jpg)　·　[手机横屏截图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/viewer-mobile.jpg)

把单个 [viewer.html](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/viewer.html) 保存到本地，用支持 WebGL 2 和 gzip 解压的现代浏览器打开。模型、贴图和预览代码都在文件内。拖动旋转，滚轮或双指缩放，右键拖动平移，双击复位。选择「弩炮」可以单独转动武器，对照正、侧、背三个方向。

[背负状态的正面、右向侧面和背面（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/juzo-3d.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/juzo-3d.jpg)

[空手三视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/juzo-unarmed.jpg)　·　[弩炮单体三视图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/juzo-ballista.jpg)　·　[披风、背带、门牌、托座和双手握持](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/juzo-details.jpg)

头骨按成年男性的额眉、鼻梁、下颌角和后脑体积重建。鬓发从耳上向后扫，短须沿下颌收拢。领口包住粗颈，披风从右肩展开，左肩承住背带。听人说话时，眼睑、头颈和鬓边发束一起动。

[头肩、侧脸、后脑和瞄准表情（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/juzo-profile.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/juzo-profile.jpg)

### 右臂抱弩，屈膝腰射

[腰带高度的弩炮和双手特写（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/juzo-hipshot.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/juzo-hipshot.jpg)

重藏松开胸前的背带，右手接过左手递来的后柄。左脚往前一踏，左手托起前柄。右手松开后柄，前臂绕到弩身外侧，把尾托拢到右腰。拇指压住上沿，四指扣住下沿。

弩臂斜展开，重藏屈膝把弩放平。弩箭离弦，腰胯和肩背一起后坐，门牌和披风跟着晃动。预览里的「握持」镜头跟随右手。拖动时间轴可以从 2.60 秒的松柄看到 3.31 秒的抱稳。

[卸下弩炮、换手、托稳、抱弩腰射、弩箭离弦和后坐（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/juzo-volley.jpg) · [原图/详情](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/juzo-volley.jpg)

| GLB 动作 | 预览 | 时长 |
| --- | --- | --- |
| `Carry` | 背负，呼吸、眨眼、侧耳 | 5 秒循环 |
| `Unarmed` | 空手，露出背带托座 | 5 秒循环 |
| `Ready` | 右臂抱弩，左手托前柄 | 5 秒循环 |
| `Volley` | 从背负到卸炮腰射 | 6.6 秒，单次 |

### 重建与校验

- [角色源码](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/juzo.mjs)复用[项目曲面工具](../../../dist/geometry.js)与[项目 Three.js](../../../dist/vendor/three.js)，按[银绫](../../../dist/yinling.js)和[藤乃](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino/model/fujino.mjs)的流程生成骨架、蒙皮、布料、须发和动作。GLB 使用米制，Y 轴向上，人物正面朝 +Z。共 34 个关节、14 张内嵌贴图和 715,544 个三角面。
- [Sculta 生成脚本](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/sculta.mjs)以厘米生成弩身、弩臂、箭头、绞盘、双柄、门牌和服装五金等 48 件实体。独立文件沿 Z 轴向上排布，弩炮放在右侧，角色骨架上的实际位置以 GLB 为准。
- [构建脚本](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/build.mjs)检查 Sculta 闭合性、网格、蒙皮权重、背负朝向、双手交接、弩身高度、指腹接触和脚底位置，并通过 Khronos glTF Validator 验证 GLB。[预览界面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/stage.html)与[交互脚本](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/stage.js)一同打包。macOS 用系统 sips 压缩内嵌贴图，其他系统保留 PNG。
- 本版验证结果为 0 个错误、0 个警告。以 60 Hz 采样 1,300 次，稳定握持时双手定位点的最大漂移小于 0.001 毫米。按弩身斜面和铜边估算，右手抱稳后，拇指和指腹两处的最大接触间隙为 0.88 毫米。换手期间，手部到后柄及其五金件的最大估算间隙为 1.53 毫米。检查使用简化截面、圆柱和包围盒。
- Chromium 断网打开本地文件，验证了 1440 × 900 桌面和 844 × 390 手机横屏模拟下的视角、缩放、姿态切换与整段动作。手机模拟使用触控事件和 2 倍像素密度。

在仓库根目录用 Node.js 22.12 或更高版本重建这三份文件并执行校验。

```sh
cd design/characters/juzo/model && npm install --no-save --package-lock=false && npm run build
```

## 分件索引

| 类别 | 独立原图 |
| --- | --- |
| 三视图 | [V01 正面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/v01-front.png) · [V02 右向侧面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/v02-profile.png) · [V03 背面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/v03-back.png) |
| 服装分解 | [C01 翻领军装](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/c01-coat.png) · [C02 单肩披风](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/c02-cape.png) · [C03 补缀军裤](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/c03-trousers.png) · [C04 铜头长靴](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/c04-boots.png) |
| 表情设定 | [E01 平静](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/e01-calm.png) · [E02 得意](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/e02-sure.png) · [E03 侧耳](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/e03-listen.png) · [E04 嫌麻烦](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/e04-impatient.png) · [E05 跃跃欲试](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/e05-decision.png) · [E06 瞄准](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/e06-focus.png) · [E07 错愕](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/e07-surprise.png) · [E08 大笑](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/e08-laugh.png) |
| 配饰与手势 | [A01 旧门牌](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/a01-plates.png) · [A02 斜背带与腰带](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/a02-harness.png) · [A03 系带护腕](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/a03-bracer.png) · [A04 披肩扣](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/a04-brooch.png) · [A05 领巾](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/a05-scarf.png) · [A06 扣带手势](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/a06-grip.png) |
| 弩炮 | [A07 弩炮正面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/a07-ballista.png) · [A08 弩炮侧面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/a08-ballista-profile.png) · [A09 弩炮背面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/studies/a09-ballista-back.png) |

[面部贴图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/face.png)　·　[须发贴图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/hair.png)　·　[布料](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/textiles.png)　·　[皮革与金属](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/materials.png)　·　[胡桃木](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/model/walnut.png)　·　[绘制参考与提示词](prompts.md)

## 色彩基准

| 炭黑发 | 霜白鬓 | 玄灰呢 | 孔雀青 | 柿锈橙 | 旧黄铜 |
| --- | --- | --- | --- | --- | --- |
| `#3E332F` | `#CFB1A1` | `#433940` | `#354652` | `#AB5933` | `#D09D61` |

色板使用 sRGB。
