// The second five of the ice: the wake and the vapour of the ice lance, the large flakes of the
// snowflake burst, the edges of the shattered block and the vapour around the frozen body. Four
// have a new drawing. Three of them were approved since, which tests/picks-approved.test.mjs holds,
// the edges are still under review and in no list, and the flakes keep their original. The whole burst
// was redrawn since, which tests/remakes-approved.test.mjs holds, and that has no layer of its own.
// Nothing that was there before changes, each new drawing changes its own layer and no light, and
// each can be put in and taken out by itself, beside what is confirmed too.
// tests/ice-batch-2-look.test.mjs measures the drawings.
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
import {airCalls,createBlockPieces,createLanceMist,createLanceWake} from '../src/effects/material-parts/ice-air.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {picks,waterTexts,windTexts,earthTexts,energyTexts,magicTexts,remakeTexts,secondAndLaterTexts} from './fire-drafts.mjs';
import {around,backs,called,effects,forms,iceBundle,iceDrawing,layerId,layersDocument,picture,reach,seen,told} from '../tools/ice-batch-2/drawings.js';
import {hiddenAsShown,hiddenFile,iceDocument,iceFile} from '../tools/ice-batch-2/review.js';
import {views} from '../tools/ice-batch-2/views.js';

const before=JSON.parse(readFileSync(new URL('fixtures/ice-batch-2-before.json',import.meta.url)));
const names=Object.keys(effects),five=names.filter(name=>!effects[name].together),drafts=five.filter(name=>!effects[name].kept),beside=names.filter(name=>effects[name].together);
const two=['original','candidate'],copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()}),differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0),some=f=>f.color.some(Boolean);
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
function drawn(project,step=3){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n+=step){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}

test('the four originals, the confirmed drawings beside them and every packaged text are what they were',()=>{
  for(const [name,expected] of Object.entries(before.prints)){
    const [id,seed,version]=name.split(' '),cue=createGuidedCue(id);
    cue.options.seed=Number(seed);
    if(version!=='-')setEdition(cue.options,version);
    assert.equal(drawn(createCatalogCueProject(cue,5)),expected,name);
  }
  for(const [name,expected] of Object.entries(before.bundles)){
    const [source,timing]=name.split(' '),[seed]=Object.values(effects).find(e=>e.source===source).seeds,all=createHash('sha256');
    const player=createBundlePlayer({...newBundle(),timing,options:{seed},layers:materialCatalog.filter(p=>p.source===source).map(p=>newMaterialLayer(p.id))});
    for(let n=0;n<player.frames;n++){const f=player.render(n);all.update(bytes(f.color)).update(bytes(f.light));}
    assert.equal([player.frames,JSON.stringify(player.view),all.digest('hex').slice(0,24)].join(' '),expected,name);
  }
  assert.deepEqual([before.prints,before.bundles,before.texts].map(o=>Object.keys(o).length),[100,8,110]);
  const texts=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));
  assert.deepEqual(Object.fromEntries(texts.filter(([name])=>Object.hasOwn(before.texts,name))),before.texts);
  assert.deepEqual(texts.map(([name])=>name).filter(name=>!Object.hasOwn(before.texts,name)&&![...waterTexts,...windTexts,...earthTexts,...magicTexts,...energyTexts,...secondAndLaterTexts].includes(name)).sort(),['pixelfx-ice-ice-lance curled-chill','pixelfx-ice-ice-lance torn-wake','pixelfx-ice-ice-lance torn-wake-curled-chill','pixelfx-ice-ice-shatter cube-chips-slab-edges','pixelfx-ice-ice-shatter slab-edges']);
});

