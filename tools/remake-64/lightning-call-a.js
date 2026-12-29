// A draft in style A of moves/lightning-call. The confirmed drawing is tools/remake-62/lightning-call.js and stays as it is.
// Kept from it: the raised hand, the sigil under the target, the leader that comes down in steps and the target that answers it, the
// three strokes on frames 23, 32 and 38, the charge that is left on the target until frame 75; ninety frames, once.
// Brought to the pieces of the design system (lightning.hit, lightning.burst, lightning.flight) and to the strike of the original:
// a narrow white heart in a blue stem that can be told apart. The heart drains away after two frames and leaves the way behind in
// blue; five frames after the touch the same way lights up again; the later strokes come down that way too. Every kink, fork and arc
// is drawn up once and never changes from frame to frame. Light lies close to the stem and at the foot of it. At the end the way
// breaks from the top. No ring runs over the floor. `halves` gives what lies behind the figures and what lies before them.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {FIRE,SMOKE,VOLT,easel,piece,slow,soft,split,toss,whole,zig} from './style-a.js';

const W=580,H=532,LAST=90,OX=84,OY=462,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const STONE=ramp('#1c1522 #342d45 #4a4263 #655b7a #8f85a6');
const SHOCK=[VOLT[1],VOLT[2],VOLT[3],VOLT[4],VOLT[5]];
const LAMP=[26,92,214];
// frames of the three strokes and how strong each is; how much of the white heart is there and how thick the stem is, frame by frame
const STROKES=[[23,1],[32,.76],[38,.6]],HEART=[1,1,.7,.1,.1,.9,.6,.1,.08],STEM=[9,10,7.4,5,4.4,7,5.4,4.2,3.6];
const LEAD=14.4,TX=OX+260,TOP=13,HEAD=OY-116;

