import {prepareLiveScene} from '../../src/core/skill-recipe.js';
import {prepareStage,createStagePlayer} from '../../studio/combat/stage-playback.js';
import {composite} from '../../upstream/src/core/fx.js';

export const samples={
  lightning:[15,22,23,38,52,89],
  ice:[3,9,24,42,47,89],
  water:[0,23,33,36,40,47],
  wind:[0,12,24,37,48,59]
};

// Play a real skill with the practice field clock. Integer target positions
// and zero cue offsets allow the same 1:1 capture to supply the half-size
// nearest neighbour samples, without a second simulation.
export function capture(doc){
  const stage=prepareStage(doc),draw=prepareLiveScene(stage.recipe);
  const target={x:338,y:139};
  const player=createStagePlayer(stage,{origin:{x:65,y:139},target,radius:13});
  player.cast(target,0);
  return at=>{
    const state=player.advance(at*1000/30);
    return draw(state,{width:480,height:216}).frame;
  };
}

export function tile(frame,type,bg,step){
  const x0=type==='ice'?314:252,y0=0;
  const w=172/step,h=168/step;
  const pixels=new Uint8ClampedArray(frame.w*frame.h*4);
  composite(frame,pixels,bg);
  const rgba=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=((y0+y*step+step-1)*frame.w+x0+x*step+step-1)*4;
    rgba.set(pixels.subarray(i,i+4),(y*w+x)*4);
  }
  return {w,h,rgba};
}