test('the lists offer the three that were approved and no other, each belongs to its own layer alone, nothing has it unasked, and the layer of the flakes has no other drawing',()=>{
  const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version)).sort();
  for(const name of drafts){
    const {edition,title,kinds,confirmed}=effects[name],places=[layerId(name),...Object.values(kinds)].sort(),picked=picks.includes(edition);
    assert.equal(!!confirmed,picked,name);
    assert.deepEqual([holders(editionsFor,edition),holders(draftsFor,edition)],picked?[places,[]]:[[],places],name);
    for(const id of places){
      const found=(picked?editionsFor:draftsFor)(id).find(e=>e.id===edition);
      assert.equal(found.label,title+(picked?'':' · 검토 중'));
      assert.ok(found.hint&&!/검토|선택판|추천|확정/.test(found.hint),id);
      assert.ok(!('edition' in (id.includes('#')?newMaterialLayer(id):createGuidedCue(id).options)),id);
    }
  }
  // Both of the lance and the edges with the confirmed chips are for the complete effects, which hold one version.
  for(const [version,id] of [['torn-wake-curled-chill','pixelfx-ice-ice-lance'],['cube-chips-slab-edges','pixelfx-ice-ice-shatter']])assert.deepEqual([holders(editionsFor,version),holders(draftsFor,version)],[[],[id]],version);
  assert.ok(!ids.includes('pixelfx-ice-freeze'));
  // What is confirmed is still offered, as the only one, or as the only two of the lance. A new layer or effect starts with it.
  for(const [id,listed] of [['ice/ice-shatter#bits-draw',['cube-chips']],['pixelfx-ice-ice-shatter',['cube-chips']],['ice/freeze#line',['cut-edges']],['pixelfx-ice-ice-lance',['torn-wake','curled-chill']],
    ...drafts.map(name=>[layerId(name),picks.includes(effects[name].edition)?[effects[name].edition]:[]])]){
    assert.deepEqual(editionsFor(id).map(e=>e.id),listed,id);
    assert.equal(defaultEdition(id),listed[0],id);
  }
  // The flakes have nothing to choose. The complete burst has the redraw that was approved since, alone, and that is in no other list.
  const {smoke,whole:burst}=effects.flake.kinds,redrawn='drifting-crystals';
  for(const id of [layerId('flake'),smoke])assert.deepEqual([...editionsFor(id),...draftsFor(id)],[],id);
  assert.deepEqual(remakeTexts.filter(row=>row.startsWith(burst+' ')),[burst+' '+redrawn]);
  assert.deepEqual([editionsFor(burst).map(e=>e.id),draftsFor(burst),holders(editionsFor,redrawn),holders(draftsFor,redrawn),defaultEdition(burst)],[[redrawn],[],[burst],[],redrawn]);
  let refused=0;
  const doc=iceDocument('wake','smoke',17,'original'),mine=[...drafts.map(name=>effects[name].edition),'torn-wake-curled-chill','cube-chips-slab-edges',redrawn];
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
  names.forEach((name,k)=>{for(const form of forms)for(const kind of ['smoke','whole']){
    if(form==='hidden'&&kind==='smoke'||form==='candidate'&&effects[name].kept)continue;
    const {seeds,shown,length,kinds}=effects[name],seed=seeds[k%4],{recipe,scenario}=compileGuidedDocument(iceDocument(name,kind,seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=iceDrawing(name,kind,seed,form),apart=form==='hidden'&&kinds.whole;
    // A file without a layer has the others one over the other. The complete effect draws some of
    // them in turns, so on a few cells another one is on top, as many as in the file with all of them.
    const all=apart&&compileGuidedDocument(layersDocument(name,seed,'original')),stacked=apart&&prepareRecipePreview(all.recipe),whole=apart&&iceDrawing(name,'whole',seed,'original');
    for(const n of [...shown.filter((_,i)=>i%3===k%3),...kind==='whole'?[0,length-1]:[]])for(const back of Object.keys(backs)){
      const count=(play,id,preview,drawn)=>{
        const seen=play(id,n/30,{...preview,pass:'composite',background:backs[back]}),f=drawn.read(n);
        const [a,b]=[seen.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
        let differs=0;
        for(let v=0;v<seen.height;v++)for(let u=0;u<seen.width;u++){
          const i=u-x+drawn.x,j=v-y+drawn.y;
          differs+=a[v*seen.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);
        }
        return differs;
      };
      const differs=count(show,scenario.id,recipe.preview,drawing),most=apart?count(stacked,all.scenario.id,all.recipe.preview,whole)*1.5+12:0;
      assert.ok(differs<=most,[name,kind,form,seed,'F'+n,back,differs,most].join(' '));
    }
  }});
});

const bare=(name,seed,form)=>{
  const {layers,...all}=iceBundle(name,seed,form),player=createBundlePlayer({...all,layers:layers.filter(l=>l.id===layerId(name)).map(({quality,...layer})=>layer)});
  return n=>{const f=player.render(n);return {...copy(f),at:(x,y)=>x>=f.ox&&y>=f.oy&&x<f.ox+f.w&&y<f.oy+f.h?f.color[(y-f.oy)*f.w+x-f.ox]:0};};
};
// Where two pieces of the block lie over each other, the layer alone has the edge of the lower one
// where the upper one has none now. In the whole that is the face of the upper one. So a cell can
// change there and not in the layer, always beside an edge. What fades is thinned out by a pattern
// of the canvas as well, which is another one for a layer than for the complete effect.
const near=(frames,x,y)=>{
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(frames.some(f=>f.at(x+i,y+j)))return true;
  return false;
};
test('only the layer changes and no light, it is there on the frames of the original and on no other, and the block before it breaks is the same',()=>{
  for(const name of [...drafts,...beside])for(const seed of effects[name].seeds.slice(0,4)){
    const {length}=effects[name],layers=two.map(form=>iceDrawing(name,'smoke',seed,form)),whole=two.map(form=>iceDrawing(name,'whole',seed,form)),plain=two.map(form=>bare(name,seed,form));
    let changed=0,there=0,all=0,under=0;
    for(let n=0;n<length;n++){
      const [a,b]=layers.map(d=>copy(d.read(n))),[p,q]=whole.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.light,b.light)+differ(p.light,q.light),0,said);
      assert.equal(some(a),some(b),said);
      if(!some(a)||effects[name].layer==='line'&&n<21){assert.equal(differ(a.color,b.color)+differ(p.color,q.color),0,said);continue;}
      there++;changed+=differ(a.color,b.color)>0;
      const [old,made]=plain.map(read=>read(n));
      for(let i=0;i<p.color.length;i++)if(p.color[i]!==q.color[i]){
        const x=i%p.w-whole[0].x,y=Math.floor(i/p.w)-whole[0].y;
        if(old.at(x,y)===made.at(x,y)){assert.ok(effects[name].layer==='line'&&near([old],x,y)&&near([made],x,y),said+' '+[x,y]);under++;}
        all++;
      }
    }
    assert.ok(there>20&&changed>=there-14&&all>800&&under<all*.02,[name,seed,changed,there,all,under].join(' '));
  }
});

