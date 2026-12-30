// The second bundle of lightning: the small currents of a charge, a thunderclap, an electric
// pulse, a plasma explosion and an electrified body. That of the thunderclap is confirmed, and
// tests/sparks-approved.test.mjs holds that. The others are under review, so no list offers one.
// What there was before stays as it was, the confirmed bolts and smokes that
// stand beside them among it, and each of them is chosen and taken back by itself.
// tests/bolt-batch-2-look.test.mjs measures the currents and their light. For the plasma there is
// one more drawing, the confirmed one, which tests/plasma-arcs.test.mjs looks at. The body was redrawn
// as a whole since, which tests/remakes-approved.test.mjs holds.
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
import {draftsFor,editionRoom,editionSource,editionStyle,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {restCalls,restLine} from '../src/effects/material-parts/short-arcs.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {backs,boltBundle,boltDrawing,edges,effects,forms,layerId,pairDocument,pairs,picture,reach} from '../tools/bolt-batch-2/drawings.js';
import {boltDocument,boltFile} from '../tools/bolt-batch-2/review.js';
import {views} from '../tools/bolt-batch-2/views.js';
import {airTexts,iceTexts,waterTexts,windTexts,earthTexts,energyTexts,magicTexts,remakeTexts,secondAndLaterTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/bolt-batch-2-before.json',import.meta.url)));
const names=Object.keys(effects),five=names.filter(name=>!effects[name].beside),both='crawling-arcs-dying-charge';
const mine=[...five.map(name=>effects[name].edition),both];
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
const differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0),within=({spans},n)=>spans.some(([from,to])=>n>=from&&n<=to);
const partId=(source,key)=>partEffectId(materialCatalog.find(p=>p.id===source+'#'+key));
function drawn(project,step){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n+=step){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}

test('the originals and every version there was are what they were, as pictures, as saved work and as packaged text',()=>{
  for(const [name,expected] of Object.entries(before.prints)){
    const [id,seed,version]=name.split(' '),cue=createGuidedCue(id);
    cue.options.seed=Number(seed);
    if(version)setEdition(cue.options,version);
    assert.equal(drawn(createCatalogCueProject(cue,5),1),expected,name);
  }
  // Every layer of the five effects is among them, and the confirmed ones beside the currents.
  assert.equal(Object.keys(before.prints).length,204);
  for(const version of ['flung-bolts-lit','spent-haze','clapped-bolts-lit','winding-haze','dying-charge'])assert.equal(Object.keys(before.prints).filter(name=>name.endsWith(' '+version)).length,version==='dying-charge'?6:3,version);
  assert.equal(Object.keys(before.documents).length,10);
  for(const [name,{saved,drawn:expected}] of Object.entries(before.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,3)),expected,name);
  }
  const known=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));
  assert.deepEqual(Object.fromEntries(known.filter(([name])=>Object.hasOwn(before.texts,name))),before.texts);
  assert.deepEqual(known.map(([name])=>name).filter(name=>!Object.hasOwn(before.texts,name)).sort(),
    [...iceTexts,...airTexts,...waterTexts,...windTexts,...earthTexts,...magicTexts,...energyTexts,...secondAndLaterTexts,'pixelfx-plasma-explosion parted-plasma','pixelfx-plasma-explosion relit-plasma','pixelfx-scifi-emp-blast crawling-arcs','pixelfx-scifi-emp-blast '+both].sort());
});

