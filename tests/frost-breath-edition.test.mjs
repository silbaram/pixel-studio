// The version of the frost breath for bright backgrounds, next to its original.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createCatalogCueProject,createGuidedCue,
  parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {createBundlePlayer,newBundle,newMaterialLayer,normalizeBundle} from '../src/effects/material-parts/bundle.js';
import {getMaterial,materialCatalog} from '../src/effects/material-parts/catalog.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {draftsFor,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {createFrostStrands} from '../src/effects/material-parts/frost-strands.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {changeMaterialVariant,placeMaterialBundle} from '../studio/easy/library-model.js';
import {switchBundleVariant} from '../studio/materials/variants.js';
import {reviewDocument} from '../tools/review-file.js';
import {breathCause,breathCue,breathDrawing,clarity,edition,kinds,layers,length,parts,seeds,shine,shown,source,strands} from '../tools/frost-breath/drawings.js';

const fixture=name=>JSON.parse(readFileSync(new URL('fixtures/frost-breath-'+name+'.json',import.meta.url)));
// Both were made before this version was drawn, and before it was listed.
const original=fixture('original'),approved=fixture('edition');
const changed=Object.values(layers).map(key=>source+'#'+key),whole=kinds.whole;
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),same=(a,b)=>!Buffer.compare(bytes(a),bytes(b));
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length,channels=[0,8,16];
const still=f=>({...f,color:f.color.slice(),light:f.light.slice()});
function print(count,read){
  const all=createHash('sha256');
  for(let n=0;n<count;n++){const f=read(n);all.update(bytes(f.color)).update(bytes(f.light));}
  return all.digest('hex');
}
const digests=document=>compileGuidedDocument(document).recipe.assets.map(({project})=>{
  const compiled=compileProject(project);
  return print(Math.round(project.duration*project.fps),n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame);
});

test('every layer, the complete effect, a saved document and a saved bundle look as they did before',()=>{
  const effects={...Object.fromEntries(parts.map(k=>[k,'extracted-frost-breath-'+k])),whole};
  assert.equal(Object.keys(original.drawings).length,28);
  for(const [name,expected] of Object.entries(original.drawings)){
    const [kind,seed]=name.split('/'),cue=createGuidedCue(effects[kind]);
    cue.duration=length/30;
    cue.options.seed=Number(seed);
    if(kind!=='whole')cue.options.timing='original';
    const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
    assert.equal(print(length,n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame),expected,name);
  }
  assert.equal(createHash('sha256').update(upstreamBundles.find(b=>b.id===whole).source).digest('hex'),original.source);
  const {saved,digests:before}=original.document,document=parseGuidedDocument(JSON.stringify(saved));
  assert.deepEqual(document,saved);
  assert.deepEqual(JSON.parse(serializeGuidedDocument(document)),saved);
  assert.deepEqual(digests(document),before);
  const bundle=normalizeBundle(original.bundle.saved),player=createBundlePlayer(bundle);
  assert.deepEqual(bundle.layers,original.bundle.saved.layers);
  assert.equal(print(player.frames,player.render),original.bundle.digest);
});

test('every frame, setting and file of the version is the one that was approved',()=>{
  const {drawings,documents}=approved;
  assert.equal(Object.keys(drawings).length,16);
  for(const [name,expected] of Object.entries(drawings)){
    const [kind,seed]=name.split('/');
    assert.equal(print(length,breathDrawing(kind,Number(seed),edition).read),expected,name);
  }
  assert.deepEqual(documents.map(d=>d.saved.cues.map(c=>[c.effect,c.options.edition])),Object.values(kinds).map(effect=>[[effect,'clear-strands']]));
  for(const {saved,projects} of documents){
    const document=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(document,saved);
    assert.deepEqual(JSON.parse(serializeGuidedDocument(document)),saved);
    assert.deepEqual(compileGuidedDocument(document).recipe.assets.map(({project})=>createHash('sha256').update(JSON.stringify(project)).digest('hex')),projects);
  }
});

