// Diagnostic only. No baselines are overwritten and timings are not test thresholds.
import {performance} from 'node:perf_hooks';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {buildAtlas} from '../../src/core/export.js';
import {createCatalogCueProject,createGuidedCue} from '../../src/core/guided-authoring.js';
import {encodePNG} from '../png.mjs';
import {materials,elements,variants,studyProject,studyProfile,frames,fps} from './project.js';

function medianMs(run,count){
  run();
  const times=[];
  for(let i=0;i<count;i++){
    const t=performance.now();
    run();
    times.push(performance.now()-t);
  }
  return times.sort((a,b)=>a-b)[Math.floor(count/2)];
}

function measure(project,roleBytes){
  const compiled=compileProject(project);
  const draw=medianMs(()=>{
    for(let i=0;i<frames;i++)renderProject(project,i/fps,{compiled,planesOnly:true});
  },7);
  let png;
  const output=medianMs(()=>{
    const atlas=buildAtlas(project,{pass:'composite'});
    if(atlas.stats.frameCount!==frames||atlas.stats.clippedFrames)throw Error('Check export '+project.id);
    png=encodePNG(atlas.width,atlas.height,atlas.rgba);
  },3);
  return {
    'ms/frame':+(draw/frames).toFixed(3),
    'role bytes':roleBytes,
    'JSON bytes':Buffer.byteLength(JSON.stringify(project)),
    'PNG bytes':png.length,
    'atlas+PNG ms':+output.toFixed(1)
  };
}

const {width,height,duration}=studyProject('body','fire');
const rows={};
for(const material of materials){
  // Give the existing default the same output area and schedule for context.
  // Its art and options differ, so this is not a measurement of map overhead.
  const cue=createGuidedCue('part-'+material);
  const ref=createCatalogCueProject(cue,5);
  rows[cue.effect+'/'+cue.options.style]=measure({...ref,width,height,duration,fps},0);
  for(const element of elements)for(const variant of variants){
    const project=studyProject(material,element,variant);
    const {region:r}=studyProfile(material,element,variant);
    rows[[material,element,variant].join('/')]=measure(project,2*r.width*r.height/r.step**2);
  }
}
console.log(process.version,process.platform,process.arch,width+'x'+height,frames+' frames',fps+' fps');
console.table(rows);
