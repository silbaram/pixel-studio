// The first of the fields of energy: the dark ball that is pressed together, the guard that takes a blow,
// the flying disc and what rises off the pad. All have a new drawing. The guard was approved since,
// which tests/picks-approved.test.mjs holds, and the complete effect with what rises, which
// tests/four-approved.test.mjs holds. The others are under review and in no list. The implosion and the
// disc were redrawn as a whole since, which tests/remakes-approved.test.mjs holds.
// Nothing that was there before changes, each new drawing changes its own layer and no light, and each
// can be put in and taken out by itself. tests/energy-batch-1-look.test.mjs measures the drawings.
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
import {createBentShell,createFoldedVoid,createRisenVeil,createWoundDisc,energyCalls} from '../src/effects/material-parts/energy-forms.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {around,backs,called,effects,forms,layerId,energyBundle,energyDrawing,picture,reach,seen,told} from '../tools/energy-batch-1/drawings.js';
import {energyDocument,energyFile} from '../tools/energy-batch-1/review.js';
import {views} from '../tools/energy-batch-1/views.js';
import {four,energyTexts,picks,remakeTexts,secondAndLaterTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/energy-batch-1-before.json',import.meta.url)));
const names=Object.keys(effects);
const two=['original','candidate'],copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()}),differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0),some=f=>f.color.some(Boolean);
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
// How far one is confirmed: everywhere, for the complete effect alone, or not at all.
const standing=edition=>picks.includes(edition)||four[edition]||false;
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
function drawn(project,step=3){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n+=step){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}

test('the four originals and every packaged text are what they were',()=>{
  for(const [name,expected] of Object.entries(before.prints)){
    const [id,seed]=name.split(' '),cue=createGuidedCue(id);
    cue.options.seed=Number(seed);
    assert.equal(drawn(createCatalogCueProject(cue,5)),expected,name);
  }
  for(const [name,expected] of Object.entries(before.bundles)){
    const [source,timing]=name.split(' '),[seed]=Object.values(effects).find(e=>e.source===source).seeds,all=createHash('sha256');
    const player=createBundlePlayer({...newBundle(),timing,options:{seed},layers:materialCatalog.filter(p=>p.source===source).map(p=>newMaterialLayer(p.id))});
    for(let n=0;n<player.frames;n++){const f=player.render(n);all.update(bytes(f.color)).update(bytes(f.light));}
    assert.equal([player.frames,JSON.stringify(player.view),all.digest('hex').slice(0,24)].join(' '),expected,name);
  }
  assert.deepEqual([before.prints,before.bundles,before.texts].map(o=>Object.keys(o).length),[66,8,138]);
  const texts=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));
  assert.deepEqual(Object.fromEntries(texts.filter(([name])=>Object.hasOwn(before.texts,name))),before.texts);
  assert.deepEqual(texts.map(([name])=>name).filter(name=>!Object.hasOwn(before.texts,name)).sort(),[...energyTexts,...secondAndLaterTexts].sort());
});

test('the lists offer those that were approved and no other, each belongs to its own layer alone, and nothing has it unasked',()=>{
  const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version)).sort();
  for(const name of names){
    const {edition,title,kinds,confirmed}=effects[name],places=[layerId(name),...Object.values(kinds)].sort(),state=standing(edition),listed=places.filter(id=>state===true||state==='whole'&&id===kinds.whole);
    assert.equal(confirmed??false,state,name);
    assert.deepEqual([holders(editionsFor,edition),holders(draftsFor,edition)],[listed,places.filter(id=>!listed.includes(id))],name);
    for(const id of places){
      const found=(listed.includes(id)?editionsFor:draftsFor)(id).find(e=>e.id===edition);
      assert.equal(found.label,title+(listed.includes(id)?'':' · 검토 중'));
      assert.ok(found.hint&&!/검토|선택판|추천|확정/.test(found.hint),id);
      assert.ok(!('edition' in (id.includes('#')?newMaterialLayer(id):createGuidedCue(id).options)),id);
    }
  }
  // Two complete effects were redrawn and approved since, and a new one starts with that. Nothing else of
  // the four has a version, confirmed or not, and none stands in a list twice.
  const mine=names.map(name=>effects[name].edition),redrawn={fold:['spiral-rebound'],disc:['hooked-saw']};
  for(const name of names){
    const {source,edition,kinds}=effects[name],state=standing(edition),later=redrawn[name]??[],places=[layerId(name),...Object.values(kinds)];
    assert.deepEqual(remakeTexts.filter(row=>row.startsWith(kinds.whole+' ')),later.map(version=>kinds.whole+' '+version),name);
    for(const id of [kinds.whole,...materialCatalog.filter(p=>p.source===source).flatMap(p=>[p.id,partEffectId(p)])]){
      const whole=id===kinds.whole,own=places.includes(id)?[edition]:[],open=state===true||whole&&state==='whole',listed=[...open?own:[],...whole?later:[]];
      assert.deepEqual([editionsFor,draftsFor].map(find=>find(id).map(e=>e.id)),[listed,open?[]:own],id);
      assert.equal(defaultEdition(id),listed.at(-1),id);
    }
  }
  let refused=0;
  const doc=energyDocument('fold','smoke',17,'original');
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
  assert.deepEqual(forms.map(form=>called[form]),['원본','검토판','이 재료를 숨긴 그림']);
});