// The complete effect draws some layers in turns, so some cells have other colours there than in a
// bundle of its layers, in the original already. A new drawing may lie on such a cell or beside it.
test('a complete effect with a version, or with two, draws the same as its layers, wherever it does in the original',()=>{
  for(const name of [...drafts,...beside].filter(name=>effects[name].kinds.whole)){
    const {seeds,length}=effects[name],[was,now]=two.map(form=>{
      const sum=createBundlePlayer(iceBundle(name,seeds[0],form)),whole=iceDrawing(name,'whole',seeds[0],form);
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
  for(const name of [...drafts,...beside])for(const kind of ['smoke','whole']){
    const {edition,kinds,whole,seeds:[seed]}=effects[name],doc=iceDocument(name,kind,seed,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc)),mine=kind==='whole'&&whole?.candidate||edition,said=name+' '+kind;
    assert.deepEqual(again,doc);
    const at=doc.cues.findIndex(cue=>cue.options.edition===mine),back=structuredClone(doc);
    assert.ok(at>=0&&doc.cues.length===(kind==='smoke'||kinds.whole?1:12),said);
    setEdition(back.cues[at].options,kind==='whole'?whole?.original:undefined);
    assert.deepEqual(back.cues,iceDocument(name,kind,seed,'original').cues,said);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[at].project),[a,b]=[old,now].map(project=>buildAtlas(project));
    assert.deepEqual([now.width,now.height,now.fps,now.duration,now.pivot,now.provenance?.renderOffset],[old.width,old.height,old.fps,old.duration,old.pivot,old.provenance?.renderOffset]);
    assert.deepEqual([b.width,b.height,b.stats.clippedFrames,b.metadata.pivot],[a.width,a.height,a.stats.clippedFrames,a.metadata.pivot],said);
    assert.ok(b.width<=4096&&b.height<=4096&&differ(a.rgba,b.rgba)>100,said);
    const {frames}=b.metadata,compiled=compileProject(now);
    for(const n of effects[name].shown){
      const {rgba}=renderProject(now,n/now.fps,{compiled,background:null}),{x,y,w,h}=frames[n].frame;
      let differs=0;
      for(let v=0;v<h;v++)for(let u=0;u<w*4;u++)differs+=b.rgba[((y+v)*b.width+x)*4+u]!==rgba[v*w*4+u];
      assert.equal(differs,0,said+' F'+n);
    }
  }
  // No two files have the same name and other contents, and a kept one has none of a new drawing.
  const all=names.flatMap(name=>[['whole','original'],['smoke','original'],['whole','hidden'],...effects[name].kept?[]:[['whole','candidate'],['smoke','candidate']]].map(([kind,form])=>[iceFile(name,kind,17,form),JSON.stringify(iceDocument(name,kind,17,form).cues.map(({id,...cue})=>cue))])),held=new Map();
  for(const [file,cues] of all){assert.ok(!held.has(file)||held.get(file)===cues,file);held.set(file,cues);}
  assert.ok(held.size>=all.length-2,[held.size,all.length].join(' '));
});

test('two versions of one effect are put in and taken out by themselves, and neither changes what the other draws',()=>{
  for(const name of beside){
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
    if(edition)for(const timing of ['active','original']){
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
      if(kind==='smoke'&&form==='hidden')continue;
      const window=[left,top,width-left,kind==='smoke'?Math.min(low,below):below],d=iceDrawing(name,kind,seed,form);
      for(const n of shown)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,form,reach(d,d.read(n)),'|',window].join(' '));
    }
  }
  assert.deepEqual(Object.keys(views).sort(),[...names].sort());
});

