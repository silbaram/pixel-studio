// The sixth and the seventh bundle of the smoke family in drawings that are confirmed
// as versions, but for the first haze of the firework: the vapour of five effects and the
// dust that falls in two. A document that names one draws it, and the original stays what everything else draws. Where the snowflake or
// the first dust of the same effect has a confirmed version, the two do not touch each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {LIMITS,compileProject,renderProject} from '../src/core/runtime.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {buildAtlas} from '../src/core/export.js';
import {P,Particles} from '../upstream/src/core/index.js';
import {resolveOptions} from '../upstream/src/core/fx.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {getMaterial,materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionRoom,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {burstLooks6,dustLooks,mistBirth,mistLooks} from '../src/effects/material-parts/mist-dust.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {area,backs,edges,effects,forms,impactBundle,impactDrawing,layerId,layersDocument,lowest,mass,pairDocument,picture,reach} from '../tools/smoke-batch-6/drawings.js';
import {impactDocument} from '../tools/smoke-batch-6/review.js';
import {views} from '../tools/smoke-batch-6/views.js';

const before=JSON.parse(readFileSync(new URL('fixtures/smoke-batch-6-original.json',import.meta.url)));
// The haze of the burst is there twice, and its two drawings against each other are looked
// at in firework-haze.test.mjs.
const names=Object.keys(effects).filter(name=>name!=='burst-first'),own=names.filter(name=>!effects[name].whole),over=names.filter(name=>effects[name].whole),complete=names.filter(name=>effects[name].kinds.whole);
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
const both=(name,kind,seed)=>forms.map(form=>impactDrawing(name,kind,seed,form));
// All frames of the smoke of an effect, original and new.
const kept=new Map();
function read(name,seed){
  const key=name+seed;
  if(!kept.has(key)){
    if(kept.size>3)kept.delete(kept.keys().next().value);
    kept.set(key,both(name,'smoke',seed).map(d=>Array.from({length:effects[name].length},(_,n)=>copy(d.read(n)))));
  }
  return kept.get(key);
}
// Whether anything of a drawing lies on a place counted from where the effect stands.
const lies=(d,f,x,y)=>{const u=x+d.x,v=y+d.y;return u>=0&&v>=0&&u<f.w&&v<f.h&&f.color[v*f.w+u]>>>24>0;};
// How much smoke there is in a drawing, and of which height and which place it is on average.
function lying(d,f,wanted=()=>true){
  let sum=0,x=0,y=0,wide=0;
  f.color.forEach((v,i)=>{
    const a=v>>>24,px=i%f.w+.5-d.x,up=d.y-.5-Math.floor(i/f.w);
    if(!a||!wanted(px,up))return;
    sum+=a;x+=a*px;y+=a*up;wide+=a*Math.abs(px);
  });
  return {much:sum/255,x:x/(sum||1),up:y/(sum||1),wide:wide/(sum||1)};
}
// The separate pieces of what can be told from the ground, by size.
function pieces(f,limit=40){
  const seen=new Uint8Array(f.w*f.h),out=[];
  for(let i=0;i<seen.length;i++){
    if(seen[i]||f.color[i]>>>24<limit)continue;
    const open=[i];
    let size=0;
    seen[i]=1;
    while(open.length){
      const at=open.pop(),x=at%f.w;
      size++;
      for(const to of [x?at-1:-1,x<f.w-1?at+1:-1,at-f.w,at+f.w])if(to>=0&&to<seen.length&&!seen[to]&&f.color[to]>>>24>=limit){seen[to]=1;open.push(to);}
    }
    out.push(size);
  }
  return out.sort((a,b)=>b-a);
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
});

