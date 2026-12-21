import test from 'node:test';
import assert from 'node:assert/strict';
import {paths} from '../tools/material-research/fire-end.js';
import {thirdEndingStudy} from '../tools/material-research/fire-end-third.js';
import {volleyStudy} from '../tools/material-research/fire-volley.js';
import {overview,references,selectedPanels,volleyComparison} from '../docs/design-system/fire-end-guide.js';

const seeds=[53,5,17,79,3,73];
const clear=f=>!f.color.some(Boolean)&&!f.light.some(Boolean);
const area=f=>f.color.reduce((n,c)=>n+Number(c>>>24>=128),0);

// Count one empty row between two occupied rows in the same column.
// This includes natural spaces between separately drawn lobes and sparks.
function gaps({w,color}){
  const ids=new Set();
  for(let i=w;i<color.length-w;i++){
    if(color[i]>>>24<128&&color[i-w]>>>24>=128&&color[i+w]>>>24>=128)ids.add(i);
  }
  return ids;
}
function movement(samples){
  let changed=0;
  for(let i=1;i<samples.length;i++){
    for(const cell of samples[i-1])if(!samples[i].has(cell))changed++;
    for(const cell of samples[i])if(!samples[i-1].has(cell))changed++;
  }
  return changed;
}

test('six reference examples name the selected ending, wake exception and two different impact roles',()=>{
  assert.deepEqual(Object.keys(references),['contact','drift','pull','cool','single','repeat']);
  assert.deepEqual(overview.reasons,['hit','expire','cancel']);
  assert.deepEqual(references.cool.reasons,overview.reasons);
  assert.equal(references.cool.layer,'wake');
  assert.deepEqual(references.single.kinds,['long']);
  assert.deepEqual(references.repeat.kinds,['rapid']);
  assert.deepEqual(volleyComparison.kinds,['long','old','rapid']);
  assert.deepEqual(selectedPanels('wake','cancel'),[]);
  assert.deepEqual(selectedPanels('wake','expire'),[2]);
  assert.deepEqual(selectedPanels('cancel3'),[2]);
  assert.deepEqual(selectedPanels('rapid'),[0,2]);
  assert.deepEqual(selectedPanels('quick3'),[0]);
});

test('coherent movement removes the moving 1px seams without filling the open centre',()=>{
  for(const path of paths){
    const totals=[[],[],[]];
    for(const seed of seeds){
      const s=thirdEndingStudy(seed,path);
      const rows=[[],[],[]];
      for(let age=8;age<=12;age++){
        const n=s.stop+age;
        const after=s.readRapid(n);
        [s.readSecond(n,'hit','all',true),s.readThird(n),after].forEach((f,i)=>{
          const g=gaps(f);
          rows[i].push(g);
          totals[i].push(g.size);
        });
        assert.ok(gaps(s.readRapid(n,'effect')).size<=12);
        if(path==='normal')assert.ok(rows[2].at(-1).size<=12);
        if(age===12){
          let centre=0;
          for(let y=-6;y<=6;y++)for(let x=-6;x<=6;x++)
            if(after.color[(after.h/2+y)*after.w+after.w/2+x]>>>24>=128)centre++;
          assert.ok(centre<10);
        }
      }
      assert.ok(movement(rows[2])<movement(rows[1])*.45);
      if(path==='normal'){
        const ns=rows.map(r=>r.map(c=>c.size));
        console.log(seed,'+8..12 original, before, after',ns,'changed',movement(rows[1]),movement(rows[2]));
        if(seed===53)assert.deepEqual(ns[1],[62,28,34,22,27]);
      }
    }
    const sum=a=>a.reduce((x,y)=>x+y);
    assert.ok(sum(totals[2])<sum(totals[1])*.25);
    console.log(path,'mean/max gaps',totals.map(a=>[sum(a)/a.length,Math.max(...a)]));
  }
});

test('early flash and late sparks stay identical, cooling remains gradual, and the clip ends at 24',()=>{
  for(const seed of seeds)for(const orb of ['flow','original']){
    const s=thirdEndingStudy(seed,'normal',orb);
    let previous=Infinity;
    for(let age=-1;age<=24;age++){
      const n=s.stop+age,f=s.readRapid(n),before=s.readThird(n);
      assert.deepEqual(f.light,before.light);
      if(age<7||age>=19)assert.deepEqual(f,before);
      if(age>=7&&age<=18){
        const count=area(f);
        assert.ok(count>0&&count<previous);
        if(age>=10)assert.ok(previous-count<310);
        previous=count;
      }
      if(age>=11)assert.ok(clear(s.readRapid(n,'wake')));
      if(age===24)assert.ok(clear(f));
    }
    const frame=s.readRapid(s.stop+9);
    s.readThird(s.stop+12);
    assert.deepEqual(s.readRapid(s.stop+9),frame);
  }
});

test('corrected 24-frame impacts clear the next four-shot approach at both rates',()=>{
  for(const rate of [2,3])for(const seed of seeds){
    const s=volleyStudy(seed,'normal','flow',rate);
    assert.equal(s.frames[s.stop+s.starts[3]].hits,4);
    for(const start of s.starts.slice(1)){
      const n=s.stop+start-1;
      const {stats:a}=s.sample(n,'rapid','residue'),{stats:old}=s.sample(n,'old','residue');
      assert.ok(a.covered<old.covered&&a.overlap<old.overlap);
      if(rate===2)assert.ok(!a.covered&&a.overlap/a.headArea<.01);
      if(rate===3)assert.ok(a.covered/a.disk<.18&&a.overlap/a.headArea<.35);
      assert.deepEqual(s.sample(n,'rapid','shots').frame,s.sample(n,'new','shots').frame);
      console.log('rapid',rate,seed,n,a.area,a.covered,a.disk,a.overlap,a.headArea);
    }
    assert.ok(clear(s.sample(s.stop+s.starts[3]+24,'rapid').frame));
  }
});
