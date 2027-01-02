import {compileGuidedDocument,validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {addStageSource,stageSource} from '../../src/core/stage-sources.js';
import {lastGuidedCueEnd,guidedCueWindows} from '../../src/core/stage-routes.js';
import {isLayerDocument} from '../../src/core/stage-scenes.js';
import {copyViewedCue} from '../../src/core/stage-view.js';
import {stageCutter,wideStage} from '../../src/core/stage-room.js';
import {defaultPlacement} from '../../src/core/placement.js';
import {frameSchedule} from '../../src/core/export.js';
import {bakeFrames} from '../../src/core/frame-source.js';
import {createFrame,LIMITS,SCHEMA} from '../../src/core/runtime.js';
import {applySource,applyStage,followFireball,nextId,stageOf} from './easy-model.js';
import {placesOf,relink} from './layer-links.js';

// A reusable effect can consist entirely of a missed shot, a cancellation or
// a late flight layer. Change only the library preview, never the saved cues.
export function assemblyPreview(snapshot,cues=snapshot.cues){
 const view=compileGuidedDocument(snapshot);
 const {scenario}=view;
 if(snapshot.scene||lastGuidedCueEnd(cues,scenario.events))return view;
 const release=cues.find(c=>c.enabled&&c.trigger==='end');
 const flight=cues.find(c=>c.enabled&&c.trigger==='shot'&&c.attachment==='follow'&&c.delay<30);
 const end=scenario.events.at(-1);
 if(release){
  const labels={expired:'빗나감',cancelled:'취소',broken:'파괴',completed:'완료'};
  scenario.events=scenario.events.filter(entry=>entry.event.type!=='contact');
  end.event.reason=release.reason;
  view.condition=labels[release.reason]+' 예시';
 }else if(flight){
  const duration=Math.min(30,flight.delay+1);
  const ratio=duration/end.at;
  for(const entry of scenario.events)entry.at=Math.min(duration,entry.at*ratio);
  scenario.events[0].event.lifetime=duration+.1;
  view.condition=Number(duration.toFixed(3))+'초 비행 예시';
 }else return view;
 scenario.duration=Math.max(scenario.duration,end.at,lastGuidedCueEnd(snapshot.cues,scenario.events));
 return view;
}

// Copy each source once, including links between the saved cues but never
// linking them to an existing editable source in the destination.
export function expandAssembly(doc,snapshot,{atStage}={}){
 validateGuidedDocument(snapshot);
 if(atStage&&!(isLayerDocument(snapshot)||snapshot.scene?.type==='burst'))
  throw Error('자유 레이어 또는 단발 효과만 한 사건에 묶어 추가할 수 있습니다.');
 if(!atStage&&isLayerDocument(doc))throw Error('자유 레이어에는 편집 묶음이나 한 줄로 추가하세요.');
 if(doc.cues.length+snapshot.cues.length>16)throw Error('펼치면 16줄을 넘습니다. 한 줄로 추가하거나 줄 수를 줄여 주세요.');
 if(!isLayerDocument(doc)&&snapshot.cues.some(c=>c.follow))
  throw Error('다른 레이어의 위치를 따라가는 줄이 있어 스킬에 펼칠 수 없습니다. 한 줄로 추가하거나, VFX 제작에서 위치를 고정한 뒤 다시 보관하세요.');
 const next=structuredClone(doc),sources=new Map(),groups=new Map(),names=new Map();
 const events=atStage?compileGuidedDocument(snapshot).scenario.events:null;
 const used=new Set(next.cues.map(c=>c.group?.id));
 function groupId(key){
  if(!groups.has(key)){
   let n=1;
   while(used.has('batch-'+n))n++;
   const id='batch-'+n;
   used.add(id);groups.set(key,id);
  }
  return groups.get(key);
 }
 for(const original of snapshot.cues){
  const cue=copyViewedCue(snapshot,original);
  if(next.scene)delete cue.variantLocked;
  cue.id=nextId(next,'cue');
  const source=stageSource(snapshot,original.effect);
  if(source){
   if(!sources.has(source.id))sources.set(source.id,addStageSource(next,source.document,{independent:true}).id);
   cue.effect=sources.get(source.id);
  }
  if(atStage){
   const [span,...others]=guidedCueWindows(original,events);
   if(!span||others.length)throw Error('반복 사건이나 고급 타이밍은 한 줄 합성을 사용하세요.');
   cue.delay=span.start;
   cue.group={id:groupId('whole'),name:snapshot.name,seed:original.group?.seed??snapshot.seed};
   applyStage(cue,atStage,next);
   followFireball(cue,next);
  }else{
   if(cue.group)cue.group.id=groupId(cue.group.id);
   const stage=stageOf(original,snapshot);
   if(stage!=='custom')applyStage(cue,stage,next);
  }
  next.cues.push(cue);
  names.set(original.id,cue.id);
 }
 const note=relink(next,{id:null,cues:snapshot.cues,places:placesOf(snapshot,snapshot.cues)},names);
 const added=next.cues.slice(doc.cues.length);
 if(!lastGuidedCueEnd(added,assemblyPreview(next,added).scenario.events))
  throw Error('현재 조립에서 재생할 수 있는 줄이 없습니다. 한 줄로 추가해 주세요.');
 return {document:next,cueId:added.find(c=>c.enabled).id,note};
}

function copyRect(from,to,{x,y,width,height},dx,dy){
 for(const plane of ['color','light']){
  for(let row=0;row<height;row++){
   const start=(row+y)*from.w+x;
   to[plane].set(from[plane].subarray(start,start+width),(row+dy)*to.w+dx);
  }
 }
}

// Capture transparent planes outside the working document. Every frame uses
// the same crop and origin so moving parts never drift as their bounds change.
export async function prepareAssembly(snapshot,client,onProgress=()=>{}){
 const view=assemblyPreview(snapshot),{recipe,scenario,condition}=view,cutLayers=stageCutter(snapshot,recipe),from=new Set();
 const duration=lastGuidedCueEnd(snapshot.cues,scenario.events);
 if(!duration)throw Error('재생할 수 있는 구간이 없습니다.');
 if(duration>30)throw Error('한 줄로 합칠 수 있는 길이는 최대 30초입니다.');
 const fps=Math.min(30,Math.floor(LIMITS.frames/duration));
 const {id,name,seed}=snapshot;
 const project={schema:SCHEMA,id,name,seed,duration,fps,width:8,height:8,source:'',loop:false};
 const samples=frameSchedule(project);
 const options={...recipe.preview,pass:'composite',background:null,includeFrame:true};
 const render=time=>client.renderScenario(recipe,scenario.id,time,options);
 const {x:ox,y:oy}=scenario.events[0].event;
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,clipped=false;
 // Bound the two-plane cache to the size of one RGBA atlas.
 let budget=LIMITS.atlasPixels/2;
 for(const [i,sample] of samples.entries()){
  onProgress(i+1,samples.length);
  const {state,frame,stats}=await render(sample.time);
  sample.stats=stats;
  const lost=cutLayers(state);
  sample.cut=!!lost.length;
  for(const layer of lost)from.add(layer.name);
  const box=stats.bounds;
  if(!box)continue;
  sample.box=box;
  clipped||=stats.clipped;
  left=Math.min(left,box.x);top=Math.min(top,box.y);
  right=Math.max(right,box.x+box.width);bottom=Math.max(bottom,box.y+box.height);
  if(right-left>LIMITS.dimension||bottom-top>LIMITS.dimension)
   throw Error('효과 범위가 512px를 넘습니다. 크기나 간격을 줄여 주세요.');
  if(box.width*box.height<=budget){
   sample.tile=createFrame(box.width,box.height);
   copyRect(frame,sample.tile,box,0,0);
   budget-=box.width*box.height;
  }
 }
 if(!Number.isFinite(left))throw Error('보이는 효과가 없습니다. 위치와 불투명도를 확인하세요.');
 // Whatever is missing now can never be brought back by a value of the row, so the row remembers it.
 const past=wideStage(view);
 for(const sample of samples)if(sample.stats.clipped&&!sample.cut)sample.cut=await past(client.renderScenario.bind(client),sample.time);
 const width=Math.max(8,right-left),height=Math.max(8,bottom-top);
 // When the frame budget requires a lower rate, sample the captured sequence
 // at playback time. Keep its duration and the same bounds on every retry.
 let firstVisible,focusTime,mostPixels;
 const document=await bakeFrames({...project,width,height},async(_,time)=>{
  if(time===0){firstVisible=undefined;mostPixels=0;}
  const sample=samples[Math.min(samples.length-1,Math.floor(time*fps+1e-8))];
  const frame=createFrame(width,height);
  const {box,tile}=sample;
  if(box){
   firstVisible??=time;
   const count=sample.stats.colorPixels+sample.stats.lightPixels;
   if(count>mostPixels){mostPixels=count;focusTime=time;}
   const source=tile??(await render(sample.time)).frame;
   copyRect(source,frame,tile?{...box,x:0,y:0}:box,box.x-left,box.y-top);
  }
  return {frame,stats:sample.stats,lost:sample.cut?[...from]:undefined};
 },onProgress);
 return {document,pivotX:ox-left-width/2,pivotY:oy-top-height/2,firstVisible,focusTime,clipped,condition};
}

export function applyAssembly(doc,prepared,mode){
 const result=applySource(doc,prepared.document,mode);
 const cue=result.document.cues.find(c=>c.id===result.cueId);
 const placement=cue.placement??defaultPlacement;
 // Respect a custom pivot on replacement. Never accumulate the crop offset
 // when replacing a cue with the same saved effect a second time.
 if(!placement.pivotX&&!placement.pivotY)
  cue.placement={...placement,pivotX:prepared.pivotX,pivotY:prepared.pivotY};
 validateGuidedDocument(result.document);
 return result;
}
