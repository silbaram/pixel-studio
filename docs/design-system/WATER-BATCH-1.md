# 물 첫 묶음 · 파도의 몸통과 물 분사, 거품을 함께 쓴 파도의 선택판과 남은 검토판

[다섯 원칙](SUMMARY.md#다섯-원칙) · [제작 양식](WORKSHEET.md) · [물 재료 66종 모아 보기](../../tools/material-research/index.html?family=water) · [진행 상황](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/TASKS.md#물-첫-묶음--다섯-재료--둘과-함께-쓴-파도-선택-버전-확정) · [별도 물 연구 계획](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/pending/1.9.0.md#7단계--물흙과-바위-별도-연구-주제)

**2026년 12월 25일** · 물로 분류한 재료 66개를 모두 재고 열 개를 진단했다. **다섯은 새로 그렸고 다섯은 원본을 그대로 쓴다.** 같은 날 제작자가 파도의 몸통과 물 분사의 물줄기를 [선택 버전으로 확정했다](#제작자-판정). 이어서 **새 몸통과 거품을 함께 쓴 완성 효과**도 확정했다. 거품 하나, 간헐천의 물기둥과 물 튀김의 물줄기는 **미확정 검토판**으로 남아 목록에 나오지 않는다. 기본값은 모두 원본이고 직접 고를 때만 적용된다. 이 기록의 ‘검토판’은 검토할 때 원본과 견준 새 그림을 말한다. 개발자는 정지 화면과 자동 측정으로만 확인했다. 사람이 1배속으로 본 기록은 없다.

| 재료 | 원본의 약점 | 새 그림 |
| --- | --- | --- |
| 부서지는 파도의 몸통 `water/wave-crash#body` | 매끈한 산 모양. 떨어지는 물마루가 허공에 걸린 호로 보인다 | 속이 파여 말리는 파도 |
| 부서지는 파도의 거품 `water/wave-crash#billow` | 크기가 비슷한 흰 공의 뭉치 | 뜯겨 넘어가는 거품 |
| 간헐천의 물기둥 `water/geyser#column` | 윗면이 수평으로 잘린 흰 막대 | 갈래로 치솟는 물기둥 |
| 물 튀김의 솟는 물줄기 `water/splash#jet` | 굵기가 고른 짧은 막대 | 목이 잘록한 솟는 물줄기 |
| 물 분사의 물줄기 `water/water-jet#pixels` | 끝이 수직으로 잘리거나 네모나게 뚫린 띠 | 끝이 갈라지는 물줄기 |

## 바로 보기

[비교 화면](../../tools/water-batch-1/compare.html)은 다섯 재료를 같은 시드와 프레임으로 나란히 보여 준다. 왼쪽이 원본, 가운데가 새 그림, 오른쪽이 이 재료를 숨긴 그림이다. 위 줄은 재료 하나, 아래 줄은 완성 효과이고 어두운 배경과 밝은 배경이 위아래로 있다. 크기는 1배로 열린다.

| 재료 | 대표 장면 · 시드와 번호 | 1배속 재생 | 빛 끔과 가까이 | 약한 장면 |
| --- | --- | --- | --- | --- |
| **파도의 몸통** | [6의 24번](../../tools/water-batch-1/compare.html?effect=wave&seed=6&frame=24) · [6의 30번](../../tools/water-batch-1/compare.html?effect=wave&seed=6&frame=30) · [6의 35번](../../tools/water-batch-1/compare.html?effect=wave&seed=6&frame=35) · [6의 38번](../../tools/water-batch-1/compare.html?effect=wave&seed=6&frame=38) | [시드 6](../../tools/water-batch-1/compare.html?effect=wave&seed=6&frame=0&play=1) · [17](../../tools/water-batch-1/compare.html?effect=wave&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/water-batch-1/compare.html?effect=wave&seed=53&frame=0&light=0&play=1) | [6의 35번, 빛 끔](../../tools/water-batch-1/compare.html?effect=wave&seed=6&frame=35&light=0) · [6의 35번, 4배](../../tools/water-batch-1/compare.html?effect=wave&seed=6&frame=35&zoom=4) | [5의 23번](../../tools/water-batch-1/compare.html?effect=wave&seed=5&frame=23) · [35의 24번](../../tools/water-batch-1/compare.html?effect=wave&seed=35&frame=24) · [32의 40번](../../tools/water-batch-1/compare.html?effect=wave&seed=32&frame=40) · [29의 62번](../../tools/water-batch-1/compare.html?effect=wave&seed=29&frame=62) |
| **파도의 거품** | [6의 41번](../../tools/water-batch-1/compare.html?effect=foam&seed=6&frame=41) · [6의 48번](../../tools/water-batch-1/compare.html?effect=foam&seed=6&frame=48) · [6의 56번](../../tools/water-batch-1/compare.html?effect=foam&seed=6&frame=56) | [시드 6](../../tools/water-batch-1/compare.html?effect=foam&seed=6&frame=0&play=1) · [17](../../tools/water-batch-1/compare.html?effect=foam&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/water-batch-1/compare.html?effect=foam&seed=53&frame=0&light=0&play=1) | [6의 44번, 빛 끔](../../tools/water-batch-1/compare.html?effect=foam&seed=6&frame=44&light=0) · [6의 44번, 4배](../../tools/water-batch-1/compare.html?effect=foam&seed=6&frame=44&zoom=4) | [37의 45번](../../tools/water-batch-1/compare.html?effect=foam&seed=37&frame=45) · [36의 65번](../../tools/water-batch-1/compare.html?effect=foam&seed=36&frame=65) · [55의 65번](../../tools/water-batch-1/compare.html?effect=foam&seed=55&frame=65) · [12의 56번](../../tools/water-batch-1/compare.html?effect=foam&seed=12&frame=56) |
| **간헐천의 물기둥** | [4의 37번](../../tools/water-batch-1/compare.html?effect=column&seed=4&frame=37) · [4의 55번](../../tools/water-batch-1/compare.html?effect=column&seed=4&frame=55) · [4의 88번](../../tools/water-batch-1/compare.html?effect=column&seed=4&frame=88) | [시드 4](../../tools/water-batch-1/compare.html?effect=column&seed=4&frame=0&play=1) · [17](../../tools/water-batch-1/compare.html?effect=column&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/water-batch-1/compare.html?effect=column&seed=53&frame=0&light=0&play=1) | [4의 55번, 빛 끔](../../tools/water-batch-1/compare.html?effect=column&seed=4&frame=55&light=0) · [4의 55번, 4배](../../tools/water-batch-1/compare.html?effect=column&seed=4&frame=55&zoom=4) | [43의 95번](../../tools/water-batch-1/compare.html?effect=column&seed=43&frame=95) · [43의 97번](../../tools/water-batch-1/compare.html?effect=column&seed=43&frame=97) · [17의 94번](../../tools/water-batch-1/compare.html?effect=column&seed=17&frame=94) · [1의 35번](../../tools/water-batch-1/compare.html?effect=column&seed=1&frame=35) |
| **되솟는 물줄기** | [3의 16번](../../tools/water-batch-1/compare.html?effect=spring&seed=3&frame=16) · [3의 18번](../../tools/water-batch-1/compare.html?effect=spring&seed=3&frame=18) · [3의 22번](../../tools/water-batch-1/compare.html?effect=spring&seed=3&frame=22) | [시드 3](../../tools/water-batch-1/compare.html?effect=spring&seed=3&frame=0&play=1) · [17](../../tools/water-batch-1/compare.html?effect=spring&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/water-batch-1/compare.html?effect=spring&seed=53&frame=0&light=0&play=1) | [3의 18번, 빛 끔](../../tools/water-batch-1/compare.html?effect=spring&seed=3&frame=18&light=0) · [3의 18번, 4배](../../tools/water-batch-1/compare.html?effect=spring&seed=3&frame=18&zoom=4) | [5의 16번](../../tools/water-batch-1/compare.html?effect=spring&seed=5&frame=16) · [5의 21번](../../tools/water-batch-1/compare.html?effect=spring&seed=5&frame=21) · [4의 23번](../../tools/water-batch-1/compare.html?effect=spring&seed=4&frame=23) |
| **물 분사의 물줄기** | [3의 0번](../../tools/water-batch-1/compare.html?effect=stream&seed=3&frame=0) · [3의 8번](../../tools/water-batch-1/compare.html?effect=stream&seed=3&frame=8) · [3의 17번](../../tools/water-batch-1/compare.html?effect=stream&seed=3&frame=17) | [시드 3](../../tools/water-batch-1/compare.html?effect=stream&seed=3&frame=0&play=1) · [17](../../tools/water-batch-1/compare.html?effect=stream&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/water-batch-1/compare.html?effect=stream&seed=53&frame=0&light=0&play=1) | [3의 8번, 빛 끔](../../tools/water-batch-1/compare.html?effect=stream&seed=3&frame=8&light=0) · [3의 8번, 4배](../../tools/water-batch-1/compare.html?effect=stream&seed=3&frame=8&zoom=4) | [19의 27번](../../tools/water-batch-1/compare.html?effect=stream&seed=19&frame=27) · [28의 10번](../../tools/water-batch-1/compare.html?effect=stream&seed=28&frame=10) · [42의 12번](../../tools/water-batch-1/compare.html?effect=stream&seed=42&frame=12) |

파도의 새 몸통과 거품을 **함께 쓴 비교**가 따로 있다. 왼쪽은 확정된 몸통에 원본 거품, 가운데는 확정된 몸통에 새 거품이다. 함께 쓴 이 완성 효과는 확정했고 거품 하나는 검토 중이다. [6의 41번](../../tools/water-batch-1/compare.html?effect=both&seed=6&frame=41) · [6의 52번](../../tools/water-batch-1/compare.html?effect=both&seed=6&frame=52) · [1배속](../../tools/water-batch-1/compare.html?effect=both&seed=6&frame=0&play=1)

물 분사는 30장마다 되돌아간다. 이음매는 [28번](../../tools/water-batch-1/compare.html?effect=stream&seed=3&frame=28) · [29번](../../tools/water-batch-1/compare.html?effect=stream&seed=3&frame=29) · [0번](../../tools/water-batch-1/compare.html?effect=stream&seed=3&frame=0) · [1번](../../tools/water-batch-1/compare.html?effect=stream&seed=3&frame=1)에서 본다.

**숨긴 그림에는 파일이 없다.** 완성 효과에서 한 재료의 칸만 뺀 그림이라 작업 파일에 담을 수 없다. [얼음 둘째 묶음](ICE-BATCH-2.md#숨긴-그림과-숨김-파일)에서 나머지 층을 쌓은 파일이 화면과 달라 혼동을 준 일이 있어 이번에는 받기 단추를 두지 않았다. 원본과 검토판 파일은 화면과 칸마다 같다.

## 66개를 훑고 고른 방법

1. **타 원본을 먼저 떼어 냈다.** 66개 가운데 `water/*`의 12개 원본에서 나온 것이 62개다. 나머지 넷은 다른 효과의 부품이라 이번에 판단하지 않았다. 폭풍 구름의 빗줄기 `lightning/storm-cloud#line`, 비 `weather/rain#plane-color`, 물고기 떼의 물방울 `critters/fish-school#bubble`, 해파리의 물방울 `critters/jellyfish#bubble`이다.
2. **62개를 전체 효과 안에서 쟀다.** 기본 시드와 5, 17에서 이 재료가 있을 때와 없을 때를 견주었다. 두 배경, 빛 켬과 끔을 모두 쟀다.
3. **밝은 배경에서 그린 칸 가운데 읽히는 비율**이 낮은 순서로 세우고, 정지 화면의 모양을 함께 보았다. 수치가 낮아도 한두 칸짜리 물방울(`sim-flake`)과 넓고 옅은 물안개(`solid`)는 원래 맡은 일이 그렇다. 수치가 높아도 모양이 물로 읽히지 않으면 골랐다.
4. **물 본체, 거품, 물보라, 파문**으로 나눠 같은 약점이 되풀이되는 곳에 모았다. 이번에 되풀이된 약점은 **곧게 잘린 끝**과 **같은 크기의 공**이다.

| 갈래 | 재료 | 이번 결정 |
| --- | --- | --- |
| 물 본체 | 파도 `body`, 간헐천 `column`, 물 튀김 `jet`, 물 분사 `pixels` | **넷 모두 새로 그림** |
| 물 본체 | 폭포 `sheet`, 분수 `arc`, 물구슬 `paint`·`pixels`, 소용돌이 `paint`·`pixels` | 유지. 결이 흐르고 두 배경에서 잘 읽힌다 |
| 거품 | 파도 `billow` | **새로 그림** |
| 거품 | 폭포 `foam`, 간헐천 `billow`, 기포 `bubble` | 유지 |
| 물보라와 방울 | 물 튀김 `crown`, 빗방울 `crown` | 유지. 빗방울은 다음 후보 |
| 물보라와 방울 | 여러 효과의 `sim-flake`, `line`, `solid`, 간헐천과 파도의 `pixels` | 유지. 작은 점이거나 옅은 물안개다 |
| 파문과 수면 | 물결 `rings`·`surface`, 여러 효과의 `ring`·`pool`·`puddle`, 수면을 그리는 `paint`·`pixels` | 유지. 납작한 고리가 이어져 있고 잘 읽힌다 |

## 진단한 열 개

시드 1~60의 모든 장에서 잰 **원본**의 평균이다. 읽히는 칸은 모든 층을 쌓은 그림을 이 재료가 있을 때와 없을 때로 견주어, 빨강·초록·파랑 가운데 하나라도 255 중 48 이상 다른 칸을 센 것이다. 괄호는 빛을 끈 값이다. 등급은 개발자가 정지 화면을 보고 매긴 것으로 합격선이 아니다. B는 그대로 쓸 만함, C는 역할은 하지만 모양이 약함, D는 물로 읽히지 않음이다.

| 재료 | 그려진 칸 | 어두운 배경 | 밝은 배경 | 모양 | 결정과 근거 |
| --- | --- | --- | --- | --- | --- |
| 파도 `body` | 584 | 546 (546) | 468 (468) | C | **새로 그림.** 잘 보이지만 부서지기 직전에도 속이 차 있어 물이 넘어가는 힘이 보이지 않는다 |
| 파도 `billow` | 319 | 273 (276) | 123 (125) | C | **새로 그림.** 방향이 없는 공 뭉치다. 밝은 배경에서 한 칸도 읽히지 않는 장이 51장이다 |
| 간헐천 `column` | 1,045 | 836 (842) | 391 (403) | D | **새로 그림.** 희고 단단한 칸 594칸 가운데 584칸이 한 덩이다. 솟을 때도 꺼질 때도 윗면이 자로 자른 듯하다 |
| 물 튀김 `jet` | 73 | 61 (65) | 31 (37) | C | **새로 그림.** 두 칸 굵기의 막대가 길이만 바뀐다 |
| 물 분사 `pixels` | 939 | 910 (911) | 473 (479) | C | **새로 그림.** 뿜는 쪽은 좋다. 끝이 한 줄로 잘린다 |
| 폭포 `foam` | 499 | 432 (455) | 344 (443) | B | **유지.** 숨기면 물줄기 밑이 잘려 보인다. 두 배경에서 잘 읽힌다 |
| 간헐천 `billow` | 172 | 58 (65) | 45 (54) | C | **유지.** 숨겨도 그림이 거의 같다. 꼭대기의 공 모양은 이 재료가 아니라 `solid`에 있다 |
| 물 튀김 `crown` | 320 | 261 (266) | 182 (187) | B | **유지.** 벽이 벌어지고 끝에서 방울이 떨어진다. 이 효과의 주인공이다 |
| 파도 `solid` | 1,092 | 84 (87) | 16 (18) | 판단 안 함 | **유지.** 아주 옅은 물안개다. 얼마나 짙어야 하는지 기준이 없다. 별도 연구로 넘긴다 |
| 빗방울 `crown` | 74 | 73 (69) | 73 (69) | C | **유지.** 빗살 같은 곧은 선이다. 하나가 열 칸 안팎이라 1배에서 차이가 작다. 다음 묶음의 후보 |

[1.10.0의 레이어 진단](../material-research/quality-1.10.0/layers.md)은 물 가운데 폭포만 보고 물줄기와 물안개를 모두 유지로 판정했다. 이번에도 폭포는 유지다.

### 이번에 판단한 것과 연구로 넘긴 것

| 이번에 다섯 원칙으로 판단한 것 | 물 연구가 필요한 것 |
| --- | --- |
| 힘이 가는 쪽으로 모양이 서는가. 파도의 앞면, 기둥의 끝, 줄기의 끝 | 물의 고유한 색 단계와 투명도. 지금 색을 그대로 썼다 |
| 같은 덩어리가 되풀이되는가. 거품의 공 | 물안개와 김의 짙기. 파도와 분수, 간헐천의 `solid` |
| 닿는 장과 반응이 맞는가. 물마루가 닿는 36번에 물굴이 무너지는가 | 물결과 파문의 퍼지는 속도, 얕은 물과 깊은 물의 차이 |
| 무엇이 먼저 사라지는가. 몸통, 거품, 물방울의 순서 | 쿼터뷰와 탑뷰의 파도와 폭포 |
| 반복의 이음매가 튀지 않는가 | A 화풍의 물 기준작. 아직 하나도 없다 |

번개, 얼음, 불, 연기의 색과 시간은 옮기지 않았다. 새 그림은 원본의 물 색 여덟 단계와 원본의 시간만 쓴다.

## 새 그림

그림은 모두 같은 격자다. 행은 위에서부터 어두운 배경의 원본, 검토판, 밝은 배경의 원본, 검토판이다. 열은 왼쪽부터 시간 순서이고 두 배로 키웠다.

### 부서지는 파도 · 속이 파여 말리는 파도, 뜯겨 넘어가는 거품

- **몸통**　뒷면은 원본의 완만한 경사다. 앞면은 가파르게 서며 속이 파이고, 앞쪽 물이 발치에서 끌려 올라간다. 물마루가 떨어지는 동안 그 아래에 어두운 물굴이 보인다. 36번에 물마루가 닿으면 물굴이 닿은 쪽부터 무너져 앞쪽에서 끓고, 원본과 같은 때에 가라앉는다.
- **거품**　날아가는 동안은 나는 쪽으로 늘어난 한 덩어리다. 나이가 들면 안쪽부터 구멍이 나고, 물에 내려앉으면 납작하게 깔린다. 나오는 때와 수, 날아가는 길, 마지막 한 칸이 사라지는 때까지 원본과 같다.
- **둘의 사이**　서로 다른 재료다. 하나만 고르고 하나만 되돌린다. 함께 써도 각자의 칸이 달라지지 않는다.

![파도의 몸통. 시드 6의 16, 24, 30, 35, 38, 42번](../archive/a-style/water-batch-1-wave.png)

![파도의 거품. 시드 6의 38, 42, 46, 52, 58, 64번](../archive/a-style/water-batch-1-foam.png)

![두 검토판을 함께 쓴 파도. 시드 6의 24, 30, 35, 40, 46, 56번](../archive/a-style/water-batch-1-both.png)

### 간헐천 · 갈래로 치솟는 물기둥

굵기와 높이가 다른 다섯 갈래가 밑동에서는 한 몸이고 위로 갈수록 벌어진다. 갈래마다 뾰족하게 끝난다. 솟는 순간에는 굵고, 그 뒤 불룩한 물살이 아래에서 위로 지나간다. 힘이 빠지면 갈래가 끊어지며 내려앉는다. 솟는 때와 높이, 꼭대기의 거품, 물방울, 김은 원본과 같다.

![간헐천. 시드 4의 36, 38, 42, 60, 88, 93번](../archive/a-style/water-batch-1-column.png)

### 물 튀김 · 목이 잘록한 솟는 물줄기

넓은 밑동, 가는 목, 방울진 끝을 가진다. 내려앉을 때 목이 두세 군데에서 잘록해지다 끊어진다. 13장 동안만 나오는 작은 재료다. 솟는 때와 높이는 원본과 같다.

![물 튀김. 시드 3의 14, 16, 18, 21, 23, 25번](../archive/a-style/water-batch-1-spring.png)

### 물 분사 · 끝이 갈라지는 물줄기

뿜는 자리에서는 곧고 단단하다. 중간부터 세 갈래로 풀려 길이가 다른 뾰족한 끝이 된다. 끝에서 떨어져 나온 물덩이가 앞으로 가며 작아진다. 휘는 모양과 30장의 이음매는 원본과 같다.

![물 분사. 시드 3의 0, 5, 10, 15, 20, 25번](../archive/a-style/water-batch-1-stream.png)

## 저장 값과 되돌리기

| 효과 | 재료 | 저장 값 | 완성 효과 |
| --- | --- | --- | --- |
| 부서지는 파도 | `water/wave-crash#body` · `extracted-wave-crash-body` | `hollow-wave` | `pixelfx-water-wave-crash` |
| 부서지는 파도 | `water/wave-crash#billow` · `extracted-wave-crash-billow` | `torn-foam` | `pixelfx-water-wave-crash` |
| 부서지는 파도 | 둘 함께 | 재료는 위의 두 값 | `hollow-wave-torn-foam` |
| 간헐천 | `water/geyser#column` · `extracted-geyser-column` | `surging-column` | `pixelfx-water-geyser` |
| 물 튀김 | `water/splash#jet` · `extracted-splash-jet` | `necked-jet` | `pixelfx-water-splash` |
| 물 분사 | `water/water-jet#pixels` · `extracted-water-jet-pixels` | `frayed-stream` | `pixelfx-water-water-jet` |

값이 없으면 원본이다. 완성 효과는 버전을 하나만 담으므로 함께 쓰는 값이 따로 있다. **함께 쓰는 값 `hollow-wave-torn-foam`은 완성 효과의 목록에 있다.** 거품 하나의 값 `torn-foam`은 어느 목록에도 없고, 검토할 때 받은 파일을 열 때만 쓰인다. 새 완성 효과는 만들지 않았고 원본에 없던 재료 조합도 만들지 않았다.

## 편집기에서 시험

**확정된 파도의 몸통과 물 분사의 물줄기**는 목록에 있다. **몸통과 거품을 함께 쓴 파도**는 완성 효과 ‘Wave crash’의 목록에만 있다. 재료를 고르는 창, 레이어 속성과 완성 효과 속성의 **그림 버전**에서 고른다.

**나머지 셋**은 목록에 없다. 비교 화면에서 **검토판 파일 받기**로 받아 [VFX 제작](../../pages/easy.html?layers=1)의 **열기**로 연다. 확정된 그림의 단추는 **선택판 파일 받기**다. 재료 하나와 전체의 파일이 따로 있다. 연 뒤 속성의 **그림 버전**에서 **원본**을 고르면 되돌아가고, 실행 취소로 다시 온다. 원본 파일도 옆에서 받는다.

## 시드 60개에서 잰 값

시드 1~60의 모든 장에서 **원본 → 검토판**으로 쟀다. 칸이 있는 장의 평균이다.

| 함께 본 것 | 파도의 몸통 | 파도의 거품 | 물기둥 | 솟는 물줄기 | 물 분사 |
| --- | --- | --- | --- | --- | --- |
| 그려진 칸 | 584 → 629 | 319 → 340 | 1,045 → 918 | 73 → 89 | 939 → 1,002 |
| 희고 단단한 칸 | 87 → 85 | 218 → **163** | 594 → **368** | 42 → 48 | 447 → 425 |
| 그중 한 덩이로 붙은 것 | 74 → 72 | 75 → 71 | 584 → **266** | 41 → 43 | 410 → **362** |
| 전체에서 읽히는 칸 · 어두운 배경 | 546 → 561 | 273 → 288 | 836 → 791 | 61 → 80 | 910 → 965 |
| 전체에서 읽히는 칸 · 밝은 배경 | 468 → 501 | 123 → **171** | 391 → **480** | 31 → 41 | 473 → **552** |
| 빛을 끄고 · 어두운 배경 | 546 → 561 | 276 → 291 | 842 → 795 | 65 → 80 | 911 → 965 |
| 빛을 끄고 · 밝은 배경 | 468 → 502 | 125 → 174 | 403 → 495 | 37 → 46 | 479 → 559 |
| 장마다 바뀌는 칸 | 162 → 242 | 220 → 228 | 328 → 424 | 15 → 37 | 524 → 728 |
| 한 칸도 읽히지 않는 장 · 밝은 배경 | 11 → 14 | 51 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| 원본보다 덜 읽히는 장 · 어두운, 밝은 배경 | 73 %, 68 % | 31 %, 13 % | 80 %, 15 % | 0 %, 0.3 % | 18 %, 4 % |

칸이 있는 장과 없는 장은 다섯 모두 원본과 같다. 희고 단단한 칸은 거의 불투명하면서 세 색이 모두 200을 넘는 칸이다. 시드 60개의 결과이며 모든 시드의 한계는 아니다.

## 약한 장면

숨기지 않고 적는다.

- **물기둥, 어두운 배경**　열 장 가운데 여덟 장이 원본보다 조금 덜 읽힌다. 평균은 5 % 적다. 흰 막대를 갈래로 나눈 값이다. 솟는 순간은 원본만큼 굵다.
- **물기둥, 바닥의 가로줄**　원본은 기둥 맨 아래 한 줄에 45칸짜리 푸른 가로줄을 늘 긋는다. 기둥 굵기를 구하는 식이 바닥 바로 밑에서 값을 잃어 생긴 줄이라 새 그림에는 넣지 않았다. 시드 여덟 개에서 이 줄은 어두운 배경에서 평균 31칸 읽혔다. 위에서 줄어든 45칸 가운데 그만큼이 이 줄이다. 원본은 고치지 않았다.
- **물기둥, 꺼질 때**　갈래가 끊어지며 원본보다 빨리 작아진다. [43의 95번](../../tools/water-batch-1/compare.html?effect=column&seed=43&frame=95)은 어두운 배경에서 253 → 46칸, [43의 97번](../../tools/water-batch-1/compare.html?effect=column&seed=43&frame=97)은 156 → 15칸이다. [17의 94번](../../tools/water-batch-1/compare.html?effect=column&seed=17&frame=94)은 밝은 배경에서도 194 → 80칸이다. 첫 장 [1의 35번](../../tools/water-batch-1/compare.html?effect=column&seed=1&frame=35)은 밝은 배경의 빛에 묻혀 20 → 1칸이다.
- **물기둥, 꼭대기의 공**　머리의 둥근 거품은 다른 재료 `solid`라 그대로다. 갈래가 난 기둥 위에 공이 얹혀 보인다.
- **파도, 속이 파이는 첫 몇 장**　앞면이 파인 만큼 칸이 줄어든다. [5의 23번](../../tools/water-batch-1/compare.html?effect=wave&seed=5&frame=23)은 어두운 배경에서 1,278 → 1,050칸, [35의 24번](../../tools/water-batch-1/compare.html?effect=wave&seed=35&frame=24)은 밝은 배경에서 1,188 → 998칸이다. 물굴이 보이는 몇 장이 평균을 끌어올린다. 나머지 장은 열 장 가운데 일곱 장꼴로 원본보다 조금 덜 읽힌다.
- **파도, 무너질 때**　끓는 자리의 흰 칸이 붙는다. [32의 40번](../../tools/water-batch-1/compare.html?effect=wave&seed=32&frame=40)은 112 → 336칸이다. 다섯 장 안에 풀린다. 끝나 갈 때는 조금 옅다. [29의 62번](../../tools/water-batch-1/compare.html?effect=wave&seed=29&frame=62)은 어두운 배경에서 40 → 28칸이다.
- **거품, 비스듬한 틈**　여러 거품이 한쪽으로 날면 찢긴 틈이 줄무늬로 늘어선다. [37의 45번](../../tools/water-batch-1/compare.html?effect=foam&seed=37&frame=45)이 가장 심하고 흰 덩이도 101 → 319칸으로 가장 크다. 거품의 40 %는 원본보다 흰 덩이가 크다.
- **거품, 내려앉은 끝**　납작하게 깔리면서 밝은 배경에서 덜 읽힌다. [36의 65번](../../tools/water-batch-1/compare.html?effect=foam&seed=36&frame=65)은 82 → 43칸, [55의 65번](../../tools/water-batch-1/compare.html?effect=foam&seed=55&frame=65)은 48 → 20칸이다. 어두운 배경에서는 [12의 56번](../../tools/water-batch-1/compare.html?effect=foam&seed=12&frame=56)이 391 → 318칸이다.
- **물 튀김**　작다. 전체 화면에서는 끝의 방울과 끊어지는 목만 달라 보인다. [5의 16번](../../tools/water-batch-1/compare.html?effect=spring&seed=5&frame=16)은 방울진 끝이 커서 흰 덩이가 49 → 74칸이다. 빛을 끄면 [5의 21번](../../tools/water-batch-1/compare.html?effect=spring&seed=5&frame=21)처럼 목이 끊어지는 장이 원본보다 많아야 다섯 칸 덜 읽힌다.
- **물 분사**　원본의 끝이 우연히 굵은 장에서는 덜 읽힌다. [19의 27번](../../tools/water-batch-1/compare.html?effect=stream&seed=19&frame=27)은 어두운 배경에서 1,117 → 955칸, [28의 10번](../../tools/water-batch-1/compare.html?effect=stream&seed=28&frame=10)은 밝은 배경에서 542 → 470칸이다. [42의 12번](../../tools/water-batch-1/compare.html?effect=stream&seed=42&frame=12)은 흰 덩이가 427 → 477칸이다.
- **물 분사, 남은 원본의 빛**　줄기를 따라 놓인 빛은 원본의 자리에 그대로다. 새 그림은 끝이 가늘어서 빛이 조금 넓어 보인다.
- **재료 하나의 미리보기**　거품은 왼쪽으로 두 칸, 솟는 물줄기는 양옆으로 한 칸씩 넓어진다. 전체 효과의 크기와 기준점은 그대로다.
- **간헐천의 시트**　완성 효과를 시트로 내보내면 세로가 5,624픽셀이다. 원본도 같은 크기다. 이번에 바꾸지 않았다.

## 달라지지 않은 것

- 네 효과의 원본 그림, 시간, 무작위 수의 순서, 기준점, 빛과 다른 재료. 새 그림은 무작위 수를 더 뽑지 않는다.
- 먼저 확정된 그림 105개와 앞선 검토판. 그림과 저장 값이 그대로다.
- 효과를 그리는 공통 부분과 색. 시드나 번호를 골라 고친 곳은 없다. 다른 계열의 그림은 고치지 않았다.

## 확인한 것

아래는 **검토판이었을 때**의 결과다. 등록한 뒤의 검사는 [등록 전후](#등록-전후)에 따로 적었다.

개발자의 자체 검사다. 그림을 고친 사람이 만든 검사라 독립 검증을 대신하지 않는다.

- **[새 검사](../../tests/water-batch-1.test.mjs)와 [그림을 재는 검사](../../tests/water-batch-1-look.test.mjs)**　14개와 9개. 원본, 저장 파일과 내보내는 코드가 작업 전과 같다. 비교 화면과 편집기는 칸마다 같은 그림을 그린다. 새 그림은 자기 재료에만 있고, 빛과 기준점은 원본과 같다. 원본에서 칸이 있는 장과 없는 장은 새 그림에서도 같다.
- **관련 검사**　파일 129개, 검사 1,503개가 통과했다. 실패 0, 건너뜀 0. 물 검사는 마지막 수정 뒤에 다시 돌렸다.
- **그림의 보존**　작업 747개의 16,289장과 앞선 비교 화면 552장면이 작업 전과 한 점도 다르지 않다. 내보내는 그림 버전 코드 115개도 그대로다.
- **화면**　비교 화면 여섯 개를 브라우저 자동 검사로 눌러 보았다. 표시와 링크, 이어 보기, 편집기에서 파일을 열고 되돌리고 저장하고 다시 여는 것까지다. 한 바퀴에서 빠진 장이 없고 가장 오래 머문 장은 40 ms다.
- **실제 ZIP**　비교 화면에서 받은 파일 48개의 4,344장이 화면과 칸마다 맞는다. 그림 밖으로 나간 칸은 없다. 예전 파일 26개의 ZIP도 속에 든 390개 파일이 작업 전과 같다.
- **부하가 낮을 때의 정속 재생**　파도와 간헐천, 물 분사의 원본과 검토판, 물 튀김의 검토판을 편집기에서 다섯 바퀴씩 돌렸다. 3,135장 가운데 빠진 장이 0이다. CPU는 3~9 %였다. 첫 바퀴에는 원본과 검토판 모두 한 장이 67~93 ms 머문다. 그 뒤 가장 오래 머문 장은 53 ms다.
- **한 장을 그리는 시간**　간헐천은 물기둥이 있는 동안 가운데값이 2.7 ms에서 4.5 ms로 늘었다. 나머지는 1.0~1.5 ms로 원본과 거의 같다.
- **일부러 넣은 오류**　사본에 스물여섯 가지를 하나씩 넣었다. 처음에는 하나를 놓쳤다. 거품의 마지막 칸이 원본보다 먼저 사라지는 그림이다. 작은 거품이 사라지는 때를 보는 검사를 더한 뒤 모두 알아챘다.
- **처음에 실패한 것**　① 물기둥이 터지는 순간에 원본보다 가늘어서 힘이 약해 보였다. 그때의 굵기를 키웠다. ② 거품이 세 장에서 원본보다 먼저 사라졌다. 끝나는 때를 원본에 맞췄다. ③ 솟는 물줄기의 브라우저 검사가 한 번 실패했다. 창을 여러 개 띄우면 브라우저가 캔버스를 읽어 줄 때 가끔 몇 화소를 틀리게 돌려준다. 화면이 넣은 그림 자료는 두 번 모두 같았고 원본에서도 생겼다. 같은 값이 두 번 이어 읽힌 것만 쓰도록 이 검사를 고쳤다. 비교 기준은 그대로다. 고친 뒤 480번을 되풀이해 달라진 그림이 없었다.
- **하지 않은 것**　전체 회귀, 웹·Godot 일괄 검사, CPU를 꽉 채운 재생, 사람의 1배속 시청, 독립 기술 검증.

## 등록 전후

2026년 12월 25일에 등록했다. 파도의 몸통과 물 분사의 물줄기가 목록에 올랐고 이름표에서 ‘검토 중’이 빠졌다. 나머지 셋은 목록에 없다. 그리는 코드, 저장 값, 색, 빛, 시점, 기준점, 파일 이름과 링크는 그대로다. 약한 장면으로 적은 곳도 고치지 않았다. 같은 날 등록한 열한 가지의 [범위와 검사](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/TASKS.md#선택-버전-열한-가지의-확정)는 한곳에 적었다.

같은 날 이어서 두 그림을 함께 쓴 완성 효과 `hollow-wave-torn-foam`을 등록했다. 완성 효과의 목록에만 올랐다. 재료를 층으로 쌓으면 거품은 여전히 검토판이라 목록에 없다. [추가로 확정한 넷](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/TASKS.md#선택-버전-네-가지의-추가-확정)의 범위와 검사도 한곳에 적었다.

## 제작자 판정

| 재료 | 결정 | 1배 정속에서 본 결과와 구간 |
| --- | --- | --- |
| 파도의 몸통 `hollow-wave` | **선택 버전으로 확정.** 2026년 12월 25일에 제작자가 승인했고 같은 날 등록했다 | 기록 없음. 승인만 전달받았다 |
| 파도의 거품 `torn-foam` | 미확정. 하나만 쓰는 것은 승인하지 않았다. 검토용으로 남긴다 | 기록 없음 |
| 몸통과 거품을 함께 쓴 완성 효과 `hollow-wave-torn-foam` | **완성 효과만 선택 버전으로 확정.** 2026년 12월 25일에 제작자가 승인했고 같은 날 등록했다. 거품 하나는 포함하지 않는다 | 기록 없음. 승인만 전달받았다 |
| 간헐천의 물기둥 `surging-column` | 미확정. 검토용으로 남긴다 | 기록 없음 |
| 솟는 물줄기 `necked-jet` | 미확정. 검토용으로 남긴다 | 기록 없음 |
| 물 분사의 물줄기 `frayed-stream` | **선택 버전으로 확정.** 2026년 12월 25일에 제작자가 승인했고 같은 날 등록했다 | 기록 없음. 승인만 전달받았다 |

**승인 전에 개발자가 적은 의견이다.** 추천은 다섯 모두 선택 버전이었다. 나아진 폭은 파도의 몸통과 간헐천의 물기둥이 가장 크다. 거품은 찢긴 틈의 줄무늬가, 물기둥은 빨리 꺼지는 끝이 걸리므로 1배속으로 먼저 볼 것을 권한다. 물 튀김의 줄기는 작아서 원본을 그대로 써도 큰 차이가 없다.

기본값은 원본이고 직접 고를 때만 적용한다. 승인만 전달받았으며 시청 여부와 감상은 전달받지 않았다.
