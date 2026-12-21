import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrame,createFx} from '../upstream/src/core/fx.js';
import * as camp from '../upstream/src/fx/fire/campfire.js';
import * as torch from '../upstream/src/fx/fire/torch.js';
import {drift} from '../upstream/src/fx/fire/_lib.js';
import {secondFireTrailStudy} from '../tools/material-research/fire-trail-second.js';
import {hearthStudy,foot,loop,stop,travel} from '../tools/material-research/fire-hearth.js';

const seeds=[53,5,17,79,3,73,0,4294967295];
const pixels=a=>a.reduce((total,v)=>total+!!v,0);
const diff=(a,b)=>a.reduce((total,v,i)=>total+(v!==b[i]),0);
const root=f=>f.color.subarray(foot[1]*f.w,(foot[1]+1)*f.w);
const last=f=>f.color.findLastIndex(Boolean);
function checkEdges(f){
  for(const a of [f.color,f.light]){
    assert.equal(a.subarray(0,f.w).some(Boolean)||a.subarray(-f.w).some(Boolean),false);
    for(let i=0;i<a.length;i+=f.w)assert.equal(a[i]||a[i+f.w-1],0);
  }
}

test('width changes only the foot parameter, without props, particles or ground light',()=>{
  for(const seed of seeds){
    const s=hearthStudy(seed,'width');
    for(let n=0;n<loop;n++){
      const [wide,narrow]=s.read(n);
      assert.deepEqual(wide.light,narrow.light);
      for(const [f,w] of [[wide,27],[narrow,9]]){
        assert.equal(pixels(root(f)),w);
        assert.equal(root(f).findIndex(Boolean),foot[0]-(w-1)/2);
        assert.equal(Math.floor(last(f)/f.w),foot[1]);
        checkEdges(f);
      }
    }
    assert.deepEqual(s.read(34,90),s.read(34,0));
  }
});

test('the stationary loop is preheated and its seam is within ordinary frame changes',()=>{
  for(const seed of seeds){
    const s=hearthStudy(seed,'still');
    const first=s.read(0);
    let prev=first;
    const changes=[[],[]];
    for(let n=1;n<loop;n++){
      const pair=s.read(n);
      for(const j of [0,1]){
        changes[j].push(diff(prev[j].color,pair[j].color));
        checkEdges(pair[j]);
      }
      prev=pair;
    }
    for(const j of [0,1]){
      const seam=diff(prev[j].color,first[j].color);
      assert.ok(seam>=Math.min(...changes[j])&&seam<=Math.max(...changes[j]));
    }
    assert.deepEqual(s.fixed.draw(loop,4),first[1]);
    assert.deepEqual(s.read(0),first);
  }
});

test('only the grounded fire projects a contact patch, keeping its rising silhouette',()=>{
  const s=hearthStudy(53,'still');
  const [left,right]=s.read(32,0);
  const bottom=f=>Math.floor(last(f)/f.w);
  let previous=bottom(left);
  for(const angle of [15,30,45,60,90]){
    const [campfire,torch]=s.read(32,angle);
    assert.deepEqual(torch,right);
    assert.ok(bottom(campfire)>=previous);
    previous=bottom(campfire);
    const high=(foot[1]-13)*left.w;
    assert.deepEqual(campfire.color.subarray(0,high),left.color.subarray(0,high));
    checkEdges(campfire);
  }
  assert.ok(previous>=foot[1]+10);
});

test('the supported foot follows the preview track while the tip lags, then returns upright',()=>{
  for(const seed of seeds){
    const s=hearthStudy(seed,'move'),m=s.moving;
    assert.equal(m.x(travel[0]),-60);
    assert.equal(m.x(travel[1]),60);
    assert.ok(m.tip(57)-m.x(57)<-14);
    assert.ok(Math.abs(m.tip(99)-m.x(99))<9);
    for(let n=0;n<stop;n++){
      const [left,right]=s.read(n);
      if(n<=travel[0])for(const key of ['color','light']){
        for(let i=0;i<right.h;i++){
          const row=i*right.w;
          assert.deepEqual(left[key].subarray(row+60,row+right.w),right[key].subarray(row,row+right.w-60));
        }
      }
      assert.equal(pixels(root(right)),9);
      assert.equal(root(right).findIndex(Boolean),foot[0]+Math.round(m.x(n))-4);
      checkEdges(right);
    }
  }
});

