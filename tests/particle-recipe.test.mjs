import test from 'node:test';
import assert from 'node:assert/strict';
import {createParticleLabDocument} from '../src/effects/particle-lab.js';
import {exportParticleRecipe,PARTICLE_STAGES} from '../src/core/particle-recipe.js';
import {serializeSkillRecipe,parseSkillRecipe,sampleScenario,renderRecipeScene} from '../src/core/skill-recipe.js';
for(const route of PARTICLE_STAGES)test(`particle recipe ${route.id} has one correct route and portable pixels`,()=>{
 const document=createParticleLabDocument(),before=JSON.stringify(document),{recipe,scenario,handoff}=exportParticleRecipe(document,route.id);
 assert.equal(JSON.stringify(document),before);assert.equal(recipe.assets.length,1);assert.equal(recipe.bindings.length,1);
 assert.equal(recipe.bindings[0].trigger,route.trigger);assert.equal(recipe.bindings[0].attachment,route.attachment);assert.equal(recipe.bindings[0].reason,route.reason);
 assert.deepEqual(parseSkillRecipe(serializeSkillRecipe(recipe)),recipe);
 const time=(route.trigger==='shot'?0:1.2)+.18,snapshot=sampleScenario(recipe,scenario,time),frame=renderRecipeScene(snapshot,recipe,{width:768,height:640});
 assert.ok(frame.rgba.some(v=>v),'composition visibly renders at intended event');assert.equal(handoff.validation.gameEngine,'NOT VALIDATED inside Ferrum or another game engine.');
});
test('particle export rejects unknown stages and preserves inactive layers in editable document',()=>{const d=createParticleLabDocument();assert.throws(()=>exportParticleRecipe(d,'invented'));d.emitters[0].enabled=false;assert.equal(exportParticleRecipe(d).handoff.document.emitters[0].enabled,false);});
