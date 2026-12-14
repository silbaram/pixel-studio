import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createFx,clearFrame} from '../../upstream/src/core/fx.js';
import {createParts,materialFrame} from '../../src/effects/material-parts/index.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {createMeter} from './measure.mjs';

export async function scanSource({id,sha256,meta,parts}) {
  const url = new URL('../../upstream/src/fx/'+id+'.js',import.meta.url);
  assert.equal(createHash('sha256').update(readFileSync(url)).digest('hex'),sha256,id+' source hash');
  const native = createFx(await import(url));
  const fx = createParts(id);
  const original = materialFrame(id), frame = materialFrame(id);
  const dark = new Uint8ClampedArray(frame.w*frame.h*4), bright = dark.slice();
  const tracks = parts.map(({key})=>({key,meter:createMeter(meta.loop)}));
  const frames = Math.ceil(meta.duration*meta.fps-1e-9);
  const hash = createHash('sha256');
  for (let i=0; i<frames; i++) {
    if (i) { native.update(1/meta.fps); fx.update(1/meta.fps); }
    native.draw(clearFrame(original));
    fx.select();
    fx.draw(clearFrame(frame));
    for (const pass of ['color','light']) {
      assert.ok(Buffer.from(original[pass].buffer).equals(Buffer.from(frame[pass].buffer)),
        id+' frame '+i+' '+pass+' differs from upstream');
      hash.update(original[pass]);
    }
    // Draw all parts at the same simulation time. Include quiet and hidden intervals.
    for (const {key,meter} of tracks) {
      fx.select([key]);
      fx.draw(clearFrame(frame));
      meter.push(frame,dark,bright);
    }
  }
  const rows = tracks.map(({key,meter})=>{
    const name = id+'#'+key;
    const row = meter.finish();
    const item = getMaterial(name);
    assert.deepEqual([row.frames,row.windows[0][0],row.windows.at(-1)[1],row.peak,row.bounds],
      [item.frames,item.first,item.last,item.peak,item.bounds],name+' catalog mismatch');
    return {id:name,...row};
  });
  return {id,frames,sha256:hash.digest('hex'),rows};
}
