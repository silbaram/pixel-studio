# Node 회귀 검사

[브라우저·UI 검사](../qa/README.md) · [A 화풍 카탈로그](../docs/design-system/catalog.html) · [호환성 기준 자료](fixtures/v0.14/README.md)

저장소 루트에서 Node.js 20 이상으로 실행합니다. [전체 검사 실행기](../tools/test-core.mjs)는 `tests/` 바로 아래의 `*.test.mjs`를 이름순으로 찾아 최대 두 파일씩 실행합니다.

| 확인할 내용 | 명령 |
| --- | --- |
| 전체 회귀 검사 | `npm test` |
| 이전 버전 ZIP을 다시 열고 내보내기 | `node --test tests/compatibility.test.mjs` |
| 후보 검토와 배포 파일 | `node --test tests/candidate.test.mjs tests/delivery.test.mjs` |
| 재료 도서관과 변형 | `npm run test:materials` |
| 파티클 제작과 가져오기 | `npm run test:particles` |
| A 화풍 기준작과 전투 통합 | `node --test --test-concurrency=2 tests/a-catalog.test.mjs tests/a-combat-lab.test.mjs tests/a-combat-pair.test.mjs tests/a-combat-third.test.mjs` |

## 파일 찾기

파일 이름을 누르면 검사 코드가 열립니다. `*`는 같은 이름으로 시작하는 파일 묶음입니다. 예를 들어 `a-combat-*`에는 [1차](a-combat-lab.test.mjs)·[2차](a-combat-pair.test.mjs)·[3차](a-combat-third.test.mjs)가 있습니다.

| 분야 | 파일 이름 |
| --- | --- |
| 렌더링·애니메이션 | [`runtime`](runtime.test.mjs), [`worker`](worker.test.mjs), [`animation`](animation.test.mjs), [`composition`](composition.test.mjs), [`frame-source`](frame-source.test.mjs), [`render-bounds`](render-bounds.test.mjs), [`pixel-style`](pixel-style.test.mjs), [`beam`](beam.test.mjs) |
| 이벤트·접촉·레시피 | [`events`](events.test.mjs), [`contact`](contact.test.mjs), [`recipe`](recipe.test.mjs), [`recipe-cues`](recipe-cues.test.mjs) |
| 제작·레이어·라이브러리 | [`easy-authoring`](easy-authoring.test.mjs), [`guided-authoring`](guided-authoring.test.mjs), `layer-*`, [`preset-library`](preset-library.test.mjs), [`skill-library`](skill-library.test.mjs), [`vfx-library`](vfx-library.test.mjs), [`component-taxonomy`](component-taxonomy.test.mjs), [`studio14`](studio14.test.mjs) |
| 무대·파티클·뼈대 | `stage-*`, `particle-*`, [`skeleton`](skeleton.test.mjs) |
| 명령행·후보 검토·배포 | [`agent-cli`](agent-cli.test.mjs), [`candidate`](candidate.test.mjs), [`delivery`](delivery.test.mjs), [`compatibility`](compatibility.test.mjs) |
| 재료 원본·조합·품질 | `material-*`, [`upstream-options`](upstream-options.test.mjs), `ground-ring*`, [`contour-quality`](contour-quality.test.mjs), [`line-repairs`](line-repairs.test.mjs), [`element-quality`](element-quality.test.mjs), [`fire-quality`](fire-quality.test.mjs), [`fireball-bounds`](fireball-bounds.test.mjs) |
| 재질 분석과 비교 | [`electric-study`](electric-study.test.mjs), [`lightning-strike`](lightning-strike.test.mjs), [`ice-analysis`](ice-analysis.test.mjs), [`fire-study`](fire-study.test.mjs), [`fire-burst`](fire-burst.test.mjs), [`smoke-analysis`](smoke-analysis.test.mjs), [`smoke-comparison`](smoke-comparison.test.mjs) |
| 화풍·판별 연구 | `style-*`, [`research-trials`](research-trials.test.mjs), `round4*`, [`round5`](round5.test.mjs) |
| A 화풍 공통 기준과 연구 | [`a-catalog`](a-catalog.test.mjs), [`a-design-system`](a-design-system.test.mjs), [`a-rules`](a-rules.test.mjs), [`a-materials`](a-materials.test.mjs), [`a-creation`](a-creation.test.mjs), [`a-composition`](a-composition.test.mjs), [`a-contrast`](a-contrast.test.mjs), [`a-checks`](a-checks.test.mjs), [`a-trials`](a-trials.test.mjs) |
| A 화풍 번개·얼음·불·연기 | `a-electric-*`, `a-ice-*`, `a-orb*`, `a-fire-*`, `a-smoke-*` |
| A 화풍 투사체·전투 통합 | `a-projectile*`, `a-combat-*` |

## 기준 자료와 임시 파일

- [v0.14 ZIP 3개](fixtures/v0.14/README.md)는 [호환성 검사](compatibility.test.mjs)에서 현재 버전의 재출력과 비교하는 원본입니다. 브라우저의 1.1·1.2 호환성 자료는 [QA 폴더](../qa/fixtures/upgrade/README.md)에 있습니다.
- [PNG 읽기 도우미](png-fixture.mjs)는 명령행·후보 검토·배포·호환성 검사에서 픽셀을 대조할 때 함께 사용합니다.
- 새 검사 파일은 이 폴더 바로 아래에 둡니다. 임시 출력은 `mkdtemp`로 실행마다 분리하고 `t.after` 또는 `after`에 정리를 등록합니다.
