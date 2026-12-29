// The eclipse of eclipse.js with more light behind it. Nothing of its drawing is touched: only light is added, and
// only outside the disc. Three depths of glow, pearl at the limb and violet far out, and a few broad soft beams of
// unlike width and reach that lie behind the streamers, with dark between them. What is bright already takes little
// more, so the strands keep their edges. It breathes with the bead on the limb, slowly, and never flashes.
import {render as base} from './eclipse.js';
import {clamp,dice,grain,keep,smooth} from '../remake-1/relief-forge.js';

const {sin,cos,exp,PI,hypot,atan2,min,round}=Math,W=320,H=288,X=160,Y=144,R=38,T=2*PI;
// [direction, half width, reach, strength]: no two gaps between them are alike.
const PLAN=[[-.74,.25,190,1.16],[-1.22,.07,122,.5],[-2.02,.21,134,.72],[-2.5,.085,156,.72],[2.98,.28,186,.95],[1.95,.16,126,.62],[1.62,.055,112,.42],[.52,.2,186,1],[.12,.075,160,.55]];
const setup=keep(seed=>{
  const D=dice(seed,117);
  return {u:D()*256,v:D()*256,beams:PLAN.map(([a,wide,long,gain])=>({a:a+D.in(-.07,.07),wide:wide*D.in(.88,1.14),long:long*D.in(.94,1.06),gain:gain*D.in(.88,1.1),bend:D.in(-.1,.1),p:D()*T,k:D()<.5?1:2}))};
});
// Geometry and radial falloff are fixed for all 120 frames and all seeds.
// The small angular variations are sampled in the same coordinate system.
const cells=(()=>{
  const list=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const dx=x+.5-X,dy=y+.5-Y,r=hypot(dx,dy),d=r-R;
    const rim=1-smooth(.48,.98,hypot(dx/X,dy/Y));
    if(d<1.6||!rim)continue;
    const a=atan2(dy,dx),e=Math.max(0,hypot(dx*.93,dy*1.1)-R);
    // Keep some darkness between the plume and the thin rim of the moon.
    list.push(y*W+x,d,a,cos(a),sin(a),rim*(.52+.46*smooth(3,20,d)),
      exp(-d/13),exp(-((e/52)**1.25)),exp(-((e/92)**1.5)),
      .55+.45*smooth(0,9,d),exp(-d/34));
  }
  return Float64Array.from(list);
})();

export function render(n,seed=3){
  const f=base(n,seed),S=setup(seed),t=((Math.floor(n)%120+120)%120)*T/120;
  const breath=1+.075*sin(2*t+1)+.055*sin(t-.5),reach=1+.045*sin(2*t+.7)+.05*sin(t-.8);
  const beams=S.beams.map(b=>({...b,at:b.a+.014*sin(t+b.p),far:b.long*reach*(1+.05*sin(b.k*t+b.p)),now:b.gain*(1+.13*sin(b.k*t+b.p))}));
  const du=1.5*cos(t),dv=1.5*sin(t);
  for(let j=0;j<cells.length;j+=11){
    const i=cells[j],d=cells[j+1],a=cells[j+2],c=cells[j+3],s=cells[j+4];
    const fold=grain(S.u+26*c+d*.05+du,S.v+26*s+dv);
    const fine=grain(S.v+74*c,S.u+74*s+d*.09),open=.16+.84*smooth(.2,.86,fold);
    let ray=0;
    for(const b of beams){
      const u=d/b.far;
      if(u>=1)continue;
      let q=a-b.at-b.bend*u;q-=T*round(q/T);
      const w=q/(b.wide*(1+.22*u));
      if(w>2.4||w<-2.4)continue;
      ray+=b.now*exp(-w*w)*(1-u)**1.35*(.74+.4*fine);
    }
    const near=cells[j+6]*(.62+.38*open),middle=cells[j+7]*open,deep=cells[j+8]*(.25+.75*open);
    ray=ray/(1+.35*ray)*cells[j+9];
    const pearl=near*.29+ray*.28*cells[j+10],violet=middle*.24+ray*.43,indigo=deep*.23+ray*.18;
    const v=f.light[i],k=f.color[i],o=(k>>>24)/255;
    const r0=(k&255)*o+(v&255),g0=(k>>>8&255)*o+(v>>>8&255),b0=(k>>>16&255)*o+(v>>>16&255);
    const lum=clamp((r0*.34+g0*.46+b0*.2)/215),room=(1-lum)**1.7*breath*cells[j+5];
    // Never dim the base or lift a channel above the headroom for backlight.
    const add=(have,much)=>round(min(Math.max(have,238),have+much*room));
    const r=add(v&255,212*pearl+126*violet+58*indigo);
    const g=add(v>>>8&255,169*pearl+55*violet+26*indigo);
    const b=add(v>>>16&255,242*pearl+214*violet+146*indigo);
    f.light[i]=r|g<<8|b<<16;
  }
  return f;
}
