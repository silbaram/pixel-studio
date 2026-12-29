// The fifth bundle of the smoke family: seven effects that keep giving off smoke, and the
// soot over the flame pillar, in drawings that are confirmed as versions. A document
// that names one draws it, and the original stays what everything else draws. Where the
// fire, the core or the dust of the same effect has a version of its own, they do not
// touch each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {LIMITS,compileProject,renderProject} from '../src/core/runtime.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {buildAtlas} from '../src/core/export.js';
import {resolveOptions} from '../upstream/src/core/fx.js';
import {P,PF,Particles,mix,scale,smooth} from '../upstream/src/core/index.js';
import {smokePuff} from '../upstream/src/fx/fire/_lib.js';
import * as breath from '../upstream/src/fx/fire/fire-breath.js';
import * as jet from '../upstream/src/fx/fire/flamethrower.js';
import * as tornado from '../upstream/src/fx/fire/fire-tornado.js';
import * as pillar from '../upstream/src/fx/fire/flame-pillar.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {getMaterial,materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionRoom,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {steadyRuns} from '../src/effects/material-parts/steady-runs.js';
import {createSteadyParticles,createSteadySmoke,steadyLooks} from '../src/effects/material-parts/steady-smoke.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {area,backs,edges,effects,forms,impactBundle,impactDrawing,layerId,lowest,mass,pairDocument,picture,reach,round} from '../tools/smoke-batch-5/drawings.js';
import {impactDocument} from '../tools/smoke-batch-5/review.js';
import {views} from '../tools/smoke-batch-5/views.js';

const before=JSON.parse(readFileSync(new URL('fixtures/smoke-batch-5-original.json',import.meta.url)));
const names=Object.keys(effects),own=names.filter(name=>!effects[name].whole),over=names.filter(name=>effects[name].whole);
const loops=own.filter(name=>effects[name].loop),complete=names.filter(name=>effects[name].kinds.whole);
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

