// The third bundle of the smoke family: the smoke of five explosions, all
// confirmed as versions. The fixture holds what the originals and saved work drew before these were
// written, what the first two bundles draw, and the packaged text of every version
// there was.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,parseGuidedDocument,serializeGuidedDocument,
  validateGuidedDocument} from '../src/core/guided-authoring.js';
import {LIMITS,compileProject,renderProject} from '../src/core/runtime.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {buildAtlas} from '../src/core/export.js';
import {P,PF,Particles} from '../upstream/src/core/sim.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {getMaterial,materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionRoom,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {createExplosionSmoke,explosionLooks} from '../src/effects/material-parts/explosion-smoke.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {area,backs,contact,edges,effects,forms,impactBundle,impactCue,impactDrawing,layerId,layersDocument,mass,mirrored,picture,round} from '../tools/smoke-batch-3/drawings.js';
import {impactDocument} from '../tools/smoke-batch-3/review.js';
import {effects as firstEight} from '../tools/smoke-batch/drawings.js';
import {impactDocument as firstDocument} from '../tools/smoke-batch/review.js';
import {effects as nextSeven} from '../tools/smoke-batch-2/drawings.js';
import {impactDocument as nextDocument} from '../tools/smoke-batch-2/review.js';
import {withoutFire} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/smoke-batch-3-original.json',import.meta.url)));
const names=Object.keys(effects),editions=names.map(name=>effects[name].edition);
const complete=names.filter(name=>effects[name].kinds.whole);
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
    const [id,seed,plain]=key.split('/'),cue=createGuidedCue(id);
    cue.options.seed=Number(seed);
    if(plain)delete cue.options.quality;
    assert.equal(drawn(createCatalogCueProject(cue,5)),expected,key);
  }
  for(const [name,{saved,drawn:expected}] of Object.entries(before.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,3)),expected,name);
  }
});

test('the first two bundles and everything confirmed are as they were',()=>{
  const earlier=[['smoke-batch',firstEight,firstDocument],['smoke-batch-2',nextSeven,nextDocument]].flatMap(([tool,table,document])=>Object.keys(table).map(name=>[tool+'/'+name,name,document]));
  assert.deepEqual(earlier.map(([key])=>key),Object.keys(before.earlier));
  for(const [key,name,document] of earlier)
    assert.deepEqual(compileGuidedDocument(document(name,'whole',17,'candidate')).recipe.assets.map(({project})=>drawn(project,3)),before.earlier[key],key);
  const known=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:edition})=>[id+'/'+edition,sha(editionSource(id,source,edition))]));
  assert.deepEqual(Object.fromEntries(known.filter(([key])=>Object.hasOwn(before.texts,key))),before.texts);
});

