// Keep the model-facing vocabulary in sync with the built-in AI maker. Do not
// duplicate hundreds of motion and setting names in every tools/list entry.
import {PLAN_LIMITS,planSchema} from '../../studio/ai/plan.js';
import {planMaterials} from '../../studio/ai/plan-materials.js';

const string=(maxLength,description)=>({type:'string',maxLength,description});
const integer=(minimum,maximum,description)=>({type:'integer',minimum,maximum,description});
const object=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const list=(items,maxItems,description)=>({type:'array',items,minItems:1,maxItems,description});
const plan=planSchema(planMaterials);
plan.required=['title','launch','hit','layers'];
plan.description='30fps. F0부터 시작. launch와 hit는 {frame,x,y}. 중앙 (0,0), 오른쪽과 아래가 양수. 뒤 레이어부터 나열.';
const p=plan.properties;
p.title.maxLength=PLAN_LIMITS.title;
p.summary.maxLength=PLAN_LIMITS.summary;
const layer=p.layers.items;
layer.required=['id','material','when','place'];
const l=layer.properties;
l.id.maxLength=32;
l.role.maxLength=PLAN_LIMITS.role;
l.material=string(80,'search_materials의 정확한 ID');
l.motion=string(80,'describe_materials의 motion ID. 생략 시 loop가 있으면 loop, 없으면 첫 움직임.');
l.when.description='launch와 flight는 발사 기준, hit는 충돌 기준, free는 F0 기준. gap은 장 단위.';
l.place.description='launch, hit, center는 고정, path는 flight 전용 직선 이동. x,y는 상대 위치.';
l.follow=string(32,'지정하면 place 대신 다른 레이어 위치를 따름. 연쇄·순환 금지.');
l.settings.items.properties.key=string(64,'선택한 움직임의 settings 중 하나');
l.settings.items.properties.value.maxLength=128;
l.settings.description='바꿀 항목만 [{key,value}]로 나열. 색은 #rrggbb.';
const frames=list(integer(0,PLAN_LIMITS.start+l.frames.maximum-1,'0부터 시작하는 프레임 번호'),6,
  '1~6장, 요청 순서로 한 PNG에 배치. 생략하면 충돌 근처 또는 마지막 장.');
