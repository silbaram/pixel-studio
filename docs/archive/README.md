# 이전 자료 보관함

[문서 홈](../README.md) · [현재 A 화풍](../design-system/README.md) · [현재 재질 연구](../material-research/README.md)

| 자료 | 확인할 내용 | 바로가기 |
| --- | --- | --- |
| [재료 품질](quality/README.md) | 원본 1,890개 측정, 선과 외곽 보정, 재료 전환 판단 | [원본](quality/Original.csv) · [검토](quality/REVIEW.csv) · [전환](quality/CONVERSION.csv) |
| [이전 디자인 시스템](design-system/README.md) | 1.8.0의 네 화풍 시안과 움직임 비교 | [시안 재생과 비교](design-system/targets.html#overview) · [측정표](design-system/BASELINE.csv) |
| [A 화풍 비교 이력](a-style/README.md) | 기준작 35종을 고르기까지의 1·2·3차 비교와 측정값, 표현 후보와 A-5·A-6 점검 | [불](a-style/FIRE.md) · [연기](a-style/SMOKE.md) · [번개](a-style/LIGHTNING.md) · [얼음](a-style/ICE.md) · [표현 후보와 A-5·A-6](a-style/STUDIES.md) |
| [재질별 실험과 판별](material-research/README.md) | 전기·불·얼음·연기 비교 과정과 응답, 불 폭발 시안 | [12개 가설](material-research/hypotheses/README.md) · [5-4 판별](material-research/ROUND5.md) · [불 폭발](material-research/FIRE-BURST.md) |

당시의 명칭·측정값·비교 조건을 보존한다. [원본 낙뢰](../material-research/LIGHTNING-STRIKE.md)는 A 화풍의 출발점이다. 현재는 [기준작 35종](../design-system/catalog.html)과 [전투 공통 규칙](../combat-research/index.html#combat)을 참고한다. [외부 판별과 후속 검토](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/pending/README.md)는 당시 계획에 남겼다. 현재 개발 범위는 [남은 개발 항목](../README.md#남은-개발-항목)에서 확인한다.

## 버전별 설계와 검증

초기 문서는 기존 링크를 유지하기 위해 원래 경로에 둔다.

| 당시 버전 | 기록 |
| --- | --- |
| v0.2~v0.5 | [이벤트·키프레임·스킬 검증](../VALIDATION.md) · [v0.5 검사 결과와 한계](../VALIDATION-V05.md) |
| v0.12 | [파티클 프리셋 분류 조사](../PARTICLE-CATALOG-AUDIT-v0.12.md) |
| v0.13 | [구성요소 8종과 필터 개편](../V013-COMPONENTS.md) |
| v0.14 | [효과 선택과 부품 편집 설계](../V014-PICKER.md) · [출력 호환성 기준](../../tests/fixtures/v0.14/README.md) |
| 1.1.0~1.9.0 | [버전별 완료 기록](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/completed/README.md) · [당시 보류한 연구와 제품 적용](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/pending/README.md) |

## 자동 검사에서 사용하는 파일

- `quality/`의 CSV는 품질·재료 전환·재질 분류 검사에서 읽는다. 재료 전환 화면에서도 같은 전환표를 내려받는다.
- `design-system/`의 측정표와 이미지 시트는 이전 그림과 비교 화면을 재현하는 데 사용한다.
- `material-research/`의 추가 판독 기록은 재료 ID와 대표 프레임 대조에 사용한다.

보관함을 정리할 때는 문서 링크와 함께 `tools/`, `tests/`, `qa/`의 참조 경로도 확인한다.
