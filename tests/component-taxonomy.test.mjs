import test from 'node:test';import assert from 'node:assert/strict';import {components,effectComponents,matchesComponent} from '../studio/components/component-taxonomy.js';import {catalog,createDefaultGuidedDocument,serializeGuidedDocument,parseGuidedDocument} from '../src/core/guided-authoring.js';
test('eight unique components, no unsupported masquerading as selectable effects',()=>{assert.equal(components.length,8);assert.equal(new Set(components.map(c=>c.id)).size,8);for(const e of catalog.effects)for(const id of ['surface','decal','camera','flipbook'])assert.equal(matchesComponent(e,id),false);});
test('classification is many-to-many and never mutates catalog or saved data',()=>{const before=JSON.stringify(catalog);const d=createDefaultGuidedDocument(),s=serializeGuidedDocument(d);for(const e of catalog.effects){assert.equal(matchesComponent(e,'all'),true);assert.equal(new Set(effectComponents(e)).size,effectComponents(e).length);}assert.equal(JSON.stringify(catalog),before);assert.deepEqual(parseGuidedDocument(s),d);const fire=catalog.effects.find(e=>e.id==='pixelfx-fireball');assert.ok(effectComponents(fire).includes('body'));assert.ok(effectComponents(fire).includes('trail'));assert.ok(effectComponents(fire).includes('particle'));});

import {effectClassification} from '../studio/components/effect-classification.js';
import {effectMetadata,effectSearchText,isStageRecommended,primaryKinds} from '../studio/components/component-taxonomy.js';
const byId=id=>{const e=catalog.effects.find(e=>e.id===id);assert.ok(e,`missing fixture ${id}`);return e;};
test('explicit classification covers every connected effect, with no stale IDs',()=>{
 assert.equal(Object.keys(effectClassification).length,175);
 assert.deepEqual(Object.keys(effectClassification).sort(),catalog.effects.map(e=>e.id).sort());
 for(const e of catalog.effects){const m=effectMetadata(e);assert.ok(primaryKinds[m.primaryKind]);assert.equal(m.composition,'whole-effect');assert.equal(m.basis,'catalog-metadata');assert.equal(new Set(m.recommendedStages).size,m.recommendedStages.length);for(const s of m.recommendedStages)assert.ok(['launch','travel','impact','residual'].includes(s));for(const c of m.components)assert.ok(['body','particle','trail','light'].includes(c));}
});
test('upstream metadata searchable, including tags absent from top-level',()=>{
 assert.ok(effectSearchText(byId('pixelfx-fire-meteor')).includes('debris'));
 assert.ok(effectSearchText(byId('pixelfx-melee-scythe-reap')).includes('slash'));
 assert.ok(effectSearchText({id:'future',tags:['local-tag'],upstream:{tags:['nested-tag']}}).includes('nested-tag'));
 assert.ok(effectSearchText({id:'future',tags:['local-tag'],upstream:{tags:['nested-tag']}}).includes('local-tag'));
});
test('known omitted particle, slash and sigil effects classified',()=>{
 for(const id of ['pixelfx-fire-meteor','pixelfx-explosions-barrel-explosion','pixelfx-explosions-firework-burst','pixelfx-water-drip'])assert.ok(matchesComponent(byId(id),'particle'),id);
 for(const id of ['pixelfx-melee-scythe-reap','pixelfx-melee-dagger-flurry','pixelfx-melee-hammer-smash','pixelfx-shadow-hex-sigil'])assert.ok(matchesComponent(byId(id),'body'),id);
});
test('animal anatomy and emote words never invent trails or particles',()=>{
 for(const id of ['pixelfx-critters-bird','pixelfx-critters-fish-school','pixelfx-critters-snake','pixelfx-critters-jellyfish'])assert.equal(matchesComponent(byId(id),'trail'),false,id);
 assert.equal(matchesComponent(byId('pixelfx-ui-exclamation'),'particle'),false);
 assert.equal(matchesComponent(byId('pixelfx-ui-exclamation'),'body'),false);
 for(const id of ['pixelfx-critters-butterfly','pixelfx-critters-wisp','pixelfx-projectiles-rocket'])assert.ok(matchesComponent(byId(id),'trail'),id);
});
test('light means salient light content, not ubiquitous glow options',()=>{
 assert.equal(catalog.effects.filter(e=>matchesComponent(e,'light')).length,26);
 for(const id of ['pixelfx-holy-sunburst','pixelfx-pickups-loot-beam','pixelfx-fire-candle'])assert.ok(matchesComponent(byId(id),'light'));
 for(const id of ['pixelfx-critters-bird','pixelfx-explosions-dirt-explosion','pixelfx-ui-exclamation'])assert.equal(matchesComponent(byId(id),'light'),false);
 assert.equal(matchesComponent({id:'future',options:[{key:'glow'},{key:'studioGlow'}]},'light'),false);
});
test('recommendations distinguish launch, flight, contact and residual, not filtering authority',()=>{
 assert.ok(isStageRecommended(byId('pixelfx-projectiles-muzzle-pistol'),'launch'));
 assert.ok(isStageRecommended(byId('pixelfx-fireball'),'travel'));
 assert.equal(isStageRecommended(byId('pixelfx-fireball'),'impact'),false);
 assert.ok(isStageRecommended(byId('pixelfx-impacts-hit-spark'),'impact'));
 assert.ok(isStageRecommended(byId('smoke'),'residual'));
 assert.equal(isStageRecommended(byId('pixelfx-critters-snake'),'travel'),false);
 assert.deepEqual(effectMetadata(byId('pixelfx-critters-snake')).recommendedStages,[]);
 assert.ok(matchesComponent(byId('pixelfx-critters-snake'),'all'));
});
test('classification cannot mutate through returned arrays; unknown IDs fail closed',()=>{
 assert.throws(()=>effectMetadata(byId('pixelfx-fireball')).components.push('decal'));
 const copy=effectComponents(byId('pixelfx-fireball'));copy.push('decal');assert.equal(matchesComponent(byId('pixelfx-fireball'),'decal'),false);
 assert.deepEqual(effectMetadata({id:'unreviewed-smoke-tail-glow'}).components,[]);
 assert.equal(effectMetadata({id:'future'}).primaryKind,'other');
});