test('the list of its own effect offers each but the first haze of the firework, no other list does, and none is chosen by itself',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  const mine=new Set(names.map(name=>effects[name].whole?.candidate??effects[name].edition));
  assert.equal(mine.size,11);
  assert.deepEqual(names.filter(name=>effects[name].confirmed!==true),['burst']);
  const offers=(list,confirmed)=>assert.deepEqual(ids.filter(id=>list(id).some(e=>mine.has(e.id))).sort(),[...new Set(own.filter(name=>effects[name].confirmed===confirmed).flatMap(name=>[layerId(name),...Object.values(effects[name].kinds)]))].sort());
  offers(editionsFor,true);
  offers(draftsFor,false);
  for(const name of names){
    const {kinds,edition,whole,confirmed}=effects[name],listed=confirmed?editionsFor:draftsFor;
    for(const id of [layerId(name),kinds.smoke])assert.deepEqual([...editionsFor(id),...draftsFor(id)].map(e=>[e.id,e.label]),own.filter(other=>layerId(other)===layerId(name)).sort((a,b)=>effects[b].confirmed-effects[a].confirmed).map(other=>[effects[other].edition,effects[other].title+(effects[other].confirmed?'':' · 검토 중')]),id);
    if(kinds.whole)assert.ok(listed(kinds.whole).some(e=>e.id===(whole?.candidate??edition)),name);
    for(const e of Object.values(kinds).flatMap(id=>editionsFor(id)))assert.ok(e.hint&&!/검토|1차|선택판|추천/.test(e.label+e.hint),e.id);
    for(const id of Object.values(kinds))assert.ok(!('edition' in createGuidedCue(id).options));
    assert.ok(!('edition' in newMaterialLayer(layerId(name))));
    for(const other of own)for(const kind of Object.keys(effects[other].kinds)){
      const doc=impactDocument(other,kind,17,'original');
      for(const cue of doc.cues)cue.options.edition=edition;
      if(effects[other].source===effects[name].source&&doc.cues.length===1)validateGuidedDocument(doc);
      else assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition|Unsupported|Unknown|option/i,other+' '+edition);
    }
  }
});

test('the comparison shows what the editor shows for the same work file, cell by cell',()=>{
  for(const [k,name] of names.entries())for(const form of forms){
    const seed=effects[name].seeds[k%3],{recipe,scenario}=compileGuidedDocument(impactDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=impactDrawing(name,'whole',seed,form);
    for(let n=k%4+1;n<effects[name].length;n+=15){
      const f=drawing.read(n);
      for(const back of Object.keys(backs)){
        const seen=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]});
        const [a,b]=[seen.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
        let differs=0;
        for(let v=0;v<seen.height;v++)for(let u=0;u<seen.width;u++){
          const i=u-x+drawing.x,j=v-y+drawing.y;
          differs+=a[v*seen.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);
        }
        assert.equal(differs,0,[name,form,seed,'F'+n,back].join(' '));
      }
    }
  }
});

test('where a puff set out and how fast is read back exactly from where it is',async()=>{
  // The simulation itself says where it lets each of them go.
  const spawn=Particles.prototype.spawn;
  let count=0;
  for(const name of own.filter(name=>effects[name].layer==='sim-vapour'))for(const seed of effects[name].seeds.slice(0,3)){
    const mod=await import('../upstream/src/fx/'+effects[name].source+'.js'),born=new Map();
    let list;
    try{
      Particles.prototype.spawn=function(k,x,y,vx,vy,...rest){
        const had=this.list.length,out=spawn.call(this,k,x,y,vx,vy,...rest);
        if(k===P.VAPOUR&&this.list.length>had)born.set(this.list.at(-1),{x,y,vx,vy});
        list=this.list;
        return out;
      };
      const fx=mod.create(resolveOptions(mod.meta,{seed}));
      for(let n=0;n<effects[name].length*4;n++){
        fx.update(1/120);
        if(n%7)continue;
        for(const q of (list??[]).filter(q=>born.has(q))){
          const was=born.get(q),is=mistBirth(q);
          for(const key of ['x','y','vx','vy'])assert.ok(Math.abs(was[key]-is[key])<1e-6,[name,seed,n,key,was[key],is[key]].join(' '));
          count++;
        }
      }
    }finally{Particles.prototype.spawn=spawn;}
  }
  assert.ok(count>5000,String(count));
});

