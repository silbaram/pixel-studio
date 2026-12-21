import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hearthStudy,foot,loop} from '../tools/material-research/fire-hearth.js';
import {fireExample} from '../docs/design-system/fire-guide-model.js';
import {fireInk} from '../tools/material-research/study-paint.js';

const seeds=[53,17,5,79];
const lumen=c=>(c&255)*.2126+((c>>>8)&255)*.7152+((c>>>16)&255)*.0722;
const empty=f=>!f.color.some(Boolean)&&!f.light.some(Boolean);
const changes=(a,b)=>a.color.reduce((sum,c,i)=>sum+(c!==b.color[i]),0);

// Captured from the selected right panels before adding the single views.
test('camp reference keeps the approved color and additive light throughout both timelines',()=>{
  for(const [phase,comparison,detail,digest] of [
    ['hold','campPlus','campGuide','e737bdfa959582f589f3a4e185fd79d9ba2ff1a6e691e65f1079740955465590'],
    ['end','campPlusEnd','campGuideEnd','59740c2e6551dc116f741213255cdc3a1ac8045f5ba6de631a2918ca57362adf']
  ]){
    const hash=createHash('sha256');
    for(const seed of seeds){
      const original=hearthStudy(seed,comparison),guide=fireExample('camp',seed,'normal',phase);
      assert.equal(guide.view,detail);
      assert.equal(guide.once,phase==='end');
      assert.equal(guide.length,original.length);
      assert.ok(guide.marks.every(([n])=>n>=0&&n<original.length));
      for(const angle of [0,30,45,60,75,84,90]){
        for(let n=0;n<original.length;n++){
          const [frame]=guide.read(n,'all',angle);
          assert.deepEqual(frame,original.read(n,angle)[1]);
          hash.update(frame.color).update(frame.light);
        }
      }
    }
    assert.equal(hash.digest('hex'),digest);
  }
});

test('approved torch and original camp II sequences match the pre-overhead captures',()=>{
  const captures={
    torch2:'c1e17cf0241208b1b359f07bb5c3660c629c2f875ed9ba46d58fa003aae33f4a',
    camp2:'e204423d6df6b21abc202cbd342ac9a9841b6418fd4732bd27017c4c07dac46d',
    campEnd:'b87a4142f4f80ae2d3fb0c7e1c8eecddda094fecdce71665c7625a1e80437851'
  };
  for(const [view,digest] of Object.entries(captures)){
    const hash=createHash('sha256');
    for(const seed of seeds){
      const old=hearthStudy(seed,view);
      const current=hearthStudy(seed,{torch2:'guide',camp2:'campPlus',campEnd:'campPlusEnd'}[view]);
      assert.equal(current.length,old.length);
      for(let n=0;n<old.length;n++){
        const approved=old.read(n,90)[1];
        hash.update(approved.color).update(approved.light);
        assert.deepEqual(current.read(n,90)[0],approved);
      }
    }
    assert.equal(hash.digest('hex'),digest,view);
  }
});

// The old crease lay between the support row and the adjacent foreground.
function crease({color,w}){
  let total=0;
  for(let x=-10;x<=10;x++){
    const i=foot[1]*w+foot[0]+x;
    total+=Math.abs(lumen(color[i])-lumen(color[i+w]));
  }
  return total/21;
}
function smoke({color,w}){
  let below=0,peak=0;
  for(let i=0;i<color.length;i++){
    const a=color[i]>>>24;
    if(!a||a===255)continue; // Opaque sparks are separate from translucent smoke.
    if(i>=(foot[1]+1)*w)below+=a/255;
    peak=Math.max(peak,a);
  }
  return {below,peak};
}

test('overhead camp keeps the contact mask, recurring motion and subdued palette without the bright seam',()=>{
  const palette=new Set(fireInk.slice(0,7).map(c=>c>>>0));
  for(const seed of seeds){
    const study=hearthStudy(seed,'campPlusEnd');
    let before=0,after=0,windowBefore=0,windowAfter=0;
    const start=study.read(0,90)[1];
    let previous=start,sum=0;
    for(let n=0;n<loop;n++){
      const [a,b]=study.read(n,90,'flame');
      assert.deepEqual(a.light,b.light);
      for(let i=0;i<a.color.length;i++)if(a.color[i]||b.color[i]){
        assert.ok(a.color[i]&&palette.has(b.color[i]));
      }
      before+=crease(a);
      after+=crease(b);
      if(n>=46&&n<=58){
        windowBefore+=crease(a);
        windowAfter+=crease(b);
      }
      const cur=study.read(n,90)[1];
      sum+=changes(previous,cur);
      previous=cur;
    }
    assert.ok(after<before*.4);
    if(seed===53)assert.ok(windowAfter<windowBefore*.25);
    assert.deepEqual(start,study.read(loop,90)[1]);
    const seam=changes(previous,start);
    assert.ok(seam>.6*sum/(loop-1)&&seam<1.4*sum/(loop-1));
  }
});

test('low views stay identical, high views change gradually, smoke clears the foreground before the coals go out',()=>{
  for(const seed of seeds){
    const s=hearthStudy(seed,'campPlusEnd');
    for(const n of [0,12,24,46,53,58,75,89,120,130,138]){
      for(const angle of [0,30,45,60]){
        const [a,b]=s.read(n,angle);
        assert.deepEqual(a,b);
      }
      let prev=s.read(n,60)[1];
      for(let angle=61;angle<=90;angle++){
        const f=s.read(n,angle)[1];
        let jumps=0;
        for(let i=0;i<f.color.length;i++)jumps+=((prev.color[i]>>>24)===255)!==((f.color[i]>>>24)===255);
        assert.ok(jumps<40,'abrupt footprint change at '+[seed,n,angle]);
        prev=f;
      }
    }
    for(const n of [0,24,53,89,120,130,138,141]){
      const [a,b]=s.read(n,90,'ash').map(smoke);
      assert.ok(b.peak>0&&b.peak<a.peak);
      assert.equal(b.below,0);
      if(seed===17&&n===138)assert.ok(a.below>15&&b.peak<a.peak*.4);
    }
    for(let n=137;n<=141;n++){
      const [a,b]=s.read(n,90,'flame');
      assert.deepEqual(a,b);
      assert.equal(empty(b),n===141);
    }
    assert.ok(!empty(s.read(146,90)[1]));
    assert.ok(empty(s.read(s.length-1,90)[1]));
  }
});

test('both contrasts use the same projectile and each keeps its own camp for two loops',()=>{
  const v=hearthStudy(53,'contrast'),old=hearthStudy(53,'contrast1');
  const study=hearthStudy(53,'campPlus'),first=hearthStudy(53,'still');
  for(const n of [0,24,53,89,90,143,179]){
    for(const angle of [0,30,60,75,90]){
      const [camp,attack]=v.read(n,angle),[legacy,shot]=old.read(n,angle);
      assert.deepEqual(camp,study.read(n%loop,angle)[1]);
      assert.deepEqual(legacy,first.read(n%loop,angle)[0]);
      assert.deepEqual(attack,shot);
    }
  }
});
