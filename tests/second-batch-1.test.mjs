// The second drawings of five that were looked at and not confirmed: the dust and the cloud of the
// tornado, the clods of the dirt explosion, the head of the bolts and the wave of the magic circle.
// All five are under review and in no list, and so is the pair of the tornado. The originals, the first
// drawings, their pages and their files stay what they were. Each new one changes its own layer and no
// light, can be put in and taken out by itself, and its page shows what the editor shows.
// tests/second-batch-1-look.test.mjs measures the drawings.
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
import {defaultEdition} from '../src/effects/material-parts/defaults.js';
import {draftsFor,editionRoom,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {createClosedCloud,createHeapedClods,createLowSurge,createNarrowBolt,createSkimmedDust,skimmedLook} from '../src/effects/material-parts/second-forms.js';
import {createThrownClods,earthCalls} from '../src/effects/material-parts/earth-forms.js';
import {createFloorSurge,createPointedBolt,magicCalls} from '../src/effects/material-parts/magic-forms.js';
import {createCoiledCloud,createSweptDust,windCalls} from '../src/effects/material-parts/wind-forms.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {earthDocument,earthFile} from '../tools/earth-batch-1/review.js';
import {magicDocument,magicFile} from '../tools/magic-batch-1/review.js';
import {windDocument,windFile} from '../tools/wind-batch-1/review.js';
import {backs,called,effects,forms,hidden,layerId,layersDocument,picture,reach,secondDrawing} from '../tools/second-batch-1/drawings.js';
import {secondDocument,secondFile} from '../tools/second-batch-1/review.js';
import {views} from '../tools/second-batch-1/views.js';
import {secondTexts,secondAndLaterTexts,remakeTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/second-batch-1-before.json',import.meta.url)));
const names=Object.keys(effects),five=names.filter(name=>!effects[name].together),pair='swept-skirt-2-coiled-cloud-2';
const pages={wind:[windDocument,windFile],earth:[earthDocument,earthFile],magic:[magicDocument,magicFile]};
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()}),differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0),some=f=>f.color.some(Boolean);
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
const nameless=doc=>{const {id,...rest}=JSON.parse(serializeGuidedDocument(doc));return rest;};
function drawn(project,step=3){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n+=step){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}
const packs=()=>upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));

test('the originals and the first drawings are what they were: saved files with their names, their pictures, every packaged text and every list',()=>{
  for(const [key,{file,saved,drawn:expected}] of Object.entries(before.files)){
    const [name,kind,form]=key.split('/'),[make,called]=pages[effects[name].batch],{id,...kept}=saved;
    assert.deepEqual(JSON.parse(serializeGuidedDocument(parseGuidedDocument(JSON.stringify(saved)))),saved,key);
    assert.deepEqual(compileGuidedDocument(parseGuidedDocument(JSON.stringify(saved))).recipe.assets.map(({project})=>drawn(project)),expected,key);
    // The page on which it was looked at first gives the same file, and this page gives that one for the first drawing.
    assert.deepEqual([nameless(make(name,kind,17,form)),called(name,kind,17,form)],[kept,file],key);
    if(form==='candidate')assert.deepEqual([nameless(secondDocument(name,kind,17,'first')),secondFile(name,kind,17,'first')],[kept,file],key);
  }
  const texts=packs();
  assert.deepEqual([before.files,before.texts,before.lists].map(o=>Object.keys(o).length),[28,142,55]);
  assert.deepEqual(Object.fromEntries(texts.filter(([name])=>Object.hasOwn(before.texts,name))),before.texts);
  assert.deepEqual(texts.map(([name])=>name).filter(name=>!Object.hasOwn(before.texts,name)).sort(),[...secondAndLaterTexts].sort());
  // Every list is the one of then, with what was approved since behind it: the redraws of whole effects, and
  // the four basic materials that are effects as well. None is missing, and none stands there twice.
  const lists=structuredClone(before.lists);
  for(const row of [...remakeTexts,...['fireball','flash','embers','smoke'].map(id=>id+' a-form')]){
    const [id,version]=row.split(' ');
    (lists[id]??=[]).push(version);
  }
  assert.deepEqual(Object.fromEntries(catalog.effects.map(({id})=>[id,editionsFor(id).map(e=>e.id)]).filter(([,list])=>list.length)),lists);
});

