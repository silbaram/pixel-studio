// moves/arrow-shot, the second drawing in style A. In the first one (../remake-67/arrow-shot-a.js, unchanged) the hit was a broad white
// wedge that ran into the flash of the target. Here the light is a few thin points along the shaft, and what is seen of the hit is the
// place where the arrow sits: a dark hole, sackcloth torn outwards and straw that hangs out of it. It stays for as long as the arrow
// does. The bent flight, the wind round it, the stop on F24 and the lash of the shaft are those of the first drawing.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {easel,piece,slow,soft,toss,whole,FIRE} from '../remake-64/style-a.js';
import {edges} from '../remake-67/edge.js';

const W=600,H=148,LAST=57,OX=76,OY=132,Y0=OY-56,{sin,cos,tan,floor,ceil,round,min,max,abs,sqrt,exp,PI}=Math,TAU=PI*2;
const RED=ramp('#5c1434 #9f1f3a #dd3f4c'),WHITE=ramp('#8b8198 #cec5cc #ffffff');
const WOOD=ramp('#3a2033 #6b3836 #a8642c #e6a248');
const IRON=ramp('#262a52 #4d5a8c #93aad2 #dcf4ff #ffffff');
// air is paler than the light of a blade: nothing burns here until the iron strikes
const AIR=ramp('#2a3266 #46588f #7089c0 #a3bfe6 #d3e6fa #f2faff #ffffff');
const STRAW=ramp('#3a2a3c #5a4048 #806054 #a98662 #cfae7c #ecd6a4');
const LAMP=[255,116,18];
// frames: the string is let go, the arrow strikes. The arrow is 72 cells long
const LOOSE=16.8,HIT=24,LONG=72,SPEED=300/7.2,BOW=OX+37,FACE=OX+342;
// it stands still for this many frames after the hit, bent by its own weight; then the shaft lets go and lashes
const STILL=2.5;
const tip=g=>OX+60+(min(g,HIT)-LOOSE)*SPEED;
// how far the target leans at the height of the blow, in whole cells of the old drawing: it hangs on the same spring
const lean=n=>{let a=0,v=2.2;for(let i=24;i<=n;i++){v+=(-60*a-3.4*v)/30;a=clamp(a+v/30,-.4,.42);}return n<24?0:2*round(28*tan(a)*.8);};

const plan=keep(seed=>{
  const q=dice(seed,684);
  return {
    // the torn place. Flaps of cloth stand off its rim, stalks hang out of it; neither is spread evenly, most of them look back and up
    flaps:Array.from({length:7},(_,i)=>({a:PI+[-1.5,-1,-.5,-.12,.42,.95,1.5][i]+q.in(-.16,.16),l:q.in(4,7)*(i%3===1?1.6:1),w:q.in(2,3.4),curl:q.in(-.5,.5),lit:i<4})),
    stalks:Array.from({length:12},(_,i)=>({a:PI+[.75,-.9,.1,1.2,-.35,.45,-1.3,.95,-.1,1.5,-.65,.3][i]+q.in(-.2,.2),l:q.in(4,8)+(i%4===0?q.in(4,8):0),y:q.in(-5.5,5.5),x:q.in(-1,3),sag:q.in(.004,.03)*(i%4===0?1.4:1),c:floor(q.in(3,6)),at:i<9?0:STILL+q.in(0,.8),ph:q()*TAU,falls:q.in(20,30)})),
    // small scraps of cloth and splinters
    scraps:Array.from({length:11},(_,i)=>{const b=PI+q.in(-1.1,.8),v=q.in(3,9.5);return {...piece(q,1.35,.5),vx:cos(b)*v,vy:q.in(1.5,8),r:q.in(1.7,3.5),turn:q.in(.2,.7)*(q()<.5?-1:1),life:q.in(17,30),at:i<6?q.in(0,.3):STILL+q.in(-.2,.8),wood:i%4===2};}),
    peel:Array.from({length:18},(_,i)=>({at:LOOSE+q.in(.3,7),s:i&1?1:-1,from:q()<.6?q.in(4,12):q.in(52,70),y:q.in(4,9),v:q.in(4,13),long:q.in(16,44),life:q.in(3.5,8),drift:q.in(.2,.7)})),
    // what the hit throws back at him out of the hole: a few hot splinters of iron, straw, and dust that is heavier than it is wide
    sparks:Array.from({length:13},(_,i)=>{const a=PI+q.in(-.95,.95)*(.3+.7*q()),v=q.in(7,19);return {vx:cos(a)*v,vy:-sin(a)*v+1.4,life:q.in(4,9),at:q.in(0,.7)};}),
    straw:Array.from({length:20},(_,i)=>{const a=PI+q.in(-1.15,.6),v=q.in(2.6,10);return {vx:cos(a)*v,vy:q.in(1,7.5),life:q.in(15,28),c:floor(q.in(2,6)),turn:q.in(.25,.8)*(q()<.5?-1:1),ph:q()*TAU,l:q.in(2.4,6),at:i<8?q.in(0,.5):STILL+q.in(-.4,1.2)};}),
    puffs:Array.from({length:15},(_,i)=>{const b=q()**1.7,a=PI+q.in(-1.35,1.2);return {vx:cos(a)*q.in(1.4,6.4),vy:sin(a)*q.in(.8,4.6),r:mix(3.2,8.6,b),life:q.in(9,15)+b*9,at:i<6?q.in(0,.6):STILL+q.in(-.6,1.4),key:q()*40,spin:q()<.5?1:-1,turn:q()*TAU,flat:q.in(.76,.96)};}),
  };
});

