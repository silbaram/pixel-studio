// The first five of the water: the wave that breaks and its foam, the column of the geyser, the jet
// that springs back after a splash and the stream of the water jet. All have a new drawing. The
// wave and the stream were approved since, which tests/picks-approved.test.mjs holds, and the others
// are under review and in no list. Nothing that was there before changes, each new drawing changes its
// own layer and no light, and each can be put in and taken out by itself.
// tests/water-batch-1-look.test.mjs measures the drawings. The geyser, the splash and the water effects
// that are not of this bundle were redrawn as a whole since, which tests/remakes-approved.test.mjs holds.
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
import {tileNoise} from '../upstream/src/core/index.js';
import {createFrayedStream,createHollowWave,createNeckedJet,createSurgingColumn,createTornFoam,waterCalls} from '../src/effects/material-parts/water-forms.js';
import {four,earthTexts,energyTexts,magicTexts,picks,remakeTexts,windTexts,secondAndLaterTexts} from './fire-drafts.mjs';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {backs,called,effects,forms,layerId,layersDocument,picture,reach,seen,waterBundle,waterDrawing} from '../tools/water-batch-1/drawings.js';
import {waterDocument,waterFile} from '../tools/water-batch-1/review.js';
import {views} from '../tools/water-batch-1/views.js';

const before=JSON.parse(readFileSync(new URL('fixtures/water-batch-1-before.json',import.meta.url)));
const names=Object.keys(effects),five=names.filter(name=>!effects[name].together);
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
  assert.deepEqual([before.prints,before.bundles,before.texts].map(o=>Object.keys(o).length),[84,8,115]);
  const texts=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));
  assert.deepEqual(Object.fromEntries(texts.filter(([name])=>Object.hasOwn(before.texts,name))),before.texts);
  assert.deepEqual(texts.map(([name])=>name).filter(name=>!Object.hasOwn(before.texts,name)&&![...windTexts,...earthTexts,...magicTexts,...energyTexts,...secondAndLaterTexts].includes(name)).sort(),['pixelfx-water-geyser surging-column','pixelfx-water-splash necked-jet','pixelfx-water-water-jet frayed-stream','pixelfx-water-wave-crash hollow-wave','pixelfx-water-wave-crash hollow-wave-torn-foam','pixelfx-water-wave-crash torn-foam']);
});