test('nothing changes but where one of the two smokes lies, and the light never does',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,2)){
    const smoke=both(name,'smoke',seed),whole=both(name,'whole',seed);
    let changed=0;
    for(let n=seed%4;n<effects[name].length;n+=4){
      const at=smoke.map(d=>copy(d.read(n))),[p,q]=whole.map(d=>copy(d.read(n))),{x,y}=whole[0];
      assert.equal(differ(p.light,q.light)+differ(at[0].light,at[1].light),0,name+' '+seed+' light F'+n);
      p.color.forEach((v,i)=>{
        if(v===q.color[i])return;
        changed++;
        assert.ok(at.some((f,k)=>lies(smoke[k],f,i%p.w-x,Math.floor(i/p.w)-y)),name+' '+seed+' F'+n+' '+[i%p.w-x,Math.floor(i/p.w)-y]);
      });
    }
    assert.ok(changed>400,name+' '+changed);
  }
});

test('the light round the cold air stays the original, in other colours and at another size too',()=>{
  // The light has a colour of the palette, and the frost runs as far as it is told.
  const palette=['#200010','#500028','#8a1048','#c02068','#e05090','#f48ab8','#ffd0e4','#ffffff'];
  for(const name of ['frost','shatter','warp'])for(const kind of ['smoke',...effects[name].kinds.whole?['whole']:[]])for(const far of name==='frost'&&kind==='whole'?[undefined,60,150]:[undefined]){
    const read=forms.map(form=>{
      const doc=impactDocument(name,kind,17,form),[cue]=doc.cues;
      cue.options.palette=palette;
      if(far)cue.options.reach=far;
      const project=compileGuidedDocument(doc).recipe.assets[0].project,compiled=compileProject(project);
      return n=>copy(renderProject(project,n/30,{compiled,planesOnly:true}).frame);
    });
    let light=0,changed=0;
    for(let n=1;n<effects[name].length;n+=5){
      const [a,b]=read.map(at=>at(n));
      assert.equal(differ(a.light,b.light),0,[name,kind,far,'F'+n].join(' '));
      light+=a.light.reduce((k,v)=>k+(v>0),0);changed+=differ(a.color,b.color);
    }
    assert.ok(light>2000&&changed>1000,[name,kind,far,light,changed].join(' '));
  }
});

test('the ice, the pieces, the beam and the one in it, the stones and the thorns stay as visible as they were',()=>{
  // How far the smoke takes the colour of what is not smoke from its own, of 255.
  for(const name of own){
    const off=[0,0],worst=[0,''];
    let all=0;
    for(const seed of effects[name].seeds.slice(0,3)){
      const players=forms.map(form=>createBundlePlayer(impactBundle(name,seed,form))),plain=impactBundle(name,seed,'original');
      const rest=createBundlePlayer({...plain,layers:plain.layers.filter(l=>l.id!==layerId(name))});
      for(let n=2;n<effects[name].length;n+=6){
        const c=copy(rest.render(n)),{ox,oy}=rest.frame,core=c.color.reduce((k,v)=>k+(v>>>24>=200),0),far=players.map(player=>{
          const f=player.render(n);
          return c.color.reduce((sum,v,i)=>{
            if(v>>>24<200)return sum;
            const g=f.color[(Math.floor(i/c.w)+oy-player.frame.oy)*f.w+i%c.w+ox-player.frame.ox];
            return sum+[0,8,16].reduce((k,s)=>k+Math.abs((v>>>s&255)-(g>>>s&255)),0)/3;
          },0);
        });
        all+=core;off[0]+=far[0];off[1]+=far[1];
        const more=(far[1]-far[0])/core;
        if(core>80&&more>worst[0])worst.splice(0,2,more,seed+' F'+n);
      }
    }
    const [was,is]=off.map(v=>v/all);
    assert.ok(all>300&&is<was+1.5&&is<7&&worst[0]<8,[name,was,is,...worst].join(' '));
  }
});

