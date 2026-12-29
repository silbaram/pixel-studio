import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,
  parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,fx,renderProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {mixedSmoke} from '../src/effects/mixed-smoke.js';
import {smoke} from '../src/effects/pixel-smoke.js';
import {materialById,materials,restyle,setOption,styleEditions} from '../src/effects/material-options.js';
import {applyMaterialPreset,materialPresets,snapshotMaterial} from '../src/effects/material-presets.js';
import {editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {REDRAWN} from '../src/effects/basic-materials/edition.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {composeMaterials,materialRows,placePreset} from '../studio/easy/material-model.js';
import {listPresets,parsePreset,presetCue,samePresetSettings,savePreset,savePresetVersion} from '../studio/materials/preset-library.js';
import {materialSamples} from '../tools/material-samples.mjs';
import {billowCue,billowDrawing,edition,length,loose,pieces,second,seeds,settings,shown,style} from '../tools/billow/drawings.js';

const id='part-smoke',spec=materialById(id),styles=spec.options[0].values;
const original=JSON.parse(readFileSync(new URL('fixtures/billow-original.json',import.meta.url)));
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
// A failed deepEqual spends minutes on the difference between two whole frames.
const same=(a,b)=>!Buffer.compare(bytes(a),bytes(b));
const sha=text=>createHash('sha256').update(text).digest('hex');
function print(project){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<Math.ceil(project.duration*project.fps-1e-9);n++){
    const {frame}=renderProject(project,n/project.fps,{compiled,planesOnly:true});
    all.update(bytes(frame.color)).update(bytes(frame.light));
  }
  return all.digest('hex');
}
const cueFor=(options={})=>{
  const cue=createGuidedCue(id);
  Object.assign(cue.options,options);
  return cue;
};
const read=(options,seed=5)=>{
  const project=createCatalogCueProject(cueFor(options),seed),compiled=compileProject(project);
  return n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
};
const digests=doc=>compileGuidedDocument(doc).recipe.assets.map(a=>print(a.project));
const ink=f=>f.color.reduce((n,c)=>n+(c>>>24>0),0);
function storage(){
  const map=new Map();
  return {get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,
    setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}

test('every smoke shape, sample, stored document and personal material looks as it did before this version',()=>{
  for(const [name,expected] of Object.entries(original.drawings)){
    const [what,seed]=name.split('/');
    let cue=cueFor();
    if(styles.includes(what))cue.options=restyle(spec,cue.options,what);
    else{
      const preset=materialPresets(id).find(p=>'프리셋 '+p.name===what);
      applyMaterialPreset(cue,preset);
      cue.duration=preset.duration;
    }
    assert.equal(print(createCatalogCueProject(cue,Number(seed))),expected,name);
  }
  // The function that exported work carries as text.
  for(const [shape,expected] of Object.entries(original.sources))
    assert.equal(sha(createCatalogCueProject(cueFor(restyle(spec,cueFor().options,shape)),5).source),expected,shape);
  const {saved,digests:before}=original.document,doc=parseGuidedDocument(JSON.stringify(saved));
  assert.deepEqual(doc,saved);
  assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved);
  assert.deepEqual(digests(doc),before);
  const cue=presetCue(parsePreset('내 뭉게연기',original.preset.text),1);
  assert.equal(print(createCatalogCueProject(cue,42)),original.preset.digest);
});

test('only the billow offers the version, and nothing chooses it by itself',()=>{
  // Every shape has the redrawn version. These two belong to the billow alone.
  const own=(id,s)=>editionsFor(id,s).map(e=>e.id).filter(e=>e!==REDRAWN);
  const offers=materials.flatMap(m=>m.options[0].values.filter(s=>own(m.id,s).length).map(s=>m.id+'/'+s));
  assert.deepEqual(offers,[id+'/'+style]);
  assert.deepEqual(editionsFor(id,style).map(e=>e.id),[REDRAWN,edition,second]);
  assert.deepEqual([own(id),own(id,'constructor'),styleEditions(spec,'지면 연막').map(e=>e.id)],[[],[],[REDRAWN]]);
  for(const effect of catalog.effects)assert.ok(!Object.hasOwn(createGuidedCue(effect.id).options,'edition'));
  const samples=[...materialSamples({added:true})].map(s=>s.cue);
  assert.ok(samples.every(c=>!Object.hasOwn(c.options,'edition')));
});