test('no list offers any of them, each belongs to its own layer alone, and nothing has it unasked',()=>{
  const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version)).sort();
  for(const name of five){
    const {edition,title,kinds,confirmed,earlier}=effects[name],places=[layerId(name),...Object.values(kinds)].sort();
    assert.ok(!confirmed,name);
    // The first one is where it was, and the new one beside it.
    for(const version of [edition,earlier.edition])assert.deepEqual([holders(editionsFor,version),holders(draftsFor,version)],[[],places],version);
    for(const id of places){
      const found=draftsFor(id).find(e=>e.id===edition),was=draftsFor(id).find(e=>e.id===earlier.edition);
      assert.deepEqual([found.label,was.label],[title+' · 검토 중',earlier.title+' · 검토 중']);
      assert.ok(found.hint&&found.hint!==was.hint&&!/검토|선택판|추천|확정|보완/.test(found.hint),id);
      assert.ok(!('edition' in (id.includes('#')?newMaterialLayer(id):createGuidedCue(id).options)),id);
    }
  }
  assert.deepEqual([holders(editionsFor,pair),holders(draftsFor,pair)],[[],['pixelfx-nature-tornado']]);
  // A new layer of the five starts with the original, and a new effect with what was approved for the whole of it.
  assert.deepEqual(five.map(name=>defaultEdition(layerId(name))),five.map(()=>undefined));
  assert.deepEqual(Object.fromEntries(five.map(name=>[effects[name].kinds.whole,defaultEdition(effects[name].kinds.whole)])),{'pixelfx-nature-tornado':'wind-and-stone','pixelfx-explosions-dirt-explosion':'rising-dirt-landing','pixelfx-arcane-arcane-missiles':'splintering-darts','pixelfx-arcane-magic-circle-cast':'runic-pillar'});
  let refused=0;
  const doc=secondDocument('dust','smoke',17,'original'),mine=[...five.map(name=>effects[name].edition),pair];
  for(const id of ids)if(!id.includes('#')){
    const own=[...editionsFor(id),...draftsFor(id)].map(e=>e.id);
    doc.cues[0]=createGuidedCue(id);
    try{validateGuidedDocument(doc);}catch{continue;}
    for(const version of mine)if(!own.includes(version)){
      doc.cues[0].options.edition=version;
      assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,id+' '+version);
      refused++;
    }
  }
  assert.ok(refused>2000,String(refused));
  assert.deepEqual(forms.map(form=>called[form]),['원본','1차','보완판']);
});

test('the page shows what the editor shows for the same file, cell by cell: three versions, alone and in the whole effect, before both backgrounds',()=>{
  names.forEach((name,k)=>forms.forEach((form,m)=>{for(const kind of ['smoke','whole']){
    const {seeds,shown,length,last}=effects[name],seed=seeds[(k+m)%4],{recipe,scenario}=compileGuidedDocument(secondDocument(name,kind,seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=secondDrawing(name,kind,seed,form);
    for(const n of [...shown.filter((_,i)=>i%3===(k+m)%3),...kind==='whole'?[0,Math.min(length-1,last)]:[]])for(const back of Object.keys(backs)){
      const file=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]}),f=drawing.read(n);
      const [a,b]=[file.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
      let differs=0;
      for(let v=0;v<file.height;v++)for(let u=0;u<file.width;u++){
        const i=u-x+drawing.x,j=v-y+drawing.y;
        differs+=a[v*file.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);
      }
      assert.equal(differs,0,[name,kind,form,seed,'F'+n,back].join(' '));
    }
  }}));
});

