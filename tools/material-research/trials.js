import {candidate,fps,width,height,gapThreshold} from '../electric-study/bolt.js';
import {original,sourceId} from '../electric-study/playback.js';

// Fixed native sizes. A trial has 45 consecutive animation frames and the
// same short, blank pause afterwards. Never trim gaps inside an animation.
export const frames=45,pauseFrames=6,nativeSize=264;
export const conditions=['mono','game'];
// Omit the previous comparison seeds and clips touching a source boundary.
export const seedPool=[29,31,41,53,61,67,71,79,89,101];
export const materials=[
  {id:sourceId,start:12,target:'전기',label:'낙뢰'},
  {id:'fire/flame-pillar',start:17,target:'불',label:'화염 기둥'},
  {id:'water/geyser',start:36,target:'물',label:'간헐천'},
  {id:'ice/ice-spikes',start:7,target:'얼음',label:'얼음 가시'},
  {id:'explosions/smoke-bomb',start:23,target:'연기',label:'연막'}
];

function shuffle(values,random){
  const items=values.slice();
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}

export function makeTrials(mode='all',random=Math.random){
  if(!['all','identify','compare'].includes(mode))throw RangeError('Unknown trial mode');
  const seeds=shuffle(seedPool,random);
  const trials=[];
  if(mode!=='compare'){
    for(const material of shuffle(materials,random)){
      trials.push({kind:'identify',condition:'mono',seed:seeds.pop(),...material});
    }
  }
  if(mode==='identify')return trials;
  const paths=seeds.slice(0,3);
  // Counterbalance left/right for each path, plus two identical controls
  // of each variant. Reuse the exact same pairs under both viewing conditions.
  const pairs=[];
  function pair(seed,left,right){
    pairs.push({kind:'compare',start:12,seed,left,right});
  }
  for(const seed of paths){
    pair(seed,'keep','gap');
    pair(seed,'gap','keep');
  }
  for(const [i,variant] of ['keep','gap','keep','gap'].entries())pair(paths[i%3],variant,variant);
  for(const condition of shuffle(conditions,random)){
    for(const pair of shuffle(pairs,random))trials.push({...pair,condition});
  }
  return trials;
}

// Both panels receive the same integer frame before painting. Prepare a clip
// once so playback never has to fast-forward a simulation on a loop boundary.
export function clipFor(trial){
  const {seed,start}=trial;
  if(trial.kind==='identify'){
    const render=original(trial.id,seed);
    return Array.from({length:frames},(_,i)=>{
      const frame=render(start+i);
      return [{...frame,color:frame.color.slice(),light:frame.light.slice()}];
    });
  }
  return Array.from({length:frames},(_,i)=>[trial.left,trial.right].map(variant=>
    candidate(seed,start+i,{gaps:variant==='gap'})));
}

export function summarize(results){
  const clips=results.filter(r=>r.kind==='identify');
  const identification={total:clips.length,correct:clips.filter(r=>r.answer===r.target).length,
    unsure:clips.filter(r=>r.answer==='모르겠음').length};
  const comparison=[];
  for(const condition of conditions){
    const trials=results.filter(r=>r.kind==='compare'&&r.condition===condition);
    if(!trials.length)continue;
    const row={condition,controls:0,matched:0,falseAlarms:0,controlUnsure:0,
      different:0,detected:0,missed:0,unsure:0,keep:0,gap:0,tie:0};
    for(const t of trials){
      if(t.left===t.right){
        row.controls++;
        if(t.answer==='same')row.matched++;
        else if(t.answer==='different')row.falseAlarms++;
        else row.controlUnsure++;
        continue;
      }
      row.different++;
      if(t.answer==='different'){
        row.detected++;
        if(t.preference==='tie')row.tie++;
        else if(t.preference==='left'||t.preference==='right')row[t[t.preference]]++;
        else throw Error('A detected difference needs a preference or tie');
      }else if(t.answer==='same')row.missed++;
      else row.unsure++;
    }
    comparison.push(row);
  }
  return {identification,comparison};
}

export function report(profile,results){
  return {schema:'pixel-studio/material-review@2',profile,
    settings:{fps,frames,pauseFrames,nativeSize,width,height,gapThreshold,style:'A',
      mono:{mono:true,unlit:true},game:{mono:false,unlit:false}},
    results,summary:summarize(results)};
}
