// What both redrawn smokes have to keep. The smoke bomb and the ground
// explosion each run these tests from a file of their own, and so does every
// later version of them. A drawing under review has to keep the same things,
// but no list may offer it.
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
import {draftsFor,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {causeNames,effects,lean,outline,sides,smokeCause,smokeCue,smokeDrawing} from '../tools/smoke-masses/drawings.js';
import {withoutFire} from './fire-drafts.mjs';

const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
// A failed deepEqual spends minutes on the difference between two whole frames.
export const same=(a,b)=>!Buffer.compare(bytes(a),bytes(b));
export const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;
const alpha=c=>c>>>24;
function print(count,read){
  const all=createHash('sha256');
  for(let n=0;n<count;n++){
    const f=read(n);
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return all.digest('hex');
}
function digests(document){
  return compileGuidedDocument(document).recipe.assets.map(({project})=>{
    const compiled=compileProject(project);
    return print(Math.round(project.duration*30),n=>renderProject(project,n/30,{compiled,planesOnly:true}).frame);
  });
}
function storage(){
  const map=new Map();
  return {get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,
    setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
// A cell of a frame counted from where the effect stands.
export const cell=({x,y},f,cx,cy)=>{
  const px=cx+x,py=cy+y;
  return px<0||py<0||px>=f.w||py>=f.h?0:f.color[py*f.w+px];
};
export const bundleOf=(ids,change={},options={})=>({...newBundle(),timing:'original',options,
  layers:ids.map(part=>({...newMaterialLayer(part),...change[part]}))});

export function smokeEditionTests(name,{edition=effects[name].edition,cover=[.93,1.25],fixture,extra,palettes,sheet,numbers,otherOptions,refused,foreign,packaged}){
  const {source,length,last,shown,seeds,kinds,layers}=effects[name],layerKinds=Object.keys(layers);
  const {editions,drafts}=effects[name],draft=drafts.includes(edition),listed=draft?draftsFor:editionsFor;
  const ids=layerKinds.map(kind=>source+'#'+layers[kind]),whole=kinds.whole;
  const parts=materialSources.find(s=>s.id===source).parts.map(p=>source+'#'+p.key);
  const chosen=Object.fromEntries(ids.map(id=>[id,{edition}]));
  const original=JSON.parse(readFileSync(new URL('fixtures/'+fixture,import.meta.url)));
  const both=(kind,seed)=>[undefined,edition].map(e=>smokeDrawing(name,kind,seed,e));

  test('drawings, a saved document and a saved bundle from before this version look the same',()=>{
    assert.equal(Object.keys(original.drawings).length,Object.keys(kinds).length*seeds.length);
    for(const [drawing,{all}] of Object.entries(original.drawings)){
      const [kind,seed]=drawing.split('/');
      assert.equal(print(length,smokeDrawing(name,kind,Number(seed)).read),all,drawing);
    }
    const {saved,digests:before}=original.document,document=parseGuidedDocument(JSON.stringify(saved));
    assert.deepEqual(document,saved);
    assert.deepEqual(JSON.parse(serializeGuidedDocument(document)),saved);
    assert.deepEqual(digests(document),before);
    const bundle=normalizeBundle(original.bundle.saved),player=createBundlePlayer(bundle);
    assert.deepEqual(bundle.layers,original.bundle.saved.layers);
    assert.equal(print(player.frames,player.render),original.bundle.digest);
  });

  test('nothing chooses the new smoke by itself',()=>{
    for(const id of ids)assert.ok(!Object.hasOwn(newMaterialLayer(id),'edition'));
    for(const effect of Object.values(kinds))assert.ok(!Object.hasOwn(createGuidedCue(effect).options,'edition'));
    const offers=e=>listed(e).some(v=>v.id===edition);
    for(const id of [...ids,...Object.values(kinds)]){
      assert.deepEqual(withoutFire(editionsFor(id)).map(v=>v.id),editions,id);
      assert.deepEqual(withoutFire(draftsFor(id)).map(v=>v.id),drafts,id);
    }
    // Moves that contain this effect keep their own copy of it as it was.
    assert.deepEqual(materialCatalog.filter(p=>offers(p.id)).map(p=>p.id).sort(),[...ids].sort());
    const all=[...catalog.effects.map(e=>e.id),...materialCatalog.map(partEffectId)];
    assert.deepEqual(all.filter(offers).sort(),Object.values(kinds).sort());
  });

  test('only the smoke changes: everything else and the light stay as they were',()=>{
    // Every frame of two seeds and every third one of the others.
    for(const [index,seed] of seeds.entries()){
      const step=index<2?1:3,[a,b]=both('whole',seed),smoke=layerKinds.flatMap(kind=>both(kind,seed));
      let changed=0;
      for(let n=0;n<length;n+=step){
        const [p,q]=[a.read(n),b.read(n)],layerFrames=smoke.map(d=>d.read(n)),at=seed+' F'+n;
        assert.ok(same(p.light,q.light),'light '+at);
        if(same(p.color,q.color))continue;
        for(let i=0;i<p.color.length;i++){
          if(p.color[i]===q.color[i])continue;
          changed+=step;
          const cx=i%p.w-a.x,cy=Math.floor(i/p.w)-a.y;
          if(!smoke.some((d,s)=>alpha(cell(d,layerFrames[s],cx,cy))))assert.fail([at,cx,cy].join(' '));
        }
      }
      assert.ok(changed>10000,seed+' '+changed);
    }
  });

  test('the smoke begins and ends when it did, is not cut off and does not flicker',()=>{
    const sums={cover:[0,0],change:[0,0],jump:[0,0]};
    for(const seed of [...seeds,2,20,58]){
      const found=[undefined,edition].map((e,v)=>{
        // Both layers on one frame of the size of the complete effect.
        const player=createBundlePlayer(bundleOf(ids,e?chosen:{},{seed}));
        let first=-1,end=-1,edge=0,before,jump=0,change=0,cover=0;
        for(let n=0;n<length;n++){
          const f=player.render(n),now=f.color.map(alpha),sum=now.reduce((s,q)=>s+q,0)/255;
          for(let x=0;x<f.w;x++)edge+=!!now[x]+!!now[(f.h-1)*f.w+x];
          for(let y=0;y<f.h;y++)edge+=!!now[y*f.w]+!!now[y*f.w+f.w-1];
          if(sum>1){if(first<0)first=n;end=n;}
          if(before){
            const moved=now.reduce((s,q,i)=>s+Math.abs(q-before[i]),0)/255;
            change+=moved;
            jump=Math.max(jump,moved/Math.max(150,sum));
          }
          before=now;cover+=sum;
        }
        sums.cover[v]+=cover;sums.change[v]+=change;sums.jump[v]=Math.max(sums.jump[v],jump);
        return {first,end,edge,jump};
      }),[a,b]=found,report=seed+' '+JSON.stringify(found);
      assert.equal(b.first,a.first,report);
      assert.ok(Math.abs(b.end-a.end)<=(name==='bomb'?1:5),report);
      assert.equal(b.edge,0,report);
      assert.ok(b.jump<=a.jump+.12,report);
    }
    // As much smoke as before, or a little more, and no more restless.
    const more=sums.cover[1]/sums.cover[0],report=JSON.stringify(sums);
    assert.ok(more>cover[0]&&more<cover[1]&&sums.jump[1]<=sums.jump[0]+.04,report);
    assert.ok(sums.change[1]/sums.cover[1]<sums.change[0]/sums.cover[0]*1.2,report);
  });

  if(numbers)test('the numbers of the diagnosis improve, and each of the changes has its share',()=>{
    const all={};
    for(const seed of [...seeds,2,20,58]){
      const [a,b]=both('whole',seed);
      const drawings={original:a,new:b,...Object.fromEntries(causeNames.map(cause=>[cause,smokeCause(name,cause,seed)]))};
      for(const [label,drawing] of Object.entries(drawings))for(const n of shown.slice(1)){
        const f=drawing.read(n),row={...outline(f),lean:lean(f),...sides(drawing,f)};
        for(const [key,value] of Object.entries(row))(((all[label]??={})[key]??={})[n]??=[]).push(value);
      }
    }
    const get=(label,key,n)=>mean(all[label][key][n]);
    const report=JSON.stringify(all,(key,value)=>Array.isArray(value)?+mean(value).toFixed(2):value);
    numbers(get,report);
  });

  test('layer, material bundle and complete effect draw the same smoke, also with other colours',()=>{
    for(const options of palettes){
      const seed=options.seed??seeds[0];
      // The layers over each other are the complete effect. A few cells of other
      // parts, such as the flash, differ in the original too. The new smoke adds
      // none of its own. It only lets a few of those show through.
      const differ=[undefined,edition].map(e=>{
        const full=createBundlePlayer(bundleOf(parts,e?chosen:{},options)),complete=smokeCue(name,'whole',seed,e);
        Object.assign(complete.options,structuredClone(options));
        const project=createCatalogCueProject(complete,1),compiled=compileProject(project);
        return n=>{
          const a=full.render(n),b=renderProject(project,n/30,{compiled,planesOnly:true}).frame,found=new Set();
          a.color.forEach((c,i)=>{
            const x=i%a.w+a.ox+b.w/2,y=Math.floor(i/a.w)+a.oy+b.h/2;
            if(x>=0&&y>=0&&x<b.w&&y<b.h&&c!==b.color[y*b.w+x])found.add(x+','+y);
          });
          return found;
        };
      });
      for(const n of shown.concat(last-6)){
        const [before,after]=differ.map(read=>read(n)),added=[...after].filter(at=>!before.has(at));
        assert.ok(added.length<=extra,[seed,'F'+n,before.size,after.size,...added.slice(0,4)].join(' '));
      }
      for(const [index,kind] of layerKinds.entries()){
        const cue=smokeCue(name,kind,seed,edition);
        Object.assign(cue.options,structuredClone(options));
        const one=createCatalogCueProject(cue,1),ready=compileProject(one),{x,y}=smokeDrawing(name,kind,seed);
        const player=createBundlePlayer(bundleOf([ids[index]],chosen,options));
        for(const n of shown){
          const f=renderProject(one,n/30,{compiled:ready,planesOnly:true}).frame,g=player.render(n);
          g.color.forEach((c,i)=>{
            if(c!==cell({x,y},f,i%g.w+g.ox,Math.floor(i/g.w)+g.oy))assert.fail([kind,seed,'F'+n,i].join(' '));
          });
        }
      }
    }
  });

  test('the preview of the material shows the whole of the new smoke and keeps the frame of the original',()=>{
    for(const id of ids){
      const view=change=>createBundlePlayer(bundleOf([id],{[id]:change})),plain=view({}),player=view({edition});
      const [room]=listed(id).filter(v=>v.id===edition).map(v=>v.room??[0,0,0,0]);
      const {left,top,w,h}=player.view;
      assert.deepEqual([plain.view.left-left,plain.view.top-top,left+w-plain.view.left-plain.view.w,top+h-plain.view.top-plain.view.h],room,id);
      for(let n=0;n<player.frames;n++){
        const f=player.render(n);
        f.color.forEach((c,i)=>{
          const x=i%f.w,y=Math.floor(i/f.w);
          if(alpha(c)&&(x<left||x>=left+w||y<top||y>=top+h))assert.fail(id+' F'+n+' '+x+' '+y);
        });
      }
    }
  });

  test('other settings of the complete effect still change nothing but the smoke',()=>{
    for(const options of otherOptions)for(const seed of seeds.slice(0,3)){
      const [a,b]=[undefined,edition].map(e=>{
        const cue=smokeCue(name,'whole',seed,e);
        Object.assign(cue.options,structuredClone(options));
        const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
        return n=>renderProject(project,n/30,{compiled,planesOnly:true}).frame;
      });
      let changed=0;
      for(const n of [0,...shown,length-1]){
        const [p,q]=[a(n),b(n)],at=[JSON.stringify(options),seed,'F'+n].join(' ');
        assert.ok(same(p.light,q.light),at);
        const count=p.color.reduce((sum,c,i)=>sum+(c!==q.color[i]),0);
        if(n===0||n===length-1)assert.equal(count,0,at);
        changed+=count;
        for(let x=0;x<q.w;x++)assert.ok(q.color[x]===p.color[x]&&q.color[(q.h-1)*q.w+x]===p.color[(q.h-1)*q.w+x],'edge '+at);
      }
      assert.ok(changed>2000,JSON.stringify(options)+' '+changed);
    }
  });

  test('the other parts of a bundle stay the same next to the chosen smoke, also the improved ones',()=>{
    const rest=parts.filter(id=>!ids.includes(id)),improved=parts.map(id=>newMaterialLayer(id)).filter(l=>l.quality);
    if(name==='blast')assert.ok(improved.length>=3);
    const [plain,next]=[{},chosen].map(change=>createBundlePlayer(bundleOf(parts,change)));
    const [before,after]=[{},chosen].map(change=>createBundlePlayer(bundleOf(ids,change)));
    assert.equal(rest.length,parts.length-ids.length);
    for(let n=0;n<length;n++){
      const [a,b,p,q]=[plain,next,before,after].map(player=>player.render(n));
      assert.ok(same(b.light,a.light),'F'+n);
      const at=(f,i)=>f.color[(Math.floor(i/a.w)+a.oy-f.oy)*f.w+i%a.w+a.ox-f.ox];
      a.color.forEach((c,i)=>{if(c!==b.color[i]&&!alpha(at(p,i))&&!alpha(at(q,i)))assert.fail('F'+n+' '+i);});
    }
  });

  test('frames look the same in any order, and at another speed or in a repeat',()=>{
    for(const kind of Object.keys(kinds)){
      const {read}=smokeDrawing(name,kind,seeds[1],edition),kept=shown.map(n=>read(n).color.slice());
      for(const i of [3,0,5,2,4,1])assert.ok(same(read(shown[i]).color,kept[i]),kind+' F'+shown[i]);
    }
    for(const kind of layerKinds){
      const drawing=smokeDrawing(name,kind,seeds[1],edition);
      for(const speed of [.5,2]){
        const cue=smokeCue(name,kind,seeds[1],edition);
        Object.assign(cue.options,{speed,timing:'original',repeat:true});
        // The longest a cue may be. Half speed shows the first 120 frames of it.
        cue.duration=8;
        const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
        for(const n of shown){
          const at=Math.round(n/speed)+(speed===2?length/2:0);
          const f=renderProject(project,at/30,{compiled,planesOnly:true}).frame;
          assert.ok(same(f.color,drawing.read(Math.floor(at*speed)%length).color),[kind,speed,n].join(' '));
        }
      }
    }
  });

  test('the choice survives saving, reopening and handing over, and going back restores the original',()=>{
    const others=parts.filter(id=>!ids.includes(id)).slice(0,1),plain=bundleOf([...others,...ids]),bundle=structuredClone(plain);
    plain.name=bundle.name='연기 버전 시험';
    bundle.layers.slice(1).forEach(layer=>setEdition(layer,edition));
    assert.deepEqual(normalizeBundle(JSON.parse(JSON.stringify(bundle))).layers,bundle.layers);
    const store=storage();
    saveBundle(store,bundle);saveDraft(store,bundle);
    const shelf=loadShelf(store);
    assert.equal(shelf.damaged,0);
    for(const b of [shelf.items[0].bundle,shelf.draft])assert.deepEqual(b.layers.slice(1).map(l=>l.edition),ids.map(()=>edition));

    const put=b=>placeMaterialBundle(createEasyDocument(),b,{type:'new'}).document,doc=put(bundle),before=put(plain);
    const cues=d=>layerKinds.map(kind=>d.cues.find(c=>c.effect===kinds[kind]));
    for(const cue of cues(doc))assert.equal(cue.options.edition,edition);
    const reopened=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(reopened,doc);
    assert.notDeepEqual(digests(reopened),digests(before));
    for(const cue of cues(reopened))setEdition(cue.options);
    assert.deepEqual(reopened,before);
    assert.deepEqual(digests(reopened),digests(before));

    // The advanced editor receives it inside a composed project.
    const {inputs,options}=materialGroups(null,bundle,true),project=composeProjects(inputs,options);
    const settings=validateProject(JSON.parse(JSON.stringify(project))).composition.inputs.map(i=>i.project.params.settings);
    assert.deepEqual(settings.map(s=>s.edition).filter(Boolean),ids.map(()=>edition));
  });

  test('the complete effect keeps its choice, and each effect accepts only its own version',()=>{
    const before=structuredClone(original.document.saved),doc=structuredClone(before);
    setEdition(doc.cues[0].options,edition);
    const reopened=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(reopened,doc);
    assert.equal(compileGuidedDocument(reopened).recipe.assets[0].project.provenance.edition,edition);
    setEdition(reopened.cues[0].options,'');
    assert.deepEqual(reopened,before);
    const versions=['original','held-path','narrow-glow','mixed-sizes','slim-core','varied-tongues','mixed-sizes-2',
      ...Object.values(effects).filter(e=>e!==effects[name]).flatMap(e=>[...e.editions,...e.drafts])];
    for(const value of [...versions,'',null,true]){
      const bad=structuredClone(before);
      bad.cues[0].options.edition=value;
      assert.throws(()=>validateGuidedDocument(bad),/그림 버전/);
    }
    for(const other of foreign){
      const next={...structuredClone(before),cues:[createGuidedCue(other,'other')]};
      next.cues[0].options.edition=edition;
      assert.throws(()=>validateGuidedDocument(next),/그림 버전|options/,other);
    }
    const other=parts.find(id=>!ids.includes(id));
    assert.throws(()=>normalizeBundle(bundleOf([other],{[other]:{edition}})),/그림 버전/);
  });

  test('the packaged original is changed where it draws the smoke only, and a different original is refused',()=>{
    const {source:text}=upstreamBundles.find(b=>b.id===whole),changed=editionSource(whole,text,edition);
    assert.notEqual(changed,text);
    // Taking the added lines out again gives the original text.
    assert.equal(packaged(changed),text);
    for(const [from,to] of refused){
      assert.equal(text.split(from).length,2,from);
      assert.throws(()=>editionSource(whole,text.replace(from,to),edition),/원본 (연막|지면 폭발)/,from);
    }
    assert.throws(()=>editionSource(whole,text,'slim-core'),/그림 버전/);
  });

  test('exported sheets hold exactly the frames of the chosen version',()=>{
    for(const kind of Object.keys(kinds)){
      const [plain,project]=both(kind,seeds[0]).map(d=>d.project),count=kind==='whole'?sheet:length;
      if(count<length)for(const p of [plain,project])assert.throws(()=>buildAtlas(p,{}),/Atlas exceeds/);
      plain.duration=project.duration=count/30;
      const {rgba,width,metadata,stats}=buildAtlas(project,{});
      assert.equal(metadata.frames.length,count);
      assert.equal(stats.clippedFrames,buildAtlas(plain,{}).stats.clippedFrames);
      for(const n of [0,...shown,count-1]){
        const {x,y,w,h}=metadata.frames[n].frame,drawn=renderProject(project,n/30).rgba;
        for(let row=0;row<h;row++){
          const from=((y+row)*width+x)*4;
          if(!same(rgba.subarray(from,from+w*4),drawn.subarray(row*w*4,(row+1)*w*4)))assert.fail(kind+' F'+n+' '+row);
        }
      }
    }
  });
}
