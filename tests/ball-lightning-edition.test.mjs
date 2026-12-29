import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,
  parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject,validateProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {createEasyDocument} from '../studio/easy/easy-model.js';
import {changeMaterialVariant,placeMaterialBundle} from '../studio/easy/library-model.js';
import {materialGroups} from '../studio/advanced/material-groups.js';
import {composeProjects} from '../src/core/composition.js';
import {loadShelf,saveBundle,saveDraft} from '../studio/materials/storage.js';
import {pickMaterial} from '../studio/materials/revisions.js';
import {createBundlePlayer,newBundle,newMaterialLayer,normalizeBundle} from '../src/effects/material-parts/bundle.js';
import {getMaterial,materialCatalog} from '../src/effects/material-parts/catalog.js';
import {materialSources} from '../src/effects/material-parts/index.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {createHeldBolt,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {rng} from '../upstream/src/core/index.js';
import {zigzag} from '../upstream/src/fx/lightning/_lib.js';
import {ballCue,ballDrawing,effects,length,seeds,shown,source,strike} from '../tools/ball-lightning/drawings.js';

const edition='held-path',id=source+'#stroke',kinds=Object.keys(effects);
const original=JSON.parse(readFileSync(new URL('fixtures/ball-lightning-original.json',import.meta.url)));
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const inside=n=>n>=strike.first&&n<=strike.last;
const white=f=>f.color.reduce((n,c)=>n+(c>>>24&&(c&0xffffff)===0xffffff),0);
const area=f=>f.color.reduce((n,c)=>n+(c!==0),0);
function print(drawing){
  const all=createHash('sha256');
  for(let n=0;n<length;n++){const f=drawing.read(n);all.update(bytes(f.color)).update(bytes(f.light));}
  return all.digest('hex');
}
function storage(){
  const map=new Map();
  return {get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,
    setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}

test('without a chosen version every frame is the one pinned before this change',()=>{
  for(const kind of kinds)for(const seed of seeds)
    assert.equal(print(ballDrawing(kind,seed)),original[kind+'/'+seed].all,kind+' '+seed);
});

test('a new pick starts with the version, a bare layer and a saved one do not get it by themselves',()=>{
  assert.equal(newMaterialLayer(id).edition,undefined);
  assert.equal(pickMaterial(id).edition,edition);
  for(const kind of kinds)assert.ok(!Object.hasOwn(createGuidedCue(effects[kind]).options,'edition'));
  const doc=placeMaterialBundle(createEasyDocument(),{...newBundle(),layers:[newMaterialLayer(id)]},{type:'new'}).document;
  const reopened=parseGuidedDocument(serializeGuidedDocument(doc));
  assert.deepEqual(reopened,doc);
  assert.ok(!Object.hasOwn(reopened.cues[0].options,'edition'));
  // Only the bolt and its complete effect offer this version.
  const offers=e=>editionsFor(e).some(v=>v.id===edition);
  assert.deepEqual(materialCatalog.filter(p=>offers(p.id)).map(p=>p.id),[id]);
  const all=[...catalog.effects.map(e=>e.id),...materialCatalog.map(partEffectId)];
  assert.deepEqual(all.filter(offers).sort(),Object.values(effects).sort());
});

test('the four drawings of one strike share bends, forks and the spot on the floor',()=>{
  for(let seed=0;seed<300;seed++){
    const calls=[],record=(p,{paths},power,C,size,o)=>calls.push({paths,power,...o});
    const draw=createHeldBolt(zigzag,record,rng),mute={line(){}};
    for(let n=60;n<69;n++)draw(mute,[],seed,n/30,n);
    assert.equal(calls.length,4);
    const top=calls.map(c=>c.paths[0].pts[0]),floor=calls.map(c=>c.paths[0].pts.at(-1));
    for(const {paths} of calls)assert.deepEqual(paths.map(p=>[p.w,p.pts.length]),calls[0].paths.map(p=>[p.w,p.pts.length]));
    for(const [i,{paths}] of calls.entries())for(const [j,{pts}] of paths.entries()){
      const before=calls[0].paths[j].pts;
      for(const [k,[x,y]] of pts.entries()){
        // Undo the ball's own travel: the same point of the same bolt is left.
        const [x0,y0]=before[k],height=y0/top[0][1];
        assert.ok(Math.abs(y/top[i][1]-height)<1e-9&&Math.abs(x-(top[i][0]-top[0][0])*height-x0)<1e-9,seed+' '+i);
        assert.ok(Math.hypot(x-x0,y-y0)<=Math.hypot(top[i][0]-top[0][0],top[i][1]-top[0][1])*(1+Math.abs(height-1))+1e-9);
      }
    }
    // The original computes the ball the same way. Its strike never leaves the floor spot.
    for(const [x,y] of floor)assert.ok(Math.abs(x-floor[0][0])<1e-9&&Math.abs(y)<1e-9);
    assert.deepEqual(calls.map(c=>c.power),[1,.8,.6,.3]);
  }
});

test('the first drawing is the original one, then core and body only get thinner',()=>{
  for(let seed=1;seed<=60;seed++){
    const now=ballDrawing('bolt',seed,edition),before=ballDrawing('bolt',seed);
    assert.deepEqual(now.read(62),before.read(62),'F62 '+seed);
    const frames=[62,63,64,65].map(now.read);
    for(let i=1;i<4;i++){
      assert.ok(white(frames[i])<white(frames[i-1]),'core '+seed+' F'+(62+i));
      assert.ok(area(frames[i])<area(frames[i-1]),'body '+seed+' F'+(62+i));
    }
    assert.equal(white(frames[3]),0);
    assert.ok(area(frames[3])>40);
    for(const {color,w,h} of frames)for(let i=0;i<color.length;i++)
      if(color[i])assert.ok(i%w&&i%w<w-1&&i>=w&&i<w*(h-1),'edge '+seed);
  }
});

test('the ball, the floor flash, the sparks and every other frame stay the original',()=>{
  for(const seed of seeds){
    const parts=[undefined,edition].map(e=>({bolt:ballDrawing('bolt',seed,e),whole:ballDrawing('whole',seed,e)}));
    for(let n=0;n<length;n++){
      const [before,after]=parts.map(p=>p.whole.read(n)),bolts=parts.map(p=>p.bolt.read(n));
      if(!inside(n)){
        assert.deepEqual(after,before,'whole F'+n);
        assert.deepEqual(bolts[1],bolts[0],'bolt F'+n);
        continue;
      }
      const [{bolt,whole}]=parts;
      // Only where one of the two bolts has drawn may the complete picture differ.
      for(let i=0;i<before.color.length;i++){
        const x=i%before.w-whole.x+bolt.x,y=Math.floor(i/before.w)-whole.y+bolt.y,j=y*bolts[0].w+x;
        const reach=x>=0&&y>=0&&x<bolts[0].w&&y<bolts[0].h;
        if(before.color[i]!==after.color[i])assert.ok(reach&&bolts.some(b=>b.color[j]),'colour F'+n);
        if(before.light[i]!==after.light[i])assert.ok(reach&&bolts.some(b=>b.light[j]&0xffffff),'light F'+n);
      }
      // The bolt still starts under the ball and ends in the floor flash.
      for(const y of [-4,-3]){
        let hit=false;
        for(let x=0;x<after.w;x++)hit||=after.color[(whole.y+y)*after.w+x]>>>24===255;
        assert.ok(hit,'floor F'+n);
      }
    }
  }
});

test('layer, material bundle and complete effect draw the same bolt, also with another palette',()=>{
  const parts=materialSources.find(s=>s.id===source).parts.map(p=>source+'#'+p.key);
  for(const options of [{},{seed:5},{seed:1234,palette:['#201030','#ff3060','#ffc040']}]){
    const player=ids=>createBundlePlayer({...newBundle(),timing:'original',options,
      layers:ids.map(part=>({id:part,delay:0,hidden:false,...(part===id?{edition}:{})}))});
    const players={bolt:player([id]),whole:player(parts)};
    for(const kind of kinds){
      const cue=ballCue(kind,9,edition);
      Object.assign(cue.options,structuredClone(options));
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
      const [px,py]=kind==='bolt'?[68,92]:[project.width/2,project.height/2];
      for(const n of [0,40,...shown,100]){
        const a=renderProject(project,n/30,{compiled,planesOnly:true}).frame,b=players[kind].render(n);
        for(let y=-92;y<12;y++)for(let x=-68;x<68;x++){
          const i=(y+py)*a.w+x+px,j=(y-b.oy)*b.w+x-b.ox;
          if(a.color[i]!==b.color[j]||(a.light[i]&0xffffff)!==(b.light[j]&0xffffff))assert.fail([kind,n,x,y].join(' '));
        }
      }
    }
  }
});

test('the cropped preview of the default bolt holds the whole new drawing',()=>{
  const player=createBundlePlayer({...newBundle(),timing:'original',layers:[{id,delay:0,hidden:false,edition}]});
  const {left,top,w,h}=player.view;
  for(const n of [62,63,64,65]){
    const f=player.render(n);
    for(let i=0;i<f.color.length;i++)if(f.color[i]){
      const x=i%f.w,y=Math.floor(i/f.w);
      assert.ok(x>=left&&x<left+w&&y>=top&&y<top+h,'F'+n);
    }
  }
});

test('a trimmed layer keeps one path per strike and takes a new one for the next',()=>{
  const cue=ballCue('bolt',9,edition);
  cue.options.timing='active';
  cue.duration=16/30;
  const project=createCatalogCueProject(cue,1),read=n=>renderProject(project,n/project.fps).frame;
  const first=[0,4,8,12].map(n=>createHash('sha256').update(bytes(read(n).color)).digest('hex'));
  assert.equal(new Set(first).size,4);
  // The whole clock repeats one loop, exactly as the complete effect does.
  const loop=ballCue('bolt',9,edition);
  loop.duration=8;
  const long=createCatalogCueProject(loop,1),at=n=>renderProject(long,n/30).frame;
  assert.deepEqual(at(62),at(182));
  assert.deepEqual(at(64),at(184));
});

test('the choice survives saving, reopening and handing over, and going back restores the original',()=>{
  const bundle={...newBundle(),name:'번개 버전 시험',timing:'original',layers:[{id,delay:0,hidden:false}]};
  const plain=structuredClone(bundle);
  setEdition(bundle.layers[0],edition);
  assert.deepEqual(normalizeBundle(JSON.parse(JSON.stringify(bundle))).layers,bundle.layers);
  const store=storage();
  saveBundle(store,bundle);saveDraft(store,bundle);
  const shelf=loadShelf(store);
  assert.equal(shelf.damaged,0);
  assert.equal(shelf.items[0].bundle.layers[0].edition,edition);
  assert.equal(shelf.draft.layers[0].edition,edition);

  const place=b=>placeMaterialBundle(createEasyDocument(),b,{type:'new'}).document;
  const doc=place(bundle),before=place(plain);
  assert.equal(doc.cues[0].options.edition,edition);
  const reopened=parseGuidedDocument(serializeGuidedDocument(doc));
  assert.deepEqual(reopened,doc);
  const frames=d=>{const {project}=compileGuidedDocument(d).recipe.assets[0];return shown.map(n=>renderProject(project,n/30).frame);};
  const now=ballDrawing('bolt',9,edition);
  assert.deepEqual(frames(reopened),shown.map(now.read));
  setEdition(reopened.cues[0].options);
  assert.deepEqual(reopened,before);
  assert.deepEqual(frames(reopened),shown.map(ballDrawing('bolt',9).read));

  const replaced=placeMaterialBundle(before,bundle,{type:'replace',cueId:before.cues[0].id}).document;
  assert.equal(replaced.cues[0].options.edition,edition);
  const back=placeMaterialBundle(replaced,plain,{type:'replace',cueId:before.cues[0].id}).document;
  assert.ok(!Object.hasOwn(back.cues[0].options,'edition'));
  assert.equal(changeMaterialVariant(doc,doc.cues[0].id,getMaterial(id)),doc);

  // The advanced editor receives it inside a composed project.
  const {inputs,options}=materialGroups(null,bundle,true),project=composeProjects(inputs,options);
  assert.equal(validateProject(JSON.parse(JSON.stringify(project))).composition.inputs[0].project.params.settings.edition,edition);
});

test('the complete effect keeps its choice in a document, and only real choices are accepted',()=>{
  const doc=createEasyDocument(),cue=createGuidedCue(effects.whole,doc.cues[0].id);
  doc.cues=[{...cue,delay:0}];
  const before=structuredClone(doc);
  setEdition(doc.cues[0].options,edition);
  const reopened=parseGuidedDocument(serializeGuidedDocument(doc));
  assert.deepEqual(reopened,doc);
  const project=compileGuidedDocument(reopened).recipe.assets[0].project;
  assert.equal(project.provenance.edition,edition);
  assert.ok(!Object.hasOwn(compileGuidedDocument(before).recipe.assets[0].project.provenance,'edition'));
  setEdition(reopened.cues[0].options,'');
  assert.deepEqual(reopened,before);
  for(const value of ['original','',null,true,{id:edition}]){
    const bad=structuredClone(before);
    bad.cues[0].options.edition=value;
    assert.throws(()=>validateGuidedDocument(bad),/그림 버전/);
  }
  // The basic materials, the coil and the lightning strike have versions of their own, so there the name is
  // refused instead of the setting.
  for(const [other,reason] of [['pixelfx-lightning-tesla-coil',/그림 버전/],['pixelfx-lightning-lightning-strike',/그림 버전/],['extracted-ball-lightning-crackle',/edition/i],
    ['part-glow',/그림 버전/],['part-smoke',/그림 버전/]]){
    const next=structuredClone(before);
    next.cues=[createGuidedCue(other,'other')];
    next.cues[0].options.edition=edition;
    assert.throws(()=>validateGuidedDocument(next),reason,other);
  }
  assert.throws(()=>normalizeBundle({...newBundle(),layers:[{id:source+'#crackle',delay:0,hidden:false,edition}]}),/그림 버전/);
  // The bolt has no strength setting, so neither version of that can sneak in.
  assert.throws(()=>normalizeBundle({...newBundle(),layers:[{id,delay:0,hidden:false,quality:{version:'enhanced-v2',strength:100}}]}));
});

test('the packaged original is changed at one call only, and a different original is refused',()=>{
  const {source:text}=upstreamBundles.find(b=>b.id===effects.whole);
  const changed=editionSource(effects.whole,text,edition);
  assert.equal(changed.split('heldBolt(p, C, o.seed, t, f);').length,2);
  assert.ok(!changed.includes('zigzag(rng(o.seed, 4, f)'));
  assert.throws(()=>editionSource(effects.whole,text.replace('0.28, 0.4','0.3, 0.4'),edition),/원본 번개/);
  assert.throws(()=>editionSource('pixelfx-lightning-lightning-strike',text,edition),/그림 버전/);
});

test('exported sheets hold exactly the frames of the chosen version',()=>{
  for(const kind of kinds){
    const {project}=ballDrawing(kind,9,edition),{rgba,width,metadata,stats}=buildAtlas(project,{});
    assert.equal(metadata.frames.length,length);
    assert.equal(stats.clippedFrames,0);
    for(const n of shown){
      const {x,y,w,h}=metadata.frames[n].frame,drawn=renderProject(project,n/30).rgba;
      for(let row=0;row<h;row++)assert.deepEqual(
        rgba.slice(((y+row)*width+x)*4,((y+row)*width+x+w)*4),drawn.slice(row*w*4,(row+1)*w*4),kind+' F'+n);
    }
  }
});
