import test from 'node:test';
import assert from 'node:assert/strict';
import {arena,scenes} from '../tools/material-research/combat-lab.js';
import {pair,pathFor,observedPath,jetKeys,foot} from '../tools/material-research/combat-pair.js';
import {aimHistory,collisionTape} from '../tools/material-research/combat-input.js';
import {fireJet} from '../tools/material-research/fire-jet.js';
import {pieces} from '../qa/a-style/a-combat-jet.mjs';

const seeds=[5,17,53,79];
const same=(a,b)=>['color','light'].every(k=>Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));
const any=f=>f.color.some(c=>c>>>24)||f.light.some(c=>c&0xffffff);

test('all original comparison inputs retain the original left, timing and cleanup',()=>{
  for(const view of Object.keys(scenes))for(const seed of seeds){
    const o={seed,view,life:24,angle:90,wall:true,delay:4,material:'ice'};
    const s=pair(o),ref=arena(o);
    assert.equal(s.length,ref.length);
    assert.equal(s.stop,ref.stop);
    for(const n of [0,s.stop-1,s.stop,s.stop+1,s.length-1]){
      const [a,b]=s.read(n);
      assert.ok(same(a.frame,ref.read(n).frame),view+' '+n);
      assert.deepEqual(a.units,b.units);
      assert.ok(!a.hud&&b.hud);
      if(n===s.length-1)assert.ok(!any(b.frame));
    }
    if(view==='hearth')for(const layer of ['camp','torch','ambient','smoke'])for(const n of [84,118,138]){
      const [a,b]=s.read(n,layer);assert.ok(same(a.frame,b.frame));
    }
  }
});

test('depth depends on feet, not on body centre, and cannot change the floor or break sequence',()=>{
  for(const angle of [45,90])for(const wall of [false,true]){
    const s=pair({view:'zones',angle,wall});
    for(const n of [125,126,127]){
      const [a,b]=s.read(n);
      assert.ok(same(a.frame,b.frame));
      assert.deepEqual(b.units.map(foot),[158,140,140]);
      assert.ok(!any(b.stats.over[0]));
      assert.ok(any(b.stats.over[1]));
      assert.ok(any(b.stats.over[2]));
    }
    const [,floor]=s.read(125,'floor');
    assert.ok(any(floor.frame)&&floor.stats.over.every(f=>!any(f)));
    if(wall){
      const [,behind]=pair({view:'zones',angle,wall,step:'floor'}).read(125);
      assert.equal(behind.above[0].hp,1);
      const [,split]=pair({view:'zones',angle,wall,rank:'cross'}).read(125,'wall');
      assert.deepEqual(split.stats.over.map(any),[false,true,false]);
    }
  }
});

test('the ground cloud moves to y=152 without retouching the original or the independent air cloud',()=>{
  for(const fog of ['ground','air']){
    const [a,b]=pair({view:'volley',fog,step:'feet'}).read(52,'fog');
    if(fog==='air')assert.ok(same(a.frame,b.frame));
    else{
      assert.ok(!same(a.frame,b.frame));
      for(const key of ['color','light']){
        const shift=17*480;
        assert.ok(Buffer.from(a.frame[key].buffer,0,(a.frame[key].length-shift)*4)
          .equals(Buffer.from(b.frame[key].buffer,shift*4)));
      }
    }
  }
});

test('order changes occlusion, not the combined alpha, and extra rapid fading is optional',()=>{
  const order=pair({view:'volley',step:'front'}),full=pair({view:'volley'}),fade=pair({view:'volley',step:'reduce'});
  for(const n of [36,45,46,55,56,65,66,70]){
    const [a,b]=order.read(n);
    assert.equal(a.stats.hits,Math.min(4,1+Math.floor((n-36)/10)));
    assert.equal(b.stats.hits,a.stats.hits);
    assert.equal(b.stats.follow,a.stats.follow);
    for(let i=0;i<a.frame.color.length;i++)if(a.frame.color[i]||b.frame.color[i])
      assert.equal(a.frame.color[i]>>>24,b.frame.color[i]>>>24);
    if([45,55,65].includes(n)){
      assert.ok(a.stats.head.blocked>0);
      assert.equal(b.stats.head.blocked,0);
    }
  }
  for(const n of [0,35,36,41])assert.ok(same(full.read(n)[1].frame,fade.read(n)[1].frame));
  assert.ok(!same(full.read(45)[1].frame,fade.read(45)[1].frame));
  const stages=[full,pair({view:'volley',step:'add'})].map(s=>s.read(45)[1].frame);
  assert.ok(!same(...stages));
  assert.deepEqual(stages[0].color,stages[1].color);
  for(const life of [24,60])for(const rate of [0,2,3]){
    const v=pair({view:'volley',life,rate});
    for(const [j,n] of v.arrivals.entries()){
      assert.equal(v.read(n-1)[1].stats.hits,j);
      assert.equal(v.read(n)[1].stats.hits,j+1);
    }
    assert.ok(!any(v.read(v.length-1)[1].frame));
  }
});