test('a complete effect in the new version is the sum of its layers',()=>{
  // Two versions in one effect are played in one run, as the material library does.
  for(const name of complete)for(const seed of effects[name].seeds.slice(0,effects[name].whole?1:2)){
    const {source,fire,length}=effects[name],sums=forms.map(form=>{
      const bundle=impactBundle(name,seed,form);
      if(fire)setEdition(bundle.layers.find(l=>l.id===source+'#'+fire.layer),fire.edition);
      return createBundlePlayer(bundle);
    }),whole=both(name,'whole',seed),smoke=both(name,'smoke',seed);
    for(let n=1;n<length;n+=5){
      const apart=forms.map((_,i)=>{
        const f=whole[i].read(n),b=sums[i].render(n),found=[];
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          const u=x+b.ox+whole[i].x,v=y+b.oy+whole[i].y;
          if(u<0||v<0||u>=f.w||v>=f.h)continue;
          if(f.color[v*f.w+u]!==b.color[y*b.w+x]||f.light[v*f.w+u]!==b.light[y*b.w+x])found.push([u-whole[i].x,v-whole[i].y].join());
        }
        return found;
      });
      // Some originals are not the exact sum of their layers either. Nothing is added to
      // that except where one of the two smokes lies.
      const more=apart[1].filter(at=>!apart[0].includes(at)),said=name+' '+seed+' F'+n+' '+more.length+' of '+apart[0].length+' '+more.slice(0,3);
      assert.ok(more.every(at=>smoke.some(d=>lies(d,d.read(n),...at.split(',').map(Number)))),said);
      // The second haze is open where the discs lay over a trail that the layers have and
      // the complete effect does not. There it lays nothing itself.
      const own=name==='burst-2'?more.filter(at=>lies(smoke[1],smoke[1].read(n),...at.split(',').map(Number))):more;
      assert.ok(own.length<=apart[0].length*.12+12,said);
    }
  }
});

test('the smoke and the confirmed version are chosen, saved and taken back one without the other',()=>{
  for(const name of over){
    const {source,layer,edition,fire,whole,length}=effects[name],base=name.split('-')[0],plain=impactDocument(base,'whole',17,'original');
    // Four complete effects: the original, the confirmed version, the smoke alone and both.
    const four=[undefined,whole.original,edition,whole.candidate].map(id=>{
      const doc=structuredClone(plain);
      setEdition(doc.cues[0].options,id);
      const again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.equal(again.cues[0].options.edition,id);
      const project=compileGuidedDocument(again).recipe.assets[0].project,compiled=compileProject(project);
      return n=>copy(renderProject(project,n/30,{compiled,planesOnly:true}).frame);
    });
    const of=(doc,key)=>doc.cues.find(cue=>cue.effect==='extracted-'+source.split('/')[1]+'-'+key).options.edition;
    const pair=Object.fromEntries(['fire','smoke','both'].map(form=>{
      const doc=pairDocument(name,17,form),again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.deepEqual(again,doc);
      assert.deepEqual([of(again,fire.layer),of(again,layer)],[form==='smoke'?undefined:fire.edition,form==='fire'?undefined:edition],name+' '+form);
      return [form,again];
    }));
    // From both, either is taken back and the other stays.
    for(const [gone,left] of [[fire.edition,'smoke'],[edition,'fire']]){
      const back=structuredClone(pair.both);
      for(const cue of back.cues)if(cue.options.edition===gone)setEdition(cue.options,undefined);
      assert.deepEqual(back.cues,pair[left].cues);
    }
    let fires=0,smokes=0;
    for(let n=1;n<length;n+=4){
      const [none,old,gray,all]=four.map(read=>read(n)),said=name+' F'+n;
      fires+=differ(none.color,old.color)+differ(none.light,old.light)>0;smokes+=differ(old.color,all.color)>0;
      // What neither of the two changes, both leave as it is.
      all.color.forEach((c,i)=>{
        const o=none.color[i];
        if(old.color[i]===o&&gray.color[i]===o)assert.equal(c,o,said);
      });
      // The small smoke has the light of what it is laid over, and only the snowflake another.
      assert.equal(differ(none.light,gray.light)+differ(old.light,all.light),0,said);
      if(fire.layer!=='snowflake')assert.equal(differ(none.light,old.light),0,said);
    }
    // The narrow glow is another one for a few frames only.
    assert.ok(fires>1&&smokes>3,[name,fires,smokes].join(' '));
  }
});

