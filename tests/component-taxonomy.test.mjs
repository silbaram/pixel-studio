import test from 'node:test';import assert from 'node:assert/strict';import {components,effectComponents,matchesComponent} from '../studio/components/component-taxonomy.js';import {catalog,createDefaultGuidedDocument,serializeGuidedDocument,parseGuidedDocument} from '../src/core/guided-authoring.js';
test('eight unique components, no unsupported masquerading as selectable effects',()=>{assert.equal(components.length,8);assert.equal(new Set(components.map(c=>c.id)).size,8);for(const e of catalog.effects)for(const id of ['surface','decal','camera','flipbook'])assert.equal(matchesComponent(e,id),false);});
test('classification is many-to-many and never mutates catalog or saved data',()=>{const before=JSON.stringify(catalog);const d=createDefaultGuidedDocument(),s=serializeGuidedDocument(d);for(const e of catalog.effects){assert.equal(matchesComponent(e,'all'),true);assert.equal(new Set(effectComponents(e)).size,effectComponents(e).length);}assert.equal(JSON.stringify(catalog),before);assert.deepEqual(parseGuidedDocument(s),d);const fire=catalog.effects.find(e=>e.id==='pixelfx-fireball');assert.ok(effectComponents(fire).includes('body'));assert.ok(effectComponents(fire).includes('trail'));assert.ok(effectComponents(fire).includes('particle'));});

import {effectClassification} from '../studio/components/effect-classification.js';
import {effectMetadata,effectSearchText,isStageRecommended,primaryKinds} from '../studio/components/component-taxonomy.js';
const byId=id=>{const e=catalog.effects.find(e=>e.id===id);assert.ok(e,`missing fixture ${id}`);return e;};
test('explicit classification covers every connected effect but the 36 that wait for a review, with no stale IDs',()=>{
 assert.equal(Object.keys(effectClassification).length,202);
 const connected=new Set(catalog.effects.map(e=>e.id));
 assert.deepEqual(Object.keys(effectClassification).filter(id=>!connected.has(id)),[]);
 // Not reviewed yet: see the head of effect-classification.js. Whatever is added next has to be classified or counted here.
 const waiting=[...connected].filter(id=>!Object.hasOwn(effectClassification,id));
 assert.equal(waiting.length,36);
 for(const id of waiting)assert.deepEqual([effectMetadata(byId(id)).primaryKind,effectMetadata(byId(id)).components],['other',[]],id);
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
 // 26 of the first 175, then eight of the 27 originals below.
 assert.equal(catalog.effects.filter(e=>matchesComponent(e,'light')).length,34);
 for(const id of ['transitions-crt-off','moves-ice-lance-throw','scifi-warp-out','transitions-iris','transitions-blinds','moves-fireball-throw','moves-holy-smite','moves-meteor-call'])assert.ok(matchesComponent(byId('pixelfx-'+id),'light'),id);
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

// The 27 originals connected with the drawings of tools/remake-51 to remake-63.
const added={
 ui:'scifi-scanner transitions-burn-away transitions-iris transitions-star-iris transitions-diamond-wipe transitions-blinds transitions-glitch-wipe transitions-slash-wipe transitions-shatter-wipe transitions-pixel-dissolve transitions-crt-off',
 magic:'scifi-glitch shadow-life-steal moves-earth-stomp',spawn:'scifi-warp-out',
 impact:'impacts-hit-flash moves-ground-pound moves-lightning-call moves-holy-smite moves-meteor-call',
 melee:'moves-dash-strike moves-sword-combo',projectile:'moves-arrow-shot moves-pistol-shots moves-rocket-launcher moves-fireball-throw moves-ice-lance-throw'
};
const addedIds=Object.values(added).join(' ').split(' ').map(id=>'pixelfx-'+id);
test('27 originals can be found by kind and part, and where they start',()=>{
 assert.equal(new Set(addedIds).size,27);
 for(const [kind,ids] of Object.entries(added))for(const id of ids.split(' ')){
  const m=effectMetadata(byId('pixelfx-'+id));
  assert.equal(m.primaryKind,kind,id);assert.ok(m.components.includes('body'),id);
 }
 const stages=id=>effectMetadata(byId('pixelfx-'+id)).recommendedStages;
 for(const id of addedIds.map(id=>id.slice(8))){
  // A move and the draining orbs play from the caster: at the target they would run a whole throw past it.
  if(id.startsWith('moves-')||id==='shadow-life-steal'||id==='scifi-scanner')assert.deepEqual(stages(id),['launch'],id);
  if(id.startsWith('transitions-'))assert.deepEqual(stages(id),[],id);
 }
 assert.deepEqual([stages('impacts-hit-flash'),stages('scifi-glitch'),stages('scifi-warp-out')],[['impact'],['residual'],['launch','residual']]);
});
test('a move has the parts of the originals it plays, and the kind of one of them',async()=>{
 const {readFile}=await import('node:fs/promises');
 for(const id of addedIds.filter(id=>id.startsWith('pixelfx-moves-'))){
  const text=await readFile(new URL('../upstream/src/fx/moves/'+id.slice(14)+'.js',import.meta.url),'utf8');
  const parts=[...text.matchAll(/from "\.\.\/([a-z]+)\/([a-z0-9-]+)\.js"/g)].map(([,group,name])=>[group+'-'+name,name].map(n=>effectClassification['pixelfx-'+n]).find(Boolean));
  assert.ok(parts.length&&parts.every(Boolean),id);
  const m=effectMetadata(byId(id));
  assert.deepEqual([...m.components].sort(),[...new Set(parts.flatMap(p=>p.components))].sort(),id);
  assert.ok(parts.some(p=>p.primaryKind===m.primaryKind),id);
 }
});