test('the lists offer those that were approved and no other, each belongs to its own layer alone, and nothing has it unasked',()=>{
  const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version)).sort();
  for(const name of five){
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
  // Both of the wave are for the complete effect, which holds one version. That one was approved, and
  // the foam by itself was not.
  assert.deepEqual([holders(editionsFor,'hollow-wave-torn-foam'),holders(draftsFor,'hollow-wave-torn-foam')],[['pixelfx-water-wave-crash'],[]]);
  assert.deepEqual([standing('hollow-wave-torn-foam'),effects.both.confirmed,standing('torn-foam')],['whole','whole',false]);
  // The redraws that were approved since are for one complete effect each, and a new one starts with it.
  const redrawn={geyser:'mist-crown',splash:'ripple-crown',waterfall:'cascading-foam',whirlpool:'inward-spiral',fountain:'falling-beads','water-orb':'clear-current',bubbles:'surfacing-bubbles',drip:'crowned-drop','rain-splash':'rain-crowns',ripples:'second-ripple'};
  const later=Object.entries(redrawn).map(([key,version])=>['pixelfx-water-'+key,version]),mine=[...five.map(name=>effects[name].edition),'hollow-wave-torn-foam',...later.map(([,version])=>version)];
  assert.deepEqual(remakeTexts.filter(row=>row.startsWith('pixelfx-water-')).sort(),later.map(row=>row.join(' ')).sort());
  for(const [id,version] of later)assert.deepEqual([holders(editionsFor,version),holders(draftsFor,version)],[[id],[]],version);
  // Every water effect and every layer of one has these and no other, and none stands in a list twice.
  const starts={'pixelfx-water-wave-crash':'hollow-wave-torn-foam'};
  for(const id of new Set([...ids.filter(id=>/^(water\/|pixelfx-water-)/.test(id)),...materialCatalog.filter(p=>p.source.startsWith('water/')).map(partEffectId)])){
    const own=five.filter(name=>[layerId(name),...Object.values(effects[name].kinds)].includes(id)).map(name=>effects[name].edition),open=own.filter(version=>standing(version)===true);
    const listed=[...open,...id==='pixelfx-water-wave-crash'?['hollow-wave-torn-foam']:[],...later.filter(([whole])=>whole===id).map(([,version])=>version)];
    assert.deepEqual([editionsFor,draftsFor].map(find=>find(id).map(e=>e.id)),[listed,own.filter(version=>!open.includes(version))],id);
    assert.equal(defaultEdition(id),starts[id]??listed[0],id);
  }
  let refused=0;
  const doc=waterDocument('wave','smoke',17,'original');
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
    const {seeds,shown,length}=effects[name],seed=seeds[k%4],{recipe,scenario}=compileGuidedDocument(waterDocument(name,kind,seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=waterDrawing(name,kind,seed,form);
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

// Cell by cell, where a layer puts something and what: the foam lies behind the drops, so not all of
// a change in the layer is one in the whole, but no change in the whole is without one in the layer.
const bare=(name,seed,form)=>{
  const {layers,...all}=waterBundle(name,seed,form),player=createBundlePlayer({...all,layers:layers.filter(l=>l.id===layerId(name)).map(({quality,...layer})=>layer)});
  return n=>{const f=player.render(n);return {...copy(f),at:(x,y)=>x>=f.ox&&y>=f.oy&&x<f.ox+f.w&&y<f.oy+f.h?f.color[(y-f.oy)*f.w+x-f.ox]:0};};
};
// The wave fades in and out, and at both its sides. What fades is thinned out by a pattern of the
// canvas, four cells wide, which starts elsewhere for a layer than for the complete effect. Such a
// cell of the whole has a change of the layer not further off than that, or lies in the thin part.
const near=(a,b,x,y)=>{for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(a.at(x+i,y+j)!==b.at(x+i,y+j))return true;return false;};
const thin=(f,i)=>[-3,-2,-1,1,2,3].some(k=>!f.color[i+k]);
// The layer of the stream holds the drops at the nozzle as well. The complete effect draws them in
// turns with other layers, so where the layer has a drop on top the whole may have the stream.
const allowed={body:(a,b,p,q,x,y,i)=>near(a,b,x,y)||thin(p,i)||thin(q,i),pixels:(a,b,p,q,x,y)=>a.at(x,y)>>>0>0};
test('only the layer changes and no light, and it is there on the frames of the original and on no other',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,4)){
    const {length,spans:[[from,to]]}=effects[name],layers=two.map(form=>waterDrawing(name,'smoke',seed,form)),whole=two.map(form=>waterDrawing(name,'whole',seed,form)),plain=two.map(form=>bare(name,seed,form));
    let changed=0,there=0,all=0,under=0;
    for(let n=0;n<length;n++){
      const [a,b]=layers.map(d=>copy(d.read(n))),[p,q]=whole.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.light,b.light)+differ(p.light,q.light),0,said);
      assert.equal(some(a),some(b),said);
      if(!some(a)){assert.equal(differ(p.color,q.color),0,said);continue;}
      assert.ok(n>=from&&n<=to,said);
      there++;changed+=differ(a.color,b.color)>0;
      const [old,made]=plain.map(read=>read(n));
      for(let i=0;i<p.color.length;i++)if(p.color[i]!==q.color[i]){
        const x=i%p.w-whole[0].x,y=Math.floor(i/p.w)-whole[0].y;
        if(old.at(x,y)===made.at(x,y)){assert.ok(allowed[effects[name].layer]?.(old,made,p,q,x,y,i),said+' '+[x,y]);under++;}
        all++;
      }
    }
    assert.ok(there>=13&&changed===there&&all>800&&under<all*.005,[name,seed,changed,there,all,under].join(' '));
  }
});

