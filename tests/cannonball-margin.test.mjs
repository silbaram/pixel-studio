// The room above and below the gun smoke of the cannon shot. It gives back what
// the original frame cuts off and changes nothing else, and whatever was saved
// without it opens, plays and exports as before.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,parseGuidedDocument,serializeGuidedDocument,
  validateGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {createFrame,clearFrame} from '../upstream/src/core/fx.js';
import {createBundlePlayer,newBundle,newMaterialLayer,normalizeBundle} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {createPart} from '../src/effects/material-parts/index.js';
import {marginFor,setMargin} from '../src/effects/material-parts/margin.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {placeMaterialBundle} from '../studio/easy/library-model.js';
import {reviewDocument} from '../tools/review-file.js';
import {effects,room,shotCue,shotDrawing} from '../tools/shot-dirt/drawings.js';

const before=JSON.parse(readFileSync(new URL('fixtures/shot-dirt-original.json',import.meta.url)));
const {source,kinds}=effects.shot,id=source+'#cloud',length=effects.shot.length;
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
function print(frames,read){
  const all=createHash('sha256');
  for(let n=0;n<frames;n++){const f=read(n);all.update(bytes(f.color)).update(bytes(f.light));}
  return all.digest('hex').slice(0,24);
}
const drawn=project=>{
  const compiled=compileProject(project);
  return [project.width,project.height,print(Math.ceil(project.duration*project.fps-1e-9),n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame)].join(' ');
};

test('every layer and both complete effects draw what they drew, in the size they had',()=>{
  for(const [name,cue] of Object.entries(before.cues)){
    // The one new thing: the cloud and the complete effect have the room when they are added from now on.
    const {margin,...options}=createGuidedCue(name).options;
    assert.equal(margin,name===kinds.cloud||name===kinds.whole?'full':undefined,name);
    assert.deepEqual({...createGuidedCue(name),options},cue,name);
  }
  for(const list of [before.layers,before.effects])for(const [name,expected] of Object.entries(list)){
    const [effect,seed]=name.split('/'),cue=structuredClone(before.cues[effect]);
    cue.options.seed=Number(seed);
    assert.equal(drawn(createCatalogCueProject(cue,5)),expected,name);
  }
});

test('a saved bundle and a saved document open, play and export as they did',()=>{
  for(const [name,{saved,drawn:expected}] of Object.entries(before.bundles)){
    assert.deepEqual(normalizeBundle(saved).layers,saved.layers,name);
    const p=createBundlePlayer(saved);
    assert.equal([p.frame.w,p.frame.h,JSON.stringify(p.view),p.frames,print(p.frames,p.render)].join(' '),expected,name);
  }
  for(const [name,{saved,projects,drawn:expected,sheets}] of Object.entries(before.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(doc,saved,name);
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    compileGuidedDocument(doc).recipe.assets.forEach(({project},i)=>{
      assert.equal(sha(JSON.stringify(project)),projects[i],name+' '+i);
      assert.equal(drawn(project),expected[i],name+' '+i);
      const sheet=buildAtlas(project);
      assert.ok(sheets[i].startsWith(sheet.width+' '+sheet.height+' '+sha(sheet.rgba)),name+' sheet '+i);
    });
  }
});

test('with the room nothing is cut off, nothing inside the old frame moves, and time stays',()=>{
  // The seeds of the diagnosis, the control, and the highest ones out of a million.
  const cut={11:[64],15:[64],16:[64],17:[64],19:[64],53:[56],716405:[72],104417:[78],491911:[72],660190:[63]};
  for(const [seed,frames] of [...Object.entries(cut),[4,[]],[23,[]]]){
    const wide=createFrame(560,520,-200,-340),part=createPart(source,'cloud',{seed:Number(seed)});
    const [native,full]=['original','margin'].map(form=>shotDrawing('shot','cloud',Number(seed),form));
    assert.deepEqual([native,full].map(d=>[d.project.width,d.project.height,d.x,d.y,d.project.duration]),[[208,116,48,102,3.8],[208,212,48,150,3.8]]);
    const lost=[];
    for(let n=0;n<length;n++){
      if(n)part.update(1/30);
      if(n%4&&!frames.includes(n))continue;
      part.draw(clearFrame(wide));
      const p=copy(native.read(n)),q=copy(full.read(n)),a=room(native,p,full,q),b=room(full,q,{x:200,y:340},wide);
      assert.deepEqual([a.differ,b.differ,b.outside],[0,0,0],seed+' F'+n);
      if(a.outside)lost.push(n);
    }
    assert.ok(frames.every(n=>lost.includes(n))&&(frames.length||!lost.length),seed+' '+lost);
  }
});

test('the complete effect is cut at the same places, and a new one has the room and the original drawing',()=>{
  for(const [seed,frame] of [[17,64],[53,56],[4,47]]){
    const [native,full]=['original','margin'].map(form=>shotDrawing('shot','whole',seed,form));
    assert.deepEqual([native,full].map(d=>[d.project.width,d.project.height,d.x,d.y]),[[320,204,160,102],[320,300,160,150]]);
    const {outside,differ}=room(native,copy(native.read(frame)),full,copy(full.read(frame)));
    assert.equal(differ,0);
    assert.equal(outside>0,seed!==4,seed+' '+outside);
  }
  const fresh=createGuidedCue(kinds.whole).options;
  assert.equal(fresh.margin,'full');
  assert.ok(!('edition' in fresh));
  // The highest muzzle a person can set also fits.
  const cue=shotCue('shot','whole',716405,'margin'),height=catalog.effects.find(e=>e.id===kinds.whole).options.find(o=>o.key==='height');
  cue.options.height=height.max;
  const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
  for(const n of [60,66,72,78]){
    const f=renderProject(project,n/30,{compiled,planesOnly:true}).frame;
    assert.ok(!f.color.subarray(0,f.w).some(Boolean),'F'+n);
  }
});

test('only the gun smoke has the setting, and a wrong value is refused',()=>{
  const all=[...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)];
  assert.deepEqual([...new Set(all.filter(marginFor))].sort(),[kinds.cloud,kinds.whole,id].sort());
  const doc=reviewDocument(shotCue('shot','cloud',17,'margin'),'여백');
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(doc)),doc);
  for(const [effect,value] of [[kinds.cloud,'half'],[kinds.cloud,true],[kinds.cloud,undefined],[kinds.ball,'full']]){
    const cue=createGuidedCue(effect);
    cue.options.margin=value;
    assert.throws(()=>validateGuidedDocument(reviewDocument(cue,'여백')),effect+' '+value);
  }
  assert.throws(()=>normalizeBundle({...newBundle(),layers:[{id:source+'#solid',delay:0,hidden:false,margin:'full'}]}));
});

test('a layer keeps its setting from the library to the editor, on or off',()=>{
  for(const value of ['full',undefined]){
    const layer=newMaterialLayer(id),bundle={...newBundle(),options:{seed:17}};
    assert.equal(layer.margin,'full');
    setMargin(layer,value);
    bundle.layers=[layer];
    const p=createBundlePlayer(bundle);
    assert.deepEqual([p.frame.w,p.frame.h],value?[208,212]:[208,116]);
    const {document}=placeMaterialBundle(createLayerDocument(),bundle,{type:'add',stage:'impact'}),[cue]=document.cues;
    assert.equal(cue.options.margin,value);
    // The placement is about the origin, which both sizes share.
    assert.deepEqual(cue.placement,before.cues[kinds.cloud].placement);
    assert.equal(createCatalogCueProject(cue,1).height,value?212:116);
  }
});
