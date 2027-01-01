// Reproduce the research masks without a browser. No timing or user score is inferred.
import {arena} from '../../tools/material-research/combat-lab.js';
import {collisionTape} from '../../tools/material-research/combat-input.js';
const seeds=[5,17,53,79];
const pct=x=>Number((100*x).toFixed(1));
function mask(stats){
  const [a,b,c]=stats.units;
  return [a.ink,a.hp,b?.ink??0,c?.ink??0,stats.follow??0,a.glare];
}
function run(values){
  let best=0,streak=0;
  for(const a of values){streak=a>=.5?streak+1:0;best=Math.max(best,streak)}
  return best;
}
function last(a,p){return a.findLastIndex(p)}
function bounds(a){return [Math.min(...a),Math.max(...a)]}
function stats(s,only='all'){
  const rows=Array.from({length:s.length},(_,n)=>{
    const {frame,stats}=s.read(n,only);
    return {v:mask(stats),active:frame.color.some(c=>c>>>24)||frame.light.some(l=>l&0xffffff)};
  });
  const vals=rows.map(r=>r.v);
  return {at:n=>vals[n].map(pct),peak:vals[0].map((_,i)=>pct(Math.max(...vals.map(v=>v[i])))),
    longest:[0,1].map(i=>run(vals.map(v=>v[i]))),
    clear:[0,1].map(i=>last(vals,v=>v[i]>=.2)+1),last:last(rows,r=>r.active)};
}

for(const [name,params,only,focus] of [
  ['flight',{view:'flight'},'all',37],
  ['first',{view:'volley',rate:0},'first',70],
  ['smoke',{view:'volley',rate:0},'smoke',70],
  ...[2,3].flatMap(rate=>[60,24].map(life=>['volley'+rate+'x'+life,{view:'volley',life,rate},'all',70])),
  ...[45,90].map(angle=>['zones'+angle,{view:'zones',angle},'all',125]),
  ...[45,90].map(angle=>['behind'+angle,{view:'zones',angle},'behind',125]),
  ['ambient',{view:'hearth'},'ambient',84],['hearth',{view:'hearth'},'all',118],
  ['free',{view:'jet'},'all',239],['fixed',{view:'jet',aim:'fixed'},'all',239],
  ['jetSmoke',{view:'jet'},'smoke',278],
  ...['planned','reactive'].map(smoke=>[smoke,{view:'signal',smoke},'smoke',30])
]){
  const results=seeds.map(seed=>stats(arena({...params,seed}),only));
  const range=(field,i)=>bounds(results.map(r=>i===undefined?r[field]:r[field][i]));
  const at=results[0].at;
  console.log(name,JSON.stringify({focus,seed5:at(focus),peak5:results[0].peak,
    longest:[range('longest',0),range('longest',1)],clear:[range('clear',0),range('clear',1)],
    next:range('peak',4),last:range('last'),
    ...(name==='first'?{around:[68,69,70,71,72].map(at)}:{}),
    ...(name==='planned'||name==='reactive'?{trail:[27,29,31,33,35,37].map(at)}:{})}));
}
for(const distance of [60,212])for(const delay of [0,2,4])for(const cadence of ['even','jitter']){
  const t=collisionTape({distance,delay,cadence});
  console.log('signal',distance,delay,cadence,t.eventFrame.toFixed(2),t.stop,t.gap.toFixed(1),t.hits,t.duplicate.reason,t.late.reason);
}
