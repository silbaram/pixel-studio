# Particle catalog classification audit

## Result

The catalog contains **369 presets with 369 unique IDs**: 15 basic renderer materials and 354 profiles sampled from upstream effects. There are 15 renderer kinds and 16 source-category values (15 effect categories plus `materials`).

No duplicate stored render-input configurations were found. A conservative comparison of effective default inputs also produces 369 groups of one. This comparison ignores burst-only duration and the inactive native-mode tint control, while retaining renderer palettes, spark ramps, chunk ramps and halo color where applicable. It is not an exhaustive proof that every pair looks different at every time or resolution.

The existing `particleHarvestReport` agrees: 354 distinct source configurations and an empty `equivalenceGroups` array. The generated raw harvest report does not contain equivalence fields. The existing calculation is a source-input signature, not a rendered-image comparison; it also excludes the 15 basic materials. Its count must not be described as 354 different particle shapes.

## Why entries can look overlapping

- **Shape (`kind`)** selects one of the 15 renderer geometries, such as spark, smoke or star.
- **Source category (`category`)** identifies where the preset was extracted, such as explosions, fire or nature. It does not describe shape.
- **Origin (`origin.type`)** distinguishes a basic material from a sampled source profile.
- Presets with the same shape/category still have separate motion, count, lifetime and color settings. Similar-looking entries are not safe to delete or merge just because their labels overlap.

For example, both `source-small-explosion-spark` and `source-smoke-bomb-spark` are sparks in the explosions category. The first has 72 particles, about 0.407 seconds lifetime and speed 240; the second has 80 particles, about 0.161 seconds lifetime and speed 90.212. A regression test confirms different rendered RGBA output at 0.2 seconds.

## Counts

Shape counts: spark 65, mote 35, streak 18, flake 13, vapour 13, dust 34, star 56, ember 26, smoke 27, fire 9, brand 4, grit 28, shard 15, chunk 22, drip 4.

Source category counts: materials 15, explosions 46, ice 30, lightning 11, melee 44, impacts 28, arcane 20, holy 17, shadow 18, nature 44, scifi 4, fire 20, water 6, projectiles 16, spawn 23, ui 27.

## Implementation and compatibility

`studio/particles/particles-catalog.js` separates kind/category/origin filters and supports English/Korean multiword search, including source paths. Queries return the original preset objects in their original order. A separate audit/grouping helper retains every member ID and provenance; no deduplication toggle is needed for the current catalog because there are no matching groups.

No original IDs, generated preset data, renderer behavior, document schemas or storage keys were changed. Tests cover all 369 saved-document round trips, combined filters, Korean aliases, stable signatures, provenance retention, color/ramp distinctions, and a same-kind/category rendered comparison.

Run the focused audit with `node --test tests/particle-catalog.test.mjs`.
