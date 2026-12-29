// The third drawing of the bolts a charge throws out, under review beside the original, the
// first drawing and the second, which is the confirmed one. No list offers it, what there was before stays as it was, and
// everything around the bolts is the original's. tests/charge-bolts-look.test.mjs measures
// how it looks: how bright, how thick, how many forks, and where its light lies.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,parseGuidedDocument,serializeGuidedDocument,
  validateGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {buildAtlas} from '../src/core/export.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionRoom,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {backs,boltDrawing,called,edges,effects,forms,layerId,pairDocument,pairs,picture,reach} from '../tools/charge-bolts/drawings.js';
import {boltDocument,boltFile} from '../tools/charge-bolts/review.js';
import {views} from '../tools/charge-bolts/views.js';
import * as earlier from '../tools/bolt-batch-1-lit/drawings.js';
import * as earlierReview from '../tools/bolt-batch-1-lit/review.js';
import {laterTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/charge-bolts-before.json',import.meta.url)));
const mine='flung-bolts-burst',names=['charge','charge-smoke'],layer='lightning/charge-up#stroke',part='extracted-charge-up-stroke',haze='extracted-charge-up-sim-smoke';
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
const differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);
const plain=document=>{const {id,name,...rest}=JSON.parse(serializeGuidedDocument(document));return rest;};
function drawn(project,step=1){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n+=step){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}

test('every drawing of the bolts there was is what it was, cell by cell, and so is every packaged text',()=>{
  for(const [name,expected] of Object.entries(before.prints)){
    const [id,seed,version]=name.split(' '),cue=createGuidedCue(id);
    cue.options.seed=Number(seed);
    if(version)setEdition(cue.options,version);
    assert.equal(drawn(createCatalogCueProject(cue,5)),expected,name);
  }
  assert.ok(['','flung-bolts','flung-bolts-lit'].every(v=>Object.keys(before.prints).filter(n=>n.startsWith(part+' ')&&(n.split(' ')[2]??'')===v).length===7));
  // The charge has no complete effect, so there is not one packaged text more or less.
  // Those of the second bundle came later and are not its own.
  const texts=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));
  assert.deepEqual(Object.fromEntries(texts.filter(([name])=>!laterTexts.includes(name))),before.texts);
  assert.equal(texts.length,Object.keys(before.texts).length+laterTexts.length);
});

test('no list offers it, it belongs to the bolts of the charge alone, and every other layer and effect refuses it',()=>{
  assert.deepEqual(ids.filter(id=>editionsFor(id).some(e=>e.id===mine)),[]);
  assert.deepEqual(ids.filter(id=>draftsFor(id).some(e=>e.id===mine)).sort(),[part,layer].sort());
  assert.deepEqual(editionsFor(layer).map(e=>[e.id,e.label]),[['flung-bolts-lit','빛을 두른 채 뻗는 번개']]);
  assert.deepEqual(draftsFor(layer).map(e=>[e.id,e.label]),[['flung-bolts','뻗은 길에 남는 번개 · 검토 중'],[mine,effects.charge.title+' · 검토 중']]);
  assert.ok(!/검토|선택판|추천|확정/.test(draftsFor(layer)[1].hint));
  assert.ok(!('edition' in createGuidedCue(part).options)&&!('edition' in newMaterialLayer(layer)));
  const refused=[];
  for(const id of ids)if(id!==part&&!id.includes('#')){
    const doc=boltDocument('charge','smoke',17,'original');
    doc.cues[0]=createGuidedCue(id);
    doc.cues[0].options.edition=mine;
    assert.throws(()=>validateGuidedDocument(doc),undefined,id);
    refused.push(id);
  }
  assert.ok(refused.length>catalog.effects.length+500&&['pixelfx-lightning-zap-hit',haze,'extracted-thunderclap-stroke'].every(id=>refused.includes(id)),refused.length);
  for(const version of ['flung-bolts-burst-spent-haze','flung-bolts-burst-lit','burst','clapped-bolts-lit']){
    const doc=boltDocument('charge','smoke',17,'original');
    doc.cues[0].options.edition=version;
    assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,version);
  }
  // There is no complete effect of the charge, and none was made for this.
  for(const {kinds,whole} of Object.values(effects))assert.ok(!kinds.whole&&!whole);
  assert.ok(!catalog.effects.some(e=>e.id==='pixelfx-lightning-charge-up'));
});

