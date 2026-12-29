// A second drawing of holy/sunburst, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a hot core in a gold corona, long and short rays by turns that go round it slowly, a wave that
// runs through their lengths, threads of light between them, glints that run out along the long rays and wink at the tips,
// twinkles about it; the size, the gold; a hundred and twenty frames.
// New: weight and time. A long ray is a heavy blade cut in two facets, and it is pushed out by the light that runs through
// it: a white stretch leaves the core, slides to the point, the blade grows with it, a splinter flies off, and the blade
// draws back slowly. The short rays are light and quick and answer twice for each long one. White is only in the core and in
// the running light; between them lies gold with a dark edge, so ray, corona and core stay apart.
// `rays` is the number of long rays; there are as many short ones.
import {clamp,dice,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=256,H=256,LOOP=120,C=128,CORE=10,CROWN=16,ROOT=17,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,atan2,sqrt,PI}=Math,TAU=PI*2;
const GOLD=ramp('#3b1d2a #5b2c2b #7a3a2c #9f4f2d #c4652e #da8337 #f0a040 #f8b94f #ffd25e #ffe17f #fff0a0 #fff6c0 #fffbe0 #ffffff'),gold=v=>GOLD[clamp(round(v),0,13)];
const wrap=(v,m)=>((v%m)+m)%m;

const plan=keep(seed=>{
  const q=dice(seed,63);
  return {u:q()*256,v:q()*256,
    winks:Array.from({length:10},(_,i)=>({t0:(i+q.in(-.3,.3))*12,life:q.in(12,22),a:(i*3%10+q.in(-.3,.3))/10*TAU,far:q.in(44,96),size:q.in(3.4,6.4)})),
    dust:Array.from({length:26},(_,i)=>({t0:(i*7%26+q.in(-.4,.4))/26*LOOP,life:q.in(30,58),a:(i+q.in(-.4,.4))/26*TAU,far:q.in(40,72),curl:q.in(-.16,.16)}))};
});