test('the page shows what the editor shows for the same file, cell by cell, before both backgrounds',()=>{
  names.forEach((name,k)=>{for(const form of two)for(const kind of ['smoke','whole']){
    const {seeds,shown,length}=effects[name],seed=seeds[k%4],{recipe,scenario}=compileGuidedDocument(energyDocument(name,kind,seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=energyDrawing(name,kind,seed,form);
    for(const n of [...shown.filter((_,i)=>i%3===k%3),...kind==='whole'?[0,length-1]:[]])for(const back of Object.keys(backs)){
      const file=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]}),f=drawing.read(n);
      const [a,b]=[file.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
      let differs=0;
      for(let v=0;v<file.height;v++)for(let u=0;u<file.width;u++){
        const i=u-x+drawing.x,j=v-y+drawing.y;
        differs+=a[v*file.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);
      }
      assert.equal(differs,0,[name,kind,form,seed,'F'+n,back].join(' '));
    }
  }});
});

test('only the layer changes and no light, on the frames of the original, and nothing else in the whole',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,4)){
    const {length,spans:[[from,to]]}=effects[name],layers=two.map(form=>energyDrawing(name,'smoke',seed,form)),whole=two.map(form=>energyDrawing(name,'whole',seed,form));
    let changed=0,there=0,all=0,under=0;
    for(let n=0;n<length;n++){
      const [a,b]=layers.map(d=>copy(d.read(n))),[p,q]=whole.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.light,b.light)+differ(p.light,q.light),0,said);
      assert.equal(some(a),some(b),said);
      if(!some(a)){assert.equal(differ(p.color,q.color),0,said);continue;}
      assert.ok(n>=from&&n<=to,said);
      there++;changed+=differ(a.color,b.color)>0;
      // A cell that is another one in the whole is another one in the layer as well, but where the far
      // half of the layer lies under other layers that are drawn between its halves and let it through.
      for(let i=0;i<p.color.length;i++)if(p.color[i]!==q.color[i]){
        const j=(Math.floor(i/p.w)-whole[0].y+layers[0].y)*a.w+i%p.w-whole[0].x+layers[0].x;
        if(a.color[j]===b.color[j]){assert.equal(name,'veil',said+' '+i);under++;}
        all++;
      }
    }
    assert.ok(there>=(to-from)*.9&&changed>=there*(name==='fold'?.7:1)&&all>800&&under<all*.03,[name,seed,changed,there,all,under].join(' '));
  }
});

test('the layer and the complete effect have the same new drawing: all layers in one run are the complete effect',()=>{
  for(const name of names)for(const form of two)for(const seed of effects[name].seeds.slice(0,2)){
    const whole=energyDrawing(name,'whole',seed,form),run=createBundlePlayer(energyBundle(name,seed,form));
    let other=0;
    for(let n=0;n<effects[name].length;n++){
      const a=whole.read(n),b=run.render(n);
      for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
        const i=(y+b.oy+whole.y)*a.w+x+b.ox+whole.x;
        if(x+b.ox+whole.x>=0&&x+b.ox+whole.x<a.w&&i>=0&&i<a.color.length)other+=a.color[i]!==b.color[y*b.w+x];
      }
    }
    // The speed lines of the disc have their dither from another point, in the original as well.
    assert.ok(name==='disc'?other>0&&other<40:other===0,[name,form,seed,other].join(' '));
  }
});

