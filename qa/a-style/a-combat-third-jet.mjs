import {pieces} from './a-combat-jet.mjs';
import {jetKeys} from '../../tools/material-research/combat-pair.js';
import {aimHistory} from '../../tools/material-research/combat-input.js';
import {fireJet} from '../../tools/material-research/fire-jet.js';

export function longestHot(frame){
  let best=0,span=0;
  const columns=new Uint8Array(frame.w);
  for(let i=0;i<frame.color.length;i++)if((frame.color[i]>>>8&255)>=165)columns[i%frame.w]=1;
  for(const active of columns)best=Math.max(best,span=active?span+1:0);
  return best;
}

if(process.argv[1]?.endsWith('a-combat-third-jet.mjs')){
  for(const [name,keys] of Object.entries(jetKeys))for(const limit of [undefined,'thin','grain']){
    const frames=[];
    for(const seed of [5,17,53,79]){
      const track={...aimHistory(keys),bridge:true,limit},study=fireJet(seed,track);
      for(let n=68;n<=80;n++){
        const f=study.read(n,'flame','second');
        frames.push(pieces(f,track.pose(n)));
      }
      if(seed===79&&name==='edge'){
        const f=study.read(130,'flame','second');
        console.log('edge 130',limit,longestHot(f),pieces(f,track.pose(130)));
      }
    }
    const sum=k=>frames.reduce((s,f)=>s+f[k],0);
    console.log(name,limit,'main %',+(100*sum('at')/sum('total')).toFixed(2),
      'lit, perimeter, edge',sum('bright'),sum('perimeter'),sum('clipped'));
  }
}
