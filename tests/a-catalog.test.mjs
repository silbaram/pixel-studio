import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {contrastStudy} from '../tools/material-research/contrast-study.js';
import {catalog,combinations,unchanged,names,sample} from '../docs/design-system/catalog-model.js';
import {examples} from '../docs/design-system/fire-guide-model.js';
import {smokeStudy,approvedColumn} from '../tools/material-research/smoke-study.js';

// Before integration: both seeds, every frame in each original reference,
// including the independent RGBA and additive-light planes.
const originals={
  "lightning.orb": "86948ca46976640863bb2a3daa1cd01aac249f1f463a252ddb3fd173ef1b9967",
  "lightning.trail": "ac20703fded1fae04b6eb5ab314d785523bfa58f21a4df7ce97e630eebeced69",
  "lightning.burst": "b9253c1e0e33ffb0e94aa33f4ee49b983767a5da6efa6aa5902e673a583c2b29",
  "ice.orb": "230fb3b085eb1fc5cec60c0e66f554ca1ab61a2d5897aaec58cb1a49d8653236",
  "ice.spikes": "dc7d9d6105a216b9a35a6d635d927449810fe7256eaf9dbda5f9321a5d451509",
  "ice.trail": "34b762ceb9a5b6b84516118f521e1127470009fa572ef459096315ddf5a326b7",
  "ice.burst": "eba1448749273043ca5012d2db314c0f813a9c41bf684e4ff83b13b7319bb0ef",
  "ice.block": "d6cf866c50d7727785b05e077132e3f7b65b35e6b9caf8e13e82e15a4d5e1466",
  "fire.flight": "e6f9cdc340cc637254bf5524fed4f09be70a639381a3accc616aa9e5ec407bee",
  "fire.contact": "75d92f79c1965a317054756fac6b620c2787bb88b95dd0bc545158f9fba460b0",
  "fire.drift": "f198e264bb0b7fa55e16890fb90afb1a1fd414f09c122cf9c996981567d5aef1",
  "fire.pull": "6ade26b39e7e6ca79f9e3d01cd2c505a64bfd45883c4c42f722ed4b3a759f541",
  "fire.cool": "f198e264bb0b7fa55e16890fb90afb1a1fd414f09c122cf9c996981567d5aef1",
  "fire.single": "cc40b43ed6b0d1e09c50e9957fad2f1728ac79f5b23a076df7bee3d6a7f91c21",
  "fire.repeat": "29974d413f8cc8533a5dcad27be752c8e37894011c1de42980b381367703bf81",
  "fire.camp": "d9203371b65501f662b4fa08f5268a6b58c66f3a3c6d914850b8cbe4a4e56fd1",
  "fire.torch": "c5978ed2af508cf9295d6f1df983e8af909d28c23cd8729260604073346df4c4",
  "fire.floor": "7d7ef6b85d8dea3d1bef28c6a79bc50af3a0452c31d702abcd637093a86de07d",
  "fire.wall": "38a77663e85204fa871568e6bf98bdd574b6d7856426b224e5373c81247d3087",
  "fire.jet": "882dfe8bbbac1c7d5f35a6498786e867be172f8868eeca84072bab39dc5c9130",
  "smoke.ground": "3c3769fdf672eb20712e6c1bc7771229d90b93455340208973bc144dd9753f3c",
  "smoke.air": "1c3089c15a6a8e135a10ec50a459fa8f70ebdc73a9b2de3f473a0f1b651227c7",
  "smoke.trail": "2c322bc28accb40e670fac34c9201083a9a8ccd65285cef4802a0b3bf5f2fc1b",
  "smoke.burst": "9c2ebcf9289a5c7aa20612afcaad7e0b0479696913adc1e16c4fad01cdc2c6f9",
  "smoke.camp": "7d72cc37644d9044363c1206108aac6e1e9d5e338d9b7a6a33e7183522ce702a",
  "smoke.torch": "ab33602d44494e0703dd2e044b8c1de664661743f766d0f74d224279a78fe7ca",
  "smoke.jet": "90475d164e5a7139f1868945f0a3cb86ed5df352939afbe62f7334c262b7a444"
};