test('it is there when the original is and never when that is not',()=>{
  // The last trace of a puff has one or two steps of 255. There the new one may be gone.
  const said=(name,seed,n,f)=>[name,seed,'F'+n,area(f,1)].join(' ');
  const start={warp:{1:5,17:2,53:1},shatter:{1:43,17:43,53:43},sunken:{1:44,17:44,53:44}};
  for(const name of own)for(const seed of [...effects[name].seeds,940,999999]){
    const [was,is]=read(name,seed),first=[was,is].map(list=>list.findIndex((f,n)=>area(f,1)>0&&n>(name==='shatter'?42:-1)));
    was.forEach((f,n)=>{
      if(!area(f,1))assert.equal(area(is[n],1),0,said(name,seed,n,is[n]));
      if(area(f,6))assert.ok(area(is[n],1),said(name,seed,n,f));
    });
    assert.equal(first[0],first[1],name+' '+seed+' '+first);
    if(start[name]?.[seed])assert.equal(first[1],start[name][seed],name+' '+seed);
    // Some seeds let a little steam off the ice before. The block breaks in one frame.
    if(name==='shatter')for(const list of [was,is])assert.ok(area(list[43],1)>150&&area(list[42],1)<60,said(name,seed,42,list[42]));
  }
});

test('it swells and goes as the original, in the same place',()=>{
  const drift=[];
  for(const name of own){
    const away=[];
    for(const seed of effects[name].seeds.slice(0,4)){
      const drawings=both(name,'smoke',seed),[a,b]=read(name,seed).map((list,k)=>list.map(f=>lying(drawings[k],f))),top=Math.max(...a.map(v=>v.much));
      const [ma,mb]=[a,b].map(list=>mean(list.map(v=>v.much))),sum=(p,q)=>p.reduce((n,v,i)=>n+v*q[i],0),[da,db]=[a.map(v=>v.much-ma),b.map(v=>v.much-mb)];
      const like=sum(da,db)/Math.sqrt(sum(da,da)*sum(db,db));
      assert.ok(like>.9,[name,seed,like].join(' '));
      away.push(...a.flatMap((v,n)=>v.much>top*.3?[[b[n].x-v.x,b[n].up-v.up]]:[]));
    }
    drift.push([name,mean(away.map(v=>v[0])),mean(away.map(v=>v[1]))]);
  }
  // The cold that runs down and the dust that settles lie lower, by a few cells.
  assert.ok(drift.every(([name,x,y])=>Math.abs(x)<4&&y<2&&y>(name==='shatter'?-11:-6)),drift.join(' '));
});

test('no row of discs: fewer and larger pieces, about as much smoke',()=>{
  const rows={};
  for(const name of own){
    const count=[[],[]],share=[[],[]],much=[[],[]];
    for(const seed of effects[name].seeds.slice(0,4))read(name,seed).forEach((list,i)=>{
      const least=Math.max(60,.3*Math.max(...list.map(f=>area(f,40))));
      list.forEach((f,n)=>{
        much[i].push(mass(f));
        if(n%3||area(f,40)<least)return;
        const all=pieces(f);
        count[i].push(all.filter(v=>v>3).length);
        share[i].push(all[0]/all.reduce((k,v)=>k+v,0));
      });
    });
    rows[name]=[...count,...share,...much].map(mean).map(v=>+v.toFixed(2));
  }
  for(const [name,[a,b,c,d,p,q]] of Object.entries(rows)){
    // The burst and the rocket were one heap of discs before.
    assert.ok(['burst','burst-2','rocket'].includes(name)?d>.85:b<a&&d>c*1.15,name+' '+JSON.stringify(rows));
    assert.ok(q>p*.8&&q<p*(name==='shatter'?2:1.75),name+' '+[p,q]);
  }
});

