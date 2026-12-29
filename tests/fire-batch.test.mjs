// The first bundle of the fire family: five effects whose fire was round balls, or a
// cone with straight sides, in drawings that are confirmed as versions. A document
// that names one draws it, and the original stays what everything else draws. Where
// the smoke of the same effect has a version of its own, the two do not touch.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,parseGuidedDocument,serializeGuidedDocument,
  validateGuidedDocument} from '../src/core/guided-authoring.js';
import {LIMITS,compileProject,renderProject} from '../src/core/runtime.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {buildAtlas} from '../src/core/export.js';
import {resolveOptions} from '../upstream/src/core/fx.js';
import {P,Particles} from '../upstream/src/core/index.js';
import {pnoise} from '../upstream/src/fx/fire/_lib.js';
import * as meteor from '../upstream/src/fx/fire/meteor.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionRoom,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {breathRun,meteorRun,tornadoRun} from '../src/effects/material-parts/fire-runs.js';
import {createTornadoFire} from '../src/effects/material-parts/flame-masses.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {area,backs,edges,effects,fireBundle,fireDrawing,forms,layerId,pairDocument,picture,reach,thin} from '../tools/fire-batch/drawings.js';
import {fireDocument} from '../tools/fire-batch/review.js';
import {views} from '../tools/fire-batch/views.js';

const before=JSON.parse(readFileSync(new URL('fixtures/fire-batch-original.json',import.meta.url)));
const names=Object.keys(effects),five=names.filter(name=>!effects[name].whole),over=names.filter(name=>effects[name].whole);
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
  const mine=names.flatMap(name=>[effects[name].whole?.candidate??effects[name].edition]);
  assert.equal(new Set(mine).size,9);
  assert.ok(!ids.some(id=>draftsFor(id).some(e=>mine.includes(e.id))));
  assert.ok(Object.values(effects).every(e=>e.confirmed===true));
  const own=five.flatMap(name=>[layerId(name),...Object.values(effects[name].kinds)]);
  assert.deepEqual(ids.filter(id=>editionsFor(id).some(e=>mine.includes(e.id))).sort(),own.sort());
  // A layer has the fire alone. Together with a smoke it is only there for a complete effect.
  for(const name of names){
    const {kinds,edition,title,whole}=effects[name],list=editionsFor(kinds.whole).map(e=>e.id);
    assert.ok(list.includes(whole?.candidate??edition),name);
    for(const id of [layerId(name),kinds.smoke])assert.deepEqual(editionsFor(id).map(e=>[e.id,e.label]),[[edition,title]],id);
    for(const e of editionsFor(kinds.whole).filter(e=>mine.includes(e.id)))assert.ok(e.hint&&!/검토|선택판|추천/.test(e.label+e.hint),e.id);
    for(const id of Object.values(kinds))assert.ok(!('edition' in createGuidedCue(id).options));
    assert.ok(!('edition' in newMaterialLayer(layerId(name))));
  }
  for(const name of five)for(const other of five)if(other!==name){
    const doc=fireDocument(other,'whole',17,'original');
    for(const cue of doc.cues)cue.options.edition=effects[name].edition;
    assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,other+' '+name);
  }
});

