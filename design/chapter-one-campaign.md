# 闯关档：外墙的胧月流 / Outer Wall, Oboro

**全卡档 / All Cards** is the original game, including the original untagged save key, backup, library, enemies, mastery, loot and checkpoints. **闯关档 / Challenge** is a separate save. Continue and delete act only on the selected mode. An untagged legacy game is never auto-converted or stripped. The two-mode choice is on the actual title page, not a debug URL.

## What the player earns

The episode ends with **绯月, lord_0 in room 43**. Before that victory, no weapon swap or off-map entrance can bypass the lock, including the front gate, cellar postern, sluice and map return. Levers and interior paths can still be used. Only 太刀 can be equipped. Direct links, random links, the level-five reset, mirror's swap techniques, temporary grants, purchases, forge, presets, loans and weapon mastery all obey the same boundary. The post-clear campaign keeps what was earned; it doesn't import All Cards. Finding a new weapon family gives a usable initial deck for that family.

The Lv1 starter is **初太刀 ×14** (reliable five-form basic), **漩涡 ×3** (simple multi-hit attack), **胧步 ×3** (cooling/dodge/draw). All three have the catalog's 基础 tier. This is exactly the native 20-card minimum; no finisher, counter, transfer or mastery card is pre-granted. The rusty story katana and starting clothing remain.

| Physical room/cell | Permanent moves, three copies of each | Gear |
|---|---|---|
| 2/1 藏兵侧室 | 升月 | 苔原猎装 |
| 2/2 藏兵侧室 | 迅雷 | 旅鸦软帽 |
| 12/1 西翼藏室 | 归刃、一闪 | 麻绳缠腕 |
| 13/1 墙龛密匣 | 照影、倒影 | 山径绑靴 |
| 22/3 西翼露台 | 叠影、留影、残影 | 旧旅铜戒 |
| 50/7 西塔三层厅 | 燕返、残心、点绯、落英 | 止水 |
| 55/1 西侧瞭望台 | 接枝、护蕊、引蝶 | 雾隐 |

**Before the boss:** static cache/starting coverage is **胧月 9/9**, **红莲 5/8**, **镜华 5/8**. Local weapon training adds 红莲·天华 and 镜华·千影, yielding **9/9, 6/8, 6/8** on every completionist seed. Shared weapon-change links are not school moves. 度影 itself changes weapons and is not an opening reward. 残心 is collectible but excluded from the trial decks because it borrows from another school. In Challenge only, 升月's airborne bonus draws from the equipped 胧月 moves, so it can't give an unseen finisher or silently generate 残心 in a pure build.

Opening garb upgrades to the chest armor (DEF 5, HP 32); the late chest blades have base ATK 9 and 12. First-map roaming/ordinary bodyguards use 1× base HP rather than the All Cards 5×; attack and defense multipliers are .52 and .65. The lord remains Lv7, keeps the original threshold/shield/charged attack scripts, and uses 10× base HP, 1.5× attack and 2.4× speed in the Challenge encounter snapshot. In the measured runs: 3,780 HP / 36 ATK. Hidden room fights, should one be started before completion, use separate 2× HP / .85× attack scaling. Subsequent rooms, practice previews, and All Cards do not read these multipliers. No shared monster definition is modified.

## What counts as a clear

A **newly generated Challenge save**, Lv1, no retries/checkpoint loads. Walk between cell centers at the game's ordinary **1.69 m/s** (no sprint), with all **12,120** solid castle colliders and the production dynamic field blockers. Movement is sampled in steps of at most 1/30 second. The live encounter roll receives actual distance; patrol position and wind blades use simulated field time. The script faces an armed patrol and presses Attack at the production 0.32-second cooldown; the real reach/collision checks still apply. Take actual loot and camp, equip the best available legal gear via its normal stat score, and spend only earned materials/gold at rests. No map jumps, synthetic damage, preloaded kit, summon, manual battle action, stat/RNG write, or test-only assist. A clear requires a real victory receipt for room 43 and its boss flag. Stop at the first defeat; a guard against runaway execution never fired.

The clock below measures simulated field movement. Steering uses a fixed route without human hesitation or camera acceleration; battles, animations and menus are not timed. These are not estimates of a person's total play time.

**Both cohorts press the shipped Auto control** (`dispatch({type:'auto'})`) each turn: its native potion threshold, targeting, heat, shields and finisher rules. The same fixed, owned-card-only 20-card loadout builder favors 燕返、升月、迅雷、漩涡、胧步、一闪 and fills with 初太刀; it keeps the actual starter until enough cards are earned. Trials verify all generated and played card IDs and the active weapon. All seven moves were observed. Optional schools are collected, never equipped/played by these cohorts.

