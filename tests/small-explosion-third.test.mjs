// The third drawing of the ground explosion's smoke, still under review.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createBlastSmoke} from '../src/effects/material-parts/smoke-masses.js';
import {createBlastDraft,createBlastThird} from '../src/effects/material-parts/smoke-drafts.js';
import {createCatalogCueProject} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {balance,effects,smokeCue,smokeDrawing} from '../tools/smoke-masses/drawings.js';
import {mean,same,smokeEditionTests} from './smoke-editions.mjs';

const [second,third]=effects.blast.drafts;
const core='const {Particles,Bits,Lights,Blazes,P,PF,B,band}=m1;',soot='const SOOT = hex("#0d0a12"),',draw='ps.draw(p, "back");';

smokeEditionTests('blast',{
  edition:third,
  fixture:'small-explosion-original.json',
  extra:10,sheet:120,
  // Also with colours that are used twice.
  palettes:[{},{seed:17},{seed:1234,palette:['#101040','#2030a0','#3060ff','#3060ff','#80d0ff','#80d0ff','#d0f8ff','#ffffff']}],
  otherOptions:[{size:.5},{size:1.5},{stone:'#805030'}],
  foreign:['pixelfx-smoke-bomb','extracted-smoke-bomb-pixels','extracted-small-explosion-sim-dust'],
  refused:[[core,core.replace('m1','m9')],[soot,'const SOOT = hex("#0d0a13"),'],[draw,'ps.draw(p, "front");']],
  packaged(changed){
    const from=changed.indexOf('const blastSmoke=('),to=changed.indexOf(soot);
    return (changed.slice(0,from)+changed.slice(to)).replace('B,band,FIRE_RAMP,SMOKE_RAMP','B,band')
      .replace('const all = ps.list;\n      ps.list = blastSmoke(p, all, S);\n      '+draw+'\n      ps.list = all;',draw);
  }
});

test('the burst, the fire and the light are those of the second drawing',()=>{
  for(const seed of [7,53,3,1234]){
    const [a,b]=[second,third].map(e=>smokeDrawing('blast','whole',seed,e));
    let differ=0;
    for(let n=0;n<effects.blast.length;n++){
      const color=a.read(n).color.slice(),light=a.read(n).light.slice(),f=b.read(n);
      assert.ok(same(light,f.light),seed+' F'+n);
      if(n<10)assert.ok(same(color,f.color),seed+' F'+n);
      else differ+=!same(color,f.color);
    }
    assert.ok(differ>50,seed+' '+differ);
  }
});

// Seeds nobody looked at while drawing are part of this, next to the ones named in the review.
const named=[3,7,9,53,65,70],others=Array.from({length:30},(_,i)=>200+i*37),frames=[24,30,32,36,40,44,48];
const rows=[...named,...others].map(seed=>({seed,found:[undefined,second,third].map(e=>{
  const at=smokeDrawing('blast','smoke',seed,e);
  return Object.fromEntries(frames.map(n=>[n,balance(at,at.read(n))]));
})}));
const average=(v,list,key)=>mean(rows.flatMap(r=>list.map(n=>key(r.found[v][n]))));

test('it stays on the floor on both sides until F44, with more smoke low down than before',()=>{
  const weak=b=>Math.min(...b.touch),empty=b=>+!weak(b),late=[32,36,40,44];
  const report=JSON.stringify([0,1,2].map(v=>[empty,weak,b=>b.low].map(key=>average(v,late,key))));
  assert.ok(average(1,late,empty)>.35&&average(2,late,empty)<.03,report);
  assert.ok(average(2,late,weak)>average(0,late,weak)*2,report);
  assert.ok(average(2,late,b=>b.low)>average(1,late,b=>b.low)*1.2,report);
  // It lies on the floor instead of filling the space above it.
  assert.ok(average(2,late,b=>b.low)<average(0,late,b=>b.low)*2.2,report);
  assert.ok(average(2,[48],empty)<average(1,[48],empty)*.6,report);
  for(const n of late)assert.ok(weak(rows[2].found[2][n])>20,'seed 9 F'+n);
});

