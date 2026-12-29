// The five bolts of tests/bolt-batch-1.test.mjs once more, in a second drawing beside the
// first. These are confirmed, and tests/bolts-approved.test.mjs holds that. All of the first ones
// are under review. What there was before stays as it was, the first drawing among it. Only in the second one does the light of a bolt lie on the
// new bolt, and tests/bolt-batch-1-light.test.mjs measures that light.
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
import {boltCalls} from '../src/effects/material-parts/held-arcs.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {backs,boltBundle,boltDrawing,edges,effects,forms,layerId,pairDocument,pairs,picture,reach} from '../tools/bolt-batch-1-lit/drawings.js';
import {boltDocument,boltFile} from '../tools/bolt-batch-1-lit/review.js';
import {views} from '../tools/bolt-batch-1-lit/views.js';
import * as earlier from '../tools/bolt-batch-1/drawings.js';
import * as earlierReview from '../tools/bolt-batch-1/review.js';
import {laterTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/bolt-batch-1-first.json',import.meta.url)));
const names=Object.keys(effects),five=names.filter(name=>!effects[name].beside),wisp=effects['zap-smoke'].whole;
const mine=[...five.map(name=>effects[name].edition),wisp.candidate],first=[...five.map(name=>effects[name].earlier.edition),wisp.first];
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
const differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0),within=({spans},n)=>spans.some(([from,to])=>n>=from&&n<=to);
const plain=document=>{const {id,name,...rest}=JSON.parse(serializeGuidedDocument(document));return rest;};
function drawn(project,step){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n+=step){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}

test('the originals and the first drawing are what they were, as pictures, as saved work and as packaged text',()=>{
  for(const [name,expected] of Object.entries(before.prints)){
    const [id,seed,version]=name.split(' '),cue=createGuidedCue(id);
    cue.options.seed=Number(seed);
    if(version)setEdition(cue.options,version);
    assert.equal(drawn(createCatalogCueProject(cue,5),1),expected,name);
  }
  // Every one of the first drawing is among them, on three seeds and wherever it can be chosen.
  for(const version of first)assert.ok(Object.keys(before.prints).filter(name=>name.endsWith(' '+version)).length>=3,version);
  assert.deepEqual(Object.keys(before.documents),['zap-hit bolt','zap-hit both','tesla-coil bolt','charge-up bolt','charge-up both','thunderclap bolt','spark-arc bolt']);
  for(const [name,{saved,drawn:expected}] of Object.entries(before.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,3)),expected,name);
  }
  const known=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));
  assert.deepEqual(Object.fromEntries(known.filter(([name])=>Object.hasOwn(before.texts,name))),before.texts);
  assert.deepEqual(known.map(([name])=>name).filter(name=>!Object.hasOwn(before.texts,name)&&!laterTexts.includes(name)).sort(),
    ['zap-hit gripping-arc-lit','zap-hit gripping-arc-lit-contact-wisp','tesla-coil rooted-bolt-lit','spark-arc climbing-arc-lit'].map(id=>'pixelfx-lightning-'+id).sort());
});