test('no other material, shape or value is accepted',()=>{
  const doc=options=>({...createLayerDocument(),cues:[Object.assign(cueFor(options),
    {phase:'impact',trigger:'contact',attachment:'snapshot',reason:undefined})].map(({reason,...cue})=>cue)});
  validateGuidedDocument(doc({edition}));
  for(const value of ['original','held-path','narrow-glow','constructor','',null,true,1])
    assert.throws(()=>validateGuidedDocument(doc({edition:value})),/그림 버전/,String(value));
  for(const other of styles.filter(s=>s!==style))
    assert.throws(()=>validateGuidedDocument(doc({style:other,edition})),/그림 버전/,other);
  const glow=createGuidedCue('part-glow');
  glow.options.edition=edition;
  assert.throws(()=>createCatalogCueProject(glow,5),/그림 버전/);
});

test('a change of shape gives way to the redrawn picture, and a layer from before stays as it was',()=>{
  const plain=cueFor().options,chosen={...plain,edition};
  assert.deepEqual(restyle(spec,chosen,style),chosen);
  for(const other of styles.filter(s=>s!==style)){
    const moved=restyle(spec,chosen,other);
    assert.deepEqual(moved,{...restyle(spec,plain,other),edition:'a-form'},other);
    assert.deepEqual(restyle(spec,moved,style),{...plain,edition:'a-form'});
    assert.ok(!Object.hasOwn(restyle(spec,plain,other),'edition'));
  }
  const cue=cueFor({edition});
  setOption(spec,cue,'rise',30);
  assert.equal(cue.options.edition,edition);
  setOption(spec,cue,'style','마력 소용돌이');
  createCatalogCueProject(cue,5);
  assert.equal(cue.options.edition,'a-form');
  // A built-in sample is a set of values: it never brings back the drawing from before the versions.
  const sample=materialPresets(id)[0],before=applyMaterialPreset(cueFor(),sample).options;
  assert.ok(!Object.hasOwn(before,'edition'));
  assert.deepEqual(applyMaterialPreset(cueFor({edition}),sample).options,{...before,edition:'a-form'});
});

test('large masses and small rolls: one cloud with nothing floating while it is whole',()=>{
  let dotted=[0,0];
  for(let seed=1;seed<=40;seed++){
    const drawings=[undefined,edition].map(e=>billowDrawing(seed,e));
    for(const n of [4,11,16,20,22])drawings.forEach((d,v)=>{dotted[v]+=loose(d.read(n))>0;});
  }
  assert.ok(dotted[0]>150,'the original still has the pieces this version removes '+dotted[0]);
  assert.ok(dotted[1]<=2,'scenes with loose pieces '+dotted[1]);
  // The case of the diagnosis: the same cloud, as wide as before.
  const [before,after]=[undefined,edition].map(e=>billowDrawing(5,e));
  for(const n of [11,16,22]){
    const [a,b]=[before,after].map(d=>pieces(d.read(n)));
    assert.equal(b.length,1,'F'+n);
    assert.ok(a.length>=5);
    const [was,is]=[a,b].map(([body])=>body.right-body.left+1);
    assert.ok(Math.abs(is-was)<=was*.15,'width F'+n+' '+[was,is]);
  }
});

