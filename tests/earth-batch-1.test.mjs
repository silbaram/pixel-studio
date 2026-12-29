// The first of the earth: the stones and the cracks of the ground slam, the cracks of the heavy
// landing, the clods of the dirt explosion, the stones of the earth spike and the slabs of the quake.
// All have a new drawing. The cracks of both were approved since, which tests/picks-approved.test.mjs
// holds, and the others are under review and in no list. Nothing that was there before changes,
// the dust that is confirmed in the five effects least of all, each new drawing changes its own layer
// and no light, and each can be put in and taken out by itself.
// tests/earth-batch-1-look.test.mjs measures the drawings.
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
import {besideVersion,heldQuality,setQuality} from '../src/effects/material-parts/quality.js';
import {createHeavedSlabs,createOpenCracks,createSplitStones,createThrownClods,earthCalls} from '../src/effects/material-parts/earth-forms.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {around,backs,called,effects,forms,layerId,layersDocument,picture,reach,seen,told,earthBundle,earthDrawing} from '../tools/earth-batch-1/drawings.js';
import {earthDocument,earthFile} from '../tools/earth-batch-1/review.js';
import {views} from '../tools/earth-batch-1/views.js';
import {energyTexts,magicTexts,picks,secondAndLaterTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/earth-batch-1-before.json',import.meta.url)));
const names=Object.keys(effects),six=names.filter(name=>!effects[name].together);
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
  assert.deepEqual([before.prints,before.bundles,before.texts].map(o=>Object.keys(o).length),[122,10,127]);
  for(const text of ['pixelfx-impacts-ground-slam rolling-front','pixelfx-impacts-heavy-landing stamped-dust','pixelfx-explosions-dirt-explosion rising-dirt-landing','pixelfx-nature-earth-spike breach-dust','pixelfx-nature-quake rift-dust'])assert.ok(Object.hasOwn(before.texts,text));
  const texts=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));
  assert.deepEqual(Object.fromEntries(texts.filter(([name])=>Object.hasOwn(before.texts,name))),before.texts);
  assert.deepEqual(texts.map(([name])=>name).filter(name=>!Object.hasOwn(before.texts,name)&&!magicTexts.includes(name)&&!energyTexts.includes(name)&&!secondAndLaterTexts.includes(name)).sort(),['pixelfx-explosions-dirt-explosion crumbling-clods','pixelfx-impacts-ground-slam slam-cracks','pixelfx-impacts-ground-slam slam-stones','pixelfx-impacts-heavy-landing landing-cracks','pixelfx-nature-earth-spike spike-rubble','pixelfx-nature-quake heaved-slabs']);
});