test('the lists offer the five and none of the first ones, each belongs to the bolt of its own effect, and no other effect takes it',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  assert.equal(new Set([...mine,...first]).size,12);
  assert.ok(!ids.some(id=>editionsFor(id).some(e=>first.includes(e.id))));
  assert.deepEqual(names.filter(name=>!effects[name].confirmed),[]);
  const known=id=>[...editionsFor(id),...draftsFor(id)];
  for(const name of five){
    const {edition,title,kinds,earlier:was}=effects[name],whole=kinds.whole?[kinds.whole]:[];
    assert.deepEqual(ids.filter(id=>editionsFor(id).some(e=>e.id===edition)).sort(),[layerId(name),kinds.smoke,...whole].sort(),name);
    assert.ok(!ids.some(id=>draftsFor(id).some(e=>e.id===edition)),name);
    assert.deepEqual(editionsFor(layerId(name)).map(e=>[e.id,e.label]),[[edition,title]]);
    // The charge has a third drawing since, see tests/charge-bolts.test.mjs.
    assert.deepEqual(draftsFor(layerId(name)).filter(e=>name!=='charge'||e.id!=='flung-bolts-burst').map(e=>[e.id,e.label]),[[was.edition,was.title+' · 검토 중']]);
  }
  assert.deepEqual([editionsFor,draftsFor].map(find=>ids.filter(id=>find(id).some(e=>e.id===wisp.candidate))),[['pixelfx-lightning-zap-hit'],[]]);
  for(const id of ids)for(const e of draftsFor(id).filter(e=>mine.includes(e.id)))assert.ok(e.label.endsWith(' · 검토 중')&&e.hint&&!/선택판|추천/.test(e.hint),e.id);
  for(const id of ids)for(const e of editionsFor(id).filter(e=>mine.includes(e.id)))assert.ok(e.hint&&!/검토|후보|선택판|추천/.test(e.label+e.hint),e.id);
  for(const name of five)for(const id of Object.values(effects[name].kinds)){
    assert.ok(!('edition' in createGuidedCue(id).options));
    assert.ok(!('edition' in newMaterialLayer(layerId(name))));
    for(const version of [...mine,'held-path-lit','lit']){
      if(known(id).some(e=>e.id===version))continue;
      const doc=boltDocument(name,'smoke',17,'original');
      doc.cues[0]=createGuidedCue(id);
      doc.cues[0].options.edition=version;
      assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,id+' '+version);
    }
  }
  // The other layers of the same effect and the other effects of lightning.
  for(const id of materialCatalog.filter(p=>p.source.startsWith('lightning/')).map(partEffectId))for(const name of five)if(id!==effects[name].kinds.smoke){
    const doc=boltDocument(name,'smoke',17,'candidate');
    doc.cues[0]={...createGuidedCue(id),options:{...createGuidedCue(id).options,edition:effects[name].edition}};
    assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,id+' '+name);
  }
  // The unconfirmed smoke of the thunderclap is in none of them.
  assert.ok(!mine.concat(first).some(id=>/haze/.test(id))&&!('beside' in effects.thunder)&&!names.includes('thunder-smoke'));
});

test('of the three versions the first two are those of the page there was, file by file',()=>{
  assert.deepEqual(forms,['original','first','candidate']);
  for(const name of names)for(const kind of ['smoke','whole'])for(const [form,was] of [['original','original'],['first','candidate']]){
    const seed=effects[name].seeds[1];
    assert.deepEqual(plain(boltDocument(name,kind,seed,form)),plain(earlierReview.boltDocument(name,kind,seed,was)),[name,kind,form].join(' '));
    assert.equal(boltFile(name,kind,seed,form)===earlierReview.boltFile(name,kind,seed,was),form==='first'||kind==='whole'&&!!effects[name].beside,[name,kind,form,boltFile(name,kind,seed,form)].join(' '));
    const [a,b]=[boltDrawing(name,kind,seed,form),earlier.boltDrawing(name,kind,seed,was)];
    for(const n of [effects[name].shown[1],effects[name].shown.at(-1)]){
      const [f,g]=[a.read(n),b.read(n)];
      assert.equal(differ(f.color,g.color)+differ(f.light,g.light),0,[name,kind,form,'F'+n].join(' '));
    }
  }
  // Every frame the page shows can be told from the two others there, as far as anything is drawn on it.
  for(const name of five)for(const seed of effects[name].seeds.slice(0,3)){
    const seen=effects[name].shown.filter(n=>n>effects[name].hit+1).map(n=>forms.map(form=>boltDrawing(name,'smoke',seed,form).read(n).color.slice())).filter(three=>three[0].some(Boolean));
    assert.ok(seen.length>=effects[name].shown.length-3&&seen.every(three=>new Set(three.map(color=>sha(bytes(color)))).size===3),name+' '+seed+' '+seen.length);
  }
});

test('the comparison shows what the editor shows for the same work file, cell by cell',()=>{
  names.forEach((name,k)=>{for(const form of forms){
    const {seeds,length,shown}=effects[name],seed=seeds[(k%3)+(k%3?1:0)],{recipe,scenario}=compileGuidedDocument(boltDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=boltDrawing(name,'whole',seed,form);
    for(const n of [0,...shown.filter((_,i)=>i%2===0),length-5])for(const back of Object.keys(backs)){
      const seen=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]}),f=drawing.read(n);
      const [a,b]=[seen.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
      let differs=0;
      for(let v=0;v<seen.height;v++)for(let u=0;u<seen.width;u++){
        const i=u-x+drawing.x,j=v-y+drawing.y;
        differs+=a[v*seen.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);
      }
      assert.equal(differs,0,[name,form,seed,'F'+n,back].join(' '));
    }
  }});
});

