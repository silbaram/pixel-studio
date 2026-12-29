// The second drawings of the splinters of the ice spikes and of the snow of the blizzard, beside
// the originals and the first ones. The second ones are confirmed, and the first ones are in no
// list: tests/ice-second-approved.test.mjs holds how they were approved. The originals and the first
// drawings stay what they were, only this one layer of each effect changes, and no splinter is
// cut off at the end of the picture any more. While a version is chosen that takes the place of
// the correction of a layer, the button of its strength is off and its number is kept.
// tests/ice-second-look.test.mjs measures the drawings.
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
import {getMaterial,materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionRoom,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {createHeapedChips,createIceChips,createSnowClumps,createSnowMist,heapLook,iceCalls,iceLooks} from '../src/effects/material-parts/ice-chips.js';
import {besideVersion,heldQuality,qualityDescription,setQuality} from '../src/effects/material-parts/quality.js';
import {partRenderBounds} from '../src/effects/material-parts/render-bounds.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {effects as first} from '../tools/ice-batch-1/drawings.js';
import * as earlierReview from '../tools/ice-batch-1/review.js';
import {backs,called,effects,forms,iceBundle,iceDrawing,layerId,outside,picture,reach} from '../tools/ice-second/drawings.js';
import {iceDocument,iceFile} from '../tools/ice-second/review.js';
import {views} from '../tools/ice-second/views.js';
import {airTexts,earthTexts,energyTexts,magicTexts,secondAndLaterTexts,waterTexts,windTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/ice-second-before.json',import.meta.url))),names=Object.keys(effects),mine=names.map(name=>effects[name].edition);
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()}),differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24),toned=strength=>({version:'enhanced-v2',strength});
function print(w,h,frames){
  const all=createHash('sha256');
  for(const f of frames)all.update(bytes(f.color)).update(bytes(f.light));
  return [w,h,all.digest('hex').slice(0,24)].join(' ');
}
function drawn(project){
  const compiled=compileProject(project);
  return print(project.width,project.height,function*(){for(let n=0;n<project.duration*project.fps;n++)yield renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;}());
}
const nameless=doc=>{const {id,...rest}=JSON.parse(serializeGuidedDocument(doc));return rest;};

test('the originals and the first drawings are what they were: pictures, bundles, saved files with their names, and every packaged text',()=>{
  for(const [name,expected] of Object.entries(before.prints)){
    const [id,seed,version,strength]=name.split(' '),cue=createGuidedCue(id);
    cue.options.seed=Number(seed);
    if(version!=='-')setEdition(cue.options,version);
    if(strength)setQuality(cue.options,toned(Number(strength)));
    assert.equal(drawn(createCatalogCueProject(cue,5)),expected,name);
  }
  for(const [key,expected] of Object.entries(before.bundles)){
    const [name,seed,timing,form]=key.split(' '),p=createBundlePlayer({...iceBundle(name,Number(seed),form==='candidate'?'first':form),timing});
    assert.equal(p.frames+' '+print(p.view.w,p.view.h,function*(){for(let n=0;n<p.frames;n++)yield p.render(n);}()),expected,key);
  }
  for(const [key,{file,saved,drawn:expected}] of Object.entries(before.files)){
    const [name,kind,form]=key.split('/'),doc=parseGuidedDocument(JSON.stringify(saved)),{id,...kept}=saved;
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,key);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project)),expected,key);
    // The page of the first drawing gives the same file under the same name, and this page gives that one for it.
    assert.deepEqual([nameless(earlierReview.iceDocument(name,kind,17,form)),earlierReview.iceFile(name,kind,17,form)],[kept,file],key);
    if(form==='candidate')assert.deepEqual([nameless(iceDocument(name,kind,17,'first')),iceFile(name,kind,17,'first')],[kept,file],key);
  }
  assert.deepEqual([before.prints,before.bundles,before.files,before.texts].map(o=>Object.keys(o).length),[25,8,8,108]);
  const texts=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));
  assert.deepEqual(Object.fromEntries(texts.filter(([name])=>Object.hasOwn(before.texts,name))),before.texts);
  assert.deepEqual(texts.map(([name])=>name).filter(name=>!Object.hasOwn(before.texts,name)).sort(),[...names.map(name=>effects[name].kinds.whole+' '+effects[name].edition),...airTexts,...waterTexts,...windTexts,...earthTexts,...magicTexts,...energyTexts,...secondAndLaterTexts].sort());
});