test('one or two masses lead and half of the puffs are small, where the original has them all alike',()=>{
  // Every puff asks for one light of its own size, so the lights tell the sizes.
  // The drawings run from text next to the runtime helpers, as in exported work.
  const sizes=(source,seed,count)=>{
    const draw=new Function('fx','return '+source)(fx),found=[],cue=billowCue(),o={...cue.options,glow:1,count};
    draw({glow:(x,y,size)=>found.push(size),each(){}},{o,q:.4,v:0,rand:(i,k=0)=>fx.rand(seed,i,k),c:fx.hex(o.color),accent:fx.hex(o.accentColor)});
    return found;
  };
  for(const seed of seeds){
    const [a,b]=[smoke,mixedSmoke].map(draw=>sizes(draw,seed,10)),order=list=>list.map((v,i)=>i).sort((i,j)=>list[j]-list[i]);
    assert.deepEqual([a.length,b.length],[10,10]);
    // The same puffs stay the larger ones, so a seed keeps its layout.
    assert.deepEqual(order(b),order(a),'seed '+seed);
    const [was,is]=[a,b].map(list=>list.toSorted((u,v)=>v-u));
    assert.ok(was[0]/was[9]<1.8,'original '+was);
    assert.ok(is[0]/is[9]>3&&is[0]/is[4]>2&&is[4]/is[9]<1.7,'seed '+seed+' '+is.map(v=>v.toFixed(1)));
    // One more puff never resizes the first ten.
    assert.deepEqual(sizes(mixedSmoke,seed,11).slice(0,10),b);
  }
});

test('colours, first and last drawing, light and overall size follow the original',()=>{
  const mean=[0,0];
  for(const seed of seeds){
    const drawings=[undefined,edition].map(e=>billowDrawing(seed,e,{options:{glow:1}}));
    for(let n=0;n<length;n++){
      const [a,b]=drawings.map(d=>d.read(n)),tones=[a,b].map(f=>new Set(f.color.filter(c=>c>>>24)));
      assert.equal(ink(a)>0,ink(b)>0,seed+' F'+n);
      // Six tones at one opacity. Smaller scraps may be missing one of them.
      const alpha=[...tones].map(t=>new Set([...t].map(c=>c>>>24)));
      if(ink(a)&&ink(b))assert.deepEqual(alpha[1],alpha[0],seed+' F'+n);
      if(n>=4&&n<=24)assert.deepEqual([...tones[1]].sort(),[...tones[0]].sort(),seed+' F'+n);
      if(n===16){mean[0]+=ink(a);mean[1]+=ink(b);}
      const lit=[a,b].map(f=>f.light.some(l=>l&0xffffff));
      assert.equal(lit[1],lit[0],seed+' F'+n);
    }
  }
  assert.ok(Math.abs(mean[1]/mean[0]-1)<.12,'area '+mean);
  assert.ok(!billowDrawing(5,edition).read(16).light.some(l=>l&0xffffff));
});

test('every control still does what it did, and both ends stay inside the canvas',()=>{
  const at=options=>read({edition,...options});
  const base=at({})(16),middle=f=>{
    let sum=0,row=0,n=0;
    for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24){sum+=i%f.w;row+=Math.floor(i/f.w);n++;}
    return {x:sum/n,y:row/n,n};
  };
  const {x,y}=middle(base);
  assert.ok(middle(at({drift:32})(16)).x>x+5&&middle(at({drift:-32})(16)).x<x-5);
  assert.ok(middle(at({rise:0})(16)).y>y+5);
  // Another puff adds to the cloud. It does not reshuffle the ones already there.
  for(const seed of seeds.slice(0,4)){
    const areas=Array.from({length:23},(_,k)=>ink(read({edition,count:k+2},seed)(16)));
    areas.forEach((area,k)=>assert.ok(!k||area>areas[k-1]*.93,seed+' count '+(k+2)));
    assert.ok(areas[0]<areas[8]*.6&&areas[22]>areas[8],seed+' '+areas);
  }
  assert.ok(middle(at({startSize:14})(4)).n>middle(at({startSize:2})(4)).n);
  assert.ok(pieces(at({spread:0})(16))[0].right-pieces(at({spread:0})(16))[0].left<pieces(base)[0].right-pieces(base)[0].left);
  assert.equal(ink(at({lifetime:50})(21)),0);
  assert.ok(at({opacity:.5})(16).color.every((c,i)=>(c>>>24<=128)&&(c>>>24>0)===(base.color[i]>>>24>0)));
  for(const change of [{turbulence:14},{color:'#5aa0e0'},{accentColor:'#401020'}])assert.ok(!same(at(change)(16).color,base.color));
  assert.ok(ink(at({ending:'중심으로 수축'})(30))<ink(at({})(30)));
  for(const seed of [3,5,9,53])for(const count of [2,24])for(const rise of [0,52])for(const drift of [-32,32]){
    const frames=read({edition,count,rise,drift,startSize:14,turbulence:14},seed);
    for(const k of [4,16,24,30]){
      const {color,w,h}=frames(k);
      for(let i=0;i<color.length;i++)if(color[i]>>>24){
        const u=i%w,v=(i-u)/w;
        assert.ok(u&&v&&u<w-1&&v<h-1,JSON.stringify({seed,count,rise,drift,k,u,v}));
      }
    }
  }
  for(const duration of [.3,1.35,8])for(const lifetime of [20,100]){
    const project=createCatalogCueProject({...cueFor({edition,lifetime}),duration},5);
    assert.equal(ink(renderProject(project,duration).frame),0,duration+' '+lifetime);
  }
});