test('of the four versions the first three are those of the page there was, file by file and cell by cell',()=>{
  assert.deepEqual([forms,Object.values(called)],[['original','first','second','candidate'],['원본','첫 검토판','직전 보완판','새 후보']]);
  for(const name of names)for(const kind of ['smoke','whole'])for(const [form,was] of [['original','original'],['first','first'],['second','candidate']]){
    assert.deepEqual(plain(boltDocument(name,kind,8,form)),plain(earlierReview.boltDocument(name,kind,8,was)),[name,kind,form].join(' '));
    if(form!=='original')assert.equal(boltFile(name,kind,8,form),earlierReview.boltFile(name,kind,8,was));
    const [a,b]=[boltDrawing(name,kind,8,form),earlier.boltDrawing(name,kind,8,was)];
    for(const n of [20,49,52,55,70]){
      const [f,g]=[a.read(n),b.read(n)];
      assert.equal(differ(f.color,g.color)+differ(f.light,g.light),0,[name,kind,form,'F'+n].join(' '));
    }
  }
  // From the second frame of the burst on no two of the four are the same picture.
  for(const seed of effects.charge.seeds){
    const four=forms.map(form=>boltDrawing('charge','smoke',seed,form));
    for(let n=50;n<=54;n++)assert.equal(new Set(four.map(d=>sha(bytes(d.read(n).color)))).size,4,seed+' F'+n);
  }
  // Every file has its own name and a title of its own.
  const files=names.flatMap(name=>[...['smoke','whole'].flatMap(kind=>forms.map(form=>[name,kind,17,form])),...name==='charge-smoke'?Object.keys(pairs).map(form=>[name,'pair',17,form]):[]]);
  const own=new Map(files.map(which=>[boltFile(...which),JSON.stringify(plain(boltDocument(...which)))]));
  assert.equal(own.size,files.length-4);
  for(const which of files)assert.equal(own.get(boltFile(...which)),JSON.stringify(plain(boltDocument(...which))),which.join(' '));
  assert.equal(new Set(names.flatMap(name=>forms.map(form=>boltDocument(name,'whole',17,form).name))).size,8);
});

test('the comparison shows what the editor shows for the same work file, before both backgrounds',()=>{
  for(const [name,seed] of [['charge',10],['charge-smoke',99]])for(const form of ['original','second','candidate']){
    const {recipe,scenario}=compileGuidedDocument(boltDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe),{x,y}=scenario.events[0].event,drawing=boltDrawing(name,'whole',seed,form);
    for(const n of [0,49,52,55,66])for(const back of Object.keys(backs)){
      const seen=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]}),f=drawing.read(n);
      const [a,b]=[seen.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
      let differs=0;
      for(let v=0;v<seen.height;v++)for(let u=0;u<seen.width;u++){
        const i=u-x+drawing.x,j=v-y+drawing.y;
        differs+=a[v*seen.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);
      }
      assert.equal(differs,0,[name,form,seed,'F'+n,back].join(' '));
    }
  }
});

test('only the bolts and their light change, on the frames of the burst alone: not another layer, not a frame before or after',()=>{
  for(const name of names)for(const seed of name==='charge'?[4,99,31]:[8]){
    const layers=['original','candidate'].map(form=>boltDrawing(name,'smoke',seed,form)),whole=['original','candidate'].map(form=>boltDrawing(name,'whole',seed,form));
    let changed=0;
    for(let n=0;n<effects[name].length;n+=n<44||n>58?4:1){
      const [a,b]=layers.map(d=>copy(d.read(n))),[p,q]=whole.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      if(n<48||n>56){assert.equal(differ(a.color,b.color)+differ(p.color,q.color)+differ(a.light,b.light)+differ(p.light,q.light),0,said);continue;}
      changed+=differ(a.color,b.color)>20&&differ(a.light,b.light)>20;
      const at=(d,f,plane,x,y)=>{const u=x+d.x,v=y+d.y;return u>=0&&v>=0&&u<f.w&&v<f.h?f[plane][v*f.w+u]:0;};
      for(let i=0;i<p.color.length;i++){
        if(p.color[i]===q.color[i]&&p.light[i]===q.light[i])continue;
        const x=i%p.w-whole[0].x,y=Math.floor(i/p.w)-whole[0].y;
        if(p.light[i]!==q.light[i])assert.notEqual(at(layers[0],a,'light',x,y),at(layers[1],b,'light',x,y),said+' light '+[x,y]);
        if(p.color[i]!==q.color[i]&&!(at(layers[0],a,'color',x,y)>>>24)&&!(at(layers[1],b,'color',x,y)>>>24))assert.fail(said+' '+[x,y]);
      }
    }
    assert.ok(changed>=5,name+' '+seed+' '+changed);
  }
});