export function halves(n,seed=1){
  const t=floor(n),E=easel(W,H),{back,front,put,halo,trail,glint,poly,chunk}=E;
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.02,own=seed%97*.37,{gash,puffs}=edges(E,W,H);
  // the arrow, from its tip backwards: `way(s)` says how far the shaft is out of line, `gone` how far it has been eaten away from its tail
  const arrow=(f,x,y,way,flap,gone)=>{
    for(let i=0;i<=LONG;i+=.5){
      const rest=gone<=0?1:1-smooth(-.22,.12,gone*1.3-(LONG-i)/LONG*.9);if(rest<=0)continue;
      const X=x-i,c=y+way(i),cell=(d,p)=>{if(rest>=1||.5+.5*soft(i/2.4,d/2+9)<rest)put(f,X,c+d,p);};
      if(i>10&&i<LONG-1){cell(-1,WOOD[3]);cell(0,WOOD[2]);cell(1,WOOD[0]);if(i<17)for(let d=-1;d<=1;d++)cell(d,RED[i%3<1?0:d<0?2:1]);}
      if(i<17){const h=i<13?i*.46:(17-i)*.95+1.4;for(let d=-h;d<=h;d+=.5){if(i>13&&abs(d)<1.6)continue;cell(d,d<-h+1.1?IRON[4]:d<-.3?IRON[2]:d<.5?IRON[3]:d>h-1?IRON[0]:IRON[1]);}}
      if(i>51&&i<70){const u=(i-51)/19,h=min(1,u*3.4)*(6.8-1.2*u)+(u>.72?(u-.72)*3:0),b=sin(i*.5+flap)*.9*u;for(let d=1.5;d<=h;d+=.5){const vane=(i+d*1.5)%7<.6&&d>2.4;cell(-d+b,WHITE[vane?0:d>h-1.1?2:d>h*.45?1:2]);cell(d+b,RED[vane||d>h-1.1?0:d<h*.45?2:1]);}}
      if(i>=LONG-2)for(let d=-1.5;d<=1.5;d+=.5)cell(d,WOOD[0]);
    }
  };

  // ---- a held breath: light creeps along the edge of the head and gathers on its tip
  if(t>=6&&t<17){const k=smooth(6,16,t),x=OX+62,y=Y0;for(let i=0;i<9*k;i++)put(front,x-8+i,y-(8-i)*.42-1,IRON[4],k);if(t>10)glint(front,x-1,y,2+5*smooth(11,16,t),IRON[4],AIR[4]);}

  const a=g-LOOSE;
  if(a>0){
    // the string hums, wide at first; a ring of air is slapped off the bow
    if(a<15){const w=8.5*exp(-a/4.2);for(let q=0;q<2;q++)for(let i=-33;i<=33;i++){const v=1-(i/34)**2,x=BOW+(q?-1:1)*w*v*cos(a*1.25+q*.9);if(w>.7)put(front,x,Y0+i,AIR[q?2:w>4?6:4],min(1,w/2));}}
    if(a<6){const u=a/6,r=9+26*(1-(1-u)**2);for(let i=0;i<150;i++){const b=i/150*TAU,s=sin(b),c=cos(b);if(soft(b*4+own,u*2)<u*2-1.1)continue;for(let d=0;d<2.8*(1-u);d++)put(c<0?back:front,BOW+12+u*22+c*(r*.24-d),Y0+s*(r-d),AIR[u<.25&&d<1?5:u<.55?3:2]);}}
    // where it went: a thread wound round a line of still air; it opens and breaks up from the bow on
    const x1=min(tip(g)-LONG,FACE-LONG+18),x0=BOW+6;
    if(a<17)for(let x=x0;x<x1;x++){
      const at=LOOSE+(x+LONG-OX-60)/SPEED,b=g-at;if(b<0)continue;const u=b/11;if(u>=1)continue;
      const r=2+(6.6+2.4*soft(x/40,21))*(1-exp(-b*.35)),ph=x*.115-b*.12;
      for(const s of [0,PI]){const v=sin(ph+s),z=cos(ph+s);if(soft(x/11+s*7,b*.3+9)<u*2.3-.95+(s?.35:0))continue;put(z<0?back:front,x,Y0+v*r+b*.12,AIR[clamp((z<0?1:v<0?4:3)-floor(u*2.4),1,5)]);}
      if(u<.5&&soft(x/9,40)>u*3-1)put(back,x,Y0,AIR[u<.12?4:u<.3?2:1]);
    }
    if(g<HIT){
      const x=tip(g),b=5.2*exp(-a/3.4);
      arrow(front,x,Y0,s=>b*sin(s/LONG*PI*1.55-.35+a*2.1)*(.35+s/LONG),a*3.1,0);
      for(let s=0;s<2;s++)for(let i=0;i<26;i++)put(front,x-3-i,Y0+(s?1:-1)*(2+i*.3),AIR[i<7?5:i<16?3:2]);
    }
    for(const p of P.peel){const b=g-p.at;if(b<=0||b>=p.life||p.at>HIT-.6)continue;const u=b/p.life,X=tip(p.at)-p.from-p.v*slow(b,.3),y=Y0+p.s*(p.y+p.drift*b*1.6),l=p.long*sin(PI*min(1,u+.2));for(let i=0;i<l;i++)put(front,X-i,y+p.s*(i/l)**2*2.4,AIR[clamp((i<l*.25?5:i<l*.6?3:2)-floor(u*2.5),1,5)]);}
  }

  // ---- it strikes. Two frames nothing moves but the head, which goes on into the sack: the shaft is bowed between its weight and the hole
  const h=g-HIT;
  if(h>=0){
    const o=lean(t),x=FACE+o,e=h-STILL,free=e>0,w=free?12.5*exp(-e/6.8):0,gone=smooth(24,32,h),into=h<1?12:h<2?17:19,bow=free?0:h<1?5.5:h<2?7:5;
    const way=s=>s<into?0:free?w*((s-into)/52)**1.55*sin(e*2.3+1.1)+(s-into)*.045*(1-exp(-e/8)):bow*sin((s-into)/(LONG-into)*PI*1.12)*(1-.2*(s-into)/52);
    // the tail is faster than the eye: two thin bows stand where it turns round, and close in on it
    if(free&&e<11)for(const k of [-1,1])for(let s=34;s<=LONG+2;s++){const v=(s-into)/52,y=k*w*.98*v**1.55+(s-into)*.045*(1-exp(-e/8));if(abs(y)<2.4||soft(s/5+k*3,e*1.7)<e*.15-.75)continue;put(front,x+into-s,Y0+y,AIR[s>58&&e<4?4:s>46?3:2]);if(s>54&&w>4)put(front,x+into-s,Y0+y-k,AIR[1]);}
    if(gone<1)arrow(back,x+into,Y0,way,e*.9,gone);
    // dust is squeezed out round the shaft, first a tight ring, then lumps when it lashes and works the hole open
    const L=[];for(const p of P.puffs){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const s=slow(b,.2);L.push({x:x-4+p.vx*s,y:Y0+p.vy*s+.05*b*b*.4,r:p.r*(.46+.7*(1-exp(-b*.25))),flat:p.flat,spin:p.spin,turn:p.turn+b*.06*p.spin,key:p.key,gone:smooth(.3,1,u),a:1,shade:.04});}
    if(L.length)puffs(L,{f:front,tones:STRAW,low:OY});
    if(h<8){const u=h/8,r=8+17*(1-(1-u)**2.4);for(let i=0;i<170;i++){const b=i/170*TAU;if(soft(b*3.4+own,3)<u*2.2-1.05)continue;for(let d=0;d<3.6*(1-u);d++)put(front,x-2-u*9+cos(b)*(r*.34-d),Y0+sin(b)*(r-d),h<1.5?FIRE[d<1?5:3]:STRAW[clamp(round(5-u*3.4-d),1,5)]);}}
    // the torn place: a hole that stays dark on the bright target, cloth folded outwards round it, stalks out of it. It works with the
    // shaft, and closes up when the arrow goes
    const here=1-smooth(23,31,h),work=free?w*.32*sin(e*2.3+1.1):0,cx=x+2,cy=Y0+work*.35;
    if(here>0){
      const open=(h<1?.86:1)+(free?.2*(1-exp(-e/3)):0);
      for(let j=-11;j<=11;j++)for(let i=-6;i<=6;i++){const d=(i/(4.4*open))**2+(j/(7.6*open))**2+.34*soft(i/2.1+own,j/2.4);if(d<1&&.5+.5*soft(i/1.7+3,j/1.7)<here*1.2)put(front,cx+i,cy+j,STRAW[d<.62?0:1]);}
      for(const p of P.flaps){
        const l=p.l*open*here*(h<1?1.12:h<3?1.2:1),c=cos(p.a),z=sin(p.a),X=cx+c*4*open,Y=cy+z*7*open,b=p.a+p.curl+work*.03,tx=X+cos(b)*l,ty=Y+sin(b)*l+.4*min(6,h),n=p.w*(.5+.5*here);if(l<2)continue;
        poly(front,[[X-z*n,Y+c*n],[tx,ty],[X+z*n,Y-c*n]],(i,j)=>{const v=(i-X)*-z+(j-Y)*c;return STRAW[abs(v)<.8&&p.lit?5:(v>0)===p.lit?4:2];});put(front,tx,ty,STRAW[p.lit?5:3]);
      }
      for(const p of P.stalks){
        const b=h-p.at;if(b<0||h>p.falls+3)continue;const k=1-smooth(p.falls-3,p.falls+3,h),l=p.l*min(1,.72+b*.4),r=p.a+.09*work*sin(p.ph)+.14*exp(-b/5)*sin(b*2.6+p.ph);
        for(let i=0;i<=l;i+=.5){const v=i/l;put(front,cx+p.x+cos(r)*i,min(OY-1,cy+p.y+sin(r)*i+p.sag*i*i*min(1,.2+b*.1)),STRAW[v>.8?p.c:v>.3?p.c-1:p.c-2],k);}
      }
    }
    // iron on what is behind the sack: thin hot points, long ones back along the shaft and two short ones aside. White is one cell wide
    if(h<4){const k=floor(h);for(const [b,l,wide,y] of [[PI+.03,1,1,-1],[PI-.46,.42,.8,2],[PI+.62,.3,.7,-3]])gash(front,x-2,Y0+y,b,{long:[40,52,34,16][k]*l,back:[5,6,3,2][k],wide:[2.7,3,1.9,1.1][k]*wide,key:own+4+b,flow:h*3,torn:clamp((h-1)*.24),cool:1.1+max(0,h-.8)*1.1+(l<1?1:0),tones:FIRE});}
    for(const p of P.scraps){const b=h-p.at;if(b<=0||b>=p.life)continue;const [X,y,c]=toss(p.vx,p.vy,56,.62,.22,b);chunk(front,p,x-5+X,OY-1-y,p.r*min(1,(p.life-b)/5),p.turn*(c>0?9:min(b,9)),p.wood?[WOOD[0],WOOD[1],WOOD[2],WOOD[3]]:[STRAW[1],STRAW[2],STRAW[3],STRAW[5]],{land:OY});}
    for(const p of P.sparks){const b=h-p.at;if(b<=0||b>=p.life)continue;const at=s=>[x-2+p.vx*s,min(OY-1,Y0-p.vy*s+.22*s*s)],[X,Y]=at(slow(b,.12)),[Z,V]=at(slow(max(0,b-1.3),.12)),u=b/p.life;trail(front,X,Y,Z,V,1,v=>FIRE[clamp(round(7-u*4-v*2),1,7)],u<.35?2:1);}
    for(const p of P.straw){const b=h-p.at;if(b<=0||b>=p.life)continue;const [X,y,c]=toss(p.vx,p.vy,56,.62,.2,b),k=min(1,(p.life-b)/5),r=c>0?.1*p.turn:p.ph+b*p.turn,C=cos(r)*p.l,S=sin(r)*p.l;for(let i=-1;i<=1;i+=.25)put(front,x-4+X+C*i,min(OY-1,OY-1-y+S*i),STRAW[i<-.4?max(1,p.c-2):i<.4?p.c-1:p.c],k);}
    halo(LAMP,x-6,Y0,44,h<2?.5:.4*exp(-(h-2)/2.2));halo(LAMP,x-6,OY-3,28,.16*exp(-h/3),1.5);
  }
  E.develop(40);
  return {back,front};
}
export const render=(n,seed=1)=>whole(halves(n,seed));
