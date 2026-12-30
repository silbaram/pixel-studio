/** Optional, read-only source-contract check. Node 24+; no Ferrum dependency is installed.
 * This validates authored data and the public consumer API with mocked native
 * calls against a supplied checkout, not Wasm/GPU rendering.
 * Usage: node tools/check-ferrum.mjs --repo /path/to/ferrum2d
 */
import * as nodeModule from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { PRESETS, createProject, createEventProjects, buildAtlas, createFerrumBundle, createFerrumVfxEventAdapter, FERRUM_TARGET } from '../src/core/index.js';

const args = process.argv.slice(2);
const repoIndex = args.indexOf('--repo');
if (args.includes('--help') || repoIndex < 0 || !args[repoIndex + 1]) {
  console.log('Usage: node tools/check-ferrum.mjs --repo /path/to/ferrum2d\nNode 24+ required. Reads the supplied trusted checkout; does not build or modify it.');
  process.exit(args.includes('--help') ? 0 : 2);
}
if (Number(process.versions.node.split('.')[0]) < 24 || typeof nodeModule.registerHooks !== 'function' ||
    typeof nodeModule.stripTypeScriptTypes !== 'function') {
  throw new Error('The Ferrum source checker requires Node 24+ with module.registerHooks and TypeScript transform support. The studio itself still supports Node 20+.');
}
const repo = resolve(args[repoIndex + 1]);
const sourceRoot = resolve(repo, 'packages/ferrum-web/src');
if (!existsSync(resolve(sourceRoot, 'sceneAuthoringDocument.ts'))) {
  throw new Error(`Expected a Ferrum2D source checkout at ${repo}`);
}

// Read HEAD in the checkout's own environment. Do not override Git's ownership
// checks. A source archive inside another repository must not inherit its HEAD.
function checkoutRevision(root) {
  const wsl = process.platform === 'win32' && /^\\\\(?:wsl\.localhost|wsl\$)\\([\w.-]+)\\(.+)$/i.exec(root);
  const path = wsl ? '/' + wsl[2].replaceAll('\\', '/') : root;
  const args = ['--no-optional-locks', '-C', path, 'rev-parse', '--show-prefix', 'HEAD'];
  const git = spawnSync(wsl ? 'wsl.exe' : 'git',
    wsl ? ['--distribution', wsl[1], '--exec', 'git', ...args] : args,
    { encoding: 'utf8', timeout: 15000, windowsHide: true });
  const observedCommit = git.status === 0 ? /^\r?\n([a-f0-9]{40})\s*$/.exec(git.stdout)?.[1] ?? null : null;
  const matchesPinnedTarget = observedCommit === null ? null : observedCommit === FERRUM_TARGET.commit;
  const commitStatus = observedCommit === null ? 'unknown' : matchesPinnedTarget ? 'match' : 'mismatch';
  const reason = git.error?.code || git.stderr?.trim().split(/\r?\n/)[0] || 'Not a Git checkout root with a readable HEAD';
  if (!matchesPinnedTarget) console.error('Ferrum target ' + commitStatus + ': expected ' + FERRUM_TARGET.commit +
    ', observed ' + (observedCommit ?? reason) + '. Checking supplied sources only.');
  return { expectedCommit: FERRUM_TARGET.commit, observedCommit, matchesPinnedTarget, commitStatus,
    ...(observedCommit === null ? { commitDiagnostic: reason } : {}) };
}
const revision = checkoutRevision(repo);

// Ferrum source uses build-time .js specifiers and TS parameter properties.
// Transform only this SDK in memory, independent of the CLI's strip-only default.
const sourcePrefix = pathToFileURL(sourceRoot).href + '/';
const hooks = nodeModule.registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (error.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.') && context.parentURL?.startsWith(sourcePrefix)) {
        const url = new URL(specifier, context.parentURL).href;
        const candidate = url.endsWith('.js') ? `${url.slice(0, -3)}.ts` : `${url}.ts`;
        if (candidate.startsWith(sourcePrefix) && existsSync(fileURLToPath(candidate))) {
          return { url: candidate, shortCircuit: true };
        }
      }
      throw error;
    }
  },
  load(url, context, nextLoad) {
    if (!url.startsWith(sourcePrefix) || !url.endsWith('.ts')) return nextLoad(url, context);
    const source = nodeModule.stripTypeScriptTypes(readFileSync(fileURLToPath(url), 'utf8'),
      { mode: 'transform', sourceUrl: url });
    return { format: 'module', source, shortCircuit: true };
  },
});

