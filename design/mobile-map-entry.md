# Map entry: keep the castle, stage only visible masonry

Baseline: `ea8e7b62` (#28). No map geometry, draw ordering, range, LOD policy,
collisions, camera, portals, combat or save format changes. This does not remove
the Avenue visible from the Outer Wall or flatten the Chapel, valley or towers.

## What actually loaded

The first page requested 161 JS resources, including the 13 classic rules scripts.
The three JSONs totaled 839,553 content bytes. All 20 world + 11 hero textures
(9,839,070 bytes) were previously awaited **before** creating the first scene.
The game does not load all 13 *playable render scenes* simultaneously. The first
scene does include detailed Avenue background geometry; the Chapel uses a
related backdrop with the nave hollowed out. Cellar and Chapel navigation is
prepared early for world events; most other navigation maps are already lazy.
Moving within a district doesn't fetch those JS and WebP files again in this fixture.

The only network asset removed from the boot list is the unused original fox
face study (243,320 bytes); the art file remains in the repository. Court
characters sample faces/muses and the fox outfit still has its required maps.
In the cold fixture: 30 textures / 9,595,750 bytes instead of 31 / 9,839,070.
The build is not bundled. As a follow-up, a static import graph finds 51
modules / 1,047,057 source bytes reachable only through 12 non-Outer-Wall
builder entry imports in castle.js collectively. This is a candidate for
district code splitting, **not** a measured network saving in this change.
That would require an async entry gate for saved starts, atlas tours and portals.

## Measured first control

Headless Chromium 158.0.8127.0, Linux/software WebGL (ANGLE/SwiftShader),
375×812 CSS px, touch, DPR 0.5, reduced motion, Performance quality;
unthrottled loopback HTTP, no content compression, same fixed seed and input.
Three A/B pairs in alternating order, new browser/profile per variant and pair.
Warm means the same context revisits the game with cached responses and can
resume the just-created local save. Independent of cloud CDN behavior.
The probe measures title ready plus the click and first successful one-tick
movement through the real input handler; it excludes the automation polling
gap and does **not** measure the display time of that movement or physical touch latency.

| Cache | Base first move, ms (all runs) | Head first move, ms (all runs) | Base → head median |
|---|---|---|---|
| cold | 11521, 6090, 5494 | 4785, 3853, 3591 | 6,090 → 3,853 ms |
| warm | 5523, 6430, 4382 | 4442, 7229, 5999 | 5,523 → 5,999 ms |

Cold improved in this sample, the warm median did not. Wall-clock samples are
noisy on a shared software GPU; this is not a general speedup or a phone FPS claim.
Every run allocated **44,355,732 → 29,063,772 bytes** through WebGL `bufferData`
by first control (-15,291,960 bytes, 34.5%). This is cumulative buffer creation
traffic, not total VRAM or all GPU traffic. It excludes textures and `bufferSubData`.

## Entry-side geometry inventory

Masonry staging arrays only, not total JS/GPU memory. One reproducible portrait
probe per district, facing from its first port or entry tile; not every possible
vantage. Arrays grow if a later position needs more instances, and cannot exceed
the former per-batch maximum. Placement matrices used for culling are unchanged.
Each row matched the base ordered matrix/color prefix, batch count, visible
instance count, room count and collision-block count.

| Map | Rooms | Visible | Staging MiB, base → head | Ordered prefix SHA-256 (first 12) |
|---|---:|---:|---:|---|
| 01 | 510 | 8,853 | 18.95 → 1.01 | `ade04ff886f1` |
| 02 | 315 | 10,651 | 12.22 → 1.16 | `db9016d2dc07` |
| 03 | 101 | 1,850 | 10.98 → 0.28 | `c981b1371a3c` |
| 04 | 109 | 6,304 | 32.90 → 0.70 | `72031c0d17a4` |
| 05 | 109 | 2,456 | 31.17 → 0.35 | `7f1f10e63670` |
| 06 | 109 | 4,048 | 23.17 → 0.51 | `2523f9843b79` |
| 07 | 117 | 610 | 10.27 → 0.09 | `d0b65530d515` |
| 08 | 112 | 2,211 | 15.70 → 0.29 | `cc66538f80cf` |
| 09 | 109 | 2,029 | 17.15 → 0.24 | `5beca52beb07` |
| 10 | 110 | 1,527 | 11.31 → 0.20 | `d712feecbd6b` |
| 11 | 111 | 2,146 | 13.04 → 0.27 | `f3a1c1aeac2d` |
| 12 | 110 | 890 | 12.06 → 0.16 | `77a159c20b8b` |
| 13 | 121 | 1,466 | 11.88 → 0.18 | `33bb10832c89` |

## Reproduce

- `npm test` checks the gameplay suite, including navigation, sightlines, combat and old saves.
- The two `bench-*` probes below were one-off comparisons and are no longer on `main`; restore them from `09f2c6ea` to repeat this run.
- `node --expose-gc bench-map-inventory.mjs`: compare each field / digest at the two revisions (copy the probe to the base checkout).
- Install Playwright for QA only. Run `node bench-map-entry.mjs ea8e7b62 cold-warm 3` and
  `node bench-map-entry.mjs ea8e7b62 views`. Optionally set `CHROMIUM_PATH`.
  Only castle.js is switched for this patch in the browser fixture. The fixed-step
  visual check compares the player/camera pose, instance order and values, draw
  calls, triangle counts and the real rendered canvas with the base revision.