test('the lists offer the second drawing and not the first, each in its own three places alone, and everything else refuses it',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
  for(const name of names){
    const {edition,title,kinds,earlier,confirmed}=effects[name],places=[layerId(name),...Object.values(kinds)].sort();
    // The two pages say what the lists do.
    assert.ok(confirmed&&!first[name].confirmed);
    assert.deepEqual([earlier.edition,earlier.title],[first[name].edition,first[name].title]);
    for(const [version,there,other] of [[edition,editionsFor,draftsFor],[earlier.edition,draftsFor,editionsFor]]){
      assert.deepEqual(ids.filter(id=>there(id).some(e=>e.id===version)).sort(),places,version);
      assert.deepEqual(ids.filter(id=>other(id).some(e=>e.id===version)),[],version);
    }
    for(const id of places){
      // The bands of the blizzard have a drawing under review since: tests/wind-batch-1.test.mjs.
      assert.deepEqual([editionsFor(id),draftsFor(id)].map(list=>list.filter(e=>!windTexts.includes(id+' '+e.id)).map(e=>[e.id,e.label])),[[[edition,title]],[[earlier.edition,earlier.title+' · 검토 중']]],id);
      const [was,now]=[draftsFor,editionsFor].map(find=>find(id)[0].hint);
      assert.ok(now&&now!==was&&!/검토|선택판|추천|확정|보완/.test(now),id);
      assert.ok(!('edition' in (id.includes('#')?newMaterialLayer(id):createGuidedCue(id).options)),id);
    }
  }
  // The frozen body, the shattered block and the icicle have no other drawing than they had.
  for(const name of ['freeze','shatter','icicle']){
    const {source,layer,edition}=first[name],id=source+'#'+layer;
    assert.deepEqual([...editionsFor(id),...draftsFor(id)].map(e=>e.id),[edition],name);
  }
  let refused=0;
  const doc=iceDocument('spikes','smoke',17,'original');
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
  assert.ok(refused>1000,String(refused));
  assert.deepEqual(forms.map(form=>called[form]),['원본','1차','보완판']);
});

test('the page shows what the editor shows for the same file, cell by cell: three versions, alone and in the whole effect, before both backgrounds',()=>{
  names.forEach((name,i)=>forms.forEach((form,k)=>{for(const kind of ['smoke','whole']){
    const {seeds,shown,length}=effects[name],seed=seeds[k+i],{recipe,scenario}=compileGuidedDocument(iceDocument(name,kind,seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=iceDrawing(name,kind,seed,form);
    for(const n of [...shown,...kind==='whole'?[0,length-4]:[]])for(const back of Object.keys(backs)){
      const seen=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]}),f=drawing.read(n);
      const [a,b]=[seen.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
      let differs=0;
      for(let v=0;v<seen.height;v++)for(let u=0;u<seen.width;u++){
        const i=u-x+drawing.x,j=v-y+drawing.y;
        differs+=a[v*seen.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);
      }
      assert.equal(differs,0,[name,kind,form,seed,'F'+n,back].join(' '));
    }
  }}));
});

// The layer by itself without the correction of the original, which the complete effect has not.
const bare=(name,seed,form)=>{
  const {layers,...all}=iceBundle(name,seed,form),player=createBundlePlayer({...all,layers:layers.filter(l=>l.id===layerId(name)).map(({quality,...layer})=>layer)});
  return n=>{const f=player.render(n);return {...copy(f),at:(x,y)=>x>=f.ox&&y>=f.oy&&x<f.ox+f.w&&y<f.oy+f.h?f.color[(y-f.oy)*f.w+x-f.ox]:0};};
};
const close=(frames,x,y)=>{
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(frames.some(f=>f.at(x+i,y+j)))return true;
  return false;
};
test('only the layer changes and no light, and the frames before the spikes splinter are the same',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,4)){
    const {length,spans:[[from,to]]}=effects[name],two=['original','candidate'],layers=two.map(form=>iceDrawing(name,'smoke',seed,form)),whole=two.map(form=>iceDrawing(name,'whole',seed,form)),plain=two.map(form=>bare(name,seed,form));
    let exact=0,all=0;
    for(let n=0;n<length;n++){
      const [a,b]=layers.map(d=>copy(d.read(n))),[p,q]=whole.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.light,b.light)+differ(p.light,q.light),0,said);
      if(n<from||n>to){assert.equal(differ(a.color,b.color)+differ(p.color,q.color),0,said);continue;}
      const [old,made]=plain.map(read=>read(n));
      for(let i=0;i<p.color.length;i++)if(p.color[i]!==q.color[i]){
        const x=i%p.w-whole[0].x,y=Math.floor(i/p.w)-whole[0].y;
        if(old.at(x,y)===made.at(x,y)&&!close([old,made],x,y))assert.fail(said+' '+[x,y]);
        exact+=old.at(x,y)!==made.at(x,y);all++;
      }
    }
    assert.ok(all>2000&&exact>all*.98,[name,seed,exact,all].join(' '));
  }
});