test('the lists offer that of the thunderclap alone, each belongs to the current of its own effect, and no other effect takes it',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  assert.equal(new Set(mine).size,6);
  assert.deepEqual([...new Set(ids.flatMap(id=>editionsFor(id)).map(e=>e.id).filter(id=>mine.includes(id)))],['fading-sparks']);
  assert.deepEqual(names.filter(name=>effects[name].confirmed),['thunder','thunder-bolt']);
  // The complete effect of the body came with its approved redraw. It has that version and no other.
  const body='pixelfx-lightning-electrified';
  for(const name of five){
    const {edition,title,kinds,source,confirmed}=effects[name],[there,other]=confirmed?[editionsFor,draftsFor]:[draftsFor,editionsFor];
    assert.deepEqual(ids.filter(id=>there(id).some(e=>e.id===edition)).sort(),[layerId(name),...Object.values(kinds)].sort(),name);
    assert.deepEqual(there(layerId(name)).map(e=>[e.id,e.label]),[[edition,confirmed?title:title+' · 검토 중']]);
    assert.deepEqual(other(layerId(name)).map(e=>[e.id,e.label]),name==='plasma'?[['parted-plasma','서로 갈라져 뻗는 방전']]:[]);
    assert.ok(!('edition' in createGuidedCue(kinds.smoke).options)&&!('edition' in newMaterialLayer(layerId(name))));
    // Of these only the pulse and the plasma explosion have a complete effect, and there is none at all of the charge and of the thunderclap.
    for(const list of [upstreamBundles,catalog.effects])
      assert.deepEqual(list.map(e=>e.id).filter(id=>new RegExp('^pixelfx.*'+source.split('/')[1]+'$').test(id)),kinds.whole?[kinds.whole]:name==='body'?[body]:[],name);
  }
  assert.deepEqual(five.filter(name=>effects[name].kinds.whole),['pulse','plasma']);
  // The lists of the three complete effects, and what a new one and a new layer start with.
  assert.deepEqual(remakeTexts.filter(row=>row.startsWith(body+' ')),[body+' grounded-arcs']);
  for(const [id,confirmed,drafts] of [['pixelfx-scifi-emp-blast',['dying-charge'],['crawling-arcs',both]],['pixelfx-plasma-explosion',['parted-plasma'],['relit-plasma']],[body,['grounded-arcs'],[]]]){
    assert.deepEqual([editionsFor,draftsFor].map(find=>find(id).map(e=>e.id)),[confirmed,drafts],id);
    assert.equal(defaultEdition(id),confirmed[0],id);
  }
  assert.deepEqual(five.map(name=>defaultEdition(layerId(name))),five.map(name=>({thunder:'fading-sparks',plasma:'parted-plasma'})[name]));
  assert.deepEqual(ids.filter(id=>draftsFor(id).some(e=>e.id===both)),['pixelfx-scifi-emp-blast']);
  for(const id of ids)for(const e of draftsFor(id).filter(e=>mine.includes(e.id)))assert.ok(e.label.endsWith(' · 검토 중')&&e.hint&&!/선택판|추천/.test(e.hint),e.id);
  // Every other effect and every other layer of the same ones refuses it, and a name that is none.
  const places=ids.filter(id=>/lightning|charge|thunder|emp|plasma|electrified|zap|coil|spark|scifi/.test(id)&&(catalog.effects.some(e=>e.id===id)||materialCatalog.some(p=>partEffectId(p)===id)));
  assert.ok(places.length>60,String(places.length));
  for(const id of places)for(const version of [...mine,'sparks','clinging-sparks-lit']){
    const doc=boltDocument('charge','smoke',17,'original'),allowed=[...editionsFor(id),...draftsFor(id)].some(e=>e.id===version);
    doc.cues[0]=createGuidedCue(id);
    doc.cues[0].options.edition=version;
    if(allowed)validateGuidedDocument(doc);
    else assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,id+' '+version);
  }
});

