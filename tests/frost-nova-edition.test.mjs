import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,
  parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject,validateProject} from '../src/core/runtime.js';
import {composeProjects} from '../src/core/composition.js';
import {buildAtlas} from '../src/core/export.js';
import {createEasyDocument} from '../studio/easy/easy-model.js';
import {placeMaterialBundle} from '../studio/easy/library-model.js';
import {materialGroups} from '../studio/advanced/material-groups.js';
import {loadShelf,saveBundle,saveDraft} from '../studio/materials/storage.js';
import {createBundlePlayer,newBundle,newMaterialLayer,normalizeBundle} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {materialSources} from '../src/effects/material-parts/index.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {backs,branches,effects,frostCue,frostDrawing,gather,length,rise,seeds,shown,source} from '../tools/frost-nova/drawings.js';

const edition='narrow-glow',id=source+'#snowflake',ring=source+'#ring',kinds=Object.keys(effects);
const original=JSON.parse(readFileSync(new URL('fixtures/frost-nova-original.json',import.meta.url)));
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const parts=materialSources.find(s=>s.id===source).parts.map(p=>source+'#'+p.key);
const channels=[0,8,16];
// A failed deepEqual spends minutes on the difference between two whole frames.
const same=(a,b)=>!Buffer.compare(bytes(a),bytes(b));
const lit=f=>f.light.reduce((n,l)=>n+((l&0xffffff)!==0),0);
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;
function print(frames){
  const all=createHash('sha256');
  for(const f of frames)all.update(bytes(f.color)).update(bytes(f.light));
  return all.digest('hex');
}
const every=(count,read)=>(function*(){for(let n=0;n<count;n++)yield read(n);})();
function digests(document){
  return compileGuidedDocument(document).recipe.assets.map(({project})=>{
    const compiled=compileProject(project);
    return print(every(Math.round(project.duration*30),n=>renderProject(project,n/30,{compiled,planesOnly:true}).frame));
  });
}
const bundleOf=(ids,change={})=>({...newBundle(),timing:'original',layers:ids.map(part=>({...newMaterialLayer(part),...change[part]}))});
function storage(){
  const map=new Map();
  return {get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,
    setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}

test('drawings, a saved document and a saved bundle from before this version look the same',()=>{
  for(const [name,{all}] of Object.entries(original.drawings)){
    const [kind,seed]=name.split('/');
    assert.equal(print(every(length,frostDrawing(kind,Number(seed)).read)),all,name);
  }
  const {saved,digests:before}=original.document,document=parseGuidedDocument(JSON.stringify(saved));
  assert.deepEqual(document,saved);
  assert.deepEqual(JSON.parse(serializeGuidedDocument(document)),saved);
  assert.deepEqual(digests(document),before);
  const bundle=normalizeBundle(original.bundle.saved),player=createBundlePlayer(bundle);
  assert.deepEqual(bundle.layers,original.bundle.saved.layers);
  assert.equal(print(every(player.frames,player.render)),original.bundle.digest);
});

test('nothing chooses the narrow glow by itself',()=>{
  assert.ok(!Object.hasOwn(newMaterialLayer(id),'edition'));
  for(const kind of kinds)assert.ok(!Object.hasOwn(createGuidedCue(effects[kind]).options,'edition'));
  const offers=e=>editionsFor(e).some(v=>v.id===edition);
  assert.deepEqual(materialCatalog.filter(p=>offers(p.id)).map(p=>p.id),[id]);
  const all=[...catalog.effects.map(e=>e.id),...materialCatalog.map(partEffectId)];
  assert.deepEqual(all.filter(offers).sort(),Object.values(effects).sort());
});

test('only the light behind the gathering snowflake changes, and only by losing width',()=>{
  for(const seed of seeds)for(const kind of kinds){
    const before=frostDrawing(kind,seed),after=frostDrawing(kind,seed,edition);
    for(let n=0;n<length;n++){
      const a=before.read(n),b=after.read(n),at=[kind,seed,'F'+n].join(' ');
      assert.ok(same(b.color,a.color),at);
      assert.equal(same(b.light,a.light),n<gather.first||n>gather.last,at);
      if(n>gather.last)continue;
      for(let i=0;i<a.light.length;i++)for(const s of channels)
        assert.ok((b.light[i]>>>s&255)<=(a.light[i]>>>s&255),at);
    }
  }
});

test('the light keeps its centre, colour and beat at a quarter of the width',()=>{
  const [before,after]=[undefined,edition].map(e=>frostDrawing('flake',4,e)),{x,y}=before;
  const reach=f=>{
    let far=0;
    for(let i=0;i<f.light.length;i++)if(f.light[i]&0xffffff)
      far=Math.max(far,Math.hypot(i%f.w+.5-x,Math.floor(i/f.w)+.5-y+rise));
    return far;
  };
  const sizes=[before,after].map(d=>Array.from({length:gather.last+1},(_,n)=>reach(d.read(n))));
  for(let n=0;n<=gather.last;n++){
    assert.ok(Math.abs(sizes[1][n]-sizes[0][n]/4)<1.2,'F'+n+' '+sizes.map(s=>s[n]));
    const [a,b]=[before,after].map(d=>d.read(n)),i=(y-rise)*a.w+x;
    const [was,is]=[a,b].map(f=>channels.map(s=>f.light[i]>>>s&255));
    // The falloff is steeper, so the cell next to the centre gives up a little.
    is.forEach((v,s)=>{
      assert.ok(v>=was[s]*.7,'centre F'+n);
      assert.ok(Math.abs(v/is[2]-was[s]/was[2])<.03,'colour F'+n);
    });
    // Every clear step of the original light is a step the same way.
    const step=n?sizes[0][n]-sizes[0][n-1]:0;
    if(Math.abs(step)>4)assert.ok((sizes[1][n]-sizes[1][n-1])*step>0,'beat F'+n);
  }
});

test('arms and side branches appear on a bright background and stay clear on a dark one',()=>{
  const flakes=[undefined,edition].map(e=>frostDrawing('flake',4,e));
  const still=(d,n)=>({x:d.x,y:d.y,frame:d.read(n)});
  const lost=list=>list.filter(v=>v<12).length/list.length;
  for(const n of [9,10,11,12]){
    const [a,b]=flakes.map(d=>still(d,n)),read=(s,back,light)=>branches(a,s,backs[back],light);
    assert.equal(lost(read(a,'bright')),1,'original F'+n);
    assert.ok(lost(read(b,'bright'))<=.3,'F'+n);
    // Within a few steps of what turning the light off shows.
    assert.ok(mean(read(b,'bright'))>=mean(read(b,'bright',false))-4,'F'+n);
    assert.ok(mean(read(b,'dark'))>mean(read(a,'dark')),'dark F'+n);
    for(const seed of seeds){
      const drawings=[undefined,edition].map(e=>frostDrawing('whole',seed,e));
      const [was,is]=drawings.map(d=>mean(branches(a,still(d,n),backs.bright)));
      assert.ok(is>was+15,'whole '+seed+' F'+n);
    }
  }
});

test('layer, material bundle and complete effect draw the same light, also with another palette',()=>{
  for(const options of [{},{seed:5},{seed:1234,palette:['#201030','#ff3060','#ffc040']}]){
    // The complete effect is the untouched original, so leave the ring's repair out.
    const player=ids=>createBundlePlayer({...newBundle(),timing:'original',options,
      layers:ids.map(part=>({id:part,delay:0,hidden:false,...(part===id?{edition}:{})}))});
    const players={flake:player([id]),whole:player(parts)};
    for(const kind of kinds){
      const cue=frostCue(kind,4,edition);
      Object.assign(cue.options,structuredClone(options));
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
      const [px,py]=kind==='flake'?[144,150]:[project.width/2,project.height/2];
      for(const n of [0,...shown,40,90]){
        const a=renderProject(project,n/30,{compiled,planesOnly:true}).frame,b=players[kind].render(n);
        for(let y=-150;y<42;y++)for(let x=-144;x<144;x++){
          const i=(y+py)*a.w+x+px,j=(y-b.oy)*b.w+x-b.ox;
          // The packaged effect rounds some coloured cells on a grid line the other way,
          // with or without a version. The tests around this one compare their colours.
          if(kind==='flake'&&a.color[i]!==b.color[j]||(a.light[i]&0xffffff)!==(b.light[j]&0xffffff))
            assert.fail([kind,n,x,y].join(' '));
        }
      }
    }
  }
});

test('the ring keeps its own repair next to a chosen snowflake',()=>{
  const plain=createBundlePlayer(bundleOf(parts)),chosen=createBundlePlayer(bundleOf(parts,{[id]:{edition}}));
  assert.equal(newMaterialLayer(ring).quality.version,'enhanced-v2');
  for(let n=0;n<length;n++){
    const a=structuredClone(plain.render(n)),b=chosen.render(n);
    assert.ok(same(b.color,a.color),'F'+n);
    assert.equal(same(b.light,a.light),n>gather.last,'F'+n);
  }
  // The repair is visible at all, so the loop above would notice it missing.
  const bare=bundleOf(parts,{[id]:{edition}});
  for(const layer of bare.layers)delete layer.quality;
  assert.ok(!same(createBundlePlayer(bare).render(32).color,chosen.render(32).color));
});

test('a trimmed layer repeats the narrow glow every time',()=>{
  const cue=frostCue('flake',4,edition);
  cue.options.timing='active';
  cue.duration=26/30;
  const project=createCatalogCueProject(cue,1),read=n=>renderProject(project,n/project.fps).frame;
  const whole=frostDrawing('flake',4,edition);
  for(const n of [0,6,12]){
    const [first,again]=[read(n),read(n+13)];
    assert.ok(same(again.color,first.color)&&same(again.light,first.light),'F'+n);
    assert.equal(lit(read(n)),lit(whole.read(n)));
  }
});

test('the choice survives saving, reopening and handing over, and going back restores the original',()=>{
  const plain=bundleOf([ring,id]),bundle=structuredClone(plain);
  plain.name=bundle.name='서리 버전 시험';
  setEdition(bundle.layers[1],edition);
  assert.deepEqual(normalizeBundle(JSON.parse(JSON.stringify(bundle))).layers,bundle.layers);
  const store=storage();
  saveBundle(store,bundle);saveDraft(store,bundle);
  const shelf=loadShelf(store);
  assert.equal(shelf.damaged,0);
  assert.deepEqual([shelf.items[0].bundle,shelf.draft].map(b=>b.layers[1].edition),[edition,edition]);

  const place=b=>placeMaterialBundle(createEasyDocument(),b,{type:'new'}).document;
  const doc=place(bundle),before=place(plain),chosen=d=>d.cues.find(c=>c.effect===effects.flake);
  assert.equal(chosen(doc).options.edition,edition);
  assert.deepEqual(doc.cues.map(c=>c.options.quality),before.cues.map(c=>c.options.quality));
  const reopened=parseGuidedDocument(serializeGuidedDocument(doc));
  assert.deepEqual(reopened,doc);
  assert.notDeepEqual(digests(reopened),digests(before));
  setEdition(chosen(reopened).options);
  assert.deepEqual(reopened,before);
  assert.deepEqual(digests(reopened),digests(before));

  // The advanced editor receives it inside a composed project.
  const {inputs,options}=materialGroups(null,bundle,true),project=composeProjects(inputs,options);
  const settings=validateProject(JSON.parse(JSON.stringify(project))).composition.inputs.map(i=>i.project.params.settings);
  assert.deepEqual(settings.map(s=>s.edition).filter(Boolean),[edition]);
});

test('the complete effect keeps its choice, and each effect accepts only its own version',()=>{
  const before=structuredClone(original.document.saved),doc=structuredClone(before);
  setEdition(doc.cues[0].options,edition);
  const reopened=parseGuidedDocument(serializeGuidedDocument(doc));
  assert.deepEqual(reopened,doc);
  assert.equal(compileGuidedDocument(reopened).recipe.assets[0].project.provenance.edition,edition);
  setEdition(reopened.cues[0].options,'');
  assert.deepEqual(reopened,before);
  for(const value of ['original','held-path','',null,true]){
    const bad=structuredClone(before);
    bad.cues[0].options.edition=value;
    assert.throws(()=>validateGuidedDocument(bad),/그림 버전/);
  }
  for(const other of ['pixelfx-ball-lightning','extracted-ball-lightning-stroke']){
    const next={...structuredClone(before),cues:[createGuidedCue(other,'other')]};
    next.cues[0].options.edition=edition;
    assert.throws(()=>validateGuidedDocument(next),/그림 버전/,other);
  }
  assert.throws(()=>normalizeBundle(bundleOf([ring],{[ring]:{edition}})),/그림 버전/);
});

test('the packaged original is changed at one call only, and a different original is refused',()=>{
  const {source:text}=upstreamBundles.find(b=>b.id===effects.whole);
  const changed=editionSource(effects.whole,text,edition);
  assert.equal(changed.replace('(10 + L * 3) * 0.25','10 + L * 3'),text);
  assert.equal(changed.length,text.length+' * 0.25'.length+2);
  assert.throws(()=>editionSource(effects.whole,text.replace('10 + L * 3','12 + L * 3'),edition),/원본 서리 파동/);
  assert.throws(()=>editionSource(effects.whole,text,'held-path'),/그림 버전/);
});

test('exported sheets hold exactly the frames of the chosen version',()=>{
  for(const kind of kinds){
    const {project}=frostDrawing(kind,4,edition),{rgba,width,metadata,stats}=buildAtlas(project,{});
    assert.equal(metadata.frames.length,length);
    assert.equal(stats.clippedFrames,0);
    for(const n of shown){
      const {x,y,w,h}=metadata.frames[n].frame,drawn=renderProject(project,n/30).rgba;
      for(let row=0;row<h;row++)assert.deepEqual(
        rgba.slice(((y+row)*width+x)*4,((y+row)*width+x+w)*4),drawn.slice(row*w*4,(row+1)*w*4),kind+' F'+n);
    }
  }
});
