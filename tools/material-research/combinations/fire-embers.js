import {smooth,tau} from '../../style-scenes/brush.js';

// Sample elapsed time directly so scrubbing and slow playback trace exactly
// the same arc. The first shards carry momentum, the later flecks ride the plume.
export function emberTracks(rand){
  return Array.from({length:27},(_,i)=>{
    const r=j=>rand(100+i,j);
    const large=i<7,loft=i>=21;
    const group=i%7;
    const angle=tau*(group+rand(group,9)*.95)/7+(large?0:(r(1)-.5)*.9);
    const start=loft?4+r(2)*4:large?r(2)*1.15:.15+r(2)*3.1;
    const life=loft?11+7*r(3):large?12+6*r(3):8+7*r(3);
    const reach=loft?19+18*r(4):large?50+21*r(4):29+29*r(4);
    const drag=loft?6:large?4.1+2.2*r(5):3.9+2.1*r(5);
    const drift=loft?(r(6)-.5)*1.1:0;
    const gravity=.155+.03*r(7),rise=loft?0.75+.5*r(8):1.1+.55*r(9);
    const sway=(r(11)-.5)*10;
    const span=large?1.25+r(12)*.8:loft?0.5:.6+r(12)*.65;
    const dx=loft?(i%2?1:-1)*(.65+.35*r(10)):Math.cos(angle);
    function position(t){
      const d=reach*(1-Math.exp(-t/drag));
      const curve=sway*(t/drag)*Math.exp(1-t/drag);
      const x=dx*d+drift*t-curve*Math.sin(angle);
      const y=loft?-4-d*.57-t*rise:
        Math.sin(angle)*d*.71-t*rise+.5*gravity*t*t+curve*dx;
      return {x,y};
    }
    return {start,life,large,loft,span,position};
  });
}

export function embers(g,f){
  const {base,mid,lit,hot,spark}=g.roles;
  for(const {start,life,large,loft,span,position} of emberTracks(g.rand)){
    const age=f-start;
    if(age<0||age>=life)continue;
    const q=age/life,alpha=1-smooth((q-.5)/.5);
    const head=position(age);
    const trail=Math.min(age,span*(1-q*q));
    const tail=position(age-trail),middle=position(age-trail*.45);
    const width=(loft?0:large?2.1:.9)*(1-smooth((q-.22)/.53));
    if(width>.42){
      // Widen the hot tip across its actual tangent. Both tapered edges
      // end behind the tip, even when gravity reverses the vertical motion.
      const d=Math.hypot(head.x-tail.x,head.y-tail.y)||1;
      const dx=(head.y-tail.y)/d,dy=(tail.x-head.x)/d;
      const core=position(age-trail*.18);
      const side=k=>[core.x+dx*k,core.y+dy*k];
      g.poly([[tail.x,tail.y],side(width),[head.x,head.y],side(-width)],base,alpha);
      g.poly([[middle.x,middle.y],side(.68*width),[head.x,head.y],side(-.83*width)],lit,alpha);
    }else{
      g.line(tail.x,tail.y,middle.x,middle.y,base,alpha);
    }
    g.line(middle.x,middle.y,head.x,head.y,q<.44?hot:q<.6?lit:mid,alpha);
    g.dot(head.x,head.y,q<.24&&large?spark:q<.48?hot:q<.72?lit:mid,alpha);
  }
}