test('each keeps its own colour',()=>{
  const at={frost:26,shatter:50,burst:30,'burst-2':30,rocket:44,warp:16,dirt:24,sunken:54};
  for(const [name,n] of Object.entries(at)){
    const [a,b]=forms.map(form=>{
      const all=effects[name].seeds.map(seed=>{
        const sum=[0,0,0];
        let whole=0;
        impactDrawing(name,'smoke',seed,form).read(n).color.forEach(v=>{
          const a=v>>>24;
          if(a<30)return;
          whole+=a;
          [v&255,v>>8&255,v>>16&255].forEach((k,j)=>{sum[j]+=a*k;});
        });
        return sum.map(v=>v/whole);
      });
      return [0,1,2].map(i=>mean(all.map(v=>v[i])));
    });
    assert.ok(a.every((v,i)=>Math.abs(v-b[i])<30),name+' '+JSON.stringify([a,b]));
  }
});

test('each does what its effect asks of it',()=>{
  const at=(name,seed,n,form,wanted)=>{const d=impactDrawing(name,'smoke',seed,form),f=d.read(n);return lying(d,f,wanted);};
  const seeds=name=>[...effects[name].seeds,940];
  for(const seed of seeds('frost')){
    // The wave lies on the floor and is as far out as the discs were.
    for(const n of [20,28,36]){
      const [a,b]=forms.map(form=>at('frost',seed,n,form));
      assert.ok(b.up<6&&Math.abs(b.wide-a.wide)<10,['frost',seed,n,a.up,b.up,a.wide,b.wide].join(' '));
    }
  }
  for(const seed of seeds('shatter')){
    // The cold sinks where the discs rose, and runs out.
    const [early,late]=[44,56].map(n=>at('shatter',seed,n,'candidate')),[from,to]=[44,56].map(n=>at('shatter',seed,n,'original'));
    assert.ok(late.up<early.up+.5&&late.up<to.up-3&&to.up>from.up&&late.wide>early.wide,['shatter',seed,early.up,late.up,from.up,to.up].join(' '));
  }
  for(const seed of seeds('warp'))for(const n of [14,18,24]){
    // Nothing worth seeing where somebody is about to stand, and smoke on both sides.
    const d=impactDrawing('warp','smoke',seed,'candidate'),f=copy(d.read(n)),all=lying(d,f),middle=lying(d,f,x=>Math.abs(x)<5),[left,right]=[-1,1].map(s=>lying(d,f,x=>x*s>5).much);
    assert.ok(middle.much<all.much*.05&&Math.min(left,right)>all.much*.1&&all.up<10,['warp',seed,n,middle.much,left,right,all.much,all.up].join(' '));
  }
  // The cloud of a burst is full at first and hollow later, with smoke all round.
  for(const [name,early,late] of [['burst',15,48],['rocket',34,64]])for(const seed of seeds(name)){
    const d=impactDrawing(name,'smoke',seed,'candidate'),shape=n=>{
      const f=copy(d.read(n)),high=name==='rocket'?up=>up>150:up=>up>-28,c=lying(d,f,(x,up)=>high(up)),far=(x,up)=>Math.hypot(x-c.x,up-c.up),size=Math.sqrt(mean([0]))+Math.sqrt(area(f,20)/Math.PI);
      const within=(p,q)=>lying(d,f,(x,up)=>high(up)&&far(x,up)>=p*size&&far(x,up)<q*size).much/(q*q-p*p);
      const round=Array.from({length:6},(_,k)=>lying(d,f,(x,up)=>high(up)&&Math.floor((Math.atan2(up-c.up,x-c.x)+Math.PI)/Math.PI*3)%6===k).much);
      return {middle:within(0,.35)/within(.5,1),least:Math.min(...round)/mean(round)};
    },[a,b]=[early,late].map(shape);
    assert.ok(b.middle<a.middle*.5&&b.middle<1.05&&b.least>.5,[name,seed,a.middle,b.middle,b.least].join(' '));
  }
  // The way of the rocket is a thread and no row of dots: fewer gaps in it from top to bottom.
  const gaps=(d,f)=>{let runs=0,last=false;for(let v=0;v<d.y-14;v++){let now=false;for(let u=0;u<f.w;u++)now||=f.color[v*f.w+u]>>>24>=12;runs+=now&&!last;last=now;}return runs;};
  const [dots,thread]=both('rocket','smoke',12).map((_,k)=>mean(effects.rocket.seeds.flatMap(seed=>[12,16,20].map(n=>{const d=impactDrawing('rocket','smoke',seed,forms[k]);return gaps(d,d.read(n));}))));
  assert.ok(thread<dots*.6,'rocket '+[dots,thread]);
  // The dust of both comes down in the end where the discs went on rising.
  for(const [name,most,end] of [['dirt',24,40],['sunken',50,64]]){
    const [a,b]=[most,end].map(n=>mean(seeds(name).map(seed=>at(name,seed,n,'candidate').up))),[c,d]=[most,end].map(n=>mean(seeds(name).map(seed=>at(name,seed,n,'original').up)));
    assert.ok(b<a-.3&&d>c+.3&&b<d-1,[name,a,b,c,d].join(' '));
  }
});

