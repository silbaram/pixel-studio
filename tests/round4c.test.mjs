import test from 'node:test';
import assert from 'node:assert/strict';
import {Rng} from '../upstream/src/core/index.js';
import {composite} from '../upstream/src/core/fx.js';
import {inspectFrame} from '../src/core/runtime.js';
import {motionClip,studies} from '../tools/material-research/studies.js';
import {refinedClip} from '../tools/material-research/refinements.js';
import {drift,panelsFor} from '../tools/material-research/take3.js';
import {makeTrials as earlier} from '../tools/material-research/round4b.js';
import {makeTrials,clipFor,report} from '../tools/material-research/round4c.js';

function trials(seed){
  const rng=new Rng(seed);
  return makeTrials('compare',()=>rng.next());
}

test('take 3 records which baseline was used and balances both sides across seeds',()=>{
  for(let seed=1;seed<=32;seed++){
    const rows=trials(seed);
    assert.deepEqual(rows,trials(seed));
    assert.equal(rows.length,9);
    for(const [name,s] of Object.entries(studies)){
      const block=rows.filter(t=>t.material===name);
      const study=block.filter(t=>t.type==='study');
      assert.ok(block.every(t=>t.take===3&&t.reference===(name==='fire'?'source':'take2')));
      assert.deepEqual(study.map(t=>t.seed).sort(),[s.seed,s.other].sort());
      assert.deepEqual(study.map(t=>t.left).sort(),['base','change']);
      assert.ok(study.every(t=>t.left!==t.right));
      assert.equal(block.filter(t=>t.type==='same'&&t.left===t.right).length,1);
    }
  }
  assert.throws(()=>clipFor(earlier()[0]),/Invalid third/);
  assert.throws(()=>report({},earlier()),/Invalid third/);
});

test('motion and appearance can disagree and identical controls never count as votes',()=>{
  const rows=trials(53);
  for(const t of rows){
    if(t.type==='same')Object.assign(t,{answer:'different',preference:'left',trait:'right'});
    else if(t.left==='base')t.answer='same';
    else Object.assign(t,{answer:'different',preference:'right',trait:'left'});
  }
  const data=report({mode:'compare'},rows);
  assert.equal(data.schema,'pixel-studio/material-review@5');
  assert.equal(data.take,3);
  for(const r of Object.values(data.summary.comparison)){
    assert.equal(r.detected,1);
    assert.equal(r.missed,1);
    assert.equal(r.base,1);
    assert.equal(r.change,0);
    assert.deepEqual(r.trait,{base:0,change:1,tie:0,unsure:0});
  }
  const t=rows.find(x=>x.type==='study');
  t.answer='different';
  t.preference='tie';
  t.trait='unsure';
  const r=report({},[t]).summary.comparison[t.material];
  assert.equal(r.tie,1);
  assert.equal(r.trait.unsure,1);
  delete t.trait;
  assert.throws(()=>report({},[t]),/Missing trait/);
});

test('only two smoke centres change and both rejoin the second take',()=>{
  const original=Array.from({length:8},(_,i)=>({cx:i,cy:-i,r:i+8,opacity:.7,turn:i*.3}));
  const before=structuredClone(original);
  const moved=new Set();
  for(let f=0;f<37;f++){
    const next=drift(original,f);
    if(f<=4||f>=32)assert.deepEqual(next,original);
    next.forEach(({cx,cy,...rest},i)=>{
      const {cx:x,cy:y,...fixed}=before[i];
      assert.deepEqual(rest,fixed);
      if(cx!==x||cy!==y)moved.add(i);
    });
  }
  assert.deepEqual([...moved],[4,5]);
  assert.deepEqual(original,before);
});

const paint=f=>composite(f,new Uint8ClampedArray(f.w*f.h*4),0x221710,1);
for(const [name,s] of Object.entries(studies)){
  test(name+' · both seeds reproduce the displayed pair, with changes confined to the intended region and time',()=>{
    for(const t of trials(9).filter(t=>t.material===name)){
      const frames=clipFor(t);
      assert.equal(frames.length,s.frames);
      if(t.type==='same'){
        assert.ok(frames.every(([a,b])=>a===b));
        continue;
      }
      const {clips:[base,third,reference]}=panelsFor(name,t.seed);
      const source=motionClip(name,t.seed,'base'),second=refinedClip(name,t.seed);
      const changed=[];
      for(const [i,row] of frames.entries()){
        const [a,b]=t.left==='base'?row:[row[1],row[0]];
        assert.deepEqual(base[i],name==='fire'?source[i]:second[i]);
        assert.deepEqual(reference[i],name==='fire'?second[i]:source[i]);
        assert.deepEqual(a,base[i]);
        assert.deepEqual(b,third[i]);
        assert.deepEqual([b.w,b.h,b.ox,b.oy],[a.w,a.h,a.ox,a.oy]);
        const info=inspectFrame(b,'color');
        assert.ok(info.colorPixels>0&&info.edgePixels===0);
        const pixels=paint(b);
        if(paint(a).some((v,k)=>pixels[k]!==v))changed.push(i+s.start);
        if(name==='fire'){
          assert.deepEqual(a.light,b.light);
          assert.ok(a.color.every((c,k)=>{
            if(c===b.color[k])return true;
            const x=k%a.w+a.ox,y=-Math.floor(k/a.w)-a.oy;
            return (c>>>24)===(b.color[k]>>>24)&&Math.abs(x+.5)>=2&&y>=12&&y<=120;
          }));
        }
        if(name==='smoke'&&(i<=4||i>=32)||name==='ice'&&i<18)assert.deepEqual(a,b);
      }
      if(name==='fire')assert.equal(changed.length,45);
      if(name==='ice')assert.deepEqual(changed,Array.from({length:21},(_,j)=>18+j));
      if(name==='smoke')assert.ok(changed.length>=24&&changed.every(n=>n>4&&n<32));
    }
  });
}
