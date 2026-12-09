/** Real worker-thread lifecycle checks through a browser Worker API shim.
 * These are NOT browser, CSP, layout, download, or GPU tests.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker as NodeWorker } from 'node:worker_threads';
import { createRenderClient } from '../src/core/worker-client.js';
import {createEventProjects} from '../src/effects/event-projects.js';
import {createVfxEventRuntime} from '../src/core/event-runtime.js';
import { createProject } from '../src/effects/presets.js';

class BrowserWorkerShim {
  constructor(url) {
    const source = `
      import { parentPort } from 'node:worker_threads';
      globalThis.self = {
        postMessage: (message, transfers) => parentPort.postMessage(message, transfers)
      };
      await import(${JSON.stringify(url.href)});
      parentPort.on('message', data => self.onmessage({ data }));
    `;
    this.worker = new NodeWorker(new URL(`data:text/javascript,${encodeURIComponent(source)}`));
    this.worker.on('message', data => this.onmessage?.({ data }));
    this.worker.on('error', error => this.onerror?.({
      message: error.message,
      preventDefault() {},
    }));
  }
  postMessage(value) { this.worker.postMessage(value); }
  terminate() { return this.worker.terminate(); }
}

test('worker lifecycle: timeout, error, cancellation and recovery (Node shim, not browser)', { timeout: 15000 }, async t => {
  const originalWorker = globalThis.Worker;
  globalThis.Worker = BrowserWorkerShim;
  const client = createRenderClient({ timeoutMs: 1000, atlasTimeoutMs: 4000 });
  t.after(() => {
    client.dispose();
    if (originalWorker === undefined) delete globalThis.Worker;
    else globalThis.Worker = originalWorker;
  });
  const project = createProject();
  const first = await client.render(project, 0.4);
  assert.ok(first.stats.colorPixels > 0);
  assert.equal(first.rgba.byteLength, project.width * project.height * 4);
  assert.ok(first.frame.color instanceof Uint32Array);
  assert.ok(first.frame.light instanceof Uint32Array);

  const timed={...project,duration:2,source:'return {layers:[{id:"dot",end:1.5,draw(p){p.disc(0,0,1,1)}}]}',layers:{}};
  const previous=await client.render(timed,.2);
  const shortened={...timed,duration:1};
  const {compileProject,renderProject}=await import('../src/core/runtime.js');
  assert.throws(()=>renderProject(shortened,.2),/dot end/);
  assert.throws(()=>renderProject(shortened,.2,{compiled:compileProject(timed)}),/dot end/);
  await assert.rejects(client.render(shortened,.2),/dot end/);
  await assert.rejects(client.atlas(shortened),/dot end/);
  assert.deepEqual((await client.render(timed,.2)).rgba,previous.rgba);

  await assert.rejects(client.render({ ...project, source: 'while (true) {}' }, 0.4), /time budget/);
  assert.deepEqual((await client.render(project, 0.4)).rgba, first.rgba);

  await assert.rejects(client.render({ ...project, source: 'return { broken syntax' }, 0.4));
  assert.deepEqual((await client.render(project, 0.4)).rgba, first.rgba);

  const pending = client.render({ ...project, source: 'while (true) {}' }, 0.4);
  const cancelled = assert.rejects(pending, /cancelled/);
  client.cancel();
  await cancelled;
  assert.deepEqual((await client.render(project, 0.4)).rgba, first.rgba);

  const events=createVfxEventRuntime();events.dispatch({eventId:'shot',type:'shot',entityId:1,generation:1,sequence:0,origin:'preview',x:100,y:64});
  const scene=await client.renderScene(events.snapshot(),createEventProjects(),{width:320,height:128});assert.ok(scene.stats.colorPixels>0);assert.equal(scene.stats.bodies,1);
  client.dispose();
  await assert.rejects(client.render(project, 0.4), /disposed/);
});

test('skeleton editor worker frames match the CLI atlas at every timeline frame', async t => {
  const {readFile} = await import('node:fs/promises');
  const {createSkeletonProject} = await import('../src/core/skeleton.js');
  const {buildAtlas} = await import('../src/core/export.js');
  const doc = JSON.parse(await readFile(new URL('../docs/examples/sword-swing.skeleton.json',import.meta.url)));
  const project = createSkeletonProject(doc);
  const atlas = buildAtlas(project);
  const previous = globalThis.Worker;
  globalThis.Worker = BrowserWorkerShim;
  const client = createRenderClient({timeoutMs:5000});
  t.after(() => {client.dispose(); if (previous === undefined) delete globalThis.Worker; else globalThis.Worker=previous;});
  for (const [i,{frame}] of atlas.metadata.frames.entries()) {
    const {rgba} = await client.render(project,i/doc.fps);
    for (let row=0;row<frame.h;row++) {
      const start = ((frame.y+row)*atlas.width+frame.x)*4;
      assert.deepEqual(rgba.subarray(row*frame.w*4,(row+1)*frame.w*4),atlas.rgba.subarray(start,start+frame.w*4));
    }
  }
});
