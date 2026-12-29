// A second drawing of moves/arrow-shot, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a held breath, the string snaps, an arrow with a steel head and red and white feathers crosses
// the floor in seven frames with thin streaks of air, and thuds home with a hot spark; fifty-seven frames, once.
// New: the shaft is pushed from behind, so it leaves the bow bent and swims straight as it flies; air winds round it like
// a screw thread and stays hanging where it went. The string hums on. The arrow does not vanish when it strikes: it stands
// in the target, its head hidden, its tail lashing fast and then slowly to rest, and it sways with what it is stuck in.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
// Outside the fifty-seven frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=600,H=148,LAST=57,OX=76,OY=132,Y0=OY-56,{sin,cos,tan,floor,ceil,round,min,max,abs,sqrt,exp,PI}=Math,TAU=PI*2;
const FEATHER=ramp('#7a1f2c #b8323c #e8e2d6 #ffffff');
const WOOD=ramp('#3a2414 #6e4422 #a8723c #d8a868');
const STEEL=ramp('#2e3648 #5a6680 #9aa6ba #dfe7f2');
const AIR=ramp('#5f6f9a #8c9cc4 #b8c8e8 #e6eefc');
const SPARK=ramp('#4a1712 #c9281f #f2561d #ff8a2a #ffe26b #fff3a6 #ffffff');
const LAMP=[255,126,4];
// frames: the string is let go, the arrow strikes. The arrow is 72 cells long
const LOOSE=16.8,HIT=24,LONG=72,SPEED=300/7.2,BOW=OX+37,FACE=OX+342;
const tip=g=>OX+60+(min(g,HIT)-LOOSE)*SPEED;
// how far the target leans at the height of the blow, in whole cells of the old drawing: it hangs on the same spring
const lean=n=>{let a=0,v=2.2;for(let i=24;i<=n;i++){v+=(-60*a-3.4*v)/30;a=clamp(a+v/30,-.4,.42);}return n<24?0:2*round(28*tan(a)*.8);};

const plan=keep(seed=>{
  const q=dice(seed,601);
  return {
    peel:Array.from({length:22},(_,i)=>({at:LOOSE+q.in(.3,7),s:i&1?1:-1,from:q()<.6?q.in(4,12):q.in(52,70),y:q.in(4,9),v:q.in(4,13),long:q.in(16,44),life:q.in(3.5,8),drift:q.in(.2,.7)})),
    sparks:Array.from({length:22},(_,i)=>{const b=i<13,a=b?PI+q.in(-1.05,1.05):q.in(-.6,.5),v=q.in(6,b?17:24);return {vx:cos(a)*v,vy:-sin(a)*v+1.6,life:q.in(5,12),at:q.in(0,.7)};}),
    chips:Array.from({length:13},()=>{const a=PI+q.in(-1.1,.7),v=q.in(2.6,8.5);return {vx:cos(a)*v,vy:q.in(1,7),life:q.in(15,27),c:floor(q.in(1,4)),turn:q.in(.3,.9),l:q.in(2,5)};}),
    puffs:Array.from({length:13},()=>{const a=PI+q.in(-1.25,1.25),v=q.in(.8,4.4);return {vx:cos(a)*v,vy:sin(a)*v,r:q.in(7,12),life:q.in(9,19),u:q()*256,v2:q()*256};}),
  };
});

