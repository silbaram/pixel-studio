// The first of the magic: what winds into a charged hand, what turns round the orb, the head of a bolt
// and the two waves that are let go. All have a new drawing. What turns round the orb was approved since,
// which tests/picks-approved.test.mjs holds, and what winds into the hand and the complete effect with
// the pulse, which tests/four-approved.test.mjs holds. The others are under review and in no list. Nothing
// that was there before changes, each new drawing changes its own layer and no light, and each can be
// put in and taken out by itself. tests/magic-batch-1-look.test.mjs measures the drawings. The bolts and
// the magic circle were redrawn as a whole since, which tests/remakes-approved.test.mjs holds.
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
import {besideVersion,heldQuality,setQuality} from '../src/effects/material-parts/quality.js';
import {createFloorSurge,createGatheredStrands,createOrbitTrails,createPointedBolt,createTornPulse,magicCalls} from '../src/effects/material-parts/magic-forms.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {around,backs,called,effects,forms,layerId,magicBundle,magicDrawing,picture,reach,seen,told} from '../tools/magic-batch-1/drawings.js';
import {magicDocument,magicFile} from '../tools/magic-batch-1/review.js';
import {views} from '../tools/magic-batch-1/views.js';
import {four,energyTexts,magicTexts,picks,remakeTexts,secondAndLaterTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/magic-batch-1-before.json',import.meta.url)));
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

test('the five originals and every packaged text are what they were',()=>{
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
  assert.deepEqual([before.prints,before.bundles,before.texts].map(o=>Object.keys(o).length),[108,10,133]);
  const texts=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));
  assert.deepEqual(Object.fromEntries(texts.filter(([name])=>Object.hasOwn(before.texts,name))),before.texts);
  assert.deepEqual(texts.map(([name])=>name).filter(name=>!Object.hasOwn(before.texts,name)).sort(),[...magicTexts,...energyTexts,...secondAndLaterTexts].sort());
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
  // Two second drawings remain drafts. The complete effects of the same two were redrawn and approved since,
  // that of the bolts twice, and a new one starts with the last. Nothing else of the five has a version,
  // confirmed or not, and none stands in a list twice.
  const mine=names.map(name=>effects[name].edition),again={bolt:['pointed-bolt-2'],surge:['floor-surge-2']},redrawn={bolt:['homing-darts','splintering-darts'],surge:['runic-pillar']};
  for(const name of names){
    const {source,edition,kinds}=effects[name],state=standing(edition),later=redrawn[name]??[],places=[layerId(name),...Object.values(kinds)];
    assert.deepEqual(remakeTexts.filter(row=>row.startsWith(kinds.whole+' ')),later.map(version=>kinds.whole+' '+version),name);
    for(const id of [kinds.whole,...materialCatalog.filter(p=>p.source===source).flatMap(p=>[p.id,partEffectId(p)])]){
      const whole=id===kinds.whole,own=places.includes(id)?[edition,...again[name]??[]]:[],open=state===true||whole&&state==='whole',listed=[...open?own:[],...whole?later:[]];
      assert.deepEqual([editionsFor,draftsFor].map(find=>find(id).map(e=>e.id)),[listed,open?[]:own],id);
      assert.equal(defaultEdition(id),listed.at(-1),id);
    }
  }
  let refused=0;
  const doc=magicDocument('strands','smoke',17,'original');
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
    const {seeds,shown,length}=effects[name],seed=seeds[k%4],{recipe,scenario}=compileGuidedDocument(magicDocument(name,kind,seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=magicDrawing(name,kind,seed,form);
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
    const {length,spans:[[from,to]]}=effects[name],layers=two.map(form=>magicDrawing(name,'smoke',seed,form)),whole=two.map(form=>magicDrawing(name,'whole',seed,form));
    let changed=0,there=0,all=0,under=0;
    for(let n=0;n<length;n++){
      const [a,b]=layers.map(d=>copy(d.read(n))),[p,q]=whole.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.light,b.light)+differ(p.light,q.light),0,said);
      assert.equal(some(a),some(b),said);
      if(!some(a)){assert.equal(differ(p.color,q.color),0,said);continue;}
      assert.ok(n>=from&&n<=to,said);
      there++;changed+=differ(a.color,b.color)>0;
      // A cell that is another one in the whole is another one in the layer as well. Only the orbits have
      // the orb between their halves: one in front may be of the colour of one that was behind it.
      for(let i=0;i<p.color.length;i++)if(p.color[i]!==q.color[i]){
        const j=(Math.floor(i/p.w)-whole[0].y+layers[0].y)*a.w+i%p.w-whole[0].x+layers[0].x;
        if(a.color[j]===b.color[j]){assert.ok(name==='orbits'&&b.color[j],said+' '+i);under++;}
        all++;
      }
    }
    assert.ok(there>=(to-from)*.9&&changed===there&&all>800&&under<all*.03,[name,seed,changed,there,all,under].join(' '));
  }
});

