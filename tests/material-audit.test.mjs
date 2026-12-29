import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {Particles,Bits} from '../upstream/src/core/sim.js';
import {inventory,root,frameCount,observeSpawns,survey} from '../tools/material-audit/survey.mjs';
import {proofIds,prove} from '../tools/material-audit/proof.mjs';
import {classify,readRoles} from '../tools/material-audit/classify.mjs';
import {harvestedPresets} from '../src/effects/particle-lab-data.js';

const site=new URL('../docs/material-audit/',import.meta.url);
const content=readFileSync(new URL('data.js',site),'utf8');
const {effects,helpers,summary,tile,classification}=JSON.parse(content.slice(content.indexOf(' = ')+3).trim().slice(0,-1));
const source=inventory();
const byId=id=>effects.find(e=>e.id===id);

function dimensions(path){
  const bytes=readFileSync(new URL(path,site));
  assert.equal(bytes.readUInt32BE(0),0x89504e47);
  return [bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
}

test('material audit accounts for the entire pinned effect tree and every tagged source',()=>{
  const fx=fileURLToPath(new URL('src/fx/',root));
  const files=readdirSync(fx,{recursive:true}).map(path=>path.replaceAll('\\','/'))
    .filter(path=>path.endsWith('.js')&&!path.endsWith('/_lib.js')&&!['categories.js','index.js'].includes(path)).sort();
  assert.deepEqual(effects.map(e=>e.id+'.js').sort(),files);
  assert.equal(effects.length,244);
  assert.equal(effects.length,source.length);
  const labels=readFileSync(new URL('../tools/material-audit/candidates.txt',import.meta.url),'utf8');
  for(const [i,r] of effects.entries()){
    const {stats,candidates,title,proof,thumbnail,...raw}=r;
    // The record keeps what was connected when it was made: holy/resurrection was not yet.
    assert.deepEqual(raw,r.adapterId?source[i]:{...source[i],adapterId:null,hashSource:raw.hashSource});
    assert.equal(thumbnail,i);
    assert.ok(title&&candidates.length&&candidates.every(Boolean),r.id);
    if(r.children.length)assert.deepEqual(candidates,r.children.map(id=>byId(id).title));
    else assert.ok(labels.includes(r.id.split('/')[1]+'|'+title+'|'+candidates.join(',')),r.id);
    assert.equal(stats.frames,frameCount(r));
    assert.ok(stats.visible>0&&stats.visible<=stats.frames);
    assert.ok(stats.peak>=stats.first&&stats.peak<=stats.last);
    if(r.harvest)assert.deepEqual([...stats.kinds].sort(),[...r.harvest.kinds].sort(),r.id);
  }
  assert.equal(effects.reduce((n,r)=>n+r.stats.frames,0),21912);
  assert.deepEqual(dimensions('previews.png'),[tile.width*tile.cols,tile.height*Math.ceil(effects.length/tile.cols)]);
});

test('shared helpers are grouped by library, not by spelling, and chains preserve source dependencies',()=>{
  const sparks=helpers.filter(h=>h.name==='spark');
  assert.deepEqual(sparks.map(h=>h.path).sort(),['fire','lightning','projectiles'].map(name=>'src/fx/'+name+'/_lib.js'));
  for(const helper of helpers){
    const line=readFileSync(new URL(helper.path,root),'utf8').split('\n')[helper.line-1];
    assert.ok(line.includes(helper.name),helper.id);
    for(const user of helper.users)
      assert.ok(byId(user.id).helpers.some(h=>h.path===helper.path&&h.name===helper.name&&h.use===user.line));
  }
  assert.deepEqual(byId('moves/fireball-throw').children,['arcane/spell-charge','fire/fireball','explosions/small-explosion']);
  const extra=effects.filter(r=>!r.adapterId&&!r.children.length&&r.stats.kinds.length);
  assert.equal(extra.length,29);
  assert.equal(extra.filter(r=>!r.actor).length,11);
  assert.equal(effects.filter(r=>!r.adapterId&&r.actor).length,49);
  assert.equal(summary.additionalPairs,115);
});

test('native particle observation is reversible, including exceptional and chained playback',async()=>{
  const spawn=Particles.prototype.spawn,add=Bits.prototype.add;
  assert.throws(()=>observeSpawns(()=>{throw Error('interrupted');}),/interrupted/);
  assert.equal(Particles.prototype.spawn,spawn);
  assert.equal(Bits.prototype.add,add);
  for(const id of ['fire/fireball','impacts/hit-spark','moves/fireball-throw','explosions/big-explosion']){
    const row=byId(id);
    assert.deepEqual((await survey(row)).stats,row.stats);
  }
  assert.deepEqual(byId('fire/fireball').stats.kinds,[]);
  assert.ok(byId('fire/fireball').stats.light);
  assert.equal(Particles.prototype.spawn,spawn);
});

test('twenty separate drawing passes recompose both planes across 225 frame comparisons',async()=>{
  let layers=0,frames=0;
  for(const id of proofIds){
    const row=byId(id),{cols,stride,image,...data}=row.proof;
    const [w,h]=row.size;
    assert.deepEqual(dimensions(image),[w*cols,h*stride*(1+row.candidates.length)]);
    const actual=await prove(id,row.candidates);
    assert.deepEqual(actual,data);
    layers+=actual.layers.length;
    frames+=actual.exact;
  }
  assert.equal(layers,20);
  assert.equal(frames,225);
});

test('classification retains each occurrence and distinguishes identical names by source',()=>{
  const {records,roles,families,stats}=classification;
  assert.equal(Object.keys(roles).length,10);
  assert.equal(Object.keys(families).length,63);
  const ids=effects.filter(r=>!r.children.length).flatMap(r=>r.candidates.map(l=>r.id+'#'+l));
  assert.deepEqual(records.map(r=>r.id),ids);
  assert.equal(new Set(ids).size,960);
  assert.equal(new Set(records.map(r=>r.source)).size,232);
  const labels=new Map();
  for(const r of records){
    assert.ok(roles[r.role]);
    assert.equal(r.role,families[r.family].role);
    labels.set(r.label,(labels.get(r.label)??0)+1);
  }
  assert.equal(labels.size,525);
  assert.equal([...labels.values()].filter(n=>n>1).length,156);
  assert.equal(stats.names,525);
  assert.equal(stats.repeated,156);
  assert.deepEqual(Object.fromEntries(records.filter(r=>r.label==='별').map(r=>[r.source,r.family])),
    {'arcane/star-fall':'flying','ui/quest-complete':'star-mote','pickups/power-star':'item'});
});

test('classification rejects ambiguous, stale or missing mappings',async()=>{
  const text='[body|본체]\nstar|별 모양|별';
  const source=[{id:'example/star',mode:'draw',candidates:['별'],stats:{kinds:[]}}];
  assert.throws(()=>readRoles(text+'\nitem|아이템|별'),/repeated label/);
  assert.throws(()=>readRoles(text+'\n[body|두 번째]'),/Invalid role/);
  await assert.rejects(classify(source,text+',별빛'),/Unused classification/);
  await assert.rejects(classify(source,text+'빛'),/Unclassified/);
  await assert.rejects(classify([...source,...source],text),/Duplicate occurrence/);
});

test('independent passes reproduce color and additive light, with shared state explicitly scoped',async()=>{
  const {records,stats,probes,groups}=classification;
  assert.deepEqual(await classify(effects),classification);
  assert.deepEqual(stats.byStatus,{independent:14,shared:14,bundle:2,emitter:114,review:816});
  assert.deepEqual(stats.split,{sources:244,parts:1890,matched:30,standalone:24,exact:65736});
  assert.equal(records.filter(r=>r.split).length,30);
  for(const r of records)assert.equal(!!r.split,['independent','shared','bundle'].includes(r.status));
  assert.equal(stats.standaloneFrames,1116);
  const tested=records.filter(r=>r.test);
  assert.equal(tested.length,20);
  assert.equal(new Set(tested.map(r=>r.test.signature)).size,20);
  for(const r of tested){
    const src=byId(r.source),{variants,options}=probes[r.source];
    assert.equal(src.proof.layers[r.test.index].label,r.label);
    assert.deepEqual(Object.keys(r.test.changes),Object.keys(options));
    for(const n of Object.values(r.test.changes))assert.ok(n>=0&&n<=src.stats.frames);
    if(r.status==='independent'){
      assert.equal(r.test.exact,variants*src.stats.frames);
      assert.ok(!r.group&&r.note);
    }else{
      assert.equal(r.test.exact,0);
      assert.equal(groups[r.group].source,r.source);
      assert.ok(groups[r.group].labels.includes(r.label));
    }
  }
  const get=id=>records.find(r=>r.id===id);
  assert.equal(get('fire/fireball#연기').group,get('fire/fireball#불꽃 꼬리').group);
  assert.deepEqual(get('fire/fireball#잔불').test.changes,{seed:36,palette:36,radius:0,speed:36});
  assert.equal(get('ice/ice-lance#속도선').test.changes.length,0);
  assert.equal(get('ice/ice-lance#냉기 고리').test.changes.length,24);
});

test('particle hints only reference observed kinds and presets from the original effect',()=>{
  const {stats,records}=classification;
  assert.deepEqual(stats.presets,{total:354,exactDuplicateGroups:[],equivalenceGroups:[]});
  for(const r of records){
    if(r.status==='emitter')assert.ok(r.hints.length&&!r.test);
    if(r.status==='review')assert.ok(!r.hints&&!r.test);
    for(const h of r.hints??[]){
      const src=byId(r.source);
      assert.ok(src.stats.kinds.includes(h.kind));
      const preset=harvestedPresets.find(p=>p.kind===h.kind&&p.origin.path===src.sourcePath);
      assert.equal(h.preset,preset?.id??null);
    }
  }
});
