import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,createGuidedCue,createDefaultCue,createDefaultGuidedDocument,compileGuidedDocument,validateGuidedDocument,serializeGuidedDocument,parseGuidedDocument} from '../src/core/guided-authoring.js';
import {sampleScenario,renderRecipeScene} from '../src/core/skill-recipe.js';
import {renderProject} from '../src/core/runtime.js';
import {createFrame,createFx} from '../upstream/src/core/index.js';
import {effectStatusReport} from '../src/effects/effect-status.js';
const effects=catalog.effects.filter(e=>e.upstream);
const doc=c=>({...createDefaultGuidedDocument(),cues:[c]});
// Two settings do nothing in the pinned drawings, which stay as they are: the rows of the fog know no size until it is set in the editor (weather-size.test.mjs), and the wounds lie on the outline whatever the seed is.
// The versions that a new layer starts with follow both of them, and there it is tested.
const still=new Set(['pixelfx-weather-fog.studioScale','pixelfx-status-bleeding.seed']),same=(a,b)=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
function reference(mod,project,t,options){const f=createFrame(project.width,project.height),fx=createFx(mod,{...options,x:project.width/2+(project.layers.upstream.x??0),y:project.height/2+(project.layers.upstream.y??0)});const n=Math.floor(t*30+1e-9);for(let i=0;i<n;i++)fx.update(1/30);const rest=t-fx.t;if(rest>1e-9)fx.update(rest);fx.draw(f);return f;}
function mutate(o){if(o.type==='palette')return ['#001733','#168bd0','#faffff'];if(o.type==='color')return '#00ffaa';if(o.type==='boolean')return !o.default;if(o.key==='seed')return 42;if(o.key==='studioAngle')return 30;if(o.key==='studioScale')return .6;if(o.key==='studioGlow'||o.key==='studioOpacity')return 0;if(o.default===o.max)return o.min;return o.integer?Math.min(o.max,o.default+Math.max(1,Math.ceil(o.default*.4))):Math.min(o.max,o.default===0?.3:o.default*1.4);}
function times(e){const found=effectStatusReport.effects.find(x=>x.adapterId===e.id);return [...(found?.options?.checks??[]).map(c=>c.firstVariationTime).filter(Number.isFinite),...[.03,.09,.18,.3,.47,.69,.88].map(k=>e.upstream.duration*k),...[.137,.43,1.17,2.15].filter(t=>t<e.upstream.duration)];}
for(const e of effects)test(e.id+' original/default and every declared option pixel parity',async()=>{const mod=await import('../upstream/'+e.upstream.path);assert.deepEqual(e.upstream.defaults,mod.meta.options);const cue=createGuidedCue(e.id),project=compileGuidedDocument(doc(cue)).recipe.assets[0].project;for(const t of [.137,.43,Math.min(1.17,e.upstream.duration*.7)]){const a=renderProject(project,t).frame,b=reference(mod,project,t,e.upstream.defaults);assert.deepEqual(a.color,b.color,`${e.id} color t${t}`);assert.deepEqual(a.light,b.light,`${e.id} light t${t}`);}
for(const option of e.options.filter(o=>o.provenance==='upstream-declared')){const changed=structuredClone(cue);changed.options[option.key]=mutate(option);const p=compileGuidedDocument(doc(changed)).recipe.assets[0].project;let different=false;for(const t of times(e)){const actual=renderProject(p,t).frame,expected=reference(mod,p,t,Object.fromEntries(Object.keys(e.upstream.defaults).map(k=>[k,changed.options[k]??e.upstream.defaults[k]])));assert.deepEqual(actual.color,expected.color,`${option.key} color`);assert.deepEqual(actual.light,expected.light,`${option.key} light`);const baseline=renderProject(project,t).frame;different ||= !Buffer.from(actual.color.buffer).equals(Buffer.from(baseline.color.buffer))||!Buffer.from(actual.light.buffer).equals(Buffer.from(baseline.light.buffer));}assert.equal(different,!still.has(e.id+'.'+option.key),`${e.id}.${option.key} must change pixels`);}
});
test('clock remains fixed, per-effect seeds beat event seeds, transforms change output',()=>{for(const e of effects){const c=createGuidedCue(e.id),d=doc(c);c.duration=7;const p=compileGuidedDocument(d).recipe.assets[0].project;assert.equal(p.duration,7);assert.equal(p.provenance.originalDuration,e.upstream.duration);const samples=times(e);for(const sample of samples){assert.deepEqual(renderProject(p,sample).rgba,renderProject({...p,seed:765},sample).rgba);}for(const o of e.options.filter(o=>o.provenance==='studio-transform')){const c2=structuredClone(c);c2.options[o.key]=mutate(o);const changed=compileGuidedDocument(doc(c2)).recipe.assets[0].project;assert.equal(samples.some(sample=>!Buffer.from(renderProject(p,sample).rgba).equals(Buffer.from(renderProject(changed,sample).rgba))),!still.has(e.id+'.'+o.key),e.id+'.'+o.key);}}});
test('strict guided input, array isolation and handoff provenance',()=>{const c=createGuidedCue('pixelfx-fireball'),d=doc(c);assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(d)),d);const handoff=compileGuidedDocument(d).handoff;assert.deepEqual(handoff.selectedEffects[0].upstream.defaults,catalog.effects.find(e=>e.id===c.effect).upstream.defaults);for(const mutation of [c=>c.options.palette=['red','#ffffff'],c=>c.options.palette=Array(17).fill('#ffffff'),c=>c.options.seed=.5,c=>c.options.seed=-1,c=>c.options.code='alert(1)',c=>c.options.radius=Infinity,c=>c.options.palette=[]]){const bad=structuredClone(d);mutation(bad.cues[0]);assert.throws(()=>validateGuidedDocument(bad));}const evil=structuredClone(d);Object.defineProperty(evil.cues[0].options.palette,0,{get(){throw Error('EXECUTED');}});assert.throws(()=>validateGuidedDocument(evil),/Invalid palette/);c.options.palette[0]='#000000';assert.notEqual(createGuidedCue(c.effect).options.palette[0],'#000000');});

