// The third bundle of the fire family: the ring that runs along the floor, what a pillar
// sheds, the tongues at the edge of a breath, the tail of a fireball and what the big
// explosion throws out. All are confirmed as versions. A document that names one
// draws it, and the original stays what everything else draws. The pillar, the breath and
// the big explosion have versions of other layers already. Those stay what they were, and
// one can be taken without the other.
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
import {noise,P,Particles,PF} from '../upstream/src/core/index.js';
import {resolveOptions} from '../upstream/src/core/fx.js';
import {BACK_LAYERS,flameTongue,LAYERS} from '../upstream/src/fx/fire/_lib.js';
import * as pillar from '../upstream/src/fx/fire/flame-pillar.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionRoom,editionSource,editionStyle,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {createPart,materialFrame} from '../src/effects/material-parts/index.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {pillarRun,ringRun} from '../src/effects/material-parts/tongue-runs.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {area,backs,edges,effects,fireBundle,fireDrawing,forms,layerId,pairDocument,pairs,picture,reach,round,thin} from '../tools/fire-batch-3/drawings.js';
import {fireDocument,fireFile} from '../tools/fire-batch-3/review.js';
import {views} from '../tools/fire-batch-3/views.js';

const before=JSON.parse(readFileSync(new URL('fixtures/fire-batch-3-original.json',import.meta.url)));
const names=Object.keys(effects),five=names.filter(name=>!effects[name].beside),beside=names.filter(name=>effects[name].beside),base=name=>name.split('-')[0];
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
const differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);
function drawn(project,step=2){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n+=step){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}
const both=(name,kind,seed)=>forms.map(form=>fireDrawing(name,kind,seed,form));
// The ways the big explosion can be looked at, and the complete effect of the others.
const wholes=name=>effects[name].ways?['file','whole']:['whole'];
const last=name=>Math.min(effects[name].length-1,effects[name].last);
// A layer as the original draws it, with something else to do whenever one of its passes opens.
function layer(source,key,seed,pass=()=>{}){
  const fx=createPart(source,key,{seed,stylePass:pass}),frame=materialFrame(source);
  let n=0;
  return at=>{
    for(;n<at;n++)fx.update(1/30);
    frame.color.fill(0);frame.light.fill(0);
    fx.draw(frame);
    return frame;
  };
}

test('the originals, saved work and every version there was draw what they drew',()=>{
  for(const [id,expected] of Object.entries(before.cues))assert.equal(sha(JSON.stringify(createGuidedCue(id))),expected,id);
  for(const [key,expected] of Object.entries(before.prints)){
    const [id,seed,edition]=key.split(' '),cue=createGuidedCue(id);
    if('seed' in cue.options)cue.options.seed=Number(seed);
    if(edition)setEdition(cue.options,edition);
    assert.equal(drawn(createCatalogCueProject(cue,5)),expected,key);
  }
  for(const [name,{saved,drawn:expected}] of Object.entries(before.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,3)),expected,name);
  }
  const known=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:edition})=>[id+' '+edition,sha(editionSource(id,source,edition))]));
  assert.deepEqual(Object.fromEntries(known.filter(([key])=>Object.hasOwn(before.texts,key))),before.texts);
  // The ring and the fireball have one each, the breath one for each of its four states and
  // the pillar one for each of its eight. The four of the jet came later with its end, and four of
  // lightning with the first bolts, and four more with their second drawing. The plasma has
  // two and the electric pulse two of the small currents after them, and four effects of ice one each.
  // The blizzard and the spikes have one more after that, then the shattered block two and the
  // lance three. Then came the water: the breaking wave three, and three effects one each.
  // The wind came after it: the blizzard two more, the tornado three and the leaf storm one. Then
  // came the earth: the ground slam two, and four effects one each. Then came the magic, five one each,
  // then the energy, four one each, and last the second drawings: the tornado three, the dirt
  // explosion, the bolts and the magic circle one each.
  assert.deepEqual(known.map(([key])=>key).filter(key=>!Object.hasOwn(before.texts,key)).map(key=>key.split(' ')[0]).sort(),
    [...Array(2).fill('pixelfx-arcane-arcane-missiles'),...Array(2).fill('pixelfx-arcane-magic-circle-cast'),'pixelfx-arcane-mana-burst','pixelfx-arcane-orb','pixelfx-arcane-spell-charge',
      ...Array(2).fill('pixelfx-explosions-dirt-explosion'),'pixelfx-explosions-implosion',...Array(4).fill('pixelfx-fire-fire-breath'),'pixelfx-fire-fire-ring',...Array(8).fill('pixelfx-fire-flame-pillar'),...Array(4).fill('pixelfx-fire-flamethrower'),'pixelfx-fireball',
      ...Array(4).fill('pixelfx-ice-blizzard-vortex'),...Array(3).fill('pixelfx-ice-ice-lance'),...Array(3).fill('pixelfx-ice-ice-shatter'),...Array(2).fill('pixelfx-ice-ice-spikes'),'pixelfx-ice-icicle-fall',
      ...Array(2).fill('pixelfx-impacts-ground-slam'),'pixelfx-impacts-heavy-landing','pixelfx-impacts-shield-block',
      ...Array(2).fill('pixelfx-lightning-spark-arc'),...Array(2).fill('pixelfx-lightning-tesla-coil'),...Array(4).fill('pixelfx-lightning-zap-hit'),'pixelfx-nature-earth-spike','pixelfx-nature-leaf-storm','pixelfx-nature-quake',...Array(6).fill('pixelfx-nature-tornado'),...Array(2).fill('pixelfx-plasma-explosion'),'pixelfx-projectiles-energy-disc',...Array(2).fill('pixelfx-scifi-emp-blast'),'pixelfx-scifi-teleporter-pad',
      'pixelfx-water-geyser','pixelfx-water-splash','pixelfx-water-water-jet',...Array(3).fill('pixelfx-water-wave-crash')]);
});

