# 재질별 분리 재료 수

[판독 기준](README.md) · [전체 분류표](CLASSIFICATION.csv) · [원본과 레이어 재생](../../tools/material-research/index.html)

원본 244개 · 분리 재료 1890개 · 재료 카드 1584종 · 옵션 묶음 107개

| 연구 분류 | 관련 원본 | 재료 합계 | 개별 단서 | 공통 기능 | 맥락 추정 | 묶음 출력 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [전기](../../tools/material-research/index.html?family=electric) | 16 | 71 | 12 | 17 | 41 | 1 |
| [불](../../tools/material-research/index.html?family=fire) | 35 | 141 | 18 | 34 | 83 | 6 |
| [얼음·눈](../../tools/material-research/index.html?family=ice) | 15 | 56 | 17 | 2 | 33 | 4 |
| [연기·안개](../../tools/material-research/index.html?family=smoke) | 73 | 89 | 15 | 61 | 11 | 2 |
| [물](../../tools/material-research/index.html?family=water) | 16 | 66 | 20 | 3 | 42 | 1 |
| [바람](../../tools/material-research/index.html?family=wind) | 3 | 8 | 5 | 0 | 3 | 0 |
| [흙·바위](../../tools/material-research/index.html?family=earth) | 50 | 124 | 13 | 91 | 20 | 0 |
| [빛](../../tools/material-research/index.html?family=light) | 237 | 788 | 23 | 688 | 49 | 28 |
| [마력](../../tools/material-research/index.html?family=magic) | 43 | 135 | 15 | 9 | 108 | 3 |
| [특수 액체](../../tools/material-research/index.html?family=liquid) | 6 | 18 | 5 | 0 | 13 | 0 |
| [식물·생물](../../tools/material-research/index.html?family=organic) | 21 | 47 | 8 | 4 | 32 | 3 |
| [사물·고체](../../tools/material-research/index.html?family=object) | 24 | 43 | 20 | 0 | 22 | 1 |
| [에너지장](../../tools/material-research/index.html?family=energy) | 12 | 38 | 4 | 0 | 34 | 0 |
| [동작·충격](../../tools/material-research/index.html?family=motion) | 31 | 63 | 15 | 6 | 35 | 7 |
| [기호·화면](../../tools/material-research/index.html?family=graphic) | 50 | 107 | 12 | 30 | 56 | 9 |
| [공통 입자](../../tools/material-research/index.html?family=particle) | 73 | 96 | 2 | 94 | 0 | 0 |
| 전체 | 244 | 1890 | 204 | 1039 | 582 | 65 |

관련 원본 수는 각 행에서 중복을 제거했다. 한 원본의 레이어가 여러 재질에 속할 수 있어 행별 원본 수를 합하지 않는다. 재료 합계에서는 모든 ID를 한 번씩 센다.

맥락 추정과 묶음 출력 647개는 추가 판독 대상으로 표시했다. 공통 기능에는 다른 재질을 보조하는 발광과 입자도 포함된다. 분류 수로 완성도나 독립적인 효과 수를 판단할 수 없다.

기존 옵션 묶음 중 33개가 둘 이상의 연구 분류에 걸쳐 있다. 이 수치는 추정도 포함한다. 기존 묶음과 옵션 ID는 유지한다.

이 표는 `node tools/audit-material-research.mjs --write`로 생성한다.
