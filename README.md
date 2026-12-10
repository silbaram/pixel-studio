# Pixel VFX Studio

Ferrum2D와 **별개로 실행되는 코드 기반 2D 픽셀 VFX 제작 도구**입니다. Ferrum2D는 결과물을 적용할 수 있는 선택적 export 대상입니다. 엔진 저장소를 수정하거나 실행에 의존하지 않습니다.

## 빠른 시작

**Windows x64 휴대용 ZIP**은 압축을 모두 풀고 `01-START-WINDOWS.cmd`를 실행하면 됩니다. 함께 제공하는 Node.js로 작업실과 AI CLI를 오프라인에서 사용할 수 있습니다. [배포판 사용 안내](docs/QUICK-START-KO.html)

아래 설치 요건은 소스 배포판 기준입니다.

**Windows에서 바로 시작**하려면 프로젝트 폴더의 **01-START-WINDOWS.cmd**를 더블클릭하세요. 열린 브라우저에서 **첫 효과 만들기 · 얼음 기둥**을 누르세요. 실행 창을 닫으면 로컬 서버가 종료됩니다.

1. Node.js 20 이상을 준비하세요. 프로젝트를 ZIP으로 받았다면 새 폴더에 압축을 모두 풉니다.
2. 프로젝트 폴더에서 운영체제에 맞는 시작 파일을 실행하세요. Windows는 `01-START-WINDOWS.cmd`, macOS는 `01-START-MAC.command`, Linux는 `./01-START-LINUX.sh`입니다. 브라우저에 **작업실 선택** 화면이 열립니다. 파티클을 직접 만들려면 **파티클 작업실**을 선택하세요.
3. 시작 화면에서 **구간별 효과 조립**을 열고 **쏠 때**, **날아갈 때**, **맞았을 때**, **사라질 때** 중 원하는 구간의 **＋ 효과 추가**를 누르세요. 시작 파일로 실행했다면 `http://127.0.0.1:4181/pages/easy.html`로 바로 열 수도 있습니다.
4. **이 구간 추천**에서 카드를 골라 미리 본 뒤 적용하세요. 원하는 효과가 없으면 **모든 구간 효과 보기**를 선택하세요. 주요 종류, 포함 요소, 속성·테마 필터는 함께 적용됩니다. 결과가 0개면 **필터 초기화 · 전체 보기**로 돌아갈 수 있습니다. 카드를 적용하면 선택한 효과 전체가 구간에 추가됩니다.

터미널에서는 `npm run dev`를 실행하고 `http://127.0.0.1:4181/`을 여세요. 시작 파일과 터미널이 같은 주소를 사용하므로 같은 브라우저 프로필에서 작업을 이어갈 수 있습니다. 구버전 터미널로 만든 작업은 `npm run recover`로 4173 주소를 열어 복구하세요. 예전에 사용한 편집기에서 **작업 저장**(고급 편집기는 **작업 저장**)으로 JSON을 받은 뒤 기본 주소의 같은 편집기에서 **열기**를 누르세요.

## 얼음 기둥 편집과 결과 확인

처음이라면 작업실 선택에서 **첫 효과 만들기 · 얼음 기둥**을 여세요. 실습에는 별도의 자동 저장 공간이 있습니다. **폭발 시점**을 `1.14`초로 바꾸고 **내보내기 → 스프라이트 시트 + JSON**으로 ZIP을 저장하세요. 고급 편집기의 **열기**에서 이 ZIP을 열면 작업을 이어갈 수 있습니다.

**전투 연습장**에서 **지면 효과 교체**로 ZIP을 고른 뒤 표적을 누르세요. 키보드로는 **표적에 사용**을 누르면 됩니다. CLI 출력은 같은 이름의 `.composite.json`과 `.composite.png`를 함께 선택하세요. 480×216 게임 화면에서 밝은 바닥과 어두운 바닥을 바꾸거나, 얼음 기둥이 솟는 동안 투사체와 소환검을 겹쳐 볼 수 있습니다. 이 예제는 게임이 직접 명중을 판정하고 내보낸 PNG의 프레임·피벗·재생 시간을 읽는 Canvas 2D 게임입니다.

**고급 효과 편집기 → Ice → 빙주 파열**에서 기둥 높이(px), 폭발 시점(초), 파편 확산을 조절합니다. 폭발 시점을 `0.94`에서 `1.14`로 바꾸면 기둥이 솟는 속도는 유지되고 균열과 폭발이 0.2초 늦어집니다. 폭발 이후 파편은 남은 시간에 맞춰 사라집니다.

고급 효과 편집기와 파티클 작업실에서 **구간 반복**의 시작과 끝을 초 단위로 정하고 재생 속도를 선택하세요. 예를 들어 `0.8–1.3초`와 `0.5×`로 폭발 순간을 확인할 수 있습니다. 내보내기는 프로젝트에 설정한 전체 길이와 FPS를 사용합니다.

고급 편집기에서는 **내보내기 → 스프라이트 시트 + JSON**, 파티클 작업실에서는 **게임에서 쓰기**를 누르세요. 다운로드 후 **내보낸 시트 재생**을 펼치면 실제 시트가 재생됩니다. **움직이는 이미지 저장 (APNG)**으로 같은 프레임을 투명 배경의 반복 애니메이션으로 저장합니다. 구간 편집기의 선택 효과 ZIP과 뼈대 편집기의 게임용 ZIP도 같은 방식으로 확인할 수 있습니다.

CLI에서 편집 가능한 값과 범위는 `npm run render -- --preset ice-pillar-burst --describe`로 확인합니다. 예를 들어 `edits.json`에 `{"burstTime":1.14}`를 저장하고 다음 명령을 실행하면 수정된 프로젝트와 시트를 함께 받습니다.

```sh
npm run render -- --preset ice-pillar-burst --edits edits.json --out artifacts/my-ice
```

## AI 에이전트로 효과 찾기와 수정 전후 비교

프로젝트 루트에서 다음 명령을 실행하세요. 예시는 Bash와 PowerShell에서 실행할 수 있습니다.

