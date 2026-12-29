// The first bundle of ice: the pieces a frozen body bursts into, the splinters of ice spikes, of a
// shattered block and of a fallen icicle, and the snow of a blizzard. The first and the third are
// confirmed: tests/ice-approved.test.mjs holds how they were approved. No list offers the others,
// and only a file that holds one shows it. What there was before stays as it was, the confirmed
// ice of the frost nova and the frost breath among it, and each drawing is put in and taken out by
// itself. tests/ice-batch-1-look.test.mjs measures the drawings. The spikes and the blizzard have
// one more drawing each, which tests/ice-second.test.mjs looks at.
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
import {iceCalls} from '../src/effects/material-parts/ice-chips.js';
import {besideVersion,setQuality} from '../src/effects/material-parts/quality.js';
import {restCalls} from '../src/effects/material-parts/short-arcs.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {backs,edges,effects,forms,iceBundle,iceDrawing,layerId,nova,pairDocument,pairs,picture,reach} from '../tools/ice-batch-1/drawings.js';
import {iceDocument,iceFile} from '../tools/ice-batch-1/review.js';
import {views} from '../tools/ice-batch-1/views.js';
import {effects as second} from '../tools/ice-second/drawings.js';
import {earthCalls} from '../src/effects/material-parts/earth-forms.js';
import {magicCalls} from '../src/effects/material-parts/magic-forms.js';
import {airTexts,iceTexts,waterTexts,windTexts,earthTexts,energyTexts,magicTexts,secondAndLaterTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/ice-batch-1-before.json',import.meta.url)));
const names=Object.keys(effects),mine=names.map(name=>effects[name].edition),complete=names.filter(name=>effects[name].kinds.whole);
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
const differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);
const toned=strength=>strength?{version:'enhanced-v2',strength}:undefined;
function drawn(project,step=1){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n+=step){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}

test('the originals, the confirmed ice, saved work and every packaged text are what they were',()=>{
  for(const [name,expected] of Object.entries(before.prints)){
    const [id,seed,version,strength]=name.split(' '),cue=createGuidedCue(id);
    cue.options.seed=Number(seed);
    if(version!=='-')setEdition(cue.options,version);
    if(strength!==undefined)setQuality(cue.options,toned(Number(strength)));
    assert.equal(drawn(createCatalogCueProject(cue,5)),expected,name);
  }
  for(const [name,expected] of Object.entries(before.bundles)){
    const [source,timing,what]=name.split(' '),own=names.find(key=>effects[key].source===source),all=createHash('sha256');
    const layers=materialCatalog.filter(p=>p.source===source&&(what==='all'||p.id===layerId(own))).map(p=>newMaterialLayer(p.id));
    const player=createBundlePlayer({...newBundle(),timing,options:{seed:effects[own].seeds[0]},layers});
    for(let n=0;n<player.frames;n++){const f=player.render(n);all.update(bytes(f.color)).update(bytes(f.light));}
    assert.equal([player.frames,JSON.stringify(player.view),all.digest('hex').slice(0,24)].join(' '),expected,name);
  }
  for(const [name,{saved,drawn:expected}] of Object.entries(before.files)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,3)),expected,name);
  }
  assert.deepEqual([before.prints,before.bundles,before.files].map(o=>Object.keys(o).length),[86,20,7]);
  const texts=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));
  assert.deepEqual(Object.fromEntries(texts.filter(([name])=>Object.hasOwn(before.texts,name))),before.texts);
  assert.deepEqual(texts.map(([name])=>name).filter(name=>!Object.hasOwn(before.texts,name)).sort(),[...iceTexts,...airTexts,...waterTexts,...windTexts,...earthTexts,...magicTexts,...energyTexts,...secondAndLaterTexts].sort());
  assert.deepEqual([...iceTexts].sort(),[...complete.map(name=>effects[name].kinds.whole+' '+effects[name].edition),...Object.values(second).map(({kinds,edition})=>kinds.whole+' '+edition)].sort());
});

