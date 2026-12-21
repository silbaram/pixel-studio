import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {examples,groups,fireExample} from '../docs/design-system/fire-guide-model.js';
import {thirdEndingStudy} from '../tools/material-research/fire-end-third.js';
import {volleyStudy} from '../tools/material-research/fire-volley.js';
import {fireJet} from '../tools/material-research/fire-jet.js';
import {fireZones} from '../tools/material-research/fire-zones.js';
import {secondFireTrailStudy} from '../tools/material-research/fire-trail-second.js';

const approved=['flight','contact','drift','pull','cool','single','repeat','camp','torch','floor','wall','jet'];
test('fire index distinguishes the two orb and A-5 preferences from the twelve approvals',()=>{
  assert.deepEqual(groups.flatMap(([,items])=>items),Object.keys(examples));
  assert.deepEqual(Object.keys(examples).filter(k=>examples[k].status==='기준작'),approved);
  assert.equal(examples.orb.status,'두 표현 선호');
  assert.equal(examples.flame.status,'단독 선호');
  assert.equal(examples.burst.status,'조합 선호');
  for(const {links} of Object.values(examples)){
    assert.ok(links.length>=2);
    for(const [,url] of links)assert.ok(existsSync(new URL('../docs/design-system/'+url.split(/[?#]/)[0],import.meta.url)),url);
  }
  assert.throws(()=>fireExample('constructor',5),RangeError);
});
test('every example has valid marks and can seek from the end back to the first frame',()=>{
  for(const [id,entry] of Object.entries(examples)){
    const clip=fireExample(id,53);
    for(const n of [clip.length-1,0,...(clip.marks??entry.marks).map(([n])=>n)]){
      assert.ok(n>=0&&n<clip.length,id+' '+n);
      const frames=clip.read(n);
      assert.equal(frames.length,id==='orb'?2:1);
      assert.ok(frames.every(f=>f.w*f.h===f.color.length&&f.light));
    }
  }
});
function match(id,seed,read,indices,layer){
  const clip=fireExample(id,seed);
  for(const n of indices){
    const actual=clip.read(n,layer)[0],expected=read(n);
    assert.deepEqual([actual.w,actual.h],[expected.w,expected.h]);
    for(const key of ['color','light']){
      const bytes=v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength);
      assert.ok(bytes(actual[key]).equals(bytes(expected[key])),[id,seed,n,key].join(' '));
    }
  }
}
for(const seed of [53,5,17,79,3,73]){
  test('flight reference matches the entire right panel on both paths for seed '+seed,()=>{
    for(const route of ['normal','bend']){
      const clip=fireExample('flight',seed,route),ref=secondFireTrailStudy(seed,route);
      assert.equal(clip.length,ref.length);
      for(let n=0;n<clip.length;n++){
        assert.deepEqual(clip.read(n)[0],ref.read(n,'trail2','flow','compare')[1]);
        assert.equal(clip.x(n),ref.point(n).x-213);
        assert.equal(clip.y(n),ref.point(n).y-(route==='bend'?107:135));
      }
    }
  });
  test('fire guide uses the approved color and light buffers for seed '+seed,()=>{
    const end=thirdEndingStudy(seed,'normal','flow');
    const stop=[0,19,35,36,37,38,39,45,48,52];
    match('contact',seed,n=>end.readSecond(n,'hit','all'),[...stop,60,81,96]);
    match('drift',seed,n=>end.readSecond(n,'expire','all'),stop);
    match('pull',seed,n=>end.readThird(n,'cancel','all'),stop);
    match('cool',seed,n=>end.readSecond(n,'expire','all'),stop);
    match('cool',seed,n=>end.readSecond(n,'expire','wake'),stop,'wake');
    const once=volleyStudy(seed,'normal','flow',0),rapid=volleyStudy(seed,'normal','flow',3);
    match('single',seed,n=>once.sample(n,'long','all').frame,[0,36,54,64,83,96]);
    match('repeat',seed,n=>rapid.sample(n,'rapid','all').frame,[20,36,43,44,45,46,47,48,56,66,84,90]);
    const zone=fireZones(seed),events=[0,8,30,90,102,113,179,180,190,202,234];
    match('floor',seed,n=>zone.compareFolds(n,45,'all','second')[1],events);
    match('wall',seed,n=>zone.read(n,30,'wall3','all'),events);
    const jet=fireJet(seed);
    match('jet',seed,n=>jet.read(n,'all','second'),[0,6,30,96,191,192,224,239,264,278,296,325,336]);
  });
}