test('in a file of layers the bolts and the smoke are chosen and taken back by themselves',()=>{
  const pair=Object.fromEntries(Object.keys(pairs).map(form=>{
    const doc=pairDocument('charge-smoke',17,form),again=parseGuidedDocument(serializeGuidedDocument(doc)),of=id=>again.cues.find(cue=>cue.effect===id).options.edition;
    assert.deepEqual(again,doc);
    assert.deepEqual([again.cues.length,of(part),of(haze)],[2,['bolt','both'].includes(form)?mine:undefined,['beside','both'].includes(form)?'spent-haze':undefined],form);
    return [form,again];
  }));
  const without=(doc,version)=>{
    const back=structuredClone(doc);
    for(const cue of back.cues)if(cue.options.edition===version)setEdition(cue.options,undefined);
    return back.cues;
  };
  assert.deepEqual([without(pair.both,mine),without(pair.both,'spent-haze'),without(pair.bolt,mine),without(pair.beside,'spent-haze')],[pair.beside.cues,pair.bolt.cues,pair.none.cues,pair.none.cues]);
  const prints=doc=>compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,2)),[none,bolt,beside,both]=['none','bolt','beside','both'].map(form=>prints(pair[form]));
  assert.deepEqual([both,bolt[1],beside[0]],[[bolt[0],beside[1]],none[1],none[0]]);
  assert.ok(bolt[0]!==none[0]&&beside[1]!==none[1]);
});

test('open, save, go back to each of the three and export: the same sheet, the same pivot, thirteen layers in the clock of the original',()=>{
  for(const name of names)for(const kind of name==='charge'?['smoke','whole']:['whole']){
    const doc=boltDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc)),at=doc.cues.findIndex(cue=>cue.effect===part);
    assert.deepEqual(again,doc);
    assert.deepEqual([doc.seed,doc.cues.length,doc.cues.every(cue=>cue.options.timing==='original'),doc.cues.map(cue=>cue.options.edition).filter(Boolean).sort()],
      [17,kind==='whole'?13:1,true,[mine,...name==='charge'?[]:['spent-haze']].sort()]);
    for(const [form,version] of [['original',undefined],['first','flung-bolts'],['second','flung-bolts-lit']]){
      const back=structuredClone(doc);
      setEdition(back.cues[at].options,version);
      assert.deepEqual(back.cues,boltDocument(name,kind,17,form).cues,[name,kind,form].join(' '));
      setEdition(back.cues[at].options,mine);
      assert.deepEqual(back.cues,doc.cues);
    }
    const [now,was]=[doc,boltDocument(name,kind,17,'original')].map(d=>compileGuidedDocument(d).recipe.assets[at].project);
    assert.deepEqual([now.width,now.height,now.fps,now.duration,now.pivot,now.provenance?.renderOffset],[was.width,was.height,was.fps,was.duration,was.pivot,was.provenance?.renderOffset]);
    const [a,b]=[was,now].map(project=>buildAtlas(project));
    assert.deepEqual([b.width,b.height,b.stats.clippedFrames],[a.width,a.height,a.stats.clippedFrames]);
    assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k])&&a.width<=4096&&a.height<=4096);
  }
});

test('no seed is cut off, the layer played alone shows all of it, and the window of the page holds everything, seed 99 too',()=>{
  for(const seed of [...effects.charge.seeds,2,9,37,65,101,115,999999]){
    const [a,b]=['original','candidate'].map(form=>boltDrawing('charge','smoke',seed,form));
    for(let n=48;n<=56;n++){
      const p=edges(a.read(n)),q=edges(b.read(n));
      assert.ok(q.every((v,k)=>v<=p[k])&&b.x===a.x&&b.y===a.y,[seed,'F'+n,p,q].join(' '));
    }
  }
  for(const timing of ['active','original']){
    const [was,player]=[undefined,mine].map(version=>{const made=newMaterialLayer(layer);setEdition(made,version);return createBundlePlayer({...newBundle(),timing,layers:[made]});}),{left,top,w,h}=player.view;
    assert.deepEqual([player.view,player.frames,editionRoom(layer,mine)],[was.view,was.frames,[0,0,0,0]]);
    for(let n=0;n<player.frames;n++){
      const f=player.render(n);
      for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24){const x=i%f.w,y=Math.floor(i/f.w);if(x<left||y<top||x>=left+w||y>=top+h)assert.fail([timing,'F'+n,x,y].join(' '));}
    }
  }
  assert.deepEqual(Object.keys(views),names);
  const outside=(view,seeds)=>{
    const {width,left,top,below,low}=view,out=[];
    for(const seed of seeds)for(const kind of ['smoke','whole'])for(const form of forms){
      const window=[left,top,width-left,kind==='smoke'?Math.min(low,below):below],d=boltDrawing('charge',kind,seed,form);
      for(let n=48;n<=(kind==='smoke'?56:50);n++)if(!reach(d,d.read(n)).every((v,k)=>v<=window[k]))out.push([seed,n,kind,form].join('/'));
    }
    return out;
  };
  assert.deepEqual(outside(views.charge[1],[...effects.charge.seeds,1,5,37,46,65,101,115,136]),[]);
  // Enlarged the bolts are all there as well. Of the light the last faint cells may be outside.
  for(const seed of [...effects.charge.seeds,7,24,37,65])for(const form of forms){
    const {width,left,top,low}=views.charge[4],d=boltDrawing('charge','smoke',seed,form);
    for(let n=48;n<=56;n++){const {w,h,color}=d.read(n);assert.ok(reach(d,{w,h,color,light:new Uint32Array(w*h)}).every((v,k)=>v<=[left,top,width-left,low][k]),[seed,'F'+n,form].join(' '));}
  }
  // The window of the page before did lose one row of the light of seed 99.
  assert.deepEqual(outside({width:242,left:125,top:148,below:81,low:22},[99]),['99/49/smoke/second']);
});

