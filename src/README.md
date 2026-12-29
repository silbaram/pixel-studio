# Pixel VFX Studio 소스 안내

[프로젝트 문서](../docs/README.md) · [개발 도구](../tools/README.md) · [Node 회귀 검사](../tests/README.md) · [브라우저 검사](../qa/README.md)

`pixel-vfx-studio` 패키지의 진입점은 [core/index.js](core/index.js)입니다. 화면과 편집기 코드는 [studio/](../studio/), A 화풍 연구와 기준작은 [디자인 시스템](../docs/design-system/README.md)에서 찾을 수 있습니다.

## 작업별 시작점

| 작업 | 관련 코드 |
| --- | --- |
| 효과 한 장 그리기 | [프리셋](effects/presets.js) → [프로젝트 검증·컴파일·렌더링](core/runtime.js) → [아틀라스 구성](core/export.js) · [PNG와 APNG](core/png.js) |
| 미리보기와 백그라운드 렌더링 | [요청·제한 시간](core/worker-client.js) → [렌더링 워커](core/render-worker.js) · [파티클 캔버스 크기 검사](effects/particle-canvas-fit.js) |
| 레이어와 시간 조절 | [효과 조절값](core/effect-controls.js) · [시드](core/seed.js) · [합성](core/composition.js) · [키프레임](core/animation.js) · [재생과 음영](core/layer-playback.js) · [배치](core/placement.js) |
| 발사·이동·접촉·종료 | [이벤트 수명과 중복 처리](core/event-runtime.js) · [이벤트 장면 렌더링](core/event-renderer.js) · [본체·잔상·타격 예제](effects/event-projects.js) |
| 스킬과 구간 조립 | [안내형 조립](core/guided-authoring.js) → [레시피 검증·재생](core/skill-recipe.js) · [구간 실행 시점](core/recipe-cues.js) · [스킬 예제](effects/skill-recipes.js) |
| 무대와 전투 | [장면 유형](core/stage-scenes.js) · [구간별 신호](core/stage-routes.js) · [비행·연사·연쇄](core/flight-pattern.js) · [무대 시트](core/stage-atlas.js) · [시트에 들어가는 배율과 장수](core/sheet-fit.js) |
| 저장한 작업 다시 열기 | [파일 형식과 버전](core/document-schemas.js) · [구간 원본 관리](core/stage-sources.js) · [Studio 효과](core/studio-source.js) · [프레임 원본](core/frame-source.js) · [뼈대](core/skeleton.js) |
| 파티클 제작 | [편집 문서와 방출기](effects/particle-lab.js) · [조합 예제](effects/particle-compositions.js) · [코드용 모듈](effects/particle-modules.js) · [레시피 내보내기](core/particle-recipe.js) |
| 게임용 내보내기 | [패키지 구성](../studio/export/export-package.js) · [Ferrum 연결](adapters/ferrum.js) · [이벤트 어댑터](adapters/ferrum-events.js) |

## 재료와 원본

| 구분 | 관련 코드 |
| --- | --- |
| 기본 재료 | [재료 프로젝트](effects/stage-materials.js) · [다시 그린 그림](effects/basic-materials/) · [옵션](effects/material-options.js) · [프리셋](effects/material-presets.js) · [도트 표현](effects/pixel-style.js) |
| 모양별 작화 | [본체·잔상·발광](effects/pixel-travel.js) · [파편·파동·고리](effects/pixel-impact.js) · [연기](effects/pixel-smoke.js) · [광선](effects/beam.js) · [얼음 기둥](effects/ice-pillar.js) |
| 지면 고리 | [프리셋과 전환](effects/ground-ring-presets.js) · [띠 그리기](effects/ground-ring-band.js) |
| 새로 추가할 때의 그림 버전 | [기본판을 고르는 규칙](effects/material-parts/defaults.js) · [확정판 목록](effects/material-parts/editions.js) · [설명](../docs/DEFAULT-VERSIONS.md) |
| 원본 목록 (내부용) | [원본 244종의 메타데이터](effects/upstream-inventory.js) · [연결 상태](effects/effect-status.js) · [연결된 171종의 설정](effects/upstream-options.js) |
| 분리 재료 1,890개 | [원본별 실행과 분리](effects/material-parts/index.js) · [검색과 분류](effects/material-parts/catalog.js) · [묶음](effects/material-parts/bundle.js) · [무대 연결](effects/material-parts/stage.js) |
| 분리 재료 그리기 | [그리기](effects/material-parts/draw.js) · [출력 범위](effects/material-parts/render-bounds.js) · [품질 설정](effects/material-parts/quality.js) · [불](effects/material-parts/fire-quality.js) · [원소](effects/material-parts/element-quality.js) · [선](effects/material-parts/line-repairs.js) · [윤곽](effects/material-parts/contour-quality.js) |

### 이름이 비슷한 파일

