# 대화에서 만드는 Pixel Studio VFX

대화 중인 AI가 한국어 요청을 레이어로 구성한다. 서버는 Studio의 조립용 카탈로그와 검증기, 렌더러를 사용한다. 별도 모델이나 API 키가 필요 없다. 연결한 탭과의 통신은 127.0.0.1의 Studio로 한정한다. AI가 새로 조립할 재료는 `studio/ai/plan-materials.js`의 80종과 움직임 325개다. 사용자 라이브러리나 디렉터리 목록은 조회하지 않는다.

## Windows에서 연결

지정한 봇 하나에만 stdio 도구로 등록한다. 저장소 루트에서 PowerShell로 `(Get-Command node).Source`와 `(Resolve-Path tools/mcp/stdio.mjs).Path`를 확인하고 예시의 두 경로를 실제 절대 경로로 바꾼다. 아래는 `mcpServers`를 쓰는 클라이언트의 예다. 명령과 인수를 따로 받는다면 `command`와 `args`만 옮긴다. Node.js 20 이상이 필요하다. 별도 패키지와 작업 폴더 설정은 필요 없다.

```json
{
  "mcpServers": {
    "pixel-studio": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": ["C:\\projects\\pixel-studio\\tools\\mcp\\stdio.mjs"]
    }
  }
}
```

직접 실행하면 표준 입력에서 JSON-RPC 요청을 기다린다. [초기화](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) 후 [stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)에서 UTF-8 한 줄씩 [도구 목록과 호출](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)을 주고받는다. 협상 가능한 버전은 2025-11-25, 2025-06-18, 2025-03-26, 2024-11-05다. 도구 결과는 JSON 텍스트로도 제공하며 2025-06-18부터 `structuredContent`를 함께 보낸다. 오류는 `isError`와 `problems`에서 확인한다.

## 도구 호출

다음은 클라이언트에서 `call(name, arguments)`로 호출할 때의 예다. 첫 두 도구로 요청마다 실제 재료와 속성을 먼저 확인한다. `materials`는 검색 결과, `suggestions`는 관련 후보이며 빈 검색은 `nextOffset`으로 이어 본다.

```js
await call('search_materials', {query:'얼음 파편', limit:8})
await call('describe_materials', {ids:['part-body','part-wave','kit-ice-shard']})
const plan = {
  title:'수정의 파문', launch:{frame:0,x:-52,y:0}, hit:{frame:12,x:32,y:0},
  layers:[
    {id:'orb',material:'part-body',when:'flight',place:'path',settings:[{key:'color',value:'#64dfff'}]},
    {id:'wave',material:'part-wave',when:'hit',place:'hit',frames:12},
    {id:'shards',material:'kit-ice-shard',motion:'ice.shatter',when:'hit',gap:2,place:'hit'}
  ]
}
await call('validate_plan', {plan})
await call('preview_plan', {plan,frames:[6,12,13,14,15,16],background:'#182032'})
// 사용자가 이 조립안을 파일로 만들어 달라고 요청한 뒤에만 실행한다.
const first = await call('save_guided', {plan,confirmSave:true})
```

각 호출에 `plan` 객체 전체를 전달한다. 검증 응답의 `plan`은 생략한 필드도 채운 재사용용 입력이다. `timeline`은 조정 후 실제 레이어 범위이고 `notes`는 길이 조정 등을 설명한다. 예컨대 `hit.frame`만 15로 바꾸고 재검증하면 비행이 15장으로 늘고 파편은 F17에 시작한다. 재료를 바꾸면 새 재료의 `motion`과 `settings`도 다시 고른다.

