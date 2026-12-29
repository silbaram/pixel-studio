// A second drawing of moves/ground-pound, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: he leaps out of the frame's middle, hangs, and comes down like a rock; the floor flashes and cracks,
// a shock wave races out both ways and passes the target, rocks, grit and a tall violet cloud; a hundred and fifteen frames, once.
// New: the fall is seen coming. Air is drawn up after him, stands still with him, and is pressed flat under him before he
// lands. The wave is a ring of the floor thrown up all round him, far side and near side, and it is at the target on the very
// frame the target is hit. Then the air rushes back: low dust is sucked in again, swings the target the other way, and
// climbs as the stem of the cloud. Slabs tip and fall back, heavy rocks hardly clear the dent, small ones fly.
// `halves` gives what lies behind him and what lies before him; `render` puts the one over the other.
// Outside the hundred and fifteen frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=608,H=408,LAST=115,OX=304,OY=336,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const HEAT=ramp('#2a1712 #5e2c1c #a4502a #e8893a #ffc764 #fff0b4 #ffffff');
const STONE=ramp('#1f1a2c #2f2843 #4a3f69 #6f6296 #8f84ae');
const DUST=ramp('#4a4160 #6a5e85 #8b80a2 #b0a6c0');
const LAMP=[255,128,6];
// frames: he leaves the floor, he lands, the wave is at the target, the air comes back past it
const UP=.9,LAND=18.6,PASS=4.2,BACK=13.2,REACH=160;
const front_=h=>16+(REACH-16)*(1-exp(-h/3))/(1-exp(-PASS/3))*(h>PASS?1+.16*(1-exp(-(h-PASS)/7)):1);
// how high his feet are
const high=g=>g<UP?0:g<7.8?20+100*(1-(1-(g-UP)/6.9)**2):g<12.6?mix(120,124,smooth(7.8,12.6,g)):g<LAND?124-116*((g-12.6)/5.85)**2:0;
// a crack: a broken line that wanders along `a`, with forks; the way along it is counted from where it starts
const split=(q,a,long,fork=.5)=>{
  const L=[],go=(x,y,a,d,end,w)=>{let b=a;while(d<end){const s=min(q.in(6,15),end-d+1);b+=(a-b)*.5+q.in(-.7,.7);const X=x+cos(b)*s,Y=y+sin(b)*s;L.push([x,y,X,Y,d,d+s,w]);if(w>.6&&d>8&&q()<fork)go(X,Y,b+(q()<.5?-1:1)*q.in(.5,1.1),d+s,d+s+q.in(.15,.4)*long,.5);x=X;y=Y;d+=s;}};
  go(0,0,a,0,long,1);return {L,long};
};