export function render(n,seed=3,rays=8){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed),ph=TAU*t/LOOP,N=2*rays,turn=ph*2/N,glow=new Float32Array(W*H),slim=min(1,(8/rays)**.7);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2)over(f.color,y*W+x,c,a);};
  const shine=(x,y,r,power)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r));i<=min(W-2,ceil(x+r));i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<r*r){const k=1-sqrt(d)/r,o=j*W+i,v=k*k*power;if(v>glow[o])glow[o]=v;}}
  };
  const cross=(x,y,L,top)=>{for(const [a,b,m] of [[1,0,.7],[-1,0,.7],[0,1,1],[0,-1,1]])for(let i=0;i<=L*m;i++)put(x+a*i,y+b*i,gold(top-6*i/L/m));if(L>4)for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]])put(x+a,y+b,GOLD[9]);};
  // How far the light has run in the ray that points to `a`: from 0 to 1, twice in the loop, three waves round the sun. All
  // of it hangs on the angle and not on the number of the ray, so the loop closes when each ray has moved to the next place
  const run=a=>wrap(2*t/LOOP+3*a/TAU,1),held=g=>g<.12?1-smooth(.62,1.12,g+1):g<.62?smooth(.12,.62,g):1-smooth(.62,1.12,g);

  // powder driven off by the heat, slowing as it goes
  for(const s of P.dust){
    const u=wrap(t-s.t0,LOOP)/s.life;if(u>=1)continue;const d=30+s.far*(1-(1-u)**2),a=s.a+s.curl*u,L=1+2.4*(1-u);
    for(let i=0;i<=L;i++)put(C+cos(a)*(d-i),C+sin(a)*(d-i),gold(8.6-4.4*u-i*1.2),min(1,1.5*(1-u)));
  }
  // threads of light between the rays: short dashes that stream outward
  for(let i=0;i<N;i++){
    const a=turn+(i+.5)*TAU/N,L=30+12*sin(3*a+ph);
    for(let d=4;d<L;d++){const q=wrap(d/9-8*t/LOOP+i*.37,1);if(q<.62*(1-.4*d/L))put(C+cos(a)*(ROOT+d),C+sin(a)*(ROOT+d),gold(7.6-3.6*d/L));}
  }
  // the rays: the short ones first, the long blades over them
  for(const long of [0,1])for(let i=1-long;i<N;i+=2){
    const a=turn+i*TAU/N,g=long?run(a):wrap(2*run(a)+.3,1),beat=held(g),far=long?55+20*beat:26+15*beat,wide=(long?4.3+.8*beat:2.5)*slim,c=cos(a),s=sin(a);
    const head=g<.8?1.12*smooth(0,long?.8:.7,g):9,R=ROOT-3,box=[C+c*R,C+c*(ROOT+far),C+s*R,C+s*(ROOT+far)],lit=.55*s-.83*c>0?1:-1;
    const hw=u=>u<.1?wide*(.72+2.8*u):wide*(1-(u-.1)/.9)**.86;
    for(const rim of [1,0]){
      const pad=wide+3;
      for(let y=floor(min(box[2],box[3])-pad);y<=max(box[2],box[3])+pad;y++)for(let x=floor(min(box[0],box[1])-pad);x<=max(box[0],box[1])+pad;x++){
        const dx=x+.5-C,dy=y+.5-C,p=dx*c+dy*s-ROOT,q=dy*c-dx*s,u=p/far;if(p<-3||u>1+rim*.03)continue;
        const w=hw(clamp(u,0,1));if(abs(q)>w+rim)continue;
        if(rim){put(x,y,GOLD[u<.35?2:3]);continue;}
        // two facets under one light; along the ridge a finer line; the light that runs through it whitens the ridge most
        const face=q*lit>0?1.5:-1.5,ridge=abs(q)<.8&&u<.72,near=u<=head?exp(-(head-u)/(long?.17:.2)):u<head+.05?1-(u-head)/.05:0;
        put(x,y,gold((long?9:8.2)-4.2*u+face+(ridge?1.2:0)+near*(ridge?5:q*lit>0?3.4:2.2)*(1-.2*u)));
      }
    }
    if(long){
      const X=C+c*(ROOT+far),Y=C+s*(ROOT+far);
      // the light reaches the point: it winks, and a splinter goes on by itself
      if(g>.62&&g<.96){
        const k=(g-.62)/.34,d=ROOT+far+3+13*(1-(1-k)**2),L=7*(1-k)+1;for(let m=-L;m<=L;m+=.6){const w=1.5*(1-abs(m)/L)*(1-k*.6);for(let z=-w;z<=w;z+=.6)put(C+c*(d+m)-s*z,C+s*(d+m)+c*z,gold(12-4*k-abs(m)/L*3));}
      }
      if(g>.54&&g<.76){const k=sin(PI*(g-.54)/.22);cross(X,Y,2+6*k,13);shine(X,Y,20,.8*k);}
      else if(g<.6)shine(C+c*(ROOT+far*min(1,head)),C+s*(ROOT+far*min(1,head)),17,.75);
    }
  }

  // the corona and the core. The corona is fire: tongues that lean, leap and break off, higher where a long ray is being
  // fed. A darker seam keeps the core apart from it; the core beats, and boils at its edge
  const heart=CORE+.8*sin(2*ph+.6);
  for(let j=-29;j<29;j++)for(let i=-29;i<29;i++){
    const x=i+.5,y=j+.5,d=hypot(x,y);if(d>28)continue;
    const a=atan2(y,x),lean=wrap((a-.03*(d-CORE))/TAU*256,256),g=run(a),fed=exp(-((min(g,1-g)/.17)**2)),tongue=grain(lean*2+P.u,d*1.6-t*512/LOOP+P.v),edge=CROWN-3+13*max(0,tongue-.38)**1.25+3*fed;if(d>edge+.9)continue;
    const flow=grain(lean+P.v,d*5-t*512/LOOP+P.u)-.5,boil=grain(x*6+P.v,y*6+P.u-t*256/LOOP)-.5;let v;
    if(d>edge)v=3;
    else if(d>heart+1.5)v=8.6-4.4*clamp((d-heart-1.5)/(edge-heart-.5))**1.3+3.6*flow+2.2*fed;
    else if(d>heart)v=4.6+3*flow+1.8*fed;
    else v=13.5-3.2*smooth(3.5,heart,d)-(d>heart-1.4?1.2:0)+3.4*boil*smooth(2.5,7,d);
    put(C+i,C+j,gold(v));
  }

  for(const s of P.winks){const k=wrap(t-s.t0,LOOP)/s.life;if(k>=1)continue;const L=s.size*sin(PI*k),x=C+cos(s.a)*s.far,y=C+sin(s.a)*s.far;if(L>=1){cross(x,y,L,12.4);shine(x,y,11,.4*sin(PI*k));}}

  // the light: wide and faint, strong only close to the core
  shine(C,C,120,.42+.05*sin(2*ph));shine(C,C,52,.92);
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&!f.color[o]&&min(.92,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(48*v)|round(19*v)<<8|round(v)<<16;
  }
  return f;
}