test('the list of its own effect offers each and no other list does, and none is chosen by itself',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  const mine=[...new Set(names.flatMap(name=>[effects[name].edition,...effects[name].whole?[effects[name].whole.candidate]:[]]))];
  assert.equal(mine.length,5+7+3);
  assert.ok(!ids.some(id=>draftsFor(id).some(e=>mine.includes(e.id))));
  assert.ok(Object.values(effects).every(e=>e.confirmed===true));
  const own=five.flatMap(name=>[layerId(name),...Object.values(effects[name].kinds)]);
  assert.equal(own.length,14);
  assert.deepEqual(ids.filter(id=>editionsFor(id).some(e=>mine.includes(e.id))).sort(),own.sort());
  for(const name of names){
    const {kinds,edition,title,whole}=effects[name];
    // A layer has its own drawing alone. What holds two is only there for a complete effect.
    for(const id of [layerId(name),kinds.smoke])assert.deepEqual(editionsFor(id).map(e=>[e.id,e.label]),[[edition,title]],id);
    if(kinds.whole)for(const id of [edition,...whole?[whole.candidate]:[]])assert.ok(editionsFor(kinds.whole).some(e=>e.id===id),name);
    for(const e of editionsFor(kinds.whole??kinds.smoke).filter(e=>mine.includes(e.id)))assert.ok(e.hint&&!/검토|선택판|추천/.test(e.label+e.hint),e.id);
    for(const id of Object.values(kinds))assert.ok(!('edition' in createGuidedCue(id).options));
    assert.ok(!('edition' in newMaterialLayer(layerId(name))));
  }
  // The big explosion has no complete effect that could be drawn in one of them.
  assert.deepEqual(names.filter(name=>!effects[name].kinds.whole),['big','big-plume','big-smoke','big-plume-smoke']);
  for(const name of five)for(const other of five)if(other!==name){
    const doc=fireDocument(other,'smoke',17,'original');
    doc.cues[0].options.edition=effects[name].edition;
    assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,other+' '+name);
  }
  // Every state the complete effect had before this bundle, the original included, stands on
  // the left of one page, and no page is left over.
  for(const name of ['pillar','breath']){
    const id=effects[name].kinds.whole,had=[undefined,...[...editionsFor(id),...draftsFor(id)].map(e=>e.id).filter(e=>!mine.includes(e))];
    const [left,right]=forms.map(form=>names.filter(n=>base(n)===name).map(n=>fireDocument(n,'whole',17,form).cues[0].options.edition));
    assert.deepEqual([...left].sort(),[...had].sort(),name);
    assert.ok(right.every(e=>mine.includes(e))&&new Set(right).size===right.length,name);
  }
});