const plan=keep(seed=>{
  const q=dice(seed,593);
  return {
    leap:Array.from({length:26},(_,i)=>{const s=i&1?1:-1;return {s,x:q.in(2,14),v:q.in(1.4,6.4),up:q.in(.1,1),r:q.in(11,18),life:q.in(11,20),at:UP+q.in(-.2,.8),u:q()*256,v2:q()*256};}),
    pull:Array.from({length:18},()=>({x:q.in(-24,24),k:q.in(.3,.96),life:q.in(7,14),at:UP+q.in(0,3.2),long:q.in(12,38)})),
    dive:Array.from({length:22},(_,i)=>({x:q.in(-26,26),lag:q.in(66,104),long:q.in(26,96),at:q.in(13.2,15.6),fat:q()<.3?2:1})),
    flee:Array.from({length:16},(_,i)=>({s:i&1?1:-1,x:q.in(8,24),v:q.in(2.5,9),at:q.in(15.6,17.4),r:q.in(8,13),up:q.in(.1,.5),life:q.in(9,15),u:q()*256,v2:q()*256})),
    cracks:Array.from({length:11},(_,i)=>split(q,(i+q.in(.2,.8))/11*TAU,q.in(56,140)*(i%3?1:1.2),.55)),
    slabs:Array.from({length:9},(_,i)=>{const a=(i+q.in(.1,.9))/9*TAU;return {a,d:q.in(25,38),w:q.in(8,14),lift:q.in(9,20),tip:q.in(.5,1.1),life:q.in(9,14),s:q()};}),
    bank:Array.from({length:46},(_,i)=>{const a=(i+q())/46*TAU;return {a,k:q.in(.62,1.02),r:q.in(15,27),up:q.in(.05,.5),life:q.in(38,70),at:q.in(0,1.6),u:q()*256,v2:q()*256};}),
    stem:Array.from({length:24},(_,i)=>({x:q.in(-16,16),v:q.in(-1,1),up:q.in(4,11)*(i<14?1:.45),r:q.in(17,29),life:q.in(50,76),at:q.in(.5,6)+(i<14?0:4),u:q()*256,v2:q()*256})),
    suck:Array.from({length:44},(_,i)=>({s:i&1?1:-1,x:q.in(168,226),v:q.in(9,17),y:q.in(2,22),at:q.in(8.6,14.5),long:q.in(16,44),life:q.in(9,15)})),
    rocks:Array.from({length:22},(_,i)=>{const big=i<4,r=big?q.in(9,12.5):q.in(2.4,7),a=q.in(-.6,.6),v=big?q.in(7,10):q.in(11,21)*(1.1-r*.045);return {vx:sin(a)*v*(big?.8:1),vy:cos(a)*v,x:q.in(-14,14),r,turn:q.in(-.5,.5)*(big?.3:1),ph:q()*TAU,s:floor(q()*99),life:q.in(70,92)};}),
    grit:Array.from({length:96},()=>{const u=q.in(-1,1),v=q.in(6,21)*(1-.35*abs(u));return {vx:sin(u*.75)*v,vy:cos(u*.75)*v,x:u*14,life:q.in(36,84),c:floor(q.in(1,5))};}),
    sparks:Array.from({length:62},(_,i)=>{const low=i<20,s=q()<.5?-1:1,a=low?(s>0?q.in(.05,.55):PI-q.in(.05,.55)):PI/2+q.in(-1.1,1.1),v=low?q.in(12,28):q.in(13,31);return {vx:cos(a)*v,vy:sin(a)*v,life:low?q.in(6,14):q.in(8,19),at:q.in(0,1)};}),
    glows:Array.from({length:34},()=>({a:q()*TAU,d:q.in(12,84),life:q.in(24,66),ph:q()*9})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.2,h=g-LAND,fade=1-smooth(86,96,h),slow=(a,k)=>(1-exp(-a*k))/k,rear=[],near=[];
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
  // the crack opens at `run` cells a frame, is hot at first and cools to a dark seam with a lit lip
  const seam=(f,c,x,y,flat,run,h,cool,hot,dark,lip,fade=1)=>{
    for(const [a,b,X,Y,d0,d1,w] of c.L){
      const n=max(1,ceil(max(abs(X-a),abs(Y-b)*flat)));
      for(let i=0;i<=n;i++){const d=mix(d0,d1,i/n);if(d>h*run)break;const e=clamp(1.15-(h-d/run)/cool-d/c.long*.4-(1-w)*.2),px=x+mix(a,X,i/n),py=y+mix(b,Y,i/n)*flat,fat=w*2.8*(1-d/c.long*.7);
        for(let k=0;k<max(1,fat);k++)put(f,px,py+k,e>.1?hot[clamp(round(e*hot.length-.6-k*.8),1,hot.length-1)]:dark,fade);put(f,px,py-1,lip,fade*.7);if(e>.3&&(i&7)===0)shine(px,py,18,.32*e*fade);}
    }
  };
  // a wave that runs over the floor: a ring, and what it throws up standing on it. Its far side goes behind
  const wall=(x,y,r,flat,high,ink)=>{
    const N=ceil((r+high*.5)*6.6);for(let i=0;i<N;i++){const a=i/N*TAU,c=cos(a),s=sin(a),h=max(1,high*(.35+.8*grain(a*41+90,t*5))*(.62+.38*abs(c))),f=s<0?back:front;for(let j=0;j<h;j++){const p=ink(j/h,a);if(p)put(f,x+c*(r+j*.45),y+s*r*flat-j,p[0],p[1]);}}
  };
  const puff=(L,x,y,r,p,a,thin=1.12)=>{const u=a/p.life;if(a>=0&&u<1)L.push([x,y,r*(.58+.8*sqrt(u)),max(0,u*thin-.1),p.u+a*.35,p.v2,0]);};

  // ---- the leap: dust kicked out under him, threads of air drawn up after his feet
  for(const p of P.leap){const a=g-p.at;puff(rear,OX+p.s*(p.x+p.v*slow(a,.16)),OY-4-p.up*slow(a,.1),p.r,p,a);}
  for(const p of P.pull){const a=g-p.at;if(a<=0||a>=p.life)continue;const u=a/p.life,y=OY-high(g)*p.k*(1-.12*u),x=OX+p.x*(1-.35*u);for(let i=0;i<p.long*(1-u*.5);i++)put(back,x+sin((i+a*3)*.12+p.x)*1.6,min(OY-1,y+i),DUST[i<4?3:i<p.long*.4?2:1],(1-u)*(1-i/p.long));}
  // ---- the fall: lines hang above him, a bow of pressed air runs before his feet, and the floor feels it before he is there
  if(h<2.4)for(const p of P.dive){const a=g-p.at;if(a<=0)continue;const y=OY-high(min(g,LAND))-p.lag,l=p.long*min(1,a/3),k=h>0?1-h/2.4:1;for(let i=0;i<l;i++)for(let d=0;d<p.fat;d++)put(back,OX+p.x*(1-.2*i/l)+d,y-i,(a>2.4?HEAT:DUST)[a>2.4?(i<l*.3?5:i<l*.6?4:3):2],k*(1-i/l));}
  if(g>14.5&&h<0){const k=smooth(14.5,18,g),y=OY-high(g)+9;for(let i=-30;i<=30;i+=.6){const e=1-(i/30)**2,b=y-(i*i)/30*(.9+.5*k);for(let d=0;d<3.6*e*k;d++)put(front,OX+i,b-d,HEAT[d<1?6:d<2?5:4],k*(.3+e));}shine(OX,y-8,44,.5*k);}
  for(const p of P.flee){const a=g-p.at;puff(rear,OX+p.s*(p.x+p.v*slow(a,.12)),OY-3-p.up*a,p.r,p,a);}

  if(h>0){
    const heat=clamp(1-h/25)**1.4,fr=front_(h);
    // the dent, its lip, and the cracks that run out over the floor
    if(h>.3){for(let j=-7;j<=9;j++)for(let i=-31;i<=31;i++){const d=(i/30)**2+(j/7.6)**2,w=grain(i*3+9,j*7+40)*.3;if(d+w>1.12)continue;const deep=j<0?d<.62:d<.72,e=heat*(1.25-d)-w*.5;put(back,OX+i,OY+1+j,e>.12?HEAT[clamp(round(e*6.6),1,6)]:STONE[deep?0:d<.9?1:j<0?3:4],fade);}
      for(const c of P.cracks)seam(back,c,OX,OY+1,.2,26,h,24,HEAT,STONE[0],STONE[3],fade);}
    for(const p of P.glows){const u=(h-3)/p.life;if(u<0||u>=1)continue;const f=(1-u)*(.6+.4*sin(h*.77+p.ph)),x=OX+cos(p.a)*p.d,y=OY+2+sin(p.a)*p.d*.2;if(f>.12){put(back,x,y,HEAT[f>.55?5:f>.3?4:3]);if(f>.4){put(back,x+1,y,HEAT[3]);shine(x,y,9,.3*f);}}}

    // the wave: fire and floor thrown up on a ring that slows as it widens
    const u=clamp((h-.1)/20);
    if(u<1){const tall=u<.02?10:62*(1-u)**1.5+4,ink=(v,a)=>{const q=grain(a*66+7,h*3+v*24);if(u>.3&&q<(u-.3)*1.5||v>.45&&q<(v-.45)*1.35)return 0;const e=(1-u*2.3)*1.05-v*.62+q*.16;return e>.02?[HEAT[clamp(round(e*7),2,6)],1]:[STONE[clamp(round(4.3-v*2.6+q-.5),1,4)],.95*(1-smooth(.75,1,u))];};
      wall(OX,OY+1,fr,.17,tall,ink);if(h>1.6)wall(OX,OY+1,fr*.86,.17,tall*.45,(v,a)=>grain(a*50+90,h*4)<.42?0:ink(v+.24,a+2));
      for(const s of [-1,1])shine(OX+s*fr,OY-10,46,.6*(1-u)**2);}
    // the air comes back: thin low streams run in again past the target, slowly at first
    for(const p of P.suck){const a=h-p.at;if(a<=0||a>=p.life)continue;const w=a/p.life,x=p.x-p.v*(a*a/(a+3)),l=p.long*sin(PI*w);if(x<24)continue;for(let i=0;i<l;i++)put(p.y<9?front:back,OX+p.s*(x+i),OY-2-p.y*(1+.4*w)-(i/12)**2*.6,i<l*.25?STONE[4]:DUST[i<l*.5?3:2],(1-w)*1.6*(1-i/l));}

    // the cloud: a low bank left behind by the wave, and a stem that rises where the air runs together
    for(const p of P.bank){const a=h-p.at;if(a<=0)continue;const r=fr*p.k*(1-.3*smooth(8,22,a)),s=sin(p.a);puff(s<.25?rear:near,OX+cos(p.a)*r,OY+s*r*.17-p.r*.55-p.up*a,p.r*(s<.25?1:.72),p,a);}
    for(const p of P.stem){const a=h-p.at;if(a<=0)continue;const e=slow(a,.062);puff(rear,OX+p.x*(1+a*.012)+p.v*e*(.4+a*.012),OY-14-p.up*e,p.r*(1+a*.006),p,a,1.2);}
  }
  const warm=h>0?exp(-h/6):0,dust=f=>(x,y,l,m)=>{if(y>OY+38)return;const hot=warm*clamp(1.15-hypot(x-OX,(y-OY)*1.3)/130)-(l>.6?.18:0),c=hot>.3?HEAT[hot>.62?4:3]:DUST[l>.76?3:l>.5?2:l>.16?1:0];put(f,x,y,c,m*(f===front?.8:1));};
  if(rear.length)smoke(rear,dust(back));
  if(near.length)smoke(near,dust(front));

  if(h>0){
    // slabs of the floor tip up round the dent and fall back into it
    for(const p of P.slabs){const w=h/p.life;if(w>=1)continue;const l=sin(PI*w**.7),x=OX+cos(p.a)*p.d*(1+.3*w),y=OY+2+sin(p.a)*p.d*.3-p.lift*l,b=p.tip*l*(cos(p.a)<0?-1:1),X=cos(b)*p.w,Y=sin(b)*p.w;poly(sin(p.a)<0?back:front,[[x-X,y-Y],[x+X,y+Y],[x+X*.8,y+Y+6+4*l],[x-X*.7,y-Y+5+4*l]],(i,j)=>{const v=j-y-(i-x)*Y/X;return v<2?(h<4?HEAT[5]:STONE[4]):v<4?STONE[2]:h<7?HEAT[2]:STONE[1];});}
    for(const p of P.grit){if(h>=p.life)continue;const [x,y]=toss(p.vx,p.vy,0,.9,.32,h),k=min(1,(p.life-h)/9)*fade,X=OX+p.x+x;put(front,X,OY-1-y,h<4?HEAT[5]:STONE[p.c],k);if(p.c>2)put(front,X+1,OY-1-y,h<4?HEAT[3]:STONE[p.c-1],k);}
    for(const p of P.rocks){const [x,y,b]=toss(p.vx,p.vy,2,.95,.28,h),k=min(1,max(0,p.life-h)/9)*fade;if(k>0)rock(front,OX+p.x+x,OY-y-p.r*.62,p.r,p.ph+p.turn*(b>2?26:h),p.s,h<3.4?HEAT.slice(1):STONE,k);}
    // the blow itself: a flat star that hugs the floor, white for one frame only
    if(h<4){const k=[1,1.3,1.42,1.3][floor(h)],th=[1,.72,.42,.2][floor(h)];for(const [grow,sh,c] of [[2.4,1,3],[.8,.86,4],[-1.2,.62,6]])for(const [a,l,w] of [[-3.07,92,7],[-2.74,46,6],[-2.2,30,6],[-1.58,58,7],[-.98,32,6],[-.42,44,6],[-.07,92,7]]){const L=l*k*sh,b=L*.22,X=cos(a),Y=sin(a),q=w*th+grow;if(q>.5)poly(front,[[OX,OY-1],[OX+X*b-Y*q,OY-1+Y*b+X*q],[OX+X*L,OY-1+Y*L],[OX+X*b+Y*q,OY-1+Y*b-X*q]],(x,y)=>y<=OY+5?HEAT[h<1.6?c:max(2,c-1)]:0);}}
    for(const p of P.sparks){const a=h-p.at;if(a<=0||a>=p.life)continue;const at=s=>[OX+p.vx*s,min(OY-1,OY-3-p.vy*s+.44*s*s)],[x,y]=at(slow(a,.06)),[X,Y]=at(slow(max(0,a-1.5),.06)),w=a/p.life;trail(front,x,y,X,Y,1,v=>HEAT[clamp(round(6-w*3-v*2),2,6)],w<.4?2:1);}
    shine(OX,OY-24,150,h<1?.56:.54*exp(-h/6));shine(OX,OY,84,.5*clamp(1-h/25)**1.4,1.7);
  }
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=1){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