test('the list of its own effect offers each and no other list does, and none is chosen by itself',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  const mine=new Set(names.flatMap(name=>[effects[name].edition,...effects[name].whole?[effects[name].whole.candidate]:[]]));
  assert.equal(mine.size,14);
  // What the smoke of the summoning was before its end was mended is not among them.
  assert.ok(!ids.some(id=>draftsFor(id).some(e=>mine.has(e.id))));
  assert.ok(names.every(name=>effects[name].confirmed===true));
  assert.deepEqual(ids.filter(id=>editionsFor(id).some(e=>mine.has(e.id))).sort(),own.flatMap(name=>[layerId(name),...Object.values(effects[name].kinds)]).sort());
  for(const name of names){
    const {kinds,edition,title,whole}=effects[name];
    for(const id of [layerId(name),kinds.smoke]){
      const list=editionsFor(id).filter(e=>mine.has(e.id));
      assert.ok(list.some(e=>e.id===edition)&&list.length===(kinds.smoke.includes('pillar')?2:1),id);
      if(!whole)assert.equal(list[0].label,title);
    }
    if(kinds.whole)assert.ok(editionsFor(kinds.whole).some(e=>e.id===(whole?.candidate??edition)),name);
    for(const e of Object.values(kinds).flatMap(id=>editionsFor(id)))assert.ok(e.hint&&!/검토|선택판|추천/.test(e.label+e.hint),e.id);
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
    for(let n=k%4;n<effects[name].length;n+=effects[name].loop?9:16){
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

test('every puff of the three fires is the one of the original, cell by cell',()=>{
  // What the original writes with an opacity, in its order. Its smoke comes first, and the
  // cough of the flamethrower last.
  const recorder=()=>{
    const out=[],p=new Proxy({},{get:(_,key)=>key==='toX'?x=>x:key==='toY'?(x,y)=>y:key==='fromX'?x=>x:key==='fromY'?(x,y)=>y:
      key==='blendPx'||key==='blend'?(x,y,c,a)=>out.push([x,y].map(v=>v.toFixed(6)).join()+' '+c+' '+a.toFixed(9)):()=>{}});
    return [p,out];
  };
  const third=Math.PI*2/3,strong={breath:.7,jet:.85,tornado:1};
  let count=0;
  for(const [name,{draw,meta}] of Object.entries({breath,jet,tornado}))for(const seed of [...effects[name].seeds.slice(0,3),999999]){
    const run=steadyRuns[effects[name].source]({seed}),o=resolveOptions(meta,{seed});
    for(let n=0;n<effects[name].length;n+=2){
      const puffs=run(n/30),[p,all]=recorder(),[q,mine]=recorder(),[r,end]=recorder();
      draw(p,n/30,o);
      for(const {x,y,age,life,size,col,big,mark,last} of puffs){
        let at=[x,y];
        // The column lets most of its smoke go in three places of its rim. With the angle of
        // the original it is found where that has it.
        if(name==='tornado'){
          const a=mark/15.9,from=a+(Math.round(a/third)*third-a)*.8+age*3,R=18.5*(.8+age*.5);
          at=[x+(Math.cos(a+age*3)-Math.cos(from))*R,y+(Math.sin(a+age*3)-Math.sin(from))*R*.25];
        }
        smokePuff(last?r:q,...at,1-age/life,size,col,!!big,last?.8:strong[name]);
      }
      const said=name+' '+seed+' F'+n;
      assert.equal(sha(all.slice(0,mine.length).join()),sha(mine.join()),said);
      if(end.length)assert.equal(sha(all.slice(-end.length).join()),sha(end.join()),said+' cough');
      count+=mine.length+end.length;
      // Where each was a moment ago is where it was then.
      for(const {x,y,back} of puffs)assert.ok(Math.hypot(back(0)[0]-x,back(0)[1]-y)<1e-6,said);
    }
  }
  assert.ok(count>1e6,String(count));
});

test('nothing changes but where one of the two smokes lies, and the light never does',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,2)){
    const smoke=both(name,'smoke',seed),whole=both(name,'whole',seed);
    let changed=0;
    for(let n=seed%5;n<effects[name].length;n+=6){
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

test('the fire, the beast, the gate and the sparks stay as visible as they were',()=>{
  // How far the smoke takes the colour of what is not smoke from its own, of 255. Over the
  // gate and the beast there is smoke in the original too.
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
    const {source,fire,loop,length}=effects[name],sums=forms.map(form=>{
      const bundle=impactBundle(name,seed,form);
      if(fire)setEdition(bundle.layers.find(l=>l.id===source+'#'+fire.layer),fire.edition);
      return createBundlePlayer(bundle);
    }),whole=both(name,'whole',seed),smoke=both(name,'smoke',seed);
    for(let n=1;n<length;n+=loop?4:7){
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
      // that except where one of the two smokes lies, and to the fires nothing at all.
      const more=apart[1].filter(at=>!apart[0].includes(at)),said=name+' '+seed+' F'+n+' '+more.length+' '+more.slice(0,3);
      assert.ok(more.every(at=>smoke.some(d=>lies(d,d.read(n),...at.split(',').map(Number)))),said);
      assert.ok(loop?more.length===0:more.length<=apart[0].length*.1+12,said);
    }
  }
});

test('the dust at the foot of the pillar and its core stay, whichever of them is confirmed',()=>{
  // Far enough from the column there is only dust. It is the original's, or the confirmed one.
  for(const seed of effects.soot.seeds){
    for(const name of ['soot','soot-dust']){
      const [a,b]=both(name,'smoke',seed);
      let dust=0,off=0;
      for(let n=0;n<effects.soot.length;n++){
        const [f,g]=[a,b].map(d=>copy(d.read(n)));
        f.color.forEach((c,i)=>{
          const x=i%f.w+.5-a.x,y=Math.floor(i/f.w)-a.y;
          if(Math.abs(x)<40||y<-40)return;
          dust+=c>>>24>0;off+=c!==g.color[i];
        });
      }
      assert.ok(dust>3000&&off===0,[name,seed,dust,off].join(' '));
    }
    // The two kinds of dust are two drawings.
    const [plain,skirt]=['soot','soot-dust'].map(name=>impactDrawing(name,'smoke',seed,'candidate'));
    assert.ok(differ(copy(plain.read(34)).color,skirt.read(34).color)>300);
  }
  // Every grain of dust goes back to the painter as it came, and all of the soot is taken.
  for(const seed of effects.soot.seeds.slice(0,3)){
    const canvas=new Proxy({},{get:()=>()=>{}}),draw=Particles.prototype.draw,fx=pillar.create(resolveOptions(pillar.meta,{seed})),taken=[];
    const look=steadyLooks['fire/flame-pillar'],hand=createSteadyParticles((p,puffs)=>taken.push(...puffs),{SMOKE:P.SMOKE,BIG:PF.BIG},look);
    let list,dust=0,soot=0;
    try{
      Particles.prototype.draw=function(p,layer){list=this.list;return draw.call(this,p,layer);};
      for(let n=0;n<150;n++){
        if(n)for(let i=0;i<4;i++)fx.update(1/30/4);
        fx.draw(canvas);
        if(!list)continue;
        taken.length=0;
        const left=hand(null,list,n/30),mine=q=>q.k===P.SMOKE&&!q.col;
        assert.ok(left.length===list.filter(q=>!mine(q)).length&&left.every(q=>list.includes(q)),seed+' F'+n);
        assert.equal(taken.length,list.filter(q=>mine(q)&&!(q.delay>0)).length);
        dust+=left.filter(q=>q.k===P.SMOKE).length;soot+=taken.length;
      }
    }finally{Particles.prototype.draw=draw;}
    assert.ok(dust>100&&soot>500,[seed,dust,soot].join(' '));
  }
});

test('the smoke and the other version are chosen, saved and taken back one without the other',()=>{
  for(const name of over.filter(name=>effects[name].fire)){
    const {source,layer,edition,fire,whole,before:other,kinds,length,first}=effects[name],base=name.split('-')[0],plain=impactDocument(base,'whole',17,'original');
    // Four complete effects: what the smoke is laid over, without the smoke and with it, and
    // the smoke over the original.
    const four=[undefined,whole.original,other?edition:effects[base].edition,whole.candidate].map(id=>{
      const doc=structuredClone(plain);
      setEdition(doc.cues[0].options,id);
      const again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.equal(again.cues[0].options.edition,id);
      const project=compileGuidedDocument(again).recipe.assets[0].project,compiled=compileProject(project);
      return n=>copy(renderProject(project,n/30,{compiled,planesOnly:true}).frame);
    });
    const pair=['fire','smoke','both'].map(form=>{
      const doc=pairDocument(name,17,form),again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.deepEqual(again,doc);
      const of=key=>again.cues.find(cue=>cue.effect==='extracted-'+source.split('/')[1]+'-'+key).options.edition;
      assert.deepEqual([of(fire.layer),of(layer)],[form==='smoke'?undefined:fire.edition,form==='fire'?other?.edition:edition],name+' '+form);
      return again;
    });
    const back=structuredClone(pair[2]);
    for(const cue of back.cues)if(cue.options.edition===fire.edition)setEdition(cue.options,undefined);
    assert.deepEqual(back.cues,pair[1].cues);
    let fires=0,smokes=0;
    for(let n=first%7;n<length;n+=7){
      const [none,hot,gray,all]=four.map(read=>read(n)),said=name+' F'+n;
      fires+=differ(none.color,hot.color)>0;smokes+=differ(hot.color,all.color)>0;
      // What neither of the two changes, both leave as it is.
      if(!other)all.color.forEach((c,i)=>{
        const o=none.color[i];
        if(hot.color[i]===o&&gray.color[i]===o)assert.equal(c,o,said);
      });
      for(const f of [hot,gray,all])assert.equal(differ(f.light,none.light),0,said);
    }
    assert.ok(fires>3&&smokes>3,[name,fires,smokes].join(' '));
    assert.equal(kinds.whole,effects[base].kinds.whole);
  }
});

test('what hangs in the air does not come down to the floor',()=>{
  // The breath leaves a mouth high over the ground, where nothing is under it.
  for(const name of ['breath','jet','tornado','dissolve','emp'])for(const seed of [...effects[name].seeds,940]){
    const [was,is]=both(name,'smoke',seed).map(d=>Math.min(...Array.from({length:Math.ceil(effects[name].length/3)},(_,n)=>lowest(d,d.read(n*3))??999)));
    assert.ok(is>=was-(name==='breath'?9:3)&&is>={breath:-24,jet:-2,tornado:70,dissolve:2,emp:-1}[name],[name,seed,was,is].join(' '));
  }
});

// The smoke of the pillar holds the dust on the floor as well, whose lowest cell hides how low
// the soot comes. So what is looked at is the part that is not the same on both sides. The
// dust below it, the original or the confirmed one, is on both.
const upper=(a,b,w,y)=>{
  let cells=0,dust=0,low=Infinity,dense=Infinity;
  b.forEach((v,i)=>{
    const up=y-1-Math.floor(i/w);
    if(v===a[i]){dust+=up<12&&v>>>24>=40;return;}
    cells++;low=Math.min(low,up);
    if(v>>>24>=40)dense=Math.min(dense,up);
  });
  return {cells,dust,low,dense};
};
test('the soot over the pillar stays high, whatever dust lies on the floor below it',()=>{
  for(const name of ['soot','soot-dust'])for(const seed of [...effects[name].seeds,7,940]){
    const [a,b]=both(name,'smoke',seed);
    let low=Infinity,cells=0,dust=0;
    for(let n=0;n<effects[name].length;n+=2){
      const f=a.read(n),old=f.color.slice(),now=b.read(n).color,seen=upper(old,now,f.w,a.y);
      low=Math.min(low,seen.low);cells+=seen.cells;dust+=seen.dust;
      // The same picture with the soot let down to the dust: the lowest cell of all of it is
      // what it was, and this still finds it.
      if(seed===effects[name].seeds[0]&&n===38){
        const down=now.slice(),by=(seen.low-4)*f.w;
        now.forEach((v,i)=>{if(v!==old[i]&&i+by<now.length)down[i+by]=v;});
        assert.ok(lowest(b,{...f,color:down})>=lowest(b,{...f,color:now})&&upper(old,down,f.w,a.y).low<12,name);
      }
    }
    assert.ok(low>=12&&cells>5000&&dust>500,[name,seed,low,cells,dust].join(' '));
  }
});

// How much smoke there is and where its middle lies.
function lying(d,f){
  let sum=0,x=0,y=0;
  f.color.forEach((v,i)=>{const a=v>>>24;if(a){sum+=a;x+=a*(i%f.w+.5-d.x);y+=a*(d.y-.5-Math.floor(i/f.w));}});
  return [sum/255,x/(sum||1),y/(sum||1)];
}
test('it starts, swells and goes as the original, in the same place',()=>{
  const drift=[];
  for(const name of own){
    const away=[];
    for(const seed of effects[name].seeds.slice(0,4)){
      const drawings=both(name,'smoke',seed),[a,b]=read(name,seed).map((list,k)=>list.map(f=>lying(drawings[k],f)));
      const [ma,mb]=[a,b].map(list=>mean(list.map(v=>v[0]))),top=Math.max(...a.map(v=>v[0]));
      if(effects[name].loop)a.forEach((v,n)=>assert.ok(b[n][0]>v[0]*.6&&b[n][0]<v[0]*2,[name,seed,'F'+n,v[0],b[n][0]].join(' ')));
      else{
        const sum=(p,q)=>p.reduce((n,v,i)=>n+v*q[i],0),[da,db]=[a.map(v=>v[0]-ma),b.map(v=>v[0]-mb)];
        const [s,t]=[a,b].map(list=>list.findIndex(v=>v[0]>.3)),[p,q]=[a,b].map(list=>list.findLastIndex(v=>v[0]>top*.03));
        assert.ok(sum(da,db)/Math.sqrt(sum(da,da)*sum(db,db))>.9&&Math.abs(s-t)<=2&&q<=p+5&&q>=p-10,[name,seed,s,t,p,q].join(' '));
      }
      away.push(...a.flatMap((v,n)=>v[0]>top*.3?[[b[n][1]-v[1],b[n][2]-v[2]]]:[]));
    }
    drift.push([name,mean(away.map(v=>v[0])),mean(away.map(v=>v[1]))]);
  }
  // The tails lie back towards where the smoke comes from, seven cells in the jet, which is
  // the longest. Less than a twentieth of the picture is no other place.
  assert.ok(drift.every(([name,x,y])=>Math.hypot(x,y)<views[name][1].width*.05),drift.join(' '));
});

test('fewer discs, about as much smoke',()=>{
  // The soot is measured over the column alone. Its small discs were too small to be counted
  // as such, so there the number may only not grow much.
  const most={breath:.75,jet:.85,tornado:.92,summon:.95,portal:.92,dissolve:.8,emp:.9,soot:1.3};
  for(const name of own){
    const arcs=[[],[]],much=[[],[]];
    // Where there is little of it the number says nothing.
    for(const seed of effects[name].seeds.slice(0,4))read(name,seed).forEach((list,i)=>{
      const least=Math.max(40,.3*Math.max(...list.map(f=>area(f,40))));
      list.forEach((f,n)=>{much[i].push(mass(f));if(n%5===0&&area(f,40)>least)arcs[i].push(round(f,20,4));});
    });
    const [a,b]=arcs.map(mean),[p,q]=much.map(mean);
    assert.ok(b<a*most[name]&&q>p*.8&&q<p*1.5,name+' '+[a,b,p,q]);
  }
});

test('each keeps its own colour and gets no light',()=>{
  const at={breath:24,jet:14,tornado:24,summon:48,portal:46,dissolve:50,emp:36,soot:78};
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
    assert.ok(a.every((v,i)=>Math.abs(v-b[i])<32),name+' '+JSON.stringify([a,b]));
  }
});

test('nothing jumps, and the three fires go round without a seam',()=>{
  // One round later every puff is where it was.
  for(const name of loops)for(const seed of effects[name].seeds.slice(0,3)){
    const run=steadyRuns[effects[name].source]({seed}),round=effects[name].length/30;
    for(const t of [0,.4,.8])assert.deepEqual(...[t,t+round].map(at=>run(at).map(q=>[q.x,q.y,q.age,q.mark].map(v=>v.toFixed(5)).join()).sort()),name+' '+seed+' '+t);
  }
  // And so is everything that is drawn of them, with its swing and its colours.
  const masses=[],at=(o,v)=>typeof v==='number'?v.toFixed(3):v,tools={mix,scale,smooth,WHITE:0xffffffff,ramp:[0xffa0a0a0,0xff606060,0xff303030],ember:0xff2040c0};
  for(const name of loops)for(const seed of effects[name].seeds.slice(0,3)){
    const {source,length}=effects[name],run=steadyRuns[source]({seed}),draw=createSteadySmoke(null,(p,list)=>masses.push(list.map(m=>JSON.stringify(m,at)).sort()),tools,steadyLooks[source]);
    for(const t of [0,.4,.8]){
      masses.length=0;
      for(const now of [t,t+length/30])draw(null,run(now),now);
      assert.ok(masses[0].length>5);
      assert.deepEqual(masses[0],masses[1],name+' '+seed+' '+t);
    }
  }
  const step=(a,b)=>a.color.reduce((sum,v,i)=>sum+Math.abs((v>>>24)-(b.color[i]>>>24)),0)/255;
  for(const name of own)for(const seed of effects[name].seeds.slice(0,3)){
    const lists=read(name,seed),peak=Math.max(...lists[1].map(mass)),steps=lists.map(list=>list.slice(1).map((f,n)=>step(f,list[n])));
    // Where there is more smoke than there was, more of it moves.
    const more=Math.max(1,mean(lists[1].map(mass))/mean(lists[0].map(mass)));
    if(effects[name].loop){
      // The last frame is as close to the first as any two that follow each other.
      const [a,b]=lists.map(list=>step(list[0],list.at(-1)));
      assert.ok(b<=Math.max(...steps[1])*1.05&&b<=Math.max(a,...steps[0])*1.1*more,[name,seed,a,b,Math.max(...steps[1]),more].join(' '));
    }
    assert.ok(mean(steps[1])<mean(steps[0])*1.35*more&&Math.max(...steps[1])<Math.max(...steps[0])*1.5*more+peak*.05,[name,seed,...steps.map(mean),...steps.map(v=>Math.max(...v)),peak].join(' '));
  }
});

// What the alpha does not tell. How far the colours of two frames are apart as they are seen,
// and where both have smoke, how much lighter, darker or redder all of it has become. The
// folds that move change single cells but hardly the mean, and a jump of the colours does.
const shown=(a,b)=>{let sum=0;for(let i=0;i<a.length;i+=4)sum+=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));return sum/255;};
function tint(a,b){
  const sum=[0,0,0];
  let cells=0;
  a.forEach((v,i)=>{
    const w=b[i];
    if(v>>>24<40||w>>>24<40)return;
    cells++;
    for(let j=0;j<3;j++)sum[j]+=(v>>j*8&255)-(w>>j*8&255);
  });
  return Math.max(...sum.map(Math.abs))/(cells||1);
}
// The step from the last frame to the first, and the largest between two that follow each other.
const seam=(list,step)=>[step(list.at(-1),list[0]),Math.max(...list.slice(1).map((f,n)=>step(f,list[n])))];
function seamless(list){
  const [tone,most]=seam(list.map(f=>f.color),tint);
  return tone<=Math.min(8,most*1.25)&&Object.keys(backs).every(back=>{
    const [a,b]=seam(list.map(f=>picture(f,back).slice()),shown);
    return a<=b*1.05;
  });
}
test('the colours of the three fires go round without a seam as well',()=>{
  for(const name of names.filter(name=>effects[name].loop))for(const kind of ['smoke','whole'])for(const seed of effects[name].seeds.slice(0,3)){
    const d=impactDrawing(name,kind,seed,'candidate'),list=Array.from({length:effects[name].length},(_,n)=>copy(d.read(n))),said=[name,kind,seed].join(' ');
    assert.ok(seamless(list),said+' '+seam(list.map(f=>f.color),tint));
    // A last frame with the same alpha and other colours: turned round, half as light, a little bluer.
    for(const [i,change] of [v=>v^0xffffff,v=>v&0xff000000|v>>>1&0x7f7f7f,v=>v&0xff00ffff|Math.min(255,(v>>>16&255)+20)<<16].entries()){
      const last=list.at(-1),wrong={...last,color:last.color.map(v=>v>>>24?change(v)>>>0:v)};
      assert.ok(wrong.color.every((v,i)=>v>>>24===last.color[i]>>>24)&&!seamless([...list.slice(0,-1),wrong]),said+' change '+i);
    }
  }
});

