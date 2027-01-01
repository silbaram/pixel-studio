import {uiText, studioURL, aliases} from '../i18n/labels.js';
import {createLibraryPicker} from '../easy/library-picker.js';
import {groupCapacity,materialGroups,materialColor,tintGroup} from './material-groups.js';
import {bindStageOutput} from './stage-output.js';
import {createDocumentAutosave} from '../document-autosave.js';
import {bindLoopRange} from '../components/loop-range.js';
import {applyEffectEdits} from '../../src/core/effect-controls.js';
import {bindSheetPreview} from '../export/sheet-preview.js';
import {readEditableSource} from '../export/editable-source.js';
import { PRESETS, createProject, renderProject, frameSchedule, validateProject, createEventProjects, TRACK_PROPERTIES, sampleLayerConfig, composeProjects, getCompositionInputs } from '../../src/core/index.js';
import { createRenderClient } from '../../src/core/worker-client.js';
import { downloadBlob, jsonBlob, zipBlob } from '../export/download.js';
import { buildExportPackage } from '../export/export-package.js';
import { timingWindow, editWindow } from './timeline.js';
import { createProjectHistory } from './history.js';
import { createEventPreview } from './event-preview.js';
import { createAnimationEditor } from './animation-editor.js';
import { upsertKey } from './curve-model.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const clone = value => structuredClone(value);
const PROJECT_FILE_LIMIT=1024*1024;
function projectFileBlob(value){const blob=jsonBlob(value);if(blob.size>PROJECT_FILE_LIMIT)throw new Error('프로젝트 JSON이 1 MiB를 넘습니다. 코드나 메타데이터를 줄인 뒤 다시 시도하세요.');return blob;}
const normalizeProject = value => {validateProject(value);const normalized={...value,params:{...value.params,intensity:value.params?.intensity??1,scale:value.params?.scale??1,angle:value.params?.angle??0},layers:{...(value.layers??{})}};projectFileBlob(normalized);return normalized;};
const iceLesson = new URLSearchParams(window.location?.search).get('lesson')==='ice';
const STORAGE_KEY = 'pixel-vfx-studio.project.v1';
$('#ice-lesson').hidden=!iceLesson;
const autosave = createDocumentAutosave(iceLesson?'pixel-vfx-studio.lesson.ice.v1':STORAGE_KEY, $('#save-state'), $('#autosave-copies'));
const palette = ['#91b57b','#6fbbbd','#8d9fca','#b098bd','#c7b282','#ab9c78'];
const showExportedSheet=bindSheetPreview(document.querySelector('#sheet-result'));
const renderer = createRenderClient();
let project=createProject(iceLesson?'ice-pillar-burst':undefined), selectedPreset=project.id, time=.34, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches, loopPreview=true, speed=1;
let layers=[], selectedLayer=null, pass='composite', background=null, tab='code', dirty=false, sourceDirty=false, currentResult=null;
let restoringSavedCode=false;
let outputFrames;
let revision=0, pending=false, needRender=true, lastTime=0, lastRenderAt=0, toastTimer, exportBusy=false, exportClient=null, exportCancelled=false, renderFailed=false;
const previewRange=bindLoopRange($('#preview-range'),$('#loop-toggle'),setTime);
const history=createProjectHistory(project);
let timelineDrag=null,canvasDrag=null,moveLayerMode=false,soloLayer=false,compositionBusy=false,compositionReplaceId=null;
const eventPreview=createEventPreview(),eventRenderer=createRenderClient();
let eventPaused=false,eventRenderPending=false,eventRenderAt=0,eventRenderEpoch=0,eventRenderSerial=0,eventLogSignature='',eventSceneSignature='',eventSceneStats=null;
const canvas=$('#preview-canvas'), context=canvas.getContext('2d'), arena=$('#arena-canvas'), arenaContext=arena.getContext('2d'),eventSceneCanvas=document.createElement('canvas');
const animationEditor=createAnimationEditor({getProject:()=>project,getLayerId:()=>selectedLayer,getLayers:()=>layers,getTime:()=>time,commitTrack,seek:value=>{setPlaying(false);setTime(value);},notify:toast});

function toast(message,error=false){clearTimeout(toastTimer);const node=$('#toast');node.textContent=message;node.classList.toggle('error',error);node.hidden=false;toastTimer=setTimeout(()=>node.hidden=true,error?6500:3500);}
function reportError(error){const message=error?.message??String(error);$('#code-error').textContent=message;$('#code-error').hidden=false;$('#render-status').textContent='● 렌더링 일시 정지';$('#render-status').classList.add('danger-state');renderFailed=true;setPlaying(false);return message;}
function clearError(){$('#code-error').hidden=true;$('#render-status').classList.remove('danger-state');renderFailed=false;}
function markChanged(group=null){
  history.record(project,group);updateHistoryButtons();dirty=true;revision++;needRender=true;
  $('#save-state').classList.add('unsaved');$('#status-project').textContent='로컬 자동 저장';
  if(restoringSavedCode){
    autosave.preserveOriginal();
    restoringSavedCode=false;
  }
  try { autosave.save(JSON.stringify(project)); }
  catch { $('#save-state').textContent='자동 저장 실패'; }
}
function cancelVisualEdits(){finishTimelineDrag(true);finishCanvasDrag(true);animationEditor.cancel();}
function updateHistoryButtons(){$('#undo-project').disabled=!history.canUndo;$('#redo-project').disabled=!history.canRedo;}
async function travelHistory(direction){cancelVisualEdits();if(sourceDirty&&!await confirmAction('적용하지 않은 코드 수정을 버릴까요?','이전 작업 상태를 불러오면 편집 중인 코드가 마지막으로 적용한 코드로 바뀝니다.','수정 버리기'))return;const snapshot=history[direction]();if(!snapshot)return;renderer.cancel();revision++;project=snapshot;resetEventTest();selectedPreset=PRESETS.some(p=>p.id===project.id)?project.id:null;time=Math.min(time,project.duration);clearError();setSource(project.source);updateFields();drawLibrary();markChanged();needRender=true;updateHistoryButtons();toast(direction==='undo'?'작업을 취소했습니다.':'작업을 다시 실행했습니다.');}
function setPlaying(value){playing=value;if(tab==='arena'){updateEventUI();return;}$('#play-pause').textContent=playing?'Ⅱ':'▶';$('#play-pause').setAttribute('aria-label',playing?'미리보기 일시 정지':'미리보기 재생');}
function setSource(source){$('#source-code').value=source;sourceDirty=false;updateCodeLines();$('#source-code').readOnly=!!project.composition;$('#apply-code').disabled=!!project.composition;$('#reset-code').disabled=!!project.composition;$('#code-state').textContent=project.composition?'자동 생성된 그룹 코드 · 읽기 전용':'적용된 코드';renderCompositionPanel();}
function updateCodeLines(){$('#line-numbers').textContent=Array.from({length:$('#source-code').value.split('\n').length},(_,i)=>i+1).join('\n');}
function setTime(value){time=Math.max(0,Math.min(project.duration,value));needRender=true;updateTransport();updateLayerInspector();}
function frameIndex(){
  const nearest=Math.min(outputFrames.length-1,Math.round(time*project.fps));
  return outputFrames[nearest].time>time ? nearest-1 : nearest;
}
function previewTime(){
  return $('#timeline-snap').checked ? outputFrames[frameIndex()].time : time;
}
function seekTimeline(at){
  setPlaying(false);
  // Keyframes and trim handles may sit at the exclusive end of the clip.
  // Keep that editing position while previewTime samples the last output frame.
  const target=$('#timeline-snap').checked && at<project.duration
    ? Math.round(at*project.fps)/project.fps : at;
  setTime(target);
}
function updateTransport(){
  if(tab==='arena'){updateEventUI();return;}
  const at=previewTime();
  $('#time-readout').replaceChildren(document.createTextNode(at.toFixed(2)+' '),Object.assign(document.createElement('span'),{textContent:'/ '+project.duration.toFixed(2)+' s'}));
  $('#frame-readout').textContent=`F ${String(frameIndex()).padStart(2,'0')} / ${outputFrames.length}`;
  $('#timeline-seek').value=at;
  $('#timeline-layers').style.setProperty('--playhead',`${Math.min(100,at/project.duration*100)}%`);
}
function updateEffectControls(){
  const panel=$('#effect-controls');
  panel.replaceChildren();
  for(const spec of project.effectControls??[]){
    const input=document.createElement('input'),label=document.createElement('label');
    Object.assign(input,{type:'number',id:'param-'+spec.key,min:spec.min,max:spec.max,step:spec.step,value:project.params[spec.key]});
    label.htmlFor=input.id;
    label.textContent=spec.label+' ('+spec.unit+')';
    input.onchange=()=>{
      try {
        applyEffectEdits(project,{[spec.key]:input.valueAsNumber});
        clearError();markChanged('param-'+spec.key);
      } catch(error) {toast(error.message,true);input.value=project.params[spec.key];}
    };
    panel.append(label,input);
  }
}
function updateFields(){
  previewRange.sync(project);
  updateEffectControls();
  $('#project-name').value=project.name;$('#effect-name').textContent=project.name;
  const preset=PRESETS.find(p=>p.id===selectedPreset);
  $('#effect-description').textContent=project.composition?'타임라인에서 그룹을 선택하면 아래 속성 패널에서 개별 설정을 바꿀 수 있습니다.':preset?.descriptionKo??preset?.description??'직접 작성한 코드로 그리는 효과입니다.';
  $('#intensity').value=project.params.intensity;$('#intensity-value').value=Number(project.params.intensity).toFixed(2);
  $('#effect-scale').value=project.params.scale;$('#scale-value').value=Number(project.params.scale).toFixed(2);$('#seed').value=project.seed;
  $('#canvas-width').value=project.width;$('#canvas-height').value=project.height;$('#duration').value=project.duration;
  if(![...$('#fps').options].some(o=>+o.value===project.fps))$('#fps').add(new Option(project.fps,project.fps));$('#fps').value=project.fps;
  $('#canvas-dimensions').textContent=`${project.width} × ${project.height}`;$('#timeline-seek').max=project.duration;
  $('#ruler-labels').replaceChildren(...Array.from({length:6},(_,i)=>Object.assign(document.createElement('span'),{textContent:(i*project.duration/5).toFixed(2)+'s'})));
  outputFrames=frameSchedule(project);
  $('#export-length').textContent=`${outputFrames.length}프레임`;$('#export-loop').checked=!!project.loop;$('#export-estimate').textContent=`${outputFrames.length}프레임 · RGBA PNG`;
  $('#layer-start').max=project.duration;$('#layer-end').max=project.duration;$('#layer-start').step=1/project.fps;$('#layer-end').step=1/project.fps;$('#layer-timeOffset').step=1/project.fps;
  updateTransport();updateLayerInspector();applyZoom();
}
function fieldValue(selector,value,animated=false){const input=$(selector);if(document.activeElement!==input)input.value=value;input.classList.toggle('animated-input',animated);}
function updateLayerInspector(){const layer=layers.find(item=>item.id===selectedLayer);if(!layer)return;const color=materialColor(project,selectedLayer);
 $('#material-tint').hidden=!color;
 if(color)fieldValue('#material-color',color);
 const config=project.layers[layer.id]??{},sampled=sampleLayerConfig(config,time);$('#selected-layer-name').textContent=layer.name;$('#selected-layer-index').textContent=String(layers.indexOf(layer)+1).padStart(2,'0');fieldValue('#layer-opacity',sampled.opacity??1,!!config.tracks?.opacity);$('#layer-opacity-value').value=`${Math.round((sampled.opacity??1)*100)}%`;$('#layer-enabled').checked=config.enabled!==false;fieldValue('#layer-start',config.start??layer.start??0);fieldValue('#layer-end',config.end??layer.end??project.duration);for(const key of ['x','y','angle','scale','timeOffset','timeScale'])fieldValue(`#layer-${key}`,Number((sampled[key]??(['scale','timeScale'].includes(key)?1:0)).toFixed(5)),!!config.tracks?.[key]);$('#layer-order-up').disabled=layers.indexOf(layer)===0;$('#layer-order-down').disabled=layers.indexOf(layer)===layers.length-1;updateLayerPivot();if(tab==='animation'||animationEditor.dragging)animationEditor.refresh();}
