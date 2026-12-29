// The smoke of the thunderclap, the hammer smash and the boulder in a version of
// its own. The dust of the last two is confirmed, the haze of the first still
// under review. One fixture holds what the originals, the confirmed versions and
// saved work drew before these were written, the other what these drew and the
// work files of the comparison page when the two were approved.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,parseGuidedDocument,serializeGuidedDocument,
  validateGuidedDocument} from '../src/core/guided-authoring.js';
import {LIMITS,compileProject,renderProject} from '../src/core/runtime.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {buildAtlas} from '../src/core/export.js';
import {onSwing,swing} from '../upstream/src/fx/melee/_lib.js';
import {create as createBoulder,meta as boulder} from '../upstream/src/fx/nature/boulder.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {impactLooks} from '../src/effects/material-parts/impact-smoke.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {backs,contact,edges,effects,forms,impactBundle,impactCue,impactDrawing,layerId,mass,mirrored,picture,round} from '../tools/impact-smoke/drawings.js';
import {impactDocument} from '../tools/impact-smoke/review.js';
import {withoutFire} from './fire-drafts.mjs';

const [before,approved]=['original','versions'].map(name=>JSON.parse(readFileSync(new URL('fixtures/impact-smoke-'+name+'.json',import.meta.url))));
const names=Object.keys(effects),wholes=names.filter(name=>effects[name].kinds.whole);
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
const differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);
function drawn(project,step){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n+=step){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}

test('the originals draw what they drew, and so does saved work',()=>{
  for(const [id,expected] of Object.entries(before.cues))assert.equal(sha(JSON.stringify(createGuidedCue(id))),expected,id);
  for(const [key,expected] of Object.entries(before.prints)){
    const [id,seed]=key.split('/'),cue=createGuidedCue(id);
    cue.options.seed=Number(seed);
    assert.equal(drawn(createCatalogCueProject(cue,5),2),expected,key);
  }
  for(const [source,{saved,drawn:expected}] of Object.entries(before.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,source);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,2)),expected,source);
  }
});

test('the thirteen versions confirmed before and the ground smoke draw what they drew',()=>{
  assert.equal(new Set(before.confirmed.map(([,edition])=>edition).filter(Boolean)).size,13);
  for(const [id,edition,style,expected] of before.confirmed){
    const cue=createGuidedCue(id);
    if(Object.hasOwn(cue.options,'seed'))cue.options.seed=17;
    if(style)cue.options.style=style;
    if(edition)cue.options.edition=edition;
    assert.equal(drawn(createCatalogCueProject(cue,17),5),expected,[id,edition,style].join(' '));
  }
});

test('the dust of the hammer and the boulder draws what was approved, and so does the haze',()=>{
  for(const [key,expected] of Object.entries(approved.drawn)){
    const [name,kind,seed]=key.split('/');
    assert.equal(drawn(createCatalogCueProject(impactCue(name,kind,Number(seed),'candidate'),1),1),expected,key);
  }
  for(const [key,expected] of Object.entries(approved.sheets)){
    const [name,kind]=key.split('/'),sheet=buildAtlas(createCatalogCueProject(impactCue(name,kind,effects[name].seeds[0],'candidate'),1));
    assert.equal([sheet.width,sheet.height,sha(sheet.rgba)].join(' '),expected,key);
  }
  for(const [name,expected] of Object.entries(approved.sources)){
    const {kinds,edition}=effects[name];
    assert.equal(sha(editionSource(kinds.whole,upstreamBundles.find(b=>b.id===kinds.whole).source,edition)),expected,name);
  }
});

test('a file taken while all three were under review opens as it was saved, with the same picture',()=>{
  for(const [key,saved] of Object.entries(approved.files)){
    const [name,kind]=key.split('/'),{edition,seeds}=effects[name],doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,key);
    // Only its name has changed since. Every file has an id of its own.
    const {id,name:title}=saved;
    assert.deepEqual({...impactDocument(name,kind,seeds[1],'candidate'),id,name:title},doc,key);
    const at=doc.cues.findIndex(cue=>cue.options.edition===edition),{project}=compileGuidedDocument(doc).recipe.assets[at];
    const layer=kind==='smoke'||!effects[name].kinds.whole?'smoke':'whole';
    assert.equal(drawn({...project,duration:effects[name].length/30},1),approved.drawn[[name,layer,seeds[1]].join('/')],key);
  }
});

