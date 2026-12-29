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
import {createJetTongues,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {rand} from '../upstream/src/core/index.js';
import {noiseFor} from '../upstream/src/fx/fire/_lib.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {backs,effects,jetCause,jetCue,jetDrawing,length,palette,seeds,shown,source,tongues} from '../tools/flamethrower/drawings.js';

const edition='varied-tongues',id=source+'#flame-tongue',smoke=source+'#smoke-puff',kinds=Object.keys(effects);
const original=JSON.parse(readFileSync(new URL('fixtures/flamethrower-original.json',import.meta.url)));
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const parts=materialSources.find(s=>s.id===source).parts.map(p=>source+'#'+p.key);
// A failed deepEqual spends minutes on the difference between two whole frames.
const same=(a,b)=>!Buffer.compare(bytes(a),bytes(b));
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;
const both=(kind,seed)=>[undefined,edition].map(e=>jetDrawing(kind,seed,e));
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
// Column and row of a cell, counted from the nozzle.
const place=(drawing,f,i)=>[i%f.w-drawing.x,Math.floor(i/f.w)-drawing.y];
const cell=(drawing,f,x,y)=>f.color[(y+drawing.y)*f.w+x+drawing.x];

test('drawings, a saved document and a saved bundle from before this version look the same',()=>{
  for(const [name,{all}] of Object.entries(original.drawings)){
    const [kind,seed]=name.split('/');
    assert.equal(print(every(length,jetDrawing(kind,Number(seed)).read)),all,name);
  }
  const {saved,digests:before}=original.document,document=parseGuidedDocument(JSON.stringify(saved));
  assert.deepEqual(document,saved);
  assert.deepEqual(JSON.parse(serializeGuidedDocument(document)),saved);
  assert.deepEqual(digests(document),before);
  const bundle=normalizeBundle(original.bundle.saved),player=createBundlePlayer(bundle);
  assert.deepEqual(bundle.layers,original.bundle.saved.layers);
  assert.equal(print(every(player.frames,player.render)),original.bundle.digest);
});

test('nothing chooses the new tongues by itself',()=>{
  assert.ok(!Object.hasOwn(newMaterialLayer(id),'edition'));
  for(const kind of kinds)assert.ok(!Object.hasOwn(createGuidedCue(effects[kind]).options,'edition'));
  const offers=e=>editionsFor(e).some(v=>v.id===edition);
  assert.deepEqual(materialCatalog.filter(p=>offers(p.id)).map(p=>p.id),[id]);
  const all=[...catalog.effects.map(e=>e.id),...materialCatalog.map(partEffectId)];
  assert.deepEqual(all.filter(offers).sort(),Object.values(effects).sort());
});

test('only the tongues change: the jet, its gap, sparks, smoke and light stay on every frame',()=>{
  for(const seed of seeds){
    const [tongue,varied]=both('tongue',seed),[whole,variedWhole]=both('whole',seed),bare=jetCause('none',seed);
    for(let n=0;n<length;n++){
      const [a,b,c,d,e]=[tongue,varied,whole,variedWhole,bare].map(x=>x.read(n)),at=seed+' F'+n;
      assert.ok(same(d.light,c.light)&&same(b.light,a.light),'light '+at);
      assert.ok(!same(d.color,c.color),at);
      for(let i=0;i<c.color.length;i++){
        if(d.color[i]===c.color[i])continue;
        const [x,y]=place(whole,c,i),old=cell(tongue,a,x,y),now=cell(varied,b,x,y);
        // Without either tongue the cell is the bare effect, so each picture is
        // that effect with its own tongues in it.
        if(!(old>>>24||now>>>24)||!(old>>>24)&&c.color[i]!==e.color[i]||!(now>>>24)&&d.color[i]!==e.color[i])
          assert.fail([at,x,y].join(' '));
      }
    }
  }
});

test('the tongues keep to the jet: same reach, nothing in the gap, gold at most',()=>{
  const lowest=[[],[]];
  for(const seed of [...seeds,58,167]){
    const pair=both('tongue',seed),bare=jetCause('none',seed);
    for(let n=0;n<length;n++){
      const jet=bare.read(n);
      pair.forEach((drawing,v)=>{
        const f=drawing.read(n);
        let top=0,stray=0,count=0;
        f.color.forEach((c,i)=>{
          if(!(c>>>24))return;
          const [x,y]=place(drawing,f,i),at=[seed,'F'+n,x,y].join(' ');
          count++;
          top=Math.min(top,y);
          // The jet itself ends at 112.
          assert.ok(x>=5&&x<=112&&y<=6,at);
          if(v)assert.ok(step(c)>=3&&step(c)<=6,'colour '+at);
          let solid=0;
          for(let row=-6;row<=14;row++)solid+=cell(bare,jet,x,row)>>>24===255;
          stray+=solid<2;
        });
        assert.ok(count>20&&stray<=6,[seed,'F'+n,v,count,stray].join(' '));
        lowest[v].push(top);
      });
    }
  }
  // Over seeds 1–200 the original reaches 16 cells above the nozzle, this one 19.
  const [before,after]=lowest.map(list=>-Math.min(...list));
  assert.ok(before<=16&&after<=19,before+' '+after);
});

test('the loop closes: the step from F47 to F0 is like any other, and the next round is the same',()=>{
  for(const seed of seeds){
    const {read}=jetDrawing('tongue',seed,edition),frames=Array.from({length},(_,n)=>read(n).color.slice());
    const steps=frames.map((f,n)=>f.reduce((sum,c,i)=>sum+(c!==frames[(n+1)%length][i]),0));
    assert.ok(steps[length-1]<=Math.max(...steps.slice(0,-1)),seed+' '+steps.at(-1));
    // The edge of the original jet rounds a few cells differently in its second
    // round. The tongues do not, and add nothing to it.
    const rounds=(kind,e)=>{
      const cue=jetCue(kind,seed,e);
      cue.duration=2*length/30;
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project),once=jetDrawing(kind,seed,e);
      return [0,6,12,21,24,36,47].map(n=>{
        const again=renderProject(project,(n+length)/30,{compiled,planesOnly:true}).frame;
        return once.read(n).color.reduce((sum,c,i)=>sum+(c!==again.color[i]),0);
      });
    };
    assert.deepEqual(rounds('tongue',edition),Array(7).fill(0),'tongues '+seed);
    const [before,after]=[undefined,edition].map(e=>rounds('whole',e));
    after.forEach((count,i)=>assert.ok(count<=before[i]+2,seed+' '+before+' '+after));
  }
});

