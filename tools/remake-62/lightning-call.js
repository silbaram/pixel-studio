// A second drawing of moves/lightning-call, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a sigil is drawn under the target and charges, a leader feels its way down in steps, a thick bolt
// falls and flickers, two weaker ones follow, arcs run out over the floor, cracks glow and cool, the channel crumbles;
// the violets, blues and white, the sizes, the times; ninety frames, once. The dimmed sky of the original is left out.
// New: the way of a real stroke. The hand that is raised draws sparks, the leader halts and probes with its forks, and the
// tallest thing there answers it: thin streamers climb from the head and the arms of the target. The bolt takes that way,
// goes down through it into the floor and jumps off it on all sides. The later strokes run down the same channel, which the
// wind has moved meanwhile, and at the end it does not fade but breaks up into beads.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
// Outside the ninety frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=580,H=532,LAST=90,OX=84,OY=462,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const VOLT=ramp('#120a33 #2a1b78 #4630c0 #5a62f0 #58a6ff #9ed8ff #e4f6ff #ffffff');
const EMBER=ramp('#3a1010 #7a1f12 #c9421a #ff8a2a #ffd27a #fff4d0');
const STONE=ramp('#1c1522 #342d45 #4a4263 #655b7a #8f85a6');
const DUST=ramp('#4b435c #6e6382 #9389a6 #b9b1c8');
const LAMP=[16,92,255];
// frames of the three strokes, how strong each is, and how a stroke flickers; the leader starts; the head and the foot of the target
const STROKES=[[23,1],[32,.8],[38,.6]],FLICK=[1,.74,.32,.95,.5,.8,.24],LEAD=14.4,TX=OX+260,TOP=13,HEAD=OY-116;
// a broken line from one place to another: halved again and again, every half pushed aside
const zig=(q,x,y,X,Y,amp,fine=5)=>{let P=[[x,y],[X,Y]],o=hypot(X-x,Y-y)*amp,l=hypot(X-x,Y-y);while(l>fine){const N=[P[0]];for(let i=1;i<P.length;i++){const [a,b]=P[i-1],[c,d]=P[i],m=hypot(c-a,d-b)||1,e=q.in(-o,o);N.push([(a+c)/2-(d-b)/m*e,(b+d)/2+(c-a)/m*e],P[i]);}P=N;o*=.54;l/=2;}return P;};
// a crack: a broken line that wanders along `a`, with forks; the way along it is counted from where it starts
const split=(q,a,long,fork=.5)=>{
  const L=[],go=(x,y,a,d,end,w)=>{let b=a;while(d<end){const s=min(q.in(6,15),end-d+1);b+=(a-b)*.5+q.in(-.7,.7);const X=x+cos(b)*s,Y=y+sin(b)*s;L.push([x,y,X,Y,d,d+s,w]);if(w>.6&&d>8&&q()<fork)go(X,Y,b+(q()<.5?-1:1)*q.in(.5,1.1),d+s,d+s+q.in(.15,.4)*long,.5);x=X;y=Y;d+=s;}};
  go(0,0,a,0,long,1);return {L,long};
};