test('the comparison shows what the editor shows for the same work file, cell by cell',()=>{
  for(const [k,name] of names.entries())for(const form of forms)for(const back of Object.keys(backs)){
    const seed=effects[name].seeds[k%3],{recipe,scenario}=compileGuidedDocument(fireDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=fireDrawing(name,'whole',seed,form);
    for(let n=0;n<effects[name].length;n+=9){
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

test('the fire of the meteor and the breath is the one of the original, in every frame',()=>{
  // What the original is about to draw is looked at on its way to its own particles.
  const canvas=new Proxy({},{get:()=>()=>{}}),own=Particles.prototype.draw;
  let seen,count=0;
  try{
    Particles.prototype.draw=function(p,layer){seen=this;return own.call(this,p,layer);};
    for(const seed of [...effects.meteor.seeds,940]){
      const fx=meteor.create(resolveOptions(meteor.meta,{seed})),run=meteorRun({seed});
      for(let n=0;n<150;n++){
        if(n)for(let i=0;i<4;i++)fx.update(1/30/4);
        fx.draw(canvas);
        const fire=list=>list.filter(q=>q.k===P.FIRE).map(q=>[q.x,q.y,q.vx,q.vy,q.life,q.max,q.size,q.seed,q.delay,q.flag]);
        const [a,b]=[seen.list,run(n/30).list].map(fire);
        assert.deepEqual(b,a,'meteor '+seed+' F'+n);
        count+=a.length;
      }
    }
  }finally{Particles.prototype.draw=own;}
  assert.ok(count>9000,String(count));
  // The breath works its puffs out on the spot. The light of each lies in its centre.
  for(const seed of effects.breath.seeds){
    const run=breathRun({seed}),d=fireDrawing('breath','smoke',seed),e=fireDrawing('breath','smoke',seed,'candidate');
    for(let n=0;n<45;n+=4){
      const f=copy(d.read(n)),{fire}=run(n/30);
      let on=0;
      for(const [age,x,y,q] of fire)if(age/q.fl<.6)on+=f.color[Math.floor(y+d.y)*f.w+Math.floor(x+d.x)]>>>24>0;
      assert.ok(on>=fire.filter(([age,,,q])=>age/q.fl<.6).length*.98,seed+' F'+n+' '+on);
      assert.equal(differ(f.light,e.read(n).light),0,seed+' F'+n);
    }
  }
});

test('nothing but the fire changes: not the light, not the time before it, not the other layers',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,3)){
    const layers=both(name,'smoke',seed),wholes=both(name,'whole',seed),{length,hit}=effects[name];
    let changed=0;
    for(let n=0;n<length;n+=n>hit&&n<hit+12?1:4){
      const [a,b]=layers.map(d=>copy(d.read(n))),[p,q]=wholes.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.light,b.light)+differ(p.light,q.light),0,said);
      changed+=differ(a.color,b.color)>0;
      if(n<=hit)assert.equal(differ(a.color,b.color)+differ(p.color,q.color),0,said);
      // The complete effect only differs where one of the two fires lies.
      const lies=(d,f,x,y)=>{const u=x+d.x,v=y+d.y;return u>=0&&v>=0&&u<f.w&&v<f.h&&f.color[v*f.w+u]>>>24>0;};
      p.color.forEach((c,i)=>{
        if(c===q.color[i])return;
        const x=i%p.w-wholes[0].x,y=Math.floor(i/p.w)-wholes[0].y;
        assert.ok(lies(layers[0],a,x,y)||lies(layers[1],b,x,y),said+' '+[x,y]);
      });
    }
    assert.ok(changed>5,name);
  }
});

test('the ring of the impact, the little fires on the floor and the flying engine stay',()=>{
  // Every cell of the meteor's layer that is not a ball of fire: with the balls held
  // back, the rest of the original is found again in the new drawing.
  for(const seed of effects.meteor.seeds){
    const [a,b]=both('meteor','smoke',seed),run=meteorRun({seed});
    let ring=0,kept=0;
    for(const n of [22,26,29,32,35]){
      const f=copy(a.read(n)),g=copy(b.read(n)),{list}=run(n/30);
      const near=(x,y)=>list.some(q=>q.k===P.FIRE&&q.delay<=0&&Math.hypot(q.x-x,q.y-y)<q.size*2.6+4);
      f.color.forEach((c,i)=>{
        const x=i%f.w+.5-a.x,y=Math.floor(i/f.w)+.5-a.y;
        if(c>>>24<200||near(x,y))return;
        ring++;kept+=g.color[i]===c;
      });
    }
    assert.ok(ring>150&&kept===ring,seed+' '+[ring,kept]);
    // Long after the impact only the little fires burn, and those are the original's.
    for(const n of [70,90,120])assert.equal(differ(copy(a.read(n)).color,b.read(n).color),0,seed+' F'+n);
  }
  for(const seed of effects.missile.seeds){
    const [a,b]=both('missile','whole',seed);
    for(let n=0;n<=effects.missile.hit;n+=2)assert.equal(differ(copy(a.read(n)).color,b.read(n).color),0,seed+' F'+n);
  }
});

