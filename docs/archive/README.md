# 이전 자료 보관함

[문서 홈](../README.md) · [현재 A 화풍](../design-system/README.md) · [현재 재질 연구](../material-research/README.md)

| 자료 | 확인할 내용 | 바로가기 |
| --- | --- | --- |
| [재료 품질](quality/README.md) | 원본 1,890개 측정, 선과 외곽 보정, 재료 전환 판단 | [원본](quality/Original.csv) · [검토](quality/REVIEW.csv) · [전환](quality/CONVERSION.csv) |
| [이전 디자인 시스템](design-system/README.md) | 1.8.0의 네 화풍 시안과 움직임 비교 | [시안 재생과 비교](design-system/targets.html#overview) · [측정표](design-system/BASELINE.csv) |
| [재질별 실험과 판별](material-research/README.md) | 전기·불·얼음·연기 비교 과정과 응답, 불 폭발 시안 | [12개 가설](material-research/hypotheses/README.md) · [5-4 판별](material-research/ROUND5.md) · [불 폭발](material-research/FIRE-BURST.md) |

보관한 기록에는 당시의 명칭과 조건을 유지했다. 현재 A의 기준작은 [원본 낙뢰](../material-research/LIGHTNING-STRIKE.md)다. 판별 기록이 보관함에 있어도 후속 검토가 남아 있을 수 있다. 진행 상태는 [작업 목록](../../plans/TASKS.md)에서 확인한다.

## 자동 검사에서 사용하는 파일

- `quality/`의 CSV는 품질·재료 전환·재질 분류 검사에서 읽는다. 재료 전환 화면에서도 같은 전환표를 내려받는다.
- `design-system/`의 측정표와 이미지 시트는 이전 그림과 비교 화면을 재현하는 데 사용한다.
- `material-research/`의 추가 판독 기록은 재료 ID와 대표 프레임 대조에 사용한다.

보관함을 정리할 때는 문서 링크와 함께 `tools/`, `tests/`, `qa/`의 참조 경로도 확인한다.