export function halves(n,seed=1){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.02,slow=(a,k)=>(1-exp(-a*k))/k;
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(f,x,y,X,Y,k,ink,fat=1)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y)))),up=abs(X-x)>abs(Y-y);for(let i=0;i<=L;i++){const u=i/L,c=ink(u),q=k*(1-u*.6),w=round(fat*(1-u*.7));for(let d=0;d<max(1,w);d++)put(f,mix(x,X,u)+(up?0:d),mix(y,Y,u)+(up?d:0),c,q);}};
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
  // a turning star of light: four long rays that taper, four short ones
  const glint=(f,x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(f,x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
  };
  // thrown up at `vy` from `h` above the floor: how far along it is after `g` frames and how high; it bounces with what is left
  const toss=(vx,vy,h,G,b,g)=>{
    let x=0;for(let i=0;i<4;i++){const v=sqrt(vy*vy+2*G*h),T=(vy+v)/G;if(g<T)return [x+vx*g,h+vy*g-G*g*g/2,i];x+=vx*T;g-=T;vy=v*b;h=0;vx*=.55;if(vy<.35)break;}
    return [x,0,9];
  };

  // the arrow, from its tip backwards: `way(s)` says how far the shaft is out of line, `gone` how much of it is eaten away
  const arrow=(f,x,y,way,flap,gone)=>{
    for(let i=0;i<=LONG;i+=.5){
      const X=x-i,c=y+way(i),cell=(d,p)=>{if(gone<=0||grain(i*3+d*7,d*11+40)>gone)put(f,X,c+d,p);};
      if(i<17){const h=i<13?i*.46:(17-i)*.95+1.4;for(let d=-h;d<=h;d+=.5){if(i>13&&abs(d)<1.6)continue;cell(d,STEEL[d<-h+1.1?3:abs(d)<.6?3:d<0?2:d>h-1?0:1]);}}
      if(i>10&&i<LONG-1){cell(-1,WOOD[3]);cell(0,WOOD[2]);cell(1,WOOD[1]);if(i<16)for(let d=-1;d<=1;d++)cell(d,FEATHER[i%3<1?0:1]);}
      if(i>52&&i<70){const u=(i-52)/18,h=min(1,u*3.2)*(6.4-1.4*u)+(u>.72?(u-.72)*3:0),b=sin(i*.5+flap)*.9*u;for(let d=1.5;d<=h;d+=.5){if((i+d*1.6)%6<.6&&d>2.4)continue;cell(-d+b,FEATHER[d>h-1.1?3:2]);cell(d+b,FEATHER[d>h-1.1?0:1]);}}
      if(i>=LONG-2)for(let d=-1.5;d<=1.5;d+=.5)cell(d,WOOD[0]);
    }
  };

  // ---- a held breath: light creeps along the edge of the head and gathers on its tip
  if(t>=6&&t<17){const k=smooth(6,16,t),x=OX+62,y=Y0;for(let i=0;i<9*k;i++)put(front,x-8+i,y-(8-i)*.42-1,STEEL[3],k);glint(front,x-1,y,3+9*smooth(11,16,t),.1*t,AIR[3],AIR[2],k);}

  const a=g-LOOSE;
  if(a>0){
    // the string hums, wide at first; a ring of air is slapped off the bow
    if(a<16){const w=8.5*exp(-a/4.2);for(let q=0;q<2;q++)for(let i=-33;i<=33;i++){const v=1-(i/34)**2,x=BOW+(q?-1:1)*w*v*cos(a*1.25+q*.9);if(w>.7)put(front,x,Y0+i,AIR[q?1:3],(q?.45:.8)*min(1,w/2));}}
    if(a<6){const u=a/6,r=9+26*(1-(1-u)**2);for(let i=0;i<150;i++){const b=i/150*TAU,s=sin(b),c=cos(b);if(grain(b*30,u*9)<u*.8)continue;for(let d=0;d<2.4*(1-u);d++)put(c<0?back:front,BOW+12+u*22+c*(r*.24-d),Y0+s*(r-d),AIR[u<.4?3:2],1-u*.7);}}
    // where it went: a line of still air that breaks up, with a thread wound round it
    const x1=min(tip(g)-LONG,FACE-LONG+18),x0=BOW+6;
    if(a<17)for(let x=x0;x<x1;x++){
      const at=LOOSE+(x+LONG-OX-60)/SPEED,b=g-at;if(b<0)continue;const u=b/11;if(u>=1)continue;
      const r=2+(4+5.5*grain(x*.55,21))*(1-exp(-b*.35)),ph=x*.115-b*.12+grain(x*.3,77)*3.4;
      for(const s of [0,PI]){const v=sin(ph+s),z=cos(ph+s);if(grain(x*.62+s*20,b*1.2+9)<.16+u*1.75+(s?.16:0))continue;put(z<0?back:front,x,Y0+v*r+b*.12,AIR[z<0?0:v<0?3:2],(1-u)*(z<0?.55:.95));}
      if(u<.55&&grain(x*.5,40)>u*1.4)put(back,x,Y0,AIR[u<.2?3:1],(1-u*1.7)*.85);
    }
    if(g<HIT){
      const x=tip(g),b=5.2*exp(-a/3.4);
      arrow(front,x,Y0,s=>b*sin(s/LONG*PI*1.55-.35+a*2.1)*(.35+s/LONG),a*3.1,0);
      for(let s=0;s<2;s++)for(let i=0;i<26;i++)put(front,x-3-i,Y0+(s?1:-1)*(2+i*.3),AIR[i<9?3:2],(1-i/26)*.95);
      if(t%2)glint(front,x-6,Y0-2,7,.2,STEEL[3],AIR[2]);
    }
    for(const p of P.peel){const b=g-p.at;if(b<=0||b>=p.life||p.at>HIT-.6)continue;const u=b/p.life,X=tip(p.at)-p.from-p.v*slow(b,.3),y=Y0+p.s*(p.y+p.drift*b*1.6),l=p.long*sin(PI*min(1,u+.2));for(let i=0;i<l;i++)put(front,X-i,y+p.s*(i/l)**2*2.4,AIR[i<l*.3?3:i<l*.65?2:1],(1-u)*(1-i/l)*1.5);}
  }

  // ---- it strikes: the sack coughs dust back at him, one hot spark, and the tail lashes
  const h=g-HIT;
  if(h>=0){
    const o=lean(t),x=FACE+o,w=9.5*exp(-h/6.5),gone=smooth(24,32,h);
    if(gone<1)arrow(back,x+18-(h<2?3:0),Y0,s=>s<20?0:w*((s-20)/52)**1.5*sin(h*2.35+.9)+(s-20)*.035*(1-exp(-h/9)),h*.9,gone*1.02);
    if(w>1.2&&h<13)for(const k of [-1,1]){for(let i=0;i<13;i++){const v=i/12,y=Y0+k*(5+w*(.7+.5*v));if(v<.9)put(front,x-46-v*12+k,y+k*sin(v*PI)*2,AIR[v<.5?2:1],.7*(1-v)*w/6);}}
    const L=P.puffs.map(p=>{const u=h/p.life,s=slow(h,.2);return [x-3+p.vx*s,Y0+p.vy*s-h*.12,p.r*(.5+.75*sqrt(u)),u*1.12-.06,p.u,p.v2,0];}).filter(p=>p[3]<1);
    if(L.length)smoke(L,(X,Y,l,m)=>put(front,X,Y,WOOD[l>.7?3:l>.3?2:1],m*.85));
    if(h<4){
      const k=[.8,1.15,1.2,1][floor(h)],th=[1,.7,.36,.18][floor(h)];
      for(const [b,l,wd] of [[PI+.06,40,4],[.06,28,3.4],[-PI/2-.12,27,3.6],[PI/2-.1,20,3.2],[PI+.8,18,2.4],[PI-.72,16,2.4]]){const c=cos(b),s=sin(b),M=l*k;for(let d=h>=2?M*.3:0;d<=M;d+=.6){const v=d/M,e=wd*th*(1-v)**1.4;for(let q=-e-.6;q<=e+.6;q+=.6)put(front,x+c*d-s*q,Y0+s*d+c*q,SPARK[h<2?(abs(q)<e*.5&&v<.5?6:v<.6?5:abs(q)>e?2:4):v<.6?3:2]);}}
      if(h<2)for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const d=abs(i)+abs(j);if(d<(h<1?8:6))put(front,x+i,Y0+j,SPARK[d<(h<1?6:4)?6:5]);}
    }
    if(h<7){const u=h/7,r=7+22*(1-(1-u)**2.4);for(let i=0;i<170;i++){const b=i/170*TAU;if(grain(b*26+9,3)<u*1.15-.2)continue;for(let d=0;d<3*(1-u);d++)put(front,x-1+cos(b)*(r*.4-d),Y0+sin(b)*(r-d),SPARK[u<.25?5:u<.6?4:3],1-u*.5);}}
    for(const p of P.sparks){const b=h-p.at;if(b<=0||b>=p.life)continue;const at=s=>[x-2+p.vx*s,min(OY-1,Y0-p.vy*s+.22*s*s)],[X,Y]=at(slow(b,.12)),[Z,V]=at(slow(max(0,b-1.4),.12)),u=b/p.life;trail(front,X,Y,Z,V,1,v=>SPARK[clamp(round(6-u*3.2-v*2),1,6)],u<.35?2:1);}
    for(const p of P.chips){if(h>=p.life)continue;const [X,y,b]=toss(p.vx,p.vy,56,.62,.28,h),k=min(1,(p.life-h)/6),r=b>1?0:h*p.turn,c=cos(r)*p.l,s=sin(r)*p.l;for(let i=-1;i<=1;i+=.4)put(front,x-4+X+c*i,OY-1-y+s*i,WOOD[i<0?p.c:max(0,p.c-1)],k);}
    shine(x-4,Y0,58,h<1?.62:.6*exp(-h/3));shine(x,OY-3,40,.24*exp(-h/4),1.5);
  }
  for(let y=1,o=W;y<H-1;y++)for(let x=0;x<W;x++,o++){let v=glow[o];if(v<=.01)continue;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=1){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