// The complete effect draws some layers in turns, so some cells have other colours there than in a
// bundle of its layers, in the original already. A new drawing may lie on such a cell or beside it.
test('a complete effect with a version, or with two, draws the same as its layers, wherever it does in the original',()=>{
  for(const name of names){
    const {seeds,length}=effects[name],[was,now]=two.map(form=>{
      const sum=createBundlePlayer(waterBundle(name,seeds[0],form)),whole=waterDrawing(name,'whole',seeds[0],form);
      let colour=0,light=0;
      for(let n=0;n<length;n++){
        const f=whole.read(n),b=sum.render(n);
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          const u=x+b.ox+whole.x,v=y+b.oy+whole.y;
          if(u<0||v<0||u>=f.w||v>=f.h)continue;
          colour+=f.color[v*f.w+u]!==b.color[y*b.w+x];light+=(f.light[v*f.w+u]^b.light[y*b.w+x])<<8!==0;
        }
      }
      return {colour,light};
    });
    assert.ok(!was.light&&!now.light&&now.colour<=was.colour+20,[name,JSON.stringify([was,now])].join(' '));
  }
});

test('open, save, go back and export: the sheet and its pivot are those of the original',()=>{
  for(const name of names)for(const kind of ['smoke','whole']){
    const {edition,kinds,whole,seeds:[seed]}=effects[name],doc=waterDocument(name,kind,seed,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc)),mine=kind==='whole'&&whole?.candidate||edition,said=name+' '+kind;
    assert.deepEqual(again,doc);
    const at=doc.cues.findIndex(cue=>cue.options.edition===mine),back=structuredClone(doc);
    assert.ok(at===0&&doc.cues.length===1&&kinds[kind],said);
    setEdition(back.cues[at].options,kind==='whole'?whole?.original:undefined);
    assert.deepEqual(back.cues,waterDocument(name,kind,seed,'original').cues,said);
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
  const all=names.flatMap(name=>[['whole','original'],['smoke','original'],['whole','candidate'],['smoke','candidate']].map(([kind,form])=>[waterFile(name,kind,17,form),JSON.stringify(waterDocument(name,kind,17,form).cues.map(({id,...cue})=>cue))])),held=new Map();
  for(const [file,cues] of all){assert.ok(!held.has(file)||held.get(file)===cues,file);held.set(file,cues);}
  assert.ok(held.size>=all.length-2,[held.size,all.length].join(' '));
});

test('two versions of one effect are put in and taken out by themselves, and neither changes what the other draws',()=>{
  for(const name of ['both']){
    const {source,layer,edition,beside:[other]}=effects[name],own=source+'#'+layer,near=source+'#'+other.layer,seed=17,made={};
    for(const form of ['none','own','near','both']){
      const doc=layersDocument(name,seed,'original'),wanted={[own]:['own','both'].includes(form)?edition:undefined,[near]:['near','both'].includes(form)?other.edition:undefined};
      for(const cue of doc.cues){const p=materialCatalog.find(p=>partEffectId(p)===cue.effect);setEdition(cue.options,wanted[p.id]);}
      const again=parseGuidedDocument(serializeGuidedDocument(doc));
      made[form]=Object.fromEntries(compileGuidedDocument(again).recipe.assets.map(({project},i)=>[materialCatalog.find(p=>partEffectId(p)===doc.cues[i].effect).id,drawn(project)]));
    }
    const {none,both}=made;
    assert.deepEqual([made.own[own],made.near[near],made.own[near],made.near[own]],[both[own],both[near],none[near],none[own]],name);
    assert.ok(both[own]!==none[own]&&both[near]!==none[near],name);
    for(const id of Object.keys(none))if(id!==own&&id!==near)assert.equal(new Set(Object.values(made).map(m=>m[id])).size,1,name+' '+id);
    // Played from one run of the source they are the same as well.
    const play=versions=>{
      const player=createBundlePlayer({...newBundle(),timing:'original',options:{seed},layers:materialCatalog.filter(p=>p.source===source).map(p=>{const l=newMaterialLayer(p.id);setEdition(l,versions[p.id]);return l;})});
      return Array.from({length:player.frames},(_,n)=>copy(player.render(n)));
    },[a,b,c,d]=[{},{[own]:edition},{[near]:other.edition},{[own]:edition,[near]:other.edition}].map(play);
    let changed=0;
    a.forEach((f,n)=>{
      for(let i=0;i<f.color.length;i++){
        assert.ok(f.light[i]===d[n].light[i]);
        // Where only one of the two changes a cell, both together change it in the same way.
        const x=b[n].color[i]!==f.color[i],y=c[n].color[i]!==f.color[i];
        if(x&&!y)assert.ok(d[n].color[i]===b[n].color[i]||c[n].color[i]>>>24,[name,'F'+n,i].join(' '));
        if(y&&!x)assert.ok(d[n].color[i]===c[n].color[i]||b[n].color[i]>>>24,[name,'F'+n,i].join(' '));
        changed+=x||y;
      }
    });
    assert.ok(changed>1000,name);
  }
});

