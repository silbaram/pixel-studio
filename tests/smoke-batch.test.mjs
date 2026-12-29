// The first bundle of the smoke family: eight effects whose smoke has a drawing of
// its own, all confirmed as versions. The fixture holds what the originals, the
// narrow core of the flame pillar, confirmed before them, and saved work drew before
// these were written.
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
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionRoom,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {airLooks,floorLooks} from '../src/effects/material-parts/role-smoke.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {backs,contact,edges,effects,forms,impactBundle,impactCue,impactDrawing,layerId,lowest,mass,mirrored,picture,round} from '../tools/smoke-batch/drawings.js';
import {impactDocument} from '../tools/smoke-batch/review.js';
import {withoutFire} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/smoke-batch-original.json',import.meta.url)));
// The flame pillar stands in the table a second time, with its confirmed core.
const all=Object.keys(effects),names=all.filter(name=>!effects[name].whole),wholes=all.filter(name=>effects[name].kinds.whole);
const floor=names.filter(name=>!effects[name].air),air=names.filter(name=>effects[name].air),SLIM='slim-core',SLIM_DUST='slim-core-dust';
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
const differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);
const versions=name=>[effects[name].edition,...name==='pillar'?[SLIM_DUST]:[]];
function drawn(project,step=2){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n+=step){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}

test('the originals, the narrow core and saved work draw what they drew',()=>{
  for(const [id,expected] of Object.entries(before.cues))assert.equal(sha(JSON.stringify(createGuidedCue(id))),expected,id);
  const print=(id,seed,edition)=>{
    const cue=createGuidedCue(id);
    cue.options.seed=seed;
    setEdition(cue.options,edition);
    return drawn(createCatalogCueProject(cue,5));
  };
  for(const [key,expected] of Object.entries(before.prints)){
    const [id,seed]=key.split('/');
    assert.equal(print(id,Number(seed)),expected,key);
  }
  for(const [id,expected] of Object.entries(before.core))assert.equal(print(id,17,SLIM),expected,id);
  for(const [name,{saved,drawn:expected}] of Object.entries(before.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project)),expected,name);
  }
});

test('each is offered for its own effect only, and none is chosen by itself',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  const own=name=>[layerId(name),...Object.values(effects[name].kinds)],editions=names.flatMap(versions);
  assert.equal(new Set(editions).size,9);
  assert.deepEqual(ids.filter(id=>editionsFor(id).some(e=>editions.includes(e.id))).sort(),names.flatMap(own).sort());
  assert.ok(!ids.some(id=>draftsFor(id).some(e=>editions.includes(e.id))));
  for(const name of names){
    const {source,edition,title,kinds}=effects[name];
    // The bolts of the zap and of the charge have versions too. Those are in tests/bolts-approved.test.mjs.
    const offered=id=>['zap','charge'].includes(name)?withoutFire(editionsFor(id)):editionsFor(id);
    // Of the other layers only the column of the pillar has a version, the one it had, and
    // since then its fire. The soot over the pillar is in the material that has its dust.
    for(const p of materialCatalog.filter(p=>p.source===source&&p.id!==layerId(name)))for(const id of [p.id,partEffectId(p)])
      assert.deepEqual(offered(id).map(e=>e.id),p.id==='fire/flame-pillar#column'?[SLIM]:p.id==='fire/flame-pillar#pixels'?['torn-column']:[],id);
    for(const id of own(name)){
      const all=offered(id),later=name==='pillar'?all.slice(id===kinds.whole?3:1).map(e=>e.id):[],list=all.filter(e=>!later.includes(e.id));
      assert.ok(all.length===(name!=='pillar'?list.length:id===kinds.whole?15:3)&&later.every(e=>/soot|torn/.test(e)),id);
      assert.deepEqual(list.map(e=>e.id),id!==kinds.whole?[edition]:name==='pillar'?[SLIM,...versions(name)]:versions(name),id);
      assert.equal(list.find(e=>e.id===edition).label,title);
      assert.ok(list.every(e=>!/검토|추천/.test(e.label+e.hint)),id);
    }
    for(const id of Object.values(effects[name].kinds))assert.ok(!('edition' in createGuidedCue(id).options));
    assert.ok(!('edition' in newMaterialLayer(layerId(name))));
    for(const other of names)for(const kind of Object.keys(effects[other].kinds))for(const edition of versions(name)){
      const doc=impactDocument(other,kind,17,'original');
      for(const cue of doc.cues)cue.options.edition=edition;
      if(other===name&&(kind==='whole'||edition===effects[name].edition))validateGuidedDocument(doc);
      else assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,other+' '+edition);
    }
  }
});

