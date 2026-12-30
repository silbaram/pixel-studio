# Pixel VFX Studio 도구

[프로젝트 문서](../docs/README.md) · [Node 회귀 검사](../tests/README.md) · [브라우저 검사](../qa/README.md) · [전체 실행 명령](../package.json)

저장소 루트에서 Node.js 20 이상으로 실행합니다. 비교 화면은 `npm run dev`가 출력한 주소에서 `/tools/` 뒤에 아래 경로를 붙여 엽니다. 예를 들어 재료 비교는 `/tools/material-controls/index.html`입니다.

## 자주 쓰는 명령

| 목적 | 명령 | 확인할 곳 |
| --- | --- | --- |
| 로컬 서버 시작 | `npm run dev` | [시작 설정](start.cjs) · [서버](serve.mjs) · [AI 모델 연결](ai/route.mjs) |
| 효과 검색 | `node tools/render.mjs --search "얼음 기둥"` | [검색 조건](effect-search.mjs) |
| 프리셋 설정 확인 | `node tools/render.mjs --preset ice-pillar-burst --describe` | [렌더링 CLI](render.mjs) |
| 회귀 검사 | `npm test` | [검사 실행기](test-core.mjs) |
| 기본 효과 검사와 보고서 | `npm run check` | `artifacts/qa-report.json` |
| 디자인·재질 조사표 대조 | `npm run audit:design` · `npm run audit:research` | [디자인 기준](audit-design-system.mjs) · [재질 분류](audit-material-research.mjs) |
| 지면 연막의 시드 1~1000 경계 | `node tools/audit-ground-smoke.mjs` · `--controls` | [검증 기록](../docs/design-system/GROUND-SMOKE.md) |
| 분리 재료 전환표 대조 | `npm run audit:conversion -- --check` | [전환표](material-conversion/index.html) |
| 화풍별 렌더링 시간과 대표 그림 대조 | `node tools/style-lab/measure.mjs` · `node tools/style-scenes/report.mjs` | [시간 측정](style-lab/measure.mjs) · [대표 장면](style-scenes/report.mjs) |

## 비교 화면

| 살펴볼 내용 | 화면과 자료 |
| --- | --- |
| 현재 A 화풍 | [기준작 35종](../docs/design-system/catalog.html) · [작화 원칙](../docs/design-system/COMMON.md) |
| 전투 통합 연구 | [연구 홈](../docs/combat-research/index.html) · [2·3차 비교](../docs/combat-research/combat-third.html) |
| 제작용 재료 | [기본 재료](material-controls/index.html) · [지면 고리](ground-rings/index.html) · [연기](smoke/index.html) · [지면 연막 이식](smoke/ground.html) |
| 재료 분리와 조립 | [시범판](assembly-kit/index.html) · [쓰는 법](assembly-kit/README.md) · [정식 편집기용 묶기](pack-assembly-kit.mjs) |
| 기본 재료 12종과 한 목록 | [전후 비교](basic-materials/index.html) · [이전 카드 대응표](basic-materials/index.html?view=cards) · [대응표 저장](basic-materials/report.mjs) · [기준](../docs/BASIC-MATERIALS.md) |
| 분리 재료와 공용 재료 | [고른 기준과 예시](../docs/SHARED-MATERIALS.md) · [더한 재료](shared-materials/shared.js) · [예시 만들기](shared-materials/examples.mjs) · [크기 재기](measure-kit-materials.mjs) · [카드 그림](build-library-thumbnails.mjs) |
| 원본과 레이어 | [재료 조사](../docs/material-audit/README.md) · [재질별 원본](material-research/index.html) · [낙뢰](electric-study/strike.html) · [얼음 가시](material-research/ice.html) · [연막](material-research/smoke.html) |
| 화풍과 움직임 | [화풍·원소](style-lab/index.html) · [대표 효과](style-scenes/index.html) · [낙뢰 움직임](electric-study/index.html) · [불·얼음·연기](material-research/motion.html) |
| 재질과 형태 | [조합](material-research/combinations/index.html) · [재질 단서](material-research/combinations/compare.html) · [불 구체와 폭발](material-research/combinations/fire.html) |
| 이전 판별 실험 | [2단계](material-research/blind-v1.html) · [3단계](material-research/blind.html) · [4단계](material-research/blind.html?study=4c) · [5-4](material-research/combinations/blind.html) · [저장 결과 집계](material-research/combinations/collect.mjs) |

