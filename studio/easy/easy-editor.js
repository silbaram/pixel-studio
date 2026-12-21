import {createLibraryPicker,partThumb} from './library-picker.js';
import {createLayerBrowser} from './layer-browser.js';
import {ringPresets,ringPreset,applyRingPreset,conversionFor} from '../../src/effects/ground-ring-presets.js';
import {personalMaterials,supportsPreset} from '../../src/effects/stage-materials.js';
import {materialPresets,applyMaterialPreset,snapshotMaterial} from '../../src/effects/material-presets.js';
import {conversionStatus,convertPart,restorePart} from './material-conversion.js';
import {qualityDescription,qualityLabel,openQuality,adjustmentFrame} from '../materials/quality.js';
import {setQuality} from '../../src/effects/material-parts/quality.js';
import {setupLayerWorkspace} from './layer-workspace.js';
import {bindLayerSeeds} from './layer-seeds.js';
import {createLayerDocument,changeLayer} from './layer-model.js';
import {bindLayerBatch} from './layer-batch.js';
import {defaultFlight} from '../../src/core/flight-pattern.js';
import {displayStage,stageLabel,stageHint,destination,setupSkillEditor} from './skill-editor.js';
import {layerControls} from './layer-controls.js';
import {isLayerDocument} from '../../src/core/stage-scenes.js';
import {placeMaterialBundle,changeMaterialVariant} from './library-model.js';
import {variantControl} from '../materials/browse.js';
import {nativePlacement} from '../../src/effects/material-parts/stage.js';
import {createStageTimeline} from './stage-timeline.js';
import {createStageCanvas} from './stage-canvas.js';
import {defaultPlacement} from '../../src/core/placement.js';
import {guidedCueWindows,lastGuidedCueEnd} from '../../src/core/stage-routes.js';
import {bindSheetPreview} from '../export/sheet-preview.js';
import {buildCueReadyPackage} from '../export/cue-ready.js';
import {studioNode,frameNode} from './studio-node.js';
import {skeletonNode} from './skeleton-node.js';
import {buildStagePackage,buildStageReadyPackage} from '../export/stage-package.js';
import {stageLink,stageCursor,prepareStage} from '../combat/stage-playback.js';
import {gamePackageFilename} from '../export/game-package-filename.js';
import {createParticleLabDocument} from '../../src/effects/particle-lab.js';
import {isAssemblyVfx,namedVfx,saveVfx,vfxSavePanel} from './vfx-library.js';
import {listSkills,readSkill,saveSkill,skillName} from './skill-library.js';
import {applyAssembly,expandAssembly,prepareAssembly} from './assembly-vfx.js';
import {createVfxPicker} from './vfx-picker.js';
import {createNodeEditor} from './node-editor.js';
import {stageSources,stageSource,detachStageSource,pruneStageSources,stageProject} from '../../src/core/stage-sources.js';
import {createMaterialEditor,materialThumb} from './material-editor.js';
import {createPresetDialog} from './preset-dialog.js';
import {createPersonalPresets} from './personal-presets.js';
import {placePreset} from './material-model.js';
import {readStageTransfer} from './stage-transfer.js';
import {components,matchesComponent,componentLabels,capabilityMessage,effectMetadata,effectSearchText,isStageRecommended,primaryKinds} from '../components/component-taxonomy.js';
import {catalog,guidedEffect,cueDurationLimit,createGuidedCue,createCatalogCueProject,parseGuidedDocument,serializeGuidedDocument,compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {bindGuidedFileOpen} from '../guided/open-guided-file.js';
import {createScenePicker} from './scene-picker.js';
import {STAGES,stagesFor,placeSource,applySource,applyStage,stageOf,createEasyDocument,createStarterSkill,addEffect,replaceEffect,cueStart,cueFocusTime,easyOptions,paletteOptions,previewEndTime} from './easy-model.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {downloadBlob} from '../export/download.js';
const query=new URLSearchParams(globalThis.location?.search??'');
const layerSlot=query.get('layers')==='1';
const SKILL_KEY='pixel-vfx-studio.easy.v1',LAYER_KEY='pixel-vfx-studio.layers.v1';
const KEY=layerSlot?LAYER_KEY:SKILL_KEY,BACKUP=KEY+'.previous',LEGACY='pixel-vfx-studio.guided.v1';
const $=s=>document.querySelector(s),clone=x=>structuredClone(x);
let doc=layerSlot?createLayerDocument():createStarterSkill(),compiled=compileGuidedDocument(doc),selectedId=doc.cues[0]?.id,history=[],time=.3,playing=false,dirty=true,pending=false,revision=0,last=0,lastState=null,lastStats=null,noticeTimer,lastEdit='',lastEditAt=0,restoredText=null;
const renderer=createRenderClient(),candidateRenderer=createRenderClient(),canvas=$('#easy-canvas'),ctx=canvas.getContext('2d');
let exportWorker=null;
let pickerMode=null,candidateId=null,candidateProject=null,candidateTime=0,candidatePending=false,candidateRevision=0,candidateReady=false,lastCandidate=0;
let candidateAssembly=null;
const assemblyName=$('#assembly-vfx-name'),assemblyStatus=$('#assembly-vfx-status');
const assemblyHint=layerSlot?'이 브라우저의 내 VFX에 독립된 복사본을 보관합니다. 이후 편집은 보관본에 반영되지 않습니다.':assemblyStatus.textContent;
const layerWorkspace=layerSlot?setupLayerWorkspace({saveHint:assemblyHint}):null;
const skillWorkspace=!layerSlot&&$('#skill-mode')?setupSkillEditor(openShelf):null;
let savedSkill=null;
if(skillWorkspace)$('#save-skill').onclick=()=>{
 try{
  const name=skillName(doc.name);
  const current=savedSkill?.document.name===name?savedSkill:listSkills(localStorage).items.find(item=>item.document.name===name);
  if(current&&!window.confirm('내 스킬의 「'+name+'」을 현재 작업으로 덮어쓸까요? 따로 저장하려면 취소한 뒤 작업 이름을 바꾸세요.'))return;
  savedSkill=saveSkill(localStorage,doc,name,current);
  $('#skills-mode').href='skills.html?selected='+savedSkill.id;
  notice('「'+name+'」을 내 스킬에 저장했어요. 전투 테스트의 기술 목록에서 선택할 수 있어요.');
 }catch(error){notice('스킬을 저장하지 못했습니다. '+error.message);}
};
let layerBrowser,solo=false,soloView=null,unsaved=false,restoreFailed=false;
window.addEventListener('beforeunload',event=>{
 if(!unsaved)return;
 event.preventDefault();event.returnValue='';
});
function clearSaveResult(){
 layerWorkspace?.reset();
 assemblyStatus.textContent=assemblyHint;
}
function resetAssemblyForm(){
 assemblyName.value=doc.name;
 clearSaveResult();
}
// Opening dispatches toggle asynchronously, possibly after a paste or a save.
// Prepare the next default on close so opening never overwrites user input.
$('#save-assembly').ontoggle=()=>{if(!$('#save-assembly').open)resetAssemblyForm();};
assemblyName.oninput=clearSaveResult;
$('#assembly-vfx-form').onsubmit=event=>{
 event.preventDefault();
 if(layerSeeds&&!layerSeeds.settle())return;
 try{
  const saved=saveVfx(localStorage,doc,assemblyName.value);
  assemblyName.value=saved.name;
  layerWorkspace?.saved();
  assemblyStatus.textContent='「'+saved.name+'」 보관 완료 · '+(layerSlot?'이 브라우저의 내 VFX에서 다시 열 수 있어요.':'원하는 구간에서 ＋ 효과 추가를 누르고 내 VFX에서 선택하세요.');
 }catch(error){layerWorkspace?.reset();assemblyStatus.textContent=error.message;}
};
const graph=createNodeEditor();
const types=createScenePicker({
 accept({doc:original,next,fresh,focus}){
  if(original!==doc)throw Error('현재 작업이 바뀌었습니다. 유형 선택 창을 다시 열어 주세요.');
  if(fresh&&doc.cues.length){
   if(!window.confirm('현재 조립을 백업하고 새 예제를 열까요? 실행 취소로 돌아갈 수 있습니다.'))return false;
  }
  commit(next,{focusId:focus??selectedId,persistFirst:fresh,replace:fresh&&doc.cues.length>0,message:fresh?'새 예제를 열었어요.':'현재 재료에 새 효과 유형을 적용했어요.'});
  return true;
 },
 update(next){
  const cue=next.cues.find(c=>c.enabled&&stageOf(c,next)==='impact');
  commit(next,{focusId:cue?.id??selectedId,message:'구간 시간을 변경했어요.'});
 },
 seek(times){api.seek(times.find(at=>at>time+.001)??times[0]);}
});
$('#open-scene').onclick=()=>{playing=false;updateTransport();types.open(doc);};
function acceptMaterials(original,mode,result){
 if(original!==doc)throw Error('편집 중인 작업이 바뀌었습니다. 재료 창을 다시 열어 주세요.');
 const fresh=mode.type==='new';
 if(fresh&&doc.cues.length){
  if(!window.confirm('현재 작업을 백업하고 새 조립을 만들까요? 실행 취소로 돌아갈 수 있습니다.'))return false;
 }
 const message=mode.type==='replace'?'선택한 줄의 재료를 교체했어요.':fresh?'새 조립을 만들었어요.':(result.document.cues.length-doc.cues.length)+'개 재료를 추가했어요.';
 commit(result.document,{focusId:result.cueId,message,persistFirst:fresh,replace:fresh&&doc.cues.length>0});
 return true;
}
const mixer=createMaterialEditor({accept:acceptMaterials});
function acceptPreset(original,mode,preset,label){
 if(original!==doc)throw Error('작업이 바뀌었습니다. 내 재료를 다시 열어 주세요.');
 const result=placePreset(doc,mode,preset);
 commit(result.document,{focusId:result.cueId,message:label+' 적용 · 편집용 복사본입니다.',persistFirst:true});
}
const personalPresets=createPersonalPresets({
 selected,seed:()=>doc.seed,open:openMyMaterials,notify:notice,
 apply:(preset,label)=>acceptPreset(doc,{type:'apply',cueId:selected().id},preset,label)
});
const myMaterials=createPresetDialog({
 notify:notice,accept:acceptPreset,onChange:personalPresets.refresh
});
function openMyMaterials(mode,cue,preferred){
 playing=false;updateTransport();
 if(layerSeeds&&mode.type==='save'){
  if(!layerSeeds.settle())return;
  cue=selected();
 }
 myMaterials.open(doc,mode,cue,preferred);
}
$('#picker-my-materials').onclick=()=>{const mode=pickerMode;closePicker();openMyMaterials(mode);};
const acceptBundle=(original,mode,bundle)=>acceptMaterials(original,mode,placeMaterialBundle(original,bundle,mode));
const parts=createLibraryPicker(acceptBundle);
const library=createVfxPicker({select:selectCandidate,clear:clearCandidate,redraw:drawCatalog});
$('#layer-add').onclick=()=>openPicker({type:'add',stage:'impact'});
const materialButtons=[];
if(layerSlot){
 for(const spec of personalMaterials){
  const ring=spec.material==='ring',label=spec.material==='body'?'구체':spec.label;
  const add=el('button');
  if(ring)add.id='add-ground-ring';
  add.type='button';
  add.dataset.addMaterial=spec.material;
  add.title=label+' 레이어 추가';
  add.append(thumb(spec,createGuidedCue(spec.id)),el('strong',label));
  add.onclick=()=>{
   try{acceptMaterials(doc,{type:'add'},addEffect(doc,spec.id,'impact'));}
   catch(error){notice(error.message);}
  };
  $('#open-materials').before(add);
  materialButtons.push(add);
 }
}
const effectById=id=>guidedEffect(doc,id);
const titleOf=e=>e.id==='pixelfx-fireball'?'파이어볼':e.id==='flash'?'섬광':e.id==='embers'?'불티':e.id==='smoke'?'연기':e.label.replace(/^pixelfx · /,'');
function cueTitle(cue){
 const effect=effectById(cue.effect);
 const preset=effect.material==='ring'&&ringPreset(cue.options.profile);
 return titleOf(effect)+(effect.material?' · '+(preset?.name??cue.options.style):'');
}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function button(text,fn,cls){const b=el('button',text,cls);b.onclick=fn;return b;}
function thumb(effect,cue){if(effect.part)return partThumb(effect.part);if(effect.material)return materialThumb(effect,cue?.options,cue?.duration,cue?.group?.seed??doc.seed);if(effect.sourceKind)return el('span','✦','particle-thumb');const img=el('img');img.src=new URL('../thumbnails/'+effect.id+'.png',import.meta.url).href;img.alt='';img.loading='lazy';return img;}
// Downloads can be several screens below the preview. Keep their status beside the action.
const feedback=$('#notice'),feedbackHome=feedback.parentElement;
function notice(message,action){
 clearTimeout(noticeTimer);
 const slot=action?.nextElementSibling??feedbackHome;
 if(slot!==feedback.parentElement)slot.append(feedback);
 feedback.textContent=message;
 feedback.hidden=false;
 if(slot!==feedbackHome){
  const {top,bottom}=action.getBoundingClientRect();
  if(bottom>0&&top<innerHeight)feedback.scrollIntoView({block:'nearest'});
 }
 noticeTimer=setTimeout(()=>{feedback.hidden=true;},6000);
}
function assertSlot(candidate){
 if(isLayerDocument(candidate)!==layerSlot)throw Error('VFX와 스킬의 저장 위치가 다릅니다. 올바른 편집기에서 열어 주세요.');
}
function assertCurrent(){
 if(localStorage.getItem(KEY)!==restoredText)throw Error('다른 탭에서 작업이 바뀌었습니다. ‘작업 파일 저장’으로 현재 편집본을 보관하세요.');
}
function persist(candidate,options){
 try{writeDraft(candidate,options);}
 catch(error){
  if(error.name==='QuotaExceededError')throw Error('브라우저 저장 공간이 부족합니다. ‘작업 파일 저장’으로 편집본을 먼저 보관하세요.');
  throw error;
 }
}
function writeDraft(candidate,{replace=false,recover=false}={}){
 const text=serializeGuidedDocument(candidate);
 assertCurrent();
 if(restoreFailed){
  if(typeof restoredText!=='string'||!(replace||recover))
   throw Error('읽지 못한 자동 저장본을 보호하고 있습니다. 작업 파일을 저장한 다음 열기 또는 더 보기에서 복구하세요.');
  if(!window.confirm('읽지 못한 자동 저장 원본을 파일로 내려받고 선택한 작업으로 교체할까요? 이전 복구본은 그대로 남습니다.'))
   throw Error('자동 저장본을 교체하지 않았습니다.');
  assertCurrent();
  downloadBlob(new Blob([restoredText],{type:'application/json'}),(layerSlot?'vfx':'skill')+'-recovery.json');
 }
 // A failed replacement must preserve both the live draft and its old recovery copy.
 const backup=replace&&!restoreFailed?serializeGuidedDocument(doc):null;
 const previous=backup===null?null:localStorage.getItem(BACKUP);
 if(backup!==null)localStorage.setItem(BACKUP,backup);
 try{
  localStorage.setItem(KEY,text);
 }catch(error){
  if(backup!==null&&localStorage.getItem(BACKUP)===backup){
   if(previous===null)localStorage.removeItem(BACKUP);
   else localStorage.setItem(BACKUP,previous);
  }
  throw error;
 }
 if(backup!==null)$('#restore-backup').hidden=false;
 restoredText=text;
 restoreFailed=false;
}
function savedStatus(){
 unsaved=false;
 $('#save-status').textContent=layerSlot?'이 브라우저에 자동 저장됨':'자동 저장됨';
}
function saveLocal(){
 try{persist(doc);savedStatus();}
 catch(error){unsaved=true;$('#save-status').textContent='자동 저장 불가 · ‘작업 파일 저장’을 눌러 주세요';notice(error.message);return false;}
 return true;
}
function selected(){return doc.cues.find(c=>c.id===selectedId);}
function commit(candidate,{focusId=selectedId,message='',redraw=true,record=true,coalesce='',replace=false,recover=false,persistFirst=replace||recover,keepTime=null}={}){
 assertSlot(candidate);
 const next=compileGuidedDocument(candidate);
 if(persistFirst)persist(candidate,{replace,recover});
 if(record){
  const now=performance.now();
  if(!coalesce||coalesce!==lastEdit||now-lastEditAt>700)history.push(clone(doc));
  if(history.length>50)history.shift();
  lastEdit=coalesce;lastEditAt=now;
 }else{lastEdit='';lastEditAt=0;}
 const renamed=doc.id!==candidate.id||doc.name!==candidate.name;
 const firstLayer=layerSlot&&!doc.cues.length&&candidate.cues.length>0;
 const changedSelection=selectedId!==focusId;
 if(layerSlot){
  soloView=null;
  if(changedSelection||!candidate.cues.some(c=>c.id===focusId&&c.enabled))solo=false;
 }
 draft=null;doc=clone(candidate);compiled=next;
 if(renamed)resetAssemblyForm();
 else clearSaveResult();
 selectedId=doc.cues.some(c=>c.id===focusId)?focusId:doc.cues[0]?.id;
 if(replace||recover||!record||changedSelection)batch?.reset();
 revision++;dirty=true;lastState=null;lastStats=null;playing=false;
 focusSelected();
 if(keepTime!==null){
  time=Math.min(previewDuration(),keepTime);
  if(selected())$('#preview-message').textContent=transformReadout(selected());
 }
 if(redraw){drawComposition();drawInspector();}
 else if(selected()){
  refreshLayerTiming?.(doc,selected());
  refreshConversion?.(selected());
  const effect=effectById(selected().effect);
  if(effect.material){
   if(supportsPreset(effect.id))personalPresets.sync();
   for(const selector of ['#inspector .material-thumb','#stage-list .cue[aria-pressed="true"] .material-thumb']){
    $(selector)?.replaceWith(thumb(effect,selected()));
   }
  }
  $('#inspector .placement output').textContent=transformReadout(selected());
  if(!layerSlot)$('#stage-list .cue[aria-pressed="true"] small').textContent=cueSummary(selected());
 }
 if(layerSlot){
  if(!doc.cues.length)layerBrowser?.showPanel('layer-browser');
  else if(firstLayer||changedSelection)layerBrowser?.showPanel('layer-properties');
  if(firstLayer&&record&&selected()?.enabled){
   time=0;playing=true;
   $('#preview-message').textContent='첫 레이어를 재생합니다. 재료를 더 추가하거나 타임라인에서 시작 시간을 조절하세요.';
  }
 }
 sync(replace||recover);
 if(persistFirst)savedStatus();
 else if(!saveLocal())return;
 if(message)notice(message);
}
function edit(fn,opts={}){try{const next=clone(doc);fn(next);commit(next,opts);return true;}catch(e){notice('변경하지 않았습니다: '+e.message);drawInspector();return false;}}
let draft=null;
const api={
 read:()=>({doc,selectedId,scenario:compiled.scenario,time,playing}),
 effect:cue=>effectById(cue.effect),
 title:cueTitle,
 select(id,focus,keepBatch=false){
  if(!keepBatch)batch?.reset();
  if(batch&&solo){soloView=null;dirty=true;revision++;}
  if(selectedId!==id){
   selectedId=id;soloView=null;
   layerSeeds?.sync();
   if(!selected()?.enabled)solo=false;
   drawComposition();drawInspector();
   if(solo){dirty=true;revision++;}
   syncSolo();
  }
  layerBrowser?.showPanel('layer-properties');
  if(focus)focusSelected();
  timeline.select();
 },
 seek(value){
  time=Math.min(previewDuration(),Math.max(0,value));
  playing=false;revision++;dirty=true;
  $('#preview-message').textContent='시간을 직접 확인 중 · '+time.toFixed(2)+'초';
  updateTransport();
 },
 // Draw temporary frames without serializing a document or writing history on each move.
 preview(id,patch,at,patches=null){
  const cue={...doc.cues.find(c=>c.id===id),...patch};
  draft={id,patch,patches};
  time=at??cueFocusTime(cue,{...compiled.scenario,duration:Infinity})??0;
  playing=false;revision++;dirty=true;
  $('#preview-message').textContent=at===null
   ? '시작 지연 '+cue.delay+'초 · 길이 '+cue.duration+'초 · Esc 취소'
   : transformReadout(cue)+' · Esc 취소';
  updateTransport();
 },
 cancel(at){
  draft=null;
  api.seek(at);
 },
 apply(id,patch,at,coalesce='',patches=null){
  const cue=doc.cues.find(c=>c.id===id);
  draft=null;
  if(!cue||Object.keys(patch).every(k=>JSON.stringify(cue[k])===JSON.stringify(patch[k]))){
   focusSelected();
   if(at!==null)api.seek(at);
   timeline.draw();
   return;
  }
  const ok=edit(d=>{
   if(patches){for(const row of d.cues)if(patches.has(row.id))Object.assign(row,patches.get(row.id));}
   else Object.assign(d.cues.find(c=>c.id===id),patch);
  },{focusId:patches?selectedId:id,keepTime:at,coalesce,persistFirst:!!patches});
  if(!ok){timeline.draw();focusSelected();}
 }
};
const batch=layerSlot&&$('#batch-toggle')?bindLayerBatch({read:api.read,select:api.select,commit,notice}):null;
api.batch=batch;
const timeline=createStageTimeline(api),scene=createStageCanvas(api);
// A random loop is a temporary render, not a new revision in autosave or undo.
let seedView=null;
function setSeedView(view){
 seedView=view;soloView=null;revision++;dirty=true;lastState=null;lastStats=null;
}
const layerSeeds=layerSlot?bindLayerSeeds({
 read:api.read,notify:notice,
 preview(change){
  const next=clone(doc);
  change(next);
  setSeedView({doc:next,compiled:compileGuidedDocument(next)});
 },
 clear:()=>setSeedView(null),
 apply(change){
  const running=playing;
  const ok=edit(change,{keepTime:time});
  if(running&&ok){playing=true;updateTransport();}
  return ok;
 }
}):null;
function syncSolo(){
 if(!layerSlot)return;
 const control=$('#layer-solo');
 control.disabled=!selected()?.enabled||doc.cues.length<2;
 if(control.disabled)solo=false;
 control.setAttribute('aria-pressed',String(solo));
 control.textContent=solo?'모두 보기':'선택만 보기';
}
if(layerSlot)$('#layer-solo').onclick=()=>{
 solo=!solo;soloView=null;
 syncSolo();revision++;dirty=true;updateTransport();
};
function transformReadout(cue){
 const p=cue.placement??defaultPlacement;
 return 'X '+cue.offsetX+'  Y '+cue.offsetY+' px · '+Number((p.scale*100).toFixed(1))+'% · '+p.rotation+'°';
}
function drawPlacement(root,cue,coordinates,showPivot,scaleField){
 const panel=el('div',undefined,'placement');
 const placement=cue.placement??defaultPlacement;
 const status=el('output',transformReadout(cue));
 const heading=el('div',undefined,'placement-heading');
 heading.append(el('strong','캔버스 배치'),button('초기화',()=>edit(d=>{
  const target=d.cues.find(c=>c.id===cue.id);
  target.offsetX=target.offsetY=0;
  const part=effectById(cue.effect).part;
  if(part)target.placement=nativePlacement(part);else delete target.placement;
 },{keepTime:time})));
 const align=el('div',undefined,'align-actions');
 for(const [label,patch] of [['가로 정렬',{offsetX:0}],['세로 정렬',{offsetY:0}],['원점으로',{offsetX:0,offsetY:0}]]){
  align.append(button(label,()=>api.apply(cue.id,patch,time)));
 }
 const fields=coordinates??el('div',undefined,'placement-fields');
 const pivots=coordinates?el('div',undefined,'placement-fields'):fields;
 for(const [key,label,min,max,step] of [['scale','배치 배율',.1,4,.001],['rotation','회전 (°)',-180,180,.1],['pivotX','중심 X (px)',-512,512,.001],['pivotY','중심 Y (px)',-512,512,.001]]){
  const parent=key==='scale'&&scaleField?scaleField:key.startsWith('pivot')?pivots:fields;
  advancedInput(parent,label,placement[key],{min,max,step},value=>{
   const ok=edit(d=>{
    const target=d.cues.find(c=>c.id===cue.id);
    target.placement={...defaultPlacement,...target.placement,[key]:value};
   },{redraw:false,keepTime:time});
   return ok;
  });
 }
 panel.append(heading,status,fields);
 if(coordinates){
  const more=el('details',undefined,'placement-more');
  more.open=!!showPivot;
  more.append(el('summary','중심점 · 정렬'),pivots,align);
  panel.append(more);
 }else panel.append(align,el('p','효과를 끌어 이동하고 ↻로 회전, ↘로 크기를 조절하세요. 중심점은 회전과 크기의 기준입니다.','subtle'));
 root.append(panel);
}
function syncFlight(){
 if(!skillWorkspace)return;
 $('#flight-pattern').hidden=!!doc.scene;
 if(doc.scene)return;
 const pattern=doc.flight??defaultFlight;
 for(const key of Object.keys(defaultFlight)){
  const control=$('#pattern-'+key);
  control.value=pattern[key];
  control.onchange=()=>{
   if(!control.reportValidity()){control.value=pattern[key];return;}
   const value=key==='path'?control.value:Number(control.value);
   if(!edit(d=>{d.flight={...pattern,[key]:value};},{persistFirst:true,keepTime:time}))syncFlight();
  };
 }
 $('#pattern-interval').disabled=pattern.count===1;
 $('#pattern-summary').textContent=$('#pattern-path').selectedOptions[0].textContent+' · '+pattern.count+'발'+(pattern.links?' · 연쇄 '+pattern.links+'회':'');
}
function syncMode(){
 syncFlight();
 const layers=isLayerDocument(doc);
 document.body.classList.toggle('is-layers',layers);
 const caption=layers?'VFX 제작':'스킬 제작';
 $('#editing-title').textContent=caption;
 $('#editing-tip').textContent=layers?'재료를 골라 겹치고, 타임라인에서 시작 시간을 조절하세요.':'발사, 이동, 명중, 종료에 맞춰 효과를 배치하세요.';
 $('#timeline-name').textContent=layers?'레이어 타임라인':'조립 타임라인';
 const tabTitle='Pixel Studio · '+caption;
 if(document.title!==tabTitle)document.title=tabTitle;
 $('#create-vfx').textContent=layers?'＋ 파티클 레이어 만들기':'＋ 새 VFX 만들기';
 $('#focus-preview').textContent=layers?'선택 시점으로':'선택 효과 구간 보기';
 $('#new-document').hidden=layers;
 $('#empty-document').textContent=layers?'빈 레이어 작업 시작':'빈 조립으로 시작';
 $('#layer-empty').hidden=!layers||doc.cues.length>0;
 $('#composition-tip').textContent=layers?'레이어를 선택해 순서, 반복, 키프레임을 편집하세요.':'직접 만든 효과는 다른 구간이나 새 작업에 다시 쓸 수 있어요.';
 $('#save-assembly-label').textContent=layers?'레이어를 내 VFX에 보관':'전체 조립을 내 VFX에 보관';
 $('#export-composite').textContent=layers?'VFX 시트 ZIP 저장':doc.scene?'미리보기 시트 ZIP 저장':'고정 경로 시트 ZIP 저장';
 $('#composite-info').textContent=layers?'켜진 레이어의 위치와 시간을 한 장의 투명 PNG 시트에 담습니다. 재생기와 편집 원본이 포함된 ZIP을 다운로드합니다.':'보이는 효과의 위치와 타이밍을 투명 PNG 시트로 합칩니다. 투사체는 미리보기 경로를 그대로 따라갑니다. 재생기와 편집 원본도 포함됩니다.';
 $('#layer-add').disabled=doc.cues.length>=16;
 for(const btn of materialButtons)btn.disabled=doc.cues.length>=16;
 layerWorkspace?.sync(doc);skillWorkspace?.sync(doc,selected());syncSolo();
 syncSheetButtons();
 const following=doc.scene?[]:doc.cues.filter(c=>stageOf(c,doc)==='travel');
 const loop=$('#flight-loop');
 loop.hidden=!following.length;
 loop.disabled=following.every(c=>c.untilEnd);
 loop.textContent=loop.disabled?'✓ 비행 종료까지 반복 중':'비행 전체를 종료까지 반복';
}
function sync(resetSeeds=false){
 layerSeeds?.sync(resetSeeds);
 syncMode();
 const p=compiled.handoff.preview;
 if(canvas.width!==p.width)canvas.width=p.width;
 if(canvas.height!==p.height)canvas.height=p.height;
 canvas.style.aspectRatio=p.width+'/'+p.height;
 types.sync(doc,compiled.scenario);scene.update();timeline.draw();
 $('#document-name').value=doc.name;$('#undo').disabled=!history.length;
 $('#cue-count').textContent=doc.cues.length+'개';$('#focus-preview').disabled=!selected();updateTransport();
}
function previewDuration(){return previewEndTime(doc,compiled.scenario);}
function updateTransport(){
 timeline.scrub(time);scene.paint();
 $('#play').textContent=playing?'Ⅱ 일시정지':solo?'▶ 선택 재생':'▶ 전체 재생';
 const end=Math.max(previewDuration(),draft?time:0);
 $('#seek').max=end;$('#seek').value=time;
 $('#time').textContent=time.toFixed(2)+' / '+end.toFixed(2)+'초';
}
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
 const duration=cue.untilEnd?'종료까지 반복':Number(cue.duration.toFixed(3))+'초'+(cue.cycle?' 반복':'');
 return (cue.enabled?'켜짐':'꺼짐')+' · '+duration+(cue.delay?' · '+Number(cue.delay.toFixed(3))+'초 뒤 시작':'');
}
function drawComposition(){
 if(layerSlot)return; // Layer selection lives in the timeline.
 const stages=stagesFor(doc),root=$('#stage-list');
 root.replaceChildren();
 const custom={id:'custom',label:'고급 타이밍',hint:'기존 사건·위치 설정을 그대로 보존'};
 for(const stage of [...stages,custom]){
  const cues=doc.cues.filter(c=>displayStage(c,doc)===stage.id);
  if(stage===custom&&!cues.length)continue;
  const section=el('div',undefined,'stage');
  section.dataset.stage=stage.id;
  const heading=el('h3');
  heading.append(el('span',stage===custom?'!':String(stages.indexOf(stage)+1),'stage-number'),el('span',stageLabel(doc,stage)));
  section.append(heading,el('p',stageHint(doc,stage),'stage-hint'));
  for(const cue of cues){
   const b=button('',()=>api.select(cue.id,true));
   b.className='cue'+(!cue.enabled?' disabled':'');
   b.dataset.cueId=cue.id;
   b.setAttribute('aria-pressed',String(selectedId===cue.id));
   b.setAttribute('aria-label',cueTitle(cue)+' 수정');
   const text=el('span');
   text.append(el('strong',cueTitle(cue)),el('small',cueSummary(cue)));
   b.append(thumb(effectById(cue.effect),cue),text);
   section.append(b);
  }
  if(stage!==custom){
   const add=button('＋ 효과 추가',()=>openPicker({type:'add',stage:stage.id}),'add');
   add.disabled=doc.cues.length>=16;
   add.setAttribute('aria-label',stage.label+' 효과 추가');
   section.append(add);
  }else section.append(el('p','구간 선택을 직접 바꾸기 전에는 원래 설정을 변경하지 않습니다.','warning'));
  root.append(section);
 }
}
function slider(root,cue,option,label){const wrap=el('div',undefined,'option'),line=el('label',label),value=el('output',String(cue.options[option.key])+(option.unit?' '+option.unit:'')),input=el('input');input.type='range';input.min=option.min;input.max=option.max;input.step=option.step??1;input.value=cue.options[option.key];input.setAttribute('aria-label',label);input.dataset.optionKey=option.key;line.append(value);input.oninput=()=>{const n=Number(input.value);value.textContent=n+(option.unit?' '+option.unit:'');edit(d=>d.cues.find(c=>c.id===cue.id).options[option.key]=n,{redraw:false,coalesce:cue.id+option.key});};wrap.append(line,input);root.append(wrap);}
const simpleLabels={studioScale:'크기',radius:'본체 크기',size:'입자 크기',studioGlow:'빛 강도',glow:'빛 강도',studioOpacity:'선명도',opacity:'선명도'};
function paletteControl(root,cue,option){const wrap=el('div',undefined,'option');wrap.append(el('label',option.key==='palette'?'색상':option.label));if(option.type==='select'){const select=el('select');for(const value of option.values)select.add(new Option(({fire:'불꽃색',ice:'얼음색',violet:'보라색'})[value]??value,value));select.value=cue.options[option.key];select.setAttribute('aria-label','색상');select.onchange=()=>edit(d=>d.cues.find(c=>c.id===cue.id).options[option.key]=select.value);wrap.append(select);}else if(option.type==='palette'){const presets=el('div',undefined,'palette-presets');const presetColors={fire:['#4a1712','#ff650d','#fff3a6'],ice:['#121e4a','#18c9f4','#e5ffff'],violet:['#29124a','#d127ed','#ffe8ff']};for(const [key,label]of [['fire','불꽃색'],['ice','얼음색'],['violet','보라색']])presets.append(button(label,()=>edit(d=>{const c=d.cues.find(c=>c.id===cue.id),colors=presetColors[key],length=c.options[option.key].length;c.options[option.key]=Array.from({length},(_,i)=>{const t=i/(length-1)*2,a=Math.min(1,Math.floor(t)),u=t-a;return '#'+[1,3,5].map(p=>Math.round(parseInt(colors[a].slice(p,p+2),16)*(1-u)+parseInt(colors[a+1].slice(p,p+2),16)*u).toString(16).padStart(2,'0')).join('');});})));wrap.append(presets);const chips=el('div',undefined,'color-chips');cue.options[option.key].forEach((color,i)=>{const input=el('input');input.type='color';input.value=color;input.setAttribute('aria-label',option.label+' '+(i+1));input.oninput=()=>edit(d=>d.cues.find(c=>c.id===cue.id).options[option.key][i]=input.value,{redraw:false,coalesce:cue.id+option.key+i});chips.append(input);});wrap.append(chips);}else{const input=el('input');input.type='color';input.value=cue.options[option.key];input.setAttribute('aria-label',option.label);input.oninput=()=>edit(d=>d.cues.find(c=>c.id===cue.id).options[option.key]=input.value,{redraw:false,coalesce:cue.id+option.key});wrap.append(input);}root.append(wrap);}
function advancedInput(root,label,value,spec,onchange){
 const wrap=el('label',label),input=el(spec.type==='select'?'select':'input');
 if(spec.type==='select'){
  for(const v of spec.values)input.add(new Option(Array.isArray(v)?v[1]:({active:'바로 시작',original:'원본 시점 유지'})[v]??v,Array.isArray(v)?v[0]:v));
 }else{
  input.type=spec.type==='palette'?'text':spec.type==='boolean'?'checkbox':spec.type??'number';
  for(const k of ['min','max','step'])if(spec[k]!==undefined)input[k]=spec[k];
 }
 if(spec.type==='boolean')input.checked=value;else input.value=spec.type==='palette'?value.join(', '):value;
 // Imported durations may be exact frame fractions. Shorten only the display.
 if(layerSlot&&input.type==='number'&&spec.step==='any'){
  const rounded=Number(value.toFixed(4));
  if(rounded>=spec.min&&rounded<=spec.max)input.value=rounded;
 }
 input.setAttribute('aria-label',label);
 input.onchange=()=>{
  if(input.type==='number'&&!input.value.trim()){input.value=value;return;}
  const next=spec.type==='boolean'?input.checked:spec.type==='palette'?input.value.split(',').map(s=>s.trim()):input.type==='number'?Number(input.value):input.value;
  if(next!==value&&onchange(next))value=next;
 };
 wrap.append(input);root.append(wrap);
}
let refreshLayerTiming=null;
function adjustLayer(cue,part){
 playing=false;updateTransport();
 const client=createRenderClient();
 const initial=cueFocusTime(cue,compiled.scenario,adjustmentFrame(part))??time;
 openQuality({part,quality:cue.options.quality,groupLabel:'현재 작업',light:$('#background').value==='#d8dce3',
  frames:Math.max(1,Math.ceil(previewDuration()*30)),initial:Math.ceil(initial*30-1e-7),focus:true,
  build(group,quality){
   const document=clone(doc);
   for(const row of document.cues){
    if(row.id===cue.id){row.enabled=true;setQuality(row.options,quality);}
    else if(!group)row.enabled=false;
   }
   const view=compileGuidedDocument(document);
   return async(frame,bright)=>{
    const {rgba,width:w,height:h,stats}=await client.renderScenario(view.recipe,view.scenario.id,frame/30,{
     width:canvas.width,height:canvas.height,pass:'composite',background:bright?'#d8dce3':'#101722',pickRegions:true
    });
    const region=stats.regions.find(r=>r.id===cue.id&&!r.empty)??stats.regions.find(r=>r.id===cue.id);
    return {image:new ImageData(rgba,w,h),w,h,region};
   };
  },
  dispose(){client.dispose();},
  apply(q){
   const next=clone(doc);
   setQuality(next.cues.find(row=>row.id===cue.id).options,q);
   commit(next,{keepTime:time,persistFirst:true,message:qualityLabel(q)+' 적용 · 실행 취소로 되돌릴 수 있어요.'});
  }
 });
}
function ringPicker(cue,effect){
 const group=el('div',undefined,'ring-picker');
 group.append(el('strong','원본에서 가져온 고리','ring-heading'));
 for(const preset of ringPresets){
  const sample=applyRingPreset(createGuidedCue(cue.effect),preset.id);
  sample.options.style=cue.options.style;
  const pick=button(preset.name,()=>{
   const changed=edit(d=>applyRingPreset(d.cues.find(c=>c.id===cue.id),preset.id),
    {message:preset.name+' 적용 · 실행 취소로 이전 설정을 복원할 수 있어요.'});
   if(changed)$('#inspector [data-ring-preset="'+preset.id+'"]')?.focus({preventScroll:true});
  });
  pick.dataset.ringPreset=preset.id;
  pick.setAttribute('aria-pressed',String(cue.options.profile===preset.id));
  pick.title=preset.name+' · '+sample.duration.toFixed(2)+'초';
  pick.prepend(thumb(effect,sample));
  group.append(pick);
 }
 return group;
}
function materialPicker(cue,effect){
 const group=el('div',undefined,'material-picker');
 const hints={
  beam:'왼쪽에서 오른쪽으로 뻗습니다. 구체나 타격 효과와 겹치면 양끝 섬광을 숨기세요. 섬광 회전은 양끝의 빛살만 돌립니다.',
  glow:'아래 레이어가 가려지면 코어를 숨기세요. 빛살 회전은 0이면 고정되고 양수는 시계 방향, 음수는 반대 방향입니다.',
  body:'위성은 구체 앞뒤를 돕니다. 표면 움직임을 올리면 더 빨리 돕니다.',
  trail:'끝 높이로 꼬리를 휘고 물결 높이로 출렁임을 더하세요.',
  shards:'오른쪽은 0°, 위는 90°입니다. 낙하 거리가 음수면 위로 휩니다.',
  smoke:'가로 퍼짐을 줄이면 연기가 모입니다. 소멸은 연기 수명에 맞춰 시작됩니다.',
  ring:'고리가 2개 이상이면 시차로 간격을 조절하세요. 프리셋을 바꿔도 앞뒤 선택은 유지됩니다.'
 };
 function apply(sample,index){
  const changed=edit(d=>applyMaterialPreset(d.cues.find(c=>c.id===cue.id),sample),
   {message:sample.name+' 적용 · 실행 취소로 이전 설정을 복원할 수 있어요.'});
  if(changed)$('#inspector [data-material-preset="'+index+'"]')?.focus({preventScroll:true});
 }
 const heading=el('div',undefined,'ring-heading');
 const base={...createGuidedCue(cue.effect),name:'기본값'};
 const reset=button(effect.material==='ring'?'기본 고리':'기본값',()=>apply(base,'base'));
 if(effect.material==='ring')reset.dataset.ringPreset='base';
 reset.dataset.materialPreset='base';
 heading.append(el('strong','기본 프리셋'),reset);
 group.append(heading);
 const current=snapshotMaterial(cue,doc.seed);
 for(const [i,sample] of materialPresets(cue.effect).entries()){
  const pick=button(sample.name,()=>apply(sample,i));
  pick.dataset.materialPreset=i;
  pick.title=(sample.options.expansion??sample.options.style)+' · '+sample.duration.toFixed(2)+'초';
  const preview=applyMaterialPreset(structuredClone(current),sample);
  pick.prepend(materialThumb(effect,preview.options,preview.duration));
  group.append(pick);
 }
 group.append(el('small',hints[effect.material]));
 return group;
}
let refreshConversion=null;
function conversionPanel(cue,part){
 const profile=cue.originalPart?conversionFor(cue.originalPart):ringPresets.find(p=>p.reference===part?.id);
 if(!profile)return null;
 const panel=el('div',undefined,'conversion-panel');
 const note=el('small');
 if(cue.originalPart){
  const undo=button('분리 재료로 복원',()=>{
   if(!window.confirm(profile.name+'의 분리 재료와 전환 전 길이로 복원할까요? 고리 설정은 사라지고 현재 배치와 시작 시점은 유지됩니다.'))return;
   try{commit(restorePart(doc,cue.id),{persistFirst:true,message:'원래 분리 재료로 복원했습니다.'});}
   catch(error){notice(error.message);}
  });
  undo.id='restore-part';
  note.textContent=profile.name+'에서 전환한 고리입니다.';
  panel.append(note,undo);
 }else if(conversionFor(part.id)){
  const convert=button('지면 고리로 전환',()=>{
   try{commit(convertPart(doc,cue.id),{persistFirst:true,message:'고리 두께와 확산 속도를 조절해 보세요. 분리 재료로 다시 복원할 수 있습니다.'});}
   catch(error){notice(error.message);}
  });
  convert.id='convert-part';
  // Swapping a variant intentionally keeps the old clip length. Offer the
  // precise frame fraction instead of asking users to retype rounded seconds.
  const length=profile.frames/30;
  const resize=button('기본 길이 적용 · '+profile.frames+'프레임',()=>edit(d=>{
   d.cues.find(c=>c.id===cue.id).duration=length;
  },{persistFirst:true,message:'재생 길이를 기본값으로 맞췄습니다. 실행 취소로 되돌릴 수 있습니다.'}));
  resize.id='part-native-length';
  refreshConversion=current=>{
   const status=conversionStatus(current);
   convert.disabled=!status||!!status.reason;
   resize.hidden=current.duration===length;
   note.textContent=status?.reason??('기본 설정 '+profile.frames+'프레임 일치 · 이 레이어만 바뀝니다.');
  };
  refreshConversion(cue);
  panel.append(convert,note,resize);
 }else{
  note.textContent='처음 두 프레임의 빛 가림을 유지하기 위해 이 고리는 분리 재료로 사용합니다.';
  panel.append(note);
 }
 return panel;
}
function drawInspector(){
 refreshConversion=null;
 refreshLayerTiming=null;
 $('#export-selected-particle').hidden=!selected();
 $('#selected-export-info').hidden=!selected();
 const root=$('#inspector'),cue=selected();
 const timelineActions=layerSlot?$('#timeline-actions'):null;
 timelineActions?.replaceChildren();
 if(layerSlot&&root.dataset.cueId!==cue?.id)$('#layer-properties').scrollTop=0;
 const expanded=root.dataset.cueId===cue?.id && root.querySelector('.advanced')?.open;
 const previousKeys=root.dataset.cueId===cue?.id?root.querySelector('.layer-keys'):null;
 const showPivot=layerSlot&&root.dataset.cueId===cue?.id&&root.querySelector('.placement-more')?.open;
 root.dataset.cueId=cue?.id??'';root.replaceChildren();
 if(!cue){root.append(el('p',layerSlot?'재료를 추가하면 여기서 시작 시간, 크기와 색상을 바꿀 수 있어요.':'「＋ 효과 추가」에서 시작하세요.','empty'));return;}const effect=effectById(cue.effect),head=el('div',undefined,'selected-title'),text=el('div');text.append(el('h3',titleOf(effect)),el('p',effect.part?effect.part.roleName+(cue.options.quality?' · '+qualityLabel(cue.options.quality):''):effect.material?cue.options.style:'이 효과 하나만 수정합니다'));head.append(thumb(effect,cue),text);root.append(head);
 let settings,appearance;
 if(effect.part){
  const control=variantControl(effect.part,next=>{
   try{
    commit(changeMaterialVariant(doc,cue.id,next),{persistFirst:true,message:next.title+' · '+next.label+' 적용'});
    root.querySelector('.variant-control select').focus({preventScroll:true});
   }catch(error){notice(error.message);return false;}
  });
  if(control){
   settings=el('div',undefined,'variant-settings');
   appearance=el('div',undefined,'variant-appearance');
   settings.append(control,appearance);
   root.append(settings);
  }
 }
 const conversion=conversionPanel(cue,effect.part);
 if(conversion)(settings??root).append(conversion);
 if(qualityDescription(effect.part?.id)){
  const adjust=button('보정 강도 조절',()=>adjustLayer(cue,effect.part),'adjust-quality');
  adjust.id='layer-quality';(settings??root).append(adjust);
 }
 const advanced=el('details',undefined,'advanced');
 advanced.open=!!expanded;
 advanced.append(el('summary',layerSlot?'고급 편집 · 합성, 노드, 원본 옵션':effect.part?'반복 · 재생 기준 · 원본 옵션':'고급 설정 · 시간 / 위치 / 원본 옵션'));
 const actions=el('div',undefined,'inspector-actions');
 const nodes=button('노드로 편집',openNodes);nodes.id='edit-nodes';actions.append(nodes);
 const toggle=button(cue.enabled?'켜짐 ✓':'꺼짐',()=>edit(d=>d.cues.find(c=>c.id===cue.id).enabled=!cue.enabled));
 toggle.setAttribute('aria-pressed',String(cue.enabled));
 actions.append(button('다른 효과로 교체',()=>openPicker({type:'replace',cueId:cue.id})));
 if(layerSlot){
  nodes.textContent=effect.particle?'입자 · 노드 편집':'노드로 편집';
  advanced.append(actions);
 }else{actions.append(toggle);root.append(actions);}
 if(effect.sourceKind==='frames'){
  const src=stageSource(doc,cue.effect).document;
  root.append(el('p','렌더링한 '+src.frames.length+'프레임 · '+src.fps+' fps · 노드에서 불투명도와 발광을 조절하세요.','subtle'));
 }
 if(effect.particle||['studio','frames'].includes(effect.sourceKind))(layerSlot?advanced:root).append(vfxSavePanel(stageSource(doc,cue.effect).document));
 if(!layerSlot){
  const stage=el('div',undefined,'option'),select=el('select'),phase=displayStage(cue,doc);
  const routes=stagesFor(doc);
  select.setAttribute('aria-label','효과 구간');
  if(phase==='custom')select.add(new Option('고급 타이밍 유지','custom'));
  for(const route of routes)select.add(new Option(stageLabel(doc,route),route.id));
  select.value=phase;
  select.onchange=()=>{
   if(select.value!=='custom')edit(d=>applyStage(d.cues.find(c=>c.id===cue.id),select.value,d),{message:'구간의 시작 사건과 위치를 함께 바꿨어요.'});
  };
  stage.append(el('label','언제 보일까요?'),select);
  if(phase!=='custom')stage.append(el('p',stageHint(doc,routes.find(s=>s.id===phase),cue),'subtle'));
  root.append(stage);
 }
 refreshLayerTiming=layerControls(root,doc,cue,{
  read:api.read,seek:api.seek,previousKeys,actions:timelineActions,advanced:layerSlot?advanced:null,
  change(action,delta){
   try{
    const next=changeLayer(doc,cue.id,action,delta);
    commit(next.document,{focusId:next.cueId,persistFirst:true});return true;
   }catch(error){notice(error.message);return false;}
  },
  update(fn,keepTime=layerSlot?time:null){return edit(d=>fn(d.cues.find(c=>c.id===cue.id)),{keepTime,persistFirst:true});}
 });
 const layerPanel=layerSlot?root.querySelector('.layer-controls'):null;
 if(layerSlot)timelineActions.prepend(toggle);
 // Timing is always editable in layer mode, even for particle and imported effects.
 const personal=supportsPreset(effect.id);
 const timing=layerSlot||effect.part||personal?el('div',undefined,'placement-fields part-timing'):advanced;
 const coordinates=layerSlot?el('div',undefined,'placement-fields'):null;
 if(layerSlot||personal)root.append(timing);
 // A changed start or duration affects group timing and keyframe seeking.
 const set=(k,v)=>edit(d=>d.cues.find(c=>c.id===cue.id)[k]=v,{redraw:false,keepTime:layerSlot&&k.startsWith('offset')?time:null});
 for(const [k,label,min,max,step]of [['delay','시작을 늦추기 (초)',0,effect.delayLimit??3,effect.part?'any':.01],['duration','보이는 시간 (초)',effect.minDuration??.05,cueDurationLimit(effect),effect.sourceKind||effect.material||effect.part?'any':.01],['offsetX','가로 위치',-128,128,1],['offsetY','세로 위치',-128,128,1]])advancedInput(coordinates&&k.startsWith('offset')?coordinates:timing,label,cue[k],{min,max,step},v=>set(k,v));
 if(personal){
  settings=el('div',undefined,'material-controls');
  settings.append(materialPicker(cue,effect));
  if(effect.material==='ring')settings.append(ringPicker(cue,effect));
  settings.append(personalPresets.view());
  root.append(settings);
 }
 drawPlacement(root,cue,coordinates,showPivot,appearance);
 const materialSelects=effect.material?effect.options.filter(o=>o.type==='select'):[];
 if(materialSelects.length){
  const shape=el('div',undefined,'material-inspector');
  for(const option of materialSelects){
   advancedInput(shape,option.label,cue.options[option.key],option,
    value=>edit(d=>d.cues.find(c=>c.id===cue.id).options[option.key]=value));
  }
  (settings??root).append(shape);
 }
 const palettes=paletteOptions(effect).slice(0,effect.material?undefined:1);
 const colors=()=>{for(const option of palettes)paletteControl(appearance??settings??root,cue,option);};
 // Keep the two swatches together next to the shape and ending selectors.
 if(personal)colors();
 const simple=effect.material?effect.options.filter(o=>o.type==='number'):easyOptions(effect);
 for(const option of simple)slider(settings??root,cue,option,effect.material||effect.part?option.label:simpleLabels[option.key]??option.label);
 if(!personal)colors();
 if(!effect.sourceKind&&!palettes.length)root.append(el('p','이 효과에는 바꿀 수 있는 색상 옵션이 없습니다.','subtle'));

 if(effect.part){
  (settings??root).append(el('p','흰색을 선택하면 원래 색으로 돌아갑니다.','subtle'));
  if(!layerSlot)root.append(timing);
 }
 const handled=new Set([...simple,...palettes,...materialSelects].map(o=>o.key));
 for(const o of effect.options.filter(o=>!handled.has(o.key)&&!(layerSlot&&o.key==='seed')))advancedInput(advanced,o.label,cue.options[o.key],o,v=>edit(d=>d.cues.find(c=>c.id===cue.id).options[o.key]=v,{redraw:false}));
 if(layerSlot)root.append(layerPanel);
 else advanced.append(el('p','현재 사건: '+cue.trigger+' / 위치: '+cue.attachment+(cue.reason?' / 종료 이유: '+cue.reason:'')+'. 안내형 조립기에서 사건을 세밀하게 편집할 수 있습니다.'));
 advanced.append(el('p','크기·시간의 극단적인 조합은 효과를 자를 수 있습니다. 원본 자체의 여러 동작을 구간별로 분리하는 기능은 아닙니다.'));
 if(effect.unsupportedOptions?.length)advanced.append(el('p','미지원 원본 옵션: '+effect.unsupportedOptions.map(o=>typeof o==='string'?o:o.key+' ('+o.reason+')').join(' · ')));
 const reset=button('이 효과 옵션을 기본값으로',()=>edit(d=>d.cues.find(c=>c.id===cue.id).options=clone(createGuidedCue(cue.effect,cue.id).options)), '');reset.style.marginTop='14px';if(!effect.sourceKind)advanced.append(reset);root.append(advanced);
 const remove=button(layerSlot?'레이어 삭제':'효과 삭제',()=>edit(d=>{d.cues=d.cues.filter(c=>c.id!==cue.id);pruneStageSources(d);},{message:'효과를 삭제했어요. 실행 취소로 되돌릴 수 있습니다.'}),'danger');if(layerSlot)timelineActions.append(remove);
 else{remove.style.marginTop='20px';root.append(remove);}
}
function startCreation(stage){
 const original=doc;
 const draft=createParticleLabDocument();
 draft.id='vfx-'+crypto.randomUUID();
 draft.name='';
 playing=false;updateTransport();
 graph.open({
  particle:true,value:draft,uses:0,name:'새 VFX 만들기',createStage:stage,stages:stagesFor(doc),
  apply(input,local,creation){
   if(doc!==original)throw Error('작업이 변경되었습니다. 다시 열어 주세요.');
   const effect=namedVfx(input,creation.name);
   if(!effect.emitters.some(e=>e.enabled))throw Error('출력할 레이어를 하나 이상 연결하세요.');
   if(creation.onlySave){
    saveVfx(localStorage,effect,effect.name);
    notice('「'+effect.name+'」 보관 완료 · ＋ 효과 추가에서 다시 쓸 수 있어요.');
    return;
   }
   const result=placeSource(doc,effect,creation.stage);
   // Validate both limits before writing either the stage or the reusable copy.
   compileGuidedDocument(result.document);
   serializeGuidedDocument(result.document);
   if(creation.save)saveVfx(localStorage,effect,effect.name);
   commit(result.document,{focusId:result.cueId,message:'「'+effect.name+'」을 '+(creation.save?'보관하고 ':'')+'구간에 추가했습니다.'});
  }
 });
}
function openParts(mode={type:'add'},token){
 playing=false;updateTransport();parts.open(doc,{...mode,routes:stagesFor(doc)},token);
}
$('#open-library').onclick=()=>openParts();