test('it is painted in the colours of the effect, and lit in them',()=>{
  const red=['#2a0608','#5c0f12','#a11d1a','#d63a24','#f2683a','#ff9a5c','#ffc894','#ffe9cf','#ffffff'];
  for(const palette of [undefined,red]){
    const [now,was]=[mine,undefined].map(edition=>{
      const cue=createGuidedCue(part);
      cue.duration=81/30;
      Object.assign(cue.options,{seed:17,timing:'original',...edition?{edition}:{},...palette?{palette}:{}});
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project),odd=[0,0],light=[0,0],used=new Set();
      for(const n of effects.charge.shown){
        const f=renderProject(project,n/30,{compiled,planesOnly:true}).frame;
        for(const v of f.color)if(v>>>24>200){used.add(v);odd[0]++;odd[1]+=(v&255)-(v>>>16&255)>(palette?-1:9);}
        for(const v of f.light){light[0]+=v&255;light[1]+=v>>>16&255;}
      }
      return {odd,used,hue:light[0]/light[1]};
    });
    assert.ok(now.odd[0]>2000&&(palette?now.odd[1]>=now.odd[0]*.98:now.odd[1]<=now.odd[0]*.02),[!!palette,now.odd].join(' '));
    assert.ok(Math.abs(now.hue/was.hue-1)<.03&&now.used.size<=8,[!!palette,now.hue,was.hue,now.used.size].join(' '));
  }
});

test('a frame is the same whatever was drawn before it',()=>{
  for(const [kind,at] of [['smoke',[49,56,51,53,48,54]],['whole',[50,55,52]]]){
    const d=boltDrawing('charge',kind,28,'candidate'),were=at.map(n=>copy(d.read(n)));
    for(const i of [2,0,1,2,1,0]){const f=d.read(at[i]);assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,kind+' F'+at[i]);}
  }
});

test('nothing in the drawing knows a certain seed or the number of a frame',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/burst-bolts.js',import.meta.url),'utf8'),body=text.slice(text.indexOf('export function')).replace(/\/\/.*/g,'');
  assert.ok(!/Math\.random|Date\.|\bframe\b|\bseed\b|\brng\b|globalThis/.test(body));
});

test('the page names the four, says that the second alone is in a list, and tells its window from an exported sheet',()=>{
  const read=file=>readFileSync(new URL('../tools/charge-bolts/'+file,import.meta.url),'utf8'),html=read('compare.html'),code=read('compare.js');
  assert.deepEqual([...html.matchAll(/data-form="([a-z]+)"/g)].map(m=>m[1]),forms);
  for(const word of ['첫 검토판 · 확정하지 않음','직전 보완판 · 선택 버전으로 확정','검토 중 · 미확정'])assert.ok(html.includes(word),word);
  for(const word of ['확정하지 않아 그림 버전 목록에 나오지 않습니다','확정한 것은 직전 보완판 하나입니다','보기 좋게 자른 창','편집기가 따로 정하고'])assert.ok(code.includes(word),word);
  for(const page of ['../bolt-batch-1-lit/compare.html?effect=charge','../bolt-batch-1/compare.html?effect=charge','CHARGE-BOLTS.md'])assert.ok(html.includes(page),page);
});
