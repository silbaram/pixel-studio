# Pixel VFX Studio 개발계획

**현재 · [1.10.0 기존 VFX 재료의 품질을 고르게 높이기](1.10.0.md)** · 연구에서 고른 기준작을 목표로 기존 재료의 약한 부분을 찾아 고친다. [지면 연막](TASKS.md#3단계-결과)을 연기의 새 모양으로 채택했고, 약한 재료를 하나씩 고치고 있다. [구형 번개, 서리 파동, 뭉게연기, 화염 기둥, 화염 분사, 지면 폭발, 연막](TASKS.md#4단계-결과)의 개선판 7종은 직접 고르는 버전으로 확정했다. 이어서 [연기와 불의 새 그림](TASKS.md#연기와-불의-확정)도 확정했다. 모두 기본값은 원본이다.

| 찾는 내용 | 문서 |
| --- | --- |
| 지금 할 일 | [진행 상황](TASKS.md) |
| 미완료와 보류 | [전체 목록](pending/README.md) · [재질 연구의 남은 단계](pending/1.9.0.md) · [전투 통합 3차](pending/README.md#전투-통합-3차-검토) |
| 완료한 설계와 검증 | [버전별 목록](completed/README.md) · [1.9.0 재질 연구](completed/v1.9.0/README.md) · [35종 선정 과정](completed/v1.9.0/TASKS.md#기준작-통합과-보완) |
| 연구 검토 문답 | [디자인 시스템 방향](qna/2026-12-17-design-system-a.md) · [원본 연막](qna/2026-12-18-smoke-analysis.md) · [얼음 가시](qna/2026-12-18-ice-spikes-analysis.md) · [A-5 연막 실험](qna/2026-12-18-smoke-a5-review.md) |

## 폴더 구성

- **`plans/`**　현재 버전의 개발계획과 진행 상황만 둔다.
- **`completed/v버전/`**　`README.md`에는 설계와 결정, `TASKS.md`에는 작업과 검증 결과를 남긴다. 1.8.0은 한 문서에 함께 정리했다.
- **`pending/`**　버전을 마칠 때 남은 단계를 버전별 파일로 옮기고 [목록](pending/README.md)에서 관리한다.
- **`qna/`**　날짜별 검토 질문과 답변이다. 결정된 내용은 해당 버전 문서에 반영한다.

## 제작 기준과 연구 자료

- **제작 기준**　[한 쪽 요약](../docs/design-system/SUMMARY.md) · [기준작 35종](../docs/design-system/catalog.html) · [불·연기 결합표](../docs/design-system/catalog.html#combine) · [공통 작화 원칙](../docs/design-system/COMMON.md) · [제작 양식](../docs/design-system/WORKSHEET.md) · [상세 기준](../docs/design-system/README.md)
- **재질 연구**　[연구 안내](../docs/material-research/README.md) · [결과와 한계](../docs/material-research/FINDINGS.md) · [원본과 레이어 비교](../tools/material-research/index.html) · [이전 실험과 판별 기록](../docs/archive/material-research/README.md)
- **전투 연구**　[합성 순서](../docs/combat-research/index.html#combat) · [3차 실험](../docs/combat-research/index.html#review) · [3차 관찰과 한계](../docs/combat-research/COMBAT-3.md)
- **이전 자료**　[보관함](../docs/archive/README.md) · [A 화풍 비교 이력](../docs/archive/a-style/README.md) · [이전 화풍 실험](../docs/archive/design-system/README.md) · [재료 품질](../docs/archive/quality/README.md) · [재료 전환](../docs/archive/quality/CONVERSION.md) · [1,890개 전환표](../tools/material-conversion/index.html)
- **사용법**　[스튜디오](../README.md) · [문서 안내](../docs/README.md) · [기본 재료 비교](../tools/material-controls/index.html#body)