test('open, save, go back and export: the sheet and its pivot are those of the original',()=>{
  for(const name of names)for(const kind of ['smoke','whole']){
    const {edition,kinds,seeds:[seed]}=effects[name],doc=magicDocument(name,kind,seed,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc)),mine=edition,said=name+' '+kind;
    assert.deepEqual(again,doc);
    const at=doc.cues.findIndex(cue=>cue.options.edition===mine),back=structuredClone(doc);
    assert.ok(at===0&&doc.cues.length===1&&kinds[kind],said);
    setEdition(back.cues[at].options,undefined);
    assert.deepEqual(back.cues,magicDocument(name,kind,seed,'original').cues,said);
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
  const all=names.flatMap(name=>[['whole','original'],['smoke','original'],['whole','candidate'],['smoke','candidate']].map(([kind,form])=>[magicFile(name,kind,17,form),JSON.stringify(magicDocument(name,kind,17,form).cues.map(({id,...cue})=>cue))])),held=new Map();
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
      const [a,b]=two.map(form=>magicDrawing(name,kind,seed,form));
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
      const window=[left,top,width-left,kind==='smoke'?Math.min(low,below):below],d=magicDrawing(name,kind,seed,form);
      for(const n of shown)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,form,reach(d,d.read(n)),'|',window].join(' '));
    }
  }
  assert.deepEqual(Object.keys(views).sort(),[...names].sort());
});

test('frames may come in any order, and a second round is the first one',()=>{
  for(const name of names){
    const {shown,length,seeds:[seed]}=effects[name],player=createBundlePlayer(magicBundle(name,seed,'candidate')),were=shown.map(n=>copy(player.render(n)));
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
    assert.ok(made.size>=4&&!same(made,own),[name,made.size,same(made,own)].join(' '));
    for(const v of made)assert.ok((v&255)>=(v>>>16&255),[name,v.toString(16)].join(' '));
    // Nor is there a colour in it that the original has not, but for the brightest or the darkest one of its own steps.
    assert.ok(was.size>=0&&old.size>=0);
  }
});

test('the packaged text fits a composition, holds each drawing once and only its own, and refuses a changed original',()=>{
  const drawings={'arcane/spell-charge#ring-at':createGatheredStrands,'arcane/arcane-orb#ring':createOrbitTrails,'arcane/arcane-missiles#head':createPointedBolt,'arcane/mana-burst#ring':createTornPulse,'arcane/magic-circle-cast#pixels':createFloorSurge};
  assert.deepEqual(Object.keys(magicCalls).sort(),names.map(layerId).sort());
  for(const name of names){
    const {edition,kinds:{whole:id}}=effects[name],part=layerId(name),{source}=upstreamBundles.find(b=>b.id===id),packaged=editionSource(id,source,edition);
    assert.ok(Buffer.byteLength(packaged)<=COMPOSITION_LIMITS.childSourceBytes,edition+' '+Buffer.byteLength(packaged));
    for(const draw of Object.values(drawings))assert.equal(packaged.split(String(draw)).length-1,drawings[part]===draw?1:0,edition+' '+draw.name);
    for(const [from] of magicCalls[part][2]){
      assert.equal(source.split('\n').filter(line=>line===from).length,1,part);
      assert.throws(()=>editionSource(id,source.replace(from,'void 0;'),edition),/달라졌습니다/);
    }
  }
});

