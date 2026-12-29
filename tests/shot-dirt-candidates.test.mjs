// Two versions a person can pick: the gun smoke and the ball of the cannon shot,
// and the dust of the dirt explosion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createGuidedCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {LIMITS,compileProject,renderProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {create as createShot,meta as shot} from '../upstream/src/fx/projectiles/cannonball.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {materialSources} from '../src/effects/material-parts/index.js';
import {draftsFor,editionSource,editionsFor,gunShot,setEdition} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {reviewDocument} from '../tools/review-file.js';
import {buried,effects,footing,layerId,room,round,shotCue,shotDrawing,stands} from '../tools/shot-dirt/drawings.js';
import {withoutFire} from './fire-drafts.mjs';

const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
const same=(a,b)=>a.w===b.w&&a.h===b.h&&a.color.every((v,i)=>v===b.color[i])&&a.light.every((v,i)=>v===b.light[i]);
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;
const both=(name,kind,seed)=>['original','candidate'].map(form=>shotDrawing(name,kind,seed,form));

test('each is a confirmed version of its own effect only, and never chosen by itself',()=>{
  const all=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  const chosen=Object.values(effects).map(e=>e.edition),offered=Object.values(effects).flatMap(e=>[...Object.values(e.kinds),...Object.values(e.layers).map(k=>e.source+'#'+k)]);
  assert.deepEqual(all.filter(id=>editionsFor(id).some(e=>chosen.includes(e.id))).sort(),offered.sort());
  for(const id of offered){
    const [{id:edition,label,hint},...more]=editionsFor(id);
    // The falling dirt has dust of its own since, alone and over this one.
    assert.deepEqual(more.map(e=>e.id),id==='pixelfx-explosions-dirt-explosion'?['landing-dust','rising-dirt-landing']:[]);
    // The clods are a layer of their own, both drawings under review: tests/earth-batch-1.test.mjs, tests/second-batch-1.test.mjs.
    assert.deepEqual(draftsFor(id).map(e=>e.id),id==='pixelfx-explosions-dirt-explosion'?['crumbling-clods','crumbling-clods-2']:[]);
    assert.ok(!/검토|후보|확정/.test(label+hint),label);
    assert.equal(edition,(id.includes('cannonball')?effects.shot:effects.dirt).edition);
    if(id.includes('#'))assert.ok(!('edition' in newMaterialLayer(id)));
    else assert.ok(!('edition' in createGuidedCue(id).options));
  }
  // The drafts of another effect stay out of the list.
  const old='pixelfx-small-explosion';
  assert.deepEqual(withoutFire(draftsFor(old)).map(e=>e.id),['curling-smoke-2','curling-smoke-3']);
  assert.deepEqual(withoutFire(editionsFor(old)).map(e=>e.id),['curling-smoke','curling-smoke-4']);
});

test('the shot keeps its path: the run beside the original has the same ball and smoke',()=>{
  // The original tells where it is only through what it draws.
  for(const seed of [4,17,53,716405]){
    const effect=createShot({...shot.options,seed}),at=gunShot({seed,height:shot.options.height});
    for(let n=0;n<20;n++){
      if(n)for(let i=0;i<4;i++)effect.update(1/30/4);
      const circles=[],p=new Proxy({circle:(...a)=>circles.push(a)},{get:(t,k)=>t[k]??(()=>{})});
      effect.draw(p);
      const [seen]=circles.filter(c=>c[2]===3.2),{ball}=at(n);
      assert.deepEqual(seen?.slice(0,2),ball.out?undefined:[ball.x,ball.y],seed+' F'+n);
    }
  }
});

test('the complete effect in its new version is the sum of its layers, on every frame',()=>{
  for(const [name,seed] of [['shot',4],['shot',17],['dirt',3],['dirt',40]]){
    const {source,edition,length}=effects[name],{parts}=materialSources.find(s=>s.id===source);
    const player=chosen=>createBundlePlayer({...newBundle(),timing:'original',options:{seed},layers:parts.map(p=>{
      const layer={id:source+'#'+p.key,delay:0,hidden:false};
      if(p.key==='cloud')layer.margin='full';
      if(chosen&&editionsFor(layer.id).some(e=>e.id===edition))layer.edition=edition;
      return layer;
    })});
    const sums=[false,true].map(player),whole=[name==='shot'?'margin':'original','candidate'].map(form=>shotDrawing(name,'whole',seed,form));
    for(let n=0;n<length;n+=n<20?1:3){
      const apart=[0,1].map(i=>{
        const f=whole[i].read(n),b=sums[i].render(n),found=[];
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          const u=x+b.ox+whole[i].x,v=y+b.oy+whole[i].y;
          if(u<0||v<0||u>=f.w||v>=f.h)continue;
          if(f.color[v*f.w+u]!==b.color[y*b.w+x]||f.light[v*f.w+u]!==b.light[y*b.w+x])found.push(v*f.w+u);
        }
        return found;
      });
      // The ring and the crater of the dirt explosion are dithered from another row
      // in a layer. That was so before, and the candidate adds nothing to it.
      if(name==='shot')assert.deepEqual(apart,[[],[]],seed+' F'+n);
      else assert.ok(apart[1].every(i=>apart[0].includes(i)),seed+' F'+n);
    }
  }
});

