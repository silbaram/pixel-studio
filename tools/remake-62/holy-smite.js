// A second drawing of moves/holy-smite, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a ring closes on the mark under a thin guide beam, a blunt hammer of light drops, a band runs out
// over the floor, a dome of air, chips and dust fly, cracks glow and cool, a thread of light stays and thins; the golds
// and cream, the sizes, the times; eighty-four frames, once.
// New: it has weight. Light leaves the raised hands and gathers over the target into one solid block, which hangs there for
// a moment, draws itself up and comes down together with the hands: on the head of the target in the frame of the blow, on
// the floor in the next, where it is crushed flat. Then the light does what stone does not: it comes back up. It stands out
// of the cracks in narrow curtains, and what is left climbs slowly, slower and slower, while chips and dust fall past it.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
// Outside the eighty-four frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=504,H=364,LAST=84,OX=84,OY=302,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const GOLD=ramp('#3b1d2a #7a3a2c #c4652e #f0a040 #ffd25e #fff0a0 #fffbe0 #ffffff');
const STONE=ramp('#1a1422 #2f2937 #443c4d #5a5066 #8a7f97');
const DUST=ramp('#544a55 #7c6f78 #a7998f #d6c8ac');
const LAMP=[255,192,4];
// frames: the blow; where the target stands and its head; where the block of light hangs
const BLOW=14.4,TX=OX+236,HEAD=OY-116,HANG=94,TOP=14;
// a crack: a broken line that wanders along `a`, with forks; the way along it is counted from where it starts
const split=(q,a,long,fork=.5)=>{
  const L=[],go=(x,y,a,d,end,w)=>{let b=a;while(d<end){const s=min(q.in(6,15),end-d+1);b+=(a-b)*.5+q.in(-.7,.7);const X=x+cos(b)*s,Y=y+sin(b)*s;L.push([x,y,X,Y,d,d+s,w]);if(w>.6&&d>8&&q()<fork)go(X,Y,b+(q()<.5?-1:1)*q.in(.5,1.1),d+s,d+s+q.in(.15,.4)*long,.5);x=X;y=Y;d+=s;}};
  go(0,0,a,0,long,1);return {L,long};
};