// A painter that only knows cells, with the numbers of the ramp for its colours.
const ramp=Array.from({length:9},(_,i)=>i),SHARD=1;
function chip(draw,bit){
  const cells=new Map(),handed=[],list=[Object.freeze({kind:SHARD,x:100.4,y:-40.6,s:2,a:0,life:.8,max:1.2,rest:false,...bit})];
  assert.equal(draw({px:(x,y,c)=>cells.set(Math.floor(x)+','+Math.floor(y),c)},{list,draw(){handed.push(this.list);}},ramp),true);
  return {cells:[...cells].map(([at,c])=>[...at.split(',').map(Number),c]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]),handed};
}
const one=createIceChips(SHARD,iceLooks['ice/ice-spikes']),two=createHeapedChips(SHARD,heapLook),turns=Array.from({length:32},(_,i)=>i*Math.PI/8+.05);
test('in the air a splinter is the one of the first drawing, cell by cell, and what is no splinter is left to the original',()=>{
  let drawnCells=0;
  for(const s of [1,1.6,2.2,3])for(const a of turns)for(const life of [1.199,1.16,.8,.3,.15,.09,.02]){
    const [was,now]=[one,two].map(draw=>chip(draw,{s,a,life}).cells);
    assert.deepEqual(now,was,[s,a,life].join(' '));
    drawnCells+=now.length;
  }
  assert.ok(drawnCells>2000);
  const {cells,handed}=chip(two,{kind:2});
  assert.ok(!cells.length&&handed.length===1&&handed[0].length===1);
});

test('at the end of the picture a splinter is whole while the original still shows some of it, and gone when it has left',()=>{
  const [left,top,right]=heapLook.edge,{size:[w,h],origin:[x,y]}=partRenderBounds(getMaterial('ice/ice-spikes#bits-draw'));
  // The numbers in the drawing are those of the picture. They are written out, as a packaged text knows no canvas.
  assert.deepEqual([left,top,right],[-x,-y,w-x-1]);
  assert.deepEqual([w,h,x,y],[264,112,24,96]);
  let whole=0,gone=0;
  for(const rest of [false,true])for(const s of [1,1.6,2.2,3])for(const a of turns)for(let d=-6;d<=6;d+=.5)for(const [at,...place] of [['right',right+.5+d,-.4],['left',left+.5+d,-.4],['top',100.4,top+.5+d]]){
    if(rest&&at==='top')continue;
    const [bx,by]=place,{cells}=chip(two,{s,a,x:bx,y:by,rest}),ax=Math.abs(Math.cos(a))*s/2,ay=Math.abs(Math.sin(a))*s/2,said=[at,d,s,a.toFixed(2),rest].join(' ');
    // The original draws a line of this length, from one end to the other.
    const shown=Math.floor(bx-ax)<=right&&Math.floor(bx+ax)>=left&&Math.floor(by+ay)>=top;
    assert.equal(cells.length>0,shown,said);
    assert.ok(cells.every(([u,v])=>u>=left&&u<=right&&v>=top&&v<0),said+' '+JSON.stringify(cells));
    // It is as large as anywhere else.
    if(shown){whole++;assert.equal(cells.length,chip(two,{s,a,rest,y:rest?-.4:by}).cells.length,said);}else gone++;
  }
  assert.ok(whole>1000&&gone>500,[whole,gone].join(' '));
});

