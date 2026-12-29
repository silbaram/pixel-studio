// The gray colours under review for the smoke preset 잿빛 기둥, next to what the
// presets, their drawings and a stored document were before.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,fx,renderProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {materials} from '../src/effects/material-options.js';
import {applyMaterialPreset,draftPresets,materialPresets,snapshotMaterial} from '../src/effects/material-presets.js';
import {editionsFor} from '../src/effects/material-parts/editions.js';
import {listPresets,presetCue,savePreset} from '../studio/materials/preset-library.js';
import {materialSamples} from '../tools/material-samples.mjs';
import {reviewDocument} from '../tools/review-file.js';
import {backs,candidate,columnCue,columnDrawing,differ,editions,effect,length,look,oklab,original,seeds} from '../tools/ash-column/drawings.js';

const before=JSON.parse(readFileSync(new URL('fixtures/ash-column-original.json',import.meta.url)));
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),drawings=Object.keys(editions);
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
function print(project){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<Math.ceil(project.duration*project.fps-1e-9);n++){
    const {frame}=renderProject(project,n/project.fps,{compiled,planesOnly:true});
    all.update(bytes(frame.color)).update(bytes(frame.light));
  }
  return all.digest('hex');
}

test('the presets, the samples, the drawings and a stored document are what they were',()=>{
  assert.deepEqual(Object.fromEntries(materials.map(m=>[m.id,materialPresets(m.id)]).filter(([,list])=>list.length)),before.presets);
  assert.deepEqual([...materialSamples({added:true})].map(s=>s.key),before.samples);
  for(const [name,expected] of Object.entries(before.drawings)){
    const [edition,seed]=name.split('/');
    assert.equal(print(createCatalogCueProject(columnCue(original,{edition:edition==='original'?'':edition}),Number(seed))),expected,name);
  }
  const {saved,projects}=before.document,doc=parseGuidedDocument(JSON.stringify(saved));
  assert.deepEqual(doc,saved);
  assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved);
  assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(a=>createHash('sha256').update(JSON.stringify(a.project)).digest('hex')),projects);
});

test('the colours are offered as a draft only, and differ from the preset in two values',()=>{
  assert.deepEqual([...catalog.effects,...materials].map(e=>e.id).concat('constructor','__proto__').filter(id=>draftPresets(id).length),[effect]);
  assert.equal(draftPresets(effect).length,1);
  assert.ok(!materialPresets(effect).some(p=>p.name===candidate.name));
  const {color,accentColor,...rest}=candidate.options,{color:ink,accentColor:sun,...plain}=original.options;
  assert.deepEqual(rest,plain);
  assert.deepEqual([color,accentColor,ink,sun],['#8a8083','#9eaad5','#b49588','#ffd395']);
  assert.deepEqual([candidate.duration,candidate.effect,candidate.base],[original.duration,original.effect,original.name]);
  // No drawing of its own: the versions of the smoke stay the one that every basic shape has and the two confirmed ones.
  assert.deepEqual(editionsFor(effect,original.options.style).map(e=>e.id),['a-form',...drawings.slice(1)]);
  // Changing what one call returned leaves the next one alone.
  draftPresets(effect)[0].options.color='#000000';
  assert.equal(draftPresets(effect)[0].options.color,color);
});

test('every frame keeps its cells, opacity and light, and each tone becomes one other tone',()=>{
  for(const edition of drawings)for(const seed of seeds.slice(0,3))for(const glow of [0,1]){
    const pair=[original,candidate].map(p=>columnDrawing(seed,p,{edition,glow}));
    assert.deepEqual(pair.map(d=>d.project.duration),[length/30,length/30].map(()=>original.duration));
    for(let n=0;n<length;n++){
      const [a,b]=pair.map(d=>copy(d.read(n))),name=[edition,seed,glow,n].join('/'),there=new Map(),back=new Map();
      assert.equal(differ(a,b).shape,0,name);
      let paired=true;
      a.color.forEach((v,i)=>{
        const w=b.color[i];
        if(!(v>>>24))return;
        paired&&=(there.get(v)??w)===w&&(back.get(w)??v)===v;
        there.set(v,w);back.set(w,v);
      });
      assert.ok(paired,name);
      // The preset gives no light. Turned on, it takes the darker gray and falls on
      // the same cells, except for the faintest edge, which rounds down to nothing.
      const top=v=>Math.max(v&255,v>>>8&255,v>>>16&255);
      if(glow)assert.ok(a.light.every((v,i)=>!top(v)===!top(b.light[i])||Math.max(top(v),top(b.light[i]))<=8),name);
      else assert.ok(!a.light.some(top)&&!b.light.some(top),name);
    }
  }
});

