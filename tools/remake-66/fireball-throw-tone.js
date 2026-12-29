// moves/fireball-throw: the confirmed drawing (../remake-61/fireball-throw.js) in the tones of style A. That one stays as it is.
// It is the same drawing, not a new one. Every lump, tongue, drop, spark, chip and puff is planned, moved, torn and laid down by the same
// lines, in the same order and with the same opacity, and the light is the same: in every frame each cell has the opacity and the light
// that it has there. Only the sums that choose a colour are different.
// What they follow is the fire of the design system (fire.contact, fire.flight, fire.cool):
// the steps from crimson over orange and gold to cream; white only where it was struck, for a moment, and the heat goes down from there;
// a lump shows its planes and its folds, taken from the same relief without its finest grain, so that it is seen which one lies in front;
// a yellow that lies under strong light is taken one step deeper, because the light is added to it and would turn it into lemon;
// the tail of a spark that crosses the fire is never much cooler than the fire. No outline is drawn and nothing is made even.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=712,H=488,LAST=205,OX=128,OY=396,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,asin,PI}=Math,TAU=PI*2;
const FIRE=ramp('#691831 #9f1f20 #dd3516 #ff6015 #ff8c19 #ffc440 #ffeb80 #fffacc #ffffff');
const SMOKE=ramp('#302c45 #413c56 #554f6a #6e6681 #8b8198 #aaa1b3');
const CHAR=ramp('#1c1628 #302838 #4b4155 #6e6276');
const DUST=ramp('#554f6a #6e6681 #8b8198 #aaa1b3');
const LAMP=[255,122,4];
// frames: the hand opens, the throw, the strike; the hand, the ball as it leaves it, the middle of the splash
const OPEN=2.4,THROW=28.5,HIT=42.3,HX=OX+30,HY=OY-44,VX=22.67,SX=OX+56,BX=OX+372,BY=OY-46,TX=OX+380;