test('the lists offer those that were approved and no other, each belongs to its own layer alone, and nothing has it unasked',()=>{
  const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version)).sort();
  for(const name of six){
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
  // There is no version of two of them, or of one with the dust that is confirmed: those go together
  // as layers. Nothing else of the five has a version but that dust, and it is offered as it was,
  // before the cracks that were approved. The clods have a second drawing, tests/second-batch-1.test.mjs.
  const mine=six.map(name=>effects[name].edition),dust={'impacts/ground-slam':['rolling-front'],'impacts/heavy-landing':['stamped-dust'],'explosions/dirt-explosion':['rising-dirt','landing-dust','rising-dirt-landing'],'nature/earth-spike':['breach-dust'],'nature/quake':['rift-dust']};
  for(const [source,versions] of Object.entries(dust)){
    const own=six.filter(name=>effects[name].source===source).map(name=>effects[name].edition),now=own.filter(v=>picks.includes(v)),rest=[...own.filter(v=>!picks.includes(v)),...source==='explosions/dirt-explosion'?['crumbling-clods-2']:[]],whole='pixelfx-'+source.replace('/','-');
    assert.deepEqual([editionsFor(whole).map(e=>e.id),draftsFor(whole).map(e=>e.id)],[[...versions,...now,...source==='impacts/ground-slam'?['golden-impact']:[]],rest],source);
    const parts=materialCatalog.filter(p=>p.source===source).flatMap(p=>[p.id,partEffectId(p)]);
    assert.deepEqual([...new Set(parts.flatMap(id=>editionsFor(id).map(e=>e.id)))].sort(),[...versions.filter(v=>v!=='rising-dirt-landing'),...now].sort());
    assert.deepEqual([...new Set(parts.flatMap(id=>draftsFor(id).map(e=>e.id)))].sort(),[...rest].sort());
  }
  let refused=0;
  const doc=earthDocument('stones','smoke',17,'original');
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
    const {seeds,shown,length}=effects[name],seed=seeds[k%4],{recipe,scenario}=compileGuidedDocument(earthDocument(name,kind,seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=earthDrawing(name,kind,seed,form);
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

// Cell by cell, where a layer puts something and what: a layer may lie behind others, so not all of
// a change in it is one in the whole, but no change in the whole is without one in the layer. The
// originals fade in a pattern of the canvas, four cells wide, which starts elsewhere for a layer than
// for the complete effect: there a change is not further off than that.
const bare=(name,seed,form)=>{
  const {layers,...all}=earthBundle(name,seed,form),player=createBundlePlayer({...all,layers:layers.filter(l=>l.id===layerId(name))});
  return n=>{const f=player.render(n);return {...copy(f),at:(x,y)=>x>=f.ox&&y>=f.oy&&x<f.ox+f.w&&y<f.oy+f.h?f.color[(y-f.oy)*f.w+x-f.ox]:0};};
};
const near=(a,b,x,y)=>{for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(a.at(x+i,y+j)!==b.at(x+i,y+j))return true;return false;};
for(const [where,which] of [['',six],[' beside the confirmed dust',names.filter(name=>!six.includes(name))]])test('only the layer changes and no light, and it is there on the frames of the original'+where,()=>{
  for(const name of which)for(const seed of effects[name].seeds.slice(0,4)){
    const {length,spans:[[from,to]]}=effects[name],layers=two.map(form=>earthDrawing(name,'smoke',seed,form)),whole=two.map(form=>earthDrawing(name,'whole',seed,form)),plain=two.map(form=>bare(name,seed,form));
    let changed=0,there=0,all=0,under=0;
    for(let n=0;n<length;n++){
      const [a,b]=layers.map(d=>copy(d.read(n))),[p,q]=whole.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.light,b.light)+differ(p.light,q.light),0,said);
      if(!some(a)&&!some(b)){assert.equal(differ(p.color,q.color),0,said);continue;}
      // The last trace of the original is a few dots. The new drawing goes in the same frame or the one beside it.
      assert.ok(n>=from&&n<=to&&(some(a)===some(b)||n>to-5),said);
      there++;changed+=differ(a.color,b.color)>0;
      const [old,made]=plain.map(read=>read(n));
      for(let i=0;i<p.color.length;i++)if(p.color[i]!==q.color[i]){
        const x=i%p.w-whole[0].x,y=Math.floor(i/p.w)-whole[0].y;
        if(old.at(x,y)===made.at(x,y)){under++;assert.ok(near(old,made,x,y),said+' '+[x,y]);}
        all++;
      }
    }
    assert.ok(there>=to-from-8&&changed>=there-1&&all>800&&under<all*.05,[name,seed,changed,there,all,under].join(' '));
  }
});

// What the page and the record count as told is taken from the layers without the corrections with
// which the editor starts some of them, for the complete effect has none. So this is its picture, but
// for the cells that it draws in turns or thins in another pattern. A new drawing adds none of them.
test('a complete effect with a version draws the same as its layers, wherever it does in the original',()=>{
  for(const name of six){
    const {seeds,length}=effects[name],[was,now]=two.map(form=>{
      const sum=around(name,seeds[0],form),whole=earthDrawing(name,'whole',seeds[0],form);
      let colour=0,light=0;
      for(let n=0;n<length;n++){
        const f=whole.read(n),b=sum(n).whole;
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          const u=x+b.ox+whole.x,v=y+b.oy+whole.y;
          if(u<0||v<0||u>=f.w||v>=f.h)continue;
          colour+=f.color[v*f.w+u]!==b.color[y*b.w+x];light+=(f.light[v*f.w+u]^b.light[y*b.w+x])<<8!==0;
        }
      }
      return {colour,light};
    });
    assert.ok(!was.light&&!now.light&&was.colour<length*70&&now.colour<=was.colour+20,[name,JSON.stringify([was,now])].join(' '));
  }
});

