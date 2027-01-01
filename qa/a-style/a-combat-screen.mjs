// Invoked in Chrome over the same local server as the comparison.
import {pair} from '../../tools/material-research/combat-pair.js';
import {renderer} from '../../docs/combat-research/combat-render.js';
const seeds=[5,17,53,79];
const range=values=>[Math.min(...values),Math.max(...values)].map(v=>Number(v.toFixed(2)));
const pct=values=>range(values.map(v=>v*100));
function run(samples,get){
  let streak=0,peak=0;
  for(const m of samples)peak=Math.max(peak,streak=get(m)>=.5?streak+1:0);
  return peak;
}
const peak=(rows,k)=>Math.max(0,...rows.map(m=>m[k]??0));
function localY(image){
  const d=image.data;
  let y=0,count=0;
  for(let i=-13;i<=13;i++)for(let j=-13;j<=13;j++){
    if(i*i+j*j>169)continue;
    const k=4*((135+j)*480+348+i);
    y+=d[k]*.2126+d[k+1]*.7152+d[k+2]*.0722;count++;
  }
  return y/count;
}
export function volley(life,rate,step,mode='color',backdrop='dark'){
  const runs=seeds.map(seed=>{
    const s=pair({view:'volley',seed,life,rate,step,mode,backdrop});
    const draw=renderer(s);
    const rows=[[],[]];
    for(let n=0;n<s.length;n++){
      draw(n).forEach(({metrics:m,image},i)=>rows[i].push({...m,y:localY(image)}));
    }
    return rows.map(r=>({
      streak:run(r,m=>m.ink),bar:run(r,m=>m.hp),potential:peak(r,'follow'),blocked:peak(r,'blocked'),
      changed:peak(r,'changed'),error:peak(r,'headError'),
      low:Math.min(...r.map(m=>m.bars[0])),
      minEdge:Math.min(...r.map(m=>m.edge??255)),
      rings:r[45].rings,bar45:r[45].bars[0],delta:s.arrivals.map(n=>r[n].y-r[n-1].y),
      ring70:r[70]?.rings,bar70:r[70]?.bars[0]
    }));
  });
  return runs[0].map((v,i)=>Object.fromEntries(Object.keys(v).map(k=>[k,k==='delta'?
    v.delta.map((_,j)=>range(runs.map(r=>r[i].delta[j]))):
    (['streak','bar','error','minEdge'].includes(k)?range:pct)(runs.map(r=>r[i][k]??0))])));
}
export function checkScene(o,n){
  const s=pair(o);
  return renderer(s)(n).map(({metrics:m})=>[m.ink,m.hp,m.visible,m.rings,...m.bars,...m.side,m.follow,m.blocked,m.changed].map(v=>v===undefined?null:+(100*v).toFixed(1)));
}
