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
function projectFileBlob(value){const blob=jsonBlob(value);if(blob.size>PROJECT_FILE_LIMIT)throw new Error('Project JSON exceeds 1 MiB. Reduce source or extra metadata before saving or composing.');return blob;}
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
function reportError(error){const message=error?.message??String(error);$('#code-error').textContent=message;$('#code-error').hidden=false;$('#render-status').textContent='● Render paused';$('#render-status').classList.add('danger-state');renderFailed=true;setPlaying(false);return message;}
function clearError(){$('#code-error').hidden=true;$('#render-status').classList.remove('danger-state');renderFailed=false;}
function markChanged(group=null){
  history.record(project,group);updateHistoryButtons();dirty=true;revision++;needRender=true;
  $('#save-state').classList.add('unsaved');$('#status-project').textContent='Local autosave';
  if(restoringSavedCode){
    autosave.preserveOriginal();
    restoringSavedCode=false;
  }
  try { autosave.save(JSON.stringify(project)); }
  catch { $('#save-state').textContent='Autosave unavailable'; }
}
function cancelVisualEdits(){finishTimelineDrag(true);finishCanvasDrag(true);animationEditor.cancel();}
function updateHistoryButtons(){$('#undo-project').disabled=!history.canUndo;$('#redo-project').disabled=!history.canRedo;}
async function travelHistory(direction){cancelVisualEdits();if(sourceDirty&&!await confirmAction('Discard unapplied code edits?','Project history restores an applied version. Your current textarea draft has not been applied.','Discard draft'))return;const snapshot=history[direction]();if(!snapshot)return;renderer.cancel();revision++;project=snapshot;resetEventTest();selectedPreset=PRESETS.some(p=>p.id===project.id)?project.id:null;time=Math.min(time,project.duration);clearError();setSource(project.source);updateFields();drawLibrary();markChanged();needRender=true;updateHistoryButtons();toast(direction==='undo'?'Project change undone.':'Project change restored.');}
function setPlaying(value){playing=value;if(tab==='arena'){updateEventUI();return;}$('#play-pause').textContent=playing?'Ⅱ':'▶';$('#play-pause').setAttribute('aria-label',playing?'Pause preview':'Play preview');}
function setSource(source){$('#source-code').value=source;sourceDirty=false;updateCodeLines();$('#source-code').readOnly=!!project.composition;$('#apply-code').disabled=!!project.composition;$('#reset-code').disabled=!!project.composition;$('#code-state').textContent=project.composition?'Generated group source · read only':'Saved source';renderCompositionPanel();}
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
  const preset=PRESETS.find(p=>p.id===selectedPreset);$('#effect-description').textContent=preset?.description??'Your custom code-driven effect.';
  $('#intensity').value=project.params.intensity;$('#intensity-value').value=Number(project.params.intensity).toFixed(2);
  $('#effect-scale').value=project.params.scale;$('#scale-value').value=Number(project.params.scale).toFixed(2);$('#seed').value=project.seed;
  $('#canvas-width').value=project.width;$('#canvas-height').value=project.height;$('#duration').value=project.duration;
  if(![...$('#fps').options].some(o=>+o.value===project.fps))$('#fps').add(new Option(project.fps,project.fps));$('#fps').value=project.fps;
  $('#canvas-dimensions').textContent=`${project.width} × ${project.height}`;$('#timeline-seek').max=project.duration;
  $('#ruler-labels').replaceChildren(...Array.from({length:6},(_,i)=>Object.assign(document.createElement('span'),{textContent:(i*project.duration/5).toFixed(2)+'s'})));
  outputFrames=frameSchedule(project);
  $('#export-length').textContent=`${outputFrames.length} frames`;$('#export-loop').checked=!!project.loop;$('#export-estimate').textContent=`${outputFrames.length} frames · RGBA PNG`;
  $('#layer-start').max=project.duration;$('#layer-end').max=project.duration;$('#layer-start').step=1/project.fps;$('#layer-end').step=1/project.fps;$('#layer-timeOffset').step=1/project.fps;
  updateTransport();updateLayerInspector();applyZoom();
}
function fieldValue(selector,value,animated=false){const input=$(selector);if(document.activeElement!==input)input.value=value;input.classList.toggle('animated-input',animated);}
function updateLayerInspector(){const layer=layers.find(item=>item.id===selectedLayer);if(!layer)return;const config=project.layers[layer.id]??{},sampled=sampleLayerConfig(config,time);$('#selected-layer-name').textContent=layer.name;$('#selected-layer-index').textContent=String(layers.indexOf(layer)+1).padStart(2,'0');fieldValue('#layer-opacity',sampled.opacity??1,!!config.tracks?.opacity);$('#layer-opacity-value').value=`${Math.round((sampled.opacity??1)*100)}%`;$('#layer-enabled').checked=config.enabled!==false;fieldValue('#layer-start',config.start??layer.start??0);fieldValue('#layer-end',config.end??layer.end??project.duration);for(const key of ['x','y','angle','scale','timeOffset','timeScale'])fieldValue(`#layer-${key}`,Number((sampled[key]??(['scale','timeScale'].includes(key)?1:0)).toFixed(5)),!!config.tracks?.[key]);$('#layer-order-up').disabled=layers.indexOf(layer)===0;$('#layer-order-down').disabled=layers.indexOf(layer)===layers.length-1;updateLayerPivot();if(tab==='animation'||animationEditor.dragging)animationEditor.refresh();}
function updateLayers(next){const structure=list=>JSON.stringify(list.map(({id,name,start,end,enabled,tracks})=>({id,name,start,end,enabled,tracks})));const changed=structure(layers)!==structure(next);layers=next;if(!layers.some(l=>l.id===selectedLayer))selectedLayer=layers[0]?.id;if(changed&&!timelineDrag&&!canvasDrag&&!animationEditor.dragging)drawTimeline();updateLayerInspector();}
function timingPatch(layer,mode,delta,config=project.layers[layer.id]??{}){const before=timingWindow(layer,config,project.duration),next=editWindow(before,mode,delta,timelineSettings());if(mode==='move'&&$('#timeline-retime').checked){const delta=next.start-before.start;next.timeOffset=Math.max(-30,Math.min(30,(config.timeOffset??0)+delta));if(config.tracks?.timeOffset)next.tracks={...config.tracks,timeOffset:config.tracks.timeOffset.map(key=>({...key,value:Math.max(-30,Math.min(30,key.value+delta))}))};}return next;}
function commitTimingPatch(layer,mode,delta){const patch=timingPatch(layer,mode,delta);project.layers[layer.id]={...project.layers[layer.id],...patch};clearError();markChanged('timeline-'+layer.id);drawTimeline();updateLayerInspector();}
function timelineSettings(){return {duration:project.duration,fps:project.fps,snap:$('#timeline-snap').checked};}
function drawTimeline(){
  $('#layer-count').textContent=`${layers.length} layers`;
  $('#timeline-layers').replaceChildren(...layers.map((layer,index)=>{
    const config=project.layers[layer.id]??{},row=document.createElement('div');
    row.className='timeline-layer'+(layer.id===selectedLayer?' active':'')+(config.enabled===false?' disabled':'');row.dataset.layerId=layer.id;row.tabIndex=0;row.setAttribute('role','group');row.setAttribute('aria-label',`Layer ${layer.name}`);row.title='Arrow keys: move time window. Shift + arrows: trim end.';row.style.setProperty('--layer-color',palette[index%palette.length]);row.style.setProperty('--layer-bg',palette[index%palette.length]+'22');
    const label=Object.assign(document.createElement('div'),{className:'layer-label'}),eye=Object.assign(document.createElement('button'),{className:'layer-eye'+(config.enabled===false?' off':''),textContent:config.enabled===false?'◌':'◉'});
    eye.setAttribute('aria-label',`${config.enabled===false?'Show':'Hide'} ${layer.name}`);eye.addEventListener('click',event=>{event.stopPropagation();selectedLayer=layer.id;layerChange({enabled:config.enabled===false});});label.append(eye,Object.assign(document.createElement('span'),{className:'layer-dot'}),Object.assign(document.createElement('span'),{className:'layer-name',textContent:String(layer.name).replace(/^\d+\s*·\s*/,'')}));
    const track=Object.assign(document.createElement('div'),{className:'layer-track'}),clip=Object.assign(document.createElement('div'),{className:'layer-clip'}),head=Object.assign(document.createElement('div'),{className:'playhead'});
    const text=Object.assign(document.createElement('span'),{className:'clip-caption',textContent:'time window'});clip.append(text);
    for(const edge of ['start','end']){const handle=document.createElement('button');handle.className=`clip-handle clip-handle-${edge}`;handle.setAttribute('aria-label',`Trim ${edge} of ${layer.name}`);handle.title=`Drag to trim ${edge}; arrow keys move one frame`;handle.addEventListener('pointerdown',event=>beginTimelineDrag(event,layer,edge,track,clip));handle.addEventListener('click',event=>event.stopPropagation());handle.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();event.stopPropagation();selectedLayer=layer.id;const delta=(event.key==='ArrowLeft'?-1:1)/project.fps;layerChange(editWindow(timingWindow(layer,project.layers[layer.id],project.duration),edge,delta,timelineSettings()),'timeline-'+layer.id);});clip.append(handle);}
    paintTimelineClip(clip,timingWindow(layer,config,project.duration));clip.addEventListener('pointerdown',event=>beginTimelineDrag(event,layer,'move',track,clip));clip.addEventListener('click',event=>event.stopPropagation());
    track.append(clip,head);const keyTimes=new Map();for(const [property,keys] of Object.entries(config.tracks??{}))for(const key of keys)if(!keyTimes.has(key.time))keyTimes.set(key.time,property);for(const [keyTime,property] of keyTimes){const diamond=document.createElement('button');diamond.className='keyframe-marker';diamond.style.left=`${keyTime/project.duration*100}%`;diamond.setAttribute('aria-label',`${layer.name} ${property} key at ${keyTime.toFixed(3)} seconds`);diamond.addEventListener('pointerdown',event=>event.stopPropagation());diamond.addEventListener('click',event=>{event.stopPropagation();selectLayer(layer.id);showTab('animation');animationEditor.selectKey(property,keyTime);});track.append(diamond);}row.append(label,track);row.addEventListener('click',()=>selectLayer(layer.id));row.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();selectLayer(layer.id);}if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();event.stopPropagation();selectedLayer=layer.id;const delta=(event.key==='ArrowLeft'?-1:1)/project.fps;commitTimingPatch(layer,event.shiftKey?'end':'move',delta);}});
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
function drawResult(result){currentResult=result;if(canvas.width!==result.width||canvas.height!==result.height){canvas.width=result.width;canvas.height=result.height;}context.putImageData(new ImageData(new Uint8ClampedArray(result.rgba),result.width,result.height),0,0);updateLayers(result.layers);const clipped=result.stats?.clipped;$('#render-stats').textContent=`Seed ${project.seed} · ${result.stats?.colorPixels??0} color px · ${(result.stats?.renderMs??0).toFixed(1)} ms`;$('#render-status').textContent=clipped?'⚠ Canvas edge reached':'● Worker render ready';$('#render-status').classList.toggle('danger-state',!!clipped);}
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
function showTab(next){tab=next;$('#preview-range').hidden=tab==='arena';$$('.workbench-tabs button[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));for(const key of ['code','animation','composition','arena','export'])$(`#${key}-panel`).hidden=key!==tab;canvas.hidden=tab==='arena';arena.hidden=tab!=='arena';$('.origin-cross').hidden=tab==='arena';$('#timeline-seek').disabled=tab==='arena';$('.main-panel').classList.toggle('events-active',tab==='arena');$('#stage-mode-label').textContent=tab==='arena'?'PREVIEW EVENTS · NOT GAMEPLAY':'EFFECT CANVAS';if(tab==='arena'){setPlaying(false);updateEventUI();drawArena();}else{needRender=true;setPlaying(playing);updateTransport();}updateLayerPivot();if(tab==='animation')animationEditor.refresh({resetSelection:true});if(tab==='composition')renderCompositionPanel();}
function previewEvent(type,data={}){try{const result=eventPreview.event(type,data);if(!result.accepted)toast(`Event rejected: ${result.reason}`,true);updateEventUI();renderEventPreview();drawArena();return result;}catch(error){toast(error.message,true);return {accepted:false,reason:error.message};}}
function triggerHit(){const body=eventPreview.snapshot().pending;if(!body){toast('Send a shot before confirming a preview hit.');return;}previewEvent('hit',{confirmed:true,impactLifetime:project.duration,seed:project.seed});}
function resetEventTest(){eventPreview.reset();eventRenderEpoch++;eventRenderSerial++;eventRenderPending=false;eventSceneSignature='';eventSceneStats=null;eventRenderer.cancel();eventPaused=false;$('#arena-pause').checked=false;eventLogSignature='';updateEventUI();drawArena();}
function updateEventUI(){const state=eventPreview.snapshot(),body=state.pending;$('#event-body-count').textContent=state.bodies.length;$('#event-trail-count').textContent=state.trails.length;$('#event-impact-count').textContent=state.impacts.length;for(const id of ['arena-move','arena-trigger','arena-cancel','arena-expire'])$('#'+id).disabled=!body;$('#arena-pause').checked=eventPaused;
  const message=state.scriptRunning?'Scripted preview: explicit move events, then a preview-labelled hit.':body?`${state.bodies.length?'Body':'Body visual expired; input'} ${body.entityId}:${body.generation} at (${Math.round(body.x)}, ${Math.round(body.y)}). Waiting for an explicit terminal event.`:state.impacts.length?'Body stopped. Impact animation and any remaining trails expire independently.':state.trails.length?'Body stopped without an impact. Its existing trail is still fading.':'No active visuals. Elapsed time does not create a hit.';$('#event-status').textContent=message;
  const signature=JSON.stringify(state.events);if(signature!==eventLogSignature){eventLogSignature=signature;$('#event-log').replaceChildren(...state.events.slice(-7).reverse().map(item=>{const row=document.createElement('li');row.className=item.accepted===false?'event-rejected':'';row.append(Object.assign(document.createElement('time'),{textContent:item.time.toFixed(2)+'s'}),Object.assign(document.createElement('strong'),{textContent:item.type}),Object.assign(document.createElement('span'),{textContent:`${item.origin??'preview'}${item.entityId!==undefined?' · '+item.entityId+':'+item.generation:''}${item.reason?' · '+item.reason:''}`}));return row;}));}
  if(tab==='arena'){$('#time-readout').replaceChildren(document.createTextNode(state.time.toFixed(2)+' '),Object.assign(document.createElement('span'),{textContent:'/ event clock'}));$('#frame-readout').textContent=`B ${state.bodies.length} · T ${state.trails.length} · I ${state.impacts.length}`;$('#play-pause').textContent=eventPaused?'▶':'Ⅱ';$('#play-pause').setAttribute('aria-label',eventPaused?'Resume event clock':'Pause event clock');}
}
function eventIdentity(state){return [...state.trails,...state.bodies,...state.impacts].map(item=>item.id).join('|');}
async function renderEventPreview(){if(eventRenderPending||tab!=='arena')return;eventRenderPending=true;const rev=revision,epoch=eventRenderEpoch,serial=++eventRenderSerial,state=eventPreview.snapshot(),signature=eventIdentity(state),projects=createEventProjects(clone(project));
  if(soloLayer)for(const layer of layers)projects.impact.layers[layer.id]={...projects.impact.layers[layer.id],enabled:layer.id===selectedLayer&&projects.impact.layers[layer.id]?.enabled!==false};
  try{const result=await eventRenderer.renderScene(state,projects,{width:arena.width,height:arena.height,pass,background:null});if(rev!==revision||epoch!==eventRenderEpoch||signature!==eventIdentity(eventPreview.snapshot()))return;eventSceneCanvas.width=result.width;eventSceneCanvas.height=result.height;eventSceneCanvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(result.rgba),result.width,result.height),0,0);eventSceneSignature=signature;eventSceneStats=result.stats;}
  catch(error){if(rev===revision&&epoch===eventRenderEpoch&&serial===eventRenderSerial&&!String(error.message).includes('cancelled')){eventPaused=true;reportError(error);toast('Event scene rendering paused: '+error.message,true);}}
  finally{if(serial===eventRenderSerial)eventRenderPending=false;}
}
function drawArena(){const state=eventPreview.snapshot(),c=arenaContext,w=arena.width,h=arena.height;c.globalAlpha=1;c.imageSmoothingEnabled=false;c.fillStyle=background??'#101923';c.fillRect(0,0,w,h);c.fillStyle='#1b2833';for(let y=20;y<180;y+=20)c.fillRect(0,y,w,1);for(let x=0;x<w;x+=24)c.fillRect(x,0,1,180);c.fillStyle='#26363d';c.fillRect(0,162,w,2);c.fillStyle='#19262c';c.fillRect(0,164,w,52);for(let x=0;x<w;x+=32){c.fillStyle='#24343a';c.fillRect(x+3,180,22,1);}
  const newest=state.impacts.at(-1),hit=!!newest&&newest.age<.18,nearTarget=hit&&Math.abs(newest.x-264)<18,shake=hit&&$('#arena-shake').checked?Math.sin(newest.age*180)*2:0;c.save();c.translate(shake,0);
  c.fillStyle='#0c1115';c.fillRect(248,159,36,3);c.fillRect(58,159,34,3);c.fillStyle=nearTarget?'#e7f1c1':'#354953';c.fillRect(252,118,26,31);c.fillRect(258,107,14,12);c.fillStyle=nearTarget?'#fffbd0':'#7b9a9a';c.fillRect(256,123,18,16);c.fillStyle='#c1d6b0';c.fillRect(260,111,9,3);c.fillStyle='#4e676b';c.fillRect(254,149,7,13);c.fillRect(269,149,7,13);c.fillRect(247,124,5,18);c.fillRect(278,124,5,18);
  c.fillStyle='#566b86';c.fillRect(66,120,16,29);c.fillStyle='#b6cccb';c.fillRect(68,109,12,11);c.fillStyle='#93aebd';c.fillRect(70,111,11,5);c.fillStyle='#384a60';c.fillRect(64,147,7,14);c.fillRect(78,147,7,14);c.fillStyle='#8aa9ba';c.fillRect(80,128,22,5);c.fillStyle='#c8f97e';c.fillRect(98,128,6,3);
  if(eventSceneStats&&eventSceneSignature===eventIdentity(state))c.drawImage(eventSceneCanvas,0,0);
  c.restore();c.font='7px monospace';c.fillStyle='#647d87';c.fillText('EMITTER',59,184);c.fillText('TARGET DUMMY',239,184);c.fillStyle='#a9c779';c.fillText('BODY / TRAIL / IMPACT: SEPARATE LIFETIMES',37,201);c.fillStyle='#738d99';c.fillText('PREVIEW INPUTS ONLY · NO COLLISION / DAMAGE',10,13);
}
function renderCompositionPanel(){const composing=!!project.composition;$('#composition-summary').textContent=composing?`${project.composition.inputs.length} source groups · generated code is read only · original child seeds retained`:'The current effect becomes the first group when another effect is added.';$('#seed').disabled=composing;$('#randomize-seed').disabled=composing;const items=composing?getCompositionInputs(project):[];$('#composition-list').replaceChildren(...items.map(input=>{const card=document.createElement('div');card.className='composition-card'+(input.id===selectedLayer?' active':'');const main=Object.assign(document.createElement('div'),{className:'composition-card-main'});main.append(Object.assign(document.createElement('strong'),{textContent:input.name}),Object.assign(document.createElement('span'),{textContent:`${input.project.name} · ${input.project.duration.toFixed(2)}s source · window ${(input.start??0).toFixed(2)}–${(input.end??project.duration).toFixed(2)}s`}));const actions=Object.assign(document.createElement('div'),{className:'composition-card-actions'});const button=(label,action)=>{const node=Object.assign(document.createElement('button'),{className:'text-button',textContent:label});node.addEventListener('click',action);return node;};actions.append(button('Edit group',()=>selectLayer(input.id)),button('Source JSON',()=>downloadBlob(jsonBlob(input.project),`${input.project.id}.vfx.json`)),button('Replace source',()=>{compositionReplaceId=input.id;$('#composition-file').click();}));const remove=button('Remove',()=>removeCompositionGroup(input.id));remove.disabled=items.length<2;actions.append(remove);card.append(main,actions);return card;}));}
function compositionOptions(inputs){const existing=!!project.composition;return {id:existing?project.id:(project.id.slice(0,59)+'-mix'),name:existing?project.name:('Layered '+project.name).slice(0,120),width:existing?project.width:Math.max(...inputs.map(input=>input.project.width)),height:existing?project.height:Math.max(...inputs.map(input=>input.project.height)),duration:Math.max(project.duration,...inputs.map(input=>input.end??((input.start??0)+input.project.duration/(input.timeScale??1)))),fps:project.fps,seed:project.seed,loop:project.loop,params:existing?clone(project.params):{intensity:1,scale:1,angle:0}};}
async function acceptComposition(inputs,{selectId,message='Effect groups updated.'}={}){if(compositionBusy)return;if(sourceDirty&&!await confirmAction('Use the last applied effect?','Composing uses the last successfully applied source. Cancel and apply your textarea edits first to include them.','Use applied source'))return;cancelVisualEdits();let candidate;try{candidate=composeProjects(inputs,compositionOptions(inputs));projectFileBlob(candidate);}catch(error){toast(error.message,true);return;}const startRevision=revision,client=createRenderClient(),resume=playing;compositionBusy=true;$('#composition-add-preset').disabled=true;$('#composition-add-file').disabled=true;setPlaying(false);try{const result=await client.render(candidate,Math.min(time,candidate.duration*.4),{pass,background});if(startRevision!==revision){toast('Workspace changed while composing. Please add the effect again.');return;}renderer.cancel();revision++;project=candidate;resetEventTest();selectedPreset=null;selectedLayer=selectId??inputs[0].id;time=Math.min(time,project.duration);clearError();setSource(project.source);updateFields();drawResult(result);drawLibrary();markChanged();needRender=true;setPlaying(resume);animationEditor.refresh({resetSelection:true});toast(message);}catch(error){if(startRevision===revision)toast('Composition was not applied: '+error.message,true);}finally{client.dispose();compositionBusy=false;$('#composition-add-preset').disabled=false;$('#composition-add-file').disabled=false;}}
async function addCompositionProject(child,{replaceId=null}={}){if(child.composition){toast('Nested compositions are not supported. Add the original group source projects instead.',true);return;}const inputs=getCompositionInputs(project);if(replaceId){const item=inputs.find(input=>input.id===replaceId);if(!item){toast('The group no longer exists. Select it again.',true);return;}item.project=clone(child);return acceptComposition(inputs,{selectId:replaceId,message:'Group source replaced. Its timing and transforms were kept.'});}const start=Number($('#composition-start').value);if(!Number.isFinite(start)||start<0||start>30){toast('Group start must be between 0 and 30 seconds.',true);return;}let serial=1;while(inputs.some(input=>input.id===`group${serial}`))serial++;const id=`group${serial}`;inputs.push({id,name:child.name,project:clone(child),start});return acceptComposition(inputs,{selectId:id,message:`${child.name} added as an editable group.`});}
async function removeCompositionGroup(id){if(!project.composition)return;const inputs=getCompositionInputs(project).filter(input=>input.id!==id);if(!inputs.length)return;return acceptComposition(inputs,{selectId:inputs[0].id,message:'Group removed. Undo restores it.'});}
async function importCompositionFile(file){const replaceId=compositionReplaceId;compositionReplaceId=null;if(!file)return;try{if(file.size>PROJECT_FILE_LIMIT)throw new Error('Project file is too large (maximum 1 MiB).');const candidate=normalizeProject(JSON.parse(await file.text()));validateProject(candidate);if(!await confirmAction(replaceId?'Replace this group source?':'Add trusted project code?','The file contains JavaScript. Continue only if you trust its author. It will be compiled in a time-limited worker, which is not a security sandbox.','Trust & compose'))return;await addCompositionProject(candidate,{replaceId});}catch(error){toast('Project could not be composed: '+error.message,true);}finally{$('#composition-file').value='';}}
async function confirmAction(title,message,label='Continue'){const dialog=$('#confirm-dialog');$('#confirm-title').textContent=title;$('#confirm-message').textContent=message;$('#confirm-ok').textContent=label;dialog.showModal();return new Promise(resolve=>{const done=value=>{dialog.close();$('#confirm-ok').onclick=null;$('#confirm-cancel').onclick=null;dialog.oncancel=null;resolve(value);};$('#confirm-ok').onclick=()=>done(true);$('#confirm-cancel').onclick=()=>done(false);dialog.oncancel=event=>{event.preventDefault();done(false);};});}
async function loadPreset(id){cancelVisualEdits();if(id===selectedPreset&&!dirty&&!sourceDirty)return;if((dirty||sourceDirty)&&!await confirmAction('Replace this effect?','The current workspace will be replaced. Download the project first if you want to keep this version.','Load recipe'))return;renderer.cancel();revision++;project=createProject(id);resetEventTest();selectedPreset=id;layers=[];selectedLayer=null;time=Math.min(.34,project.duration*.3);dirty=false;sourceDirty=false;clearError();setSource(project.source);updateFields();drawLibrary();history.reset(project);markChanged();needRender=true;if(tab!=='arena')setPlaying(true);toast(`${project.name} loaded`);}
function drawLibrary(){const query=$('#preset-search').value.toLowerCase(),filter=$('#preset-filters .active')?.dataset.filter??'All';const matching=PRESETS.filter(p=>(filter==='All'||p.category.toLowerCase().includes(filter.toLowerCase()))&&`${p.name} ${p.category} ${p.description}`.toLowerCase().includes(query));$('#preset-list').replaceChildren(...matching.map(preset=>{const card=document.createElement('button');card.className='preset-card'+(preset.id===selectedPreset?' active':'');card.dataset.preset=preset.id;card.setAttribute('aria-label',`Load ${preset.name}`);const art=Object.assign(document.createElement('div'),{className:'preset-art'}),thumb=document.createElement('canvas');const p=createProject(preset.id),result=renderProject(p,p.duration*(preset.id==='electric-impact'?.13:.35));thumb.width=result.width;thumb.height=result.height;thumb.getContext('2d').putImageData(new ImageData(result.rgba,result.width,result.height),0,0);art.append(thumb);const info=Object.assign(document.createElement('div'),{className:'preset-info'}),text=document.createElement('div');text.append(Object.assign(document.createElement('strong'),{textContent:preset.name}),Object.assign(document.createElement('small'),{textContent:preset.category}));info.append(text);if(preset.id===selectedPreset)info.append(Object.assign(document.createElement('span'),{className:'preset-active-marker',textContent:'✓'}));card.append(art,info);card.addEventListener('click',()=>loadPreset(preset.id));return card;}));if(!matching.length)$('#preset-list').append(Object.assign(document.createElement('p'),{className:'empty-search',textContent:'No matching effects. Try another search.'}));}
function numericChange(selector,key,min,max,integer=false){$(selector).addEventListener('change',()=>{const value=Number($(selector).value);if(!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value))){toast(`Enter ${integer?'a whole number':'a number'} from ${min} to ${max}.`,true);updateFields();return;}const candidate=clone(project);candidate[key]=value;if(key==='duration'){for(const config of Object.values(candidate.layers)){if(config.start!==undefined)config.start=Math.min(config.start,value);if(config.end!==undefined)config.end=Math.min(config.end,value);}}try{validateProject(candidate);}catch(error){toast(error.message,true);updateFields();return;}project=candidate;time=Math.min(time,project.duration);clearError();markChanged();updateFields();drawTimeline();});}
async function applySource(){if(project.composition){toast('Generated composition source is read only. Save a group source, edit it separately, then replace that group source.');return;}const source=$('#source-code').value,candidate={...clone(project),source},button=$('#apply-code'),startRevision=revision;const validation=createRenderClient();button.disabled=true;const resume=playing;setPlaying(false);try{projectFileBlob(candidate);const result=await validation.render(candidate,Math.min(time,project.duration*.5),{pass,background});if(startRevision!==revision||$('#source-code').value!==source){toast('Workspace changed while compiling. Apply the current code again.');return;}renderer.cancel();revision++;project=candidate;resetEventTest();clearError();sourceDirty=false;$('#code-state').textContent='Compiled successfully';markChanged();drawResult(result);needRender=true;setPlaying(resume);toast('Code applied. Preview updated.');}catch(error){if(startRevision!==revision||$('#source-code').value!==source)return;reportError(error);$('#code-state').textContent='Check source';toast('Code was not applied. Your last working effect is preserved.',true);}finally{validation.dispose();button.disabled=!!project.composition;}}
async function saveProject(){if(sourceDirty&&!await confirmAction('Save the last applied version?','The code editor has unapplied changes. This download contains the last successfully applied source. Cancel and Apply code first to include your edits.','Save applied version'))return;let blob;try{blob=projectFileBlob(project);}catch(error){toast(error.message,true);return;}downloadBlob(blob,`${project.id}.vfx.json`);dirty=false;$('#save-state').textContent='Project downloaded';$('#save-state').classList.remove('unsaved');toast('Project JSON downloaded. It includes editable source.');}
async function importProject(file){if(!file)return;cancelVisualEdits();try{const candidate=normalizeProject(JSON.parse(await readEditableSource(file,'.vfx.json')));if(!await confirmAction('Open code from this project?','Project files contain JavaScript. Only continue if you created this file or trust its author. The worker timeout is not a security sandbox. The current workspace will be replaced.','Trust & open'))return;const validation=createRenderClient(),startRevision=revision;try{const result=await validation.render(candidate,Math.min(.3,candidate.duration*.25),{pass});if(startRevision!==revision){toast('Workspace changed while opening. Open the project again.');return;}renderer.cancel();revision++;project=candidate;resetEventTest();selectedPreset=PRESETS.some(p=>p.id===project.id)?project.id:null;time=Math.min(.3,project.duration*.25);selectedLayer=null;clearError();setSource(project.source);updateFields();drawResult(result);drawLibrary();history.reset(project);markChanged();needRender=true;toast('Project opened successfully.');}finally{validation.dispose();}}catch(error){toast(`Could not open project: ${error.message}`,true);}finally{$('#project-file').value='';}}
async function runExport(kind){
  if(exportBusy)return;
  if(sourceDirty&&!await confirmAction('Export the last applied version?','The editor contains unapplied changes. This export uses the last successfully applied source. Cancel and Apply code first to include your edits.','Export applied version'))return;
  const snapshot=clone(project),exportPass=pass,frameTime=previewTime(),frameNumber=frameIndex(),resume=playing;
  exportBusy=true;exportCancelled=false;setPlaying(false);$$('.export-buttons button').forEach(button=>button.disabled=true);$('#export-cancel').hidden=false;$('#export-feedback').textContent='Rendering export…';const client=createRenderClient({atlasTimeoutMs:60000});exportClient=client;
  try{
    if(kind==='frame'){
      const {png}=await client.framePng(snapshot,frameTime,{pass:exportPass,background:null});
      if(exportCancelled)return;
      downloadBlob(png,`${snapshot.id}.${exportPass}.frame-${frameNumber}.png`);
      $('#export-feedback').textContent='Transparent PNG downloaded.';
    }
    else{const output=await buildExportPackage(snapshot,{kind,pass:exportPass,columns:Number($('#export-columns').value),padding:Number($('#export-padding').value),client,includePreview:true,onProgress:message=>{if(exportCancelled)throw new Error('Export cancelled');$('#export-feedback').textContent=message;}});if(exportCancelled)return;const zip=await zipBlob(output.entries);if(exportCancelled)return;downloadBlob(zip,output.filename);showExportedSheet(output.preview,output.filename);$('#export-feedback').textContent=`${snapshot.name}: downloaded ${output.summary.pngCount} PNGs with metadata.${output.summary.clippedFrames?' Warning: '+output.summary.clippedFrames+' pass-frames touch canvas edges.':''}`;}
    toast('Export downloaded.');
  }catch(error){$('#export-feedback').textContent=exportCancelled?'Export cancelled. No archive was downloaded.':error.message;if(!exportCancelled)toast(`Export failed: ${error.message}`,true);}
  finally{client.dispose();exportClient=null;exportBusy=false;$$('.export-buttons button').forEach(button=>button.disabled=false);$('#export-cancel').hidden=true;if(exportCancelled)$('#export-feedback').textContent='Export cancelled. No archive was downloaded.';setPlaying(resume);needRender=true;}
}

