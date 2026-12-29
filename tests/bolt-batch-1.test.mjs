// The bolts of five lightning effects, in drawings under review. No list offers them. A
// document that names one draws it, and the original, the confirmed smoke of the zap and of
// the charge, and the unconfirmed smoke of the thunderclap stay what they were. A bolt keeps
// to the path it struck first for as long as its discharge lasts. All of its light is the
// original's, and so is every other layer, the currents that are left over among them.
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
import {stroke} from '../upstream/src/fx/lightning/_lib.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionRoom,editionSource,editionStyle,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {boltCalls} from '../src/effects/material-parts/held-arcs.js';
import {createPart,materialFrame} from '../src/effects/material-parts/index.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {area,backs,bends,boltBundle,boltDrawing,edges,effects,forms,kept,layerId,pairDocument,pairs,picture,reach,strayed} from '../tools/bolt-batch-1/drawings.js';
import {boltDocument,boltFile} from '../tools/bolt-batch-1/review.js';
import {views} from '../tools/bolt-batch-1/views.js';
import {laterTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/bolt-batch-1-original.json',import.meta.url)));
const names=Object.keys(effects),five=names.filter(name=>!effects[name].beside),wisp=effects['zap-smoke'].whole;
const mine=[...five.map(name=>effects[name].edition),wisp.candidate];
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=v=>createHash('sha256').update(v).digest('hex').slice(0,24);
const differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0),within=({spans},n)=>spans.some(([from,to])=>n>=from&&n<=to);
const both=(name,kind,seed)=>forms.map(form=>boltDrawing(name,kind,seed,form));
function drawn(project,step){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n+=step){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}
// The layer as the original draws it, with something else to do whenever one of its passes opens.
function layer(name,seed,pass=()=>{}){
  const {source,layer:key}=effects[name],fx=createPart(source,key,{seed,stylePass:pass}),frame=materialFrame(source);
  let n=0;
  return at=>{
    for(;n<at;n++)fx.update(1/30);
    frame.color.fill(0);frame.light.fill(0);
    fx.draw(frame);
    return frame;
  };
}
const style=(name,seed)=>editionStyle(effects[name].source,[{id:layerId(name),edition:effects[name].edition}],{seed});

test('the originals, the smoke of three of them and the currents that are left over draw what they drew',()=>{
  for(const [id,expected] of Object.entries(before.cues))assert.equal(sha(JSON.stringify(createGuidedCue(id))),expected,id);
  for(const [name,expected] of Object.entries(before.prints)){
    const [id,seed,version]=name.split(' '),cue=createGuidedCue(id);
    cue.options.seed=Number(seed);
    if(version)setEdition(cue.options,version);
    assert.equal(drawn(createCatalogCueProject(cue,5),1),expected,name);
  }
  assert.equal(Object.keys(before.prints).filter(name=>/-crackle /.test(name)).length,15);
  assert.equal(Object.keys(before.documents).length,8);
  for(const [name,{saved,drawn:expected}] of Object.entries(before.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,3)),expected,name);
  }
  // Every packaged text there was, of all effects. Those of the bolts are the only new ones,
  // and the second drawing of the same bolts, which tests/bolt-batch-1-lit.test.mjs looks at.
  const known=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));
  assert.deepEqual(Object.fromEntries(known.filter(([name])=>Object.hasOwn(before.texts,name))),before.texts);
  assert.deepEqual(known.map(([name])=>name).filter(name=>!Object.hasOwn(before.texts,name)&&!/-lit(-|$)/.test(name)&&!laterTexts.includes(name)).sort(),
    ['zap-hit gripping-arc','zap-hit gripping-arc-contact-wisp','tesla-coil rooted-bolt','spark-arc climbing-arc'].map(id=>'pixelfx-lightning-'+id).sort());
});

