import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFrame,clearFrame} from '../upstream/src/core/fx.js';
import {materialCatalog,categories,roles} from '../src/effects/material-parts/catalog.js';
import {materialSources} from '../src/effects/material-parts/index.js';
import {createMeter,reviewFlags,pilot} from '../tools/material-quality/measure.mjs';
import {scanSource} from '../tools/material-quality/scan.mjs';
import {changedPixels} from '../tools/material-quality/contribution.mjs';
import {classify,table,verifyOriginal,stageOf,reviewGroups} from '../tools/material-quality/report.mjs';

function series(colors,loop=false) {
  const meter = createMeter(loop), frame = createFrame(6,5);
  const dark = new Uint8ClampedArray(120), bright = dark.slice();
  for (const [color,light=0,index=8] of colors) {
    clearFrame(frame);
    frame.color[index]=color;
    frame.light[index]=light;
    meter.push(frame,dark,bright);
  }
  return meter.finish();
}

test('active windows include additive light alone and retain the first maximum',()=>{
  const row = series([[0],[0,0xff],[0],[0xff000000,0,0],[0xff000000,0,9],[0]]);
  assert.deepEqual(row.windows,[[1,1],[3,4]]);
  assert.deepEqual(row.bounds,[0,0,4,2]);
  assert.equal(row.peak,1);
  assert.equal(row.edgeFrames,1);
  assert.equal(row.active,3);
  assert.deepEqual(row.flags,['faint','edge','brief','gaps']);
  assert.throws(()=>series([[0],[0]]),/No active frames/);
});

test('visibility is measured against two backgrounds with a channel threshold of 24',()=>{
  const dark = series([[0xff221710]]);
  assert.equal(dark.darkPixels,0);
  assert.equal(dark.brightPixels,1);
  assert.ok(dark.flags.includes('dark'));
  assert.ok(series([[0xffe3dcd8]]).flags.includes('bright'));
  assert.equal(changedPixels([0,0,0,255,1,2,3,255],[23,0,0,255,1,26,3,255]),1);
  assert.equal(series([[0,0x17]]).maxDark,0);
  assert.equal(series([[0,0x18]]).maxDark,1);
  assert.notEqual(series([[0,0xff]]).sha256,series([[0xff0000ff]]).sha256);
});

test('a large wrap step flags a loop but not a one-shot, a constant frame or ordinary variation',()=>{
  const ramp = Array.from({length:20},(_,i)=>[0xff000000+i*10]);
  assert.ok(series(ramp,true).flags.includes('seam'));
  assert.ok(!series(ramp).flags.includes('seam'));
  assert.ok(!series(ramp.map(()=>[0xffffffff]),true).flags.includes('seam'));
  const row=series(ramp,true);
  assert.ok(!reviewFlags({...row,loopDelta:3*row.p95}).includes('seam'));
});

test('every catalog ID belongs to one review stage and has an Original fingerprint',()=>{
  const baseline = readFileSync(new URL('../docs/archive/quality/Original.csv',import.meta.url),'utf8');
  const catalog = materialCatalog.map(p=>p.id);
  assert.equal(new Set(catalog).size,1890);
  assert.equal(materialSources.length,244);
  assert.equal(Object.keys(categories).length,21);
  assert.equal(Object.keys(roles).length,9);
  const lines = baseline.trimEnd().split(/\r?\n/).slice(1);
  const records = lines.map(line=>({id:line.split(',')[0],sha256:line.slice(-64)}));
  assert.deepEqual(records.map(p=>p.id),catalog);
  assert.ok(records.every(p=>/^[0-9a-f]{64}$/.test(p.sha256)));
  const first = materialCatalog.filter(p=>pilot.includes(p.source)).map(p=>p.id);
  assert.equal(first.length,30);
  assert.equal(reviewGroups.length,9);
  assert.deepEqual(reviewGroups.flat().sort(),first.sort());
  assert.ok(materialCatalog.every(p=>[3,4,5,6].includes(stageOf(p))));
  verifyOriginal(records,baseline);
  assert.throws(()=>verifyOriginal(records.slice(1),baseline),/coverage/);
  assert.throws(()=>verifyOriginal([{...records[0],sha256:'bad'},...records.slice(1)],baseline),/changed/);
  assert.throws(()=>classify([],{}),/coverage/);
});

test('fireball matches upstream and its eight measured layers reproduce the published hashes',async()=>{
  const fireball=materialSources.find(s=>s.id==='fire/fireball');
  const result=await scanSource(fireball);
  assert.equal(result.frames,36);
  assert.equal(result.rows.length,8);
  const csv=readFileSync(new URL('../docs/archive/quality/Original.csv',import.meta.url),'utf8');
  const lines=csv.split(/\r?\n/).filter(line=>line.startsWith('fire/fireball#'));
  verifyOriginal(result.rows,['header',...lines].join('\n'));
  assert.equal(result.rows.find(r=>r.id.endsWith('#surface')).active,34);
  assert.match(table([]),/SHA-256/);
});
