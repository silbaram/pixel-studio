import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readCompositeArchive,readEditableArchive,readEditableSource} from '../studio/export/editable-source.js';
import {buildStagePackage} from '../studio/export/stage-package.js';
import {buildSkeletonReadyPackage} from '../studio/export/skeleton-ready.js';
import {buildParticleReadyPackage} from '../studio/export/particle-ready.js';
import {parseGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {readParticleFile} from '../studio/particles/particles-import.js';
import {decodePNG} from './png-fixture.mjs';

async function fixture(name) {
  const data=await readFile(new URL('./fixtures/v0.14/'+name+'.zip',import.meta.url));
  return new File([data],name+'.zip');
}

// Readers may materialize new default fields. Every authored value and array order must survive.
function checkAuthored(previous,current) {
  if (Array.isArray(previous)) assert.equal(current.length,previous.length);
  if (previous && typeof previous==='object') {
    for (const [key,value] of Object.entries(previous)) checkAuthored(value,current[key]);
  } else assert.deepEqual(current,previous);
}
async function json(file,suffix) {
  return JSON.parse((await readEditableArchive(file,{suffixes:[suffix]})).text);
}
test('v0.14 mixed stage keeps authored sources, trigger order, timing and scenario on re-export',async()=>{
  const old=await fixture('stage');
  const doc=parseGuidedDocument(await readEditableSource(old,'.guided.json'));
  const next=new File([await buildStagePackage(doc)],'reopened.zip');
  checkAuthored(await json(old,'.guided.json'),await json(next,'.guided.json'));
  const before=await json(old,'.skill.json'),after=await json(next,'.skill.json');
  assert.deepEqual(after.bindings,before.bindings);
  assert.deepEqual(after.scenarios,before.scenarios);
  const previous=prepareRecipePreview(before),current=prepareRecipePreview(after);
  const scenario=before.scenarios[0].id;
  const {preview}=await json(old,'.handoff.json');
  assert.deepEqual((await json(next,'.handoff.json')).preview,preview);
  for(const t of [.25,.625,1.45]){
    const expected=previous(scenario,t,preview);
    assert.ok(expected.stats.bounds,'expected visible stage cue at '+t);
    assert.deepEqual(current(scenario,t,preview).rgba,expected.rgba);
  }
});

for(const kind of ['particle','skeleton']){
  test('v0.14 '+kind+' game ZIP preserves authored data and every displayed pixel',async()=>{
    const old=await fixture(kind);
    const suffix=kind==='particle'?'.particles.json':'.skeleton.json';
    const result=kind==='particle' ? await buildParticleReadyPackage(await readParticleFile(old)) :
      await buildSkeletonReadyPackage(await json(old,suffix));
    const next=new File([result.blob],'new.zip');
    checkAuthored(await json(old,suffix),await json(next,suffix));
    const [before,after]=await Promise.all([old,next].map(readCompositeArchive));
    const [a,b]=await Promise.all([before,after].map(async sheet=>decodePNG(Buffer.from(await sheet.png.arrayBuffer()))));
    assert.equal(after.atlas.frames.length,before.atlas.frames.length);
    for(const [i,frame] of before.atlas.frames.entries()){
      const other=after.atlas.frames[i];
      assert.deepEqual(other.pivot,frame.pivot);
      assert.equal(other.duration,frame.duration);
      assert.deepEqual(other.sourceSize,frame.sourceSize);
      assert.deepEqual([other.frame.w,other.frame.h],[frame.frame.w,frame.frame.h]);
      for(let y=0;y<frame.frame.h;y++){
        const source=4*((frame.frame.y+y)*a.width+frame.frame.x);
        const dest=4*((other.frame.y+y)*b.width+other.frame.x);
        const length=frame.frame.w*4;
        assert.ok(a.rgba.subarray(source,source+length).equals(b.rgba.subarray(dest,dest+length)),kind+' frame '+i+' row '+y);
      }
    }
  });
}