test('every new typed option changes compiled recipe scene pixels',()=>{for(const e of effects){
 const cue=createGuidedCue(e.id),samples=times(e).map(t=>1.2+t),base=compileGuidedDocument(doc(cue));
 const render=(x,t)=>renderRecipeScene(sampleScenario(x.recipe,x.scenario,t),x.recipe,x.handoff.preview).rgba;
 const baseline=new Map();
 for(const o of e.options){const c=structuredClone(cue);c.options[o.key]=mutate(o);const changed=compileGuidedDocument(doc(c));
  const differs=samples.some(t=>{if(!baseline.has(t))baseline.set(t,render(base,t));return !Buffer.from(baseline.get(t)).equals(Buffer.from(render(changed,t)));});
  assert.equal(differs,!still.has(e.id+'.'+o.key),e.id+'.'+o.key+' scene pixels');
 }
}});

test('the versions that a new layer starts with follow the two settings that the pinned drawings leave out',()=>{for(const name of still){
 const [id,key]=name.split('.'),e=effects.find(e=>e.id===id),cue=createDefaultCue(id),changed=structuredClone(cue);assert.ok(cue.options.edition,name);
 changed.options[key]=mutate(e.options.find(o=>o.key===key));
 const [a,b]=[cue,changed].map(c=>compileGuidedDocument(doc(c)).recipe.assets[0].project);
 assert.ok(times(e).some(t=>!same(renderProject(a,t).rgba,renderProject(b,t).rgba)),name);
}});

// A long landscape is shown for the whole of its time. What differs is told by its frame: cell by cell the report takes minutes and ends the process.
test('actual upstream createFx sequential 30fps full original duration matches every default frame',async()=>{for(const e of effects){const mod=await import('../upstream/'+e.upstream.path),c=createGuidedCue(e.id);c.duration=Math.min(e.durationLimit??8,e.upstream.duration+.1);const {assets,bindings}=compileGuidedDocument(doc(c)).recipe,p=assets[0].project,anchor=bindings[0].placement,original=createFx(mod,{x:p.width/2+(anchor?.pivotX??0),y:p.height/2+(anchor?.pivotY??0)});for(let i=0;i<Math.ceil(e.upstream.duration*30);i++){const f=createFrame(p.width,p.height);original.draw(f);const a=renderProject(p,original.t).frame;assert.ok(same(a.color,f.color),e.id+' canonical color frame '+i);assert.ok(same(a.light,f.light),e.id+' canonical light frame '+i);original.update(1/30);}}});