- [기본 파이어볼](examples/guided-fireball.js)은 안내형 조립의 첫 문서에 들어가는 원본입니다. [강화 레시피](effects/enhanced-fireball.js)와 [조립 레시피](effects/assembled-fireball.js)는 별도 예제입니다.
- [stage-particles.js](core/stage-particles.js)는 기존 파티클 전용 함수 이름을 유지합니다. 새 구간 원본은 [stage-sources.js](core/stage-sources.js)에서 형식별로 처리합니다.
- [passes.js](effects/material-parts/passes.js)는 그리기 출력을 나누는 코드입니다. [generated/passes.js](effects/material-parts/generated/passes.js)는 원본 239종의 분리 항목 목록입니다.

## 자동 생성 파일 갱신

분리 재료의 원본 244종 중 [낙뢰](effects/material-parts/generated/lightning-strike.js)·[대폭발](effects/material-parts/generated/big-explosion.js)·[파이어볼](effects/material-parts/generated/fireball.js)·[얼음 창](effects/material-parts/generated/ice-lance.js)·[타격 불꽃](effects/material-parts/generated/hit-spark.js)은 개별 파일에, 나머지 239종은 [expanded.js](effects/material-parts/generated/expanded.js)에 들어 있습니다. [frames.js](effects/material-parts/generated/frames.js)는 분리한 재료 1,890개의 썸네일과 재생 구간 정보를 담습니다.

아래 파일은 실행과 재현에 사용합니다. 갱신이 필요할 때 저장소 루트에서 해당 도구를 실행하고 변경 내용을 확인합니다.

| 대상 | 생성 경로와 확인 방법 |
| --- | --- |
| [원본 번들](effects/upstream-bundles.js) · [연결 상태](effects/effect-status.js) | [연결 목록](../tools/upstream-approved.json)과 [번들 생성기](../tools/build-upstream-options.mjs)를 확인합니다. [순차 검증](../tools/verify-upstream-sequential.mjs)은 상태와 연결 목록도 갱신합니다. |
| [파티클 자료](effects/particle-lab-data.js) | [원본 수집 도구](../tools/harvest-particle-lab.mjs)로 생성하고 `npm run test:particles`로 확인합니다. |
| [출력 여백](effects/render-padding.js) | `npm run audit:bounds`로 먼저 대조합니다. 여백을 바꿀 때만 `-- --write`를 붙입니다. |
| [분리 재료와 썸네일 정보](effects/material-parts/generated/) | [재료 조사 절차](../docs/material-audit/README.md)에 따라 `npm run extract:materials`로 갱신합니다. [분리 검증](../tests/material-parts.test.mjs)과 [재료 도서관 검사](../tests/material-library.test.mjs)로 확인합니다. |
| [모듈 조립의 부품과 그리기](effects/assembly/generated/kit.js) | [시범판의 부품](../tools/assembly-kit/kit/)을 바꾸면 `node tools/pack-assembly-kit.mjs`로 다시 묶고 `--check`로 대조합니다. 레이어와 잇는 코드는 [model.js](effects/assembly/model.js)입니다. [검사](../tests/assembly-studio.test.mjs) |
| [단독으로 쓰는 분리 재료](effects/kit-materials.js) | 그림은 [material.js](effects/assembly/material.js), 공용으로 더한 재료는 [shared.js](../tools/shared-materials/shared.js)와 [lights.js](../tools/shared-materials/lights.js), [water.js](../tools/shared-materials/water.js), [volt.js](../tools/shared-materials/volt.js), [ice.js](../tools/shared-materials/ice.js), [earth.js](../tools/shared-materials/earth.js), [drift.js](../tools/shared-materials/drift.js), [loot.js](../tools/shared-materials/loot.js), [glyph.js](../tools/shared-materials/glyph.js), [beam.js](../tools/shared-materials/beam.js), [blade.js](../tools/shared-materials/blade.js), [blow.js](../tools/shared-materials/blow.js), [dust.js](../tools/shared-materials/dust.js), [fume.js](../tools/shared-materials/fume.js), [flames.js](../tools/shared-materials/flames.js), [rock.js](../tools/shared-materials/rock.js), [firework.js](../tools/shared-materials/firework.js), [billow.js](../tools/shared-materials/billow.js)에 있습니다. 바꾸면 `node tools/pack-assembly-kit.mjs`, `node tools/measure-kit-materials.mjs`, `node tools/build-library-thumbnails.mjs`, `node tools/shared-materials/examples.mjs`를 차례로 실행하고 각각 `--check`로 대조합니다. [고른 기준](../docs/SHARED-MATERIALS.md) · [검사](../tests/kit-materials.test.mjs) |
| [게임용 ZIP에 포함되는 코드](../studio/export/export-runtime.js) | `core/event-runtime.js`나 `adapters/ferrum*.js`를 바꾸면 `npm run sync:exports`를 실행합니다. `node --test tests/delivery.test.mjs`로 내보낸 코드와 원본을 대조합니다. |