// From a second before its end, when the beast burns away.
test('the last smoke of the summoning thins out with its circle and does not go at one stroke',()=>{
  const from=95,cut=125,step=(a,b)=>a.color.reduce((sum,v,i)=>sum+Math.abs((v>>>24)-(b.color[i]>>>24)),0)/255;
  for(const seed of [9,17,53,2,11,34,940,999999]){
    const drawings=[['summon','original'],['summon-first','original'],['summon','candidate']].map(([name,form])=>impactDrawing(name,'smoke',seed,form));
    // Until the circle begins to go out it is the drawing it was.
    for(let n=0;n<=110;n+=n<100?10:1)assert.equal(differ(drawings[1].read(n).color.slice(),drawings[2].read(n).color),0,seed+' F'+n);
    const [was,first,is]=drawings.map(d=>{
      const list=Array.from({length:effects.summon.length-from+1},(_,n)=>copy(d.read(from-1+n))),much=list.map(mass),last=much.findLastIndex(v=>v>0);
      const steps=list.slice(1).map((f,n)=>step(f,list[n]));
      return {last:from-1+last,left:much[last],most:Math.max(...much),before:Math.max(...steps.slice(0,last)),steps,falls:much.slice(1).map((v,n)=>much[n]-v)};
    });
    // None of the three ends earlier or later than the others.
    assert.deepEqual([was.last,first.last,is.last],[cut-1,cut-1,cut-1],String(seed));
    const gentle=v=>v.left<=v.most*.08&&v.left<20&&Math.max(...v.steps)<=was.before&&Math.max(...v.falls)<=v.most*.18;
    assert.ok(gentle(is),[seed,is.left,is.most,Math.max(...is.steps),was.before,Math.max(...is.falls)].join(' '));
    assert.ok(!gentle(was)&&!gentle(first)&&first.left>250,seed+' '+first.left);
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
    for(const seed of [...before.far[name],999999]){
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
  assert.deepEqual(Object.keys(views),names);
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
    const {edition,whole,before:other,first}=effects[name],id=kind==='whole'&&whole?whole.candidate:edition,doc=impactDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    assert.deepEqual([doc.seed,doc.cues.length,doc.cues[0].options.edition],[17,1,id]);
    const back=structuredClone(doc);
    setEdition(back.cues[0].options,kind==='whole'?whole?.original:other?.edition);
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
  assert.ok(['breath whole','jet whole','tornado whole','emp smoke'].every(v=>fits.includes(v)),fits.join());
  // The effect without a complete one is a file with all of its layers, one of them new.
  const [now,old]=['candidate','original'].map(form=>impactDocument('dissolve','whole',17,form));
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(now)),now);
  assert.deepEqual(now.cues.map(cue=>cue.options.edition).filter(Boolean),['ember-smoke']);
  assert.ok(now.cues.length===materialCatalog.filter(p=>p.source===effects.dissolve.source).length&&now.cues.length<=16&&old.cues.every(cue=>!cue.options.edition));
});