test('only the bolt and its light change, only while it strikes: not another layer, not a frame before or after',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,effects[name].layers||effects[name].beside?2:4)){
    const {length,spans}=effects[name],layers=['original','candidate'].map(form=>boltDrawing(name,'smoke',seed,form)),whole=['original','candidate'].map(form=>boltDrawing(name,'whole',seed,form));
    let changed=0,moved=0;
    for(let n=0;n<length;n+=effects[name].layers&&!within(effects[name],n)?4:1){
      const [a,b]=layers.map(d=>copy(d.read(n))),[p,q]=whole.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      if(!within(effects[name],n)){
        assert.equal(differ(a.color,b.color)+differ(p.color,q.color)+differ(a.light,b.light)+differ(p.light,q.light),0,said);
        continue;
      }
      changed+=differ(a.color,b.color)>20;
      moved+=differ(a.light,b.light)>20;
      const at=(d,f,plane,x,y)=>{const u=x+d.x,v=y+d.y;return u>=0&&v>=0&&u<f.w&&v<f.h?f[plane][v*f.w+u]:0;};
      for(let i=0;i<p.color.length;i++){
        if(p.color[i]===q.color[i]&&p.light[i]===q.light[i])continue;
        const x=i%p.w-whole[0].x,y=Math.floor(i/p.w)-whole[0].y;
        // The effect is lit differently only where the light of the bolt alone is different.
        if(p.light[i]!==q.light[i])assert.notEqual(at(layers[0],a,'light',x,y),at(layers[1],b,'light',x,y),said+' light '+[x,y]);
        if(p.color[i]!==q.color[i]&&!(at(layers[0],a,'color',x,y)>>>24)&&!(at(layers[1],b,'color',x,y)>>>24))assert.fail(said+' '+[x,y]);
      }
    }
    const all=spans.reduce((n,[from,to])=>n+to-from+1,0);
    assert.ok(changed>=all*.7&&moved>=all*.6,[name,seed,changed,moved,all].join(' '));
  }
});

test('the complete effect is the exact sum of its layers in every state',()=>{
  for(const name of names.filter(name=>effects[name].kinds.whole))for(const seed of effects[name].seeds.slice(0,3)){
    const sums=forms.map(form=>createBundlePlayer(boltBundle(name,seed,form))),whole=forms.map(form=>boltDrawing(name,'whole',seed,form));
    let checked=0;
    // The two layers the original draws in turns after the arc has snapped, see the first test.
    const apart=forms.map(()=>[]);
    for(let n=0;n<effects[name].length;n+=within(effects[name],n)?1:4)forms.forEach((form,i)=>{
      const f=whole[i].read(n),b=sums[i].render(n);
      for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
        const u=x+b.ox+whole[i].x,v=y+b.oy+whole[i].y;
        if(u<0||v<0||u>=f.w||v>=f.h)continue;
        checked++;
        if(f.light[v*f.w+u]!==b.light[y*b.w+x])assert.fail([name,form,seed,'F'+n,x,y].join(' '));
        if(f.color[v*f.w+u]!==b.color[y*b.w+x])apart[i].push([n,x,y].join());
      }
    });
    assert.deepEqual([apart[1],apart[2]],[apart[0],apart[0]],name+' '+seed);
    assert.ok(!apart[0].length||name==='spark'&&apart[0].length<40&&apart[0].every(at=>+at.split(',')[0]>effects.spark.last),[name,seed,apart[0].length].join(' '));
    assert.ok(checked>4e5,name+' '+checked);
  }
});

