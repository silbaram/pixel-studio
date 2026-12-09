import {SCHEMA, validateProject} from '../core/runtime.js';

export const PARTICLE_MODULE_SCHEMA = 'vfx-studio/particle-modules@1';
export const PARTICLE_MODULE_LIMITS = Object.freeze({modules:24, particles:512, embers:128, smoke:64});

const own = (o, key) => Object.hasOwn(o, key);
const safeId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,48}$/.test(value) && !['__proto__', 'prototype', 'constructor'].includes(value);
function object(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw new Error(`${label} must be a plain object`);
}
function number(value, label, min, max, integer=false) {
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) throw new Error(`${label} must be ${integer ? 'an integer' : 'a finite number'} between ${min} and ${max}`);
  return value;
}
function range(value, label, min, max) {
  const pair = typeof value === 'number' ? [value, value] : value;
  if (!Array.isArray(pair) || pair.length !== 2) throw new Error(`${label} must be a number or [min, max]`);
  pair.forEach(v => number(v, label, min, max));
  if (pair[0] > pair[1]) throw new Error(`${label} range must be ordered`);
  return [...pair];
}
function color(value, label) {
  if (typeof value !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value)) throw new Error(`${label} must be a #RRGGBB color`);
  return value;
}
function colors(value, label) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 8) throw new Error(`${label} requires 1–8 colors`);
  return value.map(c => color(c, label));
}
const scalar = (min, max, integer=false) => (value, label) => number(value, label, min, max, integer);
const pair = (min, max) => (value, label) => range(value, label, min, max);
const common = {
  delay: [[0, 0], pair(0, 2)],
  life: [[.45, 1.2], pair(1 / 120, 4)],
  opacity: [1, scalar(0, 1)],
  seedOffset: [0, scalar(0, 4294967295, true)],
};
const specifications = {
  emberBurst: {id:'embers', name:'Detached ember burst', fields:{
    ...common, count:[38, scalar(0, PARTICLE_MODULE_LIMITS.embers, true)],
    speed:[[22, 71], pair(0, 256)], angle:[[0, Math.PI * 2], pair(-Math.PI * 2, Math.PI * 2)],
    lift:[12, scalar(-256, 256)], gravity:[48, scalar(-512, 512)],
    size:[[1, 1], pair(.5, 16)], streak:[.025, scalar(0, .2)],
    colors:[['#fff2b3', '#ffb348', '#e56b2a'], colors],
    glowColor:['#ff952e', color], glowSize:[2.5, scalar(0, 32)], glowOpacity:[.22, scalar(0, 1)],
  }},
  smokePuff: {id:'smoke', name:'Rising smoke', fields:{
    ...common, delay:[[.06, .24], pair(0, 2)], life:[[1.05, 1.25], pair(1 / 120, 4)],
    opacity:[.55, scalar(0, 1)], count:[10, scalar(0, PARTICLE_MODULE_LIMITS.smoke, true)],
    speed:[[22, 27], pair(0, 256)], radius:[[7, 21], pair(0, 128)],
    drift:[9, scalar(-128, 128)], size:[[4, 9], pair(.5, 32)], growth:[.9, scalar(0, 3)],
    fadeIn:[.14, scalar(0, 2)], colors:[['#686878', '#8f8683'], colors],
    highlightColor:['#b49b8c', color], highlightOpacity:[.16, scalar(0, 1)],
  }},
  flash: {id:'flash', name:'Contact flash', fields:{
    delay:[0, scalar(0, 2)], life:[.28, scalar(1 / 120, 4)], opacity:[1, scalar(0, 1)],
    size:[10, scalar(.5, 64)], color:['#fff2c2', color], ringColor:['#ffc76a', color],
    glowColor:['#ff7d2e', color], glowOpacity:[.9, scalar(0, 1)],
  }},
};

