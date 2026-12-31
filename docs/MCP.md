# Pixel Studio MCP 기술 참조

[Windows 설정과 첫 요청](MCP-SETUP.md) · [AI용 17개 도구 호출 순서](MCP-AGENT.md) · [도구 스키마](../tools/mcp/schema.mjs) · [문서 모음](README.md)

대화 중인 AI가 한국어 요청을 레이어로 구성한다. 서버는 Studio의 조립용 카탈로그와 검증기, 렌더러를 사용한다. 별도 모델이나 API 키가 필요 없다. 연결한 탭과의 통신은 127.0.0.1의 Studio로 한정한다. AI가 새로 조립할 재료는 `studio/ai/plan-materials.js`의 80종과 움직임 325개다. 사용자 라이브러리나 디렉터리 목록은 조회하지 않는다.

## Windows에서 연결

Node.js 20 이상에서 [stdio 진입점](../tools/mcp/stdio.mjs)의 절대 경로를 첫 인수로 전달한다. 의존성 추가나 작업 폴더 지정은 필요 없다. 클라이언트별 등록과 경로 인용은 [설정 안내](MCP-SETUP.md)를 따른다.

직접 실행하면 표준 입력에서 JSON-RPC 요청을 기다린다. [초기화](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) 후 [stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)에서 UTF-8 한 줄씩 [도구 목록과 호출](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)을 주고받는다. 협상 가능한 버전은 2025-11-25, 2025-06-18, 2025-03-26, 2024-11-05다. 도구 결과는 JSON 텍스트로도 제공하며 2025-06-18부터 `structuredContent`를 함께 보낸다. 오류는 `isError`와 `problems`에서 확인한다.

## 도구 호출

