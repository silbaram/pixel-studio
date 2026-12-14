import {stagesFor,sceneType} from '../../src/core/stage-scenes.js';
import {pruneStageSources} from '../../src/core/stage-sources.js';
import {upstreamInventory} from '../../src/effects/upstream-inventory.js';
import {effectStatusReport} from '../../src/effects/effect-status.js';
import {createVerificationModel,verificationFilters,verificationStageLabels,verificationStatusLabel,verificationStageDetail,matchesVerification,verificationSummary} from './verification-status.js';
import {catalog,guidedEffect,cueDurationLimit,createDefaultGuidedDocument,createGuidedCue,validateGuidedDocument,parseGuidedDocument,serializeGuidedDocument,compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {bindGuidedFileOpen} from './open-guided-file.js';
import {createDocumentAutosave} from '../document-autosave.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {downloadBlob,jsonBlob} from '../export/download.js';
const $=s=>document.querySelector(s),clone=x=>structuredClone(x),KEY='pixel-vfx-studio.guided.v1';
let doc=createDefaultGuidedDocument(),compiled=compileGuidedDocument(doc),time=0,playing=false,revision=0,pending=false,dirty=true,last=0,lastState=null,lastStats=null,timer;
const renderer=createRenderClient(),canvas=$('#guided-canvas'),context=canvas.getContext('2d');
const verification=createVerificationModel(upstreamInventory,catalog.effects,effectStatusReport);
function notice(message){clearTimeout(timer);$('#notice').textContent=message;$('#notice').hidden=false;timer=setTimeout(()=>$('#notice').hidden=true,6000);}
const autosave=createDocumentAutosave(KEY,$('#save-status'),$('#autosave-copies'));
function saveLocal(){try{autosave.save(serializeGuidedDocument(doc));}catch(e){$('#save-status').textContent='자동 저장 불가 · '+e.message;}}
// Validate AND compile before changing either the visible document or persisted state.
function accept(candidate,{resetTime=false,persist=true}={}){validateGuidedDocument(candidate);const next=compileGuidedDocument(candidate);doc=clone(candidate);compiled=next;revision++;dirty=true;lastState=null;lastStats=null;if(resetTime){time=0;playing=false;}time=Math.min(time,compiled.scenario.duration);drawAll();if(persist)saveLocal();}
function edit(change){try{const candidate=clone(doc);change(candidate);accept(candidate);}catch(e){notice(e.message);drawAll();}}
function setTime(value){time=Math.max(0,Math.min(compiled.scenario.duration,value));revision++;dirty=true;updateTransport();}
function updateTransport(){$('#scenario-play').textContent=playing?'Ⅱ 일시정지':'▶ 재생';$('#scenario-seek').max=compiled.scenario.duration;$('#scenario-seek').value=time;$('#scenario-time').textContent=`${time.toFixed(2)} / ${compiled.scenario.duration.toFixed(2)} s`;}
const phaseLabels=()=>doc.scene?stagesFor(doc):catalog.phases;
const triggers=[['shot','발사 · Shot'],['move','이동 · Move'],['contact','접촉 · Contact'],['end','종료 · End']];
const attachments=[['follow','따라가기 · Follow'],['snapshot','사건 위치 · Snapshot'],['detached','분리 · Detached']];
function field(label,value,options,commit){
 const wrap=document.createElement('label');wrap.textContent=label;let input;
 if(options.values){input=document.createElement('select');for(const v of options.values){const pair=Array.isArray(v)?v:[typeof v==='object'?v.value:v,typeof v==='object'?v.label:v];input.add(new Option(pair[1],pair[0]));}}
 else{input=document.createElement('input');input.type=options.type==='boolean'?'checkbox':options.type==='palette'?'text':options.type??'number';for(const key of ['min','max','step'])if(options[key]!==undefined)input[key]=options[key];}
 if(options.type==='boolean')input.checked=value;else input.value=options.type==='palette'?value.join(', '):value;
 input.setAttribute('aria-label',label);if(options.key){input.dataset.optionKey=options.key;wrap.dataset.provenance=options.provenance??'studio-existing';}
 input.onchange=()=>commit(options.type==='boolean'?input.checked:options.type==='palette'?input.value.split(',').map(v=>v.trim()):input.type==='number'?Number(input.value):input.value);wrap.append(input);
 if(options.type==='palette'){const swatches=document.createElement('span');swatches.className='palette-swatches';for(const color of value){const swatch=document.createElement('i');swatch.style.backgroundColor=color;swatch.title=color;swatches.append(swatch);}wrap.append(swatches);const help=document.createElement('small');help.textContent='쉼표로 구분한 #rrggbb 색상. 순서와 색 개수도 저장됩니다.'+(options.minLength!==undefined?` ${options.minLength}–${options.maxLength}개 (Studio 안전 범위).`:'');wrap.append(help);}
 if(Object.hasOwn(options,'default')){const help=document.createElement('small');help.className='option-help';help.textContent='기본값: '+(Array.isArray(options.default)?options.default.join(', '):String(options.default));if(options.min!==undefined)help.textContent+=` · ${options.min}–${options.max} (Studio 안전 범위, 원본 선언 아님)`;wrap.append(help);}
 return wrap;
}
function drawEffectOptions(row,cue,effect){
 if(effect.sourceKind){const note=document.createElement('p');note.textContent='원본 옵션과 연결은 구간 편집기의 노드 편집에서 수정할 수 있습니다.';row.append(note);return;}
 const verificationNote=document.createElement('p');verificationNote.className='verification-summary';verificationNote.textContent=effect.part?'원본 재료 · '+effect.part.title:effect.material?'독립 재료 · '+cue.options.style:verificationSummary(verification.forEffect(effect.id));row.append(verificationNote);
 const header=document.createElement('div');header.className='option-heading';const title=document.createElement('h4');title.textContent='효과 옵션';const reset=document.createElement('button');reset.textContent='옵션 기본값 복원';reset.setAttribute('aria-label',cue.id+' reset options');reset.onclick=()=>edit(next=>{next.cues.find(c=>c.id===cue.id).options=clone(createGuidedCue(cue.effect,cue.id).options);});header.append(title,reset);row.append(header);
 const groups=[['upstream-declared','pixelfx 원본 선언 옵션'],['studio-transform','Studio 공통 변환'],['studio-existing','기존 Studio 옵션']];
 for(const [provenance,label]of groups){const options=effect.options.filter(o=>(o.provenance??'studio-existing')===provenance);if(!options.length)continue;const section=document.createElement('section');section.className='option-section';section.dataset.provenance=provenance;const heading=document.createElement('h4');heading.textContent=label;const grid=document.createElement('div');grid.className='option-grid';for(const option of options)grid.append(field(cue.id+' '+option.label+(option.unit?' ('+option.unit+')':''),cue.options[option.key],option,v=>edit(next=>next.cues.find(c=>c.id===cue.id).options[option.key]=v)));section.append(heading,grid);row.append(section);}
 if(effect.upstream){const details=document.createElement('details'),summary=document.createElement('summary'),content=document.createElement('pre');summary.textContent='원본 선언 · 출처 확인';content.textContent=JSON.stringify(effect.upstream,null,2);details.append(summary,content);row.append(details);}
 if(effect.unsupportedOptions?.length){const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='적용하지 않는 원본 옵션 ('+effect.unsupportedOptions.length+')';details.append(summary);for(const option of effect.unsupportedOptions){const p=document.createElement('p');p.className='hint';p.textContent=typeof option==='string'?option:(option.key??option.label??'옵션')+' · '+(option.reason??option.description??'지원하지 않음');details.append(p);}row.append(details);}
}
function drawCues(){const list=$('#cue-list');list.replaceChildren();$('#cue-count').textContent=`${doc.cues.length} cues`;
 if(!doc.cues.length){const empty=document.createElement('p');empty.className='empty';empty.textContent='효과가 없습니다. 위에서 원하는 효과 하나를 추가하세요. 빈 조립도 저장할 수 있습니다.';list.append(empty);}
 for(const cue of doc.cues){const effect=guidedEffect(doc,cue.effect),row=document.createElement('article');row.className='cue';row.dataset.cueId=cue.id;row.dataset.enabled=String(cue.enabled);const head=document.createElement('div');head.className='cue-heading';const title=document.createElement('h3');title.textContent=effect.label;const enabledLabel=document.createElement('label'),enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=cue.enabled;enabled.setAttribute('aria-label',cue.id+' enabled');enabled.onchange=()=>edit(next=>next.cues.find(c=>c.id===cue.id).enabled=enabled.checked);enabledLabel.append(enabled,document.createTextNode('활성'));const remove=document.createElement('button');remove.textContent='제거';remove.setAttribute('aria-label',cue.id+' remove');remove.onclick=()=>edit(next=>{next.cues=next.cues.filter(c=>c.id!==cue.id);pruneStageSources(next);});head.append(title,enabledLabel,remove);row.append(head);
 const set=(key,value)=>edit(next=>{const c=next.cues.find(c=>c.id===cue.id);c[key]=value;if(key==='trigger'){if(value==='move')c.attachment='detached';if(value==='end'){c.reason??='hit';if(c.attachment==='follow')c.attachment='snapshot';}else delete c.reason;}});
 const grid=document.createElement('div');grid.className='cue-grid';grid.append(field(cue.id+' 단계 · Phase',cue.phase,{values:phaseLabels().map(p=>[p.id,p.label+' · '+p.id])},v=>set('phase',v)),field(cue.id+' 사건 · Trigger',cue.trigger,{values:triggers},v=>set('trigger',v)),field(cue.id+' 위치 · Attachment',cue.attachment,{values:attachments.filter(([v])=>cue.trigger==='move'?v==='detached':cue.trigger==='end'?v!=='follow':true)},v=>set('attachment',v)));
 if(cue.trigger==='end')grid.append(field(cue.id+' 종료 이유 · Reason',cue.reason,{values:['hit','expired','broken','cancelled','completed']},v=>set('reason',v)));
 for(const [key,label,min,max,step]of [['delay','지연 · Delay (s)',0,effect.delayLimit??3,effect.part?'any':.01],['duration','수명 · Duration (s)',effect.minDuration??.05,cueDurationLimit(effect),effect.sourceKind||effect.material||effect.part?'any':.01],['offsetX','가로 위치 · Offset X',-128,128,1],['offsetY','세로 위치 · Offset Y',-128,128,1]])grid.append(field(cue.id+' '+label,cue[key],{min,max,step},v=>set(key,v)));row.append(grid);
 drawEffectOptions(row,cue,effect);list.append(row);
 }
}
function drawTimeline(){
 const guide=$('#scenario-guide');
 if(guide)guide.textContent=sceneType(doc).label+' · '+sceneType(doc).hint+' 아래 시간표는 각 효과의 사건 기준 지연과 수명입니다.';
 $('#phase-timeline').replaceChildren(...doc.cues.map(c=>{const n=document.createElement('div');n.className='timeline-cue'+(!c.enabled?' muted':'');n.textContent=`${phaseLabels().find(p=>p.id===c.phase).label} · ${guidedEffect(doc,c.effect).label} · ${c.trigger} +${c.delay}s / ${c.duration}s${c.enabled?'':' · 꺼짐'}`;return n;}));}
function drawAll(){const preview=compiled.handoff.preview??{width:400,height:216};if(canvas.width!==preview.width||canvas.height!==preview.height){canvas.width=preview.width;canvas.height=preview.height;}canvas.style.aspectRatio=`${preview.width}/${preview.height}`;for(const button of $('#effect-catalog').children)button.disabled=doc.cues.length>=16;$('#effect-add-selected').disabled=doc.cues.length>=16;$('#document-name').value=doc.name;drawCues();drawTimeline();$('#handoff-preview').textContent=JSON.stringify(compiled.handoff,null,2);updateTransport();}
const categoryOf=effect=>effect.category??'studio';
const categories=catalog.categories??[...new Set(catalog.effects.map(categoryOf))].map(id=>({id,label:id}));
const archiveCategoryLabels={moves:'동작 · Moves',spawn:'등장·소환 · Spawn',status:'상태 · Status',weather:'날씨 · Weather',ui:'인터페이스 · UI',pickups:'획득 · Pickups',transitions:'전환 · Transitions',critters:'작은 생물 · Critters'};
let inspectedEffect=catalog.effects[0].id;
function categoryLabel(id){const c=categories.find(c=>c.id===id);return c?c.label+(c.labelEn?' · '+c.labelEn:''):(archiveCategoryLabels[id]??id);}
function suggestedCue(effect,id){
 const cue=createGuidedCue(effect.id,id);
 if(doc.scene){
  const stage=stagesFor(doc).find(s=>s.id===cue.phase);
  cue.trigger=stage.trigger;cue.attachment=stage.attachment;
  if(stage.reason)cue.reason=stage.reason;
 }
 return cue;
}
function phaseHint(effect){const cue=suggestedCue(effect);return `기본 제안: ${phaseLabels().find(p=>p.id===cue.phase).label} · ${triggers.find(([id])=>id===cue.trigger)[1]} · ${cue.duration}s. 단계와 사건은 추가 후 자유롭게 변경할 수 있습니다. 단계 표시는 설명용이며 원본 내부 타임라인을 분할하지 않습니다.`;}
function addEffect(effect){inspectedEffect=effect.id;drawInspector();edit(next=>{let n=1,id=effect.id+'-'+n;while(next.cues.some(c=>c.id===id))id=effect.id+'-'+(++n);next.cues.push(suggestedCue(effect,id));});}
function drawVerification(root,state){
 const section=document.createElement('section');section.className='verification-panel';section.setAttribute('aria-label','효과별 검증 단계');
 if(!state){const note=document.createElement('p');note.className='hint';note.textContent=verificationSummary(state);section.append(note);root.append(section);return;}
 const title=document.createElement('h4');title.textContent='효과별 검증 단계 · 연결과 시각 승인은 별개';section.append(title);
 const list=document.createElement('dl');list.className='verification-stages';
 const stages=[['rawImported','원본 파일 확보',{status:state.rawImported?'imported':'unavailable'}],['connection','편집기 연결',{status:state.connection}],...Object.entries(verificationStageLabels).map(([key,label])=>[key,label,state[key]])];
 for(const [key,label,entry]of stages){const row=document.createElement('div');row.dataset.stage=key;row.dataset.stageStatus=entry.status;const term=document.createElement('dt');term.textContent=label;const value=document.createElement('dd');value.textContent=key==='connection'?(state.connection==='connected'?'연결 가능':'조립 미지원'):verificationStatusLabel(entry.status);const explanation=verificationStageDetail(key,entry);if(explanation){const detail=document.createElement('small');detail.textContent=explanation;value.append(detail);}row.append(term,value);list.append(row);}section.append(list);
 if(state.failureReason){const reason=document.createElement('p');reason.className='verification-failure';reason.dataset.failureReason='true';reason.textContent='실패·보류 사유: '+state.failureReason;section.append(reason);}
 if(state.recordedConnection&&state.recordedConnection!==state.connection){const warning=document.createElement('p');warning.className='verification-failure';warning.textContent='검사 기록과 현재 연결 목록이 다릅니다. 사용 가능 여부는 현재 편집기의 실제 목록을 따릅니다.';section.append(warning);}
 const notice=document.createElement('p');notice.className='hint';notice.textContent='자동검사는 정해진 입력·시간의 수치 확인입니다. 실제 브라우저 재생·레이아웃, 모든 옵션 조합, 게임 연결의 시각 품질을 승인하지 않습니다.';section.append(notice);root.append(section);
}
function drawInspector(){
 const effect=catalog.effects.find(e=>e.id===inspectedEffect),root=$('#effect-details');root.replaceChildren();$('#effect-inspect').value=effect.id;
 const title=document.createElement('h3');title.textContent=effect.label;const description=document.createElement('p');description.textContent=effect.description;const phase=document.createElement('p');phase.className='hint';phase.textContent=phaseHint(effect);root.append(title,description,phase);drawVerification(root,verification.forEffect(effect.id));
 for(const [provenance,label]of [['upstream-declared','원본 선언 기본값'],['studio-transform','Studio 변환 기본값'],['studio-existing','기존 Studio 기본값']]){const opts=effect.options.filter(o=>(o.provenance??'studio-existing')===provenance);if(!opts.length)continue;const heading=document.createElement('h4');heading.textContent=label;const list=document.createElement('ul');for(const o of opts){const li=document.createElement('li');li.textContent=`${o.label}: ${Array.isArray(o.default)?o.default.join(', '):o.default}${o.unit?' '+o.unit:''} · ${o.type}`;list.append(li);}root.append(heading,list);}
 const unsupported=document.createElement('p');unsupported.className='hint';unsupported.textContent=effect.unsupportedOptions?.length?'미지원 원본 옵션: '+effect.unsupportedOptions.map(o=>typeof o==='string'?o:(o.key??o.label)+' ('+(o.reason??o.description??'미지원')+')').join(' · '):effect.upstream?'이 효과의 선언 옵션은 모두 지원됩니다. 게임 판정·실제 조명 등 공통 미지원 기능은 별도입니다.':'기존 Studio 프리셋의 노출 옵션입니다. 원본의 모든 옵션을 제공하는 것은 아닙니다.';root.append(unsupported);
 $('#effect-add-selected').disabled=doc.cues.length>=16;
}
function drawCatalog(){
 const query=$('#effect-search').value.trim().toLocaleLowerCase(),category=$('#effect-category').value,status=$('#effect-verification').value;
 const matches=catalog.effects.filter(e=>(category==='all'||categoryOf(e)===category)&&matchesVerification(verification.forEffect(e.id),status)&&[e.id,e.label,e.description,categoryLabel(categoryOf(e)),...(e.tags??[])].join(' ').toLocaleLowerCase().includes(query));
 const upstream=catalog.effects.filter(e=>e.upstream).length;$('#effect-count').textContent=`${catalog.effects.length}개 연결 효과 · 원본 ${upstream}개 / 기존 Studio ${catalog.effects.length-upstream}개 · 연결은 동작 시각검수 승인이 아닙니다`;
 $('#effect-results').textContent=`${matches.length} / ${catalog.effects.length}개 표시 · 추가 버튼으로 독립 cue 생성 (최대 16개)`;
 const root=$('#effect-catalog');root.replaceChildren();for(const effect of matches){const button=document.createElement('button');button.className='effect-card';button.dataset.effect=effect.id;button.setAttribute('aria-label',effect.id+' add');button.disabled=doc.cues.length>=16;const title=document.createElement('strong');title.textContent='＋ '+effect.label;const detail=document.createElement('small');detail.textContent=categoryLabel(categoryOf(effect))+' · '+effect.description;const statusLabel=document.createElement('small');statusLabel.className='verification-summary';statusLabel.textContent=verificationSummary(verification.forEffect(effect.id));button.append(title,detail,statusLabel);button.onclick=()=>addEffect(effect);root.append(button);}
 if(!matches.length){const empty=document.createElement('p');empty.className='empty';empty.textContent='일치하는 효과가 없습니다. 검색어 또는 분류를 바꿔보세요.';root.append(empty);}
}
for(const selector of ['#archive-verification','#effect-verification']){for(const [value,label]of verificationFilters)$(selector).add(new Option(label,value));$(selector).value='all';}
$('#effect-category').add(new Option('전체 · All','all'));for(const c of categories){const count=catalog.effects.filter(e=>categoryOf(e)===c.id).length;if(count)$('#effect-category').add(new Option(categoryLabel(c.id)+' ('+count+')',c.id));}$('#effect-category').value='all';
for(const effect of catalog.effects)$('#effect-inspect').add(new Option(effect.label,effect.id));
$('#effect-verification').onchange=drawCatalog;$('#effect-category').onchange=drawCatalog;$('#effect-search').oninput=drawCatalog;$('#effect-inspect').onchange=()=>{inspectedEffect=$('#effect-inspect').value;drawInspector();};$('#effect-add-selected').onclick=()=>addEffect(catalog.effects.find(e=>e.id===inspectedEffect));
drawCatalog();drawInspector();
// Inventory is metadata only. Never import or execute its source paths.
const isConnected=item=>verification.forSource(item.id)?.connection==='connected';
const archiveStatus=item=>isConnected(item)?'편집기 연결 가능 · '+verificationSummary(verification.forSource(item.id)):'원본만 확보 · 조립 미지원 · '+verificationSummary(verification.forSource(item.id));
let archiveSelection=upstreamInventory[0]?.id;
function drawArchiveDetails(){
 const root=$('#archive-details');root.replaceChildren();const item=upstreamInventory.find(e=>e.id===archiveSelection);if(!item){root.textContent='검색 결과에서 원본을 선택하세요.';return;}
 const title=document.createElement('h3');title.textContent=item.name;const status=document.createElement('p');status.dataset.status=isConnected(item)?'connected':'source';status.textContent=archiveStatus(item);const description=document.createElement('p');description.textContent=item.description??'';const metadata=document.createElement('p');metadata.className='hint';metadata.textContent=`${categoryLabel(item.category)} · 원본 수명 ${item.duration??'미기재'}s · 반복 ${item.loop?'예':'아니요'} · ${item.sourcePath}`;
 const defaults=document.createElement('pre');defaults.textContent='원본 선언 기본값 (읽기 전용)\n'+JSON.stringify(item.defaults??{},null,2);root.append(title,status,description,metadata);drawVerification(root,verification.forSource(item.id));root.append(defaults);
 if(item.sourceUrl){const link=document.createElement('a');link.href=item.sourceUrl;link.textContent='GitHub 원본 보기';link.target='_blank';link.rel='noopener noreferrer';root.append(link);}
}
function drawArchive(){
 const query=$('#archive-search').value.trim().toLowerCase(),category=$('#archive-category').value,status=$('#archive-status').value,stage=$('#archive-verification').value;
 const matches=upstreamInventory.filter(e=>(category==='all'||e.category===category)&&(status==='all'||(status==='connected'?isConnected(e):!isConnected(e)))&&matchesVerification(verification.forSource(e.id),stage)&&[e.id,e.name,e.description,categoryLabel(e.category)].join(' ').toLowerCase().includes(query));
 const count=upstreamInventory.filter(isConnected).length;$('#archive-count').textContent=`${upstreamInventory.length}개 원본 확보 · ${count}개 편집기 연결 · ${upstreamInventory.length-count}개 원본만 확보 (조립 미지원)`;
 $('#verification-count').textContent=`자동검사 통과 ${verification.summary.autoPassed}개 · 이전 검사 기록 ${verification.summary.previouslyVerified}개 · 실패·보류 사유 ${verification.summary.failed}개 · 개별 동작 시각검수 대기 ${verification.summary.visualPending}개`;
 $('#archive-results').textContent=`${matches.length} / ${upstreamInventory.length}개 표시`;
 const list=$('#archive-list');list.replaceChildren();for(const item of matches)list.add(new Option(item.name+' · '+categoryLabel(item.category)+' · '+(isConnected(item)?'편집기 연결':'조립 미지원')+' · '+verificationSummary(verification.forSource(item.id)),item.id));
 if(!matches.some(e=>e.id===archiveSelection))archiveSelection=matches[0]?.id;list.value=archiveSelection??'';drawArchiveDetails();
}
$('#archive-category').add(new Option('전체 · All','all'));for(const id of [...new Set(upstreamInventory.map(e=>e.category))])$('#archive-category').add(new Option(categoryLabel(id)+' ('+upstreamInventory.filter(e=>e.category===id).length+')',id));$('#archive-category').value='all';
$('#archive-verification').onchange=drawArchive;$('#archive-category').onchange=drawArchive;$('#archive-search').oninput=drawArchive;$('#archive-status').onchange=drawArchive;$('#archive-list').onchange=()=>{archiveSelection=$('#archive-list').value;drawArchiveDetails();};drawArchive();
for(const term of catalog.unsupported){const p=document.createElement('p');p.textContent=term.label+' · 미구현: '+term.reason;$('#unsupported').append(p);}
async function render(){if(pending||!dirty)return;pending=true;dirty=false;const epoch=revision;try{const result=await renderer.renderScenario(compiled.recipe,compiled.scenario.id,time,{width:canvas.width,height:canvas.height,pass:'composite',background:'#090e18'});if(epoch!==revision)return;context.putImageData(new ImageData(result.rgba,result.width,result.height),0,0);const state=result.state;lastState=state;lastStats=result.stats;$('#scene-error').hidden=true;$('#scene-stats').textContent=`${state.bodies.length} 본체 · ${state.trails.length} 궤적 · ${state.impacts.length} 사건 효과 · ${result.stats.colorPixels??0} color pixels · ${result.stats.lightPixels??0} light pixels`;}catch(e){if(epoch===revision){playing=false;$('#scene-error').hidden=false;$('#scene-error').textContent='미리보기 중지: '+e.message;updateTransport();}}finally{pending=false;}}
function tick(now){const dt=last?Math.min((now-last)/1000,.1):0;last=now;if(playing){time=Math.min(compiled.scenario.duration,time+dt);dirty=true;if(time>=compiled.scenario.duration)playing=false;updateTransport();}render();requestAnimationFrame(tick);}
$('#document-name').onchange=()=>edit(next=>next.name=$('#document-name').value);
$('#document-save').onclick=()=>downloadBlob(new Blob([serializeGuidedDocument(doc)],{type:'application/json'}),doc.id+'.guided.json');
$('#document-open').onclick=()=>$('#document-file').click();
bindGuidedFileOpen({
 input:$('#document-file'), getRevision:()=>doc,
 onOpen(candidate,dropped){
  if(dropped&&!window.confirm('현재 구간 작업을 끌어놓은 파일로 바꿀까요?'))return;
  accept(candidate,{resetTime:true});notice('문서를 복원했습니다.');
 },
 onError:message=>notice('문서를 열지 않았습니다: '+message)
});
$('#document-reset').onclick=()=>{if(window.confirm('현재 조립을 기본 예제로 바꿀까요? 필요한 문서는 먼저 저장하세요.'))accept(createDefaultGuidedDocument(),{resetTime:true});};
$('#recipe-export').onclick=()=>downloadBlob(jsonBlob(compiled.recipe),doc.id+'.skill.json');$('#handoff-export').onclick=()=>downloadBlob(jsonBlob(compiled.handoff),doc.id+'.handoff.json');
$('#scenario-play').onclick=()=>{if(time>=compiled.scenario.duration)setTime(0);playing=!playing;dirty=true;updateTransport();};$('#scenario-restart').onclick=()=>{playing=false;setTime(0);};$('#scenario-step').onclick=()=>{playing=false;setTime(time+1/30);};$('#scenario-seek').oninput=()=>{playing=false;setTime(Number($('#scenario-seek').value));};
window.addEventListener('pagehide',event=>event.persisted?renderer.cancel():renderer.dispose());
Object.defineProperty(window,'vfxGuided',{value:Object.freeze({get document(){return clone(doc);},get recipe(){return clone(compiled.recipe);},get handoff(){return clone(compiled.handoff);},get state(){return clone(lastState);},get stats(){return clone(lastStats);},get time(){return time;},get playing(){return playing;}})});
drawAll();try{autosave.restore(text=>accept(parseGuidedDocument(text),{resetTime:true,persist:false}));}catch(e){notice('저장된 문서 복원 실패: '+e.message);}requestAnimationFrame(tick);