test('the comparison shows what the editor shows for the same work file, cell by cell',()=>{
  for(const [k,name] of names.entries())for(const form of forms){
    // Of the big explosion that is the file of sixteen layers, which the page shows first.
    const kind=wholes(name)[0],seed=effects[name].seeds[k%3],{recipe,scenario}=compileGuidedDocument(fireDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=fireDrawing(name,kind,seed,form);
    for(let n=k%7;n<effects[name].length;n+=effects[name].ways?14:9)for(const back of Object.keys(backs)){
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

test('the big explosion has two pictures that are not taken for each other',()=>{
  // The file still holds sixteen layers and leaves out the six it always has. All 22 are
  // the other picture. What is new in the file is new in both.
  const left=['flare','shell','rings','trails','ash','pool'].map(key=>'extracted-big-explosion-'+key);
  const all=materialCatalog.filter(p=>p.source==='explosions/big-explosion').map(partEffectId);
  assert.equal(all.length,22);
  for(const name of names.filter(name=>base(name)==='big')){
    const {ways,layer:key}=effects[name];
    assert.deepEqual(Object.keys(ways),['file','whole']);
    assert.ok(ways.file.includes('16층')&&ways.file.includes('내려받은 파일과 같은')&&ways.whole.includes('22재료')&&ways.whole.includes('파일과 다른'));
    for(const form of forms){
      const {cues}=fireDocument(name,'whole',11,form);
      assert.equal(cues.length,16);
      assert.deepEqual(all.filter(id=>!cues.some(cue=>cue.effect===id)).sort(),[...left].sort());
      // The ninth of them, as before: the fire keeps its place among the layers.
      assert.equal(cues.findIndex(cue=>cue.effect==='extracted-big-explosion-'+key),8);
      const [file,whole]=['file','whole'].map(kind=>fireDrawing(name,kind,11,form));
      for(const n of [4,28,44]){
        const f=copy(file.read(n)),g=whole.read(n);
        let same=0,apart=0;
        for(let y=-200;y<4;y++)for(let x=-100;x<100;x++)f.color[(y+file.y)*f.w+x+file.x]===g.color[(y+whole.y)*g.w+x+whole.x]?same++:apart++;
        assert.ok(apart>300&&same>apart,name+' '+form+' F'+n+' '+[same,apart]);
      }
    }
  }
  assert.ok(names.filter(name=>effects[name].ways).every(name=>base(name)==='big'));
});

test('the runs beside the ring and the pillar hold the fires of the original, in every frame',()=>{
  // The ring keeps its flames to itself. Its own tongue, drawn from what the run says, has to
  // give the picture of the layer, cell by cell.
  const cool=[[1,1,7],[.7,.8,6],[.4,.55,5]];
  for(const seed of [...effects.ring.seeds,940]){
    const run=ringRun({seed}),painters=[];
    // The passes of the layer give the painter, and the run is drawn in a layer kept empty.
    const real=layer('fire/fire-ring','flame-tongue',seed),mine=layer('fire/fire-ring','flame-tongue',seed,(view,key,t)=>{
      if(key!=='flame-tongue')return;
      const {list,H}=run(t,view.layer==='back'),p={px:view.px.bind(view)},NZ=(rate,seed=0,off=0)=>noise(t*rate+off,seed);
      view.px=()=>{};
      painters.push(list.length);
      for(const s of list){
        const u=s.age/s.life,fade=1-Math.pow(Math.max(0,(u-.1)/.9),1.3),h=s.h*s.rise*fade*(.85+.15*noise(t*3.3,s.n))*(1+.5*Math.max(0,noise(t*2.6,s.n+70)-.55));
        flameTongue(p,s.x,s.y,h,s.w*(.6+.4*fade),NZ(2.2,s.n+40)*1.5-s.x*.02,NZ,s.n,H,u<.3?s.back?BACK_LAYERS:LAYERS:u<.65?BACK_LAYERS:cool);
      }
    });
    let cells=0;
    for(let n=0;n<117;n++){
      const a=copy(real(n)),b=mine(n);
      assert.equal(differ(a.color,b.color),0,'ring '+seed+' F'+n);
      cells+=area(a);
    }
    assert.ok(cells>10000&&Math.max(...painters)>50,[seed,cells,Math.max(...painters)].join(' '));
  }
  // The particles of the pillar are looked at in the original while it runs.
  const own=Particles.prototype.update;
  let seen,count=0;
  try{
    Particles.prototype.update=function(dt){seen=this;return own.call(this,dt);};
    for(const seed of [...effects.pillar.seeds,940]){
      const fx=pillar.create(resolveOptions(pillar.meta,{seed})),run=pillarRun({seed}),fires=list=>list.filter(q=>q.k===P.FIRE).map(q=>[q.x,q.y,q.vx,q.vy,q.life,q.max,q.size,q.seed,q.delay,q.flag]);
      for(let n=1;n<150;n++){
        for(let i=0;i<4;i++)fx.update(1/30/4);
        const a=fires(seen.list),b=fires(run(n/30).list);
        assert.deepEqual(b,a,'pillar '+seed+' F'+n);
        count+=a.length;
      }
    }
  }finally{Particles.prototype.update=own;}
  assert.ok(count>5000,String(count));
});

test('only the flames change: not the light, not the time before or after them, not the other layers',()=>{
  for(const name of five)for(const seed of effects[name].seeds.slice(0,4)){
    const layers=both(name,'smoke',seed),pictures=wholes(name).map(kind=>both(name,kind,seed)),{length,hit}=effects[name];
    let changed=0;
    for(let n=0;n<length;n+=n>=hit&&n<hit+12?1:4){
      const [a,b]=layers.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.light,b.light),0,said);
      changed+=differ(a.color,b.color)>0;
      // Where the original has nothing burning, neither has the new drawing.
      if(n<=hit||n>last(name))assert.equal(differ(a.color,b.color),0,said);
      for(const two of pictures){
        const [p,q]=two.map(d=>copy(d.read(n)));
        assert.equal(differ(p.light,q.light),0,said);
        if(n<=hit||n>last(name))assert.equal(differ(p.color,q.color),0,said);
        const lies=(d,f,x,y)=>{const u=x+d.x,v=y+d.y;return u>=0&&v>=0&&u<f.w&&v<f.h&&f.color[v*f.w+u]>>>24>0;};
        p.color.forEach((c,i)=>{
          if(c===q.color[i])return;
          const x=i%p.w-two[0].x,y=Math.floor(i/p.w)-two[0].y;
          if(!lies(layers[0],a,x,y)&&!lies(layers[1],b,x,y))assert.fail(said+' '+[x,y]);
        });
      }
    }
    assert.ok(changed>8,name);
  }
});

test('what else is in the layer of the pillar and of the big explosion is asked for with the same words',()=>{
  // The pillar's layer also holds the dots of the ring on the floor.
  for(const seed of effects.pillar.seeds.slice(0,4)){
    const lists=[[],[]],own=editionStyle('fire/flame-pillar',[{id:layerId('pillar'),edition:'torn-column'}],{seed});
    const read=lists.map((list,i)=>layer('fire/flame-pillar','pixels',seed,(view,key,t)=>{
      // The original's painter is told of every dot, whoever draws in between.
      const finish=i?own(view,key,t):undefined;
      if(key!=='pixels'||view.layer==='back')return finish;
      const dot=view.dot;
      view.dot=function(...args){list.push(args);return dot.apply(this,args);};
      return finish;
    }));
    let dots=0;
    for(let n=0;n<150;n++){
      for(const list of lists)list.length=0;
      const [a,b]=read.map(draw=>copy(draw(n)));
      assert.deepEqual(lists[1],lists[0],seed+' F'+n);
      dots+=lists[0].length;
      assert.equal(differ(a.light,b.light),0);
    }
    assert.ok(dots>200,String(dots));
  }
  // The list of the big explosion's layer loses the thrown fires and no other. The ones that
  // burn on the floor afterwards are flagged as lying behind. They come in a layer of their
  // own, so here a few are put into the list by hand.
  const {source,edition}=effects.big;
  for(const seed of effects.big.seeds.slice(0,4)){
    const own=editionStyle(source,[{id:layerId('big'),edition}],{seed});
    let taken=0,kept=0;
    const read=layer(source,'fire',seed,(view,key,t)=>{
      const made=own(view,key,t);
      if(key!=='fire')return made;
      const {fires}=view,mine=q=>q.k===P.FIRE&&!(q.flag&PF.BACK);
      view.fires=(all,FR)=>{
        const list=all.flatMap((q,i)=>i%9?[q]:[q,{...q,flag:q.flag|PF.BACK},{...q,k:P.EMBER}]),given=list.slice(),states=given.map(q=>JSON.stringify(q)),rest=fires(list,FR);
        assert.deepEqual(rest,given.filter(q=>!mine(q)));
        assert.ok(rest.every(q=>given.includes(q)));
        // And not one of them is changed by being drawn.
        assert.deepEqual(list,given);
        assert.deepEqual(given.map(q=>JSON.stringify(q)),states);
        taken+=given.length-rest.length;kept+=rest.length;
        assert.ok(all.every(mine));
        return [];
      };
      return made;
    });
    for(let n=0;n<90;n++)read(n);
    assert.ok(taken>1000&&kept>100,[seed,taken,kept].join(' '));
  }
});

test('the versions there were stand beside the new fire as they are, chosen and taken back one by one',()=>{
  for(const name of beside){
    const {source,layer:key,edition,beside:others,whole,length,hit,ways}=effects[name],id=k=>'extracted-'+source.split('/')[1]+'-'+k;
    const pair=Object.fromEntries(Object.keys(pairs).map(form=>{
      const doc=pairDocument(name,17,form),again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.deepEqual(again,doc);
      const of=k=>again.cues.find(cue=>cue.effect===id(k)).options.edition;
      assert.equal(of(key),form==='fire'||form==='both'?edition:undefined,name+' '+form);
      for(const o of others)assert.equal(of(o.layer),form==='beside'||form==='both'?o.edition:undefined,name+' '+form);
      assert.equal(again.cues.length,ways?16:others.length+1);
      assert.equal(again.cues.filter(cue=>'edition' in cue.options).length,{none:0,fire:1,beside:others.length,both:others.length+1}[form]);
      return [form,again];
    }));
    // Taking back one of both leaves the other, and taking back both leaves the original.
    const without=(doc,...editions)=>{
      const back=structuredClone(doc);
      for(const cue of back.cues)if(editions.includes(cue.options.edition))setEdition(cue.options,undefined);
      return back.cues;
    };
    assert.deepEqual(without(pair.both,edition),pair.beside.cues);
    assert.deepEqual(without(pair.both,...others.map(o=>o.edition)),pair.fire.cues);
    assert.deepEqual(without(pair.both,edition,...others.map(o=>o.edition)),pair.none.cues);
    // The same four of the complete effect. The big one has its file.
    const four=whole?[undefined,edition,whole.original,whole.candidate].map(e=>{
      const doc=fireDocument(base(name),'whole',17,'original');
      setEdition(doc.cues[0].options,e);
      const again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.equal(again.cues[0].options.edition,e);
      const project=compileGuidedDocument(again).recipe.assets[0].project,compiled=compileProject(project);
      return n=>copy(renderProject(project,n/30,{compiled,planesOnly:true}).frame);
    }):Object.keys(pairs).map(form=>{
      const {recipe,scenario}=compileGuidedDocument(pair[form]),show=prepareRecipePreview(recipe);
      return n=>copy(show(scenario.id,n/30,{...recipe.preview,planesOnly:true,includeFrame:true}).frame);
    });
    const alone=both(base(name),'smoke',17),place=fireDrawing(base(name),wholes(name)[0],17);
    let fires=0,more=0;
    for(let n=Math.max(4,hit+3);n<length;n+=ways?9:5){
      const [none,fire,old,all]=four.map(read=>read(n)),said=name+' F'+n;
      fires+=differ(none.color,fire.color)>0;more+=differ(none.color,old.color)>0;
      assert.equal(differ(none.light,fire.light)+differ(old.light,all.light),0,said);
      // What either alone leaves as it is, both leave as it is. Under thin smoke a colour can
      // be rounded another way, by one step and in single cells. And where the
      // fire hid something, or lay hidden behind it, the other version of it can show. Only
      // where one of the two fires lies, then.
      const lying=alone.map(d=>copy(d.read(n)));
      let rounded=0,bared=0;
      all.color.forEach((c,i)=>{
        const o=none.color[i];
        if(fire.color[i]!==o||old.color[i]!==o||c===o)return;
        if([0,8,16,24].every(k=>Math.abs((c>>>k&255)-(o>>>k&255))<=1))return void rounded++;
        bared++;
        const u=i%none.w-place.x+alone[0].x,v=Math.floor(i/none.w)-place.y+alone[0].y;
        if(!lying.some(f=>f.color[v*f.w+u]>>>24))assert.fail(said+' '+[u,v]);
      });
      assert.ok(rounded<=(ways?12:3)&&bared<=(base(name)==='breath'?60:6),said+' '+[rounded,bared]);
    }
    assert.ok(fires>3&&more>3,[name,fires,more].join(' '));
    // The two sides of the page differ in the fire and in nothing else.
    const documents=forms.map(form=>fireDocument(name,'whole',17,form));
    if(ways)assert.deepEqual(without(documents[1],edition),documents[0].cues);
    else assert.deepEqual(documents.map(doc=>doc.cues[0].options.edition),[whole.original,whole.candidate]);
    // None of its files has the name of another or of an original that it is not.
    const files=[...forms.flatMap(form=>['smoke','whole'].map(kind=>fireFile(name,kind,17,form))),...Object.keys(pairs).map(form=>fireFile(name,'pair',17,form))];
    assert.equal(new Set(files).size,8,files.join());
    assert.ok(!files.includes(fireFile(base(name),'whole',17,'original'))&&!files.includes(fireFile(base(name),'whole',17,'candidate')),files.join());
  }
});

test('a complete effect in the new version is the sum of its layers, as far as the original is',()=>{
  // Every flame of the breath goes where the original has its own, between the round parts.
  // Only the head of the fireball, which is not the same in its layer either, adds a few cells.
  const allowed={ring:0,pillar:0,breath:0,fireball:0};
  for(const name of names.filter(name=>effects[name].kinds.whole))for(const seed of effects[name].seeds.slice(0,effects[name].beside?1:3)){
    const sums=forms.map(form=>createBundlePlayer(fireBundle(name,seed,form))),whole=both(name,'whole',seed),fire=both(name,'smoke',seed);
    let checked=0;
    for(let n=1;n<effects[name].length;n+=effects[name].beside?7:3){
      const apart=forms.map((_,i)=>{
        const f=whole[i].read(n),b=sums[i].render(n),found=[];
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          const u=x+b.ox+whole[i].x,v=y+b.oy+whole[i].y;
          if(u<0||v<0||u>=f.w||v>=f.h)continue;
          checked++;
          if(f.color[v*f.w+u]!==b.color[y*b.w+x]||f.light[v*f.w+u]!==b.light[y*b.w+x])found.push([u-whole[i].x,v-whole[i].y].join());
        }
        return found;
      }),lies=(i,at)=>{
        const [x,y]=at.split(',').map(Number),d=fire[i],f=d.read(n),u=x+d.x,v=y+d.y;
        return u>=0&&v>=0&&u<f.w&&v<f.h&&f.color[v*f.w+u]>>>24>0;
      };
      // Some originals are not the exact sum of their layers either. Nothing is added to
      // that except where one of the two drawings lies.
      const had=new Set(apart[0]),more=apart[1].filter(at=>!had.has(at));
      assert.ok(more.every(at=>lies(0,at)||lies(1,at)),name+' '+seed+' F'+n+' '+more.slice(0,3));
      allowed[base(name)]=Math.max(allowed[base(name)],apart[1].length-apart[0].length);
    }
    assert.ok(checked>1e5,name);
  }
  assert.ok(allowed.fireball<=12&&['ring','pillar','breath'].every(name=>allowed[name]===0),JSON.stringify(allowed));
});

// The pieces a drawing falls into: how large a share the largest has, and how many times
// longer than wide they are, a large one counting for more.
function pieces({w,h,color},limit=100){
  const seen=new Uint8Array(w*h),found=[];
  color.forEach((c,first)=>{
    if(seen[first]||c>>>24<limit)return;
    const cells=[first];
    seen[first]=1;
    for(const i of cells)for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){
      const x=i%w+u,y=Math.floor(i/w)+v,k=y*w+x;
      if(x<0||y<0||x>=w||y>=h||seen[k]||color[k]>>>24<limit)continue;
      seen[k]=1;cells.push(k);
    }
    if(cells.length<8)return;
    const [mx,my]=[mean(cells.map(i=>i%w)),mean(cells.map(i=>Math.floor(i/w)))];
    let xx=0,yy=0,xy=0;
    for(const i of cells){const x=i%w-mx,y=Math.floor(i/w)-my;xx+=x*x;yy+=y*y;xy+=x*y;}
    const d=Math.hypot(xx-yy,2*xy);
    found.push([cells.length,Math.min(6,Math.sqrt((xx+yy+d)/(xx+yy-d+1e-6)))]);
  });
  const all=found.reduce((n,[k])=>n+k,0);
  return all?[100*Math.max(...found.map(([k])=>k))/all,found.reduce((n,[k,l])=>n+k*l,0)/all]:null;
}
test('about as much fire at the same time in the same place, in long pieces that hang together',()=>{
  // Of what is not the same in both: how much longer than wide, and how much in one piece.
  // The ring covers more of the floor than the single bars of the original did.
  const least={ring:[1.4,2,1.7],pillar:[1.2,1.08,1.4],breath:[1.03,1.05,1.4],fireball:[1.2,1.02,1.2],big:[1.2,.85,1.2]};
  for(const name of five){
    const {span,seeds}=effects[name],one=[[],[]],long=[[],[]],much=[[],[]],off=[];
    for(const seed of seeds){
      const two=both(name,'smoke',seed);
      for(let n=span[0];n<=span[1];n+=5){
        const [a,b]=two.map(d=>copy(d.read(n))),own=[[a,b],[b,a]].map(([f,g])=>({...f,color:f.color.map((c,i)=>c===g.color[i]?0:c)}));
        const at=own.map((f,i)=>{
          let x=0,y=0,k=0;
          f.color.forEach((c,j)=>{if(c>>>24>=40){x+=j%f.w;y+=Math.floor(j/f.w);k++;}});
          const found=pieces(f);
          much[i].push(area(i?b:a));
          if(found){one[i].push(found[0]);long[i].push(found[1]);}
          return k>60?[x/k,y/k]:null;
        });
        if(at[0]&&at[1])off.push([0,1].map(i=>at[1][i]-at[0][i]));
      }
    }
    const [a,b]=long.map(mean),[r,s]=one.map(mean),[p,q]=much.map(mean),[dx,dy]=[0,1].map(i=>mean(off.map(v=>v[i]))),said=[name,a,b,r,s,p,q,dx,dy].map(v=>typeof v==='number'?v.toFixed(1):v).join(' ');
    assert.ok(b>a*least[name][0]&&s>r*least[name][1]&&q>p*.72&&q<p*least[name][2]&&Math.abs(dx)<5&&Math.abs(dy)<6,said);
  }
});

// What the two pictures of a layer do not share.
const own=(a,b)=>[[a,b],[b,a]].map(([f,g])=>({...f,color:f.color.map((c,i)=>c===g.color[i]?0:c)}));
// A complete effect with other settings, and where the flames of one of its forms lie.
function set(name,edition,options){
  const made=createGuidedCue(effects[name].kinds.whole);
  Object.assign(made.options,{seed:17},options);
  if(edition)setEdition(made.options,edition);
  const project=createCatalogCueProject(made,1),compiled=compileProject(project);
  return n=>copy(renderProject(project,n/30,{compiled,planesOnly:true}).frame);
}

test('each has the colours of the palette it is given, and cools on the way',()=>{
  const blue=['#101a4a','#17308a','#1f51c9','#2d74f2','#3f98ff','#5cbcff','#8adcff','#bdf0ff','#ffffff'];
  for(const name of five){
    const id=effects[name].kinds.smoke,{edition,span,hit,loop}=effects[name],seen=[];
    for(const palette of [undefined,blue]){
      const make=e=>{
        const cue=createGuidedCue(id);
        Object.assign(cue.options,{seed:17,timing:'original'},palette?{palette:palette.slice(-cue.options.palette.length)}:{});
        cue.duration=effects[name].length/30;
        if(e)setEdition(cue.options,e);
        const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
        return n=>copy(renderProject(project,n/30,{compiled,planesOnly:true}).frame);
      },two=[make(),make(edition)];
      let cells=0,odd=0;
      for(let n=Math.max(hit+2,span[0]);n<=span[1];n+=5)for(const c of own(...two.map(read=>read(n)))[1].color){
        if(c>>>24<200)continue;
        const [r,,b]=[c&255,c>>8&255,c>>16&255];
        cells++;odd+=palette?b<r-8:r<b-8;
      }
      // The quality of the fireball mixes a few shades of its own.
      assert.ok(cells>400&&odd<=cells*.01,[name,cells,odd].join(' '));
      seen.push(two[1](Math.round(mean(span))));
    }
    assert.ok(differ(...seen.map(f=>f.color))>50,name);
    // The green in the colour falls from white over yellow to red as a fire cools.
    if(loop)continue;
    const green=[[0,.2],[.4,.6],[.8,1]].map(part=>mean(effects[name].seeds.flatMap(seed=>{
      const two=both(name,'smoke',seed),[from,to]=part.map(v=>Math.round(span[0]+(last(name)-4-span[0])*v)),found=[];
      for(let n=from;n<=to;n+=3)found.push(...[...own(...two.map(d=>copy(d.read(n))))[1].color].filter(c=>c>>>24>=128).map(c=>c>>8&255));
      return found.length?[mean(found)]:[];
    })));
    assert.ok(green[1]<green[0]&&green[2]<green[1]&&green[2]<green[0]-15,name+' '+green);
  }
});

test('the size and the speed of an effect reach the new drawing',()=>{
  // How far the flames that are new go to the left, up and to the right of all else.
  const bounds=(name,options,frames)=>{
    const two=[undefined,effects[name].edition].map(edition=>set(name,edition,options)),far=[1e9,1e9,-1e9];
    for(const n of frames){
      const f=own(...two.map(read=>read(n)))[1];
      f.color.forEach((c,i)=>{
        if(c>>>24<128)return;
        const x=i%f.w-f.w/2,y=Math.floor(i/f.w)-f.h/2;
        far[0]=Math.min(far[0],x);far[1]=Math.min(far[1],y);far[2]=Math.max(far[2],x);
      });
    }
    return far;
  };
  const wide=[60,92].map(reach=>bounds('ring',{reach},[24,32,40])).map(([l,,r])=>r-l);
  assert.ok(wide[1]-wide[0]>40&&wide[1]-wide[0]<80,String(wide));
  const high=[90,140].map(height=>bounds('pillar',{height},[30,40,50])[1]);
  assert.ok(high[0]-high[1]>30&&high[0]-high[1]<70,String(high));
  const far=[220,320].map(speed=>bounds('breath',{speed},[5,20,35])[2]);
  assert.ok(far[1]>far[0]+15,String(far));
  const behind=[80,120].map(speed=>bounds('fireball',{speed},[5,20,30])).map(([l])=>l);
  assert.ok(behind[1]<behind[0]-8,String(behind));
});

test('nothing jumps, and the breath and the fireball go round without a seam',()=>{
  const step=(a,b)=>{
    let n=0;
    a.color.forEach((v,i)=>{const w=b.color[i];if(v!==w)n+=Math.max(Math.abs((v>>>24)-(w>>>24)),...[0,8,16].map(k=>Math.abs((v>>k&255)-(w>>k&255))))/255;});
    return n;
  };
  for(const name of five)for(const seed of effects[name].seeds.slice(0,name==='big'?2:4)){
    const {loop,hit,length}=effects[name],[from,to]=loop?[0,length-1]:[hit+1,last(name)];
    const [old,now]=both(name,'smoke',seed).map(d=>{
      const list=Array.from({length:to-from+1},(_,n)=>copy(d.read(from+n)));
      return list.map((f,n)=>n||loop?step(f,list.at(n-1)):0);
    });
    // The step over the seam is one of the others.
    if(loop)assert.ok(now[0]<=Math.max(...now.slice(1))*1.05,[name,seed,now[0],Math.max(...now.slice(1))].join(' '));
    // The ring covers more than it did, so more of it changes too.
    const more=name==='ring'?1.5:1.15;
    assert.ok(mean(now)<mean(old)*more&&Math.max(...now)<Math.max(...old)*more,[name,seed,...[mean(old),mean(now),Math.max(...old),Math.max(...now)].map(Math.round)].join(' '));
  }
  // Both layers go on by themselves and are the same one round later.
  for(const name of ['breath','fireball'])for(const seed of [17,53]){
    const {source,layer:key,edition,length}=effects[name],make=()=>layer(source,key,seed,editionStyle(source,[{id:layerId(name),edition}],{seed})),[a,b]=[make(),make()];
    for(const n of [0,7,31]){
      const f=copy(a(n)),g=b(n+length);
      assert.ok(area(f)>100&&differ(f.color,g.color)<=area(f)*.01,[name,seed,'F'+n,area(f),differ(f.color,g.color)].join(' '));
    }
  }
});

test('a frame is the same whatever was drawn before it',()=>{
  for(const name of names)for(const kind of ['smoke',...wholes(name)]){
    const d=fireDrawing(name,kind,effects[name].seeds[1],'candidate'),{length,first}=effects[name],at=[first,Math.floor(length/3),length-1],before=at.map(n=>copy(d.read(n)));
    for(const i of [2,0,1,0,2]){
      const f=d.read(at[i]);
      assert.equal(differ(f.color,before[i].color)+differ(f.light,before[i].light),0,name+' '+kind+' F'+at[i]);
    }
  }
});

test('no seed is cut off, and the preview shows all of the default one',()=>{
  for(const name of five){
    for(const seed of [...before.far[name],999999]){
      const [a,b]=both(name,'smoke',seed);
      for(let n=0;n<=last(name);n+=2){
        const [p,q]=[a,b].map(d=>edges(d.read(n)));
        assert.ok(q.every((v,k)=>v<=p[k]),name+' '+seed+' F'+n+' '+[p,'|',q]);
      }
    }
    for(const timing of ['active','original']){
      const [plain,player]=[undefined,effects[name].edition].map(edition=>{
        const layer=newMaterialLayer(layerId(name));
        setEdition(layer,edition);
        return createBundlePlayer({...newBundle(),timing,layers:[layer]});
      }),{left,top,w,h}=player.view,[l,t,r,b]=editionRoom(layerId(name),effects[name].edition)??[0,0,0,0];
      assert.deepEqual(player.view,{left:plain.view.left-l,top:plain.view.top-t,w:plain.view.w+l+r,h:plain.view.h+t+b});
      const far=[plain,player].map(p=>{
        const far=[-99,-99,-99,-99];
        for(let n=0;n<p.frames;n++){
          const f=p.render(n);
          f.color.forEach((c,i)=>{
            if(!(c>>>24))return;
            const x=i%f.w,y=Math.floor(i/f.w);
            [left-x,top-y,x+1-left-w,y+1-top-h].forEach((v,k)=>{far[k]=Math.max(v,far[k]);});
          });
        }
        return far;
      });
      assert.ok(far[1].every((v,k)=>v<=Math.max(0,far[0][k])),name+' '+timing+' '+far.join(' | '));
    }
  }
});

test('the window of the comparison shows all there is, in the scenes that reach the farthest too',()=>{
  assert.deepEqual(Object.keys(views),names);
  for(const name of names){
    const {width,left,top,below}=views[name][1],near=views[name][4];
    for(const [seed,n] of before.borders[base(name)])for(const kind of [...wholes(name),...effects[name].beside?[]:['smoke']]){
      const window=[left,top,width-left,kind==='smoke'?Math.min(below,views[name][1].low??16):below],two=both(name,kind,seed);
      for(const d of two)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,reach(d,d.read(n)),'|',window].join(' '));
      assert.deepEqual([two[0].x,two[0].y],[two[1].x,two[1].y]);
    }
    // The other layers go farther than the fire does, and at another time.
    for(const seed of [5,17]){
      const d=fireDrawing(name,wholes(name)[0],seed,'candidate'),window=[left,top,width-left,below];
      for(let n=0;n<effects[name].length;n+=6)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,reach(d,d.read(n)),'|',window].join(' '));
    }
    assert.ok(near.left<=left&&near.width-near.left<=width-left&&near.top<=top&&near.below<=below,name);
  }
});