test('the two confirmed ones are offered for their own effect, the haze nowhere, and none is chosen by itself',()=>{
  const all=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  const own=name=>[layerId(name),...Object.values(effects[name].kinds)],ids=list=>list.map(e=>effects[e].edition);
  const holding=(find,list)=>all.filter(id=>find(id).some(e=>ids(list).includes(e.id))).sort(),confirmed=names.filter(name=>effects[name].confirmed);
  assert.deepEqual(confirmed,['hammer','boulder']);
  assert.deepEqual(holding(editionsFor,names),confirmed.flatMap(own).sort());
  assert.deepEqual(holding(draftsFor,names),own('thunder').sort());
  for(const name of names){
    const {edition,title,kinds}=effects[name],[offered,rest]=confirmed.includes(name)?[editionsFor,draftsFor]:[draftsFor,editionsFor];
    for(const id of own(name)){
      assert.deepEqual(rest(id),[]);
      const [{id:found,label,hint},...more]=offered(id);
      assert.deepEqual([found,label,more.length],[edition,title+(name==='thunder'?' · 검토 중':''),0]);
      assert.ok(name==='thunder'||!/검토|후보|확정/.test(label+hint),hint);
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
  const page=readFileSync(new URL('../pages/easy.html',import.meta.url),'utf8');
  assert.deepEqual([...page.match(/id="background".*?<\/select>/)[0].matchAll(/value="(#\w+)"/g)].map(m=>m[1]),Object.values(backs));
  // The thunderclap is fifteen layers. Drawn in turns, as in the original, its
  // smoke would have 52 and 114 other cells at frame 13 of seed 6 on dark.
  for(const name of names)for(const form of forms)for(const seed of effects[name].seeds.slice(0,2)){
    const {recipe,scenario}=compileGuidedDocument(impactDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe),{x,y}=scenario.events[0].event;
    const drawing=impactDrawing(name,'whole',seed,form);
    for(let n=0;n<effects[name].length;n+=name==='thunder'?1:4)for(const back of Object.keys(backs)){
      const seen=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]}),f=drawing.read(n);
      const [a,b]=[seen.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
      let differs=0;
      for(let v=0;v<seen.height;v++)for(let u=0;u<seen.width;u++){
        const i=u-x+drawing.x,j=v-y+drawing.y;
        // Outside of its own frame a drawing has nothing, so the editor shows the ground.
        differs+=a[v*seen.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);
      }
      assert.equal(differs,0,[name,form,seed,'F'+n,back].join(' '));
    }
  }
});

test('only the smoke changes: the same light, the same start, and every other layer',()=>{
  for(const name of names){
    const {source,hit,length,seeds}=effects[name];
    for(const {id} of materialCatalog.filter(p=>p.source===source))if(id!==layerId(name))assert.deepEqual([withoutFire(editionsFor(id)),withoutFire(draftsFor(id))],[[],[]],id);
    for(const seed of seeds.slice(0,3)){
      const [a,b]=forms.map(form=>impactDrawing(name,'whole',seed,form));
      let changed=0;
      for(let n=0;n<length;n+=n<hit+4?1:3){
        const p=copy(a.read(n)),q=copy(b.read(n));
        assert.equal(differ(p.light,q.light),0,name+' '+seed+' light F'+n);
        const count=differ(p.color,q.color);
        if(n<hit)assert.equal(count,0,name+' '+seed+' F'+n);
        changed+=count;
      }
      assert.ok(changed>5000,name+' '+changed);
    }
  }
});

test('a complete effect in the new version is the sum of its layers',()=>{
  for(const name of wholes)for(const seed of effects[name].seeds.slice(0,2)){
    const sums=forms.map(form=>createBundlePlayer(impactBundle(name,seed,form))),whole=forms.map(form=>impactDrawing(name,'whole',seed,form));
    const smoke=forms.map(form=>impactDrawing(name,'smoke',seed,form));
    for(let n=0;n<effects[name].length;n+=4){
      const apart=forms.map((_,i)=>{
        const f=whole[i].read(n),b=sums[i].render(n),found=[];
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          const u=x+b.ox+whole[i].x,v=y+b.oy+whole[i].y;
          if(u<0||v<0||u>=f.w||v>=f.h)continue;
          if(f.color[v*f.w+u]!==b.color[y*b.w+x]||f.light[v*f.w+u]!==b.light[y*b.w+x])found.push([u-whole[i].x,v-whole[i].y].join());
        }
        return found;
      });
      // The ring is dithered from another row in a layer, and that was so before.
      // It only shows where neither smoke lies on it.
      const lies=(i,at)=>{
        const [x,y]=at.split(',').map(Number),d=smoke[i],f=d.read(n),u=x+d.x,v=y+d.y;
        return u>=0&&v>=0&&u<f.w&&v<f.h&&f.color[v*f.w+u]>>>24>0;
      };
      for(const at of apart[1])assert.ok(!lies(1,at)&&(apart[0].includes(at)||lies(0,at)),name+' '+seed+' F'+n+' '+at);
    }
  }
});

