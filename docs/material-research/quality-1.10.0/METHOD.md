# 측정·선정·판독 방법

[진단 요약](README.md) · [분리 재료](layers.md) · [합성 원본](composites.md) · [기본 재료](basic.md) · [추가 도판](detail.md)

## 2-A 입력 고정

2026-12-22의 작업 폴더에서 제품 소스가 바뀌기 전에 `src`, `studio`, `tools`, `upstream`, `vendor`, `package.json`과 필요한 기준표를 개인 scratch로 복사했다. 당시 HEAD는 `b5344f0f4f7e1af7a8c7b67d2902310d417e2f28`이다. 작업 폴더의 미커밋 문서 중 [계획](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/1.10.0.md)과 [요약](../../design-system/SUMMARY.md)을 판독 기준으로 삼았다. 동시 작업 중인 지면 연막은 입력에 없다.

재측정 전에 로컬 `artifacts/material-quality`의 측정 파일과 보고서, [기본 기준표](../../archive/design-system/BASELINE.csv), [연구 분류표](../CLASSIFICATION.csv)를 보존했다. 이전 JSON의 신호 보유 ID와 분류표의 네 재질을 교차해 72개를 먼저 추출했다. 재측정 뒤 [72개 표](before72.csv)와 ID·순서를 대조했다. 이 표는 기존 파일과 같은 해시를 확인한 원본 재검사 값으로 다시 내보낼 수 있다.

| 입력 | SHA-256 |
|---|---|
| 12월 14일 measurements.json 및 원본 재측정 | `b8ad2c2bdae0c515fedd1a913028fc8752a55bc54a450a0ad76504ad83d45b9e` |
| 12월 14일 Original.csv 및 보관 기준표 | `86f1c41c6c45c097b5c7661d3b29f6fa947463e3d88201c12d23bcab9eea759e` |
| CLASSIFICATION.csv | `02365b0a8f9392a9b75f405df21247f2e35002e1eb682dd15744c2e5f6e1ae52` |
| BASELINE.csv | `7d867c3df2224b5269779e28a91dee98e0ff2a753caaac3d13295abfaf26ced5` |
| materialSamples() 63행을 배열로 만든 JSON.stringify 결과, 끝 개행 없음 | `8e0c9583728ae8e66d1aaeef1c40a91d3dfab9ac50401aca5d7adf96d32701a3` |

기본 표본은 본체·잔상·발광·파동·파편·연기·지면 고리·광선 8종이다. [표본 생성기](../../../tools/material-samples.mjs)의 기본 24개, 프리셋 27개, 원본 고리 12개를 시드 5로 고정했다. `npm run audit:design`에서 63개 1,893프레임의 색상·발광 해시를 포함한 기준표 대조 및 종료 시점 공백 검사를 통과했다. [기본 수치](basics.csv)의 해시는 매 장 색상과 빛을 차례로 넣은 값이므로 기준표의 두 개별 해시와는 계산법이 다르다.

## 현재 출력 대조