test('the comparison shows what the editor shows for the same work file, cell by cell',()=>{
  names.forEach((name,k)=>{for(const form of forms){
    const {seeds,length,shown}=effects[name],seed=seeds[k%4],{recipe,scenario}=compileGuidedDocument(boltDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=boltDrawing(name,'whole',seed,form);
    for(const n of [0,...shown.filter((_,i)=>i%2===k%2),length-5])for(const back of Object.keys(backs)){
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

test('only the current and its light change, on the frames the original has it: not another layer, not a frame before or after',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,effects[name].layers>5?2:4)){
    const {length}=effects[name],layers=forms.map(form=>boltDrawing(name,'smoke',seed,form)),whole=forms.map(form=>boltDrawing(name,'whole',seed,form));
    let changed=0,there=0;
    for(let n=0;n<length;n++){
      const [a,b]=layers.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      // Empty where the original is, and there where it is.
      assert.equal(a.color.some(Boolean),b.color.some(Boolean),said);
      assert.equal(a.light.some(v=>v&0xffffff),b.light.some(v=>v&0xffffff),said);
      if(!a.color.some(Boolean)&&!a.light.some(Boolean)){
        if(n%4)continue;
        const [p,q]=whole.map(d=>copy(d.read(n)));
        assert.equal(differ(p.color,q.color)+differ(p.light,q.light),0,said);
        continue;
      }
      assert.ok(within(effects[name],n),said);
      there++;changed+=differ(a.color,b.color)>3;
      const [p,q]=whole.map(d=>copy(d.read(n))),at=(d,f,plane,x,y)=>{const u=x+d.x,v=y+d.y;return u>=0&&v>=0&&u<f.w&&v<f.h?f[plane][v*f.w+u]:0;};
      for(let i=0;i<p.color.length;i++){
        if(p.color[i]===q.color[i]&&p.light[i]===q.light[i])continue;
        const x=i%p.w-whole[0].x,y=Math.floor(i/p.w)-whole[0].y;
        // The effect is lit differently only where the light of the current alone is different.
        if(p.light[i]!==q.light[i])assert.notEqual(at(layers[0],a,'light',x,y),at(layers[1],b,'light',x,y),said+' light '+[x,y]);
        if(p.color[i]!==q.color[i]&&!(at(layers[0],a,'color',x,y)>>>24)&&!(at(layers[1],b,'color',x,y)>>>24))assert.fail(said+' '+[x,y]);
      }
    }
    assert.ok(there>10&&changed===there,[name,seed,changed,there].join(' '));
  }
  // The frames the task names as empty, and the one after them.
  const inked=(name,seed,n)=>forms.map(form=>boltDrawing(name,'smoke',seed,form).read(n).color.some(Boolean));
  assert.deepEqual([[4,50],[4,51],[4,58]].map(([seed,n])=>inked('charge',seed,n)),[[false,false],[false,false],[true,true]]);
  assert.deepEqual([11,13,19].map(n=>inked('thunder',6,n)),[[true,true],[false,false],[true,true]]);
});

// The complete effect draws its layers in turns and mends no line of the shock rings, and a
// bundle of its layers does. So some cells have other colours in the two, in the original
// already. Written down for each seed: how many those are, where the new current adds one, as
// frame, x and y from the place the effect stands on, and how many it takes away. The pulse
// adds none. That of the plasma does, a few on every seed, which is one of the reasons for the
// second drawing in tests/plasma-arcs.test.mjs. A sum would not have shown it: it hardly changes.
const elsewhere={'pulse 33':[270,[],0],'pulse 5':[270,[],0],'pulse 17':[270,[],0],
  'plasma 7':[2017,['2,-18,9','3,25,12','6,26,-27'],4],'plasma 17':[2016,['6,26,-27','7,-38,-23'],13],
  'plasma 5':[1998,['2,26,5','3,-22,13','3,-15,14','4,19,-10','4,39,-6','9,41,-18','11,28,29'],10]};
test('the complete effect has the light of its layers cell by cell, and another colour only in the places written down here',()=>{
  for(const name of ['pulse','pulse-smoke','plasma'])for(const seed of effects[name].seeds.slice(0,3)){
    const [was,now]=forms.map(form=>{
      const sum=createBundlePlayer(boltBundle(name,seed,form)),whole=boltDrawing(name,'whole',seed,form),places=new Map();
      let checked=0;
      for(let n=0;n<effects[name].length;n++){
        const f=whole.read(n),b=sum.render(n);
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          const u=x+b.ox+whole.x,v=y+b.oy+whole.y;
          if(u<0||v<0||u>=f.w||v>=f.h)continue;
          checked++;
          if(f.light[v*f.w+u]!==b.light[y*b.w+x])assert.fail([name,form,seed,'F'+n,x,y].join(' '));
          if(f.color[v*f.w+u]!==b.color[y*b.w+x])places.set([n,x+b.ox,y+b.oy].join(),f.color[v*f.w+u]+'/'+b.color[y*b.w+x]);
        }
      }
      assert.ok(checked>4e5,name+' '+checked);
      return places;
    });
    const added=[...now.keys()].filter(at=>!was.has(at)),gone=[...was.keys()].filter(at=>!now.has(at));
    assert.deepEqual([was.size,added,gone.length],elsewhere[name.split('-')[0]+' '+seed],name+' '+seed);
    // Where both have it, it is the same difference.
    for(const [at,pair] of now)if(was.has(at))assert.equal(pair,was.get(at),[name,seed,at].join(' '));
  }
});

const without=(doc,version)=>{
  const back=structuredClone(doc);
  for(const cue of back.cues)if(cue.options.edition===version)setEdition(cue.options,undefined);
  return back.cues;
};
test('in a file of layers the current, the bolt and the smoke are chosen and taken back by themselves, in every one of four or eight states',()=>{
  const states={'charge-bolt':4,'charge-smoke':4,'charge-both':8,'thunder-bolt':4,'pulse-smoke':4};
  assert.deepEqual(names.filter(name=>effects[name].beside),Object.keys(states));
  assert.ok(five.every(name=>!Object.keys(pairs(name)).length));
  for(const [name,many] of Object.entries(states)){
    const {edition,layer,source,beside}=effects[name],parts=[{part:'rest',layer,edition},...beside],all=Object.keys(pairs(name)),prints={};
    assert.equal(all.length,many);
    assert.equal(new Set(Object.values(pairs(name))).size,many);
    for(const form of all){
      const doc=pairDocument(name,17,form),again=parseGuidedDocument(serializeGuidedDocument(doc)),chosen=form==='both'?parts.map(p=>p.part):form.split('-');
      assert.deepEqual(again,doc);
      assert.deepEqual(again.cues.map(cue=>[cue.effect,cue.options.edition]).sort(),parts.map(p=>[partId(source,p.layer),chosen.includes(p.part)?p.edition:undefined]).sort(),name+' '+form);
      prints[form]=Object.fromEntries(compileGuidedDocument(doc).recipe.assets.map(({project},i)=>[parts.find(p=>partId(source,p.layer)===doc.cues[i].effect).part,drawn(project,3)]));
      // Without one of them it is the file that never had it.
      for(const p of parts.filter(p=>chosen.includes(p.part))){
        const left=chosen.filter(c=>c!==p.part),other=!left.length?'none':left.length===parts.length?'both':left.join('-');
        assert.deepEqual(without(doc,p.edition),pairDocument(name,17,other).cues,[name,form,p.part].join(' '));
      }
    }
    // The picture of a layer is one of two, whatever stands beside it.
    for(const p of parts)assert.deepEqual(new Set(all.map(form=>prints[form][p.part])).size,2,name+' '+p.part);
    for(const p of parts)for(const form of all)assert.equal(prints[form][p.part]===prints.none[p.part],!(form==='both'||form.split('-').includes(p.part)),[name,form,p.part].join(' '));
    const files=[...all.map(form=>boltFile(name,'pair',17,form)),...forms.flatMap(form=>['whole','smoke'].map(kind=>boltFile(name,kind,17,form)))];
    assert.equal(new Set(files).size,files.length,files.join());
    assert.ok(forms.every(form=>!files.includes(boltFile(name.split('-')[0],'whole',17,form))),files.join());
  }
  const all=names.flatMap(name=>[...forms.flatMap(form=>[['whole',form],...effects[name].beside?[]:[['smoke',form]]]),...Object.keys(pairs(name)).map(form=>['pair',form])].map(([kind,form])=>[boltFile(name,kind,17,form),boltDocument(name,kind,17,form).name]));
  for(const k of [0,1])assert.equal(new Set(all.map(v=>v[k])).size,all.length,all.map(v=>v[k]).sort().join('\n'));
});

test('all layers of the charge and of the thunderclap keep the clock of the original, and one taken back leaves the others: eight states each, those with the unconfirmed smoke too',()=>{
  // The smoke of the thunderclap is under review and on no page of this bundle. A file that
  // holds it still has to work with the new current and with the confirmed bolt.
  assert.ok(!names.some(name=>effects[name].beside?.some(o=>o.edition==='winding-haze'))&&!Object.keys(effects).some(name=>/thunder.*smoke/.test(name)));
  for(const [name,count,versions] of [['charge',13,{crackle:'clinging-sparks',stroke:'flung-bolts-lit','sim-smoke':'spent-haze'}],['thunder',15,{crackle:'fading-sparks',stroke:'clapped-bolts-lit','sim-smoke':'winding-haze'}]]){
    const base=boltDocument(name,'whole',17,'original'),{source}=effects[name],keys=Object.keys(versions),prints=[];
    assert.deepEqual([base.cues.length,base.cues.filter(cue=>cue.options.timing==='original').length,base.cues.filter(cue=>cue.options.edition).length],[count,count,0]);
    const at=Object.fromEntries(keys.map(key=>[key,base.cues.findIndex(cue=>cue.effect===partId(source,key))]));
    assert.ok(Object.values(at).every(i=>i>=0));
    for(let state=0;state<8;state++){
      const doc=structuredClone(base);
      keys.forEach((key,i)=>{if(state>>i&1)setEdition(doc.cues[at[key]].options,versions[key]);});
      const again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.deepEqual(again,doc);
      // A layer is drawn from its own version alone.
      const {recipe}=compileGuidedDocument(again);
      prints.push(keys.map(key=>drawn(recipe.assets[at[key]].project,3)));
      if(!state)prints.others=recipe.assets.filter((_,i)=>!Object.values(at).includes(i)).map(({project})=>drawn(project,6));
      else if(state===7)assert.deepEqual(recipe.assets.filter((_,i)=>!Object.values(at).includes(i)).map(({project})=>drawn(project,6)),prints.others);
    }
    prints.slice(0,8).forEach((row,state)=>row.forEach((print,i)=>assert.equal(print===prints[0][i],!(state>>i&1),[name,state,keys[i]].join(' '))));
    prints.slice(0,8).forEach((row,state)=>row.forEach((print,i)=>assert.equal(print,prints[state>>i&1?7:0][i],[name,state,keys[i]].join(' '))));
    // Drawn as one bundle, a state is the original wherever none of its layers has something new.
    const player=state=>createBundlePlayer({...newBundle(),timing:'original',options:{seed:17},layers:materialCatalog.filter(p=>p.source===source).map(p=>{const made=newMaterialLayer(p.id),key=p.id.split('#')[1];if(state>>keys.indexOf(key)&1&&keys.includes(key))setEdition(made,versions[key]);return made;})});
    const plain=player(0),current=player(1),every=player(7),rest=player(6);
    for(const n of effects[name].shown){
      const [a,b,c,d]=[plain,current,every,rest].map(p=>copy(p.render(n))),alone=forms.map(form=>boltDrawing(name,'smoke',17,form)).map(q=>({...copy(q.read(n)),x:q.x,y:q.y}));
      const touched=(f,x,y)=>{const u=x+f.x,v=y+f.y;return u>=0&&v>=0&&u<f.w&&v<f.h&&(f.color[v*f.w+u]>>>24||f.light[v*f.w+u]);};
      let own=0;
      for(const [p,q] of [[a,b],[d,c]])for(let i=0;i<p.color.length;i++)if(p.color[i]!==q.color[i]||p.light[i]!==q.light[i]){
        own++;
        const x=i%p.w+plain.view.left,y=Math.floor(i/p.w)+plain.view.top,f=plain.render(n);
        if(!alone.some(l=>touched(l,i%p.w+f.ox,Math.floor(i/p.w)+f.oy)))assert.fail([name,'F'+n,x,y].join(' '));
      }
      assert.ok(own>0||!alone[0].color.some(Boolean),[name,'F'+n,own].join(' '));
    }
  }
});

test('choosing the current of the pulse alone brings no version of its smoke with it, and none of another layer',()=>{
  const touched=(name,layers,pass)=>{
    const {source}=effects[name],set=new Set(),style=editionStyle(source,layers.map(([key,edition])=>({id:source+'#'+key,edition})),{seed:17});
    style(new Proxy({},{set:(target,key,value)=>{set.add(key);target[key]=value;return true;}}),pass,.4);
    return [...set];
  };
  for(const name of five){
    const {source,layer,edition}=effects[name],[key,offered]=restCalls[source];
    assert.equal(key,layer);
    for(const pass of new Set(['stream',...materialCatalog.filter(p=>p.source===source).map(p=>p.id.split('#')[1])]))assert.deepEqual(touched(name,[[layer,edition]],pass),pass===layer?[offered]:[],name+' '+pass);
  }
  // The smoke is a hand on the particles, all of which the original draws in one stream.
  const [current,smoke]=[['stroke-arc','crawling-arcs'],['sim-smoke','dying-charge']];
  assert.deepEqual([[current],[smoke],[current,smoke]].map(layers=>['stream','stroke-arc'].map(pass=>touched('pulse',layers,pass))),[[[],['arcs']],[['particles'],[]],[['particles'],['arcs']]]);
  // The same as a picture and as text: the smoke of the pulse is the original's in the one and the confirmed one in the other.
  const text=upstreamBundles.find(b=>b.id==='pixelfx-scifi-emp-blast').source,[alone,hazy,together]=['crawling-arcs','dying-charge',both].map(v=>editionSource('pixelfx-scifi-emp-blast',text,v));
  assert.ok(alone.includes('restArcs')&&!hazy.includes('restArcs')&&together.includes('restArcs'));
  const smoking=hazy.split('\n').filter(line=>!text.includes(line)&&line.trim().length>20);
  assert.ok(smoking.length>3&&smoking.every(line=>together.includes(line))&&smoking.filter(line=>alone.includes(line)).length<smoking.length*.2);
});

test('no seed is cut off, the preview shows all of it, and the window of the comparison too',()=>{
  for(const name of five){
    for(const seed of [...effects[name].seeds,2,9,37,999999]){
      const [a,b]=forms.map(form=>boltDrawing(name,'smoke',seed,form));
      for(const [from,to] of effects[name].spans)for(let n=from;n<=to;n++){
        const p=edges(a.read(n)),q=edges(b.read(n));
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
      return {odd:odd[1]/odd[0],cells:odd[0],hue:light[0]/light[1]};
    },now=read(effects[name].edition),was=read();
    // Red is the lowest byte. The current is redder nowhere than the original where that is
    // blue, and red wherever that is. The plasma has two palettes, one of which stays violet.
    assert.ok(now.cells>40&&Math.abs(now.odd-was.odd)<(name==='plasma'?.45:.02),[name,!!palette,now.odd,was.odd,now.cells].join(' '));
    assert.ok(Math.abs(now.hue/was.hue-1)<.03,[name,!!palette,now.hue,was.hue].join(' '));
  }
});

test('open, save, go back and export, as a layer and as a complete effect',()=>{
  for(const name of names)for(const kind of effects[name].beside?['whole']:['smoke','whole']){
    const {whole,edition,kinds,beside=[]}=effects[name],doc=boltDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc)),one=kind==='smoke'||kinds.whole;
    assert.deepEqual(again,doc);
    const at=doc.cues.findIndex(({options:o})=>o.edition&&[whole?.candidate,edition].includes(o.edition));
    assert.ok(at>=0&&doc.seed===17&&doc.cues.length===(one?1:effects[name].layers),name+' '+kind);
    // In a file of all layers those beside the current have their confirmed versions.
    assert.deepEqual(doc.cues.filter((_,i)=>i!==at).flatMap(cue=>cue.options.edition??[]).sort(),one?[]:beside.map(o=>o.edition).sort());
    const back=structuredClone(doc);
    setEdition(back.cues[at].options,kind==='whole'?whole?.original:undefined);
    assert.deepEqual(back.cues,boltDocument(name,kind,17,'original').cues,name+' '+kind);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[at].project);
    assert.deepEqual([now.width,now.height,now.fps,now.duration,now.pivot,now.provenance?.renderOffset],[old.width,old.height,old.fps,old.duration,old.pivot,old.provenance?.renderOffset]);
    const [a,b]=[old,now].map(project=>buildAtlas(project));
    assert.deepEqual([b.width,b.height,b.stats.clippedFrames],[a.width,a.height,a.stats.clippedFrames]);
    assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k])&&a.width<=4096&&a.height<=4096,name+' '+[a.width,a.height]);
  }
});