function updateLayers(next){const structure=list=>JSON.stringify(list.map(({id,name,start,end,enabled,tracks})=>({id,name,start,end,enabled,tracks})));const changed=structure(layers)!==structure(next);layers=next;if(!layers.some(l=>l.id===selectedLayer))selectedLayer=layers[0]?.id;if(changed&&!timelineDrag&&!canvasDrag&&!animationEditor.dragging)drawTimeline();updateLayerInspector();}
function timingPatch(layer,mode,delta,config=project.layers[layer.id]??{}){const before=timingWindow(layer,config,project.duration),next=editWindow(before,mode,delta,timelineSettings());if(mode==='move'&&$('#timeline-retime').checked){const delta=next.start-before.start;next.timeOffset=Math.max(-30,Math.min(30,(config.timeOffset??0)+delta));if(config.tracks?.timeOffset)next.tracks={...config.tracks,timeOffset:config.tracks.timeOffset.map(key=>({...key,value:Math.max(-30,Math.min(30,key.value+delta))}))};}return next;}
function commitTimingPatch(layer,mode,delta){const patch=timingPatch(layer,mode,delta);project.layers[layer.id]={...project.layers[layer.id],...patch};clearError();markChanged('timeline-'+layer.id);drawTimeline();updateLayerInspector();}
function timelineSettings(){return {duration:project.duration,fps:project.fps,snap:$('#timeline-snap').checked};}
function drawTimeline(){
  $('#layer-count').textContent=`레이어 ${layers.length}개`;
  $('#timeline-layers').replaceChildren(...layers.map((layer,index)=>{
    const config=project.layers[layer.id]??{},row=document.createElement('div');
    row.className='timeline-layer'+(layer.id===selectedLayer?' active':'')+(config.enabled===false?' disabled':'');row.dataset.layerId=layer.id;row.tabIndex=0;row.setAttribute('role','group');row.dataset.uiAria='Layer: '+layer.name;row.setAttribute('aria-label',`${layer.name} 레이어`);row.title='좌우 방향키로 구간을 옮기고 Shift와 함께 누르면 끝점을 조절합니다.';row.style.setProperty('--layer-color',palette[index%palette.length]);row.style.setProperty('--layer-bg',palette[index%palette.length]+'22');
    const label=Object.assign(document.createElement('div'),{className:'layer-label'}),eye=Object.assign(document.createElement('button'),{className:'layer-eye'+(config.enabled===false?' off':''),textContent:config.enabled===false?'◌':'◉'});
    eye.dataset.uiAria=(config.enabled===false?'Show ':'Hide ')+layer.name;eye.setAttribute('aria-label',`${layer.name} ${config.enabled===false?'표시':'숨기기'}`);eye.addEventListener('click',event=>{event.stopPropagation();selectedLayer=layer.id;layerChange({enabled:config.enabled===false});});label.append(eye,Object.assign(document.createElement('span'),{className:'layer-dot'}),Object.assign(document.createElement('span'),{className:'layer-name',textContent:String(layer.name).replace(/^\d+\s*·\s*/,'')}));
    const track=Object.assign(document.createElement('div'),{className:'layer-track'}),clip=Object.assign(document.createElement('div'),{className:'layer-clip'}),head=Object.assign(document.createElement('div'),{className:'playhead'});
    const text=Object.assign(document.createElement('span'),{className:'clip-caption',textContent:'재생 구간'});clip.append(text);
    for(const edge of ['start','end']){const handle=document.createElement('button');handle.className=`clip-handle clip-handle-${edge}`;handle.dataset.uiAria=(edge==='start'?'Adjust start of ':'Adjust end of ')+layer.name;handle.setAttribute('aria-label',`${layer.name} ${edge==='start'?'시작점':'끝점'} 조절`);handle.title=`끌어서 ${edge==='start'?'시작점':'끝점'} 조절 · 방향키로 한 프레임씩 이동`;handle.addEventListener('pointerdown',event=>beginTimelineDrag(event,layer,edge,track,clip));handle.addEventListener('click',event=>event.stopPropagation());handle.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();event.stopPropagation();selectedLayer=layer.id;const delta=(event.key==='ArrowLeft'?-1:1)/project.fps;layerChange(editWindow(timingWindow(layer,project.layers[layer.id],project.duration),edge,delta,timelineSettings()),'timeline-'+layer.id);});clip.append(handle);}
    paintTimelineClip(clip,timingWindow(layer,config,project.duration));clip.addEventListener('pointerdown',event=>beginTimelineDrag(event,layer,'move',track,clip));clip.addEventListener('click',event=>event.stopPropagation());
    track.append(clip,head);const keyTimes=new Map();for(const [property,keys] of Object.entries(config.tracks??{}))for(const key of keys)if(!keyTimes.has(key.time))keyTimes.set(key.time,property);for(const [keyTime,property] of keyTimes){const diamond=document.createElement('button');diamond.className='keyframe-marker';diamond.style.left=`${keyTime/project.duration*100}%`;diamond.setAttribute('aria-label',`${layer.name} ${animationEditor.propertyLabel(property)} 키프레임 · ${keyTime.toFixed(3)}초`);diamond.addEventListener('pointerdown',event=>event.stopPropagation());diamond.addEventListener('click',event=>{event.stopPropagation();selectLayer(layer.id);showTab('animation');animationEditor.selectKey(property,keyTime);});track.append(diamond);}row.append(label,track);row.addEventListener('click',()=>selectLayer(layer.id));row.addEventListener('keydown',event=>{if(event.target!==row)return;if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();selectLayer(layer.id);}if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();event.stopPropagation();selectedLayer=layer.id;const delta=(event.key==='ArrowLeft'?-1:1)/project.fps;commitTimingPatch(layer,event.shiftKey?'end':'move',delta);}});
    track.addEventListener('pointerdown',event=>{const rect=track.getBoundingClientRect();seekTimeline((event.clientX-rect.left)/rect.width*project.duration);});return row;
  }));updateTransport();
}
function paintTimelineClip(clip,window){clip.style.left=`${window.start/project.duration*100}%`;clip.style.right=`${Math.max(0,100-window.end/project.duration*100)}%`;clip.title=`${window.start.toFixed(3)}–${window.end.toFixed(3)} s`;
}
function beginTimelineDrag(event,layer,mode,track,clip){if(event.button!==undefined&&event.button!==0)return;event.preventDefault();event.stopPropagation();selectedLayer=layer.id;setPlaying(false);const rect=track.getBoundingClientRect();try{if(event.pointerId!==undefined)track.setPointerCapture?.(event.pointerId);}catch{}timelineDrag={id:layer.id,mode,clientX:event.clientX,width:rect.width,window:timingWindow(layer,project.layers[layer.id],project.duration),original:clone(project.layers[layer.id]??{}),clip};updateLayerInspector();}
function moveTimelineDrag(event){if(!timelineDrag)return;const drag=timelineDrag,delta=(event.clientX-drag.clientX)/drag.width*project.duration;const next=editWindow(drag.window,drag.mode,delta,timelineSettings());if(drag.mode==='move'&&$('#timeline-retime').checked){const offset=next.start-drag.window.start;next.timeOffset=Math.max(-30,Math.min(30,(drag.original.timeOffset??0)+offset));if(drag.original.tracks?.timeOffset)next.tracks={...drag.original.tracks,timeOffset:drag.original.tracks.timeOffset.map(key=>({...key,value:Math.max(-30,Math.min(30,key.value+offset))}))};}project.layers[drag.id]={...project.layers[drag.id],...next};revision++;needRender=true;paintTimelineClip(drag.clip,next);updateLayerInspector();}
function finishTimelineDrag(cancelled=false){if(!timelineDrag)return;const drag=timelineDrag;timelineDrag=null;if(cancelled){project.layers[drag.id]=drag.original;revision++;needRender=true;}else markChanged();drawTimeline();updateLayerInspector();}
function selectLayer(id){cancelVisualEdits();selectedLayer=id;revision++;needRender=true;drawTimeline();animationEditor.refresh({resetSelection:true});updateLayerInspector();renderCompositionPanel();}
function animatedPatch(config,patch,{atTime=time,autoKey=$('#animation-auto-key').checked}={}){const next=clone(config);for(const [key,value] of Object.entries(patch)){if(Object.hasOwn(TRACK_PROPERTIES,key)&&(next.tracks?.[key]?.length||autoKey)){let track=next.tracks?.[key]??[];if(!track.length&&atTime>0)track=[{time:0,value:next[key]??(['opacity','scale','timeScale'].includes(key)?1:0)}];const edited=upsertKey(track,{property:key,time:atTime,value,duration:project.duration,fps:project.fps,snap:$('#timeline-snap').checked});next.tracks={...next.tracks,[key]:edited.keys};}else next[key]=clone(value);}return next;}
function commitTrack(layerId,property,keys,{transient=false,valueWhenCleared,group=null}={}){if(!layerId)return false;const candidate=clone(project),config={...candidate.layers[layerId]},tracks={...config.tracks};if(keys.length)tracks[property]=clone(keys);else{delete tracks[property];if(valueWhenCleared!==undefined)config[property]=valueWhenCleared;}if(Object.keys(tracks).length)config.tracks=tracks;else delete config.tracks;candidate.layers[layerId]=config;try{validateProject(candidate);}catch(error){toast(error.message,true);return false;}project=candidate;if(transient){revision++;needRender=true;}else{clearError();markChanged(group);drawTimeline();}return true;}
function layerChange(patch,group=null){if(!selectedLayer)return;try{const candidate=clone(project);candidate.layers[selectedLayer]=animatedPatch(candidate.layers[selectedLayer]??{},patch);validateProject(candidate);project=candidate;clearError();markChanged(group);drawTimeline();updateLayerInspector();}catch(error){toast(error.message,true);updateLayerInspector();}}
function reorderLayer(direction){const index=layers.findIndex(layer=>layer.id===selectedLayer),next=index+direction;if(index<0||next<0||next>=layers.length)return;const order=layers.map(layer=>layer.id);[order[index],order[next]]=[order[next],order[index]];project.layerOrder=order;layers.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));markChanged();drawTimeline();updateLayerInspector();}
function canvasPixelScale(){const rect=canvas.getBoundingClientRect();return {rect,scale:Math.min(rect.width/project.width,rect.height/project.height)};}
function updateLayerPivot(){const marker=$('#layer-pivot');marker.hidden=!moveLayerMode||tab==='arena'||!selectedLayer;if(marker.hidden)return;const {rect,scale}=canvasPixelScale(),stage=$('#preview-stage').getBoundingClientRect(),config=sampleLayerConfig(project.layers[selectedLayer]??{},time);marker.style.left=`${rect.left-stage.left+rect.width/2+(config.x??0)*scale}px`;marker.style.top=`${rect.top-stage.top+rect.height/2+(config.y??0)*scale}px`;}
function beginCanvasDrag(event){if(!moveLayerMode||tab==='arena'||!selectedLayer||(event.button!==undefined&&event.button!==0))return;event.preventDefault();const config=project.layers[selectedLayer]??{};try{if(event.pointerId!==undefined)canvas.setPointerCapture?.(event.pointerId);}catch{}canvasDrag={id:selectedLayer,x:event.clientX,y:event.clientY,original:clone(config),sampled:sampleLayerConfig(config,time),keyTime:time,scale:canvasPixelScale().scale};setPlaying(false);}
function moveCanvasDrag(event){if(!canvasDrag)return;const drag=canvasDrag;try{const candidate=clone(project);candidate.layers[drag.id]=animatedPatch(drag.original,{x:Math.max(-2048,Math.min(2048,Math.round((drag.sampled.x??0)+(event.clientX-drag.x)/drag.scale))),y:Math.max(-2048,Math.min(2048,Math.round((drag.sampled.y??0)+(event.clientY-drag.y)/drag.scale)))},{atTime:drag.keyTime});validateProject(candidate);project=candidate;revision++;needRender=true;updateLayerInspector();}catch(error){toast(error.message,true);finishCanvasDrag(true);}}
function finishCanvasDrag(cancelled=false){if(!canvasDrag)return;const drag=canvasDrag;canvasDrag=null;if(cancelled){project.layers[drag.id]=drag.original;revision++;needRender=true;}else markChanged();drawTimeline();updateLayerInspector();}
function applyZoom(){const zoom=$('#preview-zoom').value;if(zoom==='fit'){canvas.style.width='';canvas.style.height='';}else{canvas.style.width=project.width*+zoom+'px';canvas.style.height=project.height*+zoom+'px';}updateLayerPivot();}
function drawResult(result){currentResult=result;if(canvas.width!==result.width||canvas.height!==result.height){canvas.width=result.width;canvas.height=result.height;}context.putImageData(new ImageData(new Uint8ClampedArray(result.rgba),result.width,result.height),0,0);updateLayers(result.layers);const clipped=result.stats?.clipped;$('#render-stats').textContent=`시드 ${project.seed} · 색상 픽셀 ${result.stats?.colorPixels??0}개 · ${(result.stats?.renderMs??0).toFixed(1)} ms`;$('#render-status').textContent=clipped?'⚠ 효과가 캔버스 가장자리에 닿음':'● 렌더링 완료';$('#render-status').classList.toggle('danger-state',!!clipped);}
async function render(){if(pending||renderFailed)return;pending=true;needRender=false;const rev=revision;try{const result=await renderer.render(project,previewTime(),{pass,background,disabledLayers:soloLayer?layers.filter(layer=>layer.id!==selectedLayer).map(layer=>layer.id):[]});if(rev===revision){drawResult(result);if(tab==='arena')drawArena();}}catch(error){if(rev===revision)reportError(error);}finally{pending=false;}}
function tick(stamp){const dt=Math.min(.08,(stamp-(lastTime||stamp))/1000);lastTime=stamp;
  if(playing&&tab!=='arena'&&!exportBusy&&!renderFailed){time=previewRange.advance(time,dt*speed);if(time>=project.duration){if(loopPreview)time%=project.duration;else{time=project.duration;setPlaying(false);}}needRender=true;updateTransport();}
  if(tab==='arena'){if(!eventPaused)eventPreview.advance(dt*speed);updateEventUI();if(stamp-eventRenderAt>1000/Math.min(project.fps,30)){eventRenderAt=stamp;renderEventPreview();}drawArena();}
  const interval=1000/Math.min(project.fps,30), elapsed=stamp-lastRenderAt;
  if(needRender&&!pending&&!exportBusy&&elapsed>=interval){
    // Carry the fractional frame across display refreshes (e.g. 24 fps on 60 Hz).
    lastRenderAt=stamp-elapsed%interval;
    render();
  }
  requestAnimationFrame(tick);
}
function showTab(next, focusTab=false) {
  tab=next;
  const inArena=tab==='arena';
  for (const button of $$('.workbench-tabs button[data-tab]')) {
    const active=button.dataset.tab===tab;
    button.classList.toggle('active',active);
    button.setAttribute('aria-pressed',String(active));
    $('#'+button.getAttribute('aria-controls')).hidden=!active;
    if (active && focusTab) button.focus({preventScroll:true});
  }
  if (focusTab) $('.workbench-tabs').scrollIntoView({block:'start'});
  $('#preview-range').hidden=inArena;
  canvas.hidden=inArena;
  arena.hidden=!inArena;
  $('.origin-cross').hidden=inArena;
  $('#timeline-seek').disabled=inArena;
  $('.main-panel').classList.toggle('events-active',inArena);
  $('#stage-mode-label').textContent=inArena?'이벤트 미리보기':'효과 캔버스';
  if (inArena) {
    setPlaying(false);
    drawArena();
  } else {
    needRender=true;
    setPlaying(playing);
    updateTransport();
  }
  updateLayerPivot();
  if (tab==='animation') animationEditor.refresh({resetSelection:true});
  if (tab==='composition') renderCompositionPanel();
}
function previewEvent(type,data={}){try{const result=eventPreview.event(type,data);if(!result.accepted)toast(`이벤트를 처리할 수 없습니다. ${result.reason}`,true);updateEventUI();renderEventPreview();drawArena();return result;}catch(error){toast(error.message,true);return {accepted:false,reason:error.message};}}
function triggerHit(){const body=eventPreview.snapshot().pending;if(!body){toast('먼저 발사한 뒤 명중을 눌러 주세요.');return;}previewEvent('hit',{confirmed:true,impactLifetime:project.duration,seed:project.seed});}
function resetEventTest(){eventPreview.reset();eventRenderEpoch++;eventRenderSerial++;eventRenderPending=false;eventSceneSignature='';eventSceneStats=null;eventRenderer.cancel();eventPaused=false;$('#arena-pause').checked=false;eventLogSignature='';updateEventUI();drawArena();}
function updateEventUI(){const state=eventPreview.snapshot(),body=state.pending;$('#event-body-count').textContent=state.bodies.length;$('#event-trail-count').textContent=state.trails.length;$('#event-impact-count').textContent=state.impacts.length;for(const id of ['arena-move','arena-trigger','arena-cancel','arena-expire'])$('#'+id).disabled=!body;$('#arena-pause').checked=eventPaused;
  const message=state.scriptRunning?'자동 재생 중입니다. 발사체를 이동한 뒤 명중 효과를 재생합니다.':body?`발사체 ${body.entityId}:${body.generation} · 위치 (${Math.round(body.x)}, ${Math.round(body.y)}). ${state.bodies.length?'이동, 명중 또는 종료를 선택하세요.':'본체가 사라졌습니다. 명중이나 종료를 선택할 수 있습니다.'}`:state.impacts.length?'본체가 멈췄습니다. 명중 효과와 남은 잔상은 각자 끝까지 재생됩니다.':state.trails.length?'명중 없이 본체가 멈췄습니다. 남은 잔상이 사라지는 중입니다.':'발사를 눌러 시작하세요. 명중은 직접 입력하거나 자동 재생으로 확인할 수 있습니다.';$('#event-status').textContent=message;
  const signature=JSON.stringify(state.events);if(signature!==eventLogSignature){eventLogSignature=signature;$('#event-log').replaceChildren(...state.events.slice(-7).reverse().map(item=>{const row=document.createElement('li');row.className=item.accepted===false?'event-rejected':'';row.append(Object.assign(document.createElement('time'),{textContent:item.time.toFixed(2)+'s'}),Object.assign(document.createElement('strong'),{textContent:item.type}),Object.assign(document.createElement('span'),{textContent:`${item.origin??'preview'}${item.entityId!==undefined?' · '+item.entityId+':'+item.generation:''}${item.reason?' · '+item.reason:''}`}));return row;}));}
  if(tab==='arena'){$('#time-readout').replaceChildren(document.createTextNode(state.time.toFixed(2)+' '),Object.assign(document.createElement('span'),{textContent:'/ 이벤트 시간'}));$('#frame-readout').textContent=`B ${state.bodies.length} · T ${state.trails.length} · I ${state.impacts.length}`;$('#play-pause').textContent=eventPaused?'▶':'Ⅱ';$('#play-pause').setAttribute('aria-label',eventPaused?'이벤트 재생':'이벤트 일시 정지');}
}
function eventIdentity(state){return [...state.trails,...state.bodies,...state.impacts].map(item=>item.id).join('|');}
async function renderEventPreview(){if(eventRenderPending||tab!=='arena')return;eventRenderPending=true;const rev=revision,epoch=eventRenderEpoch,serial=++eventRenderSerial,state=eventPreview.snapshot(),signature=eventIdentity(state),projects=createEventProjects(clone(project));
  if(soloLayer)for(const layer of layers)projects.impact.layers[layer.id]={...projects.impact.layers[layer.id],enabled:layer.id===selectedLayer&&projects.impact.layers[layer.id]?.enabled!==false};
  try{const result=await eventRenderer.renderScene(state,projects,{width:arena.width,height:arena.height,pass,background:null});if(rev!==revision||epoch!==eventRenderEpoch||signature!==eventIdentity(eventPreview.snapshot()))return;eventSceneCanvas.width=result.width;eventSceneCanvas.height=result.height;eventSceneCanvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(result.rgba),result.width,result.height),0,0);eventSceneSignature=signature;eventSceneStats=result.stats;}
  catch(error){if(rev===revision&&epoch===eventRenderEpoch&&serial===eventRenderSerial&&!String(error.message).includes('cancelled')){eventPaused=true;reportError(error);toast('이벤트 렌더링을 일시 정지했습니다. '+error.message,true);}}
  finally{if(serial===eventRenderSerial)eventRenderPending=false;}
}
function drawArena(){const state=eventPreview.snapshot(),c=arenaContext,w=arena.width,h=arena.height;c.globalAlpha=1;c.imageSmoothingEnabled=false;c.fillStyle=background??'#101923';c.fillRect(0,0,w,h);c.fillStyle='#1b2833';for(let y=20;y<180;y+=20)c.fillRect(0,y,w,1);for(let x=0;x<w;x+=24)c.fillRect(x,0,1,180);c.fillStyle='#26363d';c.fillRect(0,162,w,2);c.fillStyle='#19262c';c.fillRect(0,164,w,52);for(let x=0;x<w;x+=32){c.fillStyle='#24343a';c.fillRect(x+3,180,22,1);}
  const newest=state.impacts.at(-1),hit=!!newest&&newest.age<.18,nearTarget=hit&&Math.abs(newest.x-264)<18,shake=hit&&$('#arena-shake').checked?Math.sin(newest.age*180)*2:0;c.save();c.translate(shake,0);
  c.fillStyle='#0c1115';c.fillRect(248,159,36,3);c.fillRect(58,159,34,3);c.fillStyle=nearTarget?'#e7f1c1':'#354953';c.fillRect(252,118,26,31);c.fillRect(258,107,14,12);c.fillStyle=nearTarget?'#fffbd0':'#7b9a9a';c.fillRect(256,123,18,16);c.fillStyle='#c1d6b0';c.fillRect(260,111,9,3);c.fillStyle='#4e676b';c.fillRect(254,149,7,13);c.fillRect(269,149,7,13);c.fillRect(247,124,5,18);c.fillRect(278,124,5,18);
  c.fillStyle='#566b86';c.fillRect(66,120,16,29);c.fillStyle='#b6cccb';c.fillRect(68,109,12,11);c.fillStyle='#93aebd';c.fillRect(70,111,11,5);c.fillStyle='#384a60';c.fillRect(64,147,7,14);c.fillRect(78,147,7,14);c.fillStyle='#8aa9ba';c.fillRect(80,128,22,5);c.fillStyle='#c8f97e';c.fillRect(98,128,6,3);
  if(eventSceneStats&&eventSceneSignature===eventIdentity(state))c.drawImage(eventSceneCanvas,0,0);
  c.restore();c.font='10px sans-serif';c.fillStyle='#647d87';c.fillText(uiText('발사 위치'),59,184);c.fillText(uiText('표적'),239,184);c.fillStyle='#a9c779';c.fillText(uiText('본체 · 잔상 · 명중 효과'),37,201);c.fillStyle='#738d99';c.fillText(uiText('이벤트 미리보기 · 충돌 판정 없음'),10,13);
}
function renderCompositionPanel(){const composing=!!project.composition;$('#composition-summary').textContent=composing?`그룹 ${project.composition.inputs.length}개 · 각 원본 시드 유지 · 조합 코드는 읽기 전용`:'다른 효과를 추가하면 현재 효과가 첫 번째 그룹이 됩니다.';$('#seed').disabled=composing;$('#randomize-seed').disabled=composing;const items=composing?getCompositionInputs(project):[];$('#composition-list').replaceChildren(...items.map(input=>{const card=document.createElement('div');card.className='composition-card'+(input.id===selectedLayer?' active':'');const main=Object.assign(document.createElement('div'),{className:'composition-card-main'});main.append(Object.assign(document.createElement('strong'),{textContent:input.name}),Object.assign(document.createElement('span'),{textContent:`${input.project.name} · 원본 ${input.project.duration.toFixed(2)}초 · 재생 구간 ${(input.start??0).toFixed(2)}–${(input.end??project.duration).toFixed(2)}초`}));const actions=Object.assign(document.createElement('div'),{className:'composition-card-actions'});const button=(label,action)=>{const node=Object.assign(document.createElement('button'),{className:'text-button',textContent:label});node.addEventListener('click',action);return node;};actions.append(button('그룹 편집',()=>selectLayer(input.id)),button('원본 JSON 저장',()=>downloadBlob(jsonBlob(input.project),`${input.project.id}.vfx.json`)),button('원본 교체',()=>{compositionReplaceId=input.id;$('#composition-file').click();}));const remove=button('그룹 삭제',()=>removeCompositionGroup(input.id));remove.disabled=items.length<2;actions.append(remove);card.append(main,actions);return card;}));}
function compositionOptions(inputs){const existing=!!project.composition;return {id:existing?project.id:(project.id.slice(0,59)+'-mix'),name:existing?project.name:('Layered '+project.name).slice(0,120),width:existing?project.width:Math.max(...inputs.map(input=>input.project.width)),height:existing?project.height:Math.max(...inputs.map(input=>input.project.height)),duration:Math.max(project.duration,...inputs.map(input=>input.end??((input.start??0)+input.project.duration/(input.timeScale??1)))),fps:project.fps,seed:project.seed,loop:project.loop,params:existing?clone(project.params):{intensity:1,scale:1,angle:0}};}
async function acceptComposition(inputs,{selectId,message='효과 그룹을 갱신했습니다.',options={},focusTime,fromLibrary=false}={}){
  if(compositionBusy)return false;
  if(sourceDirty&&!await confirmAction('마지막으로 적용한 효과를 사용할까요?','효과 조합에는 적용된 코드가 사용됩니다. 수정한 내용을 포함하려면 취소한 뒤 ‘코드 적용’을 누르세요.','적용된 코드 사용'))return false;
  cancelVisualEdits();
  let candidate;
  try{
    candidate=composeProjects(inputs,{...compositionOptions(inputs),...options});
    projectFileBlob(candidate);
  }catch(error){
    if(fromLibrary)throw error;
    toast(error.message,true);return false;
  }
  const startRevision=revision,client=createRenderClient(),resume=playing;
  compositionBusy=true;
  $('#composition-add-preset').disabled=$('#composition-add-file').disabled=true;
  setPlaying(false);
  try{
    const result=await client.render(candidate,focusTime??Math.min(time,candidate.duration*.4),{pass,background});
    if(startRevision!==revision||(fromLibrary&&!materialPicker.active)){
      toast('조합 중 작업이 바뀌었습니다. 효과를 다시 추가하세요.');return false;
    }
    renderer.cancel();revision++;project=candidate;resetEventTest();selectedPreset=null;
    selectedLayer=selectId??inputs[0].id;time=focusTime??Math.min(time,project.duration);
    clearError();setSource(project.source);updateFields();drawResult(result);drawLibrary();
    markChanged();needRender=true;setPlaying(resume);animationEditor.refresh({resetSelection:true});
    toast(message);return true;
  }catch(error){
    if(fromLibrary)throw error;
    if(startRevision===revision)toast('효과를 조합하지 못했습니다. '+error.message,true);
    return false;
  }finally{
    client.dispose();compositionBusy=false;
    $('#composition-add-preset').disabled=$('#composition-add-file').disabled=false;
  }
}

