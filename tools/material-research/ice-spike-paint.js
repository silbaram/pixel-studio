// Research paint only. The original spike renderer owns the silhouette,
// growth, two white cues, fracture, tumbling, sparks and additive light.
import {fit} from '../../upstream/src/core/color.js';
import {meta} from '../../upstream/src/fx/ice/ice-spikes.js';
import {icePalette} from './ice-orb.js';
import {compareSpikePaint,studySeed} from './ice-analysis.js';

function rim(ice,s,u,back){
  if(s>=0||u<.06)return ice[0];
  return ice[(u>.8?4:u>.46?3:2)-back];
}

// Coordinates run from foot to tip (u) and across the long axis (s, px).
// Keep the main facet continuous even when the shadow side has a notch.
function blade(ice,u,s,l,r,ridge,length,jag,back,glint){
  const left=s+l,right=r-s,d=s-ridge;
  const wide=length>26&&l+r>5;
  let tone;
  if(d<0){
    // A bevel facing the sky, a broad front plane and a darker foot.
    tone=u>.28+left*.12?5:u<.09+left*.048?3:4;
    if(left<.85)tone=u>.27?6:5;
  }else{
    // Deep flank. Return a little cyan light through a wedge near the root.
    tone=right<.85?1:d<(r-ridge)*(.30+.64*u)?3:2;
    if(wide){
      // Split the flank at an oblique plane. The native notch determines
      // where its edge emerges, so adjacent blades catch different facets.
      const joint=jag<0?.33:jag;
      const slope=(u-joint)*length+.96*right;
      if(slope>0&&d<.35+u*4)tone=4;
      if(slope>0&&slope<1.1&&right>.9)tone=5;
      const wedge=right+u*length*.26;
      if(wedge>1.35&&wedge<3.9&&u>.045)tone=wedge<2.45?4:3;
      if(slope>-.85&&slope<=0&&right>1)tone=1;
    }
  }
  if(Math.abs(d)<.59)tone=u<.12?5:6;
  if(jag>=0&&Math.abs(u-jag)*length<.7&&d>.3)tone=5;
  if(u>.78)tone=d<.5?6:4;

  // The moving reflection crosses the sunlit face first, then the ridge
  // and a shorter section on the far face. Never hold a white stripe at rest.
  if(glint>=0){
    const delay=d<-.53?0:d<.53?.055:.14;
    const dist=Math.abs((u-glint+delay)*length+.46*d);
    if(d<.53&&dist<2.9)tone=dist<1.45?7:6;
    else if(d>=.53&&right>.7&&dist<1.7)tone=dist<.85?6:5;
  }
  return ice[Math.max(0,tone-back)];
}

// Recover the blade's local coordinates by undoing the exact rotation and
// foreshortening in Panes.corners. The original skips the fill edge-on, so
// the inverse is only evaluated at |k| > .25.
function cut(ice,b,baseX,baseY){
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
        if(span<4||face<.55)return ice[s<ridge?4:2];
        return blade(ice,u,s,half,half,ridge,length,b.jag,Number(b.back),-1);
      },
      edge(light){
        if(face<=.25)return ice[6];
        if(light>.35)return ice[flash||light>.82?7:6];
        return ice[light>-.25?4:1];
      }
    };
  };
}

export function spikeStudy(seed=studySeed,matchPalette=false){
  const ice=matchPalette?fit(meta.options.palette,8):icePalette;
  return compareSpikePaint(seed,{
    rim:rim.bind(null,ice),
    blade:blade.bind(null,ice),
    cut:cut.bind(null,ice)
  });
}