```sh
node tools/render.mjs --search "얼음 기둥 폭발"
node tools/render.mjs --preset ice-pillar-burst --describe
echo '{"burstTime":1.14}' | node tools/render.mjs --preset ice-pillar-burst --compare --scan --edits -
echo '{"burstTime":1.14}' | node tools/render.mjs --preset ice-pillar-burst --edits - --out artifacts/my-ice
```

검색은 코드 프리셋과 파티클 조립 예제를 함께 찾습니다. 모든 검색어가 맞는 후보를 먼저 찾고, 없으면 일치한 단어가 많은 순으로 반환합니다. 예를 들어 `얼음 기둥 폭발`의 첫 후보는 빙주 파열이며 `matchedTerms`에 `얼음`, `기둥`이 표시됩니다. 각 결과의 `editable`은 편집 키 목록이고 `next.describe`, `next.compare`, `next.scan`은 프로세스 실행 API에 그대로 전달할 명령 인수 배열입니다. 비교할 변경값은 표준 입력(`--edits -`)이나 JSON 파일(`--edits edits.json`)로 전달합니다. 파티클의 변경값은 `--describe` 결과에 있는 `document.emitters[].id`별로 지정합니다.

비교 결과 JSON의 `image` 경로에서 위쪽 원본과 아래쪽 수정본을 같은 시각에 볼 수 있습니다. `project`는 편집기에서 다시 열 수 있는 수정본입니다. 기본 위치는 `artifacts/comparisons/`이고, `--out <폴더>`로 지정해도 실행마다 새 하위 폴더에 두 파일을 함께 저장합니다. 기본 비교는 전체 길이에서 최대 8개 시각을 고릅니다. 직접 지정하려면 `--times 0.5,1,1.14`처럼 초 단위 오름차순 값 1~12개를 사용하세요.

코드 프리셋의 비교 보고서에는 `parameterChanges`에 바뀐 설정의 이전 값·새 값·단위가 담깁니다. 위 예에서는 폭발 시점이 0.94초에서 1.14초로 바뀝니다. 검색 결과의 `next.render`에 같은 편집값을 표준 입력으로 보내면 게임용 시트를 내보냅니다. 값이 범위를 벗어나면 `--describe`의 범위를 확인하고 같은 원본에서 다시 시도하세요.

`--scan`은 원본과 수정본을 한 번 재생하는 동안 실제 출력 프레임의 투명 RGBA 픽셀을 비교합니다. PNG에는 최대 8개 시각을 담고, 처음 바뀐 열에 **FIRST**, 바뀐 픽셀 수가 가장 많은 열에 **PEAK**를 표시합니다. 최댓값이 같으면 빠른 시각을 선택합니다. 차이가 없으면 두 시각은 JSON에서 `null`입니다. `--scan`과 `--times`는 각각 자동 선택과 직접 선택에 사용합니다.

## 개발 환경

Node.js 20 이상에서 패키지 루트를 열고 아래 명령을 실행합니다. 작업실 실행과 테스트에 npm 의존성 설치가 필요하지 않습니다.

| 명령 | 용도 |
| --- | --- |
| `npm run dev` | `http://127.0.0.1:4181`에서 작업실 선택. 파티클은 `/pages/particles.html`, 구간 조립은 `/pages/easy.html`, 코드 편집은 `/pages/advanced.html` |
| `npm run test:picker` | 효과 분류와 선택기 동작 검사. UI는 모의 DOM과 Node Worker로 검사 |
| `npm test` | 렌더러, 이벤트, 저장, 내보내기 코어 회귀 검사 |
| `npm run check` | 코어 검사 후 기본 프리셋의 렌더링, 아틀라스, Ferrum 내보내기 검사 |
| `npm run render -- --preset azure-slash` | 예제 프리셋을 `artifacts/azure-slash/`에 내보내기 |
| `npm run test:easy` | 조립기 모델과 로컬 HTTP 서버를 포함한 전체 조립기 검사 |
| `npm run setup:browser` | 브라우저 테스트용 Playwright와 Chromium을 프로젝트의 `qa/.browser-tools/`에 설치 |
| `npm run test:game:browser` | 설치한 Chromium에서 파티클·뼈대 편집, ZIP 재생과 다시 열기 검사 |
| `npm run test:release` | 전체 Node 테스트와 UI 검사, Chromium에서 첫 실습·구버전 작업 복구·조립·레시피·전투 재생 검사 |
| `npm run benchmark:browser` | 얼음 기둥 미리보기, 48프레임 ZIP 내보내기 3회, 전투 기술 3개·12개를 겹친 실제 그리기 간격과 장면 캡처 |
| `npm run release:pack` | 현재 Git 커밋을 배포 ZIP과 SHA-256 파일로 생성. 대상 커밋을 고르려면 뒤에 `-- <커밋>` 추가 |
| `npm run release:verify -- "<ZIP 경로>"` | 직접 빌드한 배포 ZIP의 체크섬을 확인하고 새 임시 폴더에서 전체 검사 및 성능 측정. 결과는 ZIP 옆에 저장 |
| `npm run test:particles` | 파티클 모델, 조합, 카탈로그 검사 |
| `npm run test:upstream` | 연결 효과의 기본값, 옵션, 프레임을 원본과 대조 |

위 명령의 입력 파일과 출력 폴더는 저장소 루트를 기준으로 지정합니다. 개발 서버에서 기존 편집기 주소를 열면 새 주소로 이동합니다. 예를 들어 `/easy.html?component=trail`은 `/pages/easy.html?component=trail`로 연결됩니다.

