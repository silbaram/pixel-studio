// The second bundle of the fire family: the fire two explosions throw out and the hot part
// of the big fireball, and two smokes that are drawn inside another layer. All are
// confirmed as versions. A document that names one draws it, and the original stays
// what everything else draws. Where the smoke of the same effect has a version of its own,
// the two do not touch.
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
import {fit,P,Particles,PF} from '../upstream/src/core/index.js';
import * as grenade from '../upstream/src/fx/explosions/grenade.js';
import * as barrel from '../upstream/src/fx/explosions/barrel-explosion.js';
import {resolveOptions} from '../upstream/src/core/fx.js';
import {fireRamp} from '../upstream/src/fx/explosions/_lib.js';
import {ballsOf,blastRuns} from '../src/effects/material-parts/blast-runs.js';
import {builtInRuns,discsOf} from '../src/effects/material-parts/built-in-smoke.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {defaultEdition} from '../src/effects/material-parts/defaults.js';
import {draftsFor,editionRoom,editionSource,editionStyle,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {createPart,materialFrame,materialSources} from '../src/effects/material-parts/index.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {area,backs,edges,effects,fireBundle,fireDrawing,forms,layerId,pairDocument,pairs,picture,reach,round,thin} from '../tools/fire-batch-2/drawings.js';
import {fireDocument} from '../tools/fire-batch-2/review.js';
import {views} from '../tools/fire-batch-2/views.js';
import {effects as explosions,impactDrawing} from '../tools/smoke-batch-3/drawings.js';
import {impactDocument} from '../tools/smoke-batch-3/review.js';
import {laterTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/fire-batch-2-original.json',import.meta.url)));
const names=Object.keys(effects),five=names.filter(name=>!effects[name].smoke),over=names.filter(name=>effects[name].whole);
const blasts=['grenade','barrel'],inner=['jetpack','shadow'],base=name=>name.split('-')[0];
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
// Everything a layer asks its painter for, in order, with what it is given. What a shape
// then asks for itself is not told.
const operations=['circle','disc','ellipse','px','put','dot','blend','blendPx','glow','add','light'];
function asked(source,key,seed,edition){
  const id=source+'#'+key,own=edition&&editionStyle(source,[{id,edition}],{seed});
  let list,deep=0;
  const fx=createPart(source,key,{seed,stylePass:(view,name,t)=>{
    if(name!==key)return;
    const side=view.layer;
    for(const name of operations){
      const old=view[name];
      view[name]=function(...args){
        if(!deep)list.push([side+' '+name,...args.slice(0,args.findLastIndex(v=>v!==undefined)+1)]);
        deep++;
        try{return old.apply(this,args);}finally{deep--;}
      };
    }
    // The fireball is not taken apart by its passes. It asks for its drawing.
    if(key==='plume'&&!own)view.plume=(plume,FR,SM)=>plume.draw(view,FR,SM);
    return own?.(view,name,t);
  }}),frame=materialFrame(source);
  // `t` adds up as the one of the effect does.
  let t=0;
  return {next(){list=[];fx.draw(frame);const at=t;fx.update(1/30);t+=1/30;return Object.assign(list,{t:at});}};
}

test('the originals, saved work and every version there was draw what they drew',()=>{
  for(const [id,expected] of Object.entries(before.cues))assert.equal(sha(JSON.stringify(createGuidedCue(id))),expected,id);
  for(const [key,expected] of Object.entries(before.prints)){
    const [id,seed,edition]=key.split(' '),cue=createGuidedCue(id);
    if('seed' in cue.options)cue.options.seed=Number(seed);
    if(edition)setEdition(cue.options,edition);
    assert.equal(drawn(createCatalogCueProject(cue,5),5),expected,key);
  }
  for(const [name,{saved,drawn:expected}] of Object.entries(before.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,7)),expected,name);
  }
  const known=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:edition})=>[id+' '+edition,sha(editionSource(id,source,edition))]));
  // The smoke of the summoning was given another end later. What it drew before has a name of its own.
  const then=key=>key==='pixelfx-spawn-summon-rise ringed-smoke-first'?'pixelfx-spawn-summon-rise ringed-smoke':key;
  const same=known.filter(([key])=>key!=='pixelfx-spawn-summon-rise ringed-smoke').map(([key,text])=>[then(key),text]);
  assert.deepEqual(Object.fromEntries(same.filter(([key])=>Object.hasOwn(before.texts,key))),before.texts);
  // What came since, by name: those of this bundle, of which the big explosion has no complete effect, the
  // first drawing of the summoning, the sixth bundle of smoke with both hazes of the firework, the third
  // bundle of fire, the jet's end and the first bolts with their second drawing. `laterTexts` has all after
  // them, the redraws of whole effects among it. None is missing, and none is there twice.
  const since=(id,versions)=>versions.split(' ').map(version=>id+' '+version);
  assert.deepEqual(known.map(([key])=>key).sort(),[...Object.keys(before.texts),...laterTexts,
    ...since('pixelfx-explosions-grenade','spitting-fire spitting-fire-smoke'),...since('pixelfx-explosions-barrel-explosion','drum-fire drum-fire-smoke'),...since('pixelfx-scifi-jetpack','driven-smoke'),...since('pixelfx-shadow-shadow-flames','violet-wisps'),
    ...since('pixelfx-spawn-summon-rise','ringed-smoke-first'),
    ...since('pixelfx-ice-frost-nova','creeping-frost narrow-glow-frost'),...since('pixelfx-explosions-dirt-explosion','landing-dust rising-dirt-landing'),...since('pixelfx-nature-thorns','sunken-dust trail-dust-sunken'),...since('pixelfx-explosions-firework-burst','petal-haze petal-haze-2'),
    ...since('pixelfx-fire-fire-ring','waving-ring'),...since('pixelfx-fireball','streaming-tail'),...since('pixelfx-fire-fire-breath','licking-breath forked-licking-breath licking-breath-smoke forked-licking-breath-smoke'),
    ...since('pixelfx-fire-flame-pillar','torn-column slim-core-torn skirting-dust-torn slim-core-dust-torn lifted-soot-torn lifted-soot-dust-torn slim-core-soot-torn slim-core-soot-dust-torn'),
    ...since('pixelfx-fire-flamethrower','curling-tip varied-tongues-curling-tip curled-smoke-curling-tip varied-tongues-smoke-curling-tip'),
    ...since('pixelfx-lightning-zap-hit','gripping-arc gripping-arc-contact-wisp gripping-arc-lit gripping-arc-lit-contact-wisp'),...since('pixelfx-lightning-tesla-coil','rooted-bolt rooted-bolt-lit'),...since('pixelfx-lightning-spark-arc','climbing-arc climbing-arc-lit')].sort());
});

