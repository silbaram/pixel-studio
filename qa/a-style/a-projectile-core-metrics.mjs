// node qa/a-style/a-projectile-core-metrics.mjs
import {projectileStudy} from '../../tools/material-research/projectiles.js';
import {composite} from '../../upstream/src/core/fx.js';
import {inspect,tone} from '../projectile-target.mjs';

const mean=arr=>arr.reduce((a,b)=>a+b,0)/arr.length;
const fixed=v=>+v.toFixed(3);
function readings(s,version){
  const {x,y}=s.events.hit.contact;
  const seq=Array.from({length:25},(_,age)=>{
    const f=s.read(s.stop+age,'hit','all',version);
    const metrics=inspect(f,s.target);
    const px=new Uint8ClampedArray(f.w*f.h*4);
    composite(f,px,0x221710,1);
    const screen=new Uint32Array(px.buffer);
    const additive=[],center=[];
    for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
      if(i*i+j*j>100)continue;
      const k=(j+y)*f.w+i+x;
      additive.push(tone(f.light[k]));
      center.push(tone(screen[k]));
    }
    return {...metrics,add:mean(additive),center:mean(center)};
  });
  return {seq,recovery:1+seq.findLastIndex(p=>p.contrast<80)};
}

const rows=[];
for(const seed of [5,17,53,79])for(const route of ['normal','bend'])for(const signal of [7,18,undefined]){
  const s=projectileStudy('lightning',seed,route,signal);
  const pair=['second','core'].map(v=>readings(s,v));
  rows.push(pair);
  if(seed===5&&route==='bend'&&s.stop===42){
    for(const r of pair)console.table(r.seq.slice(0,3).map(p=>
      Object.fromEntries(Object.entries(p).map(([k,v])=>[k,fixed(v)]))));
    console.log('seed 5 bend recover',pair.map(r=>r.recovery));
  }
}
for(const age of [0,1,2])for(const field of ['energy','add','center','white','alpha','contrast']){
  const values=rows.map(pair=>pair.map(r=>r.seq[age][field]));
  const change=values.map(([a,b])=>field==='energy'?100*(b/a-1):b-a);
  console.log(age,field,'means',...[0,1].map(i=>fixed(mean(values.map(r=>r[i])))),
    'delta min, max',fixed(Math.min(...change)),fixed(Math.max(...change)));
}
console.log('80% recovery, mean',...[0,1].map(i=>fixed(mean(rows.map(r=>r[i].recovery)))),
  'changed',rows.filter(([a,b])=>a.recovery!==b.recovery).length,'/',rows.length);
