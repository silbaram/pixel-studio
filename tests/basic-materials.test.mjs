// The twelve basic materials, redrawn. A layer that was saved before keeps its picture to the byte; a new one starts with the redrawn
// version, which has every setting the old one has.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {catalog,createCatalogCueProject,createDefaultCue,createGuidedCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {REDRAWN,redrawnOf,redrawnShapes} from '../src/effects/basic-materials/edition.js';
import {materials,restyle,setOption,styleEditions,styleOptions} from '../src/effects/material-options.js';
import {applyMaterialPreset,materialPresets} from '../src/effects/material-presets.js';
import {applyRingPreset,ringPresets} from '../src/effects/ground-ring-presets.js';
import {editionsFor} from '../src/effects/material-parts/editions.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';

const pieces=['fireball','flash','embers','smoke'],specOf=id=>catalog.materials.find(m=>m.id===id)??catalog.effects.find(e=>e.id===id);
const shapes=[...catalog.materials.flatMap(m=>m.options[0].values.map(style=>[m.id,style])),...pieces.map(id=>[id])];
const named=([id,style])=>style??id;
function layer([id,style],{old=false,...changes}={}){
  const spec=specOf(id),cue=(old?createGuidedCue:createDefaultCue)(id);
  if(style)setOption(spec,cue,'style',style);
  for(const [key,value] of Object.entries(changes))if(key==='duration')cue.duration=value;else setOption(spec,cue,key,value);
  return cue;
}
/** Pictures at these parts of the length, on the 30 a second the Studio plays. */
function film(cue,parts,seed=5){
  const project=createCatalogCueProject(cue,seed),compiled=compileProject(project);
  return parts.map(q=>renderProject(project,Math.floor(q*project.duration*30+1e-6)/30+1e-4,{compiled}));
}
const count=(a,b)=>{const p=new Uint32Array(a.rgba.buffer,a.rgba.byteOffset,a.rgba.length/4),q=new Uint32Array(b.rgba.buffer,b.rgba.byteOffset,b.rgba.length/4);let n=0;for(let i=0;i<p.length;i++)if(p[i]!==q[i])n++;return n;};
const same=(a,b)=>!count(a,b);

// Three pictures of each shape as it was before this version, made with the Studio of that day.
const before={'에너지 구체':'d058979f594c','얼음 결정':'5e8cdc3c82e9','별의 핵':'731504261670','불꽃 꼬리':'db914eb31264','혜성 입자':'0b3510380057','나선 리본':'783c24a2b9c6','빛무리':'1febd435b10c','별빛 광선':'509a0137de20','고리 광채':'d654d3af6b3a',
  '이중 고리':'ea73352767df','육각 파동':'95309619a7c4','회전 파동':'e753c9ece897','불꽃 줄기':'325169f6c272','얼음 파편':'c12e0484a391','별가루':'c0c23118d5ed','뭉게연기':'c831045a5bc1','서리 안개':'7f0599b22181','마력 소용돌이':'c1ff1a4802c1','지면 연막':'37df12b45184',
  '전체 고리':'6a1f6a455194','앞쪽 절반':'1fa9bc816a2e','뒤쪽 절반':'00f4461b7df7','직선':'02239a46a6e5','곡선':'632d649218c3','나선':'e682ac2cfbe3',fireball:'fcb0c9d273fa',flash:'92d475411fef',embers:'b44fe78c7f1e',smoke:'ace9ed1a1439'};
