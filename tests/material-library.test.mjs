import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {materialSources,createPart,createParts,materialFrame} from '../src/effects/material-parts/index.js';
import {materialCatalog,getMaterial,searchMaterials,roles} from '../src/effects/material-parts/catalog.js';
import {createBundlePlayer,newBundle,newMaterialLayer,normalizeBundle,readBundle,peakOf} from '../src/effects/material-parts/bundle.js';
import {thumbnailGrid,partFrames} from '../src/effects/material-parts/generated/frames.js';
import {loadShelf,saveBundle,removeBundle,setFavorite,saveDraft} from '../studio/materials/storage.js';
import {splitResults} from '../docs/material-audit/split-data.js';
import {clearFrame,createFx,createFrame} from '../upstream/src/core/fx.js';
import {buildThumbnails} from '../tools/material-audit/thumbnails.mjs';

const strike='lightning/lightning-strike',blast='explosions/big-explosion';
const bolt=strike+'#bolt',wave=blast+'#wave';
const layer=(id,delay=0)=>({id,delay,hidden:false});
const doc=(...layers)=>({...newBundle(),layers});
const visible=f=>f.color.some(Boolean)||f.light.some(Boolean);
const same=(a,b)=>['color','light'].every(k=>Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));

test('stable material IDs and roles agree with the source survey, including shared names',()=>{
  const text=readFileSync(new URL('../docs/material-audit/data.js',import.meta.url),'utf8');
  const {classification}=JSON.parse(text.slice(text.indexOf(' = ')+3).trim().slice(0,-1));
  assert.equal(materialCatalog.length,1890);
  assert.equal(new Set(materialCatalog.map(p=>p.id)).size,materialCatalog.length);
  assert.equal(new Set(materialCatalog.map(p=>p.row)).size,materialCatalog.length);
  assert.equal(Object.keys(partFrames).length,materialCatalog.length);
  for(const item of materialCatalog){
    assert.ok(roles[item.role]&&item.title&&item.label);
    const report=splitResults[item.source].layers.find(l=>l.key===item.key);
    assert.equal(report.windows[0][0],item.first);
    assert.equal(report.windows.at(-1)[1],item.last);
    assert.equal(item.peak,report.peak);
    const record=classification.records.find(r=>r.source===item.source&&r.label===item.label);
    if(record?.split)assert.equal(item.role,record.role);
  }
  assert.notEqual(getMaterial(blast+'#embers').id,getMaterial('fire/fireball#embers').id);
  assert.equal(searchMaterials({mode:'solo'}).length,24);
  assert.equal(searchMaterials({mode:'shared'}).length,1866);
  assert.equal(searchMaterials({source:blast,mode:'solo'}).length,10);
  assert.deepEqual(searchMaterials({role:'line',search:'번개 BOLT'}).map(p=>p.id),[bolt]);
  assert.deepEqual(searchMaterials({search:'충격파',favorites:new Set([bolt,wave])}).map(p=>p.id),[wave]);
  assert.deepEqual(searchMaterials({favorites:new Set()}),[]);
  assert.equal(searchMaterials({search:'얼음 창 냉기 고리'.normalize('NFD')})[0].key,'rings');
});

test('the actual atlas and measured bounds regenerate, including sparse and glow-only layers',()=>{
  const {pages,data}=buildThumbnails(splitResults);
  assert.equal(data,readFileSync(new URL('../src/effects/material-parts/generated/frames.js',import.meta.url),'utf8'));
  const {cellW,cellH,steps,rows,perPage}=thumbnailGrid;
  assert.equal(pages.length,Math.ceil(rows/perPage));
  for(const [index,png] of pages.entries()){
  assert.ok(png.equals(readFileSync(new URL('../studio/thumbnails/material-parts'+(index?'-'+index:'')+'.png',import.meta.url))));
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20);
  assert.equal(w,cellW*(steps+1));assert.equal(h,cellH*perPage);
  const idat=png.indexOf('IDAT');
  const pixels=inflateSync(png.subarray(idat+4,idat+4+png.readUInt32BE(idat-4)));
  const found=new Set();
  for(let y=0;y<h;y++){
    const start=y*(w*4+1);
    assert.equal(pixels[start],1);
    let alpha=0;
    for(let x=0;x<w;x++){
      alpha=(alpha+pixels[start+4+x*4])&255;
      if(alpha)found.add(Math.floor(y/cellH)*(steps+1)+Math.floor(x/cellW));
    }
  }
  assert.equal(found.size,Math.min(perPage,rows-index*perPage)*(steps+1));
  }
});

function referenceFrame({frame:{w,h,ox,oy}},source){
  const native=materialFrame(source);
  assert.ok(w>=native.w&&h>=native.h);
  assert.equal(ox,native.ox-(w-native.w)/2);
  assert.equal(oy,native.oy-(h-native.h)/2);
  return createFrame(w,h,ox,oy);
}

