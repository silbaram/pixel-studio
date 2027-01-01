# Recipe cue assembly · v0.5

Recipe `vfx-studio/skill-recipe@2` adds independent visual cues. Effect Project remains `project@1`; `skill-recipe@1` remains readable and uses its original execution path. Editing bindings in the new UI upgrades the recipe to @2. Older v0.4 applications cannot read @2; keep the original file if you need to return to that app.

## Per-cast VFX variants

In **Create Skill → Projectile → Flight → VFX variants**, choose **Random per cast** and preview 4, 8 or 16 variants. Number 1 is the original. **Keep this layer fixed** preserves a layer across casts. Combat Test can replay a specific number. Preview choices do not change the saved skill.

For raw recipe playback, use the original document seed and pass the same one-based `variantNumber` on every `shot` of a burst or chain. Each projectile needs a distinct identity. Only bindings with `variantCount` vary. Omitting the number in a raw recipe plays the original. The standalone Web and Godot kits select automatically when omitted. For a burst, call `studioGame.beginCast()` or `begin_cast()` once and reuse its result. To match variant 3 at close range, use `studioGame.play(0, 3)` and `play(0, 3)`. Fixed-path sheets use the original only.

## Authoring

Each event section contains zero or more cue cards. Add a cue, pick its source, and set:

- **Phase label**: optional descriptive text (e.g. launch, impact, residue), not an execution order or required stage.
- **Delay**: nonnegative seconds after the triggering event. No future contact prediction.
- **Duration**: lifetime of this cue after its delay. Changing one cue does not change the others.
- **Attachment**: follow the owner, snapshot the event location, or detached fixed-position one-shot.
- **Offsets**: world-axis pixels added to the location. These are not rotated sockets or bone attachments.
- **Anchor to feet** (optional, off by default): enable this on a projectile’s **Impact** layer in **Create Skill**, or set `anchorToFeet: true` on a `contact` binding with `snapshot` attachment. Send the target’s absolute `groundY` in pixels at contact. The effect stays at the hit X and ground Y even if delayed. It ignores the flight angle and static Y offset, preserving horizontal offsets, local rotation and keyframes. Without a ground height, including in the editor preview, the original transform applies. Check the result in **Combat Test**.
- **Stop on owner end**: cancel this cue, including its pending delay, when its owner ends. Follow cues always do this. Snapshot/detached cues default to finishing independently.

`shot` can start several follow or snapshot/detached cues, such as a body and separate launch flash. `move` creates detached trail segments only; teleport and zero-distance movement do not make a segment. `contact` creates nonterminal cues. `end` selects cues for its exact reason. No section is required. `cancel` and `expire` route to the corresponding end reasons in @2. Legacy `hit` remains terminal and routes contact cues; a follow contact is converted to snapshot. It does not implicitly also play end(hit) cues. Explicit contact + end(hit) is the unambiguous way to play both routes.

## Boundaries

- Maximum 32 cue bindings, 24 source projects, 16 scenarios, 4 MiB saved recipe.
- Delay 0–30 seconds; duration 0.001–120 seconds; offset ±512 pixels.
- Preview scenarios accept up to 512 events in the first 30 seconds. Playback can extend through a delayed visual, up to 180 seconds including its delay and duration.
- Runtime retains at most 512 live/pending cues, dropping oldest visuals when full and recording `stats.droppedCues`. Visual removal never terminates a gameplay owner.
- Every cue stores its own start clock. Following contact does not restart the body. Pending follow/stop-on-end cues cannot spawn after their owner ends or is replaced by another generation.
- Body follow sources sample absolute cue age and retain source looping. One-shot visuals sample the full project across their cue duration. Trail scaling retains the authored source span.
- Base owner/tracking timeouts remain distinct from individual cue durations. `bodyLifetime` remains a legacy internal tracking-visual fallback; it is not automatic game termination.

## Reproducibility and trust

Sources, seeds, layer edits and scenario inputs stay in the JSON. Source imports require the existing trust dialog; a Worker time budget is not a security sandbox. Each seek reconstructs a fresh preview runtime. Source functions must remain pure in time and seed. No game callback is invoked by Scenario replay.

## Scope kept deliberately small

This is event-driven visual assembly, not a gameplay state machine, physics collision solver or mandatory eight-phase pipeline. No castStart/activate events, sockets, rotated offsets, curve/path-following detached simulation or particle StopEmitting/drain were added. A delayed shot cue can illustrate timing but does not claim a later real gameplay launch. Ferrum Recipe export and actual game integration are still deferred; the existing adapter continues to reject contact/end.

Tests: `tests/recipe-cues.test.mjs` covers concurrent cues, boundaries, offsets, termination, delayed cancellation, generations, legacy hit, final trail, aliases, budgets, spoofed visual metadata, deterministic rewind and v1 compatibility.

## Included v0.5 examples

- **Cinder · embers & smoke** uses three reusable module layers inside a single contact project, preserving the v1 binding model.
- **Cinder · independent cues** uses Recipe @2: the unchanged flight body and trail, a separate shot flash, and three contact cues. Flash starts immediately for 0.28s, embers start immediately for 1.2s, smoke starts 0.08s after contact with its own source/lifetime. These cues share the confirmed contact position but keep separate clocks and can be edited independently.
- Generate actual CPU frames and editable recipes with `npm run render:authoring`. Output is under `artifacts/authoring-v05`. The script deliberately does not claim browser or game playback verification.
