import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {emberBurst, smokePuff, flash, createParticleSource, createParticleProject} from '../src/effects/particle-modules.js';
import {createEnhancedFireballRecipe} from '../src/effects/enhanced-fireball.js';
import {createSkillRecipe} from '../src/effects/skill-recipes.js';
import {compileProject, renderProject, validateProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {serializeSkillRecipe, parseSkillRecipe, sampleScenario} from '../src/core/skill-recipe.js';

const digest = pixels => createHash('sha256').update(pixels).digest('hex');
const project = (factory, options={}) => createParticleProject([factory(options)]);
const pixels = (factory, options, time) => renderProject(project(factory, options), time).rgba;

test('module factories produce bounded portable source projects and retain authored parameters', () => {
  const modules = [smokePuff(), flash(), emberBurst()];
  const p = createParticleProject(modules);
  assert.equal(p.duration, 1.5);
  assert.equal(p.loop, false);
  assert.deepEqual(compileProject(p).layers.map(l => l.id), ['smoke', 'flash', 'embers']);
  assert.equal(project(flash, {life:.28}).duration, .3);
  assert.equal(createParticleProject([flash()], {duration:.28}).duration, .28);
  assert.equal(project(emberBurst).duration, 1.2);
  assert.equal(p.particleModules.schema, 'vfx-studio/particle-modules@1');
  const restored = JSON.parse(JSON.stringify(p));
  assert.deepEqual(validateProject(restored), p);
  assert.deepEqual(restored.particleModules.modules, modules);
  assert.deepEqual(renderProject(restored, .5).rgba, renderProject(p, .5).rgba);
  assert.doesNotMatch(p.source, /\bimport\b|Math\.random|Date\.|performance\.|\brequire\b/);
  assert.equal(createParticleSource(modules), createParticleSource(JSON.parse(JSON.stringify(modules))));
});

for (const factory of [emberBurst, smokePuff, flash]) {
  test(`${factory.name}: direct, rewind, skipped frames and fresh/reused compilation agree`, () => {
    const p = project(factory), compiled = compileProject(p), time = Math.min(.43, p.duration / 2);
    const first = digest(renderProject(p, time, {compiled}).rgba);
    for (const seek of [p.duration - .001, .001, p.duration, .12, time]) renderProject(p, seek, {compiled});
    assert.equal(digest(renderProject(p, time, {compiled}).rgba), first);
    assert.equal(digest(renderProject(p, time).rgba), first);
    assert.ok(renderProject(p, time).rgba.some(v => v));
    assert.ok(renderProject(p, -.01).rgba.every(v => !v));
    assert.ok(renderProject(p, p.duration).rgba.every(v => !v));
  });
}

test('seed and module seed offset change indexed particles without shared mutable state', () => {
  for (const factory of [emberBurst, smokePuff]) {
    const p = project(factory), initial = digest(renderProject(p, .4).rgba);
    p.seed = 43;
    assert.notEqual(digest(renderProject(p, .4).rgba), initial);
    p.seed = 42;
    assert.equal(digest(renderProject(p, .4).rgba), initial);
    assert.notEqual(digest(pixels(factory, {seedOffset:1}, .4)), initial);
  }
  const input = {colors:['#ffffff'], speed:[10, 20]}, module = emberBurst(input);
  input.colors[0] = '#ff0000'; input.speed[0] = 0;
  assert.deepEqual(module.options.colors, ['#ffffff']);
  assert.deepEqual(module.options.speed, [10, 20]);
});

test('ember motion is closed-form age, velocity and acceleration, with exact lifetime exclusion', () => {
  const p = project(emberBurst, {count:1, delay:.2, life:2, speed:10, angle:0, lift:0, gravity:20, glowOpacity:0});
  const layer = compileProject(p).layers[0], calls = [];
  const recorder = {dot:(...args) => calls.push(args), line(){}, glow(){}, disc(){}};
  layer.draw(recorder, .7, {seed:42});
  assert.ok(Math.abs(calls[0][0] - 5) < 1e-12);
  assert.ok(Math.abs(calls[0][1] - 2.5) < 1e-12);
  const first = structuredClone(calls); calls.length = 0;
  layer.draw(recorder, 2.2, {seed:42});
  layer.draw(recorder, .1, {seed:42});
  assert.equal(calls.length, 0);
  layer.draw(recorder, .7, {seed:42});
  assert.deepEqual(calls, first);
});

test('count, life, speed, gravity, size, color and opacity knobs change actual rendered pixels', () => {
  const cases = [
    [emberBurst, .4, [{count:5}, {life:.2}, {speed:4}, {gravity:-100}, {size:5}, {colors:['#42aaff']}, {opacity:.2}]],
    [smokePuff, .5, [{count:2}, {life:.1}, {speed:2}, {size:2}, {colors:['#42aaff']}, {opacity:.1}, {growth:2}]],
    [flash, .1, [{life:.05}, {size:4}, {color:'#42aaff'}, {opacity:.2}]],
  ];
  for (const [factory, time, variants] of cases) {
    const baseline = digest(pixels(factory, {}, time));
    for (const options of variants) assert.notEqual(digest(pixels(factory, options, time)), baseline, `${factory.name}: ${JSON.stringify(options)}`);
  }
});

test('zero counts and opacity are empty; delayed layers cannot appear early; zero fade-in is finite', () => {
  for (const factory of [emberBurst, smokePuff]) {
    assert.ok(pixels(factory, {count:0}, .3).every(v => !v));
    assert.ok(pixels(factory, {opacity:0}, .3).every(v => !v));
    assert.ok(pixels(factory, {delay:.5}, .3).every(v => !v));
  }
  assert.ok(pixels(flash, {opacity:0}, .1).every(v => !v));
  assert.ok(pixels(flash, {delay:.5}, .3).every(v => !v));
  assert.ok(pixels(smokePuff, {delay:0, fadeIn:0}, 0).some(v => v));
});

test('enhanced fireball preserves body and trail source/route and round-trips all module metadata', () => {
  const original = createSkillRecipe('fireball'), r = createEnhancedFireballRecipe();
  for (const trigger of ['shot', 'move']) {
    const oldBinding = original.bindings.find(b => b.trigger === trigger), binding = r.bindings.find(b => b.trigger === trigger);
    assert.deepEqual(binding, oldBinding);
    assert.deepEqual(r.assets.find(a => a.id === binding.assetId), original.assets.find(a => a.id === oldBinding.assetId));
  }
  const contact = r.bindings.find(b => b.trigger === 'contact');
  assert.equal(contact.duration, 1.5);
  assert.equal(contact.attachment, 'snapshot');
  assert.equal(r.scenarios[0].duration, 2.8);
  assert.equal(r.scenarios[1].duration, 2.6);
  for (let i=0; i<r.scenarios.length; i++) assert.deepEqual(r.scenarios[i].events, original.scenarios[i].events);
  assert.deepEqual(parseSkillRecipe(serializeSkillRecipe(r)), r);
  const state = sampleScenario(r, r.scenarios[0], 2.5);
  assert.equal(state.projectiles.length, 0);
  assert.equal(state.bodies.length, 0);
  assert.equal(state.impacts.length, 1);
  assert.equal(sampleScenario(r, r.scenarios[0], r.scenarios[0].duration).impacts.length, 0);
  r.assets[0].project.source = 'edited';
  assert.notEqual(createEnhancedFireballRecipe().assets[0].project.source, 'edited');
});

test('default combined project has no occupied border at export samples; atlas pixels match direct render', () => {
  const p = createParticleProject([smokePuff(), flash(), emberBurst()]);
  const atlas = buildAtlas(p);
  assert.equal(atlas.stats.frameCount, 45);
  assert.equal(atlas.stats.clippedFrames, 0);
  for (const i of [0, 9, 24, 44]) {
    const {x, y, w, h} = atlas.metadata.frames[i].frame, bytes = new Uint8ClampedArray(w * h * 4);
    for (let row=0; row<h; row++) bytes.set(atlas.rgba.subarray(((y+row)*atlas.width+x)*4, ((y+row)*atlas.width+x+w)*4), row*w*4);
    assert.deepEqual(bytes, renderProject(p, i/p.fps).rgba);
  }
});

test('invalid numeric, range, color, identity and unknown options fail before source compilation', () => {
  for (const options of [{count:129}, {count:1.5}, {count:-1}, {life:0}, {life:[1,.5]}, {life:[1]}, {speed:NaN}, {gravity:Infinity}, {delay:-1}, {opacity:1.1}, {colors:[]}, {colors:['red']}, {colors:['#fff;throw 1']}, {seedOffset:-1}, {id:'constructor'}, {id:'bad id'}, {size:0}, {unknown:1}, null, []]) assert.throws(() => emberBurst(options));
  assert.throws(() => smokePuff({count:65}));
  assert.throws(() => smokePuff({fadeIn:-1}));
  assert.throws(() => flash({life:[.1,.2]}));
  assert.throws(() => flash({color:'#fff'}));
  assert.throws(() => createParticleSource([]));
  assert.throws(() => createParticleSource([emberBurst(), emberBurst()]));
  assert.throws(() => createParticleSource([{...emberBurst(), kind:'constructor'}]));
  assert.throws(() => createParticleSource([{...emberBurst(), duration:100}]));
  assert.throws(() => createParticleSource(Array.from({length:25}, (_, i) => flash({id:`f${i}`}))));
  assert.throws(() => createParticleSource(Array.from({length:5}, (_, i) => emberBurst({id:`e${i}`, count:128}))));
  assert.throws(() => createParticleProject([smokePuff()], {duration:.5}));
  assert.throws(() => createParticleProject([smokePuff()], {fps:NaN}));
  assert.throws(() => createParticleProject([smokePuff()], {fps:null}));
  assert.throws(() => createParticleProject([smokePuff()], {duration:null}));
  assert.throws(() => createParticleProject([emberBurst()], {width:513}));
  assert.throws(() => createParticleProject([emberBurst()], {loop:true}));
  assert.throws(() => createParticleProject([emberBurst({life:4, delay:2})], {fps:120}));
  for (const options of [null, [], {embers:null}, {smoke:[]}, {unknown:true}]) assert.throws(() => createEnhancedFireballRecipe(options));
});