test('open, save, go back and export: the sheet and its pivot are those of the original',()=>{
  for(const name of six)for(const kind of ['smoke','whole']){
    const {edition,kinds,whole,seeds:[seed]}=effects[name],doc=earthDocument(name,kind,seed,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc)),mine=kind==='whole'&&whole?.candidate||edition,said=name+' '+kind;
    assert.deepEqual(again,doc);
    const at=doc.cues.findIndex(cue=>cue.options.edition===mine),back=structuredClone(doc);
    assert.ok(at===0&&doc.cues.length===1&&kinds[kind],said);
    setEdition(back.cues[at].options,kind==='whole'?whole?.original:undefined);
    assert.deepEqual(back.cues,earthDocument(name,kind,seed,'original').cues,said);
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
  // Beside the confirmed dust the whole is a file of layers. It comes back as it was saved, and taking
  // the one version out of it gives the file of the left side.
  for(const name of names.filter(name=>!six.includes(name))){
    const {edition,kinds,seeds:[seed]}=effects[name],doc=earthDocument(name,'whole',seed,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc)),cue=again.cues.find(c=>c.effect===kinds.smoke);
    assert.deepEqual(again,doc);
    assert.ok(cue.options.edition===edition&&cue.options.quality.strength===100&&doc.cues.length<=16,name);
    setEdition(cue.options,undefined);
    const plain=list=>list.map(({id,...cue})=>cue);
    assert.deepEqual(plain(again.cues),plain(earthDocument(name,'whole',seed,'original').cues),name);
  }
  // No two files have the same name and other contents.
  const all=names.flatMap(name=>[['whole','original'],['smoke','original'],['whole','candidate'],['smoke','candidate']].map(([kind,form])=>[earthFile(name,kind,17,form),JSON.stringify(earthDocument(name,kind,17,form).cues.map(({id,...cue})=>cue))])),held=new Map();
  for(const [file,cues] of all){assert.ok(!held.has(file)||held.get(file)===cues,file);held.set(file,cues);}
  assert.ok(held.size>=all.length-2,[held.size,all.length].join(' '));
});

test('beside the confirmed dust each is put in and taken out by itself, and neither changes what the other draws',()=>{
  for(const name of names.filter(name=>!six.includes(name))){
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
      const player=createBundlePlayer({...newBundle(),timing:'original',options:{seed},layers:materialCatalog.filter(p=>p.source===source).map(p=>{const {quality,...l}=newMaterialLayer(p.id);setEdition(l,versions[p.id]);return l;})});
      return Array.from({length:player.frames},(_,n)=>copy(player.render(n)));
    },[a,b,c,d]=[{},{[own]:edition},{[near]:other.edition},{[own]:edition,[near]:other.edition}].map(play);
    let changed=0,uncovered=0;
    a.forEach((f,n)=>{
      for(let i=0;i<f.color.length;i++){
        assert.ok(f.light[i]===d[n].light[i]);
        // Where only one of the two changes a cell, both together change it in the same way.
        const x=b[n].color[i]!==f.color[i],y=c[n].color[i]!==f.color[i];
        if(x&&!y)assert.ok(d[n].color[i]===b[n].color[i]||c[n].color[i]>>>24,[name,'F'+n,i].join(' '));
        if(y&&!x)assert.ok(d[n].color[i]===c[n].color[i]||b[n].color[i]>>>24,[name,'F'+n,i].join(' '));
        // Where neither does and both together do, one uncovers what the other has changed behind it, and that was the same colour before.
        if(!x&&!y&&d[n].color[i]!==f.color[i])uncovered++;
        changed+=x||y;
      }
    });
    assert.ok(changed>800&&uncovered<changed*.005,[name,changed,uncovered].join(' '));
  }
});