const materialPicker=createLibraryPicker(async(original,mode,bundle)=>{
  if(project!==original)throw Error('작업이 변경되었습니다. 라이브러리를 다시 여세요.');
  const fresh=mode.type==='new';
  const groups=materialGroups(project,bundle,fresh);
  if(fresh&&!await confirmAction('새 효과를 열까요?','현재 작업은 실행 취소로 복원할 수 있습니다.','새 효과로 열기'))return false;
  if(groups.reduced&&!await confirmAction('재생 프레임 수를 조정할까요?',
    '전체 길이를 유지하려면 256프레임 한도에 맞춰 '+groups.options.fps+' FPS로 변경해야 합니다.','변경하고 추가'))return false;
  const fitNote=groups.fit<1?' 캔버스에 맞춰 새 그룹을 '+Math.round(groups.fit*100)+'%로 배치했습니다.':'';
  return acceptComposition(groups.inputs,{...groups,fromLibrary:true,message:bundle.layers.length+'개 재료를 그룹으로 불러왔습니다.'+fitNote});
},groupCapacity);
function openMaterials(token){
  if(compositionBusy)return;
  cancelVisualEdits();setPlaying(false);
  materialPicker.open(project,{type:'compose',used:project.composition?.inputs.length??1},token);
}
$('#advanced-library').onclick=()=>openMaterials();
function editTint(color){
  try{
    project=tintGroup(project,selectedLayer,color);
    setSource(project.source);updateLayerInspector();markChanged('material-color-'+selectedLayer);
  }catch(error){toast(error.message,true);}
}
$('#material-color').oninput=event=>editTint(event.target.value);
$('#material-original').onclick=()=>editTint('#ffffff');
async function addCompositionProject(child,{replaceId=null}={}){if(child.composition){toast('이미 조합한 프로젝트입니다. 각 그룹의 원본 프로젝트를 추가하세요.',true);return;}const inputs=getCompositionInputs(project);if(replaceId){const item=inputs.find(input=>input.id===replaceId);if(!item){toast('그룹을 찾을 수 없습니다. 다시 선택하세요.',true);return;}item.project=clone(child);return acceptComposition(inputs,{selectId:replaceId,message:'그룹 원본을 교체했습니다. 재생 구간과 변형은 유지됩니다.'});}const start=Number($('#composition-start').value);if(!Number.isFinite(start)||start<0||start>30){toast('그룹 시작 시간을 0~30초로 입력하세요.',true);return;}let serial=1;while(inputs.some(input=>input.id===`group${serial}`))serial++;const id=`group${serial}`;inputs.push({id,name:child.name,project:clone(child),start});return acceptComposition(inputs,{selectId:id,message:`${child.name} 효과를 그룹으로 추가했습니다.`});}
async function removeCompositionGroup(id){if(!project.composition)return;const inputs=getCompositionInputs(project).filter(input=>input.id!==id);if(!inputs.length)return;return acceptComposition(inputs,{selectId:inputs[0].id,message:'그룹을 삭제했습니다. 실행 취소로 복원할 수 있습니다.'});}
async function importCompositionFile(file){const replaceId=compositionReplaceId;compositionReplaceId=null;if(!file)return;try{if(file.size>PROJECT_FILE_LIMIT)throw new Error('프로젝트 파일이 1 MiB를 넘습니다.');const candidate=normalizeProject(JSON.parse(await file.text()));validateProject(candidate);if(!await confirmAction(replaceId?'그룹 원본을 교체할까요?':'이 프로젝트의 코드를 조합에 사용할까요?','이 파일의 JavaScript는 시간 제한이 있는 워커에서 실행됩니다. 보안 격리 환경이 아니므로 작성자를 신뢰할 때만 계속하세요.','신뢰하고 조합'))return;await addCompositionProject(candidate,{replaceId});}catch(error){toast('프로젝트를 조합하지 못했습니다. '+error.message,true);}finally{$('#composition-file').value='';}}
async function confirmAction(title,message,label='계속'){const dialog=$('#confirm-dialog');$('#confirm-title').textContent=title;$('#confirm-message').textContent=message;$('#confirm-ok').textContent=label;dialog.showModal();return new Promise(resolve=>{const done=value=>{dialog.close();$('#confirm-ok').onclick=null;$('#confirm-cancel').onclick=null;dialog.oncancel=null;resolve(value);};$('#confirm-ok').onclick=()=>done(true);$('#confirm-cancel').onclick=()=>done(false);dialog.oncancel=event=>{event.preventDefault();done(false);};});}
async function loadPreset(id){cancelVisualEdits();if(id===selectedPreset&&!dirty&&!sourceDirty)return;if((dirty||sourceDirty)&&!await confirmAction('현재 효과를 바꿀까요?','현재 효과가 선택한 기본 효과로 바뀝니다. 편집 내용을 보관하려면 먼저 ‘작업 저장’을 누르세요.','효과 불러오기'))return;renderer.cancel();revision++;project=createProject(id);resetEventTest();selectedPreset=id;layers=[];selectedLayer=null;time=Math.min(.34,project.duration*.3);dirty=false;sourceDirty=false;clearError();setSource(project.source);updateFields();drawLibrary();history.reset(project);markChanged();needRender=true;if(tab!=='arena')setPlaying(true);toast(`${project.name} 효과를 불러왔습니다.`);}
const categoryNames = {All:'전체', Slash:'참격', Electric:'전기', Impact:'명중', Burst:'폭발', Fire:'화염', Magic:'마법', Ritual:'의식', Ice:'얼음'};
function categoryLabel(category) {
  return category.split(' / ').map(name => categoryNames[name] ?? name).join(' / ');
}
function drawLibrary(){
  const query=$('#preset-search').value.trim().toLowerCase();
  const filter=$('#preset-filters .active')?.dataset.filter??'All';
  const matching=PRESETS.filter(preset=>{
    if (filter!=='All' && !preset.category.split(' / ').includes(filter)) return false;
    const terms=[preset.id,aliases(preset.name,categoryLabel(preset.category)),preset.name,preset.category,categoryLabel(preset.category),preset.keywords,preset.description,preset.descriptionKo];
    return terms.join(' ').toLowerCase().includes(query);
  });
  $('#preset-list').replaceChildren(...matching.map(preset=>{const card=document.createElement('button');card.className='preset-card'+(preset.id===selectedPreset?' active':'');card.dataset.preset=preset.id;card.setAttribute('aria-label',`${preset.name} 불러오기`);const art=Object.assign(document.createElement('div'),{className:'preset-art'}),thumb=document.createElement('canvas');const p=createProject(preset.id),result=renderProject(p,p.duration*(preset.id==='electric-impact'?.13:.35));thumb.width=result.width;thumb.height=result.height;thumb.getContext('2d').putImageData(new ImageData(result.rgba,result.width,result.height),0,0);art.append(thumb);const info=Object.assign(document.createElement('div'),{className:'preset-info'}),text=document.createElement('div');text.append(Object.assign(document.createElement('strong'),{textContent:preset.name}),Object.assign(document.createElement('small'),{textContent:categoryLabel(preset.category)}));info.append(text);if(preset.id===selectedPreset)info.append(Object.assign(document.createElement('span'),{className:'preset-active-marker',textContent:'✓'}));card.append(art,info);card.addEventListener('click',()=>loadPreset(preset.id));return card;}));if(!matching.length)$('#preset-list').append(Object.assign(document.createElement('p'),{className:'empty-search',textContent:'일치하는 효과가 없습니다. 다른 검색어를 입력하세요.'}));}
