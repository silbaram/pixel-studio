// The burning fuel at the end of the flamethrower's jet, in a drawing under review. No list
// offers it. A document that names it draws it, and the original, the confirmed tongues, the
// confirmed smoke and both together stay what they were. The layer it is in also holds
// the drops that fall off the stream and what the nozzle spits out. Those stay the original's.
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
import {firePuff} from '../upstream/src/fx/fire/_lib.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionRoom,editionSource,editionStyle,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {createPart,materialFrame} from '../src/effects/material-parts/index.js';
import {createTipFire} from '../src/effects/material-parts/jet-tip.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {area,backs,edges,effects,forms,layerId,pairDocument,pairs,picture,reach,thin,fireBundle,fireDrawing} from '../tools/jet-tip/drawings.js';
import {fireDocument,fireFile} from '../tools/jet-tip/review.js';
import {views} from '../tools/jet-tip/views.js';
import {laterTexts} from './fire-drafts.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/jet-tip-original.json',import.meta.url)));
const names=Object.keys(effects),{source,edition,layer:key,kinds,length,seeds}=effects.tip,mine=[edition,...names.slice(1).map(name=>effects[name].whole.candidate)];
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
const both=(name,kind,seed)=>forms.map(form=>fireDrawing(name,kind,seed,form));
// The layer as the original draws it, with something else to do whenever one of its passes opens.
function layer(seed,pass=()=>{},options){
  const fx=createPart(source,key,{seed,...options,stylePass:pass}),frame=materialFrame(source);
  let n=0;
  return at=>{
    for(;n<at;n++)fx.update(1/30);
    frame.color.fill(0);frame.light.fill(0);
    fx.draw(frame);
    return frame;
  };
}
const style=seed=>editionStyle(source,[{id:layerId('tip'),edition}],{seed});

test('the original, the tongues, the smoke and both together draw what they drew',()=>{
  for(const [id,expected] of Object.entries(before.cues))assert.equal(sha(JSON.stringify(createGuidedCue(id))),expected,id);
  for(const [name,expected] of Object.entries(before.prints)){
    const [id,seed,version]=name.split(' '),cue=createGuidedCue(id);
    cue.options.seed=Number(seed);
    if(version)setEdition(cue.options,version);
    assert.equal(drawn(createCatalogCueProject(cue,5),1),expected,name);
  }
  assert.equal(Object.keys(before.documents).length,8);
  for(const [name,{saved,drawn:expected}] of Object.entries(before.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,name);
    assert.deepEqual(compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project,3)),expected,name);
  }
  // Every packaged text there was, of all effects. The four of the jet were the only new ones,
  // and what the bolts of tests/bolt-batch-1.test.mjs and bolt-batch-1-lit have come after them,
  // and the three of tests/bolt-batch-2.test.mjs, the one of tests/plasma-arcs.test.mjs, the four of
  // tests/ice-batch-1.test.mjs and the two of tests/ice-second.test.mjs after those.
  const known=upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,sha(editionSource(id,source,version))]));
  assert.deepEqual(Object.fromEntries(known.filter(([name])=>Object.hasOwn(before.texts,name))),before.texts);
  assert.deepEqual(known.map(([name])=>name).filter(name=>!Object.hasOwn(before.texts,name)&&!name.startsWith('pixelfx-lightning-')&&!laterTexts.includes(name)).sort(),mine.map(id=>kinds.whole+' '+id).sort());
});

