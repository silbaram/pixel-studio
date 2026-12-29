# Pixel VFX Studio 화면 경로

프로젝트 루트에서 `npm run dev`를 실행하고 [홈](../index.html)을 엽니다. 각 화면의 JavaScript와 스타일은 [Studio 화면 안내](../studio/README.md)에서 찾을 수 있습니다.

| 홈에서 여는 위치 | 화면 |
| --- | --- |
| [기본 메뉴](../studio/navigation.js) | [VFX 제작](easy.html?layers=1) · [내 VFX](shelf.html) · [스킬 제작](easy.html) · [내 스킬](skills.html) · [전투 테스트](combat.html) |
| 효과 예제 | [완성 효과](easy.html?layers=1&browse=effects) · [개별 재료](easy.html?layers=1&browse=materials) |
| 도구 및 도움말 → 고급 도구 | [파티클 작업실](particles.html) · [고급 효과 편집기](advanced.html) · [재료 묶음 편집기](materials.html) · [스킬 레시피](recipe.html) · [뼈대 편집기](skeleton.html) |
| 도구 및 도움말 → 도움말과 예제 | [첫 효과 만들기 · 얼음 기둥](advanced.html?lesson=ice) · [구성요소 안내](components.html) |
| 도구 및 도움말 → 기존 작업 열기 | [안내형 조립기](guided.html) · [이전 작업 복구](../docs/QUICK-START-KO.html#restore) |

## 주소를 바꿀 때 확인할 점

- `easy.html?layers=1`과 `easy.html`은 하나의 HTML에서 여는 두 작업실입니다. VFX와 스킬은 편집 중인 작업을 각각 저장합니다.
- `shelf.html`과 `skills.html`은 [보관함 코드](../studio/easy/shelf.js)를 공유합니다. 내 VFX에서는 효과를 스킬에 넣고, 내 스킬에서는 보관한 스킬을 전투 테스트로 보낼 수 있습니다.
- [로컬 서버](../tools/serve.mjs)는 이전 루트 주소 6개(`advanced.html`, `components.html`, `easy.html`, `guided.html`, `particles.html`, `recipe.html`)를 같은 이름의 `/pages/` 주소로 연결합니다. 쿼리도 유지하므로 예전 즐겨찾기를 확인할 때는 서버에서 엽니다.

주소와 파일 연결은 `node --test tests/easy-authoring.test.mjs`, 화면 이동과 너비별 배치는 `node qa/run-browser.mjs navigation workspaces`로 확인합니다. [브라우저 검사 준비](../qa/README.md)
