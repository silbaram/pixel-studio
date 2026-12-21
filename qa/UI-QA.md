# 브라우저 검사와 UI 검증 기록

[QA 검사 선택](README.md) · [게임용 ZIP 검사](#게임용-zip-브라우저-검사) · [화면 캡처](#화면-캡처) · [v0.3 당시 기록](#ui-verification--v03)

## 게임용 ZIP 브라우저 검사

Python 3.10 이상에서 저장소 루트의 아래 명령으로 테스트 도구를 설치하고 실행합니다.

```sh
npm run setup:browser
npm run test:game:browser
```

Playwright와 Chromium Headless Shell은 Git에서 제외한 `qa/.browser-tools/` 안에 설치됩니다. WSL과 Windows는 운영체제와 Python 버전별 하위 폴더를 사용합니다. 이 폴더를 삭제하면 설치 파일이 정리되고, 같은 명령으로 다시 준비할 수 있습니다. 설치할 때는 인터넷 연결이 필요합니다.

검사는 임시 로컬 서버를 시작하고, 종료 시 서버와 다운로드한 파일을 정리합니다. 별도 환경이 필요하면 다음 변수를 설정합니다.

- `CHROMIUM_PATH`로 설치된 Chrome 또는 Chromium 실행 파일을 지정합니다. Playwright는 필요합니다.
- `STUDIO_URL`로 실행 중인 서버 주소를 지정합니다. 격리된 서버가 필요한 검사는 자체 서버를 사용합니다.
- `PYTHON`으로 Node 실행기가 사용할 Python을, `PIXEL_STUDIO_BROWSER_ROOT`로 [설치 도구](browser_tools.py)의 저장 위치를 지정합니다.

### 게임용 ZIP 검사 범위

- 파티클 예제의 내려다보기 각도를 바꾸고 명중 구간으로 옮긴 뒤 선택한 파티클을 ZIP으로 받습니다. 압축을 풀어 오프라인 재생을 확인하고 ZIP을 다시 열어 모든 레이어와 편집 값을 대조합니다.
- 뼈대 편집기에서 재생하고 검의 각도와 효과 부착점을 바꿉니다. 원본 JSON과 ZIP을 각각 다시 열고, 브라우저에서 받은 시트와 CLI가 출력한 시트의 전체 프레임 데이터 및 메타데이터를 대조합니다.

## 화면 캡처

저장소 루트에서 `python -B qa/capture-ui.py`를 실행합니다. [고급 편집기](../pages/advanced.html)가 0.4초 프레임을 그린 뒤 데스크톱과 모바일 너비의 전체 화면을 각각 저장합니다.

- `artifacts/capture-ui/studio-desktop.png` (너비 1440px)
- `artifacts/capture-ui/studio-mobile.png` (너비 390px)

`PIXEL_STUDIO_UI_REPORT`로 저장 폴더를 바꿀 수 있습니다. 같은 이름의 캡처는 다시 실행하면 갱신됩니다.

## UI verification · v0.3

아래는 v0.3 당시의 검사 수와 환경 제약을 포함한 원본 기록입니다. 현재 검사 범위와 실행 방법은 [QA 안내](README.md)에서 확인합니다.

Implementation: `pages/advanced.html` and `studio/` modules. The app is standalone; Ferrum2D is an optional export target.

### Passed

- JavaScript syntax checks for the UI modules.
- `node qa/ui-static-check.mjs`: 141 unique HTML IDs; every static control binding exists; ZIP structure; interrupted-flow regression guards.
- `node qa/test-editing.mjs`: bounded timeline move/trim, frame snapping, minimum span, undo/redo, coalesced range edits, bounded history and redo-branch invalidation.
- `node qa/test-curve-model.mjs`: immutable key add/replace/move/delete, imported fractional times, strict ordering, frame snapping, budget limits, real eased curve samples, and explicit hold steps.
- `node qa/test-event-preview.mjs`: explicit preview-origin shot/move/hit/cancel/expire, no implicit hit from time, detached trails, independent impact lifetime, late hit after visual timeout, and cancellable scripted preview.
- `node qa/test-ui-model.mjs`: the real application module and real worker through Node worker threads, using a **simulated DOM**. Tests boot, actual rendered pixels, parameter/seek/layer controls, source rollback and recovery, import-state guards, stale compilation, BFCache, layer order/translation/source retiming, pointer editing/cancellation, undo/redo, preview-only solo, event controls, independent tails, late terminal events, stale event-worker errors, Event kit export, cancellation, keyframe/Bézier/auto-key editing, graph drag/cancel/undo/redo, real sampled pixels, flat composition add/replace/remove/source preservation, cancelled trust, stale replacement rejection, readonly-code Tab protection, strict imported metadata, and trusted composition reload including a UTF-8 JSON larger than the former 500 KB limit. PNG encoding and download anchors are simulated with a real Node PNG encoder. This is not a browser or layout test.
- `node qa/test-export-package.mjs`: the same package builder used by the UI creates `artifacts/ui-event-kit.zip`. Checks nine actual PNGs, three roles, source hashes, editable transforms/order, separate texture paths, role-name collision safety, immutable input, and three executable runtime modules that load in Node. Regular one-pass atlas and three-pass single-effect packages also pass. A keyframed composition is exported, its editable source is round-tripped, and its composite pixels match exactly. Offline guides are checked byte-for-byte against their source documents.
- Python `zipfile` and Pillow: ZIP CRC valid, no corrupt entries, nine decodable RGBA PNGs with transparent/nonempty pixels, and all kit texture paths resolve.
- Core `npm test`: 75 tests passed, including worker timeout/recovery, event lifecycle, transforms/order/retiming, event-scene rendering and delivered runtime sources. `npm run check`: four presets deterministic with zero default clipping and valid exports.

### Implemented editing

- Four code-generated recipes, search/filter, trusted project import/restore, applied-source save and local autosave.
- Worker preview, composite/color/light views, backgrounds, grid, fit/integer zoom, playback, frame stepping, frame-snapped seek and speed.
- Layer visibility/opacity, source draw order, local X/Y/rotation/scale, direct canvas translation and preview-only solo.
- Timeline bars with move/trim handles, keyboard editing, frame snap, source offset/rate and optional linked source clock. In/out is a visibility gate; source offset/rate retimes the draw code. Trimming does not stretch it.
- Project undo/redo. Pointer cancellation or focus loss reverts the in-progress gesture. Unapplied textarea edits retain the editor's native undo and require confirmation before a history restore.
- Seven layer-property tracks: X/Y, rotation, scale, opacity, source offset and source rate. Keys have numeric/graph editing, timeline diamonds, frame snapping, linear/hold/ease-in/ease-out/ease-in-out and cubic Bézier interpolation. Curves sample the same easing used by the renderer.
- Auto-key for new tracks, key-at-playhead, key deletion, remove-animation with sampled value preservation, fade/scale presets, and numeric or draggable Bézier handles. Existing animated inspector fields write keys at the playhead.
- Flat effect composition from recipes or explicitly trusted project files. Each group keeps its source project and can have timing, transforms, ordering and tracks. Group source JSON can be saved/replaced, groups can be removed/undone, and save/import/export preserves original sources and all tracks. Generated composition code is read only.
- Seed, intensity, global scale, canvas dimensions, duration and FPS. Compositions retain child seeds, so their unused root seed control is disabled.
- JavaScript source apply, errors, last-working-source preservation, asynchronous revision guards and timeout recovery.

### Implemented event testing

- Manual Shot, Move, Confirm hit, Cancel, Expire and Reset controls. The optional script explicitly sends preview events; entering the tab never creates a hit.
- Input identity/generation and event history, body/trail/impact counts, a pausable event clock and one-frame stepping.
- Actual body, detached trail and current impact source are composed by `worker.renderScene`, using the same projects as Event kit export. The dummy/scenery are separate UI helpers.
- Cancel/expire stop only the body and do not generate an impact. Existing trails continue independently. A four-second visual timeout does not terminate the supplied projectile identity; a later explicit hit is still accepted.
- All test inputs are `origin: preview`. They are not gameplay events. No collision or damage is inferred. Leaving the tab pauses its clock.
- Project replacement invalidates event rendering and resets the test. Old asynchronous errors/results cannot overwrite the new project.

### Implemented exports

- Editable project JSON and transparent current-frame PNG.
- Selected-pass atlas ZIP with JSON metadata and source.
- Single-effect Ferrum ZIP with composite/color/light PNGs, metadata, components/isolated scene and executable runtime/reference helper. It explicitly states that a complete event workflow needs all three role assets.
- Event kit ZIP: looping built-in flight body, detached trail and the current edited project as a one-shot impact; nine PNGs, metadata/source, executable adapter dependencies, offline guides, source hashes, and license notices. Role directories prevent filename/texture-ID collisions.
- Export cancellation stops pending work and suppresses a partial archive download.
- Ferrum is never connected to or modified by these controls.

### Scope and limits

- Editable project JSON uses a 1 MiB import/save budget. Composition and source application check the same serialized size before committing.
- At most 64 keys per track and 1024 keys across a project, including composition child tracks. Key times are global timeline seconds. Moving a visibility window does not move property keys; linked source offset keys shift values to retime playback.
- Compositions support up to eight flat groups and 24 original source layers. Child internals are edited by saving their source project, opening it separately, and replacing that group source. Nested groups, arbitrary node graphs, audio and live engine connections are not implemented.
- Actual renderer evidence is in `artifacts/authoring-demo/`: an Arc with Bézier position/opacity keys plus a delayed Impact, eight-sample contact sheet and 45-frame transparent atlas. Zero clipped frames. These are generated effect pixels, not browser screenshots.
- Duration remains bounded by the export frame budget; a longer duration may require lower FPS.

### Not verified here

**No actual browser, CSS/layout, browser screenshot, mobile visual, native browser PNG encoding/download, accessibility, or GPU/Wasm integration pass was completed.**

Chromium could not start because its local Unix socket was denied (`Operation not permitted`), including the permitted escalated attempt. The separate cloud browser could not reach this container's `127.0.0.1:4173` (`ERR_CONNECTION_REFUSED`). No security boundary was bypassed. No browser screenshot is supplied or implied.

`qa/capture-ui.py` records the intended desktop/mobile browser check for a supported environment. Before production use, verify current Chrome/Firefox/Safari layouts and downloads, pointer capture/keyboard/accessibility behavior, interrupted imports/exports, and the adapter inside the consumer game's exact Wasm/GPU runtime.

Code runs in a time-limited worker, **not a security sandbox**. Only trusted project JavaScript should execute. Composite PNG is alpha-compatible; exact additive light requires the separate passes and an isolated target-renderer integration.
