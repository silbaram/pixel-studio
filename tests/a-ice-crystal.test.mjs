import test from 'node:test';
import assert from 'node:assert/strict';
import {crystalStudy,glintFrame} from '../tools/material-research/ice-crystal.js';
import {icePalette,iceOrbStudy} from '../tools/material-research/ice-orb.js';
import {materialStudy} from '../docs/design-system/material-cases.js';

const seeds=[53,5,17,79,3,73];
const samples=['base','first','second'];
const mean=a=>a.reduce((a,b)=>a+b,0)/a.length;

function groups(indices,width,diagonal,same=()=>true){
  const remaining=new Set(indices),sizes=[];
  const steps=[-1,1,-width,width];
  if(diagonal)steps.push(-width-1,-width+1,width-1,width+1);
  // All three orbs have a wide empty margin, so neighbours never wrap.
  for(const start of remaining){
    const pending=[start];
    remaining.delete(start);
    for(const i of pending)for(const delta of steps){
      const j=i+delta;
      if(remaining.has(j)&&same(i,j)){
        remaining.delete(j);
        pending.push(j);
      }
    }
    sizes.push(pending.length);
  }
  return sizes;
}

function mask(f){
  const ids=[];
  for(let i=0;i<f.color.length;i++)if(f.color[i])ids.push(i);
  return ids;
}

test('crystal comparison keeps the full reference pair, footprint, pivot, clock and additive glow',()=>{
  for(const seed of seeds){
    const ref=iceOrbStudy(seed),study=materialStudy('ice',seed);
    assert.equal(study.length,36);
    for(let n=0;n<36;n++){
      const {base,facets}=ref.read(n);
      const [original,first,second]=study.read(n,'trio');
      assert.deepEqual(original,base);
      assert.deepEqual(first,facets);
      assert.deepEqual(mask(second),mask(original));
      assert.equal(second.light,original.light);
      assert.deepEqual([second.ox,second.oy],[original.ox,original.oy]);
    }
  }
});

test('the face control is static, with matched pigments, fixed edges and no reflection tones',()=>{
  for(const seed of seeds){
    const s=materialStudy('ice',seed);
    const [a,b]=s.read(0,'planes');
    const ids=mask(a),w=a.w;
    assert.deepEqual(ids,mask(b));
    const tones=f=>ids.map(i=>icePalette.indexOf(f.color[i])).sort();
    assert.deepEqual(tones(a),tones(b));
    assert.ok(tones(b).every(t=>t>=0&&t<=5));
    assert.ok(tones(b).includes(0));
    assert.ok(ids.filter(i=>a.color[i]!==b.color[i]).length>200);
    for(const i of ids)if([i-1,i+1,i+w,i-w].some(j=>!a.color[j]))assert.equal(a.color[i],b.color[i]);
    for(let n=1;n<36;n++)assert.deepEqual(s.read(n,'planes'),[a,b]);
  }
});

test('one joined reflection crosses each crystal only once, with the same stamp in the stationary control',()=>{
  for(const seed of seeds){
    const s=crystalStudy(seed),quiet=s.read(0).second;
    const ids=mask(quiet),w=quiet.w;
    let previous=-Infinity;
    for(let n=0;n<s.length;n++){
      const {band,still,moving,stationary,second,accent}=s.read(n);
      assert.equal(moving.size,stationary.size);
      const dx=n-glintFrame,offset=dx+Math.round(.18*dx)*w;
      for(const [i,tone] of stationary){
        assert.equal(moving.get(i+offset),tone);
        assert.equal(still.color[i],icePalette[tone]);
        assert.equal(band.color[i+offset],icePalette[tone]);
      }
      if(n<3||n>27){
        assert.equal(moving.size,0);
        assert.deepEqual(second,quiet);
      }else{
        const points=[...moving.keys()];
        assert.equal(groups(points,w,true).length,1);
        const x=mean(points.map(i=>i%w));
        assert.ok(x>previous);
        previous=x;
      }
      for(const i of ids){
        if(!moving.has(i)&&!accent.has(i))assert.equal(second.color[i],quiet.color[i]);
        if(!stationary.has(i))assert.equal(still.color[i],quiet.color[i]);
      }
    }
  }
});

test('the glint changes only the peak and the two cooling frames, with one connected white core',()=>{
  for(const seed of seeds){
    const s=materialStudy('ice',seed),counts=[];
    for(let n=0;n<36;n++){
      const [plain,lit]=s.read(n,'glint');
      assert.equal(plain,s.read(n,'sweep')[1]);
      assert.equal(lit,s.read(n,'trio')[2]);
      const ids=mask(lit);
      const white=ids.filter(i=>lit.color[i]===icePalette[7]);
      const changed=ids.filter(i=>lit.color[i]!==plain.color[i]);
      assert.equal(changed.length>0,n>=glintFrame&&n<=glintFrame+2);
      assert.ok(changed.every(i=>lit.color[i]===icePalette[7]));
      assert.ok(groups(white,lit.w,true).length<=1);
      counts.push(white.length);
    }
    assert.deepEqual(counts.slice(glintFrame,glintFrame+4),[37,25,21,18]);
    assert.deepEqual(counts.filter(n=>n>=30),[37]);
  }
});

test('measure whole-cycle colour fragments and white regions on the six review seeds',t=>{
  const results=samples.map(()=>({fragments:[],small:[],white:[],largest:[]}));
  for(const seed of seeds){
    const s=materialStudy('ice',seed),ids=mask(s.read(0,'trio')[0]);
    for(let n=0;n<s.length;n++)s.read(n,'trio').forEach(({color,w},j)=>{
      const parts=groups(ids,w,false,(i,k)=>color[i]===color[k]);
      const white=ids.filter(i=>color[i]===icePalette[7]);
      const r=results[j];
      r.fragments.push(parts.length);
      r.small.push(parts.filter(x=>x<=3).length);
      r.white.push(white.length);
      r.largest.push(Math.max(0,...groups(white,w,true)));
    });
  }
  results.forEach((r,j)=>t.diagnostic(samples[j]+' '+Object.entries(r).map(([k,a])=>k+' '+mean(a).toFixed(2)).join(', ')));
  assert.ok(mean(results[2].fragments)<mean(results[1].fragments));
  assert.ok(mean(results[2].largest)>mean(results[1].largest));
});

test('seeds and nonsequential seeking reproduce the second study independently of the first',()=>{
  const s=materialStudy('ice',0),other=materialStudy('ice',4294967295);
  const copy=structuredClone(s.read(15,'trio'));
  s.read(35,'sweep');
  s.read(9,'reflection');
  assert.deepEqual(s.read(15,'trio'),copy);
  assert.deepEqual(materialStudy('ice',0).read(15,'trio'),copy);
  assert.notDeepEqual(other.read(15,'trio')[2].color,copy[2].color);
  for(const n of [-1,36,1.2])assert.throws(()=>s.read(n,'trio'),RangeError);
});