## 생성 결과

| 작업 | 기본 저장 위치 |
| --- | --- |
| [렌더링](render.mjs) · [수정 전후 비교](compare-effects.mjs) · [후보 검토](review-candidate.mjs) | `artifacts/<효과 ID>/` · `artifacts/comparisons/` · `artifacts/candidates/` |
| `npm run render:event-kit` · `npm run render:events` | `artifacts/event-kit/` · `artifacts/event-lifecycle/` |
| `npm run render:recipes` · `npm run render:authoring` | `artifacts/skill-recipes/` · `artifacts/authoring-v05/` |
| [파이어볼 기준 그림](render-design-fireball.mjs) · [파티클 미리보기](render-particle-showcase.mjs) | `artifacts/design-system/fireball.png` · `artifacts/particle-preview/` |
| `npm run audit:quality` · `npm run audit:bounds` | `artifacts/material-quality/` · `artifacts/render-bounds/` |
| `npm run review:fire` · `npm run review:elements` · `npm run review:contours` | `artifacts/material-quality/` 아래 각각 `fire/`, `elements/`, `touchups/` |

[품질 화면](material-quality/viewer.html)과 [윤곽 화면](material-quality/contours.html)은 보고서 생성용 템플릿입니다. 실제 결과는 해당 명령으로 생성한 폴더의 `index.html`에서 확인합니다.

## 기준 자료나 소스를 갱신하는 도구

- **조사표와 기준 그림** — `audit:design`, `audit:research`, `audit:bounds`의 `--write`는 기준 자료를 갱신합니다. `audit:conversion`은 `--check`를 생략하면 CSV와 [화면 데이터](material-conversion/results.js)를 다시 씁니다. [대표 장면 대조](style-scenes/report.mjs)는 `--write`로 기준 그림을 바꿉니다.
- **재료 분리** — `npm run audit:materials`는 [후보 목록](material-audit/candidates.txt)과 [역할 분류](material-audit/roles.txt)를 읽어 문서와 보고서를 갱신합니다. `npm run extract:materials`는 소스·썸네일·검증 데이터를 갱신합니다. [재료 조사 절차](../docs/material-audit/README.md)를 먼저 확인합니다.
- **편집기 자산** — [전투 예제](build-combat-assets.mjs), [효과 썸네일](build-easy-thumbnails.mjs), [파티클 자료](harvest-particle-lab.mjs), [내보내기 런타임](sync-export-runtime.mjs)은 각각 `studio/` 또는 `src/`를 갱신합니다.
- **원본 연결** — [번들 생성](build-upstream-options.mjs)과 [순차 검증](verify-upstream-sequential.mjs)은 `src/effects/`를 갱신합니다. 순차 검증은 통과한 원본을 [연결 목록](upstream-approved.json)에 반영합니다. 해시 목록과 검증 기록은 `artifacts/research/`에 저장합니다. 재개할 때는 이곳의 `effect-status.json`을 먼저 읽고, 없으면 이전 `research/effect-status.json`을 읽습니다.

## 배포

`npm run release:pack`은 지정한 Git 커밋에서 소스 ZIP과 체크섬을 만들어 `artifacts/releases/<커밋>/`에 저장합니다. 기본 커밋은 `HEAD`입니다. [소스 ZIP 생성](release.mjs) · [Windows 패키지 생성](package-windows.py) · [소스 검증](../qa/verify-release.py) · [Windows 검증](../qa/verify-windows.py)
