# 闯关档：外墙的胧月流 / Outer Wall, Oboro

**全卡档 / All Cards** and **闯关档 / Challenge** have separate v4 saves. Each mode starts with Fujino at the Chapel of the Fallen Bell. If only an older save or backup exists, the title explains the incompatibility and offers New game. Older data stays in place. Continue and delete apply only to the selected v4 slot. Resuming skips the opening.

## What the player earns

The episode ends with **绯月, lord_0 in room 43**. Before that victory, no weapon swap or off-map entrance can bypass the lock, including the front gate, cellar postern, sluice and map return. Levers and interior paths can still be used. Only 太刀 can be equipped. Direct links, random links, the level-five reset, mirror's swap techniques, temporary grants, purchases, forge, presets, loans and weapon mastery all obey the same boundary. The post-clear campaign keeps what was earned; it doesn't import All Cards. Finding a new weapon family gives a usable initial deck for that family.

The Lv1 starter is **初太刀 ×14** (reliable five-form basic), **漩涡 ×3** (simple multi-hit attack), **胧步 ×3** (cooling/dodge/draw). All three have the catalog's 基础 tier. This is exactly the native 20-card minimum; no finisher, counter, transfer or mastery card is pre-granted. Fujino gives Yinling 流泉 at the end of the story, including when skipped. Yinling equips it before the first checkpoint. The Candle Altar encounter no longer awards a second sword. The first mastery lesson is 漩涡. Challenge starts with three copies, so this reward yields a soul crystal for the first upgrade.

| Physical room/cell | Permanent moves, three copies of each | Gear |
|---|---|---|
| 2/1 藏兵侧室 | 升月 | 苔原猎装 |
| 2/2 藏兵侧室 | 迅雷 | 旅鸦软帽 |
| 12/1 西翼藏室 | 归刃、一闪 | 麻绳缠腕 |
| 13/1 墙龛密匣 | 照影、倒影 | 山径绑靴 |
| 22/3 王冠露台 | 叠影、留影、残影 | 旧旅铜戒 |
| 50/7 止水军械库 | 燕返、残心、点绯、落英 | 止水 |
| 55/1 雾隐烽台 | 接枝、护蕊、引蝶 | 雾隐 |

**Before the boss:** static cache/starting coverage is **胧月 9/9**, **红莲 5/8**, **镜华 5/8**. Local weapon training adds 红莲·天华 and 镜华·千影, yielding **9/9, 6/8, 6/8** on every completionist seed. Shared weapon-change links are not school moves. 度影 itself changes weapons and is not an opening reward. 残心 is collectible but excluded from the trial decks because it borrows from another school. In Challenge only, 升月's airborne bonus draws from the equipped 胧月 moves, so it can't give an unseen finisher or silently generate 残心 in a pure build.

## Challenge balance at the new distance

On the first map before the lord victory, ordinary bodyguards have 1× base HP, .52× attack and .65× defense. Hidden opponents use 2× HP and .85× attack. The Challenge lord uses 4× HP, .5× attack and 4.3× speed. This yields **Lv7, 1,512 HP, 12 ATK** with the existing thresholds, shields and charged attacks. The short route now arrives at Lv1. All Cards, practice and later districts retain their own stats.

## What was measured

Each run starts with a fresh Lv1 Challenge save. The walker follows cell centers at 1.69 m/s through 5,268 colliders and live field blockers. It can use the actual tower mirrors. It uses no map jumps, restarts or checkpoint reloads. The clock counts movement only and excludes fights, menus and animations. Each fight uses the game’s Auto command. The same legal 20-card builder uses owned cards and favors 燕返、升月、迅雷、漩涡、胧步、一闪, filling with 初太刀. It equips earned gear and spends earned resources. A clear requires the victory receipt and boss flag for room 43.

| Route to 绯月 | Steps | Walk | Clear | Level, attack, defense at the boss |
|---|---:|---:|---:|---|
| Follow the red carpet | 20 | 90 s | 13/32 | 1, 20, 7–10 |
| Add 2/1 and 2/2 | 26 | 117 s | 23/32 | 1, 20, 9–12 |
| Also take 13/1 and 12/1, open 84 → 18 | 30 | 135 s | 32/32 | 1, 20, 13–14 |
| Collect all finite first-map rewards and train | 1,538–1,662 | 6,916–7,474 s | 24/24 | 5–6, 43–45, 26–29 |

The three normal routes produced **68/96 wins (70.8%)**, inside the existing band above 60% and at most 80%. Each had two fixed fights including the lord and no roaming encounters. All 28 losses were to 绯月. These rates describe Auto on these seeds. They do not predict the success rate of a human player.

The collection run visited 376 distinct rooms, opened 67 chests and 21 grilles, reached 22 altars, earned double jump and obtained 13 gear designs and 21 moves. It walked training loops for at least 12 additional roaming encounters. The clock includes these loops. This is separate from touring every room. An additional victory on seed 1005012 verified travel through both 56 and 534.

The validation seeds use 1400009 + 104729 × index, plus 700001 for the collection runs. Normal indices are 0–95, collection indices are 0–23. The route is index modulo three. The tuning base is 305011.

## Reproduction

- [All 120 receipts](qa/chapter-one-autoplay.ndjson.gz) contain the seeds, routes, movement, loadouts, battles and outcomes. `npm run chapter:checks` checks the map, saves, catalog, loot and these receipts. Intentional wrong-slot tests log a mode mismatch.
- `node check-chapter-balance.mjs run ./my-receipts.ndjson.gz` regenerates all runs with the real campaign. `node check-chapter-run.mjs completion tune 0 1 --witness` reproduces both exits after winning.
- The [original All Cards reference](qa/chapter-one-all-cards-main.json) still covers all 52 formations and the lord. The [outer wall reference](qa/chapter-one-outer-wall.json) covers the chapel opening, inventory, catalog and five save snapshots.
- See [first-area acceptance](01-outer-wall/acceptance.md) for the browser and whole-castle checks.
