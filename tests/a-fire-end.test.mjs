import test from 'node:test';
import assert from 'node:assert/strict';
import {endings,paths,fireEndStudy,wakeLife} from '../tools/material-research/fire-end.js';
import {secondFireTrailStudy} from '../tools/material-research/fire-trail-second.js';
import {standalone} from '../tools/material-research/combinations/forms.js';
import {render} from '../tools/material-research/combinations/render.js';
import {coolingBurst} from '../tools/material-research/aerial-burst.js';

const seeds=[53,5,17,79,3,73,0,4294967295];
const clear=f=>!f.color.some(Boolean)&&!f.light.some(Boolean);
const count=f=>f.color.filter(Boolean).length;
function samePixels(f,ref){
  const dx=(f.w-ref.w)/2,dy=(f.h-ref.h)/2;
  for(let i=0;i<ref.color.length;i++){
    const j=(Math.floor(i/ref.w)+dy)*f.w+i%ref.w+dx;
    if(ref.color[i]!==f.color[j]||((ref.light[i]^f.light[j])&0xffffff))
      assert.fail('Mismatch at '+i);
  }
}
function inBounds(f){
  for(const plane of [f.color,f.light]){
    assert.ok(!plane.subarray(0,f.w).some(Boolean)&&!plane.subarray(-f.w).some(Boolean));
    for(let i=0;i<plane.length;i+=f.w)assert.equal(plane[i]||plane[i+f.w-1],0);
  }
}

test('all three event streams share each move through the endpoint, only a hit starts an impact',()=>{
  const positions={normal:[36,348,135],near:[5,120,135],turn:[24,244,78],bend:[42,348,135]};
  for(const path of paths){
    const {stop,states}=fireEndStudy(53,path);
    for(const [j,reason] of endings.entries()){
      const seq=states[reason],last=seq[stop];
      assert.deepEqual([stop,last.x,last.y],positions[path]);
      assert.deepEqual(seq.slice(0,stop),states.hit.slice(0,stop));
      assert.deepEqual(last.sample,states.hit[stop].sample);
      assert.equal(last.reason,['hit','expired','cancelled'][j]);
      assert.ok(seq.slice(stop).every(f=>!f.active&&f.x===last.x&&f.y===last.y));
      assert.equal(seq.filter(f=>f.impact).length,reason==='hit'?60:0);
      assert.ok(seq.filter(f=>f.impact).every((f,n)=>f.impact.age===n&&f.impact.x===last.x&&f.impact.y===last.y));
      assert.equal(seq[stop+20].trails,0);
    }
  }
});

test('both projectile surfaces, including curved flight, match the untouched trail comparison before release',()=>{
  for(const path of ['normal','bend']){
    const ref=secondFireTrailStudy(53,path);
    for(const orb of ['flow','original']){
      const s=fireEndStudy(53,path,orb);
      for(let n=0;n<s.stop;n++){
        const all=s.read(n);
        samePixels(all,ref.read(n,'trail2',orb)[1]);
        samePixels(s.read(n,'expire','wake'),ref.read(n,'trail2',false)[1]);
        assert.deepEqual(all,s.read(n,'cancel'));
      }
    }
  }
});

test('hit tests keep both impact drawings at native size and speed independent of the detached wake',()=>{
  const s=fireEndStudy(53),burst=coolingBurst(53,{rise:14,delay:0});
  for(let age=0;age<60;age++){
    const n=s.stop+age;
    const a=s.read(n,'hit','effect'),b=s.read(n,'hit','effect','cool',true);
    samePixels(a,burst(age));
    if(age<34)samePixels(b,render(standalone('burst','fire',53,age)));
    else assert.ok(clear(b));
    inBounds(a);
    assert.deepEqual(s.read(n,'hit','wake'),s.read(n,'hit','wake','cool',true));
  }
  assert.ok(clear(s.read(s.length-1,'hit')));
});

test('released flames cool in place, never respawn and clear both planes on their own clocks',()=>{
  for(const seed of seeds)for(const path of paths){
    const s=fireEndStudy(seed,path);
    for(const reason of endings){
      const sample=age=>s.read(s.stop+age,reason,'wake');
      const first=sample(0);
      assert.ok(count(first)>100);
      const columns=new Set();
      first.color.forEach((c,i)=>{if(c)columns.add(i%first.w)});
      for(const t of [1,3,5,10,11,14,15,16,20]){
        const f=sample(t);
        if(t>=wakeLife[reason])assert.ok(clear(f));
        else{
          assert.ok(count(f)<=count(first));
          f.color.forEach((c,i)=>{if(c)assert.ok(columns.has(i%f.w))});
        }
        inBounds(f);
      }
      assert.ok(clear(s.read(s.length-1,reason)));
      assert.deepEqual(sample(0),first);
    }
  }
});

test('a cancelled shot loses the body immediately, both expiring surfaces keep warm colours without flashing',()=>{
  for(const seed of seeds)for(const orb of ['flow','original']){
    const s=fireEndStudy(seed,'normal',orb);
    assert.ok(clear(s.read(s.stop,'cancel','effect')));
    assert.ok(clear(s.read(s.stop+5,'cancel')));
    const start=s.read(s.stop,'expire','effect');
    const hot=start.color.filter(c=>(c>>>8&255)>140&&c>>>24).length;
    assert.ok(hot>140);
    assert.ok(count(start)>count(s.read(s.stop+5,'expire','effect')));
    for(const age of [0,1,5,11,12,15]){
      const f=s.read(s.stop+age,'expire','effect');
      assert.equal(f.color.includes(0xffffffff),false);
      if(age>=12)assert.ok(clear(f));
    }
    assert.ok(clear(s.read(s.stop+15,'expire')));
  }
});

test('cut, uniform fade and independent cooling are isolated controls',()=>{
  const s=fireEndStudy(17,'turn');
  const n=s.stop+4;
  const cut=s.read(n,'expire','wake','cut');
  const fade=s.read(n,'expire','wake','fade');
  const cool=s.read(n,'expire','wake','cool');
  assert.ok(clear(cut));
  assert.ok(fade.color.some(c=>c&&(c>>>24)<255));
  assert.ok(cool.color.every(c=>!c||c>>>24===255));
  assert.ok(count(cool)<count(fade));
  for(const style of ['cut','fade','cool']){
    assert.deepEqual(s.read(s.stop-1,'expire','all',style),s.read(s.stop-1,'hit'));
    assert.deepEqual(s.read(n,'expire','effect',style),s.read(n,'expire','effect'));
  }
  assert.deepEqual(s.read(n,'expire','wake','cool'),cool);
});

test('ending samples reject unknown input and are reproducible across seeks',()=>{
  const s=fireEndStudy(0),a=s.read(38);
  s.read(92);
  s.read(0);
  assert.deepEqual(a,s.read(38));
  assert.notDeepEqual(a,fireEndStudy(17).read(38));
  for(const args of [[-1],[1,'miss'],[0,'turn','bad']])assert.throws(()=>fireEndStudy(...args),RangeError);
  for(const args of [[-1],[s.length],[2,'contact'],[1,'hit','none'],[0,'hit','wake','unknown']])
    assert.throws(()=>s.read(...args),RangeError);
});