test('open, save, go back and export, as a layer and as a complete effect',()=>{
  const fits=[];
  for(const name of names)for(const kind of effects[name].beside?['whole']:['smoke','whole']){
    const {edition,whole,first,kinds,beside:others=[]}=effects[name],id=kind==='whole'&&whole?whole.candidate:edition,doc=fireDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    const index=doc.cues.findIndex(cue=>cue.options.edition===id),many=kind==='whole'&&!kinds.whole;
    assert.deepEqual([doc.seed,doc.cues.length,doc.cues.filter(cue=>'edition' in cue.options).length],[17,many?16:1,many?others.length+1:1]);
    const back=structuredClone(doc);
    setEdition(back.cues[index].options,kind==='whole'?whole?.original:undefined);
    assert.deepEqual(back.cues,fireDocument(name,kind,17,'original').cues);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[index].project);
    const [p,q]=[now,old].map(project=>copy(renderProject(project,first/30,{compiled:compileProject(project),planesOnly:true}).frame));
    assert.ok(differ(p.color,q.color)>0,name+' '+kind);
    assert.equal(differ(p.color,fireDrawing(name,many?'smoke':kind,17,'candidate').read(first).color),0,name+' '+kind);
    const [a,b]=[old,now].map(project=>{try{return buildAtlas(project);}catch(error){return error.message;}});
    if(typeof a==='string'){assert.equal(a,b);continue;}
    fits.push(name+' '+kind);
    assert.deepEqual([a.width,a.height,b.stats.clippedFrames],[b.width,b.height,a.stats.clippedFrames]);
    assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k]));
  }
  // A layer of the big explosion on the clock of the whole is too much for one sheet, the
  // original's as well, and is refused with the same words. All others give one.
  assert.deepEqual(fits,names.filter(name=>base(name)!=='big').flatMap(name=>[...effects[name].beside?[]:[name+' smoke'],name+' whole']));
});