test('nothing lies far under the floor and the haze of the rocket stays up',()=>{
  for(const name of ['frost','shatter','warp','dirt','sunken'])for(const seed of [...effects[name].seeds,940]){
    const [was,is]=both(name,'smoke',seed).map(d=>Math.min(...Array.from({length:Math.ceil(effects[name].length/2)},(_,n)=>lowest(d,d.read(n*2))??999)));
    assert.ok(is>=Math.min(-3,was),[name,seed,was,is].join(' '));
  }
  for(const seed of effects.rocket.seeds){
    // After the thread is gone.
    const [was,is]=both('rocket','smoke',seed).map(d=>Math.min(...[70,80,90].map(n=>lowest(d,d.read(n))??999)));
    assert.ok(is>150&&is>was-12,['rocket',seed,was,is].join(' '));
  }
});

test('nothing jumps',()=>{
  const step=(a,b)=>a.color.reduce((sum,v,i)=>sum+Math.abs((v>>>24)-(b.color[i]>>>24)),0)/255;
  for(const name of own)for(const seed of effects[name].seeds.slice(0,3)){
    const lists=read(name,seed),peak=Math.max(...lists[1].map(mass)),steps=lists.map(list=>list.slice(1).map((f,n)=>step(f,list[n])));
    // Where there is more smoke than there was, more of it moves.
    const more=Math.max(1,mean(lists[1].map(mass))/mean(lists[0].map(mass)));
    assert.ok(mean(steps[1])<mean(steps[0])*1.35*more&&Math.max(...steps[1])<Math.max(...steps[0])*1.5*more+peak*.05,[name,seed,...steps.map(mean),...steps.map(v=>Math.max(...v)),peak].join(' '));
  }
});

test('a frame is the same whatever was drawn before it',()=>{
  for(const name of names){
    const seed=effects[name].seeds[1],d=impactDrawing(name,effects[name].kinds.whole?'whole':'smoke',seed,'candidate'),last=effects[name].length-1,at=[effects[name].first,Math.floor(last/3),last],first=at.map(n=>copy(d.read(n)));
    for(const i of [2,0,1,0,2]){
      const f=d.read(at[i]);
      assert.equal(differ(f.color,first[i].color)+differ(f.light,first[i].light),0,name+' F'+at[i]);
    }
  }
});

test('no seed leaves the frame, and the preview shows all of the default one',()=>{
  for(const name of own){
    for(const seed of [...before.far[name.split('-')[0]],999999]){
      const d=impactDrawing(name,'smoke',seed,'candidate');
      for(let n=0;n<effects[name].length;n+=3)assert.ok(!edges(d.read(n)).some(Boolean),name+' '+seed+' F'+n);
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
  assert.deepEqual(Object.keys(views),Object.keys(effects));
  for(const name of names){
    const {width,left,top,below,low=16}=views[name][1],near=views[name][4];
    for(const [seed,n] of before.borders[name.split('-')[0]])for(const kind of ['whole','smoke']){
      const two=both(name,kind,seed),window=[left,top,width-left,kind==='smoke'?Math.min(below,low):below];
      for(const d of two)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,reach(d,d.read(n)),'|',window].join(' '));
      assert.deepEqual([two[0].x,two[0].y],[two[1].x,two[1].y]);
    }
    assert.ok(near.left<=left&&near.width-near.left<=width-left&&near.top<=top&&near.below<=below,name);
  }
});