| 수정하려는 부분 | 위치 |
| --- | --- |
| 작업실 선택 화면 | `index.html` |
| 각 편집기 및 구성요소 안내 화면 | `pages/` |
| 고급 편집기의 타임라인, 곡선, 이벤트 미리보기 | `studio/advanced/` |
| 완성 효과 조립과 선택기 상태 | `studio/easy/` |
| 효과 분류와 구성요소 안내 | `studio/components/` |
| 안내형 조립과 원본 검증 상태 | `studio/guided/` |
| 파티클 작업실과 재료 카탈로그 | `studio/particles/` |
| 뼈대 편집기와 예제 | `studio/skeleton/`, `docs/examples/sword-swing.skeleton.json` |
| 스킬 레시피 편집기 | `studio/recipe/` |
| 렌더링, 재생, 조립 데이터 | `src/core/` |
| 프리셋, 파티클, 효과 원본 연결 | `src/effects/` |
| 다운로드, 내보내기 패키지, Ferrum 연동 | `studio/export/`, `src/adapters/` |
| 완성 효과 썸네일 | `studio/thumbnails/` |
| 커맨드라인과 회귀 검사 | `tools/`, `tests/`, `qa/` |

저장소 루트가 `pixel-vfx-studio` 패키지입니다. 이 패키지 안의 Node.js 모듈은 `pixel-vfx-studio` 이름으로 `src/core/index.js`의 API를 가져올 수 있습니다. 작업실 런타임에 포함된 pixelfx 코드는 `vendor/pixelfx/`에 있으며, 루트의 `upstream/`은 효과 생성 및 대조 테스트가 읽는 고정 원본입니다. 효과 선택 분류를 수정할 때는 [v0.14 선택기 설계](docs/V014-PICKER.md)를 참고하세요.

파티클 작업실의 **예제로 시작**에서 효과를 고르면 설명이 표시됩니다. **예제 열기**를 눌러 작업을 바꾼 뒤 각 레이어를 조절하세요. 예제나 기존 방출기를 수정한 뒤 이름을 입력하고 **재료로 저장**을 누르면, 같은 브라우저의 **내 재료**에서 다시 열 수 있습니다. 미리보기에서 다른 작업에 추가하거나 선택한 레이어를 교체할 수 있습니다. 조립에 추가된 레이어의 이름과 설정은 작업 JSON에도 포함됩니다.

여러 레이어를 함께 쓰려면 **내 방출기 레이어 → 레이어 묶음 만들기**에서 이름을 입력하고 원하는 레이어의 **포함**을 체크해 저장하세요. 다른 예제를 연 뒤 **내 묶음 → 묶음 추가**를 누르면 레이어 순서와 표시 상태가 복사됩니다. 추가한 레이어 하나를 선택하고 **묶음 색상 → 묶음 전체에 적용**을 누르면 해당 묶음의 레이어가 함께 착색됩니다. 같은 묶음을 두 번 추가해도 각각 편집할 수 있고, **편집 원본 저장**으로 묶음 정보까지 작업 JSON에 보관할 수 있습니다.

## 검 휘두르기 만들기

작업실 선택에서 **뼈대 편집기**를 여세요. 기본 예제는 24 fps로 재생되는 36프레임 동작입니다.

관절 키프레임이나 부착점을 수정하면 같은 브라우저에 자동 저장됩니다. 뼈대 편집기와 고급 구간 편집기는 저장 대기 중 탭을 닫아도 다음 방문에 편집을 복구합니다. 두 탭의 수정이 겹치면 별도 사본이 생깁니다. 저장 상태 옆의 작업 선택 메뉴에서 기본 작업과 사본을 다시 열 수 있습니다.

1. 타임라인에서 12프레임으로 이동해 **팔**의 각도를 바꾸세요. 그 프레임에 회전 키가 생기고 손목과 검이 함께 회전합니다. 숫자가 붙은 키 버튼을 누르면 해당 프레임으로 돌아갑니다.
2. **효과 부착점**에서 **검**과 **100%**를 고르면 검 끝이 잔상을 그립니다. **명중 프레임**에 그 지점에서 불꽃이 터집니다. 팔이 이후에 움직여도 이미 생긴 잔상과 불꽃은 각자 발생한 위치에서 사라집니다.
3. **작업 JSON 저장**으로 편집 원본을 받으세요. **게임용 ZIP 내보내기**로 스프라이트 시트와 재생기를 받을 수 있습니다. ZIP을 풀고 `preview.html`을 열면 바로 재생됩니다. 편집기 **열기**에서 JSON 또는 ZIP을 고르면 관절과 키프레임을 복원합니다.
4. **배치할 구간**에서 **맞았을 때**를 고르고 **선택한 구간에 배치**를 누르면 현재 자세와 회전 키를 담은 효과가 구간 편집기에 추가됩니다. **노드로 편집**에서 부착 관절, 위치, 명중 프레임, 시드를 바꾸세요. 원본을 여러 구간에서 공유하면 전체에 적용하거나 선택한 구간용 복제본을 만들 수 있습니다.

단독 뼈대 ZIP의 이름은 `skeleton-<ID>.zip`입니다. 구간에서 내보내면 이름에 구간 원본 ID가 추가됩니다. CLI의 `--edits`에도 같은 설정을 전달할 수 있습니다. 예를 들어 `{"bone":"hand","along":0.75,"frame":12,"seed":123}`을 JSON 파일로 저장하고 `--edits 파일명 --describe`로 적용 결과를 확인하세요.

AI나 스크립트는 같은 [검 휘두르기 예제 JSON](docs/examples/sword-swing.skeleton.json)을 수정하면 됩니다. `bones`는 부모부터 나열합니다. 각도는 부모 기준 시계 방향 도수이고, `tracks.angle[].time`은 프레임 번호를 `fps`로 나눈 초입니다. `attachment.along`은 관절의 시작(0)부터 끝(1)까지의 위치입니다. `impact.frame`과 `trail.startFrame`, `endFrame`은 0부터 시작합니다. `seed`를 유지하면 같은 불티가 재현됩니다.

```sh
npm run render -- --project docs/examples/sword-swing.skeleton.json --out artifacts/skeleton
```

## 구간과 노드로 파티클 조립하기