test('the lists offer the two that are confirmed and none of the others, each belongs to its own layer alone, and everything else refuses it',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
  assert.equal(new Set(mine).size,5);
  for(const name of names){
    const {edition,title,kinds,source,confirmed}=effects[name],places=[layerId(name),...Object.values(kinds)].sort();
    // The page says what the lists do, and never both of them.
    assert.equal(!!confirmed,['freeze','shatter'].includes(name));
    const [there,other]=confirmed?[editionsFor,draftsFor]:[draftsFor,editionsFor];
    assert.deepEqual(ids.filter(id=>there(id).some(e=>e.id===edition)).sort(),places,name);
    assert.deepEqual(ids.filter(id=>other(id).some(e=>e.id===edition)),[],name);
    for(const id of places){
      // The complete shattered block has two more under review, for the edges of its pieces: tests/ice-batch-2.test.mjs.
      assert.deepEqual([...editionsFor(id),...draftsFor(id)].filter(e=>![...airTexts,...windTexts,'pixelfx-ice-icicle-fall faceted-fall'].includes(id+' '+e.id)).map(e=>[e.id,e.label]),[...second[name]?[[second[name].edition,second[name].title]]:[],[edition,title+(confirmed?'':' · 검토 중')]],id);
      assert.ok(there(id)[0].hint&&!/검토|선택판|추천|확정/.test(there(id)[0].hint));
      assert.ok(!('edition' in (id.includes('#')?newMaterialLayer(id):createGuidedCue(id).options)),id);
    }
    // No complete effect was made for the frozen body, which has none.
    assert.equal(!!kinds.whole,upstreamBundles.some(b=>b.id==='pixelfx-'+source.replace('/','-')),name);
  }
  assert.deepEqual(names.filter(name=>!complete.includes(name)),['freeze']);
  // Every other effect and layer that a file can hold says no, and says that it is the version.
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
  for(const name of names)for(const kind of ['smoke','whole'])validateGuidedDocument(iceDocument(name,kind,17,'candidate'));
  assert.ok(refused>1000,String(refused));
});

test('the page shows what the editor shows for the same file, cell by cell, before both backgrounds',()=>{
  names.forEach((name,k)=>{for(const form of forms)for(const kind of ['smoke','whole']){
    const {seeds,shown,length}=effects[name],seed=seeds[k%4],{recipe,scenario}=compileGuidedDocument(iceDocument(name,kind,seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=iceDrawing(name,kind,seed,form);
    for(const n of [...shown.filter((_,i)=>i%3===k%3),...kind==='whole'?[0,length-4]:[]])for(const back of Object.keys(backs)){
      const seen=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]}),f=drawing.read(n);
      const [a,b]=[seen.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
      let differs=0;
      for(let v=0;v<seen.height;v++)for(let u=0;u<seen.width;u++){
        const i=u-x+drawing.x,j=v-y+drawing.y;
        differs+=a[v*seen.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);
      }
      assert.equal(differs,0,[name,kind,form,seed,'F'+n,back].join(' '));
    }
  }});
});

