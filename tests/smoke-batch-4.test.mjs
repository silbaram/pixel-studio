// The fourth bundle of the smoke family: the smoke of five shots and flights, all
// but the gun that fires on and on confirmed as versions. The fixture holds what the originals and saved work drew before these
// were written, what the first three bundles draw, and the packaged text of every
// version there was. That gun was redrawn as a whole since, which
// tests/remakes-approved.test.mjs holds.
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
import {Smoke,cloud} from '../upstream/src/fx/projectiles/_lib.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {getMaterial,materialCatalog} from '../src/effects/material-parts/catalog.js';
import {defaultEdition} from '../src/effects/material-parts/defaults.js';
import {draftsFor,editionRoom,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {shotRun} from '../src/effects/material-parts/shot-runs.js';
import {shotLooks} from '../src/effects/material-parts/shot-smoke.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {backs,edges,effects,forms,impactBundle,impactDrawing,layerId,lowest,mass,picture,reach,round} from '../tools/smoke-batch-4/drawings.js';
import {impactDocument} from '../tools/smoke-batch-4/review.js';
import {views} from '../tools/smoke-batch-4/views.js';
import {effects as firstEight} from '../tools/smoke-batch/drawings.js';
import {impactDocument as firstDocument} from '../tools/smoke-batch/review.js';
import {effects as nextSeven} from '../tools/smoke-batch-2/drawings.js';
import {impactDocument as nextDocument} from '../tools/smoke-batch-2/review.js';
import {effects as nextFive} from '../tools/smoke-batch-3/drawings.js';
import {impactDocument as lastDocument} from '../tools/smoke-batch-3/review.js';
import {remakeTexts,withoutFire} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/smoke-batch-4-original.json',import.meta.url)));
const modules=Object.fromEntries(await Promise.all(Object.keys(effects).map(async name=>[name,await import('../upstream/src/fx/'+effects[name].source+'.js')])));
const names=Object.keys(effects),editions=names.map(name=>effects[name].edition);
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
const read=(name,seed)=>forms.map(form=>{
  const d=impactDrawing(name,'smoke',seed,form);
  return Array.from({length:effects[name].length},(_,n)=>copy(d.read(n)));
});

test('the originals and saved work draw what they drew',()=>{
  for(const [id,expected] of Object.entries(before.cues))assert.equal(sha(JSON.stringify(createGuidedCue(id))),expected,id);
  for(const [key,expected] of Object.entries(before.prints)){
    const [id,seed]=key.split('/'),cue=createGuidedCue(id);
    if('seed' in cue.options)cue.options.seed=Number(seed);
    assert.equal(drawn(createCatalogCueProject(cue,5)),expected,key);
  }
  for(const [name,{saved,drawn:expected}] of Object.entries(before.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,3)),expected,name);
  }
});

test('the first three bundles and everything confirmed are as they were',()=>{
  const tables=[['smoke-batch',firstEight,firstDocument],['smoke-batch-2',nextSeven,nextDocument],['smoke-batch-3',nextFive,lastDocument]];
  const earlier=tables.flatMap(([tool,table,document])=>Object.keys(table).map(name=>[tool+'/'+name,name,table[name].kinds.whole?'whole':'smoke',document]));
  assert.deepEqual(earlier.map(([key])=>key),Object.keys(before.earlier));
  for(const [key,name,kind,document] of earlier)
    assert.deepEqual(compileGuidedDocument(document(name,kind,17,'candidate')).recipe.assets.map(({project})=>drawn(project,3)),before.earlier[key],key);
  const known=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:edition})=>[id+'/'+edition,sha(editionSource(id,source,edition))]));
  assert.deepEqual(Object.fromEntries(known.filter(([key])=>Object.hasOwn(before.texts,key))),before.texts);
});

