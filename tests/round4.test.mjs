import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Rng} from '../upstream/src/core/index.js';
import {composite} from '../upstream/src/core/fx.js';
import {inspectFrame} from '../src/core/runtime.js';
import {inventory} from '../tools/material-research/classify.js';
import {makeTrials,clipFor,conditions,report} from '../tools/material-research/round4.js';
import {studies,motionClip,referenceClip} from '../tools/material-research/studies.js';
import {clipFor as previous} from '../tools/material-research/trials.js';
import {renderStudy} from '../tools/style-scenes/render.js';
import {sequence} from '../tools/style-scenes/sequence.js';

function run(seed,mode='all'){
  const rng=new Rng(seed);
  return makeTrials(mode,()=>rng.next());
}
test('round 4 repeats original frames and randomizes sides with matched and high-contrast controls',()=>{
  assert.equal(run(2,'identify').length,9);
  assert.equal(run(2,'compare').length,12);
  assert.notDeepEqual(run(2),run(3));
  for(let seed=1;seed<=40;seed++){
    const trials=run(seed);
    assert.deepEqual(trials,run(seed));
    assert.equal(trials.length,21);
    const mono=trials.slice(0,5),color=trials.slice(5,9);
    assert.ok(mono.every(t=>t.condition==='mono'));
    assert.ok(color.every(t=>t.condition==='color'));
    assert.deepEqual(Object.fromEntries(color.map(t=>[t.id,t.seed])),{
      'fire/flame-pillar':53,'water/geyser':71,'ice/ice-spikes':79,'explosions/smoke-bomb':61
    });
    assert.ok(Math.abs(mono.findIndex(t=>t.variant==='change')-mono.findIndex(t=>t.target==='불'&&t.variant==='base'))>=2);
    for(const t of color)assert.ok(mono.some(m=>m.id===t.id&&m.start===t.start&&m.seed===t.seed&&m.variant===t.variant));
    for(const material of Object.keys(studies)){
      const pairs=trials.filter(t=>t.material===material);
      assert.deepEqual(pairs.map(t=>t.type).sort(),['hold','same','study','study']);
      const different=pairs.filter(t=>t.type==='study');
      assert.deepEqual(different.map(t=>t.left).sort(),['base','change']);
      assert.deepEqual(different.map(t=>t.right).sort(),['base','change']);
      assert.notEqual(different[0].seed,different[1].seed);
    }
  }
});

test('fire identification preserves the previous seed 53 source and isolates colour before lighting',()=>{
  const clips=run(1,'identify').filter(t=>t.target==='불'&&t.variant==='base');
  assert.equal(clips.length,2);
  const [mono,color]=clips;
  assert.equal(mono.seed,53);
  assert.equal(mono.start,17);
  assert.equal(mono.frames,45);
  assert.deepEqual({...conditions.mono,mono:false},conditions.color);
  assert.equal(conditions.color.unlit,true);
  const frames=clipFor(mono);
  for(const take of [clipFor(color),previous(mono)]){
    assert.equal(take.length,frames.length);
    frames.forEach(([frame],i)=>assert.deepEqual(frame,take[i][0]));
  }
});

test('the nine singles have visible color and pair differences survive game compositing',()=>{
  for(const trial of run(12)){
    const rows=clipFor(trial);
    assert.equal(rows.length,trial.frames);
    if(trial.kind==='identify'){
      for(const [frame] of rows){
        const info=inspectFrame(frame,'color');
        assert.ok(info.colorPixels>0&&info.edgePixels===0);
        assert.ok(frame.w<=264&&frame.h<=264);
      }
      continue;
    }
    const display=f=>composite(f,new Uint8ClampedArray(f.w*f.h*4),0x221710,1);
    let different=0;
    for(const [a,b] of rows){
      assert.deepEqual([a.w,a.h],trial.material==='fire'?[184,256]:[176,144]);
      const right=display(b);
      if(display(a).some((x,i)=>x!==right[i]))different++;
    }
    const expected={fire:45,ice:9,smoke:36};
    assert.equal(different,trial.type==='study'?expected[trial.material]:trial.type==='hold'?15:0);
  }
});

