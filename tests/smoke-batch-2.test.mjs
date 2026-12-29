// The second bundle of the smoke family: the ground dust of seven effects that hit
// several places, or one place several times, all confirmed as versions. The fixture
// holds what the originals and saved work drew before these were written, what the
// first bundle draws, and the packaged text of every version there was.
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
import {createSpotDust,spotLooks} from '../src/effects/material-parts/spot-dust.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {backs,contact,edges,effects,forms,impactBundle,impactCue,impactDrawing,layerId,mass,mirrored,picture,reach,round} from '../tools/smoke-batch-2/drawings.js';
import {impactDocument} from '../tools/smoke-batch-2/review.js';
import {views} from '../tools/smoke-batch-2/views.js';
import {effects as firstEight} from '../tools/smoke-batch/drawings.js';
import {impactDocument as firstDocument} from '../tools/smoke-batch/review.js';

const before=JSON.parse(readFileSync(new URL('fixtures/smoke-batch-2-original.json',import.meta.url)));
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
    cue.options.seed=Number(seed);
    assert.equal(drawn(createCatalogCueProject(cue,5)),expected,key);
  }
  for(const [name,{saved,drawn:expected}] of Object.entries(before.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project)),expected,name);
  }
});

test('the first bundle and everything confirmed are as they were',()=>{
  assert.deepEqual(Object.keys(before.earlier),Object.keys(firstEight));
  for(const [name,expected] of Object.entries(before.earlier))
    assert.deepEqual(compileGuidedDocument(firstDocument(name,'whole',17,'candidate')).recipe.assets.map(({project})=>drawn(project,3)),expected,name);
  // Only the versions of that time. Later ones have fixtures of their own.
  const texts=Object.fromEntries(upstreamBundles.flatMap(({id,source})=>
    [...editionsFor(id),...draftsFor(id)].filter(({id:edition})=>Object.hasOwn(before.texts,id+'/'+edition)).map(({id:edition})=>[id+'/'+edition,sha(editionSource(id,source,edition))])));
  assert.deepEqual(texts,before.texts);
});