let phase = 'loading Ferrum TypeScript sources';
try {
  const fromSource = name => import(pathToFileURL(resolve(sourceRoot, name)).href);
  const { resolveSceneAuthoringDocument } = await fromSource('sceneAuthoringDocument.ts');
  const { resolveDataSceneComponentsSpec } = await fromSource('dataSceneComponents.ts');
  const { resolveDataSceneSpriteAnimationSet } = await fromSource('dataSceneSpriteAnimation.ts');
  const { createDataSceneRuntimeTarget, attachDataSceneRuntimeEngineAdapter } = await fromSource('dataSceneRuntimeTarget.ts');
  const { decodeGameplayEvents } = await fromSource('gameplayEventDecoder.ts');
  const eventProjects = createEventProjects();
  const scenarios = [
    ...PRESETS.map(preset => createProject(preset.id)),
    { ...createProject(), duration: 0.1001 },
    eventProjects.body, eventProjects.trail,
  ];
  const checks = scenarios.map(project => {
    phase = `checking ${project.id} (${project.duration}s)`;
    const atlas = buildAtlas(project);
    const bundle = createFerrumBundle(atlas);
    resolveSceneAuthoringDocument(bundle.previewScene);
    const { visual } = resolveDataSceneComponentsSpec(bundle.components);
    assert.equal(visual.width, project.width);
    assert.equal(visual.height, project.height);
    assert.equal(visual.originX, atlas.metadata.meta.vfx.pivot.x / project.width);
    assert.equal(visual.originY, atlas.metadata.meta.vfx.pivot.y / project.height);
    const animation = resolveDataSceneSpriteAnimationSet(bundle.components.visual.animationSet);
    assert.deepEqual(visual.animationSet, animation);
    const { clips: [clip], initialClip } = animation;
    assert.equal(initialClip, 0);
    assert.equal(clip.id, initialClip);
    assert.equal(clip.emitEvents, true);
    assert.equal(clip.loop, !!project.loop);
    assert.deepEqual(clip.frameDurationsMs, atlas.metadata.frames.map(f => f.duration));
    assert.ok(Math.abs(clip.frameDurationsMs.reduce((sum, ms) => sum + ms, 0) - project.duration * 1000) < 1e-6,
      'The clip must retain the entire duration, including a merged sub-millisecond remainder');
    assert.deepEqual(clip.frames, atlas.metadata.frames.map(({frame: {x, y, w, h}}) => ({
      u0: x / atlas.width, v0: y / atlas.height, u1: (x + w) / atlas.width, v1: (y + h) / atlas.height,
    })));
    return {
      project: project.id,
      durationSeconds: project.duration,
      frameCount: atlas.metadata.frames.length,
      passed: true,
    };
  });
  // The real public TypeScript target compiles our instances into native spawn
  // requests. Only the final native calls are recorded here; no Wasm/GPU claim.
  phase = 'checking the public runtime target and gameplay event decoder';
  const nativeSpawns = [], stopped = [], moved = [], rotated = [];
  let sceneActivations = 0, overflowCallbacks = 0;
  const engine = {
    despawnPhysicsEntity(handle) { stopped.push({ ...handle }); return true; },
    setPhysicsBodyPosition(handle, x, y) { moved.push({ ...handle, x, y }); return true; },
    setPhysicsBodyRotation(handle, angle) { rotated.push({ ...handle, angle }); return true; },
  };
  attachDataSceneRuntimeEngineAdapter(engine, {
    useDataScene() { sceneActivations++; },
    textureId() { return 42; },
    spawnDataSceneEntity(request) {
      nativeSpawns.push(request);
      return { entityId: 100 + nativeSpawns.length, entityGeneration: 7 };
    },
  });
  const roleAssets = Object.fromEntries(Object.entries(eventProjects).map(([role, project]) => [
    role, createFerrumBundle(buildAtlas(project), { role, ...(role === 'trail' ? { nominalLength: 84 } : {}) }),
  ]));
  const consumer = createFerrumVfxEventAdapter({
    engine, createDataSceneRuntimeTarget,
    assets: roleAssets,
    textureId: () => 42, dataSceneActive: true,
    onOverflow() { overflowCallbacks++; },
  });
  const event = (type, sequence, extra = {}) => ({
    eventId: `contract-${sequence}`, type, sequence,
    origin: 'gameplay', entityId: 9, generation: 3, ...extra,
  });
  assert.equal(consumer.dispatch(event('shot', 1, { x: 4, y: 8 })).accepted, true);
  assert.equal(sceneActivations, 0, 'An event must never switch/reset the game scene');
  assert.equal(nativeSpawns[0].textureId, 42);
  assert.notEqual(nativeSpawns[0].colliderType, 0, 'Public authoring requires a disabled collider for a movable body');
  assert.equal(nativeSpawns[0].colliderEnabled, false);
  assert.equal(nativeSpawns[0].body.type, 'kinematic');
  assert.equal(nativeSpawns[0].animationSet.clips[0].emitEvents, true);
  assert.equal(nativeSpawns[0].animationSet.clips[0].loop, true);
  consumer.dispatch(event('move', 2, { x: 14, y: 18 }));
  assert.deepEqual(moved.at(-1), { entityId: 101, entityGeneration: 7, x: 14, y: 18 });
  assert.ok(Math.abs(rotated.at(-1).angle - Math.PI / 4) < 1e-12);
  assert.equal(nativeSpawns[1].x, 9);
  assert.equal(nativeSpawns[1].y, 13);
  assert.equal(nativeSpawns[1].colliderType, 0);
  assert.ok(Math.abs(nativeSpawns[1].spriteWidth - 96 * Math.sqrt(200) / 84) < 1e-10,
    'Trail scale must use its authored length, excluding transparent canvas margin');
  consumer.dispatch(event('hit', 3, { confirmed: true, x: 14, y: 18 }));
  assert.deepEqual(stopped, [{ entityId: 101, entityGeneration: 7 }]);
  assert.equal(consumer.snapshot().bodies.length, 0);
  assert.equal(consumer.snapshot().trails.length, 1);
  assert.equal(consumer.snapshot().impacts.length, 1);
  const nativeEvents = rows => ({ gameplayEvents: decodeGameplayEvents({
    buffer: new Uint32Array(rows.flat()), eventCount: rows.length, u32sPerEvent: 8,
  }) });
  consumer.onFrame(nativeEvents([
    [13, 103, 6, 0, 0, 0, 0, 0],
    [13, 103, 7, 0, 0, 1, 0, 0],
  ]));
  assert.equal(consumer.snapshot().impacts.length, 1, 'Stale generation or wrong clip must not complete a current visual');
  const completion = consumer.onFrame(nativeEvents([
    [13, 103, 7, 0, 0, 0, 0, 0],
    [14, 0, 0, 0, 0, 0, 0, 0],
  ]));
  assert.equal(completion.completed, 1, 'The native decoder supplies the exact public completion shape');
  assert.equal(consumer.snapshot().impacts.length, 0);
  assert.equal(consumer.snapshot().trails.length, 1, 'Body/impact completion must preserve independent trails');
  assert.equal(overflowCallbacks, 1);
  consumer.clear();
  assert.equal(consumer.size, 0);
  assert.equal(sceneActivations, 0);
  consumer.dispose();
  assert.throws(() => consumer.dispatch(event('shot', 4, { x: 0, y: 0 })), /disposed/);
  console.log(JSON.stringify({
    passed: true,
    runtime: process.version,
    ...revision,
    checks,
    consumerSourceContract: {
      passed: true,
      checked: ['public target spawn', 'kinematic move', 'noncolliding trail', 'hit body cleanup', 'generation/clip guarded completion', 'independent trail lifetime', 'overflow reporting', 'clear/dispose', 'no scene reset'],
      nativeCallsMocked: true,
    },
    limitations: [
      'Source schema and public target/decoder validation with mocked native calls only; no Wasm, GPU, browser, or installed-package compatibility claim.',
      'The supplied checkout is read-only. No Ferrum dependency is installed or modified.',
    ],
  }, null, 2));
} catch (error) {
  console.error(`Ferrum source check failed while ${phase} (Node ${process.version}).`);
  throw error;
} finally {
  hooks.deregister();
}
