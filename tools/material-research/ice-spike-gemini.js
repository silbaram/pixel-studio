// Gemini enhanced research paint for the ice spikes. Builds on the clean
// two-plane clarity of the fourth paint while refining three visual points:
// 1. Tip outer rim steps to tone 3 so pointed tips stay crisp on bright backgrounds
//    without closing the lit side in a heavy dark cartoon outline.
// 2. Narrower static #b1ffff bevel along the ridge keeps the lit face vivid cyan
//    (#58eaff) at rest, creating a crisp two-step halo + white core when the
//    reflection sweeps across.
// 3. Tumbling shatter shards catch dynamic specular glints as their rotated
//    crystal planes align with the top-left light while airborne.
import {fit} from '../../upstream/src/core/color.js';
import {meta} from '../../upstream/src/fx/ice/ice-spikes.js';
import {icePalette} from './ice-orb.js';
import {compareSpikePaint,studySeed} from './ice-analysis.js';

// 1px outer silhouette band: deep cold shadow on the far side and foot,
// electric blue (tone 3) up through the tip so both dark and bright backdrops read sharp.
function rim(ice,s,u,back){
  if(s>=0||u<.06)return ice[0];
  return ice[(u>.44?3:2)-back];
}

// Standing/growing blade shading in local (u: foot->tip, s: across axis) coordinates.
function blade(ice,u,s,l,r,ridge,length,jag,back,glint){
  const left=s+l,right=r-s,d=s-ridge;
  let tone;
  if(d<0){
    // Broad lit face stays crisp cyan (tone 5) so the moving reflection pops;
    // only the narrow bevel crest right beside the ridge holds static #b1ffff (tone 6).
    const k=left/Math.max(1,ridge+l);
    tone=k>.64&&u>.12?6:u>.26?5:4;
    if(u<.09)tone=Math.max(2,tone-1);
  }else{
    // Deep shadow face with crisp edge grounding and one subtle lower caustic sliver.
    const k=d/Math.max(1,r-ridge);
    tone=right<1.1?1:k>.52?2:3;
    if(length>26&&u>.06&&u<.35&&right>1.15&&right<2.25)tone=4;
  }
  // Razor 1px sunlit ridge line separating the two planes.
  if(d>=0&&d<.58&&u>=.10)tone=6;
  // Notch ledge catchlight on wide jagged blades.
  if(jag>=0&&Math.abs(u-jag)*length<.8&&d>.3)tone=5;
  // Crisp white tip at rest so spikes stay needle-sharp.
  if(u>.89)tone=d<.5?7:5;

  // Directional reflection sweep: lit face -> ridge -> delayed shorter gleam on shadow face.
  // Because the lit face rests at tone 5 (#58eaff), both the tone 6 halo and tone 7 core pop cleanly.
  if(glint>=0){
    const delay=d<-.53?0:d<.53?.055:.135;
    const dist=Math.abs((u-glint+delay)*length+.46*d);
    if(d<.53&&dist<3.5)tone=dist<1.85?7:Math.max(tone,6);
    else if(d>=.53&&right>.7&&dist<2.0)tone=Math.max(tone,dist<1.0?6:5);
  }
  return ice[Math.max(0,tone-back)];
}

// Recover standing-blade coordinates on tumbling shatter fragments and add a
// crisp rotation-driven specular glint while shards tumble through the air.
function cut(ice,b,baseX,baseY){
  const length=Math.hypot(b.lean,b.h),ux=b.lean/length,uy=-b.h/length;
  return (q,k,flash)=>{
    const ca=Math.cos(q.a),sa=Math.sin(q.a),face=Math.abs(k);
    // Project the shard's rotated lit-face normal onto the top-left light (-0.55, -0.84).
    const rnx=-uy*ca-ux*sa,rny=ux*ca-uy*sa;
    const align=rnx*-.55+rny*-.84;
    const tumbleGlint=!q.rest&&face>.70&&align>.36;
    const glintPos=tumbleGlint?0.5+0.34*Math.sin(q.f*2.2+q.a):-1;
    const back=Number(b.back);
    return {
      fill(x,y){
        const dx=x-q.x,dy=y-q.y;
        const rx=baseX+ca*dx+sa*dy,ry=baseY+(ca*dy-sa*dx)/k;
        const u=Math.min(1,Math.max(0,(rx*ux+ry*uy)/length));
        const s=ry*ux-rx*uy,span=b.w*(1-u),half=span/2+.35;
        const ridge=-span*.12;
        if(flash&&s<ridge+.45)return ice[7];
        if(span<4||face<.55){
          if(tumbleGlint&&s<ridge+.35&&align>.58)return ice[Math.max(0,7-back)];
          return ice[Math.max(0,(s<ridge?5:2)-back)];
        }
        // Keep the standing blade's two clean planes, plus a narrow tumbling crystal flash
        // sweeping across the lit face & ridge as the shard flips toward the light.
        const base=blade(ice,u,s,half,half,ridge,0,-1,back,-1);
        if(tumbleGlint&&s<ridge+.7){
          const d=Math.abs(u-glintPos);
          if(d<.20&&(align>.58||Math.abs(s-ridge)<.75))return ice[Math.max(0,7-back)];
          if(d<.36)return ice[Math.max(0,6-back)];
        }
        return base;
      },
      edge(light){
        if(face<=.25)return ice[6];
        if(light>.35){
          if(flash||light>.76||(tumbleGlint&&light>.50))return ice[7];
          return ice[6];
        }
        return ice[light>-.25?4:1];
      }
    };
  };
}

export function spikeGemini(seed=studySeed,matchPalette=false){
  const ice=matchPalette?fit(meta.options.palette,8):icePalette;
  return compareSpikePaint(seed,{
    rim:rim.bind(null,ice),
    blade:blade.bind(null,ice),
    cut:cut.bind(null,ice)
  });
}