const plan=keep(seed=>{
  const q=dice(seed,653),puff=o=>({u:q()*256,v2:q()*256,...o});
  return {
    gather:Array.from({length:44},(_,i)=>({at:i/44*7.4+q.in(-1,.6),life:q.in(4.6,7.4),x:OX+(i&1?-15:16)+q.in(-3,3),y:OY-88+q.in(-4,4),bow:q.in(-96,22),side:q.in(-30,30),ex:q.in(-11,11),ey:q.in(-60,8),r:q.in(1,2.6)})),
    fall:Array.from({length:26},(_,i)=>({at:q.in(0,8),life:q.in(4,7),x:q.in(-58,58),y:q.in(-70,60),r:q.in(1,2.2)})),
    cracks:Array.from({length:8},(_,i)=>split(q,.12+i/7*(PI-.24)+q.in(-.14,.14),q.in(60,112)*(i>1&&i<6?.72:1),.55)),
    curtain:Array.from({length:21},(_,i)=>{const d=(i-10)/10;return {x:d*104+q.in(-6,6),y:q.in(-2,17)*(1-abs(d)*.5),h:(142-90*abs(d))*q.in(.5,1.2),w:q.in(2.4,6.8)*(1-abs(d)*.35),at:1.4+abs(d)*6+q.in(0,2.2),life:q.in(12,24),k:q()*99};}),
    sparks:Array.from({length:70},()=>{const a=PI/2+q.in(-1.35,1.35),v=q.in(8,24);return {x:q.in(-8,8),vx:cos(a)*v,vy:sin(a)*v,life:q.in(7,22)};}),
    chips:Array.from({length:22},()=>({vx:q.in(-9,9),vy:q.in(5,15),x:q.in(-13,13),r:q.in(2,6.4),turn:q.in(-.45,.45),ph:q()*TAU,s:floor(q()*99),life:q.in(38,62)})),
    grit:Array.from({length:62},()=>{const u=q.in(-1.1,1.1),v=q.in(5,17);return {vx:sin(u)*v,vy:cos(u)*v,x:q.in(-10,10),life:q.in(28,58),c:floor(q.in(2,5))};}),
    dust:Array.from({length:40},(_,i)=>puff({s:i&1?1:-1,v:q.in(3,17),r:q.in(9,18),life:q.in(22,44),at:q.in(0,2),up:q.in(.02,.5)})),
    push:Array.from({length:16},()=>puff({vx:q.in(-3,8),r:q.in(6,11),life:q.in(12,24),at:q.in(0,1.4),up:q.in(.05,.4)})),
    motes:Array.from({length:74},()=>{const d=q.in(-1,1);return {x:d*108,y:q.in(-6,26)*(1-abs(d)*.6),v:q.in(1.6,5.6),drag:q.in(.035,.08),sway:q.in(2,8),rate:q.in(.05,.13),ph:q()*TAU,at:q.in(2,28),life:q.in(20,37),r:q()<.24?2:q()<.5?1:0};}),
    burst:Array.from({length:26},()=>({x:q.in(-13,13),y:q.in(0,88),vx:q.in(-5,5),l:q.in(6,22),up:q.in(1.5,9),life:q.in(6,15),w:q.in(1.4,3.6)})),
    rays:Array.from({length:12},(_,i)=>({a:PI+(i+q.in(.1,.9))/12*PI,l:q.in(42,84),w:q.in(5,9)})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.1,h=g-BLOW,s=h-1,slow=(a,k)=>(1-exp(-a*k))/k,end=1-smooth(66,82,g),q=dice(seed,8000+t);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(f,x,y,X,Y,k,ink,fat=1)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y)))),up=abs(X-x)>abs(Y-y);for(let i=0;i<=L;i++){const u=i/L,c=ink(u),q=k*(1-u*.6),w=round(fat*(1-u*.7));for(let d=0;d<max(1,w);d++)put(f,mix(x,X,u)+(up?0:d),mix(y,Y,u)+(up?d:0),c,q);}};
  // fills a shape row by row; `pick` gives the colour of a cell, or 0
  const poly=(f,P,pick,k=1)=>{
    let a=1e9,b=-1e9;for(const p of P){a=min(a,p[1]);b=max(b,p[1]);}
    for(let y=max(1,ceil(a-.5));y<=min(H-2,floor(b-.5));y++){
      const X=[];for(let i=0,j=P.length-1;i<P.length;j=i++){const p=P[i],q=P[j];if(p[1]>y+.5!==q[1]>y+.5)X.push(p[0]+(y+.5-p[1])*(q[0]-p[0])/(q[1]-p[1]));}
      X.sort((p,q)=>p-q);for(let i=0;i+1<X.length;i+=2)for(let x=max(1,ceil(X[i]-.5));x<=min(W-2,ceil(X[i+1]-.5)-1);x++){const c=pick(x,y);if(c)put(f,x,y,c,k);}
    }
  };
  // a cloud: puffs [x,y,radius,how far gone,two numbers for its grain,tag] add up, so that it is thick where many meet and thins at the rim
  const smoke=(L,ink)=>{
    let a=W,b=0,c=H,d=0;for(const p of L)if(p[2]>=.8&&p[3]<1){a=min(a,p[0]-p[2]);b=max(b,p[0]+p[2]);c=min(c,p[1]-p[2]);d=max(d,p[1]+p[2]);}
    a=max(1,floor(a)-2);b=min(W-2,ceil(b)+2);c=max(1,floor(c)-2);d=min(H-2,ceil(d)+2);if(b<=a||d<=c)return;
    const w=b-a+1,Z=new Float32Array(w*(d-c+1)),D=new Float32Array(Z.length),Q=new Uint8Array(Z.length);
    for(const [x,y,r,thin,u,v,tag] of L){
      if(r<.8||thin>=1)continue;
      const s=max(.9,20/r);
      for(let j=max(c+1,floor(y-r));j<=min(d-1,y+r);j++)for(let i=max(a+1,floor(x-r));i<=min(b-1,x+r);i++){
        const X=i+.5-x,Y=j+.5-y,q=(X*X+Y*Y)/r/r;if(q>=1)continue;
        const g=grain(X*s+u,Y*s+v),m=(1-q)*(.35+1.2*g)-thin*1.05;if(m<=0)continue;
        const o=(j-c)*w+i-a,z=(1-q)*r*(.55+.7*g);D[o]+=m;if(z>Z[o]){Z[o]=z;Q[o]=tag;}
      }
    }
    for(let j=c+1;j<d;j++)for(let i=a+1;i<b;i++){
      const o=(j-c)*w+i-a,m=D[o];if(m<.09)continue;
      const p=Z[o+1]-Z[o-1],q=Z[o+w]-Z[o-w];ink(i,j,(.45*p+.72*q+1.9)/sqrt(p*p+q*q+12),m<.2?.2:m<.36?.4:m<.6?.62:.82,Q[o]);
    }
  };
  // a broken lump of stone turned by `a`: every side of it takes the light its own way
  const rock=(f,x,y,r,a,s,T,k=1)=>{
    if(r<1.7){put(f,x,y,T[2],k);put(f,x+1,y,T[1],k);if(r>1.1)put(f,x,y-1,T[3],k);return;}
    const n=5+s%3,C=[],R=ceil(r);for(let i=0;i<n;i++){const b=a+(i+.3*sin(s*7.3+i*2.1))/n*TAU,l=r*(.84+.2*sin(s*3.1+i*4.7));C.push([cos(b)*l,sin(b)*l]);}
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      let m=1e9,l=0;for(let e=0;e<n;e++){const p=C[e],q=C[(e+1)%n],X=q[0]-p[0],Y=q[1]-p[1],L=hypot(X,Y),d=(X*(j-p[1])-Y*(i-p[0]))/L;if(d<m){m=d;l=(-Y*.5+X*.86)/-L;}}
      if(m<0)continue;put(f,x+i,y+j,T[m>r*.42?2:m<1&&l<-.2?0:l>.35?3:l>-.35?2:1],k);
    }
  };
  // thrown up at `vy` from `h` above the floor: how far along it is after `g` frames and how high; it bounces with what is left
  const toss=(vx,vy,h,G,b,g)=>{
    let x=0;for(let i=0;i<4;i++){const v=sqrt(vy*vy+2*G*h),T=(vy+v)/G;if(g<T)return [x+vx*g,h+vy*g-G*g*g/2,i];x+=vx*T;g-=T;vy=v*b;h=0;vx*=.55;if(vy<.35)break;}
    return [x,0,9];
  };
  // a wave that runs over the floor: a ring, and what it throws up standing on it. Its far side goes behind
  const wall=(x,y,r,flat,high,ink)=>{
    const N=ceil((r+high*.5)*6.6);for(let i=0;i<N;i++){const a=i/N*TAU,c=cos(a),s=sin(a),h=max(1,high*(.35+.8*grain(a*41+90,t*5))*(.62+.38*abs(c))),f=s<0?back:front;for(let j=0;j<h;j++){const p=ink(j/h,a);if(p)put(f,x+c*(r+j*.45),y+s*r*flat-j,p[0],p[1]);}}
  };
  // the crack opens at `run` cells a frame, is hot at first and cools to a dark seam with a lit lip
  const seam=(f,c,x,y,flat,run,h,cool,hot,dark,lip,fade=1)=>{
    for(const [a,b,X,Y,d0,d1,w] of c.L){
      const n=max(1,ceil(max(abs(X-a),abs(Y-b)*flat)));
      for(let i=0;i<=n;i++){const d=mix(d0,d1,i/n);if(d>h*run)break;const e=clamp(1.15-(h-d/run)/cool-d/c.long*.4-(1-w)*.2),px=x+mix(a,X,i/n),py=y+mix(b,Y,i/n)*flat,fat=w*2.8*(1-d/c.long*.7);
        for(let k=0;k<max(1,fat);k++)put(f,px,py+k,e>.1?hot[clamp(round(e*hot.length-.6-k*.8),1,hot.length-1)]:dark,fade);put(f,px,py-1,lip,fade*.7);if(e>.3&&(i&7)===0)shine(px,py,18,.32*e*fade);}
    }
  };
  // a turning star of light: four long rays that taper, four short ones
  const glint=(f,x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(f,x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
  };
  const dab=(f,x,y,r,k,c=6)=>{put(f,x,y,GOLD[c],k);if(r>0)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])put(f,x+i,y+j,GOLD[c-1],k*.9);if(r>1)for(const [i,j] of [[2,0],[-2,0],[0,2],[0,-2]])put(f,x+i,y+j,GOLD[c-2],k*.8);};

  // ---- the floor: a dent that glows, cracks, dust
  if(s>-.35){
    const heat=clamp(1-s/44);
    for(let j=-11;j<=13;j++)for(let i=-46;i<=46;i++){const d=(i/44)**2+(j/11.5)**2,w=grain(i*2.5+30,j*4);if(d+w*.45>1.06)continue;const e=heat**1.3*(1.12-d)-w*.42;put(back,TX+i,OY+2+j,e>.06?GOLD[clamp(round(e*7.4),1,6)]:STONE[d<.5?0:j<0?1:2],end*(d>.72?.7:.9));}
    for(const c of P.cracks)seam(back,c,TX,OY+3,.36,26,s+.6,46,GOLD.slice(0,7),STONE[0],STONE[4],end);
    shine(TX,OY,74,.52*heat,1.5);
  }
  const low=[],add=(x,y,r,thin,p,b)=>{if(thin<1)low.push([x,y,r,thin,p.u+b*.4,p.v2,0]);};
  if(s>0)for(const p of P.dust){const b=s-p.at,u=b/p.life;if(b>0&&u<1)add(TX+p.s*(12+p.v*slow(b,.1)),OY+1-p.up*b-p.r*.3,p.r*(.45+.8*sqrt(u)),u*1.12-.06,p,b);}
  if(h>0)for(const p of P.push){const b=h-p.at,u=b/p.life;if(b>0&&u<1)add(OX+26+p.vx*slow(b,.13),OY-3-p.up*b,p.r*(.45+.75*sqrt(u)),u*1.14-.08,p,b);}
  if(low.length)smoke(low,(x,y,l,m)=>{if(y>OY+9)return;const e=s>0&&s<16?clamp(1.1-hypot(x-TX,(y-OY)*1.5)/104)*(1-s/16)-abs(l-.55)*.4:0;put(back,x,y,e>.24?GOLD[e>.56?5:e>.38?4:3]:DUST[l>.74?3:l>.44?2:l>.14?1:0],m);});

  // ---- the mark: two rings of dashes close on it, turning against each other, under a thin beam
  if(h<1){
    const u=smooth(0,12.6,g),k=smooth(0,2.4,g),R=mix(52,18,u),spot=(a,r,c,m)=>{const z=sin(a);put(z<0?back:front,TX+cos(a)*r,OY+1+z*r*.36,GOLD[clamp(round(c),1,7)],m);};
    for(let i=0;i<1100;i++){const a=i/1100*TAU,z=sin(a)>0?1:0;if(((a+g*.09)/TAU*8%1+1)%1<.72){spot(a,R,5.4+z,k);spot(a,R-1.2,3.4+z,k*.8);}if(((a-g*.13)/TAU*24%1+1)%1<.5)spot(a,R*.66+3,4+z,k*.85);}
    for(let i=0;i<8;i++){const a=i/8*TAU-g*.09,l=i&1?5:10;for(let d=0;d<l;d+=.7)spot(a,R+4+d*(1+.4*(1-u)),6-d/l*3,k);}
    const L=(10+15*u)*k;for(const [i,j,l] of [[1,0,1.5],[-1,0,1.5],[0,-1,1.15],[0,1,.45]])for(let d=0;d<=L*l;d+=.6){const v=d/L/l,w=1.7*(1-v);for(let e=-w;e<=w;e+=.8)put(front,TX+i*d+j*e,OY-1+j*d+i*e,GOLD[v<.3?7:v<.65?6:4]);}
    for(let y=TOP;y<OY-3;y++){const v=(y-TOP)/(OY-TOP);if(grain(y*1.4-g*13,5)>.3+.5*u)continue;put(back,TX,y,GOLD[5],(.25+.55*u)*smooth(0,.2,v));if(u>.5)put(back,TX+(floor(y*.2+g*3)&1?1:-1),y,GOLD[4],.4*u);}
    shine(TX,OY-3,34+34*u,.2*k+.14*u,1.6);
  }

  // ---- light leaves the hands and gathers overhead
  if(h<0){
    const k=smooth(0,3,g)*(1-smooth(10,14,g)*.4);for(const x of [OX-15,OX+16]){dab(front,x,OY-90,2,k,7);shine(x,OY-90,22,.42*k);}
    for(const p of P.gather){const b=g-p.at,u=b/p.life;if(u<=0||u>=1)continue;const at=v=>{const e=v*v*(3-2*v),w=sin(PI*e);return [mix(p.x,TX+p.ex,e)+p.side*w*.4,mix(p.y,HANG+p.ey,e)+p.bow*w*.62];},[x,y]=at(u),[X,Y]=at(max(0,u-.13));trail(front,x,y,X,Y,min(1,u*6),v=>GOLD[clamp(round(6.6-v*3),3,7)],p.r);}
    for(const p of P.fall){const b=g-p.at,u=b/p.life;if(u<=0||u>=1)continue;const e=u*u,x=TX+p.x*(1-e),y=max(TOP+2,HANG-26+p.y*(1-e));trail(front,x,y,TX+p.x*(1-e)*1.18,max(TOP,HANG-26+p.y*(1-e)*1.18),min(1,u*4),v=>GOLD[clamp(round(6-v*3),3,7)],p.r);}
  }
  // the hammer: `y` is its lower face. The head is a solid block with bevelled edges and grooves round it, on a shaft that thins into the sky
  const hammer=(y,w,high,L,k,haze)=>{
    for(let Y=max(TOP,floor(y-high-L));Y<=y;Y++){const n=y-Y,head=n<=high,v=(n-high)/L,e=head?w*(n<2.5||n>high-2.5?.9:n>high*.42&&n<high*.58?.93:1):w*.3*(n<high+5?1.5:1)*(1-v*.4);
      for(let X=floor(TX-w-1);X<=TX+w;X++){const d=(X+.5-TX)/e;if(abs(d)>1)continue;const z=grain(X*2.6+40,Y*2.2-g*6),edge=(1-abs(d))*e;if(z*1.5>k*1.6+(1-abs(d))*.5||!head&&z<v*1.15-.1)continue;
        let c=d<-.72?5:d<-.28?7:d<.2?6:d<.6?5:4;c+=(z-.5)*1.2;if(edge<1.2)c=head?(d<0?2.4:1.6):3;else if(head){if(n<1.2)c=2;else if(n<3.4)c=7;else if(n>high-1.4)c=2.6;else if(n>high-3.4)c=6.6;else if(edge<2.6)c=d<0?5:3;if(abs(n-high*.2)<.9||abs(n-high*.8)<.9)c=d<.3?4:2.8;if(abs(n-high*.5)<high*.09&&abs(d)<.8)c=abs(((X-TX)%9+9)%9-4)<1.6?3:c;}else c-=v*2.4*haze;
        put(front,X,Y,GOLD[clamp(round(c),1,7)]);}}
  };
  if(g>3&&h<2){
    const form=smooth(3,11,g),lift=6*smooth(10.6,13,g),y=h<-1?HANG-lift:h<0?mix(HANG-lift,HEAD-6,.42):h<1?OY-52:OY+1,L=h<-1?54:h<0?80:h<1?96:120;
    hammer(y,h<0?20*(.75+.25*form):h<1?22:27,h<0?34:h<1?31:20,L*form,h<0?form:1,1);
    if(h>-1.2){for(let i=0;i<11;i++){const x=TX+(i-5)*4.4+q.in(-1,1),l=q.in(50,130)*(h<1?1:.8),y1=y-L*.7;for(let d=0;d<l;d++){const v=d/l;if(grain(d*2.4,i*30+t*9)<v*1.05)continue;put(front,x,max(TOP,y1-d),GOLD[v<.25?6:v<.6?5:4],1-v*.6);}}}
    else for(let i=0;i<6;i++){const a=q()*TAU;dab(front,TX+cos(a)*q.in(14,26),HANG-36+sin(a)*q.in(30,48),1,form,6);}
    shine(TX,max(TOP+26,y-26),h<0?52+22*form:96,(h<0?.2+.16*form:.42));
  }

  // ---- the blow: on the head first, then on the floor. A flat ring of air jumps out from under the hammer
  if(h>0&&h<6){
    const u=h/6,r=26+62*(1-(1-u)**2.2);for(let i=0;i<r*7;i++){const a=i/(r*7)*TAU,z=grain(a*30+5,h*2);if(z<u*1.15-.1)continue;for(let d=0;d<(6*(1-u)+1)*(.4+z);d++)put(sin(a)<0?back:front,TX+cos(a)*(r-d*1.6),HEAD+9+u*5+sin(a)*(r-d*1.6)*.17,GOLD[clamp(round(7-u*2.6-d*.7),3,7)],1-u*.45);}
    for(let i=0;i<14;i++){const e=i&1?1:-1,x=TX+e*(20+q.in(10,64)*min(1,h/2.5)),y=HEAD+8+q.in(-26,12)*min(1,h/2);trail(front,x,y,x-e*q.in(6,18),y+q.in(-3,3),1-u*.6,v=>GOLD[clamp(round(7-v*3),3,7)],2);}
  }
  if(s>0){
    const f=t-16;
    if(f<5){const k=[1,1.2,1,.7,.4][f];
      // crushed flat: a low heap of light, and blunt rays under a broken dome
      const R=[58,66,60,44,26][f],T=[11,13,8,5,3][f];for(let j=-T;j<=6;j++)for(let i=-R;i<=R;i++){const d=(i/R)**2+(j<0?(j/T)**2:(j/7)**2)+(grain(i*2.4+t*20,j*4)-.5)*.34;if(d<1)put(front,TX+i,OY+j,GOLD[d<.34?7:d<.6?6:d<.82?5:3]);}
      if(f<3)for(const p of P.rays){const l=p.l*k,X=cos(p.a),Y=sin(p.a)*.8,w=p.w*(1-f*.3);for(const [g2,e,c] of [[1.2,1,3],[-1,.84,5],[-3,.66,6]]){const z=w+g2;if(z>.7)poly(f?front:back,[[TX+X*l*e-Y*z*.3,OY+Y*l*e+X*z*.3],[TX+X*l*.2-Y*z,OY+Y*l*.2+X*z],[TX+X*l*.2+Y*z,OY+Y*l*.2-X*z],[TX+X*l*e+Y*z*.3,OY+Y*l*e-X*z*.3]],(x,y)=>y<=OY+3?GOLD[c]:0);}}}
    for(const [at,far,hi,k0] of [[0,150,17,1],[3.4,104,9,.8]]){const u=(s-at)/13;if(u>0&&u<1){const r=14+far*(1-(1-u)**2.3);wall(TX,OY+2,r,.34,hi*(1-u)**1.3+2,(v,a)=>{const z=grain(a*44+at*9,s*2+v*16);if(u>.25&&z<(u-.25)*1.4||v>.4&&z<v-.3)return 0;return [GOLD[clamp(round(6.8-v*3.2-u*2.6+(z-.5)*1.4),3,7)],k0*(1-u*.55)];});}}
    if(s<9){const u=s/9,r=18+88*(1-(1-u)**2.4);for(let i=0;i<r*6;i++){const a=PI+i/(r*6)*PI,z=grain(a*32+7,3+u*4);if(z<u*1.2-.15)continue;for(let d=0;d<4*(1-u)*(.5+z);d++)put(cos(a*2)>.3?back:front,TX+cos(a)*(r-d),OY+sin(a)*(r-d),GOLD[clamp(round(6.6-u*2.4-d*.8),3,7)],1-u*.5);}}
    // the block goes to pieces upwards
    for(const p of P.burst){const u=s/p.life;if(u>=1)continue;const x=TX+p.x+p.vx*slow(s,.12),y=OY-p.y-p.up*slow(s,.1),l=p.l*(1-u*.6),w=p.w*(1-u);for(let d=0;d<l;d++)for(let e=-w/2;e<=w/2;e++)put(front,x+e,max(TOP,y-d),GOLD[clamp(round(7-u*3-d/l*1.6-(e>0?.8:0)),3,7)],1-u*.4);}
    // curtains of light out of the cracks: they shoot up, narrow and go out from below
    for(const p of P.curtain){const b=s-p.at,u=b/p.life;if(b<=0||u>=1)continue;const hh=p.h*(1-(1-min(1,b/4.5))**2.4),w=p.w*(1-u)**.7,gap=smooth(.4,1,u);for(let d=0;d<hh;d++){const v=d/hh,z=grain(d*1.3-b*7+p.k*40,p.k);if(v<gap*.9||z<v*.72-.05+u*.3)continue;const e=w*(1-v*.45);for(let i=-e;i<=e;i++)put(p.y<4?back:front,TX+p.x+i,OY+p.y*.6-d,GOLD[clamp(round(6.9-v*2.2-u*1.6-abs(i)/max(1,e)*1.6),3,7)],(1-v*.55)*(1-u*.35));}shine(TX+p.x,OY-hh*.35,26+hh*.3,.3*(1-u),.8);}
    // the thread that stays between sky and floor
    const a=s/26;if(a<1&&s>1){const w=5.4*(1-a)**2+.8;for(let y=TOP;y<OY-3;y++){const v=(y-TOP)/(OY-TOP),z=grain(y*1.1+s*2,11);if(z<a*1.15-.2)continue;const e=w*(.6+.5*z);for(let i=-e;i<=e;i++)put(front,TX+i,y,GOLD[clamp(round((abs(i)<e*.45?7:abs(i)<e*.8?5.4:4)-(1-v)*1.6-a*1.8),3,7)],.94*smooth(0,.14,v));}for(let i=0;i<14;i++)shine(TX,mix(TOP+20,OY-20,i/13),28,.32*(1-a));}
    // stone falls
    for(const p of P.sparks){if(s>=p.life)continue;const u=s/p.life,at=e=>{const [x,y]=toss(p.vx,p.vy,2,.6,.45,e);return [TX+p.x+x,OY-1-y];},[x,y]=at(s),[X,Y]=at(max(0,s-1.2));trail(front,x,y,X,Y,1,v=>GOLD[clamp(round(7-u*3.4-v*2.4),2,7)],u<.35?2:1);}
    if(s>1.6){for(const p of P.grit){if(s>=p.life)continue;const [x,y]=toss(p.vx,p.vy,0,.84,.3,s),k=min(1,(p.life-s)/9);put(front,TX+p.x+x,OY-1-y,STONE[p.c],k);if(p.c>2)put(front,TX+p.x+x+1,OY-1-y,STONE[p.c-1],k);}
      for(const p of P.chips){if(s>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,2,.88,.3,s),k=min(1,(p.life-s)/9);rock(front,TX+p.x+x,OY-y-p.r*.6,p.r,p.ph+p.turn*(b>2?18:s),p.s,s<5?[GOLD[2],GOLD[3],GOLD[4],GOLD[5]]:STONE.slice(1),k);}}
    // and light climbs
    for(const p of P.motes){const b=s-p.at,u=b/p.life;if(b<=0||u>=1)continue;const x=TX+p.x+sin(b*p.rate+p.ph)*p.sway,y=OY+p.y*.5-p.v*slow(b,p.drag),k=min(1,b/3)*(1-smooth(.7,1,u)),tw=sin(b*.5+p.ph)>.86;dab(front,x,y,p.r+(tw?1:0),k,tw?7:u<.5?6:5);if(p.r>1)shine(x,y,13,.26*k);}
    shine(TX,OY-34,s<1?150:140,(s<1?.5:.42*exp(-s/8)));if(s<5)glint(front,TX,OY-6,46*(1-s/5),0,GOLD[7],GOLD[5]);
  }
  for(let y=1,o=W;y<H-1;y++)for(let x=0;x<W;x++,o++){let v=glow[o];if(v<=.01)continue;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=1){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