test('the comparison shows what the editor shows for the same work file, cell by cell',()=>{
  // Every kind of drawing goes the same way, so each effect takes a turn at the seeds.
  for(const [k,name] of all.entries())for(const form of forms)for(const back of Object.keys(backs)){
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

test('only the smoke changes: the same light, the same start, and every other layer',()=>{
  for(const name of all){
    const {source,hit,length,seeds}=effects[name];
    for(const {id} of materialCatalog.filter(p=>p.source===source))if(id!==layerId(name))assert.deepEqual(withoutFire(draftsFor(id)),[],id);
    for(const seed of seeds.slice(0,2)){
      const [a,b]=forms.map(form=>impactDrawing(name,'whole',seed,form));
      let changed=0;
      for(let n=0;n<length;n+=n>=hit-2&&n<hit+4?1:3){
        const p=copy(a.read(n)),q=copy(b.read(n));
        assert.equal(differ(p.light,q.light),0,name+' '+seed+' light F'+n);
        const count=differ(p.color,q.color);
        if(n<hit)assert.equal(count,0,name+' '+seed+' F'+n);
        changed+=count;
      }
      assert.ok(changed>400,name+' '+changed);
    }
  }
});

test('a complete effect in the new version is the sum of its layers, with the narrow core as without',()=>{
  for(const name of wholes)for(const seed of effects[name].seeds.slice(0,2)){
    const sums=forms.map(form=>{
      const bundle=impactBundle(name,seed,form);
      // As layers the core and the dust are chosen apart, and go together.
      if(effects[name].whole)setEdition(bundle.layers.find(l=>l.id==='fire/flame-pillar#column'),SLIM);
      return createBundlePlayer(bundle);
    });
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

test('the dust of the pillar is redrawn, and the smoke of its fire is not',()=>{
  // The dust of the floor is coloured. What the fire leaves is one gray, and it
  // stands where it stood: above the dust every cell of the two is the same.
  for(const seed of effects.pillar.seeds){
    const [a,b]=forms.map(form=>impactDrawing('pillar','smoke',seed,form));
    let kept=0;
    for(let n=60;n<effects.pillar.length;n+=6){
      const p=a.read(n),high=(a.y-45)*p.w,q=b.read(n);
      assert.equal(differ(p.color.subarray(0,high),q.color.subarray(0,high)),0,seed+' F'+n);
      kept+=p.color.subarray(0,high).reduce((c,v)=>c+(v>>>24>0),0);
    }
    assert.ok(kept>500,seed+' '+kept);
  }
});

test('the blade throws it from where it goes into the floor',()=>{
  const A=swing({cx:3,cy:-22,R:37,sy:.88,rot:.32,a0:-2.45,dir:1});
  let u=0;
  while(onSwing(A,A.R,u)[1]<-.5&&u<4)u+=.005;
  assert.match(readFileSync(new URL('../upstream/src/fx/melee/heavy-cleave.js',import.meta.url),'utf8'),/swing\(\{ cx: 3, cy: -22, R: 37, sy: 0\.88, rot: 0\.32, a0: -2\.45, dir: 1 \}\)/);
  const at=[.7,.72,.74,.76,.78,.8,.82,.84,.86,.88,.9,.92,.94,.96,.98,1].map(k=>onSwing(A,A.R*k,u)[0]),found=floorLooks[effects.cleave.source].at;
  assert.ok(found>=Math.min(...at)&&found<=Math.max(...at),found+' '+at);
});

// The means of the frames in which there is most to see, original and new.
function measured(name){
  const {hit,length,seeds}=effects[name],was={},is={},add=(key,pair)=>{(was[key]??=[]).push(pair[0]);(is[key]??=[]).push(pair[1]);};
  for(const seed of seeds){
    const drawings=forms.map(form=>impactDrawing(name,'smoke',seed,form));
    for(let n=hit+(length<30?3:6);n<=Math.min(hit+30,length-4);n+=3){
      const drawn=drawings.map(d=>copy(d.read(n)));
      if(n%2||length<30)add('round',drawn.map(f=>round(f,20,4)));
      add('mass',drawn.map(mass));
      add('mirror',drawn.map((f,i)=>mirrored(drawings[i],f)));
      if(!effects[name].air){
        const stands=drawn.map((f,i)=>contact(drawings[i],f));
        add('share',stands.map(c=>c.share));
        add('gap',stands.map(c=>c.gap??0));
      }
    }
  }
  return [was,is].map(all=>Object.fromEntries(Object.entries(all).map(([key,list])=>[key,mean(list)])));
}

test('fewer discs, and dust that lies on the floor',()=>{
  for(const name of floor){
    const [a,b]=measured(name),said=name+' '+JSON.stringify([a,b]);
    assert.ok(b.round<a.round*.75,said);
    assert.ok(b.share>80&&b.share>a.share+15&&b.gap<=a.gap*.25+.2,said);
    assert.ok(b.mass>a.mass*.8&&b.mass<a.mass*1.5,said);
  }
});

test('what a discharge leaves stays in the air, no lower than it was',()=>{
  for(const name of air){
    const [a,b]=measured(name),said=name+' '+JSON.stringify([a,b]);
    // The puffs of the chain are three to five cells wide and hardly change.
    assert.ok(b.round<a.round*(name==='chain'?1.05:.75),said);
    assert.ok(b.mass>a.mass*.75&&b.mass<a.mass*1.5,said);
    const down=[];
    for(let seed=1;seed<=30;seed++){
      const drawings=forms.map(form=>impactDrawing(name,'smoke',seed,form));
      for(let n=effects[name].hit;n<effects[name].length;n+=3){
        const [old,now]=drawings.map(d=>lowest(d,d.read(n)));
        if(now===null||old===null)continue;
        down.push(old-now);
        // The hit has no floor. The other two never come down to theirs.
        assert.ok(name==='zap'||now>=8,name+' '+seed+' F'+n+' '+now);
      }
    }
    assert.ok(down.length>100&&Math.max(...down)<=8&&Math.abs(mean(down))<3,name+' '+Math.max(...down)+' '+mean(down));
  }
  // None has a place on the floor, a foot or a wall in its numbers.
  for(const look of Object.values(airLooks))assert.deepEqual(Object.keys(look),['gather','tail','way','wind','rise','large']);
});

test('each effect keeps its own direction, height and colour',()=>{
  // Counted from the place that was hit: how far to the right on average, how high
  // on average, and the colour.
  const place=(name,n,form='candidate')=>{
    const found=effects[name].seeds.map(seed=>{
      const d=impactDrawing(name,'smoke',seed,form),f=d.read(n),sum=[0,0,0,0,0];
      let whole=0;
      f.color.forEach((v,i)=>{
        const a=v>>>24;
        if(a<30)return;
        whole+=a;
        [i%f.w+.5-d.x-d.at,d.y-Math.floor(i/f.w),v&255,v>>8&255,v>>16&255].forEach((k,j)=>{sum[j]+=a*k;});
      });
      return sum.map(v=>v/whole);
    });
    return [0,1,2,3,4].map(i=>mean(found.map(v=>v[i])));
  };
  const at={smite:27,cleave:24,charge:60,zap:12,chain:22,root:60,statue:78},seen=Object.fromEntries(Object.entries(at).map(([name,n])=>[name,place(name,n)])),said=JSON.stringify(seen);
  // The cut pushes forward, the beam from above to neither side.
  assert.ok(seen.cleave[0]>3&&Math.abs(seen.smite[0])<6&&Math.abs(seen.root[0])<6&&Math.abs(seen.statue[0])<6,said);
  // The powder of the statue comes down, the smoke of a discharge does not.
  const later=['statue','charge'].map(name=>place(name,at[name]+(name==='statue'?16:10)));
  assert.ok(later[0][1]<seen.statue[1]&&later[1][1]>=seen.charge[1]-1,said+JSON.stringify(later));
  for(const [name,n] of Object.entries(at)){
    const old=place(name,n,'original'),away=Math.max(...[2,3,4].map(i=>Math.abs(seen[name][i]-old[i])));
    assert.ok(away<30,name+' '+JSON.stringify([old,seen[name]]));
  }
  // Earth is brown, a discharge blue or violet.
  assert.ok(seen.root[2]>seen.root[4]+20&&['charge','zap','chain'].every(name=>seen[name][4]>seen[name][2]),said);
});

test('it goes when the original goes, without a jump',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,3)){
    const {hit,length}=effects[name],drawings=forms.map(form=>impactDrawing(name,'smoke',seed,form)),left=[[],[]];
    let old,peak=0;
    for(let n=hit;n<length;n++){
      const drawn=drawings.map(d=>copy(d.read(n)));
      drawn.forEach((f,i)=>left[i].push(mass(f)));
      const f=drawn[1],now=mass(f);
      peak=Math.max(peak,now);
      if(old&&n>hit+5){
        const change=f.color.reduce((sum,v,i)=>sum+Math.abs((v>>>24)-(old.color[i]>>>24)),0)/255,said=name+' '+seed+' F'+n+' '+change/now+' '+change/peak;
        // A wisp of a discharge is so small that one cell counts for much. The last
        // half thins out as the original does, so there it is counted by what goes.
        // The most is the earth of the roots at seed 53, where a bank goes on F68-70.
        if(now>peak/2)assert.ok(change<now*(effects[name].air?.75:.5),said);
        else assert.ok(change<peak*(effects[name].air?.3:.25),said);
      }
      old=f;
    }
    const [a,b]=left.map(list=>list.findLastIndex(v=>v>4));
    assert.ok(b<=a+1&&b>=a-9,name+' '+seed+' '+[a,b]);
    assert.ok(left[1].at(-1)<=left[0].at(-1)+.01);
  }
});

test('no seed leaves the frame, and the preview shows all of the default one',()=>{
  // Those that come closest to a border of the first thousand, and the highest there is.
  const far={smite:[915,862,836],cleave:[869,69,15],pillar:[362,975,762],charge:[318,534],zap:[598,281,2],chain:[334,443,243],root:[484,312,2],statue:[578,975,26]};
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
      let reach=[0,0,0,0];
      for(let n=0;n<player.frames;n++){
        const f=player.render(n);
        f.color.forEach((c,i)=>{
          const x=i%f.w,y=Math.floor(i/f.w);
          if(c>>>24)reach=[left-x,top-y,x+1-left-w,y+1-top-h].map((v,k)=>Math.max(v,n||i?reach[k]??-99:-99));
        });
      }
      assert.ok(reach.every(v=>v<=0),name+' '+timing+' '+reach);
    }
  }
});

test('open, save, go back and export, as a layer, a complete effect and all layers',()=>{
  for(const name of all)for(const kind of ['smoke','whole']){
    const {edition,first,kinds,whole}=effects[name],doc=impactDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    assert.equal(doc.seed,17);
    const layers=kind==='whole'&&!kinds.whole,used=kind==='whole'&&whole?whole.candidate:edition;
    assert.equal(doc.cues.length,layers?materialCatalog.filter(p=>p.source===effects[name].source).length:1);
    const at=doc.cues.findIndex(cue=>cue.options.edition),chosen=doc.cues.filter(cue=>cue.options.edition);
    assert.deepEqual(chosen.map(cue=>[cue.options.edition,cue.options.seed]),[[used,17]]);
    const back=structuredClone(doc);
    setEdition(back.cues[at].options,kind==='whole'&&whole?whole.original:undefined);
    assert.deepEqual(back.cues,impactDocument(name,kind,17,'original').cues);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets);
    for(let i=0;i<now.length;i++){
      const [p,q]=[now,old].map(list=>copy(renderProject(list[i].project,first/30,{compiled:compileProject(list[i].project),planesOnly:true}).frame));
      assert.equal(differ(p.color,q.color)>0,i===at,name+' '+kind+' '+i);
      if(i!==at)continue;
      const seen=impactDrawing(name,layers?'smoke':kind,17,'candidate').read(first);
      assert.equal(differ(p.color,seen.color),0,name+' '+kind);
      const [a,b]=[old,now].map(list=>buildAtlas(list[i].project));
      assert.deepEqual([a.width,a.height,b.stats.clippedFrames],[b.width,b.height,a.stats.clippedFrames]);
      assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k]));
    }
  }
});

