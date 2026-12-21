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

// Coordinates run from foot to tip (u) and across the long axis (s, px).
export function blade(ice,wave,u,s,l,r,ridge,length,jag,back,glint){
  const left=s+l,right=r-s,d=s-ridge;
  let tone;
  if(d<0){
    // Lit face: one plane that brightens toward the ridge. No separate edge
    // line, so the face never splits into parallel stripes.
    const k=left/Math.max(1,ridge+l);
    tone=k>.42?6:u>.3?5:4;
    if(u<.08)tone--;
  }else{
    // Shadow face: deep at the far edge, one step lighter beside the ridge.
    const k=d/Math.max(1,r-ridge);
    tone=right<1.1?1:k>.5?2:3;
    // Light returned through the root: one sliver parallel to the far edge.
    if(length>26&&u>.06&&u<.34&&right>1.2&&right<2.3)tone=4;
  }
  if(d>=0&&d<.55&&u>=.12)tone=6;
  if(jag>=0&&Math.abs(u-jag)*length<.8&&d>.3)tone=5;
  if(u>.9)tone=d<.5?7:5;

  // The moving reflection crosses the lit face first, then the ridge and a
  // shorter, dimmer section on the far face.
  if(glint>=0){
    const inner=wave.inner&&d>=.53&&d/Math.max(1,r-ridge)<=.5;
    const delay=d<-.53?0:d<.53||inner?.055:.14;
    const dist=Math.abs((u-glint+delay)*length+.46*d);
    // The lit face is already pale near the ridge, so the white core is
    // taller than in the third paint to stay visible against it.
    const [litCore,litBand]=wave.lit,[farCore,farBand]=wave.far;
    if(d<.53&&dist<litBand)tone=dist<litCore?7:Math.max(tone,6);
    else if(inner&&dist<wave.inner[1])tone=dist<wave.inner[0]?7:Math.max(tone,6);
    else if(d>=.53&&right>.7&&dist<farBand)tone=Math.max(tone,dist<farCore?6:5);
    if(wave.tip&&d<.53&&u>.8&&glint>.8)tone=7;
  }
  return ice[Math.max(0,tone-back)];
}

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