test('no list offers one, each belongs to the bolt of its own effect, and no other effect takes it',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  assert.equal(new Set(mine).size,6);
  assert.ok(!ids.some(id=>editionsFor(id).some(e=>mine.includes(e.id))));
  for(const name of five){
    const {edition,title,kinds,source}=effects[name],whole=kinds.whole?[kinds.whole]:[];
    assert.deepEqual(ids.filter(id=>draftsFor(id).some(e=>e.id===edition)).sort(),[layerId(name),kinds.smoke,...whole].sort(),name);
    // Beside it only the third drawing of the charge is still under review.
    assert.deepEqual(draftsFor(layerId(name)).filter(e=>name!=='charge'||e.id!=='flung-bolts-burst').map(e=>[e.id,e.label]),[[edition,title+' · 검토 중']]);
    assert.equal(whole.length===0,!upstreamBundles.some(b=>b.source.includes('name: "'+source)||b.id==='pixelfx-lightning-'+source.split('/')[1]),name);
  }
  assert.deepEqual(ids.filter(id=>draftsFor(id).some(e=>e.id===wisp.candidate)),['pixelfx-lightning-zap-hit']);
  for(const id of ids)for(const e of draftsFor(id).filter(e=>mine.includes(e.id)))assert.ok(e.label.endsWith(' · 검토 중')&&e.hint&&!/선택판|추천/.test(e.hint),e.id);
  for(const name of five)for(const id of Object.values(effects[name].kinds)){
    assert.ok(!('edition' in createGuidedCue(id).options));
    assert.ok(!('edition' in newMaterialLayer(layerId(name))));
    // Every version of the others, and the smoke on the bolt.
    for(const version of [...mine,'contact-wisp','spent-haze','winding-haze','held-path']){
      if([...editionsFor(id),...draftsFor(id)].some(e=>e.id===version))continue;
      const doc=boltDocument(name,'smoke',17,'original');
      doc.cues[0]=createGuidedCue(id);
      doc.cues[0].options.edition=version;
      assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,id+' '+version);
    }
  }
  // The other layers of the same effect and the other effects of lightning.
  for(const id of materialCatalog.filter(p=>p.source.startsWith('lightning/')).map(partEffectId))for(const name of five)if(id!==effects[name].kinds.smoke){
    const doc=boltDocument(name,'smoke',17,'candidate');
    doc.cues[0]={...createGuidedCue(id),options:{...createGuidedCue(id).options,edition:effects[name].edition}};
    assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,id+' '+name);
  }
});

test('the comparison shows what the editor shows for the same work file, cell by cell',()=>{
  names.forEach((name,k)=>{for(const form of forms){
    const {seeds,length,shown}=effects[name],seed=seeds[(k%3)+(k%3?1:0)],{recipe,scenario}=compileGuidedDocument(boltDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=boltDrawing(name,'whole',seed,form);
    for(const n of [0,...shown.filter((_,i)=>i%2===0),length-5])for(const back of Object.keys(backs)){
      const seen=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]}),f=drawing.read(n);
      const [a,b]=[seen.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
      let differs=0;
      for(let v=0;v<seen.height;v++)for(let u=0;u<seen.width;u++){
        const i=u-x+drawing.x,j=v-y+drawing.y;
        differs+=a[v*seen.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);
      }
      assert.equal(differs,0,[name,form,seed,'F'+n,back].join(' '));
    }
  }});
});

