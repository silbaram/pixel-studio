import {mkdir,writeFile} from 'node:fs/promises';
import {createSkillRecipe} from '../src/effects/skill-recipes.js';
import {sampleScenario,renderRecipeScene,serializeSkillRecipe} from '../src/core/skill-recipe.js';
import {encodePNG} from './png.mjs';
const out='artifacts/skill-recipes';await mkdir(out,{recursive:true});
const samples=[.25,.65,1.1,1.75,2.15,2.9],width=400,height=216,rows=[],states=[];
for(const kind of ['fireball','shield']){const recipe=createSkillRecipe(kind);await writeFile(`${out}/${recipe.id}.skill.json`,serializeSkillRecipe(recipe));for(const scenario of recipe.scenarios)rows.push({recipe,scenario});}
const contact=new Uint8ClampedArray(width*samples.length*height*rows.length*4);
for(let row=0;row<rows.length;row++){const {recipe,scenario}=rows[row];for(let col=0;col<samples.length;col++){const time=Math.min(samples[col],scenario.duration),state=sampleScenario(recipe,scenario,time),result=renderRecipeScene(state,recipe,{width,height,background:'#101923'});await writeFile(`${out}/${scenario.id}-${col}.png`,encodePNG(width,height,result.rgba));for(let y=0;y<height;y++)contact.set(result.rgba.subarray(y*width*4,(y+1)*width*4),((row*height+y)*width*samples.length+col*width)*4);states.push({scenario:scenario.id,time,bodies:state.bodies.length,trails:state.trails.length,visuals:state.impacts.map(x=>({binding:x.bindingId,event:x.eventType,age:x.age,attachment:x.attachment})),activeOwners:state.projectiles.length,rejected:state.rejected});}}
await writeFile(`${out}/contact.png`,encodePNG(width*samples.length,height*rows.length,contact));await writeFile(`${out}/report.json`,JSON.stringify({rows:rows.map(r=>r.scenario.id),sampleTimes:samples,states,note:'CPU renderer with explicit preview-only scenarios. Not actual browser or game-engine playback.'},null,2));console.log(`Wrote ${rows.length} scenarios, ${states.length} snapshots, source recipes and contact sheet to ${out}`);