아래 예는 클라이언트가 `call(name, arguments)`로 한 단계씩 호출하고, 오류 없이 성공한 `structuredContent`를 반환한다고 가정한다. PNG는 원래 응답의 `content[1]`에 있다. 저장·제안·연결 해제는 해당 단계의 사용자 결정을 받은 뒤에만 호출한다. 첫 두 도구로 실제 재료와 속성을 먼저 확인한다. `materials`는 검색 결과, `suggestions`는 관련 후보이며 빈 검색은 `nextOffset`으로 이어 본다.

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
- 저장할 때만 실행 계정의 `%USERPROFILE%\Pixel-Studio-MCP\vfx-<UUID>.guided.json`을 새로 만든다. `path`가 절대 경로다. 클라이언트는 사용자 요청을 확인하고 저장 도구 승인 정책을 유지해야 한다. 서버는 대화 내용을 알 수 없어 `confirmSave:true`를 요청 신호로 쓴다. 같은 요청을 다시 보내면 별도 파일이 생긴다. [VFX 제작](http://127.0.0.1:4181/pages/easy.html?layers=1)의 **열기**로 가져온다.

## 기존 작업을 고치고 비교하기

현재 실행 중인 MCP 프로세스가 구버전이면 같은 명령으로 그 클라이언트의 연결만 다시 시작하고 도구를 갱신한다. `serverInfo.version`은 1.2.0이며 1.1의 14개에 진단·전투·복수 비교를 더했다. 아래는 앞 절에서 저장한 `first.source`를 사용한다.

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

33번째 항목을 만들면 같은 종류에서 가장 먼저 만든 항목이 사라진다. UUID만 있는 값은 재시작·축출 후에도 파일로 검색하지 않는다. 없어진 ID의 원인이나 종류를 항상 알 수는 없다. 원래 파일명이나 탭으로 작업을 다시 읽거나 조립안을 다시 검증한다. `review`는 `refine_vfx`에 쓰고 만료되면 유효한 `work`로 검토를 다시 시작한다.

`edit_vfx`는 원본 사본에 최대 16단계를 순서대로 적용한다. `changes`의 `via`는 직접 변경이면 `direct`, 기준 또는 추종으로 따라온 변경이면 `linked`다. `beat` 기준 이동으로 연결 간격이 유지된다. 위 조립안의 충돌을 F12에서 F15로 옮기면 파편 시작도 F14에서 F17로 이동한다. 레이어 하나는 `{id:'cue-2',x:88,y:6,scale:1.1}`처럼 선택한다. `start`는 절대 시작 장, `gap`은 연결된 기준에서의 차이, `frames`는 전체 길이다. `link`는 launch·flight·hit·none 중 하나다. `follow`는 본체 ID이고 빈 문자열이면 해제한다. `material`, `motion`, `settings`는 상세 조회로 확인한다. 교체할 때 명시하지 않은 기존 시간은 유지한다. 이전 재료에만 있던 옵션은 비교 내역에서 확인한다. 지원하지 않는 변경이나 범위 초과는 전체를 거절한다.

검토는 `validate_plan` 또는 `edit_vfx`의 `work`로 시작한다. 요청마다 1~6장 범위의 실제 그림과 색·빛 픽셀 수, 화면 밖 픽셀, 빈 장, 활성 레이어와 시간 연결 단서를 돌려준다. 기본 5장이다. `allowBlank:[0,1]`처럼 의도한 빈 장을 지정한다. `autoFit:true`는 잘림이 의도된 구간에는 쓰지 않는다. 1024×1024로 확장한 장면에서 768×560 바깥으로 실제 색이나 빛이 나가고 한 레이어만 원인 후보일 때 중심축을 유지한 축소를 한 번 시도한다. 이 검사는 재료 내부에서 이미 사라진 픽셀이나 범위 밖의 모든 시간을 보장하지 않는다.

비교 PNG에서는 원안이 위, 변경안이 아래다. 정확한 위치와 프레임은 `layout.cells`로 확인한다. `measuredImprovement`는 표본의 기계적 지표가 개선된 경우다. `visualCheck`는 같은 구간을 보고 대화 AI가 개선 여부를 판단할 차례다. `keep`이면 원안을 유지한다. 항상 `original`을 보존하고, `candidate`가 시각적으로 나아진 경우에만 직접 선택하거나 다음 `refine_vfx`의 `useCandidate:true`로 이어 간다. 자동 시도를 포함해 검토 ID당 3회까지다. 새로운 의도나 다른 시간대는 별도의 검토로 시작한다. 반영할 근거가 부족하면 원안을 유지한다. 타격감이나 미감을 픽셀 수만으로 결정하지 않는다.

## 열려 있는 PC VFX 제작과 연결

[탭 연결 절차와 웹 서버 실행 예](MCP-SETUP.md#열린-탭에서-비교하기)를 따라 사용자가 발급한 2분짜리 코드를 사용한다. 한 프로세스는 탭 한 개만 연결한다. 이전 탭의 제안이나 작업 ID는 다른 연결로 옮길 수 없다. 아래 예는 충돌 기준이 있는 작업을 대상으로 한다.

```js
await call('connect_studio', {code:사용자가보낸일회용코드})
const tab = await call('read_vfx', {source:'studio'})
const edit = await call('edit_vfx', {work:tab.work,changes:[{beat:'hit',frame:45}]})
await call('review_vfx', {work:edit.work,start:43,count:6})
const proposal = await call('propose_studio', {base:tab.work,work:edit.work,mode:'patch',frame:45})
```

사용자가 Studio에서 적용하거나 취소한 뒤, 연결을 종료할 때만 다음을 실행한다.

```js
const result = await call('studio_status', {})
if (!result.pending && result.last?.id === proposal.id) {
  await call('disconnect_studio', {})
}
```

`pending`과 `last.status`로 대기 및 처리 결과를 확인한다. 적용은 실행 취소 한 단계다. 충돌하면 현재 연결 상태를 확인하고 필요하면 새 코드로 연결한 뒤 다시 읽는다. `patch`의 `base`는 해당 탭에서 읽은 원래 `work`이고 수정본도 같은 탭의 같은 시점에서 만들어야 한다.

새 조립안은 `validate_plan`의 `work`를 `mode:'append'`로 보내 기존 작업 뒤에 추가할 수 있다. 기존 기준을 잃거나 16개를 넘는 추가는 거절한다. **연결 해제**, 탭 닫기, 다른 문서 열기나 연결 만료 시 새 코드를 받는다. 일반적인 갱신 간격은 약 650ms이며 탭 응답이 30초, 클라이언트 응답이 60초 끊기면 만료된다.

최신 탭은 문서 ID가 같아도 외부 파일이나 보관 사본을 열거나 이전 작업을 복구하면 공유를 종료한다. 가져오기를 거절하거나 저장에 실패하면 기존 작업과 연결이 유지된다. 사본 경계를 넘는 실행 취소·다시 실행도 공유를 종료한다. 현재 작업 안에서의 편집, 사용자가 승인한 MCP 교체와 그 실행 취소는 계속 공유한다.

기본 Studio 자유 레이어 문서(64 KiB 이내)에 한한다. 외부 원본이나 개인 소스를 포함한 문서와 스킬은 보내지 않는다. 내장 완성 효과의 일반 위치·시간 변경은 가능하나 재료 교체와 세부 설정 및 연속 검토는 조립용 카탈로그 범위다. 검토할 때는 대상 밖 효과를 끈 별도 사본을 이용한다. 기존 키프레임·보드·묶음을 재작성하는 도구는 제공하지 않는다. 스킬에 쓸 때는 [VFX 보관 후 명중에 연결](STUDIO-GUIDE.md#보관하고-스킬-명중에-연결하기)한다.

## 연결 진단

`diagnose_mcp({})`는 현재 stdio의 `serverInfo, node, toolCount, tools`와 `studio, next`를 제공한다. 호스트의 도구 필터, 다른 프로세스와 탭을 열람하지 않는다. `studio.compare`는 중계와 탭 양쪽이 복수 제안을 지원할 때만 참이다. 새 중계에서 미처리 제안은 전송 후 30분에 만료되고 `last.status`에 `expired`가 표시된다.

| `studio.state` | 의미와 대응 |
| --- | --- |
| `unpaired`, `waiting`, `ready` | 각각 연결 전, 페어링 후 작업 대기, 작업 공유 가능 상태다. |
| `stale`, `retrying`, `unreachable` | 탭 무응답 5초 초과, 일시 통신 실패, 중계에 닿지 못한 경우다. 탭에서 얻은 work는 ready로 돌아온 뒤 사용한다. 원래 탭과 서버를 확인한다. |
| `unsupportedRelay`, `accessDenied` | 중계 미지원(404·405) 또는 접근 거부(401·403)다. 지원 포트와 같은 출처의 Studio인지 확인한다. |
| `serverError`, `invalidResponse`, `requestRejected`, `conflict` | 각각 5xx, 응답 형식 오류, 그 밖의 HTTP 요청 거부, 원인이 확인되지 않은 409 충돌이다. 서버 버전과 요청 크기, 원래 연결을 점검한다. |
| `invalidOrExpiredCode`, `expiredOrClosed` | 중계가 코드를 거부했거나 연결된 방이 없다. 만료·탭 닫기·중계 재시작은 구별할 수 없다. 원래 탭에서 새 코드를 받는다. |
| `disconnected`, `closeUnconfirmed` | 연결 해제와 중계 확인 실패를 구분한다. 후자는 상대편에서도 해제한다. |

`disconnect_studio`는 로컬 권한부터 폐기한다. 연결이 있었으면 중계 응답에 따라 `confirmed:true` 또는 `confirmed:false`와 `next` 안내를 반환한다. 연결이 처음부터 없으면 `connected:false`만 반환할 수 있다. 통신 실패·5xx·응답 형식 오류에는 같은 키로 한 번 더 시도한다. 새 중계는 정상 종료 뒤 30초간 같은 쪽의 중복 해제와 같은 탭의 마지막 poll에만 종료 영수증을 제공한다. 탭을 닫을 때는 한 번만 전송한다.

해제가 전달되지 않으면 탭의 마지막 응답 후 30초 또는 stdio의 마지막 응답 후 60초가 지날 때까지 반대편 연결이 남을 수 있다. 종료가 확인될 때까지 기존 제안을 적용하지 않는다. 탭에서 얻은 work를 `save_version`으로 저장하려면 해당 탭의 새 응답이 필요하다. 이때도 파일에는 지정한 work를 쓴다.

최신 탭과 중계는 `claim`으로 한 안을 최대 5초간 예약하고 적용 직전에 `authorize`로 같은 방·제안·리비전·선택을 한 번 더 확인한다. 이 승인 발급 전 중계에 해제가 도착하면 적용하지 않는다. 승인 응답은 남은 예약 시간과 1.5초 중 짧은 시간만 유효하다. 이후에도 탭에서 직접 해제했거나 편집 중인 원본이 바뀌면 적용하지 않는다. 승인 발급 뒤에는 대화에서 해제해도 로컬 적용까지 철회된다고 보장할 수 없다. `confirmed:true`는 해제 확인만 뜻한다. `applyInFlight:true`면 적용 결과를 원래 탭에서 확인한다.

구 중계에서는 새 탭이 적용 직전에 같은 방을 다시 조회한다. 구 탭에는 이 추가 확인과 사본 보호가 없으므로 작업을 먼저 보관하고 최신 화면을 연다. 종료 응답을 이해하지 않는 1.1 탭에는 새 중계가 마지막 poll에 409를 보내 즉시 연결 표시를 내린다. 최신 탭은 기존처럼 200 종료 응답을 받는다.

도구 자체가 없을 때 [독립 진단 명령과 재연결 순서](MCP-SETUP.md#막힐-때)를 따른다. 재시도는 기존 탭 키로만 한다. 새 초대는 사용자가 만들며 자동으로 다른 탭을 찾거나 기존 편집 내용을 다시 불러오지 않는다. 응답 단절 시 보이는 제안을 내리고, 재시도 후 같은 방·같은 편집 시점의 미처리 제안만 다시 받는다.

## 전투와 시안 선택

저장 전 빙결 파쇄 강타 3안을 만드는 예다. `call`은 위와 같은 클라이언트 함수다. `combat_vfx`까지는 연결한 탭이 필요 없다.

```js
const works = []
for (const [i, motion] of ['ice.shatter','ice.spray','ice.crumble'].entries()) {
  const {work} = await call('validate_plan', {plan:{
    title:'빙결 파쇄 강타 '+(i+1), launch:{frame:0,x:0,y:0}, hit:{frame:6+2*i,x:0,y:0},
    layers:[
      {id:'pulse',material:'part-glow',when:'hit',place:'hit',frames:12},
      {id:'wave',material:'part-wave',when:'hit',place:'hit',frames:16},
      {id:'ice',material:'kit-ice-shard',motion,when:'hit',place:'hit',gap:2}
    ]
  }})
  works.push(work)
  await call('review_vfx', {work,start:4+2*i,count:6})
}
await call('combat_vfx', {entries:[{work:works[2]}],start:-2,count:8})
await call('combat_vfx', {entries:works.slice(0,2).map(work=>({work})),start:-2,count:8,background:'dark',scale:1})
// 사용자의 요청을 받고 빈 VFX 탭을 연결한 뒤에만 아래를 실행한다.
const health = await call('diagnose_mcp', {})
if (!health.studio.compare) throw Error('최신 중계와 연결 탭을 확인하세요.')
const snapshot = await call('read_vfx', {source:'studio'})
const offer = await call('compare_studio', {base:snapshot.work,
  choices:works.map((work,i)=>({work,mode:'append',label:['사방 파쇄','전방 분사','붕괴'][i]}))})
// 사용자가 직접 결정한 다음 조회한다.
const {last} = await call('studio_status', {})
if (last?.id===offer.id && last.status==='applied') {
  const applied = await call('read_vfx', {source:'studio'})
  // 후속 편집·저장의 기준은 applied.work. 이 예제에서는 저장하지 않는다.
}
```

`combat_vfx`는 내장 자유 레이어 작업 1~2개의 `work`를 받는다. 각 `hit`는 비교용 장 번호이며 생략하면 작업 충돌 기준, 없으면 F0이다. `start`는 기준 상대 −90~90장(기본 −2), `count`는 2~12장(기본 8)이다. 각 안의 재생 구간과 겹쳐야 한다. 첫 이미지가 위에서 아래로 읽는 연속 PNG, 다음 이미지가 같은 프레임의 30fps 반복 APNG다. 한 열은 480×216 전장 하나로, 왼쪽부터 입력 순이다. 정지 이미지만 보여 주는 호스트에서는 첫 이미지나 PC 탭 재생을 사용한다. 인코딩 포함 렌더 워커 15초, 이미지 합계 4 MiB 상한이다.

- 두 도구 모두 [정식 전투 테스트](../pages/combat.html)의 정지 표적에 사용한다. `prepareStage`, `createStagePlayer`, `prepareLiveScene`과 색·가산광 합성, 캐릭터·표적 그림을 공유한다. 배경 `dark`(기본) 또는 `bright`와 배율 `1`(기본) 또는 `0.5`를 통일하고 원작 시드와 상대 위치는 유지한다. 표적 중심 (338,139), 반경 13이다. 자유 레이어의 실제 명중 `contactMs`는 0이고 `hit`는 제작상의 비교 기준이다. 추가 피해나 투사체 충돌을 만들어 내지 않는다.
- `runs[].opening`은 F0~2, `samples`는 요청한 장이다. `targetFlash`는 표적의 자체 점멸이다. 효과 전용 평면에서 `nearColor`(표적 원 안 색 픽셀 수), `nearLight`(원 안 빛 RGB 합), `lightSum`(전장 내 빛 RGB 합), `white`(색×알파와 빛을 더해 세 채널 모두 230 이상)를 잰다. 50%는 축소 전 평면이므로 같은 배율끼리 비교한다.
- `margins`는 색 또는 빛의 전장 안 경계 여백(px), 없으면 null이다. 사방 `paddingPx`만큼 넓혀 실제 바깥 픽셀 `outsideColor, outsideLight`가 있으면 `cut:true`다. `paddedEdge`는 측정 한계까지 닿았다는 뜻이다. 원화 내부 잘림, 확장 범위 밖만 그려진 부분, 측정하지 않은 장은 미확인이다. 동일하게 잘린 두 안도 각각 검출한다.
- `compare_studio`의 `base`는 연결 탭의 기준 스냅샷이다. `choices`에는 서로 다른 결과 2~3개를 준다. `work` 외에 `mode`가 필수다. `hit`와 `label`(28자 이내)은 선택이다. `patch`는 같은 시점의 수정본이며 기준 자체도 비교용으로 넣을 수 있다. `append`는 각 초안을 기준 위에 별도로 추가한다. `version`은 사용자가 전체 교체 비교를 원할 때 파일에서 읽은 버전이나 임시 안을 사용하며 현재 작업 ID는 유지한다. 선택 후 추가 확인이 필요하다.
- 결과 문서의 객체 키 순서는 중복 판정에서 무시한다. 레이어·키프레임 등 배열의 순서와 실제 필드 값은 비교한다. 같은 그림인지 판정하는 검사는 아니다.
- 전장 재생은 느린 렌더에서 한 줄이 모두 준비될 때까지 기다린다. 실제 속도는 장치에 따라 달라진다. 하나를 고르면 일반 편집기 미리보기에서 임시 조절 후 적용·취소한다. `studio_status.last.choice`는 적용한 0 기반 순번, `adjusted`는 적용 전 조절 여부다. 선택만으로 저장하지 않는다. 적용은 자동 저장과 한 단계 실행 취소에 반영된다. 새 파일은 별도 요청이 있어야 한다.

## 로컬 인수 검사

저장소 루트에서 Node.js 20 이상과 Python 3.10 이상으로 실행한다. 브라우저 검사 환경은 [준비 안내](../qa/UI-QA.md)에 따라 `npm run setup:browser`로 준비한다. 아래 검사는 임시 홈 안에 12개 레이어의 시험 문서를 생성해 충돌 F40→45, 파편 F42→47과 잘림 보완을 확인한다. 개인 파일은 읽지 않는다. 출력한 임시 폴더에 편집본, 전후 PNG와 진단 JSON, PC 화면이 남는다. `--live`는 비어 있는 4183에서 테스트 서버를 띄우고 검사 뒤 그 자식 프로세스만 종료한다. 이미 사용 중이면 `--port 4184`를 추가한다. 브라우저를 제외하려면 `--live`를 뺀다.

```powershell
python -B -X utf8 qa/mcp-revisions.py --live
```

1.2 기능은 `node tools/mcp/doctor.mjs`, `node qa/mcp-relay-failures.mjs 4184`, `python -B -X utf8 qa/mcp-revisions.py --compare --live --port 4184` 순서로 검사한다. 4184가 사용 중이면 두 명령 모두 빈 4183을 지정한다. 첫 연결 검사는 해제 요청·응답 유실과 진단 분류를 확인한다. PC 검사는 격리된 작업으로 전투 그림·동기화·동일 잘림 대조·세 안 선택·취소·조절 중 재시도·소수 프레임·새 파일·실행 취소·교체 후 새로고침과 이전 작업 복구를 확인한다.

`python -B -X utf8 qa/mcp-revisions.py --boundaries --live --port 4183`은 빈 4183에서 구 탭 종료, 같은 ID의 사본 열기, 지연된 승인과 해제, 중복 비교, 임시 ID 축출·재시작을 검사한다. 격리 브라우저에서 구 탭 모듈만 `git show`로 읽어 쓰므로 로컬에 `f40821c` Git 객체가 필요하다. `--live`를 빼면 임시 ID와 파일 구분만 검사한다.

PowerShell에서 아래 명령을 순서대로 실행한다. 첫 명령은 실제 자식 프로세스와 연결해 도구 목록, 재료, 변경한 시간과 비순차 PNG, 잘못된 움직임·연결·프레임·경로·저장 동의·과대 입력의 거절, 다음 요청의 복구를 검사한다. `--smoke`를 붙이면 첫 프레임 표본 하나까지만 확인한다.

```powershell
node qa/mcp-client.mjs
```

편집기 검사는 테스트용 파일 한 개의 생성을 허용할 때 실행한다. `--save`는 위 검사도 포함하므로 전체를 검사할 때 이 명령만 실행해도 된다. 브라우저 검사 환경과 4182에서 실행 중인 Studio가 필요하다. 4182가 비어 있다면 [웹 서버 실행 예](MCP-SETUP.md#열린-탭에서-비교하기)의 포트를 4182로 바꿔 실행한다.

```powershell
$file = node qa/mcp-client.mjs --save
if ($LASTEXITCODE -eq 0) {
  python -B -X utf8 qa/mcp-editor.py $file
}
```

두 격리 브라우저 컨텍스트에서 파일 열기, 충돌 F12→15와 파편 F14→17, 노드와 타임라인 전환, 재저장·재열기, VFX 시트 ZIP의 편집본·PNG 서명·프레임 목록을 검사한다. 수정본과 ZIP은 임시 폴더에서 정리하며 MCP가 생성한 원본 한 개는 남긴다. 최종 등록 뒤에는 지정한 봇에서도 도구 목록과 PNG가 실제로 보이는지 확인한다.
