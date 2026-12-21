// Reference crop for the stage 3 art review. Keep the reviewed images in
// docs separate so a renderer change cannot silently move the goalposts.
import {mkdir,writeFile} from 'node:fs/promises';
import {createEasyDocument} from '../studio/easy/easy-model.js';
import {composeMaterials,materialRows} from '../studio/easy/material-model.js';
import {compileGuidedDocument} from '../src/core/guided-authoring.js';
import {sampleScenario,renderRecipeScene} from '../src/core/skill-recipe.js';
import {encodePNG} from './png.mjs';

const initial=createEasyDocument();
const mode={type:'new',id:'fire-study',name:'태양 불꽃'};
const rows=materialRows(initial,mode,0);
const {document:doc}=composeMaterials(initial,mode,rows);
doc.seed=5;
const {recipe,scenario}=compileGuidedDocument(doc);
const contact=scenario.events.find(({event})=>event.type==='contact').at;
const times=[2/30,18/30,contact+2/30,contact+17/30];
const backgrounds=['#101721','#dde2eb'];
const width=176,height=144,stride=width*times.length;
const pixels=new Uint8Array(stride*height*backgrounds.length*4);
for(const [index,time] of times.entries()){
  const state=sampleScenario(recipe,scenario,time);
  const point=time<contact?state.bodies[0]:state.impacts[0];
  if(!point||state.rejected.length)throw Error('Invalid preview at '+time);
  const left=Math.round(point.x)-width/2,top=Math.round(point.y)-height/2;
  for(const [row,background] of backgrounds.entries()){
    const frame=renderRecipeScene(state,recipe,{...recipe.preview,background});
    const b=frame.stats.bounds;
    if(!b||frame.stats.clipped||b.x<left||b.y<top||b.x+b.width>left+width||b.y+b.height>top+height)
      throw Error('Reference crop misses pixels at '+time);
    for(let y=0;y<height;y++){
      const start=((top+y)*frame.width+left)*4;
      pixels.set(frame.rgba.subarray(start,start+width*4),((row*height+y)*stride+index*width)*4);
    }
  }
}
const end=sampleScenario(recipe,scenario,scenario.duration);
if(renderRecipeScene(end,recipe,recipe.preview).stats.bounds)throw Error('Unexpected residue at end');
const out=new URL('../artifacts/design-system/',import.meta.url);
await mkdir(out,{recursive:true});
await writeFile(new URL('fireball.png',out),encodePNG(stride,height*backgrounds.length,pixels));
console.log('Fireball · 4 frames × 2 backgrounds · artifacts/design-system/fireball.png');