test('each tongue rides the jet evenly, starts again where it was and leaves the gap empty',()=>{
  const D=1.6,noise=noiseFor(D);
  for(const S of seeds){
    // The jet is cut off between 40 and 70 px from the nozzle.
    const at=(t,cut)=>{
      const found=new Map();
      createJetTongues((p,x,y,h,w,sx,N,n)=>found.set(n/19-S*3,{x,h,w,sx}),rand)(null,t,{S,L:112,V:280,D,H:[],
        N:(rate,seed=0,off=0)=>noise(t,rate,seed,off),cy:()=>0,width:()=>1,flow:u=>{
          const x=(t-u)*280;
          return cut&&x>40&&x<70?.3:1;
        }});
      return found;
    };
    const first=at(0),last=at(D),near=(a,b)=>Math.abs(a-b)<1e-6;
    assert.equal(first.size,13);
    for(const [i,q] of first)for(const key of ['x','h','w','sx'])assert.ok(near(last.get(i)[key],q[key]),S+' '+i+' '+key);
    for(let n=0;n<length;n++){
      const now=at(n/30),next=at((n+1)/30),cut=at(n/30,true);
      for(const [i,{x}] of now){
        const moved=next.get(i).x-x;
        assert.ok(near(moved,98/48)||near(moved,98/48-98),S+' F'+n+' '+i+' '+moved);
        assert.equal(cut.has(i),x<=40||x>=70,S+' F'+n+' '+i);
      }
    }
    // Five lead, and they are not all alike.
    const tall=[...at(0)].filter(([i])=>i<5).map(([,q])=>q.h/(2+11*q.x/112)).sort((a,b)=>a-b);
    assert.ok(tall[4]>tall[0]*1.2,S+' '+tall);
  }
});

test('more of the tongues stands out on a bright background, and the two causes do it separately',()=>{
  const names=['original','light','colour','shape','new'],all=Object.fromEntries(names.map(n=>[n,{part:[],wide:[],vary:[],cells:[]}])),thin=[0,0];
  for(const seed of [...seeds,2,20,58,138]){
    const bare=jetCause('none',seed),[a,b]=both('whole',seed),clear={};
    const drawings={original:a,new:b,...Object.fromEntries(['light','colour','shape'].map(name=>[name,jetCause(name,seed)]))};
    for(const name of names){
      const found=Array.from({length:12},(_,i)=>tongues(drawings[name],bare,i*4,backs.bright));
      clear[name]=mean(found.map(f=>f.clear));
      all[name].cells.push(mean(found.map(f=>f.cells)));
      all[name].part.push(clear[name]/mean(found.map(f=>f.cells)));
      const groups=found.map(f=>f.groups).filter(g=>g.length);
      all[name].wide.push(mean(groups.map(g=>mean(g.map(q=>q.wide)))));
      all[name].vary.push(mean(groups.map(g=>{
        const middle=mean(g.map(q=>q.cells));
        return Math.sqrt(mean(g.map(q=>(q.cells-middle)**2)))/middle;
      })));
    }
    assert.ok(clear.new>clear.original,'seed '+seed+' '+JSON.stringify(clear));
    // No more frames with hardly any tongue than the original has.
    for(const [v,drawing] of [a,b].entries())for(let n=0;n<length;n++)thin[v]+=tongues(drawing,bare,n,backs.bright).cells<30;
  }
  assert.ok(thin[1]<=thin[0]+2,'thin frames '+thin);
  const found=Object.fromEntries(names.map(name=>[name,Object.fromEntries(Object.entries(all[name]).map(([k,v])=>[k,mean(v)]))]));
  const report=JSON.stringify(found);
  // Colour makes them stand out, shape makes them differ in size.
  assert.ok(found.colour.part>found.original.part+.1&&Math.abs(found.shape.part-found.original.part)<.04,report);
  assert.ok(found.shape.wide>found.original.wide*1.25&&Math.abs(found.colour.wide-found.original.wide)<.1,report);
  assert.ok(found.light.part<found.colour.part-.04,report);
  assert.ok(found.new.part>found.original.part+.1&&found.new.wide>found.original.wide*1.25&&found.new.vary>found.original.vary+.08,report);
  // Not less fire above the jet than before, and not a wall of it.
  assert.ok(found.new.cells>found.original.cells&&found.new.cells<found.original.cells*1.4,report);
});

