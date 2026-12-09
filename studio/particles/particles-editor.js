import {prepareStageTransfer} from '../easy/stage-transfer.js';
import {PARTICLE_STAGES} from '../../src/core/particle-recipe.js';
import {readParticleFile} from './particles-import.js';
import {particleKinds,particleSourceCategories,particleKindLabels,particleCategoryLabels,queryParticleCatalog} from './particles-catalog.js';
import {particleCompositionExamples,createParticleComposition} from '../../src/effects/particle-compositions.js';
import {particleCatalog,particleOptionSpecs,particleProjectOptionSpecs,particleFileStem,createParticleLabEmitter,createParticleLabDocument,createParticleLabProject,createParticleLabPreview,PARTICLE_BUNDLE_SCHEMA,serializeParticleLabDocument,parseParticleLabDocument} from '../../src/effects/particle-lab.js';
import {PARTICLE_STORAGE_KEY,MATERIAL_STORAGE_PREFIX,presetById,uniqueEmitterId,instantiateEmitter,addEmitter,replaceEmitter,saveParticleMaterial,loadParticleMaterials,BUNDLE_STORAGE_PREFIX,saveParticleBundle,addParticleBundle,loadParticleBundles,tintParticleGroup,removeEmitterFromDocument,createStarterDocument,optionGroup} from './particles-model.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {downloadBlob,pngBlob,zipBlob} from '../export/download.js';
import {buildExportPackage} from '../export/export-package.js';
import {buildParticleReadyPackage} from '../export/particle-ready.js';
const $=s=>document.querySelector(s),clone=structuredClone;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,fn,cls)=>{const n=el('button',text,cls);n.type='button';n.onclick=fn;return n;};
let doc=createStarterDocument(),project,selectedId=doc.emitters[0]?.id,history=[],future=[],time=.6,playing=true,dirty=true,pending=false,revision=0,last=0,lastRender=0,lastEdit='',lastEditAt=0,noticeTimer,saveTimer;
let viewRevision=0,changingView=false;
let bundleSelection=null,candidateActionError='';
let candidateComparison=null,candidateCompareError='',candidatePlaying=true;
let candidateMaterial=null,candidateProject=null,candidateTime=.3,candidatePending=false,candidateEpoch=0,candidateLast=0,candidateReady=false,exportClient=null,exportCancelled=false;
const renderer=createRenderClient({timeoutMs:5000}),candidateRenderer=createRenderClient({timeoutMs:5000}),thumbRenderer=createRenderClient({timeoutMs:5000}),canvas=$('#particle-canvas'),ctx=canvas.getContext('2d'),thumbCache=new Map(),thumbQueue=[];let thumbBusy=false;
function notice(message){clearTimeout(noticeTimer);$('#notice').textContent=message;$('#notice').hidden=false;noticeTimer=setTimeout(()=>$('#notice').hidden=true,6500);}
const selected=()=>doc.emitters.find(e=>e.id===selectedId);
const emitterLabel=emitter=>emitter.name??presetById(emitter.preset).label;
function saveLocal(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{localStorage.setItem(PARTICLE_STORAGE_KEY,serializeParticleLabDocument(doc));$('#save-status').textContent='자동 저장됨';}catch{$('#save-status').textContent='저장 공간 부족 · 파일로 저장해 주세요';}},250);}
function commit(next,{focusId=selectedId,record=true,redraw=true,coalesce='',resetSelection=false,viewOnly=false}={}){
 const compiled=createParticleLabPreview(next);
 if(record){
  const now=performance.now();
  if(!coalesce||lastEdit!==coalesce||now-lastEditAt>800)history.push(clone(doc));
  history=history.slice(-60);future=[];lastEdit=coalesce;lastEditAt=now;
 }else lastEdit='';
 if(resetSelection)bundleSelection=null;
 doc=compiled.particleLab;project=compiled;
 selectedId=doc.emitters.some(e=>e.id===focusId)?focusId:doc.emitters[0]?.id;
 if(viewOnly){
  // Let an in-flight frame paint during a drag. The next frame picks up the latest angle.
  viewRevision++;
 }else{
  changingView=false;revision++;drawLayers();
  if(redraw)drawInspector();
 }
 dirty=true;time=Math.min(time,project.duration);sync();saveLocal();
}
function edit(fn,opts={}){try{const next=clone(doc);fn(next);commit(next,opts);}catch(e){notice('변경하지 않았습니다: '+e.message);drawInspector();drawProjectSettings();}}
function syncViewAngle(){
 const degrees=doc.viewElevation??0;
 const slider=$('#view-elevation');
 slider.value=degrees;
 const label=degrees+'°'+(degrees===0?' 측면':degrees===90?' 바로 위':'');
 $('#view-elevation-value').textContent=label;
 slider.setAttribute('aria-valuetext',label);
}
const angleSlider=$('#view-elevation');
angleSlider.oninput=()=>{
 const degrees=Number(angleSlider.value);
 if(degrees===(doc.viewElevation??0))return;
 edit(d=>{d.viewElevation=degrees;},{viewOnly:true,record:!changingView});
 changingView=true;
};
angleSlider.onchange=angleSlider.onblur=()=>{changingView=false;};
function sync(){syncViewAngle();if(canvas.width!==project.width||canvas.height!==project.height){canvas.width=project.width;canvas.height=project.height;}$('#document-name').value=doc.name;$('#undo').disabled=!history.length;$('#redo').disabled=!future.length;$('#layer-count').textContent=doc.emitters.length+' / 12';transport();}
function transport(){$('#play').textContent=playing?'Ⅱ 일시정지':'▶ 재생';$('#seek').max=project.duration;$('#seek').value=time;$('#time').textContent=time.toFixed(2)+' / '+project.duration.toFixed(2)+'초';}
function syncBundleForm(){
 const active=bundleSelection!==null;
 $('#start-bundle').hidden=active;
 $('#start-bundle').setAttribute('aria-expanded',String(active));
 $('#bundle-form').hidden=!active;
 if(active){
  $('#bundle-count').textContent=bundleSelection.size+'개 선택';
  $('#save-bundle').disabled=!bundleSelection.size||!$('#bundle-name').value.trim();
 }
}
$('#start-bundle').onclick=()=>{
 bundleSelection=new Set();
 $('#bundle-name').value='';
 drawLayers();
 $('#bundle-name').focus();
};
$('#cancel-bundle').onclick=()=>{bundleSelection=null;drawLayers();$('#start-bundle').focus();};
$('#bundle-name').oninput=syncBundleForm;
$('#save-bundle').onclick=()=>{
 try{
  const bundle=saveParticleBundle(localStorage,doc,bundleSelection,$('#bundle-name').value);
  bundleSelection=null;drawLayers();drawSavedMaterials();$('#start-bundle').focus();
  notice('「'+bundle.name+'」을 내 묶음에 저장했습니다.');
 }catch(error){notice(error.message);}
};
function bundleCheckbox(emitter){
 const label=el('label',undefined,'bundle-member');
 const input=el('input');input.type='checkbox';input.checked=bundleSelection.has(emitter.id);
 input.setAttribute('aria-label',emitterLabel(emitter)+' 묶음에 포함');
 input.onchange=()=>{
  if(input.checked)bundleSelection.add(emitter.id);else bundleSelection.delete(emitter.id);
  syncBundleForm();
 };
 label.append(input,el('span','포함'));
 return label;
}
function drawLayers(){
 const root=$('#layer-list');
 if(bundleSelection){
  for(const id of bundleSelection)if(!doc.emitters.some(e=>e.id===id))bundleSelection.delete(id);
 }
 syncBundleForm();
 root.replaceChildren();
 doc.emitters.forEach((emitter,index)=>{
  const {id}=emitter;
  const row=el('div',undefined,'layer'+(id===selectedId?' selected':''));
  row.dataset.emitterId=id;
  const enabled=el('input');enabled.type='checkbox';enabled.checked=emitter.enabled;
  enabled.setAttribute('aria-label',emitterLabel(emitter)+' 표시');
  enabled.onchange=()=>edit(d=>d.emitters.find(e=>e.id===id).enabled=enabled.checked);
  const pick=button('',()=>{selectedId=id;drawLayers();drawInspector();showPanel('inspector',{focus:true});},'layer-pick');
  pick.setAttribute('aria-pressed',String(id===selectedId));
  const mode=emitter.options.mode==='stream'?'연속 방출':'한 번 방출';
  pick.append(el('strong',emitterLabel(emitter)),el('small',mode+' · '+emitter.options.count+' 입자'));
  const group=doc.groups?.find(g=>g.emitterIds.includes(id));
  if(group)pick.append(el('small',group.name,'layer-group'));
  const controls=el('div',undefined,'layer-controls');
  for(const [delta,label] of [[-1,'↑'],[1,'↓']]){
   const move=button(label,()=>edit(d=>{
    const j=d.emitters.findIndex(e=>e.id===id);
    [d.emitters[j],d.emitters[j+delta]]=[d.emitters[j+delta],d.emitters[j]];
   }));
   move.disabled=index+delta<0||index+delta>=doc.emitters.length;
   move.setAttribute('aria-label',delta<0?'레이어 위로':'레이어 아래로');
   controls.append(move);
  }
  row.append(el('span',String(index+1).padStart(2,'0'),'layer-number'),enabled,pick,controls);
  if(bundleSelection)row.append(bundleCheckbox(emitter));
  root.append(row);
 });
}
const valueLabels={burst:'한 번에 · Burst',stream:'연속으로 · Stream',native:'원본 색상',tint:'내 색상으로 착색',volume:'공간에 퍼짐',ground:'바닥에 퍼짐',upright:'수직면에서 움직임'};
function control(root,spec,value,onchange){const wrap=el('div',undefined,'option'),head=el('label',undefined,'option-head'),label=el('span',spec.label??spec.key);head.append(label);const id=(root.id==='project-settings'?'project-':'option-')+spec.key;head.htmlFor=id;wrap.append(head);let input;
 if(spec.type==='number'){
  input=el('input');input.type='number';input.min=spec.min;input.max=spec.max;
  input.step=spec.integer?'1':'any';input.value=value;input.id=id;input.dataset.optionKey=spec.key;
  const range=el('input');range.type='range';range.min=spec.min;range.max=spec.max;range.step=spec.step;
  range.value=value;range.setAttribute('aria-label',(spec.label??spec.key)+' 슬라이더');
  let lastValue=value;
  range.oninput=()=>{lastValue=Number(range.value);input.value=range.value;onchange(lastValue,true);};
  input.onchange=()=>{
   if(!String(input.value).trim()||!input.checkValidity()){
    notice(spec.label+'에 '+spec.min+'~'+spec.max+' 사이의 '+(spec.integer?'정수':'숫자')+'를 입력하세요.');
    input.value=lastValue;return;
   }
   lastValue=Number(input.value);range.value=input.value;onchange(lastValue,true);
  };
  head.append(input);wrap.append(range);
 }else{input=el(spec.type==='select'?'select':'input');input.id=id;input.dataset.optionKey=spec.key;if(spec.type==='select')for(const v of spec.values){const key=typeof v==='object'?v.value:v;input.add(new Option(valueLabels[key]??(typeof v==='object'?v.label:v),key));}else input.type=spec.type==='color'?'color':'text';input.value=value;input.onchange=()=>onchange(input.value,false);wrap.append(input);}root.append(wrap);return {wrap,input};}
