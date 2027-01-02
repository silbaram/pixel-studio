import {band} from '../../upstream/src/core/sim.js';
import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {hex,mix,rgb} from '../../upstream/src/core/color.js';
import {paintFrame} from '../core/composition.js';
import {bridge} from './material-parts/contour-quality.js';
import {gradeFire} from './material-parts/fire-quality.js';
import {ringPreset} from './ground-ring-presets.js';

// The original bands advance in 120 Hz steps. Reconstruct only their clock,
// including the phase before the first visible frame, for random access.
function sampleTime(d,frame){
  const ticks=(d.first+frame)*4;
  if(d.releaseTick){
    let remaining=d.life;
    for(let i=d.releaseTick;i<ticks;i++)remaining-=1/120;
    return {age:d.life-remaining,left:remaining/d.life};
  }
  let age=0;
  for(let i=0;i<ticks;i++)age+=1/120;
  age-=d.delay??0;
  return {age,left:1-age/d.life};
}

// A ring that was taken from a confirmed drawing has no steps of its own: it goes on evenly with the layer it is in.
const evenTime=(d,u)=>({age:u*d.life,left:1-u});

// Map the base colour onto the user's swatch. Keep the relative positions
// of highlights and shadows in each ramp, including mid-flight changes.
function recolor(ramp,base,tint){
  if(base===tint)return ramp;
  return ramp.map(sample=>{
    const c=hex(sample);
    function channel(s){
      const v=c>>>s&255,b=base>>>s&255,t=tint>>>s&255;
      if(v===b)return t;
      return Math.round(v<b?v*t/b:t+(v-b)*(255-t)/(255-b));
    }
    return rgb(channel(0),channel(8),channel(16));
  });
}

// A blow lights the edge of the ring, not the floor: its first tones are those of the stone, whatever the colour.
const onFloor=(d,tint)=>[...d.ramp.slice(0,d.floor),tint,mix(tint,hex('#ffffff'),.65)];

/** The brush of every ring here, for who lays one by a clock of his own. */
export {band};
/** How far a ring has come from where it begins to its reach: fast at first, then slower and slower. `left` is what is left of its time. */
export const swept=(from,to,left,ease=3,anchor=1)=>from+(to-from)*(1-left**ease*anchor**(3-ease));

// One projected band and colour ramp for all profiles. Coordinates
// stay local so moving the layer never changes the ordered dither pattern.
export function drawRingBand(p,o,u,side,index,travel=u){
  const d=ringPreset(o.profile);
  const frame=Math.min(d.frames-1,Math.floor(u*d.frames+1e-8));
  const at=d.steady?v=>evenTime(d,v):v=>sampleTime(d,Math.min(d.frames-1,Math.floor(v*d.frames+1e-8)));
  const {age,left}=at(u),life=age/d.life;
  const start=d.start??0,end=d.outer??d.reach;
  const motion=travel===u?{age,left}:at(travel);
  const remaining=d.spread?Math.max(0,1-motion.age/d.spread):motion.left;
  // A projected sphere has already reached the floor at the first visible
  // frame. Changing the easing must not move its start back into the air.
  const anchor=d.altitude?sampleTime(d,0).left:1;
  const outer=swept(start,end,remaining,o.ease,anchor);
  const radius=(d.altitude?Math.sqrt(Math.max(0,outer*outer-d.altitude*d.altitude)):outer)
    *(o.radius/d.reach)*(1-.1*index);
  const thickness=Math.max(Math.min(o.width,d.minWidth??1),o.width*left**(d.taper??1));
  const fadeEnd=d.fadeEnd??1;
  const power=life<d.fadeAt?(d.initialAlpha??1):(fadeEnd-life)/(d.fadeLength??(fadeEnd-d.fadeAt));
  const tint=hex(o.color);
  let ramp=d.floor&&tint!==hex(d.color)?onFloor(d,tint):recolor(d.lateRamp&&life>=d.changeAt?d.lateRamp:d.ramp,hex(d.color),tint);
  const custom=o.accentColor&&o.accentColor.toLowerCase()!=='#ffffff';
  if(custom){
    const accent=hex(o.accentColor);
    ramp=[ramp[0],ramp[1],mix(hex(ramp[2]),accent,.4),accent];
  }
  // Only visit the active strip. The origin stays pixel-aligned as it grows.
  const halfWidth=Math.ceil(radius+(d.halo??20))+2;
  const halfHeight=Math.ceil(Math.max(radius*o.aspect/100,d.halo??20))+4;
  const buffer=createFrame(halfWidth*2,halfHeight*2,-halfWidth,-halfHeight);
  for(const back of [true,false]){
    if(!o.splitAfterProjection&&((side===1&&back)||(side===2&&!back)))continue;
    const brush=Object.create(painterFor(buffer));
    const finish=d.warm||d.plain?null:bridge(brush,{kind:'ring'},1);
    // In side view the two arcs meet at the floor. Give each the nearest
    // row on its own side so a rear-only layer still has a silhouette.
    const floor=o.splitAfterProjection?(back?-.001:.001):(d.y??.5);
    band(brush,0,floor,radius,o.aspect/100,thickness,power,ramp,
      angle=>(Math.sin(angle)<0)===back,!custom&&age<d.flash);
    finish?.();
    if(!back&&o.glow){
      for(const sign of [-1,1])brush.glow(sign*radius,-2,d.halo??20,tint,o.glow*left);
    }
  }
  if(d.warm)gradeFire(buffer,{key:'wave',first:0,last:d.frames-1,frames:d.frames},frame,100);
  // At shallow angles both arcs can land in one row. Split the finished
  // projection, including its halo, so a stacked pair never doubles a pixel.
  if(o.splitAfterProjection&&side){
    const middle=buffer.w*halfHeight;
    for(const plane of [buffer.color,buffer.light])
      plane.fill(0,side===1?0:middle,side===1?middle:plane.length);
  }
  const dest=Object.create(p);
  dest.fade*=o.opacity*(1-.15*index);
  paintFrame(dest,buffer);
}