test('the list of its own effect offers each and no other list does, and none is chosen by itself',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  const mine=[...new Set(names.map(name=>effects[name].whole?.candidate??effects[name].edition))];
  assert.equal(mine.length,7);
  assert.ok(!ids.some(id=>draftsFor(id).some(e=>mine.includes(e.id))));
  assert.ok(Object.values(effects).every(e=>e.confirmed===true));
  const own=five.flatMap(name=>[layerId(name),...Object.values(effects[name].kinds)]);
  assert.equal(own.length,14);
  assert.deepEqual(ids.filter(id=>editionsFor(id).some(e=>mine.includes(e.id))).sort(),own.sort());
  for(const name of names){
    const {kinds,edition,title,whole}=effects[name];
    // A layer has its own drawing alone. Together with a smoke it is only there for a complete effect.
    for(const id of [layerId(name),kinds.smoke])assert.deepEqual(editionsFor(id).map(e=>[e.id,e.label]),[[edition,title]],id);
    if(kinds.whole)assert.ok(editionsFor(kinds.whole).some(e=>e.id===(whole?.candidate??edition)),name);
    for(const e of editionsFor(kinds.whole??kinds.smoke).filter(e=>mine.includes(e.id)))assert.ok(e.hint&&!/검토|선택판|추천/.test(e.label+e.hint),e.id);
    for(const id of Object.values(kinds))assert.ok(!('edition' in createGuidedCue(id).options));
    assert.ok(!('edition' in newMaterialLayer(layerId(name))));
  }
  // The big explosion has no complete effect that could be drawn in one of them.
  assert.deepEqual(names.filter(name=>!effects[name].kinds.whole),['big','big-smoke']);
  // A new layer starts with its own drawing, and a new blast with its fire and its smoke together.
  for(const name of five)assert.deepEqual([layerId(name),effects[name].kinds.smoke].map(defaultEdition),[effects[name].edition,effects[name].edition],name);
  assert.deepEqual(five.map(name=>defaultEdition(effects[name].kinds.whole)),five.map(name=>({grenade:'spitting-fire-smoke',barrel:'drum-fire-smoke',jetpack:'driven-smoke',shadow:'violet-wisps'})[name]));
  for(const name of five)for(const other of five)if(other!==name){
    const doc=fireDocument(other,'smoke',17,'original');
    doc.cues[0].options.edition=effects[name].edition;
    assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,other+' '+name);
  }
});