test('six gray tones from dark to light, without the yellow top',()=>{
  for(const edition of drawings)for(const seed of seeds){
    const [a,b]=[original,candidate].map(p=>copy(columnDrawing(seed,p,{edition}).read(18)));
    const tones=f=>[...new Set(f.color.filter(v=>v>>>24))].map(v=>oklab([v&255,v>>>8&255,v>>>16&255])).sort((p,q)=>p[0]-q[0]);
    const [was,is]=[a,b].map(tones);
    assert.deepEqual([was.length,is.length],[6,6]);
    // Each step is still a clear one, and the light tones have next to no colour.
    is.forEach((t,i)=>assert.ok(!i||t[0]-is[i-1][0]>5,'step '+i));
    assert.ok(is.slice(3).every(t=>Math.hypot(t[1],t[2])<2.5),String(is));
    assert.ok(is[5][0]<was[5][0]-8&&is[5][0]>75,'top '+[was[5][0],is[5][0]]);
    assert.ok(look(a,'dark').yellow>15&&look(b,'dark').yellow===0,seed+' '+edition);
  }
});

test('on both backgrounds the masses stay readable and the end comes at most a frame or two sooner',()=>{
  const body=[4,8,13,18,22,26,30],end=[37,38,39,40,41,42,43,44,45,46];
  for(const edition of drawings)for(const seed of edition?[5,9]:[...seeds,110,67]){
    const pair=[original,candidate].map(p=>columnDrawing(seed,p,{edition})),frames=pair.map(d=>new Map([...body,...end].map(n=>[n,copy(d.read(n))])));
    for(const back of Object.keys(backs)){
      const name=[edition,seed,back].join('/'),at=n=>frames.map(list=>look(list.get(n),back));
      for(const n of body){
        const [was,is]=at(n);
        assert.ok(is.shade>was.shade*.75,name+' shade '+n+' '+[was.shade,is.shade]);
        assert.ok(is.lost<=was.lost+3,name+' outline '+n+' '+[was.lost,is.lost]);
      }
      const [was,is]=[0,1].map(v=>end.findLast(n=>at(n)[v].seen>=20));
      assert.ok(is>=was-2&&is>=39,name+' end '+[was,is]);
    }
  }
});

test('choose, return, save, reopen, keep as a personal preset and export',()=>{
  const cue=applyMaterialPreset(createGuidedCue(effect),original),plain=structuredClone(cue);
  applyMaterialPreset(cue,candidate);
  assert.notDeepEqual(cue.options,plain.options);
  assert.deepEqual({...cue,options:{...cue.options,color:plain.options.color,accentColor:plain.options.accentColor}},plain);
  applyMaterialPreset(cue,original);
  assert.deepEqual(cue,plain);
  // A document holds the values only, so it opens the same whatever becomes of the draft.
  const doc=parseGuidedDocument(serializeGuidedDocument({...reviewDocument(columnCue(candidate,{edition:'mixed-sizes-2'}),'검토'),seed:9}));
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(doc)),doc);
  assert.ok(!/ash-column|회색 윗면/.test(JSON.stringify(doc)));
  const [{project}]=compileGuidedDocument(doc).recipe.assets,drawing=columnDrawing(9,candidate,{edition:'mixed-sizes-2'}),compiled=compileProject(project);
  for(const n of [4,18,33,42]){
    const saved=copy(renderProject(project,n/30,{compiled,planesOnly:true}).frame);
    assert.ok(!Buffer.compare(bytes(saved.color),bytes(drawing.read(n).color)),'F'+n);
  }
  // The sheet of the exported work: the same layout, other colours.
  const [a,b]=[original,candidate].map(p=>buildAtlas(createCatalogCueProject(columnCue(p),9)));
  assert.deepEqual([b.width,b.height],[a.width,a.height]);
  assert.ok(a.rgba.some((v,i)=>v!==b.rgba[i])&&a.rgba.every((v,i)=>i%4<3||v===b.rgba[i]));
  const map=new Map(),storage={get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  savePreset(storage,'내 기둥',snapshotMaterial(columnCue(candidate),9));
  const [own]=listPresets(storage).items.map(item=>presetCue(item,1));
  assert.deepEqual(own.options,{...candidate.options,patternSeed:9});
});
