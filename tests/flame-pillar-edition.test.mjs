import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,
  parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject,validateProject} from '../src/core/runtime.js';
import {composeProjects} from '../src/core/composition.js';
import {buildAtlas} from '../src/core/export.js';
import {createEasyDocument} from '../studio/easy/easy-model.js';
import {placeMaterialBundle} from '../studio/easy/library-model.js';
import {materialGroups} from '../studio/advanced/material-groups.js';
import {loadShelf,saveBundle,saveDraft} from '../studio/materials/storage.js';
import {createBundlePlayer,newBundle,newMaterialLayer,normalizeBundle} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {materialSources} from '../src/effects/material-parts/index.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {coreCells,editionSource,editionsFor,pillarStep,setEdition} from '../src/effects/material-parts/editions.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {backs,effects,glare,grain,length,palette,pillarCue,pillarDrawing,seeds,shown,source,stands} from '../tools/flame-pillar/drawings.js';

const edition='slim-core',id=source+'#column',rock=source+'#rock',kinds=Object.keys(effects);
// The eruption keeps its two white-hot frames.
const narrows=19,settled=24;
const original=JSON.parse(readFileSync(new URL('fixtures/flame-pillar-original.json',import.meta.url)));
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const parts=materialSources.find(s=>s.id===source).parts.map(p=>source+'#'+p.key);
// A failed deepEqual spends minutes on the difference between two whole frames.
const same=(a,b)=>!Buffer.compare(bytes(a),bytes(b));
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;
const both=(kind,seed)=>[undefined,edition].map(e=>pillarDrawing(kind,seed,e));
// White first, as the effect counts them.
const colours=[...palette].reverse().map(hex=>parseInt(hex.slice(5)+hex.slice(3,5)+hex.slice(1,3),16));
const step=c=>colours.indexOf(c&0xffffff);
function print(frames){
  const all=createHash('sha256');
  for(const f of frames)all.update(bytes(f.color)).update(bytes(f.light));
  return all.digest('hex');
}
const every=(count,read)=>(function*(){for(let n=0;n<count;n++)yield read(n);})();
function digests(document){
  return compileGuidedDocument(document).recipe.assets.map(({project})=>{
    const compiled=compileProject(project);
    return print(every(Math.round(project.duration*30),n=>renderProject(project,n/30,{compiled,planesOnly:true}).frame));
  });
}
const bundleOf=(ids,change={})=>({...newBundle(),timing:'original',layers:ids.map(part=>({...newMaterialLayer(part),...change[part]}))});
function storage(){
  const map=new Map();
  return {get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,
    setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}

test('drawings, a saved document and a saved bundle from before this version look the same',()=>{
  for(const [name,{all}] of Object.entries(original.drawings)){
    const [kind,seed]=name.split('/');
    assert.equal(print(every(length,pillarDrawing(kind,Number(seed)).read)),all,name);
  }
  const {saved,digests:before}=original.document,document=parseGuidedDocument(JSON.stringify(saved));
  assert.deepEqual(document,saved);
  assert.deepEqual(JSON.parse(serializeGuidedDocument(document)),saved);
  assert.deepEqual(digests(document),before);
  const bundle=normalizeBundle(original.bundle.saved),player=createBundlePlayer(bundle);
  assert.deepEqual(bundle.layers,original.bundle.saved.layers);
  assert.equal(print(every(player.frames,player.render)),original.bundle.digest);
});

test('nothing chooses the slim core by itself',()=>{
  assert.ok(!Object.hasOwn(newMaterialLayer(id),'edition'));
  for(const kind of kinds)assert.ok(!Object.hasOwn(createGuidedCue(effects[kind]).options,'edition'));
  const offers=e=>editionsFor(e).some(v=>v.id===edition);
  assert.deepEqual(materialCatalog.filter(p=>offers(p.id)).map(p=>p.id),[id]);
  const all=[...catalog.effects.map(e=>e.id),...materialCatalog.map(partEffectId)];
  assert.deepEqual(all.filter(offers).sort(),Object.values(effects).sort());
});

test('only white, cream and yellow cells of the column cool down, after the eruption',()=>{
  for(const seed of seeds){
    const [column,slim]=both('column',seed),[whole,slimWhole]=both('whole',seed);
    for(let n=0;n<length;n++){
      const [a,b,c,d]=[column,slim,whole,slimWhole].map(x=>x.read(n)),at=seed+' F'+n;
      assert.ok(same(b.light,a.light)&&same(d.light,c.light),'light '+at);
      assert.equal(same(b.color,a.color),n<narrows||n>stands.last,at);
      assert.equal(same(d.color,c.color),n<narrows||n>stands.last,'whole '+at);
      if(n<narrows||n>stands.last)continue;
      let changed=0,visible=0,behind=0;
      for(let i=0;i<a.color.length;i++){
        if(a.color[i]===b.color[i])continue;
        changed++;
        const [from,to]=[a,b].map(f=>step(f.color[i]));
        if(!(from>=0&&from<=2&&to>from&&to<=3&&to-from<=2&&a.color[i]>>>24===255&&b.color[i]>>>24===255))
          assert.fail([at,from,to].join(' '));
      }
      for(let i=0;i<c.color.length;i++){
        if(c.color[i]===d.color[i])continue;
        visible++;
        const j=(Math.floor(i/c.w)-whole.y+column.y)*a.w+i%c.w-whole.x+column.x;
        // What flies in front of the column stays. A few fading pieces let it through.
        if(a.color[j]===b.color[j])assert.fail('whole '+at+' '+i);
        behind+=c.color[i]!==a.color[j]||d.color[i]!==b.color[j];
      }
      assert.ok(visible<=changed&&visible>changed*.6,at+' '+visible+' of '+changed);
      assert.ok(behind<changed*.05,at+' '+behind+' of '+changed);
    }
  }
});

test('the layer computes the column exactly as the original draws it',()=>{
  for(const seed of [...seeds,0,71,120,999999]){
    const [before,after]=both('column',seed);
    for(let n=stands.first;n<=stands.last;n++){
      const a=before.read(n),b=after.read(n),cells=coreCells(seed,140,n);
      for(const [key,[from,to]] of cells){
        const [x,y]=key.split(',').map(Number),i=(before.y+y)*a.w+before.x+x;
        if(step(a.color[i])!==from||step(b.color[i])!==to)assert.fail([seed,'F'+n,key].join(' '));
      }
      assert.equal(a.color.reduce((sum,c,i)=>sum+(c!==b.color[i]),0),cells.size,seed+' F'+n);
    }
  }
});

test('the core narrows once, evenly from the centre, and the rest of the scale stays',()=>{
  const at=t=>Array.from({length:120},(_,i)=>pillarStep(i/100,t)),before=at(0);
  assert.deepEqual(at(.6),before);
  let last=before;
  for(let t=.6;t<2.5;t+=1/120){
    const now=at(t);
    now.forEach((s,i)=>{
      assert.ok(s>=last[i]&&(i===0||s>=now[i-1]),t+' '+i);
      if(before[i]>2)assert.equal(s,before[i]);
      else assert.ok(s<=3);
    });
    last=now;
  }
  assert.deepEqual(at(settled/30),last);
});

test('the white band is far narrower and more streaks can be told apart, with and without light',()=>{
  const all={white:[[],[]],pale:[[],[]],streaks:[[],[]],lit:[[],[]]};
  for(const seed of [...seeds,24,120])for(const n of [31,43,59]){
    const columns=both('column',seed),found=columns.map(c=>grain(c,n));
    const lit=both('whole',seed).map(w=>glare(w,columns[0],n,backs.bright));
    for(const key of ['white','pale','streaks'])found.forEach((f,v)=>all[key][v].push(f[key]));
    lit.forEach((v,i)=>all.lit[i].push(v));
    assert.ok(found[1].white<found[0].white*.8,'white '+seed+' F'+n);
    assert.ok(found[1].pale<found[0].pale*.8,'pale '+seed+' F'+n);
    assert.ok(lit[1]<lit[0]*.8,'lit '+seed+' F'+n);
    // It never goes out: some of the core is left at every height.
    assert.ok(found[1].white>1,'core '+seed+' F'+n);
  }
  const [white,pale,streaks,lit]=['white','pale','streaks','lit'].map(key=>all[key].map(mean));
  assert.ok(white[1]<white[0]*.55&&pale[1]<pale[0]*.55&&lit[1]<lit[0]*.55,JSON.stringify([white,pale,lit]));
  assert.ok(streaks[1]>streaks[0]+.4,JSON.stringify(streaks));
});

test('layer, material bundle and complete effect draw the same column, also with another palette',()=>{
  for(const options of [{},{seed:17},{seed:1234,palette:['#101040','#3060ff','#c0f0ff']}]){
    const player=createBundlePlayer({...newBundle(),timing:'original',options,layers:[{id,delay:0,hidden:false,edition}]});
    const drawings=kinds.map(kind=>{
      const cue=pillarCue(kind,5,edition);
      Object.assign(cue.options,structuredClone(options));
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project),{x,y}=pillarDrawing(kind,5);
      return {x,y,read:n=>renderProject(project,n/30,{compiled,planesOnly:true}).frame};
    });
    for(const n of [0,...shown,24,66,72,90]){
      const [a,w]=drawings.map(d=>d.read(n)),b=player.render(n);
      let covered=0,solid=0;
      for(let y=-160;y<8;y++)for(let x=-60;x<60;x++){
        const [i,k]=[[a,drawings[0]],[w,drawings[1]]].map(([f,d])=>(y+d.y)*f.w+x+d.x),j=(y-b.oy)*b.w+x-b.ox;
        if(a.color[i]!==b.color[j]||(a.light[i]&0xffffff)!==(b.light[j]&0xffffff))assert.fail([n,x,y].join(' '));
        if(a.color[i]>>>24){solid++;covered+=a.color[i]!==w.color[k];}
      }
      // The flash, rocks and flying flames hide the foot most on the first frames.
      if(n>=24&&n<=66)assert.ok(covered<solid*.3,'F'+n+' '+covered+' of '+solid);
    }
  }
});