$('#picker-library').onclick=()=>{const mode=pickerMode;closePicker();openParts(mode);};
$('#open-materials').onclick=()=>{playing=false;updateTransport();mixer.open(doc,isLayerDocument(doc)?{type:'add',stage:'impact'}:undefined);};
$('#flight-loop').onclick=()=>edit(d=>{
 for(const c of d.cues)if(stageOf(c,d)==='travel'&&!c.untilEnd){c.untilEnd=true;c.cycle??=c.duration;}
},{message:'비행 레이어가 대상이 끝날 때까지 반복됩니다.',persistFirst:true});
$('#picker-materials').onclick=()=>{const mode=pickerMode;closePicker();mixer.open(doc,mode);};
$('#create-vfx').onclick=()=>startCreation('impact');
$('#picker-create').onclick=()=>{
 const stage=pickerStage();
 closePicker();
 startCreation(stage);
};
function openNodes(){
 const cue=selected();
 const source=stageSource(doc,cue.effect),effect=effectById(cue.effect);
 const original=doc;
 playing=false;updateTransport();
 const adapter=effect.sourceKind==='frames'?frameNode:effect.sourceKind==='skeleton'?skeletonNode:effect.sourceKind==='studio'?studioNode:null;
 const sourceNode=adapter?.(source.document,cue);
 graph.open({particle:effect.particle,value:sourceNode?.value??source?.document??cue,name:titleOf(effect),options:sourceNode?.options??effect.options,
  uses:source?doc.cues.filter(c=>c.effect===source.id).length:1,
  build:sourceNode?.build??(draft=>createCatalogCueProject(draft,draft.group?.seed??original.seed)),
  apply(draft,local){
   if(doc!==original)throw Error('작업이 변경되었습니다. 노드 창을 다시 여세요.');
   const next=clone(doc);
   let copied=false;
   if(source){
    if(!sourceNode||Object.keys(draft.options).some(key=>draft.options[key]!==sourceNode.value.options[key])){
     const dest=local?detachStageSource(next,cue.id):stageSource(next,cue.effect);
     dest.document=sourceNode?sourceNode.materialize(draft):clone(draft);
     copied=dest.id!==source.id;
    }
    if(sourceNode)next.cues.find(c=>c.id===cue.id).enabled=draft.enabled;
   }else{
    const target=next.cues.find(c=>c.id===cue.id);
    target.options=clone(draft.options);target.enabled=draft.enabled;
   }
   commit(next,{focusId:cue.id,keepTime:layerSlot?time:null,message:copied?'이 구간용 복제본에 적용했습니다.':'노드 변경을 적용했습니다.'});
  }
 });
}
function clearCandidate(){
 library.cancel();
 candidateRevision++;candidateId=null;candidateProject=null;candidateReady=false;candidateAssembly=null;
 $('#assembly-action-error').hidden=true;
 $('#group-vfx-assembly').hidden=true;
 $('#open-vfx-assembly').hidden=true;$('#expand-vfx-assembly').hidden=true;
 candidateRenderer.cancel();
 $('#confirm-pick').disabled=true;$('#confirm-pick').textContent='선택 적용';
 $('#candidate-name').textContent='효과를 골라 보세요';$('#candidate-description').textContent='';$('#candidate-status').textContent='';
 const preview=$('#candidate-canvas');preview.getContext('2d').clearRect(0,0,preview.width,preview.height);
}
const searchHint=$('#effect-search').placeholder;
function openPicker(mode){
 playing=false;updateTransport();pickerMode=mode;clearCandidate();
 const stage=stagesFor(doc).find(s=>s.id===mode.stage);
 $('#picker').classList.toggle('shelf-only',!!mode.shelf);
 $('#picker-destination').hidden=true;
 $('#picker').classList.toggle('example-only',!!mode.example);
 $('#effect-search').placeholder=mode.shelf?'보관한 이름 검색':searchHint;
 if(mode.example){
  $('#picker-title').textContent='효과 예제';
  $('#picker-explanation').textContent='재생 모습을 확인하고 현재 VFX에 레이어로 추가하세요.';
  selectCandidate(mode.example);
  $('#picker').showModal();
  return;
 }
 library.load();
 $('#picker-create').hidden=mode.type!=='add';
 $('#picker-materials').textContent=mode.type==='replace'?'재료로 교체':'재료 추가';
 $('#picker-title').textContent=mode.type==='add'?stage.label+' · 효과 추가':'선택한 효과 하나 교체';
 $('#picker-explanation').textContent=mode.type==='add'?'미리 본 뒤 추가하세요. 이미 들어간 효과는 유지됩니다.':'시간·구간·위치는 유지하고, 선택한 효과와 옵션만 바꿉니다. 다른 효과는 그대로 둡니다.';
 if(mode.shelf){
  $('#picker-title').textContent='내 VFX';
  $('#picker-skill').value='current';
  destination(doc,mode.stage);
  $('#picker-explanation').textContent=layerSlot?'미리 본 뒤 제작 중인 VFX에 추가하세요.':'대상 스킬과 발동 시점을 확인한 뒤 추가하세요. 적용 전에는 스킬이 바뀌지 않습니다.';
 }
 $('#effect-search').value='';$('#effect-category').value='all';$('#effect-kind').value='all';
 $('#effect-component').value=pickerComponents.some(c=>c.id===initialComponent)?initialComponent:'all';
 $('#effect-scope').value=isLayerDocument(doc)||pickerStage()==='custom'?'all':'recommended';
 drawCatalog();$('#picker').showModal();
 if(mode.shelf)$('#effect-search').focus();
}
function closePicker(){
 $('#picker').close();
 if(pickerMode?.shelf){
  $('#shelf-mode').removeAttribute('aria-current');
  $(layerSlot?'#layer-mode':'#skill-mode').setAttribute('aria-current','page');
  document.title='Pixel Studio · '+$('#editing-title').textContent;
 }
 pickerMode=null;
 clearCandidate();
}

