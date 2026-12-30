# 외부 AI 제작 → 렌더 → 시각 검수

이 문서의 명령은 AI 모델을 호출하지 않습니다. 작업실 화면에서 모델을 연결해 초안을 만드는 방법은 저장소의 `docs/AI-DRAFTS.md`에 있습니다. 여기서는 사용자가 선택한 외부 에이전트가 프로젝트 JSON의 코드를 작성하고, 로컬 CLI가 제한된 제작·검수 루프를 제공합니다. API 키·계정 발급·네트워크 호출·업로드는 필요하지 않습니다. `.agents/skills/pixel-vfx-authoring/SKILL.md`를 에이전트의 작업 지침으로 사용하세요.

## 기존 효과를 찾아 변형하기

1. `node tools/render.mjs --search "얼음 기둥 폭발"`을 실행합니다. `matchMode`는 모든 검색어 일치(`all`), 일부 일치(`partial`), 전체 목록(`list`), 결과 없음(`none`)을 구분합니다. 일부 일치면 후보의 `matchedTerms`와 설명으로 선택합니다. 빈 문자열은 전체 목록을 반환합니다.
2. 결과의 `next.describe` 인수 배열을 실행하고 현재 값과 허용 범위를 읽습니다. 코드 프리셋은 `params`와 `controls`, 파티클은 `document.emitters`와 `options`를 사용합니다.
3. 전체 프레임을 검사하려면 `next.scan`을 실행하며 표준 입력에 변경할 항목만 담은 JSON을 보내고 입력을 닫습니다. 예를 들어 빙주 파열의 `burstTime`이 `0.94`일 때 0.2초 지연은 `{"burstTime":1.14}`입니다. 파티클은 `{"레이어ID":{"speed":80}}`처럼 레이어 ID를 키로 사용합니다. 원하는 시각만 비교하려면 `next.compare` 인수 배열 끝에 `--times`와 `0.5,1,1.14`를 추가합니다.
4. 표준 출력 JSON의 `image`를 열어 같은 열의 BEFORE와 AFTER를 비교하고 `project`를 사용자에게 전달합니다. `timesSeconds`는 각 열의 시각이고 `changedSampleIndices`는 선택한 시각 중 표시 픽셀이 달라진 열의 0부터 시작하는 번호입니다. 수정본의 확장자에 맞춰 고급 효과 편집기(`.vfx.json`), 파티클 작업실(`.particles.json`), 뼈대 편집기(`.skeleton.json`)에서 열 수 있습니다.

`--scan` 결과의 `scan.firstChangeSeconds`와 `scan.peakChangeSeconds`는 PNG에 포함된 최초·최대 변화 시각입니다. `scan.peakChangedPixels`는 그 시각에 RGBA 값이 바뀐 픽셀 수입니다. `changedFrameCount`와 `comparedFrameCount`는 두 시트 중 어느 한쪽의 표시 프레임이 바뀌거나 짧은 효과가 끝나는 시각을 기준으로 집계합니다. `changedSampleIndices`는 PNG에 선택된 열만 가리킵니다. 앞뒤 분리 파티클은 합성·뒤·앞 시트별로 수정 전후를 표시합니다. `scan.changedSheets`는 변화가 있는 시트 목록이며, 같은 좌표가 여러 시트에서 바뀌어도 한 픽셀로 집계합니다.

파티클의 권장 캔버스 크기까지 계산하려면 `--describe --inspect-canvas`를 사용합니다.

다음 수정은 `--project <수정본> --compare`로 이어갈 수 있습니다. 실행 소스가 담긴 `.vfx.json`을 입력할 때는 아래의 소스 검토 절차와 기존 `--trust-source` 조건이 적용됩니다.

## 1. 후보 작성과 실행 전 검토

`docs/AUTHORING.md`의 `vfx-studio/project@1` 계약에 맞춰 프로젝트를 저장합니다. 코드 외에도 seed, canvas, fps, duration, layers, keyframes, composition 등 모든 메타데이터가 검토 대상입니다. 원본 파일은 프로젝트 작업 공간 안에 두세요.

```sh
node tools/review-candidate.mjs \
  --project candidates/arc-r1.vfx.json \
  --out artifacts/candidates/arc-r1-source-review
```

`--trust-source`가 없으면 **source를 컴파일하거나 실행하지 않습니다**. JSON schema·유한수·크기·예산을 검증한 뒤 source와 검토 템플릿만 복사합니다. PNG나 렌더 검사를 만들어낸 것처럼 보고하지 않습니다. 이 단계는 코드의 문법·순수성·안전성을 보증하지 않습니다.

검토할 것:

