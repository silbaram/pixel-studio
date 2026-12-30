# Pixel VFX Studio 화면 안내

[프로젝트 문서](../docs/README.md) · [렌더링과 데이터](../src/README.md) · [개발 도구](../tools/README.md) · [브라우저 검사](../qa/README.md)

프로젝트 루트에서 `npm run dev`를 실행한 뒤 홈에서 작업할 화면을 엽니다. 화면 구조는 각 HTML에서, 편집 동작과 미리보기는 아래 진입 파일에서 찾을 수 있습니다.

## 화면별 시작점

| 화면 | 진입 파일과 관련 코드 |
| --- | --- |
| [홈](../index.html) | [시작과 최근 작업](home-start.js) · [미리보기](home-scene.js) · [프로젝트 패널](project-ui.js) |
| [VFX 제작](../pages/easy.html?layers=1) · [스킬 제작](../pages/easy.html) | [공통 편집기](easy/easy-editor.js) · [레이어 작업실](easy/layer-workspace.js) · [AI로 만들기](ai/ai-maker.js) · [스킬 편집](easy/skill-editor.js) · [완성 효과와 개별 재료 목록](easy/library-browser.js) · [모양 검색 창](easy/shape-chooser.js) · [목록에 나오는 것](materials/library-items.js) · [재료 카드와 그 안의 모양](materials/material-cards.js) · [다른 이름](materials/search-words.js) · [재료·모듈 편집 창](easy/assembly-editor.js) · [시트 저장 방법 묻기](easy/sheet-choice.js) |
| [내 VFX](../pages/shelf.html) · [내 스킬](../pages/skills.html) | [공통 보관함](easy/shelf.js) · [VFX 목록](easy/vfx-library.js) · [스킬 목록](easy/skill-library.js) |
| [재료 묶음 편집기](../pages/materials.html) | [화면 초기화](materials/main.js) · [탐색](materials/browse.js) · [저장](materials/storage.js) · [편집기 전달](materials/transfer.js) |
| [파티클 작업실](../pages/particles.html) | [편집기](particles/particles-editor.js) · [파티클 모델](particles/particles-model.js) |
| [뼈대 편집기](../pages/skeleton.html) | [뼈대 편집](skeleton/skeleton-editor.js) |
| [안내형 조립기](../pages/guided.html) | [조립기](guided/guided-editor.js) · [파일 열기](guided/open-guided-file.js) |
| [스킬 레시피](../pages/recipe.html) | [레시피 편집](recipe/recipe-editor.js) |
| [고급 효과 편집기](../pages/advanced.html) | [화면 초기화](advanced/main.js) · [타임라인](advanced/timeline.js) · [애니메이션](advanced/animation-editor.js) |
| [구성요소 안내](../pages/components.html) | [목록](components/components-page.js) · [분류](components/component-taxonomy.js) |
| [전투 테스트](../pages/combat.html) | [전투 화면](combat/game.js) · [조작](combat/stage-controller.js) · [재생](combat/stage-playback.js) |

## 여러 화면이 공유하는 코드

- [탐색 메뉴](navigation.js)와 [메뉴 스타일](navigation.css), [작업 공간 스타일](workspace.css)은 여러 편집기에서 사용합니다.
- [프로젝트](project.js) · [문서 자동 저장](document-autosave.js) · [편집기 간 전달](easy/stage-transfer.js)을 구분합니다. [파티클의 기존 전달 경로](particles/stage-transfer.js)는 같은 함수를 다시 내보내 이전 경로를 지원합니다.
- 내보내기는 [편집 가능한 원본](export/editable-source.js), [패키지 구성](export/export-package.js), [엔진 키트](export/engine-kit.js), [게임용 묶음](export/ready-package.js)에서 살펴봅니다.

## 이미지와 배포용 사본

| 파일 | 사용처와 갱신 방법 |
| --- | --- |
| [썸네일](thumbnails/)의 효과 ID별 PNG · [미리보기 시점](easy/preview-times.js) | [효과 목록](../src/core/guided-authoring.js)의 ID로 이미지 경로를 만듭니다. `npm run thumbnails:easy`로 함께 갱신합니다. |
| `thumbnails/material-parts*.png` | 재료 여러 개를 한 장에 담습니다. [프레임 정보](../src/effects/material-parts/generated/frames.js)와 함께 사용하므로 [재료 조사 절차](../docs/material-audit/README.md)에 따라 갱신합니다. |
| [전투 이미지와 JSON](combat/assets/) | [전투 예제 생성 도구](../tools/build-combat-assets.mjs)로 이미지와 좌표 정보를 함께 만듭니다. |
| [캐릭터 가이드](particles/character-guide.png) | 파티클 작업실, 전투 테스트, 게임용 묶음의 미리보기에서 공유합니다. |
| [런타임](export/export-runtime.js) · [라이선스](export/licenses.js) | `npm run sync:exports`로 동기화합니다. [오프라인 안내서](export/export-docs.js)는 별도로 [문서 원본](../docs/)과 대조합니다. |

화면 연결은 `node qa/ui-static-check.mjs`, 편집과 전달은 `node qa/test-easy-ui.mjs`와 `node qa/test-easy-ui.mjs --stage-graph`로 확인합니다. 실제 브라우저 검사는 [QA 안내](../qa/README.md)에서 작업에 맞게 선택합니다.