test('each is offered for its own effect only, and none is chosen by itself',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  const own=name=>[layerId(name),...Object.values(effects[name].kinds)];
  assert.equal(new Set(editions).size,7);
  assert.deepEqual(ids.filter(id=>editionsFor(id).some(e=>editions.includes(e.id))).sort(),names.flatMap(own).sort());
  assert.ok(!ids.some(id=>draftsFor(id).some(e=>editions.includes(e.id))));
  for(const name of names){
    const {source,kinds,edition,title}=effects[name];
    // No other layer of the seven has a drawing, but for the dust that sinks after the thorns and the
    // rock that is under review and the cracks that were confirmed since: tests/earth-batch-1.test.mjs.
    const cracks={'impacts/ground-slam#line':['slam-cracks'],'impacts/heavy-landing#line':['landing-cracks']},rock={'nature/quake#draw-rock':['heaved-slabs'],'nature/earth-spike#draw-rock':['spike-rubble'],
      'impacts/ground-slam#rock':['slam-stones']};
    for(const p of materialCatalog.filter(p=>p.source===source&&p.id!==layerId(name)))for(const id of [p.id,partEffectId(p)])
      assert.deepEqual([editionsFor(id),draftsFor(id)].map(list=>list.map(e=>e.id)),[p.id==='nature/thorns#sim-dust'?['sunken-dust']:cracks[p.id]??[],rock[p.id]??[]],id);
    for(const id of own(name)){
      const [first,...later]=editionsFor(id);
      assert.deepEqual([first.id,first.label],[edition,title],id);
      assert.deepEqual(later.map(e=>e.id),({'pixelfx-nature-thorns':['sunken-dust','trail-dust-sunken'],'pixelfx-impacts-ground-slam':['slam-cracks','golden-impact'],'pixelfx-impacts-heavy-landing':['landing-cracks']})[id]??[],id);
      assert.ok(!/검토|추천/.test(first.hint));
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
    for(let n=0;n<effects[name].length;n+=n<effects[name].hit?9:4){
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

test('only the dust changes, and not before there is any',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,2)){
    const starts=read(name,seed)[0].findIndex(f=>f.color.some(Boolean)),[a,b]=forms.map(form=>impactDrawing(name,'whole',seed,form));
    assert.ok(starts>0,name);
    let changed=0;
    for(let n=0;n<effects[name].length;n+=n>=starts-2&&n<starts+4?1:3){
      const p=copy(a.read(n)),q=copy(b.read(n)),count=differ(p.color,q.color);
      assert.equal(differ(p.light,q.light),0,name+' '+seed+' light F'+n);
      if(n<starts)assert.equal(count,0,name+' '+seed+' F'+n);
      changed+=count;
    }
    assert.ok(changed>400,name+' '+changed);
  }
});

test('a complete effect in the new version is the sum of its layers',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,2)){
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
      // added to that except where one of the two kinds of dust lies.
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

test('the smoke of the lightning takes nothing from the quality of its other layers',()=>{
  // The layers of the lightning share one drawing, and some have a quality of their
  // own. The two bundles only differ where one of the two smokes lies.
  for(const seed of [5,17]){
    const bundles=forms.map(form=>impactBundle('strike',seed,form)),[plain,now]=bundles.map(createBundlePlayer);
    assert.ok(bundles[1].layers.some(l=>l.quality));
    const bare=createBundlePlayer({...bundles[1],layers:bundles[1].layers.map(({quality,...layer})=>layer)}),smoke=forms.map(form=>impactDrawing('strike','smoke',seed,form));
    let better=0;
    for(let n=20;n<88;n+=6){
      const [f,g]=[plain,now].map(player=>copy(player.render(n))),{ox,oy}=now.frame,drawn=smoke.map(d=>d.read(n));
      better+=differ(g.color,bare.render(n).color);
      for(let i=0;i<g.color.length;i++)if(f.color[i]!==g.color[i]||f.light[i]!==g.light[i]){
        const x=i%g.w+ox,y=Math.floor(i/g.w)+oy;
        assert.ok(smoke.some((d,k)=>drawn[k].color[(y+d.y)*drawn[k].w+x+d.x]>>>24),seed+' F'+n+' '+[x,y]);
      }
    }
    assert.ok(better>100,seed+' '+better);
  }
});

test('every particle goes back to the place it really set out from',()=>{
  // Thrown by the simulation itself and moved on by it, then asked for its place.
  const thrown=[[-61.3,34,-19],[-20.4,-46,-3],[3,60,-8],[17.7,-5,-31],[58.2,-12,0]];
  for(const kind of [P.SMOKE,P.DUST])for(const flag of [0,PF.BIG,PF.BACK])for(const age of [.1,.5,1.1]){
    const sim=new Particles({seed:3}),found=[];
    for(let i=0;i<48;i++)sim.update(1/120);
    for(const [x,vx,vy] of thrown)sim.spawn(kind,x,-2,vx,vy,1.6,'#886644',3,0,flag);
    for(let i=0;i<Math.round(age*120);i++)sim.update(1/120);
    const tools={SMOKE:P.SMOKE,DUST:P.DUST,BIG:PF.BIG,ramp:[1,2,3],mix:a=>a,smooth:()=>0,WHITE:9};
    createSpotDust(draw=>(p,list,at)=>{found.push(at);draw(p,[]);},()=>{},tools,{own:0,grains:kind===P.DUST,rise:-99,edge:[999,999],gather:9})(null,sim.list,sim.t);
    assert.equal(found.length,5);
    found.forEach((x,i)=>assert.ok(Math.abs(x-thrown[i][0])<.02,[kind,flag,age,x,thrown[i][0]].join(' ')));
  }
});

test('hits keep their order, their place and their strength',()=>{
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
      assert.ok(b[t+1][0]>a[t+1][0]*.35&&b[t+3][0]>a[t+3][0]*.45,said+' '+[a[t+1],b[t+1],a[t+3],b[t+3]]);
      const top=Math.max(...a.map(v=>v[0]));
      away.push(mean(a.flatMap((v,n)=>v[0]>top*.3?[b[n][1]-v[1]]:[])));
    }
    drift.push([name,mean(away)]);
  }
  // Only the wake is meant to lie further to the side its blade swept to.
  for(const [name,v] of drift)assert.ok(name==='sweep'?v>0&&v<12:Math.abs(v)<5,drift.join(' '));
});

