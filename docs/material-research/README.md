# 재질별 VFX 연구

[문서 홈](../README.md) · [현재 A 화풍](../design-system/README.md) · [개발계획](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/completed/v1.9.0/README.md) · [이전 실험과 판별 기록](../archive/material-research/README.md)

## 현재 연구

[원본 재료 조사](../material-audit/README.md)는 재료가 어떻게 나뉘는지, 이 연구는 각 재질을 어떤 움직임으로 구별하는지 다룬다. 제작에 쓸 예시는 [A 화풍 기준작 35종](../design-system/catalog.html)에서 찾는다. [5-4 제작자 점검](../archive/material-research/ROUND5.md)과 [외부 참여자 판별 대기](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/pending/README.md#진행-중인-재질-연구)를 구분한다.

| 목적 | 문서와 화면 |
| --- | --- |
| A 화풍의 기준작 분석 | [원본 낙뢰 렌더링 원리](LIGHTNING-STRIKE.md) · [색과 빛 분리](../../tools/electric-study/strike.html) |
| 면 재질 구조 분석 | [원본 연막의 명암과 가림](SMOKE-BOMB.md) · [원본 구간 재생](../../tools/material-research/smoke.html#original-23) · [단서별 비교](../../tools/material-research/smoke.html#surface-67) |
| 단단한 면과 파쇄 | [원본 얼음 가시의 면과 빛](ICE-SPIKES.md) · [원본 구간 재생](../../tools/material-research/ice.html#original-7) · [세부 비교](../../tools/material-research/ice.html?zoom=6#glitter-30) |
| 재질별 근거와 가설 확인 | [연구 결과](FINDINGS.md) · [연구 기록 양식](TEMPLATE.md) · [공통 제작 양식](../design-system/WORKSHEET.md) |
| 참고 사례 찾기 | [외부 레퍼런스](REFERENCES.md) · [화면과 제작 사례](REFERENCE-CASES.md) · [도트 게임 움직임](PIXEL-MOTION.md) |
| 원본의 재료 분류 확인 | [원본과 레이어 재생](../../tools/material-research/index.html) · [재질별 집계](SUMMARY.md) · [전체 분류표](CLASSIFICATION.csv) |

불 폭발의 [이전 구조 실험](../archive/material-research/FIRE-BURST.md)은 보관함에서 확인한다. [공통 작화 원칙](../design-system/COMMON.md)은 재질별 관찰과 함께 사용한다. [A 화풍의 일곱 가지 표현 후보](../archive/a-style/STUDIES.md#일곱-가지-표현-후보)의 근거는 [세 원본 비교 화면](../design-system/rules.html)에서 살펴본다.

## 어떻게 볼까

[낙뢰 줄기](../../tools/material-research/index.html?part=lightning%2Flightning-strike%23bolt)를 열면 왼쪽은 원본 전체, 오른쪽은 같은 시점의 선택 레이어다. **재생**으로 움직임을 보고 **‹ · ›** 또는 시간 막대로 프레임을 바꾼다. **대표 장면**을 누르면 각 재료의 대표 프레임으로 돌아온다. 원본의 기본 시드와 재생 시간을 사용한다. 아래의 표시 범위는 첫 표시와 마지막 표시 사이이며 중간에 빈 프레임이 있을 수 있다. 가산광이나 암전은 배경을 전환해 본다.

1. 검색에 **낙뢰**를 입력하고 줄기, 연기, 균열, 섬광을 번갈아 선택한다. 원본 주제는 전기로 같다. 각 부분에서 관찰할 움직임은 다르다.
2. [전기](../../tools/material-research/index.html?family=electric)로 좁히면 폭발이나 SF 원본에 속한 방전도 나온다. [폭풍 구름의 선](../../tools/material-research/index.html?part=lightning%2Fstorm-cloud%23line)은 빗줄기를 그려서 물에 속한다.
3. [추가 판독 전체](../../tools/material-research/index.html?method=review)는 분리된 그림만으로 여러 현상을 구분하기 어려운 행을 모은다. [재료 라이브러리](../../pages/materials.html)에서 편집용 재료와 옵션을 따로 확인할 수 있다.

## 무엇을 세었나

픽셀 효과 원본 244개에서 분리한 1,890개 ID를 한 줄씩 기록했다. 편집기에서 만드는 기본 재료와 개인 프리셋은 범위 밖이다. 원본 분류는 기존 카탈로그의 21개 분류를, 기존 역할은 본체·잔상·선·발광 등 9개 역할을 그대로 썼다. 각 원본에는 **원본 주제**를, 레이어에는 가장 먼저 연구할 **연구 분류** 한 개를 지정했다. 하나의 행에 여러 특징이 있을 때는 단서를 함께 확인한다.

| 분류 근거 | 수 | 해석 |
| --- | ---: | --- |
| 개별 단서 | 204 | 특정 원본의 레이어 키와 이름, 구체적인 그리기 동작을 근거로 지정했다. 같은 키도 원본에 따라 달라진다. |
| 공통 기능 | 1,039 | 여러 원본에서 반복되는 그리기 함수나 입자 동작을 기준으로 묶었다. 실제 색과 용도는 원본마다 다를 수 있다. |
| 맥락 추정 | 582 | 선·색칠·원·픽셀 무늬 같은 일반 동작에 원본 주제를 임시로 붙였다. 직접 재생과 호출부 확인이 필요하다. |
| 묶음 출력 | 65 | 하위 효과 21개, 색상과 가산광으로만 분리한 장면 44개다. 한 레이어에 다른 재질이 섞일 수 있다. |

모두 **첫 조사에서 찾을 후보**다. 개별 단서와 공통 기능도 품질이나 미적 채택을 보증하지 않는다. 추가 판독 647개는 우선 검토 대상으로 구분했다. 이 중 맥락 추정은 실제 표현을 확인해 개별 단서로 옮기고, 묶음 출력은 내부 효과를 추적하되 기존 ID를 쪼개거나 바꾸지 않는다.

## 재질을 구별하는 기준

| 연구 분류 | 먼저 확인할 변화 |
| --- | --- |
| 불 | 갈라지는 불길, 연소와 불티, 진행 방향에 따라 흐르는 꼬리 |
| 얼음·눈 | 결정면, 서리의 성장, 파쇄와 흩어짐 |
| 전기 | 선행 방전, 불규칙한 분기, 재방전과 전류의 냉각 |
| 연기·안개 | 부풀고 말리는 덩어리와 앞뒤 가림, 수증기와 구름의 확산 |
| 물 | 표면 변화, 물줄기, 포말, 방울의 분리와 낙하 |
| 바람 | 다른 입자를 운반하는 흐름과 회전축 |
| 흙·바위 | 지면 균열, 돌과 모래의 무게, 충돌로 생긴 먼지 |
| 빛 | 섬광, 번짐, 반사, 작은 광점의 밝기 변화 |
| 마력 | 응집과 방출, 문양과 흐름의 관계 |

기본 아홉 주제에 잘 들어맞지 않는 표현은 특수 액체, 식물·생물, 사물·고체, 에너지장, 동작·충격, 기호·화면, 공통 입자로 구분했다. 예를 들어 산성 방울은 특수 액체, SF 보호막은 에너지장, 문자와 화면 전환은 기호·화면이다. 이 일곱 분류는 자료를 찾기 위한 보조 범위다. 향후 편집기에 16개 메뉴를 만드는 결정은 포함하지 않는다.

## 분류로 드러난 차이

- 기존 번개 분류 113개 중 전기 후보는 61개다. 다른 분류에서 나온 10개를 합쳐 전기 후보 71개를 찾았다. [낙뢰](../../upstream/src/fx/lightning/lightning-strike.js) 하나의 17개 레이어 중 전기는 충전 전류·선행 방전·줄기·냉각·지면 방전·전기 불티 6개다. 빛, 연기, 그을음, 예고 문양 등은 따로 살핀다.
- `line`은 [폭풍 구름](../../upstream/src/fx/lightning/storm-cloud.js)에서 빗줄기, [플라스마 볼](../../upstream/src/fx/lightning/plasma-ball.js)에서 전류, [상승 전류](../../upstream/src/fx/lightning/spark-arc.js)에서 받침의 금속선이다. [눈보라 소용돌이](../../upstream/src/fx/ice/blizzard-vortex.js)의 공기 기둥은 바람 쪽에서도 찾아야 한다.
- 빛으로 분류한 788개 중 688개는 공통 기능이다. 광원이나 반사처럼 다른 재질을 도와주는 레이어까지 포함한 수다. [바람](../../tools/material-research/index.html?family=wind)은 3개 원본의 8개 레이어라서 7단계에서 유사한 흐름을 가진 다른 재질도 대조한다.
- 107개 옵션 묶음 중 33개가 두 가지 이상의 연구 분류에 걸친다. 예를 들어 폭포 물줄기와 피격 점멸의 본체는 같은 옵션 묶음에 있다. [기존 묶음](../../studio/materials/variant-groups.js)과 각 옵션 ID는 유지했다.

## 재현과 갱신

- [원본 주제](../../tools/material-research/subjects.js) → [개별 키와 공통 기능 규칙](../../tools/material-research/rules.js) → [분류기](../../tools/material-research/classify.js) 순으로 확인한다. 개별 판정을 공통 키보다 먼저 적용한다. 새로운 원본·미등록 키·중복 매핑은 오류로 처리한다.
- `npm run audit:research`는 [원본 측정표](../archive/quality/Original.csv)와 [카탈로그](../../src/effects/material-parts/catalog.js)에 대조하고 표 두 개가 재현되는지 검사한다. ID나 규칙을 검토해 변경한 경우에만 `npm run audit:research -- --write`로 분류표와 집계를 갱신한다.
- `node --test tests/material-research.test.mjs`와 `node qa/run-browser.mjs material-research`로 예외, 집계, 프레임 이동, 원본 동시 재생과 검색을 검사한다. 연구 화면은 저장된 작업이나 개인 보관함을 읽거나 변경하지 않는다.