// Bind the real workspace controls.
$('#preset-count').textContent=PRESETS.length;
for(const preset of PRESETS)$('#composition-preset').add(new Option(preset.name,preset.id));$('#composition-preset').value=PRESETS[1]?.id??PRESETS[0].id;
$('#composition-add-preset').addEventListener('click',()=>addCompositionProject(createProject($('#composition-preset').value)));$('#composition-add-file').addEventListener('click',()=>{compositionReplaceId=null;$('#composition-file').click();});$('#composition-file').addEventListener('change',()=>importCompositionFile($('#composition-file').files[0]));
for(const filter of ['All','Electric','Fire','Magic','Ice']){const button=document.createElement('button');button.textContent=filter;button.dataset.filter=filter;button.className=filter==='All'?'active':'';button.addEventListener('click',()=>{$$('#preset-filters button').forEach(b=>b.classList.toggle('active',b===button));drawLibrary();});$('#preset-filters').append(button);}
$('#preset-search').addEventListener('input',drawLibrary);
$('#play-pause').addEventListener('click',()=>{if(renderFailed){clearError();needRender=true;}if(tab==='arena'){eventPaused=!eventPaused;updateEventUI();return;}if(time>=project.duration)setTime(0);setPlaying(!playing);});
$('#restart').addEventListener('click',()=>{setTime(previewRange.start);clearError();if(tab==='arena')resetEventTest();});
$('#step-frame').addEventListener('click',()=>{if(tab==='arena'){eventPaused=true;eventPreview.advance(1/project.fps);updateEventUI();renderEventPreview();drawArena();return;}seekTimeline(previewTime()+1/project.fps);});
$('#loop-toggle').addEventListener('click',()=>{loopPreview=!loopPreview;$('#loop-toggle').classList.toggle('active',loopPreview);$('#loop-toggle').setAttribute('aria-pressed',loopPreview);toast(loopPreview?'Preview loop on. Export loop is unchanged.':'Preview loop off.');});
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
$('#open-layer-animation').addEventListener('click',()=>showTab('animation'));
$('#layer-order-up').addEventListener('click',()=>reorderLayer(-1));$('#layer-order-down').addEventListener('click',()=>reorderLayer(1));
for(const key of ['x','y','angle','scale','timeOffset','timeScale'])$(`#layer-${key}`).addEventListener('change',()=>{const value=Number($(`#layer-${key}`).value),max=key==='scale'?3:key==='timeScale'?4:key==='timeOffset'?30:key==='angle'?36000:2048,min=['scale','timeScale'].includes(key)?.1:-max;if(!Number.isFinite(value)||value<min||value>max){toast(`Enter a value from ${min} to ${max}.`,true);updateLayerInspector();return;}layerChange({[key]:value},'transform-'+selectedLayer+'-'+key);});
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
for(const key of ['start','end'])$(`#layer-${key}`).addEventListener('change',()=>{const value=+$(`#layer-${key}`).value,other=+$(`#layer-${key==='start'?'end':'start'}`).value;if(!Number.isFinite(value)||value<0||value>project.duration||(key==='start'?value>=other:value<=other)){toast('Layer in must be before out, within the project duration.',true);updateLayerInspector();return;}layerChange({[key]:value});});
$('#project-name').addEventListener('change',()=>{project.name=$('#project-name').value.trim()||'Untitled effect';$('#effect-name').textContent=project.name;markChanged();});
$('#source-code').addEventListener('input',()=>{revision++;needRender=true;sourceDirty=$('#source-code').value!==project.source;$('#code-state').textContent=sourceDirty?'Unapplied changes':'Saved source';updateCodeLines();});
$('#source-code').addEventListener('scroll',()=>$('#line-numbers').scrollTop=$('#source-code').scrollTop);
$('#source-code').addEventListener('keydown',event=>{if(event.target.readOnly)return;if(event.key==='Tab'){event.preventDefault();const input=event.target,start=input.selectionStart,end=input.selectionEnd;input.setRangeText('  ',start,end,'end');input.dispatchEvent(new Event('input'));}if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();applySource();}});
$('#apply-code').addEventListener('click',applySource);
$('#reset-code').addEventListener('click',async()=>{if(await confirmAction('Reset the source?','Your code editor will be restored to the current preset. Click Apply code to use it.','Reset source')){setSource(PRESETS.find(p=>p.id===selectedPreset)?.source??project.source);sourceDirty=$('#source-code').value!==project.source;$('#code-state').textContent=sourceDirty?'Unapplied changes':'Saved source';}});
$('#undo-project').addEventListener('click',()=>travelHistory('undo'));$('#redo-project').addEventListener('click',()=>travelHistory('redo'));
$('#reset-layer-timing').addEventListener('click',()=>{if(!selectedLayer)return;const config={...project.layers[selectedLayer]};delete config.start;delete config.end;delete config.timeOffset;delete config.timeScale;if(config.tracks){delete config.tracks.timeOffset;delete config.tracks.timeScale;if(!Object.keys(config.tracks).length)delete config.tracks;}project.layers[selectedLayer]=config;markChanged();needRender=true;drawTimeline();});
document.addEventListener('pointermove',event=>{moveTimelineDrag(event);moveCanvasDrag(event);});document.addEventListener('pointerup',()=>{finishTimelineDrag();finishCanvasDrag();});document.addEventListener('pointercancel',()=>{finishTimelineDrag(true);finishCanvasDrag(true);});
$('#save-project').addEventListener('click',saveProject);$('#open-project').addEventListener('click',()=>$('#project-file').click());$('#project-file').addEventListener('change',()=>importProject($('#project-file').files[0]));
$('#export-open').addEventListener('click',()=>{showTab('export');$('#export-panel').scrollIntoView({behavior:'smooth',block:'nearest'});});
$('#export-frame').addEventListener('click',()=>runExport('frame'));$('#export-atlas').addEventListener('click',()=>runExport('atlas'));$('#export-ferrum').addEventListener('click',()=>runExport('ferrum'));$('#export-event-kit').addEventListener('click',()=>runExport('event-kit'));$('#export-cancel').addEventListener('click',()=>{exportCancelled=true;exportClient?.cancel();$('#export-feedback').textContent='Cancelling export…';});
$('#arena-shot').addEventListener('click',()=>previewEvent('shot',{seed:project.seed}));
$('#arena-move').addEventListener('click',()=>{const body=eventPreview.snapshot().pending;if(body)previewEvent('move',{x:Math.min(350,body.x+32),y:body.y});});
$('#arena-trigger').addEventListener('click',triggerHit);$('#arena-cancel').addEventListener('click',()=>previewEvent('cancel'));$('#arena-expire').addEventListener('click',()=>previewEvent('expire'));
$('#arena-script').addEventListener('click',()=>{eventPreview.runScript({seed:project.seed,duration:project.duration});eventPaused=false;updateEventUI();drawArena();});$('#arena-reset').addEventListener('click',resetEventTest);$('#arena-pause').addEventListener('change',()=>{eventPaused=$('#arena-pause').checked;updateEventUI();});
$('#export-loop').addEventListener('change',()=>{project.loop=$('#export-loop').checked;markChanged();});
document.addEventListener('keydown',event=>{if(event.target.matches('input,textarea,select')||$('dialog[open]'))return;if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();travelHistory(event.shiftKey?'redo':'undo');return;}if(event.key==='Escape'&&(timelineDrag||canvasDrag)){event.preventDefault();finishTimelineDrag(true);finishCanvasDrag(true);return;}if(event.code==='Space'){event.preventDefault();$('#play-pause').click();}if(event.key.toLowerCase()==='r')$('#restart').click();if(event.key.toLowerCase()==='h'){showTab('arena');triggerHit();}if(event.key==='ArrowRight'){event.preventDefault();$('#step-frame').click();}if(event.key==='/'){event.preventDefault();$('#preset-search').focus();}if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();saveProject();}});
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
    const trusted=await confirmAction('Restore your local workspace?','This browser has a saved project containing JavaScript. Restore it only if you trust the code previously saved here.','Trust & restore');
    if(revision!==startRevision)return;
    if(!trusted){
      $('#save-state').textContent='Saved workspace kept';
      return;
    }
    const validation=createRenderClient();
    try {
      const result=await validation.render(candidate,Math.min(.34,candidate.duration*.3),{pass});
      if(revision!==startRevision)return;
      restoringSavedCode=false;renderer.cancel();revision++;project=candidate;resetEventTest();
      selectedPreset=PRESETS.some(p=>p.id===project.id)?project.id:null;time=Math.min(.34,project.duration*.3);
      clearError();setSource(project.source);updateFields();drawResult(result);drawLibrary();
      history.reset(project);updateHistoryButtons();needRender=true;$('#save-state').textContent='Restored from this browser';
    } finally {validation.dispose();}
  } catch(error){
    toast('Saved workspace was not restored: '+error.message,true);
  }
}
startWorkspace();
// Read-only diagnostics for local automated QA. No engine or network connection is made.
Object.defineProperty(window,'vfxStudio',{value:Object.freeze({get project(){return clone(project);},get time(){return previewTime();},get playing(){return playing;},get layers(){return clone(layers);},get pass(){return pass;},get sourceDirty(){return sourceDirty;},get currentStats(){return currentResult?.stats;},get eventState(){return clone(eventPreview.snapshot());},get eventPaused(){return eventPaused;},get eventSceneStats(){return clone(eventSceneStats);},get soloLayer(){return soloLayer;},get animation(){return {property:animationEditor.property,selectedIndex:animationEditor.selectedIndex};}})});

$('#open-skill-recipe').addEventListener('click',async()=>{if(sourceDirty&&!await confirmAction('Use the last applied effect?','Skill Recipe uses your last applied source. Apply code first to include textarea edits.','Use applied source'))return;try{window.sessionStorage.setItem(STORAGE_KEY+'.recipe',JSON.stringify(project));window.location.href='./recipe.html?from=effect';}catch(error){toast('Could not save the effect for Recipe: '+error.message,true);}});