test('layer, material bundle and complete effect draw the same tongues, also with another palette',()=>{
  for(const options of [{},{seed:17},{seed:1234,palette:['#101040','#3060ff','#c0f0ff']}]){
    const player=createBundlePlayer({...newBundle(),timing:'original',options,layers:[{id,delay:0,hidden:false,edition}]});
    const drawings=kinds.map(kind=>{
      const cue=jetCue(kind,3,edition);
      Object.assign(cue.options,structuredClone(options));
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project),{x,y}=jetDrawing(kind,3);
      return {x,y,read:n=>renderProject(project,n/30,{compiled,planesOnly:true}).frame};
    });
    for(const n of [0,...shown,31,47]){
      const [a,w]=drawings.map(d=>d.read(n)),b=player.render(n);
      let shown=0,equal=0;
      for(let y=-24;y<10;y++)for(let x=0;x<115;x++){
        const c=cell(drawings[0],a,x,y);
        if(c!==b.color[(y-b.oy)*b.w+x-b.ox])assert.fail([n,x,y].join(' '));
        // Above the jet nothing but a few drops hides them.
        if(c>>>24&&y<-7){shown++;equal+=c===cell(drawings[1],w,x,y);}
      }
      assert.ok(equal>=shown*.9,'F'+n+' '+equal+' of '+shown);
    }
  }
});

test('the preview of the material shows the whole of the new tongues and keeps the frame of the original',()=>{
  const view=change=>createBundlePlayer(bundleOf([id],{[id]:change})),plain=view({}),chosen=view({edition});
  assert.deepEqual(plain.view,{left:39,top:48,w:100,h:15});
  for(let n=0;n<length;n++){
    const f=chosen.render(n),{left,top,w,h}=chosen.view;
    f.color.forEach((c,i)=>{
      const x=i%f.w,y=Math.floor(i/f.w);
      if(c>>>24&&(x<left||x>=left+w||y<top||y>=top+h))assert.fail('F'+n+' '+x+' '+y);
    });
  }
});

test('other settings of the complete effect still change nothing but the tongues',()=>{
  const options=catalog.effects.find(e=>e.id===effects.whole).options.filter(o=>['reach','speed'].includes(o.key));
  assert.equal(options.length,2);
  for(const {key,min,max} of options)for(const value of [min,max]){
    const [a,b]=[undefined,edition].map(e=>{
      const cue=jetCue('whole',5,e);
      cue.options[key]=value;
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
      return n=>renderProject(project,n/30,{compiled,planesOnly:true}).frame;
    });
    let changed=0;
    for(const n of [0,12,24,40]){
      const [p,q]=[a(n),b(n)];
      assert.ok(same(p.light,q.light),key+' '+value+' F'+n);
      p.color.forEach((c,i)=>{
        if(c===q.color[i])return;
        changed++;
        const x=i%p.w-p.w/2,y=Math.floor(i/p.w)-p.h/2;
        assert.ok(x>=0&&x<=(key==='reach'?value:112)+2&&y<10&&y>-26,[key,value,n,x,y].join(' '));
      });
    }
    assert.ok(changed>40,key+' '+value+' '+changed);
  }
});

