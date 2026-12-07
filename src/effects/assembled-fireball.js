import {createSkillRecipe} from './skill-recipes.js';
import {RECIPE_SCHEMA_V2,validateSkillRecipe} from '../core/skill-recipe.js';
import {createParticleProject,emberBurst,smokePuff,flash} from './particle-modules.js';
/** Same gameplay scenario, authored as independent event cues rather than a forced phase pipeline. */
export function createAssembledFireballRecipe(){
  const recipe=createSkillRecipe('fireball');
  recipe.schema=RECIPE_SCHEMA_V2;recipe.id='cinder-assembled';recipe.name='Cinder · independent flash, embers and smoke';
  recipe.assets=recipe.assets.filter(a=>a.id!=='cinder-impact');
  const projects=[createParticleProject([smokePuff({delay:0})],{id:'contact-smoke',name:'Contact · rising smoke',width:160,height:160}),createParticleProject([emberBurst()],{id:'contact-embers',name:'Contact · ember burst',width:160,height:160}),createParticleProject([flash()],{id:'contact-flash',name:'Contact · flash',width:160,height:160,duration:.28})];
  recipe.assets.push(...projects.map(project=>({id:project.id,project})));
  recipe.bindings=recipe.bindings.filter(b=>b.trigger!=='contact');
  recipe.bindings[0].phase='Flight body';recipe.bindings[1].phase='Detached flight trail';
  recipe.bindings.push({id:'launch-flash',trigger:'shot',assetId:'contact-flash',attachment:'snapshot',duration:.18,delay:0,phase:'Launch'},
    {id:'contact-smoke',trigger:'contact',assetId:'contact-smoke',attachment:'snapshot',duration:projects[0].duration,delay:.08,phase:'Residual smoke'},
    {id:'contact-embers',trigger:'contact',assetId:'contact-embers',attachment:'detached',duration:projects[1].duration,delay:0,phase:'Impact embers'},
    {id:'contact-flash',trigger:'contact',assetId:'contact-flash',attachment:'snapshot',duration:.28,delay:0,phase:'Impact flash'});
  for(const s of recipe.scenarios)s.duration=3.2;
  return validateSkillRecipe(recipe);
}
