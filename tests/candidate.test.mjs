import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, stat, symlink, mkdir, readdir, open } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { reviewCandidate, recordDecision, validateCandidate } from '../tools/review-candidate.mjs';
import { SCHEMA, renderProject, buildAtlas, composeProjects } from '../src/core/index.js';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const candidate = () => ({ schema: SCHEMA, id: 'tiny-burst', name: 'Tiny burst', width: 24, height: 24, fps: 8, duration: 0.5, seed: 4, loop: false, params: { intensity: 1, scale: 1, angle: 0 }, layers: {}, source: "return { layers: [{ id: 'core', draw(p,t,{duration}) { if(t < duration * 0.8) { p.dot(0,0,fx.hex('#77aaff')); p.glow(0,0,3,fx.hex('#3344ff'),0.2); } } }] };" });
async function setup(project = candidate()) {
  const root = await mkdtemp(join(tmpdir(), 'vfx-candidate-'));
  await writeFile(join(root, 'input.json'), JSON.stringify(project));
  return { root, project: 'input.json', out: 'review' };
}
async function load(root, path) { return JSON.parse(await readFile(join(root, path), 'utf8')); }
async function decisionInput(options, overrides = {}) {
  const review = await load(options.root, `${options.out}/review-template.json`);
  Object.assign(review, { decision: 'accepted', reviewer: 'Automated test fixture (not a real visual approval)', inspectedArtifacts: [review.requiredContactSheet], observations: { silhouette: 'Fixture attestation only', timing: 'Fixture attestation only', contrast: 'Fixture attestation only', edgesAndEnding: 'Fixture attestation only', originalAndEnlargedScale: 'Fixture attestation only' }, playback: { inspected: true, note: 'Fixture attestation only' }, reasons: ['Fixture exercises decision validation; not a shipped approval.'] }, overrides);
  await writeFile(join(options.root, 'decision.json'), JSON.stringify(review));
  return { root: options.root, package: options.out, decision: 'decision.json' };
}
function decodePNG(bytes) {
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  let offset = 8, width, height; const data = [];
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset), type = bytes.toString('ascii', offset + 4, offset + 8), body = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); }
    if (type === 'IDAT') data.push(body);
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(data)), rgba = Buffer.alloc(width * height * 4), stride = width * 4;
  assert.equal(raw.length, (stride + 1) * height);
  for (let y = 0; y < height; y++) {
    assert.equal(raw[y * (stride + 1)], 1);
    for (let x = 0; x < stride; x++) rgba[y * stride + x] = (raw[y * (stride + 1) + 1 + x] + (x >= 4 ? rgba[y * stride + x - 4] : 0)) & 255;
  }
  return { width, height, rgba };
}

test('untrusted candidate creates a source-review package without running source', async () => {
  const options = await setup({ ...candidate(), source: "throw new Error('MUST NOT EXECUTE');" });
  const result = await reviewCandidate(options);
  assert.equal(result.status, 'source-review-required'); assert.equal(result.automatedChecksPassed, null);
  assert.equal(result.contactSheet, null); assert.equal(result.report.sourceExecuted, false);
  const files = await readdir(join(options.root, options.out));
  assert.deepEqual(files.sort(), ['manifest.json', 'report.json', 'review-template.json', 'tiny-burst.source.js', 'tiny-burst.vfx.json']);
  const decision = await decisionInput(options);
  await assert.rejects(recordDecision(decision), /Acceptance requires a rendered/);
  await assert.rejects(stat(join(options.root, options.out, 'accepted.json')));
});

test('finite metadata, UTF-8 source bytes, frame and atlas budgets reject before any writes or source execution', async () => {
  for (const modify of [
    p => { p.width = 23.5; }, p => { p.id = '../outside'; }, p => { p.seed = -1; },
    p => { p.duration = 30; p.fps = 120; }, p => { p.width = 512; p.height = 512; p.duration = 8; p.fps = 24; },
    p => { p.params = []; }, p => { p.loop = 'false'; }, p => { p.layers = { a: { enabled: 1 } }; },
    p => { p.source = '// ' + '한'.repeat(40000); },
  ]) {
    const p = candidate(); modify(p); const options = await setup(p);
    await assert.rejects(reviewCandidate({ ...options, trustSource: true }));
    assert.deepEqual(await readdir(options.root), ['input.json']);
  }
  const options = await setup();
  const text = (await readFile(join(options.root, 'input.json'), 'utf8')).replace('"seed":4', '"seed":1e999');
  await writeFile(join(options.root, 'input.json'), text);
  await assert.rejects(reviewCandidate(options), /finite/); assert.deepEqual(await readdir(options.root), ['input.json']);
  assert.throws(() => validateCandidate({ ...candidate(), metadata: { nested: Infinity } }), /finite/);
});

