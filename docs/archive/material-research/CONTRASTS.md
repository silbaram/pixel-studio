# 5-3 · 재질을 알아보게 하는 움직임 비교

2026년 12월 17일 · [비교 화면](../../../tools/material-research/combinations/compare.html) · [조합별 가설 12개](hypotheses/README.md) · [개발계획](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/completed/v1.9.0/README.md)

- **배운 점** · 1배 흑백의 연속 프레임에서 얼음은 파편이 떨어지는 위치, 전기는 다시 밝아지는 시점, 연기는 떠오르는 거리가 달라졌다. 불은 B에서 불티까지 몸체 쪽으로 모인다. C에서는 외곽과 불티가 원래 방향을 유지해 안쪽 변화가 덜 눈에 띈다.
- **한계** · 제작 중 화면 검토와 수치 검사까지 진행했다. 재질을 맞히는 데 어떤 단서가 필요한지, 어느 쪽이 더 자연스러운지는 미확인이다. 제품 재료와 저장 파일은 유지했다.
- **다음 결정** · 5-4 첫 판별에 참여할 사람에게는 이 페이지와 비교 화면을 미리 보여 주지 않는다. 불은 변경을 알아채지 못했을 때 식별이 유지돼도 방향의 중요도를 결론내리지 않는다.

## 검토 방법

화면은 주요 차이가 보이는 한 장에서 멈춰 시작한다. 먼저 **1배 · 흑백 · 빛 끔 · 정속**으로 두 영상을 함께 재생한다. 정지한 뒤 주요 장면 버튼이나 앞뒤 한 장씩 이동으로 시점을 확인한다. ¼ 속도, 2배와 컬러는 추가 관찰에만 쓴다. 제품 원본은 아래 펼침 영역에서 별도로 대조한다.

두 판 모두 [같은 독립 출력](COMBINATIONS.md)의 176 × 144px, 30fps, 시드, 기준점과 경과 시간을 쓴다. [변경판](../../../tools/material-research/combinations/contrasts.js)은 지정한 재질과 형태가 모두 일치할 때만 동작한다. 게임 사건을 추가하지 않는다. [측정 기준](hypotheses/README.md)대로 색이 있는 칸과 알파를 반영한 밝기 합을 프레임마다 구하고 시드 5·53·79의 전 구간을 합했다. 가산광은 별도 빛 배열의 RGB에 같은 밝기 계수를 적용한 합이다. 빛이 없는 경우 비율을 생략했다.