test('a layer without a version keeps the picture it was saved with',()=>{
  assert.deepEqual(shapes.map(named),Object.keys(before));
  for(const shape of shapes){
    const hash=createHash('sha256');
    for(const picture of film(layer(shape,{old:true}),[.1,.4,.7]))hash.update(picture.rgba);
    assert.equal(hash.digest('hex').slice(0,12),before[named(shape)],named(shape));
  }
});
test('every shape is redrawn, says what changed, and draws the same again',()=>{
  assert.deepEqual([...redrawnShapes,'지면 연막'].sort(),shapes.map(named).sort());
  for(const shape of shapes){
    const [id,style]=shape,cue=layer(shape),parts=[.1,.3,.5,.7];
    assert.equal(cue.options.edition,REDRAWN);
    assert.equal(editionsFor(id,style)[0],redrawnOf(style??id));
    const now=film(cue,parts),was=film(layer(shape,{old:true}),parts);
    assert.ok(now.every(p=>p.stats.bounds&&!p.stats.clipped),named(shape));
    assert.deepEqual([now[0].width,now[0].height],[was[0].width,was[0].height]);
    // The smoke on the ground is the study all the others are measured by, and stays as it is.
    assert.equal(now.every((p,i)=>same(p,was[i])),style==='지면 연막',named(shape));
    assert.ok(now.every((p,i)=>same(p,film(cue,parts)[i])),named(shape)+' again');
  }
});
test('every setting still does something, and no value cuts off more than it did',{concurrency:false},()=>{
  for(const shape of shapes){
    const [id,style]=shape,spec=specOf(id),at=[.3,.6],usual=film(layer(shape),at),old=film(layer(shape,{old:true}),at);
    for(const o of spec.material?styleOptions(spec,style):spec.options){
      if(o.key==='style'||o.key==='edition')continue;
      const values=o.type==='number'?[o.min,o.max]:o.type==='color'?['#22ff66']:o.type==='boolean'?[false,true]:o.values;
      let does=false,did=false;
      for(const value of values){
        const now=film(layer(shape,{[o.key]:value}),at),was=film(layer(shape,{old:true,[o.key]:value}),at),name=named(shape)+' '+o.key+' '+value;
        does||=now.some((p,i)=>!same(p,usual[i]));did||=was.some((p,i)=>!same(p,old[i]));
        assert.ok(now.filter(p=>p.stats.clipped).length<=was.filter(p=>p.stats.clipped).length,name+' is cut off');
      }
      assert.ok(does||!did,named(shape)+' '+o.key+' does nothing');
    }
  }
});
test('what goes on for ever has no seam',()=>{
  for(const shape of shapes.filter(([id])=>['part-body','part-trail','part-glow','fireball'].includes(id)))for(const duration of [layer(shape).duration,1.7]){
    const cue=layer(shape,{duration}),project=createCatalogCueProject(cue,5),compiled=compileProject(project),n=Math.round(project.duration*30);
    const frames=Array.from({length:n},(_,i)=>renderProject(project,i/30+1e-4,{compiled}));
    const steps=frames.slice(1).map((p,i)=>count(p,frames[i])).sort((a,b)=>a-b),seam=count(frames.at(-1),frames[0]);
    assert.ok(seam<=steps.at(-1)*1.2,named(shape)+' '+duration+' '+seam+' of '+steps.at(-1));
  }
});
test('the two halves of the ring make up the whole',()=>{
  const at=[.15,.4,.7,.9],[whole,front,back]=catalog.materials.find(m=>m.id==='part-ring').options[0].values.map(style=>film(layer(['part-ring',style]),at));
  for(const [i,all] of whole.entries()){
    for(let k=3;k<all.rgba.length;k+=4)if(all.rgba[k]===255)assert.ok(front[i].rgba[k]===255||back[i].rgba[k]===255);
    const opaque=p=>{let n=0;for(let k=3;k<p.rgba.length;k+=4)n+=p.rgba[k]===255;return n;};
    assert.equal(opaque(front[i])+opaque(back[i]),opaque(all),'no cell in both');
  }
});
test('the version stays when the shape, a preset or a ring profile is chosen, and in a file',()=>{
  for(const spec of materials){
    const cue=createDefaultCue(spec.id);
    for(const style of spec.options[0].values)assert.equal(restyle(spec,cue.options,style).edition,REDRAWN);
    for(const preset of materialPresets(spec.id)){
      assert.equal(applyMaterialPreset(createDefaultCue(spec.id),preset).options.edition,REDRAWN);
      assert.ok(!Object.hasOwn(applyMaterialPreset(createGuidedCue(spec.id),preset).options,'edition'),'an old layer stays old');
    }
    assert.ok(styleEditions(spec,spec.options[0].values[0]).some(e=>e.id===REDRAWN));
  }
  for(const preset of ringPresets)assert.equal(applyRingPreset(createDefaultCue('part-ring'),preset.id).options.edition,REDRAWN);
  const doc={...createLayerDocument(),cues:shapes.slice(0,8).map((shape,i)=>({...layer(shape),id:'layer-'+i,phase:'impact',trigger:'contact',attachment:'snapshot'}))};
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(doc)),JSON.parse(JSON.stringify(doc)));
});
