import {createFx,createFrame,clearFrame} from '../../../upstream/src/core/fx.js';
import {fit} from '../../../upstream/src/core/color.js';
import {paintFrame} from '../../core/composition.js';
import {effectView} from './effect-view.js';
import {icePalette} from './ice-facets.js';
import {spatialStudy} from './ice-view.js';
import * as wave from './ice-wave.js';

// Reserve more space ahead of the wave than behind it. The binding and
// standalone export both compensate the displacement of the floor origin.
const ahead=128,width=448,height=320;
export function projectIceWave(project){
  const {angle,scale}=project.params;
  // Standalone sheets have no stage transform. Center the enlarged footprint
  // between its launch mist and the shards that fly beyond the last spike.
  const center=scale>1?Math.min(220,(project.params.upstream.reach/2+22)*scale):ahead*scale;
  const a=angle*Math.PI/180,shift=-Math.round(center);
  const offset={x:Math.round(shift*Math.cos(a)),y:Math.round(shift*Math.sin(a))};
  Object.assign(project.layers.upstream,offset);
  project.provenance.renderOffset=offset;
  project.provenance.adaptation='Spatial ice spikes, fifth paint, orthographic view 3. Fixed 30 Hz playback with 120 Hz simulation.';
  delete project.provenance.edition;
  project.source="return {layers:[{id:'upstream',draw:fx.drawSpatialIce}]};";
  project.width=scale>1?512:width;
  project.height=scale>1?512:angle?width:height;
}

// A camera edit redraws the same instant. Never reuse a future simulation
// when scrubbing backwards, looping or changing a variant.
const runs=new Map();
export function drawSpatialIce(p,time,ctx){
  const n=Math.floor(time*wave.meta.fps+1e-8);
  if(!(n>=0&&n<wave.meta.duration*wave.meta.fps))return;
  const {seed,palette,height:h,reach}=ctx.params.upstream;
  if(!Number.isInteger(seed)||!Number.isFinite(reach)||reach<86||reach>258||
    !Number.isFinite(h)||h<28||h>84||!Array.isArray(palette)||palette.length<2||palette.length>16)
    throw Error('Invalid ice spike settings');
  const view=effectView(ctx.params.viewElevation);
  const key=JSON.stringify([seed,palette,h,reach]);
  let run=runs.get(key);
  runs.delete(key);
  if(!run||n<run.at){
    const base=wave.meta.options.palette;
    const ice=palette.length===base.length&&palette.every((c,i)=>c===base[i])?icePalette:fit(palette,8);
    const fx=createFx(wave,{seed,palette,height:h,reach,spatial:spatialStudy(seed,ice,3)});
    run={fx,at:0,frame:run?.frame??createFrame(width,height,ahead-width/2,-height/2)};
  }
  runs.set(key,run);
  if(runs.size>8)runs.delete(runs.keys().next().value);
  while(run.at<n){run.fx.update(1/wave.meta.fps);run.at++;}
  Object.assign(run.fx.options,{view,probe:'control'});
  run.fx.draw(clearFrame(run.frame));
  const dest=Object.create(p);
  dest.tx=p.toX(ahead,0);
  dest.ty=p.toY(ahead,0);
  paintFrame(dest,run.frame,ctx.blank);
}