test('the preview of the layer and the window of the page have room for all of it',()=>{
  for(const name of five){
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
    const {width,left,top,below,low}=views[name][1];
    for(const seed of seeds)for(const kind of ['smoke','whole'])for(const form of forms){
      const window=[left,top,width-left,kind==='smoke'?Math.min(low,below):below],d=waterDrawing(name,kind,seed,form);
      for(const n of shown)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,form,reach(d,d.read(n)),'|',window].join(' '));
    }
  }
  assert.deepEqual(Object.keys(views).sort(),[...names].sort());
});

test('frames may come in any order, a second round is the first one, and the stream goes round without a seam',()=>{
  for(const name of five){
    const {shown,length,seeds:[seed]}=effects[name],player=createBundlePlayer(waterBundle(name,seed,'candidate')),were=shown.map(n=>copy(player.render(n)));
    for(const i of [...shown.keys()].reverse().concat(0,3,1,2,2)){
      const f=player.render(shown[i]);
      assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,name+' F'+shown[i]);
    }
    assert.equal(player.frames,length);
  }
  for(const name of ['stream'])for(const seed of effects[name].seeds)for(const kind of ['smoke','whole']){
    const [was,now]=two.map(form=>{
      const d=waterDrawing(name,kind,seed,form),all=Array.from({length:30},(_,n)=>copy(d.read(n))),step=all.map((f,n)=>differ(f.color,all[(n+1)%30].color));
      return {seam:step[29],most:Math.max(...step.slice(0,29))};
    });
    // From the last frame to the first it moves no more than from any other to the next.
    assert.ok(now.seam<=now.most*1.1&&was.seam<=was.most*1.1,[name,seed,kind,JSON.stringify([was,now])].join(' '));
  }
  // The stream is the same at the end of the loop as at its start, wherever in it that is.
  const draw=createFrayedStream(tileNoise),ramp=Array.from({length:9},(_,i)=>i),at=ph=>{const cells=[];draw({px:(...c)=>cells.push(c.join())},ramp,ph,120,5);return cells;};
  for(const ph of [0,.25,.6])assert.deepEqual(at(ph+1),at(ph));
  assert.ok(at(0).length>600&&at(0).join()!==at(.25).join());
});

test('all five are painted in the colours that are chosen',()=>{
  const red=['#2a0608','#5c0f12','#a11d1a','#d63a24','#f2683a','#ff9a5c','#ffc894','#ffe9cf','#ffffff'];
  for(const name of five){
    const cue=createGuidedCue(effects[name].kinds.smoke),{length,shown}=effects[name];
    cue.duration=length/30;
    Object.assign(cue.options,{seed:17,timing:'original',edition:effects[name].edition,palette:red});
    const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
    let cells=0,blue=0;
    for(const n of shown.filter(n=>n>=effects[name].spans[0][0]))for(const v of renderProject(project,n/30,{compiled,planesOnly:true}).frame.color)if(v>>>24>100){cells++;blue+=(v>>>16&255)>(v&255);}
    assert.ok(cells>40&&!blue,[name,cells,blue].join(' '));
  }
});

