import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {arena,scenes} from '../tools/material-research/combat-lab.js';
import {aimHistory,commands,collisionTape,bends,width} from '../tools/material-research/combat-input.js';
import {sample,catalog,combinations,unchanged} from '../docs/design-system/catalog-model.js';
import {smokeStudy} from '../tools/material-research/smoke-study.js';
import {thirdEndingStudy} from '../tools/material-research/fire-end-third.js';
import {fireJet,stop} from '../tools/material-research/fire-jet.js';
import {fireZones,floorReference} from '../tools/material-research/fire-zones.js';

const seeds=[5,17,53,79];
const visible=f=>f.color.some(c=>c>>>24)||f.light.some(l=>l&0xffffff);
const same=(a,b)=>['color','light'].every(k=>Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));
function placed(out,source,dx,dy){
  for(const key of ['color','light']){
    const expected=new Uint32Array(out[key].length);
    for(let i=0;i<source[key].length;i++){
      const x=dx+i%source.w,y=dy+Math.floor(i/source.w);
      if(x>=0&&x<out.w&&y>=0&&y<out.h)expected[y*out.w+x]=source[key][i];
    }
    assert.ok(Buffer.from(out[key].buffer).equals(Buffer.from(expected.buffer)),key+' placement');
  }
}

test('six studies preserve 35 selections, deterministic seeks and complete cleanup',()=>{
  assert.equal(Object.keys(catalog).length,35);
  const src=new URL('../docs/combat-research/COMBAT.md',import.meta.url);
  const doc=readFileSync(src,'utf8');
  const ids=[...doc.matchAll(/\x60((?:lightning|ice|fire|smoke)\.\w+)\x60/g)].map(m=>m[1]);
  assert.deepEqual(ids.sort(),Object.keys(catalog).sort());
  for(const [,href] of doc.matchAll(/\]\(([^)]+)\)/g)){
    const url=new URL(href,src);
    assert.ok(existsSync(url),href);
    if(url.pathname.endsWith('combat-lab.html')&&url.search)
      assert.ok(Object.hasOwn(scenes,url.searchParams.get('view')),href);
  }
  assert.deepEqual(combinations.map(c=>c.fire),['single','camp','torch','jet']);
  assert.deepEqual(unchanged,['repeat','floor','wall']);
  assert.equal(Object.keys(scenes).length,6);
  for(const view of Object.keys(scenes))for(const seed of seeds){
    const s=arena({view,seed}),n=s.stop+1;
    const f=s.read(n).frame;
    assert.ok(visible(f),view);
    assert.ok(!visible(s.read(s.length-1).frame),view+' '+seed);
    s.read(0);
    assert.ok(same(f,s.read(n).frame),view+' deterministic');
    assert.throws(()=>s.read(s.length),RangeError);
  }
});

test('single explosion uses the approved complete smoke pass once, rapid has no extra plume',()=>{
  const base=arena({view:'volley',rate:0}),rapid=arena({view:'volley',rate:0,life:24});
  const approved=sample('smoke.burst',5),original=thirdEndingStudy(5);
  // fire-end.html forwards a numeric volley rate to every comparison.
  for(const rate of [0,2,3]){
    const legacy=thirdEndingStudy(5,'normal','flow',rate);
    assert.ok(same(legacy.readSecond(36),original.readSecond(36)));
  }
  for(let age=0;age<60;age++){
    const n=36+age;
    placed(base.read(n,'first').frame,approved.read(age),216,7);
    if(age<24)placed(rapid.read(n,'first').frame,original.readRapid(n),216,7);
  }
  assert.ok(!visible(rapid.read(60,'first').frame));
  assert.ok(!visible(rapid.read(49,'smoke').frame));
  const {units}=base.read(70,'first').stats;
  assert.ok(units[0].hp>.98&&units[0].ink<.4&&units[1].ink>.2&&units[2].ink>.2);
  for(const rate of [2,3]){
    const volley=arena({view:'volley',rate});
    for(let j=0;j<4;j++){
      const n=36+j*30/rate;
      assert.equal(volley.read(n).stats.hits,j+1);
      assert.equal(volley.read(n-1).stats.hits,j);
    }
    assert.equal(volley.read(volley.length-1).stats.fired,4);
  }
});