test('on a larger canvas nothing of a splinter lies beyond the picture on any frame, where the first drawing lost up to eight cells more than the original',()=>{
  // The review counted these: 6 cells of the original and 20 of the first drawing.
  const count=lists=>lists.reduce((n,l)=>n+l.length,0),of=(seed,form)=>outside('spikes',seed,form);
  assert.deepEqual(forms.map(form=>count(of(11,form))),[6,20,0]);
  assert.deepEqual(forms.map(form=>of(11,form)[32].length),[1,3,0]);
  assert.deepEqual(forms.map(form=>count(of(8069,form))),[1,1,0]);
  const sum=[0,0,0];
  for(const seed of [947,15,22,27,...Array.from({length:12},(_,i)=>i+301),428,222,1322,65535,999999])forms.forEach((form,k)=>{
    const lost=count(of(seed,form));
    sum[k]+=lost;
    if(k===2)assert.equal(lost,0,'s'+seed);
  });
  assert.ok(sum[0]>20&&sum[1]>sum[0],sum.join());
  // The snow stays inside in all three.
  for(const seed of [17,53,8069,44])for(const form of forms)assert.equal(count(outside('blizzard',seed,form)),0,[seed,form].join(' '));
});

test('the picture, the place of the effect in it, the sheet and its pivot are those of the original, and the way back leads there',()=>{
  for(const name of names)for(const kind of ['smoke','whole'])for(const seed of [effects[name].seeds[0],11]){
    const {edition}=effects[name],doc=iceDocument(name,kind,seed,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc)),back=structuredClone(doc),said=[name,kind,seed].join(' ');
    assert.deepEqual(again,doc);
    assert.deepEqual(doc.cues.map(cue=>cue.options.edition),[edition],said);
    setEdition(back.cues[0].options,undefined);
    assert.deepEqual(back.cues,iceDocument(name,kind,seed,'original').cues,said);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[0].project),[a,b]=[old,now].map(project=>buildAtlas(project));
    assert.deepEqual([now.width,now.height,now.fps,now.duration,now.pivot,now.provenance?.renderOffset],[old.width,old.height,old.fps,old.duration,old.pivot,old.provenance?.renderOffset]);
    assert.deepEqual([b.width,b.height,b.stats.clippedFrames,b.metadata.pivot],[a.width,a.height,a.stats.clippedFrames,a.metadata.pivot],said);
    assert.ok(b.width<=4096&&b.height<=4096&&differ(a.rgba,b.rgba)>100,said);
    // The sheet holds what the screen shows.
    const {frames}=b.metadata,compiled=compileProject(now);
    for(const n of effects[name].shown){
      const {rgba}=renderProject(now,n/now.fps,{compiled,background:null}),{x,y,w,h}=frames[n].frame;
      let differs=0;
      for(let v=0;v<h;v++)for(let u=0;u<w*4;u++)differs+=b.rgba[((y+v)*b.width+x)*4+u]!==rgba[v*w*4+u];
      assert.equal(differs,0,said+' F'+n);
    }
  }
  const all=names.flatMap(name=>forms.flatMap(form=>['whole','smoke'].map(kind=>[iceFile(name,kind,17,form),iceDocument(name,kind,17,form).name])));
  for(const k of [0,1])assert.equal(new Set(all.map(v=>v[k])).size,all.length,all.map(v=>v[k]).join('\n'));
});

test('the preview of the layer and the window of the page have room for all of it',()=>{
  for(const name of names){
    const {seeds,edition}=effects[name];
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
      const window=[left,top,width-left,kind==='smoke'?Math.min(low,below):below],d=iceDrawing(name,kind,seed,form);
      for(const n of effects[name].shown)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,form,reach(d,d.read(n)),'|',window].join(' '));
    }
  }
  assert.deepEqual(Object.keys(views),names);
});

test('frames may come in any order, and a second round is the first one',()=>{
  for(const name of names){
    const {shown,length,seeds:[seed]}=effects[name],player=createBundlePlayer(iceBundle(name,seed,'candidate')),were=shown.map(n=>copy(player.render(n)));
    for(const i of [...shown.keys()].reverse().concat(0,3,1,2,2)){
      const f=player.render(shown[i]);
      assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,name+' F'+shown[i]);
    }
    assert.equal(player.frames,length);
  }
});