test('only the layer changes and no light, on the frames on which the original has something',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,3)){
    const {length,spans:[[from,to]]}=effects[name],[was,now,whole,made]=[['smoke','original'],['smoke','candidate'],['whole','original'],['whole','candidate']].map(([kind,form])=>secondDrawing(name,kind,seed,form)),left=hidden(name,seed);
    let changed=0,there=0;
    for(let n=0;n<length;n++){
      const a=copy(was.read(n)),b=copy(now.read(n)),p=copy(whole.read(n)),q=copy(made.read(n)),none=copy(left.read(n)),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.light,b.light)+differ(p.light,q.light),0,said);
      if(n<from||n>to){assert.ok(!some(a)&&!some(b)&&!differ(p.color,q.color),said);continue;}
      assert.ok(some(b)||!some(a),said);
      there+=some(b);changed+=differ(p.color,q.color)>0;
      // Wherever the whole changes, the old or the new layer has put something there: without the layer it is another cell.
      if(p.w===none.w&&p.h===none.h)for(let i=0;i<p.color.length;i++)if(p.color[i]!==q.color[i]&&p.color[i]===none.color[i]&&q.color[i]===none.color[i])assert.fail(said);
    }
    assert.ok(there>(to-from)*.9&&changed>there*.85,[name,seed,there,changed].join(' '));
  }
});

test('open, save, go back and export: the sheet and its pivot are those of the original',()=>{
  for(const name of names)for(const kind of ['smoke','whole']){
    const {edition,kinds,whole,seeds:[seed]}=effects[name],doc=secondDocument(name,kind,seed,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc)),mine=kind==='whole'&&whole?.candidate||edition,said=name+' '+kind;
    assert.deepEqual(again,doc);
    const at=doc.cues.findIndex(cue=>cue.options.edition===mine),back=structuredClone(doc);
    assert.ok(at>=0&&(doc.cues.length===1)===!!kinds[kind],said);
    setEdition(back.cues[at].options,undefined);
    assert.deepEqual(back.cues,secondDocument(name,kind,seed,'original').cues,said);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[at].project),[a,b]=[old,now].map(project=>buildAtlas(project));
    assert.deepEqual([now.width,now.height,now.fps,now.duration,now.pivot,now.provenance?.renderOffset],[old.width,old.height,old.fps,old.duration,old.pivot,old.provenance?.renderOffset]);
    assert.deepEqual([b.width,b.height,b.stats.clippedFrames,b.metadata.pivot],[a.width,a.height,a.stats.clippedFrames,a.metadata.pivot],said);
    assert.ok(differ(a.rgba,b.rgba)>100,said);
    const {frames}=b.metadata,compiled=compileProject(now);
    for(const n of effects[name].shown.filter((_,i)=>i%2)){
      const {rgba}=renderProject(now,n/now.fps,{compiled,background:null}),{x,y,w,h}=frames[n].frame;
      let differs=0;
      for(let v=0;v<h;v++)for(let u=0;u<w*4;u++)differs+=b.rgba[((y+v)*b.width+x)*4+u]!==rgba[v*w*4+u];
      assert.equal(differs,0,said+' F'+n);
    }
  }
  // No two files have the same name and other contents.
  const held=new Map();
  for(const name of names)for(const kind of ['smoke','whole'])for(const form of forms){
    const file=secondFile(name,kind,17,form),cues=JSON.stringify(secondDocument(name,kind,17,form).cues.map(({id,...cue})=>cue));
    assert.match(file,/^[a-z0-9-]+-seed17\.guided\.json$/);
    assert.ok(!held.has(file)||held.get(file)===cues,file);held.set(file,cues);
  }
  assert.ok(held.size>=names.length*6-4,String(held.size));
});

test('the two of the tornado are put in and taken out by themselves, and together each draws what it draws alone',()=>{
  const {source,layer,edition,beside:[other]}=effects.twister,own=source+'#'+layer,near=source+'#'+other.layer;
  for(const seed of [17,40]){
    const made=Object.fromEntries([['none'],['own',own],['near',near],['both',own,near]].map(([form,...chosen])=>{
      const layers=materialCatalog.filter(p=>p.source===source).map(p=>{const l=newMaterialLayer(p.id);if(chosen.includes(p.id))setEdition(l,p.id===own?edition:other.edition);return l;});
      return [form,Object.fromEntries(layers.map(l=>{
        const player=createBundlePlayer({...newBundle(),timing:'original',options:{seed},layers:[l]}),all=createHash('sha256');
        for(let n=0;n<player.frames;n+=3){const f=player.render(n);all.update(bytes(f.color)).update(bytes(f.light));}
        return [l.id,all.digest('hex')];
      }))];
    })),{none,both}=made;
    assert.deepEqual([made.own[own],made.near[near],made.own[near],made.near[own]],[both[own],both[near],none[near],none[own]]);
    assert.ok(both[own]!==none[own]&&both[near]!==none[near]);
    // In the complete effect the version of both changes a cell only where one of the two does.
    const [a,b,c,d]=[undefined,edition,other.edition,pair].map(version=>{const cue=createGuidedCue('pixelfx-nature-tornado');Object.assign(cue.options,{seed});setEdition(cue.options,version);const project=createCatalogCueProject(cue,1);return {project,compiled:compileProject(project)};}),read=({project,compiled},n)=>copy(renderProject(project,n/30,{compiled,planesOnly:true}).frame);
    let changed=0;
    for(let n=0;n<60;n+=5){
      const [f,x,y,z]=[a,b,c,d].map(p=>read(p,n));
      assert.equal(differ(f.light,z.light),0);
      for(let i=0;i<f.color.length;i++){
        if(z.color[i]!==f.color[i])changed++;
        if(x.color[i]===f.color[i]&&y.color[i]===f.color[i])assert.equal(z.color[i],f.color[i],['F'+n,i].join(' '));
      }
    }
    assert.ok(changed>5000,String(changed));
  }
});

