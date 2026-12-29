// The fourth drawing of the ground explosion's smoke, confirmed next to the first.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlastSmoke} from '../src/effects/material-parts/smoke-masses.js';
import {createBlastDraft,createBlastFourth,createBlastThird} from '../src/effects/material-parts/smoke-drafts.js';
import {createCatalogCueProject} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {balance,effects,plate,smokeCue,smokeDrawing} from '../tools/smoke-masses/drawings.js';
import {mean,same,smokeEditionTests} from './smoke-editions.mjs';

const [,fourth]=effects.blast.editions,[,third]=effects.blast.drafts;
const core='const {Particles,Bits,Lights,Blazes,P,PF,B,band}=m1;',soot='const SOOT = hex("#0d0a12"),',draw='ps.draw(p, "back");';

smokeEditionTests('blast',{
  edition:fourth,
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

test('the burst, the fire, the light and the end are those of the third drawing',()=>{
  for(const seed of [7,9,74,1234]){
    const [a,b]=[third,fourth].map(e=>smokeDrawing('blast','whole',seed,e)),differ=[];
    for(let n=0;n<effects.blast.length;n++){
      const {color,light}=a.read(n),copy=color.slice(),glow=light.slice(),f=b.read(n);
      assert.ok(same(glow,f.light),seed+' F'+n);
      if(!same(copy,f.color))differ.push(n);
    }
    // Only while there is dust under the column.
    assert.ok(differ.length>20&&differ[0]>20&&differ.at(-1)<62,seed+' '+differ);
  }
});

// The scenes named in the review, and seeds nobody looked at while drawing.
const scenes=[[9,36],[9,40],[9,44],[24,40],[104,44],[17,32],[74,38]],others=Array.from({length:30},(_,i)=>300+i*41);
const span=[32,36,40,44],rows=[...new Set(scenes.map(([seed])=>seed)),...others].map(seed=>({seed,found:[third,fourth].map(e=>{
  const at=smokeDrawing('blast','smoke',seed,e);
  return Object.fromEntries([...span,38,46,48,50,52].map(n=>{
    const f=at.read(n);
    let below=0;
    for(let i=(at.y+1)*f.w;i<f.color.length;i++)below+=f.color[i]>>>24>=32;
    return [n,{...balance(at,f),...plate(at,f),below}];
  }));
})}));
const average=(v,list,key)=>mean(rows.flatMap(r=>list.map(n=>key(r.found[v][n]))));

test('no dark flat dust stays behind under the column',()=>{
  const keys=[f=>f.apart,f=>f.dark,f=>f.below],report=JSON.stringify([0,1].map(v=>keys.map(key=>average(v,span,key))));
  assert.ok(average(1,span,keys[0])<average(0,span,keys[0])*.65,report);
  assert.ok(average(1,span,keys[1])<average(0,span,keys[1])*.8,report);
  // Nor does it hang below the ground.
  assert.ok(average(1,span,keys[2])<average(0,span,keys[2])*.7,report);
  for(const [seed,n] of scenes){
    const [a,b]=rows.find(r=>r.seed===seed).found.map(f=>f[n]);
    assert.ok(b.apart<a.apart*.7&&b.dark<a.dark*.85,[seed,n,a.apart,b.apart,a.dark,b.dark].join(' '));
  }
  // In every seed, not on average only. Where the column still stands on the floor (1079) it stays about as dark.
  for(const {seed,found:[a,b]} of rows)assert.ok(mean(span.map(n=>b[n].apart))<mean(span.map(n=>a[n].apart)),seed);
});

test('the smoke still stands on the floor on both sides until F44, and leans no more than before',()=>{
  const empty=f=>+!Math.min(...f.touch),report=JSON.stringify([0,1].map(v=>[empty,f=>f.low,f=>f.share,f=>Math.abs(f.centre)].map(key=>average(v,span,key))));
  assert.ok(average(1,span,empty)<.05,report);
  assert.ok(average(1,span,f=>f.low)>average(0,span,f=>f.low)*.8,report);
  assert.ok(average(1,span,f=>f.share)<average(0,span,f=>f.share)*1.1,report);
  assert.ok(average(1,span,f=>Math.abs(f.centre))<average(0,span,f=>Math.abs(f.centre))*1.15,report);
  // Its own balance, not a mirrored one.
  assert.ok(average(1,span,f=>f.share)>.03,report);
});

test('the dust goes when the column has left the floor',()=>{
  const late=[46,48,50,52],dark=late.map(n=>[0,1].map(v=>average(v,[n],f=>f.dark)));
  for(const [a,b] of dark.slice(0,2))assert.ok(b<a*.8,JSON.stringify(dark));
  // What is dark after that is smoke of the column itself, the same as before.
  for(const [i,[a,b]] of dark.entries())assert.ok(b<a*1.05&&(!i||b<dark[i-1][1]),JSON.stringify(dark));
  const seed74=rows.find(r=>r.seed===74).found;
  assert.ok(late.every(n=>seed74[1][n].dark<20)&&seed74[0][46].dark>200,JSON.stringify(late.map(n=>seed74.map(f=>f[n].dark))));
});

test('it moves as calmly as the third drawing under the column',()=>{
  const largest=[[],[]];
  for(const seed of [9,17,24,50,58,74,104,113])for(const [v,e] of [third,fourth].entries()){
    const at=smokeDrawing('blast','smoke',seed,e);
    let before,most=0;
    for(let n=20;n<=60;n++){
      const f=at.read(n),now=[];
      for(let y=at.y-34;y<at.y+6;y++)for(let x=at.x-44;x<at.x+44;x++)now.push(f.color[y*f.w+x]>>>24);
      if(before)most=Math.max(most,now.reduce((sum,a,i)=>sum+Math.abs(a-before[i]),0)/255);
      before=now;
    }
    largest[v].push(most);
  }
  assert.ok(mean(largest[1])<mean(largest[0])*1.05,JSON.stringify(largest));
});

test('nothing in the drawing names a seed, and the earlier drawings are in it word for word',()=>{
  assert.ok(!/seed/.test(String(createBlastFourth)));
  const sources=[third,fourth].map(e=>smokeDrawing('blast','whole',17,e).project.source);
  for(const source of sources)for(const earlier of [createBlastSmoke,createBlastDraft,createBlastThird])assert.ok(source.includes(String(earlier)));
  assert.deepEqual(sources.map(s=>s.includes(String(createBlastFourth))),[false,true]);
  assert.ok(sources[1].length<100000);
});

test('the dust follows the size of the complete effect',()=>{
  for(const size of [.5,1,1.5]){
    const widths=[third,fourth].map(e=>mean([9,24,74].flatMap(seed=>{
      const cue=smokeCue('blast','whole',seed,e);
      cue.options.size=size;
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
      return [30,38].map(n=>{
        const f=renderProject(project,n/30,{compiled,planesOnly:true}).frame,columns=new Set();
        f.color.forEach((c,i)=>{if(c>>>24>=48)columns.add(i%f.w);});
        return columns.size/size;
      });
    })));
    assert.ok(widths[1]>widths[0]*.9&&widths[1]<widths[0]*1.05,[size,...widths].join(' '));
  }
});