function drawInspector(){const root=$('#inspector');root.replaceChildren();const e=selected();if(!e){root.append(el('p','재료를 추가하거나 레이어를 선택하세요.','empty'));return;}const preset=presetById(e.preset),intro=el('div');intro.append(el('h3',emitterLabel(e),'selected-name'),el('p',preset.description,'inspector-description'));const actions=el('div',undefined,'inspector-actions');actions.append(button('복제',()=>{const next=clone(doc),copy=clone(e);copy.id=uniqueEmitterId(next);next.emitters.push(copy);try{commit(next,{focusId:copy.id});}catch(err){notice(err.message);}}),button('기본값 복원',()=>edit(d=>{d.emitters.find(x=>x.id===e.id).options=clone(preset.defaults??createParticleLabEmitter(e.preset).options);})),button('삭제',()=>edit(d=>removeEmitterFromDocument(d,e.id))));const deleteButton=actions.children[2];deleteButton.disabled=doc.emitters.length===1;if(deleteButton.disabled)deleteButton.title='최소 1개 방출기를 유지합니다. 숨기려면 레이어 체크를 끄세요.';intro.append(actions,materialSaveControl(e));root.append(intro);const group=doc.groups?.find(g=>g.emitterIds.includes(e.id));if(group)root.append(groupTintControl(group,e));
 const groups=new Map();for(const spec of particleOptionSpecs){const group=optionGroup(spec.key);if(!groups.has(group)){const section=el(group==='위치 · 고급'?'details':'section',undefined,'option-group');section.append(el(group==='위치 · 고급'?'summary':'h3',group));groups.set(group,section);root.append(section);}const ctl=control(groups.get(group),spec,e.options[spec.key],(value,continuous)=>edit(d=>{d.emitters.find(x=>x.id===e.id).options[spec.key]=value;},{redraw:!continuous,coalesce:continuous?e.id+spec.key:''}));if(spec.key==='color'&&e.options.colorMode==='native'){ctl.input.disabled=true;ctl.wrap.append(el('small','색상 방식을 ‘내 색상으로 착색’으로 바꾸세요.','hint'));}if(spec.key==='duration'&&e.options.mode==='burst'){ctl.input.disabled=true;ctl.wrap.querySelector('input[type=range]').disabled=true;ctl.wrap.append(el('small','연속 방출에서만 적용됩니다.','hint'));}}
 const limitations=el('p',Array.isArray(preset.limitations)?preset.limitations.join(' '):preset.limitations??'','hint');root.append(limitations);}
