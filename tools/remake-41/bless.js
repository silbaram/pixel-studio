// A second drawing of holy/blessing, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a slim cone of gold light from above that rests on a body (which is not drawn), rays in it that
// shimmer, two of them with pulses running slowly down, sparkles that sift down and go out where they land, fine motes that
// hang in the light, a lit line on the floor; the place, the size, the gold; ninety frames.
// New: the light has depth. Shafts and threads hang on three planes, the far ones slim, amber and slow, the near ones
// bright and only at the sides, so whoever stands in it is seen. Every fifteenth frame a spark comes to rest on a shoulder or
// on the head, now left, now right: it slows as it comes near, touches, opens flat like dew, and is gone. The rest sink by.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=160,H=256,LOOP=90,CX=80,FEET=216,BEAT=15,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,PI}=Math,TAU=PI*2;
const GOLD=ramp('#3b1d2a #5b2c2b #7a3a2c #9f4f2d #c4652e #da8337 #f0a040 #f8b94f #ffd25e #ffe17f #fff0a0 #fff6c0 #fffbe0 #ffffff'),gold=v=>GOLD[clamp(round(v),0,13)];
const wrap=(v,m)=>((v%m)+m)%m,half=y=>mix(10,40,y/FEET);

// the shafts: where across the cone, how wide, how strong, how many breaths in a loop, and when
const SHAFTS=[[-.66,.15,.8,1,.3],[-.25,.2,1,2,1.7],[.17,.13,.75,1,4.1],[.56,.19,.95,2,2.6]];
// the threads: across the cone, plane (0 far, 1 near), lengths and spacing of the pulses that run down it
const THREADS=[[-.86,1,64,2,.1],[-.5,0,46,1,.55],[-.2,0,58,2,.8],[.04,0,46,1,.2],[.24,0,58,2,.42],[.5,0,46,1,.9],[.79,1,64,2,.62]];

const plan=keep(seed=>{
  const q=dice(seed,71);
  return {
    // six that come to rest, one a beat: left, right, head, right, left, head
    guests:[-1,1,0,1,-1,0].map((side,i)=>({side,t0:i*BEAT+q.in(-1,1),off:q.in(-2.4,2.4),from:side*.35+q.in(-.4,.4),sway:q.in(2.4,4.6)*(q()<.5?-1:1),at:q.in(0,1),size:side?q.in(6.6,8):q.in(7.6,9)})),
    fall:Array.from({length:17},(_,i)=>{const near=i%17<5,s=i&1?1:-1;return {near,t0:(i*7%17+q.in(-.3,.3))/17*LOOP,life:near?q.in(92,112):q.in(118,160),x:near?s*q.in(.58,.86):q.in(-.88,.88),sway:q.in(1.6,4),at:q()*TAU,beat:floor(q.in(3,8)),size:near?q.in(3.4,5.4):q.in(1.4,3.6)};}),
    motes:Array.from({length:22},(_,i)=>({t0:(i*9%22+q.in(-.4,.4))/22*LOOP,life:q.in(40,76),x:q.in(-1,1),y:24+(i+q.in(.1,.9))/22*176,sink:q.in(14,28),at:q()*TAU,big:q()<.3})),
    dash:Array.from({length:26},(_,i)=>({x:(i+q.in(.1,.9))/13%2-1,y:q.in(-1,1),long:q.in(3,9),k:1+floor(q()*2),at:q()*TAU})),u:q()*256};
});

