// Match the original fixed window as well as the gaps between shots.
export const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const f=v=>Math.round(v*100)/100;
const pct=v=>f(100*v);
function collect(rows){
  let run=0,best=0;
  for(const m of rows){
    run=m.ink>=.5?run+1:0;
    best=Math.max(best,run);
  }
  return [rows.filter(m=>m.ink>=.5).length,best];
}
export function summary(s,rows){
  const last=s.arrivals.at(-1),seed=s.o.seed;
  return rows.map(r=>{
    const range=(a,b)=>r.slice(a-36,b-35);
    const peaks=s.arrivals.map(n=>f(r[n-36].luma));
    const gaps=s.arrivals.slice(1).map((next,i)=>range(s.arrivals[i]+1,next-1));
    const recovery=gaps.map(g=>g.filter(m=>m.rings>=.5).length);
    const best=gaps.map(g=>pct(Math.max(...g.map(m=>m.rings))));
    const head=pct(Math.max(...r.map(m=>m.changed??0)));
    return {seed,span:collect(range(36,last+8)),total:collect(r),recovery,best,
      avg:pct(mean(gaps.flat().map(m=>m.rings))),head,
      bar:pct(Math.min(...r.flatMap(m=>m.bars))),peaks,
      tail:f(mean(range(last+6,last+14).map(m=>m.luma)))};
  });
}
