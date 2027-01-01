// Final pixels and potential masks. The interval is fixed across both mixes.
import {third} from '../../tools/material-research/combat-third.js';
import {renderer} from '../../docs/combat-research/combat-render.js';
const seeds=[5,17,53,79];
import {summary,mean} from '../../docs/combat-research/combat-interval.js';
export function volley3(seed,rate,step,mode='color',backdrop='dark'){
  const s=third({view:'volley',seed,rate,step,mode,backdrop}),read=renderer(s);
  const last=s.arrivals.at(-1),rows=[[],[]];
  let sameLast=true;
  for(let n=36;n<s.length;n++){
    const frames=read(n);
    frames.forEach(({metrics},i)=>rows[i].push(metrics));
    if(n>=last&&!frames[0].image.data.every((c,i)=>c===frames[1].image.data[i]))sameLast=false;
  }
  return summary(s,rows).map(row=>({...row,sameLast}));
}
export function zones3(angle,wall,rank,mode='mono'){
  const make=seed=>renderer(third({view:'zones',angle,wall,rank,mode,seed}));
  const out=[];
  for(const seed of seeds){
    const draw=make(seed);
    for(const n of [125,126,127])out.push(draw(n).map(({metrics:m})=>
      [m.luma,m.rings,m.side[0],m.side[1],Math.min(...m.bars),m.visible]));
  }
  return [0,1].map(i=>out[0][0].map((_,k)=>{
    const v=out.map(row=>row[i][k]);
    return [Math.min(...v),mean(v),Math.max(...v)].map(v=>+(v*(k?100:1)).toFixed(2));
  }));
}
