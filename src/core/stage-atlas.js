import {atlasFrame,atlasLayout,atlasMetadata,copyPixels} from './export.js';
import {serializeGuidedDocument} from './guided-authoring.js';
import {LIMITS} from './runtime.js';
import {prepareRecipePreview} from './skill-recipe.js';
import {guidedCueWindows} from './stage-routes.js';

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
export async function buildStageAtlas({recipe,scenario,handoff},{client,signal,onProgress=()=>{}}={}){
  const doc=handoff.guidedDocument;
  const {end,times}=timeline(recipe.bindings,scenario);
  const requested=times.length;
  fitSamples(times,end,LIMITS.frames);
  const options={...recipe.preview,background:null,pass:'composite'};
  const render=client?client.renderScenario.bind(client,recipe):prepareRecipePreview(recipe);
  const {x:ox,y:oy}=scenario.events[0].event;
  let left=ox,top=oy,right=ox,bottom=oy,remaining=LIMITS.atlasPixels;
  let previousVisible=false,visible=false;
  onProgress(0,times.length);
  for(const [i,sample] of times.entries()){
    signal?.throwIfAborted();
    const result=await render(scenario.id,sample.time,options);
    onProgress(i+1,times.length);
    const box=result.stats.bounds;
    if(Boolean(box)!==previousVisible)sample.boundary=true;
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
  let count=times.length,layout=atlasLayout(rect,count);
  while(layout.limitError && count>1)layout=atlasLayout(rect,--count);
  if(layout.limitError)throw Error(layout.limitError);
  fitSamples(times,end,count);
  const {width,height,columns,padding,cellW,cellH}=layout;
  const rgba=new Uint8ClampedArray(width*height*4),frames=[];
  const pivot={x:ox-left,y:oy-top};
  const project={id:doc.id,width:rect.width,height:rect.height,source:serializeGuidedDocument(doc),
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
  const clippedFrames=times.filter(s=>s.clipped).length;
  metadata.meta.image='atlas.png';
  Object.assign(metadata.meta.vfx,{pivot,sourceProject:doc.id+'.guided.json',
    stage:{type:doc.scene?.type??'projectile',preview:recipe.preview,origin:{x:ox,y:oy},rect,
      requestedFrames:requested,clippedFrames}});
  return {width,height,rgba,metadata,stats:{frameCount:count,requestedFrames:requested,clippedFrames}};
}
