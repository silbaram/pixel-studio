# v0.5 verification · 2026-11-06

## Completed

- Core aggregate: 131/131 tests passed, including the 20 independent cue checks and 11 reusable-particle checks.
- New particle source builders and enhanced-fireball modules pass JavaScript syntax checks.
- Particle default atlas: 45 frames with no occupied border pixels; direct-render/atlas parity verified.
- Original flight body/trail are preserved by both new fireball examples.
- Independent audit compared the four original scenarios with a schema-only @1 → @2 upgrade at 0.1-second intervals; pixels matched.
- Actual CPU frame sequences for layered and assembled fireballs are under `artifacts/authoring-v05`. Assembled launch, impact, ember and residual-smoke frames were opened and visually inspected. This is rendered source output, not generated concept artwork.

## UI scope

The static bindings and simulated-DOM/real-Worker suite exercises source import, trust dialogs, cancellation, restore, multi-cue add/duplicate/remove and field edits, both new examples, replay/seek, errors/timeouts and recovery. These checks do not prove physical pointer behavior, browser layout or browser download delivery.

An actual Chromium launch was attempted by the UI reviewer. It failed before opening the application with `socket() Operation not permitted`. Actual browser playback, visual UI inspection, download and reload remain unverified here. Do not count the browser test script as a pass.

## Deferred

Ferrum actual runtime/Wasm/GPU integration, Recipe-to-engine packaging, and exact in-engine additive blending were not implemented or tested in this update. The existing Ferrum Event kit adapter still rejects contact/end. Generic continuous emitters, drain/StopEmitting, fluid simulation and skeletal attachments are outside this first reusable-module scope.

## Reproduce

`npm test`, `npm run test:ui`, `npm run check`, `npm run render:authoring`.

For real browser QA, start `npm run dev` and use `npm run test:recipe:browser` in a Chromium-capable environment. Retain the exact tested package version and do not infer game correctness from the CPU preview.

Detailed current-run logs: `artifacts/validation-v05/`.