test('the packaged text fits a composition and refuses a changed original',()=>{
  const call={ring:'for (const s of sites) {',pillar:'simDraw(p, ps, H, "front");',breath:'flameTongue(p, x, y + size * 0.3',fireball:'for (const [age, x, y, q] of fire) {'};
  for(const name of names.filter(name=>effects[name].kinds.whole)){
    const {kinds,edition,whole}=effects[name],id=whole?.candidate??edition,{source}=upstreamBundles.find(b=>b.id===kinds.whole),text=editionSource(kinds.whole,source,id);
    // It is counted in bytes there.
    assert.ok(Buffer.byteLength(text)<=COMPOSITION_LIMITS.childSourceBytes,name+' '+Buffer.byteLength(text));
    assert.ok(source.includes(call[base(name)]),name);
    assert.throws(()=>editionSource(kinds.whole,source.replaceAll(call[base(name)],'void 0;'),id),/달라졌습니다/);
  }
});

test('nothing in the drawing knows a seed or the number of a frame',()=>{
  // Every particle has a number of its own from the simulation, called seed there.
  for(const file of ['fire-tongues.js','tongue-runs.js']){
    const text=readFileSync(new URL('../src/effects/material-parts/'+file,import.meta.url),'utf8');
    assert.ok(!/\bseed\s*[=!<>]==?|\bseeds\b.*\[|\bframe\s*[=!]==?|Math\.random|Date\./.test(text),file);
  }
});