test('only the bolt is taken over, and it asks for the same light, spot by spot in the same order',()=>{
  // The generated layers offer one line each. The only other offers are the one of the jet, the
  // ten of the small currents, which tests/bolt-batch-2.test.mjs looks at, the six of the ice,
  // which tests/ice-batch-1.test.mjs does, the one of tests/ice-batch-2.test.mjs, the five of
  // tests/water-batch-1.test.mjs, the seven of tests/wind-batch-1.test.mjs, the six of
  // tests/earth-batch-1.test.mjs, the nine of tests/magic-batch-1.test.mjs and the four of
  // tests/energy-batch-1.test.mjs.
  const text=readFileSync(new URL('../src/effects/material-parts/generated/expanded.js',import.meta.url),'utf8');
  assert.equal(text.match(/_offer\(p, "stroke", "bolt", _bolt, /g).length,5);
  assert.equal(text.match(/_offer\(p, "(crackle", "sparks|stroke-arc", "arcs|arc", "arcs)", /g).length,10);
  assert.equal(text.match(/_offer\(p, "(bits-draw", "chips|line", "panes|solid", "clumps)", /g).length,6);
  assert.equal(text.match(/_offer\(p, "line", "pieces", /g).length,1);
  assert.equal(text.match(/_offer\(p, "(body", "wave|billow", "foam|column", "surge|jet", "spring|pixels", "stream)", /g).length,5);
  assert.equal(text.match(/_offer\(p, "(solid", "dust|crown", "cloud|swirl", "eddy|streaks", "gusts)", /g).length,1+2+2+2);
  assert.equal(text.match(/_offer\(p, "(rock", "(stones|clods)|line", "cracks|draw-rock", "(rubble|slabs))", /g).length,2+2+2);
  assert.equal(text.match(/_offer\(p, "(ring-at", "strands|ring", "(orbits|pulse)|head", "bolt|pixels", "surge)", /g).length,1+2+4+1+1);
  assert.equal(text.match(/_offer\(p, "(solid", "fold|dome", "shell|paint", "disc|pixels", "veil)", /g).length,4);
  assert.equal(text.match(/_offer\(p, /g).length,6+10+6+1+5+7+6+9+4);
  assert.deepEqual(Object.keys(boltCalls),five.map(name=>effects[name].source));
  const words=['px','put','dot','blend','blendPx','glow','add','light','circle','ellipse','disc','each'];
  for(const name of five)for(const seed of effects[name].seeds.slice(0,4)){
    const own=style(name,seed),lists=[[],[],[]];
    // The original, the original's own bolt through the offer, and the new drawing.
    const read=lists.map((list,i)=>layer(name,seed,(view,pass,t)=>{
      if(pass!=='stroke')return;
      if(i===2)own(view,pass,t);
      const paint=i===1?(bolt,k,C,s,o)=>stroke(view,bolt,k,C,s,o):view.bolt;
      let taken=0;
      if(i)view.bolt=(...bolt)=>{
        // Nothing it is given is changed.
        const was=JSON.stringify(bolt);
        taken=1;paint(...bolt);taken=0;
        assert.equal(JSON.stringify(bolt),was);
      };
      for(const word of words){
        const draw=view[word];
        // What the bolt paints may differ, the light of it may not.
        view[word]=function(...args){
          if(!taken||word==='glow')list.push([taken?'bolt':'',word,...args.map(v=>typeof v==='function'?'function':v)]);
          return draw.apply(this,args);
        };
      }
    }));
    let spots=0,others=0;
    for(let n=0;n<effects[name].length;n++){
      for(const list of lists)list.length=0;
      const [a,b,c]=read.map(draw=>copy(draw(n))),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.color,b.color)+differ(a.light,b.light),0,said);
      assert.equal(differ(a.light,c.light),0,said);
      assert.deepEqual(lists[2],lists[1],said);
      const lights=lists[1].filter(([,word])=>word==='glow');
      assert.deepEqual(lights.map(l=>l.slice(1)),lists[0].filter(([,word])=>word==='glow').map(l=>l.slice(1)),said);
      spots+=lights.length;others+=lists[1].length-lights.length;
    }
    assert.ok(spots>100,[name,seed,spots,others].join(' '));
    // The coil has other arcs in the same layer. They are painted with the same words as before.
    assert.equal(others>1000,name==='coil',[name,seed,others].join(' '));
  }
});

test('only the bolt changes, only while it strikes: not the light, not another layer, not a frame before or after',()=>{
  for(const name of names)for(const seed of effects[name].seeds.slice(0,effects[name].layers||effects[name].beside?2:4)){
    const {length,spans}=effects[name],layers=both(name,'smoke',seed),whole=both(name,'whole',seed);
    let changed=0;
    for(let n=0;n<length;n+=effects[name].layers&&!within(effects[name],n)?4:1){
      const [a,b]=layers.map(d=>copy(d.read(n))),[p,q]=whole.map(d=>copy(d.read(n))),said=[name,seed,'F'+n].join(' ');
      assert.equal(differ(a.light,b.light)+differ(p.light,q.light),0,said);
      if(!within(effects[name],n)){
        assert.equal(differ(a.color,b.color)+differ(p.color,q.color),0,said);
        continue;
      }
      changed+=differ(a.color,b.color)>20;
      const lies=(d,f,x,y)=>{const u=x+d.x,v=y+d.y;return u>=0&&v>=0&&u<f.w&&v<f.h&&f.color[v*f.w+u]>>>24>0;};
      p.color.forEach((c,i)=>{
        if(c===q.color[i])return;
        const x=i%p.w-whole[0].x,y=Math.floor(i/p.w)-whole[0].y;
        if(!lies(layers[0],a,x,y)&&!lies(layers[1],b,x,y))assert.fail(said+' '+[x,y]);
      });
    }
    const all=spans.reduce((n,[from,to])=>n+to-from+1,0);
    assert.ok(changed>=all*.7,[name,seed,changed,all].join(' '));
  }
});

// Every offer of a bolt while a layer is drawn, with the layer as the new drawing leaves it.
function offers(name,seed,look){
  const own=style(name,seed),calls=[];
  const at=layer(name,seed,(view,pass,t)=>{
    if(pass!=='stroke')return;
    own(view,pass,t);
    const paint=view.bolt;
    view.bolt=(...bolt)=>{calls.push(bolt);paint(...bolt);};
  });
  for(let n=0;n<effects[name].length;n++){
    calls.length=0;
    const f=at(n);
    if(calls.length)look(n,f,calls);
  }
}
test('a bolt stays on both of its ends and hides none of the original\'s light',()=>{
  for(const name of five){
    const near=[],drift=[];
    for(const seed of effects[name].seeds)offers(name,seed,(n,f,calls)=>{
      const seen=(u,v,far)=>{
        const r=Math.ceil(far);
        for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
          const a=Math.floor(u)+i-f.ox,b=Math.floor(v)+j-f.oy;
          if(i*i+j*j<=far*far&&a>=0&&b>=0&&a<f.w&&b<f.h&&f.color[b*f.w+a]>>>24>=100)return true;
        }
        return false;
      };
      for(const [now,k,,,,,m] of calls){
        if(m<0||k<=.02)continue;
        const {pts}=now.paths[0];
        for(const [u,v] of [pts[0],pts.at(-1)])assert.ok(seen(u,v,3),[name,seed,'F'+n,u,v].join(' '));
        // Where the original's bolt goes there is current, as long as its light is strong.
        if(k>=.5||name==='spark')near.push(100*pts.filter(([u,v])=>seen(u,v,name==='spark'?3.5:5)).length/pts.length);
        else drift.push(100*pts.filter(([u,v])=>seen(u,v,5)).length/pts.length);
      }
    });
    assert.ok(Math.min(...near)===100,name+' '+Math.min(...near));
    if(drift.length)assert.ok(mean(drift)>40,name+' '+mean(drift));
  }
});

test('a bolt keeps its path, cools and lights up again, and does not stand still',()=>{
  // Shares of the bolt that lie where it was a frame ago, original and new, are those of the
  // record. A new bolt still has to look different on every frame.
  const least={zap:[25,34],coil:[25,28],charge:[5,8],thunder:[5,8],spark:[2,0]};
  for(const name of five){
    const share=[[],[]],bent=[[],[]],still=[],white=[[],[]];
    for(const seed of effects[name].seeds)for(const [from,to] of effects[name].spans){
      const two=both(name,'smoke',seed),last=[];
      for(let n=from;n<=to;n++)two.forEach((d,i)=>{
        const f=copy(d.read(n)),bright=picture(f,'bright'),own=area(f,40);
        if(own<30)return;
        if(last[i]){
          share[i].push(kept(f,last[i]));
          // The ends of this one move apart, so its bends are measured from the rods.
          if(name==='spark'){
            const [now,was]=[f,last[i]].map(bends);
            now.at.forEach((v,j)=>{if(v!==null&&was.at[j]!==null)bent[i].push(Math.abs(v-was.at[j])*now.wide);});
          }
          if(i)still.push(differ(f.color,last[i].color)/own);
        }
        let hot=0;
        f.color.forEach((v,j)=>{hot+=v>>>24>=40&&Math.min(bright[j*4],bright[j*4+1],bright[j*4+2])>=248;});
        white[i].push(100*hot/own);
        last[i]=f;
      });
    }
    const [a,b]=share.map(mean),[p,q]=white.map(mean),said=[name,a,b,'|',p,q,'|',Math.min(...still)].join(' ');
    assert.ok(b>a+least[name][0]&&b>least[name][1],said);
    if(name==='spark')assert.ok(mean(bent[1])<mean(bent[0])*.45,bent.map(mean).join(' '));
    // Less of it is lost in white on the bright background, and some of it still is white.
    assert.ok(q<p*.75&&q>5&&Math.max(...white[1])>q*1.5,said);
    assert.ok(Math.min(...still)>.02,said);
  }
});

test('the light is hardly ever away from what is drawn',()=>{
  // The path of the original's light jumps about, and the new bolt does not follow it. What
  // that costs is written down in the record, and may not grow.
  const most={zap:9,coil:6,charge:4,thunder:4,spark:1.5};
  for(const name of five){
    const away=[[],[]];
    for(const seed of effects[name].seeds)for(const [from,to] of effects[name].spans){
      const two=both(name,'smoke',seed);
      for(let n=from;n<=to;n++)two.forEach((d,i)=>away[i].push(strayed(d.read(n))));
    }
    const [a,b]=away.map(mean);
    assert.ok(b<most[name]&&b>=a,[name,a,b].join(' '));
  }
});

test('the arc between the rods ends on them at the height it had, and is struck anew in time',()=>{
  const lengths=new Set();
  for(const seed of [2,5,17,53,1,11,8,23]){
    let was=null,from=0;
    offers('spark',seed,(n,f,[[now,,,,,at,m,{seed:own,end}]])=>{
      assert.deepEqual([m,own,end],[n,seed,43]);
      // Its two ends move apart and up with the rods. So does an arc that was struck before.
      const [now0,now1]=[now.paths[0].pts[0],now.paths[0].pts.at(-1)];
      for(const k of [0,Math.max(0,n-5),n]){
        const {pts}=at(k).paths[0];
        for(const [a,b] of [[pts[0],now0],[pts.at(-1),now1]])assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1.5,[seed,n,k,a,b].join(' '));
      }
      // The strike is white, so there is more white on the frame of a new arc.
      const hot=f.color.reduce((c,v)=>c+(v>>>24>200&&Math.min(v&255,v>>>8&255,v>>>16&255)>=250),0);
      if(was!==null&&hot>was*1.8&&hot>20&&n-from>3){lengths.add(n-from);from=n;}
      was=hot;
    });
  }
  assert.ok([...lengths].every(n=>n>=4&&n<=12),[...lengths].join());
});

test('the complete effect is the exact sum of its layers in every state',()=>{
  for(const name of names.filter(name=>effects[name].kinds.whole))for(const seed of effects[name].seeds.slice(0,3)){
    const sums=forms.map(form=>createBundlePlayer(boltBundle(name,seed,form))),whole=both(name,'whole',seed);
    let checked=0;
    // After the arc between the rods has snapped the original draws two of its layers in
    // turns, so a few cells differ there. They are the same ones with the new arc.
    const apart=[[],[]];
    for(let n=0;n<effects[name].length;n+=within(effects[name],n)?1:4)forms.forEach((form,i)=>{
      const f=whole[i].read(n),b=sums[i].render(n);
      for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
        const u=x+b.ox+whole[i].x,v=y+b.oy+whole[i].y;
        if(u<0||v<0||u>=f.w||v>=f.h)continue;
        checked++;
        if(f.light[v*f.w+u]!==b.light[y*b.w+x])assert.fail([name,form,seed,'F'+n,x,y].join(' '));
        if(f.color[v*f.w+u]!==b.color[y*b.w+x])apart[i].push([n,x,y].join());
      }
    });
    assert.deepEqual(apart[1],apart[0],name+' '+seed);
    assert.ok(!apart[0].length||name==='spark'&&apart[0].length<40&&apart[0].every(at=>+at.split(',')[0]>effects.spark.last),[name,seed,apart[0].length].join(' '));
    assert.ok(checked>3e5,name+' '+checked);
  }
});

test('in a file of layers the bolt and the smoke are chosen and taken back by themselves',()=>{
  for(const name of names.filter(name=>effects[name].beside)){
    const {edition,beside:[other],source,kinds}=effects[name],smoke=source.replace('lightning/','extracted-')+'-'+other.layer;
    const pair=Object.fromEntries(Object.keys(pairs).map(form=>{
      const doc=pairDocument(name,17,form),again=parseGuidedDocument(serializeGuidedDocument(doc)),of=id=>again.cues.find(cue=>cue.effect===id).options.edition;
      assert.deepEqual(again,doc);
      assert.deepEqual([again.cues.length,of(kinds.smoke),of(smoke)],[2,['bolt','both'].includes(form)?edition:undefined,['beside','both'].includes(form)?other.edition:undefined],name+' '+form);
      return [form,again];
    }));
    const without=(doc,version)=>{
      const back=structuredClone(doc);
      for(const cue of back.cues)if(cue.options.edition===version)setEdition(cue.options,undefined);
      return back.cues;
    };
    assert.deepEqual(without(pair.both,edition),pair.beside.cues);
    assert.deepEqual(without(pair.both,other.edition),pair.bolt.cues);
    assert.deepEqual(without(pair.bolt,edition),pair.none.cues);
    assert.deepEqual(without(pair.beside,other.edition),pair.none.cues);
    // The smoke is the same picture whether the bolt beside it is new or not, and the other way round.
    const prints=doc=>compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,2));
    const [none,bolt,beside,together]=['none','bolt','beside','both'].map(form=>prints(pair[form]));
    assert.deepEqual([together[0],together[1]],[bolt[0],beside[1]]);
    assert.deepEqual([bolt[1],beside[0]],[none[1],none[0]]);
    assert.ok(bolt[0]!==none[0]&&beside[1]!==none[1]);
    // None of its files is called like another or like an original that it is not.
    const files=[...forms.map(form=>boltFile(name,'whole',17,form)),...Object.keys(pairs).map(form=>boltFile(name,'pair',17,form)),...forms.map(form=>boltFile(name,'smoke',17,form))];
    assert.equal(new Set(files).size,files.length,files.join());
    assert.ok(forms.every(form=>!files.includes(boltFile(name.split('-')[0],'whole',17,form))),files.join());
  }
  const titles=names.flatMap(name=>forms.map(form=>boltDocument(name,'whole',17,form).name));
  assert.equal(new Set(titles).size,titles.length,titles.join());
});

test('a frame is the same whatever was drawn before it, and a round later',()=>{
  for(const name of names)for(const kind of name.includes('-')?['whole']:['smoke','whole']){
    const {spans:[[from,to]],length,loop}=effects[name],d=boltDrawing(name,kind,17,'candidate'),at=[from+1,to-1,length-1,from+3],were=at.map(n=>copy(d.read(n)));
    for(const i of [3,0,2,1,3,1,0]){
      const f=d.read(at[i]);
      assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,[name,kind,'F'+at[i]].join(' '));
    }
    if(!loop||kind!=='smoke')continue;
    // The next round of an effect that repeats is this one again, and it starts without a seam.
    for(const seed of [17,53]){
      const [a,b]=[layer(name,seed,style(name,seed)),layer(name,seed,style(name,seed))];
      b(length);
      for(const n of [0,1,from+2,to,length-1]){
        const f=copy(a(n)),g=b(n+length);
        assert.equal(differ(f.color,g.color)+differ(f.light,g.light),0,[name,seed,'F'+n].join(' '));
      }
    }
  }
});

test('no seed is cut off, the preview shows all of it, and the window of the comparison too',()=>{
  for(const name of five){
    for(const seed of [...effects[name].seeds,2,9,21,37,999999]){
      const [a,b]=both(name,'smoke',seed);
      for(const [from,to] of effects[name].spans)for(let n=from;n<=to;n++){
        const p=copy(a.read(n)),q=b.read(n);
        // An original that reaches the edge of its frame may still do so. The new one adds nothing there.
        assert.ok(edges(q).every((v,k)=>v<=edges(p)[k])&&b.x===a.x&&b.y===a.y,[name,seed,'F'+n,edges(p),edges(q)].join(' '));
      }
    }
    for(const timing of ['active','original']){
      const [plain,player]=[undefined,effects[name].edition].map(version=>{
        const made=newMaterialLayer(layerId(name));
        setEdition(made,version);
        return createBundlePlayer({...newBundle(),timing,layers:[made]});
      }),[l,t,r,b]=editionRoom(layerId(name),effects[name].edition)??[0,0,0,0],{left,top,w,h}=player.view;
      assert.deepEqual(player.view,{left:plain.view.left-l,top:plain.view.top-t,w:plain.view.w+l+r,h:plain.view.h+t+b});
      for(let n=0;n<player.frames;n++){
        const f=player.render(n);
        f.color.forEach((c,i)=>{
          const x=i%f.w,y=Math.floor(i/f.w);
          if(c>>>24&&(x<left||y<top||x>=left+w||y>=top+h))assert.fail([name,timing,'F'+n,x,y].join(' '));
        });
      }
    }
  }
  assert.deepEqual(Object.keys(views).sort(),[...names].sort());
  for(const name of five){
    const {width,left,top,below,low}=views[name][1],close=views[name][4];
    for(const seed of effects[name].seeds)for(const kind of ['smoke','whole']){
      const window=[left,top,width-left,kind==='smoke'?Math.min(low,below):below],[a,b]=both(name,kind,seed);
      for(const n of effects[name].shown)for(const d of [a,b])assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,reach(d,d.read(n)),'|',window].join(' '));
    }
    assert.ok(close.width-close.left<=width-left&&close.top<=top&&close.below<=below,name);
  }
});

