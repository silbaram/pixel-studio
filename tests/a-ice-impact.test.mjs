import test from 'node:test';
import assert from 'node:assert/strict';
import * as block from '../upstream/src/fx/ice/ice-shatter.js';
import {createFrame,createFx,clearFrame,painterFor} from '../upstream/src/core/fx.js';
import {standalone} from '../tools/material-research/combinations/forms.js';
import {render} from '../tools/material-research/combinations/render.js';
import {iceImpact} from '../tools/material-research/ice-impact.js';
import {physicalBurst} from '../tools/material-research/ice-burst-second.js';
import {StudyPanes} from '../tools/material-research/ice-probe-source.js';

const seeds=[53,5,17,79,3,73];
function clearEdges({color,w,h}){
  for(let i=0;i<w;i++)if(color[i]||color[w*(h-1)+i])return false;
  for(let i=0;i<h;i++)if(color[i*w]||color[(i+1)*w-1])return false;
  return true;
}

test('ground burst keeps the 5-4 original and leaves the crystal faces clear of frost',()=>{
  for(const seed of seeds){
    const s=iceImpact('burst',seed);
    assert.deepEqual([s.width,s.height,s.ground,s.length,s.fps],[176,144,108,22,30]);
    let maxWhite=0,peak=-1,frost=0;
    for(let n=0;n<s.length;n++){
      const [left,right]=s.read(n);
      assert.deepEqual(left,render(standalone('burst','ice',seed,n)));
      assert.ok(clearEdges(right),[seed,n].join('/'));
      const clean=s.read(n,{mist:false})[1];
      let white=0;
      for(let i=0;i<right.color.length;i++){
        if(right.color[i]===0xffffffff)white++;
        if(clean.color[i]!==right.color[i]){
          assert.ok((clean.color[i]>>>24)<255&&(right.color[i]>>>24)<255);
          frost++;
        }
      }
      if(white>maxWhite){maxWhite=white;peak=n}
    }
    assert.equal(peak,1);
    assert.ok(frost>0);
    assert.notDeepEqual(s.read(1)[1].color,s.read(1,{shine:false})[1].color);
  }
});

test('block recolours the faces without altering native alpha, lights, timing or particle motion',()=>{
  for(const seed of seeds){
    const s=iceImpact('shatter',seed);
    assert.deepEqual([s.width,s.height,s.ground,s.length,s.fps],[224,112,90,84,30]);
    const native=createFx(block,{seed}),f=createFrame(224,112,-68,-90);
    for(let n=0;n<s.length;n++){
      if(n)native.update(1/s.fps);
      native.draw(clearFrame(f));
      const [left,right]=s.read(n);
      assert.deepEqual(left,f);
      assert.deepEqual(left.light,right.light);
      for(let i=0;i<f.color.length;i++){
        if((left.color[i]>>>24)!==(right.color[i]>>>24))assert.fail('Silhouette changed at '+[seed,n,i]);
      }
      if(n===19||n===20)assert.deepEqual(left.color,right.color);
      if([0,5,14,21,26].includes(n))assert.notDeepEqual(left.color,right.color);
    }
    const lit=s.read(5)[1].color.slice();
    assert.notDeepEqual(s.read(5,{shine:false})[1].color,lit);
  }
});

test('round two shares the opening and preserves both shorter references without looping them',()=>{
  const first=iceImpact('burst',53),s=iceImpact('burst2',53);
  assert.deepEqual([s.width,s.height,s.ground,s.length,s.fps,s.referenceLength],[176,144,108,54,30,22]);
  for(let n=0;n<22;n++){
    const [orig,v1]=first.read(n);
    const [left,v2]=s.read(n);
    assert.deepEqual(left,v1);
    if(n<2)assert.deepEqual(v1,v2);
    const [reference,again]=s.read(n,{original:true});
    assert.deepEqual(reference,orig);
    assert.deepEqual(v2,again);
  }
  const [ended,tail]=s.read(25);
  assert.ok(!ended.color.some(Boolean)&&!ended.light.some(Boolean));
  assert.ok(tail.color.some(Boolean));
  assert.notDeepEqual(s.read(17,{mist:false})[1].color,s.read(17)[1].color);
  assert.notDeepEqual(s.read(1,{shine:false})[1].color,s.read(1)[1].color);
});

test('second burst draws rebounds above the floor, then clears the whole stage',t=>{
  // Observe actual paint calls. A solver that bounces only after a sprite
  // shrinks to zero must not pass this test.
  const draw=StudyPanes.prototype.draw;
  let seen,bounced,skidded;
  t.mock.method(StudyPanes.prototype,'draw',function(p,...args){
    for(const q of this.list){
      seen.add(q);
      if(q.rest&&Math.abs(q.vx)>8)skidded.add(q);
      if(!q.hits||q.vy>=0||this.seat(q)>=-.5||bounced.has(q))continue;
      const layer=createFrame(176,144,-88,-108);
      const only=Object.create(this);
      only.list=[q];
      draw.call(only,painterFor(layer),...args);
      if(layer.color.filter(c=>c>>>24>=128).length>=4)bounced.add(q);
    }
    return draw.call(this,p,...args);
  });
  for(const seed of seeds){
    seen=new Set();bounced=new Set();skidded=new Set();
    const s=iceImpact('burst2',seed);
    let area=0;
    for(let n=0;n<s.length;n++){
      const f=s.read(n)[1];
      assert.ok(clearEdges(f),[seed,n].join('/'));
      if(n===2)area=f.color.filter(c=>c>>>24>=128).length;
      if(n===17)assert.ok(f.color.filter(c=>c>>>24>=128).length>area*.2);
      if(n===53)assert.ok(!f.color.some(Boolean)&&!f.light.some(c=>c&0xffffff));
    }
    assert.ok(seen.size>=24&&bounced.size>0&&skidded.size>0);
    for(const q of seen)assert.ok(q.rest||q.hits>0,'A piece vanished before contact');
  }
});