// The layer by itself without the style of the original, which the complete effect has not.
const bare=(name,seed,form)=>{
  const {layers,...all}=iceBundle(name,seed,form),player=createBundlePlayer({...all,layers:layers.filter(l=>l.id===layerId(name)).map(({quality,...layer})=>layer)});
  return n=>{const f=player.render(n);return {...copy(f),at:(x,y)=>x>=f.ox&&y>=f.oy&&x<f.ox+f.w&&y<f.oy+f.h?f.color[(y-f.oy)*f.w+x-f.ox]:0};};
};
// Whether one of the two draws within two cells of a place. The original thins out what fades by
// a pattern of the canvas, which is another one for a layer than for the complete effect, so a
// cell can be there in the one and be left out in the other.
const close=(frames,x,y)=>{
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(frames.some(f=>f.at(x+i,y+j)))return true;
  return false;
};
// The last cells of a splinter: the original drops cells at random over its last .4 s, and the
// new ones get shorter. So on the very last frames up to three cells are on one side alone.
const alone={'spikes 3':[88],'spikes 5':[86],'spikes 17':[88],'shatter 6':[81],'shatter 53':[82],'icicle 4':[74],'icicle 5':[73,74,75],'icicle 53':[72]};
test('only the layer changes and no light, on the frames on which the original has it, and nothing before the frozen body bursts',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,4)){
    const {length,spans:[[from,to]]}=effects[name],layers=forms.map(form=>iceDrawing(name,'smoke',seed,form)),whole=forms.map(form=>iceDrawing(name,'whole',seed,form)),plain=forms.map(form=>bare(name,seed,form)),uneven=[];
    // Only what is thinned out in the original may be off by its pattern, and it is hardly a cell.
    const fading=name!=='freeze';
    let changed=0,there=0,exact=0,all=0;
    for(let n=0;n<length;n++){
      const [a,b]=layers.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' '),has=[a,b].map(f=>f.color.some(Boolean));
      assert.equal(differ(a.light,b.light),0,said);
      const [p,q]=whole.map(d=>copy(d.read(n)));
      assert.equal(differ(p.light,q.light),0,said);
      if(has[0]!==has[1]){
        uneven.push(n);
        assert.ok(Math.max(...[a,b].map(f=>f.color.filter(Boolean).length))<=3,said);
      }
      if(n<from||n>to||!has[0]&&!has[1]){
        assert.equal(differ(a.color,b.color)+differ(p.color,q.color),0,said);
        continue;
      }
      there++;changed+=differ(a.color,b.color)>0;
      const [old,made]=plain.map(read=>read(n));
      for(let i=0;i<p.color.length;i++)if(p.color[i]!==q.color[i]){
        const x=i%p.w-whole[0].x,y=Math.floor(i/p.w)-whole[0].y;
        if(old.at(x,y)===made.at(x,y)&&!(fading&&close([old,made],x,y)))assert.fail(said+' '+[x,y]);
        exact+=old.at(x,y)!==made.at(x,y);all++;
      }
    }
    assert.deepEqual(uneven,alone[name+' '+seed]??[],name+' '+seed);
    assert.ok(there>20&&changed>=there-6&&exact>all*.98,[name,seed,changed,there,exact,all].join(' '));
  }
  // The flash before the body bursts belongs to the layer that is drawn anew, and is the original's.
  const [a,b]=forms.map(form=>iceDrawing('freeze','smoke',5,form));
  for(let n=0;n<=75;n++)assert.equal(differ(copy(a.read(n)).color,b.read(n).color),0,'F'+n);
  assert.ok([74,75].every(n=>a.read(n).color.some(Boolean)));
});

// The complete effect draws some layers in turns, so some cells have other colours there than in
// a bundle of its layers, in the original already: 2717 of the shattered block, 3562 of the
// blizzard. A splinter that lay on such a cell hid it, or had the colour of the snow over it.
// So a few places are new, all of them where the layer draws, and all in all there are fewer.
test('a complete effect draws the same as its layers, wherever it does in the original',()=>{
  for(const name of complete){
    const {seeds,length}=effects[name],[was,now]=forms.map(form=>{
      const all=iceBundle(name,seeds[0],form),sum=createBundlePlayer({...all,layers:all.layers.map(({quality,...layer})=>layer)}),whole=iceDrawing(name,'whole',seeds[0],form),places=new Map();
      for(let n=0;n<length;n++){
        const f=whole.read(n),b=sum.render(n);
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          const u=x+b.ox+whole.x,v=y+b.oy+whole.y;
          if(u<0||v<0||u>=f.w||v>=f.h)continue;
          for(const plane of ['color','light'])if(f[plane][v*f.w+u]!==b[plane][y*b.w+x])places.set([plane,n,x+b.ox,y+b.oy].join(),f[plane][v*f.w+u]+'/'+b[plane][y*b.w+x]);
        }
      }
      return places;
    });
    const [old,made]=forms.map(form=>bare(name,seeds[0],form)),fresh=[...now.keys()].filter(at=>!was.has(at)).map(at=>at.split(','));
    let last,a,b;
    for(const [plane,...at] of fresh){
      const [n,x,y]=at.map(Number);
      if(n!==last){a=old(n);b=made(n);last=n;}
      assert.ok(plane==='color'&&close([a,b],x,y),[name,plane,at].join(' '));
    }
    assert.ok(fresh.length<=was.size*.1&&now.size<=was.size,[name,fresh.length,now.size,was.size].join(' '));
    assert.equal(was.size,{spikes:0,blizzard:3562,shatter:2717,icicle:0}[name],name);
  }
});