function moduleOf(kind, input={}) {
  object(input, `${kind} options`);
  const spec = specifications[kind];
  for (const key of Object.keys(input)) if (!['id', 'name'].includes(key) && !own(spec.fields, key)) throw new Error(`Unknown ${kind} option: ${key}`);
  const id = own(input, 'id') ? input.id : spec.id;
  const name = own(input, 'name') ? input.name : spec.name;
  if (!safeId(id)) throw new Error('Module id must be a safe 1–48 character layer id');
  if (typeof name !== 'string' || name.length > 120) throw new Error('Module name must be a string of at most 120 characters');
  const options = Object.fromEntries(Object.entries(spec.fields).map(([key, [fallback, validate]]) => [key, validate(own(input, key) ? input[key] : fallback, `${kind}.${key}`)]));
  const end = value => Array.isArray(value) ? value[1] : value;
  return {kind, id, name, options, duration:end(options.delay) + end(options.life)};
}

/** Finite indexed burst. Values use seconds, pixels and pixels/second, not frame steps. */
export const emberBurst = options => moduleOf('emberBurst', options);
/** Finite delayed puffs, not a continuous emitter or owner-end/drain simulation. */
export const smokePuff = options => moduleOf('smokePuff', options);
export const flash = options => moduleOf('flash', options);

// These functions are embedded into source text. Their only external dependency is fx.
function drawEmbers(p, t, {seed}, o) {
  const {rand, hex} = fx;
  const s = (seed + o.seedOffset) >>> 0;
  const sample = (r, i, channel) => r[0] + (r[1] - r[0]) * rand(s, i, channel);
  for (let i = 0; i < o.count; i++) {
    const age = t - sample(o.delay, i, 23), life = sample(o.life, i, 20), q = age / life;
    if (age < 0 || q >= 1) continue;
    const angle = sample(o.angle, i, 21), speed = sample(o.speed, i, 22);
    const vx = Math.cos(angle) * speed, vy = Math.sin(angle) * speed - o.lift;
    const x = vx * age, y = vy * age + .5 * o.gravity * age * age;
    const alpha = Math.pow(1 - q, .55) * o.opacity, size = sample(o.size, i, 24);
    const c = hex(o.colors[Math.min(o.colors.length - 1, Math.floor(q * o.colors.length))]);
    if (o.streak > 0) p.line(x - vx * o.streak, y - (vy + o.gravity * age) * o.streak, x, y, c, alpha);
    if (size <= 1) p.dot(x, y, c, alpha); else p.disc(x, y, size * .5, c, alpha);
    if (i % 5 === 0) p.dot(x + size, y, c, alpha * .8);
    if (i % 4 === 0 && o.glowSize > 0) p.glow(x, y, o.glowSize, hex(o.glowColor), alpha * o.glowOpacity);
  }
}

function drawSmoke(p, t, {seed}, o) {
  const {rand, hex, TAU} = fx;
  const s = (seed + o.seedOffset) >>> 0;
  const sample = (r, i, channel) => r[0] + (r[1] - r[0]) * rand(s, i, channel);
  for (let i = 0; i < o.count; i++) {
    const age = t - sample(o.delay, i, 10), life = sample(o.life, i, 11), q = age / life;
    if (age < 0 || q >= 1) continue;
    const theta = rand(s, i, 12) * TAU, r = sample(o.radius, i, 13);
    const x = Math.cos(theta) * r * (.3 + q) + Math.sin(i * 2) * q * o.drift;
    const y = Math.sin(theta) * r * .55 - sample(o.speed, i, 15) * age;
    const size = sample(o.size, i, 14) * (1 + q * o.growth);
    const fadeIn = o.fadeIn === 0 ? 1 : Math.min(1, age / o.fadeIn);
    const alpha = fadeIn * Math.pow(1 - q, 1.3) * o.opacity;
    p.disc(x, y, size, hex(o.colors[i % o.colors.length]), d => alpha * (1 - d * .45));
    p.disc(x - 2, y - 2, size * .62, hex(o.highlightColor), alpha * o.highlightOpacity);
  }
}