test('972 input combinations preserve runtime verdicts and late delivery uses the observed leading pole',()=>{
  let cases=0,provisional=0,held=0;
  for(const result of ['auto','cancel','miss'])for(const distance of [60,140,212])
    for(const speed of [180,240,360])for(const cadence of ['even','jitter'])for(const delay of [0,2,4])
      for(const moving of [false,true])for(const count of [1,2,3]){
        const o={result,distance,speed,cadence,delay,moving,count},t=collisionTape(o);
        const track=pathFor(o,t);
        cases++;
        assert.equal(t.hits,Number(result==='auto'));
        assert.equal(t.duplicate.reason,'duplicate-event');
        assert.equal(t.late.reason,'terminated-generation');
        assert.equal(t.ended.endReason,{auto:'hit',miss:'expired',cancel:'cancelled'}[result]);
        assert.equal(t.final.activeBodies+t.final.activeTrails+t.final.activeImpacts+t.final.activeProjectiles,0);
        if(t.contact){
          assert.deepEqual(track.wait.point,t.contact);
          assert.deepEqual(track.at(t.stop),t.contact);
          assert.equal(track.center(t.stop).x+16,t.contact.x);
          assert.ok(track.wait.n<=t.stop);
        }else if(result==='miss')assert.ok(!track.wait);
        else if(track.wait){provisional++;if(track.wait.n<t.stop)held++}
      }
  assert.deepEqual([cases,provisional,held],[972,33,18]);
});

test('no future signals, including delayed cancels, can change pre-delivery motion',()=>{
  const input={view:'signal',delay:4};
  const tape=collisionTape(input);
  assert.equal(tape.stop,33);
  assert.equal(tape.at(33).x,344);
  assert.equal(tape.contact.x,300);
  const short=observedPath(240,tape.targets,29);
  const longer=observedPath(240,tape.targets,36);
  assert.deepEqual(longer.poses.slice(0,30),short.poses);
  for(const material of ['lightning','ice','fire']){
    const s=pair({...input,material});
    assert.deepEqual(s.path.center(32),{x:284,y:135});
    assert.equal(s.path.center(33).x,284);
    for(const layer of ['front','wake'])assert.ok(any(s.read(33,layer)[1].frame));
    for(const delay of [0,2,4]){
      const hit=pair({...input,delay,distance:60,speed:360,material});
      const cancel=pair({...input,delay,distance:60,speed:360,material,result:'cancel'});
      const n=cancel.stop-1;
      assert.ok(same(hit.read(n)[1].frame,cancel.read(n)[1].frame));
      const end=cancel.stop+(material==='ice'?4:3);
      assert.ok(!any(cancel.read(end,'wake')[1].frame));
      assert.ok(!any(cancel.read(end,'front')[1].frame));
      assert.ok(!any(hit.read(hit.stop+18,'wake')[1].frame));
    }
  }
});

test('rapid turns interpolate fuel only, keeping glow, detached smoke and fixed references',()=>{
  const fixed=pair({view:'jet',aim:'fixed'});
  for(const n of [68,80,239,278]){
    const [a,b]=fixed.read(n);assert.ok(same(a.frame,b.frame));
  }
  for(const keys of Object.values(jetKeys)){
    const a=aimHistory(keys),b={...a,bridge:true};
    const first=fireJet(5,a),next=fireJet(5,b);
    let old=0,revised=0;
    for(let n=68;n<=80;n++){
      const x=first.read(n,'flame','second'),y=next.read(n,'flame','second');
      assert.deepEqual(x.light,y.light);
      old+=pieces(x,a.pose(n)).perimeter;revised+=pieces(y,b.pose(n)).perimeter;
    }
    if(keys===jetKeys.reverse)assert.ok(revised<old);
    for(const n of [72,80,264,278,296])assert.ok(same(first.read(n,'ash','second'),next.read(n,'ash','second')));
    const s=pair({view:'jet',keys});
    for(const n of [72,264,278,296]){
      const [before,after]=s.read(n,'smoke');
      assert.ok(same(before.frame,after.frame));
    }
  }
});
