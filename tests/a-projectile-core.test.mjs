import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {sample} from '../docs/design-system/catalog-model.js';
import {projectileStudy} from '../tools/material-research/projectiles.js';

const equal=(a,b)=>Buffer.from(a.buffer).equals(Buffer.from(b.buffer));
const seeds=[5,17,53,79];
const routes=['normal','bend'];
const signals=[7,18,undefined];

// Full second versions before registration (bolt right, also core left).
// Each clip contributes its length, then every RGBA and additive-light frame.
const before={
  'lightning.cancel':'fd99c302f40ad3d0a2f9a48b576845f086847060077b1662b8f05770278ac3e5',
  'ice.hit':'220fc9c12ebc056876b8a77a8651f7634264e335b6d75b19d99878dcdf58e7b7',
  'lightning.hit':'e6d3bbef60f6e748aa5a6e66b80d04ffc1881c01cd437737a849fb5838dd1f65'
};
for(const id of Object.keys(before)){
  test(id+' matches the full second panel before and after registration',()=>{
    const [kind,end]=id.split('.'),hash=createHash('sha256');
    let count=0;
    for(const seed of seeds)for(const route of routes)for(const signal of signals){
      const s=projectileStudy(kind,seed,route,signal);
      const ref=sample(id,seed,{route,signal});
      assert.equal(ref.length,s.length);
      assert.equal(ref.mark,ref.stop+(id==='ice.hit'?3:1));
      hash.update(String(ref.length)+';');
      for(let n=0;n<s.length;n++){
        const old=s.read(n,end,'all','second'),f=ref.read(n);
        assert.ok(equal(old.color,f.color)&&equal(old.light,f.light),[id,seed,route,signal,n].join(' '));
        hash.update(f.color).update(f.light);
        count++;
      }
    }
    assert.equal(count,1304);
    assert.equal(hash.digest('hex'),before[id]);
  });
}

test('only additive light inside the lightning contact changes for the first three frames',()=>{
  const hash=createHash('sha256');
  for(const seed of seeds)for(const route of routes)for(const signal of signals){
    const s=projectileStudy('lightning',seed,route,signal);
    const {x,y}=s.events.hit.contact;
    hash.update(String(s.length)+';');
    for(let n=0;n<s.length;n++){
      const a=s.read(n,'hit','all','second'),b=s.read(n,'hit','all','core');
      const age=n-s.stop,r=[10,12,9][age];
      hash.update(a.color).update(a.light);
      assert.ok(equal(a.color,b.color));
      if(!r){
        assert.ok(equal(a.light,b.light),[seed,route,n].join(' '));
        continue;
      }
      let changed=0;
      for(let i=0;i<a.light.length;i++){
        if(a.light[i]===b.light[i])continue;
        assert.ok((i%a.w-x)**2+(Math.floor(i/a.w)-y)**2<r*r);
        for(const d of [0,8,16])assert.ok((a.light[i]>>>d&255)<=(b.light[i]>>>d&255));
        assert.equal(a.light[i]>>>24,b.light[i]>>>24);
        changed++;
      }
      assert.ok(changed>0);
      const t=s.read(n,'hit','trail','second'),u=s.read(n,'hit','trail','core');
      assert.ok(equal(t.color,u.color)&&equal(t.light,u.light));
    }
  }
  assert.equal(hash.digest('hex'),before['lightning.hit']);
  assert.throws(()=>projectileStudy('lightning').read(36,'cancel','all','core'),RangeError);
  assert.throws(()=>projectileStudy('ice').read(36,'hit','all','core'),RangeError);
});