const strip=({id,...doc})=>doc;
test('open, save, go back and export, as a layer and as a whole, and the sheet is as large as that of the original',()=>{
  for(const name of names)for(const kind of ['smoke','whole']){
    const {edition,kinds,layers,seeds:[seed]}=effects[name],doc=iceDocument(name,kind,seed,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc)),one=kind==='smoke'||kinds.whole;
    assert.deepEqual(again,doc);
    assert.deepEqual([doc.cues.length,doc.cues.flatMap(cue=>cue.options.edition??[])],[one?1:layers,[edition]],name+' '+kind);
    const at=doc.cues.findIndex(cue=>cue.options.edition),back=structuredClone(doc);
    setEdition(back.cues[at].options,undefined);
    assert.deepEqual(back.cues,iceDocument(name,kind,seed,'original').cues,name+' '+kind);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[at].project),[a,b]=[old,now].map(project=>buildAtlas(project));
    assert.deepEqual([now.width,now.height,now.fps,now.duration,now.pivot,now.provenance?.renderOffset],[old.width,old.height,old.fps,old.duration,old.pivot,old.provenance?.renderOffset]);
    assert.deepEqual([b.width,b.height,b.stats.clippedFrames,b.metadata.pivot],[a.width,a.height,a.stats.clippedFrames,a.metadata.pivot]);
    assert.ok(b.width<=4096&&b.height<=4096&&differ(a.rgba,b.rgba)>100,name+' '+kind);
    const {frames}=b.metadata,compiled=compileProject(now);
    let there=0;
    for(const n of effects[name].shown){
      const {rgba}=renderProject(now,n/now.fps,{compiled,background:null}),{x,y,w,h}=frames[n].frame;
      let differs=0;
      for(let v=0;v<h;v++)for(let u=0;u<w*4;u++){
        const cell=b.rgba[((y+v)*b.width+x)*4+u];
        differs+=cell!==rgba[v*w*4+u];there+=cell>0;
      }
      assert.equal(differs,0,[name,kind,'F'+n].join(' '));
    }
    assert.ok(there>100);
  }
  const all=names.flatMap(name=>[...forms.flatMap(form=>[['whole',form],['smoke',form]]),...Object.keys(pairs).map(form=>['pair',form])].map(([kind,form])=>[iceFile(name,kind,17,form),iceDocument(name,kind,17,form).name]));
  for(const k of [0,1])assert.equal(new Set(all.map(v=>v[k])).size,all.length,all.map(v=>v[k]).sort().join('\n'));
});

test('beside the confirmed frost of the nova each is put in and taken out by itself',()=>{
  assert.deepEqual(editionsFor(nova.id).map(e=>e.id),[nova.edition]);
  const frost=partEffectId(materialCatalog.find(p=>p.id===nova.id));
  for(const name of names){
    const {edition,kinds}=effects[name],prints={};
    for(const form of Object.keys(pairs)){
      const doc=pairDocument(name,17,form),again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.deepEqual(again,doc);
      assert.deepEqual(Object.fromEntries(again.cues.map(cue=>[cue.effect,cue.options.edition])),{[kinds.smoke]:['rest','both'].includes(form)?edition:undefined,[frost]:['nova','both'].includes(form)?nova.edition:undefined},name+' '+form);
      prints[form]=Object.fromEntries(compileGuidedDocument(again).recipe.assets.map(({project},i)=>[doc.cues[i].effect,drawn(project,3)]));
    }
    const own=form=>prints[form][kinds.smoke],other=form=>prints[form][frost];
    assert.deepEqual([own('rest'),own('nova'),other('rest'),other('nova')],[own('both'),own('none'),other('none'),other('both')],name);
    assert.ok(own('rest')!==own('none')&&other('nova')!==other('none'),name);
    // From the file of both, taking one out gives the file that never had it.
    for(const [gone,left] of [[edition,'nova'],[nova.edition,'rest']]){
      const doc=structuredClone(pairDocument(name,17,'both'));
      for(const cue of doc.cues)if(cue.options.edition===gone)setEdition(cue.options,undefined);
      assert.deepEqual(strip(doc).cues,pairDocument(name,17,left).cues,name+' '+left);
    }
  }
});

