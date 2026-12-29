// A second drawing of water/bubbles, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the body of blue water, the lit waving surface, shafts of light that slant down and drift, the
// heap of pebbles with its three mouths, 46 bubbles born at the moments and with the sizes, speeds and ways of swinging
// that the seed gives them, growing as they rise, specks that flare in the light; a loop of 120 frames.
// New: a bubble swells on its mouth, lets go and gathers speed. What it does then goes by its size: the small ones are
// round and climb straight, the middle ones swing and lean into it, the big ones are flattened, with a hollow underside,
// and quiver. Each is clear: a bright rim to the light, a dark one away from it, light gathered at the far side inside.
// At the surface it is held: the water rises over it as a thin dome, the dome tears open, and the ring of it runs away
// along the surface while a drop or two hop up and fall back. The water thins out at its sides and bottom: no cut edges.
import {clamp,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=208,H=224,OX=104,OY=208,T=120,TOP=-184,HALF=98,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,imul,exp,PI}=Math,TAU=PI*2;
const SEA=ramp('#0a1630 #0e2349 #123063 #17427c #1b5596 #236aad #2a7fc4 #3894d4 #45a9e3 #66beec #86d3f5 #a9e2fa #cdf1ff #e6f8ff #ffffff');
const ROCK=ramp('#141219 #1b1822 #221f2b #2b2735 #34303f #3f3a4c #4a4558 #575166 #655f74 #777289 #8a8498 #a3a3b8');
const wrap=(t,n=T)=>((t%n)+n)%n,sea=v=>SEA[clamp(round(v),0,14)],rock=v=>ROCK[clamp(round(v),0,11)];
// A tone between two of the ramp, for the open water, which must not fall into bands.
const between=v=>{const i=floor(v),k=v-i,a=SEA[i],b=SEA[i+1],ch=h=>round(mix(a>>>h&255,b>>>h&255,k));return (0xff000000|ch(16)<<16|ch(8)<<8|ch(0))>>>0;};
// The dice of the original.
const hash=(...ns)=>{let h=0x9e3779b9;for(const n of ns){h=imul(h^(n|0),0x85ebca6b);h^=h>>>13;h=imul(h,0xc2b2ae35);h^=h>>>16;}return h>>>0;};
const dice=(...ns)=>{let s=hash(...ns)||1;return (a=0,b=1)=>{let t=s=s+0x6d2b79f5>>>0;t=imul(t^t>>>15,t|1);t^=t+imul(t^t>>>7,t|61);return a+(b-a)*(((t^t>>>14)>>>0)/4294967296);};};

const calm=(x,ph)=>TOP+sin(x*.065+ph*TAU*2)*2.2+sin(x*.0255-ph*TAU)*2.6;
// How much of a shaft of light a point is in: broad ones as in the original, with finer blades inside them.
const shaft=(x,y,ph)=>{
  const u=x+(y-TOP)*.32,s=sin(u*.08+ph*TAU)*.6+sin(u*.035-ph*TAU+1)*.4,k=max(0,s-.3)/.7;
  return k?k*(.72+.28*sin(u*.31-ph*TAU*2+sin(u*.09)*2)+.2*sin(u*.83+ph*TAU)):0;
};
const side=x=>1-smooth(HALF-34,HALF,abs(x));

// All the bubbles of one seed, with the moment and the place at which each reaches the surface.
const MOUTHS=[-10,2,12];
const shoal=keep(seed=>Array.from({length:46},(_,i)=>{
  const born=dice(seed,i,911)()*T,r=dice(seed,i),r0=(r()<.7?r(.5,1.4):r(1.6,2.6))*2,v=(60+9*r0+r(-8,8))/30,wf=r(3,6)/30,ph0=r(0,TAU),drift=r(-8,8),lag=2+r0*.9,grow=3+r0*1.5;
  // the small ones climb straight, the middle ones swing the widest
  const swing=r0<2?.5:(1.2+r0*1.5)*(1-.25*smooth(4,5.2,r0));
  const at=age=>{
    if(age<0){const k=clamp(1+age/grow);return {x:MOUTHS[i%3],y:-7-r0*k*.6,r:max(.6,r0*sqrt(k)),lean:0,k:0};}
    const y=-7-r0*.6-v*(age-lag*(1-exp(-age/lag))),k=clamp(y/TOP),a=age*wf*1.25+ph0;
    return {x:MOUTHS[i%3]+drift*k*1.4+(sin(a)-sin(ph0))*swing*smooth(0,.25,k),y,r:r0*(1+.45*k),lean:cos(a)*swing*wf*1.25/v*smooth(0,.25,k),k};
  };
  let age=30;while(age<170){const p=at(age);if(p.y<=calm(p.x,(born+age)/T)+p.r*.75)break;age+=.25;}
  const p=at(age),hold=p.r<2.6?1:3+p.r*.95;
  return {born,i,r0,at,grow,reach:age,hold,end:{...p},ph0,wf,far:hash(seed,i,5)%5===0};
}));

