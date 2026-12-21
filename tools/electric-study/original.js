import {createParts,materialFrame} from '../../src/effects/material-parts/index.js';
import {clearFrame} from '../../upstream/src/core/fx.js';

export const sourceId='lightning/lightning-strike';
export function original(id,seed,keys,fps=30){
  const frame=materialFrame(id);
  let at=0,fx=createParts(id,{seed},keys);
  return n=>{
    if(n<at){at=0;fx=createParts(id,{seed},keys)}
    while(at<n){fx.update(1/fps);at++}
    fx.draw(clearFrame(frame));
    return frame;
  };
}