test('the place that is hit is the one of the original, also at another size',()=>{
  const A=swing({cx:5,cy:-25,R:32,sy:1,rot:0,a0:-2.25,dir:1});
  let u=0;
  while(onSwing(A,A.R,u)[1]<-.5&&u<4)u+=.005;
  assert.equal(impactLooks[effects.hammer.source].at,onSwing(A,A.R-6.5,u)[0]);
  // The boulder leaves its mark on the floor around the place it hits.
  const landing=size=>{
    const effect=createBoulder({...boulder.options,seed:11,size}),marks=[];
    for(let n=0;n<16*4;n++)effect.update(1/120);
    const p=new Proxy({dot:(x,y)=>{if(y===0)marks.push(x);}},{get:(t,k)=>t[k]??(()=>{})});
    effect.drawBack(p);
    return (Math.min(...marks)+Math.max(...marks))/2;
  };
  const {at}=impactLooks[effects.boulder.source];
  assert.ok(Math.abs(landing(11)-at)<=1,landing(11)+' '+at);
  for(const size of [5.5,16.5]){
    const [a,b]=forms.map(form=>{
      const cue=impactCue('boulder','whole',11,form);
      cue.options.size=size;
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
      return {x:project.width/2,y:project.height/2,at:landing(size),read:n=>renderProject(project,n/30,{compiled,planesOnly:true}).frame};
    });
    const f=b.read(26);
    assert.ok(contact(b,f).gap<=1&&!edges(f).some(Boolean),'size '+size);
    assert.equal(differ(a.read(26).light,b.read(26).light),0);
  }
});

test('fewer discs, smoke that stands on the floor, and no more in step than before',()=>{
  for(const name of names){
    const {hit,seeds}=effects[name],was={},is={},add=(key,pair)=>{(was[key]??=[]).push(pair[0]);(is[key]??=[]).push(pair[1]);};
    for(const seed of seeds){
      const drawings=forms.map(form=>impactDrawing(name,'smoke',seed,form)),last=[];
      for(let n=hit+6;n<=hit+30;n+=3){
        const drawn=drawings.map(d=>copy(d.read(n))),floor=drawn.map((f,i)=>contact(drawings[i],f));
        if(n%2)add('round',drawn.map(f=>round(f,20,4)));
        add('share',floor.map(c=>c.share));
        add('gap',floor.map(c=>c.gap??0));
        add('mirror',drawn.map((f,i)=>mirrored(drawings[i],f)));
        add('mass',drawn.map(mass));
        last.push(drawn);
      }
      assert.ok(last[0].every(f=>mass(f)>50),name+' '+seed);
    }
    const [a,b]=[was,is].map(all=>Object.fromEntries(Object.entries(all).map(([key,list])=>[key,mean(list)]))),said=name+' '+JSON.stringify([a,b]);
    assert.ok(b.round<a.round*.72,said);
    assert.ok(b.share>92&&a.share<80&&b.gap<a.gap*.25,said);
    // Two sides of a thunderclap were never alike. The other two get less so.
    assert.ok(name==='thunder'?b.mirror<a.mirror+8:b.mirror<a.mirror,said);
    assert.ok(b.mass>a.mass*.85&&b.mass<a.mass*1.65,said);
  }
});

test('one drawing, three kinds of smoke',()=>{
  // Where the smoke is, counted from the place that was hit: how far to the
  // right on average, and how high the highest hundredth of it.
  const place=(name,n)=>{
    const found=effects[name].seeds.map(seed=>{
      const d=impactDrawing(name,'smoke',seed,'candidate'),f=d.read(n),rows=[];
      let sum=0,right=0;
      f.color.forEach((v,i)=>{const a=v>>>24;if(a<40)return;sum+=a;right+=a*(i%f.w+.5-d.x-d.at);rows.push(d.y-Math.floor(i/f.w));});
      rows.sort((p,q)=>q-p);
      return [right/sum,rows[Math.floor(rows.length/100)]];
    });
    return [0,1].map(i=>mean(found.map(v=>v[i])));
  };
  const thunder=place('thunder',22),hammer=place('hammer',23),fall=place('boulder',33);
  const said=JSON.stringify({thunder,hammer,fall});
  // The fall carries its dust along, the blow presses it down, and what a
  // discharge leaves goes neither way.
  assert.ok(fall[0]>hammer[0]&&fall[0]>4&&Math.abs(thunder[0])<6,said);
  assert.ok(hammer[1]<thunder[1]&&hammer[1]<fall[1],said);
  assert.ok(impactLooks[effects.thunder.source].thread&&!impactLooks[effects.hammer.source].thread&&!impactLooks[effects.boulder.source].thread);
});