test('a taller or lower complete column is narrowed the same way',()=>{
  const option=catalog.effects.find(e=>e.id===effects.whole).options.find(o=>o.key==='height');
  for(const height of [option.min,option.max])for(const seed of [5,53]){
    const [a,b]=[undefined,edition].map(e=>{
      const cue=pillarCue('whole',seed,e);
      cue.options.height=height;
      const project=createCatalogCueProject(cue,1);
      return {project,frame:renderProject(project,43/30,{planesOnly:true}).frame};
    });
    const cells=coreCells(seed,height,43),{width,height:tall}=a.project;
    let changed=0;
    a.frame.color.forEach((c,i)=>{
      if(c===b.frame.color[i])return;
      changed++;
      assert.ok(cells.has((i%width-width/2)+','+(Math.floor(i/width)-tall/2)),height+' '+i);
    });
    assert.ok(changed>cells.size*.6,height+' '+changed+' of '+cells.size);
    assert.ok(same(a.frame.light,b.frame.light));
  }
});

test('rocks and cracks keep their own repair next to a chosen column',()=>{
  const plain=createBundlePlayer(bundleOf(parts)),chosen=createBundlePlayer(bundleOf(parts,{[id]:{edition}}));
  assert.equal(newMaterialLayer(rock).quality.version,'enhanced-v2');
  for(let n=0;n<length;n++){
    const a=structuredClone(plain.render(n)),b=chosen.render(n);
    assert.ok(same(b.light,a.light),'F'+n);
    assert.equal(same(b.color,a.color),n<narrows||n>stands.last,'F'+n);
    if(same(b.color,a.color))continue;
    const cells=coreCells(5,140,n);
    a.color.forEach((c,i)=>{
      if(c!==b.color[i]&&!cells.has((i%a.w+a.ox)+','+(Math.floor(i/a.w)+a.oy)))assert.fail('F'+n+' '+i);
    });
  }
  // The repairs are visible at all, so the loop above would notice one missing.
  const bare=bundleOf(parts,{[id]:{edition}});
  for(const layer of bare.layers)delete layer.quality;
  const bared=createBundlePlayer(bare);
  for(const n of [60,129])assert.ok(!same(bared.render(n).color,chosen.render(n).color),'F'+n);
});