test('open, save, go back and export, as a layer and as a complete effect',()=>{
  const fits=[];
  for(const name of names)for(const kind of Object.keys(effects[name].kinds)){
    const {edition,whole,first}=effects[name],id=kind==='whole'&&whole?whole.candidate:edition,doc=impactDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    assert.deepEqual([doc.seed,doc.cues.length,doc.cues[0].options.edition],[17,1,id]);
    const back=structuredClone(doc);
    setEdition(back.cues[0].options,kind==='whole'?whole?.original:undefined);
    assert.deepEqual(back.cues,impactDocument(name,kind,17,'original').cues);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[0].project);
    const [p,q]=[now,old].map(project=>copy(renderProject(project,first/30,{compiled:compileProject(project),planesOnly:true}).frame));
    assert.ok(differ(p.color,q.color)>0,name+' '+kind);
    assert.equal(differ(p.color,impactDrawing(name,kind,17,'candidate').read(first).color),0,name+' '+kind);
    const [a,b]=[old,now].map(project=>{try{return buildAtlas(project);}catch(error){return error.message;}});
    if(typeof a==='string'){assert.equal(a,b);continue;}
    fits.push(name+' '+kind);
    assert.deepEqual([a.width,a.height,b.stats.clippedFrames<=a.stats.clippedFrames],[b.width,b.height,true]);
    assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k]));
  }
  assert.ok(['burst whole','warp smoke','shatter smoke'].every(v=>fits.includes(v)),fits.join());
  // The three without a complete effect are files with all of their layers, one of them new.
  for(const [name,count] of [['shatter',9],['rocket',10],['warp',14]]){
    const [now,old]=['candidate','original'].map(form=>impactDocument(name,'whole',17,form));
    assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(now)),now);
    assert.deepEqual(now.cues.map(cue=>cue.options.edition).filter(Boolean),[effects[name].edition]);
    assert.deepEqual([now.cues.length,materialCatalog.filter(p=>p.source===effects[name].source).length],[count,count]);
    assert.ok(old.cues.every(cue=>!cue.options.edition));
    assert.deepEqual({...now,name:''},{...layersDocument(name,17,'candidate'),name:''});
  }
});

test('the packaged text fits and refuses a changed original',()=>{
  const call={frost:'ps.draw(p, "back");',burst:'ps.draw(p, "back");',dirt:'drawDirt(p, ps, "back");',sunken:'ps.draw(p, "back");'};
  for(const name of complete){
    const {kinds,edition,whole}=effects[name],id=whole?.candidate??edition,{source}=upstreamBundles.find(b=>b.id===kinds.whole),text=editionSource(kinds.whole,source,id),line=call[name.split('-')[0]];
    assert.ok(source.includes(line)&&text.length<LIMITS.sourceBytes*.9,name+' '+text.length);
    assert.throws(()=>editionSource(kinds.whole,source.replaceAll(line,'void 0;'+line.slice(1)),id),/달라졌습니다/,name);
  }
});

test('nothing in the drawing knows a seed or a frame',()=>{
  // Every puff has a number of its own from the simulation, called seed there.
  const text=readFileSync(new URL('../src/effects/material-parts/mist-dust.js',import.meta.url),'utf8');
  assert.ok(!/\bseed\s*[=!<>]==?|\bseeds\b|\bframe\b\s*[=!<>]|Math\.random|Date\./.test(text));
  assert.deepEqual([...Object.keys(mistLooks),...Object.keys(burstLooks6),...Object.keys(dustLooks)].sort(),[...new Set(own.map(name=>effects[name].source))].sort());
  assert.ok(names.every(name=>getMaterial(layerId(name))));
});