test('the comparison shows what the editor shows for the same work file, cell by cell',()=>{
  for(const [k,name] of names.entries())for(const form of forms)for(const back of Object.keys(backs)){
    // Of the big explosion that is the file of sixteen layers, which the page shows first.
    const kind=wholes(name)[0],seed=effects[name].seeds[k%3],{recipe,scenario}=compileGuidedDocument(fireDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=fireDrawing(name,kind,seed,form);
    for(let n=0;n<effects[name].length;n+=effects[name].ways?14:9){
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
  // The page of its smoke has the same two. The file still holds sixteen layers and leaves
  // out the six it always has, and nothing it draws is what all 22 draw.
  const left=['flare','shell','rings','trails','ash','pool'].map(key=>'extracted-big-explosion-'+key);
  const all=materialCatalog.filter(p=>p.source==='explosions/big-explosion').map(partEffectId);
  for(const [table,document,drawing] of [[effects,fireDocument,fireDrawing],[explosions,impactDocument,impactDrawing]]){
    const {ways}=table.big;
    assert.deepEqual(Object.keys(ways),['file','whole']);
    assert.ok(ways.file.includes('16층')&&ways.file.includes('내려받은 파일과 같은')&&ways.whole.includes('22재료')&&ways.whole.includes('파일과 다른'));
    assert.deepEqual(Object.keys(table).filter(name=>table[name].ways&&!name.startsWith('big')),[]);
    for(const form of forms){
      const {cues}=document('big','whole',11,form);
      assert.equal(cues.length,16);
      assert.deepEqual(all.filter(id=>!cues.some(cue=>cue.effect===id)).sort(),[...left].sort());
      const [file,whole]=['file','whole'].map(kind=>drawing('big',kind,11,form));
      for(const n of [4,28,44,130]){
        const f=copy(file.read(n)),g=whole.read(n);
        let same=0,apart=0;
        for(let y=-200;y<4;y++)for(let x=-100;x<100;x++){
          const a=f.color[(y+file.y)*f.w+x+file.x],b=g.color[(y+whole.y)*g.w+x+whole.x];
          a===b?same++:apart++;
        }
        assert.ok(apart>300&&same>apart,form+' F'+n+' '+[same,apart]);
      }
    }
  }
});

test('the run beside each blast holds all the fire it throws out, in every frame',()=>{
  // What the original has in the air is looked at in its own particles. The fires of the
  // blast are the large ones: what spits before or falls off a brand is smaller, and what
  // burns on the floor lies behind.
  const own=Particles.prototype.update;
  let seen,count=0;
  try{
    Particles.prototype.update=function(dt){seen=this;return own.call(this,dt);};
    for(const [name,{create,meta}] of [['grenade',grenade],['barrel',barrel]])for(const seed of [...effects[name].seeds,940]){
      const fx=create(resolveOptions(meta,{seed})),{source,length,hit}=effects[name],run=blastRuns[source]({seed});
      let small=0;
      for(let n=0;n<length;n++){
        if(n)for(let i=0;i<4;i++)fx.update(1/30/4);
        const fires=n?seen.list.filter(q=>q.k===P.FIRE&&q.delay<=0&&!(q.flag&PF.BACK)):[],large=n>hit?fires.filter(q=>q.size>=3.5):[];
        const [a,b]=[large,run(n/30).fires].map(list=>list.map(q=>[q.x,q.y,q.vx,q.vy,q.life,q.max,q.size,q.seed]));
        assert.deepEqual(b,a,[name,seed,'F'+n].join(' '));
        count+=a.length;small+=fires.length-large.length;
      }
      assert.ok(small>10,name+' '+seed+' '+small);
    }
  }finally{Particles.prototype.update=own;}
  assert.ok(count>4000,String(count));
});

test('every fire of the two blasts is one of the original, and only those are taken away',()=>{
  for(const name of blasts)for(const seed of [...effects[name].seeds,940]){
    const {source,edition,length,hit}=effects[name],run=blastRuns[source]({seed}),old=asked(source,'solid',seed),now=asked(source,'solid',seed,edition);
    let first,count=0,kept=0;
    for(let n=0;n<length;n++){
      const a=old.next(),b=now.next(),{fires}=run(a.t),said=[name,seed,'F'+n].join(' ');
      const places=new Set(fires.flatMap(q=>ballsOf(q).map(String))),taken=list=>list.filter(([what,...v])=>/^front (circle|disc)$/.test(what)&&places.has(String(v.slice(0,3))));
      const calls=taken(a);
      if(fires.length)first??=n;
      count+=fires.length;
      // Each of them is drawn by the original, at that place and in that size.
      for(const q of fires)assert.ok(calls.some(([,...v])=>String(v.slice(0,3))===String(ballsOf(q)[0])),said);
      assert.equal(taken(b).length,0,said);
      // What else the layer holds, the ring, the canister, the lid, the embers, what burns on
      // the floor and what spat before, is asked for with the same words in the same order.
      const rest=a.filter(call=>!calls.includes(call)),mine=b.filter(([what])=>/ (circle|disc|ellipse)$/.test(what));
      assert.deepEqual(mine,rest.filter(([what])=>/ (circle|disc|ellipse)$/.test(what)),said);
      kept+=mine.length;
      if(!fires.length)assert.deepEqual(b,a,said);
    }
    // From the flash on, which belongs to the blast and not to a number of the frame.
    assert.equal(first,hit+1,name+' '+seed);
    assert.ok(count>200&&kept>100,[name,seed,count,kept].join(' '));
  }
});

test('the hot part of the fireball changes its colours and nothing else, in all of its ways',()=>{
  const {source,edition,seeds}=effects.big,FR=fireRamp(fit(resolveOptions(materialSources.find(m=>m.id===source).meta,{}).palette,8));
  const fire=new Set(FR);
  for(const seed of seeds.slice(0,4)){
    const old=asked(source,'plume',seed),now=asked(source,'plume',seed,edition);
    let hot=0,cold=0,other=0;
    for(let n=0;n<216;n++){
      const a=old.next(),b=now.next();
      if(n%3)continue;
      assert.equal(a.length,b.length,seed+' F'+n);
      a.forEach((call,i)=>{
        const mine=b[i],what=call[0];
        if(what!=='back blendPx')return assert.deepEqual(mine,call,seed+' F'+n);
        const [,x,y,c,k]=call,[,u,v,d,l]=mine;
        // The same cell with the same opacity in the same order.
        if(x!==u||y!==v||k!==l)assert.fail(seed+' F'+n+' '+[x,y,k,'|',u,v,l]);
        if(!fire.has(c)){cold++;if(c!==d)assert.fail('smoke '+seed+' F'+n);return;}
        hot++;
        if(!fire.has(d))assert.fail('colour '+seed+' F'+n);
        other+=c!==d;
      });
    }
    assert.ok(hot>20000&&cold>20000&&other>hot*.25,[seed,hot,cold,other].join(' '));
  }
  // The layer alone, the file and all 22: the light is the same everywhere, and each cell that
  // differs in one of the larger pictures differs in the layer. Once the fire is out none does.
  for(const name of ['big','big-smoke'])for(const seed of seeds.slice(0,2)){
    const alone=both(name,'smoke',seed),pictures=wholes(name).map(kind=>both(name,kind,seed));
    for(const n of [4,14,28,44,68,96,130,200]){
      const [a,b]=alone.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.light,b.light),0,said);
      assert.equal(differ(a.color.map(c=>c>>>24),b.color.map(c=>c>>>24)),0,said);
      if(n>=96)assert.equal(differ(a.color,b.color),0,said);
      else assert.ok(differ(a.color,b.color)>200,said);
      for(const two of pictures){
        const [p,q]=two.map(d=>copy(d.read(n)));
        assert.equal(differ(p.light,q.light),0,said);
        let changed=0;
        p.color.forEach((c,i)=>{
          if(c===q.color[i])return;
          const j=(Math.floor(i/p.w)-two[0].y+alone[0].y)*a.w+i%p.w-two[0].x+alone[0].x;
          changed++;
          if(a.color[j]===b.color[j])assert.fail(said+' '+[i%p.w-two[0].x,Math.floor(i/p.w)-two[0].y]);
        });
        assert.ok(n>=96?changed===0:n===4||changed>(n===14?40:150),said+' '+changed);
      }
    }
  }
});

test('the two smokes are those of the original, and the fire in front of them stays',()=>{
  for(const name of inner)for(const seed of [...effects[name].seeds,940]){
    const {source,edition,length}=effects[name],run=builtInRuns[source]({seed}),old=asked(source,'solid',seed),now=asked(source,'solid',seed,edition);
    let count=0,kept=0;
    for(let n=0;n<length;n++){
      const a=old.next(),b=now.next(),smoke=run(a.t),said=[name,seed,'F'+n].join(' ');
      const places=new Set(name==='jetpack'?smoke.flatMap(q=>discsOf(q).map(String)):[]);
      const is=([what,...v])=>name==='jetpack'?/^front (circle|disc)$/.test(what)&&places.has(String(v.slice(0,3))):what==='back disc';
      const calls=a.filter(is),solid=list=>list.filter(call=>/ (circle|disc|ellipse)$/.test(call[0])&&!is(call)).map(call=>call.map(v=>typeof v==='function'?String(v):v));
      count+=smoke.length;
      // Three discs of each, at the place where the run has it.
      if(name==='shadow'){
        assert.equal(calls.length,smoke.length*3,said);
        smoke.forEach((q,i)=>assert.deepEqual(calls[i*3].slice(1,3),[q.x,q.y],said));
      }else for(const q of smoke)assert.ok(calls.some(([,...v])=>String(v.slice(0,3))===String(discsOf(q)[0])),said);
      assert.equal(b.filter(is).length,0,said);
      assert.deepEqual(solid(b),solid(a),said);
      kept+=solid(b).length;
    }
    assert.ok(count>200&&kept>100,[name,seed,count,kept].join(' '));
  }
});

test('nothing but these shapes changes: not the light, not the time before them, not the other layers',()=>{
  for(const name of names.filter(name=>base(name)!=='big'))for(const seed of effects[name].seeds.slice(0,3)){
    const layers=both(name,'smoke',seed),two=both(name,'whole',seed),{length,hit}=effects[name];
    let changed=0;
    for(let n=0;n<length;n+=n>hit&&n<hit+12?1:4){
      const [a,b]=layers.map(d=>copy(d.read(n))),[p,q]=two.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.light,b.light)+differ(p.light,q.light),0,said);
      changed+=differ(a.color,b.color)>0;
      if(n<=hit)assert.equal(differ(a.color,b.color)+differ(p.color,q.color),0,said);
      const lies=(d,f,x,y)=>{const u=x+d.x,v=y+d.y;return u>=0&&v>=0&&u<f.w&&v<f.h&&f.color[v*f.w+u]>>>24>0;};
      p.color.forEach((c,i)=>{
        if(c===q.color[i])return;
        const x=i%p.w-two[0].x,y=Math.floor(i/p.w)-two[0].y;
        if(!lies(layers[0],a,x,y)&&!lies(layers[1],b,x,y))assert.fail(said+' '+[x,y]);
      });
    }
    assert.ok(changed>5,name);
  }
});