test('the complete effect and its three layers offer it by name, and nothing chooses it by itself',()=>{
  const all=[...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...materialCatalog.map(partEffectId)];
  const offers=[...new Set(all.filter(id=>editionsFor(id).some(e=>e.id===edition)))].sort();
  assert.deepEqual(offers,[...changed,...Object.values(kinds)].sort());
  for(const id of offers){
    assert.deepEqual(editionsFor(id).map(e=>e.label),['선명한 갈래']);
    assert.deepEqual(draftsFor(id),[]);
    // Whoever picks it reads what it is for, what it costs and which layers belong together.
    for(const word of ['밝은 배경','어두운 배경에서는 둘레의 빛이 줄어듭니다','픽셀 무늬','선형 광원','발광'])assert.ok(editionsFor(id)[0].hint.includes(word),word);
  }
  for(const id of changed)assert.ok(!Object.hasOwn(newMaterialLayer(id),'edition'));
  for(const effect of Object.values(kinds))assert.ok(!Object.hasOwn(createGuidedCue(effect).options,'edition'));
});

test('a shelf and a placed bundle keep it, and another material option starts from its own default',()=>{
  const beam=changed.find(id=>id.endsWith('#rays')),other='water/water-jet#glow';
  const layers=changed.map(id=>({...newMaterialLayer(id),edition})),bundle=normalizeBundle({...newBundle(),name:'냉기',layers});
  const placed=placeMaterialBundle(createLayerDocument(),bundle,{type:'add',stage:'impact'}).document;
  assert.deepEqual(placed.cues.map(c=>c.options.edition),[edition,edition,edition]);
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(placed)),placed);
  // The beam is one of three options of the same light. The other two have no such version.
  const row=layers.findIndex(l=>l.id===beam),cue=placed.cues[row].id,next=changeMaterialVariant(placed,cue,getMaterial(other));
  assert.ok(!Object.hasOwn(next.cues[row].options,'edition'));
  assert.equal(changeMaterialVariant(next,cue,getMaterial(beam)).cues[row].options.edition,edition);
  switchBundleVariant(layers,row,getMaterial(other));
  assert.ok(layers[row].id===other&&!Object.hasOwn(layers[row],'edition'));
});

test('the strands get other colours at the same places, everything else in their layer stays',()=>{
  for(const seed of seeds){
    const [a,b]=[undefined,edition].map(e=>breathDrawing('strands',seed,e));
    for(let n=0;n<length;n+=seed===11?1:4){
      const p=still(a.read(n)),q=b.read(n);
      assert.ok(same(p.light,q.light));
      let recoloured=0,only=[0,0],opacity=[0,0];
      for(let i=0;i<p.color.length;i++){
        const [c,d]=[p.color[i],q.color[i]],[x,y]=[c>>>24,d>>>24];
        // Snow and splinters are opaque, the gust never is.
        if(x===255||y===255)assert.equal(c,d,seed+' F'+n);
        recoloured+=c!==d;
        if(x>=16!==y>=16)only[y>=16?1:0]++;
        opacity[0]+=x;opacity[1]+=y;
      }
      assert.ok(recoloured>300,seed+' F'+n);
      // The faintest edge moves by less than a cell: the gust fills the same area.
      assert.equal(only[0],0,seed+' F'+n);
      assert.ok(only[1]<p.color.filter(c=>c>>>24>=16).length*.15,[seed,n,only[1]].join(' '));
      assert.ok(opacity[1]>opacity[0]&&opacity[1]<opacity[0]*1.3,[seed,n,...opacity].join(' '));
    }
  }
});

test('the light only gets narrower: same colour and centre, and never brighter than before',()=>{
  for(const kind of ['glow','beam'])for(const seed of [11,17,1234]){
    const [a,b]=[undefined,edition].map(e=>breathDrawing(kind,seed,e));
    for(let n=0;n<length;n+=5){
      const p=still(a.read(n)),q=b.read(n),sums=[0,0];
      assert.ok(same(p.color,q.color));
      for(let i=0;i<p.light.length;i++)for(const s of channels){
        const [v,w]=[p.light[i]>>>s&255,q.light[i]>>>s&255];
        // The two beams overlap and are cut off to whole numbers one after the other.
        assert.ok(w<=v+1,[kind,seed,n].join(' '));
        sums[0]+=v;sums[1]+=w;
      }
      assert.ok(sums[1]<sums[0]*.95&&sums[1]>sums[0]*.3,[kind,seed,n,...sums].join(' '));
      if(kind!=='glow')continue;
      const at=(f,d)=>channels.map(s=>f.light[d.y*f.w+d.x+2]>>>s&255);
      at(q,b).forEach((v,s)=>assert.ok(v>=at(p,a)[s]*.9,'mouth '+seed+' F'+n));
    }
  }
});