const plan=keep(seed=>{
  const q=dice(seed,5113),x0=TX+(q()<.5?-1:1)*q.in(22,40);
  const trunk=zig(q,x0,TOP,TX+q.in(-4,4),HEAD,.16,17),down=zig(q,trunk[trunk.length-1][0],HEAD,TX,OY-2,.12,15),forks=[];
  const fork=(x,y,a,l,w,deep)=>{const X=clamp(x+cos(a)*l,18,W-18),P=zig(q,x,y,X,y+sin(a)*l,.17,11);forks.push({P,w,y,deep});if(deep)for(let i=0;i<deep;i++){const k=floor(P.length*q.in(.3,.75));fork(P[k][0],P[k][1],a+(q()<.5?-1:1)*q.in(.4,.85),l*q.in(.34,.55),w*.6,deep-1);}};
  for(let i=0;i<6;i++){const k=floor(trunk.length*(.18+.7*(i+q.in(.2,.8))/6)),s=i&1?1:-1;fork(trunk[k][0],trunk[k][1],PI/2-s*q.in(.5,1),[66,108,124,82,92,118][i]*q.in(.85,1.15),[2.2,3,3.4,2.4,2.6,3][i],[1,2,2,1,1,1][i]);}
  const jump=(s,y,far)=>zig(q,TX+s*q.in(8,26),OY-y,TX+s*far,OY+q.in(-2,3),.2,9),crawl=(s,far)=>{const mid=far*q.in(.42,.6);return [...zig(q,TX+s*8,OY-1,TX+s*mid,OY+q.in(-1,3),.1,11),...zig(q,TX+s*mid,OY+1,TX+s*far,OY+q.in(-4,3),.13,9).slice(1)].map(([x,y])=>[x,min(OY+6,y)]);};
  return {
    line:[...trunk,...down.slice(1)],trunk,forks,
    arcs:STROKES.map(([,k],j)=>[[1,96,74],[-1,70,58],[-1,104,96],[1,44,112]].slice(0,j?3:4).map(([s,y,far],i)=>({P:jump(j&1?-s:s,y*q.in(.85,1.1),far*(.6+.4*k)*q.in(.9,1.1)),w:2.6-i*.3,at:i*.7,near:i%2===0}))),
    runs:STROKES.map(([,k])=>[1,-1].map(s=>({P:crawl(s,q.in(92,146)*(.55+.45*k)),w:2.4*k+.5}))),
    rise:Array.from({length:7},(_,i)=>{const a=i/7*TAU+q.in(-.3,.3),x=TX+cos(a)*56,y=OY+sin(a)*12;return {P:zig(q,x,y,x+q.in(-7,7),y-q.in(17,32),.24,6),back:sin(a)<0,at:5+i*2.3+q.in(0,1)};}),
    hand:Array.from({length:6},(_,i)=>{const a=-PI/2+(i-2.5)*.42+q.in(-.15,.15),l=q.in(15,25);return [[0,0],...zig(q,0,0,cos(a)*l,sin(a)*l,.24,7).slice(1)];}),
    answer:[[0,HEAD+2,66],[-37,OY-80,30],[37,OY-80,26],[-15,HEAD+6,34],[17,HEAD+6,40]].map(([x,y,l])=>({P:zig(q,TX+x,y,TX+x*1.25+q.in(-4,4),y-l,.18,8),w:x?1.7:2.6})),
    cracks:Array.from({length:6},(_,i)=>split(q,(i%2?0:PI)+[-.5,.4,.1,-.2,.75,-.8][i]+q.in(-.15,.15),[104,92,66,74,50,46][i],.45)),
    sparks:STROKES.map(([,k],j)=>Array.from({length:[14,8,7][j]},(_,i)=>{const a=PI/2+q.in(-1.3,1.3),v=q.in(9,23)*(.6+.4*k);return {x:q.in(-4,4),vx:cos(a)*v,vy:sin(a)*v,life:i%4?q.in(7,15):q.in(22,36),warm:i%4===0};})),
    chips:Array.from({length:9},(_,i)=>({vx:q.in(-6.5,6.5),vy:q.in(5,12),x:q.in(-10,10),s:i<4?q.in(4,6):q.in(2,3.2),P:piece(q,q.in(1,1.4),q.in(.6,.9)),turn:q.in(.1,.34)*(q()<.5?-1:1),life:q.in(36,56)})),
    smoke:Array.from({length:12},(_,i)=>({from:i<6?0:i<9?1:2,s:i&1?1:-1,v:[4,5,9,8,2,13,7,10,4,8,11,5][i]*q.in(.88,1.12),r:[19,16,14,17,21,10,14,11,16,12,9,15][i]*q.in(.92,1.08),life:q.in(28,40),at:q.in(0,1.4),up:q.in(.1,.36),key:q()*90,turn:q()*TAU})),
    fume:Array.from({length:6},(_,i)=>({at:18+i*3.8,x:q.in(-18,18),y:q.in(92,116),r:q.in(7,11),life:q.in(22,28),up:q.in(.9,1.6),key:q()*90,turn:q()*TAU,spin:i&1?1:-1})),
    push:Array.from({length:4},(_,i)=>({v:q.in(-2,7),r:q.in(8,11),at:q.in(0,1.4),life:q.in(16,24),key:q()*90,turn:q()*TAU,spin:i&1?1:-1})),
    // what is left creeps over the target: each arc is there for a few frames and then another one, more and more seldom
    left:[[46,1,92,46],[49,-1,60,30],[53,-1,98,52],[57,1,70,28],[62,1,104,40],[67,-1,78,34],[72,-1,100,20]].map(([at,s,y,far],i)=>({at,P:i%2?zig(q,TX+s*8,OY-y,TX-s*far*.6,OY-y+q.in(26,40),.24,8):zig(q,TX+s*20,OY-y,TX+s*far,OY,.2,9)})),
    signs:Array.from({length:8},()=>floor(q()*5)),
  };
});