test('detached motion carries the release velocity and never samples later torch positions',()=>{
  const {fixed,moving}=hearthStudy(53,'move');
  for(const smoke of [true,false]){
    const before=fixed.particles(40).find(q=>q.smoke===smoke&&q.birth>19&&q.birth<30);
    const released=moving.particles(40).find(q=>q.smoke===smoke&&q.birth===before.birth);
    assert.ok(Math.abs(released.px-before.px+60)<1e-9);
    assert.ok(Math.abs(released.vx-before.vx)<1e-9);
    assert.equal(released.py,before.py);
    const q=moving.particles(61).find(q=>q.smoke===smoke&&q.birth>=52);
    const atBirth=moving.particles(q.birth).find(p=>p.smoke===smoke&&p.birth===q.birth);
    assert.ok(atBirth.vx>30);
    const [x,y]=drift(atBirth.px,atBirth.py,atBirth.vx,atBirth.vy,(61-q.birth)/30,0,smoke?-16:-25,3.3,1.2);
    assert.equal(q.px,x);
    assert.equal(q.py,y);
    assert.ok(q.py<atBirth.py);
  }
});

test('end shuts the feed, releases nothing new, then cools the flame and clears both planes',()=>{
  for(const seed of seeds){
    const s=hearthStudy(seed,'move');
    const bright=s.read(stop,30,'flame')[1];
    const dying=s.read(stop+10,30,'flame')[1];
    assert.ok(pixels(bright.color)>pixels(dying.color)&&pixels(dying.color)>0);
    assert.ok(pixels(bright.light)>pixels(dying.light));
    assert.ok(s.moving.particles(146).some(q=>q.smoke));
    let clear=0;
    for(let n=stop;n<s.length;n++){
      assert.ok(s.moving.particles(n).every(q=>q.birth<stop&&q.k>0&&q.k<=1));
      const f=s.read(n)[1];
      if(f.color.some(Boolean)||f.light.some(Boolean))clear=n+1;
      checkEdges(f);
    }
    assert.ok(clear>=150&&clear<=stop+52);
    assert.deepEqual(s.read(stop,30,'flame')[1],bright);
    assert.deepEqual(s.read(150)[1],s.read(150,30,'ash')[1]);
    assert.equal(pixels(s.read(s.length-1)[1].color),0);
  }
});

function assertInset(actual,ref,x,y){
  for(const key of ['color','light'])for(let j=0;j<ref.h;j++){
    const i=(j+y)*actual.w+x;
    assert.deepEqual(actual[key].subarray(i,i+ref.w),ref[key].subarray(j*ref.w,(j+1)*ref.w));
  }
}
test('unaltered native originals and the comparison flight keep their own clocks',()=>{
  for(const [view,mod] of [['camp',camp],['torch',torch]]){
    const s=hearthStudy(53,view);
    for(const n of [0,47,s.length-1]){
      const frame=createFrame(...mod.meta.size),[x,y]=mod.meta.origin;
      const fx=createFx(mod,{seed:53,x,y});
      fx.update(n/30);
      fx.draw(frame);
      assertInset(s.read(n)[0],frame,foot[0]-x,foot[1]-y);
    }
  }
  const s=hearthStudy(53,'contrast'),shot=secondFireTrailStudy(53);
  assert.equal(s.length%shot.length,0);
  assert.equal(s.length%loop,0);
  for(let n=0;n<shot.length;n++){
    const [ambient,attack]=s.read(n);
    assertInset(attack,shot.read(n,'trail2','flow')[1],48,8);
    assert.equal(ambient.color.includes(0xffffffff),false);
    assert.ok(attack.color.includes(0xffffffff));
  }
  assert.deepEqual(s.read(116)[1],s.read(8)[1]);
});

test('invalid input fails explicitly and changing seed changes the drawing',()=>{
  const s=hearthStudy(5,'width');
  assert.notDeepEqual(s.read(1),hearthStudy(17,'width').read(1));
  assert.throws(()=>hearthStudy(-1),RangeError);
  assert.throws(()=>hearthStudy(53,'fake'),RangeError);
  assert.throws(()=>s.read(loop),RangeError);
  assert.throws(()=>s.read(0,91),RangeError);
  assert.throws(()=>s.read(0,0,'fake'),RangeError);
});