test('a trimmed layer repeats the slim core every time',()=>{
  const cue=pillarCue('column',5,edition),count=stands.last-stands.first+1;
  cue.options.timing='active';
  cue.duration=2*count/30;
  const project=createCatalogCueProject(cue,1),read=n=>renderProject(project,n/project.fps).frame;
  const whole=pillarDrawing('column',5,edition);
  for(const n of [0,2,7,26,55]){
    const [first,again,native]=[read(n),read(n+count),whole.read(n+stands.first)];
    assert.ok(same(again.color,first.color)&&same(again.light,first.light),'F'+n);
    assert.ok(same(native.color,first.color)&&same(native.light,first.light),'F'+n);
  }
});

test('the choice survives saving, reopening and handing over, and going back restores the original',()=>{
  const plain=bundleOf([rock,id]),bundle=structuredClone(plain);
  plain.name=bundle.name='기둥 버전 시험';
  setEdition(bundle.layers[1],edition);
  assert.deepEqual(normalizeBundle(JSON.parse(JSON.stringify(bundle))).layers,bundle.layers);
  const store=storage();
  saveBundle(store,bundle);saveDraft(store,bundle);
  const shelf=loadShelf(store);
  assert.equal(shelf.damaged,0);
  assert.deepEqual([shelf.items[0].bundle,shelf.draft].map(b=>b.layers[1].edition),[edition,edition]);

  const place=b=>placeMaterialBundle(createEasyDocument(),b,{type:'new'}).document;
  const doc=place(bundle),before=place(plain),chosen=d=>d.cues.find(c=>c.effect===effects.column);
  assert.equal(chosen(doc).options.edition,edition);
  assert.deepEqual(doc.cues.map(c=>c.options.quality),before.cues.map(c=>c.options.quality));
  const reopened=parseGuidedDocument(serializeGuidedDocument(doc));
  assert.deepEqual(reopened,doc);
  assert.notDeepEqual(digests(reopened),digests(before));
  setEdition(chosen(reopened).options);
  assert.deepEqual(reopened,before);
  assert.deepEqual(digests(reopened),digests(before));

  // The advanced editor receives it inside a composed project.
  const {inputs,options}=materialGroups(null,bundle,true),project=composeProjects(inputs,options);
  const settings=validateProject(JSON.parse(JSON.stringify(project))).composition.inputs.map(i=>i.project.params.settings);
  assert.deepEqual(settings.map(s=>s.edition).filter(Boolean),[edition]);
});

