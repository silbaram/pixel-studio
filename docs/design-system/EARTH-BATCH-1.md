# 흙·바위 첫 묶음 · 두 균열의 선택판과 바위·흙덩이·땅 조각의 검토판

[다섯 원칙](SUMMARY.md#다섯-원칙) · [제작 양식](WORKSHEET.md) · [흙·바위 재료 124종 모아 보기](../../tools/material-research/index.html?family=earth) · [진행 상황](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/TASKS.md#흙바위-첫-묶음--여섯-재료--두-균열만-선택-버전-확정)

**2026년 12월 25일** · 분류표의 흙·바위 재료 124개를 자동으로 재서 나누고, 지면에서 시작하는 효과의 재료 12개를 자세히 진단했다. **여섯은 새로 그렸고 여섯은 원본을 유지한다.** 나머지 112개는 이번에 고치지 않았다. 같은 날 제작자가 지면 강타의 균열과 무거운 착지의 균열을 [선택 버전으로 확정했다](#제작자-판정). 나머지 넷은 **미확정 검토판**으로 남아 목록에 나오지 않는다. 기본값은 모두 원본이고 직접 고를 때만 적용된다. 이 기록의 ‘검토판’은 검토할 때 원본과 견준 새 그림을 말한다. 개발자는 정지 화면과 자동 측정으로만 확인했다. 사람이 1배속으로 본 기록은 없다.

| 재료 | 원본의 약점 | 새 그림 |
| --- | --- | --- |
| 지면 강타의 바위 `impacts/ground-slam#rock` | 크기가 비슷한 공이 구슬처럼 한 줄로 늘어선다 | 각지게 깨져 튀는 바위 조각 |
| 지면 강타의 균열 `impacts/ground-slam#line` | 맞은 자리에서 끊겨 있고, 식으면 어두운 배경에 묻힌다 | 한가운데서 갈라지는 지면 |
| 무거운 착지의 균열 `impacts/heavy-landing#line` | 어두운 배경에서 점 몇 개로만 보인다 | 발밑에서 갈라지는 지면 |
| 흙 폭발의 흙덩이 `explosions/dirt-explosion#rock` | 흙이 아니라 반쪽이 밝은 공으로 보이고, 떨어져도 그대로다 | 부스러지며 떨어지는 흙덩이 |
| 대지 가시의 파편 `nature/earth-spike#draw-rock` | 작고 둥근 돌이 다닥다닥 붙는다 | 면이 보이는 바위 파편 |
| 지진의 땅 조각 `nature/quake#draw-rock` | 같은 벽돌이 같은 간격과 기울기로 울타리처럼 선다 | 제각각 솟아 기운 땅 조각 |

다섯 효과에는 이미 **확정된 먼지**가 있다. 고치지 않았고, 새 그림과 함께 쓴 비교가 따로 있다.

## 바로 보기

| 재료 | 대표 장면 · 시드와 번호 | 1배속 재생 | 빛 끔과 가까이 | 약한 장면 |
| --- | --- | --- | --- | --- |
| **지면 강타의 바위 조각** | [5의 6번](../../tools/earth-batch-1/compare.html?effect=stones&seed=5&frame=6) · [5의 18번](../../tools/earth-batch-1/compare.html?effect=stones&seed=5&frame=18) · [5의 45번](../../tools/earth-batch-1/compare.html?effect=stones&seed=5&frame=45) | [시드 5](../../tools/earth-batch-1/compare.html?effect=stones&seed=5&frame=0&play=1) · [17](../../tools/earth-batch-1/compare.html?effect=stones&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/earth-batch-1/compare.html?effect=stones&seed=53&frame=0&light=0&play=1) | [5의 18번, 빛 끔](../../tools/earth-batch-1/compare.html?effect=stones&seed=5&frame=18&light=0) · [5의 18번, 4배](../../tools/earth-batch-1/compare.html?effect=stones&seed=5&frame=18&zoom=4) | [48의 18번](../../tools/earth-batch-1/compare.html?effect=stones&seed=48&frame=18) · [52의 17번](../../tools/earth-batch-1/compare.html?effect=stones&seed=52&frame=17) |
| **지면 강타의 균열** | [5의 6번](../../tools/earth-batch-1/compare.html?effect=cracks&seed=5&frame=6) · [5의 27번](../../tools/earth-batch-1/compare.html?effect=cracks&seed=5&frame=27) · [5의 60번](../../tools/earth-batch-1/compare.html?effect=cracks&seed=5&frame=60) | [시드 5](../../tools/earth-batch-1/compare.html?effect=cracks&seed=5&frame=0&play=1) · [17](../../tools/earth-batch-1/compare.html?effect=cracks&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/earth-batch-1/compare.html?effect=cracks&seed=53&frame=0&light=0&play=1) | [5의 27번, 빛 끔](../../tools/earth-batch-1/compare.html?effect=cracks&seed=5&frame=27&light=0) · [5의 27번, 4배](../../tools/earth-batch-1/compare.html?effect=cracks&seed=5&frame=27&zoom=4) | [4의 2번](../../tools/earth-batch-1/compare.html?effect=cracks&seed=4&frame=2) · [31의 1번](../../tools/earth-batch-1/compare.html?effect=cracks&seed=31&frame=1) |
| **무거운 착지의 균열** | [14의 6번](../../tools/earth-batch-1/compare.html?effect=landing&seed=14&frame=6) · [14의 24번](../../tools/earth-batch-1/compare.html?effect=landing&seed=14&frame=24) · [14의 36번](../../tools/earth-batch-1/compare.html?effect=landing&seed=14&frame=36) | [시드 14](../../tools/earth-batch-1/compare.html?effect=landing&seed=14&frame=0&play=1) · [17](../../tools/earth-batch-1/compare.html?effect=landing&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/earth-batch-1/compare.html?effect=landing&seed=53&frame=0&light=0&play=1) | [14의 24번, 빛 끔](../../tools/earth-batch-1/compare.html?effect=landing&seed=14&frame=24&light=0) · [14의 24번, 4배](../../tools/earth-batch-1/compare.html?effect=landing&seed=14&frame=24&zoom=4) | [13의 7번](../../tools/earth-batch-1/compare.html?effect=landing&seed=13&frame=7) · [48의 1번](../../tools/earth-batch-1/compare.html?effect=landing&seed=48&frame=1) |
| **흙 폭발의 흙덩이** | [3의 6번](../../tools/earth-batch-1/compare.html?effect=clods&seed=3&frame=6) · [3의 12번](../../tools/earth-batch-1/compare.html?effect=clods&seed=3&frame=12) · [3의 36번](../../tools/earth-batch-1/compare.html?effect=clods&seed=3&frame=36) | [시드 3](../../tools/earth-batch-1/compare.html?effect=clods&seed=3&frame=0&play=1) · [17](../../tools/earth-batch-1/compare.html?effect=clods&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/earth-batch-1/compare.html?effect=clods&seed=53&frame=0&light=0&play=1) | [3의 12번, 빛 끔](../../tools/earth-batch-1/compare.html?effect=clods&seed=3&frame=12&light=0) · [3의 12번, 4배](../../tools/earth-batch-1/compare.html?effect=clods&seed=3&frame=12&zoom=4) | [31의 28번](../../tools/earth-batch-1/compare.html?effect=clods&seed=31&frame=28) · [22의 32번](../../tools/earth-batch-1/compare.html?effect=clods&seed=22&frame=32) |
| **대지 가시의 바위 파편** | [5의 18번](../../tools/earth-batch-1/compare.html?effect=rubble&seed=5&frame=18) · [5의 60번](../../tools/earth-batch-1/compare.html?effect=rubble&seed=5&frame=60) · [5의 84번](../../tools/earth-batch-1/compare.html?effect=rubble&seed=5&frame=84) | [시드 5](../../tools/earth-batch-1/compare.html?effect=rubble&seed=5&frame=0&play=1) · [17](../../tools/earth-batch-1/compare.html?effect=rubble&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/earth-batch-1/compare.html?effect=rubble&seed=53&frame=0&light=0&play=1) | [5의 60번, 빛 끔](../../tools/earth-batch-1/compare.html?effect=rubble&seed=5&frame=60&light=0) · [5의 60번, 4배](../../tools/earth-batch-1/compare.html?effect=rubble&seed=5&frame=60&zoom=4) | [37의 12번](../../tools/earth-batch-1/compare.html?effect=rubble&seed=37&frame=12) · [1의 90번](../../tools/earth-batch-1/compare.html?effect=rubble&seed=1&frame=90) |
| **지진의 땅 조각** | [12의 18번](../../tools/earth-batch-1/compare.html?effect=slabs&seed=12&frame=18) · [12의 36번](../../tools/earth-batch-1/compare.html?effect=slabs&seed=12&frame=36) · [12의 69번](../../tools/earth-batch-1/compare.html?effect=slabs&seed=12&frame=69) | [시드 12](../../tools/earth-batch-1/compare.html?effect=slabs&seed=12&frame=0&play=1) · [17](../../tools/earth-batch-1/compare.html?effect=slabs&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/earth-batch-1/compare.html?effect=slabs&seed=53&frame=0&light=0&play=1) | [12의 27번, 빛 끔](../../tools/earth-batch-1/compare.html?effect=slabs&seed=12&frame=27&light=0) · [12의 27번, 4배](../../tools/earth-batch-1/compare.html?effect=slabs&seed=12&frame=27&zoom=4) | [58의 28번](../../tools/earth-batch-1/compare.html?effect=slabs&seed=58&frame=28) · [42의 9번](../../tools/earth-batch-1/compare.html?effect=slabs&seed=42&frame=9) |

**확정된 먼지와 함께 쓴 비교**가 다섯 있다. 효과의 모든 재료를 층으로 쌓은 그림이라 파일로도 똑같이 받는다.

- **지면 강타**　왼쪽은 확정된 먼지와 확정된 균열에 원본 바위, 가운데는 거기에 검토 중인 바위다. [5의 18번](../../tools/earth-batch-1/compare.html?effect=slam&seed=5&frame=18) · [5의 45번](../../tools/earth-batch-1/compare.html?effect=slam&seed=5&frame=45) · [1배속](../../tools/earth-batch-1/compare.html?effect=slam&seed=5&frame=0&play=1)
- **무거운 착지**　왼쪽은 확정된 먼지에 원본 균열, 가운데는 확정된 먼지와 확정된 균열이다. [14의 18번](../../tools/earth-batch-1/compare.html?effect=landed&seed=14&frame=18) · [14의 36번](../../tools/earth-batch-1/compare.html?effect=landed&seed=14&frame=36) · [1배속](../../tools/earth-batch-1/compare.html?effect=landed&seed=14&frame=0&play=1)
- **흙 폭발**　왼쪽은 확정된 먼지 두 가지에 원본 흙덩이, 가운데는 거기에 새 흙덩이다. [3의 12번](../../tools/earth-batch-1/compare.html?effect=blast&seed=3&frame=12) · [3의 36번](../../tools/earth-batch-1/compare.html?effect=blast&seed=3&frame=36) · [1배속](../../tools/earth-batch-1/compare.html?effect=blast&seed=3&frame=0&play=1)
- **대지 가시**　왼쪽은 확정된 먼지에 원본 파편, 가운데는 확정된 먼지에 새 파편이다. [5의 18번](../../tools/earth-batch-1/compare.html?effect=pierced&seed=5&frame=18) · [5의 72번](../../tools/earth-batch-1/compare.html?effect=pierced&seed=5&frame=72) · [1배속](../../tools/earth-batch-1/compare.html?effect=pierced&seed=5&frame=0&play=1)
- **지진**　왼쪽은 확정된 먼지에 원본 땅 조각, 가운데는 확정된 먼지에 새 땅 조각이다. [12의 27번](../../tools/earth-batch-1/compare.html?effect=rift&seed=12&frame=27) · [12의 60번](../../tools/earth-batch-1/compare.html?effect=rift&seed=12&frame=60) · [1배속](../../tools/earth-batch-1/compare.html?effect=rift&seed=12&frame=0&play=1)

**숨긴 그림의 파일**은 두 경우가 다르다. 앞의 여섯 비교에서 오른쪽은 완성 효과에서 한 재료의 칸만 뺀 그림이라 작업 파일에 담을 수 없다. 그래서 받기 단추가 없다. 확정된 먼지와 함께 쓴 다섯 비교는 층을 쌓은 파일이라, 편집기에서 그 층의 **켜짐**을 눌러 끄면 오른쪽과 같은 그림이 된다.

## 124개를 어떻게 나눴나

50개 효과의 124개를 시드 세 개의 모든 장에서 쟀다. 각 재료가 있을 때와 없을 때의 완성 효과를 견주어, 빨강·초록·파랑 가운데 하나라도 255 중 48 이상 다른 칸을 **읽히는 칸**으로 셌다. 아래 비율은 그려진 칸 가운데 읽히는 칸의 몫이다.

| 갈래 | 수 | 잰 결과 | 이번 처리 |
| --- | --- | --- | --- |
| 바위와 파편 | 20 | 어두운 배경에서 대개 34~55 % | 지면에서 시작하는 7개를 진단. **4개 새로 그림** |
| 균열과 구덩이 | 10 | 어두운 배경에서 13~59 %, 바위 낙하의 선만 91 %. 지면 강타와 무거운 착지의 균열은 22~25 % | 4개를 진단. **2개 새로 그림** |
| 먼지 | 38 | 어두운 배경에서 대부분 20 % 아래 | 고치지 않음. 연기·먼지 계열의 기준으로 따로 볼 재료다. 확정된 3개(`stamped-dust`, `landing-dust`, `sunken-dust`)는 그대로 |
| 흙과 돌 알갱이 | 31 | 어두운 배경에서 38~93 %, 대부분 50 % 이상 | 충분하다. 고치지 않음 |
| 그을음 | 9 | 어두운 배경에서 1~64 %, 밝은 배경에서 49~97 % | 고치지 않음. 불과 번개가 남기는 자국이라 그쪽과 함께 볼 재료다 |
| 나머지. 튀는 점, 고리, 번쩍임, 흙벽 | 16 | 재료마다 다름 | 1개를 진단. 고치지 않음 |

**고른 기준**은 셋이다. ① 바위와 균열 가운데 읽히는 몫이 낮은 쪽이다. ② 지면에서 시작한다. ③ 완성 효과가 있어 실제 합성으로 견줄 수 있다. 읽히는 몫이 더 낮은 `moves/earth-stomp#solid`(16 %)는 완성 효과가 없어 뒤로 미뤘다. 124개를 모두 개선했다는 뜻이 아니다.

## 열두 개의 진단

기본 시드와 5, 17을 쓴 **원본**의 평균이다. 기본이 그 가운데 하나면 53을 더했다. 등급은 개발자가 정지 화면을 보고 매긴 것으로 합격선이 아니다. B는 그대로 쓸 만함, C는 역할은 하지만 모양이 약함, D는 흙이나 바위로 읽히지 않음이다.

| 재료 | 그려진 칸 | 어두운 배경 | 밝은 배경 | 모양 | 결정과 근거 |
| --- | --- | --- | --- | --- | --- |
| 지면 강타 `rock` | 423 | 180 | 353 | C | **새로 그림.** 지름이 비슷한 공이다. 내려앉으면 구슬 줄이 되고, 끝에는 점으로 흩어진다 |
| 지면 강타 `line` | 308 | 73 | 210 | C | **새로 그림.** 힘이 가장 센 한가운데가 비어 있다. 식은 균열은 어두운 배경에서 색이 같다 |
| 무거운 착지 `line` | 72 | 16 | 55 | D | **새로 그림.** 그린 칸 다섯 가운데 하나만 읽힌다 |
| 흙 폭발 `rock` | 452 | 200 | 370 | D | **새로 그림.** 반쪽이 밝은 공이다. 흙이 부서지거나 쌓이지 않는다 |
| 대지 가시 `draw-rock` | 719 | 243 | 490 | C | **새로 그림.** 돌기둥은 크고 각진데 파편은 작은 공이라 같은 돌로 보이지 않는다 |
| 지진 `draw-rock` | 619 | 258 | 492 | C | **새로 그림.** 길이, 두께, 기울기가 같은 판이 되풀이된다 |
| 대지 가시 `draw-shard` | 1,039 | 552 | 754 | B | **유지.** 주인공인 돌기둥이다. 면과 결, 높이 차가 이미 뚜렷하다 |
| 바위 낙하 `draw-rock` | 338 | 155 | 267 | B | **유지.** 큰 바위의 면이 넓고 깨진 조각도 크기가 다르다 |
| 지진 `pixels` | 845 | 322 | 653 | B | **유지.** 달아오른 틈이 이 효과의 주인공이고 이어져 있다 |
| 흙 폭발 `crater` | 426 | 205 | 360 | B | **유지.** 넓고 낮은 구덩이가 한 덩어리로 읽힌다 |
| 지면 강타 `crater` | 60 | 10 | 21 | C | **유지.** 작은 긁힌 자국이다. 새 균열이 같은 자리를 덮어 따로 고칠 이유가 줄었다 |
| 무거운 착지 `rock` | 141 | 47 | 137 | C | **유지.** 지름 3~5칸의 자갈이다. 각진 그림을 만들어 보았으나 전체에서 거의 달라 보이지 않아 버렸다 |

### 이번에 판단한 것과 연구로 넘긴 것

| 이번에 다섯 원칙으로 판단한 것 | 흙·바위 연구가 필요한 것 |
| --- | --- |
| 힘이 시작되는 자리가 이어져 있는가. 맞은 자리의 균열 | 마른 흙, 젖은 흙, 모래, 암석의 튀는 높이와 멈추는 시간 차이 |
| 큰 것과 작은 것이 나뉘는가. 조각의 크기 차 | 바위가 땅에 부딪힐 때 다시 깨지거나 튀어 오르는 모습. 지금은 원본의 길을 그대로 쓴다 |
| 면이 보이는가. 빛을 받는 윗면과 어두운 옆면 | 균열과 구덩이의 깊이. 쿼터뷰와 탑뷰에서의 모양 |
| 떨어진 뒤가 이어지는가. 눕기, 무너지기, 묻히기 | 부서진 자리가 화면에 얼마나 오래 남아야 하는가 |
| 확정된 먼지와 나뉘어 보이는가 | A 화풍의 흙·바위 기준작. 아직 하나도 없다 |

불, 번개, 얼음, 물, 연기의 색과 시간은 옮기지 않았다. 새 그림은 각 원본의 색 단계와 원본의 시간만 쓴다.

## 새 그림

그림은 모두 같은 격자다. 행은 위에서부터 어두운 배경의 원본, 검토판, 밝은 배경의 원본, 검토판이다. 열은 왼쪽부터 시간 순서다.

### 지면 강타 · 각지게 깨져 튀는 바위 조각

덩어리, 쐐기, 납작한 조각, 가시, 그루터기의 다섯 모양이다. 면이 만나는 등줄기를 두어 밝은 면과 어두운 면이 나뉜다. 큰 조각은 원본보다 크고 작은 조각은 작다. 떨어지면 한 변으로 눕고, 마지막에는 점으로 흩어지지 않고 땅에 묻힌다. 튀는 때와 수, 나는 길, 도는 빠르기는 원본과 같다.

![지면 강타의 바위 조각. 시드 5의 6, 12, 18, 27, 45, 72번](../archive/a-style/earth-batch-1-stones.png)

### 지면 강타 · 한가운데서 갈라지는 지면

좌우 한 갈래씩이 맞은 자리까지 이어져 넓게 벌어지고, 끝으로 갈수록 한 줄로 가늘어진다. 갈라진 땅의 앞쪽 가장자리가 빛을 받아 식은 뒤에도 보인다. 마지막에는 끝부터 닫힌다. 갈라지는 길과 때, 달아오른 정도는 원본의 값이다.

![지면 강타의 균열. 시드 5의 3, 12, 27, 45, 60, 81번](../archive/a-style/earth-batch-1-cracks.png)

### 무거운 착지 · 발밑에서 갈라지는 지면

위와 같은 그림을 좁고 짧게 쓴다. 뜨거운 색은 없다. 먼지가 걷힌 뒤 발밑의 금이 한 줄로 이어져 보인다.

![무거운 착지의 균열. 시드 14의 3, 9, 18, 24, 33, 40번](../archive/a-style/earth-batch-1-landing.png)

### 흙 폭발 · 부스러지며 떨어지는 흙덩이

울퉁불퉁한 흙덩이가 지나온 길에 부스러기를 흘린다. 떨어지면 낮은 흙더미로 무너져 가라앉는다. 먼지와 색이 비슷해 아래와 옆에 어두운 테를 둘렀다.

![흙 폭발의 흙덩이. 시드 3의 6, 12, 21, 33, 54, 81번](../archive/a-style/earth-batch-1-clods.png)

### 대지 가시 · 면이 보이는 바위 파편

지면 강타의 조각과 같은 방식으로 그리고 이 효과의 돌 색을 쓴다. 무너질 때 큰 조각이 작은 조각 사이에 남아 돌기둥이 부서진 것으로 읽힌다. 돌기둥 자체는 원본이다.

![대지 가시의 바위 파편. 시드 5의 15, 20, 42, 63, 72, 88번](../archive/a-style/earth-batch-1-rubble.png)

### 지진 · 제각각 솟아 기운 땅 조각

판마다 길이, 두께, 기울기가 다르다. 한쪽 끝은 땅에 두고 다른 쪽이 솟는다. 밝은 윗면과 세로로 금이 간 옆면이 나뉜다. 틈이 닫히면 점으로 옅어지지 않고 땅속으로 가라앉는다. 함께 튀는 돌은 지면 강타의 조각과 같은 방식이다.

![지진의 땅 조각. 시드 12의 9, 21, 36, 57, 72, 79번](../archive/a-style/earth-batch-1-slabs.png)

## 저장 값과 되돌리기

| 효과 | 재료 | 저장 값 | 완성 효과 |
| --- | --- | --- | --- |
| 지면 강타 | `impacts/ground-slam#rock` · `extracted-ground-slam-rock` | `slam-stones` | `pixelfx-impacts-ground-slam` |
| 지면 강타 | `impacts/ground-slam#line` · `extracted-ground-slam-line` | `slam-cracks` | `pixelfx-impacts-ground-slam` |
| 무거운 착지 | `impacts/heavy-landing#line` · `extracted-heavy-landing-line` | `landing-cracks` | `pixelfx-impacts-heavy-landing` |
| 흙 폭발 | `explosions/dirt-explosion#rock` · `extracted-dirt-explosion-rock` | `crumbling-clods` | `pixelfx-explosions-dirt-explosion` |
| 대지 가시 | `nature/earth-spike#draw-rock` · `extracted-earth-spike-draw-rock` | `spike-rubble` | `pixelfx-nature-earth-spike` |
| 지진 | `nature/quake#draw-rock` · `extracted-quake-draw-rock` | `heaved-slabs` | `pixelfx-nature-quake` |

값이 없으면 원본이다. **함께 쓰는 값은 만들지 않았다.** 완성 효과는 버전을 하나만 담으므로, 확정된 먼지와 함께 쓰거나 바위와 균열을 함께 쓰려면 재료를 층으로 쌓는다. 층마다 따로 고르고 따로 되돌린다. 새 완성 효과나 새 재료 조합도 만들지 않았다. 확정된 먼지는 목록에 그대로 있다.

## 편집기에서 시험

**확정된 두 균열**은 목록에 있다. 재료를 고르는 창, 레이어 속성과 완성 효과 속성의 **그림 버전**에서 고른다.

**나머지 넷**은 목록에 없다. 비교 화면에서 **검토판 파일 받기**로 받아 [VFX 제작](../../pages/easy.html?layers=1)의 **열기**로 연다. 확정된 그림의 단추는 **선택판 파일 받기**다. 재료 하나와 전체의 파일이 따로 있다. 연 뒤 속성의 **그림 버전**에서 **원본**을 고르면 되돌아가고, 실행 취소로 다시 온다. 원본 파일도 옆에서 받는다.

## 시드 60개에서 잰 값

시드 1~60에서 원본이 보이는 모든 장을 **원본 → 검토판**으로 쟀다. 이 표는 **재료 여섯의 비교**, 곧 완성 효과 안에서 잰 값이다. 확정된 먼지와 함께 쓴 다섯 비교의 값은 [따로](#확정된-먼지와-함께-쓴-다섯-비교의-값) 적었다. 서로 바꿔 쓰지 않는다.

| 함께 본 것 | 강타 바위 | 강타 균열 | 착지 균열 | 흙덩이 | 가시 파편 | 땅 조각 |
| --- | --- | --- | --- | --- | --- | --- |
| 그려진 칸 | 409 → 357 | 330 → 470 | 66 → 108 | 466 → 495 | 708 → 799 | 688 → 749 |
| 희고 단단한 칸 | 0 → 0 | 4 → 6 | 0 → 0 | 0 → 0 | 1 → 1 | 0 → 0 |
| 전체에서 읽히는 칸 · 어두운 배경 | 173 → 188 | 82 → **166** | 15 → **39** | 210 → **278** | 239 → **453** | 282 → **366** |
| 전체에서 읽히는 칸 · 밝은 배경 | 338 → **292** | 234 → **350** | 51 → **82** | 384 → 394 | 482 → **587** | 550 → 624 |
| 빛을 끄고 · 어두운 배경 | 174 → 188 | 85 → 170 | 15 → 39 | 211 → 279 | 239 → 453 | 282 → 366 |
| 빛을 끄고 · 밝은 배경 | 339 → 294 | 238 → 358 | 51 → 82 | 384 → 395 | 483 → 588 | 550 → 625 |
| 장마다 바뀌는 칸 | 66 → 83 | 13 → 19 | 1 → 2 | 172 → 266 | 134 → 288 | 57 → 87 |
| 원본보다 덜 읽히는 장 · 어두운, 밝은 배경 | **28 %**, **72 %** | 0 %, 0.1 % | 0 %, 0.04 % | 7 %, **59 %** | 0.04 %, 0.3 % | 2 %, 12 % |

그려진 칸과 흰 칸, 바뀌는 칸은 재료 하나의 그림에서, 전체에서 읽히는 칸은 모든 층을 쌓은 그림에서 셌다. 희고 단단한 칸은 거의 불투명하면서 세 색이 모두 200을 넘는 칸이다. 원본에 그림이 있는 장이 검토판에서 비는 경우는 없다. 시드 60개의 결과이며 모든 시드의 한계는 아니다.

흙 폭발의 흙덩이 비교는 60번 무렵부터 화면의 칸을 직접 센 값과 조금 다르다. 확인한 장에서 가장 큰 차이는 16칸이다([5의 75번](../../tools/earth-batch-1/compare.html?effect=clods&seed=5&frame=75), 밝은 배경의 원본 177칸과 161칸). 원본의 다른 재료가 옅어질 때 점이 찍히는 자리가 완성 효과와 층에서 다르기 때문이다. 나머지 다섯 비교는 확인한 장에서 모두 같다.

### 확정된 먼지와 함께 쓴 다섯 비교의 값

이 다섯은 재료를 층으로 쌓은 파일이다. 층마다 통째로 앞뒤가 정해지므로, 조각 사이에 먼지가 끼어드는 완성 효과와 가려지는 자리가 다르다. 그래서 위의 표와 값이 다르다. 아래는 화면 아래 줄의 그림을 같은 파일에서 이 재료만 끈 그림과 견주어 센 값이다. 1배, 빛 켬이고 순서는 **어두운 배경 / 밝은 배경**이다.

| 비교 | 시드 1~60의 평균 · 원본 → 검토판 | 원본보다 덜 읽히는 장 | 확인 장면 | 그 장면의 값 |
| --- | --- | --- | --- | --- |
| 지면 강타 · 바위 | 123 / 242 → 136 / **204** | 31 %, **75 %** | [52의 17번](../../tools/earth-batch-1/compare.html?effect=slam&seed=52&frame=17) | 161 / 244 → 133 / 161 |
| 무거운 착지 · 균열 | 22 / 56 → **50** / **91** | 0 %, 0 % | [13의 7번](../../tools/earth-batch-1/compare.html?effect=landed&seed=13&frame=7) | 43 / 68 → 62 / 89 |
| 흙 폭발 · 흙덩이 | 191 / 355 → **255** / 360 | 5 %, **59 %** | [22의 32번](../../tools/earth-batch-1/compare.html?effect=blast&seed=22&frame=32) | 172 / 374 → 155 / 223 |
| 대지 가시 · 바위 파편 | 344 / 579 → **523** / 655 | 0.7 %, 7 % | [37의 12번](../../tools/earth-batch-1/compare.html?effect=pierced&seed=37&frame=12) | 414 / 449 → 368 / 397 |
| 지진 · 땅 조각 | 290 / 540 → **363** / 602 | 5 %, 18 % | [12의 27번](../../tools/earth-batch-1/compare.html?effect=rift&seed=12&frame=27) | 369 / 541 → 366 / 509 |

지면 강타는 양쪽에 새 균열이 들어 있어, 바위만 바뀔 때의 값이다. 확인 장면은 약한 쪽에서 골랐고 다섯 가운데 넷은 원본보다 덜 읽힌다.

## 약한 장면

숨기지 않고 적는다.

- **강타 바위, 밝은 배경**　더 읽히게 된 그림이 아니다. 같은 자리에 더 적은 칸으로 그려 밝은 배경에서는 평균 338 → 292칸으로 줄었고, 열 장 가운데 일곱 장은 원본보다 덜 읽힌다. [52의 17번](../../tools/earth-batch-1/compare.html?effect=stones&seed=52&frame=17)이 455 → 287칸으로 가장 크게 준다. 어두운 배경에서는 [48의 18번](../../tools/earth-batch-1/compare.html?effect=stones&seed=48&frame=18)이 278 → 206칸이다. 얻은 것은 모양이다.
- **강타 바위, 작은 조각**　작은 조각은 세 칸 안팎이라 면이 보이지 않고 부스러기로 보인다.
- **강타 균열, 맞는 순간**　가운데가 넓어져 희게 달아오른 덩이가 커진다. [4의 2번](../../tools/earth-batch-1/compare.html?effect=cracks&seed=4&frame=2)은 65 → 193칸으로 가장 크다. 5번부터는 흰 칸이 없다. [31의 1번](../../tools/earth-batch-1/compare.html?effect=cracks&seed=31&frame=1)처럼 첫 장은 섬광에 가려 균열이 거의 읽히지 않는다.
- **강타 균열, 식은 뒤**　어두운 배경에서 보이는 것은 틈이 아니라 빛을 받은 가장자리다. 밝은 배경에서는 가운데의 검은 틈이 원본보다 무겁다.
- **착지 균열**　작다. 전체의 1배에서는 발밑에 가는 선이 하나 생기는 정도다. [13의 7번](../../tools/earth-batch-1/compare.html?effect=landing&seed=13&frame=7)은 14 → 20칸으로 가장 적게 늘고, [48의 1번](../../tools/earth-batch-1/compare.html?effect=landing&seed=48&frame=1)은 밝은 배경에서 7 → 6칸이다.
- **흙덩이, 밝은 배경**　평균은 비슷하지만 열 장 가운데 여섯 장은 덜 읽힌다. 떨어진 흙더미가 원본의 공보다 낮기 때문이다. [22의 32번](../../tools/earth-batch-1/compare.html?effect=clods&seed=22&frame=32)이 449 → 284칸, 어두운 배경에서는 [31의 28번](../../tools/earth-batch-1/compare.html?effect=clods&seed=31&frame=28)이 191 → 147칸이다.
- **흙덩이, 뜰 때의 크기**　큰 흙덩이는 원본보다 크다. 정지 화면에서 바위처럼 무거워 보이는 장이 있다. 부스러기는 흘린 자리에 남지 않고 덩이를 따라간다. 움직일 때 자연스러운지는 1배속으로 봐야 한다.
- **가시 파편**　솟는 순간 돌기둥 앞에 겹칠 때 [37의 12번](../../tools/earth-batch-1/compare.html?effect=rubble&seed=37&frame=12)이 어두운 배경에서 264 → 239칸으로 준다. 묻힐 때는 [1의 90번](../../tools/earth-batch-1/compare.html?effect=rubble&seed=1&frame=90)이 그려진 칸 375 → 331이다. 솟을 때 밀려난 돌판 두 장은 이 재료가 아닌 층이라 원본이다.
- **땅 조각**　[58의 28번](../../tools/earth-batch-1/compare.html?effect=slabs&seed=58&frame=28)은 밝은 배경에서 852 → 699칸, 솟기 시작하는 [42의 9번](../../tools/earth-batch-1/compare.html?effect=slabs&seed=42&frame=9)은 어두운 배경에서 137 → 97칸이다. 길고 완만한 판 둘이 맞닿으면 낮은 언덕처럼 보이는 자리가 있다.
- **화면 끝, 대지 가시의 추가 잘림**　새 파편은 원본과 같은 길로 날지만 더 커서, **원본에서는 잘리지 않던 조각이 잘리는 장이 있다.** [33의 29번](../../tools/earth-batch-1/compare.html?effect=rubble&seed=33&frame=29)은 밖으로 나간 칸이 0 → 7이고 안에 남은 칸은 40이다. 31번을 지나 32번까지 이어진다. [947의 74번](../../tools/earth-batch-1/compare.html?effect=rubble&seed=947&frame=74)은 0 → 8이고 안에 남은 칸도 8이라 조각의 절반이 잘린다. 시드 60개의 5,160장에서 그림 칸의 좌우 밖으로 나간 칸은 17,543 → 21,236, 그런 장은 937 → 970이다. 검토판만 잘리는 장이 39, 원본만 잘리는 장이 6이다. 조각이 통째로 밖에 있는 장도 함께 센 값이라 모두 눈에 띄는 손실은 아니다. ZIP으로 내보낼 때 생기는 문제가 아니라 그림이 그려지는 틀의 크기 때문이고, 재료 미리보기의 위쪽 한 칸 여유로는 풀리지 않는다. 그림은 고치지 않고 한계로 남긴다.
- **색**　지면 강타와 무거운 착지의 돌은 원본부터 고유한 색이라 색 묶음을 바꿔도 따라 바뀌지 않는다. 흙 폭발, 대지 가시, 지진은 원본처럼 고른 색을 따른다.
- **재료 하나의 빈틈 보정**　편집기에서 원본 층을 추가하면 한 칸짜리 빈틈을 메우는 보정이 처음부터 켜진다. 검토판을 고르면 이 보정은 쉰다. 앞선 묶음과 같은 규칙이다. 보정의 세기는 파일에 남고, 원본으로 되돌리면 다시 적용된다. 완성 효과에는 이 보정이 원래 없다.
- **재료 하나의 미리보기**　바위 두 가지는 위로 한 칸, 착지 균열은 아래로 한 칸, 흙덩이는 왼쪽 두 칸과 오른쪽 네 칸, 땅 조각은 왼쪽으로 한 칸 넓어진다. 전체 효과의 크기와 기준점은 그대로다.

## 달라지지 않은 것

- 다섯 효과의 원본 그림, 시간, 무작위 수의 순서, 기준점, 빛과 다른 재료. 새 그림은 원본의 무작위 수를 더 뽑지 않는다. 조각의 모양은 원본이 정한 수명에서 정한다.
- 먼저 확정된 그림 105개와 앞선 검토판. 그림과 저장 값이 그대로다. 다섯 효과의 확정된 먼지도 같다.
- 효과를 그리는 공통 부분과 색. 시드나 번호를 골라 고친 곳은 없다. 다른 계열의 그림은 고치지 않았다.

## 확인한 것

아래는 **검토판이었을 때**의 결과다. 등록한 뒤의 검사는 [등록 전후](#등록-전후)에 따로 적었다.

개발자의 자체 검사다. 그림을 고친 사람이 만든 검사라 독립 검증을 대신하지 않는다.

- **[새 검사](../../tests/earth-batch-1.test.mjs)와 [그림을 재는 검사](../../tests/earth-batch-1-look.test.mjs)**　17개와 13개. 원본, 저장 파일과 내보내는 코드가 작업 전과 같다. 비교 화면과 편집기는 칸마다 같은 그림을 그리고, 화면의 수치는 보이는 그림의 칸을 센 값과 맞는다. 새 그림은 자기 재료에만 있고, 빛과 기준점은 원본과 같다. 확정된 먼지와 새 그림을 따로 넣고 빼도 서로의 칸이 바뀌지 않는다.
- **관련 검사**　파일 133개, 검사 1,558개가 통과했다. 실패 0, 건너뜀 0. 처음에는 둘이 실패했다. 연기 둘째 묶음과 흙 폭발의 옛 검사가 새 검토판을 몰랐다. 기대 목록에 새 검토판의 이름만 더했고 판정 기준은 그대로다. 고친 검사 파일은 통째로 다시 돌렸다.
- **그림의 보존**　작업 747개의 16,289장과 앞선 비교 화면 596장면이 작업 전과 한 점도 다르지 않다. 내보내는 그림 버전 코드 127개도 그대로다.
- **화면**　비교 화면 열한 개를 브라우저 자동 검사로 눌러 보았다. 표시와 링크, 이어 보기, 편집기에서 파일을 열고 되돌리고 저장하고 다시 여는 것까지다. 한 바퀴에서 빠진 장이 없고 가장 오래 머문 장은 40 ms다.
- **실제 ZIP**　비교 화면에서 받은 파일 60개의 5,532장이 화면과 칸마다 맞는다. 그림 밖으로 나간 칸은 없다. 기준점은 새 검사에서 원본과 같은지 따로 확인했다. 예전 파일 26개의 ZIP도 속에 든 390개 파일이 작업 전과 같다.
- **부하가 낮을 때의 정속 재생**　다섯 효과를 편집기에서 네 바퀴씩 돌렸다. 확정된 먼지와 새 그림을 함께 쓴 다섯 파일과 견줄 파일 셋이다. 2,976장 가운데 빠진 장이 0이다. CPU는 3~7 %였다. 첫 바퀴에는 원본에서도 한 장이 최대 93 ms 머물고, 그 뒤 가장 오래 머문 장은 55 ms다.
- **한 장을 그리는 시간**　확정된 먼지와 함께 쓴 다섯 비교에서 왼쪽과 가운데의 가운데값이다. 지면 강타 7.7 → 7.9 ms, 무거운 착지 2.0 → 2.0 ms, 흙 폭발 6.7 → 7.9 ms, 대지 가시 6.1 → 6.3 ms, 지진 3.6 → 3.8 ms다.
- **일부러 넣은 오류**　사본에 스물여덟 가지를 하나씩 넣었다. 처음에는 셋을 놓쳤다. 바위가 한 모양뿐일 때, 끝에 가라앉지 않을 때, 중간에 한 장이 비었을 때다. 모양의 수, 묻힌 높이, 이어지는 장을 직접 세는 검사를 더했고, 이제 모두 알아챈다.
- **처음에 실패한 것**　① 여섯 검토판이 완성 효과의 편집기 목록에 보이도록 잘못 등록돼 있었다. 새 검사가 잡아 숨김 목록으로 옮겼다. ② 확정된 먼지와 함께 쓴 비교에서 원본 층의 빈틈 보정이 화면에는 있고 세는 값에는 없었다. 편집기와 같은 조건으로 맞췄다. ③ 흙덩이가 처음에는 쿠키처럼 둥글고 먼지에 묻혔다. 모양을 울퉁불퉁하게 하고 어두운 테를 둘렀다. ④ 균열의 가운데가 한 덩어리로 메워졌다. 넓은 갈래를 좌우 하나씩만 두었다. ⑤ 땅 조각이 둥근 언덕처럼 보였다. 한쪽 끝을 땅에 두고 윗면과 옆면의 경계를 세웠다. ⑥ 무거운 착지의 자갈은 나아지지 않아 버렸다.
- **독립 검증 뒤 바로잡은 것**　확정된 먼지와 함께 쓴 다섯 비교에서 화면의 ‘전체 안에서’ 수치가 실제로 보이는 그림의 값이 아니었다. 화면은 층을 쌓은 파일로 그리면서, 수치는 모든 재료를 한 번에 그린 다른 그림에서 셌다. 지면 강타 52의 17번은 323 / 402 → 224 / 245로 적혔는데 실제는 161 / 244 → 133 / 161이다. 이제 보이는 그림에서 센다. 화면의 칸을 직접 세어 견주는 검사를 새 검사와 브라우저 검사에 더했다. 그림, 저장 값, 받는 파일은 바뀌지 않았다. 재료 여섯의 비교는 수치도 그대로다.
- **하지 않은 것**　전체 회귀, 웹·Godot 일괄 검사, CPU를 꽉 채운 재생, 사람의 1배속 시청. 독립 기술 검증은 개발과 따로 했고, 강타 바위와 흙덩이는 시각 판단을 유보했으며 대지 가시의 파편은 위의 추가 잘림 때문에 보류했다.

## 등록 전후

2026년 12월 25일에 등록했다. 지면 강타와 무거운 착지의 균열이 목록에 올랐고 이름표에서 ‘검토 중’이 빠졌다. 나머지 넷은 목록에 없다. 다섯 효과의 확정된 먼지는 목록에 그대로 있다. 그리는 코드, 저장 값, 색, 빛, 시점, 기준점, 파일 이름과 링크는 그대로다. 약한 장면으로 적은 곳도 고치지 않았다. 같은 날 등록한 열한 가지의 [범위와 검사](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/TASKS.md#선택-버전-열한-가지의-확정)는 한곳에 적었다.

## 제작자 판정

| 재료 | 결정 | 1배 정속에서 본 결과와 구간 |
| --- | --- | --- |
| 지면 강타의 바위 조각 `slam-stones` | 미확정. 검토용으로 남긴다 | 기록 없음 |
| 지면 강타의 균열 `slam-cracks` | **선택 버전으로 확정.** 2026년 12월 25일에 제작자가 승인했고 같은 날 등록했다 | 기록 없음. 승인만 전달받았다 |
| 무거운 착지의 균열 `landing-cracks` | **선택 버전으로 확정.** 2026년 12월 25일에 제작자가 승인했고 같은 날 등록했다 | 기록 없음. 승인만 전달받았다 |
| 흙 폭발의 흙덩이 `crumbling-clods` | 미확정. 검토용으로 남긴다. 밝은 배경을 고친 [보완판](SECOND-BATCH-1.md#흙-폭발--부스러지며-떨어지는-흙덩이-2차)이 따로 있다 | 기록 없음 |
| 대지 가시의 바위 파편 `spike-rubble` | 미확정. 검토용으로 남긴다 | 기록 없음 |
| 지진의 땅 조각 `heaved-slabs` | 미확정. 검토용으로 남긴다 | 기록 없음 |

**승인 전에 개발자가 적은 의견이다.** 추천은 여섯 모두 선택 버전이지만, 대지 가시의 파편은 [화면 끝의 추가 잘림](#약한-장면)을 받아들일지부터 정해야 한다. 나아진 폭은 대지 가시의 파편, 지면 강타의 균열, 지진의 땅 조각이 크다. 지면 강타의 바위는 읽히는 칸이 아니라 모양이 달라진 것이라 취향이 갈릴 수 있다. 흙덩이는 무거워 보이는지를 1배속으로 먼저 볼 것을 권한다. 무거운 착지의 균열은 작아서 원본을 그대로 써도 전체 인상은 크게 다르지 않다.

기본값은 원본이고 직접 고를 때만 적용한다. 승인만 전달받았으며 시청 여부와 감상은 전달받지 않았다.
