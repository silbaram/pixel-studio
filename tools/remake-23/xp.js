// A second drawing of pickups/xp-orb, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the figure of eight in 54 frames, cell for cell, the small lime orb with a dark rim and a
// white heart that beats three times a loop, its three glints, a comet tail of 14.4 frames, sixteen flecks that are
// shed and wink at the moments the seed gives them, light and shadow that follow over the floor.
// New: the orb is a ball of clear green with a bright kernel inside. The kernel turns, and swings to the outside of
// every bend. The tail lies exactly on the way the orb has come, so that after a turn it is still going round the bend
// while the orb is already on its way back; it runs out to a point, streams along its length, and off its outer edge
// comes a thin thread, all that was thrown out there and kept its speed. Flecks fly on the way the orb flew when it
// lost them, slow down, and sink.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=144,H=112,OX=72,OY=96,T=54,R=8.4,TAIL=14.4,FLOW=256*2/T,{sin,cos,floor,round,min,max,abs,sqrt,hypot,exp,imul,atan2,PI}=Math,TAU=PI*2;
const LIME=ramp('#0a1406 #152908 #1e3a0a #2a4e0c #36620e #497c11 #5c9614 #74b31c #8cd024 #a8e042 #c4f060 #daf690 #effcc0 #f8fee0 #ffffff');
const wrap=(t,n=T)=>((t%n)+n)%n,pick=v=>LIME[clamp(round(v),0,14)];
// The dice of the original, so that every seed sheds its flecks at the same moments as there.
const mark=(...ns)=>{let h=0x9e3779b9;for(const n of ns){h=imul(h^(n|0),0x85ebca6b);h^=h>>>13;h=imul(h,0xc2b2ae35);h^=h>>>16;}return h>>>0;};
const rolls=(...ns)=>{let s=mark(...ns)||1;return (a=0,b=1)=>{s=(s+0x6d2b79f5)>>>0;let t=imul(s^s>>>15,s|1);t^=t+imul(t^t>>>7,t|61);return a+(b-a)*(((t^t>>>14)>>>0)/4294967296);};};

// The way of the orb, y down from the floor, its speed and how that changes, in cells and frames.
const K=TAU/T,place=t=>{const a=t*K;return [32*sin(a),-40+9*sin(2*a)-2.4*cos(2*a)];};
const speed=t=>{const a=t*K;return [32*K*cos(a),18*K*cos(2*a)+4.8*K*sin(2*a)];},pull=t=>{const a=t*K;return [-32*K*K*sin(a),-36*K*K*sin(2*a)+9.6*K*K*cos(2*a)];};
const drag=(age,k)=>(1-exp(-age*k))/k;

const plan=keep(seed=>{
  const roll=dice(seed,2302);
  return {u:roll()*200,v:roll()*200,flecks:Array.from({length:16},(_,i)=>{
    const g=rolls(seed,i,911),r=rolls(seed,i),born=g()*T,life=g(.35,.7)*30;
    return {born,life,beat:r(20,30)/30,p:r(0,TAU),x:r(-4,4),vx:r(-12,12)/30,y:r(-4,4),vy:r(8,20)/30,throw:roll.in(.42,.85),big:roll()<.4};
  })};
});

