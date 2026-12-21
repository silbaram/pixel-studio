import test from 'node:test';
import assert from 'node:assert/strict';
import {fourthStudy,fourthPeak} from '../tools/material-research/ice-fourth.js';
import {facetStudy} from '../tools/material-research/ice-facet.js';
import {crystalStudy} from '../tools/material-research/ice-crystal.js';
import {iceOrbStudy,icePalette} from '../tools/material-research/ice-orb.js';
import {materialStudy} from '../docs/design-system/material-cases.js';

const seeds=[53,5,17,79,3,73];
const white=icePalette[7],pale=icePalette[6];

function mask(f){
  const ids=[];
  for(let i=0;i<f.color.length;i++)if(f.color[i])ids.push(i);
  return ids;
}
const difference=(a,b,ids)=>ids.filter(i=>a.color[i]!==b.color[i]);
const count=(f,ids,...colors)=>ids.filter(i=>colors.includes(f.color[i])).length;

test('fourth ice study keeps the footprint, glow and every earlier round intact',()=>{
  for(const seed of seeds){
    const first=iceOrbStudy(seed),second=crystalStudy(seed,first),third=facetStudy(seed,first,second);
    const study=materialStudy('ice',seed);
    for(let n=0;n<36;n++){
      const [prior2,prior3,fourth]=study.read(n,'trio4');
      const {base}=first.read(n);
      assert.deepEqual(prior2,second.read(n).second);
      assert.deepEqual(prior3,third.read(n).third);
      assert.deepEqual(mask(fourth),mask(base));
      assert.equal(fourth.light,study.read(n,'trio')[0].light);
      assert.deepEqual(fourth.light,base.light);
      assert.deepEqual([fourth.ox,fourth.oy],[base.ox,base.oy]);
    }
  }
});

test('fourth keeps the broad faces of the second round and adds only a short bevel',()=>{
  for(const seed of seeds){
    const s=fourthStudy(seed),ids=mask(s.read(0).base);
    const resting=crystalStudy(seed).read(0).second;
    const bevel=s.geometry.bevel.length,lips=s.geometry.lips.length;
    assert.ok(bevel>=8&&bevel<=16,'bevel '+bevel+' on seed '+seed);
    // Between passes only the bevel, the rim shimmer and a brief twinkle on
    // the two fracture lips differ from round two.
    for(const n of [28,30,32,34,0,2]){
      const quiet=s.read(n).fourth;
      assert.ok(difference(resting,quiet,ids).length<=bevel+lips+8,'quiet frame '+n+' on seed '+seed);
      assert.ok(count(quiet,ids,white,pale)<=bevel+10);
    }
  }
});

test('fourth never freezes and never flashes a broad area',()=>{
  for(const seed of seeds){
    const s=fourthStudy(seed),ids=mask(s.read(0).base);
    let prev=s.read(35).fourth;
    for(let n=0;n<36;n++){
      const {fourth}=s.read(n);
      const changed=difference(prev,fourth,ids).length;
      assert.ok(changed>0,'frozen step into frame '+n+' on seed '+seed);
      assert.ok(changed<=80,'broad change '+changed+' into frame '+n+' on seed '+seed);
      prev=fourth;
    }
  }
});

test('fourth has one white peak on frame 15 that decays over two frames',()=>{
  for(const seed of seeds){
    const s=fourthStudy(seed),ids=mask(s.read(0).base);
    const whites=Array.from({length:36},(_,n)=>count(s.read(n).fourth,ids,white));
    const peak=whites[fourthPeak];
    const outside=Math.max(...whites.filter((_,n)=>n<fourthPeak||n>fourthPeak+2));
    assert.ok(peak>=28&&peak<=50,'peak '+peak+' on seed '+seed);
    assert.equal(Math.max(...whites),peak);
    assert.ok(peak>=2.5*outside,'second accent '+outside+' against '+peak+' on seed '+seed);
    assert.ok(whites[fourthPeak+1]<peak&&whites[fourthPeak+2]<=whites[fourthPeak+1]);
  }
});

test('fourth comparison tabs isolate the sweep and the accent',()=>{
  for(const seed of seeds){
    const study=materialStudy('ice',seed);
    for(let n=0;n<36;n++){
      const [plain,lit]=study.read(n,'glint4');
      const ids=mask(lit);
      assert.equal(difference(plain,lit,ids).length>0,n>=fourthPeak&&n<=fourthPeak+2);
      const [still,moving]=study.read(n,'sweep4');
      if(n===fourthPeak)assert.equal(difference(still,moving,ids).length,0);
      if(n===9||n===21)assert.ok(difference(still,moving,ids).length>10);
    }
  }
});

test('fourth reproduces per seed and rejects frames outside the loop',()=>{
  const a=materialStudy('ice',0),b=materialStudy('ice',4294967295);
  const snap=structuredClone(a.read(fourthPeak,'trio4'));
  a.read(3,'sweep4');
  a.read(9,'trio3');
  assert.deepEqual(a.read(fourthPeak,'trio4'),snap);
  assert.deepEqual(materialStudy('ice',0).read(fourthPeak,'trio4'),snap);
  assert.notDeepEqual(b.read(9,'trio4')[2].color,a.read(9,'trio4')[2].color);
  for(const n of [-1,36,1.5])assert.throws(()=>a.read(n,'trio4'),RangeError);
});
