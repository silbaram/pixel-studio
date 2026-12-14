import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {materialCatalog,roles,categories} from '../../src/effects/material-parts/catalog.js';
import {materialSources} from '../../src/effects/material-parts/index.js';
import {pilot,pilotGroups,signals} from './measure.mjs';

export const reviewGroups = pilot.flatMap(source=>
  pilotGroups[source].map(keys=>keys.map(key=>source+'#'+key)));

export function stageOf(item) {
  if (['fire','explosions'].includes(item.category)) return 3;
  if (['lightning','ice','water'].includes(item.category) ||
      ['nature/leaf-storm','nature/tornado','weather/blizzard','weather/cherry-blossoms','weather/falling-leaves'].includes(item.source)) return 4;
  if (['arcane','holy','shadow','impacts','melee'].includes(item.category) ||
      ['trail','fragment'].includes(item.role)) return 5;
  return 6;
}

export function classify(results,contributions) {
  assert.deepEqual(results.map(s=>s.id),materialSources.map(s=>s.id),'Source order or coverage changed');
  const measurements = new Map(results.flatMap(s=>s.rows).map(r=>[r.id,r]));
  assert.equal(measurements.size,results.reduce((n,s)=>n+s.rows.length,0),'Duplicate measurement');
  assert.equal(measurements.size,materialCatalog.length,'Coverage mismatch');
  assert.equal(new Set(materialCatalog.map(item=>item.id)).size,materialCatalog.length,'Duplicate catalog ID');
  return materialCatalog.map(item=>{
    const {id,source,label,title,category,role,solo,poster,size,fps} = item;
    const data = measurements.get(id);
    assert.ok(data,'Missing '+id);
    const contribution = contributions[id]??null;
    assert.equal(Boolean(contribution),pilot.includes(source),'Pilot coverage '+id);
    return {...data,source,label,title,category,role,solo,poster,size,fps,stage:stageOf(item),contribution};
  });
}

function field(value) {
  const text = String(value??'');
  return /[",\r\n]/.test(text)?'"'+text.replaceAll('"','""')+'"':text;
}

export function table(rows) {
  const header = ['재료 ID','분류','원본','재료','역할','검토 단계','검토 신호','전체 프레임','활성 프레임',
    '활성 구간(양끝 포함)','정점','어두운 배경 최대 px','밝은 배경 최대 px','어두운 배경 누적 px','밝은 배경 누적 px',
    '경계 접촉 프레임','반복 경계 차이','인접 차이 P95','단독 계산','어두운 배경 제외 차이 px','밝은 배경 제외 차이 px','색상·발광 SHA-256'];
  const values = rows.map(r=>[r.id,categories[r.category],r.title,r.label,roles[r.role],r.stage,
    r.flags.map(key=>signals[key]).join(' / '),r.frames,r.active,r.windows.map(([a,b])=>a+'~'+b).join(' / '),
    r.peak,r.maxDark,r.maxBright,r.darkPixels,r.brightPixels,r.edgeFrames,r.loopDelta,r.loopDelta===null?null:r.p95,
    r.solo?'독립':'공유',r.contribution?.dark,r.contribution?.bright,r.sha256]);
  return '\uFEFF'+[header,...values].map(row=>row.map(field).join(',')).join('\n')+'\n';
}

// The first and last fields are stable ASCII keys, independent of localized labels.
export function verifyOriginal(rows,baseline) {
  const lines = baseline.trimEnd().split(/\r?\n/).slice(1);
  const expected = new Map(lines.map(line=>[line.slice(0,line.indexOf(',')),line.slice(line.lastIndexOf(',')+1)]));
  assert.equal(expected.size,lines.length,'Duplicate baseline ID');
  assert.equal(rows.length,expected.size,'Original coverage changed');
  for (const row of rows) {
    assert.equal(row.sha256,expected.get(row.id),row.id+' Original color/light changed');
    expected.delete(row.id);
  }
}

export function writeReport(out,rows,{samples,pictures}) {
  const data = {rows,samples,reviewGroups,roles,categories,signals};
  for (const row of rows) {
    const track = samples[row.id];
    assert.ok(track?.some(frame=>frame[0]===row.poster),'Missing poster '+row.id);
    for (const [i,...indices] of track) {
      assert.ok(i>=0 && i<row.frames && indices.length===(row.contribution?3:2));
      assert.ok(indices.every(index=>pictures[index]),'Missing image '+row.id);
    }
  }
  // Store PNGs separately from the small search index. Only decode images on demand.
  const template = readFileSync(new URL('viewer.html',import.meta.url),'utf8');
  const html = template.replace('<!--data-->',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
    .replace('<!--pictures-->',()=>pictures.map((png,i)=>'<script type="application/octet-stream" id="p'+i+'">'+png+'</script>').join('\n'));
  writeFileSync(new URL('index.html',out),html);
  writeFileSync(new URL('Original.csv',out),table(rows));
  console.log('Report',out.href,'review signals:',rows.filter(r=>r.flags.length).length);
}
