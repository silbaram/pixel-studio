import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {smokeStudy,smokeScenes} from '../tools/material-research/smoke-study.js';

const seeds=[53,17,5,79];
// Before adding the isolated smoke pass, in seed order, one color/light
// pair per frame. The camp angle sweeps through the full range.
const baseline={
  ground:'756738283b0d3600abb31ca642633979db2b2dcc2a29e275c734e8885a1fd290',
  burst:'7cca9f22370c84a7327cedb461686b01f4a6fa1a1135c27864340fa0249a4279',
  camp:'eb4098245e7ffb312bfe193d40a55111cdd46320248bf886784b76d0d16375f5',
  torch:'c1e17cf0241208b1b359f07bb5c3660c629c2f875ed9ba46d58fa003aae33f4a',
  jet:'5ed51d7f01e334fbb923053facd02091fcdffdfbbd357719bd23cf5d45d83a81'
};
const empty=f=>!f.color.some(Boolean)&&!f.light.some(Boolean);

for(const [view,expected] of Object.entries(baseline)){
  test('smoke roles preserve original '+view+' and additive light',()=>{
    const hash=createHash('sha256');
    for(const seed of seeds){
      const study=smokeStudy(view,seed);
      for(let n=0;n<study.length;n++){
        const [before,after]=study.read(n,'full','all',n%91);
        hash.update(before.color).update(before.light);
        assert.deepEqual(after.light,before.light);
        if(view==='burst'&&n<=17)assert.deepEqual(after.color,before.color);
        if(['camp','torch','jet'].includes(view)){
          for(let j=0;j<before.color.length;j++){
            if((before.color[j]>>>24)===255)assert.equal(before.color[j],after.color[j]);
          }
        }
        if(n===study.length-1)assert.ok(empty(before)&&empty(after));
      }
    }
    assert.equal(hash.digest('hex'),expected);
  });
}

test('camp and jet retain their sustained cycles for both smoke treatments',()=>{
  for(const seed of seeds){
    const camp=smokeStudy('camp',seed),hold=smokeStudy('camp',seed,{hold:true});
    assert.equal(hold.length,90);
    for(const angle of [0,30,45,60,75,90]){
      const read=(s,n)=>s.read(n,'full','all',angle);
      assert.deepEqual(read(hold,89),read(camp,89));
      assert.deepEqual(read(hold,0),read(camp,90));
    }
    const jet=smokeStudy('jet',seed);
    assert.deepEqual(jet.read(96),jet.read(192));
    assert.deepEqual(jet.read(95),jet.read(191));
  }
});

test('separate contours, values and density on the same parcels without fire or sparks',()=>{
  for(const [view,n] of Object.entries({air:18,trail:33,camp:53,torch:57,jet:278})){
    for(const seed of seeds){
      const scene=smokeStudy(view,seed);
      const pairs=['outline','shade','density','full'].map(step=>scene.read(n,step,'smoke'));
      const [[oval,fold],[flat,lit],[dense,limited],[,final]]=pairs;
      assert.ok(pairs.flat().every(f=>!f.light.some(Boolean)));
      assert.notDeepEqual(fold.color,oval.color);
      assert.deepEqual(fold,flat);
      assert.notDeepEqual(flat.color,lit.color);
      assert.deepEqual(lit,dense);
      assert.deepEqual(limited,final);
      for(let j=0;j<lit.color.length;j++){
        const a=lit.color[j]>>>24,b=limited.color[j]>>>24;
        assert.equal(flat.color[j]>>>24,a);
        assert.ok(b<=a);
        assert.equal(lit.color[j]&0xffffff,limited.color[j]&0xffffff);
      }
    }
  }
});

test('both paths release a wake and a finite, deterministic smoke tail',()=>{
  for(const [route,stop] of [['normal',36],['bend',42]]){
    const s=smokeStudy('trail',53,{route});
    const [still,carried]=s.read(stop+4,'motion','smoke');
    assert.notDeepEqual(still,carried);
    assert.ok(s.read(s.length-1).every(empty));
    const [old,now]=s.read(stop+4);
    assert.ok(empty(old)&&!empty(now));
    assert.deepEqual(now,carried);
    assert.ok(s.read(stop-1).every(f=>f.light.some(Boolean)));
  }
});

function targetCoverage(view,n){
  const [x,y]=smokeScenes[view].target;
  const sum=[0,0];
  let count=0;
  for(const seed of seeds){
    const pair=smokeStudy(view,seed).read(n,'full','smoke');
    for(let dy=-10;dy<=10;dy++)for(let dx=-10;dx<=10;dx++){
      if(dx*dx+dy*dy>100)continue;
      count++;
      pair.forEach((f,i)=>sum[i]+=f.color[(y+dy)*f.w+x+dx]>>>24);
    }
  }
  return sum.map(a=>a/(255*count));
}

test('measure smoke over the target and preserve the ground and burst palettes',()=>{
  for(const [view,n] of [['ground',16],['air',18],['burst',24],['burst',32]]){
    const [before,after]=targetCoverage(view,n);
    assert.ok(after>0&&after<before,view);
  }
  const [cut,tail]=targetCoverage('trail',47);
  assert.equal(cut,0);
  assert.ok(tail>0&&tail<.5);
  for(const [view,n] of [['ground',16],['burst',32]]){
    const [a,b]=smokeStudy(view).read(n,'full','smoke');
    const k=view==='burst'?.52:.72;
    for(let j=0;j<a.color.length;j++){
      assert.equal(b.color[j]>>>24,Math.round((a.color[j]>>>24)*k));
      if(b.color[j])assert.equal(b.color[j]&0xffffff,a.color[j]&0xffffff);
    }
  }
  for(const seed of seeds)assert.ok(smokeStudy('air',seed).read(smokeScenes.air.length-1).every(empty));
  assert.throws(()=>smokeStudy('ground').read(4,'shade'),RangeError);
  assert.throws(()=>smokeStudy('camp').read(0,'full','smoke',91),RangeError);
});