test('the fire and the smoke are chosen, saved and taken back one without the other',()=>{
  for(const name of over){
    const {source,layer,edition,smoke,whole,kinds}=effects[name],plain=fireDocument(name.split('-')[0],'whole',17,'original');
    // Four complete effects: neither, the fire, the smoke, both.
    const four=[undefined,edition,smoke.edition,whole.candidate].map(id=>{
      const doc=structuredClone(plain);
      setEdition(doc.cues[0].options,id);
      const again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.equal(again.cues[0].options.edition,id);
      const project=compileGuidedDocument(again).recipe.assets[0].project,compiled=compileProject(project);
      return n=>copy(renderProject(project,n/30,{compiled,planesOnly:true}).frame);
    });
    // The same four of two layers, which have a version each.
    const pair=['fire','smoke','both'].map(form=>{
      const doc=pairDocument(name,17,form),again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.deepEqual(again,doc);
      const of=key=>again.cues.find(cue=>cue.effect==='extracted-'+source.split('/')[1]+'-'+key).options.edition;
      assert.deepEqual([of(layer),of(smoke.layer)],[form==='smoke'?undefined:edition,form==='fire'?undefined:smoke.edition],name+' '+form);
      return again;
    });
    const back=structuredClone(pair[2]);
    for(const cue of back.cues)if(cue.options.edition===edition)setEdition(cue.options,undefined);
    assert.deepEqual(back.cues,pair[1].cues);
    let fires=0,smokes=0;
    for(let n=effects[name].hit+3;n<effects[name].length;n+=7){
      const [none,fire,gray,all]=four.map(read=>read(n)),said=name+' F'+n;
      const smoky=differ(none.color,gray.color),hot=differ(none.color,fire.color);
      fires+=hot>0;smokes+=smoky>0;
      // What the smoke alone and the fire alone leave as it is, both leave as it is.
      all.color.forEach((c,i)=>{
        const o=none.color[i];
        if(fire.color[i]===o&&gray.color[i]===o)assert.equal(c,o,said);
        else if(fire.color[i]===o&&gray.color[i]!==o&&fireAt(name,17,n,i,none.w)===0)assert.equal(c,gray.color[i],said);
      });
    }
    assert.ok(fires>3&&smokes>3,[name,fires,smokes].join(' '));
    assert.equal(kinds.whole,effects[name.split('-')[0]].kinds.whole);
  }
});
// How much of the two fires lies on a cell of the complete effect.
const fires=new Map();
function fireAt(name,seed,n,i,w){
  const key=[name.split('-')[0],seed].join(),{whole,layers}=fires.get(key)??fires.set(key,{whole:fireDrawing(name.split('-')[0],'whole',seed),layers:both(name,'smoke',seed)}).get(key);
  const x=i%w-whole.x,y=Math.floor(i/w)-whole.y;
  return layers.reduce((sum,d)=>{
    d.seen??=new Map();
    const f=d.seen.get(n)??d.seen.set(n,copy(d.read(n))).get(n),u=x+d.x,v=y+d.y;
    return sum+(u>=0&&v>=0&&u<f.w&&v<f.h?f.color[v*f.w+u]>>>24:0);
  },0);
}