- F0부터 30fps로 센다. 뒤에서 앞 순서로 1~12개 레이어를 둔다. 발사·충돌·레이어 시작은 F0~90, `frames`는 0~255이며 재료별 길이 제한이 우선한다. 0은 자동이다. `when`은 시간 기준이며 `gap`을 장 단위로 더한다.
- 중앙 (0,0)에서 오른쪽과 아래가 양수이고 각 축 ±128px다. `flight`와 `path`로 직선 비행을 지정한다. 꼬리에는 비행체 레이어 ID를 `follow`로 준다. 다른 레이어를 따라가는 레이어는 다시 따라갈 수 없다.
- 요청 한 줄은 최대 96 KiB, 조립안은 직렬화한 문자열 60,000자까지다. 미리보기는 1~6장과 300만 픽셀, PNG 4 MiB까지다. `cells` 순서대로 가로 최대 3칸에 놓인 실제 합성 PNG가 응답의 두 번째 콘텐츠다. `transparent` 또는 `#rrggbb` 배경을 쓴다. 투명 PNG의 빛은 배경에 직접 더한 결과와 다를 수 있다.
- 저장할 때만 실행 계정의 `%USERPROFILE%\Pixel-Studio-MCP\vfx-<UUID>.guided.json`을 새로 만든다. `path`가 절대 경로다. 클라이언트는 사용자 요청을 확인하고 저장 도구 승인 정책을 유지해야 한다. 서버는 대화 내용을 알 수 없어 `confirmSave:true`를 요청 신호로 쓴다. 같은 요청을 다시 보내면 별도 파일이 생긴다. [VFX 제작](http://127.0.0.1:4182/pages/easy.html?layers=1)의 **열기**로 가져온다.

## 기존 작업을 고치고 비교하기

현재 실행 중인 MCP 프로세스가 구버전이면 같은 명령으로 그 클라이언트의 연결만 다시 시작하고 도구를 갱신한다. `serverInfo.version`은 1.1.0이며 목록은 기존 5개와 새 9개다. 다음 예의 `call`은 성공한 `structuredContent`를 반환하는 클라이언트 함수로 가정한다. PNG는 원래 응답의 `content[1]`에 들어 있다.

```js
const a = await call('read_vfx', {source:first.source})
const b = await call('edit_vfx', {work:a.work,changes:[{beat:'hit',frame:15}]})
const check = await call('review_vfx', {work:b.work,start:13,count:6,intent:'충돌 2장 뒤에 얼음 파편'})
// 실제 그림에서 바꿀 근거가 있을 때의 예
const trial = await call('refine_vfx', {review:check.review,reason:'충격 고리 크기 비교',
  changes:[{id:'cue-2',settings:[{key:'radius',value:68}]}]})
// 사용자가 파일을 원하고 시간 조정안만 채택한 경우
const saved = await call('save_version', {work:b.work,confirmSave:true})
const next = await call('read_vfx', {source:saved.source})
```

`source`는 전용 폴더의 정확한 MCP 파일명, 현재 프로세스의 `work`, 연결한 탭을 뜻하는 `studio` 중 하나다. 파일 경로와 링크는 받지 않는다. 임시 작업과 검토 ID는 각각 32개까지, 30분 동안 같은 MCP 프로세스에서만 유지한다. 탭에서 얻은 작업은 연결이 끝나면 사용할 수 없다. 새 버전은 문서 ID와 파일명을 새로 부여한다.

`edit_vfx`는 원본 사본에 최대 16단계를 순서대로 적용한다. `changes`의 `via`는 직접 변경이면 `direct`, 기준 또는 추종으로 따라온 변경이면 `linked`다. `beat` 기준 이동으로 연결 간격이 유지된다. 위 조립안의 충돌을 F12에서 F15로 옮기면 파편 시작도 F14에서 F17로 이동한다. 레이어 하나는 `{id:'cue-2',x:88,y:6,scale:1.1}`처럼 선택한다. `start`는 절대 시작 장, `gap`은 연결된 기준에서의 차이, `frames`는 전체 길이다. `link`는 launch·flight·hit·none 중 하나다. `follow`는 본체 ID이고 빈 문자열이면 해제한다. `material`, `motion`, `settings`는 상세 조회로 확인한다. 교체할 때 명시하지 않은 기존 시간은 유지한다. 이전 재료에만 있던 옵션은 비교 내역에서 확인한다. 지원하지 않는 변경이나 범위 초과는 전체를 거절한다.

검토는 `validate_plan` 또는 `edit_vfx`의 `work`로 시작한다. 요청마다 1~6장 범위의 실제 그림과 색·빛 픽셀 수, 화면 밖 픽셀, 빈 장, 활성 레이어와 시간 연결 단서를 돌려준다. 기본 5장이다. `allowBlank:[0,1]`처럼 의도한 빈 장을 지정한다. `autoFit:true`는 잘림이 의도된 구간에는 쓰지 않는다. 1024×1024로 확장한 장면에서 768×560 바깥으로 실제 색이나 빛이 나가고 한 레이어만 원인 후보일 때 중심축을 유지한 축소를 한 번 시도한다. 이 검사는 재료 내부에서 이미 사라진 픽셀이나 범위 밖의 모든 시간을 보장하지 않는다.

비교 PNG에서는 원안이 위, 변경안이 아래다. 정확한 위치와 프레임은 `layout.cells`로 확인한다. `measuredImprovement`는 표본의 기계적 지표가 개선된 경우다. `visualCheck`는 같은 구간을 보고 대화 AI가 개선 여부를 판단할 차례다. `keep`이면 원안을 유지한다. 항상 `original`을 보존하고, `candidate`가 시각적으로 나아진 경우에만 직접 선택하거나 다음 `refine_vfx`의 `useCandidate:true`로 이어 간다. 자동 시도를 포함해 검토 ID당 3회까지다. 새로운 의도나 다른 시간대는 별도의 검토로 시작한다. 반영할 근거가 부족하면 원안을 유지한다. 타격감이나 미감을 픽셀 수만으로 결정하지 않는다.

## 열려 있는 PC VFX 제작과 연결

stdio 서버와 Studio 웹 서버는 따로 실행한다. 연결 버튼은 `127.0.0.1`의 4182·4183·4184에서만 표시된다. 업데이트 전 웹 서버가 실행 중이라면 작업을 저장하고 별도의 빈 포트를 사용한다. 예를 들어 저장소 루트에서 아래 명령을 실행하고 [4183 VFX 제작](http://127.0.0.1:4183/pages/easy.html?layers=1)을 연다. 포트마다 브라우저 저장 영역이 다르므로 필요하면 작업 파일을 한 번 열어 선택한다.

```powershell
node --input-type=module -e "process.env.HOST='127.0.0.1';process.env.PORT='4183';await import('./tools/serve.mjs')"
```

1. 원하는 탭의 캔버스 도구줄에서 **MCP 연결 → 이 작업의 연결 코드 만들기**를 누른다. 2분 내에 승인한 대화에만 코드를 전달한다. 주소나 공용 기록에 남기지 않는다.
2. 대화 AI는 아래 순서로 연결한다. 한 프로세스는 탭 한 개만 연결한다. 이전 탭의 제안이나 작업 ID는 다른 연결로 옮길 수 없다.

```js
await call('connect_studio', {code:사용자가보낸일회용코드})
const tab = await call('read_vfx', {source:'studio'})
const edit = await call('edit_vfx', {work:tab.work,changes:[{beat:'hit',frame:45}]})
await call('review_vfx', {work:edit.work,start:43,count:6})
await call('propose_studio', {base:tab.work,work:edit.work,mode:'patch',frame:45})
await call('studio_status', {})
// 탭에서 검토를 마친 뒤
await call('disconnect_studio', {})
```

3. 수정안이 도착하면 독립 캔버스에서 프레임을 이동하고 **현재 작업 보기**와 **수정안 보기**로 비교한다. **취소**는 작업을 건드리지 않는다. **이 수정안 적용**은 편집기의 일반 저장과 실행 취소 한 단계로 처리된다. 상태의 `last.status`와 `pending`으로 결과를 확인한다. 원래 편집기를 변경했으면 다시 읽고 수정안을 만든다.
4. 새 조립안은 `validate_plan`의 `work`를 `mode:'append'`로 보내 기존 작업 뒤에 추가할 수 있다. 기존 기준을 잃거나 16개를 넘는 추가는 거절한다. **연결 해제**, 탭 닫기, 다른 문서 열기나 연결 만료 시 새 코드를 받는다. 일반적인 갱신 간격은 약 650ms이며 탭 응답이 30초, 클라이언트 응답이 60초 끊기면 만료된다.

기본 Studio 자유 레이어 문서(64 KiB 이내)에 한한다. 외부 원본이나 개인 소스를 포함한 문서와 스킬은 보내지 않는다. 내장 완성 효과의 일반 위치·시간 변경은 가능하나 재료 교체와 세부 설정 및 연속 검토는 조립용 카탈로그 범위다. 검토할 때는 대상 밖 효과를 끈 별도 사본을 이용한다. 기존 키프레임·보드·묶음을 재작성하는 도구는 제공하지 않는다.

## 로컬 인수 검사

저장소 루트에서 Node.js 20 이상과 Python 3.10 이상으로 실행한다. 브라우저 검사 환경은 [준비 안내](../qa/UI-QA.md)에 따라 `npm run setup:browser`로 준비한다. 아래 검사는 임시 홈 안에 12개 레이어의 시험 문서를 생성해 충돌 F40→45, 파편 F42→47과 잘림 보완을 확인한다. 개인 파일은 읽지 않는다. 출력한 임시 폴더에 편집본, 전후 PNG와 진단 JSON, PC 화면이 남는다. `--live`는 비어 있는 4183에서 테스트 서버를 띄우고 검사 뒤 그 자식 프로세스만 종료한다. 이미 사용 중이면 `--port 4184`를 추가한다. 브라우저를 제외하려면 `--live`를 뺀다.

```powershell
python -B -X utf8 qa/mcp-revisions.py --live
```

PowerShell에서 아래 명령을 순서대로 실행한다. 첫 명령은 실제 자식 프로세스와 연결해 도구 목록, 재료, 변경한 시간과 비순차 PNG, 잘못된 움직임·연결·프레임·경로·저장 동의·과대 입력의 거절, 다음 요청의 복구를 검사한다. `--smoke`를 붙이면 첫 프레임 표본 하나까지만 확인한다.

```powershell
node qa/mcp-client.mjs
```

편집기 검사는 테스트용 파일 한 개의 생성을 허용할 때 실행한다. `--save`는 위 검사도 포함하므로 전체를 검사할 때 이 명령만 실행해도 된다. 브라우저 검사 환경과 4182에서 실행 중인 Studio가 필요하다. 4182가 비어 있다면 위 웹 서버 실행 예의 포트를 4182로 바꿔 실행한다.

```powershell
$file = node qa/mcp-client.mjs --save
if ($LASTEXITCODE -eq 0) {
  python -B -X utf8 qa/mcp-editor.py $file
}
```

두 격리 브라우저 컨텍스트에서 파일 열기, 충돌 F12→15와 파편 F14→17, 노드와 타임라인 전환, 재저장·재열기, VFX 시트 ZIP의 편집본·PNG 서명·프레임 목록을 검사한다. 수정본과 ZIP은 임시 폴더에서 정리하며 MCP가 생성한 원본 한 개는 남긴다. 최종 등록 뒤에는 지정한 봇에서도 도구 목록과 PNG가 실제로 보이는지 확인한다.