test('the thorns raise their dust one after the other',()=>{
  const first=Array.from({length:6},(_,k)=>10+20.8*k),mostly=[[],[]];
  for(const seed of effects.thorns.seeds)read('thorns',seed).forEach((frames,i)=>{
    const {x}=impactDrawing('thorns','smoke',seed,forms[i]);
    mostly[i].push(first.map(at=>frames.findIndex(f=>f.color.reduce((n,v,k)=>n+(Math.abs(k%f.w+.5-x-at)<6&&v>>>24>40),0)>=9)));
  });
  const [old,now]=mostly.map(list=>first.map((_,k)=>mean(list.map(v=>v[k]))));
  assert.ok(now.every((v,k)=>v>0&&(!k||v>now[k-1])&&Math.abs(v-old[k])<=2.5),JSON.stringify([old,now]));
});

// The means of the frames in which there is most to see, original and new.
function measured(name){
  const {hit,length,seeds}=effects[name],was={},is={},add=(key,pair)=>{(was[key]??=[]).push(pair[0]);(is[key]??=[]).push(pair[1]);};
  for(const seed of seeds){
    const drawings=forms.map(form=>impactDrawing(name,'smoke',seed,form));
    for(let n=hit+6;n<=Math.min(hit+30,length-4);n+=3){
      const drawn=drawings.map(d=>copy(d.read(n))),stands=drawn.map((f,i)=>contact(drawings[i],f));
      if(n%2)add('round',drawn.map(f=>round(f,20,4)));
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
    // The rings of the landing are thin and lie on the floor already. They do not get
    // rounder in most seeds, but not less round either, so here only a limit holds.
    if(name==='landing')assert.ok(b.round<a.round*1.3&&b.share>a.share-5&&b.gap<a.gap,said);
    else assert.ok(b.round<a.round*.8&&b.share>78&&b.share>a.share+8&&b.gap<=a.gap+1,said);
    assert.ok(b.mass>a.mass*.75&&b.mass<a.mass*1.2,said);
    assert.ok(b.mirror<a.mirror+12,said);
  }
});

test('each effect keeps its own height and colour',()=>{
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
      return sum.map(v=>v/whole);
    });
    return [0,1,2,3].map(i=>mean(found.map(v=>v[i])));
  };
  const at={quake:34,spike:24,thorns:20,sweep:14,slam:26,strike:44,landing:9},seen=Object.fromEntries(Object.entries(at).map(([name,n])=>[name,place(name,n)])),said=JSON.stringify(seen);
  // The column of the slam stands highest, the wake and the ring stay lowest.
  assert.ok(['quake','spike','thorns','sweep','landing'].every(name=>seen[name][0]<seen.slam[0])&&seen.sweep[0]<14&&seen.landing[0]<14,said);
  // The air under the blade is violet, and so is the smoke of the lightning. The spikes raise earth.
  assert.ok(seen.sweep[3]>seen.sweep[1]&&seen.strike[3]>=seen.strike[1]&&['spike','thorns'].every(name=>seen[name][1]>=seen[name][3]),said);
  for(const [name,n] of Object.entries(at)){
    const old=place(name,n,'original'),away=Math.max(...[1,2,3].map(i=>Math.abs(seen[name][i]-old[i])));
    assert.ok(away<30,name+' '+JSON.stringify([old,seen[name]]));
  }
});

