import assert from 'node:assert/strict';
import {approachTrack,inputFor,budget} from '../../tools/material-research/combat-approach.js';
import {options3,third} from '../../tools/material-research/combat-third.js';
import {pathFor} from '../../tools/material-research/combat-pair.js';

export function regression(){
  const report={hits:0,miss:0,cancel:0,early:[0,0],still:[0,0],maxCorrection:0,hold4:[[],[]]};
  for(const result of ['auto','miss','cancel'])for(const distance of [60,140,212])
    for(const speed of [180,240,360])for(const cadence of ['even','jitter'])
      for(const delay of [0,2,4])for(const moving of [false,true])for(const count of [1,2,3]){
        const o={...options3,result,distance,speed,cadence,delay,moving,count};
        const t=inputFor(o),a=pathFor(o,t),b=approachTrack(o,t);
        report[result==='auto'?'hits':result]++;
        assert.equal(t.hits,Number(result==='auto'));
        assert.equal(t.duplicate.reason,'duplicate-event');
        assert.equal(t.late.reason,'terminated-generation');
        for(const k of ['activeBodies','activeTrails','activeImpacts','activeProjectiles'])assert.equal(t.final[k],0);
        if(t.contact){
          assert.deepEqual(b.at(t.stop),t.contact);
          report.maxCorrection=Math.max(report.maxCorrection,Math.abs(t.contact.x-b.at(t.stop-1).x));
        }
        assert.ok(b.history.every(q=>q.x<=80+o.distance+13&&q.velocity>=0));
        assert.ok(b.history.filter(q=>q.waiting).length<=budget);
        for(const [i,p] of [a,b].entries()){
          const still=p.poses.slice(1,t.stop).filter((q,n)=>q.x===p.poses[n].x).length;
          if(result==='cancel'&&still)report.still[i]++;
          if(result==='cancel'&&p.wait?.n<t.stop&&(!i||still))report.early[i]++;
          if(delay===4&&result==='auto')report.hold4[i].push(still);
        }
      }
  report.hold4=report.hold4.map(row=>[Math.min(...row),Math.max(...row)]);
  return report;
}
export function extended(){
  const results={};
  for(const scenario of ['late','correct','dodge','lost']){
    const deltas=[];
    for(const distance of [60,140,212])for(const speed of [180,240,360])
      for(const cadence of ['even','jitter'])for(const moving of [false,true])for(const count of [1,2,3]){
        if(scenario==='lost'&&(moving||count!==2||cadence!=='even'))continue;
        const o={...options3,scenario,distance,speed,cadence,moving,count,delay:scenario==='late'?8:4,
          result:scenario==='dodge'?'miss':'auto'};
        const t=inputFor(o),q=approachTrack(o,t);
        assert.equal(t.hits,Number(scenario==='late'||scenario==='correct'));
        assert.ok(q.history.filter(p=>p.waiting).length<=budget);
        if(t.contact)assert.deepEqual(q.poses.at(-1),t.contact);
        deltas.push(q.poses.at(-1).x-q.poses.at(-2).x);
      }
    results[scenario]=[deltas.length,Math.min(...deltas),Math.max(...deltas)];
  }
  return results;
}
export function smokeProbe(o,n){
  const s=third(o);
  return s.read(n,'smoke').map(({frame})=>{
    let x=-1;
    for(let k=0;k<frame.color.length;k++)if(frame.color[k]>>>24)x=Math.max(x,k%frame.w);
    return x<0?null:x-s.tape.contact.x;
  });
}
if(process.argv[1]?.endsWith('a-combat-approach.mjs')){
  console.log(regression(),extended());
  for(const seed of [5,17,53,79]){
    const o={view:'signal',delay:4,material:'ice',distance:60,speed:360,moving:false,seed};
    for(const step of ['full','brake','source','drift'])console.log(seed,step,smokeProbe({...o,step},10));
  }
  for(const scenario of ['normal','dodge','correct','late','lost']){
    const s=third({scenario});
    console.log(scenario,s.stop,s.tape.hits,s.path.cleared,s.path.poses.map(p=>p.x).join(' '));
  }
}
