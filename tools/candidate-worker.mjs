// Trusted source only. A disposable Worker limits hangs; this is NOT a security sandbox.
import { parentPort, workerData } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { compileProject, renderProject, buildAtlas, frameSchedule } from '../src/core/index.js';
import { encodePNG } from './png.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const frameHashes = result => ({ composite: hash(result.rgba), color: hash(new Uint8Array(result.frame.color.buffer)), light: hash(new Uint8Array(result.frame.light.buffer)) });
function assertFiniteMetadata(value, depth = 0, counter = { nodes: 0 }) {
  if (++counter.nodes > 30000 || depth > 20) throw new Error('Generated metadata exceeds nesting/node budget');
  if (!['object', 'string', 'number', 'boolean'].includes(typeof value) || typeof value === 'number' && !Number.isFinite(value)) throw new Error('Generated metadata must contain finite JSON values');
  if (value && typeof value === 'object') for (const child of Object.values(value)) {
    if (child === undefined && !Array.isArray(value)) continue; // Optional object fields are omitted by JSON.stringify.
    assertFiniteMetadata(child, depth + 1, counter);
  }
}
const same = (a, b) => ['composite', 'color', 'light'].every(pass => a[pass] === b[pass]);

function renderCandidate(project) {
  const started = performance.now(), schedule = frameSchedule(project), compiled = compileProject(project);
  const frames = [], failures = [], files = [], durations = [];
  for (let index = 0; index < schedule.length; index++) {
    const { time, durationMs } = schedule[index];
    const result = renderProject(project, time, { compiled });
    const hashes = frameHashes(result);
    const repeated = frameHashes(renderProject(project, time, { compiled }));
    const fresh = frameHashes(renderProject(project, time));
    if (!same(hashes, repeated)) failures.push({ index, kind: 'repeat' });
    if (!same(hashes, fresh)) failures.push({ index, kind: 'fresh-compile' });
    durations.push(result.stats.renderMs);
    frames.push({ index, time, durationMs, hashes, ...result.stats });
  }
  // Reverse seek on the reused compile catches many accumulation-based draw functions.
  for (let index = schedule.length - 1; index >= 0; index--) {
    if (!same(frames[index].hashes, frameHashes(renderProject(project, schedule[index].time, { compiled })))) failures.push({ index, kind: 'reverse-seek' });
  }
  const atlases = {};
  for (const pass of ['composite', 'color', 'light']) {
    const atlas = buildAtlas(project, { pass });
    atlas.metadata.meta.vfx.sourceSha256 = hash(project.source);
    atlas.metadata.meta.vfx.sourceProject = `${project.id}.vfx.json`;
    assertFiniteMetadata(atlas.metadata);
    // Ensure the independently compiled atlas really matches the frame review, not a stale compile.
    for (let index = 0; index < schedule.length; index++) {
      const { x, y, w, h } = atlas.metadata.frames[index].frame;
      const rgba = new Uint8ClampedArray(w * h * 4);
      for (let row = 0; row < h; row++) rgba.set(atlas.rgba.subarray(((y + row) * atlas.width + x) * 4, ((y + row) * atlas.width + x + w) * 4), row * w * 4);
      const fresh = renderProject(project, schedule[index].time, { pass });
      if (hash(rgba) !== hash(fresh.rgba)) failures.push({ index, kind: `${pass}-atlas-parity` });
      if (pass === 'composite' && hash(rgba) !== frames[index].hashes.composite) failures.push({ index, kind: 'review-atlas-parity' });
    }
    files.push({ path: `${project.id}.${pass}.png`, bytes: encodePNG(atlas.width, atlas.height, atlas.rgba), mediaType: 'image/png' });
    files.push({ path: `${project.id}.${pass}.json`, bytes: Buffer.from(JSON.stringify(atlas.metadata, null, 2) + '\n'), mediaType: 'application/json' });
    atlases[pass] = { width: atlas.width, height: atlas.height, ...atlas.stats, rgbaSha256: hash(atlas.rgba) };
  }
  const peak = frames.reduce((best, current) => current.colorPixels + current.lightPixels > best.colorPixels + best.lightPixels ? current : best, frames[0]);
  const times = [...new Set([...Array.from({ length: 9 }, (_, i) => i * project.duration / 8), peak.time, schedule.at(-1).time])].sort((a, b) => a - b);
  const rows = [{ pass: 'composite', background: '#101827' }, { pass: 'composite', background: '#e8edf2' }, { pass: 'color', background: '#101827' }, { pass: 'light', background: '#101827' }];
  const width = project.width * times.length, height = project.height * rows.length;
  const contact = new Uint8ClampedArray(width * height * 4);
  for (let row = 0; row < rows.length; row++) for (let col = 0; col < times.length; col++) {
    const frame = renderProject(project, times[col], { ...rows[row], compiled });
    for (let y = 0; y < project.height; y++) contact.set(frame.rgba.subarray(y * project.width * 4, (y + 1) * project.width * 4), ((row * project.height + y) * width + col * project.width) * 4);
  }
  const contactPath = `${project.id}.contact.png`;
  files.push({ path: contactPath, bytes: encodePNG(width, height, contact), mediaType: 'image/png' });
  const endpoint = renderProject(project, project.duration, { compiled });
  const nearEnd = renderProject(project, Math.max(0, project.duration - 0.000001), { compiled });
  const clippedFrames = frames.filter(frame => frame.clipped).map(frame => frame.index);
  const nonemptyFrames = frames.filter(frame => frame.bounds !== null).length;
  const blankEndPassed = project.loop || endpoint.stats.bounds === null;
  const warnings = [];
  if (!project.loop && frames.at(-1).bounds !== null) warnings.push('Last displayed frame is nonempty. Inspect the transition to the blank endpoint for abrupt cutoff.');
  if (project.loop) warnings.push('Loop seam continuity requires visual playback review; a repeated first frame does not establish a smooth seam.');
  durations.sort((a, b) => a - b);
  return {
    files,
    report: {
      status: failures.length === 0 && clippedFrames.length === 0 && nonemptyFrames > 0 && blankEndPassed ? 'awaiting-visual-review' : 'automated-checks-failed',
      automatedChecksPassed: failures.length === 0 && clippedFrames.length === 0 && nonemptyFrames > 0 && blankEndPassed,
      visualApproval: 'pending',
      deterministic: { passed: failures.length === 0, comparisons: ['repeat', 'fresh-compile', 'reverse-seek', 'atlas-parity'], failures, note: 'Observed samples only; not a proof of purity or security.' },
      clipping: { passed: clippedFrames.length === 0, clippedFrames, method: 'Nonzero color/light touching the canvas edge; cannot detect geometry entirely outside the canvas.' },
      content: { passed: nonemptyFrames > 0, nonemptyFrames, peakFrame: peak.index },
      blankEnd: { applicable: !project.loop, passed: project.loop ? null : blankEndPassed, atDuration: endpoint.stats, immediatelyBeforeDuration: nearEnd.stats, lastDisplayedFrame: frames.at(-1).index },
      timing: { frames: schedule.length, durationMs: schedule.reduce((sum, frame) => sum + frame.durationMs, 0), minRenderMs: durations[0], p95RenderMs: durations[Math.min(durations.length - 1, Math.ceil(durations.length * 0.95) - 1)], maxRenderMs: durations.at(-1), totalWorkerMs: performance.now() - started },
      atlases,
      contactSheet: { path: contactPath, width, height, tileWidth: project.width, tileHeight: project.height, columns: times.map((time, index) => ({ index, time })), rows },
      frames,
      warnings,
    },
  };
}

try {
  const result = renderCandidate(workerData.project);
  parentPort.postMessage({ ok: true, ...result });
} catch (error) {
  parentPort.postMessage({ ok: false, error: { code: 'SOURCE_EXECUTION_FAILED', message: String(error?.message ?? error).slice(0, 2000) } });
}
