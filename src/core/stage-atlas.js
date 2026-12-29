import {atlasFrame,atlasLayout,atlasMetadata,copyPixels,omittedAt,sheetPixels} from './export.js';
import {serializeGuidedDocument} from './guided-authoring.js';
import {LIMITS} from './runtime.js';
import {prepareRecipePreview} from './skill-recipe.js';
import {ASSEMBLY_FRAMES,layoutReport} from './sheet-size.js';
import {fitsSheet,keptFrames,keyMoments,largestScale,needsAnswer,scaledWork} from './sheet-fit.js';
import {guidedCueWindows} from './stage-routes.js';
import {stageCutter,wideStage} from './stage-room.js';
import {cutStart} from '../effects/assembly/model.js';

const fps=30;

// Start a sampling run at each cue boundary. Keep a single transparent frame
// for each gap, including any wait before the first event.
function timeline(bindings,scenario){
  // Compiled bindings contain only enabled cues. Engine exports can sample
  // one complete loop without changing the original effect's source duration.
  const windows=bindings.flatMap(c=>[...guidedCueWindows(c,scenario.events)]).filter(w=>w.end>w.start);
  if(!windows.length)throw Error('재생할 수 있는 구간 효과를 하나 이상 켜 주세요.');
  const cuts=[0,...windows.flatMap(w=>[w.start,w.end])].sort((a,b)=>a-b);
  const end=cuts.at(-1), samples=[];
  for(const t of cuts){
    if(end-t<.001 || samples.length && t-samples.at(-1).time<.001)continue;
    samples.push({time:t,boundary:true});
  }
  const times=[];
  for(const [i,sample] of samples.entries()){
    const start=sample.time,stop=samples[i+1]?.time??end;
    times.push(sample);
    if(!windows.some(w=>w.start<stop && w.end>start))continue;
    for(let j=1;start+j/fps<=stop-.001;j++)times.push({time:start+j/fps});
  }
  return {end,times};
}

// Drop the least separated interior samples first, keeping exact event times
// and the first visible frame after a pause. Durations come from retained times.
function fitSamples(times,end,max){
  while(times.length>max){
    let drop=-1,span=Infinity;
    for(let i=1;i<times.length;i++){
      if(times[i].boundary)continue;
      const gap=(times[i+1]?.time??end)-times[i-1].time;
      if(gap<span){span=gap;drop=i;}
    }
    if(drop===-1)throw Error('한 시트에 담을 수 있는 구간 수를 넘었습니다. 반복 횟수나 효과 범위를 줄여 주세요.');
    times.splice(drop,1);
  }
}

// A work with an assembly, or with a layer whose sheet somebody is asked about, loses frames evenly instead, and never the launch, the hit or the last picture of it. `firm` and `soft` are
// marked on the samples, for they are the pictures of a module and not of the whole work.
function thinSamples(times,room){
  const numbers=key=>times.flatMap((s,n)=>s[key]?[n]:[]),keep=keptFrames(times.length,room,numbers('firm').concat(numbers('boundary')),numbers('soft'));
  if(!keep)throw Error('한 시트에 담을 수 있는 구간 수를 넘었습니다. 반복 횟수나 효과 범위를 줄여 주세요.');
  times.splice(0,times.length,...keep.map(n=>times[n]));
}
function markMoments(times,bindings,cues,scenario){
  for(const cue of cues){
    const binding=bindings.find(b=>b.id===cue.id),frames=Math.ceil(cue.duration*fps-1e-7),moments=keyMoments(cue,cue.options.seed,frames);
    const period=binding.cycle??(binding.untilEnd?binding.duration:null);
    for(const {start,end} of guidedCueWindows(binding,scenario.events))for(let round=0;round===0||period&&start+round*period<end;round++)
      for(const kind of ['firm','soft'])for(const n of moments[kind]){
        const at=start+(period??0)*round+n/fps*(period??cue.duration)/cue.duration;
        const sample=at<end-.001&&times.find(s=>s.time>=at-1e-6);
        if(sample)sample[kind]=true;
      }
  }
}

