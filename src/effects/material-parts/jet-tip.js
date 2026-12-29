// The burning fuel at the end of the flamethrower's jet, in a drawing under review. The
// original stands a round ball on every puff that rolls up there. Here the puffs become one
// sheet of fire that goes on where the stream ends, curls up and back over itself, and tears
// where it gets old. Where each puff is, how long it burns, how strong the stream was that
// brought it and its light are the original's. The drops that fall off the stream and what
// the nozzle spits out are drawn with the same puff, but they are not in this list.
// The function is also exported with its complete effect as text, so it only uses its
// arguments. It paints with createFlameMasses.

// `fire` has for every puff how far it has burnt, its place, its make and the strength of
// the stream it came with, the oldest first. The make holds the circle it rolls round.
export function createTipFire(drawFlames){
  const part=x=>x-Math.floor(x),{min,max,pow,floor,hypot,sin,cos}=Math;
  return (p,fire,H)=>{
    const last=H.length-1,over=[],front=[];
    for(const [u,x,y,q,k] of fire){
      const left=1-u,size=q.s*(.8+1.1*u)*k,r=size*(.55+.45*min(1,u*7))*(1-u*.55);
      const heat=min(.999,pow(u,.62)+q.f*.1),step=min(last-1,floor(heat*last));
      if(step<last-1&&step<6)p.glow(x,y,r*2.4+2,H[step],.1*left);
      // Its way from here: on round its circle, and up. A tongue is laid along it in two
      // pieces, so it bends with the circle, and the second thins out into the tip.
      const a=u*q.fl*q.w+q.a0,e=part(q.f*371.7),e2=part(q.f*917.3),led=e<.34,list=u>.5?over:front;
      // The original turns see-through at the end of its life. Fire gets thinner instead.
      const out=1-.62*max(0,(u-.58)/.42);
      const long=max(2.4,r*(led?2.9:1.7+.8*e2)*(1-.2*u)*(.4+.6*out)),wide=max(.8,r*(led?.98:.78+.2*e2)*(1-.22*u)*out);
      const run=u*q.fl*(4+2*e),key=q.f*53+q.s,own=heat*.95+(led?-.02:.04);
      const piece=(on,wide,len,back,heat,more)=>{
        const b=a+on/q.R,vx=q.R*q.w*cos(b),vy=-q.R*q.w*sin(b)-q.up,sp=hypot(vx,vy)||1;
        list.push({x:x+q.R*(sin(b)-sin(a)),y:y+q.R*(cos(b)-cos(a))-q.up*on/(q.R*q.w),ux:vx/sp,uy:vy/sp,
          wide,len,back,heat:min(.985,heat),key:key+more,run,bend:-min(.75,.5*len*len/q.R/wide)});
      };
      piece(0,wide,long*.62,max(1.2,r*(1.25+.5*u)),own,0);
      piece(long*.55,wide*.7,long*.62,long*.4,own+.07,.37);
    }
    drawFlames(p,over,H,{rag:1.05,rim:3,join:.46});
    drawFlames(p,front,H,{rim:3,join:.46});
  };
}
