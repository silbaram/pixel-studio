import {composite} from '../../upstream/src/core/fx.js';
import {compareRGB} from './analysis-display.js';
import {inspectIce} from './ice-analysis.js';
import {inspectSmoke} from './smoke-analysis.js';

// Only compare consecutive frames inside a phase. Composite colour without
// the additive channel, just as in the original smoke measurements.
export function measureMotion(read,key,first,last){
  const start=read(first)[key],mask=start.color.slice();
  const blank=new Uint32Array(mask.length);
  const render=(frame,out)=>composite({...frame,light:blank},out,0x221710);
  let prior=render(start,new Uint8ClampedArray(mask.length*4));
  let pixels=new Uint8ClampedArray(prior.length);
  const sums={occupied:0,alpha:0,rgb:0,strong:0};
  let pairs=0;
  for(let n=first+1;n<=last;n++){
    const frame=read(n)[key];
    render(frame,pixels);
    let union=0,occupied=0,alpha=0;
    for(let i=0;i<mask.length;i++){
      const a=mask[i]>>>24,b=frame.color[i]>>>24;
      if(!a&&!b)continue;
      union++;
      if(!a||!b)occupied++;
      if(a!==b)alpha++;
    }
    if(union){
      const {changed,large}=compareRGB(prior,pixels);
      sums.occupied+=occupied/union;
      sums.alpha+=alpha/union;
      sums.rgb+=changed/union;
      sums.strong+=large/union;
      pairs++;
    }
    [prior,pixels]=[pixels,prior];
    mask.set(frame.color);
  }
  if(!pairs)throw RangeError('No occupied frame pairs');
  for(const k of Object.keys(sums))sums[k]=100*sums[k]/pairs;
  return {first,last,pairs,...sums};
}

export function* studyMotion(){
  const ice=inspectIce(5),smoke=inspectSmoke(5);
  for(const [reader,key,label,first,last] of [
    [ice,'body','얼음 성장',3,14],[ice,'body','얼음 정지',15,22],
    [ice,'body','얼음 반사',23,36],[ice,'body','얼음 파쇄',43,66],
    [smoke,'cloud','연막 팽창',41,67],[smoke,'cloud','연막 소멸',84,105]
  ]){
    yield {label,...measureMotion(reader,key,first,last)};
  }
}
