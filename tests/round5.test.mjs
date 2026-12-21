import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare} from '../tools/material-research/combinations/trial-frames.js';
import {collect} from '../tools/material-research/combinations/collect.mjs';
import {schedule,questions,revision,report,itinerary,display,validateSession} from '../tools/material-research/combinations/trial-plan.js';

const person=(slot=1,orderSeed=200+slot)=>({role:'external',prior:'no',slot,orderSeed});
const changed=t=>t.clips[0].version==='primary';
const clipKey=c=>[c.material,c.shape,c.version,c.seed].join('/');
const images=new Map();
async function hash(c){
  if(!images.has(clipKey(c)))images.set(clipKey(c),(await prepare(c)).id);
  return images.get(clipKey(c));
}
async function simulate(profile,overrides={}){
  const plan=schedule(profile),responses=[];
  const state={profile,responses,revision,current:{loops:0,resumes:0},replays:[]};
  for(let i=0;i<itinerary(plan,responses).length;i++){
    const t=itinerary(plan,responses)[i];
    const c=t.clips[0];
    const answer=overrides[t.kind]??(t.kind==='first'?c.material:t.kind==='same'?'same':'different');
    const row={answer,loops:1,resumes:0,note:'',images:await Promise.all(t.clips.map(hash))};
    if(answer==='different')for(const key of questions(t))row[key]=key==='natural'?'left':'right';
    responses.push(row);
  }
  return state;
}

test('six reversed allocations, seed pairing, one exposure per combination and balanced sides',()=>{
  const expected=[['fire','ice'],['electric','smoke'],['fire','electric'],['ice','smoke'],['fire','smoke'],['ice','electric']];
  const sides={},orders=new Set();
  for(let slot=1;slot<=6;slot++){
    const {main,inner}=schedule(person(slot));
    assert.deepEqual(main,schedule(person(slot)).main);
    assert.equal(main.length,18);
    const first=main.slice(0,12),pairs=main.slice(12);
    assert.ok(first.every(t=>t.kind==='first'&&t.clips.length===1));
    assert.equal(new Set(first.map(t=>clipKey(t.clips[0]).split('/').slice(0,2).join('/'))).size,12);
    assert.deepEqual(first.filter(changed).map(t=>t.clips[0].material).sort(),expected[slot-1].sort());
    assert.ok(main.every(t=>t.clips.every(c=>c.seed===[53,5,79][Math.floor((slot-1)/2)]&&c.version!=='inner')));
    assert.equal(inner.clips.filter(c=>c.version==='inner'&&c.material==='fire').length,1);
    assert.equal(pairs.filter(t=>t.kind==='same').length,1);
    assert.equal(pairs.filter(t=>t.kind==='check').length,1);
    assert.equal(pairs.filter(t=>t.kind==='compare').length,4);
    for(const t of pairs){
      assert.equal(t.clips[0].frames,t.clips[1].frames);
      if(t.kind!=='compare')continue;
      const [a,b]=t.clips;
      assert.equal(a.material,b.material);assert.equal(a.shape,b.shape);
      assert.notEqual(a.version,b.version);
      assert.equal(a.shape,a.material==='fire'?'trail':'burst');
      sides[a.material]=(sides[a.material]??0)+Number(a.version==='base');
    }
    orders.add(first.map(t=>t.clips[0].material+t.clips[0].shape).join());
  }
  assert.equal(orders.size,6);
  assert.deepEqual(sides,{fire:3,ice:3,electric:3,smoke:3});
  assert.notDeepEqual(schedule(person(1,555)),schedule(person(1,777)));
  for(const n of [0,7,1.5,'2'])assert.throws(()=>schedule(person(n)));
});

