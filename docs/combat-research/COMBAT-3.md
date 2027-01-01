# 전투 통합 검증 3차 · 검토 중

[확정한 합성 순서](index.html#combat) · [합성 기준](README.md#전투-합성-순서) · [전투 검증 양식](README.md#검증-기록-양식) · [2·3차 나란히 재생](combat-third.html) · [1차 기록](COMBAT.md) · [2차 기록](COMBAT-2.md)

**확정 범위**　번개·얼음·불은 앞끝에서 진행 방향으로 해당 탄의 반경만큼 거슬러 중심을 구한다. 예시 반경은 16px이다. 접촉점은 확인 신호, 잔상은 관측한 경로를 따른다. 평면은 유닛 뒤, 지면 연막은 발밑 높이에 둔다. [결합표](../design-system/catalog.html#combine)대로 단발 60장과 환경 불은 승인 연기를 한 번만 쓴다. 연사는 [개선 24장 2차 전체](combat-pair.html?view=volley&step=full&rate=3&life=24&seed=17&frame=45)를 사용한다. 추가 감쇠 없이 새 탄이 앞선 폭발의 색과 빛을 불투명도만큼 가린다. 체력바를 마지막에 그린다.

**검토 범위**　입체 효과 한 점 정렬, 경로 분리, 강제 대기, 자유 조준 연결, 추가 감쇠는 확정 범위에서 제외한다. 아래 3차도 검토용이다. 35종의 선정·작화와 저장한 작업에는 적용하지 않는다.

480×256 두 화면의 입력과 시간을 맞췄다. 장 번호를 누르면 정지하고 ◀·▶로 한 장씩 본다. 주소에서 `frame`을 빼면 30fps로 재생한다. 오른쪽에서 바꿀 요인을 선택한다.

| 장면 | 먼저 비교할 곳 | 바뀐 점 |
| --- | --- | --- |
| [06 이동 표적](combat-third.html?view=signal&material=ice&seed=5&delay=4) | [28번](combat-third.html?view=signal&frame=28) → [33번](combat-third.html?view=signal&frame=33) | 정지 대기와 감속, 방출점 보정 |
| [03 지면](combat-third.html?view=zones&wall=1&angle=90&mode=mono) | [125번](combat-third.html?view=zones&wall=1&angle=90&mode=mono&frame=125) · [45° 126번](combat-third.html?view=zones&wall=1&angle=45&frame=126) · [앞뒤 127번](combat-third.html?view=zones&wall=1&angle=90&rank=cross&frame=127) | 입체 효과의 부분 가림과 피격광 |
| [05 분사](combat-third.html?view=jet&aim=reverse&mode=ink) | [180° 75번](combat-third.html?view=jet&aim=reverse&mode=ink&frame=75) · [끝 130번](combat-third.html?view=jet&seed=79&aim=edge&backdrop=light&frame=130) | 연결 폭·길이와 불결 |
| [02 연사](combat-third.html?view=volley&rate=3&life=24&seed=17) | [45번](combat-third.html?view=volley&seed=17&frame=45) · [기존 감쇠와 마지막 여운](combat-third.html?view=volley&seed=17&step=last&frame=74) | 후속탄 비행 중에만 감쇠 |
| [01 동시 발사](combat-third.html?view=flight) | [직선](combat-third.html?view=flight&frame=18) · [굽이](combat-third.html?view=flight&route=bend&mode=mono&frame=21) | 양쪽 동일, [경로 분리](combat-pair.html?view=flight&step=lanes&frame=18)는 이전 실험에서만 재생 |
| [04 환경 불](combat-third.html?view=hearth&backdrop=light) | [84번](combat-third.html?view=hearth&frame=84) · [118번](combat-third.html?view=hearth&frame=118) · [소화 후 연기](combat-third.html?view=hearth&layer=smoke&frame=138) | 모닥불·횃불, 합성 순서와 소화 유지 |

## 관측 위치와 수신 시각

### 기본 972조건

[실험 코드](../../tools/material-research/combat-approach.js)는 한 장 전과 현재의 관측 표적, 발사 시 속도·사거리만 사용한다. 진행축은 오른쪽이다. 반경 13px 표적과 앞끝의 상대 궤적을 관측하고, 가까워지면 남은 거리에 따라 보폭을 줄인다. 후보를 최대 6장 추적하며 이탈하면 속도를 단계적으로 회복한다. 기한이 끝나고 사거리 끝까지 한 반경 이내이면 장당 1px씩 전진한다. 확인 패킷이 오면 그 좌표에 맞춰 섬광과 파편을 함께 시작한다. 실제 피해를 결정하지 않는다.

| 시드 5 얼음 · 불규칙 4장 지연 | 2차 | 3차 |
| --- | --- | --- |
| [28~33번](combat-third.html?view=signal&material=ice&delay=4&seed=5&frame=28) 앞끝 X | 300, 300, 300, 300, 300, 300 | 295, 297, 298, 299, 300, 300 |
| [짧은 취소](combat-third.html?view=signal&distance=60&speed=360&moving=0&result=cancel&frame=6) | 5번에 X 140에서 대기 | 5~7번 X 130, 134, 136. 7번 수신 뒤 회수 |
| [짧은 만료](combat-third.html?view=signal&distance=60&speed=360&moving=0&result=miss&frame=11) | 11번에 X 212, 사거리 밖 이웃 유닛 근처 | 11번에 X 152. 비행 경로 끝 153 이내에서 힘을 잃음 |

기본 이동 표적에서 접촉은 27.50장 X 300, 수신은 33번이다. 원래 경로를 그대로 외삽한 X 344는 타격점으로 쓰지 않는다. 수신 직전까지 같은 입력의 명중·취소는 같은 그림이다. 번개·불은 3장, 얼음은 4장에 회수하며 분리된 연기는 스스로 식는다.

[입력 기록](../../tools/material-research/combat-input.js)의 3종 결과 × 거리 3 × 속도 3 × 도착 간격 2 × 지연 3 × 표적 이동 2 × 표적 수 3을 대조했다. 모의 입력으로 [경로 교차](../../src/core/flight-pattern.js)와 [이벤트 런타임](../../src/core/event-runtime.js)을 실행했다. 명중 324건은 각 1회, 만료 324건과 취소 324건은 0회다. 중복·종료 후 신호는 거절하고 3초 뒤 활성 객체가 없었다. 4장 지연 명중의 **수신 전 동일 X가 반복된 장 수는 3~5→0장**이다. 취소 중 2차 후보 대기가 수신보다 빨랐던 18건에서 동일 X가 두 장 이상 연속인 경우는 9건이었다. 3차에서는 18건 모두 수신 전까지 전진했다. 다만 짧은 지연에는 마지막 보폭이 최대 15px로 커졌다.

### 오차와 유실을 추가한 모의 입력

- [회피 15번](combat-third.html?view=signal&scenario=dodge&frame=15). 화면에만 보인 중간 후보가 이탈한다. 2차는 그 자리에 남고 3차는 장당 4→6→8px로 복귀한다. 판정은 빗나감이다.
- [늦은 명중](combat-third.html?view=signal&scenario=late&frame=36). 지연 8장, 불규칙 갱신에서 기한 뒤에도 신호를 기다리며 저속으로 전진한다. 확인 때 앞끝이 1~5px 뒤로 돌아간다. 기한 뒤 바로 가속할 때의 3~10px보다 줄었으나 역방향 보정은 남는다.
- [위치 정정](combat-third.html?view=signal&scenario=correct&frame=33). 표적을 실제보다 6px 가까이 관측한 조건에서 수신 시 4~8px 앞으로 보정한다. 과거 잔상과 분리된 연기는 옮기지 않는다.
- [신호 유실](combat-third.html?view=signal&scenario=lost&frame=38). 발사 때 알던 경로 길이와 속도로 산출한 마지막 장에서 9장 후 표시만 만료한다. 인접 표적에 새 타격을 만들지 않는다. 이 경우에만 임의 타임아웃을 양쪽에 같은 조건으로 부여했다. 실제 유실 처리나 서버 판정은 없다.

앞 세 조건은 각 108건, 유실은 고정 표적 두 개로 거리·속도 9건을 따로 돌렸다. 회피·정정은 수신 기록에 화면상의 오차를 더한 모의 사례다. 이 검사는 기본 972건과 별개다. 여러 오판 뒤 새 후보를 다시 잡는 경우, 권위 있는 판정의 취소·재발급, 표시 종료 뒤 늦게 도착한 신호, 화면 밖 유닛은 후속 검증이 필요하다.

### 연기 방출과 관성

[2차 대기만의 좌표 오류](combat-third.html?view=signal&distance=60&speed=360&moving=0&step=drift&layer=smoke&frame=10)는 남은 연기를 외삽 경로에서 계속 내보낸다. 3차는 그 장의 실제 구체 중심보다 8px 뒤에서 방출한다. 방출 후에는 당시 속도, 감속과 상승을 그대로 따른다. 이미 떨어진 입자를 강제로 자르지 않는다. [감속만](combat-third.html?view=signal&distance=60&speed=360&moving=0&step=brake&layer=smoke&frame=10)과 [방출점만](combat-third.html?view=signal&distance=60&speed=360&moving=0&step=source&layer=smoke&frame=10)을 분리했다.

네 시드, 고정 표적, 거리 60·속도 360, 불규칙 4장 지연, 10번. X 140을 기준으로 알파가 0보다 큰 가장 앞선 연기 칸의 오프셋을 쟀다. 대기만은 +56~58px, 2차 전체 +2~5px, 방출점만 −6~−3px, 감속만 −12~−5px, 3차 전체 −20~−9px였다. 짧은 비행에서는 연기와 머리가 더 벌어진다. 기본은 수신 후 반응하는 연기다. [사전 도착 시각을 쓰는 연기](combat-third.html?view=signal&smoke=planned&layer=smoke&frame=29)는 비행 끝 7장을 아는 별도 비교이므로 인과성 검증에서 제외했다.

## 입체 지면과 피격감

[깊이만](combat-third.html?view=zones&angle=90&wall=1&step=slice&frame=125)과 [피격광만](combat-third.html?view=zones&angle=90&wall=1&step=flash&frame=125)을 분리했다. 2차는 효과 전체를 발생점 한 곳으로 정렬해 표적이 예고를 완전히 덮는다. 3차는 효과 종류별 높이와 시점, 각 행의 위치로 발밑에 가까운 부분을 추정한다. 얼굴 쪽은 가림을 줄이고 발 쪽은 원래 경계를 더 남긴다. 얼음의 밝은 면과 빛 일부는 표적 앞으로 보낸다. 유닛 밖과 평면 불바닥은 그대로다. 실제 조각의 깊이 정보가 없는 화면상의 근사다.

네 시드의 125~127번 흑백·빛 끔 평균이다. 일반 배치에서 장벽 켬과 끔은 다음 수치가 같았다. 비교 영역 밖의 장벽이 사라진 것은 아니다. 잠재 알파와 최종 무늬는 [2차 측정법](COMBAT-2.md#연사와-빛)으로 나눴다.

| 시점 | 표적 앞 알파 | 표적 평균 휘도 | 표적 무늬 | 좌측 실루엣 | 우측 실루엣 | 장벽 앞뒤 배치 우측 |
| --- | --- | --- | --- | --- | --- | --- |
| 45° | 0→14.0% | 139.5→148.3 | 99.8→86.2% | 93.2→94.7% | 17.0→49.7% | 99.8→82.6% |
| 90° | 0→6.5% | 139.5→146.2 | 99.8→93.8% | 90.8→93.2% | 26.1→62.9% | 99.8→81.4% |

체력바는 흑백 반올림 후 99.5%다. 일반 배치에서 우측 유닛이 더 잘 보이고 표적 위에 예고와 파쇄가 돌아온다. [장벽 앞뒤 배치](combat-third.html?view=zones&rank=cross&angle=45&wall=1&frame=127)에서는 이미 앞에 있던 오른쪽 유닛에 빛이 일부 넘어와 대비가 낮아진다. 신발 바로 아래의 평면 범위는 여전히 가려진다.

## 분출구 이동

방출 이력은 ¼장 단위로 같다. [길이·두께만](combat-third.html?view=jet&aim=edge&seed=79&step=limit&backdrop=light&frame=130)에서는 이웃 사이 보간 거리를 양끝에서 각각 최대 6.25px로 제한하고, 빠른 이동에서 단위 거리당 연료량을 줄인다. 전체안은 방출 시각에 따라 굵기·중심과 가로 결을 변주한다. [고정 승인 경로](combat-third.html?view=jet&aim=fixed&frame=239), 기존 잔열·불티·연기·가산광과 [중단 뒤 278번](combat-third.html?view=jet&aim=edge&frame=278)은 유지했다.

- 네 시드 68~80번에서 180° 회전 시 분출구와 연결된 불길은 99.96→99.95%, 녹색 채널 165 이상인 칸의 합은 56,740→50,339였다. [60px 이동](combat-third.html?view=jet&aim=slide&frame=68)은 20,403→20,392, [사선](combat-third.html?view=jet&aim=diagonal&frame=73)은 40,163→40,125로 변화가 작다.
- 시드 79 밝은 배경 화면 끝 130번은 위 기준을 넘는 칸이 하나라도 있는 열의 최장 연속 길이를 쟀다. 2차 397열, 제한만 53열, 전체 64열이다. 전체에서 큰 불줄기는 한 덩어리지만 가느다란 구간·마디가 다시 보이고 화면 끝에 닿는 18칸은 동일하다. 수평으로 긴 밝은 띠를 보는 지표이며 직선 길이나 사람의 인식률과 같지 않다.

## 연사 가림과 여운

[2차 전체 ↔ 조건부 감쇠](combat-third.html?view=volley&seed=17&frame=45) · [2차 전체 ↔ 기존 감쇠](combat-third.html?view=volley&seed=17&step=old&frame=45) · [기존 감쇠 ↔ 조건부 감쇠](combat-third.html?view=volley&seed=17&step=last&frame=74)

전체 합성에서 **연사 네 발 집계**를 누르면 현재 장에서 멈춘 뒤 같은 조건의 두 화면을 끝까지 계산한다. 2차 전체가 확정 기본이다. 기존 감쇠는 개선 24장 다중 발사의 폭발을 +6~9장에 원래 색 알파와 가산광의 60%까지 줄인다. 3차는 런타임에서 다음 탄이 실제로 비행할 때만 그 감쇠를 적용한다. 마지막 명중 이후에는 앞선 폭발까지 원래 농도로 돌아온다. 단발과 60장에는 두 감쇠 모두 적용하지 않는다.

**16장 단독 합격선은 철회했다.** 앞끝을 통일할 때 탄의 중심이 옮겨져 한 장이 임계값 밑으로 내려가면 39장 내내 가리던 구간이 짧게 나뉜다. 36번부터 마지막 도착 +8장까지 반경 13px 표적의 평균 알파가 50% 이상인 모든 장을 센다. 각 명중 사이에는 도착 장을 빼고 원래 무늬의 명암 대비가 50% 이상인 장도 센다. 이 두 50%는 서로 다른 화면 지표의 비교선이다.

시드 순서 5 / 17 / 53 / 79, 어두운 배경·빛 켬, 개선 24장 네 발. 회복은 세 번의 도착 사이 합계다.

| 발사와 처리 | 가림 합계 | 최장 연속 가림 | 무늬 회복 장수 | 사이 평균 무늬 대비 |
| --- | --- | --- | --- | --- |
| 초당 3발 · 2차 전체 | 39장 중 36 / 37 / 37 / 37 | 9 / 19 / 19 / 19 | 27장 중 2 / 0 / 2 / 2 | 17.8~30.9% |
| 초당 3발 · 기존 감쇠 | 32 / 33 / 33 / 33 | 8 / 9 / 9 / 9 | 5 / 4 / 5 / 4 | 24.3~36.6% |
| 초당 3발 · 조건부 | 33 / 34 / 34 / 34 | 9 / 9 / 9 / 9 | 5 / 4 / 5 / 4 | 24.3~36.6% |
| [초당 2발](combat-third.html?view=volley&rate=2&seed=17&frame=50) · 2차 전체 | 54장 중 36 / 38 / 37 / 37 | 9 / 11 / 10 / 10 | 42장 중 17 / 14 / 16 / 16 | 40.6~50.1% |
| 초당 2발 · 기존 감쇠 | 32 / 33 / 33 / 33 | 8 / 9 / 9 / 9 | 20 / 19 / 20 / 19 | 46.7~55.3% |
| 초당 2발 · 조건부 | 33 / 34 / 34 / 34 | 9 / 9 / 9 / 9 | 20 / 19 / 20 / 19 | 46.7~55.3% |

- 초당 3발에서는 합계 3장만 줄었다. 시드 17의 무늬 회복은 0 / 0 / 0→0 / 2 / 2장이다. 첫 두 발 사이 최고 무늬 대비는 30.9→47.6%다. 시드 79도 이 구간에서 47.8%에 머문다. 밝은 배경의 시드 17은 [빛 끔](combat-third.html?view=volley&seed=17&backdrop=light&mode=ink&frame=45)과 [흑백](combat-third.html?view=volley&seed=17&backdrop=light&mode=mono&frame=45) 모두 조건부에서 1 / 2 / 2장이다.
- 두 발사 빈도에서 후속탄 머리 변색 최고 9.3~10.3%와 체력바 대비 최저 100%는 세 방식에서 같다. 흑백에서는 바 대비가 반올림으로 99.5%다. 변색은 머리 단독 대비 휘도차 20 이상인 영역을 머리 알파로 가중한 비율이다.
- 시드 17 초당 3발의 36·46·56·66번 표적 원 안 평균 휘도는 2차 전체 221.8 / 202.1 / 195.6 / 195.6, 조건부 221.8 / 205.6 / 202.2 / 195.6이다. 폭발의 어두운 색이 줄어 더 밝아질 수도 있다. 마지막 +6~14장 평균은 2차 전체·조건부 131.2, 기존 감쇠 135.9다. **조건부의 마지막 도착부터 종료까지 네 시드와 두 발사 빈도에서 2차 전체와 화면 픽셀이 같다.** 기존 감쇠보다 한 장 더 가리며 마지막 탄에서 이전 여운도 같이 복원되는 손실이 있다.

## 재생 비용과 누락

Chrome 1320×950, 화면 배율 1, 캔버스당 480×256, 시드 5, 30fps, 반복 끔. 모드 순서를 바꿔 각각 세 번 전 구간을 재생했다. 연사는 [밝은 배경 초당 3발](combat-third.html?view=volley&rate=3&life=24&backdrop=light&repeat=0), 지면은 [90° 장벽 켬 흑백](combat-third.html?view=zones&angle=90&wall=1&mode=mono&repeat=0)이다. 2차 페이지의 좌우는 1·2차, 3차 페이지는 2·3차다. 입력은 같지만 합성 비용은 다르다. 3차의 세 재생 방식끼리는 같은 두 결과를 쓴다.

| 장면·방식 | 누락 장수 3회 | 빠진 핵심 장 | 재생 중 평균 그리기 | 준비 | 보관한 픽셀·구간 |
| --- | --- | --- | --- | --- | --- |
| 연사 102장 · 이전 페이지 즉시 | 1 / 1 / 3 | 없음 | 19.0~20.8ms | 없음 | 없음 |
| [연사 즉시](combat-third.html?view=volley&backdrop=light&run=live&repeat=0) | 0 / 0 / 1 | 세 번째 56번 | 13.0~14.5ms | 없음 | 없음 |
| 연사 핵심 장 먼저 | 0 / 0 / 0 | 없음 | 9.1~10.2ms | 406~436ms | 2.87MiB |
| [연사 전체 준비](combat-third.html?view=volley&backdrop=light&run=buffer&repeat=0) | 0 / 0 / 0 | 없음 | 0.5~0.6ms | 1348~1560ms | 16.85MiB |
| 지면 235장 · 이전 페이지 즉시 | 1 / 5 / 16 | 두 번째 127, 세 번째 125·127 | 14.7~20.0ms | 없음 | 없음 |
| [지면 즉시](combat-third.html?view=zones&angle=90&wall=1&mode=mono&run=live&repeat=0) | 0 / 0 / 2 | 세 번째 127번 | 9.8~13.4ms | 없음 | 없음 |
| 지면 핵심 장 먼저 | 0 / 0 / 0 | 없음 | 8.9~9.8ms | 203~340ms | 1.47MiB |
| [지면 전체 준비](combat-third.html?view=zones&angle=90&wall=1&mode=mono&run=buffer&repeat=0) | 0 / 0 / 0 | 없음 | 0.5~0.6ms | 2218~3018ms | 26.95MiB |

3차는 같은 바닥·파편 원화를 한 번 그려 유닛 앞 마스크만 둘로 나눈다. 연사는 원본과 발사 기록을 공유하고 양쪽이 같은 구간은 이미 합성한 결과를 쓴다. 기본인 핵심 장 먼저는 36·46·56·66번 또는 125·126·127번 각각의 두 장 전부터 한 장 뒤까지만 준비한다. 즉시 방식은 드물게 한 장에 69ms가 걸렸다. 메모리는 재생용 픽셀과 행 구간 배열만 센 값이다. 총 브라우저 메모리, 모니터 출력이나 엔진 프레임 보장이 아니다. 누락은 화면 갱신마다 장 번호를 관찰해 재생 시계 기록과 대조했다.

## 보존과 다음 판단

- [35종과 1차 12설정](../../qa/a-style/a-combat-baseline.mjs), [변경 전 2차 14설정](../../qa/a-style/a-combat-pair-baseline.json)을 시드 5·17·53·79의 전 구간에서 재검사했다. 선정·결합표, 길이·색·알파·가산광과 2차 전경층이 일치했다. 실험에서 변하지 않는 동시 발사·환경 불과 고정 조준도 이전 오른쪽을 기준으로 대조했다.
- [Node 회귀](../../tests/a-combat-third.test.mjs)와 [Chrome 검사](../../qa/a-style/a-combat-third-browser.py)에서 입력·신호·종료, 네 모의 반례, 14개 기존 조건 왼쪽 재현, 한 장 왕복, 경로 공유·재진입, 360px 폭과 데스크톱을 검사했다. 비교 화면의 색과 숫자는 플레이어 인식률, 실제 네트워크, 외부 판별 결과와 구분한다.
- 우선은 8장 지연의 역방향 정정과 신호 유실 후 재수신, 그다음은 입체 앞뒤 배치에서 피격감과 실루엣 유지다. 3발 연사의 첫 두 발 사이가 특히 짧으므로 추가 감쇠 채택은 보류하고 현행 2차 전체와 대조한다. 화면 끝의 불결과 핵심 장 우선 준비는 실제 기기에서 재검증한다.

```sh
node qa/a-style/a-combat-baseline.mjs
node qa/a-style/a-combat-pair-baseline.mjs
node --test "tests/a-*.test.mjs" tests/events.test.mjs tests/stage-combat.test.mjs
node qa/a-style/a-combat-approach.mjs
node qa/a-style/a-combat-third-jet.mjs
python qa/a-style/a-combat-third-screen.py
python qa/a-style/a-combat-third-browser.py
python qa/a-style/a-combat-third-browser.py --timing
```