test('the fire and the smoke are chosen, saved and taken back one without the other',()=>{
  for(const name of names.filter(name=>effects[name].smoke)){
    const {source,layer,edition,smoke,whole,length,hit}=effects[name],key=k=>'extracted-'+source.split('/')[1]+'-'+k;
    // The same four of two layers, or of the file of sixteen, which have a version each.
    const pair=Object.keys(pairs).map(form=>{
      const doc=pairDocument(name,17,form),again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.deepEqual(again,doc);
      const of=k=>again.cues.find(cue=>cue.effect===key(k)).options.edition;
      assert.deepEqual([of(layer),of(smoke.layer)],[form==='fire'||form==='both'?edition:undefined,form==='smoke'||form==='both'?smoke.edition:undefined],name+' '+form);
      assert.equal(again.cues.filter(cue=>'edition' in cue.options).length,{none:0,fire:1,smoke:1,both:2}[form]);
      return again;
    });
    // Taking back one of both leaves the other, and taking back both leaves the original.
    const back=structuredClone(pair[3]);
    for(const cue of back.cues)if(cue.options.edition===edition)setEdition(cue.options,undefined);
    assert.deepEqual(back.cues,pair[2].cues);
    for(const cue of back.cues)if(cue.options.edition===smoke.edition)setEdition(cue.options,undefined);
    assert.deepEqual(back.cues,pair[0].cues);
    const plain=structuredClone(pair[3]);
    for(const cue of plain.cues)if(cue.options.edition===smoke.edition)setEdition(cue.options,undefined);
    assert.deepEqual(plain.cues,pair[1].cues);
    // Four complete effects: neither, the fire, the smoke, both. The big one has its file.
    const four=whole?[undefined,edition,smoke.edition,whole.candidate].map(id=>{
      const doc=fireDocument(base(name),'whole',17,'original');
      setEdition(doc.cues[0].options,id);
      const again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.equal(again.cues[0].options.edition,id);
      const project=compileGuidedDocument(again).recipe.assets[0].project,compiled=compileProject(project);
      return n=>copy(renderProject(project,n/30,{compiled,planesOnly:true}).frame);
    }):pair.map(doc=>{
      const {recipe,scenario}=compileGuidedDocument(doc),show=prepareRecipePreview(recipe);
      return n=>copy(show(scenario.id,n/30,{...recipe.preview,planesOnly:true,includeFrame:true}).frame);
    });
    let fires=0,smokes=0;
    for(let n=Math.max(4,hit+3);n<length;n+=whole?4:9){
      const [none,fire,gray,all]=four.map(read=>read(n)),said=name+' F'+n;
      fires+=differ(none.color,fire.color)>0;smokes+=differ(none.color,gray.color)>0;
      assert.equal(differ(none.light,fire.light)+differ(gray.light,all.light),0,said);
      // What the smoke alone and the fire alone leave as it is, both leave as it is. Under
      // thin smoke a colour can be rounded another way, by one step and in single cells.
      let rounded=0;
      all.color.forEach((c,i)=>{
        const o=none.color[i];
        if(fire.color[i]!==o||gray.color[i]!==o||c===o)return;
        rounded++;
        if(whole||[0,8,16,24].some(k=>Math.abs((c>>>k&255)-(o>>>k&255))>1))assert.fail(said);
      });
      assert.ok(rounded<=3,said+' '+rounded);
    }
    assert.ok(fires>3&&smokes>3,[name,fires,smokes].join(' '));
  }
});