function drawProjectSettings(){
 const root=$('#project-settings');root.replaceChildren();
 for(const spec of particleProjectOptionSpecs)control(root,spec,doc[spec.key],value=>{
  edit(d=>d[spec.key]=value,{coalesce:'project-'+spec.key});
 });
}
function groupTintControl(group,emitter){
 const section=el('section',undefined,'group-tint');
 const title=el('h3',group.name+' · '+group.emitterIds.length+'개 레이어');
 const color=el('input');color.type='color';color.id='group-tint';color.value=emitter.options.color;
 const label=el('label','묶음 색상');label.htmlFor=color.id;
 const apply=button('묶음 전체에 적용',()=>edit(d=>tintParticleGroup(d,group.id,color.value)));
 section.append(title,label,color,apply);
 return section;
}
function materialSaveControl(emitter){
 const controls=el('div',undefined,'material-save');
 const name=el('input');
 name.setAttribute('aria-label','저장할 재료 이름');
 name.maxLength=120;
 name.value=(emitterLabel(emitter)+' 변형').slice(0,120);
 const save=button('재료로 저장',()=>{
  try{
   const material=saveParticleMaterial(localStorage,selected(),name.value);
   drawSavedMaterials();
   notice('「'+material.name+'」을 내 재료에 저장했습니다.');
  }catch(error){notice('재료를 저장하지 못했습니다: '+error.message);}
 });
 controls.append(name,save);
 return controls;
}
function drawSavedMaterials(){
 const section=$('#saved-materials'),list=$('#saved-material-list');
 try{
  const materials=loadParticleMaterials(localStorage);
  list.replaceChildren();
  for(const material of materials)list.append(button(material.name,()=>openCandidate(material)));
  section.hidden=!materials.length;
  const bundles=loadParticleBundles(localStorage),bundleList=$('#saved-bundle-list');
  bundleList.replaceChildren();
  for(const bundle of bundles){
   const item=button(bundle.name,()=>openCandidate(bundle));
   item.append(el('small',bundle.emitters.length+'개 레이어'));
   bundleList.append(item);
  }
  $('#saved-bundles').hidden=!bundles.length;
 }catch(error){notice('내 재료를 읽지 못했습니다: '+error.message);}
}
function previewProject(material,settings){
 const emitters=material.schema===PARTICLE_BUNDLE_SCHEMA?material.emitters:[instantiateEmitter(material,'preview')];
 const {width,height,seed,fps,viewElevation=0}=settings;
 return createParticleLabPreview({...createParticleLabDocument(),width,height,seed,fps,viewElevation,emitters});
}
const thumbnailSettings={width:384,height:384,fps:15,seed:42};
const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);thumbQueue.push(entry.target);pumpThumbs();}},{root:$('#library-panel'),rootMargin:'120px'});
async function pumpThumbs(){if(thumbBusy)return;thumbBusy=true;while(thumbQueue.length){const c=thumbQueue.shift();if(!c.isConnected)continue;const id=c.dataset.preset;try{let data=thumbCache.get(id);if(!data){const p=previewProject(id,thumbnailSettings),r=await thumbRenderer.render(p,Math.min(p.duration*.35,.65),{background:'#0b101a',pass:'composite'});data=new ImageData(new Uint8ClampedArray(r.rgba),r.width,r.height);thumbCache.set(id,data);}const tmp=document.createElement('canvas');tmp.width=data.width;tmp.height=data.height;tmp.getContext('2d').putImageData(data,0,0);const cx=c.getContext('2d');cx.imageSmoothingEnabled=false;cx.drawImage(tmp,0,0,c.width,c.height);}catch{c.title='재료를 눌러 미리보기를 확인하세요.';}}thumbBusy=false;}
function drawCatalog(){observer.disconnect();thumbQueue.length=0;const items=queryParticleCatalog({search:$('#material-search').value,category:$('#material-category').value,kind:$('#material-kind').value}),root=$('#material-grid');root.replaceChildren();$('#catalog-count').textContent=items.length+' / '+particleCatalog.length;for(const p of items){const card=button('',()=>openCandidate(p.id),'material');card.dataset.preset=p.id;card.setAttribute('aria-label',p.label+' 미리보기');const c=el('canvas');c.width=112;c.height=112;c.dataset.preset=p.id;card.append(c,el('strong',p.label),el('small',particleKindLabels[p.kind]+' · '+p.kind,'kind-label'),el('small',p.origin?.type==='material'?'기본 모양':(particleCategoryLabels[p.category]??p.category)+' 원본','source-label'),el('small',p.origin?.type==='material'?'기본 설정':'원본별 설정 변형'));root.append(card);observer.observe(c);}if(!items.length)root.append(el('p','조건에 맞는 재료가 없습니다. 모양 또는 원본 분류를 ‘모든’으로 바꿔 보세요.','empty'));}
function addCandidate(doc,material){
 return material.schema===PARTICLE_BUNDLE_SCHEMA?addParticleBundle(doc,material):addEmitter(doc,material);
}
function comparing(){return $('#candidate-mode').value==='compare'&&candidateComparison!==null;}
function candidateDuration(){return comparing()?candidateComparison.after.duration:candidateProject.duration;}
function syncCandidateTime(){
 const duration=candidateDuration();
 $('#candidate-seek').max=duration;
 $('#candidate-seek').value=candidateTime;
 $('#candidate-clock').textContent=candidateTime.toFixed(2)+' / '+duration.toFixed(2)+'초';
 $('#candidate-play').textContent=candidatePlaying?'일시정지':'재생';
}
function refreshCandidate(){
 candidateEpoch++;candidateReady=false;
 $('#add-material').disabled=true;$('#replace-material').disabled=true;
 $('#candidate-before-pane').hidden=!comparing();
 $('#candidate-caption').textContent=comparing()?'추가 후':'재료만';
 candidateTime=Math.min(candidateTime,candidateDuration());
 syncCandidateTime();
}
$('#candidate-mode').onchange=()=>{if(candidateProject)refreshCandidate();};
$('#candidate-play').onclick=()=>{
 if(!candidateProject)return;
 candidatePlaying=!candidatePlaying;
 if(candidatePlaying&&candidateTime>=candidateDuration())candidateTime=0;
 refreshCandidate();
};
$('#candidate-seek').oninput=()=>{
 if(!candidateProject)return;
 candidatePlaying=false;
 candidateTime=Number($('#candidate-seek').value);
 refreshCandidate();
};
function openCandidate(material){
 let preview;
 try{preview=previewProject(material,doc);}catch(error){notice(error.message);return;}
 const isBundle=material.schema===PARTICLE_BUNDLE_SCHEMA;
 const emitters=preview.particleLab.emitters,emitter=emitters[0],preset=presetById(emitter.preset);
 candidateMaterial=material;candidateProject=preview;
 candidateComparison=null;candidateCompareError='';candidateActionError='';
 try{
  const addition=addCandidate(doc,material);
  candidateComparison={before:project,after:createParticleLabPreview(addition.document)};
 }catch(error){candidateCompareError=error.message;}
 const mode=$('#candidate-mode');
 mode.options[0].disabled=!candidateComparison;
 mode.value=candidateComparison?'compare':'solo';
 const firstBirth=Math.min(...emitters.filter(e=>e.enabled).map(e=>e.options.delay));
 const soloStart=Number.isFinite(firstBirth)?firstBirth+Math.min(.4,(preview.duration-firstBirth)*.3):0;
 candidateTime=comparing()?time:soloStart;
 candidatePlaying=comparing()?playing:true;
 refreshCandidate();
 for(const canvas of [$('#candidate-before'),$('#candidate-canvas')])canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
 $('#candidate-name').textContent=isBundle?material.name:emitterLabel(emitter);
 $('#candidate-description').textContent=isBundle?emitters.map(emitterLabel).join(' · '):preset.description;
 $('#candidate-origin').textContent=isBundle?emitters.length+'개 레이어':('모양: '+particleKindLabels[preset.kind]+' ('+preset.kind+') · 원본 분류: '+(particleCategoryLabels[preset.category]??preset.category)+' · '+(preset.origin?.path??preset.origin?.effect??preset.origin?.source??preset.origin?.type??'pixelfx'));
 $('#replace-material').hidden=isBundle;
 $('#candidate-actions-hint').hidden=isBundle;
 $('#add-material').textContent=isBundle?'묶음 추가':'＋ 새 방출기로 추가';
 $('#candidate-status').textContent='미리보기 준비 중…';
 $('#add-material').disabled=true;$('#replace-material').disabled=true;
 if(!$('#material-dialog').open)$('#material-dialog').showModal();
}
function clearCandidate(){candidateEpoch++;candidateProject=null;candidateComparison=null;candidateMaterial=null;candidateReady=false;}
function closeCandidate(){clearCandidate();$('#material-dialog').close();}
$('#close-candidate').onclick=closeCandidate;
$('#material-dialog').addEventListener('close',()=>{if(!$('#material-dialog').open)clearCandidate();});
function candidateError(error){
 candidateActionError=error.message;
 $('#candidate-status').textContent=candidateActionError;
}
$('#add-material').onclick=()=>{
 try{
  const isBundle=candidateMaterial.schema===PARTICLE_BUNDLE_SCHEMA;
  const out=addCandidate(doc,candidateMaterial);
  commit(out.document,{focusId:out.id});
  closeCandidate();showPanel('inspector',{focus:true});
  notice(isBundle?'묶음을 추가했습니다. 옵션 조절에서 묶음 색상을 바꿀 수 있습니다.':'새 방출기를 추가했습니다. 오른쪽에서 따로 조절하세요.');
 }catch(error){candidateError(error);}
};
$('#replace-material').onclick=()=>{
 try{
  commit(replaceEmitter(doc,selectedId,candidateMaterial));
  closeCandidate();showPanel('inspector',{focus:true});
  notice('선택한 방출기만 교체했습니다. 실행 취소로 되돌릴 수 있습니다.');
 }catch(error){candidateError(error);}
};
async function render(){if(pending||!dirty)return;pending=true;dirty=false;const epoch=revision;try{const r=await renderer.render(project,time,{pass:'composite',background:$('#background').value==='transparent'?null:$('#background').value});if(epoch!==revision){dirty=true;return;}ctx.putImageData(new ImageData(new Uint8ClampedArray(r.rgba),r.width,r.height),0,0);$('#scene-error').hidden=true;const active=doc.emitters.filter(e=>e.enabled);$('#scene-stats').textContent=active.length+'개 켜짐 · 설정 입자 '+active.reduce((n,e)=>n+e.options.count,0)+'개 · '+r.width+'×'+r.height+(r.stats?.colorPixels===0&&r.stats?.lightPixels===0?' · 현재 프레임 비어 있음':'')+(r.stats?.clipped?' · ⚠ 가장자리 잘림: 크기·위치 조절':'');}catch(e){if(epoch===revision){playing=false;$('#scene-error').textContent='미리보기 오류: '+e.message;$('#scene-error').hidden=false;transport();}}finally{pending=false;}}
function paintCandidate(canvas,result){
 if(canvas.width!==result.width)canvas.width=result.width;
 if(canvas.height!==result.height)canvas.height=result.height;
 canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(result.rgba),result.width,result.height),0,0);
}
async function renderCandidate(now){
 if(!candidateProject||candidatePending)return;
 if(candidateReady&&(!candidatePlaying||now-candidateLast<65))return;
 if(candidateReady)candidateTime=(candidateTime+(now-candidateLast)/1000)%candidateDuration();
 candidateLast=now;candidatePending=true;
 const epoch=candidateEpoch,at=candidateTime;
 const bg=$('#background').value,options={pass:'composite',background:bg==='transparent'?null:bg};
 try{
  let result;
  if(comparing()){
   const [before,after]=await Promise.all([
    renderer.render(candidateComparison.before,at,options),
    candidateRenderer.render(candidateComparison.after,at,options)
   ]);
   if(epoch!==candidateEpoch)return;
   paintCandidate($('#candidate-before'),before);
   result=after;
  }else{
   result=await candidateRenderer.render(candidateProject,at,options);
   if(epoch!==candidateEpoch)return;
  }
  paintCandidate($('#candidate-canvas'),result);
  syncCandidateTime();
  candidateReady=true;
  $('#add-material').disabled=!candidateComparison;
  $('#replace-material').disabled=!selected()||candidateMaterial.schema===PARTICLE_BUNDLE_SCHEMA;
  const status=result.stats?.clipped?'입자가 미리보기 가장자리에 닿습니다.':'';
  $('#candidate-status').textContent=candidateActionError||candidateCompareError||status;
 }catch(error){
  if(epoch===candidateEpoch){
   clearCandidate();
   $('#add-material').disabled=true;$('#replace-material').disabled=true;
   $('#candidate-status').textContent='미리보기 실패: '+error.message;
  }
 }finally{candidatePending=false;}
}
function tick(now){const dt=last?Math.min((now-last)/1000,.1):0;last=now;if(playing&&!$('#material-dialog').open&&!document.hidden){time+=dt;if(time>=project.duration){if($('#loop').checked)time%=project.duration;else{time=project.duration;playing=false;}}dirty=true;transport();}if(now-lastRender>=1000/30){lastRender=now;render();}renderCandidate(now);requestAnimationFrame(tick);}
$('#play').onclick=()=>{if(!playing&&time>=project.duration)time=0;playing=!playing;dirty=true;transport();};$('#restart').onclick=()=>{time=0;dirty=true;revision++;transport();};$('#seek').oninput=()=>{time=Number($('#seek').value);playing=false;dirty=true;revision++;transport();};$('#background').onchange=()=>{dirty=true;revision++;};
$('#undo').onclick=()=>{if(!history.length)return;future.push(clone(doc));commit(history.pop(),{record:false,resetSelection:true});drawProjectSettings();};$('#redo').onclick=()=>{if(!future.length)return;history.push(clone(doc));commit(future.pop(),{record:false,resetSelection:true});drawProjectSettings();};document.addEventListener('keydown',e=>{if(!$('#material-dialog').open&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click();}});
$('#document-name').onchange=()=>edit(d=>d.name=$('#document-name').value);$('#save-document').onclick=()=>downloadBlob(new Blob([serializeParticleLabDocument(doc)],{type:'application/json'}),particleFileStem(doc)+'.particles.json');
let openSequence=0;
async function openDocumentFile(file){
 if(!file)return;
 const sequence=++openSequence,epoch=revision,viewEpoch=viewRevision;
 try{
  const next=await readParticleFile(file);
  if(sequence!==openSequence)return;
  if(epoch!==revision||viewEpoch!==viewRevision)throw Error('읽는 동안 작업이 바뀌었습니다. 다시 열어 주세요.');
  if(!confirm('현재 작업을 이 파티클 작업으로 바꿀까요? 실행 취소로 되돌릴 수 있습니다.'))return;
  commit(next,{focusId:next.emitters[0]?.id,resetSelection:true});
  if($('#material-dialog').open)closeCandidate();
  drawProjectSettings();showPanel('inspector',{focus:true});notice('작업 파일을 열었습니다.');
 }catch(error){if(sequence===openSequence)notice('파일을 열지 않았습니다: '+error.message);}
}
$('#open-document').onclick=()=>$('#document-file').click();
$('#document-file').onchange=()=>{
 const input=$('#document-file'),file=input.files[0];
 input.value='';
 return openDocumentFile(file);
};

