# Changelog

[현재 진행 상황](plans/TASKS.md) · [버전별 작업과 검증](plans/completed/README.md) · [프로젝트 안내](README.md)

## 1.7.0 개발 중

- 분리 재료 249개와 파이어볼 외 완성 효과 50개의 가장자리에서 사라지던 빛과 물방울을 복원했습니다. 재료 카드, 묶음 미리보기, 편집기와 내보내기에 반영했습니다. [전체 검사 기록](plans/completed/v1.7.0/TASKS.md#재료-전체-렌더링-경계-검사)

- 스킬 미리보기와 게임용 출력에서 기본 파이어볼의 발광이 위아래로 잘리던 문제를 수정했습니다. 기본 렌더링 영역을 224×56px에서 224×96px로 넓혔습니다. 이전 작업을 열어도 파이어볼의 위치와 색상은 유지되고 잘렸던 빛이 표시됩니다.
- VFX와 스킬의 기본 프리셋 아래에 [내 프리셋](README.md#내-재료-저장과-버전-관리)을 추가했습니다. 같은 종류의 내 재료를 썸네일로 바로 적용할 수 있습니다. 이름을 변경해도 모든 버전과 메모가 유지됩니다.
- [기본 재료 6종](tools/material-controls/index.html#body)에서 강조 색상, 발광과 소멸 방식을 바꿀 수 있습니다. 발광의 빛살, 구체의 위성, 잔상의 물결, 파편의 회전과 낙하, 연기의 퍼짐과 흔들림, 지면 고리의 진행 방향과 시차를 조절하세요. 기존에 저장한 작업과 내 재료는 이전 모습을 유지합니다.
- [VFX 제작의 재료 패널](README.md#vfx-제작에서-재료-고르기)을 기본 재료, 기존 재료, 내 재료로 나눴습니다. 지면 고리도 같은 크기의 카드로 추가하고 저장한 설정은 썸네일과 버전으로 찾을 수 있습니다.
- [광선](README.md#광선-만들기)을 VFX와 스킬에 추가했습니다. 직선, 곡선, 나선에서 길이, 양끝 두께, 갈래 수, 흔들림, 진행 속도와 소멸 방식을 바꿀 수 있습니다. [기본값과 세 프리셋 비교](tools/material-controls/index.html#beam)
- 광선의 내부색과 외부색, 발광을 따로 편집해 **내 재료**에 버전별로 저장할 수 있습니다. 기존 작업과 기본 조합은 그대로 열립니다.

## 1.6.0 개발 기록

- [분리 재료 전환표](tools/material-conversion/index.html)에서 1,890개 재료의 판정과 이유를 확인할 수 있습니다. 대폭발·서리 파동·지면 강타의 고리는 속성에서 직접 지면 고리로 전환하고 작업을 다시 연 뒤에도 복원할 수 있습니다. 기존 작업은 자동으로 전환하지 않습니다.
- **발광, 구체, 잔상, 파편, 연기**에 조절 항목 10개와 프리셋 15개를 추가했습니다. [기본 모양과 비교](tools/material-controls/index.html)하고 마음에 드는 설정을 **내 재료**에 저장해 다른 VFX와 스킬에서 쓸 수 있습니다.
- **내 재료**에서 직접 조절한 고리를 저장하고 VFX와 스킬에 복사할 수 있습니다. 이전 버전 미리보기, 새 버전으로 복원, 삭제와 전체 프로젝트 백업을 지원합니다. [저장과 재사용 방법](README.md#내-재료-저장과-버전-관리)
- 지면 고리에 대폭발, 서리 폭발, 지면 강타, 암흑 폭발 프리셋을 넣었습니다. [비교 화면](tools/ground-rings/index.html)에서 이전 개선판과 캐릭터 앞뒤의 표시를 확인할 수 있습니다. [암흑 폭발의 첫 두 프레임](docs/archive/quality/GROUND-RINGS.md)에서는 일부 빛이 더 보입니다.
- [지면 고리](plans/completed/v1.6.0/README.md)를 VFX 제작과 스킬 재료 조합에 추가했습니다. 한 재료에서 크기, 두께, 세로 비율, 확산 속도, 발광, 색과 고리 수를 바꿀 수 있습니다. 앞뒤 절반을 따로 그려 다른 레이어를 사이에 배치할 수도 있습니다.

## 1.5.0 개발 기록

- [재료 옵션](docs/archive/quality/VARIANTS.md)을 추가했습니다. 비슷한 재료 413개를 107개 카드로 묶어 목록에 1,584종을 표시합니다. 모든 옵션은 기존 이름과 ID로 검색하고 작업에 함께 쓸 수 있습니다.

- [재료 품질 분석](docs/archive/quality/README.md)에 1,890개 재료의 원본 기준과 검토 순서를 기록했습니다.
- [개선한 재료 171개](docs/archive/quality/ENHANCED.md)를 최신 보정으로 통일했습니다. 이전 VFX·스킬·묶음도 열 때 전환하며 기존 사용자 강도와 타이밍을 유지합니다. 편집기와 전투 예제에서 이전 버전 선택을 없앴습니다.
- **보정 강도 조절 → 재료 버전**에서 강도와 메모를 저장하고 다시 불러올 수 있습니다. 새 버전은 같은 브라우저에서 새로 선택하는 해당 재료의 기본값입니다. 프로젝트 백업과 복원에 이력을 포함합니다.
- [파이어볼과 대폭발 19개](docs/archive/quality/FIRE.md), [낙뢰·얼음 가시·물방울·회오리 22개](docs/archive/quality/ELEMENTS.md)를 보완하고 전투 예제 5개를 추가했습니다. 새 파이어볼 비행 레이어는 투사체가 종료될 때까지 반복합니다.
- [마법 재료 3개](docs/archive/quality/ENHANCED.md#5단계-선-보완)와 [선·파동·파편 등 127개](docs/archive/quality/CONTOURS.md)를 보완했습니다. 보정 창은 차이가 잘 보이는 프레임에서 열립니다.

## 1.4.0-dev.1

- [실전 제작과 게임 연동 계획](plans/completed/v1.4.0/README.md)을 시작했습니다. [1.3.0 검증 기록](plans/completed/v1.3.0/TASKS.md)은 버전별 기록으로 옮겼습니다.
- VFX 타임라인에서 여러 행을 선택해 복사·붙여넣기, 위치와 시작 시점 맞춤, 함께 이동과 삭제를 할 수 있습니다.
- 스킬에 이동 방식, 연속 발사와 연쇄 횟수를 저장합니다. 전투 테스트에서 최대 세 표적의 움직임과 캐릭터 발동·피격 반응을 확인할 수 있습니다.
- 홈에서 VFX와 스킬, 보관함과 재료 설정을 프로젝트 파일로 백업하고 복원할 수 있습니다.
- 동일한 레이어 시트와 사건을 재생하는 웹 게임과 Godot 4 예제를 ZIP으로 내보냅니다.
- 동시 재생에서 중간 픽셀 변환을 줄이고 시트 출력 시 투명 영역의 복사를 줄였습니다.

## 1.3.0-dev.1

- 홈과 작업실의 기본 메뉴를 VFX 제작, 내 VFX, 스킬 제작, 내 스킬, 전투 테스트로 통일했습니다. 고급 편집기와 이전 도구는 홈의 도구 및 도움말에서 엽니다.
- 스킬을 자동 저장 작업과 별도로 보관하고 검색·재생·편집·복제·이름 변경·삭제할 수 있습니다. 전투 테스트의 기술 목록에서 보관본과 편집 중인 작업을 바꿔 가며 시험할 수 있습니다.
- 홈에서 VFX와 스킬의 자동 저장 작업을 따로 이어 열고, 예제 5개를 미리 본 뒤 레이어로 추가할 수 있습니다.
- 내 VFX에서 이름으로 검색하고 재생할 수 있습니다. 보관본을 복사해 열거나 다른 VFX와 스킬에 독립적으로 추가할 수 있습니다. 이전 보관본과 편집기 안의 선택창도 같은 목록을 사용합니다.
- VFX 제작에서 재료 1,890개를 찾고 미리 본 뒤 레이어를 추가하거나 교체할 수 있습니다. 즐겨찾기와 저장한 재료 묶음은 기존 라이브러리와 공유합니다.
- 타임라인에 레이어 선택과 순서 변경을 모았습니다. 좁은 화면에서는 재료와 속성을 번갈아 열고 노드나 키프레임을 편집한 뒤 같은 시점에서 확인할 수 있습니다.
- 자동 저장, 내 VFX 보관, 작업 파일 저장과 게임용 내보내기를 구분했습니다. 보관 직후 내 VFX에서 저장한 효과를 확인할 수 있습니다.
- 스킬 제작에서 발사·이동·명중·종료 시점을 선택하고 내 VFX를 적용합니다. 새 파이어볼의 이동 효과는 비행이 끝날 때까지 반복합니다. 기존 스킬의 재생 설정은 유지됩니다.
- 전투 테스트에서 거리와 속도에 따른 발동 시점, 명중·빗나감·중간 취소를 비교하고 편집하던 효과와 시간으로 돌아올 수 있습니다.
- 개별 VFX 시트와 스킬 이벤트 연동 자료, 고정 경로 미리보기 시트의 차이를 내보내기 화면과 사용 안내에 표시했습니다.
- 손상된 자동 저장본이나 다른 탭에서 바뀐 작업을 보호합니다. 새 작업으로 교체하는 중 저장에 실패해도 이전 복구본을 유지합니다.
- 명중 예시보다 늦게 시작하는 이동 효과를 장거리 전투에서 시험할 수 있습니다. 취소·만료 때만 나오는 효과도 내 VFX에서 해당 조건으로 재생합니다.
- 이동 잔상과 종료 조건이 효과 목록, 속성, 타임라인에 같은 구간으로 표시됩니다. 16줄 제한을 초과하는 추가 방법에는 이유를 표시합니다.

## 1.2.0

- 자유 레이어와 스킬 연출을 분리했습니다. 작업과 복구본을 따로 저장하고 다른 작업을 열 때 기존 편집 내용을 보호합니다.
- 시간, 순서, 복제, 반복 주기, 가산 합성, 위치·회전·크기·불투명도·색상 키프레임을 편집할 수 있습니다. 저장한 키를 다시 수정할 때 선택 위치를 유지합니다.
- 내 VFX에서 여러 레이어를 같은 사건에 편집 묶음으로 추가할 수 있습니다. 한 줄 합성, 원래 구간별 펼치기와 복사본 열기도 지원합니다.
- 비행 레이어가 대상 종료까지 반복되도록 지정할 수 있습니다. 연습장에서 거리, 속도, 빗나감, 중간 취소에 따른 동작을 비교하세요.
- 개별 VFX 게임용 시트와 스킬 이벤트 연동 자료를 구분했습니다. 1.1.0에서 만든 작업을 열 수 있습니다. 새 기능을 사용한 파일은 1.2.0에서 편집하세요.

## 1.1.0

- 원본 244개에서 분리한 재료 1,890개를 검색하고, 움직이는 미리보기로 고른 뒤 묶음으로 저장할 수 있습니다.
- 구간별 효과 조립과 고급 효과 편집기에서 재료를 바로 가져옵니다. 단발·범위·지속·투사체의 타이밍과 배치를 조절하고 만든 효과를 내 VFX에 보관할 수 있습니다.
- 전체 조립 게임용 ZIP에 투명 시트, 프레임 정보, 오프라인 재생기, 연동 설정과 편집 원본을 담습니다. 전투 연습장에서 시트 또는 구간별 조립으로 재생할 수 있습니다.
- Windows x64 휴대용 배포판은 내장 Node.js로 실행합니다. 기존 작업은 같은 브라우저 프로필과 주소에서 열거나 작업 파일로 가져오세요.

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

## 0.4.0 · Skill Recipe vertical slice

- Effect Project 원본을 보존하는 별도 Skill Recipe 화면, optional body/trail/contact/end bindings 및 JSON 저장/복원.
- 비종료 contact, 사유별 end, follow/snapshot/detached 수명. 기존 terminal hit 유지.
- Cinder Bolt, 관통2회, 보호막3회→정상 만료/파괴 Scenario 및 side-effect-free seek.
- 사용자 원본 연결 렌더, trail source span, 이벤트/recipe 회귀, CPU snapshot 검수.
- Ferrum Recipe export는 미구현. 기존 adapter에서 contact/end를 명시 거부.
- 실제 Chromium은 환경 socket 권한으로 기동 실패. 실제 브라우저/게임 검증 미완료를 문서화.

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