export function halves(n,seed=1){
  const t=floor(n),{back,front,put,halo,develop,trail,poly,curls,bolt,chunk,seam,glint:star}=easel(W,H);
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.1,h=g-22.8,end=1-smooth(74,87,g),shine=(x,y,r,p,wide=1)=>halo(LAMP,x,y,r,p,wide),glint=(x,y,l)=>star(front,x,y,l,VOLT[7],VOLT[5]);
  const now=STROKES.reduce((m,s,i)=>t>=s[0]?i:m,-1),since=now<0?99:t-STROKES[now][0],str=now<0?0:STROKES[now][1],heart=now<0?0:HEART[since]??0,lit=heart*str;

  // ---- the floor: soot, and cracks that glow for a while and cool to a dark seam
  if(h>0){
    for(let j=-7;j<=7;j++)for(let i=-46;i<=46;i++){const d=(i/44)**2+(j/7)**2,w=soft(i/11,j/3+4)*.5+.5;if(d+w*.4>1.04)continue;const e=clamp(1-h/30)*(1.15-d)-w*.4;put(back,TX+i,OY+1+j,e>.42?FIRE[2]:e>.2?FIRE[1]:e>.04?FIRE[0]:STONE[d<.5?0:1],end*(d>.7?.6:.88));}
    for(const c of P.cracks)seam(back,c,TX,OY+1,.2,17,h,24,[FIRE[0],FIRE[1],FIRE[2],FIRE[4],FIRE[6]],STONE[0],STONE[3],end);
    const L=[];
    for(const p of P.push){const b=h-p.at,u=b/p.life;if(b>0&&u<1)L.push({x:OX+26+p.v*slow(b,.13),y:OY-7-b*.12,r:p.r*(.5+.6*sqrt(u)),flat:.7,spin:p.spin,turn:p.turn+b*.09,key:p.key,gone:smooth(.25,1,u),a:.6});}
    for(const p of P.smoke){const b=g-STROKES[p.from][0]+.2-p.at,u=b/p.life;if(b<=0||u>=1)continue;const r=p.r*(.45+.62*sqrt(u));L.push({x:TX+p.s*(8+p.v*slow(b,.12)),y:OY+2-r*.62-p.up*b,r,flat:.76,spin:p.s,turn:p.turn+p.s*b*.06,key:p.key,gone:smooth(.35,1,u),a:.8,shade:.03});}
    const e=lit>.4?lit:0;curls(L.sort((p,q)=>p.y-q.y),{low:OY+3,embers:SHOCK,warm:e?(x,y)=>e*clamp(1.06-hypot(x-TX,(y-OY)*1.5)/84):null});
    const F=[];for(const p of P.fume){const b=h-p.at,u=b/p.life;if(b>0&&u<1)F.push({x:TX+p.x+sin(b*.1+p.key)*5*u,y:OY-p.y-p.up*b,r:p.r*(.5+.7*sqrt(u)),flat:1.15,spin:p.spin,turn:p.turn+p.spin*b*.07,key:p.key,gone:smooth(.15,1,u),a:.5});}curls(F);
  }

  // ---- the sigil: drawn from the front to both sides, it turns and charges, and after the first stroke it burns out the same way
  {
    const shown=smooth(0,6.6,g),out=h>0?smooth(2,12,h):0,ch=clamp(g/22.8)**1.5,hot=h>0&&h<2.2,spin=g*.027,flat=.22;
    if(out<1){
      const from=a=>abs(((a-PI/2)%TAU+TAU+PI)%TAU-PI)/PI,spot=(a,r,c,up=0)=>{const d=from(a);if(d>shown||d<out)return;const s=sin(a);put(s<0?back:front,TX+cos(a)*r,OY+1+s*r*flat-up,VOLT[clamp(round(c),1,7)]);};
      for(let i=0;i<1500;i++){const a=i/1500*TAU,near=sin(a)>=0?1:0,d=((a-spin)/TAU*8%1+1)%1,z=hot?7:3+near+ch*1.7;
        if(d<.8){spot(a,58,z);spot(a,57,z);spot(a,55.6,z-1.6);if(near)spot(a,58,z-2.4,-1);}
        if(g>7&&((a+spin*2)/TAU*4%1+1)%1<.86)spot(a,29,z-1);}
      if(g>5)for(let i=0;i<8;i++){const a=i/8*TAU-spin*.7,v=P.signs[i];if(g<5+i*.6)continue;for(let u=-1;u<=1;u+=.08)for(const [x,y] of [[u*4,v&1?-3:2],[v>2?u*4:-3,u*5],[v>1?3:abs(u)*4-2,u*5]]){const A=a+x*1.7/43;for(const e of [0,1])spot(A,43+y+e,(hot?7:3+ch*2.6)+(sin(A)>0?1:0));}}
      if(h<0){shine(TX,OY-1,30+22*ch,.16+.28*ch,2);}
    }
    for(const p of P.rise){const b=g-p.at;if(h<0&&b>0&&b<5)bolt(p.back?back:front,p.P,1.6+ch,b<2?.8:.1,{tip:.3,from:b<2?0:(b-2)/3.4});}
  }

  // ---- the raised hand
  if(g>6&&h<8){const up=h<0,x=up?OX+5:OX+46,y=up?OY-92:OY-56,k=up?smooth(6,16,g):1-h/8,beat=(t>>2)%3,age=t&3;for(const i of up?[beat,beat+3]:[beat+(h<4?0:3)]){const L=P.hand[i].map(([a,b])=>up?[x+a*k,y+b*k]:[x-b*k,y+a*k*.8]);bolt(front,L,2.1,age<2?.8:.1,{tip:.35});}const r=2+2.4*k;for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){const d=hypot(i,j)/r;if(d<1)put(front,x+i,y+j,VOLT[d<.5?7:d<.8?5:4]);}shine(x,y,26,.36*k);}

  // ---- the leader: it comes in steps, stops, and lights only the piece it has just added
  if(g>LEAD&&h<0){
    const u=(g-LEAD)/8.4,st=min(8,floor(u*8)+1),at=s=>TOP+(HEAD-14-TOP)*(s/8)**1.2,reach=at(st),prev=at(st-1);
    const part=(L,w)=>{const A=[],B=[];for(let i=0;i<L.length&&L[i][1]<=reach;i++){(L[i][1]<=prev?A:B).push(L[i]);if(L[i][1]<=prev&&L[i+1]?.[1]>prev)B.push(L[i]);}if(A.length>1)bolt(front,A,w,0);if(B.length>1)bolt(front,B,w*1.25,.8,{tip:.6});return B.length?B:A;};
    for(const f of P.forks)if(f.y<reach&&f.deep)part(f.P,f.w*.8);
    const B=part(P.trunk,3.2),tip=B[B.length-1];if(tip){glint(tip[0],tip[1],7);shine(tip[0],tip[1],34,.42);}
    const k=smooth(17.5,22.8,g);if(k>0)for(const a of P.answer)bolt(front,a.P,a.w,k>.4?.8:.1,{tip:.4,to:k});
  }

  // ---- the strokes, all on one way
  if(now>=0){
    const next=STROKES[now+1],last=now===2,a=t-STROKES[now][0]-8,k=since<9;
    if(k){
      const w=STEM[since]*(.5+.5*str);
      for(const f of P.forks){const far=!f.deep&&since>4?1:0;if(now&&f.w<2.3||far)continue;bolt(front,f.P,f.w*(heart>.5?1.25:.95)*(now?.8:1),heart>.5&&since<7?heart*(since>4?.6:1):0,{tip:.35,to:since>5?1-(since-5)*.2:1});}
      bolt(front,P.line,w,heart);
      // to ground: a small flat glare at the foot, arcs that jump off the target and arcs that run along the floor
      const r=[19,22,15,7,5,13,9,4,3][since]*(.55+.45*str);for(let j=-ceil(r);j<=5;j++)for(let i=-ceil(r*2.4);i<=r*2.4;i++){const d=(abs(i)/2.4+abs(j)*1.7)/r+.16*soft(i/5+now*9,j/2);if(d<1)put(front,TX+i,OY-1+j,VOLT[heart>.5?(d<.42?7:d<.62?6:d<.82?4:3):d<.5?4:3]);}
      for(const p of P.arcs[now]){const b=since-p.at;if(b<0||since>7)continue;bolt(p.near?front:back,p.P,p.w*(.6+.4*str),b<2||since===5?.9:.1,{tip:.4,to:since>5?1-(since-5)*.33:1});}
      for(const p of P.runs[now]){if(since>7)continue;bolt(front,p.P,p.w,since<2||since===5?.9:.1,{tip:.35,to:since>4?1-(since-4)*.24:min(1,(since+1.4)/2.6)});}
      if(since<3)glint(TX,HEAD+4,[20,30,12][since]*(.5+.5*str));
      const e=max(lit,.12*str);for(let i=0;i<=20;i++){const p=P.line[floor((P.line.length-1)*i/20)];shine(p[0],max(TOP+12,p[1]),30,.4*e);}shine(TX,HEAD+20,64,.42*e);shine(TX,OY-4,92,.54*e,1.35);
    }else if(!last){
      // the way stays behind in blue; two frames before the next stroke a short bright piece runs down it
      const e=(t-next[0]+2.6)/2.6;bolt(front,P.line,3,0);if(t>=next[0]-2){bolt(front,P.line,4.4,.9,{from:max(0,e-.42),to:e});const p=P.line[floor((P.line.length-1)*clamp(e))];shine(p[0],max(TOP+12,p[1]),34,.4);}
    }else if(a<30){
      // it breaks from the top; what is still there falls into pieces of unlike length
      const from=clamp(a/26)**.8,L=P.line,cut=[0,.13,.21,.38,.47,.6,.74,.82,1];
      for(let i=1;i<cut.length;i++){const u=cut[i-1],v=cut[i],open=clamp(a/17)*(v-u)*.62;if(v-open<=from)continue;bolt(front,L,3-1.4*from,a<1?.1:0,{from:max(from,u+(i&1?open:0)),to:v-(i&1?0:open)});}
    }
    for(const p of P.left){const b=t-p.at;if(b<0||b>5||h<0)continue;bolt(front,p.P,2,b<2?.8:.1,{tip:.4,to:b>2?1-(b-2)*.25:1});if(b<3)shine(p.P[0][0],p.P[0][1],20,.24);}
  }

  // ---- what flies off
  if(h>0){
    STROKES.forEach(([s],j)=>{const b=g-s+.15;if(b<=0)return;for(const p of P.sparks[j]){if(b>=p.life)continue;const u=b/p.life,at=e=>{const [x,y]=toss(p.vx,p.vy,2,p.warm?.6:.5,.4,e);return [TX+p.x+x,OY-1-y];},[x,y]=at(b),[X,Y]=at(max(0,b-1.3));trail(front,x,y,X,Y,1,v=>p.warm?FIRE[clamp(round(6-u*4.4-v*2),1,6)]:VOLT[clamp(round(7-u*3-v*3),2,7)],u<.4?2:1);}});
    for(const p of P.chips){if(h>=p.life)continue;const [x,y,z]=toss(p.vx,p.vy,2,.84,.28,h),s=p.s*(z>1?1-smooth(.7,1,h/p.life):1),X=TX+p.x+x;if(s>.8&&X>12&&X<W-12)chunk(front,p.P,X,OY-y-s*.4,s,p.turn*(z>1?min(h,28):h),STONE,{rim:lit>.4?VOLT[5]:STONE[4],land:OY+1});}
  }
  develop();
  return {back,front};
}

export function render(n,seed=1){return whole(halves(n,seed));}