- `source` 전체와 composition에 포함된 모든 child source.
- 파일/네트워크/환경변수 접근, dynamic import, process 조작, 전역/closure 변이, 무한 반복, 과도한 할당이 없는지.
- 절대시간과 `fx.rand(seed, particle, channel)`를 사용하는지. `Math.random`, 현재 시각, 누적 상태는 금지합니다.
- 외부 파일을 수정하거나 실행할 권한이 필요한지. CLI flag는 사용자의 승인이나 도구의 권한 정책을 대신하지 않습니다.

## 2. 검토한 코드만 disposable Worker에서 실행

```sh
node tools/review-candidate.mjs \
  --project candidates/arc-r1.vfx.json \
  --out artifacts/candidates/arc-r1-render \
  --trust-source --timeout-ms 30000 --memory-mb 128
```

매번 새로운 Node Worker에서 실제 `compileProject`, `renderProject`, `buildAtlas`를 실행합니다. 기본 제한은 작업 전체 30초, V8 old-generation heap 128MiB입니다. timeout은 100–120000ms, heap은 16–512MiB 범위에서 명시적으로 바꿀 수 있습니다. 실패 후 같은 프로세스에서 다음 후보를 새 Worker로 실행할 수 있습니다. 실패한 코드를 자동 재시도하지 않습니다.

**보안 sandbox가 아닙니다.** Worker에 환경변수를 상속하지 않고 stdout/stderr를 소비하며 종료/오류/timeout을 처리하지만, 신뢰한 source는 Node의 파일·네트워크 등 권한을 가질 수 있습니다. V8 resourceLimits는 ArrayBuffer, native 할당, 전체 프로세스 RSS를 제한하지 않습니다. 악성 코드의 시스템 접근이나 호스트 OOM을 막는다고 주장하지 마세요. 신뢰할 수 없는 코드는 실행하지 말고 source-review 단계에서 멈춥니다. 이 CLI 자체는 네트워크나 모델 API를 사용하지 않습니다.

## 3. 결과와 자동 검사의 의미

렌더 패키지의 상대경로는 패키지 안에서 완결됩니다.

- `ID.vfx.json`: 모든 source와 메타데이터가 들어 있는 편집 가능한 프로젝트.
- `ID.source.js`: 검토하기 쉬운 원본 함수 본문. 독립 ES module이 아닙니다.
- `ID.composite.png`, `ID.color.png`, `ID.light.png` 및 각각의 atlas JSON.
- `ID.contact.png`: 실제 렌더 픽셀. 행 순서는 composite/dark, composite/light, color/dark, light/dark. 열별 정확한 시간은 report에 있습니다. 정점과 마지막 표시 프레임, duration endpoint도 포함합니다.
- `report.json`: 실행 여부, 예산, 프레임별 SHA-256/시간/bounds/색·빛 픽셀 수, 반복/새 compile/역 seek/atlas 일치, 경계 픽셀, 비어 있는 종료, 관측 CPU 시간.
- `manifest.json`: source SHA-256, 정규화한 전체 project SHA-256, renderer 파일 hash와 각 산출물의 bytes/SHA-256.
- `review-template.json`: 아직 승인하지 않은 검수 양식.

프레임 합계 duration은 밀리초로 기록됩니다. one-shot은 정확한 duration에서 비어 있어야 하며, 직전과 마지막 표시 프레임도 기록합니다. 루프에는 blank-end 검사를 적용하지 않습니다. `clipping`은 경계에 걸친 픽셀만 검출하므로 완전히 화면 밖으로 사라진 도형까지 알아내지 못합니다. 관측한 프레임들의 결정성이 임의 시각의 결정성이나 코드 순수성을 증명하지 않습니다. CPU 시간은 측정 환경의 관측값이며 GPU/모바일 성능 보증이 아닙니다.

수치 검사가 모두 통과해도 상태는 **`awaiting-visual-review`**입니다. `automatedChecksPassed: true`는 “작품이 좋다”, “실제 엔진에 적용됐다” 또는 “안전한 코드다”라는 의미가 아닙니다. 오류/timeout은 실패 report와 원본을 남기고 PNG/승인을 만들어내지 않습니다. 실행 도중 renderer 파일이 바뀌면 승인 불가한 `renderer-changed` 상태로 기록됩니다. 캐시는 사용하지 않습니다.

## 4. 에이전트가 실제 픽셀과 재생을 검사

1. image-view 도구로 **그 패키지의 실제 contact PNG를 직접 열어** 원본과 확대에서 확인합니다. 파일 이름이나 JSON 통계만 읽고 시각 검사를 했다고 쓰지 않습니다.
2. 원본 프로젝트를 Studio에 가져와 실행 승인을 한 뒤 실제 재생, 정지, seek/restart, dark/light 배경과 color/light pass를 봅니다. 원본/확대 크기, 첫/정점/끝 프레임, one-shot 종료 또는 loop seam을 검사합니다.
3. 실루엣, anticipation→peak→decay, 대비, 빛 포화, crop/잔여, 원본 크기 가독성에 대해 구체적인 관찰을 적습니다. 문제가 있다면 바꿀 레이어/시간/수치와 이유를 씁니다.
4. 시각 도구나 실제 브라우저가 없으면 해당 검사를 **미실행**으로 남깁니다. mock DOM 검사나 contact만으로 재생 검사를 대신하지 말고 `accepted`를 생성하지 않습니다.