let dragDepth=0;
const hasFiles=event=>Array.from(event.dataTransfer?.types??[]).includes('Files');
function resetDrag(){dragDepth=0;$('#file-drop-hint').hidden=true;}
document.addEventListener('dragenter',event=>{
 if(!hasFiles(event))return;
 event.preventDefault();dragDepth++;$('#file-drop-hint').hidden=false;
});
document.addEventListener('dragover',event=>{
 if(!hasFiles(event))return;
 event.preventDefault();event.dataTransfer.dropEffect='copy';
});
document.addEventListener('dragleave',()=>{
 if(dragDepth>0&&--dragDepth===0)resetDrag();
});
document.addEventListener('dragend',resetDrag);
window.addEventListener('blur',resetDrag);
document.addEventListener('drop',event=>{
 resetDrag();
 const files=event.dataTransfer?.files;
 if(!hasFiles(event)&&!files?.length)return;
 event.preventDefault();
 if(files?.length!==1){openSequence++;notice('작업 파일을 한 번에 하나씩 놓아 주세요.');return;}
 return openDocumentFile(files[0]);
});

function openExample(example,startTime){
 if(!confirm('현재 작업을 「'+example.name+'」 예제로 바꿀까요? 실행 취소로 되돌릴 수 있습니다.'))return;
 commit(example,{focusId:example.emitters[0].id,resetSelection:true});
 drawProjectSettings();
 time=startTime;playing=true;transport();
 showPanel('inspector',{focus:true});
 notice('「'+example.name+'」 예제를 열었습니다.');
}
$('#load-example').onclick=()=>openExample(createStarterDocument(),.6);
async function particleHandoff(snapshot,stage){
 const {exportParticleRecipe}=await import('../../src/core/particle-recipe.js');
 const out=exportParticleRecipe(snapshot,stage);
 const p=out.recipe.assets[0].project;
 const entries={[snapshot.id+'.particles.json']:serializeParticleLabDocument(snapshot),[p.id+'.vfx.json']:JSON.stringify(p,null,2),[snapshot.id+'.skill.json']:JSON.stringify(out.recipe,null,2),[snapshot.id+'.handoff.json']:JSON.stringify(out.handoff,null,2),'START-HERE-KO.txt':'파티클 작업실\n\n.particles.json: 이 편집기에서 다시 열기.\n.vfx.json: 검토된 pixelfx 입자 렌더 코드를 포함한 실행 프로젝트. 기존 Studio 코드 편집기에서 열 수 있습니다.\n.skill.json: 선택한 시점용 레시피. 게임의 실제 이벤트와 좌표에 연결하세요.\n\n원본 그림 함수를 바탕으로 입자 움직임을 조립한 실험적 편집기입니다. 원본 완성 효과를 그대로 실행하는 것이 아닙니다. 충돌 판정, 피해, 주변 조명, 엔진 설치는 포함하지 않습니다. 입자 예산과 잘림, 실제 게임 성능을 확인하세요.\n'};const {STUDIO_LICENSE,PIXELFX_LICENSE,PIXELFX_NOTICE}=await import('../export/licenses.js');entries['LICENSE.txt']=STUDIO_LICENSE;entries['pixelfx-LICENSE.txt']=PIXELFX_LICENSE;entries['pixelfx-NOTICE.md']=PIXELFX_NOTICE;
 return zipBlob(entries);
}
async function runExport(kind){
 if(exportClient)return;
 const snapshot=clone(doc),frameTime=time,stage=$('#recipe-stage').value;
 playing=false;transport();exportCancelled=false;
 const client=createRenderClient({timeoutMs:10000,atlasTimeoutMs:120000});
 exportClient=client;
 $('#export-options').disabled=true;
 $('#cancel-export').hidden=false;
 $('#export-status').textContent='출력 준비 중…';
 try{
  let blob,filename,clippedFrames=0;
  if(kind==='ready'){
   $('#export-status').textContent='재생용 스프라이트 시트를 만드는 중…';
   const result=await buildParticleReadyPackage(snapshot,(p,opts)=>client.atlas(p,opts));
   ({blob,filename,clippedFrames}=result);
  }else if(kind==='frame'){
   const r=await client.render(createParticleLabPreview(snapshot),frameTime,{pass:'composite',background:null});
   blob=await pngBlob(r);filename=particleFileStem(snapshot)+'.frame.png';
  }else if(kind==='atlas'){
   const p=createParticleLabProject(snapshot);
   const out=await buildExportPackage(p,{kind:'atlas',client,pngEncoder:pngBlob,onProgress:()=>$('#export-status').textContent='투명 스프라이트 시트 생성 중…'});
   out.entries[snapshot.id+'.particles.json']=serializeParticleLabDocument(snapshot);
   blob=await zipBlob(out.entries);filename=particleFileStem(snapshot)+'.atlas.zip';clippedFrames=out.summary.clippedFrames;
  }else{
   blob=await particleHandoff(snapshot,stage);filename=particleFileStem(snapshot)+'-particle-handoff.zip';
  }
  if(exportCancelled)return;
  downloadBlob(blob,filename);
  if(clippedFrames)notice(clippedFrames+'개 프레임이 캔버스 가장자리에 닿습니다. 크기나 위치를 확인해 주세요.');
  $('#export-status').textContent=filename+' 다운로드를 시작했습니다.'+
   (kind==='ready'?' ZIP을 풀고 preview.html을 열면 효과를 재생할 수 있습니다.':'');
 }catch(error){
  if(!exportCancelled)$('#export-status').textContent='내보내기 실패: '+error.message;
 }finally{
  if(exportCancelled)$('#export-status').textContent='내보내기를 취소했습니다.';
  client.dispose();exportClient=null;$('#cancel-export').hidden=true;
  $('#export-options').disabled=false;
 }
}
for(const route of PARTICLE_STAGES)$('#placement-stage').add(new Option(route.label,route.id));
$('#placement-stage').value='impact';
$('#place-in-stage').onclick=()=>{
 try{
  localStorage.setItem(PARTICLE_STORAGE_KEY,serializeParticleLabDocument(doc));
  const url=prepareStageTransfer(sessionStorage,doc,$('#placement-stage').value);
  window.location.assign(url);
 }catch(error){notice('구간 편집을 열지 못했습니다. '+error.message);}
};
$('#export-ready').onclick=()=>runExport('ready');
$('#export-frame').onclick=()=>runExport('frame');$('#export-atlas').onclick=()=>runExport('atlas');$('#export-project').onclick=()=>runExport('project');$('#cancel-export').onclick=()=>{exportCancelled=true;exportClient?.cancel();$('#export-status').textContent='내보내기를 취소했습니다.';};
const exampleSelect=$('#composition-example');
for(const example of particleCompositionExamples)exampleSelect.add(new Option(example.label,example.id));
exampleSelect.value=particleCompositionExamples[0].id;
function describeExample(){
 const example=particleCompositionExamples.find(item=>item.id===exampleSelect.value);
 $('#example-description').textContent=example.description;
}
exampleSelect.onchange=describeExample;
describeExample();
$('#apply-example').onclick=()=>openExample(createParticleComposition(exampleSelect.value),.3);
$('#catalog-summary').textContent=particleCatalog.filter(p=>p.origin?.type==='material').length+'종의 기본 입자 + '+particleCatalog.filter(p=>p.origin?.type==='source-preset').length+'개 원본 추출 설정으로 독립 방출기를 조립합니다.';
for(const category of particleSourceCategories)$('#material-category').add(new Option(particleCategoryLabels[category]??category,category));
for(const kind of particleKinds)$('#material-kind').add(new Option(particleKindLabels[kind]+' · '+kind,kind));
$('#material-kind').onchange=drawCatalog;$('#material-category').onchange=drawCatalog;$('#material-search').oninput=drawCatalog;
function showPanel(name,{focus=false}={}){$('.workspace').dataset.activePanel=name;for(const id of ['library','inspector','tools'])$('#show-'+id).setAttribute('aria-pressed',String(id===name));if(focus&&matchMedia('(max-width:959px)').matches)$('#'+name+'-panel').focus({preventScroll:true});}
for(const name of ['library','inspector','tools'])$('#show-'+name).onclick=()=>showPanel(name);
try{const text=localStorage.getItem(PARTICLE_STORAGE_KEY);if(text){doc=parseParticleLabDocument(text);selectedId=doc.emitters[0]?.id;$('#save-status').textContent='이전 작업 복원됨';showPanel('inspector');}}catch(e){notice('자동 저장 복원 실패: '+e.message+' 기존 데이터는 덮어쓰지 않았습니다.');}
project=createParticleLabPreview(doc);drawCatalog();drawSavedMaterials();drawLayers();drawInspector();drawProjectSettings();sync();requestAnimationFrame(tick);
Object.defineProperty(window,'vfxParticles',{value:Object.freeze({get document(){return clone(doc)},get project(){return clone(project)},get selectedId(){return selectedId},get time(){return time},get playing(){return playing},get historyLength(){return history.length},get futureLength(){return future.length},get candidate(){return candidateMaterial&&$('#material-dialog').open?{id:typeof candidateMaterial==='string'?candidateMaterial:candidateMaterial.id,ready:candidateReady}:null}})});
window.addEventListener('storage',event=>{if(event.key===null||event.key?.startsWith(MATERIAL_STORAGE_PREFIX)||event.key?.startsWith(BUNDLE_STORAGE_PREFIX))drawSavedMaterials();});
window.addEventListener('pagehide',e=>{for(const c of [renderer,candidateRenderer,thumbRenderer,exportClient])if(c)e.persisted?c.cancel():c.dispose();});