test('input/output traversal and symlink escapes are rejected without writing or executing', async () => {
  const options = await setup();
  await assert.rejects(reviewCandidate({ ...options, out: '../escape' }), /inside/);
  await assert.rejects(reviewCandidate({ ...options, project: '../input.json' }), /inside/);
  const external = await mkdtemp(join(tmpdir(), 'vfx-outside-'));
  await writeFile(join(external, 'other.json'), JSON.stringify(candidate()));
  await symlink(external, join(options.root, 'linked'));
  await assert.rejects(reviewCandidate({ ...options, project: 'linked/other.json' }), /Symlink/);
  await assert.rejects(reviewCandidate({ ...options, out: 'linked/escaped' }), /Symlink/);
  await symlink(join(options.root, 'input.json'), join(options.root, 'alias.json'));
  await assert.rejects(reviewCandidate({ ...options, project: 'alias.json' }), /Symlink/);
  await mkdir(join(options.root, 'occupied'));
  await assert.rejects(reviewCandidate({ ...options, out: 'occupied' }), /already exists/);
  assert.deepEqual(await readdir(external), ['other.json']);
});

test('trusted render emits exact atlas and contact pixels, provenance, times, bounds and pending visual review', async () => {
  const project = candidate(), options = await setup(project);
  const result = await reviewCandidate({ ...options, trustSource: true });
  assert.equal(result.status, 'awaiting-visual-review'); assert.equal(result.automatedChecksPassed, true); assert.equal(result.visualApproval, 'pending');
  assert.equal(result.report.deterministic.passed, true); assert.equal(result.report.blankEnd.passed, true);
  assert.equal(result.report.frames.length, 4); assert.equal(result.report.timing.durationMs, 500);
  assert.equal(result.report.clipping.passed, true); assert.equal(result.report.content.nonemptyFrames, 4);
  const manifest = await load(options.root, `${options.out}/manifest.json`);
  for (const file of manifest.files) {
    const bytes = await readFile(join(options.root, options.out, file.path));
    assert.equal(bytes.length, file.bytes); assert.equal(hash(bytes), file.sha256);
  }
  assert.equal(hash((await load(options.root, `${options.out}/${manifest.sourceProject}`)).source), manifest.sourceSha256);
  for (const pass of ['composite', 'color', 'light']) {
    const png = decodePNG(await readFile(join(options.root, options.out, `tiny-burst.${pass}.png`)));
    assert.equal(hash(png.rgba), hash(buildAtlas(project, { pass }).rgba));
  }
  const contact = decodePNG(await readFile(join(options.root, result.contactSheet)));
  const sheet = result.report.contactSheet;
  assert.equal(contact.width, sheet.width); assert.equal(contact.height, sheet.height);
  for (let row = 0; row < sheet.rows.length; row++) for (const { index, time } of sheet.columns) {
    const expected = renderProject(project, time, sheet.rows[row]).rgba;
    for (let y = 0; y < project.height; y++) assert.deepEqual(contact.rgba.subarray(((row * project.height + y) * contact.width + index * project.width) * 4, ((row * project.height + y) * contact.width + (index + 1) * project.width) * 4), Buffer.from(expected.subarray(y * project.width * 4, (y + 1) * project.width * 4)));
  }
  await assert.rejects(stat(join(options.root, options.out, 'accepted.json')));
});

test('worker timeout and source failures leave reviewable failure packages, and next run recovers', async () => {
  const options = await setup({ ...candidate(), source: 'while(true) {}' });
  const timeout = await reviewCandidate({ ...options, trustSource: true, timeoutMs: 150 });
  assert.equal(timeout.status, 'execution-failed'); assert.equal(timeout.report.error.code, 'WORKER_TIMEOUT'); assert.equal(timeout.contactSheet, null);
  const broken = { ...candidate(), source: 'return { layers: [' };
  await writeFile(join(options.root, 'input.json'), JSON.stringify(broken));
  const error = await reviewCandidate({ ...options, out: 'syntax', trustSource: true });
  assert.equal(error.report.error.code, 'SOURCE_EXECUTION_FAILED');
  await writeFile(join(options.root, 'input.json'), JSON.stringify({ ...candidate(), source: 'process.exit(7);' }));
  const exit = await reviewCandidate({ ...options, out: 'exit', trustSource: true }); assert.equal(exit.report.error.code, 'WORKER_EXIT');
  await writeFile(join(options.root, 'input.json'), JSON.stringify(candidate()));
  const good = await reviewCandidate({ ...options, out: 'recovered', trustSource: true }); assert.equal(good.automatedChecksPassed, true);
});

