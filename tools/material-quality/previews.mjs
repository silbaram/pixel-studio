import {clearFrame,composite} from '../../upstream/src/core/fx.js';
import {createParts,materialFrame,materialSources} from '../../src/effects/material-parts/index.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {encodePNG} from '../png.mjs';
import {backgrounds,pilot} from './measure.mjs';

// Pack the two true game composites vertically. A transparent thumbnail cannot
// reproduce additive light on a bright background. Share the full-source frame.
export function previews(rows) {
  const pictures = [], samples = {};
  const lookup = new Map(rows.map(r=>[r.id,r]));
  for (const {id,parts,meta} of materialSources) {
    const byTime = new Map();
    for (const {key} of parts) {
      const item = getMaterial(id+'#'+key);
      const row = lookup.get(item.id);
      const times = new Set([item.poster,item.peak]);
      if (pilot.includes(id)) {
        for (let i=0;i<=7;i++) times.add(Math.round(item.first+(item.last-item.first)*i/7));
        if (row.contribution.peak!==null) times.add(row.contribution.peak);
        if (row.windows.length>1) {
          times.add(row.windows[0][1]);
          times.add(row.windows[0][1]+1);
          times.add(row.windows[1][0]);
        }
      } else if (row.flags.includes('seam')) {
        times.add(0);
        times.add(item.frames-1);
      }
      samples[item.id] = [];
      for (const time of times) {
        if (!byTime.has(time)) byTime.set(time,[]);
        byTime.get(time).push(item);
      }
    }
    const fx = createParts(id), frame = materialFrame(id);
    const {w,h} = frame, rgba = new Uint8ClampedArray(8*w*h);
    const snapshot = keys=>{
      fx.select(keys);
      fx.draw(clearFrame(frame));
      composite(frame,rgba.subarray(0,4*w*h),backgrounds.dark);
      composite(frame,rgba.subarray(4*w*h),backgrounds.bright);
      return pictures.push(encodePNG(w,h*2,rgba).toString('base64'))-1;
    };
    for (let i=0,last=Math.max(...byTime.keys());i<=last;i++) {
      if (i) fx.update(1/meta.fps);
      if (!byTime.has(i)) continue;
      const full = snapshot();
      for (const item of byTime.get(i)) {
        const sample = [i,snapshot([item.key]),full];
        if (pilot.includes(id)) sample.push(snapshot(parts.map(p=>p.key).filter(k=>k!==item.key)));
        samples[item.id].push(sample);
      }
    }
  }
  return {pictures,samples};
}