export function halves(n,seed=7,tall=76){
  const t=wrap(floor(n),LOOP),P=plan(seed),ph=TAU*t/LOOP;
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),glow=new Float32Array(W*H);
  const put=(f,x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  // a slender glint, its upright arms the longer ones
  const cross=(f,x,y,L,top,arm=.62)=>{
    if(L>2.6)for(const [a,b,m] of [[1,0,arm],[-1,0,arm],[0,1,1],[0,-1,1]])for(let i=0;i<=L*m-1;i++)put(f,x+a*i+1,y+b*i+1,GOLD[3],.6);
    for(const [a,b,m] of [[1,0,arm],[-1,0,arm],[0,1,1],[0,-1,1]])for(let i=0;i<=L*m;i++)put(f,x+a*i,y+b*i,gold(top-6*i/max(1,L*m)));if(L>4.4)for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]])put(f,x+a,y+b,GOLD[8]);
  };
  const breath=SHAFTS.map(([,,p,k,a])=>p*(.62+.38*sin(ph*k+a))),open=y=>smooth(3,34,y);

  // the shafts behind the body, cut clean, lighter along one side; the light fills the cone round them
  for(let y=3;y<FEET+9;y++){
    const w=half(min(y,FEET)),sag=y>FEET?sqrt(max(0,1-((y-FEET)/9)**2)):1,far=open(y);
    for(let x=ceil(CX-w*1.12);x<=CX+w*1.12;x++){
      const u=(x+.5-CX)/w;if(abs(u)>1.12*sag||x<2||x>W-3)continue;let v=.2*max(0,1-u*u);
      SHAFTS.forEach(([c,r],i)=>{const e=(u-c)/r;if(abs(e)>1)return;v+=.2*breath[i]*(abs(e)<.7?1:.55);if(y<FEET-1)put(back,x,y,GOLD[e<-.45?9:8],far*breath[i]*(e<-.45?.34:e<.5?.2:.12));});
      glow[y*W+x]=max(glow[y*W+x],v*far*(.62+.38*y/FEET)*(y>FEET?.8:1));
    }
  }
  // the threads: slow pulses run down them, bright in the middle and thin at both ends
  for(const [c,near,gap,k,at] of THREADS)for(let y=6;y<FEET-1;y++){
    const u=wrap((k*gap*t/LOOP*(near?2:1)-y)/gap+at,1),x=CX+c*half(y),f=near?front:back,a=open(y);
    const m=u<.7?sin(PI*u/.7):0;if(m<.06)continue;
    if(near){put(f,x,y,gold(5+7*m**1.5),a*(.35+.6*m));if(m>.55)put(f,x+(c<0?-1:1),y,GOLD[4],a*.75);}else put(f,x,y,gold(5.4+4.6*m),a*(.16+.56*m));
  }

  // where it lies on the floor: short strokes, close and bright in the middle, sparse at the rim; none of it is filled in
  for(let s=-50;s<=50;s++){
    const u=s/50,k=sqrt(1-u*u),flick=grain(s*1.7+P.u,5)*.5+.25*sin(ph+s*.21)+.25;if(abs(u)>.62&&flick<abs(u)*.62)continue;
    put(front,CX+s,FEET,gold(12.6-6.4*abs(u)**1.2),.5+.5*k);if(abs(u)<.55)put(front,CX+s,FEET+1,gold(8.6-5*abs(u)),.8-.5*abs(u));
  }
  for(const s of P.dash){
    const r=hypot(s.x,s.y);if(r>1||abs(s.y)<.16)continue;const k=(.55+.45*sin(ph*s.k+s.at))*(1-r*.55),L=s.long*(.5+.5*k)*sqrt(1-r*r*.6);if(k<.2)continue;
    for(let i=-L;i<=L;i++)put(s.y<0?back:front,CX+s.x*42+i,FEET+s.y*9,gold(5+5*k-3*abs(i)/L),.3+.6*k);
  }

  // the sparks that sink through it, far ones behind the body, near ones past its sides
  for(const s of P.fall)for(const more of [0,LOOP]){
    const age=wrap(t-s.t0,LOOP)+more;if(age>=s.life)continue;
    const u=age/s.life,y=8+(FEET-10)*u,x=CX+s.x*half(y)+s.sway*sin(age*.075+s.at),k=smooth(0,.07,u)*smooth(1,.95,u),tw=.68+.32*sin(ph*s.beat+s.at),L=s.size*tw*k,f=s.near?front:back;
    if(k<.05)continue;
    if(L>=1.5)cross(f,x,y,L,(s.near?13:11.4)-(1-tw)*4);else{put(f,x,y,gold(8+3*tw),.4+.6*k);if(s.size>2)put(f,x,y+1,GOLD[5],.7*k);}
    if(s.near||s.size>3)shine(x,y,s.near?11:8,.4*tw*k);
  }
  for(const s of P.motes){
    const u=wrap(t-s.t0,LOOP)/s.life;if(u>=1)continue;
    const y=min(FEET-3,s.y+s.sink*u),x=CX+s.x*half(y)+2.4*sin(u*3+s.at),k=sin(PI*u);if(k<.16)continue;
    put(back,x,y,gold(6+4*k),.2+.7*k);if(s.big)put(back,x+1,y,GOLD[5],.6*k);
  }

  // the ones that come to rest: they slow down as they near, touch, open flat like dew, and thin away
  for(const s of P.guests)for(const more of [0,LOOP]){
    const age=wrap(t-s.t0,LOOP)+more,X=CX+(s.side?s.side*tall*.158+(s.side>0?1:0):1)+s.off*(s.side?1:.6),Y=FEET-(s.side?tall*.81:tall+1);
    if(age<96){
      const u=age/96,d=1-(1-u)**1.55,y=mix(14,Y-1,d),free=1-smooth(.62,1,u),x=mix(CX+s.from*half(y),X,smooth(.1,1,u))+s.sway*sin(u*7+s.at*6)*free,k=smooth(0,.08,u),tw=.8+.2*sin(age*.5+s.at*6),L=s.size*(.7+.3*u)*tw*k;
      cross(front,x,y,L,13);
      for(let i=1;i<9*(1-u*.6);i++)put(front,x-s.sway*cos(u*7+s.at*6)*free*.07*i,y-L-i*1.5,gold(8.6-i*.6),.6*k*(1-i/10));
      shine(x,y,16,.62*k*tw);
    }else{
      const a=age-96;if(a>=24)continue;
      const k=a/24,L=(s.side?7.4:6.2)*(1-(1-min(1,(a+1)/6))**2),fade=1-smooth(.5,1,k),drop=s.side?.16:.08;
      // the dew: a bright bead, and two arms that lie along the shoulder and draw back into light
      for(let i=-L;i<=L;i++){const e=abs(i)/L;if(e<.86*smooth(.35,1,k))continue;put(front,X+i,Y+abs(i)**1.5*drop,gold(13-5*e-4*k),(1-e*.3)*fade);put(front,X+i,Y+1+abs(i)**1.5*drop,GOLD[3],.6*(1-e)*fade);}
      if(a<11){cross(front,X,Y-1,7*(1-a/11)**.8,13,1.15);put(front,X+1,Y-1,GOLD[11]);put(front,X,Y-2,GOLD[12]);}
      if(a>1&&a<18)for(const [q,v] of [[-1,.5],[.35,.8],[1,.6]]){const x=X+q*(2+a*.5),y=Y-3-v*a*.75;put(front,x,y,gold(12-a*.3),1-a/18);if(a<9)put(front,x,y+1,GOLD[6],.8);}
      shine(X,Y,22,.86*(1-k)*min(1,.6+a*.2),1.25);
    }
  }

  shine(CX,FEET-6,46,.4,1.1);shine(CX,FEET-tall,34,.3);
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&(front.color[o]>>>24)<120&&min(.92,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(50*v)|round(20*v)<<8|round(2*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=7,tall=76){
  const {back,front}=halves(n,seed,tall),color=back.color;
  for(let o=0;o<W*H;o++){const c=front.color[o];if(c)over(color,o,(c|0xff000000)>>>0,(c>>>24)/255);}
  return {w:W,h:H,color,light:front.light};
}
