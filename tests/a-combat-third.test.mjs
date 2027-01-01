import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pair,jetKeys} from '../tools/material-research/combat-pair.js';
import {third,options3,emitter} from '../tools/material-research/combat-third.js';
import {approach,approachTrack,launchLimit,inputFor} from '../tools/material-research/combat-approach.js';
import {regression,smokeProbe,extended} from '../qa/a-style/a-combat-approach.mjs';
import {longestHot} from '../qa/a-style/a-combat-third-jet.mjs';
import {fireJet} from '../tools/material-research/fire-jet.js';
import {aimHistory} from '../tools/material-research/combat-input.js';

const seeds=[5,17,53,79];
const same=(a,b)=>['color','light'].every(k=>Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));
const blank=f=>!f.color.some(Boolean)&&!f.light.some(x=>x&0xffffff);

test('combat rules and trials live separately from reusable drawing principles',()=>{
  const doc=name=>readFileSync(new URL('../docs/'+name,import.meta.url),'utf8');
  const home=doc('combat-research/index.html');
  assert.match(home,/id="combat"/);
  assert.match(home,/id="review"/);
  assert.match(doc('combat-research/combat-third.html'),/검토 중/);
  for(const name of ['catalog.html','COMMON.md','WORKSHEET.md','index.html','README.md']){
    const content=doc('design-system/'+name);
    assert.match(content,/\.\.\/combat-research\//);
    assert.doesNotMatch(content,/combat-(?:lab|pair|third)\.html|id="combat"/);
  }
  assert.match(doc('combat-research/legacy.js'),/location\.search.*location\.hash/);
  for(const step of ['lab','pair','third']){
    assert.ok(home.includes('href="./combat-'+step+'.html"'));
    const legacy=doc('design-system/combat-'+step+'.html');
    assert.ok(legacy.includes('../combat-research/combat-'+step+'.html'));
    assert.match(legacy,/combat-research\/legacy\.js/);
  }
  for(const name of ['README.md','COMBAT-3.md','COMBAT-2.md','COMBAT.md','index.html','combat-lab.html','combat-pair.html','combat-third.html']){
    const file=doc('combat-research/'+name);
    for(const [,path] of file.matchAll(/(?:\]\(|(?:href|src)=")([^"?#)]+)/g)){
      if(!path.includes(':'))assert.ok(doc('combat-research/'+decodeURIComponent(path)).length,path);
    }
  }
});

test('972 actual event-runtime tapes preserve terminal reasons, contact, de-duplication and cleanup',()=>{
  const report=regression();
  assert.deepEqual(report.early,[18,0]);
  assert.deepEqual(report.still,[9,0]);
  assert.deepEqual(report.hold4,[[3,5],[0,0]]);
  assert.deepEqual([report.hits,report.miss,report.cancel],[324,324,324]);
});

test('no future observation or termination mode determines braking, and the sender owns the hit',()=>{
  const s=third();
  assert.equal(s.stop,33);
  assert.equal(s.tape.contact.x,300);
  assert.deepEqual(s.path.poses.slice(28,34).map(p=>p.x),[295,297,298,299,300,300]);
  const targets=t=>{assert.ok(t<=30/30);return s.tape.targets(t)};
  const prefix=approach(240,targets,30,launchLimit(options3));
  assert.deepEqual(prefix.poses,s.path.poses.slice(0,31));
  for(const material of ['fire','lightning','ice']){
    const o={material,distance:60,speed:360,delay:4,moving:false};
    const cancel=third({...o,result:'cancel'}),hit=third(o),miss=third({...o,result:'miss'});
    assert.equal(cancel.stop,7);assert.equal(miss.stop,11);
    assert.equal(cancel.tape.hits+miss.tape.hits,0);
    assert.equal(hit.tape.hits,1);
    for(let n=0;n<cancel.stop;n++){
      assert.ok(same(cancel.read(n)[1].frame,hit.read(n)[1].frame));
    }
    assert.equal(hit.path.center(hit.stop).x+16,hit.tape.contact.x);
    assert.ok(!blank(hit.read(hit.stop,'front')[1].frame));
    assert.ok(!blank(hit.read(hit.stop,'wake')[1].frame));
    assert.ok(blank(cancel.read(cancel.stop+4,'front')[1].frame));
    assert.ok(blank(cancel.read(cancel.stop+4,'wake')[1].frame));
    assert.ok(miss.path.poses.at(-1).x<=153);
    for(const sample of [cancel,miss,hit])assert.ok(blank(sample.read(sample.length-1)[1].frame));
  }
});

test('replica errors, evasion, missing and late packets are separate from ordinary hits',()=>{
  assert.deepEqual(extended(),{late:[108,-5,-1],correct:[108,4,8],dodge:[108,1,3],lost:[9,1,1]});
  for(const scenario of ['dodge','lost','late','correct']){
    const sample=third({scenario}),p=sample.path;
    assert.equal(sample.tape.hits,Number(['late','correct'].includes(scenario)));
    if(p.contact)assert.deepEqual(p.poses.at(-1),p.contact);
    if(scenario==='dodge'){
      assert.equal(p.cleared.why,'departed');
      assert.deepEqual(p.history.slice(p.cleared.n-1,p.cleared.n+2).map(q=>q.velocity),[4,6,8]);
    }
    if(scenario==='lost'){
      assert.equal(p.cleared.why,'budget');
      assert.ok(!p.contact&&p.lost);
      assert.equal(p.stop,38);
    }
    assert.ok(blank(sample.read(sample.length-1)[1].frame));
  }
  for(const material of ['fire','lightning','ice'])for(const distance of [60,212]){
    const o={...options3,distance,speed:360,material,scenario:'lost'};
    const path=approachTrack(o,inputFor(o));
    assert.ok(path.poses.every(p=>p.x<=launchLimit(o)));
  }
});

test('source correction uses observed body rather than raw flight and leaves puff inertia',()=>{
  for(const seed of seeds){
    const o={seed,distance:60,speed:360,moving:false};
    const [previous,corrected]=smokeProbe(o,10),[old,changed]=smokeProbe({...o,step:'drift'},10);
    assert.ok(previous>0&&previous<=5&&corrected<0);
    assert.ok(old>50&&changed<0);
    const s=third(o);
    assert.equal(emitter(s.path,8,'ice').x,s.path.center(8).x-8);
    assert.ok(!blank(s.read(s.stop+2,'smoke')[1].frame));
  }
});

test('second-study reference preserved, planar floor and HUD stay behind and above respectively',()=>{
  for(const angle of [45,90])for(const wall of [false,true])for(const rank of ['normal','cross']){
    const o={view:'zones',angle,wall,rank};
    const old=pair(o),s=third(o);
    for(const n of [125,126,127]){
      const [a,b]=s.read(n);
      const ref=old.read(n)[1];
      assert.ok(a.hud&&b.hud&&same(a.frame,ref.frame)&&same(b.frame,ref.frame));
      assert.ok(a.stats.over.every((f,i)=>same(f,ref.stats.over[i])));
      assert.equal(a.above[0].ink,0);
      assert.ok(b.above[0].ink>0&&b.above[0].ink<.35);
      if(rank==='normal')assert.ok(b.above[2].ink<a.above[2].ink);
    }
    assert.ok(s.read(125,'floor').every(r=>r.stats.over.every(blank)));
  }
});

test('the new option gates attenuation on a live later shot, including the last 24-frame tail',()=>{
  for(const rate of [2,3]){
    const o={view:'volley',rate},s=third(o),old=third({...o,step:'last'});
    assert.equal(s.arrivals.length,4);
    const last=s.arrivals.at(-1);
    for(const n of [36,41,45,last-1,last,last+8,last+12,last+23,s.length-1]){
      const [a,b]=s.read(n),[prior,current]=old.read(n);
      assert.ok(same(b.frame,current.frame));
      if(n<=41||n>=last)assert.ok(same(a.frame,b.frame));
      if(n<last)assert.ok(same(prior.frame,current.frame));
      if(n===last+8)assert.ok(!same(prior.frame,current.frame));
      if(n===45)assert.ok(!same(a.frame,b.frame));
    }
  }
  for(const o of [{rate:0},{life:60}]){
    const s=third({view:'volley',...o});
    const [a,b]=s.read(45);assert.ok(same(a.frame,b.frame));
  }
});

test('unchanged controls agree with the previous right frame; fixed nozzle, smoke, glow and residuals preserved',()=>{
  for(const view of ['flight','hearth','jet']){
    const o={view,aim:'fixed'},s=third(o),prior=pair(o);
    for(const n of [0,18,s.stop-1,s.stop,s.stop+7,s.length-1]){
      const [a,b]=s.read(n);assert.ok(same(a.frame,b.frame)&&same(prior.read(n)[1].frame,b.frame));
    }
  }
  for(const keys of Object.values(jetKeys)){
    const s=third({view:'jet',keys,seed:79});
    for(const n of [68,75,80,130,264,278,296]){
      const [a,b]=s.read(n,'smoke');assert.ok(same(a.frame,b.frame));
      const [x,y]=s.read(n);assert.deepEqual(x.frame.light,y.frame.light);
      if(n>=264)assert.ok(same(x.frame,y.frame));
    }
  }
  const track={...aimHistory(jetKeys.edge),bridge:true};
  const hot=limit=>longestHot(fireJet(79,{...track,limit}).read(130,'flame','second'));
  assert.ok(hot('grain')<hot(undefined)/2);
});