function numericChange(selector,key,min,max,integer=false){$(selector).addEventListener('change',()=>{const value=Number($(selector).value);if(!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value))){toast(`${min}~${max} 범위의 ${integer?'정수':'숫자'}를 입력하세요.`,true);updateFields();return;}const candidate=clone(project);candidate[key]=value;if(key==='duration'){for(const config of Object.values(candidate.layers)){if(config.start!==undefined)config.start=Math.min(config.start,value);if(config.end!==undefined)config.end=Math.min(config.end,value);}}try{validateProject(candidate);}catch(error){toast(error.message,true);updateFields();return;}project=candidate;time=Math.min(time,project.duration);clearError();markChanged();updateFields();drawTimeline();});}
async function applySource(){if(project.composition){toast('조합 코드는 읽기 전용입니다. 그룹의 원본 JSON을 저장해 편집한 뒤 원본을 교체하세요.');return;}const source=$('#source-code').value,candidate={...clone(project),source},button=$('#apply-code'),startRevision=revision;const validation=createRenderClient();button.disabled=true;const resume=playing;setPlaying(false);try{projectFileBlob(candidate);const result=await validation.render(candidate,Math.min(time,project.duration*.5),{pass,background});if(startRevision!==revision||$('#source-code').value!==source){toast('코드 검사 중 작업이 바뀌었습니다. 현재 코드를 다시 적용하세요.');return;}renderer.cancel();revision++;project=candidate;resetEventTest();clearError();sourceDirty=false;$('#code-state').textContent='코드 적용 완료';markChanged();drawResult(result);needRender=true;setPlaying(resume);toast('코드를 적용해 미리보기를 갱신했습니다.');}catch(error){if(startRevision!==revision||$('#source-code').value!==source)return;reportError(error);$('#code-state').textContent='코드 오류 확인';toast('코드 오류로 이전 효과를 유지합니다. 오류를 수정한 뒤 다시 적용하세요.',true);}finally{validation.dispose();button.disabled=!!project.composition;}}
async function saveProject(){if(sourceDirty&&!await confirmAction('마지막으로 적용한 코드를 저장할까요?','아직 적용하지 않은 수정이 있습니다. 수정본을 저장하려면 취소한 뒤 ‘코드 적용’을 누르세요.','적용된 코드 저장'))return;let blob;try{blob=projectFileBlob(project);}catch(error){toast(error.message,true);return;}downloadBlob(blob,`${project.id}.vfx.json`);dirty=false;$('#save-state').textContent='작업 파일 저장 완료';$('#save-state').classList.remove('unsaved');toast('편집 가능한 원본 코드와 함께 프로젝트 JSON을 저장했습니다.');}
async function importProject(file){if(!file)return;cancelVisualEdits();try{const candidate=normalizeProject(JSON.parse(await readEditableSource(file,'.vfx.json')));if(!await confirmAction('이 프로젝트의 코드를 열까요?','열면 현재 작업이 바뀌고 파일의 JavaScript가 실행됩니다. 워커의 시간 제한은 보안 격리를 제공하지 않습니다. 직접 만들었거나 작성자를 신뢰하는 파일만 여세요.','신뢰하고 열기'))return;const validation=createRenderClient(),startRevision=revision;try{const result=await validation.render(candidate,Math.min(.3,candidate.duration*.25),{pass});if(startRevision!==revision){toast('파일을 여는 동안 작업이 바뀌었습니다. 프로젝트를 다시 여세요.');return;}renderer.cancel();revision++;project=candidate;resetEventTest();selectedPreset=PRESETS.some(p=>p.id===project.id)?project.id:null;time=Math.min(.3,project.duration*.25);selectedLayer=null;clearError();setSource(project.source);updateFields();drawResult(result);drawLibrary();history.reset(project);markChanged();needRender=true;toast('프로젝트를 열었습니다.');}finally{validation.dispose();}}catch(error){toast(`프로젝트를 열지 못했습니다. ${error.message}`,true);}finally{$('#project-file').value='';}}
async function runExport(kind){
  if(exportBusy)return;
  if(sourceDirty&&!await confirmAction('마지막으로 적용한 코드를 내보낼까요?','아직 적용하지 않은 수정이 있습니다. 수정본을 내보내려면 취소한 뒤 ‘코드 적용’을 누르세요.','적용된 코드 내보내기'))return;
  const snapshot=clone(project),exportPass=pass,frameTime=previewTime(),frameNumber=frameIndex(),resume=playing;
  exportBusy=true;exportCancelled=false;setPlaying(false);$$('.export-buttons button').forEach(button=>button.disabled=true);$('#export-cancel').hidden=false;$('#export-feedback').textContent='내보낼 이미지 렌더링 중…';const client=createRenderClient({atlasTimeoutMs:60000});exportClient=client;
  try{
    if(kind==='frame'){
      const {png}=await client.framePng(snapshot,frameTime,{pass:exportPass,background:null});
      if(exportCancelled)return;
      downloadBlob(png,`${snapshot.id}.${exportPass}.frame-${frameNumber}.png`);
      $('#export-feedback').textContent='투명 배경 PNG를 저장했습니다.';
    }
    else{const output=await buildExportPackage(snapshot,{kind,pass:exportPass,columns:Number($('#export-columns').value),padding:Number($('#export-padding').value),client,includePreview:true,onProgress:message=>{if(exportCancelled)throw new Error('Export cancelled');$('#export-feedback').textContent=message;}});if(exportCancelled)return;const zip=await zipBlob(output.entries);if(exportCancelled)return;downloadBlob(zip,output.filename);showExportedSheet(output.preview,output.filename);$('#export-feedback').textContent=`${snapshot.name} · PNG ${output.summary.pngCount}개와 메타데이터를 저장했습니다.${output.summary.clippedFrames?' 채널별 프레임 중 '+output.summary.clippedFrames+'개에서 효과가 캔버스 가장자리에 닿습니다.':''}`;}
    toast('내보낸 파일을 저장했습니다.');
  }catch(error){$('#export-feedback').textContent=exportCancelled?'내보내기를 취소했습니다. 파일은 저장되지 않았습니다.':error.message;if(!exportCancelled)toast(`내보내기에 실패했습니다. ${error.message}`,true);}
  finally{client.dispose();exportClient=null;exportBusy=false;$$('.export-buttons button').forEach(button=>button.disabled=false);$('#export-cancel').hidden=true;if(exportCancelled)$('#export-feedback').textContent='내보내기를 취소했습니다. 파일은 저장되지 않았습니다.';setPlaying(resume);needRender=true;}
}