// One bubble: `flat` how much wider than high, `lean` its tilt, `cap` how hollow its underside, `lit` the light on it.
function bubble(f,x,y,r,flat,lean,cap,lit,dim){
  if(r<1.15){dot(f,x,y,sea((lit>.3?13:r<.9?9:11)-dim*3));return;}
  if(r<2){x=floor(x);y=floor(y);dot(f,x,y,sea(14-dim*3));dot(f,x+1,y,sea(11-dim*3));dot(f,x,y+1,sea(10-dim*3));dot(f,x+1,y+1,sea(6));return;}
  const rx=r*(1+flat),ry=r*(1-flat),R=ceil(rx+1),c=cos(lean),s=sin(lean);
  for(let j=floor(y-R);j<=y+R;j++)for(let i=floor(x-R);i<=x+R;i++){
    if(i<1||j<1||i>=W-1||j>=H-1)continue;
    const px=i+.5-x,py=j+.5-y,u=(px*c+py*s)/rx,w=py*c-px*s,v=w/(w>0?ry*(1-.42*cap*(1-.5*min(1,abs(u)))):ry),d=hypot(u,v);if(d>1)continue;
    const e=(1-d)*min(rx,ry),l=(-u*.62-v*.78)/max(.05,d),o=j*W+i;
    if(e<1)over(f.color,o,sea((l>.4?13:l>0?11:l>-.45?8:5)+lit*1.5-dim*3),dim?.8:1);
    else if(e<2&&r>4)over(f.color,o,sea(l>.2?9:3),.5);
    // the far side inside gathers the light that has come through
    else if(d>.45&&l<-.55&&r>3)over(f.color,o,sea(11+lit*2),.42+.3*lit);
    else over(f.color,o,sea(9+lit*4),.1+.05*v+.24*lit);
  }
  const hx=x+(-.44*rx*c+.46*ry*s),hy=y+(-.44*rx*s-.46*ry*c);dot(f,hx,hy,sea(14-dim*3));
  if(r>3){dot(f,hx+1,hy,sea(14-dim*3));dot(f,hx,hy+1,sea(12-dim*3));}if(r>5){dot(f,hx+1,hy-1,sea(14));dot(f,hx+2,hy-1,sea(12));dot(f,hx-1,hy+1,sea(12));}
  if(r>3.6)dot(f,x+.46*rx*c-.4*ry*s,y+.46*rx*s+.4*ry*c*(1-.4*cap),sea(13-dim*3));
}

// The heap: [x, y, half width, half height], from the back to the front.
const STONES=[[-27,1,4,3],[28,1,4.5,3],[-7,-6.5,5,4],[7,-6,5.5,4.2],[-18,-4,7,5.5],[19,-4,7.5,5.6],[-1,-3,5,3.6],[-36,3.5,3,2.2],[37,3.6,3.4,2.4],[-10,-1,5.4,4],[10,-1,6,4.2],[-24,2.4,5,3.4],[26,2.8,4.6,3.2],[0,2,5.6,3.4],[-13,3.6,4.4,2.8],[14,4,4.8,2.8]];
const HEAP=(()=>{
  const cells=new Map();
  STONES.forEach(([x,y,rx,ry],n)=>{for(let j=floor(y-ry-1);j<=y+ry+1;j++)for(let i=floor(x-rx-1);i<=x+rx+1;i++){
    // not quite round: each has its own bumps
    const u=(i+.5-x)/rx,v=(j+.5-y)/ry,a=Math.atan2(v,u),d=hypot(u,v)/(1+.05*sin(a*3+n*2.1)+.03*sin(a*5+n));if(d>1)continue;
    const z=sqrt(max(0,1-d*d)),lam=-u*.5-v*.68+z*.54,edge=(1-d)*min(rx,ry)<.9;
    cells.set((j+40)*400+i+200,[i,j,edge?(lam>.35?4:0):2.2+6.2*max(0,lam)+(grain(i*9+n*31,j*9+n*17)-.5)*2+(lam>.93?1.6:0),max(0,-v)]);
  }});
  // the three mouths between them
  for(const m of MOUTHS)for(let i=-2;i<=1;i++)for(let j=-9;j<=-7;j++)if(abs(i+.5)+abs(j+8)*.8<2.4)cells.set((j+40)*400+m+i+200,[m+i,j,0,0]);
  return [...cells.values()];
})();