test('a complete effect in the new version is the sum of its layers',()=>{
  // With a smoke that has a version too, the material library plays both in one run.
  // With these seeds the lid of the barrel still spits when it bursts. That fire is not the blast's.
  const spat={barrel:[7,19]};
  for(const name of names.filter(name=>effects[name].kinds.whole))for(const seed of [...effects[name].seeds.slice(0,effects[name].smoke?1:2),...spat[name]??[]]){
    const sums=forms.map(form=>createBundlePlayer(fireBundle(name,seed,form))),whole=both(name,'whole',seed),fire=both(name,'smoke',seed);
    const {length,hit}=effects[name];
    let checked=0;
    for(let n=1;n<length;n+=n>=hit&&n<hit+16?1:6){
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
      // Some originals are not the exact sum of their layers either. Nothing is added
      // to that except where one of the two drawings lies.
      const had=new Set(apart[0]),more=apart[1].filter(at=>!had.has(at));
      assert.ok(more.every(at=>lies(0,at)||lies(1,at)),name+' '+seed+' F'+n+' '+more.slice(0,3));
      // Nor are there more such cells than with the original.
      assert.ok(apart[1].length<=apart[0].length+1,name+' '+seed+' F'+n+' '+apart.map(list=>list.length));
    }
    assert.ok(checked>1e5,name);
  }
});

