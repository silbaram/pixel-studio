import {aimHistory} from '../../tools/material-research/combat-input.js';
import {jetKeys} from '../../tools/material-research/combat-pair.js';
import {fireJet} from '../../tools/material-research/fire-jet.js';

export function pieces(f,p){
  const seen=new Uint8Array(f.color.length),w=f.w;
  let total=0,at=0,groups=0,clipped=0,perimeter=0,bright=0,inner=0;
  const hot=k=>(f.color[k]>>>8&255)>=165;
  for(let k=0;k<seen.length;k++){
    if(seen[k]||!(f.color[k]>>>24))continue;
    const list=[k];seen[k]=1;
    let feeder=false;
    for(let i=0;i<list.length;i++){
      const j=list[i],x=j%w,y=Math.floor(j/w);
      if((x-p.x)**2+(y-p.y)**2<=9)feeder=true;
      if(!x||!y||x===w-1||y===f.h-1)clipped++;
      if(hot(j))bright++;
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
        const key=j+u+v*w;
        const live=x+u>=0&&x+u<w&&(f.color[key]>>>24);
        if(Math.abs(u)+Math.abs(v)===1){
          if(!live)perimeter++;
          if(hot(j)&&(!live||!hot(key)))inner++;
        }
        if(!live||seen[key])continue;
        seen[key]=1;list.push(key);
      }
    }
    total+=list.length;
    if(feeder)at+=list.length;
    if(list.length>=6)groups++;
  }
  return {total,groups,at,clipped,perimeter,bright,inner};
}
export function check(keys,seed,bridge){
  const track={...aimHistory(keys),bridge},study=fireJet(seed,track);
  return Array.from({length:13},(_,i)=>pieces(study.read(68+i,'flame','second'),track.pose(68+i)));
}
if(process.argv[1]?.endsWith('a-combat-jet.mjs')){
  for(const [name,keys] of Object.entries(jetKeys))for(const bridge of [false,true]){
    const frames=[5,17,53,79].flatMap(seed=>check(keys,seed,bridge));
    const sum=k=>frames.reduce((v,f)=>v+f[k],0);
    console.log(name,bridge,'groups avg/max',+(sum('groups')/frames.length).toFixed(2),Math.max(...frames.map(f=>f.groups)),
      'main %',+(100*sum('at')/sum('total')).toFixed(2),'pixels',sum('total'),'edge cells',sum('clipped'),'perimeter',sum('perimeter'),'inner/bright',sum('inner'),sum('bright'));
  }
}
