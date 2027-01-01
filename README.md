<div align="center">

# Eclipse Saga · 月蚀迷城

**A combo-driven card game set in a vast 3D labyrinth.**

一款主打爽快连段的卡牌游戏，在立体迷宫中探索、构筑与战斗。

**Early development · 前期开发阶段 | Web game · 网页游戏**

[**Play now · 立即游玩**](https://eclipse.inoryworks.com/) · [Castle atlas · 城堡图鉴](design/README.md) · [中文介绍](#中文介绍) · [MIT License](LICENSE)

[Castle atlas: the thirteen interconnected districts of Eclipse Saga（图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/castle-atlas.jpg) · [原图/详情](design/README.md)

</div>

> **Runtime-only checkout / 游戏运行资产归档：** [历史设计素材、恢复索引和构建输入说明](design/ASSET-ARCHIVE.md)。

<details>
<summary>Character art · 角色设定图鉴</summary>

游戏内打开角色设定图，点击「图鉴」可浏览缩略图，点图查看高清版。月城真的战斗形态在相遇后解锁。以下链接可直接打开全部 24 张图。

月城真保留左肩黑翼、右肩披风和单独的太刀图，省去旧持刀姿势（#596）。椿保留服饰与配件，直剑待定稿（#627）。

**剧情人物**　[银绫](dist/artbook/yinling.webp) · [藤乃](dist/artbook/fujino.webp) · [重藏](dist/artbook/juzo.webp) · [雨宫朔夜](dist/artbook/sakuya.webp) · [月城律](dist/artbook/ritsu.webp) · [月城真](dist/artbook/makoto.webp)

**武器角色**　[美东](dist/artbook/archer.webp) · [朱里](dist/artbook/akari.webp) · [椿](dist/artbook/tsubaki.webp) · [八重](dist/artbook/yae.webp) · [弥生](dist/artbook/yayoi.webp) · [宗介](dist/artbook/sosuke.webp)

**区域领主**　[无声主教·霜冠](dist/artbook/frostcrown.webp) · [禁典司书·紫微](dist/artbook/ziwei.webp) · [断弦舞后·幻纱](dist/artbook/huansha.webp) · [沉钟海龙姬](dist/artbook/hailongji.webp) · [失翼园丁·蔷薇](dist/artbook/qiangwei.webp) · [逆时钟匠·烬日](dist/artbook/jinri.webp)

**首领形态**　[绯月](dist/artbook/hizuki.webp) · [裂城兽](dist/artbook/moonbreaker.webp) · [熔钟铁巨人](dist/artbook/bellwarden.webp) · [霜烬双首龙](dist/artbook/rimepyre.webp) · [沉渊巨妖](dist/artbook/tidemaw.webp) · [葬星巫皇](dist/artbook/vesperlich.webp)

</details>

## The game

Eclipse Saga is a combo-driven card game with 3D labyrinth exploration, currently in early development and playable directly in a web browser. Its core is expressive, fast-flowing combos: build up heat, unleash chained attacks, switch weapons mid-turn and turn defense into a counterattack. You awaken as Yinling (银绫), rescued by Fujino (藤乃), beneath a ruined castle. From its outer barracks to its royal towers, you discover new routes, open shortcuts, confront guardians, collect relics and develop your own combat style.

- **A castle worth exploring.** Thirteen interconnected districts span more than two thousand rooms, with hidden routes, vertical traversal, locks, lifts, and shortcuts that connect the world.
- **Eight weapons, 24 distinct combat schools.** Katana, dual blades, greatsword, hammer, spear, bow, whip and arcane machinery each have three carefully designed schools with their own playstyles. Build engine-like card sequences, mix schools, and chain weapon switches into a satisfying finisher. Heat, cooling and counters replace a conventional action-point budget.
- **Characters in real 3D.** Animated, rigged characters, distinct weapon animations, boss phases, and a practice arena for experimenting with builds without changing campaign progress.
- **A choice of progression.** Unlock cards and equipment in Challenge mode, or explore builds with the All Cards mode. Separate browser-local saves preserve both.
- **Designed for desktop and mobile.** Keyboard, mouse and landscape touch controls, configurable rendering quality, and a map with guided walking and a separate exploration-preview mode.

## Play

Open [eclipse.inoryworks.com](https://eclipse.inoryworks.com/) in a WebGL 2-capable browser. On mobile, rotate to landscape. Choose a new game or explore the castle using the map.

| Desktop controls | Action |
| --- | --- |
| WASD / Shift | Move / toggle walk and run |
| Mouse drag / wheel | Look around / zoom |
| E / G / T | Interact / alternate interaction / talk |
| M / J / B | Map / deck and practice arena / inventory |
| 1–9 / Tab / Space | Play card / switch target / end turn |
| Esc | Settings or close the current interaction |

The main interface includes Chinese and English options; card and equipment text is primarily Chinese. This is an early development build, not a finished release. The web version is the current focus; a downloadable standalone build is a potential future direction. Features, balance and save compatibility can change between major versions; see the [game and development handbook](HANDBOOK.md) before starting a new save.

## Under the hood

This is a JavaScript/WebGL 2 project using Three.js. The playable build and its generated models and textures are checked in, so running it does not require a modeling pipeline or a server-side game engine.

| Area | Implementation |
| --- | --- |
| World and traversal | [`dist/area.js`](dist/area.js), [`dist/regions.js`](dist/regions.js), [`dist/atlas.js`](dist/atlas.js) |
| Combat and card rules | [`dist/rules/`](dist/rules/), [`dist/combos.js`](dist/combos.js), [`dist/duel.js`](dist/duel.js) |
| 3D characters and locomotion | [`dist/locomotion.js`](dist/locomotion.js), [`design/characters/`](design/characters/) |
| Rendering and quality | [`dist/light.js`](dist/light.js), [`dist/geometry.js`](dist/geometry.js) |
| Design and validation | [`design/`](design/), [`design/qa/`](design/qa/), [`checks.yml`](.github/workflows/checks.yml) |

### Run locally

Clone the repository and serve the included static build. Python is only used as the local HTTP server; Node.js 24+ is used for the test suite.

```sh
git clone https://github.com/InorySun88/moonlit-arcade.git
cd moonlit-arcade
python -m http.server 8000 --directory dist
```

Visit [http://localhost:8000](http://localhost:8000). The repository contains large game assets, so the initial clone can take time.

### Test and contribute

```sh
npm test
```

GitHub Actions runs regression checks covering combat rules, traversal, story progression, character animation, and asset handling. The [handbook](HANDBOOK.md#运行与检查) includes targeted checks and browser test commands.

Issues and pull requests are welcome. Describe the problem, include reproduction steps and the affected device/browser, and provide test results for a proposed change. All contributors and coding agents must follow the [runtime asset policy in AGENTS.md](AGENTS.md): keep editable masters, backups and review media local; only ship reduced runtime assets and lightweight validation files. The required GitHub check rejects new/modified design artifacts, including temporary commits. For character motion work, read [AGENTS.md](AGENTS.md) and the [shared locomotion guide](design/characters/shared/README.md). For world or gameplay changes, start with the [design index](design/README.md) and the corresponding acceptance criteria.

## Documentation

- [Castle design and district plans](design/README.md) — layout, routes and landmarks.
- [Chapter one campaign](design/chapter-one-campaign.md) — story and progression design.
- [Integration and acceptance](design/integration.md) — world connections and regression details.
- [Game and development handbook](HANDBOOK.md) — detailed combat systems, controls, implementation and tests.

## 中文介绍

《月蚀迷城》是一款处于前期开发阶段、主打爽快连段的独立卡牌游戏，融合 3D 迷宫探索。玩家扮演银绫，在藤乃的帮助下从城堡地下醒来，探索外墙、酒窖、礼拜堂、双塔与其他区域，逐渐揭开城堡的秘密。

游戏主打**爽快连段与深度战斗构筑**：太刀、双刀、大剑、巨锤、长枪、弓、长鞭、秘械八类武器，每类均有三套精心设计的独立流派，共 24 套。热量、排热、换武、反击与终结技相互联动，玩家可以自由构筑并打出自己的连段。十三个互通的立体区域让探索与战斗交错进行。探索、首领战、武器成长与同伴剧情相互连接。玩家可以通过闯关逐步解锁内容，也可以在全卡模式与演武场自由研究构筑。

目前以网页版本为主，未来也会考虑独立的本地安装包。

[立即游玩](https://eclipse.inoryworks.com/) · [城堡设计](design/README.md) · [完整玩法与开发手册](HANDBOOK.md)

## License · 许可

The project's original software and documentation are available under the [MIT License](LICENSE). Third-party components and assets retain their respective licenses. See the [vendor notices](dist/vendor/), [artwork provenance](artwork.json), and [music credits](dist/music/credits.txt). The MIT license does not grant rights to third-party materials beyond their own terms.

本项目自有软件及文档采用标准 MIT 许可。第三方库、字体、美术素材及音乐采样仍遵循各自许可与版权声明。