test('in a file of layers the bolt and the smoke are chosen and taken back by themselves',()=>{
  for(const name of names.filter(name=>effects[name].beside)){
    const {edition,beside:[other],source,kinds}=effects[name],smoke=source.replace('lightning/','extracted-')+'-'+other.layer;
    const pair=Object.fromEntries(Object.keys(pairs).map(form=>{
      const doc=pairDocument(name,17,form),again=parseGuidedDocument(serializeGuidedDocument(doc)),of=id=>again.cues.find(cue=>cue.effect===id).options.edition;
      assert.deepEqual(again,doc);
      assert.deepEqual([again.cues.length,of(kinds.smoke),of(smoke)],[2,['bolt','both'].includes(form)?edition:undefined,['beside','both'].includes(form)?other.edition:undefined],name+' '+form);
      return [form,again];
    }));
    const without=(doc,version)=>{
      const back=structuredClone(doc);
      for(const cue of back.cues)if(cue.options.edition===version)setEdition(cue.options,undefined);
      return back.cues;
    };
    assert.deepEqual(without(pair.both,edition),pair.beside.cues);
    assert.deepEqual(without(pair.both,other.edition),pair.bolt.cues);
    assert.deepEqual(without(pair.bolt,edition),pair.none.cues);
    assert.deepEqual(without(pair.beside,other.edition),pair.none.cues);
    // The smoke is the same picture whether the bolt beside it is new or not, and the other way round.
    const prints=doc=>compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,2));
    const [none,bolt,beside,together]=['none','bolt','beside','both'].map(form=>prints(pair[form]));
    assert.deepEqual([together[0],together[1]],[bolt[0],beside[1]]);
    assert.deepEqual([bolt[1],beside[0]],[none[1],none[0]]);
    assert.ok(bolt[0]!==none[0]&&beside[1]!==none[1]);
    const files=[...forms.map(form=>boltFile(name,'whole',17,form)),...Object.keys(pairs).map(form=>boltFile(name,'pair',17,form)),...forms.map(form=>boltFile(name,'smoke',17,form))];
    assert.equal(new Set(files).size,files.length,files.join());
    assert.ok(forms.every(form=>!files.includes(boltFile(name.split('-')[0],'whole',17,form))),files.join());
  }
  // A file of the new drawing is called like none of the first one.
  for(const name of names)for(const kind of ['smoke','whole'])assert.ok(new Set(forms.map(form=>boltFile(name,kind,17,form))).size===3&&boltFile(name,kind,17,'candidate').includes('-lit'),name);
  const titles=names.flatMap(name=>forms.map(form=>boltDocument(name,'whole',17,form).name));
  assert.equal(new Set(titles).size,titles.length,titles.join());
});

test('no seed is cut off, the preview shows all of it, and the window of the comparison too',()=>{
  for(const name of five){
    for(const seed of [...effects[name].seeds,2,9,37,999999]){
      const [a,b]=['original','candidate'].map(form=>boltDrawing(name,'smoke',seed,form));
      for(const [from,to] of effects[name].spans)for(let n=from;n<=to;n++){
        const p=edges(a.read(n)),q=edges(b.read(n));
        // An original that reaches the edge of its frame may still do so. The new one adds nothing there.
        assert.ok(q.every((v,k)=>v<=p[k])&&b.x===a.x&&b.y===a.y,[name,seed,'F'+n,p,q].join(' '));
      }
    }
    for(const timing of ['active','original']){
      const [was,player]=[undefined,effects[name].edition].map(version=>{
        const made=newMaterialLayer(layerId(name));
        setEdition(made,version);
        return createBundlePlayer({...newBundle(),timing,layers:[made]});
      }),[l,t,r,b]=editionRoom(layerId(name),effects[name].edition)??[0,0,0,0],{left,top,w,h}=player.view;
      assert.deepEqual(player.view,{left:was.view.left-l,top:was.view.top-t,w:was.view.w+l+r,h:was.view.h+t+b});
      assert.equal(player.frames,was.frames);
      for(let n=0;n<player.frames;n++){
        const f=player.render(n);
        for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24){
          const x=i%f.w,y=Math.floor(i/f.w);
          if(x<left||y<top||x>=left+w||y>=top+h)assert.fail([name,timing,'F'+n,x,y].join(' '));
        }
      }
    }
  }
  assert.deepEqual(Object.keys(views).sort(),[...names].sort());
  for(const name of five){
    const {width,left,top,below,low}=views[name][1];
    for(const seed of effects[name].seeds)for(const kind of ['smoke','whole'])for(const form of forms){
      const window=[left,top,width-left,kind==='smoke'?Math.min(low,below):below],d=boltDrawing(name,kind,seed,form);
      for(const n of effects[name].shown)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,form,reach(d,d.read(n)),'|',window].join(' '));
    }
  }
});