test('it is painted in the colours of the effect',()=>{
  const red=['#2a0608','#5c0f12','#a11d1a','#d63a24','#f2683a','#ff9a5c','#ffc894','#ffe9cf','#ffffff'];
  for(const name of five)for(const palette of [undefined,red]){
    const {kinds,shown}=effects[name],cue=createGuidedCue(kinds.smoke);
    cue.duration=effects[name].length/30;
    Object.assign(cue.options,{seed:17,timing:'original',edition:effects[name].edition,...palette?{palette}:{}});
    const project=createCatalogCueProject(cue,1),compiled=compileProject(project),odd=[0,0];
    for(const n of shown){
      const {color}=renderProject(project,n/30,{compiled,planesOnly:true}).frame;
      for(const v of color)if(v>>>24>200){odd[0]++;odd[1]+=(v&255)-(v>>>16&255)>(palette?-1:9);}
    }
    // Red is the lowest byte. The blue of the original is redder nowhere, and the red one everywhere.
    assert.ok(odd[0]>200&&(palette?odd[1]>=odd[0]*.98:odd[1]<=odd[0]*.02),[name,!!palette,odd].join(' '));
  }
});

test('open, save, go back and export, as a layer and as a complete effect',()=>{
  for(const name of names)for(const kind of name.includes('-')?['whole']:['smoke','whole']){
    const {whole,edition,kinds}=effects[name],doc=boltDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    const at=doc.cues.findIndex(cue=>[whole?.candidate,edition].includes(cue.options.edition)&&(kind==='smoke'||!kinds.whole?cue.effect===kinds.smoke:cue.effect===kinds.whole));
    assert.ok(at>=0&&doc.seed===17&&doc.cues.length===(kind==='whole'&&!kinds.whole?materialCatalog.filter(p=>p.source===effects[name].source).length:1),name+' '+kind);
    const back=structuredClone(doc);
    setEdition(back.cues[at].options,kind==='whole'?whole?.original:undefined);
    assert.deepEqual(back.cues,boltDocument(name,kind,17,'original').cues);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[at].project);
    assert.deepEqual([now.width,now.height,now.fps,now.duration,now.pivot,now.provenance?.renderOffset],[old.width,old.height,old.fps,old.duration,old.pivot,old.provenance?.renderOffset]);
    const [a,b]=[old,now].map(project=>buildAtlas(project));
    assert.deepEqual([b.width,b.height,b.stats.clippedFrames],[a.width,a.height,a.stats.clippedFrames]);
    assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k])&&a.width<=4096&&a.height<=4096,name+' '+[a.width,a.height]);
  }
});