export function render(n,seed=4){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)),ph=t/T;
  // light, mostly blue; in the open air above the water there is little of it, so that a pale ground is not burnt white
  const shine=(i,j,r,g,b)=>{if(i<2||j<2||i>=W-2||j>=H-2)return;const o=j*W+i,l=f.light[o],air=mix(.28,1,min(1,(f.color[o]>>>24)/120));r*=air;g*=air;b*=air;f.light[o]=min(255,(l&255)+round(r))|min(255,(l>>>8&255)+round(g))<<8|min(255,(l>>>16&255)+round(b))<<16;};
  const glow=(x,y,r,k)=>{for(let j=floor(y-r);j<=y+r;j++)for(let i=floor(x-r);i<=x+r;i++){const d=hypot(i+.5-x,j+.5-y)/r;if(d<1){const q=(1-d*d)**2*k;shine(i,j,16*q,96*q,150*q);}}};
  // where every bubble is, and what those at the surface do to it
  const here=[],pops=[];
  for(const b of shoal(seed))for(let age=wrap(t-b.born+b.grow)-b.grow;age<b.reach+b.hold+22;age+=T){
    if(age<b.reach)here.push({b,...b.at(age),age,up:0});else if(age<b.reach+b.hold)here.push({b,...b.end,age,up:clamp((age-b.reach+1)/(b.hold*.55+1))});else pops.push({b,x:b.end.x,r:b.end.r,age:age-b.reach-b.hold});
  }
  const lift=x=>{
    let y=0;
    for(const p of here)if(p.up&&p.r>=2.6){const w=p.r*1.12,d=abs(x-p.x)/w;y-=p.r*.82*p.up*(d<1?sqrt(1-d*d*.86):.374*exp(-(d-1)*2.6));}
    for(const p of pops)if(p.r>=1.6){
      const d=abs(x-p.x),c=p.age*2.1+p.r*.8,k=exp(-p.age/6.5)*p.r;y-=k*.42*cos((d-c)*.5)*exp(-(((d-c)/5.5)**2));
      if(p.age<7)y+=p.r*.55*sin(p.age/7*PI)*exp(-((d/(p.r*.9))**2));
    }
    return y;
  };
  const surf=Float64Array.from({length:W},(_,i)=>{const x=i+.5-OX;return calm(x,ph)+lift(x);}),top=x=>surf[clamp(floor(x+OX),0,W-1)];
  // the water: deeper toward the floor, with light falling through it
  for(let i=2;i<W-2;i++){
    const x=i+.5-OX,e=side(x);if(e<=0)continue;const base=-26+36*sqrt(max(0,1-(x/HALF)**2));
    for(let j=max(2,floor(OY+surf[i]));j<OY+10;j++){
      const y=j+.5-OY;if(y<surf[i])continue;
      const deep=clamp((y-TOP)/-TOP),low=1-smooth(base-19,base,y),a=(.44+.18*deep)*e*low;if(a<.01)continue;
      over(f.color,j*W+i,between(4.3-2.3*deep),a);
      const s=shaft(x,y,ph)*(1-deep*.62)*e*low;if(s>.03)shine(i,j,8*s,52*s,82*s);
    }
  }
  // where the shafts reach the floor, threads of light dance on it
  for(let j=-5;j<=7;j++)for(let i=-HALF;i<HALF;i++){
    const x=i+.5,s=shaft(x,j,ph)*side(x)*(1-smooth(2,8,j)*.8)*(1-smooth(-2,-6,j));if(s<.04)continue;
    const c=max(0,1-abs(sin(x*.2+j*.33+sin(x*.055+j*.2+ph*TAU*2)*2.2))*2.2)+.6*max(0,1-abs(sin(x*.13-j*.41+sin(x*.07-ph*TAU)*2))*2.6);const on=min(1,(f.color[(OY+j)*W+OX+i]>>>24)/70);if(on>.05)shine(OX+i,OY+j,18*s*c*on,92*s*c*on,120*s*c*on);
  }
  for(const [i,j,c,up] of HEAP){const s=shaft(i,j,ph);dot(f,OX+i,OY+j,rock(c+1.6*s*up));if(s*up>.05)shine(OX+i,OY+j,8*s*up,46*s*up,66*s*up);}
  // specks that hang in the water and flare in the light
  for(let k=0;k<30;k++){
    const r=dice(seed+7,k),x=r(-HALF+22,HALF-22)+sin(ph*TAU+r(0,TAU))*7,y=TOP+16+r(0,150)+sin(ph*TAU+r(0,TAU))*6,s=shaft(x,y,ph),w=sin(ph*TAU*3+r(0,TAU));
    if(y<top(x)+6||(w<-.3&&s<.2))continue;dot(f,OX+x,OY+y,sea(s>.4?12:w>.6?9:7),s>.4?1:.75);if(s>.4)glow(OX+x,OY+y,5,.3*s);
  }
  here.sort((a,b)=>(b.b.far?1:0)-(a.b.far?1:0)||a.b.i-b.b.i);
  for(const p of here){
    const big=smooth(3.4,5.4,p.r),mid=smooth(1.8,3.2,p.r),y=p.up?mix(p.y,calm(p.x,ph)+p.r*.12,p.up):p.y,lit=clamp(shaft(p.x,y,ph));
    const flat=p.up?.1*p.up:p.k?mid*(.05+.12*big+(.05+.05*big)*sin(p.age*(.85-.06*p.r)+p.b.ph0)):0;
    bubble(f,OX+p.x,OY+y,p.r,flat,p.lean*(1-p.up),p.k&&!p.up?big*.9:0,lit,p.b.far?1:0);
    if(p.r>=2)glow(OX+p.x,OY+y,p.r*2+4,.16+.5*lit);
  }
  // the surface: a bright line, a blue one under it, glints that run along it
  for(let i=4;i<W-4;i++){
    const x=i+.5-OX,e=1-smooth(HALF-26,HALF-2,abs(x));if(e<=0)continue;
    const y=OY+surf[i],slope=(surf[i+1]-surf[i-1])/2,run=sin(x*.185-ph*TAU*3)*sin(x*.065+ph*TAU)>.5,o=clamp(floor(max(1,abs(slope))),1,4);
    for(let k=0;k<o;k++)dot(f,i,y+(slope>0?-k:k),sea(run?14:slope>.25?9:slope<-.25?12:10.5),e);
    dot(f,i,y+o,sea(7),e);dot(f,i,y+o+1,sea(5),e*.6);
    for(let k=-5;k<=7;k++){const q=(1-abs(k)/8)**2*e*(run?.5:.24);shine(i,floor(y)+k,8*q,60*q,100*q);}
  }
  for(const p of pops){
    const y=calm(p.x,ph),r=p.r,k=p.age;
    if(r<2.6){if(k<4)for(const d of [-1,1])dot(f,OX+p.x+d*(1+k),OY+y-1-k*.4,sea(12-k),1-k/5);continue;}
    // the film tears from the top: two thick lips run down the dome
    if(k<3.2){const open=(k+.6)/3.8*1.45;for(const d of [-1,1])for(let a=open;a<1.5;a+=.5/r)dot(f,OX+p.x+d*sin(a)*r*1.1,OY+y-cos(a)*r*.95,sea(a<open+.3?14:10));glow(OX+p.x,OY+y-r*.4,r*2.4,.5*(1-k/3.2));}
    // drops that hop up from the hollow and fall back: one from the middle, on the big ones two from the lips
    for(const [vx,vy,from,need] of [[.12,1.6+r*.08,2.2,3.6],[-.62,1.25+r*.07,.6,5.4],[.7,1.05+r*.07,.6,6.2]]){
      const u=k-from,h=vy*u-.1*u*u;if(u<0||h<0||r<need)continue;const X=OX+p.x+vx*u,Y=max(5,OY+y-h);
      dot(f,X,Y,sea(13));dot(f,X,Y+1,sea(vy>.2*u?9:7));if(r>4.5&&need<4)dot(f,X+1,Y,sea(10));
    }
  }
  return f;
}
