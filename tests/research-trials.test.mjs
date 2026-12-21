import test from 'node:test';
import assert from 'node:assert/strict';
import {composite} from '../upstream/src/core/fx.js';
import {inspectFrame} from '../src/core/runtime.js';
import {candidate,charge,gapThreshold} from '../tools/electric-study/bolt.js';
import {clipFor,makeTrials,summarize,report,conditions,seedPool,materials,nativeSize,frames,pauseFrames}
  from '../tools/material-research/trials.js';

test('five balanced sources and blind pairs use different seeds, balanced positions and identical controls',()=>{
  assert.equal(makeTrials('identify').length,5);
  assert.equal(makeTrials('compare').length,20);
  assert.throws(()=>makeTrials('other'));
  for(const random of [()=>0,()=>.5,()=>.99999,Math.random]){
    const trials=makeTrials('all',random);
    assert.equal(trials.length,25);
    const single=trials.slice(0,5),seeds=single.map(t=>t.seed);
    assert.equal(new Set(seeds).size,5);
    assert.equal(new Set(single.map(t=>t.target)).size,5);
    assert.ok(single.every(t=>t.condition==='mono'&&t.kind==='identify'));
    assert.ok(trials.every(t=>![5,17,73].includes(t.seed)));
    const sets=conditions.map(condition=>{
      const pairs=trials.slice(5).filter(t=>t.condition===condition);
      assert.equal(pairs.length,10);
      const ids=new Set(pairs.map(t=>t.seed));
      assert.equal(ids.size,3);
      for(const seed of ids){
        assert.ok(!seeds.includes(seed));
        const different=pairs.filter(t=>t.seed===seed&&t.left!==t.right);
        assert.deepEqual(different.map(t=>t.left).sort(),['gap','keep']);
      }
      assert.deepEqual(pairs.filter(t=>t.left===t.right).map(t=>t.left).sort(),['gap','gap','keep','keep']);
      return pairs.map(t=>[t.seed,t.left,t.right].join('/')).sort();
    });
    assert.deepEqual(sets[0],sets[1]);
  }
});

test('all source clips fit without resampling or blank tails, with the stronger flame in view',()=>{
  assert.equal(pauseFrames,6);
  assert.equal(frames,45);
  for(const m of materials){
    if(m.id==='fire/flame-pillar')assert.ok(m.start<=59&&m.start+frames>59);
    for(const seed of seedPool){
      const clip=clipFor({kind:'identify',...m,seed});
      assert.equal(clip.length,frames);
      assert.notEqual(clip[0][0].color,clip[1][0].color);
      for(const [i,[frame]] of clip.entries()){
        const label=m.id+' '+seed+' '+(i+m.start);
        assert.ok(frame.w<=nativeSize&&frame.h<=nativeSize,label);
        const {colorPixels,edgePixels}=inspectFrame(frame,'color');
        assert.ok(colorPixels>0,label);
        assert.equal(edgePixels,0,label);
      }
    }
  }
});

function visible(frame,mono){
  const pixels=composite(frame,new Uint8ClampedArray(frame.w*frame.h*4),0x221710,mono?0:1);
  if(!mono)return pixels;
  return Uint8Array.from(frame.color,(_,i)=>Math.round(
    .2126*pixels[i*4]+.7152*pixels[i*4+1]+.0722*pixels[i*4+2]));
}

test('only the eight weak channel frames differ, and only at ink pixels, with no change to visible halos',()=>{
  const expected=[25,29,30,31,34,40,42,44];
  assert.deepEqual(Array.from({length:22},(_,i)=>i+23).filter(n=>charge(n).k<gapThreshold),expected);
  for(const seed of seedPool){
    const clip=clipFor({seed,kind:'compare',start:12,left:'keep',right:'gap'});
    let changed=[];
    for(const [i,[a,b]] of clip.entries()){
      const n=i+12;
      assert.equal(inspectFrame(a).edgePixels+inspectFrame(b).edgePixels,0);
      if(!expected.includes(n)){
        assert.deepEqual(a,b);
        continue;
      }
      const trunk=candidate(seed,n,{surface:false,forks:false});
      for(let j=0;j<a.color.length;j++){
        if(a.color[j]===b.color[j]&&a.light[j]===b.light[j])continue;
        // Previously opaque channel pixels can reveal the halo underneath.
        assert.ok(trunk.color[j]&&a.color[j]!==b.color[j],seed+' / '+n+' / '+j);
      }
      for(const mono of [false,true])assert.notDeepEqual(visible(a,mono),visible(b,mono));
      changed.push(n);
    }
    assert.deepEqual(changed,expected);
    for(const n of [0,11,57,60,70,89])assert.deepEqual(candidate(seed,n),candidate(seed,n,{gaps:true}));
  }
});

test('identical pairs do not count as preferences, and ties, misses and uncertainty stay separate',()=>{
  const pair={kind:'compare',condition:'mono',left:'keep',right:'gap'};
  const rows=[
    {...pair,answer:'different',preference:'left'},
    {...pair,left:'gap',right:'keep',answer:'different',preference:'right'},
    {...pair,answer:'different',preference:'right'},
    {...pair,answer:'different',preference:'tie'},
    {...pair,answer:'same'},
    {...pair,answer:'unsure'},
    {...pair,left:'gap',answer:'different',preference:'left'},
    {...pair,right:'keep',answer:'unsure'},
    {...pair,left:'gap',answer:'same'},
    {...pair,condition:'game',answer:'same'},
    {kind:'identify',target:'물',answer:'물'},
    {kind:'identify',target:'불',answer:'모르겠음'}
  ];
  const output=JSON.parse(JSON.stringify(report({mode:'all'},rows)));
  assert.equal(output.schema,'pixel-studio/material-review@2');
  assert.deepEqual(output.results,rows);
  assert.deepEqual(output.summary.identification,{total:2,correct:1,unsure:1});
  assert.deepEqual(output.summary.comparison[0],{
    condition:'mono',controls:3,matched:1,falseAlarms:1,controlUnsure:1,
    different:6,detected:4,missed:1,unsure:1,keep:2,gap:1,tie:1
  });
  assert.equal(output.summary.comparison[1].missed,1);
  assert.throws(()=>summarize([{...pair,answer:'different'}]));
});