function tail(f,t,S){
  const way=[],N=96;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(let i=0;i<=N;i++){
    const u=i/N,s=t-u*TAIL,[x,y]=place(s),[a,b]=speed(s),l=hypot(a,b),lick=grain(i*1.1-t*FLOW+S.u,S.v)-.5;
    way.push([x,y,a/l,b/l,max(.35,7.4*(1-u)**1.12*(1+.95*lick*smooth(.05,.4,u))),u]);
    x0=min(x0,x-9);x1=max(x1,x+9);y0=min(y0,y-9);y1=max(y1,y+9);
  }
  const done=new Uint8Array(W*H);
  for(let j=floor(OY+y0);j<=OY+y1;j++)for(let i=floor(OX+x0);i<=OX+x1;i++){
    if(i<1||j<1||i>W-2||j>H-2)continue;
    const x=i+.5-OX,y=j+.5-OY;let q=0,at=null,side=0;
    for(const p of way){const dx=x-p[0],dy=y-p[1],d=dx*dx+dy*dy;if(d>=p[4]*p[4])continue;const k=1-sqrt(d)/p[4];if(k>q){q=k;at=p;side=dx*p[3]-dy*p[2];}}
    if(!at)continue;
    const u=at[5],stream=grain(u*84-t*FLOW+S.v,side*9+S.u)-.5;
    // cooling along its length, brighter towards the middle, with a white line down the first half
    let c=11-5*u**1.1+4*(q-.45)+4.4*stream*smooth(0,.2,u);
    if(abs(side)<2.3*(1-u/.7)&&u<.66)c=max(c,14.3-3.6*u);
    done[j*W+i]=1;f.color[j*W+i]=pick(clamp(c,4,14));
  }
  // a dark edge, so that it stands on a pale ground
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const o=j*W+i;if(!done[o]&&(done[o-1]||done[o+1]||done[o-W]||done[o+W]))over(f.color,o,LIME[3],.8);}
  return done;
}
// What left the orb a moment ago and flew on by itself: a thread that swings wide where the way bends.
function thread(f,t){
  for(let s=TAIL*1.12;s>1;s-=.12){
    const u=s/(TAIL*1.12),[x,y]=place(t-s),[a,b]=speed(t-s),go=.36*drag(s,.09),c=9.4-3.8*u;
    dot(f,OX+x+a*go,OY+y+b*go+.012*s*s,pick(c),1-smooth(.75,1,u)*.7);if(u<.5)dot(f,OX+x+a*go,OY+y+b*go+1,pick(c-3));
  }
}

function orb(f,t,beat,kind){
  const [x,y]=place(t),X=OX+round(x),Y=OY+round(y),[ax,ay]=pull(t),[vx,vy]=speed(t),turn=t*K*2;
  // the kernel is late: it hangs back against every change of speed
  const kx=-ax*4.4,ky=-ay*4.4,kr=4+.7*beat,vl=hypot(vx,vy);
  for(let j=-10;j<=9;j++)for(let i=-10;i<=9;i++){
    const a=i+.5,b=j+.5,d=hypot(a,b)/R;if(d>=1.1)continue;
    const o=(Y+j)*W+X+i;if(X+i<1||Y+j<1||X+i>W-2||Y+j>H-2)continue;
    kind[o]=1;
    if(d>=.985){f.color[o]=LIME[(a*vx+b*vy)/(vl*R)<-.55?4:1];continue;}
    const z=sqrt(1-min(1,d*d)),nx=a/R,ny=b/R,lit=-.52*nx-.62*ny+.59*z;
    // the shell: light above on the left, and gathered again low on the right, as in glass
    let c=6.3+4.3*max(0,lit)+3.8*max(0,.62*nx+.7*ny-.38)*smooth(.98,.7,d);
    if(d>.86)c-=1.8;
    // the kernel and its two arms, wound round it
    const p=a-kx,q=b-ky,e=hypot(p,q),arm=cos(2*(atan2(q,p)-turn)-e*.62);
    if(e<kr+3.4)c=max(c,c+(1-(e-kr)/3.4)*(1.7+2.3*arm)*(e>kr?1:0));
    if(e<kr){const l=(-.6*p-.72*q)/kr;c=e<kr*.5?14:12.3+2.5*l;}
    f.color[o]=pick(clamp(c,2,14));
  }
  for(const [i,j,c] of [[-4,-5,14],[-3,-5,14],[-5,-4,14],[-4,-4,14],[-3,-6,12],[-5,-3,12],[4,4,11]])f.color[(Y+j)*W+X+i]=LIME[c];
  return [X,Y];
}
// A glint; its arms never darken what is brighter than they are.
function star(f,x,y,n){
  const set=(i,j,c)=>{const o=(y+j)*W+x+i,d=f.color[o];if(x+i>0&&x+i<W-1&&y+j>0&&y+j<H-1&&(d>>>24<128||(d>>>8&255)<(LIME[c]>>>8&255)))f.color[o]=LIME[c];};
  for(let d=n;d>0;d--)for(const [i,j] of [[d,0],[-d,0],[0,d],[0,-d]])set(i,j,d>n*.6?10:13);
  if(n>0)set(0,0,14);
}
function gleam(f,x,y,rx,ry,[a,b,c],k,air,solid){
  for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const o=j*W+i,q=(1-d*d)**2.8*k*mix(air,solid,(f.color[o]>>>24)/255)*min(1,min(i,W-1-i,j,H-1-j)/10),l=f.light[o];
    f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|min(255,(l>>>16&255)+round(c*q))<<16;
  }
}