// Keep the current draft and its undo stack when opening the shared selection dialog.
function openShelf(requested){
 const active=selected();
 const stage=typeof requested==='string'?requested:active?displayStage(active,doc):'impact';
 openPicker({type:'add',stage:stagesFor(doc).some(s=>s.id===stage)?stage:'impact',shelf:true});
 $(layerSlot?'#layer-mode':'#skill-mode').removeAttribute('aria-current');
 $('#shelf-mode').setAttribute('aria-current','page');
 document.title='Pixel Studio · 내 VFX';
}
const targetDocument=()=>pickerMode?.target??doc;
$('#picker-skill').onchange=()=>{
 if(layerSlot||!pickerMode?.shelf)return;
 pickerMode.target=$('#picker-skill').value==='new'
   ?{...createStarterSkill(),id:'stage-'+crypto.randomUUID(),name:'새 파이어볼'}:null;
 destination(targetDocument(),pickerMode.stage);
 $('#picker-timing').onchange();
};
$('#picker-timing').onchange=()=>{
 if(!pickerMode?.shelf)return;
 pickerMode.stage=$('#picker-timing').value;
 if(candidateId){
  syncCandidateActions();
 }
};
function pickerStage(){return pickerMode?.stage??displayStage(doc.cues.find(c=>c.id===pickerMode?.cueId)??{},doc);}
function drawCatalog(){
 if(pickerMode?.example)return;
 const q=$('#effect-search').value.toLowerCase().trim(),cat=$('#effect-category').value,kind=$('#effect-kind').value,component=$('#effect-component').value,stage=pickerStage(),scope=$('#effect-scope').value;
 const stageLabel=stagesFor(doc).find(s=>s.id===stage)?.label??'고급 타이밍';
 $('#component-hint').textContent=capabilityMessage(component)+' 포함 요소를 골라도 해당 요소만 추출하지 않고 효과 전체를 추가합니다. 구간 추천은 사용 제안이며 자동 분해·충돌 보장이 아닙니다.';
 const mine=$('#particle-picks');mine.replaceChildren();
 function matchesFilters(effect){
  return matchesComponent(effect,component)
   &&(kind==='all'||effectMetadata(effect).primaryKind===kind)
   &&(cat==='all'||(effect.category??'studio')===cat)
   &&(effectSearchText(effect)+' '+titleOf(effect)).toLowerCase().includes(q);
 }
 if(pickerMode?.shelf){
  const byName=effect=>effect.label.toLowerCase().includes(q);
  if(candidateId&&!library.visible(candidateId,byName))clearCandidate();
  const count=library.draw(byName,candidateId);
  $('#picker').classList.toggle('no-matches',!count);
  mine.hidden=true;
  $('#effect-results').textContent=count?'보관한 효과 '+count+'개':q?'검색된 효과가 없어요.':'보관한 효과가 없습니다.';
  const grid=$('#effect-grid');
  grid.replaceChildren();
  if(!count&&q)grid.append(button('검색어 지우기',()=>{$('#effect-search').value='';drawCatalog();$('#effect-search').focus();}));
  if(!count&&!q){
   const create=el('a','VFX 제작으로 이동 →');
   create.href='easy.html?layers=1';
   if(layerSlot)create.onclick=event=>{event.preventDefault();closePicker();$('#open-library').focus();};
   grid.append(create);
  }
  return;
 }
 const sources=stageSources(doc).map(source=>effectById(source.id)).filter(matchesFilters);
 function recommended(e){
  if(!doc.scene)return isStageRecommended(e,stage);
  const kind=effectMetadata(e).primaryKind;
  if(stage==='travel')return ['cast','magic','particles'].includes(kind);
  if(stage==='impact')return ['impact','magic'].includes(kind);
  return isStageRecommended(e,stage)&&kind!=='projectile';
 }
 const effects=catalog.effects.filter(e=>matchesFilters(e)&&(scope==='all'||recommended(e)));
 if(candidateId&&!library.visible(candidateId,matchesFilters)&&!sources.some(e=>e.id===candidateId)&&!effects.some(e=>e.id===candidateId))clearCandidate();
 const savedCount=library.draw(matchesFilters,candidateId);
 mine.hidden=!sources.length;
 if(sources.length){
  mine.append(el('h3','현재 조립에서 원본 공유'));
  for(const source of sources){
   const pick=button(titleOf(source),()=>selectCandidate(source.id));
   pick.setAttribute('aria-pressed',String(candidateId===source.id));mine.append(pick);
  }
 }
 effects.sort((a,b)=>Number(recommended(b))-Number(recommended(a)));
 $('#effect-results').textContent=(savedCount?'내 VFX '+savedCount+'개 · ':'')+(sources.length?'현재 조립 '+sources.length+'개 · ':'')+'기본 목록 현재 '+effects.length+'개 / 전체 '+catalog.effects.length+'개 · '+(scope==='recommended'?stageLabel+' 추천':'모든 구간')+' · 카드를 눌러 미리보기';
 const root=$('#effect-grid');root.replaceChildren();
 for(const e of effects){const m=effectMetadata(e),b=button('',()=>selectCandidate(e.id),'effect-card');b.dataset.effect=e.id;b.setAttribute('aria-pressed',String(candidateId===e.id));b.setAttribute('aria-label',titleOf(e)+' 미리보기');b.append(thumb(e),el('strong',titleOf(e)),el('small','주요 종류: '+m.primaryLabel),el('small','포함: '+componentLabels(e)),el('small','효과 전체 추가 · 부품 분리 아님'));if(recommended(e))b.append(el('small',stageLabel+' 추천','used'));const count=doc.cues.filter(c=>c.effect===e.id).length;b.append(el('small',count?'내 작업에 '+count+'개 있음':(e.upstream?'pixelfx 원본':'Studio 프리셋'),count?'used':''));root.append(b);}
 if(!effects.length&&!sources.length&&!savedCount){root.append(el('p','현재 조건에 맞는 효과가 없어요. 구간·포함 요소·속성 조건을 초기화하거나 검색어를 바꿔 보세요.','empty'));root.append(button('필터 초기화 · 전체 보기',()=>{$('#effect-search').value='';$('#effect-category').value='all';$('#effect-component').value='all';$('#effect-kind').value='all';$('#effect-scope').value='all';drawCatalog();}));}
}
function canInsert(count=1){
 return pickerMode.type!=='add'||targetDocument().cues.length+count<=16;
}
function syncCandidateActions(){
 const input=library.get(candidateId),assembly=isAssemblyVfx(input);
 const target=targetDocument(),add=pickerMode.type==='add';
 const route=add?stagesFor(target).find(s=>s.id===pickerMode.stage):null;
 const confirm=$('#confirm-pick'),group=$('#group-vfx-assembly'),expand=$('#expand-vfx-assembly');
 const description=$('#candidate-description');
 $('#assembly-action-error').hidden=true;
 confirm.disabled=!candidateReady||!canInsert();
 confirm.textContent=add?stageLabel(target,route)+'에 추가':'이 효과로 교체';
 let hint='';
 if(assembly){
  const canGroup=add&&(isLayerDocument(input)||input.scene?.type==='burst');
  const canExpand=add&&!isLayerDocument(target)&&!isLayerDocument(input);
  group.hidden=!canGroup;
  expand.hidden=!canExpand;
  group.disabled=expand.disabled=!canInsert(input.cues.length);
  $('#open-vfx-assembly').hidden=false;
  confirm.textContent=add?(canGroup?'프레임 한 줄로 합쳐 추가':stageLabel(target,route)+' · 한 줄로 추가'):'한 줄로 교체';
  hint=add?'한 줄로 합치면 보이는 효과와 경로가 고정됩니다.':'한 줄로 합쳐 교체하고 기존 위치와 길이를 유지합니다.';
  if(canGroup)hint='편집 묶음은 각 레이어의 지연을 유지합니다. '+hint;
  if(canExpand)hint+=' 펼치기는 선택한 시점과 관계없이 원래 구간을 따릅니다.';
  if((canGroup||canExpand)&&group.disabled)hint+=' '+input.cues.length+'줄을 더하면 16줄을 넘습니다.';
 }else{
  const e=library.describe(candidateId)??effectById(candidateId);
  const kind=e.particle?'파티클':e.sourceKind==='studio'?'고급 효과':componentLabels(e);
  hint=e.description+' / 구성: '+kind+' / 이 효과 전체가 추가됩니다. 포함 요소를 따로 분리하지 않습니다.';
 }
 if(!canInsert())hint='이미 16줄을 사용했습니다. '+(pickerMode.shelf&&!layerSlot?'새 파이어볼을 선택하거나 ':'')+'기존 줄을 줄인 뒤 추가하세요.';
 description.textContent=hint;
}
function selectCandidate(id){
 clearCandidate();
 candidateId=id;candidateTime=0;lastCandidate=0;
 const e=library.describe(id)??effectById(id);
 const input=library.get(id);
 $('#candidate-name').textContent=titleOf(e);
 $('#candidate-status').textContent='미리보기 불러오는 중…';$('#confirm-pick').disabled=true;
 syncCandidateActions();
 if(isAssemblyVfx(input)){
  previewAssembly(input,candidateRevision);
 }else{
  candidateProject=e.sourceKind?stageProject(input?{document:input}:stageSource(doc,id)):createCatalogCueProject(createGuidedCue(id),doc.seed);
  if(e.sourceKind)candidateTime=Math.min(.3,candidateProject.duration/2);
 }
 drawCatalog();
}
async function previewAssembly(input,epoch){
 try{
  const prepared=await prepareAssembly(input,candidateRenderer,(index,total,fps)=>{
   if(epoch!==candidateRevision)throw Error('취소됨');
   $('#candidate-status').textContent=(fps?fps+'fps로 합치는 중':'조립 확인 중')+' · '+index+' / '+total;
  });
  if(epoch!==candidateRevision)return;
  candidateProject=stageProject({document:prepared.document});
  candidateTime=prepared.firstVisible;
  candidateAssembly=prepared;
 }catch(error){
  if(epoch===candidateRevision)$('#candidate-status').textContent='한 줄로 합칠 수 없습니다. '+error.message+' 조립 복사본은 열 수 있어요.';
 }
}
function showPickerError(error){
 if(!isAssemblyVfx(library.get(candidateId))){
  $('#vfx-import-status').textContent=error.message;
  return;
 }
 const message=$('#assembly-action-error');
 message.textContent=error.name==='QuotaExceededError'?'저장 공간이 부족해 적용하지 못했습니다. 현재 작업은 그대로입니다.':error.message;
 message.hidden=false;
}
// Cross-workspace opens go through the destination editor. Each slot keeps
// its own backup, undo history and optimistic storage check.
function transferWorkspace(input){
 const layers=isLayerDocument(input);
 if(layers===layerSlot)return false;
 const title=layers?'VFX 제작':'스킬 제작';
 if(!window.confirm(title+'에서 「'+input.name+'」을 열까요? 그곳의 이전 작업을 백업하고 현재 작업은 그대로 유지합니다.'))return true;
 if(!saveLocal())throw Error('현재 작업을 자동 저장할 수 없습니다. 먼저 작업 파일을 보관하세요.');
 const token=crypto.randomUUID();
 sessionStorage.setItem('pixel-vfx-studio.open.'+token,serializeGuidedDocument(input));
 window.location.href='easy.html?'+(layers?'layers=1&':'')+'open='+token;
 return true;
}
$('#open-vfx-assembly').onclick=()=>{
 const input=library.get(candidateId);
 try{
  if(!isAssemblyVfx(input)||transferWorkspace(input)||!window.confirm('현재 작업을 백업하고 「'+input.name+'」의 편집용 복사본을 열까요? 실행 취소로 돌아올 수 있어요.'))return;
  commit(input,{focusId:input.cues.find(c=>c.enabled)?.id,replace:true,message:'조립 복사본을 열었어요. 보관본은 유지됩니다.'});
  closePicker();
 }catch(error){showPickerError(error);}
};
function applyPicked(result,options){
 if(pickerMode.target){
  if(!window.confirm('현재 스킬 「'+doc.name+'」을 백업하고 새 파이어볼로 바꿀까요?'))return;
 }
 commit(result.document,{focusId:result.cueId,replace:!!pickerMode.target,persistFirst:!!pickerMode.target||!!library.get(candidateId),...options});
 closePicker();
}
$('#group-vfx-assembly').onclick=()=>{
 const input=library.get(candidateId);
 if(!input||pickerMode?.type!=='add')return;
 try{
  const result=expandAssembly(targetDocument(),input,{atStage:pickerMode.stage});
  applyPicked(result,{message:'「'+input.name+'」 묶음을 추가했어요. 각 레이어를 편집할 수 있습니다.'});
 }catch(error){showPickerError(error);}
};
$('#expand-vfx-assembly').onclick=()=>{
 const input=library.get(candidateId);
 if(!isAssemblyVfx(input)||pickerMode?.type!=='add')return;
 if(!window.confirm('숨긴 줄까지 '+input.cues.length+'줄을 원래 구간별로 추가할까요? 현재 조립의 구간 시간과 시드를 따릅니다.'))return;
 try{
  const result=expandAssembly(targetDocument(),input);
  applyPicked(result,{message:'편집 가능한 '+input.cues.length+'줄을 추가했어요.'});
 }catch(error){showPickerError(error);}
};
function candidateStatus(){
 if(!candidateAssembly)return '원본 단독 미리보기 · 적용 전';
 const {document,clipped,condition}=candidateAssembly;
 return (condition?condition+' · ':'')+'한 줄 미리보기 · '+document.frames.length+'프레임 · '+document.fps+'fps'+(clipped?' · 화면 가장자리 잘림 주의':'');
}
function assemblyFocus(result,prepared){
 const cue=result.document.cues.find(c=>c.id===result.cueId);
 const scenario=pickerMode?.target?compileGuidedDocument(result.document).scenario:compiled.scenario;
 const window=guidedCueWindows(cue,scenario.events).next().value;
 if(!window||!cue.enabled)return null;
 // Detached effects fit the row duration. Following effects end with their owner.
 const rate=cue.attachment==='follow'?1:cue.duration/prepared.document.duration;
 for(const at of [prepared.focusTime,prepared.firstVisible]){
  const time=window.start+at*rate;
  if(time<window.end)return time;
 }
 return null;
}
$('#confirm-pick').onclick=()=>{
 if(!candidateReady||!candidateId||!pickerMode||!canInsert())return;
 try{
  const input=library.get(candidateId);
  if(candidateAssembly?.document.fps<30&&!window.confirm('용량에 맞춰 '+candidateAssembly.document.fps+'fps로 합쳤습니다. 미리 본 결과를 사용할까요?'))return;
  const result=candidateAssembly ? applyAssembly(targetDocument(),candidateAssembly,pickerMode)
   : input ? applySource(targetDocument(),input,pickerMode)
   : pickerMode.type==='add' ? addEffect(doc,candidateId,pickerMode.stage)
   : replaceEffect(doc,pickerMode.cueId,candidateId);
  const label=pickerMode.type==='add'?'효과를 추가했어요.':'선택 효과를 교체했어요.';
  const keepTime=candidateAssembly?assemblyFocus(result,candidateAssembly):null;
  applyPicked(result,{message:label,keepTime});
 }catch(e){showPickerError(e);}
};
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
async function render(){
 if(pending||!dirty)return;
 pending=true;dirty=false;
 const epoch=revision,preview=draft;
 try{
  let view=seedView?.compiled??compiled;
  // Solo affects the preview alone, never the persisted document or exports.
  if(solo&&!preview&&soloView)view=soloView;
  else if(preview||solo){
   const next=clone(seedView?.doc??doc);
   if(preview?.patches){
    for(const row of next.cues)if(preview.patches.has(row.id))Object.assign(row,preview.patches.get(row.id));
   }else if(preview)Object.assign(next.cues.find(c=>c.id===preview.id),preview.patch);
   if(solo)for(const cue of next.cues)if(!(batch?.has(cue.id)??(cue.id===selectedId)))cue.enabled=false;
   view=compileGuidedDocument(next);
   if(solo&&!preview)soloView=view;
  }
  const result=await renderer.renderScenario(view.recipe,view.scenario.id,time,{
   width:canvas.width,height:canvas.height,pass:'composite',background:$('#background').value,pickRegions:true
  });
  if(epoch!==revision){
   dirty=true;
   if(!preview||preview.id!==draft?.id)return;
  }
  ctx.putImageData(new ImageData(result.rgba,result.width,result.height),0,0);
  lastState=result.state;lastStats=result.stats;scene.paint(result.stats.regions);
  $('#scene-error').hidden=true;
  $('#scene-stats').textContent=(solo?'선택 레이어만 보는 중':doc.cues.filter(c=>c.enabled).length+'개 효과 켜짐')+(result.stats.colorPixels||result.stats.lightPixels?'':' · 현재 시간에는 보이는 효과 없음');
 }catch(e){
  if(epoch===revision){
   playing=false;$('#scene-error').hidden=false;
   $('#scene-error').textContent='미리보기를 멈췄어요: '+e.message+' 선택 효과 구간 보기로 다시 시도하세요.';
   updateTransport();
  }
 }finally{pending=false;}
}
async function renderCandidate(now){if(!pickerMode||!candidateProject||candidatePending)return;if(lastCandidate&&now-lastCandidate<65)return;lastCandidate=now;candidatePending=true;const epoch=candidateRevision;try{const r=await candidateRenderer.render(candidateProject,candidateTime,{pass:'composite',background:'#101722'});if(epoch!==candidateRevision)return;const c=$('#candidate-canvas'),cx=c.getContext('2d'),tmp=document.createElement('canvas');tmp.width=r.width;tmp.height=r.height;tmp.getContext('2d').putImageData(new ImageData(r.rgba,r.width,r.height),0,0);cx.fillStyle='#101722';cx.fillRect(0,0,256,256);cx.imageSmoothingEnabled=false;const scale=Math.min(256/r.width,256/r.height);cx.drawImage(tmp,(256-r.width*scale)/2,(256-r.height*scale)/2,r.width*scale,r.height*scale);candidateTime=(candidateTime+.07)%(candidateProject.duration+.35);candidateReady=true;$('#confirm-pick').disabled=!canInsert();$('#candidate-status').textContent=candidateStatus();}catch(e){if(epoch===candidateRevision){candidateReady=false;candidateProject=null;$('#confirm-pick').disabled=true;$('#candidate-status').textContent='이 효과 미리보기 실패: '+e.message;}}finally{candidatePending=false;}}
function tick(now){
 graph.render();mixer.render(now);myMaterials.render(now);types.render(now);
 const dt=last?Math.min((now-last)/1000,.08):0;last=now;
 if(playing&&!pickerMode){
  time+=dt;
  if(time>=previewDuration()){
   if($('#loop').checked){time=0;layerSeeds?.advance();}
   else{time=previewDuration();playing=false;}
  }
  dirty=true;updateTransport();
 }
 render();renderCandidate(now);requestAnimationFrame(tick);
}
$('#play').onclick=()=>{
 if(playing){playing=false;layerSeeds?.settle();}
 else{
  time=0;revision++;dirty=true;playing=true;
  $('#preview-message').textContent='전체 구성을 처음부터 재생합니다. 효과를 선택하거나 수정하면 해당 구간을 바로 보여 줍니다.';
 }
 updateTransport();
};
$('#focus-preview').onclick=()=>{layerSeeds?.settle();focusSelected()};
$('#seek').oninput=()=>{const at=Number($('#seek').value);layerSeeds?.settle();api.seek(at)};
$('#background').onchange=()=>{revision++;dirty=true;};
$('#undo').onclick=()=>{if(!history.length)return;const previous=history.pop();commit(previous,{record:false,message:'바로 전 변경을 되돌렸어요.'});};document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)&&!pickerMode&&!graph.openNow&&!mixer.active&&!myMaterials.active&&!parts.active&&!layerBrowser?.active&&!types.active){e.preventDefault();$('#undo').click();}});
$('#document-name').onchange=()=>edit(d=>d.name=$('#document-name').value,{keepTime:layerSlot?time:null,redraw:!layerSlot});
$('#save-document').onclick=()=>{
 if(layerSeeds&&!layerSeeds.settle())return;
 downloadBlob(new Blob([serializeGuidedDocument(doc)],{type:'application/json'}),doc.id+'.guided.json');
 if(layerSlot)notice('편집용 JSON 다운로드를 시작했습니다. 열기에서 다시 사용할 수 있어요.');
};
$('#open-document').onclick=()=>$('#document-file').click();
bindGuidedFileOpen({
 input:$('#document-file'), getRevision:()=>doc,
 onOpen(candidate){
  if(pickerMode||graph.openNow||mixer.active||myMaterials.active||parts.active||layerBrowser?.active||types.active)throw Error('유형 선택, 효과 선택, 내 재료, 재료 조합, 노드 편집 창을 닫은 뒤 작업 파일을 열어 주세요.');
  compileGuidedDocument(candidate);
  if(transferWorkspace(candidate))return;
  if(!window.confirm('현재 작업을 가져온 파일로 바꿀까요? 현재 내용은 실행 취소와 이전 작업 복구에 보관합니다.'))return;
  commit(candidate,{focusId:candidate.cues[0]?.id,replace:true,message:'작업을 열었어요. 기존 사건·옵션 값은 그대로 보존했습니다.'});
 },
 onError:message=>notice('파일을 열지 않았습니다: '+message)
});
$('#empty-document').onclick=()=>{
 if(!window.confirm((layerSlot?'빈 VFX로 시작할까요?':'빈 조립으로 시작할까요?')+' 현재 작업은 실행 취소로 되돌릴 수 있어요.'))return;
 const empty=isLayerDocument(doc)?createLayerDocument():createEasyDocument();
 empty.id='stage-'+crypto.randomUUID();
 empty.name=isLayerDocument(doc)?'나의 VFX':'새 조립';
 if(doc.scene)empty.scene=clone(doc.scene);
 empty.cues=[];
 replaceWorkingCopy(empty,layerSlot?'첫 재료를 선택하세요.':'효과를 추가할 구간을 선택하세요.');
};
function replaceWorkingCopy(next,message){
 try{commit(next,{focusId:next.cues[0]?.id,replace:true,message});}
 catch(error){notice('작업을 교체하지 못했습니다. '+error.message);}
}
$('#new-document').onclick=()=>{
 if(window.confirm('새 파이어볼로 시작할까요? 현재 작업은 실행 취소와 이전 작업 복구에 보관합니다.'))
  replaceWorkingCopy(createStarterSkill(),'파이어볼 하나로 시작합니다.');
};
$('#restore-backup').onclick=()=>{
 try{
  const previous=parseGuidedDocument(localStorage.getItem(BACKUP));
  if(window.confirm('보관된 이전 작업으로 돌아갈까요? 지금 작업은 실행 취소로 되돌릴 수 있어요.'))
   commit(previous,{focusId:previous.cues[0]?.id,recover:true,message:'이전 작업을 복구했어요.'});
 }catch(e){notice('복구할 수 없습니다. '+e.message);}
};
$('#load-legacy').onclick=()=>{
 try{
  const previous=parseGuidedDocument(localStorage.getItem(LEGACY));
  if(window.confirm('같은 브라우저의 v0.9 작업을 복사해 가져올까요? v0.9 원본은 그대로 유지됩니다.'))
   replaceWorkingCopy(previous,'기존 작업을 복사해 가져왔어요. v0.9 원본 저장은 그대로입니다.');
 }catch(e){notice('가져오지 않았습니다. '+e.message);}
};
const showExportedSheet=bindSheetPreview(document.querySelector('#sheet-result'));
const compositeButton=$('#export-composite'),selectedButton=$('#export-selected-particle');
const engineButton=$('#export-engine');
function syncSheetButtons(){
 if(engineButton)engineButton.disabled=!!exportWorker||!doc.cues.some(c=>c.enabled);
 const visible=lastGuidedCueEnd(doc.cues,compiled.scenario.events)>0;
 compositeButton.disabled=!!exportWorker||!visible;
 selectedButton.disabled=!!exportWorker||!selected();
 if(!visible){
  $('#composite-info').textContent=!doc.cues.some(c=>c.enabled)?'시트에 담을 효과를 하나 이상 켜 주세요.':
   '예시 경로에서 재생되는 효과가 없습니다. 실제 발동 조건을 유지하려면 스킬 이벤트 연동 ZIP을 저장하세요.';
 }
}
if(engineButton)engineButton.onclick=()=>exportSheets(true);
compositeButton.onclick=()=>exportSheets(false);
async function exportSheets(engine){
 if(exportWorker)return;
 if(layerSeeds&&!layerSeeds.settle())return;
 const client=createRenderClient({timeoutMs:10000}),controller=new AbortController();
 const progress=$('#sheet-progress'),bar=progress.querySelector('progress'),status=$('#composite-status');
 const cancel=()=>{controller.abort();client.cancel();};
 exportWorker={cancel};
 syncSheetButtons();
 $('#cancel-composite').onclick=cancel;
 progress.hidden=false;status.textContent='';
 try{
  const snapshot=clone(doc);
  const options={
   client,signal:controller.signal,
   onProgress(i,count){
    bar.max=count;bar.value=i;
    progress.querySelector('span').textContent=engine?Math.round(i/count*100)+'%':i+' / '+count;
   }
  };
  if(engine){
   const {buildEngineKit}=await import('../export/engine-kit.js');
   const kit=await buildEngineKit(snapshot,options);
   controller.signal.throwIfAborted();
   downloadBlob(kit,'game-'+snapshot.id+'.zip');
   status.textContent='게임 예제 ZIP 저장 시작 · 압축을 풀고 game.html을 여세요.';
   return;
  }
  const result=await buildStageReadyPackage(snapshot,options);
  downloadBlob(result.blob,result.filename);
  showExportedSheet(result.preview,result.filename);
  const {width,height}=result.preview.metadata.meta.vfx.stage.rect;
  status.textContent='저장 시작 · '+width+'×'+height+' px · '+result.frameCount+'프레임 · '+(result.durationMs/1000).toFixed(2)+'초'+
   (result.frameCount<result.requestedFrames?' · 시트 크기에 맞춰 중간 프레임을 줄였습니다.':'')+
   (result.clippedFrames?' · '+result.clippedFrames+'프레임이 화면 끝에 닿습니다. 위치와 배율을 확인하세요.':'');
 }catch(error){
  status.textContent=controller.signal.aborted?'전체 조립 내보내기를 취소했습니다.':'내보내기 실패 · '+error.message;
 }finally{
  client.dispose();exportWorker=null;
  progress.hidden=true;$('#cancel-composite').onclick=null;
  syncSheetButtons();
 }
};
$('#combat-mode')?.addEventListener('click',event=>{
 if(layerSlot||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 if(!doc.cues.length){notice('전투 테스트를 시작하려면 먼저 스킬에 효과를 추가하세요.');return;}
 $('#practice-stage').click();
});
$('#export-selected-particle').onclick=async()=>{
 if(layerSeeds&&!layerSeeds.settle())return;
 const cue=selected();
 if(!cue||exportWorker)return;
 const button=$('#export-selected-particle'),client=createRenderClient({atlasTimeoutMs:120000});
 exportWorker=client;compositeButton.disabled=button.disabled=true;button.textContent='스프라이트 시트 생성 중…';
 try{
  const result=await buildCueReadyPackage(doc,cue.id,client.atlasPng,{includePreview:true});
  downloadBlob(result.blob,result.filename);
  showExportedSheet(result.preview,result.filename);
  const sampling=result.fps!==result.sourceFps?' 시트 크기에 맞춰 '+result.sourceFps+' → '+result.fps+' fps로 저장했습니다.':'';
  notice(result.filename+' 다운로드를 시작했습니다.'+sampling,button);
 }catch(error){notice('효과 내보내기 실패: '+error.message,button);}
 finally{client.dispose();exportWorker=null;syncSheetButtons();button.textContent=layerSlot?'선택 레이어만 ZIP 저장':'선택 효과 게임용 ZIP 저장';}
};
$('#practice-stage').onclick=()=>{
 try{
  if(layerSeeds&&!layerSeeds.settle())return;
  prepareStage(doc);
  if(!saveLocal())return;
  window.location.href=stageLink(sessionStorage,doc,{selectedId,time});
 }catch(error){notice('전투 테스트를 열지 못했습니다. '+error.message);}
};
$('#export-package').onclick=async()=>{
 if(layerSeeds&&!layerSeeds.settle())return;
 const button=$('#export-package');
 try{
  const snapshot=clone(doc);
  downloadBlob(await buildStagePackage(snapshot),gamePackageFilename(snapshot));
  notice('게임 적용 준비 ZIP을 저장했습니다.',button);
 }catch(error){notice('내보내기 실패: '+error.message,button);}
};
window.addEventListener('pagehide',event=>{timeline.cancel();scene.cancel();exportWorker?.cancel();graph.dispose();if(mixer.active)mixer.close();if(myMaterials.active)myMaterials.close();if(parts.active)parts.close();if(layerBrowser?.active)layerBrowser.close();if(types.active)types.close();if(event.persisted){renderer.cancel();candidateRenderer.cancel();}else{renderer.dispose();candidateRenderer.dispose();}});
Object.defineProperty(window,'vfxEasy',{value:Object.freeze({get document(){return clone(doc)},get recipe(){return clone(compiled.recipe)},get handoff(){return clone(compiled.handoff)},get state(){return clone(lastState)},get stats(){return clone(lastStats)},get time(){return time},get playing(){return playing},get selectedId(){return selectedId},get picker(){return pickerMode?{...pickerMode,candidateId,ready:candidateReady}:null},get historyLength(){return history.length}})});
try{
 restoredText=localStorage.getItem(KEY);
 $('#restore-backup').hidden=!localStorage.getItem(BACKUP);
 $('#load-legacy').hidden=layerSlot||!localStorage.getItem(LEGACY);
 if(restoredText!==null){
  const saved=parseGuidedDocument(restoredText);
  assertSlot(saved);
  compiled=compileGuidedDocument(saved);
  doc=saved;
  selectedId=doc.cues[0]?.id;
  $('#save-status').textContent='이전 작업 복원됨';
 }
}catch(e){
 restoreFailed=true;
 $('#save-status').textContent='자동 저장 중지 · 원본 보호 중';
 notice('저장된 작업을 복원하지 못했습니다. 원본을 보호합니다. '+e.message);
}
resetAssemblyForm();
if(layerSlot)layerBrowser=createLayerBrowser({
 read:api.read,title:cueTitle,accept:acceptBundle,notice,
 openPreset:name=>openMyMaterials({type:'add',stage:'impact'},undefined,name),
 pause(){playing=false;updateTransport();}
});
if(!restoreFailed&&query.has('open')){
 const key='pixel-vfx-studio.open.'+query.get('open');
 try{
  const candidate=parseGuidedDocument(sessionStorage.getItem(key));
  if(isLayerDocument(candidate)!==layerSlot)throw Error('작업 유형이 다릅니다.');
  compileGuidedDocument(candidate);
  commit(candidate,{focusId:candidate.cues.find(c=>c.enabled)?.id,replace:true,message:'복사본을 열었습니다. 실행 취소로 이전 작업으로 돌아갈 수 있어요.'});
 }catch(error){notice('작업을 열지 못했습니다. '+error.message);}
 finally{
  sessionStorage.removeItem(key);
  const url=new URL(window.location.href);url.searchParams.delete('open');
  window.history.replaceState(window.history.state,'',url);
 }
}
const transferToken=query.get('source')??query.get('particle');
if(transferToken&&!restoreFailed){
 try{
  const transfer=readStageTransfer(sessionStorage,transferToken);
  if(transfer){
   const cueId='cue-'+transferToken;
   if(!doc.cues.some(c=>c.id===cueId)){
    const added=placeSource(doc,transfer.document,layerSlot?'impact':transfer.stage,cueId);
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
$('#editor-main').inert=false;
if(query.has('resume')&&!restoreFailed){
 try{
  const cursor=stageCursor(sessionStorage,query.get('resume'),doc);
  if(cursor){api.select(cursor.selectedId,false);api.seek(cursor.time);}
  else notice('작업이 바뀌었거나 테스트 기록이 만료되어 최근 저장본을 열었습니다.');
 }catch{notice('최근 저장본을 열었습니다. 테스트 전 재생 위치를 복원하지 못했어요.');}
 const url=new URL(window.location.href);
 url.searchParams.delete('resume');
 window.history.replaceState(window.history.state,'',url);
}
if(skillWorkspace&&!restoreFailed&&!transferToken&&query.has('editSkill')){
 const url=new URL(window.location.href);
 url.searchParams.delete('editSkill');
 window.history.replaceState(window.history.state,'',url);
 try{
  const item=readSkill(localStorage,query.get('editSkill')),snapshot=item.document;
  const same=serializeGuidedDocument(snapshot)===serializeGuidedDocument(doc);
  if(same||window.confirm('「'+snapshot.name+'」을 편집할까요? 현재 작업 「'+doc.name+'」은 이전 작업 복구에 보관됩니다.')){
   if(!same)commit(snapshot,{focusId:snapshot.cues.find(c=>c.enabled)?.id,replace:true});
   savedSkill=item;
   $('#skills-mode').href='skills.html?selected='+item.id;
   notice('편집 후 ‘내 스킬에 저장’을 누르면 보관본을 갱신합니다. 작업 이름을 바꾸면 별도로 저장해요.');
  }
 }catch(error){notice('스킬을 열 수 없습니다. '+error.message);}
}else if(!restoreFailed&&!transferToken&&(query.has('use')||query.has('copy'))){
 const copy=query.has('copy'),name=query.get(copy?'copy':'use'),id='stored:'+name;
 const url=new URL(window.location.href);
 url.searchParams.delete('use');url.searchParams.delete('copy');
 window.history.replaceState(window.history.state,'',url);
 try{
  if(copy){
   library.load();
   const source=library.get(id);
   if(!source)throw Error('보관본이 없거나 읽을 수 없습니다.');
   const snapshot=isAssemblyVfx(source)?source:placeSource({...createLayerDocument(),name},source,'impact').document;
   if(isLayerDocument(snapshot)!==layerSlot)throw Error('이 효과는 다른 편집기에서 열어야 합니다.');
   if(window.confirm('「'+name+'」 복사본을 열까요? 현재 작업 「'+doc.name+'」은 이전 작업 복구에 보관됩니다.')){
    commit(snapshot,{focusId:snapshot.cues.find(c=>c.enabled)?.id,replace:true,message:'편집할 복사본을 열었습니다. 내 VFX의 보관본은 유지됩니다.'});
   }
  }else{
   openShelf('impact');
   if(library.get(id))selectCandidate(id);
   else $('#vfx-import-status').textContent='선택한 보관본이 없거나 읽을 수 없습니다.';
  }
 }catch(error){notice('보관본을 열 수 없습니다. '+error.message);}
}else if(!restoreFailed&&!transferToken&&STAGES.some(route=>route.id===query.get('create'))){
 const url=new URL(window.location.href);
 url.searchParams.delete('create');
 window.history.replaceState(window.history.state,'',url);
 startCreation(layerSlot?'impact':query.get('create'));
}else if(!restoreFailed&&!transferToken&&query.has('library')){
 const url=new URL(window.location.href);
 url.searchParams.delete('library');
 window.history.replaceState(window.history.state,'',url);
 openParts(undefined,query.get('library'));
}else if(!restoreFailed&&!transferToken&&query.get('materials')==='1'){
 const url=new URL(window.location.href);
 url.searchParams.delete('materials');
 window.history.replaceState(window.history.state,'',url);
 $('#open-materials').click();
}else if(!layerSlot&&!restoreFailed&&!transferToken&&query.has('types')){
 const url=new URL(window.location.href);
 url.searchParams.delete('types');
 window.history.replaceState(window.history.state,'',url);
 types.open(doc,query.get('types'));
}else if(!restoreFailed&&!transferToken&&!query.has('open')&&(query.has('shelf')||query.has('example'))){
 const url=new URL(window.location.href);
 url.searchParams.delete('shelf');
 url.searchParams.delete('example');
 window.history.replaceState(window.history.state,'',url);
 if(query.get('shelf')==='1')openShelf();
 else if(layerSlot&&catalog.effects.some(effect=>effect.id===query.get('example'))){
  openPicker({type:'add',stage:'impact',example:query.get('example')});
 }
}