test('the displayed 1× monochrome clips are visible, distinguishable, and account for duplicate seeds',async()=>{
  const clips=new Map();
  for(const slot of [1,2,3,4,5,6]){
    const {main,inner}=schedule(person(slot));
    for(const t of [...main,inner]){
      for(const c of t.clips)clips.set(clipKey(c),c);
    }
  }
  assert.equal(clips.size,51);
  const distinct={};
  for(const [key,c] of clips){
    const output=await prepare(c);
    images.set(key,output.id);
    const label=key.split('/').slice(0,3).join('/');
    (distinct[label]??=new Set()).add(output.id);
    for(let f=0;f<c.frames;f++){
      const bytes=output.frame(f);
      assert.equal(bytes.length,176*144*4);
      let visible=false;
      for(let i=0;i<bytes.length;i+=4){
        if(bytes[i]!==bytes[i+1]||bytes[i]!==bytes[i+2]||bytes[i+3]!==255)assert.fail(key);
        if(bytes[i]!==22)visible=true;
      }
      assert.ok(visible,key+' '+f);
    }
  }
  const same=['ice/orb/base','smoke/orb/base','smoke/trail/base'];
  for(const [key,set] of Object.entries(distinct))assert.equal(set.size,same.includes(key)?1:3,key);
  assert.equal(display.gap,6);
  assert.equal(display.fps,30);
  assert.equal(display.light,false);
});

test('only detected fire comparisons schedule C, control errors hold ratings and preserve first answers',async()=>{
  const s=await simulate(person());
  const output=report(s);
  assert.equal(output.trials.at(-1).kind,'followup');
  assert.equal(output.summary.comparisons.length,5);
  const same=output.trials.find(t=>t.kind==='same').clips;
  assert.equal(same[0].previousPlays,same[1].previousPlays);
  assert.equal(output.summary.pairStatus,'usable');
  assert.ok(output.summary.first.every(r=>r.outcome==='match'));
  for(const t of output.summary.comparisons){
    const [left,right]=output.trials[t.number-1].clips;
    assert.equal(t.ratings.natural,left.version);
    assert.equal(t.ratings[t.shape==='trail'?'direction':'timing'],right.version);
  }
  const index=output.trials.findIndex(t=>t.kind==='compare'&&t.clips[0].material==='fire');
  for(const answer of ['same','unsure']){
    const second=structuredClone(s);
    second.responses.pop();
    const {loops,images,resumes}=second.responses[index];
    second.responses[index]={answer,loops,images,resumes,note:''};
    assert.equal(report(second).trials.length,18);
  }
  for(const overrides of [{check:'same'},{check:'unsure'},{same:'different'},{same:'unsure'}]){
    const failed=report(await simulate(person(),overrides));
    assert.equal(failed.summary.pairStatus,'hold');
    assert.ok(failed.summary.comparisons.every(c=>!Object.keys(c.ratings).length));
    assert.deepEqual(failed.summary.first,output.summary.first);
    assert.equal(failed.trials[index].response.natural,'left');
  }
  const incomplete=structuredClone(s);
  incomplete.responses.length=10;
  assert.throws(()=>report(incomplete));
  incomplete.responses[0].answer='same';
  assert.throws(()=>validateSession(incomplete));
  delete s.responses[index].direction;
  assert.throws(()=>report(s));
});

test('file aggregation rejects duplicate slots, altered answers and stale frames, excludes review and replays',async()=>{
  const files=[];
  for(let slot=1;slot<=6;slot++)files.push(report(await simulate(person(slot),slot===3?{check:'unsure'}:{})));
  const review=await simulate({...person(),role:'maker'});
  review.replays.push({number:1,mode:'mono',image:review.responses[0].images[0],observations:[{answer:'unsure',still:0,loops:2}]});
  files.push(report(review),report(await simulate({...person(),prior:'yes'})));
  const copy=JSON.parse(JSON.stringify(files));
  const summary=await collect(copy);
  assert.deepEqual(summary.participants,[1,2,3,4,5,6]);
  assert.deepEqual(summary.excluded,{review:1,exposed:1});
  assert.deepEqual(summary.held,[3]);
  assert.equal(summary.first['fire/trail/base'].match,3);
  assert.equal(summary.first['fire/trail/primary'].match,3);
  assert.equal(summary.first['fire/orb/base'].match,6);
  assert.equal(summary.pairs['fire/trail/inner'].detected.different,5);
  assert.equal(summary.repeatClips.filter(list=>list.length===6).length,3);
  await assert.rejects(collect([copy[0],copy[0]]),/중복/);
  copy[0].trials[1].response.answer='unsure';
  await assert.rejects(collect([copy[0]]));
  review.responses[0].images[0]='f'.repeat(64);review.replays=[];
  await assert.rejects(collect([report(review)]),/영상 불일치/);
});