test('the complete effect keeps its choice, and each effect accepts only its own version',()=>{
  const before=structuredClone(original.document.saved),doc=structuredClone(before);
  setEdition(doc.cues[0].options,edition);
  const reopened=parseGuidedDocument(serializeGuidedDocument(doc));
  assert.deepEqual(reopened,doc);
  assert.equal(compileGuidedDocument(reopened).recipe.assets[0].project.provenance.edition,edition);
  setEdition(reopened.cues[0].options,'');
  assert.deepEqual(reopened,before);
  for(const value of ['original','held-path','narrow-glow','mixed-sizes','',null,true]){
    const bad=structuredClone(before);
    bad.cues[0].options.edition=value;
    assert.throws(()=>validateGuidedDocument(bad),/그림 버전/);
  }
  for(const other of ['pixelfx-ice-frost-nova','extracted-ball-lightning-stroke']){
    const next={...structuredClone(before),cues:[createGuidedCue(other,'other')]};
    next.cues[0].options.edition=edition;
    assert.throws(()=>validateGuidedDocument(next),/그림 버전/,other);
  }
  assert.throws(()=>normalizeBundle(bundleOf([rock],{[rock]:{edition}})),/그림 버전/);
});

test('the packaged original is changed where it picks a colour only, and a different original is refused',()=>{
  const {source:text}=upstreamBundles.find(b=>b.id===effects.whole);
  const changed=editionSource(effects.whole,text,edition),picks='let lvl = pillarStep(q, t);';
  assert.equal(changed.split(picks).length,2);
  const line=text.slice(text.indexOf('let lvl = q < 0.12'),text.indexOf('for (const s of strands)')).trimEnd();
  assert.equal(changed.replace('const pillarStep=('+pillarStep+');\n','').replace(picks,()=>line),text);
  assert.throws(()=>editionSource(effects.whole,text.replace('q < 0.42 ? 2','q < 0.4 ? 2'),edition),/원본 화염 기둥/);
  assert.throws(()=>editionSource(effects.whole,text,'narrow-glow'),/그림 버전/);
});

test('exported sheets hold exactly the frames of the chosen version',()=>{
  for(const kind of kinds){
    const {project}=pillarDrawing(kind,5,edition),{rgba,width,metadata,stats}=buildAtlas(project,{});
    assert.equal(metadata.frames.length,length);
    assert.equal(stats.clippedFrames,0);
    for(const n of shown){
      const {x,y,w,h}=metadata.frames[n].frame,drawn=renderProject(project,n/30).rgba;
      for(let row=0;row<h;row++){
        const from=((y+row)*width+x)*4;
        if(!same(rgba.subarray(from,from+w*4),drawn.subarray(row*w*4,(row+1)*w*4)))assert.fail(kind+' F'+n+' '+row);
      }
    }
  }
});