test('the choice survives saving, personal materials and the material dialog, and the original comes back',()=>{
  const plain=structuredClone(original.document.saved),doc=structuredClone(plain);
  setEdition(doc.cues[0].options,edition);
  const reopened=parseGuidedDocument(serializeGuidedDocument(doc));
  assert.deepEqual(reopened,doc);
  const [first,...rest]=digests(reopened);
  assert.notEqual(first,original.document.digests[0]);
  assert.deepEqual(rest,original.document.digests.slice(1));
  assert.deepEqual(reopened.cues.map(c=>Object.hasOwn(c.options,'edition')),[true,false,false]);
  setEdition(reopened.cues[0].options);
  assert.equal(serializeGuidedDocument(reopened),serializeGuidedDocument(plain));

  const store=storage(),bare=snapshotMaterial(cueFor({color:'#7088a8'}),53),cue=structuredClone(bare);
  cue.options.edition=edition;
  savePreset(store,'버전 시험',bare);
  assert.ok(!samePresetSettings(bare,cue));
  savePresetVersion(store,listPresets(store).items[0],cue);
  const [item]=listPresets(store).items;
  assert.deepEqual([1,2].map(v=>presetCue(item,v).options),[bare.options,cue.options]);
  const placed=placePreset({...createLayerDocument(),seed:111},{type:'add',stage:'impact'},presetCue(item,2));
  assert.equal(placed.document.cues[0].options.edition,edition);

  const rows=change=>materialRows(placed.document,{type:'replace',cueId:placed.cueId,keepStyle:true})
    .map(r=>r.enabled?{...r,...change}:r);
  const replaced=change=>composeMaterials(placed.document,{type:'replace',cueId:placed.cueId},rows(change)).document.cues[0].options;
  assert.equal(replaced({color:'#112233'}).edition,edition);
  assert.equal(replaced({style:'서리 안개'}).edition,'a-form');
});

test('the exported source stands alone and the sheet holds exactly the drawn frames',()=>{
  for(const setting of settings.slice(0,2)){
    const {project,length:count}=billowDrawing(9,edition,setting),{source,duration}=JSON.parse(JSON.stringify(project));
    const {layers}=runInNewContext('(function(fx){"use strict";'+source+'})(fx)',{fx:{hex:fx.hex,mix:fx.mix,scale:fx.scale,rand:fx.rand}});
    for(const n of shown)assert.ok(same(renderProject(project,n/30,{compiled:{source,duration,layers}}).frame.color,
      renderProject(project,n/30).frame.color));
    const {rgba,width,metadata,stats}=buildAtlas(project,{});
    assert.equal(metadata.frames.length,count);
    assert.equal(stats.clippedFrames,0);
    for(const n of shown){
      const {x,y,w,h}=metadata.frames[n].frame,drawn=renderProject(project,n/project.fps).rgba;
      for(let row=0;row<h;row++)assert.ok(same(rgba.slice(((y+row)*width+x)*4,((y+row)*width+x+w)*4),
        drawn.slice(row*w*4,(row+1)*w*4)),setting.id+' F'+n);
    }
  }
  assert.equal(billowCue(undefined).options.edition,undefined);
});
