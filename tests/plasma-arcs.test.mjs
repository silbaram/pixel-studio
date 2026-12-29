// The second drawing of the arcs of a plasma explosion, the confirmed one, beside the original
// and the first one. The lists offer it and not the first, which tests/plasma-approved.test.mjs
// holds. Both others stay what they were, the rest of the effect is the original's, and the complete effect and the layers it is made of differ in no place in
// which they do not in the original. tests/plasma-arcs-look.test.mjs measures the arcs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,parseGuidedDocument,serializeGuidedDocument,
  validateGuidedDocument} from '../src/core/guided-authoring.js';
import {COMPOSITION_LIMITS} from '../src/core/composition.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {buildAtlas} from '../src/core/export.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionRoom,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {restCalls} from '../src/effects/material-parts/short-arcs.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {placeMaterialBundle} from '../studio/easy/library-model.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {backs,boltDrawing,called,edges,effects,forms,layerId,picture,reach} from '../tools/plasma-arcs/drawings.js';
import {apart} from '../tools/plasma-arcs/report.mjs';
import {boltDocument,boltFile} from '../tools/plasma-arcs/review.js';
import {views} from '../tools/plasma-arcs/views.js';
import * as earlierReview from '../tools/bolt-batch-2/review.js';
import {airTexts,iceTexts,waterTexts,windTexts,earthTexts,energyTexts,magicTexts,secondAndLaterTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/plasma-arcs-before.json',import.meta.url)));
const mine='parted-plasma',first='relit-plasma',source='explosions/plasma-explosion',layer=source+'#arc',part='extracted-plasma-explosion-arc',whole='pixelfx-plasma-explosion',{length,seeds,shown}=effects.plasma;
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])],parts=materialCatalog.filter(p=>p.source===source);
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()}),differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
function drawn(project){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n++){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}
const nameless=doc=>{const {id,...rest}=JSON.parse(serializeGuidedDocument(doc));return rest;};
const layers=version=>parts.map(p=>{const made=newMaterialLayer(p.id);if(version&&p.id===layer)setEdition(made,version);return made;});
// A file of all layers of the effect, as the library puts it into the editor.
function layered(version,seed=17){
  const {document}=placeMaterialBundle(createLayerDocument(),{...newBundle(),name:'플라스마 폭발',timing:'original',options:{seed},layers:layers(version)},{type:'new'});
  return {...document,seed,id:'plasma-layers-'+(version??'original')};
}

test('the original and the first drawing are what they were: pictures, bundles, saved files with their names, and every packaged text',()=>{
  for(const [name,expected] of Object.entries(before.prints)){
    const [id,seed,version]=name.split(' '),cue=createGuidedCue(id);
    cue.options.seed=Number(seed);
    if(version)setEdition(cue.options,version);
    assert.equal(drawn(createCatalogCueProject(cue,5)),expected,name);
  }
  for(const [name,expected] of Object.entries(before.bundles)){
    const [timing,what,version]=name.split(' '),all=createHash('sha256');
    const player=createBundlePlayer({...newBundle(),timing,options:{seed:35},layers:layers(version).filter(l=>what==='all'||l.id===layer)});
    for(let n=0;n<player.frames;n++){const f=player.render(n);all.update(bytes(f.color)).update(bytes(f.light));}
    assert.equal([player.frames,JSON.stringify(player.view),all.digest('hex').slice(0,24)].join(' '),expected,name);
  }
  for(const [name,{file,saved,drawn:expected}] of Object.entries(before.files)){
    const [kind,form]=name.split('/'),doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project)),expected,name);
    if(!file)continue;
    // The page of the first drawing gives the same file, and this page gives that one for it.
    // Every file has a number of its own.
    const {id,...kept}=saved;
    assert.deepEqual([nameless(earlierReview.boltDocument('plasma',kind,17,form)),earlierReview.boltFile('plasma',kind,17,form)],[kept,file],name);
    if(form==='candidate')assert.deepEqual([nameless(boltDocument('plasma',kind,17,'first')),boltFile('plasma',kind,17,'first')],[kept,file],name);
  }
  assert.deepEqual([before.prints,before.bundles,before.files].map(o=>Object.keys(o).length),[12,8,6]);
  const texts=upstreamBundles.flatMap(({id,source:text})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,text,version))]));
  // Four of tests/ice-batch-1.test.mjs and two of tests/ice-second.test.mjs came after it.
  assert.deepEqual(Object.fromEntries(texts.filter(([name])=>name!==whole+' '+mine&&![...iceTexts,...airTexts,...waterTexts,...windTexts,...earthTexts,...magicTexts,...energyTexts,...secondAndLaterTexts].includes(name))),before.texts);
  assert.equal(texts.length,Object.keys(before.texts).length+1+iceTexts.length+airTexts.length+waterTexts.length+windTexts.length+earthTexts.length+magicTexts.length+energyTexts.length+secondAndLaterTexts.length);
});

