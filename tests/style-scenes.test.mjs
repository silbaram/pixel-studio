import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectFrame} from '../src/core/runtime.js';
import {effects,optionsFor,sequence} from '../tools/style-scenes/sequence.js';
import {renderStudy} from '../tools/style-scenes/render.js';
import {originalStrike} from '../tools/style-scenes/original.js';

const styles=['detail','retro'];
const at=(frame,x,y)=>frame.color[(frame.h/2+y)*frame.w+frame.w/2+x]>>>24;
const empty=frame=>!inspectFrame(frame).bounds;

for(const id of Object.keys(effects))test(id+' · both styles use the same runtime events and leave both planes clear',()=>{
  for(const scenario of optionsFor(id))for(const seed of [5,73]){
    const clip=sequence(id,scenario,seed);
    assert.ok(clip.marks.length>0&&clip.marks.every(m=>m.at<clip.finish));
    const contacts=clip.states.filter(s=>s.events.some(e=>e.type==='contact'));
    assert.deepEqual(contacts.map(s=>s.n),clip.contact===undefined?[]:[clip.contact]);
    for(const s of clip.states){
      assert.equal(s.stats.rejected,0);
      if(scenario==='miss'||scenario==='cancel')assert.notEqual(s.impact?.eventType,'contact');
      if(s.n>=clip.finish){
        assert.ok(!s.body&&!s.impact&&!s.trailCount&&!s.stats.activeProjectiles);
      }
      for(const style of styles){
        const frame=renderStudy(s,style);
        const {bounds,clipped,lightPixels}=inspectFrame(frame);
        const label=[id,seed,scenario,style,s.n].join('/');
        if(s.n>=clip.finish)assert.equal(bounds,null,label);
        if(clip.marks.some(m=>m.at===s.n))assert.ok(bounds,label);
        if(!bounds)continue;
        assert.ok(!clipped,label);
        assert.ok(frame.light.every((v,i)=>!v||!frame.color[i]),label);
        if(style==='retro'){
          assert.equal(lightPixels,0);
          for(let y=bounds.y;y<bounds.y+bounds.height;y+=2)for(let x=bounds.x;x<bounds.x+bounds.width;x+=2){
            const c=frame.color,k=y*frame.w+x;
            if(c[k]!==c[k+1]||c[k]!==c[k+frame.w]||c[k]!==c[k+frame.w+1])assert.fail(label);
          }
        }
        const angle=s.angle*Math.PI/180;
        for(const x of [bounds.x,bounds.x+bounds.width])for(const y of [bounds.y,bounds.y+bounds.height]){
          const dx=x-frame.w/2,dy=y-effects[id].pivot;
          const X=s.point.x+dx*Math.cos(angle)-dy*Math.sin(angle);
          const Y=s.point.y+dx*Math.sin(angle)+dy*Math.cos(angle);
          assert.ok(X>0&&X<480&&Y>0&&Y<216,label);
        }
      }
    }
  }
});

test('a short flight can interrupt ignition and a long flight loops without delaying the flash',()=>{
  const normal=sequence('fireball'),near=sequence('fireball','near'),far=sequence('fireball','far');
  assert.deepEqual([near.contact,normal.contact,far.contact],[5,36,66]);
  for(const style of styles){
    const take=(c,n,opts)=>renderStudy(c.states[n],style,opts);
    assert.ok(inspectFrame(take(normal,2)).bounds.width<inspectFrame(take(normal,18)).bounds.width);
    assert.deepEqual(take(far,18),take(far,54));
    for(const clip of [normal,near,far]){
      assert.ok(clip.states[clip.contact-1].body);
      assert.deepEqual(clip.states[clip.contact].point,clip.states[0].target);
      assert.equal(clip.states[clip.contact].age,0);
      assert.deepEqual(take(clip,clip.contact),take(normal,normal.contact));
      assert.ok(at(take(clip,clip.contact),0,0));
      assert.ok(inspectFrame(take(clip,clip.contact,{compact:true})).colorPixels<
        inspectFrame(take(clip,clip.contact)).colorPixels);
    }
  }
});

test('the shield repeats without a seam and changes only near the confirmed contact for four frames',()=>{
  const {states,contact}=sequence('shield');
  const miss=sequence('shield','miss');
  for(const style of styles){
    const draw=n=>renderStudy(states[n],style);
    assert.deepEqual(draw(12),draw(36));
    for(let n=12;n<contact;n++){
      const f=draw(n);
      for(let y=-18;y<19;y++)for(let x=-9;x<=9;x++)if(at(f,x,y))assert.fail('centre is opaque');
    }
    for(let n=contact;n<contact+4;n++){
      const hit=draw(n),normal=renderStudy(miss.states[n],style);
      assert.notDeepEqual(hit.color,normal.color);
      for(const key of ['color','light'])assert.ok(hit[key].every((v,i)=>i%hit.w>=hit.w/2||v===normal[key][i]));
    }
    assert.deepEqual(draw(contact+4),renderStudy(miss.states[contact+4],style));
  }
});

test('lightning leaves a gap before contact, then strikes the same socket twice',()=>{
  const {states,contact}=sequence('lightning');
  for(const style of styles){
    const draw=(n,opts)=>renderStudy(states[n],style,opts);
    const bridge=frame=>frame.color.subarray(98*176,99*176).some(Boolean);
    for(let n=0;n<contact;n++)assert.ok(!bridge(draw(n)));
    for(const offset of [0,1,6,7]){
      const active=draw(contact+offset);
      assert.ok(at(active,0,42)&&bridge(active));
      assert.notDeepEqual(active.color,draw(contact+offset,{hand:true}).color);
    }
    assert.ok(!draw(contact+4).color.subarray(0,64*176).some(Boolean));
    assert.ok(!draw(contact+10).color.subarray(0,64*176).some(Boolean));
  }
  const ref=originalStrike(5,23);
  assert.ok(!empty(ref));
  assert.deepEqual(ref,originalStrike(5,23));
});

test('ice grows, shatters and falls, while smoke spreads before rising',()=>{
  const ice=sequence('ice'),smoke=sequence('smoke');
  for(const style of styles){
    const stats=(clip,n)=>inspectFrame(renderStudy(clip.states[n],style));
    assert.ok(stats(ice,16).bounds.height>stats(ice,2).bounds.height*2);
    assert.ok(stats(ice,20).bounds.height<stats(ice,16).bounds.height);
    assert.ok(stats(ice,35).bounds.y>stats(ice,27).bounds.y);
    assert.ok(stats(smoke,4).bounds.width>stats(smoke,0).bounds.width*1.5);
    assert.ok(stats(smoke,17).bounds.y<stats(smoke,4).bounds.y);
    assert.ok(stats(smoke,33).colorPixels<stats(smoke,17).colorPixels);
  }
});

test('invalid scene selectors and seeds cannot produce a preview',()=>{
  assert.throws(()=>sequence('constructor'));
  assert.throws(()=>sequence('ice','near'));
  assert.throws(()=>sequence('fireball','normal',-1));
  assert.throws(()=>renderStudy(sequence('fireball').states[0],'unknown'));
});
