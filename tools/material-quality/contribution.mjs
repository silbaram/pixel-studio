import {clearFrame,composite} from '../../upstream/src/core/fx.js';
import {createParts,materialFrame,materialSources} from '../../src/effects/material-parts/index.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {backgrounds,pilot} from './measure.mjs';

// Measure the rendered result of omitting one pass. In particular, do not
// subtract its solo output: later paint can occlude it or saturate its light.
export function changedPixels(a,b) {
  let count = 0;
  for (let i=0;i<a.length;i+=4)
    if (Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>=24) count++;
  return count;
}

export function contributions() {
  const results = {};
  for (const id of pilot) {
    const fx = createParts(id), frame = materialFrame(id);
    const keys = materialSources.find(s=>s.id===id).parts.map(p=>p.key);
    const tracks = keys.map(key=>({
      part:getMaterial(id+'#'+key), without:keys.filter(k=>k!==key),
      totals:{dark:0,bright:0,max:0,peak:null}
    }));
    const full = new Uint8ClampedArray(frame.w*frame.h*4), muted = full.slice();
    for (let i=0;i<tracks[0].part.frames;i++) {
      if (i) fx.update(1/fx.meta.fps);
      for (const [name,bg] of Object.entries(backgrounds)) {
        fx.select();
        fx.draw(clearFrame(frame));
        composite(frame,full,bg);
        for (const {part,without,totals} of tracks) {
          if (i<part.first || i>part.last) continue;
          fx.select(without);
          fx.draw(clearFrame(frame));
          composite(frame,muted,bg);
          const count = changedPixels(full,muted);
          totals[name] += count;
          if (count>totals.max) { totals.max=count; totals.peak=i; }
        }
      }
    }
    for (const {part,totals} of tracks) results[part.id]=totals;
  }
  return results;
}
