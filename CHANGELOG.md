# Changelog

## 1.0.0

- 공식 Node.js 런타임과 라이선스를 담은 Windows x64 휴대용 배포판을 추가했습니다.
- 실제 빙주 파열 프레임으로 시작 화면을 구성하고 작업실의 글자 크기, 키보드 포커스, 작은 화면의 열기·저장·내보내기 배치를 정리했습니다.
- 게임용 내보내기에 적용 안내와 배포 고지를 함께 제공합니다.

## 1.0.0-rc.1

- 사람과 AI가 같은 얼음 기둥을 편집하고 시트로 내보내 전투에서 재생할 수 있습니다. 구버전 게임 ZIP도 편집기에서 다시 열 수 있습니다.
- 더블클릭과 터미널 실행이 기본 작업 주소를 공유합니다. 이전 터미널 작업은 `npm run recover`로 열 수 있습니다.
- 소스 커밋에서 배포 ZIP을 만들고 빈 폴더에서 편집부터 게임 재생까지 확인하는 릴리스 검사를 추가했습니다.

## 0.5.0 · Reusable particles and independent cues

- Versioned Recipe @2 with multiple cues per event, independent delay/duration, world offsets, optional phase labels and owner-end cleanup. Original @1 runtime remains supported.
- Bounded pending/live cue scheduling and deterministic scenario replay; legacy hit semantics, duplicate/generation defenses and source preservation retained.
- Source-generating ember/smoke/flash modules and enhanced fireball examples.
- Multi-cue editor with add/duplicate/remove and backwards-compatible file restore.
- Ferrum contact/end integration deliberately remains unsupported. Validation evidence is recorded separately; automated checks alone are not proof of browser or game playback.


## 0.3.0 · 2026-11-05

- Declarative bounded keyframes, hold/linear/ease and cubic-bezier property curves in the real renderer.
- Flat effect compositions preserve original source, seed, layers, clocks, color/light and editable group transforms.
- External agent candidate review loop: source-review gate, disposable timed Worker, hashes, real contact/atlas artifacts and explicit visual decisions. Automated pass is never visual approval.
- Expanded validation and precise GitHub Release versus development-source compatibility notes. Browser/Wasm/GPU remain unverified.

## 0.2.0 · 2026-11-05

- Explicit shot/move/hit/cancel/expire contract, independent body/trail/impact lifetime, identity/generation/sequence, origin namespaces and bounded cleanup.
- Visual expiry/capacity is separate from authoritative projectile termination. Late real hits still work for tracked projectiles.
- Executable optional Ferrum public-API consumer adapter, source-derived lifetimes, completion filtering, disabled collider for movable presentation-only bodies.
- Event kit: code-authored loop body, detached trail and one-shot copy of the current impact, plus three-pass atlases and runtime source files.
- Real code-rendered event scene preview and explicit hit/cancel/expire pixel evidence.
- Timeline drag/trim/frame snapping, undo/redo, layer order/transform and independent source clock offset/rate.
- Expanded automated/source-contract/package validation. Browser/Wasm/GPU limits remain explicitly unverified.

## 0.1.0 · 2026-11-05

- Standalone code editor, four procedural effect presets, worker preview, layer controls and source/atlas/Ferrum metadata exports.
- Deterministic rendering and separate color/light buffers, source authoring skill and QA tools.

## 0.4.0 · Skill Recipe vertical slice

- Effect Project 원본을 보존하는 별도 Skill Recipe 화면, optional body/trail/contact/end bindings 및 JSON 저장/복원.
- 비종료 contact, 사유별 end, follow/snapshot/detached 수명. 기존 terminal hit 유지.
- Cinder Bolt, 관통2회, 보호막3회→정상 만료/파괴 Scenario 및 side-effect-free seek.
- 사용자 원본 연결 렌더, trail source span, 이벤트/recipe 회귀, CPU snapshot 검수.
- Ferrum Recipe export는 미구현. 기존 adapter에서 contact/end를 명시 거부.
- 실제 Chromium은 환경 socket 권한으로 기동 실패. 실제 브라우저/게임 검증 미완료를 문서화.