test('frames may come in any order, a second round is the first one, and the lance goes round without a seam',()=>{
  for(const name of drafts){
    const {shown,length,seeds:[seed]}=effects[name],player=createBundlePlayer(iceBundle(name,seed,'candidate')),were=shown.map(n=>copy(player.render(n)));
    for(const i of [...shown.keys()].reverse().concat(0,3,1,2,2)){
      const f=player.render(shown[i]);
      assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,name+' F'+shown[i]);
    }
    assert.equal(player.frames,length);
  }
  for(const name of ['wake','mist','lance'])for(const seed of effects[name].seeds)for(const kind of ['smoke','whole']){
    const [was,now]=two.map(form=>{
      const d=iceDrawing(name,kind,seed,form),all=Array.from({length:24},(_,n)=>copy(d.read(n))),step=all.map((f,n)=>differ(f.color,all[(n+1)%24].color));
      return {seam:step[23],most:Math.max(...step.slice(0,23))};
    });
    // From the last frame to the first it moves no more than from any other to the next.
    assert.ok(now.seam<=now.most*1.1&&was.seam<=was.most*1.1,[name,seed,kind,JSON.stringify([was,now])].join(' '));
  }
  // The wake is the same at the end of the loop as at its start, wherever in it that is.
  const strands=createLanceWake(),ramp=Array.from({length:9},(_,i)=>i),at=ph=>{
    const cells=[];
    strands({each(x0,y0,x1,y1,draw){for(let y=y0;y<=y1;y++)for(let x=Math.floor(x0);x<=x1;x++)draw(x+.5,y+.5,x,y);},blendPx:(x,y,c,a)=>cells.push([x,y,c,a.toFixed(4)].join())},ramp,40,ph);
    return cells;
  };
  for(const ph of [0,.25,.6])assert.deepEqual(at(ph+1),at(ph));
  assert.ok(at(0).length>200&&at(0).join()!==at(.25).join());
});