test('the list of its own effect offers each and no other list does, and none is chosen by itself',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  const own=name=>[layerId(name),...Object.values(effects[name].kinds)];
  assert.equal(new Set(editions).size,5);
  for(const [list,confirmed] of [[editionsFor,true],[draftsFor,false]])
    assert.deepEqual(ids.filter(id=>list(id).some(e=>editions.includes(e.id))).sort(),names.filter(name=>effects[name].confirmed===confirmed).flatMap(own).sort());
  // Only that of the gun that fires on and on was not confirmed.
  assert.deepEqual(names.filter(name=>!effects[name].confirmed),['smg']);
  // Its complete effect has the redraw that was approved since, and so starts with that. No other list has it.
  const redrawn={smg:['shoved-smoke']},starts={missile:'flung-fire-trail',smg:'shoved-smoke'};
  assert.deepEqual(ids.filter(id=>[...editionsFor(id),...draftsFor(id)].some(e=>e.id==='shoved-smoke')),[effects.smg.kinds.whole]);
  for(const name of names){
    const {source,kinds,edition,title,confirmed}=effects[name],[listed,other]=confirmed?[editionsFor,draftsFor]:[draftsFor,editionsFor];
    // It is in one of the two lists, and no other layer has a drawing.
    for(const p of materialCatalog.filter(p=>p.source===source))for(const id of [p.id,partEffectId(p)]){
      assert.deepEqual(withoutFire(other(id)),[],id);
      if(p.id!==layerId(name))assert.deepEqual(withoutFire(listed(id)),[],id);
    }
    assert.deepEqual(withoutFire(other(kinds.whole)).map(e=>e.id),redrawn[name]??[],name);
    assert.deepEqual(remakeTexts.filter(row=>row.startsWith(kinds.whole+' ')),(redrawn[name]??[]).map(version=>kinds.whole+' '+version),name);
    assert.deepEqual([layerId(name),kinds.smoke,kinds.whole].map(defaultEdition),[...Array(2).fill(confirmed?edition:undefined),starts[name]??edition],name);
    for(const id of own(name)){
      const list=withoutFire(listed(id));
      assert.deepEqual(list.map(e=>[e.id,e.label]),[[edition,title+(confirmed?'':' · 검토 중')]],id);
      assert.ok(!/검토|선택판|추천/.test(list[0].hint));
    }
    for(const id of Object.values(kinds))assert.ok(!('edition' in createGuidedCue(id).options));
    assert.ok(!('edition' in newMaterialLayer(layerId(name))));
    for(const other of names)for(const kind of Object.keys(effects[other].kinds)){
      const doc=impactDocument(other,kind,17,'original');
      for(const cue of doc.cues)cue.options.edition=edition;
      if(other===name)validateGuidedDocument(doc);
      else assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,other+' '+edition);
    }
  }
});