test('the style of the splinters of the spikes stays in the file and comes back with the original',()=>{
  const own=layerId('spikes'),part=effects.spikes.kinds.smoke,cue=(version,strength)=>{
    const made=createGuidedCue(part);
    made.options.seed=3;
    setEdition(made.options,version);
    if(strength!==undefined)setQuality(made.options,toned(strength));
    return made;
  },print=(...which)=>drawn(createCatalogCueProject(cue(...which),5));
  // Whatever its strength is, the new drawing is the same, and the original is not.
  const made=[undefined,100,60,0].map(strength=>print('blade-splinters',strength)),plain=[undefined,100,60,0].map(strength=>print(undefined,strength));
  assert.equal(new Set(made).size,1);
  assert.equal(new Set(plain).size,3);
  assert.equal(plain[0],plain[1]);
  assert.ok(!plain.includes(made[0]));
  assert.equal(plain[2],before.prints['extracted-ice-spikes-bits-draw 3 - 60']);
  assert.equal(plain[3],before.prints['extracted-ice-spikes-bits-draw 3 - 0']);
  // The number is kept in what is saved, so the way back leads to the same picture.
  const doc=structuredClone(iceDocument('spikes','smoke',3,'candidate'));
  setQuality(doc.cues[0].options,toned(60));
  const again=parseGuidedDocument(serializeGuidedDocument(doc));
  assert.deepEqual([again.cues[0].options.edition,again.cues[0].options.quality],['blade-splinters',toned(60)]);
  setEdition(again.cues[0].options,undefined);
  assert.deepEqual(again.cues[0].options.quality,toned(60));
  // This, two layers of the wind, in tests/wind-batch-1.test.mjs, the six of the earth, in
  // tests/earth-batch-1.test.mjs, and four of the magic, in tests/magic-batch-1.test.mjs, are the only places at which there is something to decide. A layer without a version, one without a style and a grade that
  // goes over a finished layer are handed on as they are.
  const layer={...newMaterialLayer(own),edition:'blade-splinters'};
  assert.ok(layer.quality&&!besideVersion(layer).quality&&layer.quality);
  let versions=0;
  for(const p of materialCatalog){
    const plain=newMaterialLayer(p.id);
    assert.equal(besideVersion(plain),plain,p.id);
    for(const {id:version} of [...editionsFor(p.id),...draftsFor(p.id)]){
      const chosen={...newMaterialLayer(p.id),edition:version};
      versions++;
      if(![own,'nature/tornado#crown','ice/blizzard-vortex#streaks',...Object.keys(earthCalls),...Object.keys(magicCalls)].includes(p.id))assert.equal(besideVersion(chosen),chosen,p.id+' '+version);
    }
  }
  assert.ok(versions>90,String(versions));
});

test('no seed is cut off more than in the original, neither in the preview nor in the window of the page',()=>{
  for(const name of names){
    const {seeds,shown,spans:[[from,to]],edition}=effects[name];
    for(const seed of [...seeds,2,9,37,999999]){
      const two=forms.map(form=>iceDrawing(name,'smoke',seed,form)),sum=two.map(d=>{let all=0;for(let n=from;n<=to;n++)all+=edges(d.read(n)).reduce((m,v)=>m+v,0);return all;});
      // Splinters that fly out of the picture do so in the original too.
      assert.ok(sum[1]<=Math.max(12,sum[0]*1.6),[name,seed,sum].join(' '));
    }
    for(const timing of ['active','original']){
      const [was,player]=[undefined,edition].map(version=>{const layer=newMaterialLayer(layerId(name));setEdition(layer,version);return createBundlePlayer({...newBundle(),timing,layers:[layer]});}),[l,t,r,b]=editionRoom(layerId(name),edition)??[0,0,0,0],{left,top,w,h}=player.view;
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
      for(const n of shown)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,form,reach(d,d.read(n)),'|',window].join(' '));
    }
  }
  assert.deepEqual(Object.keys(views),names);
});

// Layers of one source with the same settings come from one run of it. Read in turns with the
// original they could be its layers, so here the file with the new drawing is all there is, as in
// the editor, on seeds that nothing else in this file asks for. It has to be the original with
// other edges, whether each frame is asked for or some are left out. A file lays one layer over
// the other and the bundle draws them in turns, so where two meet the colour may be another one.
test('a file of the frozen body by itself has all its other layers, frame after frame and with frames left out',()=>{
  const [from,to]=effects.freeze.spans[0];
  for(const [seed,step] of [[401,1],[402,2],[403,5]]){
    const file=iceDrawing('freeze','whole',seed,'candidate'),[was,now]=forms.map(form=>createBundlePlayer(iceBundle('freeze',seed,form))),[old,made]=forms.map(form=>bare('freeze',seed,form));
    let edges=0;
    for(let n=from-2;n<=to;n+=step){
      const f=copy(file.read(n)),a=copy(was.render(n)),b=now.render(n),lines=[old(n),made(n)],said=seed+' F'+n;
      for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
        const i=y*b.w+x,u=x+b.ox,v=y+b.oy,j=(v+file.y)*f.w+u+file.x;
        assert.ok(!f.color[j]===!b.color[i]&&[f.light[j],a.light[i]].every(v=>(v^b.light[i])<<8===0),said+' '+[u,v]);
        if(a.color[i]===b.color[i])continue;
        edges++;
        assert.ok(lines[0].at(u,v)!==lines[1].at(u,v),said+' '+[u,v]);
      }
    }
    assert.ok(edges>1000,seed+' '+edges);
  }
});