test('terrain keeps approved camera and wall, camp and torch receive one smoke replacement',()=>{
  const zones=fireZones(17);
  for(const angle of [45,90]){
    const s=arena({view:'zones',wall:true,angle,seed:17});
    const behind=s.read(44,'behind');
    assert.ok(same(behind.ground,s.read(44,'floor').frame));
    assert.ok(same(behind.frame,s.read(44,'wall').frame));
    assert.ok(s.read(44).stats.units[0].ink>behind.stats.units[0].ink);
    for(const n of [89,125,180]){
      placed(s.read(n,'floor').frame,zones.read(n,angle,floorReference),64,12);
      placed(s.read(n,'wall').frame,zones.read(n,angle,'wall3'),136,-22);
    }
    const h=arena({view:'hearth',angle,seed:17});
    for(const [id,x,y] of [['camp',148,43],['torch',95,14]]){
      const src=smokeStudy(id,17);
      for(const n of [56,84,120,138])placed(h.read(n,id).frame,src.read(n,'guide','all',angle)[0],x,y);
    }
  }
});

test('jet preserves fixed reference, translates cooling and separated smoke with the nozzle history',()=>{
  const fixed=arena({view:'jet',aim:'fixed'}),source=sample('smoke.jet',5);
  for(const n of [0,239,264,278,296])placed(fixed.read(n).frame,source.read(n),71,5);
  const track=x=>aimHistory([[0,x,130,0],[65,x+8,137,-10]]);
  const a=smokeStudy('jet',17,{aim:track(100)}),b=smokeStudy('jet',17,{aim:track(130)});
  for(const n of [65,90,265,278,296])placed(b.read(n,'guide')[0],a.read(n,'guide')[0],30,0);
  const x=fireJet(5,aimHistory([[0,115,130,0]])),y=fireJet(5,aimHistory([[0,115,130,0],[100,180,135,-60]]));
  for(const n of [89,99,100])assert.ok(same(x.read(n,'all','second'),y.read(n,'all','second')));
  assert.ok(!same(x.read(111,'all','second'),y.read(111,'all','second')));
  assert.deepEqual(commands('900,0,0,0'),bends);
  const last=aimHistory(bends);
  assert.deepEqual(last.pose(stop),last.pose(stop+30));
  assert.equal(last.width,width);
  const during=aimHistory(commands('0,117,131,0;32,151,116,-26;38,120,140,57'));
  assert.deepEqual(during.pose(38),last.pose(38));
  assert.notDeepEqual(during.pose(39),last.pose(39));
});

test('moving practice targets and real event runtime handle uneven delivery and duplicate packets',()=>{
  for(const result of ['auto','cancel','miss'])for(const distance of [60,140,212])
    for(const speed of [180,240,360])for(const cadence of ['even','jitter'])for(const delay of [0,2,4])
      for(const moving of [false,true])for(const count of [1,2,3]){
        const t=collisionTape({result,distance,speed,cadence,delay,moving,count});
        assert.equal(t.hits,Number(result==='auto'));
        assert.equal(t.ended.endReason,{auto:'hit',cancel:'cancelled',miss:'expired'}[result]);
        assert.ok(t.wait>=delay-1e-7&&t.wait<delay+(cadence==='even'?1:3));
        assert.equal(t.duplicate.reason,'duplicate-event');
        assert.equal(t.late.reason,'terminated-generation');
        assert.equal(t.final.activeBodies+t.final.activeTrails+t.final.activeImpacts+t.final.activeProjectiles,0);
        if(t.hits){
          const p=t.targets(t.eventFrame/30)[t.hitIndex];
          assert.ok(Math.abs(Math.hypot(p.x-t.contact.x,p.y-t.contact.y)-13)<.51);
        }
      }
});

test('no change before delivery, three distinct terminal behaviors, reactive wake has no advance knowledge',()=>{
  for(const material of ['lightning','ice','fire'])for(const seed of seeds){
    const make=(result,smoke='reactive')=>arena({view:'signal',seed,material,result,smoke});
    const hit=make('auto'),cancel=make('cancel'),miss=make('miss'),prior=make('auto','planned');
    const k=cancel.stop-1;
    assert.ok(same(hit.read(k).frame,cancel.read(k).frame)&&same(hit.read(k).frame,miss.read(k).frame));
    assert.ok(same(hit.read(hit.stop-1).frame,miss.read(hit.stop-1).frame));
    assert.ok(!same(hit.read(hit.stop-1,'smoke').frame,prior.read(hit.stop-1,'smoke').frame));
    assert.ok(!same(hit.read(hit.stop).frame,miss.read(hit.stop).frame));
    for(const s of [hit,cancel,miss]){
      assert.ok(visible(s.read(s.stop,'front').frame));
      assert.ok(!visible(s.read(s.length-1).frame));
      assert.ok(!visible(s.read(s.stop+18,'wake').frame));
    }
    const t=cancel.stop+(material==='ice'?4:3);
    for(const layer of ['front','wake'])assert.ok(!visible(cancel.read(t,layer).frame));
    assert.ok(visible(cancel.read(t,'smoke').frame));
  }
});