test('about as much at the same time in the same place, in tongues and strands instead of balls',()=>{
  // How much the share of thin places grows, and how much of the outline is still an arc.
  const least={grenade:2,barrel:1.4,jetpack:1.3,shadow:.95};
  for(const name of [...blasts,...inner]){
    const {span,seeds,length,builtIn}=effects[name],ends=[[],[]],arcs=[[],[]],much=[[],[]],off=[];
    for(const seed of seeds){
      const two=both(name,'smoke',seed);
      for(let n=span[0];n<=Math.min(span[1],length-1);n+=5){
        const [a,b]=two.map(d=>copy(d.read(n))),own=[[a,b],[b,a]].map(([f,g])=>({...f,color:f.color.map((c,i)=>c===g.color[i]?0:c)}));
        [a,b].forEach((f,i)=>{ends[i].push(thin(f));arcs[i].push(round(f,20,4));});
        // Only what is not the same in both is weighed.
        const at=own.map((f,i)=>{
          let x=0,y=0,k=0;
          f.color.forEach((c,j)=>{if(c>>>24>=40){x+=j%f.w;y+=Math.floor(j/f.w);k++;}});
          much[i].push(k);
          return k>120?[x/k,y/k]:null;
        });
        if(at[0]&&at[1])off.push([0,1].map(i=>at[1][i]-at[0][i]));
      }
    }
    const [a,b]=ends.map(mean),[p,q]=much.map(mean),[dx,dy]=[0,1].map(i=>mean(off.map(v=>v[i]))),[r,s]=arcs.map(mean),said=[name,a,b,p,q,dx,dy,r,s].map(v=>typeof v==='number'?v.toFixed(1):v).join(' ');
    assert.ok(b>a*least[name]&&q>p*.74&&q<p*1.25&&Math.abs(dx)<3&&Math.abs(dy)<8,said);
    // Smoke is judged by its outline. The violet one was thin before as well.
    if(builtIn)assert.ok(s<r*.85,said);
  }
});