1. 파티클 작업실에서 예제를 열고 원하는 각도와 움직임을 정하세요. **구간에 배치**에서 **맞았을 때** 등 재생할 구간을 고른 뒤 **현재 효과를 구간에 추가**를 누르면, 구간 편집기가 열리고 작업 중인 구성에 효과가 추가됩니다.
2. 구간 카드를 선택하고 **노드로 편집**을 누르세요. 방출기 하나가 파티클 레이어 하나입니다. 재료를 고르고 **노드 추가**를 누르면 새 레이어가 합성에 연결되어 미리보기에 반영됩니다. 잠시 숨기려면 **연결 끊기**를 누르세요. 다시 연결하려면 출력 단자 **●**를 합성 입력으로 끌거나 두 단자를 차례로 누르세요. **한 겹 앞으로**를 누르면 선택한 입자가 이웃 레이어 위에 그려지고, **한 겹 뒤로**를 누르면 아래에 그려집니다. 완성 효과 프리셋은 원본 하나의 노드로 열립니다.
3. 다른 구간의 **＋ 효과 추가 → 내 효과**에서 같은 원본을 고르면 두 구간이 원본을 공유합니다. 노드 수정 후 **공유 원본에 적용** 또는 **이 구간에만 적용**을 선택하세요. 닫으면 적용 전 편집을 버리고, 적용 후에는 구간 편집기의 **실행 취소**로 되돌릴 수 있습니다.
4. **전체 구간 연동 자료 저장**은 편집 원본, 실제 이벤트에 연결할 레시피와 설명을 `stage-<작업 ID>.zip`에 저장합니다. **선택 효과 게임용 ZIP 저장**은 선택한 효과의 투명 스프라이트 시트와 재생기를 저장합니다. 화염 원본과 구간 전용 복제본은 예를 들어 `vfx-fire-impact.particle-1.zip`, `vfx-fire-impact.particle-2.zip`으로 구별됩니다. ZIP 안의 편집 원본에도 `stageSourceId`가 들어 있어 작업실에서 다시 열거나 CLI로 내보내도 두 파일이 구별됩니다.

연결을 끊은 레이어는 편집 원본에 보관됩니다. 시트 길이와 프레임 수는 연결된 레이어로 계산하며, 모든 연결을 끊으면 투명한 한 프레임이 나옵니다.

구간 작업을 이어가려면 `stage-*.zip`을 기본 또는 고급 구간 편집기의 **열기**에서 선택하거나 화면에 끌어놓으세요. 구간 순서, 노드 설정, 원본 공유 관계가 복원됩니다. **작업 저장**으로 받은 `.guided.json`도 같은 방식으로 열 수 있습니다.

AI는 같은 ZIP을 CLI에서 조회하고 수정할 수 있습니다. 아래 예제에서 `stage-example.zip`을 받은 파일명으로 바꾸고 저장소 루트에서 실행하세요. 첫 명령의 `cues[].id`로 구간을 선택하고 `sources[].options`에서 원본별 편집 키와 범위를 확인하세요. `editScope`가 `emitter`인 파티클은 `layers[].id`별로 옵션을 지정합니다. `document`인 뼈대는 `bone`, `along`, `frame`, `seed`를 직접 지정합니다.

```sh
node tools/render.mjs --project stage-example.zip --describe
node tools/render.mjs --project stage-example.zip --cue CUE_ID --edits edits.json --save-guided edited.guided.json
node tools/render.mjs --project edited.guided.json --out artifacts/stages
```

`--describe`의 `cues[]`에는 각 구간의 활성 여부(`enabled`), 발동 사건(`trigger`), 부착 방식(`attachment`), 지연·재생 시간(`delay`, `duration`, 초), 위치 보정(`offsetX`, `offsetY`, 픽셀)이 표시됩니다. 종료 사건(`end`)에는 발동에 필요한 종료 사유(`reason`)도 포함됩니다.

기본 파이어볼처럼 카탈로그에서 고른 효과는 `cues[].values`에 현재 설정이, `cues[].options`에 편집 가능한 키와 범위가 표시됩니다. 예를 들어 `edits.json`에 `{"studioScale":1.4}`를 저장하고 아래 명령을 실행하면 `fireball-1`의 크기를 바꾼 게임용 ZIP이 생성됩니다. 화면에서는 **크기**를 바꾸고 **선택 효과 게임용 ZIP 저장**을 누르세요. ZIP 안의 `preview.html`은 재생용이고, ZIP 자체를 구간 편집기에서 열면 선택했던 효과 한 개를 다시 편집할 수 있습니다.

```sh
node tools/render.mjs --project stage-my-fireball.zip --cue fireball-1 --edits edits.json --export-cue --out artifacts/effects
```

카탈로그에서 내보낸 선택 효과 ZIP은 파일명을 바꿔도 CLI가 내장된 구간 ID를 사용합니다. `--project <선택 효과 ZIP> --out <폴더>`에 `--export-cue`를 생략하거나 명시해도 결과는 `cue-<작업 ID>.<구간 ID>.zip`에 저장됩니다. 같은 폴더의 전체 구간 ZIP도 보존됩니다.

큰 카탈로그 효과는 한 장의 시트에 맞도록 먼저 열 수를 조절합니다. 그래도 한도를 넘으면 원본의 해상도와 재생 시간을 유지하며 시트의 FPS를 낮춥니다. 실제 출력 FPS는 미리보기와 `atlas.json`에, 조정 전후 값은 CLI의 `sourceFps`와 `fps`에 표시됩니다.

파티클 원본은 `edits.json`에 `{"layer-3":{"delay":0.2},"layer-2":{"enabled":false}}`를 넣으면 `layer-3`의 시작 지연을 0.2초로 설정하고 `layer-2`의 연결을 끊습니다. 기본 동작은 지정한 구간에만 적용합니다. 공유 중인 모든 구간을 수정하려면 `--shared`를 추가하세요. `--view-angle 45`도 같은 구간 선택을 사용합니다. `edited.guided.json`은 구간 편집기의 **열기**에서 바로 확인할 수 있습니다.

## 파티클 효과를 바로 쓰기

착지 효과를 만들려면 **예제로 시작 → 45° 착지 충격파 → 예제 열기**를 선택하세요. 충격파 테두리와 바닥 먼지가 발밑에서 타원으로 퍼지고 불티가 위로 솟습니다. **내 방출기 레이어**에서 **상승 불티 → 한 겹 앞으로**를 누르면 불티가 바닥 먼지 앞에 그려집니다.

