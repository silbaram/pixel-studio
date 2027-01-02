// Drive the spatial study with the original growth, stagger, reflection and
// cut events. A camera change only redraws the current simulation state.
import {createFx,createFrame,clearFrame} from '../../upstream/src/core/fx.js';
import {fit} from '../../upstream/src/core/index.js';
import {validSeed} from '../../src/core/seed.js';
import * as source from './ice-probe-source.js';
import {fps,frames,studySeed} from './ice-analysis.js';
import {icePalette} from './ice-orb.js';
import {spatialStudy} from '../../src/effects/spatial/ice-view.js';
import {effectView} from './effect-view.js';

export const spikeStage={width:320,height:208,x:48,y:120};

export function spikeView(seed=studySeed,matchPalette=false,revision=3){
  if(!validSeed(seed))throw RangeError('Invalid spike seed');
  if(![1,2,3].includes(revision))throw RangeError('Invalid spike view revision');
  const ice=matchPalette?fit(source.meta.options.palette,8):icePalette;
  const {width,height,x,y}=spikeStage;
  const frame=createFrame(width,height,-x,-y);
  let fx,at;
  return (n,angle=45,probe='control')=>{
    if(!Number.isInteger(n)||n<0||n>=frames||!['control','body','glint','facets','owners'].includes(probe))
      throw RangeError('Invalid spike comparison');
    const view=effectView(angle);
    if(!fx||n<at){
      fx=createFx(source,{seed,spatial:spatialStudy(seed,ice,revision)});
      at=0;
    }
    while(at<n){fx.update(1/fps);at++}
    Object.assign(fx.options,{view,probe});
    fx.draw(clearFrame(frame));
    if(probe==='body')frame.light.fill(0);
    return frame;
  };
}
