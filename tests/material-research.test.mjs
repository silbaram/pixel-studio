import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {materialSources} from '../src/effects/material-parts/index.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {variantGroups} from '../studio/materials/variant-groups.js';
import {inventory,summarize} from '../tools/material-research/classify.js';
import {notes,families,evidence} from '../tools/material-research/rules.js';
import {reports} from '../tools/audit-material-research.mjs';

const rows=inventory();
const byId=new Map(rows.map(r=>[r.part.id,r]));
const family=id=>byId.get(id).family;

test('all original source/key pairs occur exactly once, including grouped options',()=>{
  const ids=materialSources.flatMap(s=>s.parts.map(p=>s.id+'#'+p.key));
  assert.equal(materialSources.length,244);
  assert.equal(ids.length,1890);
  assert.equal(rows.length,ids.length);
  assert.deepEqual([...byId.keys()],ids);
  assert.deepEqual(rows.map(r=>r.part),materialCatalog);
  const options=new Set(variantGroups.flat());
  assert.equal(variantGroups.length,107);
  assert.equal(rows.length-options.size+variantGroups.length,1584);
  assert.ok([...options].every(id=>byId.has(id)));
  assert.notEqual(family('water/waterfall#sheet'),family('impacts/hit-flash#body'));
  for(const {part:p,family,theme,reason,method} of rows){
    assert.ok(families[family]&&families[theme]&&reason&&evidence[method],p.id);
    assert.ok(0<=p.first&&p.first<=p.poster&&p.poster<=p.last&&p.last<p.frames,p.id);
  }
  for(const [id,note] of Object.entries(notes))assert.equal(byId.get(id)?.reason,note,id);
});

test('a discharge, light, smoke and the ground surfaces can occupy one effect',()=>{
  for(const key of ['leader','bolt','cooling','arcs'])assert.equal(family('lightning/lightning-strike#'+key),'electric');
  for(const [key,result] of Object.entries({cracks:'earth',smoke:'smoke',lights:'light',embers:'fire',veil:'graphic'}))
    assert.equal(family('lightning/lightning-strike#'+key),result);
  assert.equal(family('fire/fireball#tail'),'fire');
  assert.equal(family('fire/fireball#smoke'),'smoke');
  assert.equal(family('ice/blizzard-vortex#streaks'),'wind');
  assert.equal(family('nature/vine-whip#haze'),'motion');
});

test('a painter operation alone cannot decide what it draws',()=>{
  for(const [name,group] of Object.entries({'storm-cloud':'water','spark-arc':'object','plasma-ball':'electric'}))
    assert.equal(family('lightning/'+name+'#line'),group);
  assert.equal(family('water/waterfall#pool'),'water');
  assert.equal(family('nature/toxic-puddle#pool'),'liquid');
  assert.equal(family('explosions/big-explosion#pool'),'light');
  assert.equal(byId.get('ice/frost-breath#line').method,'context');
  assert.equal(byId.get('moves/fireball-throw#cue-spell-charge').family,'magic');
  assert.equal(byId.get('moves/fireball-throw#cue-fireball').family,'fire');
  for(const {part,method} of rows){
    assert.equal(method==='mixed',/^(cue-|plane-)/.test(part.key),part.id);
  }
});

test('each family summary counts distinct sources and conserves the evidence totals',()=>{
  const stats=summarize(rows);
  assert.equal(stats.length,16);
  assert.equal(stats.reduce((n,r)=>n+r.count,0),rows.length);
  for(const row of stats){
    const group=rows.filter(r=>r.family===row.family);
    assert.ok(group.length>0);
    assert.equal(row.count,group.length);
    assert.equal(row.sources,new Set(group.map(r=>r.part.source)).size);
    for(const method of Object.keys(evidence))assert.equal(row[method],group.filter(r=>r.method===method).length);
  }
});

test('published inventory and summary can be reproduced and stale IDs are rejected',()=>{
  for(const [name,data] of Object.entries(reports())){
    const file=new URL('../docs/material-research/'+name,import.meta.url);
    assert.ok(readFileSync(file,'utf8').replaceAll('\r\n','\n')===data,'Stale file '+name);
  }
  assert.throws(()=>reports([...rows,rows[0]]),/Duplicate part/);
  assert.throws(()=>reports(rows.slice(1)),/Original ID mismatch/);
});
