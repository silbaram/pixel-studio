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
| A 화풍 기준작과 공통 원칙 | `node --test tests/a-catalog.test.mjs tests/a-design-system.test.mjs` |
| 전투 통합 연구 | `node --test --test-concurrency=2 tests/a-combat-lab.test.mjs tests/a-combat-pair.test.mjs tests/a-combat-third.test.mjs` |

## 파일 찾기

파일 이름을 누르면 검사 코드가 열립니다. `*`는 같은 이름으로 시작하는 파일 묶음입니다. 예를 들어 `a-combat-*`에는 [1차](a-combat-lab.test.mjs)·[2차](a-combat-pair.test.mjs)·[3차](a-combat-third.test.mjs)가 있습니다.

| 분야 | 파일 이름 |
| --- | --- |
| 렌더링·애니메이션 | [`runtime`](runtime.test.mjs), [`worker`](worker.test.mjs), [`animation`](animation.test.mjs), [`composition`](composition.test.mjs), [`frame-source`](frame-source.test.mjs), [`render-bounds`](render-bounds.test.mjs), [`pixel-style`](pixel-style.test.mjs), [`beam`](beam.test.mjs) |
| 이벤트·접촉·레시피 | [`events`](events.test.mjs), [`contact`](contact.test.mjs), [`recipe`](recipe.test.mjs), [`recipe-cues`](recipe-cues.test.mjs) |
| 제작·레이어·라이브러리 | [`easy-authoring`](easy-authoring.test.mjs), [`preview-clock`](preview-clock.test.mjs), [`guided-authoring`](guided-authoring.test.mjs), `layer-*`, [`preset-library`](preset-library.test.mjs), [`skill-library`](skill-library.test.mjs), [`vfx-library`](vfx-library.test.mjs), [`favorites`](favorites.test.mjs), [`component-taxonomy`](component-taxonomy.test.mjs), [`studio14`](studio14.test.mjs) |
| 무대·파티클·뼈대 | `stage-*`, `particle-*`, [`skeleton`](skeleton.test.mjs) |
| 명령행·후보 검토·배포 | [`agent-cli`](agent-cli.test.mjs), [`candidate`](candidate.test.mjs), [`delivery`](delivery.test.mjs), [`compatibility`](compatibility.test.mjs), [`sheet-size`](sheet-size.test.mjs) |
| 재료 원본·조합·품질 | `material-*`, [`ground-smoke`](ground-smoke.test.mjs), [`upstream-options`](upstream-options.test.mjs), `ground-ring*`, [`contour-quality`](contour-quality.test.mjs), [`line-repairs`](line-repairs.test.mjs), [`element-quality`](element-quality.test.mjs), [`fire-quality`](fire-quality.test.mjs), [`fireball-bounds`](fireball-bounds.test.mjs), [`version-lists`](version-lists.test.mjs), [`later-bundles-approved`](later-bundles-approved.test.mjs), [`comparison-words`](comparison-words.test.mjs), [`firework-haze`](firework-haze.test.mjs), [`fire-batch-3`](fire-batch-3.test.mjs), [`jet-tip`](jet-tip.test.mjs), [`bolt-batch-1`](bolt-batch-1.test.mjs), [`bolt-batch-1-lit`](bolt-batch-1-lit.test.mjs), [`bolt-batch-1-light`](bolt-batch-1-light.test.mjs), [`bolts-approved`](bolts-approved.test.mjs), [`charge-bolts`](charge-bolts.test.mjs), [`charge-bolts-look`](charge-bolts-look.test.mjs), [`bolt-batch-2`](bolt-batch-2.test.mjs), [`bolt-batch-2-look`](bolt-batch-2-look.test.mjs), [`sparks-approved`](sparks-approved.test.mjs), [`plasma-approved`](plasma-approved.test.mjs), [`ice-approved`](ice-approved.test.mjs), [`ice-second-approved`](ice-second-approved.test.mjs), [`picks-approved`](picks-approved.test.mjs), [`four-approved`](four-approved.test.mjs), [`ice-batch-2`](ice-batch-2.test.mjs), [`ice-batch-2-look`](ice-batch-2-look.test.mjs), [`water-batch-1`](water-batch-1.test.mjs), [`water-batch-1-look`](water-batch-1-look.test.mjs), [`wind-batch-1`](wind-batch-1.test.mjs), [`wind-batch-1-look`](wind-batch-1-look.test.mjs), [`earth-batch-1`](earth-batch-1.test.mjs), [`earth-batch-1-look`](earth-batch-1-look.test.mjs), [`magic-batch-1`](magic-batch-1.test.mjs), [`magic-batch-1-look`](magic-batch-1-look.test.mjs), [`energy-batch-1`](energy-batch-1.test.mjs), [`energy-batch-1-look`](energy-batch-1-look.test.mjs), [`second-batch-1`](second-batch-1.test.mjs), [`second-batch-1-look`](second-batch-1-look.test.mjs), [`plasma-arcs`](plasma-arcs.test.mjs), [`plasma-arcs-look`](plasma-arcs-look.test.mjs), [`ice-batch-1`](ice-batch-1.test.mjs), [`ice-batch-1-look`](ice-batch-1-look.test.mjs), [`ice-second`](ice-second.test.mjs), [`ice-second-look`](ice-second-look.test.mjs), [`big-explosion-work`](big-explosion-work.test.mjs), [`cloud-explosion-work`](cloud-explosion-work.test.mjs), [`big-explosion-speed`](big-explosion-speed.test.mjs) |
| 재질 분석과 비교 | [`electric-study`](electric-study.test.mjs), [`lightning-strike`](lightning-strike.test.mjs), [`ice-analysis`](ice-analysis.test.mjs), [`fire-study`](fire-study.test.mjs), [`fire-burst`](fire-burst.test.mjs), [`smoke-analysis`](smoke-analysis.test.mjs), [`smoke-comparison`](smoke-comparison.test.mjs) |
| 화풍·판별 연구 | `style-*`, [`research-trials`](research-trials.test.mjs), `round4*`, [`round5`](round5.test.mjs) |
| A 화풍 공통 기준과 연구 | [`a-catalog`](a-catalog.test.mjs), [`a-design-system`](a-design-system.test.mjs), [`a-rules`](a-rules.test.mjs), [`a-materials`](a-materials.test.mjs), [`a-creation`](a-creation.test.mjs), [`a-composition`](a-composition.test.mjs), [`a-contrast`](a-contrast.test.mjs), [`a-checks`](a-checks.test.mjs), [`a-trials`](a-trials.test.mjs) |
| A 화풍 번개·얼음·불·연기 | `a-electric-*`, `a-ice-*`, `a-orb*`, `a-fire-*`, `a-smoke-*` |
| A 화풍 투사체 | `a-projectile*` |
| 전투 통합 연구 | `a-combat-*` |
| 재료 분리와 조립 시범 | [`assembly-kit`](assembly-kit.test.mjs), [`assembly-kit-parts`](assembly-kit-parts.test.mjs) |
| 단독으로 쓰는 분리 재료, 공용 재료, 라이브러리 목록 | [`kit-materials`](kit-materials.test.mjs), [재료 카드와 모양](material-cards.test.mjs) |
| 다시 그린 기본 재료 12종과 이전 그림의 보존 | [`basic-materials`](basic-materials.test.mjs) |
| 정식 편집기의 재료·모듈 편집 | [`assembly-studio`](assembly-studio.test.mjs), [`assembly-studio-frames`](assembly-studio-frames.test.mjs), [긴 조립의 시트](assembly-sheets.test.mjs) |

## 기준 자료와 임시 파일

- [v0.14 ZIP 3개](fixtures/v0.14/README.md)는 [호환성 검사](compatibility.test.mjs)에서 현재 버전의 재출력과 비교하는 원본입니다. 브라우저의 1.1·1.2 호환성 자료는 [QA 폴더](../qa/fixtures/upgrade/README.md)에 있습니다.
- [PNG 읽기 도우미](png-fixture.mjs)는 명령행·후보 검토·배포·호환성 검사에서 픽셀을 대조할 때 함께 사용합니다.
- 새 검사 파일은 이 폴더 바로 아래에 둡니다. 임시 출력은 `mkdtemp`로 실행마다 분리하고 `t.after` 또는 `after`에 정리를 등록합니다.