1. [기존 검사](../../../tools/material-quality/scan.mjs)는 원래 크기에서 모든 레이어의 합성을 upstream과 매 장 대조하고, 단독 레이어는 보정 없이 원본 시간 전체로 잰다. `npm run audit:research`에서 [분류표와 카드](../../../tools/audit-material-research.mjs)가 현재 인벤토리와 같은지도 검사했다.
2. [재측정](../../../tools/quality-1.10.0/measure.mjs)은 [재료 화면](../../../studio/materials/main.js)이 쓰는 `createBundlePlayer`와 `newMaterialLayer`로 1,890개 ID의 162,574프레임을 다시 그렸다. 원본 시계 30fps, 각 원본의 기본 시드 한 개와 기본 팔레트, 무지연, 전체 버퍼가 조건이다. 사용자 저장 버전은 불러오지 않았다. 비교를 위해 앞뒤 빈 구간도 포함했다. ‘바로 시작’으로 자른 구간의 반복 신호나 화면 표시용 잘라내기 영역은 이 집계에 없다.
3. [여백](../../../src/effects/material-parts/render-bounds.js)은 좌우·상하 각각 늘어난 크기를 검사한 뒤 원래 사각형 바깥에 색 알파 또는 발광 RGB가 0보다 큰 장을 셌다. 249개 모두 추가 영역을 사용했다. 예컨대 `fire/flame-pillar#column`은 184×256에 위아래 40px씩 추가해 184×336이 됐고 F17부터 56장이 추가 공간을 썼다. [모닥불 빛](detail.md#d18)은 위아래 44px씩 늘어 90장 모두 추가 공간을 썼다. 외곽까지 닿은 확장 ID는 [세 개](edge.json)다. 모닥불 빛 F40·44·65와 매혹 빛 F1·37은 채널 최댓값 1, 산탄 발사광 F3은 6이다. 색 알파는 모두 0이다. 신호 기준보다 약하며 잘림을 육안으로 판정하지 않았다. 여백이 없는 재료에 대한 추가 영역과 확장 후 외곽 칸은 비워 뒀다.
4. [보정](../../../src/effects/material-parts/quality.js)은 기본 설정 `enhanced-v2` 100%가 들어온 171개를 같은 여백과 시간에서 무보정으로도 재생했다. 171개 모두 전체 색상·빛 해시가 달랐다. 여백과 보정을 둘 다 쓴 ID는 전체 10개다. 네 재질 357개에는 여백 8개와 보정 36개가 있으며 중복은 0개다. 여백 없는 ID의 무보정 해시는 기존과 전부 일치했다. 보정 전후에 신호 목록이 바뀐 ID는 0개다. 해시 차이는 출력 변화만 입증한다.
5. [편집기 대조](../../../tools/quality-1.10.0/editor.mjs)는 `partCue → partProject → renderProject`의 기본 ‘바로 시작’ 설정으로 각 ID의 현재 정점 한 장을 원본 시계의 같은 장과 비교했다. 정점이 활성 구간 밖이라면 가장 가까운 끝으로 맞춘다. 양쪽 크기와 보정 설정이 일치했고 1,890개 모두 표시되는 색상과 발광 RGB의 차이는 0px였다. 완전 투명한 색의 RGB와 발광의 상위 바이트는 무시했다. 편집기 전체 프레임과 브라우저 화면·내보내기까지 확인한 것은 아니다.

## 신호 해석

[기존 판정식](../../../tools/material-quality/measure.mjs)을 그대로 썼다. 배경은 `#101722`와 `#d8dce3`이다. 합성 뒤 배경과 RGB 중 한 채널이라도 24 이상 차이 나는 칸을 해당 배경의 표시 칸으로 센다. 활성 장은 알파 또는 발광량이 있는 장이다. 정점은 알파와 가장 강한 발광 채널의 합계가 최대인 장으로 지각상 가장 중요한 장과 다를 수 있다.

| 신호 | 뜻 | 기존 전체 | 현재 전체 | 현재 네 재질 |
|---|---|---:|---:|---:|
| edge | 어느 배경에서든 표시 칸이 경계에 닿은 장이 활성 장의 ¼ 이상 | 80 | 51 | 7 |
| seam | 반복 경계 RGB 차가 인접 차 P95의 3배와 최대 신호의 10%를 모두 초과 | 7 | 7 | 1 |
| brief | 활성 3장 이하 | 57 | 57 | 12 |
| gaps | 활성 구간 여러 개 | 263 | 263 | 40 |
| faint | 양쪽 배경에서 장별 표시 칸 최댓값 8 이하 | 28 | 28 | 4 |
| bright | 밝은 배경 누적 칸이 어두운 쪽의 ¼ 미만 | 12 | 12 | 4 |
| dark | 어두운 배경 누적 칸이 밝은 쪽의 ¼ 미만 | 48 | 48 | 8 |

한 ID에 여러 신호가 붙는다. 신호별 수를 더하지 않는다. 예를 들어 `status/burning#paint`는 반복 차 4,666, P95 1,228, 최대 신호 8,648로 seam에 해당하지만 [연소 박자](detail.md#d11)에 맞는다. 반대로 [구형 번개](detail.md#d04)는 4장 연속으로 바뀌는 굴곡을 잡는 판정식이 없다.

## 무엇을 직접 보았나

- [L1~72](layers.md#l01)는 12월 14일 신호 전수다. 새로 신호가 붙은 네 재질 ID는 없었다. 남은 285개에서 **재질별 8개씩 목적 표집**했다. 재료 목록을 보고 역할을 먼저 정했으며 [고정 목록](../../../tools/quality-1.10.0/sheets.mjs)에 ID를 남겼다. 원본 하나에서 서로 다른 역할을 대조하려고 복수 레이어도 허용했다. 확률 표본이 아니다.
- **전기 L73~80**은 낙뢰의 줄기와 식는 길, 구체·연쇄·전극·구름·명중의 주 경로와 충격 고리를 골랐다. **얼음 L81~88**은 창과 잔상, 결정면, 가시와 파편, 블록·눈꽃·낙하 조각을 골랐다. **불 L89~96**은 비행 본체와 꼬리, 모닥불의 두 갈래, 횃불 받침과 기둥·분사·폭발을 골랐다. **연기 L97~104**는 모닥불·분사·비행에 붙는 김, 크기가 다른 폭발 둘, 냉기·구름·독 연무를 골랐다. 자동식이 다루지 않는 경로 유지, 면 구분, 반복 모양과 열원 부착을 보려는 구성이다.
- **합성 S1~102**는 네 재질 ID의 부모 원본 합집합이다. 원본 주제만으로 고르지 않았다. [레이어 목록](sources.csv)의 모든 키를 원본 시간으로 겹쳤고 앞뒤 순서는 제품의 묶음 플레이어에 맡겼다. 102개 총 10,468장을 측정했다. 99개 원본에 연구 분류 ‘빛’ ID 317개가 포함된다. 빛 ID 중 여백은 100개, 보정은 12개다. 나머지 세 원본은 파이어볼 던지기·얼음 창 던지기·운석 소환처럼 하위 효과를 묶은 경우다. 이 세 개를 포함한 102개 모두 실제 발광이 있는 장이 있었다. 빛 분류 ID 수와 발광 버퍼 사용은 다르다. N 도판은 `createParts`로 원래 크기에 그린 무보정 합성이며 전체 프레임 해시도 원본 재검사와 대조했다.
- **도판 판독**은 0부터 센 F를 썼다. 왼쪽부터 첫 활성, 활성 시작~끝의 25%, 측정 정점, 70%, 마지막 활성이다. L의 중간 공백이 있으면 2·4열은 첫 공백 직전·직후다. 이어 같은 정점의 밝은 배경, 발광 버퍼를 0으로 한 어두운 배경, 어두운 합성의 흑백을 놓았다. 9열은 각 표의 안내를 따른다. N은 S의 앞 다섯 시점과 같다. 짧은 효과는 같은 F가 중복된다. 별도 D 도판 18장은 [선정한 시점](detail.md)을 양쪽 배경과 빛 끔으로 대조했다.
- **한계** · 단독 도판은 전 구간의 외접 사각형을 같은 비율로 맞춰 최근접 표시했다. 작은 점·가는 선은 축소 과정에서 누락될 수 있다. 다른 행과 9열은 표시 배율이 달라 실제 크기 비교에 부적합하다. 정속·실제 배율 관람, 모든 중간 장의 육안 확인, 다중 시드, 조절 범위, 실제 게임의 가림과 접지, 외부 판별은 하지 않았다. ‘유지’는 해당 역할과 기록된 장면에서 바꿀 근거가 부족하다는 뜻이다. ‘개선 후보’는 우선 다시 볼 약점, ‘보류’는 역할이나 영향이 불확실한 경우다. 단독 표본 밖 253개는 ‘확인 못 함’으로 분리했다.

## 재현

Node.js 24.18.1에서 실행했다. 아래 PowerShell 절차는 **새 개인 임시 폴더**에 고정된 커밋의 입력과 진단 도구만 넣는다. `audit:quality`는 실행한 복사본의 `artifacts/material-quality`를 갱신하므로 공유 작업 폴더에서 직접 실행하지 않는다.

```powershell
$work = New-Item -ItemType Directory (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))
$archive = Join-Path $work.FullName 'inputs.zip'
git archive --format=zip -o $archive b5344f0f4f7e1af7a8c7b67d2902310d417e2f28 package.json src studio tools upstream vendor docs/archive/design-system/BASELINE.csv docs/archive/quality/Original.csv docs/material-research/CLASSIFICATION.csv docs/material-research/SUMMARY.md
Expand-Archive -LiteralPath $archive -DestinationPath $work.FullName
Copy-Item -Recurse tools/quality-1.10.0 (Join-Path $work.FullName 'tools')
Push-Location $work.FullName
npm.cmd run audit:research
npm.cmd run audit:design
npm.cmd run audit:quality
node tools/quality-1.10.0/measure.mjs
node tools/quality-1.10.0/editor.mjs
node tools/quality-1.10.0/sheets.mjs
node tools/quality-1.10.0/detail.mjs
node tools/quality-1.10.0/evidence.mjs
Pop-Location
```

복사본의 `artifacts/material-quality/evidence/`에 CSV 다섯 개가, `sheets/`에 PNG와 외곽 수치가 생긴다. [전체 측정표](measure.csv)의 보정률 0은 기본 보정 설정 없음, ‘여백만’은 원래 보정이 없는 경우 현재와 동일한 값이다. 신호가 없으면 해당 칸이 비어 있다. 판독 문구는 이 회차에서 도판을 보고 따로 기록한 판단이며 자동으로 생성하지 않는다.