// Bind the real workspace controls.
$('#preset-count').textContent=PRESETS.length;
for(const preset of PRESETS)$('#composition-preset').add(new Option(preset.name,preset.id));$('#composition-preset').value=PRESETS[1]?.id??PRESETS[0].id;
$('#composition-add-preset').addEventListener('click',()=>addCompositionProject(createProject($('#composition-preset').value)));$('#composition-add-file').addEventListener('click',()=>{compositionReplaceId=null;$('#composition-file').click();});$('#composition-file').addEventListener('change',()=>importCompositionFile($('#composition-file').files[0]));
for (const filter of ['All','Electric','Fire','Magic','Ice']) {
  const button=document.createElement('button');
  button.textContent=categoryLabel(filter);
  button.dataset.filter=filter;
  button.classList.toggle('active',filter==='All');
  button.setAttribute('aria-pressed',String(filter==='All'));
  button.addEventListener('click',()=>{
    for (const choice of $$('#preset-filters button')) {
      choice.classList.toggle('active',choice===button);
      choice.setAttribute('aria-pressed',String(choice===button));
    }
    drawLibrary();
  });
  $('#preset-filters').append(button);
}
$('#preset-search').addEventListener('input',drawLibrary);
$('#play-pause').addEventListener('click',()=>{if(renderFailed){clearError();needRender=true;}if(tab==='arena'){eventPaused=!eventPaused;updateEventUI();return;}if(time>=project.duration)setTime(0);setPlaying(!playing);});
$('#restart').addEventListener('click',()=>{setTime(previewRange.start);clearError();if(tab==='arena')resetEventTest();});
$('#step-frame').addEventListener('click',()=>{if(tab==='arena'){eventPaused=true;eventPreview.advance(1/project.fps);updateEventUI();renderEventPreview();drawArena();return;}seekTimeline(previewTime()+1/project.fps);});
$('#loop-toggle').addEventListener('click',()=>{loopPreview=!loopPreview;$('#loop-toggle').classList.toggle('active',loopPreview);$('#loop-toggle').setAttribute('aria-pressed',loopPreview);toast(loopPreview?'미리보기를 반복합니다.':'미리보기 반복을 해제했습니다.');});
$('#playback-speed').addEventListener('change',()=>speed=+$('#playback-speed').value);
$('#timeline-seek').addEventListener('input',event=>seekTimeline(+event.target.value));
$('#timeline-seek').addEventListener('keydown',event=>{
  if(!$('#timeline-snap').checked || !['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  seekTimeline(previewTime()+(event.key==='ArrowRight'?1:-1)/project.fps);
});
$('#timeline-snap').addEventListener('change',()=>setTime(time));
$('#preview-zoom').addEventListener('change',applyZoom);
$('#move-layer-toggle').addEventListener('click',()=>{moveLayerMode=!moveLayerMode;$('#move-layer-toggle').classList.toggle('active',moveLayerMode);$('#move-layer-toggle').setAttribute('aria-pressed',moveLayerMode);canvas.classList.toggle('move-mode',moveLayerMode);updateLayerPivot();});
$('#layer-solo').addEventListener('change',()=>{soloLayer=$('#layer-solo').checked;revision++;needRender=true;});
$('#open-layer-animation').addEventListener('click',()=>showTab('animation',true));
$('#layer-order-up').addEventListener('click',()=>reorderLayer(-1));$('#layer-order-down').addEventListener('click',()=>reorderLayer(1));
for(const key of ['x','y','angle','scale','timeOffset','timeScale'])$(`#layer-${key}`).addEventListener('change',()=>{const value=Number($(`#layer-${key}`).value),max=key==='scale'?3:key==='timeScale'?4:key==='timeOffset'?30:key==='angle'?36000:2048,min=['scale','timeScale'].includes(key)?.1:-max;if(!Number.isFinite(value)||value<min||value>max){toast(`${min}~${max} 사이의 값을 입력하세요.`,true);updateLayerInspector();return;}layerChange({[key]:value},'transform-'+selectedLayer+'-'+key);});
$('#reset-layer-transform').addEventListener('click',()=>{if(!selectedLayer)return;const config={...project.layers[selectedLayer],x:0,y:0,angle:0,scale:1,tracks:{...project.layers[selectedLayer]?.tracks}};for(const key of ['x','y','angle','scale'])delete config.tracks[key];if(!Object.keys(config.tracks).length)delete config.tracks;project.layers[selectedLayer]=config;markChanged();drawTimeline();updateLayerInspector();});
canvas.addEventListener('pointerdown',beginCanvasDrag);window.addEventListener('resize',updateLayerPivot);window.addEventListener('blur',cancelVisualEdits);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelVisualEdits();});
$('#grid-toggle').addEventListener('click',()=>{$('#preview-stage').classList.toggle('grid-on');$('#grid-toggle').classList.toggle('active');});
$$('[data-pass]').forEach(button=>button.addEventListener('click',()=>{pass=button.dataset.pass;$$('[data-pass]').forEach(b=>b.classList.toggle('active',b===button));revision++;needRender=true;}));
$$('[data-bg]').forEach(button=>button.addEventListener('click',()=>{background=button.dataset.bg==='checker'?null:button.dataset.bg;$$('[data-bg]').forEach(b=>b.classList.toggle('active',b===button));$('#preview-stage').style.backgroundColor=background??'';revision++;needRender=true;}));
$$('[data-tab]').forEach(button=>button.addEventListener('click',()=>showTab(button.dataset.tab)));
$('#intensity').addEventListener('input',()=>{project.params.intensity=+$('#intensity').value;$('#intensity-value').value=project.params.intensity.toFixed(2);clearError();markChanged('intensity');});
$('#effect-scale').addEventListener('input',()=>{project.params.scale=+$('#effect-scale').value;$('#scale-value').value=project.params.scale.toFixed(2);clearError();markChanged('scale');});
$('#reset-params').addEventListener('click',()=>{project.params={...project.params,intensity:1,scale:1,...Object.fromEntries((project.effectControls??[]).map(c=>[c.key,c.default]))};project.seed=PRESETS.find(p=>p.id===project.id)?.seed??42;clearError();markChanged();updateFields();});
$('#randomize-seed').addEventListener('click',()=>{project.seed=crypto.getRandomValues(new Uint32Array(1))[0]%2147483647;$('#seed').value=project.seed;clearError();markChanged();});
numericChange('#seed','seed',0,4294967295,true);numericChange('#canvas-width','width',8,512,true);numericChange('#canvas-height','height',8,512,true);numericChange('#duration','duration',.1,30);numericChange('#fps','fps',1,120,true);
$('#layer-opacity').addEventListener('input',()=>layerChange({opacity:+$('#layer-opacity').value},'opacity-'+selectedLayer));$('#layer-enabled').addEventListener('change',()=>layerChange({enabled:$('#layer-enabled').checked}));
for(const key of ['start','end'])$(`#layer-${key}`).addEventListener('change',()=>{const value=+$(`#layer-${key}`).value,other=+$(`#layer-${key==='start'?'end':'start'}`).value;if(!Number.isFinite(value)||value<0||value>project.duration||(key==='start'?value>=other:value<=other)){toast('프로젝트 재생 시간 안에서 레이어 시작을 끝보다 앞에 설정하세요.',true);updateLayerInspector();return;}layerChange({[key]:value});});
$('#project-name').addEventListener('change',()=>{project.name=$('#project-name').value.trim()||'이름 없는 효과';$('#effect-name').textContent=project.name;markChanged();});
$('#source-code').addEventListener('input',()=>{revision++;needRender=true;sourceDirty=$('#source-code').value!==project.source;$('#code-state').textContent=sourceDirty?'적용 전 수정':'적용된 코드';updateCodeLines();});
$('#source-code').addEventListener('scroll',()=>$('#line-numbers').scrollTop=$('#source-code').scrollTop);
$('#source-code').addEventListener('keydown',event=>{if(event.target.readOnly)return;if(event.key==='Tab'){event.preventDefault();const input=event.target,start=input.selectionStart,end=input.selectionEnd;input.setRangeText('  ',start,end,'end');input.dispatchEvent(new Event('input'));}if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();applySource();}});
$('#apply-code').addEventListener('click',applySource);
$('#reset-code').addEventListener('click',async()=>{if(await confirmAction('기본 코드로 복원할까요?','편집 중인 코드를 기본 코드로 바꿉니다. 미리보기에 반영하려면 ‘코드 적용’을 누르세요.','코드 복원')){setSource(PRESETS.find(p=>p.id===selectedPreset)?.source??project.source);sourceDirty=$('#source-code').value!==project.source;$('#code-state').textContent=sourceDirty?'적용 전 수정':'적용된 코드';}});
$('#undo-project').addEventListener('click',()=>travelHistory('undo'));$('#redo-project').addEventListener('click',()=>travelHistory('redo'));
$('#reset-layer-timing').addEventListener('click',()=>{if(!selectedLayer)return;const config={...project.layers[selectedLayer]};delete config.start;delete config.end;delete config.timeOffset;delete config.timeScale;if(config.tracks){delete config.tracks.timeOffset;delete config.tracks.timeScale;if(!Object.keys(config.tracks).length)delete config.tracks;}project.layers[selectedLayer]=config;markChanged();needRender=true;drawTimeline();});
document.addEventListener('pointermove',event=>{moveTimelineDrag(event);moveCanvasDrag(event);});document.addEventListener('pointerup',()=>{finishTimelineDrag();finishCanvasDrag();});document.addEventListener('pointercancel',()=>{finishTimelineDrag(true);finishCanvasDrag(true);});
bindStageOutput({
 snapshot(){
  if(sourceDirty)throw Error('적용 전 코드가 있습니다. 코드 적용을 먼저 눌러 주세요.');
  cancelVisualEdits();
  return {project:clone(project),revision};
 },
 changed:original=>sourceDirty||revision!==original.revision,
 confirm:confirmAction,
 storeOriginal:async original=>{
  if(restoringSavedCode){autosave.preserveOriginal();restoringSavedCode=false;}
  await autosave.save(JSON.stringify(original));
  if(autosave.hasUnsavedChanges)throw Error('원본 저장을 확인할 수 없어 이동하지 않았습니다. 작업을 파일로 저장하고 브라우저 저장 공간을 확인하세요.');
 }
});
$('#save-project').addEventListener('click',saveProject);$('#open-project').addEventListener('click',()=>$('#project-file').click());$('#project-file').addEventListener('change',()=>importProject($('#project-file').files[0]));
$('#export-open').addEventListener('click',()=>showTab('export',true));
$('#export-frame').addEventListener('click',()=>runExport('frame'));$('#export-atlas').addEventListener('click',()=>runExport('atlas'));$('#export-ferrum').addEventListener('click',()=>runExport('ferrum'));$('#export-event-kit').addEventListener('click',()=>runExport('event-kit'));$('#export-cancel').addEventListener('click',()=>{exportCancelled=true;exportClient?.cancel();$('#export-feedback').textContent='내보내기 취소 중…';});
$('#arena-shot').addEventListener('click',()=>previewEvent('shot',{seed:project.seed}));
$('#arena-move').addEventListener('click',()=>{const body=eventPreview.snapshot().pending;if(body)previewEvent('move',{x:Math.min(350,body.x+32),y:body.y});});
$('#arena-trigger').addEventListener('click',triggerHit);$('#arena-cancel').addEventListener('click',()=>previewEvent('cancel'));$('#arena-expire').addEventListener('click',()=>previewEvent('expire'));
$('#arena-script').addEventListener('click',()=>{eventPreview.runScript({seed:project.seed,duration:project.duration});eventPaused=false;updateEventUI();drawArena();});$('#arena-reset').addEventListener('click',resetEventTest);$('#arena-pause').addEventListener('change',()=>{eventPaused=$('#arena-pause').checked;updateEventUI();});
$('#export-loop').addEventListener('change',()=>{project.loop=$('#export-loop').checked;markChanged();});
document.addEventListener('keydown',event=>{if(event.target.matches('input,textarea,select')||$('dialog[open]'))return;if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();travelHistory(event.shiftKey?'redo':'undo');return;}if(event.key==='Escape'&&(timelineDrag||canvasDrag)){event.preventDefault();finishTimelineDrag(true);finishCanvasDrag(true);return;}if(event.code==='Space'&&!event.target.closest('button,a,summary')){event.preventDefault();$('#play-pause').click();}if(event.key.toLowerCase()==='r')$('#restart').click();if(event.key.toLowerCase()==='h'){showTab('arena');triggerHit();}if(event.key==='ArrowRight'){event.preventDefault();$('#step-frame').click();}if(event.key==='/'){event.preventDefault();$('#preset-search').focus();}if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();saveProject();}});
window.addEventListener('beforeunload',event=>{if(sourceDirty){event.preventDefault();event.returnValue='';}});
window.addEventListener('pagehide',event=>{event.persisted?renderer.cancel():renderer.dispose();event.persisted?eventRenderer.cancel():eventRenderer.dispose();});
async function startWorkspace(){
  setSource(project.source);updateFields();drawLibrary();setPlaying(playing);requestAnimationFrame(tick);
  const startRevision=revision;
  try {
    let saved;
    await autosave.restore(text=>{saved=text;restoringSavedCode=true;});
    if(saved===undefined || revision!==startRevision)return;
    const candidate=normalizeProject(JSON.parse(saved));
    const trusted=await confirmAction('이 브라우저에 저장된 작업을 복원할까요?','저장된 작업에는 실행할 JavaScript가 포함되어 있습니다. 이전에 저장한 코드를 신뢰할 때만 복원하세요.','신뢰하고 복원');
    if(revision!==startRevision)return;
    if(!trusted){
      $('#save-state').textContent='기존 작업 보관됨';
      return;
    }
    const validation=createRenderClient();
    try {
      const result=await validation.render(candidate,Math.min(.34,candidate.duration*.3),{pass});
      if(revision!==startRevision)return;
      restoringSavedCode=false;renderer.cancel();revision++;project=candidate;resetEventTest();
      selectedPreset=PRESETS.some(p=>p.id===project.id)?project.id:null;time=Math.min(.34,project.duration*.3);
      clearError();setSource(project.source);updateFields();drawResult(result);drawLibrary();
      history.reset(project);updateHistoryButtons();needRender=true;$('#save-state').textContent='저장된 작업 복원 완료';
    } finally {validation.dispose();}
  } catch(error){
    toast('저장된 작업을 복원하지 못했습니다. '+error.message,true);
  }
}
startWorkspace().then(()=>{
  const token=new URLSearchParams(window.location?.search).get('library');
  if(!token)return;
  const url=new URL(window.location.href);
  url.searchParams.delete('library');
  window.history.replaceState(window.history.state,'',url);
  openMaterials(token);
});
// Read-only diagnostics for local automated QA. No engine or network connection is made.
Object.defineProperty(window,'vfxStudio',{value:Object.freeze({get project(){return clone(project);},get time(){return previewTime();},get playing(){return playing;},get layers(){return clone(layers);},get pass(){return pass;},get sourceDirty(){return sourceDirty;},get currentStats(){return currentResult?.stats;},get eventState(){return clone(eventPreview.snapshot());},get eventPaused(){return eventPaused;},get eventSceneStats(){return clone(eventSceneStats);},get soloLayer(){return soloLayer;},get animation(){return {property:animationEditor.property,selectedIndex:animationEditor.selectedIndex};}})});

$('#open-skill-recipe').addEventListener('click',async()=>{if(sourceDirty&&!await confirmAction('마지막으로 적용한 효과를 사용할까요?','스킬 레시피에는 마지막으로 적용한 코드를 전달합니다. 수정본을 보내려면 취소한 뒤 ‘코드 적용’을 누르세요.','적용된 코드 사용'))return;try{window.sessionStorage.setItem(STORAGE_KEY+'.recipe',JSON.stringify(project));window.location.href=studioURL('./recipe.html?from=effect');}catch(error){toast('스킬 레시피에 효과를 전달하지 못했습니다. '+error.message,true);}});
