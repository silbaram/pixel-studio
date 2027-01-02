// Fourth research paint for the ice spikes. The original renderer still owns
// the silhouette, growth, both white cues, fracture, tumbling, sparks and
// additive light. Compared with the third paint, each blade returns to two
// broad planes: a pale lit face up to the ridge and a deep shadow face. One
// short sliver of returned light replaces the crossing wedges, and the white
// tip comes back so the points stay sharp at rest.
import {fit} from '../../upstream/src/core/color.js';
import {meta} from '../../upstream/src/fx/ice/ice-spikes.js';
import {icePalette} from './ice-orb.js';
import {compareSpikePaint,studySeed} from './ice-analysis.js';

import {blade} from '../../src/effects/spatial/ice-facets.js';
export {blade};

// The 1px band just outside the blade. Unchanged from the third paint.
function rim(ice,s,u,back){
  if(s>=0||u<.06)return ice[0];
  return ice[(u>.8?4:u>.46?3:2)-back];
}

// The moving reflection, in px along the blade: the white core and the pale
// band on the lit face, optionally on the inner half of the shadow face
// (beside the ridge), then on its outer half, and whether the lit side of the
// point flashes as the reflection reaches it.
export const fourthWave={lit:[2.2,3.6],inner:null,far:[.95,1.9],tip:false};

// Recover the blade's local coordinates on a tumbling fragment by undoing
// the rotation and foreshortening in Panes.corners (|k| > .25 only).
function cut(ice,wave,b,baseX,baseY){
  const length=Math.hypot(b.lean,b.h),ux=b.lean/length,uy=-b.h/length;
  return (q,k,flash)=>{
    const ca=Math.cos(q.a),sa=Math.sin(q.a),face=Math.abs(k);
    return {
      fill(x,y){
        const dx=x-q.x,dy=y-q.y;
        const rx=baseX+ca*dx+sa*dy,ry=baseY+(ca*dy-sa*dx)/k;
        const u=Math.min(1,Math.max(0,(rx*ux+ry*uy)/length));
        const s=ry*ux-rx*uy,span=b.w*(1-u),half=span/2+.35;
        const ridge=-span*.12;
        if(flash&&s<ridge+.45)return ice[7];
        if(span<4||face<.55)return ice[s<ridge?5:2];
        // A fragment keeps its two planes only. The returned sliver and the
        // notch ledge belong to the standing blade.
        return blade(ice,wave,u,s,half,half,ridge,0,-1,Number(b.back),-1);
      },
      edge(light){
        if(face<=.25)return ice[6];
        if(light>.35)return ice[flash||light>.82?7:6];
        return ice[light>-.25?4:1];
      }
    };
  };
}

// Later rounds reuse these planes and change only the moving reflection.
export function paintSpikes(seed=studySeed,matchPalette=false,wave=fourthWave){
  const ice=matchPalette?fit(meta.options.palette,8):icePalette;
  return compareSpikePaint(seed,{
    rim:rim.bind(null,ice),
    blade:blade.bind(null,ice,wave),
    cut:cut.bind(null,ice,wave)
  });
}

export function spikeFourth(seed=studySeed,matchPalette=false){
  return paintSpikes(seed,matchPalette,fourthWave);
}