test('the packaged text fits a composition, holds the current once, and refuses a changed original',()=>{
  for(const [name,versions] of [['pulse',['crawling-arcs',both]],['plasma',['relit-plasma']]])for(const version of versions){
    const {kinds:{whole},source}=effects[name],{source:text}=upstreamBundles.find(b=>b.id===whole),made=editionSource(whole,text,version),calls=restCalls[source][2];
    assert.ok(Buffer.byteLength(made)<=COMPOSITION_LIMITS.childSourceBytes,name+' '+Buffer.byteLength(made));
    assert.equal(made.split('const restArcs=').length,2);
    assert.equal(made.split('restArcs(p, ').length-1,calls.filter(([,to])=>to.includes('OFFER(')).length,name);
    for(const [from] of calls){
      assert.equal(text.split('\n').filter(line=>line.startsWith(from)).length,1,from);
      assert.throws(()=>editionSource(whole,text.replace(from,'void 0;'),version),/달라졌습니다/);
    }
  }
  // A line that is none of those is left as it is.
  for(const source of Object.keys(restCalls))assert.equal(restLine(source,'  const a=1;','x('),undefined);
});

test('nothing in the drawing knows a certain seed or the number of a frame',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/short-arcs.js',import.meta.url),'utf8'),body=text.slice(text.indexOf('export function'),text.indexOf('const before=')).replace(/\/\/.*/g,'');
  assert.ok(!/Math\.random|Date\.|\bframe\b/.test(body));
  assert.ok(!/seed\s*(===?|!==?|<|>|%)|\bf\s*(===|!==|==)\s*\d|\[\s*\d+(,\s*\d+)*\]\.includes/.test(body));
  // The seed is only ever handed on to the generator.
  for(const line of body.match(/[^;\n]*\bseed\b[^;\n]*/g))assert.ok(/rng\([^)]*seed|new Rng\(seed|part\(seed|=\(\.\.\.key\)|\(p,|\[seed,f,r,k\]=more|rng\(a\.seed/.test(line),line);
});