test('all other layers stay, and so does the light',()=>{
  for(const [name,seed] of [['shot',23],['dirt',10]]){
    const {source,length}=effects[name],changed=new Set(Object.values(effects[name].layers));
    for(const {key} of materialSources.find(s=>s.id===source).parts){
      // Only the dust that falls has one of its own.
      if(!changed.has(key))assert.deepEqual(editionsFor(source+'#'+key).map(e=>e.id),source+'#'+key==='explosions/dirt-explosion#sim-dust'?['landing-dust']:[],key);
    }
    const [a,b]=both(name,'whole',seed).map((d,i)=>name==='shot'&&!i?shotDrawing(name,'whole',seed,'margin'):d);
    for(let n=0;n<length;n+=2){
      const p=copy(a.read(n)),q=copy(b.read(n));
      assert.ok(p.light.every((v,i)=>v===q.light[i]),name+' light F'+n);
    }
  }
});

test('gun smoke: no discs, an outline on a bright ground, and a ball that stands out',()=>{
  for(const seed of [4,11,23,41,17,53]){
    const drawings=both('shot','cloud',seed),frames=[30,44,60].map(n=>drawings.map(d=>copy(d.read(n))));
    const [was,is]=[0,1].map(i=>mean(frames.map(f=>round(f[i]))));
    assert.ok(was>30&&is<was*.45,seed+' round '+[was,is]);
    const [hid,hides]=[0,1].map(i=>mean(frames.map(f=>buried(f[i],'bright'))));
    assert.ok(hides<hid*.55,seed+' outline '+[hid,hides]);
    const area=n=>drawings.map(d=>d.read(n).color.reduce((k,v)=>k+(v>>>24>=20),0));
    // Less smoke while the ball flies through it.
    const [much,less]=[6,8,11,14].map(area).reduce((a,b)=>[a[0]+b[0],a[1]+b[1]]);
    assert.ok(less<much*.85&&less>much*.5,seed+' area '+[much,less]);
    const whole=both('shot','whole',seed),at=gunShot({seed,height:12});
    for(const n of [4,6,8,11,14]){
      const {x,y}=at(n).ball,[p,q]=whole.map(d=>copy(d.read(n))),far=(back)=>[stands(p,whole[0].x+x,whole[0].y+y,back),stands(q,whole[1].x+x,whole[1].y+y,back)];
      const [dark,bright]=['dark','bright'].map(far);
      assert.ok(dark[1]>dark[0]&&bright[1]>bright[0]*.85,seed+' F'+n+' '+[dark,bright]);
    }
  }
});

test('dirt: the dust stands on the floor from F25 to F43 and thins out without discs',()=>{
  for(const seed of [3,10,22,40,7,53]){
    const drawings=both('dirt','dust',seed);
    for(const n of [25,28,31,35,39,43]){
      const [a,b]=drawings.map(d=>footing(d,d.read(n)));
      assert.ok(a.gap>=10&&a.columns===0,seed+' F'+n+' original '+[a.gap,a.columns]);
      assert.deepEqual(b,{gap:0,columns:48},seed+' F'+n);
    }
    const frames=[25,31,35,43].map(n=>drawings.map(d=>copy(d.read(n)))),[was,is]=[0,1].map(i=>mean(frames.map(f=>round(f[i]))));
    assert.ok(was>30&&is<was*.4,seed+' round '+[was,is]);
    // It comes with the blast and goes within the time of the original.
    const seen=(d,n)=>d.read(n).color.some(v=>v>>>24>=20);
    assert.ok([2,4,8].every(n=>seen(drawings[1],n))&&!seen(drawings[1],84),String(seed));
    // The crater shows below the dust: the floor line is as far as it goes.
    for(const n of [14,31,43]){
      const f=drawings[1].read(n),{y}=drawings[1];
      for(let i=(y+5)*f.w;i<f.color.length;i++)assert.ok(f.color[i]>>>24<40,seed+' F'+n);
    }
  }
});

