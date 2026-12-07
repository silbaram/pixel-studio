import { constants } from 'node:fs';
import { lstat, realpath, open, mkdir, readFile, readdir } from 'node:fs/promises';
import { dirname, resolve, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { Worker } from 'node:worker_threads';
import { validateProject, frameSchedule, LIMITS } from '../src/core/index.js';

export const CANDIDATE_LIMITS = Object.freeze({ inputBytes: 1024 * 1024, jsonDepth: 20, jsonNodes: 30000, outputFileBytes: 80 * 1024 * 1024, outputBytes: 260 * 1024 * 1024, timeoutMs: 30000, memoryMb: 128 });
const TOOL_ROOT = fileURLToPath(new URL('..', import.meta.url));
const sha256 = value => createHash('sha256').update(value).digest('hex');
const jsonBytes = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const canonical = value => Array.isArray(value) ? `[${value.map(canonical).join(',')}]` : value && typeof value === 'object' ? `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}` : JSON.stringify(value);
const fail = message => { throw new Error(message); };
function assertInside(root, path) {
  const part = relative(root, path);
  if (!part || part === '..' || part.startsWith('..' + sep) || isAbsolute(part)) fail('Path must name an item strictly inside the workspace root');
  return part;
}
async function safePath(root, input, { existing = false, file = false } = {}) {
  if (typeof input !== 'string' || !input || input.includes('\0')) fail('A nonempty local path is required');
  const path = resolve(root, input), part = assertInside(root, path);
  let current = root, missing = false;
  const segments = part.split(sep);
  for (let i = 0; i < segments.length; i++) {
    current = resolve(current, segments[i]);
    let info;
    try { info = await lstat(current); } catch (error) { if (error.code !== 'ENOENT') throw error; missing = true; break; }
    if (info.isSymbolicLink()) fail('Symlink paths are not permitted');
    if (i < segments.length - 1 && !info.isDirectory()) fail('Path ancestor must be a directory');
    if (i === segments.length - 1 && file && !info.isFile()) fail('Input must be a regular file');
  }
  if (existing && missing) fail(`Path does not exist: ${part}`);
  return path;
}
async function workspaceRoot(root = process.cwd()) {
  const path = resolve(root), real = await realpath(path);
  // Do not silently redirect a declared workspace through a symlink.
  if (real !== path) fail('Workspace root must be a canonical, non-symlink path');
  if (!(await lstat(real)).isDirectory()) fail('Workspace root must be a directory');
  return real;
}
async function readBounded(root, input, maxBytes = CANDIDATE_LIMITS.inputBytes) {
  const path = await safePath(root, input, { existing: true, file: true });
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const info = await handle.stat();
    if (!info.isFile() || info.size > maxBytes) fail(`Input exceeds ${maxBytes} byte limit or is not a regular file`);
    const bytes = await handle.readFile();
    if (bytes.length > maxBytes) fail(`Input exceeds ${maxBytes} byte limit`);
    return { path, bytes };
  } finally { await handle.close(); }
}
function validateJSON(value) {
  let nodes = 0;
  const walk = (item, depth) => {
    if (++nodes > CANDIDATE_LIMITS.jsonNodes || depth > CANDIDATE_LIMITS.jsonDepth) fail('JSON metadata exceeds nesting/node budget');
    if (typeof item === 'number' && !Number.isFinite(item)) fail('All metadata numbers must be finite');
    if (!['object', 'string', 'number', 'boolean'].includes(typeof item)) fail('Metadata must contain JSON values only');
    if (item && typeof item === 'object') for (const [key, child] of Object.entries(item)) {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) fail('Unsafe metadata key');
      walk(child, depth + 1);
    }
  };
  walk(value, 0);
}
export function validateCandidate(project) {
  validateJSON(project);
  validateProject(project);
  if (Buffer.byteLength(project.source, 'utf8') > LIMITS.sourceBytes) fail(`source exceeds ${LIMITS.sourceBytes} UTF-8 bytes`);
  if (project.loop !== undefined && typeof project.loop !== 'boolean') fail('loop must be a boolean');
  for (const field of ['layers', 'params']) if (project[field] !== undefined && (!project[field] || typeof project[field] !== 'object' || Array.isArray(project[field]))) fail(`${field} must be an object`);
  if (Object.keys(project.layers ?? {}).length > LIMITS.layers) fail('Layer metadata exceeds layer budget');
  for (const [id, layer] of Object.entries(project.layers ?? {})) {
    if (!/^[a-zA-Z0-9_-]{1,48}$/.test(id) || Array.isArray(layer)) fail('Layer metadata needs safe ids and object values');
    if (layer.enabled !== undefined && typeof layer.enabled !== 'boolean') fail('Layer enabled must be a boolean');
  }
  const schedule = frameSchedule(project), columns = Math.min(8, Math.ceil(Math.sqrt(schedule.length)));
  const width = columns * (project.width + 4), height = Math.ceil(schedule.length / columns) * (project.height + 4);
  if (width > 8192 || height > 8192 || width * height > LIMITS.atlasPixels) fail('Atlas exceeds dimension/memory budget before source execution');
  return { frameCount: schedule.length, atlasWidth: width, atlasHeight: height, atlasPixels: width * height, sourceBytes: Buffer.byteLength(project.source, 'utf8') };
}
function workerOptions(options) {
  const timeoutMs = options.timeoutMs ?? CANDIDATE_LIMITS.timeoutMs, memoryMb = options.memoryMb ?? CANDIDATE_LIMITS.memoryMb;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 120000) fail('timeoutMs must be an integer from 100 to 120000');
  if (!Number.isInteger(memoryMb) || memoryMb < 16 || memoryMb > 512) fail('memoryMb must be an integer from 16 to 512');
  return { timeoutMs, memoryMb };
}
async function runCandidateWorker(project, options = {}) {
  validateCandidate(project);
  const limits = workerOptions(options);
  return new Promise(resolveResult => {
    let finished = false, logBytes = 0;
    const worker = new Worker(new URL('./candidate-worker.mjs', import.meta.url), {
      workerData: { project }, env: {}, execArgv: [], stdout: true, stderr: true,
      resourceLimits: { maxOldGenerationSizeMb: limits.memoryMb, maxYoungGenerationSizeMb: Math.min(32, Math.floor(limits.memoryMb / 4)), stackSizeMb: 4 },
    });
    const finish = async result => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      await worker.terminate();
      resolveResult({ ...result, worker: { ...limits, logBytes, isolation: 'Disposable Node worker thread, not a security sandbox; heap limits exclude ArrayBuffers and total process RSS.' } });
    };
    const timer = setTimeout(() => finish({ ok: false, error: { code: 'WORKER_TIMEOUT', message: `Candidate exceeded ${limits.timeoutMs} ms and its worker was terminated` } }), limits.timeoutMs);
    for (const stream of [worker.stdout, worker.stderr]) stream.on('data', chunk => { logBytes += chunk.byteLength; });
    worker.once('message', message => finish(message));
    worker.once('error', error => finish({ ok: false, error: { code: error.code ?? 'WORKER_ERROR', message: String(error.message).slice(0, 2000) } }));
    worker.once('exit', code => { if (!finished) finish({ ok: false, error: { code: 'WORKER_EXIT', message: `Candidate worker exited before reporting (code ${code})` } }); });
  });
}
async function rendererHashes() {
  const entries = [];
  for (const folder of ['src/core', 'vendor/pixelfx']) for (const name of (await readdir(resolve(TOOL_ROOT, folder))).sort()) {
    if (name.endsWith('.js')) entries.push([`${folder}/${name}`, sha256(await readFile(resolve(TOOL_ROOT, folder, name)))]);
  }
  for (const name of ['tools/review-candidate.mjs', 'tools/candidate-worker.mjs', 'tools/png.mjs']) entries.push([name, sha256(await readFile(resolve(TOOL_ROOT, name)))]);
  return Object.fromEntries(entries);
}
async function ensureNewDirectory(root, path) {
  await safePath(root, path);
  try { await lstat(path); fail('Output directory already exists; use a new revision directory'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const parents = relative(root, dirname(path)).split(sep).filter(Boolean);
  let parent = root;
  for (const segment of parents) {
    parent = resolve(parent, segment);
    try { await mkdir(parent); } catch (error) { if (error.code !== 'EEXIST') throw error; }
    await safePath(root, parent, { existing: true });
  }
  await mkdir(path);
}
async function writeExclusive(root, path, bytes) {
  await safePath(root, path);
  const handle = await open(path, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
  try { await handle.writeFile(bytes); } finally { await handle.close(); }
}
function checkedFiles(files) {
  const paths = new Set(); let total = 0;
  if (!Array.isArray(files) || files.length > 32) fail('Worker file-count budget exceeded');
  return files.map(file => {
    if (!file || typeof file.path !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,120}$/.test(file.path) || paths.has(file.path)) fail('Unsafe or duplicate artifact path');
    paths.add(file.path);
    if (!(file.bytes instanceof Uint8Array)) fail('Invalid artifact bytes');
    const bytes = Buffer.from(file.bytes);
    total += bytes.length;
    if (bytes.length > CANDIDATE_LIMITS.outputFileBytes || total > CANDIDATE_LIMITS.outputBytes) fail('Output byte budget exceeded');
    return { ...file, bytes };
  });
}
const limitations = [
  'Automated checks are not visual approval. Open the actual contact PNG and inspect playback before recording a decision.',
  'Worker timeout and V8 heap limits are failure boundaries, not a security sandbox. Trusted code retains Node capabilities; heap limits do not cap ArrayBuffers or process RSS.',
  'No model, model API, credentials, network call, upload, engine integration, or publication is supplied by this workflow.',
  'Clipping checks detect occupied boundary pixels, not wholly off-canvas geometry. Determinism is observed at sampled times, not proven.',
  'Composite PNG approximates additive light; preserve separate color/light passes. Browser/Ferrum/GPU validation requires separate evidence.',
];
export async function reviewCandidate(options) {
  const root = await workspaceRoot(options.root), { bytes } = await readBounded(root, options.project);
  const project = JSON.parse(bytes.toString('utf8'));
  const budget = validateCandidate(project), limits = workerOptions(options);
  const sourceSha256 = sha256(project.source), projectSha256 = sha256(canonical(project));
  const out = await safePath(root, options.out ?? `artifacts/candidates/${project.id}-${projectSha256.slice(0, 12)}`);
  // Fail before source execution or writes for path collisions/escapes and oversized metadata.
  try { await lstat(out); fail('Output directory already exists; use a new revision directory'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const before = await rendererHashes();
  let rendered = null;
  if (options.trustSource === true) rendered = await runCandidateWorker(project, limits);
  const after = await rendererHashes(), rendererUnchanged = canonical(before) === canonical(after);
  const report = {
    schema: 'vfx-studio/candidate-report@1', project: project.id, sourceSha256, projectSha256,
    sourceExecuted: options.trustSource === true, schemaValidation: { passed: true, budget },
    status: 'source-review-required', automatedChecksPassed: null, visualApproval: 'not-available',
    ...(rendered?.ok ? rendered.report : {}),
    ...(rendered && !rendered.ok ? { status: 'execution-failed', automatedChecksPassed: false, error: rendered.error } : {}),
    rendererUnchanged, worker: rendered?.worker ?? { ...limits, status: 'not-started' },
    limitations,
  };
  if (!rendererUnchanged) { report.status = 'renderer-changed'; report.automatedChecksPassed = false; }
  validateJSON(report);
  const files = checkedFiles([
    { path: `${project.id}.vfx.json`, bytes: jsonBytes(project), mediaType: 'application/json' },
    { path: `${project.id}.source.js`, bytes: Buffer.from(project.source), mediaType: 'text/javascript' },
    ...(rendered?.ok ? rendered.files : []),
    { path: 'report.json', bytes: jsonBytes(report), mediaType: 'application/json' },
  ]);
  const manifest = {
    schema: 'vfx-studio/candidate-manifest@1', project: project.id, sourceSha256, projectSha256,
    sourceProject: `${project.id}.vfx.json`, sourceFile: `${project.id}.source.js`,
    runtime: process.version, rendererSha256: sha256(canonical(before)), rendererFiles: before,
    sourceExecuted: report.sourceExecuted, status: report.status,
    files: files.map(({ path, bytes, mediaType }) => ({ path, bytes: bytes.length, sha256: sha256(bytes), mediaType })),
  };
  const manifestBytes = jsonBytes(manifest);
  const contact = manifest.files.find(file => file.path === report.contactSheet?.path);
  const review = {
    schema: 'vfx-studio/visual-review@1', decision: 'pending', reviewer: '',
    sourceSha256, projectSha256, manifestSha256: sha256(manifestBytes),
    inspectedArtifacts: [], requiredContactSheet: contact ? { path: contact.path, sha256: contact.sha256 } : null,
    observations: { silhouette: '', timing: '', contrast: '', edgesAndEnding: '', originalAndEnlargedScale: '' },
    playback: { inspected: false, note: '' }, reasons: [], revisionPlan: '',
    instructions: 'Open the actual PNG yourself. Record concrete observations and inspectedArtifacts [{path, sha256}]. Never infer visual approval from metrics. For accepted, also inspect animation playback at original/enlarged scale and record how. Set accepted, revise, or rejected; save a separate decision input, then run --package PATH --decision FILE. An attestation is not machine proof of viewing.',
  };
  // Every source/metadata/output budget check above completes before the first filesystem write.
  await ensureNewDirectory(root, out);
  for (const file of files) await writeExclusive(root, resolve(out, file.path), file.bytes);
  await writeExclusive(root, resolve(out, 'manifest.json'), manifestBytes);
  await writeExclusive(root, resolve(out, 'review-template.json'), jsonBytes(review));
  return { out, status: report.status, sourceSha256, projectSha256, automatedChecksPassed: report.automatedChecksPassed, visualApproval: report.visualApproval, manifest: relative(root, resolve(out, 'manifest.json')), contactSheet: contact ? relative(root, resolve(out, contact.path)) : null, report };
}

export async function recordDecision(options) {
  const root = await workspaceRoot(options.root), folder = await safePath(root, options.package, { existing: true });
  if (!(await lstat(folder)).isDirectory()) fail('Package must be a directory');
  const { bytes: manifestBytes } = await readBounded(root, resolve(folder, 'manifest.json'));
  const manifest = JSON.parse(manifestBytes.toString('utf8'));
  validateJSON(manifest);
  if (manifest.schema !== 'vfx-studio/candidate-manifest@1' || !Array.isArray(manifest.files) || manifest.files.length > 32) fail('Invalid candidate manifest');
  const { bytes: decisionBytes } = await readBounded(root, options.decision);
  const decision = JSON.parse(decisionBytes.toString('utf8'));
  validateJSON(decision);
  if (decision.schema !== 'vfx-studio/visual-review@1' || !['accepted', 'revise', 'rejected'].includes(decision.decision)) fail('Decision must be accepted, revise, or rejected');
  for (const field of ['sourceSha256', 'projectSha256']) if (decision[field] !== manifest[field]) fail(`Decision ${field} does not match this revision`);
  if (decision.manifestSha256 !== sha256(manifestBytes)) fail('Decision manifest hash does not match this package');
  const files = new Map(); let total = 0;
  for (const entry of manifest.files) {
    if (!entry || typeof entry.path !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,120}$/.test(entry.path) || files.has(entry.path)) fail('Unsafe or duplicate manifest artifact path');
    if (!Number.isInteger(entry.bytes) || entry.bytes < 0 || entry.bytes > CANDIDATE_LIMITS.outputFileBytes || !/^[a-f0-9]{64}$/.test(entry.sha256)) fail('Invalid manifest size/hash');
    total += entry.bytes; if (total > CANDIDATE_LIMITS.outputBytes) fail('Manifest byte budget exceeded');
    const { bytes } = await readBounded(root, resolve(folder, entry.path), entry.bytes);
    if (bytes.length !== entry.bytes || sha256(bytes) !== entry.sha256) fail(`Artifact hash mismatch: ${entry.path}`);
    files.set(entry.path, { entry, bytes });
  }
  const projectFile = files.get(manifest.sourceProject), sourceFile = files.get(manifest.sourceFile), reportFile = files.get('report.json');
  if (!projectFile || !sourceFile || !reportFile) fail('Package is missing its self-contained source or report');
  const project = JSON.parse(projectFile.bytes.toString('utf8')); validateCandidate(project);
  if (sha256(project.source) !== manifest.sourceSha256 || sha256(canonical(project)) !== manifest.projectSha256 || sha256(sourceFile.bytes) !== manifest.sourceSha256) fail('Package source/project hash mismatch');
  const report = JSON.parse(reportFile.bytes.toString('utf8')); validateJSON(report);
  if (report.schema !== 'vfx-studio/candidate-report@1' || report.sourceSha256 !== manifest.sourceSha256 || report.projectSha256 !== manifest.projectSha256 || report.status !== manifest.status || report.sourceExecuted !== manifest.sourceExecuted) fail('Report provenance does not match the manifest');
  const contact = files.get(report.contactSheet?.path);
  if (typeof decision.reviewer !== 'string' || !decision.reviewer.trim() || decision.reviewer.length > 120) fail('A named reviewer is required');
  if (!Array.isArray(decision.reasons) || decision.reasons.length < 1 || decision.reasons.length > 20 || decision.reasons.some(reason => typeof reason !== 'string' || !reason.trim() || reason.length > 2000)) fail('Concrete review reasons are required');
  if (decision.decision === 'accepted') {
    if (!manifest.sourceExecuted || report.sourceExecuted !== true || report.automatedChecksPassed !== true || report.status !== 'awaiting-visual-review' || report.rendererUnchanged !== true || !contact) fail('Acceptance requires a rendered, unchanged package with passing automated checks');
    if (!Array.isArray(decision.inspectedArtifacts) || !decision.inspectedArtifacts.some(item => item?.path === contact.entry.path && item.sha256 === contact.entry.sha256)) fail('Acceptance requires an attestation identifying the actual contact PNG and its hash');
    for (const key of ['silhouette', 'timing', 'contrast', 'edgesAndEnding', 'originalAndEnlargedScale']) if (typeof decision.observations?.[key] !== 'string' || decision.observations[key].trim().length < 3 || decision.observations[key].length > 4000) fail(`Concrete visual observation required: ${key}`);
    if (decision.playback?.inspected !== true || typeof decision.playback.note !== 'string' || decision.playback.note.trim().length < 3 || decision.playback.note.length > 4000) fail('Acceptance requires a playback inspection attestation and method');
  }
  if (decision.decision === 'revise' && (typeof decision.revisionPlan !== 'string' || decision.revisionPlan.trim().length < 3 || decision.revisionPlan.length > 8000)) fail('Revision decision requires a concrete revisionPlan');
  const artifact = { ...decision, recordedAt: new Date().toISOString(), evidence: { manifest: 'manifest.json', report: 'report.json', sourceProject: manifest.sourceProject, contactSheet: contact?.entry.path ?? null }, warning: 'Reviewer attestation, not machine proof of visual inspection or a security certification.' };
  const output = resolve(folder, decision.decision === 'accepted' ? 'accepted.json' : decision.decision === 'revise' ? 'revision-request.json' : 'rejected.json');
  for (const name of ['decision.json', 'accepted.json', 'revision-request.json', 'rejected.json']) {
    try { await lstat(resolve(folder, name)); fail('This immutable package already has a decision; make a new revision package'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  // The shared exclusive decision file prevents simultaneous, conflicting decisions.
  await writeExclusive(root, resolve(folder, 'decision.json'), jsonBytes(artifact));
  await writeExclusive(root, output, jsonBytes(artifact));
  return { status: decision.decision, artifact: relative(root, output), sourceSha256: manifest.sourceSha256, projectSha256: manifest.projectSha256 };
}

function parseArgs(args) {
  const result = {}, values = { '--root': 'root', '--project': 'project', '--out': 'out', '--timeout-ms': 'timeoutMs', '--memory-mb': 'memoryMb', '--package': 'package', '--decision': 'decision' };
  const seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const flag = args[i]; if (seen.has(flag)) fail(`Duplicate option: ${flag}`); seen.add(flag);
    if (flag === '--trust-source') { result.trustSource = true; continue; }
    if (!values[flag] || !args[i + 1] || args[i + 1].startsWith('--')) fail(`Unknown option or missing value: ${flag}`);
    result[values[flag]] = ['--timeout-ms', '--memory-mb'].includes(flag) ? Number(args[++i]) : args[++i];
  }
  if (result.package || result.decision) {
    if (!result.package || !result.decision || result.project || result.out || result.trustSource || result.timeoutMs !== undefined || result.memoryMb !== undefined) fail('Decision mode requires only --package, --decision and optional --root');
  } else if (!result.project) fail('Use --project PATH [--out DIR] [--trust-source], or --package DIR --decision FILE');
  return result;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseArgs(process.argv.slice(2));
    const result = options.package ? await recordDecision(options) : await reviewCandidate(options);
    const { report, ...summary } = result;
    console.log(JSON.stringify(summary, null, 2));
    if (result.automatedChecksPassed === false) process.exitCode = 1;
  } catch (error) { console.error(`Candidate review failed: ${error.message}`); process.exitCode = 1; }
}