const tool=(name,description,inputSchema,readOnlyHint=true)=>({
  name,description,inputSchema,
  annotations:{readOnlyHint,destructiveHint:false,idempotentHint:readOnlyHint,openWorldHint:false}
});
const handle=string(36,'현재 MCP 프로세스에서 반환된 work 식별자. 경로나 문서 ID가 아닙니다.');
const confirmSave={type:'boolean',enum:[true],description:'사용자가 새 파일 생성을 요청했을 때만 true'};
const choice=(values,description)=>({type:'string',enum:values,description});
const coord=integer(-128,128,'px. follow가 있으면 본체 상대 위치');
const at=integer(0,900,'F0부터 세는 30fps 장 번호');
const changes=list(object({
  beat:choice(['launch','hit'],'기준 변경은 beat와 frame만 한 쌍으로 입력. 연결 간격은 보존'),frame:at,
  id:string(128,'그 외 변경에는 기존 레이어 id 필수. 지정한 필드만 바꿈'),
  material:l.material,motion:l.motion,settings:l.settings,enabled:{type:'boolean'},
  link:choice(['none','launch','flight','hit'],'현재 시각을 유지한 채 시간 연결 또는 해제'),
  follow:string(128,'기존 본체 id. 빈 문자열은 위치 추종 해제'),
  start:at,gap:integer(-900,900,'기준에서 시작까지 장 수. start와 동시 지정 불가'),
  frames:integer(1,900,'지속 장 수'),x:coord,y:coord,
  scale:{type:'number',minimum:0.1,maximum:4,description:'레이어 배율'},
  rotation:{type:'number',minimum:-180,maximum:180,description:'시계 방향 각도'}
}),16,'순서대로 실행. 예: [{ "beat":"hit","frame":45 },{ "id":"cue-1","x":24 }]. 하나라도 실패하면 전부 취소.');
export const tools=[
  tool('search_materials','편집 가능한 실제 조립 재료를 한국어 이름, 움직임, ID 등으로 찾습니다. 빈 검색은 전체 목록을 나눠 봅니다.',
    object({query:string(240,'예: 얼음 파편'),offset:integer(0,planMaterials.length,'앞에서 건너뛸 수'),limit:integer(1,20,'기본 10개')})),
  tool('describe_materials','재료별 움직임 ID, 기본 길이·범위, 설정값·단계와 시간·위치·연결 규칙을 확인합니다.',
    object({ids:list(string(80,'재료 ID'),6,'조회할 재료 ID')},['ids'])),
  tool('validate_plan','Studio 검증과 조립을 거쳐 실제 타이밍, 조정 내역 또는 오류를 반환합니다. 결과의 plan을 수정하거나 다음 호출에서 그대로 재사용하세요.',
    object({plan},['plan'])),
  tool('preview_plan','조립안을 다시 검증하고 실제 Studio 렌더러로 PNG 미리보기를 돌려줍니다. 파일을 쓰지 않습니다.',
    object({plan,frames,background:string(11,'#rrggbb 또는 transparent. 기본 #182032')},['plan'])),
  tool('save_guided','사용자가 편집 가능한 파일 생성을 요청한 경우에만 호출하세요. 전용 폴더에 새 .guided.json 하나를 만들고 절대 경로를 돌려줍니다. 매 호출은 별도 파일입니다.',
    object({plan,confirmSave},['plan','confirmSave']),false),
  tool('read_vfx','사용자가 지정한 MCP 파일명 또는 연결한 탭(studio), 임시 work 하나를 읽고 레이어 ID·키·시드·시간·추종과 편집용 work를 반환합니다.',
    object({source:string(60,'vfx-UUID.guided.json 파일명 또는 studio 또는 work')},['source'])),
  tool('edit_vfx','기존 work의 선택 필드만 사본에서 수정합니다. 직접·연동 변화 목록과 새 work를 받습니다. 파일과 화면은 그대로입니다.',
    object({work:handle,changes},['work','changes'])),
  tool('review_vfx','검증·수정한 work의 연속 장면을 실제 렌더합니다. 의도한 여백을 지정하고 잘림 자동 축소가 필요할 때만 autoFit을 켜세요. 변경 시 전후 PNG와 재측정치를 반환합니다.',
    object({work:handle,start:at,count:integer(1,6,'연속 장 수. 기본 5장'),intent:string(240,'의도한 움직임·여백·타격감'),
      allowBlank:list(at,6,'의도적으로 비워 둘 구간 내 장 번호'),background:string(7,'#rrggbb'),
      autoFit:{type:'boolean',description:'실제 화면 밖 표시가 확인된 단일 레이어만 축소 시도. 기본 false'}},['work','start'])),
  tool('refine_vfx','연속 이미지를 보고 대화 AI가 보완합니다. review 기준으로 같은 조건에서 전후를 재렌더합니다. 같은 검토에서 최대 3회. 개선되지 않으면 원래 work를 사용하세요.',
    object({review:string(36,'검토 ID'),reason:string(240,'관찰한 문제와 개선 의도'),
      useCandidate:{type:'boolean',description:'직전 candidate가 시각적으로 개선됐을 때만 다음 기준으로 채택'},changes},['review','reason','changes'])),
  tool('save_version','검토하고 사용자가 파일 생성을 요청한 work를 별도 새 파일로 저장합니다. 기존 파일과 열린 탭은 변경하지 않습니다.',
    object({work:handle,confirmSave},['work','confirmSave']),false),
  tool('connect_studio','사용자가 연결을 시작한 로컬 VFX 제작 탭 1개에 연결합니다. 코드 재사용과 다른 탭으로 자동 이동은 금지합니다.',
    object({code:string(29,'Studio의 MCP 연결 버튼으로 만든 일회용 코드')},['code']),false),
  tool('studio_status','연결 상태, 현재 리비전, 대기 중인 제안과 마지막 처리 결과를 조회합니다.',object({})),
  tool('propose_studio','사용자가 연결한 탭에 수정안 또는 새 레이어를 전송합니다. 미리보기만 표시하고 실제 적용은 사용자가 Studio에서 결정합니다.',
    object({base:string(36,'read_vfx로 studio를 읽은 기준 work'),work:handle,
      mode:choice(['patch','append'],'같은 탭의 수정은 patch, 검증한 새 조립안 추가는 append'),frame:at},['base','work','mode']),false),
  tool('disconnect_studio','현재 프로세스의 탭 권한을 해제합니다. confirmed:false는 중계 해제 미확인, applyInFlight:true는 직전 적용 결과 미확인입니다. next 안내를 전달하세요.',object({}),false),
  tool('diagnose_mcp','이 stdio 서버 버전·도구 목록·현재 Studio 연결 상태와 복구 방법을 확인합니다. 작업과 연결 코드는 읽지 않습니다.',object({})),
  tool('combat_vfx','전투 테스트에서 한두 안을 표적에 사용합니다. 입력 순서대로 열을 배치한 연속 PNG와 동기 APNG, 명중·초기 섬광·전장 밖 픽셀을 반환합니다.',
    object({entries:list(object({work:handle,hit:at},['work']),2,'비교할 작업. hit 생략 시 충돌 기준, 기준이 없으면 실제 발동 F0'),
      start:integer(-90,90,'각 hit 기준 첫 장. 기본 -2'),count:integer(2,12,'연속 장 수. 기본 8'),
      background:choice(['dark','bright'],'전투 배경. 기본 dark'),scale:{type:'number',enum:[1,0.5],description:'공통 스킬 배율. 기본 1'}},['entries'])),
  tool('compare_studio','연결 탭에서 2~3안을 나란히 재생합니다. 사용자만 하나를 골라 적용할 수 있습니다. version은 작업 전체 교체이므로 사용자 의도를 먼저 확인하세요.',
    object({base:handle,choices:{...list(object({work:handle,label:string(28,'짧은 구분 이름'),hit:at,
      mode:choice(['patch','append','version'],'같은 기준 수정 또는 원안 patch, 새 초안 추가 append, 독립 작업 전체 교체 version')},
      ['work','mode']),3,'저장 전 또는 파일에서 읽은 work. hit 생략 시 각 결과의 충돌 기준 또는 F0'),minItems:2},
      background:choice(['dark','bright'],'전투 배경. 기본 dark'),scale:{type:'number',enum:[1,0.5]}},['base','choices']),false)
];

