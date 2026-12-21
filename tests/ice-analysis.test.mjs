import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clearFrame,composite,createFx} from '../upstream/src/core/fx.js';
import * as ice from '../upstream/src/fx/ice/ice-spikes.js';
import {createParts,materialFrame} from '../src/effects/material-parts/index.js';
import {generateIceProbes} from '../tools/material-research/build-ice-probes.mjs';
import {inspectIce,inspectIceDetails,cues,frames,width,height,fps} from '../tools/material-research/ice-analysis.js';
import {compareRGB,studyBackgrounds} from '../tools/material-research/analysis-display.js';
import {studyMotion} from '../tools/material-research/shape-motion.js';

const id='ice/ice-spikes';
const backgrounds=studyBackgrounds(width,height,96);
const image=(f,bg=backgrounds.dark)=>composite(f,new Uint8ClampedArray(width*height*4),bg);

test('ice study is generated from the current upstream renderer',()=>{
  const file=new URL('../tools/material-research/ice-probe-source.js',import.meta.url);
  assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n'),generateIceProbes());
  assert.deepEqual([width,height,fps,frames],[264,112,30,90]);
});

for(const [seed,ink,white,shards,last,light,end] of [
  [5,3247,2368,2687,66,86,86],[3,3455,2530,2849,71,87,88],
  [17,3214,2354,2678,69,86,88],[73,3209,2346,2753,69,87,88]
]){
  test('native ice, unmodified probe and shatter timing · seed '+seed,()=>{
    const read=inspectIce(seed),fx=createFx(ice,{seed}),expected=materialFrame(id);
    let lastBody,lastLit,lastColor;
    for(let n=0;n<frames;n++){
      const {original,variant,stats:s}=read(n);
      fx.draw(clearFrame(expected));
      assert.deepEqual(original,expected,'native '+n);
      assert.deepEqual(variant,expected,'control '+n);
      if(s.ink)lastBody=n;
      if(s.lit)lastLit=n;
      if(original.color.some(c=>c>>>24))lastColor=n;
      if(n===41||n===42)assert.deepEqual([s.ink,s.white],[ink,white]);
      if(n===43)assert.equal(s.ink,shards);
      fx.update(1/fps);
    }
    assert.deepEqual([lastBody,lastLit,lastColor],[last,light,end]);
  });
}

test('the isolated ice geometry matches catalog blades and panes including the separate white tip dots',()=>{
  const read=inspectIce(),fx=createParts(id,{seed:5},['blade','shape','line']);
  const expected=materialFrame(id);
  let tips=0;
  for(let n=0;n<frames;n++){
    const {body}=read(n);
    fx.draw(clearFrame(expected));
    assert.ok(!body.light.some(Boolean));
    for(let i=0;i<body.color.length;i++){
      if(body.color[i]===expected.color[i])continue;
      // Panes.draw uses p.dot for its topmost corner, filed under pixels
      // together with unrelated frost and debris in the production catalog.
      assert.ok(n>=43&&n<=66);
      assert.equal(body.color[i],0xffffffff);
      tips++;
    }
    fx.update(1/fps);
  }
  assert.equal(tips,209);
});

test('standing ice holds its silhouette while the glint crosses, then whites out for two frames',()=>{
  const read=inspectIce(),base=read(15).body.color.slice();
  for(let n=15;n<=36;n++){
    const {body}=read(n);
    assert.ok(body.color.every((v,i)=>(v>>>24)===(base[i]>>>24)));
    assert.equal(body.color.some((v,i)=>v!==base[i]),n>=23);
  }
  assert.ok(read(37).body.color.some((v,i)=>(v>>>24)!==(base[i]>>>24)));
  for(const n of [40,41,42,43]){
    const {original,variant}=read(n,'flash');
    assert.equal(original.color.some((v,i)=>v!==variant.color[i]),n===41||n===42);
  }
});

test('one cue changes only its intended interval and plane, even after backwards seeks',()=>{
  const read=inspectIce();
  const counts={
    face:[92,461,456,0,1068,551,0],edge:[233,756,699,0,533,586,0],
    rim:[360,826,860,803,512,225,0],light:[12051,13087,12997,12157,18092,9213,6097],
    glint:[0,0,47,0,0,0,0],back:[99,403,414,0,0,0,0],flash:[0,0,0,1588,0,0,0]
  };
  const times=[7,18,30,41,43,51,67];
  assert.deepEqual(Object.keys(cues).sort(),Object.keys(counts).sort());
  const active={face:[[3,40],[43,66]],edge:[[3,40],[43,66]],rim:[[3,66]],
    light:[[2,86]],glint:[[23,36]],back:[[5,40]],flash:[[41,42]]};
  for(const n of [...Array(frames).keys(),51,30,7]){
    const {original,body}=structuredClone(read(n));
    const left=image(original);
    for(const key of Object.keys(cues)){
      const sample=read(n,key),f=sample.variant;
      assert.deepEqual(sample.original,original);
      assert.deepEqual(sample.body,body);
      if(key==='light'){
        assert.deepEqual(f.color,original.color);
        assert.ok(!f.light.some(Boolean));
      }else assert.deepEqual(f.light,original.light);
      if(key!=='rim')assert.ok(f.color.every((v,i)=>(v>>>24)===(original.color[i]>>>24)));
      const d=compareRGB(left,image(f));
      assert.equal(!!d.changed,active[key].some(([lo,hi])=>n>=lo&&n<=hi),key+' at '+n);
      if(times.includes(n))assert.equal(d.changed,counts[key][times.indexOf(n)],key+' at '+n);
    }
    assert.deepEqual(read(n).variant,original);
  }
  for(const n of [-1,0.5,NaN,90])assert.throws(()=>read(n),RangeError);
  assert.throws(()=>read(30,'constructor'),RangeError);
});

