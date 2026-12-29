// Verify the default, active-clock project at one frame per ID against the measured bundle.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {partCue,partEffect,partEffectId,partProject} from '../../src/effects/material-parts/stage.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {newBundle,newMaterialLayer,createBundlePlayer} from '../../src/effects/material-parts/bundle.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';

const dir='artifacts/material-quality/';
const results=[];
for(const {id,quality,now} of JSON.parse(readFileSync(dir+'current.json'))){
  const item=getMaterial(id);
  const cue=partCue(partEffect(partEffectId(item)),'review');
  assert.deepEqual(cue.options.quality??null,quality);
  const project=partProject(cue),compiled=compileProject(project);
  const player=createBundlePlayer({...newBundle(),timing:'original',layers:[newMaterialLayer(id)]});
  const i=Math.max(item.first,Math.min(now.peak,item.last));
  const a=player.render(i);
  const b=renderProject(project,(i-item.first)/30,{compiled,planesOnly:true}).frame;
  assert.deepEqual([a.w,a.h],[b.w,b.h]);
  let color=0,light=0;
  for(let j=0;j<a.color.length;j++){
    if(a.color[j]!==b.color[j]&&(a.color[j]>>>24||b.color[j]>>>24))color++;
    if((a.light[j]&0xffffff)!==(b.light[j]&0xffffff))light++;
  }
  results.push({id,i,color,light});
  if(results.length%300===0)console.log(results.length);
}
writeFileSync(dir+'editor.json',JSON.stringify(results)+'\n');
console.log('different',results.filter(r=>r.color||r.light).length);
