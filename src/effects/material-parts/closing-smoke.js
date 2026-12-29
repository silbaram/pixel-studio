// The end of smoke that the original stops drawing at one stroke, under review. The
// particles of `spawn/summon-rise` go out together with the circle on the floor, however
// much of their life is left. Until then the beast that burns away gives off more and more
// of them, so there is most smoke just before there is none. Nothing is added here and
// nothing stops earlier: while the fire of the circle dies, the smoke thins and comes apart.
// The function is also exported with a complete effect as text, so it only uses its
// arguments.

// `from` and `to` are seconds of the effect itself, not of a seed. The original has its fade
// begin at 3.4 and the fire of the circle out at 4.2. `tear` is how much further the smoke
// comes apart meanwhile.
export const closings={'spawn/summon-rise':{from:3.7,to:4.2,tear:.35}};

// `make` gives the smoke for a function that draws masses. Before the end the masses are
// passed on as they are.
export function createClosingSmoke(make,drawMasses,smooth,{from,to,tear}){
  let left=1;
  const smoke=make((p,masses,look)=>drawMasses(p,left===1?masses:masses.map(m=>
    ({...m,a:m.a*left,release:Math.max(m.release,Math.min(.9,m.release+tear*(1-left)))})),look));
  return (p,puffs,now)=>{
    left=1-smooth(from,to,now);
    if(left>0)smoke(p,puffs,now);
  };
}