test('the lists offer it and not the first drawing, both belong to these arcs alone, and every other effect and layer refuses them',()=>{
  const {title,earlier:was}=effects.plasma,places=[part,layer,whole].sort();
  assert.deepEqual([effects.plasma.edition,was.edition],[mine,first]);
  for(const [version,there,other] of [[mine,editionsFor,draftsFor],[first,draftsFor,editionsFor]]){
    assert.deepEqual(ids.filter(id=>other(id).some(e=>e.id===version)),[],version);
    assert.deepEqual(ids.filter(id=>there(id).some(e=>e.id===version)).sort(),places,version);
  }
  for(const id of places){
    assert.deepEqual([draftsFor(id),editionsFor(id)].map(list=>list.map(e=>[e.id,e.label])),[[[first,was.title+' · 검토 중']],[[mine,title]]],id);
    assert.ok(!/검토|선택판|추천|확정/.test(editionsFor(id)[0].hint)&&editionsFor(id)[0].hint!==draftsFor(id)[0].hint);
  }
  assert.ok(!('edition' in createGuidedCue(part).options)&&!('edition' in createGuidedCue(whole).options)&&!('edition' in newMaterialLayer(layer)));
  let refused=0;
  for(const id of ids)if(!id.includes('#')&&!places.includes(id)){
    const doc=boltDocument('plasma','smoke',17,'original');
    doc.cues[0]=createGuidedCue(id);
    for(const version of [mine,first]){
      doc.cues[0].options.edition=version;
      assert.throws(()=>validateGuidedDocument(doc),undefined,id+' '+version);
    }
    refused++;
  }
  assert.ok(refused>catalog.effects.length+400,String(refused));
});

test('the page shows what the editor shows for the same file, cell by cell: three versions, alone and in the whole effect, before both backgrounds',()=>{
  forms.forEach((form,k)=>{for(const kind of ['smoke','whole'])for(const seed of [seeds[k],1322,99]){
    const {recipe,scenario}=compileGuidedDocument(boltDocument('plasma',kind,seed,form)),show=prepareRecipePreview(recipe),{x,y}=scenario.events[0].event,drawing=boltDrawing('plasma',kind,seed,form);
    // An arc alone goes out with its last frame. The whole effect goes on.
    for(const n of seed===seeds[k]?[...shown,...kind==='whole'?[24,30,46]:[]]:[3,8,19])for(const back of Object.keys(backs)){
      const seen=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]}),f=drawing.read(n);
      const [a,b]=[seen.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
      let differs=0;
      for(let v=0;v<seen.height;v++)for(let u=0;u<seen.width;u++){
        const i=u-x+drawing.x,j=v-y+drawing.y;
        differs+=a[v*seen.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);
      }
      assert.equal(differs,0,[kind,form,seed,'F'+n,back].join(' '));
    }
  }});
  assert.deepEqual(forms.map(form=>called[form]),['원본','첫 검토판','선택판']);
});