test('glow outside the coloured pixels and contrast after background compositing are separate measures',()=>{
  const read=inspectIce();
  for(const [n,outside] of [[30,9606],[43,15450]]){
    const {original}=read(n,'light');
    assert.equal(original.light.reduce((sum,v,i)=>sum+Number(!!(v&0xffffff)&&!(original.color[i]>>>24)),0),outside);
  }
  const {original,variant}=read(43,'rim');
  assert.deepEqual(Object.values(backgrounds).map(bg=>compareRGB(image(original,bg),image(variant,bg)).large),[512,512,512,465]);
});

test('glitter counts only exposed candidates, independent of face shading and seek direction',()=>{
  for(const [seed,counts] of [
    [5,[[356,196,15,461,638,653],[325,184,14,456,622,636]]],
    [3,[[392,186,17,554,708,723],[365,174,17,553,700,717]]],
    [17,[[365,181,8,477,647,655],[335,172,8,483,646,654]]],
    [73,[[338,176,11,465,623,634],[309,165,10,459,609,619]]]
  ]){
    const read=inspectIceDetails(seed),reference=inspectIce(seed);
    for(const n of [18,30,18]){
      const {body,original,variant}=reference(n,'face');
      const {stats:s,views}=read(n,'glitter');
      assert.deepEqual(views[0],body);
      assert.ok(views.every(v=>v.light.every(p=>!p)));
      assert.ok(views[1].color.every((v,i)=>v===body.color[i]||v===views[2].color[i]||
        body.color[i]===views[2].color[i]));
      if(seed===5)assert.deepEqual(s.whites,n===18?[237,80,67]:[265,119,107]);
      const deltas=['native','positive','off'].map(glitter=>{
        const {views:[a,b,c]}=read(n,'facets',glitter);
        assert.deepEqual(c,original);
        if(glitter==='native'){
          assert.deepEqual(a,original);
          assert.deepEqual(b,variant);
        }
        assert.deepEqual(a.light,c.light);
        assert.deepEqual(b.light,c.light);
        if(glitter==='off'&&seed===5&&n===30)assert.equal(compareRGB(image(c),image(b)).changed,638);
        return compareRGB(image(a),image(b)).changed;
      });
      assert.deepEqual([s.candidates,s.native,s.positive,...deltas],counts[n===18?0:1]);
    }
  }
});

test('ice detail masks, neutral rim, and unchanged original across the full lifetime',()=>{
  const detail=inspectIceDetails(),native=inspectIce();
  for(let n=0;n<frames;n++){
    const {body,original,variant,stats}=native(n,'rim');
    const {views:[a,b,c],stats:rim}=detail(n,'rimtone');
    assert.deepEqual(a,original);
    assert.deepEqual(c,variant);
    assert.deepEqual(b.light,a.light);
    assert.equal(rim.coverage[0],0);
    if(n===30){
      assert.deepEqual(rim.coverage,[0,648]);
      assert.equal(compareRGB(image(a),image(b)).changed,872);
    }
    const {views:[color,gray,flat],stats:s}=detail(n,'silhouette');
    assert.deepEqual(color,body);
    assert.equal(s.ink,stats.ink);
    for(let i=0;i<color.color.length;i++){
      const alpha=color.color[i]>>>24,v=gray.color[i];
      if((v>>>24)!==alpha||(flat.color[i]>>>24)!==alpha)assert.fail('Changed coverage at '+n);
      if(!alpha)continue;
      if((v&0xffffff)!==(v&255)*0x010101)assert.fail('Tint in grayscale at '+n);
      if((flat.color[i]&0xffffff)!==0xf4c862)assert.fail('Multiple silhouette colours at '+n);
    }
    const glitter=detail(n,'glitter');
    assert.deepEqual(glitter.views[0],body);
    if(n<3||n>40){
      assert.equal(glitter.stats.candidates,0);
      assert.deepEqual(glitter.views[1],body);
      assert.deepEqual(glitter.views[2],body);
    }
  }
  assert.throws(()=>detail(1,'constructor'),RangeError);
  assert.throws(()=>detail(1,'facets','all'),RangeError);
  assert.throws(()=>detail(90,'glitter'),RangeError);
});

test('ice and smoke use the same consecutive-frame colour and occupancy measures',()=>{
  const rows=Array.from(studyMotion(),({first,last,pairs,occupied,alpha,rgb,strong})=>{
    assert.equal(pairs,last-first);
    return [first,last,...[occupied,alpha,rgb,strong].map(v=>Number(v.toFixed(2)))];
  });
  assert.deepEqual(rows,[
    [3,14,26.63,26.63,38.50,38.50],[15,22,0,0,0,0],[23,36,0,0,1.99,1.99],
    [43,66,36.13,36.13,57.43,57.43],[41,67,4.05,14.42,32.54,20.12],
    [84,105,1.61,82.15,87.53,9.96]
  ]);
});

test('late circular vapour persists separately after large panes have disappeared',()=>{
  const fx=createParts(id,{seed:5},['sim-vapour']),frame=materialFrame(id);
  for(let n=0;n<frames;n++){
    if(n>=67){
      fx.draw(clearFrame(frame));
      const occupied=frame.color.reduce((total,v)=>total+Number(!!(v>>>24)),0);
      assert.equal(occupied>0,n<87);
      if(n===67)assert.equal(occupied,874);
      if(n===86)assert.equal(occupied,17);
    }
    fx.update(1/fps);
  }
});