test('all four are painted in the colours that are chosen',()=>{
  const red=['#2a0608','#5c0f12','#a11d1a','#d63a24','#f2683a','#ff9a5c','#ffc894','#ffe9cf','#ffffff'];
  for(const name of drafts){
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
  const made={'torn-wake':[createLanceWake],'curled-chill':[createLanceMist],'torn-wake-curled-chill':[createLanceWake,createLanceMist],'slab-edges':[createBlockPieces],'cube-chips-slab-edges':[createBlockPieces]},all=[createLanceWake,createLanceMist,createBlockPieces];
  for(const [edition,own] of Object.entries(made)){
    const id='pixelfx-ice-'+(own.includes(createBlockPieces)?'ice-shatter':'ice-lance'),{source}=upstreamBundles.find(b=>b.id===id),packaged=editionSource(id,source,edition);
    assert.ok(Buffer.byteLength(packaged)<=COMPOSITION_LIMITS.childSourceBytes,edition+' '+Buffer.byteLength(packaged));
    for(const draw of all)assert.equal(packaged.split(String(draw)).length-1,own.includes(draw)?1:0,edition);
    for(const [part,[layer,,lines]] of Object.entries(airCalls))if(own.some((draw,i)=>all.indexOf(draw)===Object.keys(airCalls).indexOf(part)))for(const [from] of lines){
      assert.equal(source.split('\n').filter(line=>line===from).length,1,layer);
      assert.throws(()=>editionSource(id,source.replace(from,'void 0;'),edition),/달라졌습니다/);
    }
  }
  assert.ok(editionSource('pixelfx-ice-ice-shatter',upstreamBundles.find(b=>b.id==='pixelfx-ice-ice-shatter').source,'cube-chips-slab-edges').includes('const restArcs='));
});

test('nothing in the drawings knows a certain seed or the number of a frame, and nothing of them is random',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/ice-air.js',import.meta.url),'utf8'),body=text.slice(text.indexOf('export function'),text.indexOf('const before=')).replace(/\/\/.*/g,'');
  // `q.seed` is the number every wisp of the original has.
  assert.ok(body.length>6000&&!/Math\.random|random\(|Date\.|\bseeds?\b|\bframe\b|\brng\b|\.next\(/.test(body.replaceAll('q.seed','')));
  // A wisp of the lance gets its own number after everything the original takes for it.
  assert.equal(JSON.stringify(airCalls).split('r.next()').length-1,1);
});

test('the flakes that keep their original are shown under the same conditions, and hiding them is all their page can compare',()=>{
  const {kept,edition,title,seeds:[seed],shown}=effects.flake;
  assert.deepEqual([kept,edition,title],[true,undefined,'원본 유지']);
  assert.deepEqual(five.filter(name=>effects[name].kept),['flake']);
  const show=around('flake',seed,'original'),hidden=iceDrawing('flake','whole',seed,'hidden'),plain=iceDrawing('flake','whole',seed,'original');
  let dark=0,bright=0;
  for(const n of shown){
    const t=told(show(n)),[a,b]=[plain,hidden].map(d=>d.read(n));
    dark+=t.dark;bright+=t.bright;
    assert.ok(differ(a.color,b.color)>0&&differ(a.light,b.light)===0,'F'+n);
  }
  assert.ok(dark>8*shown.length&&bright<dark/4,[dark,bright].join(' '));
  const page=readFileSync(new URL('../tools/ice-batch-2/compare.js',import.meta.url),'utf8'),shared=readFileSync(new URL('../tools/impact-smoke/page.js',import.meta.url),'utf8');
  assert.ok(page.includes('새 그림이 없습니다.')&&shared.includes('원본 유지 · 새 그림 없음'));
});

test('the page says which files without the layer are the picture beside them, and which are the other layers for reference',()=>{
  // Written down by hand: the frozen body has no complete effect, so only its file is the picture.
  assert.deepEqual(names.filter(hiddenAsShown),['freeze','cuts']);
  for(const name of names){
    const {seeds:[seed],shown,length}=effects[name],same=hiddenAsShown(name),{recipe,scenario}=compileGuidedDocument(iceDocument(name,'whole',seed,'hidden')),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=iceDrawing(name,'whole',seed,'hidden');
    let apart=0;
    for(const n of same?Array.from({length},(_,n)=>n):shown)for(const back of Object.keys(backs)){
      const file=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]}),f=drawing.read(n),[a,b]=[file.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
      for(let v=0;v<file.height;v++)for(let u=0;u<file.width;u++){
        const i=u-x+drawing.x,j=v-y+drawing.y;
        apart+=a[v*file.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);
      }
    }
    assert.equal(apart===0,same,name+' '+apart);
    const {label,about}=hiddenFile(name);
    assert.equal(label,same?'화면과 같은':'개별 층 참고용',name);
    assert.ok(about.includes(same?'오른쪽 전체 그림과 칸마다 같습니다':'오른쪽 그림과 같지 않습니다')&&about.includes('참고용')!==same,name);
  }
  // Both the name of the button and the lines above it come from there.
  const page=readFileSync(new URL('../tools/ice-batch-2/compare.js',import.meta.url),'utf8');
  assert.ok(page.includes("' 숨김 · '+hiddenFile(name).label")&&page.includes('hiddenFile(name).about'));
});

test('a cell counts as told from 48 of 255 on, and that is what the page and the record say',()=>{
  const cell=(r,g,b)=>({w:1,h:1,color:new Uint32Array([(255<<24|b<<16|g<<8|r)>>>0]),light:new Uint32Array(1)}),under=cell(100,100,100);
  for(const [colour,counts] of [[[147,100,100],0],[[148,100,100],1],[[100,52,100],1],[[100,100,53],0],[[147,147,147],0]])assert.equal(seen(cell(...colour),'dark',under),counts,colour.join());
  for(const path of ['../tools/ice-batch-2/compare.html','../docs/design-system/ICE-BATCH-2.md']){
    const text=readFileSync(new URL(path,import.meta.url),'utf8');
    assert.ok(text.includes('48 이상 다른 칸')&&!text.includes('48 넘게'),path);
  }
});