test('the comparison shows what the editor shows for the same work file, cell by cell',()=>{
  for(const [k,name] of names.entries())for(const form of forms)for(const back of Object.keys(backs)){
    const seed=effects[name].seeds[k%3],{recipe,scenario}=compileGuidedDocument(impactDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=impactDrawing(name,'whole',seed,form);
    for(let n=0;n<effects[name].length;n+=7){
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

test('every puff is the one of the original, in every frame',()=>{
  // What the original is about to draw is looked at on its way to its own cloud.
  const own=Smoke.prototype.puffs,canvas=new Proxy({},{get:()=>()=>{}});
  let seen,count=0;
  try{
    Smoke.prototype.puffs=function(){return seen=own.call(this);};
    for(const name of names.filter(name=>name!=='smg')){
      const {source,seeds}=effects[name],{create,meta}=modules[name];
      for(const seed of [...seeds.slice(0,3),999999]){
        const fx=create(resolveOptions(meta,{seed})),run=shotRun(source,{seed});
        for(let n=0;n<meta.duration*30;n++){
          if(n)for(let i=0;i<4;i++)fx.update(1/30/4);
          seen=null;
          fx.draw(canvas);
          const mine=seen;
          assert.deepEqual(run(n/30).shades,mine,name+' '+seed+' F'+n);
          count+=mine.length;
        }
      }
    }
  }finally{Smoke.prototype.puffs=own;}
  assert.ok(count>60000,String(count));
  // The burst has no simulation to look into. Its cloud is the first thing it draws,
  // and is held cell by cell.
  const {draw,meta}=modules.smg;
  const cells=paint=>{
    const out=[];
    let clouds=0;
    const each=(x0,y0,x1,y1,read)=>{if(!clouds++)for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)read(x+.5,y+.5,x,y);};
    paint(new Proxy({},{get:(_,key)=>key==='each'?each:key==='blendPx'?(...cell)=>out.push(cell.join()):()=>{}}));
    return out;
  };
  for(const seed of [...effects.smg.seeds.slice(0,3),999999]){
    const run=shotRun(effects.smg.source,{seed}),options=resolveOptions(meta,{seed});
    for(let n=0;n<30;n+=3){
      const {shades,SM,WR}=run(n/30),mine=cells(p=>cloud(p,shades,SM,WR,{dens:1.4,max:.7,lit:1.3}));
      assert.ok(mine.length>50);
      assert.deepEqual(cells(p=>draw(p,n/30,options)).slice(0,mine.length),mine,seed+' F'+n);
    }
  }
});

test('nothing changes but where one of the two smokes lies, and the light never does',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,2)){
    const smoke=forms.map(form=>impactDrawing(name,'smoke',seed,form)),whole=forms.map(form=>impactDrawing(name,'whole',seed,form));
    let changed=0;
    for(let n=0;n<effects[name].length;n+=5){
      const lies=smoke.map(d=>copy(d.read(n))),[p,q]=whole.map(d=>copy(d.read(n))),{x,y}=whole[0];
      assert.equal(differ(p.light,q.light),0,name+' '+seed+' light F'+n);
      p.color.forEach((v,i)=>{
        if(v===q.color[i])return;
        changed++;
        const at=[i%p.w-x,Math.floor(i/p.w)-y];
        assert.ok(lies.some((f,k)=>{
          const u=at[0]+smoke[k].x,w=at[1]+smoke[k].y;
          return u>=0&&w>=0&&u<f.w&&w<f.h&&f.color[w*f.w+u]>>>24>0;
        }),name+' '+seed+' F'+n+' '+at);
      });
    }
    assert.ok(changed>1000,name+' '+changed);
  }
});

test('the shot, what flies, its light and the sparks stay as visible as they were',()=>{
  for(const name of names){
    const seen=[0,0,0],worst=[0,''];
    for(const seed of effects[name].seeds.slice(0,3)){
      const both=forms.map(form=>createBundlePlayer(impactBundle(name,seed,form))),plain=impactBundle(name,seed,'original');
      const rest=createBundlePlayer({...plain,layers:plain.layers.filter(l=>l.id!==layerId(name))});
      for(let n=0;n<effects[name].length;n+=5){
        const c=copy(rest.render(n)),{ox,oy}=rest.frame,kept=both.map(player=>{
          const f=player.render(n);
          let same=0;
          c.color.forEach((v,i)=>{if(v>>>24>=200)same+=f.color[(Math.floor(i/c.w)+oy-player.frame.oy)*f.w+i%c.w+ox-player.frame.ox]===v;});
          return same;
        }),core=c.color.reduce((k,v)=>k+(v>>>24>=200),0);
        [core,...kept].forEach((v,i)=>{seen[i]+=v;});
        const lost=(kept[0]-kept[1])/core;
        if(core>60&&lost>worst[0])worst.splice(0,2,lost,seed+' F'+n);
      }
    }
    // The smoke of all five is drawn behind the rest, but for the dust of the missile.
    assert.ok(seen[0]>300&&seen[2]>=seen[1]-seen[0]*.005&&seen[2]>seen[0]*.98&&worst[0]<.06,name+' '+seen+' '+worst);
  }
});

test('a complete effect in the new version is the sum of its layers',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,2)){
    const sums=forms.map(form=>createBundlePlayer(impactBundle(name,seed,form)));
    const whole=forms.map(form=>impactDrawing(name,'whole',seed,form)),smoke=forms.map(form=>impactDrawing(name,'smoke',seed,form));
    for(let n=0;n<effects[name].length;n+=5){
      const apart=forms.map((_,i)=>{
        const f=whole[i].read(n),b=sums[i].render(n),found=[];
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          const u=x+b.ox+whole[i].x,v=y+b.oy+whole[i].y;
          if(u<0||v<0||u>=f.w||v>=f.h)continue;
          if(f.color[v*f.w+u]!==b.color[y*b.w+x]||f.light[v*f.w+u]!==b.light[y*b.w+x])found.push([u-whole[i].x,v-whole[i].y].join());
        }
        return found;
      });
      // Some originals are not the exact sum of their layers either. Nothing is
      // added to that except where one of the two smokes lies.
      const lies=(i,at)=>{
        const [x,y]=at.split(',').map(Number),d=smoke[i],f=d.read(n),u=x+d.x,v=y+d.y;
        return u>=0&&v>=0&&u<f.w&&v<f.h&&f.color[v*f.w+u]>>>24>0;
      };
      const more=apart[1].filter(at=>!apart[0].includes(at));
      assert.ok(more.every(at=>lies(0,at)||lies(1,at)),name+' '+seed+' F'+n+' '+more.slice(0,3));
      assert.ok(more.length<=apart[0].length*.5+12,name+' '+seed+' F'+n+' '+more.length+' of '+apart[0].length);
    }
  }
});