| 조합 | 한 판의 총 프레임 | 색이 있는 칸 합계 · 기준 → 변경 | 밝기 합 변화 | 가산광 합 변화 |
| --- | ---: | ---: | ---: | ---: |
| [불 잔상 B · 전체 반전](../../../tools/material-research/combinations/compare.html#fire) | 108 | 92,971 → 92,971 | 0% | 없음 |
| [불 잔상 C · 내부 반전](../../../tools/material-research/combinations/compare.html#fire-inner) | 108 | 92,971 → 92,971 | −3.75% | 없음 |
| [얼음 폭발](../../../tools/material-research/combinations/compare.html#ice) | 66 | 90,612 → 89,223 | +0.90% | −30.42% |
| [전기 폭발](../../../tools/material-research/combinations/compare.html#electric) | 66 | 66,472 → 66,472 | −6.03% | +9.26% |
| [연기 폭발](../../../tools/material-research/combinations/compare.html#smoke) | 123 | 470,305 → 465,686 | −0.36% | 없음 |

같은 칸 수만으로 모양이 같다고 판단하지 않았다. 불 잔상 C와 전기는 각 기준판과 모든 칸의 알파가 매 프레임 일치했다. B는 한 주기 전체의 합이 같아도 같은 시점의 외곽과 불티 위치가 달라진다. 색과 빛 배열은 [자동 검사](../../../tests/material-contrasts.test.mjs)에서 별도로 검사한다. 아래 세부 값은 시드 53 기준이다.

**5-4에서 주의할 중복** · 세 시드의 변경판을 알파를 보존한 흑백으로 프레임별 대조했다. 얼음은 파편이 겹치는 첫 장만 시드마다 다르고 1~21번이 모두 같다. 시드만 바꿔 다시 보더라도 얼음 변경판은 같은 동작의 재노출로 센다. 불·전기·연기의 변경판은 모든 시점에서 시드별 그림이 달랐다. 픽셀 차이가 있어도 사람이 구별할 수 있는지는 미확인이다.

## 1. 불 잔상 · 전체 반전과 내부 반전

[가설](hypotheses/README.md#불-잔상) · [흐름 선택](../../../tools/material-research/combinations/contrasts.js) · [그림 코드](../../../tools/style-lab/shapes.js)

여기서 A·B·C는 잔상 시안의 이름이다. 먼저 [A와 B](../../../tools/material-research/combinations/compare.html#fire)를 재생한다. 같은 시점에서 **C · 내부 반전**을 누르면 [A와 C](../../../tools/material-research/combinations/compare.html#fire-inner)로 전환된다. 시드와 재생 위치, 왼쪽 기준판은 유지된다.

- **A 기준** · 오른쪽 몸체에서 왼쪽 꼬리로 불길과 불티가 흐른다.
- **B 전체 반전** · 매 순간의 몸체 부착점과 이미 지나온 경로는 유지하고 불길만 A의 0→35→34→…→1번 순서로 그린다. 1배에서 2~6번을 연속으로 보면 불티가 오른쪽으로 모인다. 불티가 짧아지고 사라지는 순서도 함께 뒤집힌다. 이 비교만으로 방향과 소멸의 영향을 나눌 수 없다.
- **C 내부 반전** · 최초 5-3 시안을 그대로 둔다. 안쪽 명암만 반대 위상이고 외곽과 불티는 왼쪽으로 흐른다. A와 B를 구분한 경우에만 재노출로 제시한다. A와 C의 차이가 안 보이면 내부 흐름의 필요성은 보류한다.

**방향 검사** · 35→0번을 포함한 36번의 전환에서 X 42~80, Y 67~77을 살폈다. 현재 칸과 다음 장의 좌우 4px가 모두 채워졌을 때 명암 오차 절댓값을 각각 합했다. 값이 작을수록 다음 장에서 그 방향으로 옮긴 그림과 가깝다. 아래는 시드 53의 결과다.

| 판 | 왼쪽 오차 | 오른쪽 오차 | 더 가까운 방향 | 같은 시점의 A와 색이 있는 위치가 다른 칸의 누계 |
| --- | ---: | ---: | --- | ---: |
| A | 197,750 | 398,124 | 왼쪽 | 0 |
| B | 417,373 | 180,038 | 오른쪽 | 13,006 |
| C | 367,209 | 226,410 | 오른쪽 | 0 |

시드 5·53·79 모두 같은 방향이 나왔다. 세 판은 0번과 18번에서 정확히 일치한다. 나머지 34장마다 A와 B에서 색이 있는 위치가 달랐다. 세 시드의 A와 C는 보완 전 색·빛 배열의 해시와 일치했다. 사람이 알아챘는지는 5-4에서 기록한다.

## 2. 얼음 폭발 · 떨어지는 조각 제거

[가설](hypotheses/README.md#얼음-폭발) · [그림 코드](../../../tools/style-scenes/ice.js)

- 0번은 조각이 겹친 모습까지 같다. 1번부터 독립적인 파편과 파편에 붙은 반짝임을 없애고 뿌리에 남은 결정면을 줄였다. 바닥 고리와 첫 섬광, 방사선은 유지했다. 6~14번에 바깥으로 벌어지는 조각과 중심에 남는 덩어리가 분명히 갈린다.
- 6·9·14번의 전체 폭은 각각 142→111, 147→120, 134→125px다. 시드 5의 14번은 바닥 고리가 양쪽 모두 125px를 차지해 폭만으로는 차이가 드러나지 않는다. 20번의 색 영역은 62→97칸이고 21번까지 두 판 모두 잔류한다.
- 중앙을 덮는 면 때문에 가산광이 줄었다. 빛을 켠 선호 비교에는 별도 영향이 있다. 첫 식별에서는 빛을 끈다.

## 3. 전기 폭발 · 반복 점멸 제거

[가설](hypotheses/README.md#전기-폭발) · [그림 코드](../../../tools/material-research/combinations/electric.js)

경로와 분기, 선 굵기와 별 크기는 기준의 시간표를 따른다. 선과 별의 밝기는 첫 방전 뒤 줄어든다. 0번과 19~21번은 색과 빛이 양쪽에서 같다. 첫 장의 밝기 합은 328,867이다. 기준판에서 가지가 다시 하얗게 켜지는 순간에도 변경판은 어두워진다.

| 구간 | 기준판 밝기 합 | 변경판 밝기 합 |
| --- | ---: | ---: |
| 1→2 | 290,032 → 322,498 | 299,892 → 285,959 |
| 6→7 | 144,132 → 286,599 | 224,129 → 201,730 |
| 11→12 | 105,939 → 229,651 | 130,312 → 117,697 |

세 시드 모두 빛을 끈 변경판의 밝기 합은 0~18번 매 장 감소했다. 같은 총량에 가깝게 만들려 해도 넓은 선이 다시 나타날 때 명암을 낮춰야 해 차이가 남는다. 빛을 켜면 선이 가리는 범위와 광채가 따로 바뀌므로 같은 결과를 전제하지 않는다.

## 4. 연기 폭발 · 지속 상승 제거

[가설](hypotheses/README.md#연기-폭발) · [그림 코드](../../../tools/style-scenes/fire.js)

본체 8개와 작은 입자 14개의 지속 상승만 껐다. 발생 직후에는 양쪽 모두 팽창해 위쪽으로 커진다. 바닥 고리가 사라진 뒤 아랫끝과 중심에서 차이가 커진다. Y는 아래로 갈수록 커진다.

| 프레임 | 상단 Y · 기준 → 변경 | 하단 Y · 기준 → 변경 | 평균 Y · 기준 → 변경 | 폭 px · 기준 → 변경 |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 93 → 93 | 123 → 123 | 107.5 → 107.6 | 35 → 35 |
| 5 | 54 → 57 | 123 → 123 | 91.2 → 93.8 | 96 → 96 |
| 20 | 22 → 48 | 107 → 130 | 66.9 → 91.2 | 121 → 121 |
| 28 | 21 → 59 | 102 → 126 | 59.6 → 95.3 | 122 → 122 |
| 36 | 28 → 76 | 103 → 115 | 59.2 → 99.7 | 120 → 120 |

20번 본체 중심 Y를 그리는 순서대로 기록했다. 기준은 44.6, 57.0, 71.9, 77.5, 80.8, 83.9, 86.3, 95.6이다. 변경은 70.3, 81.8, 93.4, 103.3, 105.0, 109.9, 113.2, 116.5다. 모든 시드와 프레임에서 본체별 X와 반경, 회전, 불투명도가 같았다. 첫 장도 상승 계산이 시작되어 일부 픽셀이 다르다.

## 12개 조합의 출처와 제품 대응

[조합 그리기](../../../tools/material-research/combinations/render.js)와 [기존 실험 대조](COMBINATIONS.md)에 따른 구분이다. 제품 열은 원본의 같은 쓰임을 찾은 결과다. ‘직접 대응 없음’에는 가장 가까운 부분 사례만 남겼다. 제품과 연구 그림의 우열은 보류한다.

| 조합 | 연구 기준판 출처 | 제품 레이어와 쓰임 |
| --- | --- | --- |
| 불 구체 | 기존 실험 flameBody에 빛 추가 | [fire/fireball#body](../../../tools/material-research/index.html?part=fire%2Ffireball%23body) 투사체 몸통 |
| 불 잔상 | 기존 실험 flameTrail을 경로에 배치 | [fire/fireball#tail](../../../tools/material-research/index.html?part=fire%2Ffireball%23tail) 투사체 뒤 불길 |
| 불 폭발 | 실험 A의 fireball 접촉 구간 축소 | [explosions/small-explosion#sim-fire](../../../tools/material-research/index.html?part=explosions%2Fsmall-explosion%23sim-fire) 지면 폭발의 화염 부분 |
| 얼음 구체 | 신규 frozen | 직접 대응 없음. [ice/ice-crystal#shape](../../../tools/material-research/index.html?part=ice%2Fice-crystal%23shape) 부유 결정의 면만 참고 |
| 얼음 잔상 | 기존 실험 crystalTrail을 경로에 배치 | [ice/ice-lance#wake](../../../tools/material-research/index.html?part=ice%2Fice-lance%23wake) 얼음 창 뒤의 서리 |
| 얼음 폭발 | 실험 A의 ice 접촉 이후 | [ice/ice-shatter#shape](../../../tools/material-research/index.html?part=ice%2Fice-shatter%23shape) 맞아서 깨지는 블록과 [ice/ice-spikes#shape](../../../tools/material-research/index.html?part=ice%2Fice-spikes%23shape) 지면 결정의 동시 파쇄. 한 점의 지면 결정이 맞아서 깨지는 장면은 직접 대응 없음 |
| 전기 구체 | 신규 plasma | [lightning/ball-lightning#stroke](../../../tools/material-research/index.html?part=lightning%2Fball-lightning%23stroke) 이동 구체의 방전 |
| 전기 잔상 | 신규 current | 직접 대응 없음. [lightning/chain-lightning#stroke](../../../tools/material-research/index.html?part=lightning%2Fchain-lightning%23stroke) 표적 사이의 전류만 참고 |
| 전기 폭발 | 신규 discharge | [lightning/thunderclap#stroke](../../../tools/material-research/index.html?part=lightning%2Fthunderclap%23stroke) 시전자 중심의 방사형 방전. 접촉점 방전과 발동 위치가 다름 |
| 연기 구체 | 신규 vapour에 기존 puff 사용 | 직접 대응 없음. [fire/campfire#smoke-puff](../../../tools/material-research/index.html?part=fire%2Fcampfire%23smoke-puff) 덩어리만 참고 |
| 연기 잔상 | 신규 smokeTrail에 기존 puff 사용 | [fire/fireball#smoke](../../../tools/material-research/index.html?part=fire%2Ffireball%23smoke) 이동체 뒤 연기 |
| 연기 폭발 | 실험 A의 smoke 발생 이후 | [explosions/smoke-bomb#pixels](../../../tools/material-research/index.html?part=explosions%2Fsmoke-bomb%23pixels) 지면에서 퍼지는 구름과 [spawn/poof#solid](../../../tools/material-research/index.html?part=spawn%2Fpoof%23solid) 소멸하며 떠오르는 구름. 한 점의 접촉 폭발과 수명·용도가 다름 |

**제품 대조 구간** · 원본의 앞부분부터 30fps로 계산해 불 꼬리 0번, 얼음 블록 21번 또는 가시 42번, 천둥 4번, 연막탄 29번 또는 소멸 연기 0번부터 표시한다. 제품의 원래 크기와 시간을 늘이거나 줄이지 않는다. 시드 53에서 연막탄 49번의 큰 덩어리는 `pixels`에서 보인다. `sim-vapour`는 도화선과 작은 수증기라 본체 대조에서 제외했다. 가시는 42번에 서 있고 43번에 깨진다. 소멸 연기는 연구 시안보다 먼저 사라진다.

## 다시 검사하기

- `node --test tests/material-contrasts.test.mjs`로 기준판 1,221장의 변경 전 해시와 첫 비교 변경판 363장과 후속 C 108장의 경계·측정값·시점별 조건을 확인한다.
- `node qa/run-browser.mjs material-contrasts material-combinations`로 두 판의 재생·탐색·제품 원본과 기존 12개 조합 출력을 확인한다. [브라우저 검사](../../../qa/material-contrasts-browser.py)는 별도 테스트 서버를 사용한다.
