# 바람 첫 묶음 · 나뭇잎 폭풍과 눈보라의 선택판, 회오리바람의 검토판

[다섯 원칙](SUMMARY.md#다섯-원칙) · [제작 양식](WORKSHEET.md) · [바람 재료 8종 모아 보기](../../tools/material-research/index.html?family=wind) · [진행 상황](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/TASKS.md#바람-첫-묶음--네-재료--둘은-선택-버전-확정) · [별도 바람 연구 계획](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/pending/1.9.0.md)

**2026년 12월 25일** · 바람으로 분류한 세 효과의 재료 여덟 개를 모두 진단했다. **넷은 새로 그렸고 넷은 원본을 그대로 쓴다.** 같은 날 제작자가 나뭇잎 폭풍의 발밑 바람과 눈보라의 바람 띠를 [선택 버전으로 확정했다](#제작자-판정). 회오리바람의 흙먼지와 윗구름은 **미확정 검토판**으로 남아 목록에 나오지 않는다. 기본값은 모두 원본이고 직접 고를 때만 적용된다. 이 기록의 ‘검토판’은 검토할 때 원본과 견준 새 그림을 말한다. 개발자는 정지 화면과 자동 측정으로만 확인했다. 사람이 1배속으로 본 기록은 없다.

| 재료 | 원본의 약점 | 새 그림 |
| --- | --- | --- |
| 회오리바람의 흙먼지 `nature/tornado#solid` | 크기가 비슷한 투명한 원이 겹친다 | 발치에 쓸려 도는 흙먼지 |
| 회오리바람의 윗구름 `nature/tornado#crown` | 굵기가 비슷한 고리 열여섯 개가 접시처럼 쌓인다 | 감겨 드는 구름 띠 |
| 나뭇잎 폭풍의 발밑 바람 `nature/leaf-storm#swirl` | 옅은 원과 끊긴 점선이라 거의 보이지 않는다 | 발밑을 쓸고 도는 바람 |
| 눈보라 소용돌이의 바람 띠 `ice/blizzard-vortex#streaks` | 넓은 위쪽에서 띠가 점으로 흩어진다 | 끊기지 않고 감기는 바람 띠 |

눈보라의 **확정된 눈안개**(`swept-mist`)는 고치지 않았다. 새 바람 띠와 함께 쓴 비교가 따로 있다.

## 바로 보기

[비교 화면](../../tools/wind-batch-1/compare.html)은 네 재료를 같은 시드와 프레임으로 나란히 보여 준다. 왼쪽이 원본, 가운데가 새 그림, 오른쪽이 이 재료를 숨긴 그림이다. 위 줄은 재료 하나, 아래 줄은 완성 효과이고 어두운 배경과 밝은 배경이 위아래로 있다. 크기는 1배로 열린다.

| 재료 | 대표 장면 · 시드와 번호 | 1배속 재생 | 빛 끔과 가까이 | 약한 장면 |
| --- | --- | --- | --- | --- |
| **회오리 발치의 흙먼지** | [4의 8번](../../tools/wind-batch-1/compare.html?effect=dust&seed=4&frame=8) · [4의 24번](../../tools/wind-batch-1/compare.html?effect=dust&seed=4&frame=24) · [4의 45번](../../tools/wind-batch-1/compare.html?effect=dust&seed=4&frame=45) | [시드 4](../../tools/wind-batch-1/compare.html?effect=dust&seed=4&frame=0&play=1) · [17](../../tools/wind-batch-1/compare.html?effect=dust&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/wind-batch-1/compare.html?effect=dust&seed=53&frame=0&light=0&play=1) | [4의 20번, 빛 끔](../../tools/wind-batch-1/compare.html?effect=dust&seed=4&frame=20&light=0) · [4의 20번, 4배](../../tools/wind-batch-1/compare.html?effect=dust&seed=4&frame=20&zoom=4) | [40의 37번](../../tools/wind-batch-1/compare.html?effect=dust&seed=40&frame=37) · [37의 25번](../../tools/wind-batch-1/compare.html?effect=dust&seed=37&frame=25) · [40의 18번](../../tools/wind-batch-1/compare.html?effect=dust&seed=40&frame=18) |
| **회오리의 윗구름** | [4의 8번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=4&frame=8) · [4의 24번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=4&frame=24) · [4의 37번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=4&frame=37) | [시드 4](../../tools/wind-batch-1/compare.html?effect=cloud&seed=4&frame=0&play=1) · [17](../../tools/wind-batch-1/compare.html?effect=cloud&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/wind-batch-1/compare.html?effect=cloud&seed=53&frame=0&light=0&play=1) | [4의 20번, 빛 끔](../../tools/wind-batch-1/compare.html?effect=cloud&seed=4&frame=20&light=0) · [4의 20번, 4배](../../tools/wind-batch-1/compare.html?effect=cloud&seed=4&frame=20&zoom=4) | [34의 41번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=34&frame=41) · [25의 30번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=25&frame=30) · [32의 27번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=32&frame=27) |
| **나뭇잎 폭풍의 발밑 바람** | [5의 12번](../../tools/wind-batch-1/compare.html?effect=eddy&seed=5&frame=12) · [5의 30번](../../tools/wind-batch-1/compare.html?effect=eddy&seed=5&frame=30) · [5의 60번](../../tools/wind-batch-1/compare.html?effect=eddy&seed=5&frame=60) | [시드 5](../../tools/wind-batch-1/compare.html?effect=eddy&seed=5&frame=0&play=1) · [17](../../tools/wind-batch-1/compare.html?effect=eddy&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/wind-batch-1/compare.html?effect=eddy&seed=53&frame=0&light=0&play=1) | [5의 20번, 빛 끔](../../tools/wind-batch-1/compare.html?effect=eddy&seed=5&frame=20&light=0) · [5의 20번, 4배](../../tools/wind-batch-1/compare.html?effect=eddy&seed=5&frame=20&zoom=4) | [5의 42번](../../tools/wind-batch-1/compare.html?effect=eddy&seed=5&frame=42) · [22의 48번](../../tools/wind-batch-1/compare.html?effect=eddy&seed=22&frame=48) |
| **눈보라의 바람 띠** | [17의 8번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=17&frame=8) · [17의 24번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=17&frame=24) · [17의 45번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=17&frame=45) | [시드 17](../../tools/wind-batch-1/compare.html?effect=gusts&seed=17&frame=0&play=1) · [53](../../tools/wind-batch-1/compare.html?effect=gusts&seed=53&frame=0&play=1) · [5, 빛 끔](../../tools/wind-batch-1/compare.html?effect=gusts&seed=5&frame=0&light=0&play=1) | [17의 16번, 빛 끔](../../tools/wind-batch-1/compare.html?effect=gusts&seed=17&frame=16&light=0) · [17의 16번, 4배](../../tools/wind-batch-1/compare.html?effect=gusts&seed=17&frame=16&zoom=4) | [21의 0번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=21&frame=0) · [51의 32번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=51&frame=32) · [25의 42번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=25&frame=42) |

**함께 쓴 비교**가 둘 있다.

- **회오리바람 · 둘 함께**　왼쪽은 새 흙먼지에 원본 윗구름, 가운데는 둘 다 새 그림이다. [4의 24번](../../tools/wind-batch-1/compare.html?effect=twister&seed=4&frame=24) · [4의 37번](../../tools/wind-batch-1/compare.html?effect=twister&seed=4&frame=37) · [1배속](../../tools/wind-batch-1/compare.html?effect=twister&seed=4&frame=0&play=1)
- **눈보라 · 확정된 눈안개와**　왼쪽은 확정된 눈안개에 원본 바람 띠, 가운데는 확정된 눈안개와 확정된 바람 띠다. [17의 16번](../../tools/wind-batch-1/compare.html?effect=snow&seed=17&frame=16) · [17의 45번](../../tools/wind-batch-1/compare.html?effect=snow&seed=17&frame=45) · [1배속](../../tools/wind-batch-1/compare.html?effect=snow&seed=17&frame=0&play=1)

네 재료 모두 끝없이 돈다. 이음매는 여기서 본다. 흙먼지 [58번](../../tools/wind-batch-1/compare.html?effect=dust&seed=4&frame=58) · [59번](../../tools/wind-batch-1/compare.html?effect=dust&seed=4&frame=59) · [0번](../../tools/wind-batch-1/compare.html?effect=dust&seed=4&frame=0) · [1번](../../tools/wind-batch-1/compare.html?effect=dust&seed=4&frame=1) / 윗구름 [58번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=4&frame=58) · [59번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=4&frame=59) · [0번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=4&frame=0) · [1번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=4&frame=1) / 발밑 바람 [70번](../../tools/wind-batch-1/compare.html?effect=eddy&seed=5&frame=70) · [71번](../../tools/wind-batch-1/compare.html?effect=eddy&seed=5&frame=71) · [0번](../../tools/wind-batch-1/compare.html?effect=eddy&seed=5&frame=0) · [1번](../../tools/wind-batch-1/compare.html?effect=eddy&seed=5&frame=1) / 바람 띠 [58번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=17&frame=58) · [59번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=17&frame=59) · [0번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=17&frame=0) · [1번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=17&frame=1)

**숨긴 그림에는 파일이 없다.** 완성 효과에서 한 재료의 칸만 뺀 그림이라 작업 파일에 담을 수 없다. [물 첫 묶음](WATER-BATCH-1.md#바로-보기)과 같은 이유로 받기 단추를 두지 않았다. 원본과 검토판 파일은 화면과 칸마다 같다.

## 여덟 개의 진단

시드 세 개의 모든 장에서 잰 **원본**의 평균이다. 기본 시드와 5, 17을 썼고, 기본이 그 가운데 하나면 53을 더했다. 읽히는 칸은 완성 효과와 똑같이 모든 층을 쌓은 그림을 이 재료가 있을 때와 없을 때로 견주어, 빨강·초록·파랑 가운데 하나라도 255 중 48 이상 다른 칸을 센 것이다. 등급은 개발자가 정지 화면을 보고 매긴 것으로 합격선이 아니다. B는 그대로 쓸 만함, C는 역할은 하지만 모양이 약함, D는 바람으로 읽히지 않음이다.

| 재료 | 맡은 일 | 그려진 칸 | 어두운 배경 | 밝은 배경 | 모양 | 결정과 근거 |
| --- | --- | --- | --- | --- | --- | --- |
| 회오리 `solid` 흙먼지 | **운반되는 입자** | 745 | 131 | 280 | D | **새로 그림.** 투명한 원의 테두리가 겹쳐 비눗방울처럼 보인다. 도는 방향이 없다 |
| 회오리 `crown` 윗구름 | 흐름 | 1,726 | 911 | 1,568 | C | **새로 그림.** 잘 보이지만 같은 고리가 되풀이된다. 깔때기와도 떨어져 보인다 |
| 나뭇잎 폭풍 `swirl` 발밑 바람 | 흐름과 옅은 먼지 | 169 | 29 | 29 | D | **새로 그림.** 그린 칸 여섯 가운데 하나만 읽힌다 |
| 눈보라 `streaks` 바람 띠 | 흐름 | 153 | 148 | 62 | C | **새로 그림.** 아래에서는 이어지고, 반지름이 큰 위에서는 점선이 된다 |
| 회오리 `pixels` 바람 띠와 흙 알갱이 | 흐름과 **운반되는 입자** | 749 | 317 | 410 | B | **유지.** 바람 띠 58가닥이 깔때기를 감는 방향과 앞뒤를 이미 잘 보여 준다. 바닥에서 튀는 알갱이도 이 재료다. 새 흙먼지는 이 알갱이 밑을 받치기만 한다 |
| 회오리 `body` 깔때기 | 흐름의 몸 | 2,659 | 510 | 818 | B | **유지.** 반투명한 기둥이다. 띠와 나뭇잎이 앞에서 읽히도록 뒤로 물러난 그림이라, 진하게 고치면 간섭한다 |
| 회오리 `line` | 바람이 아님 | 2 | 1 | 1 | 판단 안 함 | **유지.** 180장 가운데 15장에만 나오는 번개 줄기다. 바람의 기준으로 고칠 재료가 아니다 |
| 눈보라 `body` 공기 기둥 | 흐름의 몸 | 2,185 | 599, 빛을 끄면 215 | 1 | C | **유지, 연구로 넘김.** 밝은 배경에서 거의 보이지 않고 유리잔처럼 매끈하다. 자기 빛을 함께 가진 재료라 모양만 바꿀 수 없다. 눈 섞인 공기가 얼마나 짙어야 하는지 기준도 없다 |

눈보라의 `solid`는 바람이 아니라 얼음과 눈으로 분류한 재료이고 이미 확정된 그림이 있다. 이번 범위에서 뺐다.

### 이번에 판단한 것과 연구로 넘긴 것

| 이번에 다섯 원칙으로 판단한 것 | 바람 연구가 필요한 것 |
| --- | --- |
| 무엇이 주인공인가. 회오리는 깔때기의 띠, 나뭇잎 폭풍은 나뭇잎, 눈보라는 눈이 주인공이고 새 그림은 그 밑을 받친다 | 눈 섞인 공기와 흙 섞인 공기의 짙기와 색. 눈보라 `body`와 회오리 `body` |
| 힘이 가는 쪽으로 모양이 서는가. 도는 쪽으로 늘어난 먼지, 가운데로 감겨 드는 구름 | 바람이 세지고 약해질 때의 빠르기 변화. 지금은 모두 일정하게 돈다 |
| 같은 덩어리가 되풀이되는가. 투명한 원과 같은 고리 | 보이지 않는 바람을 무엇으로 보일지. 띠, 먼지, 물건의 비율 |
| 흐름이 끊기거나 이음매가 튀지 않는가 | 회오리가 생기고 사라지는 모습, 쿼터뷰와 탑뷰 |
| 확정된 그림과 간섭하지 않는가. 눈안개 | A 화풍의 바람 기준작. 아직 하나도 없다 |

번개, 얼음, 불, 연기, 물의 색과 시간은 옮기지 않았다. 새 그림은 각 원본의 색 단계와 원본의 시간만 쓴다.

## 새 그림

그림은 모두 같은 격자다. 행은 위에서부터 어두운 배경의 원본, 검토판, 밝은 배경의 원본, 검토판이다. 열은 왼쪽부터 시간 순서이고 두 배로 키웠다.

### 회오리바람 · 발치에 쓸려 도는 흙먼지

먼지 하나하나를 지나온 길을 따라 늘어뜨리고, 모두를 한 장의 찢어진 덩어리로 묶었다. 윗면은 밝고 아랫면은 어둡다. 오래된 먼지는 옅어지는 대신 결을 따라 찢어진다. 뒤쪽 절반은 깔때기 뒤에서 한 단계 어둡게 돈다. 먼지의 수와 자리, 크기, 나오고 사라지는 때, 도는 빠르기는 원본과 같다.

![회오리바람의 흙먼지. 시드 4의 8, 16, 24, 32, 45, 52번](../archive/a-style/wind-batch-1-dust.png)

### 회오리바람 · 감겨 드는 구름 띠

굵은 두 갈래가 가장자리에서 가운데로 감겨 들고, 바깥에는 짧은 조각이 돌고, 아래쪽 띠가 깔때기로 이어진다. 앞쪽은 뒤쪽보다 밝다. 번쩍이는 장에서는 위로 향한 면이 가장 밝아지고 아랫면은 어둡게 남는다. 그래서 번쩍여도 모양이 하얗게 지워지지 않는다. 구름의 자리와 지름, 도는 방향, 번쩍이는 때는 원본과 같다.

![회오리바람의 윗구름. 시드 4의 8, 16, 24, 37, 45, 52번](../archive/a-style/wind-batch-1-cloud.png)

두 재료는 서로 다르다. 하나만 고르고 하나만 되돌린다. 함께 써도 각자의 칸이 달라지지 않는다.

![두 검토판을 함께 쓴 회오리바람. 시드 4의 8, 16, 24, 37, 45, 52번](../archive/a-style/wind-batch-1-twister.png)

### 나뭇잎 폭풍 · 발밑을 쓸고 도는 바람

발밑의 점선을 납작하고 길게 이어진 바람으로 바꾸고, 먼지는 그 길을 따라 낮게 끌린다. 뒤쪽 절반은 인물 뒤에, 앞쪽 절반은 앞에 그려진다. 나뭇잎과 몸을 감는 띠는 고치지 않았다.

![나뭇잎 폭풍. 시드 5의 0, 12, 20, 30, 45, 60번](../archive/a-style/wind-batch-1-eddy.png)

### 눈보라 소용돌이 · 끊기지 않고 감기는 바람 띠

띠가 넓은 곳에서도 끊기지 않게 한 칸씩 이어 그린다. 셋 가운데 하나는 아랫면에 그늘이 있는 굵은 띠다. 꼬리는 점선이 아니라 조각으로 풀린다. 띠의 수와 길, 오르는 빠르기, 앞뒤는 원본과 같다.

![눈보라의 바람 띠. 시드 17의 8, 16, 24, 32, 45, 52번](../archive/a-style/wind-batch-1-gusts.png)

확정된 눈안개와 함께 쓴 그림이다. 눈안개의 칸은 바뀌지 않는다.

![확정된 눈안개와 함께 쓴 바람 띠. 시드 17의 8, 16, 24, 32, 45, 52번](../archive/a-style/wind-batch-1-snow.png)

## 저장 값과 되돌리기

| 효과 | 재료 | 저장 값 | 완성 효과 |
| --- | --- | --- | --- |
| 회오리바람 | `nature/tornado#solid` · `extracted-tornado-solid` | `swept-skirt` | `pixelfx-nature-tornado` |
| 회오리바람 | `nature/tornado#crown` · `extracted-tornado-crown` | `coiled-cloud` | `pixelfx-nature-tornado` |
| 회오리바람 | 둘 함께 | 재료는 위의 두 값 | `swept-skirt-coiled-cloud` |
| 나뭇잎 폭풍 | `nature/leaf-storm#swirl` · `extracted-leaf-storm-swirl` | `floor-eddy` | `pixelfx-nature-leaf-storm` |
| 눈보라 소용돌이 | `ice/blizzard-vortex#streaks` · `extracted-blizzard-vortex-streaks` | `long-gusts` | `pixelfx-ice-blizzard-vortex` |
| 눈보라 소용돌이 | 확정된 눈안개와 함께 | 재료는 `swept-mist`와 `long-gusts` | `swept-mist-long-gusts` |

값이 없으면 원본이다. 완성 효과는 버전을 하나만 담으므로 함께 쓰는 값이 따로 있다. **함께 쓰는 값은 목록에 올리지 않았다.** 검토할 때 받은 파일을 열 때만 쓰인다. 새 완성 효과는 만들지 않았고 원본에 없던 재료 조합도 만들지 않았다. 확정된 `swept-mist`는 눈보라의 목록에 그대로 있고, 고르거나 원본으로 되돌리는 것도 전과 같다.

## 편집기에서 시험

**확정된 발밑 바람과 바람 띠**는 목록에 있다. 재료를 고르는 창, 레이어 속성과 완성 효과 속성의 **그림 버전**에서 고른다. 눈보라의 완성 효과에서는 눈안개와 바람 띠 가운데 하나만 고른다. 둘을 함께 쓰려면 재료를 층으로 쌓아 층마다 고르거나, 비교 화면에서 전체 파일을 받는다.

**회오리바람의 둘**은 목록에 없다. 비교 화면에서 **검토판 파일 받기**로 받아 [VFX 제작](../../pages/easy.html?layers=1)의 **열기**로 연다. 확정된 그림의 단추는 **선택판 파일 받기**다. 재료 하나와 전체의 파일이 따로 있다. 연 뒤 속성의 **그림 버전**에서 **원본**을 고르면 되돌아가고, 실행 취소로 다시 온다. 원본 파일도 옆에서 받는다.

## 시드 60개에서 잰 값

시드 1~60의 모든 장에서 **원본 → 검토판**으로 쟀다.

| 함께 본 것 | 흙먼지 | 윗구름 | 발밑 바람 | 바람 띠 |
| --- | --- | --- | --- | --- |
| 그려진 칸 | 775 → 625 | 1,678 → 1,786 | 168 → 167 | 159 → 278 |
| 희고 단단한 칸 | 0 → 0 | 20 → **0** | 0 → 0 | 49 → 79 |
| 그중 한 덩이로 붙은 것 | 0 → 0 | 8 → 0 | 0 → 0 | 8 → 21 |
| 전체에서 읽히는 칸 · 어두운 배경 | 138 → **510** | 895 → **1,052** | 31 → **157** | 147 → **272** |
| 전체에서 읽히는 칸 · 밝은 배경 | 288 → **539** | 1,535 → 1,569 | 31 → **140** | 63 → **143** |
| 빛을 끄고 · 어두운 배경 | 138 → 510 | 895 → 1,052 | 31 → 157 | 147 → 272 |
| 빛을 끄고 · 밝은 배경 | 289 → 539 | 1,537 → 1,571 | 31 → 140 | 71 → 155 |
| 장마다 바뀌는 칸 | 24 → 215 | 244 → 425 | 42 → 130 | 221 → 327 |
| 한 칸도 읽히지 않는 장 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| 원본보다 덜 읽히는 장 · 어두운, 밝은 배경 | 0 %, 0.03 % | 10 %, **41 %** | 0 %, 0 % | 0 %, 0 % |

빈 장은 원본에도 검토판에도 없다. 그려진 칸과 흰 칸, 바뀌는 칸은 재료 하나를 편집기에서 연 그림에서, 전체에서 읽히는 칸은 완성 효과에서 셌다. 희고 단단한 칸은 거의 불투명하면서 세 색이 모두 200을 넘는 칸이다. 시드 60개의 결과이며 모든 시드의 한계는 아니다.

## 약한 장면

숨기지 않고 적는다.

- **흙먼지, 정지 화면의 단단함**　투명한 원을 불투명한 덩어리로 바꾼 값이다. 멈춘 그림에서는 흙덩이나 바위처럼 보이는 장이 있다. 가장 무거운 [40의 18번](../../tools/wind-batch-1/compare.html?effect=dust&seed=40&frame=18)은 깔때기의 발치를 가린다. 어두운 배경에서 읽히는 칸이 155 → 952다. 움직일 때도 무거워 보이는지는 사람이 1배속으로 봐야 한다.
- **흙먼지, 얇은 장**　먼지가 한꺼번에 늙으면 많이 찢어진다. [40의 37번](../../tools/wind-batch-1/compare.html?effect=dust&seed=40&frame=37)은 그려진 칸이 713 → 286이다. [37의 25번](../../tools/wind-batch-1/compare.html?effect=dust&seed=37&frame=25)은 밝은 배경에서 316 → 308칸이라 원본과 거의 같다.
- **윗구름, 밝은 배경**　평균은 비슷하지만 장마다 다르다. 다섯 장 가운데 두 장은 원본보다 덜 읽힌다. [25의 30번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=25&frame=30)이 1,885 → 1,323칸으로 가장 크게 준다. 두 갈래가 옆으로 누울 때 구름이 얇아진다.
- **윗구름, 어두운 배경**　평균은 895 → 1,052칸으로 늘었지만 열 장 가운데 한 장은 덜 읽힌다. 번쩍인 뒤의 [34의 41번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=34&frame=41)이 1,415 → 1,032칸으로 가장 크게 준다. [32의 27번](../../tools/wind-batch-1/compare.html?effect=cloud&seed=32&frame=27)은 817칸으로 가장 적게 읽힌다. 원본은 777칸이다.
- **윗구름, 도는 모양**　굵은 갈래가 둘이라 앞으로 올 때와 옆으로 갈 때 실루엣이 달라진다. 원본의 고리는 늘 비슷했다. 덜컥거려 보이는지는 1배속으로 봐야 한다.
- **발밑 바람**　작다. 전체 화면의 1배에서는 발밑이 조금 또렷해지는 정도다. [5의 42번](../../tools/wind-batch-1/compare.html?effect=eddy&seed=5&frame=42)은 그려진 칸이 28 → 66으로 가장 적고, [22의 48번](../../tools/wind-batch-1/compare.html?effect=eddy&seed=22&frame=48)은 먼지가 겹쳐 가장 두껍다.
- **바람 띠, 밝은 배경의 발치**　눈보라의 아래쪽은 원본의 빛이 하얗게 덮는다. [21의 0번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=21&frame=0)은 13 → 27칸만 읽힌다. 띠가 가장 적은 장은 [51의 32번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=51&frame=32)이고 55 → 74칸이다.
- **바람 띠, 흰 앞머리**　굵은 띠의 앞머리가 다른 띠와 붙는 장이 있다. [25의 42번](../../tools/wind-batch-1/compare.html?effect=gusts&seed=25&frame=42)은 흰 덩이가 5 → 101칸이다.
- **눈보라의 공기 기둥**　유리잔 같은 모양은 `body`라 그대로다. 띠가 또렷해진 만큼 기둥의 매끈함이 더 눈에 띌 수 있다.
- **흙먼지의 색**　색 묶음을 바꿔도 흙먼지는 따라 바뀌지 않는다. 원본도 흙 색을 따로 가진다. 나머지 셋은 원본처럼 고른 색을 따른다.
- **재료 하나의 색 보정**　편집기에서 원본 윗구름과 바람 띠를 재료로 추가하면 기본으로 켜지는 보정이 있다. 윗구름은 가장자리를 밝히고 아래를 어둡게 하고, 바람 띠는 작은 빈틈을 잇는다. 검토판을 고르면 이 보정은 쉰다. 앞서 확정한 얼음 가시와 같은 규칙이다. 보정의 세기는 파일에 남고, 원본으로 되돌리면 다시 적용된다. 완성 효과에는 이 보정이 원래 없다.
- **재료 하나의 미리보기**　윗구름은 왼쪽으로 다섯 칸, 오른쪽으로 네 칸, 위로 한 칸, 아래로 두 칸 넓어진다. 전체 효과의 크기와 기준점은 그대로다.

## 달라지지 않은 것

- 세 효과의 원본 그림, 시간, 무작위 수의 순서, 기준점, 빛과 다른 재료. 새 그림은 원본의 무작위 수를 더 뽑지 않는다.
- 먼저 확정된 그림 105개와 앞선 검토판. 그림과 저장 값이 그대로다. 눈보라의 확정된 눈안개와 미확정 눈덩이(`snow-clumps`)도 같다.
- 효과를 그리는 공통 부분과 색. 시드나 번호를 골라 고친 곳은 없다. 다른 계열의 그림은 고치지 않았다.

## 확인한 것

아래는 **검토판이었을 때**의 결과다. 등록한 뒤의 검사는 [등록 전후](#등록-전후)에 따로 적었다.

개발자의 자체 검사다. 그림을 고친 사람이 만든 검사라 독립 검증을 대신하지 않는다.

- **[새 검사](../../tests/wind-batch-1.test.mjs)와 [그림을 재는 검사](../../tests/wind-batch-1-look.test.mjs)**　15개와 10개. 원본, 저장 파일과 내보내는 코드가 작업 전과 같다. 비교 화면과 편집기는 칸마다 같은 그림을 그린다. 새 그림은 자기 재료에만 있고, 빛과 기준점은 원본과 같다. 확정된 눈안개와 새 바람 띠를 따로 넣고 빼도 서로의 칸이 바뀌지 않는다.
- **관련 검사**　파일 131개, 검사 1,529개가 통과했다. 실패 0, 건너뜀 0. 고친 검사 파일은 마지막 수정 뒤에 다시 돌렸다.
- **그림의 보존**　작업 747개의 16,284장과 앞선 비교 화면 572장면이 작업 전과 한 점도 다르지 않다. 내보내는 그림 버전 코드 121개도 그대로다.
- **화면**　비교 화면 여섯 개를 브라우저 자동 검사로 눌러 보았다. 표시와 링크, 이어 보기, 편집기에서 파일을 열고 되돌리고 저장하고 다시 여는 것까지다. 한 바퀴에서 빠진 장이 없고 가장 오래 머문 장은 41 ms다.
- **실제 ZIP**　비교 화면에서 받은 파일 44개의 2,736장이 화면과 칸마다 맞는다. 그림 밖으로 나간 칸은 없다. 예전 파일 26개의 ZIP도 속에 든 390개 파일이 작업 전과 같다.
- **부하가 낮을 때의 정속 재생**　세 효과의 원본과 검토판, 눈안개와 함께 쓴 눈보라를 편집기에서 다섯 바퀴씩 돌렸다. 2,220장 가운데 빠진 장이 0이다. CPU는 3~8 %였다. 첫 바퀴에는 원본과 검토판 모두 한 장이 80~107 ms 머문다. 그 뒤 가장 오래 머문 장은 41 ms다.
- **한 장을 그리는 시간**　회오리바람의 가운데값이 원본 1.7 ms에서 두 검토판을 함께 쓸 때 2.9 ms로 늘었다. 나뭇잎 폭풍은 1.0 → 1.2 ms, 눈보라는 1.5 → 1.6 ms다.
- **일부러 넣은 오류**　사본에 스물여섯 가지를 하나씩 넣었고 모두 알아챘다. 처음에 하나를 놓쳤는데, 한 장을 빼는 조건을 잘못 적어 실제로는 아무 장도 빠지지 않은 것이었다. 조건을 바로잡아 다시 넣었다.
- **처음에 실패한 것**　① 흙먼지가 바위나 새 둥지처럼 보였다. 결을 가늘게 하고 더 찢었다. ② 윗구름의 가운데가 밝은 배경에서 너무 검고, 번쩍일 때 전체가 하얗게 날아갔다. 가운데는 비치게 하고 아랫면은 어둡게 남겼다. ③ 전체에서 읽히는 칸을 처음에는 편집기의 색 보정이 켜진 층으로 재서 윗구름의 원본을 실제보다 어둡게 쟀다. 완성 효과와 같은 조건으로 고쳐 위의 값을 모두 다시 쟀다. ④ 얼음 검사의 기대 목록 다섯 곳이 새 검토판과 보정이 쉬는 두 재료를 몰라 실패했다. 목록에 더했고 판정 기준은 그대로다.
- **하지 않은 것**　전체 회귀, 웹·Godot 일괄 검사, CPU를 꽉 채운 재생, 사람의 1배속 시청, 독립 기술 검증.

## 등록 전후

2026년 12월 25일에 등록했다. 나뭇잎 폭풍의 발밑 바람과 눈보라의 바람 띠가 목록에 올랐고 이름표에서 ‘검토 중’이 빠졌다. 회오리바람의 둘과, 두 가지 함께 쓰는 값은 목록에 없다. 먼저 확정된 눈안개는 목록에 그대로 있다. 그리는 코드, 저장 값, 색, 빛, 시점, 기준점, 파일 이름과 링크는 그대로다. 약한 장면으로 적은 곳도 고치지 않았다. 같은 날 등록한 열한 가지의 [범위와 검사](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/TASKS.md#선택-버전-열한-가지의-확정)는 한곳에 적었다.

## 제작자 판정

| 재료 | 결정 | 1배 정속에서 본 결과와 구간 |
| --- | --- | --- |
| 회오리바람의 흙먼지 `swept-skirt` | 미확정. 검토용으로 남긴다. 발치 가림과 진흙 덩이를 고친 [보완판](SECOND-BATCH-1.md#회오리바람--발치에-쓸려-도는-흙먼지-2차)이 따로 있다 | 기록 없음 |
| 회오리바람의 윗구름 `coiled-cloud` | 미확정. 검토용으로 남긴다. 밝은 배경을 고친 [보완판](SECOND-BATCH-1.md#회오리바람--감겨-드는-구름-띠-2차)이 따로 있다 | 기록 없음 |
| 나뭇잎 폭풍의 발밑 바람 `floor-eddy` | **선택 버전으로 확정.** 2026년 12월 25일에 제작자가 승인했고 같은 날 등록했다 | 기록 없음. 승인만 전달받았다 |
| 눈보라의 바람 띠 `long-gusts` | **선택 버전으로 확정.** 2026년 12월 25일에 제작자가 승인했고 같은 날 등록했다 | 기록 없음. 승인만 전달받았다 |

**승인 전에 개발자가 적은 의견이다.** 추천은 넷 모두 선택 버전이었다. 나아진 폭은 회오리의 흙먼지와 눈보라의 바람 띠가 크다. 윗구름은 읽히는 칸보다 모양이 달라진 것이라 취향이 갈릴 수 있다. 흙먼지는 무거워 보이는지, 윗구름은 도는 실루엣이 덜컥거리는지가 걸리므로 1배속으로 먼저 볼 것을 권한다. 발밑 바람은 작아서 원본을 그대로 써도 전체 인상은 크게 다르지 않다.

기본값은 원본이고 직접 고를 때만 적용한다. 승인만 전달받았으며 시청 여부와 감상은 전달받지 않았다.