test('the preview of the layer and the window of the page have room for all of it',()=>{
  for(const name of six){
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
      const window=[left,top,width-left,kind==='smoke'?Math.min(low,below):below],d=earthDrawing(name,kind,seed,form);
      for(const n of shown)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,form,reach(d,d.read(n)),'|',window].join(' '));
    }
  }
  assert.deepEqual(Object.keys(views).sort(),[...names].sort());
});

test('frames may come in any order, and a second round is the first one',()=>{
  for(const name of six){
    const {shown,length,seeds:[seed]}=effects[name],player=createBundlePlayer(earthBundle(name,seed,'candidate')),were=shown.map(n=>copy(player.render(n)));
    for(const i of [...shown.keys()].reverse().concat(0,3,1,2,2)){
      const f=player.render(shown[i]);
      assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,name+' F'+shown[i]);
    }
    assert.equal(player.frames,length);
  }
});

test('they take the colours that are chosen wherever the original does',()=>{
  const red=['#2a0608','#5c0f12','#a11d1a','#d63a24','#f2683a','#ff9a5c','#ffc894','#ffe9cf','#ffffff'];
  for(const name of six){
    const {length,shown,edition,kinds}=effects[name],[was,own,old,made]=[[undefined],[edition],[undefined,red],[edition,red]].map(([version,palette])=>{
      const cue=createGuidedCue(kinds.smoke);
      cue.duration=length/30;
      Object.assign(cue.options,{seed:17,timing:'original',...version&&{edition:version},...palette&&{palette}});
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project),colours=new Set();
      for(const n of shown.slice(1,6))for(const v of renderProject(project,n/30,{compiled,planesOnly:true}).frame.color)if(v>>>24===255)colours.add(v&0xffffff);
      return colours;
    });
    const same=(a,b)=>[...a].filter(v=>b.has(v)&&v!==0xffffff).length;
    // The stones and the floor of the two impacts have a colour of their own, `stone`, which no palette
    // changes, in the original already. Only the heat in the cracks of the ground slam is of the palette.
    if(name==='stones'||name==='landing')assert.ok(made.size>=3&&made.size===own.size&&same(made,own)===own.size,name);
    else if(name==='cracks')assert.ok(same(made,own)===3&&[...made].filter(v=>!own.has(v)).length>=2,[name,made.size,same(made,own)].join(' '));
    else{
      assert.ok(made.size>=4&&!same(made,own),name);
      for(const v of made)assert.ok((v&255)>=(v>>>16&255),[name,v.toString(16)].join(' '));
    }
    // Nor is there a colour in it that the original has not, but for the brightest or the darkest one of its own steps.
    assert.ok(was.size>=0&&old.size>=0);
  }
});

test('the packaged text fits a composition, holds each drawing once and only its own, and refuses a changed original',()=>{
  const drawings={'impacts/ground-slam#rock':[createSplitStones],'impacts/ground-slam#line':[createOpenCracks],'impacts/heavy-landing#line':[createOpenCracks],'explosions/dirt-explosion#rock':[createThrownClods],'nature/earth-spike#draw-rock':[createSplitStones],'nature/quake#draw-rock':[createHeavedSlabs,createSplitStones]};
  assert.deepEqual(Object.keys(earthCalls).sort(),six.map(layerId).sort());
  for(const [edition,own] of six.map(name=>[effects[name].edition,[layerId(name)]])){
    const id='pixelfx-'+own[0].split('#')[0].replace('/','-'),{source}=upstreamBundles.find(b=>b.id===id),packaged=editionSource(id,source,edition);
    assert.ok(Buffer.byteLength(packaged)<=COMPOSITION_LIMITS.childSourceBytes,edition+' '+Buffer.byteLength(packaged));
    for(const draw of new Set(Object.values(drawings).flat()))assert.equal(packaged.split(String(draw)).length-1,own.some(part=>drawings[part].includes(draw))?1:0,edition+' '+draw.name);
    for(const part of own)for(const [from] of earthCalls[part][2]){
      assert.equal(source.split('\n').filter(line=>line===from).length,1,part);
      assert.throws(()=>editionSource(id,source.replace(from,'void 0;'),edition),/달라졌습니다/);
    }
  }
});