**캐릭터 · 발밑 표시**를 켜면 38px 높이의 캐릭터가 미리보기의 효과 중심에 섭니다. 발밑 십자선을 기준으로 먼지의 위치와 불티의 높이를 맞추세요. 가이드는 미리보기에서만 보입니다.

**배율 → 원본 1× / 2×**로 바꾸면 이미지 한 픽셀이 브라우저의 CSS 픽셀 한 칸 또는 두 칸을 차지합니다. 캔버스가 화면보다 크면 스크롤해서 가장자리를 확인하세요. 전체 효과를 보려면 **화면 맞춤**을 선택하세요. 미리보기 배율은 출력 크기에 영향을 주지 않습니다.

**내보내기 · 레이어 → 레이어 타이밍**에서 막대를 누르면 해당 레이어와 출력 프레임이 선택됩니다. 초록 막대는 방출 구간이고 한 번 방출하는 효과는 시작점에 짧은 선이 표시됩니다. 보라 막대는 방출 종료부터 수명 변화까지 고려한 최대 종료 시점입니다. 바로 아래에서 시작 지연, 연속 방출 시간, 입자 수명을 초 단위로 수정할 수 있습니다.

캐릭터가 바닥 먼지를 가리게 하려면 **결과 가져가기 → 캐릭터 앞·뒤 시트도 출력**을 켜세요. **옵션 조절 → 움직임 → 캐릭터 기준 위치**의 기본값은 바닥 입자를 뒤에, 나머지를 앞에 놓습니다. 레이어마다 직접 앞이나 뒤를 지정할 수도 있습니다. **캐릭터 · 발밑 표시**로 겹침을 확인하고 **게임에서 쓰기**를 누르세요. ZIP의 `atlas-back.png`, `atlas-front.png`는 `atlas.json`의 프레임 좌표와 피벗을 공유합니다. 재생기의 `drawBack(ctx, now)`와 `drawFront(ctx, now)` 사이에 게임 캐릭터를 그리세요. `preview.html`에서 같은 순서로 재생됩니다.

**측면 0° · 사선 45° · 탑뷰 90°** 버튼으로 시점을 고르거나 슬라이더로 1°씩 조절하세요. 구간에 배치한 파티클도 **노드로 편집 → 내려다보는 각도**에서 수정할 수 있습니다. 여러 구간이 한 원본을 쓰면 **이 구간에만 적용** 또는 **공유 원본에 적용**을 선택하세요.

파티클 작업실에서 효과를 열고 **결과 가져가기 → 게임에서 쓰기**를 누르세요. 애니메이션, 미리보기, 편집 원본이 ZIP 하나로 저장됩니다. ZIP을 전부 풀고 `preview.html`을 브라우저에서 열면, 화면을 누른 위치에서 효과를 재생할 수 있습니다. 데모는 로컬 파일로 동작합니다.

**이전 프레임 / 다음 프레임**으로 일시정지한 뒤 `7 / 24`처럼 표시된 출력 프레임을 선택하세요. **현재 장면을 이미지로 저장**을 누르면 그 프레임을 투명 PNG로 받습니다. **다른 내보내기 형식**을 펼치면 스프라이트 시트를 받거나 발사·명중 등 재생 시점을 지정한 게임 연동 자료를 받을 수 있습니다. 좁은 화면에서는 **내보내기 · 레이어** 탭에서 이 버튼들을 찾을 수 있습니다.

**권장 캔버스 확인**은 모든 출력 프레임에서 중심점과 픽셀이 유지되는 크기를 검사합니다. 현재·권장 크기와 스프라이트 시트의 RGBA 메모리(MiB)를 보고 **권장 크기 적용**을 누르세요. CLI의 파티클 `--describe --inspect-canvas` 결과에도 같은 `canvasFit` 값이 담깁니다. `recommended`가 `null`이면 `status`에서 이유를 확인할 수 있습니다.

파티클 작업은 편집할 때 자동 저장됩니다. 두 탭이 같은 작업을 다르게 수정하면 저장 상태 옆 메뉴에서 기본 작업과 충돌 사본을 각각 열 수 있습니다.

다시 편집하려면 ZIP을 압축된 채로 파티클 작업실에 끌어놓거나 **열기**에서 선택하세요. 작업을 바꾸겠다고 확인하면 레이어와 설정이 복원됩니다. 이전 작업으로 돌아가려면 **실행 취소(↶)**를 누르세요.

재료 카드를 열고 **작업**에서 **새 레이어로 추가** 또는 **선택 레이어 교체**를 고르세요. 왼쪽에는 현재 효과, 오른쪽에는 선택한 작업을 적용한 효과가 같은 시점에 표시됩니다. 아래 적용 버튼을 누르면 비교한 구성이 반영됩니다. 저장한 묶음은 여러 레이어를 함께 추가합니다.

**조립 미리보기 → 내려다보는 각도**를 움직이면 같은 효과를 측면(0°)부터 바로 위(90°)까지 볼 수 있습니다. 45°에서 바닥을 따라 퍼지는 충격파를 만들려면 해당 레이어의 **움직임 → 입자가 움직이는 공간**을 **바닥에 퍼짐**으로 설정하세요. 연기처럼 위로만 솟는 레이어에는 **수직면에서 움직임**을 쓸 수 있습니다. 각도는 편집 원본에 저장되며 PNG와 스프라이트 시트에도 반영됩니다. CLI에서는 `--view-angle 45`를 사용합니다.

AI나 자동화 도구는 `--project`에 Studio에서 내보낸 파티클·뼈대·구간 ZIP 또는 작업 JSON을 전달할 수 있습니다. ZIP에 편집 원본이 여러 개 있으면 압축을 풀고 원하는 작업 JSON을 지정하세요. JSON 표준 출력을 직접 읽는 도구는 저장소 루트에서 `node tools/render.mjs`를 호출하면 됩니다.