test('beside the confirmed dust only the clods change, and the dust is the confirmed one on all three',()=>{
  const by=form=>layersDocument('blast',22,form).cues.map(c=>[c.effect,c.options.edition??'-']),[a,b,c]=forms.map(by);
  assert.deepEqual(a.filter(([,e])=>e!=='-').map(([,e])=>e).sort(),['landing-dust','rising-dirt']);
  for(const [list,version] of [[b,'crumbling-clods'],[c,'crumbling-clods-2']]){
    const other=list.filter((v,i)=>v.join()!==a[i].join());
    assert.deepEqual(other,[['extracted-dirt-explosion-rock',version]]);
  }
  for(const version of ['landing-dust','rising-dirt'])assert.ok(ids.some(id=>editionsFor(id).some(e=>e.id===version)),version);
});

test('the preview of the layer and the window of the page have room for all of it',()=>{
  for(const name of names){
    const {seeds,edition,shown}=effects[name];
    if(five.includes(name))for(const timing of ['active','original']){
      const [was,player]=[undefined,edition].map(version=>{const layer=newMaterialLayer(layerId(name));setEdition(layer,version);return createBundlePlayer({...newBundle(),timing,layers:[layer]});}),[l,t,r,b]=editionRoom(layerId(name),edition),{left,top,w,h}=player.view;
      assert.deepEqual(player.view,{left:was.view.left-l,top:was.view.top-t,w:was.view.w+l+r,h:was.view.h+t+b},name+' '+timing);
      assert.equal(player.frames,was.frames);
      for(let n=0;n<player.frames;n++){
        const f=player.render(n);
        for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24){
          const x=i%f.w,y=Math.floor(i/f.w);
          if(x<left||y<top||x>=left+w||y>=top+h)assert.fail([name,timing,'F'+n,x,y].join(' '));
        }
      }
    }
    const {width,left,top,below,low}=views[name][1];
    for(const seed of seeds.slice(0,4))for(const kind of ['smoke','whole'])for(const form of forms){
      const window=[left,top,width-left,kind==='smoke'?Math.min(low,below):below],d=secondDrawing(name,kind,seed,form);
      for(const n of shown)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,form,reach(d,d.read(n)),'|',window].join(' '));
    }
  }
  assert.deepEqual(Object.keys(views).sort(),[...names].sort());
});

test('frames may come in any order, a second round is the first one, and the two of the tornado go round without a seam',()=>{
  for(const name of names){
    const {shown,seeds:[seed]}=effects[name],d=secondDrawing(name,'smoke',seed,'candidate'),were=shown.map(n=>copy(d.read(n)));
    for(const i of [...shown.keys()].reverse().concat(0,3,1,2,2)){
      const f=d.read(shown[i]);
      assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,name+' F'+shown[i]);
    }
  }
  for(const name of ['dust','cloud','twister'])for(const seed of effects[name].seeds.slice(0,4))for(const kind of ['smoke','whole']){
    const {length}=effects[name],d=secondDrawing(name,kind,seed,'candidate'),all=Array.from({length},(_,n)=>copy(d.read(n))),step=all.map((f,n)=>differ(f.color,all[(n+1)%length].color));
    assert.ok(step[length-1]<=Math.max(...step.slice(0,length-1))*1.1,[name,seed,kind,step[length-1],Math.max(...step.slice(0,length-1))].join(' '));
  }
});