test('it is painted in the colours of the effect, and lit in them',()=>{
  const red=['#2a0608','#5c0f12','#a11d1a','#d63a24','#f2683a','#ff9a5c','#ffc894','#ffe9cf','#ffffff'];
  for(const name of five)for(const palette of [undefined,red]){
    const {kinds,shown}=effects[name];
    const read=edition=>{
      const cue=createGuidedCue(kinds.smoke);
      cue.duration=effects[name].length/30;
      Object.assign(cue.options,{seed:17,timing:'original',...edition?{edition}:{},...palette?{palette}:{}});
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project),odd=[0,0],light=[0,0];
      for(const n of shown){
        const f=renderProject(project,n/30,{compiled,planesOnly:true}).frame;
        for(const v of f.color)if(v>>>24>200){odd[0]++;odd[1]+=(v&255)-(v>>>16&255)>(palette?-1:9);}
        for(const v of f.light){light[0]+=v&255;light[1]+=v>>>16&255;}
      }
      return {odd,hue:light[0]/light[1]};
    },now=read(effects[name].edition),was=read();
    // Red is the lowest byte. The blue of the original is redder nowhere, and the red one everywhere.
    assert.ok(now.odd[0]>200&&(palette?now.odd[1]>=now.odd[0]*.98:now.odd[1]<=now.odd[0]*.02),[name,!!palette,now.odd].join(' '));
    // The light has the hue it had.
    assert.ok(Math.abs(now.hue/was.hue-1)<.03,[name,!!palette,now.hue,was.hue].join(' '));
  }
});

test('open, save, go back and export, as a layer and as a complete effect',()=>{
  for(const name of names)for(const kind of name.includes('-')?['whole']:['smoke','whole']){
    const {whole,edition,kinds}=effects[name],doc=boltDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    const at=doc.cues.findIndex(cue=>[whole?.candidate,edition].includes(cue.options.edition)&&(kind==='smoke'||!kinds.whole?cue.effect===kinds.smoke:cue.effect===kinds.whole));
    assert.ok(at>=0&&doc.seed===17&&doc.cues.length===(kind==='whole'&&!kinds.whole?materialCatalog.filter(p=>p.source===effects[name].source).length:1),name+' '+kind);
    // Back to the original, and over to the first drawing.
    for(const [form,version] of [['original',kind==='whole'?whole?.original:undefined],['first',kind==='whole'&&whole?whole.first:effects[name].earlier.edition]]){
      const back=structuredClone(doc);
      setEdition(back.cues[at].options,version);
      assert.deepEqual(back.cues,boltDocument(name,kind,17,form).cues,[name,kind,form].join(' '));
      const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[at].project);
      assert.deepEqual([now.width,now.height,now.fps,now.duration,now.pivot,now.provenance?.renderOffset],[old.width,old.height,old.fps,old.duration,old.pivot,old.provenance?.renderOffset]);
      const [a,b]=[old,now].map(project=>buildAtlas(project));
      assert.deepEqual([b.width,b.height,b.stats.clippedFrames],[a.width,a.height,a.stats.clippedFrames]);
      assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k])&&a.width<=4096&&a.height<=4096,name+' '+[a.width,a.height]);
    }
  }
  // The strike of the charge and of the thunderclap keep the clock of all their layers.
  for(const [name,count] of [['charge',13],['thunder',15]]){
    const {cues}=boltDocument(name,'whole',17,'candidate');
    assert.deepEqual([cues.length,cues.filter(cue=>cue.options.timing==='original').length,cues.filter(cue=>cue.options.edition).map(cue=>cue.options.edition)],[count,count,[effects[name].edition]]);
  }
});

test('the packaged text fits a composition and refuses a changed original',()=>{
  for(const name of names.filter(name=>effects[name].kinds.whole)){
    const {kinds,edition,whole,source}=effects[name],{source:text}=upstreamBundles.find(b=>b.id===kinds.whole),made=editionSource(kinds.whole,text,whole?.candidate??edition),[line]=boltCalls[source];
    assert.ok(Buffer.byteLength(made)<=COMPOSITION_LIMITS.childSourceBytes,name+' '+Buffer.byteLength(made));
    assert.ok(!made.includes(line)&&made.split('heldArc(p, ').length===2,name);
    assert.throws(()=>editionSource(kinds.whole,text.replace(line,'void 0;'),edition),/달라졌습니다/);
  }
});

test('nothing in the drawing knows a certain seed or the number of a frame',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/lit-arcs.js',import.meta.url),'utf8'),body=text.slice(text.indexOf('export function')).replace(/\/\/.*/g,'');
  assert.ok(!/Math\.random|Date\.|\bframe\b/.test(body));
  // The seed only decides how long an arc between the rods is held.
  assert.deepEqual(body.match(/[^;\n]*\bseed\b[^;\n]*/g).map(line=>line.trim()),[
    'const since=(n,seed,end)=>{',
    'const to=from+5+floor(rng(seed,71,i).next()*4)',
    'return (p,now,k,C,s,o,at,n,{free,burst,seed,end}={})=>{',
    'const from=end?since(n,seed,end):0,age=n-from,held=at(from).paths,mine=now.paths[0].pts'
  ]);
});