test('open, save, go back and export: the sheet and its pivot are those of the original',()=>{
  for(const name of names)for(const kind of ['smoke','whole']){
    const {edition,kinds,seeds:[seed]}=effects[name],doc=energyDocument(name,kind,seed,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc)),mine=edition,said=name+' '+kind;
    assert.deepEqual(again,doc);
    const at=doc.cues.findIndex(cue=>cue.options.edition===mine),back=structuredClone(doc);
    assert.ok(at===0&&doc.cues.length===1&&kinds[kind],said);
    setEdition(back.cues[at].options,undefined);
    assert.deepEqual(back.cues,energyDocument(name,kind,seed,'original').cues,said);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[at].project),[a,b]=[old,now].map(project=>buildAtlas(project));
    assert.deepEqual([now.width,now.height,now.fps,now.duration,now.pivot,now.provenance?.renderOffset],[old.width,old.height,old.fps,old.duration,old.pivot,old.provenance?.renderOffset]);
    assert.deepEqual([b.width,b.height,b.stats.clippedFrames,b.metadata.pivot],[a.width,a.height,a.stats.clippedFrames,a.metadata.pivot],said);
    assert.ok(differ(a.rgba,b.rgba)>100,said);
    const {frames}=b.metadata,compiled=compileProject(now);
    for(const n of effects[name].shown){
      const {rgba}=renderProject(now,n/now.fps,{compiled,background:null}),{x,y,w,h}=frames[n].frame;
      let differs=0;
      for(let v=0;v<h;v++)for(let u=0;u<w*4;u++)differs+=b.rgba[((y+v)*b.width+x)*4+u]!==rgba[v*w*4+u];
      assert.equal(differs,0,said+' F'+n);
    }
  }
  // No two files have the same name and other contents.
  const all=names.flatMap(name=>[['whole','original'],['smoke','original'],['whole','candidate'],['smoke','candidate']].map(([kind,form])=>[energyFile(name,kind,17,form),JSON.stringify(energyDocument(name,kind,17,form).cues.map(({id,...cue})=>cue))])),held=new Map();
  for(const [file,cues] of all){assert.ok(!held.has(file)||held.get(file)===cues,file);held.set(file,cues);}
  assert.equal(held.size,all.length);
});

test('the preview of the layer and the window of the page have room for all of it',()=>{
  for(const name of names){
    const {seeds,edition,shown}=effects[name];
    for(const timing of ['active','original']){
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
    // Nor does the new drawing reach the edge of its own canvas or of that of the complete effect, where it would be cut.
    for(const seed of seeds)for(const kind of ['smoke','whole']){
      const [a,b]=two.map(form=>energyDrawing(name,kind,seed,form));
      for(let n=0;n<effects[name].length;n++){
        const p=a.read(n),f=copy(b.read(n)),was=kind==='whole'?copy(p):null;
        for(let i=0;i<f.color.length;i++)if(f.color[i]&&(!was||was.color[i]!==f.color[i])){
          const x=i%f.w,y=Math.floor(i/f.w);
          assert.ok(x>0&&y>0&&x<f.w-1&&y<f.h-1,[name,kind,seed,'F'+n,x,y].join(' '));
        }
      }
    }
    const {width,left,top,below,low}=views[name][1];
    for(const seed of seeds)for(const kind of ['smoke','whole'])for(const form of forms){
      const window=[left,top,width-left,kind==='smoke'?Math.min(low,below):below],d=energyDrawing(name,kind,seed,form);
      for(const n of shown)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,form,reach(d,d.read(n)),'|',window].join(' '));
    }
  }
  assert.deepEqual(Object.keys(views).sort(),[...names].sort());
});

test('frames may come in any order, and a second round is the first one',()=>{
  for(const name of names){
    const {shown,length,seeds:[seed]}=effects[name],player=createBundlePlayer(energyBundle(name,seed,'candidate')),were=shown.map(n=>copy(player.render(n)));
    for(const i of [...shown.keys()].reverse().concat(0,3,1,2,2)){
      const f=player.render(shown[i]);
      assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,name+' F'+shown[i]);
    }
    assert.equal(player.frames,length);
  }
});

test('they take the colours that are chosen wherever the original does',()=>{
  const red=['#2a0608','#5c0f12','#a11d1a','#d63a24','#f2683a','#ff9a5c','#ffc894','#ffe9cf','#ffffff'];
  for(const name of names){
    const {length,shown,edition,kinds}=effects[name],[was,own,old,made]=[[undefined],[edition],[undefined,red],[edition,red]].map(([version,palette])=>{
      const cue=createGuidedCue(kinds.smoke);
      cue.duration=length/30;
      Object.assign(cue.options,{seed:17,timing:'original',...version&&{edition:version},...palette&&{palette}});
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project),colours=new Set();
      for(const n of shown.slice(1,6))for(const v of renderProject(project,n/30,{compiled,planesOnly:true}).frame.color)if(v>>>24===255)colours.add(v&0xffffff);
      return colours;
    });
    const same=(a,b)=>[...a].filter(v=>b.has(v)&&v!==0xffffff).length;
    // A colour that stays is one the original keeps as well, whichever colours are chosen.
    const fixed=new Set([...was].filter(v=>old.has(v)));
    assert.ok(made.size>=4&&[...made].every(v=>!own.has(v)||v===0xffffff||fixed.has(v)),[name,made.size,same(made,own),fixed.size].join(' '));
    for(const v of made)assert.ok(fixed.has(v)||(v&255)>=(v>>>16&255),[name,v.toString(16)].join(' '));
  }
});

