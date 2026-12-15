import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGuidedCue,compileGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {verifiedRings} from '../src/effects/ground-ring-presets.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {getMaterial} from '../src/effects/material-parts/catalog.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {convertPart} from '../studio/easy/material-conversion.js';

assert.ok(global.gc,'Use node --expose-gc');
const original=createLayerDocument();
original.id='conversion-check';
original.cues=Array.from({length:16},(_,i)=>{
  const profile=verifiedRings[i%verifiedRings.length];
  const cue=createGuidedCue(partEffectId(getMaterial(profile.reference)),'layer-'+i);
  cue.offsetX=(i%4)*64-96;
  cue.offsetY=Math.floor(i/4)*34-51;
  cue.delay=(i%4)/30;
  return cue;
});
const converted=original.cues.reduce((doc,c)=>convertPart(doc,c.id),original);
function run(work){
  global.gc();
  const {recipe,scenario}=compileGuidedDocument(work);
  const render=prepareRecipePreview(recipe),hash=createHash('sha256');
  let ms=0,buffer=0,heap=0;
  for(let i=0;i<26;i++){
    const start=performance.now();
    const {frame}=render(scenario.id,i/30,{...recipe.preview,includeFrame:true,planesOnly:true});
    ms+=performance.now()-start;
    const mem=process.memoryUsage();
    heap=Math.max(heap,mem.heapUsed);
    buffer=Math.max(buffer,mem.arrayBuffers);
    hash.update(frame.color).update(frame.light);
  }
  return {ms:Math.round(ms*10)/10,heapKiB:Math.round(heap/1024),buffersKiB:Math.round(buffer/1024),
    bytes:Buffer.byteLength(serializeGuidedDocument(work)),hash:hash.digest('hex')};
}
const runs={original:[],converted:[]};
for(let i=0;i<6;i++){
  const pair=[['original',original],['converted',converted]];
  for(const [key,work] of (i%2?pair.reverse():pair))runs[key].push(run(work));
}
assert.equal(new Set(Object.values(runs).flat().map(row=>row.hash)).size,1);
const median=rows=>Object.fromEntries(['ms','heapKiB','buffersKiB','bytes'].map(k=>
  [k,rows.slice(1).map(r=>r[k]).sort((a,b)=>a-b)[2]]));
console.log(JSON.stringify({node:process.version,platform:process.platform,frames:26,
  original:median(runs.original),converted:median(runs.converted),runs},null,2));