test('approved runnable originals, typed defaults, truthful bounds and pinned provenance',async()=>{
 const {createHash}=await import('node:crypto'),{readFile}=await import('node:fs/promises');
 const approved=JSON.parse(await readFile(new URL('../tools/upstream-approved.json',import.meta.url),'utf8'));
 assert.equal(effects.length,approved.length);assert.equal(new Set(effects.map(e=>e.id)).size,approved.length);assert.deepEqual(new Set(effects.map(e=>e.upstream.path.replace('src/fx/','').replace('.js',''))),new Set(approved));
 for(const id of ['fireball','campfire','portal','arcane-orb','ball-lightning','small-explosion','plasma-explosion','smoke-bomb'])assert.ok(effects.some(e=>e.id==='pixelfx-'+id),'legacy original ID '+id);
 for(const e of effects){const c=createGuidedCue(e.id),compiled=compileGuidedDocument(doc(c)),p=compiled.recipe.assets[0].project;
  validateGuidedDocument(doc(c));assert.ok(catalog.categories.some(x=>x.id===e.category));assert.equal(compiled.handoff.selectedEffects[0].category,e.category);assert.equal(compiled.handoff.selectedEffects[0].implementationStatus,'implemented');
  assert.ok(p.source.length<100000);assert.ok(p.width<=512&&p.height<=512);assert.deepEqual(p.params.upstream,e.upstream.defaults);
  for(const o of e.options){if(o.type==='number'){assert.ok(o.default>=o.min&&o.default<=o.max,e.id+'.'+o.key+' valid default');if(o.integer)assert.ok(Number.isInteger(o.default));}if(o.provenance==='upstream-declared')assert.deepEqual(o.default,e.upstream.defaults[o.key]);}
  for(const [path,hash] of Object.entries(e.upstream.hashes))assert.equal(createHash('sha256').update(await readFile(new URL('../upstream/'+path,import.meta.url))).digest('hex'),hash,path);
 }
 const c=createGuidedCue('pixelfx-water-drip');assert.equal(c.options.seed,undefined);assert.equal(compileGuidedDocument(doc(c)).recipe.assets[0].project.params.upstream.seed,1);
 for(const [id,key,value] of [['pixelfx-water-drip','source','false'],['pixelfx-ice-snowflake-burst','count',2.5],['pixelfx-projectiles-energy-disc','teeth',3.2]]){const c=createGuidedCue(id);c.options[key]=value;assert.throws(()=>validateGuidedDocument(doc(c)));}
});

test('bundler retains multi-variable exports and explicit re-exports',async()=>{
 const {upstreamBundles}=await import('../src/effects/upstream-bundles.js');
 const strike=upstreamBundles.find(e=>e.id==='pixelfx-lightning-lightning-strike');
 assert.match(strike.source,/return \{[^}]*SOOT2/,'second export const declarator SOOT2 must be included');
 assert.match(strike.source,/return \{[^}]*frameRng[^}]*hash/,'explicit re-exports must be included');
});

// All connected adapters are also checked independently of the incremental verification reports.
test('every connected effect restores guided JSON, fresh compiles, and repeated reverse seeks',()=>{for(const e of effects){
 const cue=createGuidedCue(e.id);const original=doc(cue),restored=parseGuidedDocument(serializeGuidedDocument(original));assert.deepEqual(restored,original);
 const a=compileGuidedDocument(original).recipe.assets[0].project,b=compileGuidedDocument(restored).recipe.assets[0].project;
 for(const t of [e.upstream.duration*.88,.137,e.upstream.duration*.03,.137]){assert.deepEqual(renderProject(a,t).frame.color,renderProject(b,t).frame.color,e.id+' restored color');assert.deepEqual(renderProject(a,t).frame.light,renderProject(b,t).frame.light,e.id+' restored light');}
 for(const fixed of e.unsupportedOptions.filter(o=>Object.hasOwn(o,'default'))){assert.equal(cue.options[fixed.key],undefined);assert.deepEqual(a.params.upstream[fixed.key],fixed.default);}
}});

test('aliased exports, read-only originals, meaningful controls and angle units',async()=>{
 const {upstreamBundles}=await import('../src/effects/upstream-bundles.js');
 assert.match(upstreamBundles.find(e=>e.id==='pixelfx-projectiles-flare').source,/flare:rays/);
 const impact=catalog.effects.find(e=>e.id==='pixelfx-impacts-impact-frame');assert.ok(!impact.options.some(o=>o.key==='studioGlow'));assert.ok(impact.unsupportedOptions.some(o=>o.key==='studioGlow'));const impactRecipe=compileGuidedDocument(doc(createGuidedCue(impact.id))).recipe;assert.deepEqual(JSON.parse(JSON.stringify(impactRecipe)),impactRecipe);assert.equal(impactRecipe.assets[0].project.params.intensity,1);
 const countdown=catalog.effects.find(e=>e.id==='pixelfx-ui-countdown'),from=countdown.options.find(o=>o.key==='from');assert.deepEqual([from.min,from.max,from.integer],[1,3,true]);
 for(const id of ['pixelfx-impacts-hit-spark','pixelfx-impacts-crit-hit'])assert.equal(catalog.effects.find(e=>e.id===id).options.find(o=>o.key==='aim').unit,'rad');
 assert.equal(catalog.effects.find(e=>e.id==='pixelfx-fire-fire-breath').options.find(o=>o.key==='spread').unit,'rad');
 assert.equal(catalog.effects.find(e=>e.id==='pixelfx-nature-poison-cloud').options.find(o=>o.key==='spread').unit,undefined);
});