test('the packaged text fits, holds the narrow core as confirmed, and refuses a changed original',()=>{
  for(const name of wholes){
    const {kinds,whole,edition}=effects[name],{source}=upstreamBundles.find(b=>b.id===kinds.whole),text=editionSource(kinds.whole,source,whole?.candidate??edition);
    assert.ok(text.length<LIMITS.sourceBytes*.8,name+' '+text.length);
    assert.throws(()=>editionSource(kinds.whole,source.replaceAll('"back")',"'back')").replaceAll('vapour(p, ps',"vapour( p, ps"),whole?.candidate??edition),/달라졌습니다/);
  }
  const {source}=upstreamBundles.find(b=>b.id===effects.pillar.kinds.whole),id=effects.pillar.kinds.whole;
  const [core,dust,both]=[SLIM,effects.pillar.edition,SLIM_DUST].map(edition=>editionSource(id,source,edition));
  // The two together are the text of the one with what the other adds.
  assert.equal(both.length-core.length,dust.length-source.length);
});

test('nothing in the drawing knows a seed, and the old one is as it was',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/role-smoke.js',import.meta.url),'utf8');
  assert.ok(!/\bseed\s*[=!<>]==?|\bseeds?\b.*\[|Math\.random|Date\./.test(text));
  assert.deepEqual([...Object.keys(floorLooks),...Object.keys(airLooks)].sort(),names.map(name=>effects[name].source).sort());
});