function crop({rgba,width},box){
  const data=new Uint8ClampedArray(box.width*box.height*4);
  for(let y=0;y<box.height;y++){
    const from=((box.y+y)*width+box.x)*4;
    data.set(rgba.subarray(from,from+box.width*4),y*box.width*4);
  }
  return data;
}

// Accept the snapshot returned by compileGuidedDocument so the sheet and
// editable ZIP use one recipe. Browsers supply a worker client and offline
// tools use the same renderer directly. No editor overlays or background.
// onLayout gets the final size before the sheet is allocated. It may abort the signal to stop there.
export async function buildStageAtlas({recipe,scenario,handoff},{client,signal,onProgress=()=>{},onLayout=()=>{}}={}){
  const doc=handoff.guidedDocument,on=doc.cues.filter(c=>c.enabled),built=on.filter(c=>c.options.assembly),asked=on.filter(needsAnswer);
  const {end,times}=timeline(recipe.bindings,scenario);
  const requested=times.length,planned=asked.length?times.map(s=>s.time):null;
  // Every frame of a long assembly is drawn. How many fit is a question of the area alone, once the size of the picture is known.
  const most=built.length?ASSEMBLY_FRAMES:LIMITS.frames,fit=count=>asked.length?thinSamples(times,count):fitSamples(times,end,count);
  let marked=false;const mark=()=>{if(asked.length&&!marked){marked=true;markMoments(times,recipe.bindings,asked,scenario);}};
  if(requested>most)mark();
  fit(most);
  const options={...recipe.preview,background:null,pass:'composite'};
  const render=client?client.renderScenario.bind(client,recipe):prepareRecipePreview(recipe);
  const {x:ox,y:oy}=scenario.events[0].event,cutLayers=stageCutter(doc,recipe);
  let left=ox,top=oy,right=ox,bottom=oy,remaining=LIMITS.atlasPixels;
  let previousVisible=false,visible=false;
  onProgress(0,times.length);
  for(const [i,sample] of times.entries()){
    signal?.throwIfAborted();
    const result=await render(scenario.id,sample.time,options);
    onProgress(i+1,times.length);
    const box=result.stats.bounds;
    sample.cut=cutLayers(result.state).length>0;
    if(Boolean(box)!==previousVisible)sample.boundary=true;
    if(asked.length&&previousVisible&&!box)times[i-1].firm=true;
    previousVisible=Boolean(box);
    if(!box)continue;
    visible=true;
    left=Math.min(left,box.x);top=Math.min(top,box.y);
    right=Math.max(right,box.x+box.width);bottom=Math.max(bottom,box.y+box.height);
    sample.box=box;
    sample.clipped=result.stats.clipped;
    // Cache only contributing pixels, bounded by one sheet. Large scenes
    // can re-render any uncached frames that survive the packing budget.
    if(remaining>=box.width*box.height){
      sample.pixels=crop(result,box);
      remaining-=box.width*box.height;
    }
  }
  signal?.throwIfAborted();
  if(!visible)throw Error('화면에 보이는 픽셀이 없습니다. 위치와 불투명도, 재생 구간을 확인하세요.');
  const rect={x:left,y:top,width:right-left,height:bottom-top};
  const sheet=doc.sheet,pixels=sheetPixels(doc.cues.some(c=>c.enabled&&c.effect.startsWith('pixelfx-moves-')));
  let count=times.length,layout=atlasLayout(rect,count,{sheet,pixels});
  while(layout.limitError && count>1)layout=atlasLayout(rect,--count,{sheet,pixels});
  if(layout.limitError)throw Error(layout.limitError);
  const report={...layoutReport(layout,count),frameCount:count,requestedFrames:requested};
  if(asked.length){
    report.whole=count===requested&&fitsSheet(layout,sheet);report.durationMs=end*1000;
    // Two pixels more than the picture measures at that scale: its edges fall between other pixels when it is drawn anew.
    if(!report.whole&&requested<=most)report.scaled=largestScale(scale=>{
      if(!scaledWork(doc,scale))return null;
      const small=atlasLayout({width:Math.ceil(rect.width*scale)+2,height:Math.ceil(rect.height*scale)+2},requested,{sheet,pixels});
      return {...small,fits:fitsSheet(small,sheet)};
    });
  }
  await onLayout(report);
  signal?.throwIfAborted();
  if(count<times.length||requested>LIMITS.frames)mark();
  fit(count);
  // A picture that touches the border of the stage is asked once more whether anything stands past it.
  const touching=times.filter(s=>s.clipped&&!s.cut);
  if(touching.length){
    let wide;
    const past=wideStage({recipe,scenario}),draw=client?client.renderScenario.bind(client):(recipe,...rest)=>(wide??=prepareRecipePreview(recipe))(...rest);
    for(const sample of touching){signal?.throwIfAborted();sample.cut=await past(draw,sample.time);}
  }
  const {width,height,columns,padding,cellW,cellH}=layout;
  const rgba=new Uint8ClampedArray(width*height*4),frames=[];
  const pivot={x:ox-left,y:oy-top};
  // Where the nodes stand in the editor is nothing that is drawn: the same picture has the same fingerprint.
  const {board,...work}=doc,project={id:doc.id,width:rect.width,height:rect.height,source:serializeGuidedDocument(work),
    duration:end,seed:doc.seed,fps};
  const frame=new Uint8ClampedArray(rect.width*rect.height*4);
  for(const [i,{time,box,pixels}] of times.entries()){
    signal?.throwIfAborted();
    const x=(i%columns)*cellW+padding,y=Math.floor(i/columns)*cellH+padding;
    const duration=((times[i+1]?.time??end)-time)*1000;
    frames.push(atlasFrame(project,i,x,y,duration,{x:pivot.x/rect.width,y:pivot.y/rect.height}));
    if(!box)continue;
    const data=pixels??crop(await render(scenario.id,time,options),box);
    // Cells start transparent. Only edge-touching pixels need extruded padding.
    if(!padding||box.x>left&&box.y>top&&box.x+box.width<right&&box.y+box.height<bottom){
      copyPixels(data,box.width,box.height,rgba,width,x+box.x-left,y+box.y-top);
      continue;
    }
    frame.fill(0);
    copyPixels(data,box.width,box.height,frame,rect.width,box.x-left,box.y-top);
    copyPixels(frame,rect.width,rect.height,rgba,width,x,y,padding);
  }
  const metadata=atlasMetadata(project,frames,layout);
  // `clippedFrames` touch the border of the stage, which is no loss by itself. `cutFrames` miss something, and are named only if there are any.
  const clippedFrames=times.filter(s=>s.clipped).length,cutFrames=times.filter(s=>s.cut).length;
  metadata.meta.image='atlas.png';
  Object.assign(metadata.meta.vfx,{pivot,sourceProject:doc.id+'.guided.json',
    stage:{type:doc.scene?.type??'projectile',preview:recipe.preview,origin:{x:ox,y:oy},rect,
      requestedFrames:requested,clippedFrames}},cutFrames&&{cutFrames});
  // Modules that were moved before the first frame lose their beginning. The file says which and how much.
  const cut=doc.cues.filter(c=>c.enabled&&c.options.assembly).flatMap(c=>(cutStart(c.options.assembly)?.slots??[]).map(s=>({cue:c.id,...s})));
  if(cut.length)metadata.meta.vfx.stage.beforeFirstFrame=cut;
  if(count<requested&&planned){
    const kept=new Set(times.map(s=>s.time));
    metadata.meta.vfx.omittedAtMs=omittedAt(planned,new Set(planned.flatMap((t,n)=>kept.has(t)?[n]:[])));
  }
  if(asked.length&&(count<requested||count>LIMITS.frames))metadata.meta.vfx.keyFrames=times.flatMap((s,n)=>s.firm?[n]:[]);
  return {width,height,rgba,metadata,stats:{frameCount:count,requestedFrames:requested,clippedFrames,cutFrames}};
}
