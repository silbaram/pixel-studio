# Vendored pixelfx subset

Source: https://github.com/patch-gg/pixelfx
Commit: a84159688af3ca37a4be05a0d422b94451b2e24e

Unmodified `src/core/painter.js`, `math.js`, `color.js`, and `font.js` are retained here with the original MIT LICENSE and NOTICE. `tools/lib/png.mjs` is adapted in `src/core/png.js` and `tools/png.mjs` under the same license. The code-defined mini/big glyph tables in `font.js` are part of the MIT source; the separate proprietary Patch Pixel gallery font is NOT included. No gallery files or font binaries are used.

Studio effect designs, validation, timeline, worker lifecycle, export and adapter modules are new code. Renderer provenance is intentionally explicit; do not replace this with a generic attribution.

The preview sprite in `studio/particles/character-guide.png` uses the 24 × 38 stock actor from `src/core/actor.js` at the commit above, with a muted palette and a foot marker.


## v0.7 original effect bundles

`src/effects/upstream-bundles.js` additionally contains dependency-wrapped original effects and their core/helpers, including simulation code from `src/core/sim.js`. These original bodies retain their source comments and copyright notices. The complete unmodified acquired files are distributed in package-root `upstream/`, with LICENSE, NOTICE.md, and source checksums in `upstream/SHA256-MANIFEST.json`. In particular, Sprite Fusion adaptations retain Copyright (c) 2026 Hugo Duprez and MIT notices.

The bundler changes module packaging and supplies a bounded replay adapter; it does not claim new authorship of the original effects. `src/effects/upstream-options.js` and Guided controls are Studio integration code. The bundled effects retain their upstream defaults. `src/effects/effect-status.js` records the available verification evidence; UI numeric limits are Studio safety bounds, not upstream declarations. Only catalog entries marked as imported and tested are enabled; the full upstream inventory is not a claim of 244 supported effects.