test('only the arcs and their light change, on the frames 0 to 22 in which the original has them',()=>{
  for(const seed of [...seeds,3,41]){
    const two=['original','candidate'],alone=two.map(form=>boltDrawing('plasma','smoke',seed,form)),all=two.map(form=>boltDrawing('plasma','whole',seed,form));
    for(let n=0;n<length;n++){
      const [a,b]=alone.map(d=>copy(d.read(n))),[p,q]=all.map(d=>copy(d.read(n))),said=['s'+seed,'F'+n].join(' ');
      assert.deepEqual([a,b].map(f=>f.color.some(Boolean)),[n<=22,n<=22],said);
      assert.deepEqual([a,b].map(f=>f.light.some(v=>v&0xffffff)),[n<=22,n<=22],said);
      if(n>22){assert.equal(differ(p.color,q.color)+differ(p.light,q.light),0,said);continue;}
      assert.ok(differ(a.color,b.color)>3,said);
      const at=(d,f,plane,x,y)=>{const u=x+d.x,v=y+d.y;return u>=0&&v>=0&&u<f.w&&v<f.h?f[plane][v*f.w+u]:0;};
      for(let i=0;i<p.color.length;i++){
        if(p.color[i]===q.color[i]&&p.light[i]===q.light[i])continue;
        const x=i%p.w-all[0].x,y=Math.floor(i/p.w)-all[0].y;
        if(p.light[i]!==q.light[i])assert.notEqual(at(alone[0],a,'light',x,y),at(alone[1],b,'light',x,y),said+' light '+[x,y]);
        if(p.color[i]!==q.color[i]&&!(at(alone[0],a,'color',x,y)>>>24)&&!(at(alone[1],b,'color',x,y)>>>24))assert.fail(said+' '+[x,y]);
      }
    }
  }
});

// Where the complete effect and the bundle of its layers have other colours, place by place and
// not only as a sum. The bundle mends single cells of the shock rings and the complete effect
// does not, so there are some in the original. The first drawing had four more on seed 35.
test('the complete effect and its layers have one light, and other colours in no place in which the original has not',()=>{
  const added={};
  for(const seed of [35,4,1322,99,76]){
    const [was,then,now]=forms.map(form=>apart(seed,form));
    assert.deepEqual([was,then,now].map(f=>f.light),[0,0,0],'s'+seed);
    assert.ok([was,then,now].every(f=>f.looked>2e6)&&was.cells.size>1900,'s'+seed+' '+[was.looked,was.cells.size]);
    const fresh=[...now.cells.keys()].filter(at=>!was.cells.has(at));
    assert.deepEqual(fresh,[],'s'+seed);
    for(const [at,pair] of now.cells)assert.deepEqual(pair,was.cells.get(at),['s'+seed,at].join(' '));
    // Places that are gone lie under an arc now, so it is not many of them.
    assert.ok(was.cells.size-now.cells.size<40,'s'+seed);
    added[seed]=[...then.cells.keys()].filter(at=>!was.cells.has(at));
  }
  assert.deepEqual(added[35],['3,-44,-33','3,-33,10','9,42,25','12,19,30']);
  assert.ok(Object.values(added).every(list=>list.length>=2),JSON.stringify(added));
});