test('the packaged text fits a composition, holds each drawing once and only its own, and refuses a changed original',()=>{
  const drawings={'water/wave-crash#body':createHollowWave,'water/wave-crash#billow':createTornFoam,'water/geyser#column':createSurgingColumn,'water/splash#jet':createNeckedJet,'water/water-jet#pixels':createFrayedStream};
  assert.deepEqual(Object.keys(waterCalls).sort(),five.map(layerId).sort());
  const made=[...five.map(name=>[effects[name].edition,[layerId(name)]]),['hollow-wave-torn-foam',[layerId('wave'),layerId('foam')]]];
  for(const [edition,own] of made){
    const id='pixelfx-'+own[0].split('#')[0].replace('/','-'),{source}=upstreamBundles.find(b=>b.id===id),packaged=editionSource(id,source,edition);
    assert.ok(Buffer.byteLength(packaged)<=COMPOSITION_LIMITS.childSourceBytes,edition+' '+Buffer.byteLength(packaged));
    for(const [part,draw] of Object.entries(drawings))assert.equal(packaged.split(String(draw)).length-1,own.includes(part)?1:0,edition+' '+part);
    for(const part of own)for(const [from] of waterCalls[part][2]){
      assert.equal(source.split('\n').filter(line=>line===from).length,1,part);
      assert.throws(()=>editionSource(id,source.replace(from,'void 0;'),edition),/달라졌습니다/);
    }
  }
});

test('nothing in the drawings knows a certain seed or the number of a frame, and nothing of them is random',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/water-forms.js',import.meta.url),'utf8'),body=text.slice(text.indexOf('export function'),text.indexOf('const before=')).replace(/\/\/.*/g,'');
  assert.ok(body.length>9000&&!/Math\.random|random\(|Date\.|\bseeds?\b|\bframe\b|\brng\b|\.next\(/.test(body));
  // Nor do the lines that call them, so the order of the original's numbers stays.
  assert.ok(!/next\(|rng|random/.test(JSON.stringify(Object.values(waterCalls).map(([,,lines])=>lines.map(([from,to])=>to.replace(from.trimStart(),''))))));
});

test('the picture without the layer is offered as no file, and the page says why',()=>{
  const page=readFileSync(new URL('../tools/water-batch-1/compare.js',import.meta.url),'utf8'),review=readFileSync(new URL('../tools/water-batch-1/review.js',import.meta.url),'utf8');
  assert.ok(!/extra\b.*hidden|'hidden','전체/.test(page)&&page.includes('같은 그림이 되는 파일이 없고')&&!review.includes('hidden'));
  // It is the complete effect in every cell that the layer does not touch, and nothing is there before it comes.
  for(const name of five){
    const {seeds:[seed],shown}=effects[name],[plain,hidden]=['original','hidden'].map(form=>waterDrawing(name,'whole',seed,form)),layer=bare(name,seed,'original');
    let gone=0;
    for(const n of shown){
      const a=copy(plain.read(n)),b=copy(hidden.read(n)),own=layer(n);
      for(let i=0;i<a.color.length;i++)if(a.color[i]!==b.color[i]){gone++;assert.ok(own.at(i%a.w-plain.x,Math.floor(i/a.w)-plain.y),[name,'F'+n,i].join(' '));}
    }
    assert.ok(gone>200,name+' '+gone);
  }
});

test('a cell counts as told from 48 of 255 on, and that is what the page and the record say',()=>{
  const cell=(r,g,b)=>({w:1,h:1,color:new Uint32Array([(255<<24|b<<16|g<<8|r)>>>0]),light:new Uint32Array(1)}),under=cell(100,100,100);
  for(const [colour,counts] of [[[147,100,100],0],[[148,100,100],1],[[100,52,100],1],[[100,100,53],0],[[147,147,147],0]])assert.equal(seen(cell(...colour),'dark',under),counts,colour.join());
  for(const path of ['../tools/water-batch-1/compare.html','../docs/design-system/WATER-BATCH-1.md']){
    const text=readFileSync(new URL(path,import.meta.url),'utf8');
    assert.ok(text.includes('48 이상 다른 칸')&&!text.includes('48 넘게'),path);
  }
});