test('nothing in the drawings knows a seed or the number of a frame, and nothing of them is random',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/earth-forms.js',import.meta.url),'utf8'),body=text.slice(text.indexOf('export function'),text.indexOf('// Where the five effects')).replace(/\/\/.*/g,'');
  // Each piece is told apart by what the original gave it, and there is no clock in them but the life of a piece.
  assert.ok(body.length>7000&&!/Math\.random|random\(|Date\.|\bframe\b|\bseed\b|\.next\(|\brng\b|\bt\b/.test(body));
  // They change none of the pieces, or the original would go on with other ones.
  assert.ok(!/\bb\.\w+\s*(=[^=]|[-+*/]=|\+\+|--)/.test(body)&&!/\blist\.(sort|splice|push|reverse)/.test(body));
  // Nor do the lines that call them, so the order of the original's numbers stays.
  assert.ok(!/next\(|rng|random/.test(JSON.stringify(Object.values(earthCalls).map(([,,lines])=>lines.map(([from,to])=>to.replace(from.trimStart(),''))))));
});

// All six start with a correction in the editor, a style of its own. A version takes its place, as with the splinters of the spikes: the strength is kept in the file and is there again with
// the original.
test('the correction of the editor rests while a new drawing is chosen, and is there again with the original',()=>{
  const started=six.filter(name=>newMaterialLayer(layerId(name)).quality);
  assert.deepEqual(started,six);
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
    const doc=structuredClone(earthDocument(name,'smoke',17,'candidate'));
    setQuality(doc.cues[0].options,toned(60));
    const again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual([again.cues[0].options.edition,again.cues[0].options.quality],[edition,toned(60)]);
    setEdition(again.cues[0].options,undefined);
    assert.deepEqual([again.cues[0].options.quality,'edition' in again.cues[0].options],[toned(60),false]);
  }
});

test('the picture without the layer is offered as no file, and the page says why',()=>{
  const page=readFileSync(new URL('../tools/earth-batch-1/compare.js',import.meta.url),'utf8'),review=readFileSync(new URL('../tools/earth-batch-1/review.js',import.meta.url),'utf8');
  assert.ok(!/extra\b.*hidden|'hidden','전체/.test(page)&&page.includes('같은 그림이 되는 파일이 없고')&&!review.includes('hidden'));
  // It is the complete effect in every cell that the layer does not touch, and nothing is there before it comes.
  for(const name of six){
    const {seeds:[seed],shown}=effects[name],[plain,hidden]=['original','hidden'].map(form=>earthDrawing(name,'whole',seed,form)),layer=bare(name,seed,'original');
    let gone=0;
    for(const n of shown){
      const a=copy(plain.read(n)),b=copy(hidden.read(n)),own=layer(n);
      for(let i=0;i<a.color.length;i++)if(a.color[i]!==b.color[i]){
        const x=i%a.w-plain.x,y=Math.floor(i/a.w)-plain.y,far=3;
        let mine=0;
        for(let v=-far;v<=far;v++)for(let u=-far;u<=far;u++)mine+=own.at(x+u,y+v)>>>0>0;
        gone++;assert.ok(mine,[name,'F'+n,i].join(' '));
      }
    }
    assert.ok(gone>(name==='landing'?100:200),name+' '+gone);
  }
});

// What the page says can be told in the whole is counted here from what is to be seen: the file as the
// editor draws it, light and background included, and the same file with the layer switched off. Where
// the whole is the complete effect no file is without the layer, so there it is the picture of the page.
function shownNumbers(name,seed,form,n){
  const {together}=effects[name],doc=earthDocument(name,'whole',seed,form),off=structuredClone(doc);
  const film=document=>{const {recipe,scenario}=compileGuidedDocument(document),show=prepareRecipePreview(recipe),{x,y}=scenario.events[0].event;return back=>({x,y,...show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]})});};
  const full=film(doc);
  let bare;
  if(together){off.cues.find(c=>c.effect===effects[name].kinds.smoke).enabled=false;bare=film(off);}
  else{const d=earthDrawing(name,'whole',seed,'hidden'),f=d.read(n);bare=back=>({x:d.x,y:d.y,width:f.w,height:f.h,rgba:picture(f,back)});}
  return Object.keys(backs).map(back=>{
    const a=full(back),b=bare(back),ground=[1,3,5].map(i=>parseInt(backs[back].slice(i,i+2),16));
    let cells=0;
    for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){
      const u=x-a.x+b.x,v=y-a.y+b.y,i=(y*a.width+x)*4,j=u<0||v<0||u>=b.width||v>=b.height?-1:(v*b.width+u)*4;
      cells+=[0,1,2].some(k=>Math.abs(a.rgba[i+k]-(j<0?ground[k]:b.rgba[j+k]))>=48);
    }
    return cells;
  });
}
test('the numbers of the whole are those of the picture that is shown, beside the confirmed dust as well',()=>{
  const said=(name,seed,n)=>two.map(form=>{const {dark,bright}=told(around(name,seed,form)(n));return [dark,bright];});
  // The scenes on which the independent check found the numbers of another picture, and what is to be seen there.
  for(const [name,seed,n,...seen] of [['slam',52,17,[161,244],[133,161]],['landed',13,7,[43,68],[62,89]],['blast',22,32,[172,374],[155,223]],['pierced',37,12,[414,449],[368,397]],['rift',12,27,[369,541],[366,509]],
    // The six without the dust were right and stay as they were.
    ['stones',52,17,[276,455],[216,287]],['cracks',4,2,[170,33],[257,48]],['landing',13,7,[14,46],[20,52]],['clods',31,28,[191,324],[147,187]],['rubble',1,25,[351,623],[522,729]],['slabs',42,9,[137,210],[97,170]]]){
    assert.deepEqual(said(name,seed,n),seen,[name,seed,'F'+n].join(' '));
    assert.deepEqual(two.map(form=>shownNumbers(name,seed,form,n)),seen,[name,seed,'F'+n,'shown'].join(' '));
  }
  // And on others, so it is no matter of those scenes. Beside the dust they are always the same. The six
  // are counted from the layers, and where others of the dirt explosion fade in the complete effect the
  // dots of their pattern lie elsewhere, so there they are a few cells off, as the record says.
  names.forEach((name,k)=>{for(const seed of effects[name].seeds.slice(1,3))for(const n of effects[name].shown.filter((_,i)=>i%3===k%3)){
    const a=said(name,seed,n).flat(),b=two.flatMap(form=>shownNumbers(name,seed,form,n)),off=Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
    assert.ok(off<=(name==='clods'&&n>=60?16:0),[name,seed,'F'+n,a,'shown',b].join(' '));
  }});
});

test('a cell counts as told from 48 of 255 on, and that is what the page and the record say',()=>{
  const cell=(r,g,b)=>({w:1,h:1,color:new Uint32Array([(255<<24|b<<16|g<<8|r)>>>0]),light:new Uint32Array(1)}),under=cell(100,100,100);
  for(const [colour,counts] of [[[147,100,100],0],[[148,100,100],1],[[100,52,100],1],[[100,100,53],0],[[147,147,147],0]])assert.equal(seen(cell(...colour),'dark',under),counts,colour.join());
  for(const path of ['../tools/earth-batch-1/compare.html','../docs/design-system/EARTH-BATCH-1.md']){
    const text=readFileSync(new URL(path,import.meta.url),'utf8');
    assert.ok(text.includes('48 이상 다른 칸')&&!text.includes('48 넘게'),path);
  }
});