test('while a version stands in for the correction of a layer its strength is off and kept, and nowhere else',()=>{
  // The cloud of the tornado and the bands of the blizzard are two more, tests/wind-batch-1.test.mjs, and
  // the six of the earth, tests/earth-batch-1.test.mjs, and four of the five of the magic, tests/magic-batch-1.test.mjs.
  // The cloud, the clods and the circle have a second drawing as well, tests/second-batch-1.test.mjs.
  const own=['ice/ice-spikes#bits-draw','nature/tornado#crown','ice/blizzard-vortex#streaks',
    'impacts/ground-slam#rock','impacts/ground-slam#line','impacts/heavy-landing#line','explosions/dirt-explosion#rock','nature/earth-spike#draw-rock','nature/quake#draw-rock',
    'arcane/spell-charge#ring-at','arcane/arcane-orb#ring','arcane/mana-burst#ring','arcane/magic-circle-cast#pixels'];
  let off=0,on=0;
  for(const p of materialCatalog){
    const plain=newMaterialLayer(p.id),versions=[...editionsFor(p.id),...draftsFor(p.id)].map(e=>e.id);
    assert.equal(heldQuality(plain),false,p.id);
    assert.equal(heldQuality({...plain,quality:toned(40)}),false,p.id);
    for(const edition of versions){
      const layer={...plain,edition,quality:toned(40)},held=heldQuality(layer);
      // It is off exactly where the number has nothing to do, whether there is one or not.
      assert.equal(held,!!qualityDescription(p.id)&&besideVersion(layer)!==layer,p.id+' '+edition);
      assert.equal(heldQuality({...plain,edition,quality:undefined}),held,p.id+' '+edition);
      assert.equal(held,own.includes(p.id),p.id+' '+edition);
      held?off++:on+=!!qualityDescription(p.id);
    }
  }
  // Both drawings of the splinters hold it, both of the cloud, of the clods and of the circle, and the ones of the bands, of the earth and of the magic. The corrections of other layers with a version go on.
  assert.deepEqual([off,on],[17,3]);
  // The number is saved with the version, draws nothing meanwhile, and is there again with the original.
  const cue=(version,strength)=>{const made=createGuidedCue('extracted-ice-spikes-bits-draw');made.options.seed=3;setEdition(made.options,version);if(strength)setQuality(made.options,toned(strength));return made;};
  for(const version of [effects.spikes.earlier.edition,effects.spikes.edition]){
    assert.equal(drawn(createCatalogCueProject(cue(version,40),5)),drawn(createCatalogCueProject(cue(version),5)));
    const doc=iceDocument('spikes','smoke',3,'original');
    doc.cues=[cue(version,40)];
    const again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual([again.cues[0].options.edition,again.cues[0].options.quality],[version,toned(40)]);
    setEdition(again.cues[0].options,undefined);
    assert.deepEqual(again.cues[0].options.quality,toned(40));
    assert.equal(drawn(createCatalogCueProject(again.cues[0],5)),before.prints['extracted-ice-spikes-bits-draw 3 - 40']);
  }
});

test('the packaged text fits a composition, holds the drawing once and only its own, and refuses a changed original',()=>{
  for(const [name,made,other] of [['spikes',createHeapedChips,createIceChips],['blizzard',createSnowMist,createSnowClumps]]){
    const {source,edition,kinds:{whole}}=effects[name],{source:text}=upstreamBundles.find(b=>b.id===whole),packaged=editionSource(whole,text,edition),[key,,calls]=iceCalls[source];
    assert.equal(key,effects[name].layer);
    assert.ok(Buffer.byteLength(packaged)<=COMPOSITION_LIMITS.childSourceBytes,name);
    assert.ok(packaged.includes(String(made))&&!packaged.includes(String(other)),name);
    assert.equal(packaged.split('const restArcs=').length,2,name);
    assert.equal(packaged.split('restArcs(').length-1,calls.filter(([,to])=>to.includes('OFFER(')).length,name);
    for(const [from] of calls)assert.throws(()=>editionSource(whole,text.replace(from,'void 0;'),edition),/달라졌습니다/);
  }
  // Both drawings of the snow are asked on the same lines, and the number each clump gets for
  // itself is the last one taken for it.
  assert.equal(JSON.stringify(iceCalls['ice/blizzard-vortex']).split('r.next()').length-1,2);
  const text=readFileSync(new URL('../src/effects/material-parts/ice-chips.js',import.meta.url),'utf8'),body=text.slice(text.indexOf('export function createHeapedChips'),text.indexOf('const before=')).replace(/\/\/.*/g,'');
  assert.ok(body.length>4000&&!/Math\.random|random\(|Date\.|\bseed\b|\bframe\b|\brng\b|\.next\(/.test(body));
});
