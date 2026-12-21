# Pixel VFX Studio 검사 안내

[브라우저 준비와 캡처](UI-QA.md) · [전체 실행 명령](../package.json) · [프로젝트 문서](../docs/README.md) · [버전별 검증 기록](../plans/completed/README.md)

저장소 루트에서 Node.js 20 이상으로 실행합니다. 브라우저 검사에는 Python 3.10 이상과 Playwright도 필요합니다.

## 검사 선택

| 확인할 내용 | 실행 명령 |
| --- | --- |
| HTML 식별자와 UI 연결 빠른 검사 | `node qa/ui-static-check.mjs` |
| [코어 회귀 검사](../tests/) 전체 | `npm test` |
| 편집·이벤트·내보내기·파티클 UI 모델 | `npm run test:ui` |
| 브라우저 검사 이름과 배포 검사 포함 여부 | `node qa/run-browser.mjs --list` |
| 게임용 ZIP 저장과 다시 열기 | `npm run test:game:browser` |
| 재료 도서관과 무대·변형 | `npm run test:materials:browser` |
| [A 화풍 35종](../docs/design-system/catalog.html)과 나란히 비교 | `npm run test:design:browser` |
| 전투 통합 1·2·3차 | `node qa/run-browser.mjs a-combat-lab a-combat-pair a-combat-third` |
| 배포 전 브라우저 검사만 | `npm run test:release:browser` |
| 코어 → UI 모델 → 배포 전 브라우저 검사 | `npm run test:release` |

`--list`는 브라우저 설치 없이 실행할 수 있습니다. `*-browser.py`에서 접미사를 뺀 이름을 하나 이상 지정하면 입력한 순서대로 실행합니다. 예를 들어 `node qa/run-browser.mjs a-catalog studio-upgrade`로 두 검사를 묶을 수 있습니다. 배포 검사는 [실행기](run-browser.mjs)의 `release` 목록만 사용합니다.

## 별도 준비가 필요한 검사

- 재료 품질 보고서는 `npm run audit:quality`로 만든 뒤 `node qa/run-browser.mjs material-quality`로 오프라인 동작을 확인합니다.
- Godot 연동은 `node qa/run-browser.mjs engine-kit`으로 내보낸 뒤 Godot이 설치된 환경에서 `node qa/check-godot.mjs`로 확인합니다.
- 전투 화면 부하를 측정하려면 `python -B qa/a-combat-third-browser.py --timing`을 실행합니다. [측정 조건과 해석](../docs/design-system/COMBAT-3.md)을 함께 확인합니다.

## 기준 자료와 생성 결과

| 위치 | 용도와 관리 방법 |
| --- | --- |
| [fixtures/upgrade/](fixtures/upgrade/README.md) | 이전 버전 JSON·ZIP과 비교값입니다. `studio-upgrade` 일반 검사는 이 자료를 읽습니다. `--capture`는 기준 자료를 다시 만들 때만 사용합니다. |
| [a-combat-baseline.json](a-combat-baseline.json) · [a-combat-pair-baseline.json](a-combat-pair-baseline.json) | 작화와 합성 결과의 회귀 비교값입니다. 같은 이름의 `.mjs`를 옵션 없이 Node로 실행해 대조합니다. |
| `qa/.browser-tools/` | 운영체제와 Python 버전별 로컬 설치 도구입니다. 다른 환경에서 다시 설치할 수 있습니다. |
| `artifacts/` | 생성 결과를 모읍니다. UI 캡처는 `capture-ui/`, 내보내기 검사는 `ui-event-kit.zip`과 `ui-export-fixture/`에 저장합니다. |