test('what hangs in the air does not come down to the floor',()=>{
  // Of the missile only what is left of the place it hits. Its dust runs over the floor.
  const low=(name,d,f)=>{
    for(let v=f.h-1;v>=0;v--)for(let u=0;u<f.w;u++)if((name!=='missile'||u-d.x<-60)&&f.color[v*f.w+u]>>>24>=40)return d.y-1-v;
    return null;
  };
  // The flare is lit on the floor. From there on its smoke may not sink, nor may the others.
  const floor={shotgun:4,pistol:18,missile:4,flare:-3,smg:20};
  for(const name of names)for(const seed of [...effects[name].seeds,940]){
    const [a,b]=forms.map(form=>impactDrawing(name,'smoke',seed,form));
    const [was,is]=[a,b].map(d=>Math.min(...Array.from({length:Math.ceil(effects[name].length/3)},(_,n)=>low(name,d,d.read(n*3))??999)));
    assert.ok(is>=floor[name]&&is>=was-2,[name,seed,was,is].join(' '));
  }
});

test('the smoke hangs along the whole way that was flown, no further and no wider',()=>{
  // Where the missile is at a moment, and where along that way there is smoke.
  const P=[[-130,-22],[-114,-110],[-30,-120],[0,0]],point=u=>[0,1].map(i=>(1-u)**3*P[0][i]+3*(1-u)**2*u*P[1][i]+3*(1-u)*u*u*P[2][i]+u**3*P[3][i]);
  for(const seed of effects.missile.seeds)for(const n of [14,22,30]){
    const flown=(n/30/1.15)**1.45,[was,is]=forms.map(form=>{
      const d=impactDrawing('missile','smoke',seed,form),f=d.read(n);
      let ends=0,found=0,all=0;
      for(let u=.03;u<.97;u+=.01){
        const at=point(u).map((v,i)=>Math.round(v+[d.x,d.y][i]));
        let near=false;
        for(let y=-6;y<=6&&!near;y++)for(let x=-6;x<=6&&!near;x++)near=f.color[(at[1]+y)*f.w+at[0]+x]>>>24>=40;
        if(near)ends=u;
        if(u<flown-.06){all++;found+=near;}
      }
      return [found/all,ends];
    }),said=[seed,'F'+n,flown,was,is].join(' ');
    assert.ok(is[0]===1&&Math.abs(is[1]-was[1])<.03&&is[1]<flown+.02,said);
  }
  for(const seed of effects.flare.seeds)for(const n of [12,20,28]){
    const [was,is]=forms.map(form=>{
      const d=impactDrawing('flare','smoke',seed,form),f=d.read(n),rows=new Set(),off=[];
      let top=0;
      f.color.forEach((v,i)=>{
        if(v>>>24<40)return;
        const y=d.y-Math.floor(i/f.w);
        top=Math.max(top,y);
        if(y>10&&y<110){rows.add(y);off.push(Math.abs(i%f.w+.5-d.x));}
      });
      return [rows.size,top,mean(off)];
    }),said=[seed,'F'+n,was,is].join(' ');
    assert.ok(is[0]===99&&Math.abs(is[1]-was[1])<4&&is[2]<was[2]+1.5,said);
  }
});

