import {compileProject,renderProject} from '../src/core/runtime.js';
import {particleDepthLayers} from '../src/effects/particle-lab.js';
import {frameSchedule} from '../src/core/export.js';

// Walk the same frame starts the atlas exporter uses. Between starts, a game
// displays the previous sprite. After the clip's first play, the sprite clears.
function frameReader(project,width,height,sheets) {
  const schedule=frameSchedule(project), compiled=compileProject(project);
  const empty=new Uint32Array(width*height), cleared=sheets.map(()=>empty);
  const depth=project.particleLab?.splitDepth && particleDepthLayers(project.particleLab);
  let index=-1, frames=cleared;
  function render(time,sheet) {
    if(sheet!=='composite' && !depth) return empty;
    const disabledLayers=sheet==='back' ? depth.front : sheet==='front' ? depth.back : undefined;
    const {rgba}=renderProject(project,time,{compiled,disabledLayers});
    const pixels=new Uint32Array(rgba.buffer,rgba.byteOffset,rgba.length/4);
    if(project.width===width && project.height===height) return pixels;
    const aligned=new Uint32Array(width*height);
    const x=Math.floor((width-project.width)/2), y=Math.floor((height-project.height)/2);
    for(let row=0; row<project.height; row++)
      aligned.set(pixels.subarray(row*project.width,(row+1)*project.width),(y+row)*width+x);
    return aligned;
  }
  function at(time) {
    if (time>=project.duration) return cleared;
    if (index>=0 && (index+1===schedule.length || time<schedule[index+1].time)) return frames;
    while (index+1<schedule.length && schedule[index+1].time<=time) index++;
    frames=sheets.map(sheet=>render(schedule[index].time,sheet));
    return frames;
  }
  return {schedule,at};
}

export function scanComparison(before,after) {
  const width=Math.max(before.width,after.width), height=Math.max(before.height,after.height);
  const split=[before,after].some(project=>project.particleLab?.splitDepth);
  const sheets=split ? ['composite','back','front'] : ['composite'];
  const changedSheets=new Set(), touched=split ? new Uint8Array(width*height) : null;
  const readers=[before,after].map(project=>frameReader(project,width,height,sheets));
  const starts=new Set(readers.flatMap(reader=>reader.schedule.map(frame=>frame.time)));
  if(before.duration!==after.duration) starts.add(Math.min(before.duration,after.duration));
  const times=[...starts].sort((a,b)=>a-b);
  const count=Math.min(8,times.length), representatives=new Array(count);
  let start, previous, beforeFirst, first, peak, afterLast, changedFrameCount=0;
  for(const [index,time] of times.entries()) {
    const [beforeFrames,afterFrames]=readers.map(reader=>reader.at(time));
    const pixels=[];
    let changedPixels=0;
    touched?.fill(0);
    for(const [n,sheet] of sheets.entries()) {
      const a=beforeFrames[n], b=afterFrames[n];
      pixels.push(a,b);
      let changed=false;
      for(let i=0;i<a.length;i++) {
        if(a[i]===b[i]) continue;
        changed=true;
        if(!touched || !touched[i]) changedPixels++;
        if(touched) touched[i]=1;
      }
      if(changed) changedSheets.add(sheet);
    }
    const sample={time,changedPixels,pixels};
    // Keep one representative per timeline section. Prefer the strongest edit,
    // then the frame closest to the usual evenly spaced preview timestamp.
    const section=Math.round(index*(count-1)/Math.max(1,times.length-1));
    const center=Math.round(section*(times.length-1)/Math.max(1,count-1));
    const distance=Math.abs(index-center), prior=representatives[section];
    if(!prior || changedPixels>prior.sample.changedPixels ||
        (changedPixels===prior.sample.changedPixels && distance<prior.distance))
      representatives[section]={sample,distance};
    if(index===0) start=sample;
    if(changedPixels) {
      if(!first) {first=sample;beforeFirst=previous;}
      if(!peak || changedPixels>peak.changedPixels) peak=sample;
      afterLast=undefined;
      changedFrameCount++;
    } else if(previous?.changedPixels) afterLast=sample;
    previous=sample;
  }
  const summary={
    beforeFrameCount:readers[0].schedule.length,afterFrameCount:readers[1].schedule.length,
    comparedFrameCount:times.length,changedFrameCount,
    firstChangeSeconds:first?.time??null,peakChangeSeconds:peak?.time??null,
    peakChangedPixels:peak?.changedPixels??0,
    ...(split && {changedSheets:sheets.filter(sheet=>changedSheets.has(sheet))})
  };
  const overview=representatives.map(entry=>entry.sample);
  let samples=overview;
  if(first && times.length>count) {
    const selected=new Set([start,beforeFirst,first,peak,afterLast??previous].filter(Boolean));
    for(const sample of overview.sort((a,b)=>b.changedPixels-a.changedPixels)) {
      if(selected.size===count) break;
      selected.add(sample);
    }
    samples=[...selected].sort((a,b)=>a.time-b.time);
  }
  return {samples,width,height,summary,sheets};
}
