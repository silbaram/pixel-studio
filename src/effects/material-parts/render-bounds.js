import {renderPadding} from '../render-padding.js';

// The catalog describes the unmodified source. Expand symmetrically so
// saved pivots and all world coordinates (including dither cells) survive.
export function partRenderBounds(part){
  const pad=renderPadding[part.id];
  if(!pad)return part;
  const [dx,dy]=pad,[w,h]=part.size,[x,y]=part.origin;
  const [l,t,r,b]=part.bounds??[0,0,w,h];
  const size=[w+2*dx,h+2*dy];
  return {size,origin:[x+dx,y+dy],
    bounds:[dx?0:l,dy?0:t,dx?size[0]:r,dy?size[1]:b]};
}