test('a complete effect in the new version is the sum of its layers',()=>{
  // With a smoke that has a version too, the material library plays both in one run.
  for(const name of names)for(const seed of effects[name].seeds.slice(0,effects[name].whole?1:2)){
    const {source,smoke}=effects[name],sums=forms.map(form=>{
      const bundle=fireBundle(name,seed,form);
      if(smoke)setEdition(bundle.layers.find(l=>l.id===source+'#'+smoke.layer),smoke.edition);
      return createBundlePlayer(bundle);
    }),whole=both(name,'whole',seed),fire=both(name,'smoke',seed);
    for(let n=1;n<effects[name].length;n+=6){
      const apart=forms.map((_,i)=>{
        const f=whole[i].read(n),b=sums[i].render(n),found=[];
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          const u=x+b.ox+whole[i].x,v=y+b.oy+whole[i].y;
          if(u<0||v<0||u>=f.w||v>=f.h)continue;
          if(f.color[v*f.w+u]!==b.color[y*b.w+x]||f.light[v*f.w+u]!==b.light[y*b.w+x])found.push([u-whole[i].x,v-whole[i].y].join());
        }
        return found;
      }),lies=(i,at)=>{
        const [x,y]=at.split(',').map(Number),d=fire[i],f=d.read(n),u=x+d.x,v=y+d.y;
        return u>=0&&v>=0&&u<f.w&&v<f.h&&f.color[v*f.w+u]>>>24>0;
      };
      // Some originals are not the exact sum of their layers either. Nothing is added
      // to that except where one of the two fires lies.
      const more=apart[1].filter(at=>!apart[0].includes(at));
      assert.ok(more.every(at=>lies(0,at)||lies(1,at)),name+' '+seed+' F'+n+' '+more.slice(0,3));
    }
  }
});

test('as much fire at the same time in the same place, in tongues instead of balls',()=>{
  // The column was never made of balls. It only may not get smaller or move away.
  const least={blast:1.5,missile:1.5,meteor:1.2,breath:1.1,tornado:.7};
  for(const name of five){
    const {span,seeds,length}=effects[name],ends=[[],[]],much=[[],[]],off=[];
    for(const seed of seeds){
      const two=both(name,'smoke',seed);
      for(let n=span[0];n<=Math.min(span[1],length-1);n+=5){
        const at=two.map((d,i)=>{
          const f=copy(d.read(n));
          let x=0,y=0,k=0;
          f.color.forEach((c,j)=>{if(c>>>24>=128){x+=j%f.w;y+=Math.floor(j/f.w);k++;}});
          ends[i].push(thin(f));much[i].push(area(f,128));
          return k>200?[x/k-d.x,y/k-d.y]:null;
        });
        if(at[0]&&at[1])off.push([at[1][0]-at[0][0],at[1][1]-at[0][1]]);
      }
    }
    const [a,b]=ends.map(mean),[p,q]=much.map(mean),[dx,dy]=[0,1].map(i=>mean(off.map(v=>v[i]))),said=[name,a,b,p,q,dx,dy].join(' ');
    assert.ok(b>a*least[name]&&q>p*.8&&q<p*1.4&&Math.abs(dx)<4&&dy>-9&&dy<3,said);
  }
});

test('the fire only has the colours of its own ramp and cools on the way',()=>{
  for(const name of five)for(const seed of effects[name].seeds.slice(0,3)){
    const [a,b]=both(name,'smoke',seed),colours=[new Set(),new Set()];
    for(let n=0;n<effects[name].length;n+=3)[a,b].forEach((d,i)=>d.read(n).color.forEach(c=>{if(c>>>24===255)colours[i].add(c);}));
    const more=[...colours[1]].filter(c=>!colours[0].has(c));
    assert.ok(more.length<=1&&colours[1].size>=7,name+' '+seed+' '+[more.length,colours[1].size]);
  }
  // White and yellow first, dark red last.
  const warm=(name,n)=>mean(effects[name].seeds.map(seed=>{
    const list=[...fireDrawing(name,'smoke',seed,'candidate').read(n).color].filter(c=>c>>>24>=128);
    return mean(list.map(c=>(c>>8&255)));
  }));
  for(const [name,list] of [['blast',[2,8,14,20]],['missile',[37,42,48,54]],['meteor',[20,28,34,40]]]){
    const seen=list.map(n=>warm(name,n));
    assert.ok(seen.every((v,i)=>!i||v<seen[i-1]-5),name+' '+seen);
  }
});

