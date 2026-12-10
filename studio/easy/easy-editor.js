import {bindSheetPreview} from '../export/sheet-preview.js';
import {buildCueReadyPackage} from '../export/cue-ready.js';
import {skeletonNode} from './skeleton-node.js';
import {buildStagePackage} from '../export/stage-package.js';
import {gamePackageFilename} from '../export/game-package-filename.js';
import {createNodeEditor} from './node-editor.js';
import {stageSources,stageSource,detachStageSource,pruneStageSources,stageProject} from '../../src/core/stage-sources.js';
import {readStageTransfer} from './stage-transfer.js';
import {components,matchesComponent,componentLabels,capabilityMessage,effectMetadata,effectSearchText,isStageRecommended,primaryKinds} from '../components/component-taxonomy.js';
import {catalog,guidedEffect,cueDurationLimit,createGuidedCue,createCatalogCueProject,parseGuidedDocument,serializeGuidedDocument,compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {bindGuidedFileOpen} from '../guided/open-guided-file.js';
import {STAGES,placeSource,applyStage,stageOf,createEasyDocument,addEffect,replaceEffect,cueStart,cueFocusTime,easyOptions,paletteOptions,previewEndTime} from './easy-model.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {downloadBlob} from '../export/download.js';
const $=s=>document.querySelector(s),clone=x=>structuredClone(x),KEY='pixel-vfx-studio.easy.v1',BACKUP=KEY+'.previous',LEGACY='pixel-vfx-studio.guided.v1';
let doc=createEasyDocument(),compiled=compileGuidedDocument(doc),selectedId=doc.cues[0].id,history=[],time=.3,playing=false,dirty=true,pending=false,revision=0,last=0,lastState=null,lastStats=null,noticeTimer,lastEdit='',lastEditAt=0,restoredText=null;
const renderer=createRenderClient(),candidateRenderer=createRenderClient(),canvas=$('#easy-canvas'),ctx=canvas.getContext('2d');
let exportWorker=null;
let pickerMode=null,candidateId=null,candidateProject=null,candidateTime=0,candidatePending=false,candidateRevision=0,candidateReady=false,lastCandidate=0;
const graph=createNodeEditor();
const effectById=id=>guidedEffect(doc,id);
const titleOf=e=>e.id==='pixelfx-fireball'?'파이어볼':e.id==='flash'?'섬광':e.id==='embers'?'불티':e.id==='smoke'?'연기':e.label.replace(/^pixelfx · /,'');
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function button(text,fn,cls){const b=el('button',text,cls);b.onclick=fn;return b;}
function thumb(effect){if(effect.sourceKind)return el('span','✦','particle-thumb');const img=el('img');img.src=new URL('../thumbnails/'+effect.id+'.png',import.meta.url).href;img.alt='';img.loading='lazy';return img;}
function notice(message){clearTimeout(noticeTimer);$('#notice').textContent=message;$('#notice').hidden=false;noticeTimer=setTimeout(()=>$('#notice').hidden=true,6000);}
function persist(candidate){
 if(localStorage.getItem(KEY)!==restoredText)throw Error('다른 탭에서 작업이 바뀌었습니다. 작업 저장으로 현재 편집본을 보관하세요.');
 const text=serializeGuidedDocument(candidate);
 localStorage.setItem(KEY,text);restoredText=text;
}
function saveLocal(){
 try{persist(doc);$('#save-status').textContent='자동 저장됨';}
 catch(error){$('#save-status').textContent='자동 저장 불가 · 작업 저장을 눌러 주세요';notice(error.message);}
}
function backup(){try{localStorage.setItem(BACKUP,serializeGuidedDocument(doc));$('#restore-backup').hidden=false;}catch{notice('이전 작업 복구본 저장에 실패했습니다. 작업 저장으로 파일을 먼저 보관해 주세요.');return false;}return true;}
function selected(){return doc.cues.find(c=>c.id===selectedId);}
function commit(candidate,{focusId=selectedId,message='',redraw=true,record=true,coalesce='',persistFirst=false}={}){
 const next=compileGuidedDocument(candidate);
 if(persistFirst)persist(candidate);
 if(record){
  const now=performance.now();
  if(!coalesce||coalesce!==lastEdit||now-lastEditAt>700)history.push(clone(doc));
  if(history.length>50)history.shift();
  lastEdit=coalesce;lastEditAt=now;
 }else{lastEdit='';lastEditAt=0;}
 doc=clone(candidate);compiled=next;
 selectedId=doc.cues.some(c=>c.id===focusId)?focusId:doc.cues[0]?.id;
 revision++;dirty=true;lastState=null;lastStats=null;playing=false;
 focusSelected();
 if(redraw){drawComposition();drawInspector();}
 else $('#stage-list .cue[aria-pressed="true"] small').textContent=cueSummary(selected());
 sync();
 if(persistFirst)$('#save-status').textContent='자동 저장됨';else saveLocal();
 if(message)notice(message);
}
function edit(fn,opts={}){try{const next=clone(doc);fn(next);commit(next,opts);return true;}catch(e){notice('변경하지 않았습니다: '+e.message);drawInspector();return false;}}
function sync(){
 const p=compiled.handoff.preview;
 if(canvas.width!==p.width)canvas.width=p.width;
 if(canvas.height!==p.height)canvas.height=p.height;
 canvas.style.aspectRatio=p.width+'/'+p.height;
 $('#document-name').value=doc.name;$('#undo').disabled=!history.length;
 $('#cue-count').textContent=doc.cues.length+'개';$('#focus-preview').disabled=!selected();updateTransport();
}
function previewDuration(){return previewEndTime(doc,compiled.scenario);}
function updateTransport(){$('#play').textContent=playing?'Ⅱ 일시정지':'▶ 전체 재생';$('#seek').max=previewDuration();$('#seek').value=time;$('#time').textContent=time.toFixed(2)+' / '+previewDuration().toFixed(2)+'초';}
function focusSelected(){
 const cue=selected(),scenario=compiled.scenario,focus=cue?cueFocusTime(cue,scenario):null;
 playing=false;time=focus===null?0:Math.min(focus,previewDuration());
 let message;
 if(!cue)message='효과를 추가하면 이곳에서 바로 볼 수 있어요.';
 else if(!cue.enabled)message='꺼진 효과입니다. 켜기를 선택해 주세요.';
 else if(focus!==null)message=titleOf(effectById(cue.effect))+' 수정 내용 · '+time.toFixed(2)+'초에서 확인 중';
 else if(cue.attachment==='follow'&&Number.isFinite(cueStart(cue,scenario))){
  message=cue.trigger==='contact'&&cue.delay===0?'현재 테스트 경로에서는 접촉과 동시에 대상이 종료되어 따라가기 효과가 표시되지 않습니다.':'현재 테스트 경로에서는 따라가기 효과가 시작될 때 대상이 이미 종료되어 있습니다.';
 }else message='이 고급 타이밍은 현재 테스트 경로에서 발생하지 않습니다. 사건·지연을 확인해 주세요.';
 $('#preview-message').textContent=message;$('#preview-mode').textContent='완성 미리보기';
 revision++;dirty=true;updateTransport();
}
function cueSummary(cue){
 return (cue.enabled?'켜짐':'꺼짐')+' · '+cue.duration+'초'+(cue.delay?' · '+cue.delay+'초 뒤 시작':'');
}
function drawComposition(){const root=$('#stage-list');root.replaceChildren();for(const s of [...STAGES,{id:'custom',label:'고급 타이밍',hint:'기존 사건·위치 설정을 그대로 보존'}]){const cues=doc.cues.filter(c=>stageOf(c)===s.id);if(s.id==='custom'&&!cues.length)continue;const section=el('div',undefined,'stage');section.dataset.stage=s.id;const heading=el('h3');heading.append(el('span',s.id==='custom'?'!':String(STAGES.indexOf(s)+1),'stage-number'),el('span',s.label));section.append(heading,el('p',s.hint,'stage-hint'));for(const c of cues){const e=effectById(c.effect);const b=button('',()=>{selectedId=c.id;drawComposition();drawInspector();focusSelected();});b.className='cue'+(!c.enabled?' disabled':'');b.dataset.cueId=c.id;b.setAttribute('aria-pressed',String(selectedId===c.id));b.setAttribute('aria-label',titleOf(e)+' 수정');const text=el('span');text.append(el('strong',titleOf(e)),el('small',cueSummary(c)));b.append(thumb(e),text);section.append(b);}if(s.id!=='custom'){const add=button('＋ 효과 추가',()=>openPicker({type:'add',stage:s.id}),'add');add.disabled=doc.cues.length>=16;add.setAttribute('aria-label',s.label+' 효과 추가');section.append(add);}else section.append(el('p','구간 선택을 직접 바꾸기 전에는 원래 설정을 변경하지 않습니다.','warning'));root.append(section);}}
function slider(root,cue,option,label){const wrap=el('div',undefined,'option'),line=el('label',label),value=el('output',String(cue.options[option.key])+(option.unit?' '+option.unit:'')),input=el('input');input.type='range';input.min=option.min;input.max=option.max;input.step=option.step??1;input.value=cue.options[option.key];input.setAttribute('aria-label',label);input.dataset.optionKey=option.key;line.append(value);input.oninput=()=>{const n=Number(input.value);value.textContent=n+(option.unit?' '+option.unit:'');edit(d=>d.cues.find(c=>c.id===cue.id).options[option.key]=n,{redraw:false,coalesce:cue.id+option.key});};wrap.append(line,input);root.append(wrap);}
const simpleLabels={studioScale:'크기',radius:'본체 크기',size:'입자 크기',studioGlow:'빛 강도',glow:'빛 강도',studioOpacity:'선명도',opacity:'선명도'};
function paletteControl(root,cue,option){const wrap=el('div',undefined,'option');wrap.append(el('label',option.key==='palette'?'색상':option.label));if(option.type==='select'){const select=el('select');for(const value of option.values)select.add(new Option(({fire:'불꽃색',ice:'얼음색',violet:'보라색'})[value]??value,value));select.value=cue.options[option.key];select.setAttribute('aria-label','색상');select.onchange=()=>edit(d=>d.cues.find(c=>c.id===cue.id).options[option.key]=select.value);wrap.append(select);}else if(option.type==='palette'){const presets=el('div',undefined,'palette-presets');const presetColors={fire:['#4a1712','#ff650d','#fff3a6'],ice:['#121e4a','#18c9f4','#e5ffff'],violet:['#29124a','#d127ed','#ffe8ff']};for(const [key,label]of [['fire','불꽃색'],['ice','얼음색'],['violet','보라색']])presets.append(button(label,()=>edit(d=>{const c=d.cues.find(c=>c.id===cue.id),colors=presetColors[key],length=c.options[option.key].length;c.options[option.key]=Array.from({length},(_,i)=>{const t=i/(length-1)*2,a=Math.min(1,Math.floor(t)),u=t-a;return '#'+[1,3,5].map(p=>Math.round(parseInt(colors[a].slice(p,p+2),16)*(1-u)+parseInt(colors[a+1].slice(p,p+2),16)*u).toString(16).padStart(2,'0')).join('');});})));wrap.append(presets);const chips=el('div',undefined,'color-chips');cue.options[option.key].forEach((color,i)=>{const input=el('input');input.type='color';input.value=color;input.setAttribute('aria-label',option.label+' '+(i+1));input.oninput=()=>edit(d=>d.cues.find(c=>c.id===cue.id).options[option.key][i]=input.value,{redraw:false,coalesce:cue.id+option.key+i});chips.append(input);});wrap.append(chips);}else{const input=el('input');input.type='color';input.value=cue.options[option.key];input.setAttribute('aria-label',option.label);input.oninput=()=>edit(d=>d.cues.find(c=>c.id===cue.id).options[option.key]=input.value,{redraw:false,coalesce:cue.id+option.key});wrap.append(input);}root.append(wrap);}
function advancedInput(root,label,value,spec,onchange){
 const wrap=el('label',label),input=el(spec.type==='select'?'select':'input');
 if(spec.type==='select'){
  for(const v of spec.values)input.add(new Option(Array.isArray(v)?v[1]:v,Array.isArray(v)?v[0]:v));
 }else{
  input.type=spec.type==='palette'?'text':spec.type==='boolean'?'checkbox':spec.type??'number';
  for(const k of ['min','max','step'])if(spec[k]!==undefined)input[k]=spec[k];
 }
 if(spec.type==='boolean')input.checked=value;else input.value=spec.type==='palette'?value.join(', '):value;
 input.setAttribute('aria-label',label);
 input.onchange=()=>{
  if(input.type==='number'&&!input.value.trim()){input.value=value;return;}
  const next=spec.type==='boolean'?input.checked:spec.type==='palette'?input.value.split(',').map(s=>s.trim()):input.type==='number'?Number(input.value):input.value;
  if(next!==value&&onchange(next))value=next;
 };
 wrap.append(input);root.append(wrap);
}
function drawInspector(){
 $('#export-selected-particle').hidden=!selected();
 $('#selected-export-info').hidden=!selected();
 const root=$('#inspector'),cue=selected();
 const expanded=root.dataset.cueId===cue?.id && root.querySelector('.advanced')?.open;
 root.dataset.cueId=cue?.id??'';root.replaceChildren();
 if(!cue){root.append(el('p','「＋ 효과 추가」에서 시작하세요.','empty'));return;}const effect=effectById(cue.effect),head=el('div',undefined,'selected-title'),text=el('div');text.append(el('h3',titleOf(effect)),el('p','이 효과 하나만 수정합니다'));head.append(thumb(effect),text);root.append(head);
 const actions=el('div',undefined,'inspector-actions');
 const nodes=button('노드로 편집',openNodes);nodes.id='edit-nodes';actions.append(nodes);
 actions.append(button('다른 효과로 교체',()=>openPicker({type:'replace',cueId:cue.id})),button(cue.enabled?'켜짐 ✓':'꺼짐',()=>edit(d=>d.cues.find(c=>c.id===cue.id).enabled=!cue.enabled)));root.append(actions);
 const stage=el('div',undefined,'option'),stageLabel=el('label','언제 보일까요?'),select=el('select');select.setAttribute('aria-label','효과 구간');if(stageOf(cue)==='custom')select.add(new Option('고급 타이밍 유지','custom'));for(const s of STAGES)select.add(new Option(s.label,s.id));select.value=stageOf(cue);select.onchange=()=>{if(select.value!=='custom')edit(d=>applyStage(d.cues.find(c=>c.id===cue.id),select.value),{message:'구간의 시작 사건과 위치를 함께 바꿨어요.'});};stage.append(stageLabel,select);if(stageOf(cue)!=='custom')stage.append(el('p',STAGES.find(s=>s.id===stageOf(cue)).hint,'subtle'));root.append(stage);
 const simple=easyOptions(effect);for(const option of simple)slider(root,cue,option,simpleLabels[option.key]??option.label);const palettes=paletteOptions(effect);if(palettes[0])paletteControl(root,cue,palettes[0]);if(!effect.sourceKind&&!palettes.length)root.append(el('p','이 효과에는 바꿀 수 있는 색상 옵션이 없습니다.','subtle'));
 const advanced=el('details',undefined,'advanced');advanced.open=!!expanded;advanced.append(el('summary','고급 설정 · 시간 / 위치 / 원본 옵션'));const set=(k,v)=>edit(d=>d.cues.find(c=>c.id===cue.id)[k]=v,{redraw:false});for(const [k,label,min,max,step]of [['delay','시작을 늦추기 (초)',0,3,.01],['duration','보이는 시간 (초)',effect.minDuration??.05,cueDurationLimit(effect),effect.sourceKind==='skeleton'?'any':.01],['offsetX','가로 위치',-128,128,1],['offsetY','세로 위치',-128,128,1]])advancedInput(advanced,label,cue[k],{min,max,step},v=>set(k,v));
 const handled=new Set([...simple,...palettes.slice(0,1)].map(o=>o.key));for(const o of effect.options.filter(o=>!handled.has(o.key)))advancedInput(advanced,o.label,cue.options[o.key],o,v=>edit(d=>d.cues.find(c=>c.id===cue.id).options[o.key]=v,{redraw:false}));
 advanced.append(el('p','현재 사건: '+cue.trigger+' / 위치: '+cue.attachment+(cue.reason?' / 종료 이유: '+cue.reason:'')+'. 고급 조립 편집기에서 사건을 세밀하게 편집할 수 있습니다.'));
 advanced.append(el('p','크기·시간의 극단적인 조합은 효과를 자를 수 있습니다. 원본 자체의 여러 동작을 구간별로 분리하는 기능은 아닙니다.'));
 if(effect.unsupportedOptions?.length)advanced.append(el('p','미지원 원본 옵션: '+effect.unsupportedOptions.map(o=>typeof o==='string'?o:o.key+' ('+o.reason+')').join(' · ')));
 const reset=button('이 효과 옵션을 기본값으로',()=>edit(d=>d.cues.find(c=>c.id===cue.id).options=clone(createGuidedCue(cue.effect,cue.id).options)), '');reset.style.marginTop='14px';if(!effect.sourceKind)advanced.append(reset);root.append(advanced);
 const remove=button('효과 삭제',()=>edit(d=>{d.cues=d.cues.filter(c=>c.id!==cue.id);pruneStageSources(d);},{message:'효과를 삭제했어요. 실행 취소로 되돌릴 수 있습니다.'}),'danger');remove.style.marginTop='20px';root.append(remove);
}
function openNodes(){
 const cue=selected();
 const source=stageSource(doc,cue.effect),effect=effectById(cue.effect);
 const original=doc;
 playing=false;updateTransport();
 const rig=effect.sourceKind==='skeleton'?skeletonNode(source.document,cue):null;
 graph.open({particle:effect.particle,value:rig?.value??source?.document??cue,name:titleOf(effect),options:rig?.options??effect.options,
  uses:source?doc.cues.filter(c=>c.effect===source.id).length:1,
  build:rig?.build??(draft=>createCatalogCueProject(draft,original.seed)),
  apply(draft,local){
   if(doc!==original)throw Error('작업이 변경되었습니다. 노드 창을 다시 여세요.');
   const next=clone(doc);
   let copied=false;
   if(source){
    if(!rig||Object.keys(draft.options).some(key=>draft.options[key]!==rig.value.options[key])){
     const dest=local?detachStageSource(next,cue.id):stageSource(next,cue.effect);
     dest.document=rig?rig.materialize(draft):clone(draft);
     copied=dest.id!==source.id;
    }
    if(rig)next.cues.find(c=>c.id===cue.id).enabled=draft.enabled;
   }else{
    const target=next.cues.find(c=>c.id===cue.id);
    target.options=clone(draft.options);target.enabled=draft.enabled;
   }
   commit(next,{focusId:cue.id,message:copied?'이 구간용 복제본에 적용했습니다.':'노드 변경을 적용했습니다.'});
  }
 });
}
function clearCandidate(){
 candidateRevision++;candidateId=null;candidateProject=null;candidateReady=false;
 candidateRenderer.cancel();
 $('#confirm-pick').disabled=true;$('#confirm-pick').textContent='선택 적용';
 $('#candidate-name').textContent='효과를 골라 보세요';$('#candidate-description').textContent='';$('#candidate-status').textContent='';
 const preview=$('#candidate-canvas');preview.getContext('2d').clearRect(0,0,preview.width,preview.height);
}
function openPicker(mode){
 playing=false;updateTransport();pickerMode=mode;clearCandidate();
 const stage=STAGES.find(s=>s.id===mode.stage);
 $('#picker-title').textContent=mode.type==='add'?stage.label+' · 효과 추가':'선택한 효과 하나 교체';
 $('#picker-explanation').textContent=mode.type==='add'?'미리 본 뒤 추가하세요. 이미 들어간 효과는 유지됩니다.':'시간·구간·위치는 유지하고, 선택한 효과와 옵션만 바꿉니다. 다른 효과는 그대로 둡니다.';
 $('#effect-search').value='';$('#effect-category').value='all';$('#effect-scope').value=pickerStage()==='custom'?'all':'recommended';
 drawCatalog();$('#picker').showModal();
}
function closePicker(){$('#picker').close();pickerMode=null;clearCandidate();}
function pickerStage(){return pickerMode?.stage??stageOf(doc.cues.find(c=>c.id===pickerMode?.cueId)??{});}
function drawCatalog(){
 const q=$('#effect-search').value.toLowerCase().trim(),cat=$('#effect-category').value,kind=$('#effect-kind').value,component=$('#effect-component').value,stage=pickerStage(),scope=$('#effect-scope').value;
 const stageLabel=STAGES.find(s=>s.id===stage)?.label??'고급 타이밍';
 $('#component-hint').textContent=capabilityMessage(component)+' 포함 요소를 골라도 해당 요소만 추출하지 않고 효과 전체를 추가합니다. 구간 추천은 사용 제안이며 자동 분해·충돌 보장이 아닙니다.';
 const mine=$('#particle-picks');mine.replaceChildren();
 function matchesFilters(effect){
  return matchesComponent(effect,component)
   &&(kind==='all'||effectMetadata(effect).primaryKind===kind)
   &&(cat==='all'||(effect.category??'studio')===cat)
   &&(effectSearchText(effect)+' '+titleOf(effect)).toLowerCase().includes(q);
 }
 const sources=stageSources(doc).map(source=>effectById(source.id)).filter(matchesFilters);
 const effects=catalog.effects.filter(e=>matchesFilters(e)&&(scope==='all'||isStageRecommended(e,stage)));
 if(candidateId&&!sources.some(e=>e.id===candidateId)&&!effects.some(e=>e.id===candidateId))clearCandidate();
 mine.hidden=!sources.length;
 if(sources.length){
  mine.append(el('h3','내 효과'));
  for(const source of sources){
   const pick=button(titleOf(source),()=>selectCandidate(source.id));
   pick.setAttribute('aria-pressed',String(candidateId===source.id));mine.append(pick);
  }
 }
 effects.sort((a,b)=>Number(isStageRecommended(b,stage))-Number(isStageRecommended(a,stage)));
 $('#effect-results').textContent=(sources.length?'내 효과 '+sources.length+'개 · 기본 목록 ':'')+'현재 '+effects.length+'개 / 전체 '+catalog.effects.length+'개 · '+(scope==='recommended'?stageLabel+' 추천':'모든 구간')+' · 카드를 눌러 미리보기';
 const root=$('#effect-grid');root.replaceChildren();
 for(const e of effects){const m=effectMetadata(e),b=button('',()=>selectCandidate(e.id),'effect-card');b.dataset.effect=e.id;b.setAttribute('aria-pressed',String(candidateId===e.id));b.setAttribute('aria-label',titleOf(e)+' 미리보기');b.append(thumb(e),el('strong',titleOf(e)),el('small','주요 종류: '+m.primaryLabel),el('small','포함: '+componentLabels(e)),el('small','효과 전체 추가 · 부품 분리 아님'));if(isStageRecommended(e,stage))b.append(el('small',stageLabel+' 추천','used'));const count=doc.cues.filter(c=>c.effect===e.id).length;b.append(el('small',count?'내 작업에 '+count+'개 있음':(e.upstream?'pixelfx 원본':'Studio 프리셋'),count?'used':''));root.append(b);}
 if(!effects.length&&!sources.length){root.append(el('p','현재 조건에 맞는 효과가 없어요. 구간·포함 요소·속성 조건을 초기화하거나 검색어를 바꿔 보세요.','empty'));root.append(button('필터 초기화 · 전체 보기',()=>{$('#effect-search').value='';$('#effect-category').value='all';$('#effect-component').value='all';$('#effect-kind').value='all';$('#effect-scope').value='all';drawCatalog();}));}
}
function selectCandidate(id){
 candidateId=id;candidateReady=false;candidateRevision++;candidateTime=0;lastCandidate=0;
 const e=effectById(id);
 candidateProject=e.sourceKind?stageProject(stageSource(doc,id)):createCatalogCueProject(createGuidedCue(id),doc.seed);
 $('#candidate-name').textContent=titleOf(e);
 $('#candidate-description').textContent=e.description+' / 구성: '+(e.particle?'파티클':componentLabels(e))+' / 이 효과 전체가 추가됩니다. 포함 요소를 따로 분리하지 않습니다.';
 $('#candidate-status').textContent='미리보기 불러오는 중…';$('#confirm-pick').disabled=true;
 $('#confirm-pick').textContent=pickerMode.type==='add'?STAGES.find(s=>s.id===pickerMode.stage).label+'에 추가':'이 효과로 교체';
 drawCatalog();
}
$('#confirm-pick').onclick=()=>{if(!candidateReady||!candidateId||!pickerMode)return;try{const result=pickerMode.type==='add'?addEffect(doc,candidateId,pickerMode.stage):replaceEffect(doc,pickerMode.cueId,candidateId);const label=pickerMode.type==='add'?'효과를 추가했어요.':'선택 효과를 교체했어요.';commit(result.document,{focusId:result.cueId,message:label});closePicker();}catch(e){notice(e.message);}};
$('#close-picker').onclick=closePicker;$('#cancel-pick').onclick=closePicker;$('#picker').addEventListener('cancel',e=>{e.preventDefault();closePicker();});$('#picker').addEventListener('click',e=>{if(e.target===$('#picker')){const r=$('#picker').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePicker();}});
$('#effect-kind').add(new Option('주요 종류 · 전체','all'));for(const [id,label]of Object.entries(primaryKinds))if(catalog.effects.some(e=>effectMetadata(e).primaryKind===id))$('#effect-kind').add(new Option(label,id));$('#effect-kind').value='all';$('#effect-kind').onchange=drawCatalog;
const pickerComponents=components.filter(c=>['body','particle','trail','light'].includes(c.id));
$('#effect-component').add(new Option('포함 요소 · 전체','all'));for(const c of pickerComponents)$('#effect-component').add(new Option(c.label,c.id));
const initialComponent=new URLSearchParams(globalThis.location?.search??'').get('component');
$('#effect-component').value=pickerComponents.some(c=>c.id===initialComponent)?initialComponent:'all';
$('#effect-component').onchange=drawCatalog;
$('#effect-category').add(new Option('속성·테마 · 전체','all'));for(const c of catalog.categories)if(catalog.effects.some(e=>(e.category??'studio')===c.id))$('#effect-category').add(new Option(c.label,c.id));
$('#effect-category').value='all';$('#effect-category').onchange=drawCatalog;
$('#effect-scope').onchange=drawCatalog;$('#effect-search').oninput=drawCatalog;
async function render(){if(pending||!dirty)return;pending=true;dirty=false;const epoch=revision;try{const result=await renderer.renderScenario(compiled.recipe,compiled.scenario.id,time,{width:canvas.width,height:canvas.height,pass:'composite',background:$('#background').value});if(epoch!==revision){dirty=true;return;}ctx.putImageData(new ImageData(result.rgba,result.width,result.height),0,0);lastState=result.state;lastStats=result.stats;$('#scene-error').hidden=true;$('#scene-stats').textContent=doc.cues.filter(c=>c.enabled).length+'개 효과 켜짐'+(result.stats.colorPixels?'':' · 현재 시간에는 보이는 효과 없음');}catch(e){if(epoch===revision){playing=false;$('#scene-error').hidden=false;$('#scene-error').textContent='미리보기를 멈췄어요: '+e.message+' 선택 효과 구간 보기로 다시 시도하세요.';updateTransport();}}finally{pending=false;}}
async function renderCandidate(now){if(!pickerMode||!candidateProject||candidatePending)return;if(lastCandidate&&now-lastCandidate<65)return;lastCandidate=now;candidatePending=true;const epoch=candidateRevision;try{const r=await candidateRenderer.render(candidateProject,candidateTime,{pass:'composite',background:'#101722'});if(epoch!==candidateRevision)return;const c=$('#candidate-canvas'),cx=c.getContext('2d'),tmp=document.createElement('canvas');tmp.width=r.width;tmp.height=r.height;tmp.getContext('2d').putImageData(new ImageData(r.rgba,r.width,r.height),0,0);cx.fillStyle='#101722';cx.fillRect(0,0,256,256);cx.imageSmoothingEnabled=false;const scale=Math.min(256/r.width,256/r.height);cx.drawImage(tmp,(256-r.width*scale)/2,(256-r.height*scale)/2,r.width*scale,r.height*scale);candidateTime=(candidateTime+.07)%(candidateProject.duration+.35);candidateReady=true;$('#confirm-pick').disabled=false;$('#candidate-status').textContent='원본 단독 미리보기 · 적용 전';}catch(e){if(epoch===candidateRevision){candidateReady=false;candidateProject=null;$('#confirm-pick').disabled=true;$('#candidate-status').textContent='이 효과 미리보기 실패: '+e.message;}}finally{candidatePending=false;}}
function tick(now){graph.render();const dt=last?Math.min((now-last)/1000,.08):0;last=now;if(playing&&!pickerMode){time+=dt;if(time>=previewDuration()){if($('#loop').checked)time=0;else{time=previewDuration();playing=false;}}dirty=true;updateTransport();}render();renderCandidate(now);requestAnimationFrame(tick);}
$('#play').onclick=()=>{if(!playing){time=0;revision++;dirty=true;$('#preview-message').textContent='전체 구성을 처음부터 재생합니다. 효과를 선택하거나 수정하면 해당 구간을 바로 보여 줍니다.';}playing=!playing;updateTransport();};$('#focus-preview').onclick=()=>focusSelected();$('#seek').oninput=()=>{time=Math.min(previewDuration(),Math.max(0,Number($('#seek').value)));playing=false;revision++;dirty=true;$('#preview-message').textContent='시간을 직접 확인 중 · '+time.toFixed(2)+'초';updateTransport();};$('#background').onchange=()=>{revision++;dirty=true;};
$('#undo').onclick=()=>{if(!history.length)return;const previous=history.pop();commit(previous,{record:false,message:'바로 전 변경을 되돌렸어요.'});};document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)&&!pickerMode&&!graph.openNow){e.preventDefault();$('#undo').click();}});
$('#document-name').onchange=()=>edit(d=>d.name=$('#document-name').value);$('#save-document').onclick=()=>downloadBlob(new Blob([serializeGuidedDocument(doc)],{type:'application/json'}),doc.id+'.guided.json');$('#open-document').onclick=()=>$('#document-file').click();
bindGuidedFileOpen({
 input:$('#document-file'), getRevision:()=>doc,
 onOpen(candidate){
  if(pickerMode||graph.openNow)throw Error('효과 선택이나 노드 편집 창을 닫은 뒤 작업 파일을 열어 주세요.');
  compileGuidedDocument(candidate);
  if(!window.confirm('현재 작업을 가져온 파일로 바꿀까요? 현재 내용은 실행 취소와 이전 작업 복구에 보관합니다.')||!backup())return;
  commit(candidate,{focusId:candidate.cues[0]?.id,message:'작업을 열었어요. 기존 사건·옵션 값은 그대로 보존했습니다.'});
 },
 onError:message=>notice('파일을 열지 않았습니다: '+message)
});
$('#new-document').onclick=()=>{if(!window.confirm('새 파이어볼로 시작할까요? 현재 작업은 실행 취소와 이전 작업 복구에 보관합니다.'))return;if(backup())commit(createEasyDocument(),{focusId:'fireball-1',message:'파이어볼 하나로 시작합니다.'});};
$('#restore-backup').onclick=()=>{try{const previous=parseGuidedDocument(localStorage.getItem(BACKUP));if(window.confirm('보관된 이전 작업으로 돌아갈까요? 지금 작업은 실행 취소로 되돌릴 수 있어요.'))commit(previous,{focusId:previous.cues[0]?.id,message:'이전 작업을 복구했어요.'});}catch(e){notice('복구할 수 없습니다: '+e.message);}};
$('#load-legacy').onclick=()=>{try{const previous=parseGuidedDocument(localStorage.getItem(LEGACY));if(window.confirm('같은 브라우저의 v0.9 작업을 복사해 가져올까요? v0.9에 저장된 원본은 바꾸지 않습니다.')){if(backup())commit(previous,{focusId:previous.cues[0]?.id,message:'기존 작업을 복사해 가져왔어요. v0.9 원본 저장은 그대로입니다.'});}}catch(e){notice('가져오지 않았습니다: '+e.message);}};
const showExportedSheet=bindSheetPreview(document.querySelector('#sheet-result'));
$('#export-selected-particle').onclick=async()=>{
 const cue=selected();
 if(!cue||exportWorker)return;
 const button=$('#export-selected-particle'),client=createRenderClient({atlasTimeoutMs:120000});
 exportWorker=client;button.disabled=true;button.textContent='스프라이트 시트 생성 중…';
 try{
  const result=await buildCueReadyPackage(doc,cue.id,client.atlasPng,{includePreview:true});
  downloadBlob(result.blob,result.filename);
  showExportedSheet(result.preview,result.filename);
  const sampling=result.fps!==result.sourceFps?' 시트 크기에 맞춰 '+result.sourceFps+' → '+result.fps+' fps로 저장했습니다.':'';
  notice(result.filename+' 다운로드를 시작했습니다.'+sampling);
 }catch(error){notice('효과 내보내기 실패: '+error.message);}
 finally{client.dispose();exportWorker=null;button.disabled=false;button.textContent='선택 효과 게임용 ZIP 저장';}
};
$('#export-package').onclick=async()=>{
 try{
  const snapshot=clone(doc);
  downloadBlob(await buildStagePackage(snapshot),gamePackageFilename(snapshot));
  notice('게임 적용 준비 ZIP을 저장했습니다.');
 }catch(error){notice('내보내기 실패: '+error.message);}
};
window.addEventListener('pagehide',event=>{exportWorker?.cancel();graph.dispose();if(event.persisted){renderer.cancel();candidateRenderer.cancel();}else{renderer.dispose();candidateRenderer.dispose();}});
Object.defineProperty(window,'vfxEasy',{value:Object.freeze({get document(){return clone(doc)},get recipe(){return clone(compiled.recipe)},get handoff(){return clone(compiled.handoff)},get state(){return clone(lastState)},get stats(){return clone(lastStats)},get time(){return time},get playing(){return playing},get selectedId(){return selectedId},get picker(){return pickerMode?{...pickerMode,candidateId,ready:candidateReady}:null},get historyLength(){return history.length}})});
let restoreFailed=false;
try{restoredText=localStorage.getItem(KEY);if(restoredText){const saved=parseGuidedDocument(restoredText);compiled=compileGuidedDocument(saved);doc=saved;selectedId=doc.cues[0]?.id;$('#save-status').textContent='이전 작업 복원됨';}$('#restore-backup').hidden=!localStorage.getItem(BACKUP);$('#load-legacy').hidden=!localStorage.getItem(LEGACY);}catch(e){restoreFailed=true;notice('저장된 작업을 복원하지 못했습니다. 기존 저장값은 덮어쓰지 않았습니다: '+e.message);}
const query=new URLSearchParams(globalThis.location?.search??'');
const transferToken=query.get('source')??query.get('particle');
if(transferToken&&!restoreFailed){
 try{
  const transfer=readStageTransfer(sessionStorage,transferToken);
  if(transfer){
   const cueId='cue-'+transferToken;
   if(!doc.cues.some(c=>c.id===cueId)){
    const added=placeSource(doc,transfer.document,transfer.stage,cueId);
    // Keep the transfer available until the updated composition is saved.
    commit(added.document,{focusId:added.cueId,persistFirst:true,message:'현재 효과를 선택한 구간에 추가했습니다.'});
   }else selectedId=cueId;
   transfer.clear();
  }
  const url=new URL(window.location.href);url.searchParams.delete('particle');url.searchParams.delete('source');
  window.history.replaceState(window.history.state,'',url);
 }catch(error){notice('효과를 배치하지 못했습니다. '+error.message);}
}
drawComposition();drawInspector();sync();focusSelected();requestAnimationFrame(tick);
