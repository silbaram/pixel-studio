import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fireJet,nozzle,width,height,loop,turn,stop,last} from '../tools/material-research/fire-jet.js';

const seeds=[53,5,17,79,3,73];
const empty=f=>!f.color.some(Boolean)&&!f.light.some(Boolean);

test('approved right-hand jet preserves all 337 frames of color and additive light',()=>{
  // Recorded from the full second comparison before registering the guide.
  const digest=createHash('sha256');
  assert.equal(last,336);
  for(const seed of seeds){
    const study=fireJet(seed);
    for(let n=0;n<=last;n++){
      const frame=study.read(n,'all','second');
      digest.update(frame.color);
      digest.update(frame.light);
    }
  }
  assert.equal(digest.digest('hex'),'f6140b48a8926b17411a36739911c9a39503bfeab193e28dc7f93e69174a2a35');
});

// Count 8-connected flame patches. Exclude sparks, smoke, light and tiny
// specks. The boundary test below verifies a clear border for this fill.
function patches(f){
  const a=f.color.slice(),sizes=[];
  for(let i=0;i<a.length;i++)if(a[i]){
    const queue=[i];
    a[i]=0;
    for(const j of queue)for(const dy of [-width,0,width])for(const dx of [-1,0,1]){
      const k=j+dy+dx;
      if(a[k]){a[k]=0;queue.push(k)}
    }
    if(queue.length>=8)sizes.push(queue.length);
  }
  return sizes;
}

test('original and first jet retain pre-revision color and light at the review marks',()=>{
  const digest=createHash('sha256');
  for(const seed of seeds){
    const s=fireJet(seed);
    for(const n of [0,8,96,191,206,230,239,248,264,272,278,288,296,325]){
      for(const f of s.pair(n))for(const a of [f.color,f.light])digest.update(a);
    }
    assert.throws(()=>s.read(96,'flame','unknown'),RangeError);
  }
  assert.equal(digest.digest('hex'),'895ea72b5ca13c0fbe4ff816b615e873eaea73bd8569bbb1484c2d6c68e5b579');
});

test('ignition, steady spray and initial upward sweep retain the entire first flame',()=>{
  for(const seed of seeds){
    const s=fireJet(seed);
    for(let n=0;n<=206;n++){
      assert.deepEqual(s.read(n,'flame','second'),s.read(n,'flame'));
    }
    assert.deepEqual(s.read(loop,'all','second'),s.read(turn,'all','second'));
    for(let n=80;n<loop;n++)assert.deepEqual(s.read(n,'all','second'),s.read(n+loop,'all','second'));
  }
});

test('the downward hook cools earlier without snapping the stream to the new pose',()=>{
  for(const seed of seeds){
    const s=fireJet(seed);
    let oldPeak=0,peak=0;
    for(let n=230;n<=248;n++){
      const q=nozzle(n);
      const old=s.read(n,'flame'),next=s.read(n,'flame','second');
      oldPeak=Math.max(oldPeak,q.y-Math.floor(old.color.findIndex(Boolean)/width));
      peak=Math.max(peak,q.y-Math.floor(next.color.findIndex(Boolean)/width));
      assert.ok(next.color[Math.round(q.y)*width+Math.round(q.x)]);
      assert.deepEqual(next,s.read(n,'flame','motion'));
      assert.deepEqual(old,s.read(n,'flame','cooling'));
      if(n===239){
        let above=0,count=0;
        for(let i=0;i<next.color.length;i++)if(next.color[i]&&i%width-q.x>=85){
          above+=q.y-Math.floor(i/width);
          count++;
        }
        assert.ok(q.angle>0&&above/count>5);
      }
    }
    assert.ok(peak<oldPeak-20&&peak>40);
  }
});

test('cooling breaks up residual fuel over time, including the seed 5 and 53 close-ups',()=>{
  for(const seed of seeds){
    const s=fireJet(seed);
    let oldSplit=0,split=0,lastFlame=0;
    for(let n=272;n<=294;n++){
      const before=s.read(n,'flame'),after=s.read(n,'flame','second');
      assert.deepEqual(after,s.read(n,'flame','cooling'));
      assert.deepEqual(before,s.read(n,'flame','motion'));
      if(after.color.some(Boolean))lastFlame=n;
      if(n>288)continue;
      const a=patches(before),b=patches(after);
      if(n===278){
        assert.equal(a.length,1);
        assert.ok(b.length>=2&&Math.max(...b)<a[0]*.7);
      }
      if(a.length>=2)oldSplit++;
      if(b.length>=2)split++;
    }
    assert.ok(split>=10&&split>oldSplit);
    assert.ok(lastFlame>=288&&lastFlame<stop+30);
    assert.ok(empty(s.read(stop+30,'flame','second')));
    assert.ok(!empty(s.read(300,'ash','second')));
    assert.ok(empty(s.read(last,'all','second')));
  }
});

test('smoke comparison leaves flames unchanged and the new plume clears every edge',()=>{
  for(const seed of seeds){
    const s=fireJet(seed);
    assert.notDeepEqual(s.read(296,'ash','both'),s.read(296,'ash','second'));
    for(const n of [10,96,239,264,278,290])assert.deepEqual(s.read(n,'flame','both'),s.read(n,'flame','second'));
    for(let n=0;n<=last;n++){
      const f=s.read(n,'all','second');
      for(const a of [f.color,f.light]){
        for(let i=0;i<width;i++)if(a[i]||a[a.length-width+i])assert.fail('top or bottom '+seed+'/'+n);
        for(let j=0;j<height;j++)if(a[j*width]||a[j*width+width-1])assert.fail('left or right '+seed+'/'+n);
      }
    }
  }
});