test('the packaged text fits a composition, holds each drawing once and only its own, and refuses a changed original',()=>{
  const drawings={'nature/tornado#solid':createSkimmedDust,'nature/tornado#crown':createClosedCloud,'explosions/dirt-explosion#rock':createHeapedClods,'arcane/arcane-missiles#head':createNarrowBolt,'arcane/magic-circle-cast#pixels':createLowSurge},calls={...windCalls,...earthCalls,...magicCalls};
  for(const [edition,own] of [...five.map(name=>[effects[name].edition,[layerId(name)]]),[pair,[layerId('dust'),layerId('cloud')]]]){
    const id='pixelfx-'+own[0].split('#')[0].replace('/','-'),{source}=upstreamBundles.find(b=>b.id===id),packaged=editionSource(id,source,edition);
    assert.ok(secondTexts.includes(id+' '+edition));
    assert.ok(Buffer.byteLength(packaged)<=COMPOSITION_LIMITS.childSourceBytes,edition+' '+Buffer.byteLength(packaged));
    for(const [part,draw] of Object.entries(drawings))assert.equal(packaged.split(String(draw)).length-1,own.includes(part)?1:0,edition+' '+draw.name);
    // None of the first ones comes along.
    for(const draw of [createSweptDust,createCoiledCloud,createThrownClods,createPointedBolt,createFloorSurge])assert.ok(!packaged.includes(String(draw)),edition+' '+draw.name);
    for(const part of own)for(const [from] of calls[part][2]){
      assert.equal(source.split('\n').filter(line=>line===from).length,1,part);
      assert.throws(()=>editionSource(id,source.replace(from,'void 0;'),edition),/달라졌습니다/);
    }
  }
  assert.equal(secondTexts.length,6);
});

test('nothing in the drawings knows a certain seed, a scene or the number of a frame, and nothing of them is random',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/second-forms.js',import.meta.url),'utf8'),body=text.replace(/\/\/.*/g,'');
  assert.ok(body.length>9000&&!/Math\.random|random\(|Date\.|\bframe\b|\.next\(/.test(body));
  // The seed goes into the dice of the original and into the grain of the noise, and is compared with nothing.
  assert.ok(!/\bseed\s*[=!<>%]|[=!<>]=*\s*seed\b|switch|\[seed\]/.test(body));
  assert.deepEqual([...new Set(body.match(/[\w(.,]*\bseed\b[^;=]{0,6}/g).map(v=>v.replace(/\s.*/,'')))].sort(),['(p,C,g,t,seed,back,','(p,D,cx,t,seed,back)','cycle(t,look.loop,count,seed,g','rng(seed,60+ow','seed*.31,s']);
  // The time is asked for no certain value either.
  assert.ok(!/\bt\s*[=!<>]==?|\bt\s*[<>]/.test(body));
  assert.deepEqual(Object.values(skimmedLook).flat(2).every(Number.isFinite),true);
});

test('the page keeps its numbers and its files apart from those of the first look, and links to them',()=>{
  const read=path=>readFileSync(new URL('../tools/'+path,import.meta.url),'utf8'),page=read('second-batch-1/compare.html'),script=read('second-batch-1/compare.js');
  for(const [batch,name] of [['wind-batch-1','dust'],['wind-batch-1','cloud'],['earth-batch-1','clods'],['magic-batch-1','bolt'],['magic-batch-1','surge']]){
    assert.ok(page.includes('../'+batch+'/compare.html?effect='+name),name);
    // Nothing of the pages of the first look knows of this one.
    for(const file of ['compare.js','drawings.js','review.js'])assert.ok(!read(batch+'/'+file).includes('second-batch'),batch+'/'+file);
  }
  assert.ok(page.includes('48 이상 다른 칸')&&!page.includes('48 넘게')&&/확정하지 않아 그림 버전 목록에 나오지 않습니다/.test(script));
  assert.ok(!/확정된 선택판|추천/.test(script));
  for(const name of names)assert.ok(!effects[name].confirmed&&!effects[name].apart,name);
});