test('the packaged text fits a composition, holds each drawing once and only its own, and refuses a changed original',()=>{
  const drawings={'explosions/implosion#solid':createFoldedVoid,'impacts/shield-block#dome':createBentShell,'projectiles/energy-disc#paint':createWoundDisc,'scifi/teleporter-pad#pixels':createRisenVeil};
  assert.deepEqual(Object.keys(energyCalls).sort(),names.map(layerId).sort());
  for(const name of names){
    const {edition,kinds:{whole:id}}=effects[name],part=layerId(name),{source}=upstreamBundles.find(b=>b.id===id),packaged=editionSource(id,source,edition);
    assert.ok(Buffer.byteLength(packaged)<=COMPOSITION_LIMITS.childSourceBytes,edition+' '+Buffer.byteLength(packaged));
    for(const draw of Object.values(drawings))assert.equal(packaged.split(String(draw)).length-1,drawings[part]===draw?1:0,edition+' '+draw.name);
    for(const [from] of energyCalls[part][2]){
      assert.equal(source.split('\n').filter(line=>line===from).length,1,part);
      assert.throws(()=>editionSource(id,source.replace(from,'void 0;'),edition),/달라졌습니다/);
    }
  }
});

test('nothing in the drawings knows a seed or the number of a frame, and nothing of them is random',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/energy-forms.js',import.meta.url),'utf8'),body=text.slice(text.indexOf('export function'),text.indexOf('// Where the four effects')).replace(/\/\/.*/g,'');
  // The guard gets the clock of the original, by which its plates go. The others know no time but how far along they are.
  assert.ok(body.length>3500&&!/Math\.random|random\(|Date\.|\bframe\b|\bseed\b|\.next\(|\brng\b/.test(body));
  assert.equal(body.match(/\bt\b/g).length,5);
  // They change nothing of what the original goes on with.
  assert.ok(!/\bs\.\w+\s*(=[^=]|[-+*/]=|\+\+|--)/.test(body));
  // Nor do the lines that call them, so the order of the original's numbers stays.
  assert.ok(!/next\(|rng|random/.test(JSON.stringify(Object.values(energyCalls).map(([,,lines])=>lines.map(([from,to])=>to.replace(from.trimStart(),''))))));
});

test('none of the four starts with a correction of the editor, so the layer alone is drawn as in the whole',()=>{
  for(const name of names){
    assert.ok(!('quality' in newMaterialLayer(layerId(name)))&&!('quality' in createGuidedCue(effects[name].kinds.smoke).options),name);
    for(const form of two)assert.ok(!energyDocument(name,'smoke',17,form).cues.some(cue=>cue.options.quality),name);
  }
  assert.ok(readFileSync(new URL('../tools/energy-batch-1/compare.js',import.meta.url),'utf8').includes('빈틈 보정이 없습니다'));
});

test('the picture without the layer is offered as no file, and the page says why',()=>{
  const page=readFileSync(new URL('../tools/energy-batch-1/compare.js',import.meta.url),'utf8'),review=readFileSync(new URL('../tools/energy-batch-1/review.js',import.meta.url),'utf8');
  assert.ok(!/extra\b.*hidden|'hidden','전체/.test(page)&&page.includes('같은 그림이 되는 파일은 없어')&&!review.includes('hidden'));
  // It is the complete effect in every cell in which the layer has nothing, colour and light. For three
  // it is a run of the other layers, and such a run with all of them is the complete effect exactly. For
  // the disc the dither of its layers begins at another place, so it is the effect without that call.
  for(const name of names)for(const seed of effects[name].seeds.slice(0,2)){
    const {shown,length}=effects[name],[plain,hidden]=['original','hidden'].map(form=>energyDrawing(name,'whole',seed,form)),layer=energyDrawing(name,'smoke',seed,'original'),left=createBundlePlayer(energyBundle(name,seed,'hidden')),all=createBundlePlayer(energyBundle(name,seed,'original'));
    let gone=0,off=0,other=0;
    for(let n=0;n<length;n++){
      const a=copy(plain.read(n)),b=copy(hidden.read(n)),own=layer.read(n);
      for(let i=0;i<a.color.length;i++)if(a.color[i]!==b.color[i]||a.light[i]!==b.light[i]){
        const x=i%a.w-plain.x+layer.x,y=Math.floor(i/a.w)-plain.y+layer.y,j=y*own.w+x;
        assert.ok(x>=0&&y>=0&&x<own.w&&y<own.h&&(own.color[j]||own.light[j]&0xffffff),[name,'F'+n,i].join(' '));
        gone++;
      }
      assert.ok(some(own)||!differ(a.color,b.color),[name,'F'+n].join(' '));
      if(!shown.includes(n))continue;
      const f=left.render(n);
      for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++){
        const u=x+f.ox+hidden.x,v=y+f.oy+hidden.y;
        if(u>=0&&v>=0&&u<b.w&&v<b.h)off+=b.color[v*b.w+u]!==f.color[y*f.w+x]||(b.light[v*b.w+u]^f.light[y*f.w+x])<<8!==0;
      }
      const g=all.render(n);
      for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++){
        const u=x+g.ox+plain.x,v=y+g.oy+plain.y;
        if(u>=0&&v>=0&&u<a.w&&v<a.h)other+=a.color[v*a.w+u]!==g.color[y*g.w+x]||(a.light[v*a.w+u]^g.light[y*g.w+x])<<8!==0;
      }
    }
    assert.ok(gone>1000&&(name==='disc'?off>0&&other>0&&other<40:off===0&&other===0),[name,seed,gone,off,other].join(' '));
  }
});

// What the page says can be told in the whole is counted here from what is to be seen: the file of the
// complete effect as the editor draws it, light and background included, and the picture on the right.
function shownNumbers(name,seed,form,n){
  const {recipe,scenario}=compileGuidedDocument(energyDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe),at=scenario.events[0].event,d=energyDrawing(name,'whole',seed,'hidden');
  return Object.keys(backs).map(back=>{
    const {width,height,rgba}=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]}),f=d.read(n),bare=picture(f,back),ground=[1,3,5].map(i=>parseInt(backs[back].slice(i,i+2),16));
    let cells=0;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const u=x-at.x+d.x,v=y-at.y+d.y,i=(y*width+x)*4,j=u<0||v<0||u>=f.w||v>=f.h?-1:(v*f.w+u)*4;
      cells+=[0,1,2].some(k=>Math.abs(rgba[i+k]-(j<0?ground[k]:bare[j+k]))>=48);
    }
    return cells;
  });
}
test('the numbers of the whole are those of the two pictures that are shown',()=>{
  const said=(name,seed,n)=>two.map(form=>{const {dark,bright}=told(around(name,seed,form)(n));return [dark,bright];});
  for(const [name,seed,n,...seen] of [
    ['fold',2,12,[98,10128],[1466,10128]],['fold',2,23,[24,336],[71,330]],['fold',2,26,[14,56],[14,56]],['shell',12,4,[812,322],[968,700]],['shell',5,0,[862,89],[852,420]],['shell',12,7,[942,190],[968,629]],
    ['shell',22,25,[46,22],[51,46]],['disc',5,3,[306,139],[396,288]],['disc',14,3,[307,143],[390,292]],['disc',4,13,[313,158],[403,285]],['veil',26,8,[462,292],[908,768]],['veil',11,18,[499,385],[721,565]],['veil',1,55,[502,394],[789,632]]])assert.deepEqual([said(name,seed,n),two.map(form=>shownNumbers(name,seed,form,n))],[seen,seen],[name,seed,'F'+n].join(' '));
  names.forEach((name,k)=>{for(const seed of effects[name].seeds.slice(1,3))for(const n of effects[name].shown.filter((_,i)=>i%3===k%3))
    assert.deepEqual(two.map(form=>shownNumbers(name,seed,form,n)),said(name,seed,n),[name,seed,'F'+n].join(' '));
  });
});

test('a cell counts as told from 48 of 255 on, and that is what the page and the record say',()=>{
  const cell=(r,g,b)=>({w:1,h:1,color:new Uint32Array([(255<<24|b<<16|g<<8|r)>>>0]),light:new Uint32Array(1)}),under=cell(100,100,100);
  for(const [colour,counts] of [[[147,100,100],0],[[148,100,100],1],[[100,52,100],1],[[100,100,53],0],[[147,147,147],0]])assert.equal(seen(cell(...colour),'dark',under),counts,colour.join());
  for(const path of ['../tools/energy-batch-1/compare.html','../docs/design-system/ENERGY-BATCH-1.md']){
    const text=readFileSync(new URL(path,import.meta.url),'utf8');
    assert.ok(text.includes('48 이상 다른 칸')&&!text.includes('48 넘게'),path);
  }
});
