// Per-seed integration checks. The printed alpha masks use the first study's
// original coordinates and 50% threshold. For final pixels see a-combat-screen.
import {pair} from '../../tools/material-research/combat-pair.js';

const mean=f=>f.color.reduce((a,c)=>a+(c>>>24),0)/255;
for(const seed of [5,17,53,79]){
  const info={};
  for(const step of ['full','reduce']){
    const s=pair({view:'volley',seed,step});
    const masks=[[],[]],bar=[[],[]];
    for(let n=0;n<s.length;n++)s.read(n).forEach(({stats},i)=>{
      masks[i].push(stats.units[0].ink);bar[i].push(stats.follow??0);
    });
    info[step]=masks.map((values,i)=>{
      let best=0,streak=0,end=-1;
      values.forEach((v,n)=>{
        streak=v>=.5?streak+1:0;
        if(streak>best){best=streak;end=n}
      });
      return [end-best+1,end,best,+(Math.max(...bar[i])*100).toFixed(1)];
    });
    const [,shot]=s.read(45,'first');
    info[step+'Alphas']=Math.round(mean(shot.frame));
  }
  console.log(seed,JSON.stringify(info));
}
for(const delay of [0,2,4])for(const material of ['lightning','ice','fire']){
  const s=pair({view:'signal',delay,material});
  const {stop,tape,path}=s;
  const q=s.read(stop-1,'front');
  console.log(material,delay,stop,tape.contact.x,tape.at(stop).x,path.center(stop).x,
    q.map(v=>Math.round(v.stats.units[0].ink*100)));
}
