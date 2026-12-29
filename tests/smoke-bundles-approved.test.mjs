// The fifteen effects of the first two bundles of the smoke family, when their
// versions were approved. The fixture holds the work files of the comparison pages as
// they were taken while all were under review, and what they drew.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createGuidedCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import * as first from '../tools/smoke-batch/drawings.js';
import * as firstFiles from '../tools/smoke-batch/review.js';
import * as second from '../tools/smoke-batch-2/drawings.js';
import * as secondFiles from '../tools/smoke-batch-2/review.js';
import {effects as impacts} from '../tools/impact-smoke/drawings.js';
import {effects as third} from '../tools/smoke-batch-3/drawings.js';
import {effects as fourth} from '../tools/smoke-batch-4/drawings.js';

const {files}=JSON.parse(readFileSync(new URL('fixtures/smoke-bundles-approved.json',import.meta.url)));
const bundles={'smoke-batch':{...first,...firstFiles},'smoke-batch-2':{...second,...secondFiles}};
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
function drawn(project){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n+=2){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}

test('a file taken while they were under review opens as it was saved, with the same picture',()=>{
  const effects=Object.values(bundles).flatMap(b=>Object.values(b.effects));
  // The flame pillar is in it on its own and with its narrow core.
  assert.equal(new Set(effects.map(e=>e.source)).size,15);
  assert.equal(new Set(Object.values(files).flatMap(({saved})=>saved.cues.map(cue=>cue.options.edition).filter(Boolean))).size,16);
  for(const [key,{saved,drawn:expected}] of Object.entries(files)){
    const [batch,name,kind]=key.split('/'),{effects,impactDocument}=bundles[batch],doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,key);
    // Only its name has changed since. Every file has an id of its own.
    const {id,name:title}=saved,now=impactDocument(name,kind,effects[name].seeds[1],'candidate');
    assert.match(title,/ · 검토 중인 그림$/);
    assert.doesNotMatch(now.name,/검토/);
    assert.deepEqual({...now,id,name:title},doc,key);
    const at=doc.cues.findIndex(cue=>cue.options.edition);
    assert.equal(drawn(compileGuidedDocument(doc).recipe.assets[at].project),expected,key);
  }
});

test('one chosen in the list of the editor is the one that was approved, and taking it back is the original',()=>{
  for(const {effects,impactDocument} of Object.values(bundles))for(const [name,{kinds,edition,whole,seeds}] of Object.entries(effects))
    for(const [kind,id] of Object.entries(kinds)){
      const cue=createGuidedCue(id),plain=structuredClone(cue.options),wanted=kind==='whole'&&whole?whole.candidate:edition;
      assert.ok(!('edition' in plain));
      const [found]=editionsFor(id).filter(e=>e.id===wanted);
      setEdition(cue.options,found.id);
      const {edition:chosen,...rest}=cue.options;
      assert.deepEqual([chosen,rest],[wanted,plain],id);
      // The file of the page holds the same settings, except that a layer added in the
      // editor starts at once, and the one in the file when it does in the whole effect.
      const filed=impactDocument(name,kind,seeds[0],'candidate').cues.find(c=>c.options.edition);
      assert.deepEqual({...filed.options,seed:0,timing:0},{...cue.options,seed:0,timing:0},id);
      setEdition(cue.options,undefined);
      assert.deepEqual(cue.options,plain,id);
    }
});

test('the hazes of the thunderclap and of the gun that fires on and on are still offered nowhere',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
  // The other nine of the two bundles after these have been confirmed since.
  // tests/later-bundles-approved.test.mjs holds them.
  const waiting=[impacts.thunder,...Object.values(third),...Object.values(fourth)].filter(e=>!e.confirmed);
  assert.deepEqual(waiting.map(e=>e.edition),['winding-haze','drifting-haze']);
  for(const {edition,confirmed} of waiting){
    assert.ok(!confirmed&&!ids.some(id=>editionsFor(id).some(e=>e.id===edition)),edition);
    const [found]=ids.flatMap(id=>draftsFor(id)).filter(e=>e.id===edition);
    assert.match(found.label,/ · 검토 중$/);
  }
});