test('it goes when the original goes, without a jump',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,3)){
    const both=read(name,seed),starts=both[0].findIndex(f=>f.color.some(Boolean)),left=both.map(list=>list.map(mass)),peak=Math.max(...left[1]);
    for(let n=starts+6;n<both[1].length;n++){
      const old=both[1][n-1],change=both[1][n].color.reduce((sum,v,i)=>sum+Math.abs((v>>>24)-(old.color[i]>>>24)),0)/255,now=left[1][n];
      // The thin rings of the landing cross the floor within a second.
      const said=name+' '+seed+' F'+n+' '+change/now+' '+change/peak;
      assert.ok(change<peak*(name==='landing'?.6:.4),said);
      if(now>peak/2)assert.ok(change<now*(name==='landing'?.7:.5),said);
    }
    const [a,b]=left.map(list=>list.findLastIndex(v=>v>4));
    assert.ok(b<=a+1&&b>=a-9,name+' '+seed+' '+[a,b]);
    assert.ok(left[1].at(-1)<=left[0].at(-1)+.01);
  }
});

test('no seed leaves the frame, and the preview shows all of the default one',()=>{
  // Those that come closest to a border of the first thousand, and the highest there is.
  const far={quake:[340,203,644],spike:[627,281,72,686],thorns:[6,654,679,464],sweep:[964,130,929],slam:[22,543,947],strike:[665,995,133,812],landing:[201,171,253]};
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

// The scenes of the first thousand seeds that reach the farthest, to the left, up and
// to the right. `was` is the window there used to be, and `cut` what is outside of it.
const borders={
  quake:{was:[138,72,134,56],cut:[[203,50,'candidate'],[340,65,'original'],[245,34,'candidate'],[945,35,'candidate']],in:[[9,53]]},
  spike:{was:[138,128,138,60],cut:[],in:[[0,25],[11,40],[4,30]]},
  thorns:{was:[34,68,186,28],cut:[[654,37,'original'],[301,33,'original'],[913,36,'candidate']],in:[[0,29]]},
  sweep:{was:[98,62,110,30],cut:[],in:[[753,33],[657,39],[0,4]]},
  slam:{was:[134,152,130,78],cut:[[947,85,'original'],[640,20,'candidate'],[102,20,'candidate'],[80,84,'original']],in:[]},
  strike:{was:[160,262,160,72],cut:[],in:[[214,26],[422,26],[7,24]]},
  landing:{was:[82,36,86,16],cut:[[324,25,'candidate']],in:[[20,24],[22,7]]}
};
test('the window of the comparison shows all there is, in the scenes that reach the farthest too',()=>{
  const over=(far,window)=>far.map((v,k)=>Math.max(0,v-window[k]));
  assert.deepEqual(Object.keys(views),names);
  for(const [name,{was,cut,in:others}] of Object.entries(borders)){
    const {width,left,top,below}=views[name][1],window=[left,top,width-left,below];
    for(const [seed,n,loses] of [...cut,...others]){
      const drawings=forms.flatMap(form=>['whole','smoke'].map(kind=>[form,kind,impactDrawing(name,kind,seed,form)]));
      for(const [form,kind,d] of drawings){
        const far=reach(d,d.read(n)),said=[name,seed,'F'+n,form,kind,far].join(' ');
        // The smoke on its own is shown down to sixteen rows under the floor.
        assert.deepEqual(over(far,kind==='smoke'?[left,top,width-left,Math.min(below,16)]:window),[0,0,0,0],said);
        if(form===loses&&kind==='whole')assert.ok(over(far,was).some(Boolean),said);
      }
      // Both stand at the same place of the same window, and one cell is one pixel.
      for(const kind of ['whole','smoke'])assert.equal(new Set(drawings.filter(v=>v[1]===kind).map(([,,d])=>[d.x,d.y].join())).size,1,name);
    }
    // Close to it the window is a part of this one, and no wider than a card of 336 pixels for the lightning.
    const near=views[name][4];
    assert.ok(near.left<=left&&near.width-near.left<=width-left&&near.top<=top&&near.below<=below,name);
  }
  assert.ok(views.strike[1].width<=336&&views.strike[4].width*4<=336);
});

test('what the quake of seed 340 loses, the original loses in its own drawing',()=>{
  // Its picture is 288 cells wide. The last mass of the third shock comes to that edge
  // at frame 65 and is cut from 68 on, 24 cells in all.
  // The window is as wide as that picture and cannot show more. The new one stays inside.
  const [a,b]=forms.map(form=>impactDrawing('quake','whole',340,form)),{width,left}=views.quake[1];
  assert.deepEqual([a.project.width,a.x,b.project.width,b.x],[width,left,width,left]);
  const wide=structuredClone(a.project),more=16;
  wide.width+=2*more;
  const compiled=compileProject(wide),lost=[65,66,67,68,69,70,71,72].map(n=>{
    const {w,color}=renderProject(wide,n/30,{compiled,planesOnly:true}).frame;
    assert.ok(edges(a.read(n))[0]>0,'F'+n);
    return color.reduce((sum,c,i)=>sum+(i%w<more&&c>>>24>0),0);
  });
  assert.deepEqual(lost,[0,0,0,1,4,5,6,8]);
  for(let n=0;n<effects.quake.length;n+=1)assert.deepEqual(edges(b.read(n)),[0,0,0,0],'F'+n);
});

test('open, save, go back and export, as a layer and as a complete effect',()=>{
  for(const name of names)for(const kind of ['smoke','whole']){
    const {edition,first}=effects[name],doc=impactDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    assert.equal(doc.seed,17);
    assert.deepEqual(doc.cues.map(cue=>[cue.options.edition,cue.options.seed]),[[edition,17]]);
    const back=structuredClone(doc);
    setEdition(back.cues[0].options,undefined);
    assert.deepEqual(back.cues,impactDocument(name,kind,17,'original').cues);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[0].project);
    const [p,q]=[now,old].map(project=>copy(renderProject(project,first/30,{compiled:compileProject(project),planesOnly:true}).frame));
    assert.ok(differ(p.color,q.color)>0,name+' '+kind);
    assert.equal(differ(p.color,impactDrawing(name,kind,17,'candidate').read(first).color),0,name+' '+kind);
    const [a,b]=[old,now].map(project=>buildAtlas(project));
    assert.deepEqual([a.width,a.height,b.stats.clippedFrames],[b.width,b.height,a.stats.clippedFrames]);
    assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k]));
  }
});

test('the packaged text fits and refuses a changed original',()=>{
  for(const name of names){
    const {kinds,edition}=effects[name],{source}=upstreamBundles.find(b=>b.id===kinds.whole),text=editionSource(kinds.whole,source,edition);
    assert.ok(text.length<LIMITS.sourceBytes*.85,name+' '+text.length);
    assert.throws(()=>editionSource(kinds.whole,source.replaceAll('"back")',"'back')").replaceAll('back.draw(p);','back.draw( p);'),edition),/달라졌습니다/);
  }
});

test('nothing in the drawing knows a seed',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/spot-dust.js',import.meta.url),'utf8');
  // Every particle has a number of its own from the simulation, called seed there.
  assert.ok(!/\bseed\s*[=!<>]==?|\bseeds\b.*\[|Math\.random|Date\./.test(text));
  assert.deepEqual([...Object.keys(spotLooks),effects.strike.source].sort(),names.map(name=>effects[name].source).sort());
  assert.ok(names.every(name=>getMaterial(layerId(name))));
});