test('nothing jumps, and the breath and the column go round without a seam',()=>{
  // One round later everything is where it was.
  const column=createTornadoFire(pnoise),cells=now=>{
    const {H,...at}=now,all=[];
    column({cell:(x,y,c)=>all.push([x,y,c])},H,at);
    return all.map(v=>v.join()).join(' ');
  };
  for(const seed of [4,17,53]){
    const run=tornadoRun({seed}),puffs=breathRun({seed});
    for(const t of [0,.4,1.3]){
      assert.equal(cells(run(t)),cells(run(t+2)),'column '+seed+' '+t);
      const [a,b]=[t,t+1.5].map(at=>puffs(at).fire.map(([age,x,y,q])=>[age,x,y,q.f].map(v=>v.toFixed(6)).join()).sort());
      assert.deepEqual(a,b,'breath '+seed+' '+t);
    }
  }
  const step=(a,b)=>a.color.reduce((sum,v,i)=>sum+((v>>>24>=128)!==(b.color[i]>>>24>=128)),0);
  for(const name of ['breath','tornado'])for(const seed of effects[name].seeds.slice(0,4)){
    const {length}=effects[name],[a,b]=both(name,'smoke',seed).map(d=>Array.from({length},(_,n)=>copy(d.read(n))));
    const steps=[a,b].map(list=>list.map((f,n)=>step(f,list.at(n-1))));
    // The step over the seam is one of the others, and the last frame leads to the first.
    for(const list of steps)assert.ok(list[0]<=Math.max(...list.slice(1))*1.05,[name,seed,list[0],Math.max(...list.slice(1))].join(' '));
    assert.ok(mean(steps[1])<mean(steps[0])*1.9,[name,seed,...steps.map(mean)].join(' '));
  }
});

test('a frame is the same whatever was drawn before it',()=>{
  for(const name of names)for(const kind of ['smoke','whole']){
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
    for(const [seed,n] of before.borders[name.split('-')[0]])for(const kind of ['whole','smoke']){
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
    const {edition,whole,first}=effects[name],id=kind==='whole'&&whole?whole.candidate:edition,doc=fireDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    assert.deepEqual([doc.seed,doc.cues.length,doc.cues[0].options.edition],[17,1,id]);
    const back=structuredClone(doc);
    setEdition(back.cues[0].options,kind==='whole'?whole?.original:undefined);
    assert.deepEqual(back.cues,fireDocument(name,kind,17,'original').cues);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[0].project);
    const [p,q]=[now,old].map(project=>copy(renderProject(project,first/30,{compiled:compileProject(project),planesOnly:true}).frame));
    assert.ok(differ(p.color,q.color)>0,name+' '+kind);
    assert.equal(differ(p.color,fireDrawing(name,kind,17,'candidate').read(first).color),0,name+' '+kind);
    const [a,b]=[old,now].map(project=>{try{return buildAtlas(project);}catch(error){return error.message;}});
    if(typeof a==='string'){assert.equal(a,b);continue;}
    fits.push(name+' '+kind);
    assert.deepEqual([a.width,a.height,b.stats.clippedFrames],[b.width,b.height,a.stats.clippedFrames]);
    assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k]));
  }
  assert.ok(fits.includes('breath whole')&&fits.includes('tornado whole'),fits.join());
});

test('the packaged text fits and refuses a changed original',()=>{
  const call={blast:'ps.draw(p, "front");',missile:'ps.draw(p);',meteor:'simDraw(p, ps, H, "front");',breath:'fire.sort((a, b) => b[0] - a[0]);',tornado:'p.px(x, y, col);'};
  for(const name of names){
    const {kinds,edition,whole}=effects[name],id=whole?.candidate??edition,{source}=upstreamBundles.find(b=>b.id===kinds.whole),text=editionSource(kinds.whole,source,id);
    assert.ok(text.length<LIMITS.sourceBytes*.9,name+' '+text.length);
    assert.throws(()=>editionSource(kinds.whole,source.replaceAll(call[name.split('-')[0]],'void 0;'),id),/달라졌습니다/);
  }
});

test('nothing in the drawing knows a seed',()=>{
  // Every particle has a number of its own from the simulation, called seed there.
  for(const file of ['flame-masses.js','fire-runs.js']){
    const text=readFileSync(new URL('../src/effects/material-parts/'+file,import.meta.url),'utf8');
    assert.ok(!/\bseed\s*[=!<>]==?|\bseeds\b.*\[|Math\.random|Date\./.test(text),file);
  }
});
