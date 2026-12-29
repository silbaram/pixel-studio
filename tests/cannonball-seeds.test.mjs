// The complete cannon shot as it is added from now on, at the seeds that lost the most, against the frame it had
// before: what was cut off is back, and nothing else has another place, colour or time.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createCatalogCueProject} from '../src/core/guided-authoring.js';
import {buildAtlas} from '../src/core/export.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {setMargin} from '../src/effects/material-parts/margin.js';
import {effects,room,shotCue} from '../tools/shot-dirt/drawings.js';

const {length,edition}=effects.shot,copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
function drawing(seed,version,margin){
  const cue=shotCue('shot','whole',seed);
  setMargin(cue.options,margin);
  if(version)cue.options.edition=version;
  const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
  return {project,x:project.width/2,y:project.height/2,read:n=>copy(renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame)};
}

// Frames that were cut, the first and last of them. Seed 4 is the default and the control.
for(const [version,name,seeds] of [
  [undefined,'the original drawing',{17:[47,39,85],57:[49,24,72],74:[45,39,83],1322:[57,24,80],4:[0]}],
  [edition,'the rolling gun smoke',{17:[0],57:[0],74:[33,58,90],1322:[0],4:[0]}]
])test(name+' is whole at every seed, and stays where and when it was',()=>{
  for(const [seed,[frames,first,last]] of Object.entries(seeds)){
    const native=drawing(Number(seed),version),full=drawing(Number(seed),version,'full'),cut=[];
    assert.deepEqual([native,full].map(({project:p})=>[p.width,p.height,p.duration,p.fps]),[[320,204,3.8,30],[320,300,3.8,30]]);
    for(let n=0;n<length;n++){
      const p=native.read(n),q=full.read(n),{outside,differ}=room(native,p,full,q);
      assert.equal(differ,0,seed+' F'+n);
      if(outside)cut.push(n);
      for(const plane of [q.color,q.light])
        assert.ok(!plane.subarray(0,q.w).some(Boolean)&&!plane.subarray(q.w*(q.h-1)).some(Boolean),seed+' F'+n);
    }
    assert.deepEqual([cut.length,cut[0],cut.at(-1)],[frames,first,last],seed);
  }
});

test('the attachment point of both sheets is the same place of the picture',()=>{
  const [a,b]=[undefined,'full'].map(margin=>buildAtlas({...drawing(17,undefined,margin).project,sheet:{maxSize:4096}}));
  assert.deepEqual([a.width,a.height,b.width,b.height],[2592,3120,3888,3040]);
  assert.deepEqual([a.metadata.meta.vfx.pivot,b.metadata.meta.vfx.pivot],[{x:160,y:102},{x:160,y:150}]);
  assert.deepEqual(a.metadata.frames.map(f=>f.duration),b.metadata.frames.map(f=>f.duration));
  assert.deepEqual([a.metadata.frames.length,b.stats.clippedFrames],[114,0]);
});
