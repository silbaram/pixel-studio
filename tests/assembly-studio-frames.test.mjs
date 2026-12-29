// The usual assembly beside the confirmed drawing, both as a layer of the Studio: 517 frames.
import test from 'node:test';
import assert from 'node:assert/strict';
import {STORED_SCHEMA,assemblyFor,effectOf,usualOf} from '../src/effects/assembly/model.js';
import {createCatalogCueProject,createDefaultCue} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';

const frames={fireball:205,rocket:197,ground:115};
// The usual assembly said in full. The Studio itself never stores it, for it is the confirmed drawing.
const spelled=stage=>{const {name,slots}=usualOf(stage);return {schema:STORED_SCHEMA,name,stage,slots};};
const differing=(x,y)=>{let n=x.w===y.w&&x.h===y.h?0:1e9;for(const p of ['color','light'])for(let i=0;i<x[p].length;i++)if(x[p][i]!==y[p][i])n++;return n;};

for(const stage of Object.keys(frames))test(stage+': put together from its modules a layer is the confirmed drawing, every frame and every cell',()=>{
  const id=effectOf(stage),cue=createDefaultCue(id,'c-1'),own=assemblyFor(id);
  assert.equal(cue.options.edition,own.edition);assert.equal(Object.hasOwn(cue.options,'assembly'),false,'nothing is stored for the confirmed drawing');
  const a=createCatalogCueProject(cue,0),b=createCatalogCueProject({...cue,options:{...cue.options,assembly:spelled(stage)}},0);
  assert.deepEqual([b.width,b.height,b.duration,b.fps,b.layers],[a.width,a.height,a.duration,a.fps,a.layers]);
  const ca=compileProject(a),cb=compileProject(b);let n=0,ink=0;
  for(;n<Math.ceil(a.duration*30-1e-9);n++){
    const x=renderProject(a,n/30+1e-6,{compiled:ca,planesOnly:true}).frame,y=renderProject(b,n/30+1e-6,{compiled:cb,planesOnly:true}).frame;
    assert.equal(differing(x,y),0,'F'+n);if(x.color.some(c=>c>>>24))ink++;
  }
  assert.equal(n,frames[stage]);assert.ok(ink>n*.8);
});
