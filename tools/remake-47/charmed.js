// A second drawing of status/charmed, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a big heart over the head of someone (who is not drawn) that beats lub-dub twice in seventy-two
// frames, heart-shaped rings thrown off by each beat, small hearts rising past the body, some behind it, twinkles, pink eyes
// and warm cheeks; the pinks, the places, the sizes.
// New: the heart is a solid thing. It draws in, is struck from the tip upwards, spreads and springs back, and turns a little,
// so that its light slides over it. The beat then travels: when it has come as far as a small heart, that one swells too and
// is given a push, the near ones first and the low ones last; the twinkles are lit by the ring that passes them.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=120,H=152,LOOP=72,CX=60,FEET=136,TALL=76,BEAT=36,LUB=1,DUB=8,HY=38,R=12,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,cbrt,atan2,PI}=Math,TAU=PI*2;
const PINK=ramp('#3a0a1e #7a1238 #c4245a #f04e86 #ff8ab0 #ffc8da #ffffff'),pink=v=>PINK[clamp(round(v),0,6)];
// the light it gives, taken from its own ink; little green in it, so it does not bleach a pale ground
const LAMP=[(PINK[3]&255)*.36,(PINK[3]>>>8&255)*.21,(PINK[3]>>>16&255)*.34];
const wrap=(v,m)=>((v%m)+m)%m;
// the outline of the one who is charmed: first and last cell of every second row, from the head down
const BODY='lnkojpjpjqjqjphrgsgtgtgsfrfrfreqeqeqfrfrfsgshththtisititjtititisisisishuhviu',L=j=>2*(BODY.charCodeAt(j*2)-97)-24,E=j=>2*(BODY.charCodeAt(j*2+1)-97)-23;
const within=(x,y)=>{const j=y>>1;return y>=0&&j<38&&x>=L(j)&&x<=E(j);};

// one stroke, `s` frames after it fell: drawn in just before, thrown wide, springing back past its rest and still again
const spring=s=>s<-4?0:s<0?-.32*sin(PI*(s+4)/8)**2:s<1.3?mix(-.32,1,s/1.3):exp(-(s-1.3)*.19)*cos((s-1.3)*.74);
const swell=s=>s<0?0:s<1.3?s/1.3:exp(-(s-1.3)*.3);
const both=(f,t)=>f(wrap(t-LUB+5,BEAT)-5)+.62*f(wrap(t-DUB+5,BEAT)-5);
// the push a beat gives: a quick step ahead that is used up before the next
const push=t=>both(s=>s<0?-(s+5)/BEAT:1-exp(-s*.22)-(s+5)/BEAT,t);
// the outline of the heart as seen from its middle: how far out it lies each way round
const RIM=Array.from({length:361},(_,i)=>{const a=(i/360-.5)*TAU,c=cos(a),e=-sin(a);let lo=.3,hi=1.6;for(let k=0;k<18;k++){const r=(lo+hi)/2;if((r*r-1)**3-c*c*e**3*r**5>0)hi=r;else lo=r;}return lo;});

// where a small heart has come to when it is `a` frames old, but for the pushes
const drift=(h,a)=>{const u=a/h.life;return [CX+h.side*(h.x+h.out*u**h.bend)+h.sway*sin((h.t0+a)/LOOP*TAU*2+h.ph)*smooth(0,.3,u),h.y-h.up*a];};
const plan=keep(seed=>{
  const q=dice(seed,103),hearts=[];
  // each small heart tries several ways and takes the one that keeps it farthest from the others
  for(let i=0;i<12;i++){
    let best,room=-1e9;
    for(let k=0;k<80;k++){
      const h={t0:(i+q.in(-.45,.45))/12*LOOP,side:i&1?1:-1,x:q.in(9,24),out:q.in(3,24),bend:q.in(.6,1.7),y:FEET-q.in(16,50),r:[4.6,6.1,5.2][i%3]+q.in(-.3,.3),up:q.in(1.05,1.5),life:q.in(42,57),sway:q.in(1.4,3.4),ph:q()*TAU,yaw:q()*TAU,far:i%3===0};
      let gap=99;for(let a=2;a<h.life;a+=4){const [x,y]=drift(h,a);if(y<HY+26&&abs(x-CX)<27)gap=min(gap,abs(x-CX)-27);if(!h.far&&a>12&&y<FEET-TALL+44&&abs(x-CX)<20)gap=min(gap,abs(x-CX)-20);gap=min(gap,W/2-9-abs(x-CX),y-16);for(const o of hearts){const b=wrap(h.t0+a-o.t0,LOOP);if(b<o.life){const [X,Y]=drift(o,b);gap=min(gap,hypot(x-X,y-Y)-1.35*(h.r+o.r));}}}
      if(gap>room){room=gap;best=h;}
    }
    hearts.push(best);
  }
  return {
    u:q()*256,
    hearts,
    stars:Array.from({length:9},(_,i)=>{const a=-PI/2+((i+q.in(.2,.8))/9-.5)*TAU*.86;return {a,d:q.in(1.32,1.92),size:i%3?2:3,late:q.in(0,2),beat:i%4===3?1:0};}),
  };
});

