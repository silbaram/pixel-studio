[문서 홈](README.md) · [버전별 검증 기록](archive/README.md#버전별-설계와-검증) · [현재 검사 명령](../README.md#개발-환경)

이 문서는 v0.2~v0.4 당시의 검사 결과와 실행 환경을 기록한다. [v0.5 검사 결과](VALIDATION-V05.md)와 [이후 버전의 작업 및 검증](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/completed/README.md)은 별도로 관리한다.

# 검증 기록 · 2026-11-05 · v0.2

## 통과

- `npm test`: 총 46개 테스트. 기존 렌더/Worker 검사에 이벤트 수명·출처/identity·중복/지연·예산·실행 어댑터·레이어 변환/시간·소비자 패키징/CLI 입력 경계를 추가했습니다. 결정적 재생/임의 seek/새 컴파일 parity, seed 재현성, 레이어 활성/opacity/시간창, 색·빛 분리, straight-alpha raw atlas copy, 배경 합성, 정확한 duration 잔여 병합, finite/size/256프레임/16MP/8192px 제한, Ferrum UV/타이밍/pivot, confirmed impact 경계와 수명, scale 적용 rectangle.
- `npm run check`: 4개 preset 전체 147프레임에 대해 새 컴파일과 재사용 실행 SHA-256 일치. 기본 canvas clipping 0. source/frame hash는 `artifacts/qa-report.json`.
- 4개 preset을 CLI로 color/light/composite atlas, metadata, editable source, Ferrum bundle, dark/light contact sheet로 생성.
- 독립 검수에서 impact/fire PNG 6개를 PIL로 decode하여 현재 buildAtlas raw RGBA와 exact SHA-256 일치, 치수/프레임수 일치 확인.
- 4개 효과 contact sheet의 실제 픽셀을 확인. dark/light 배경, 초반/정점/감쇠, 빛 대비와 crop 확인. 이를 실제 UI 레이아웃 검수로 대신하지 않음.
- `node tools/check-ferrum.mjs --repo ../ferrum2d-vfx-core` (선택적 Node24+ 검사): 실제 Ferrum source validators 3개에 기본 export·0.1001s remainder·body/trail 역할을 포함한 7개 시나리오를 전달하여 통과. 실제 public target와 event decoder를 사용한 소비자 생성/이동/종료 흐름도 통과(native/Wasm 호출은 mock). 엔진 source checkout clean 확인. [현재 8개 시나리오와 버전 판정 방법](FERRUM.md#소스-계약-검사)
- Node worker_threads에 브라우저 Worker API shim을 적용한 실제 worker/client 모듈 검증: transferable buffer, 무한 source timeout 종료, 재시도, syntax error 회복, cancel, dispose. 실제 브라우저 검증과 구분.
- `npm run test:ui`: UI ID/이벤트 연결·ZIP 구조와 실제 main 모듈의 DOM 모사/Node Worker 상호작용 검증. 상세는 `qa/UI-QA.md`.
- 자체 JS/MJS에 `node --check` 실행.

## 성능 관찰

Node v24.22.1, 현재 cloud CPU, 각 효과 warmup60 + 측정180 프레임. 렌더+RGBA 변환 p95: Azure Arc 2.56ms, Voltaic Impact 3.36ms, Ember Bloom 2.56ms, Astral Seal 5.75ms. `artifacts/benchmark.json`에 기록. 이것은 브라우저 postMessage/Canvas, 모바일, GPU, 동시 수십 효과의 성능을 검증한 수치가 아닙니다.

## 미실행 / 한계

- Chromium 실행 시 환경의 AF_UNIX 권한 제한으로 실제 브라우저 실행이 차단됨. UI screenshot, 실제 레이아웃/반응형 시각 검사, 실제 클릭·파일 다운로드 end-to-end는 하지 못했습니다. 별도 경로로 이 제한을 우회하지 않았습니다. DOM 모사 테스트를 브라우저 테스트라고 표현하지 않습니다.
- 참조 Ferrum 소스에 compiled core Wasm이 없고 cargo/wasm-pack이 설치되지 않음. 실제 Ferrum Wasm+WebGL 게임에서 export 로딩→발사→실제 충돌→소멸을 실행하지 않았습니다. TypeScript schema/API 검증까지만 완료입니다. 추가 조사에서 공식 GitHub Release의 compiled runtime 배포를 확인했으며, npm404를 설치 불가 근거로 취급하지 않습니다. 현재 source target과 beta.8의32프레임/fps 계약은 실제로 다릅니다(docs/FERRUM.md).
- 정확한 별도 additive VFX command pass, 사용자 게임의 collider event 연결, installed release별 adapter 검증은 소비자 프로젝트에서 필요합니다.
- 코드가 순수/결정적이라는 검사는 보안 검증이 아닙니다. Worker timeout은 완전한 sandbox가 아닙니다.

## 다음 환경에서 확인할 순서

`npm run dev` → 실제 브라우저에서 library/search/각 preset → play/pause/restart/seek → color/light/background → scale/seed/layer range → 코드 적용의 오류·timeout·회복 → import trust 취소/승인 → preview/atlas/Ferrum ZIP 실제 다운로드 및 재열기 → 폭 좁은 화면/키보드/BFCache → 대상 Ferrum 버전에서 exported components를 isolated scene으로 렌더 → 확인된 실제 gameplay 이벤트에만 연결하고 완료 cleanup 확인.


## v0.2 추가 증거

- UI pure model: drag/trim/frame snap/keyboard·cancel·undo/redo, source clock 연결/분리, 레이어 reorder/변환, preview-only Shot/Move/Hit/Cancel/Expire, 실제 TTL 후 늦은 hit 입력.
- UI package builder로 실제 Event kit ZIP 생성, 9 PNG·3 역할·경로/texture id 충돌 방지·원본 불변·실행runtime 3개 import 검증. 브라우저 다운로드 버튼의 end-to-end 실행은 아님.
- CLI Event kit 9 PNG를 PIL로 decode하고 저장된 프로젝트의 현재 renderer와 RGBA SHA-256 비교: 9/9 일치, 역할 3개 기본 clipping 0.
- 새로운 event scene renderer가 제작 코드의 실제 body/trail/impact를 독립 버퍼로 합성. Worker 경유 실제 픽셀 검사 통과.
- `npm run render:events`가 명시적인 hit/cancel/expire 시나리오 3행 × 7시간의 contact sheet를 생성. 실제 픽셀을 열어 hit만 impact가 있고, cancel/expire 이후 본체 없이 잔광만 감쇠하는 것을 확인. 이는 시간으로 자동 충돌을 판정한 시뮬레이션이 아님.
- 콜백 cleanup 실패 재시도와 reentrant mutation 차단, 시각 capacity/TTL 이후 실제 hit 유지, preview/gameplay namespace 분리, 유한 replay horizon·clear epoch 검증.
- source→export runtime byte 일치와 standalone exported helper import/실행 검사.

이 기록은 '모든 기능 완성' 또는 '실제 엔진 연동 플레이 완료'를 뜻하지 않습니다. 내장 AI 생성/자동 시각 개선, 실제 브라우저 화면, 실제 Ferrum Wasm/GPU 실행, 정확한 additive command pass는 별도 단계입니다.


## v0.3 추가 검증 · 2026-11-05

- 키프레임의 hold/linear/ease/cubic-bezier, 실제 transform/opacity/clock 샘플링, finite/시간/값/키 예산, loop/seek·Worker cache 검사.
- 조합8groups/원본24layers/source 예산, 원본 seed/clock/레이어/loop, 분리 color/light 버퍼 보존. 4프리셋×5시점 및56개 속도/loop 비교. 고속 child clock 조기 소멸, alpha1·light sentinel 손실, 예약id, 삭제한 그룹 편집 부활을 수정하고 회귀로 고정.
- 외부 AI 후보 검수 CLI의 trust 없는 source 미실행, worker timeout/heap OOM/오류 후 회복, 경로/symlink·입출력 예산, PNG decode parity, artifact/source/project hash와 검수 결정 결속.
- 실제 candidate packages에서 Azure36프레임, 키프레임 화염구 조합78프레임 수치 검사 통과. contact PNG를 열어 시각 관찰. 실제 browser playback은 미검수이므로 pending을 유지하고 작품용 accepted를 생성하지 않음.
- 공식 beta.8의 공개 asset metadata와 source validator를 읽기 전용 확인. 현재 development export가 beta.8의 fps/32프레임 계약에 거절되는 것을 재현. 릴리스 설치/실행 검증은 하지 않음.

- 최종 core/후보 regression `npm test`: 75/75 통과. `npm run check`: 같은75개 +4개 기본효과147프레임 검사 통과. Ferrum source 계약7종 재통과. UI 통합 검증 결과는 qa/UI-QA.md에 별도로 기록합니다.

## v0.4 Skill Recipe validation

- Final `npm test`: 100 tests passed, including 11 contact/end and 14 Recipe tests; legacy terminal hit/event/export regression remained green.
- `npm run test:ui`: original suites plus Recipe simulated DOM with actual Node Worker passed. Recipe coverage includes current/source JSON import, optional binding, source download, exact recipe roundtrip/local trust+cancel restore, stale trust, trail span editing, shield/penetrating scenarios, code failure and timeout recovery, seeking and BFCache. This is **not a browser or visual layout check**.
- `npm run check`: passed; aggregate includes the new contact and Recipe tests.
- CPU contact sheet opened and visually inspected: visible fire body and trail, separate two-contact piercing, three shield contacts preserving body, contracted normal-release ring versus outward broken shards. No default-frame edge clipping in inspected snapshots. Thin fire residuals are intentionally subdued and the samples are demonstration effects, not final production art.
- `artifacts/skill-recipes/`: two editable source Recipes, four Scenarios, 24 PNG snapshots, contact sheet and state report. Forward/back seek snapshots and rendered bytes match.
- `artifacts/recipe-qa/`: test logs, simulated UI log and exact Chromium launch blocker.
- Actual Chromium launch failed both in normal execution and approved escalation: process-singleton `socket() failed: Operation not permitted (1)`. Actual browser assertions run: **0**. No browser playback, screenshot, accessibility, mobile layout or native download proof is claimed.
- No Ferrum/engine code changed or pushed. No actual engine run. Skill Recipe Ferrum export is not implemented; old Event kit adapter rejects new contact/end instead of silently mapping them to incorrect legacy visuals.
