// The second drawing of the ground explosion's smoke, still under review.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createCatalogCueProject} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {effects,ground,smokeCue,smokeDrawing} from '../tools/smoke-masses/drawings.js';
import {mean,same,smokeEditionTests} from './smoke-editions.mjs';

const {edition,drafts:[draft]}=effects.blast;
const core='const {Particles,Bits,Lights,Blazes,P,PF,B,band}=m1;',soot='const SOOT = hex("#0d0a12"),',draw='ps.draw(p, "back");';

smokeEditionTests('blast',{
  edition:draft,
  fixture:'small-explosion-original.json',
  extra:10,sheet:120,
  palettes:[{},{seed:17},{seed:1234,palette:['#101040','#2030a0','#3060ff','#40a0ff','#80d0ff','#a0e8ff','#d0f8ff','#ffffff']}],
  otherOptions:[{size:.5},{size:1.5},{stone:'#805030'}],
  foreign:['pixelfx-smoke-bomb','extracted-smoke-bomb-pixels','extracted-small-explosion-sim-dust'],
  refused:[[core,core.replace('m1','m9')],[soot,'const SOOT = hex("#0d0a13"),'],[draw,'ps.draw(p, "front");']],
  packaged(changed){
    const from=changed.indexOf('const blastSmoke=('),to=changed.indexOf(soot);
    return (changed.slice(0,from)+changed.slice(to)).replace('B,band,FIRE_RAMP,SMOKE_RAMP','B,band')
      .replace('const all = ps.list;\n      ps.list = blastSmoke(p, all, S);\n      '+draw+'\n      ps.list = all;',draw);
  }
});

test('the dust stays on the floor on both sides until about F40, without being mirrored',()=>{
  const all=[[],[],[]],weak=[[],[],[]],alike=[];
  for(const seed of [3,7,9,17,53,79,1,2,5,12,20,31,44,58])for(const [v,e] of [undefined,edition,draft].entries()){
    const drawing=smokeDrawing('blast','smoke',seed,e);
    for(const n of [26,32,36,40]){
      const {left,right}=ground(drawing,drawing.read(n),10,48);
      all[v].push(left+right);weak[v].push(Math.min(left,right));
      if(v===2&&n===32)alike.push(Math.min(left,right)/Math.max(left,right,1));
    }
  }
  const [a,b]=[all,weak].map(sums=>sums.map(mean)),report=JSON.stringify({a,b,alike});
  assert.ok(a[1]<a[0]*.4&&a[2]>a[0]*.8&&a[2]<a[0]*1.2,report);
  assert.ok(b[1]<b[0]*.35&&b[2]>b[0]*.75,report);
  // Each side has as much as its own puffs give it.
  assert.ok(Math.min(...alike)<.6&&Math.max(...alike)>.8,report);
});

test('what the fire left ends softer: a weaker edge than the confirmed drawing',()=>{
  // The mean step between neighbouring cells of dark smoke on a bright ground.
  const edge=(e,seed)=>{
    const drawing=smokeDrawing('blast','smoke',seed,e);
    let sum=0,count=0;
    for(const n of [56,60,64,68,72]){
      const f=drawing.read(n);
      for(let i=1;i<f.color.length;i++){
        const [p,q]=[f.color[i-1],f.color[i]].map(c=>c>>>24);
        if(!p!==!q||p&&q){sum+=Math.abs(p-q);count++;}
      }
    }
    return sum/count;
  };
  const seeds=[3,7,53,9,17,79],[before,after]=[edition,draft].map(e=>mean(seeds.map(seed=>edge(e,seed))));
  assert.ok(after<before*.8,before+' '+after);
});

test('the burst stays the confirmed one: only the dust near the floor differs in the first ten frames',()=>{
  for(const seed of [7,53,3]){
    const [a,b,c]=[undefined,edition,draft].map(e=>smokeDrawing('blast','whole',seed,e));
    for(let n=0;n<=10;n++){
      const [p,q]=[b,c].map(d=>d.read(n).color.slice());
      assert.ok(same(a.read(n).light,c.read(n).light),seed+' F'+n);
      p.forEach((v,i)=>{if(v!==q[i])assert.ok(b.y-Math.floor(i/(b.x*2))<=24,seed+' F'+n+' '+i);});
    }
  }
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
    const [before,after]=[width(size),width(size,draft)];
    assert.ok(after>before*.85&&after<before*1.25,[size,before,after].join(' '));
  }
});