test('frames may come in any order, a second round is the first one, and the blizzard goes round without a seam',()=>{
  for(const name of names){
    const {shown,length,seeds:[seed]}=effects[name],player=createBundlePlayer(iceBundle(name,seed,'candidate')),were=shown.map(n=>copy(player.render(n)));
    for(const i of [...shown.keys()].reverse().concat(0,3,1,2,2)){
      const f=player.render(shown[i]);
      assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,name+' F'+shown[i]);
    }
    assert.equal(player.frames,length);
  }
  for(const seed of effects.blizzard.seeds)for(const kind of ['smoke','whole']){
    const [was,now]=forms.map(form=>{
      const d=iceDrawing('blizzard',kind,seed,form),all=Array.from({length:60},(_,n)=>copy(d.read(n))),step=all.map((f,n)=>differ(f.color,all[(n+1)%60].color));
      return {seam:step[59],most:Math.max(...step.slice(0,59)),mean:step.slice(0,59).reduce((n,v)=>n+v,0)/59};
    });
    // From the last frame to the first it moves no more than from any other to the next.
    assert.ok(now.seam<=now.most&&was.seam<=was.most,[seed,kind,JSON.stringify([was,now])].join(' '));
  }
});

test('it is painted in the colours that are chosen',()=>{
  const red=['#2a0608','#5c0f12','#a11d1a','#d63a24','#f2683a','#ff9a5c','#ffc894','#ffe9cf','#ffffff'];
  for(const name of names){
    const cue=createGuidedCue(effects[name].kinds.smoke),{length,shown}=effects[name];
    cue.duration=length/30;
    Object.assign(cue.options,{seed:17,timing:'original',edition:effects[name].edition,palette:red});
    const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
    let cells=0,blue=0;
    for(const n of shown.filter(n=>n>=effects[name].spans[0][0]))for(const v of renderProject(project,n/30,{compiled,planesOnly:true}).frame.color)if(v>>>24>200){cells++;blue+=(v>>>16&255)>(v&255);}
    assert.ok(cells>40&&!blue,[name,cells,blue].join(' '));
  }
});

test('the packaged text fits a composition, holds the drawing once, and refuses a changed original',()=>{
  for(const name of complete){
    const {source,edition,kinds:{whole}}=effects[name],{source:text}=upstreamBundles.find(b=>b.id===whole),made=editionSource(whole,text,edition),[key,,calls]=iceCalls[source];
    assert.equal(key,effects[name].layer);
    assert.ok(Buffer.byteLength(made)<=COMPOSITION_LIMITS.childSourceBytes,name+' '+Buffer.byteLength(made));
    assert.equal(made.split('const restArcs=').length,2,name);
    assert.equal(made.split('restArcs(').length-1,calls.filter(([,to])=>to.includes('OFFER(')).length,name);
    for(const [from] of calls){
      assert.equal(text.split('\n').filter(line=>line.startsWith(from)).length,1,from);
      assert.throws(()=>editionSource(whole,text.replace(from,'void 0;'),edition),/달라졌습니다/);
    }
  }
  // An effect has its lines in one of the two tables.
  assert.deepEqual(Object.keys(iceCalls).filter(source=>Object.hasOwn(restCalls,source)),[]);
});

test('nothing in the drawings knows a certain seed or the number of a frame, and nothing of them is random',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/ice-chips.js',import.meta.url),'utf8'),body=text.slice(text.indexOf('export function'),text.indexOf('const before=')).replace(/\/\/.*/g,'');
  assert.ok(body.length>4000&&!/Math\.random|Date\.|\bseed\b|\bframe\b|\brng\b|\.next\(/.test(body));
});
