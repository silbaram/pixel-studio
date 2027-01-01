// node qa/a-style/a-projectile-second-metrics.mjs
// Inspect the same coloured rings as dummy(), without its wooden stand.
import {projectileStudy} from '../../tools/material-research/projectiles.js';
import {inspect} from '../projectile-target.mjs';

const avg=list=>list.reduce((a,b)=>a+b,0)/list.length;
const dec=n=>+n.toFixed(1);
const summary=list=>[Math.min(...list),avg(list),Math.max(...list)].map(dec).join('/');
for(const [kind,end] of [['lightning','cancel'],['lightning','hit'],['ice','hit']]){
  for(const version of end==='cancel'?['first','second']:['first','glow','shape','second']){
    const rows=[];
    for(const seed of [5,17,53,79])for(const path of ['normal','bend'])for(const signal of [7,18,undefined]){
      const s=projectileStudy(kind,seed,path,signal),at=s.stop;
      const pre=inspect(s.read(at-1),s.target);
      const seq=Array.from({length:end==='hit'?25:4},(_,age)=>{
        const frame=s.read(at+age,end,'all',version);
        const metrics=inspect(frame,s.target);
        metrics.energy=100*metrics.energy/pre.energy;
        return metrics;
      });
      const recovery=1+seq.findLastIndex(pt=>pt.contrast<80);
      const core=[];
      if(kind==='ice')for(let age=2;age<=5;age++){
        const trail=s.read(at+age,end,'trail',version);
        core.push(trail.color.reduce((n,c)=>n+Number(c>>>24>=230),0));
      }
      const key=kind==='ice'?seed===53&&path==='normal'&&at===36:seed===5&&path==='bend'&&at===(end==='hit'?42:18);
      if(key)console.log('example',kind,end,version,...['energy','alpha','white','contrast'].map(k=>k+' '+seq.slice(0,6).map(t=>dec(t[k])).join(',')),recovery,core);
      rows.push({recovery,core:avg(core.length?core:[0]),...Object.fromEntries(['energy','alpha','white','contrast'].map(k=>[k,seq.map(d=>d[k])]))});
    }
    const mean=(field,n)=>dec(avg(rows.map(row=>row[field][n])));
    const zone=(field,from,to)=>dec(avg(rows.map(row=>avg(row[field].slice(from,to)))));
    const duration=kind==='ice'?2:3;
    console.log(kind,end,version,'energy%',...Array.from({length:end==='hit'?3:4},(_,i)=>mean('energy',i)),
      'alpha early/late',zone('alpha',0,duration),zone('alpha',3,17),'white',zone('white',0,duration),
      'contrast',zone('contrast',0,duration),'recover80',summary(rows.map(r=>r.recovery)),
      'solid',dec(avg(rows.map(r=>r.core))));
  }
}