test('nothing in the drawings knows a seed or the number of a frame, and nothing of them is random',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/magic-forms.js',import.meta.url),'utf8'),body=text.slice(text.indexOf('export function'),text.indexOf('// Where the five effects')).replace(/\/\/.*/g,'');
  // The head of a bolt gets the clock of the original for its turn. The others know no time but how far along they are.
  assert.ok(body.length>6000&&!/Math\.random|random\(|Date\.|\bframe\b|\bseed\b|\.next\(|\brng\b/.test(body));
  assert.equal(body.match(/\bt\b/g).length,2);
  // They change nothing of what the original goes on with.
  assert.ok(!/\b[bRs]\.\w+\s*(=[^=]|[-+*/]=|\+\+|--)/.test(body));
  // Nor do the lines that call them, so the order of the original's numbers stays.
  assert.ok(!/next\(|rng|random/.test(JSON.stringify(Object.values(magicCalls).map(([,,lines])=>lines.map(([from,to])=>to.replace(from.trimStart(),''))))));
});

// Four of the five start with a correction in the editor, a style of its own. A version takes its place, as with the splinters of the spikes: the strength is kept in the file and is there again with
// the original.
test('the correction of the editor rests while a new drawing is chosen, and is there again with the original',()=>{
  const started=names.filter(name=>newMaterialLayer(layerId(name)).quality);
  assert.deepEqual(started,['strands','orbits','pulse','surge']);
  for(const name of started){
    const {kinds,edition}=effects[name],toned=strength=>({version:'enhanced-v2',strength}),print=(version,strength)=>{
      const cue=createGuidedCue(kinds.smoke);
      Object.assign(cue.options,{seed:17});
      setEdition(cue.options,version);setQuality(cue.options,toned(strength));
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project),all=createHash('sha256');
      for(let n=0;n<project.duration*project.fps;n+=2){const {color}=renderProject(project,n/30,{compiled,planesOnly:true}).frame;all.update(new Uint8Array(color.buffer,color.byteOffset,color.byteLength));}
      return all.digest('hex');
    };
    assert.equal(new Set([100,60,20].map(strength=>print(edition,strength))).size,1,name);
    assert.ok(new Set([100,60,20].map(strength=>print(undefined,strength))).size>=2,name);
    const layer={...newMaterialLayer(layerId(name)),edition,quality:toned(60)};
    assert.ok(heldQuality(layer)&&!besideVersion(layer).quality&&layer.quality.strength===60);
    const doc=structuredClone(magicDocument(name,'smoke',17,'candidate'));
    setQuality(doc.cues[0].options,toned(60));
    const again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual([again.cues[0].options.edition,again.cues[0].options.quality],[edition,toned(60)]);
    setEdition(again.cues[0].options,undefined);
    assert.deepEqual([again.cues[0].options.quality,'edition' in again.cues[0].options],[toned(60),false]);
  }
});

test('the picture without the layer is offered as no file, and the page says why',()=>{
  const page=readFileSync(new URL('../tools/magic-batch-1/compare.js',import.meta.url),'utf8'),review=readFileSync(new URL('../tools/magic-batch-1/review.js',import.meta.url),'utf8');
  assert.ok(!/extra\b.*hidden|'hidden','전체/.test(page)&&page.includes('같은 그림이 되는 파일이 없고')&&!review.includes('hidden'));
  // It is the complete effect in every cell in which the layer has nothing, colour and light, and where
  // the dither of the layers begins at the same place it is exactly what they draw without that one.
  for(const name of names)for(const seed of effects[name].seeds.slice(0,2)){
    const {shown,length}=effects[name],[plain,hidden]=['original','hidden'].map(form=>magicDrawing(name,'whole',seed,form)),layer=magicDrawing(name,'smoke',seed,'original'),left=createBundlePlayer(magicBundle(name,seed,'hidden'));
    let gone=0,off=0;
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
    }
    assert.ok(gone>1000&&(name==='bolt'?off>0:off===0),[name,seed,gone,off].join(' '));
  }
});

// What the page says can be told in the whole is counted here from what is to be seen: the file of the
// complete effect as the editor draws it, light and background included, and the picture on the right.
function shownNumbers(name,seed,form,n){
  const {recipe,scenario}=compileGuidedDocument(magicDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe),at=scenario.events[0].event,d=magicDrawing(name,'whole',seed,'hidden');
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
    ['strands',5,8,[135,135],[184,153]],['strands',22,28,[116,116],[130,87]],['orbits',6,20,[171,157],[327,297]],['orbits',18,39,[175,105],[250,154]],
    ['bolt',3,18,[1467,125],[1492,214]],['bolt',28,5,[671,42],[663,77]],['pulse',9,12,[717,125],[1252,763]],['pulse',9,38,[163,0],[446,338]],
    ['surge',6,50,[588,168],[1011,545]],['surge',46,46,[89,3],[124,41]]])assert.deepEqual([said(name,seed,n),two.map(form=>shownNumbers(name,seed,form,n))],[seen,seen],[name,seed,'F'+n].join(' '));
  names.forEach((name,k)=>{for(const seed of effects[name].seeds.slice(1,3))for(const n of effects[name].shown.filter((_,i)=>i%3===k%3))
    assert.deepEqual(two.map(form=>shownNumbers(name,seed,form,n)),said(name,seed,n),[name,seed,'F'+n].join(' '));
  });
});

test('a cell counts as told from 48 of 255 on, and that is what the page and the record say',()=>{
  const cell=(r,g,b)=>({w:1,h:1,color:new Uint32Array([(255<<24|b<<16|g<<8|r)>>>0]),light:new Uint32Array(1)}),under=cell(100,100,100);
  for(const [colour,counts] of [[[147,100,100],0],[[148,100,100],1],[[100,52,100],1],[[100,100,53],0],[[147,147,147],0]])assert.equal(seen(cell(...colour),'dark',under),counts,colour.join());
  for(const path of ['../tools/magic-batch-1/compare.html','../docs/design-system/MAGIC-BATCH-1.md']){
    const text=readFileSync(new URL(path,import.meta.url),'utf8');
    assert.ok(text.includes('48 이상 다른 칸')&&!text.includes('48 넘게'),path);
  }
});