// Seeds of the diagnosis, and seeds nobody looked at while drawing.
const rows=[...seeds,...Array.from({length:14},(_,i)=>300+i*67)].map(seed=>{
  const drawings=Object.fromEntries(['none','light','colour','both'].map(c=>[c,breathCause(c,seed)])),frames=[];
  for(let n=1;n<length;n+=3){
    const places=strands(seed,n),row={n};
    for(const [cause,d] of Object.entries(drawings)){
      const f=d.read(n);
      row[cause]={bright:clarity(d,f,'bright',1,places),plain:clarity(d,f,'bright',0,places),
        dark:clarity(d,f,'dark',1,places),unlit:clarity(d,f,'dark',0,places),shine:shine(f)};
    }
    frames.push(row);
  }
  return {seed,frames};
});
const all=rows.flatMap(r=>r.frames),average=(cause,key)=>mean(all.map(f=>key(f[cause])));

test('strands can be told from the gaps on a bright background, with and without light, in every seed and frame',()=>{
  const report=JSON.stringify(['none','both'].map(c=>['bright','plain'].map(k=>[average(c,f=>f[k].apart),average(c,f=>f[k].lost)])));
  assert.ok(average('none',f=>f.bright.lost)>65&&average('both',f=>f.bright.lost)<32,report);
  assert.ok(average('none',f=>f.plain.lost)>55&&average('both',f=>f.plain.lost)<16,report);
  assert.ok(average('both',f=>f.bright.white)<average('none',f=>f.bright.white)*.5,report);
  for(const {seed,frames} of rows)for(const f of frames)for(const key of ['bright','plain'])
    assert.ok(f.both[key].apart>f.none[key].apart*1.2,[seed,f.n,key,f.none[key].apart,f.both[key].apart].join(' '));
});

test('light and colour are two causes: neither change alone does what both do',()=>{
  const lost=cause=>average(cause,f=>f.bright.lost),report=JSON.stringify(['none','light','colour','both'].map(lost));
  // Without its light the original still hides its strands, so narrowing it is not enough.
  assert.ok(lost('light')>60&&lost('light')<lost('none'),report);
  assert.ok(average('light',f=>f.plain.lost)===average('none',f=>f.plain.lost),report);
  // New colours alone are washed out again by the wide light.
  assert.ok(lost('colour')>average('colour',f=>f.plain.lost)*2,report);
  assert.ok(lost('both')<lost('colour')*.8,report);
});

test('on a dark background the cold light, its beat and the reach of the breath stay',()=>{
  const report=JSON.stringify(['none','both'].map(c=>[average(c,f=>f.dark.apart),average(c,f=>f.unlit.apart),average(c,f=>f.shine)]));
  assert.ok(average('both',f=>f.dark.apart)>average('none',f=>f.dark.apart)*.95,report);
  assert.ok(average('both',f=>f.unlit.apart)>average('none',f=>f.unlit.apart)*.97,report);
  assert.ok(average('both',f=>f.shine)>average('none',f=>f.shine)*.75,report);
  for(const seed of [11,17,1234,501]){
    const [a,b]=['none','both'].map(c=>breathCause(c,seed)),beat=[[],[]],reach=[[],[]],pull=[[],[]];
    for(let n=0;n<length;n++)[a,b].forEach((d,v)=>{
      const f=d.read(n);
      let far=0,tail=0;
      f.color.forEach((c,i)=>{
        const x=i%f.w-d.x;
        if(c>>>24>=16)far=Math.max(far,x);
        if(x>110)tail+=(c>>>24)/255;
      });
      beat[v].push(shine(f));reach[v].push(far);pull[v].push(tail);
    });
    const [p,q]=beat.map(mean),dot=(u,v)=>mean(u.map((x,i)=>(x-mean(u))*(v[i]-mean(v))));
    assert.ok(dot(...beat)/Math.sqrt(dot(beat[0],beat[0])*dot(beat[1],beat[1]))>.95,seed+' '+p+' '+q);
    // Single faint tips show up a little earlier, the breath as a whole reaches no further.
    const further=reach[1].map((far,n)=>far-reach[0][n]);
    assert.ok(Math.min(...further)>=0&&mean(further)<4&&Math.max(...reach[1])<=Math.max(...reach[0])+3,seed+' '+further);
    // It thins out as before: the end of the breath gets no heavier.
    assert.ok(mean(pull[1])<mean(pull[0])*1.2,seed+' '+pull.map(mean));
  }
});

