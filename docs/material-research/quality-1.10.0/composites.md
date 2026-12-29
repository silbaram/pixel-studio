# 합성 원본 102개

[진단 요약](README.md) · [도판 읽는 법과 한계](METHOD.md) · [확대 확인](detail.md)

각 행의 F는 도판 왼쪽 다섯 칸의 번호다. 시간순은 아니며 셋째 칸이 측정 정점이다. 이어서 같은 정점의 밝은 배경, 발광 끔, 흑백을 배치했다. 마지막 칸은 같은 시점의 원래 크기 무보정 합성이다. N 도판은 앞 다섯 칸과 같은 시점의 무보정 원본이다. 별도 빛 ID 수와 전체 합성에서 빛이 있는 프레임 수는 서로 다른 값이다. [구성 ID](sources.csv)

유지는 해당 역할과 본 장면에서의 판단이다. 보류는 용도·다른 시점 확인이 필요한 경우다. 기준작은 시간이나 형태에서 가까운 비교 대상이며, 역할이 다른 재료에 같은 수치를 요구하지 않는다.

[S01](#s01) · [S02](#s02) · [S03](#s03) · [S04](#s04) · [S05](#s05) · [S06](#s06) · [S07](#s07) · [S08](#s08) · [S09](#s09) · [S10](#s10) · [S11](#s11) · [S12](#s12)

## S01

![도판 S01](frames/S01.png)

[원본 다섯 장 나란히](frames/N01.png) · [구성 레이어](sources.csv)

| 행 | 대상 | 빛 ID · 발광 F | 근거 F | 분류 · 약한 원칙 | 형태와 세부 | 색과 빛 | 강약과 변화 | 주변 반응 | 소멸과 여운 | 가까운 기준작 |
|---|---|---|---|---|---|---|---|---|---|---|
| S1 (1) | `arcane/time-stop` 시간 정지 | 6개 · 97장 | 시드 14 / 0 · 27 · 73 · 74 · 106 | 보류 | 바늘과 시계 외곽 | 밝은 배경에서 백색 원이 바늘을 덮음 | 팽창 뒤 순간 집중 | 중앙 교차 | 작은 점으로 이완 | [번개 구체](../../design-system/catalog.html?id=lightning.orb) |
| S2 (2) | `critters/flying-skull` 떠다니는 해골 | 1개 · 72장 | 시드 1 / 0 · 18 · 2 · 50 · 71 | 유지 | 해골 위 불끝 | 눈구멍 대비 남음 | 불꽃 높이 변함 | 밑빛과 머리 정렬 | 연기와 불티가 위로 | [횃불](../../design-system/catalog.html?id=fire.torch) |
| S3 (3) | `critters/wisp` 도깨비불 | 1개 · 96장 | 시드 1 / 0 · 24 · 73 · 67 · 95 | 유지 | 꼬리 달린 작은 불 | 청록과 흰 심 | 위치 따라 기울기 변함 | 아래 반사광 동행 | 외곽 점들 남음 | [불 비행](../../design-system/catalog.html?id=fire.flight) |
| S4 (4) | `explosions/barrel-explosion` 폭발 통 | 5개 · 137장 | 시드 8 / 0 · 39 · 30 · 109 · 155 | 유지 | 통에서 수직 화구 | 노란 중심과 붉은 바깥 | 강한 고리 뒤 연소 | 아래 바닥 띠 | 잔불만 남음 | [단발](../../design-system/catalog.html?id=fire.single) |
| S5 (5) | `explosions/big-explosion` 대폭발 | 5개 · 176장 | 시드 11 / 0 · 53 · 37 · 148 · 212 | 유지 | 버섯형 기둥 | 빛 없이도 불과 연기 분리 | 초기 돔에서 기둥으로 | 좌우 낮은 불길 | 상부 연기 잔류 | [단발](../../design-system/catalog.html?id=fire.single) |
| S6 (6) | `explosions/dirt-explosion` 흙 폭발 | 3개 · 11장 | 시드 3 / 0 · 26 · 33 · 72 · 103 | 보류 | 흙먼지 덩이 여러 갈래 | 갈색과 지면 구분 | 섬광 뒤 부풀음 | 바닥 양쪽 먼지 | 낮은 흔적 | [폭발 후 연기](../../design-system/catalog.html?id=smoke.burst) |
| S7 (7) | `explosions/firework-burst` 둥근 불꽃놀이 | 5개 · 89장 | 시드 9 / 0 · 24 · 19 · 67 · 96 | 유지 | 방사형 점선 | 자줏빛과 금색 중심 | 바깥쪽으로 갈라짐 | 한 점에서 분사 | 분산된 별 | [단발](../../design-system/catalog.html?id=fire.single) |
| S8 (8) | `explosions/firework-rocket` 야자수 불꽃놀이 | 4개 · 114장 | 시드 12 / 0 · 28 · 32 · 79 · 113 | 유지 | 솟은 뒤 휘어진 줄 | 밝은 배경에 중앙 빛 집중 | 정점 뒤 가지 펼침 | 탄두 위치에 섬광 | 낙하하는 점선 | [단발](../../design-system/catalog.html?id=fire.single) |
| S9 (9) | `explosions/grenade` 소형 폭발 | 5개 · 115장 | 시드 6 / 0 · 30 · 51 · 83 · 119 | 유지 | 작은 폭발 돔 | 노란 중심과 검은 연기 | 이동 뒤 개화 | 지면에 반원 | 연기부터 분리 | [단발](../../design-system/catalog.html?id=fire.single) |

## S02

![도판 S02](frames/S02.png)

[원본 다섯 장 나란히](frames/N02.png) · [구성 레이어](sources.csv)

| 행 | 대상 | 빛 ID · 발광 F | 근거 F | 분류 · 약한 원칙 | 형태와 세부 | 색과 빛 | 강약과 변화 | 주변 반응 | 소멸과 여운 | 가까운 기준작 |
|---|---|---|---|---|---|---|---|---|---|---|
| S10 (1) | `explosions/implosion` 내파 | 7개 · 44장 | 시드 2 / 0 · 11 · 9 · 31 · 45 | 보류 | 큰 원이 작은 심으로 | 보라 선 유지 | 안쪽으로 응축 | 바깥 반응은 별도 | 가장자리 점 | [번개 공중 폭발](../../design-system/catalog.html?id=lightning.burst) |
| S11 (2) | `explosions/nuke` 대형 구름 폭발 | 3개 · 167장 | 시드 5 / 0 · 64 · 0 · 178 · 254 | 보류 | 섬광 뒤 버섯 구름 | 첫 장은 빛 없이도 흰 원판 | 후반 기둥 약화 | 아래 가로 확산 | 연기만 떠 있음 | [단발](../../design-system/catalog.html?id=fire.single) |
| S12 (3) | `explosions/plasma-explosion` 플라스마 폭발 | 6개 · 41장 | 시드 7 / 0 · 11 · 6 · 30 · 43 | 유지 | 구와 교차 궤도 | 심이 밝아도 바깥 고리 구분 | 섬광에서 확장 | 심 주변 가지 | 옅은 방전점 | [번개 공중 폭발](../../design-system/catalog.html?id=lightning.burst) |
| S13 (4) | `explosions/small-explosion` 지면 폭발 | 2개 · 77장 | 시드 7 / 0 · 38 · 30 · 106 · 152 [확대](detail.md#d14) | 개선 후보 · **형태와 세부** | 둥근 기둥과 양옆 같은 크기 점군 | 어두운 바탕에 후반 약함 | 섬광 뒤 연기 분리 | 발밑 점들이 떼어짐 | 원 단위로 흐려짐 | [폭발 후 연기](../../design-system/catalog.html?id=smoke.burst) |
| S14 (5) | `explosions/smoke-bomb` 연막 | 4개 · 41장 | 시드 3 / 0 · 36 · 90 · 101 · 144 [확대](detail.md#d13) | 개선 후보 · **형태와 세부** | 비슷한 타원 말림 연속 | 중앙과 양옆 명암 유사 | 작은 덩어리 뒤 상단만 상승 | 아래 좁은 연결 | 큰 덩어리째 어두워짐 | [지면 연막](../../design-system/catalog.html?id=smoke.ground) |
| S15 (6) | `fire/brazier` 화로 | 2개 · 90장 | 시드 8 / 0 · 22 · 4 · 62 · 89 | 유지 | 좁은 삼각 불길 | 빛 꺼도 화로 구분 | 불티 높이 변화 | 받침 위에 고정 | 위로 흩어진 점 | [모닥불](../../design-system/catalog.html?id=fire.camp) |
| S16 (7) | `fire/campfire` 모닥불 | 3개 · 90장 | 시드 3 / 0 · 22 · 65 · 62 · 89 [확대](detail.md#d18) | 유지 | 모닥불과 장작 | 밝은 배경에서 속이 밝아도 장작 남음 | 불끝과 불티 분리 | 장작에 붙은 밑동 | 위로 검은 연기 | [모닥불](../../design-system/catalog.html?id=fire.camp) |
| S17 (8) | `fire/candle` 촛불 | 3개 · 120장 | 시드 2 / 0 · 30 · 77 · 83 · 119 | 유지 | 초 위 긴 불꽃 | 흰 심과 누런 테 | 작은 폭 변화 | 심지 위에 고정 | 연기 가늘게 남음 | [횃불](../../design-system/catalog.html?id=fire.torch) |
| S18 (9) | `fire/fire-breath` 화염 숨결 | 1개 · 45장 | 시드 6 / 0 · 11 · 37 · 31 · 44 | 유지 | 분사 방향으로 퍼진 갈래 | 백색 뿌리와 붉은 끝 | 끝의 폭 변동 | 왼쪽에서 길게 방사 | 상단 연기 분리 | [화염방사기](../../design-system/catalog.html?id=fire.jet) |

## S03

![도판 S03](frames/S03.png)

[원본 다섯 장 나란히](frames/N03.png) · [구성 레이어](sources.csv)

| 행 | 대상 | 빛 ID · 발광 F | 근거 F | 분류 · 약한 원칙 | 형태와 세부 | 색과 빛 | 강약과 변화 | 주변 반응 | 소멸과 여운 | 가까운 기준작 |
|---|---|---|---|---|---|---|---|---|---|---|
| S19 (1) | `fire/fire-ring` 불의 고리 | 3개 · 70장 | 시드 6 / 1 · 28 · 29 · 77 · 110 | 유지 | 타원 둘레의 불길 | 빛 뺀 뒤에도 둘레 유지 | 작은 점에서 띠로 | 중앙 비어 있음 | 낮은 얼룩 | [불바닥](../../design-system/catalog.html?id=fire.floor) |
| S20 (2) | `fire/fire-tornado` 불 회오리 | 2개 · 60장 | 시드 4 / 0 · 15 · 30 · 41 · 59 | 유지 | 꼬인 불기둥 | 두 갈래 노란 심 | 상단 굽이 변동 | 좁은 뿌리 고정 | 상단 연기와 점 | [불 장벽](../../design-system/catalog.html?id=fire.wall) |
| S21 (3) | `fire/fireball` 파이어볼 | 1개 · 36장 | 시드 5 / 0 · 9 · 15 · 25 · 35 | 유지 | 작은 구와 긴 꼬리 | 흰 중심과 붉은 후미 | 꼬리 굵기 변동 | 구 뒤에 연기 | 어두운 점까지 분리 | [불 비행](../../design-system/catalog.html?id=fire.flight) |
| S22 (4) | `fire/flame-pillar` 화염 기둥 | 3개 · 121장 | 시드 5 / 2 · 35 · 19 · 93 · 132 [확대](detail.md#d09) | 개선 후보 · **색과 빛** | 폭이 일정한 직선 기둥 | 거의 전 높이를 흰 심이 차지 | 두 시점 모두 내부 차이 작음 | 밑동에 충격 집중 | 위에 연기 아래에 잔불 | [불 장벽](../../design-system/catalog.html?id=fire.wall) |
| S23 (5) | `fire/flamethrower` 화염 분사 | 1개 · 48장 | 시드 3 / 0 · 12 · 34 · 33 · 47 [확대](detail.md#d10) | 개선 후보 · **색과 빛** | 좁은 직선형 분사 | 밝은 배경에서 흰 줄과 불끝이 합쳐짐 | 21~27에 분사 공백 이동 | 끝에 연기 집중 | 34에 다시 이어짐 | [화염방사기](../../design-system/catalog.html?id=fire.jet) |
| S24 (6) | `fire/meteor` 운석 낙하 | 5개 · 104장 | 시드 9 / 0 · 36 · 19 · 99 · 142 | 유지 | 사선 꼬리와 낙점 | 불티에서 검은 연기로 연결 | 낙하 뒤 폭발 | 낙점에 낮은 확산 | 바닥 잔광 | [단발](../../design-system/catalog.html?id=fire.single) |
| S25 (7) | `fire/spirit-flame` 영혼불 | 1개 · 90장 | 시드 7 / 0 · 22 · 73 · 62 · 89 | 유지 | 갈라지는 청색 불끝 | 흰 가장자리와 어두운 안쪽 | 위쪽이 좌우로 휨 | 밑동 폭 안정 | 위로 어두운 연무 | [횃불](../../design-system/catalog.html?id=fire.torch) |
| S26 (8) | `fire/torch` 횃불 | 1개 · 60장 | 시드 4 / 0 · 15 · 19 · 41 · 59 | 유지 | 가는 불과 긴 손잡이 | 빛을 빼면 심지 분명 | 상단 불티 수 변화 | 손잡이 위 발생 | 연기와 점 분리 | [횃불](../../design-system/catalog.html?id=fire.torch) |
| S27 (9) | `holy/feather-burst` 깃털 폭발 | 4개 · 78장 | 시드 4 / 0 · 20 · 5 · 55 · 78 | 보류 | 깃 모양 방사 | 밝은 배경에서 흰 덩이 | 밀집 뒤 분리 | 한 중심에서 퍼짐 | 낱개 깃털 | [얼음 지면 폭발](../../design-system/catalog.html?id=ice.burst) |

## S04

![도판 S04](frames/S04.png)

[원본 다섯 장 나란히](frames/N04.png) · [구성 레이어](sources.csv)

| 행 | 대상 | 빛 ID · 발광 F | 근거 F | 분류 · 약한 원칙 | 형태와 세부 | 색과 빛 | 강약과 변화 | 주변 반응 | 소멸과 여운 | 가까운 기준작 |
|---|---|---|---|---|---|---|---|---|---|---|
| S28 (1) | `holy/smite` 천벌 | 10개 · 75장 | 시드 9 / 0 · 19 · 18 · 53 · 76 | 보류 | 가는 광선과 반원 | 밝은 배경에 중심이 묻힘 | 광선 뒤 잔열 | 지면에 얇은 고리 | 연기 한 줄 | [번개 공중 폭발](../../design-system/catalog.html?id=lightning.burst) |
| S29 (2) | `ice/blizzard-vortex` 눈보라 소용돌이 | 1개 · 60장 | 시드 17 / 0 · 15 · 5 · 41 · 59 | 유지 | 토네이도형 궤적 | 청색과 흰 결 | 깔때기 굽이 변화 | 하단 눈 띠 고정 | 바깥점이 상부로 | [얼음 잔상](../../design-system/catalog.html?id=ice.trail) |
| S30 (3) | `ice/freeze` 빙결 | 7개 · 114장 | 시드 5 / 0 · 29 · 76 · 82 · 117 | 보류 | 기둥에서 파편으로 | 흰 면이 정점에 내부를 덮음 | 곧 분리돼 예고 가능성 | 바닥선 유지 | 파편 잔점 | [얼음 블록](../../design-system/catalog.html?id=ice.block) |
| S31 (4) | `ice/frost-breath` 냉기 숨결 | 2개 · 36장 | 시드 11 / 0 · 9 · 26 · 25 · 35 [확대](detail.md#d08) | 개선 후보 · **색과 빛** | 긴 삼각 안개 | 밝은 바탕에서 분사 심과 갈래 구분이 약함 | 끝자락 형태 변동 | 왼쪽 좁은 출발점 | 안개가 옆으로 갈라짐 | [얼음 잔상](../../design-system/catalog.html?id=ice.trail) |
| S32 (5) | `ice/frost-nova` 서리 파동 | 5개 · 102장 | 시드 4 / 0 · 25 · 16 · 71 · 101 [확대](detail.md#d07) | 개선 후보 · **색과 빛** | 눈꽃과 타원 | 밝은 배경에 9~12의 눈꽃이 흰 점으로 합쳐짐 | 팽창 뒤 낮아짐 | 지면에 가시 띠 | 외곽만 남음 | [얼음 지면 폭발](../../design-system/catalog.html?id=ice.burst) |
| S33 (6) | `ice/ice-crystal` 얼음 결정 | 3개 · 90장 | 시드 21 / 0 · 22 · 3 · 62 · 89 | 유지 | 능선이 나뉜 마름모 | 짙은 밑면과 흰 모서리 | 상단 반짝임 이동 | 아래 작은 반사 | 형태 유지하며 부유 | [얼음 구체](../../design-system/catalog.html?id=ice.orb) |
| S34 (7) | `ice/ice-lance` 얼음 창 | 1개 · 24장 | 시드 13 / 0 · 6 · 22 · 16 · 23 | 유지 | 긴 한 방향 창 | 빛 없이도 푸른 선명한 날 | 본체 유지하며 잔점 변동 | 창 뒤로 분무 | 뒤로 갈수록 가늘어짐 | [얼음 비행](../../design-system/catalog.html?id=ice.flight) |
| S35 (8) | `ice/ice-shatter` 얼음 파열 | 5개 · 80장 | 시드 6 / 0 · 20 · 21 · 56 · 80 | 유지 | 상자형 결정 | 흰 예고 뒤 파란 조각 | 분리 후 산개 | 아래로 조각 분산 | 낮은 파편만 | [얼음 블록](../../design-system/catalog.html?id=ice.block) |
| S36 (9) | `ice/ice-spikes` 얼음 가시 | 5개 · 86장 | 시드 3 / 2 · 24 · 41 · 62 · 88 [확대](detail.md#d05) | 유지 | 같은 방향 가시 열 | 41·42에 흰 예고 | 43에 파편 분리 | 공통 지면 축 | 지면에 짧은 조각 | [얼음 가시](../../design-system/catalog.html?id=ice.spikes) |

## S05

![도판 S05](frames/S05.png)

[원본 다섯 장 나란히](frames/N05.png) · [구성 레이어](sources.csv)

| 행 | 대상 | 빛 ID · 발광 F | 근거 F | 분류 · 약한 원칙 | 형태와 세부 | 색과 빛 | 강약과 변화 | 주변 반응 | 소멸과 여운 | 가까운 기준작 |
|---|---|---|---|---|---|---|---|---|---|---|
| S37 (1) | `ice/icicle-fall` 고드름 낙하 | 5개 · 71장 | 시드 4 / 0 · 18 · 29 · 51 · 73 | 유지 | 위 고드름과 아래 충돌점 | 빛 꺼도 파편 확인 | 낙하 뒤 집중 | 아래에 눈 띠 | 낮은 파편 | [얼음 가시](../../design-system/catalog.html?id=ice.spikes) |
| S38 (2) | `ice/snowflake-burst` 눈송이 폭발 | 7개 · 94장 | 시드 8 / 0 · 23 · 5 · 65 · 93 | 유지 | 방사 눈 결정 | 발광 뒤 개별 눈송이 분리 | 단일 광점에서 고리로 | 중심을 비워 확산 | 작은 점 | [얼음 지면 폭발](../../design-system/catalog.html?id=ice.burst) |
| S39 (3) | `impacts/bullet-impact` 벽면 충돌 | 4개 · 27장 | 시드 6 / 0 · 9 · 0 · 26 · 37 | 유지 | 벽에서 튕긴 선 | 주황 날과 흰 끝 | 초기 집중 후 반동 | 오른쪽 충돌 | 검은 잔점 | [단발](../../design-system/catalog.html?id=fire.single) |
| S40 (4) | `impacts/ground-slam` 지면 강타 | 4개 · 67장 | 시드 5 / 0 · 22 · 0 · 62 · 89 | 유지 | 흙먼지와 지면 띠 | 초기 빛 뒤 보라 그늘 | 중앙 상승 | 낮게 양옆 반응 | 연기 분리 | [폭발 후 연기](../../design-system/catalog.html?id=smoke.burst) |
| S41 (5) | `lightning/ball-lightning` 구형 번개 | 1개 · 120장 | 시드 9 / 0 · 30 · 62 · 83 · 119 [확대](detail.md#d03) | 개선 후보 · **강약과 변화** | 작은 구와 긴 방전 | 흰 줄기와 구가 분리 | 62~65의 낙점은 비슷하나 경로 급변 | 구 아래로 접속 | 66엔 낙점 빛만 분리 | [번개 구체](../../design-system/catalog.html?id=lightning.orb) |
| S42 (6) | `lightning/chain-lightning` 연쇄 번개 | 5개 · 45장 | 시드 3 / 1 · 14 · 10 · 36 · 51 | 유지 | 굽은 가로 줄기 | 끝 광점과 약한 중간 | 끝점 뒤 푸른 흔적 | 중간 접점에 불씨 | 어두운 잔점 | [번개 잔상](../../design-system/catalog.html?id=lightning.trail) |
| S43 (7) | `lightning/charge-up` 전기 충전 | 5개 · 69장 | 시드 4 / 0 · 19 · 49 · 54 · 77 | 보류 | 뒤엉킨 가지 | 정점에 심이 한 덩어리 | 구에서 바깥으로 확장 | 구체 주변 방전 | 잔류 길 미확인 | [번개 구체](../../design-system/catalog.html?id=lightning.orb) |
| S44 (8) | `lightning/electrified` 감전 | 1개 · 60장 | 시드 5 / 0 · 15 · 4 · 41 · 59 | 유지 | 인체 외곽을 따르는 가지 | 강한 흰 줄기와 보라 윤곽 | 밝고 어두운 장 구분 | 몸에 붙은 전류 | 끝에 일부 길 지속 | [번개 구체](../../design-system/catalog.html?id=lightning.orb) |
| S45 (9) | `lightning/lightning-strike` 낙뢰 | 3개 · 85장 | 시드 5 / 0 · 22 · 22 · 62 · 88 [확대](detail.md#d01) | 유지 | 같은 경로에 가지가 붙음 | 23~24 흰 심과 푸른 가지 | 암전 뒤 줄기 강조 | 맨 아래 광점 | 45 이후 가는 선과 붉은 잔점 | [번개 명중](../../design-system/catalog.html?id=lightning.hit) |

## S06

![도판 S06](frames/S06.png)

[원본 다섯 장 나란히](frames/N06.png) · [구성 레이어](sources.csv)

| 행 | 대상 | 빛 ID · 발광 F | 근거 F | 분류 · 약한 원칙 | 형태와 세부 | 색과 빛 | 강약과 변화 | 주변 반응 | 소멸과 여운 | 가까운 기준작 |
|---|---|---|---|---|---|---|---|---|---|---|
| S46 (1) | `lightning/plasma-ball` 플라스마 볼 | 2개 · 90장 | 시드 6 / 0 · 22 · 35 · 62 · 89 | 유지 | 원 안의 굽은 가지 | 자주 테두리와 흰 심 | 갈래 위치 변화 | 중앙에서 테두리에 접촉 | 구체 유지 | [번개 구체](../../design-system/catalog.html?id=lightning.orb) |
| S47 (2) | `lightning/spark-arc` 상승 전류 | 2개 · 60장 | 시드 2 / 0 · 15 · 42 · 41 · 59 | 유지 | 전극 사이 가로 전류 | 빛 꺼도 줄기 유지 | 아래에서 위로 이동 | 전극 양단에 주황빛 | 전극만 남음 | [번개 잔상](../../design-system/catalog.html?id=lightning.trail) |
| S48 (3) | `lightning/storm-cloud` 폭풍 구름 | 1개 · 90장 | 시드 8 / 0 · 22 · 52 · 62 · 89 | 유지 | 낮은 구름과 수직 줄기 | 밝은 배경은 줄기 약함 | 낙뢰 전후 빗점 | 구름 밑에서 시작 | 비만 남음 | [번개 명중](../../design-system/catalog.html?id=lightning.hit) |
| S49 (4) | `lightning/tesla-coil` 전기 코일 | 1개 · 72장 | 시드 4 / 0 · 18 · 14 · 50 · 71 | 유지 | 기둥 위 여러 갈래 | 청백색과 구리 기둥 분리 | 방전 길이 변화 | 전극에 접속 | 짧은 길로 교대 | [번개 잔상](../../design-system/catalog.html?id=lightning.trail) |
| S50 (5) | `lightning/thunderclap` 천둥 파동 | 5개 · 31장 | 시드 6 / 1 · 14 · 5 · 38 · 54 | 보류 | 지면 방사 고리 | 밝은 배경에서 가지 뭉침 | 집중 후 넓어짐 | 가로로 낮은 반응 | 연무와 잔점 | [번개 공중 폭발](../../design-system/catalog.html?id=lightning.burst) |
| S51 (6) | `lightning/zap-hit` 전기 타격 | 2개 · 25장 | 시드 3 / 0 · 7 · 2 · 18 · 26 | 유지 | 줄기 끝에서 갈라짐 | 푸른 잔류와 흰 심 구별 | 명중 뒤 분산 | 오른쪽 점 주위 | 어두운 보라 선 | [번개 명중](../../design-system/catalog.html?id=lightning.hit) |
| S52 (7) | `melee/hammer-smash` 내려치기 | 5개 · 49장 | 시드 9 / 0 · 14 · 29 · 38 · 54 | 보류 | 낮은 둥근 먼지 반복 | 보라 명암이 평평함 | 돔 뒤 먼지 분리 | 낮은 지면 균열 | 희미한 점 | [폭발 후 연기](../../design-system/catalog.html?id=smoke.burst) |
| S53 (8) | `melee/heavy-cleave` 강한 베기 | 5개 · 50장 | 시드 5 / 0 · 14 · 11 · 38 · 54 | 유지 | 휘어진 주황 날 | 노란 타격점과 붉은 등 | 접촉 뒤 분사 | 아래 지면 반응 | 먼지와 불씨 | [단발](../../design-system/catalog.html?id=fire.single) |
| S54 (9) | `melee/scythe-reap` 어둠 베기 | 4개 · 54장 | 시드 13 / 1 · 15 · 13 · 39 · 55 | 유지 | 넓은 낫 궤적 | 흰 날과 보라 뒷면 | 긴 호가 점으로 변함 | 한끝에 별빛 | 호 따라 연무 분해 | [번개 잔상](../../design-system/catalog.html?id=lightning.trail) |

## S07

![도판 S07](frames/S07.png)

[원본 다섯 장 나란히](frames/N07.png) · [구성 레이어](sources.csv)

| 행 | 대상 | 빛 ID · 발광 F | 근거 F | 분류 · 약한 원칙 | 형태와 세부 | 색과 빛 | 강약과 변화 | 주변 반응 | 소멸과 여운 | 가까운 기준작 |
|---|---|---|---|---|---|---|---|---|---|---|
| S55 (1) | `melee/spear-sweep` 하단 휩쓸기 | 4개 · 15장 | 시드 10 / 0 · 11 · 4 · 29 · 42 | 유지 | 낮게 휘는 한 줄 | 끝이 밝고 뒤에 푸른 선 | 호 뒤 먼지 | 지면 가로 반응 | 띄엄띄엄 남는 먼지 | [번개 잔상](../../design-system/catalog.html?id=lightning.trail) |
| S56 (2) | `melee/whip-crack` 파동 타격 | 4개 · 20장 | 시드 3 / 0 · 6 · 7 · 17 · 24 | 보류 | 가는 선 끝 별 | 밝은 배경에서 끝점 약함 | 가로 전진 뒤 섬광 | 선 끝에 집중 | 한두 잔점 | [번개 명중](../../design-system/catalog.html?id=lightning.hit) |
| S57 (3) | `moves/fireball-throw` 파이어볼 던지기 | 0개 · 118장 | 시드 1 / 3 · 51 · 75 · 137 · 195 | 유지 | 좌측 준비와 우측 폭발 | 주황 화염 뒤 어두운 연무 | 폭발 뒤 기둥 | 오른쪽 아래 확산 | 희미한 그을음 | [단발](../../design-system/catalog.html?id=fire.single) |
| S58 (4) | `moves/ice-lance-throw` 얼음 창 던지기 | 0개 · 122장 | 시드 1 / 2 · 32 · 40 · 87 · 123 | 유지 | 긴 창 뒤 눈송이 | 밝은 배경에서 흰 심 약함 | 비행과 파열 구분 | 오른쪽 명중 위치 | 점 하나 남음 | [얼음 명중](../../design-system/catalog.html?id=ice.hit) |
| S59 (5) | `moves/lightning-call` 번개 소환 | 1개 · 85장 | 시드 1 / 1 · 22 · 22 · 60 · 86 [확대](detail.md#d02) | 유지 | 갈라진 수직 경로 | 암전에서 24에 흰 심 | 같은 굴곡이 다시 밝아짐 | 아래 불씨 | 청색 잔선 | [번개 명중](../../design-system/catalog.html?id=lightning.hit) |
| S60 (6) | `moves/meteor-call` 운석 소환 | 0개 · 143장 | 시드 1 / 2 · 48 · 62 · 130 · 185 | 보류 | 기둥과 운석 동시 노출 | 두 곳 모두 흰 광원 | 낙하 중 소환 기둥도 강함 | 지면 두 점 경쟁 | 오른쪽 연무 | [단발](../../design-system/catalog.html?id=fire.single) |
| S61 (7) | `moves/rocket-launcher` 발사와 폭발 | 1개 · 96장 | 시드 1 / 18 · 60 · 41 · 136 · 187 | 유지 | 선형 비행 뒤 반구 | 폭발과 회색 연기 분리 | 오른쪽에서 급히 커짐 | 아래로 퍼진 호 | 희미한 얼룩 | [단발](../../design-system/catalog.html?id=fire.single) |
| S62 (8) | `nature/boulder` 바위 낙하 | 4개 · 28장 | 시드 11 / 0 · 17 · 39 · 48 · 68 | 보류 | 둥근 먼지가 사선 반복 | 회색 농도 비슷함 | 섬광 뒤 먼지 | 낮은 파편 띠 | 점처럼 옅어짐 | [폭발 후 연기](../../design-system/catalog.html?id=smoke.burst) |
| S63 (9) | `nature/earth-spike` 대지 가시 | 5개 · 59장 | 시드 5 / 0 · 24 · 32 · 67 · 96 | 유지 | 높은 중앙 돌기와 양쪽 흙 | 밝은 면과 그늘 분리 | 솟은 뒤 하강 | 먼지와 바닥 열 | 낮은 흔적 | [얼음 가시](../../design-system/catalog.html?id=ice.spikes) |

## S08

![도판 S08](frames/S08.png)

[원본 다섯 장 나란히](frames/N08.png) · [구성 레이어](sources.csv)

| 행 | 대상 | 빛 ID · 발광 F | 근거 F | 분류 · 약한 원칙 | 형태와 세부 | 색과 빛 | 강약과 변화 | 주변 반응 | 소멸과 여운 | 가까운 기준작 |
|---|---|---|---|---|---|---|---|---|---|---|
| S64 (1) | `nature/poison-cloud` 독구름 | 1개 · 120장 | 시드 3 / 0 · 30 · 10 · 83 · 119 | 보류 | 낮고 긴 띠 | 어두운 배경에 보라 안개 약함 | 높이 변화 작음 | 지면 녹색 빛 강조 | 반복 이음 미확인 | [지면 연막](../../design-system/catalog.html?id=smoke.ground) |
| S65 (2) | `nature/quake` 지진 | 2개 · 87장 | 시드 12 / 2 · 24 · 28 · 63 · 89 | 유지 | 가로 균열 띠 | 노란 땅과 어두운 먼지 | 중앙에서 확산 | 띠 위로 연기 | 붉은 선만 | [폭발 후 연기](../../design-system/catalog.html?id=smoke.burst) |
| S66 (3) | `nature/root-snare` 뿌리 속박 | 5개 · 64장 | 시드 7 / 0 · 20 · 19 · 55 · 79 | 보류 | 감긴 뿌리 | 빛 켜면 줄기가 뭉침 | 모였다 풀림 | 지면에 작은 흙 | 잔점 몇 개 | [지면 연막](../../design-system/catalog.html?id=smoke.ground) |
| S67 (4) | `nature/thorns` 가시 지대 | 4개 · 63장 | 시드 8 / 0 · 18 · 16 · 49 · 70 | 유지 | 크기 다른 가시 열 | 빛 없이도 각각 구분 | 발광 뒤 어두워짐 | 발밑 잎과 먼지 | 지면에 작은 점 | [얼음 가시](../../design-system/catalog.html?id=ice.spikes) |
| S68 (5) | `nature/toxic-puddle` 독 웅덩이 | 1개 · 120장 | 시드 2 / 0 · 30 · 74 · 83 · 119 | 유지 | 넓은 웅덩이와 거품 | 연두색 국소 빛 | 기포 위치 변동 | 낮은 표면에 밀착 | 위쪽 가는 김 | [지면 연막](../../design-system/catalog.html?id=smoke.ground) |
| S69 (6) | `projectiles/bullet-tracer` 빛 궤적 | 5개 · 18장 | 시드 4 / 0 · 4 · 6 · 12 · 17 | 유지 | 긴 직선 흔적 | 끝에 흰 점 | 선 길이 유지 | 뒤쪽에 작은 불티 | 가는 점무리 | [불 비행](../../design-system/catalog.html?id=fire.flight) |
| S70 (7) | `projectiles/cannonball` 포물선 비행 | 3개 · 38장 | 시드 4 / 0 · 24 · 36 · 68 · 97 | 보류 | 발사 뒤 큰 둥근 구름 | 밝은 배경에서 경계 약함 | 구름이 탄체보다 두드러짐 | 발사점에 집중 | 덩이째 어두워짐 | [폭발 후 연기](../../design-system/catalog.html?id=smoke.burst) |
| S71 (8) | `projectiles/flare` 신호 섬광 | 6개 · 133장 | 시드 2 / 0 · 37 · 26 · 102 · 146 | 유지 | 긴 수직 잔상 | 적색 광점과 회색 선 | 상승 후 작은 불티 | 신호탄 아래 가는 줄 | 위쪽 불티 | [이동 연기](../../design-system/catalog.html?id=smoke.trail) |
| S72 (9) | `projectiles/homing-missile` 유도 비행 | 2개 · 79장 | 시드 8 / 0 · 26 · 39 · 74 · 105 | 유지 | 곡선 연기와 반구 | 화구와 회색 선 분리 | 비행 뒤 확대 | 경로 끝에 반응 | 낙점 연기 | [단발](../../design-system/catalog.html?id=fire.single) |

## S09

![도판 S09](frames/S09.png)

[원본 다섯 장 나란히](frames/N09.png) · [구성 레이어](sources.csv)

| 행 | 대상 | 빛 ID · 발광 F | 근거 F | 분류 · 약한 원칙 | 형태와 세부 | 색과 빛 | 강약과 변화 | 주변 반응 | 소멸과 여운 | 가까운 기준작 |
|---|---|---|---|---|---|---|---|---|---|---|
| S73 (1) | `projectiles/muzzle-pistol` 짧은 발사광 | 3개 · 16장 | 시드 3 / 0 · 13 · 0 · 36 · 51 | 유지 | 짧은 삼각 섬광 | 흰 심과 주황 날 | 섬광 뒤 길게 연무 | 발사점 위로 연무 | 작은 탄피 점 | [단발](../../design-system/catalog.html?id=fire.single) |
| S74 (2) | `projectiles/muzzle-shotgun` 넓은 발사광 | 3개 · 29장 | 시드 5 / 0 · 23 · 0 · 65 · 93 | 유지 | 넓은 방사 섬광 | 주황 갈래 분리 | 강하게 열고 흐려짐 | 연기가 오른쪽으로 확장 | 작은 점 | [단발](../../design-system/catalog.html?id=fire.single) |
| S75 (3) | `projectiles/muzzle-smg` 연속 발사광 | 3개 · 30장 | 시드 6 / 0 · 7 · 0 · 20 · 29 | 유지 | 가로 화구 반복 | 밝은 심과 어두운 김 | 불꽃 없는 장과 교대 | 왼쪽 아래 탄피 | 연기가 상단에 지속 | [연사](../../design-system/catalog.html?id=fire.repeat) |
| S76 (4) | `projectiles/rocket` 추진 비행 | 2개 · 36장 | 시드 5 / 0 · 9 · 25 · 25 · 35 | 유지 | 수평 미사일과 연기 | 오른쪽 밝은 불과 어두운 후미 | 연기 굴곡만 변동 | 뒷부분에 직접 연결 | 멀수록 어두움 | [불 비행](../../design-system/catalog.html?id=fire.flight) |
| S77 (5) | `scifi/emp-blast` 전자기 파동 | 5개 · 65장 | 시드 33 / 0 · 22 · 15 · 62 · 88 | 유지 | 가로줄이 들어간 돔 | 흰 심 뒤 푸른 테 유지 | 중앙에서 부풀어 확산 | 바닥 원과 중심 맞음 | 푸른 점 | [번개 공중 폭발](../../design-system/catalog.html?id=lightning.burst) |
| S78 (6) | `scifi/energy-core` 에너지 코어 | 2개 · 72장 | 시드 35 / 0 · 18 · 39 · 50 · 71 | 유지 | 틀 안의 원형 핵 | 빛 없이 나선 선명 | 주변 고리 팽창 | 기둥 중앙에 유지 | 가느다란 방전 | [번개 구체](../../design-system/catalog.html?id=lightning.orb) |
| S79 (7) | `scifi/jetpack` 추진 불꽃 | 1개 · 60장 | 시드 30 / 0 · 15 · 45 · 41 · 59 | 유지 | 두 개의 수직 분사 | 주황 뿌리와 회색 연기 | 두 기둥 길이 변동 | 양쪽 노즐과 정렬 | 하단 연기 분리 | [화염방사기](../../design-system/catalog.html?id=fire.jet) |
| S80 (8) | `scifi/warp-in` 전송 등장 | 8개 · 89장 | 시드 3 / 1 · 23 · 12 · 63 · 89 | 보류 | 수직 격자 기둥 | 빛 없이도 중심이 흰 기둥 | 격자로 바뀌어 약화 | 지면 고리 맞음 | 얇은 흔적 | [불 장벽](../../design-system/catalog.html?id=fire.wall) |
| S81 (9) | `shadow/curse` 저주 | 4개 · 81장 | 시드 9 / 0 · 25 · 17 · 70 · 100 | 보류 | 해골과 구형 테두리 | 발광이 눈구멍을 덮음 | 중심 발광 후 분리 | 아래 소용돌이 | 보라 잔점 | [번개 구체](../../design-system/catalog.html?id=lightning.orb) |

## S10

![도판 S10](frames/S10.png)

[원본 다섯 장 나란히](frames/N10.png) · [구성 레이어](sources.csv)

| 행 | 대상 | 빛 ID · 발광 F | 근거 F | 분류 · 약한 원칙 | 형태와 세부 | 색과 빛 | 강약과 변화 | 주변 반응 | 소멸과 여운 | 가까운 기준작 |
|---|---|---|---|---|---|---|---|---|---|---|
| S82 (1) | `shadow/grasping-hands` 그림자 손 | 2개 · 83장 | 시드 5 / 1 · 22 · 26 · 59 · 84 | 유지 | 지면에서 솟는 손 | 보라 윤곽과 흰 손끝 | 기립 후 가라앉음 | 지면 원에 연결 | 점만 남음 | [지면 연막](../../design-system/catalog.html?id=smoke.ground) |
| S83 (2) | `shadow/necro-skulls` 망령 해골 | 2개 · 90장 | 시드 6 / 0 · 22 · 0 · 62 · 89 | 유지 | 중심 불과 해골 궤도 | 청록 심과 어두운 꼬리 | 해골 위치 교체 | 중심 불꽃 고정 | 외곽 꼬리 약화 | [횃불](../../design-system/catalog.html?id=fire.torch) |
| S84 (3) | `shadow/shadow-flames` 그림자 불꽃 | 1개 · 72장 | 시드 12 / 0 · 18 · 71 · 50 · 71 | 유지 | 삼각 검은 불꽃 | 보라 끝과 안쪽 그늘 | 길이 다른 불끝 | 낮은 밑동 | 연기가 위로 | [모닥불](../../design-system/catalog.html?id=fire.camp) |
| S85 (4) | `shadow/shadow-tendrils` 그림자 촉수 | 3개 · 88장 | 시드 3 / 1 · 23 · 19 · 62 · 88 | 유지 | 여러 개의 굽은 줄기 | 가장자리 보라 반사 | 솟은 뒤 누움 | 지면 타원에 접촉 | 바닥 점 | [지면 연막](../../design-system/catalog.html?id=smoke.ground) |
| S86 (5) | `spawn/dissolve-burn` 연소 소멸 | 3개 · 98장 | 시드 16 / 0 · 26 · 14 · 73 · 104 | 유지 | 발부터 타는 윤곽 | 흰 경계와 주황 밑동 | 인물이 위로 줄어듦 | 하단에서 몸통으로 | 불티와 연기만 | [만료](../../design-system/catalog.html?id=fire.drift) |
| S87 (6) | `spawn/poof` 연기 소멸 | 5개 · 43장 | 시드 21 / 0 · 11 · 4 · 29 · 42 | 보류 | 둥근 흰 연기 | 정점에 별과 윗면이 뭉침 | 분리 뒤 작은 군집 | 중심에서 퍼짐 | 큰 점 하나 | [공중 연기](../../design-system/catalog.html?id=smoke.air) |
| S88 (7) | `spawn/shatter-death` 빙결 소멸 | 4개 · 95장 | 시드 14 / 0 · 24 · 43 · 67 · 96 | 유지 | 얼어붙은 실루엣 | 흰 예고 뒤 푸른 파편 | 전신 강조 후 분해 | 지면 따라 산개 | 낮은 조각 | [얼음 블록](../../design-system/catalog.html?id=ice.block) |
| S89 (8) | `spawn/spawn-portal` 소환문 | 8개 · 108장 | 시드 6 / 0 · 27 · 31 · 76 · 108 | 유지 | 좁은 기둥과 바닥 고리 | 밝은 배경에서 윗부분 희미 | 상승 뒤 연기 | 바닥 원에 반응 | 낮은 파편 | [번개 공중 폭발](../../design-system/catalog.html?id=lightning.burst) |
| S90 (9) | `spawn/summon-rise` 소환 등장 | 2개 · 134장 | 시드 9 / 1 · 34 · 68 · 94 · 134 | 유지 | 인물 주위 불바닥 | 가운데 인물과 붉은 경계 | 불꽃 먼저 인물 나중 | 발밑 원 유지 | 불티만 남음 | [불바닥](../../design-system/catalog.html?id=fire.floor) |

## S11

![도판 S11](frames/S11.png)

[원본 다섯 장 나란히](frames/N11.png) · [구성 레이어](sources.csv)

| 행 | 대상 | 빛 ID · 발광 F | 근거 F | 분류 · 약한 원칙 | 형태와 세부 | 색과 빛 | 강약과 변화 | 주변 반응 | 소멸과 여운 | 가까운 기준작 |
|---|---|---|---|---|---|---|---|---|---|---|
| S91 (1) | `status/burning` 연소 | 1개 · 36장 | 시드 3 / 0 · 9 · 18 · 25 · 35 [확대](detail.md#d12) | 유지 | 전신 섬광과 작은 불길 | 흰 실루엣이 몸통 강조 | 18과 0에 반복 강조 | 발밑 반사광 동기화 | 불티 사이로 다음 박자 | [횃불](../../design-system/catalog.html?id=fire.torch) |
| S92 (2) | `status/frozen` 한기 | 2개 · 60장 | 시드 4 / 0 · 15 · 0 · 41 · 59 | 유지 | 얼음 입은 형상 | 어두운 몸과 밝은 테 | 외곽 눈점 변화 | 발밑 밝은 선 | 형상 지속 | [얼음 가시](../../design-system/catalog.html?id=ice.spikes) |
| S93 (3) | `status/petrified` 석화 | 4개 · 72장 | 시드 3 / 0 · 27 · 67 · 76 · 109 | 유지 | 굳은 인물과 분리 조각 | 빛 끄면 틈 명확 | 형상 뒤 분해 | 바닥 먼지 | 가는 파편 | [얼음 블록](../../design-system/catalog.html?id=ice.block) |
| S94 (4) | `status/rage` 분노 | 2개 · 36장 | 시드 6 / 0 · 9 · 2 · 25 · 35 | 보류 | 얼굴 부호와 붉은 선 | 머리 근처에 밝은 점 | 형상과 표시 교대 | 발밑 띠 | 불씨 지속 | [횃불](../../design-system/catalog.html?id=fire.torch) |
| S95 (5) | `transitions/burn-away` 연소 전환 | 1개 · 88장 | 시드 3 / 0 · 22 · 55 · 62 · 88 | 유지 | 화면을 가르는 불 테 | 주황 선과 검은 막 | 구멍 크기 변화 | 화면 경계 통과 의도 | 후반 테 확장 | [불바닥](../../design-system/catalog.html?id=fire.floor) |
| S96 (6) | `ui/confetti` 축하 꽃가루 | 3개 · 84장 | 시드 11 / 0 · 25 · 8 · 69 · 98 | 보류 | 양 끝에서 터진 색종이 | 발광 꺼도 색 분리 | 시차를 두고 퍼짐 | 양쪽 분사구 | 낮은 색점 | [단발](../../design-system/catalog.html?id=fire.single) |
| S97 (7) | `water/waterfall` 폭포 | 2개 · 60장 | 시드 5 / 0 · 15 · 5 · 41 · 59 | 유지 | 긴 물줄기와 낮은 김 | 밝은 흰물과 진한 중간 | 개별 줄기 변동 | 아래에 물보라 | 수면 띠 지속 | [지면 연막](../../design-system/catalog.html?id=smoke.ground) |
| S98 (8) | `weather/blizzard` 눈보라 | 1개 · 240장 | 시드 9 / 0 · 60 · 142 · 167 · 239 | 유지 | 전폭 눈보라 띠 | 밝은 배경에서 결 약함 | 가로 바람 굵기 변화 | 바닥 눈 경계 지속 | 양쪽 통과 의도 | [얼음 잔상](../../design-system/catalog.html?id=ice.trail) |
| S99 (9) | `weather/clouds` 구름 | 1개 · 360장 | 시드 7 / 0 · 90 · 184 · 251 · 359 | 유지 | 층진 구름 | 달과 어두운 구름 대비 | 옆으로 층 이동 | 달 가림과 노출 | 화면 가장자리 통과 | [공중 연기](../../design-system/catalog.html?id=smoke.air) |

## S12

![도판 S12](frames/S12.png)

[원본 다섯 장 나란히](frames/N12.png) · [구성 레이어](sources.csv)

| 행 | 대상 | 빛 ID · 발광 F | 근거 F | 분류 · 약한 원칙 | 형태와 세부 | 색과 빛 | 강약과 변화 | 주변 반응 | 소멸과 여운 | 가까운 기준작 |
|---|---|---|---|---|---|---|---|---|---|---|
| S100 (1) | `weather/fog` 안개 | 1개 · 360장 | 시드 5 / 0 · 90 · 253 · 251 · 359 | 유지 | 낮게 포개진 긴 안개 | 밝은 배경에서 층 구별 | 가로 위치 변화 | 화면 전폭에 걸침 | 경계 통과 의도 | [공중 연기](../../design-system/catalog.html?id=smoke.air) |
| S101 (2) | `weather/snow` 눈 | 1개 · 360장 | 시드 6 / 0 · 90 · 89 · 251 · 359 | 유지 | 크기 다른 눈점 | 작은 흰 점과 십자 | 점군 분포 변화 | 지면 밝은 눈 띠 | 전폭 강설 유지 | [얼음 잔상](../../design-system/catalog.html?id=ice.trail) |
| S102 (3) | `weather/storm` 폭풍 | 1개 · 99장 | 시드 5 / 0 · 75 · 90 · 209 · 299 | 유지 | 굽은 가지와 빗줄기 | 흰 심이 푸른 빛과 겹침 | 낙뢰 전후 빗장면 구분 | 바닥에 빛 반응 | 다시 빗줄기 | [번개 명중](../../design-system/catalog.html?id=lightning.hit) |