test('every single preview removes the initial wait without changing the representative pixels',()=>{
  for(const item of materialCatalog){
    const bundle=doc(layer(item.id)),player=createBundlePlayer(bundle);
    const fx=createPart(item.source,item.key),frame=referenceFrame(player,item.source);
    for(let i=0;i<item.poster;i++)fx.update(1/item.fps);
    fx.draw(frame);
    assert.ok(visible(frame),item.id);
    assert.ok(same(frame,player.render(peakOf(bundle,bundle.layers[0]))),item.id);
    assert.equal(player.frames,item.last-item.first+1);
  }
});

test('an original-timing bundle retains native occlusion and colors in both seek directions',async()=>{
  for(const source of materialSources){
    const bundle=doc(...source.parts.map(p=>layer(source.id+'#'+p.key)).reverse());
    bundle.timing='original';
    const player=createBundlePlayer(bundle);
    const original=await import('../upstream/src/fx/'+source.id+'.js');
    const frame=referenceFrame(player,source.id);
    for(const i of [0,Math.floor(player.frames*.3),player.frames-1,3]){
      const fx=createFx(original);
      for(let j=0;j<i;j++)fx.update(1/source.meta.fps);
      fx.draw(clearFrame(frame));
      assert.ok(same(frame,player.render(i)),source.id+' '+i);
    }
  }
});

test('combining sources respects delays, visibility and repeated backwards seeks',()=>{
  const input=doc(layer(bolt,5),layer(wave,10));
  const player=createBundlePlayer(input);
  assert.ok(!visible(player.render(4)));
  assert.ok(visible(player.render(5)));
  const at=structuredClone(player.render(15));
  player.render(1);
  assert.ok(same(at,player.render(15)));
  input.layers[1].hidden=true;
  const muted=createBundlePlayer(input);
  assert.ok(visible(muted.render(15))&&!same(at,muted.frame));
  input.layers[0].hidden=true;
  assert.ok(!visible(createBundlePlayer(input).render(15)));
  assert.ok(same(at,player.render(15)));
});

test('versioned bundles and earlier split selections round-trip without accepting foreign parts or options',()=>{
  const config={seed:73,palette:['#008000','#ffddee']};
  const selection={schema:'pixel-studio/material-selection@1',commit:newBundle().commit,source:strike,parts:['bolt','arcs'],
    frame:23,options:config,overlay:{source:blast,key:'wave',start:23,options:config}};
  const converted=readBundle(selection);
  assert.deepEqual(converted.layers,[newMaterialLayer(bolt),newMaterialLayer(strike+'#arcs'),{...newMaterialLayer(wave),delay:23}]);
  assert.equal(converted.timing,'original');
  assert.deepEqual(converted.options,config);
  assert.deepEqual(readBundle(JSON.parse(JSON.stringify(converted))),converted);
  const expected=materialFrame(strike);
  const group=createParts(strike,config,selection.parts);
  for(let i=0;i<24;i++)group.update(1/30);
  group.draw(expected);
  const imported=readBundle({...selection,overlay:null});
  assert.ok(same(createBundlePlayer({...converted,layers:converted.layers.slice(0,2)}).render(24),
    createBundlePlayer(imported).render(24)));
  for(const row of imported.layers)delete row.quality;
  assert.ok(same(expected,createBundlePlayer(imported).render(24)));
  assert.throws(()=>readBundle({...selection,commit:'x'}));
  assert.throws(()=>readBundle({...selection,parts:['not-a-part']}));
  assert.throws(()=>readBundle({...selection,options:{palette:['x','y']}}));
  for(const bad of [doc(),doc(layer(bolt),layer(bolt)),doc(layer(wave,-1)),doc(layer(wave,1.2)),
    doc(layer(wave,301)),doc(layer('unknown')),doc(null),{...converted,options:{seed:Infinity}}])
    assert.throws(()=>normalizeBundle(bad));
});

function storage(){
  const map=new Map();
  return {get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,
    setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
test('named bundles are isolated snapshots, stale deletion and damaged neighbors are handled safely',()=>{
  const store=storage(),input={...doc(layer(bolt)),name:'첫 묶음'};
  store.setItem('pixel-vfx-studio.vfx-library.v1.기존','original');
  for(const id of [bolt,wave])setFavorite(store,id,true);
  saveBundle(store,input);
  const saved=loadShelf(store).items[0];
  input.layers.push(layer(wave));
  assert.throws(()=>saveBundle(store,input),/같은 이름/);
  saveDraft(store,input);
  saveBundle(store,{...input,name:'다른 묶음'});
  const key=Array.from({length:store.length},(_,i)=>store.key(i)).find(k=>k.endsWith('첫 묶음'));
  store.setItem(key,'{');
  const results=loadShelf(store);
  assert.equal(saved.bundle.layers.length,1);
  assert.equal(results.items.length,1);
  assert.equal(results.draft.layers.length,2);
  assert.equal(results.damaged,1);
  assert.deepEqual(results.favorites,new Set([bolt,wave]));
  assert.throws(()=>removeBundle(store,saved),/다른 탭/);
  removeBundle(store,results.items[0]);
  assert.equal(loadShelf(store).items.length,0);
  assert.equal(store.getItem('pixel-vfx-studio.vfx-library.v1.기존'),'original');
});