test('35 approved uses only, not alternative views or experiments',()=>{
  const items=Object.values(catalog);
  assert.deepEqual(Object.keys(names).map(k=>items.filter(e=>e.group===k).length),[7,9,12,7]);
  assert.deepEqual(items.filter(e=>e.projectile).map(e=>e.id),
    ['lightning.flight','lightning.expire','ice.flight','ice.expire','ice.cancel','lightning.cancel','ice.hit','lightning.hit']);
  assert.equal(catalog['lightning.hit'].guide,'projectiles.html?view=guide&ref=lightning.hit');
  assert.equal(catalog['lightning.hit'].compare,'projectiles.html?view=bolt');
  assert.throws(()=>sample('lightning.core',53),RangeError);
  assert.deepEqual(items.filter(e=>e.projectile&&e.version==='2차').map(e=>e.id),['lightning.cancel','ice.hit','lightning.hit']);
  assert.deepEqual(Object.keys(examples).filter(k=>!catalog['fire.'+k]),['orb','flame','burst']);
  assert.throws(()=>sample('smoke.reactive',5),RangeError);
  for(const e of items)assert.ok(e.purpose&&e.version&&e.compare&&e.guide);
});
// Captured from the approved right panels before updating the registry.
const adopted={
  'ice.spikes':'b46e3ff1f15b7db4006fda074937036a93650803129f379e7e8e2df162588e25',
  'fire.floor':'b0b03f1c1a4af73dc000fc8a4859b2ec815763fda296e7a2a56c0ace5511b0cb',
  'lightning.orb':'c2273c4e2c9209535e4f1b703a34921b27724d048accb3e0172e2770177bff5e',
  'ice.block':'4ea5d4dd1482d816e1c2f447c879c6de4ec7815c9d45022b3a2902633faa986d'
};
for(const [id,expected] of Object.entries(originals))test('preserve '+id,()=>{
  const hash=createHash('sha256');
  const prior=createHash('sha256');
  for(const seed of [5,53]){
    const s=sample(id,seed);
    const archive=adopted[id]&&contrastStudy(catalog[id].key,seed);
    assert.ok(catalog[id].mark>=0&&catalog[id].mark<s.length);
    for(let n=0;n<s.length;n++){
      const f=s.read(n);
      hash.update(f.color).update(f.light);
      if(archive){
        const left=archive.read(n)[0];
        prior.update(left.color).update(left.light);
      }
    }
  }
  if(adopted[id])assert.equal(prior.digest('hex'),expected);
  assert.equal(hash.digest('hex'),adopted[id]??expected);
});

test('four single smoke replacements and three unchanged effects',()=>{
  assert.deepEqual(combinations.map(c=>[c.fire,c.smoke]),[['single','burst'],['camp','camp'],['torch','torch'],['jet','jet']]);
  assert.deepEqual(unchanged,['repeat','floor','wall']);
  for(const {smoke,step} of combinations){
    assert.equal(approvedColumn(smoke,step),1);
    for(const seed of [17,79]){
      const scene=smokeStudy(smoke,seed);
      const shown=sample('smoke.'+smoke,seed);
      for(const n of [0,catalog['smoke.'+smoke].mark,scene.length-1]){
        const [original,replacement]=scene.read(n,step);
        assert.deepEqual(original,scene.read(n,'full')[0]);
        assert.deepEqual(replacement,shown.read(n));
      }
    }
  }
});
test('cooling and expiry share flight, with an independent wake-only view',()=>{
  const all=sample('fire.cool',17),off=sample('fire.cool',17,{wake:true}),expiry=sample('fire.drift',17);
  for(const n of [14,35,36,42,52])assert.deepEqual(all.read(n),expiry.read(n));
  assert.notDeepEqual(off.read(35),all.read(35));
});