test('no seed leaves the frame, the highest ones included',()=>{
  const border=f=>{
    for(let x=0;x<f.w;x++)if(f.color[x]||f.color[(f.h-1)*f.w+x])return true;
    for(let y=0;y<f.h;y++)if(f.color[y*f.w]||f.color[y*f.w+f.w-1])return true;
    return false;
  };
  for(const [name,kind,seeds] of [['shot','cloud',[716405,104417,491911,660190,378850,34]],['dirt','dust',[26,13,16,716405]]])for(const seed of seeds){
    const d=shotDrawing(name,kind,seed,'candidate');
    for(let n=2;n<effects[name].length;n+=5)assert.ok(!border(d.read(n)),name+' '+seed+' F'+n);
  }
});

test('the preview of a material shows all of the version and keeps the window of the original',()=>{
  const rooms={'projectiles/cannonball#cloud':[0,0,0,1],'projectiles/cannonball#solid':[0,1,1,0],'explosions/dirt-explosion#sim-smoke':[0,0,0,1]};
  const windows={'projectiles/cannonball#cloud':[142,87],'projectiles/cannonball#solid':[152,28],'explosions/dirt-explosion#sim-smoke':[242,204]};
  for(const [id,room] of Object.entries(rooms))for(const timing of ['active','original'])for(const tall of id.endsWith('#cloud')?[true,false]:[false]){
    const open=edition=>{
      const layer=newMaterialLayer(id);
      if(!tall)delete layer.margin;
      setEdition(layer,edition);
      return createBundlePlayer({...newBundle(),timing,layers:[layer]});
    };
    const plain=open(),player=open(editionsFor(id)[0].id),{left,top,w,h}=player.view,v=plain.view;
    // The window is not the frame of the sheet, which has not changed.
    assert.deepEqual([v.w,v.h],windows[id]);
    assert.deepEqual([player.frame.w,player.frame.h],[plain.frame.w,plain.frame.h]);
    assert.deepEqual([v.left-left,v.top-top,left+w-v.left-v.w,top+h-v.top-v.h],room,id);
    for(let n=0;n<player.frames;n++){
      const f=player.render(n);
      f.color.forEach((c,i)=>{
        const x=i%f.w,y=Math.floor(i/f.w);
        if(c>>>24&&(x<left||x>=left+w||y<top||y>=top+h))assert.fail(id+' F'+n+' '+x+' '+y);
      });
    }
  }
});

test('choose, go back, save, reopen and export, as a layer and as the complete effect',()=>{
  for(const [name,{kinds,edition}] of Object.entries(effects))for(const kind of Object.keys(kinds)){
    const cue=shotCue(name,kind,17,'candidate'),plain=structuredClone(cue);
    setEdition(plain.options);
    const doc=reviewDocument(cue,'검토'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    const [{project}]=compileGuidedDocument(again).recipe.assets,[{project:old}]=compileGuidedDocument(reviewDocument(plain,'검토')).recipe.assets;
    const n=kind==='ball'?6:31,drawn=p=>copy(renderProject(p,n/30,{compiled:compileProject(p),planesOnly:true}).frame);
    assert.ok(same(drawn(project),copy(shotDrawing(name,kind,17,'candidate').read(n))),name+kind);
    assert.ok(!same(drawn(project),drawn(old)),name+kind);
    // The sheet has the same layout and another drawing.
    const [a,b]=[old,project].map(p=>buildAtlas(p));
    assert.deepEqual([a.width,a.height],[b.width,b.height]);
    assert.ok(a.rgba.some((v,i)=>v!==b.rgba[i]));
  }
  // The packaged text fits, and an original that has changed is refused.
  for(const {kinds,edition} of Object.values(effects)){
    const {source}=upstreamBundles.find(b=>b.id===kinds.whole),text=editionSource(kinds.whole,source,edition);
    assert.ok(text.length<LIMITS.sourceBytes);
    assert.throws(()=>editionSource(kinds.whole,source.replaceAll('cloud(p, list','cloud(p,list').replaceAll('"back")',"'back')"),edition),/달라졌습니다/);
  }
});

test('nothing in the drawing knows a seed',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/shot-dirt.js',import.meta.url),'utf8');
  assert.ok(!/\bseed\s*[=!]==?|Math\.random/.test(text));
  assert.equal(layerId('dirt','dust'),'explosions/dirt-explosion#sim-smoke');
});