// Where the smoke is: how much, how far to the right, how high, and how much further to
// the right its upper half is than its lower one.
function lying(d,f){
  const sum=(take=()=>true)=>{
    const out=[0,0,0];
    f.color.forEach((v,i)=>{
      const a=v>>>24,x=i%f.w+.5-d.x,y=d.y-.5-Math.floor(i/f.w);
      if(a&&take(y)){out[0]+=a;out[1]+=a*x;out[2]+=a*y;}
    });
    return [out[0]/255,out[1]/(out[0]||1),out[2]/(out[0]||1)];
  },all=sum();
  return [...all,sum(y=>y>all[2])[1]-sum(y=>y<=all[2])[1]];
}
test('the smoke of a gun is pushed forward, slows down and rolls up and back',()=>{
  const back=[];
  for(const seed of effects.pistol.seeds){
    const seen=forms.map(form=>{const d=impactDrawing('pistol','smoke',seed,form);return [4,10,18,26,34].map(n=>lying(d,copy(d.read(n))));}),said=seed+' '+JSON.stringify(seen);
    // Forward first, up all the time, and back over the gun in the end, as the original.
    for(const s of seen)assert.ok(s[1][1]>s[0][1]&&s[4][1]<s[2][1]-2&&s[4][2]>s[1][2]+10,said);
    back.push([2,3].map(k=>seen[1][k][3]-seen[0][k][3]));
  }
  // The upper half of it reaches further back than that of the original.
  assert.ok(mean(back.flat())<-3,JSON.stringify(back));
  for(const seed of effects.shotgun.seeds){
    const seen=forms.map(form=>{const d=impactDrawing('shotgun','smoke',seed,form);return [3,10,18,34,60].map(n=>lying(d,copy(d.read(n))));}),said=seed+' '+JSON.stringify(seen);
    for(const s of seen)assert.ok(s[1][1]>s[0][1]+8&&s[2][1]>s[1][1]+4&&s[3][1]-s[2][1]<s[2][1]-s[1][1]&&s[4][2]>s[1][2]+1.5,said);
  }
});

test('it starts, swells and goes as the original, in the same place',()=>{
  const drift=[];
  for(const name of names){
    const away=[];
    for(const seed of effects[name].seeds){
      const [a,b]=forms.map(form=>{const d=impactDrawing(name,'smoke',seed,form);return Array.from({length:effects[name].length},(_,n)=>lying(d,d.read(n)));});
      const [ma,mb]=[a,b].map(list=>mean(list.map(v=>v[0]))),sum=(p,q)=>p.reduce((n,v,i)=>n+v*q[i],0),[da,db]=[a.map(v=>v[0]-ma),b.map(v=>v[0]-mb)],said=name+' '+seed,top=Math.max(...a.map(v=>v[0]));
      // The burst goes on all the time. There is about as much of it in every frame.
      if(name==='smg')a.forEach((v,n)=>assert.ok(b[n][0]>v[0]*.75&&b[n][0]<v[0]*1.4,said+' F'+n+' '+[v[0],b[n][0]]));
      else{
        assert.ok(sum(da,db)/Math.sqrt(sum(da,da)*sum(db,db))>.94,said);
        const [s,t]=[a,b].map(list=>list.findIndex(v=>v[0]>1)),[p,q]=[a,b].map(list=>list.findLastIndex(v=>v[0]>top*.03));
        assert.ok(Math.abs(s-t)<=1&&q<=p+4&&q>=p-8,said+' '+[s,t,p,q]);
      }
      away.push(...a.flatMap((v,n)=>v[0]>top*.3?[[b[n][1]-v[1],b[n][2]-v[2]]]:[]));
    }
    drift.push([name,mean(away.map(v=>v[0])),mean(away.map(v=>v[1]))]);
  }
  assert.ok(drift.every(([,x,y])=>Math.abs(x)<4&&Math.abs(y)<4),drift.join(' '));
});

test('fewer discs, about as much smoke',()=>{
  // The haze of the burst is so thin that this number says little about it. There it
  // may only not grow much.
  const most={shotgun:.85,pistol:.95,missile:.87,flare:.87,smg:1.3};
  for(const name of names){
    const {span,seeds}=effects[name],arcs=[[],[]],much=[[],[]];
    for(const seed of seeds){
      const both=forms.map(form=>impactDrawing(name,'smoke',seed,form));
      for(let n=span[0];n<=span[1];n+=8)both.forEach((d,i)=>{const f=copy(d.read(n));arcs[i].push(round(f,20,4));much[i].push(mass(f));});
    }
    const [a,b]=arcs.map(mean),[p,q]=much.map(mean),said=name+' '+[a,b,p,q];
    assert.ok(b<a*most[name]&&q>p*.85&&q<p*1.25,said);
  }
});