test('the loop has no seam and moves as evenly as the original',()=>{
  for(const seed of [11,3,53,501]){
    const [a,b]=['none','both'].map(c=>{
      const d=breathCause(c,seed),frames=Array.from({length:length+1},(_,n)=>still(d.read(n%length)));
      const steps=Array.from({length},(_,n)=>{
        const [f,g]=[frames[n],frames[n+1]];
        let sum=0;
        for(let i=0;i<f.color.length;i++)for(const s of channels)
          sum+=Math.abs((f.color[i]>>>s&255)*(f.color[i]>>>24)-(g.color[i]>>>s&255)*(g.color[i]>>>24))/255+Math.abs((f.light[i]>>>s&255)-(g.light[i]>>>s&255));
        return sum;
      });
      return {seam:steps.at(-1)/mean(steps),most:Math.max(...steps)/mean(steps)};
    });
    assert.ok(b.seam<Math.max(a.seam,1)*1.1&&b.most<a.most*1.1,JSON.stringify([seed,a,b]));
  }
});

test('layer, material bundle and complete effect draw the same, also with other colours',()=>{
  for(const options of [{},{seed:5},{seed:1234,palette:['#101040','#2030a0','#3060ff','#3060ff','#80d0ff','#80d0ff','#d0f8ff','#ffffff']},{seed:17,palette:['#201030','#ff3060','#ffc040']}]){
    const player=ids=>createBundlePlayer({...newBundle(),timing:'original',options,
      layers:ids.map(id=>({id,delay:0,hidden:false,...(changed.includes(id)?{edition}:{})}))});
    for(const kind of Object.keys(kinds)){
      const cue=breathCue(kind,11,edition),ids=kind==='whole'?parts.map(k=>source+'#'+k):[source+'#'+layers[kind]];
      Object.assign(cue.options,structuredClone(options));
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project),{x:px,y:py}=breathDrawing(kind,11,edition),b=player(ids);
      let apart=0,cells=0;
      for(const n of shown){
        const f=renderProject(project,n/30,{compiled,planesOnly:true}).frame,g=b.render(n);
        for(let y=-48;y<48;y++)for(let x=-26;x<168;x++){
          const i=(y+py)*f.w+x+px,j=(y-g.oy)*g.w+x-g.ox;
          if(x+px<0||x+px>=f.w||x-g.ox<0||x-g.ox>=g.w)continue;
          cells++;
          apart+=f.color[i]!==g.color[j]||(f.light[i]&0xffffff)!==(g.light[j]&0xffffff);
        }
      }
      // The packaged effect rounds a few cells on a grid line the other way, with or without a version.
      assert.ok(apart<=cells*(kind==='whole'?.004:0),[kind,JSON.stringify(options),apart,cells].join(' '));
    }
  }
});

test('the strands follow a wider and a narrower cone of the complete effect',()=>{
  for(const spread of [.12,.32])for(const seed of [11,17,1234]){
    const found=[undefined,edition].map(e=>{
      const cue=breathCue('whole',seed,e);
      Object.assign(cue.options,{spread,power:1.2});
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project),at={x:project.width/2,y:project.height/2};
      return mean([4,14,24,34].map(n=>clarity(at,renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame,'bright',1,
        strands(seed,n,spread).filter(p=>Math.max(...p.strand.map(Math.abs),...p.gap.map(Math.abs))<at.y)).lost));
    });
    assert.ok(found[1]<found[0]*.6,[spread,seed,...found].join(' '));
  }
});