const plan=keep(seed=>{
  const q=dice(seed,641),puff=o=>({u:q()*256,v2:q()*256,...o}),x0=TX+(q()<.5?-1:1)*q.in(20,40);
  const trunk=zig(q,x0,TOP,TX+q.in(-5,5),HEAD,.15),down=zig(q,trunk[trunk.length-1][0],HEAD,TX,OY-2,.13),forks=[];
  const fork=(x,y,a,l,w,deep)=>{const X=clamp(x+cos(a)*l,16,W-16),P=zig(q,x,y,X,y+sin(a)*l,.16);forks.push({P,w,y});if(deep)for(let i=0;i<2+deep;i++){const k=floor(P.length*q.in(.25,.8));fork(P[k][0],P[k][1],a+(q()<.5?-1:1)*q.in(.35,.9),l*q.in(.3,.55),w*.62,deep-1);}};
  for(let i=0;i<7;i++){const k=floor(trunk.length*(.16+.68*(i+q.in(.1,.9))/7)),s=i&1?1:-1;fork(trunk[k][0],trunk[k][1],PI/2-s*q.in(.45,1.1),q.in(44,132)*(i%3?1:1.25),q.in(1.6,2.8),i%3===1?1:2);}
  return {
    x0,trunk,down,forks,
    cracks:Array.from({length:8},(_,i)=>split(q,(i%2?0:PI)+q.in(-.8,.8),q.in(46,108),.6)),
    gone:Array.from({length:600},(_,i)=>q()),
    sparks:STROKES.map(([,k])=>Array.from({length:round(66*k)},(_,i)=>{const a=PI/2+q.in(-1.35,1.35),v=q.in(8,25)*(.6+.4*k);return {x:q.in(-3,3),vx:cos(a)*v,vy:sin(a)*v,life:i%5?q.in(6,16):q.in(22,40),warm:i%5===0};})),
    grit:Array.from({length:52},()=>{const u=q.in(-1.1,1.1),v=q.in(5,15);return {vx:sin(u)*v,vy:cos(u)*v,x:q.in(-8,8),life:q.in(28,56),c:floor(q.in(2,5))};}),
    chips:Array.from({length:12},()=>({vx:q.in(-7,7),vy:q.in(5,13),x:q.in(-9,9),r:q.in(1.8,4.8),turn:q.in(-.5,.5),ph:q()*TAU,s:floor(q()*99),life:q.in(38,58)})),
    dust:STROKES.map(([,k],j)=>Array.from({length:round(24*k)},(_,i)=>puff({s:i&1?1:-1,v:q.in(3,13)*(.5+.5*k),r:q.in(8,16)*(.6+.4*k),life:q.in(18,36),at:q.in(0,1.6),up:q.in(.03,.4)}))).flat(),
    count:STROKES.map(([,k])=>round(24*k)),
    fume:Array.from({length:22},(_,i)=>puff({at:4+i*1.1,x:q.in(-26,26),y:q.in(4,112),r:q.in(7,14),life:q.in(22,33),up:q.in(.9,2.1),sway:q.in(-1,1)})),
    runes:Array.from({length:10},(_,i)=>floor(q()*6)),
    push:Array.from({length:16},()=>puff({vx:q.in(-3,8),r:q.in(6,11),life:q.in(12,24),at:q.in(0,1.4),up:q.in(.05,.4)})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.1,h=g-22.8,slow=(a,k)=>(1-exp(-a*k))/k,end=1-smooth(74,88,g),q=dice(seed,7000+t);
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
  // a discharge along a broken line: a violet skin, a blue body, a pale heart; it is thick and thin by turns
  const arc=(f,L,w,k,tip=1,hot=1)=>{
    let N=0;for(let i=1;i<L.length;i++)N+=hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]);
    for(const [grow,c,least] of [[w>3?4.4:2.2,w>3?2:3,0],[w>3?2.2:.6,4,0],[0,hot?6:5,.2],[-w*.42,7,.6]]){let d=0;if(c===7&&(!hot||w<1.6))continue;
      for(let i=1;i<L.length;i++){const [a,b]=L[i-1],[x,y]=L[i],l=hypot(x-a,y-b);for(let s=0;s<l;s+=.7){const u=(d+s)/N,e=(w*(1-u*(1-tip))*(.7+.6*grain((d+s)*1.6,w*30+t*9))+grow)/2;if(e<least)continue;const px=mix(a,x,s/l),py=mix(b,y,s/l),r=ceil(e);if(e<.8)put(f,px,py,VOLT[c],k);else for(let j=-r;j<=r;j++)for(let m=-r;m<=r;m++)if(m*m+j*j<=e*e+.3)put(f,px+m,py+j,VOLT[c],k);}d+=l;}}
  };
  const wind=(L,d)=>L.map(([x,y])=>{const v=clamp((HEAD-y)/(HEAD-TOP));return [x+d*sin(PI*v*.92)*(1+.35*sin(y*.021)),y];});

  // ---- the floor: scorch, cracks that carry the charge away, dust that is pushed out
  if(h>0){
    for(let j=-7;j<=7;j++)for(let i=-46;i<=46;i++){const d=(i/44)**2+(j/7)**2,w=grain(i*2.6+30,j*6);if(d+w*.5>1.08)continue;const e=clamp(1-h/34)*(1.15-d)-w*.5;put(back,TX+i,OY+1+j,e>.1?EMBER[clamp(round(e*5.4),0,5)]:STONE[d<.5?0:1],end*(d>.7?.6:.85));}
    for(const c of P.cracks)seam(back,c,TX,OY+1,.2,17,h,24,EMBER,STONE[0],STONE[3],end);
  }
  const low=[],add=(x,y,r,thin,p,b,tag=0)=>{if(thin<1)low.push([x,y,r,thin,p.u+b*.4,p.v2,tag]);};
  {let i=0;STROKES.forEach(([s],j)=>{for(let c=0;c<P.count[j];c++){const p=P.dust[i++],b=g-s+.2-p.at,u=b/p.life;if(b>0&&u<1)add(TX+p.s*(6+p.v*slow(b,.11)),OY-4-p.up*b,p.r*(.45+.8*sqrt(u)),u*1.14-.08,p,b);}});}
  if(h>0){
    for(const p of P.push){const b=h-p.at,u=b/p.life;if(b>0&&u<1)add(OX+26+p.vx*slow(b,.13),OY-3-p.up*b,p.r*(.45+.75*sqrt(u)),u*1.14-.08,p,b);}
    for(const p of P.fume){const b=h-p.at,u=b/p.life;if(b>0&&u<1)add(TX+p.x+sin(b*.1+p.sway*4)*6*u,OY-p.y-p.up*b,p.r*(.4+.9*sqrt(u)),.1+u*.95,p,b,1);}
  }
  const now=STROKES.reduce((m,s,i)=>t>=s[0]?i:m,-1),since=now<0?99:t-STROKES[now][0],power=now<0?0:(FLICK[since]??0)*STROKES[now][1];
  if(low.length)smoke(low,(x,y,l,m,c)=>{if(y>OY+5)return;const e=power>.4?clamp(1.05-hypot(x-TX,(y-OY)*1.4)/90)*power-abs(l-.5)*.5:0;put(back,x,y,e>.3?VOLT[e>.62?5:4]:DUST[l>.74?(c?2:3):l>.44?(c?1:2):l>.14?1:0],m*(c?.85:1));});

  // ---- the sigil: drawn from the front to both sides, it turns, charges, flares and burns out
  {
    const burn=h>0?1-smooth(1.5,13,h):1,shown=smooth(0,6.6,g),ch=clamp(g/22.8)**1.5,hot=h>0&&h<2.2,spin=g*.027;
    if(burn>0){
      const from=a=>abs(((a-PI/2)%TAU+TAU+PI)%TAU-PI)/PI,flat=.22,spot=(a,r,c,k=1,up=0)=>{const s=sin(a);put(s<0?back:front,TX+cos(a)*r,OY+1+s*r*flat-up,VOLT[clamp(round(c),1,7)],k*burn);};
      for(let i=0;i<1700;i++){const a=i/1700*TAU;if(from(a)>shown)continue;const near=sin(a)>=0?1:0,d=((a-spin)/TAU*22%1+1)%1,z=hot?7:3.2+near*1.4+ch*1.6;
        if(d<.66){spot(a,57,z);spot(a,55.6,z-1);if(near)spot(a,57,z-3,.8,-1);}
        if(((a+spin*2)/TAU*60%1+1)%1<.8&&g>7)spot(a,28,z-1.2,clamp((g-7)/4));
        if(g>4)spot(a,64,z-2,.55*clamp((g-4)/6));}
      // ten signs between the two rings, turning the other way
      if(g>5)for(let i=0;i<10;i++){const a=i/10*TAU-spin*.7,k=clamp((g-5-i*.5)/3),r=P.runes[i];for(let u=-1;u<=1;u+=.1)for(const [x,y] of [[u*3,0],[r%2?u*3:0,u*4.4],[r>2?abs(u)*3-1.5:-2,u*4.4]]){const R=42+y*1.2,A=a+x*1.7/R;spot(A,R,(hot?7:3+ch*2.4)+(sin(A)>0?1:0),k);}}
      for(let i=0;i<4;i++){const a=-spin*1.4+i*TAU/4+PI/4;if(shown>=1)for(let r=46;r<70;r+=.7)spot(a,r,hot?7:4+ch*2);}
      if(h<0){shine(TX,OY-3,46+34*ch,.22+.36*ch,1.8);for(let i=0;i<7;i++){const a=i*TAU/7+spin;shine(TX+cos(a)*56,OY+sin(a)*12,15,.3*ch);}}
    }
    // static stands up from the ring, more and more of it
    if(g>4&&h<0)for(let i=0;i<round(2+8*ch);i++){const a=q()*TAU,x=TX+cos(a)*56,y=OY+sin(a)*12,l=q.in(9,20)*(.5+1.1*ch);arc(sin(a)<0?back:front,zig(q,x,y,x+q.in(-6,6),y-l,.3,4),.9+.5*ch,.95,.3,ch>.4?1:0);}
  }

  // ---- the raised hand
  if(g>6&&h<8){const up=h<0,x=up?OX+5:OX+46,y=up?OY-92:OY-56,k=up?smooth(6,16,g):1-h/8;for(let i=0;i<(up?2+round(3*k):round(4*k));i++){const a=up?-PI/2+q.in(-1.1,1.1):q.in(-.8,.5),l=q.in(10,24)*(.5+.7*k);arc(front,zig(q,x,y,x+cos(a)*l,y+sin(a)*l,.26,4),1.2,.95,.3);}for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(i*i+j*j<10*k)put(front,x+i,y+j,VOLT[i*i+j*j<4?7:5]);shine(x,y,34,.5*k);}

  // ---- the leader: it comes in steps, stops, and lights only the piece it has just added
  if(g>LEAD&&h<0){
    const u=(g-LEAD)/8.4,st=min(8,floor(u*8)+1),at=s=>TOP+(HEAD-14-TOP)*(s/8)**1.2,reach=at(st),prev=at(st-1);
    const part=(L,w,fresh)=>{const A=[],B=[];for(let i=0;i<L.length&&L[i][1]<=reach;i++){(L[i][1]<=prev?A:B).push(L[i]);if(L[i][1]<=prev&&L[i+1]?.[1]>prev)B.push(L[i]);}if(A.length>1)arc(front,A,w*.55,.95,1,0);if(B.length>1)arc(front,B,w,1,.7);return B;};
    const B=part(P.trunk,2);for(const f of P.forks)if(f.y<reach)part(f.P,f.w*.55);
    const tip=B[B.length-1];if(tip){glint(front,tip[0],tip[1],9,t*.7,VOLT[7],VOLT[5]);shine(tip[0],tip[1],48,.55);}
    // what stands tallest answers
    const k=smooth(17.5,22.8,g);if(k>0)for(const [x,y,l] of [[0,HEAD+2,70],[-37,OY-80,30],[37,OY-80,30],[-14,HEAD+6,34],[16,HEAD+6,38]]){const L=l*k*q.in(.7,1);if(L>5){const X=TX+x*1.25+q.in(-5,5),R=zig(q,TX+x,y,X,y-L,.17,4);arc(front,R,x?1:1.7,.95,.5);shine(X,y-L,20,.36*k);}}
  }

  // ---- the strokes
  if(now>=0){
    const [S,str]=STROKES[now],next=STROKES[now+1],drift=(t-23)*.42;
    const L=wind(P.trunk,drift),line=[...L,...P.down.slice(1).map(([x,y],i,a)=>[x+(now?sin(y*.09+now*2)*5*sin(PI*i/a.length):0),y])];
    if(since<7){
      const k=power,w=(since===0?10.5:8)*(.35+.65*k)*(now?.74:1);
      if(k>.45||now===0)for(const f of P.forks)if(now===0&&(k>.4||f.w>2)||now&&f.w>2.4)arc(front,wind(f.P,drift),f.w*(k>.6?1.35:.7),k>.4?1:.8,.25,k>.4?1:0);
      arc(front,line,max(1.4,w),1,1,k>.25?1:0);
      // it goes to ground: a flat glare, and thin arcs that jump from the target to the floor and along it
      const r=(since===0?25:17)*k;for(let j=-r;j<=r;j++)for(let i=-r*2.6;i<=r*2.6;i++){const d=hypot(i/2.6,j*1.5)/r+(grain(i*2.4+t*30,j*5)-.5)*.4;if(d<1&&j<6)put(front,TX+i,OY-2+j,VOLT[d<.5?7:d<.7?6:d<.86?4:3]);}
      for(let i=0;i<round(6*k+1);i++){const s=q()<.5?1:-1,x=TX+s*q.in(6,34),y=OY-q.in(14,112),X=TX+s*(24+110*q()**1.6);arc(i%3?front:back,zig(q,x,y,X,OY+q.in(-3,4),.2,5),q.in(1,2)*(.6+.5*k),1,.4,k>.4?1:0);}
      for(let i=0;i<round(6*k+1);i++){const s=i&1?1:-1;let x=TX+s*12,y=OY;const R=q.in(50,150)*min(1,(since+2)/3)*(.6+.4*str);while(abs(x-TX)<R){const X=x+s*q.in(14,30),Y=OY+q.in(-4,8),m=zig(q,x,y,X,Y,.24,4).map(([a,b],j,A)=>[a,b-sin(PI*j/(A.length-1))*q.in(2,7)]);arc(front,m,q.in(1,1.8)*k+.3,1,1,k>.35?1:0);x=X;y=Y;}}
      if(since<2)glint(front,TX,HEAD+4,34*k*(since?.6:1),.2,VOLT[7],VOLT[5]);
      for(let i=0;i<22;i++){const e=i/21,p=line[min(line.length-1,floor(line.length*e))];shine(p[0],max(TOP+16,p[1]),mix(46,74,e),(.42+.12*e)*k);}shine(TX,OY-40,240,(since===0&&!now?.62:.46)*k,1.05);
    }else if(next&&t>=next[0]-2){
      // a dart runs down the channel that is still warm
      const e=(t-next[0]+2.6)/2.6,a=floor(line.length*max(0,e-.45)),b=floor(line.length*e);arc(front,line,1.1,.8,1,0);if(b>a+1){arc(front,line.slice(a,b+1),2.6,1,1);const [x,y]=line[min(b,line.length-1)];shine(x,y,46,.5);}
    }else{
      // the channel cools; after the last stroke it falls apart into beads, each of which goes out by itself
      const a=since-7,last=now===2,cool=clamp(a/(last?34:5));if(!last)arc(front,line,1.6-cool*.7,1-cool*.35,1,0);
      else for(let i=1;i<line.length;i++){const [x,y]=line[i],z=P.gone[i],bead=.5+.5*sin(i*.62+P.gone[i>>4]*4),life=clamp((bead*.55+z*.2+.25)-a/40);if(life<=0||a<4&&0)continue;const m=min(1,a/7),keepIt=bead>m*.62;if(!keepIt)continue;const e=life*(1+2.2*m*bead),c=clamp(round(3+life*3.4),2,6),X=x+a*.22*(y<HEAD?1:0);const r=ceil(e);if(a<6){const [px,py]=line[i-1];trail(front,x,y,px,py,1,()=>VOLT[max(3,c-1)]);}for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++)if(j*j+k*k<=e*e)put(front,X+k,y+j,VOLT[hypot(j,k)<e*.5?min(7,c+1):c],min(1,life*3));if(i%5===0)shine(X,y,16,.34*life);}
    }
  }

  // ---- what flies off
  if(h>0){
    STROKES.forEach(([s,k],j)=>{const b=g-s+.15;if(b<=0)return;
      if(b<10){const u=b/10,r=14+(66+46*k)*(1-(1-u)**2.2);wall(TX,OY+1,r,.2,(j?9:15)*(1-u)+2,(v,a)=>{const z=grain(a*52+j*20,b*3+v*20);return z<u*1.15-.1||v>.5&&z<v-.2?0:[u<.3?VOLT[v<.4?6:4]:DUST[clamp(round(3-v*2.4+z-.5),0,3)],1-u*.5];});}
      for(const p of P.sparks[j]){if(b>=p.life)continue;const u=b/p.life,at=e=>{const [x,y]=toss(p.vx,p.vy,2,p.warm?.62:.5,.4,e*(p.warm?1:.9));return [TX+p.x+x,OY-1-y];},[x,y]=at(b),[X,Y]=at(max(0,b-1.2));trail(front,x,y,X,Y,1,v=>p.warm?EMBER[clamp(round(5-u*3.4-v*1.6),1,5)]:VOLT[clamp(round(7-u*2.4-v*2.6),3,7)],u<.35&&!p.warm?2:1);}});
    if(h>1.4){for(const p of P.grit){if(h>=p.life)continue;const [x,y]=toss(p.vx,p.vy,0,.82,.3,h),k=min(1,(p.life-h)/9);put(front,TX+p.x+x,OY-1-y,STONE[p.c],k);if(p.c>2)put(front,TX+p.x+x+1,OY-1-y,STONE[p.c-1],k);}
      for(const p of P.chips){if(h>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,2,.86,.3,h),k=min(1,(p.life-h)/9);rock(front,TX+p.x+x,OY-y-p.r*.6,p.r,p.ph+p.turn*(b>2?18:h),p.s,STONE,k);}}
    // the charge that is left creeps over the target until it lets go
    const left=power>0?0:(1-smooth(30,53,h));if(left>0&&q()<.35+.5*left)for(let i=0;i<1+round(2.4*left);i++){const s=q()<.5?-1:1,y=OY-q.in(24,110),x=TX+s*q.in(10,34);arc(front,q()<.4?zig(q,x,y,TX+s*q.in(36,62),OY,.2,4):zig(q,x,y,x+q.in(-24,24),y+q.in(-26,26),.28,4),1.1,.95,.5,left>.4?1:0);shine(x,y,24,.3*left);}
    if(power<=0)shine(TX,OY-6,60,.2*clamp(1-h/34),1.6);
  }
  for(let y=1,o=W;y<H-1;y++)for(let x=0;x<W;x++,o++){let v=glow[o];if(v<=.01)continue;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=1){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