## 5. 별도 decision으로 승인 또는 수정 요청

템플릿을 원본 패키지 밖의 `candidates/arc-r1-decision.json` 같은 새 파일로 복사합니다. `sourceSha256`, `projectSha256`, `manifestSha256`는 그대로 둡니다.

- `decision`: `accepted`, `revise`, `rejected` 중 하나.
- `reviewer`: 검토한 사람/에이전트 식별자.
- `inspectedArtifacts`: 실제 열어 본 파일의 `{ "path": "ID.contact.png", "sha256": "…" }`. 템플릿의 `requiredContactSheet`는 요구 대상이지 검사를 했다는 진술이 아닙니다.
- `observations`: `silhouette`, `timing`, `contrast`, `edgesAndEnding`, `originalAndEnlargedScale`에 실제 관찰.
- `playback.inspected`, `playback.note`: 실제 재생 검사를 했는지, 어디서 어떤 방식으로 했는지. 미실행을 true로 쓰지 않습니다.
- `reasons`: 승인/수정/거부의 구체적 이유 배열.
- `revisionPlan`: revise일 때 다음 코드/메타데이터 변경 계획.

```sh
node tools/review-candidate.mjs \
  --package artifacts/candidates/arc-r1-render \
  --decision candidates/arc-r1-decision.json
```

CLI는 원본/source/PNG 등 모든 manifest hash를 재검사합니다. 통과한 렌더, contact PNG hash를 지정한 검수 진술, 구체적인 관찰과 재생 검수 진술이 있어야 `accepted.json`을 기록합니다. 수정 요청은 `revision-request.json`, 거부는 `rejected.json`입니다. 공통 `decision.json`은 배타적으로 생성하여 동시에 상충하는 결정을 기록하지 못하게 합니다. 패키지의 기존 decision은 덮어쓰지 않습니다. 검수 진술은 도구가 사람이 실제 이미지를 보았음을 독립적으로 증명하는 장치가 아니며, 암호학적 서명이나 보안 인증도 아닙니다.

수정할 때는 r2 원본과 **새 출력 폴더**를 만들어 1–5 단계를 반복합니다. 소스가 같더라도 layer/keyframe/seed 변경은 project hash가 달라져 이전 승인을 재사용할 수 없습니다. 승인 후 다른 export를 만들거나 원본을 수정하면 산출물 hash를 다시 확인하고 변경된 결과를 다시 검수합니다.

## 경로와 예산

기본 작업 공간은 현재 디렉터리이며 `--root /absolute/workspace`로 명시할 수 있습니다. 입력·출력·decision·manifest의 경로는 모두 그 안에 있어야 합니다. 파일/부모 디렉터리의 symlink와 `../`를 통한 탈출은 거부합니다. root는 canonical 경로여야 하고 출력 폴더는 새로 생성해야 합니다. 프로젝트 id와 산출물 이름은 안전한 식별자로 제한됩니다. 파일 열기는 no-follow/exclusive 모드를 사용합니다. 이는 경로 오용 방어이지 적대적인 동시 파일시스템 변경을 막는 OS sandbox는 아닙니다.

1MiB 입력, UTF-8 source 100000 bytes, JSON 깊이/노드 예산, runtime의 canvas/frame/layer/keyframe/composition 제한과 atlas 예산을 **source 실행 및 출력 쓰기 전에** 확인합니다. 생성 메타데이터의 비유한수와 산출물 경로/크기 또한 쓰기 전에 거부합니다. 디스크 오류나 프로세스 종료로 미완성 디렉터리가 남을 수 있으며 manifest/hash 검사가 성공하지 않은 패키지는 승인하지 않습니다. 새 출력 폴더로 다시 실행하세요.

이 흐름은 소스 제작과 검수용입니다. Ferrum 파일·게임 프로젝트·원격 저장소를 수정하거나 push하지 않습니다. 별도 additive pass와 실제 엔진 수명 연결 등 소비자 통합은 `docs/FERRUM.md`의 별도 검증 대상입니다.

## 검증 명령

```sh
node --test tests/candidate.test.mjs
node --check tools/review-candidate.mjs
node --check tools/candidate-worker.mjs
```

테스트에 사용되는 accepted 결정은 검증기를 위한 명시적인 fixture 진술입니다. 실제 작품의 시각 승인 증거가 아닙니다.
