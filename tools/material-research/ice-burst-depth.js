// Round three adds a ground-plane axis to the second round's side-view
// solver. Keep vertical motion and collision timing in the solver's space.
import {rng,smooth} from '../../upstream/src/core/math.js';
import {iceFootprint} from '../style-scenes/ice.js';
import {icePalette} from './ice-orb.js';

const {radius,rise}=iceFootprint;
const {min,max,sqrt,round}=Math;
const pitch=rise/radius;

// Frost caught in the footprint of the receding ring. Paint once per
// ground pixel so overlapping fractures never turn into a second flash.
export function frostBed(seed,extent=rise){
  const r=rng(seed,315),cells=[];
  const edges=Array.from({length:38},()=>{
    const a=r.range(0,Math.PI*2),d=r.range(.08,.85);
    return {x:d*Math.cos(a),z:d*Math.sin(a),slope:r.range(-.75,.75),
      span:r.range(.10,.32),width:r.range(.04,.20)};
  });
  for(let x=-radius;x<=radius;x++)for(let y=-extent;y<=extent;y++){
    const u=x/radius,v=y/extent,dist=Math.hypot(u,v);
    if(dist>.98)continue;
    let amount=0;
    for(const e of edges){
      const du=u-e.x,dv=v-e.z-du*e.slope;
      const d=Math.abs(du)/e.span+Math.abs(dv)/e.width;
      if(d<1)amount=max(amount,d<.64?.21:.12);
    }
    if(amount)cells.push({x,y,amount,delay:3+dist*7,until:32+r.range(0,9)-dist*4});
  }
  const coverage=new Map();
  return (p,n,view)=>{
    if(view)coverage.clear();
    for(const c of cells){
      const a=c.amount*smooth(c.delay,c.delay+5,n)*(1-smooth(c.until-13,c.until,n));
      if(a<=0)continue;
      const tone=icePalette[c.amount>.2?4:3];
      if(!view)p.blend(c.x,c.y,tone,a);
      else{
        // At low elevations several ground samples land in one pixel.
        // Keep just the strongest one, even at exactly zero degrees.
        const y=round(view.ground(c.y)),key=y*(2*radius+1)+c.x;
        if((coverage.get(key)?.a??0)<a)coverage.set(key,{x:c.x,y,tone,a});
      }
    }
    if(view)for(const {x,y,tone,a} of coverage.values())p.blend(x,y,tone,a);
  };
}

export function depthMotion(seed){
  const random=rng(seed,314);
  const phase=random.next();
  let serial=0;

  function launch(q){
    // Interleave near and far cuts, independent of the existing seed stream.
    const lane=(phase+serial++*.61803399)%1;
    q.z=0;
    q.vz=(2*lane-1)*217;
  }
  function chip(q,parent){
    q.z=parent.z;
    q.vz=parent.vz*.44+random.range(-68,68);
  }
  function advance(bodies,dt){
    for(const q of bodies){
      if(q.rest&&!q.pts)continue;
      const drag=q.rest?9:q.hits?5:2.8;
      q.vz*=1-drag*dt;
      // Preserve the rounded perimeter as the available depth narrows
      // toward the left and right ends of the ellipse.
      const limit=sqrt(max(0,radius*radius-q.x*q.x));
      q.z=max(-limit,min(limit,q.z+q.vz*dt));
    }
  }
  return {launch,chip,advance};
}

export function landingPlane(seed,groundY){
  function offset(q){
    // Physics uses a floor just below the original blade roots. Display
    // the centre of that plane at the ring's centre, including at contact.
    return q.z*pitch-groundY;
  }
  function draw(p,panes,chips){
    // Sort a separate list. Changing the physics order would change which
    // piece triggers the next release of frost on the next simulation step.
    const ordered=[...panes.list,...chips.list].sort((a,b)=>a.z-b.z);
    const faces=Object.create(panes),grains=Object.create(chips);
    for(const q of ordered){
      const pass=q.pts?faces:grains;
      pass.list=[{...q,y:q.y+offset(q)}];
      pass.draw(p,icePalette);
    }
  }
  function contactShade(p,panes,ground){
    for(const q of panes.list){
      const gap=max(0,ground-panes.seat(q));
      if(gap>=12)continue;
      const alpha=.31*(1-gap/12)*min(1,q.life/.35);
      const y=round(ground+offset(q)),x=round(q.x);
      const span=q.small?3:6;
      for(let dx=-span;dx<=span;dx++){
        const a=alpha*(1-(dx/span)**2);
        p.blend(x+dx,y,icePalette[0],a);
        p.blend(x+dx,y+1,icePalette[1],a*.55);
      }
    }
  }
  return {...depthMotion(seed),offset,draw,contactShade,frost:frostBed(seed)};
}