function count(frame,within){
  let sum=0;
  for(let i=0;i<frame.color.length;i++)if(frame.color[i]>>>24&&within(i%frame.w,Math.floor(i/frame.w)))sum++;
  return sum;
}
for(const [name,s] of Object.entries(studies)){
  test(name+' · each motion trial stays visible, preserves the reference and changes only the intended window',()=>{
    for(const seed of [s.seed,s.other]){
      const base=motionClip(name,seed,'base'),changed=motionClip(name,seed,'change');
      const changedFrames=[];
      const seq=name==='fire'?null:sequence(name,'normal',seed);
      for(let n=0;n<base.length;n++){
        const a=base[n],b=changed[n];
        for(const f of [a,b]){
          const {colorPixels,edgePixels}=inspectFrame(f,'color');
          assert.ok(f.w<=264&&f.h<=264&&colorPixels>0);
          assert.equal(edgePixels,0);
        }
        if(seq)assert.deepEqual(a,renderStudy(seq.states[n],'detail'));
        if(a.color.some((c,i)=>c!==b.color[i]))changedFrames.push(n+s.start);
        if(name==='fire'){
          assert.deepEqual(a.light,b.light);
          for(let y=0;y<a.h;y++){
            const i=y*a.w+a.w/2;
            assert.deepEqual(a.color.subarray(i-7,i+8),b.color.subarray(i-7,i+8));
          }
        }
      }
      if(name==='ice'){
        assert.deepEqual(changedFrames,[18,19,20,21,22,23,24,25,26]);
        const center=x=>Math.abs(x-88)<15;
        assert.ok(count(changed[20],center)<count(base[20],center));
      }else if(name==='smoke'){
        const low=(_,y)=>y>=98;
        assert.ok(count(changed[20],low)>count(base[20],low));
        assert.deepEqual(base.at(-1),changed.at(-1));
      }else assert.equal(changedFrames.length,45);
    }
    const ref=referenceClip(name);
    assert.equal(ref.length,s.frames);
    assert.ok(ref.every(f=>f.w<=264&&f.h<=264&&inspectFrame(f,'color').colorPixels>0));
  });
}

test('preferences exclude identical and held controls, undetected changes and uncertain answers',()=>{
  const trials=run(6);
  for(const t of trials){
    if(t.kind==='identify')t.answer=t.target;
    else if(t.type==='study'&&t.left==='base')t.answer='same';
    else Object.assign(t,{answer:'different',preference:'left'});
  }
  const data=report({mode:'all'},trials);
  assert.equal(data.schema,'pixel-studio/material-review@3');
  assert.equal(data.summary.identification.mono.correct,5);
  assert.equal(data.summary.identification.color.correct,4);
  for(const row of Object.values(data.summary.comparison)){
    assert.deepEqual(row,{same:'different',hold:'different',detected:1,missed:1,unsure:0,base:0,change:1,tie:0});
  }
});

test('three-family poster notes cover every pending 1st-stage row exactly once',()=>{
  const notes=readFileSync(new URL('../docs/archive/material-research/FAMILIES-REVIEW.md',import.meta.url),'utf8');
  const expected=inventory().filter(t=>['fire','ice','smoke'].includes(t.family)&&['context','mixed'].includes(t.method))
    .map(({part})=>part.id+'@'+part.poster);
  const actual=[...notes.matchAll(/\[([^\]]+) (\d+)f\]\(.*?\?part=([^)]+)\)/g)].map(([,key,n,part])=>{
    const id=decodeURIComponent(part);
    assert.equal(id.split('#')[1],key);
    return id+'@'+n;
  });
  assert.equal(expected.length,139);
  assert.deepEqual(actual.sort(),expected.sort());
});