// Check the small subset of JSON Schema above even for clients that send
// unchecked input. The Studio validator handles the actual layer semantics.
export function checkArguments(schema,value,path='arguments'){
  const fail=reason=>{throw Error(path+' '+reason);};
  const kind=Array.isArray(value)?'array':value===null?'null':typeof value;
  const types=[].concat(schema.type);
  if(!types.includes(kind)&&!(types.includes('integer')&&Number.isInteger(value)))fail('형식은 '+types.join(' 또는 ')+'입니다.');
  if(schema.enum&&!schema.enum.includes(value))fail('허용값: '+schema.enum.join(', '));
  if(kind==='number'&&(!Number.isFinite(value)||value<schema.minimum||value>schema.maximum))
    fail('범위는 '+schema.minimum+'~'+schema.maximum+'입니다.');
  if(kind==='string'&&value.length>schema.maxLength)fail(schema.maxLength+'자 이내로 입력하세요.');
  if(kind==='array'){
    if(value.length<schema.minItems||value.length>schema.maxItems)fail('개수는 '+(schema.minItems??0)+'~'+schema.maxItems+'입니다.');
    value.forEach((entry,i)=>checkArguments(schema.items,entry,path+'['+i+']'));
  }
  if(kind==='object'){
    for(const key of schema.required)if(!Object.hasOwn(value,key))fail('필수 항목이 없습니다: '+key);
    for(const [key,item] of Object.entries(value)){
      if(!Object.hasOwn(schema.properties,key))fail('지원하지 않는 항목: '+key.slice(0,64));
      checkArguments(schema.properties[key],item,path+'.'+key);
    }
  }
}
