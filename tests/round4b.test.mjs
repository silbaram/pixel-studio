import test from 'node:test';
import assert from 'node:assert/strict';
import {Rng} from '../upstream/src/core/index.js';
import {composite} from '../upstream/src/core/fx.js';
import {inspectFrame} from '../src/core/runtime.js';
import {studies,motionClip} from '../tools/material-research/studies.js';
import {refinedClip} from '../tools/material-research/refinements.js';
import {makeTrials,clipFor,report} from '../tools/material-research/round4b.js';
import {makeTrials as first} from '../tools/material-research/round4.js';

const game=frame=>composite(frame,new Uint8ClampedArray(frame.w*frame.h*4),0x221710,1);
function trials(seed){
  const rng=new Rng(seed);
  return makeTrials('compare',()=>rng.next());
}

test('round 4 take 2 keeps two matched seeds and one identical pair per material',()=>{
  for(let seed=1;seed<=35;seed++){
    const rows=trials(seed);
    assert.equal(rows.length,9);
    assert.deepEqual(rows,trials(seed));
    assert.ok(rows.every(t=>t.take===2&&t.condition==='game'&&t.kind==='compare'));
    for(const [material,s] of Object.entries(studies)){
      const set=rows.filter(t=>t.material===material);
      const diff=set.filter(t=>t.type==='study');
      assert.deepEqual(diff.map(t=>t.seed).sort(),[s.seed,s.other].sort());
      assert.deepEqual(diff.map(t=>t.left).sort(),['base','change']);
      assert.ok(diff.every(t=>t.left!==t.right));
      assert.equal(set.filter(t=>t.type==='same'&&t.left===t.right).length,1);
    }
  }
  assert.throws(()=>clipFor(first('compare')[0]),/Invalid take/);
  assert.throws(()=>report({},first('compare')),/Invalid comparison/);
});

test('second take preserves ties and non-detections without counting controls or inventing choices',()=>{
  const rows=trials(19);
  for(const t of rows){
    if(t.type==='same')Object.assign(t,{answer:'different',preference:'left'});
    else if(t.left==='base')t.answer='same';
    else Object.assign(t,{answer:'different',preference:t.material==='ice'?'tie':'left'});
  }
  const data=report({mode:'compare'},rows);
  assert.equal(data.schema,'pixel-studio/material-review@4');
  assert.equal(data.take,2);
  assert.deepEqual(data.decisions,{});
  for(const [id,r] of Object.entries(data.summary.comparison)){
    assert.equal(r.same,'different');
    assert.equal(r.missed,1);
    assert.equal(r.detected,1);
    assert.equal(r.base,0);
    assert.equal(r.change,id==='ice'?0:1);
    assert.equal(r.tie,id==='ice'?1:0);
    assert.ok(!('hold' in r));
  }
});

for(const [name,s] of Object.entries(studies)){
  test(name+' · synced, repeatable and visible at game scale for both study seeds',()=>{
    for(const t of trials(23).filter(t=>t.material===name)){
      const clip=clipFor(t);
      assert.equal(clip.length,s.frames);
      if(t.type==='same'){
        for(const [a,b] of clip)assert.deepEqual(a,b);
        continue;
      }
      const baseline=motionClip(name,t.seed,'base'),again=refinedClip(name,t.seed);
      const changed=[];
      for(const [i,row] of clip.entries()){
        const [a,b]=t.left==='base'?row:[row[1],row[0]];
        assert.deepEqual(a,baseline[i]);
        assert.deepEqual(b,again[i]);
        assert.deepEqual([a.w,a.h,a.ox,a.oy],[b.w,b.h,b.ox,b.oy]);
        const info=inspectFrame(b,'color');
        assert.ok(info.colorPixels>0&&info.edgePixels===0);
        const result=game(b);
        if(game(a).some((n,k)=>result[k]!==n))changed.push(i+s.start);
        if(name==='fire'||name==='smoke')assert.deepEqual(a.light,b.light);
        if(name==='fire'){
          // The column is the only modified source pass.
          for(let y=0;y<a.h;y++){
            const k=y*a.w;
            assert.ok(!a.color.subarray(k,k+a.w).some((v,x)=>
              (Math.abs(x-92)>48||y>232)&&v!==b.color[k+x]));
          }
        }
        if(name==='ice'&&i<18)assert.deepEqual(a,b);
        if(name==='smoke')assert.ok(a.color.every((c,k)=>(c>>>24)===(b.color[k]>>>24)));
      }
      const firstChange=name==='ice'?18:s.start;
      assert.deepEqual(changed,Array.from({length:s.start+s.frames-firstChange},(_,i)=>firstChange+i));
    }
  });
}
