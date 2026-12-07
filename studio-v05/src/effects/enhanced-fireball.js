import {createSkillRecipe} from './skill-recipes.js';
import {validateSkillRecipe} from '../core/skill-recipe.js';
import {emberBurst, smokePuff, flash, createParticleProject} from './particle-modules.js';

/** Clones the original fireball, retaining body/trail sources, routes and event sequence. */
export function createEnhancedFireballRecipe(options={}) {
  if (!options || typeof options !== 'object' || Array.isArray(options) || ![Object.prototype, null].includes(Object.getPrototypeOf(options))) throw new Error('Enhanced fireball options must be a plain object');
  for (const key of Object.keys(options)) if (!['embers', 'smoke', 'flash', 'contact'].includes(key)) throw new Error(`Unknown enhanced fireball option: ${key}`);
  for (const [key, value] of Object.entries(options)) if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw new Error(`${key} options must be a plain object`);
  const recipe = structuredClone(createSkillRecipe('fireball'));
  const binding = recipe.bindings.find(b => b.trigger === 'contact');
  const asset = recipe.assets.find(a => a.id === binding.assetId);
  asset.project = createParticleProject([
    smokePuff({name:'01 Rising smoke', ...options.smoke}),
    flash({name:'02 Contact flash', ...options.flash}),
    emberBurst({name:'03 Detached ember burst', ...options.embers}),
  ], {
    id:asset.project.id, name:'Cinder · flash, embers and rising smoke',
    ...options.contact,
  });
  binding.duration = asset.project.duration;
  recipe.id = 'cinder-embers-smoke-recipe';
  recipe.name = 'Cinder Bolt · embers & smoke';
  // A scenario must include the last contact's entire visual lifetime, not stop at owner end.
  for (const scenario of recipe.scenarios) {
    const latestContact = Math.max(0, ...scenario.events.filter(e => e.event.type === 'contact' || e.event.type === 'hit').map(e => e.at));
    scenario.duration = Math.max(scenario.duration, Math.ceil((latestContact + binding.duration + .1) * 1000 - 1e-9) / 1000);
  }
  return validateSkillRecipe(recipe);
}