test('the other parts of a bundle stay the same next to the chosen tongues',()=>{
  const plain=createBundlePlayer(bundleOf(parts)),chosen=createBundlePlayer(bundleOf(parts,{[id]:{edition}}));
  const [before,after]=[{},{edition}].map(change=>createBundlePlayer(bundleOf([id],{[id]:change})));
  for(let n=0;n<length;n++){
    const [a,b,p,q]=[plain,chosen,before,after].map(player=>player.render(n));
    assert.ok(same(b.light,a.light)&&!same(b.color,a.color),'F'+n);
    const at=(f,i)=>f.color[(Math.floor(i/a.w)+a.oy-f.oy)*f.w+i%a.w+a.ox-f.ox];
    a.color.forEach((c,i)=>{if(c!==b.color[i]&&!(at(p,i)>>>24)&&!(at(q,i)>>>24))assert.fail('F'+n+' '+i);});
  }
});

test('playing the layer faster or repeating it does not change its tongues',()=>{
  const drawing=jetDrawing('tongue',5,edition);
  for(const speed of [.5,2]){
    const cue=jetCue('tongue',5,edition);
    Object.assign(cue.options,{speed,timing:'active'});
    cue.duration=3.2;
    const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
    for(const n of [0,10,30,47,70]){
      const f=renderProject(project,n/30,{compiled,planesOnly:true}).frame;
      assert.ok(same(f.color,drawing.read(Math.floor(n*speed)%length).color),speed+' F'+n);
    }
  }
});

test('the choice survives saving, reopening and handing over, and going back restores the original',()=>{
  const plain=bundleOf([smoke,id]),bundle=structuredClone(plain);
  plain.name=bundle.name='불끝 버전 시험';
  setEdition(bundle.layers[1],edition);
  assert.deepEqual(normalizeBundle(JSON.parse(JSON.stringify(bundle))).layers,bundle.layers);
  const store=storage();
  saveBundle(store,bundle);saveDraft(store,bundle);
  const shelf=loadShelf(store);
  assert.equal(shelf.damaged,0);
  assert.deepEqual([shelf.items[0].bundle,shelf.draft].map(b=>b.layers[1].edition),[edition,edition]);

  const put=b=>placeMaterialBundle(createEasyDocument(),b,{type:'new'}).document;
  const doc=put(bundle),before=put(plain),chosen=d=>d.cues.find(c=>c.effect===effects.tongue);
  assert.equal(chosen(doc).options.edition,edition);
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
  for(const value of ['original','held-path','narrow-glow','mixed-sizes','slim-core','',null,true]){
    const bad=structuredClone(before);
    bad.cues[0].options.edition=value;
    assert.throws(()=>validateGuidedDocument(bad),/그림 버전/);
  }
  for(const other of ['pixelfx-fire-flame-pillar','extracted-ball-lightning-stroke']){
    const next={...structuredClone(before),cues:[createGuidedCue(other,'other')]};
    next.cues[0].options.edition=edition;
    assert.throws(()=>validateGuidedDocument(next),/그림 버전/,other);
  }
  assert.throws(()=>normalizeBundle(bundleOf([smoke],{[smoke]:{edition}})),/그림 버전/);
});

test('the packaged original is changed where it draws the tongues only, and a different original is refused',()=>{
  const {source:text}=upstreamBundles.find(b=>b.id===effects.whole);
  const changed=editionSource(effects.whole,text,edition),call='jetTongues(p, t, { S, L, V, D, N, H, cy, width, flow });';
  assert.equal(changed.split(call).length,2);
  const start=text.indexOf('for (let i = 0; i < 13; i++) {'),loop=text.slice(start,text.indexOf('// the stream: a white core')).trimEnd();
  const back=changed.replace('\nconst jetTongues=('+createJetTongues+')(flameTongue,rand);','')
    .replace('{clamp,smooth,rand}','{clamp,smooth}').replace(call,()=>loop);
  assert.equal(back,text);
  for(const [from,to] of [['i * 0.618','i * 0.6'],['const COUGH = 0.55;','const COUGH = 0.5;'],['const {clamp,smooth}=m2;','const {clamp,smooth}=m9;']])
    assert.throws(()=>editionSource(effects.whole,text.replace(from,to),edition),/원본 화염 분사/,from);
  assert.throws(()=>editionSource(effects.whole,text,'slim-core'),/그림 버전/);
});

test('exported sheets hold exactly the frames of the chosen version',()=>{
  for(const kind of kinds){
    const {project}=jetDrawing(kind,3,edition),{rgba,width,metadata,stats}=buildAtlas(project,{});
    assert.equal(metadata.frames.length,length);
    assert.equal(stats.clippedFrames,buildAtlas(jetDrawing(kind,3).project,{}).stats.clippedFrames);
    for(const n of [0,...shown,47]){
      const {x,y,w,h}=metadata.frames[n].frame,drawn=renderProject(project,n/30).rgba;
      for(let row=0;row<h;row++){
        const from=((y+row)*width+x)*4;
        if(!same(rgba.subarray(from,from+w*4),drawn.subarray(row*w*4,(row+1)*w*4)))assert.fail(kind+' F'+n+' '+row);
      }
    }
  }
});