test('stateful source, empty output and edge occupancy fail automatic checks without visual approval', async () => {
  for (const [source, field] of [
    ["let x=0; return {layers:[{id:'a', draw(p){p.dot((x++%8)-4,0,fx.hex('#ffffff'));}}]};", 'deterministic'],
    ["return {layers:[{id:'a', draw(){}}]};", 'content'],
    ["return {layers:[{id:'a', draw(p){p.dot(-12,0,fx.hex('#ffffff'));}}]};", 'clipping'],
  ]) {
    const options = await setup({ ...candidate(), source });
    const result = await reviewCandidate({ ...options, trustSource: true });
    assert.equal(result.status, 'automated-checks-failed'); assert.equal(result.report[field].passed, false); assert.equal(result.visualApproval, 'pending');
    await assert.rejects(recordDecision(await decisionInput(options)), /Acceptance requires/);
  }
});

test('acceptance requires actual-PNG and playback attestations, concrete observations and matching revision hashes', async () => {
  const options = await setup(); await reviewCandidate({ ...options, trustSource: true });
  for (const [overrides, pattern] of [
    [{ inspectedArtifacts: [] }, /actual contact PNG/], [{ observations: {} }, /visual observation/],
    [{ playback: { inspected: false } }, /playback/], [{ reasons: [] }, /reasons/],
    [{ sourceSha256: '0'.repeat(64) }, /sourceSha256/], [{ projectSha256: '0'.repeat(64) }, /projectSha256/],
    [{ manifestSha256: '0'.repeat(64) }, /manifest hash/],
  ]) await assert.rejects(recordDecision(await decisionInput(options, overrides)), pattern);
  const result = await recordDecision(await decisionInput(options)); assert.equal(result.status, 'accepted');
  const accepted = await load(options.root, result.artifact); assert.equal(accepted.evidence.contactSheet, 'tiny-burst.contact.png');
  await assert.rejects(recordDecision(await decisionInput(options)), /already has a decision/);
});

test('tampered PNG/project and traversal manifest cannot be accepted', async () => {
  for (const file of ['tiny-burst.contact.png', 'tiny-burst.vfx.json']) {
    const options = await setup(); await reviewCandidate({ ...options, trustSource: true });
    const input = await decisionInput(options); await writeFile(join(options.root, options.out, file), 'tampered');
    await assert.rejects(recordDecision(input), /hash mismatch/);
  }
  const options = await setup(); await reviewCandidate({ ...options, trustSource: true });
  const manifest = await load(options.root, `${options.out}/manifest.json`); manifest.files[0].path = '../input.json';
  await writeFile(join(options.root, options.out, 'manifest.json'), JSON.stringify(manifest));
  const input = await decisionInput(options, { manifestSha256: hash(await readFile(join(options.root, options.out, 'manifest.json'))) });
  await assert.rejects(recordDecision(input), /Unsafe/);
});

test('revision decision captures concrete next changes and cannot coexist with an acceptance', async () => {
  const options = await setup(); await reviewCandidate({ ...options, trustSource: true });
  await assert.rejects(recordDecision(await decisionInput(options, { decision: 'revise', revisionPlan: '' })), /revisionPlan/);
  const result = await recordDecision(await decisionInput(options, { decision: 'revise', revisionPlan: 'Reduce the bright core and lengthen its final decay.' }));
  assert.equal(result.status, 'revise'); assert.equal(result.artifact, 'review/revision-request.json');
  await assert.rejects(recordDecision(await decisionInput(options)), /already has a decision/);
});

test('CLI requires trust flag to execute and rejects malformed options before creating output', async () => {
  const options = await setup({ ...candidate(), source: "throw new Error('not reviewed');" });
  const cli = fileURLToPath(new URL('../tools/review-candidate.mjs', import.meta.url));
  const outputPath = join(options.root, 'cli-stdout.txt');
  async function run(...args) {
    const output = await open(outputPath, 'w');
    try {
      const child = spawnSync(process.execPath, [cli, '--root', options.root, ...args], {
        stdio: ['ignore', output.fd, 'ignore'],
      });
      assert.ifError(child.error);
      return { status: child.status, stdout: await readFile(outputPath, 'utf8') };
    } finally {
      await output.close();
    }
  }
  const safe = await run('--project', 'input.json', '--out', 'safe');
  assert.equal(safe.status, 0);
  assert.equal(JSON.parse(safe.stdout).status, 'source-review-required');
  const executed = await run('--project', 'input.json', '--out', 'executed', '--trust-source');
  assert.equal(executed.status, 1);
  assert.equal(JSON.parse(executed.stdout).status, 'execution-failed');
  const bad = await run('--project', 'input.json', '--out', 'bad', '--memory-mb', 'NaN');
  assert.equal(bad.status, 1);
  await assert.rejects(stat(join(options.root, 'bad')));
  assert.equal((await run('--project', 'input.json', '--project', 'input.json')).status, 1);
});