test('round three keeps the second take and spreads visible debris across the ring after it fades',()=>{
  for(const seed of seeds){
    const previous=iceImpact('burst2',seed),pair=iceImpact('burst3',seed);
    assert.equal(pair.length,previous.length);
    for(let n=0;n<pair.length;n++){
      const [left,right]=pair.read(n);
      assert.deepEqual(left,previous.read(n)[1]);
      if(n<2)assert.deepEqual(left,right);
      assert.ok(clearEdges(right),[seed,n].join('/'));
      if(n===1||n===25){
        const [same,off]=pair.read(n,n===1?{shine:false}:{mist:false});
        assert.deepEqual(left,same);
        assert.notDeepEqual(right.color,off.color);
      }
      if(n===36){
        // Count solid remnants only. A wide patch of frost or a shadow
        // around a single row of shards would give a false positive.
        const dry=pair.read(n,{mist:false})[1];
        const rows=new Set();
        dry.color.forEach((c,i)=>{
          if(c>>>24>=128)rows.add(Math.floor(i/dry.w)-pair.ground);
        });
        assert.ok(rows.size>=16&&Math.min(...rows)<=-8&&Math.max(...rows)>=8,'seed '+seed);
      }
      if(n===pair.length-1)assert.ok(!right.color.some(Boolean)&&!right.light.some(c=>c&0xffffff));
    }
  }
});

test('side view only changes the ring, spreading along the second take’s floor',()=>{
  for(const seed of seeds){
    const pair=iceImpact('burstSide',seed),reference=physicalBurst(seed);
    const radius=[];
    for(let n=0;n<pair.length;n++){
      const [left,right]=pair.read(n);
      assert.deepEqual(left,reference(n));
      if(n>=17){
        assert.deepEqual(right,left);
        continue;
      }
      // Compare with the same scene minus the ring, including any light
      // that becomes visible when its covering pixels are removed.
      const bare=reference(n,{impactRing(){}});
      let extent=0;
      for(let i=0;i<right.color.length;i++){
        if(right.color[i]===bare.color[i]&&right.light[i]===bare.light[i])continue;
        const y=Math.floor(i/right.w)-pair.ground;
        assert.ok(y>=0&&y<=3);
        extent=Math.max(extent,Math.abs(i%right.w-right.w/2));
      }
      assert.ok(extent<=31);
      radius.push(extent);
    }
    assert.ok(radius[2]>0&&radius[2]<radius[5]&&radius[5]<radius[9]);
    assert.equal(radius[9],31);
  }
});

test('ring elevation keeps the second take, full horizontal spread and clearance at every angle',()=>{
  const s=iceImpact('burstAngle',53),original=physicalBurst(53);
  const bare=physicalBurst(53,{frameHeight:s.height});
  for(let n=0;n<s.length;n++){
    const [left,right]=s.read(n,{angle:90});
    const flat=original(n);
    for(const channel of ['color','light']){
      assert.deepEqual(left[channel].subarray(0,flat[channel].length),flat[channel]);
      assert.ok(!left[channel].subarray(flat[channel].length).some(Boolean));
    }
    assert.ok(clearEdges(right));
    if(n>=17)assert.deepEqual(right,left);
  }
  for(const [n,radius] of [[0,48],[12,62]]){
    const blank=bare(n,{impactRing(){}});
    for(let angle=0;angle<=90;angle++){
      const [,frame]=s.read(n,{angle});
      let extent=0,rise=0;
      for(let i=0;i<frame.color.length;i++){
        if(frame.color[i]===blank.color[i]&&frame.light[i]===blank.light[i])continue;
        extent=Math.max(extent,Math.abs(i%frame.w-frame.w/2));
        rise=Math.max(rise,Math.abs(Math.floor(i/frame.w)-s.ground));
      }
      assert.equal(extent,radius);
      assert.ok(Math.abs(rise-radius*Math.sin(angle*Math.PI/180))<=1.01,[n,angle,rise].join('/'));
      assert.ok(clearEdges(frame));
    }
  }
  assert.deepEqual(s.read(8),s.read(8,{angle:2}));
  for(const angle of [-1,91,Infinity,NaN,'2'])assert.throws(()=>s.read(8,{angle}),RangeError);
});

test('ice studies seek, replay and switch settings independently of draw order',()=>{
  for(const key of ['burst','burst2','burst3','burstSide','burstAngle','burstView','shatter']){
    const s=iceImpact(key,0xffffffff);
    const k=key==='burst'?7:26;
    const sample=structuredClone(s.read(k));
    s.read(s.length-1,{mist:false,shine:false});
    s.read(0);
    assert.deepEqual(s.read(k),sample);
    assert.notDeepEqual(iceImpact(key,0).read(k)[1].color,sample[1].color);
    for(const index of [-1,.1,s.length,NaN])assert.throws(()=>s.read(index),RangeError);
  }
  for(const seed of [null,-1,.2,2**32])assert.throws(()=>iceImpact('burst',seed),RangeError);
  assert.throws(()=>iceImpact('constructor'),RangeError);
});
