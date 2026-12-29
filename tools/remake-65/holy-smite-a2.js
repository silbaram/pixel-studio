// The second draft in style A of moves/holy-smite. The first one is ../remake-64/holy-smite-a.js, the confirmed drawing
// ../remake-62/holy-smite.js; both stay as they are.
// Taken over from the first: the heavy block with its bevels and grooves, the nine blades that stand up out of the cracks, the dust
// in curls, the stone, every time. Changed: the three level strokes on each side of the blow are now eight unlike chips that the head
// squeezes out and that bend down as they fly; the head keeps its faces in the white frames; the light under it in frame 16 comes out
// low and torn instead of as one white disc; the thread of light and the blade in the middle are thin, so that the target shows.
// Kept from it: light goes up from the raised hands, gathers over the target into one heavy block, hangs there, draws itself up and
// comes down with the hands, on the head in frame 15 and on the floor in frame 16; light then stands up out of the cracks while stone
// falls; the target is released on frame 69; golds and cream; eighty-four frames, once.
// There is no approved piece of style A for holy light. What is used here are the common principles and what the other pieces share:
// solid shapes with a dark, a middle and a narrow bright side (ice.block), brightest in the two frames of the blow (fire.contact), light
// in a few rings near its source, smoke in curls (smoke.ground), few things that fly, and an end that begins in one place.
// The block keeps its bevels and grooves; one reflection crosses it. Nine blades of unlike height take the place of the curtains, and
// they empty from the floor upwards. `halves` gives what lies behind the figures and what lies before them.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {easel,piece,slow,soft,split,toss,whole} from '../remake-64/style-a.js';

const W=504,H=364,LAST=84,OX=84,OY=302,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const GOLD=ramp('#3b1d2a #7a3a2c #c4652e #f0a040 #ffd25e #fff0a0 #fffbe0 #ffffff');
const STONE=ramp('#1f1a27 #393140 #584d5e #7b6f7e #a79aa2');
const DUST=ramp('#2c2430 #453a45 #61525a #7e6c6e #9a8782 #b6a496 #d0c1aa #e6dac0');
const LAMP=[255,176,44];
// frames: the blow; where the target stands and its head; where the block of light hangs
const BLOW=14.4,TX=OX+236,HEAD=OY-116,HANG=94,TOP=14;