test('the list of its own effect offers each and no other list does, and none is chosen by itself',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  const own=name=>[layerId(name),...Object.values(effects[name].kinds)];
  assert.equal(new Set(editions).size,5);
  for(const [list,confirmed] of [[editionsFor,true],[draftsFor,false]])
    assert.deepEqual(ids.filter(id=>list(id).some(e=>editions.includes(e.id))).sort(),names.filter(name=>effects[name].confirmed===confirmed).flatMap(own).sort());
  assert.ok(names.every(name=>effects[name].confirmed===true));
  for(const name of names){
    const {source,kinds,edition,title,confirmed}=effects[name],[listed,other]=confirmed?[editionsFor,draftsFor]:[draftsFor,editionsFor];
    // It is in one of the two lists, and no other layer has a drawing.
    for(const p of materialCatalog.filter(p=>p.source===source))for(const id of [p.id,partEffectId(p)]){
      assert.deepEqual(withoutFire(other(id)),[],id);
      if(p.id!==layerId(name))assert.deepEqual(withoutFire(listed(id)),[],id);
    }
    if(kinds.whole)assert.deepEqual(withoutFire(other(kinds.whole)),[]);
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
  // The big explosion has more layers than a file holds, so its picture is another one.
  for(const [k,name] of names.filter(name=>!effects[name].left).entries())for(const form of forms)for(const back of Object.keys(backs)){
    const seed=effects[name].seeds[k%3],{recipe,scenario}=compileGuidedDocument(impactDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=impactDrawing(name,'whole',seed,form);
    for(let n=0;n<effects[name].length;n+=n<effects[name].hit?9:7){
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

test('the file of the big explosion holds all of its layers but the six that are named',()=>{
  const {source,left,edition,length}=effects.big,all=materialCatalog.filter(p=>p.source===source);
  assert.deepEqual([all.length,left.length],[22,6]);
  for(const form of forms){
    const doc=layersDocument('big',17,form),kept=all.filter(p=>!left.includes(p.id.split('#')[1]));
    validateGuidedDocument(doc);
    assert.deepEqual(doc.cues.map(cue=>cue.effect).sort(),kept.map(partEffectId).sort());
    const chosen=doc.cues.filter(cue=>'edition' in cue.options);
    assert.deepEqual(chosen.map(cue=>[cue.effect,cue.options.edition]),form==='candidate'?[[effects.big.kinds.smoke,edition]]:[]);
    // The layer in the file is the one that is shown on its own.
    const at=doc.cues.findIndex(cue=>cue.effect===effects.big.kinds.smoke),{project}=compileGuidedDocument(doc).recipe.assets[at];
    const compiled=compileProject(project),drawing=impactDrawing('big','smoke',17,form);
    for(let n=2;n<length;n+=19){
      const f=copy(renderProject(project,n/30,{compiled,planesOnly:true}).frame),g=drawing.read(n);
      assert.equal(differ(f.color,g.color)+differ(f.light,g.light),0,form+' F'+n);
    }
  }
});

test('nothing changes but where one of the two smokes lies, and not before there is any',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,2)){
    const smoke=forms.map(form=>impactDrawing(name,'smoke',seed,form)),whole=forms.map(form=>impactDrawing(name,'whole',seed,form));
    const {length}=effects[name],starts=Array.from({length},(_,n)=>n).find(n=>smoke[0].read(n).color.some(Boolean));
    assert.ok(starts>0,name);
    let changed=0;
    for(let n=0;n<length;n+=n>=starts-2&&n<starts+4?1:5){
      const lies=smoke.map(d=>copy(d.read(n))),[p,q]=whole.map(d=>copy(d.read(n))),{x,y}=whole[0];
      assert.equal(differ(p.light,q.light),0,name+' '+seed+' light F'+n);
      let count=0;
      p.color.forEach((v,i)=>{
        if(v===q.color[i])return;
        count++;
        const at=[i%p.w-x,Math.floor(i/p.w)-y];
        assert.ok(lies.some((f,k)=>{
          const u=at[0]+smoke[k].x,w=at[1]+smoke[k].y;
          return u>=0&&w>=0&&u<f.w&&w<f.h&&f.color[w*f.w+u]>>>24>0;
        }),name+' '+seed+' F'+n+' '+at);
      });
      if(n<starts)assert.equal(count,0,name+' '+seed+' F'+n);
      changed+=count;
    }
    assert.ok(changed>4000,name+' '+changed);
  }
});

test('the flash, the fire and what is thrown stay as visible as they were',()=>{
  for(const name of names){
    const seen=[0,0,0],worst=[0,''];
    for(const seed of effects[name].seeds.slice(0,3)){
      const both=forms.map(form=>createBundlePlayer(impactBundle(name,seed,form))),plain=impactBundle(name,seed,'original');
      const rest=createBundlePlayer({...plain,layers:plain.layers.filter(l=>l.id!==layerId(name))});
      for(let n=effects[name].hit+1;n<effects[name].length;n+=6){
        const c=copy(rest.render(n)),{ox,oy}=rest.frame,kept=both.map(player=>{
          const f=player.render(n);
          let same=0;
          c.color.forEach((v,i)=>{if(v>>>24>=200)same+=f.color[(Math.floor(i/c.w)+oy-player.frame.oy)*f.w+i%c.w+ox-player.frame.ox]===v;});
          return same;
        }),core=c.color.reduce((k,v)=>k+(v>>>24>=200),0);
        [core,...kept].forEach((v,i)=>{seen[i]+=v;});
        const lost=(kept[0]-kept[1])/core;
        if(core>200&&lost>worst[0])worst.splice(0,2,lost,seed+' F'+n);
      }
    }
    const said=name+' '+seen+' '+worst;
    assert.ok(seen[2]>seen[1]-seen[0]*.05&&seen[2]>seen[0]*.7,said);
    // The column of the big explosion is half clear, and dust behind it shows through.
    assert.ok(worst[0]<(name==='big'?.22:.12),said);
  }
});

test('a complete effect in the new version is the sum of its layers',()=>{
  for(const name of complete)for(const seed of effects[name].seeds.slice(0,2)){
    const sums=forms.map(form=>createBundlePlayer(impactBundle(name,seed,form)));
    const whole=forms.map(form=>impactDrawing(name,'whole',seed,form)),smoke=forms.map(form=>impactDrawing(name,'smoke',seed,form));
    for(let n=effects[name].hit;n<effects[name].length;n+=4){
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

test('the smoke of the big explosion takes nothing from the quality of its other layers',()=>{
  const bundle=impactBundle('big',5,'candidate'),bare={...bundle,layers:bundle.layers.map(({quality,...layer})=>layer)};
  assert.ok(bundle.layers.filter(l=>l.quality).length>1&&bundle.layers.every(l=>!(l.quality&&l.edition)));
  const [now,plain]=[bundle,bare].map(createBundlePlayer);
  let better=0;
  for(let n=2;n<120;n+=9)better+=differ(copy(now.render(n)).color,plain.render(n).color);
  assert.ok(better>1000,better);
});

test('the smoke of the meteor hangs along the way it fell, in one thread',()=>{
  const [px,py]=explosionLooks['fire/meteor'].path,long=Math.hypot(px,py);
  for(const seed of effects.meteor.seeds){
    // Of the way between the first smoke and the place it hits, how much is covered,
    // and how far aside the smoke of it lies.
    const found=forms.map(form=>{
      const d=impactDrawing('meteor','smoke',seed,form),f=d.read(28),on=new Set(),off=[];
      f.color.forEach((v,i)=>{
        if(v>>>24<40)return;
        const x=i%f.w+.5-d.x,y=Math.floor(i/f.w)+.5-d.y,s=((px-x)*px+(py-y)*py)/long,o=(x*py-y*px)/long;
        if(s<20||s>95)return;
        on.add(Math.round(s));off.push(Math.abs(o));
      });
      return [on.size/76,mean(off)];
    });
    assert.ok(found[1][0]>.93&&found[1][0]>=found[0][0]-.02&&found[1][1]<found[0][1]+3,seed+' '+JSON.stringify(found));
  }
});

test('where smoke set out decides whether it belongs to the way, not where it is',()=>{
  const look=explosionLooks['fire/meteor'],[px,py]=look.path,long=Math.hypot(px,py),smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
  const tools={SMOKE:P.SMOKE,BIG:PF.BIG,ramp:[1,2,3],ember:4,mix:a=>a,scale:a=>a,smooth,WHITE:9};
  // Thrown by the simulation itself from the way, far off it, or from the place that was
  // hit, up onto it. Each goes further than the way is wide.
  const on=k=>[px*k,py*k],thrown=[[...on(.7),350,-280,true],[...on(.45),-350,280,true],[...on(.9),390,-220,true],[2,-3,-165,-215,false],[-4,-2,-120,-160,false]];
  for(const flag of [0,PF.BIG])for(const [x,y,vx,vy,way] of thrown){
    const sim=new Particles({seed:5});
    for(let i=0;i<60;i++)sim.update(1/120);
    sim.spawn(P.SMOKE,x,y,vx,vy,1.8,null,5,0,flag);
    for(let i=0;i<96;i++)sim.update(1/120);
    let masses;
    createExplosionSmoke(()=>()=>{},(p,list)=>{masses=list;},tools,{...look,edge:[999,999,999]})(null,sim.list,sim.t);
    // A thread to the one before it is drawn out along the way. The others are round.
    assert.equal(masses[0].rx>masses[0].ry*1.5&&masses.length===2,way,[flag,x,y,masses.length,masses[0].rx/masses[0].ry].join(' '));
    const [q]=sim.list,off=Math.abs(q.x*py-q.y*px)/long;
    if(way)assert.ok(off>30,String(off));
    else assert.ok(off<24&&(q.x*px+q.y*py)/long>40,[off,q.x,q.y].join(' '));
  }
});

test('blasts keep their moment, their place and their strength',()=>{
  const drift=[];
  for(const name of names){
    const away=[];
    for(const seed of effects[name].seeds){
      const [a,b]=read(name,seed).map((frames,k)=>{
        const {x,at}=impactDrawing(name,'smoke',seed,forms[k]);
        return frames.map(f=>{
          let all=0,right=0;
          f.color.forEach((v,i)=>{all+=v>>>24;right+=(v>>>24)*(i%f.w+.5-x-at);});
          return [all/255,all?right/all:0];
        });
      }),[ma,mb]=[a,b].map(list=>mean(list.map(v=>v[0])));
      const sum=(p,q)=>p.reduce((n,v,i)=>n+v*q[i],0),[da,db]=[a.map(v=>v[0]-ma),b.map(v=>v[0]-mb)],said=name+' '+seed;
      // It swells and goes at the same frames, and starts with the hit.
      assert.ok(sum(da,db)/Math.sqrt(sum(da,da)*sum(db,db))>.9,said);
      const [s,t]=[a,b].map(list=>list.findIndex(v=>v[0]>1));
      assert.ok(Math.abs(s-t)<=1,said+' '+[s,t]);
      const top=Math.max(...a.map(v=>v[0]));
      away.push(mean(a.flatMap((v,n)=>v[0]>top*.3?[b[n][1]-v[1]]:[])));
    }
    drift.push([name,mean(away)]);
  }
  for(const [name,v] of drift)assert.ok(Math.abs(v)<6,drift.join(' '));
});

// The means of the frames in which there is most to see, original and new.
function measured(name){
  const {span,seeds}=effects[name],was={},is={},add=(key,pair)=>{(was[key]??=[]).push(pair[0]);(is[key]??=[]).push(pair[1]);};
  for(const seed of seeds){
    const drawings=forms.map(form=>impactDrawing(name,'smoke',seed,form));
    for(let n=span[0];n<=span[1];n+=4){
      const drawn=drawings.map(d=>copy(d.read(n))),stands=drawn.map((f,i)=>contact(drawings[i],f));
      if(!(n-span[0]&4))add('round',drawn.map(f=>round(f,20,4)));
      add('mass',drawn.map(mass));
      add('mirror',drawn.map((f,i)=>mirrored(drawings[i],f)));
      add('share',stands.map(c=>c.share));
      add('gap',stands.map(c=>c.gap??0));
    }
  }
  return [was,is].map(all=>Object.fromEntries(Object.entries(all).map(([key,list])=>[key,mean(list)])));
}

test('fewer discs, and dust that lies on the floor',()=>{
  for(const name of names){
    const [a,b]=measured(name),said=name+' '+JSON.stringify([a,b]);
    assert.ok(b.round<a.round*.8&&b.share>a.share&&b.gap<=a.gap,said);
    assert.ok(b.mass>a.mass*.8&&b.mass<a.mass*1.3,said);
    assert.ok(b.mirror<a.mirror+12,said);
  }
});

test('the dots over the fire on the floor stay as they were',()=>{
  // The smoke of the drum itself is gone by then. What still burns goes on.
  for(const seed of effects.barrel.seeds){
    const [a,b]=forms.map(form=>impactDrawing('barrel','smoke',seed,form));
    let seen=0;
    for(let n=128;n<effects.barrel.length;n+=3){
      const f=copy(a.read(n));
      seen+=area(f,1);
      assert.equal(differ(f.color,b.read(n).color),0,seed+' F'+n);
    }
    assert.ok(seen>40,seed+' '+seen);
  }
});

test('each explosion keeps its own size, height and colour',()=>{
  const place=(name,n,form='candidate')=>{
    const found=effects[name].seeds.map(seed=>{
      const d=impactDrawing(name,'smoke',seed,form),f=d.read(n),sum=[0,0,0,0];
      let whole=0;
      f.color.forEach((v,i)=>{
        const a=v>>>24;
        if(a<30)return;
        whole+=a;
        [d.y-Math.floor(i/f.w),v&255,v>>8&255,v>>16&255].forEach((k,j)=>{sum[j]+=a*k;});
      });
      return [whole/255,...sum.map(v=>v/whole)];
    });
    return [0,1,2,3,4].map(i=>mean(found.map(v=>v[i])));
  };
  const at={grenade:72,nuke:38,meteor:48,big:44,barrel:58},seen=Object.fromEntries(Object.entries(at).map(([name,n])=>[name,place(name,n)])),said=JSON.stringify(seen);
  // The grenade is the smallest and the two large ones are the largest.
  assert.ok(['nuke','meteor','big','barrel'].every(name=>seen[name][0]>seen.grenade[0]*1.5)&&['big','nuke'].every(name=>seen[name][0]>seen.barrel[0]*1.4),said);
  // The dust of the cloud lies lower than what the three blasts raise.
  assert.ok(seen.nuke[1]<seen.big[1]&&seen.grenade[1]<seen.barrel[1],said);
  for(const [name,n] of Object.entries(at)){
    const old=place(name,n,'original'),away=Math.max(...[2,3,4].map(i=>Math.abs(seen[name][i]-old[i])));
    assert.ok(away<30&&Math.abs(seen[name][1]-old[1])<12,name+' '+JSON.stringify([old,seen[name]]));
  }
});

test('it goes when the original goes, without a jump',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,3)){
    const both=read(name,seed),starts=both[0].findIndex(f=>f.color.some(Boolean)),left=both.map(list=>list.map(mass)),peak=Math.max(...left[1]);
    for(let n=starts+6;n<both[1].length;n++){
      const old=both[1][n-1],change=both[1][n].color.reduce((sum,v,i)=>sum+Math.abs((v>>>24)-(old.color[i]>>>24)),0)/255,now=left[1][n];
      const said=name+' '+seed+' F'+n+' '+change/now+' '+change/peak;
      assert.ok(change<peak*.4,said);
      if(now>peak/2)assert.ok(change<now*.5,said);
    }
    const [a,b]=left.map(list=>list.findLastIndex(v=>v>4));
    assert.ok(b<=a+1&&b>=a-14,name+' '+seed+' '+[a,b]);
    assert.ok(left[1].at(-1)<=left[0].at(-1)+.01);
  }
});

test('no seed leaves the frame, and the preview shows all of the default one',()=>{
  // Those that come closest to a border of the first thousand, and the highest there is.
  const far={grenade:[544,777,326],nuke:[478,421,20],meteor:[290,945,488],big:[454,234,278],barrel:[507,454,266]};
  for(const name of names){
    const {hit,length}=effects[name];
    for(const seed of [...far[name],999999]){
      const d=impactDrawing(name,'smoke',seed,'candidate');
      for(let n=hit+2;n<length;n+=4)assert.ok(!edges(d.read(n)).some(Boolean),name+' '+seed+' F'+n);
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
      const reach=[-99,-99,-99,-99];
      for(let n=0;n<player.frames;n++){
        const f=player.render(n);
        f.color.forEach((c,i)=>{
          if(!(c>>>24))return;
          const x=i%f.w,y=Math.floor(i/f.w);
          [left-x,top-y,x+1-left-w,y+1-top-h].forEach((v,k)=>{reach[k]=Math.max(v,reach[k]);});
        });
      }
      assert.ok(reach.every(v=>v<=0),name+' '+timing+' '+reach);
    }
  }
});

test('open, save, go back and export, as a layer and as a complete effect',()=>{
  const fits=[];
  for(const name of names)for(const kind of ['smoke','whole']){
    const {edition,first,kinds}=effects[name],doc=impactDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    assert.equal(doc.seed,17);
    const at=doc.cues.findIndex(cue=>'edition' in cue.options),layers=kind==='whole'&&!kinds.whole;
    assert.equal(doc.cues[at].options.edition,edition);
    assert.deepEqual([doc.cues.length>1,doc.cues.filter(cue=>'edition' in cue.options).length],[layers,1]);
    const back=structuredClone(doc);
    setEdition(back.cues[at].options,undefined);
    assert.deepEqual(back.cues,impactDocument(name,kind,17,'original').cues);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[at].project);
    const [p,q]=[now,old].map(project=>copy(renderProject(project,first/30,{compiled:compileProject(project),planesOnly:true}).frame));
    assert.ok(differ(p.color,q.color)>0,name+' '+kind);
    assert.equal(differ(p.color,impactDrawing(name,layers?'smoke':kind,17,'candidate').read(first).color),0,name+' '+kind);
    if(layers)continue;
    // The longer ones do not fit on one sheet at full speed, neither as they were nor
    // now. The editor saves them with fewer frames.
    const [a,b]=[old,now].map(project=>{try{return buildAtlas(project);}catch(error){return error.message;}});
    if(typeof a==='string'){assert.equal(a,b);continue;}
    fits.push(name);
    assert.deepEqual([a.width,a.height,b.stats.clippedFrames],[b.width,b.height,a.stats.clippedFrames]);
    assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k]));
  }
  assert.ok(fits.includes('grenade')&&fits.includes('barrel'),fits.join());
});

test('the packaged text fits and refuses a changed original',()=>{
  for(const name of complete){
    const {kinds,edition}=effects[name],{source}=upstreamBundles.find(b=>b.id===kinds.whole),text=editionSource(kinds.whole,source,edition);
    assert.ok(text.length<LIMITS.sourceBytes*.9,name+' '+text.length);
    assert.throws(()=>editionSource(kinds.whole,source.replaceAll('"back"',"'back'"),edition),/달라졌습니다/);
  }
});

test('nothing in the drawing knows a seed',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/explosion-smoke.js',import.meta.url),'utf8');
  // Every particle has a number of its own from the simulation, called seed there.
  assert.ok(!/\bseed\s*[=!<>]==?|\bseeds\b.*\[|Math\.random|Date\./.test(text));
  assert.deepEqual(Object.keys(explosionLooks).sort(),names.map(name=>effects[name].source).sort());
  assert.ok(names.every(name=>getMaterial(layerId(name))));
});