test('worker heap exhaustion is reported and a fresh worker recovers', async () => {
  const options = await setup({ ...candidate(), source: "const allocations=[]; while(true) allocations.push(new Array(10000).fill('heap-budget-test'));" });
  const result = await reviewCandidate({ ...options, trustSource: true, memoryMb: 16, timeoutMs: 5000 });
  assert.equal(result.status, 'execution-failed'); assert.equal(result.report.error.code, 'ERR_WORKER_OUT_OF_MEMORY');
  await writeFile(join(options.root, 'input.json'), JSON.stringify(candidate()));
  const recovery = await reviewCandidate({ ...options, out: 'after-memory-failure', trustSource: true });
  assert.equal(recovery.automatedChecksPassed, true);
});

test('generated nonfinite metadata fails without silently serializing to null', async () => {
  const options = await setup({ ...candidate(), source: "return {layers:[{id:'a',draw(p,t,ctx){ctx.params.invalid=Infinity;}}]};" });
  const result = await reviewCandidate({ ...options, trustSource: true });
  assert.equal(result.status, 'execution-failed'); assert.match(result.report.error.message, /finite/);
  await assert.rejects(stat(join(options.root, options.out, 'tiny-burst.composite.png')));
});

test('project metadata revisions have distinct hashes even with identical source', async () => {
  const project = candidate(), options = await setup(project);
  const first = await reviewCandidate({ ...options, trustSource: true });
  const firstInput = await decisionInput(options);
  project.layers = { core: { x: 2 } }; await writeFile(join(options.root, 'input.json'), JSON.stringify(project));
  const next = await reviewCandidate({ ...options, out: 'next', trustSource: true });
  assert.equal(first.sourceSha256, next.sourceSha256); assert.notEqual(first.projectSha256, next.projectSha256);
  await assert.rejects(recordDecision({ ...firstInput, package: 'next' }), /projectSha256/);
});

test('concurrent reviewers cannot write conflicting immutable decisions', async () => {
  const options = await setup(); await reviewCandidate({ ...options, trustSource: true });
  const acceptedInput = await decisionInput(options);
  await writeFile(join(options.root, 'accept.json'), await readFile(join(options.root, 'decision.json')));
  await decisionInput(options, { decision: 'revise', revisionPlan: 'Reduce brightness before accepting.' });
  await writeFile(join(options.root, 'revise.json'), await readFile(join(options.root, 'decision.json')));
  const results = await Promise.allSettled([
    recordDecision({ ...acceptedInput, decision: 'accept.json' }),
    recordDecision({ ...acceptedInput, decision: 'revise.json' }),
  ]);
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
  const files = await readdir(join(options.root, options.out));
  assert.equal(files.filter(file => ['accepted.json', 'revision-request.json'].includes(file)).length, 1);
  assert.ok(files.includes('decision.json'));
});


test('composition candidates retain child source, keyframes and metadata within JSON budgets', async () => {
  const child = candidate();
  const project = composeProjects([
    { id: 'flight', name: 'Flight', project: child, start: 0, tracks: { x: [{ time: 0, value: -4 }, { time: 0.5, value: 4 }] } },
    { id: 'impact', name: 'Impact', project: child, start: 0.5 },
  ], { id: 'tiny-composition', width: 64, height: 48, fps: 8, duration: 1 });
  const options = await setup(project);
  const source = await reviewCandidate(options); assert.equal(source.report.sourceExecuted, false);
  const rendered = await reviewCandidate({ ...options, out: 'rendered', trustSource: true });
  assert.equal(rendered.automatedChecksPassed, true); assert.equal(rendered.report.rendererUnchanged, true);
  const metadata = await load(options.root, 'rendered/tiny-composition.composite.json');
  assert.equal(metadata.meta.vfx.composition.groups.length, 2);
  assert.deepEqual(metadata.meta.vfx.layers.flight.tracks.x, project.layers.flight.tracks.x);
  const copied = await load(options.root, 'rendered/tiny-composition.vfx.json');
  assert.equal(copied.composition.inputs[0].project.source, child.source);
  let nested = {}; for (let i = 0; i < 25; i++) nested = { child: nested };
  assert.throws(() => validateCandidate({ ...candidate(), metadata: nested }), /nesting/);
});