export function halves(n,seed=8){
  const t=wrap(floor(n),LOOP),P=plan(seed),now=both(swell,t),turn=t/LOOP*TAU;
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),glow=new Float32Array(W*H);
  const put=(f,x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.03)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const star=(f,x,y,s,a=1)=>{for(let k=s;k>0;k--)for(const [i,j] of [[k,0],[-k,0],[0,k],[0,-k]])put(f,x+i,y+j,pink(6-k*.9),a);put(f,x,y,PINK[6],a);};

  // ---- a solid heart: every cell looks into the space it stands in until it meets the skin, and is lit by how that skin lies.
  // `sx` may differ from row to row, `sy` is for all of it; `warm` is the light inside
  const solid=(f,x,y,r,yaw,roll,sx,sy,warm)=>{
    const m=ceil(r*1.75),cy=cos(yaw),ey=sin(yaw),cr=cos(roll),er=sin(roll),N=2*m+1,seen=new Int8Array(N*N).fill(-1);
    const ox=floor(x),oy=floor(y);
    for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
      const a=ox+i-m+.5-x,b=oy+j-m+.5-y,v=-(b*cr-a*er)/r/sy,u=(a*cr+b*er)/r/sx(v);if(v<-1.05||v>1.28||abs(u)>1.2)continue;
      const skin=d=>{const X=u*cy+d*ey,Y=d*cy-u*ey,A=X*X+2.25*Y*Y+v*v-1;return A*A*A-(X*X+.1125*Y*Y)*v*v*v;};
      let d=1.2;while(d>-.8&&skin(d)>0)d-=.13;if(d<=-.8)continue;
      let lo=d,hi=d+.13;for(let k=0;k<5;k++){const c=(lo+hi)/2;if(skin(c)>0)hi=c;else lo=c;}
      const X=u*cy+lo*ey,Y=lo*cy-u*ey,A=cbrt(X*X+.1125*Y*Y)**2,gx=6*X*A-2*X*v,gy=13.5*Y*A-.225*Y*v,gz=6*v*A-3*X*X-.3375*Y*Y;
      const p=gx*cy-gy*ey,l=hypot(gx,gy,gz)||1,nx=(p*cr+gz*er)/l,ny=(gz*cr-p*er)/l,nz=(gx*ey+gy*cy)/l;
      const lit=max(0,-.52*nx+.62*ny+.59*nz),glint=-.36*nx+.52*ny+.78*nz,under=max(0,.62*nx-.7*ny+.1*nz);
      seen[j*N+i]=clamp(round(glint>.972?6:1.25+2.9*lit+1*under*under+warm+(glint>.93?1:0)),1,glint>.972?6:5);
    }
    for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
      const v=seen[j*N+i],X=ox+i-m,Y=oy+j-m;if(v>=0){put(f,X,Y,PINK[v]);continue;}
      if(seen[j*N+i+1]>=0||seen[j*N+i-1]>=0||seen[j*N+N+i]>=0||seen[j*N-N+i]>=0)put(f,X,Y,PINK[seen[j*N+i+1]>=0&&seen[j*N-N+i]<0||seen[j*N+N+i]>=0?1:0]);
    }
  };

  // ---- the rings of a beat, heart-shaped, lit inside and dark outside, thinner and more broken the farther they are
  const X=CX+1.2*sin(turn),Y=HY+1.4*sin(turn*2+.6)-1.8*now;
  const far=q=>mix(1.12,2.05,1-(1-q)**2.1);
  for(const [at,k] of [[LUB,1],[DUB,.62]]){
    const s=wrap(t-at,BEAT)-.5,q=s/16;if(q<=0||q>=1)continue;
    const K=R*far(q)*(.88+.12*k),w=mix(2.2,.8,q)*(.75+.25*k),m=ceil(K*1.3);
    for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++){
      const g=atan2(j+.5,i+.5),d=hypot(i+.5,j+.5)-K*RIM[round((g/TAU+.5)*360)];if(abs(d)>w)continue;
      if(grain((g+PI)*34+at*31,P.u+s*.9)<smooth(.3,1,q)*1.05)continue;
      put(back,X+i,HY+j,pink(d<-w*.2?5.4-1.7*q:3.2-1.2*q),1-.15*q);
    }
  }
  // the twinkles stand where they are and are lit by the ring
  for(const s of P.stars){
    const at=s.beat?DUB:LUB,q=1-(1-(s.d-1.12)/.93)**(1/2.1),a=wrap(t-at-q*16-s.late,BEAT);if(a>8)continue;
    const k=sin(PI*(a+.6)/8.8),x=CX+cos(s.a)*R*s.d*1.1,y=HY+1+sin(s.a)*R*s.d;star(back,x,y,round(s.size*k*(s.beat?.8:1)));shine(x,y,7,.5*k);
  }

  // ---- the small hearts. The beat reaches each of them later the farther it is
  for(const h of P.hearts){
    const a=wrap(t-h.t0,LOOP),f=h.far?back:front;if(a>h.life+7)continue;
    const [x,y0]=drift(h,min(a,h.life));
    const late=max(0,(hypot(x-CX,y0-HY)-R)*.24),b=both(spring,t-late),y=y0-6*push(t-late);
    if(a<h.life){
      const grow=smooth(0,9,a)*(1+.16*smooth(h.life-3,h.life,a)),r=h.r*grow*(1+.13*max(0,b));if(r<1.6){put(f,x,y,PINK[4]);put(f,x,y+1,PINK[2]);continue;}
      solid(f,x,y,r,.7*sin(turn*2+h.yaw),.22*sin(turn*2+h.ph+1.2),()=>1+.15*b,1-.09*b,.9*max(0,b)-(h.far?.5:0));shine(x,y,r*2.1,.24+.3*max(0,b));
    }else{
      // it opens: a twinkle, and drops of it that fly apart
      const c=a-h.life,k=1-c/7;if(c<4)star(f,x,y,c<1?3:c<2.5?2:1);shine(x,y,11,.6*k);
      for(let i=0;i<5;i++){const g=(i+.5)/5*TAU+h.ph*.2,d=h.r*.9+5*(1-exp(-c*.4)),px=x+cos(g)*d,py=y+sin(g)*d+.06*c*c,v=5.6-c*.55;put(f,px,py,pink(v));if(c<5){put(f,px+1,py,pink(v-1));put(f,px,py+1,pink(v-1.6));}if(c<2)put(f,px+1,py+1,pink(v-2.4));}
    }
  }

  // ---- the big one: the stroke enters at the tip and runs up into the lobes
  const mid=both(spring,t-1),size=1+.1*now;
  solid(front,X,Y,R,.42*sin(turn+.4)+.1*mid,.05*sin(turn*2),v=>size*(1+.15*both(spring,t-.9*(v+1))),size*(1-.085*mid),.15+1.05*now);

  // ---- the one below it: pink eyes that look up, cheeks, and the light of each beat on head and shoulders
  const top=FEET-TALL;
  for(const x of [26,30]){for(let j=0;j<4;j++)for(let i=0;i<2;i++)put(front,CX-24+x+i,top+6+j,j<1?PINK[5]:j<3?PINK[3]:PINK[2]);put(front,CX-24+x+1,top+7,PINK[6]);put(front,CX-24+x,top+11,PINK[3],.55);put(front,CX-23+x,top+11,PINK[3],.55);shine(CX-23+x,top+8,8,.4+.4*now);}
  for(let y=0;y<34;y++)for(let x=L(y>>1);x<=E(y>>1);x++){const up=!within(x,y-1)?1:!within(x,y-2)?.5:0;if(up)put(front,CX+x,top+y,PINK[4],up*(.16+.5*now)*(1-y/44));}

  shine(X,Y,46,.4+.55*now);shine(CX,top+20,44,.14+.16*now);
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,9,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=8){
  const {back,front}=halves(n,seed);
  for(let o=0;o<W*H;o++){const v=front.color[o];if(v)over(back.color,o,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:back.color,light:front.light};
}