test('each keeps its own size and colour',()=>{
  const look=(name,n,form)=>{
    const all=effects[name].seeds.map(seed=>{
      const f=impactDrawing(name,'smoke',seed,form).read(n),sum=[0,0,0];
      let whole=0;
      f.color.forEach(v=>{
        const a=v>>>24;
        if(a<30)return;
        whole+=a;
        [v&255,v>>8&255,v>>16&255].forEach((k,j)=>{sum[j]+=a*k;});
      });
      return [whole/255,...sum.map(v=>v/whole)];
    });
    return [0,1,2,3].map(i=>mean(all.map(v=>v[i])));
  };
  const at={shotgun:26,pistol:14,missile:46,flare:60,smg:12},seen={};
  for(const [name,n] of Object.entries(at)){
    const [a,b]=forms.map(form=>look(name,n,form));
    seen[name]=b;
    assert.ok(Math.max(...[1,2,3].map(i=>Math.abs(a[i]-b[i])))<30,name+' '+JSON.stringify([a,b]));
  }
  const said=JSON.stringify(seen);
  // The blast and the hit are large, the pistol and the burst small. Only the flare is red.
  assert.ok(Math.min(seen.shotgun[0],seen.missile[0])>seen.flare[0]*1.4&&seen.flare[0]>Math.max(seen.pistol[0],seen.smg[0])*2,said);
  assert.ok(names.every(name=>name==='flare'?seen[name][1]>seen[name][2]*1.35:seen[name][1]<seen[name][2]*1.35),said);
});

test('nothing jumps, and the burst goes round without a seam',()=>{
  const step=(a,b)=>a.color.reduce((sum,v,i)=>sum+Math.abs((v>>>24)-(b.color[i]>>>24)),0)/255;
  for(const name of names)for(const seed of effects[name].seeds.slice(0,3)){
    const both=read(name,seed),peak=Math.max(...both[1].map(mass));
    const steps=both.map(list=>list.slice(1).map((f,n)=>step(f,list[n])));
    if(name==='smg'){
      const [a,b]=both.map(list=>step(list[0],list.at(-1)));
      assert.ok(b<=Math.max(...steps[1])*1.2&&b<a*1.6,[name,seed,a,b,Math.max(...steps[1])].join(' '));
    }
    // The first frames of a shot are the shot.
    steps[1].forEach((change,n)=>assert.ok(n<8||change<peak*.42&&change<Math.max(...steps[0].slice(Math.max(0,n-3),n+4))*1.5+peak*.06,[name,seed,'F'+(n+1),change/peak].join(' ')));
  }
});

test('a frame is the same whatever was drawn before it',()=>{
  for(const name of names){
    const seed=effects[name].seeds[1],d=impactDrawing(name,'whole',seed,'candidate'),last=effects[name].length-1,at=[9,Math.floor(last/2),last],first=at.map(n=>copy(d.read(n)));
    for(const i of [2,0,1,0,2]){
      const f=d.read(at[i]);
      assert.equal(differ(f.color,first[i].color)+differ(f.light,first[i].light),0,name+' F'+at[i]);
    }
  }
});

test('no seed leaves the frame, and the preview shows all of the default one',()=>{
  // Those that come closest to a border of the first thousand, and the highest there is.
  const far={shotgun:[316,571,991,12],pistol:[17,853,60,441],missile:[391,309,473,8],flare:[583,785,90,11],smg:[86,21,20,1]};
  for(const name of names){
    for(const seed of [...far[name],999999]){
      const d=impactDrawing(name,'smoke',seed,'candidate');
      for(let n=0;n<effects[name].length;n+=3)assert.ok(!edges(d.read(n)).some(Boolean),name+' '+seed+' F'+n);
    }
    for(const timing of ['active','original']){
      const [plain,player]=[undefined,effects[name].edition].map(edition=>{
        const layer=newMaterialLayer(layerId(name));
        setEdition(layer,edition);
        return createBundlePlayer({...newBundle(),timing,layers:[layer]});
      }),{left,top,w,h}=player.view;
      // The preview of the original stays. That of the new one has the room it needs.
      const [l,t,r,b]=editionRoom(layerId(name),effects[name].edition);
      assert.deepEqual(player.view,{left:plain.view.left-l,top:plain.view.top-t,w:plain.view.w+l+r,h:plain.view.h+t+b});
      const far=[-99,-99,-99,-99];
      for(let n=0;n<player.frames;n++){
        const f=player.render(n);
        f.color.forEach((c,i)=>{
          if(!(c>>>24))return;
          const x=i%f.w,y=Math.floor(i/f.w);
          [left-x,top-y,x+1-left-w,y+1-top-h].forEach((v,k)=>{far[k]=Math.max(v,far[k]);});
        });
      }
      assert.ok(far.every(v=>v<=0),name+' '+timing+' '+far);
    }
  }
});