function drawFlash(p, t, ctx, o) {
  const q = (t - o.delay) / o.life;
  if (q < 0 || q >= 1) return;
  const alpha = (1 - q) * o.opacity;
  p.glow(0, 0, o.size * (1.2 + q * 2.2), fx.hex(o.glowColor), alpha * o.glowOpacity);
  p.ring(0, 0, o.size * (.3 + q * 2.6), Math.max(1, o.size * .2), fx.hex(o.ringColor), alpha);
  p.disc(0, 0, Math.max(.5, o.size * (1 - q)), fx.hex(o.color), alpha);
}
const drawers = {emberBurst:drawEmbers, smokePuff:drawSmoke, flash:drawFlash};

function normalizeModules(modules) {
  if (!Array.isArray(modules) || modules.length < 1 || modules.length > PARTICLE_MODULE_LIMITS.modules) throw new Error('Use 1–24 particle modules');
  const ids = new Set();
  let particles = 0;
  return modules.map(input => {
    object(input, 'Particle module');
    if (!own(specifications, input.kind)) throw new Error('Unknown particle module kind');
    for (const key of Object.keys(input)) if (!['kind', 'id', 'name', 'options', 'duration'].includes(key)) throw new Error(`Unknown module field: ${key}`);
    object(input.options, 'Particle module options');
    if (own(input.options, 'id') || own(input.options, 'name')) throw new Error('Module identity belongs outside options');
    const module = moduleOf(input.kind, {...input.options, id:input.id, name:input.name});
    if (input.duration !== module.duration) throw new Error('Module duration must match delay + maximum life');
    if (ids.has(module.id)) throw new Error('Particle module ids must be unique');
    ids.add(module.id);
    particles += module.options.count ?? 1;
    if (particles > PARTICLE_MODULE_LIMITS.particles) throw new Error('Particle modules exceed the 512 particle budget');
    return module;
  });
}

/** Produces standalone, editable source; no helper import is needed to load the saved project. */
export function createParticleSource(modules, {fixedSeed} = {}) {
  const context = fixedSeed === undefined ? 'ctx' : '{...ctx, seed:' + number(fixedSeed,'fixedSeed',0,4294967295,true) + '}';
  const normalized = normalizeModules(modules);
  const layers = normalized.map(module => {
    const identity = JSON.stringify({id:module.id, name:module.name, sourceDuration:module.duration, sourceLoop:false});
    return `(() => {\nconst options = ${JSON.stringify(module.options)};\nconst drawModule = ${drawers[module.kind].toString()};\nreturn {...${identity}, draw(p, t, ctx) { drawModule(p, t, ${context}, options); }};\n})()`;
  });
  return `// Deterministic particle modules v1. Source is authoritative; metadata is an authoring record.\nreturn {layers:[\n${layers.join(',\n')}\n]};`;
}

/** Builds a portable one-shot Effect Project. Explicit duration cannot truncate a module. */
export function createParticleProject(modules, options={}) {
  object(options, 'Particle project options');
  const allowed = ['id', 'name', 'width', 'height', 'duration', 'fps', 'seed', 'params', 'layers', 'layerOrder'];
  for (const key of Object.keys(options)) if (!allowed.includes(key)) throw new Error(`Unknown particle project option: ${key}`);
  const normalized = normalizeModules(modules), fps = own(options, 'fps') ? options.fps : 30;
  number(fps, 'fps', 1, 120);
  const lastEnd = Math.max(...normalized.map(module => module.duration));
  const duration = own(options, 'duration') ? options.duration : Math.ceil(lastEnd * fps - 1e-9) / fps;
  number(duration, 'duration', 1 / 120, 30);
  if (duration + 1e-9 < lastEnd) throw new Error('Project duration cannot truncate particle lifetimes');
  const project = {
    schema:SCHEMA, id:'particle-burst', name:'Particle burst', width:160, height:160,
    seed:42, params:{intensity:1, scale:1, angle:0}, layers:{},
    ...structuredClone(options), duration, fps, loop:false,
    source:createParticleSource(normalized),
    particleModules:{schema:PARTICLE_MODULE_SCHEMA, modules:normalized},
  };
  return validateProject(project);
}