test('no list offers it, it belongs to one layer, and each state of the effect has one with it',()=>{
  const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)])];
  assert.equal(new Set(mine).size,4);
  assert.ok(!ids.some(id=>editionsFor(id).some(e=>mine.includes(e.id))));
  assert.deepEqual(ids.filter(id=>draftsFor(id).some(e=>mine.includes(e.id))).sort(),[layerId('tip'),...Object.values(kinds)].sort());
  for(const id of [layerId('tip'),kinds.smoke])assert.deepEqual(draftsFor(id).map(e=>[e.id,e.label]),[[edition,effects.tip.title+' · 검토 중']],id);
  for(const e of draftsFor(kinds.whole).filter(e=>mine.includes(e.id)))assert.ok(e.label.endsWith(' · 검토 중')&&e.hint&&!/선택판|추천/.test(e.hint),e.id);
  for(const id of Object.values(kinds))assert.ok(!('edition' in createGuidedCue(id).options));
  assert.ok(!('edition' in newMaterialLayer(layerId('tip'))));
  // The other layers of the jet and the effects with the same puff refuse it.
  for(const id of [...materialCatalog.filter(p=>p.source===source).map(partEffectId),'extracted-fire-breath-fire-puff','pixelfx-fire-fire-breath'])if(id!==kinds.smoke){
    const doc=fireDocument('tip','smoke',17,'original');
    doc.cues[0]=createGuidedCue(id);
    doc.cues[0].options.edition=edition;
    assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,id);
  }
  for(const version of mine.slice(1)){
    const doc=fireDocument('tip','smoke',17,'original');
    doc.cues[0].options.edition=version;
    assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,version);
  }
  // Every state the complete effect had, the original included, stands on the left of one page.
  const had=[undefined,...[...editionsFor(kinds.whole),...draftsFor(kinds.whole)].map(e=>e.id).filter(e=>!mine.includes(e))];
  const [left,right]=forms.map(form=>names.map(name=>fireDocument(name,'whole',17,form).cues[0].options.edition));
  assert.deepEqual(left,had);
  assert.deepEqual(right,mine);
});