test('each keeps the colours of its own ramp, and fire cools on the way',()=>{
  // Every cell of the new fire has one of the colours of that effect from white to dark red.
  for(const name of blasts)for(const seed of effects[name].seeds.slice(0,4)){
    const {source,edition,span,hit}=effects[name],now=asked(source,'solid',seed,edition),{ramp}=blastRuns[source]({seed})(0),used=new Set();
    for(let n=0;n<span[1];n++){
      const cells=now.next().filter(([what])=>/^front (px|put|blendPx|blend)$/.test(what));
      if(n<=hit)assert.equal(cells.length,0,name+' F'+n);
      for(const [,,,c] of cells)if(!ramp.includes(c))assert.fail(name+' '+seed+' F'+n+' '+c);else used.add(ramp.indexOf(c));
    }
    assert.ok(used.size>=6,name+' '+seed+' '+[...used]);
  }
  // The violet smoke stays violet: more blue than green in every cell, on every frame.
  for(const seed of effects.shadow.seeds){
    const [a,b]=both('shadow','smoke',seed);
    for(let n=0;n<72;n+=5){
      const f=copy(a.read(n)),g=copy(b.read(n));
      g.color.forEach((c,i)=>{
        if(c===f.color[i]||c>>>24<40)return;
        const [r,green,blue]=[c&255,c>>8&255,c>>16&255];
        if(blue<=green+10||r<green)assert.fail('shadow '+seed+' F'+n+' '+[r,green,blue]);
      });
    }
  }
  const warm=(name,n)=>mean(effects[name].seeds.map(seed=>{
    const [a,b]=both(name,'smoke',seed).map(d=>copy(d.read(n)));
    return mean([...b.color].filter((c,i)=>c!==a.color[i]&&c>>>24>=128).map(c=>c>>8&255));
  }));
  for(const [name,list] of [['grenade',[51,55,59,64]],['barrel',[27,34,42,50]]]){
    const seen=list.map(n=>warm(name,n));
    assert.ok(seen.every((v,i)=>!i||v<seen[i-1]-5),name+' '+seen);
  }
});

test('nothing jumps, and the two smokes go round without a seam, colours too',()=>{
  // The step between two frames: how much the opacity changes, and how much the colour of
  // cells that are there in both.
  const step=(a,b)=>{
    let alpha=0,tone=0;
    a.color.forEach((v,i)=>{
      const w=b.color[i];
      if(v===w)return;
      alpha+=Math.abs((v>>>24)-(w>>>24))/255;
      if(v>>>24>=40&&w>>>24>=40)tone+=[0,8,16].reduce((n,k)=>n+Math.abs((v>>k&255)-(w>>k&255)),0)/765;
    });
    return [alpha,tone];
  };
  for(const name of inner)for(const seed of [...effects[name].seeds,940]){
    const {source,length}=effects[name],run=builtInRuns[source]({seed}),at=t=>run(t).map(q=>[q.x,q.y,q.life].map(v=>v.toFixed(5)).join()).sort();
    for(const n of [0,7,31])assert.deepEqual(at(n/30),at((n+length)/30),name+' '+seed);
    // The smoke alone, drawn one round later, is the same but for single steps of rounding.
    const smoke=t=>{
      const own=editionStyle(source,[{id:layerId(name),edition:effects[name].edition}],{seed}),frame=materialFrame(source);
      createPart(source,'solid',{seed,stylePass:(view,key)=>{
        if(view.layer!==(name==='jetpack'?'front':'back'))return void Object.assign(view,{circle(){},disc(){},ellipse(){}});
        own(view,key,t);
        const [q]=run(t);
        view.disc(...(name==='jetpack'?discsOf(q)[0]:[q.x,q.y,1]),0,0);
        Object.assign(view,{circle(){},disc(){},ellipse(){}});
      }}).draw(frame);
      return copy(frame);
    };
    for(const n of [0,11]){
      const [f,g]=[n/30,(n+length)/30].map(smoke);
      let apart=0;
      f.color.forEach((c,i)=>{apart+=[0,8,16,24].some(k=>Math.abs((c>>>k&255)-(g.color[i]>>>k&255))>3);});
      assert.ok(area(f)>150&&apart<=area(f)*.01,[name,seed,'F'+n,area(f),apart].join(' '));
    }
    const [a,b]=both(name,'smoke',seed).map(d=>Array.from({length},(_,n)=>copy(d.read(n))));
    for(const k of [0,1]){
      const [old,now]=[a,b].map(list=>list.map((f,n)=>step(f,list.at(n-1))[k]));
      // The step over the seam is one of the others.
      assert.ok(now[0]<=Math.max(...now.slice(1))*1.05,[name,seed,'part',k,now[0],Math.max(...now.slice(1))].join(' '));
      assert.ok(mean(now)<mean(old)*1.9,[name,seed,'part',k,mean(old),mean(now)].join(' '));
    }
  }
  // The blasts are thrown out at once and then go without another jump.
  for(const name of blasts)for(const seed of effects[name].seeds.slice(0,4)){
    const {hit,span}=effects[name],[a,b]=both(name,'smoke',seed).map(d=>Array.from({length:span[1]-hit},(_,n)=>copy(d.read(hit+2+n))));
    const [old,now]=[a,b].map(list=>list.slice(1).map((f,n)=>step(f,list[n])[0]));
    assert.ok(Math.max(...now)<Math.max(...old)*1.45,[name,seed,Math.max(...old),Math.max(...now)].join(' '));
  }
});