test('it goes when the original goes, without a jump',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,3)){
    const {hit,length}=effects[name],drawings=forms.map(form=>impactDrawing(name,'smoke',seed,form)),left=[[],[]];
    let old;
    for(let n=hit;n<length;n++){
      const drawn=drawings.map(d=>copy(d.read(n)));
      drawn.forEach((f,i)=>left[i].push(mass(f)));
      const f=drawn[1],now=mass(f);
      if(old&&n>hit+5&&n<=hit+30){
        const change=f.color.reduce((sum,v,i)=>sum+Math.abs((v>>>24)-(old.color[i]>>>24)),0)/255;
        assert.ok(change<now*.4,name+' '+seed+' F'+n+' '+change/now);
      }
      old=f;
    }
    const [a,b]=left.map(list=>list.findLastIndex(v=>v>4));
    assert.ok(b<=a+1&&b>=a-7,name+' '+seed+' '+[a,b]);
    assert.ok(left[1].at(-1)<=left[0].at(-1));
  }
});

test('no seed leaves the frame, and the preview shows all of the default one',()=>{
  // Those that reach furthest of the first thousand, then the highest there are.
  const far={thunder:[53,34,999999],hammer:[227,164,253,208,201,28,999999],boulder:[95,294,50,271,33,999999]};
  for(const name of names){
    const {hit,length}=effects[name];
    for(const seed of far[name]){
      const d=impactDrawing(name,'smoke',seed,'candidate');
      for(let n=hit+2;n<length;n+=4)assert.ok(!edges(d.read(n)).some(Boolean),name+' '+seed+' F'+n);
    }
    for(const timing of ['active','original']){
      const [plain,player]=[undefined,effects[name].edition].map(edition=>{
        const layer=newMaterialLayer(layerId(name));
        setEdition(layer,edition);
        return createBundlePlayer({...newBundle(),timing,layers:[layer]});
      }),{left,top,w,h}=player.view;
      assert.deepEqual(player.view,plain.view);
      for(let n=0;n<player.frames;n++){
        const f=player.render(n);
        f.color.forEach((c,i)=>{
          const x=i%f.w,y=Math.floor(i/f.w);
          if(c>>>24&&(x<left||x>=left+w||y<top||y>=top+h))assert.fail(name+' F'+n+' '+x+' '+y);
        });
      }
    }
  }
});

test('open, save, go back and export, as a layer, a complete effect and fifteen layers',()=>{
  for(const name of names)for(const kind of ['smoke','whole']){
    const {edition,first,kinds}=effects[name],doc=impactDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    assert.equal(doc.seed,17);
    const layers=kind==='whole'&&!kinds.whole;
    assert.equal(doc.cues.length,layers?15:1);
    const at=doc.cues.findIndex(cue=>cue.options.edition),chosen=doc.cues.filter(cue=>cue.options.edition);
    assert.deepEqual(chosen.map(cue=>[cue.options.edition,cue.options.seed]),[[edition,17]]);
    const back=structuredClone(doc);
    setEdition(back.cues[at].options);
    const plain=impactDocument(name,kind,17,'original');
    assert.deepEqual(back.cues,plain.cues);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets);
    for(let i=0;i<now.length;i++){
      const [p,q]=[now,old].map(list=>copy(renderProject(list[i].project,first/30,{compiled:compileProject(list[i].project),planesOnly:true}).frame));
      assert.equal(differ(p.color,q.color)>0,i===at,name+' '+kind+' '+i);
      if(i!==at)continue;
      const seen=impactDrawing(name,layers?'smoke':kind,17,'candidate').read(first);
      assert.equal(differ(p.color,seen.color),0,name+' '+kind);
      // The sheet has the same layout, another drawing and nothing cut off.
      const [a,b]=[old,now].map(list=>buildAtlas(list[i].project));
      assert.deepEqual([a.width,a.height,b.stats.clippedFrames],[b.width,b.height,a.stats.clippedFrames]);
      assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k]));
    }
  }
  // The packaged text fits, and an original that has changed is refused.
  for(const name of wholes){
    const {kinds,edition}=effects[name],{source}=upstreamBundles.find(b=>b.id===kinds.whole),text=editionSource(kinds.whole,source,edition);
    assert.ok(text.length<LIMITS.sourceBytes);
    assert.throws(()=>editionSource(kinds.whole,source.replaceAll('"back")',"'back')"),edition),/달라졌습니다/);
  }
});

test('nothing in the drawing knows a seed',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/impact-smoke.js',import.meta.url),'utf8');
  assert.ok(!/\bseed\s*[=!<>]==?|\bseeds?\b.*\[|Math\.random|Date\./.test(text));
  assert.equal(before.documents[effects.thunder.source].saved.cues.length,15);
});