test('it leans less than the second drawing and as much as the original, but it still leans',()=>{
  const share=b=>b.share,centre=b=>Math.abs(b.centre);
  const report=JSON.stringify([0,1,2].map(v=>[share,centre].map(key=>average(v,frames,key))));
  for(const key of [share,centre]){
    assert.ok(average(2,frames,key)<average(1,frames,key)*.65,report);
    // A mirrored smoke would have almost nothing left here.
    assert.ok(average(2,frames,key)>average(0,frames,key)*.6,report);
  }
  for(const [seed,n] of [[70,40],[65,44],[7,32]]){
    const [,b,c]=rows.find(r=>r.seed===seed).found.map(f=>centre(f[n]));
    assert.ok(c<b*.75,[seed,n,b,c].join(' '));
  }
  // The side that carried more smoke still does.
  const leaning=rows.filter(r=>centre(r.found[1][32])>6),kept=leaning.filter(r=>r.found[1][32].centre*r.found[2][32].centre>0);
  assert.ok(leaning.length>=12&&kept.length>=leaning.length*.85,kept.length+'/'+leaning.length);
});

test('nothing in the drawing names a seed, and the earlier drawings are still in it word for word',()=>{
  const text=readFileSync(new URL('../src/effects/material-parts/smoke-drafts.js',import.meta.url),'utf8');
  assert.ok(!/^import /m.test(text)&&!/\bseed\s*(===|!==|==|%|\))/.test(text.slice(text.indexOf('createBlastThird'))));
  const sources=[second,third].map(e=>smokeDrawing('blast','whole',17,e).project.source);
  for(const source of sources)for(const earlier of [createBlastSmoke,createBlastDraft])assert.ok(source.includes(String(earlier)));
  assert.deepEqual(sources.map(s=>s.includes(String(createBlastThird))),[false,true]);
});

test('what is left at the end is as soft as in the second drawing, and moves as calmly',()=>{
  const hard=f=>{
    let sum=0,count=0;
    for(let i=1;i<f.color.length;i++){
      const [p,q]=[f.color[i-1]>>>24,f.color[i]>>>24];
      if(p||q){sum+=Math.abs(p-q);count++;}
    }
    return sum/count;
  };
  const edge=[[],[]],step=[[],[]],sums=[[],[]];
  for(const seed of [3,7,9,53,70,1234])for(const [v,e] of [second,third].entries()){
    const at=smokeDrawing('blast','smoke',seed,e);
    let before,largest=0;
    for(let n=12;n<=72;n++){
      const f=at.read(n),now=balance(at,f);
      if(before&&now.sum>200)largest=Math.max(largest,Math.abs(now.centre-before.centre));
      before=now;
      if(n>=56&&n%4===0)edge[v].push(hard(f));
      if(n===62)sums[v].push(now.sum);
    }
    step[v].push(largest);
  }
  const report=JSON.stringify([edge,step,sums].map(list=>list.map(mean)));
  assert.ok(mean(edge[1])<mean(edge[0])*1.05,report);
  assert.ok(mean(step[1])<mean(step[0])*1.05,report);
  assert.ok(mean(sums[1])>mean(sums[0])*.95&&mean(sums[1])<mean(sums[0])*1.2,report);
});

test('the smoke follows the size of the complete effect like the original does',()=>{
  const width=(size,e)=>mean([7,3,9].flatMap(seed=>{
    const cue=smokeCue('blast','whole',seed,e);
    cue.options.size=size;
    const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
    return [25,34].map(n=>{
      const f=renderProject(project,n/30,{compiled,planesOnly:true}).frame,columns=new Set();
      f.color.forEach((c,i)=>{if(c>>>24>=100)columns.add(i%f.w);});
      return columns.size;
    });
  }));
  for(const size of [.5,1,1.5]){
    const [before,after]=[width(size),width(size,third)];
    assert.ok(after>before*.85&&after<before*1.3,[size,before,after].join(' '));
  }
});