test('the packaged text fits and refuses a changed original',()=>{
  const call={breath:'smoke.push([sa, sx, sy, q]);',jet:'smokePuff(p, 8 + a * 20',tornado:'smokePuff(p, x, y, 1 - age / q.life, q.s, SMOKE);',summon:'ps.draw(p',portal:'ps.draw(p',emp:'ps.draw(p',soot:'simDraw(p, ps, H, "back");'};
  for(const name of complete){
    const {kinds,edition,whole}=effects[name],id=whole?.candidate??edition,{source}=upstreamBundles.find(b=>b.id===kinds.whole),text=editionSource(kinds.whole,source,id),line=call[name.split('-')[0]];
    assert.ok(source.includes(line)&&text.length<LIMITS.sourceBytes*.9,name+' '+text.length);
    assert.throws(()=>editionSource(kinds.whole,source.replaceAll(line,'void 0;'+line.slice(1)),id),/달라졌습니다/,name);
  }
});

test('nothing in the drawing knows a seed',()=>{
  // Every puff has a number of its own from the simulation, called seed there.
  for(const file of ['steady-smoke.js','steady-runs.js','closing-smoke.js']){
    const text=readFileSync(new URL('../src/effects/material-parts/'+file,import.meta.url),'utf8');
    assert.ok(!/\bseed\s*[=!<>]==?|\bseeds\b.*\[|Math\.random|Date\./.test(text),file);
  }
  assert.deepEqual(Object.keys(steadyLooks).sort(),own.map(name=>effects[name].source).sort());
  assert.ok(names.every(name=>getMaterial(layerId(name))));
});
