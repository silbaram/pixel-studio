// Exhaustive native-size sweep. Kept separate from the fast node tests.
import assert from 'node:assert/strict';
import {createDefaultCue,createCatalogCueProject} from '../src/core/guided-authoring.js';
import {renderProject,compileProject} from '../src/core/runtime.js';
import {iceSpikes} from '../src/core/stage-view.js';
import {applyRingPreset,ringPresets} from '../src/effects/ground-ring-presets.js';

function clearBorder({w,h,color,light}){
  const occupied=i=>(color[i]>>>24)||(light[i]&0xffffff);
  for(let x=0;x<w;x++)if(occupied(x)||occupied(w*(h-1)+x))return false;
  for(let y=0;y<h;y++)if(occupied(y*w)||occupied((y+1)*w-1))return false;
  return true;
}

for(const kind of [iceSpikes,'default','legacy',...ringPresets.map(p=>p.id)]){
  const cue=createDefaultCue(kind===iceSpikes?kind:'part-ring','sample');
  if(kind===iceSpikes)cue.options.seed=53;
  else if(kind==='legacy')delete cue.options.edition;
  else if(kind!=='default')applyRingPreset(cue,kind);
  const count=Math.ceil(30*cue.duration-1e-8);
  const views=Array.from({length:91},(_,viewElevation)=>{
    const project=createCatalogCueProject(cue,53,{viewElevation});
    return {project,compiled:compileProject(project)};
  });
  for(let n=0;n<=count;n++)for(const {project,compiled} of views){
    const {frame}=renderProject(project,n/30,{planesOnly:true,compiled});
    const where=kind+' '+project.params.viewElevation+'° F'+n;
    assert.ok(clearBorder(frame),where);
    if(n===count||kind===iceSpikes&&n===89){
      assert.ok(!frame.color.some(v=>v>>>24)&&!frame.light.some(v=>v&0xffffff),where);
    }
  }
  console.log('PASS',kind,views.length*(count+1),'frames including end');
}
