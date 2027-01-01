# 얼음 둘째 묶음 · 얼음 창과 빙결의 선택판, 얼음 파열의 검토판, 눈꽃의 원본 유지

[얼음 첫 묶음](ICE-BATCH-1.md) · [얼음 가시와 눈보라의 보완판](ICE-SECOND.md) · [얼음 기준](SUMMARY.md#얼음) · [얼음 기준작 9종](catalog.html?id=ice.flight) · [진행 상황](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/TASKS.md#얼음-둘째-묶음--네-재료--셋은-선택-버전-확정)

**2026년 12월 25일** · 첫 묶음을 재면서 약해 보였지만 손대지 않은 재료 다섯을 진단했다. **넷은 새로 그렸고 눈꽃 파열의 작은 알갱이는 원본을 그대로 쓴다.** 같은 날 제작자가 창의 서리 잔상과 냉기 입자, 빙결의 냉기를 [선택 버전으로 확정했다](#제작자-판정). 파열 조각의 테는 **미확정 검토판**으로 남아 목록에 나오지 않는다. 기본값은 모두 원본이고 직접 고를 때만 적용된다. 이 기록의 ‘검토판’은 검토할 때 원본과 견준 새 그림을 말한다. 개발자는 정지 화면과 자동 측정으로만 확인했다. 사람이 1배속으로 본 기록은 없다.

| 재료 | 결정 | 새 그림 |
| --- | --- | --- |
| 얼음 창의 서리 잔상 `ice/ice-lance#wake` | 새로 그림 | 갈래로 찢겨 흐르는 서리 |
| 얼음 창의 냉기 입자 `ice/ice-lance#mist` | 새로 그림 | 말려 떨어지는 냉기 |
| 눈꽃 파열의 조각 입자 `ice/snowflake-burst#sim-flake` | **원본 유지** | 없음 |
| 얼음 파열의 조각 테 `ice/ice-shatter#line` | 새로 그림 | 두께가 보이는 얼음 단면 |
| 빙결의 냉기 `ice/freeze#sim-vapour` | 새로 그림 | 발치로 깔리는 냉기 |

## 비교 화면

[비교 화면](../../tools/ice-batch-2/compare.html)은 다섯 재료를 같은 조건으로 보여 준다. 왼쪽부터 **원본, 새 그림, 이 재료를 숨긴 그림**이고, 같은 시드와 번호를 원본 시계(1초에 30장)로 함께 넘긴다. 위 줄이 재료만, 아래 줄이 전체다. 두 배경, 빛 켬과 끔, 1·2·4배, 1배속 재생을 고르고 작업 파일을 받는다. 원본을 유지하는 눈꽃은 원본과 숨긴 그림만 나온다. 받는 파일 가운데 [‘숨김’ 파일만 화면과 다를 수 있다](#숨긴-그림과-숨김-파일). `npm run dev`가 출력한 주소 뒤에 경로를 붙여 연다.

| 재료 | 대표 장면 · 시드와 번호 | 1배속 재생 | 빛 끔과 가까이 | 약한 장면 |
| --- | --- | --- | --- | --- |
| **창의 서리 잔상** | [13의 6번](../../tools/ice-batch-2/compare.html?effect=wake&seed=13&frame=6) · [13의 12번](../../tools/ice-batch-2/compare.html?effect=wake&seed=13&frame=12) · [13의 18번](../../tools/ice-batch-2/compare.html?effect=wake&seed=13&frame=18) | [시드 13](../../tools/ice-batch-2/compare.html?effect=wake&seed=13&frame=0&play=1) · [17](../../tools/ice-batch-2/compare.html?effect=wake&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/ice-batch-2/compare.html?effect=wake&seed=53&frame=0&light=0&play=1) | [13의 6번, 빛 끔](../../tools/ice-batch-2/compare.html?effect=wake&seed=13&frame=6&light=0) · [13의 6번, 4배](../../tools/ice-batch-2/compare.html?effect=wake&seed=13&frame=6&zoom=4) | [7의 17번](../../tools/ice-batch-2/compare.html?effect=wake&seed=7&frame=17) · [29의 17번](../../tools/ice-batch-2/compare.html?effect=wake&seed=29&frame=17) · [1의 13번](../../tools/ice-batch-2/compare.html?effect=wake&seed=1&frame=13) · [55의 19번](../../tools/ice-batch-2/compare.html?effect=wake&seed=55&frame=19) |
| **창의 냉기 입자** | [13의 6번](../../tools/ice-batch-2/compare.html?effect=mist&seed=13&frame=6) · [13의 12번](../../tools/ice-batch-2/compare.html?effect=mist&seed=13&frame=12) · [13의 18번](../../tools/ice-batch-2/compare.html?effect=mist&seed=13&frame=18) | [시드 13](../../tools/ice-batch-2/compare.html?effect=mist&seed=13&frame=0&play=1) · [17](../../tools/ice-batch-2/compare.html?effect=mist&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/ice-batch-2/compare.html?effect=mist&seed=53&frame=0&light=0&play=1) | [13의 12번, 빛 끔](../../tools/ice-batch-2/compare.html?effect=mist&seed=13&frame=12&light=0) · [13의 12번, 4배](../../tools/ice-batch-2/compare.html?effect=mist&seed=13&frame=12&zoom=4) | [59의 16번](../../tools/ice-batch-2/compare.html?effect=mist&seed=59&frame=16) · [17의 21번](../../tools/ice-batch-2/compare.html?effect=mist&seed=17&frame=21) · [6의 17번](../../tools/ice-batch-2/compare.html?effect=mist&seed=6&frame=17) |
| **눈꽃의 알갱이** · 원본 유지 | [8의 8번](../../tools/ice-batch-2/compare.html?effect=flake&seed=8&frame=8) · [8의 14번](../../tools/ice-batch-2/compare.html?effect=flake&seed=8&frame=14) · [8의 28번](../../tools/ice-batch-2/compare.html?effect=flake&seed=8&frame=28) | [시드 8](../../tools/ice-batch-2/compare.html?effect=flake&seed=8&frame=0&play=1) · [17](../../tools/ice-batch-2/compare.html?effect=flake&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/ice-batch-2/compare.html?effect=flake&seed=53&frame=0&light=0&play=1) | [8의 14번, 빛 끔](../../tools/ice-batch-2/compare.html?effect=flake&seed=8&frame=14&light=0) · [8의 14번, 4배](../../tools/ice-batch-2/compare.html?effect=flake&seed=8&frame=14&zoom=4) | [8의 20번](../../tools/ice-batch-2/compare.html?effect=flake&seed=8&frame=20) · [17의 44번](../../tools/ice-batch-2/compare.html?effect=flake&seed=17&frame=44) |
| **파열 조각의 테** | [6의 23번](../../tools/ice-batch-2/compare.html?effect=shatter&seed=6&frame=23) · [6의 27번](../../tools/ice-batch-2/compare.html?effect=shatter&seed=6&frame=27) · [6의 33번](../../tools/ice-batch-2/compare.html?effect=shatter&seed=6&frame=33) · [6의 48번](../../tools/ice-batch-2/compare.html?effect=shatter&seed=6&frame=48) | [시드 6](../../tools/ice-batch-2/compare.html?effect=shatter&seed=6&frame=0&play=1) · [17](../../tools/ice-batch-2/compare.html?effect=shatter&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/ice-batch-2/compare.html?effect=shatter&seed=53&frame=0&light=0&play=1) | [6의 33번, 빛 끔](../../tools/ice-batch-2/compare.html?effect=shatter&seed=6&frame=33&light=0) · [6의 33번, 4배](../../tools/ice-batch-2/compare.html?effect=shatter&seed=6&frame=33&zoom=4) | [26의 21번](../../tools/ice-batch-2/compare.html?effect=shatter&seed=26&frame=21) · [10의 21번](../../tools/ice-batch-2/compare.html?effect=shatter&seed=10&frame=21) · [19의 22번](../../tools/ice-batch-2/compare.html?effect=shatter&seed=19&frame=22) · [31의 62번](../../tools/ice-batch-2/compare.html?effect=shatter&seed=31&frame=62) |
| **빙결의 냉기** | [5의 30번](../../tools/ice-batch-2/compare.html?effect=freeze&seed=5&frame=30) · [5의 81번](../../tools/ice-batch-2/compare.html?effect=freeze&seed=5&frame=81) · [5의 84번](../../tools/ice-batch-2/compare.html?effect=freeze&seed=5&frame=84) · [5의 94번](../../tools/ice-batch-2/compare.html?effect=freeze&seed=5&frame=94) | [시드 5](../../tools/ice-batch-2/compare.html?effect=freeze&seed=5&frame=0&play=1) · [17](../../tools/ice-batch-2/compare.html?effect=freeze&seed=17&frame=0&play=1) · [53, 빛 끔](../../tools/ice-batch-2/compare.html?effect=freeze&seed=53&frame=0&light=0&play=1) | [5의 84번, 빛 끔](../../tools/ice-batch-2/compare.html?effect=freeze&seed=5&frame=84&light=0) · [5의 84번, 4배](../../tools/ice-batch-2/compare.html?effect=freeze&seed=5&frame=84&zoom=4) | [22의 85번](../../tools/ice-batch-2/compare.html?effect=freeze&seed=22&frame=85) · [9의 87번](../../tools/ice-batch-2/compare.html?effect=freeze&seed=9&frame=87) · [60의 81번](../../tools/ice-batch-2/compare.html?effect=freeze&seed=60&frame=81) · [22의 80번](../../tools/ice-batch-2/compare.html?effect=freeze&seed=22&frame=80) |

이웃 재료의 다른 그림과 **함께 쓴 비교**가 셋 더 있다.

| 함께 쓴 것 | 왼쪽 | 가운데 | 볼 곳 |
| --- | --- | --- | --- |
| 창의 확정된 두 그림 | 확정된 잔상, 원본 냉기 | 확정된 잔상과 냉기 | [13의 6번](../../tools/ice-batch-2/compare.html?effect=lance&seed=13&frame=6) · [13의 12번](../../tools/ice-batch-2/compare.html?effect=lance&seed=13&frame=12) · [1배속](../../tools/ice-batch-2/compare.html?effect=lance&seed=13&frame=0&play=1) |
| 파열의 확정된 부스러기 | `cube-chips`, 원본 테 | `cube-chips`, 새 테 | [6의 23번](../../tools/ice-batch-2/compare.html?effect=chips&seed=6&frame=23) · [6의 33번](../../tools/ice-batch-2/compare.html?effect=chips&seed=6&frame=33) · [1배속](../../tools/ice-batch-2/compare.html?effect=chips&seed=6&frame=0&play=1) |
| 빙결의 확정된 조각 | `cut-edges`, 원본 냉기 | `cut-edges`, 확정된 냉기 | [5의 84번](../../tools/ice-batch-2/compare.html?effect=cuts&seed=5&frame=84) · [5의 94번](../../tools/ice-batch-2/compare.html?effect=cuts&seed=5&frame=94) · [1배속](../../tools/ice-batch-2/compare.html?effect=cuts&seed=5&frame=0&play=1) |

창은 24장마다 되돌아간다. 이음매는 [23번](../../tools/ice-batch-2/compare.html?effect=wake&seed=13&frame=23) · [0번](../../tools/ice-batch-2/compare.html?effect=wake&seed=13&frame=0) · [1번](../../tools/ice-batch-2/compare.html?effect=wake&seed=13&frame=1)에서 본다.

### 숨긴 그림과 숨김 파일

원본과 검토판 파일은 여덟 비교 모두 화면과 칸마다 같다. **이 재료를 숨긴 전체 파일은 비교에 따라 다르다.** 파일 단추의 이름과 그 위의 안내에 어느 쪽인지 적혀 있다.

| 비교 | 오른쪽 아래의 그림 | 숨김 파일 | 단추 이름의 끝 |
| --- | --- | --- | --- |
| 빙결의 냉기, 확정된 조각과 함께 · 2개 | 열두 층에서 이 재료를 뺀 그림 | **화면과 같다.** 시드 5의 120장, 두 배경에서 다른 칸 0 | 화면과 같은 파일 받기 |
| 창의 잔상·냉기·둘 함께, 눈꽃, 파열의 테, 확정된 부스러기와 함께 · 6개 | 완성 효과에서 이 재료의 칸만 뺀 그림 | **화면과 다르다.** 이 재료를 뺀 나머지 층을 하나씩 쌓은 참고용 | 개별 층 참고용 파일 받기 |

완성 효과에서 한 재료만 뺀 그림은 작업 파일에 담을 수 없다. 그래서 나머지 층을 쌓은 파일로 대신하는데, 층이 겹치는 곳의 색이 완성 효과와 다르다. 기본 시드의 모든 장에서 색이 조금이라도 다른 칸은 다음과 같다. 창은 24장 가운데 20장에서 많아야 8칸, 눈꽃은 96장 가운데 49장에서 많아야 51칸이다. 파열은 84장 가운데 82장에서 많아야 193칸, 확정된 부스러기와 함께는 81장에서 많아야 234칸이다. [6의 40번](../../tools/ice-batch-2/compare.html?effect=chips&seed=6&frame=40)은 어두운 배경에서 210칸, 밝은 배경에서 211칸이다. 재료가 있고 없는 차이는 파일이 아니라 비교 화면에서 본다.

## 진단

두 배경에서 실제 크기로 합성하고, 빛을 켜고 끄고, 이 재료를 숨긴 그림과 견주었다. 아래 값은 시드 1~60의 모든 장에서 **전체 효과 안에서 이 재료 덕에 읽히는 칸**의 평균이다. 모든 층을 쌓은 그림을 이 재료가 있을 때와 없을 때로 견주어, 빨강·초록·파랑 가운데 하나라도 255 중 48 이상 다른 칸을 센다. 괄호는 빛을 끈 값이다.

| 재료의 원본 | 잰 장 | 어두운 배경 | 밝은 배경 | 한 칸도 읽히지 않는 장 · 어두운 배경, 밝은 배경 | A 화풍 기준작과 견준 점 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| 창의 서리 잔상 | 1,440 | 419 (244) | 29 (0) | 0, 0 | [비행](catalog.html?id=ice.flight)과 [잔상](catalog.html?id=ice.trail)은 겹친 푸른 줄기, 좁고 밝은 심, 뒤에서 풀리는 끝이 있다. 원본은 매끈한 띠 하나가 24장 내내 같은 자리에 있다. 장마다 바뀌는 칸이 0이다 | 약하다 |
| 창의 냉기 입자 | 1,440 | 10 (5) | 0 (0) | 252, 1,440 | 원본은 322칸을 덮지만 불투명한 양은 25칸뿐이다. 숨겨도 거의 같다 | 약하다 |
| 눈꽃의 알갱이 | 2,627 | 16 (21) | 1 (5) | 152, 1,138 | [지면 폭발](catalog.html?id=ice.burst)의 잔조각처럼 작고 또렷하다. 21칸 가운데 18칸이 희고 단단하다. 효과의 모양은 여섯 갈래 눈꽃과 육각 고리가 만든다 | **충분하다** |
| 파열 조각의 테 | 2,540 | 281 (289) | 189 (196) | 0, 14 | [블록 파쇄](catalog.html?id=ice.block)는 푸른 면이 조각을 만들고 흰색은 모서리에만 있다. 원본은 431칸 가운데 266칸이 흰색이고 그중 132칸이 한 덩이다. 잘 보이지만 흰 철사처럼 읽힌다 | 약하다 |
| 빙결의 냉기 | 6,479 | 63 (50) | 0 (0) | 1,246, 5,750 | [명중](catalog.html?id=ice.hit)의 냉기는 바닥에 낮고 넓게 깔린다. 원본은 옅은 원반이 허공에 떠 있다 | 약하다 |

[1.10.0의 레이어 진단](../material-research/quality-1.10.0/layers.md)은 빙결의 냉기만 보류였고 나머지 넷은 유지였다. 거기에도 잔상, 냉기 입자와 눈 알갱이가 밝은 배경에서 약하다고 적혀 있다. 이번에는 재료를 숨긴 그림과 견주어 **셋의 판정을 뒤집었다.** 눈 알갱이는 다시 유지했다.

### 눈 알갱이를 그대로 두는 까닭

어두운 배경에서는 한두 칸짜리 흰 점이 또렷하다. 밝은 배경에서는 열 장 가운데 네 장꼴로 한 칸도 읽히지 않는다. 그래도 [8의 20번](../../tools/ice-batch-2/compare.html?effect=flake&seed=8&frame=20)처럼 숨긴 그림과 나란히 두면 효과의 모양은 달라지지 않는다. 키우거나 푸르게 하면 여섯 갈래 눈꽃과 다툰다. 약한 배경 하나를 위해 바꿀 까닭이 충분하지 않다고 보았다. 제작자가 밝은 전장에서 이 점을 꼭 읽히게 하려면 다시 고를 수 있다.

![눈꽃 파열. 시드 8의 8, 14, 20, 28, 36번. 위에서부터 어두운 배경의 원본, 알갱이를 숨긴 그림, 밝은 배경의 원본, 숨긴 그림. 두 배](../archive/a-style/ice-batch-2-flake.png)

## 새 그림

### 얼음 창 · 갈래로 찢겨 흐르는 서리, 말려 떨어지는 냉기

- **잔상**　굵기와 길이가 다른 다섯 갈래다. 창 바로 뒤에서는 한 몸이고 뒤로 갈수록 끊어지며 흐른다. 밝은 심은 가운데 한 줄만 남긴다. 시작 자리와 길이, 24장마다 이어지는 이음매는 원본과 같다.
- **냉기**　원본 원반이 있던 자리에 휜 결을 그린다. 창 쪽 끝이 밝고, 안쪽부터 풀려 사라진다. 나오는 때와 수, 날아가는 길과 수명은 원본과 같다.
- **둘의 사이**　서로 다른 재료다. 하나만 고르고 하나만 되돌린다. 함께 써도 각자의 칸이 달라지지 않는다.

![얼음 창. 시드 13의 0, 6, 12, 18번. 위에서부터 어두운 배경의 원본, 두 검토판, 밝은 배경의 원본, 두 검토판. 두 배](../archive/a-style/ice-batch-2-lance.png)

### 얼음 파열 · 두께가 보이는 얼음 단면

원본은 빛 받는 쪽의 모든 테와 모로 선 조각을 흰 선으로 그었다. 새 그림은 테를 제 면보다 조금 밝거나 어둡게 긋는다. 흰색은 빛을 가장 잘 받는 모서리에만 남는다. 모로 선 조각은 선이 아니라 그늘진 옆면을 가진 얇은 판이다. 깨지기 전의 덩이와 금(0~20번), 조각의 수와 길과 도는 모양, 면, 부스러기는 원본과 같다.

![얼음 파열. 시드 6의 21, 23, 27, 33, 48번. 위에서부터 어두운 배경의 원본, 검토판, 밝은 배경의 원본, 검토판. 두 배](../archive/a-style/ice-batch-2-shatter.png)

### 빙결 · 발치로 깔리는 냉기

냉기를 무겁게 했다. 바닥 가까이에서 나온 것은 바닥을 따라 낮게 긴다. 높이 있던 것은 양옆으로 흘러내려 합쳐진다. 인물과 얼음 덩이 앞에는 그리지 않는다. 나오는 때와 수, 사라지는 때는 원본과 같다. 칸이 하나도 없는 장이 원본과 같은 481장이다.

![빙결. 시드 5의 34, 78, 81, 84, 94번. 위에서부터 어두운 배경의 원본, 검토판, 밝은 배경의 원본, 검토판. 두 배](../archive/a-style/ice-batch-2-freeze.png)

## 저장 값과 되돌리기

| 효과 | 재료 | 저장 값 | 완성 효과 |
| --- | --- | --- | --- |
| 얼음 창 | `ice/ice-lance#wake` · `extracted-ice-lance-wake` | `torn-wake` | `pixelfx-ice-ice-lance` |
| 얼음 창 | `ice/ice-lance#mist` · `extracted-ice-lance-mist` | `curled-chill` | `pixelfx-ice-ice-lance` |
| 얼음 창 | 둘 함께 | 재료는 위의 두 값 | `torn-wake-curled-chill` |
| 얼음 파열 | `ice/ice-shatter#line` · `extracted-ice-shatter-line` | `slab-edges` | `pixelfx-ice-ice-shatter` |
| 얼음 파열 | 확정된 부스러기와 함께 | 재료는 `cube-chips`, `slab-edges` | `cube-chips-slab-edges` |
| 빙결 | `ice/freeze#sim-vapour` · `extracted-freeze-sim-vapour` | `foot-chill` | 없음 |

값이 없으면 원본이다. 완성 효과는 버전을 하나만 담으므로 함께 쓰는 값이 따로 있다. **함께 쓰는 값은 목록에 올리지 않았다.** 검토할 때 받은 파일을 열 때만 쓰인다. 재료로 쌓은 작업에서는 재료마다 따로 고른다. 새 완성 효과는 만들지 않았고, 빙결은 원래 완성 효과가 없다. 원본에 없던 재료 조합도 만들지 않았다.

## 편집기에서 시험

**확정된 잔상, 냉기 입자와 빙결의 냉기**는 목록에 있다. 재료를 고르는 창, 레이어 속성과 완성 효과 속성의 **그림 버전**에서 고른다. 빙결은 완성 효과가 없어 재료에만 있다. 얼음 창의 완성 효과에서는 잔상과 냉기 가운데 하나만 고른다. 둘을 함께 쓰려면 재료를 층으로 쌓아 층마다 고르거나, 비교 화면에서 전체 파일을 받는다.

**파열 조각의 테**는 목록에 없다. 비교 화면에서 **검토판 파일 받기**로 받아 [VFX 제작](../../pages/easy.html?layers=1)의 **열기**로 연다. 확정된 그림의 단추는 **선택판 파일 받기**다. 재료 하나와 전체의 파일이 따로 있다. 연 뒤 속성의 **그림 버전**에서 **원본**을 고르면 되돌아가고, 실행 취소로 다시 온다. 원본 파일과 [숨김 파일](#숨긴-그림과-숨김-파일)도 옆에서 받는다. 세 가지 함께 쓴 비교의 왼쪽 파일에는 이웃 재료의 버전이 들어 있어서 이름에 ‘원본’만 적지 않는다.

## 시드 60개에서 잰 값

시드 1~60의 모든 장에서 **원본 → 검토판**으로 쟀다. 칸이 있는 장의 평균이다.

| 함께 본 것 | 창의 잔상 | 창의 냉기 | 파열의 테 | 빙결의 냉기 |
| --- | --- | --- | --- | --- |
| 그려진 칸 | 602 → 416 | 322 → 220 | 431 → 425 | 257 → 177 |
| 모두 더해 불투명한 칸 | 164 → 402 | 25 → 118 | 431 → 425 | 50 → 104 |
| 희고 단단한 칸 | 0 → 28 | 0 → 8 | 266 → **140** | 1 → 3 |
| 그중 한 덩이로 붙은 것 | 0 → 19 | 0 → 4 | 132 → **37** | 1 → 1 |
| 전체에서 읽히는 칸 · 어두운 배경 | 419 → 384 | 10 → **144** | 281 → 277 | 63 → 84 |
| 전체에서 읽히는 칸 · 밝은 배경 | 29 → **194** | 0 → **65** | 189 → **229** | 0 → **23** |
| 빛을 끄고 · 어두운 배경 | 244 → 345 | 5 → 145 | 289 → 285 | 50 → 84 |
| 빛을 끄고 · 밝은 배경 | 0 → 273 | 0 → 66 | 196 → 238 | 0 → 30 |
| 장마다 바뀌는 칸 | 0 → 156 | 39 → 263 | 471 → 507 | 23 → 44 |
| 한 칸도 읽히지 않는 장 · 어두운 배경, 밝은 배경 | 0, 0 → 0, 0 | 252, 1,440 → 2, 2 | 0, 14 → 0, 0 | 1,246, 5,750 → 329, 1,006 |

읽히는 칸은 이 재료가 없는 그림과 빨강·초록·파랑 가운데 하나라도 48 이상 다른 칸이다. 희고 단단한 칸은 거의 불투명하면서 세 색이 모두 200을 넘는 칸이다. 시드 60개의 결과이며 모든 시드의 한계는 아니다. 잔상의 그림은 원본도 검토판도 시드와 상관없이 같다. 전체에서 읽히는 값이 시드마다 다른 것은 그 위에 겹치는 냉기 때문이다.

## 약한 장면

숨기지 않고 적는다.

- **잔상, 어두운 배경에 빛을 켰을 때**　1,440장 가운데 1,260장에서 원본보다 덜 읽힌다. 평균은 8 % 적다. [7의 17번](../../tools/ice-batch-2/compare.html?effect=wake&seed=7&frame=17)은 452 → 370칸, [29의 17번](../../tools/ice-batch-2/compare.html?effect=wake&seed=29&frame=17)은 444 → 362칸이다. 넓은 띠를 갈래로 찢은 값이다. 빛을 끄거나 배경이 밝으면 원본보다 덜 읽히는 장이 없다.
- **잔상, 흰 덩이**　원본에는 흰 칸이 없었다. [1의 13번](../../tools/ice-batch-2/compare.html?effect=wake&seed=1&frame=13)은 희고 단단한 칸이 30칸 붙어 있다. 60개 시드에서 가장 크다. 밝은 배경에서 가장 적게 늘어난 장은 [55의 19번](../../tools/ice-batch-2/compare.html?effect=wake&seed=55&frame=19)이고 30 → 156칸이다.
- **냉기, 차지하는 넓이**　[59의 16번](../../tools/ice-batch-2/compare.html?effect=mist&seed=59&frame=16)은 덮는 칸이 298 → 92로 원본의 3분의 1이다. 읽히는 칸은 0에서 67로 는다. [6의 17번](../../tools/ice-batch-2/compare.html?effect=mist&seed=6&frame=17)은 냉기가 창과 겹쳐 전체에서 12 → 30칸만 읽힌다. 흰 덩이가 가장 큰 장은 [17의 21번](../../tools/ice-batch-2/compare.html?effect=mist&seed=17&frame=21)이고 12칸이다.
- **테, 터진 첫 장**　흰 덩이가 줄어든 만큼 약하다. [26의 21번](../../tools/ice-batch-2/compare.html?effect=shatter&seed=26&frame=21)은 어두운 배경에서 262 → 117칸, 밝은 배경에서 206 → 154칸이다. [10의 21번](../../tools/ice-batch-2/compare.html?effect=shatter&seed=10&frame=21)은 301 → 168칸이다. 터지는 힘은 섬광과 고리가 맡지만, 원본의 흰 폭발을 좋아한다면 약해 보일 수 있다.
- **테, 남은 흰 덩이**　조각이 겹치면 흰 칸이 다시 붙는다. [19의 22번](../../tools/ice-batch-2/compare.html?effect=shatter&seed=19&frame=22)은 352 → 226칸이다. 99장은 원본보다 덩이가 크다. 마지막 조각은 조금 옅다. [31의 62번](../../tools/ice-batch-2/compare.html?effect=shatter&seed=31&frame=62)은 밝은 배경에서 12 → 7칸이다.
- **빙결, 터질 때**　떠 있던 냉기가 바닥으로 내려가 조각 뒤에 숨는다. 어두운 배경에서 [22의 85번](../../tools/ice-batch-2/compare.html?effect=freeze&seed=22&frame=85)은 443 → 175칸, [9의 87번](../../tools/ice-batch-2/compare.html?effect=freeze&seed=9&frame=87)은 499 → 297칸이다. 6,960장 가운데 779장이 원본보다 덜 읽힌다. 밝은 배경에서는 덜 읽히는 장이 없다.
- **빙결, 내려오는 첫 몇 장**　[22의 80번](../../tools/ice-batch-2/compare.html?effect=freeze&seed=22&frame=80)처럼 냉기가 푸른 덩이로 보인다. 흰 덩이가 가장 큰 장은 [60의 81번](../../tools/ice-batch-2/compare.html?effect=freeze&seed=60&frame=81)이고 22칸이다.
- **빙결, 남은 원본의 빛**　원반이 있던 자리의 옅은 발광은 원본의 다른 층이라 그대로다. 빛을 켜면 그 자리에 냉기 없이 옅은 빛만 남는다.
- **재료 하나의 미리보기**　잔상은 왼쪽으로 열한 칸, 냉기 입자는 오른쪽과 아래로 한 칸, 빙결의 냉기는 오른쪽으로 한 칸 넓어진다. 전체 효과의 크기와 기준점은 그대로다. 시트의 칸 크기는 빈 가장자리를 잘라 내므로 조금 다를 수 있다. 기준점에서 본 자리는 같다.
- **쌓은 순서**　완성 효과와 재료를 하나씩 쌓은 그림은 층이 겹치는 곳의 색이 다르다. 창, 눈꽃과 파열의 원본이 전부터 그렇다. 비교 화면의 아래 줄은 이 셋에서 완성 효과를, 빙결에서 열두 층을 보여 준다. 그래서 셋의 [숨김 파일은 화면과 다르다](#숨긴-그림과-숨김-파일).

## 달라지지 않은 것

- 다섯 효과의 원본 그림, 시간, 무작위 수의 순서, 기준점, 빛과 다른 재료. 새 그림은 무작위 수를 더 뽑지 않는다.
- 먼저 확정된 [얼음 파열의 부스러기와 빙결의 조각](ICE-BATCH-1.md), [가시 부스러기와 눈안개](ICE-SECOND.md). 그림과 저장 값이 그대로다.
- 확정하지 않은 1차 `snow-clumps`, `blade-splinters`와 고드름 `icicle-stubs`. 목록에 없고 받은 파일은 열린다.
- 효과를 그리는 공통 부분과 색. 시드나 번호를 골라 고친 곳은 없다.

## 확인한 것

아래는 **검토판이었을 때**의 결과다. 등록한 뒤의 검사는 [등록 전후](#등록-전후)에 따로 적었다.

개발자의 자체 검사다. 그림을 고친 사람이 만든 검사라 독립 검증을 대신하지 않는다.

- **[새 검사](../../tests/ice-batch-2.test.mjs)와 [그림을 재는 검사](../../tests/ice-batch-2-look.test.mjs)**　13개와 7개. 원본, 확정된 두 그림, 저장 파일과 내보내는 코드가 작업 전과 같다. 원본과 검토판은 비교 화면과 편집기가 칸마다 같다. 새 그림은 자기 재료에만 있고 빛은 한 점도 다르지 않다. 칸이 있는 장과 없는 장이 원본과 같다. 두 버전을 함께 쓰거나 하나씩 되돌려도 서로의 그림이 달라지지 않는다. 어느 목록에도 없고 다른 효과는 거부한다.
- **관련 검사**　파일 127개, 검사 1,479개가 통과했다. 실패 0, 건너뜀 0.
- **그림의 보존**　작업 747개의 16,296장과 앞선 비교 화면 516장면이 등록판과 한 점도 다르지 않다. 내보내는 그림 버전 코드 110개는 그대로이고 다섯 개가 늘었다.
- **화면**　비교 화면 여덟 개의 표시, 링크와 이어 보기, 편집기에서 파일을 열고 되돌리고 저장하고 다시 여는 것을 브라우저 자동 검사로 눌러 보았다. 한 바퀴를 도는 동안 빠진 장이 없고 가장 오래 머문 장은 41 ms다. 앞선 [보완판](ICE-SECOND.md)의 비교 화면도 통과했다.
- **실제 ZIP**　비교 화면에서 받을 수 있는 파일을 시드 하나나 둘로 61개 내려받았다. 원본과 검토판 48개, 빙결의 숨김 3개를 더한 51개의 3,672장이 비교 화면과 칸마다 맞는다. 나머지 숨김 파일 10개의 564장은 화면이 아니라 파일이 편집기에서 그리는 그림과 맞는다. 그림 밖으로 나간 칸은 없다. 예전 파일 40개의 ZIP은 속 파일 600개가 바이트까지 같다.
- **부하가 낮을 때의 정속 재생**　창(두 재료 모두), 파열, 빙결의 원본과 검토판을 편집기에서 다섯 바퀴씩 돌렸다. 2,280장 가운데 빠진 장이 0이다. CPU는 3~10 %였다. 첫 바퀴에는 창과 파열에서 원본을 포함해 한 장이 80~93 ms 머문다. 그 뒤 가장 오래 머문 장은 원본과 검토판 모두 54 ms다. 한 장을 그리는 시간은 창 0.9 → 1.5 ms, 파열 2.1 → 2.2 ms, 빙결 2.7 → 2.9 ms다.
- **일부러 넣은 오류**　사본에 스물네 가지를 하나씩 넣었다. 처음에는 하나를 놓쳤다. 잔상이 뒤로 흐르지 않고 제자리에서 흔들리기만 하는 그림이다. 흐르는 방향을 보는 검사를 더한 뒤 모두 알아챘다. 이음매를 어긋나게 하기, 냉기를 다시 옅게 하기, 테를 모두 희게 하기, 냉기를 인물 앞에 그리기, 원본보다 먼저 사라지기, 난수를 하나 더 뽑기, 목록에 올리기, 확정된 부스러기를 빠뜨리기, 숨긴 파일에 재료를 남기기 등이다.
- **처음에 실패한 것**　① 빙결의 새 냉기가 세 장에서 원본보다 먼저 사라졌다. 끝나는 때를 원본에 맞췄다. ② 확정된 조각이 든 빙결 파일 두 개의 이름이 ‘원본’이었다. 문구 검사가 찾아서 이름과 제목을 고쳤다. ③ 재료의 순서를 적는 자료 파일 두 개가 생성 도구를 돌릴 때 바뀌어 검사 두 개가 멈췄다. 등록판의 파일로 되돌렸다. 그림은 같았다. ④ 비교 창이 좁아 시드 10, 8, 42의 냉기가 끝에서 잘렸다. 창을 넓혀 시드 1~60에서 넘치는 장이 없다. ⑤ 그림 버전의 이름이나 개수를 손으로 적은 앞선 검사 파일 열세 개가 새 이름을 몰라 멈췄다. 예전 코드는 지문으로 따로 견주므로 새 이름만 더했다. ⑥ 첫 냉기 입자는 바둑판무늬로 보였고 빙결의 첫 안에는 둥근 원반이 남았다. 둘 다 다시 그렸다.
- **하지 않은 것**　전체 회귀, 웹·Godot 일괄 검사, CPU를 꽉 채운 재생, 사람의 1배속 시청. 독립 기술 검증은 이 뒤에 따로 있었다.

## 독립 검증 뒤에 고친 안내

같은 날 독립 기술 검증이 숨김 파일을 지적했다. 여덟 비교 가운데 여섯에서 내려받은 숨김 파일이 오른쪽 그림과 다른데, 화면은 같은 것처럼 안내했다. 이 문서도 받은 파일이 모두 화면과 같다고 잘못 적고 있었다. 읽히는 칸의 기준도 48을 넘을 때부터라고 적었지만 실제로는 48부터 센다.

- **고친 것**　[숨김 파일의 단추 이름과 안내](#숨긴-그림과-숨김-파일), ‘48 이상’이라는 문구, 위의 실제 ZIP 기록이다.
- **그대로인 것**　그림, 파일의 내용과 이름, 링크, 그림 버전의 등록과 세는 방법. 수치도 다시 재거나 고치지 않았다.
- **더한 검사**　두 개다. 숨김 파일의 색을 화면과 견주어 안내와 맞는지 보고, 48만큼 다른 칸은 세고 47은 세지 않는지 본다. 브라우저 검사도 단추 이름과 안내, 편집기에서 연 파일의 색을 함께 본다.

## 등록 전후

2026년 12월 25일에 등록했다. 창의 두 재료와 빙결의 냉기가 목록에 올랐고 이름표에서 ‘검토 중’이 빠졌다. 파열 조각의 테와, 창의 두 그림을 함께 쓰는 값은 목록에 없다. 그리는 코드, 저장 값, 색, 빛, 시점, 기준점, 파일 이름과 링크는 그대로다. 약한 장면으로 적은 곳도 고치지 않았다. 같은 날 등록한 열한 가지의 [범위와 검사](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/TASKS.md#선택-버전-열한-가지의-확정)는 한곳에 적었다.

## 제작자 판정

| 재료 | 결정 | 1배 정속에서 본 결과와 구간 |
| --- | --- | --- |
| 창의 서리 잔상 `torn-wake` | **선택 버전으로 확정.** 2026년 12월 25일에 제작자가 승인했고 같은 날 등록했다 | 기록 없음. 승인만 전달받았다 |
| 창의 냉기 입자 `curled-chill` | **선택 버전으로 확정.** 2026년 12월 25일에 제작자가 승인했고 같은 날 등록했다 | 기록 없음. 승인만 전달받았다 |
| 눈꽃의 알갱이 `sim-flake` | 원본 유지 | 기록 없음 |
| 파열 조각의 테 `slab-edges` | 미확정. 검토용으로 남긴다 | 기록 없음 |
| 빙결의 냉기 `foot-chill` | **선택 버전으로 확정.** 2026년 12월 25일에 제작자가 승인했고 같은 날 등록했다 | 기록 없음. 승인만 전달받았다 |

**승인 전에 개발자가 적은 의견이다.** 추천은 넷 모두 선택 버전이었다. 그중 창의 냉기 입자와 파열 조각의 테가 원본보다 나아진 폭이 가장 크다. 잔상은 어두운 배경에서 조금 덜 읽히고, 빙결은 터질 때 바닥 조각에 묻히므로 1배속으로 먼저 볼 것을 권한다.

기본값은 원본이고 직접 고를 때만 적용한다. 승인만 전달받았으며 시청 여부와 감상은 전달받지 않았다.