* **Normal:** use one of three routes in rotation. Each collects five of the seven designated caches; no farming laps or death retries. Route A: 2/1 → 2/2 → 12/1 → 13/1 → 50/7. B: 2/2 → 2/1 → 22/3 → 12/1 → 55/1. C: 2/1 → 2/2 → 13/1 → 50/7 → 55/1. Camp in visited sanctuaries and approach the throne via 33. Observed 39–41 rooms, 145–165 cell steps / 1,104–1,256 m, 6–9 roaming fights plus 1–2 non-roaming fights before the lord. Simulated walking: **10:53–12:23**.
* **Completionist:** all seven caches plus every enabled physical chest and altar (26 distinct chest tiles; 11 altars), jump-ability guardian, operate both wings and the underground approach, acquire the two extra legal blade mastery lessons. Then walk additional local camp circuits until at least 12 more natural roaming encounters and **all 14 pre-boss gear designs** have been obtained (80-lap bound, not reached). Gold, soul materials, potions and randomized copies/quality/upgrade of the same gear are renewable, not new item identities. The survey also requires all 21 obtainable permanent school move types, the altar archive and double jump. No outside area, paid re-roll, post-lord item or fixed equipment grant from the test. Observed 343 rooms, 3,029–3,047 steps / 23.0–23.2 km, 149–156 roaming + 6 fixed encounters. Simulated walking: **3h47m03s–3h48m24s**.

## Held-out results

| Cohort | Clear / fresh attempts | Route A / B / C | Actual pre-boss kits |
|---|---:|---:|---|
| Normal | **72/96 (75.0%)** | 22/32 · 30/32 · 20/32 | Lv2–3; ATK 27–31, DEF 12–15, 270–329 HP, four potions |
| Completionist | **24/24 (100% sampled)** | 8/8 · 8/8 · 8/8 | Lv8; ATK 50, DEF 29–30, 483–525 HP, 24 potions |

All 24 ordinary failures were deaths to 绯月 at 0 HP, not route/gear failures or timeouts. The 100% line describes the tested trials, **not a mathematical guarantee**. One additional real completionist victory (tuning seed 1005012) used both front and underground passages into the Avenue and back; this witness is outside the reported cohorts.

Seeds were fixed before validation and none were selected by outcome: tuning base **305011**, held-out base **1400009**; add `104729 × index`, plus `700001` only for completionists. Normal holdout indices 0–95, completionist 0–23, route `index % 3`. Early fighter/leveling calibration used the tuning group only. After review corrected the movement model, all 120 frozen validation seeds were rerun without difficulty changes. Every win/loss remained the same, but individual battle and kit details can differ from the pre-review run; the receipts below are from the corrected run. Each new campaign seeds the production RNG; no forced encounter/drop or synthetic demo battle is used.

### Reproduce

* `npm run chapter:checks` verifies original All Cards fingerprints (including all catalog data and 52 region/type contexts), per-mode persistence, unlock/loot coverage and every committed receipt. Wrong-slot rejection messages in the isolation test are intentional.
* `npm run chapter:balance` reruns all 120 campaigns with actual movement and battles. Optionally `node check-chapter-balance.mjs run ./my-receipts.ndjson.gz`.
* `node check-chapter-run.mjs completion tune 0 1 --witness` reproduces the actual two-passage post-win witness. `node check-chapter-run.mjs normal validation 17 1` reruns one particular attempt.
* `design/qa/chapter-one-autoplay.ndjson.gz` contains **all 120** full JSON-line run receipts: seed, path, simulated walking clock, speed and solid collider count, earned card/gear history by type, templates and upgrades at the boss, generated/played/card and battle counts, enemy levels/HP/attack, outcome and failure room. `gzip -dc design/qa/chapter-one-autoplay.ndjson.gz` streams the rows.
* With Playwright and Chromium installed, run `node check-campaign-modes.mjs --browser` (see file header). At 320×568: All Cards / Challenge, Chinese/English switch, keyboard mode selection, native title tap, fresh game, save, Continue, and scoped deletion. This exercises the real initial WebGL frame and real handlers, not an FPS benchmark.
* Existing full-suite limitation: `npm test` can stop at the old Avenue auto-tour expectation in `check-castle.mjs:358` (expected win, observed loss). Reproduced on original main `43029f67` as well. It is separate from these 120 first-map trials; do not count a legacy waiver as the new balance test. The standalone existing combo matrix also reproduces its separate `lotus switch route` failure on both snapshots.
