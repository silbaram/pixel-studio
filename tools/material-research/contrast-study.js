// Research comparisons only. Inputs describe a scene, never a background
// or display mode. The camera, simulation clock and source seed are shared.
import {mix} from '../../upstream/src/core/color.js';
import {validSeed} from '../../src/core/seed.js';
import {electricOrbStudy} from './electric-orb.js';
import {spikeView} from './ice-spike-view.js';
import {blockView} from './ice-block-view.js';
import {icePalette as ice} from './ice-orb.js';
import {effectView} from './effect-view.js';
import {ease} from './study-paint.js';
import {fireZones,last} from './fire-zones.js';
import {cycle} from './combinations/forms.js';

export const lengths={orb:cycle,spikes:90,block:84,floor:last+1};
const glaze=[ice[4],mix(ice[4],ice[5],.65),ice[5],mix(ice[5],ice[6],.45),ice[6],ice[7],ice[7]];
const rim=ice.map((color,k)=>k<3?ice[3]:mix(ice[3],ice[4],.46));
// The shade bordering a bright facet defines its one-pixel ridge.
// Keep it blue even when the otherwise white interior blooms.
function ridge(base,i,w){
  return ice.indexOf(base[i-1])>=5||ice.indexOf(base[i+1])>=5||
    ice.indexOf(base[i-w])>=5||ice.indexOf(base[i+w])>=5;
}

// Compare the actual warning with the same geometry without the white
// fill. Only the flash material can change. Leave frost, opaque white
// sparks and detached fragments alone, including their full bloom.
function facetedFlash(frame,base,restore=false){
  const {w,color,light}=frame;
  let painted;
  for(let i=w+1;i<color.length-w-1;i++){
    if(color[i]!==ice[7]||color[i]===base.color[i])continue;
    const k=ice.indexOf(base.color[i]);
    if(k<0)continue;
    const outside=(color[i-1]&color[i+1]&color[i-w]&color[i+w])>>>24!==255;
    if(restore&&!outside&&!(k<4&&ridge(base.color,i,w)))continue;
    painted??={...frame,color:color.slice(),light:light.slice()};
    painted.color[i]=outside?rim[k]:glaze[k];
    // Shield only the shaded bevel. The flash still illuminates
    // the air behind the silhouette and the white ridge inside.
    if(outside||k<5)painted.light[i]=mix(0,light[i],outside?.22:.28)&0xffffff;
  }
  return painted??frame;
}

// Release the inner shade and bloom first. As the blades overlap in
// projection, retain the seam only on its nearer side.
function highFlash(frame,second,owner,angle,seam){
  const {w}=frame,color=second.color.slice(),light=second.light.slice();
  const inside=ease(45,75,angle),border=.21*ease(45,90,angle);
  for(let i=w+1;i<color.length-w-1;i++){
    if(frame.color[i]!==ice[7])continue;
    const outside=(color[i-1]&color[i+1]&color[i-w]&color[i+w])>>>24!==255;
    if(color[i]!==frame.color[i]||light[i]!==frame.light[i]){
      color[i]=mix(color[i],frame.color[i],outside?border:inside);
      if(!outside)light[i]=mix(light[i],frame.light[i],inside)&0xffffff;
    }
    if(seam&&!outside&&owner[i]&&[i-1,i+1,i-w,i+w].some(j=>owner[j]&&owner[j]<owner[i])){
      color[i]=mix(color[i],ice[4],.84*seam);
      light[i]=mix(light[i],0,.9*seam)&0xffffff;
    }
  }
  return {...frame,color,light};
}

function iceComparison(key,seed){
  const spikes=key==='spikes';
  const project=spikes?spikeView(seed):blockView(seed);
  return (n,angle,step)=>{
    const view=effectView(angle);
    const render=facets=>spikes?project(n,angle,facets?'facets':'control'):project(n,view,{facets});
    const source=render(false);
    // The spike projector reuses its frame; keep it intact for both panels.
    const approved=spikes?{...source,color:source.color.slice(),light:source.light.slice()}:source;
    const base=render(true);
    if(step==='third'||step==='reference'||step==='seam'||step==='adopted'){
      const second=facetedFlash(approved,base,true);
      const early=step==='seam'||step==='adopted',weight=ease(60,90,angle);
      const active=angle>45&&second!==approved;
      // In the paired study the near edge starts as the inner shade recedes.
      // Share the exact projection, including the new 45–60° overlap range.
      const owners=active&&(early||weight)?project(n,angle,'owners').color:null;
      const flash=seam=>active?highFlash(approved,second,owners,angle,seam):second;
      if(early)return [step==='seam'?flash(weight):approved,flash(ease(45,75,angle))];
      return [step==='third'?second:approved,flash(weight)];
    }
    return [step==='second'?facetedFlash(approved,base):approved,
      facetedFlash(approved,base,spikes&&step!=='first')];
  };
}

export function contrastStudy(key,seed=53){
  if(!Object.hasOwn(lengths,key)||!validSeed(seed))throw RangeError('Invalid comparison');
  const length=lengths[key];
  const compare=key==='orb'?electricOrbStudy(seed).compareCharge:
    key==='floor'?fireZones(seed).compareFolds:iceComparison(key,seed);
  // 'first' is the archived pair, not a lookup of today's catalog default.
  return {length,read(n,angle=45,step='first'){
    if(!Number.isInteger(n)||n<0||n>=length)throw RangeError('Invalid comparison frame');
    const second=(key==='spikes'||key==='floor')&&['second','baseline'].includes(step);
    const third=key==='spikes'&&['third','reference','seam','adopted'].includes(step);
    if(step!=='first'&&!second&&!third)throw RangeError('Invalid comparison step');
    return key==='floor'?compare(n,angle,'all',step):compare(n,angle,step);
  }};
}

// The atlas and the three guide cameras play the approved right panel.
// Historical pairs still start from the original projection above.
export function spikeReference(seed){
  const pair=contrastStudy('spikes',seed);
  return {length:pair.length,read:(n,angle=45)=>pair.read(n,angle,'adopted')[1]};
}