test('the length, the palette and the speed of an effect reach the new drawing',()=>{
  for(const name of five){
    const {source,layer,edition,first}=effects[name],id=layerId(name);
    const picture=options=>{
      const made=newMaterialLayer(id);
      setEdition(made,edition);
      const player=createBundlePlayer({...newBundle(),timing:'original',options:{seed:17,...options},layers:[made]});
      return copy(player.render(first));
    };
    assert.ok(source&&layer);
    const plain=picture({});
    assert.equal(differ(plain.color,picture({}).color),0,name);
    assert.ok(differ(plain.color,picture({seed:18}).color)>50,name);
  }
  // The complete effect takes the length of the jet, and its smoke goes on where that ends.
  const cue=length=>{
    const made=createGuidedCue('pixelfx-scifi-jetpack');
    made.options.seed=17;
    if(length)made.options.length=length;
    setEdition(made.options,effects.jetpack.edition);
    return made;
  };
  if('length' in createGuidedCue('pixelfx-scifi-jetpack').options){
    const low=length=>{
      const project=createCatalogCueProject(cue(length),1),f=renderProject(project,24/30,{compiled:compileProject(project),planesOnly:true}).frame;
      let y=0,k=0;
      f.color.forEach((c,i)=>{if(c>>>24>=40){y+=Math.floor(i/f.w);k++;}});
      return y/k;
    };
    const usual=createGuidedCue('pixelfx-scifi-jetpack').options.length;
    assert.ok(low(usual*1.2)>low(usual*.8));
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
      for(let n=0;n<effects[name].length;n+=2){
        const [p,q]=[a,b].map(d=>edges(d.read(n)));
        assert.ok(q.every((v,k)=>v<=p[k]),name+' '+seed+' F'+n+' '+[p,'|',q]);
      }
    }
    for(const timing of ['active','original']){
      const [plain,player]=[undefined,effects[name].edition].map(edition=>{
        const layer=newMaterialLayer(layerId(name));
        setEdition(layer,edition);
        return createBundlePlayer({...newBundle(),timing,layers:[layer]});
      }),{left,top,w,h}=player.view,[l,t,r,b]=editionRoom(layerId(name),effects[name].edition);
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
    for(const [seed,n] of before.borders[base(name)])for(const kind of [...wholes(name),'smoke']){
      const window=[left,top,width-left,kind==='smoke'?Math.min(below,views[name][1].low??16):below],two=both(name,kind,seed);
      for(const d of two)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,reach(d,d.read(n)),'|',window].join(' '));
      assert.deepEqual([two[0].x,two[0].y],[two[1].x,two[1].y]);
    }
    assert.ok(near.left<=left&&near.width-near.left<=width-left&&near.top<=top&&near.below<=below,name);
  }
});

test('open, save, go back and export, as a layer and as a complete effect',()=>{
  const fits=[];
  for(const name of names)for(const kind of ['smoke','whole']){
    const {edition,whole,first,kinds,smoke}=effects[name],id=kind==='whole'&&whole?whole.candidate:edition,doc=fireDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    const index=doc.cues.findIndex(cue=>cue.options.edition===id),many=kind==='whole'&&!kinds.whole;
    assert.deepEqual([doc.seed,doc.cues.length,doc.cues.filter(cue=>'edition' in cue.options).length],[17,many?16:1,many&&smoke?2:1]);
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
  assert.ok(['jetpack whole','shadow whole','grenade smoke'].every(name=>fits.includes(name)),fits.join());
});

test('the packaged text fits a composition and refuses a changed original',()=>{
  const call={grenade:'if (t >= BLOW) blast();',barrel:'if (t >= BLOW) blow();',jetpack:'g.draw(p, "back");',shadow:'cycle(t, D, 14, S + 1,'};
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
  for(const file of ['blast-fire.js','blast-runs.js','built-in-smoke.js']){
    const text=readFileSync(new URL('../src/effects/material-parts/'+file,import.meta.url),'utf8');
    assert.ok(!/\bseed\s*[=!<>]==?|\bseeds\b.*\[|\bframe\s*[=!]==?|Math\.random|Date\./.test(text),file);
  }
});