```sh
npm run render -- --list-effects
npm run render -- --effect landing-shockwave --out artifacts/ready
npm run render -- --effect fire-impact --describe
npm run render -- --effect fire-impact --edits docs/examples/blue-impact.edits.json --out artifacts/ready
npm run render -- --project docs/examples/blue-fire-impact.particles.json --out artifacts/ready
npm run render -- --effect landing-shockwave --fit-canvas --split-depth --out artifacts/ready
```

`--fit-canvas`는 파티클 편집값과 시드를 반영한 뒤 모든 출력 프레임을 검사합니다. 안전하게 줄일 수 있으면 권장 크기를 ZIP 안의 편집 원본과 시트에 함께 적용하고, 그 밖에는 출력 가능한 기존 크기를 사용합니다. 결과는 `fit-vfx-*.zip`에 기록되고 입력 JSON이나 ZIP은 보존됩니다. 출력 경로와 검사 결과는 표준 출력의 JSON으로 확인할 수 있습니다. `--split-depth`는 앞·뒤 시트를 추가합니다. 함께 사용하면 합성·뒤·앞 모두에서 픽셀이 보존되는지 검사합니다. 두 옵션은 파티클 원본을 가진 구간의 `--cue <id> --export-cue`에도 사용할 수 있습니다.

`--list-effects`는 조합 예제 ID와 설명을, `--describe`는 레이어 ID·현재 설정과 옵션별 범위를 JSON으로 제공합니다. 파티클 조회 결과의 `exportStatus`에는 시트 생성 가능 여부(`ready`), 프레임 수(`frames`), 제한을 넘긴 이유(`reason`)가 포함됩니다. `--edits` 파일은 레이어 ID를 키로 사용합니다. 예를 들어 `{"layer-1":{"color":"#63c9ff","size":4},"layer-3":{"delay":0.3}}`은 첫 레이어를 착색하고 크기를 조정한 뒤 세 번째 레이어의 시작 시점을 정합니다. 색만 지정하면 해당 레이어는 착색 모드가 됩니다. 같은 ID로 다시 출력하면 해당 디렉토리의 `vfx-<효과 ID>.zip`이 갱신됩니다. `--project`는 작업실에서 저장한 묶음 포함 파티클 문서도 받습니다.

웹 게임에는 `atlas.png`, `atlas.json`, `player.js`를 복사하세요. `createVfxPlayer(atlas, image)`로 준비한 뒤 클릭이나 명중 시 `player.play(x, y)`를 호출하고 게임 루프에서 `player.draw(context, now)`로 그립니다. 좌표는 Canvas 픽셀, 시간은 `requestAnimationFrame`의 밀리초입니다. 여러 효과를 동시에 재생할 수 있습니다. ZIP의 `START-HERE-KO.txt`에 로딩 예제가 있고, `effect.particles.json`은 작업실에서 다시 편집할 수 있습니다.

## v0.9 순차 검증·연결

