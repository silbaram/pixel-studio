import {createFrame,inspectFrame} from '../../src/core/runtime.js';

// Both review and combat inspect the unblended planes. An absent combat
// sample (before launch or after playback) has two empty planes.
export function inspectCrop(rendered,w,h,x,y){
  const frame=createFrame(w,h);
  if(rendered){
    const source=rendered.frame;
    for(let row=0;row<h;row++){
      const start=(row+y)*source.w+x;
      frame.color.set(source.color.subarray(start,start+w),row*w);
      frame.light.set(source.light.subarray(start,start+w),row*w);
    }
  }
  const inside=inspectFrame(frame);
  return {frame,...inside,
    lostColor:rendered?rendered.stats.colorPixels-inside.colorPixels:0,
    lostLight:rendered?rendered.stats.lightPixels-inside.lightPixels:0};
}

export function putRgbaCell(atlas,width,x,y,rgba,w,h){
  const stride=w*4;
  for(let row=0;row<h;row++){
    atlas.set(rgba.subarray(row*stride,(row+1)*stride),((y+row)*width+x)*4);
  }
}