test('the comparison shows what the editor shows for the same work file, cell by cell',()=>{
  for(const [k,name] of names.entries())for(const form of forms){
    const seed=seeds[k%3],{recipe,scenario}=compileGuidedDocument(fireDocument(name,'whole',seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,drawing=fireDrawing(name,'whole',seed,form);
    for(let n=k;n<length;n+=9)for(const back of Object.keys(backs)){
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

test('only the puffs at the end are taken over: the drops and what the nozzle spits are asked for with the same words',()=>{
  // The generated layer offers one loop, and no other effect has such an offer. The bolts of
  // lightning offer a line each, the small currents of the second bundle one to three, the ice one
  // or two, the water one, the wind one or two, the earth one or two, the magic one to four and the energy
  // one, under names of their own.
  const text=readFileSync(new URL('../src/effects/material-parts/generated/expanded.js',import.meta.url),'utf8');
  assert.deepEqual(text.match(/_offer\([^)]*\)/g).filter(offer=>!/^_offer\(p, "(stroke", "bolt|crackle", "sparks|stroke-arc", "arcs|arc", "arcs|bits-draw", "chips|line", "panes|line", "pieces|solid", "clumps|body", "wave|billow", "foam|column", "surge|jet", "spring|pixels", "stream|solid", "dust|crown", "cloud|swirl", "eddy|streaks", "gusts|rock", "stones|rock", "clods|line", "cracks|draw-rock", "rubble|draw-rock", "slabs|ring-at", "strands|ring", "orbits|head", "bolt|ring", "pulse|pixels", "surge|solid", "fold|dome", "shell|paint", "disc|pixels", "veil)", /.test(offer)),['_offer(p, "fire-puff", "tip", fire, H)']);
  const words=['px','put','dot','blend','blendPx','glow','add','light','circle','ellipse','disc','each'];
  let drops=0,spat=0;
  for(const seed of seeds){
    const own=style(seed),lists=[[],[],[]];
    // The original, the original's own puffs through the offer, and the new drawing.
    const read=lists.map((list,i)=>layer(seed,(view,pass,t)=>{
      if(pass!==key)return;
      if(i===2)own(view,pass,t);
      const tip=i===1?(fire,H)=>{for(const [u,x,y,q,k] of fire)firePuff(view,x,y,1-u,q.s*(.8+1.1*u)*k,q.f,H,.1);}:view.tip;
      let taken=0;
      if(tip)view.tip=(fire,H)=>{
        // Nothing it is given is changed, and it is asked once a frame.
        const was=JSON.stringify([fire,H]);
        taken=1;tip(fire,H);taken=0;
        assert.equal(JSON.stringify([fire,H]),was);
        list.push(['tip',fire.length]);
      };
      for(const name of words){
        const draw=view[name];
        view[name]=function(...args){
          if(!taken)list.push([name,...args.map(v=>typeof v==='function'?'function':v)]);
          return draw.apply(this,args);
        };
      }
    }));
    for(let n=0;n<length;n++){
      for(const list of lists)list.length=0;
      const [a,b,c]=read.map(draw=>copy(draw(n))),said=seed+' F'+n;
      assert.equal(differ(a.color,b.color)+differ(a.light,b.light),0,said);
      assert.equal(differ(a.light,c.light),0,said);
      assert.deepEqual(lists[2],lists[1],said);
      const [puffs,...rest]=lists[2];
      assert.ok(puffs[0]==='tip'&&puffs[1]>0&&rest.every(([name])=>name!=='tip'),said);
      drops+=rest.length;
      // What the nozzle spits out burns next to it. No drop falls off the stream there.
      spat+=rest.filter(([name,x])=>typeof x==='number'&&x<20).length;
    }
  }
  assert.ok(drops>5000&&spat>50,[drops,spat].join(' '));
});

test('only the end of the jet changes: not the light, not the other layers',()=>{
  for(const seed of seeds){
    const layers=both('tip','smoke',seed),pictures=names.map(name=>both(name,'whole',seed));
    let changed=0;
    for(let n=0;n<length;n+=seed===seeds[0]?1:3){
      const [a,b]=layers.map(d=>copy(d.read(n))),said=seed+' F'+n;
      assert.equal(differ(a.light,b.light),0,said);
      changed+=differ(a.color,b.color)>60;
      // Nothing of it near the nozzle or over the first half of the stream.
      a.color.forEach((c,i)=>{if(c!==b.color[i])assert.ok(i%a.w-layers[0].x>70,said+' '+(i%a.w-layers[0].x));});
      const lies=(d,f,x,y)=>{const u=x+d.x,v=y+d.y;return u>=0&&v>=0&&u<f.w&&v<f.h&&f.color[v*f.w+u]>>>24>0;};
      for(const two of pictures){
        const [p,q]=two.map(d=>copy(d.read(n)));
        assert.equal(differ(p.light,q.light),0,said);
        p.color.forEach((c,i)=>{
          if(c===q.color[i])return;
          const x=i%p.w-two[0].x,y=Math.floor(i/p.w)-two[0].y;
          if(!lies(layers[0],a,x,y)&&!lies(layers[1],b,x,y))assert.fail(said+' '+[x,y]);
        });
      }
    }
    assert.ok(changed>=(seed===seeds[0]?length:16),seed+' '+changed);
  }
});

test('the complete effect is the exact sum of its layers in all eight states',()=>{
  for(const name of names)for(const seed of seeds.slice(0,3)){
    const sums=forms.map(form=>createBundlePlayer(fireBundle(name,seed,form))),whole=both(name,'whole',seed);
    let checked=0;
    for(let n=name.length%3;n<length;n+=3)forms.forEach((form,i)=>{
      const f=whole[i].read(n),b=sums[i].render(n);
      for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
        const u=x+b.ox+whole[i].x,v=y+b.oy+whole[i].y;
        if(u<0||v<0||u>=f.w||v>=f.h)continue;
        checked++;
        if(f.color[v*f.w+u]!==b.color[y*b.w+x]||f.light[v*f.w+u]!==b.light[y*b.w+x])assert.fail([name,form,seed,'F'+n,x,y].join(' '));
      }
    });
    assert.ok(checked>5e5,name+' '+checked);
  }
});

// The six layers of the effect as the editor puts them together.
const layered=doc=>{
  const {recipe,scenario}=compileGuidedDocument(doc),show=prepareRecipePreview(recipe),{x,y}=scenario.events[0].event;
  return {x,y,read:n=>copy(show(scenario.id,n/30,{...recipe.preview,planesOnly:true,includeFrame:true}).frame)};
};
test('in the file of six layers each version is chosen and taken back by itself',()=>{
  const id=k=>'extracted-flamethrower-'+k;
  for(const name of names){
    const {beside:others=[],whole}=effects[name],shown=Object.keys(pairs).filter(form=>others.length||form==='none'||form==='fire');
    const pair=Object.fromEntries(shown.map(form=>{
      const doc=pairDocument(name,17,form),again=parseGuidedDocument(serializeGuidedDocument(doc)),of=k=>again.cues.find(cue=>cue.effect===id(k)).options.edition;
      assert.deepEqual(again,doc);
      assert.equal(of(key),form==='fire'||form==='both'?edition:undefined,name+' '+form);
      for(const o of others)assert.equal(of(o.layer),form==='beside'||form==='both'?o.edition:undefined,name+' '+form);
      assert.deepEqual([again.cues.length,again.cues.filter(cue=>'edition' in cue.options).length],[6,{none:0,fire:1,beside:others.length,both:others.length+1}[form]]);
      return [form,again];
    }));
    const without=(doc,...versions)=>{
      const back=structuredClone(doc);
      for(const cue of back.cues)if(versions.includes(cue.options.edition))setEdition(cue.options,undefined);
      return back.cues;
    };
    assert.deepEqual(without(pair.fire,edition),pair.none.cues);
    if(others.length){
      assert.deepEqual(without(pair.both,edition),pair.beside.cues);
      assert.deepEqual(without(pair.both,...others.map(o=>o.edition)),pair.fire.cues);
      for(const o of others)assert.equal(without(pair.both,o.edition).filter(cue=>'edition' in cue.options).length,others.length);
    }
    // The light is that of the complete effect. The colours are not in every cell, because
    // each layer is laid over the ones before it as a whole, while the original draws the
    // tongues, the drops and the sparks in turns. That was so before.
    const one=others.length?['beside','both']:['none','fire'],[old,now]=one.map(form=>layered(pair[form])),wholes=both(name,'whole',17);
    let most=[0,0];
    for(let n=2;n<length;n+=5){
      const frames=[old,now].map(d=>d.read(n));
      assert.equal(differ(frames[0].light,frames[1].light),0,name+' F'+n);
      frames.forEach((f,i)=>{
        const w=wholes[i].read(n),d=[old,now][i];
        let cells=0;
        for(let v=0;v<f.h;v++)for(let u=0;u<f.w;u++){
          const x=u-d.x+wholes[i].x,y=v-d.y+wholes[i].y,inside=x>=0&&y>=0&&x<w.w&&y<w.h;
          const [c,l]=inside?[w.color[y*w.w+x],w.light[y*w.w+x]]:[0,0];
          if((f.light[v*f.w+u]&0xffffff)!==(l&0xffffff))assert.fail([name,one[i],'F'+n,u,v].join(' '));
          cells+=c!==f.color[v*f.w+u]&&!(c>>>24===0&&f.color[v*f.w+u]>>>24===0);
        }
        most[i]=Math.max(most[i],cells);
      });
    }
    assert.ok(most[0]>0&&most[1]<most[0],name+' '+most);
    // None of its files is called like another or like an original that it is not.
    const files=[...forms.map(form=>fireFile(name,'whole',17,form)),...shown.map(form=>fireFile(name,'pair',17,form)),...forms.map(form=>fireFile(name,'smoke',17,form))];
    assert.equal(new Set(files).size,files.length,files.join());
    if(whole)assert.ok(forms.every(form=>!files.includes(fireFile('tip','whole',17,form))),files.join());
  }
  // The layer by itself is called the same on every page. All others have a title of their own.
  const titles=names.flatMap(name=>forms.map(form=>fireDocument(name,'whole',17,form).name));
  assert.equal(new Set(titles).size,8,titles.join());
  assert.equal(new Set(names.map(name=>fireDocument(name,'smoke',17,'candidate').name)).size,1);
});

// The pieces a drawing falls into: how large a share the largest has, how many there are,
// and how many times longer than wide they are, a large one counting for more.
function pieces({w,h,color},limit=100){
  const seen=new Uint8Array(w*h),found=[];
  color.forEach((c,first)=>{
    if(seen[first]||c>>>24<limit)return;
    const cells=[first];
    seen[first]=1;
    for(const i of cells)for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){
      const x=i%w+u,y=Math.floor(i/w)+v,k=y*w+x;
      if(x<0||y<0||x>=w||y>=h||seen[k]||color[k]>>>24<limit)continue;
      seen[k]=1;cells.push(k);
    }
    if(cells.length<8)return;
    const [mx,my]=[mean(cells.map(i=>i%w)),mean(cells.map(i=>Math.floor(i/w)))];
    let xx=0,yy=0,xy=0;
    for(const i of cells){const x=i%w-mx,y=Math.floor(i/w)-my;xx+=x*x;yy+=y*y;xy+=x*y;}
    const d=Math.hypot(xx-yy,2*xy);
    found.push([cells.length,Math.min(6,Math.sqrt((xx+yy+d)/(xx+yy-d+1e-6)))]);
  });
  const all=found.reduce((n,[k])=>n+k,0);
  return all?[100*Math.max(...found.map(([k])=>k))/all,found.reduce((n,[k,l])=>n+k*l,0)/all]:null;
}
test('about as much fire in the same place, in one piece that thins out',()=>{
  const much=[[],[]],one=[[],[]],ends=[[],[]],off=[];
  for(const seed of seeds){
    const two=both('tip','smoke',seed);
    for(let n=0;n<length;n+=2){
      const at=two.map((d,i)=>{
        const f=copy(d.read(n));
        // The end of the jet only.
        f.color.forEach((c,j)=>{if(j%f.w-d.x<86)f.color[j]=0;});
        let x=0,y=0,k=0;
        f.color.forEach((c,j)=>{if(c>>>24>=40){x+=j%f.w;y+=Math.floor(j/f.w);k++;}});
        const found=pieces(f);
        much[i].push(area(f));ends[i].push(thin(f));
        if(found)one[i].push(found[0]);
        return k>60?[x/k,y/k]:null;
      });
      if(at[0]&&at[1])off.push([0,1].map(i=>at[1][i]-at[0][i]));
    }
  }
  const [p,q]=much.map(mean),[r,s]=one.map(mean),[t,u]=ends.map(mean),[dx,dy]=[0,1].map(i=>mean(off.map(v=>v[i]))),said=[p,q,r,s,t,u,dx,dy].map(v=>v.toFixed(1)).join(' ');
  assert.ok(q>p*.9&&q<p*1.25&&s>r+6&&u>t+3&&Math.abs(dx)<3&&Math.abs(dy)<4,said);
});

test('it takes the colours and the reach of the effect',()=>{
  const blue=['#101a4a','#17308a','#1f51c9','#2d74f2','#3f98ff','#5cbcff','#8adcff','#bdf0ff','#ffffff'];
  const make=(options,version)=>{
    const cue=createGuidedCue(kinds.whole);
    Object.assign(cue.options,{seed:17},options);
    if(version)setEdition(cue.options,version);
    const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
    return n=>copy(renderProject(project,n/30,{compiled,planesOnly:true}).frame);
  };
  // What is new in it, and where that is.
  const fresh=(options,frames)=>{
    const two=[make(options),make(options,edition)],colours=[],far=[1e9,1e9,-1e9];
    for(const n of frames){
      const [a,b]=two.map(read=>read(n));
      assert.equal(differ(a.light,b.light),0);
      b.color.forEach((c,i)=>{
        if(c===a.color[i]||c>>>24<200)return;
        colours.push(c);
        const x=i%b.w-b.w/2,y=Math.floor(i/b.w)-b.h/2;
        far[0]=Math.min(far[0],x);far[1]=Math.min(far[1],y);far[2]=Math.max(far[2],x);
      });
    }
    return {colours,far};
  };
  const warm=fresh({},[4,20,40]).colours,cold=fresh({palette:blue},[4,20,40]).colours,odd=(list,wrong)=>list.filter(wrong).length/list.length;
  assert.ok(warm.length>300&&cold.length>300);
  assert.ok(odd(warm,c=>(c&255)<(c>>16&255)-8)<.02&&odd(cold,c=>(c>>16&255)<(c&255)-8)<.02);
  const [near,wide]=[92,132].map(reach=>fresh({reach},[4,20,40]).far[2]);
  assert.ok(wide-near>30&&wide-near<50,[near,wide].join());
});

test('nothing jumps, and it goes round without a seam',()=>{
  for(const seed of seeds){
    const [old,now]=both('tip','smoke',seed).map(d=>{
      const list=Array.from({length},(_,n)=>copy(d.read(n)));
      return list.map((f,n)=>differ(f.color,list.at(n-1).color));
    });
    // The first is the step from the last frame to the first. The fire is as busy there as at
    // its busiest inside, so with three of forty seeds that step is up to a tenth above the
    // largest inside. With the original it is larger in every seed.
    assert.ok(now[0]<Math.max(...now.slice(1))*1.1&&now[0]<old[0]*.9&&old[0]<Math.max(...old.slice(1)),[seed,now[0],Math.max(...now.slice(1)),'|',old[0],Math.max(...old.slice(1))].join(' '));
    assert.ok(mean(now)<mean(old)*.75&&Math.max(...now)<Math.max(...old),[seed,mean(now),mean(old)].join(' '));
    // One round later it is the same frame.
    const [a,b]=[layer(seed,style(seed)),layer(seed,style(seed))];
    for(const n of [0,7,20,31]){
      const f=copy(a(n)),g=b(n+length);
      assert.ok(area(f)>100&&differ(f.color,g.color)<=area(f)*.01,[seed,'F'+n,area(f),differ(f.color,g.color)].join(' '));
    }
  }
});

test('a frame is the same whatever was drawn before it',()=>{
  for(const name of names)for(const kind of ['smoke','whole','file']){
    const d=fireDrawing(name,kind,17,'candidate'),at=[0,24,47],were=at.map(n=>copy(d.read(n)));
    for(const i of [2,0,1,0,2]){
      const f=d.read(at[i]);
      assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,name+' '+kind+' F'+at[i]);
    }
  }
});

test('no seed is cut off, the preview shows all of it, and the window of the comparison too',()=>{
  for(const seed of [...before.far,999999]){
    const [a,b]=both('tip','smoke',seed);
    for(let n=0;n<length;n++){
      // A drop of the original can fly to the edge of the layer. The end of the jet is far from it.
      const p=copy(a.read(n)),q=b.read(n);
      assert.deepEqual([edges(q),b.x,b.y],[edges(p),a.x,a.y],seed+' F'+n);
      q.color.forEach((c,i)=>{
        const x=i%q.w,y=Math.floor(i/q.w);
        if(c!==p.color[i]&&Math.min(x,y,q.w-1-x,q.h-1-y)<16)assert.fail([seed,'F'+n,x,y].join(' '));
      });
    }
  }
  for(const timing of ['active','original']){
    const [plain,player]=[undefined,edition].map(version=>{
      const layer=newMaterialLayer(layerId('tip'));
      setEdition(layer,version);
      return createBundlePlayer({...newBundle(),timing,layers:[layer]});
    }),[l,t,r,b]=editionRoom(layerId('tip'),edition)??[0,0,0,0],{left,top,w,h}=player.view;
    assert.deepEqual(player.view,{left:plain.view.left-l,top:plain.view.top-t,w:plain.view.w+l+r,h:plain.view.h+t+b});
    for(let n=0;n<player.frames;n++){
      const f=player.render(n);
      f.color.forEach((c,i)=>{
        const x=i%f.w,y=Math.floor(i/f.w);
        if(c>>>24&&(x<left||y<top||x>=left+w||y>=top+h))assert.fail([timing,'F'+n,x,y].join(' '));
      });
    }
  }
  assert.deepEqual(Object.keys(views),names);
  for(const name of names){
    const {width,left,top,below,low}=views[name][1],close=views[name][4];
    for(const [seed,n] of before.borders)for(const kind of name==='tip'?['smoke','whole']:['whole']){
      const window=[left,top,width-left,kind==='smoke'?Math.min(low,below):below];
      for(const d of both(name,kind,seed))assert.ok(reach(d,d.read(n)).every((v,k)=>v<=window[k]),[name,seed,'F'+n,kind,reach(d,d.read(n)),'|',window].join(' '));
    }
    assert.ok(close.width-close.left<=width-left&&close.top<=top&&close.below<=below,name);
  }
});

test('open, save, go back and export, as a layer and as a complete effect',()=>{
  for(const name of names)for(const kind of name==='tip'?['smoke','whole']:['whole']){
    const {whole}=effects[name],id=kind==='whole'&&whole?whole.candidate:edition,doc=fireDocument(name,kind,17,'candidate'),again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,doc);
    assert.deepEqual([doc.seed,doc.cues.length,doc.cues[0].options.edition],[17,1,id]);
    const back=structuredClone(doc);
    setEdition(back.cues[0].options,kind==='whole'?whole?.original:undefined);
    assert.deepEqual(back.cues,fireDocument(name,kind,17,'original').cues);
    const [now,old]=[again,back].map(d=>compileGuidedDocument(d).recipe.assets[0].project);
    assert.deepEqual([now.width,now.height,now.fps,now.duration,now.pivot,now.provenance?.renderOffset],[old.width,old.height,old.fps,old.duration,old.pivot,old.provenance?.renderOffset]);
    const [a,b]=[old,now].map(project=>buildAtlas(project));
    assert.deepEqual([b.width,b.height,b.stats.clippedFrames],[a.width,a.height,a.stats.clippedFrames]);
    assert.ok(a.rgba.some((v,k)=>v!==b.rgba[k])&&a.width<=4096&&a.height<=4096);
  }
});

test('the packaged text fits a composition and refuses a changed original',()=>{
  const {source:text}=upstreamBundles.find(b=>b.id===kinds.whole),loop='for (const [u, x, y, q, k] of fire) firePuff(';
  for(const id of mine){
    const made=editionSource(kinds.whole,text,id);
    // It is counted in bytes there.
    assert.ok(Buffer.byteLength(made)<=COMPOSITION_LIMITS.childSourceBytes,id+' '+Buffer.byteLength(made));
    // The loop at the end is replaced, and the two other calls of the same helper stay.
    assert.ok(!made.includes(loop)&&made.split('firePuff(p,').length===text.split('firePuff(p,').length-1,id);
    assert.throws(()=>editionSource(kinds.whole,text.replace(loop,'void 0;'),id),/달라졌습니다/);
  }
});

test('what a puff becomes hangs on that puff alone, so no seed and no frame is an exception',()=>{
  const seen={puffs:0,most:0};
  for(const seed of seeds){
    const shapes=new Map();
    const at=layer(seed,(view,pass)=>{if(pass===key)view.tip=(fire,H)=>{
      const says=fire=>{
        const lights=[],lists=[];
        createTipFire((p,list,colours,options)=>lists.push([list,options]))({glow:(...light)=>lights.push(light)},fire,H);
        return {lights,lists};
      };
      const all=says(fire),alone=fire.map(puff=>says([puff]));
      assert.deepEqual(all.lights,alone.flatMap(o=>o.lights));
      all.lists.forEach(([list,options],i)=>{
        assert.deepEqual(list,alone.flatMap(o=>o.lists[i][0]));
        assert.ok(alone.every(o=>JSON.stringify(o.lists[i][1])===JSON.stringify(options)));
      });
      assert.equal(all.lists.flatMap(([list])=>list).length,fire.length*2);
      // The make of a puff picks the ragged edge of its two pieces, for as long as it burns.
      fire.forEach(([,,,q],i)=>{
        const edge=JSON.stringify(alone[i].lists.flatMap(([list])=>list.map(piece=>piece.key))),name=JSON.stringify(q);
        assert.equal(edge,shapes.get(name)??edge,seed+' '+name);
        shapes.set(name,edge);
      });
      seen.puffs+=fire.length;seen.most=Math.max(seen.most,fire.length);
    };});
    for(let n=0;n<length;n++)at(n);
  }
  assert.ok(seen.puffs>5000&&seen.most>20,JSON.stringify(seen));
});

test('nothing in the drawing knows a seed or the number of a frame',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/jet-tip.js',import.meta.url),'utf8');
  assert.ok(!/\bseeds?\b|\bframe\b|Math\.random|Date\./.test(text));
});