export function render(n,seed=2){
  const S=plan(seed),f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)),kind=new Uint8Array(W*H),[x,y]=place(t),beat=.5+.5*sin(t*K*3),low=clamp((y+52)/24);
  // The floor: lime light under the orb, drawn out to where it has just been, and a small shadow.
  const [bx]=place(t-6);
  for(let j=-6;j<=7;j++)for(let i=-46;i<=46;i++){
    const X=floor(OX+x)+i,a=X+.5-OX-x,b=(X+.5-OX-bx)/24,v=(j+.5)/6,d=min(hypot(a/29,v),hypot(b,v*1.3)*1.25+.12),h=grain(X*4+S.u,j*19+S.v);
    if(d<1&&h>d*1.5-.5)dot(f,X,OY+j,LIME[d<.36?9:d<.68?8:7],(.27-.17*d)*(.62+.38*low+.15*beat));
  }
  for(let j=-2;j<=2;j++)for(let i=-9;i<=9;i++){const d=hypot((i+.5)/(6.4+1.6*low),(j+.5)/2);if(d<1)dot(f,OX+round(x)+i,OY+j,LIME[0],(d<.6?.62:.34)*(.75+.25*low));}
  // Flecks: thrown on along the way, held back by the air, then sinking.
  for(const p of S.flecks){
    const age=wrap(t-p.born);if(age>=p.life)continue;
    const k=1-age/p.life,wink=sin(age*p.beat+p.p),[a,b]=place(t-age),[vx,vy]=speed(t-age),go=drag(age,.13)*p.throw,X=OX+a+p.x+vx*go+p.vx*age,Y=OY+b+p.y+vy*go+p.vy*age*.6+.012*age*age;
    if(wink*k<=-.2)continue;
    const c=wink>.6&&k>.5?14:k>.5?12:9,ux=vx*p.throw*exp(-.13*age)+p.vx,uy=vy*p.throw*exp(-.13*age)+p.vy,l=hypot(ux,uy),long=min(6,l*2.8);
    for(let d=long;d>=0;d-=.5)dot(f,X-ux/l*d,Y-uy/l*d,LIME[max(4,round(c-d*1.5))]);
    if(k>(p.big?.12:.36)){dot(f,X+1,Y,LIME[c-1]);dot(f,X,Y+1,LIME[c-3]);dot(f,X+1,Y+1,LIME[c-5]);}
    gleam(f,X+.5,Y+.5,6,6,[70,130,0],.3*k,.5,.2);
  }
  thread(f,t);tail(f,t,S);
  const [X,Y]=orb(f,t,beat,kind),g=t/T*3%1;
  if(g<.17)star(f,X-4,Y-4,round(5*sin(g/.17*PI)));
  // Light: lime without blue, so that a pale ground is tinted rather than bleached; the tail carries some of it.
  gleam(f,X,Y,38+6*beat,36+6*beat,[74,138,0],.36+.18*beat,.55,.1);
  for(const s of [3,6,9]){const [a,b]=place(t-s);gleam(f,OX+a,OY+b,15-s*.8,14-s*.8,[70,130,0],.26-.02*s,.5,.15);}
  gleam(f,OX+x,OY,32,9,[70,130,0],.2+.2*low,.4,.8);
  return f;
}