test('the packaged text fits a composition and refuses a changed original',()=>{
  for(const name of names.filter(name=>effects[name].kinds.whole)){
    const {kinds,edition,whole,source}=effects[name],{source:text}=upstreamBundles.find(b=>b.id===kinds.whole),made=editionSource(kinds.whole,text,whole?.candidate??edition),[line]=boltCalls[source];
    // It is counted in bytes there.
    assert.ok(Buffer.byteLength(made)<=COMPOSITION_LIMITS.childSourceBytes,name+' '+Buffer.byteLength(made));
    assert.ok(!made.includes(line)&&made.split('heldArc(p, ').length===2,name);
    assert.throws(()=>editionSource(kinds.whole,text.replace(line,'void 0;'),edition),/달라졌습니다/);
  }
});

test('nothing in the drawing knows a certain seed or the number of a frame',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/held-arcs.js',import.meta.url),'utf8'),body=text.slice(text.indexOf('export function'),text.indexOf('export const boltCalls'));
  assert.ok(!/Math\.random|Date\.|\bframe\b/.test(body.replace(/\/\/.*/g,'')));
  // The seed only decides how long an arc between the rods is held.
  assert.deepEqual(body.replace(/\/\/.*/g,'').match(/[^;\n]*\bseed\b[^;\n]*/g).map(line=>line.trim()),[
    'const since=(n,seed,end)=>{',
    'const to=from+5+floor(rng(seed,71,i).next()*4)',
    'return (p,now,k,C,s,o,at,n,{free,burst,seed,end}={})=>{',
    'const from=end?since(n,seed,end):0,age=n-from,held=at(from),mine=now.paths[0].pts,moved=[],drawn=[]'
  ]);
});
