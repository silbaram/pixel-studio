import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {composite} from '../upstream/src/core/fx.js';
import {standalone,descriptor} from '../tools/material-research/combinations/forms.js';
import {fireFrame} from '../tools/material-research/combinations/fire-study.js';
import {comparisons,structureFrame} from '../tools/material-research/combinations/fire-burst.js';

const area=f=>f.color.reduce((n,c)=>n+Number(!!(c>>>24)),0);
const versions=new Set(Object.values(comparisons).flatMap(c=>c.pair));

function mono(frame){
  const {w,h}=frame;
  const rgba=new Uint8ClampedArray(w*h*4);
  composite(frame,rgba,0x161616,0);
  return Uint8Array.from(frame.color,(_,i)=>Math.round(.2126*rgba[4*i]+.7152*rgba[4*i+1]+.0722*rgba[4*i+2]));
}

test('structure probes only accept fire bursts, declared variants and layers',()=>{
  for(const part of [null,standalone('burst','ice',5,0),standalone('orb','fire',5,0)])
    assert.throws(()=>structureFrame(part,'flame'),/Unknown/);
  const part=standalone('burst','fire',5,0);
  assert.throws(()=>structureFrame(part,'round','unknown'),/Unknown/);
  assert.throws(()=>structureFrame(part,'__proto__'),/Unknown/);
  assert.equal(descriptor('burst','fire').frames,34);
});

for(const seed of [5,53,79])test('independent fire, silhouette and delayed smoke · seed '+seed,()=>{
  const areas=[],centre=[],diff={style:0,body:0,edge:0,timing:0};
  const original=createHash('sha256');
  for(let n=0;n<34;n++){
    const part=standalone('burst','fire',seed,n);
    const read=(version,layer)=>structureFrame(part,version,layer);
    const shots={},views={};
    const flash=read('heated','flash'),particles=read('heated','particles');
    for(const v of versions){
      const f=shots[v]=read(v);
      assert.equal(f.w,176);assert.equal(f.h,144);
      for(let i=0;i<f.color.length;i++){
        if(!f.color[i]&&!f.light[i])continue;
        if(i%f.w===0||i%f.w===f.w-1||i<f.w||i>=f.w*(f.h-1))assert.fail('edge contact at '+[v,n,i]);
      }
      views[v]=mono(f);
      assert.ok(views[v].some(c=>c!==22),'blank full frame at '+[v,n]);
      assert.deepEqual(read(v,'particles'),particles);
      assert.deepEqual(read(v,'flash'),flash);
    }
    original.update(shots.flat.color).update(shots.flat.light);
    assert.deepEqual(shots.heated,fireFrame(part,'embers'));
    if(n===0||n>=20)assert.deepEqual(shots.flame,shots.heated);
    if(n<5||n>=14)assert.deepEqual(shots.flame,shots.later);
    for(const [key,{pair:[a,b]}] of Object.entries(comparisons)){
      const changed=views[a].reduce((sum,c,i)=>sum+Number(c!==views[b][i]),0);
      if(key==='timing')assert.equal(changed>0,n>=7&&n<=13);
      diff[key]+=changed;
    }
    const fire=read('flame','fire'),round=read('round','fire');
    const flat=read('flat','fire');
    assert.deepEqual(flat.light,fire.light);
    assert.ok(fire.color.every((c,i)=>(c>>>24)===(flat.color[i]>>>24)),'silhouette changed at '+n);
    assert.deepEqual(shots.flat.light,shots.flame.light);
    assert.ok(fire.color.every((c,i)=>c||shots.flat.color[i]===shots.flame.color[i]),'changed outside fire at '+n);
    if(n===7){
      // At full expansion the broadest flat tone should occupy less of the flame.
      const mostUsed=f=>{
        const counts=new Map();
        for(const c of f.color)if(c)counts.set(c,(counts.get(c)??0)+1);
        return Math.max(...counts.values());
      };
      assert.ok(mostUsed(fire)<mostUsed(flat));
    }
    assert.equal(area(read('heated','fire')),0);
    assert.deepEqual(read('later','fire'),fire);
    assert.equal(area(fire)>0,n>=1&&n<=19);
    assert.ok(fire.color.every((c,i)=>!round.color[i]||round.color[i]===c));
    assert.ok(fire.color.every((c,i)=>!c||Math.abs(i%176-87.5)<49&&Math.abs(Math.floor(i/176)-71.5)<61));
    areas.push(area(fire));
    centre.push(fire.color.reduce((sum,c,i)=>sum+Number(!!c&&Math.hypot(i%176-87.5,Math.floor(i/176)-71.5)<=12),0));
    const smoke=read('flame','smoke'),late=read('later','smoke');
    assert.deepEqual(read('flat','smoke'),smoke);
    assert.deepEqual(read('round','smoke'),smoke);
    assert.equal(area(smoke)>0,n>=5);
    assert.equal(area(late)>0,n>=10);
    if(n>=14)assert.deepEqual(late,smoke);
    if(n>=10&&n<14)assert.ok(late.color.every((c,i)=>(c>>>24)<=(smoke.color[i]>>>24)));
  }
  assert.equal(areas.indexOf(Math.max(...areas)),7);
  assert.ok(areas.slice(8).every((value,i)=>value<=areas[7+i]));
  assert.ok(centre.slice(5,10).every(n=>n>=410));
  assert.equal(centre[14],0);
  assert.equal(areas[7],{5:1598,53:1529,79:1606}[seed]);
  assert.equal(centre[9],{5:427,53:437,79:413}[seed]);
  // Lock the pre-redraw reference independently of the shared geometry code.
  assert.equal(original.digest('hex'),{
    5:'a23c44ccb9aa607e28e75bdf9f38f2fc3afd069205acb8634155dc3e13d1e521',
    53:'a875b15e8ef615fa40e980107afa9421f3336b933cd3c5fe3c01bfb5a85a0817',
    79:'3ecf02f7921b8be6492fcdc3b0b3c7cf755b959bc5f7161ddd21b41a5ba7dadf'
  }[seed]);
  if(seed===53)assert.deepEqual(diff,{style:9094,body:13836,edge:3121,timing:2329});
});