미연결 독립형을 순차 검사해 원본171종을 연결했습니다. 전체244종 확보와 개별 동작 시각검수는 다른 상태입니다. 원본 보관함에서 단계별 결과와73종의 보류 이유를 확인할 수 있습니다. 구간 분류는 원본 내부 타임라인을 자동 분할하지 않습니다. 현재 버전은 [빠른 시작](#빠른-시작)과 [예제 파일](docs/examples/)을 참고하세요.

## v0.8 전체 원본 보관함

pixelfx 원본244종과 의존성을 모두 확보했습니다. Guided 화면의 전체 원본 보관함에서 검색·분류·기본값·출처를 확인할 수 있습니다. 확보만 된 원본은 읽기 전용이며, 실제 연결된 효과와 별도로 표시합니다. 원본 확보/편집기 연결/자동검사/개별 시각검수는 서로 다른 상태입니다. 전체244종 지원 또는 검수완료를 뜻하지 않습니다. 연결된 효과의 기본값·옵션·프레임은 `npm run test:upstream`으로 원본과 대조할 수 있습니다.

## v0.7 원본 옵션 확장

Guided 화면 (`/pages/guided.html`)에서 원본 pixelfx 8종과 효과별 선언 옵션 28개 조합을 지원합니다. 원본 기본값과 Studio 안전 범위, 원본 고유 옵션과 Studio 변환을 구별합니다. 전체 244종은 조사 목록이며 모두 지원한다는 뜻이 아닙니다. 기존 v0.6 문서도 그대로 읽습니다. 사용법은 [안내형 조립기 문서](docs/GUIDED-AUTHORING-KO.md)를 참고하세요. 게임/Ferrum은 변경하지 않았으며 실제 브라우저 QA는 환경 제약으로 미완료입니다.

## v0.5 편집 확장

- Recipe @2: 같은 사건에 여러 효과를 연결하고 각각 지연·수명·부착·위치 offset·종료 정책을 편집합니다. 구간 이름은 설명용이며 순서를 강제하지 않습니다. @1 파일은 기존 경로로 읽고, UI 편집 시 @2로 저장합니다.
- 재사용 가능한 불씨·연기·섬광 source 모듈과 개선 화염구 샘플을 제공합니다.
- [조립 계약](docs/CUE-ASSEMBLY.md), [입자 모듈](docs/PARTICLE-MODULES.md)을 참고하세요. Ferrum 실제 연결은 이번 범위에 포함하지 않습니다. [최신 검증 범위](docs/VALIDATION-V05.md): 자동검사 131개 통과, 실제 브라우저는 환경 오류로 미검증.

## 시작

Node.js 20 이상. 설치할 npm 의존성이 없습니다.

```sh
npm run dev
# http://127.0.0.1:4181
npm test
npm run test:ui
npm run check
npm run render -- --preset azure-slash
npm run benchmark
npm run render:event-kit
```

시작 화면에서 **고급 효과 편집기**를 열고 프리셋을 선택한 뒤 코드를 수정합니다. **Apply code**로 결과를 확인하세요. 재생/일시정지/스크럽, seed, 크기, 강도, 캔버스, fps, 레이어 활성/불투명도/시간 범위·순서·위치/회전/크기·source clock을 조절할 수 있습니다. 타임라인 이동/양끝 trim, 프레임 맞춤, undo/redo도 제공합니다. 프로젝트 JSON은 원본 코드를 보존합니다. 에셋 export는 원본 프로젝트, 합성/색/빛 PNG atlas, JSON 메타데이터, Ferrum components/독립 미리보기 씬을 제공합니다.

## 실제로 생성하는 것

- 픽셀·선·면·곡선·고리·반투명 연기·가산광을 pixelfx Painter로 코드에서 그립니다.
- 여러 draw 함수로 레이어를 구성하고 순서/시간/투명도를 합칩니다.
- 프레임을 누적 시뮬레이션하지 않고 절대시간과 seed에서 직접 계산하므로 재생, 역방향 탐색, export가 같은 픽셀을 만듭니다. 사용자 코드도 같은 순수 함수 규약을 따라야 합니다.
- Azure Arc: 푸른 검기, 흐르는 리본, 전기 필라멘트.
- Voltaic Impact: 접촉 섬광, 전기 파열, 금속 불꽃.
- Ember Bloom: 불꽃 덩어리, 포물선 불티, 연기.
- Astral Seal: 회전 고리, 기하 문양, 공전 입자.

이미 만들어진 이미지를 나열하는 뷰어가 아닙니다. 이미지 입력 없이 draw 코드가 원본이며 PNG는 파생 출력입니다.

## 구조

- `src/core`: 프로젝트 검증, 결정적 실행, worker 수명, atlas 포장.
- `src/effects`: 수정 가능한 효과 소스와 프리셋.
- `src/core/event-runtime.js`: shot/move/hit/cancel/expire, identity/sequence, 본체와 잔여 독립 수명.
- `src/adapters/ferrum*.js`: Ferrum export, 콜백 브리지, 공개 data-scene API를 사용하는 실행 가능한 선택적 소비자 어댑터.
- `studio`: 독립 브라우저 작업실.
- `tools`: 서버, Node render/check/benchmark, PNG 인코더.
- `tests`: 픽셀/시간/투명도/예산/어댑터 회귀 검사.
- [AI 작업 절차](docs/AI-WORKFLOW.md)에 후보 생성, 렌더링, 시각 검수 방법이 있습니다.
- `vendor/pixelfx`: MIT 코드 subset과 원본 LICENSE/NOTICE. 별도 Patch Pixel 폰트는 포함하지 않습니다.

## 안전과 범위

프로젝트의 `source`는 **실행 가능한 JavaScript**입니다. 자신이 작성했거나 검토한 코드만 실행하세요. 브라우저는 Web Worker로 UI와 실행을 분리하고 시간 초과 시 종료합니다. 기본 서버 CSP는 외부 연결을 차단하지만, 이것을 보안 sandbox로 보장하지 않습니다. 메모리 고갈 등 모든 악성 행위를 방어하는 도구가 아닙니다.

Node CLI는 시스템 권한을 가진 일반 JavaScript 실행입니다. 외부 프로젝트를 실행하려면 소스를 직접 검토한 뒤 명시적으로 `--trust-source`를 사용해야 합니다. 이 옵션은 안전을 증명하는 기능이 아닙니다.

```sh
node tools/check.mjs --project my-effect.vfx.json --trust-source
node tools/render.mjs --project my-effect.vfx.json --trust-source --out artifacts/my-effect
```

코드는 `Math.random()`, 현재 시각, I/O, 이전 draw의 변이를 사용하지 않고 `fx.rand(seed, particle, channel)`를 사용해야 합니다. `npm run check`는 각 프레임을 새로 컴파일한 결과와 재사용 결과의 SHA-256으로 비교하고 기본 crop을 검출합니다. 자동 검사는 작품의 가독성·타이밍을 판단하지 못하므로 contact sheet와 실제 재생을 꼭 검토합니다.

## 출력 계약

릴리스 전에는 브라우저 설치 후 `npm run test:release`를 실행하세요. v0.14의 실제 ZIP과 현재 재출력의 픽셀·재생 정보는 [호환성 기준](tests/fixtures/v0.14/README.md)에 설명되어 있습니다. 처음 쓰는 사람에게는 **“얼음 기둥의 폭발을 0.2초 늦추고, 전투에서 사용한 뒤, 같은 파일을 다시 열어 주세요”**라는 과제만 전달하세요. 도움을 요청한 화면·버튼과 실제 게임에서 표시된 폭발 시점을 기록하면 다음 수정 지점을 판단할 수 있습니다.

프리셋 또는 `.vfx.json`을 `npm run render`로 내보내면 `*.contact.png`에 게임용 합성 시트의 프레임이 최대 8개 표시됩니다. 위쪽 줄은 어두운 배경, 아래쪽 줄은 밝은 배경입니다. `clippedFrames`는 해당 출력(합성·색상·발광)의 픽셀이 캔버스 가장자리에 닿은 프레임 수입니다.

이벤트 키트의 PNG와 원본은 `body/`, `trail/`, `impact/`에 저장됩니다. 게임에서 텍스처를 불러올 때는 `event-kit.ferrum.json`의 `assets[역할].texture.image`를 키트 폴더 기준 경로로 사용하세요.

192×128 또는 192×160 기본 크기, nearest sampling, straight RGBA, 명시적 프레임 rect/밀리초 duration/pivot/seed/source fingerprint와 선택값. 기본 2px extrusion으로 atlas 경계 bleed를 줄입니다. 정확한 가산광을 위한 color/light 출력도 별도로 보존합니다. 합성 PNG는 일반 alpha sprite용 근사이며 밝은 배경에서 진짜 additive와 다릅니다.

제한: 512px 프레임 한 변, 256 프레임, 24 레이어, 16MP atlas, 8192px atlas 한 변. 대상 GPU의 MAX_TEXTURE_SIZE가 더 작으면 그에 맞춰 줄여야 합니다. 1ms 미만 마지막 잔여 시간은 앞 프레임에 병합하여 전체 길이를 유지합니다. 기본 one-shot은 끝나면 뷰어에서 사라지지만 게임 엔진에서는 완료 이벤트에 맞춘 소멸 처리가 필요합니다.

Ferrum의 기존 PNG/atlas import는 duration과 pivot을 모두 보존하지 않으므로 `.ferrum.json`의 components를 사용하세요. 상세 적용법, 실제 검증 범위와 가산광 제약은 [docs/FERRUM.md](docs/FERRUM.md), 원본 작성 API는 [docs/AUTHORING.md](docs/AUTHORING.md), 검증 기록은 [docs/VALIDATION.md](docs/VALIDATION.md)입니다.

선택적으로 Node24+에서 `npm run verify:ferrum -- --repo /path/to/ferrum2d`를 실행하면 해당 체크아웃의 실제 TypeScript validator로 export를 검사합니다. 이 검사는 읽기 전용이며 엔진을 설치/빌드하지 않습니다.

## v0.2 추가 기능

- 본체·고정된 잔광 선분·명중 효과가 서로 다른 수명을 가집니다. hit만 impact를 만들고 cancel/expire는 만들지 않습니다. 시각 timeout/capacity는 실제 게임 projectile을 종료하지 않습니다.
- preview와 gameplay namespace, generation/sequence·중복/지연 사건 방어, 유한 예산·cleanup·콜백 실패 복구.
- 직접 타임라인 이동/trim과 undo/redo, 레이어 reorder/이동/회전/scale, 명시적인 source clock offset/rate.
- UI Event test는 preview 이벤트만 보내며 자동 scripted 시나리오는 별도 명시 선택입니다. 실제 충돌 판정은 하지 않습니다.
- Event kit는 반복형 푸른 본체+분리 잔광+현재 효과의 one-shot impact, 세 역할의 color/light/composite atlas와 실행 가능한 Ferrum 어댑터 소스를 묶습니다.

[이벤트 계약과 실제 소비자 어댑터](docs/EVENTS.md)를 읽으세요. 내장 LLM/자연어 생성·AI 자동 시각 수정 기능은 아직 없으며, 외부 AI 에이전트가 사용하는 제작 스킬/CLI를 제공합니다. 실제 브라우저 및 Ferrum Wasm/GPU 검증은 여전히 완료되지 않았습니다.


## v0.3 키프레임 · 조합 · 외부 AI 검수

레이어 속성의 키프레임과 linear/hold/ease/cubic-bezier 곡선이 실제 preview/export renderer에 적용됩니다. 여러 효과 원본을 그룹으로 조합해 각 clock·seed·레이어를 유지하면서 그룹의 시간/변환/키프레임을 편집합니다. 생성 source와 원본 구성 metadata는 함께 보존합니다. 상세 API와 제한은 [AUTHORING.md](docs/AUTHORING.md)에 있습니다.

[AI-WORKFLOW.md](docs/AI-WORKFLOW.md)의 후보 검수 CLI는 소스 검토 → 명시적 trust → 제한된 Worker 렌더/수치 검사 → 실제 PNG/재생 검수 → hash에 결속된 승인/수정 기록을 제공합니다. 모델 API나 비밀키가 필요 없는 외부 에이전트용 흐름이며 내장 자연어 LLM 서비스가 아닙니다.

```sh
npm run review:candidate -- --project candidates/example.vfx.json --out artifacts/candidates/review-r1
# 위 단계는 소스를 실행하지 않습니다. 직접 검토한 뒤 별도 새 폴더로:
npm run review:candidate -- --project candidates/example.vfx.json --out artifacts/candidates/render-r1 --trust-source
```

현재 Ferrum export는 지정한 개발소스 계약입니다. 공식 GitHub beta.8은32프레임/fps 계약이 달라 그대로 호환되지 않습니다. [버전 경계](docs/FERRUM.md)를 확인하세요.

## v0.4 Skill Recipe · Scenario

고급 편집기의 **Skill Recipe** 버튼에서 자체 Effect Project를 body/trail/contact/end 사유별 source로 선택해 연결하고, 원본과 시나리오를 함께 저장/복원합니다. Cinder Bolt·관통2회·보호막3회→정상 만료/파괴 예제가 포함됩니다. contact는 비종료, 기존 hit는 여전히 terminal입니다. 선택적 binding만 사용하며 고정된 단계 pipeline을 강제하지 않습니다.

자세한 사용법·사건 계약·수명·검증 한계는 [SKILL-RECIPES.md](docs/SKILL-RECIPES.md)를 확인하세요. `npm run render:recipes`로 원본 recipe와 4시나리오 snapshot을 생성합니다. Ferrum recipe export 및 실제 게임 연결은 아직 없고, 현재 환경의 Chromium socket 제한으로 실제 브라우저 재생은 검증하지 못했습니다.

## Windows x64 휴대용 배포판 만들기

먼저 `npm run release:pack`으로 소스 ZIP을 만드세요. `python3 tools/package-windows.py --help`에 표시된 공식 Node Windows ZIP을 받아 아래 명령에 두 파일을 전달하세요. 빌더가 두 체크섬을 검사하고 Node 실행 파일과 해당 버전의 전체 라이선스를 포함합니다.

```sh
npm run release:windows -- "<소스 ZIP 경로>" "<Node Windows ZIP 경로>"
```

소스 ZIP은 `npm run release:verify -- "<소스 ZIP 경로>"`로 확인합니다. Windows 휴대용 ZIP은 새 폴더에 풀어 `01-START-WINDOWS.cmd`로 실행하세요. 설치형 Node 없이 시작 파일을 검사하려면 Windows에서 `runtime\node.exe qa\test-launcher.mjs`를 실행할 수 있습니다.

Windows에서 최종 ZIP의 체크섬, 설치형 Node 없는 실행, CLI 편집·내보내기를 함께 검사하려면 Python 3.10 이상으로 `py -3 qa/verify-windows.py "<휴대용 ZIP 경로>"`를 실행하세요. 결과는 ZIP 옆의 `verification-windows.json`에 저장됩니다.
