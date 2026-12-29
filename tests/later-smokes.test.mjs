// The confirmed smokes and the explosion's second and third drawing keep the
// pictures and the code they had when their maker decided about them. The fixture
// was made before the second versions of the smoke bomb and the billow were
// confirmed, for the third explosion before its fourth was drawn and for the
// fourth before it was confirmed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {editionsFor} from '../src/effects/material-parts/editions.js';
import {effects,smokeDrawing} from '../tools/smoke-masses/drawings.js';
import {billowDrawing,settings,style} from '../tools/billow/drawings.js';

const {drawings,documents}=JSON.parse(readFileSync(new URL('fixtures/later-smokes.json',import.meta.url)));
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const print=(count,read)=>{
  const all=createHash('sha256');
  for(let n=0;n<count;n++){
    const f=read(n);
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return all.digest('hex');
};

for(const name of ['bomb','blast','billow'])test(name+': every frame of the later drawings is the one that was decided on',()=>{
  const list=Object.entries(drawings).filter(([key])=>key.startsWith(name+'/'));
  assert.equal(list.length,name==='blast'?24:18);
  for(const [key,expected] of list){
    const [,kind,seed,edition]=key.split('/');
    const d=name==='billow'?billowDrawing(Number(seed),edition,settings.find(s=>s.id===kind)):smokeDrawing(name,kind,Number(seed),edition);
    assert.equal(print(d.length??effects[name].length,d.read),expected,key);
  }
});

test('files saved before these versions were decided on open unchanged, with the same drawing code',()=>{
  assert.deepEqual(documents.map(d=>d.saved.cues[0].options.edition),
    ['rolling-lumps','rolling-lumps-2','curling-smoke','curling-smoke-2','mixed-sizes','mixed-sizes-2','curling-smoke-3','curling-smoke-4']);
  for(const {saved,sources} of documents){
    const document=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(document,saved);
    assert.deepEqual(JSON.parse(serializeGuidedDocument(document)),saved);
    assert.deepEqual(compileGuidedDocument(document).recipe.assets.map(({project})=>createHash('sha256').update(project.source).digest('hex')),sources);
  }
});

test('the lists name the first version and the later one that was confirmed',()=>{
  const names=(id,shape)=>editionsFor(id,shape).map(e=>[e.id,e.label]);
  assert.deepEqual(names(effects.bomb.kinds.whole),[['rolling-lumps','크고 작은 덩이'],['rolling-lumps-2','크고 작은 덩이 2차']]);
  assert.deepEqual(names('part-smoke',style),[['a-form','다시 그린 그림'],['mixed-sizes','크고 작은 말림'],['mixed-sizes-2','크고 작은 말림 2차']]);
  // The fire of the blast is confirmed too, alone and with each of the two smokes.
  assert.deepEqual(names(effects.blast.kinds.whole),[['curling-smoke','말려 오르는 연기'],['curling-smoke-4','말려 오르는 연기 4차'],
    ['torn-fire','찢겨 오르는 불길'],['torn-fire-curling','찢겨 오르는 불길과 말려 오르는 연기'],['torn-fire-curling-4','찢겨 오르는 불길과 말려 오르는 연기 4차']]);
  assert.deepEqual(names('part-smoke','지면 연막'),[['a-form','기준작 그림']]);
});
