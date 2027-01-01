// Overlap in flight, separated parts after a short shot and rear unit recovery.
import {arena} from '../../tools/material-research/combat-lab.js';
import {previewRoute} from '../../tools/material-research/combinations/forms.js';
import {width} from '../../tools/material-research/combat-input.js';

for(const route of ['normal','bend']){
  const path=previewRoute(route),n=path.stop/2;
  const {x,y}=path.at(n);
  for(const seed of [5,17,53,79]){
    const study=arena({view:'flight',route,seed});
    const [arc,ice,fire]=['lightning','ice','fire'].map(m=>study.read(n,m).frame);
    // Sample the first projectile's actual painted core disk, before glow.
    let used=0,hidden=0,both=0;
    for(let i=-16;i<=16;i++)for(let j=-16;j<=16;j++){
      if(i*i+j*j>256)continue;
      const k=(y+j)*width+x-16+i;
      if((arc.color[k]>>>24)<128)continue;
      used++;
      if((ice.color[k]>>>24)>=128)hidden++;
      if((fire.color[k]>>>24)>=128)both++;
    }
    console.log('heads',route,n,seed,'lightning / under ice / under fire',used,hidden,both);
  }
}
for(const material of ['lightning','ice','fire'])for(const result of ['auto','cancel','miss']){
  const s=arena({view:'signal',distance:60,speed:360,delay:0,cadence:'even',material,result,seed:5});
  const last=['front','wake','smoke'].map(k=>{
    let end=-1;
    for(let n=s.stop;n<s.length;n++){
      const f=s.read(n,k).frame;
      if(f.color.some(c=>c>>>24)||f.light.some(l=>l&0xffffff))end=n-s.stop;
    }
    return end;
  });
  console.log('short',material,result,s.stop,'last front / wake / smoke',last);
}
for(const material of ['lightning','ice','fire'])for(const [delay,cadence] of [[0,'even'],[4,'jitter']]){
  const s=arena({view:'signal',material,seed:5,delay,cadence});
  const inks=Array.from({length:s.stop},(_,n)=>s.read(n,'front').stats.units[0].ink);
  console.log('delivery',material,delay,cadence,s.stop,'first 10%, peak % before stop',
    inks.findIndex(v=>v>=.1),Math.round(Math.max(...inks)*100));
}
for(const [rate,life] of [[0,60],[2,24],[3,24],[3,60]]){
  const rows=[5,17,53,79].map(seed=>{
    const s=arena({view:'volley',rate,life,seed});
    const series=Array.from({length:s.length},(_,n)=>{
      const {units}=s.read(n,rate?'all':'first').stats;
      return [units[1].ink,units[1].hp,units[2].ink,units[2].hp];
    });
    return series[0].map((_,i)=>{
      let best=0,len=0;
      for(const v of series)best=Math.max(best,len=v[i]>=.5?len+1:0);
      return [best,series.findLastIndex(v=>v[i]>=.2)+1];
    });
  });
  const ranges=rows[0].map((item,i)=>item.map((_,j)=>{
    const v=rows.map(r=>r[i][j]);
    return [Math.min(...v),Math.max(...v)];
  }));
  console.log('rear L, L bar, R, R bar [longest,clear]',rate,life,JSON.stringify(ranges));
}
