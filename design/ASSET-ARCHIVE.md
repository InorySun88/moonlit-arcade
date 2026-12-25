# 游戏运行资产与历史设计归档 / Runtime assets and design archive

本次维护仅精简当前主线文件树。原始 Blender 母版、备份、评审视频/图板、离线内嵌预览和非运行中间导出不再随游戏仓库工作树流转。用户 Mac mini 原件不在本次变更范围，Git 历史也不重写。

- 固定归档：[#215 合并后的签名主线 f47f0ac6](https://github.com/InorySun88/moonlit-arcade/tree/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design)。
- [逐文件可恢复索引](asset-archive.tsv)：原路径、Git blob SHA-1、原始字节与类别，按原路径排序。这是 Git 历史恢复入口，而非已证实另有本地备份或永久备份的声明。
- 角色立绘与未完成原画（[#160](https://github.com/InorySun88/moonlit-arcade/issues/160)）的原批准参考仍可查：[角色归档](https://github.com/InorySun88/moonlit-arcade/tree/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters)、[重藏已批准正面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/juzo/juzo-approved.png)、[藤乃归档](https://github.com/InorySun88/moonlit-arcade/tree/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/characters/fujino)，以及各角色保留的设计说明。归档不会替代原画批准、创作或游戏内立绘验收。
- 仍保留 dist/ 全树、36 份正式减面 GLB 打包输入（prepare-character-assets.mjs --check 的批准字节来源），design/qa/、各区脚本实际使用的文本结构/验收数据、八重轻量运行验证工具及其锁定依赖清单，以及设计文档。不能简单删除这批构建输入；历史非运行模型不再保留在当前树。

## 按需恢复到本地设计工作区

在有权限的原本地仓库中使用固定 commit 和索引里的原路径，将所需文件写入**仓库外的本地工作区**；不要把归档素材重新加入游戏主线。例（仅在有意恢复这份自有设计文件时运行）：

    archive=f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd
    path=design/characters/juzo/juzo-approved.png
    mkdir -p "$HOME/eclipse-design-recovery/design/characters/juzo"
    git show "$archive:$path" > "$HOME/eclipse-design-recovery/$path"
    git hash-object "$HOME/eclipse-design-recovery/$path"

将输出的 blob SHA 与索引中的 SHA 核对。缺少固定 commit 的浅克隆需有权限地获取该历史提交；不建议为了浏览素材恢复整个设计目录。与现行运行资产无关的本地制作流程、图示、旧 Blender/Sculta 工具、历史验收输出均应从该固定归档按需恢复。修改游戏资产时仍按 [AGENTS.md](../AGENTS.md) 的现行规则，只提交运行资源和必要轻量验证。

## 本次当前树清理的统计

| 归档类别 | 路径数 | 表观原始字节 |
|---|---:|---:|
| 作者母版 | 38 | 1,056,769,894 |
| 离线预览 HTML | 63 | 894,264,192 |
| 设计图像 | 1,048 | 1,356,075,548 |
| 评审视频 | 25 | 346,058,970 |
| 历史/中间模型 | 15 | 240,869,667 |
| 其他历史作者文件 | 1,076 | 32,113,379 |
| 合计 | 2,265 | 3,926,151,650 |

共有 2,048 个被移除且未被保留路径引用的独占 blob，原始字节 3,917,438,482。表观字节按树路径相加，不是 Git pack 压缩体积、全历史 clone 节省、CI 下载量或游戏 FPS。保留的旧历史仍占 Git 存储。原始媒体和母版无需下载来建立此清单；路径、SHA 和大小来自归档 Git 树元数据。