test('a file keeps it, going back gives the original, and only this effect and these layers accept it',()=>{
  for(const kind of Object.keys(kinds)){
    const document={...reviewDocument(breathCue(kind,17,edition),'검토'),seed:17},again=parseGuidedDocument(serializeGuidedDocument(document));
    assert.deepEqual(again,document);
    const later=digests(again),plain=structuredClone(document);
    setEdition(plain.cues[0].options);
    assert.ok(!Object.hasOwn(plain.cues[0].options,'edition'));
    assert.notDeepEqual(later,digests(plain));
    assert.deepEqual(digests(plain),digests({...reviewDocument(breathCue(kind,17),'검토'),seed:17,id:plain.id}));
  }
  const doc=structuredClone(original.document.saved);
  for(const value of ['original','narrow-glow','curling-smoke-4','',null,true]){
    const bad=structuredClone(doc);
    bad.cues[0].options.edition=value;
    assert.throws(()=>validateGuidedDocument(bad),/그림 버전/);
  }
  for(const other of ['pixelfx-ice-frost-nova','extracted-frost-nova-snowflake','extracted-frost-breath-puff','extracted-frost-breath-line']){
    const next={...structuredClone(doc),cues:[createGuidedCue(other,'other')]};
    next.cues[0].options.edition=edition;
    assert.throws(()=>validateGuidedDocument(next),/그림 버전|options/,other);
  }
  const bundle={...newBundle(),timing:'original',layers:parts.map(k=>({...newMaterialLayer(source+'#'+k),...(changed.includes(source+'#'+k)?{edition}:{})}))};
  assert.deepEqual(normalizeBundle(JSON.parse(JSON.stringify(bundle))).layers,bundle.layers);
  assert.throws(()=>normalizeBundle({...bundle,layers:[{...newMaterialLayer(source+'#puff'),edition}]}),/그림 버전/);
});

test('the packaged original changes at the strand and four lights only, and a different original is refused',()=>{
  const {source:text}=upstreamBundles.find(b=>b.id===whole),now=editionSource(whole,text,edition);
  const old=text.split('\n'),lines=now.split('\n').filter(l=>!String(createFrostStrands).split('\n').includes(l));
  const removed=old.filter(l=>!now.split('\n').includes(l)),added=lines.filter(l=>!old.includes(l));
  assert.equal(removed.length,5,removed.join('\n'));
  assert.equal(added.length,8,added.join('\n'));
  assert.ok(now.includes(String(createFrostStrands))&&now.length<100000);
  // A seed only chooses the noise, as in the original.
  assert.ok(!/seed\s*(===|!==|==|%|<|>)/.test(String(createFrostStrands)));
  for(const [from,to] of [['d > 0.72 ?','d > 0.71 ?'],['p.glowLine(4, 0, 120','p.glowLine(4, 0, 121'],['p.glow(2, 0, 24','p.glow(2, 0, 25'],['const SINK = 9;','const SINK = 8;']]){
    assert.equal(text.split(from).length,2);
    assert.throws(()=>editionSource(whole,text.replace(from,to),edition),/원본 냉기 숨결/);
  }
});

test('exported sheets hold exactly the frames of the drawing, and a trimmed layer repeats it',()=>{
  for(const kind of ['whole','strands']){
    const {project}=breathDrawing(kind,11,edition),{rgba,width,metadata,stats}=buildAtlas(project,{});
    assert.equal(metadata.frames.length,length);
    assert.equal(stats.clippedFrames,0);
    for(const n of [0,9,22]){
      const {x,y,w,h}=metadata.frames[n].frame,drawn=renderProject(project,n/30).rgba;
      for(let row=0;row<h;row++)assert.ok(same(rgba.slice(((y+row)*width+x)*4,((y+row)*width+x+w)*4),drawn.slice(row*w*4,(row+1)*w*4)),kind+' F'+n);
    }
  }
  const cue=breathCue('strands',11,edition);
  cue.options.timing='active';
  cue.duration=2*length/30;
  const project=createCatalogCueProject(cue,1),compiled=compileProject(project),read=n=>still(renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame);
  for(const n of [0,9,22])assert.ok(same(read(n).color,read(n+length).color),'F'+n);
});