test('a layer alone, a bundle and a file of all layers each hold it by itself, and it leaves no trace when it is taken back',()=>{
  const at=parts.findIndex(p=>p.id===layer),[plain,made,then]=[undefined,mine,first].map(version=>layered(version)),strip=({id,...doc})=>doc;
  assert.equal(plain.cues.length,parts.length);
  const again=parseGuidedDocument(serializeGuidedDocument(made)),own=again.cues.findIndex(cue=>cue.effect===part);
  assert.deepEqual(again,parseGuidedDocument(serializeGuidedDocument(made)));
  assert.deepEqual(again.cues.flatMap(cue=>cue.options.edition??[]),[mine]);
  assert.ok(at>=0&&own>=0);
  // Every other layer of that file draws what it drew, and the arcs one of three pictures.
  const [a,b,c]=[plain,made,then].map(doc=>compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project)));
  a.forEach((print,i)=>assert.deepEqual([b[i]===print,c[i]===print],[i!==own,i!==own],plain.cues[i].effect));
  assert.notEqual(b[own],c[own]);
  // Back to the original, and from one drawing to the other.
  for(const [to,doc] of [[undefined,plain],[first,then]]){
    const back=structuredClone(made);
    setEdition(back.cues[own].options,to);
    assert.deepEqual(strip(back).cues,strip(doc).cues);
  }
  for(const kind of ['smoke','whole']){
    const doc=boltDocument('plasma',kind,17,'candidate'),back=structuredClone(doc);
    assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(doc)),doc);
    assert.deepEqual(doc.cues.map(cue=>[cue.effect,cue.options.edition]),[[kind==='whole'?whole:part,mine]]);
    setEdition(back.cues[0].options,undefined);
    assert.deepEqual(back.cues,boltDocument('plasma',kind,17,'original').cues);
  }
  const files=[17,35].flatMap(seed=>['smoke','whole'].flatMap(kind=>forms.map(form=>boltFile('plasma',kind,seed,form))));
  assert.equal(new Set(files).size,12,files.join());
  assert.equal(new Set(['smoke','whole'].flatMap(kind=>forms.map(form=>boltDocument('plasma',kind,17,form).name))).size,6);
  // A bundle that has it drawn is not the worse for the next one, and frames may come in any order.
  const player=createBundlePlayer({...newBundle(),timing:'original',options:{seed:35},layers:layers(mine)}),frames=[1,4,9,20,30],were=frames.map(n=>copy(player.render(n)));
  for(const i of [4,0,3,1,2,2,0]){
    const f=player.render(frames[i]);
    assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,'F'+frames[i]);
  }
  // What marks a cell of the ring that is not to be mended is gone when the picture is done.
  for(let n=0;n<=22;n++)assert.ok(!player.render(n).color.some(v=>v&&!(v>>>24)),'F'+n);
});

test('the sheet that is exported is the picture of its own path: the arcs alone, the whole effect, and every layer of the file',()=>{
  const packed=(project,at,label)=>{
    const sheet=buildAtlas(project),{frames}=sheet.metadata,compiled=compileProject(project);
    assert.equal(sheet.stats.clippedFrames,0,label);
    assert.ok(sheet.width<=4096&&sheet.height<=4096,label);
    for(const n of at){
      const {rgba}=renderProject(project,n/project.fps,{compiled,background:null}),{x,y,w,h}=frames[n].frame;
      let differs=0,there=0;
      for(let v=0;v<h;v++)for(let u=0;u<w*4;u++){
        const cell=sheet.rgba[((y+v)*sheet.width+x)*4+u];
        differs+=cell!==rgba[v*w*4+u];there+=cell>0;
      }
      assert.ok(!differs&&there,[label,'F'+n,differs,there].join(' '));
    }
    return sheet;
  };
  for(const kind of ['smoke','whole']){
    const [was,then,now]=forms.map(form=>{const {project}=compileGuidedDocument(boltDocument('plasma',kind,35,form)).recipe.assets[0];return [project,packed(project,[0,4,9,12,19],kind+' '+form)];});
    for(const [project,sheet] of [then,now]){
      assert.deepEqual([project.width,project.height,project.fps,project.duration,project.pivot,project.provenance?.renderOffset],[was[0].width,was[0].height,was[0].fps,was[0].duration,was[0].pivot,was[0].provenance?.renderOffset],kind);
      assert.deepEqual([sheet.width,sheet.height],[was[1].width,was[1].height]);
      assert.ok(differ(sheet.rgba,was[1].rgba)>100,kind);
    }
    assert.ok(differ(then[1].rgba,now[1].rgba)>100,kind);
  }
  const {assets}=compileGuidedDocument(layered(mine,35)).recipe;
  assert.equal(assets.length,parts.length);
  assets.forEach(({project},i)=>{const compiled=compileProject(project),at=[0,4,12,30].filter(n=>renderProject(project,n/30,{compiled}).rgba.some(Boolean));packed(project,at,'layer '+i);});
});

