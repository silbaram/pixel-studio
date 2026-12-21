import test from 'node:test';
import assert from 'node:assert/strict';
import {facetStudy,peakFrame} from '../tools/material-research/ice-facet.js';
import {crystalStudy} from '../tools/material-research/ice-crystal.js';
import {iceOrbStudy,icePalette} from '../tools/material-research/ice-orb.js';
import {materialStudy} from '../docs/design-system/material-cases.js';

const seeds=[53,5,17,79,3,73];

function mask(f){
  const ids=[];
  for(let i=0;i<f.color.length;i++)if(f.color[i])ids.push(i);
  return ids;
}

function difference(a,b,ids){
  return ids.filter(i=>a.color[i]!==b.color[i]);
}

test('third ice study keeps reference footprint, pivot, clock, additive glow and prior rounds intact',()=>{
  for(const seed of seeds){
    const first=iceOrbStudy(seed),second=crystalStudy(seed,first),study=materialStudy('ice',seed);
    assert.equal(study.length,36);
    for(let n=0;n<36;n++){
      const {base}=first.read(n);
      const {second:round2}=second.read(n);
      const [original,prior,third]=study.read(n,'trio3');
      assert.deepEqual(original,base);
      assert.deepEqual(prior,round2);
      assert.deepEqual(mask(third),mask(original));
      assert.equal(third.light,original.light);
      assert.deepEqual([third.ox,third.oy],[original.ox,original.oy]);
    }
  }
});

test('third face control is static with identical border and exact pigment histogram',()=>{
  for(const seed of seeds){
    const s=materialStudy('ice',seed);
    const [curved,planes]=s.read(0,'planes3');
    const ids=mask(curved),w=curved.w;
    assert.deepEqual(ids,mask(planes));
    const hist=f=>ids.map(i=>icePalette.indexOf(f.color[i])).sort((a,b)=>a-b);
    assert.deepEqual(hist(curved),hist(planes));
    assert.ok(hist(planes).every(t=>t>=0&&t<=5));
    assert.ok(hist(planes).includes(0));
    assert.ok(difference(curved,planes,ids).length>400);
    for(const i of ids){
      if([i-1,i+1,i+w,i-w].some(j=>!curved.color[j]))assert.equal(curved.color[i],planes.color[i]);
    }
    for(let n=1;n<36;n++)assert.deepEqual(s.read(n,'planes3'),[curved,planes]);
  }
});

test('third reflection moves across facets with zero dead static frames and overlaps at peak',()=>{
  for(const seed of seeds){
    const s=facetStudy(seed),ids=mask(s.read(0).base);
    let prev=s.read(35).third;
    for(let n=0;n<36;n++){
      const {still,band,third}=s.read(n);
      // Every frame step carries visible ice light motion (no frozen 9-frame stall)
      assert.ok(difference(prev,third,ids).length>0,'static freeze on seed '+seed+' F'+n);
      prev=third;
      if(n===peakFrame)assert.equal(difference(still,band,ids).length,0);
      if(n===9||n===21)assert.ok(difference(still,band,ids).length>150);
    }
  }
});

test('third glint changes only frames 15..17 and peaks cleanly above 30 white pixels',()=>{
  for(const seed of seeds){
    const s=materialStudy('ice',seed);
    let peakWhite=0;
    for(let n=0;n<36;n++){
      const [plain,lit]=s.read(n,'glint3');
      const ids=mask(lit);
      const changed=difference(plain,lit,ids);
      assert.equal(changed.length>0,n>=peakFrame&&n<=peakFrame+2);
      if(n===peakFrame){
        peakWhite=ids.filter(i=>lit.color[i]===icePalette[7]).length;
      }
    }
    assert.ok(peakWhite>=35&&peakWhite<=55,'unexpected peak white '+peakWhite+' on seed '+seed);
  }
});

test('third study preserves bright lit inner bevels and reproduces across custom seeds and seeks',()=>{
  const s0=materialStudy('ice',0),sMax=materialStudy('ice',4294967295);
  const snap=structuredClone(s0.read(peakFrame,'trio3'));
  s0.read(35,'sweep3');
  s0.read(9,'trio');
  assert.deepEqual(s0.read(peakFrame,'trio3'),snap);
  assert.deepEqual(materialStudy('ice',0).read(peakFrame,'trio3'),snap);
  assert.notDeepEqual(sMax.read(peakFrame,'trio3')[2].color,snap[2].color);
  // Check top-left inner bevel preserves luminous #b1ffff (tone 6) on quiet frame 0
  const quiet=facetStudy(53).read(0).third;
  const t6=mask(quiet).filter(i=>quiet.color[i]===icePalette[6]).length;
  assert.ok(t6>=35,'third study should retain crisp #b1ffff bevel ridges even at frame 0');
  for(const n of [-1,36,1.2])assert.throws(()=>s0.read(n,'trio3'),RangeError);
});