test('the window of the comparison shows all there is, in the scenes that reach the farthest too',()=>{
  const borders={shotgun:[[151,33],[192,42],[4,3],[107,21]],pistol:[[156,22],[568,22],[50,12]],missile:[[8,0],[32,76],[35,52]],flare:[[2,28],[2,48],[2,96],[17,0]],smg:[[3,7],[86,14],[5,4],[12,7]]};
  assert.deepEqual(Object.keys(views),names);
  for(const [name,scenes] of Object.entries(borders)){
    const {width,left,top,below}=views[name][1],near=views[name][4];
    for(const [seed,n] of scenes)for(const kind of ['whole','smoke']){
      const both=forms.map(form=>impactDrawing(name,kind,seed,form)),window=[left,top,width-left,kind==='smoke'?Math.min(below,16):below];
      for(const d of both)assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,reach(d,d.read(n))].join(' '));
      assert.deepEqual([both[0].x,both[0].y],[both[1].x,both[1].y]);
    }
    assert.ok(near.left<=left&&near.width-near.left<=width-left&&near.top<=top&&near.below<=below,name);
  }
});

test('open, save, go back and export, as a layer and as a complete effect',()=>{
  const fits=[];
  for(const name of names)for(const kind of ['smoke','whole']){
    const {edition,first}=effects[name],doc=impactDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    assert.deepEqual([doc.seed,doc.cues.length,doc.cues[0].options.edition],[17,1,edition]);
    const back=structuredClone(doc);
    setEdition(back.cues[0].options,undefined);
    assert.deepEqual(back.cues,impactDocument(name,kind,17,'original').cues);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[0].project);
    const [p,q]=[now,old].map(project=>copy(renderProject(project,first/30,{compiled:compileProject(project),planesOnly:true}).frame));
    assert.ok(differ(p.color,q.color)>0,name+' '+kind);
    assert.equal(differ(p.color,impactDrawing(name,kind,17,'candidate').read(first).color),0,name+' '+kind);
    // The longer ones do not fit on one sheet at full speed, neither as they were nor
    // now. The editor saves them with fewer frames.
    const [a,b]=[old,now].map(project=>{try{return buildAtlas(project);}catch(error){return error.message;}});
    if(typeof a==='string'){assert.equal(a,b);continue;}
    fits.push(name);
    assert.deepEqual([a.width,a.height,b.stats.clippedFrames],[b.width,b.height,a.stats.clippedFrames]);
    assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k]));
  }
  assert.ok(['pistol','smg','shotgun'].every(name=>fits.includes(name)),fits.join());
});

test('the packaged text fits and refuses a changed original',()=>{
  for(const name of names){
    const {kinds,edition}=effects[name],{source}=upstreamBundles.find(b=>b.id===kinds.whole),text=editionSource(kinds.whole,source,edition);
    assert.ok(text.length<LIMITS.sourceBytes*.9,name+' '+text.length);
    assert.throws(()=>editionSource(kinds.whole,source.replaceAll('cloud(p,','cloud( p,'),edition),/달라졌습니다/);
  }
});

test('nothing in the drawing knows a seed',()=>{
  const [smoke,runs]=['shot-smoke.js','shot-runs.js'].map(file=>readFileSync(new URL('../src/effects/material-parts/'+file,import.meta.url),'utf8'));
  // Every puff has a number of its own from the simulation, called seed there.
  for(const text of [smoke,runs])assert.ok(!/\bseed\s*[=!<>]==?|\bseeds\b.*\[|Math\.random|Date\./.test(text));
  assert.deepEqual(Object.keys(shotLooks).sort(),names.map(name=>effects[name].source).sort());
  assert.ok(names.every(name=>getMaterial(layerId(name))));
});