const plan=keep(seed=>{
  const q=dice(seed,617),puff=o=>({u:q()*256,v2:q()*256,...o});
  return {
    draw:Array.from({length:44},(_,i)=>({at:i/44*21+q.in(-1,1),life:q.in(5,10),a:q.in(2.5,6.1),d:q.in(34,92),spin:q.in(.8,2.3)*(q()<.2?-1:1),w:q.in(1.6,4.4),flat:q.in(.72,1)})),
    hoops:[[1,.94,0],[9,.36,.5],[17,.42,-.62]].map(([at,flat,tilt])=>({at,flat,tilt,k:q()*99})),
    shed:Array.from({length:46},(_,i)=>{const b=(i+q.in(0,.9))/46*13.6;return puff({b,v:VX*q.in(.18,.55),vy:q.in(-1.1,1.1),y:q.in(-8,8),r:q.in(6,12.5),life:q.in(8,17),heat:q.in(.8,1.1)});}),
    haze:Array.from({length:44},(_,i)=>{const b=(i+q.in(0,.9))/44*13;return puff({b,v:q.in(1,6),y:q.in(-8,8),up:q.in(.25,.95),r:q.in(9,19),life:q.in(18,34),at:q.in(5,9)});}),
    push:Array.from({length:24},()=>puff({vx:q.in(-3.5,9),r:q.in(6,12),life:q.in(13,25),at:q.in(0,1.6),up:q.in(.05,.4)})),
    fire:Array.from({length:52},(_,i)=>{const a=q.in(-1.75,1.75),v=q.in(2.5,15)*(i<34?1:1.35);return puff({vx:cos(a)*v*.85+1.6,vy:sin(a)*v*.95-1.8,r:i<34?q.in(14,25):q.in(8,14),life:q.in(13,31),at:q.in(0,2),heat:q.in(.86,1.18),spin:q.in(-.6,.6)});}),
    floor:Array.from({length:22},(_,i)=>puff({s:i%3?1:-1,v:q.in(3,13),r:q.in(8,15),life:q.in(12,25),at:q.in(1,4),heat:q.in(.7,1)})),
    drops:Array.from({length:24},(_,i)=>{const a=q.in(-1.15,1.25),v=q.in(8,20);return {vx:cos(a)*v*(i%6?1:-.8),vy:sin(a)*v+4,r:q.in(1.8,4.2),at:q.in(0,1.4),h:6+22*q()**1.7,w:q.in(2.8,6.4),life:q.in(34,108),ph:q()*9};}),
    sparks:Array.from({length:64},()=>{const a=q.in(-2.2,2.2),v=q.in(8,29);return {vx:cos(a)*v,vy:sin(a)*v+4,life:q.in(6,22),at:q.in(0,1.6)};}),
    chips:Array.from({length:22},()=>({vx:q.in(-5,12),vy:q.in(5,16),x:q.in(-14,14),r:q.in(1.6,5),turn:q.in(-.5,.5),ph:q()*TAU,s:floor(q()*99),life:q.in(56,104)})),
    cling:Array.from({length:17},(_,i)=>({x:q.in(-31,31),y:i<6?q.in(0,10):q.in(26,104),h:q.in(16,40),w:q.in(4,7.6),ph:q()*9,at:q.in(1,5),life:q.in(26,60)})),
    smoke:Array.from({length:40},(_,i)=>{const e=i/40;return puff({at:6+e*78+q.in(-2,2),x:q.in(-24,28),y:q.in(26,104),r:q.in(11,23)*(1.1-e*.5),life:q.in(40,66),up:q.in(1.5,2.9),sway:q.in(-1,1)});}),
    embers:Array.from({length:62},()=>({x:q.in(-46,72),y:q.in(4,96),up:q.in(.7,3),vx:q.in(-.6,1.6),at:q.in(1,58),life:q.in(22,62),ph:q()*9})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.1,c0=g-OPEN,a=g-THROW,h=g-HIT,slow=(a,k)=>(1-exp(-a*k))/k;
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  // What is new. `lamp` is how bright the light of the drawing is at a cell: it is added to the colour, so that a yellow under a strong
  // light would come out as lemon. There a colour of the ramp is taken one step deeper and the light brings it back. `T` remembers how
  // hot a cell of the front is, so that the cool tail of a spark does not scratch the fire that it crosses.
  let lamp=()=>0;const T=new Float32Array(W*H),at=(x,y)=>x>=0&&x<W&&y>=0&&y<H?floor(y)*W+floor(x):0;
  const lit=(x,y,r,power,wide=1)=>{lamp=(i,j)=>{const q=hypot((i-x)/wide,j-y)/r;return q<1?power*(1-q)**1.7:0;};};
  const tone=(x,y,e,lo=0)=>{T[at(x,y)]=e;return FIRE[clamp(round(e>7.45?e:e-1.7*lamp(x,y)),lo,8)];};
  const streak=(x,y,e,lo=0)=>tone(x,y,max(e,T[at(x,y)]-1.1),lo);
  const facing=(p,q,flat)=>(.45*p+.72*q+.55*flat)/sqrt(p*p+q*q+flat*flat);
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(f,x,y,X,Y,k,ink,fat=1)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y)))),up=abs(X-x)>abs(Y-y);for(let i=0;i<=L;i++){const u=i/L,e=ink(u),q=k*(1-u*.6),w=round(fat*(1-u*.7));for(let d=0;d<max(1,w);d++){const px=mix(x,X,u)+(up?0:d),py=mix(y,Y,u)+(up?d:0);put(f,px,py,streak(px,py,e,1),q);}}};
  // a box blur of the relief that stays inside the mass: `r` cells to each side
  const calm=(Z,w,r)=>{const h=Z.length/w,A=new Float32Array(Z.length),N=new Float32Array(Z.length),B=new Float32Array(Z.length);
    for(let j=0;j<h;j++){let s=0,n=0;for(let i=-r;i<w;i++){const a=i+r,b=i-r-1;if(a<w&&Z[j*w+a]){s+=Z[j*w+a];n++;}if(b>=0&&Z[j*w+b]){s-=Z[j*w+b];n--;}if(i>=0){A[j*w+i]=s;N[j*w+i]=n;}}}
    for(let i=0;i<w;i++){let s=0,n=0;for(let j=-r;j<h;j++){const a=j+r,b=j-r-1;if(a<h){s+=A[a*w+i];n+=N[a*w+i];}if(b>=0){s-=A[b*w+i];n-=N[b*w+i];}if(j>=0&&Z[j*w+i])B[j*w+i]=s/n;}}
    return B;};
  // many lumps laid into one relief and lit as one mass; each is [x,y,radius,how far it is eaten away,two numbers for its grain,tag]
  const billow=(L,ink,rough=.5,flat=2,bump=.4)=>{
    let a=W,b=0,c=H,d=0;for(const p of L)if(p[2]>=.8&&p[3]<1){a=min(a,p[0]-p[2]);b=max(b,p[0]+p[2]);c=min(c,p[1]-p[2]);d=max(d,p[1]+p[2]);}
    a=max(1,floor(a)-2);b=min(W-2,ceil(b)+2);c=max(1,floor(c)-2);d=min(H-2,ceil(d)+2);if(b<=a||d<=c)return;
    const w=b-a+1,Z=new Float32Array(w*(d-c+1)),Q=new Uint8Array(Z.length);
    for(const [x,y,r,thin,u,v,tag] of L){
      if(r<.8||thin>=1)continue;
      const s=max(1.1,26/r);
      for(let j=max(c+1,floor(y-r));j<=min(d-1,y+r);j++)for(let i=max(a+1,floor(x-r));i<=min(b-1,x+r);i++){
        const X=i+.5-x,Y=j+.5-y,q=X*X+Y*Y;if(q>r*r)continue;
        const g=grain(X*s+u,Y*s+v),e=q/(r*(1-rough+rough*g))**2;if(e>=1||thin>0&&grain(X*s*.7+v,Y*s*.7+u)+(1-e)*.25<thin*1.25)continue;
        const z=sqrt(1-e)*r+r*bump*g,o=(j-c)*w+i-a;if(z>Z[o]){Z[o]=z;Q[o]=tag;}
      }
    }
    // the planes: the same relief without its finest grain, and where it lies lower than what is round it, in the folds
    const S=calm(Z,w,2),D=calm(Z,w,8);
    for(let j=c+1;j<d;j++)for(let i=a+1;i<b;i++){
      const o=(j-c)*w+i-a;if(!Z[o])continue;
      const p=clamp(Z[o+1]-Z[o-1],-5,5),q=clamp(Z[o+w]-Z[o-w],-5,5),m=v=>v||S[o],P=clamp(m(S[o+1])-m(S[o-1]),-5,5)*1.5,R=clamp(m(S[o+w])-m(S[o-w]),-5,5)*1.5;
      ink(i,j,(.45*p+.72*q+.55*flat)/sqrt(p*p+q*q+flat*flat),Q[o],P,R,clamp((D[o]-S[o])/7,-1,1));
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

  // a tongue of flame: it stands on a narrow foot, swells, and its tip is torn; the rim is the coolest
  const tongue=(f,x,y,h,w,ph,k=1)=>{for(let j=0;j<h;j++){const v=j/h,e=w*(v<.22?.45+.55*sqrt(v/.22):((1-v)/.78)**.85),c=x+sin(v*3.6-ph)*w*.75*v;for(let d=-e-.5;d<=e+.5;d+=.8){const m=grain((c+d)*2.6+90,(y-j)*1.7+t*7),o=7.1-(d/max(1,e))**2*2.9-v*3.7+(m-.5)*1.5;if(v>.4&&m<(v-.4)*.7)continue;put(f,c+d,y-j,tone(c+d,y-j,o,1),k);}}};
  // the ball: heat that boils under a rolling skin, with flames behind it for as far as `L`; (ux,uy) is the way they lie
  const ball=(x,y,r,L,ux,uy,lift,flow)=>{
    const R=ceil(L+r)+4;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      const s=i*ux+j*uy,e0=j*ux-i*uy,z=s/L;if(s<-r-2||z>1)continue;
      const e=e0+(s>0?lift*z**1.5*L*ux*-1:0),q=abs(e);let c=-1,k=-1;
      const d=hypot(s,e)/r;
      if(d<1){const D=sqrt(1-d*d),m=grain(asin(clamp(s/r,-1,1))*15-flow*.42+80,asin(clamp(e/r,-1,1))*15+t*2.3),v=grain(asin(clamp(s/r,-1,1))*26-flow*.8,asin(clamp(e/r,-1,1))*26-t*3);c=2.5+D*4.4+(m-.5)*7.4+(v-.5)*3;if(s<-r*.45)c+=.8;if(d>.93)c=min(c,5);
        // the same boiling skin, with a little more heat in the middle and less at the rim
        k=2.3+D*5.1+(m-.5)*7+(v-.5)*2.4-(s>0?s/r*.9:0);if(d>.93)k=min(k,5);}
      if(s>-r*.55){const u=max(0,z),n1=grain(s*1.15-flow+(e>0?70:0),e*.5+t*1.1),w=r*(1.12-u*.62)*(s<0?sqrt(max(0,1-(s/r)**2))*1.16:1)*(.5+.78*n1)*(u<.7?1:(1-u)/.3);
        if(q<w){const n2=grain(s*1.7-flow*1.1+30,e*2.6),f=7.4-q/w*3.6-u*4.6+(n2-.5)*3.6;if(f>.5&&(u<.35||n2>u*.62-.12)){c=max(c,min(f,7));k=max(k,min(7,7.2-(q/w)**1.3*3.6-u**.9*5+(n2-.5)*3.4));}}}
      if(c>=0)put(front,x+i,y+j,tone(x+i,y+j,k,1));
    }
  };

  // ---- the hand: the air catches fire, is drawn in from all sides, and the ball swells with each hoop that closes on it
  if(c0>0&&a<.5){
    const k=clamp(c0/22),pulse=P.hoops.reduce((m,p)=>{const b=c0-p.at-7;return b>0?max(m,exp(-b/2.2)):m;},0),r=(4+10.5*k**.8)*(1+.16*pulse)+sin(t*1.7)*.4,back_=smooth(24.2,28,g),x=HX-back_*3,y=HY-2;
    lit(x,y,50+34*k+18*pulse,.34+.2*k+.12*pulse);
    for(const p of P.draw){const b=c0-p.at,u=b/p.life;if(u<=0||u>=1.2)continue;
      const at=q=>{const A=p.a+p.spin*q*q,D=p.d*(1-q*q)+r*.8;return [x+cos(A)*D,y+sin(A)*D*p.flat];},N=ceil(p.d*.9)+8,tail=.3;
      for(let i=0;i<=N;i++){const v=i/N,q=u-v*tail;if(q<0||q>1)continue;const [X,Y]=at(q),w=p.w*sin(PI*min(1,v*1.3+.12))*(.35+.65*q);if(Y>OY-2)continue;for(let d=-w;d<=w;d+=.8)put(cos(p.a*3)>0?front:back,X+d*.3,Y+d,tone(X+d*.3,Y+d,2.4+q*4.6-abs(d)/max(1,w)*2-v*2.4,1),min(1,q*5));}}
    for(const p of P.hoops){const u=(c0-p.at)/7;if(u<=0||u>=1)continue;const D=r+2+42*(1-u*u),C=cos(p.tilt),S=sin(p.tilt),N=ceil(D*8);
      for(let i=0;i<N;i++){const A=i/N*TAU,m=grain(A*30+p.k+t*3,p.k);if(m<.3-u*.2)continue;const w=1+3.4*u*(m-.2);for(let d=0;d<w;d++){const X=cos(A)*(D+d),Y=sin(A)*(D+d)*p.flat,py=y+X*S+Y*C;if(py<OY-2)put(sin(A)<0?back:front,x+X*C-Y*S,py,tone(x+X*C-Y*S,py,3.2+u*4.2-d*1.4,1),min(1,u*3));}}}
    ball(x,y,r,r*(2.3+.5*sin(t*1.1)),.08,-1,0,t*11);
    shine(x,y,50+34*k+18*pulse,.34+.2*k+.12*pulse);shine(x,OY-3,54,.14*k,1.8);
  }

  // ---- thrown: dust off the back foot, flames that the ball leaves behind, the haze they turn into
  const low=[],add=(x,y,r,thin,p,b,tag)=>{if(thin<1)low.push([x,y,r,thin,p.u+b*.4,p.v2,tag]);};
  if(a>0){
    for(const p of P.push){const b=a-p.at,u=b/p.life;if(b>0&&u<1)add(OX+24+p.vx*slow(b,.13),OY-3-p.up*b,p.r*(.4+.75*sqrt(u)),u*1.14-.08,p,b,1);}
    for(const p of P.haze){const b=a-p.b-p.at,u=b/p.life;if(b<=0||u>=1||p.b>13.2)continue;add(SX+p.b*VX+p.v*slow(b+4,.12),HY-6+p.y-p.up*b,p.r*(.6+.6*sqrt(u)),.24+u*.8,p,b,0);}
  }
  if(h>0){
    for(const p of P.smoke){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;add(TX+p.x+sin(b*.09+p.sway*4)*7*u+b*.42,OY-p.y-p.up*slow(b,.012),p.r*(.45+.85*sqrt(u)),max(0,u*1.2-.2),p,b,h<34?2:0);}
  }
  if(low.length)smoke(low,(x,y,l,m,q)=>{if(y>OY+5)return;
    if(q===1)return put(back,x,y,DUST[l>.72?3:l>.46?2:l>.2?1:0],m);
    const e=q===2?clamp(1.15-hypot((x-TX)*1.1,y-OY+40)/92)*(1-h/34)+(grain(x*2.4,y*2.4)-.5)*.4-abs(l-.4)*.3:0;put(back,x,y,e>.34?FIRE[e>.7?3:e>.5?2:1]:SMOKE[l>.9?5:l>.62?4:l>.3?3:l>.06?2:1],m);});
  if(h>0)lit(BX+8,BY-6,146,h<1?.54:.56*exp(-h/9));else if(a>0)lit(SX+a*VX-8,HY-2-3*sin(PI*a/13.8),86,.56,1.35);
  if(a>0){
    const L=[];for(const p of P.shed){const b=a-p.b,u=b/p.life;if(b<=0||u>=1||p.b>13.6)continue;L.push([SX+p.b*VX-10+p.v*slow(b,.16),min(OY-6,HY-2+p.y*(.5+u)+p.vy*slow(b,.1)-b*b*.05),p.r*(1.05-.35*u),max(0,u*1.25-.3),p.u+b*2,p.v2,round(255*clamp(p.heat-u*.92))]);}
    if(L.length)billow(L,(x,y,l,q,p,r,fold)=>{const e=q/255+(l-.45)*.4;put(front,x,y,tone(x,y,min(7,q/255*6.9+(.6*facing(p,r,3)+.4*l-.45)*3.8-max(0,fold)*1.6)),e<.16?.7:1);},.6,3,.34);
  }
  if(a>0&&h<0){
    const x=SX+a*VX,y=HY-2-3*sin(PI*a/13.8),k=clamp(a/3.4),r=14.5;
    ball(x,y,r,mix(22,74,k),-1,-.02,.16,t*26);
    // the air it parts: a thin bow ahead of it
    for(let i=-16;i<=16;i++){const v=i/16;if(grain(i*5+t*31,8)<.3+.5*abs(v))continue;put(front,x+r+5-v*v*13,y+v*(r+6),FIRE[5],.8*k);}
    if(a<4.5){const u=a/4.5,D=10+24*(1-(1-u)**2);for(let i=0;i<150;i++){const A=i/150*TAU;if(grain(A*26,4)<u*1.15-.15)continue;for(let d=0;d<3.4*(1-u);d++)put(cos(A)<0?back:front,SX+6+u*12+cos(A)*(D*.32-d),HY+sin(A)*(D-d),tone(SX+6+u*12+cos(A)*(D*.32-d),HY+sin(A)*(D-d),7-u*4-d),1-u*.5);}}
    shine(x-8,y,86,.56,1.35);shine(x-20,OY-3,66,.2,1.9);
  }

  // ---- it strikes, and splashes
  if(h>0){
    const f=t-43,heat=clamp(1-h/74),fade=1-smooth(112,146,h);
    for(let j=-7;j<=8;j++)for(let i=-46;i<=64;i++){const d=((i-8)/54)**2+(j/7.6)**2,w=grain(i*2.4+60,j*6+9);if(d+w*.5>1.1)continue;const e=heat**1.4*(1.05-d)-w*.5;put(back,TX+i,OY+1+j,e>.08?FIRE[clamp(round(e*7),1,6)]:CHAR[d<.5?0:1],smooth(0,5,h)*fade*(d>.7?.6:.88));}
    // the crown: the ball is laid open against the front of the target, a ring seen from its side
    if(h<9){const u=h/9,D=20+62*(1-(1-u)**2.3),flat=.34,cx=BX-10-u*14;
      for(let i=0;i<D*9;i++){const A=i/(D*9)*TAU,m=grain(A*34+3,h*2.6),X=cos(A),Y=sin(A),w=(17*(1-u)**1.2+1.5)*(.4+m),z=smooth(.42,.8,grain(A*13+40,A*A*3+7)),F=(3+30*z*min(1,h/3))*(1-u*.55);if(m<u*1.05-.3||BY+Y*D>OY-1)continue;for(let d=-F;d<w;d++){const o=d<0?-d/F:0;if(o>0&&m*.5+z*.6<o*.75)continue;const px=cx+X*(D-d)*flat-d*.5-o*o*F*.45,py=min(OY-1,BY+Y*(D-d));put(X>0?back:front,px,py,tone(px,py,7.6-u*3.6-(max(0,d)/w)**1.4*4.4+(m-.5)*1.5-o*3.4,1));}}}
    // a skirt of flame that runs out over the floor, and lumps of it thrown on past the target and stopped by the air
    const L=[];
    for(const p of P.floor){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const r=p.r*(.6+.5*sqrt(u))*(u>.6?1.5-u*.85:1);L.push([TX-4+p.s*(8+p.v*slow(b,.15)),OY-r*.42,r,max(0,u*1.2-.3),p.u+b*1.4,p.v2,round(255*clamp(p.heat*(1-u*.9)))]);}
    for(const p of P.fire){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const e=slow(b,.21),r=p.r*(.55+.62*(1-(1-min(1,b/5))**2))*(u>.6?1-(u-.6)*1.35:1);L.push([BX+4+p.vx*e+p.spin*b*.3,min(OY-r*.3,BY+p.vy*e-b*b*.062-b*.55),r,max(0,u*1.5-.36),p.u+b*1.2,p.v2+b*.5,round(255*clamp(p.heat*(1.02-u*1.02)))]);}
    // the heat of the splash: white where it was struck, for a moment; from there it goes down the steps to the far side of every lump
    const core=3.1*exp(-h/3.4),reach=34+6*h;
    if(L.length)billow(L,(x,y,l,q,p,r,fold)=>{if(y>OY+5)return;const e=q/255+(l-.45)*.46,far=hypot(x-BX+2,(y-BY)*.9)/reach;
      put(front,x,y,tone(x,y,min(8,q/255*(6.3+.6*exp(-h/3))+(.58*facing(p,r,3)+.42*l-.5)*4.6-max(0,fold)*2.8-min(0,fold)*.5+core*max(-.35,.8-far*1.5)),h<12?1:0),e<.15?.7:1);},.58,3,.36);
    if(h<2.2){const r=h<1?20:15;for(let j=-r*2;j<=r*2;j++)for(let i=-r;i<=r;i++){const d=hypot(i/r,j/r/1.7)+(grain(i*3+f*50,j*3)-.5)*.3;if(d<1&&BY+j<OY)put(front,BX-8+i,BY+j,tone(BX-8+i,BY+j,d<.5?8:d<.66?7.2:d<.84?6:4.6));}}
    // flames that climb the target
    for(const p of P.cling){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const k=min(1,b/4)*(1-u)**.7;tongue(p.x*7%2>0?front:back,TX+p.x+(h<14?3*sin(h*.9)*exp(-h/7)*p.y/60:0),OY-p.y-1,p.h*k*(.7+.6*grain(t*25+p.ph*40,5)),p.w*(.4+.6*k),p.ph+t*.66);}
    // liquid drops: stretched along their flight, and a small fire where each one lands
    for(const p of P.drops){const b=h-p.at;if(b<=0||b>=p.life)continue;const hgt=OY-BY,[x,y,z]=toss(p.vx,p.vy,hgt,.8,0,b),u=b/p.life,X=BX+x,k=1-smooth(.66,1,u);if(X<16||X>W-16)continue;
      if(z<1&&y>1){const [x1,y1]=toss(p.vx,p.vy,hgt,.8,0,max(0,b-1.5)),R=p.r;trail(front,X,OY-y,BX+x1,OY-y1,1,v=>6.2-v*4.8,R*1.3+1);for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++)if(i*i+j*j<=R*R+.6)put(front,X+i,OY-y+j,streak(X+i,OY-y+j,8-hypot(i,j)/R*2.7-(i+j>R*.7?1.4:0)));}
      else{const w=p.w*(.4+.6*k);for(let i=-w*1.5;i<=w*1.5;i++)put(front,X+i,OY-1,tone(X+i,OY-1,2.8+3*k-abs(i)/w*2.4,1),k*2);if(k>.05){tongue(front,X,OY-2,p.h*k*(.7+.6*grain(t*24+p.ph*30,9)),w,p.ph+t*.6,min(1,k*2));if(k>.25)shine(X,OY-6,26,.3*k);}}}
    for(const p of P.sparks){const b=h-p.at;if(b<=0||b>=p.life)continue;const at=s=>[BX+p.vx*s,min(OY-1,BY-p.vy*s+.42*s*s)],[x,y]=at(slow(b,.085)),[X,Y]=at(slow(max(0,b-1.3),.085)),u=b/p.life;trail(front,x,y,X,Y,1,v=>8-u*4.8-v*2.6,u<.35?2:1);}
    if(h>4)for(const p of P.chips){if(h>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,30,.86,.28,h),k=min(1,(p.life-h)/9);rock(front,TX+p.x+x,OY-y-p.r*.6,p.r,p.ph+p.turn*(b>2?22:h),p.s,h<5?FIRE.slice(1):CHAR,k);}
    for(const p of P.embers){const b=h-p.at,u=b/p.life;if(b<=0||u>=1||sin(b*.8+p.ph)<-.4)continue;const x=TX+p.x+p.vx*b+sin(b*.16+p.ph)*6,y=OY-p.y-p.up*slow(b,.016);put(front,x,y,FIRE[u<.35?6:u<.65?4:2]);if(u<.45)put(front,x+1,y,FIRE[u<.25?4:3]);}
    shine(BX+8,BY-6,146,h<1?.54:.56*exp(-h/9));if(heat>0)shine(TX,OY-30,86,.32*heat*(.9+.1*sin(t*2.1)),1.2);
  }
  for(let y=1,o=W;y<H-1;y++)for(let x=0;x<W;x++,o++){let v=glow[o];if(v<=.01)continue;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=1){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
