import {mkdir,writeFile} from 'node:fs/promises';
import {createAssembledFireballRecipe} from '../src/effects/assembled-fireball.js';
import {createEnhancedFireballRecipe} from '../src/effects/enhanced-fireball.js';
import {sampleScenario,renderRecipeScene,serializeSkillRecipe} from '../src/core/skill-recipe.js';
import {encodePNG} from './png.mjs';
const out='artifacts/authoring-v05';await mkdir(out,{recursive:true});
const report=[];
for(const [name,recipe] of [['layered',createEnhancedFireballRecipe()],['assembled',createAssembledFireballRecipe()]]){
  const folder=`${out}/${name}`;await mkdir(folder,{recursive:true});await writeFile(`${folder}/${recipe.id}.skill.json`,serializeSkillRecipe(recipe));
  const scenario=recipe.scenarios[0],frames=Math.ceil(scenario.duration*30),states=[];
  for(let i=0;i<frames;i++){const time=i/30,state=sampleScenario(recipe,scenario,time),rendered=renderRecipeScene(state,recipe,{width:400,height:216,background:'#101923'});if(state.rejected.length)throw new Error('Unexpected rejected scenario event');await writeFile(`${folder}/frame-${String(i).padStart(3,'0')}.png`,encodePNG(400,216,rendered.rgba));if(i%3===0)states.push({time,bodies:state.bodies.length,trails:state.trails.length,impacts:state.impacts.map(c=>({binding:c.bindingId,age:c.age})),pending:(state.pending??[]).map(c=>c.bindingId)});}
  report.push({name,frames,fps:30,scenario:scenario.id,duration:scenario.duration,states});
}
await writeFile(`${out}/report.json`,JSON.stringify({note:'Actual CPU renderer output. Not a browser or game engine verification.',examples:report},null,2));console.log('Rendered layered and independent-cue fireballs to '+out);