test('no seed is cut off, neither in the preview nor in the window of the page',()=>{
  for(const seed of [...seeds,1,18,44,194,2,9,37,999999]){
    const three=forms.map(form=>boltDrawing('plasma','smoke',seed,form));
    for(let n=0;n<=22;n++){
      const [p,,q]=three.map(d=>edges(d.read(n)));
      assert.ok(q.every((v,k)=>v<=p[k]),['s'+seed,'F'+n,p,q].join(' '));
    }
  }
  for(const timing of ['active','original']){
    const [was,player]=[undefined,mine].map(version=>createBundlePlayer({...newBundle(),timing,layers:layers(version).filter(l=>l.id===layer)})),[l,t,r,b]=editionRoom(layer,mine)??[0,0,0,0],{left,top,w,h}=player.view;
    assert.deepEqual(player.view,{left:was.view.left-l,top:was.view.top-t,w:was.view.w+l+r,h:was.view.h+t+b});
    assert.equal(player.frames,was.frames);
    for(let n=0;n<player.frames;n++){
      const f=player.render(n);
      f.color.forEach((v,i)=>{
        const x=i%f.w,y=Math.floor(i/f.w);
        if(v>>>24&&(x<left||y<top||x>=left+w||y>=top+h))assert.fail([timing,'F'+n,x,y].join(' '));
      });
    }
  }
  assert.deepEqual(Object.keys(views),['plasma']);
  const {width,left,top,below,low}=views.plasma[1];
  for(const seed of [...seeds,1,18,44,194])for(const kind of ['smoke','whole'])for(const form of forms){
    const window=[left,top,width-left,kind==='smoke'?Math.min(low,below):below],d=boltDrawing('plasma',kind,seed,form);
    for(const n of shown)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),['s'+seed,'F'+n,kind,form,reach(d,d.read(n)),'|',window].join(' '));
  }
});

test('the packaged text fits, draws the arcs once, and refuses a changed original',()=>{
  const {source:text}=upstreamBundles.find(b=>b.id===whole),[made,then]=[mine,first].map(version=>editionSource(whole,text,version));
  assert.ok(Buffer.byteLength(made)<=COMPOSITION_LIMITS.childSourceBytes,String(Buffer.byteLength(made)));
  assert.deepEqual([made,then].map(t=>t.split('const restArcs=').length-1),[1,1]);
  assert.notEqual(made,then);
  for(const [from] of restCalls[source][2]){
    assert.equal(text.split('\n').filter(line=>line.startsWith(from)).length,1,from);
    assert.throws(()=>editionSource(whole,text.replace(from,'void 0;'),mine),/달라졌습니다/);
  }
});

test('nothing in the drawing knows a certain seed or the number of a frame, and nothing of it is random',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/parted-arcs.js',import.meta.url),'utf8'),body=text.slice(text.indexOf('export function')).replace(/\/\/.*/g,'');
  assert.ok(body.length>5000&&!/Math\.random|Date\.|\bframe\b/.test(body));
  assert.ok(!/seed\s*(===?|!==?|<|>|%)|\[\s*\d+(,\s*\d+)*\]\.includes/.test(body));
  for(const line of body.match(/[^;\n]*\bseed\b[^;\n]*/g))assert.ok(/rng\(seed,|\(p,C,V,seed,/.test(line),line);
});