const plan=keep(seed=>{
  const q=dice(seed,3301),z=dice(seed,5519);
  return {
    gather:Array.from({length:14},(_,i)=>({at:i/14*7.6+q.in(-.5,.5),life:q.in(5,7),x:OX+(i&1?-15:16)+q.in(-3,3),y:OY-90+q.in(-4,2),bow:q.in(-86,6),side:q.in(-22,22),ex:q.in(-13,13),ey:q.in(-34,0),r:q.in(1.8,3.6)})),
    // the head comes together out of six slabs, three to a row
    slabs:Array.from({length:6},(_,i)=>{const c=i%3-1,r=i<3?0:1;return {x:c*q.in(26,38)+(c?0:q.in(-9,9)),y:r?-q.in(18,34):q.in(14,28),at:[4.2,2.6,5.4,6.4,3.6,7.2][i]};}),
    cracks:Array.from({length:8},(_,i)=>split(q,.1+i/7*(PI-.2)+q.in(-.1,.1),[108,72,92,60,66,84,64,100][i]*q.in(.92,1.08),.45)),
    // What the head squeezes out to both sides when it lands on the target: chips of light that leave its lower rim, each its own
    // way and its own length, and fall. [side, angle below the level, length, where on the rim]
    squeeze:[[-1,-.42,31,-15],[-1,.16,46,-3],[-1,.74,23,5],[1,-.2,40,-11],[1,.38,27,-1],[1,.95,34,7],[-1,1.12,17,8],[1,-.7,19,-18]].map(([e,a,l,y],i)=>({e,a:a+z.in(-.1,.1),l:l*z.in(.88,1.12),y:y+z.in(-2,2),w:z.in(2.2,3.6),v:z.in(7,12),late:z.in(0,.7),bend:z.in(.25,.6)})),
    blades:[[0,150,5.6],[-19,104,7],[23,122,7.4],[-41,82,6],[45,66,5.6],[-62,46,5],[68,86,5.8],[-88,60,4.8],[92,38,4.2]].map(([x,h,w],i)=>({x:x+q.in(-3,3),h:h*q.in(.92,1.08),w,at:1.2+abs(x)*.052+q.in(0,.8),life:q.in(16,21)-abs(x)*.03,y:(i&1?-1:1)*(1-abs(x)/110)*4,lean:x*.0003+q.in(-.012,.012),cut:q.in(.5,.66),back:i%3===1})),
    sparks:Array.from({length:18},(_,i)=>{const a=PI/2+(i%2?1:-1)*q.in(.2,1.3),v=q.in(9,22);return {x:q.in(-8,8),vx:cos(a)*v,vy:sin(a)*v,life:q.in(8,20)};}),
    chips:Array.from({length:12},(_,i)=>({vx:(i&1?1:-1)*q.in(1.4,8.4),vy:q.in(6,14),x:q.in(-13,13),s:i<5?q.in(5,7.6):q.in(2.4,4),P:piece(q,q.in(1,1.45),q.in(.6,.9)),turn:q.in(.1,.32)*(q()<.5?-1:1),life:q.in(40,60)})),
    dust:Array.from({length:10},(_,i)=>({s:i&1?1:-1,v:[6,9,3,14,11,5,8,12,2,15][i]*q.in(.9,1.1),r:[21,17,18,15,13,22,11,16,14,10][i]*q.in(.92,1.08),life:q.in(28,42),at:q.in(0,1.8),up:q.in(.05,.34),key:q()*90,turn:q()*TAU})),
    push:Array.from({length:4},(_,i)=>({v:q.in(-2,7),r:q.in(8,11),at:q.in(0,1.4),life:q.in(16,24),key:q()*90,turn:q()*TAU,spin:i&1?1:-1})),
    motes:Array.from({length:18},(_,i)=>{const d=q.in(-1,1);return {x:d*96,y:q.in(-6,14)*(1-abs(d)*.6),v:q.in(1.7,4.6),drag:q.in(.035,.07),sway:q.in(2,8),rate:q.in(.05,.12),ph:q()*TAU,at:4+i*1.5+q.in(0,1.4),life:q.in(22,36),r:i%4===0?2:i%2};}),
    rays:Array.from({length:7},(_,i)=>({a:PI+(i+.5+q.in(-.22,.22))/7*PI,l:[74,46,62,40,58,50,80][i],w:[8,6,7,6,7,6,8][i]})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),{back,front,put,halo,develop,trail,poly,curls,chunk,seam,glint:star}=easel(W,H);
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.1,h=g-BLOW,s=h-1,end=1-smooth(68,82,g),shine=(x,y,r,p,wide=1)=>halo(LAMP,x,y,r,p,wide),gold=c=>GOLD[clamp(round(c),0,7)];
  const dab=(f,x,y,r,c=6)=>{put(f,x,y,GOLD[c]);if(r>0)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])put(f,x+i,y+j,GOLD[c-2]);if(r>1)for(const [i,j] of [[2,0],[-2,0],[0,2],[0,-2]])put(f,x+i,y+j,GOLD[c-3]);};

  // ---- the floor: a dent that glows from its middle, cracks, dust in curls
  if(s>-.35){
    const heat=clamp(1-s/42);
    for(let j=-11;j<=13;j++)for(let i=-46;i<=46;i++){const d=(i/44)**2+(j/11.5)**2,w=soft(i/12,j/4+3)*.5+.5;if(d+w*.4>1.04)continue;const e=heat**1.4*(1.16-d)-w*.34;put(back,TX+i,OY+2+j,e>.06?GOLD[clamp(floor(e*6.4),0,5)]:STONE[d<.5?0:j<0?0:1],end*(d>.72?.7:.9));}
    for(const c of P.cracks)seam(back,c,TX,OY+3,.36,26,s+.6,44,GOLD.slice(1,6),STONE[0],STONE[3],end);
    shine(TX,OY,58,.3*heat,1.5);
  }
  {
    const L=[],e=s>0?1-smooth(5,20,s):0;
    if(h>0)for(const p of P.push){const b=h-p.at,u=b/p.life;if(b>0&&u<1)L.push({x:OX+26+p.v*slow(b,.13),y:OY-7-b*.12,r:p.r*(.5+.6*sqrt(u)),flat:.7,spin:p.spin,turn:p.turn+b*.09,key:p.key,gone:smooth(.25,1,u),a:.62});}
    if(s>0)for(const p of P.dust){const b=s-p.at,u=b/p.life;if(b<=0||u>=1)continue;const r=p.r*(.45+.64*sqrt(u));L.push({x:TX+p.s*(12+p.v*slow(b,.1)),y:OY+5-r*.62-p.up*b,r,flat:.76,spin:p.s,turn:p.turn+p.s*b*.06,key:p.key,gone:smooth(.35,1,u),a:.88});}
    curls(L.sort((p,q)=>p.y-q.y),{tones:DUST,low:OY+7,embers:[GOLD[1],GOLD[2],GOLD[3],GOLD[4],GOLD[5]],warm:e>0?(x,y)=>e*clamp(1.08-hypot(x-TX,(y-OY)*1.5)/98):null});
  }

  // ---- the mark: one ring of eight dashes closes on it, four points on its axes, a thin beam that says where it will fall
  if(h<1){
    const u=smooth(0,12.6,g),shown=smooth(0,3,g),R=mix(54,20,u),spot=(a,r,c)=>{const z=sin(a);put(z<0?back:front,TX+cos(a)*r,OY+1+z*r*.36,gold(c+(z>0?1:0)));};
    for(let i=0;i<900;i++){const a=i/900*TAU,m=((a+g*.07)/TAU*8%1+1)%1;if(m>.7*shown)continue;spot(a,R,5);spot(a,R-1,4);spot(a,R-2.2,2.6);}
    for(let i=0;i<4;i++){const a=i/4*TAU+PI/4-g*.07;for(let d=0;d<11;d+=.6)for(let e=-(11-d)*.2;e<=(11-d)*.2;e+=.6)spot(a+e/R,R+15-d,5-d*.2);}
    const l=9+13*u;for(const [i,j,m] of [[1,0,1.4],[-1,0,1.4],[0,-1,1]])for(let d=0;d<=l*m;d++){const v=d/l/m,w=v<.3?1:0;for(let e=-w;e<=w;e++)put(front,TX+i*d+j*e,OY-1+j*d+i*e,GOLD[v<.4?6:v<.7?4:3]);}
    const y1=mix(HANG+4,OY-3,smooth(1,9,g));if(h<0)for(let y=HANG+4;y<y1;y++){if((((y-g*5)%14)+14)%14>8.5)continue;put(back,TX,y,GOLD[u>.6?5:4],.9);if(u>.6)put(back,TX+1,y,GOLD[3],.9);}
    shine(TX,OY-2,28+22*u,.12+.18*u,1.6);
  }

  // ---- light leaves the hands and gathers overhead
  if(h<0){
    const k=smooth(0,3,g);for(const x of [OX-15,OX+16]){for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const d=(abs(i)+abs(j))/(4.6*k);if(d<1)put(front,x+i,OY-90+j,GOLD[d<.4?7:d<.7?5:3]);}shine(x,OY-90,18,.3*k);}
    for(const p of P.gather){const b=g-p.at,u=b/p.life;if(u<=0||u>=1.18)continue;const at=v=>{const e=v*v*(3-2*v),w=sin(PI*e);return [mix(p.x,TX+p.ex,e)+p.side*w*.4,mix(p.y,HANG+p.ey,e)+p.bow*w*.62];};
      for(let i=0;i<=150;i++){const e=i/150,v=u-e*.26;if(v<0||v>1)continue;const [x,y]=at(v),w=p.r*(1-e)**.8;for(let d=-w/2;d<=w/2;d+=.7)put(front,x+d*.6,y+d,gold(6.4-e*3.8-abs(d)*.6));}}
  }

  // The hammer of light. `y` is its lower face. A broad head with cut corners, two grooves round it and a sign in its front, on a shaft
  // of the same make that is open towards the sky. Its left side is lit, its right side in shade; `sheen` is where a reflection crosses it.
  const hammer=(y,w,high,L,sheen,flash,slab=null)=>{
    const shade=(d,n,X)=>{ // d from -1 to 1 across, n rows above the lower face
      const cut=max(0,abs(d)*w-(w-4.5)),m=min(n,high-n);if(m<cut-1)return -1;
      let c=d<-.5?5:d<.32?4:d<.72?3:2;const edge=(1-abs(d))*w;
      if(n>high-4&&d<.72)c=6-(d>.32?1:0);else if(n<3.6)c=max(1,c-2);
      if(abs(n-high*.22)<1.3||abs(n-high*.78)<1.3)c=max(1,c-2);else if(abs(n-high*.22+2.2)<.7||abs(n-high*.78+2.2)<.7)c=min(6,c+1);
      const a=abs(X+.5),b=abs(n-high*.5);if(a+b<high*.17)c=a+b<high*.09?1:6;
      if(edge<1.3||m<cut+.3||n<1||n>high-1)c=d<0&&n>high*.4?2:1;
      else if(sheen>=0&&abs(d*.5+.5+n/high*.35-sheen)<.09)c=min(7,c+2);
      return min(7,c+flash);
    };
    for(let i=0;i<L;i++){const v=i/L,e=w*.27*(1-v*.35),Y=y-high-i;if(Y<TOP)break;if(v>.45&&((i+floor(v*7))%11)<(v-.45)*18)continue;for(let X=-ceil(e);X<ceil(e);X++){const d=(X+.5)/e;if(abs(d)>1)continue;const ring=i%17<3&&v<.6;put(front,TX+X,Y,gold((abs(d)>1-1.2/e?1.4:d<-.3?5:d<.3?4:2.6)+(ring?1:0)-v*1.6+flash));}}
    for(let r=0;r<=high;r++)for(let X=-ceil(w);X<ceil(w);X++){
      const d=(X+.5)/w;if(abs(d)>1)continue;let c=shade(d,r,X);if(c<0)continue;let ox=0,oy=0;
      if(slab){const i=(r<high*.5?0:3)+(d<-.34?0:d<.34?1:2),e=slab(i);if(e<=0)continue;ox=P.slabs[i].x*(1-e);oy=P.slabs[i].y*(1-e);if(e<1)c=min(7,c+1);}
      put(front,TX+X+ox,y-r+oy,GOLD[c]);
    }
  };
  if(g>2.6&&h<2){
    const lift=6*smooth(10.6,13,g),y=h<-1?HANG-lift:h<0?mix(HANG-lift,HEAD-6,.42):h<1?OY-52:OY+1,L=(h<-1?50:h<0?74:h<1?92:112)*smooth(6,10.5,g);
    // what it leaves in the air when it falls: a few long tapered strokes
    if(h>-1.2)for(const [x,l,w] of [[-19,86,3],[-9,128,4],[10,112,4],[20,72,3],[2,150,2]])for(let d=0;d<l;d++){const v=d/l,e=w*(1-v)/2;for(let i=-e;i<=e;i++)put(front,TX+x+i,max(TOP,y-30-d),GOLD[v<.25?6:v<.6?4:3]);}
    // it keeps its faces in the blow: only one step brighter
    hammer(y,h<1?22:28,h<0?35:h<1?31:20,L,h<0?(g>10?(g-10)/3.4*1.4:-1):-1,h<0?0:1,h<-1?i=>{const e=clamp((g-P.slabs[i].at)/3);return e*e*(3-2*e);}:null);
    shine(TX,max(TOP+30,y-20),h<0?46:70,h<0?.2+.12*smooth(3,11,g):.4);
  }

  // ---- the blow: on the head first, a flat burst of short strokes to both sides
  if(h>0&&h<4.6)for(const p of P.squeeze){const b=h-p.late*.5,u=b/3.8;if(b<=0||u>=1)continue;
    // thick where it goes, thin where it came from; it bends down while it flies
    const D=p.v*slow(b,.3),ln=p.l*(1-u*.72),L=ceil(ln*1.5);for(let i=0;i<=L;i++){const v=i/L,s=D+ln*v,a=p.a+p.bend*(s/46)+u*.2,x=TX+p.e*(22+cos(a)*s),y=OY-34+p.y+sin(a)*s+b*b*.7,w=p.w*(1-u*.5)*(v<.72?.25+.75*v/.72:(1-v)/.28);if(y>OY-1)continue;for(let d=-w/2;d<=w/2;d+=.5)put(front,x-p.e*sin(a)*d,y+cos(a)*d,GOLD[clamp(round((h<1?6.6:5.6)-u*2.4-(1-v)*2.2-abs(d)*.5),2,7)]);}}
  if(s>0){
    const f=t-16;
    if(f<5){
      // crushed flat: a low heap of light, white for this one frame, and blunt rays of unlike length
      // it comes out from under the head to both sides, low and torn, and white only right at the edge of it
      const k=[.72,.94,.86,.62,.36][f],R=[44,52,48,36,22][f],T=[6,8,6,4,3][f];
      if(f<3)for(const p of P.rays){const l=p.l*k,X=cos(p.a),Y=sin(p.a)*.8,w=p.w*(1-f*.3);for(const [g2,e,c] of [[.6,1,2],[-1.1,.88,4],[-2.8,.7,f?5:6]]){const z=w+g2;if(z>.7)poly(f?front:back,[[TX+X*l*e-Y*z*.25,OY+Y*l*e+X*z*.25],[TX+X*l*.2-Y*z,OY+Y*l*.2+X*z],[TX+X*l*.2+Y*z,OY+Y*l*.2-X*z],[TX+X*l*e+Y*z*.25,OY+Y*l*e-X*z*.25]],(x,y)=>y<=OY+3?GOLD[c]:0);}}
      for(let j=-T;j<=6;j++)for(let i=-R;i<=R;i++){const d=(i/R)**2+(j<0?(j/T)**2:(j/7)**2)+.15*soft(i/7+f*3,j/3);if(d<1)put(front,TX+i,OY+j,GOLD[f<1?(d<.14?7:d<.28?6:d<.56?5:d<.78?4:2):d<.2?6:d<.46?5:d<.76?4:2]);}
    }
    // one ring runs out over the floor, gets thin and breaks
    if(s<13){const u=s/13,r=16+136*(1-(1-u)**2.2),w=5.4*(1-u)**1.2+.7;for(let i=0;i<r*7;i++){const a=i/(r*7)*TAU,c=cos(a),z=sin(a);if(soft(c*2.4+7,z*2.4)<u*1.7-1.15)continue;for(let d=0;d<w;d++)put(z<0?back:front,TX+c*(r-d*.8),OY+2+z*(r-d*.8)*.34-(z<0?0:d*.3),gold(6-u*3-d*.75));}}
    // blades of light out of the cracks: a light face, a gold one, a narrow pale ridge between them. They shoot up, stand, and empty from the floor upwards
    for(const p of P.blades){const b=s-p.at,u=b/p.life;if(b<=0||u>=1)continue;const e=min(1,b/3.4),hh=p.h*(1-(1-e)**2.4)*(1+.06*sin(PI*min(1,b/7))),w=p.w*(1-.62*smooth(.4,1,u)),gone=smooth(.36,1,u)**1.2,f2=p.back?back:front;
      for(let d=floor(hh*gone);d<hh;d++){const v=d/hh,m=w*(v<p.cut?.62+.38*v/p.cut:(1-v)/(1-p.cut)),cx=TX+p.x+p.lean*d*8,y=OY+p.y-d;if(m<.4)continue;for(let i=-ceil(m);i<=ceil(m);i++){const z=i/m;if(abs(z)>1.04)continue;put(f2,cx+i,y,GOLD[clamp((abs(z)>1-1.1/m?(z<0?4:2):z<-.12?5:z<.12?6:4)-(u>.55?1:0)-(d<5&&!gone?1:0),1,7)]);}}
      if(p.h>80)shine(TX+p.x,OY-hh*(.35+.4*gone),26+hh*.12,.26*(1-u));}
    // the thread that stays between sky and floor: it gets thin and breaks in the middle
    const a=s/24;if(a<1&&s>.6){for(let y=TOP;y<OY-3;y++){const v=(y-TOP)/(OY-TOP),w=(1.7*(1-a)**1.2+.3)*(.55+.45*v);if(soft(y/17,4)>1.12-a*2.5)continue;for(let i=-ceil(w);i<=ceil(w);i++)if(abs(i)<=max(.5,w))put(front,TX+i,y,GOLD[clamp(round((abs(i)<w*.5?6:4)-a*2.6),2,6)],smooth(0,.16,v));}shine(TX,mix(TOP,OY,.6),104,.16*(1-a),.15);}
    // stone falls
    for(const p of P.sparks){if(s>=p.life)continue;const u=s/p.life,at=e=>{const [x,y]=toss(p.vx,p.vy,2,.6,.4,e);return [TX+p.x+x,OY-1-y];},[x,y]=at(s),[X,Y]=at(max(0,s-1.4));trail(front,x,y,X,Y,1,v=>gold(6.6-u*4-v*2.6),u<.4?2:1);}
    if(s>1)for(const p of P.chips){if(s>=p.life)continue;const [x,y,z]=toss(p.vx,p.vy,2,.88,.28,s),q=p.s*(z>1?1-smooth(.7,1,s/p.life):1),X=TX+p.x+x;if(q>.8&&X>12&&X<W-12)chunk(front,p.P,X,OY-y-q*.4,q,p.turn*(z>1?min(s,30):s),s<6?[GOLD[1],GOLD[2],GOLD[3],GOLD[4],GOLD[5]]:STONE,{rim:s<14?GOLD[s<6?6:3]:STONE[4],land:OY+2});}
    // and light climbs, slower and slower
    for(const p of P.motes){const b=s-p.at,u=b/p.life;if(b<=0||u>=1)continue;const x=TX+p.x+sin(b*p.rate+p.ph)*p.sway,y=OY+p.y*.5-p.v*slow(b,p.drag);dab(front,x,y,u>.75?0:p.r,u<.2?7:u<.6?6:u<.8?4:3);}
    shine(TX,OY-20,s<1?74:78,s<1?.34:.36*exp(-s/6));
  }
  develop();
  return {back,front};
}

export function render(n,seed=1){return whole(halves(n,seed));}
