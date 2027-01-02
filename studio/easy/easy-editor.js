import {confirmUI, studioURL, aliases, uiText, englishLabel} from '../i18n/labels.js';
import {createLibraryPicker,partThumb} from './library-picker.js';
import {cardImage,createLibraryBrowser} from './library-browser.js';
import {finishedEffect,finishedEffects} from '../materials/library-items.js';
import {kitCropped,kitEffect,kitLost,kitMargin,kitMotion,kitStrays,seamless} from '../../src/effects/kit-materials.js';
import {presetSpec} from '../materials/preset-library.js';
import {ringPresets,floorRings,ringPreset,applyRingPreset,conversionFor} from '../../src/effects/ground-ring-presets.js';
import {supportsPreset} from '../../src/effects/stage-materials.js';
import {materialPresets,draftPresets,applyMaterialPreset,snapshotMaterial} from '../../src/effects/material-presets.js';
import {shapeOf} from '../materials/material-cards.js';
import {followFavorites} from '../materials/storage.js';
import {REDRAWN} from '../../src/effects/basic-materials/edition.js';
import {supportsView,elevationFor,iceSpikes} from '../../src/core/stage-view.js';
import {bindViewAngle} from '../particles/view-angle.js';
import {visibleOptions,setOption,styleRule} from '../../src/effects/material-options.js';
import {isOldWeather,putEdition,resetOptions,shownOption,sizeState} from '../../src/effects/weather-size.js';
import {conversionStatus,convertPart,restorePart} from './material-conversion.js';
import {holdQuality,qualityDescription,qualityLabel,openQuality,adjustmentFrame} from '../materials/quality.js';
import {heldQuality,setQuality} from '../../src/effects/material-parts/quality.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {defaultEdition} from '../../src/effects/material-parts/defaults.js';
import {setMargin} from '../../src/effects/material-parts/margin.js';
import {newSheet,sheetNote,sheetWarning} from '../../src/core/sheet-size.js';
import {enlarge,needsAnswer,percent} from '../../src/core/sheet-fit.js';
import {editionControl,editionLabel,marginControl,strayWords} from '../materials/editions.js';
import {assembledEffects,assemblyFor,cutStart,effectOf,fromStored,hiddenFrames,naturalDuration,setAssembly} from '../../src/effects/assembly/model.js';
import {createAssemblyEditor} from './assembly-editor.js';
import {askSheet,largeQuestion,sheetChoices,sheetLine,sheetQuestion} from './sheet-choice.js';
import {setupLayerWorkspace} from './layer-workspace.js';
import {bindLayerSeeds} from './layer-seeds.js';
import {createLayerDocument,changeLayer} from './layer-model.js';
import {bindLayerBatch} from './layer-batch.js';
import {bindLayerLinks} from './link-controls.js';
import {removeLayers,swapNote} from './layer-links.js';
import {defaultFlight} from '../../src/core/flight-pattern.js';
import {canVary} from '../../src/core/skill-variants.js';
import {displayStage,stageLabel,stageHint,destination,setupSkillEditor} from './skill-editor.js';
import {layerControls} from './layer-controls.js';
import {isLayerDocument} from '../../src/core/stage-scenes.js';
import {placeMaterialBundle,changeMaterialVariant} from './library-model.js';
import {variantControl} from '../materials/browse.js';
import {nativePlacement} from '../../src/effects/material-parts/stage.js';
import {createStageTimeline} from './stage-timeline.js';
import {FPS,secondText} from './frame-time.js';
import {createStageCanvas} from './stage-canvas.js';
import {defaultPlacement} from '../../src/core/placement.js';
import {guidedCueWindows,lastGuidedCueEnd} from '../../src/core/stage-routes.js';
import {bindSheetPreview} from '../export/sheet-preview.js';
import {buildCueReadyPackage,planCueSheet} from '../export/cue-ready.js';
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
import {createLinkGraph} from './link-graph.js';
import {bindLibraryDrag} from './library-drag.js';
import {FULL,LAYER_LIMIT} from './node-drop.js';
import {bareWork,settleBoard} from './node-board.js';
import {bindParticleRoom,layersOf} from '../particles/particle-room.js';
import {cutNote,touchNote} from '../particles/room-words.js';
import {stageSources,stageSource,detachStageSource,pruneStageSources,stageProject} from '../../src/core/stage-sources.js';
import {createMaterialEditor,materialThumb} from './material-editor.js';
import {createPresetDialog} from './preset-dialog.js';
import {createPersonalPresets} from './personal-presets.js';
import {placePreset} from './material-model.js';
import {readStageTransfer} from './stage-transfer.js';
import {components,matchesComponent,componentLabels,capabilityMessage,effectMetadata,effectSearchText,isStageRecommended,primaryKinds} from '../components/component-taxonomy.js';
import {catalog,guidedEffect,cueDurationLimit,createDefaultCue,createGuidedCue,createCatalogCueProject,parseGuidedDocument,serializeGuidedDocument,compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {bindGuidedFileOpen} from '../guided/open-guided-file.js';
import {createScenePicker} from './scene-picker.js';
import {appliedText,createAiMaker} from '../ai/ai-maker.js';
import {STAGES,stagesFor,withoutRoom,placeSource,applySource,applyStage,stageOf,createEasyDocument,createStarterSkill,addEffect,placeChoice,changeSettings,resetKit,ownDuration,usualTime,cueStart,cueFocusTime,easyOptions,paletteOptions,previewEndTime} from './easy-model.js';
import {createPreviewClock} from './preview-clock.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {mountStudioLink} from '../mcp/panel.js';
import {downloadBlob} from '../export/download.js';
import {josa} from '../josa.js';
const query=new URLSearchParams(globalThis.location?.search??'');
const layerSlot=query.get('layers')==='1';
// What the button that saves the selected layer alone is called here.
const layerOnly=layerSlot?'선택 레이어만 ZIP 저장':'선택 효과 게임용 ZIP 저장';
const SKILL_KEY='pixel-vfx-studio.easy.v1',LAYER_KEY='pixel-vfx-studio.layers.v1';
const KEY=layerSlot?LAYER_KEY:SKILL_KEY,BACKUP=KEY+'.previous',LEGACY='pixel-vfx-studio.guided.v1';
const $=s=>document.querySelector(s),clone=x=>structuredClone(x);
// Localize only newly created documents. Restores, imports and language
// changes must never rewrite names, even when they match a starter name.
function newWork(layers){
 const fresh=layers?createLayerDocument():createStarterSkill();
 fresh.name=uiText(fresh.name);
 return fresh;
}
let doc=newWork(layerSlot),compiled=compileGuidedDocument(doc),selectedId=doc.cues[0]?.id,history=[],undone=[],time=.3,playing=false,dirty=true,pending=0,painted=-1,drawn=0,revision=0,last=0,lastState=null,lastStats=null,noticeTimer,lastEdit='',lastEditAt=0,restoredText=null;
const renderer=createRenderClient(),candidateRenderer=createRenderClient(),canvas=$('#easy-canvas'),ctx=canvas.getContext('2d'),nextTime=createPreviewClock();
let exportWorker=null;
let pickerMode=null,candidateId=null,candidateProject=null,candidateTime=0,candidatePending=false,candidateRevision=0,candidateReady=false,lastCandidate=0;
let candidateAssembly=null,candidateEdition;
const assemblyName=$('#assembly-vfx-name'),assemblyStatus=$('#assembly-vfx-status');
const assemblyHint=layerSlot?'이 브라우저의 내 VFX에 독립된 복사본을 보관합니다. 이후 편집은 보관본에 반영되지 않습니다.':assemblyStatus.textContent;
const layerWorkspace=layerSlot?setupLayerWorkspace({saveHint:assemblyHint}):null;
const skillWorkspace=!layerSlot&&$('#skill-mode')?setupSkillEditor(openShelf):null;
let savedSkill=null;
if(skillWorkspace)$('#save-skill').onclick=()=>{
 try{
  const name=skillName(doc.name);
  const current=savedSkill?.document.name===name?savedSkill:listSkills(localStorage).items.find(item=>item.document.name===name);
  if(current&&!confirmUI('내 스킬의 「'+name+'」'+josa(name,'을')+' 현재 작업으로 덮어쓸까요? 따로 저장하려면 취소한 뒤 작업 이름을 바꾸세요.'))return;
  savedSkill=saveSkill(localStorage,doc,name,current);
  $('#skills-mode').href='skills.html?selected='+savedSkill.id;
  notice('「'+name+'」'+josa(name,'을')+' 내 스킬에 저장했어요. 전투 테스트의 기술 목록에서 선택할 수 있어요.');
 }catch(error){notice('스킬을 저장하지 못했습니다. '+error.message);}
};
let libraryBrowser,replacing=null,solo=false,soloView=null,unsaved=false,restoreFailed=false;
window.addEventListener('beforeunload',event=>{
 if(!unsaved&&!assembler.dirty)return;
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
const graph=createNodeEditor(),assembler=createAssemblyEditor();
const exportRoom=bindParticleRoom($('#export-room')),candidateRoom=bindParticleRoom($('#candidate-room'),{brief:true});
const types=createScenePicker({
 accept({doc:original,next,fresh,focus}){
  if(original!==doc)throw Error('현재 작업이 바뀌었습니다. 유형 선택 창을 다시 열어 주세요.');
  if(fresh&&doc.cues.length){
   if(!confirmUI('현재 조립을 백업하고 새 예제를 열까요? 실행 취소로 돌아갈 수 있습니다.'))return false;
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
// A draft becomes part of the work in one step, whether it stands alone or beside what is there. Until then the window only reads the work.
// Only the untouched starter may take the AI draft's title. A restored work
// may legitimately have the same name as either language's default.
const starterWork=doc;
const aiMaker=layerSlot?createAiMaker({
 accept({original,document:draft,ids,mode,...rest}){
  if(original!==doc)throw Error('그사이 작업이 바뀌었습니다. 창을 닫고 AI로 만들기를 다시 열어 주세요.');
  const had=doc.cues.length>0,empty=!had&&mode==='new';
  // An empty work that was given a name or a sheet size keeps them.
  const next=empty?{...draft,sheet:doc.sheet??draft.sheet,name:doc===starterWork?draft.name:doc.name}:draft;
  // The layer that everything hangs on is the one to begin with: what flies, or else the one at the back.
  const body=draft.cues.find(c=>ids.includes(c.id)&&draft.cues.some(other=>other.follow===c.id));
  commit(next,{focusId:body?.id??ids[0],replace:had&&mode==='new',persistFirst:true,message:appliedText({mode,...rest})});
  if(!playing)$('#play').onclick();
  return true;
 }
}):null;
if(aiMaker)$('#ai-open').onclick=()=>{
 if(layerSeeds&&!layerSeeds.settle())return;
 playing=false;updateTransport();aiMaker.open(doc);
};
const swapped=({document,cueId})=>swapNote(document,...[doc,document].map(d=>d.cues.find(c=>c.id===cueId)));
function acceptMaterials(original,mode,result){
 if(original!==doc)throw Error('편집 중인 작업이 바뀌었습니다. 재료 창을 다시 열어 주세요.');
 if(mode.type==='replace'&&!mayDropAssembly(mode.cueId,'다른 재료로 교체하면'))return false;
 const fresh=mode.type==='new';
 if(fresh&&doc.cues.length){
  if(!confirmUI('현재 작업을 백업하고 새 조립을 만들까요? 실행 취소로 돌아갈 수 있습니다.'))return false;
 }
 const message=mode.type==='replace'?'선택한 줄의 재료를 교체했어요.'+swapped(result):fresh?'새 조립을 만들었어요.':(result.document.cues.length-doc.cues.length)+'개 재료를 추가했어요.';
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
const acceptBundle=(original,mode,bundle)=>acceptMaterials(original,mode,placeMaterialBundle(original,bundle,mode));
const parts=createLibraryPicker(acceptBundle);
// Before an older tab writes its list of favourites over what is only there. Without storage the library says so itself.
try{followFavorites(localStorage);}catch{}
const library=createVfxPicker({select:selectCandidate,clear:clearCandidate,redraw:drawCatalog});
$('#layer-add').onclick=()=>openPicker({...libraryMode(),shelf:true});
// Where the next pick of the library goes. In the VFX workspace that is a new layer, or the one that is being replaced.
function libraryMode(){return replacing?{type:'replace',cueId:replacing}:pickerMode??{type:'add',stage:'impact'};}
function startReplacing(cueId){
 const cue=doc.cues.find(c=>c.id===cueId);
 replacing=cue?.id??null;
 document.body.classList.toggle('is-replacing',!!replacing);
 $('#replace-note').hidden=!replacing;
 if(!replacing)return;
 $('#replace-note span').textContent='「'+cueTitle(cue)+'」 자리에 넣을 재료나 효과를 고르세요. 시작 시간과 위치, 직접 정한 길이는 그대로 둡니다.';
 layerWorkspace.showPanel('layer-browser');
 $('#replace-cancel').focus();
}
$('#replace-cancel').onclick=()=>{startReplacing(null);layerWorkspace.showPanel('layer-properties');$('#inspector .replace-layer')?.focus({preventScroll:true});};
// Both workspaces take the same two lists. Only what a pick is added to differs.
const useLibrary=()=>libraryBrowser??=createLibraryBrowser({
 read:()=>api.read(),title:cueTitle,notice,mode:libraryMode,
 room:(n=1)=>doc.cues.length+n<=16,
 replaceSelected:layerSlot,
 addLabel:mode=>layerSlot?'＋ 레이어 추가':stageLabel(doc,stagesFor(doc).find(s=>s.id===mode.stage))+'에 추가',
 pause(){playing=false;updateTransport();},
 accept:(bundle,mode)=>placed(acceptBundle(doc,mode,bundle)),
 place({effect,changes,bundle,title},mode){
  if(bundle)return placed(acceptBundle(doc,mode,bundle));
  if(mode.type==='replace'&&!mayDropAssembly(mode.cueId,'다른 재료나 효과로 교체하면'))return false;
  const next=placeChoice(doc,mode,{effect,changes});
  commit(next.document,{focusId:next.cueId,
   messageEn:mode.type==='replace'?'':'“'+englishLabel(title)+'” added · Undo available',
   message:mode.type==='replace'?'「'+title+'」'+josa(title,'으로')+' 교체했어요.'+swapped(next)+' 실행 취소로 되돌릴 수 있습니다.':'「'+title+'」 추가 · 실행 취소로 되돌릴 수 있습니다.'});
  return placed(true);
 },
 assemble:layerSlot?stage=>openAssembly({stage}):null,
 chooseParts(whole,mode){if(pickerMode)closePicker();openParts({...mode,whole});},
 openPreset(name){const mode=libraryMode();if(pickerMode)closePicker();openMyMaterials(mode,undefined,name);},
 viewed:layerWorkspace?.viewed
});
function placed(done){
 if(!done)return false;
 startReplacing(null);
 if(pickerMode)closePicker();
 return true;
}
// Takes a finished effect apart: that of a layer, or a new one that becomes a layer when it is applied.
function openAssembly({cue=null,stage}){
 if(layerSeeds&&!layerSeeds.settle())return;
 if(cue)cue=doc.cues.find(c=>c.id===cue.id);
 else if(doc.cues.length>=16){notice('효과는 최대 16개까지 추가할 수 있어요.');return;}
 const original=doc,effect=cue?.effect??effectOf(stage),own=assemblyFor(effect),options=cue?.options??createDefaultCue(effect,'cue').options;
 playing=false;updateTransport();
 assembler.open({stage:own.stage,document:options.assembly?fromStored(options.assembly,options.seed):null,seed:options.seed,mode:cue?'edit':'add',
  background:$('#background').value,
  sheet(document){
   // The layer as it would be after applying, with its size, its time and the sheet setting of this work.
   const target=clone(cue??createDefaultCue(effect,'cue'));
   setAssembly(target,document,effectById(effect).upstream.duration);
   if(!target.options.assembly)return null;
   try{return sheetLine(planCueSheet(original,target),layerOnly,$('#export-composite').textContent);}catch{return null;}
  },
  apply(document,seed){
   if(original!==doc)throw Error('편집 중인 작업이 바뀌었습니다. 창을 닫고 다시 열어 주세요.');
   const added=cue?{document:clone(doc),cueId:cue.id}:addEffect(doc,effect,'impact'),target=added.document.cues.find(c=>c.id===added.cueId);
   const hidden=setAssembly(target,document,effectById(effect).upstream.duration);
   target.options.seed=seed;
   commit(added.document,{focusId:target.id,keepTime:cue?time:null,message:'「'+(target.options.assembly?.name??'확정된 기본 조합')+'」'+josa((target.options.assembly?.name??'확정된 기본 조합'),'을')+' '+(cue?'장면에 적용했어요. 실행 취소로 되돌릴 수 있습니다.':'레이어로 추가했어요.')+
    (hidden?' 직접 정한 「보이는 시간」이 짧아 끝의 '+hidden+'장은 나오지 않습니다.':'')});
   // The window gives the focus back to a button that is no longer there.
   setTimeout(()=>$('#edit-assembly')?.focus({preventScroll:true}));
  }});
}
// Modules belong to one effect and one version of its drawing. What somebody put together is not thrown away without a question.
function mayDropAssembly(cueId,what){
 const assembly=doc.cues.find(c=>c.id===cueId)?.options.assembly;
 return !assembly||confirmUI(what+' 이 레이어에 조립한 「'+assembly.name+'」'+josa(assembly.name,'이')+' 지워집니다. 계속할까요?\n실행 취소로 돌아올 수 있고, 남겨 두려면 편집 창에서 조립 파일로 저장하세요.');
}
function dropAssembly(cue){if(cue.options.assembly)setAssembly(cue,null,effectById(cue.effect).upstream.duration);}
function assemblyControl(cue,effect){
 const own=assemblyFor(effect.id),stored=cue.options.assembly;
 if(!own)return null;
 const box=el('section',undefined,'assembly-control'),row=el('div',undefined,'kit-line'),confirmed=cue.options.edition===own.edition;
 box.setAttribute('aria-label','재료와 모듈');
 const say=(text,cls)=>box.append(el('p',text,cls));
 box.append(el('strong','재료 · 모듈'));
 if(stored){
  const cut=cutStart(stored),hidden=hiddenFrames(cue),length=naturalDuration(stored,effect.upstream.duration).toFixed(2)+'초';
  say('「'+stored.name+'」 · 모듈 '+stored.slots.filter(s=>!s.off).length+'개 · '+length);
  if(cut)say(cut.text,'bad');
  if(hidden)say('이 레이어의 재생 시간이 짧아 끝의 '+hidden+'장이 보이지 않습니다. 「보이는 시간」을 '+length+'로 늘리면 모두 나옵니다.','bad');
 }else say(confirmed?'확정된 기본 조합 그대로입니다. 재료와 모듈을 바꿔도 언제든 이 그림으로 돌아옵니다.':'지금은 다른 그림 버전입니다. 편집한 조립을 적용하면 「'+own.label+'」 버전으로 바뀝니다.');
 const open=button('재료 · 모듈 편집',()=>openAssembly({cue}));open.id='edit-assembly';row.append(open);
 if(stored){
  const back=button('기본 조합으로 복원',()=>{
   if(edit(d=>dropAssembly(d.cues.find(c=>c.id===cue.id)),{keepTime:time,message:'확정된 기본 조합으로 복원했어요. 실행 취소로 조립을 되살릴 수 있습니다.'}))$('#edit-assembly')?.focus({preventScroll:true});
  });
  back.id='restore-assembly';row.append(back);
 }
 box.append(row);return box;
}
const effectById=id=>guidedEffect(doc,id);
const titleOf=e=>e.id==='pixelfx-fireball'?'파이어볼':e.id==='flash'?'섬광':e.id==='embers'?'불티':e.id==='smoke'?'연기':e.label.replace(/^pixelfx · /,'');
// A material goes by its form as well once that is not the one it starts with: two layers of the same material would have the same name otherwise. So does the half of a
// ring that has the values of an effect.
/** What a ring is called that has the values of an effect: by these, and by its half where it is one. Its version does nothing then. */
function ringName(effect,options){
 const preset=effect.material==='ring'&&ringPreset(options.profile);
 return preset?preset.name+(options.style===effect.options[0].values[0]?'':' · '+options.style):'';
}
function cueTitle(cue){
 const effect=effectById(cue.effect);
 if(effect.kit){
  const form=effect.options.find(o=>o.key==='form'),chosen=form&&visibleOptions(effect,cue).includes(form)&&cue.options.form!==form.default?form.labels[cue.options.form]:'';
  return effect.label+(chosen?' · '+chosen:'')+(cue.options.motion==='loop'?'':' · '+kitMotion(cue).name);
 }
 return titleOf(effect)+(effect.material?' · '+(ringName(effect,cue.options)||cue.options.style):'')+(cue.options.assembly?' · '+cue.options.assembly.name:'');
}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function button(text,fn,cls){const b=el('button',text,cls);b.onclick=fn;return b;}
function thumb(effect,cue){if(effect.part)return partThumb(effect.part);if(effect.material)return materialThumb(effect,cue?.options,cue?.duration,cue?.group?.seed??doc.seed);if(effect.kit&&cue)return materialThumb(effect,cue.options,cue.duration,doc.seed);if(effect.sourceKind)return el('span','✦','particle-thumb');return cardImage(effect.id);}
// Downloads can be several screens below the preview. Keep their status beside the action.
const feedback=$('#notice'),feedbackHome=feedback.parentElement;
function notice(message,action,english=''){
 clearTimeout(noticeTimer);
 const slot=action?.nextElementSibling??feedbackHome;
 if(slot!==feedback.parentElement)slot.append(feedback);
 feedback.dataset.uiEn=english;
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
  if(!confirmUI('읽지 못한 자동 저장 원본을 파일로 내려받고 선택한 작업으로 교체할까요? 이전 복구본은 그대로 남습니다.'))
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
// Fifty steps back for the work, and as many for where its nodes were: moving nodes about does not push a change of the work out.
const STEPS=50,boardSteps=new WeakSet();
// File copies can share a document ID. Keep the sharing boundary in
// memory only, including across undo/redo. Never serialize it into a VFX.
const historyCopies=new WeakMap();
let copyScope=Symbol(),studioLink;
function enterCopy(scope){
 if(scope===copyScope)return;
 copyScope=scope;
 studioLink?.endSharing();
}
function remember(board=false){
 const step=clone(doc),kind=s=>boardSteps.has(s)===board;
 historyCopies.set(step,copyScope);
 if(board)boardSteps.add(step);
 history.push(step);
 if(history.filter(kind).length>STEPS)history.splice(history.findIndex(kind),1);
}
function commit(candidate,{focusId=selectedId,message='',messageEn='',redraw=true,record=true,coalesce='',replace=false,recover=false,persistFirst=replace||recover,keepTime=null,resetSolo=false,otherCopy=recover,viewOnly=false}={}){
 assertSlot(candidate);
 if(layerSlot)candidate=settleBoard(candidate);
 const next=compileGuidedDocument(candidate);
 if(persistFirst)persist(candidate,{replace,recover});
 if(record){
  const now=performance.now();
  if(!coalesce||coalesce!==lastEdit||now-lastEditAt>700)remember();
  undone=[];
  lastEdit=coalesce;lastEditAt=now;
 }else{lastEdit='';lastEditAt=0;}
 const renamed=doc.id!==candidate.id||doc.name!==candidate.name;
 const firstLayer=layerSlot&&!doc.cues.length&&candidate.cues.length>0;
 const changedSelection=selectedId!==focusId;
 if(layerSlot){
  soloView=null;
  if(resetSolo||changedSelection||!candidate.cues.some(c=>c.id===focusId&&c.enabled))solo=false;
 }
 draft=null;doc=clone(candidate);compiled=next;
 if(replace||recover||otherCopy)previewNumber=1;
 if(otherCopy)enterCopy(Symbol());
 if(renamed)resetAssemblyForm();
 else clearSaveResult();
 selectedId=doc.cues.some(c=>c.id===focusId)?focusId:doc.cues[0]?.id;
 if(replace||recover||(!record&&!viewOnly)||changedSelection)batch?.reset();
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
  refreshKit?.(selected());
  refreshLinks?.(selected());
  const effect=effectById(selected().effect);
  if(effect.material||effect.kit){
   if(presetSpec(effect.id))personalPresets.sync();
   for(const selector of ['#inspector .material-thumb','#stage-list .cue[aria-pressed="true"] .material-thumb']){
    $(selector)?.replaceWith(thumb(effect,selected()));
   }
  }
  // How much of an assembly is shown depends on the time of its layer.
  $('#inspector .assembly-control')?.replaceWith(assemblyControl(selected(),effect));
  $('#inspector .placement output').textContent=transformReadout(selected());
  refreshPlacement?.(selected());refreshSize?.(selected());
  if(!layerSlot)$('#stage-list .cue[aria-pressed="true"] small').textContent=cueSummary(selected());
 }
 if(layerSlot){
  if(!doc.cues.length)layerWorkspace.showPanel('layer-browser');
  else if(firstLayer||changedSelection)layerWorkspace.showPanel('layer-properties');
  if(firstLayer&&record&&selected()?.enabled){
   time=0;playing=true;
   $('#preview-message').textContent='첫 레이어를 재생합니다. 재료를 더 추가하거나 타임라인에서 시작 시간을 조절하세요.';
  }
 }
 sync(replace||recover);
 if(persistFirst)savedStatus();
 else if(!saveLocal())return;
 if(message)notice(message,undefined,messageEn);
}
function edit(fn,opts={}){try{const next=clone(doc);fn(next);commit(next,opts);return true;}catch(e){notice('변경하지 않았습니다: '+e.message);drawInspector();return false;}}
let draft=null;
const api={
 read:()=>({doc,selectedId,scenario:compiled.scenario,time,playing}),
 effect:cue=>effectById(cue.effect),
 literalTitle:cue=>!!(effectById(cue.effect).sourceKind||cue.options.assembly),
 title:cueTitle,notice,setBoard,
 // A picture at the usual length: a longer flight does not draw it again.
 thumb:cue=>thumb(effectById(cue.effect),{...cue,duration:usualTime(doc,cue).duration}),
 select(id,focus,keepBatch=false){
  if(replacing&&replacing!==id)startReplacing(null);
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
  layerWorkspace?.showPanel('layer-properties');
  if(focus)focusSelected();
  timeline.select();linkGraph?.draw();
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
   ? (patches?patches.size+'개 함께 이동 중':'시작 지연 '+secondText(cue.delay)+' · 길이 '+secondText(cue.duration))+' · Esc 취소'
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
 },
 // Another unit on the timeline shows the same work. Only the moment that is looked at moves on to a picture.
 unitChanged(){
  if(!playing&&timeline.snap(time)!==time)api.seek(timeline.snap(time));
  updateTransport();linkGraph?.draw();
 }
};
const batch=layerSlot&&$('#batch-toggle')?bindLayerBatch({read:api.read,select:api.select,commit,notice,scope:()=>copyScope,
 // In the nodes a new group is asked for its name at once.
 grouped:id=>{if(linkGraph?.view==='nodes')linkGraph.rename(id);}}):null;
api.batch=batch;
const links=batch&&$('#beat-toggle')?bindLayerLinks({read:api.read,effect:api.effect,title:cueTitle,commit,notice}):null;
api.links=links;
const timeline=createStageTimeline(api),scene=createStageCanvas(api);
const linkGraph=links&&$('#link-graph')?createLinkGraph(api):null;
const cancelLibraryDrag=linkGraph?bindLibraryDrag($('#material-results'),{
 read:api.read,title:cueTitle,notice,graph:linkGraph,
 carried(box){
  const {title,thumb,effect,changes,bundle,preset}=useLibrary().carried(box),mode={type:'add',stage:'impact'};
  return {title,thumb,make:doc=>bundle?placeMaterialBundle(doc,bundle,mode):preset?placePreset(doc,mode,preset):placeChoice(doc,mode,{effect,changes})};
 },
 closed:()=>replacing?'교체할 재료를 고르는 중입니다. 카드를 눌러 교체하거나 교체를 취소한 뒤 끌어 놓으세요.':
  linkGraph.view!=='nodes'?'끌어 놓기는 아래 「노드」 보기에서 할 수 있습니다. 지금은 ＋로 추가하세요.':
  doc.cues.length>=LAYER_LIMIT?FULL:'',
 add:({document,cueId,text})=>{
  try{commit(document,{focusId:cueId,persistFirst:true,message:text+' · 실행 취소로 되돌릴 수 있습니다.'});}
  catch(error){notice('추가하지 않았습니다. '+error.message);}
 }
}):null;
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
 return (cue.follow?'본체에서 ':'')+'X '+cue.offsetX+'  Y '+cue.offsetY+' px · '+Number((p.scale*100).toFixed(1))+'% · '+p.rotation+'°';
}
function drawPlacement(root,cue,coordinates,showPivot,scaleField){
 const panel=el('div',undefined,'placement'),shows=new Map();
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
 for(const [label,patch] of [['가로 정렬',{offsetX:0}],['세로 정렬',{offsetY:0}],[cue.follow?'본체 가운데로':'원점으로',{offsetX:0,offsetY:0}]]){
  align.append(button(label,()=>api.apply(cue.id,patch,time)));
 }
 const fields=coordinates??el('div',undefined,'placement-fields');
 const pivots=coordinates?el('div',undefined,'placement-fields'):fields;
 for(const [key,label,min,max,step] of [['scale','배치 배율',.1,4,.001],['rotation','회전 (°)',-180,180,.1],['pivotX','중심 X (px)',-512,512,.001],['pivotY','중심 Y (px)',-512,512,.001]]){
  const parent=key==='scale'&&scaleField?scaleField:key.startsWith('pivot')?pivots:fields;
  shows.set(key,advancedInput(parent,label,placement[key],{min,max,step},value=>{
   const ok=edit(d=>{
    const target=d.cues.find(c=>c.id===cue.id);
    target.placement={...defaultPlacement,...target.placement,[key]:value};
   },{redraw:false,keepTime:time});
   return ok;
  }));
 }
 // The size of the old weather is one of these numbers: see slider.
 refreshPlacement=now=>{for(const [key,show] of shows)show((now.placement??defaultPlacement)[key]);};
 panel.append(heading,status,fields);
 if(coordinates){
  const more=el('details',undefined,'placement-more');
  more.open=!!showPivot;
  more.append(el('summary','중심점 · 정렬'),pivots,align);
  panel.append(more);
 }else panel.append(align,el('p','효과를 끌어 이동하고 ↻로 회전, ↘로 크기를 조절하세요. 중심점은 회전과 크기의 기준입니다.','subtle'));
 root.append(panel);
}
let previewNumber=1,variantView;
function previewVariant(view){
 if(variantView?.base!==view||variantView.number!==previewNumber){
  // Only the preview's shot changes. Never modify the work, handoff or single sheet.
  const scenario=structuredClone(view.scenario);
  scenario.events[0].event.variantNumber=previewNumber;
  variantView={base:view,number:previewNumber,scenario,recipe:{...view.recipe,scenarios:[scenario]}};
 }
 return variantView;
}
function syncVariants(){
 const mode=$('#variant-mode'),count=$('#variant-count'),preview=$('#variant-preview');
 const total=doc.variantCount??1,random=total>1;
 const available=compiled.recipe.bindings.some(b=>b.variantCount);
 mode.value=random?'random':'fixed';
 count.value=String(random?total:8);
 count.disabled=!random;
 preview.disabled=!available;
 if(previewNumber>total||!available)previewNumber=1;
 if(preview.options.length!==total){
  preview.replaceChildren(...Array.from({length:total},(_,i)=>new Option(String(i+1),String(i+1))));
 }
 preview.value=String(previewNumber);
 $('#variant-summary').textContent=available?previewNumber+' / '+total:'';
 $('#variant-tip').hidden=!random;
 $('#variant-empty').hidden=!random||available;
 const cue=selected(),lock=$('#variant-lock');
 if(lock&&cue){
  lock.disabled=!canVary(cue,effectById(cue.effect));
  lock.checked=lock.disabled||!!cue.variantLocked;
 }
 mode.onchange=count.onchange=()=>{
  if(!edit(d=>{
   if(mode.value==='random')d.variantCount=Number(count.value);
   else{
    delete d.variantCount;
    for(const row of d.cues)delete row.variantLocked;
   }
  },{persistFirst:true,keepTime:time}))syncVariants();
 };
 preview.onchange=()=>{
  previewNumber=Number(preview.value);
  revision++;dirty=true;
  syncVariants();
 };
}
function syncFlight(){
 if(!skillWorkspace)return;
 syncVariants();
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
 const path=$('#pattern-path').selectedOptions[0];
 $('#pattern-summary').textContent=(globalThis.studioLocale?.source(path)??path.textContent)+' · '+pattern.count+'발'+(pattern.links?' · 연쇄 '+pattern.links+'회':'');
}
const viewSlider=$('#view-angle'),viewOriginal=$('#view-original'),viewSteps=new WeakSet();
let dragDocument=null;
function setView(angle,dragging=false){
 if(angle===doc.viewElevation)return;
 const record=!dragging||dragDocument!==doc;
 if(edit(d=>{
  if(angle===undefined)delete d.viewElevation;
  else d.viewElevation=angle;
 },{keepTime:time,record,persistFirst:true,redraw:record,viewOnly:true})){
  if(record)viewSteps.add(history.at(-1));
  dragDocument=dragging?doc:null;
 }else syncView();
}
const showAngle=bindViewAngle(viewSlider,$('#view-value'),$('#view-presets'),setView);
viewSlider.onchange=viewSlider.onblur=viewSlider.onpointercancel=()=>{dragDocument=null;};
viewOriginal.onclick=()=>setView(undefined);
function syncView(){
 const bar=$('#stage-view');
 bar.hidden=!doc.cues.some(supportsView);
 if(bar.hidden)return;
 const original=doc.viewElevation===undefined;
 showAngle(doc.viewElevation??45);
 viewOriginal.setAttribute('aria-pressed',String(original));
 if(original){
  $('#view-value').textContent='—';
  viewSlider.setAttribute('aria-valuetext','원래 모양');
  for(const b of $('#view-presets').children)b.setAttribute('aria-pressed','false');
 }
}
function syncMode(){
 syncView();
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
 if(replacing&&(replacing!==selectedId||!doc.cues.some(c=>c.id===replacing)))startReplacing(null);
 libraryBrowser?.sync();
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
 types.sync(doc,compiled.scenario);scene.update();timeline.draw();linkGraph?.draw();
 $('#document-name').value=doc.name;syncHistory();
 $('#sheet-size').checked=!!doc.sheet;$('#sheet-note').textContent='';
 // Particles that leave the picture of their own layer are gone from every file below.
 exportRoom(layersOf(doc));
 $('#cue-count').textContent=doc.cues.length+'개';$('#focus-preview').disabled=!selected();updateTransport();
}
function syncHistory(){$('#undo').disabled=!history.length;$('#redo').disabled=!undone.length;}
function previewDuration(){return previewEndTime(doc,compiled.scenario);}
function updateTransport(){
 timeline.scrub(time);scene.paint();
 $('#play').textContent=playing?'Ⅱ 일시정지':solo?'▶ 선택 재생':'▶ 전체 재생';
 const end=Math.max(previewDuration(),draft?time:0);
 $('#seek').step=timeline.frames?1/FPS:.01;
 $('#seek').max=end;$('#seek').value=time;
 $('#time').textContent=time.toFixed(2)+' / '+end.toFixed(2)+'초'+(timeline.frames?' · '+Math.floor(time*FPS+1e-6)+'장':'');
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
   text.append(el('strong',cueTitle(cue),api.literalTitle(cue)?'user-label':''),el('small',cueSummary(cue)));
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
function slider(root,cue,option,label){const wrap=el('div',undefined,'option'),line=el('label',label),shown=shownOption(cue,option.key),value=el('output',String(shown)+(option.unit?' '+option.unit:'')),input=el('input');input.type='range';input.min=option.min;input.max=option.max;input.step=option.step??1;input.value=shown;input.setAttribute('aria-label',label);input.dataset.optionKey=option.key;line.append(value);input.oninput=()=>{const n=Number(input.value);value.textContent=n+(option.unit?' '+option.unit:'');edit(d=>changeSettings(d,cue.id,{[option.key]:n}),{redraw:false,coalesce:cue.id+option.key});};wrap.append(line,input);
 if(option.key==='studioScale'&&isOldWeather(cue)){
  // The same number as the scale of the placement, which may be set there or on the canvas.
  const note=el('div',undefined,'size-note');wrap.append(note);
  refreshSize=now=>{const size=shownOption(now,option.key);input.value=size;value.textContent=size;note.replaceChildren(...sizeNote(now));};
  refreshSize(cue);
 }
 root.append(wrap);}
/** What a stored size of the old weather means for its picture, where that is not plain to see. See src/effects/weather-size.js. */
function sizeNote(cue){
 const stored=cue.options.studioScale,size=shownOption(cue,'studioScale'),state=sizeState(cue),line=text=>el('p',text,'subtle');
 if(state==='unseen')return [line('저장된 크기 '+stored+'배는 이 그림에 적용된 적이 없어 지금도 '+size+'배로 보입니다. 여기서 크기를 바꾸면 적용됩니다.')];
 if(state==='split')return [line('저장된 크기 '+stored+'배는 앞쪽 입자에만 적용되어 배경은 따로 보입니다. 저장할 때의 모습이라 그대로 두었습니다. 크기를 바꾸면 전체가 함께 바뀝니다.'),
  button('전체를 '+size+'배로 맞추기',()=>edit(d=>changeSettings(d,cue.id,{studioScale:size}),{persistFirst:true,message:'배경과 입자를 '+size+'배로 맞췄습니다. 실행 취소로 되돌릴 수 있습니다.'}),'match-size')];
 if(state==='marked')return [line('이 크기는 1.7 개발 중 한 버전만 읽는 방식으로 저장되어 있습니다. 그대로 두면 그림이 바뀌지 않지만 그 전 버전에서는 열리지 않습니다. 크기를 다시 정하면 이전 버전도 읽는 방식으로 바뀝니다.'),olderButton()];
 return cue.placement&&cue.placement.scale!==1?[line('이 크기는 「배치 배율」로 저장되어 이전 버전의 Studio에서도 같은 그림으로 열립니다.')]:[];
}
// A copy for the versions before a choice or a mark that they do not know. The work itself stays as it is.
function olderButton(){
 const older=button('이전 버전에서 열 파일로 저장',()=>{
  const strays=doc.cues.some(c=>c.options.margin&&effectById(c.effect)?.kit),marked=doc.cues.some(c=>c.options.resize);
  downloadBlob(new Blob([serializeGuidedDocument(withoutRoom(doc))],{type:'application/json'}),doc.id+'.older.guided.json');
  notice((strays?'「'+strayWords.label+'」'+josa(strayWords.label,'을')+' 모두 끈 복사본을':'이전 버전에서 열 복사본을')+' 따로 저장했습니다. '+
   (doc.cues.some(c=>c.anchorToFeet)?'복사본에서 발밑 고정을 껐습니다. ':'')+
   (marked?'안개는 지금 크기 그대로 「배치 배율」에 옮겨 담았습니다. 줄인 안개는 경계가 조금 더 또렷합니다. 이전 버전에서는 「크기」 대신 「배치 배율」로 조절하세요. ':'')+
   (doc.beats||doc.cues.some(c=>c.follow)?'기준 연결은 풀고, 다른 레이어를 따라가던 줄은 시작할 때 자리에 고정했습니다. ':'')+'지금 작업은 그대로입니다. 이전 버전에 없는 재료가 들어 있으면 거기서 열리지 않습니다.');
 });
 older.id='save-older';older.title='이 선택을 모르는 이전 버전의 Studio에서도 열리도록 고친 복사본을 파일로 저장합니다. 그 버전에 없는 재료가 들어 있으면 열리지 않습니다.';
 return older;
}
const simpleLabels={studioScale:'크기',radius:'본체 크기',size:'입자 크기',studioGlow:'빛 강도',glow:'빛 강도',studioOpacity:'선명도',opacity:'선명도'};
function paletteControl(root,cue,option){const wrap=el('div',undefined,'option');wrap.append(el('label',option.key==='palette'?'색상':option.label));if(option.type==='select'){const select=el('select');for(const value of option.values)select.add(new Option(({fire:'불꽃색',ice:'얼음색',violet:'보라색'})[value]??value,value));select.value=cue.options[option.key];select.setAttribute('aria-label','색상');select.onchange=()=>edit(d=>d.cues.find(c=>c.id===cue.id).options[option.key]=select.value);wrap.append(select);}else if(option.type==='palette'){const presets=el('div',undefined,'palette-presets');const presetColors={fire:['#4a1712','#ff650d','#fff3a6'],ice:['#121e4a','#18c9f4','#e5ffff'],violet:['#29124a','#d127ed','#ffe8ff']};for(const [key,label]of [['fire','불꽃색'],['ice','얼음색'],['violet','보라색']])presets.append(button(label,()=>edit(d=>{const c=d.cues.find(c=>c.id===cue.id),colors=presetColors[key],length=c.options[option.key].length;c.options[option.key]=Array.from({length},(_,i)=>{const t=i/(length-1)*2,a=Math.min(1,Math.floor(t)),u=t-a;return '#'+[1,3,5].map(p=>Math.round(parseInt(colors[a].slice(p,p+2),16)*(1-u)+parseInt(colors[a+1].slice(p,p+2),16)*u).toString(16).padStart(2,'0')).join('');});})));wrap.append(presets);const chips=el('div',undefined,'color-chips');cue.options[option.key].forEach((color,i)=>{const input=el('input');input.type='color';input.value=color;input.setAttribute('aria-label',option.label+' '+(i+1));input.oninput=()=>edit(d=>d.cues.find(c=>c.id===cue.id).options[option.key][i]=input.value,{redraw:false,coalesce:cue.id+option.key+i});chips.append(input);});wrap.append(chips);}else{const input=el('input');input.type='color';input.value=cue.options[option.key];input.setAttribute('aria-label',option.label);input.oninput=()=>edit(d=>d.cues.find(c=>c.id===cue.id).options[option.key]=input.value,{redraw:false,coalesce:cue.id+option.key});wrap.append(input);}root.append(wrap);}
function advancedInput(root,label,value,spec,onchange){
 const wrap=el('label',label),input=el(spec.type==='select'?'select':'input');
 if(spec.type==='select'){
  for(const v of spec.values)input.add(new Option(Array.isArray(v)?v[1]:spec.labels?.[v]??({active:'바로 시작',original:'원본 시점 유지'})[v]??v,Array.isArray(v)?v[0]:v));
 }else{
  input.type=spec.type==='palette'?'text':spec.type==='boolean'?'checkbox':spec.type??'number';
  for(const k of ['min','max','step'])if(spec[k]!==undefined)input[k]=spec[k];
 }
 const show=()=>{
  if(spec.type==='boolean')input.checked=value;else input.value=spec.type==='palette'?value.join(', '):value;
  // Imported durations may be exact frame fractions. Shorten only the display.
  if(layerSlot&&input.type==='number'&&(spec.step==='any'||spec.time)){
   const rounded=Number(value.toFixed(4));
   if(rounded>=spec.min&&rounded<=spec.max)input.value=rounded;
  }
 };
 show();
 input.setAttribute('aria-label',label);
 input.onchange=()=>{
  if(input.type==='number'&&!input.value.trim()){input.value=value;return;}
  const next=spec.type==='boolean'?input.checked:spec.type==='palette'?input.value.split(',').map(s=>s.trim()):input.type==='number'?Number(input.value):input.value;
  if(next!==value&&onchange(next))value=next;
 };
 wrap.append(input);root.append(wrap);
 // A value that another control changed.
 return next=>{if(next!==value){value=next;show();}};
}
let refreshLayerTiming=null,refreshLinks=null,refreshPlacement=null,refreshSize=null;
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
 group.append(el('strong','효과에서 가져온 고리','ring-heading'));
 for(const preset of [...ringPresets,...floorRings]){
  const sample=applyRingPreset(createGuidedCue(cue.effect),preset.id);
  sample.options.style=cue.options.style;
  const pick=button(preset.name,()=>{
   const changed=edit(d=>applyRingPreset(d.cues.find(c=>c.id===cue.id),preset.id),
    {message:preset.name+' 적용 · 실행 취소로 이전 설정을 복원할 수 있어요.'});
   if(changed)$('#inspector [data-ring-preset="'+preset.id+'"]')?.focus({preventScroll:true});
  });
  pick.dataset.ringPreset=preset.id;
  pick.setAttribute('aria-pressed',String(cue.options.profile===preset.id));
  pick.title=preset.name+' · '+sample.duration.toFixed(2)+'초'+(preset.note?' · '+preset.note:'');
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
 // The usual values of the drawing the layer has: the old one starts without the light the new one has.
 const base={...(cue.options.edition===REDRAWN?createDefaultCue:createGuidedCue)(cue.effect),name:'기본값'};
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
 // Below the presets and marked, because nobody has decided on these yet.
 for(const sample of draftPresets(cue.effect)){
  const pick=button(sample.name+' · 검토 중',()=>apply({...sample,name:sample.name+'(검토 중)'},sample.id),'draft-preset');
  pick.dataset.materialPreset=sample.id;
  pick.title='검토 중 · '+sample.duration.toFixed(2)+'초';
  const preview=applyMaterialPreset(structuredClone(current),sample);
  pick.prepend(materialThumb(effect,preview.options,preview.duration));
  group.append(pick,el('small',sample.hint+' 아직 확정한 프리셋이 아닙니다.'));
 }
 const rule=styleRule(effect,cue.options.style);
 group.append(el('small',rule?.hint??hints[effect.material]));
 if(rule?.guide)group.append(el('small',rule.guide,'range-guide'));
 return group;
}
// The movements of a separate material are a choice inside it. Its time follows, unless somebody set another one.
let refreshKit=null;
const shortTime=seconds=>Number(seconds.toFixed(2))+'초';
function kitMotionControl(cue,effect,showDuration){
 const box=el('div',undefined,'kit-motion'),motion=kitMotion(cue),option=effect.options.find(o=>o.key==='motion');
 advancedInput(box,option.label,cue.options.motion,option,value=>{
  const own=ownDuration(doc,selected());
  const changed=edit(d=>changeSettings(d,cue.id,{motion:value}),{message:'「'+option.labels[value]+'」 움직임으로 바꿨어요. '+(own===null||cue.untilEnd?'':'정해 둔 '+shortTime(own)+'는 그대로입니다. ')+'실행 취소로 되돌릴 수 있습니다.'});
  if(changed)$('#inspector .kit-motion select')?.focus({preventScroll:true});
  return changed;
 });
 const time=el('div',undefined,'kit-time'),words=el('small');
 const back=button('',()=>edit(d=>{const c=d.cues.find(c=>c.id===cue.id);c.duration=usualTime(d,c).duration;},{message:'보이는 시간을 기본 길이로 맞췄습니다. 실행 취소로 되돌릴 수 있습니다.'}));
 back.id='kit-usual-time';time.append(words,back);
 // An estimate for every seed: whether this one is really cut can only be seen.
 const crop=el('small','','bad'),brim=el('small');
 crop.id='kit-crop';brim.id='kit-brim';
 box.append(el('small',motion.note),time,crop,brim);
 // Numbers are set without drawing the panel anew, and what they mean for the time and the size has to follow.
 refreshKit=now=>{
  const own=ownDuration(doc,now),usual=usualTime(doc,now).duration;
  showDuration(now.duration);
  const {margin,studioScale}=now.options,lost=kitLost(now),px=Math.ceil(lost*2)/2;
  crop.hidden=!kitCropped(now);
  crop.textContent='지금 크기에서는 한 장에 담을 수 있는 512픽셀을 넘어 가장자리가 '+(px>=1?'시드에 따라 '+Math.ceil(px)+'픽셀까지 ':'')+'잘릴 수 있습니다. 잘려 보이면 「전체 크기」나 '+(Object.hasOwn(now.options,'tall')?'「높이」를':'「퍼짐」을')+' 줄이세요.';
  // What so few seeds lose that the general warning would say too much.
  brim.hidden=!crop.hidden||!margin||px<=0;
  if(!brim.hidden)brim.textContent=margin!==kitMargin(now.effect)?'시드 수백 가지에 하나꼴로 맨 끝이 '+px+'픽셀까지 잘릴 수 있습니다. 「'+strayWords.label+'」를 껐다가 다시 켜면 그만큼 더 넓어집니다.':
   '한 장의 최대 크기 512픽셀을 다 쓰는 움직임입니다. 드문 시드에서 맨 끝 '+px+'픽셀의 아주 옅은 빛이 빠질 수 있습니다. 모두 담으려면 「전체 크기」를 '+Math.floor(studioScale*19)/20+'배로 줄이세요.';
  time.hidden=own===null||!!now.untilEnd||now.link==='flight';
  if(time.hidden)return;
  words.textContent='보이는 시간을 '+shortTime(own)+'로 정해 두었습니다. '+(own<usual&&!now.cycle&&!seamless(now.options.motion)?'이 움직임은 앞부분만 보입니다. ':'')+'움직임이나 재료를 바꿔도 유지됩니다.';
  back.textContent='기본 길이 적용 · '+shortTime(usual);
 };
 refreshKit(cue);
 return box;
}
let refreshConversion=null;
function conversionPanel(cue,part){
 const profile=cue.originalPart?conversionFor(cue.originalPart):ringPresets.find(p=>p.reference===part?.id);
 if(!profile)return null;
 const panel=el('div',undefined,'conversion-panel');
 const note=el('small');
 if(cue.originalPart){
  const undo=button('분리 재료로 복원',()=>{
   if(!confirmUI(profile.name+'의 분리 재료와 전환 전 길이로 복원할까요? 고리 설정은 사라지고 현재 배치와 시작 시점은 유지됩니다.'))return;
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
 refreshLinks=null;
 refreshKit=refreshPlacement=refreshSize=null;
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
 if(!cue){root.append(el('p',layerSlot?'재료를 추가하면 여기서 시작 시간, 크기와 색상을 바꿀 수 있어요.':'「＋ 효과 추가」에서 시작하세요.','empty'));return;}const effect=effectById(cue.effect),head=el('div',undefined,'selected-title'),text=el('div');text.append(el('h3',titleOf(effect),effect.sourceKind?'user-label':''),el('p',effect.part?effect.part.roleName+(cue.options.quality?' · '+qualityLabel(cue.options.quality)+(heldQuality({id:effect.part.id,edition:cue.options.edition})?' (원본에서만)':''):'')+(cue.options.edition?' · '+editionLabel(effect.id,cue.options.edition):''):effect.kit?(effect.kit.shared?'공용 재료':'분리 재료')+' · '+effect.kit.groupLabel:effect.material?ringName(effect,cue.options)||cue.options.style+(cue.options.edition?' · '+editionLabel(effect.id,cue.options.edition,cue.options.style):''):cue.options.assembly?'「'+cue.options.assembly.name+'」 조립':cue.options.edition?editionLabel(effect.id,cue.options.edition)+' 버전':'이 효과 하나만 수정합니다'));head.append(thumb(effect,cue),text);
 if(layerSlot){const swap=button('교체',()=>startReplacing(cue.id),'replace-layer');swap.setAttribute('aria-label','다른 효과로 교체');swap.title='시간과 위치를 둔 채 라이브러리에서 다른 재료나 완성 효과를 고릅니다.';head.append(swap);}
 root.append(head);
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
 // A ring with the values of an effect is drawn the same in every version: only the plain ring has something to choose there.
 const projected=elevationFor(doc,cue)!==undefined;
 const spatialIce=projected&&cue.effect===iceSpikes;
 if(projected&&doc.viewElevation===undefined){
  const label=el('p',undefined,'subtle');
  label.append(el('span','가져온 시점'),' · '+cue.sourceElevation+'°');
  if(spatialIce)text.lastElementChild.replaceWith(label);
  else (settings??root).append(label);
 }
 else if(spatialIce)text.lastElementChild.textContent='공통 시점에 맞춘 입체 가시를 표시합니다.';
 else if(projected)(settings??root).append(el('p','공통 시점이 세로 비율을 대신합니다.','subtle'));
 const preset=effect.material==='ring'&&ringPreset(cue.options.profile),edition=preset||spatialIce?null:editionControl(effect.id,titleOf(effect),cue.options.edition,id=>{
  if(!mayDropAssembly(cue.id,'그림 버전을 바꾸면'))return false;
  if(!edit(d=>{const c=d.cues.find(c=>c.id===cue.id);dropAssembly(c);putEdition(c,id);},{persistFirst:true,
   message:(id?editionLabel(effect.id,id,cue.options.style)+' 버전을 적용했습니다.':'이전 저장본의 그림으로 되돌렸습니다.')+' 실행 취소로 바꿀 수 있어요.'}))return false;
  root.querySelector('.edition-control select')?.focus({preventScroll:true});
 },cue.options.style);
 // A basic material has its versions under the shape they belong to.
 if(edition&&!effect.material)(settings??root).append(edition);
 const assembled=assemblyControl(cue,effect);
 if(assembled)root.append(assembled);
 const margin=marginControl(effect.id,titleOf(effect),cue.options.margin,value=>{
  if(!edit(d=>setMargin(d.cues.find(c=>c.id===cue.id).options,value),{persistFirst:true,
   message:(value?(effect.kit?'멀리 가는 조각까지 담게 그림 영역을 넓혔습니다.':'위아래 여백을 넓혔습니다.'):effect.kit?'예전 출력 크기로 되돌렸습니다.':'원래 출력 크기로 되돌렸습니다.')+' 실행 취소로 바꿀 수 있어요.'}))return false;
  root.querySelector('.margin-control input')?.focus({preventScroll:true});
 },effect.kit?kitStrays(cue)&&strayWords:undefined,kitMargin(effect.id));
 const older=effect.kit&&cue.options.margin?olderButton():null;
 if(margin&&!effect.kit)(settings??root).append(margin);
 if(qualityDescription(effect.part?.id)){
  const adjust=button('보정 강도 조절',()=>adjustLayer(cue,effect.part),'adjust-quality');
  adjust.id='layer-quality';(settings??root).append(adjust);
  const held=holdQuality(adjust,effect.part.id,cue.options);
  if(held)adjust.after(held);
 }
 const advanced=el('details',undefined,'advanced');
 advanced.open=!!expanded;
 advanced.append(el('summary',layerSlot?'고급 편집 · 재료 속 합성, 원본 옵션':effect.part?'반복 · 재생 기준 · 원본 옵션':'고급 설정 · 시간 / 위치 / 원본 옵션'));
 const actions=el('div',undefined,'inspector-actions');
 const nodes=button('노드로 편집',openNodes);nodes.id='edit-nodes';actions.append(nodes);
 const toggle=button(cue.enabled?'켜짐 ✓':'꺼짐',()=>edit(d=>d.cues.find(c=>c.id===cue.id).enabled=!cue.enabled));
 toggle.setAttribute('aria-pressed',String(cue.enabled));
 if(layerSlot){
  nodes.textContent=effect.particle?'이 재료 속 입자 합성':'이 재료 속 합성';
  nodes.title='이 레이어 하나의 원본을 고치는 창입니다. 레이어끼리 시간과 위치를 잇는 곳은 화면 아래의 「노드」입니다.';
  advanced.append(actions);
 }else{actions.append(button('다른 효과로 교체',()=>openPicker({type:'replace',cueId:cue.id})),toggle);root.append(actions);}
 if(effect.sourceKind==='frames'){
  const src=stageSource(doc,cue.effect).document;
  root.append(el('p','렌더링한 '+src.frames.length+'프레임 · '+src.fps+' fps · 노드에서 불투명도와 발광을 조절하세요.','subtle'));
 }
 if(effect.particle||effect.sourceKind==='frames'){
  const room=el('p',undefined,'particle-room');
  root.append(room);bindParticleRoom(room)([[stageSource(doc,cue.effect).document,'']]);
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
 if(doc.variantCount){
  const label=el('label',undefined,'variant-lock'),lock=el('input');
  lock.type='checkbox';lock.id='variant-lock';
  lock.disabled=!canVary(cue,effect);
  lock.checked=lock.disabled||!!cue.variantLocked;
  label.title='개별 시드, 저장된 패턴과 묶음, 가져온 원본은 항상 고정됩니다.';
  label.append(lock,'이 레이어 고정');
  lock.onchange=()=>edit(d=>{
   const row=d.cues.find(c=>c.id===cue.id);
   if(lock.checked)row.variantLocked=true;
   else delete row.variantLocked;
  },{persistFirst:true,keepTime:time});
  root.append(label);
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
 const personal=supportsPreset(effect.id),keeps=!!presetSpec(effect.id);
 const timing=layerSlot||effect.part||personal?el('div',undefined,'placement-fields part-timing'):advanced;
 const coordinates=layerSlot?el('div',undefined,'placement-fields'):null;
 if(layerSlot||personal)root.append(timing);
 // A changed start or duration affects group timing and keyframe seeking.
 const set=(k,v)=>edit(d=>d.cues.find(c=>c.id===cue.id)[k]=v,{redraw:false,keepTime:layerSlot&&k.startsWith('offset')?time:null});
 let showDuration;
 for(const [k,label,min,max,step]of [['delay','시작을 늦추기 (초)',0,effect.delayLimit??3,effect.part?'any':.01],['duration','보이는 시간 (초)',effect.minDuration??.05,cueDurationLimit(effect,cue),effect.sourceKind||effect.material||effect.part?'any':.01],['offsetX',cue.follow?'본체에서 가로':'가로 위치',-128,128,1],['offsetY',cue.follow?'본체에서 세로':'세로 위치',-128,128,1]]){
  const show=advancedInput(coordinates&&k.startsWith('offset')?coordinates:timing,label,cue[k],{min,max,step,time:k==='delay'||k==='duration'},v=>set(k,v));
  if(k==='duration')showDuration=show;
 }
 if(links){
  const keeps=links.panel(cue);
  refreshLinks=keeps.refresh;
  timing.after(keeps.node);
 }
 if(personal){
  settings=el('div',undefined,'material-controls');
  settings.append(materialPicker(cue,effect));
  if(effect.material==='ring')settings.append(ringPicker(cue,effect));
  settings.append(personalPresets.view());
  root.append(settings);
 }
 if(effect.kit){
  settings=el('div',undefined,'material-controls kit-material');
  settings.append(kitMotionControl(cue,effect,showDuration));
  settings.append(...[margin,older].filter(Boolean));
  root.append(settings);
 }
 drawPlacement(root,cue,coordinates,showPivot,appearance);
 const options=visibleOptions(effect,cue).filter(o=>!projected||o.key!=='aspect');
 const materialSelects=effect.material?options.filter(o=>o.type==='select'):effect.kit?options.filter(o=>['tint','form','side','path'].includes(o.key)):[];
 if(materialSelects.length){
  const shape=el('div',undefined,'material-inspector');
  for(const option of materialSelects){
   advancedInput(shape,option.label,cue.options[option.key],option,
    value=>edit(d=>setOption(effect,d.cues.find(c=>c.id===cue.id),option.key,value)));
   if(option.key==='style'&&edition)shape.append(edition);
  }
  (settings??root).append(shape);
 }
 const palettes=paletteOptions({...effect,options}).slice(0,effect.material?undefined:1);
 const colors=()=>{for(const option of palettes)paletteControl(appearance??settings??root,cue,option);};
 // Keep the two swatches together next to the shape and ending selectors.
 if(personal)colors();
 const simple=effect.material?options.filter(o=>o.type==='number'):effect.kit?easyOptions({...effect,options}):easyOptions(effect);
 for(const option of simple)slider(settings??root,cue,option,effect.material||effect.part||effect.kit?option.label:simpleLabels[option.key]??option.label);
 if(!personal)colors();
 if(effect.kit)settings.append(personalPresets.view());
 if(!effect.sourceKind&&!effect.kit&&!palettes.length)root.append(el('p','이 효과에는 바꿀 수 있는 색상 옵션이 없습니다.','subtle'));

 if(effect.part){
  (settings??root).append(el('p','흰색을 선택하면 원래 색으로 돌아갑니다.','subtle'));
  if(!layerSlot)root.append(timing);
 }
 const handled=new Set([...simple,...palettes,...materialSelects,...(effect.kit?[{key:'motion'}]:[])].map(o=>o.key));
 for(const o of options.filter(o=>!handled.has(o.key)&&!(layerSlot&&o.key==='seed')))advancedInput(advanced,o.label,cue.options[o.key],o,v=>edit(d=>setOption(effect,d.cues.find(c=>c.id===cue.id),o.key,v),{redraw:false}));
 if(layerSlot)root.append(layerPanel);
 else advanced.append(el('p','현재 사건: '+cue.trigger+' / 위치: '+cue.attachment+(cue.reason?' / 종료 이유: '+cue.reason:'')+'. 안내형 조립기에서 사건을 세밀하게 편집할 수 있습니다.'));
 advanced.append(el('p','크기·시간의 극단적인 조합은 효과를 자를 수 있습니다. 원본 자체의 여러 동작을 구간별로 분리하는 기능은 아닙니다.'));
 if(effect.unsupportedOptions?.length)advanced.append(el('p','미지원 원본 옵션: '+effect.unsupportedOptions.map(o=>typeof o==='string'?o:o.key+' ('+o.reason+')').join(' · ')));
 const reset=button('이 효과 옵션을 기본값으로',()=>{if(mayDropAssembly(cue.id,'옵션을 기본값으로 되돌리면'))edit(d=>{const c=d.cues.find(c=>c.id===cue.id);if(effect.kit){resetKit(d,cue.id);return;}dropAssembly(c);resetOptions(c,clone(createDefaultCue(cue.effect,cue.id).options));});}, '');reset.style.marginTop='14px';if(!effect.sourceKind)advanced.append(reset);root.append(advanced);
 const remove=button(layerSlot?'레이어 삭제':'효과 삭제',()=>edit(d=>{removeLayers(d,[cue.id]);pruneStageSources(d);},{message:'효과를 삭제했어요. 실행 취소로 되돌릴 수 있습니다.'+removeLayers(clone(doc),[cue.id])}),'danger');if(layerSlot)timelineActions.append(remove);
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
   commit(result.document,{focusId:result.cueId,message:'「'+effect.name+'」'+josa(effect.name,'을')+' '+(creation.save?'보관하고 ':'')+'구간에 추가했습니다.'});
  }
 });
}
function openParts(mode={type:'add'},token){
 playing=false;updateTransport();parts.open(doc,{...mode,routes:stagesFor(doc)},token);
}
$('#open-library').onclick=()=>openParts(layerSlot?libraryMode():undefined);

$('#picker-library').onclick=()=>{const mode=pickerMode;closePicker();openParts(mode);};
$('#open-materials').onclick=()=>{playing=false;updateTransport();mixer.open(doc,isLayerDocument(doc)?libraryMode():undefined);};
$('#flight-loop').onclick=()=>edit(d=>{
 for(const c of d.cues)if(stageOf(c,d)==='travel'&&!c.untilEnd){c.untilEnd=true;c.cycle??=c.duration;}
},{message:'비행 레이어가 대상이 끝날 때까지 반복됩니다.',persistFirst:true});
$('#picker-effects').onclick=()=>showPickerList('effects');
$('#picker-parts').onclick=()=>showPickerList('materials');
for(const [tab,other] of [['#picker-effects','#picker-parts'],['#picker-parts','#picker-effects']])$(tab).onkeydown=event=>{
 if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
 event.preventDefault();$(other).click();$(other).focus();
};
// The window that adds to a stage has the same two lists. The materials are the very list of the VFX workspace, moved in here.
function showPickerList(view){
 const materials=view==='materials';
 for(const [tab,list,on] of [['#picker-effects','#picker-effect-list',!materials],['#picker-parts','#picker-material-list',materials]]){
  $(tab).setAttribute('aria-selected',String(on));$(tab).tabIndex=on?0:-1;$(list).hidden=!on;
 }
 $('#picker-materials').hidden=$('#picker-library').hidden=!materials;
 $('#picker-create').hidden=materials||pickerMode?.type!=='add';$('#picker-import').hidden=materials;
 if(!materials)return;
 clearCandidate();
 useLibrary().show('materials',{keep:true});
 if(!$('#picker-material-list').contains($('#materials-panel')))$('#picker-material-list').append($('#materials-panel'));
 libraryBrowser.sync();
}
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
 const options=sourceNode?.options??effect.options;
 const projectedRing=cue.effect==='part-ring'&&elevationFor(original,cue)!==undefined;
 graph.open({particle:effect.particle,material:!!effect.kit,inside:layerSlot,value:sourceNode?.value??source?.document??cue,name:titleOf(effect),options:projectedRing?options.filter(o=>o.key!=='aspect'):options,
  uses:source?doc.cues.filter(c=>c.effect===source.id).length:1,
  build:sourceNode?.build??(draft=>createCatalogCueProject(draft,draft.group?.seed??original.seed,original)),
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
    // The time of a separate material follows its movement, as it does in the panel of the layer.
    if(effect.kit)changeSettings(next,cue.id,draft.options);
    else{
     // The size of the old weather is in its placement.
     target.options=clone(draft.options);
     if(draft.placement)target.placement=clone(draft.placement);else delete target.placement;
    }
    target.enabled=draft.enabled;
   }
   commit(next,{focusId:cue.id,keepTime:layerSlot?time:null,message:copied?'이 구간용 복제본에 적용했습니다.':'노드 변경을 적용했습니다.'});
  }
 });
}
function clearCandidate(){
 library.cancel();
 candidateRevision++;candidateId=null;candidateEdition=undefined;$('#candidate-version').replaceChildren();candidateProject=null;candidateReady=false;candidateAssembly=null;
 $('#assembly-action-error').hidden=true;
 $('#group-vfx-assembly').hidden=true;
 $('#open-vfx-assembly').hidden=true;$('#expand-vfx-assembly').hidden=true;
 candidateRenderer.cancel();candidateRoom([]);$('.picker-preview').scrollTop=0;
 $('#confirm-pick').disabled=true;$('#confirm-pick').textContent='선택 적용';
 $('#candidate-name').classList.remove('user-label');$('#candidate-name').textContent='효과를 골라 보세요';$('#candidate-description').textContent='';$('#candidate-status').textContent='';
 const preview=$('#candidate-canvas');preview.getContext('2d').clearRect(0,0,preview.width,preview.height);
}
const searchHint=$('#effect-search').placeholder;
function openPicker(mode){
 playing=false;updateTransport();pickerMode=mode;clearCandidate();
 const stage=stagesFor(doc).find(s=>s.id===mode.stage);
 $('#picker').classList.toggle('shelf-only',!!mode.shelf);
 $('#picker-destination').hidden=true;$('#picker-tabs').hidden=!!(mode.shelf||mode.example);
 document.body.classList.toggle('is-replacing',mode.type==='replace');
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
 const current=mode.type==='replace'&&effectById(doc.cues.find(c=>c.id===mode.cueId).effect);
 showPickerList(!mode.shelf&&current&&(current.kit||current.material||current.part)?'materials':'effects');
 $('#picker-title').textContent=mode.type==='add'?stage.label+' · 효과 추가':'선택한 효과 하나 교체';
 $('#picker-explanation').textContent=mode.type==='add'?'미리 본 뒤 추가하세요. 이미 들어간 효과는 유지됩니다.':'시작 시간·구간·위치와 직접 정한 길이는 유지하고, 선택한 효과와 옵션만 바꿉니다. 다른 효과는 그대로 둡니다.';
 if(mode.shelf){
  $('#picker-title').textContent='내 VFX';
  $('#picker-skill').value='current';
  if(mode.type==='add')destination(doc,mode.stage);
  $('#picker-explanation').textContent=mode.type==='replace'?'선택한 레이어의 시간과 위치는 그대로 두고 보관한 효과로 바꿉니다.':layerSlot?'미리 본 뒤 제작 중인 VFX에 추가하세요.':'대상 스킬과 발동 시점을 확인한 뒤 추가하세요. 적용 전에는 스킬이 바뀌지 않습니다.';
 }
 $('#effect-search').value='';$('#effect-category').value='all';$('#effect-kind').value='all';
 $('#effect-component').value=pickerComponents.some(c=>c.id===initialComponent)?initialComponent:'all';
 $('#effect-scope').value=isLayerDocument(doc)||pickerStage()==='custom'?'all':'recommended';
 drawCatalog();$('#picker').showModal();
 if(mode.shelf)$('#effect-search').focus();
}
function closePicker(){
 $('#picker').close();
 document.body.classList.toggle('is-replacing',!!replacing);
 if(pickerMode?.shelf){
  $('#shelf-mode').removeAttribute('aria-current');
  $(layerSlot?'#layer-mode':'#skill-mode').setAttribute('aria-current','page');
  document.title='Pixel Studio · '+(isLayerDocument(doc)?'VFX 제작':'스킬 제작');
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
   ?{...createStarterSkill(),id:'stage-'+crypto.randomUUID(),name:uiText('새 파이어볼')}:null;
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
   &&(effectSearchText(effect)+' '+titleOf(effect)+' '+aliases(titleOf(effect),effect.label)).toLowerCase().includes(q);
 }
 if(pickerMode?.shelf){
  const byName=effect=>effect.label.toLowerCase().includes(q);
  if(candidateId&&!library.visible(candidateId,byName))clearCandidate();
  const count=library.draw(byName,candidateId);
  $('#picker').classList.toggle('no-matches',!count);
  // In the VFX workspace this window is also where a source of the open work is used again.
  const own=layerSlot?stageSources(doc).map(source=>effectById(source.id)).filter(byName):[];
  sharedSources(mine,own);
  $('#effect-results').textContent=count?'보관한 효과 '+count+'개':q?'검색된 효과가 없어요.':'보관한 효과가 없습니다.';
  const grid=$('#effect-grid');
  grid.replaceChildren();
  if(!count&&q)grid.append(button('검색어 지우기',()=>{$('#effect-search').value='';drawCatalog();$('#effect-search').focus();}));
  if(!count&&!q){
   const create=el('a','VFX 제작으로 이동 →');
   create.href='easy.html?layers=1';
   if(layerSlot)create.onclick=event=>{event.preventDefault();closePicker();libraryBrowser.show('materials',{focus:true});};
   grid.append(create);
  }
  return;
 }
 const sources=stageSources(doc).map(source=>effectById(source.id)).filter(matchesFilters);
 function offered(item){
  return (component==='all'||item.components.includes(component))&&(kind==='all'||item.kind===kind)&&(cat==='all'||item.family===cat)&&item.terms.includes(q);
 }
 function recommended(e){
  if(!doc.scene)return isStageRecommended(e,stage);
  const kind=effectMetadata(e).primaryKind;
  if(stage==='travel')return ['cast','magic','particles'].includes(kind);
  if(stage==='impact')return ['impact','magic'].includes(kind);
  return isStageRecommended(e,stage)&&kind!=='projectile';
 }
 // One card for each finished effect. Those that are only there as materials are placed as all of them.
 const suits=item=>item.whole?item.kind==='impact'&&stage==='impact':recommended(effectById(item.id));
 const effects=finishedEffects.filter(item=>offered(item)&&(scope==='all'||suits(item)));
 if(candidateId&&!library.visible(candidateId,matchesFilters)&&!sources.some(e=>e.id===candidateId)&&!effects.some(e=>e.id===candidateId))clearCandidate();
 const savedCount=library.draw(matchesFilters,candidateId);
 sharedSources(mine,sources);
 effects.sort((a,b)=>Number(suits(b))-Number(suits(a)));
 $('#effect-results').textContent=(savedCount?'내 VFX '+savedCount+'개 · ':'')+(sources.length?'현재 조립 '+sources.length+'개 · ':'')+'기본 목록 현재 '+effects.length+'개 / 전체 '+finishedEffects.length+'개 · '+(scope==='recommended'?stageLabel+' 추천':'모든 구간')+' · 카드를 눌러 미리보기';
 const root=$('#effect-grid');root.replaceChildren();
 for(const item of effects){
  const card=button('',()=>item.whole&&pickerMode.type==='add'?useLibrary().openFinished(item.id):selectCandidate(item.id),'effect-card');
  card.dataset.effect=item.id;
  card.setAttribute('aria-pressed',String(candidateId===item.id));
  card.setAttribute('aria-label',item.title+' 미리보기');
  const used=doc.cues.filter(c=>c.effect===item.id).length;
  card.append(thumb({id:item.id}),el('strong',item.title),el('small',item.english+' · '+item.kindName));
  if(item.versions>1)card.append(el('small','그림 버전 '+item.versions+'개'));
  if(item.whole)card.append(el('small','재료 '+item.parts+'장으로 추가'));
  if(suits(item))card.append(el('small',stageLabel+' 추천','used'));
  if(used)card.append(el('small','내 작업에 '+used+'개 있음','used'));
  if(item.whole&&pickerMode.type!=='add')card.disabled=true;
  root.append(card);
 }
 if(!effects.length&&!sources.length&&!savedCount){root.append(el('p','현재 조건에 맞는 효과가 없어요. 구간·포함 요소·속성 조건을 초기화하거나 검색어를 바꿔 보세요.','empty'));root.append(button('필터 초기화 · 전체 보기',()=>{$('#effect-search').value='';$('#effect-category').value='all';$('#effect-component').value='all';$('#effect-kind').value='all';$('#effect-scope').value='all';drawCatalog();}));}
}
function sharedSources(root,sources){
 root.hidden=!sources.length;
 if(!sources.length)return;
 root.append(el('h3','현재 조립에서 원본 공유'));
 for(const source of sources){
  const pick=button(titleOf(source),()=>selectCandidate(source.id));
  pick.classList.add('user-label');
  pick.setAttribute('aria-pressed',String(candidateId===source.id));root.append(pick);
 }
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
 $('#candidate-name').textContent=finishedEffect(id)?.title??titleOf(e);
 $('#candidate-name').classList.toggle('user-label',!!(input||e.sourceKind));
 $('#candidate-status').textContent='미리보기 불러오는 중…';$('#confirm-pick').disabled=true;
 syncCandidateActions();
 if(isAssemblyVfx(input)){
  previewAssembly(input,candidateRevision);candidateRoom(layersOf(input));
 }else{
  const cue=e.sourceKind?null:createDefaultCue(id);
  candidateProject=cue?createCatalogCueProject(cue,doc.seed,doc):stageProject(input?{document:input}:stageSource(doc,id));
  const spatialIce=id===iceSpikes&&doc.viewElevation!==undefined;
  const versions=cue&&!spatialIce&&!pickerMode.example&&editionControl(id,titleOf(e),defaultEdition(id),value=>{
   candidateEdition=value;setEdition(cue.options,value);
   candidateRevision++;candidateRenderer.cancel();candidatePending=false;candidateReady=false;candidateTime=0;lastCandidate=0;
   candidateProject=createCatalogCueProject(cue,doc.seed,doc);
  });
  if(versions)$('#candidate-version').append(versions);
  if(e.sourceKind)candidateTime=Math.min(.3,candidateProject.duration/2);
  if(e.particle||e.sourceKind==='frames')candidateRoom([[input??stageSource(doc,id).document,'']]);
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
 if(!confirmUI(title+'에서 「'+input.name+'」'+josa(input.name,'을')+' 열까요? 그곳의 이전 작업을 백업하고 현재 작업은 그대로 유지합니다.'))return true;
 if(!saveLocal())throw Error('현재 작업을 자동 저장할 수 없습니다. 먼저 작업 파일을 보관하세요.');
 const token=crypto.randomUUID();
 sessionStorage.setItem('pixel-vfx-studio.open.'+token,serializeGuidedDocument(input));
 window.location.href=studioURL('easy.html?'+(layers?'layers=1&':'')+'open='+token);
 return true;
}
$('#open-vfx-assembly').onclick=()=>{
 const input=library.get(candidateId);
 try{
  if(!isAssemblyVfx(input)||transferWorkspace(input)||!confirmUI('현재 작업을 백업하고 「'+input.name+'」의 편집용 복사본을 열까요? 실행 취소로 돌아올 수 있어요.'))return;
  commit(input,{focusId:input.cues.find(c=>c.enabled)?.id,replace:true,otherCopy:true,message:'조립 복사본을 열었어요. 보관본은 유지됩니다.'});
  closePicker();
 }catch(error){showPickerError(error);}
};
function applyPicked(result,options){
 if(pickerMode.target){
  if(!confirmUI('현재 스킬 「'+doc.name+'」'+josa(doc.name,'을')+' 백업하고 새 파이어볼로 바꿀까요?'))return;
 }
 commit(result.document,{focusId:result.cueId,replace:!!pickerMode.target,persistFirst:!!pickerMode.target||!!library.get(candidateId),...options});
 closePicker();
}
$('#group-vfx-assembly').onclick=()=>{
 const input=library.get(candidateId);
 if(!input||pickerMode?.type!=='add')return;
 try{
  const result=expandAssembly(targetDocument(),input,{atStage:pickerMode.stage});
  applyPicked(result,{message:'「'+input.name+'」 묶음을 추가했어요. 각 레이어를 편집할 수 있습니다.'+result.note});
 }catch(error){showPickerError(error);}
};
$('#expand-vfx-assembly').onclick=()=>{
 const input=library.get(candidateId);
 if(!isAssemblyVfx(input)||pickerMode?.type!=='add')return;
 if(!confirmUI('숨긴 줄까지 '+input.cues.length+'줄을 원래 구간별로 추가할까요? 현재 조립의 구간 시간과 시드를 따릅니다.'))return;
 try{
  const result=expandAssembly(targetDocument(),input);
  applyPicked(result,{message:'편집 가능한 '+input.cues.length+'줄을 추가했어요.'+result.note});
 }catch(error){showPickerError(error);}
};
function candidateStatus(){
 if(!candidateAssembly)return '이 효과만 미리보기 · 적용 전';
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
 if(pickerMode.type==='replace'&&!mayDropAssembly(pickerMode.cueId,'선택한 효과로 교체하면'))return;
 try{
  const input=library.get(candidateId);
  if(candidateAssembly?.document.fps<30&&!confirmUI('용량에 맞춰 '+candidateAssembly.document.fps+'fps로 합쳤습니다. 미리 본 결과를 사용할까요?'))return;
  const result=candidateAssembly ? applyAssembly(targetDocument(),candidateAssembly,pickerMode)
   : input ? applySource(targetDocument(),input,pickerMode)
   : placeChoice(doc,pickerMode,{effect:candidateId,changes:candidateEdition?{edition:candidateEdition}:{}});
  const label=pickerMode.type==='add'?'효과를 추가했어요.':'선택 효과를 교체했어요.';
  const keepTime=candidateAssembly?assemblyFocus(result,candidateAssembly):null;
  applyPicked(result,{message:label,keepTime});
 }catch(e){showPickerError(e);}
};
$('#close-picker').onclick=closePicker;$('#cancel-pick').onclick=closePicker;$('#picker').addEventListener('cancel',e=>{e.preventDefault();closePicker();});$('#picker').addEventListener('click',e=>{if(e.target===$('#picker')){const r=$('#picker').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePicker();}});
$('#effect-kind').add(new Option('주요 종류 · 전체','all'));for(const [id,label]of Object.entries(primaryKinds))if(finishedEffects.some(e=>e.kind===id))$('#effect-kind').add(new Option(label,id));$('#effect-kind').value='all';$('#effect-kind').onchange=drawCatalog;
const pickerComponents=components.filter(c=>['body','particle','trail','light'].includes(c.id));
$('#effect-component').add(new Option('포함 요소 · 전체','all'));for(const c of pickerComponents)$('#effect-component').add(new Option(c.label,c.id));
const initialComponent=new URLSearchParams(globalThis.location?.search??'').get('component');
$('#effect-component').value=pickerComponents.some(c=>c.id===initialComponent)?initialComponent:'all';
$('#effect-component').onchange=drawCatalog;
$('#effect-category').add(new Option('속성·테마 · 전체','all'));for(const c of catalog.categories)if(finishedEffects.some(e=>e.family===c.id))$('#effect-category').add(new Option(c.label,c.id));
$('#effect-category').value='all';$('#effect-category').onchange=drawCatalog;
$('#effect-scope').onchange=drawCatalog;$('#effect-search').oninput=drawCatalog;
async function render(){
 // A frame that takes longer than one refresh of the screen would leave the
 // worker idle until the refresh after it. While the same document plays on,
 // ask for the next frame early. The answers arrive in order.
 const ahead=playing&&!draft&&painted===revision;
 if(pending>(ahead?1:0)||!dirty)return;
 pending++;dirty=false;
 const epoch=revision,preview=draft,at=time;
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
  if(skillWorkspace&&previewNumber>1)view=previewVariant(view);
  const result=await renderer.renderScenario(view.recipe,view.scenario.id,at,{
   width:canvas.width,height:canvas.height,pass:'composite',background:$('#background').value,pickRegions:true
  });
  if(epoch!==revision){
   dirty=true;
   if(!preview||preview.id!==draft?.id)return;
  }
  ctx.putImageData(new ImageData(result.rgba,result.width,result.height),0,0);
  // The clock of a playback starts at its first picture. See tick().
  if(painted!==epoch)last=performance.now();
  painted=epoch;drawn=at;lastState=result.state;lastStats=result.stats;scene.paint(result.stats.regions);
  $('#scene-error').hidden=true;
  $('#scene-stats').textContent=(solo?'선택 레이어만 보는 중':doc.cues.filter(c=>c.enabled).length+'개 효과 켜짐')+(result.stats.colorPixels||result.stats.lightPixels?'':' · 현재 시간에는 보이는 효과 없음');
 }catch(e){
  if(epoch===revision){
   playing=false;$('#scene-error').hidden=false;
   $('#scene-error').textContent='미리보기를 멈췄어요: '+e.message+' 선택 효과 구간 보기로 다시 시도하세요.';
   updateTransport();
  }
 }finally{pending--;}
}
async function renderCandidate(now){if(!pickerMode||!candidateProject||candidatePending)return;if(lastCandidate&&now-lastCandidate<65)return;lastCandidate=now;candidatePending=true;const epoch=candidateRevision;try{const r=await candidateRenderer.render(candidateProject,candidateTime,{pass:'composite',background:'#101722'});if(epoch!==candidateRevision)return;const c=$('#candidate-canvas'),cx=c.getContext('2d'),tmp=document.createElement('canvas');tmp.width=r.width;tmp.height=r.height;tmp.getContext('2d').putImageData(new ImageData(r.rgba,r.width,r.height),0,0);cx.fillStyle='#101722';cx.fillRect(0,0,256,256);cx.imageSmoothingEnabled=false;const scale=Math.min(256/r.width,256/r.height);cx.drawImage(tmp,(256-r.width*scale)/2,(256-r.height*scale)/2,r.width*scale,r.height*scale);candidateTime=(candidateTime+.07)%(candidateProject.duration+.35);candidateReady=true;$('#confirm-pick').disabled=!canInsert();$('#candidate-status').textContent=candidateStatus();}catch(e){if(epoch===candidateRevision){candidateReady=false;candidateProject=null;$('#confirm-pick').disabled=true;$('#candidate-status').textContent='이 효과 미리보기 실패: '+e.message;}}finally{candidatePending=false;}}
function tick(now){
 graph.render();mixer.render(now);myMaterials.render(now);types.render(now);aiMaker?.render(now);
 // A frame can start just before the picture that restarted the clock.
 const dt=last?Math.max(0,Math.min((now-last)/1000,.08)):0;last=now;
 if(playing&&!pickerMode){
  const from=time;
  // Every start and every change is a new revision. Until its first picture is
  // on the canvas the clock waits, so a worker that is still loading or
  // preparing the work never costs the opening frames.
  if(painted===revision)time=nextTime(time,dt,drawn);
  if(time>=previewDuration()){
   if($('#loop').checked){time=0;layerSeeds?.advance();}
   else{time=previewDuration();playing=false;}
  }
  // Where the clock stands still the same picture is not drawn again.
  if(time!==from)dirty=true;
  updateTransport();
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
$('#seek').oninput=()=>{const at=timeline.snap(Number($('#seek').value));layerSeeds?.settle();api.seek(at)};
$('#background').onchange=()=>{revision++;dirty=true;};
/** Another place for the nodes, or a group that is folded. It is no change of the effect: nothing is compiled or drawn again, and playing, the
 *  moment that is looked at and the choice stay. */
function setBoard(next,{message='',coalesce='',record=true}={}){
 next=settleBoard(next);
 if(JSON.stringify(next.board)===JSON.stringify(doc.board))return false;
 if(record){
  const now=performance.now();
  if(!coalesce||coalesce!==lastEdit||now-lastEditAt>700)remember(true);
  undone=[];lastEdit=coalesce;lastEditAt=now;
 }
 doc=clone(next);
 compiled={...compiled,handoff:{...compiled.handoff,guidedDocument:clone(doc)}};
 syncHistory();linkGraph.draw();
 if(saveLocal()&&message)notice(message);
 return true;
}
// One step back or forth. The work that is left goes on the other pile once the change has succeeded.
function travel(from,to,message){
 if(!from.length)return;
 const left=clone(doc),step=from.at(-1);
 historyCopies.set(left,copyScope);
 if(boardSteps.has(step))boardSteps.add(left);
 if(layerSlot&&bareWork(step)===bareWork(doc)){
  setBoard(step,{record:false,message:'노드의 자리와 접은 묶음만 '+(from===history?'되돌렸어요.':'다시 적용했어요.')+' 효과는 그대로입니다.'});
  lastEdit='';lastEditAt=0;
 }else{
  if(viewSteps.has(step))viewSteps.add(left);
  const viewOnly=viewSteps.has(step);
  commit(step,{record:false,message,viewOnly,keepTime:viewOnly?time:null});
 }
 enterCopy(historyCopies.get(step));
 from.pop();to.push(left);
 syncHistory();
}
$('#undo').onclick=()=>travel(history,undone,'바로 전 변경을 되돌렸어요.');
if(layerSlot)studioLink=mountStudioLink({
 read:()=>doc,
 apply(candidate,frame,replace=false){
  if(draft||seedView||exportWorker||pickerMode||graph.openNow||mixer.active||myMaterials.active||parts.active||
    libraryBrowser?.active||types.active||aiMaker?.active||assembler.active||document.querySelector('dialog[open]'))
    throw Error('열린 편집이나 미리보기를 마친 뒤 다시 제안해 주세요.');
  if(restoreFailed||unsaved)throw Error('저장 상태를 먼저 확인하세요.');
  assertCurrent();
  commit(candidate,{replace,persistFirst:true,keepTime:frame/FPS,
   ...(replace?{resetSolo:true,focusId:candidate.cues.find(c=>c.enabled)?.id}:{}),message:'MCP 수정안을 적용했습니다.'});
 }
});
$('#redo').onclick=()=>travel(undone,history,'되돌린 변경을 다시 적용했어요.');
document.addEventListener('keydown',e=>{const key=e.key.toLowerCase(),redo=key==='y'||key==='z'&&e.shiftKey;if((e.ctrlKey||e.metaKey)&&(key==='z'||redo)&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)&&!pickerMode&&!graph.openNow&&!mixer.active&&!myMaterials.active&&!parts.active&&!libraryBrowser?.active&&!types.active&&!aiMaker?.active&&!assembler.active){e.preventDefault();$(redo?'#redo':'#undo').click();}});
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
  if(pickerMode||graph.openNow||mixer.active||myMaterials.active||parts.active||libraryBrowser?.active||types.active||aiMaker?.active||assembler.active)throw Error('유형 선택, AI로 만들기, 효과 선택, 내 재료, 재료 조합, 재료·모듈, 노드 편집 창을 닫은 뒤 작업 파일을 열어 주세요.');
  compileGuidedDocument(candidate);
  if(transferWorkspace(candidate))return;
  const warning=studioLink?.sharing?' 열면 현재 MCP 공유가 종료됩니다.':'';
  if(!confirmUI('현재 작업을 가져온 파일로 바꿀까요? 현재 내용은 실행 취소와 이전 작업 복구에 보관합니다.'+warning))return;
  commit(candidate,{focusId:candidate.cues[0]?.id,replace:true,otherCopy:true,message:'작업을 열었어요. 기존 사건·옵션 값은 그대로 보존했습니다.'});
 },
 onError:message=>notice('파일을 열지 않았습니다: '+message)
});
$('#empty-document').onclick=()=>{
 if(!confirmUI((layerSlot?'빈 VFX로 시작할까요?':'빈 조립으로 시작할까요?')+' 현재 작업은 실행 취소로 되돌릴 수 있어요.'))return;
 const empty=isLayerDocument(doc)?createLayerDocument():createEasyDocument();
 empty.id='stage-'+crypto.randomUUID();
 empty.name=uiText(isLayerDocument(doc)?'나의 VFX':'새 조립');
 if(doc.scene)empty.scene=clone(doc.scene);
 empty.cues=[];
 replaceWorkingCopy(empty,layerSlot?'첫 재료를 선택하세요.':'효과를 추가할 구간을 선택하세요.');
};
function replaceWorkingCopy(next,message){
 try{commit(next,{focusId:next.cues[0]?.id,replace:true,otherCopy:true,message});}
 catch(error){notice('작업을 교체하지 못했습니다. '+error.message);}
}
$('#new-document').onclick=()=>{
 if(confirmUI('새 파이어볼로 시작할까요? 현재 작업은 실행 취소와 이전 작업 복구에 보관합니다.'))
  replaceWorkingCopy(newWork(false),'파이어볼 하나로 시작합니다.');
};
$('#restore-backup').onclick=()=>{
 try{
  const previous=parseGuidedDocument(localStorage.getItem(BACKUP));
  if(confirmUI('보관된 이전 작업으로 돌아갈까요? 지금 작업은 실행 취소로 되돌릴 수 있어요.'))
   commit(previous,{focusId:previous.cues[0]?.id,recover:true,message:'이전 작업을 복구했어요.'});
 }catch(e){notice('복구할 수 없습니다. '+e.message);}
};
$('#load-legacy').onclick=()=>{
 try{
  const previous=parseGuidedDocument(localStorage.getItem(LEGACY));
  if(confirmUI('같은 브라우저의 v0.9 작업을 복사해 가져올까요? v0.9 원본은 그대로 유지됩니다.'))
   replaceWorkingCopy(previous,'기존 작업을 복사해 가져왔어요. v0.9 원본 저장은 그대로입니다.');
 }catch(e){notice('가져오지 않았습니다. '+e.message);}
};
// Saved work keeps the columns it was exported with until this is switched on.
$('#sheet-size').onchange=()=>{
 const fit=$('#sheet-size').checked;
 edit(d=>{
  if(fit)d.sheet=newSheet();
  else delete d.sheet;
 },{redraw:false,keepTime:time,persistFirst:true,
  message:fit?'4096px을 넘는 시트는 모든 프레임이 들어갈 때만 열 수를 바꿉니다.':'시트를 원래 열 수로 저장합니다.'});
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
// The sheets of a few combat moves are too large for any number of columns.
// Tell the size and the choices before one is allocated. Other effects get the note after the export.
// Says 'same' to go on, 'scaled' to begin again with a smaller picture, or null to stop.
async function acceptSheet(work,sheet,cues,name,{path,again=false}){
 const large=work.sheet&&!sheet.compatible&&cues.some(c=>c.effect.startsWith('pixelfx-moves-')),built=cues.filter(needsAnswer),said=[];
 // An assembly can begin before the first frame and can last longer than one sheet holds. Nothing of it is left out without a question.
 for(const cue of again?[]:built){const cut=cue.options.assembly&&cutStart(cue.options.assembly);if(cut)said.push('「'+cue.options.assembly.name+'」 · '+cut.text+' 이 앞부분은 파일에 담기지 않습니다.');}
 if(built.length){
  if(!sheet.whole)return askSheet({question:sheetQuestion(sheet,name,{sheet:!!work.sheet}),warnings:[...said,...otherWays(work,sheet,built,path)],
   choices:sheetChoices(sheet,{kit:path==='kit',about:path==='scene'})});
  // The room for every seed may take a sheet past the size that every device reads, in a work that never asked for less.
  if(!sheet.compatible&&!work.sheet&&built.some(c=>!c.options.assembly))return askSheet({question:largeQuestion(sheet,name),warnings:said,choices:sheetChoices(sheet)});
 }else if(large)said.push(sheetWarning(sheet,name));
 if(!said.length)return 'same';
 const warning=said.join('\n\n');
 $('#sheet-note').textContent=warning;
 return confirmUI(warning+(large&&!built.length?'\n\n이 크기로 저장할까요?':'\n\n이대로 저장할까요?'))?'same':null;
}
// Where this export cannot be made smaller, the one that can.
function otherWays(work,sheet,built,path){
 if(path==='kit')return sheet.scaled?['이 ZIP은 레이어끼리 크기를 맞춰야 해서 줄여 담지 않습니다. 모두 담으려면 레이어의 「'+(built.some(c=>kitEffect(c.effect))?'전체 크기':'크기')+'」를 지금의 '+percent(sheet.scaled.scale)+' 이하로 낮추세요.']:[];
 if(path!=='scene'||sheet.scaled)return [];
 return ['투사체 경로는 줄일 수 없어 이 시트는 작게 담지 못합니다.',...built.map(cue=>{
  const {whole,scaled,requestedFrames}=planCueSheet(work,cue),name=cueTitle(cue);
  return whole?'「'+layerOnly+'」으로는 '+name+'의 '+requestedFrames+'장을 지금 크기로 모두 담을 수 있습니다.':
   scaled?'「'+layerOnly+'」으로는 '+name+'의 '+requestedFrames+'장을 '+percent(scaled.scale)+' 크기로 모두 담을 수 있습니다.':'';
 }).filter(Boolean)];
}
// What the file of such a layer has instead of what it had been asked for.
const assemblyNote=({sheetScale,frameCount,requestedFrames,skipping})=>[
 sheetScale<1?'그림은 작업의 '+percent(sheetScale)+' 크기입니다. 게임에서 '+enlarge(sheetScale)+'배로 그리면 원래 크기입니다. 작업은 그대로입니다.':'',
 frameCount<requestedFrames?requestedFrames+'장 가운데 '+frameCount+'장을 담았습니다. 빠진 시각은 atlas.json의 omittedAtMs에 있습니다.':'',
 skipping??''].filter(Boolean).map(t=>'\n'+t).join('');
const asksFirst=(work,cues)=>!!work.sheet||cues.some(needsAnswer);
// Runs an export, and once more from the start if a smaller picture was chosen for its sheet. `run(scale,onLayout)`; `stop` ends it.
const smaller=Error('smaller');
async function withChoice(work,path,run,stop){
 for(let scale=1;;){
  const onLayout=async(sheet,cue,name)=>{
   const answer=await acceptSheet(work,sheet,[cue].flat(),name,{path,again:scale<1});
   if(answer==='scaled'){scale=Math.floor(scale*sheet.scaled.scale*100+1e-6)/100;throw smaller;}
   if(answer===null)stop();
  };
  try{return await run(scale,onLayout);}catch(error){if(error!==smaller)throw error;}
 }
}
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
 $('#sheet-note').textContent='';
 try{
  const snapshot=clone(doc);
  const options={
   client,signal:controller.signal,
   onProgress(i,count){
    bar.max=count;bar.value=i;
    progress.querySelector('span').textContent=engine?Math.round(i/count*100)+'%':i+' / '+count;
   }
  };
  const on=snapshot.cues.filter(c=>c.enabled),asks=asksFirst(snapshot,on);
  if(engine){
   const {buildEngineKit}=await import('../export/engine-kit.js');
   const large=[];
   options.onSheet=(sheet,cue)=>{if(!sheet.compatible)large.push(cueTitle(cue)+' · '+sheetNote(sheet));};
   const kit=await withChoice(snapshot,'kit',(_,ask)=>buildEngineKit(snapshot,{...options,...(asks?{onLayout:(sheet,cue)=>ask(sheet,cue,cueTitle(cue))}:{})}),cancel);
   controller.signal.throwIfAborted();
   $('#sheet-note').textContent=large.join('\n');
   downloadBlob(kit,'game-'+snapshot.id+'.zip');
   status.textContent='게임 예제 ZIP 저장 시작 · 압축을 풀고 game.html을 여세요.';
   return;
  }
  const result=await withChoice(snapshot,'scene',(sheetScale,ask)=>buildStageReadyPackage(snapshot,{...options,sheetScale,...(asks?{onLayout:sheet=>ask(sheet,on,'전체 조립')}:{})}),cancel);
  downloadBlob(result.blob,result.filename);
  showExportedSheet(result.preview,result.filename);
  $('#sheet-note').textContent=[sheetNote(result.sheet)+assemblyNote(on.some(needsAnswer)?result:{}),cutNote(result.cutFrames)].filter(Boolean).join('\n');
  const {width,height}=result.preview.metadata.meta.vfx.stage.rect;
  status.textContent='저장 시작 · '+width+'×'+height+' px · '+result.frameCount+'프레임 · '+(result.durationMs/1000).toFixed(2)+'초'+
   (result.sheetScale<1?' · 작업의 '+percent(result.sheetScale)+' 크기':'')+
   (result.frameCount<result.requestedFrames?' · 시트 크기에 맞춰 중간 프레임을 줄였습니다.':'')+
   (result.clippedFrames&&!result.cutFrames?' · '+touchNote(result.clippedFrames):'');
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
 exportWorker=client;compositeButton.disabled=button.disabled=true;button.textContent='스프라이트 시트 생성 중…';$('#sheet-note').textContent='';
 let declined=false;
 const work=clone(doc),asks=asksFirst(work,[cue]),stop=()=>{declined=true;throw Error('저장을 취소했습니다.');};
 try{
  const result=await withChoice(work,'layer',(sheetScale,ask)=>buildCueReadyPackage(work,cue.id,client.atlasPng,
   {includePreview:true,sheetScale,...(asks?{onLayout:sheet=>ask(sheet,cue,cueTitle(cue))}:{})}),stop);
  downloadBlob(result.blob,result.filename);
  showExportedSheet(result.preview,result.filename);
  $('#sheet-note').textContent=[sheetNote(result.sheet)+(needsAnswer(cue)?assemblyNote({...result,frameCount:result.frames}):''),cutNote(result.cutFrames)].filter(Boolean).join('\n');
  const sampling=result.fps!==result.sourceFps?' 시트 크기에 맞춰 '+result.sourceFps+' → '+result.fps+' fps로 저장했습니다.':'';
  notice(result.filename+' 다운로드를 시작했습니다.'+sampling,button);
 }catch(error){notice(declined?'선택 효과 내보내기를 취소했습니다.':'효과 내보내기 실패: '+error.message,button);}
 finally{client.dispose();exportWorker=null;syncSheetButtons();button.textContent=layerOnly;}
};
$('#practice-stage').onclick=()=>{
 try{
  if(layerSeeds&&!layerSeeds.settle())return;
  prepareStage(doc);
  if(!saveLocal())return;
  window.location.href=studioURL(stageLink(sessionStorage,doc,{selectedId,time}));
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
window.addEventListener('pagehide',event=>{timeline.cancel();linkGraph?.cancel();cancelLibraryDrag?.();scene.cancel();exportWorker?.cancel();graph.dispose();if(mixer.active)mixer.close();if(myMaterials.active)myMaterials.close();if(parts.active)parts.close();if(libraryBrowser?.active)libraryBrowser.close();if(types.active)types.close();aiMaker?.close();assembler.close();if(event.persisted){renderer.cancel();candidateRenderer.cancel();}else{renderer.dispose();candidateRenderer.dispose();}});
// `settled`: the picture on the canvas is that of the work as it is, at the time shown.
Object.defineProperty(window,'vfxEasy',{value:Object.freeze({get settled(){return !dirty&&!pending&&painted===revision&&drawn===time},get document(){return clone(doc)},get recipe(){return clone(compiled.recipe)},get handoff(){return clone(compiled.handoff)},get state(){return clone(lastState)},get stats(){return clone(lastStats)},get time(){return time},get playing(){return playing},get selectedId(){return selectedId},get picker(){return pickerMode?{...pickerMode,candidateId,ready:candidateReady}:null},get historyLength(){return history.length},get assembly(){return assembler.active?{document:assembler.document,...assembler.numbers}:null}})});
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
if(layerSlot){
 const list=['effects','materials'].includes(query.get('browse'))?query.get('browse'):null;
 // A link from the material pages narrows the list to one of them. It never edits the work.
 const linked=!list&&shapeOf(query.get('material'));
 useLibrary();
 if(linked)libraryBrowser.find(linked.item?.preset??linked.id);
 libraryBrowser.show(list??'materials');
 layerWorkspace.setWide(!!list);
 layerWorkspace.showPanel(!list&&!linked&&doc.cues.length?'layer-properties':'layer-browser');
 $('#layer-empty').onclick=()=>{layerWorkspace.showPanel('layer-browser');libraryBrowser.show('materials',{focus:true});};
}
if(!restoreFailed&&query.has('open')){
 const key='pixel-vfx-studio.open.'+query.get('open');
 try{
  const candidate=parseGuidedDocument(sessionStorage.getItem(key));
  if(isLayerDocument(candidate)!==layerSlot)throw Error('작업 유형이 다릅니다.');
  compileGuidedDocument(candidate);
  commit(candidate,{focusId:candidate.cues.find(c=>c.enabled)?.id,replace:true,otherCopy:true,message:'복사본을 열었습니다. 실행 취소로 이전 작업으로 돌아갈 수 있어요.'});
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
drawComposition();drawInspector();sync();focusSelected();linkGraph?.restore();requestAnimationFrame(tick);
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
  if(same||confirmUI('「'+snapshot.name+'」'+josa(snapshot.name,'을')+' 편집할까요? 현재 작업 「'+doc.name+'」'+josa(doc.name,'은')+' 이전 작업 복구에 보관됩니다.')){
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
   if(confirmUI('「'+name+'」 복사본을 열까요? 현재 작업 「'+doc.name+'」'+josa(doc.name,'은')+' 이전 작업 복구에 보관됩니다.')){
    commit(snapshot,{focusId:snapshot.cues.find(c=>c.enabled)?.id,replace:true,otherCopy:true,message:'편집할 복사본을 열었습니다. 내 VFX의 보관본은 유지됩니다.'});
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
}else if(layerSlot&&!restoreFailed&&!transferToken&&query.has('assemble')){
 const url=new URL(window.location.href),effect=assembledEffects.find(id=>assemblyFor(id).stage===query.get('assemble'));
 url.searchParams.delete('assemble');
 window.history.replaceState(window.history.state,'',url);
 if(effect)openAssembly({stage:query.get('assemble')});
 else notice('재료와 모듈로 나눠 편집할 수 있는 효과가 아닙니다.');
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
