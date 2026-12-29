// The second confirmed version of the billow.
import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {createCatalogCueProject,createGuidedCue,parseGuidedDocument,compileGuidedDocument,
  serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,fx,renderProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {mixedSmokeDraft} from '../src/effects/mixed-smoke-draft.js';
import {materialById,materials,restyle} from '../src/effects/material-options.js';
import {snapshotMaterial} from '../src/effects/material-presets.js';
import {draftsFor,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {listPresets,presetCue,savePreset} from '../studio/materials/preset-library.js';
import {reviewDocument} from '../tools/review-file.js';
import {effects,smokeCue} from '../tools/smoke-masses/drawings.js';
import {billowCue,billowDrawing,edition,length,loose,pieces,second,seeds,settings,shape,shown,style} from '../tools/billow/drawings.js';
import {withoutFire} from './fire-drafts.mjs';

const id='part-smoke',spec=materialById(id),styles=spec.options[0].values;
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const same=(a,b)=>!Buffer.compare(bytes(a),bytes(b));
const ink=f=>f.color.reduce((n,c)=>n+(c>>>24>0),0);
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;
const cueFor=options=>{
  const cue=createGuidedCue(id);
  Object.assign(cue.options,options);
  return cue;
};
const read=(options,seed=5)=>{
  const project=createCatalogCueProject(cueFor(options),seed),compiled=compileProject(project);
  return n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
};

test('the list offers both versions beside the redrawn picture, never a draft, and only its own material takes this one',()=>{
  assert.deepEqual(editionsFor(id,style).map(e=>e.label),['다시 그린 그림','크고 작은 말림','크고 작은 말림 2차']);
  const offers=materials.flatMap(m=>m.options[0].values.filter(s=>editionsFor(m.id,s).some(e=>e.id===second)).map(s=>m.id+'/'+s));
  assert.deepEqual(offers,[id+'/'+style]);
  assert.deepEqual(draftsFor(id),[]);
  // A draft says that it is one, and a confirmed version never does.
  const marked=list=>list.map(({label})=>label.includes('검토 중')),{bomb,blast}=effects;
  assert.deepEqual(marked(withoutFire(draftsFor(blast.kinds.whole))),[true,true]);
  // The redrawn basic smoke, two of each smoke, and at the blast on the ground the fire alone and with each of the two.
  assert.deepEqual([[id,style],[bomb.kinds.whole],[blast.kinds.whole]].flatMap(([effect,shape])=>marked(editionsFor(effect,shape))),Array(1+6+3).fill(false));
  const doc=options=>reviewDocument(cueFor(options),'시험');
  validateGuidedDocument(doc({edition:second}));
  for(const value of ['mixed-sizes-3',...Object.values(effects).flatMap(e=>[...e.editions,...e.drafts])])
    assert.throws(()=>validateGuidedDocument(doc({edition:value})),/그림 버전/,value);
  for(const other of styles.filter(s=>s!==style)){
    assert.throws(()=>validateGuidedDocument(doc({style:other,edition:second})),/그림 버전/,other);
    assert.equal(restyle(spec,cueFor({edition:second}).options,other).edition,'a-form');
    assert.ok(!Object.hasOwn(restyle(spec,cueFor().options,other),'edition'));
  }
});

test('a document keeps the later version it names, and returns to the first one or the original',()=>{
  const prints=d=>compileGuidedDocument(d).recipe.assets.map(({project})=>{
    const compiled=compileProject(project);
    return [16,30,60].map(n=>[...new Set(renderProject(project,n/30,{compiled,planesOnly:true}).frame.color)].length+
      ':'+ink(renderProject(project,n/30,{compiled,planesOnly:true}).frame)).join();
  });
  const cues=[[billowCue(second),edition],...Object.entries(effects).flatMap(([name,e])=>
    [...e.editions.slice(1),...e.drafts].map(later=>[smokeCue(name,'whole',17,later),e.edition]))];
  for(const [cue,confirmed] of cues){
    const document={...reviewDocument(cue,'2차 검토'),seed:17},again=parseGuidedDocument(serializeGuidedDocument(document));
    assert.deepEqual(again,document);
    assert.equal(again.cues[0].options.edition,cue.options.edition);
    const later=prints(again);
    setEdition(again.cues[0].options,confirmed);
    const first=prints(parseGuidedDocument(serializeGuidedDocument(again)));
    setEdition(again.cues[0].options);
    const plain=prints(parseGuidedDocument(serializeGuidedDocument(again)));
    assert.ok(!Object.hasOwn(again.cues[0].options,'edition'));
    assert.equal(new Set([later,first,plain].map(p=>p.join())).size,3,confirmed);
  }
});

test('one cloud, wider than the first version, with fewer loose pieces and no ring',()=>{
  const sums={width:[0,0],area:[0,0],pieces:[0,0],specks:0},rings=[0,0];
  for(let seed=1;seed<=60;seed++){
    const drawings=[edition,second].map(e=>billowDrawing(seed,e)),counts=[0,0];
    drawings.forEach((d,v)=>{
      for(let n=4;n<length;n++){
        const f=d.read(n),found=pieces(f);
        counts[v]+=Math.max(0,found.length-1);
        if(v)sums.specks+=found.slice(1).filter(p=>p.size<=6).length;
        if(v&&n<=22)assert.equal(found.length,1,seed+' F'+n);
        if(n===20)sums.width[v]+=shape(f).width/60;
        if(n===32)sums.area[v]+=ink(f)/60;
        if(n===28)rings[v]+=shape(f).hole>60;
      }
      sums.pieces[v]+=counts[v]/60;
    });
    assert.ok(counts[1]<=counts[0],seed+' '+counts);
  }
  const report=JSON.stringify({sums,rings});
  assert.ok(sums.width[1]>sums.width[0]*1.05&&sums.area[1]>sums.area[0]*1.3,report);
  assert.ok(sums.pieces[1]<sums.pieces[0]*.65&&sums.specks===0&&rings[0]>=5&&rings[1]===0,report);
});

test('the seeds of the diagnosis: 17 is wide again, 17 and 53 last, and 5 leaves no ring',()=>{
  const at=(seed,n)=>[undefined,edition,second].map(e=>billowDrawing(seed,e).read(n));
  const width=at(17,20).map(f=>shape(f).width),smoke=[17,53].map(seed=>[28,32].map(n=>at(seed,n).map(ink)));
  assert.ok(width[2]>=width[1]+6,'width '+width);
  for(const [a,b,c] of smoke.flat())assert.ok(c>b*1.5&&c>a*.85,'area '+[a,b,c]);
  const holes=at(5,32).map(f=>shape(f).hole);
  assert.ok(holes[1]>100&&holes[2]<30,'holes '+holes);
});

test('one mass leads, two that sit apart support it, and more puffs do not resize the first ten',()=>{
  const sizes=(seed,count)=>{
    const draw=new Function('fx','return '+mixedSmokeDraft)(fx),found=[],o={...billowCue().options,glow:1,count};
    draw({glow:(x,y,size)=>found.push({x,size}),each(){}},{o,q:.4,v:0,rand:(i,k=0)=>fx.rand(seed,i,k),c:fx.hex(o.color),accent:fx.hex(o.accentColor)});
    return found;
  };
  let apart=0;
  for(let seed=1;seed<=40;seed++){
    const ten=sizes(seed,10),[lead,...rest]=ten.toSorted((a,b)=>b.size-a.size);
    assert.ok(lead.size/rest[0].size<1.3&&rest[1].size/lead.size>.7&&rest[4].size/lead.size<.5,seed+' '+rest.map(p=>p.size));
    apart+=Math.max(...rest.slice(0,2).map(p=>Math.abs(p.x-lead.x)))>8;
    assert.deepEqual(sizes(seed,11).slice(0,10),ten);
  }
  assert.ok(apart>=34,'helpers beside the lead '+apart);
});

test('colours, first and last drawing and light follow the original, and nothing leaves the canvas',()=>{
  for(const seed of seeds){
    const drawings=[undefined,second].map(e=>billowDrawing(seed,e,{options:{glow:1}}));
    for(let n=0;n<length;n++){
      const [a,b]=drawings.map(d=>d.read(n)),tones=[a,b].map(f=>new Set(f.color.filter(c=>c>>>24)));
      assert.equal(ink(a)>0,ink(b)>0,seed+' F'+n);
      const alpha=tones.map(t=>new Set([...t].map(c=>c>>>24)));
      if(ink(a))assert.deepEqual(alpha[1],alpha[0],seed+' F'+n);
      assert.ok([...tones[1]].every(t=>tones[0].has(t))||n>24,seed+' F'+n);
      const lit=[a,b].map(f=>f.light.some(l=>l&0xffffff));
      assert.equal(lit[1],lit[0],seed+' F'+n);
    }
  }
  assert.ok(!billowDrawing(5,second).read(16).light.some(l=>l&0xffffff));
  for(const seed of [3,5,9,53])for(const count of [2,24])for(const rise of [0,52])for(const drift of [-32,32]){
    const frames=read({edition:second,count,rise,drift,startSize:14,turbulence:14},seed);
    for(const k of [4,16,24,30]){
      const {color,w,h}=frames(k);
      for(let i=0;i<color.length;i++)if(color[i]>>>24){
        const u=i%w,v=(i-u)/w;
        assert.ok(u&&v&&u<w-1&&v<h-1,JSON.stringify({seed,count,rise,drift,k,u,v}));
      }
    }
  }
  for(const duration of [.3,1.35,8])for(const lifetime of [20,100]){
    const project=createCatalogCueProject({...cueFor({edition:second,lifetime}),duration},5);
    assert.equal(ink(renderProject(project,duration).frame),0,duration+' '+lifetime);
  }
});

test('every control still does what it did',()=>{
  const at=options=>read({edition:second,...options}),base=at({})(16),middle=f=>{
    let sum=0,row=0,n=0;
    f.color.forEach((c,i)=>{if(c>>>24){sum+=i%f.w;row+=Math.floor(i/f.w);n++;}});
    return {x:sum/n,y:row/n,n};
  };
  const {x,y,n}=middle(base);
  assert.ok(middle(at({drift:32})(16)).x>x+5&&middle(at({drift:-32})(16)).x<x-5&&middle(at({rise:0})(16)).y>y+5);
  assert.ok(middle(at({startSize:14})(4)).n>middle(at({startSize:2})(4)).n&&shape(at({spread:0})(16)).width<shape(base).width);
  for(const seed of seeds.slice(0,4)){
    const areas=[2,6,10,16,24].map(count=>ink(read({edition:second,count},seed)(16)));
    areas.forEach((area,k)=>assert.ok(!k||area>areas[k-1]*.95,seed+' '+areas));
    assert.ok(areas[0]<areas[2]*.65,seed+' '+areas);
  }
  assert.equal(ink(at({lifetime:50})(21)),0);
  assert.ok(ink(at({ending:'중심으로 수축'})(30))<ink(at({})(30))&&n>1000);
  for(const change of [{turbulence:14},{color:'#5aa0e0'},{accentColor:'#401020'}])assert.ok(!same(at(change)(16).color,base.color));
});

test('a personal material keeps the version, and the exported source and sheet stand alone',()=>{
  const map=new Map(),store={get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,
    setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  const cue=snapshotMaterial(cueFor({edition:second}),53);
  savePreset(store,'2차 시험',cue);
  assert.deepEqual(presetCue(listPresets(store).items[0],1).options,cue.options);
  for(const setting of settings.slice(0,2)){
    const {project,length:count}=billowDrawing(9,second,setting),{source,duration}=JSON.parse(JSON.stringify(project));
    const {layers}=runInNewContext('(function(fx){"use strict";'+source+'})(fx)',{fx:{hex:fx.hex,mix:fx.mix,scale:fx.scale,rand:fx.rand}});
    for(const n of shown)assert.ok(same(renderProject(project,n/30,{compiled:{source,duration,layers}}).frame.color,
      renderProject(project,n/30).frame.color));
    const {metadata,stats}=buildAtlas(project,{});
    assert.equal(metadata.frames.length,count);
    assert.equal(stats.clippedFrames,0);
  }
});
